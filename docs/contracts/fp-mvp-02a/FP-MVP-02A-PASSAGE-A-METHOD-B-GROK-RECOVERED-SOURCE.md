# Recovered Historical Source

- **Source file:** `GROK-RAW-PASTE.txt`
- **Transformation:** mechanical readability repair only
- **Semantic rewriting:** none intended
- **Raw SHA-256:** `cb77c37a60c6780d735437b569aab171cd66194d9fc9f927dcaba0f146f1ff7c`

---

## BEGIN MECHANICALLY REPAIRED HISTORICAL ARTIFACT

# FP-MVP-02A Passage A — Method B Controlled Single-Pass

##

## 1. Analysis Identity

 **Passage:** Luke 15:11–32
 **Method:** B — Controlled Single-Pass
 **Seed Vocabulary Snapshot:** FP02A-A-LUKE15-SEED-V0.1B
 **Method A Output Used:** NO
 **Prior FP-01 Fingerprint Used:** NO
 **Other Analyst Output Used:** NO
 ##

## 2. Coarse Structural Summary

A man has two sons. The younger requests and receives his share of the property, departs to a distant place, and exhausts his resources amid famine. He resolves to return and states unworthiness; the father sees him from afar, runs, embraces him, orders clothing/ring/shoes and a feast, and they celebrate the son as dead-and-alive / lost-and-found. The older son, returning from the field, learns of the feast, refuses to enter, and protests the disparity; the father affirms the older son's ongoing share and the propriety of rejoicing over the recovered brother. The older son's final response is unstated.
 ##

## 3. Structural Steps + Concept Resolutions

 ### S01
 ####

#### Observation

**sourceRange:** Luke 15:11–12

**sourceSummary:** A man has two sons; the younger asks the father for his share of the inheritance; the father divides the property between them.

**actorObservation:** Younger son (request); father (division).

**actionObservation:** Younger son requests his due share; father divides/gives the property to the sons.

**targetObservation:** Father (as recipient of request); property/share (as object of division).

**resultingStateObservation:** Property has been divided and transferred to the sons.

**relationOrOrderingObservation:** START

**uncertainty:** Low. Text explicitly states the request and the father's division.
 ####

#### Actor Role Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**alternativeConcepts:** ROLE_CHILD, ROLE_PARENT, ROLE_AGENT

**reason:** Both younger son (as child requesting) and father (as parent acting) are structurally active; no single Role covers both without loss.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Action Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**secondaryConcepts:**
**alternativeConcepts:** ACT_REQUEST, ACT_GIVE

**reason:** Request and subsequent transfer are both explicit and materially sequential within the coarse step; selecting one privileges one participant's action.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO

**MULTI_ACTION_PRESSURE:** YES
 ####

#### Target Role Resolution

**resolutionOutcome:** NOT_APPLICABLE

**selectedConcept:**
**alternativeConcepts:**
**reason:** Primary target of the request is the father (participant), but the division targets property; mixed and not cleanly a single Role.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Resulting State Resolution

**resolutionOutcome:** UNRESOLVED_OBSERVATION

**selectedConcept:**
**alternativeConcepts:**
**reason:** Division and transfer occurred, but no supplied state precisely captures "property divided and held by sons" without adding premises about loss or separation.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Relation / Ordering Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** START

**alternativeConcepts:**
**reason:** Opening event of the narrative chain.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Step-Level Pressure

**MULTI_PARTICIPANT_PRESSURE:** YES

**GRANULARITY_PRESSURE:** YES

**RESOLUTION_NOTE:** Request and transfer are tightly sequential; grouping preserves the initiating transaction while pressure exists for finer split.
 ### S02
 ####

#### Observation

**sourceRange:** Luke 15:13

**sourceSummary:** Not many days later the younger son gathers everything and goes to a distant country, where he lives wastefully and squanders his property.

**actorObservation:** Younger son.

**actionObservation:** Gathers all he has and departs to a far place; there he wastes his resources.

**targetObservation:** Distant country; his property/resources.

**resultingStateObservation:** Younger son is away; resources are being/have been squandered.

**relationOrOrderingObservation:** THEN

**uncertainty:** Low on departure and waste; "任意放荡" is general.
 ####

#### Actor Role Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** ROLE_CHILD

**alternativeConcepts:** ROLE_AGENT

