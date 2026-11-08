# FP-MVP-02 / FP-MVP-02A Historical Contract Package

Status: PRESERVED HISTORICAL CONTRACT PACKAGE
Purpose: Keep the original calibration design, protocol, thread handoff, and recovered Passage A Method-B vocabulary snapshot together so future work does not depend on chat retrieval.

## Authority boundary

This package preserves historical research and calibration evidence.

It does not automatically make every historical DRAFT current implementation authority.
Current repository authority remains governed by AGENTS.md and applicable accepted documents under docs/architecture/.

## Included files

1. FP-MVP-02-CANONICAL-FINGERPRINT-KNOWLEDGE-MODEL-DRAFT-V0.2.md
   - Historical controlled calibration design baseline.
   - Preserved without changing its DRAFT wording.

2. FP-MVP-02A-MINIMAL-SEED-VOCABULARY-CALIBRATION-PROTOCOL-DRAFT-V0.1.md
   - Historical Method A / Method B calibration protocol.
   - Preserved without changing its DRAFT wording.

3. FP-MVP-THREAD-HANDOFF-FREEZE-V1.0.md
   - Historical continuity and frozen-status handoff.
   - Navigation evidence only; it does not replace lower-level frozen artifacts.

4. FP02A-A-LUKE15-SEED-V0.1B-RECOVERED-SNAPSHOT.md
   - Mechanical extraction of the Active Seed Vocabulary and Concept Definition Packet embedded in the historical Passage A Method-B prompt.
   - Standalone original snapshot file identity is not established.
   - No new Concept was added during recovery.

5. MANIFEST.json
   - File identity, byte size, and SHA-256 for this package.

## Recommended repository location

Place these files under:

docs/contracts/fp-mvp-02a/

Do not rename the three historical source documents merely to remove DRAFT or FREEZE wording.

## Preservation lesson

Future calibration runs should save every frozen dependency as a standalone versioned artifact before execution:

- textual witness record;
- active vocabulary snapshot;
- Concept Definition Packet;
- generation prompt;
- analyst output;
- cross-analyst assessment;
- cross-method assessment;
- handoff/freeze document.

Every artifact should have:

- stable artifact ID;
- explicit status;
- parent/baseline identity;
- byte size;
- SHA-256;
- source/provenance note;
- repository path;
- commit hash after adoption.

Chat history and OneDrive links should be treated as access paths, not the sole durable record.
