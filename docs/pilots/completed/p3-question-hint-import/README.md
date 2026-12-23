# P3 Question–Hint import completed pilot

- **DOCUMENT_FAMILY:** `P3_QUESTION_HINT_IMPORT`
- **LIFECYCLE_STATUS:** `COMPLETED_PILOT`
- **CURRENT_AUTHORITY:** Existing P3 import implementation and `AGENTS.md` status remain product-specific authority.
- **MOVED_RECORDS:**
  - `BRM-P3-IMPORT-MAPPING-V1.md`
  - `BRM-P3-IMPORT-REVIEW-V1.json`
  - `BRM-P3-QUESTION-HINT-IMPORT-DESIGN-V1.md`
  - `BRM-P3-QUESTION-HINT-SCHEMA-V1.json`
- **MOVE_REASON:** Completed read-only/dry-run P3 import design and review evidence.
- **CURRENT_REFERENCES:** `scripts/research/p3QuestionHintSource.ts` reads the review JSON; import behavior is covered under `scripts/research/` and `tests/scripts/research/`.
- **OPEN_FINDINGS:** Production persistence apply remains unauthorized.
- **DELETE_ELIGIBILITY:** `NOT_AUTHORIZED`
