# Group 5 - Training, loss & generation

**[Contents](00-TOC.md)** - prev: [Group 4 - Architecture families](04-architecture-families.md) - next: [Drills](06-drills.md)

*7 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 5.1 `[Y]` What do the final linear + softmax do?

**Status:** **settled** - 2026-09-10, two rounds - **Pass**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. `lm_head` is `Linear(d_model, vocab_size)`. In: the last block's output `(B, T, C)` - the residual stream's
   final state. Out: `(B, T, vocab_size)`, raw scores over the vocabulary at every position.
2. Softmax turns each row of logits into a probability distribution over the vocabulary.
   **->** which frames next-token prediction as **classification** over `vocab_size` classes.
3. **Three softmaxes in this model**, and only two are visible:

```
1. attention     F.softmax(wei, dim=-1)         scores -> weights over POSITIONS
2. generation    F.softmax(logits, dim=-1)      logits -> distribution over VOCABULARY
3. training      hidden inside F.cross_entropy  never written in the code
```

4. **Is softmax applied during training? No** - `cross_entropy` takes raw logits and does it internally, fused
   with the log for numerical stability.
   **->** softmax is only ever called explicitly at generation.

   **Two facts worth holding here** (the question that owned them was cut 2026-09-10 - the derivation is not
   interview material, these two sentences are):
   **->** `cross_entropy` fuses log and softmax into `log_softmax`, which is numerically stable; doing them
   separately can overflow (`exp(89)` exceeds float32) or hit `log(0)`.
   **->** passing **probabilities** instead of logits softmaxes **twice** and silently gives a wrong loss. A
   correctness bug, not wasted compute.
5. The shape trap: `cross_entropy` will not take `(B, T, vocab)`. Flatten first.

```python
B, T, C = logits.shape
logits  = logits.view(B*T, C)
targets = targets.view(B*T)
loss = F.cross_entropy(logits, targets)
```

6. At generation only one row survives:

```python
logits = logits[:, -1, :]     # (B, T, vocab) -> (B, vocab)
```

   **->** `T` rows computed, 1 used. The same observation as the causal-mask entry, and the reason the KV cache
   exists.

### Feedback record

**Round 1 - Pass.** Shapes correct, the classification framing correct, and the training answer correct -
`cross_entropy` takes logits.

**Notable:** asked to name the three softmaxes, the answer gave two and said *"the 3rd -> I don't know"* - then
named it two lines later, in the next paragraph: *"cross entropy loss can take raw scores directly since it
internally does softmax."* The same retrieval pattern as elsewhere today, at lower stakes: the fact was
available under one framing (*"what does cross_entropy do"*) and not under another (*"list the softmaxes"*).

Two additions: the `view(B*T, C)` reshape, which is a classic bug source and shows the thing has been run
rather than read about; and `logits[:, -1, :]` at generation.

**Round 2 - Pass**, everything asked now correct.

**One weak spot, and weak in a specific way.** A weight-tying bonus was added claiming it *"saves 10-20% of
parameters, slightly improves quality."* The learner's own settled entry on weight tying has the measured
numbers - `24,960` and **0.23%** here, `38,597,376` and **31%** for GPT-2 small - and the mechanism, that
tying **doubles the gradient signal for rare tokens**. A remembered range replaced numbers already owned. That
is worse than omitting it, because the vaguer version is what surfaces under pressure.

*Core: [2.2](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md), [4.8.1](../core/section-4-self-attention/4.8-first-attention-model.md), [2.3.2](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md)*

## 5.2 `[Y]` What loss is used? Why cross-entropy with softmax?

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. **Cross-entropy.** For each position the target is the true next token, and the loss is
   `-log(probability of the correct token)`, with `p = softmax(logits)`. Averaged over all positions and the
   batch.
   **->** higher confidence in the right token means lower loss.
2. **Why cross-entropy and not MSE - the gradient.** With softmax, everything cancels:

```
dL/dz = softmax(z) - y = p - y          predicted minus actual
```

   **->** no softmax-derivative term survives, so nothing saturates at the output layer. The error signal **is**
   the prediction error, in probability space, with nothing in between.
3. With MSE the derivative does not cancel:

