# FP02A-A-LUKE15-SEED-V0.1B — Recovered Historical Snapshot

## 1. Identity

Snapshot ID: FP02A-A-LUKE15-SEED-V0.1B
Experiment: FP-MVP-02A
Passage: Luke 15:11–32
Method use: Method B — Controlled Single-Pass
Status: RECOVERED FROM HISTORICAL METHOD-B PROMPT

## 2. Provenance

Recovery source: Historical Passage A Method-B Controlled Single-Pass prompt supplied in the preserved conversation.
Standalone original snapshot file: NOT ESTABLISHED
Original byte-identical snapshot artifact: NOT ESTABLISHED
Semantic reconstruction: NONE
Extraction method: Mechanical extraction of the embedded Active Seed Vocabulary and Concept Definition Packet.

This recovered file does not claim that an independent V0.1B file originally existed. The historical evidence indicates that V0.1B was embedded directly in the Method-B prompt used by the independent analysts.

## 3. Historical Change from V0.1

V0.1B was a boundary-tightened experimental snapshot.

No Method-A proposal was adopted into V0.1B.
The following proposals remained excluded:

- STATE_ALLOCATED
- ACT_DECIDE
- STATE_INTENTION_FORMED

The principal evidence-driven clarification was:

- neutral fallback Concepts remain domain-specific;
- ACT_MOVE must not be used as a generic unknown Action bucket;
- ACT_SPEAK is only a neutral speech fallback;
- ROLE_AGENT is only a neutral actor/role fallback;
- REL_NONE represents absence of a justified stronger semantic relation, not unknown meaning.

## 4. Global Neutral-Fallback Rule

Neutral fallback Concepts are domain-specific. They are not generic UNKNOWN values.

ROLE_AGENT may be used only as a neutral actor/role fallback where an actor is observed but a more specific supplied Role is not justified.

ACT_SPEAK may be used only when the observed principal action is genuinely speech but a more specific supplied speech Concept is not justified.

ACT_MOVE may be used only when the observed principal action is genuinely physical or spatial movement but a more specific supplied movement Concept is not justified.

REL_NONE may be used only when no stronger semantic relation than textual ordering is justified.

If no supplied Action Concept faithfully represents an observed action, do not select ACT_MOVE merely because no better Action Concept exists. Use AMBIGUOUS, NEW_CONCEPT_PROPOSAL, or UNRESOLVED_OBSERVATION as appropriate.

## 5. Role Concepts

### ROLE_AGENT
A neutral acting participant where a more specific supplied structural role is not justified.
Includes: a participant clearly performing an action.
Excludes: use as a generic unknown Role when a specific supplied Role is explicit.

### ROLE_PARENT
A participant acting in the structurally explicit position of parent relative to another participant.
Includes: father or mother where the parent relationship is structurally relevant.
Excludes: generic authority merely because a parent possesses authority.

### ROLE_CHILD
A participant acting in the structurally explicit position of child relative to a parent.
Includes: son or daughter where the parent-child relationship is structurally relevant.
Excludes: generic subordinate or recipient where the parent-child relation is not structurally relevant.

### ROLE_SERVANT
A participant explicitly occupying or performing a servant/subordinate service position.
Excludes: every participant who merely obeys another person.

### ROLE_SPEAKER
A neutral participant whose relevant structural role is speaking.
Use only when a more specific supplied Role would add unsupported meaning.

### ROLE_AUDIENCE
A neutral participant or group receiving speech.
Use only when a more specific supplied Role is not justified.

### ROLE_RECIPIENT
A participant principally receiving an action, transfer, or treatment.
Excludes: merely being mentioned by another actor.

## 6. Action Concepts

### ACT_SPEAK
A neutral speech action where speech is genuinely the observed action and no more specific supplied speech Concept is justified.
Must not be used as a generic unknown Action fallback.

### ACT_MOVE
A neutral physical or spatial movement action where movement is explicitly observed but a more specific supplied movement Concept is not justified.
Must not be used as a generic fallback for an Action observation that is not principally movement.
Resource loss, deprivation, emotional change, disagreement, receipt, decision, or other non-movement observations must not be relabelled ACT_MOVE merely because the supplied vocabulary lacks another Action.

### ACT_DEPART
Move away from a prior location, person, group, or established setting.
Does not automatically imply rejection, abandonment, rebellion, or permanent separation.

### ACT_RETURN
Move back toward a previously occupied location, person, group, or structural setting.
Does not automatically imply repentance, reconciliation, restoration, or forgiveness.

