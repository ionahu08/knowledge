# Learning Gaps: Part 01 - Foundation & Theory

**Purpose:** Track concepts and skills that are hard to grasp or need repeated explanation.

---

## Tracked Gaps

### logQ correction: stream frequency, not in-batch count

**The confusion:** asked "the frequency is just in-batch frequency right?" about p_j in logQ correction. p_j is the item's frequency across the training stream. The count inside the current batch is the wrong quantity: any rare item present in a batch of size B reads at least 1/B, whatever its true rate, and most batches do not contain it at all.

**Level confusion again.** Per-batch versus whole-stream is the same "which level?" shape as per-example versus batch in `trajectory.md`.

**Related, in another knowledge base:** `../InfoNCE/weakness.md` records the logQ sign taught wrong earlier. That entry is about the sign; this one is about which frequency p_j is.

**What helped:** the rare-item case. An item with true rate 1 in 10,000 reads 1/100 whenever it appears in a batch of 100, so it would get a boost 100x too small.

**Status:** in-progress, 1 occurrence (review R01 #5, 2026-09-16). Core 1.3 "Popularity Bias from In-Batch Negatives: logQ Correction" now states it.

---

**Entry format:**
```markdown
### <concept name>

**The confusion:** <what was hard or counterintuitive>

**What helped:** <explanation, analogy, code example, or approach that clicked>

**Status:** [in-progress | resolved]
```

---

*Last updated: 2026-09-16*
