# Group 2 - Attention

**[Contents](00-TOC.md)** - prev: [Group 1 - Input representation & position](01-input-and-position.md) - next: [Group 3 - The block](03-the-block.md)

*21 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 2.1 `[Y]` Explain the core attention mechanism

**Status:** **settled** - 2026-09-09, two rounds

### Say it like this

Attention lets each position gather information from other positions, and how much it takes from each one is
decided by the content itself rather than fixed in advance. That last part is what makes it attention rather
than an ordinary weighted average.

Specifically, the input `(B, N, d_model)` is projected by three learned matrices into Q, K and V, each
`(B, N, d_k)`. Intuitively, Q is what I am looking for, K is the label I carry so others can find me, and V is
the actual content I hand over once I have been found.

`Q @ K^T` gives a `(B, N, N)` matrix of raw scores, where row `i` is token `i`'s affinity against every
position's key. We scale it by `1/sqrt(d_k)` to keep the score variance at 1 so softmax does not saturate,
apply the causal mask by setting the future to `-inf`, then softmax each row. At that point the scores have
become weights: non-negative, and summing to 1 across the row.

Finally we multiply those weights by V, so each position's output is a weighted sum of the values it chose to
read. The output is `(B, N, d_k)` - a contextualized representation for the token at each position.

The thing worth stating explicitly is that this `(N, N)` weight matrix holds **zero parameters**. The
parameters live only in the three projections; the matrix itself is computed fresh on every forward pass and
thrown away. That is exactly the difference from a fixed weighted average, and it is why the mechanism is
called attention.

*(If it helps, close with: in practice this runs as `h` parallel heads with `d_k = d_model / h`, but the
mechanism per head is the above.)*

### Why it is ordered this way

```
what it DOES        one sentence, before any letters appear
the projections     Q, K, V and what each means
the scores          Q @ K^T -> scale -> mask -> softmax
the aggregation     weights @ V, and the output shape
the point           zero parameters. Data-dependent weights.
```

Most answers start at the formula and stop at the aggregation. The first line and the last line are what
separate an explanation from a recitation.

### Feedback record

**Round 1 - Sharpen.** The mechanism was correct end to end. Two parts were better than most: the Q/K/V
intuition was crisp, and the answer actually **landed** - *"the output is the contextualized representation for
the token at each position"* - which most answers never reach.

**One hard error.** The formula was written `softmax((Q @ K^T) / d_k) @ V`. It is `sqrt(d_k)`, and the
distinction is not cosmetic - dividing by `d_k` over-corrects:

```
Var(q . k) = d_k

divide by sqrt(d_k)    Var -> d_k / d_k    = 1        correct
divide by d_k          Var -> d_k / d_k^2  = 1/d_k    scores 8x too small at d_k = 64
```

Too-small scores make softmax nearly **uniform**, so attention can never sharpen - the mirror image of the
saturation the scaling exists to prevent. Noted because the answer's own first sentence said *scaled*
dot-product attention and then wrote the wrong scale.

**Three gaps.** The answer opened with the formula and said what attention accomplishes only in its last
sentence - inverted. It described *unmasked* attention, with no `-inf` step, in a decoder build. And it never
said what makes the operation different from any other weighted average: **`wei` holds zero parameters and is
recomputed every pass.** Section 3 builds this same operation three times with fixed weights; Section 4 changes
exactly one thing. Describing how the weights are computed without saying why computing them is the idea is
the most common way this answer fails.

**One terminology slip:** the post-softmax matrix was called the "attention score matrix." Scores are the raw
affinities before softmax; after softmax they are weights.

*Core: [4.1.1](../core/section-4-self-attention/4.1-why-uniform-fails.md), [4.2](../core/section-4-self-attention/4.2-query-key-value.md), [4.3.2](../core/section-4-self-attention/4.3-affinities.md), [4.3.3](../core/section-4-self-attention/4.3-affinities.md), [4.4](../core/section-4-self-attention/4.4-the-complete-head.md), [4.5.2](../core/section-4-self-attention/4.5-scaled-attention.md)*

## 2.2 `[Y] [EDIT]` Q/K/V dimension walk-through

> *EDIT: absorbs the full shape walk and the position-3/position-1 probe.*

**Status:** **settled** - 2026-09-09, three rounds

### Answer

