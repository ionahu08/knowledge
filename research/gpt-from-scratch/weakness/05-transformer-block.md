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

*No re-teaching was needed, so there are no weakness entries yet. Two things worth recording anyway:*

- **The learner's Q4 answer was more complete than core's**, giving three consequences of using a plain
  Python list (not in `.parameters()`, not moved by `.to()`, not in `state_dict`) where core gave one, and
  connecting `nn.ModuleList` to `register_buffer` as the same registration family. Written into
  [5.1.1](../core/section-5-transformer-block/5.1-multi-head-attention.md) and cited to them. Third
  unprompted cross-module link - see `trajectory.md`.
- **A core defect was found by grading against the arithmetic**: 5.1.5 claimed multi-head costs "essentially
  the same parameter count". The `q`/`k`/`v` half is *exactly* equal; `proj` is new and adds ~33% at both
  scales. Corrected in [5.1.2](../core/section-5-transformer-block/5.1-multi-head-attention.md).

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- Communication vs computation — which sublayer moves information *between* positions (5.2.3)
- That multi-head is a re-partition of the same parameters, not extra capacity (5.1.2, 6.3.2) ·
  **did not materialize** - checkpoint Q2 answered "exactly the same" and Q3 named the added projection
  unprompted. **Core itself held the looser version**, saying the layer costs "essentially the same"; the
  learner's answer was the more precise one.
- `x` as the residual stream rather than 'the embedding' after layer 1 (4.8.2, 5.4.2)
- Residuals and LayerNorm as optimization fixes, not expressiveness gains (5.3.4)
