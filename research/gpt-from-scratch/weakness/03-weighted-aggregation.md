# Weakness — Section 3: Weighted Aggregation

Concepts from modules **3.1-3.4** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-3-weighted-aggregation/`](../core/section-3-weighted-aggregation/)

---

## Observed weaknesses

*From the 3.1 to 3.4 checkpoints, 2026-09-07. **Section 3 is taught end to end.** **3.1 and 3.3 carry no drill.** 3.1 had every item
resolved; **3.3 was answered 8 of 8**, the first clean checkpoint in the repo - so both can close. **3.2 is
open** on an index-bound slip. Status calls are the user's.*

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

### W3. Displayed numbers reused instead of recomputed
**Module:** 3.2 · **Logged:** 2026-09-07 · **Status:** open

**The confusion:** Given a *modified* input `[[2,7],[6,4],[0,0]]` and asked for `xbow[1]` and `xbow[2]`, the
answer reproduced the original `xbow` table verbatim, including `[4.6667, 5.3333]` for row 2. The correct
value is `[8/3, 11/3] = [2.6667, 3.6667]`.

`xbow[1]` came out right **by luck** - it averages rows 0 and 1, neither of which changed. `xbow[2]` is where
the perturbation lands, and it was not computed.

**This is the numerical form of [[W10]] in Section 2** - answering from what is on the page rather than from
the mechanism. There it was prose quoted back; here it is a table of numbers reused. Same failure, and the
same fix: questions must require a value that does not already appear.

**What helped:** *Partly verified.* Re-asks R1 and R3 were correct. R2 - "zero the first row instead, which
rows change?" - was answered "rows 0 and 1", missing row 2, so the reach rule needed teaching in its own
right ([[W4]]).

**Trigger:** Checkpoint Q1 and Q2.

*Core: [3.2.2](../core/section-3-weighted-aggregation/3.2-v1-for-loop-average.md), which now works the perturbation cases explicitly.*

---

### W4. Index bounds, at both ends
**Module:** 3.2 · **Logged:** 2026-09-07 · **Status:** open · **third occurrence - PROMOTED to `trajectory.md`**

**The confusion:** Asked which output rows change when input row 5 is altered at `T = 8`, the answer was
"rows 5 -- 8". `T = 8` means rows `0` through `7`; there is no row 8.

Also in the same checkpoint: `x[b, :t+1]` at `t = 5` was answered "6 rows... so total rows = 6*b", which reads
as though the slice spans batch elements. Re-ask R3 gave `(6, 2)` correctly, so that half was wording.

**Three occurrences across three sections, each at a different boundary:**

| Section | Slip |
|---|---|
| 1.4 | `x[:t]` given as the context for `y[t]`; it is `x[:t+1]` |
| 2.2 | "equal and after position 5" cannot be seen - position 5 sees *itself* |
| 3.2 | "rows 5 -- 8" in a length-8 tensor |

The anchor: **the last index is always `T-1`, never `T`**, and the causal window is always inclusive of the
current position.

**What helped:** *Not verified for this occurrence.* Earlier occurrences were fixed by substituting into the
running example and showing the wrong rule predict a wrong value.

**Trigger:** Re-ask R4.

*Core: [3.2.2](../core/section-3-weighted-aggregation/3.2-v1-for-loop-average.md) now states the bound explicitly; [1.4.2](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md) holds the index rule.*

---

### W5. "Positional encoding" used for a learned position embedding
**Module:** 2.3, 3.2 · **Logged:** 2026-09-07 · **Status:** open · *low severity*

**The confusion:** The phrase "positional encoding layer" has now been used twice for this build's
`position_embedding_table`, which is an `nn.Embedding` whose rows are **learned** parameters. *Positional
encoding* conventionally names the fixed sinusoidal scheme of the original paper.

It matters in one specific place: the learned table has a **last row**, which is why exceeding `block_size`
raises rather than degrading ([2.3.4](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md)). A
sinusoidal encoding computes a value for any position and would not.

**Trigger:** 2.3 re-ask R2, and again in the 3.2 checkpoint Q6.

*Core: [2.3.4](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md)*

---

### W6. Core contradicted itself on the Section 3-to-4 seam
**Module:** 3.3, 3.4 · **Logged:** 2026-09-07 · **Status:** closed - both files fixed · **not a learner weakness**

**What happened:** The 3.3 checkpoint was answered **8 of 8**. Q7 asked which matrix Section 4 changes, and
the answer - "Section 4 will upgrade A while leaving B unchanged" - was **correct against what core said** and
wrong about the code.

| File | Claim |
|---|---|
| 3.3.6 | "The `@ x` never changes." |
| 3.4.4 | "Version 4 is version 3 with one substitution. Nothing else in the pipeline moves." |
| **4.4.2** | "**Two** substitutions into v3" |
| **4.4.3** | "The head aggregates `wei @ v`, **never** `wei @ x`" ... "output is `(B, T, head_size)`, **not** `(B, T, C)`" |

Three things change at the seam, not one: the scores become data-dependent, the operand becomes `v`, and the
width narrows from `C` to `head_size`.

**`CLAUDE.md` predicted this exact failure.** Its highest-risk list names the Section 3-to-4 seam second, on
the grounds that *"if it is stated loosely anywhere, everything downstream inherits the looseness."* It was
stated loosely in two places and the looseness was inherited within one checkpoint.

**How it was found:** by grading a **correct** answer against the reference code rather than against core.
Neither the citation script nor a checkpoint could have caught it - the script checks that questions have
homes, and a checkpoint tests the learner. This is a third distinct audit path, alongside learner questions
([[W2]]): **grade against the source, not against core.**

**Fixed:** 3.3.6 rewritten as a four-row table of what varies; 3.4.4 given the operand and width rows; both
carry dated correction notes. A scan confirmed no other file repeats the claim.

*Core: [3.3.6](../core/section-3-weighted-aggregation/3.3-v2-matrix-multiply.md), [3.4.4](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md)*

---

### W7. `wei` conflated with `tril`
**Module:** 3.4 · **Logged:** 2026-09-07 · **Status:** open · **NOT verified**

**The confusion:** Asked to write row 1 of `wei` after `masked_fill`, the answer was `[1, 1, -inf]`. It is
`[0, 0, -inf]`. The `1`s belong to `tril`, the 0/1 **stencil**; `wei` holds the **scores**, which start at zero.

**What makes this hard to catch:** softmax is **shift-invariant**, so the wrong matrix softmaxes to the right
answer. `[0,0,-inf]` and `[1,1,-inf]` both give `[1/2, 1/2, 0]`. The next question in the same checkpoint asked
for exactly that softmax and was answered correctly - **it could not have revealed the error.**

That is a question-design lesson as much as a learner one: a chained pair of questions only chains if the
second is sensitive to the first's error. See `trajectory.md`.

**What helped:** *Unknown, re-asks skipped.* The correction tabulated the two matrices by role and stated
shift-invariance as a property in its own right.

**Trigger:** Checkpoint Q1, invisible in Q2.

*Core: [3.4.1](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md) now distinguishes the two matrices; [3.4.2](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md) states shift-invariance.*

---

### W8. The two zeros - stage named instead of meaning
**Module:** 3.4 · **Logged:** 2026-09-07 · **Status:** open · **NOT verified** · **predicted trap, materialized**

**The confusion:** Asked what each kind of zero means, the answer was "the first zeros represent the raw
logits, while the 2nd zeros represent the probability." That is *where* each sits, not what it means.

They mean opposite things: a zero **score** is maximal **indifference** and becomes a *uniform* weight; a zero
**weight** is total **exclusion** and contributes nothing. Both written `0`, on opposite sides of one function.
It is also precisely why masking with `0` fails - a zero score is not absence.

**This was predicted before any teaching** (see below) and is the only one of Section 3's three predictions to
materialize.

**What helped:** *Unknown, re-ask skipped.*

**Trigger:** Checkpoint Q5.

*Core: [3.4.3](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md)*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- **The big one:** reading v1/v2/v3 as three mechanisms rather than one operation written three ways (3.4.5) ·
  **did not materialize.** Checkpoint Q6 named all three changes at the v3-to-v4 seam correctly, one module
  after core's own contradiction on that seam was fixed ([[W6]]). Nothing in any answer read the versions as
  separate mechanisms.
- Why `-inf` and not `0` in the mask - `0` would leave the weight *uniform*, not absent (3.4.3) ·
  **did not materialize.** Checkpoint Q4 gave `[1/3,1/3,1/3]` and named the position that should have been
  excluded.
- The two different zeros: a zero *score* means uniform weight; a zero *after softmax* means excluded (3.4.3) ·
  **MATERIALIZED** - see [[W8]]. The only one of the three that did.

**Section 3's predictions scored 1 of 3.** The two that missed were both about *the spine* - the equivalence of
the versions - which turned out to be solid. What actually broke were smaller mechanical things the
predictions did not name: reading a stage instead of a meaning ([[W8]]), conflating `wei` with `tril`
([[W7]]), and index bounds ([[W4]]).

**Not predicted, and observed:** [[W1]] - the unmasked model read as overfitting. Section 3's predictions all
concern 3.4's three-spellings problem; the actual 3.1 error was about *what kind of failure* an unmasked model
is, and specifically that the train/validation split does not detect it.
