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
| (none yet) | - | - |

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

### Part 4: Ranking Stage
**File:** `04-ranking-stage.md`

| Concept | Status | Last Updated |
|---------|--------|--------------|
| Layer-by-layer interaction building | in-progress (core 4.5 now unpacks it) | 2026-09-01 |
| Element-wise multiply & parameter growth | in-progress (thinnest of the three) | 2026-09-01 |
| Strategic sparsity vs dead neurons | in-progress (core 4.6 has the batch-level framing) | 2026-09-01 |

### Part 5: Re-Ranking Stage
**File:** `05-re-ranking.md`

| Concept | Status | Last Updated |
|---------|--------|--------------|
| (none yet) | - | - |

### Part 6: Evaluation & Production
**File:** `06-evaluation-production.md`

| Concept | Status | Last Updated |
|---------|--------|--------------|
| (none yet) | - | - |

### Part 7: Reflection & Integration
**File:** `07-reflection.md`

| Concept | Status | Last Updated |
|---------|--------|--------------|
| (none yet) | - | - |

---

## The Pattern Across These Gaps

Every entry above has the same shape: **concept understood, mechanism not yet articulable.** That is the dominant weakness signature in this project - see `trajectory.md` for the teaching implication.

Consequence: "do you get it?" returns a yes that does not survive follow-up. The productive question is *"walk me through the mechanism"* or *"show me the arithmetic."*

---

**Summary:**
- Total gaps tracked: 4
- In-progress: 3 (all in Part 4)
- Resolved: 1

*Last updated: 2026-09-01*
*Note: Parts 1-2 and 5-7 show no gaps because nothing has been checkpointed against them yet - not because they are solid.*
