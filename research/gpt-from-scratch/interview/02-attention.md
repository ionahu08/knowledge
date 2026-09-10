# Group 2 - Attention

**[Contents](00-TOC.md)** - prev: [Group 1 - Input representation & position](01-input-and-position.md) - next: [Group 3 - The block](03-the-block.md)

*21 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 2.1 `[Y]` Explain the core attention mechanism

**Status:** **settled** - 2026-09-09, two rounds

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. Each position needs information from other positions, and how much should depend on the content.
   **->** project `x` three ways: `q` what I want, `k` what I offer, `v` what I hand over.
2. `q_i . k_j` scores how well `i`'s want matches `j`'s offer.
   **->** a `(T,T)` matrix of scores.
3. Scale, mask the future, softmax each row.
   **->** scores become weights: non-negative, summing to 1.
4. `weights @ v`.
   **->** each position's output is a weighted sum of the values it chose to read.
5. That weight matrix holds **no parameters** and is rebuilt every forward pass.
   **->** which is the whole difference from a fixed weighted average.

**Test:** what would change if you made the `(T,T)` matrix a learned parameter instead?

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

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. Three `Linear(C, head_size)` applied to `x`.
   **->** `(B,T,C)` becomes `(B,T,hs)`. The projections **narrow**; `C` and `hs` are unrelated.
2. `q @ k^T` contracts `hs` away and leaves `T` twice.
   **->** `(B,T,T)`.
3. Scale, mask and softmax change no shape.
4. `wei @ v` contracts the first `T`.
   **->** `(B,T,hs)`. `Head` stops here - `proj` is not part of it.
5. `n_head` heads concatenate to `(B,T,n_head*hs)`, which is `(B,T,C)` when `hs = C/n_head`, then `proj`.

**Test:** perturb `v[1]`. What moves and what does not - and which line does that identify?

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

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. `q @ k^T` needs the inner dimensions to agree.
   **->** `d_q = d_k` is forced. Mismatch raises.
2. `wei @ v` contracts `T`, not `d_v`.
   **->** any `d_v` runs, and it sets the head's output width.
3. `wei` is built from `q` and `k` alone.
   **->** `d_v` never affects who attends to whom.
4. `cat` over heads gives `n_head * d_v`, and `proj` maps that to `d_model`.
   **->** `d_v = d_model/n_head` makes the `cat` land exactly on `d_model`. Convention, not requirement.

**Test:** of the three widths, which one raises if you change it, and which one silently changes the output?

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

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. qkv cost per head is `3 x d_model x head_size`, and there are `n_head` heads.
   **->** total is `3 x d_model x (n_head x head_size)`. Only the **product** matters.
2. So `n_head` heads of `d_model/n_head` cost what one head of `d_model` costs - 442,368 either way.
   **->** the split is exactly free. Six views for the price of one.
3. `proj` is `Linear(head_size * n_head, d_model)`.
   **->** any `head_size` runs. Nothing forces the convention.
4. `head_size = d_model` with 6 heads makes that product 6x bigger.
   **->** every term scales: 590,208 -> 3,539,328.
5. `wei` is `(B,T,T)` whatever `head_size` is.
   **->** six score matrices before, six after, same size.

**Test:** what does multi-head add that a single head of width `d_model` does not have?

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

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. A token has to say three different things: what I want, what I offer, what I carry.
   **->** three separate projections of the same `x`.
2. If `W_q = W_k = W`, then `wei[i,j] = x_i (W W^T) x_j^T`.
   **->** `W W^T` is symmetric, so `wei[i,j] = wei[j,i]` exactly.
3. Language is not symmetric - "eat apple".
   **->** a shared matrix cannot express a directed relation.
4. If `W_k = W_v`, the label used for matching becomes the content delivered.
   **->** the head can no longer be found on one basis and deliver something else.

**Test:** the mask hides the upper triangle anyway - so why does symmetry still cost you?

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