```
dL/dz = (softmax(z) - y) · softmax'(z)
                             ^ ~ 0 when the model is confident
```

   **->** confident predictions kill the gradient. Worst case: **confidently wrong, and no gradient to fix
   it.** Softmax and cross-entropy are the mathematically natural pairing, which is why every classifier uses
   them, not just language models.
4. **The principle underneath:** cross-entropy is negative log-likelihood, so minimizing it **is** maximum
   likelihood estimation.
   **->** not a convenient choice, the principled one.
5. **The `ln(V)` debugging check.** An untrained model is uniform over `V` classes, so the initial loss should
   be `ln(V)`:

```
V = 65       ln(65)     =  4.1744
V = 50,257   ln(50257)  = 10.8249
```

   **->** print the loss before training. Near `ln(V)` means the logits are correctly random. Wildly off means
   something is broken - usually a shape bug or a label misalignment - **before** a training run is wasted.

**Saying `dL/dz` out loud:** *"the gradient of the loss with respect to the logits - everything cancels and we
just get softmax of z minus y, predicted minus actual."*

### Feedback record

**Round 1 - Solid on the hard part.** The gradient derivation was correct and complete, including why MSE fails
- the surviving `softmax'(z)` term saturating when the model is confident. Most candidates cannot produce that.

Two additions. `p - y` was called *"clean"* without being interpreted: it is literally predicted minus actual,
which is the sentence that shows the result was read rather than memorized. And the **principle** - that
cross-entropy is negative log-likelihood, so this is maximum likelihood estimation.

**The `ln(V)` check was orphaned.** The question that owned it was cut 2026-09-10; it belongs here, and it is
the single most useful debugging check in the whole build.

**Round 2 - Solid.** Complete. One digit: `ln(50257) = 10.8249`, so **10.82**. `ln(65) = 4.1744` matches core's
reference table exactly.

*Core: [2.2](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md), [2.2.3](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md)*

## 5.3 `[Y] [!]` What are the standard training hyperparameters and tricks for a Transformer?

**Status:** **settled** - 2026-09-10, two rounds - **Pass** - **Tier B, recall not mechanism**

### The logic chain

The listiest question in the bank - there is no mechanism to derive, only values to hold and a few reasons
worth knowing. What it really tests is whether you have trained something.

1. **Optimizer: AdamW** - Adam with decoupled weight decay. Convention: `b1=0.9`, `b2=0.95`,
   `weight_decay=0.1`.
   **->** `b2=0.95` rather than the 0.999 default is the LLM-specific choice.
2. **Learning rate: warmup then decay.**
   **->** *warmup* - start at 0, rise to peak over the first few thousand steps, because early gradients are
   unreliable while the weights are random. **The sharper version: warmup was largely a post-norm necessity.
   Post-norm needs it to train at all; pre-norm largely removes the requirement**, so "do modern pre-norm
   models still need warmup?" answers *much less*.
   **->** *decay* - cosine is the common choice. Near the optimum, large steps overshoot.
3. **Dropout ~0.1 by convention**, in two kinds of place: attention weights after softmax, and each sublayer's
   output before the residual add. **Not at the LM head** - dropout applies to representations, not to output
   logits. Off at inference via `model.eval()`.
   **->** very large modern LLMs often skip dropout entirely; data diversity does the regularizing.
4. **Gradient clipping** - clip grad norm to ~1.0. Stops one bad batch blowing up the run.
5. **Mixed precision** - bf16/fp16 compute with fp32 master weights, roughly 2x throughput. As standard as
   clipping, and the one most often left out of an answer.
6. **Say what *you* ran**, not only the convention:

```
gpt.py     lr 3e-4    dropout 0.2    5000 iters    AdamW defaults (b2 = 0.999)
```

   **->** *"conventionally 0.1; mine used 0.2"* is stronger than either alone - it shows you know the
   difference between what you read and what you ran.

### Feedback record

**Round 1 - Pass.** Good coverage, with the warmup/decay split reasoned rather than listed.

Four gaps. **Warmup's explanation missed the learner's own settled fact** from the LayerNorm-placement entry -
*"post-norm needs warmup to train at all; pre-norm largely removes that requirement"* - which is the answer to
the obvious follow-up. **Fifth recorded instance today** of a settled fact not surfacing under different
wording.

