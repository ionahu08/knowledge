# Learning Gaps & Misconceptions Index

**Purpose:** Track concepts, distinctions, and skills that are hard to grasp or need repeated explanation.

**Organization:** By part (1-7), matching `qa/` and `core/`. Filenames follow the same convention: `NN-lowercase-topic.md`.

---

## How to Use This Index

1. **Before teaching a section, read its file.** Known-thin areas need mechanism and worked numbers, not another conceptual pass.
2. **After a checkpoint, log anything that needed re-teaching.** That is the highest-signal output of the learning loop.
3. **When a gap closes**, note what helped and point to where core now covers it. Leave the resolved/in-progress call to the user - whether it landed is a fact about their understanding, not about the files.

---

## Tracked Gaps by Topic

### Part 1: Foundation & Theory
**File:** `01-foundation-theory.md`

| Concept | Status | Last Updated |
|---------|--------|--------------|
| logQ correction: stream frequency, not in-batch count | in-progress, 1 occurrence (review R01 #5) | 2026-09-16 |
| Temperature: where the push goes, not how big the gradient is | in-progress, taught wrong in Q27 (found 2026-12-08) | 2026-12-08 |
| A label improving is not the goal improving (Treatment C: engagement +18.8%, DAU -0.5%) | in-progress, flagged by the user for review (R02 #24) | 2026-12-08 |

### Part 2: Data Pipeline
**File:** `02-data-pipeline.md`

| Concept | Status | Last Updated |
|---------|--------|--------------|
| (none yet) | - | - |

### Part 3: Retrieval Stage
**File:** `03-retrieval-stage.md`

| Concept | Status | Last Updated |
|---------|--------|--------------|
| CLIP vs BERT vs ResNet: when to use each | resolved (core 8.2) | 2026-09-01 |
| Item content features vs item embedding (refresh cadence) | in-progress, 1 occurrence (review R01 #4) | 2026-09-16 |
| Hard negatives: small mixed-in share vs hard negatives alone | in-progress, 1 occurrence (review R01 #19) | 2026-09-16 |

### Part 4: Ranking Stage
**File:** `04-ranking-stage.md`

| Concept | Status | Last Updated |
|---------|--------|--------------|
| Layer-by-layer interaction building | in-progress; the explanation that was recorded as helping was wrong, core 4.5 rewritten | 2026-09-16 |
| Element-wise multiply & parameter growth | in-progress (thinnest of the three; core 4.5 rewritten) | 2026-09-16 |
| Strategic sparsity vs dead neurons | in-progress (core 4.6 has the batch-level framing) | 2026-09-01 |
| Calibration vs blend weights | in-progress, 1 occurrence (review R01 #8) | 2026-09-16 |
| Matrix rank (prerequisite for low-rank factorization) | in-progress, 1 occurrence (review R01 #10) | 2026-09-16 |

### Part 5: Re-Ranking Stage
**File:** `05-re-ranking.md`

| Concept | Status | Last Updated |
|---------|--------|--------------|
| Stage attribution: which stage selects, which orders | in-progress (core 5.1, 5.2) | 2026-09-02 |
| Entropy: sum over categories, not items | corrected and held (core 5.3) | 2026-09-02 |
| Stopping one step before the number | improved on numbers, open on demonstrations | 2026-09-02 |
| Correct knowledge not surfacing under a different framing | **open - highest priority** (3 occurrences, 3 modules) | 2026-09-02 |
| Production debugging under time pressure | open (3 occurrences, never answered correctly) | 2026-09-02 |
| Cross-domain transfer | open (2 occurrences; against the repo's stated purpose) | 2026-09-02 |
| Reading a metric without its scale | in-progress (core 5.3) | 2026-09-02 |
| Module 5.2 re-asks R1-R4 | open by choice, not resolved | 2026-09-02 |
| Module 5.3 Q7 and Q9 | open by choice, not resolved | 2026-09-02 |
| Taught wrong, graded correct: monotonic in alpha (5.3 Q1) | core defect fixed; understanding untested | 2026-09-16 |

### Part 6: Evaluation & Production
**File:** `06-evaluation-production.md`

| Concept | Status | Last Updated |
|---------|--------|--------------|
| Inverse propensity weighting | open by user's choice | 2026-09-02 |
| Second half of a two-part question dropped | in-progress, 3 occurrences | 2026-09-02 |
| Cross-domain transfer | improving, 1 clean transfer vs 2 earlier failures | 2026-09-02 |
| Reasoning stops before the deciding number | in-progress, 3 occurrences | 2026-09-03 |
| Two mechanisms inside one metric get fused | in-progress | 2026-09-03 |
| A rule applied outside its conditions | in-progress | 2026-09-03 |
| Calibration reporting and correction (6.1.4 Steps 6-8) | open by user's choice; recalibration taught in review R01 #9, untested | 2026-09-16 |
| Offline significance addresses the wrong risk | in-progress, 1 occurrence | 2026-09-03 |
| Failure modes of two designs get swapped | in-progress, 1 occurrence | 2026-09-03 |
| Module 6.6 serving infrastructure | deferred by user's choice | 2026-09-03 |
| Propensity (teaching failure, approach diagnosed) | deferred by user's choice | 2026-09-03 |

### Part 7: Reflection & Integration
**File:** `07-reflection.md`

| Concept | Status | Last Updated |
|---------|--------|--------------|
| Module 7.1 checkpoint | skipped by user's choice | 2026-09-03 |

### Section 8: Special Topics
**File:** none yet

| Concept | Status | Last Updated |
|---------|--------|--------------|
| Section 8 (8.1 draft, 8.2 reviewed) | deferred by user's choice | 2026-09-03 |

---

## The Pattern Across These Gaps

Most entries above have the same shape: **concept understood, mechanism not yet articulable.** That is the dominant weakness signature in this project - see `trajectory.md` for the teaching implication.

Part 5 added two variants worth distinguishing, and neither responds to re-teaching.

**Setup right, demonstration skipped.** In "stopping one step before the number," the concept *and* the mechanism were intact - the formulas were written correctly - and only the evaluation was skipped. Naming the habit fixed it for numbers; it then reappeared for worked examples. The response is a prompt, not a lesson.

**Right knowledge, wrong doorway.** In "correct knowledge not surfacing under a different framing," the fact was stated correctly minutes earlier in the same checkpoint and was not retrieved when asked differently. Re-teaching is actively wasteful here, because the explanation has already landed. The fix is to put the two answers side by side.

Together these say something about the diagnosis step: **before re-teaching, establish that the gap is in understanding at all.** Twice in Section 5 it was not.

Consequence: "do you get it?" returns a yes that does not survive follow-up. The productive question is *"walk me through the mechanism"* or *"show me the arithmetic."*

---

**Summary:**
- Total rows tracked: 32
- In-progress: 16 (1 in Part 1, 2 in Part 3, 5 in Part 4, 2 in Part 5, 6 in Part 6)
- Improving: 1 (Part 6, cross-domain transfer)
- Corrected and holding: 1 (Part 5, entropy)
- Open: 4 (Part 5 method patterns)
- Open or deferred by the user's choice: 8 (Part 5: 2, Part 6: 4, Part 7: 1, Section 8: 1)
- Core defect fixed, understanding untested: 1 (Part 5)
- Resolved: 1 (Part 3)

**The single highest-priority item** is "correct knowledge not surfacing under a different framing" - three occurrences across three modules, escalating from a wrong answer to a non-attempt. It is not a knowledge gap, so re-teaching does not address it. It matters because real problems never arrive worded the way the explanation was.

*Last updated: 2026-09-16*
*Note: Part 2 has no entries, and qa/01 records wrong or unattempted Part 1 checkpoint answers (Q30, Q33, Q35, Q36) that were never logged here. An empty or short table is not evidence that a part is solid.*
