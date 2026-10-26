# Bible Research Workbench

VS Code-ready Vite + React + TypeScript prototype for scripture comparison.

## Start
1. Install a current supported Node.js version.
2. In this folder run `npm install`.
3. Run `npm run dev`.
4. Open the Vite local URL in Edge/Chrome.

## Architecture rule
`src/core` stays UI/platform-independent. Capacitor-specific code belongs under `src/platform/capacitor`.

## DeepDelta integration
The reusable comparator lives in `src/core/deep-delta/`. Bible-domain modules may depend on DeepDelta, but DeepDelta must not import Scripture, Mapping, Evidence, or other Bible-domain modules.

Run `npm test` for comparator tests and `npm run check` for build + tests.
