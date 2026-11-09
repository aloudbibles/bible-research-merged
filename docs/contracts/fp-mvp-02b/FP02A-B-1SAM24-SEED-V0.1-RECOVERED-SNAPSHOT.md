# FP02A-B-1SAM24-SEED-V0.1 — Recovered Historical Snapshot

## 1. Identity

- **Snapshot ID:** `FP02A-B-1SAM24-SEED-V0.1`
- **Experiment:** `FP-MVP-02A`
- **Passage:** 1 Samuel 24:1–22
- **Passage category:** Conflict / Retaliation / Forgiveness pressure
- **Method use:** Method B — Controlled Single-Pass
- **Status:** `RECOVERED FROM PRESERVED HISTORICAL AUTHORITIES`

## 2. Provenance and Recovery Boundary

- **Standalone original snapshot file:** `NOT ESTABLISHED`
- **Original byte-identical snapshot artifact:** `NOT ESTABLISHED`
- **Snapshot identity and Active Concept membership:** `RECOVERED`
- **Historical prompt-embedded definition packet:** `NOT AVAILABLE AS AN INDEPENDENT BYTE-IDENTICAL ARTIFACT`
- **Definition packet below:** `BOUNDED RECOVERY / PRESERVATION NORMALIZATION`

Recovery authorities:

1. `FP-MVP-02-CANONICAL-FINGERPRINT-KNOWLEDGE-MODEL-DRAFT-V0.2.md`, which establishes the candidate pools, Concept lifecycle, proposal boundary, and the rule that the active calibration set must be smaller than the candidate pool.
2. `FP-MVP-02A-MINIMAL-SEED-VOCABULARY-CALIBRATION-PROTOCOL-DRAFT-V0.1.md`, which explicitly identifies the Passage B candidate family.
3. The independent GROK and MY Passage B frozen analyst outputs, used to verify the declared snapshot identity, actual use boundaries, abstention behavior, and run-time proposals.
4. The recovered historical Passage B cross-analyst arbitration, used to preserve the final historical disposition without rewriting either analyst SOURCE.
5. The Passage A recovered snapshot, used only as a format and boundary precedent, not as Passage B semantic authority.

The definitions below are concise operational boundaries assembled from those preserved authorities. They do not claim byte-identical recovery of an original standalone definition file. They must not be used to rewrite the two frozen analyst outputs.

## 3. Global Rules

### 3.1 Observation remains authoritative

Raw observation must remain available alongside every Concept Resolution. A Concept is a reusable abstraction, not a replacement for the observed wording.

### 3.2 No forced classification

When no supplied Concept is faithful, use one of the permitted non-selection outcomes rather than forcing a neat Concept ID.

### 3.3 Neutral fallbacks are domain-specific

- `ROLE_AGENT` means a participant functioning as an actor where a more specific supplied Role is not justified.
- `ACT_SPEAK` means the principal observed action is genuinely speech, while no more specific supplied speech Concept is justified.
- `REL_NONE` means no stronger semantic relation is responsibly justified. It is not an unknown bucket.
- `THEN` records textual order without asserting a stronger semantic relation.

### 3.4 Strong relational meanings require explicit support

Non-harm, restraint, dialogue, acknowledgment, request, oath, de-escalation, or physical separation do not automatically establish forgiveness, reconciliation, a forgiven state, a reconciled state, or peace.

### 3.5 Proposals are not adopted Concepts

`NEW_CONCEPT_PROPOSAL` preserves a missing distinction for review. A proposed code is not automatically part of the Active Seed Set or active reusable vocabulary.

## 4. Active Concept Membership

### Roles

- `ROLE_AGENT`
- `ROLE_OPPONENT`
- `ROLE_OFFENDER`
- `ROLE_HARMED_PARTY`
- `ROLE_RECIPIENT`

### Actions

- `ACT_ATTACK`
- `ACT_RESIST`
- `ACT_RETALIATE`
- `ACT_WITHHOLD`
- `ACT_FORGIVE`
- `ACT_RECONCILE`
- `ACT_PROTECT`

### States

- `STATE_CONFLICT`
- `STATE_RECONCILED`
- `STATE_FORGIVEN`
- `STATE_PEACE`

### Ordering and relations

- `START`
- `THEN`
- `REL_RESPONSE`
- `REL_CONTRAST`
- `REL_NONE`

### Operational neutral Concepts additionally evidenced in the frozen outputs

The frozen outputs use neutral cross-passage Concepts from the adopted calibration baseline:

- `ROLE_SPEAKER`
- `ROLE_AUDIENCE`
- `ACT_SPEAK`

