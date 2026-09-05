# Weakness — Section 2: The Bigram Baseline

Concepts from modules **2.1-2.4** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-2-bigram-baseline/`](../core/section-2-bigram-baseline/)

---

## Observed weaknesses

*No entries yet — nothing has been taught.*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- Why `view(B*T, C)` is legitimate — it is a framework convention, not a modelling claim (2.2.2)
- 4.1744 as *derived* rather than measured, and why the observed 4.87 is higher (2.2.3)
- Reading `nn.Embedding` as a matrix multiply rather than a row lookup (2.1.2)
