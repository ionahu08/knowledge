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
