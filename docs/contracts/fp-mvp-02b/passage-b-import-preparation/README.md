# Passage B historical import preparation

Package: `FP-MVP-02A-PASSAGE-B-METHOD-B-IMPORT-PREPARATION-001`.
Starting HEAD: `94e40b90fae81818ec9067cf48abbe6c1605a5e0`.
Status: `FP02A-B-PREP-AUD-001 REMEDIATED / PENDING INDEPENDENT RE-REVIEW`.

The independent preparation review returned
`REJECT_PENDING_PREPARATION_REMEDIATION`. This bounded remediation addresses only
`FP02A-B-PREP-AUD-001`: candidate-level witness provenance, field-specific future
acceptance assertions, and directly affected mapping/hash bindings. It does not
claim independent review acceptance or reopen previously passed preparation work.

This is legacy historical-import preparation, not product-native Fingerprint
generation. The [Preparation Definition](../../../architecture/HISTORICAL-CALIBRATION-ARTIFACT-IMPORT-PREPARATION-ACCEPTANCE-001.md),
[accepted persistence boundary](../../../architecture/FINGERPRINT-SQLITE-PERSISTENCE-CORE-V1.md)
and [D2](../../../architecture/FP-SQLITE-HISTORICAL-SINGLE-ALTERNATIVE-AMBIGUITY-COMPATIBILITY-D2.md)
govern the projection. No implementation, schema or existing evidence changed.

## Representations and identity

SOURCE remains the unchanged recovered analyst evidence one directory up.
PREPARED is the two JSON wrappers here. PERSISTED does not exist in this gate.
Only each wrapper's `draft` is Core input; `intendedRevisionNumber` is an
expectation, not a fabricated repository Revision identity.

Both candidates use canonical `1Sam`, chapter 24, verses 1-22, METHOD_B,
independent Artifact keys, intended Revision 1 and null parent/supersedes.
GROK retains B-1 through B-5; MY retains B1 through B5. Their historical
heading labels and source ranges are retained independently, without repair.
Neither analyst is a Revision of the other.

Keys and step:/resolution:/proposal: identities are PREPARATION_ASSIGNED_IDENTITY,
not recovered historical identities or authorization credentials. Repository-owned
Passage, witness, vocabulary, Artifact and Revision IDs have not been generated.
Historical proposal IDs and Step IDs remain separately available.

## Witness attestation and mapping

The coordinator supplied the following current attestation in the preparation
resumption prompt:

> The Chinese Scripture witness supplied for the historical FP-MVP-02A Passage B
> GROK and MY calibration was CUVS, simplified Chinese Union Version.

This is COORDINATOR_ATTESTED provenance, not GROK/MY historical metadata.
It resolves the preceding preparation blocker, `witness.workCode`.

| Field | Prepared value | Authority |
|---|---|---|
| workCode | CUVS | COORDINATOR_ATTESTED |
| languageCode | zh-Hans | PREPARATION_MAPPING_DECISION, based on the attested simplified-Chinese CUVS witness |
| sourceVersion | null | EXPLICIT_UNKNOWN |
| contentHash | null | EXPLICIT_UNKNOWN |

Original witness byte identity and historical witness-byte authentication remain
NOT ESTABLISHED. No currently installed Work metadata or content digest is used.
The attestation is not written back into analyst SOURCE, raw TXT, arbitration
or the recovered Seed. Source-file hashes identify analyst evidence, not witness
text bytes or authenticated historical generation.

Both prepared drafts now independently carry the complete machine-readable
`steps[0].extension.witnessProvenance` payload inside their persisted Step boundary.
This is preparation provenance, separate from `artifactEvidence`'s unchanged
historical SOURCE. Work/language values, authority and false
`historicalAnalystMetadata` flags are explicit; null version/hash values each have
`historicalStatus: NOT_ESTABLISHED`. Original byte identity and authentication
also remain `NOT_ESTABLISHED`.

`WITNESS-PROV-01` through `06` require literal field/authority equality for each
candidate and both loaded supplied/resolved representations. `WITNESS-PROV-07`
compares every complete candidate-carried payload with its prepared, immediate
load and fresh-instance reopened values and an explicit expected payload.
`WITNESS-PROV-08` checks separate analyst Artifact/Revision bindings, not inferred
identity from the shared witness. These are future assertions, not executed
SQLite acceptance.

## Same-field historical multiplicity

The coordinator separately authorized lossless typed-plus-extension preservation
of MY's same-Step ACTION multiplicity, with no Core or SOURCE change:

| Step | Original SOURCE ACTION order | Core typed ACTION | Additional complete historical Resolution |
|---|---|---|---|
| B2 | ACT_WITHHOLD, ACT_PROTECT | ACT_WITHHOLD | ACT_PROTECT |
| B3 | ACT_SPEAK, ACT_WITHHOLD | ACT_SPEAK | ACT_WITHHOLD |
| B4 | ACT_SPEAK acknowledgment, ACT_REQUEST proposal | ACT_REQUEST proposal | ACT_SPEAK acknowledgment |

B4's proposal occupies the typed slot to retain normal proposal persistence
semantics. This is a Persistence representation decision, not historical priority,
semantic superiority or arbitration preference.

