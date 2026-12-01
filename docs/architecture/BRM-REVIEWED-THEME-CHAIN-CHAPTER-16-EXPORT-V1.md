# Published Reviewed Theme Chain: Chapter 16 JSON export

From the repository root, run:

```powershell
npx vite-node --script scripts/reviewed-theme-chain/exportReviewedThemeChainChapter16.ts
```

The exporter reads the published SQLite and manifest pair for
`MARK_2KINGS_01_16`. It uses the manifest-selected published revision, verifies
that sequence 16 actually links Mark 16 and 2 Kings 16, and reads only from
isolated SQLite copies in memory. It neither edits nor registers any asset.

Both files are saved under `local-output/reviewed-theme-chain/mark-2kings-16/`:

- `mark-2kings-16.reviewed-theme-chain.json` (`BRMReviewedThemeChainChapterExport`,
  version 1) contains source schema identifiers and byte hashes, the dataset
  and current revision, canonical member identities, and the chapter detail.
  Detail includes stored member content, steps and their workbook provenance,
  references and anchors, chapter/revision notes, and incoming/outgoing
  transitions. Transition endpoints may identify chapters outside this export;
  the other chapter details are not included. Raw values, including nulls,
  are preserved; an empty anchor array does not imply a missing verse range
  that should be reconstructed.
- `mark-2kings-16.reviewed-theme-chain.validation.json`
  (`BRMReviewedThemeChainChapterExportValidation`, version 1) records the source
  identities, checks, scoped counts, and the exact export byte length and
  SHA-256. A `PASS` is export validation, not a new approval.

Both files use UTF-8, two-space indentation, and one trailing LF. Member, step,
and anchor order follow the reader's canonical, display, and anchor orders
respectively. Notes sort by display order then ID; transitions sort by endpoint
sequence then ID. No execution time or absolute path enters either file.
Identical existing outputs are verified, not rewritten. If either existing
file differs, the command refuses to overwrite it.
