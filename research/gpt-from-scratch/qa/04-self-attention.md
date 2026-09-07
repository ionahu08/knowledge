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