**Status:** **settled** - 2026-09-09, two rounds - **Pass, produced unaided on the re-answer**

### The logic chain

Each arrow is a *because*. If one of them is not obvious, that link is what to break down - do not memorize
past it.

1. A score is `q . k`, a sum over `d_k` products.
   **->** variances of independent terms add, so the variance is `d_k`. Wider head, bigger spread.
2. Softmax responds to the size of its inputs, not just their order.
   **->** big scores make it put nearly all the weight on one position.
3. At initialization, the biggest score is whichever one the random weights happened to favour.
   **->** attention locks onto a position chosen by the seed, not by the content.
4. The positions it ignored receive almost no gradient.
   **->** the model cannot learn to attend differently. It is stuck there.
5. So shrink the scores. Variance `d_k` means std `sqrt(d_k)`.
   **->** divide by `sqrt(d_k)` and the std is back to 1. That is why `sqrt`, and not `d_k`.

**Test yourself from the chain, not from memory:** `q` and `k` stop having variance 1 as soon as training moves
the weights. So why is the term still needed? *(The answer is in step 3 - the damage it prevents happens
before any learning has occurred. And separately: it is a fixed constant in the forward pass, so the trained
weights are adapted to it.)*

**Second test:** why `d_k` and not `T` or `C`? *(Step 1. Count what is inside the sum.)*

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

**Part 3 supplied on the first attempt.** The answer trailed off at *"it doesn't matter for inference
because..."*, and the question had drifted: the `[EDIT]` asks whether it still matters **after training**, not
at inference.

**Round 2 - Pass, and this time produced unaided.** The learner asked for the question to be reprinted and
answered it cold, right after the standing instruction against supplied answers was logged. Part 2 came out
derived rather than recalled: *"the parameters in the model are trained with scaling on, so without it the
`q @ k` values will be larger than in training."*

Two slips. *"The std is always 1 regardless of the **embedding size**"* - `d_k` is **head size**, not embedding
size, 64 rather than 384. That is the `C`-versus-`head_size` collision, appearing in the same session it was
named as a standing weakness; changing `C` alone changes nothing here, because the projection narrows before
any dot product exists. And *"the weight in the attention matrix"* - before softmax those are **scores**.

Left open as a probe rather than answered: the variance argument assumes `q` and `k` have variance 1, which
expires once training moves the weights. So round 2's part 2 rests on a *different* fact - that the constant is
a fixed part of the forward pass and the learned weights adapted to it.

**Round 3 - Pass on part 1, produced with the script refused.** The learner asked for a written-out answer and
was declined under the standing instruction; the four pieces were listed back as things they had already
produced, and they assembled them unaided. The two-purpose split - (a) avoid saturation and dead gradients at
init, (b) make the score variance independent of head width - is clean and interview-ready. **Refusing worked;
log it.**

**Part 2 regressed** from round 2's mechanism to the bare label *"keep training and inference consistent"*.
Round 2 had said *"the parameters are trained with scaling on, so without it the `q @ k` values will be larger
than in training."* Left **open** at the learner's direction. This is weakness 2 - conclusion without the
mechanism - happening to an answer already produced correctly, which makes it the cleanest instance recorded.

**Three slips are now habits, not one-offs:** *"weight"* for *"score"* before softmax (four times); *"embedding
size"* for *head size* when naming `d_k` (twice, hedged as "embedding size (or head size)" on the last
attempt); and *"parameters initialized with variance around 1"* (the assumption is on `q` and `k`, the outputs -
parameters initialize near `1/sqrt(fan_in)`, about 0.0009 at `n_embd = 384`). The last was corrected in
conversation and reverted three messages later.

*Core: [4.5.2](../core/section-4-self-attention/4.5-scaled-attention.md), [4.5.3](../core/section-4-self-attention/4.5-scaled-attention.md), [4.5.4](../core/section-4-self-attention/4.5-scaled-attention.md), [4.5.5](../core/section-4-self-attention/4.5-scaled-attention.md)*