Gradient clipping and mixed precision were both absent, which is noticeable on a question literally about
tricks. And *"dropout would distort the softmax distribution and corrupt the loss"* at the LM head was a
plausible-sounding rationale that cannot be backed - dropout adds noise by design everywhere else.

**Round 2 - Pass.** Warmup fixed, clipping added, the LM-head claim correctly reduced to *"dropout is applied
to representations, not output logits."*

**Mixed precision and this build's own numbers were raised and deliberately declined** by the learner
(2026-09-10: *"ignoring these two is fine"*). They stay in the chain above as reference, **not as open items** -
a future review should not treat them as unfinished. The call is consistent with Tier B: this question is
recall, and the two facts are worth having on paper rather than rehearsing.

*Core: [6.1](../core/section-6-scaling-up/6.1-final-hyperparameters.md), [5.6.2](../core/section-5-transformer-block/5.6-dropout.md), [5.5.4](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md). Everything beyond `gpt.py`'s own settings is `[!]`.*

## 5.4 `[Y] [EDIT]` What is the core difference between training and inference for a decoder? What are the output shapes, and why is inference slower?

> *EDIT: the learner's questions 29 and 31 merged.*

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. **The core difference is teacher forcing.**
   **->** at training the ground-truth target sequence exists, so it is shifted right by one and fed in whole.
   Every position's prediction and loss is computed in parallel, with the causal mask preventing peeking. One
   forward pass instead of `N` sequential ones.
   **->** at inference there is no ground truth, so the decoder runs strictly autoregressively: generate token
   1, feed it back, generate token 2, and so on. Each step depends on the last, so nothing parallelizes across
   positions.
2. **Shapes:**

```
training      one forward pass                  (B, N, vocab)   every row used for loss
inference     N sequential passes, each         (B, t, vocab)   only the last row used
              -> the next-token distribution    (B, vocab)
```

   **->** `t` rows computed, 1 used, every step. **That waste is the motivation for the KV cache.**
3. **This build has no cache.** `gpt.py` re-runs the full cropped context every step.
   **->** with KV caching the input reduces to one new token per step and the forward collapses to
   `(B, 1, vocab)`.
4. **"Slower" needs a unit.** In total, inference is not slower - training takes hours, generating 500 tokens
   takes seconds.

```
training      one forward pass produces   B x T = 64 x 256 = 16,384 predictions
generation    one forward pass produces   1
```

   **->** the right measure is **per prediction**. Per generated token you pay a full forward pass.
5. **The deeper reason: training is compute-bound, decoding is memory-bound.**
   **->** decoding pays a full weight load for every single token; training spreads one load over thousands of
   predictions. And since the feedforward holds about two thirds of the parameters, it dominates that
   per-token weight loading.
6. **Which is why batching works at inference.**
   **->** if you load every weight to produce one token, loading them once to produce 64 tokens for 64
   different requests costs almost the same. Serving systems batch aggressively for exactly this reason - and
   it is why throughput and latency pull against each other.

### Feedback record

**Round 1 - Pass** on the core difference, the parallelism argument and both shapes.

Two gaps. *"Inference is much slower"* was left without a unit, after the question asked directly what
"slower" measures - and in total it is **not** slower. And the cached path was described as though it were
what `gpt.py` does; the build has no KV cache, which is precisely why the waste is visible.

**Round 2 - Solid.** Both closed, and the closing paragraph ties together three things settled separately
earlier the same day: the `T`-rows-computed-1-used observation from the causal mask entry, the
memory-bandwidth argument from the RNN comparison, and the two-thirds parameter share from the feedforward
entry.

**One line added:** memory-bound is *why batching works* at inference, which is the bridge to the production
question at the end of this group.

*Core: [1.4.2](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md), [2.3.2](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md), [6.3.4](../core/section-6-scaling-up/6.3-parameter-accounting.md)*

## 5.5 `[Y] [EDIT]` What is teacher forcing? What is autoregressive training, and how is it done efficiently?

