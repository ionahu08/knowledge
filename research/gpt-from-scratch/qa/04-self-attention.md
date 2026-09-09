# Q&A — Section 4: Self-Attention

Questions asked while learning modules **4.1-4.8**, with answers as settled.

**Append-only.** Never edit or delete an existing entry, even when a later answer supersedes it — old entries
are the rungs that make newer ones intelligible. If an answer turns out to be wrong, fix `core/` and add a
*new* entry recording the correction.

Question numbers are **global across all seven files** and are never reused. Entry format is defined once in
[`../CLAUDE.md`](../CLAUDE.md) § Step 4 — follow it there rather than copying a variant here.

Core for this section: [`../core/section-4-self-attention/`](../core/section-4-self-attention/)

---

> **Note on provenance.** Entries marked *(learner question)* were raised while reading; the rest came from
> checkpoints. Numbering is global across all seven files.

---

### Q34. A colleague says "we made the weights learnable, so now they are data dependent." What is the error?
**Module:** 4.1 · **Asked:** 2026-09-07 · *(checkpoint)*

Learnable is not data dependent. A learned `(T,T)` matrix is a **parameter**, and parameters do not vary with
the input - the same mixing pattern is applied to every sentence.

The budgets are comparable, which is what makes the distinction easy to miss:

| | parameters |
|---|---|
| a learned **fixed** `(T,T)` matrix, `T = 256` | 65,536 |
| one head's three projections, `3 x 384 x 64` | **73,728** |

```
learned fixed:   parameters -> the (T,T) itself
attention:       parameters -> projections -> a (T,T) computed from THIS input
```

Two consequences:

- **The fixed matrix is welded to one `T`.** 65,536 numbers for `T = 256`, nothing usable at `T = 300`. A
  head's projections are `n_embd x head_size` and mention `T` nowhere.
- **`wei` holds no parameters.** Of the 10,788,929 total it contributes **zero** - a computed intermediate,
  rebuilt every forward pass and discarded.

*Core: [4.1.1](../core/section-4-self-attention/4.1-why-uniform-fails.md)*

---

### Q35. Position 4 is a consonant and position 8 is a vowel looking for one. Which of `q`, `k`, `v` comes from which position?
**Module:** 4.1 · **Asked:** 2026-09-07 · *(checkpoint)*

**Position 8 supplies `q`. Position 4 supplies both `k` and `v`.**

The two-of-three is the point - the interaction is asymmetric:

```
position 8   the querier         ->  q
position 4   the attended-to     ->  k     decides IF information flows
                                    v     IS the information that flows
```

`k` settles the match; `v` is the payload. Why they are separate vectors at all is
[4.4.3](../core/section-4-self-attention/4.4-the-complete-head.md).

**Every position still holds all three.** Position 4 has a query too; it is just not the one in play here. The
roles are **per interaction, not per position**, and one position is querier in one pair and attended-to in
another within the same forward pass.

Also: `q`, `k` and `v` are **three separate `nn.Linear` layers**, `24,576` parameters each at
`n_embd = 384, head_size = 64`, `73,728` together.

*Core: [4.1.3](../core/section-4-self-attention/4.1-why-uniform-fails.md)*

---

### Q36. Before any learning the scores are all zero. What weights does that give, and what does a zero score mean?
**Module:** 4.1 · **Asked:** 2026-09-07 · *(checkpoint, re-test of the 3.4 two-zeros trap)*

Uniform weights. A zero score means **indifference**, not absence - equal scores softmax to a uniform
distribution ([3.4.2](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md)).

Two nouns are needed to say this without tangling, and Section 4 uses both constantly:

| | | |
|---|---|---|
| **scores** (also *affinities*, *logits*) | **before** softmax | may be negative, unbounded |
| **weights** (also *attention weights*) | **after** softmax | non-negative, sum to 1 |

A zero **score** is indifference and becomes a *uniform* weight. A zero **weight** is exclusion. Calling the
pre-softmax values "weights" collapses exactly the distinction that makes masking with `0` fail.

*Core: [4.1.3](../core/section-4-self-attention/4.1-why-uniform-fails.md)*


---

### Q37. How are Q, K, V divided into heads in the original paper? Are they sliced like a cake, or passed through another weight matrix from embedding size to head size?
**Module:** 4.2 · **Asked:** 2026-09-07 · *(learner question)*

Both pictures are right, and they are the same computation written two ways. What matters is **where** the
slice happens.

