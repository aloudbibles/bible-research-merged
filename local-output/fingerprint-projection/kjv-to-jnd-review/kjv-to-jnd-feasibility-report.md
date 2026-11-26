# KJV-to-JND Fingerprint projection feasibility

Review-only analysis. This does not activate projection, change Scripture, publish native JND Fingerprint data, or alter JND quarantine/product eligibility.

## Identity and coverage

- Installed Works: CUVS, JND, KJV; library verification: **HEALTHY**.
- Canonical comparison: 66 Books / 1189 Chapters; actual Verse records compared (not metadata counts).
- JND: QUARANTINED_FOR_REVIEW; productEligible=false; developmentDisplayEligible=true; 9 EMPTY_VERSE records retained.
- Native KJV Fingerprint: 5361 validated Steps in 1189 Chapters.
- EXACT_VERSE_SET Chapters: **1157** (Gen.1-50, Exod.1-40, Lev.1-4, Lev.7-27, Num.1-11, Num.14-29, Num.31-36, Deut.1-27, Deut.29-34, Josh.1-24, Judg.1-21, Ruth.1-4, 1Sam.1-19, 1Sam.21-22, 1Sam.25-31, 2Sam.1-24, 1Kgs.1-21, 2Kgs.1-25, 1Chr.1-29, 2Chr.1-36, Ezra.1-10, Neh.1-13, Esth.1-10, Job.1-37, Job.42, Ps.1-12, Ps.14-150, Prov.1-30, Eccl.1-12, Song.1-8, Isa.1-13, Isa.15-66, Jer.1-52, Lam.1-5, Ezek.1-19, Ezek.22-48, Dan.1-12, Hos.1-10, Hos.13-14, Joel.1-3, Amos.1-9, Obad.1, Jonah.3-4, Mic.1-7, Nah.1-3, Hab.1-3, Zeph.1-3, Hag.1-2, Zech.1-14, Mal.1-4, Matt.1-22, Matt.24-28, Mark.1-8, Mark.10-16, Luke.1-24, John.2-21, Acts.1-7, Acts.9-14, Acts.16-28, Rom.1-7, Rom.9-16, 1Cor.1-16, 2Cor.1-12, Gal.1-6, Eph.1-6, Phil.1-4, Col.1-4, 1Thess.1-5, 2Thess.1-3, 1Tim.1-6, 2Tim.1-4, Titus.1-3, Phlm.1, Heb.1-13, Jas.1-5, 1Pet.1-5, 2Pet.1-3, 1John.1-5, 2John.1, Jude.1, Rev.1-11, Rev.13-22).
- JND_EMPTY_TEXT_ONLY Chapters: **6** (Prov.31, Isa.14, Matt.23, Acts.8, Acts.15, Rom.8).
- Structurally different Chapters: **26**; 10 intersect a KJV Fingerprint Step.
- Recommendation: **PARTIAL_PROJECTION_ONLY**.

## Exceptional structural-Chapter summary

| Chapter | Affected Steps | Ready | Cross-Chapter Rejected | Partial Empty-Target Steps | Semantic Review Required | Unresolved |
|---|---:|---:|---:|---:|---:|---:|
| Lev.6 | 5 | 4 | 1 | 0 | 0 | 0 |
| Num.12 | 3 | 2 | 1 | 0 | 0 | 0 |
| 1Sam.23 | 4 | 3 | 1 | 0 | 0 | 0 |
| Job.38 | 4 | 3 | 1 | 0 | 0 | 0 |
| Job.41 | 3 | 2 | 1 | 0 | 0 | 0 |
| Ps.13 | 3 | 2 | 0 | 0 | 0 | 1 |
| Ezek.20 | 8 | 7 | 1 | 0 | 0 | 0 |
| Hos.11 | 5 | 4 | 1 | 0 | 0 | 0 |
| Jonah.1 | 6 | 5 | 1 | 0 | 0 | 0 |
| 2Cor.13 | 4 | 4 | 0 | 0 | 0 | 0 |

## Native KJV logical-Step display ledger

- Native logical Steps: 5361.
- Fully displayed: 5293; partially displayed with empty JND coordinates excluded: 6.
- Suppressed: cross-Chapter 9, semantic-alignment-required 51, unresolved 2, empty-only 0.
- Display-eligible logical Steps: 5299; excluded empty target coordinates: 9; multiple visual fragments: 4; marker positions changed: 1.
- The JSON report and candidate guide retain one ledger row per native KJV Step, including original Artifact/Revision/Step identities, logical source range, target range, visible fragments, excluded coordinates, marker position, and display disposition.

## Input identities

| Input | Bytes | SHA-256 |
|---|---:|---|
| `local-input\bible\bibles.sqlite` | 2580480 | `a7019fe9d34cf8b61047be0d7808c4a3e30b7b4545cd07764f9b53209193416f` |
| `local-input\bible\bibles.manifest.json` | 2257 | `a4eaa6137b06483194fb3e58e69f6b6a7509061eb105d172670ec2dbc3ae2921` |
| `local-input\bible\source-quality.json` | 3808 | `80685d180f57f0806c38e57ea26578039d83cd0b650d6acf2e93ab5cae4468c9` |
| `local-input\bible\sources\CUVS\CUVS.txt` | 3159350 | `55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3` |
| `local-input\bible\sources\JND\JND.txt` | 4423136 | `894153e600bce887767e92b9886221bcb9e666ed66093ad5ee144cd71b3b0e52` |
| `local-input\bible\sources\KJV\KJV.txt` | 4106803 | `8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715` |
| `assets\fingerprint\kjv\brm-fingerprint-kjv.sqlite` | 84320256 | `e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67` |
| `assets\fingerprint\kjv\brm-fingerprint-kjv.manifest.json` | 920 | `355b2e011260168d8b7bd185f13e05fb5e9ae55b329efc0ff8bc7fca581c8a7e` |
| `assets\fingerprint\cuvs\brm-fingerprint-cuvs.sqlite` | 289927168 | `cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f` |

Every listed input was rehashed after read-only analysis and matched exactly. The source-quality report was also checked against every one of its nine actual empty-text JND Verse records.

## Structural differences

| Canonical Chapter | Classification | KJV coordinates | JND coordinates | KJV-only | JND-only | Native Steps | Step intersections |
|---|---|---|---|---|---|---|---|
| Leviticus Lev.5 | POSSIBLE_SPLIT_OR_MERGE | 1-19 | 1-26 | — | 20-26 | Leviticus 5:1-4; Leviticus 5:5-6; Leviticus 5:7-10; Leviticus 5:11-13; Leviticus 5:14-16; Leviticus 5:17-19 | none |
| Leviticus Lev.6 | POSSIBLE_SPLIT_OR_MERGE | 1-30 | 1-23 | 24-30 | — | Leviticus 6:1-7; Leviticus 6:8-13; Leviticus 6:14-18; Leviticus 6:19-23; Leviticus 6:24-30 | S05 (24-30, boundary) |
| Numbers Num.12 | POSSIBLE_SPLIT_OR_MERGE | 1-16 | 1-15 | 16 | — | Numbers 12:1-3; Numbers 12:4-9; Numbers 12:10-16 | S03 (16, boundary) |
| Numbers Num.13 | POSSIBLE_SPLIT_OR_MERGE | 1-33 | 1-34 | — | 34 | Numbers 13:1-20; Numbers 13:21-25; Numbers 13:26-33 | none |
| Numbers Num.30 | JND_HAS_EXTRA_COORDINATES | 1-16 | 1-17 | — | 17 | Numbers 30:1-2; Numbers 30:3-5; Numbers 30:6-16 | none |
| Deuteronomy Deut.28 | JND_HAS_EXTRA_COORDINATES | 1-68 | 1-69 | — | 69 | Deuteronomy 28:1-14; Deuteronomy 28:15-44; Deuteronomy 28:45-57; Deuteronomy 28:58-68 | none |
| 1 Samuel 1Sam.20 | JND_HAS_EXTRA_COORDINATES | 1-42 | 1-43 | — | 43 | 1 Samuel 20:1-11; 1 Samuel 20:12-23; 1 Samuel 20:24-34; 1 Samuel 20:35-42 | none |
| 1 Samuel 1Sam.23 | POSSIBLE_SPLIT_OR_MERGE | 1-29 | 1-28 | 29 | — | 1 Samuel 23:1-6; 1 Samuel 23:7-14; 1 Samuel 23:15-18; 1 Samuel 23:19-29 | S04 (29, boundary) |
| 1 Samuel 1Sam.24 | POSSIBLE_SPLIT_OR_MERGE | 1-22 | 1-23 | — | 23 | 1 Samuel 24:1-7; 1 Samuel 24:8-15; 1 Samuel 24:16-22 | none |
| 1 Kings 1Kgs.22 | JND_HAS_EXTRA_COORDINATES | 1-53 | 1-54 | — | 54 | 1 Kings 22:1-12; 1 Kings 22:13-28; 1 Kings 22:29-38; 1 Kings 22:39-40; 1 Kings 22:41-49; 1 Kings 22:50-53 | none |
| Job Job.38 | CROSS_CHAPTER_REVIEW_REQUIRED | 1-41 | 1-38 | 39-41 | — | Job 38:1-11; Job 38:12-24; Job 38:25-38; Job 38:39-41 | S04 (39-41, boundary) |
| Job Job.39 | CROSS_CHAPTER_REVIEW_REQUIRED | 1-30 | 1-38 | — | 31-38 | Job 39:1-12; Job 39:13-18; Job 39:19-25; Job 39:26-30 | none |
| Job Job.40 | CROSS_CHAPTER_REVIEW_REQUIRED | 1-24 | 1-27 | — | 25-27 | Job 40:1-5; Job 40:6-14; Job 40:15-24 | none |
| Job Job.41 | CROSS_CHAPTER_REVIEW_REQUIRED | 1-34 | 1-25 | 26-34 | — | Job 41:1-11; Job 41:12-24; Job 41:25-34 | S03 (26-34, boundary) |
| Psalms Ps.13 | KJV_HAS_EXTRA_COORDINATES | 1-6 | 1-5 | 6 | — | Psalms 13:1-2; Psalms 13:3-4; Psalms 13:5-6 | S03 (6, boundary) |
| Ezekiel Ezek.20 | POSSIBLE_SPLIT_OR_MERGE | 1-49 | 1-44 | 45-49 | — | Ezekiel 20:1-4; Ezekiel 20:5-12; Ezekiel 20:13-17; Ezekiel 20:18-26; Ezekiel 20:27-32; Ezekiel 20:33-38; Ezekiel 20:39-44; Ezekiel 20:45-49 | S08 (45-49, boundary) |
| Ezekiel Ezek.21 | POSSIBLE_SPLIT_OR_MERGE | 1-32 | 1-37 | — | 33-37 | Ezekiel 21:1-7; Ezekiel 21:8-17; Ezekiel 21:18-23; Ezekiel 21:24-27; Ezekiel 21:28-32 | none |
| Hosea Hos.11 | POSSIBLE_SPLIT_OR_MERGE | 1-12 | 1-11 | 12 | — | Hosea 11:1-4; Hosea 11:5-7; Hosea 11:8-9; Hosea 11:10-11; Hosea 11:12 | S05 (12, boundary) |
| Hosea Hos.12 | POSSIBLE_SPLIT_OR_MERGE | 1-14 | 1-15 | — | 15 | Hosea 12:1-2; Hosea 12:3-6; Hosea 12:7-10; Hosea 12:11-14 | none |
| Jonah Jonah.1 | POSSIBLE_SPLIT_OR_MERGE | 1-17 | 1-16 | 17 | — | Jonah 1:1-2; Jonah 1:3; Jonah 1:4-6; Jonah 1:7-10; Jonah 1:11-16; Jonah 1:17 | S06 (17, boundary) |
| Jonah Jonah.2 | POSSIBLE_SPLIT_OR_MERGE | 1-10 | 1-11 | — | 11 | Jonah 2:1-2; Jonah 2:3-6; Jonah 2:7-9; Jonah 2:10 | none |
| Mark Mark.9 | JND_HAS_EXTRA_COORDINATES | 1-50 | 1-51 | — | 51 | Mark 9:1-13; Mark 9:14-29; Mark 9:30-32; Mark 9:33-37; Mark 9:38-50 | none |
| John John.1 | JND_HAS_EXTRA_COORDINATES | 1-51 | 1-52 | — | 52 | John 1:1-18; John 1:19-28; John 1:29-34; John 1:35-42; John 1:43-51 | none |
| 2 Corinthians 2Cor.13 | KJV_HAS_EXTRA_COORDINATES | 1-14 | 1-13 | 14 | — | 2 Corinthians 13:1-4; 2 Corinthians 13:5-6; 2 Corinthians 13:7-10; 2 Corinthians 13:11-14 | S04 (14, boundary) |
| 3 John 3John.1 | JND_HAS_EXTRA_COORDINATES | 1-14 | 1-15 | — | 15 | 3 John 1:1-4; 3 John 1:5-8; 3 John 1:9-10; 3 John 1:11-14 | none |
| Revelation Rev.12 | JND_HAS_EXTRA_COORDINATES | 1-17 | 1-18 | — | 18 | Revelation 12:1-6; Revelation 12:7-12; Revelation 12:13-17 | none |

EXACT_VERSE_SET coordinates are fully enumerated in `kjv-to-jnd-feasibility-report.json`; contiguous coordinate runs above are compact range notation. Existing empty text is separately marked and never treated as a missing Verse.

## Fingerprint coverage and candidate mappings

- Differences outside all native Step ranges: 16 Chapters (Lev.5, Num.13, Num.30, Deut.28, 1Sam.20, 1Sam.24, 1Kgs.22, Job.39, Job.40, Ezek.21, Hos.12, Jonah.2, Mark.9, John.1, 3John.1, Rev.12).
- Differences touching a Step: 10 Chapters (Lev.6, Num.12, 1Sam.23, Job.38, Job.41, Ps.13, Ezek.20, Hos.11, Jonah.1, 2Cor.13).
- Differing coordinates touch a Step boundary in 10 Chapters.
- Textually reviewed mapping proposals: 66; all remain review-only and inactive. Coordinate equality inside any structurally different Chapter is insufficient.
- Lev.5 S01 Leviticus 5:1-4 → 1-4 → 1-4 (ONE_TO_ONE) — REVIEW_ONLY
- Lev.5 S02 Leviticus 5:5-6 → 5-6 → 5-6 (ONE_TO_ONE) — REVIEW_ONLY
- Lev.5 S03 Leviticus 5:7-10 → 7-10 → 7-10 (ONE_TO_ONE) — REVIEW_ONLY
- Lev.5 S04 Leviticus 5:11-13 → 11-13 → 11-13 (ONE_TO_ONE) — REVIEW_ONLY
- Lev.5 S05 Leviticus 5:14-16 → 14-16 → 14-16 (ONE_TO_ONE) — REVIEW_ONLY
- Lev.5 S06 Leviticus 5:17-19 → 17-19 → 17-19 (ONE_TO_ONE) — REVIEW_ONLY
- Lev.6 S02 Leviticus 6:8-13 → 8-13 → 1-6 (ONE_TO_ONE) — REVIEW_ONLY
- Lev.6 S03 Leviticus 6:14-18 → 14-18 → 7-11 (ONE_TO_ONE) — REVIEW_ONLY
- Lev.6 S04 Leviticus 6:19-23 → 19-23 → 12-16 (ONE_TO_ONE) — REVIEW_ONLY
- Lev.6 S05 Leviticus 6:24-30 → 24-30 → 17-23 (ONE_TO_ONE) — REVIEW_ONLY
- Num.12 S01 Numbers 12:1-3 → 1-3 → 1-3 (ONE_TO_ONE) — REVIEW_ONLY
- Num.12 S02 Numbers 12:4-9 → 4-9 → 4-9 (ONE_TO_ONE) — REVIEW_ONLY
- Num.13 S01 Numbers 13:1-20 → 1-20 → 2-21 (ONE_TO_ONE) — REVIEW_ONLY
- Num.13 S02 Numbers 13:21-25 → 21-25 → 22-26 (ONE_TO_ONE) — REVIEW_ONLY
- Num.13 S03 Numbers 13:26-33 → 26-33 → 27-34 (ONE_TO_ONE) — REVIEW_ONLY
- 1Sam.23 S01 1 Samuel 23:1-6 → 1-6 → 1-6 (ONE_TO_ONE) — REVIEW_ONLY
- 1Sam.23 S02 1 Samuel 23:7-14 → 7-14 → 7-14 (ONE_TO_ONE) — REVIEW_ONLY
- 1Sam.23 S03 1 Samuel 23:15-18 → 15-18 → 15-18 (ONE_TO_ONE) — REVIEW_ONLY
- 1Sam.24 S01 1 Samuel 24:1-7 → 1-7 → 2-8 (ONE_TO_ONE) — REVIEW_ONLY
- 1Sam.24 S02 1 Samuel 24:8-15 → 8-15 → 9-16 (ONE_TO_ONE) — REVIEW_ONLY
- 1Sam.24 S03 1 Samuel 24:16-22 → 16-22 → 17-23 (ONE_TO_ONE) — REVIEW_ONLY
- Job.38 S01 Job 38:1-11 → 1-11 → 1-11 (ONE_TO_ONE) — REVIEW_ONLY
- Job.38 S02 Job 38:12-24 → 12-24 → 12-24 (ONE_TO_ONE) — REVIEW_ONLY
- Job.38 S03 Job 38:25-38 → 25-38 → 25-38 (ONE_TO_ONE) — REVIEW_ONLY
- Job.39 S01 Job 39:1-12 → 1-12 → 4-15 (ONE_TO_ONE) — REVIEW_ONLY
- Job.39 S02 Job 39:13-18 → 13-18 → 16-21 (ONE_TO_ONE) — REVIEW_ONLY
- Job.39 S03 Job 39:19-25 → 19-25 → 22-28 (ONE_TO_ONE) — REVIEW_ONLY
- Job.39 S04 Job 39:26-30 → 26-30 → 29-33 (ONE_TO_ONE) — REVIEW_ONLY
- Job.40 S02 Job 40:6-14 → 6-14 → 1-9 (ONE_TO_ONE) — REVIEW_ONLY
- Job.40 S03 Job 40:15-24 → 15-24 → 10-19 (ONE_TO_ONE) — REVIEW_ONLY
- Job.41 S02 Job 41:12-24 → 12-24 → 3-15 (ONE_TO_ONE) — REVIEW_ONLY
- Job.41 S03 Job 41:25-34 → 25-34 → 16-25 (ONE_TO_ONE) — REVIEW_ONLY
- Ps.13 S01 Psalms 13:1-2 → 1-2 → 1-2 (ONE_TO_ONE) — REVIEW_ONLY
- Ps.13 S02 Psalms 13:3-4 → 3-4 → 3-4 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.20 S01 Ezekiel 20:1-4 → 1-4 → 1-4 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.20 S02 Ezekiel 20:5-12 → 5-12 → 5-12 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.20 S03 Ezekiel 20:13-17 → 13-17 → 13-17 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.20 S04 Ezekiel 20:18-26 → 18-26 → 18-26 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.20 S05 Ezekiel 20:27-32 → 27-32 → 27-32 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.20 S06 Ezekiel 20:33-38 → 33-38 → 33-38 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.20 S07 Ezekiel 20:39-44 → 39-44 → 39-44 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.21 S01 Ezekiel 21:1-7 → 1-7 → 6-12 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.21 S02 Ezekiel 21:8-17 → 8-17 → 13-22 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.21 S03 Ezekiel 21:18-23 → 18-23 → 23-28 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.21 S04 Ezekiel 21:24-27 → 24-27 → 29-32 (ONE_TO_ONE) — REVIEW_ONLY
- Ezek.21 S05 Ezekiel 21:28-32 → 28-32 → 33-37 (ONE_TO_ONE) — REVIEW_ONLY
- Hos.11 S01 Hosea 11:1-4 → 1-4 → 1-4 (ONE_TO_ONE) — REVIEW_ONLY
- Hos.11 S02 Hosea 11:5-7 → 5-7 → 5-7 (ONE_TO_ONE) — REVIEW_ONLY
- Hos.11 S03 Hosea 11:8-9 → 8-9 → 8-9 (ONE_TO_ONE) — REVIEW_ONLY
- Hos.11 S04 Hosea 11:10-11 → 10-11 → 10-11 (ONE_TO_ONE) — REVIEW_ONLY
- Hos.12 S01 Hosea 12:1-2 → 1-2 → 2-3 (ONE_TO_ONE) — REVIEW_ONLY
- Hos.12 S02 Hosea 12:3-6 → 3-6 → 4-7 (ONE_TO_ONE) — REVIEW_ONLY
- Hos.12 S03 Hosea 12:7-10 → 7-10 → 8-11 (ONE_TO_ONE) — REVIEW_ONLY
- Hos.12 S04 Hosea 12:11-14 → 11-14 → 12-15 (ONE_TO_ONE) — REVIEW_ONLY
- Jonah.1 S01 Jonah 1:1-2 → 1-2 → 1-2 (ONE_TO_ONE) — REVIEW_ONLY
- Jonah.1 S02 Jonah 1:3 → 3-3 → 3-3 (ONE_TO_ONE) — REVIEW_ONLY
- Jonah.1 S03 Jonah 1:4-6 → 4-6 → 4-6 (ONE_TO_ONE) — REVIEW_ONLY
- Jonah.1 S04 Jonah 1:7-10 → 7-10 → 7-10 (ONE_TO_ONE) — REVIEW_ONLY
- Jonah.1 S05 Jonah 1:11-16 → 11-16 → 11-16 (ONE_TO_ONE) — REVIEW_ONLY
- Jonah.2 S02 Jonah 2:3-6 → 3-6 → 4-7 (ONE_TO_ONE) — REVIEW_ONLY
- Jonah.2 S03 Jonah 2:7-9 → 7-9 → 8-10 (ONE_TO_ONE) — REVIEW_ONLY
- Jonah.2 S04 Jonah 2:10 → 10-10 → 11-11 (ONE_TO_ONE) — REVIEW_ONLY
- 2Cor.13 S01 2 Corinthians 13:1-4 → 1-4 → 1-4 (ONE_TO_ONE) — REVIEW_ONLY
- 2Cor.13 S02 2 Corinthians 13:5-6 → 5-6 → 5-6 (ONE_TO_ONE) — REVIEW_ONLY
- 2Cor.13 S03 2 Corinthians 13:7-10 → 7-10 → 7-10 (ONE_TO_ONE) — REVIEW_ONLY
- 2Cor.13 S04 2 Corinthians 13:11-14 → 11-11 → 11-11 (ONE_TO_ONE); 12-12 → 12-12 (ONE_TO_ONE); 13-14 → 13-13 (MANY_TO_ONE) — REVIEW_ONLY

### Empty-target Step decisions

6 native Steps are partially displayed with their reviewed empty JND coordinates excluded; 0 remain fully suppressed for empty-target reasons. All nine source-quality EMPTY_VERSE records remain visible and uncolored.
- none
- Prov.31 S04 Proverbs 31:10-18: exclude 10; visible fragments 11-18.
- Isa.14 S02 Isaiah 14:4-11: exclude 9; visible fragments 4-8, 10-11.
- Matt.23 S02 Matthew 23:13-22: exclude 14; visible fragments 13-13, 15-22.
- Acts.8 S03 Acts 8:26-40: exclude 37, 38; visible fragments 26-36, 39-40.
- Acts.15 S03 Acts 15:22-35: exclude 34, 35; visible fragments 22-33.
- Rom.8 S04 Romans 8:28-39: exclude 34, 35; visible fragments 28-33, 36-39.

### Possible split/merge and cross-Chapter cases

Adjacent count changes are evidence for review only. The specified multi-Chapter alignment units were compared in canonical order; discovered cross-Chapter correspondences remain rejected for projection.
-
 
L
e
v
.
5
–
L
e
v
.
6
:
 
P
O
S
S
I
B
L
E
_
S
P
L
I
T
_
O
R
_
M
E
R
G
E
;
 
c
o
u
n
t
 
d
e
l
t
a
s
 
J
N
D
−
K
J
V
 
7
,
 
-
7
;
 
c
r
o
s
s
-
C
h
a
p
t
e
r
 
p
r
o
j
e
c
t
i
o
n
 
r
e
m
a
i
n
s
 
f
o
r
b
i
d
d
e
n
.


-
 
N
u
m
.
1
2
–
N
u
m
.
1
3
:
 
P
O
S
S
I
B
L
E
_
S
P
L
I
T
_
O
R
_
M
E
R
G
E
;
 
c
o
u
n
t
 
d
e
l
t
a
s
 
J
N
D
−
K
J
V
 
-
1
,
 
1
;
 
c
r
o
s
s
-
C
h
a
p
t
e
r
 
p
r
o
j
e
c
t
i
o
n
 
r
e
m
a
i
n
s
 
f
o
r
b
i
d
d
e
n
.


-
 
1
S
a
m
.
2
3
–
1
S
a
m
.
2
4
:
 
P
O
S
S
I
B
L
E
_
S
P
L
I
T
_
O
R
_
M
E
R
G
E
;
 
c
o
u
n
t
 
d
e
l
t
a
s
 
J
N
D
−
K
J
V
 
-
1
,
 
1
;
 
c
r
o
s
s
-
C
h
a
p
t
e
r
 
p
r
o
j
e
c
t
i
o
n
 
r
e
m
a
i
n
s
 
f
o
r
b
i
d
d
e
n
.


-
 
J
o
b
.
3
8
–
J
o
b
.
3
9
:
 
C
R
O
S
S
_
C
H
A
P
T
E
R
_
R
E
V
I
E
W
_
R
E
Q
U
I
R
E
D
;
 
c
o
u
n
t
 
d
e
l
t
a
s
 
J
N
D
−
K
J
V
 
-
3
,
 
8
;
 
c
r
o
s
s
-
C
h
a
p
t
e
r
 
p
r
o
j
e
c
t
i
o
n
 
r
e
m
a
i
n
s
 
f
o
r
b
i
d
d
e
n
.


-
 
J
o
b
.
4
0
–
J
o
b
.
4
1
:
 
C
R
O
S
S
_
C
H
A
P
T
E
R
_
R
E
V
I
E
W
_
R
E
Q
U
I
R
E
D
;
 
c
o
u
n
t
 
d
e
l
t
a
s
 
J
N
D
−
K
J
V
 
3
,
 
-
9
;
 
c
r
o
s
s
-
C
h
a
p
t
e
r
 
p
r
o
j
e
c
t
i
o
n
 
r
e
m
a
i
n
s
 
f
o
r
b
i
d
d
e
n
.


-
 
E
z
e
k
.
2
0
–
E
z
e
k
.
2
1
:
 
P
O
S
S
I
B
L
E
_
S
P
L
I
T
_
O
R
_
M
E
R
G
E
;
 
c
o
u
n
t
 
d
e
l
t
a
s
 
J
N
D
−
K
J
V
 
-
5
,
 
5
;
 
c
r
o
s
s
-
C
h
a
p
t
e
r
 
p
r
o
j
e
c
t
i
o
n
 
r
e
m
a
i
n
s
 
f
o
r
b
i
d
d
e
n
.


-
 
H
o
s
.
1
1
–
H
o
s
.
1
2
:
 
P
O
S
S
I
B
L
E
_
S
P
L
I
T
_
O
R
_
M
E
R
G
E
;
 
c
o
u
n
t
 
d
e
l
t
a
s
 
J
N
D
−
K
J
V
 
-
1
,
 
1
;
 
c
r
o
s
s
-
C
h
a
p
t
e
r
 
p
r
o
j
e
c
t
i
o
n
 
r
e
m
a
i
n
s
 
f
o
r
b
i
d
d
e
n
.


-
 
J
o
n
a
h
.
1
–
J
o
n
a
h
.
2
:
 
P
O
S
S
I
B
L
E
_
S
P
L
I
T
_
O
R
_
M
E
R
G
E
;
 
c
o
u
n
t
 
d
e
l
t
a
s
 
J
N
D
−
K
J
V
 
-
1
,
 
1
;
 
c
r
o
s
s
-
C
h
a
p
t
e
r
 
p
r
o
j
e
c
t
i
o
n
 
r
e
m
a
i
n
s
 
f
o
r
b
i
d
d
e
n
.

### Unresolved and rejected Steps

- Lev.6 S01 Leviticus 6:1-7: CROSS_CHAPTER_REJECTED — The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
- Num.12 S03 Numbers 12:10-16: CROSS_CHAPTER_REJECTED — The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
- Num.30 S01 Numbers 30:1-2: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Num.30 S02 Numbers 30:3-5: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Num.30 S03 Numbers 30:6-16: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Deut.28 S01 Deuteronomy 28:1-14: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Deut.28 S02 Deuteronomy 28:15-44: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Deut.28 S03 Deuteronomy 28:45-57: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Deut.28 S04 Deuteronomy 28:58-68: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 1Sam.20 S01 1 Samuel 20:1-11: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 1Sam.20 S02 1 Samuel 20:12-23: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 1Sam.20 S03 1 Samuel 20:24-34: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 1Sam.20 S04 1 Samuel 20:35-42: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 1Sam.23 S04 1 Samuel 23:19-29: CROSS_CHAPTER_REJECTED — The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
- 1Kgs.22 S01 1 Kings 22:1-12: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 1Kgs.22 S02 1 Kings 22:13-28: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 1Kgs.22 S03 1 Kings 22:29-38: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 1Kgs.22 S04 1 Kings 22:39-40: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 1Kgs.22 S05 1 Kings 22:41-49: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 1Kgs.22 S06 1 Kings 22:50-53: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Job.38 S04 Job 38:39-41: CROSS_CHAPTER_REJECTED — The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
- Job.40 S01 Job 40:1-5: CROSS_CHAPTER_REJECTED — The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
- Job.41 S01 Job 41:1-11: CROSS_CHAPTER_REJECTED — The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
- Ps.13 S03 Psalms 13:5-6: UNRESOLVED — JND 13:5 corresponds to the trust and salvation clauses of KJV 13:5. KJV 13:6 adds singing to the LORD because he has dealt bountifully; JND 13:5 contains no such clause. The complete KJV Step therefore cannot be mapped wholly to JND 13:5.
- Prov.31 S01 Proverbs 31:1-3: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Prov.31 S02 Proverbs 31:4-7: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Prov.31 S03 Proverbs 31:8-9: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Prov.31 S05 Proverbs 31:19-24: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Prov.31 S06 Proverbs 31:25-27: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Prov.31 S07 Proverbs 31:28-31: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Isa.14 S01 Isaiah 14:1-3: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Isa.14 S03 Isaiah 14:12-23: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Isa.14 S04 Isaiah 14:24-27: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Isa.14 S05 Isaiah 14:28-32: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Ezek.20 S08 Ezekiel 20:45-49: CROSS_CHAPTER_REJECTED — The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
- Hos.11 S05 Hosea 11:12: CROSS_CHAPTER_REJECTED — The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
- Jonah.1 S06 Jonah 1:17: CROSS_CHAPTER_REJECTED — The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
- Jonah.2 S01 Jonah 2:1-2: UNRESOLVED — JND 2:2 corresponds to KJV 2:1 and JND 2:3 introduces speech. The prayer clauses in KJV 2:2 ('I cried ... out of the belly of hell') are not represented in those JND verses; JND 2:4 begins the next KJV verse's deep/waves clauses. No complete Step mapping is evidenced.
- Matt.23 S01 Matthew 23:1-12: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Matt.23 S03 Matthew 23:23-28: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Matt.23 S04 Matthew 23:29-36: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Matt.23 S05 Matthew 23:37-39: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Mark.9 S01 Mark 9:1-13: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Mark.9 S02 Mark 9:14-29: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Mark.9 S03 Mark 9:30-32: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Mark.9 S04 Mark 9:33-37: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Mark.9 S05 Mark 9:38-50: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Acts.8 S01 Acts 8:1-8: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Acts.8 S02 Acts 8:9-25: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Acts.15 S01 Acts 15:1-5: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Acts.15 S02 Acts 15:6-21: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Acts.15 S04 Acts 15:36-41: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Rom.8 S01 Romans 8:1-11: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Rom.8 S02 Romans 8:12-17: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Rom.8 S03 Romans 8:18-27: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 3John.1 S01 3 John 1:1-4: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 3John.1 S02 3 John 1:5-8: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 3John.1 S03 3 John 1:9-10: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 3John.1 S04 3 John 1:11-14: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Rev.12 S01 Revelation 12:1-6: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Rev.12 S02 Revelation 12:7-12: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Rev.12 S03 Revelation 12:13-17: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.

## Textual alignment units

Each unit packet retains the complete source and target Verse texts with their original Chapter/Verse coordinates. Step-level glosses are concise non-authoritative review aids; they do not replace the preserved verse-by-verse text.

#
#
#
 
L
E
V
I
T
I
C
U
S
_
5
_
6
 
(
L
e
v
.
5
-
6
)




T
h
e
 
m
a
c
h
i
n
e
-
r
e
a
d
a
b
l
e
 
p
a
c
k
e
t
 
p
r
e
s
e
r
v
e
s
 
e
v
e
r
y
 
o
r
i
g
i
n
a
l
 
K
J
V
 
a
n
d
 
J
N
D
 
v
e
r
s
e
 
s
e
p
a
r
a
t
e
l
y
 
a
n
d
 
i
n
 
c
a
n
o
n
i
c
a
l
 
c
h
a
p
t
e
r
/
v
e
r
s
e
 
o
r
d
e
r
.




-
 
S
0
1
 
L
e
v
i
t
i
c
u
s
 
5
:
1
-
4
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
L
e
v
.
5
:
1
-
4
 
→
 
L
e
v
.
5
:
1
-
4
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
L
e
v
.
5
:
1
→
L
e
v
.
5
:
1
,
 
L
e
v
.
5
:
2
→
L
e
v
.
5
:
2
,
 
L
e
v
.
5
:
3
→
L
e
v
.
5
:
3
,
 
L
e
v
.
5
:
4
→
L
e
v
.
5
:
4
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
t
e
s
t
i
m
o
n
y
,
 
i
m
p
u
r
i
t
y
,
 
a
n
d
 
r
a
s
h
-
o
a
t
h
 
c
a
s
e
s
 
l
e
a
d
 
t
o
 
g
u
i
l
t
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
L
e
v
i
t
i
c
u
s
 
5
:
5
-
6
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
L
e
v
.
5
:
5
-
6
 
→
 
L
e
v
.
5
:
5
-
6
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
L
e
v
.
5
:
5
→
L
e
v
.
5
:
5
,
 
L
e
v
.
5
:
6
→
L
e
v
.
5
:
6
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
g
u
i
l
t
y
 
p
e
r
s
o
n
 
c
o
n
f
e
s
s
e
s
 
t
h
e
 
o
f
f
e
n
s
e
 
a
n
d
 
b
r
i
n
g
s
 
a
 
f
e
m
a
l
e
 
s
h
e
e
p
 
o
r
 
g
o
a
t
 
a
s
 
t
h
e
 
s
i
n
 
o
f
f
e
r
i
n
g
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
L
e
v
i
t
i
c
u
s
 
5
:
7
-
1
0
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
L
e
v
.
5
:
7
-
1
0
 
→
 
L
e
v
.
5
:
7
-
1
0
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
L
e
v
.
5
:
7
→
L
e
v
.
5
:
7
,
 
L
e
v
.
5
:
8
→
L
e
v
.
5
:
8
,
 
L
e
v
.
5
:
9
→
L
e
v
.
5
:
9
,
 
L
e
v
.
5
:
1
0
→
L
e
v
.
5
:
1
0
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
A
 
p
e
r
s
o
n
 
u
n
a
b
l
e
 
t
o
 
b
r
i
n
g
 
a
 
l
a
m
b
 
b
r
i
n
g
s
 
t
w
o
 
b
i
r
d
s
;
 
t
h
e
 
p
r
i
e
s
t
 
o
f
f
e
r
s
 
t
h
e
 
s
i
n
 
o
f
f
e
r
i
n
g
 
b
e
f
o
r
e
 
t
h
e
 
b
u
r
n
t
 
o
f
f
e
r
i
n
g
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
4
 
L
e
v
i
t
i
c
u
s
 
5
:
1
1
-
1
3
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
L
e
v
.
5
:
1
1
-
1
3
 
→
 
L
e
v
.
5
:
1
1
-
1
3
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
L
e
v
.
5
:
1
1
→
L
e
v
.
5
:
1
1
,
 
L
e
v
.
5
:
1
2
→
L
e
v
.
5
:
1
2
,
 
L
e
v
.
5
:
1
3
→
L
e
v
.
5
:
1
3
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
t
e
n
t
h
 
o
f
 
a
n
 
e
p
h
a
h
 
o
f
 
f
l
o
u
r
 
i
s
 
b
r
o
u
g
h
t
 
w
i
t
h
o
u
t
 
o
i
l
 
o
r
 
f
r
a
n
k
i
n
c
e
n
s
e
;
 
t
h
e
 
r
e
m
n
a
n
t
 
b
e
l
o
n
g
s
 
t
o
 
t
h
e
 
p
r
i
e
s
t
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
5
 
L
e
v
i
t
i
c
u
s
 
5
:
1
4
-
1
6
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
L
e
v
.
5
:
1
4
-
1
6
 
→
 
L
e
v
.
5
:
1
4
-
1
6
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
L
e
v
.
5
:
1
4
→
L
e
v
.
5
:
1
4
,
 
L
e
v
.
5
:
1
5
→
L
e
v
.
5
:
1
5
,
 
L
e
v
.
5
:
1
6
→
L
e
v
.
5
:
1
6
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
A
 
t
r
e
s
p
a
s
s
 
i
n
 
t
h
e
 
L
O
R
D
'
s
 
h
o
l
y
 
t
h
i
n
g
s
 
r
e
q
u
i
r
e
s
 
a
n
 
u
n
b
l
e
m
i
s
h
e
d
 
r
a
m
 
a
n
d
 
r
e
s
t
i
t
u
t
i
o
n
 
w
i
t
h
 
a
n
 
a
d
d
e
d
 
f
i
f
t
h
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
6
 
L
e
v
i
t
i
c
u
s
 
5
:
1
7
-
1
9
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
L
e
v
.
5
:
1
7
-
1
9
 
→
 
L
e
v
.
5
:
1
7
-
1
9
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
L
e
v
.
5
:
1
7
→
L
e
v
.
5
:
1
7
,
 
L
e
v
.
5
:
1
8
→
L
e
v
.
5
:
1
8
,
 
L
e
v
.
5
:
1
9
→
L
e
v
.
5
:
1
9
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
U
n
r
e
c
o
g
n
i
z
e
d
 
c
o
m
m
a
n
d
m
e
n
t
-
s
i
n
 
i
s
 
f
o
l
l
o
w
e
d
 
b
y
 
a
 
r
a
m
 
o
f
f
e
r
i
n
g
 
a
n
d
 
t
h
e
 
d
e
c
l
a
r
a
t
i
o
n
 
o
f
 
t
r
e
s
p
a
s
s
 
a
g
a
i
n
s
t
 
t
h
e
 
L
O
R
D
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
1
 
L
e
v
i
t
i
c
u
s
 
6
:
1
-
7
:
 
*
*
C
R
O
S
S
_
C
H
A
P
T
E
R
_
R
E
J
E
C
T
E
D
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
L
e
v
.
6
:
1
-
7
 
→
 
L
e
v
.
5
:
2
0
-
2
6
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
L
e
v
.
6
:
1
→
L
e
v
.
5
:
2
0
,
 
L
e
v
.
6
:
2
→
L
e
v
.
5
:
2
1
,
 
L
e
v
.
6
:
3
→
L
e
v
.
5
:
2
2
,
 
L
e
v
.
6
:
4
→
L
e
v
.
5
:
2
3
,
 
L
e
v
.
6
:
5
→
L
e
v
.
5
:
2
4
,
 
L
e
v
.
6
:
6
→
L
e
v
.
5
:
2
5
,
 
L
e
v
.
6
:
7
→
L
e
v
.
5
:
2
6
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
f
a
l
s
e
 
o
a
t
h
 
a
n
d
 
w
i
t
h
h
o
l
d
i
n
g
 
o
f
 
a
n
o
t
h
e
r
'
s
 
p
r
o
p
e
r
t
y
 
r
e
q
u
i
r
e
 
r
e
s
t
i
t
u
t
i
o
n
 
w
i
t
h
 
a
n
 
a
d
d
e
d
 
f
i
f
t
h
 
a
n
d
 
a
 
r
a
m
.
;
 
T
h
e
 
t
e
x
t
u
a
l
 
c
o
u
n
t
e
r
p
a
r
t
 
i
s
 
o
u
t
s
i
d
e
 
t
h
e
 
s
o
u
r
c
e
 
c
a
n
o
n
i
c
a
l
 
C
h
a
p
t
e
r
,
 
s
o
 
n
o
 
p
r
o
j
e
c
t
i
o
n
 
i
s
 
p
e
r
m
i
t
t
e
d
.


-
 
S
0
2
 
L
e
v
i
t
i
c
u
s
 
6
:
8
-
1
3
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
L
e
v
.
6
:
8
-
1
3
 
→
 
L
e
v
.
6
:
1
-
6
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
L
e
v
.
6
:
8
→
L
e
v
.
6
:
1
,
 
L
e
v
.
6
:
9
→
L
e
v
.
6
:
2
,
 
L
e
v
.
6
:
1
0
→
L
e
v
.
6
:
3
,
 
L
e
v
.
6
:
1
1
→
L
e
v
.
6
:
4
,
 
L
e
v
.
6
:
1
2
→
L
e
v
.
6
:
5
,
 
L
e
v
.
6
:
1
3
→
L
e
v
.
6
:
6
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
b
u
r
n
t
 
o
f
f
e
r
i
n
g
 
r
e
m
a
i
n
s
 
o
n
 
t
h
e
 
a
l
t
a
r
 
o
v
e
r
n
i
g
h
t
;
 
t
h
e
 
p
r
i
e
s
t
 
r
e
m
o
v
e
s
 
a
s
h
e
s
 
a
n
d
 
k
e
e
p
s
 
t
h
e
 
f
i
r
e
 
b
u
r
n
i
n
g
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
L
e
v
i
t
i
c
u
s
 
6
:
1
4
-
1
8
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
L
e
v
.
6
:
1
4
-
1
8
 
→
 
L
e
v
.
6
:
7
-
1
1
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
L
e
v
.
6
:
1
4
→
L
e
v
.
6
:
7
,
 
L
e
v
.
6
:
1
5
→
L
e
v
.
6
:
8
,
 
L
e
v
.
6
:
1
6
→
L
e
v
.
6
:
9
,
 
L
e
v
.
6
:
1
7
→
L
e
v
.
6
:
1
0
,
 
L
e
v
.
6
:
1
8
→
L
e
v
.
6
:
1
1
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
g
r
a
i
n
 
o
f
f
e
r
i
n
g
 
i
s
 
p
r
e
s
e
n
t
e
d
,
 
m
e
m
o
r
i
a
l
i
z
e
d
 
w
i
t
h
 
o
i
l
 
a
n
d
 
f
r
a
n
k
i
n
c
e
n
s
e
,
 
a
n
d
 
e
a
t
e
n
 
u
n
l
e
a
v
e
n
e
d
 
i
n
 
a
 
h
o
l
y
 
p
l
a
c
e
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
4
 
L
e
v
i
t
i
c
u
s
 
6
:
1
9
-
2
3
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
L
e
v
.
6
:
1
9
-
2
3
 
→
 
L
e
v
.
6
:
1
2
-
1
6
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
L
e
v
.
6
:
1
9
→
L
e
v
.
6
:
1
2
,
 
L
e
v
.
6
:
2
0
→
L
e
v
.
6
:
1
3
,
 
L
e
v
.
6
:
2
1
→
L
e
v
.
6
:
1
4
,
 
L
e
v
.
6
:
2
2
→
L
e
v
.
6
:
1
5
,
 
L
e
v
.
6
:
2
3
→
L
e
v
.
6
:
1
6
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
A
a
r
o
n
'
s
 
c
o
n
t
i
n
u
a
l
 
g
r
a
i
n
 
o
f
f
e
r
i
n
g
 
i
s
 
p
r
e
p
a
r
e
d
 
w
i
t
h
 
o
i
l
,
 
w
h
o
l
l
y
 
b
u
r
n
e
d
,
 
a
n
d
 
n
o
t
 
e
a
t
e
n
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
5
 
L
e
v
i
t
i
c
u
s
 
6
:
2
4
-
3
0
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
L
e
v
.
6
:
2
4
-
3
0
 
→
 
L
e
v
.
6
:
1
7
-
2
3
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
L
e
v
.
6
:
2
4
→
L
e
v
.
6
:
1
7
,
 
L
e
v
.
6
:
2
5
→
L
e
v
.
6
:
1
8
,
 
L
e
v
.
6
:
2
6
→
L
e
v
.
6
:
1
9
,
 
L
e
v
.
6
:
2
7
→
L
e
v
.
6
:
2
0
,
 
L
e
v
.
6
:
2
8
→
L
e
v
.
6
:
2
1
,
 
L
e
v
.
6
:
2
9
→
L
e
v
.
6
:
2
2
,
 
L
e
v
.
6
:
3
0
→
L
e
v
.
6
:
2
3
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
s
i
n
 
o
f
f
e
r
i
n
g
 
i
s
 
k
i
l
l
e
d
,
 
e
a
t
e
n
 
b
y
 
p
r
i
e
s
t
s
,
 
a
n
d
 
s
u
b
j
e
c
t
 
t
o
 
r
u
l
e
s
 
f
o
r
 
c
o
n
t
a
c
t
,
 
b
l
o
o
d
,
 
v
e
s
s
e
l
s
,
 
a
n
d
 
h
o
l
y
 
p
l
a
c
e
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.




#
#
#
 
N
U
M
B
E
R
S
_
1
2
_
1
3
 
(
N
u
m
.
1
2
-
1
3
)




T
h
e
 
m
a
c
h
i
n
e
-
r
e
a
d
a
b
l
e
 
p
a
c
k
e
t
 
p
r
e
s
e
r
v
e
s
 
e
v
e
r
y
 
o
r
i
g
i
n
a
l
 
K
J
V
 
a
n
d
 
J
N
D
 
v
e
r
s
e
 
s
e
p
a
r
a
t
e
l
y
 
a
n
d
 
i
n
 
c
a
n
o
n
i
c
a
l
 
c
h
a
p
t
e
r
/
v
e
r
s
e
 
o
r
d
e
r
.




-
 
S
0
1
 
N
u
m
b
e
r
s
 
1
2
:
1
-
3
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
N
u
m
.
1
2
:
1
-
3
 
→
 
N
u
m
.
1
2
:
1
-
3
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
N
u
m
.
1
2
:
1
→
N
u
m
.
1
2
:
1
,
 
N
u
m
.
1
2
:
2
→
N
u
m
.
1
2
:
2
,
 
N
u
m
.
1
2
:
3
→
N
u
m
.
1
2
:
3
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
M
i
r
i
a
m
 
a
n
d
 
A
a
r
o
n
 
o
p
p
o
s
e
 
M
o
s
e
s
;
 
t
h
e
 
L
O
R
D
 
s
u
m
m
o
n
s
 
t
h
e
m
 
a
n
d
 
d
i
s
t
i
n
g
u
i
s
h
e
s
 
M
o
s
e
s
'
 
d
i
r
e
c
t
 
s
p
e
e
c
h
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
N
u
m
b
e
r
s
 
1
2
:
4
-
9
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
N
u
m
.
1
2
:
4
-
9
 
→
 
N
u
m
.
1
2
:
4
-
9
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
N
u
m
.
1
2
:
4
→
N
u
m
.
1
2
:
4
,
 
N
u
m
.
1
2
:
5
→
N
u
m
.
1
2
:
5
,
 
N
u
m
.
1
2
:
6
→
N
u
m
.
1
2
:
6
,
 
N
u
m
.
1
2
:
7
→
N
u
m
.
1
2
:
7
,
 
N
u
m
.
1
2
:
8
→
N
u
m
.
1
2
:
8
,
 
N
u
m
.
1
2
:
9
→
N
u
m
.
1
2
:
9
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
'
s
 
a
n
g
e
r
 
d
e
p
a
r
t
s
;
 
M
i
r
i
a
m
 
i
s
 
s
t
r
u
c
k
,
 
A
a
r
o
n
 
p
l
e
a
d
s
,
 
a
n
d
 
M
o
s
e
s
 
a
s
k
s
 
f
o
r
 
h
e
r
 
h
e
a
l
i
n
g
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
N
u
m
b
e
r
s
 
1
2
:
1
0
-
1
6
:
 
*
*
C
R
O
S
S
_
C
H
A
P
T
E
R
_
R
E
J
E
C
T
E
D
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
N
u
m
.
1
2
:
1
0
-
1
5
 
→
 
N
u
m
.
1
2
:
1
0
-
1
5
;
 
N
u
m
.
1
2
:
1
6
-
1
6
 
→
 
N
u
m
.
1
3
:
1
-
1
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
N
u
m
.
1
2
:
1
0
→
N
u
m
.
1
2
:
1
0
,
 
N
u
m
.
1
2
:
1
1
→
N
u
m
.
1
2
:
1
1
,
 
N
u
m
.
1
2
:
1
2
→
N
u
m
.
1
2
:
1
2
,
 
N
u
m
.
1
2
:
1
3
→
N
u
m
.
1
2
:
1
3
,
 
N
u
m
.
1
2
:
1
4
→
N
u
m
.
1
2
:
1
4
,
 
N
u
m
.
1
2
:
1
5
→
N
u
m
.
1
2
:
1
5
,
 
N
u
m
.
1
2
:
1
6
→
N
u
m
.
1
3
:
1
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
M
i
r
i
a
m
'
s
 
e
x
c
l
u
s
i
o
n
 
l
a
s
t
s
 
s
e
v
e
n
 
d
a
y
s
;
 
t
h
e
 
c
a
m
p
 
t
h
e
n
 
m
o
v
e
s
 
f
r
o
m
 
H
a
z
e
r
o
t
h
 
t
o
 
P
a
r
a
n
.
;
 
T
h
e
 
t
e
x
t
u
a
l
 
c
o
u
n
t
e
r
p
a
r
t
 
i
s
 
o
u
t
s
i
d
e
 
t
h
e
 
s
o
u
r
c
e
 
c
a
n
o
n
i
c
a
l
 
C
h
a
p
t
e
r
,
 
s
o
 
n
o
 
p
r
o
j
e
c
t
i
o
n
 
i
s
 
p
e
r
m
i
t
t
e
d
.


-
 
S
0
1
 
N
u
m
b
e
r
s
 
1
3
:
1
-
2
0
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
N
u
m
.
1
3
:
1
-
2
0
 
→
 
N
u
m
.
1
3
:
2
-
2
1
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
N
u
m
.
1
3
:
1
→
N
u
m
.
1
3
:
2
,
 
N
u
m
.
1
3
:
2
→
N
u
m
.
1
3
:
3
,
 
N
u
m
.
1
3
:
3
→
N
u
m
.
1
3
:
4
,
 
N
u
m
.
1
3
:
4
→
N
u
m
.
1
3
:
5
,
 
N
u
m
.
1
3
:
5
→
N
u
m
.
1
3
:
6
,
 
N
u
m
.
1
3
:
6
→
N
u
m
.
1
3
:
7
,
 
N
u
m
.
1
3
:
7
→
N
u
m
.
1
3
:
8
,
 
N
u
m
.
1
3
:
8
→
N
u
m
.
1
3
:
9
,
 
N
u
m
.
1
3
:
9
→
N
u
m
.
1
3
:
1
0
,
 
N
u
m
.
1
3
:
1
0
→
N
u
m
.
1
3
:
1
1
,
 
N
u
m
.
1
3
:
1
1
→
N
u
m
.
1
3
:
1
2
,
 
N
u
m
.
1
3
:
1
2
→
N
u
m
.
1
3
:
1
3
,
 
N
u
m
.
1
3
:
1
3
→
N
u
m
.
1
3
:
1
4
,
 
N
u
m
.
1
3
:
1
4
→
N
u
m
.
1
3
:
1
5
,
 
N
u
m
.
1
3
:
1
5
→
N
u
m
.
1
3
:
1
6
,
 
N
u
m
.
1
3
:
1
6
→
N
u
m
.
1
3
:
1
7
,
 
N
u
m
.
1
3
:
1
7
→
N
u
m
.
1
3
:
1
8
,
 
N
u
m
.
1
3
:
1
8
→
N
u
m
.
1
3
:
1
9
,
 
N
u
m
.
1
3
:
1
9
→
N
u
m
.
1
3
:
2
0
,
 
N
u
m
.
1
3
:
2
0
→
N
u
m
.
1
3
:
2
1
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
c
o
m
m
i
s
s
i
o
n
s
 
t
h
e
 
s
p
i
e
s
;
 
t
h
e
i
r
 
l
e
a
d
e
r
s
 
a
n
d
 
t
r
i
b
a
l
 
n
a
m
e
s
 
a
r
e
 
l
i
s
t
e
d
,
 
t
h
e
n
 
M
o
s
e
s
 
s
e
n
d
s
 
t
h
e
m
 
t
o
 
i
n
s
p
e
c
t
 
C
a
n
a
a
n
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
N
u
m
b
e
r
s
 
1
3
:
2
1
-
2
5
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
N
u
m
.
1
3
:
2
1
-
2
5
 
→
 
N
u
m
.
1
3
:
2
2
-
2
6
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
N
u
m
.
1
3
:
2
1
→
N
u
m
.
1
3
:
2
2
,
 
N
u
m
.
1
3
:
2
2
→
N
u
m
.
1
3
:
2
3
,
 
N
u
m
.
1
3
:
2
3
→
N
u
m
.
1
3
:
2
4
,
 
N
u
m
.
1
3
:
2
4
→
N
u
m
.
1
3
:
2
5
,
 
N
u
m
.
1
3
:
2
5
→
N
u
m
.
1
3
:
2
6
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
s
p
i
e
s
 
t
r
a
v
e
l
 
t
h
r
o
u
g
h
 
t
h
e
 
l
a
n
d
,
 
v
i
s
i
t
 
H
e
b
r
o
n
 
a
n
d
 
E
s
h
c
o
l
,
 
r
e
t
u
r
n
 
a
f
t
e
r
 
f
o
r
t
y
 
d
a
y
s
,
 
a
n
d
 
b
r
i
n
g
 
f
r
u
i
t
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
N
u
m
b
e
r
s
 
1
3
:
2
6
-
3
3
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
N
u
m
.
1
3
:
2
6
-
3
3
 
→
 
N
u
m
.
1
3
:
2
7
-
3
4
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
N
u
m
.
1
3
:
2
6
→
N
u
m
.
1
3
:
2
7
,
 
N
u
m
.
1
3
:
2
7
→
N
u
m
.
1
3
:
2
8
,
 
N
u
m
.
1
3
:
2
8
→
N
u
m
.
1
3
:
2
9
,
 
N
u
m
.
1
3
:
2
9
→
N
u
m
.
1
3
:
3
0
,
 
N
u
m
.
1
3
:
3
0
→
N
u
m
.
1
3
:
3
1
,
 
N
u
m
.
1
3
:
3
1
→
N
u
m
.
1
3
:
3
2
,
 
N
u
m
.
1
3
:
3
2
→
N
u
m
.
1
3
:
3
3
,
 
N
u
m
.
1
3
:
3
3
→
N
u
m
.
1
3
:
3
4
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
r
e
p
o
r
t
 
p
r
a
i
s
e
s
 
t
h
e
 
l
a
n
d
 
b
u
t
 
w
a
r
n
s
 
o
f
 
s
t
r
o
n
g
 
i
n
h
a
b
i
t
a
n
t
s
;
 
C
a
l
e
b
 
u
r
g
e
s
 
p
o
s
s
e
s
s
i
o
n
 
a
n
d
 
t
h
e
 
o
t
h
e
r
s
 
d
i
s
s
e
n
t
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.




#
#
#
 
F
I
R
S
T
_
S
A
M
U
E
L
_
2
3
_
2
4
 
(
1
S
a
m
.
2
3
-
2
4
)




T
h
e
 
m
a
c
h
i
n
e
-
r
e
a
d
a
b
l
e
 
p
a
c
k
e
t
 
p
r
e
s
e
r
v
e
s
 
e
v
e
r
y
 
o
r
i
g
i
n
a
l
 
K
J
V
 
a
n
d
 
J
N
D
 
v
e
r
s
e
 
s
e
p
a
r
a
t
e
l
y
 
a
n
d
 
i
n
 
c
a
n
o
n
i
c
a
l
 
c
h
a
p
t
e
r
/
v
e
r
s
e
 
o
r
d
e
r
.




-
 
S
0
1
 
1
 
S
a
m
u
e
l
 
2
3
:
1
-
6
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
1
S
a
m
.
2
3
:
1
-
6
 
→
 
1
S
a
m
.
2
3
:
1
-
6
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
1
S
a
m
.
2
3
:
1
→
1
S
a
m
.
2
3
:
1
,
 
1
S
a
m
.
2
3
:
2
→
1
S
a
m
.
2
3
:
2
,
 
1
S
a
m
.
2
3
:
3
→
1
S
a
m
.
2
3
:
3
,
 
1
S
a
m
.
2
3
:
4
→
1
S
a
m
.
2
3
:
4
,
 
1
S
a
m
.
2
3
:
5
→
1
S
a
m
.
2
3
:
5
,
 
1
S
a
m
.
2
3
:
6
→
1
S
a
m
.
2
3
:
6
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
D
a
v
i
d
 
r
e
s
c
u
e
s
 
K
e
i
l
a
h
,
 
S
a
u
l
 
p
r
e
p
a
r
e
s
 
a
 
s
i
e
g
e
,
 
a
n
d
 
D
a
v
i
d
 
c
o
n
s
u
l
t
s
 
t
h
e
 
L
O
R
D
 
b
e
f
o
r
e
 
l
e
a
v
i
n
g
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
1
 
S
a
m
u
e
l
 
2
3
:
7
-
1
4
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
1
S
a
m
.
2
3
:
7
-
1
4
 
→
 
1
S
a
m
.
2
3
:
7
-
1
4
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
1
S
a
m
.
2
3
:
7
→
1
S
a
m
.
2
3
:
7
,
 
1
S
a
m
.
2
3
:
8
→
1
S
a
m
.
2
3
:
8
,
 
1
S
a
m
.
2
3
:
9
→
1
S
a
m
.
2
3
:
9
,
 
1
S
a
m
.
2
3
:
1
0
→
1
S
a
m
.
2
3
:
1
0
,
 
1
S
a
m
.
2
3
:
1
1
→
1
S
a
m
.
2
3
:
1
1
,
 
1
S
a
m
.
2
3
:
1
2
→
1
S
a
m
.
2
3
:
1
2
,
 
1
S
a
m
.
2
3
:
1
3
→
1
S
a
m
.
2
3
:
1
3
,
 
1
S
a
m
.
2
3
:
1
4
→
1
S
a
m
.
2
3
:
1
4
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
D
a
v
i
d
 
a
n
d
 
h
i
s
 
m
e
n
 
e
s
c
a
p
e
;
 
S
a
u
l
 
s
e
a
r
c
h
e
s
 
w
h
i
l
e
 
D
a
v
i
d
 
s
t
a
y
s
 
i
n
 
Z
i
p
h
'
s
 
s
t
r
o
n
g
h
o
l
d
s
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
1
 
S
a
m
u
e
l
 
2
3
:
1
5
-
1
8
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
1
S
a
m
.
2
3
:
1
5
-
1
8
 
→
 
1
S
a
m
.
2
3
:
1
5
-
1
8
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
1
S
a
m
.
2
3
:
1
5
→
1
S
a
m
.
2
3
:
1
5
,
 
1
S
a
m
.
2
3
:
1
6
→
1
S
a
m
.
2
3
:
1
6
,
 
1
S
a
m
.
2
3
:
1
7
→
1
S
a
m
.
2
3
:
1
7
,
 
1
S
a
m
.
2
3
:
1
8
→
1
S
a
m
.
2
3
:
1
8
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
J
o
n
a
t
h
a
n
 
v
i
s
i
t
s
 
D
a
v
i
d
,
 
s
t
r
e
n
g
t
h
e
n
s
 
h
i
m
 
i
n
 
G
o
d
,
 
c
o
n
f
i
r
m
s
 
h
i
s
 
f
u
t
u
r
e
 
k
i
n
g
s
h
i
p
,
 
a
n
d
 
m
a
k
e
s
 
a
 
c
o
v
e
n
a
n
t
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
4
 
1
 
S
a
m
u
e
l
 
2
3
:
1
9
-
2
9
:
 
*
*
C
R
O
S
S
_
C
H
A
P
T
E
R
_
R
E
J
E
C
T
E
D
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
1
S
a
m
.
2
3
:
1
9
-
2
8
 
→
 
1
S
a
m
.
2
3
:
1
9
-
2
8
;
 
1
S
a
m
.
2
3
:
2
9
-
2
9
 
→
 
1
S
a
m
.
2
4
:
1
-
1
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
1
S
a
m
.
2
3
:
1
9
→
1
S
a
m
.
2
3
:
1
9
,
 
1
S
a
m
.
2
3
:
2
0
→
1
S
a
m
.
2
3
:
2
0
,
 
1
S
a
m
.
2
3
:
2
1
→
1
S
a
m
.
2
3
:
2
1
,
 
1
S
a
m
.
2
3
:
2
2
→
1
S
a
m
.
2
3
:
2
2
,
 
1
S
a
m
.
2
3
:
2
3
→
1
S
a
m
.
2
3
:
2
3
,
 
1
S
a
m
.
2
3
:
2
4
→
1
S
a
m
.
2
3
:
2
4
,
 
1
S
a
m
.
2
3
:
2
5
→
1
S
a
m
.
2
3
:
2
5
,
 
1
S
a
m
.
2
3
:
2
6
→
1
S
a
m
.
2
3
:
2
6
,
 
1
S
a
m
.
2
3
:
2
7
→
1
S
a
m
.
2
3
:
2
7
,
 
1
S
a
m
.
2
3
:
2
8
→
1
S
a
m
.
2
3
:
2
8
,
 
1
S
a
m
.
2
3
:
2
9
→
1
S
a
m
.
2
4
:
1
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
Z
i
p
h
i
t
e
s
 
b
e
t
r
a
y
 
D
a
v
i
d
;
 
S
a
u
l
 
p
u
r
s
u
e
s
,
 
t
h
e
n
 
t
u
r
n
s
 
t
o
w
a
r
d
 
t
h
e
 
P
h
i
l
i
s
t
i
n
e
s
;
 
D
a
v
i
d
 
r
e
a
c
h
e
s
 
E
n
g
e
d
i
.
;
 
T
h
e
 
t
e
x
t
u
a
l
 
c
o
u
n
t
e
r
p
a
r
t
 
i
s
 
o
u
t
s
i
d
e
 
t
h
e
 
s
o
u
r
c
e
 
c
a
n
o
n
i
c
a
l
 
C
h
a
p
t
e
r
,
 
s
o
 
n
o
 
p
r
o
j
e
c
t
i
o
n
 
i
s
 
p
e
r
m
i
t
t
e
d
.


-
 
S
0
1
 
1
 
S
a
m
u
e
l
 
2
4
:
1
-
7
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
1
S
a
m
.
2
4
:
1
-
7
 
→
 
1
S
a
m
.
2
4
:
2
-
8
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
1
S
a
m
.
2
4
:
1
→
1
S
a
m
.
2
4
:
2
,
 
1
S
a
m
.
2
4
:
2
→
1
S
a
m
.
2
4
:
3
,
 
1
S
a
m
.
2
4
:
3
→
1
S
a
m
.
2
4
:
4
,
 
1
S
a
m
.
2
4
:
4
→
1
S
a
m
.
2
4
:
5
,
 
1
S
a
m
.
2
4
:
5
→
1
S
a
m
.
2
4
:
6
,
 
1
S
a
m
.
2
4
:
6
→
1
S
a
m
.
2
4
:
7
,
 
1
S
a
m
.
2
4
:
7
→
1
S
a
m
.
2
4
:
8
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
S
a
u
l
 
r
e
t
u
r
n
s
 
t
o
 
p
u
r
s
u
e
 
D
a
v
i
d
;
 
i
n
 
t
h
e
 
c
a
v
e
 
D
a
v
i
d
 
c
u
t
s
 
S
a
u
l
'
s
 
r
o
b
e
,
 
t
h
e
n
 
r
e
s
t
r
a
i
n
s
 
h
i
s
 
m
e
n
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
1
 
S
a
m
u
e
l
 
2
4
:
8
-
1
5
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
1
S
a
m
.
2
4
:
8
-
1
5
 
→
 
1
S
a
m
.
2
4
:
9
-
1
6
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
1
S
a
m
.
2
4
:
8
→
1
S
a
m
.
2
4
:
9
,
 
1
S
a
m
.
2
4
:
9
→
1
S
a
m
.
2
4
:
1
0
,
 
1
S
a
m
.
2
4
:
1
0
→
1
S
a
m
.
2
4
:
1
1
,
 
1
S
a
m
.
2
4
:
1
1
→
1
S
a
m
.
2
4
:
1
2
,
 
1
S
a
m
.
2
4
:
1
2
→
1
S
a
m
.
2
4
:
1
3
,
 
1
S
a
m
.
2
4
:
1
3
→
1
S
a
m
.
2
4
:
1
4
,
 
1
S
a
m
.
2
4
:
1
4
→
1
S
a
m
.
2
4
:
1
5
,
 
1
S
a
m
.
2
4
:
1
5
→
1
S
a
m
.
2
4
:
1
6
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
D
a
v
i
d
 
a
d
d
r
e
s
s
e
s
 
S
a
u
l
:
 
t
h
e
 
r
o
b
e
 
p
r
o
v
e
s
 
h
e
 
s
p
a
r
e
d
 
h
i
m
;
 
h
e
 
a
s
k
s
 
t
h
e
 
L
O
R
D
 
t
o
 
j
u
d
g
e
 
b
e
t
w
e
e
n
 
t
h
e
m
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
1
 
S
a
m
u
e
l
 
2
4
:
1
6
-
2
2
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
1
S
a
m
.
2
4
:
1
6
-
2
2
 
→
 
1
S
a
m
.
2
4
:
1
7
-
2
3
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
1
S
a
m
.
2
4
:
1
6
→
1
S
a
m
.
2
4
:
1
7
,
 
1
S
a
m
.
2
4
:
1
7
→
1
S
a
m
.
2
4
:
1
8
,
 
1
S
a
m
.
2
4
:
1
8
→
1
S
a
m
.
2
4
:
1
9
,
 
1
S
a
m
.
2
4
:
1
9
→
1
S
a
m
.
2
4
:
2
0
,
 
1
S
a
m
.
2
4
:
2
0
→
1
S
a
m
.
2
4
:
2
1
,
 
1
S
a
m
.
2
4
:
2
1
→
1
S
a
m
.
2
4
:
2
2
,
 
1
S
a
m
.
2
4
:
2
2
→
1
S
a
m
.
2
4
:
2
3
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
S
a
u
l
 
w
e
e
p
s
,
 
a
c
k
n
o
w
l
e
d
g
e
s
 
D
a
v
i
d
'
s
 
r
i
g
h
t
e
o
u
s
n
e
s
s
 
a
n
d
 
f
u
t
u
r
e
 
k
i
n
g
s
h
i
p
,
 
a
s
k
s
 
f
o
r
 
a
n
 
o
a
t
h
,
 
t
h
e
n
 
d
e
p
a
r
t
s
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.




#
#
#
 
J
O
B
_
3
8
_
4
1
 
(
J
o
b
.
3
8
-
4
1
)




T
h
e
 
m
a
c
h
i
n
e
-
r
e
a
d
a
b
l
e
 
p
a
c
k
e
t
 
p
r
e
s
e
r
v
e
s
 
e
v
e
r
y
 
o
r
i
g
i
n
a
l
 
K
J
V
 
a
n
d
 
J
N
D
 
v
e
r
s
e
 
s
e
p
a
r
a
t
e
l
y
 
a
n
d
 
i
n
 
c
a
n
o
n
i
c
a
l
 
c
h
a
p
t
e
r
/
v
e
r
s
e
 
o
r
d
e
r
.




-
 
S
0
1
 
J
o
b
 
3
8
:
1
-
1
1
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
3
8
:
1
-
1
1
 
→
 
J
o
b
.
3
8
:
1
-
1
1
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
3
8
:
1
→
J
o
b
.
3
8
:
1
,
 
J
o
b
.
3
8
:
2
→
J
o
b
.
3
8
:
2
,
 
J
o
b
.
3
8
:
3
→
J
o
b
.
3
8
:
3
,
 
J
o
b
.
3
8
:
4
→
J
o
b
.
3
8
:
4
,
 
J
o
b
.
3
8
:
5
→
J
o
b
.
3
8
:
5
,
 
J
o
b
.
3
8
:
6
→
J
o
b
.
3
8
:
6
,
 
J
o
b
.
3
8
:
7
→
J
o
b
.
3
8
:
7
,
 
J
o
b
.
3
8
:
8
→
J
o
b
.
3
8
:
8
,
 
J
o
b
.
3
8
:
9
→
J
o
b
.
3
8
:
9
,
 
J
o
b
.
3
8
:
1
0
→
J
o
b
.
3
8
:
1
0
,
 
J
o
b
.
3
8
:
1
1
→
J
o
b
.
3
8
:
1
1
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
q
u
e
s
t
i
o
n
s
 
J
o
b
 
a
b
o
u
t
 
e
a
r
t
h
'
s
 
f
o
u
n
d
a
t
i
o
n
s
 
a
n
d
 
t
h
e
 
s
e
a
'
s
 
l
i
m
i
t
s
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
J
o
b
 
3
8
:
1
2
-
2
4
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
3
8
:
1
2
-
2
4
 
→
 
J
o
b
.
3
8
:
1
2
-
2
4
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
3
8
:
1
2
→
J
o
b
.
3
8
:
1
2
,
 
J
o
b
.
3
8
:
1
3
→
J
o
b
.
3
8
:
1
3
,
 
J
o
b
.
3
8
:
1
4
→
J
o
b
.
3
8
:
1
4
,
 
J
o
b
.
3
8
:
1
5
→
J
o
b
.
3
8
:
1
5
,
 
J
o
b
.
3
8
:
1
6
→
J
o
b
.
3
8
:
1
6
,
 
J
o
b
.
3
8
:
1
7
→
J
o
b
.
3
8
:
1
7
,
 
J
o
b
.
3
8
:
1
8
→
J
o
b
.
3
8
:
1
8
,
 
J
o
b
.
3
8
:
1
9
→
J
o
b
.
3
8
:
1
9
,
 
J
o
b
.
3
8
:
2
0
→
J
o
b
.
3
8
:
2
0
,
 
J
o
b
.
3
8
:
2
1
→
J
o
b
.
3
8
:
2
1
,
 
J
o
b
.
3
8
:
2
2
→
J
o
b
.
3
8
:
2
2
,
 
J
o
b
.
3
8
:
2
3
→
J
o
b
.
3
8
:
2
3
,
 
J
o
b
.
3
8
:
2
4
→
J
o
b
.
3
8
:
2
4
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
m
o
r
n
i
n
g
,
 
e
a
r
t
h
'
s
 
s
u
r
f
a
c
e
,
 
l
i
g
h
t
 
a
n
d
 
d
a
r
k
n
e
s
s
,
 
s
n
o
w
,
 
h
a
i
l
,
 
a
n
d
 
p
a
t
h
s
 
o
f
 
l
i
g
h
t
 
a
r
e
 
q
u
e
s
t
i
o
n
e
d
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
J
o
b
 
3
8
:
2
5
-
3
8
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
3
8
:
2
5
-
3
8
 
→
 
J
o
b
.
3
8
:
2
5
-
3
8
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
3
8
:
2
5
→
J
o
b
.
3
8
:
2
5
,
 
J
o
b
.
3
8
:
2
6
→
J
o
b
.
3
8
:
2
6
,
 
J
o
b
.
3
8
:
2
7
→
J
o
b
.
3
8
:
2
7
,
 
J
o
b
.
3
8
:
2
8
→
J
o
b
.
3
8
:
2
8
,
 
J
o
b
.
3
8
:
2
9
→
J
o
b
.
3
8
:
2
9
,
 
J
o
b
.
3
8
:
3
0
→
J
o
b
.
3
8
:
3
0
,
 
J
o
b
.
3
8
:
3
1
→
J
o
b
.
3
8
:
3
1
,
 
J
o
b
.
3
8
:
3
2
→
J
o
b
.
3
8
:
3
2
,
 
J
o
b
.
3
8
:
3
3
→
J
o
b
.
3
8
:
3
3
,
 
J
o
b
.
3
8
:
3
4
→
J
o
b
.
3
8
:
3
4
,
 
J
o
b
.
3
8
:
3
5
→
J
o
b
.
3
8
:
3
5
,
 
J
o
b
.
3
8
:
3
6
→
J
o
b
.
3
8
:
3
6
,
 
J
o
b
.
3
8
:
3
7
→
J
o
b
.
3
8
:
3
7
,
 
J
o
b
.
3
8
:
3
8
→
J
o
b
.
3
8
:
3
8
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
q
u
e
s
t
i
o
n
s
 
m
o
v
e
 
t
h
r
o
u
g
h
 
r
a
i
n
,
 
w
i
l
d
e
r
n
e
s
s
,
 
p
l
a
n
t
s
,
 
d
e
w
,
 
i
c
e
,
 
c
o
n
s
t
e
l
l
a
t
i
o
n
s
,
 
c
l
o
u
d
s
,
 
a
n
d
 
w
i
s
d
o
m
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
4
 
J
o
b
 
3
8
:
3
9
-
4
1
:
 
*
*
C
R
O
S
S
_
C
H
A
P
T
E
R
_
R
E
J
E
C
T
E
D
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
3
8
:
3
9
-
4
1
 
→
 
J
o
b
.
3
9
:
1
-
3
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
3
8
:
3
9
→
J
o
b
.
3
9
:
1
,
 
J
o
b
.
3
8
:
4
0
→
J
o
b
.
3
9
:
2
,
 
J
o
b
.
3
8
:
4
1
→
J
o
b
.
3
9
:
3
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
a
s
k
s
 
w
h
o
 
p
r
o
v
i
d
e
s
 
p
r
e
y
 
f
o
r
 
l
i
o
n
s
 
a
n
d
 
f
o
o
d
 
f
o
r
 
t
h
e
 
r
a
v
e
n
.
;
 
T
h
e
 
t
e
x
t
u
a
l
 
c
o
u
n
t
e
r
p
a
r
t
 
i
s
 
o
u
t
s
i
d
e
 
t
h
e
 
s
o
u
r
c
e
 
c
a
n
o
n
i
c
a
l
 
C
h
a
p
t
e
r
,
 
s
o
 
n
o
 
p
r
o
j
e
c
t
i
o
n
 
i
s
 
p
e
r
m
i
t
t
e
d
.


-
 
S
0
1
 
J
o
b
 
3
9
:
1
-
1
2
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
3
9
:
1
-
1
2
 
→
 
J
o
b
.
3
9
:
4
-
1
5
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
3
9
:
1
→
J
o
b
.
3
9
:
4
,
 
J
o
b
.
3
9
:
2
→
J
o
b
.
3
9
:
5
,
 
J
o
b
.
3
9
:
3
→
J
o
b
.
3
9
:
6
,
 
J
o
b
.
3
9
:
4
→
J
o
b
.
3
9
:
7
,
 
J
o
b
.
3
9
:
5
→
J
o
b
.
3
9
:
8
,
 
J
o
b
.
3
9
:
6
→
J
o
b
.
3
9
:
9
,
 
J
o
b
.
3
9
:
7
→
J
o
b
.
3
9
:
1
0
,
 
J
o
b
.
3
9
:
8
→
J
o
b
.
3
9
:
1
1
,
 
J
o
b
.
3
9
:
9
→
J
o
b
.
3
9
:
1
2
,
 
J
o
b
.
3
9
:
1
0
→
J
o
b
.
3
9
:
1
3
,
 
J
o
b
.
3
9
:
1
1
→
J
o
b
.
3
9
:
1
4
,
 
J
o
b
.
3
9
:
1
2
→
J
o
b
.
3
9
:
1
5
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
M
o
u
n
t
a
i
n
 
g
o
a
t
s
 
g
i
v
e
 
b
i
r
t
h
,
 
t
h
e
n
 
t
h
e
 
w
i
l
d
 
a
s
s
 
i
s
 
d
e
s
c
r
i
b
e
d
 
a
s
 
f
r
e
e
 
o
f
 
t
h
e
 
c
i
t
y
 
a
n
d
 
i
t
s
 
d
r
i
v
e
r
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
J
o
b
 
3
9
:
1
3
-
1
8
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
3
9
:
1
3
-
1
8
 
→
 
J
o
b
.
3
9
:
1
6
-
2
1
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
3
9
:
1
3
→
J
o
b
.
3
9
:
1
6
,
 
J
o
b
.
3
9
:
1
4
→
J
o
b
.
3
9
:
1
7
,
 
J
o
b
.
3
9
:
1
5
→
J
o
b
.
3
9
:
1
8
,
 
J
o
b
.
3
9
:
1
6
→
J
o
b
.
3
9
:
1
9
,
 
J
o
b
.
3
9
:
1
7
→
J
o
b
.
3
9
:
2
0
,
 
J
o
b
.
3
9
:
1
8
→
J
o
b
.
3
9
:
2
1
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
o
s
t
r
i
c
h
'
s
 
e
g
g
s
 
a
n
d
 
t
r
e
a
t
m
e
n
t
 
o
f
 
i
t
s
 
y
o
u
n
g
 
a
r
e
 
c
o
n
t
r
a
s
t
e
d
 
w
i
t
h
 
t
h
e
 
h
o
r
s
e
'
s
 
s
t
r
e
n
g
t
h
 
a
n
d
 
f
e
a
r
l
e
s
s
n
e
s
s
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
J
o
b
 
3
9
:
1
9
-
2
5
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
3
9
:
1
9
-
2
5
 
→
 
J
o
b
.
3
9
:
2
2
-
2
8
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
3
9
:
1
9
→
J
o
b
.
3
9
:
2
2
,
 
J
o
b
.
3
9
:
2
0
→
J
o
b
.
3
9
:
2
3
,
 
J
o
b
.
3
9
:
2
1
→
J
o
b
.
3
9
:
2
4
,
 
J
o
b
.
3
9
:
2
2
→
J
o
b
.
3
9
:
2
5
,
 
J
o
b
.
3
9
:
2
3
→
J
o
b
.
3
9
:
2
6
,
 
J
o
b
.
3
9
:
2
4
→
J
o
b
.
3
9
:
2
7
,
 
J
o
b
.
3
9
:
2
5
→
J
o
b
.
3
9
:
2
8
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
h
o
r
s
e
 
e
n
t
e
r
s
 
b
a
t
t
l
e
 
w
i
t
h
o
u
t
 
f
e
a
r
 
a
n
d
 
r
e
a
c
t
s
 
t
o
 
t
r
u
m
p
e
t
,
 
c
a
p
t
a
i
n
s
,
 
a
n
d
 
s
h
o
u
t
i
n
g
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
4
 
J
o
b
 
3
9
:
2
6
-
3
0
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
3
9
:
2
6
-
3
0
 
→
 
J
o
b
.
3
9
:
2
9
-
3
3
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
3
9
:
2
6
→
J
o
b
.
3
9
:
2
9
,
 
J
o
b
.
3
9
:
2
7
→
J
o
b
.
3
9
:
3
0
,
 
J
o
b
.
3
9
:
2
8
→
J
o
b
.
3
9
:
3
1
,
 
J
o
b
.
3
9
:
2
9
→
J
o
b
.
3
9
:
3
2
,
 
J
o
b
.
3
9
:
3
0
→
J
o
b
.
3
9
:
3
3
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
h
a
w
k
 
s
p
r
e
a
d
s
 
i
t
s
 
w
i
n
g
s
 
s
o
u
t
h
w
a
r
d
;
 
t
h
e
 
e
a
g
l
e
 
n
e
s
t
s
,
 
s
e
e
s
 
p
r
e
y
,
 
a
n
d
 
f
e
e
d
s
 
i
t
s
 
y
o
u
n
g
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
1
 
J
o
b
 
4
0
:
1
-
5
:
 
*
*
C
R
O
S
S
_
C
H
A
P
T
E
R
_
R
E
J
E
C
T
E
D
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
4
0
:
1
-
5
 
→
 
J
o
b
.
3
9
:
3
4
-
3
8
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
4
0
:
1
→
J
o
b
.
3
9
:
3
4
,
 
J
o
b
.
4
0
:
2
→
J
o
b
.
3
9
:
3
5
,
 
J
o
b
.
4
0
:
3
→
J
o
b
.
3
9
:
3
6
,
 
J
o
b
.
4
0
:
4
→
J
o
b
.
3
9
:
3
7
,
 
J
o
b
.
4
0
:
5
→
J
o
b
.
3
9
:
3
8
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
a
n
s
w
e
r
s
;
 
J
o
b
 
a
d
m
i
t
s
 
h
i
s
 
i
n
s
i
g
n
i
f
i
c
a
n
c
e
 
a
n
d
 
s
a
y
s
 
h
e
 
w
i
l
l
 
n
o
t
 
a
n
s
w
e
r
 
a
g
a
i
n
.
;
 
T
h
e
 
t
e
x
t
u
a
l
 
c
o
u
n
t
e
r
p
a
r
t
 
i
s
 
o
u
t
s
i
d
e
 
t
h
e
 
s
o
u
r
c
e
 
c
a
n
o
n
i
c
a
l
 
C
h
a
p
t
e
r
,
 
s
o
 
n
o
 
p
r
o
j
e
c
t
i
o
n
 
i
s
 
p
e
r
m
i
t
t
e
d
.


-
 
S
0
2
 
J
o
b
 
4
0
:
6
-
1
4
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
4
0
:
6
-
1
4
 
→
 
J
o
b
.
4
0
:
1
-
9
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
4
0
:
6
→
J
o
b
.
4
0
:
1
,
 
J
o
b
.
4
0
:
7
→
J
o
b
.
4
0
:
2
,
 
J
o
b
.
4
0
:
8
→
J
o
b
.
4
0
:
3
,
 
J
o
b
.
4
0
:
9
→
J
o
b
.
4
0
:
4
,
 
J
o
b
.
4
0
:
1
0
→
J
o
b
.
4
0
:
5
,
 
J
o
b
.
4
0
:
1
1
→
J
o
b
.
4
0
:
6
,
 
J
o
b
.
4
0
:
1
2
→
J
o
b
.
4
0
:
7
,
 
J
o
b
.
4
0
:
1
3
→
J
o
b
.
4
0
:
8
,
 
J
o
b
.
4
0
:
1
4
→
J
o
b
.
4
0
:
9
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
c
h
a
l
l
e
n
g
e
s
 
J
o
b
 
t
o
 
o
v
e
r
t
u
r
n
 
j
u
d
g
m
e
n
t
,
 
h
u
m
b
l
e
 
t
h
e
 
p
r
o
u
d
,
 
a
n
d
 
c
o
n
s
i
d
e
r
s
 
t
h
e
 
b
e
h
e
m
o
t
h
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
J
o
b
 
4
0
:
1
5
-
2
4
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
4
0
:
1
5
-
2
4
 
→
 
J
o
b
.
4
0
:
1
0
-
1
9
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
4
0
:
1
5
→
J
o
b
.
4
0
:
1
0
,
 
J
o
b
.
4
0
:
1
6
→
J
o
b
.
4
0
:
1
1
,
 
J
o
b
.
4
0
:
1
7
→
J
o
b
.
4
0
:
1
2
,
 
J
o
b
.
4
0
:
1
8
→
J
o
b
.
4
0
:
1
3
,
 
J
o
b
.
4
0
:
1
9
→
J
o
b
.
4
0
:
1
4
,
 
J
o
b
.
4
0
:
2
0
→
J
o
b
.
4
0
:
1
5
,
 
J
o
b
.
4
0
:
2
1
→
J
o
b
.
4
0
:
1
6
,
 
J
o
b
.
4
0
:
2
2
→
J
o
b
.
4
0
:
1
7
,
 
J
o
b
.
4
0
:
2
3
→
J
o
b
.
4
0
:
1
8
,
 
J
o
b
.
4
0
:
2
4
→
J
o
b
.
4
0
:
1
9
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
b
e
h
e
m
o
t
h
'
s
 
s
t
r
e
n
g
t
h
,
 
b
o
d
y
,
 
f
o
o
d
,
 
s
h
e
l
t
e
r
,
 
a
n
d
 
c
o
n
f
i
d
e
n
c
e
 
b
e
f
o
r
e
 
t
h
e
 
r
i
v
e
r
 
a
r
e
 
d
e
s
c
r
i
b
e
d
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
1
 
J
o
b
 
4
1
:
1
-
1
1
:
 
*
*
C
R
O
S
S
_
C
H
A
P
T
E
R
_
R
E
J
E
C
T
E
D
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
4
1
:
1
-
8
 
→
 
J
o
b
.
4
0
:
2
0
-
2
7
;
 
J
o
b
.
4
1
:
9
-
1
0
 
→
 
J
o
b
.
4
1
:
1
-
1
;
 
J
o
b
.
4
1
:
1
1
-
1
1
 
→
 
J
o
b
.
4
1
:
2
-
2
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
4
1
:
1
→
J
o
b
.
4
0
:
2
0
,
 
J
o
b
.
4
1
:
2
→
J
o
b
.
4
0
:
2
1
,
 
J
o
b
.
4
1
:
3
→
J
o
b
.
4
0
:
2
2
,
 
J
o
b
.
4
1
:
4
→
J
o
b
.
4
0
:
2
3
,
 
J
o
b
.
4
1
:
5
→
J
o
b
.
4
0
:
2
4
,
 
J
o
b
.
4
1
:
6
→
J
o
b
.
4
0
:
2
5
,
 
J
o
b
.
4
1
:
7
→
J
o
b
.
4
0
:
2
6
,
 
J
o
b
.
4
1
:
8
→
J
o
b
.
4
0
:
2
7
,
 
J
o
b
.
4
1
:
9
→
J
o
b
.
4
1
:
1
,
 
J
o
b
.
4
1
:
1
0
→
J
o
b
.
4
1
:
1
,
 
J
o
b
.
4
1
:
1
1
→
J
o
b
.
4
1
:
2
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
l
e
v
i
a
t
h
a
n
 
c
a
n
n
o
t
 
b
e
 
c
a
p
t
u
r
e
d
 
o
r
 
s
u
b
d
u
e
d
;
 
t
h
e
 
p
a
s
s
a
g
e
 
e
n
d
s
 
b
y
 
a
s
k
i
n
g
 
w
h
o
 
c
a
n
 
s
t
a
n
d
 
b
e
f
o
r
e
 
t
h
e
 
L
O
R
D
.
;
 
T
h
e
 
t
e
x
t
u
a
l
 
c
o
u
n
t
e
r
p
a
r
t
 
i
s
 
o
u
t
s
i
d
e
 
t
h
e
 
s
o
u
r
c
e
 
c
a
n
o
n
i
c
a
l
 
C
h
a
p
t
e
r
,
 
s
o
 
n
o
 
p
r
o
j
e
c
t
i
o
n
 
i
s
 
p
e
r
m
i
t
t
e
d
.


-
 
S
0
2
 
J
o
b
 
4
1
:
1
2
-
2
4
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
4
1
:
1
2
-
2
4
 
→
 
J
o
b
.
4
1
:
3
-
1
5
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
4
1
:
1
2
→
J
o
b
.
4
1
:
3
,
 
J
o
b
.
4
1
:
1
3
→
J
o
b
.
4
1
:
4
,
 
J
o
b
.
4
1
:
1
4
→
J
o
b
.
4
1
:
5
,
 
J
o
b
.
4
1
:
1
5
→
J
o
b
.
4
1
:
6
,
 
J
o
b
.
4
1
:
1
6
→
J
o
b
.
4
1
:
7
,
 
J
o
b
.
4
1
:
1
7
→
J
o
b
.
4
1
:
8
,
 
J
o
b
.
4
1
:
1
8
→
J
o
b
.
4
1
:
9
,
 
J
o
b
.
4
1
:
1
9
→
J
o
b
.
4
1
:
1
0
,
 
J
o
b
.
4
1
:
2
0
→
J
o
b
.
4
1
:
1
1
,
 
J
o
b
.
4
1
:
2
1
→
J
o
b
.
4
1
:
1
2
,
 
J
o
b
.
4
1
:
2
2
→
J
o
b
.
4
1
:
1
3
,
 
J
o
b
.
4
1
:
2
3
→
J
o
b
.
4
1
:
1
4
,
 
J
o
b
.
4
1
:
2
4
→
J
o
b
.
4
1
:
1
5
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
d
e
s
c
r
i
b
e
s
 
l
e
v
i
a
t
h
a
n
'
s
 
p
a
r
t
s
,
 
j
a
w
s
,
 
s
c
a
l
e
s
,
 
b
r
e
a
t
h
,
 
n
e
c
k
,
 
f
l
e
s
h
,
 
a
n
d
 
h
e
a
r
t
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
J
o
b
 
4
1
:
2
5
-
3
4
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
b
.
4
1
:
2
5
-
3
4
 
→
 
J
o
b
.
4
1
:
1
6
-
2
5
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
b
.
4
1
:
2
5
→
J
o
b
.
4
1
:
1
6
,
 
J
o
b
.
4
1
:
2
6
→
J
o
b
.
4
1
:
1
7
,
 
J
o
b
.
4
1
:
2
7
→
J
o
b
.
4
1
:
1
8
,
 
J
o
b
.
4
1
:
2
8
→
J
o
b
.
4
1
:
1
9
,
 
J
o
b
.
4
1
:
2
9
→
J
o
b
.
4
1
:
2
0
,
 
J
o
b
.
4
1
:
3
0
→
J
o
b
.
4
1
:
2
1
,
 
J
o
b
.
4
1
:
3
1
→
J
o
b
.
4
1
:
2
2
,
 
J
o
b
.
4
1
:
3
2
→
J
o
b
.
4
1
:
2
3
,
 
J
o
b
.
4
1
:
3
3
→
J
o
b
.
4
1
:
2
4
,
 
J
o
b
.
4
1
:
3
4
→
J
o
b
.
4
1
:
2
5
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
m
i
g
h
t
y
 
f
l
e
e
;
 
w
e
a
p
o
n
s
 
f
a
i
l
;
 
t
h
e
 
c
r
e
a
t
u
r
e
 
i
s
 
u
n
p
a
r
a
l
l
e
l
e
d
 
a
n
d
 
k
i
n
g
 
o
v
e
r
 
t
h
e
 
p
r
o
u
d
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.




#
#
#
 
E
Z
E
K
I
E
L
_
2
0
_
2
1
 
(
E
z
e
k
.
2
0
-
2
1
)




T
h
e
 
m
a
c
h
i
n
e
-
r
e
a
d
a
b
l
e
 
p
a
c
k
e
t
 
p
r
e
s
e
r
v
e
s
 
e
v
e
r
y
 
o
r
i
g
i
n
a
l
 
K
J
V
 
a
n
d
 
J
N
D
 
v
e
r
s
e
 
s
e
p
a
r
a
t
e
l
y
 
a
n
d
 
i
n
 
c
a
n
o
n
i
c
a
l
 
c
h
a
p
t
e
r
/
v
e
r
s
e
 
o
r
d
e
r
.




-
 
S
0
1
 
E
z
e
k
i
e
l
 
2
0
:
1
-
4
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
0
:
1
-
4
 
→
 
E
z
e
k
.
2
0
:
1
-
4
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
0
:
1
→
E
z
e
k
.
2
0
:
1
,
 
E
z
e
k
.
2
0
:
2
→
E
z
e
k
.
2
0
:
2
,
 
E
z
e
k
.
2
0
:
3
→
E
z
e
k
.
2
0
:
3
,
 
E
z
e
k
.
2
0
:
4
→
E
z
e
k
.
2
0
:
4
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
E
l
d
e
r
s
 
i
n
q
u
i
r
e
;
 
t
h
e
 
p
r
o
p
h
e
t
 
r
e
f
u
s
e
s
 
t
h
e
i
r
 
i
n
q
u
i
r
y
 
a
n
d
 
r
e
c
o
u
n
t
s
 
I
s
r
a
e
l
'
s
 
h
i
s
t
o
r
y
 
a
n
d
 
a
b
o
m
i
n
a
t
i
o
n
s
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
E
z
e
k
i
e
l
 
2
0
:
5
-
1
2
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
0
:
5
-
1
2
 
→
 
E
z
e
k
.
2
0
:
5
-
1
2
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
0
:
5
→
E
z
e
k
.
2
0
:
5
,
 
E
z
e
k
.
2
0
:
6
→
E
z
e
k
.
2
0
:
6
,
 
E
z
e
k
.
2
0
:
7
→
E
z
e
k
.
2
0
:
7
,
 
E
z
e
k
.
2
0
:
8
→
E
z
e
k
.
2
0
:
8
,
 
E
z
e
k
.
2
0
:
9
→
E
z
e
k
.
2
0
:
9
,
 
E
z
e
k
.
2
0
:
1
0
→
E
z
e
k
.
2
0
:
1
0
,
 
E
z
e
k
.
2
0
:
1
1
→
E
z
e
k
.
2
0
:
1
1
,
 
E
z
e
k
.
2
0
:
1
2
→
E
z
e
k
.
2
0
:
1
2
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
I
s
r
a
e
l
 
i
s
 
c
h
o
s
e
n
 
a
n
d
 
b
r
o
u
g
h
t
 
f
r
o
m
 
E
g
y
p
t
;
 
s
t
a
t
u
t
e
s
 
a
n
d
 
S
a
b
b
a
t
h
s
 
a
r
e
 
g
i
v
e
n
,
 
b
u
t
 
t
h
e
 
p
e
o
p
l
e
 
r
e
b
e
l
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
E
z
e
k
i
e
l
 
2
0
:
1
3
-
1
7
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
0
:
1
3
-
1
7
 
→
 
E
z
e
k
.
2
0
:
1
3
-
1
7
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
0
:
1
3
→
E
z
e
k
.
2
0
:
1
3
,
 
E
z
e
k
.
2
0
:
1
4
→
E
z
e
k
.
2
0
:
1
4
,
 
E
z
e
k
.
2
0
:
1
5
→
E
z
e
k
.
2
0
:
1
5
,
 
E
z
e
k
.
2
0
:
1
6
→
E
z
e
k
.
2
0
:
1
6
,
 
E
z
e
k
.
2
0
:
1
7
→
E
z
e
k
.
2
0
:
1
7
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
w
i
l
d
e
r
n
e
s
s
 
g
e
n
e
r
a
t
i
o
n
 
r
e
b
e
l
s
;
 
t
h
e
 
L
O
R
D
 
s
p
a
r
e
s
 
t
h
e
m
 
a
n
d
 
a
d
d
r
e
s
s
e
s
 
t
h
e
i
r
 
c
h
i
l
d
r
e
n
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
4
 
E
z
e
k
i
e
l
 
2
0
:
1
8
-
2
6
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
0
:
1
8
-
2
6
 
→
 
E
z
e
k
.
2
0
:
1
8
-
2
6
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
0
:
1
8
→
E
z
e
k
.
2
0
:
1
8
,
 
E
z
e
k
.
2
0
:
1
9
→
E
z
e
k
.
2
0
:
1
9
,
 
E
z
e
k
.
2
0
:
2
0
→
E
z
e
k
.
2
0
:
2
0
,
 
E
z
e
k
.
2
0
:
2
1
→
E
z
e
k
.
2
0
:
2
1
,
 
E
z
e
k
.
2
0
:
2
2
→
E
z
e
k
.
2
0
:
2
2
,
 
E
z
e
k
.
2
0
:
2
3
→
E
z
e
k
.
2
0
:
2
3
,
 
E
z
e
k
.
2
0
:
2
4
→
E
z
e
k
.
2
0
:
2
4
,
 
E
z
e
k
.
2
0
:
2
5
→
E
z
e
k
.
2
0
:
2
5
,
 
E
z
e
k
.
2
0
:
2
6
→
E
z
e
k
.
2
0
:
2
6
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
c
h
i
l
d
r
e
n
 
r
e
b
e
l
,
 
a
r
e
 
s
c
a
t
t
e
r
e
d
,
 
r
e
c
e
i
v
e
 
s
t
a
t
u
t
e
s
,
 
a
n
d
 
p
r
o
f
a
n
e
 
t
h
e
 
L
O
R
D
'
s
 
n
a
m
e
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
5
 
E
z
e
k
i
e
l
 
2
0
:
2
7
-
3
2
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
0
:
2
7
-
3
2
 
→
 
E
z
e
k
.
2
0
:
2
7
-
3
2
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
0
:
2
7
→
E
z
e
k
.
2
0
:
2
7
,
 
E
z
e
k
.
2
0
:
2
8
→
E
z
e
k
.
2
0
:
2
8
,
 
E
z
e
k
.
2
0
:
2
9
→
E
z
e
k
.
2
0
:
2
9
,
 
E
z
e
k
.
2
0
:
3
0
→
E
z
e
k
.
2
0
:
3
0
,
 
E
z
e
k
.
2
0
:
3
1
→
E
z
e
k
.
2
0
:
3
1
,
 
E
z
e
k
.
2
0
:
3
2
→
E
z
e
k
.
2
0
:
3
2
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
I
s
r
a
e
l
'
s
 
w
o
r
s
h
i
p
 
i
n
 
t
h
e
 
l
a
n
d
 
i
s
 
c
o
n
d
e
m
n
e
d
;
 
t
h
e
 
L
O
R
D
 
p
r
o
m
i
s
e
s
 
r
u
l
e
,
 
g
a
t
h
e
r
i
n
g
,
 
a
n
d
 
j
u
d
g
m
e
n
t
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
6
 
E
z
e
k
i
e
l
 
2
0
:
3
3
-
3
8
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
0
:
3
3
-
3
8
 
→
 
E
z
e
k
.
2
0
:
3
3
-
3
8
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
0
:
3
3
→
E
z
e
k
.
2
0
:
3
3
,
 
E
z
e
k
.
2
0
:
3
4
→
E
z
e
k
.
2
0
:
3
4
,
 
E
z
e
k
.
2
0
:
3
5
→
E
z
e
k
.
2
0
:
3
5
,
 
E
z
e
k
.
2
0
:
3
6
→
E
z
e
k
.
2
0
:
3
6
,
 
E
z
e
k
.
2
0
:
3
7
→
E
z
e
k
.
2
0
:
3
7
,
 
E
z
e
k
.
2
0
:
3
8
→
E
z
e
k
.
2
0
:
3
8
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
g
a
t
h
e
r
s
 
a
n
d
 
p
u
r
g
e
s
 
t
h
e
 
p
e
o
p
l
e
,
 
b
r
i
n
g
s
 
t
h
e
m
 
u
n
d
e
r
 
t
h
e
 
c
o
v
e
n
a
n
t
,
 
a
n
d
 
p
r
o
m
i
s
e
s
 
r
e
c
o
g
n
i
t
i
o
n
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
7
 
E
z
e
k
i
e
l
 
2
0
:
3
9
-
4
4
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
0
:
3
9
-
4
4
 
→
 
E
z
e
k
.
2
0
:
3
9
-
4
4
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
0
:
3
9
→
E
z
e
k
.
2
0
:
3
9
,
 
E
z
e
k
.
2
0
:
4
0
→
E
z
e
k
.
2
0
:
4
0
,
 
E
z
e
k
.
2
0
:
4
1
→
E
z
e
k
.
2
0
:
4
1
,
 
E
z
e
k
.
2
0
:
4
2
→
E
z
e
k
.
2
0
:
4
2
,
 
E
z
e
k
.
2
0
:
4
3
→
E
z
e
k
.
2
0
:
4
3
,
 
E
z
e
k
.
2
0
:
4
4
→
E
z
e
k
.
2
0
:
4
4
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
I
s
r
a
e
l
 
s
e
r
v
e
s
 
o
n
 
t
h
e
 
h
o
l
y
 
m
o
u
n
t
a
i
n
;
 
t
h
e
 
p
e
o
p
l
e
 
r
e
m
e
m
b
e
r
 
t
h
e
i
r
 
w
a
y
s
 
a
n
d
 
k
n
o
w
 
t
h
e
 
L
O
R
D
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
8
 
E
z
e
k
i
e
l
 
2
0
:
4
5
-
4
9
:
 
*
*
C
R
O
S
S
_
C
H
A
P
T
E
R
_
R
E
J
E
C
T
E
D
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
0
:
4
5
-
4
9
 
→
 
E
z
e
k
.
2
1
:
1
-
5
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
0
:
4
5
→
E
z
e
k
.
2
1
:
1
,
 
E
z
e
k
.
2
0
:
4
6
→
E
z
e
k
.
2
1
:
2
,
 
E
z
e
k
.
2
0
:
4
7
→
E
z
e
k
.
2
1
:
3
,
 
E
z
e
k
.
2
0
:
4
8
→
E
z
e
k
.
2
1
:
4
,
 
E
z
e
k
.
2
0
:
4
9
→
E
z
e
k
.
2
1
:
5
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
s
o
u
t
h
-
f
o
r
e
s
t
 
f
i
r
e
 
o
r
a
c
l
e
 
a
n
d
 
t
h
e
 
p
r
o
p
h
e
t
'
s
 
c
o
m
p
l
a
i
n
t
 
a
b
o
u
t
 
p
a
r
a
b
l
e
s
.
;
 
T
h
e
 
t
e
x
t
u
a
l
 
c
o
u
n
t
e
r
p
a
r
t
 
i
s
 
o
u
t
s
i
d
e
 
t
h
e
 
s
o
u
r
c
e
 
c
a
n
o
n
i
c
a
l
 
C
h
a
p
t
e
r
,
 
s
o
 
n
o
 
p
r
o
j
e
c
t
i
o
n
 
i
s
 
p
e
r
m
i
t
t
e
d
.


-
 
S
0
1
 
E
z
e
k
i
e
l
 
2
1
:
1
-
7
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
1
:
1
-
7
 
→
 
E
z
e
k
.
2
1
:
6
-
1
2
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
1
:
1
→
E
z
e
k
.
2
1
:
6
,
 
E
z
e
k
.
2
1
:
2
→
E
z
e
k
.
2
1
:
7
,
 
E
z
e
k
.
2
1
:
3
→
E
z
e
k
.
2
1
:
8
,
 
E
z
e
k
.
2
1
:
4
→
E
z
e
k
.
2
1
:
9
,
 
E
z
e
k
.
2
1
:
5
→
E
z
e
k
.
2
1
:
1
0
,
 
E
z
e
k
.
2
1
:
6
→
E
z
e
k
.
2
1
:
1
1
,
 
E
z
e
k
.
2
1
:
7
→
E
z
e
k
.
2
1
:
1
2
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
A
 
s
w
o
r
d
 
i
s
 
d
r
a
w
n
 
a
g
a
i
n
s
t
 
J
e
r
u
s
a
l
e
m
;
 
t
h
e
 
p
r
o
p
h
e
t
 
s
i
g
h
s
 
a
n
d
 
t
h
e
 
p
e
o
p
l
e
 
l
o
s
e
 
h
e
a
r
t
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
E
z
e
k
i
e
l
 
2
1
:
8
-
1
7
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
1
:
8
-
1
7
 
→
 
E
z
e
k
.
2
1
:
1
3
-
2
2
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
1
:
8
→
E
z
e
k
.
2
1
:
1
3
,
 
E
z
e
k
.
2
1
:
9
→
E
z
e
k
.
2
1
:
1
4
,
 
E
z
e
k
.
2
1
:
1
0
→
E
z
e
k
.
2
1
:
1
5
,
 
E
z
e
k
.
2
1
:
1
1
→
E
z
e
k
.
2
1
:
1
6
,
 
E
z
e
k
.
2
1
:
1
2
→
E
z
e
k
.
2
1
:
1
7
,
 
E
z
e
k
.
2
1
:
1
3
→
E
z
e
k
.
2
1
:
1
8
,
 
E
z
e
k
.
2
1
:
1
4
→
E
z
e
k
.
2
1
:
1
9
,
 
E
z
e
k
.
2
1
:
1
5
→
E
z
e
k
.
2
1
:
2
0
,
 
E
z
e
k
.
2
1
:
1
6
→
E
z
e
k
.
2
1
:
2
1
,
 
E
z
e
k
.
2
1
:
1
7
→
E
z
e
k
.
2
1
:
2
2
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
s
h
a
r
p
e
n
e
d
 
s
w
o
r
d
 
s
t
r
i
k
e
s
;
 
t
h
e
 
p
r
o
p
h
e
t
 
c
r
i
e
s
,
 
d
o
u
b
l
e
s
 
t
h
e
 
s
w
o
r
d
,
 
a
n
d
 
d
e
s
c
r
i
b
e
s
 
i
t
s
 
j
u
d
g
m
e
n
t
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
E
z
e
k
i
e
l
 
2
1
:
1
8
-
2
3
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
1
:
1
8
-
2
3
 
→
 
E
z
e
k
.
2
1
:
2
3
-
2
8
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
1
:
1
8
→
E
z
e
k
.
2
1
:
2
3
,
 
E
z
e
k
.
2
1
:
1
9
→
E
z
e
k
.
2
1
:
2
4
,
 
E
z
e
k
.
2
1
:
2
0
→
E
z
e
k
.
2
1
:
2
5
,
 
E
z
e
k
.
2
1
:
2
1
→
E
z
e
k
.
2
1
:
2
6
,
 
E
z
e
k
.
2
1
:
2
2
→
E
z
e
k
.
2
1
:
2
7
,
 
E
z
e
k
.
2
1
:
2
3
→
E
z
e
k
.
2
1
:
2
8
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
s
w
o
r
d
 
i
s
 
s
e
n
t
 
t
o
 
t
h
e
 
g
a
t
e
s
;
 
t
h
e
 
L
O
R
D
'
s
 
a
n
g
e
r
 
s
e
t
t
l
e
s
,
 
f
o
l
l
o
w
e
d
 
b
y
 
a
 
n
e
w
 
o
r
a
c
l
e
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
4
 
E
z
e
k
i
e
l
 
2
1
:
2
4
-
2
7
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
1
:
2
4
-
2
7
 
→
 
E
z
e
k
.
2
1
:
2
9
-
3
2
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
1
:
2
4
→
E
z
e
k
.
2
1
:
2
9
,
 
E
z
e
k
.
2
1
:
2
5
→
E
z
e
k
.
2
1
:
3
0
,
 
E
z
e
k
.
2
1
:
2
6
→
E
z
e
k
.
2
1
:
3
1
,
 
E
z
e
k
.
2
1
:
2
7
→
E
z
e
k
.
2
1
:
3
2
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
w
o
 
r
o
a
d
s
 
a
r
e
 
s
e
t
 
f
o
r
 
B
a
b
y
l
o
n
'
s
 
s
w
o
r
d
;
 
d
i
v
i
n
a
t
i
o
n
 
s
e
l
e
c
t
s
 
J
e
r
u
s
a
l
e
m
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
5
 
E
z
e
k
i
e
l
 
2
1
:
2
8
-
3
2
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
E
z
e
k
.
2
1
:
2
8
-
3
2
 
→
 
E
z
e
k
.
2
1
:
3
3
-
3
7
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
E
z
e
k
.
2
1
:
2
8
→
E
z
e
k
.
2
1
:
3
3
,
 
E
z
e
k
.
2
1
:
2
9
→
E
z
e
k
.
2
1
:
3
4
,
 
E
z
e
k
.
2
1
:
3
0
→
E
z
e
k
.
2
1
:
3
5
,
 
E
z
e
k
.
2
1
:
3
1
→
E
z
e
k
.
2
1
:
3
6
,
 
E
z
e
k
.
2
1
:
3
2
→
E
z
e
k
.
2
1
:
3
7
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
p
r
i
n
c
e
 
l
o
s
e
s
 
c
r
o
w
n
 
a
n
d
 
d
i
a
d
e
m
;
 
t
h
e
 
r
e
p
e
a
t
e
d
 
o
v
e
r
t
u
r
n
i
n
g
 
a
w
a
i
t
s
 
t
h
e
 
r
i
g
h
t
f
u
l
 
o
n
e
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.




#
#
#
 
H
O
S
E
A
_
1
1
_
1
2
 
(
H
o
s
.
1
1
-
1
2
)




T
h
e
 
m
a
c
h
i
n
e
-
r
e
a
d
a
b
l
e
 
p
a
c
k
e
t
 
p
r
e
s
e
r
v
e
s
 
e
v
e
r
y
 
o
r
i
g
i
n
a
l
 
K
J
V
 
a
n
d
 
J
N
D
 
v
e
r
s
e
 
s
e
p
a
r
a
t
e
l
y
 
a
n
d
 
i
n
 
c
a
n
o
n
i
c
a
l
 
c
h
a
p
t
e
r
/
v
e
r
s
e
 
o
r
d
e
r
.




-
 
S
0
1
 
H
o
s
e
a
 
1
1
:
1
-
4
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
H
o
s
.
1
1
:
1
-
4
 
→
 
H
o
s
.
1
1
:
1
-
4
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
H
o
s
.
1
1
:
1
→
H
o
s
.
1
1
:
1
,
 
H
o
s
.
1
1
:
2
→
H
o
s
.
1
1
:
2
,
 
H
o
s
.
1
1
:
3
→
H
o
s
.
1
1
:
3
,
 
H
o
s
.
1
1
:
4
→
H
o
s
.
1
1
:
4
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
I
s
r
a
e
l
 
i
s
 
l
o
v
e
d
 
a
s
 
a
 
c
h
i
l
d
;
 
t
h
e
 
p
e
o
p
l
e
 
r
e
j
e
c
t
 
t
h
e
 
c
a
l
l
 
a
n
d
 
w
o
r
s
h
i
p
 
B
a
a
l
s
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
H
o
s
e
a
 
1
1
:
5
-
7
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
H
o
s
.
1
1
:
5
-
7
 
→
 
H
o
s
.
1
1
:
5
-
7
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
H
o
s
.
1
1
:
5
→
H
o
s
.
1
1
:
5
,
 
H
o
s
.
1
1
:
6
→
H
o
s
.
1
1
:
6
,
 
H
o
s
.
1
1
:
7
→
H
o
s
.
1
1
:
7
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
E
p
h
r
a
i
m
 
i
s
 
t
a
u
g
h
t
 
a
n
d
 
h
e
a
l
e
d
,
 
y
e
t
 
r
e
f
u
s
e
s
 
t
o
 
r
e
t
u
r
n
;
 
A
s
s
y
r
i
a
 
a
n
d
 
t
h
e
 
s
w
o
r
d
 
f
o
l
l
o
w
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
H
o
s
e
a
 
1
1
:
8
-
9
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
H
o
s
.
1
1
:
8
-
9
 
→
 
H
o
s
.
1
1
:
8
-
9
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
H
o
s
.
1
1
:
8
→
H
o
s
.
1
1
:
8
,
 
H
o
s
.
1
1
:
9
→
H
o
s
.
1
1
:
9
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
a
s
k
s
 
h
o
w
 
t
o
 
g
i
v
e
 
u
p
 
E
p
h
r
a
i
m
,
 
t
h
e
n
 
d
e
c
l
a
r
e
s
 
c
o
m
p
a
s
s
i
o
n
 
a
n
d
 
r
e
s
t
r
a
i
n
t
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
4
 
H
o
s
e
a
 
1
1
:
1
0
-
1
1
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
H
o
s
.
1
1
:
1
0
-
1
1
 
→
 
H
o
s
.
1
1
:
1
0
-
1
1
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
H
o
s
.
1
1
:
1
0
→
H
o
s
.
1
1
:
1
0
,
 
H
o
s
.
1
1
:
1
1
→
H
o
s
.
1
1
:
1
1
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
r
o
a
r
s
;
 
t
h
e
 
c
h
i
l
d
r
e
n
 
t
r
e
m
b
l
e
 
f
r
o
m
 
t
h
e
 
w
e
s
t
 
a
n
d
 
r
e
t
u
r
n
 
f
r
o
m
 
E
g
y
p
t
 
a
n
d
 
A
s
s
y
r
i
a
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
5
 
H
o
s
e
a
 
1
1
:
1
2
:
 
*
*
C
R
O
S
S
_
C
H
A
P
T
E
R
_
R
E
J
E
C
T
E
D
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
H
o
s
.
1
1
:
1
2
-
1
2
 
→
 
H
o
s
.
1
2
:
1
-
1
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
H
o
s
.
1
1
:
1
2
→
H
o
s
.
1
2
:
1
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
E
p
h
r
a
i
m
'
s
 
l
i
e
s
 
a
n
d
 
J
u
d
a
h
'
s
 
f
a
i
t
h
f
u
l
n
e
s
s
.
;
 
T
h
e
 
t
e
x
t
u
a
l
 
c
o
u
n
t
e
r
p
a
r
t
 
i
s
 
o
u
t
s
i
d
e
 
t
h
e
 
s
o
u
r
c
e
 
c
a
n
o
n
i
c
a
l
 
C
h
a
p
t
e
r
,
 
s
o
 
n
o
 
p
r
o
j
e
c
t
i
o
n
 
i
s
 
p
e
r
m
i
t
t
e
d
.


-
 
S
0
1
 
H
o
s
e
a
 
1
2
:
1
-
2
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
H
o
s
.
1
2
:
1
-
2
 
→
 
H
o
s
.
1
2
:
2
-
3
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
H
o
s
.
1
2
:
1
→
H
o
s
.
1
2
:
2
,
 
H
o
s
.
1
2
:
2
→
H
o
s
.
1
2
:
3
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
E
p
h
r
a
i
m
 
f
e
e
d
s
 
o
n
 
t
h
e
 
e
a
s
t
 
w
i
n
d
 
w
h
i
l
e
 
J
u
d
a
h
 
a
n
d
 
J
a
c
o
b
 
a
r
e
 
j
u
d
g
e
d
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
H
o
s
e
a
 
1
2
:
3
-
6
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
H
o
s
.
1
2
:
3
-
6
 
→
 
H
o
s
.
1
2
:
4
-
7
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
H
o
s
.
1
2
:
3
→
H
o
s
.
1
2
:
4
,
 
H
o
s
.
1
2
:
4
→
H
o
s
.
1
2
:
5
,
 
H
o
s
.
1
2
:
5
→
H
o
s
.
1
2
:
6
,
 
H
o
s
.
1
2
:
6
→
H
o
s
.
1
2
:
7
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
J
a
c
o
b
 
g
r
a
s
p
s
 
h
i
s
 
b
r
o
t
h
e
r
 
a
n
d
 
w
r
e
s
t
l
e
s
 
w
i
t
h
 
t
h
e
 
a
n
g
e
l
;
 
I
s
r
a
e
l
 
i
s
 
u
r
g
e
d
 
t
o
 
r
e
t
u
r
n
 
t
o
 
G
o
d
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
H
o
s
e
a
 
1
2
:
7
-
1
0
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
H
o
s
.
1
2
:
7
-
1
0
 
→
 
H
o
s
.
1
2
:
8
-
1
1
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
H
o
s
.
1
2
:
7
→
H
o
s
.
1
2
:
8
,
 
H
o
s
.
1
2
:
8
→
H
o
s
.
1
2
:
9
,
 
H
o
s
.
1
2
:
9
→
H
o
s
.
1
2
:
1
0
,
 
H
o
s
.
1
2
:
1
0
→
H
o
s
.
1
2
:
1
1
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
E
p
h
r
a
i
m
'
s
 
d
i
s
h
o
n
e
s
t
 
b
a
l
a
n
c
e
s
 
a
n
d
 
b
o
a
s
t
 
o
f
 
w
e
a
l
t
h
 
a
r
e
 
c
o
n
t
r
a
s
t
e
d
 
w
i
t
h
 
G
o
d
'
s
 
p
r
o
m
i
s
e
d
 
d
w
e
l
l
i
n
g
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
4
 
H
o
s
e
a
 
1
2
:
1
1
-
1
4
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
H
o
s
.
1
2
:
1
1
-
1
4
 
→
 
H
o
s
.
1
2
:
1
2
-
1
5
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
H
o
s
.
1
2
:
1
1
→
H
o
s
.
1
2
:
1
2
,
 
H
o
s
.
1
2
:
1
2
→
H
o
s
.
1
2
:
1
3
,
 
H
o
s
.
1
2
:
1
3
→
H
o
s
.
1
2
:
1
4
,
 
H
o
s
.
1
2
:
1
4
→
H
o
s
.
1
2
:
1
5
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
s
p
e
a
k
s
 
b
y
 
p
r
o
p
h
e
t
s
;
 
G
i
l
e
a
d
 
a
n
d
 
G
i
l
g
a
l
 
a
r
e
 
c
o
n
d
e
m
n
e
d
;
 
J
a
c
o
b
 
a
n
d
 
I
s
r
a
e
l
'
s
 
h
i
s
t
o
r
y
 
i
s
 
r
e
c
a
l
l
e
d
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.




#
#
#
 
J
O
N
A
H
_
1
_
2
 
(
J
o
n
a
h
.
1
-
2
)




T
h
e
 
m
a
c
h
i
n
e
-
r
e
a
d
a
b
l
e
 
p
a
c
k
e
t
 
p
r
e
s
e
r
v
e
s
 
e
v
e
r
y
 
o
r
i
g
i
n
a
l
 
K
J
V
 
a
n
d
 
J
N
D
 
v
e
r
s
e
 
s
e
p
a
r
a
t
e
l
y
 
a
n
d
 
i
n
 
c
a
n
o
n
i
c
a
l
 
c
h
a
p
t
e
r
/
v
e
r
s
e
 
o
r
d
e
r
.




-
 
S
0
1
 
J
o
n
a
h
 
1
:
1
-
2
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
n
a
h
.
1
:
1
-
2
 
→
 
J
o
n
a
h
.
1
:
1
-
2
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
n
a
h
.
1
:
1
→
J
o
n
a
h
.
1
:
1
,
 
J
o
n
a
h
.
1
:
2
→
J
o
n
a
h
.
1
:
2
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
s
e
n
d
s
 
J
o
n
a
h
 
t
o
 
N
i
n
e
v
e
h
,
 
a
n
d
 
J
o
n
a
h
 
f
l
e
e
s
 
t
o
w
a
r
d
 
T
a
r
s
h
i
s
h
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
2
 
J
o
n
a
h
 
1
:
3
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
n
a
h
.
1
:
3
-
3
 
→
 
J
o
n
a
h
.
1
:
3
-
3
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
n
a
h
.
1
:
3
→
J
o
n
a
h
.
1
:
3
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
s
e
n
d
s
 
a
 
s
t
o
r
m
;
 
s
a
i
l
o
r
s
 
t
h
r
o
w
 
c
a
r
g
o
 
o
v
e
r
b
o
a
r
d
 
a
n
d
 
w
a
k
e
 
J
o
n
a
h
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
J
o
n
a
h
 
1
:
4
-
6
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
n
a
h
.
1
:
4
-
6
 
→
 
J
o
n
a
h
.
1
:
4
-
6
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
n
a
h
.
1
:
4
→
J
o
n
a
h
.
1
:
4
,
 
J
o
n
a
h
.
1
:
5
→
J
o
n
a
h
.
1
:
5
,
 
J
o
n
a
h
.
1
:
6
→
J
o
n
a
h
.
1
:
6
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
s
a
i
l
o
r
s
 
c
a
s
t
 
l
o
t
s
;
 
J
o
n
a
h
 
i
d
e
n
t
i
f
i
e
s
 
h
i
m
s
e
l
f
 
a
n
d
 
t
h
e
 
m
e
n
 
q
u
e
s
t
i
o
n
 
h
i
s
 
f
l
i
g
h
t
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
4
 
J
o
n
a
h
 
1
:
7
-
1
0
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
n
a
h
.
1
:
7
-
1
0
 
→
 
J
o
n
a
h
.
1
:
7
-
1
0
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
n
a
h
.
1
:
7
→
J
o
n
a
h
.
1
:
7
,
 
J
o
n
a
h
.
1
:
8
→
J
o
n
a
h
.
1
:
8
,
 
J
o
n
a
h
.
1
:
9
→
J
o
n
a
h
.
1
:
9
,
 
J
o
n
a
h
.
1
:
1
0
→
J
o
n
a
h
.
1
:
1
0
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
s
a
i
l
o
r
s
 
a
s
k
 
h
o
w
 
t
o
 
c
a
l
m
 
t
h
e
 
s
e
a
;
 
J
o
n
a
h
 
o
f
f
e
r
s
 
h
i
m
s
e
l
f
;
 
t
h
e
i
r
 
p
r
a
y
e
r
 
a
n
d
 
c
a
s
t
i
n
g
 
f
o
l
l
o
w
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
5
 
J
o
n
a
h
 
1
:
1
1
-
1
6
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
n
a
h
.
1
:
1
1
-
1
6
 
→
 
J
o
n
a
h
.
1
:
1
1
-
1
6
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
n
a
h
.
1
:
1
1
→
J
o
n
a
h
.
1
:
1
1
,
 
J
o
n
a
h
.
1
:
1
2
→
J
o
n
a
h
.
1
:
1
2
,
 
J
o
n
a
h
.
1
:
1
3
→
J
o
n
a
h
.
1
:
1
3
,
 
J
o
n
a
h
.
1
:
1
4
→
J
o
n
a
h
.
1
:
1
4
,
 
J
o
n
a
h
.
1
:
1
5
→
J
o
n
a
h
.
1
:
1
5
,
 
J
o
n
a
h
.
1
:
1
6
→
J
o
n
a
h
.
1
:
1
6
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
s
a
i
l
o
r
s
 
f
e
a
r
 
t
h
e
 
L
O
R
D
,
 
s
a
c
r
i
f
i
c
e
,
 
a
n
d
 
m
a
k
e
 
v
o
w
s
 
a
f
t
e
r
 
t
h
e
 
s
e
a
 
c
a
l
m
s
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
6
 
J
o
n
a
h
 
1
:
1
7
:
 
*
*
C
R
O
S
S
_
C
H
A
P
T
E
R
_
R
E
J
E
C
T
E
D
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
n
a
h
.
1
:
1
7
-
1
7
 
→
 
J
o
n
a
h
.
2
:
1
-
1
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
n
a
h
.
1
:
1
7
→
J
o
n
a
h
.
2
:
1
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
p
r
e
p
a
r
e
s
 
a
 
f
i
s
h
 
a
n
d
 
J
o
n
a
h
 
r
e
m
a
i
n
s
 
i
n
s
i
d
e
 
f
o
r
 
t
h
r
e
e
 
d
a
y
s
 
a
n
d
 
n
i
g
h
t
s
.
;
 
T
h
e
 
t
e
x
t
u
a
l
 
c
o
u
n
t
e
r
p
a
r
t
 
i
s
 
o
u
t
s
i
d
e
 
t
h
e
 
s
o
u
r
c
e
 
c
a
n
o
n
i
c
a
l
 
C
h
a
p
t
e
r
,
 
s
o
 
n
o
 
p
r
o
j
e
c
t
i
o
n
 
i
s
 
p
e
r
m
i
t
t
e
d
.


-
 
S
0
1
 
J
o
n
a
h
 
2
:
1
-
2
:
 
*
*
U
N
R
E
S
O
L
V
E
D
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
n
a
h
.
2
:
1
-
1
 
→
 
J
o
n
a
h
.
2
:
2
-
2
;
 
J
o
n
a
h
.
2
:
2
-
2
 
→
 
J
o
n
a
h
.
2
:
3
-
3
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
n
a
h
.
2
:
1
→
J
o
n
a
h
.
2
:
2
,
 
J
o
n
a
h
.
2
:
2
→
J
o
n
a
h
.
2
:
3
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
J
N
D
 
2
:
2
 
c
o
r
r
e
s
p
o
n
d
s
 
t
o
 
K
J
V
 
2
:
1
 
a
n
d
 
J
N
D
 
2
:
3
 
i
n
t
r
o
d
u
c
e
s
 
s
p
e
e
c
h
.
 
T
h
e
 
p
r
a
y
e
r
 
c
l
a
u
s
e
s
 
i
n
 
K
J
V
 
2
:
2
 
(
'
I
 
c
r
i
e
d
 
.
.
.
 
o
u
t
 
o
f
 
t
h
e
 
b
e
l
l
y
 
o
f
 
h
e
l
l
'
)
 
a
r
e
 
n
o
t
 
r
e
p
r
e
s
e
n
t
e
d
 
i
n
 
t
h
o
s
e
 
J
N
D
 
v
e
r
s
e
s
;
 
J
N
D
 
2
:
4
 
b
e
g
i
n
s
 
t
h
e
 
n
e
x
t
 
K
J
V
 
v
e
r
s
e
'
s
 
d
e
e
p
/
w
a
v
e
s
 
c
l
a
u
s
e
s
.
 
N
o
 
c
o
m
p
l
e
t
e
 
S
t
e
p
 
m
a
p
p
i
n
g
 
i
s
 
e
v
i
d
e
n
c
e
d
.
;
 
J
N
D
 
2
:
2
 
c
o
r
r
e
s
p
o
n
d
s
 
t
o
 
K
J
V
 
2
:
1
 
a
n
d
 
J
N
D
 
2
:
3
 
i
n
t
r
o
d
u
c
e
s
 
s
p
e
e
c
h
.
 
T
h
e
 
p
r
a
y
e
r
 
c
l
a
u
s
e
s
 
i
n
 
K
J
V
 
2
:
2
 
(
'
I
 
c
r
i
e
d
 
.
.
.
 
o
u
t
 
o
f
 
t
h
e
 
b
e
l
l
y
 
o
f
 
h
e
l
l
'
)
 
a
r
e
 
n
o
t
 
r
e
p
r
e
s
e
n
t
e
d
 
i
n
 
t
h
o
s
e
 
J
N
D
 
v
e
r
s
e
s
;
 
J
N
D
 
2
:
4
 
b
e
g
i
n
s
 
t
h
e
 
n
e
x
t
 
K
J
V
 
v
e
r
s
e
'
s
 
d
e
e
p
/
w
a
v
e
s
 
c
l
a
u
s
e
s
.
 
N
o
 
c
o
m
p
l
e
t
e
 
S
t
e
p
 
m
a
p
p
i
n
g
 
i
s
 
e
v
i
d
e
n
c
e
d
.


-
 
S
0
2
 
J
o
n
a
h
 
2
:
3
-
6
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
n
a
h
.
2
:
3
-
6
 
→
 
J
o
n
a
h
.
2
:
4
-
7
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
n
a
h
.
2
:
3
→
J
o
n
a
h
.
2
:
4
,
 
J
o
n
a
h
.
2
:
4
→
J
o
n
a
h
.
2
:
5
,
 
J
o
n
a
h
.
2
:
5
→
J
o
n
a
h
.
2
:
6
,
 
J
o
n
a
h
.
2
:
6
→
J
o
n
a
h
.
2
:
7
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
J
o
n
a
h
 
i
s
 
c
a
s
t
 
i
n
t
o
 
t
h
e
 
d
e
e
p
;
 
w
a
t
e
r
s
,
 
w
e
e
d
s
,
 
t
h
e
 
p
i
t
,
 
a
n
d
 
r
e
s
c
u
e
 
a
r
e
 
r
e
c
a
l
l
e
d
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
3
 
J
o
n
a
h
 
2
:
7
-
9
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
n
a
h
.
2
:
7
-
9
 
→
 
J
o
n
a
h
.
2
:
8
-
1
0
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
n
a
h
.
2
:
7
→
J
o
n
a
h
.
2
:
8
,
 
J
o
n
a
h
.
2
:
8
→
J
o
n
a
h
.
2
:
9
,
 
J
o
n
a
h
.
2
:
9
→
J
o
n
a
h
.
2
:
1
0
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
J
o
n
a
h
 
r
e
m
e
m
b
e
r
s
 
t
h
e
 
L
O
R
D
,
 
r
e
j
e
c
t
s
 
l
y
i
n
g
 
v
a
n
i
t
i
e
s
,
 
a
n
d
 
v
o
w
s
 
t
h
a
n
k
s
g
i
v
i
n
g
 
a
n
d
 
s
a
c
r
i
f
i
c
e
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.


-
 
S
0
4
 
J
o
n
a
h
 
2
:
1
0
:
 
*
*
E
X
P
L
I
C
I
T
_
O
N
E
_
T
O
_
O
N
E
*
*
;
 
d
i
s
c
o
v
e
r
e
d
 
c
o
r
r
e
s
p
o
n
d
e
n
c
e
 
J
o
n
a
h
.
2
:
1
0
-
1
0
 
→
 
J
o
n
a
h
.
2
:
1
1
-
1
1
;
 
v
e
r
s
e
-
b
o
u
n
d
a
r
y
 
E
n
g
l
i
s
h
 
p
a
r
a
l
l
e
l
:
 
J
o
n
a
h
.
2
:
1
0
→
J
o
n
a
h
.
2
:
1
1
;
 
t
e
x
t
u
a
l
 
n
o
t
e
:
 
T
h
e
 
L
O
R
D
 
c
o
m
m
a
n
d
s
 
t
h
e
 
f
i
s
h
,
 
w
h
i
c
h
 
v
o
m
i
t
s
 
J
o
n
a
h
 
o
n
t
o
 
d
r
y
 
l
a
n
d
.
;
 
P
r
o
p
o
s
e
d
 
m
a
p
p
i
n
g
 
r
e
q
u
i
r
e
s
 
h
u
m
a
n
 
r
e
v
i
e
w
;
 
i
t
 
i
s
 
n
o
t
 
a
n
 
a
p
p
r
o
v
a
l
 
o
r
 
a
c
t
i
v
e
 
p
r
o
j
e
c
t
i
o
n
.

### Additional reviewed cases

- 2 Corinthians 13:11-14 → JND 13:11-13 remains an inactive EXPLICIT_MANY_TO_ONE candidate: KJV 13:13-14 correspond to the single JND 13:13.
- Psalm 13:5-6 is UNRESOLVED: JND 13:5 covers KJV 13:5's trust/salvation clauses, but the KJV Step's singing/bountiful-dealing clause in 13:6 has no JND counterpart.
- Jonah 2 S01 is UNRESOLVED because the complete KJV Step is not represented by the opening JND verses.

## Exceptional-Chapter review packets

The JSON packet file contains complete original KJV and JND chapter text, all Step ranges, per-verse glosses where an actual same-Chapter target exists, candidate mappings, evidence, and ambiguity notes. Glosses are review aids only.

### Leviticus Lev.6

- Chapter classification: `POSSIBLE_SPLIT_OR_MERGE`
- Confidence: `LOW_REQUIRES_HUMAN_REVIEW`
- Fingerprint ranges:
  - S01: Leviticus 6:1-7
  - S02: Leviticus 6:8-13
  - S03: Leviticus 6:14-18
  - S04: Leviticus 6:19-23
  - S05: Leviticus 6:24-30
- Literal English gloss (non-authoritative):
  - No same-Chapter JND Verse exists inside the affected Step range.
- Ambiguities:
  - Full KJV/JND Verse-set equality: no.
  - KJV-only coordinate Lev.6.24.
  - KJV-only coordinate Lev.6.25.
  - KJV-only coordinate Lev.6.26.
  - KJV-only coordinate Lev.6.27.
  - KJV-only coordinate Lev.6.28.
  - KJV-only coordinate Lev.6.29.
  - KJV-only coordinate Lev.6.30.
  - S01 Leviticus 6:1-7: The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
  - S02 Leviticus 6:8-13: Proposed mapping requires human review; it is not an approval or active projection.
  - S03 Leviticus 6:14-18: Proposed mapping requires human review; it is not an approval or active projection.
  - S04 Leviticus 6:19-23: Proposed mapping requires human review; it is not an approval or active projection.
  - S05 Leviticus 6:24-30: Proposed mapping requires human review; it is not an approval or active projection.
  - Adjacent boundary Lev.5-6 remains review-only; cross-Chapter mapping is forbidden.

### Numbers Num.12

- Chapter classification: `POSSIBLE_SPLIT_OR_MERGE`
- Confidence: `LOW_REQUIRES_HUMAN_REVIEW`
- Fingerprint ranges:
  - S01: Numbers 12:1-3
  - S02: Numbers 12:4-9
  - S03: Numbers 12:10-16
- Literal English gloss (non-authoritative):
  - JND Num.12:10: “And the cloud withdrew from above the tent; and behold, Mary was leprous like the snow; and Aaron turned toward Mary, and behold, she was leprous.”
  - JND Num.12:11: “And Aaron said to Moses: Ah, my lord! I pray thee, do not lay upon us this sin by which we have acted foolishly and by which we have sinned.”
  - JND Num.12:12: “I pray thee, let her not be like a dead [child], whose flesh is half consumed when he comes out of his mother's womb.”
  - JND Num.12:13: “And Moses cried to the LORD, saying: O God! I pray thee, heal her, I pray thee.”
  - JND Num.12:14: “And the LORD said to Moses: If her father had spat in her face, would she not be in shame for seven days? Let her be shut out seven days, outside the camp, and afterwards let her be gathered in.”
  - JND Num.12:15: “And Mary remained shut out outside the camp seven days; and the people did not set out until Mary had been gathered in.”
- Ambiguities:
  - Full KJV/JND Verse-set equality: no.
  - KJV-only coordinate Num.12.16.
  - S01 Numbers 12:1-3: Proposed mapping requires human review; it is not an approval or active projection.
  - S02 Numbers 12:4-9: Proposed mapping requires human review; it is not an approval or active projection.
  - S03 Numbers 12:10-16: The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
  - Adjacent boundary Num.12-13 remains review-only; cross-Chapter mapping is forbidden.

### 1 Samuel 1Sam.23

- Chapter classification: `POSSIBLE_SPLIT_OR_MERGE`
- Confidence: `LOW_REQUIRES_HUMAN_REVIEW`
- Fingerprint ranges:
  - S01: 1 Samuel 23:1-6
  - S02: 1 Samuel 23:7-14
  - S03: 1 Samuel 23:15-18
  - S04: 1 Samuel 23:19-29
- Literal English gloss (non-authoritative):
  - JND 1Sam.23:19: “And the Ziphites went up to Saul at Gibeah, saying: Is not David hiding among us in the strongholds, in the wood, on the hill of Hachilah, which is south of Jeshimon?”
  - JND 1Sam.23:20: “And now, O king, since all the desire of thy soul is to come down, come down; and it will be ours to deliver him into the king's hand.”
  - JND 1Sam.23:21: “And Saul said: Blessed be ye of the LORD, because ye have had pity on me!”
  - JND 1Sam.23:22: “Go, I pray you, make yet more certain; and learn and see the place where his foot is, and who has seen him there, for it has been told me that he is very crafty.”
  - JND 1Sam.23:23: “And see and learn all the hiding places where he hides, and return to me with something certain, and I will go with you; and it will come to pass, if he is in the land, that I will search for him carefully among all the thousands of Judah.”
  - JND 1Sam.23:24: “And they arose and went to Ziph before Saul; but David and his men were in the wilderness of Maon, in the plain, south of Jeshimon.”
  - JND 1Sam.23:25: “And Saul and his men went to seek him; and it was reported to David, and he went down to the rock and dwelt in the wilderness of Maon. And Saul heard of it, and pursued David in the wilderness of Maon.”
  - JND 1Sam.23:26: “And Saul went on this side of the mountain, and David and his men on the other side of the mountain; and David fled in haste to escape Saul, while Saul and his men sought to surround David and his men, to take them.”
  - JND 1Sam.23:27: “And a messenger came to Saul, saying: Hasten and come, for the Philistines have fallen upon the land.”
  - JND 1Sam.23:28: “And Saul ceased pursuing David, and went to meet the Philistines. Therefore that place was called Sela-hammahlekoth.”
- Ambiguities:
  - Full KJV/JND Verse-set equality: no.
  - KJV-only coordinate 1Sam.23.29.
  - S01 1 Samuel 23:1-6: Proposed mapping requires human review; it is not an approval or active projection.
  - S02 1 Samuel 23:7-14: Proposed mapping requires human review; it is not an approval or active projection.
  - S03 1 Samuel 23:15-18: Proposed mapping requires human review; it is not an approval or active projection.
  - S04 1 Samuel 23:19-29: The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
  - Adjacent boundary 1Sam.23-24 remains review-only; cross-Chapter mapping is forbidden.

### Job Job.38

- Chapter classification: `CROSS_CHAPTER_REVIEW_REQUIRED`
- Confidence: `LOW_REQUIRES_HUMAN_REVIEW`
- Fingerprint ranges:
  - S01: Job 38:1-11
  - S02: Job 38:12-24
  - S03: Job 38:25-38
  - S04: Job 38:39-41
- Literal English gloss (non-authoritative):
  - No same-Chapter JND Verse exists inside the affected Step range.
- Ambiguities:
  - Full KJV/JND Verse-set equality: no.
  - KJV-only coordinate Job.38.39.
  - KJV-only coordinate Job.38.40.
  - KJV-only coordinate Job.38.41.
  - S01 Job 38:1-11: Proposed mapping requires human review; it is not an approval or active projection.
  - S02 Job 38:12-24: Proposed mapping requires human review; it is not an approval or active projection.
  - S03 Job 38:25-38: Proposed mapping requires human review; it is not an approval or active projection.
  - S04 Job 38:39-41: The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
  - Adjacent boundary Job.38-39 remains review-only; cross-Chapter mapping is forbidden.

### Job Job.41

- Chapter classification: `CROSS_CHAPTER_REVIEW_REQUIRED`
- Confidence: `LOW_REQUIRES_HUMAN_REVIEW`
- Fingerprint ranges:
  - S01: Job 41:1-11
  - S02: Job 41:12-24
  - S03: Job 41:25-34
- Literal English gloss (non-authoritative):
  - JND Job.41:25: “He looks upon everything that is high; he is king over all the proud beasts.”
- Ambiguities:
  - Full KJV/JND Verse-set equality: no.
  - KJV-only coordinate Job.41.26.
  - KJV-only coordinate Job.41.27.
  - KJV-only coordinate Job.41.28.
  - KJV-only coordinate Job.41.29.
  - KJV-only coordinate Job.41.30.
  - KJV-only coordinate Job.41.31.
  - KJV-only coordinate Job.41.32.
  - KJV-only coordinate Job.41.33.
  - KJV-only coordinate Job.41.34.
  - S01 Job 41:1-11: The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
  - S02 Job 41:12-24: Proposed mapping requires human review; it is not an approval or active projection.
  - S03 Job 41:25-34: Proposed mapping requires human review; it is not an approval or active projection.
  - Adjacent boundary Job.40-41 remains review-only; cross-Chapter mapping is forbidden.

### Psalms Ps.13

- Chapter classification: `KJV_HAS_EXTRA_COORDINATES`
- Confidence: `LOW_REQUIRES_HUMAN_REVIEW`
- Fingerprint ranges:
  - S01: Psalms 13:1-2
  - S02: Psalms 13:3-4
  - S03: Psalms 13:5-6
- Literal English gloss (non-authoritative):
  - JND Ps.13:5: “But as for me, I have trusted in thy goodness; my heart has rejoiced in thy salvation.”
- Ambiguities:
  - Full KJV/JND Verse-set equality: no.
  - KJV-only coordinate Ps.13.6.
  - S01 Psalms 13:1-2: Proposed mapping requires human review; it is not an approval or active projection.
  - S02 Psalms 13:3-4: Proposed mapping requires human review; it is not an approval or active projection.
  - S03 Psalms 13:5-6: JND 13:5 corresponds to the trust and salvation clauses of KJV 13:5. KJV 13:6 adds singing to the LORD because he has dealt bountifully; JND 13:5 contains no such clause. The complete KJV Step therefore cannot be mapped wholly to JND 13:5.

### Ezekiel Ezek.20

- Chapter classification: `POSSIBLE_SPLIT_OR_MERGE`
- Confidence: `LOW_REQUIRES_HUMAN_REVIEW`
- Fingerprint ranges:
  - S01: Ezekiel 20:1-4
  - S02: Ezekiel 20:5-12
  - S03: Ezekiel 20:13-17
  - S04: Ezekiel 20:18-26
  - S05: Ezekiel 20:27-32
  - S06: Ezekiel 20:33-38
  - S07: Ezekiel 20:39-44
  - S08: Ezekiel 20:45-49
- Literal English gloss (non-authoritative):
  - No same-Chapter JND Verse exists inside the affected Step range.
- Ambiguities:
  - Full KJV/JND Verse-set equality: no.
  - KJV-only coordinate Ezek.20.45.
  - KJV-only coordinate Ezek.20.46.
  - KJV-only coordinate Ezek.20.47.
  - KJV-only coordinate Ezek.20.48.
  - KJV-only coordinate Ezek.20.49.
  - S01 Ezekiel 20:1-4: Proposed mapping requires human review; it is not an approval or active projection.
  - S02 Ezekiel 20:5-12: Proposed mapping requires human review; it is not an approval or active projection.
  - S03 Ezekiel 20:13-17: Proposed mapping requires human review; it is not an approval or active projection.
  - S04 Ezekiel 20:18-26: Proposed mapping requires human review; it is not an approval or active projection.
  - S05 Ezekiel 20:27-32: Proposed mapping requires human review; it is not an approval or active projection.
  - S06 Ezekiel 20:33-38: Proposed mapping requires human review; it is not an approval or active projection.
  - S07 Ezekiel 20:39-44: Proposed mapping requires human review; it is not an approval or active projection.
  - S08 Ezekiel 20:45-49: The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
  - Adjacent boundary Ezek.20-21 remains review-only; cross-Chapter mapping is forbidden.

### Hosea Hos.11

- Chapter classification: `POSSIBLE_SPLIT_OR_MERGE`
- Confidence: `LOW_REQUIRES_HUMAN_REVIEW`
- Fingerprint ranges:
  - S01: Hosea 11:1-4
  - S02: Hosea 11:5-7
  - S03: Hosea 11:8-9
  - S04: Hosea 11:10-11
  - S05: Hosea 11:12
- Literal English gloss (non-authoritative):
  - No same-Chapter JND Verse exists inside the affected Step range.
- Ambiguities:
  - Full KJV/JND Verse-set equality: no.
  - KJV-only coordinate Hos.11.12.
  - S01 Hosea 11:1-4: Proposed mapping requires human review; it is not an approval or active projection.
  - S02 Hosea 11:5-7: Proposed mapping requires human review; it is not an approval or active projection.
  - S03 Hosea 11:8-9: Proposed mapping requires human review; it is not an approval or active projection.
  - S04 Hosea 11:10-11: Proposed mapping requires human review; it is not an approval or active projection.
  - S05 Hosea 11:12: The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
  - Adjacent boundary Hos.11-12 remains review-only; cross-Chapter mapping is forbidden.

### Jonah Jonah.1

- Chapter classification: `POSSIBLE_SPLIT_OR_MERGE`
- Confidence: `LOW_REQUIRES_HUMAN_REVIEW`
- Fingerprint ranges:
  - S01: Jonah 1:1-2
  - S02: Jonah 1:3
  - S03: Jonah 1:4-6
  - S04: Jonah 1:7-10
  - S05: Jonah 1:11-16
  - S06: Jonah 1:17
- Literal English gloss (non-authoritative):
  - No same-Chapter JND Verse exists inside the affected Step range.
- Ambiguities:
  - Full KJV/JND Verse-set equality: no.
  - KJV-only coordinate Jonah.1.17.
  - S01 Jonah 1:1-2: Proposed mapping requires human review; it is not an approval or active projection.
  - S02 Jonah 1:3: Proposed mapping requires human review; it is not an approval or active projection.
  - S03 Jonah 1:4-6: Proposed mapping requires human review; it is not an approval or active projection.
  - S04 Jonah 1:7-10: Proposed mapping requires human review; it is not an approval or active projection.
  - S05 Jonah 1:11-16: Proposed mapping requires human review; it is not an approval or active projection.
  - S06 Jonah 1:17: The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
  - Adjacent boundary Jonah.1-2 remains review-only; cross-Chapter mapping is forbidden.

### 2 Corinthians 2Cor.13

- Chapter classification: `KJV_HAS_EXTRA_COORDINATES`
- Confidence: `LOW_REQUIRES_HUMAN_REVIEW`
- Fingerprint ranges:
  - S01: 2 Corinthians 13:1-4
  - S02: 2 Corinthians 13:5-6
  - S03: 2 Corinthians 13:7-10
  - S04: 2 Corinthians 13:11-14
- Literal English gloss (non-authoritative):
  - JND 2Cor.13:11: “For the rest, brethren, rejoice; be perfected; be comforted; be of one mind; live in peace: and the God of love and peace shall be with you.”
  - JND 2Cor.13:12: “Greet one another with a holy kiss.”
  - JND 2Cor.13:13: “All the saints greet you. The grace of the Lord Jesus Christ, and the love of God, and the communion of the Holy Spirit, be with you all.”
- Ambiguities:
  - Full KJV/JND Verse-set equality: no.
  - KJV-only coordinate 2Cor.13.14.
  - S01 2 Corinthians 13:1-4: Proposed mapping requires human review; it is not an approval or active projection.
  - S02 2 Corinthians 13:5-6: Proposed mapping requires human review; it is not an approval or active projection.
  - S03 2 Corinthians 13:7-10: Proposed mapping requires human review; it is not an approval or active projection.
  - S04 2 Corinthians 13:11-14: Proposed mapping requires human review; it is not an approval or active projection.

## Final exceptional structural reviews

All translations below are **NON_AUTHORITATIVE_REVIEW_AID**. They preserve JND Verse boundaries and are not a new English Bible version.

### Lev.6 — LEVITICUS_5_6

Confidence: **MEDIUM**. Original KJV and JND Verse records are preserved separately in the JSON report.

#### Affected native KJV Steps

- S01 `Leviticus 6:1-7` — **CROSS_CHAPTER_NOT_PROJECTABLE**; The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
- S02 `Leviticus 6:8-13` — **READY_EXPLICIT_ONE_TO_ONE**; target: 8-13 -> 1-6; Proposed mapping requires human review; it is not an approval or active projection.
- S03 `Leviticus 6:14-18` — **READY_EXPLICIT_ONE_TO_ONE**; target: 14-18 -> 7-11; Proposed mapping requires human review; it is not an approval or active projection.
- S04 `Leviticus 6:19-23` — **READY_EXPLICIT_ONE_TO_ONE**; target: 19-23 -> 12-16; Proposed mapping requires human review; it is not an approval or active projection.
- S05 `Leviticus 6:24-30` — **READY_EXPLICIT_ONE_TO_ONE**; target: 24-30 -> 17-23; Proposed mapping requires human review; it is not an approval or active projection.

#### Verse correspondence

- KJV Lev.6:1 -> Lev.5:20, Lev.5:21, Lev.5:22, Lev.5:23, Lev.5:24, Lev.5:25, Lev.5:26; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Lev.6:2 -> Lev.5:20, Lev.5:21, Lev.5:22, Lev.5:23, Lev.5:24, Lev.5:25, Lev.5:26; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Lev.6:3 -> Lev.5:20, Lev.5:21, Lev.5:22, Lev.5:23, Lev.5:24, Lev.5:25, Lev.5:26; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Lev.6:4 -> Lev.5:20, Lev.5:21, Lev.5:22, Lev.5:23, Lev.5:24, Lev.5:25, Lev.5:26; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Lev.6:5 -> Lev.5:20, Lev.5:21, Lev.5:22, Lev.5:23, Lev.5:24, Lev.5:25, Lev.5:26; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Lev.6:6 -> Lev.5:20, Lev.5:21, Lev.5:22, Lev.5:23, Lev.5:24, Lev.5:25, Lev.5:26; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Lev.6:7 -> Lev.5:20, Lev.5:21, Lev.5:22, Lev.5:23, Lev.5:24, Lev.5:25, Lev.5:26; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Lev.6:8 -> Lev.6:1, Lev.6:2, Lev.6:3, Lev.6:4, Lev.6:5, Lev.6:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:9 -> Lev.6:1, Lev.6:2, Lev.6:3, Lev.6:4, Lev.6:5, Lev.6:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:10 -> Lev.6:1, Lev.6:2, Lev.6:3, Lev.6:4, Lev.6:5, Lev.6:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:11 -> Lev.6:1, Lev.6:2, Lev.6:3, Lev.6:4, Lev.6:5, Lev.6:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:12 -> Lev.6:1, Lev.6:2, Lev.6:3, Lev.6:4, Lev.6:5, Lev.6:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:13 -> Lev.6:1, Lev.6:2, Lev.6:3, Lev.6:4, Lev.6:5, Lev.6:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:14 -> Lev.6:7, Lev.6:8, Lev.6:9, Lev.6:10, Lev.6:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:15 -> Lev.6:7, Lev.6:8, Lev.6:9, Lev.6:10, Lev.6:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:16 -> Lev.6:7, Lev.6:8, Lev.6:9, Lev.6:10, Lev.6:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:17 -> Lev.6:7, Lev.6:8, Lev.6:9, Lev.6:10, Lev.6:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:18 -> Lev.6:7, Lev.6:8, Lev.6:9, Lev.6:10, Lev.6:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:19 -> Lev.6:12, Lev.6:13, Lev.6:14, Lev.6:15, Lev.6:16; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:20 -> Lev.6:12, Lev.6:13, Lev.6:14, Lev.6:15, Lev.6:16; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:21 -> Lev.6:12, Lev.6:13, Lev.6:14, Lev.6:15, Lev.6:16; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:22 -> Lev.6:12, Lev.6:13, Lev.6:14, Lev.6:15, Lev.6:16; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:23 -> Lev.6:12, Lev.6:13, Lev.6:14, Lev.6:15, Lev.6:16; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:24 -> Lev.6:17, Lev.6:18, Lev.6:19, Lev.6:20, Lev.6:21, Lev.6:22, Lev.6:23; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:25 -> Lev.6:17, Lev.6:18, Lev.6:19, Lev.6:20, Lev.6:21, Lev.6:22, Lev.6:23; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:26 -> Lev.6:17, Lev.6:18, Lev.6:19, Lev.6:20, Lev.6:21, Lev.6:22, Lev.6:23; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:27 -> Lev.6:17, Lev.6:18, Lev.6:19, Lev.6:20, Lev.6:21, Lev.6:22, Lev.6:23; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:28 -> Lev.6:17, Lev.6:18, Lev.6:19, Lev.6:20, Lev.6:21, Lev.6:22, Lev.6:23; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:29 -> Lev.6:17, Lev.6:18, Lev.6:19, Lev.6:20, Lev.6:21, Lev.6:22, Lev.6:23; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Lev.6:30 -> Lev.6:17, Lev.6:18, Lev.6:19, Lev.6:20, Lev.6:21, Lev.6:22, Lev.6:23; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.

#### Verse-separated French and literal English review

- JND Lev.5:1
  - Original French: Et si quelqu’un a péché en ce que, étant témoin et ayant entendu la voix d’adjuration, ayant vu ou su, il ne déclare pas [la chose], alors il portera son iniquité ;
  - Literal English review: And if a soul sin, and hear the voice of swearing, and is a witness, whether he hath seen or known of it; if he do not utter it, then he shall bear his iniquity.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:2
  - Original French: — ou si quelqu’un a touché une chose impure quelconque, soit le corps mort d’une bête sauvage impure, ou le corps mort d’une bête domestique impure, ou le corps mort d’un reptile impur et que cela lui soit resté caché, alors il est impur et coupable ;
  - Literal English review: Or if a soul touch any unclean thing, whether it be a carcase of an unclean beast, or a carcase of unclean cattle, or the carcase of unclean creeping things, and if it be hidden from him; he also shall be unclean, and guilty.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:3
  - Original French: — ou s’il a touché l’impureté de l’homme, quelle que soit son impureté par laquelle il se rend impur, et que cela lui soit resté caché, quand il le sait, alors il est coupable ;
  - Literal English review: Or if he touch the uncleanness of man, whatsoever uncleanness it be that a man shall be defiled withal, and it be hid from him; when he knoweth of it, then he shall be guilty.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:4
  - Original French: — ou si quelqu’un, parlant légèrement de ses lèvres, a juré de faire du mal ou du bien, selon tout ce que l’homme profère légèrement en jurant, et que cela lui soit resté caché, quand il le sait, alors il est coupable en l’un de ces points-là.
  - Literal English review: Or if a soul swear, pronouncing with his lips to do evil, or to do good, whatsoever it be that a man shall pronounce with an oath, and it be hid from him; when he knoweth of it, then he shall be guilty in one of these.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:5
  - Original French: Et il arrivera, s’il est coupable en l’un de ces points-là, qu’il confessera ce en quoi il aura péché ;
  - Literal English review: And it shall be, when he shall be guilty in one of these things, that he shall confess that he hath sinned in that thing:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:6
  - Original French: et il amènera à l’Éternel son sacrifice pour le délit*, pour son péché qu’il a commis, une femelle du menu bétail, soit brebis, soit chèvre, en sacrifice pour le péché ; et le sacrificateur fera propitiation pour lui [pour le purifier] de son péché.
  - Literal English review: And he shall bring his trespass offering unto the LORD for his sin which he hath sinned, a female from the flock, a lamb or a kid of the goats, for a sin offering; and the priest shall make an atonement for him concerning his sin.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:7
  - Original French: Et si ses moyens ne peuvent atteindre à un agneau*, il apportera à l’Éternel, pour son délit qu’il a commis, deux tourterelles ou deux jeunes pigeons, l’un pour le sacrifice pour le péché, et l’autre pour l’holocauste.
  - Literal English review: And if he be not able to bring a lamb, then he shall bring for his trespass, which he hath committed, two turtledoves, or two young pigeons, unto the LORD; one for a sin offering, and the other for a burnt offering.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:8
  - Original French: Et il les apportera au sacrificateur, et le sacrificateur* présentera celui qui est pour le sacrifice pour le péché, premièrement, et lui détachera la tête avec l’ongle près du cou, mais il ne le divisera pas ;
  - Literal English review: And he shall bring them unto the priest, who shall offer that which is for the sin offering first, and wring off his head from his neck, but shall not divide it asunder:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:9
  - Original French: et il fera aspersion du sang du sacrifice pour le péché sur la paroi de l’autel, et le reste du sang, il l’épreindra au pied de l’autel : c’est un sacrifice pour le péché.
  - Literal English review: And he shall sprinkle of the blood of the sin offering upon the side of the altar; and the rest of the blood shall be wrung out at the bottom of the altar: it is a sin offering.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:10
  - Original French: Et du second, il en fera un holocauste selon l’ordonnance. Et le sacrificateur fera propitiation pour lui [pour le purifier] de son péché qu’il a commis, et il lui sera pardonné.
  - Literal English review: And he shall offer the second for a burnt offering, according to the manner: and the priest shall make an atonement for him for his sin which he hath sinned, and it shall be forgiven him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:11
  - Original French: Et si ses moyens ne peuvent atteindre à deux tourterelles ou à deux jeunes pigeons, alors celui qui a péché apportera pour son offrande* la dixième partie d’un épha de fleur de farine en sacrifice pour le péché ; il ne mettra pas d’huile dessus, et il ne mettra pas d’encens dessus ; car c’est un sacrifice pour le péché.
  - Literal English review: But if he be not able to bring two turtledoves, or two young pigeons, then he that sinned shall bring for his offering the tenth part of an ephah of fine flour for a sin offering; he shall put no oil upon it, neither shall he put any frankincense thereon: for it is a sin offering.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:12
  - Original French: Et il l’apportera au sacrificateur, et le sacrificateur en prendra une pleine poignée pour mémorial, et la fera fumer sur l’autel sur les sacrifices faits par feu à l’Éternel : c’est un sacrifice pour le péché.
  - Literal English review: Then shall he bring it to the priest, and the priest shall take his handful of it, even a memorial thereof, and burn it on the altar, according to the offerings made by fire unto the LORD: it is a sin offering.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:13
  - Original French: Et le sacrificateur fera propitiation pour lui, pour son péché qu’il a commis en l’une de ces choses-là, et il lui sera pardonné ; et le [reste] sera pour le sacrificateur, comme l’offrande de gâteau.
  - Literal English review: And the priest shall make an atonement for him as touching his sin that he hath sinned in one of these, and it shall be forgiven him: and the remnant shall be the priest's, as a meat offering.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:14
  - Original French: Et l’Éternel parla à Moïse, disant :
  - Literal English review: And the LORD spake unto Moses, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:15
  - Original French: Si quelqu’un a commis une infidélité et a péché par erreur dans les choses saintes de l’Éternel, il amènera son sacrifice pour le délit à l’Éternel, un bélier sans défaut, pris du menu bétail, selon ton estimation en sicles d’argent, selon le sicle du sanctuaire, en sacrifice pour le délit.
  - Literal English review: If a soul commit a trespass, and sin through ignorance, in the holy things of the LORD; then he shall bring for his trespass unto the LORD a ram without blemish out of the flocks, with thy estimation by shekels of silver, after the shekel of the sanctuary, for a trespass offering:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:16
  - Original French: Et ce en quoi il a péché [en prenant] de la chose sainte, il le restituera, et y ajoutera par-dessus un cinquième, et le donnera au sacrificateur ; et le sacrificateur fera propitiation pour lui avec le bélier du sacrifice pour le délit ; et il lui sera pardonné.
  - Literal English review: And he shall make amends for the harm that he hath done in the holy thing, and shall add the fifth part thereto, and give it unto the priest: and the priest shall make an atonement for him with the ram of the trespass offering, and it shall be forgiven him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:17
  - Original French: Et si quelqu’un a péché, et a fait, à l’égard de l’un de tous les commandements de l’Éternel, ce qui ne doit pas se faire, et ne l’a pas su, il sera coupable, et portera son iniquité.
  - Literal English review: And if a soul sin, and commit any of these things which are forbidden to be done by the commandments of the LORD; though he wist it not, yet is he guilty, and shall bear his iniquity.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:18
  - Original French: Et il amènera au sacrificateur un bélier sans défaut, pris du menu bétail, selon ton estimation, en sacrifice pour le délit* ; et le sacrificateur fera propitiation pour lui, pour son erreur qu’il a commise sans le savoir ; et il lui sera pardonné.
  - Literal English review: And he shall bring a ram without blemish out of the flock, with thy estimation, for a trespass offering, unto the priest: and the priest shall make an atonement for him concerning his ignorance wherein he erred and wist it not, and it shall be forgiven him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:19
  - Original French: C’est un sacrifice pour le délit ; certainement il s’est rendu coupable envers l’Éternel.
  - Literal English review: It is a trespass offering: he hath certainly trespassed against the LORD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:20
  - Original French: Et l’Éternel parla à Moïse, disant :
  - Literal English review: And the LORD spake unto Moses, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:21
  - Original French: Si quelqu’un a péché, et a commis une infidélité envers l’Éternel, et a menti à son prochain pour une chose qu’on lui a confiée, ou qu’on a déposée entre ses mains, ou qu’il a volée, ou extorquée à son prochain ;
  - Literal English review: If a soul sin, and commit a trespass against the LORD, and lie unto his neighbour in that which was delivered him to keep, or in fellowship, or in a thing taken away by violence, or hath deceived his neighbour;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:22
  - Original French: ou s’il a trouvé une chose perdue, et qu’il mente à ce sujet, et qu’il jure en mentant à l’égard de l’une de toutes les choses qu’un homme fait de manière à pécher en les faisant* ;
  - Literal English review: Or have found that which was lost, and lieth concerning it, and sweareth falsely; in any of all these that a man doeth, sinning therein:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:23
  - Original French: alors, s’il a péché et qu’il soit coupable, il arrivera qu’il rendra l’objet qu’il a volé, ou la chose qu’il a extorquée, ou le dépôt qui lui a été confié, ou la chose perdue qu’il a trouvée,
  - Literal English review: Then it shall be, because he hath sinned, and is guilty, that he shall restore that which he took violently away, or the thing which he hath deceitfully gotten, or that which was delivered him to keep, or the lost thing which he found,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:24
  - Original French: ou tout ce à l’égard de quoi il a juré en mentant ; et il restituera le principal, et ajoutera un cinquième par-dessus ; il le donnera à celui à qui cela appartient, le jour de son sacrifice pour le délit.
  - Literal English review: Or all that about which he hath sworn falsely; he shall even restore it in the principal, and shall add the fifth part more thereto, and give it unto him to whom it appertaineth, in the day of his trespass offering.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:25
  - Original French: Et il amènera, pour l’Éternel, au sacrificateur, son sacrifice pour le délit, un bélier sans défaut, pris du menu bétail, selon ton estimation, en sacrifice pour le délit.
  - Literal English review: And he shall bring his trespass offering unto the LORD, a ram without blemish out of the flock, with thy estimation, for a trespass offering, unto the priest:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.5:26
  - Original French: Et le sacrificateur fera propitiation pour lui devant l’Éternel ; et il lui sera pardonné, quelle que soit la faute qu’il ait faite en laquelle il s’est rendu coupable.
  - Literal English review: And the priest shall make an atonement for him before the LORD: and it shall be forgiven him for any thing of all that he hath done in trespassing therein.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:1
  - Original French: Et l’Éternel parla à Moïse, disant :
  - Literal English review: And the LORD spake unto Moses, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:2
  - Original French: Commande à Aaron et à ses fils, en disant : C’est ici la loi de l’holocauste. C’est l’holocauste : il sera sur le foyer sur* l’autel toute la nuit jusqu’au matin ; et le feu de l’autel brûlera sur lui.
  - Literal English review: Command Aaron and his sons, saying, This is the law of the burnt offering: It is the burnt offering, because of the burning upon the altar all night unto the morning, and the fire of the altar shall be burning in it.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:3
  - Original French: Et le sacrificateur revêtira sa tunique de lin, et mettra sur sa chair ses caleçons de lin, et il lèvera la cendre* de l’holocauste que le feu a consumé sur l’autel, et la mettra à côté de l’autel ;
  - Literal English review: And the priest shall put on his linen garment, and his linen breeches shall he put upon his flesh, and take up the ashes which the fire hath consumed with the burnt offering on the altar, and he shall put them beside the altar.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:4
  - Original French: et il ôtera ses vêtements, et revêtira d’autres vêtements, et il emportera la cendre hors du camp en un lieu pur.
  - Literal English review: And he shall put off his garments, and put on other garments, and carry forth the ashes without the camp unto a clean place.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:5
  - Original French: Et le feu qui est sur l’autel y brûlera ; on ne le laissera pas s’éteindre. Et le sacrificateur allumera du bois sur ce [feu] chaque matin, et y arrangera l’holocauste, et y fera fumer les graisses des sacrifices de prospérités.
  - Literal English review: And the fire upon the altar shall be burning in it; it shall not be put out: and the priest shall burn wood on it every morning, and lay the burnt offering in order upon it; and he shall burn thereon the fat of the peace offerings.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:6
  - Original French: Le feu brûlera continuellement sur l’autel, on ne le laissera pas s’éteindre.
  - Literal English review: The fire shall ever be burning upon the altar; it shall never go out.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:7
  - Original French: Et c’est ici la loi de l’offrande de gâteau : [l’un] des fils d’Aaron la présentera devant l’Éternel, devant l’autel.
  - Literal English review: And this is the law of the meat offering: the sons of Aaron shall offer it before the LORD, before the altar.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:8
  - Original French: Et il lèvera une poignée de la fleur de farine du gâteau et de son huile, et tout l’encens qui est sur le gâteau, et il fera fumer cela sur l’autel, une odeur agréable, son* mémorial à l’Éternel.
  - Literal English review: And he shall take of it his handful, of the flour of the meat offering, and of the oil thereof, and all the frankincense which is upon the meat offering, and shall burn it upon the altar for a sweet savour, even the memorial of it, unto the LORD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:9
  - Original French: Et ce qui en restera, Aaron et ses fils le mangeront ; on le mangera sans levain, dans un lieu saint ; ils le mangeront dans le parvis de la tente d’assignation.
  - Literal English review: And the remainder thereof shall Aaron and his sons eat: with unleavened bread shall it be eaten in the holy place; in the court of the tabernacle of the congregation they shall eat it.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:10
  - Original French: On ne le cuira pas avec du levain. C’est leur portion, que je leur ai donnée de mes sacrifices faits par feu. C’est une chose très-sainte, comme le sacrifice pour le péché et comme le sacrifice pour le délit.
  - Literal English review: It shall not be baken with leaven. I have given it unto them for their portion of my offerings made by fire; it is most holy, as is the sin offering, and as the trespass offering.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:11
  - Original French: Tout mâle d’entre les enfants* d’Aaron en mangera ; [c’est] un statut perpétuel en vos générations, [leur part] des sacrifices faits par feu à l’Éternel : quiconque** les touchera sera saint.
  - Literal English review: All the males among the children of Aaron shall eat of it. It shall be a statute for ever in your generations concerning the offerings of the LORD made by fire: every one that toucheth them shall be holy.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:12
  - Original French: Et l’Éternel parla à Moïse, disant :
  - Literal English review: And the LORD spake unto Moses, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:13
  - Original French: C’est ici l’offrande* d’Aaron et de ses fils, qu’ils présenteront à l’Éternel, le jour de son onction : un dixième d’épha de fleur de farine, en offrande de gâteau continuelle, une moitié le matin et une moitié le soir.
  - Literal English review: This is the offering of Aaron and of his sons, which they shall offer unto the LORD in the day when he is anointed; the tenth part of an ephah of fine flour for a meat offering perpetual, half of it in the morning, and half thereof at night.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:14
  - Original French: Elle* sera apprêtée sur une plaque avec de l’huile ; tu l’apporteras mêlée [avec de l’huile] ; tu présenteras les morceaux cuits du gâteau en odeur agréable à l’Éternel.
  - Literal English review: In a pan it shall be made with oil; and when it is baken, thou shalt bring it in: and the baken pieces of the meat offering shalt thou offer for a sweet savour unto the LORD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:15
  - Original French: Et le sacrificateur d’entre ses fils qui sera oint à sa place, fera cela ; [c’est] un statut perpétuel : on le fera fumer tout entier à l’Éternel.
  - Literal English review: And the priest of his sons that is anointed in his stead shall offer it: it is a statute for ever unto the LORD; it shall be wholly burnt.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:16
  - Original French: Et tout gâteau de sacrificateur sera [brûlé] tout entier ; il ne sera pas mangé.
  - Literal English review: For every meat offering for the priest shall be wholly burnt: it shall not be eaten.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:17
  - Original French: Et l’Éternel parla à Moïse, disant :
  - Literal English review: And the LORD spake unto Moses, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:18
  - Original French: Parle à Aaron et à ses fils, en disant : C’est ici la loi du sacrifice pour le péché : au lieu où l’holocauste sera égorgé, le sacrifice pour le péché sera égorgé devant l’Éternel : c’est une chose très-sainte.
  - Literal English review: Speak unto Aaron and to his sons, saying, This is the law of the sin offering: In the place where the burnt offering is killed shall the sin offering be killed before the LORD: it is most holy.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:19
  - Original French: Le sacrificateur qui l’offre pour le péché le mangera ; on le mangera dans un lieu saint, dans le parvis de la tente d’assignation.
  - Literal English review: The priest that offereth it for sin shall eat it: in the holy place shall it be eaten, in the court of the tabernacle of the congregation.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:20
  - Original French: Quiconque* en touchera la chair sera saint ; et s’il en rejaillit du sang sur un vêtement, ce sur quoi le sang aura rejailli, tu le laveras dans un lieu saint ;
  - Literal English review: Whatsoever shall touch the flesh thereof shall be holy: and when there is sprinkled of the blood thereof upon any garment, thou shalt wash that whereon it was sprinkled in the holy place.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:21
  - Original French: et le vase de terre dans lequel il a été cuit sera cassé ; et s’il a été cuit dans un vase d’airain, il sera écuré et lavé dans l’eau.
  - Literal English review: But the earthen vessel wherein it is sodden shall be broken: and if it be sodden in a brasen pot, it shall be both scoured, and rinsed in water.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:22
  - Original French: Tout mâle d’entre les sacrificateurs en mangera : c’est une chose très-sainte.
  - Literal English review: All the males among the priests shall eat thereof: it is most holy.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Lev.6:23
  - Original French: Nul sacrifice pour le péché dont le sang sera porté dans la tente d’assignation pour faire propitiation dans le lieu saint, ne sera mangé ; il sera brûlé au feu.
  - Literal English review: And no sin offering, whereof any of the blood is brought into the tabernacle of the congregation to reconcile withal in the holy place, shall be eaten: it shall be burnt in the fire.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`

### Num.12 — NUMBERS_12_13

Confidence: **MEDIUM**. Original KJV and JND Verse records are preserved separately in the JSON report.

#### Affected native KJV Steps

- S01 `Numbers 12:1-3` — **READY_IDENTITY**; target: 1-3 -> 1-3; Proposed mapping requires human review; it is not an approval or active projection.
- S02 `Numbers 12:4-9` — **READY_IDENTITY**; target: 4-9 -> 4-9; Proposed mapping requires human review; it is not an approval or active projection.
- S03 `Numbers 12:10-16` — **CROSS_CHAPTER_NOT_PROJECTABLE**; The textual counterpart is outside the source canonical Chapter, so no projection is permitted.

#### Verse correspondence

- KJV Num.12:1 -> Num.12:1, Num.12:2, Num.12:3; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Num.12:2 -> Num.12:1, Num.12:2, Num.12:3; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Num.12:3 -> Num.12:1, Num.12:2, Num.12:3; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Num.12:4 -> Num.12:4, Num.12:5, Num.12:6, Num.12:7, Num.12:8, Num.12:9; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Num.12:5 -> Num.12:4, Num.12:5, Num.12:6, Num.12:7, Num.12:8, Num.12:9; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Num.12:6 -> Num.12:4, Num.12:5, Num.12:6, Num.12:7, Num.12:8, Num.12:9; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Num.12:7 -> Num.12:4, Num.12:5, Num.12:6, Num.12:7, Num.12:8, Num.12:9; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Num.12:8 -> Num.12:4, Num.12:5, Num.12:6, Num.12:7, Num.12:8, Num.12:9; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Num.12:9 -> Num.12:4, Num.12:5, Num.12:6, Num.12:7, Num.12:8, Num.12:9; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Num.12:10 -> Num.12:10, Num.12:11, Num.12:12, Num.12:13, Num.12:14, Num.12:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV Num.12:11 -> Num.12:10, Num.12:11, Num.12:12, Num.12:13, Num.12:14, Num.12:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV Num.12:12 -> Num.12:10, Num.12:11, Num.12:12, Num.12:13, Num.12:14, Num.12:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV Num.12:13 -> Num.12:10, Num.12:11, Num.12:12, Num.12:13, Num.12:14, Num.12:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV Num.12:14 -> Num.12:10, Num.12:11, Num.12:12, Num.12:13, Num.12:14, Num.12:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV Num.12:15 -> Num.12:10, Num.12:11, Num.12:12, Num.12:13, Num.12:14, Num.12:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV Num.12:16 -> Num.13:1; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.

#### Verse-separated French and literal English review

- JND Num.12:1
  - Original French: Et Marie* et Aaron parlèrent contre Moïse à l’occasion de la femme éthiopienne** qu’il avait prise, car il avait pris une femme éthiopienne.
  - Literal English review: And Miriam and Aaron spake against Moses because of the Ethiopian woman whom he had married: for he had married an Ethiopian woman.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:2
  - Original French: Et ils dirent : L’Éternel n’a-t-il parlé que par* Moïse seulement ? N’a-t-il pas parlé aussi par* nous ? Et l’Éternel l’entendit.
  - Literal English review: And they said, Hath the LORD indeed spoken only by Moses? hath he not spoken also by us? And the LORD heard it.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:3
  - Original French: Et cet homme, Moïse, était très-doux*, plus que tous les hommes qui étaient sur la face de la terre.
  - Literal English review: (Now the man Moses was very meek, above all the men which were upon the face of the earth.)
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:4
  - Original French: Et soudain l’Éternel dit à Moïse, et à Aaron et à Marie : Sortez, vous trois, vers la tente d’assignation. Et ils sortirent eux trois.
  - Literal English review: And the LORD spake suddenly unto Moses, and unto Aaron, and unto Miriam, Come out ye three unto the tabernacle of the congregation. And they three came out.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:5
  - Original French: Et l’Éternel descendit dans la colonne de nuée, et se tint à l’entrée de la tente ; et il appela Aaron et Marie, et ils sortirent eux deux.
  - Literal English review: And the LORD came down in the pillar of the cloud, and stood in the door of the tabernacle, and called Aaron and Miriam: and they both came forth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:6
  - Original French: Et il dit : Écoutez mes paroles : S’il y a un prophète parmi vous, moi l’Éternel, je me ferai connaître à lui en vision, je lui parlerai en songe.
  - Literal English review: And he said, Hear now my words: If there be a prophet among you, I the LORD will make myself known unto him in a vision, and will speak unto him in a dream.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:7
  - Original French: Il n’en est pas ainsi de mon serviteur Moïse, qui* est fidèle dans toute ma maison ;
  - Literal English review: My servant Moses is not so, who is faithful in all mine house.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:8
  - Original French: je parle avec lui bouche à bouche, et [en me révélant] clairement, et non en énigmes ; et il voit la ressemblance de l’Éternel. Et pourquoi n’avez-vous pas craint de parler contre mon serviteur, contre Moïse ?
  - Literal English review: With him will I speak mouth to mouth, even apparently, and not in dark speeches; and the similitude of the LORD shall he behold: wherefore then were ye not afraid to speak against my servant Moses?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:9
  - Original French: Et la colère de l’Éternel s’embrasa contre eux, et il s’en alla ;
  - Literal English review: And the anger of the LORD was kindled against them; and he departed.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:10
  - Original French: et la nuée se retira de dessus la tente : et voici, Marie était lépreuse, comme la neige ; et Aaron se tourna vers Marie, et voici, elle était lépreuse.
  - Literal English review: And the cloud departed from off the tabernacle; and, behold, Miriam became leprous, white as snow: and Aaron looked upon Miriam, and, behold, she was leprous.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:11
  - Original French: — Et Aaron dit à Moïse : Ah, mon seigneur ! ne mets pas, je te prie, sur nous, ce péché par lequel nous avons agi follement et par lequel nous avons péché.
  - Literal English review: And Aaron said unto Moses, Alas, my lord, I beseech thee, lay not the sin upon us, wherein we have done foolishly, and wherein we have sinned.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:12
  - Original French: Je te prie, qu’elle ne soit pas comme un [enfant] mort, dont la chair est à demi consumée quand il sort du ventre de sa mère.
  - Literal English review: Let her not be as one dead, of whom the flesh is half consumed when he cometh out of his mother's womb.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:13
  - Original French: Et Moïse cria à l’Éternel, disant : Ô *Dieu ! je te prie, guéris-la, je te prie.
  - Literal English review: And Moses cried unto the LORD, saying, Heal her now, O God, I beseech thee.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:14
  - Original French: Et l’Éternel dit à Moïse : Si son père lui eût craché au visage, ne serait-elle pas pendant sept jours dans la honte ? Qu’elle soit exclue*, sept jours, hors du camp, et après, qu’elle y soit recueillie.
  - Literal English review: And the LORD said unto Moses, If her father had but spit in her face, should she not be ashamed seven days? let her be shut out from the camp seven days, and after that let her be received in again.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.12:15
  - Original French: Et Marie demeura exclue hors du camp sept jours ; et le peuple ne partit pas jusqu’à ce que Marie eût été recueillie.
  - Literal English review: And Miriam was shut out from the camp seven days: and the people journeyed not till Miriam was brought in again.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:1
  - Original French: Et après, le peuple partit de Hatséroth, et il campa au désert de Paran.
  - Literal English review: And afterward the people removed from Hazeroth, and pitched in the wilderness of Paran.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:2
  - Original French: Et l’Éternel parla à Moïse, disant :
  - Literal English review: And the LORD spake unto Moses, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:3
  - Original French: Envoie des hommes, et ils reconnaîtront le pays de Canaan, que je donne aux fils d’Israël ; vous enverrez un homme pour chaque tribu de ses pères, tous des princes parmi eux.
  - Literal English review: Send thou men, that they may search the land of Canaan, which I give unto the children of Israel: of every tribe of their fathers shall ye send a man, every one a ruler among them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:4
  - Original French: Et Moïse les envoya du désert de Paran, selon le commandement de l’Éternel. Tous ces hommes étaient des chefs des fils d’Israël.
  - Literal English review: And Moses by the commandment of the LORD sent them from the wilderness of Paran: all those men were heads of the children of Israel.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:5
  - Original French: Et ce sont ici leurs noms : pour la tribu de Ruben, Shammua, fils de Zaccur ;
  - Literal English review: And these were their names: of the tribe of Reuben, Shammua the son of Zaccur.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:6
  - Original French: pour la tribu de Siméon, Shaphath, fils de Hori ;
  - Literal English review: Of the tribe of Simeon, Shaphat the son of Hori.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:7
  - Original French: pour la tribu de Juda, Caleb, fils de Jephunné ;
  - Literal English review: Of the tribe of Judah, Caleb the son of Jephunneh.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:8
  - Original French: pour la tribu d’Issacar, Jighal, fils de Joseph ;
  - Literal English review: Of the tribe of Issachar, Igal the son of Joseph.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:9
  - Original French: pour la tribu d’Éphraïm, Osée, fils de Nun ;
  - Literal English review: Of the tribe of Ephraim, Oshea the son of Nun.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:10
  - Original French: pour la tribu de Benjamin, Palti, fils de Raphu ;
  - Literal English review: Of the tribe of Benjamin, Palti the son of Raphu.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:11
  - Original French: pour la tribu de Zabulon, Gaddiel, fils de Sodi ;
  - Literal English review: Of the tribe of Zebulun, Gaddiel the son of Sodi.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:12
  - Original French: pour la tribu de Joseph, pour la tribu de Manassé, Gaddi, fils de Susi ;
  - Literal English review: Of the tribe of Joseph, namely, of the tribe of Manasseh, Gaddi the son of Susi.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:13
  - Original French: pour la tribu de Dan, Ammiel, fils de Guemalli ;
  - Literal English review: Of the tribe of Dan, Ammiel the son of Gemalli.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:14
  - Original French: pour la tribu d’Aser, Sethur, fils de Micaël ;
  - Literal English review: Of the tribe of Asher, Sethur the son of Michael.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:15
  - Original French: pour la tribu de Nephthali, Nakhbi, fils de Vophsi ;
  - Literal English review: Of the tribe of Naphtali, Nahbi the son of Vophsi.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:16
  - Original French: pour la tribu de Gad, Gueuël, fils de Maki.
  - Literal English review: Of the tribe of Gad, Geuel the son of Machi.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:17
  - Original French: — Ce sont là les noms des hommes que Moïse envoya pour reconnaître le pays. Et Moïse appela Osée*, fils de Nun, Josué**.
  - Literal English review: These are the names of the men which Moses sent to spy out the land. And Moses called Oshea the son of Nun Jehoshua.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:18
  - Original French: Et Moïse les envoya pour reconnaître le pays de Canaan, et leur dit : Montez de ce côté, par le midi ; et vous monterez [dans] la montagne ;
  - Literal English review: And Moses sent them to spy out the land of Canaan, and said unto them, Get you up this way southward, and go up into the mountain:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:19
  - Original French: et vous verrez le pays, ce qu’il est, et le peuple qui l’habite ; s’il est fort ou faible, s’il est en petit nombre ou en grand nombre ;
  - Literal English review: And see the land, what it is; and the people that dwelleth therein, whether they be strong or weak, few or many;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:20
  - Original French: et quel est le pays où il habite, s’il est bon on mauvais ; et quelles sont les villes dans lesquelles il habite, si c’est dans des camps ou dans des villes murées ;
  - Literal English review: And what the land is that they dwell in, whether it be good or bad; and what cities they be that they dwell in, whether in tents, or in strong holds;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:21
  - Original French: et quel est le pays, s’il est gras ou maigre, s’il y a des arbres ou s’il n’y en a pas. Ayez bon courage, et prenez du fruit du pays. Or c’était le temps des premiers raisins.
  - Literal English review: And what the land is, whether it be fat or lean, whether there be wood therein, or not. And be ye of good courage, and bring of the fruit of the land. Now the time was the time of the firstripe grapes.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:22
  - Original French: Et ils montèrent et reconnurent le pays, depuis le désert de Tsin jusqu’à Rehob, quand on vient à* Hamath.
  - Literal English review: So they went up, and searched the land from the wilderness of Zin unto Rehob, as men come to Hamath.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:23
  - Original French: Et ils montèrent par le midi, et vinrent jusqu’à Hébron ; et là étaient Akhiman, Shéshaï et Thalmaï, enfants d’Anak. Et Hébron avait été bâtie sept ans avant Tsoan d’Égypte.
  - Literal English review: And they ascended by the south, and came unto Hebron; where Ahiman, Sheshai, and Talmai, the children of Anak, were. (Now Hebron was built seven years before Zoan in Egypt.)
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:24
  - Original French: Et ils vinrent jusqu’au torrent* d’Eshcol, et coupèrent de là un sarment avec une grappe de raisin ; et ils le portèrent à deux au moyen d’une perche, et des grenades et des figues.
  - Literal English review: And they came unto the brook of Eshcol, and cut down from thence a branch with one cluster of grapes, and they bare it between two upon a staff; and they brought of the pomegranates, and of the figs.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:25
  - Original French: On appela ce lieu-là torrent d’Eshcol*, à cause de la grappe que les fils d’Israël y coupèrent.
  - Literal English review: The place was called the brook Eshcol, because of the cluster of grapes which the children of Israel cut down from thence.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:26
  - Original French: Et ils revinrent de la reconnaissance du pays au bout de quarante jours.
  - Literal English review: And they returned from searching of the land after forty days.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:27
  - Original French: Et ils allèrent, et arrivèrent auprès de Moïse et d’Aaron, et de toute l’assemblée des fils d’Israël, au désert de Paran, à Kadès ; et ils leur rendirent compte, ainsi qu’à toute l’assemblée, et leur montrèrent le fruit du pays.
  - Literal English review: And they went and came to Moses, and to Aaron, and to all the congregation of the children of Israel, unto the wilderness of Paran, to Kadesh; and brought back word unto them, and unto all the congregation, and shewed them the fruit of the land.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:28
  - Original French: Et ils racontèrent à Moïse*, et dirent : Nous sommes allés dans le pays où tu nous as envoyés ; et vraiment il est ruisselant de lait et de miel, et en voici le fruit.
  - Literal English review: And they told him, and said, We came unto the land whither thou sentest us, and surely it floweth with milk and honey; and this is the fruit of it.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:29
  - Original French: Seulement, le peuple qui habite dans le pays est fort, et les villes sont fortifiées, très-grandes ; et nous y avons vu aussi les enfants d’Anak.
  - Literal English review: Nevertheless the people be strong that dwell in the land, and the cities are walled, and very great: and moreover we saw the children of Anak there.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:30
  - Original French: Amalek habite le pays du midi ; et le Héthien, le Jébusien et l’Amoréen habitent la montagne ; et le Cananéen habite le long de la mer et sur le rivage du Jourdain.
  - Literal English review: The Amalekites dwell in the land of the south: and the Hittites, and the Jebusites, and the Amorites, dwell in the mountains: and the Canaanites dwell by the sea, and by the coast of Jordan.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:31
  - Original French: Et Caleb fit taire le peuple devant Moïse, et dit : Montons hardiment et prenons possession du [pays], car nous sommes bien capables de le faire.
  - Literal English review: And Caleb stilled the people before Moses, and said, Let us go up at once, and possess it; for we are well able to overcome it.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:32
  - Original French: Mais les hommes qui étaient montés avec lui, dirent : Nous ne sommes pas capables de monter contre ce peuple, car il est plus fort que nous.
  - Literal English review: But the men that went up with him said, We be not able to go up against the people; for they are stronger than we.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:33
  - Original French: Et ils décrièrent devant les fils d’Israël le pays qu’ils avaient reconnu, disant : Le pays par lequel nous avons passé pour le reconnaître est un pays qui dévore ses habitants, et tout le peuple que nous y avons vu est de* haute stature.
  - Literal English review: And they brought up an evil report of the land which they had searched unto the children of Israel, saying, The land, through which we have gone to search it, is a land that eateth up the inhabitants thereof; and all the people that we saw in it are men of a great stature.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Num.13:34
  - Original French: Et nous y avons vu les géants, fils d’Anak, qui est [de la race] des géants ; et nous étions à nos yeux comme des sauterelles, et nous étions de même à leurs yeux.
  - Literal English review: And there we saw the giants, the sons of Anak, which come of the giants: and we were in our own sight as grasshoppers, and so we were in their sight.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`

### 1Sam.23 — FIRST_SAMUEL_23_24

Confidence: **MEDIUM**. Original KJV and JND Verse records are preserved separately in the JSON report.

#### Affected native KJV Steps

- S01 `1 Samuel 23:1-6` — **READY_IDENTITY**; target: 1-6 -> 1-6; Proposed mapping requires human review; it is not an approval or active projection.
- S02 `1 Samuel 23:7-14` — **READY_IDENTITY**; target: 7-14 -> 7-14; Proposed mapping requires human review; it is not an approval or active projection.
- S03 `1 Samuel 23:15-18` — **READY_IDENTITY**; target: 15-18 -> 15-18; Proposed mapping requires human review; it is not an approval or active projection.
- S04 `1 Samuel 23:19-29` — **CROSS_CHAPTER_NOT_PROJECTABLE**; The textual counterpart is outside the source canonical Chapter, so no projection is permitted.

#### Verse correspondence

- KJV 1Sam.23:1 -> 1Sam.23:1, 1Sam.23:2, 1Sam.23:3, 1Sam.23:4, 1Sam.23:5, 1Sam.23:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:2 -> 1Sam.23:1, 1Sam.23:2, 1Sam.23:3, 1Sam.23:4, 1Sam.23:5, 1Sam.23:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:3 -> 1Sam.23:1, 1Sam.23:2, 1Sam.23:3, 1Sam.23:4, 1Sam.23:5, 1Sam.23:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:4 -> 1Sam.23:1, 1Sam.23:2, 1Sam.23:3, 1Sam.23:4, 1Sam.23:5, 1Sam.23:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:5 -> 1Sam.23:1, 1Sam.23:2, 1Sam.23:3, 1Sam.23:4, 1Sam.23:5, 1Sam.23:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:6 -> 1Sam.23:1, 1Sam.23:2, 1Sam.23:3, 1Sam.23:4, 1Sam.23:5, 1Sam.23:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:7 -> 1Sam.23:7, 1Sam.23:8, 1Sam.23:9, 1Sam.23:10, 1Sam.23:11, 1Sam.23:12, 1Sam.23:13, 1Sam.23:14; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:8 -> 1Sam.23:7, 1Sam.23:8, 1Sam.23:9, 1Sam.23:10, 1Sam.23:11, 1Sam.23:12, 1Sam.23:13, 1Sam.23:14; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:9 -> 1Sam.23:7, 1Sam.23:8, 1Sam.23:9, 1Sam.23:10, 1Sam.23:11, 1Sam.23:12, 1Sam.23:13, 1Sam.23:14; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:10 -> 1Sam.23:7, 1Sam.23:8, 1Sam.23:9, 1Sam.23:10, 1Sam.23:11, 1Sam.23:12, 1Sam.23:13, 1Sam.23:14; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:11 -> 1Sam.23:7, 1Sam.23:8, 1Sam.23:9, 1Sam.23:10, 1Sam.23:11, 1Sam.23:12, 1Sam.23:13, 1Sam.23:14; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:12 -> 1Sam.23:7, 1Sam.23:8, 1Sam.23:9, 1Sam.23:10, 1Sam.23:11, 1Sam.23:12, 1Sam.23:13, 1Sam.23:14; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:13 -> 1Sam.23:7, 1Sam.23:8, 1Sam.23:9, 1Sam.23:10, 1Sam.23:11, 1Sam.23:12, 1Sam.23:13, 1Sam.23:14; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:14 -> 1Sam.23:7, 1Sam.23:8, 1Sam.23:9, 1Sam.23:10, 1Sam.23:11, 1Sam.23:12, 1Sam.23:13, 1Sam.23:14; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:15 -> 1Sam.23:15, 1Sam.23:16, 1Sam.23:17, 1Sam.23:18; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:16 -> 1Sam.23:15, 1Sam.23:16, 1Sam.23:17, 1Sam.23:18; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:17 -> 1Sam.23:15, 1Sam.23:16, 1Sam.23:17, 1Sam.23:18; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:18 -> 1Sam.23:15, 1Sam.23:16, 1Sam.23:17, 1Sam.23:18; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:19 -> 1Sam.23:19, 1Sam.23:20, 1Sam.23:21, 1Sam.23:22, 1Sam.23:23, 1Sam.23:24, 1Sam.23:25, 1Sam.23:26, 1Sam.23:27, 1Sam.23:28; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:20 -> 1Sam.23:19, 1Sam.23:20, 1Sam.23:21, 1Sam.23:22, 1Sam.23:23, 1Sam.23:24, 1Sam.23:25, 1Sam.23:26, 1Sam.23:27, 1Sam.23:28; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:21 -> 1Sam.23:19, 1Sam.23:20, 1Sam.23:21, 1Sam.23:22, 1Sam.23:23, 1Sam.23:24, 1Sam.23:25, 1Sam.23:26, 1Sam.23:27, 1Sam.23:28; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:22 -> 1Sam.23:19, 1Sam.23:20, 1Sam.23:21, 1Sam.23:22, 1Sam.23:23, 1Sam.23:24, 1Sam.23:25, 1Sam.23:26, 1Sam.23:27, 1Sam.23:28; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:23 -> 1Sam.23:19, 1Sam.23:20, 1Sam.23:21, 1Sam.23:22, 1Sam.23:23, 1Sam.23:24, 1Sam.23:25, 1Sam.23:26, 1Sam.23:27, 1Sam.23:28; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:24 -> 1Sam.23:19, 1Sam.23:20, 1Sam.23:21, 1Sam.23:22, 1Sam.23:23, 1Sam.23:24, 1Sam.23:25, 1Sam.23:26, 1Sam.23:27, 1Sam.23:28; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:25 -> 1Sam.23:19, 1Sam.23:20, 1Sam.23:21, 1Sam.23:22, 1Sam.23:23, 1Sam.23:24, 1Sam.23:25, 1Sam.23:26, 1Sam.23:27, 1Sam.23:28; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:26 -> 1Sam.23:19, 1Sam.23:20, 1Sam.23:21, 1Sam.23:22, 1Sam.23:23, 1Sam.23:24, 1Sam.23:25, 1Sam.23:26, 1Sam.23:27, 1Sam.23:28; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:27 -> 1Sam.23:19, 1Sam.23:20, 1Sam.23:21, 1Sam.23:22, 1Sam.23:23, 1Sam.23:24, 1Sam.23:25, 1Sam.23:26, 1Sam.23:27, 1Sam.23:28; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:28 -> 1Sam.23:19, 1Sam.23:20, 1Sam.23:21, 1Sam.23:22, 1Sam.23:23, 1Sam.23:24, 1Sam.23:25, 1Sam.23:26, 1Sam.23:27, 1Sam.23:28; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV 1Sam.23:29 -> 1Sam.24:1; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.

#### Verse-separated French and literal English review

- JND 1Sam.23:1
  - Original French: Et on rapporta à David, en disant : Voici, les Philistins font la guerre à Kehila et pillent les aires.
  - Literal English review: Then they told David, saying, Behold, the Philistines fight against Keilah, and they rob the threshingfloors.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:2
  - Original French: Et David interrogea l’Éternel, disant : Irai-je, et frapperai-je ces Philistins ? Et l’Éternel dit à David : Va, et tu frapperas les Philistins, et tu sauveras Kehila.
  - Literal English review: Therefore David enquired of the LORD, saying, Shall I go and smite these Philistines? And the LORD said unto David, Go, and smite the Philistines, and save Keilah.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:3
  - Original French: Et les hommes de David lui dirent : Voici, [même] ici en Juda, nous avons peur, et comment irions-nous à Kehila, contre les troupes rangées des Philistins ?
  - Literal English review: And David's men said unto him, Behold, we be afraid here in Judah: how much more then if we come to Keilah against the armies of the Philistines?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:4
  - Original French: Et David interrogea encore l’Éternel, et l’Éternel lui répondit et dit : Lève-toi, descends à Kehila ; car je livrerai les Philistins en ta main.
  - Literal English review: Then David enquired of the LORD yet again. And the LORD answered him and said, Arise, go down to Keilah; for I will deliver the Philistines into thine hand.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:5
  - Original French: Et David alla avec ses hommes à Kehila, et combattit contre les Philistins et emmena leurs troupeaux, et leur infligea une grande défaite. Et David sauva les habitants de Kehila.
  - Literal English review: So David and his men went to Keilah, and fought with the Philistines, and brought away their cattle, and smote them with a great slaughter. So David saved the inhabitants of Keilah.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:6
  - Original French: Et il était arrivé que, lorsque Abiathar, fils d’Akhimélec, s’était enfui auprès de David à Kehila, il était descendu avec un éphod en sa main.
  - Literal English review: And it came to pass, when Abiathar the son of Ahimelech fled to David to Keilah, that he came down with an ephod in his hand.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:7
  - Original French: Et on rapporta à Saül que David était entré à Kehila. Et Saül dit : Dieu l’a rejeté [et livré] en ma main ; car il s’est enfermé en entrant dans une ville qui a des portes et des barres.
  - Literal English review: And it was told Saul that David was come to Keilah. And Saul said, God hath delivered him into mine hand; for he is shut in, by entering into a town that hath gates and bars.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:8
  - Original French: Et Saül convoqua tout le peuple pour la guerre, pour descendre à Kehila, afin d’assiéger David et ses hommes.
  - Literal English review: And Saul called all the people together to war, to go down to Keilah, to besiege David and his men.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:9
  - Original French: Et David sut que Saül méditait du mal contre lui, et il dit à Abiathar, le sacrificateur : Apporte l’éphod.
  - Literal English review: And David knew that Saul secretly practised mischief against him; and he said to Abiathar the priest, Bring hither the ephod.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:10
  - Original French: Et David dit : Éternel, Dieu d’Israël ! ton serviteur a appris comme une chose certaine que Saül cherche à entrer dans Kehila, pour détruire la ville à cause de moi :
  - Literal English review: Then said David, O LORD God of Israel, thy servant hath certainly heard that Saul seeketh to come to Keilah, to destroy the city for my sake.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:11
  - Original French: les hommes* de Kehila me livreront-ils en sa main ? Saül descendra-t-il, comme ton serviteur l’a entendu dire ? Éternel, Dieu d’Israël ! déclare-le, je te prie, à ton serviteur. Et l’Éternel dit : Il descendra.
  - Literal English review: Will the men of Keilah deliver me up into his hand? will Saul come down, as thy servant hath heard? O LORD God of Israel, I beseech thee, tell thy servant. And the LORD said, He will come down.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:12
  - Original French: Et David dit : Les hommes* de Kehila me livreront-ils, moi et mes hommes, en la main de Saül ? Et l’Éternel dit : Ils [te] livreront.
  - Literal English review: Then said David, Will the men of Keilah deliver me and my men into the hand of Saul? And the LORD said, They will deliver thee up.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:13
  - Original French: Et David se leva, et ses hommes, environ six cents hommes, et ils sortirent de Kehila et s’en allèrent où ils purent. Et on rapporta à Saül que David s’était échappé de Kehila, et il s’abstint d’entrer en campagne.
  - Literal English review: Then David and his men, which were about six hundred, arose and departed out of Keilah, and went whithersoever they could go. And it was told Saul that David was escaped from Keilah; and he forbare to go forth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:14
  - Original French: Et David habita au désert, dans des lieux forts, et il habita dans la montagne, au désert de Ziph. Et Saül le cherchait tous les jours ; mais Dieu ne le livra pas en sa main.
  - Literal English review: And David abode in the wilderness in strong holds, and remained in a mountain in the wilderness of Ziph. And Saul sought him every day, but God delivered him not into his hand.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:15
  - Original French: Et David vit que Saül était sorti pour chercher sa vie ; et David [se tenait] au désert de Ziph, dans un bois*.
  - Literal English review: And David saw that Saul was come out to seek his life: and David was in the wilderness of Ziph in a wood.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:16
  - Original French: Et Jonathan fils de Saül, se leva et alla vers David dans le bois*, et fortifia sa main en Dieu ;
  - Literal English review: And Jonathan Saul's son arose, and went to David into the wood, and strengthened his hand in God.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:17
  - Original French: et il lui dit : Ne crains pas, car la main de Saül, mon père, ne te trouvera pas ; et tu régneras sur Israël, et moi, je serai le second après toi ; et Saül, mon père, le sait aussi.
  - Literal English review: And he said unto him, Fear not: for the hand of Saul my father shall not find thee; and thou shalt be king over Israel, and I shall be next unto thee; and that also Saul my father knoweth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:18
  - Original French: Et ils firent, les deux, alliance devant l’Éternel ; et David demeura dans le bois*, et Jonathan s’en alla à sa maison.
  - Literal English review: And they two made a covenant before the LORD: and David abode in the wood, and Jonathan went to his house.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:19
  - Original French: Et les Ziphiens montèrent vers Saül, à Guibha, disant : David ne se tient-il pas caché auprès de nous, dans les lieux forts, dans le bois*, sur la colline de Hakila, qui est au midi de Jeshimon** ?
  - Literal English review: Then came up the Ziphites to Saul to Gibeah, saying, Doth not David hide himself with us in strong holds in the wood, in the hill of Hachilah, which is on the south of Jeshimon?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:20
  - Original French: Et maintenant, ô roi, puisque tout le désir de ton âme est de descendre, descends ; et ce sera à nous de le livrer en la main du roi.
  - Literal English review: Now therefore, O king, come down according to all the desire of thy soul to come down; and our part shall be to deliver him into the king's hand.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:21
  - Original French: Et Saül dit : Bénis soyez-vous de par l’Éternel, de ce que vous avez eu pitié de moi !
  - Literal English review: And Saul said, Blessed be ye of the LORD; for ye have compassion on me.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:22
  - Original French: Allez, je vous prie, assurez-vous encore davantage, et sachez et voyez le lieu où est son pied, [et] qui l’y a vu, car on m’a dit qu’il est très-rusé.
  - Literal English review: Go, I pray you, prepare yet, and know and see his place where his haunt is, and who hath seen him there: for it is told me that he dealeth very subtilly.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:23
  - Original French: Et voyez et sachez toutes les cachettes ou il se cache, et revenez vers moi avec quelque chose de certain, et j’irai avec vous ; et il arrivera que, s’il est dans le pays, je le chercherai soigneusement parmi tous les milliers de Juda.
  - Literal English review: See therefore, and take knowledge of all the lurking places where he hideth himself, and come ye again to me with the certainty, and I will go with you: and it shall come to pass, if he be in the land, that I will search him out throughout all the thousands of Judah.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:24
  - Original French: Et ils se levèrent et s’en allèrent à Ziph, devant Saül ; mais David et ses hommes étaient au désert de Maon, dans la plaine*, au midi de Jeshimon**.
  - Literal English review: And they arose, and went to Ziph before Saul: but David and his men were in the wilderness of Maon, in the plain on the south of Jeshimon.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:25
  - Original French: Et Saül et ses hommes allèrent pour le chercher ; et on le rapporta à David, et il descendit le rocher, et habita au désert de Maon. Et Saül l’apprit, et il poursuivit David au désert de Maon.
  - Literal English review: Saul also and his men went to seek him. And they told David: wherefore he came down into a rock, and abode in the wilderness of Maon. And when Saul heard that, he pursued after David in the wilderness of Maon.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:26
  - Original French: Et Saül allait de ce côté-ci de la montagne, et David et ses hommes de l’autre côté de la montagne ; et David fuyait en hâte pour échapper à Saül, et Saül et ses hommes cherchaient à environner David et ses hommes, pour les prendre.
  - Literal English review: And Saul went on this side of the mountain, and David and his men on that side of the mountain: and David made haste to get away for fear of Saul; for Saul and his men compassed David and his men round about to take them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:27
  - Original French: Et un messager vint à Saül, disant : hâte-toi, et viens, car les Philistins se sont jetés sur le pays.
  - Literal English review: But there came a messenger unto Saul, saying, Haste thee, and come; for the Philistines have invaded the land.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.23:28
  - Original French: Et Saül cessa de poursuivre David, et il marcha à la rencontre des Philistins. C’est pourquoi on a appelé ce lieu-là Séla-Hammakhlekoth*.
  - Literal English review: Wherefore Saul returned from pursuing after David, and went against the Philistines: therefore they called that place Selahammahlekoth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:1
  - Original French: Et David monta de là, et habita dans les lieux forts d’En-Guédi.
  - Literal English review: And David went up from thence, and dwelt in strong holds at Engedi.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:2
  - Original French: Et il arriva que, quand Saül fut revenu de la poursuite des Philistins, on lui rapporta, en disant : Voici, David est au désert d’En-Guédi.
  - Literal English review: And it came to pass, when Saul was returned from following the Philistines, that it was told him, saying, Behold, David is in the wilderness of Engedi.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:3
  - Original French: Et Saül prit trois mille hommes d’élite de tout Israël, et il s’en alla pour chercher David et ses hommes sur les rochers des bouquetins.
  - Literal English review: Then Saul took three thousand chosen men out of all Israel, and went to seek David and his men upon the rocks of the wild goats.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:4
  - Original French: Et il vint aux parcs du menu bétail, sur le chemin ; et là il y avait une caverne, et Saül y entra pour se couvrir les pieds ; et David et ses hommes étaient assis au fond de la caverne.
  - Literal English review: And he came to the sheepcotes by the way, where was a cave; and Saul went in to cover his feet: and David and his men remained in the sides of the cave.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:5
  - Original French: Et les hommes de David lui dirent : Voici le jour dont l’Éternel t’a dit : Voici, je livre ton ennemi en ta main, et tu lui feras comme il sera bon à tes yeux. Et David se leva et coupa secrètement le pan de la robe de Saül.
  - Literal English review: And the men of David said unto him, Behold the day of which the LORD said unto thee, Behold, I will deliver thine enemy into thine hand, that thou mayest do to him as it shall seem good unto thee. Then David arose, and cut off the skirt of Saul's robe privily.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:6
  - Original French: Et il arriva, après cela, que le cœur de David le reprit de ce qu’il avait coupé le pan [de la robe] de Saül.
  - Literal English review: And it came to pass afterward, that David's heart smote him, because he had cut off Saul's skirt.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:7
  - Original French: Et il dit à ses hommes : Loin de moi, de par l’Éternel, que je fasse une telle chose à mon seigneur, à l’oint de l’Éternel que d’étendre ma main sur lui ; car il est l’oint de l’Éternel.
  - Literal English review: And he said unto his men, The LORD forbid that I should do this thing unto my master, the LORD'S anointed, to stretch forth mine hand against him, seeing he is the anointed of the LORD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:8
  - Original French: Et David retint* ses hommes par ses paroles, et ne leur permit pas de s’élever contre Saül. Et Saül se leva de la caverne, et alla son chemin.
  - Literal English review: So David stayed his servants with these words, and suffered them not to rise against Saul. But Saul rose up out of the cave, and went on his way.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:9
  - Original French: Et après cela, David se leva, et sortit de la caverne, et cria après Saül, disant : Ô roi, mon seigneur ! Et Saül regarda derrière lui, et David s’inclina le visage contre terre et se prosterna.
  - Literal English review: David also arose afterward, and went out of the cave, and cried after Saul, saying, My lord the king. And when Saul looked behind him, David stooped with his face to the earth, and bowed himself.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:10
  - Original French: Et David dit à Saül : Pourquoi écouterais-tu les paroles des hommes qui disent : Voici, David cherche à te faire du mal ?
  - Literal English review: And David said to Saul, Wherefore hearest thou men's words, saying, Behold, David seeketh thy hurt?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:11
  - Original French: Voici, tes yeux ont vu en ce jour que l’Éternel t’a livré aujourd’hui en ma main, dans la caverne. Et on m’a dit de te tuer ; et [mon œil] t’a épargné, et j’ai dit : je n’étendrai point ma main sur mon seigneur, car il est l’oint de l’Éternel.
  - Literal English review: Behold, this day thine eyes have seen how that the LORD had delivered thee to day into mine hand in the cave: and some bade me kill thee: but mine eye spared thee; and I said, I will not put forth mine hand against my lord; for he is the LORD'S anointed.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:12
  - Original French: Et regarde, mon père, regarde le pan de ta robe dans ma main ; car en ce que j’ai coupé le pan de ta robe et ne t’ai point tué sache et vois qu’il n’y a pas de mal en ma main, ni de transgression, et que je n’ai pas péché contre toi ; et toi, tu fais la chasse à mon âme pour la prendre.
  - Literal English review: Moreover, my father, see, yea, see the skirt of thy robe in my hand: for in that I cut off the skirt of thy robe, and killed thee not, know thou and see that there is neither evil nor transgression in mine hand, and I have not sinned against thee; yet thou huntest my soul to take it.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:13
  - Original French: L’Éternel jugera entre moi et toi, et l’Éternel me vengera de toi ; mais ma main ne sera pas sur toi.
  - Literal English review: The LORD judge between me and thee, and the LORD avenge me of thee: but mine hand shall not be upon thee.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:14
  - Original French: Comme dit le proverbe des anciens : Des méchants vient la méchanceté ; mais ma main ne sera pas sur toi.
  - Literal English review: As saith the proverb of the ancients, Wickedness proceedeth from the wicked: but mine hand shall not be upon thee.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:15
  - Original French: Après qui est sorti le roi d’Israël ? Qui poursuis-tu ? Un chien mort, une puce !
  - Literal English review: After whom is the king of Israel come out? after whom dost thou pursue? after a dead dog, after a flea.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:16
  - Original French: Et l’Éternel sera juge, et il jugera entre moi et toi ; et il verra et plaidera ma cause, et me fera droit [en me délivrant] de ta main.
  - Literal English review: The LORD therefore be judge, and judge between me and thee, and see, and plead my cause, and deliver me out of thine hand.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:17
  - Original French: Et lorsque David eut achevé de dire ces paroles à Saül, Saül dit : Est-ce là ta voix, mon fils David ? Et Saül éleva sa voix et pleura.
  - Literal English review: And it came to pass, when David had made an end of speaking these words unto Saul, that Saul said, Is this thy voice, my son David? And Saul lifted up his voice, and wept.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:18
  - Original French: Et il dit à David : Tu es plus juste que moi, car toi tu m’as rendu le bien, et moi je t’ai rendu le mal ;
  - Literal English review: And he said to David, Thou art more righteous than I: for thou hast rewarded me good, whereas I have rewarded thee evil.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:19
  - Original French: et tu as fait connaître aujourd’hui que tu agissais en bien envers moi, en ce que l’Éternel m’avait livré en ta main, et que tu ne m’as pas tué.
  - Literal English review: And thou hast shewed this day how that thou hast dealt well with me: forasmuch as when the LORD had delivered me into thine hand, thou killedst me not.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:20
  - Original French: Et si un homme a trouvé son ennemi, le laissera-t-il aller sain et sauf ? Que l’Éternel te fasse* du bien, en récompense de ce que tu as fait aujourd’hui à mon égard !
  - Literal English review: For if a man find his enemy, will he let him go well away? wherefore the LORD reward thee good for that thou hast done unto me this day.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:21
  - Original French: Et maintenant, voici, je sais que certainement tu régneras, et que le royaume d’Israël sera établi en ta main.
  - Literal English review: And now, behold, I know well that thou shalt surely be king, and that the kingdom of Israel shall be established in thine hand.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:22
  - Original French: Et maintenant, jure-moi par l’Éternel que tu ne retrancheras point ma semence après moi, et que tu n’ôteras* point mon nom de la maison de mon père.
  - Literal English review: Swear now therefore unto me by the LORD, that thou wilt not cut off my seed after me, and that thou wilt not destroy my name out of my father's house.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 1Sam.24:23
  - Original French: Et David le jura à Saül ; et Saül s’en alla dans sa maison ; et David et ses hommes montèrent au lieu fort.
  - Literal English review: And David sware unto Saul. And Saul went home; but David and his men gat them up unto the hold.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`

### Job.38 — JOB_38_41

Confidence: **MEDIUM**. Original KJV and JND Verse records are preserved separately in the JSON report.

#### Affected native KJV Steps

- S01 `Job 38:1-11` — **READY_IDENTITY**; target: 1-11 -> 1-11; Proposed mapping requires human review; it is not an approval or active projection.
- S02 `Job 38:12-24` — **READY_IDENTITY**; target: 12-24 -> 12-24; Proposed mapping requires human review; it is not an approval or active projection.
- S03 `Job 38:25-38` — **READY_IDENTITY**; target: 25-38 -> 25-38; Proposed mapping requires human review; it is not an approval or active projection.
- S04 `Job 38:39-41` — **CROSS_CHAPTER_NOT_PROJECTABLE**; The textual counterpart is outside the source canonical Chapter, so no projection is permitted.

#### Verse correspondence

- KJV Job.38:1 -> Job.38:1, Job.38:2, Job.38:3, Job.38:4, Job.38:5, Job.38:6, Job.38:7, Job.38:8, Job.38:9, Job.38:10, Job.38:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:2 -> Job.38:1, Job.38:2, Job.38:3, Job.38:4, Job.38:5, Job.38:6, Job.38:7, Job.38:8, Job.38:9, Job.38:10, Job.38:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:3 -> Job.38:1, Job.38:2, Job.38:3, Job.38:4, Job.38:5, Job.38:6, Job.38:7, Job.38:8, Job.38:9, Job.38:10, Job.38:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:4 -> Job.38:1, Job.38:2, Job.38:3, Job.38:4, Job.38:5, Job.38:6, Job.38:7, Job.38:8, Job.38:9, Job.38:10, Job.38:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:5 -> Job.38:1, Job.38:2, Job.38:3, Job.38:4, Job.38:5, Job.38:6, Job.38:7, Job.38:8, Job.38:9, Job.38:10, Job.38:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:6 -> Job.38:1, Job.38:2, Job.38:3, Job.38:4, Job.38:5, Job.38:6, Job.38:7, Job.38:8, Job.38:9, Job.38:10, Job.38:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:7 -> Job.38:1, Job.38:2, Job.38:3, Job.38:4, Job.38:5, Job.38:6, Job.38:7, Job.38:8, Job.38:9, Job.38:10, Job.38:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:8 -> Job.38:1, Job.38:2, Job.38:3, Job.38:4, Job.38:5, Job.38:6, Job.38:7, Job.38:8, Job.38:9, Job.38:10, Job.38:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:9 -> Job.38:1, Job.38:2, Job.38:3, Job.38:4, Job.38:5, Job.38:6, Job.38:7, Job.38:8, Job.38:9, Job.38:10, Job.38:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:10 -> Job.38:1, Job.38:2, Job.38:3, Job.38:4, Job.38:5, Job.38:6, Job.38:7, Job.38:8, Job.38:9, Job.38:10, Job.38:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:11 -> Job.38:1, Job.38:2, Job.38:3, Job.38:4, Job.38:5, Job.38:6, Job.38:7, Job.38:8, Job.38:9, Job.38:10, Job.38:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:12 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:13 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:14 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:15 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:16 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:17 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:18 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:19 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:20 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:21 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:22 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:23 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:24 -> Job.38:12, Job.38:13, Job.38:14, Job.38:15, Job.38:16, Job.38:17, Job.38:18, Job.38:19, Job.38:20, Job.38:21, Job.38:22, Job.38:23, Job.38:24; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:25 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:26 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:27 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:28 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:29 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:30 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:31 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:32 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:33 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:34 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:35 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:36 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:37 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:38 -> Job.38:25, Job.38:26, Job.38:27, Job.38:28, Job.38:29, Job.38:30, Job.38:31, Job.38:32, Job.38:33, Job.38:34, Job.38:35, Job.38:36, Job.38:37, Job.38:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.38:39 -> Job.39:1, Job.39:2, Job.39:3; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Job.38:40 -> Job.39:1, Job.39:2, Job.39:3; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Job.38:41 -> Job.39:1, Job.39:2, Job.39:3; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.

#### Verse-separated French and literal English review

- JND Job.38:1
  - Original French: Et l’Éternel répondit à Job du milieu du tourbillon, et dit :
  - Literal English review: Then the LORD answered Job out of the whirlwind, and said,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:2
  - Original French: Qui est celui-ci qui obscurcit le conseil par des discours sans connaissance ?
  - Literal English review: Who is this that darkeneth counsel by words without knowledge?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:3
  - Original French: Ceins tes reins comme un homme, et je t’interrogerai et tu m’instruiras !
  - Literal English review: Gird up now thy loins like a man; for I will demand of thee, and answer thou me.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:4
  - Original French: Où étais-tu quand j’ai fondé la terre ? Déclare-le-moi, si tu as de l’intelligence.
  - Literal English review: Where wast thou when I laid the foundations of the earth? declare, if thou hast understanding.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:5
  - Original French: Qui lui a établi sa mesure, — si tu le sais ? Ou qui a étendu le cordeau sur elle ?
  - Literal English review: Who hath laid the measures thereof, if thou knowest? or who hath stretched the line upon it?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:6
  - Original French: Sur quoi ses bases sont-elles assises*, ou qui a placé sa pierre angulaire,
  - Literal English review: Whereupon are the foundations thereof fastened? or who laid the corner stone thereof;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:7
  - Original French: Quand les étoiles du matin chantaient ensemble, et que tous les fils de Dieu éclataient de joie ?
  - Literal English review: When the morning stars sang together, and all the sons of God shouted for joy?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:8
  - Original French: Et qui a renfermé la mer dans des portes, quand elle rompit [les bornes] et sortit de la matrice,
  - Literal English review: Or who shut up the sea with doors, when it brake forth, as if it had issued out of the womb?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:9
  - Original French: Quand je fis de la nuée son vêtement, et de l’obscurité ses langes ;
  - Literal English review: When I made the cloud the garment thereof, and thick darkness a swaddlingband for it,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:10
  - Original French: Quand je lui découpai ses limites et lui mis des barres et des portes,
  - Literal English review: And brake up for it my decreed place, and set bars and doors,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:11
  - Original French: Et que je dis : Tu viendras jusqu’ici et tu n’iras pas plus loin, et ici s’arrêtera l’orgueil de tes flots ?
  - Literal English review: And said, Hitherto shalt thou come, but no further: and here shall thy proud waves be stayed?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:12
  - Original French: As-tu, de ta vie*, commandé au matin ? As-tu montré à l’aube du jour sa place,
  - Literal English review: Hast thou commanded the morning since thy days; and caused the dayspring to know his place;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:13
  - Original French: Pour qu’elle saisisse les bords de la terre, et que les méchants en soient secoués ?
  - Literal English review: That it might take hold of the ends of the earth, that the wicked might be shaken out of it?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:14
  - Original French: Elle* se change comme l’argile d’un sceau, et [toutes choses] se présentent parées comme d’un vêtement ;
  - Literal English review: It is turned as clay to the seal; and they stand as a garment.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:15
  - Original French: Et leur lumière* est ôtée aux méchants, et le bras levé est cassé.
  - Literal English review: And from the wicked their light is withholden, and the high arm shall be broken.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:16
  - Original French: Es-tu allé aux sources de la mer, et t’es-tu promené dans les profondeurs de l’abîme ?
  - Literal English review: Hast thou entered into the springs of the sea? or hast thou walked in the search of the depth?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:17
  - Original French: Les portes de la mort se sont-elles découvertes à toi ? Et as-tu vu les portes de l’ombre de la mort ?
  - Literal English review: Have the gates of death been opened unto thee? or hast thou seen the doors of the shadow of death?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:18
  - Original French: Ton regard a-t-il pénétré jusque dans les vastes espaces de la terre ? Dis-le, si tu connais tout cela.
  - Literal English review: Hast thou perceived the breadth of the earth? declare if thou knowest it all.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:19
  - Original French: Où est le chemin vers le séjour de la lumière ? et les ténèbres, où est leur place ?
  - Literal English review: Where is the way where light dwelleth? and as for darkness, where is the place thereof,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:20
  - Original French: Pour que tu les prennes à leur limite, et que tu connaisses les sentiers de leur maison ?
  - Literal English review: That thou shouldest take it to the bound thereof, and that thou shouldest know the paths to the house thereof?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:21
  - Original French: Tu le sais, car tu étais né alors, et le nombre de tes jours est grand !
  - Literal English review: Knowest thou it, because thou wast then born? or because the number of thy days is great?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:22
  - Original French: Es-tu allé aux trésors de la neige, et as-tu vu les trésors de la grêle,
  - Literal English review: Hast thou entered into the treasures of the snow? or hast thou seen the treasures of the hail,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:23
  - Original French: Que j’ai mis en réserve pour le temps de la détresse, pour le jour du combat et de la guerre ?
  - Literal English review: Which I have reserved against the time of trouble, against the day of battle and war?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:24
  - Original French: Par quel chemin se distribue la lumière, et le vent d’orient se répand-il sur la terre ?
  - Literal English review: By what way is the light parted, which scattereth the east wind upon the earth?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:25
  - Original French: Qui a découpé des canaux aux torrents de pluie, et un chemin à l’éclair des tonnerres,
  - Literal English review: Who hath divided a watercourse for the overflowing of waters, or a way for the lightning of thunder;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:26
  - Original French: Pour faire pleuvoir sur une terre où il n’y a personne, sur le désert où il n’y a pas d’hommes ;
  - Literal English review: To cause it to rain on the earth, where no man is; on the wilderness, wherein there is no man;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:27
  - Original French: Pour rassasier les lieux désolés et déserts, pour faire germer les pousses de l’herbe ?
  - Literal English review: To satisfy the desolate and waste ground; and to cause the bud of the tender herb to spring forth?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:28
  - Original French: La pluie a-t-elle un père ? ou qui engendre les gouttes de la rosée ?
  - Literal English review: Hath the rain a father? or who hath begotten the drops of dew?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:29
  - Original French: Du sein de qui sort la glace ? et le frimas des cieux, qui l’enfante ?
  - Literal English review: Out of whose womb came the ice? and the hoary frost of heaven, who hath gendered it?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:30
  - Original French: Devenues pierre, les eaux se cachent, et la surface de l’abîme se prend.
  - Literal English review: The waters are hid as with a stone, and the face of the deep is frozen.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:31
  - Original French: Peux-tu serrer les liens des Pléiades, ou détacher les cordes d’Orion ?
  - Literal English review: Canst thou bind the sweet influences of Pleiades, or loose the bands of Orion?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:32
  - Original French: Fais-tu sortir les signes du zodiaque en leurs saisons, et mènes-tu la grande Ourse avec ses filles* ?
  - Literal English review: Canst thou bring forth Mazzaroth in his season? or canst thou guide Arcturus with his sons?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:33
  - Original French: Connais-tu les lois des cieux, ou établis-tu leur empire sur la terre ?
  - Literal English review: Knowest thou the ordinances of heaven? canst thou set the dominion thereof in the earth?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:34
  - Original French: Peux-tu élever ta voix vers les nuages, en sorte que des torrents d’eau te couvrent ?
  - Literal English review: Canst thou lift up thy voice to the clouds, that abundance of waters may cover thee?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:35
  - Original French: As-tu lancé la foudre, en sorte qu’elle soit allée et t’ait dit : Me voici ?
  - Literal English review: Canst thou send lightnings, that they may go, and say unto thee, Here we are?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:36
  - Original French: Qui a mis la sagesse dans les reins, ou qui donna l’intelligence à l’esprit ?
  - Literal English review: Who hath put wisdom in the inward parts? or who hath given understanding to the heart?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:37
  - Original French: Qui a compté les nuages dans [sa] sagesse ? et qui verse les outres des cieux,
  - Literal English review: Who can number the clouds in wisdom? or who can stay the bottles of heaven,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:38
  - Original French: Quand la poussière coule comme du métal en fusion et que les mottes se soudent entre elles ?
  - Literal English review: When the dust groweth into hardness, and the clods cleave fast together?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:1
  - Original French: Est-ce toi qui chasses la proie pour la lionne, et qui rassasies l’appétit des lionceaux,
  - Literal English review: Wilt thou hunt the prey for the lion? or fill the appetite of the young lions,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:2
  - Original French: Quand ils sont couchés dans leurs tanières [et] se tiennent aux aguets dans leur fourré ?
  - Literal English review: When they couch in their dens, and abide in the covert to lie in wait?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:3
  - Original French: Qui prépare au corbeau sa pâture quand ses petits crient à *Dieu [et] qu’ils errent sans nourriture ?
  - Literal English review: Who provideth for the raven his food? when his young ones cry unto God, they wander for lack of meat.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:4
  - Original French: Sais-tu le temps où mettent bas les bouquetins* des rochers ? As-tu observé les douleurs des biches ?
  - Literal English review: Knowest thou the time when the wild goats of the rock bring forth? or canst thou mark when the hinds do calve?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:5
  - Original French: As-tu compté les mois qu’elles accomplissent, et connais-tu le temps où elles mettent bas ?
  - Literal English review: Canst thou number the months that they fulfil? or knowest thou the time when they bring forth?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:6
  - Original French: Elles se courbent, elles enfantent leur portée, elles se délivrent de leurs douleurs.
  - Literal English review: They bow themselves, they bring forth their young ones, they cast out their sorrows.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:7
  - Original French: Leurs petits deviennent forts, ils grandissent dans les champs*, ils s’en vont et ne reviennent pas à elles.
  - Literal English review: Their young ones are in good liking, they grow up with corn; they go forth, and return not unto them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:8
  - Original French: Qui a lâché* l’âne sauvage ? qui a délié les liens de l’onagre,
  - Literal English review: Who hath sent out the wild ass free? or who hath loosed the bands of the wild ass?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:9
  - Original French: Auquel j’ai donné le désert pour maison, et la terre salée pour demeure ?
  - Literal English review: Whose house I have made the wilderness, and the barren land his dwellings.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:10
  - Original French: Il se rit du tumulte de la ville, il n’entend pas le cri du conducteur.
  - Literal English review: He scorneth the multitude of the city, neither regardeth he the crying of the driver.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:11
  - Original French: Il parcourt les montagnes pour trouver sa pâture, et il est en quête de tout ce qui est vert.
  - Literal English review: The range of the mountains is his pasture, and he searcheth after every green thing.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:12
  - Original French: Le buffle* voudra-t-il être à ton service ? passera-t-il la nuit auprès de ta crèche ?
  - Literal English review: Will the unicorn be willing to serve thee, or abide by thy crib?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:13
  - Original French: Attacheras-tu le buffle par sa corde dans le sillon ? Hersera-t-il les vallées après toi ?
  - Literal English review: Canst thou bind the unicorn with his band in the furrow? or will he harrow the valleys after thee?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:14
  - Original French: Auras-tu confiance en lui, parce que sa force est grande, et lui abandonneras-tu ton labeur ?
  - Literal English review: Wilt thou trust him, because his strength is great? or wilt thou leave thy labour to him?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:15
  - Original French: Te fieras-tu à lui pour rentrer ce que tu as semé, et rassemblera-t-il [le blé] dans ton aire ?
  - Literal English review: Wilt thou believe him, that he will bring home thy seed, and gather it into thy barn?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:16
  - Original French: L’aile de l’autruche bat joyeusement : ce sont les plumes et le plumage de la cigogne ;
  - Literal English review: Gavest thou the goodly wings unto the peacocks? or wings and feathers unto the ostrich?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:17
  - Original French: Toutefois elle abandonne ses œufs à la terre et les chauffe sur la poussière,
  - Literal English review: Which leaveth her eggs in the earth, and warmeth them in dust,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:18
  - Original French: Et elle oublie que le pied peut les écraser et la bête des champs les fouler ;
  - Literal English review: And forgetteth that the foot may crush them, or that the wild beast may break them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:19
  - Original French: Elle est dure avec ses petits comme s’ils n’étaient pas à elle ; son labeur est vain, sans qu’elle s’en émeuve.
  - Literal English review: She is hardened against her young ones, as though they were not hers: her labour is in vain without fear;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:20
  - Original French: Car #Dieu l’a privée de* sagesse, et ne lui a pas départi l’intelligence.
  - Literal English review: Because God hath deprived her of wisdom, neither hath he imparted to her understanding.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:21
  - Original French: Quand elle s’enlève, elle se moque du cheval et de celui qui le monte.
  - Literal English review: What time she lifteth up herself on high, she scorneth the horse and his rider.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:22
  - Original French: Est-ce toi qui as donné au cheval sa force ? Est-ce toi qui as revêtu son cou d’une crinière flottante* ?
  - Literal English review: Hast thou given the horse strength? hast thou clothed his neck with thunder?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:23
  - Original French: Est-ce toi qui le fais bondir comme la sauterelle ? Son ronflement magnifique est terrible.
  - Literal English review: Canst thou make him afraid as a grasshopper? the glory of his nostrils is terrible.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:24
  - Original French: Il creuse [le sol] dans la plaine et se réjouit de sa force ; il sort à la rencontre des armes ;
  - Literal English review: He paweth in the valley, and rejoiceth in his strength: he goeth on to meet the armed men.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:25
  - Original French: Il se rit de la frayeur et ne s’épouvante pas, et il ne se tourne pas devant l’épée.
  - Literal English review: He mocketh at fear, and is not affrighted; neither turneth he back from the sword.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:26
  - Original French: Sur lui retentit le carquois, brillent la lance et le javelot.
  - Literal English review: The quiver rattleth against him, the glittering spear and the shield.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:27
  - Original French: Frémissant et agité, il dévore le sol, et ne peut se contenir quand sonne la trompette.
  - Literal English review: He swalloweth the ground with fierceness and rage: neither believeth he that it is the sound of the trumpet.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:28
  - Original French: Au bruit de la trompette, il dit : Ha ! ha ! et de loin il flaire la bataille, le tonnerre des chefs et le tumulte.
  - Literal English review: He saith among the trumpets, Ha, ha; and he smelleth the battle afar off, the thunder of the captains, and the shouting.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:29
  - Original French: Est-ce par ton intelligence que l’épervier prend son essor et qu’il étend ses ailes vers le midi ?
  - Literal English review: Doth the hawk fly by thy wisdom, and stretch her wings toward the south?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:30
  - Original French: Est-ce à ta parole* que l’aigle s’élève et qu’il bâtit haut son aire ?
  - Literal English review: Doth the eagle mount up at thy command, and make her nest on high?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:31
  - Original French: Il demeure dans les rochers et y fait son habitation, sur la dent du rocher et sur les hautes cimes.
  - Literal English review: She dwelleth and abideth on the rock, upon the crag of the rock, and the strong place.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:32
  - Original French: De là il épie sa nourriture, ses yeux regardent dans le lointain.
  - Literal English review: From thence she seeketh the prey, and her eyes behold afar off.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:33
  - Original French: Ses petits sucent le sang, et là où sont les tués, là il est.
  - Literal English review: Her young ones also suck up blood: and where the slain are, there is she.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:34
  - Original French: Et l’Éternel répondit à Job et dit :
  - Literal English review: Moreover the LORD answered Job, and said,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:35
  - Original French: Celui qui conteste avec le Tout-puissant l’instruira-t-il ? Celui qui reprend Dieu, qu’il réponde à cela !
  - Literal English review: Shall he that contendeth with the Almighty instruct him? he that reproveth God, let him answer it.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:36
  - Original French: Et Job répondit à l’Éternel, et dit :
  - Literal English review: Then Job answered the LORD, and said,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:37
  - Original French: Voici, je suis une créature de rien, que te répliquerai-je ? Je mettrai ma main sur ma bouche.
  - Literal English review: Behold, I am vile; what shall I answer thee? I will lay mine hand upon my mouth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:38
  - Original French: J’ai parlé une fois, et je ne répondrai plus ; et deux fois, et je n’ajouterai rien.
  - Literal English review: Once have I spoken; but I will not answer: yea, twice; but I will proceed no further.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:1
  - Original French: Et l’Éternel répondit à Job du milieu du tourbillon et dit :
  - Literal English review: Then answered the LORD unto Job out of the whirlwind, and said,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:2
  - Original French: Ceins tes reins comme un homme ; je t’interrogerai, et tu m’instruiras !
  - Literal English review: Gird up thy loins now like a man: I will demand of thee, and declare thou unto me.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:3
  - Original French: Veux-tu donc anéantir mon jugement ? Me démontreras-tu inique afin de te justifier ?
  - Literal English review: Wilt thou also disannul my judgment? wilt thou condemn me, that thou mayest be righteous?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:4
  - Original French: As-tu un bras comme *Dieu et tonneras-tu de ta voix comme lui ?
  - Literal English review: Hast thou an arm like God? or canst thou thunder with a voice like him?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:5
  - Original French: Pare-toi, je te prie, de grandeur et de magnificence ; revêts-toi de majesté et de gloire !
  - Literal English review: Deck thyself now with majesty and excellency; and array thyself with glory and beauty.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:6
  - Original French: Répands les fureurs de ta colère, et regarde tout ce qui* s’élève et abaisse-le ;
  - Literal English review: Cast abroad the rage of thy wrath: and behold every one that is proud, and abase him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:7
  - Original French: Regarde tout ce qui* s’élève [et] humilie-le, et écrase sur place les méchants ;
  - Literal English review: Look on every one that is proud, and bring him low; and tread down the wicked in their place.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:8
  - Original French: Cache-les ensemble dans la poussière, lie leurs faces dans un lieu caché :
  - Literal English review: Hide them in the dust together; and bind their faces in secret.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:9
  - Original French: Alors moi aussi je te célébrerai, parce que ta droite te sauve !
  - Literal English review: Then will I also confess unto thee that thine own right hand can save thee.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:10
  - Original French: Vois le béhémoth*, que j’ai fait avec toi : il mange l’herbe comme le bœuf.
  - Literal English review: Behold now behemoth, which I made with thee; he eateth grass as an ox.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:11
  - Original French: Regarde donc : sa force est dans ses reins, et sa puissance dans les muscles de son ventre.
  - Literal English review: Lo now, his strength is in his loins, and his force is in the navel of his belly.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:12
  - Original French: Il courbe sa queue comme un cèdre ; les nerfs de sa cuisse sont entrelacés ;
  - Literal English review: He moveth his tail like a cedar: the sinews of his stones are wrapped together.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:13
  - Original French: Ses os sont des tubes d’airain, ses membres sont des barres de fer !
  - Literal English review: His bones are as strong pieces of brass; his bones are like bars of iron.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:14
  - Original French: Il est la première des voies de *Dieu : celui qui l’a fait lui a fourni son épée.
  - Literal English review: He is the chief of the ways of God: he that made him can make his sword to approach unto him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:15
  - Original French: Car les montagnes lui apportent [sa] pâture, là où se jouent toutes les bêtes des champs.
  - Literal English review: Surely the mountains bring him forth food, where all the beasts of the field play.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:16
  - Original French: Il se couche sous les lotus dans une retraite de roseaux et de marécages ;
  - Literal English review: He lieth under the shady trees, in the covert of the reed, and fens.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:17
  - Original French: Les lotus le couvrent de leur ombre, les saules de la rivière l’environnent.
  - Literal English review: The shady trees cover him with their shadow; the willows of the brook compass him about.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:18
  - Original French: Voici, que le fleuve déborde avec violence, il ne se précipite pas ; il est plein d’assurance si un Jourdain se jette contre sa gueule.
  - Literal English review: Behold, he drinketh up a river, and hasteth not: he trusteth that he can draw up Jordan into his mouth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:19
  - Original French: Le prendra-t-on en face ? Lui percera-t-on le nez dans une trappe ?
  - Literal English review: He taketh it with his eyes: his nose pierceth through snares.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:20
  - Original French: Tireras-tu le léviathan* avec un hameçon, et avec une corde lui feras-tu y enfoncer sa langue** ?
  - Literal English review: Canst thou draw out leviathan with an hook? or his tongue with a cord which thou lettest down?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:21
  - Original French: Lui mettras-tu un jonc dans le nez, et lui perceras-tu la mâchoire avec un crochet ?
  - Literal English review: Canst thou put an hook into his nose? or bore his jaw through with a thorn?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:22
  - Original French: Te fera-t-il beaucoup de supplications, ou te dira-t-il des choses douces ?
  - Literal English review: Will he make many supplications unto thee? will he speak soft words unto thee?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:23
  - Original French: Fera-t-il une alliance avec toi ? Le prendras-tu comme serviteur à toujours ?
  - Literal English review: Will he make a covenant with thee? wilt thou take him for a servant for ever?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:24
  - Original French: Joueras-tu avec lui comme avec un oiseau, et l’attacheras-tu pour tes jeunes filles ?
  - Literal English review: Wilt thou play with him as with a bird? or wilt thou bind him for thy maidens?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:25
  - Original French: Des associés* feront-ils trafic de lui ? Le partageront-ils entre des marchands ?
  - Literal English review: Shall the companions make a banquet of him? shall they part him among the merchants?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:26
  - Original French: Rempliras-tu sa peau de dards, et sa tête de harpons à poissons ?
  - Literal English review: Canst thou fill his skin with barbed irons? or his head with fish spears?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:27
  - Original French: Mets ta main sur lui : souviens-toi de la bataille, — n’y reviens pas !
  - Literal English review: Lay thine hand upon him, remember the battle, do no more.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:1
  - Original French: Voici, on est déçu dans son attente ; même à sa vue, n’est-on pas terrassé ? Nul n’est assez hardi pour le réveiller ; et qui est celui qui se présentera devant moi ?
  - Literal English review: Behold, the hope of him is in vain: shall not one be cast down even at the sight of him? None is so fierce that dare stir him up: who then is able to stand before me?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:2
  - Original French: Qui m’a prévenu, et je lui rendrai ? Tout ce qui est sous les cieux est à moi.
  - Literal English review: Who hath prevented me, that I should repay him? whatsoever is under the whole heaven is mine.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:3
  - Original French: Je ne me tairai pas sur ses membres, sur ce qui concerne ses forces et sur la beauté de sa structure.
  - Literal English review: I will not conceal his parts, nor his power, nor his comely proportion.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:4
  - Original French: Qui a mis à découvert le dessus de son vêtement ? Qui pénétrera dans sa double mâchoire* ?
  - Literal English review: Who can discover the face of his garment? or who can come to him with his double bridle?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:5
  - Original French: Qui ouvrira les portes de son museau ? Autour de ses dents est la terreur !
  - Literal English review: Who can open the doors of his face? his teeth are terrible round about.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:6
  - Original French: Il est magnifique par la force* de ses boucliers étroitement unis comme par un sceau,
  - Literal English review: His scales are his pride, shut up together as with a close seal.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:7
  - Original French: L’un touche à l’autre, et le vent ne pénétrerait pas entre eux ;
  - Literal English review: One is so near to another, that no air can come between them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:8
  - Original French: L’un est attaché à l’autre, ils se tiennent et ne se séparent pas.
  - Literal English review: They are joined one to another, they stick together, that they cannot be sundered.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:9
  - Original French: Ses éternuements font jaillir la lumière, et ses yeux sont comme les paupières de l’aurore.
  - Literal English review: By his neesings a light doth shine, and his eyes are like the eyelids of the morning.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:10
  - Original French: Des flammes sortent de sa gueule ; des étincelles de feu s’en échappent ;
  - Literal English review: Out of his mouth go burning lamps, and sparks of fire leap out.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:11
  - Original French: Une fumée sort de ses narines comme d’un pot qui bouillonne, comme d’une chaudière ardente ;
  - Literal English review: Out of his nostrils goeth smoke, as out of a seething pot or caldron.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:12
  - Original French: Son souffle allumerait des charbons, et une flamme sort de sa gueule.
  - Literal English review: His breath kindleth coals, and a flame goeth out of his mouth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:13
  - Original French: Dans son cou loge la force, et la frayeur danse devant lui.
  - Literal English review: In his neck remaineth strength, and sorrow is turned into joy before him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:14
  - Original French: Les plis de sa chair adhèrent ensemble : coulés sur lui, ils ne bougent pas ;
  - Literal English review: The flakes of his flesh are joined together: they are firm in themselves; they cannot be moved.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:15
  - Original French: Son cœur est dur* comme une pierre, dur* comme la meule inférieure.
  - Literal English review: His heart is as firm as a stone; yea, as hard as a piece of the nether millstone.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:16
  - Original French: Quand il se lève, les forts ont peur, ils s’enfuient saisis d’épouvante.
  - Literal English review: When he raiseth up himself, the mighty are afraid: by reason of breakings they purify themselves.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:17
  - Original French: Quand on l’atteint de l’épée, elle n’a aucun effet, ni la lance, ni le dard, ni la cuirasse*.
  - Literal English review: The sword of him that layeth at him cannot hold: the spear, the dart, nor the habergeon.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:18
  - Original French: Il estime le fer comme de la paille, l’airain comme du bois vermoulu.
  - Literal English review: He esteemeth iron as straw, and brass as rotten wood.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:19
  - Original French: La flèche* ne le met pas en fuite ; les pierres de fronde se changent pour lui en du chaume.
  - Literal English review: The arrow cannot make him flee: slingstones are turned with him into stubble.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:20
  - Original French: Il estime la massue comme du chaume, et il se rit du bruit du javelot.
  - Literal English review: Darts are counted as stubble: he laugheth at the shaking of a spear.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:21
  - Original French: Sous lui sont des tessons pointus ; il étend une herse sur la vase.
  - Literal English review: Sharp stones are under him: he spreadeth sharp pointed things upon the mire.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:22
  - Original French: Il fait bouillonner l’eau profonde comme une marmite, il fait de la mer comme un pot d’onguent ;
  - Literal English review: He maketh the deep to boil like a pot: he maketh the sea like a pot of ointment.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:23
  - Original French: Il fait briller après lui [son] sillage ; on prendrait l’abîme pour des cheveux gris.
  - Literal English review: He maketh a path to shine after him; one would think the deep to be hoary.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:24
  - Original French: Il n’a pas son semblable sur la terre : il a été fait pour être sans peur.
  - Literal English review: Upon earth there is not his like, who is made without fear.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:25
  - Original French: Il regarde tout ce qui est élevé ; il est roi sur tous les fiers animaux*.
  - Literal English review: He beholdeth all high things: he is a king over all the children of pride.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`

### Job.41 — JOB_38_41

Confidence: **MEDIUM**. Original KJV and JND Verse records are preserved separately in the JSON report.

#### Affected native KJV Steps

- S01 `Job 41:1-11` — **CROSS_CHAPTER_NOT_PROJECTABLE**; The textual counterpart is outside the source canonical Chapter, so no projection is permitted.
- S02 `Job 41:12-24` — **READY_EXPLICIT_ONE_TO_ONE**; target: 12-24 -> 3-15; Proposed mapping requires human review; it is not an approval or active projection.
- S03 `Job 41:25-34` — **READY_EXPLICIT_ONE_TO_ONE**; target: 25-34 -> 16-25; Proposed mapping requires human review; it is not an approval or active projection.

#### Verse correspondence

- KJV Job.41:1 -> Job.40:20, Job.40:21, Job.40:22, Job.40:23, Job.40:24, Job.40:25, Job.40:26, Job.40:27; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Job.41:2 -> Job.40:20, Job.40:21, Job.40:22, Job.40:23, Job.40:24, Job.40:25, Job.40:26, Job.40:27; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Job.41:3 -> Job.40:20, Job.40:21, Job.40:22, Job.40:23, Job.40:24, Job.40:25, Job.40:26, Job.40:27; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Job.41:4 -> Job.40:20, Job.40:21, Job.40:22, Job.40:23, Job.40:24, Job.40:25, Job.40:26, Job.40:27; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Job.41:5 -> Job.40:20, Job.40:21, Job.40:22, Job.40:23, Job.40:24, Job.40:25, Job.40:26, Job.40:27; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Job.41:6 -> Job.40:20, Job.40:21, Job.40:22, Job.40:23, Job.40:24, Job.40:25, Job.40:26, Job.40:27; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Job.41:7 -> Job.40:20, Job.40:21, Job.40:22, Job.40:23, Job.40:24, Job.40:25, Job.40:26, Job.40:27; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Job.41:8 -> Job.40:20, Job.40:21, Job.40:22, Job.40:23, Job.40:24, Job.40:25, Job.40:26, Job.40:27; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Job.41:9 -> Job.41:1; relation: MULTIPLE_KJV_TO_ONE_JND; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV Job.41:10 -> Job.41:1; relation: MULTIPLE_KJV_TO_ONE_JND; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV Job.41:11 -> Job.41:2; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: forbidden; Clause review supports this verse-level correspondence.
- KJV Job.41:12 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:13 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:14 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:15 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:16 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:17 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:18 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:19 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:20 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:21 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:22 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:23 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:24 -> Job.41:3, Job.41:4, Job.41:5, Job.41:6, Job.41:7, Job.41:8, Job.41:9, Job.41:10, Job.41:11, Job.41:12, Job.41:13, Job.41:14, Job.41:15; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:25 -> Job.41:16, Job.41:17, Job.41:18, Job.41:19, Job.41:20, Job.41:21, Job.41:22, Job.41:23, Job.41:24, Job.41:25; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:26 -> Job.41:16, Job.41:17, Job.41:18, Job.41:19, Job.41:20, Job.41:21, Job.41:22, Job.41:23, Job.41:24, Job.41:25; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:27 -> Job.41:16, Job.41:17, Job.41:18, Job.41:19, Job.41:20, Job.41:21, Job.41:22, Job.41:23, Job.41:24, Job.41:25; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:28 -> Job.41:16, Job.41:17, Job.41:18, Job.41:19, Job.41:20, Job.41:21, Job.41:22, Job.41:23, Job.41:24, Job.41:25; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:29 -> Job.41:16, Job.41:17, Job.41:18, Job.41:19, Job.41:20, Job.41:21, Job.41:22, Job.41:23, Job.41:24, Job.41:25; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:30 -> Job.41:16, Job.41:17, Job.41:18, Job.41:19, Job.41:20, Job.41:21, Job.41:22, Job.41:23, Job.41:24, Job.41:25; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:31 -> Job.41:16, Job.41:17, Job.41:18, Job.41:19, Job.41:20, Job.41:21, Job.41:22, Job.41:23, Job.41:24, Job.41:25; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:32 -> Job.41:16, Job.41:17, Job.41:18, Job.41:19, Job.41:20, Job.41:21, Job.41:22, Job.41:23, Job.41:24, Job.41:25; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:33 -> Job.41:16, Job.41:17, Job.41:18, Job.41:19, Job.41:20, Job.41:21, Job.41:22, Job.41:23, Job.41:24, Job.41:25; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Job.41:34 -> Job.41:16, Job.41:17, Job.41:18, Job.41:19, Job.41:20, Job.41:21, Job.41:22, Job.41:23, Job.41:24, Job.41:25; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.

#### Verse-separated French and literal English review

- JND Job.38:1
  - Original French: Et l’Éternel répondit à Job du milieu du tourbillon, et dit :
  - Literal English review: Then the LORD answered Job out of the whirlwind, and said,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:2
  - Original French: Qui est celui-ci qui obscurcit le conseil par des discours sans connaissance ?
  - Literal English review: Who is this that darkeneth counsel by words without knowledge?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:3
  - Original French: Ceins tes reins comme un homme, et je t’interrogerai et tu m’instruiras !
  - Literal English review: Gird up now thy loins like a man; for I will demand of thee, and answer thou me.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:4
  - Original French: Où étais-tu quand j’ai fondé la terre ? Déclare-le-moi, si tu as de l’intelligence.
  - Literal English review: Where wast thou when I laid the foundations of the earth? declare, if thou hast understanding.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:5
  - Original French: Qui lui a établi sa mesure, — si tu le sais ? Ou qui a étendu le cordeau sur elle ?
  - Literal English review: Who hath laid the measures thereof, if thou knowest? or who hath stretched the line upon it?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:6
  - Original French: Sur quoi ses bases sont-elles assises*, ou qui a placé sa pierre angulaire,
  - Literal English review: Whereupon are the foundations thereof fastened? or who laid the corner stone thereof;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:7
  - Original French: Quand les étoiles du matin chantaient ensemble, et que tous les fils de Dieu éclataient de joie ?
  - Literal English review: When the morning stars sang together, and all the sons of God shouted for joy?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:8
  - Original French: Et qui a renfermé la mer dans des portes, quand elle rompit [les bornes] et sortit de la matrice,
  - Literal English review: Or who shut up the sea with doors, when it brake forth, as if it had issued out of the womb?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:9
  - Original French: Quand je fis de la nuée son vêtement, et de l’obscurité ses langes ;
  - Literal English review: When I made the cloud the garment thereof, and thick darkness a swaddlingband for it,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:10
  - Original French: Quand je lui découpai ses limites et lui mis des barres et des portes,
  - Literal English review: And brake up for it my decreed place, and set bars and doors,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:11
  - Original French: Et que je dis : Tu viendras jusqu’ici et tu n’iras pas plus loin, et ici s’arrêtera l’orgueil de tes flots ?
  - Literal English review: And said, Hitherto shalt thou come, but no further: and here shall thy proud waves be stayed?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:12
  - Original French: As-tu, de ta vie*, commandé au matin ? As-tu montré à l’aube du jour sa place,
  - Literal English review: Hast thou commanded the morning since thy days; and caused the dayspring to know his place;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:13
  - Original French: Pour qu’elle saisisse les bords de la terre, et que les méchants en soient secoués ?
  - Literal English review: That it might take hold of the ends of the earth, that the wicked might be shaken out of it?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:14
  - Original French: Elle* se change comme l’argile d’un sceau, et [toutes choses] se présentent parées comme d’un vêtement ;
  - Literal English review: It is turned as clay to the seal; and they stand as a garment.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:15
  - Original French: Et leur lumière* est ôtée aux méchants, et le bras levé est cassé.
  - Literal English review: And from the wicked their light is withholden, and the high arm shall be broken.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:16
  - Original French: Es-tu allé aux sources de la mer, et t’es-tu promené dans les profondeurs de l’abîme ?
  - Literal English review: Hast thou entered into the springs of the sea? or hast thou walked in the search of the depth?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:17
  - Original French: Les portes de la mort se sont-elles découvertes à toi ? Et as-tu vu les portes de l’ombre de la mort ?
  - Literal English review: Have the gates of death been opened unto thee? or hast thou seen the doors of the shadow of death?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:18
  - Original French: Ton regard a-t-il pénétré jusque dans les vastes espaces de la terre ? Dis-le, si tu connais tout cela.
  - Literal English review: Hast thou perceived the breadth of the earth? declare if thou knowest it all.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:19
  - Original French: Où est le chemin vers le séjour de la lumière ? et les ténèbres, où est leur place ?
  - Literal English review: Where is the way where light dwelleth? and as for darkness, where is the place thereof,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:20
  - Original French: Pour que tu les prennes à leur limite, et que tu connaisses les sentiers de leur maison ?
  - Literal English review: That thou shouldest take it to the bound thereof, and that thou shouldest know the paths to the house thereof?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:21
  - Original French: Tu le sais, car tu étais né alors, et le nombre de tes jours est grand !
  - Literal English review: Knowest thou it, because thou wast then born? or because the number of thy days is great?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:22
  - Original French: Es-tu allé aux trésors de la neige, et as-tu vu les trésors de la grêle,
  - Literal English review: Hast thou entered into the treasures of the snow? or hast thou seen the treasures of the hail,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:23
  - Original French: Que j’ai mis en réserve pour le temps de la détresse, pour le jour du combat et de la guerre ?
  - Literal English review: Which I have reserved against the time of trouble, against the day of battle and war?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:24
  - Original French: Par quel chemin se distribue la lumière, et le vent d’orient se répand-il sur la terre ?
  - Literal English review: By what way is the light parted, which scattereth the east wind upon the earth?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:25
  - Original French: Qui a découpé des canaux aux torrents de pluie, et un chemin à l’éclair des tonnerres,
  - Literal English review: Who hath divided a watercourse for the overflowing of waters, or a way for the lightning of thunder;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:26
  - Original French: Pour faire pleuvoir sur une terre où il n’y a personne, sur le désert où il n’y a pas d’hommes ;
  - Literal English review: To cause it to rain on the earth, where no man is; on the wilderness, wherein there is no man;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:27
  - Original French: Pour rassasier les lieux désolés et déserts, pour faire germer les pousses de l’herbe ?
  - Literal English review: To satisfy the desolate and waste ground; and to cause the bud of the tender herb to spring forth?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:28
  - Original French: La pluie a-t-elle un père ? ou qui engendre les gouttes de la rosée ?
  - Literal English review: Hath the rain a father? or who hath begotten the drops of dew?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:29
  - Original French: Du sein de qui sort la glace ? et le frimas des cieux, qui l’enfante ?
  - Literal English review: Out of whose womb came the ice? and the hoary frost of heaven, who hath gendered it?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:30
  - Original French: Devenues pierre, les eaux se cachent, et la surface de l’abîme se prend.
  - Literal English review: The waters are hid as with a stone, and the face of the deep is frozen.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:31
  - Original French: Peux-tu serrer les liens des Pléiades, ou détacher les cordes d’Orion ?
  - Literal English review: Canst thou bind the sweet influences of Pleiades, or loose the bands of Orion?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:32
  - Original French: Fais-tu sortir les signes du zodiaque en leurs saisons, et mènes-tu la grande Ourse avec ses filles* ?
  - Literal English review: Canst thou bring forth Mazzaroth in his season? or canst thou guide Arcturus with his sons?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:33
  - Original French: Connais-tu les lois des cieux, ou établis-tu leur empire sur la terre ?
  - Literal English review: Knowest thou the ordinances of heaven? canst thou set the dominion thereof in the earth?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:34
  - Original French: Peux-tu élever ta voix vers les nuages, en sorte que des torrents d’eau te couvrent ?
  - Literal English review: Canst thou lift up thy voice to the clouds, that abundance of waters may cover thee?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:35
  - Original French: As-tu lancé la foudre, en sorte qu’elle soit allée et t’ait dit : Me voici ?
  - Literal English review: Canst thou send lightnings, that they may go, and say unto thee, Here we are?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:36
  - Original French: Qui a mis la sagesse dans les reins, ou qui donna l’intelligence à l’esprit ?
  - Literal English review: Who hath put wisdom in the inward parts? or who hath given understanding to the heart?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:37
  - Original French: Qui a compté les nuages dans [sa] sagesse ? et qui verse les outres des cieux,
  - Literal English review: Who can number the clouds in wisdom? or who can stay the bottles of heaven,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.38:38
  - Original French: Quand la poussière coule comme du métal en fusion et que les mottes se soudent entre elles ?
  - Literal English review: When the dust groweth into hardness, and the clods cleave fast together?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:1
  - Original French: Est-ce toi qui chasses la proie pour la lionne, et qui rassasies l’appétit des lionceaux,
  - Literal English review: Wilt thou hunt the prey for the lion? or fill the appetite of the young lions,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:2
  - Original French: Quand ils sont couchés dans leurs tanières [et] se tiennent aux aguets dans leur fourré ?
  - Literal English review: When they couch in their dens, and abide in the covert to lie in wait?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:3
  - Original French: Qui prépare au corbeau sa pâture quand ses petits crient à *Dieu [et] qu’ils errent sans nourriture ?
  - Literal English review: Who provideth for the raven his food? when his young ones cry unto God, they wander for lack of meat.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:4
  - Original French: Sais-tu le temps où mettent bas les bouquetins* des rochers ? As-tu observé les douleurs des biches ?
  - Literal English review: Knowest thou the time when the wild goats of the rock bring forth? or canst thou mark when the hinds do calve?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:5
  - Original French: As-tu compté les mois qu’elles accomplissent, et connais-tu le temps où elles mettent bas ?
  - Literal English review: Canst thou number the months that they fulfil? or knowest thou the time when they bring forth?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:6
  - Original French: Elles se courbent, elles enfantent leur portée, elles se délivrent de leurs douleurs.
  - Literal English review: They bow themselves, they bring forth their young ones, they cast out their sorrows.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:7
  - Original French: Leurs petits deviennent forts, ils grandissent dans les champs*, ils s’en vont et ne reviennent pas à elles.
  - Literal English review: Their young ones are in good liking, they grow up with corn; they go forth, and return not unto them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:8
  - Original French: Qui a lâché* l’âne sauvage ? qui a délié les liens de l’onagre,
  - Literal English review: Who hath sent out the wild ass free? or who hath loosed the bands of the wild ass?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:9
  - Original French: Auquel j’ai donné le désert pour maison, et la terre salée pour demeure ?
  - Literal English review: Whose house I have made the wilderness, and the barren land his dwellings.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:10
  - Original French: Il se rit du tumulte de la ville, il n’entend pas le cri du conducteur.
  - Literal English review: He scorneth the multitude of the city, neither regardeth he the crying of the driver.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:11
  - Original French: Il parcourt les montagnes pour trouver sa pâture, et il est en quête de tout ce qui est vert.
  - Literal English review: The range of the mountains is his pasture, and he searcheth after every green thing.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:12
  - Original French: Le buffle* voudra-t-il être à ton service ? passera-t-il la nuit auprès de ta crèche ?
  - Literal English review: Will the unicorn be willing to serve thee, or abide by thy crib?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:13
  - Original French: Attacheras-tu le buffle par sa corde dans le sillon ? Hersera-t-il les vallées après toi ?
  - Literal English review: Canst thou bind the unicorn with his band in the furrow? or will he harrow the valleys after thee?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:14
  - Original French: Auras-tu confiance en lui, parce que sa force est grande, et lui abandonneras-tu ton labeur ?
  - Literal English review: Wilt thou trust him, because his strength is great? or wilt thou leave thy labour to him?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:15
  - Original French: Te fieras-tu à lui pour rentrer ce que tu as semé, et rassemblera-t-il [le blé] dans ton aire ?
  - Literal English review: Wilt thou believe him, that he will bring home thy seed, and gather it into thy barn?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:16
  - Original French: L’aile de l’autruche bat joyeusement : ce sont les plumes et le plumage de la cigogne ;
  - Literal English review: Gavest thou the goodly wings unto the peacocks? or wings and feathers unto the ostrich?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:17
  - Original French: Toutefois elle abandonne ses œufs à la terre et les chauffe sur la poussière,
  - Literal English review: Which leaveth her eggs in the earth, and warmeth them in dust,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:18
  - Original French: Et elle oublie que le pied peut les écraser et la bête des champs les fouler ;
  - Literal English review: And forgetteth that the foot may crush them, or that the wild beast may break them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:19
  - Original French: Elle est dure avec ses petits comme s’ils n’étaient pas à elle ; son labeur est vain, sans qu’elle s’en émeuve.
  - Literal English review: She is hardened against her young ones, as though they were not hers: her labour is in vain without fear;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:20
  - Original French: Car #Dieu l’a privée de* sagesse, et ne lui a pas départi l’intelligence.
  - Literal English review: Because God hath deprived her of wisdom, neither hath he imparted to her understanding.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:21
  - Original French: Quand elle s’enlève, elle se moque du cheval et de celui qui le monte.
  - Literal English review: What time she lifteth up herself on high, she scorneth the horse and his rider.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:22
  - Original French: Est-ce toi qui as donné au cheval sa force ? Est-ce toi qui as revêtu son cou d’une crinière flottante* ?
  - Literal English review: Hast thou given the horse strength? hast thou clothed his neck with thunder?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:23
  - Original French: Est-ce toi qui le fais bondir comme la sauterelle ? Son ronflement magnifique est terrible.
  - Literal English review: Canst thou make him afraid as a grasshopper? the glory of his nostrils is terrible.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:24
  - Original French: Il creuse [le sol] dans la plaine et se réjouit de sa force ; il sort à la rencontre des armes ;
  - Literal English review: He paweth in the valley, and rejoiceth in his strength: he goeth on to meet the armed men.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:25
  - Original French: Il se rit de la frayeur et ne s’épouvante pas, et il ne se tourne pas devant l’épée.
  - Literal English review: He mocketh at fear, and is not affrighted; neither turneth he back from the sword.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:26
  - Original French: Sur lui retentit le carquois, brillent la lance et le javelot.
  - Literal English review: The quiver rattleth against him, the glittering spear and the shield.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:27
  - Original French: Frémissant et agité, il dévore le sol, et ne peut se contenir quand sonne la trompette.
  - Literal English review: He swalloweth the ground with fierceness and rage: neither believeth he that it is the sound of the trumpet.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:28
  - Original French: Au bruit de la trompette, il dit : Ha ! ha ! et de loin il flaire la bataille, le tonnerre des chefs et le tumulte.
  - Literal English review: He saith among the trumpets, Ha, ha; and he smelleth the battle afar off, the thunder of the captains, and the shouting.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:29
  - Original French: Est-ce par ton intelligence que l’épervier prend son essor et qu’il étend ses ailes vers le midi ?
  - Literal English review: Doth the hawk fly by thy wisdom, and stretch her wings toward the south?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:30
  - Original French: Est-ce à ta parole* que l’aigle s’élève et qu’il bâtit haut son aire ?
  - Literal English review: Doth the eagle mount up at thy command, and make her nest on high?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:31
  - Original French: Il demeure dans les rochers et y fait son habitation, sur la dent du rocher et sur les hautes cimes.
  - Literal English review: She dwelleth and abideth on the rock, upon the crag of the rock, and the strong place.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:32
  - Original French: De là il épie sa nourriture, ses yeux regardent dans le lointain.
  - Literal English review: From thence she seeketh the prey, and her eyes behold afar off.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:33
  - Original French: Ses petits sucent le sang, et là où sont les tués, là il est.
  - Literal English review: Her young ones also suck up blood: and where the slain are, there is she.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:34
  - Original French: Et l’Éternel répondit à Job et dit :
  - Literal English review: Moreover the LORD answered Job, and said,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:35
  - Original French: Celui qui conteste avec le Tout-puissant l’instruira-t-il ? Celui qui reprend Dieu, qu’il réponde à cela !
  - Literal English review: Shall he that contendeth with the Almighty instruct him? he that reproveth God, let him answer it.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:36
  - Original French: Et Job répondit à l’Éternel, et dit :
  - Literal English review: Then Job answered the LORD, and said,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:37
  - Original French: Voici, je suis une créature de rien, que te répliquerai-je ? Je mettrai ma main sur ma bouche.
  - Literal English review: Behold, I am vile; what shall I answer thee? I will lay mine hand upon my mouth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.39:38
  - Original French: J’ai parlé une fois, et je ne répondrai plus ; et deux fois, et je n’ajouterai rien.
  - Literal English review: Once have I spoken; but I will not answer: yea, twice; but I will proceed no further.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:1
  - Original French: Et l’Éternel répondit à Job du milieu du tourbillon et dit :
  - Literal English review: Then answered the LORD unto Job out of the whirlwind, and said,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:2
  - Original French: Ceins tes reins comme un homme ; je t’interrogerai, et tu m’instruiras !
  - Literal English review: Gird up thy loins now like a man: I will demand of thee, and declare thou unto me.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:3
  - Original French: Veux-tu donc anéantir mon jugement ? Me démontreras-tu inique afin de te justifier ?
  - Literal English review: Wilt thou also disannul my judgment? wilt thou condemn me, that thou mayest be righteous?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:4
  - Original French: As-tu un bras comme *Dieu et tonneras-tu de ta voix comme lui ?
  - Literal English review: Hast thou an arm like God? or canst thou thunder with a voice like him?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:5
  - Original French: Pare-toi, je te prie, de grandeur et de magnificence ; revêts-toi de majesté et de gloire !
  - Literal English review: Deck thyself now with majesty and excellency; and array thyself with glory and beauty.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:6
  - Original French: Répands les fureurs de ta colère, et regarde tout ce qui* s’élève et abaisse-le ;
  - Literal English review: Cast abroad the rage of thy wrath: and behold every one that is proud, and abase him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:7
  - Original French: Regarde tout ce qui* s’élève [et] humilie-le, et écrase sur place les méchants ;
  - Literal English review: Look on every one that is proud, and bring him low; and tread down the wicked in their place.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:8
  - Original French: Cache-les ensemble dans la poussière, lie leurs faces dans un lieu caché :
  - Literal English review: Hide them in the dust together; and bind their faces in secret.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:9
  - Original French: Alors moi aussi je te célébrerai, parce que ta droite te sauve !
  - Literal English review: Then will I also confess unto thee that thine own right hand can save thee.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:10
  - Original French: Vois le béhémoth*, que j’ai fait avec toi : il mange l’herbe comme le bœuf.
  - Literal English review: Behold now behemoth, which I made with thee; he eateth grass as an ox.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:11
  - Original French: Regarde donc : sa force est dans ses reins, et sa puissance dans les muscles de son ventre.
  - Literal English review: Lo now, his strength is in his loins, and his force is in the navel of his belly.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:12
  - Original French: Il courbe sa queue comme un cèdre ; les nerfs de sa cuisse sont entrelacés ;
  - Literal English review: He moveth his tail like a cedar: the sinews of his stones are wrapped together.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:13
  - Original French: Ses os sont des tubes d’airain, ses membres sont des barres de fer !
  - Literal English review: His bones are as strong pieces of brass; his bones are like bars of iron.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:14
  - Original French: Il est la première des voies de *Dieu : celui qui l’a fait lui a fourni son épée.
  - Literal English review: He is the chief of the ways of God: he that made him can make his sword to approach unto him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:15
  - Original French: Car les montagnes lui apportent [sa] pâture, là où se jouent toutes les bêtes des champs.
  - Literal English review: Surely the mountains bring him forth food, where all the beasts of the field play.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:16
  - Original French: Il se couche sous les lotus dans une retraite de roseaux et de marécages ;
  - Literal English review: He lieth under the shady trees, in the covert of the reed, and fens.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:17
  - Original French: Les lotus le couvrent de leur ombre, les saules de la rivière l’environnent.
  - Literal English review: The shady trees cover him with their shadow; the willows of the brook compass him about.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:18
  - Original French: Voici, que le fleuve déborde avec violence, il ne se précipite pas ; il est plein d’assurance si un Jourdain se jette contre sa gueule.
  - Literal English review: Behold, he drinketh up a river, and hasteth not: he trusteth that he can draw up Jordan into his mouth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:19
  - Original French: Le prendra-t-on en face ? Lui percera-t-on le nez dans une trappe ?
  - Literal English review: He taketh it with his eyes: his nose pierceth through snares.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:20
  - Original French: Tireras-tu le léviathan* avec un hameçon, et avec une corde lui feras-tu y enfoncer sa langue** ?
  - Literal English review: Canst thou draw out leviathan with an hook? or his tongue with a cord which thou lettest down?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:21
  - Original French: Lui mettras-tu un jonc dans le nez, et lui perceras-tu la mâchoire avec un crochet ?
  - Literal English review: Canst thou put an hook into his nose? or bore his jaw through with a thorn?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:22
  - Original French: Te fera-t-il beaucoup de supplications, ou te dira-t-il des choses douces ?
  - Literal English review: Will he make many supplications unto thee? will he speak soft words unto thee?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:23
  - Original French: Fera-t-il une alliance avec toi ? Le prendras-tu comme serviteur à toujours ?
  - Literal English review: Will he make a covenant with thee? wilt thou take him for a servant for ever?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:24
  - Original French: Joueras-tu avec lui comme avec un oiseau, et l’attacheras-tu pour tes jeunes filles ?
  - Literal English review: Wilt thou play with him as with a bird? or wilt thou bind him for thy maidens?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:25
  - Original French: Des associés* feront-ils trafic de lui ? Le partageront-ils entre des marchands ?
  - Literal English review: Shall the companions make a banquet of him? shall they part him among the merchants?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:26
  - Original French: Rempliras-tu sa peau de dards, et sa tête de harpons à poissons ?
  - Literal English review: Canst thou fill his skin with barbed irons? or his head with fish spears?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.40:27
  - Original French: Mets ta main sur lui : souviens-toi de la bataille, — n’y reviens pas !
  - Literal English review: Lay thine hand upon him, remember the battle, do no more.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:1
  - Original French: Voici, on est déçu dans son attente ; même à sa vue, n’est-on pas terrassé ? Nul n’est assez hardi pour le réveiller ; et qui est celui qui se présentera devant moi ?
  - Literal English review: Behold, the hope of him is in vain: shall not one be cast down even at the sight of him? None is so fierce that dare stir him up: who then is able to stand before me?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:2
  - Original French: Qui m’a prévenu, et je lui rendrai ? Tout ce qui est sous les cieux est à moi.
  - Literal English review: Who hath prevented me, that I should repay him? whatsoever is under the whole heaven is mine.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:3
  - Original French: Je ne me tairai pas sur ses membres, sur ce qui concerne ses forces et sur la beauté de sa structure.
  - Literal English review: I will not conceal his parts, nor his power, nor his comely proportion.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:4
  - Original French: Qui a mis à découvert le dessus de son vêtement ? Qui pénétrera dans sa double mâchoire* ?
  - Literal English review: Who can discover the face of his garment? or who can come to him with his double bridle?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:5
  - Original French: Qui ouvrira les portes de son museau ? Autour de ses dents est la terreur !
  - Literal English review: Who can open the doors of his face? his teeth are terrible round about.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:6
  - Original French: Il est magnifique par la force* de ses boucliers étroitement unis comme par un sceau,
  - Literal English review: His scales are his pride, shut up together as with a close seal.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:7
  - Original French: L’un touche à l’autre, et le vent ne pénétrerait pas entre eux ;
  - Literal English review: One is so near to another, that no air can come between them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:8
  - Original French: L’un est attaché à l’autre, ils se tiennent et ne se séparent pas.
  - Literal English review: They are joined one to another, they stick together, that they cannot be sundered.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:9
  - Original French: Ses éternuements font jaillir la lumière, et ses yeux sont comme les paupières de l’aurore.
  - Literal English review: By his neesings a light doth shine, and his eyes are like the eyelids of the morning.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:10
  - Original French: Des flammes sortent de sa gueule ; des étincelles de feu s’en échappent ;
  - Literal English review: Out of his mouth go burning lamps, and sparks of fire leap out.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:11
  - Original French: Une fumée sort de ses narines comme d’un pot qui bouillonne, comme d’une chaudière ardente ;
  - Literal English review: Out of his nostrils goeth smoke, as out of a seething pot or caldron.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:12
  - Original French: Son souffle allumerait des charbons, et une flamme sort de sa gueule.
  - Literal English review: His breath kindleth coals, and a flame goeth out of his mouth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:13
  - Original French: Dans son cou loge la force, et la frayeur danse devant lui.
  - Literal English review: In his neck remaineth strength, and sorrow is turned into joy before him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:14
  - Original French: Les plis de sa chair adhèrent ensemble : coulés sur lui, ils ne bougent pas ;
  - Literal English review: The flakes of his flesh are joined together: they are firm in themselves; they cannot be moved.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:15
  - Original French: Son cœur est dur* comme une pierre, dur* comme la meule inférieure.
  - Literal English review: His heart is as firm as a stone; yea, as hard as a piece of the nether millstone.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:16
  - Original French: Quand il se lève, les forts ont peur, ils s’enfuient saisis d’épouvante.
  - Literal English review: When he raiseth up himself, the mighty are afraid: by reason of breakings they purify themselves.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:17
  - Original French: Quand on l’atteint de l’épée, elle n’a aucun effet, ni la lance, ni le dard, ni la cuirasse*.
  - Literal English review: The sword of him that layeth at him cannot hold: the spear, the dart, nor the habergeon.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:18
  - Original French: Il estime le fer comme de la paille, l’airain comme du bois vermoulu.
  - Literal English review: He esteemeth iron as straw, and brass as rotten wood.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:19
  - Original French: La flèche* ne le met pas en fuite ; les pierres de fronde se changent pour lui en du chaume.
  - Literal English review: The arrow cannot make him flee: slingstones are turned with him into stubble.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:20
  - Original French: Il estime la massue comme du chaume, et il se rit du bruit du javelot.
  - Literal English review: Darts are counted as stubble: he laugheth at the shaking of a spear.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:21
  - Original French: Sous lui sont des tessons pointus ; il étend une herse sur la vase.
  - Literal English review: Sharp stones are under him: he spreadeth sharp pointed things upon the mire.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:22
  - Original French: Il fait bouillonner l’eau profonde comme une marmite, il fait de la mer comme un pot d’onguent ;
  - Literal English review: He maketh the deep to boil like a pot: he maketh the sea like a pot of ointment.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:23
  - Original French: Il fait briller après lui [son] sillage ; on prendrait l’abîme pour des cheveux gris.
  - Literal English review: He maketh a path to shine after him; one would think the deep to be hoary.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:24
  - Original French: Il n’a pas son semblable sur la terre : il a été fait pour être sans peur.
  - Literal English review: Upon earth there is not his like, who is made without fear.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Job.41:25
  - Original French: Il regarde tout ce qui est élevé ; il est roi sur tous les fiers animaux*.
  - Literal English review: He beholdeth all high things: he is a king over all the children of pride.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`

### Ps.13 — PSALM_13

Confidence: **MEDIUM**. Original KJV and JND Verse records are preserved separately in the JSON report.

#### Affected native KJV Steps

- S01 `Psalms 13:1-2` — **READY_IDENTITY**; target: 1-2 -> 1-2; Proposed mapping requires human review; it is not an approval or active projection.
- S02 `Psalms 13:3-4` — **READY_IDENTITY**; target: 3-4 -> 3-4; Proposed mapping requires human review; it is not an approval or active projection.
- S03 `Psalms 13:5-6` — **UNRESOLVED**; JND 13:5 corresponds to the trust and salvation clauses of KJV 13:5. KJV 13:6 adds singing to the LORD because he has dealt bountifully; JND 13:5 contains no such clause. The complete KJV Step therefore cannot be mapped wholly to JND 13:5.

#### Verse correspondence

- KJV Ps.13:1 -> Ps.13:1, Ps.13:2; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ps.13:2 -> Ps.13:1, Ps.13:2; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ps.13:3 -> Ps.13:3, Ps.13:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ps.13:4 -> Ps.13:3, Ps.13:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ps.13:5 -> Ps.13:5; relation: PARTIAL_CONTENT_MATCH; projection: forbidden; Only part of the source Step has been located; the complete boundary is unresolved.
- KJV Ps.13:6 -> not located; relation: KJV_CONTENT_NOT_FOUND; projection: forbidden; No complete textual counterpart was located for this KJV Verse.

#### Verse-separated French and literal English review

- JND Ps.13:1
  - Original French: Jusques à quand, ô Éternel, m’oublieras-tu toujours ? Jusques à quand cacheras-tu ta face de moi ?
  - Literal English review: How long wilt thou forget me, O LORD? for ever? how long wilt thou hide thy face from me?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ps.13:2
  - Original French: Jusques à quand consulterai-je dans mon âme, avec chagrin dans mon cœur, tous les jours ? Jusques à quand mon ennemi s’élèvera-t-il par-dessus moi ?
  - Literal English review: How long shall I take counsel in my soul, having sorrow in my heart daily? how long shall mine enemy be exalted over me?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ps.13:3
  - Original French: Regarde, réponds-moi, Éternel, mon Dieu ! Illumine mes yeux, de peur que je ne dorme [du sommeil] de la mort ;
  - Literal English review: Consider and hear me, O LORD my God: lighten mine eyes, lest I sleep the sleep of death;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ps.13:4
  - Original French: De peur que mon ennemi ne dise : J’ai eu le dessus sur lui, [et] que mes adversaires ne se réjouissent de ce que j’aurai été ébranlé.
  - Literal English review: Lest mine enemy say, I have prevailed against him; and those that trouble me rejoice when I am moved.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ps.13:5
  - Original French: Mais pour moi, je me suis confié en ta bonté, mon cœur s’est réjoui dans ton salut.
  - Literal English review: But I have trusted in thy mercy; my heart shall rejoice in thy salvation.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`

### Ezek.20 — EZEKIEL_20_21

Confidence: **MEDIUM**. Original KJV and JND Verse records are preserved separately in the JSON report.

#### Affected native KJV Steps

- S01 `Ezekiel 20:1-4` — **READY_IDENTITY**; target: 1-4 -> 1-4; Proposed mapping requires human review; it is not an approval or active projection.
- S02 `Ezekiel 20:5-12` — **READY_IDENTITY**; target: 5-12 -> 5-12; Proposed mapping requires human review; it is not an approval or active projection.
- S03 `Ezekiel 20:13-17` — **READY_IDENTITY**; target: 13-17 -> 13-17; Proposed mapping requires human review; it is not an approval or active projection.
- S04 `Ezekiel 20:18-26` — **READY_IDENTITY**; target: 18-26 -> 18-26; Proposed mapping requires human review; it is not an approval or active projection.
- S05 `Ezekiel 20:27-32` — **READY_IDENTITY**; target: 27-32 -> 27-32; Proposed mapping requires human review; it is not an approval or active projection.
- S06 `Ezekiel 20:33-38` — **READY_IDENTITY**; target: 33-38 -> 33-38; Proposed mapping requires human review; it is not an approval or active projection.
- S07 `Ezekiel 20:39-44` — **READY_IDENTITY**; target: 39-44 -> 39-44; Proposed mapping requires human review; it is not an approval or active projection.
- S08 `Ezekiel 20:45-49` — **CROSS_CHAPTER_NOT_PROJECTABLE**; The textual counterpart is outside the source canonical Chapter, so no projection is permitted.

#### Verse correspondence

- KJV Ezek.20:1 -> Ezek.20:1, Ezek.20:2, Ezek.20:3, Ezek.20:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:2 -> Ezek.20:1, Ezek.20:2, Ezek.20:3, Ezek.20:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:3 -> Ezek.20:1, Ezek.20:2, Ezek.20:3, Ezek.20:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:4 -> Ezek.20:1, Ezek.20:2, Ezek.20:3, Ezek.20:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:5 -> Ezek.20:5, Ezek.20:6, Ezek.20:7, Ezek.20:8, Ezek.20:9, Ezek.20:10, Ezek.20:11, Ezek.20:12; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:6 -> Ezek.20:5, Ezek.20:6, Ezek.20:7, Ezek.20:8, Ezek.20:9, Ezek.20:10, Ezek.20:11, Ezek.20:12; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:7 -> Ezek.20:5, Ezek.20:6, Ezek.20:7, Ezek.20:8, Ezek.20:9, Ezek.20:10, Ezek.20:11, Ezek.20:12; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:8 -> Ezek.20:5, Ezek.20:6, Ezek.20:7, Ezek.20:8, Ezek.20:9, Ezek.20:10, Ezek.20:11, Ezek.20:12; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:9 -> Ezek.20:5, Ezek.20:6, Ezek.20:7, Ezek.20:8, Ezek.20:9, Ezek.20:10, Ezek.20:11, Ezek.20:12; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:10 -> Ezek.20:5, Ezek.20:6, Ezek.20:7, Ezek.20:8, Ezek.20:9, Ezek.20:10, Ezek.20:11, Ezek.20:12; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:11 -> Ezek.20:5, Ezek.20:6, Ezek.20:7, Ezek.20:8, Ezek.20:9, Ezek.20:10, Ezek.20:11, Ezek.20:12; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:12 -> Ezek.20:5, Ezek.20:6, Ezek.20:7, Ezek.20:8, Ezek.20:9, Ezek.20:10, Ezek.20:11, Ezek.20:12; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:13 -> Ezek.20:13, Ezek.20:14, Ezek.20:15, Ezek.20:16, Ezek.20:17; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:14 -> Ezek.20:13, Ezek.20:14, Ezek.20:15, Ezek.20:16, Ezek.20:17; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:15 -> Ezek.20:13, Ezek.20:14, Ezek.20:15, Ezek.20:16, Ezek.20:17; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:16 -> Ezek.20:13, Ezek.20:14, Ezek.20:15, Ezek.20:16, Ezek.20:17; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:17 -> Ezek.20:13, Ezek.20:14, Ezek.20:15, Ezek.20:16, Ezek.20:17; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:18 -> Ezek.20:18, Ezek.20:19, Ezek.20:20, Ezek.20:21, Ezek.20:22, Ezek.20:23, Ezek.20:24, Ezek.20:25, Ezek.20:26; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:19 -> Ezek.20:18, Ezek.20:19, Ezek.20:20, Ezek.20:21, Ezek.20:22, Ezek.20:23, Ezek.20:24, Ezek.20:25, Ezek.20:26; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:20 -> Ezek.20:18, Ezek.20:19, Ezek.20:20, Ezek.20:21, Ezek.20:22, Ezek.20:23, Ezek.20:24, Ezek.20:25, Ezek.20:26; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:21 -> Ezek.20:18, Ezek.20:19, Ezek.20:20, Ezek.20:21, Ezek.20:22, Ezek.20:23, Ezek.20:24, Ezek.20:25, Ezek.20:26; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:22 -> Ezek.20:18, Ezek.20:19, Ezek.20:20, Ezek.20:21, Ezek.20:22, Ezek.20:23, Ezek.20:24, Ezek.20:25, Ezek.20:26; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:23 -> Ezek.20:18, Ezek.20:19, Ezek.20:20, Ezek.20:21, Ezek.20:22, Ezek.20:23, Ezek.20:24, Ezek.20:25, Ezek.20:26; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:24 -> Ezek.20:18, Ezek.20:19, Ezek.20:20, Ezek.20:21, Ezek.20:22, Ezek.20:23, Ezek.20:24, Ezek.20:25, Ezek.20:26; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:25 -> Ezek.20:18, Ezek.20:19, Ezek.20:20, Ezek.20:21, Ezek.20:22, Ezek.20:23, Ezek.20:24, Ezek.20:25, Ezek.20:26; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:26 -> Ezek.20:18, Ezek.20:19, Ezek.20:20, Ezek.20:21, Ezek.20:22, Ezek.20:23, Ezek.20:24, Ezek.20:25, Ezek.20:26; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:27 -> Ezek.20:27, Ezek.20:28, Ezek.20:29, Ezek.20:30, Ezek.20:31, Ezek.20:32; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:28 -> Ezek.20:27, Ezek.20:28, Ezek.20:29, Ezek.20:30, Ezek.20:31, Ezek.20:32; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:29 -> Ezek.20:27, Ezek.20:28, Ezek.20:29, Ezek.20:30, Ezek.20:31, Ezek.20:32; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:30 -> Ezek.20:27, Ezek.20:28, Ezek.20:29, Ezek.20:30, Ezek.20:31, Ezek.20:32; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:31 -> Ezek.20:27, Ezek.20:28, Ezek.20:29, Ezek.20:30, Ezek.20:31, Ezek.20:32; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:32 -> Ezek.20:27, Ezek.20:28, Ezek.20:29, Ezek.20:30, Ezek.20:31, Ezek.20:32; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:33 -> Ezek.20:33, Ezek.20:34, Ezek.20:35, Ezek.20:36, Ezek.20:37, Ezek.20:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:34 -> Ezek.20:33, Ezek.20:34, Ezek.20:35, Ezek.20:36, Ezek.20:37, Ezek.20:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:35 -> Ezek.20:33, Ezek.20:34, Ezek.20:35, Ezek.20:36, Ezek.20:37, Ezek.20:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:36 -> Ezek.20:33, Ezek.20:34, Ezek.20:35, Ezek.20:36, Ezek.20:37, Ezek.20:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:37 -> Ezek.20:33, Ezek.20:34, Ezek.20:35, Ezek.20:36, Ezek.20:37, Ezek.20:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:38 -> Ezek.20:33, Ezek.20:34, Ezek.20:35, Ezek.20:36, Ezek.20:37, Ezek.20:38; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:39 -> Ezek.20:39, Ezek.20:40, Ezek.20:41, Ezek.20:42, Ezek.20:43, Ezek.20:44; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:40 -> Ezek.20:39, Ezek.20:40, Ezek.20:41, Ezek.20:42, Ezek.20:43, Ezek.20:44; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:41 -> Ezek.20:39, Ezek.20:40, Ezek.20:41, Ezek.20:42, Ezek.20:43, Ezek.20:44; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:42 -> Ezek.20:39, Ezek.20:40, Ezek.20:41, Ezek.20:42, Ezek.20:43, Ezek.20:44; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:43 -> Ezek.20:39, Ezek.20:40, Ezek.20:41, Ezek.20:42, Ezek.20:43, Ezek.20:44; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:44 -> Ezek.20:39, Ezek.20:40, Ezek.20:41, Ezek.20:42, Ezek.20:43, Ezek.20:44; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Ezek.20:45 -> Ezek.21:1, Ezek.21:2, Ezek.21:3, Ezek.21:4, Ezek.21:5; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Ezek.20:46 -> Ezek.21:1, Ezek.21:2, Ezek.21:3, Ezek.21:4, Ezek.21:5; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Ezek.20:47 -> Ezek.21:1, Ezek.21:2, Ezek.21:3, Ezek.21:4, Ezek.21:5; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Ezek.20:48 -> Ezek.21:1, Ezek.21:2, Ezek.21:3, Ezek.21:4, Ezek.21:5; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.
- KJV Ezek.20:49 -> Ezek.21:1, Ezek.21:2, Ezek.21:3, Ezek.21:4, Ezek.21:5; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.

#### Verse-separated French and literal English review

- JND Ezek.20:1
  - Original French: Et il arriva, la septième année*, au cinquième [mois], le dixième [jour] du mois, que des hommes d’entre les anciens d’Israël vinrent pour consulter l’Éternel ; et ils s’assirent devant moi.
  - Literal English review: And it came to pass in the seventh year, in the fifth month, the tenth day of the month, that certain of the elders of Israel came to enquire of the LORD, and sat before me.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:2
  - Original French: Et la parole de l’Éternel vint à moi, disant :
  - Literal English review: Then came the word of the LORD unto me, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:3
  - Original French: Fils d’homme, parle aux anciens d’Israël, et dis-leur : Ainsi dit le Seigneur, l’Éternel : Êtes-vous venus pour me consulter ? Je suis vivant, dit le Seigneur, l’Éternel, si je suis consulté par vous !
  - Literal English review: Son of man, speak unto the elders of Israel, and say unto them, Thus saith the Lord GOD; Are ye come to enquire of me? As I live, saith the Lord GOD, I will not be enquired of by you.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:4
  - Original French: Les jugeras-tu, les jugeras-tu, fils d’homme ? Fais-leur connaître les abominations de leurs pères, et dis-leur :
  - Literal English review: Wilt thou judge them, son of man, wilt thou judge them? cause them to know the abominations of their fathers:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:5
  - Original French: Ainsi dit le Seigneur, l’Éternel : Au jour que je choisis Israël, et que je levai ma main à la semence de la maison de Jacob, et que je me fis connaître à eux dans le pays d’Égypte, et que je leur levai ma main, disant :
  - Literal English review: And say unto them, Thus saith the Lord GOD; In the day when I chose Israel, and lifted up mine hand unto the seed of the house of Jacob, and made myself known unto them in the land of Egypt, when I lifted up mine hand unto them, saying, I am the LORD your God;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:6
  - Original French: Je suis l’Éternel, votre Dieu, — en ce jour-là je leur levai ma main de les faire sortir du pays d’Égypte [pour les amener] dans le pays sur lequel j’avais jeté les yeux pour eux, [pays] ruisselant de lait et de miel, qui est un ornement entre tous les pays ;
  - Literal English review: In the day that I lifted up mine hand unto them, to bring them forth of the land of Egypt into a land that I had espied for them, flowing with milk and honey, which is the glory of all lands:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:7
  - Original French: et je leur dis : Que chacun de vous rejette les abominations que ses yeux regardent*, et ne vous rendez pas impurs par les idoles de l’Égypte. Je suis l’Éternel, votre Dieu.
  - Literal English review: Then said I unto them, Cast ye away every man the abominations of his eyes, and defile not yourselves with the idols of Egypt: I am the LORD your God.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:8
  - Original French: Et ils se rebellèrent contre moi, et ne voulurent pas m’écouter ; aucun d’eux ne rejeta les abominations que ses yeux regardaient*, ni ne quitta les idoles de l’Égypte ; et je dis que je verserais ma fureur sur eux, et que je consommerais ma colère sur eux, au milieu du pays d’Égypte.
  - Literal English review: But they rebelled against me, and would not hearken unto me: they did not every man cast away the abominations of their eyes, neither did they forsake the idols of Egypt: then I said, I will pour out my fury upon them, to accomplish my anger against them in the midst of the land of Egypt.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:9
  - Original French: Mais j’ai agi à cause de mon nom, afin de ne pas le profaner aux yeux des nations au milieu desquelles ils étaient, aux yeux desquelles je m’étais fait connaître à eux, en les faisant sortir du pays d’Égypte.
  - Literal English review: But I wrought for my name's sake, that it should not be polluted before the heathen, among whom they were, in whose sight I made myself known unto them, in bringing them forth out of the land of Egypt.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:10
  - Original French: Et je les fis sortir du pays d’Égypte, et les amenai au désert ;
  - Literal English review: Wherefore I caused them to go forth out of the land of Egypt, and brought them into the wilderness.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:11
  - Original French: et je leur donnai mes statuts et leur fis connaître mes ordonnances, — par lesquels, s’il les pratique, un homme vivra.
  - Literal English review: And I gave them my statutes, and shewed them my judgments, which if a man do, he shall even live in them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:12
  - Original French: Et je leur donnai aussi mes sabbats, pour être un signe entre moi et eux, afin qu’ils connussent que je suis l’Éternel qui les sanctifie.
  - Literal English review: Moreover also I gave them my sabbaths, to be a sign between me and them, that they might know that I am the LORD that sanctify them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:13
  - Original French: Et la maison d’Israël se rebella contre moi dans le désert ; ils ne marchèrent pas dans mes statuts, et ils rejetèrent mes ordonnances, — par lesquels, s’il les pratique, un homme vivra ; et ils profanèrent extrêmement mes sabbats ; et je dis que je verserais sur eux ma fureur dans le désert, pour les consumer.
  - Literal English review: But the house of Israel rebelled against me in the wilderness: they walked not in my statutes, and they despised my judgments, which if a man do, he shall even live in them; and my sabbaths they greatly polluted: then I said, I would pour out my fury upon them in the wilderness, to consume them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:14
  - Original French: Mais j’ai agi à cause de mon nom, afin de ne pas le profaner aux yeux des nations sous les yeux desquelles je les avais fait sortir.
  - Literal English review: But I wrought for my name's sake, that it should not be polluted before the heathen, in whose sight I brought them out.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:15
  - Original French: Et je leur levai aussi ma main dans le désert, que je ne les amènerais pas dans le pays que je [leur] avais donné, [pays] ruisselant de lait et de miel, qui est un ornement entre tous les pays ;
  - Literal English review: Yet also I lifted up my hand unto them in the wilderness, that I would not bring them into the land which I had given them, flowing with milk and honey, which is the glory of all lands;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:16
  - Original French: parce qu’ils avaient rejeté mes ordonnances, et qu’ils n’avaient pas marché dans mes statuts, et qu’ils avaient profané mes sabbats ; car leur cœur marchait après leurs idoles.
  - Literal English review: Because they despised my judgments, and walked not in my statutes, but polluted my sabbaths: for their heart went after their idols.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:17
  - Original French: Mais mon œil eut compassion d’eux pour ne pas les détruire, et je ne les consumai pas entièrement dans le désert.
  - Literal English review: Nevertheless mine eye spared them from destroying them, neither did I make an end of them in the wilderness.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:18
  - Original French: Et je dis à leurs fils dans le désert : Ne marchez pas dans les statuts de vos pères, et ne gardez point leurs ordonnances, et ne vous rendez pas impurs par leurs idoles.
  - Literal English review: But I said unto their children in the wilderness, Walk ye not in the statutes of your fathers, neither observe their judgments, nor defile yourselves with their idols:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:19
  - Original French: Je suis l’Éternel, votre Dieu ; marchez dans mes statuts, et gardez mes ordonnances et pratiquez-les ;
  - Literal English review: I am the LORD your God; walk in my statutes, and keep my judgments, and do them;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:20
  - Original French: et sanctifiez mes sabbats, et qu’ils soient un signe entre moi et vous, afin que vous connaissiez que je suis l’Éternel, votre Dieu.
  - Literal English review: And hallow my sabbaths; and they shall be a sign between me and you, that ye may know that I am the LORD your God.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:21
  - Original French: Et les fils se rebellèrent contre moi ; ils ne marchèrent pas dans mes statuts et ne gardèrent pas mes ordonnances pour les pratiquer, — par lesquels, s’il les pratique, un homme vivra ; ils profanèrent mes sabbats ; et je dis que je verserais sur eux ma fureur, pour consommer ma colère contre eux dans le désert.
  - Literal English review: Notwithstanding the children rebelled against me: they walked not in my statutes, neither kept my judgments to do them, which if a man do, he shall even live in them; they polluted my sabbaths: then I said, I would pour out my fury upon them, to accomplish my anger against them in the wilderness.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:22
  - Original French: Mais je retirai ma main ; et j’ai agi à cause de mon nom, afin de ne pas le profaner aux yeux des nations sous les yeux desquelles je les avais fait sortir.
  - Literal English review: Nevertheless I withdrew mine hand, and wrought for my name's sake, that it should not be polluted in the sight of the heathen, in whose sight I brought them forth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:23
  - Original French: Je leur levai aussi ma main dans le désert, que je les disperserais parmi les nations et que je les disséminerais dans les pays,
  - Literal English review: I lifted up mine hand unto them also in the wilderness, that I would scatter them among the heathen, and disperse them through the countries;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:24
  - Original French: parce qu’ils ne pratiquaient pas mes ordonnances, et qu’ils rejetaient mes statuts et profanaient mes sabbats, et que leurs yeux étaient après les idoles de leurs pères.
  - Literal English review: Because they had not executed my judgments, but had despised my statutes, and had polluted my sabbaths, and their eyes were after their fathers' idols.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:25
  - Original French: Et moi aussi, je leur donnai des statuts qui n’étaient pas bons et des ordonnances par lesquelles ils ne pouvaient vivre ;
  - Literal English review: Wherefore I gave them also statutes that were not good, and judgments whereby they should not live;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:26
  - Original French: et je les rendis impurs dans leurs dons, en ce qu’ils consacraient* tout ce qui ouvrait la matrice, afin que je les misse en désolation, pour qu’ils connussent que je suis l’Éternel.
  - Literal English review: And I polluted them in their own gifts, in that they caused to pass through the fire all that openeth the womb, that I might make them desolate, to the end that they might know that I am the LORD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:27
  - Original French: C’est pourquoi, fils d’homme, parle à la maison d’Israël, et dis-leur : Ainsi dit le Seigneur, l’Éternel : Encore en ceci vos pères m’ont outragé, en étant infidèles envers moi.
  - Literal English review: Therefore, son of man, speak unto the house of Israel, and say unto them, Thus saith the Lord GOD; Yet in this your fathers have blasphemed me, in that they have committed a trespass against me.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:28
  - Original French: Quand je les introduisis dans le pays touchant lequel j’avais levé ma main de le leur donner, ils ont regardé toute haute colline et tout arbre touffu, et là ils ont offert leurs sacrifices, et là ils ont présenté la provocation de leur offrande*, et là ils ont placé leurs parfums agréables, et là ils ont répandu leurs libations.
  - Literal English review: For when I had brought them into the land, for the which I lifted up mine hand to give it to them, then they saw every high hill, and all the thick trees, and they offered there their sacrifices, and there they presented the provocation of their offering: there also they made their sweet savour, and poured out there their drink offerings.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:29
  - Original French: Et je leur dis : Qu’est-ce que ce haut lieu où vous allez ? et son nom a été appelé Bama*, jusqu’à ce jour.
  - Literal English review: Then I said unto them, What is the high place whereunto ye go? And the name thereof is called Bamah unto this day.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:30
  - Original French: C’est pourquoi, dis à la maison d’Israël : Ainsi dit le Seigneur, l’Éternel : Ne vous rendez-vous pas impurs dans la voie de vos pères, et ne vous prostituez-vous pas après leurs abominations ?
  - Literal English review: Wherefore say unto the house of Israel, Thus saith the Lord GOD; Are ye polluted after the manner of your fathers? and commit ye whoredom after their abominations?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:31
  - Original French: Et quand vous offrez vos dons, en faisant passer vos fils par le feu, vous vous rendez impurs par toutes vos idoles jusqu’à aujourd’hui, — et moi, je serais consulté par vous, maison d’Israël ? Je suis vivant, dit le Seigneur, l’Éternel, si je suis consulté par vous !
  - Literal English review: For when ye offer your gifts, when ye make your sons to pass through the fire, ye pollute yourselves with all your idols, even unto this day: and shall I be enquired of by you, O house of Israel? As I live, saith the Lord GOD, I will not be enquired of by you.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:32
  - Original French: Et ce qui monte dans votre esprit n’arrivera nullement, en ce que vous dites : Nous serons comme les nations, comme les familles des pays, en servant le bois et la pierre.
  - Literal English review: And that which cometh into your mind shall not be at all, that ye say, We will be as the heathen, as the families of the countries, to serve wood and stone.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:33
  - Original French: Je suis vivant, dit le Seigneur, l’Éternel, si je ne règne sur vous avec une main forte et un bras étendu, et avec effusion de fureur,
  - Literal English review: As I live, saith the Lord GOD, surely with a mighty hand, and with a stretched out arm, and with fury poured out, will I rule over you:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:34
  - Original French: et si je ne vous fais sortir d’entre les peuples, et ne vous rassemble hors des pays dans lesquels vous êtes dispersés, avec une main forte et un bras étendu, et avec effusion de fureur,
  - Literal English review: And I will bring you out from the people, and will gather you out of the countries wherein ye are scattered, with a mighty hand, and with a stretched out arm, and with fury poured out.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:35
  - Original French: et si je ne vous introduis dans le désert des peuples, et là n’entre en jugement avec vous face à face !
  - Literal English review: And I will bring you into the wilderness of the people, and there will I plead with you face to face.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:36
  - Original French: Comme je suis entré en jugement avec vos pères dans le désert du pays d’Égypte, ainsi j’entrerai en jugement avec vous, dit le Seigneur, l’Éternel ;
  - Literal English review: Like as I pleaded with your fathers in the wilderness of the land of Egypt, so will I plead with you, saith the Lord GOD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:37
  - Original French: et je vous ferai passer sous la verge, et vous introduirai dans le lien de l’alliance ;
  - Literal English review: And I will cause you to pass under the rod, and I will bring you into the bond of the covenant:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:38
  - Original French: et je séparerai d’entre vous les rebelles et ceux qui se sont révoltés contre moi : je les ferai sortir du pays dans lequel ils séjournent, mais ils n’entreront point dans la terre d’Israël ; et vous saurez que je suis l’Éternel.
  - Literal English review: And I will purge out from among you the rebels, and them that transgress against me: I will bring them forth out of the country where they sojourn, and they shall not enter into the land of Israel: and ye shall know that I am the LORD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:39
  - Original French: Et vous, maison d’Israël ! ainsi dit le Seigneur, l’Éternel : Allez, servez chacun vos idoles, à l’avenir aussi, si aucun de vous ne veut m’écouter ; mais ne profanez plus mon saint nom par vos dons et par vos idoles.
  - Literal English review: As for you, O house of Israel, thus saith the Lord GOD; Go ye, serve ye every one his idols, and hereafter also, if ye will not hearken unto me: but pollute ye my holy name no more with your gifts, and with your idols.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:40
  - Original French: Car en ma montagne sainte, en la haute montagne d’Israël, dit le Seigneur, l’Éternel, là me servira la maison d’Israël tout entière, dans le pays ; là je prendrai plaisir en eux, et là je demanderai vos offrandes élevées et les prémices de vos offrandes, dans toutes vos choses saintes*.
  - Literal English review: For in mine holy mountain, in the mountain of the height of Israel, saith the Lord GOD, there shall all the house of Israel, all of them in the land, serve me: there will I accept them, and there will I require your offerings, and the firstfruits of your oblations, with all your holy things.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:41
  - Original French: Je prendrai plaisir en vous comme en un parfum agréable, quand je vous aurai fait sortir d’entre les peuples, et que je vous aurai rassemblés des pays dans lesquels vous serez dispersés, et que je serai sanctifié en vous aux yeux des nations.
  - Literal English review: I will accept you with your sweet savour, when I bring you out from the people, and gather you out of the countries wherein ye have been scattered; and I will be sanctified in you before the heathen.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:42
  - Original French: Et vous saurez que je suis l’Éternel, quand je vous aurai fait entrer dans la terre d’Israël, dans le pays touchant lequel j’ai levé ma main de le donner à vos pères.
  - Literal English review: And ye shall know that I am the LORD, when I shall bring you into the land of Israel, into the country for the which I lifted up mine hand to give it to your fathers.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:43
  - Original French: Et là vous vous souviendrez de vos voies et de toutes vos actions par lesquelles vous vous êtes rendus impurs, et vous aurez horreur de vous-mêmes à cause de toutes vos iniquités, que vous avez commises ;
  - Literal English review: And there shall ye remember your ways, and all your doings, wherein ye have been defiled; and ye shall lothe yourselves in your own sight for all your evils that ye have committed.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.20:44
  - Original French: et vous saurez que je suis l’Éternel, quand j’agirai envers vous à cause de mon nom, non pas selon vos mauvaises voies et selon vos actions corrompues, ô maison d’Israël, dit le Seigneur, l’Éternel.
  - Literal English review: And ye shall know that I am the LORD, when I have wrought with you for my name's sake, not according to your wicked ways, nor according to your corrupt doings, O ye house of Israel, saith the Lord GOD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:1
  - Original French: Et la parole de l’Éternel vint à moi, disant :
  - Literal English review: Moreover the word of the LORD came unto me, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:2
  - Original French: Fils d’homme, tourne ta face vers le sud, et distille [tes paroles] contre le midi*, et prophétise contre la forêt des champs du midi, et dis à la forêt du midi :
  - Literal English review: Son of man, set thy face toward the south, and drop thy word toward the south, and prophesy against the forest of the south field;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:3
  - Original French: Écoute la parole de l’Éternel : Ainsi dit le Seigneur, l’Éternel : Voici, j’allume en toi un feu qui consumera en toi tout bois vert et tout bois sec ; la flamme flamboyante ne sera pas éteinte, et tout ce qu’elle rencontrera* en sera brûlé, du midi jusqu’au nord.
  - Literal English review: And say to the forest of the south, Hear the word of the LORD; Thus saith the Lord GOD; Behold, I will kindle a fire in thee, and it shall devour every green tree in thee, and every dry tree: the flaming flame shall not be quenched, and all faces from the south to the north shall be burned therein.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:4
  - Original French: Et toute chair verra que moi, l’Éternel, je l’ai allumé ; il ne sera pas éteint.
  - Literal English review: And all flesh shall see that I the LORD have kindled it: it shall not be quenched.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:5
  - Original French: Et je dis : Ah, Seigneur Éternel ! ils disent de moi : Celui-ci ne parle-t-il pas en paraboles ?
  - Literal English review: Then said I, Ah Lord GOD! they say of me, Doth he not speak parables?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:6
  - Original French: Et la parole de l’Éternel vint à moi, disant :
  - Literal English review: And the word of the LORD came unto me, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:7
  - Original French: Fils d’homme, tourne ta face contre Jérusalem, et distille [tes paroles] contre les sanctuaires, et prophétise contre la terre d’Israël,
  - Literal English review: Son of man, set thy face toward Jerusalem, and drop thy word toward the holy places, and prophesy against the land of Israel,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:8
  - Original French: et dis à la terre d’Israël : Ainsi dit l’Éternel : Voici, c’est à toi que j’en veux, et je tirerai mon épée de son fourreau, et je retrancherai de toi le juste et le méchant.
  - Literal English review: And say to the land of Israel, Thus saith the LORD; Behold, I am against thee, and will draw forth my sword out of his sheath, and will cut off from thee the righteous and the wicked.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:9
  - Original French: Parce que je retrancherai de toi le juste et le méchant, à cause de cela mon épée sortira de son fourreau contre toute chair, du midi jusqu’au nord ;
  - Literal English review: Seeing then that I will cut off from thee the righteous and the wicked, therefore shall my sword go forth out of his sheath against all flesh from the south to the north:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:10
  - Original French: et toute chair saura que moi, l’Éternel, j’ai tiré mon épée de son fourreau : elle n’y retournera plus.
  - Literal English review: That all flesh may know that I the LORD have drawn forth my sword out of his sheath: it shall not return any more.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:11
  - Original French: Et toi, fils d’homme, gémis à te briser les reins, gémis avec amertume devant leurs yeux.
  - Literal English review: Sigh therefore, thou son of man, with the breaking of thy loins; and with bitterness sigh before their eyes.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:12
  - Original French: Et il arrivera que, quand ils te diront : Pourquoi gémis-tu ? tu diras : C’est à cause de la rumeur, car elle vient ; et tout cœur sera défaillant, et toutes les mains deviendront lâches, et tout esprit faiblira, et tous les genoux se fondront en eau. Voici, elle vient, elle est là, dit le Seigneur, l’Éternel.
  - Literal English review: And it shall be, when they say unto thee, Wherefore sighest thou? that thou shalt answer, For the tidings; because it cometh: and every heart shall melt, and all hands shall be feeble, and every spirit shall faint, and all knees shall be weak as water: behold, it cometh, and shall be brought to pass, saith the Lord GOD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:13
  - Original French: Et la parole de l’Éternel vint à moi, disant :
  - Literal English review: Again the word of the LORD came unto me, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:14
  - Original French: Fils d’homme, prophétise, et dis : Ainsi dit l’Éternel*: Dis : L’épée, l’épée est aiguisée et aussi fourbie.
  - Literal English review: Son of man, prophesy, and say, Thus saith the LORD; Say, A sword, a sword is sharpened, and also furbished:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:15
  - Original French: C’est afin qu’elle égorge bien, qu’elle est aiguisée ; c’est pour briller comme l’éclair, qu’elle est fourbie. Ou bien nous réjouirions-nous, [disant] : Le sceptre de mon fils méprise tout bois* ?
  - Literal English review: It is sharpened to make a sore slaughter; it is furbished that it may glitter: should we then make mirth? it contemneth the rod of my son, as every tree.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:16
  - Original French: Et il l’a donnée à fourbir, pour qu’on la prenne dans la main ; c’est une épée aiguisée, et elle est fourbie, pour la mettre dans la main de celui qui tue.
  - Literal English review: And he hath given it to be furbished, that it may be handled: this sword is sharpened, and it is furbished, to give it into the hand of the slayer.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:17
  - Original French: Crie et hurle, fils d’homme ! Car elle sera contre mon peuple, elle sera contre tous les princes d’Israël : ils sont livrés à l’épée avec mon peuple ; c’est pourquoi frappe sur ta cuisse.
  - Literal English review: Cry and howl, son of man: for it shall be upon my people, it shall be upon all the princes of Israel: terrors by reason of the sword shall be upon my people: smite therefore upon thy thigh.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:18
  - Original French: Car l’épreuve [est faite] ; et quoi ? … si même le sceptre méprisant n’existe plus ? dit le Seigneur, l’Éternel.
  - Literal English review: Because it is a trial, and what if the sword contemn even the rod? it shall be no more, saith the Lord GOD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:19
  - Original French: Et toi, fils d’homme, prophétise, et frappe tes mains l’une contre l’autre, et que [les coups de] l’épée redoublent jusqu’à la troisième fois ; c’est l’épée des tués, l’épée qui a tué le grand, [et] qui les environne.
  - Literal English review: Thou therefore, son of man, prophesy, and smite thine hands together, and let the sword be doubled the third time, the sword of the slain: it is the sword of the great men that are slain, which entereth into their privy chambers.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:20
  - Original French: C’est afin que le cœur se fonde et que les occasions de chute soient multipliées, que j’envoie l’épée menaçante contre toutes leurs portes. Ah ! elle est faite pour briller comme l’éclair, et affilée* pour tuer.
  - Literal English review: I have set the point of the sword against all their gates, that their heart may faint, and their ruins be multiplied: ah! it is made bright, it is wrapped up for the slaughter.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:21
  - Original French: Ramasse [tes forces], va à droite, tourne-toi, va à gauche, où que ta face soit dirigée.
  - Literal English review: Go thee one way or other, either on the right hand, or on the left, whithersoever thy face is set.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:22
  - Original French: Et moi aussi je frapperai mes mains l’une contre l’autre, et je satisferai ma fureur. Moi, l’Éternel, j’ai parlé.
  - Literal English review: I will also smite mine hands together, and I will cause my fury to rest: I the LORD have said it.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:23
  - Original French: Et la parole de l’Éternel vint à moi, disant :
  - Literal English review: The word of the LORD came unto me again, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:24
  - Original French: Et toi, fils d’homme, place devant toi deux chemins par où vienne l’épée du roi de Babylone : qu’ils partent tous deux du même pays ; et fais-toi un indicateur, fais-le à l’entrée du chemin d’une ville.
  - Literal English review: Also, thou son of man, appoint thee two ways, that the sword of the king of Babylon may come: both twain shall come forth out of one land: and choose thou a place, choose it at the head of the way to the city.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:25
  - Original French: Tu disposeras un chemin pour que l’épée vienne à Rabba des fils d’Ammon, et [un chemin] en Juda, [pour que l’épée vienne] à Jérusalem, la [ville] forte.
  - Literal English review: Appoint a way, that the sword may come to Rabbath of the Ammonites, and to Judah in Jerusalem the defenced.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:26
  - Original French: Car le roi de Babylone se tient au point d’embranchement de la route*, à la tête des deux chemins, pour pratiquer la divination : il secoue les flèches, il interroge les théraphim**, il examine le foie.
  - Literal English review: For the king of Babylon stood at the parting of the way, at the head of the two ways, to use divination: he made his arrows bright, he consulted with images, he looked in the liver.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:27
  - Original French: Dans sa droite est la divination touchant Jérusalem, pour placer des béliers, pour qu’on ouvre la bouche en cris de carnage, pour qu’on élève la voix en cris de guerre, pour placer des béliers contre les portes, pour élever des terrasses, pour bâtir des tours.
  - Literal English review: At his right hand was the divination for Jerusalem, to appoint captains, to open the mouth in the slaughter, to lift up the voice with shouting, to appoint battering rams against the gates, to cast a mount, and to build a fort.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:28
  - Original French: Et ce sera pour eux, à leurs yeux, une divination fausse, pour eux qui se sont engagés par serment ; mais lui, il rappellera le souvenir de l’iniquité, pour qu’ils soient pris.
  - Literal English review: And it shall be unto them as a false divination in their sight, to them that have sworn oaths: but he will call to remembrance the iniquity, that they may be taken.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:29
  - Original French: C’est pourquoi, ainsi dit le Seigneur, l’Éternel : Parce que vous rappelez en mémoire votre iniquité, en ce que vos transgressions sont découvertes, de sorte que vos péchés paraissent dans toutes vos actions ; parce que vous êtes rappelés en mémoire, vous serez pris par [sa] main.
  - Literal English review: Therefore thus saith the Lord GOD; Because ye have made your iniquity to be remembered, in that your transgressions are discovered, so that in all your doings your sins do appear; because, I say, that ye are come to remembrance, ye shall be taken with the hand.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:30
  - Original French: Et toi, profane, méchant prince d’Israël, dont le jour est venu au temps de l’iniquité de la fin,
  - Literal English review: And thou, profane wicked prince of Israel, whose day is come, when iniquity shall have an end,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:31
  - Original French: ainsi dit le Seigneur, l’Éternel : Ôte la tiare, et enlève la couronne ; ce qui est ne sera plus. Élève ce qui est bas, et abaisse ce qui est élevé.
  - Literal English review: Thus saith the Lord GOD; Remove the diadem, and take off the crown: this shall not be the same: exalt him that is low, and abase him that is high.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:32
  - Original French: J’en ferai une ruine*, une ruine*, une ruine* ! Ceci aussi ne sera plus, jusqu’à ce que vienne celui auquel appartient le juste jugement**, et je le lui donnerai.
  - Literal English review: I will overturn, overturn, overturn, it: and it shall be no more, until he come whose right it is; and I will give it him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:33
  - Original French: Et toi, fils d’homme, prophétise, et dis : Ainsi dit le Seigneur, l’Éternel, touchant les fils d’Ammon et touchant leur opprobre ; et tu diras : L’épée, l’épée est tirée, elle est fourbie pour la tuerie, pour dévorer, pour briller,
  - Literal English review: And thou, son of man, prophesy and say, Thus saith the Lord GOD concerning the Ammonites, and concerning their reproach; even say thou, The sword, the sword is drawn: for the slaughter it is furbished, to consume because of the glittering:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:34
  - Original French: pendant qu’ils ont pour toi des visions de vanité et qu’ils devinent pour toi le mensonge, pour te jeter sur les cous des méchants qui sont tués, dont le jour est venu au temps de l’iniquité de la fin.
  - Literal English review: Whiles they see vanity unto thee, whiles they divine a lie unto thee, to bring thee upon the necks of them that are slain, of the wicked, whose day is come, when their iniquity shall have an end.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:35
  - Original French: Remets-la dans son fourreau ! Je te* jugerai au lieu où tu fus créé, au pays de ton origine.
  - Literal English review: Shall I cause it to return into his sheath? I will judge thee in the place where thou wast created, in the land of thy nativity.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:36
  - Original French: Je verserai sur toi mon indignation, je soufflerai contre toi le feu de mon courroux, et je te livrerai en la main d’hommes brutaux, artisans de destruction.
  - Literal English review: And I will pour out mine indignation upon thee, I will blow against thee in the fire of my wrath, and deliver thee into the hand of brutish men, and skilful to destroy.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Ezek.21:37
  - Original French: Tu seras pour le feu, pour être dévoré ; ton sang sera au milieu du pays ; on ne se souviendra pas de toi ; car moi, l’Éternel, j’ai parlé.
  - Literal English review: Thou shalt be for fuel to the fire; thy blood shall be in the midst of the land; thou shalt be no more remembered: for I the LORD have spoken it.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`

### Hos.11 — HOSEA_11_12

Confidence: **MEDIUM**. Original KJV and JND Verse records are preserved separately in the JSON report.

#### Affected native KJV Steps

- S01 `Hosea 11:1-4` — **READY_IDENTITY**; target: 1-4 -> 1-4; Proposed mapping requires human review; it is not an approval or active projection.
- S02 `Hosea 11:5-7` — **READY_IDENTITY**; target: 5-7 -> 5-7; Proposed mapping requires human review; it is not an approval or active projection.
- S03 `Hosea 11:8-9` — **READY_IDENTITY**; target: 8-9 -> 8-9; Proposed mapping requires human review; it is not an approval or active projection.
- S04 `Hosea 11:10-11` — **READY_IDENTITY**; target: 10-11 -> 10-11; Proposed mapping requires human review; it is not an approval or active projection.
- S05 `Hosea 11:12` — **CROSS_CHAPTER_NOT_PROJECTABLE**; The textual counterpart is outside the source canonical Chapter, so no projection is permitted.

#### Verse correspondence

- KJV Hos.11:1 -> Hos.11:1, Hos.11:2, Hos.11:3, Hos.11:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Hos.11:2 -> Hos.11:1, Hos.11:2, Hos.11:3, Hos.11:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Hos.11:3 -> Hos.11:1, Hos.11:2, Hos.11:3, Hos.11:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Hos.11:4 -> Hos.11:1, Hos.11:2, Hos.11:3, Hos.11:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Hos.11:5 -> Hos.11:5, Hos.11:6, Hos.11:7; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Hos.11:6 -> Hos.11:5, Hos.11:6, Hos.11:7; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Hos.11:7 -> Hos.11:5, Hos.11:6, Hos.11:7; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Hos.11:8 -> Hos.11:8, Hos.11:9; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Hos.11:9 -> Hos.11:8, Hos.11:9; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Hos.11:10 -> Hos.11:10, Hos.11:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Hos.11:11 -> Hos.11:10, Hos.11:11; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Hos.11:12 -> Hos.12:1; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.

#### Verse-separated French and literal English review

- JND Hos.11:1
  - Original French: Quand Israël était jeune, je l’ai aimé, et j’ai appelé mon fils hors d’Égypte.
  - Literal English review: When Israel was a child, then I loved him, and called my son out of Egypt.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.11:2
  - Original French: [Les prophètes] les appelaient, et chaque fois ils s’en allaient d’auprès d’eux : ils sacrifiaient aux Baals et brûlaient de l’encens aux images taillées.
  - Literal English review: As they called them, so they went from them: they sacrificed unto Baalim, and burned incense to graven images.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.11:3
  - Original French: Et moi, j’ai enseigné à Éphraïm à marcher, — Il les a pris sur ses bras, — mais ils ne savaient pas que je les guérissais.
  - Literal English review: I taught Ephraim also to go, taking them by their arms; but they knew not that I healed them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.11:4
  - Original French: Je les tirais avec des cordes d’homme, avec des liens d’amour, et j’étais pour eux comme ceux qui ôteraient le joug de dessus leurs mâchoires et leur donneraient* doucement à manger.
  - Literal English review: I drew them with cords of a man, with bands of love: and I was to them as they that take off the yoke on their jaws, and I laid meat unto them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.11:5
  - Original French: Il ne retournera pas dans le pays d’Égypte, mais l’Assyrien sera son roi ; car ils ont refusé de revenir [à moi] ;
  - Literal English review: He shall not return into the land of Egypt, but the Assyrian shall be his king, because they refused to return.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.11:6
  - Original French: et l’épée fera le tour de leurs villes, détruira leurs barres, et les dévorera, à cause de leurs desseins.
  - Literal English review: And the sword shall abide on his cities, and shall consume his branches, and devour them, because of their own counsels.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.11:7
  - Original French: Et mon peuple tient à se détourner de moi ; on les appelle vers le [Très]-Haut : pas un d’eux ne l’exalte.
  - Literal English review: And my people are bent to backsliding from me: though they called them to the most High, none at all would exalt him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.11:8
  - Original French: Que ferai-je de toi*, Éphraïm ? Comment te livrerais-je, Israël ? Comment ferais-je de toi comme d’Adma, te rendrais-je tel que Tseboïm ? Mon cœur est changé en moi ; toutes ensemble, mes compassions se sont émues.
  - Literal English review: How shall I give thee up, Ephraim? how shall I deliver thee, Israel? how shall I make thee as Admah? how shall I set thee as Zeboim? mine heart is turned within me, my repentings are kindled together.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.11:9
  - Original French: Je ne donnerai pas cours à l’ardeur de ma colère, je ne détruirai pas de nouveau Éphraïm ; car je suis *Dieu, et non pas un homme, — le Saint, au milieu de toi ; et je ne viendrai pas avec colère*.
  - Literal English review: I will not execute the fierceness of mine anger, I will not return to destroy Ephraim: for I am God, and not man; the Holy One in the midst of thee: and I will not enter into the city.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.11:10
  - Original French: Ils marcheront après l’Éternel. Il rugira comme un lion ; car il rugira, et les fils accourront en émoi de l’occident*,
  - Literal English review: They shall walk after the LORD: he shall roar like a lion: when he shall roar, then the children shall tremble from the west.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.11:11
  - Original French: ils accourront en émoi de l’Égypte comme un oiseau, et, comme une colombe, du pays d’Assyrie ; et je les ferai habiter dans leurs maisons, dit l’Éternel.
  - Literal English review: They shall tremble as a bird out of Egypt, and as a dove out of the land of Assyria: and I will place them in their houses, saith the LORD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:1
  - Original French: Éphraïm m’entoure de mensonge, et la maison d’Israël de fraude ; mais Juda marche encore avec *Dieu, et avec les vrais saints*.
  - Literal English review: Ephraim compasseth me about with lies, and the house of Israel with deceit: but Judah yet ruleth with God, and is faithful with the saints.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:2
  - Original French: Éphraïm se repaît de vent, et poursuit le vent d’orient ; tout le jour il multiplie le mensonge et la dévastation ; et ils font alliance avec l’Assyrie, et portent de l’huile en Égypte.
  - Literal English review: Ephraim feedeth on wind, and followeth after the east wind: he daily increaseth lies and desolation; and they do make a covenant with the Assyrians, and oil is carried into Egypt.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:3
  - Original French: L’Éternel a aussi un débat avec Juda, et il punira Jacob selon ses voies, et il lui rendra selon ses actions.
  - Literal English review: The LORD hath also a controversy with Judah, and will punish Jacob according to his ways; according to his doings will he recompense him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:4
  - Original French: Dans le ventre il prit son frère par le talon, et par sa force il lutta avec Dieu ;
  - Literal English review: He took his brother by the heel in the womb, and by his strength he had power with God:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:5
  - Original French: oui, il lutta avec l’Ange et prévalut : il pleura et le supplia. À Béthel, il le trouva ; et là, il parla avec nous :
  - Literal English review: Yea, he had power over the angel, and prevailed: he wept, and made supplication unto him: he found him in Bethel, and there he spake with us;
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:6
  - Original French: et l’Éternel, le Dieu des armées, — l’Éternel, est son mémorial*.
  - Literal English review: Even the LORD God of hosts; the LORD is his memorial.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:7
  - Original French: Et toi, retourne à ton Dieu, garde la piété* et le jugement, et attends-toi à ton Dieu continuellement.
  - Literal English review: Therefore turn thou to thy God: keep mercy and judgment, and wait on thy God continually.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:8
  - Original French: C’est un marchand ; la fausse balance est dans sa main ; il aime à extorquer.
  - Literal English review: He is a merchant, the balances of deceit are in his hand: he loveth to oppress.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:9
  - Original French: Et Éphraïm dit : Toutefois je me suis enrichi, je me suis procuré des biens. Dans tout mon travail on n’a trouvé contre moi aucune iniquité qui soit péché.
  - Literal English review: And Ephraim said, Yet I am become rich, I have found me out substance: in all my labours they shall find none iniquity in me that were sin.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:10
  - Original French: Et moi, l’Éternel ton Dieu dès le pays d’Égypte, je te ferai encore habiter sous des tentes, comme aux jours de la fête solennelle.
  - Literal English review: And I that am the LORD thy God from the land of Egypt will yet make thee to dwell in tabernacles, as in the days of the solemn feast.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:11
  - Original French: Et j’ai parlé aux prophètes ; et moi, j’ai multiplié les visions, et, par les prophètes, j’ai parlé en similitudes.
  - Literal English review: I have also spoken by the prophets, and I have multiplied visions, and used similitudes, by the ministry of the prophets.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:12
  - Original French: Si Galaad est vanité*, eux, ils ne seront que néant. À Guilgal, ils ont sacrifié des bœufs ; leurs autels aussi seront comme des tas de pierres dans les sillons des champs.
  - Literal English review: Is there iniquity in Gilead? surely they are vanity: they sacrifice bullocks in Gilgal; yea, their altars are as heaps in the furrows of the fields.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:13
  - Original French: Et Jacob s’enfuit dans la plaine de Syrie ; et Israël servit pour une femme ; et pour une femme, il garda [les troupeaux].
  - Literal English review: And Jacob fled into the country of Syria, and Israel served for a wife, and for a wife he kept sheep.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:14
  - Original French: Et, par un prophète, l’Éternel fit monter Israël d’Égypte, et par un prophète il* fut gardé.
  - Literal English review: And by a prophet the LORD brought Israel out of Egypt, and by a prophet was he preserved.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Hos.12:15
  - Original French: Éphraïm a amèrement provoqué la colère : son Seigneur laissera sur lui son sang, et lui rendra ses mépris.
  - Literal English review: Ephraim provoked him to anger most bitterly: therefore shall he leave his blood upon him, and his reproach shall his Lord return unto him.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`

### Jonah.1 — JONAH_1_2

Confidence: **MEDIUM**. Original KJV and JND Verse records are preserved separately in the JSON report.

#### Affected native KJV Steps

- S01 `Jonah 1:1-2` — **READY_IDENTITY**; target: 1-2 -> 1-2; Proposed mapping requires human review; it is not an approval or active projection.
- S02 `Jonah 1:3` — **READY_IDENTITY**; target: 3-3 -> 3-3; Proposed mapping requires human review; it is not an approval or active projection.
- S03 `Jonah 1:4-6` — **READY_IDENTITY**; target: 4-6 -> 4-6; Proposed mapping requires human review; it is not an approval or active projection.
- S04 `Jonah 1:7-10` — **READY_IDENTITY**; target: 7-10 -> 7-10; Proposed mapping requires human review; it is not an approval or active projection.
- S05 `Jonah 1:11-16` — **READY_IDENTITY**; target: 11-16 -> 11-16; Proposed mapping requires human review; it is not an approval or active projection.
- S06 `Jonah 1:17` — **CROSS_CHAPTER_NOT_PROJECTABLE**; The textual counterpart is outside the source canonical Chapter, so no projection is permitted.

#### Verse correspondence

- KJV Jonah.1:1 -> Jonah.1:1, Jonah.1:2; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:2 -> Jonah.1:1, Jonah.1:2; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:3 -> Jonah.1:3; relation: SAME_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:4 -> Jonah.1:4, Jonah.1:5, Jonah.1:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:5 -> Jonah.1:4, Jonah.1:5, Jonah.1:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:6 -> Jonah.1:4, Jonah.1:5, Jonah.1:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:7 -> Jonah.1:7, Jonah.1:8, Jonah.1:9, Jonah.1:10; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:8 -> Jonah.1:7, Jonah.1:8, Jonah.1:9, Jonah.1:10; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:9 -> Jonah.1:7, Jonah.1:8, Jonah.1:9, Jonah.1:10; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:10 -> Jonah.1:7, Jonah.1:8, Jonah.1:9, Jonah.1:10; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:11 -> Jonah.1:11, Jonah.1:12, Jonah.1:13, Jonah.1:14, Jonah.1:15, Jonah.1:16; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:12 -> Jonah.1:11, Jonah.1:12, Jonah.1:13, Jonah.1:14, Jonah.1:15, Jonah.1:16; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:13 -> Jonah.1:11, Jonah.1:12, Jonah.1:13, Jonah.1:14, Jonah.1:15, Jonah.1:16; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:14 -> Jonah.1:11, Jonah.1:12, Jonah.1:13, Jonah.1:14, Jonah.1:15, Jonah.1:16; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:15 -> Jonah.1:11, Jonah.1:12, Jonah.1:13, Jonah.1:14, Jonah.1:15, Jonah.1:16; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:16 -> Jonah.1:11, Jonah.1:12, Jonah.1:13, Jonah.1:14, Jonah.1:15, Jonah.1:16; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV Jonah.1:17 -> Jonah.2:1; relation: CROSSES_JND_CHAPTER_BOUNDARY; projection: forbidden; The reviewed correspondence is retained, but cross-Chapter projection is forbidden.

#### Verse-separated French and literal English review

- JND Jonah.1:1
  - Original French: Et la parole de l’Éternel [vint] à Jonas, fils d’Amitthaï,* disant :
  - Literal English review: Now the word of the LORD came unto Jonah the son of Amittai, saying,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:2
  - Original French: Lève-toi, va à Ninive, la grande ville, et crie contre elle, car leur méchanceté est montée devant moi.
  - Literal English review: Arise, go to Nineveh, that great city, and cry against it; for their wickedness is come up before me.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:3
  - Original French: Et Jonas se leva pour s’enfuir à Tarsis, de devant la face de l’Éternel ; et il descendit à Joppé* et trouva un navire allant à Tarsis ; et ayant donné le prix de sa place, il y descendit pour aller avec eux à Tarsis, de devant la face de l’Éternel.
  - Literal English review: But Jonah rose up to flee unto Tarshish from the presence of the LORD, and went down to Joppa; and he found a ship going to Tarshish: so he paid the fare thereof, and went down into it, to go with them unto Tarshish from the presence of the LORD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:4
  - Original French: Et l’Éternel envoya* un grand vent sur la mer ; et il y eut une grande tempête sur la mer, de sorte que le navire semblait vouloir se briser.
  - Literal English review: But the LORD sent out a great wind into the sea, and there was a mighty tempest in the sea, so that the ship was like to be broken.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:5
  - Original French: Et les marins eurent peur et crièrent chacun à son dieu ; et ils jetèrent dans la mer les objets qui étaient dans le navire, pour l’en alléger. Et Jonas était descendu au fond du vaisseau et s’était couché, et dormait profondément.
  - Literal English review: Then the mariners were afraid, and cried every man unto his god, and cast forth the wares that were in the ship into the sea, to lighten it of them. But Jonah was gone down into the sides of the ship; and he lay, and was fast asleep.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:6
  - Original French: Et le maître des rameurs s’approcha de lui, et lui dit : Que fais-tu, dormeur ? Lève-toi, crie à ton Dieu ! Peut-être Dieu pensera-t-il à nous, et nous ne périrons pas.
  - Literal English review: So the shipmaster came to him, and said unto him, What meanest thou, O sleeper? arise, call upon thy God, if so be that God will think upon us, that we perish not.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:7
  - Original French: Et ils se dirent l’un à l’autre : Venez, jetons le sort, afin que nous sachions à cause de qui ce malheur nous arrive. Et ils jetèrent le sort, et le sort tomba sur Jonas.
  - Literal English review: And they said every one to his fellow, Come, and let us cast lots, that we may know for whose cause this evil is upon us. So they cast lots, and the lot fell upon Jonah.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:8
  - Original French: Et ils lui dirent : Déclare-nous à cause de qui ce mal nous est arrivé ? Quelle est ton occupation ? et d’où viens-tu ? Quel est ton pays, et de quel peuple es-tu ?
  - Literal English review: Then said they unto him, Tell us, we pray thee, for whose cause this evil is upon us; What is thine occupation? and whence comest thou? what is thy country? and of what people art thou?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:9
  - Original French: Et il leur dit : Je suis Hébreu, et je crains l’Éternel, le Dieu des cieux, qui a fait la mer et la terre*.
  - Literal English review: And he said unto them, I am an Hebrew; and I fear the LORD, the God of heaven, which hath made the sea and the dry land.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:10
  - Original French: Et les hommes eurent une grande frayeur, et ils lui dirent : Qu’est-ce que tu as fait ? Car les hommes savaient qu’il s’enfuyait de devant la face de l’Éternel, car il le leur avait déclaré.
  - Literal English review: Then were the men exceedingly afraid, and said unto him, Why hast thou done this? For the men knew that he fled from the presence of the LORD, because he had told them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:11
  - Original French: Et ils lui dirent : Que te ferons-nous, afin que la mer s’apaise pour nous ? car la mer allait grossissant toujours.
  - Literal English review: Then said they unto him, What shall we do unto thee, that the sea may be calm unto us? for the sea wrought, and was tempestuous.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:12
  - Original French: Et il leur dit : Prenez-moi et jetez-moi à la mer, et la mer s’apaisera pour vous ; car je sais que c’est à cause de moi que cette grosse tempête est [venue] sur vous.
  - Literal English review: And he said unto them, Take me up, and cast me forth into the sea; so shall the sea be calm unto you: for I know that for my sake this great tempest is upon you.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:13
  - Original French: Mais les hommes ramèrent* pour regagner la terre ; et ils ne purent pas, car la mer allait toujours grossissant contre eux.
  - Literal English review: Nevertheless the men rowed hard to bring it to the land; but they could not: for the sea wrought, and was tempestuous against them.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:14
  - Original French: Et ils crièrent à l’Éternel, et dirent : Ah, Éternel ! que nous ne périssions pas, nous t’en prions, à cause de la vie de cet homme ; et ne mets pas sur nous du sang innocent ; car toi, Éternel, tu as fait comme il t’a plu.
  - Literal English review: Wherefore they cried unto the LORD, and said, We beseech thee, O LORD, we beseech thee, let us not perish for this man's life, and lay not upon us innocent blood: for thou, O LORD, hast done as it pleased thee.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:15
  - Original French: Et ils prirent Jonas et le jetèrent à la mer ; et la fureur de la mer s’arrêta.
  - Literal English review: So they took up Jonah, and cast him forth into the sea: and the sea ceased from her raging.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.1:16
  - Original French: Et les hommes craignirent beaucoup* l’Éternel, et offrirent** un sacrifice à l’Éternel, et firent des vœux.
  - Literal English review: Then the men feared the LORD exceedingly, and offered a sacrifice unto the LORD, and made vows.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.2:1
  - Original French: Et l’Éternel prépara un grand poisson pour engloutir Jonas ; et Jonas fut dans les entrailles du poisson trois jours et trois nuits.
  - Literal English review: Now the LORD had prepared a great fish to swallow up Jonah. And Jonah was in the belly of the fish three days and three nights.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.2:2
  - Original French: Et Jonas pria l’Éternel, son Dieu, des entrailles du poisson,
  - Literal English review: Then Jonah prayed unto the LORD his God out of the fish's belly, Then Jonah prayed unto the LORD his God out of the fish's belly,
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. More than one reviewed inverse correspondence meets this JND Verse; inspect the clause alignment before any use.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.2:3
  - Original French: et il dit :
  - Literal English review: And said, I cried by reason of mine affliction unto the LORD, and he heard me; out of the belly of hell cried I, and thou heardest my voice.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.2:4
  - Original French: Tu m’as jeté dans l’abîme, dans le cœur des mers, et le courant m’a entouré ; toutes tes vagues et tes flots ont passé sur moi.
  - Literal English review: For thou hadst cast me into the deep, in the midst of the seas; and the floods compassed me about: all thy billows and thy waves passed over me.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.2:5
  - Original French: Et moi je disais : Je suis rejeté de devant tes yeux : toutefois, je regarderai encore vers le temple de ta sainteté.
  - Literal English review: Then I said, I am cast out of thy sight; yet I will look again toward thy holy temple.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.2:6
  - Original French: Les eaux m’ont environné jusqu’à l’âme, l’abîme m’a entouré, les algues ont enveloppé ma tête.
  - Literal English review: The waters compassed me about, even to the soul: the depth closed me round about, the weeds were wrapped about my head.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.2:7
  - Original French: Je suis descendu jusqu’aux fondements des montagnes ; les barres de la terre s’étaient fermées sur moi pour toujours ; mais, ô Éternel, mon Dieu, tu as fait remonter ma vie de la fosse.
  - Literal English review: I went down to the bottoms of the mountains; the earth with her bars was about me for ever: yet hast thou brought up my life from corruption, O LORD my God.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.2:8
  - Original French: Quand mon âme défaillait en moi, je me suis souvenu de l’Éternel, et ma prière est venue jusqu’à toi, dans le temple* de ta sainteté.
  - Literal English review: When my soul fainted within me I remembered the LORD: and my prayer came in unto thee, into thine holy temple.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.2:9
  - Original French: Ceux qui regardent aux vanités mensongères* abandonnent la grâce qui est à eux.
  - Literal English review: They that observe lying vanities forsake their own mercy.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.2:10
  - Original French: Mais moi, je te sacrifierai avec une voix de louange ; je m’acquitterai de ce que j’ai voué. La délivrance est de l’Éternel.
  - Literal English review: But I will sacrifice unto thee with the voice of thanksgiving; I will pay that that I have vowed. Salvation is of the LORD.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND Jonah.2:11
  - Original French: Et l’Éternel commanda au poisson, et il vomit Jonas sur la terre*.
  - Literal English review: And the LORD spake unto the fish, and it vomited out Jonah upon the dry land.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`

### 2Cor.13 — SECOND_CORINTHIANS_13

Confidence: **MEDIUM**. Original KJV and JND Verse records are preserved separately in the JSON report.

#### Affected native KJV Steps

- S01 `2 Corinthians 13:1-4` — **READY_IDENTITY**; target: 1-4 -> 1-4; Proposed mapping requires human review; it is not an approval or active projection.
- S02 `2 Corinthians 13:5-6` — **READY_IDENTITY**; target: 5-6 -> 5-6; Proposed mapping requires human review; it is not an approval or active projection.
- S03 `2 Corinthians 13:7-10` — **READY_IDENTITY**; target: 7-10 -> 7-10; Proposed mapping requires human review; it is not an approval or active projection.
- S04 `2 Corinthians 13:11-14` — **READY_EXPLICIT_MANY_TO_ONE**; target: 11-11 -> 11-11; 12-12 -> 12-12; 13-14 -> 13-13; Proposed mapping requires human review; it is not an approval or active projection.

#### Verse correspondence

- KJV 2Cor.13:1 -> 2Cor.13:1, 2Cor.13:2, 2Cor.13:3, 2Cor.13:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:2 -> 2Cor.13:1, 2Cor.13:2, 2Cor.13:3, 2Cor.13:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:3 -> 2Cor.13:1, 2Cor.13:2, 2Cor.13:3, 2Cor.13:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:4 -> 2Cor.13:1, 2Cor.13:2, 2Cor.13:3, 2Cor.13:4; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:5 -> 2Cor.13:5, 2Cor.13:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:6 -> 2Cor.13:5, 2Cor.13:6; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:7 -> 2Cor.13:7, 2Cor.13:8, 2Cor.13:9, 2Cor.13:10; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:8 -> 2Cor.13:7, 2Cor.13:8, 2Cor.13:9, 2Cor.13:10; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:9 -> 2Cor.13:7, 2Cor.13:8, 2Cor.13:9, 2Cor.13:10; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:10 -> 2Cor.13:7, 2Cor.13:8, 2Cor.13:9, 2Cor.13:10; relation: DIFFERENT_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:11 -> 2Cor.13:11; relation: SAME_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:12 -> 2Cor.13:12; relation: SAME_COORDINATE_SAME_CONTENT; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:13 -> 2Cor.13:13; relation: MULTIPLE_KJV_TO_ONE_JND; projection: review-only candidate; Clause review supports this verse-level correspondence.
- KJV 2Cor.13:14 -> 2Cor.13:13; relation: MULTIPLE_KJV_TO_ONE_JND; projection: review-only candidate; Clause review supports this verse-level correspondence.

#### Verse-separated French and literal English review

- JND 2Cor.13:1
  - Original French: C’est ici la troisième fois que je viens à vous : par la bouche de deux ou de trois témoins toute affaire* sera établie.
  - Literal English review: This is the third time I am coming to you. In the mouth of two or three witnesses shall every word be established.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:2
  - Original French: J’ai déjà dit, et je dis à l’avance, comme si j’étais présent pour la seconde fois, et maintenant étant absent, à ceux qui ont péché auparavant et à tous les autres, que si je viens encore une fois, je n’épargnerai pas.
  - Literal English review: I told you before, and foretell you, as if I were present, the second time; and being absent now I write to them which heretofore have sinned, and to all other, that, if I come again, I will not spare:
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:3
  - Original French: Puisque vous cherchez une preuve que Christ parle en moi (lequel n’est pas faible envers vous, mais puissant au milieu de vous ;
  - Literal English review: Since ye seek a proof of Christ speaking in me, which to you-ward is not weak, but is mighty in you.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:4
  - Original French: car même s’il a été crucifié en infirmité, néanmoins il vit par la puissance de Dieu ; car aussi nous, nous sommes faibles en lui, mais nous vivrons avec lui, par la puissance de Dieu envers vous),
  - Literal English review: For though he was crucified through weakness, yet he liveth by the power of God. For we also are weak in him, but we shall live with him by the power of God toward you.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:5
  - Original French: examinez-vous vous-mêmes, [et voyez] si vous êtes dans la foi ; éprouvez-vous vous-mêmes. Ne reconnaissez-vous pas à l’égard de vous-mêmes que Jésus Christ est en vous ? à moins que vous ne soyez des réprouvés ;
  - Literal English review: Examine yourselves, whether ye be in the faith; prove your own selves. Know ye not your own selves, how that Jesus Christ is in you, except ye be reprobates?
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:6
  - Original French: mais j’espère que vous connaîtrez que nous, nous ne sommes pas des réprouvés.
  - Literal English review: But I trust that ye shall know that we are not reprobates.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:7
  - Original French: Mais nous prions Dieu que vous ne fassiez aucun mal, non afin que nous, nous paraissions approuvés, mais afin que vous, vous fassiez ce qui est bon, et que nous, nous soyons comme des réprouvés ;
  - Literal English review: Now I pray to God that ye do no evil; not that we should appear approved, but that ye should do that which is honest, though we be as reprobates.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:8
  - Original French: car nous ne pouvons rien contre la vérité, mais pour la vérité.
  - Literal English review: For we can do nothing against the truth, but for the truth.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:9
  - Original French: Car nous nous réjouissons lorsque nous, nous sommes faibles, et que vous, vous êtes puissants : et nous demandons ceci aussi, votre perfectionnement.
  - Literal English review: For we are glad, when we are weak, and ye are strong: and this also we wish, even your perfection.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:10
  - Original French: C’est pourquoi j’écris ces choses étant absent, afin que, quand je serai présent, je n’use pas de sévérité, selon l’autorité* que le Seigneur m’a donnée pour l’édification et non pas pour la destruction.
  - Literal English review: Therefore I write these things being absent, lest being present I should use sharpness, according to the power which the Lord hath given me to edification, and not to destruction.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:11
  - Original French: Au reste, frères, réjouissez-vous ; perfectionnez-vous ; soyez consolés* ; ayez un même sentiment ; vivez en paix : et le Dieu d’amour et de paix sera avec vous.
  - Literal English review: Finally, brethren, farewell. Be perfect, be of good comfort, be of one mind, live in peace; and the God of love and peace shall be with you.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:12
  - Original French: Saluez-vous les uns les autres par un saint baiser.
  - Literal English review: Greet one another with an holy kiss.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`
- JND 2Cor.13:13
  - Original French: Tous les saints vous saluent. Que la grâce du seigneur Jésus Christ, et l’amour de Dieu, et la communion du Saint Esprit, soient avec vous tous !
  - Literal English review: All the saints salute you. The grace of the Lord Jesus Christ, and the love of God, and the communion of the Holy Ghost, be with you all. Amen.
  - Uncertainty: Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version. French grammatical nuance may differ even where the clause sequence and semantic content agree.
  - Status: `NON_AUTHORITATIVE_REVIEW_AID`

## Empty JND Verse versus native KJV Step audit

| JND coordinate | Quality issue | Classification | Intersecting Steps | Affected Steps | Blocks whole Step | Display treatment |
|---|---|---|---:|---|---|---|
| Prov.31:10 | EMPTY_VERSE-001 | AT_STEP_START | 1 | S04 Proverbs 31:10-18: PARTIALLY_DISPLAYED; excluded 10; fragments 11-18; marker moves to first visible fragment; one visual fragment | no | Keep the original logical Step and source identity; leave only this empty JND Verse visible and uncolored, and display maximal contiguous non-empty target fragments. |
| Isa.14:9 | EMPTY_VERSE-002 | INSIDE_STEP | 1 | S02 Isaiah 14:4-11: PARTIALLY_DISPLAYED; excluded 9; fragments 4-8,10-11; marker unchanged; multiple visual fragments | no | Keep the original logical Step and source identity; leave only this empty JND Verse visible and uncolored, and display maximal contiguous non-empty target fragments. |
| Matt.23:14 | EMPTY_VERSE-003 | INSIDE_STEP | 1 | S02 Matthew 23:13-22: PARTIALLY_DISPLAYED; excluded 14; fragments 13-13,15-22; marker unchanged; multiple visual fragments | no | Keep the original logical Step and source identity; leave only this empty JND Verse visible and uncolored, and display maximal contiguous non-empty target fragments. |
| Acts.8:37 | EMPTY_VERSE-004 | INSIDE_STEP | 1 | S03 Acts 8:26-40: PARTIALLY_DISPLAYED; excluded 37,38; fragments 26-36,39-40; marker unchanged; multiple visual fragments | no | Keep the original logical Step and source identity; leave only this empty JND Verse visible and uncolored, and display maximal contiguous non-empty target fragments. |
| Acts.8:38 | EMPTY_VERSE-005 | INSIDE_STEP | 1 | S03 Acts 8:26-40: PARTIALLY_DISPLAYED; excluded 37,38; fragments 26-36,39-40; marker unchanged; multiple visual fragments | no | Keep the original logical Step and source identity; leave only this empty JND Verse visible and uncolored, and display maximal contiguous non-empty target fragments. |
| Acts.15:34 | EMPTY_VERSE-006 | INSIDE_STEP | 1 | S03 Acts 15:22-35: PARTIALLY_DISPLAYED; excluded 34,35; fragments 22-33; marker unchanged; one visual fragment | no | Keep the original logical Step and source identity; leave only this empty JND Verse visible and uncolored, and display maximal contiguous non-empty target fragments. |
| Acts.15:35 | EMPTY_VERSE-007 | AT_STEP_END | 1 | S03 Acts 15:22-35: PARTIALLY_DISPLAYED; excluded 34,35; fragments 22-33; marker unchanged; one visual fragment | no | Keep the original logical Step and source identity; leave only this empty JND Verse visible and uncolored, and display maximal contiguous non-empty target fragments. |
| Rom.8:34 | EMPTY_VERSE-008 | INSIDE_STEP | 1 | S04 Romans 8:28-39: PARTIALLY_DISPLAYED; excluded 34,35; fragments 28-33,36-39; marker unchanged; multiple visual fragments | no | Keep the original logical Step and source identity; leave only this empty JND Verse visible and uncolored, and display maximal contiguous non-empty target fragments. |
| Rom.8:35 | EMPTY_VERSE-009 | INSIDE_STEP | 1 | S04 Romans 8:28-39: PARTIALLY_DISPLAYED; excluded 34,35; fragments 28-33,36-39; marker unchanged; multiple visual fragments | no | Keep the original logical Step and source identity; leave only this empty JND Verse visible and uncolored, and display maximal contiguous non-empty target fragments. |

## Translation method and limitations

The literal English review fields are alignment aids derived only after comparing each separate JND French Verse with its reviewed clause-aligned KJV counterpart. They preserve the JND coordinate boundaries, may repeat supplied KJV wording only where the French supports it, carry explicit uncertainty notes, and are not independent Scripture, textual certification, replacement text, or approval.

## Determinism and write boundary

The JSON and Markdown outputs use stable canonical Book/Chapter/Verse/Step order, fixed field ordering, no timestamps, and a final newline. The runner refuses to overwrite an existing non-identical output set; reruns accept only byte-identical outputs. Scripture and Fingerprint reads are read-only; the Fingerprint asset is opened from supplied bytes in an isolated in-memory repository.

No Scripture source, Bible SQLite, source-quality report, native Fingerprint asset/manifest, CUVS Fingerprint asset, runtime, or UI was modified. No JND Scripture was repaired and no native JND Fingerprint asset was produced. JND remains quarantined, product-ineligible, and development-display-only. Projection remains inactive.
