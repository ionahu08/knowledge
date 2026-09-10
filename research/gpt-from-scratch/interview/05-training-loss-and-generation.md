# Group 5 - Training, loss & generation

**[Contents](00-TOC.md)** - prev: [Group 4 - Architecture families](04-architecture-families.md) - next: [Group 6 - Cost, systems & what changed](06-cost-and-systems.md)

*12 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 5.1 `[Y]` What do the final linear + softmax do?

**Status:** unanswered

## 5.2 `[Y]` What loss is used? Why cross-entropy with softmax?

**Status:** unanswered

## 5.3 `[+1]` Logits vs probabilities - what is the difference, and where does it bite?

**Status:** unanswered

## 5.4 `[+1] [EDIT] [CUT]` What loss should an untrained model print, and why is that the best debugging check you have?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

> *EDIT: anchored on `ln(V)` as a derivation, not on 4.1744 as a fact. At V = 50,257 it is 10.83.*

**Status:** unanswered

## 5.5 `[+1] [CUT]` What does perplexity mean, and why is a perplexity number meaningless on its own?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

**Status:** unanswered

## 5.6 `[+2]` Softmax numerical stability - and why does `cross_entropy` take logits rather than probabilities?

**Status:** unanswered

## 5.7 `[Y] [!]` What are the standard training hyperparameters and tricks for a Transformer?

**Status:** unanswered

## 5.8 `[Y] [EDIT]` What is the core difference between training and inference for a decoder? What are the output shapes, and why is inference slower?

> *EDIT: the learner's questions 29 and 31 merged.*

**Status:** unanswered

## 5.9 `[Y] [EDIT]` What is teacher forcing? What is autoregressive training, and how is it done efficiently?

> *EDIT: framed as a vocabulary bridge - the mechanism is already known; only the name is new.*

**Status:** unanswered

## 5.10 `[Y] [EDIT]` How does the KV cache work? Why cache K and V but not Q?

> *EDIT: MOVED IN SCOPE. Derivable from "256 computed, 1 used, 255 discarded".*

**Status:** unanswered

## 5.11 `[Y] [EDIT]` What sampling strategies do you use in production?

> *EDIT: MOVED IN SCOPE. Temperature is one line in `generate`; top-k two; top-p three.*

**Status:** unanswered

## 5.12 `[+2] [CUT]` Padding masks - why mask padding rather than zero it, and what does softmax return when an entire row is `-inf`?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

**Status:** unanswered