Every Step's `extension.historicalResolutionOrder` records all original Resolution
ordinals, domains, identities, storage classifications and prepared pointers.
Affected Steps retain the additional complete ordinary records in
`extension.additionalHistoricalResolutions`, and explicit no-priority metadata in
`extension.sameFieldMultiplicity`. Reconstruction follows SOURCE ordinals, never
typed-array placement. Historical information loss is NONE.

MY has 28 historical Resolutions: 25 typed, including one D2 field, plus three
complete ordinary extension-preserved records. These three identities are durable
extension content, not extra relational Resolution rows or first-class entities.
Each extra ordinary record was separately validated through the existing ordinary
Core validator using an isolated single-record projection, without changing the
prepared candidate. Extensions do not bypass typed validation or proposal rules.

## MY B1 D2 boundary

Only MY B1 ACTION uses the accepted D2 representation. It retains AMBIGUOUS,
historical selection NONE and exactly one ACT_ATTACK alternative, with the exact
SOURCE summary, observations, uncertainty, range, pressure and diagnostics.
GROK B1 remains ordinary EXISTING_CONCEPT / ACT_ATTACK with its own warning.
Arbitration wording is never substituted.

The serializable `compatibilityCommand` is not a receipt. Later separately
authorized execution must call
`prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite(command, draft)`
to create a fresh runtime-recognized receipt. No receipt was saved or used to
persist Passage B. D2 is not used for secondary records, proposals or other Steps.

## Vocabulary and proposals

Both drafts use snapshot code `FP02A-B-1SAM24-SEED`, version `V0.1`, corresponding
to historical identity `FP02A-B-1SAM24-SEED-V0.1`. Their definition contains the
exact [recovered snapshot Markdown](../FP02A-B-1SAM24-SEED-V0.1-RECOVERED-SNAPSHOT.md).
Identity and Active membership are RECOVERED; the definition packet is BOUNDED
RECOVERY / PRESERVATION NORMALIZATION; a standalone original snapshot is NOT
ESTABLISHED. FROZEN marks this preparation dependency, not Concept adoption or
authenticated original bytes.

MY B4 ACT_REQUEST and B5 ACT_PROMISE remain NEW_CONCEPT_PROPOSAL, PROPOSED,
NOT ADOPTED, with complete SOURCE proposal evidence and NOT_CHECKED second-passage
status. Neither is inserted into Active Seed membership. GROK has no proposals.

## Package files

- [grok.prepared.json](grok.prepared.json): ordinary GROK candidate.
- [my.prepared.json](my.prepared.json): independent MY candidate and explicit B1 D2 command.
- [grok.source-preservation.json](grok.source-preservation.json) and
  [my.source-preservation.json](my.source-preservation.json): raw/SOURCE/fixture
  hash bindings, provenance, identity assignments and sequential preparation gates.
- [import-manifest.json](import-manifest.json): frozen keys, candidate classifications,
  protected evidence/dependency/fixture hashes and no-execution boundaries.
- [source-to-persistence-mapping.json](source-to-persistence-mapping.json): complete
  field-level matrix and named SOURCE inventory.
- [source-to-persistence-mapping.md](source-to-persistence-mapping.md): conversion
  rules, classification totals and reconstruction procedure.
- [arbitration-disposition.md](arbitration-disposition.md): established assessment-only exclusion.
- [excluded-evidence.md](excluded-evidence.md): evidence and operations not persisted.
- [unresolved-preparation.md](unresolved-preparation.md): explicit optional gaps and no remaining required blocker.
- [expected-acceptance-assertions.json](expected-acceptance-assertions.json): 46 future
  isolated acceptance assertions, NOT EXECUTED.

## No-write validation

GROK passed ordinary Core validation before MY construction. MY's 24 ordinary typed
records excluding B1, all three extra ordinary records and both proposals passed.
The exact B1 ordinary projection was rejected; D2 class eligibility, explicit record
authorization and complete-draft receipt preparation passed in memory.
Ordinary singleton rejection remained in force afterward; a synthetic two-alternative
control passed. A serialized receipt was rejected.

The existing esbuild dependency bundled only current Core validation and its Core
dependencies in memory. No Platform or SQLite module was imported. JSON syntax,
all mapping targets, direct SOURCE spans/values, independent named-field coverage,
all 65 caller-owned identities, package references, hashes, exact recovered Seed
content and every protected preservation Manifest entry were checked.

Later acceptance must compare canonical validated PREPARED with `suppliedArtifact`,
then complete supported resolved content by shared semantic identity, and finally
the complete pre/post-export reopened resolved representations. First-resolver
shared metadata is not overwritten by a later candidate's incidental metadata.
All extension-preserved Resolutions and order metadata participate in equality.

NO SQLITE WRITE. NO HISTORICAL IMPORT EXECUTION. NO PRODUCTION IMPORT.
NO SOURCE REWRITE. NO CONCEPT ADOPTION. No third arbitration Artifact, Scripture
reanalysis, comparison execution, C/D authorization or D2 architecture change.

Remediation-only no-write validation rechecks ordinary/D2 validation, all unchanged
historical payloads and multiplicity, mapping coverage, and disk hash bindings.
In-memory negative provenance probes require rejection of authority substitution,
false analyst attribution, invented version/hash, false byte authentication and
missing provenance. They do not execute persistence or establish historical unknowns.

Next gate: INDEPENDENT FP-MVP-02A PASSAGE B HISTORICAL IMPORT PREPARATION RE-REVIEW.
Do not begin it or isolated Persistence Acceptance automatically.
