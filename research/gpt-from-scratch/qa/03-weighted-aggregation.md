# Q&A — Section 3: Weighted Aggregation

Questions asked while learning modules **3.1-3.4**, with answers as settled.

**Append-only.** Never edit or delete an existing entry, even when a later answer supersedes it — old entries
are the rungs that make newer ones intelligible. If an answer turns out to be wrong, fix `core/` and add a
*new* entry recording the correction.

Question numbers are **global across all seven files** and are never reused. Entry format is defined once in
[`../CLAUDE.md`](../CLAUDE.md) § Step 4 — follow it there rather than copying a variant here.

Core for this section: [`../core/section-3-weighted-aggregation/`](../core/section-3-weighted-aggregation/)

---

> **Note on provenance.** Entries marked *(learner question)* were raised while reading; the rest came from
> checkpoints. Numbering is global across all seven files.

---

### Q21. So `y` is `x` shifted right by one? Am I correct?
**Module:** 3.1 · **Asked:** 2026-09-07 · *(learner question)*

Both directions are defensible in words, which is exactly why the relation is pinned as an equation.

```
the WINDOW slides right in the corpus       the ELEMENTS move left within the tensor
    x = data[i   : i+block_size]                y[t] = x[t+1]
    y = data[i+1 : i+block_size+1]              x's index 6 lands at y's index 5
```

"Shifted right" is correct about the window and backwards about the elements. `y[t] = x[t+1]` is unambiguous
and checkable in seconds: `x[1]` is 47 and `y[0]` is 47.

*Core: [1.4.2](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md)*

---

### Q22. What do you mean by lower triangle? The top-left half triangle?
**Module:** 3.1 · **Asked:** 2026-09-07 · *(learner question)*

**Bottom-left**, not top-left. Rows are the position doing the reading, columns the position being read, so
row `t` holds ones in columns `0` through `t`:

```
                 reading from
              0    1    2    3
         0 [  1    0    0    0  ]     position 0 reads only itself
    at   1 [  1    1    0    0  ]
  pos    2 [  1    1    1    0  ]
         3 [  1    1    1    1  ]     position 3 reads everything
```

With row 0 at the top the ones form the bottom-left triangle. `torch.tril` is "triangle, lower".

**Two defects this exposed in core**, both fixed: 3.1 used "lower-triangular" with no picture, two modules
before 3.3 draws one; and 3.1.3 said "strictly lower-triangular plus the diagonal", which is
self-contradicting - *strictly* lower-triangular already excludes the diagonal.

How much is discarded:

| `T` | allowed | of | fraction |
|---|---|---|---|
| 8 | 36 | 64 | 56.25% |
| 256 | 32,896 | 65,536 | 50.20% |

*Core: [3.1.3](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md)*

---

### Q23. For a recommendation system, if I want a Transformer-like model to learn sequence features - the last 10 watched items of each user - should I use decoder or encoder?
**Module:** 3.1 · **Asked:** 2026-09-07 · *(learner question)*

Domain does not decide it. One question does:

> **Does the training objective ask a position to predict something that appears later in the same sequence?**

If yes, mask - the answer would be sitting in the input, exactly as in 3.1.2. If no, do not.

| Setup | Mask? |
|---|---|
| **next-item prediction** - pack the 10 items, score "what came next" at every position | **yes, causal** |
| **user representation** - encode the full history into one vector for a separate ranking head | **no** - item 2 may legitimately be informed by item 10 |

The two named systems split exactly this way: SASRec is causal and unidirectional; BERT4Rec is bidirectional
with a masked-item objective, the recommendation analogue of BERT's masked language modelling.

**Boundary:** this is outside this repo, which is the mechanism floor rather than an applications survey. It
belongs with `MultiStageRanking/`. Both architecture claims above should be checked against their papers
before being relied on.

*Core: [3.1.4](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md)*

---

