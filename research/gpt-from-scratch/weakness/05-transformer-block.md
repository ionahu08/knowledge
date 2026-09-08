# Weakness — Section 5: The Transformer Block

Concepts from modules **5.1-5.6** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-5-transformer-block/`](../core/section-5-transformer-block/)

---

## Observed weaknesses

*Section 5 is taught end to end (5.1-5.6, 2026-09-08). **5.3 and 5.4 can close; 5.1, 5.2, 5.5 and 5.6 are open** - D7, D8 and D9 unwritten, and 5.6 has two unverified items.*

*From the 5.1 checkpoint, 2026-09-08. **6 of 6 correct on everything gradeable - the second clean checkpoint
in the repo, after 3.3.** 5.1 still cannot close: drill D7 is unwritten.*

*5.2 added the first two weakness entries for this section.*

*From 5.1, no re-teaching was needed. Two things worth recording anyway:*

- **The learner's Q4 answer was more complete than core's**, giving three consequences of using a plain
  Python list (not in `.parameters()`, not moved by `.to()`, not in `state_dict`) where core gave one, and
  connecting `nn.ModuleList` to `register_buffer` as the same registration family. Written into
  [5.1.1](../core/section-5-transformer-block/5.1-multi-head-attention.md) and cited to them. Third
  unprompted cross-module link - see `trajectory.md`.
- **A core defect was found by grading against the arithmetic**: 5.1.5 claimed multi-head costs "essentially
  the same parameter count". The `q`/`k`/`v` half is *exactly* equal; `proj` is new and adds ~33% at both
  scales. Corrected in [5.1.2](../core/section-5-transformer-block/5.1-multi-head-attention.md).

---

### W1. `T` used where `n_embd` was meant
**Module:** 5.2 · **Logged:** 2026-09-08 · **Status:** open · **VERIFIED**

**The confusion:** Asked for the feedforward's share of a block's parameters, the answer was `(T * 4T) * 2`.
The **structure** is right - two matrices, `n x 4n` and `4n x n` - and the symbol is wrong. `T` is sequence
length (256); the width is `n_embd` (384). **`T` does not appear in the feedforward at all**, since
`nn.Linear` sees only the last dimension.

**Same family as Section 2 [[W1]] and Section 4 [[W5]]** - `C`, `head_size`, `n_embd` and now `T` being used
for one another. This is the widths-versus-counts confusion, and it is the most persistent thing in the repo.

**What helped:** A two-row table putting `T` and `n_embd` side by side with both their meaning and their value.
**Verified:** re-ask R3 answered `n_embd`.

**Also in this checkpoint, and self-corrected:** Q1 gave the second `Linear` as `(384*4, 4)`; Q2 one question
later gave its output as `(B,N,384)`. Sixth checkpoint containing its own correction.

*Core: [5.2.3](../core/section-5-transformer-block/5.2-feedforward.md), which now states that `T` never appears here.*

---

### W2. Abstract vocabulary in teaching - learner feedback
**Module:** 5.2 · **Logged:** 2026-09-08 · **Status:** closed - core cleaned · **about my language, not the learner's understanding**

**What was said:** *"don't use words like 'routing' 'payload' in sentence 'It is that the nonlinearity sits in
the routing and never touches the payload.' too abstract for me to understand"*

Correct, and it violates the repo's own Plain Language rule - a technical term earns its place by replacing a
sentence; a metaphor only carries tone and should be cut. Neither word was ever defined.

**The same sentence, without them:**

```
softmax   decides HOW MUCH of each position to take
          it never changes the numbers being taken
