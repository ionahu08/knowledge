# Weakness — Section 4: Self-Attention

Concepts from modules **4.1-4.8** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-4-self-attention/`](../core/section-4-self-attention/)

---

## Observed weaknesses

*From the 4.1 to 4.8 checkpoints, 2026-09-07/08. **Section 4 is taught end to end.** 4.1-4.3 and 4.5-4.7 carry
no drill and every item resolved, so all six can close. **4.4 and 4.8 cannot** - drills D6 and D10 are
unwritten.*

*Earlier note:* 4.1-4.3 carry no drill and every item resolved, so all three
can close. **4.4 was answered 6 of 6 on everything gradeable and still cannot close** - drill D6 is unwritten.
**4.5 was answered cleanly apart from one vocabulary slip and carries no drill, so it can close.** Status calls
are the user's.*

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

### W4. The row/column convention, available under one phrasing and not another
**Module:** 4.3 · **Logged:** 2026-09-07 · **Status:** open · **VERIFIED**

**The confusion:** Two misses in one checkpoint, both contradicting an answer given correctly two questions
earlier in the same checkpoint.

| | Asked | Answered | Correct |
|---|---|---|---|
| Q2 | compute `wei[1][2]` | used `k_0`, got 0 | `q_1 · k_2` = 1 |
| Q5 | which index does the attending | "i and j" | `i` |
| **Q4** | which vectors are dotted in `wei[0][2]` and `wei[2][0]` | **`q[0]·k[2]` and `q[2]·k[0]` - correct** | |

Q4 *is* the rule. Q2 and Q5 both break it.

**What helped:** Not an explanation. Quoting Q4 back and applying it to Q2 and Q5 in two lines. **Verified:**
re-asks R1 and R2 both correct.

**Trigger:** Checkpoint Q2 and Q5 against Q4.

**Third instance of the same shape** - a fact held under one phrasing and not another, resolved by pointing at
the learner's own contradicting answer rather than re-teaching (1.2 Q2-vs-Q5, 3.1 R1-vs-R3, 4.3 Q2/Q5-vs-Q4).
See `trajectory.md`.

**The habit that fixes it**, now in core: **say "row `i` supplies `q`, column `j` supplies `k`" before
evaluating any entry.** Both errors disappear if that sentence runs first.

*Core: [4.3.2](../core/section-4-self-attention/4.3-affinities.md)*

---

### W5. "Embedding size" said where `head_size` was meant
**Module:** 4.5 · **Logged:** 2026-09-07 · **Status:** open · **VERIFIED**

**The confusion:** Q1 said the score variance "scales linearly with the **embedding size**." Q2, one question
later, said "only the **head size** decides that." Q2 is right - embedding size is `n_embd` = `C` = 384, while
the variance scales with `head_size` = 64.

**Fourth instance of the same shape** - a fact right under one phrasing and wrong under another in the same
checkpoint (1.2, 3.1, 4.3, now 4.5). Resolved the same way: point at the learner's own answer, do not explain.
**Verified:** re-asks R1 and R2 both correct.

**The habit that fixes it**, now in core: **before naming which quantity drives the variance, say what is
being summed over.** `q · k` sums over `head_size` terms; `C` is gone by then and `T` counts dot products
rather than terms inside one.

**Trigger:** Checkpoint Q1 against Q2.

*Core: [4.5.2](../core/section-4-self-attention/4.5-scaled-attention.md), "Why `head_size`, and not `T` or `C`", added in response to this.*

---

### W6. Two core defects in 4.6, found before teaching it
**Module:** 4.6 · **Logged:** 2026-09-07 · **Status:** closed - both fixed · **not a learner weakness**

| Defect | What it said | Correct |
|---|---|---|
| 4.6.2 | "Node `t` has `t` incoming edges plus a self-loop" - `t+1` sources | `t-1` incoming plus a self-loop, `t` sources. Node 8 reads from 1-7 and itself, **which the table one line above already said** |
| 4.6.3 | "permuting the input positions permutes the output identically" | true of **unmasked** attention; the causal mask refers to indices, not content, and breaks equivariance |

**The first one matters beyond this module.** Index bounds are a shape promoted in `trajectory.md` after three
occurrences in the learner's answers. This is the fourth occurrence and it is **in core** - so the pattern is a
property of the *material*, not only of the reader. Ranges and edge counts in this repo need checking at both
ends wherever they appear.

**How they were found:** grading core against itself before teaching - the second defect contradicted a table
one line above it. Third instance of the audit path from Section 3 [[W6]].

*Core: [4.6.2](../core/section-4-self-attention/4.6-attention-as-communication.md), [4.6.3](../core/section-4-self-attention/4.6-attention-as-communication.md), both carrying dated correction notes.*

---

### W7. Locality answered as "channels"
**Module:** 4.6 · **Logged:** 2026-09-07 · **Status:** open · **VERIFIED**

**The confusion:** Asked what convolution has structurally that attention lacks, the answer was "multiple
channels?" - hedged, and wrong. Attention has channels too (`head_size`, `n_embd`). The answer is **locality**.

**What helped:** Naming the reach-per-layer consequence rather than restating the definition - convolution
needs many stacked layers to combine inputs 100 apart, attention does it in one step if the mask permits.
**Verified:** re-ask R2 answered "locality".

**Trigger:** Checkpoint Q6.

**Also in this checkpoint, third occurrence:** "positional encoding" used again for what is a learned
`nn.Embedding` (Section 3 [[W5]]). The consequence is concrete - a learned table has a last row, which is why
exceeding `block_size` raises rather than degrading.

*Core: [4.6.3](../core/section-4-self-attention/4.6-attention-as-communication.md), "The contrast with convolution", added in response to this.*

---

### W8. `q` versus `k,v` in cross-attention, and a 2x2 cell misread
**Module:** 4.7 · **Logged:** 2026-09-07 · **Status:** open · **VERIFIED**

**Two misses, one of them contradicting an answer given one question earlier.**

| | Asked | Answered | Correct |
|---|---|---|---|
| Q2 | what changes for cross-attention | "**q from itself** while k, v from external" - correct | |
| Q3 | which of `q,k,v` comes from the positions doing the reading | "k and v from the encoder" | **`q`** |
| Q5 | place both decoder attention layers in the 2x2 | decoder self-attn top-right (correct); unmasked cross-attn **bottom-right** | bottom-**left** |

Q2 *is* the answer to Q3. **Fifth instance** of a fact right under one phrasing and wrong under another in the
same checkpoint (1.2, 3.1, 4.3, 4.5, now 4.7).

The Q5 miss is different in kind - the two axes were kept separate correctly throughout, and the error was
reading the grid. Columns are the mask, rows are the source of `k,v`; unmasked cross-attention is external
*and* unmasked, so bottom-left.

**What helped:** For Q3, quoting Q2 back. For Q5, a sanity check against the task rather than the grid - the
decoder's cross-attention reads the encoder's output and the whole source sentence is available, so there is
nothing to mask, so it cannot be in the masked column. **Verified:** both re-asks correct.

**Not a core gap for Q3** - 4.7.2 already says "The query always comes from the positions doing the reading."
Retrieval, not coverage.

*Core: [4.7.3](../core/section-4-self-attention/4.7-encoder-decoder-cross-attention.md), which now labels the axes explicitly and adds the sanity check.*

---

### W9. Table shape read as lookup output shape
**Module:** 4.8 · **Logged:** 2026-09-08 · **Status:** open · **NOT verified**

**The confusion:** Asked for the shape of `tok_emb` with `idx` of `(4,8)` and `n_embd = 32`, the answer was
`(32, 65)` - neither the table `(65,32)` nor the output `(4,8,32)`. Re-asked, the answer was `(2, 8, 32)`; `B`
is 4 and it was stated in the question.

**`pos_emb` was correct in the same question**, and the reason is instructive: it is indexed with `arange(T)`,
every row in order, so its **output happens to match its table's shape**. `tok_emb` is indexed with a `(B,T)`
grid of arbitrary token ids, so the output keeps those axes and appends the channel one. Getting one right and
one wrong is consistent with reading the table rather than the lookup.

**Also in the same checkpoint:** the position table was described as "indexed by the block_size". `block_size`
is *how many rows*, not what selects one - it is indexed by **position**, which is drill D10's second trap.
Re-ask R2 answered "the position id", correct.

**What helped:** *Partly verified.* A four-line block putting each table next to its own lookup output.

**Trigger:** Checkpoint Q1 and Q2, re-ask R1 still wrong.

*Core: [4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md), "Two tables, indexed differently", added in response to this.*

---

### W10. "Contextualized embedding" for the residual stream
**Module:** 4.8 · **Logged:** 2026-09-08 · **Status:** CLOSED 2026-09-08 - re-tested and passed at 5.4

**The confusion:** Asked what is wrong with calling `x` "the embedding" after three blocks, the answer gave
the *addition of position* as the reason, then on re-ask described `x` as a "contextualized embedding for
token at each position."

That describes the content fairly and keeps the wrong noun. The addition is where the **name** changes; the
**blocks** are why it matters - `x = x + block(x)` three times over means `x` is a running accumulator, and
token-plus-position was only its initial value.

**Why be strict about a standard phrase:** [5.4](../core/section-5-transformer-block/5.4-residual-connections.md)'s
residual is literally `x = x + sublayer(x)`. That line reads as nonsense if `x` is an embedding and correctly
if `x` is a stream. This is the **third of the four named level-confusions**, and Section 5 is where it bites.

**What helped:** *Unknown - not re-verified.*

**Trigger:** Checkpoint Q5, re-ask R3.

**Re-tested at 5.4 and passed.** Checkpoint Q3 there asked it in a new costume - *point at the line of code
that makes the name wrong* - and the answer named `x = x + self.sa(x)` with the reason: a lookup result does
not get rewritten by context; a thing rewritten layer after layer is a stream. Eighth planted re-test, eighth
pass.

*Core: [4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md), "The addition is where the name changes", added in response to this.*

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
- Why the head aggregates `v` and not `x` (4.4.3) ·
  **did not materialize.** Checkpoint Q3 named both the width consequence and the two-roles argument. What
  core was missing was sharper: that aggregating `x` makes **multi-head impossible** (six heads x 384 = 2,304,
  not 384), and that the payload stops being *learnable*. Added.
- The scaling factor depending on `head_size` rather than `T` or `C`, and why (4.5.2) ·
  **MATERIALIZED** - see [[W5]]. The first Section 4 prediction to land, and the second across the whole repo.
- Treating encoder/decoder and self/cross as one axis rather than two (4.7.3) ·
  **did not materialize.** The axes were kept separate throughout - Q2 named the code change for one, Q4 and
  Q6 placed cases correctly, and the error in Q5 was reading the *grid*, not conflating the axes.

**Section 4's predictions finish 1 of 5**, and Section 4 is the section this repo calls the crux. The one that
landed was the `head_size` scale factor ([[W5]]).
- Reproducing the shape walk unaided: `(B,T,C)` -> `(B,T,hs)` -> `(B,T,T)` -> `(B,T,hs)` (4.4.6) ·
  **did not materialize.** Checkpoint Q1 gave `k`, `wei` and `out` all correct at the final settings.

**Section 4's predictions finished 1 of 5**, and the pattern across the repo is worse - see
`trajectory.md`. The real errors in this section were things no prediction named: the attended-to position
supplying two roles ([[W1]]), the 4.2/4.3 boundary ([[W3]]), and the row/column convention ([[W4]]).