### Q24. In a pretrained encoder like CLIP, did it use encoder or decoder?
**Module:** 3.1 · **Asked:** 2026-09-07 · *(learner question)*

CLIP's text tower is called an *encoder* and uses **masked (causal) self-attention** - architecturally a
decoder-style block. The paper states it used masked self-attention in the text encoder to preserve the
ability to initialize from a pretrained language model or add language modelling as an auxiliary objective.
CLIP's **image** encoder, the ViT, uses no mask at all.

So the word is doing two jobs:

| Sense | Means | CLIP text tower |
|---|---|---|
| *encoder* as a **role** | produces an embedding rather than generating | **yes** |
| *encoder* as an **architecture** | no mask; every position sees every other | **no** |

A model can be the second without being the first. That is [4.7](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md)'s
"two independent axes", and it is the most common source of confusion about the word.

**Boundary:** belongs in the `clip-from-scratch/` sibling, which does not exist yet. Verify against the paper
when building it - an architecture claim should not be taken from memory.

*Core: [3.1.4](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md)*

---

### Q25. You delete the mask entirely and train. What function does the model learn, what are its losses, and where does it break?
**Module:** 3.1 · **Asked:** 2026-09-07 · *(checkpoint, Q3/Q4 + R1/R4)*

It learns `output = x[t+1]` - a copy. And **it is not overfitting.**

That function is real, simple and fully general. It works on text it has never seen, because it never
depended on having seen any. A validation batch is held-out text packed identically, with `y[t] = x[t+1]`
just the same, so the copy works there too:

| | what it learned | train | val | caught by the split? |
|---|---|---|---|---|
| memorizing model | a lookup of the training text | ~0 | high | **yes** |
| **unmasked model** | copy position `t+1` | **~0** | **~0** | **no** |

**Both losses look excellent.** A high validation loss is the only alarm the split has, and nothing raises it.

It breaks at **generation**. Feed `idx` of length `L`, read position `L-1`; the model tries to copy from
position `L`, which is the character being generated and does not exist. Its attention is wired to route from
a position that is never there. Nothing raises - the routing picks up nothing useful and the output is
garbage.

**The only way to detect it is to generate text and look at it.** The split detects memorization; it is not a
general correctness check.

*Core: [3.1.2](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md)*

---

### Q26. What will lead to a memorizing model?
**Module:** 3.1 · **Asked:** 2026-09-07 · *(learner question)*

**Capacity relative to how much information the data holds.** Enough parameters to store the training set,
and the model will store it, because storing is the cheapest way to drive the loss down.

```
10,788,929 parameters / 1,003,854 training characters = 10.7 parameters per character
```

| Factor | Direction |
|---|---|
| parameters relative to dataset size | more parameters, more memorization |
| regularization - dropout, weight decay | less of it, more memorization |
| dataset size and diversity | smaller, more memorization |
| training length on the same data | longer, more memorization |

**The last row does not apply in this build.** There is no epoch: 5000 steps x 64 windows is 320,000 windows
from about a million offsets, so the run never completes one pass. The pressure here is capacity, not
repetition.

**There is a named moment ahead.** [1.3.2](../core/section-1-text-to-tensors/1.3-train-val-split.md) records
that when residual connections and the 4x feedforward arrive in 5.4, the network becomes large enough that
train loss visibly pulls ahead of validation - and dropout in 5.6 is the response to that gap.

*Core: [1.3.2](../core/section-1-text-to-tensors/1.3-train-val-split.md)*


---

### Q27. Take `x = [[2,7],[6,4],[6,5]]`. Zero one row. Which rows of `xbow` change?
**Module:** 3.2 · **Asked:** 2026-09-07 · *(checkpoint)*

Depends which row, and the reach runs the opposite way from the intuitive guess:

