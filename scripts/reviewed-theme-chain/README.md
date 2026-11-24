# Reviewed Theme Chain importer

Slice B.3 stores `source_provider` only on each Revision. It identifies the
provider of the research material, not its sole author, reviewer, developer,
copyright holder, or guarantor of conclusions.

The Node importer accepts `--source-provider` (default `AloudBibles`). Leading
and trailing whitespace is removed; internal spacing, case and Unicode are
preserved. Empty values and values longer than 120 Unicode characters fail.
Revision preparation receives the provider explicitly; workbook cells and
document author metadata never supply it.

SQLite schema 1 is migrated in an isolated copy to schema 2; Revisions 1 and 2
receive `AloudBibles`. All earlier records, content hashes and importer versions
are preserved except the predecessor's publication/source-lock lifecycle when a
new Revision is appended. Migration is repeat-safe. New databases use schema 2.
The application ID is unchanged. Manifest schema 3 records each provider and
the current provider; the read-only runtime verifies these against SQLite.

Revision 3 uses `BRM_REVIEWED_THEME_CHAIN_IMPORTER_V3` and the separately
authorized revised frozen workbook. Provider is included in its canonical
Revision metadata hash, but not child identities. Revisions 1 and 2 retain their
historical canonical serialization and content hashes.

```powershell
npm run reviewed-theme-chain:import -- `
  --input "C:\Works\fingerprints\Assessment\下载更新后的冻结开发版 Excel.xlsx" `
  --output "assets\reviewed-theme-chain\mark-2kings-1-16\brm-reviewed-theme-chain.sqlite" `
  --manifest "assets\reviewed-theme-chain\mark-2kings-1-16\brm-reviewed-theme-chain.manifest.json" `
  --inspection "<inspection-output.json>" `
  --revision-number 3 `
  --source-provider "AloudBibles"
```

Use only explicitly authorized targets. Publication validates the previous pair,
complete old-row preservation, current Prepared parity, integrity/foreign keys,
and the production reader before checked replacement. An exclusive importer
lock serializes cooperating publishers; expected original hashes reject changed
targets. Failed publication restores the pair, and restoration failures surface
explicitly with retained backups. Exact reruns verify complete parity and return
`NO_OP` without writing either asset; different provider provenance is a conflict,
not silent `NO_OP`.

`summarizeReviewedThemeChainDiff` reports chapter metadata, summaries/actions,
Step additions/deletions/modifications, reference changes and chapter-note
changes. Global notes are counted separately. Steps match by row type, explicit
Step number and same-type occurrence, never revision-specific IDs.

The browser/UI remains read-only. Its single "资料提供" header line adds no provider
editor, Excel paste, browser publication or persistent presentation preference.
