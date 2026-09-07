# Weakness — Section 4: Self-Attention

Concepts from modules **4.1-4.8** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-4-self-attention/`](../core/section-4-self-attention/)

---

## Observed weaknesses

*From the 4.1 and 4.2 checkpoints, 2026-09-07. **Neither module carries a drill and every item was
resolved**, so both can close. Status calls are the user's.*

### W1. The attended-to position supplies two of the three roles, not one
**Module:** 4.1 · **Logged:** 2026-09-07 · **Status:** open · **VERIFIED**

**The confusion:** Asked which of `q`, `k`, `v` comes from position 8 and which from position 4, the answer was
"position 8 is q, position 4 is key" - omitting that position 4 also supplies **`v`**.

The asymmetry is the mechanism: one position supplies the query, the other supplies **both** the key and the
value. `k` decides *if* information flows; `v` *is* the information.

**What helped:** A three-line layout putting the two roles of position 4 on adjacent lines with their jobs
named, rather than a list of three projections. **Verified:** re-ask R2 gave "8: q; 4: k and v".

**Trigger:** Checkpoint Q5.

**Watch it recur as the predicted trap** *"why the head aggregates `v` and not `x`"* (4.4.3) - the same
`k`-versus-`v` split, one module later and in mechanism form rather than role form.

*Core: [4.1.3](../core/section-4-self-attention/4.1-why-uniform-fails.md), "The interaction is asymmetric", added in response to this.*

---

### W2. "Weights" used for pre-softmax scores
**Module:** 4.1 · **Logged:** 2026-09-07 · **Status:** open · **VERIFIED** · *low severity*

**The confusion:** "weights is raw logits" - using one noun for both sides of softmax. The substance of the
answer was right (a zero score gives uniform weights and does not mean zero contribution), so this is
vocabulary rather than mechanism.

It matters because Section 4 uses both words constantly, and collapsing them is exactly what makes masking
with `0` seem reasonable:

| | | |
|---|---|---|
| **scores** / affinities / logits | before softmax | may be negative |
| **weights** | after softmax | non-negative, sum to 1 |

**What helped:** A two-row table with "before" and "after" as the middle column. **Verified:** re-ask R3
answered correctly.

**Trigger:** Checkpoint Q6, which was itself a planted re-test of the 3.4 two-zeros trap - and the *substance*
of that trap passed.

**Minor, same checkpoint, not worth its own entry:** asked for the parameter count of a head's **three**
projections, the answer gave one (`384 x 64` rather than `3 x 384 x 64`). Matters only because
[6.3](../core/section-6-scaling-up/6.3-parameter-accounting.md)'s accounting depends on counting all three.

*Core: [4.1.3](../core/section-4-self-attention/4.1-why-uniform-fails.md), "Two nouns, kept apart".*

---

### W3. "No communication yet" - the 4.2/4.3 boundary
**Module:** 4.2 · **Logged:** 2026-09-07 · **Status:** open · **VERIFIED on the third pass**

**The confusion:** Asked whether position 3 knows anything about position 1 once `q`, `k`, `v` are computed,
the answer was "True, because after `q @ k^T` we know the contribution of position 1 to position 3." Re-asked
directly ("you change `x[b,1]`; does `k[b,3]` change?"), the answer was still "Yes."

The reasoning about `q @ k^T` was **correct - for 4.3.** It answered a question about a later step. After the
projections nothing has communicated: `nn.Linear` maps the last dimension and never sees `T`.

**What helped:** Not the assertion, and not restating it. What worked on the third pass was the **index
argument plus worked numbers**:

```
k[b,3,:] = x[b,3,:] @ W_k          the RHS mentions position 3 and nothing else

W_k = [[2,3],[4,5]]
x = [[1,0],[0,1]]  -> k = [[2,3],[4,5]]
x = [[1,0],[9,9]]  -> k = [[2,3],[54,72]]        k[0] identical
```

**Verified:** re-ask R4 ("name every entry of `k` that changes") gave "only `k[b,1]`."

**Trigger:** Checkpoint Q4, re-ask R2, resolved at R4.

**The transferable test**, now stated in core: *does the operation's formula contain more than one position
index?* `Linear` does not. `q @ k^T` does.

**Third success for the index-argument move** - it settled `B` never mixing (1.4.5), which outputs a change
reaches (3.2.2), and now this. See `trajectory.md`.

*Core: [4.2.2](../core/section-4-self-attention/4.2-query-key-value.md), "The demonstration, not the assertion", added in response to this.*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- `n_embd` vs `head_size` - the residual stream is wide, a head works in a narrow slice (4.2.3) ·
  **did not materialize as predicted.** Checkpoint Q1, Q3 and Q6 were all correct on the widths. What the
  learner actually asked about was subtler and better: whether the heads *slice the embedding* or project it
  ([[Q37]]). Core had no answer to that at all - it said the projections narrow and never addressed the
  slicing picture. The prediction aimed at confusion about the *sizes*; the real gap was about the
  *mechanism* connecting them.
- Why the head aggregates `v` and not `x` (4.4.3)
- The scaling factor depending on `head_size` rather than `T` or `C`, and why (4.5.2)
- Treating encoder/decoder and self/cross as one axis rather than two (4.7.3)
- Reproducing the shape walk unaided: `(B,T,C)` -> `(B,T,hs)` -> `(B,T,T)` -> `(B,T,hs)` (4.4.6)