```
x = [[2,7],[6,4],[6,5]]   ->  xbow = [[2.0,7.0], [4.0,5.5], [4.6667,5.3333]]

zero row 2:
x = [[2,7],[6,4],[0,0]]   ->  xbow = [[2.0,7.0], [4.0,5.5], [2.6667,3.6667]]     row 2 only

zero row 0:
x = [[0,0],[6,4],[6,5]]   ->  xbow = [[0.0,0.0], [3.0,2.0], [4.0000,3.0000]]     all three
```

**Input row `i` affects output rows `i` through `T-1`.**

| Input row changed | Output rows affected (`T = 3`) |
|---|---|
| 0 | 0, 1, 2 - **all** |
| 1 | 1, 2 |
| 2 | 2 - **only itself** |

Earlier inputs reach further; row 0 is in everyone's past. This is the causal triangle read **by column**
instead of by row - across a row asks *who does this output see*, down a column asks *who does this input
reach*. Both are needed, because [4.3](../core/section-4-self-attention/4.3-affinities.md) reads the same
square matrix as "how much does `i` attend to `j`", and swapping its axes gets attention backwards.

**Index bound:** at `T = 8`, changing row 5 affects rows 5, 6 and 7. There is no row 8 - the last index is
`T-1`, never `T`.

*Core: [3.2.2](../core/section-3-weighted-aggregation/3.2-v1-for-loop-average.md)*

---

### Q28. You run v1 and row 0 of the output differs from row 0 of the input. What does that tell you, and why does it follow?
**Module:** 3.2 · **Asked:** 2026-09-07 · *(checkpoint)*

The slice reached past `t` - a masking or slicing bug.

The reason is one line:

> At `t = 0` the slice is `x[b, :1]`, a single row. **A one-element average is the element.**

So `xbow[0]` must equal `x[0]`, for any input, in every version of this operation. Write `:t+2` by mistake, or
drop the causal restriction, and row 0 becomes the mean of rows 0 and 1 - it moves.

That makes it a **free correctness check**: a place where a masking bug produces a visible, specific symptom
rather than merely worse numbers.

*Core: [3.2.2](../core/section-3-weighted-aggregation/3.2-v1-for-loop-average.md)*


---

### Q29. In `A @ B`, which matrix holds the content and which holds the weights? Which one does Section 4 change?
**Module:** 3.3 · **Asked:** 2026-09-07 · *(checkpoint)*

`A` holds the weights, `B` holds the content. **Section 4 changes both** - and that correction is the point of
this entry.

What never changes is the **form**:

```
(B,T,T) @ (B,T,d) -> (B,T,d)      a causal weighted sum over the past
```

What varies, and not all at the same moment:

| | `wei` is | operand | width `d` |
|---|---|---|---|
| v1 (3.2) | uniform, via a loop | `x` | `C` |
| v2 (3.3) | normalized `tril` | `x` | `C` |
| v3 (3.4) | softmax of masked zeros | `x` | `C` |
| **v4 (4.4)** | **softmax of `q @ k^T`** | **`v`** | **`head_size`** |

**Inside Section 3, only the spelling of `wei` changes.** v1, v2 and v3 are the same *operation* - identical
inputs, identical outputs, identical operand.

**At the seam into Section 4, three things change at once.** Scores become data-dependent, the payload becomes
`v` rather than `x`, and the output narrows to `head_size`. v4 is the same *form* with substitutions made into
it, which is a weaker claim than "the same operation" and the two must not be collapsed.

Why the operand changes: aggregating `x` would force one vector to be both *how a position is found* and
*what it contributes*. Splitting into `k` and `v` lets a position be findable by one criterion while offering
something unrelated ([4.4.3](../core/section-4-self-attention/4.4-the-complete-head.md)).

**This question was answered correctly against what core said, and core was wrong.** See
`weakness/03` W6.

*Core: [3.3.6](../core/section-3-weighted-aggregation/3.3-v2-matrix-multiply.md), [3.4.4](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md)*


---

### Q30. `T = 3`. After `masked_fill(tril == 0, -inf)`, write row 1 of `wei`.
**Module:** 3.4 · **Asked:** 2026-09-07 · *(checkpoint)*