## 2.8 `[Y]` What does softmax do in attention?

**Status:** **settled** - 2026-09-10, one round - **Pass**, one probe left open

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. Raw scores are unbounded reals, and some are negative.
   **->** you cannot aggregate with them. "Take `-0.11` of a position" means nothing, and nothing forces the
   total to be fixed.
2. Softmax exponentiates - making everything positive - then divides by the row sum.
   **->** each row is now non-negative and sums to 1: for token `i`'s query, how much to take from each
   position.
3. Because the row sums to 1, `wei @ v` is a **convex combination** of the `v` vectors.
   **->** the output cannot be larger than the largest `v`. Magnitudes stay stable through the layer.
4. `dim=-1` is the **second** `T` in `(B,T,T)` - the key axis.
   **->** row `i` is `(B,1,T)`, and against `V` `(B,T,C)` it gives `(B,1,C)`. Over `T` rows: `(B,T,C)`.
5. `exp(-inf) = 0`, so a masked position gets **exactly** zero weight and contributes nothing.
   **->** masking with `0` instead gives `exp(0) = 1`, a positive weight. Zero is a neutral *score*, not "no
   contribution" - which is the whole reason `-inf` is the right sentinel.

**Test, OPEN - not yet answered:** what does `dim=1` compute instead? Write out
`out[b,i,j] = exp(wei[b,i,j]) / (sum over ? of exp(wei[b,?,j]))`, then ask which rows are in that denominator
and where they sit relative to position `i`.

### Feedback record

**Round 1 - Pass.** All three parts substantively correct.

**Two things worth recording as progress.** The answer used *"raw attention scores"* for pre-softmax and
*"weight"* for post-softmax, correctly and in the same breath. That is the slip pushed on four times across
2.1, 2.2, 2.5 and 2.7, and it is now fixed. And the magnitude point in part 1 - that the output stays in a
consistent range because the weights sum to 1 - was unprompted, and most answers never reach it.

**Left open:** the `dim=1` half of part 2. Recorded rather than filled in, so it stays visible at review.

*Core: [3.4.2](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md), [4.3.4](../core/section-4-self-attention/4.3-affinities.md), [4.4](../core/section-4-self-attention/4.4-the-complete-head.md), [4.5.3](../core/section-4-self-attention/4.5-scaled-attention.md)*

## 2.9 `[Y]` The three types of attention: self, masked, cross

**Status:** **settled** - 2026-09-10, one round - **Pass**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. All three share one mechanism: project to `q`, `k`, `v`; score; softmax; aggregate.
   **->** so "three types" is the wrong shape. They differ on **two independent axes**, not on a list.
2. Axis 1 - where do `k` and `v` come from?
   **->** same tensor as `q` is **self**; a separate source is **cross**. `q` always comes from the positions
   doing the reading.
3. Axis 2 - is `masked_fill(tril == 0, -inf)` present?
   **->** present is a **decoder**, absent is an **encoder**. One line, and it is the entire difference.
4. The axes do not constrain each other.
   **->** four cells, not three:

```
                    unmasked                       masked
k,v from x     encoder self-attn (BERT)       decoder self-attn (this build)
k,v external   encoder-decoder cross-attn     rare, but well-defined
```

5. The paper needed cross-attention because it was a **translation** paper - source in one language, target in
   another.
   **->** the encoder reads the source unmasked; the decoder generates the target masked; cross-attention
   connects them, with `q` from the target and `k`,`v` from the encoder's output.
6. Modern LLMs are **decoder-only**, and cross-attention did not fade because external context stopped
   mattering.
   **->** it faded because the source can simply be **concatenated into the same sequence** and read by
   ordinary self-attention. Different placement, not different capability.

**Test:** name the single line of code that decides axis 1, and the single line that decides axis 2.

### Feedback record

**Round 1 - Pass**, and it did what the question was testing. *"They vary mainly on 2 things"* is the
correction the framing invites - it is not a list of three, it is two independent axes, exactly as core 4.7
frames it. Most candidates accept "three types" as given.

