# Weakness — Section 5: The Transformer Block

Concepts from modules **5.1-5.6** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-5-transformer-block/`](../core/section-5-transformer-block/)

---

## Observed weaknesses

*No entries yet — nothing has been taught.*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- Communication vs computation — which sublayer moves information *between* positions (5.2.3)
- That multi-head is a re-partition of the same parameters, not extra capacity (5.1.2, 6.3.2)
- `x` as the residual stream rather than 'the embedding' after layer 1 (4.8.2, 5.4.2)
- Residuals and LayerNorm as optimization fixes, not expressiveness gains (5.3.4)