```
[0, 0, -inf]
```

**Not `[1, 1, -inf]`.** The `1`s belong to `tril`, not to `wei` - two different matrices:

| | contents | role |
|---|---|---|
| `tril` | `0`s and `1`s | the **stencil**: which entries to mask |
| `wei` | scores, all `0`, becoming `-inf` where masked | the **values** being masked and softmaxed |

**Softmax is shift-invariant**, which is why this error can hide. Adding a constant to every finite entry
multiplies numerator and denominator by the same factor:

```
[0, 0, -inf]  ->  [1/2, 1/2, 0]
[1, 1, -inf]  ->  [1/2, 1/2, 0]        identical
```

Only the *differences* between scores matter, never the constant they share. That is also what makes the
standard stability trick - subtracting the row maximum before exponentiating - mathematically free.

*Core: [3.4.1](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md), [3.4.2](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md)*

---

### Q31. Someone masks with `-1e9` instead of `-inf`. Does it work?
**Module:** 3.4 · **Asked:** 2026-09-07 · *(checkpoint)*

Yes, and to the last bit - not approximately. `exp` **underflows to exactly zero**:

| | `exp` underflows below about |
|---|---|
| float32 (PyTorch's default) | **-104** |
| float64 | -745 |

`-1e9` is far past that, so the weights are identical to `-inf`. Only *modest* negatives leave a residue:
masking with `-20` gives `[0.4999999995, 0.4999999995, 1e-9]`.

**Production code often prefers the finite value**, for an edge case this build never reaches. If an entire
row is masked - padding masks do this, causal masks do not:

```
all -inf   ->  row max is -inf, and -inf - (-inf) = nan
all -1e9   ->  row max is -1e9, subtracting gives [0,0,0] -> uniform, no nan
```

A causal mask always leaves the diagonal unmasked, so every row here has a finite entry. The lecture uses
`-inf` and is right to.

*Core: [3.4.3](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md)*

---

### Q32. `wei = torch.zeros((T,T))` is a matrix of zeros, and softmax's output also contains zeros. What does each kind of zero mean?
**Module:** 3.4 · **Asked:** 2026-09-07 · *(checkpoint)*

Naming the stage - "logits" versus "probabilities" - is *where* they sit. The question is what they **mean**,
and they mean opposite things:

| Zero | Means |
|---|---|
| a zero **score**, before softmax | "no opinion" - maximal **indifference**, becomes a **uniform** weight |
| a zero **weight**, after softmax | "excluded" - contributes **nothing** |

Maximal indifference on one side of the function, total exclusion on the other. Both are written `0`, and they
are as far apart as two values in this block can be. That is exactly why masking with `0` fails
([[Q31]] neighbourhood): a `0` score is not absence, it is indifference.

*Core: [3.4.3](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md)*

---

### Q33. You write `F.softmax(wei, dim=0)`. The code runs. What is wrong?
**Module:** 3.4 · **Asked:** 2026-09-07 · *(checkpoint)*

Rows stop summing to 1, so the result is not a weighted average at all. On the `3x3`:

```
[0.3333,  0,     0  ]      row sum 0.33
[0.3333,  0.5,   0  ]      row sum 0.83
[0.3333,  0.5,   1.0]      row sum 1.83
```

No error is raised.

**And `dim=1` is not the fix, even though it works here.** `dim=-1` is the last axis - the *source* positions,
normalized for each fixed destination. The negative index is deliberate:

| `wei` rank | `dim=-1` | `dim=1` |
|---|---|---|
| `(T,T)`, here | axis 1 - correct | axis 1 - correct |
| `(B,T,T)`, in the real `Head` | axis 2 - correct | axis 1, the **destinations** - wrong |

`dim=1` passes in Section 3 and breaks silently the moment a batch dimension appears. `dim=-1` is correct at
any rank, which is why the code is written that way.

*Core: [3.4.3](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md)*
