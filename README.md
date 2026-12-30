# Bible Research Workspace

> **Release status:** Bible Research is published in Microsoft Store for Windows. The availability of the Windows app does not, by itself, authorize public redistribution of every source or data asset in this repository. GitHub repository visibility is a separate decision.

Bible Research Workspace (`Bible Research Workbench`) is a research-oriented Scripture reading and comparison application. It combines side-by-side reading, canonical chapter navigation, whole-book search, formula indexing, theme-chain research, and auditable comparison history in one interface.

## Install (Windows)

[Install Bible Research from Microsoft Store](https://apps.microsoft.com/detail/9NTF5DXCXTH6)

Store ID: `9NTF5DXCXTH6`. The released Windows app has been reported as successfully installed and used. macOS packaging and publication are currently deferred.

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
- The Microsoft Store Windows release does not establish separate PWA/browser or macOS release acceptance.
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

## GitHub repository visibility

The Windows application is available in Microsoft Store, and the Windows/macOS integration work has been merged into the GitHub `main` branch. **Public repository visibility has not been authorized by the Store publication alone.** Before changing the repository from private to public, review the current tree and reachable history for secrets, personal data, credentials, build artifacts, and data assets that should not be redistributed. Confirm that any Git LFS assets and their provenance are appropriate for public access. Remove or separate restricted assets before making the repository public, rather than relying on `.gitignore` to hide already-tracked content.

The MIT software license does not automatically cover third-party data. Keep asset-specific notices and rights decisions separate from the application release status.
