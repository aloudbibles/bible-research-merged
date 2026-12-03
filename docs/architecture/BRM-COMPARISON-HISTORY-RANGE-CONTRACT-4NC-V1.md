# Slice 4N-C: Full Scripture Range Contract Amendment

**Status: APPROVED FOR IMPLEMENTATION in Slice 4N after this amendment is committed.** This is a contract-only decision, not an implementation or acceptance record. At the baseline `4b5409e404ed6927fd1691418ccd9a3dbe3a3448`, pane navigation, History snapshots and persistence format v1 represent only a single requested Verse or no Verse. Committing this amendment does not change that runtime.

The Comparison History Core remains frozen except for the bounded requested-Verse migration defined here. For Slice 4N this amendment supersedes the single-Verse target, snapshot, capture, equality, replay preparation and range display rules in [AGENTS.md](../../AGENTS.md), and the corresponding v1-only assumptions and migration exclusion in the [V0.5-C persistence specification](V0.5-C-HISTORY-PERSISTENCE-0.1.0.md). All other rules remain in force.

## Semantic target and pane state

```ts
interface RequestedVerseRange {
  readonly verseStart: number;
  readonly verseEnd: number;
}
```

Both endpoints must be positive safe integers, and `verseStart <= verseEnd`. Both are required; reject extra fields, invalid endpoints and reversed ranges without repair. The range is within a single canonical Chapter. `null` means a Chapter-top request; N–N means one Verse; A–B with A < B means the complete inclusive range.

The new in-memory `HistoryPaneSnapshot` contains exactly `workCode`, `absoluteChapterNumber` and `requestedVerseRange: RequestedVerseRange | null`. It does not contain `requestedVerseNumber`. Do not add a competing Book/Chapter coordinate or a second requested-Verse truth. A compatibility helper may derive `verseStart` for an existing single-Verse Repository call; the derived value is not independent state or a persisted field.

Each physical pane retains its Work, canonical location, and the same semantic requested range, separately from `selectedVerseNumber`, which identifies the actually available selected Verse. If the requested start is available, select it; otherwise select no substitute. Never clamp the range, even if an endpoint or every requested Verse is unavailable. Existing Chapter-only navigation maps to `null`; ordinary single-Verse and candidate requests for N map to N–N. Candidate navigation propagates the base pane's complete range unchanged, including `null`; Verse coordinates do not enter the Chapter transform.

## Capture, equality and replay

Capture only Work, absolute Chapter and requested range for each physical pane, plus the existing physical base side, candidate state and cause under the unchanged History entry identity and audit metadata. Do not capture selected Verse availability, Scripture text or title, Book/Chapter objects, IDs from Scripture storage, offsets, hashes, filesystem paths/handles, scroll position, loading/error state, Formula Project/Node IDs or Preview payloads.

Compare ranges by value: `null` equals `null`; two non-null ranges are equal only when both endpoints match. For example, 1–3 equals 1–3, but differs from both 1–1 and 2–3. A change to either endpoint is semantic; an endpoint-only change must not be deduplicated. Candidate consistency retains the existing Chapter relation and requested-target equality against the physical base side; equality now compares the complete range. A mismatch still fails explicitly.

Back, Forward, direct History selection and startup replay restore both panes atomically, including both endpoints. For the same Work and Chapter, do not reload the Chapter solely for a range change. For a different Work or Chapter, load through the existing BibleRepository. In either case, keep the exact range and select only its start if available. Scroll the first available Verse within the range into view if needed, even if the requested start is unavailable, without substituting it as the selection. For a null range or no available member, go to Chapter top and select no Verse. Never persist scroll position. Failed or obsolete replay must not commit a partial pair or move the History cursor.

## Versioned persistence and durability

Keep the `ComparisonHistory` envelope and IndexedDB identity. Use the format version to select the decoder, not to infer semantics from which fields happen to be present:

| Version | Snapshot representation | Required behavior |
|---|---|---|
| 1 | `requestedVerseNumber: number \| null` | Strictly validate the complete v1 schema, including candidate and timeline invariants. Convert `null` to `null` and N to N–N, then validate the complete current timeline before exposing it. |
| 2 | `requestedVerseRange: RequestedVerseRange \| null` | Strictly validate the complete v2 timeline. Normal saves write v2 only. |

Reject unsupported versions explicitly and reject malformed recognized versions as malformed. Neither version permits unknown fields, mixed snapshot schemas, or partial recovery. A valid v1 timeline must migrate deterministically as one unit: preserve entry IDs, order, sequence values, timestamps, cursor, `nextSequence`, causes, base side, candidate state and both pane Work and Chapter identities. Never widen a legacy Verse into an open-ended range.

Loading v1 performs no durable write or deletion. Replace the stored value only through a successful normal whole-snapshot save; a failed v2 save must leave the last acknowledged durable snapshot intact. Keep existing readiness, acknowledgment, write ordering and explicit failure rules. This is one schema migration, not a general migration framework.

## Generic UI and explicit navigation

Keep the existing single-Verse presentation for N–N. For a multi-Verse request, show the range and visibly mark every available member; convey membership without relying on color alone. Do not use Formula-specific terms in the generic pane. Localized History labels must distinguish Chapter only, Verse N and Verses A–B, not display raw range objects.

Provide an App-owned navigation call taking the physical side, exact Work code, absolute Chapter and complete requested range. In the later Formula Slice 4, explicit left/right open switches to Reading and Comparison and navigates only the requested physical pane without retargeting the opposite pane. Preserve existing base-side and candidate-consistency rules, including clearing a candidate that would otherwise become inconsistent. Record the full stable target through normal History capture. Reuse an existing appropriate cause or add one narrow explicit-navigation cause if needed; do not capture Formula identities. Node selection, preview, scrolling and tab changes do not use this navigation or write History, Research or Fingerprint.

**Rejected:** Showing a complete range in App state while recording only its start in History. That makes the visible position differ from the replayable position and loses the end on Back, Forward, direct selection and persisted replay. It is not a fallback.

## Freeze boundary and implementation gate

History remains automatic, mechanical and replayable, and is not Observation, Evidence, Hypothesis or Conclusion. Entry identities, order, sequence allocation, cursor and branch behavior, base-side semantics, candidate variants and transforms, candidate consistency, atomic replay and complete-snapshot durability remain frozen except for the range representation specifically defined above.

After approval and commit, Slice 4N is authorized to change only the bounded Comparison History Core, application History capture/replay/persistence contracts, browser History persistence, App navigation/pane state, generic range display and related tests. This does not authorize changes to Formula capabilities, Formula Core or workspace feature, BibleRepository, Research, Fingerprint, unrelated Platform code, assets or Scripture data.

**Formula Theme Chain Slice 4 remains paused.** It may restart from the new HEAD only after this amendment is committed, Slice 4N is implemented, committed and accepted, and complete left/right range navigation and replay have been proven.
