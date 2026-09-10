# Group 4 - Architecture families

**[Contents](00-TOC.md)** - prev: [Group 3 - The block](03-the-block.md) - next: [Group 5 - Training, loss & generation](05-training-loss-and-generation.md)

*11 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 4.1 `[Y] [EDIT]` What is the purpose of the causal mask? How is it implemented?

> *EDIT: absorbs the packing motivation - why `T+1` tokens give `T` examples, and why that forces the mask.*

**Status:** unanswered

## 4.2 `[Y]` How does cross-attention work?

**Status:** unanswered

## 4.3 `[+2]` Cross-attention shapes: with source length `S` and target length `T`, what is the score matrix, and is it square?

**Status:** unanswered

## 4.4 `[+1] [EDIT] [CUT]` Remove the causal mask and train. What function does the model learn, and would validation loss catch it?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

**Status:** unanswered

## 4.5 `[+2] [CUT]` How would you know your causal mask was broken?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

> *Symptom-first version of the previous question.*

**Status:** unanswered

## 4.6 `[+1] [CUT]` Encoder/decoder and self/cross are two independent axes. Place four cases in the grid

> **CUT 2026-09-10, the learner's call.** Redundant - answered in the three-types-of-attention question in Group 2, including the four-cell grid. Kept for reference; **not for review.**

**Status:** unanswered

## 4.7 `[+1] [EDIT]` Is BERT an encoder? Is CLIP's text tower an encoder?

> *EDIT: reframed from a terminology essay into two concrete cases.*

**Status:** unanswered

## 4.8 `[Y]` How is decoder-only derived from the original Transformer?

**Status:** unanswered

## 4.9 `[Y] [!]` What advantages does the Transformer have over LSTM/RNN?

> *Zero coverage of RNN/LSTM anywhere in core or qa.*

**Status:** unanswered

## 4.10 `[Y] [!]` Where can a Transformer be parallelized?

> *Meaningless without the RNN contrast, which has no material.*

**Status:** unanswered

## 4.11 `[+2] [!] [CUT]` The RNN/LSTM contrast - how they differ mechanically

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

> *The material the previous two questions both need and neither has.*

**Status:** unanswered
