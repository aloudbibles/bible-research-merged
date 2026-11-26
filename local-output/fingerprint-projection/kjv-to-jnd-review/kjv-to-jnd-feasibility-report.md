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
- Textually reviewed mapping proposals: 63; all remain review-only and inactive. Coordinate equality inside any structurally different Chapter is insufficient.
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
- 2Cor.13 S04 2 Corinthians 13:11-14 → 11-11 → 11-11 (ONE_TO_ONE); 12-12 → 12-12 (ONE_TO_ONE); 13-14 → 13-13 (MANY_TO_ONE) — REVIEW_ONLY

### Empty-target conflicts

6 native Steps are rejected because their same-coordinate JND target contains one or more EMPTY_VERSE records. All nine source-quality EMPTY_VERSE records occur within these six native Steps.
- Prov.31 S04 Proverbs 31:10-18: Empty JND target Verse(s): 10.
- Isa.14 S02 Isaiah 14:4-11: Empty JND target Verse(s): 9.
- Matt.23 S02 Matthew 23:13-22: Empty JND target Verse(s): 14.
- Acts.8 S03 Acts 8:26-40: Empty JND target Verse(s): 37, 38.
- Acts.15 S03 Acts 15:22-35: Empty JND target Verse(s): 34, 35.
- Rom.8 S04 Romans 8:28-39: Empty JND target Verse(s): 34, 35.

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
- John.1 S01 John 1:1-18: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- John.1 S02 John 1:19-28: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- John.1 S03 John 1:29-34: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- John.1 S04 John 1:35-42: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- John.1 S05 John 1:43-51: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Acts.8 S01 Acts 8:1-8: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Acts.8 S02 Acts 8:9-25: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Acts.15 S01 Acts 15:1-5: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Acts.15 S02 Acts 15:6-21: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Acts.15 S04 Acts 15:36-41: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Rom.8 S01 Romans 8:1-11: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Rom.8 S02 Romans 8:12-17: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- Rom.8 S03 Romans 8:18-27: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 2Cor.13 S01 2 Corinthians 13:1-4: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 2Cor.13 S02 2 Corinthians 13:5-6: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
- 2Cor.13 S03 2 Corinthians 13:7-10: SEMANTIC_ALIGNMENT_REQUIRED — Semantic alignment has not been reviewed; no target is proposed.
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
  - S01 2 Corinthians 13:1-4: Semantic alignment has not been reviewed; no target is proposed.
  - S02 2 Corinthians 13:5-6: Semantic alignment has not been reviewed; no target is proposed.
  - S03 2 Corinthians 13:7-10: Semantic alignment has not been reviewed; no target is proposed.
  - S04 2 Corinthians 13:11-14: Proposed mapping requires human review; it is not an approval or active projection.

## Translation method and limitations

For alignment units, the English supporting text is the unchanged KJV source Verse text, paired individually with its proposed JND Verse coordinate; this preserves every source Verse boundary and does not present a paraphrase of multiple JND Verses as one gloss. It is not an independent translation of JND French, textual certification, replacement Scripture, or an approval. Original French and KJV Verse records remain separate and unaltered in the machine-readable packets. The previously prepared literal French-to-English glosses remain separately identified in exceptional-Chapter packets.

## Determinism and write boundary

The JSON and Markdown outputs use stable canonical Book/Chapter/Verse/Step order, fixed field ordering, no timestamps, and a final newline. The runner refuses to overwrite an existing non-identical output set; reruns accept only byte-identical outputs. Scripture and Fingerprint reads are read-only; the Fingerprint asset is opened from supplied bytes in an isolated in-memory repository.

No Scripture source, Bible SQLite, source-quality report, native Fingerprint asset/manifest, CUVS Fingerprint asset, runtime, or UI was modified. JND remains quarantined and development-display-only.