```
WRONG   x (384)  ->  split into 6 chunks of 64  ->  head h gets chunk h
                     (head 3 would be blind to dimensions outside its chunk)

RIGHT   x (384)  ->  W_q (384 x 384)  ->  q_full (384)  ->  split into 6 chunks
```

The cut is **after** a full-width mixing. And a column-slice of a product equals a projection by the
corresponding column-slice of the matrix:

```
q_full[..., 64h : 64h+64]  ==  x @ W_q[:, 64h : 64h+64]
                                    ^^^^^^^^^^^^^^^^^^  a 384 x 64 matrix
```

Every one of those 64 columns has 384 entries, so **head `h`'s query still depends on all 384 input
dimensions.** The parameter counts confirm it:

| | form | parameters |
|---|---|---|
| `gpt.py`, this build | 6 heads x 3 x `Linear(384 -> 64)` | 6 x 3 x 24,576 = **442,368** |
| nanoGPT, batched | 3 x `Linear(384 -> 384)`, then reshape | 3 x 147,456 = **442,368** |

**The paper uses the per-head form**, this build's form: it defines `head_i = Attention(Q W_i^Q, K W_i^K,
V W_i^V)` with explicit per-head matrices of size `d_model x d_k`, and sets `d_k = d_model / h` - 64 for its
base model, the same 64 as here. The single-matrix version is a GPU optimization, and it is drill D12, whose
stated requirement is that it be *mathematically identical* to the per-head form.

*Core: [4.2.3](../core/section-4-self-attention/4.2-query-key-value.md)*

---

### Q38. After `q`, `k` and `v` are computed, does position 3 know anything about position 1?
**Module:** 4.2 · **Asked:** 2026-09-07 · *(checkpoint)*

**No.** Read the indices in the formula:

```
k[b,3,:] = x[b,3,:] @ W_k
```

The right-hand side mentions position 3 and nothing else. Same argument as
[1.4.5](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md)'s "why `B` never mixes".

By hand:

```
W_k = [[2,3],[4,5]]

x = [[1,0],[0,1]]     ->  k = [[2,3], [4,5]]
x = [[1,0],[9,9]]     ->  k = [[2,3], [54,72]]      k[0] identical
```

`[1,0] @ W_k = [1*2 + 0*4, 1*3 + 0*5] = [2,3]` either way. **Changing `x[1]` changes only `k[1]`.**

The module boundary:

```
4.2   k = key(x), q = query(x), v = value(x)     per position, NO communication
4.3   wei = q @ k^T                               communication starts
```

A test that applies anywhere: **does the operation's formula contain more than one position index?** `Linear`
does not. `q @ k^T` does.

**And the projections do not consume `x`.** `k = key(x)` reads `x` and returns a new tensor; `x` stays
`(B, T, n_embd)`, unnarrowed, and is still needed for the residual `x + self.sa(...)` in 5.4.

*Core: [4.2.2](../core/section-4-self-attention/4.2-query-key-value.md)*

---

### Q39. Which of the three projections are forced to share an output width, and what forces it?
**Module:** 4.2 · **Asked:** 2026-09-07 · *(checkpoint)*

**`q` and `k`**, forced by the dot product: `(B,T,hs) @ (B,hs,T)` only contracts if the two `hs` agree.

- **`v` is free in principle.** Its width sets the *output* width. It is `head_size` here so that
  concatenating `n_head` heads returns exactly `n_embd`.
- **`n_head * head_size = n_embd` is a convention, not enforced.** `MultiHeadAttention`'s projection is
  `nn.Linear(head_size * num_heads, n_embd)`, so an odd `head_size` still runs - you get a narrower bottleneck
  widened back to `n_embd`. In `gpt.py` it cannot be set independently anyway: `Block.__init__` computes
  `head_size = n_embd // n_head`.

*Core: [4.2.3](../core/section-4-self-attention/4.2-query-key-value.md)*


---

### Q40. It looks like you map `x` from 384 into 64 directly - where and how are the multiple heads handled?
**Module:** 4.2 · **Asked:** 2026-09-07 · *(learner question)*

**4.2 shows one head.** `n_head` appears nowhere in it, deliberately - the lecture builds a single head across
4.2-4.8 and multiplies it afterwards.

The six are constructed in 5.1 by a list comprehension:

```python
self.heads = nn.ModuleList([Head(head_size) for _ in range(num_heads)])
```

