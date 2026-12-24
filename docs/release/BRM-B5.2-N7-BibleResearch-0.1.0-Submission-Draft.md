# Bible Research 0.1.0 - Microsoft Store Submission Draft

## Product

- Application name: Bible Research
- Product display version: 0.1.0
- MSIX four-part version: 0.1.0.0
- Identity Name: Aloudbibles.BibleResearch
- Publisher: CN=E2AE7839-0E0B-4F97-B45C-344D5654144F
- Publisher Display Name: Aloud'bibles
- Package Family Name: Aloudbibles.BibleResearch_2g2rqsbkd09fe
- Store ID: 9NTF5DXCXTH6
- Architecture: x64

## Short Description

Bible Research is an offline Bible reading and research workbench for comparing Scripture, searching passages, reviewing formulas, and analyzing Fingerprint structure.

## Detailed Description

Bible Research provides Windows users with local Scripture reading and comparison tools. The app includes CUVS and KJV reading, whole-Bible search, formula indexing, CUVS UI candidate analysis, and native KJV Fingerprint analysis.

The app uses locally packaged resources and preserves existing local History, Research, and formula data. No cloud account, cloud synchronization, account system, or remote service is required for the documented offline-first reading workflow.

## Main Features

- CUVS and KJV Scripture reading
- Left/right Scripture comparison
- Whole-Bible Scripture search
- Formula index and related passage review
- CUVS UI Candidate analysis
- Native KJV Fingerprint analysis
- Local persistent application state

## System Requirements

- Windows 10 or later supported Windows Desktop system
- x64 architecture
- Microsoft Edge WebView2 Runtime
- Minimum package target family: Windows.Desktop 10.0.17763.0

## Offline Functionality

The 0.1.0 package is intended to include CUVS and KJV resources and Fingerprint resources locally. N6-D static and telemetry evidence verifies that local asset responses can be 200 for CUVS and KJV Fingerprint reads and that no external resource request or old formal CUVS Fingerprint request is present in the bounded host evidence.

Cold-start disconnection, CUVS/KJV chapter switching, search, formula-index use, Fingerprint reading, and restart persistence still require final manual verification when the isolated 0.1.0.0 candidate is run in an approved test environment.

## Privacy

Bible Research reads locally packaged Bible and analysis resources. It does not declare an account, cloud synchronization, or remote API feature for this release. The final Partner Center privacy declaration must match the actual permissions and local/persistent behavior in the package and must be completed in Partner Center rather than inferred from this document.

## Scripture and analysis resource rights

The repository MIT license covers software, not bundled Scripture or Fingerprint data. Redistribution approval is **NOT CONFIRMED** for the exact packaged KJV and CUVS resources, the native KJV Fingerprint SQLite, or the CUVS UI Fingerprint candidate. Current manifests establish byte identity and technical provenance, but do not establish a rights holder's permission or a public/open license for these exact files.

Cambridge University Press & Assessment's [Bibles rights and permissions statement](https://www.cambridge.org/jp/universitypress/bibles/about/rights-and-permissions) says Authorized Version rights in the UK are vested in the Crown and administered by Cambridge; that statement does not establish permission for this complete package or worldwide distribution. No source-to-license evidence currently ties the exact CUVS bytes to a rights grant. The KJV Fingerprint manifest identifies its source corpus and validation facts, not redistribution rights; the CUVS candidate manifest likewise is not a license.

Do not describe these resources as approved for redistribution, public domain, or open-licensed until written rights evidence or a legal review is matched to the exact resource identities. This submission draft does not authorize publication or Store submission.

## Visual Assets

Confirmed assets:

- BibleResearch.ico
- Square44x44Logo.png 44x44
- Square71x71Logo.png 71x71
- Square150x150Logo.png 150x150
- Square310x310Logo.png 310x310
- StoreLogo.png 50x50
- Wide310x150Logo.png 310x150
- SplashScreen.png 620x300

The assets use the confirmed deep-blue Bible and mirror/magnifier design. Final start-menu, taskbar, title-bar, Store-listing, and screenshot appearance remains a manual acceptance item.

## Release Build Parameters

The MSIX build and verification scripts support an explicit PackageVersion parameter.

Examples:

```powershell
.\windows\BibleResearch\Build-Msix.ps1 `
  -OutputRoot "C:\Temp\brm-msix-n7-default" `
  -PackageVersion "1.0.3.0"

.\windows\BibleResearch\Verify-Msix.ps1 `
  -PackagePath "C:\Temp\brm-msix-n7-default\BibleResearch-1.0.3.0-x64.msix" `
  -OutputRoot "C:\Temp\brm-msix-n7-default" `
  -PackageVersion "1.0.3.0"

.\windows\BibleResearch\Build-Msix.ps1 `
  -OutputRoot "C:\Temp\brm-msix-release-0100" `
  -PackageVersion "0.1.0.0"

.\windows\BibleResearch\Verify-Msix.ps1 `
  -PackagePath "C:\Temp\brm-msix-release-0100\BibleResearch-0.1.0.0-x64.msix" `
  -OutputRoot "C:\Temp\brm-msix-release-0100" `
  -PackageVersion "0.1.0.0"
```

The formal candidate must remain isolated outside the repository and must not be installed over or as a downgrade of the existing 1.0.3.0 test installation.

## Release Audit Summary

The formal 0.1.0.0 candidate package was built outside the repository and passed MakeAppx unpack verification. Package facts:

- Size: 52,352,105 bytes
- SHA-256: 0aaec043d417eb1fa30d3a7c63676686edea6715cbfd539fe9b1d72724a35ca0
- Files: 53
- Identity: Aloudbibles.BibleResearch
- Publisher: CN=E2AE7839-0E0B-4F97-B45C-344D5654144F
- Architecture: x64
- Host executable: BibleResearch.exe
- Entry point: Windows.FullTrustApplication

The 1.0.3.0 compatibility candidate also passed the build and resource verification flow.

## Pre-Submission Checklist

- [x] Store Identity unchanged
- [x] Publisher unchanged
- [x] Package Family Name unchanged
- [x] x64 architecture
- [x] runFullTrust capability retained
- [x] WPF executable present
- [x] WebView2 dependencies present
- [x] CUVS resources present
- [x] KJV resources present
- [x] Native KJV Fingerprint resource present
- [x] CUVS UI Candidate Fingerprint resource present
- [x] Formal CUVS production Fingerprint resource excluded
- [x] JND resources excluded
- [ ] Isolated Windows test environment 0.1.0.0 cold-start verification
- [ ] Final screenshot package
- [ ] Start menu/taskbar/title-bar visual confirmation
- [ ] Data persistence UI confirmation in an isolated test profile
- [ ] Partner Center submission fields
- [ ] Certificate/signing decision for Store submission
- [ ] Store upload

## Human Manual Acceptance

The following cannot be claimed without separate evidence:

- Cold-start after true network disconnection
- CUVS/KJV switch and restart behavior
- Fingerprint cold-start reading
- Search and formula-index behavior after restart
- History, Research, and formula persistence in a 0.1.0.0 package
- Start menu, taskbar, and title-bar icon appearance
- Partner Center screenshots and listing preview

No user Profile was modified during this release freeze.
