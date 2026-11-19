#!/usr/bin/env python3
import argparse
import hashlib
import json
import re
import sqlite3
import subprocess
import sys
from datetime import datetime
from pathlib import Path

from openpyxl import load_workbook
from openpyxl.styles import PatternFill
from openpyxl.utils import get_column_letter


CANONICAL_BOOKS = [
    ("Gen", "Genesis", "创世记", 50),
    ("Exod", "Exodus", "出埃及记", 40),
    ("Lev", "Leviticus", "利未记", 27),
    ("Num", "Numbers", "民数记", 36),
    ("Deut", "Deuteronomy", "申命记", 34),
    ("Josh", "Joshua", "约书亚记", 24),
    ("Judg", "Judges", "士师记", 21),
    ("Ruth", "Ruth", "路得记", 4),
    ("1Sam", "1 Samuel", "撒母耳记上", 31),
    ("2Sam", "2 Samuel", "撒母耳记下", 24),
    ("1Kgs", "1 Kings", "列王纪上", 22),
    ("2Kgs", "2 Kings", "列王纪下", 25),
    ("1Chr", "1 Chronicles", "历代志上", 29),
    ("2Chr", "2 Chronicles", "历代志下", 36),
    ("Ezra", "Ezra", "以斯拉记", 10),
    ("Neh", "Nehemiah", "尼希米记", 13),
    ("Esth", "Esther", "以斯帖记", 10),
    ("Job", "Job", "约伯记", 42),
    ("Ps", "Psalm", "诗篇", 150),
    ("Prov", "Proverbs", "箴言", 31),
    ("Eccl", "Ecclesiastes", "传道书", 12),
    ("Song", "Song of Songs", "雅歌", 8),
    ("Isa", "Isaiah", "以赛亚书", 66),
    ("Jer", "Jeremiah", "耶利米书", 52),
    ("Lam", "Lamentations", "耶利米哀歌", 5),
    ("Ezek", "Ezekiel", "以西结书", 48),
    ("Dan", "Daniel", "但以理书", 12),
    ("Hos", "Hosea", "何西阿书", 12),
    ("Joel", "Joel", "约珥书", 3),
    ("Amos", "Amos", "阿摩司书", 9),
    ("Obad", "Obadiah", "俄巴底亚书", 1),
    ("Jonah", "Jonah", "约拿书", 4),
    ("Mic", "Micah", "弥迦书", 5),
    ("Nah", "Nahum", "那鸿书", 3),
    ("Hab", "Habakkuk", "哈巴谷书", 3),
    ("Zeph", "Zephaniah", "西番雅书", 3),
    ("Hag", "Haggai", "哈该书", 2),
    ("Zech", "Zechariah", "撒迦利亚书", 14),
    ("Mal", "Malachi", "玛拉基书", 4),
    ("Matt", "Matthew", "马太福音", 28),
    ("Mark", "Mark", "马可福音", 16),
    ("Luke", "Luke", "路加福音", 24),
    ("John", "John", "约翰福音", 21),
    ("Acts", "Acts", "使徒行传", 28),
    ("Rom", "Romans", "罗马书", 16),
    ("1Cor", "1 Corinthians", "哥林多前书", 16),
    ("2Cor", "2 Corinthians", "哥林多后书", 13),
    ("Gal", "Galatians", "加拉太书", 6),
    ("Eph", "Ephesians", "以弗所书", 6),
    ("Phil", "Philippians", "腓立比书", 4),
    ("Col", "Colossians", "歌罗西书", 4),
    ("1Thess", "1 Thessalonians", "帖撒罗尼迦前书", 5),
    ("2Thess", "2 Thessalonians", "帖撒罗尼迦后书", 3),
    ("1Tim", "1 Timothy", "提摩太前书", 6),
    ("2Tim", "2 Timothy", "提摩太后书", 4),
    ("Titus", "Titus", "提多书", 3),
    ("Phlm", "Philemon", "腓利门书", 1),
    ("Heb", "Hebrews", "希伯来书", 13),
    ("Jas", "James", "雅各书", 5),
    ("1Pet", "1 Peter", "彼得前书", 5),
    ("2Pet", "2 Peter", "彼得后书", 3),
    ("1John", "1 John", "约翰一书", 5),
    ("2John", "2 John", "约翰二书", 1),
    ("3John", "3 John", "约翰三书", 1),
    ("Jude", "Jude", "犹大书", 1),
    ("Rev", "Revelation", "启示录", 22),
]