Six `Head` objects, each with **its own three `Linear` layers and its own initialization** - not copies, no
shared weights. `head_size` comes from `Block`: `n_embd // n_head = 384 // 6 = 64`.

```
x                    (B, T, 384)      the same x goes to all six
head 0 .. head 5     (B, T, 64) each  independent weights, each reading all 384
torch.cat(dim=-1)    (B, T, 384)      6 x 64 = 384
proj                 (B, T, 384)
```

| | parameters |
|---|---|
| per head, 3 x `Linear(384 -> 64)` | 73,728 |
| six heads | 442,368 |
| `proj`, `384 x 384 + 384` | 147,840 |
| **`MultiHeadAttention` total** | **590,208** |

**This closes the loop with [[Q37]].** Six heads' K projections cost `442,368` - exactly what one full-width
`384 x 384` map costs. That is the same identity, and it is why the batched implementation can fuse them into
one matmul. Multi-head is free relative to single-head of the same total width.

*Core: [4.2.1](../core/section-4-self-attention/4.2-query-key-value.md)*


---

### Q41. Using `q = [[1,0],[0,1],[1,1]]` and `k = [[1,0],[1,1],[0,1]]`, compute `wei[1][2]`, and say which index does the attending.
**Module:** 4.3 · **Asked:** 2026-09-07 · *(checkpoint)*

```
wei[1][2] = q_1 · k_2 = [0,1] · [0,1] = 0*0 + 1*1 = 1
```

The full matrix:

```
wei = [[1, 1, 0],
       [0, 1, 1],
       [1, 2, 1]]
```

**Row `i` supplies `q`, column `j` supplies `k`.** So `i` is the position doing the attending; `j` is the one
being attended to, and it later supplies `v` as well ([[Q35]]).

**Say that sentence before evaluating any entry.** Two errors in one checkpoint - reaching for `k_0` instead of
`k_2`, and answering "i and j" to which index attends - both vanish if the convention is stated first. The
rule had been given correctly two questions earlier in the same checkpoint, so it is retrieval rather than
understanding.

**The matrix is not symmetric**, which is why the order matters:

```
wei[0][2] = 0     q_0 · k_2
wei[2][0] = 1     q_2 · k_0
```

Same pair of positions, different projections, different numbers.

*Core: [4.3.2](../core/section-4-self-attention/4.3-affinities.md)*

---

### Q42. You write `wei = q @ k.T` instead of `k.transpose(-2,-1)`. What shape does `.T` produce from `(4,8,16)`, and what happens?
**Module:** 4.3 · **Asked:** 2026-09-07 · *(checkpoint)*

`(16, 8, 4)`. **`.T` on a 3-D tensor reverses *every* axis** - it does not mean "transpose the matrix".

| expression | shape | then `q @ ...` |
|---|---|---|
| `k.transpose(-2,-1)` | `(4, 16, 8)` | `(4,8,16) @ (4,16,8)` -> `(4,8,8)` **correct** |
| `k.T` | `(16, 8, 4)` | batch `4` vs `16` - does not broadcast |
| `k.transpose(0,1)` | `(8, 4, 16)` | inner `16` vs `4` - mismatch |

**It raises; it does not compute silently.** Both wrong forms produce dimensions that do not line up. Silent
computation needs `B = T = hs`, which no configuration here uses (`4,8,16` in the lecture, `64,256,64`
finally). Core and drill D6 both said "silently computes something else" and have been corrected.

*Core: [4.3.1](../core/section-4-self-attention/4.3-affinities.md)*


---

### Q43. Name the two substitutions that turn v3 into v4.
**Module:** 4.4 · **Asked:** 2026-09-07 · *(checkpoint)*

1. **The scores.** `wei = torch.zeros((T,T))` becomes `wei = q @ k.transpose(-2,-1) * hs**-0.5`.
2. **The payload.** `wei @ x` becomes `wei @ v`.

The masking and softmax lines are unchanged, character for character.

**Reconciling with [3.3.6](../core/section-3-weighted-aggregation/3.3-v2-matrix-multiply.md)**, which tabulates
*three* differences at this seam:

```
two substitutions    ->   three differences        ->   one form, unchanged
scores, payload           scores, payload, width        a causal weighted sum
```

The width change is a **consequence of the second substitution**, not an independent third one - substituting
`v` for `x` carries the width with it, because `v` is `head_size` wide and `x` is `C` wide.

*Core: [4.4.2](../core/section-4-self-attention/4.4-the-complete-head.md)*

---

