# KJV native Fingerprint asset V1

The 84,320,256-byte native KJV SQLite asset is supplied to Windows and macOS
B5.2 builds from the existing Git LFS object at
`macos-build-assets/m2b1-b5-light/assets/brm-fingerprint-kjv.sqlite`.
Its manifest and source identities remain the provenance authority. The
SQLite payload is stored once in LFS, not duplicated as a regular Git blob.
Public redistribution remains subject to separate data-rights review; this
technical integration does not assert that permission has been granted.

The supplied Gate B corpus is the semantic source; this import makes no new Fingerprint generation or cross-Work semantic comparison. The raw `BRM-V061-RAW-FINGERPRINT-CORPUS-GATE-B.txt` is 7,127,413 bytes (SHA-256 `32f240b8ce6cc7ee4742d9d0da6fad50fab04f136054e4f75533fbcd032063bf`). Its selection manifest SHA-256 is `7814ca3376e0ee8bf90568d3a2dbe683c2fbe8ed690bffa0cf61e13a7c29004b`. All 91 selected source byte slices were verified against that manifest. The two listed superseded originals were excluded.

The deterministic `BRMKjvNativePrepared` V1 parser accepts `PASSAGE` / `CHAPTER`, `SNN` (including inline ranges), `STEP N` / `Step N`, `STEP: N`, and `STEP_ID` dialects. It checks canonical identity, contiguous numbered Steps, complete contiguous Verse ranges, source provenance and fidelity markers. Authorial source ranges are preserved beside canonical presentation ranges. The 282 Steps without an authored `sourceSummary` retain null in Prepared provenance; persistence uses a clearly marked non-semantic absence label, not a generated summary. Optional discourse and temporal fields remain in the Step extension. The witness content hash is the separately declared KJV Scripture SHA-256 `8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715`, not the Fingerprint corpus hash. The Prepared package identity is `90f7b916c37b529befeb9d74506def626a6d3217d2af3d881bc06a198389c336`; serialized bytes are 8,268,588 with SHA-256 `648e41940e4d8583b0b625e0c3a354ee037c8b33de8d4bdf42620da9f6a044ba`. Independent preparation passes produced identical bytes.

The historically published KJV SQLite was 84,320,256 bytes (SHA-256 `e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67`); its [asset manifest](../../assets/fingerprint/kjv/brm-fingerprint-kjv.manifest.json) remains as provenance. Existing Fingerprint schema version 2 and its repository writer were reused: 66 Books, 1,189 native KJV chapter Artifacts and initial Revisions, 5,361 Steps, and 26,805 unresolved-observation Resolutions. Disposable SQLite integrity, foreign keys, Work identity, counts and all 1,189 exact Prepared-to-product-reader comparisons passed, including representative Genesis, Joshua, Psalms, Isaiah, Matthew, Acts, Romans and Revelation chapters.

The production browser runtime resolves exact WorkCode and opens this native
asset for KJV after byte-length and SHA-256 verification. CUVS uses the separate
B5.2 light UI resource; the formal CUVS SQLite remains retired and is not a
build input. The CUVS-to-KJV projection guide is not a default or failure
fallback. Fingerprint load failures do not block Scripture. English KJV fields
are displayed without runtime translation; localized presentation is deferred.
No Bible library, History, Research, or production schema is changed.

To reproduce from the supplied inputs, set `BRM_KJV_CORPUS_DIRECTORY` to the directory containing both named raw files, then run `npm run fingerprint:kjv:prepare` or `npm run fingerprint:kjv:accept`. Prepared and disposable outputs are ignored under `local-output/fingerprint-provisioning/kjv-native/`; publication is exclusive-create after disposable validation. Ordinary `npm run dev` does not regenerate the asset.