ReLU      changes the numbers
```

**Core carried the same words 13 times** - "payload" in 3.3, 4.1 and 4.4, "routing" in 3.1 - all undefined.
All replaced with concrete phrasing: *what gets aggregated*, *what actually flows*, *what the head
contributes*, *the weighted sum*. `qa/` was left alone, being append-only.

**The general rule for this repo**, now in `trajectory.md`: before using a metaphor, check whether a plain
phrase of the same length exists. If it does, the metaphor is decoration.

*Core: 3.1, 3.3, 4.1, 4.4 - all cleaned 2026-09-08.*

---

### W3. Index bound at the **lower** end - the first time
**Module:** 5.3 · **Logged:** 2026-09-08 · **Status:** open · **VERIFIED**

**The confusion:** Asked which positions position 7 reads at `T = 8`, the answer was "positions between 1 and
7". It is **0 to 7** - position 0 is in everyone's past.

**This invalidates a recorded claim.** `trajectory.md` said index-bound slips always land on the *upper* end,
and that "the lower end has been right every time". Five occurrences in, that is no longer true. **Both ends
need checking**, and the file has been corrected.

**What helped:** Naming the range with both endpoints explicitly in the re-ask. **Verified:** R1 answered
"0 to 7".

**Trigger:** Checkpoint Q2.

*Core: [5.3.2](../core/section-5-transformer-block/5.3-the-block-and-depth.md)*

---

### W4. A ladder rung read as one change - and core made the same error
**Module:** 5.4 · **Logged:** 2026-09-08 · **Status:** open · **VERIFIED**

**The confusion:** Asked to name the three changes sharing credit for `2.24 -> 2.08`, the answer listed the
build's history - attention, then the feedforward, then "residual connection + LayerNorm". The rung bundles
**residuals, the two projections, and the 4x widening**, and LayerNorm is the *next* rung.

**I made the same mistake, in core, an hour earlier.** While teaching 5.3 I wrote "residuals alone move
2.24 -> 2.08", which contradicted both 5.4.4 ("arrive together") and 6.2.1, whose row 5 reads "blocks,
residuals, 4x feedforward". Caught by re-reading 5.4 before teaching it, and fixed the same day.

**So this is a property of the material, not the reader.** A ladder of single numbers makes every rung look
like one change, and rung 5 is the one where it is not.

**What helped:** Listing the three items and naming LayerNorm as the *next* rung explicitly. **Verified:**
re-ask R1 correct.

**Trigger:** Checkpoint Q4, and my own core edit the same day.

*Core: [5.4.4](../core/section-5-transformer-block/5.4-residual-connections.md); [5.3.4](../core/section-5-transformer-block/5.3-the-block-and-depth.md) corrected.*

---

### W5. In-block projections confused with `lm_head`
**Module:** 5.4 · **Logged:** 2026-09-08 · **Status:** open · **VERIFIED**

**The confusion:** Asked what `proj` and the feedforward's last `Linear` project into, the answer was "a
probability distribution across all vocabulary". Two errors in one sentence:

- **Wrong layer.** Both output `n_embd` = 384, back into the residual stream. Only `lm_head`, once and outside
  the blocks, emits `vocab_size`. Nothing inside a block touches 65.
- **Wrong object.** `lm_head` produces **logits**, not probabilities - 4.1's scores-versus-weights distinction
  recurring, and the same trap as masking with `0` instead of `-inf`.

**What helped:** A three-row table of widths with a destination column. Widths have been the reliable form for
this learner throughout. **Verified:** re-asks R2 and R3 both correct.

**Trigger:** Checkpoint Q6.

*Core: [5.4.2](../core/section-5-transformer-block/5.4-residual-connections.md), the width table, added in response to this.*

---

### W6. Core miscounted the LayerNorms
**Module:** 5.5 · **Logged:** 2026-09-08 · **Status:** closed - fixed · **core defect, not a learner one**

**The defect:** 5.5.5 read *"Three per block-stack, plus one at the end"*, which counts `ln_f` twice. The
correct count is `2 per block x 6 blocks + ln_f = 13`, and 9,984 parameters. **Checkpoint Q6 was answered
correctly** - the learner had it right and core did not.

**How it was found:** counting the prose against the code before teaching. The parameter figures in the same
module were already right and agree with 6.3; only the sentence was wrong. Fourth instance of a core defect
that a checkpoint could not surface, because a checkpoint tests the learner.

**Also in this checkpoint, and not worth its own entry:** Q5 asked what post-norm does to the gradient path
and got the right *observation* - "it will transform for both residual stream and the sublayer" - without the
consequence, that no route from the loss to layer 1 passes through zero Jacobians any more. Resolved on one
re-ask. Core stated only that pre-norm "stays clean" and never showed the two Jacobian products side by side;
it does now.

And Q2 wrote `LayerNorm(x)` for both sublayers where the code has **two distinct instances**, `self.ln1` and
`self.ln2`, 768 parameters each. D9's second trap; core listed both without saying they are distinct.

*Core: [5.5.4](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md), [5.5.5](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md), both corrected with a dated note.*

---

### W7. Dropout's scaling direction, wrong twice
**Module:** 5.6 · **Logged:** 2026-09-08 · **Status:** open · **NOT verified**

**The confusion:** Q1 said the survivors are scaled "to avoid the values inflating high"; re-ask R1 computed
`4.0 x 0.8 = 3.2`. The correct operation is `4.0 / 0.8 = 5.0` - **the scaling goes up.**

**The diagnosis is precise, and useful:** `0.8` is the **2014 test-time factor**. Original dropout scaled at
*test* time by `(1-p)`; inverted dropout moved the scaling to *train* time and flipped it to a division. So
the answer had the right number applied in the wrong operation and the wrong mode.

**What helped:** *Not verified - R1 was still wrong.* The argument given was the sanity check: dropout already
removes magnitude by zeroing 20%; shrinking the survivors as well would lose it twice over, so it must
increase. Plus the expectation arithmetic - `0.8 x 1.25 x 7.50 = 7.50` matches eval, while `0.8 x 7.50 = 6.00`
does not.

**Trigger:** Checkpoint Q1, re-ask R1.

**Also unresolved in the same checkpoint:** Q5 said the loss reported without `model.eval()` is too *low*. It
is too **high** - a fifth of the activations are destroyed while measuring, so the model predicts worse. R2
came back correct.

**And R3** put LayerNorm "before/within" the sublayer and dropout "after (outside)". The boundary is right and
the module wall is inverted: `ln1`/`ln2` are called in `Block.forward`, *outside* the sublayer; dropout is the
sublayer's own last line, *inside*. That distinction is what D9 versus D7/D8 tests.

*Core: [5.6.1](../core/section-5-transformer-block/5.6-dropout.md), [5.6.2](../core/section-5-transformer-block/5.6-dropout.md), [5.6.4](../core/section-5-transformer-block/5.6-dropout.md).*

---

### W8. Core said 100x where the ratio is 255x
**Module:** 5.6 · **Logged:** 2026-09-08 · **Status:** closed - fixed · **core defect**

**The defect:** 5.6.3 said the enlarged model is "roughly 100x larger". Computed with the formula that
reproduces 6.3's exact `10,788,929`:

```
small   n_embd 32,  3 blocks     42,369
final   n_embd 384, 6 blocks 10,788,929      255x
```

The rule of thumb `n_layer x 12 x n_embd^2` gives 288x, same order. The understatement was by a factor of two
and a half, and it **weakened** the argument the paragraph was making.

**Why the grep rule missed it.** `grep -rn "2.06" core/` had already worked that morning, but this is a
**derived claim, not a repeated constant** - "100x" appears nowhere else, so there is nothing to compare it
against. **The check that catches this class: recompute any ratio the prose asserts.** Added as an obligation.

**Also:** 5.6.4 said dropout is "the **first** component" that is mode-dependent, implying others follow. It
is the **only** one, per 2.4.4's registration table. Corrected.

*Core: [5.6.3](../core/section-5-transformer-block/5.6-dropout.md), [5.6.4](../core/section-5-transformer-block/5.6-dropout.md), both with dated notes.*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- Communication vs computation - which sublayer moves information *between* positions (5.2.3) ·
  **did not materialize.** Checkpoint Q3 and Q4 were both correct, and Q3 was a planted re-test of 4.2's
  per-position fact - which had taken three passes there and came back clean here in feedforward costume.
- That multi-head is a re-partition of the same parameters, not extra capacity (5.1.2, 6.3.2) ·
  **did not materialize** - checkpoint Q2 answered "exactly the same" and Q3 named the added projection
  unprompted. **Core itself held the looser version**, saying the layer costs "essentially the same"; the
  learner's answer was the more precise one.
- `x` as the residual stream rather than 'the embedding' after layer 1 (4.8.2, 5.4.2) ·
  **did not materialize here, and this was the flagged re-test.** Section 4 [[W10]] logged the confusion at
  4.8 ("contextualized embedding") *unverified*, and flagged 5.4 as the module to re-test it in. Checkpoint Q3
  asked it in the new costume - point at the line of code that makes the name wrong - and the answer named
  `x = x + self.sa(x)` with the reason. **Section 4 W10 can be closed.**
- Residuals and LayerNorm as optimization fixes, not expressiveness gains (5.3.4) ·
  **half materialized.** Checkpoint Q5 gave the optimization half correctly and unprompted; Q4 skipped the
  expressiveness half entirely and asked for the mathematics instead. Re-ask R2 answered "they represent the
  same". Core also lacked the *reason* - that a plain block can approximate `x + f(x)` because the MLP is a
  universal approximator - which has been added.