### Q44. The head could have computed `wei @ x` instead of `wei @ v`. What would be lost?
**Module:** 4.4 · **Asked:** 2026-09-07 · *(checkpoint)*

Two things, and the first is fatal rather than merely worse.

**Multi-head becomes impossible:**

```
out = wei @ v    ->   (B, T, 64)     six concatenated = 384 = n_embd   [ok]
out = wei @ x    ->   (B, T, 384)    six concatenated = 2,304          [broken]
```

A head returns a **narrow** vector, and that narrowness is exactly what lets 5.1 stack six of them back into
`n_embd`.

**The payload stops being learnable.** `v = W_v x` lets the head *choose what to broadcast*. Aggregating `x`
forces it to broadcast its whole raw representation, whatever the previous layer left there - no projection,
no selection, no learning.

**Which vector does the retrieving:** `k`, not `x`. `x` is the private source all three are projected from;
`k` is what advertises. Aggregating `x` would not move retrieval onto `x` - retrieval stays with `k`, and it is
the *payload* that becomes fixed.

*Core: [4.4.3](../core/section-4-self-attention/4.4-the-complete-head.md)*


---

### Q45. `head_size` goes from 16 to 64 with `T` fixed. What happens to the variance of a single score, and by what factor? And why does the scale depend on `head_size` rather than `T` or `C`?
**Module:** 4.5 · **Asked:** 2026-09-07 · *(checkpoint)*

**Variance x4** - it goes 16 to 64, because `Var(q·k) = head_size`.

The answer to "why `head_size`" is: **count the terms in the sum being controlled.**

```
q · k  =  sum over c = 1 .. head_size        <- head_size terms. THIS is the sum.
```

| Change | Effect on one score's variance |
|---|---|
| `head_size` 16 -> 64 | each dot product gains 48 terms - **x4** |
| `T` 8 -> 256 | more dot products, each with **exactly the same** variance |
| `C` 32 -> 384 | none - the projection narrows to `head_size` first |

`T` changes *how many* dot products get computed, not how many terms sit inside one. `C` is already gone by
the time `q` and `k` exist.

**Watch the vocabulary.** "Embedding size" is `n_embd` = `C` = 384. The variance scales with `head_size` = 64.
Both words appeared in one checkpoint pointing at different things ([[W5]]).

*Core: [4.5.2](../core/section-4-self-attention/4.5-scaled-attention.md)*

---

### Q46. Someone says "the scaling keeps attention diffuse, so the model never learns to focus." What is the error?
**Module:** 4.5 · **Asked:** 2026-09-07 · *(checkpoint)* · **learner's framing, adopted into core**

Diffuse attention is **not the goal**. Sharpness is the point - a trained head resolving the word *it* should
be close to one-hot, staring at the noun it refers to.

The distinction that resolves it is between **two kinds of one-hot**:

| | what it is | scaling's stance |
|---|---|---|
| **one-hot at initialization** | random noise frozen in place | **opposes it** |
| **one-hot after training** | learned knowledge | **enables it** |

Scaling does not prevent sharpening. It removes a systematic saturation bias that grows with head width, so
that *when* to sharpen and *toward whom* are taught by the data rather than fixed by the random seed.

**This framing came from the learner, not from core.** Core said scaling "keeps attention diffuse at
initialization" and "lets the sharpening be learned", which invites precisely the misreading the question was
probing. The two-kinds-of-one-hot version makes the target explicit and has been written into 4.5.4.

*Core: [4.5.4](../core/section-4-self-attention/4.5-scaled-attention.md)*


---

### Q47. `batch_size = 4`, `block_size = 8`. Describe the graph in terms of components.
**Module:** 4.6 · **Asked:** 2026-09-07 · *(checkpoint)*

**Four disconnected components of eight nodes each.**

```
32 nodes total

component 0    nodes 0-7    from batch row 0
component 1    nodes 0-7    from batch row 1
component 2    nodes 0-7    from batch row 2
component 3    nodes 0-7    from batch row 3

edges between components:  none, ever
```

`wei` is `(4, 8, 8)` - **four** matrices, each **8x8**, one per component. Not one graph of 32 nodes, and
nothing anywhere is `4 x 4`.

**`B` is how many separate graphs are processed at once; `T` is how many nodes each contains.** This is the
sixth costume the `B`-versus-`T` fact has appeared in: a table (1.4.5), an index argument (1.4.5), generation
independence (2.3), the loss flattening (2.2.2), a direct question (2.2), and now graph components.

