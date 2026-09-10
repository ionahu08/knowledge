# Group 3 - The block

**[Contents](00-TOC.md)** - prev: [Group 2 - Attention](02-attention.md) - next: [Group 4 - Architecture families](04-architecture-families.md)

*14 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 3.1 `[Y]` What does the FFN do? What activation does it use? Pros and cons

**Status:** unanswered

## 3.2 `[Y]` Why residual connections?

**Status:** unanswered

## 3.3 `[Y]` What is BatchNorm? What are its pros and cons?

**Status:** unanswered

## 3.4 `[Y] [EDIT]` Why LayerNorm not BatchNorm? Concrete difference? How has LayerNorm evolved?

> *EDIT: "evolution" now explicitly means RMSNorm.*

**Status:** unanswered

## 3.5 `[Y]` What does "context-aware representation" mean?

**Status:** unanswered

## 3.6 `[+1] [EDIT]` Softmax is already nonlinear - so why is the FFN needed at all?

> *EDIT: target answer named - the convex-hull argument.*

**Status:** unanswered

## 3.7 `[+1] [CUT]` What fraction of a block's parameters are FFN versus attention?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

**Status:** unanswered

## 3.8 `[+1] [CUT]` Are residuals and LayerNorm expressiveness gains or optimization fixes?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

**Status:** unanswered

## 3.9 `[+1] [EDIT] [CUT]` What does depth buy? At layer 1 and at layer 6, position 255 reads how many positions?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

> *EDIT: reframed from a prose question into a shape question.*

**Status:** unanswered

## 3.10 `[+1] [CUT]` Why does LayerNorm have learned `gamma` and `beta`? What are their shapes?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

**Status:** unanswered

## 3.11 `[+1] [EDIT] [CUT]` Pre-norm vs post-norm - what does each do to the gradient path?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

> *EDIT: target answer is the arithmetic, not the conclusion.*

**Status:** unanswered

## 3.12 `[+1] [REVIEW]` Where exactly do LayerNorm and Dropout sit in a block?

> *Flagged by the learner for repeat review. Reviewer wanted this demoted to drill D9; kept as a question, and it is also D9.*

**Status:** unanswered

## 3.13 `[+1]` Inverted dropout - what is scaled, by how much, and why "inverted"?

> **Absorbs a cut question from Group 7:** the difference between a parameter and an activation, and which of
> the two dropout zeros. Cover it here.

**Status:** unanswered

## 3.14 `[+1] [CUT]` Which sublayer moves information between positions, and which does not?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

**Status:** unanswered
