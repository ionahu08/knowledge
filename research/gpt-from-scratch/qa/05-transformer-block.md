# Q&A — Section 5: The Transformer Block

Questions asked while learning modules **5.1-5.6**, with answers as settled.

**Append-only.** Never edit or delete an existing entry, even when a later answer supersedes it — old entries
are the rungs that make newer ones intelligible. If an answer turns out to be wrong, fix `core/` and add a
*new* entry recording the correction.

Question numbers are **global across all seven files** and are never reused. Entry format is defined once in
[`../CLAUDE.md`](../CLAUDE.md) § Step 4 — follow it there rather than copying a variant here.

Core for this section: [`../core/section-5-transformer-block/`](../core/section-5-transformer-block/)

---

> **Note on provenance.** Entries marked *(learner question)* were raised while reading; the rest came from
> checkpoints. Numbering is global across all seven files.

---

### Q54. Compare the `q`/`k`/`v` parameters of one head of 384 against six heads of 64. And does multi-head add anything the single-head model lacked?
**Module:** 5.1 · **Asked:** 2026-09-08 · *(checkpoint)*

**Exactly equal** - not approximately:

```
demo    1 head of 32     3 x 32 x 32        =   3,072
        4 heads of 8     4 x 3 x 32 x 8     =   3,072      identical

final   1 head of 384    3 x 384 x 384      = 442,368
        6 heads of 64    6 x 3 x 384 x 64   = 442,368      identical
```

Splitting a width into `n` pieces and running `n` projections costs what one wide projection costs - the same
identity as [[Q37]], which is why the batched implementation can fuse them.

**Multi-head does add `proj`.** The 4.8 single head needed none, because `head_size = n_embd` already:

```
demo    +  32 x 32 + 32   =   1,056        total 3,072   ->   4,128     +34%
final   + 384 x 384 + 384 = 147,840        total 442,368 -> 590,208     +33%
```

**The attention capacity is a re-partition; the projection is new.** Core said the layer costs "essentially the
same", which is true of the first half and false of the second - corrected. Multi-head is not free, it is
cheap: about a third more, and it buys 2.4 -> 2.28, more than attention itself bought over the bigram.

*Core: [5.1.2](../core/section-5-transformer-block/5.1-multi-head-attention.md)*

---

### Q55. You replace `nn.ModuleList` with a plain Python list. What happens during training?
**Module:** 5.1 · **Asked:** 2026-09-08 · *(checkpoint)* · **learner's answer extended core**

The heads **never train** - and that is one of three consequences, not the whole of it. A plain list is
invisible to PyTorch:

| | in `.parameters()` | moves with `.to()` | in `state_dict` |
|---|---|---|---|
| `nn.Parameter` / registered submodule | **yes** | yes | yes |
| `register_buffer` - e.g. `tril` | **no** | yes | yes |
| plain attribute tensor | no | **no** | no |
| **plain Python list of Modules** | **no** | **no** | **no** |

So the optimizer never updates them, `.to(device)` leaves them behind, and they are absent from any checkpoint
you save.

**`nn.ModuleList` and `register_buffer` are the same registration family** - both say *this belongs to me* -
and they differ in exactly one column: whether the optimizer updates it. Rows 3 and 4 are the two failure
modes this build can actually hit: `tril` stranded on the CPU ([4.4.4](../core/section-4-self-attention/4.4-the-complete-head.md)),
and heads that silently never learn.

**Core said only "the heads will silently never train."** The three-consequence version and the link to
`register_buffer` both came from the learner and have been written in.

*Core: [5.1.1](../core/section-5-transformer-block/5.1-multi-head-attention.md)*


---

### Q56. Attention already contains a softmax, which is nonlinear. What nonlinearity does the feedforward add that attention does not have?
**Module:** 5.2 · **Asked:** 2026-09-08 · *(checkpoint)*

Attention *is* nonlinear. The question is **where** the nonlinearity sits:

```
softmax(q k^T / sqrt(d))    nonlinear    decides HOW MUCH of each position to take
        @ v                 linear       the weighted sum itself
        (nothing)                        nothing changes the numbers that were taken
```

**Softmax decides how much of each position to take. It never changes the numbers being taken.** `ReLU`
changes them. That is the whole difference.

One correction to a natural way of saying this: softmax is **not** blind to content. Its input is `q·k`, and
`q` and `k` are learned projections of `x`, so the scores are entirely content-derived. What softmax does not
do is transform what was gathered.

