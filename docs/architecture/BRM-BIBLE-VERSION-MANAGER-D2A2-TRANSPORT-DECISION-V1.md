# Bible Version Manager D2-A2: local mutation transport decision V1

## 1. Context

Unit D2-A1 supplies `BibleLibraryManagementCapability`, the Manager UI, and read-only production inspection. Its production mutation state is deliberately `TRANSPORT_UNAVAILABLE`. Unit B's Node-only `BibleLibrary` remains the durable install/remove/reconciliation authority; Unit C's browser runtime remains a verified reader. This decision does not turn either read permission or a UI package token into mutation authority.

## 2. Existing boundaries

`src/main.tsx` composes `createUnavailableBibleLibraryManagement` with the browser reader. `BrowserDirectoryRawByteFileReader.ts` exposes file reads, and `rememberedBibleDirectory.ts` requests/checks **read** permission; IndexedDB remembers a handle, not write authority. The browser library runtime reads `bibles.sqlite`, `bibles.manifest.json`, and `sources/<WorkCode>/<WorkCode>.txt`, and rejects a present mutation lock. No browser mutation adapter exists.

`scripts/bible/libraryCli.ts` invokes `BibleLibrary` under Node with a validated local root; `src/platform/capacitor/` contains no implementation and `package.json` contains no Capacitor or filesystem plugin dependency. Android/iOS are product targets, not present mutation runtimes.

## 3. Transport candidates

| Candidate | Disposition |
| --- | --- |
| A. Invoke Node lifecycle through a separate host/bridge | Existing CLI works for Node/dev, but a browser or Capacitor app has no such host. Do not introduce a localhost service, child process, or desktop host as an implicit product transport. |
| B. One lifecycle engine with a narrow filesystem/runtime port and per-platform adapters | **Selected architectural direction.** First extract the existing Node adapter with behavior unchanged; enable other adapters only after their publication and recovery primitives are demonstrated. |
| C. Separate browser/native installers | Rejected: duplicated lock, journal, install/remove, and reconciliation rules would drift from Unit B. |
| Browser File System Access directly as Node `fs` | Rejected: the present handle is read-only; API write access does not establish equivalent exclusive create, replace, directory move, and durability guarantees. |

## 4. Required Unit B filesystem semantics

`scripts/bible/mergedLibrary.ts` contains portable *algorithmic* work (SQLite row mapping, install/remove, identity/manifest projection, ownership validation), but its Node hashing, path resolution, WASM loader and file publication are not portable as written. `scripts/bible/bibleLibrary.ts` contains the shared lifecycle state machine (preflight, checked installed sources, STAGED / SOURCE_PUBLISHED / DATABASE_COMMITTED journal phases, re-open validation, reconciliation) interleaved with Node-only `fs`, `path`, `Buffer`, `crypto`, `os`, and `initializeNodeSqlJs.ts`. Reuse the algorithms and phase ordering, not a second installer; inject a platform-specific hasher/SQL.js initializer and root/path authority as needed without changing validation or outcomes.

The narrow port must cover only operations already used: byte reads and listing; lstat/type and guarded root/source-path checks; mkdir; exclusive file create (`open(..., "wx")`) and close; verified write plus file sync; same-root rename/move and replacement after comparison with prior bytes; targeted remove; and a scoped lock. `bibles.sqlite`, `bibles.manifest.json`, and `staging/<operation>/operation.json` use verified, exclusive temporary siblings followed by replacement; installation moves a verified staged source into `sources/<WorkCode>` before committing SQLite. Removal commits SQLite before moving the old source to `trash`, then reconciles and cleans it. The lock must exclude competing mutations, while the journal and directory inventory must let interrupted phases reconcile deterministically. A lock with no journal is **not** automatically recoverable. Preserve the existing Unit B contract; do not silently claim stronger crash guarantees than its existing file-sync/rename implementation proves.

An adapter that cannot demonstrate the required same-root publication ordering, exclusive create, race detection, and deterministic post-interruption reconciliation must fail closed rather than substitute best-effort writes. This is especially important for the SQLite, manifest, source, lock, and journal as one recoverable *sequence*, not one cross-file atomic transaction.

## 5. Platform capability matrix

