#!/usr/bin/env python3
import argparse
import hashlib
import json
import re
import sqlite3
import sys
from datetime import datetime
from pathlib import Path

from openpyxl import load_workbook


BOOK_CODES = {
    "gen": "Gen", "genesis": "Gen",
    "exod": "Exod", "exodus": "Exod",
    "lev": "Lev", "leviticus": "Lev",
    "num": "Num", "numbers": "Num",
    "deut": "Deut", "deuteronomy": "Deut",
    "josh": "Josh", "joshua": "Josh",
    "judg": "Judg", "judges": "Judg",
    "ruth": "Ruth",
    "1sam": "1Sam", "1samuel": "1 Sam",
    "1 sam": "1Sam", "1sa": "1Sam",
    "2sam": "2Sam", "2samuel": "2 Sam",
    "2 sam": "2Sam", "2sa": "2Sam",
    "jhn": "Jhn", "john": "John",
}

BOOK_NAMES = {
    "Gen": "创世记", "Exod": "出埃及记", "Lev": "利未记", "Num": "民数记",
    "Deut": "申命记", "Josh": "约书亚记", "Judg": "士师记", "Ruth": "路得记",
    "1Sam": "撒母耳记上", "2Sam": "撒母耳记下", "Jhn": "约翰福音",
    "John": "约翰福音",
}

RANGE_PATTERNS = (
    re.compile(r"^(?P<book>.+?)\s+(?P<chapter>[1-9]\d*):(?P<start>[1-9]\d*)(?:\s*(?:-|–|—)\s*(?P<end>[1-9]\d*))?$", re.I),
    re.compile(r"^(?P<book>.+?)\.?(?P<chapter>[1-9]\d*)\.(?P<start>[1-9]\d*)(?:\.(?P<end>[1-9]\d*))?$", re.I),
)


