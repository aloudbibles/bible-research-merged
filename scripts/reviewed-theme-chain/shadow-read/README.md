# Reviewed Theme Chain Shadow Read

This development-only harness compares one explicitly selected v2 source
Manifest/SQLite pair with its exact, internally approved M1-R2 v3 candidate.
It is a script/test capability, not product wiring.

Call `runReviewedThemeChainShadowRead` with the explicit
`expectedProfileId`, the four asset byte arrays, and the SQL.js WASM bytes.
The call opens independent in-memory Readers, performs source and candidate
lineage checks before comparison, and writes a canonical JSON report to a new
directory under the operating-system temporary directory. The report path is
returned to the caller; absolute paths and temporary-directory names are never
included in report bytes.

The report compares the ten original business tables and Reader records by
stable ID, including duplicate/missing IDs, parent relationships, fields, and
array order. A Reader order difference is representational only when a unique
explicit business-order field, equal parent relationships, and equal business
fields prove that classification; otherwise it blocks product compatibility.
It also records complete v3 Field State and Scripture Identity coverage,
read-only/source-byte preservation, and separate Harness and product outcomes.
Text and source values are compared in memory; reports contain only typed
summaries and SHA-256 digests, not source text, Scripture text, or complete
research prose.

The existing Presentation mapper only accepts the v2 Reader domain model.
Because v3 additionally carries Field State and Scripture Identity, this
harness reports `PRESENTATION_PROJECTION_UNSUPPORTED` instead of coercing v3
data into that model. It neither creates a presentation adapter nor invokes
product navigation, History, Research, transform, or cache behavior.

v2 exposes only its Manifest-selected current Revision, while v3 accepts an
explicit Revision selector. The harness probes an existing historical
Revision through v3 and records the capability difference separately from
current-Revision data equivalence; it does not claim historical data
compatibility when v2 has no selector. Mark remains `UNKNOWN_LEGACY` and
non-navigable; Luke retains its verified CUVS identity. A valid Harness
observation may therefore be `OBSERVATION_CORRECT` while product compatibility
is `NO_GO`.

Run the focused checks from an isolated validation copy with:

```powershell
npm test -- tests/scripts/reviewed-theme-chain/reviewedThemeChainShadowRead.test.ts
```

The focused test builds the approved v3 candidates only in disposable
system-temporary directories. It does not publish candidate assets or modify
the source packages.
