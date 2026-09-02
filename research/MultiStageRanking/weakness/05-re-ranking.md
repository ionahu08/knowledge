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

**Status:** open (named, not yet rehearsed)

---

*Last updated: 2026-09-02*