BOOK_BY_CODE = {code: (english, chinese, count) for code, english, chinese, count in CANONICAL_BOOKS}
BOOK_ORDER = {code: index for index, (code, _, _, _) in enumerate(CANONICAL_BOOKS)}

PAIR_HEADERS = [
    "candidate_id", "book_code", "book", "chapter", "position_no",
    "cuvs_missing", "kjv_missing",
    "cuvs_record_id", "cuvs_step_id", "cuvs_step_label", "cuvs_step_order",
    "cuvs_source_range", "cuvs_verse_start", "cuvs_verse_end", "cuvs_subject",
    "cuvs_action", "cuvs_object", "cuvs_state_after", "cuvs_relation_after",
    "cuvs_evidence_text", "cuvs_uncertainty", "cuvs_notes",
    "kjv_record_id", "kjv_step_id", "kjv_step_label", "kjv_step_order",
    "kjv_source_range", "kjv_verse_start", "kjv_verse_end", "kjv_subject",
    "kjv_action", "kjv_object", "kjv_state_after", "kjv_relation_after",
    "kjv_evidence_text", "kjv_uncertainty", "kjv_notes",
    "range_relation", "row_status", "manual_review", "notes",
]

OBS_HEADERS = [
    "record_id", "book", "chapter", "verse_start", "verse_end", "address_id",
    "fixed_question", "subject", "action", "object", "state_before", "state_after",
    "relation_before", "relation_after", "source_owner", "result_owner",
    "sequence_no", "evidence_text", "notes",
]

RANGE_RE = re.compile(
    r"^(?P<book>.+?)\s+(?P<chapter>[1-9]\d*):(?P<start>[1-9]\d*)"
    r"(?:\s*(?:-|–|—)\s*(?P<end>[1-9]\d*))?$",
    re.IGNORECASE,
)