**The lecture's toy**, `(B, T, C) = (4, 8, 32)` with `head_size = 16`:

```
x                        (4, 8, 32)
q, k, v                  (4, 8, 16)     three Linear(32, 16), applied per position
q @ k.transpose(-2,-1)   (4, 8,  8)     hs contracted away, T appears twice
scale, mask, softmax     (4, 8,  8)     shape unchanged by all three
wei @ v                  (4, 8, 16)     the head's output - Head STOPS here
```

**The real model**, `(64, 256, 384)` with 6 heads of 64:

```
x                        (64, 256, 384)
per head q, k, v         (64, 256,  64)     x6, independent weights, each reads all 384
per head wei             (64, 256, 256)
per head out             (64, 256,  64)
torch.cat(dim=-1)        (64, 256, 384)     6 x 64 = 384
proj                     (64, 256, 384)
```

Two things people get wrong here. **The projections narrow**: `C` and `head_size` are unrelated, and a head
reads all 384 dimensions to work in 64. And **`proj` is not part of `Head`** - it lives in
`MultiHeadAttention`. The lecture's first attention model has no projection at all, because it uses
`Head(n_embd)` where `head_size = 32 = n_embd` and the widths already line up.

**On implementation:** the four-axis form `(64, 6, 256, 64)` is the fused version (nanoGPT). `gpt.py` uses an
`nn.ModuleList` of six separate `Head` modules, so that tensor never exists - `torch.cat` glues six
`(64, 256, 64)` outputs instead. Same math, different layout, and worth naming which one you mean.

### Where information crosses between positions

`nn.Linear` maps the last dimension only, so all `B x T` positions compute their `q`, `k`, `v` **from their own
vector alone**. After that line, position 3 knows nothing about position 1.

Two lines change it, and they are not the same line:

```
wei = q @ k^T     positions are COMPARED      produces weights
out = wei @ v     positions are AGGREGATED    produces the representation
```

**The test that separates them - perturb `v[1]`:**

```
wei depends on q and k only    v[1] changes -> wei does NOT move
out = wei @ v                  v[1] changes -> out[3] DOES move
```

So at `q @ k^T` a scalar exists that depends on both positions, but position 3's vector is untouched. At
`wei @ v`, `out[3] = sum_j wei[3,j] * v[j]` **literally contains** `v[1]`.

That separation is why V is a distinct projection from K: **what decides *how much* is kept apart from what
gets *moved*.**

### Say it like this

On the lecture's toy, `(B, T, C) = (4, 8, 32)` with `head_size = 16`: `x` is `(4,8,32)`, the three projections
give q, k and v at `(4,8,16)`, `q @ k^T` gives `(4,8,8)`, scaling and masking and softmax all leave that shape
alone, and `wei @ v` returns `(4,8,16)` - which is where `Head` stops.

In the real model at `(64, 256, 384)` with 6 heads of 64: each head has q, k, v at `(64,256,64)`, scores at
`(64,256,256)`, output at `(64,256,64)`. Then `torch.cat` gives `(64,256,384)` because `6 x 64 = 384`, and
`proj` keeps it at `(64,256,384)`.

Two things to be careful about. The projections **narrow** - `C` and `head_size` are unrelated, and a head
reads all 384 dimensions to work in 64. And `proj` belongs to `MultiHeadAttention`, not to `Head`.

On where information crosses between positions: `nn.Linear` maps the last dimension only, so every position
computes its own q, k, v from its own vector alone, and after that line position 3 knows nothing about position
1. Then `q @ k^T` is where positions are **compared**, and `wei @ v` is where position 3's representation
actually comes to **contain** position 1. The test that separates them is to perturb `v[1]`: `wei` does not
move, `out[3]` does.

### Feedback record

**Round 1 - Partial.** The pipeline order was right and three of four shapes were not. `Q, K, V` were given as
`(B, T, C)` - the `C`-versus-`head_size` collision that core 4.2.3 calls *"the second level-confusion of the
material"* and that `CLAUDE.md` names in advance. The multi-head shape was given as `(B, h, d_k)`, three axes,
**with `T` dropped** - in a shape question that is the error, not a typo. `T` and `N` were used for the same
axis in one line. No concrete numbers, despite the question asking for a walk.

