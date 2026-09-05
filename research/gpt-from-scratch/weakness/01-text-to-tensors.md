# Weakness — Section 1: From Text to Tensors

Concepts from modules **1.1-1.4** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-1-text-to-tensors/`](../core/section-1-text-to-tensors/)

---

## Observed weaknesses

*No entries yet — nothing has been taught.*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- `B` vs `T` — both look like tensor rows; only one carries communication (1.4.5)
- Why one chunk of `T+1` characters is `T` examples and not one (1.4.2)
- Assuming the tokenizer is learned. It is a fixed lookup table built before training (1.2.1)