*Core: [5.2.1](../core/section-5-transformer-block/5.2-feedforward.md)*

---

### Q57. In one block, what share of the parameters does the feedforward hold?
**Module:** 5.2 · **Asked:** 2026-09-08 · *(checkpoint)*

**Two thirds.**

```
Linear(384, 1536)     591,360
Linear(1536, 384)     590,208
                    ---------
feedforward         1,181,568      66.6%

attention (5.1)       590,208      33.3%
2 LayerNorms            1,536
                    ---------
block total         1,773,312
```

As a formula, ignoring biases: `2 x (n_embd x 4 n_embd) = 8 n_embd^2 = 8 x 384^2 = 1,179,648`; biases bring it
to 1,181,568.

**`T` does not appear.** The feedforward's `Linear` layers see only the last dimension, which is `n_embd`:

| | | |
|---|---|---|
| `T` | sequence length | 256 - how many positions |
| `n_embd` | the width | 384 - how wide each position's vector is |

**Two thirds of this Transformer is feedforward, not attention** - the famous part of the architecture is the
smaller part of it.

*Core: [5.2.4](../core/section-5-transformer-block/5.2-feedforward.md)*


---

### Q58. If someone asks me why I still need the feedforward when softmax is already nonlinear - how do I answer?
**Module:** 5.2 · **Asked:** 2026-09-08 · *(learner question, articulation)*

**The 15-second answer:**

> Softmax is nonlinear in the **weights**, not in the **values**. It decides how much of each position to
> take; it never changes the numbers that get taken. The feedforward's `ReLU` is the only thing in the block
> that transforms the content.

**If pushed, the consequence:** given the weights, every position's output is a plain weighted sum of value
vectors. Stack ten attention layers with no MLP and the value path is still matrices multiplied together -
data-dependent coefficients, no new features. *The model can decide where to look; it cannot decide what to do
with what it found.*

**If pushed harder - the strongest form.** Softmax weights are non-negative and sum to 1, so `wei @ v` is a
**convex combination** of the value vectors, and the output is trapped inside their convex hull:

```
values      [3, 1]    [-2, 4]    [0.5, -1]
weights     0.598     0.133      0.269        sum exactly 1
output      [1.661, 0.863]                    inside the hull, necessarily
```

**Attention can only interpolate between vectors it already has. `ReLU` can leave the hull.**

**Numbers to have ready:** 2.28 -> 2.24 is what the feedforward bought; 1,181,568 of 1,773,312 is **66.6% of a
block**. The second is the better card - two thirds of a Transformer block is feedforward, not attention.

**The trap in the question:** it assumes *a* nonlinearity anywhere makes a layer expressive. **What matters is
which quantity the nonlinearity is applied to.** Softmax is applied to the scores, `ReLU` to the values. That
generalises - whenever a layer is claimed expressive because it contains a nonlinearity, ask what the
nonlinearity is a function of.

*Core: [5.2.1](../core/section-5-transformer-block/5.2-feedforward.md)*


---

### Q59. `T = 8`. At layer 1, position 7 reads which positions? At layer 2, which? What does depth buy?
**Module:** 5.3 · **Asked:** 2026-09-08 · *(checkpoint)*

**Both layers: positions 0 through 7** - the full causal window, both ends inclusive.

```
  layer 1:   0 1 2 3 4 5 6 7        <- all of them, already
  layer 2:   0 1 2 3 4 5 6 7        <- the same set
```

**Reach is complete after one layer**, which is [4.6.3](../core/section-4-self-attention/4.6-attention-as-communication.md)'s
contrast with convolution:

```
3x3 conv:    layer 1 radius 1,  layer 2 radius 2,  layer 3 radius 3 ...
attention:   layer 1 radius EVERYTHING
```

So depth buys **composition, not reach.** At layer 2, position 7 reads the same positions *as layer 1 left
them* - each already a mixture of its own past, already through a `ReLU`.

> Depth does not let a position see further. It lets a position see things that have already been processed.

**Core said depth lets information "move more than one hop"** - the convolution intuition, wrong under a dense
causal mask. Corrected.

*Core: [5.3.2](../core/section-5-transformer-block/5.3-the-block-and-depth.md)*

---

### Q60. A 3-block network with residuals and one without: which can represent more functions, and why does the other perform worse? Can you give the mathematical explanation?
**Module:** 5.3 · **Asked:** 2026-09-08 · *(checkpoint + learner question)*

