# Weakness — Section 1: From Text to Tensors

Concepts from modules **1.1-1.4** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-1-text-to-tensors/`](../core/section-1-text-to-tensors/)

---

## Observed weaknesses

*From the 1.2 checkpoint (2026-09-05), the 1.3 checkpoint (2026-09-06), and the 1.4 checkpoint (2026-09-06).
Module 1.4 is taught but **open** - drill D1 has not been written.*

### W1. A stated cost read as a benefit
**Module:** 1.2 · **Logged:** 2026-09-06 · **Status:** open

**The confusion:** Core says long sequences are "affordable here because the model is tiny." That was read as
a benefit: "with a smaller size codebook can increase the sequence length for a training text file. So it can
augment the data to some extent and increase the model's learning." Longer sequences were taken to mean more
training signal from the same file.

**What helped:** *Not yet verified.* The correction given was that the file holds a fixed amount of
information, and that character-level spreads it over more and easier predictions (1.1M character targets vs
338k subword targets) without adding any. The re-ask that would have tested this (R5) was skipped, so whether
the correction landed is unknown.

**Trigger:** Checkpoint Q6 / R4, the teach-back. Reason 1 was given correctly; reason 2 was inverted.

**Why this is the highest-signal entry in the session:** it is an inversion, not a blank. A missing fact
announces itself at the next question; a cost stored as a benefit does not, and it stays consistent with
everything around it.

*Core: [1.2.3](../core/section-1-text-to-tensors/1.2-tokenization.md), the "Long sequences are a cost" part, added in response to this.*

---

### W2. Token embedding table given as `1 x vocab_size`
**Module:** 1.2 · **Logged:** 2026-09-06 · **Status:** open

**The confusion:** Asked what happens to the token embedding table when `block_size` goes 256 -> 1024, the
answer was "its weight matrix has size of 1*vocabulary size so it will maintain the same since the vocabulary
size maintains the same." The **conclusion is correct** - `block_size` does not appear in that shape - but the
shape is wrong. It is `vocab_size x n_embd`, 65 x 384 = 24,960, a table of 65 rows each 384 wide.

**What helped:** *Not yet verified.* R7 would have tested it and was skipped.

**Trigger:** Checkpoint R2. The attention half of the same answer was fully correct (4x sequence -> 16x
attention matrix).

**The pattern worth watching:** a right answer reached from a wrong shape. This is the confirmed form of the
prior carried into `trajectory.md` - conclusions arrive before mechanism, so a correct conclusion is not
evidence the shape is there. Ask for the shape explicitly.

*Core: [1.2.3](../core/section-1-text-to-tensors/1.2-tokenization.md); the table itself is [2.1](../core/section-2-bigram-baseline/2.1-embedding-table-as-logits.md), not yet taught.*

---

### W3. One fact, retrievable under one phrasing only
**Module:** 1.2 · **Logged:** 2026-09-06 · **Status:** open

**The confusion:** Q2 asked where the information goes when 8 characters become 2 subword tokens, in terms of
the two axes. The answer given was about learning to spell, which is a different claim from 1.2.3. Three
questions later, Q5 asked why "1.1M vs 300B" is a misleading comparison, and the answer was fully correct,
including "a subword carries more information than a character... requiring concatenation of the multiple
characters." That **is** the answer to Q2.

**What helped:** Pointing at the learner's own Q5 answer rather than re-explaining. Per `CLAUDE.md` Step 3,
this was retrieval, not understanding, so re-teaching would have been the wrong move.

**Trigger:** Q2 wrong, Q5 correct, same underlying fact.

**Recurred twice more, 2026-09-09, in the interview question bank** - a different instrument from the
checkpoint that first logged this, which is what makes it a pattern rather than an incident.

| Question | The fact | Where it was already written, in the learner's own words |
|---|---|---|
| `block_size`, why a hard ceiling *(since dropped)* | learned position tables hard-stop, formulas degrade softly | derived three questions earlier, as *"row 256 does not exist - IndexError - HARD stop"* |
| a chunk of `T+1` tokens holds how many examples | the packing is what forces the mask, because the answer sits one step right | written two entries earlier, ending *"'Matches inference' is the consequence; the leak is the mechanism"* |

Both times the fact had been **settled in writing, by the learner, within the same group**, and did not surface
when it arrived in different clothing - once wearing `block_size` instead of positional encoding, once wearing
packing instead of masking.

**What helped:** the same move as the original entry - point at their own earlier answer rather than
re-explain. Re-teaching the mechanism would have been wrong both times; the mechanism was never missing.

**Why this one matters more than a content gap:** an interview asks in *its* words, not the learner's. A fact
that is only reachable under the phrasing that taught it is not yet interview-usable, and no checkpoint that
reuses teaching vocabulary can detect that. **The question bank is the first instrument in this repo that
tests transfer**, because its questions are worded from the interview's side rather than the material's.

*Core: [1.2.2](../core/section-1-text-to-tensors/1.2-tokenization.md)*

---

### W4. Loss direction inverted
**Module:** 1.3 · **Logged:** 2026-09-06 · **Status:** open

**The confusion:** Asked whether a memorizing model has higher or lower *training* loss than one that
generalized, the answer was "its training loss will be much higher because its prediction characters
perfectly match those in the original text. But it will have a very low test loss." Both directions are
backwards, and the sentence contradicts itself - perfect predictions cannot give high loss.

**What helped:** The `-ln(p)` table with five rows, from `p = 1.0` (loss 0) down to `p = 0.01` (loss 4.605),
anchored on the already-familiar 4.174 for `p = 1/65`. Then running a memorizer through it on both splits.
**Verified:** re-asks R1 and R2 were both correct, and R1 reproduced the mechanism (`loss = -log(p)`), not
just the direction.

**Trigger:** Checkpoint Q3. Notable because Q1, Q2 and Q6 of the same checkpoint were all correct - the
*concept* of overfitting was solid while the direction of the number was absent.

**Why it matters beyond this module:** "the loss went down" is the evidence for every architectural change in
Sections 4 through 6, and the loss ladder (2.5 -> ... -> 1.48) is unreadable without it.

*Core: [1.3.2](../core/section-1-text-to-tensors/1.3-train-val-split.md), "Which direction is good", added in response to this. Derived properly in [2.2](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md).*

---

### W5. A gap filled with an invented mechanism
**Module:** 1.2, 1.3 · **Logged:** 2026-09-06 · **Status:** open · **candidate for promotion to `trajectory.md`**

**The confusion:** Twice now, an unknown has been answered with a plausible mechanism that does not exist in
this build.

| Where | Invented | Reality |
|---|---|---|
| 1.2, teach-back | small codebook lengthens sequences, which "augments the data" | information is fixed; nothing is added ([[W1]]) |
| 1.3, Q5 | "we will make extra padding to make it fully equal to 250" | there is no padding anywhere, and `block_size` is 256 |

In both cases the surrounding reasoning was correct. The 1.3 answer identified the real problem - validation
shorter than one context window - and then invented a remedy for it.

**What helped:** Showing the actual code path rather than stating the correction. For the padding case, walking
`len(data) - block_size` to `-156` and pointing out the call cannot run made it concrete in a way "there is no
padding" would not have.

**Trigger:** 1.2 checkpoint Q6/R4; 1.3 checkpoint Q5.

**Two occurrences in two modules is a pattern, not a one-off.** It is also the highest-risk habit for this
material specifically, because `gpt.py` is 225 lines with no padding, no masking utilities, and no data
loader - a reader who fills gaps from general ML experience will import machinery that is not there.
Promote to `trajectory.md` if it appears once more.

*Core: [1.3.1](../core/section-1-text-to-tensors/1.3-train-val-split.md), [1.4.4](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md)*

---

### W6. Slice boundary: inclusive vs exclusive in the context rule
**Module:** 1.4 · **Logged:** 2026-09-06 · **Status:** open

**The confusion:** Asked to state the relation between `y[t]` and `x`, the answer was "y[t] is the target the
x[:t] (t exclusive) predicts." That is off by one - `x[:t]` excludes `t`, so it is the context for `y[t-1]`.
The preceding question showed the same wobble in a different form: "the training sample is tokens[:index] -->
index inclusive", where the slice notation and the verbal gloss contradict each other.

**What helped:** Substituting into the running example rather than restating the rule. At `t = 2`, `x[:2]` is
`[18,47]` = `F i`, whose successor is `r` = 56, not the 57 the wrong rule predicts. Then giving the second,
checkable form `y[t] = x[t+1]`. **Verified:** re-asks R1 and R2 both correct, and R2 produced `x[t+1]`
unprompted.

**Trigger:** Checkpoint Q1 and Q2, the same boundary twice.

**Why it matters:** this is the first listed trap on drill D1, and the reason the slice takes
`block_size + 1` characters rather than `block_size`. A model built on the wrong boundary trains on shifted
targets and still runs.

*Core: [1.4.2](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md), "The index rule", added in response to this.*

---

### W7. An answer quoted verbatim from the teaching text
**Module:** 1.4 · **Logged:** 2026-09-06 · **Status:** open · **about testing, not about content**

**The confusion:** Checkpoint Q6 asked why `get_batch` uses `torch.stack` rather than `torch.tensor`. The
answer returned the teaching text word for word, including its trailing sentence "This is a listed D1 trap,"
which is a note to the reader rather than part of an answer.

The answer was correct. It is simply not evidence, and the checkpoint exists to produce evidence.

**What helped:** Re-asking as a shape question - "4 tensors of length 8 go into `torch.stack`; what shape
comes out" - which cannot be answered by quoting. **Verified:** answered `[4, 8]`, correct.

**Trigger:** Checkpoint Q6.

**The generalisable form:** any checkpoint question whose answer appears as a sentence in the material just
delivered can be passed by copying. Prefer questions whose answers are a *value*, a *shape*, or a
*substitution into an example* - none of which appear ready-made in the text.

*Core: [1.4.4](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md)*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- `B` vs `T` - both look like tensor rows; only one carries communication (1.4.5) ·
  **did not materialize.** Checkpoint Q4 was correct, and it was the trap question - asked to name the
  mechanism by which two batch rows exchange information, the answer was that there is none.
- Why one chunk of `T+1` characters is `T` examples and not one (1.4.2) ·
  **did not materialize** as a count - Q1 gave 8 correctly. It materialized one level down instead, as the
  slice boundary inside the rule ([[W6]]). Worth noting for other predictions: the count was right and the
  indexing under it was not.
- Assuming the tokenizer is learned. It is a fixed lookup table built before training (1.2.1) ·
  **did not materialize.** Checkpoint Q1 got this right unprompted. Delete when Section 1 closes.

**Not predicted, and observed:** W1 above. The trap in 1.2 was not "is the tokenizer learned" but "is a long
sequence good for you." Worth carrying into how 1.3 and 1.4 are taught - both contain statements of the form
"X is affordable here," and each is a candidate for the same inversion.