**One gap:** having named two axes, the answer listed only three items. Two binary axes make **four** cells,
and the missing one - masked cross-attention - is rare but well-defined. Saying "two axes" and then listing
three invites *"so what is the fourth?"*

**One error:** *"the most modern LLM is either encoder-only or decoder-only"*. They are **decoder-only**.
Encoder-only is the BERT family, which does not generate text at all - so it cannot sit under the answer's own
justification, *"since it's a text generator"*. The two halves of that sentence contradict each other.

**One sharpening:** the reason cross-attention faded is not *"no external context"*. Modern models handle
external context constantly. It faded because the source goes **into the same sequence** rather than into a
separate stack reached by cross-attention.

*Core: [4.7.1](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md), [4.7.2](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md), [4.7.3](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md), [4.7.4](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md), [4.7.5](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md)*

## 2.10 `[Y]` Why multi-head, and how are the heads combined?

**Status:** unanswered

## 2.11 `[Y] [EDIT] [CUT]` What is the parameter count of MHA in terms of `d_model`?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

> *EDIT: pinned to `4d^2 + d = 590,208` so it cannot contradict the `W_O` question.*

**Status:** unanswered

## 2.12 `[Y]` What is the time complexity of attention? Does multi-head increase compute?

**Status:** unanswered

## 2.13 `[Y]` Why do we need `W_O`? What is its shape, and how does it differ from the FFN?

**Status:** unanswered

## 2.14 `[+1] [EDIT] [CUT]` "We made the weights learnable, so now they are data-dependent." What is wrong with that?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

> *EDIT: absorbs the parameter-count-of-`wei` question.*
>
> **Also absorbs the cut question below it:** how many parameters the attention matrix holds. Say the number.

**Status:** unanswered

## 2.15 `[+1] [CUT]` How many parameters does the attention matrix itself hold?

> **CUT 2026-09-10, the learner's call.** Redundant - the answer is one word (zero), and it belongs inside the data-dependence question above. Kept for reference; **not for review.**

> *Reviewer: the answer is one word. Fold into the previous question.*

**Status:** unanswered

## 2.16 `[+1] [CUT]` Is the attention matrix symmetric? What does that say about the relation?

> **CUT 2026-09-10, the learner's call.** Redundant - already answered inside the separate-Q/K/V-matrices question, where `W_q = W_k` was shown to make `wei` exactly symmetric. Kept for reference; **not for review.**

> *Reviewer: sub-part of the dimension walk, not a peer question.*

**Status:** unanswered

## 2.17 `[+1] [CUT]` Why does the head aggregate `v` and not `x`? What breaks if it aggregates `x`?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

**Status:** unanswered

## 2.18 `[+1]` Do heads slice the embedding into chunks, or project it?

**Status:** unanswered

## 2.19 `[+1] [EDIT] [CUT]` Walk the shapes through one attention head, start to finish

> **CUT 2026-09-10, the learner's call.** Redundant - the Q/K/V dimension walk-through above absorbed it, by its own `[EDIT]` note. Settled there. Kept for reference; **not for review.**

> *EDIT: moved here from the old shapes/debugging group.*

**Status:** unanswered

## 2.20 `[+1] [CUT]` After `q`, `k`, `v` are computed, does position 3 know anything about position 1?

> **CUT 2026-09-10, the learner's call.** Redundant - the Q/K/V dimension walk-through above absorbed it, by its own `[EDIT]` note, and it is settled there with the `v[1]` perturbation test. Kept for reference; **not for review.**

> *Reviewer: this is a teaching probe, verbatim from `qa/04`. Not an interview question.*

**Status:** unanswered

## 2.21 `[+1] [EDIT] [CUT]` Do batch elements ever exchange information? Name every place they could

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

> *EDIT: moved here from the old shapes/debugging group.*

**Status:** unanswered