**Neither. They express essentially the same functions.** A plain block computes `f(x)`; a residual block
computes `x + f(x)`. The MLP inside a block is a universal approximator, so a plain block can approximate
`x + f(x)`. There is no function the residual version reaches that the plain one cannot.

**The whole difference is trainability, not capability.** Residuals cannot be explained by saying they make
the model more powerful.

**The arithmetic.** Plain stack, `x_{l+1} = f_l(x_l)`, chain rule gives a **product** of Jacobians:

```
dL/dx_0  =  dL/dx_N . J_N . J_{N-1} ... J_1        J_l = df_l/dx_l
```

Products of many numbers go to 0 or infinity; they almost never stay near 1. At norm 0.8 per layer:

| depth | scale |
|---|---|
| 3 | 0.512 |
| 6 | 0.262 |
| 12 | 0.069 |
| 24 | 0.005 |

At norm 1.2 instead, `1.2^24 = 79.5` - exploding rather than vanishing.

**Residual stack**, `x_{l+1} = x_l + f_l(x_l)`, so `dx_{l+1}/dx_l = I + J_l`. Expand:

```
(I + J_N)(I + J_{N-1})...(I + J_1)  =  I  +  sum of single J's  +  sum of pairs  +  ...
                                       ^
                                       scale exactly 1, at any depth
```

**There is always a route from the loss to layer 1 through no Jacobian at all.** The gradient can decay along
the `J` terms and still arrive intact along the identity term. That is 5.4's "gradient superhighway".

Caveats: norms are not literally multiplicative - this is the standard sketch, not a bound - and LayerNorm
does separate work on the same problem.

*Core: [5.3.4](../core/section-5-transformer-block/5.3-the-block-and-depth.md), [5.4.3](../core/section-5-transformer-block/5.4-residual-connections.md)*


---

### Q61. `2.24 -> 2.08` is the largest architectural step. Name the three changes that share the credit.
**Module:** 5.4 · **Asked:** 2026-09-08 · *(checkpoint)*

1. **Residual connections**
2. **The two projections** - `proj` in `MultiHeadAttention`, and the last `Linear` in `FeedFoward`
3. **The 4x feedforward widening**

**LayerNorm is not among them.** It is the next rung, `2.08 -> 2.06`, worth 0.02.

The question is narrower than "what has been added to the model so far". **A ladder of single numbers makes
every rung look like one change**, and rung 5 is the one where it is not. The full ladder with deltas is
[6.2.1](../core/section-6-scaling-up/6.2-the-result.md), whose row 5 reads "blocks, residuals, 4x
feedforward" - three items.

What *is* attributable to residuals alone is stronger than a delta: without them this configuration **did not
train at all**.

**Core got this wrong too**, in 5.3.4, which read "residuals alone move 2.24 -> 2.08". Written 2026-09-08 and
corrected the same day - see `weakness/` W4.

*Core: [5.4.4](../core/section-5-transformer-block/5.4-residual-connections.md)*

---

### Q62. `proj` in 5.1 and the last `nn.Linear` in 5.2 have the same role. What do they project into?
**Module:** 5.4 · **Asked:** 2026-09-08 · *(checkpoint)*

**The residual stream** - not the vocabulary. The widths settle it:

| | | outputs | into |
|---|---|---|---|
| inside every block | `proj` | `Linear(384, 384)` | the residual stream |
| inside every block | `FeedFoward`'s last `Linear` | `Linear(1536, 384)` | the residual stream |
| **outside the blocks, once** | `lm_head` | `Linear(384, 65)` | the **vocabulary** |

**Nothing inside a block ever touches `vocab_size`.** The stream is 384 wide for all six layers, and both
in-block projections output 384 because that is the width they have to rejoin. Only `lm_head` emits
`vocab_size` numbers.

**And `lm_head` produces logits, not a probability distribution** - raw scores, possibly negative, not summing
to 1 ([2.1.3](../core/section-2-bigram-baseline/2.1-embedding-table-as-logits.md), and 4.1's
scores-versus-weights distinction). Softmax happens in `generate`, or inside `cross_entropy`.

*Core: [5.4.2](../core/section-5-transformer-block/5.4-residual-connections.md)*

---

### Q63. A fresh deep residual network is close to what function, and why does that help?
**Module:** 5.4 · **Asked:** 2026-09-08 · *(checkpoint)* · **learner's second framing adopted into core**

