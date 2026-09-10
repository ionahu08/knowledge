# Group 7 - Code traps, attached to the drills

**[Contents](00-TOC.md)** - prev: [Group 6 - Cost, systems & what changed](06-cost-and-systems.md) - next: [Drills](08-drills.md)

*5 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 7.1 `[+1] [CUT]` Why `k.transpose(-2,-1)` and not `k.T`?

> **CUT 2026-09-10, the learner's call.** API trivia, and 30 seconds while writing drill D6. Core carries the dated correction: `.T` **raises**, it does not silently miscompute. Kept for reference; **not for review.**

> *Reviewer: API trivia. Kept because core carries a dated correction - `.T` RAISES, it does not silently miscompute - and it is D6's first trap.*

**Status:** unanswered

## 7.2 `[+1] [CUT]` Why `softmax(dim=-1)` and not `dim=1`?

> **CUT 2026-09-10, the learner's call.** Folded back into the softmax question in Group 2, where it is carried as an open probe. Kept for reference; **not for review.**

> *Reviewer: API trivia, 30 seconds while writing D6.*

**Status:** unanswered

## 7.3 `[+1] [EDIT] [CUT]` Why is `tril` a buffer rather than a parameter?

> **CUT 2026-09-10, the learner's call.** Deprioritised on interview frequency with a dated interview close. Kept for reference; **not for review.**

> *EDIT: sits next to the drills, where it is a real PyTorch question.*

**Status:** unanswered

## 7.4 `[+1] [CUT]` Why mask with `-inf` rather than `0`?

> **CUT 2026-09-10, the learner's call.** Redundant - answered in the softmax question in Group 2: `exp(-inf) = 0` gives exactly no contribution, `exp(0) = 1` gives a positive weight. Kept for reference; **not for review.**

**Status:** unanswered

## 7.5 `[+1] [CUT]` What is the difference between a parameter and an activation, and which does dropout zero?

> **CUT 2026-09-10, the learner's call.** Redundant - duplicates the inverted-dropout question in Group 3, which owns the parameter-versus-activation distinction. Kept for reference; **not for review.**

> *Reviewer: duplicates the inverted-dropout question.*

**Status:** unanswered
