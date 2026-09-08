# Weakness — Section 5: The Transformer Block

Concepts from modules **5.1-5.6** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-5-transformer-block/`](../core/section-5-transformer-block/)

---

## Observed weaknesses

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
- `x` as the residual stream rather than 'the embedding' after layer 1 (4.8.2, 5.4.2)
- Residuals and LayerNorm as optimization fixes, not expressiveness gains (5.3.4) ·
  **half materialized.** Checkpoint Q5 gave the optimization half correctly and unprompted; Q4 skipped the
  expressiveness half entirely and asked for the mathematics instead. Re-ask R2 answered "they represent the
  same". Core also lacked the *reason* - that a plain block can approximate `x + f(x)` because the MLP is a
  universal approximator - which has been added.
