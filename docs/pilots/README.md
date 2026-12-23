# Pilot records

## Standard Pilot directory

A Pilot directory may use distinct records for:

- `authorization.md`
- `task-manifest.json`
- `extraction-report.md`
- `independent-review.md`
- `approval-manifest.json`
- `validation-evidence.md`

Not every Pilot is required to use every filename. The roles must remain distinct.

## Pilot lifecycle

```text
ACTIVE
  ↓
COMPLETED
  ↓
ARCHIVED
  ↓
DELETE_ELIGIBLE only after explicit Owner authorization
```

## Completed pilots

- `completed/p3-question-hint-import/` — completed read-only P3 Question–Hint import pilot evidence. Production persistence apply remains unauthorized.