def sha256(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def safe_text(value):
    if isinstance(value, str) and value.startswith(("=", "+", "-", "@")):
        return "'" + value
    return value


def parse_source_range(value, passage_book_code):
    if not isinstance(value, str) or not value.strip():
        return None
    match = RANGE_RE.match(value.strip())
    if not match:
        return None
    chapter = int(match.group("chapter"))
    start = int(match.group("start"))
    end = int(match.group("end") or start)
    if end < start:
        return None
    book_text = re.sub(r"\s+", " ", match.group("book").strip()).lower()
    aliases = {
        "genesis": "Gen", "exodus": "Exod", "leviticus": "Lev", "numbers": "Num",
        "deuteronomy": "Deut", "joshua": "Josh", "judges": "Judg", "ruth": "Ruth",
        "1 samuel": "1Sam", "2 samuel": "2Sam", "1 kings": "1Kgs", "2 kings": "2Kgs",
        "1 chronicles": "1Chr", "2 chronicles": "2Chr", "ezra": "Ezra",
        "nehemiah": "Neh", "esther": "Esth", "job": "Job", "psalm": "Ps",
        "psalms": "Ps", "proverbs": "Prov", "ecclesiastes": "Eccl",
        "song of songs": "Song", "isaiah": "Isa", "jeremiah": "Jer",
        "lamentations": "Lam", "ezekiel": "Ezek", "daniel": "Dan", "hosea": "Hos",
        "joel": "Joel", "amos": "Amos", "obadiah": "Obad", "jonah": "Jonah",
        "micah": "Mic", "nahum": "Nah", "habakkuk": "Hab", "zephaniah": "Zeph",
        "haggai": "Hag", "zechariah": "Zech", "malachi": "Mal",
        "matthew": "Matt", "mark": "Mark", "luke": "Luke", "john": "John",
        "acts": "Acts", "romans": "Rom", "1 corinthians": "1Cor",
        "2 corinthians": "2Cor", "galatians": "Gal", "ephesians": "Eph",
        "philippians": "Phil", "colossians": "Col",
        "1 thessalonians": "1Thess", "2 thessalonians": "2Thess",
        "1 timothy": "1Tim", "2 timothy": "2Tim", "titus": "Titus",
        "philemon": "Phlm", "hebrews": "Heb", "james": "Jas",
        "1 peter": "1Pet", "2 peter": "2Pet", "1 john": "1John",
        "2 john": "2John", "3 john": "3John", "jude": "Jude",
        "revelation": "Rev",
    }
    book_code = aliases.get(book_text)
    if book_code is None and book_text.upper() in BOOK_BY_CODE:
        book_code = book_text.upper()
    if book_code is None:
        for code, (english, _, _) in BOOK_BY_CODE.items():
            if english.lower() == book_text:
                book_code = code
                break
    if book_code != passage_book_code:
        return None
    return chapter, start, end


def range_relation(left, right):
    if left is None and right is None:
        return "UNPARSEABLE"
    if left is None:
        return "UNPARSEABLE"
    if right is None:
        return "UNPARSEABLE"
    _, ls, le = left
    _, rs, re = right
    if ls == rs and le == re:
        return "EXACT"
    if ls <= rs and le >= re:
        return "CUVS_CONTAINS_KJV"
    if rs <= ls and re >= le:
        return "KJV_CONTAINS_CUVS"
    if ls <= re and rs <= le:
        return "OVERLAP"
    return "DISJOINT"


def open_readonly(path):
    connection = sqlite3.connect("file:" + str(path).replace("\\", "/") + "?mode=ro", uri=True)
    connection.row_factory = sqlite3.Row
    return connection


def read_database(db_path, work_code):
    before = sha256(db_path)
    connection = open_readonly(db_path)
    issues = []
    chapters = {}
    step_total = 0
    revision_count = 0
    try:
        if connection.execute("PRAGMA quick_check").fetchone()[0] != "ok":
            issues.append(("DATABASE_OPEN_ERROR", "", "SQLite quick_check failed", str(db_path), "高", "是"))
        if connection.execute("PRAGMA foreign_key_check").fetchall():
            issues.append(("DATABASE_OPEN_ERROR", "", "SQLite foreign_key_check failed", str(db_path), "高", "是"))

        artifacts = connection.execute(
            """SELECT a.artifact_id, a.passage_id, p.book_code, p.start_chapter,
                      p.start_verse, p.end_chapter, p.end_verse, p.canonical_label
               FROM fingerprint_artifact a
               JOIN passage p ON p.passage_id = a.passage_id
               ORDER BY p.book_code, p.start_chapter, p.start_verse, p.end_chapter, p.end_verse, a.artifact_id"""
        ).fetchall()

        for artifact in artifacts:
            passage = artifact
            if passage["start_chapter"] != passage["end_chapter"]:
                issues.append(("CROSS_CHAPTER_PASSAGE", "", "Artifact belongs to a cross-chapter Passage",
                               artifact["artifact_id"], "中", "是"))

            revisions = connection.execute(
                """SELECT r.*, w.work_code
                   FROM fingerprint_revision r
                   JOIN textual_witness_ref w ON w.witness_ref_id = r.witness_ref_id
                   WHERE r.artifact_id = ?
                   ORDER BY r.revision_number DESC""",
                (artifact["artifact_id"],),
            ).fetchall()
            if not revisions:
                issues.append(("REVISION_MISSING", "", "Artifact has no Revision",
                               artifact["artifact_id"], "中", "是"))
                continue

            selected = revisions[0]
            revision_count += 1
            if len(revisions) > 1:
                issues.append(("MULTIPLE_CURRENT_REVISIONS", "", "Highest revision_number selected",
                               selected["revision_id"], "低", "否"))
            if selected["work_code"] != work_code:
                issues.append(("WORK_CODE_MISMATCH", "", "Revision witness WorkCode mismatch",
                               selected["revision_id"], "高", "是"))
                continue

            steps = connection.execute(
                """SELECT * FROM fingerprint_step
                   WHERE revision_id = ?
                   ORDER BY step_order, step_id""",
                (selected["revision_id"],),
            ).fetchall()
            orders = [step["step_order"] for step in steps]
            for index in range(1, len(orders)):
                if orders[index] == orders[index - 1]:
                    issues.append(("STEP_ORDER_DUPLICATE", "", "Duplicate Step order",
                                   selected["revision_id"] + ":" + str(orders[index]), "高", "是"))
                elif orders[index] != orders[index - 1] + 1:
                    issues.append(("STEP_ORDER_GAP", "", "Step order gap",
                                   selected["revision_id"] + ":" + str(orders[index]), "中", "否"))

            key = (artifact["book_code"], artifact["start_chapter"])
            if key not in chapters:
                chapters[key] = []
            for step in steps:
                parsed = parse_source_range(step["source_range"], artifact["book_code"])
                if parsed is None:
                    issues.append(("SOURCE_RANGE_UNPARSEABLE", "", "source_range could not be parsed",
                                   step["step_id"], "中", "否"))
                chapters[key].append({
                    "step": step,
                    "artifact": artifact,
                    "revision": selected,
                    "parsed": parsed,
                })
                step_total += 1
    finally:
        connection.close()
    after = sha256(db_path)
    return chapters, issues, step_total, revision_count, before, after


def notes_json(record):
    step = record["step"]
    artifact = record["artifact"]
    revision = record["revision"]
    extension = step["extension_json"]
    try:
        extension_value = json.loads(extension)
    except json.JSONDecodeError:
        extension_value = {"INVALID_EXTENSION_JSON": extension}
    payload = {
        "step_label": step["step_label"],
        "source_range": step["source_range"],
        "uncertainty": step["uncertainity"] if "uncertainity" in step.keys() else step["uncertainty"],
        "multi_action_pressure": step["multi_action_pressure"],
        "multi_participant_pressure": step["multi_participant_pressure"],
        "granularity_pressure": step["granularity_pressure"],
        "extension_json": extension_value,
        "revision_id": revision["revision_id"],
        "revision_number": revision["revision_number"],
        "artifact_id": artifact["artifact_id"],
        "passage_id": artifact["passage_id"],
        "work_code": revision["work_code"],
    }
    return json.dumps(payload, ensure_ascii=False, separators=(",", ":"), sort_keys=True)


def observation_row(work_code, record):
    step = record["step"]
    artifact = record["artifact"]
    parsed = record["parsed"]
    verse_start = parsed[1] if parsed else None
    verse_end = parsed[2] if parsed else None
    return [
        safe_text(work_code + ":" + step["step_id"]),
        BOOK_BY_CODE.get(artifact["book_code"], (artifact["book_code"],))[1]
        if artifact["book_code"] in BOOK_BY_CODE else artifact["book_code"],
        artifact["start_chapter"],
        verse_start,
        verse_end,
        "",
        "",
        safe_text(step["actor_observation"]),
        safe_text(step["action_observation"]),
        safe_text(step["target_observation"]),
        "",
        safe_text(step["resulting_state_observation"]),
        "",
        safe_text(step["relation_order_observation"]),
        work_code,
        "",
        step["step_order"],
        safe_text(step["source_summary"]),
        safe_text(notes_json(record)),
    ]


def pair_record(work_code, record):
    if record is None:
        return {
            "missing": True,
            "record_id": "",
            "step_id": "",
            "step_label": "",
            "step_order": "",
            "source_range": "",
            "verse_start": "",
            "verse_end": "",
            "subject": "",
            "action": "",
            "object": "",
            "state_after": "",
            "relation_after": "",
            "evidence_text": "",
            "uncertainty": "",
            "notes": "",
        }
    step = record["step"]
    parsed = record["parsed"]
    return {
        "missing": False,
        "record_id": work_code + ":" + step["step_id"],
        "step_id": step["step_id"],
        "step_label": step["step_label"],
        "step_order": step["step_order"],
        "source_range": step["source_range"],
        "verse_start": parsed[1] if parsed else "",
        "verse_end": parsed[2] if parsed else "",
        "subject": step["actor_observation"],
        "action": step["action_observation"],
        "object": step["target_observation"],
        "state_after": step["resulting_state_observation"],
        "relation_after": step["relation_order_observation"],
        "evidence_text": step["source_summary"],
        "uncertainty": step["uncertainty"] if step["uncertainty"] is not None else "",
        "notes": notes_json(record),
    }


def clear_sheet(ws):
    if ws.max_row > 1:
        ws.delete_rows(2, ws.max_row - 1)


def style_table(ws, widths, freeze_row=True):
    ws.freeze_panes = "A2" if freeze_row else None
    ws.auto_filter.ref = ws.dimensions
    for index, width in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(index)].width = width
    for row in ws.iter_rows(min_row=1, max_row=ws.max_row):
        for cell in row:
            if cell.row == 1:
                cell.fill = PatternFill("solid", fgColor="D9EAF7")
            if isinstance(cell.value, str) and len(cell.value) > 80:
                cell.alignment = cell.alignment.copy(wrapText=True)