> *EDIT: framed as a vocabulary bridge - the mechanism is already known; only the name is new.*

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. **Autoregressive training** means predicting the next token given the previous ones.
2. **Teacher forcing** is the standard way to train such a model: instead of feeding the model's **own
   predictions** back as input, you feed the **ground-truth** sequence at every position.
   **->** defining it by its alternative is the clearest form.
3. Combined with the causal mask, that lets predictions and loss be computed at **all** positions in a single
   forward pass rather than `n` sequential ones.
   **->** full parallelism in training, and a stable signal - the model never trains on its own early mistakes.
4. **Say what the mask is doing there, because the dependency is the point.** The whole sequence can be fed at
   once **only because** the mask stops each position seeing its own answer.
   **->** without the mask the parallelism still works and the model learns to **copy the token to its right**.
   Removing the mask does not break speed; it breaks the thing being learned.
5. **The trade-off is exposure bias.** Training shows only true context; inference shows the model's own
   output. **A model never trained on its own mistakes has no experience recovering from them** - one early
   error puts it in a state it has never seen, and errors compound from there.
   **->** the classic fix is **scheduled sampling** - mix the model's own predictions into training with rising
   probability. Worth the name, but say honestly that large LLMs mostly do not use it; scale and post-training
   handle the mismatch in practice.

### Feedback record

**Round 1 - Solid.** All three parts, compactly. Defining teacher forcing by its alternative - *"instead of
feeding the model's own predictions back"* - is the clearest available form, and exposure bias was named
without prompting.

**One sharpening:** *"combined with a causal mask"* states the pairing without the dependency. Parallelism is
not a gift of teacher forcing alone - it is teacher forcing **plus** the mask, and the reason is the leak the
mask prevents, which the learner had already settled in the causal-mask entry.

**Round 2 - Solid, and better on a half that was not flagged.** The mask dependency came back correctly, with
*"position 5's target physically sits at position 6"* and *"removing the mask wouldn't break the speed - it
would break the thing being learned."* And exposure bias gained its mechanism: round 1 said errors compound;
round 2 says **why** - *"a model never trained on its own mistakes has no experience recovering from them; one
early error puts it in a state it's never seen."* Off-distribution, not merely accumulating.

*Core: [1.4.2](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md), [3.1.2](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md), [2.3.1](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md). Scheduled sampling is `[!]`.*

## 5.6 `[Y] [EDIT]` How does the KV cache work? Why cache K and V but not Q?

> *EDIT: MOVED IN SCOPE. Derivable from "256 computed, 1 used, 255 discarded".*

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. An inference-time optimization for autoregressive generation. Without it, every step recomputes `k` and `v`
   for **every previous token** - wasteful, because those tokens have not changed.
   **->** compute each token's `k`/`v` once, store them, and append the new token's at each step.
2. **Why K and V but not Q** - the real question:
   **->** `q_t` is used once. After `q_t @ K_cache^T` produces step `t`'s output, that `q` is **never used
   again**.
   **->** `k_t` and `v_t` get re-attended by **every future token's** `q`, so they must persist. Cache what
   gets read again; discard what does not.
3. **What it buys, stated precisely:**

```
uncached, step t    projections  3·t·d²      attention  t²·d
cached,   step t    projections  3·d²        attention  t·d
```

   **->** a factor of `t` on both terms. Per-step cost goes from quadratic-ish to **linear** - **never to
   constant.** The new token still attends over all `t` cached keys, and that is the mechanism itself, not an
   overhead you can cache away.
4. **The cost is memory.** `k` and `v` for every layer, every head, every token, every sequence in the batch.
   **->** easily tens of GB for a large model at long context. The cache trades memory for compute, and at
   long context memory is the binding constraint.

**Reserve, `[!]` - "how do you shrink the KV cache?"**

```
MQA   multi-query attention      all query heads share ONE k/v head
GQA   grouped-query attention    groups of query heads share a k/v head
```

Both divide the cache by the sharing factor. GQA is the common middle ground - a little quality for a much
smaller cache. Names and idea are enough.

### Feedback record

