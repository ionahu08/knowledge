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


---

### Q12. You build the same model on a corpus with a 200-character vocabulary. Before any training, what loss should it print?
**Module:** 2.2 · **Asked:** 2026-09-06 · *(checkpoint)*

```
loss = -ln(1/200) = +ln(200) = 5.30
```

**Mind the sign.** `ln(1/200)` equals `-ln(200)`, which is negative; the loss is the *negative* of that, so it
is `+ln(200)`. Writing the loss as `-ln(200)` gives -5.30, and **a negative loss is impossible**: `p` is a
probability, so `p <= 1`, so `ln p <= 0`, so `-ln p >= 0`. A negative loss is a broken loss, not a good one.

Sanity check against the anchor already known: 65 characters gives `ln(65) = 4.17`. A larger vocabulary is a
harder guess, so 200 must give a larger number. `ln(200) = 5.30`. Consistent.

*Core: [2.2.1](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md), [2.2.3](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md)*

---

### Q13. In one batch, row 0 is a window from Act 1 and row 3 is a window from Act 5. Does anything in row 0 change the logits computed for row 3?
**Module:** 2.2 · **Asked:** 2026-09-06 · *(checkpoint)*

**No.** Batch rows never interact, anywhere in this model, in any version of it.

The demonstration is an index argument. The bigram forward pass is:

```
logits[b, t, :]  =  token_embedding_table[ idx[b, t] ]
```

To produce anything at `b = 3` the code reads `idx[3, t]` and never `idx[0, t]`. No line puts one value of
`b` alongside another. That survives every later addition:

```
x     (B, T, C)
wei   (B, T, T)      one T-by-T matrix PER batch element
out   (B, T, C)
```

The `T x T` matrix is where positions talk, and there is **one per batch element**. `B` is a dimension the
computation is *replicated over*; `T` is one it *combines across*. **No operation contracts `B`.**

Why it must be so: `get_batch` draws offsets at random, so if rows influenced each other a passage's
prediction would depend on which unrelated windows were drawn beside it, and the same text would score
differently in different batches.

**The one place `B` and `T` are mixed is the loss**, where `view(B*T, C)` collapses them for scoring
([2.2.2](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md)). That is a flattening for
independent classification, not communication.

*Core: [1.4.5](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md), [2.2.2](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md)*

---

### Q14. The final model reaches 1.48, and `e^1.48` is 4.4. What does "4.4" mean?
**Module:** 2.2 · **Asked:** 2026-09-06 · *(checkpoint)*

The model is as uncertain about the next character as if it were picking uniformly among about four or five
candidates - **out of the 65 it could have picked from.**

The trailing clause is the whole content. **Perplexity is only meaningful against the number of options there
were.** 4.4 is excellent over 65 characters and catastrophic over 4. A perplexity from a model with a
different vocabulary is not comparable, which is the same trap as comparing token counts across tokenizers.

The right reading is always a pair - where it started and where it got to:

| Model | Options | Untrained | Trained |
|---|---|---|---|
| a 4-outcome weather model | 4 | 4 | - |
| this build | **65** | **65** | **4.4** |

So the build is a roughly fifteen-fold reduction in uncertainty, not a comparison against 4.

*Core: [2.2.4](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md)*


---

### Q15. At step 100 with `block_size = 8`, how many of the model's computed position-predictions get used, and how many get discarded?
**Module:** 2.3 · **Asked:** 2026-09-06 · *(checkpoint)*

**1 used, 7 discarded** - out of 8 computed, not 100.

The crop runs *before* the forward pass, so the number computed is bounded by `block_size` and does not grow
with the output:

```
computed  = T of idx_cond = min(len(idx), block_size)
used      = 1                                          always
discarded = computed - 1
```

The shape settles it, and the middle number is the count computed:

```
idx                      (1, 400)
idx_cond = idx[:, -256:] (1, 256)
logits   = self(idx_cond)(1, 256, 65)     <- 256 computed
logits[:, -1, :]         (1, 65)          <- 1 used
```

So at step 400 with `block_size = 256`: **256 computed, 1 used, 255 discarded.**

Two separate facts live here. The waste **per step is bounded** at `block_size - 1`, which is the second thing
the crop buys. And it is still 255 of every 256 at the final settings, on every token - which is what
key-value caching removes.

*Core: [2.3.2](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md)*

---

### Q16. Someone removes the crop line entirely and generates 500 tokens with the final Transformer. What happens, and at roughly which step?
**Module:** 2.3 · **Asked:** 2026-09-06 · *(checkpoint)*

It **raises an error**, at roughly step 256. It does not get slow.

```python
position_embedding_table = nn.Embedding(block_size, n_embd)
                         = nn.Embedding(256, 384)      # 256 rows, indices 0..255
```

A sequence of length 257 needs an embedding for position 256, and there is no row 256. The failure hits the
first forward pass where the sequence exceeds `block_size` - from a 1-token prompt, after 256 tokens have been
generated.

**Removing an optimization makes things slow; removing this makes them stop.** Quadratic attention cost is a
real thing, but it is not what happens here - execution never reaches the expensive part.

**Why it errors at all: the positions are *learned*.** `position_embedding_table` is an `nn.Embedding` whose
rows are parameters. That differs from the fixed sinusoidal *positional encoding* of the original paper,
which computes a value for any position and has no last row to fall off. Learned-absolute is this build's
choice; RoPE and the alternatives are out of scope by design.

*Core: [2.3.4](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md)*
