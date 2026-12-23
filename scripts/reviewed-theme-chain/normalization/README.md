# M1-R2 Reviewed Asset Normalization Pilot

This Node-only pilot reads one of the two hash-bound Reviewed SQLite v2 assets
and its exact Manifest as read-only bytes. It builds a separate in-memory
SQLite v3 candidate with preserved business rows and explicit normalization,
field-state, and Scripture-identity metadata. It is not a product Reader,
importer, migration, publication tool, or asset replacement.

Run from the repository root and provide every argument explicitly. The output
directory must already exist, must be under the system temporary directory,
must be outside the repository, and must not contain any output file with the
fixed name selected by the profile:

```powershell
npx vite-node --script scripts/reviewed-theme-chain/normalization/normalizeReviewedThemeChainPilot.ts -- `
  --source-sqlite C:\path\to\brm-reviewed-theme-chain.sqlite `
  --source-manifest C:\path\to\brm-reviewed-theme-chain.manifest.json `
  --expected-profile MARK_2KINGS_LEGACY_V2 `
  --output-directory C:\Users\<user>\AppData\Local\Temp\m1-r2-mark-run-1
```

Use `LUKE_1SAMUEL_V2` for the Luke / 1 Samuel input. Each run emits a
deterministically named SQLite candidate, canonical JSON Manifest, and
canonical normalization report. Existing outputs are never overwritten.
Running the same inputs into two distinct empty temporary directories must
produce byte-identical SQLite, Manifest, and report files.

The candidate retains the source Dataset and Revision identities. Mark / 2
Kings Work tokens remain unchanged and resolve to `NULL` with
`UNKNOWN_LEGACY` / `UNSUPPORTED_UNKNOWN_WORK`; no navigation targets are
created. Luke / 1 Samuel retains its verified CUVS identity. Neither profile
is product-wired by this pilot.

Focused tests use OS temporary directories and do not write candidate files
into the repository. No production schema, Reader, App, source asset, Formula,
History, or Research path is changed.
