# Weakness — Section 1: From Text to Tensors

Concepts from modules **1.1-1.4** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-1-text-to-tensors/`](../core/section-1-text-to-tensors/)

---

## Observed weaknesses

*From the 1.2 checkpoint, 2026-09-05. Modules 1.3 and 1.4 are not yet taught.*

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

*Core: [1.2.2](../core/section-1-text-to-tensors/1.2-tokenization.md)*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- `B` vs `T` - both look like tensor rows; only one carries communication (1.4.5) · **untested**, 1.4 not taught
- Why one chunk of `T+1` characters is `T` examples and not one (1.4.2) · **untested**, 1.4 not taught
- Assuming the tokenizer is learned. It is a fixed lookup table built before training (1.2.1) ·
  **did not materialize.** Checkpoint Q1 got this right unprompted. Delete when Section 1 closes.

**Not predicted, and observed:** W1 above. The trap in 1.2 was not "is the tokenizer learned" but "is a long
sequence good for you." Worth carrying into how 1.3 and 1.4 are taught - both contain statements of the form
"X is affordable here," and each is a candidate for the same inversion.
