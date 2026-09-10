# Group 4 - Architecture families

**[Contents](00-TOC.md)** - prev: [Group 3 - The block](03-the-block.md) - next: [Group 5 - Training, loss & generation](05-training-loss-and-generation.md)

*5 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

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

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. Cross-attention is the bridge between encoder and decoder. **`q` from the decoder; `k` and `v` from the
   encoder output.**
   **->** the decoder asks *"what do I need from the source?"* and retrieves it. `k` is the searchable label
   for each source token, `v` is the content - the same roles as in self-attention, only the source moved.
2. `q` has target length `m`, `k`/`v` have source length `n`.
   **->** the score matrix is `[m, n]` and **not square**. That is the shape difference from self-attention.

```
q            (B, m, d_k)     from the decoder
k, v         (B, n, d_k)     from the encoder output
q @ k^T      (B, m, n)       rows = target positions, columns = source positions
out          (B, m, d_v)     one vector per TARGET position - the output length follows q, not k
```

   **->** the output has `m` rows, not `n`. **The query decides how many outputs there are; the keys decide how
   many things each output can read.** That is true of self-attention too, where `m = n` hides it.
3. A decoder block has **three** sublayers, not two:

```
1. masked self-attention     the target attending to itself
2. cross-attention           q from target, k/v from encoder
3. feedforward
```

   **->** cross-attention is the middle one, and that structure is the whole difference from the decoder-only
   block in this build.
4. Both attention sublayers sit in the same block and are masked **differently**:
   **->** decoder self-attention is **masked** - the target is generated left to right. Cross-attention is
   **unmasked** - the source is fully available, so every query should see every source position. Saying which
   is which is the answer; "the decoder is masked" alone is not.
5. Cross-attention has **its own** `W_q`, `W_k`, `W_v`, not shared with self-attention.
6. The encoder runs **once**. Its output feeds `k`/`v` for every decoder step and every decoder layer.
   **->** computed once, reused throughout. The same idea as the KV cache, arriving for a different reason.
7. Used in encoder-decoder models - the original Transformer, T5. Decoder-only models do not have it.
   **->** and say what replaced it: they **concatenate the source into the same sequence** and let ordinary
   self-attention read it.

### Feedback record

**Round 1 - Pass.** Roles, the non-square `[m, n]` shape, the no-mask reasoning and the separate parameters
were all correct first time. The `k`-as-label / `v`-as-content framing transferred cleanly from self-attention,
which is the point of having settled it there.

Three things added: **where** cross-attention sits (the three-sublayer decoder block, which the question asked
for and the answer skipped); the **self-versus-cross masking distinction inside one block**, since "no mask
needed" invites *"so the decoder isn't masked?"*; and the encoder-runs-once efficiency point.

**Round 2 - Solid.** Complete as written. One clause added at the end - *what replaced* cross-attention in
decoder-only models - which the learner already had from the three-types question.

*Core: [4.7.2](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md), [4.7.3](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md), [4.7.4](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md), [4.7.5](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md)*

## 4.3 `[+1] [EDIT]` Is BERT an encoder? Is CLIP's text tower an encoder?

> *EDIT: reframed from a terminology essay into two concrete cases.*

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. "Encoder" does **three** different jobs, and the question is unanswerable until they are separated:

```
architecture   no causal mask; every position sees every other
role           produces an embedding rather than generating text
component      the half of an encoder-decoder pair that reads the source
```

   **->** the third is what "the encoder" means in the original paper - not a claim about masking or about
   embeddings, just which half of the diagram.
2. **BERT** - encoder by architecture (bidirectional, no mask) **and** by role (produces embeddings).
   **->** clean, and boring for exactly that reason. It satisfies two senses at once, so it never forces the
   distinction.
3. **CLIP's text tower** - the case worth having:

```
by role           ENCODER    it produces an embedding for contrastive matching
by architecture   DECODER    its self-attention is causally masked
```

   **->** an embedding-producer built on masked attention. The two senses come apart.
4. So the senses are **independent**, which is the whole reason the question gets asked.
   **->** when someone says "encoder", the useful reply is *"which of the three do you mean?"*

### Feedback record

**Round 1 - Pass.** Two of the three senses were right, and CLIP's split was there in substance.

**One sense was not a third sense:** *"encoder-only model, e.g. BERT"* restates the architecture sense. The
missing one is **component** - the half of an encoder-decoder pair that reads the source - which is the sense
that makes "the encoder" in the original paper mean anything.

Also *"itself is a decoder structure"* was ambiguous about whether "itself" meant CLIP or the tower.

**Round 2 - Solid.** Complete, and the closing line - *"which of the three do you mean?"* - is the right thing
to actually say in a room.

*Core: [4.7.3](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md), [3.1.4](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md)*

## 4.4 `[Y]` How is decoder-only derived from the original Transformer?

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. The original Transformer was built for **translation** - conditional generation: given a French source,
   produce English.
   **->** GPT's task is **unconditional** generation. "Imitate this text file." There is no external source.
