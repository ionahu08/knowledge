# Group 4 - Architecture families

**[Contents](00-TOC.md)** - prev: [Group 3 - The block](03-the-block.md) - next: [Group 5 - Training, loss & generation](05-training-loss-and-generation.md)

*7 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 4.1 `[Y] [EDIT]` What is the purpose of the causal mask? How is it implemented?

> *EDIT: absorbs the packing motivation - why `T+1` tokens give `T` examples, and why that forces the mask.*

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. Training data is **packed**: for every `t`, `x = seq[0:t+1]` and `y = seq[t+1]`. So `T+1` tokens hold `T`
   examples.
   **->** position 6 physically holds position 5's answer, in the same tensor.
2. Unmasked, the model reaches near-zero loss by **copying the token to its right**.
   **->** it learns a function that does not exist at generation time, where there is nothing to the right.
   **The leak is the mechanism; matching inference is the consequence.** Lead with the leak.
3. Implementation - after `Q @ K^T / sqrt(d_k)`, set every position with `j > i` to `-inf`, before softmax:

```python
wei = wei.masked_fill(self.tril[:T, :T] == 0, float('-inf'))
```

   **->** `exp(-inf) = 0`, so after softmax those entries are exactly zero and token `i` attends only to
   positions `0..i` - **inclusive of `i`**.
4. `tril` is a **registered buffer**, allocated once at the ceiling `(block_size, block_size)`. Actual `T`
   varies - at generation step 3 the context is 3 tokens and `wei` is `(1, 3, 3)`.
   **->** `[:T, :T]` cuts the top-left corner to match. Without it, `masked_fill` gets a `(256,256)` mask
   against a `(1,3,3)` tensor and raises. **Ceiling allocated, actual sliced.**
5. At inference the mask **still runs** - `generate` passes the cropped context, `wei` is `(1, T, T)`, and
   `masked_fill` executes.
   **->** but the sampled token comes from the **last row**, and `tril`'s last row is all ones: the newest
   position may attend to everything before it. So the mask executes without altering the row that matters,
   and the earlier masked rows are computed and thrown away.

**Forward link:** step 5's waste - 256 rows computed, 1 used - is exactly what the **KV cache** removes. The
mask question and the KV cache question are the same observation from opposite ends.

### Feedback record

**Round 1 - Partial**, and instructive about retrieval rather than knowledge. The purpose came out as
*"imitating inference"* - the weaker framing - even though the learner's own `1.2` entry says in their words
*"'Matches inference' is the consequence; the leak is the mechanism."* They even supplied the packing half
(`x = seq[0:t+1]`, `y = seq[t+1]`) and did not connect it to the leak it causes. **Fourth instance recorded
today.**

*"Why the slice is `[:T,:T]` I don't know"* - also already in their file, in `1.4`: *"`block_size` is the
ceiling; `T` is the actual."* Same fact, different clothes.

And the inference answer was circular - *"it does nothing because the purpose is to prevent peeking"* restates
the premise.

Also: the same sentence appeared three times in one answer.

**Round 2 - Solid.** All three closed, and the `[:T,:T]` reasoning is now derived rather than recalled -
*"ceiling allocated, actual sliced"* with the shape mismatch named.

**Worth recording as a positive:** *"positions `0..i`"*, inclusive of `i`. That boundary is one of this repo's
recorded regressions - taught, verified, then answered wrong one section later under attention wording rather
than slice wording. It is clean here.

*Core: [3.1.2](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md), [4.4](../core/section-4-self-attention/4.4-the-complete-head.md), [4.4.5](../core/section-4-self-attention/4.4-the-complete-head.md), [2.3.2](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md), [1.4.2](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md)*

## 4.2 `[Y]` How does cross-attention work?

**Status:** unanswered

## 4.3 `[+2]` Cross-attention shapes: with source length `S` and target length `T`, what is the score matrix, and is it square?

**Status:** unanswered

## 4.4 `[+1] [EDIT]` Is BERT an encoder? Is CLIP's text tower an encoder?

> *EDIT: reframed from a terminology essay into two concrete cases.*

**Status:** unanswered

## 4.5 `[Y]` How is decoder-only derived from the original Transformer?

**Status:** unanswered

## 4.6 `[Y] [!]` What advantages does the Transformer have over LSTM/RNN?

> *Zero coverage of RNN/LSTM anywhere in core or qa.*

**Status:** unanswered

## 4.7 `[Y] [!]` Where can a Transformer be parallelized?

> *Meaningless without the RNN contrast, which has no material.*

**Status:** unanswered