**reason:** Explicitly the younger son acting in relation to the prior family setting.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Action Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**secondaryConcepts:**
**alternativeConcepts:** ACT_DEPART, ACT_MOVE

**reason:** Departure is explicit; squandering is non-movement resource loss. No single Concept covers both; ACT_DEPART is closer for the spatial element but incomplete.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO

**MULTI_ACTION_PRESSURE:** YES
 ####

#### Target Role Resolution

**resolutionOutcome:** NOT_APPLICABLE

**selectedConcept:**
**alternativeConcepts:**
**reason:** Targets are location and property, not participants.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Resulting State Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**alternativeConcepts:** STATE_ABSENT, STATE_SEPARATION, STATE_LOSS

**reason:** Absence and separation from the prior setting are clear; resource loss is also explicit but progressive.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Relation / Ordering Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** THEN

**alternativeConcepts:** REL_CONTINUATION, REL_NONE

**reason:** Sequential after the division; no stronger causal claim required.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Step-Level Pressure

**MULTI_PARTICIPANT_PRESSURE:** NO

**GRANULARITY_PRESSURE:** YES

**RESOLUTION_NOTE:** Departure and subsequent wasting are narratively linked but distinct in kind.
 ### S03
 ####

#### Observation

**sourceRange:** Luke 15:14–19

**sourceSummary:** Having spent everything and encountering severe famine, he becomes destitute, attaches himself to a local man, is sent to feed pigs, longs for the pods, and no one gives him any. He comes to himself, notes his father's hired servants have food, and resolves to go to his father, confess offense against heaven and father, and ask to be treated as a hired servant.

**actorObservation:** Younger son (primary); local man (sends him).

**actionObservation:** Experiences deprivation; goes to a local man and is sent to feed pigs; comes to himself and decides/resolves to return and speak a confession of unworthiness.

**targetObservation:** Local man / pigs / pods (deprivation); father (intended destination and addressee).

**resultingStateObservation:** Younger son is in deprivation and has resolved to return and confess.

**relationOrOrderingObservation:** THEN

**uncertainty:** Moderate on the precise internal sequence of "醒悟" versus the planned speech.
 ####

#### Actor Role Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** ROLE_CHILD

**alternativeConcepts:** ROLE_AGENT

**reason:** Continues as the son; the local man is secondary.

**informationLostByAbstraction:** Local man's agency is backgrounded.

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Action Resolution

**resolutionOutcome:** UNRESOLVED_OBSERVATION

**selectedConcept:**
**secondaryConcepts:**
**alternativeConcepts:** ACT_RETURN (intended), ACT_SPEAK (planned)

**reason:** The principal structural movements are deprivation/attachment/labor plus an internal resolution to return and speak. No single supplied Concept captures the resolution/decision without forcing return (not yet executed) or speech (not yet spoken).

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO

**MULTI_ACTION_PRESSURE:** YES
 ####

#### Target Role Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**alternativeConcepts:** ROLE_PARENT, ROLE_AGENT

**reason:** Intended target of return and speech is the father; actual targets in the deprivation phase are non-participant.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Resulting State Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** STATE_DEPRIVATION

**alternativeConcepts:** STATE_ABSENT

**reason:** Explicit lack of food/resources is the dominant resulting condition prior to the resolution.

**informationLostByAbstraction:** The internal resolution itself is not a state Concept.

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Relation / Ordering Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** THEN

**alternativeConcepts:** REL_CONTINUATION

**reason:** Follows the squandering.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Step-Level Pressure

**MULTI_PARTICIPANT_PRESSURE:** YES

**GRANULARITY_PRESSURE:** YES

**RESOLUTION_NOTE:** Deprivation sequence and the "coming to himself"/resolution are compressed; the planned speech is not yet executed.
 ### S04
 ####

#### Observation

**sourceRange:** Luke 15:20

**sourceSummary:** He rises and goes to his father. While still far off, the father sees him, is moved with compassion, runs, embraces his neck, and kisses him.

**actorObservation:** Younger son (goes); father (sees, is moved, runs, embraces, kisses).

**actionObservation:** Younger son returns toward the father; father runs to him and physically embraces/kisses him.

**targetObservation:** Father (destination); younger son (recipient of embrace).

**resultingStateObservation:** Son is approaching/has begun return; father has initiated physical welcome/embrace.

**relationOrOrderingObservation:** THEN