**The identity function.** Sublayers are initialized to contribute very little, so `x + tiny` is about `x`. The
identity is trivially optimizable, and the blocks come online during training.

> Depth is added gradually by the optimizer, instead of being imposed at initialization.

**And this is where the name comes from** - the learner's framing, which core lacked entirely:

> "learning the change on the top of the input `x` is easier than learning everything from scratch"

A sublayer no longer learns a whole mapping; it learns a **correction to what is already there**. That
correction is the *residual*, and it is the motivating argument of the 2015 paper.

A third consequence follows: **the worst case is a sublayer that learns nothing**, in which case the block
passes `x` through unchanged. Stacking more layers cannot make the network worse than a shallower one - which
is not true without residuals.

*Core: [5.4.3](../core/section-5-transformer-block/5.4-residual-connections.md)*


---

### Q64. Why does LayerNorm contain trainable parameters? How are `gamma` and `beta` calculated?
**Module:** 5.5 · **Asked:** 2026-09-08 · *(learner question)*

**They are not calculated. They are learned** - `loss.backward()` produces `dL/dgamma` and `dL/dbeta`, and the
optimizer updates them like any other weight.

```
y = gamma * (x - mean) / sqrt(var + eps) + beta
```

**They exist because normalization is a constraint.** Forcing every vector to zero mean and unit variance may
not be what the network wants - a channel may be more useful with a large scale, or centred away from zero.
Without `gamma` and `beta` the layer would impose that and the network could not object.

> With `gamma = std` and `beta = mean`, the layer **exactly undoes its own normalization.** LayerNorm can learn
> to be the identity if normalizing hurts.

Same design move as residuals: give the network a cheap way to opt out, and let training decide.

**Shapes:**

```
nn.LayerNorm(384)     gamma (384,)     one per CHANNEL
                      beta  (384,)     one per CHANNEL      768 parameters
```

**One per channel - not per position, not per batch row.** All `B x T` positions share them. The *statistics*
are per-position; the *parameters* are shared.

**Initialization:** `gamma = 1`, `beta = 0`, so at step 0 the layer is **pure normalization**. That is exactly
why [5.5.3](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md) says unit-variance *at
initialization* - training moves them and the guarantee stops holding.

*Core: [5.5.1](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md), [5.5.3](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md)*

---

### Q65. Post-norm is `LayerNorm(x + Sublayer(x))`. What does that do to the gradient path from 5.4?
**Module:** 5.5 · **Asked:** 2026-09-08 · *(checkpoint)*

It puts a LayerNorm **on the residual path itself**, and the consequence is that the identity route is gone.

Against [5.4.3](../core/section-5-transformer-block/5.4-residual-connections.md)'s expansion:

```
pre-norm     x_next = x + f(LN(x))
             dx_next/dx = I + J_f . J_LN
             expanding the product still leaves a pure I path, scale 1

post-norm    x_next = LN(x + f(x))
             dx_next/dx = J_LN . (I + J_f)
             every term now carries a J_LN
```

**No route from the loss back to layer 1 passes through zero Jacobians any more** - every route goes through
`N` LayerNorm Jacobians, one per layer.

That is the reason for the deviation. Pre-norm keeps the residual pathway carrying an unnormalized sum from
input to output, with normalization applied only to what each sublayer *reads*.

*Core: [5.5.4](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md)*


---

### Q66. What does "zeroes a random subset of activations" mean? Does it zero out weights in the weight matrix?
**Module:** 5.6 · **Asked:** 2026-09-08 · *(learner question)*

**Not weights. Activations.**

| | what it is | changes per input? |
|---|---|---|
| **weight** | a learned parameter, e.g. an entry of `W_v` | **no** - same for every input |
| **activation** | a number flowing through, e.g. an entry of `x` or `wei` | **yes** - recomputed every pass |

One activation vector of 8 numbers at `p = 0.2`:

```
original       [2.0, -1.0,  3.0,  0.5, -2.0,  1.5,  4.0, -0.5]
train pass 1   [2.5,  0.0,  3.75, 0.0, -2.5,  1.88, 0.0, -0.62]     dropped 1, 3, 6
train pass 2   [0.0, -1.25, 0.0,  0.0, -2.5,  1.88, 0.0, -0.62]     dropped 0, 2, 3, 6
eval           [2.0, -1.0,  3.0,  0.5, -2.0,  1.5,  4.0, -0.5]
```