2. **Derive the deletions in causal order; do not list them.**
   **->** no source means no cross-attention keys and values, so cross-attention goes. The encoder's **only
   consumer** was cross-attention, so nothing reads its output any more and it goes too. **One deletion causes
   the other** - the encoder is not removed by a separate decision.
3. The decoder block goes from **3 sublayers to 2**: causal self-attention, then feedforward. The one removed
   is cross-attention, the middle one.
4. What else changes? **Nothing.** Masking, the feedforward, residuals, LayerNorm placement, position
   embeddings - all untouched. Pure subtraction, and what is left is the GPT shape.

**One precision, if pushed with *"so GPT-2 is just the original decoder minus cross-attention?"*:** at the block
level yes, but the actual lineage also moved **post-norm -> pre-norm** and **sinusoidal -> learned** position
embeddings. Those are not part of the subtraction. Clean story versus history.

### Feedback record

**Round 1 - Pass.** Both deletions correct, the sublayer count correct, and the reason for each stated.

**One sharpening:** the two deletions were listed as independent. They are not - the encoder's only consumer
was cross-attention, so removing cross-attention is what makes the encoder dead weight. Saying it in that order
shows you know what the encoder was **for**, rather than only that it is absent. *"Unconditional generation"* is
also the one-word version of *"no original text to compare."*

**Round 2 - Solid.** *"One deletion causes the other"* is the sentence to keep.

*Core: [4.7.4](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md), [4.7.5](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md)*

## 4.5 `[Y] [!] [EDIT]` What advantages does the Transformer have over LSTM/RNN, and where exactly can it be parallelized?

> *EDIT 2026-09-10: merged with the separate parallelization question, which was a sub-answer of this one -
> parallelism **is** the headline advantage over an RNN, so answering them apart meant saying it twice.*
>
> **`[!]` and unusually so: this repo has zero RNN/LSTM material**, and the reviewer-added question that was
> meant to supply it was cut. The mechanics below came from teaching in chat, not from `core/`.

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. The RNN recurrence is `h_t = f(h_{t-1}, x_t)` - position `t` needs position `t-1` to exist first.
   **->** everything below falls out of that one line.
2. **Advantage 1, speed:** RNN steps cannot overlap, so `T` sequential steps no matter how many GPUs.
   Attention computes all positions in one matmul.
   **->** training is dramatically faster on GPUs.
3. **Advantage 2, what the model can learn:** in an RNN, token 1 reaches token `n` through `O(n)` sequential
   transformations, each multiplying the gradient again, so the early signal vanishes. LSTM gating improves
   this; it does not solve it.
   **->** in a Transformer any two tokens attend **directly**. `O(1)` path length.
4. The trade-off is `O(n^2)` in sequence length - both compute (a dot product per pair) and memory (the `n x n`
   score matrix, materialized per head unless you use FlashAttention).
5. **Where it parallelizes** - name the "no", it is what the question is listening for:

```
across the batch        YES    sequences are fully independent
across positions T      YES    attention is one matmul; the FFN is the same MLP per token
across heads            YES    each head is independent, then concatenated
across layers           NO     block2 needs block1's output. Depth is the one sequential axis.
```

6. **Does it hold at inference? No - and the comparison flips.**
   **->** generation is autoregressive, so parallelism is a **training-only** advantage. And per token the RNN
   is now **cheaper**: it carries a fixed-size hidden state, `O(1)` per new token. The Transformer is `O(T)` per
   token **even with the KV cache** - the cache saves recomputing old `k`/`v`, but the new token still attends
   over all `T` of them: `T` dot products, softmax over `T`, weighted sum of `T` values.
7. That cost is not a flaw. **Attending to the whole history is the mechanism itself - it is the bill for
   `O(1)` path length.**
   **->** and the per-token gap is why recurrent-style architectures with a fixed-size state are being taken
   seriously again: `O(1)` generation like an RNN, parallel training like a Transformer.

### Feedback record

**Round 1 - Pass on the advantages**, correctly split into speed and learnability, with the `O(n^2)` trade-off
and an honest closing.

Part 2 gave three "yes" answers and skipped the **"no"** - layers - which is the discriminating half, and
omitted the batch axis. Part 3 was correct but stopped at *"autoregressive, token by token"*.

**Round 2 - Solid**, and the strongest answer of the session. Two lines worth keeping verbatim: *"attending to
the whole history is the mechanism itself, not an implementation flaw - it's the bill for `O(1)` path length"*,
which reframes a cost as a consequence rather than a complaint; and *"`O(1)` generation like an RNN, parallel
training like a Transformer"*, which states the actual research goal in one line.

**One clause to hedge:** *"the `n x n` score matrix materialized per head"* is true of the naive implementation
only - FlashAttention is precisely what avoids materializing it, a correction the learner had made themselves
earlier the same day.

*Core: none - this is `[!]`. The RNN mechanics were taught in chat, not drawn from `core/`. Related: [4.6.3](../core/section-4-self-attention/4.6-attention-as-communication.md) for path length, [4.3.5](../core/section-4-self-attention/4.3-affinities.md) for the quadratic cost.*

