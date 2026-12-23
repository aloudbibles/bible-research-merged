# BRM Generic Approved Analysis Package Runtime V1

## Status

The browser approved-analysis runtime is registry-based. Ruth is the sole
registered production package. Future approved Books are added by package
registration, not by another Book-specific runtime or marker branch.

## Package identity

`ApprovedAnalysisPackageIdentity` separates:

- `packageId`: the approved package version;
- `sourceWorkCode`: the native approved L2 source;
- `osisBookCode`: the canonical OSIS Book;
- `bookNumber`: canonical coordinate metadata;
- `contractVersion`: the approved package contract version.

Localized names and physical storage identities are excluded. Identity
validation uses the existing canonical 66-Book catalog.

## Generic boundaries

The generic Application modules under `src/application/l2l3/` define:

- canonical and approved package identities;
- exact canonical Step addresses and catalog lookup;
- package and immutable package registry contracts;
- generic Step analysis source and projection orchestration.

The generic catalog is derived from validated L2 artifacts. It rejects
duplicate Step addresses, mismatched package identity, invalid coordinates,
unknown canonical Books, chapter boundaries, duplicate L2 record IDs, and
conflicting record ranges. It has no Ruth-specific Step ranges or 16-Step
assumption.

## Exact L2/L3 binding

Each package owns one internally consistent identity, Step catalog, L2
repository and L3 repository. L3 traits and hotspots remain selected only by
the exact approved L2 record ID. Approved-empty L3 is a successful
`hasApprovedPackage: true` result with empty relationship and hotspot arrays.

## Registry and runtime

`ApprovedAnalysisPackageRegistry` performs deterministic lookup by
`sourceWorkCode + osisBookCode`. It rejects duplicate applicability and
conflicting or duplicate package IDs.

`ApprovedAnalysisRuntimeState` is `LOADING`, `READY` or `FAILED`. The browser
runtime owns no mutable global singleton. The production registry contains
one package: `CUVS / Ruth`.

## Browser loader

The browser loader boundary accepts integrity-bound asset descriptors and
publishes only a validated package. The Ruth registration retains the existing
approved asset hashes and projection-guide hash. Integrity verification,
parsing, approval validation, package identity validation, exact catalog
construction and exact L3 binding remain fail-closed.

The bundled-authority shortcut may remain for the current Ruth baseline:
the existing browser runtime has a bounded bundled fast composition path
before the lazy verified load. This is deferred technical debt, not a generic
loader contract; no package runtime may require or depend on that shortcut.

## Source selection

The generic `StepAnalysisAdapter` uses the registry:

- an exact native package wins;
- for a displayed KJV address, CUVS/Ruth is projected only by a validated
  reviewed projection policy;
- JND and other sources or Books without a package return no approved source;
- the CUVS L2 and L3 identities remain unchanged for KJV projection.

## Marker augmentation

Approved Scripture marker augmentation consumes the registered package catalog
and exact `StepAnalysisAdapter.appliesTo(...)` lookup. Marker keys use
`approved-analysis` and include the runtime Work, canonical OSIS Book,
chapter and Step. The current UI no longer owns Ruth Chapter or range tables.

## Ruth registration

Ruth remains the first and only production package:

- source Work: CUVS;
- canonical OSIS Book: Ruth;
- canonical book number: 8;
- approved Steps: 16;
- package ID: `BRM-L2-L3-RUTH-1-4-PILOT-01`;
- contract version: V1.

The existing approved L2/L3 bytes are unchanged. CUVS is native for all 16
Steps. KJV safely projects all 16 through the unchanged reviewed guide.
Approved-empty L3 remains supported. The KJV UI says that CUVS owns the
analysis source and does not claim native KJV L2/L3.

## Ruth legacy compatibility

The existing Ruth capability exports and browser runtime remain thin
compatibility surfaces. They delegate to the generic catalog, package and
registry. New generic code uses package identity, registry lookup and generic
Step addresses rather than Ruth-specific exports.

## Protected scope

This runtime introduces no John package, KJV L2/L3 data, asset publication,
Scripture, Fingerprint, projection-guide, History or Research mutation.

## Validation

Run the focused generic and Ruth suites, strict project typecheck and build:

```powershell
npx vitest run tests/application/l2l3/approvedAnalysisPackage.test.ts tests/application/l2l3/crossWorkAnalysisAdapter.test.ts tests/application/l2l3/ruthL2L3ReadModel.test.ts tests/platform/browser/createBrowserRuthL2L3Pilot.test.ts tests/components/StepObservationRelationshipPanel.test.tsx tests/components/StructureStepResearchCard.test.tsx tests/application/fingerprint/crossWorkFingerprintProjection.test.ts
npx tsc -p tsconfig.json --noEmit
npm run build
```

Real-browser validation used the fixed task-owned port `5178` and passed:

- CUVS Ruth 1-4 exposed 16 native approved Step markers (4 markers per Chapter);
- KJV Ruth 1-4 exposed 16 projected approved Step markers without new KJV
  identities;
- Ruth Step 4 observation and relationship disclosures retained their existing
  content and source attribution;
- CUVS Step 4 showed CUVS/CUVS/native;
- KJV Step 4 showed KJV/CUVS/projected;
- Step marker activation selected no Verse;
- Ruth 4 Step 4 floating card remained near its marker;
- John 1 exposed no approved-analysis leakage.

The task-owned Vite process was stopped after browser validation. Remaining
listeners in `5173-5179` are recorded at the final cleanup verification.