**Edge count within a component:** node `t` reads from `t-1` others plus itself - `t` sources. Node 8 reads
from 1-7 and itself, which is 8, not 9. *Core said "`t` incoming edges plus a self-loop" and contradicted its
own table; corrected.*

*Core: [4.6.2](../core/section-4-self-attention/4.6-attention-as-communication.md), [4.6.4](../core/section-4-self-attention/4.6-attention-as-communication.md)*

---

### Q48. A convolution filter and an attention head both mix information from several inputs. What does convolution have structurally that attention does not?
**Module:** 4.6 · **Asked:** 2026-09-07 · *(checkpoint)*

**Locality** - a built-in notion of space. Not channels; attention has those too (`head_size`, `n_embd`).

```
convolution     a filter has fixed spatial extent and slides. "The pixel next to
                this one" is STRUCTURAL - the operation is defined in terms of it.

attention       inputs are a SET. Any node may connect to any node, and nothing in
                the operation says which nodes are near each other.
```

The sharpest consequence is **reach per layer**:

| | to combine two inputs 100 apart |
|---|---|
| convolution, 3x3 filter | many stacked layers - the receptive field grows slowly |
| attention | **one step**, if the mask permits the edge |

Convolution gets locality free and pays for distance. Attention gets distance free and must be **told** about
locality - which is exactly what position embeddings are for.

**A precision note on equivariance.** The attention *operation* is permutation-equivariant; the **causal mask
breaks that**, because it refers to indices rather than content. At `T = 2`, `x = [a,b]` gives
`[f(a), g(a,b)]` and `x = [b,a]` gives `[f(b), g(b,a)]` - equivariance would require `[g(a,b), f(a)]`. Core
claimed the unqualified version and has been corrected. The consequence survives either way: the operation has
no spatial sense, so position must be supplied.

*Core: [4.6.3](../core/section-4-self-attention/4.6-attention-as-communication.md)*


---

### Q49. A translation model's decoder block contains two attention layers. Place each one in the 2x2, and say which of `q`, `k`, `v` comes from the positions doing the reading.
**Module:** 4.7 · **Asked:** 2026-09-07 · *(checkpoint)*

**`q` comes from the positions doing the reading**, always, in both self- and cross-attention. Only the source
of `k` and `v` moves.

```
cross-attention

q      from x            the positions asking      <- doing the reading
k, v   from context      the positions being read
```

The two layers:

```
                    Unmasked                        Masked (causal)
                    -------------------------       -------------------------
k,v from x          encoder self-attention          decoder self-attention
                    (BERT)                          <- layer 1 of the block

k,v external        encoder-decoder                 rare
                    CROSS-ATTENTION
                    <- layer 2 of the block
```

**Columns are the mask; rows are the source of `k` and `v`.** Unmasked cross-attention is external *and*
unmasked, so it is **bottom-left**, not bottom-right. Check it against the task: the decoder's cross-attention
reads the encoder's output and the whole source sentence is available, so there is nothing to mask.

*Core: [4.7.2](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md), [4.7.3](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md)*

---

### Q50. CLIP's text tower is called an encoder and uses masked self-attention. Which sense of "encoder" applies?
**Module:** 4.7 · **Asked:** 2026-09-07 · *(checkpoint)*

**Role, not architecture.** Three different things are called an encoder:

| Sense | Means | CLIP's text tower |
|---|---|---|
| **architecture** | no causal mask; every position sees every other | **no** - it is masked |
| **role** | produces an embedding rather than generating text | **yes** |
| **component** | the half of an encoder-decoder pair that reads the source | no - there is no pair |

**A model can be an encoder in role while being a decoder in architecture.** Neither of 4.7's two axes covers
the role sense, which is why the word misleads. When someone says "encoder", ask which of the three they mean.

Extends [[Q24]], which raised this from CLIP in 3.1.

*Core: [4.7.3](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md)*


---

### Q51. With the gap empty, the factored model has the same parameter count as the bigram. Which can express more, and why?
**Module:** 4.8 · **Asked:** 2026-09-07 · *(checkpoint)*

**The bigram.** Same parameters, strictly less capacity in the factored version.

```
bigram        65 x 65                       =  4,225

factored      65 x 32       token embedding =  2,080
              32 x 65 + 65  lm_head         =  2,145
                                               -----
                                               4,225
```

Exactly equal - a coincidence of these numbers, since `65 x 65 = 65(2n+1)` gives `n = 32`.

