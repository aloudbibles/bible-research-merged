# D2-A2.3 Windows local-host foundation V1

## Boundary

The Windows native/local host is the selected mutation transport, but this
slice establishes only a read-only development boundary. The browser is an
origin-restricted client; the Node host owns an explicitly configured library
root, invokes the existing Unit B `BibleLibrary` lifecycle through its Node
port, and returns bounded management data. Requests never carry a library or
package path. The direct PWA filesystem adapter is NO-GO.

The browser-safe protocol is `BRMBibleLibraryHost`, version 1. Its supported
operations are `health`, `inspectLibrary`, and `verifyLibrary`. A request
identity is echoed in responses; unsupported versions, malformed requests,
unknown operations, unauthorized callers and host failures remain distinct.
`GET /health` carries `X-BRM-Request-Id` and returns `ready`, host version
and the exact supported-operation list. `POST /v1/library/inspect` and
`POST /v1/library/verify` carry JSON
`{ protocol, version, requestId, operation }`; their responses carry
`{ protocol, version, requestId, kind, state }` or a stable error code.
`kind` distinguishes `success`, `domain-result`, `protocol-error` and
`host-failure`. The state uses the existing management statuses and optional
domain reason; the browser client separately reports host absence, authorization,
protocol mismatch, invalid request, unimplemented operation, transport failure
and timeout/abort. It never substitutes an empty healthy library for a failure.
The host returns only management Work fields (code, name, locale and structural
counts), not physical paths, hashes, SQL identifiers, journals or stack traces.
Inspection and verification preserve healthy, locked, reconciliation-required,
integrity-failure, missing-source and source-identity-mismatch distinctions.

## Development trust policy

The host binds a fixed explicit port on `127.0.0.1`, never on a public
interface. Health discovery requires an approved local development Origin and
request ID; library operations additionally require a process-local high-entropy
session token in a header, the exact method, JSON content type, and a valid
protocol envelope. CORS never uses a
wildcard or reflects an unapproved Origin. The token is not stored in source,
URLs, browser storage or a repository file; host restart invalidates it.
Manual token entry in the standalone development probe is a temporary
developer authorization flow, **not** final Windows packaging security.
The developer starts and stops the host explicitly; ordinary `npm run dev`
does not launch it.

Start Vite separately, then run
`npm run bible:host -- --root <explicit-library-root> --origin <Vite-origin> --show-token`
(optional `--port 4317`). Open `/bible-host-probe.html` on that Vite origin,
enter the printed loopback host origin and one-time session token, then run
health, inspect and verify. Omit `--show-token` when no browser session is
needed. Treat terminal output containing the token as private; do not capture
it in logs or source control. Automated tests use disposable OS-temp libraries;
an operator may explicitly select a permanent library for **read-only**
development inspection/verification, never for mutation tests.

## Deferred

Production Manager mutation remains disabled and Scripture reading works
without a host. No package selection, install/remove, reconciliation,
bootstrap, arbitrary filesystem or command RPC, remote catalog/download,
installer, service, auto-start, tray or production distribution is in this
slice. The next separately authorized mutation slice must define native
package selection with an opaque token and preview, confirmed installation,
and removal while retaining Unit B locking and publication semantics.
