# BRM macOS M2-B0 Handler Route Contract

## Purpose

This document defines product routing and delivery preparation for the
M2-B0 prebuilt web candidate. It establishes no macOS runtime
implementation and makes no claim of full macOS product runtime.

## Accepted resource roots

Only these normalized URL roots are eligible for delivery:

- `/index.html`
- `/assets/` for resources listed by
  `BRM-MACOS-M2B0-WEB-ASSET-IDENTITY-V1.json`
- `/assets/bible/` for Scripture resources listed by the same manifest
- `/fingerprint-candidates/cuvs-ui-v1/` for the CUVS UI resources listed
  by the same manifest

The manifest is the sole allowlist. An unlisted file, even below an
accepted root, is not routable.

## MIME policy

The product Handler shall use only these MIME types:

| Resource type | MIME |
|---|---|
| HTML | `text/html` |
| JavaScript | `text/javascript` |
| CSS | `text/css` |
| JSON | `application/json` |
| WASM | `application/wasm` |
| SQLite/DB | `application/octet-stream` |
| TXT | `text/plain` |

MIME selection must follow the normalized manifest path and must reject
a mismatch rather than infer a replacement type. `.sqlite-wal`,
`.sqlite-shm`, `.bak`, JND, formal CUVS Fingerprint, and any resource
outside the manifest are not routable.

## URL and host safety

The route layer must reject:

- dotdot paths, including encoded or double-encoded dotdot forms;
- non-app hosts;
- query strings and fragments;
- userinfo;
- explicit ports;
- malformed percent escapes;
- double encoding;
- symlinks and reparse-point escapes;
- missing files or directories;
- files absent from the manifest;
- stale byte or SHA-256 identity;
- MIME mismatch;
- `.sqlite-wal`, `.sqlite-shm`, and `.bak`;
- paths that escape Application Support or any other application-owned
  directory.

Cancellation during delivery must terminate the single delivery
operation, must not expose a partial route as a successful result, and
must not fall back to another resource source.

## Independent Handler boundary

The product Handler must be independently testable as a route and file
delivery boundary. It must receive an already verified resource root
and must not:

- copy or mutate the resource;
- access browser history or IndexedDB;
- access the user's profile or Application Support outside the owned
  resource root;
- make network requests;
- log resource content;
- infer or synthesize Scripture;
- alter History or Research state.

The route implementation remains a later unit. This document does not
authorize or implement changes to:

- `macos/BibleResearch/main.swift`
- `macos/BibleResearch/LocalSchemeHandler.swift`
- `.github/workflows/macos-m1-host.yml`

It also does not alter existing M1-B, M1-C-E, or M1-D Probe behavior.

## Read-only verification

Use the M2-B0 verifier from the target repository:

```powershell
node scripts/macos/verify-prebuilt-web-assets.mjs --candidate C:\Temp\brm-msix-n6d\verified-layout\web\dist
```

The verifier reads only the candidate and the trusted Git manifest.
It does not copy, rename, delete, or modify resources and does not
access the user's profile or network.

## Negative test matrix

Negative behavior must be proved with read-only fixtures or a disposable
temporary copy:

1. dotdot and encoded/double-encoded dotdot;
2. non-app host;
3. query and fragment;
4. userinfo and port;
5. malformed percent encoding;
6. symlink or reparse-point escape;
7. missing file or directory;
8. unlisted file;
9. MIME mismatch;
10. stale byte length or SHA-256;
11. cancellation during delivery;
12. `.sqlite-wal`, `.sqlite-shm`, and `.bak`;
13. Application Support escape.

The verifier can cover missing, extra, stale identity, excluded files,
symlinks, and reparse-point candidates. Host and URL parsing behavior
belongs to independent Handler tests and must not broaden the file
allowlist.

## Verification boundary

This unit is prebuilt-asset and route-contract preparation only. It
does not prove a complete macOS product Runtime and does not authorize
Swift compilation, resource copying, Runner execution, or publication.