**Round 1 - Pass**, and the Q/K/V half was right first time and well put: *"once you've used `Q_new @
K_cache^T`, that Q is never used again; K and V get re-attended by every future token's Q, so they need to
persist."* That is the whole question, answered cleanly.

**One error, and a notable one:** *"drops per-step cost from linear to constant."* It does not. This
**directly contradicted the learner's own answer two hours earlier** in the RNN comparison - *"the Transformer
is `O(T)` per token even with the KV cache... the new token still has to attend over all `T` of them"* - which
was correct and had been praised at the time. **Sixth retrieval instance recorded today, and the first to come
back as a flat contradiction of their own words rather than an omission.**

**Round 2 - Solid.** Corrected to quadratic-ish -> linear, with the reason attached: attending over the whole
history is the mechanism, not cacheable overhead.

*Core: [2.3.2](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md), [4.3.5](../core/section-4-self-attention/4.3-affinities.md). MQA/GQA are `[!]`.*

## 5.7 `[Y] [EDIT]` What sampling strategies do you use in production?

> *EDIT: MOVED IN SCOPE. Temperature is one line in `generate`; top-k two; top-p three.*

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. Generation is token by token, so temperature and `top_p` apply at **every** step.
2. **Start from what breaks at each extreme** - otherwise the knobs look like arbitrary dials.
   **->** *greedy (`argmax`)*: deterministic but degenerates into repeats and loops. And it is **not the most
   likely sequence**, only the most likely next token:

```
greedy picks "The" (0.5) over "A" (0.4)
  but after "The" the best continuation is 0.2   ->  0.5 x 0.2 = 0.10
  and   after "A"   the best continuation is 0.9   ->  0.4 x 0.9 = 0.36
greedy locked in the worse sentence at step one and never looked back
```

   **->** *pure sampling*: the tail is tens of thousands of tokens - individually tiny, **collectively
   meaningful mass** - so nonsense eventually gets sampled.
3. **And one bad sample costs more than its probability suggests**, because of exposure bias: a 0.01% token
   hands the model a context it has never been trained on, and everything after inherits it.
   **->** so **top-k and top-p exist to cut the tail.** That is the motivation; the knobs are the
   implementation.
4. The knobs:
   **->** **temperature** scales logits before softmax, `softmax(logits / T)`. Larger flattens, smaller
   sharpens, `T -> inf` approaches uniform. `T = 0` is technically division by zero - implementations
   special-case it to `argmax`.
   **->** **top-k** keeps the `k` most likely tokens. Fixed regardless of context: at high confidence `k=50`
   includes junk, at low confidence it may exclude good options.
   **->** **top-p (nucleus)** keeps the smallest set whose cumulative probability exceeds `p`. **Adaptive where
   top-k is fixed** - few tokens when confident, more when uncertain. That is why it largely replaced top-k.
5. **Production defaults:**

```
factual / extraction / structured output   T = 0,        top_p = 1
creative / chat                            T = 0.7-1.0,  top_p = 0.9
reproducible evals                         T = 0 always
LLM-as-judge for ranking                   T = 0   consistency is critical
query expansion / feature generation        T = 0.7+  diversity is the point
```

**Reserve:** **repetition / frequency penalty** subtracts from the logits of already-generated tokens - same
degeneracy problem as top-p, opposite side: top-p stops you sampling junk, repetition penalty stops you
sampling the same thing again. **Beam search** is used in translation and summarization and essentially never
for open-ended chat, because optimizing sequence likelihood produces bland, safe text.

### Feedback record

**Round 1 - Pass.** All three knobs correct, with the right reason top-p replaced top-k - `k` is fixed while
`p` adapts to the model's confidence. The production defaults, including the ranking and LLM-as-judge cases,
read as someone who ships rather than someone who has read about it.

**One load-bearing piece missing:** *why truncate at all.* The knobs were given without the failures they fix,
which makes them look like arbitrary dials. And the exposure-bias link - settled **four questions earlier** -
did not surface. Seventh retrieval instance recorded today.

**Round 2 - Solid, and the standout is the learner's own.** The worked greedy example - `0.5 x 0.2 = 0.10`
against `0.4 x 0.9 = 0.36` - was invented, not supplied, and it converts *"greedy is not the most likely
sequence"* from an assertion into arithmetic an interviewer cannot argue with.

*Core: [2.3.3](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md). Temperature, top-k, top-p and the production defaults are `[!]`.*

