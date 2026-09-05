# Weakness — Section 4: Self-Attention

Concepts from modules **4.1-4.8** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-4-self-attention/`](../core/section-4-self-attention/)

---

## Observed weaknesses

*No entries yet — nothing has been taught.*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- `n_embd` vs `head_size` — the residual stream is wide, a head works in a narrow slice (4.2.3)
- Why the head aggregates `v` and not `x` (4.4.3)
- The scaling factor depending on `head_size` rather than `T` or `C`, and why (4.5.2)
- Treating encoder/decoder and self/cross as one axis rather than two (4.7.3)
- Reproducing the shape walk unaided: `(B,T,C)` -> `(B,T,hs)` -> `(B,T,T)` -> `(B,T,hs)` (4.4.6)
