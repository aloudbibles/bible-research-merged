# Bible Research Workspace

> **Publication status:** This repository has not yet been publicly released or published on GitHub. Its source and data assets should not be redistributed until the applicable rights and release scope have been reviewed.

Bible Research Workspace (`Bible Research Workbench`) is a research-oriented Scripture reading and comparison application. It combines side-by-side reading, canonical chapter navigation, whole-book search, formula indexing, theme-chain research, and auditable comparison history in one interface.

## Highlights

- Side-by-side Scripture reading and comparison with Book, Chapter, absolute-Chapter, and Verse navigation.
- Whole-book Scripture search with result presentation and browser-local search history.
- Formula-index and theme-chain research workspaces, including reviewed theme-chain presentation and research views.
- Chinese (`zh-CN`) and English (`en`) interface translations.
- Structure presentation, Fingerprint analysis, and persistent Comparison History.
- CUVS and KJV Work support, with Work-specific reads and Fingerprint data where available.
- Formula and theme-chain data remain subject to their source, review, and redistribution status.

## Current limitations

- Browser production Bible-version management does **not** provide an authorized install/remove transport.
- Development-only local file bridges are not production distribution mechanisms.
- PWA/offline browser acceptance and public asset redistribution have not been completed.
- The exact public distribution of Scripture texts, SQLite/Fingerprint datasets, and reviewed theme-chain assets is still under review.

## Getting started (development)

The source project uses Node.js, npm, TypeScript, React, and Vite. After obtaining an authorized source snapshot and the required permitted data assets, install dependencies and start Vite:

```powershell
npm ci
npm run dev
```

Create a production build with:

```powershell
npm run build
```

A build may not be usable without its required authorized Bible and research assets. Consult repository-specific development documentation and `AGENTS.md` before changing data workflows.

## Project layout

- `src/`: application, UI, domain logic, and browser adapters.
- `tests/`: automated tests.
- `assets/`: versioned research and data assets; each asset must be reviewed separately for public redistribution.
- `docs/architecture/`: design and decision records.

## License and asset boundary

Unless otherwise stated by a separate notice, the original software code in this repository is licensed under the MIT License in [`LICENSE`](LICENSE). Copyright: `Copyright (c) 2026 aloudbibles`.

The MIT License applies only to source code and associated documentation that aloudbibles has the right to license. It does not grant rights to third-party Scripture text, source databases, Fingerprint datasets, reviewed theme-chain assets, or any other data for which the project has not established the necessary redistribution rights.

## Publication status

No GitHub repository or public package release has been completed. Do not publish or mirror this working repository or its complete Git history until account, secrets, author metadata, large files, and third-party asset rights have been reviewed.