Their presence in the outputs is preserved. This section records operational availability and does not silently alter the Protocol’s narrower Passage B candidate-family list.

## 5. Role Concept Definition Packet

### `ROLE_AGENT`

A participant functioning as the active doer of the represented Step.

**Include when:** the participant performs or initiates the Step’s principal observed movement.

**Exclude when:** a more structurally specific supplied Role is justified and materially useful.

### `ROLE_OPPONENT`

A participant positioned in explicit opposition or active conflict relative to another participant.

**Include when:** the Step explicitly presents pursuit, opposition, threat, attack, or an adversarial stance.

**Exclude when:** the participant is merely a recipient, audience, or different party without established opposition.

### `ROLE_OFFENDER`

A participant whose wrongdoing toward another participant is explicitly presented or acknowledged in the represented context.

**Include when:** wrongdoing or harmful conduct is textually established or explicitly acknowledged.

**Exclude when:** conflict alone is present without support for classifying the participant as the wrongdoer in that Step.

### `ROLE_HARMED_PARTY`

A participant who is harmed, threatened, pursued for harm, or presented as the object of another participant’s harmful conduct.

**Include when:** the relevant harm or threat is textually supported.

**Exclude when:** the participant is merely an opponent or audience without established harm exposure.

### `ROLE_RECIPIENT`

A participant who receives an act, commitment, provision, communication outcome, or other directed movement.

**Include when:** receipt is the participant’s relevant Step function.

**Exclude when:** the participant merely witnesses or hears something without functioning as the recipient of the represented act.

### `ROLE_SPEAKER`

A participant whose principal Step function is speaking.

**Include when:** the Step is structurally organized around that participant’s speech.

**Exclude when:** speech is incidental to a different principal action.

### `ROLE_AUDIENCE`

A participant directly addressed or receiving speech as audience.

**Include when:** the represented speech is directed to that participant.

**Exclude when:** the participant’s more important Step function is receipt of a non-speech act or another specific Role.

## 6. Action Concept Definition Packet

### `ACT_SPEAK`

An actor communicates by speech where no more specific supplied speech-action Concept is justified.

**Include when:** speech itself is the principal observed action.

**Exclude when:** the structurally important distinction is a request, promise, command, warning, answer, or another supported specific speech act.

**Information-loss warning:** defense, evidence presentation, acknowledgment, request, oath, or appeal may be materially compressed by this fallback.

### `ACT_ATTACK`

An actor executes or attempts a harmful assault against a target.

**Include when:** executed or attempted attack is textually supported.

**Exclude when:** the observation establishes hostile pursuit, search-for-harm, threat, or intent but not an executed or attempted attack.

### `ACT_RESIST`

An actor opposes, blocks, or withstands another action or pressure.

**Include when:** active opposition to an action or demand is the represented movement.

**Exclude when:** the actor merely refrains from acting, or protects a party without an opposition movement being central.

### `ACT_RETALIATE`

An actor inflicts or attempts responsive harm because of prior harm, threat, or offense.

**Include when:** responsive counter-harm is actually enacted or attempted.

**Exclude when:** a counter-harm opportunity exists but the actor withholds harm.

### `ACT_WITHHOLD`

An actor deliberately refrains from carrying out an available or contemplated action, especially harm, despite having the opportunity or capacity to act.

**Include when:** non-enactment is explicit and structurally consequential.

**Exclude when:** no relevant opportunity, intention, pressure, or available act is established.

### `ACT_FORGIVE`

An actor explicitly releases, remits, or treats an offense as forgiven.

**Include when:** forgiveness or remission is textually established rather than inferred from restraint.

**Exclude when:** the evidence shows only non-retaliation, non-harm, de-escalation, continued dialogue, or temporary restraint.

### `ACT_RECONCILE`

An actor undertakes or completes a movement that explicitly restores a disrupted relationship.

**Include when:** relationship restoration is textually supported as the action’s structural function.

**Exclude when:** the evidence shows only acknowledgment, dialogue, request, promise, non-harm, separation, or temporary de-escalation.

### `ACT_PROTECT`

An actor acts to keep another participant from harm or danger.

**Include when:** harm prevention for the protected participant is clearly supported.

**Exclude when:** “protection” would obscure a more precise mechanism such as restraining one’s own group, withholding harm, escape, or resistance.

## 7. State Concept Definition Packet

### `STATE_CONFLICT`

Two or more participants remain in explicit opposition, dispute, threat, or adversarial relation.

**Include when:** conflict is textually active or remains the supported background condition.

**Exclude when:** disagreement or opposition is not established.

