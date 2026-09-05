# Weakness — Section 3: Weighted Aggregation

Concepts from modules **3.1-3.4** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-3-weighted-aggregation/`](../core/section-3-weighted-aggregation/)

---

## Observed weaknesses

*No entries yet — nothing has been taught.*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- **The big one:** reading v1/v2/v3 as three mechanisms rather than one operation written three ways (3.4.5)
- Why `-inf` and not `0` in the mask — `0` would leave the weight *uniform*, not absent (3.4.3)
- The two different zeros: a zero *score* means uniform weight; a zero *after softmax* means excluded (3.4.3)
