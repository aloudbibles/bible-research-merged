# Unified Theme Chain Phase 1 Audit Remediation Decision 001

## Status

**BOUNDED REMEDIATION IMPLEMENTED / PENDING CONTROLLED INDEPENDENT RE-AUDIT**

Phase 1 remains **IMPLEMENTED / INDEPENDENT IMPLEMENTATION AUDIT: REJECTED**.
This decision does not accept the implementation and does not authorize Phase
2, Phase 3, shared-component implementation, or UI cutover.

## Authority and implementation history

Phase 0 is commit
`abe1d7ca65fdb3a9373c905435e083fea3dc2e3d`. Its Phase 1 authorization was
limited to an immutable read-only Presentation Model, structured mapping
errors, a validator, and pure Native/Reviewed adapter foundations. It retained
the existing renderers and did not authorize product UI cutover.

Phase 1 is commit
`9e4efbc9548651cc1554e15334f4f997e8d0915e`. It implemented the Presentation
Model, errors, validator, and substantial Native Formula, Native Chapter Pair,
and Reviewed Theme Chain mapping. The independent implementation audit
returned **REJECTED**. The mismatch between the original phase description and
the delivered mapping is a phase-history and authorization-record problem; it
does not establish that the mapping semantics are correct or accepted.

For accurate implementation history, the existing work is classified as:

- **Phase 1A:** Presentation Model, errors, and validator.
- **Phase 1B:** Native Formula and Chapter Pair mapping.
- **Phase 1C:** Reviewed Theme Chain mapping, including bound Reviewed fields.

Phases 1A/1B/1C remain read-only Application-layer work before UI cutover.
They do not change source authority, persistence, Reader behavior, import
behavior, Scripture or research assets, or product UI. The former renderers
remain in place.

## Bounded remediation

This remediation is limited to the four authorized items:

1. Reconcile the phase history in this decision, the governing specification,
   and `AGENTS.md` without reverting the implemented mappings.
2. Ensure Summary provenance identifies the Reviewed Dataset/Revision when
   Summary content comes from a valid Reviewed binding, while the top-level
   Native Formula identity and Native-entry metadata retain their Native
   identity.
3. Strengthen Presentation validation so entry context, top-level source
   identity, field authority, and field provenance cannot contradict one
   another. Reviewed field provenance must identify the model's bound Dataset
   and a consistent Reviewed Revision; Native field provenance must match its
   Native Formula or Chapter Pair context and cannot claim a Reviewed Dataset.
4. Ensure the Native Chapter Pair context disclosure identifies the Pair as
   Native provenance and does not attach the Reviewed source Revision as a
   Native Revision.

The direct Reviewed entry and Native-bound Reviewed entry must continue to
preserve the same Reviewed research values. This work does not change the
Presentation model contract, introduce a new source kind, or infer authority
from matching content.

## Forward phase boundary

The original Phase 2 and Phase 3 roadmap descriptions are retained as
historical planning text; they must not be interpreted as authority to
reimplement the Native or Reviewed adapters already delivered in Phase 1.
Any future work must be separately defined as a bounded completion,
orchestration, or shared-component slice, with its own authorization.

This decision does not reopen Decisions 11 or 12 and does not alter their
frozen technical semantics. It authorizes no persistence/schema work, importer,
Reader change, asset change, feature integration, shared component, product UI
cutover, or deletion/bypass of the old rendering paths.

## Required next gate

After this bounded remediation, a **Controlled Independent Re-audit** must
assess the exact remediation checkpoint, code, tests, and protected scope.
Until that gate returns an authorized result, Phase 1 remains REJECTED and
Phase 2/3 and UI cutover remain unauthorized.
