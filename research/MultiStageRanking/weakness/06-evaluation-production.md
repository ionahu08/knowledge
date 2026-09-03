# Learning Gaps: Part 06 - Evaluation & Production

**Purpose:** Track concepts and skills that are hard to grasp or need repeated explanation.

---

## Tracked Gaps

### Inverse propensity weighting

**The confusion:** not demonstrated. The user asked the question that produced the full
derivation (two-video example, propensity logging, variance, support limit) and read it, then
declined the checkpoint question on it.

**What helped:** not yet tested. The material is in core 6.1 under "IPW, worked on two items".

**Status:** open by the user's choice - "log this as my weakness since I don't have time to dig
into it for now. Will circle back to this later." A priority call, not a demonstration of not
understanding.

---

### The second half of a two-part question gets dropped

**The confusion:** three occurrences, all the same shape. The diagnosis half is answered well and
the action half is not answered at all.

```
6.1 checkpoint Q1   "...and what would you need to know before agreeing?"
                    -> "I don't know what we need to know"
6.1 checkpoint Q3   "...and what data would let you get around it?"
                    -> "I am not sure"
6.1.1 checkpoint Q3 "...and what would they need in order to get around it?"
                    -> not addressed
```

Two possible causes, and they need different responses:
- a knowledge gap about the remedies themselves
- the second half absorbing no effort once the first half is written

**The discriminating test:** ask the remedy half on its own, with no diagnosis half to absorb the
effort. If it is answered, the cause is the question shape. If not, the cause is the remedies.

**What helped:** not yet resolved. Test not yet run at time of writing.

**Status:** in-progress

---

### Cross-domain transfer - improving

**The confusion:** `weakness/05` records two failures at transferring a concept to a new domain
(job recommendations not attempted; e-commerce dropping creator diversity rather than renaming it
to brand).

**What helped:** the spam-filter question in the 6.1.1 checkpoint was transferred correctly and
in full, to a domain that had not been worked as an example. The structure was identified without
prompting: labels come from user behaviour, blocked messages are unseen, so blocked messages have
no labels.

The difference from the Section 5 failures is that this question named a mechanism to transfer
rather than a metric. The useful prompt is "what decision produced this data", not "does this
concept apply here".

**Status:** improving - one clean transfer against two earlier failures. Keep testing.

---

### Reasoning stops one step before the deciding number

**The confusion:** the setup is correct, the number is not computed, and a qualitative word does
work that only the arithmetic can do. Two occurrences in the 6.1.2 checkpoint.

```
Q1  nDCG for two models. Both expressions written correctly, neither evaluated.
    Conclusion: "the numerator of A is slightly larger than B".
    Actual: 0.850 vs 0.693. A 22.6% gap in the numerator, 0.157 in nDCG.
    Cost: "slightly" supports "both 0.85 could be rounding". The number does not.

Q3  Recall flat while a cold-start fix shipped. Right action (break out by
    segment), but no arithmetic on what a segment gain does to the overall
    number. 0.10 x 20 = 2 points is the whole answer, and it was taught two
    messages earlier.
```

**This is the Section 5 pattern at one level up.** `weakness/05` records "stopping short of the
demonstration", which improved on direct arithmetic requests after being named. It now appears
where the arithmetic is not requested but is required to reach the conclusion.

**What helped:** in Section 5, naming the habit rather than re-teaching the concept. Nothing is
misunderstood here - both setups were right.

**The check to build:** after writing an expression, evaluate it before drawing any conclusion
from it. A comparative word ("slightly", "much", "roughly the same") standing where a number
belongs is the signal.

**Third occurrence, 6.1.3 Q1.** A fraud model at 1% prevalence, 70% recall and FPR 0.08. Both
critiques of the team's claim were correct and no number was produced. TP = 3,500, FP = 39,600,
precision 8.1%. "FPR is only 8%" and "we wrongly block 39,600 customers a day" are the same fact;
only the second ends the discussion.

**Status:** in-progress

---

### A rule applied outside the conditions that make it true

**The confusion:** "use PR-AUC on imbalanced data" is a statement about **production** prevalence.
Asked about an eval set built by keeping all positives and sampling 1 in 50 of the negatives, the
answer was that PR-AUC is the trustworthy number. The sampling had removed the imbalance - the
eval set is now roughly 50% positive - so the rule's premise was gone and the correct answer is
ROC-AUC.

**What makes this different from not knowing the rule:** the rule was known and correctly stated.
What was not checked was whether its condition still held.

**And the evidence for the right answer was in the same paragraph.** The answer ended with "if
positives are majority, PR-AUC would not be trustful because even if my model just guess all value
as positives, both precision and recall are still high" - which is correct, and which combined
with "this eval set was just made 50% positive" gives the opposite conclusion. Both pieces were
present and were joined the wrong way round.

**This is the fourth occurrence of the shape recorded in `weakness/05`:** a fact stated correctly
in one place and not connected to the question it answers.

**The check to build:** before applying a conditional rule, say the condition out loud and test it
against the specific case. "PR-AUC for imbalanced data - is this data still imbalanced?"

**Status:** in-progress

---

### Two mechanisms inside one metric get fused

**The confusion:** nDCG's discounting and its normalization solve different problems, and the
checkpoint answer attributed the cap-confound fix to discounting. Stated as "why engagements
won't impact it is because ... the ordering is more important."

Only the division by Ideal DCG removes the differing-cap problem. Discounting fixes a different
thing - that Precision@K cannot tell an early hit from a late one.

**What helped:** showing DCG *without* normalization for two users, where 1.631 against 2.949 is
still confounded, so discounting alone visibly removes none of the problem.

**This is level confusion in its structural form**, the second recurring shape in
`trajectory.md`. Two operations inside one formula, each fixing a different failure.

**Status:** in-progress

---

### Calibration reporting and correction (6.1.4 Steps 6-8)

**Deferred by the user's choice**, 2026-09-03: "these steps are too difficult and detailed at this
moment, I will circle back to them later."

Covered and not tested:
```
Step 6   RIG and normalized entropy; Brier score
Step 7   reliability diagram; Expected Calibration Error
Step 8   pos_weight breaking calibration deliberately; recalibration with
         Platt scaling and isotonic regression
```

**Consistent with core's own ranking.** Core 6.1 already lists the reliability diagram, ECE, Brier
and RIG as Peripheral - names for things understood from log loss. Step 8 is Supporting, not
Central.

**What was taught and is not deferred (6.1.4 Steps 1-5):** every metric before this subsection uses
only the order, so a strictly increasing rescale of the scores changes none of them; the blend in
Part 4.5 uses scores as numbers, so an uncalibrated head can reverse the ranking while its own AUC
is unchanged; log loss is the metric that uses the values; log loss is a proper scoring rule, so it
is minimized only at the true probability; log loss decreases for two different reasons, so AUC
must be reported next to it.

**Status:** open by the user's choice. Do not re-ask unless requested.

---

**Entry format for new gaps:**
```markdown
### <concept name>

**The confusion:** <what was hard or counterintuitive>

**What helped:** <explanation, analogy, code example, or approach that clicked>

**Status:** [in-progress | resolved]
```

---

*Last updated: 2026-09-02*
