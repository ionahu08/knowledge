# Group 4 - Architecture families

**[Contents](00-TOC.md)** - prev: [Group 3 - The block](03-the-block.md) - next: [Group 5 - Training, loss & generation](05-training-loss-and-generation.md)

*7 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 4.1 `[Y] [EDIT]` What is the purpose of the causal mask? How is it implemented?

> *EDIT: absorbs the packing motivation - why `T+1` tokens give `T` examples, and why that forces the mask.*

**Status:** unanswered

## 4.2 `[Y]` How does cross-attention work?

**Status:** unanswered

## 4.3 `[+2]` Cross-attention shapes: with source length `S` and target length `T`, what is the score matrix, and is it square?

**Status:** unanswered

## 4.4 `[+1] [EDIT]` Is BERT an encoder? Is CLIP's text tower an encoder?

> *EDIT: reframed from a terminology essay into two concrete cases.*

**Status:** unanswered

## 4.5 `[Y]` How is decoder-only derived from the original Transformer?

**Status:** unanswered

## 4.6 `[Y] [!]` What advantages does the Transformer have over LSTM/RNN?

> *Zero coverage of RNN/LSTM anywhere in core or qa.*

**Status:** unanswered

## 4.7 `[Y] [!]` Where can a Transformer be parallelized?

> *Meaningless without the RNN contrast, which has no material.*

**Status:** unanswered