| | rank |
|---|---|
| a `65 x 65` table | up to **65** |
| `(65 x 32)(32 x 65)` | at most **32** |

Composing two linear maps through a 32-wide bottleneck can only produce a rank-32 approximation of what the
bigram expressed. **Core said the extra layer "bought nothing"; it actually costs**, and it is worth doing only
because the gap is about to be filled.

*Core: [4.8.1](../core/section-4-self-attention/4.8-first-attention-model.md)*

---

### Q52. `idx` is `(4,8)`, `n_embd = 32`. Give the shape of `tok_emb`. And what indexes the position table?
**Module:** 4.8 · **Asked:** 2026-09-07 · *(checkpoint)*

`tok_emb` is **`(4, 8, 32)`**. The position table is indexed by **position id**, not by `block_size` and not
by token.

**Table shape is not output shape:**

```
token_embedding_table    a (65, 32) TABLE
tok_emb = table(idx)     idx is (4,8)       ->  OUTPUT (4, 8, 32)

position_embedding_table an (8, 32) TABLE
pos_emb = table(arange(8))  arange is (8,)  ->  OUTPUT (8, 32)
```

**`pos_emb`'s output matches its table's shape** because it is indexed with `arange(T)` - every row, in order,
the identity. `tok_emb`'s does not: `idx` holds arbitrary token ids in a `(B,T)` grid, so the lookup keeps
those axes and appends the channel one.

| Table | Rows | Indexed by |
|---|---|---|
| `token_embedding_table` | `vocab_size` = 65 | **token id**, 0-64 |
| `position_embedding_table` | `block_size` = 8 | **position**, 0-7 |

`block_size` is *how many rows*, not what selects one. "Indexed by position, not by token" is drill D10's
second trap.

*Core: [4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md)*

---

### Q53. After `x = tok_emb + pos_emb` and three blocks, someone calls `x` "the embedding". What is wrong with that?
**Module:** 4.8 · **Asked:** 2026-09-07 · *(checkpoint)*

Adding `pos_emb` is where the **name** changes. It is not why the distinction matters.

```
x = tok_emb + pos_emb        the initial VALUE
x = x + block1(x)            REWRITTEN
x = x + block2(x)            rewritten
x = x + block3(x)            and again
```

Three blocks in, `x` is **a running accumulator that three sublayers have written into.** Token identity plus
position was only where it started.

"Contextualized embedding" describes the *content* fairly and keeps the wrong noun. The reason to be strict:
[5.4](../core/section-5-transformer-block/5.4-residual-connections.md)'s residual is literally
`x = x + sublayer(x)`. That reads as nonsense if `x` is an embedding and reads correctly if `x` is a stream
being added to.

Third of the four named level-confusions.

*Core: [4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md)*


---

### Q70. Why does adding the position encoding make the weighted sum different?
**Module:** 4.8 · **Asked:** 2026-09-09 · *(learner question, raised while settling interview Q1.2)*

Attention aggregates by a weighted **sum**, and a sum ignores the order of its terms. So how does adding a
vector change anything?

**The position vector belongs to the slot, not to the token.** It does not move when the tokens move.

With `a = [1,0]`, `b = [0,1]`, `p0 = [0.5,0]`, `p1 = [0,0.5]`:

```
WITHOUT pos_emb
  tokens a b     inputs  [1.0, 0.0]  and  [0.0, 1.0]
  tokens b a     inputs  [0.0, 1.0]  and  [1.0, 0.0]      the SAME two vectors
  outputs        [0.598688, 0.401312] both times
```

The weights permute as well - `[0.599, 0.401]` becomes `[0.401, 0.599]` - so each vector meets the weight it
had before, and everything cancels.

```
WITH pos_emb
  tokens a b     x_0 = a + p0 = [1.5, 0.0]     x_1 = b + p1 = [0.0, 1.5]
  tokens b a     x_0 = b + p0 = [0.5, 1.0]     x_1 = a + p1 = [1.0, 0.5]
  outputs        [0.968484, 0.531516]   vs    [0.774917, 0.725083]
```

**Four different vectors, not two vectors in two orders.**

**The precondition that broke:** the permutation argument needed permuting the input to be a *relabelling* -
the same set of vectors in a different order. A slot-dependent addition makes it change the values. A sum still
ignores order; the terms are no longer the same terms.

**This was a real gap.** 4.8.2 said position embeddings are *added, not concatenated* and never showed why
adding is sufficient against an operation that ignores order.

*Core: [4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md)*
