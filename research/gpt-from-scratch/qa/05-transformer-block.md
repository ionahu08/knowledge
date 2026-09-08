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
