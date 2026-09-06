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


---

### Q5. Why is the validation set the last 10% as one continuous block, rather than 111,540 characters picked at random from across the file?
**Module:** 1.3 · **Asked:** 2026-09-06 · *(checkpoint)*

Because of the context window, not because of anything about shuffling.

Training draws windows of up to `block_size` consecutive characters. A randomly chosen held-out character
would sit inside windows the model trained on, surrounded on both sides by seen text, and would have been a
prediction target during training. That is the held-out item appearing in the training set. Validation loss
would come out far too optimistic.

A contiguous block at the end is the only cut where whole passages are genuinely unseen. The general rule:
the unit of held-out data has to be at least as large as the model's context window, or holding it out means
nothing.

**Terminology.** This is *contamination*, not *future leakage*. Future leakage is [3.1](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md)'s
problem - a position seeing tokens that come after it inside one sequence - and the two must stay separate.

*Core: [1.3.1](../core/section-1-text-to-tensors/1.3-train-val-split.md)*

---

### Q6. A model has memorized its training text perfectly. Compared to a model that genuinely generalized, is its training loss higher or lower?
**Module:** 1.3 · **Asked:** 2026-09-06 · *(checkpoint)*

**Lower.** Near zero, in fact - the lowest of any model. And its validation loss is high.

The direction follows from what the number is. Loss at one position is `-ln(p)`, where `p` is the probability
the model gave to the character that actually came next. **Loss is surprise, and lower is better.**

| `p` on the true character | `-ln(p)` | |
|---:|---:|---|
| 1.00 | 0.000 | certain and right |
| 0.90 | 0.105 | |
| 0.50 | 0.693 | |
| 1/65 | 4.174 | knows nothing |
| 0.01 | 4.605 | confidently wrong |

A memorizer recalls the stored next character on training text, so `p` is near 1.0 and loss is near 0. On
held-out text it has nothing stored, so `p` falls to about 1/65 or worse and loss is 4.17 or higher.

This is exactly why the training loss cannot be trusted alone: **the failure mode produces the best-looking
number.**

*Core: [1.3.2](../core/section-1-text-to-tensors/1.3-train-val-split.md)*

---

### Q7. Your corpus is 1,000 characters instead of 1.1M, and you keep the 90/10 ratio with `block_size` at 256. Name the specific problem with the resulting validation set.
**Module:** 1.3 · **Asked:** 2026-09-06 · *(checkpoint)*

The validation set is 100 characters, which is shorter than one context window.

`get_batch` draws starting offsets with `torch.randint(len(data) - block_size, (batch_size,))`:

```
100 - 256 = -156
```

Negative. There are no valid starting positions, so the call fails. You do not get a short batch and you do
not get a padded one - **this build has no padding anywhere.**

**What the bound actually is.** `torch.randint(high, size)` draws from `0` up to `high`, excluding `high`, so
`len(data) - block_size` is *how many valid starting offsets exist*, not a position. At `len(data) = 10` and
`block_size = 4` the valid starts are `i = 0..5`, six of them, because `y = data[i+1:i+5]` needs `i+5 <= 10`.
And `10 - 4 = 6`. The exclusive upper bound is exactly what keeps `y`'s last index in range.

Written as a slice instead, `data[len(data) - block_size:]` would return the same final window every time; the
value goes to `randint` because the window must be random.

*Core: [1.3.1](../core/section-1-text-to-tensors/1.3-train-val-split.md), [1.4.4](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md)*


---

### Q8. I have a question about random chunks: is there any overlap between chunks? For example, with two chunks of length 8, would it be characters 0-8 for the first chunk and 9-17 for the second?
**Module:** 1.4 · **Asked:** 2026-09-06 · *(learner question)*

No. There is no partition at all - the corpus is never divided up.

`ix = torch.randint(len(data) - block_size, (batch_size,))` draws `batch_size` **independent** uniform
integers. No dedup, no ordering, no exclusion of previously used ranges, no memory across batches. So windows
can overlap, and can even repeat within one batch:

```
ix = [847213, 5, 302, 9]
window 1:  data[5 : 13]
window 3:  data[9 : 17]      <- shares characters 9-12 with window 1
```

**Overlap is common, not an edge case.** At the final settings (`block_size` 256, `batch_size` 64, 1,003,598
valid offsets), two offsets overlap when they land within 256 of each other:

```
P(|i-j| < 256)  =  511 / 1,003,598  =  5.09e-4
pairs per batch =  C(64,2) = 2016
expected        =  2016 x 5.09e-4  =  1.03 overlapping pairs per batch
```

Simulation over 20,000 batches: 1.01 observed, plus an exact duplicate window about once in 588 batches. So
roughly one overlapping pair every batch, and the code does nothing about it.

Two reasons for sampling this way rather than partitioning:

- **There is no epoch.** Training runs `max_iters = 5000` steps, each a fresh batch, never tracking what it
  has seen. 5000 x 64 = 320,000 windows drawn from about a million starts, so the corpus is nowhere near
  exhausted. A partition needs an index list, a shuffle and a pass counter; this needs one line.
- **A partition would lock every character to one position in its window.** Tile at stride 8 and the character
  at corpus index 11 sits at position 3 forever. With random offsets it appears at every position, which
  matters because position is *learned*. The lecture does not measure whether this helps, and no claim is made
  that it does.

*Core: [1.4.1](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md)*

---

### Q9. In the tensors `x` and `y`, what is the relationship between `y[t]` and `x`? State it as a rule about indices.
**Module:** 1.4 · **Asked:** 2026-09-06 · *(checkpoint)*

Two forms, and the inclusive boundary in the first is the trap:

```
context for y[t]  =  x[0 .. t]  =  x[:t+1]      INCLUSIVE of t
y[t] = x[t+1]                                    for t = 0 .. T-2
```

`x[:t]` **excludes** `t`, so it is the context for `y[t-1]`. Checked on the running example
(`x = [18,47,56,57,58,1,15,47]`, `y = [47,56,57,58,1,15,47,58]`): at `t = 2`, `x[:2]` is `[18,47]` = `F i`,
whose successor is `r` = 56 = `y[1]`. The context for `y[2]` = 57 is `x[:3]` = `[18,47,56]`.

The second form is faster to verify: `x[1]` is 47 and `y[0]` is 47; `x[2]` is 56 and `y[1]` is 56. `y` is `x`
slid left by one.

**The exception is `y[T-1]`**, here 58, which is not in `x` at all. That is why the slice takes
`block_size + 1` characters - the last target lives one past the end of the input window. This is the first
listed trap on drill D1.

*Core: [1.4.2](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md)*
