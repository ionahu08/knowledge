# Q&A — Section 1: From Text to Tensors

Questions asked while learning modules **1.1-1.4**, with answers as settled.

**Append-only.** Never edit or delete an existing entry, even when a later answer supersedes it — old entries
are the rungs that make newer ones intelligible. If an answer turns out to be wrong, fix `core/` and add a
*new* entry recording the correction.

Question numbers are **global across all seven files** and are never reused. Entry format is defined once in
[`../CLAUDE.md`](../CLAUDE.md) § Step 4 — follow it there rather than copying a variant here.

Core for this section: [`../core/section-1-text-to-tensors/`](../core/section-1-text-to-tensors/)

---

> **Note on provenance.** The entries below originated as **checkpoint questions** (Step 3), not as questions
> the learner raised while reading. They are logged because each one settled material that `core/` did not
> previously contain. Questions asked by the learner during Step 2 are logged the same way, unmarked.

---

### Q1. `stoi` and `itos` are plain Python dictionaries. Name one concrete thing about them that makes them impossible to train by gradient descent, even if you wanted to.
**Module:** 1.2 · **Asked:** 2026-09-05 · *(checkpoint)*

Two things, and the second is the one that actually blocks it.

The shallow reason is that `stoi` is a Python dict. PyTorch's optimizer only updates tensors registered as
parameters on a module, so a dict is invisible to it and there is no gradient buffer to write into.

The real reason is that the output is a **discrete integer index**. Gradient descent works by nudging a value
slightly and observing how the loss responds. `encode('h')` is `46`, and there is no index `46.3` to move
toward. The output does not vary continuously, so no derivative exists and no gradient can flow backward
through it.

This is why tokenizers are fitted by a separate, non-gradient procedure. BPE repeatedly counts which adjacent
pairs occur most often in the corpus and merges them - a counting algorithm, not an optimizer.

*Core: [1.2.1](../core/section-1-text-to-tensors/1.2-tokenization.md)*

---

### Q2. Suppose you swapped this build's tokenizer for GPT-2's BPE and changed nothing else about the model. Name one thing that gets substantially cheaper and one thing that gets substantially more expensive. Be specific about which part of the model each affects.
**Module:** 1.2 · **Asked:** 2026-09-05 · *(checkpoint)*

**Cheaper: attention.** Tiny Shakespeare is 3.30 characters per GPT-2 token, so sequences covering the same
text get 3.30x shorter. Attention is quadratic in sequence length, so the work drops by `3.30^2 = 10.9`,
about 11x. Holding text fixed, `T` falls from 256 to about 78 and the attention matrix from
`256^2 = 65,536` entries to `78^2 = 6,084`.

**More expensive: the two layers with `vocab_size` in their shape** - the token embedding table at the input
and `lm_head` at the output.

| | vocab 65 | vocab 50,257 |
|---|---:|---:|
| token embedding `vocab_size x n_embd` | 24,960 | 19,298,688 |
| `lm_head` `n_embd x vocab_size + bias` | 25,025 | 19,348,945 |
| pair total | 49,985 | 38,647,633 |

The whole model is 10,788,929 parameters, so the swap alone takes it to roughly 49.4M, at which point most of
the model is vocabulary tables.

The trade is sequence length against vocabulary tables. It is the conservation law of 1.2.2 showing up as
parameters instead of as tokens.

*Core: [1.2.3](../core/section-1-text-to-tensors/1.2-tokenization.md)*

---

### Q3. In three sentences, explain to a junior engineer why this build uses character-level tokenization when no production system does.
**Module:** 1.2 · **Asked:** 2026-09-05 · *(checkpoint, teach-back)*

1. A 65-token codebook makes `encode` and `decode` four lines, so nothing about the Transformer is buried
   under tokenizer machinery.
2. The resulting long sequences are expensive, because attention cost grows with the square of sequence
   length.
3. This build can absorb that cost because the model is tiny; no production system can, which is why they all
   use subwords.

**The trap in this question is reason 2.** "Long sequences are affordable here" is a statement about what this
build can get away with, not a benefit it seeks. The inverted reading - that a small codebook lengthens
sequences, which augments the data, which helps the model learn - is wrong. The file holds a fixed amount of
information. Character-level gives about 1.1M prediction targets where GPT-2 BPE gives about 338k, but each
character prediction is an easier, lower-information question. The same total information is spread across
more and smaller predictions; nothing is added.

*Core: [1.2.3](../core/section-1-text-to-tensors/1.2-tokenization.md)*

---

### Q4. You train the model on tiny Shakespeare. Later, you want to run it on a new text file, and you build the tokenizer by sorting the characters of *that* file. What breaks, and why?
**Module:** 1.2 · **Asked:** 2026-09-05 · *(checkpoint)*

The integers are arbitrary labels. Nothing about the number 39 makes it mean `a`; it means `a` only because
`a` landed at position 39 when tiny Shakespeare's character set was sorted. The trained weights are tied to
that one labelling - row 39 of the token embedding table holds everything the model learned about `a`.

**Silent misalignment.** If the new file contains no `$` and no `3`, every character after them shifts down by
two, so `a` becomes 37. Feed the new encoding to the old weights and embedding row 39 now receives `c`. Every
row looks up the wrong character. Output is garbage, with no error and no crash.

**A loud failure.** If the new file contains a character tiny Shakespeare never had, `stoi['%']` raises
`KeyError`. A 65-row table has no row for it.

The consequence: the tokenizer is not part of the model, but it must **ship with** it. A `model.pt` holding
only weights is not a usable model, and reconstructing `stoi` from "the same sort of text" is not good enough.

*Core: [1.2.5](../core/section-1-text-to-tensors/1.2-tokenization.md)*
