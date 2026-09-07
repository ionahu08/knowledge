# Weakness — Section 3: Weighted Aggregation

Concepts from modules **3.1-3.4** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-3-weighted-aggregation/`](../core/section-3-weighted-aggregation/)

---

## Observed weaknesses

*From the 3.1 checkpoint, 2026-09-07. **3.1 carries no drill and every item was resolved**, so it is the
first module since 1.3 that can close. The status call is the user's.*

### W1. The unmasked model read as overfitting
**Module:** 3.1 · **Logged:** 2026-09-07 · **Status:** open · **VERIFIED on the third pass**

**The confusion:** Asked what breaks without the causal mask, the answer was "it just memorized the training
text without learning the general pattern", with validation loss "extremely high". Re-asked for both losses,
the answer became "both will be high."

Neither is right. The unmasked model learns `output = x[t+1]` - a **real, general function** that works on
unseen text. A validation batch is packed identically, so it copies there too. **Both losses land near zero
and the split stays silent.** The break is at generation, where position `t+1` does not exist.

**What helped:** Pointing at the learner's own contradicting answer in the same round. R3 said the split
"cannot tell if the model is unmasked" - which requires both losses to look *good*, since a high validation
loss is the only alarm the split has. Naming that contradiction settled it where two explanations had not.
**Verified:** R4 asked the same fact a third way ("you are handed only `estimate_loss` output for a memorizing
model and an unmasked model - which can you identify?") and was answered fully correctly, including that
catching the second requires generating text.

**Trigger:** Checkpoint Q3 and Q4, then re-ask R1.

**Why it matters:** this is the sharpest counterexample to the split being a general correctness check, and it
is the deepest content in 3.1. Core stated only "the model would learn nothing that survives generation" and
never said the validation loss stays low - so core could not have prevented the error.

*Core: [3.1.2](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md), "The unmasked model is not overfitting", added in response to this.*

---

### W2. Two core defects found by learner questions, not by checkpoint
**Module:** 3.1 · **Logged:** 2026-09-07 · **Status:** closed - both fixed in core

Recorded because of *how* they were found, not because either needed re-teaching.

| Defect | Found by |
|---|---|
| 3.1 used "lower-triangular" with no picture, two modules before 3.3 draws one - and the guess offered was "top-left", which is wrong | "what do you mean by lower triangle?" |
| 3.1.3 said "strictly lower-triangular **plus the diagonal**", which is self-contradicting: *strictly* lower-triangular already excludes the diagonal | the same question |
| 3.1.1 enumerated position 5's window as "1, 2, 3, 4 and itself", **omitting position 0** | found while fixing the above |

Three defects in one module, none of which a checkpoint would have surfaced, because a checkpoint tests the
learner rather than the text. **Learner questions are the only instrument in this loop that audits core's
prose.** See `trajectory.md`.

*Core: [3.1.1](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md), [3.1.3](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md)*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- **The big one:** reading v1/v2/v3 as three mechanisms rather than one operation written three ways (3.4.5) · **untested**, 3.4 not taught
- Why `-inf` and not `0` in the mask - `0` would leave the weight *uniform*, not absent (3.4.3) · **untested**, 3.4 not taught
- The two different zeros: a zero *score* means uniform weight; a zero *after softmax* means excluded (3.4.3) · **untested**, 3.4 not taught

**Not predicted, and observed:** [[W1]] - the unmasked model read as overfitting. Section 3's predictions all
concern 3.4's three-spellings problem; the actual 3.1 error was about *what kind of failure* an unmasked model
is, and specifically that the train/validation split does not detect it.
