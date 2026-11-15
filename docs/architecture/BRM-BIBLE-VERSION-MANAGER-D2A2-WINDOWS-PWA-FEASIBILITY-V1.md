# D2-A2.2 Windows PWA filesystem transport feasibility V1

## Boundary and environment

Starting HEAD `3edcc9448ac518457a7330d2e924ecf8094e5006` (clean tracked tree/index). Tested Microsoft Edge **157.0.4341.46** on Windows 11 Pro **10.0.26300** (Edge's reduced user agent reports `Edg/157.0.0.0`). The repository does not pin a browser version. This is a local Edge File System Access API experiment, not evidence for other Chromium builds, Chrome generally, Firefox, Safari, Android, or iOS. The standalone development-only [`bible-transport-probe.html`](../../bible-transport-probe.html) uses the user-selected directory handle, `showDirectoryPicker({mode:"readwrite"})`, `getFileHandle`, `getDirectoryHandle`, `createWritable`, `move` where exposed, `removeEntry`, and an isolated IndexedDB handle store. It is not a production entry and does not import Unit B or SQL.js.

The user selected a **new empty disposable directory** and granted readwrite access by a picker gesture. The page installed and verified `.brm-browser-transport-probe.json` before any other writes. No path is embedded in the probe. It rejects populated unmarked roots and refuses cleanup unless the marker matches and all root entries have probe-owned names. Read/write permission was still granted on reload and in a second Edge tab. Picker cancellation, denied permission, revocation, and inaccessible handles were represented distinctly in the page but were not deliberately induced. The probe's isolated IndexedDB record retains a local handle until browser site data is cleared; it is not committed to Git.

## Primitive evidence

Legend: **S** = SUPPORTED for the observed limited operation; **L** = SUPPORTED_WITH_LIMITATIONS; **N** = NOT_PROVEN; **U** = UNSUPPORTED_IN_TESTED_ENVIRONMENT. An S for a constituent operation is not a GO for the complete port. All observations below are Edge/Windows as identified above. Selection and write authorization required a user gesture; subsequent operations did not. All temporary residues below were removed through marker-checked cleanup; only the marker and isolated browser handle record remain. No actual Bible database was opened or written.

| Requirement | Status | Observed behavior / sufficient for Unit B? |
| --- | --- | --- |
| 1 Readwrite authorization | S | Explicit picker gesture granted readwrite; no automatic request. Root-scoped handle, yes; revocation not tested. |
| 2 Root-scoped path authority | L | Operations used only the selected directory handle and named children, no inferred filesystem path. Symlink/hostile-entry rejection was not established; not yet sufficient. |
| 3 Exact byte reads/writes | S | Binary `[0,255,13,10,128,1]` round-tripped after stream close; yes for byte identity. |
| 4 Files/directories | S | Created, listed, type-checked and removed a file and directory; yes for basic operations. |
| 5 Exclusive file creation (`wx`) | **U** | Two independent async `getFileHandle(name,{create:true})` contenders both succeeded in **20/20** absent-file races; the same call also returned an existing lock. No atomic create-if-absent result. **No.** |
| 6 Library-wide mutation lock | **U** | File creation cannot elect a single owner; an in-memory mutex or exclusive writable stream does not repair this. **No.** |
| 7 Existing-lock detection | L | A separate tab and a fresh reload inventoried the lock, but `create:true` did not reject it. Detection is not exclusive acquisition. **No.** |
| 8 Verified temporary sibling | L | Temporary sibling reread matched exact bytes; no file-sync/durability guarantee demonstrated. Not sufficient alone. |
| 9 Predecessor check just before publication | L | Changed target bytes (`S0` to `SX`, including an external OS change) were visible on fresh read. Check and move were not one atomic checked operation. **No.** |
| 10 Safe replacement | **N** | `FileSystemFileHandle.move("target.bin")` returned and target contained S1, temp disappeared, for an existing target. Neither race-free compare-and-swap, crash atomicity, nor sync durability was proved. Pre-close writable stream exposed old temp bytes; abort retained them. D2/D3/D4/D5 and a mid-move interruption were not exhaustively exercised. **No.** |
| 11 File sibling move | S | `move` changed sibling name, old entry disappeared and destination reread matched bytes; name collision and source-disappearance outcomes not proven. |
| 12 Staging Work directory move to sources | **U** | Staged `PROBE/PROBE.txt` existed, but its directory handle had **no `move` method** in Edge; no copy-delete substitution. **No.** |
| 13 Active Work directory move to trash | **U** | Same missing directory move primitive; destination collision and interrupted move cannot be tested through this API. **No.** |
| 14 Journal publication/reread | L | Miniature journal phases STAGED, SOURCE_PUBLISHED and DATABASE_COMMITTED were each closed and reread from a separately restored IndexedDB handle, with lock, staged tree and placeholder inventory. Final phase survived an actual reload. No atomic journal replacement or fsync proof. |
| 15 Interruption visibility | L | Reload and a second tab inventoried marker, lock, journal, staged tree, placeholder and trash directory; crash mid-write/mid-move not simulated. Visibility yes; deterministic Unit B reconciliation not proved. |
| 16 Cleanup | S | Exact file removal and marker-guarded recursive removal of only known probe entries succeeded. Marker retained intentionally; yes for the observed cleanup. |
| 17 Permission after reload | L | Saved handle restored with readwrite permission granted after reload and in a second tab; revocation/denial/unavailable cases not induced. |
| 18 External concurrent changes | L | A separate OS actor changed only the marked disposable target to `[9,8,7,6]`, removed the probe lock, and renamed staged `PROBE` to `PROBE-renamed`. Edge immediately inventoried all three changes; no atomic prevention of a change between check and publish. Revocation not tested. **No.** |

Writer concurrency (C): with `createWritable({mode:"exclusive"})` open, a second same-file exclusive stream failed with `NoModificationAllowedError`; after first closed, its `S0` bytes survived. Queued/alternate close order and siloed mode were not tested. Stream exclusion is **not** exclusive file creation. Multi-context (G): two distinct Edge tabs restored the same selected directory capability; page A created the lock and page B saw it and the journal. Both-context simultaneous acquisition and a genuine crash were not simulated; the 20/20 create-if-absent failures already disprove a cooperative file lock using this primitive. Reopening after an external lock deletion showed it absent, not a stale lock.

## Decision

**NO-GO for a direct Windows PWA BibleLibraryPort adapter.** Exclusive-create/lock semantics are demonstrably insufficient, directory move into `sources/` or `trash/` is unavailable, and a checked replacement without a race/publication gap remains unproved. Thus even a successful basic read/write, file move, and reload cannot satisfy the mandatory GO set. Classification: **D2_A2_2_WINDOWS_PWA_DIRECT_ADAPTER_NOT_FEASIBLE** for this tested environment and this direct API approach.

The next candidate is a **separate product transport decision** (for example assessing a native/desktop host or a separately authorized Capacitor bridge), not an implicit selection or implementation of one. Production Manager mutation remains `TRANSPORT_UNAVAILABLE`. No production browser mutation adapter was implemented or enabled. Manage Bible Versions remains transport-unavailable for mutation. No permanent Bible library, authoritative legacy source, Fingerprint, History, Research, remote catalog, or download data was changed.
