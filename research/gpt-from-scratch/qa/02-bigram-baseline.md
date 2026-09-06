# Q&A — Section 2: The Bigram Baseline

Questions asked while learning modules **2.1-2.4**, with answers as settled.

**Append-only.** Never edit or delete an existing entry, even when a later answer supersedes it — old entries
are the rungs that make newer ones intelligible. If an answer turns out to be wrong, fix `core/` and add a
*new* entry recording the correction.

Question numbers are **global across all seven files** and are never reused. Entry format is defined once in
[`../CLAUDE.md`](../CLAUDE.md) § Step 4 — follow it there rather than copying a variant here.

Core for this section: [`../core/section-2-bigram-baseline/`](../core/section-2-bigram-baseline/)

---

> **Note on provenance.** Entries below originated as **checkpoint questions** unless marked
> *(learner question)*. Numbering is global across all seven files.

---

### Q10. In module 2.1 `C` is 65. In module 4.4 `C` is 384. What does `C` denote?
**Module:** 2.1 · **Asked:** 2026-09-06 · *(checkpoint)*

**Not vocabulary size.** `C` stands for **channels**: the size of the last dimension of whatever tensor was
just read. It is read off the tensor at runtime, not fixed.

```python
B, T, C = logits.shape     # bigram:   C is vocab_size = 65
B, T, C = x.shape          # in Head:  C is n_embd    = 384
```

Both lines are in the reference code and neither is wrong; each reads its own tensor.

They coincide in 2.1 **only because the baseline table is square.** `nn.Embedding(vocab_size, vocab_size)`
makes the output width equal the vocabulary size by construction:

| | embedding table | lookup output | `C` there |
|---|---|---|---|
| bigram baseline | `nn.Embedding(65, 65)` | `(B, T, 65)` | 65 |
| final model | `nn.Embedding(65, 384)` | `(B, T, 384)` | 384 |

In the final model 65 appears twice - at the input table, and at `lm_head` mapping 384 back down to 65 - and
**nowhere in between**. The residual stream is 384 wide for all six layers.

*Core: [2.1.2](../core/section-2-bigram-baseline/2.1-embedding-table-as-logits.md)*

---

### Q11. Row 2 of the toy table is `[1.2, -0.3, 0.1, 2.7]`. Is that a probability distribution?
**Module:** 2.1 · **Asked:** 2026-09-06 · *(checkpoint)*

No. It has a negative entry and sums to 3.7. These are **logits**: raw, unnormalized scores.

Turning them into probabilities takes a softmax, which exponentiates and normalizes. That appears explicitly
in [2.3](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md); `cross_entropy` does it
internally in [2.2](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md).

The distinction is load-bearing, not pedantic: **`cross_entropy` expects logits**, and handing it
already-softmaxed values is a silent bug.

The row is still readable without normalizing. Softmax is monotonic, so the **argmax is unchanged** - `2.7`
being largest means `d` is the most likely successor either way.

*Core: [2.1.3](../core/section-2-bigram-baseline/2.1-embedding-table-as-logits.md)*