Recorded in fairness: `(B, T, C)` for `q`, `k`, `v` **is** a real intermediate in the fused implementation,
where `c_attn` produces them at full width and reshapes immediately. The claim that survives both
formulations: **the dot product never happens at width `C`.**

**Round 2 - Solid on the shapes.** All nine correct, including the four-axis form. Two notes rather than
errors: the toy walk added a projection that `Head` does not have, and the real-model walk described the fused
implementation rather than this build's `ModuleList`.

**Round 3 - Sharpen, on the probe.** *"Not yet"* was right. *"It won't know until the attention matrix is
computed"* names the line where positions are **compared**, not the line where position 3's representation
comes to **contain** position 1 - a distinction flagged in the question and worth the `v[1]` perturbation test
above.

*Core: [4.2](../core/section-4-self-attention/4.2-query-key-value.md), [4.2.3](../core/section-4-self-attention/4.2-query-key-value.md), [4.3.1](../core/section-4-self-attention/4.3-affinities.md), [4.4.1](../core/section-4-self-attention/4.4-the-complete-head.md), [4.8.3](../core/section-4-self-attention/4.8-first-attention-model.md), [5.1](../core/section-5-transformer-block/5.1-multi-head-attention.md)*

## 2.3 `[Y] [EDIT]` Must `d_k = d_v`?

> *EDIT: layered answer - `d_q = d_k` forced by the dot product; `d_v` free; `d_v = d/h` conventional.*

**Status:** **settled** - 2026-09-09, two rounds - **final wording supplied**

### Say it like this

Q and K must share the same width, and that one is forced by arithmetic:
`q @ k.transpose(-2,-1)` is `(B, T, d_q) @ (B, d_k, T)`, so the inner dimensions have to agree or the matmul
raises. There is no design freedom there.

V is different - `d_v` is free. `wei @ v` is `(B, T, T) @ (B, T, d_v)`, which runs for any `d_v` and returns
`(B, T, d_v)`. So `d_v` sets **the head's output width**, and notice what it does not touch: the attention
pattern. `wei` is computed entirely from Q and K, so changing `d_v` changes how wide the message is, never who
is talking to whom.

In practice we still set `d_v = d_k = d_model / n_head`, and that is a convention with a concrete reason.
`torch.cat` over the heads produces `n_head * d_v`, and `d_v = d_model / n_head` makes that land exactly on
`d_model` - `6 x 64 = 384` - so the block's output width matches its input and it composes with the residual
stream. It is **not** a requirement: `MultiHeadAttention`'s projection is
`nn.Linear(head_size * num_heads, n_embd)`, so any width still runs, you simply get a narrower bottleneck
widened back. And in `gpt.py` you could not decouple them even if you wanted to, because `Block.__init__`
computes `head_size = n_embd // n_head`.

### The three layers, compressed

```
d_q = d_k            FORCED         the dot product. Mismatch RAISES.
d_v                  FREE           sets the output width. Never affects wei.
d_v = d_model / h    CONVENTIONAL   makes torch.cat land on d_model
```

**One width decides who talks to whom; the other decides how wide the message is.** That sentence is the
answer; the rest is evidence for it.

### Feedback record

**Round 1 - Sharpen.** Both classifications correct, and the forcing operation was named - *"Q and K must
share the same shape for dot product purpose"* is the load-bearing half and it was there immediately.

Two gaps. **"Free" was stated without saying what `d_v` controls**, which is the entire content of calling it
free - it sets the head's output width, and it never touches the attention pattern. And *"conventionally it's
unnecessary to decouple them"* asserts the convention without its cause: `n_head * d_v` is what `torch.cat`
produces, and landing on `d_model` is what keeps the block composing with the residual stream.

Worth carrying: core is explicit that `n_head * head_size = n_embd` is **not enforced** - the projection
absorbs any width. A candidate who says "they must match or it breaks" is wrong, and one who says "they match
by convention, and here is what the convention buys" is not.

*Core: [4.2](../core/section-4-self-attention/4.2-query-key-value.md), [4.2.3](../core/section-4-self-attention/4.2-query-key-value.md), [4.3.1](../core/section-4-self-attention/4.3-affinities.md), [5.1](../core/section-5-transformer-block/5.1-multi-head-attention.md)*

## 2.4 `[+2]` What forces `head_size = d_model / n_head`? What if you kept `head_size = d_model` and ran 6 heads?

