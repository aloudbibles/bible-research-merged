# BRM Ruth L2/L3 UI Read-Model Pilot V1

Pilot: `RUTH-L2-L3-UI-READ-MODEL-01` (approved pilot id `BRM-L2-L3-RUTH-1-4-PILOT-01`).

## Scope

For exactly one address — **CUVS Ruth 1 Step 1** (source range Ruth 1:1-5) — a
selected Scripture Step maps to the exact approved L2 Step record, which drives
the **观察** (Observation) tab. That L2 record id then selects the approved L3
objects, which drive the **关系** (Relationship) tab. Every other address keeps
its existing behavior unchanged (Theme Chain / Fingerprint fallback).

The pilot is read-only. It performs no mutation, no History write, no Research
write, no Verse selection, no network or `docs/` fetch, and no model call.

## Approved authority (bundled byte-for-byte)

Copies live in `assets/l2-l3-pilot/ruth-1-4/` and are verified at runtime by
SHA-256 over the exact bytes before use.

| File | SHA-256 |
|---|---|
| `l2-approval-manifest.json` | `18c40d528a9bba22ee7ddb488eba18548255fe06438b2421fd3a6aab6038eec5` |
| `ruth-1.l2.json` | `d03d95fd1753f91c0c7dcf3e42927476a6aff34605e50013e97d6f2a1ef5c306` |
| `l3-approval-manifest.json` | `0a57232f579b0a312c9b17296471ceec44d4b3b6b0cc4dea9f20c56df70af18b` |
| `ruth-1-4.l3.json` | `22ae4ba57030c546e8202d5333090cf1d746b586cae16741ffd80a7ecebe8125` |

- L2 owner approval commit `d47161cd98750258cd32b0055eb29db19e4bba89`; L3 owner approval commit `4258e4e2828e749e1d0e167a25cdf0de0f4a6222`.
- L2 Step 1 record id `sha256:5064252ffe2a1db64f0d029fce58b8a46efff54b8327bd1b0881e7b9f632335f`; L2 chapter record id `sha256:7b6adf1c79bb0058bf78395bd000f98c8dd780447017be9b3bdbacb1400ff8cf`.
- The originals under `docs/pilots/active/l2-l3-ruth-1-4/` are unchanged and
  remain the authority; a test asserts the copies are byte-identical.

## Layers

- Application `src/application/l2l3/ruthL2L3ReadModel.ts`: read-model types,
  `L2ObservationReadRepository` / `L3RelationshipReadRepository`, and
  `createRuthL2L3PilotCapability`, which validates pilot id, manifest binding
  (`approved_l2_input.approval_manifest_sha256`), ADMITTED_EXACT admission,
  chapter and Step record ids, address and `transform.status == complete`. Any
  mismatch throws.
- Platform `src/platform/browser/createBrowserRuthL2L3Pilot.ts`: `?raw` bundled
  assets, lazy one-time SHA-256 verification, fail-closed on any failure.
- Presentation `src/components/StepObservationRelationshipPanel.tsx`: tabs,
  messages and collapsed technical details. Imports only the Application layer.
- Composition `src/main.tsx` injects the capability; `App` → `Passage` →
  `StructureStepResearchCard` pass it as an optional prop.

## Selection chain

`pane.workCode` + structure Step (book, chapter, stepOrder, start/end verse)
→ `appliesTo` (exact pinned address) → `l2.readStep` → L2 `recordId`
→ `l3.readForL2Record` selects only traits/hotspots whose `l2_record_ids`
contain that id. Step 1 has exactly one relationship
(`trait:r1s1-naomi-separated`) and no hotspots.

## UI behavior

- Default tab 观察; tab switching changes only the tab. It does not change the
  active Step, select a Verse, or write History/Research.
- Technical ids and codes appear only inside collapsed 技术详情.
- Distinct messages: L2 unavailable "本段暂无已批准的观察数据。"; L3 unavailable
  "本段暂无已批准的关系分析。"; approved package with no relations
  "当前 Step 暂无关系判断。".
- For the pinned address the legacy Fingerprint fallback block is suppressed
  (no fake fallback); heading, Close and Theme Chain content remain.

## Failure behavior

Hash mismatch, parse failure, identity mismatch or any read error yields no L2
record and `hasApprovedPackage: false`. There is no fallback to unapproved data.

## Non-goals

No other chapter, Work, or Step; no L1 generation; no schema or asset change to
Fingerprint/Scripture/History/Research; no install/remove capability.

## Provenance note

The execution prompt was truncated after "Step 6: implement the bounded read
repository" (it ends at the two repository interfaces). The UI wiring, tests
and acceptance criteria above were inferred from the stated objective and
rules, not from explicit instructions.

## Cross-Work Approved Analysis Adapter V1

The approved Ruth package remains CUVS-native. Canonical OSIS identity `Ruth`
and canonical `bookNumber: 8` are metadata for cross-Work coordination;
display names and physical storage IDs do not participate in identity matching.

`src/application/l2l3/canonicalBookCatalog.ts` wraps the existing canonical
catalog. `src/application/l2l3/crossWorkAnalysisAdapter.ts` provides the
runtime-address, approved-source catalog, native/projected source selection,
projection policy, and combined Step analysis boundary. CUVS remains native;
KJV may safely display the same approved CUVS L2/L3 record only through the
reviewed CUVS-to-KJV projection guide. It does not create or relabel native KJV
L2/L3 records.

The browser runtime reuses the existing hash-verified Ruth assets and the
unchanged projection guide. Ruth 1 Step 1, Verses 1-5, uses
`NATIVE_EXACT` for CUVS and `PROJECTED_CANONICAL` with
`SAME_CANONICAL_RANGE` for KJV. Both views retain L2 record
`sha256:5064252ffe2a1db64f0d029fce58b8a46efff54b8327bd1b0881e7b9f632335f`
and L3 trait `trait:r1s1-naomi-separated`. Unknown sources and unsafe ranges
fail closed. The UI distinguishes the displayed Scripture Work from the CUVS
analysis source.

Protected artifacts, projection mappings, Scripture, and History/Research data
remain unchanged. No KJV L2/L3 artifacts or identities are created.

Focused validation:

- `npx vitest run tests/application/l2l3/crossWorkAnalysisAdapter.test.ts tests/application/l2l3/ruthL2L3ReadModel.test.ts tests/platform/browser/createBrowserRuthL2L3Pilot.test.ts tests/components/StepObservationRelationshipPanel.test.tsx tests/components/StructureStepResearchCard.test.tsx tests/application/fingerprint/crossWorkFingerprintProjection.test.ts`
- `npx tsc -p tsconfig.json --noEmit`
- `npm run build`