**Boundary:** `STATE_CONFLICT` can coexist with `ACT_WITHHOLD`; conflict does not entail retaliation.

### `STATE_RECONCILED`

A disrupted relationship has been explicitly restored.

**Include when:** the represented state establishes relationship restoration, not merely reduced hostility.

**Exclude when:** the evidence shows only communication, acknowledgment, restraint, request, oath, de-escalation, or physical separation.

### `STATE_FORGIVEN`

An offense or offender is explicitly represented as forgiven.

**Include when:** forgiven status is textually supported.

**Exclude when:** the evidence shows only non-retaliation, non-harm, protection, or willingness to communicate.

### `STATE_PEACE`

Participants are explicitly represented as being in a condition of peace rather than merely experiencing a pause or separation.

**Include when:** peace is established as the resulting relation-state.

**Exclude when:** immediate harm is avoided, the parties separate, conflict pauses, or an oath is exchanged without an explicit peace state.

## 8. Ordering and Relation Definition Packet

### `START`

The first Step in the represented sequence.

### `THEN`

The Step is textually ordered after the preceding Step without asserting a stronger semantic relation.

### `REL_RESPONSE`

The Step responds to a preceding action, event, speech, request, or condition.

**Exclude when:** only temporal succession is established.

### `REL_CONTRAST`

The Step presents a materially contrasting movement or response relative to the preceding Step.

**Exclude when:** the difference is incidental or only sequence is justified.

### `REL_NONE`

No stronger semantic relation than the separately recorded ordering is responsibly justified.

`REL_NONE` is not an uncertainty or unknown value.

## 9. Permitted Resolution Outcomes

- `EXISTING_CONCEPT` — a supplied Concept is faithfully selected.
- `AMBIGUOUS` — more than one supplied interpretation remains viable and no single selection is justified.
- `NEW_CONCEPT_PROPOSAL` — the observation exposes a potentially reusable distinction absent from the Active Seed Set.
- `NOT_APPLICABLE` — the field/domain does not apply to the represented Step.
- `UNRESOLVED_OBSERVATION` — the observation is preserved, but no supplied Concept or bounded alternative set faithfully resolves it.

These outcomes are resolution states, not Scripture Concepts.

## 10. Passage B Proposal Boundary

The following were produced by the MY Passage B run and retained by the historical arbitration as proposals only:

### `ACT_REQUEST`

- **Historical status:** `PROPOSED / NOT ADOPTED`
- **Passage B association:** B4 request component
- **Boundary:** a request seeks an action, commitment, answer, or provision; generic `ACT_SPEAK` loses the request-response structure.
- **Cross-passage status at arbitration:** check deferred to Passage C.

### `ACT_PROMISE`

- **Historical status:** `PROPOSED / NOT ADOPTED`
- **Passage B association:** B5 oath component
- **Boundary:** a promise or oath creates an explicit future-oriented commitment; generic `ACT_SPEAK` loses the commitment function.
- **Second independent passage evidence at arbitration:** `NOT_CHECKED`.

Neither proposal is part of the recovered Passage B Active Seed membership.

## 11. Passage B Boundary Findings Preserved by the Packet

1. `ACT_WITHHOLD` does not automatically imply `ACT_FORGIVE`.
2. `STATE_CONFLICT` can coexist with non-retaliatory action.
3. Dialogue and acknowledgment do not automatically establish `ACT_RECONCILE` or `STATE_RECONCILED`.
4. An oath and physical separation do not automatically establish `STATE_PEACE`.
5. Hostile pursuit/search-for-harm must not be forced into `ACT_ATTACK` where executed or attempted attack is not established.
6. `ACT_PROTECT` may lose the mechanism of restraining one’s own group and therefore remained outside the common core.

## 12. Recovery Assessment

- **Snapshot identity:** `RECOVERED`
- **Passage B Active Concept membership:** `RECOVERED`
- **Global calibration rules:** `RECOVERED`
- **Concept definitions/boundaries:** `BOUNDED RECOVERY / PRESERVATION NORMALIZATION`
- **Standalone original snapshot file:** `NOT ESTABLISHED`
- **Original byte identity:** `NOT ESTABLISHED`
- **Analyst outputs rewritten:** `NO`
- **Arbitration rewritten:** `NO`

## 13. Integrity Statement

- New Concept adopted during recovery: `NO`
- Later vocabulary substituted: `NO`
- `ACT_REQUEST` adopted: `NO`
- `ACT_PROMISE` adopted: `NO`
- Scripture reanalysis performed: `NO`
- GROK/MY differences normalized away: `NO`
- Standalone original snapshot file claimed: `NO`