**uncertainty:** Low. Physical actions are explicit.
 ####

#### Actor Role Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**alternativeConcepts:** ROLE_CHILD, ROLE_PARENT

**reason:** Both son and father perform material actions.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Action Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**secondaryConcepts:**
**alternativeConcepts:** ACT_RETURN, ACT_MOVE

**reason:** Son's movement is return; father's is rapid approach plus embrace (non-movement). No single Concept covers both.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO

**MULTI_ACTION_PRESSURE:** YES
 ####

#### Target Role Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**alternativeConcepts:** ROLE_PARENT, ROLE_CHILD, ROLE_RECIPIENT

**reason:** Mutual targeting: son toward father, father toward son.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Resulting State Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** STATE_PRESENT

**alternativeConcepts:** STATE_ACCEPTED

**reason:** Physical proximity and embrace establish presence; "accepted" would add interpretive weight beyond the embrace itself.

**informationLostByAbstraction:** The compassionate motive and physical affection details.

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Relation / Ordering Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** REL_RESPONSE

**alternativeConcepts:** THEN

**reason:** Father's actions respond to seeing the approaching son.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Step-Level Pressure

**MULTI_PARTICIPANT_PRESSURE:** YES

**GRANULARITY_PRESSURE:** NO

**RESOLUTION_NOTE:** Son's approach and father's immediate physical response form a coherent reception event.
 ### S05
 ####

#### Observation

**sourceRange:** Luke 15:21–24

**sourceSummary:** The son begins the confession of offense and unworthiness. The father instead orders servants to bring the best robe, ring, and shoes, to kill the fattened calf, and to eat and be merry, because this son was dead and is alive, lost and is found. They begin to celebrate.

**actorObservation:** Son (speaks); father (commands); servants (implied recipients of command); group (celebrates).

**actionObservation:** Son speaks confession; father commands provision of clothing/ring/shoes and feast; celebration begins.

**targetObservation:** Father (addressee of speech); son (recipient of clothing etc.); feast/celebration.

**resultingStateObservation:** Clothing/ring/shoes are ordered; feast is ordered and celebration occurs; father states the son is dead-and-alive / lost-and-found.

**relationOrOrderingObservation:** THEN

**uncertainty:** Low on the sequence of speech, command, and celebration.
 ####

#### Actor Role Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**alternativeConcepts:** ROLE_CHILD, ROLE_PARENT, ROLE_SERVANT

**reason:** Son, father, and servants are all active or addressed.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Action Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**secondaryConcepts:**
**alternativeConcepts:** ACT_SPEAK, ACT_COMMAND, ACT_CELEBRATE, ACT_GIVE

**reason:** Confession, command for material provision, and initiation of celebration are all explicit and distinct.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO

**MULTI_ACTION_PRESSURE:** YES
 ####

#### Target Role Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**alternativeConcepts:** ROLE_RECIPIENT, ROLE_SERVANT

**reason:** Son is recipient of goods; servants are recipients of command.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Resulting State Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**alternativeConcepts:** STATE_CELEBRATION, STATE_ACCEPTED, STATE_RESTORED

**reason:** Celebration is explicit. Clothing/ring/shoes and "dead and alive / lost and found" language are present, but equating them to full restoration or acceptance adds premises the protocol cautions against.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Relation / Ordering Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** REL_RESPONSE

**alternativeConcepts:** REL_CONTINUATION

**reason:** Father's commands and the celebration respond to the son's arrival and speech.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Step-Level Pressure

**MULTI_PARTICIPANT_PRESSURE:** YES

**GRANULARITY_PRESSURE:** YES

**RESOLUTION_NOTE:** Speech, material commands, and celebration are compressed; the "dead and alive / lost and found" statement is father's interpretive framing.
 ### S06
 ####

#### Observation

**sourceRange:** Luke 15:25–28a

**sourceSummary:** The older son is in the field. As he returns and draws near the house he hears music and dancing, calls a servant, asks what it means, and is told his brother has come and the father has killed the fattened calf because he received him safe and sound. The older son becomes angry and refuses to go in.

**actorObservation:** Older son (hears, asks, becomes angry, refuses); servant (answers).

**actionObservation:** Older son approaches, questions a servant, receives answer, becomes angry, and refuses to enter.

**targetObservation:** Servant (question); the house/celebration (refused entry).

**resultingStateObservation:** Older son is angry and has refused entry; remains outside.