**Status:** **settled** - 2026-09-09, one round - **Pass**

### Answer

**Nothing forces it.** It is a convention, and what it buys is that the split is *exactly* free:

```
ONE head at head_size 384    3 x 384 x 384       = 442,368
SIX heads at head_size 64    6 x 3 x 384 x 64    = 442,368      identical
```

So you get six independent attention patterns - the model looking at the same context from six perspectives -
for the parameter cost of one wide head. One caveat: multi-head **adds `proj`**, which a single head at
`head_size = n_embd` does not have. That is `+147,840` on `442,368`, about a third more.

**Keeping `head_size = d_model` breaks nothing.** `proj` is `Linear(head_size * n_head, d_model)`, so it
absorbs any width. What happens is the layer gets `n_head` times bigger:

```
                    qkv          proj        MHA total
hs = 64           442,368     147,840        590,208      ( = 4d^2 + d )
hs = 384        2,654,208     885,120      3,539,328      ~6x
```

`W_O` is **already** `(384, 384)`; what grows is its *input* side, to `6 x 384 = 2304`. Compute scales the same
way - each `q . k` dot product runs over 384 terms instead of 64.

**One thing that does not change:** `wei` is `(B, T, T)` whatever `head_size` is. Six score matrices before,
six after, same size. You pay 6x to compute them and to carry `v`, but the attention matrices - the memory term
that dominates at long context - are untouched.

### Say it like this

Nothing forces it. `proj` is `Linear(head_size * n_head, d_model)`, so it absorbs any width - the convention is
a choice, not a constraint. What the choice buys is that the split is **exactly free**: one head at 384 costs
`3 x 384 x 384 = 442,368` parameters, and six heads at 64 cost `6 x 3 x 384 x 64 = 442,368`. Identical. So we
get six independent attention patterns - the model reading the same context from six perspectives - for the
parameter cost of one wide head. The one thing multi-head does add is `proj`, which a single head at
`head_size = n_embd` does not need: `+147,840`, about a third more for the layer.

If we kept `head_size = 384` and ran 6 heads, nothing breaks. `proj` simply receives `6 x 384 = 2304` instead
of 384. What happens is the layer gets `n_head` times bigger - qkv from 442,368 to 2,654,208, `proj` from
147,840 to 885,120, so the attention layer goes from 590,208 to 3,539,328, about 6x. Compute scales the same
way, since each `q . k` now runs over 384 terms instead of 64.

Worth adding: `wei` is `(B, T, T)` regardless of `head_size`, so the score matrices are unchanged - six before,
six after, same size. We pay 6x to compute them and to carry `v`, but the attention matrices themselves, which
are the memory term that dominates at long context, are untouched.

### Feedback record

**Round 1 - Pass.** Both judgement calls right: *nothing breaks* (the trap) and *the parameter count blows up*.
The opening frame - same context from different perspectives without more parameters - is core 5.1's exact
point.

Two shape corrections: the q/k/v weight is `(d_model, head_size)` = `384 x 64`, not `(d_model, n_head)`; and
`W_O` goes from `(384, 384)` to `(2304, 384)`, not from `(d_head, d_head)` to `(d_model, d_model)`. The
parameter formula given did not compute; the table above replaces it.

*Core: [4.2](../core/section-4-self-attention/4.2-query-key-value.md), [5.1](../core/section-5-transformer-block/5.1-multi-head-attention.md), [6.3](../core/section-6-scaling-up/6.3-parameter-accounting.md)*

## 2.5 `[Y]` Why do Q, K, V use different weight matrices? What if they used the same one?

**Status:** **settled** - 2026-09-09, one round - **Pass**

### Say it like this

Three separate projections let the **same token play three roles with three different representations**:

```
Q    what I am looking for
K    what label I carry, so others can find me
V    what content I hand over once I have been found
```

Sharing any pair collapses two roles into one.

**If Q and K share a matrix, the score matrix becomes symmetric.** With `W_Q = W_K = W`:

```
wei[i,j] = (x_i W) . (x_j W) = x_i (W W^T) x_j^T

W W^T is symmetric  ->  wei[i,j] = wei[j,i]  exactly
```