def git_commit(repo_root):
    try:
        return subprocess.run(
            ["git", "-C", str(repo_root), "rev-parse", "HEAD"],
            check=True, capture_output=True, text=True,
        ).stdout.strip()
    except Exception:
        return ""


def write_run_info(ws, values):
    existing = {ws.cell(row=row, column=1).value: row for row in range(1, ws.max_row + 1)}
    next_row = ws.max_row + 1
    for key, value in values.items():
        row = existing.get(key)
        if row is None:
            row = next_row
            existing[key] = row
            next_row += 1
            ws.cell(row=row, column=1, value=key)
        ws.cell(row=row, column=2, value=value)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cuvs", required=True)
    parser.add_argument("--kjv", required=True)
    parser.add_argument("--template", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    cuvs_path = Path(args.cuvs).resolve()
    kjv_path = Path(args.kjv).resolve()
    template_path = Path(args.template).resolve()
    output_path = Path(args.output).resolve()
    repo_root = Path(__file__).resolve().parents[2]

    cuvs_before = sha256(cuvs_path)
    kjv_before = sha256(kjv_path)
    cuvs_chapters, cuvs_issues, cuvs_steps, cuvs_revisions, cuvs_hash_before, cuvs_hash_after = read_database(cuvs_path, "CUVS")
    kjv_chapters, kjv_issues, kjv_steps, kjv_revisions, kjv_hash_before, kjv_hash_after = read_database(kjv_path, "KJV")
    if cuvs_hash_before != cuvs_hash_after or kjv_hash_before != kjv_hash_after:
        raise RuntimeError("INPUT_HASH_CHANGED")
    if cuvs_before != cuvs_hash_after or kjv_before != kjv_hash_after:
        raise RuntimeError("INPUT_HASH_CHANGED")

    if output_path.exists():
        raise RuntimeError("OUTPUT_EXISTS: " + str(output_path))
    if not template_path.is_file():
        raise RuntimeError("TEMPLATE_NOT_FOUND")
    if template_path.resolve() == output_path.resolve():
        raise RuntimeError("TEMPLATE_OUTPUT_CONFLICT")

    workbook = load_workbook(template_path)
    requirement = workbook["本轮需求"]
    if "逐节观察" not in workbook.sheetnames:
        raise RuntimeError("MISSING_TEMPLATE_SHEET: 逐节观察")
    if "反证与问题" not in workbook.sheetnames:
        raise RuntimeError("MISSING_TEMPLATE_SHEET: 反证与问题")
    if "运行信息" not in workbook.sheetnames:
        raise RuntimeError("MISSING_TEMPLATE_SHEET: 运行信息")

    for sheet_name in ("候选补齐", "候选对齐"):
        if sheet_name in workbook.sheetnames:
            if sheet_name == "候选对齐":
                workbook["候选对齐"].title = "候选补齐"
            break
    if "候选补齐" not in workbook.sheetnames:
        workbook.create_sheet("候选补齐")

    requirement_rows = [
        ("需求编号", "BRM-FP-EXPORT-ALL-001"),
        ("目的", "一次性从 CUVS 和 KJV 原生 Fingerprint SQLite 只读导出全部章节及全部 Steps，并生成按章内 Step 顺序补齐的双版本明细。"),
        ("输入范围", "CUVS + KJV 数据库中的全部 Passage"),
        ("固定原则", "只读数据库；保持原序；不使用 Assessment；不重新生成 Fingerprint；不根据内容相似度调整 Step"),
        ("本轮必须实现", "全部章节逐节观察；全部章节候选补齐；保留详尽侧全部 Steps；输出运行信息；输出结构异常和缺失报告"),
        ("判定枚举", "本任务不生成判定"),
        ("回传要求", "程序实际输出，不人工删除失败项，不人工补写缺失字段"),
    ]
    if requirement.max_row > 1:
        requirement.delete_rows(2, requirement.max_row - 1)
    for index, (field, value) in enumerate(requirement_rows, start=1):
        requirement.cell(row=index + 1, column=1, value=field)
        requirement.cell(row=index + 1, column=2, value=value)

    observation = workbook["逐节观察"]
    clear_sheet(observation)
    for column, header in enumerate(OBS_HEADERS, start=1):
        observation.cell(row=1, column=column, value=header)

    all_keys = set(cuvs_chapters) | set(kjv_chapters)
    sorted_keys = sorted(all_keys, key=lambda key: (BOOK_ORDER.get(key[0], 1000), key[1]))
    observation_count = 0
    pair_count = 0
    pair_manual_review = 0
    range_unparseable = 0
    cuvs_more = 0
    kjv_more = 0
    equal_chapters = 0
    cuvs_only_chapters = 0
    kjv_only_chapters = 0
    both_chapters = 0

    pair = workbook["候选补齐"]
    clear_sheet(pair)
    for column, header in enumerate(PAIR_HEADERS, start=1):
        pair.cell(row=1, column=column, value=header)

    issues = []
    issue_counter = 1
    for work_code, source_issues in (("CUVS", cuvs_issues), ("KJV", kjv_issues)):
        for issue_type, candidate_id, description, source_reference, severity, blocks in source_issues:
            issues.append((issue_type, candidate_id, description, work_code + "/" + str(source_reference), severity, blocks))

    for book_code, chapter in sorted_keys:
        cuvs_records = cuvs_chapters.get((book_code, chapter), [])
        kjv_records = kjv_chapters.get((book_code, chapter), [])
        cuvs_records = sorted(cuvs_records, key=lambda record: (record["step"]["step_order"], record["step"]["step_id"]))
        kjv_records = sorted(kjv_records, key=lambda record: (record["step"]["step_order"], record["step"]["step_id"]))
        cuvs_count = len(cuvs_records)
        kjv_count = len(kjv_records)

        if cuvs_records and not kjv_records:
            cuvs_only_chapters += 1
        elif kjv_records and not cuvs_records:
            kjv_only_chapters += 1
        elif cuvs_records and kjv_records:
            both_chapters += 1
        if cuvs_count == kjv_count:
            equal_chapters += 1
        elif cuvs_count > kjv_count:
            cuvs_more += 1
        else:
            kjv_more += 1

        for record in cuvs_records:
            row = [safe_text(value) for value in observation_row("CUVS", record)]
            observation.append(row)
            observation_count += 1
        for record in kjv_records:
            row = [safe_text(value) for value in observation_row("KJV", record)]
            observation.append(row)
            observation_count += 1

        cuvs_by_order = {}
        for record in cuvs_records:
            cuvs_by_order.setdefault(record["step"]["step_order"], record)
        kjv_by_order = {}
        for record in kjv_records:
            kjv_by_order.setdefault(record["step"]["step_order"], record)

        max_count = max(cuvs_count, kjv_count)
        if max_count == 0:
            continue
        for position in range(1, max_count + 1):
            cuvs_record = cuvs_by_order.get(position)
            kjv_record = kjv_by_order.get(position)
            cuvs = pair_record("CUVS", cuvs_record)
            kjv = pair_record("KJV", kjv_record)

            cuvs_missing = cuvs["missing"]
            kjv_missing = kjv["missing"]
            cuvs_range = cuvs_record["parsed"] if cuvs_record else None
            kjv_range = kjv_record["parsed"] if kjv_record else None
            if cuvs_missing:
                relation = "CUVS_MISSING"
            elif kjv_missing:
                relation = "KJV_MISSING"
            elif cuvs_range is None or kjv_range is None:
                relation = "UNPARSEABLE"
            else:
                relation = range_relation(cuvs_range, kjv_range)

            if cuvs_missing:
                row_status = "KJV_ONLY"
            elif kjv_missing:
                row_status = "CUVS_ONLY"
            elif relation == "UNPARSEABLE":
                row_status = "RANGE_UNPARSEABLE"
            elif relation == "EXACT":
                row_status = "BOTH_PRESENT"
            else:
                row_status = "BOTH_PRESENT_RANGE_DIFFERENT"

            manual_review = "是" if (
                cuvs_missing or kjv_missing or relation == "UNPARSEABLE"
                or relation not in ("EXACT",)
                or cuvs_record is not None and cuvs_record["artifact"]["start_chapter"] != cuvs_record["artifact"]["end_chapter"]
                or kjv_record is not None and kjv_record["artifact"]["start_chapter"] != kjv_record["artifact"]["end_chapter"]
            ) else "否"
            if manual_review == "是":
                pair_manual_review += 1
            if relation == "UNPARSEABLE":
                range_unparseable += 1

            candidate_id = "PAIR:" + book_code + ":" + str(chapter) + ":" + str(position)
            chinese_name = BOOK_BY_CODE.get(book_code, (book_code, book_code, 0))[1]
            values = [
                candidate_id, book_code, chinese_name, chapter, position,
                "TRUE" if cuvs_missing else "FALSE",
                "TRUE" if kjv_missing else "FALSE",
                cuvs["record_id"], cuvs["step_id"], cuvs["step_label"], cuvs["step_order"],
                cuvs["source_range"], cuvs["verse_start"], cuvs["verse_end"], cuvs["subject"],
                cuvs["action"], cuvs["object"], cuvs["state_after"], cuvs["relation_after"],
                cuvs["evidence_text"], cuvs["uncertainty"], cuvs["notes"],
                kjv["record_id"], kjv["step_id"], kjv["step_label"], kjv["step_order"],
                kjv["source_range"], kjv["verse_start"], kjv["verse_end"], kjv["subject"],
                kjv["action"], kjv["object"], kjv["state_after"], kjv["relation_after"],
                kjv["evidence_text"], kjv["uncertainty"], kjv["notes"],
                relation, row_status, manual_review, "",
            ]
            pair.append([safe_text(value) for value in values])
            pair_count += 1

    issues_sheet = workbook["反证与问题"]
    clear_sheet(issues_sheet)
    for column, header in enumerate(["issue_id", "candidate_id", "type", "description", "source_reference", "severity", "blocks_alignment"], start=1):
        issues_sheet.cell(row=1, column=column, value=header)
    for issue_type, candidate_id, description, source_reference, severity, blocks in issues:
        issues_sheet.append([
            "ISS-" + str(issue_counter).zfill(4),
            candidate_id,
            issue_type,
            description,
            source_reference,
            severity,
            blocks,
        ])
        issue_counter += 1

    cuvs_success_chapters = len(cuvs_chapters)
    kjv_success_chapters = len(kjv_chapters)
    all_issues_count = len(issues)
    if cuvs_success_chapters != 1189 or kjv_success_chapters != 1189:
        for work_code, count in (("CUVS", cuvs_success_chapters), ("KJV", kjv_success_chapters)):
            if count != 1189:
                issues_sheet.append([
                    "ISS-" + str(issue_counter).zfill(4),
                    "",
                    work_code + "_CHAPTER_MISSING",
                    "Canonical chapter count differs from 1189",
                    work_code,
                    "中",
                    "是",
                ])
                issue_counter += 1

    run_sheet = workbook["运行信息"]
    run_values = {
        "BRM版本": "0.1.0",
        "代码版本/commit": git_commit(repo_root),
        "运行时间": datetime.now().astimezone().isoformat(timespec="seconds"),
        "输入文件": "\n".join([
            "CUVS SQLite: " + str(cuvs_path),
            "KJV SQLite: " + str(kjv_path),
            "模板: " + str(template_path),
            "输出: " + str(output_path),
        ]),
        "参数/模型配置": "CUVS+KJV 全库只读数据库导出；未调用 Assessment；未进行 AI 语义分析；候选补齐按同章 step_order；每章输出 max(CUVS Step 数, KJV Step 数) 行",
        "输出记录数": str(observation_count),
        "候选补齐数": str(pair_count),
        "章节统计": "",
        "CUVS 成功导出章节数": str(cuvs_success_chapters),
        "KJV 成功导出章节数": str(kjv_success_chapters),
        "两侧均存在的章节数": str(both_chapters),
        "仅 CUVS 存在的章节数": str(cuvs_only_chapters),
        "仅 KJV 存在的章节数": str(kjv_only_chapters),
        "Step 数量相同的章节数": str(equal_chapters),
        "CUVS Steps 较多的章节数": str(cuvs_more),
        "KJV Steps 较多的章节数": str(kjv_more),
        "CUVS Step 总数": str(cuvs_steps),
        "KJV Step 总数": str(kjv_steps),
        "source_range 解析失败数": str(sum(1 for issue in cuvs_issues + kjv_issues if issue[0] == "SOURCE_RANGE_UNPARSEABLE")),
        "人工复核行数": str(pair_manual_review),
        "Revision 选择规则": "对于每个 Artifact 选择 revision_number 最大者；最高 Revision 对应的 WorkCode 必须匹配",
        "异常/警告": "\n".join(
            work_code + "/" + str(issue[3]) + ": " + issue[2]
            for work_code, source_issues in (("CUVS", cuvs_issues), ("KJV", kjv_issues))
            for issue in source_issues
        ) if all_issues_count else "无",
        "开发笔记本说明": "数据直接取自已发布 CUVS/KJV Fingerprint SQLite；未重新解析经文；未重新生成 Fingerprint；未使用 Assessment；候选补齐仅按章内 Step 顺序并排，不表示语义对齐。",
        "CUVS 输入哈希执行前": cuvs_before,
        "CUVS 输入哈希执行后": cuvs_hash_after,
        "KJV 输入哈希执行前": kjv_before,
        "KJV 输入哈希执行后": kjv_hash_after,
    }
    write_run_info(run_sheet, run_values)

    observation.auto_filter.ref = observation.dimensions
    observation.freeze_panes = "A2"
    pair.auto_filter.ref = pair.dimensions
    pair.freeze_panes = "A2"
    issues_sheet.auto_filter.ref = issues_sheet.dimensions
    issues_sheet.freeze_panes = "A2"

    observation_widths = [48, 18, 10, 12, 12, 18, 24, 32, 32, 32, 16, 16, 18, 18, 22, 20, 14, 44, 100]
    pair_widths = [34, 12, 18, 10, 12, 12, 12]
    pair_widths += [36, 34, 26, 12, 28, 12, 12, 32, 32, 32, 32, 32, 44, 28, 100]
    pair_widths += [36, 34, 26, 12, 28, 12, 12, 32, 32, 32, 32, 32, 44, 28, 100]
    pair_widths += [24, 28, 16, 100]
    style_table(observation, observation_widths)
    style_table(pair, pair_widths)
    style_table(issues_sheet, [18, 34, 28, 50, 64, 12, 16])

    output_path.parent.mkdir(parents=True, exist_ok=True)
    workbook.save(output_path)

    reopened = load_workbook(output_path, read_only=True, data_only=True)
    if reopened["逐节观察"].max_row - 1 != observation_count:
        raise RuntimeError("OUTPUT_RECORD_COUNT_MISMATCH")
    if reopened["候选补齐"].max_row - 1 != pair_count:
        raise RuntimeError("OUTPUT_PAIR_COUNT_MISMATCH")
    reopened.close()

    cuvs_hash_after = sha256(cuvs_path)
    kjv_hash_after = sha256(kjv_path)
    if cuvs_hash_after != cuvs_before or kjv_hash_after != kjv_before:
        raise RuntimeError("INPUT_HASH_CHANGED")

    print(json.dumps({
        "output": str(output_path),
        "size": output_path.stat().st_size,
        "observation_count": observation_count,
        "pair_count": pair_count,
        "cuvs_chapters": cuvs_success_chapters,
        "kjv_chapters": kjv_success_chapters,
        "cuvs_steps": cuvs_steps,
        "kjv_steps": kjv_steps,
        "cuvs_more": cuvs_more,
        "kjv_more": kjv_more,
        "equal_chapters": equal_chapters,
        "range_unparseable": range_unparseable,
        "manual_review": pair_manual_review,
        "issue_count": issue_counter - 1,
        "cuvs_sha256_before": cuvs_before,
        "cuvs_sha256_after": cuvs_hash_after,
        "kjv_sha256_before": kjv_before,
        "kjv_sha256_after": kjv_hash_after,
    }, ensure_ascii=True))


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:
        print("ERROR: " + str(error), file=sys.stderr)
        sys.exit(1)