| Capability | Node/dev (current Unit B) | Windows browser/PWA (current product) | Capacitor Android/iOS (current repo) |
| --- | --- | --- | --- |
| Read local library | Yes: Node bytes and SQLite | Yes: selected/remembered directory with read permission | No adapter present |
| Select local package | Explicit CLI source root | Directory picker exists for reading; no package selector/token registry | No picker/URI bridge present |
| Create directories/files, write | `mkdir`, exclusive `open`, write + file `sync` | API offers directory/file creation and `createWritable` with separate readwrite permission; **not implemented here** | No plugin/adapter present |
| Exclusive create / mutation lock | `open("wx")` + `.brm-bible-library.lock` | `getFileHandle({create:true})` opens an existing file too; exclusive *writer* mode is not exclusive *creation*. No equivalent lock proved | No exclusive-create primitive proved |
| Safe replace / rename-move | Verify sibling, compare previous bytes, `rename` | `createWritable().close()` generally replaces one file, but no demonstrated sibling rename/replacement and sync contract equivalent to Unit B; directory moves to sources/trash not proved | No replacement/move contract proved |
| Crash recovery | Unit B journal, staging, trash, lock and deterministic reconciliation | No matching durable lock/journal/publication sequence proved | No matching native bridge/recovery proof |
| Suitable for Unit B mutation now | Yes, existing bounded Node roots | **No**; keep `TRANSPORT_UNAVAILABLE` | **No**; no implementation or capability proof |

Browser API creation/write capability does not mean this product has write permission: its current handle interface requests only `mode: "read"`. Even if readwrite were granted, `createWritable`'s per-file stream exclusivity is not the library-wide exclusive-create lock, and its close-time replacement is not proof of Unit B's verified sibling rename and directory moves. See [MDN `getFileHandle`](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemDirectoryHandle/getFileHandle) and [MDN `createWritable`](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemFileHandle/createWritable). Capacitor's [optional filesystem plugin](https://capacitorjs.com/docs/apis/filesystem) is not installed here; an API listing `rename` alone would not prove exclusive create, fsync, atomic replacement or scoped document-URI access on both mobile platforms.

## 6. Decision

Choose **B**, conditional per-platform enablement: Manager → Application capability → platform management adapter → platform-scoped filesystem/runtime port → **one** Unit B lifecycle engine. The current Node CLI uses the Node adapter and remains the only executable mutation transport. The Windows browser/PWA and both mobile targets remain read-only/transport-unavailable until a separately authorized adapter proves every needed primitive and interruption outcome on its actual supported storage. A failure to prove a primitive requires a separate product/host transport decision, **not** weaker lifecycle semantics or a hidden Node bridge.

`LocalBiblePackage` remains an opaque, session-scoped descriptor. A future browser adapter would retain a user-selected package directory handle separately from the authorized active library handle; a native adapter would retain a validated app-scoped directory/document capability if one is approved; Node/dev retains its validated source root. No browser-supplied path string becomes Node filesystem authority. Mutation scope requires explicit user selection/authorization and must exclude the active library as a package source, its `sources/` subtree, unrelated locations, and Fingerprint assets. The adapter revalidates package identity at install, and a successful durable mutation requires the existing fresh read-runtime reopen before updating UI state.

## 7. D2-A2 implementation boundary

**Next bounded slice: D2-A2.1** — extract only the filesystem/runtime port and Node adapter from Unit B, keeping the Node CLI, install/remove/reconcile phases, result codes, root protections and recovery semantics unchanged. Prove equivalent Node behavior, including interruption/reconciliation, on disposable roots before any product wiring. Shared SQL.js/manifest logic stays single-authority; no browser bundle imports Node lifecycle code. This decision authorizes a design direction, not implementation in this document.

## 8. Deferred / D2-B boundary

Separately assess a Windows browser adapter against exclusive creation, same-root source/trash moves, verified replacement, permissions, lock/journal recovery and actual browser compatibility; do not enable mutation on partial proof. Separately select and validate a native filesystem/document bridge for Android **and** iOS before implementing a Capacitor adapter. Only after a platform adapter passes those gates: D2-A2.2 platform implementation, D2-A2.3 capability/composition wiring, D2-A3 disposable install/remove/reopen acceptance. Remote catalog, SourceForge, ZIP download, first-use onboarding, new plugin/host, and permanent-library destructive acceptance remain outside this decision and D2-B requires its own authority.