That is wrong about language. In *"eat apple"*, how *apple* depends on *eat* is not how *eat* depends on
*apple*. Attention is a **directed** relation and a shared matrix cannot express one.

**If K and V share a matrix**, the label used for matching becomes the content that gets moved. But *"I am a
noun looking for a verb"* and *"here is what I actually mean"* are different things, and the head loses the
ability to be found on one basis and deliver something else.

### If pushed: "but the mask hides the upper triangle anyway"

A fair follow-up, since only the lower triangle is ever used. Symmetry still costs you: `x (W W^T) x^T` is a
**Gram matrix**, so every score is a similarity in one fixed space and the diagonal `||x_i W||^2` is always
non-negative and typically large - each token has a built-in bias toward itself. You lose whole families of
attention patterns, whether or not you read both halves.

### Feedback record

**Round 1 - Pass.** All three key points present, and the symmetry argument - the one most candidates miss -
was correct with a good example. One typo: *"A's attention to B is equal B's attention to B"* should read
*to A*.

Added above: why symmetry still hurts under a causal mask, since that is the natural follow-up.

*Core: [4.2](../core/section-4-self-attention/4.2-query-key-value.md), [4.3.2](../core/section-4-self-attention/4.3-affinities.md)*

## 2.6 `[Y] [!] [CUT]` Why dot-product instead of additive attention?

> *No material in core or qa.*
>
> **CUT 2026-09-09, the learner's call.** `[!]`, 2014 material, and rarely asked standalone - it almost always
> arrives as the setup to `sqrt(d_k)`. Kept for reference; **not for review.** The two sentences worth having
> were moved to the `sqrt(d_k)` question below.

**Status:** **settled** - 2026-09-09 - **taught, not produced**

### For reference only

Additive attention (Bahdanau, 2014) scores with a small network instead of a dot product:

```
additive        score(q,k) = v_a^T . tanh(W_q q + W_k k)     learned W_q, W_k, v_a
dot-product     score(q,k) = q . k                           no parameters at all
```

It is *additive* because `q` and `k` are combined by addition inside the `tanh` rather than multiplied.

Dot-product won for two reasons. **It is one matmul** - all `T x T` scores are `Q @ K^T`, a single call into
optimized GPU kernels, whereas additive must form `tanh(W_q q_i + W_k k_j)` for every pair, a `(T, T, d)`
intermediate before reduction. That is `d` times the memory of the score matrix - 64x here. The paper's
wording: *"similar in theoretical complexity, [but] dot-product attention is much faster and more
space-efficient in practice."* And **its scoring function has no parameters** - the only learned weights are
the Q/K projections you already need.

*Core: none - this is `[!]`.*

## 2.7 `[Y] [EDIT]` Why divide by `sqrt(d_k)`?

> *EDIT: plus the follow-up - does it still matter after training?*
>
> **Carries the surviving beat from the cut additive-attention question:** additive attention beat *unscaled*
> dot-product at large `d_k`, because `tanh` bounds its output and never saturates the softmax. `1/sqrt(d_k)`
> is what closed that gap. Include it - it turns "we scale to control variance" into an argument for why the
> term exists at all.

**Status:** **settled** - 2026-09-09, one round - **Pass**, part 3 supplied

### Say it like this

The dot product adds up `d_k` separate products, and when you add independent things their variances add too.
So if `q` and `k` start with variance 1, one score has variance `d_k`, and the spread grows as `sqrt(d_k)`.

That matters because softmax reacts to the **size** of its inputs, not just their order - multiply every score
by 8 and the output gets far peakier. So without scaling, wide heads produce big scores, and big scores make
softmax put nearly all its weight on one position. Dividing by `sqrt(d_k)` brings the variance back to 1, so
that stops happening no matter how wide the head is.

The damage is worst right at the start of training. Attention locks onto one position picked by the random
starting weights rather than by the content, and the positions it ignored get almost no gradient, so the model
cannot learn its way out. Sharpness itself is fine - a trained head working out what *"it"* refers to should
put nearly all its weight on one word. Scaling blocks the sharpness that comes from the random seed and allows
the sharpness that comes from learning.

Does it still matter after training? The variance argument only holds at the start, since `q` and `k` stop
having variance 1 as soon as the weights move. But `sqrt(d_k)` is a fixed part of the forward pass, not a
warmup trick - it never switches off. The model learned its weights with that division in place, so if you
removed it afterwards every score would be 8 times bigger, every distribution would sharpen, and the model
would break.