**The weights are identical across all three passes.** Only which activations survive changes, and it is
redrawn every time.

*Core: [5.6.1](../core/section-5-transformer-block/5.6-dropout.md)*

---

### Q67. "Scaled by 1/(1-0.2)" - scaled what, and why is it called inverted?
**Module:** 5.6 · **Asked:** 2026-09-08 · *(learner question)*

**The survivors, and scaled UP:**

```
x -> x / (1-p) = x / 0.8 = 1.25 x        so 2.0 becomes 2.5, and 4.0 becomes 5.0
```

**Why:** to keep the expected total matching eval mode.

```
eval sum                              7.50
train WITHOUT scaling    0.8 x 7.50 = 6.00     only 80% of what eval sees
train WITH scaling  0.8 x 1.25 x 7.50 = 7.50   matches
```

**It must increase.** Dropout already removes magnitude by zeroing 20%; shrinking the survivors as well would
lose it twice over.

**"Inverted" names where the scaling happens:**

| | train | test |
|---|---|---|
| original dropout (2014) | drop only | multiply by `(1-p)` |
| **inverted dropout** (used everywhere now) | drop **and divide by `(1-p)`** | **nothing** |

The scaling moved from test time to train time and flipped from multiply to divide, so inference is a plain
no-op. **`x 0.8` is the 2014 test-time factor** - right number, wrong operation, wrong mode.

*Core: [5.6.1](../core/section-5-transformer-block/5.6-dropout.md)*

---

### Q68. Where do LayerNorm and Dropout go in the block, and how do I remember it?
**Module:** 5.6 · **Asked:** 2026-09-08 · *(learner question)* · **FLAGGED FOR REVIEW at the learner's request**

One pattern covers every case. Both sit at the boundary between the residual stream and a sublayer, at
opposite ends:

```
        the residual stream: never normalized, never dropped
             |
   x --------+---------------------------------------------+------>
             |                                             |
             +--> LayerNorm --> sublayer --> Dropout -------+
                     ^                          ^
                  ENTRANCE                     EXIT
```

**Two mnemonics, and the second is the one to keep:**

```
1.  normalize on the way IN, drop on the way OUT
2.  the trunk is never touched - everything happens on the branch
```

Mnemonic 2 explains mnemonic 1. It is *why* pre-norm exists (it keeps the gradient path clean,
[5.5.4](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md)) and why dropout is a sublayer's
last line rather than sitting on the stream.

**They are on opposite sides of the module wall**, which is what the drills test:

```python
class Block:                               # D9 - you type the LayerNorms
    def forward(self, x):
        x = x + self.sa(self.ln1(x))       # ln1 called HERE -> OUTSIDE the sublayer

class MultiHeadAttention:                  # D7 - you type the dropout
    def forward(self, x):
        out = torch.cat([h(x) for h in self.heads], dim=-1)
        out = self.dropout(self.proj(out)) # last line HERE -> INSIDE the sublayer
```

**Full inventory per block:** 2 LayerNorms (`ln1`, `ln2`), 1 dropout after `proj`, 1 dropout in `FeedFoward`,
1 dropout per head inside `Head`. Plus `ln_f` once at the very end, before `lm_head`.

**The exception:** the dropout inside `Head`, after softmax. The only one not at a stream boundary, and the
only one dropping something other than a sublayer's output - it drops entries of `wei`, severing
position-to-position **edges** so some tokens cannot talk to others on that pass. Regularization applied to
[4.6](../core/section-4-self-attention/4.6-attention-as-communication.md)'s graph.

*Core: [5.6.2](../core/section-5-transformer-block/5.6-dropout.md)*

---

### Q69. You evaluate without calling `model.eval()`. Is the reported loss too high or too low?
**Module:** 5.6 · **Asked:** 2026-09-08 · *(checkpoint)*

**Too high.**

Dropout stays **on**, so a fifth of the activations are randomly destroyed while you measure. A model missing
a fifth of its activations predicts worse, and worse predictions mean higher loss.

The operative fact is that **information is being deleted**, not that values are scaled - the `1.25` on the
survivors keeps the expected magnitude right either way.

`estimate_loss` calls `model.eval()` at the top and `model.train()` at the bottom, which is why every number
in this repo is comparable ([2.4.4](../core/section-2-bigram-baseline/2.4-training-loop-and-script.md)).

*Core: [5.6.4](../core/section-5-transformer-block/5.6-dropout.md)*
