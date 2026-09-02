# Learning Gaps: Part 05 - Re-Ranking Stage

**Purpose:** Track concepts, distinctions, and skills that are hard to grasp or need repeated explanation.

---

## Tracked Gaps

### Stage attribution: which stage selects, which stage orders (Q86, checkpoint R1)

**The confusion:** which of ranking and re-ranking does the selecting, and which does the ordering. Surfaced twice, in two different costumes:

1. "we usually use MMR at ranking" - placing a set-level algorithm in the pointwise stage
2. Checkpoint R1: "Ranking model only takes care of the selection not ordering" - backwards on both halves

The second is the more interesting one. It appeared *after* the selection-vs-ordering distinction had been taught for Q10, which suggests the new distinction was absorbed and then attached to the wrong pair of things. Selection vs ordering is a split *inside* stage 3. It is not a contrast between stage 2 and stage 3.

**What helped:** the stage table with an explicit fourth column for what each stage looks at when deciding:

```
Retrieval    outputs a set        decides per item, per source
Ranking      outputs an ordering  decides per item, independently
Re-ranking   outputs both         decides per item IN LIGHT OF what it already picked
```

The last column is the whole difference. Re-ranking is the only stage whose decision about one item depends on the other items it has already chosen. Framing the question that way ("which stage's decision depends on its own previous decisions?") got a correct answer where "which stage selects?" did not.

**Also worth keeping:** the pairing "DCNv2 belongs to ranking, MMR belongs to re-ranking" as a memory hook.

**Status:** in-progress (core 5.1 now has the ordering-vs-selection split as its own section; core 5.2 states MMR's stage explicitly)

---

### Shannon entropy: the sum runs over categories, not items (checkpoint Q2)

**The confusion:** writing entropy for a slate of 3 type-A and 7 type-B items as

```
H = -0.3*log(0.3)*3 - 0.7*log(0.7)*7     = 2.8313   (wrong)
```

Each term was multiplied by its item count, which counts every item twice - once through `p`, once through the multiplier. The correct form has one term per category:

```
H = -(0.3*log(0.3) + 0.7*log(0.7))       = 0.6109   (correct)
```

The underlying concept was right the whole time: reordering does not change counts, so it cannot change H. Only the formula was wrong.

**What helped:** the ceiling as an instant error check. Entropy over K categories cannot exceed `log(K)`. With 2 categories the maximum is `log(2) = 0.6931`, so a result of 2.83 is four times the maximum possible value and is self-evidently a bug. This is faster than re-deriving the formula.

**Status:** corrected on the first re-ask and held (R1 restated it correctly as a sum over categories). Core 5.3 now defines entropy properly, including the ceiling check.

---

### Stopping one step before the number (Q2, Q7, R2)

**The confusion:** not a knowledge gap. Three separate questions asked for arithmetic and got a correct setup with no evaluation:

- Q2: asked to compute, reorder, compute again. Asserted the invariance instead.
- Q7: asked for counts producing an entropy gap. Gave the concept, no counts.
- R2: asked to compute entropy for 5/3/2. Wrote the expression correctly, did not evaluate it.

The formulas were right every time. The final step was skipped every time.

**Why it matters:** the number carries information the expression does not. "H = 1.03 against a ceiling of 1.10, so this slate is nearly as even as three categories allow" is a finding. "H equals minus the sum of p log p" is a restatement of the definition. Under interview conditions the second reads as uncertainty about whether the number will come out.

**What helped:** naming it directly as a habit rather than re-teaching the concept. Re-explaining entropy would have been the wrong move, since entropy was understood.

**Teaching implication:** when this user sets up a formula correctly, the next prompt is "now evaluate it," not "let me explain that again."

**Update 2026-09-02 (Module 5.2 checkpoint): better in its narrow form, still present in its general one.**

The habit was named explicitly before the 5.2 checkpoint rather than re-taught. It did not recur: Q2 asked for arithmetic and came back with `0.48 - 0.36 = 0.12`, then a correct recomputation for the added item and an explanation of why it was unchanged. Naming worked where re-teaching would not have, since nothing was misunderstood.

But the same shape appeared one level up. Q3 asked for a **case** where max and mean pick different candidates, and got the principle ("mean dilutes, redundancy is pairwise") with no case. Correct, and not what was asked.

So the entry generalizes: **the habit is stopping short of the demonstration.** Skipping the number is its narrow form; skipping the worked example is the same move on a bigger unit. Both leave a claim standing where evidence was requested.

**Status:** improved on numbers, open on demonstrations

---

### Correct knowledge does not surface under a different framing (5.1 Q1/Q4, 5.2 Q2/Q5b)

**The confusion:** not a confusion. The fact is known and gets stated correctly, then is not retrieved when the same fact is asked for in different words.

**Two occurrences, two modules:**

| Module | Answered correctly | Missed |
|--------|-------------------|--------|
| 5.1 | Q4: "ranking scores each item independently without referring to other items" | Q1: why more capacity does not fix diversity - restated the symptom instead |
| 5.2 | Q2: "the MMR value is only impacted by the max similarity, regardless of other items with smaller similarity" | Q5b: why candidates get harder to admit - answered about compute cost instead |

In both cases the correct statement and the missed question were **in the same checkpoint, minutes apart.**

In 5.2 the gap is a single inference: Q2 establishes that only the max matters, and "the max over a growing set cannot shrink" is the other half. The two were never joined.

**What helped:** showing the two answers side by side and naming that they are the same fact. Re-explaining the mechanism would have been wasted - it had already been explained, and correctly repeated back.

**Teaching implication - this is the useful part:**

> When an answer is wrong, check whether the same fact was answered correctly elsewhere in the same checkpoint **before** re-teaching. If it was, the fix is to connect the two answers, not to re-explain either one.

**Diagnostic for the user:** when a question feels unfamiliar, ask what has already been established in this session that bears on it. The material is usually present; retrieval under a new surface form is what fails.

**Status:** open (pattern named, not yet rehearsed)

---

### Open by choice: Module 5.2 re-asks R1-R4

Four re-ask questions were issued after the 5.2 checkpoint and **were not answered.** Skipped by the user's decision, on the judgment that 5.2 is unlikely to be a main interview focus.

**Status: open by choice, not resolved.** This is a priority call, not a demonstration of understanding. A future session should not read this as closed.

Specifically untested:
- articulating monotonicity without prompting (core 5.2 now has the trace)
- producing the max-vs-mean worked case (core 5.2 now has it)
- the degenerate-pool mechanism, that MMR silently becomes relevance ranking (core 5.2 now has it)
- naming the two MMR terms for RAG (core 5.2 now has it)

All four are written into core, so the material is available if this is revisited.

---

*Last updated: 2026-09-02*