def sha256(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def parse_selection(value):
    match = re.fullmatch(r"(.+?)[: .](\d+)", value.strip(), re.I)
    if not match:
        raise ValueError("Invalid chapter selection: " + value)
    name, chapter = match.groups()
    key = name.strip().lower().replace("_", " ")
    code = BOOK_CODES.get(key)
    if not code:
        raise ValueError("Unknown book in chapter selection: " + value)
    chapter_number = int(chapter)
    if chapter_number < 1:
        raise ValueError("Invalid chapter: " + value)
    return code, chapter_number


def parse_source_range(value):
    if not isinstance(value, str) or not value.strip():
        return None
    text = value.strip()
    for pattern in RANGE_PATTERNS:
        match = pattern.match(text)
        if not match:
            continue
        data = match.groupdict()
        book_key = re.sub(r"\s+", " ", data["book"].strip()).lower()
        book_code = BOOK_CODES.get(book_key)
        if not book_code:
            return None
        start = int(data["start"])
        end = int(data.get("end") or start)
        chapter = int(data["chapter"])
        if end < start:
            return None
        return book_code, chapter, start, end
    return None


def read_passage_rows(db_path, work_code, book_code, chapter):
    uri = "file:" + str(db_path).replace("\\", "/") + "?mode=ro"
    connection = sqlite3.connect(uri, uri=True)
    connection.row_factory = sqlite3.Row
    try:
        integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
        if integrity != "ok":
            raise RuntimeError("SQLite integrity_check failed")
        foreign_key_errors = connection.execute("PRAGMA foreign_key_check").fetchall()
        if foreign_key_errors:
            raise RuntimeError("SQLite foreign_key_check failed")

        passages = connection.execute(
            """SELECT p.*
               FROM passage p
               JOIN fingerprint_artifact a ON a.passage_id = p.passage_id
               JOIN fingerprint_revision r ON r.artifact_id = a.artifact_id
               JOIN textual_witness_ref w ON w.witness_ref_id = r.witness_ref_id
               WHERE p.book_code = ? AND p.start_chapter = ? AND p.end_chapter = ?
               GROUP BY p.passage_id
               ORDER BY p.start_chapter, p.start_verse, p.end_chapter, p.end_verse, p.passage_id""",
            (book_code, chapter, chapter),
        ).fetchall()

        rows = []
        issues = []
        for passage in passages:
            revisions = connection.execute(
                """SELECT r.revision_id, r.revision_number, r.witness_ref_id
                   FROM fingerprint_artifact a
                   JOIN fingerprint_revision r ON r.artifact_id = a.artifact_id
                   WHERE a.passage_id = ?
                   ORDER BY r.revision_number DESC""",
                (passage["passage_id"],),
            ).fetchall()
            if not revisions:
                issues.append(("", work_code, "Revision 不存在", "Passage " + passage["passage_id"], "高", "是"))
                continue
            revision = revisions[0]
            witness = connection.execute(
                "SELECT * FROM textual_witness_ref WHERE witness_ref_id = ?", (revision["witness_ref_id"],)
            ).fetchone()
            if not witness or witness["work_code"] != work_code:
                issues.append((passage["passage_id"], work_code, "WorkCode 不匹配", "当前 Revision witness 与请求不一致", "高", "是"))
                continue

            steps = connection.execute(
                """SELECT * FROM fingerprint_step
                   WHERE revision_id = ?
                   ORDER BY step_order""",
                (revision["revision_id"],),
            ).fetchall()
            orders = [step["step_order"] for step in steps]
            if orders and orders != list(range(1, len(orders) + 1)):
                issues.append((passage["passage_id"], work_code, "Step 顺序不连续", str(orders), "中", "否"))

            for step in steps:
                parsed = parse_source_range(step["source_range"])
                verse_start = verse_end = None
                range_note = ""
                if parsed:
                    parsed_book, parsed_chapter, verse_start, verse_end = parsed
                    if parsed_book != passage["book_code"] or parsed_chapter != chapter:
                        range_note = "source_range 与指定 Passage 不一致"
                else:
                    range_note = "无法确定性解析 source_range: " + str(step["source_range"])

                notes = []
                if range_note:
                    notes.append(range_note)
                    issues.append((step["step_id"], work_code, "source_range 无法确定性解析" if parsed is None else "source_range 不一致",
                                   str(step["source_range"]), "中", "否"))
                if step["uncertainty"]:
                    notes.append("uncertainty=" + str(step["uncertainty"]))
                if step["multi_action_pressure"]:
                    notes.append("multi_action_pressure=1")
                if step["multi_participant_pressure"]:
                    notes.append("multi_participant_pressure=1")
                if step["granularity_pressure"]:
                    notes.append("granularity_pressure=1")
                if step["extension_json"] and step["extension_json"] != "{}":
                    try:
                        extension = json.loads(step["extension_json"])
                        if extension:
                            notes.append("extension_json=" + json.dumps(extension, ensure_ascii=False, sort_keys=True))
                    except json.JSONDecodeError:
                        notes.append("extension_json无效")

                rows.append({
                    "record_id": work_code + ":" + step["step_id"],
                    "book": BOOK_NAMES.get(passage["book_code"], passage["book_code"]),
                    "chapter": passage["start_chapter"],
                    "verse_start": verse_start,
                    "verse_end": verse_end,
                    "subject": step["actor_observation"],
                    "action": step["action_observation"],
                    "object": step["target_observation"],
                    "state_before": "",
                    "state_after": step["resulting_state_observation"],
                    "relation_before": "",
                    "relation_after": step["relation_order_observation"],
                    "source_owner": witness["work_code"],
                    "result_owner": "",
                    "sequence_no": step["step_order"],
                    "evidence_text": step["source_summary"],
                    "notes": "; ".join(notes),
                })
        if not passages:
            issues.append(("", work_code, "Passage 不存在", f"{book_code}.{chapter}", "高", "是"))
        return rows, issues
    finally:
        connection.close()


def clear_table_rows(ws):
    if ws.max_row >= 2:
        ws.delete_rows(2, ws.max_row - 1)
    ws.sheet_properties.pageSetUpPr.fitToPage = True


def write_observation(ws, rows, address_id, fixed_question):
    clear_table_rows(ws)
    for row_index, item in enumerate(rows, start=2):
        values = [
            item["record_id"], item["book"], item["chapter"], item["verse_start"], item["verse_end"],
            address_id, fixed_question, item["subject"], item["action"], item["object"],
            item["state_before"], item["state_after"], item["relation_before"], item["relation_after"],
            item["source_owner"], item["result_owner"], item["sequence_no"], item["evidence_text"], item["notes"],
        ]
        for column_index, value in enumerate(values, start=1):
            ws.cell(row=row_index, column=column_index, value=value)


def issue_rows(issues):
    result = []
    for index, (source_reference, work_code, issue_type, description, severity, blocks) in enumerate(issues, start=1):
        source = work_code
        if source_reference:
            source = work_code + " / " + str(source_reference)
        result.append(("ISS-" + str(index).zfill(3), "", issue_type, description, source, severity, blocks))
    return result


def write_issues(ws, issues):
    clear_table_rows(ws)
    for row_index, values in enumerate(issue_rows(issues), start=2):
        for column_index, value in enumerate(values, start=1):
            ws.cell(row=row_index, column=column_index, value=value)


def write_candidate_blank(ws):
    clear_table_rows(ws)


def write_run_info(ws, values):
    fields = {ws.cell(row=row, column=1).value: row for row in range(1, ws.max_row + 1)}
    for field, value in values.items():
        row = fields.get(field)
        if row:
            ws.cell(row=row, column=2, value=value)


def package_version(repo_root):
    package = repo_root / "package.json"
    try:
        return json.loads(package.read_text(encoding="utf-8"))["version"]
    except Exception:
        return "未提供"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cuvs", required=True)
    parser.add_argument("--kjv", required=True)
    parser.add_argument("--template", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--selection", action="append", required=True)
    parser.add_argument("--address-id", default="")
    parser.add_argument("--fixed-question", default="")
    args = parser.parse_args()

    cuvs = Path(args.cuvs).resolve()
    kjv = Path(args.kjv).resolve()
    template = Path(args.template).resolve()
    output = Path(args.output).resolve()
    repo_root = Path(__file__).resolve().parents[2]

    cuvs_before = sha256(cuvs)
    kjv_before = sha256(kjv)

    all_rows = []
    all_issues = []
    counts = {"CUVS": 0, "KJV": 0}
    for selection in args.selection:
        book_code, chapter = parse_selection(selection)
        cuvs_rows, cuvs_issues = read_passage_rows(cuvs, "CUVS", book_code, chapter)
        kjv_rows, kjv_issues = read_passage_rows(kjv, "KJV", book_code, chapter)
        all_rows.extend(cuvs_rows)
        all_rows.extend(kjv_rows)
        all_issues.extend(cuvs_issues)
        all_issues.extend(kjv_issues)
        counts["CUVS"] += len(cuvs_rows)
        counts["KJV"] += len(kjv_rows)

    if not template.is_file():
        raise RuntimeError("Template not found: " + str(template))
    output.parent.mkdir(parents=True, exist_ok=True)
    workbook = load_workbook(template)
    write_observation(workbook["逐节观察"], all_rows, args.address_id, args.fixed_question)
    write_candidate_blank(workbook["候选对齐"])
    write_issues(workbook["反证与问题"], all_issues)

    cuvs_after = sha256(cuvs)
    kjv_after = sha256(kjv)
    if cuvs_before != cuvs_after or kjv_before != kjv_after:
        raise RuntimeError("Fingerprint SQLite byte identity changed during export")

    git_commit = ""
    try:
        import subprocess
        git_commit = subprocess.run(
            ["git", "-C", str(repo_root), "rev-parse", "HEAD"],
            check=True, capture_output=True, text=True,
        ).stdout.strip()
    except Exception:
        git_commit = ""

    warnings = []
    if not args.address_id:
        warnings.append("address_id 未提供，逐节观察列保持为空")
    if not args.fixed_question:
        warnings.append("fixed_question 未提供，逐节观察列保持为空")
    for issue in all_issues:
        warnings.append(f"{issue[1]}: {issue[2]}: {issue[3]}")

    run_info = {
        "BRM版本": package_version(repo_root),
        "代码版本/commit": git_commit,
        "运行时间": datetime.now().astimezone().isoformat(timespec="seconds"),
        "输入文件": "\n".join([
            "CUVS SQLite: " + str(cuvs),
            "KJV SQLite: " + str(kjv),
            "模板: " + str(template),
            "指定章节: " + "; ".join(args.selection),
            "address_id: " + (args.address_id or "未提供"),
            "fixed_question: " + (args.fixed_question or "未提供"),
        ]),
        "参数/模型配置": "只读数据库导出；未调用 Assessment；未进行 AI 语义分析",
        "输出记录数": str(len(all_rows)),
        "候选对齐数": "0",
        "异常/警告": "\n".join(warnings) if warnings else "无",
        "开发笔记本说明": "数据直接取自已发布 CUVS/KJV Fingerprint SQLite；未重新解析经文；未重新生成 Fingerprint；未使用 Assessment。",
    }
    write_run_info(workbook["运行信息"], run_info)
    workbook.save(output)

    cuvs_after = sha256(cuvs)
    kjv_after = sha256(kjv)
    print(json.dumps({
        "output": str(output),
        "counts": counts,
        "total": len(all_rows),
        "candidate_count": 0,
        "cuvs_sha256_before": cuvs_before,
        "cuvs_sha256_after": cuvs_after,
        "kjv_sha256_before": kjv_before,
        "kjv_sha256_after": kjv_after,
        "warnings": warnings,
    }, ensure_ascii=True, indent=2))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:
        print("ERROR: " + str(error), file=sys.stderr)
        sys.exit(1)