### ACT_GIVE
Transfer possession, provision, or control from actor to recipient.

### ACT_RECEIVE
Receive possession, provision, treatment, or another transferred item.
Use only when receiving is the structurally useful viewpoint.

### ACT_REQUEST
Ask another participant to provide, permit, or perform something.

### ACT_REFUSE
Decline a requested, expected, offered, or available action or participation.
Does not automatically imply hostility, rebellion, or moral fault.

### ACT_RESTORE
Act to return a person, object, standing, condition, possession, or relationship toward a prior or recognized condition.
Use cautiously. The text-based observation must support restoration rather than mere welcome, provision, clothing, celebration, presence, or physical affection.

### ACT_RECONCILE
Act toward resolving a disrupted relationship between parties.
Does not automatically equal forgiveness, welcome, conversation, celebration, or restored status.
Use only when relational reconciliation itself is observed.

### ACT_FORGIVE
Release or cancel a claim, accusation, debt, or intended penalty against an offender.
Does not automatically imply reconciliation, restored trust, restored status, or celebration.
Use only where the Scripture-based observation supports forgiveness rather than where a reader may infer it theologically.

### ACT_QUESTION
Ask for information or explanation.

### ACT_ANSWER
Provide a response to a question, objection, or relevant prior speech.

### ACT_COMMAND
Direct another participant to perform an action.

### ACT_CELEBRATE
Initiate or participate in an explicit act of rejoicing, feasting, or celebration.
Does not automatically equal restoration, forgiveness, or reconciliation.

## 7. State Concepts

### STATE_PRESENT
A participant is structurally present in the relevant location or setting.

### STATE_ABSENT
A participant is structurally away from the relevant location or setting.

### STATE_SEPARATION
Participants, groups, or a participant and prior setting are materially separated.
Does not automatically mean alienation, conflict, or rejection.

### STATE_DEPRIVATION
A participant lacks materially important provision or resources.

### STATE_LOSS
Previously held possessions, resources, position, or another relevant condition have been lost.
Use only when loss itself is the useful structural state.

### STATE_RESTORED
A participant, object, standing, possession, or relationship is shown as returned to a prior or recognized condition.
Use cautiously. Welcome, clothing, ring, shoes, celebration, presence, provision, or physical affection do not individually prove every possible form of restoration.

### STATE_REJECTED
A participant is explicitly refused, excluded, or not accepted in a relevant interaction.
Do not infer from mere conflict.

### STATE_CONFLICT
Two or more participants are in explicit disagreement, opposition, or dispute.

### STATE_ACCEPTED
A participant is explicitly received or accepted in the relevant interaction.
Does not automatically mean full restoration, reconciliation, forgiveness, or restored trust.

### STATE_CELEBRATION
The represented group or setting is explicitly engaged in rejoicing or celebration.

## 8. Ordering and Relation Options

### START
The first Step.

### THEN
The Step is textually ordered after the preceding Step without asserting a stronger semantic relationship.

### REL_NONE
No stronger semantic relation than sequence is responsibly justified.
REL_NONE is not an unknown bucket.

### REL_CONTINUATION
The Step continues substantially the same structural movement.

### REL_RESPONSE
The Step responds to the preceding event, action, speech, or condition.

### REL_CONTRAST
The Step presents a materially contrasting response or movement relative to the preceding Step.

The Method-B prompt explicitly prohibited output of:

- REL_CAUSE
- REL_RESULT
- REL_REVERSAL
- REL_RESOLUTION
- REL_PARALLEL
- REL_ESCALATION

## 9. Resolution Outcomes

The prompt permitted exactly:

- EXISTING_CONCEPT
- AMBIGUOUS
- NEW_CONCEPT_PROPOSAL
- NOT_APPLICABLE
- UNRESOLVED_OBSERVATION

## 10. Recovery Assessment

Snapshot identity: RECOVERED
Parent calibration protocol: RECOVERED
Parent candidate pool: RECOVERED
Boundary-tightening rationale: RECOVERED
Active Concept list: RECOVERED
Concept definitions and exclusions: RECOVERED
Standalone original snapshot file: NOT ESTABLISHED
Original byte identity: NOT ESTABLISHED

## 11. Integrity Statement

New Concept added during recovery: NO
Later vocabulary substituted: NO
Method-B analyst output used to infer omitted Concepts: NO
Passage reanalysis performed: NO
ACT_RESOLVE_TO_ACT adopted: NO
ACT_DECIDE adopted: NO
STATE_INTENTION_FORMED adopted: NO
STATE_ALLOCATED adopted: NO