**relationOrOrderingObservation:** THEN

**uncertainty:** Low.
 ####

#### Actor Role Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** ROLE_CHILD

**alternativeConcepts:** ROLE_AGENT

**reason:** Explicitly the older son.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Action Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**secondaryConcepts:**
**alternativeConcepts:** ACT_QUESTION, ACT_REFUSE, ACT_MOVE

**reason:** Questioning and refusal are both central; approach is secondary.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO

**MULTI_ACTION_PRESSURE:** YES
 ####

#### Target Role Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** ROLE_SERVANT

**alternativeConcepts:**
**reason:** The servant is the direct target of the question.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Resulting State Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** STATE_CONFLICT

**alternativeConcepts:** STATE_REJECTED

**reason:** Anger and refusal constitute explicit disagreement/opposition with the celebration; "rejected" would overclaim relative to the father's later outreach.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Relation / Ordering Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** REL_CONTRAST

**alternativeConcepts:** REL_RESPONSE

**reason:** Older son's anger and refusal contrast with the preceding celebration.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Step-Level Pressure

**MULTI_PARTICIPANT_PRESSURE:** YES

**GRANULARITY_PRESSURE:** NO

**RESOLUTION_NOTE:** Inquiry and refusal form a coherent reaction unit.
 ### S07
 ####

#### Observation

**sourceRange:** Luke 15:28b–32

**sourceSummary:** The father comes out and urges the older son. The older son replies that he has served many years without transgressing, yet never received even a young goat for a feast with friends, while the younger son who squandered the property with prostitutes is given the fattened calf. The father answers that the older son is always with him and everything is his, but it is fitting to rejoice because this brother was dead and is alive, lost and is found.

**actorObservation:** Father (comes out, urges, answers); older son (speaks complaint).

**actionObservation:** Father goes out and urges; older son complains of disparity; father answers affirming the older son's continuous share and the propriety of rejoicing.

**targetObservation:** Older son (urged and answered); father (addressee of complaint).

**resultingStateObservation:** Dialogue occurs; father's position is stated; older son's final reaction is unstated.

**relationOrOrderingObservation:** THEN

**uncertainty:** Low on the content of the exchange; ending is open.
 ####

#### Actor Role Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**alternativeConcepts:** ROLE_PARENT, ROLE_CHILD

**reason:** Both father and older son are active speakers/actors.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Action Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**secondaryConcepts:**
**alternativeConcepts:** ACT_SPEAK, ACT_ANSWER, ACT_MOVE

**reason:** Urging, complaint, and answering speech are all present; father's going out is movement.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO

**MULTI_ACTION_PRESSURE:** YES
 ####

#### Target Role Resolution

**resolutionOutcome:** AMBIGUOUS

**selectedConcept:**
**alternativeConcepts:** ROLE_CHILD, ROLE_PARENT

**reason:** Mutual: father addresses son; son addresses father.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Resulting State Resolution

**resolutionOutcome:** UNRESOLVED_OBSERVATION

**selectedConcept:**
**alternativeConcepts:** STATE_CONFLICT, STATE_PRESENT

**reason:** Conflictual speech continues; no resolution or acceptance/rejection of the older son's position is stated. Ending remains open.

**informationLostByAbstraction:** NONE (abstained)

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Relation / Ordering Resolution

**resolutionOutcome:** EXISTING_CONCEPT

**selectedConcept:** REL_RESPONSE

**alternativeConcepts:** REL_CONTINUATION

**reason:** Father's going out and answer respond to the older son's refusal and complaint.

**informationLostByAbstraction:** NONE

**addedPremise:** NONE

**forcedFitWarning:** NO
 ####

#### Step-Level Pressure

**MULTI_PARTICIPANT_PRESSURE:** YES

**GRANULARITY_PRESSURE:** YES

**RESOLUTION_NOTE:** The exchange is dialogic; the open ending is structurally significant and not forced into resolution.
 ##

## 4. New Concept Proposals

 NONE
 ##

## 5. Ambiguous Resolutions

 S01 Actor Role; S01 Action; S02 Action; S02 Resulting State; S03 Target Role; S04 Actor Role; S04 Action; S04 Target Role; S05 Actor Role; S05 Action; S05 Target Role; S05 Resulting State; S06 Action; S07 Actor Role; S07 Action; S07 Target Role
 ##

