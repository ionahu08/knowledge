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

### Temperature: where the push goes, not how big the gradient is

**The confusion:** taught wrong, not misunderstood. Q27, and core 1.3 until 2026-12-08, taught that a nearly uniform softmax at T = 1 gives a "tiny gradient" and that a low T gives a "much larger gradient". The sharper softmax gives the smaller error: 0.462 on the positive at T = 0.07 against 0.653 at T = 1. The gradient at T = 0.07 is about 10 times larger only through the factor 1/T, and Adam mostly cancels that factor. What a low T changes under any optimizer is where the push goes: the closer negative gets 1.33 times the push of the farther one at T = 0.07, and 1.02 times at T = 1.

**What helped:** not yet tested with the user. Next session: re-teach from the two push ratios of the example, then check whether "gentle gradients at high T" still reads as the cause of slow training.

**Status:** in-progress, found 2026-12-08 while reviewing page 2 of the learning notes, not from a user question. Core 1.3 "Temperature Parameter", core 1.4 "Temperature Does NOT Balance Tasks" and notes 2.2.6, 2.2.7 and 2.3.7 now state it.

### A label improving is not the goal improving (review R02 #24)

**The confusion:** marked by the user on 2026-12-08 for later review, on the "What goes wrong" passage of notes topic 1.2.2. The point: the three labels (click, watch>30s, engagement) are proxies for the goals (retention, DAU, revenue). A model can raise a label and still lower a goal. In the A/B test of core 4.3, Treatment C raised engagement by 18.8% while DAU fell by 0.5%; read by engagement alone it is a large win, and the DAU guardrail sent it to investigation instead of shipping. The same gap appears in the feedback loop (clicks rise while the product gets worse, core 1.1) and in watch time as a delayed proxy for satisfaction (core 1.1). The specific difficulty has not been discussed yet.

**What helped:** not yet tested. Next session: start from Treatment C's row in the A/B table, ask which tier each number belongs to, then ask why "DAU rarely moves" is a reason to make DAU a guardrail and not a reason to ignore its drop (notes 1.2.2, Check yourself 3).

**Status:** in-progress, flagged by the user 2026-12-08. Core 1.1 "Signals and goals" and core 4.3 "Why DAU and retention are guardrails, not primary" cover it; notes topic 1.2.2 carries a WEAK callout.

---

**Entry format:**
```markdown
### <concept name>

**The confusion:** <what was hard or counterintuitive>

**What helped:** <explanation, analogy, code example, or approach that clicked>

**Status:** [in-progress | resolved]
```

---

*Last updated: 2026-12-08*
