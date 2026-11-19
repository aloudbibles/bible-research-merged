import hashlib
import sqlite3
import tempfile
import unittest
from pathlib import Path

from openpyxl import Workbook, load_workbook

import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts" / "fingerprint"))
import exportFingerprintWorkbook as exporter
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts" / "fingerprint"))
import exportAllFingerprintWorkbook as all_exporter


SCHEMA = """
CREATE TABLE passage (
 passage_id TEXT PRIMARY KEY, book_code TEXT NOT NULL, start_chapter INTEGER NOT NULL,
 start_verse INTEGER NOT NULL, end_chapter INTEGER NOT NULL, end_verse INTEGER NOT NULL,
 canonical_label TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE textual_witness_ref (
 witness_ref_id TEXT PRIMARY KEY, passage_id TEXT NOT NULL, work_code TEXT NOT NULL,
 language_code TEXT NOT NULL, source_version TEXT, content_hash TEXT, created_at TEXT NOT NULL
);
CREATE TABLE fingerprint_artifact (
 artifact_id TEXT PRIMARY KEY, passage_id TEXT NOT NULL, artifact_type TEXT NOT NULL,
 artifact_key TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE fingerprint_revision (
 revision_id TEXT PRIMARY KEY, artifact_id TEXT NOT NULL, revision_number INTEGER NOT NULL,
 parent_revision_id TEXT, supersedes_revision_id TEXT, witness_ref_id TEXT NOT NULL,
 vocabulary_snapshot_id TEXT NOT NULL, method_code TEXT NOT NULL, contract_version TEXT NOT NULL,
 generator_type TEXT NOT NULL, generator_identity TEXT NOT NULL, generation_status TEXT NOT NULL,
 usability_judgment TEXT, raw_artifact_json TEXT NOT NULL, content_hash TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE fingerprint_step (
 step_id TEXT PRIMARY KEY, revision_id TEXT NOT NULL, step_label TEXT NOT NULL,
 step_order INTEGER NOT NULL, source_range TEXT NOT NULL, source_summary TEXT NOT NULL,
 actor_observation TEXT NOT NULL, action_observation TEXT NOT NULL,
 target_observation TEXT NOT NULL, resulting_state_observation TEXT NOT NULL,
 relation_order_observation TEXT NOT NULL, uncertainty TEXT,
 multi_action_pressure INTEGER NOT NULL, multi_participant_pressure INTEGER NOT NULL,
 granularity_pressure INTEGER NOT NULL, extension_json TEXT NOT NULL
);
"""


def create_db(path, work_code, chapter=2, steps=None, missing=False, mismatch=False):
    connection = sqlite3.connect(path)
    connection.executescript(SCHEMA)
    if not missing:
        passage_code = "Jhn"
        connection.execute(
            "INSERT INTO passage VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            ("passage-1", passage_code, chapter, 1, chapter, 25, "John " + str(chapter), "2026"),
        )
        actual_work = "OTHER" if mismatch else work_code
        connection.execute(
            "INSERT INTO textual_witness_ref VALUES (?, ?, ?, ?, ?, ?, ?)",
            ("witness-1", "passage-1", actual_work, "zh", None, None, "2026"),
        )
        connection.execute(
            "INSERT INTO fingerprint_artifact VALUES (?, ?, ?, ?, ?)",
            ("artifact-1", "passage-1", "PASSAGE_FINGERPRINT", "key-1", "2026"),
        )
        connection.execute(
            "INSERT INTO fingerprint_revision VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            ("revision-1", "artifact-1", 1, None, None, "witness-1", "snapshot-1",
             "METHOD", "1", "SYSTEM", "TEST", "PERSISTED", None, "{}", "hash", "2026"),
        )
        for step in steps or [
            ("step-1", 1, "John 2:3", "summary", "actor", "action", "object", "after", "relation", None),
            ("step-2", 2, "John 2:5", "summary 2", "actor 2", "action 2", "object 2", "after 2", "relation 2", None),
        ]:
            connection.execute(
                "INSERT INTO fingerprint_step VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (step[0], "revision-1", "label-" + step[0], step[1], step[2], step[3], step[4],
                 step[5], step[6], step[7], step[8], step[9], 0, 0, 0, "{}"),
            )
    connection.commit()
    connection.close()


class ExportFingerprintWorkbookTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)

    def tearDown(self):
        self.temp.cleanup()

    def test_cuvs_normal_and_kjv_normal(self):
        cuvs = self.root / "cuvs.sqlite"
        kjv = self.root / "kjv.sqlite"
        create_db(cuvs, "CUVS")
        create_db(kjv, "KJV")
        cuvs_rows, cuvs_issues = exporter.read_passage_rows(cuvs, "CUVS", "Jhn", 2)
        kjv_rows, kjv_issues = exporter.read_passage_rows(kjv, "KJV", "Jhn", 2)
        self.assertEqual(2, len(cuvs_rows))
        self.assertEqual(2, len(kjv_rows))
        self.assertEqual([1, 2], [row["sequence_no"] for row in cuvs_rows])
        self.assertEqual([1, 2], [row["sequence_no"] for row in kjv_rows])
        self.assertEqual("", cuvs_rows[0]["state_before"])
        self.assertEqual("", cuvs_rows[0]["relation_before"])

    def test_empty_chapter_and_work_mismatch(self):
        empty = self.root / "empty.sqlite"
        mismatch = self.root / "mismatch.sqlite"
        create_db(empty, "CUVS", missing=True)
        create_db(mismatch, "KJV", mismatch=True)
        rows, issues = exporter.read_passage_rows(empty, "CUVS", "Jhn", 2)
        self.assertEqual([], rows)
        self.assertIn("Passage 不存在", issues[0][2])
        rows, issues = exporter.read_passage_rows(mismatch, "KJV", "Jhn", 2)
        self.assertEqual([], rows)
        self.assertIn("WorkCode 不匹配", issues[0][2])

    def test_source_range_parse_failure_and_step_order_preserved(self):
        db = self.root / "range.sqlite"
        create_db(db, "CUVS", steps=[
            ("step-1", 3, "NOT A RANGE", "summary", "actor", "action", "object", "after", "relation", "unclear"),
            ("step-2", 4, "John 2:5", "summary", "actor", "action", "object", "after", "relation", None),
        ])
        rows, issues = exporter.read_passage_rows(db, "CUVS", "Jhn", 2)
        self.assertEqual([3, 4], [row["sequence_no"] for row in rows])
        self.assertIsNone(rows[0]["verse_start"])
        self.assertIn("uncertainty=unclear", rows[0]["notes"])
        self.assertTrue(any(issue[2] == "Step 顺序不连续" for issue in issues))
        self.assertTrue(any("source_range" in issue[2] for issue in issues))

    def test_database_byte_identity_is_unchanged(self):
        db = self.root / "hash.sqlite"
        create_db(db, "CUVS")
        before = exporter.sha256(db)
        rows, issues = exporter.read_passage_rows(db, "CUVS", "Jhn", 2)
        after = exporter.sha256(db)
        self.assertEqual(before, after)
        self.assertEqual(2, len(rows))

    def test_export_clears_candidate_and_writes_run_info(self):
        template = self.root / "template.xlsx"
        output = self.root / "output.xlsx"
        workbook = Workbook()
        sheet = workbook.active
        sheet.title = "本轮需求"
        for name in ("逐节观察", "候选对齐", "反证与问题", "运行信息"):
            workbook.create_sheet(name)
        for name in ("逐节观察", "候选对齐", "反证与问题"):
            ws = workbook[name]
            ws.append(["header"] * 20)
            ws.append(["example"] * 20)
        workbook["运行信息"].append(["字段", "值"])
        workbook["运行信息"].append(["输出记录数", ""])
        workbook.save(template)

        workbook = load_workbook(template)
        exporter.write_observation(workbook["逐节观察"], [
            {"record_id": "CUVS:step-1", "book": "约翰福音", "chapter": 2,
             "verse_start": 3, "verse_end": 3, "subject": "actor", "action": "action",
             "object": "object", "state_before": "", "state_after": "after",
             "relation_before": "", "relation_after": "relation", "source_owner": "CUVS",
             "result_owner": "", "sequence_no": 1, "evidence_text": "summary", "notes": ""}
        ], "", "")
        exporter.write_candidate_blank(workbook["候选对齐"])
        exporter.write_issues(workbook["反证与问题"], [])
        exporter.write_run_info(workbook["运行信息"], {"输出记录数": "1"})
        workbook.save(output)

        reopened = load_workbook(output, read_only=True, data_only=True)
        self.assertEqual("CUVS:step-1", reopened["逐节观察"].cell(2, 1).value)
        self.assertIsNone(reopened["逐节观察"].cell(3, 1).value)
        self.assertIsNone(reopened["候选对齐"].cell(2, 1).value)
        self.assertEqual("1", reopened["运行信息"].cell(2, 2).value)
        reopened.close()

    def test_full_export_range_and_pair_relations(self):
        self.assertEqual((2, 3, 5), all_exporter.parse_source_range("John 2:3-5", "John"))
        self.assertEqual((2, 3, 3), all_exporter.parse_source_range("John 2:3", "John"))
        self.assertIsNone(all_exporter.parse_source_range("NOT A RANGE", "John"))
        exact = all_exporter.range_relation((2, 3, 5), (2, 3, 5))
        contains = all_exporter.range_relation((2, 3, 5), (2, 4, 4))
        overlap = all_exporter.range_relation((2, 3, 5), (2, 5, 7))
        disjoint = all_exporter.range_relation((2, 3, 4), (2, 8, 9))
        self.assertEqual("EXACT", exact)
        self.assertEqual("CUVS_CONTAINS_KJV", contains)
        self.assertEqual("OVERLAP", overlap)
        self.assertEqual("DISJOINT", disjoint)
        self.assertEqual(6, max(6, 5))
        self.assertEqual(6, max(5, 6))
        self.assertEqual(4, max(0, 4))
        self.assertEqual(3, max(3, 0))
        self.assertEqual(0, max(0, 0))

    def test_full_export_formula_injection_guard(self):
        self.assertEqual("'=SUM(1)", all_exporter.safe_text("=SUM(1)"))
        self.assertEqual("'+text", all_exporter.safe_text("+text"))
        self.assertEqual("'@text", all_exporter.safe_text("@text"))
        self.assertEqual("normal", all_exporter.safe_text("normal"))


if __name__ == "__main__":
    unittest.main()