## 6. Unresolved Observations

 S01 Resulting State; S03 Action; S07 Resulting State
 ##

## 7. Forced-Fit Findings

 NONE
 ##

## 8. Abstraction Information Loss

 Material losses arise primarily from multi-action and multi-participant steps where abstention was used: the request-versus-transfer distinction (S01), departure-versus-squandering (S02), deprivation-versus-internal-resolution (S03), son's approach-versus-father's embrace (S04), confession-versus-command-versus-celebration (S05), and the dialogic pair of complaint-versus-answer plus open ending (S07). Where Concepts were selected (e.g., STATE_DEPRIVATION, STATE_PRESENT, STATE_CONFLICT, REL_RESPONSE, REL_CONTRAST), the loss is mainly of secondary details (motive language, precise objects) rather than core structural direction.
 ##

## 9. Added Premises

 NONE
 ##

## 10. Structural Pressure

 Multi-participant pressure is high in S01, S04, S05, S06, and S07 because both sons and the father (and occasionally servants) perform concurrent or responsive actions that cannot be reduced to one actor without loss. Multi-action pressure is high in every step except the relation-only aspects, reflecting the parable's dense narrative chaining of request/transfer, departure/waste, deprivation/resolution, return/embrace, speech/command/celebration, and inquiry/refusal/dialogue. Granularity pressure is present in S01, S02, S03, S05, and S07; the chosen boundaries group sequential but distinct movements to stay within a coarse event-chain grain rather than verse-level or action-level splits.
 ##

## 11. Seed Vocabulary Pressure

 Useful Concepts: ROLE_CHILD, ROLE_PARENT (as alternatives), ACT_REQUEST / ACT_GIVE / ACT_DEPART / ACT_RETURN / ACT_SPEAK / ACT_COMMAND / ACT_CELEBRATE / ACT_QUESTION / ACT_REFUSE / ACT_ANSWER (as alternatives), STATE_DEPRIVATION, STATE_PRESENT, STATE_ABSENT / STATE_SEPARATION / STATE_LOSS (as alternatives), STATE_CONFLICT, STATE_CELEBRATION (as alternative), REL_RESPONSE, REL_CONTRAST, START, THEN. Too broad: ROLE_AGENT, ACT_MOVE, ACT_SPEAK (neutral fallbacks were not forced; they risked becoming dumping grounds if used for non-matching observations). Too narrow: No Concept cleanly covers internal resolution/decision, resource squandering as distinct from departure, or open-ended dialogue outcome. Observations without faithful Concept: the younger son's "coming to himself" and planned speech (not yet executed), the precise status change implied by robe/ring/shoes plus "dead and alive" language (without forcing restoration), and the unstated final stance of the older son. Neutral fallbacks used: none were selected as primary; they appeared only as alternatives. No dumping-ground risk materialized because abstention was preferred.
 ##

## 12. Self-Assessment of Vocabulary Influence

 A. Did the supplied vocabulary appear to influence where you placed Step boundaries? Mildly. The availability of distinct movement, speech, and state Concepts made coarser groupings feel safer than fine splits, but the boundaries were driven by narrative shifts (departure, return/reception, older-son reaction).
 B. Did you identify any Step that you suspect you split or grouped partly because of the available Concepts? S05 groups confession + commands + celebration partly because no single Concept forced a split, and finer division would have increased multi-action pressure without clearer structural gain.
 C. Did the vocabulary make any structural observation easier to express? Yes: STATE_DEPRIVATION, STATE_CONFLICT, REL_CONTRAST, and REL_RESPONSE provided compact, low-premise labels once the natural-language observations were fixed.
 D. Did the vocabulary tempt you toward any stronger interpretation that you rejected? Yes: ACT_RESTORE / STATE_RESTORED for the clothing and "lost and found" language, ACT_FORGIVE or ACT_RECONCILE for the embrace and feast, and a closing STATE_ACCEPTED or STATE_REJECTED for the older son. These were rejected per the boundary cautions; abstention or ambiguity was used instead.
 ##

## 13. Freeze Declaration

 PASSAGE A METHOD B ANALYSIS COMPLETE.
 This output was produced without access to Method A calibration outputs, prior FP-01 Fingerprints, or another analyst's current result.
 The result should be frozen before cross-analyst or cross-method comparison.

## END MECHANICALLY REPAIRED HISTORICAL ARTIFACT