You could argue the model does not need it, since it could just learn smaller `W_q` or `W_k` and get the same
effect. The problem is that the damage happens before it can learn that. So the scaling is really there to let
training get started, not to keep attention spread out forever.

*If the history comes up: additive attention beat unscaled dot-product at large `d_k`, because `tanh` squashes
its output into a fixed range and can never blow up. The `sqrt(d_k)` is what closed that gap. And if they ask
why `d_k` rather than `T` or `C`: count what is inside the sum. `q . k` adds up `d_k` terms, so that is the sum
being controlled. `T` changes how many of these sums you compute, not how long each one is. And `C` is gone
before `q` and `k` exist, because the projection narrows it.*

### Why `sqrt(d_k)` and not `T` or `C`

**Count the terms in the sum being controlled.**

```
q . k  =  sum over c = 1 .. d_k      <- d_k terms. THIS is the sum.
T      how many scores exist          a (T,T) grid of dot products, each with the SAME variance
C      the width before projection    384, upstream of q and k - already gone
```

### Feedback record

**Round 1 - Pass** on the variance argument and the saturation consequence, both correct and correctly
sequenced. *"One-hot attention too early"* is the sharp phrasing - the problem is not sharpness, it is
sharpness chosen by the random seed, which is exactly core 4.5.4's two-kinds-of-one-hot distinction.

**Part 3 supplied.** The answer trailed off at *"it doesn't matter for inference because..."*, and note the
question had drifted: the `[EDIT]` asks whether it still matters **after training**, not at inference. Those
have different answers, and the inference one is emphatic - the constant is part of the learned function and
removing it multiplies every score by 8.

*Core: [4.5.2](../core/section-4-self-attention/4.5-scaled-attention.md), [4.5.3](../core/section-4-self-attention/4.5-scaled-attention.md), [4.5.4](../core/section-4-self-attention/4.5-scaled-attention.md), [4.5.5](../core/section-4-self-attention/4.5-scaled-attention.md)*

## 2.8 `[Y]` What does softmax do in attention?

**Status:** unanswered

## 2.9 `[Y]` The three types of attention: self, masked, cross

**Status:** unanswered

## 2.10 `[Y]` Why multi-head, and how are the heads combined?

**Status:** unanswered

## 2.11 `[Y] [EDIT]` What is the parameter count of MHA in terms of `d_model`?

> *EDIT: pinned to `4d^2 + d = 590,208` so it cannot contradict the `W_O` question.*

**Status:** unanswered

## 2.12 `[Y]` What is the time complexity of attention? Does multi-head increase compute?

**Status:** unanswered

## 2.13 `[Y]` Why do we need `W_O`? What is its shape, and how does it differ from the FFN?

**Status:** unanswered

## 2.14 `[+1] [EDIT]` "We made the weights learnable, so now they are data-dependent." What is wrong with that?

> *EDIT: absorbs the parameter-count-of-`wei` question.*

**Status:** unanswered

## 2.15 `[+1] [CUT?]` How many parameters does the attention matrix itself hold?

> *Reviewer: the answer is one word. Fold into the previous question.*

**Status:** unanswered

## 2.16 `[+1] [CUT?]` Is the attention matrix symmetric? What does that say about the relation?

> *Reviewer: sub-part of the dimension walk, not a peer question.*

**Status:** unanswered

## 2.17 `[+1]` Why does the head aggregate `v` and not `x`? What breaks if it aggregates `x`?

**Status:** unanswered

## 2.18 `[+1]` Do heads slice the embedding into chunks, or project it?

**Status:** unanswered

## 2.19 `[+1] [EDIT]` Walk the shapes through one attention head, start to finish

> *EDIT: moved here from the old shapes/debugging group.*

**Status:** unanswered

## 2.20 `[+1] [CUT?]` After `q`, `k`, `v` are computed, does position 3 know anything about position 1?

> *Reviewer: this is a teaching probe, verbatim from `qa/04`. Not an interview question.*

**Status:** unanswered

## 2.21 `[+1] [EDIT]` Do batch elements ever exchange information? Name every place they could

> *EDIT: moved here from the old shapes/debugging group.*

**Status:** unanswered
