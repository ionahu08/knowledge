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

**Fourth occurrence, 6.1.5 Q2.** "What do you tell them, and what would you measure?" The
measurement half was answered correctly (catalog coverage, right direction). The "what do you tell
them" half was not answered, and it was the half that decides whether the project is cancelled.

**The discriminating test was proposed and never run** - the user moved on rather than answering
the remedy-only follow-up. But 6.1.5 Q2 supplies the evidence anyway, and it points away from a
knowledge gap:

```
the missing-label mechanism was explained correctly in the 6.1.1 checkpoint Q1
the same mechanism transferred correctly to the spam-filter question
the same mechanism was NOT retrieved when the question was framed as
    "why does the popularity baseline score well?"
```

So the knowledge is present and articulable. What failed is retrieval under a different surface
form, which makes this an instance of the `weakness/05` reframing pattern rather than a separate
gap. The two entries should be read together.

**Response:** do not re-teach. Connect the answer the user already gave to the question that did
not retrieve it.

**Fifth occurrence, 6.2.1 Q3.** The question named three reasons and asked about each. Two were
addressed correctly. The third, delayed metrics, was not mentioned. It had been taught two messages
earlier and is not conceptually harder than the other two.

**The shape is stable across five instances.** The answered part is correct, and one requested part
receives nothing at all - not a wrong answer, not "not sure", nothing. That distinguishes it from a
knowledge gap, because "not sure" is this user's normal and reliable response when they do not know
something. They use it readily.

**Sixth occurrence, 6.3 Q3.** "Which do you pick and why? Then: which is easier to approve, and
why is that a problem?" The choice and its reasoning were correct. The approval half received
nothing.

**The check proposed after the fifth occurrence did not work.** The user had been told, one
checkpoint earlier, to count what the question asked for against what the answer contains. It
recurred immediately.

**Changing the instruction is the wrong lever. Change the question format instead.** From 6.4
onward, number the parts explicitly inside the question, so the structure is visible in the prompt
rather than something the reader reconstructs. This moves the work from the user to the question,
which is where it belongs after six failures of the other approach.

**The numbering worked, at the level it was applied.** In 6.4 and 6.5 every numbered part was
addressed, including one answered "not sure" rather than skipped silently - which is an answer and
a useful one.

**It failed one level down.** 6.5 Q3(1) read "What breaks, and why does no monitor catch it?" - two
questions inside one numbered part. The first was answered and the second was not.

**Refined fix, from 6.6 onward: one question per numbered part, no sub-clauses.** Not "(1) What
breaks, and why does no monitor catch it?" but "(1) What breaks? (2) Why does no monitor catch
it?". The failure tracks the grammar, not the content, so the remedy is grammatical.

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

**Update 2026-09-16:** the user raised recalibration during review (R01 entries 8 and 9). Taught: what calibration does (a separate mapping after the head), the prior-correction formula for downsampling and pos_weight, Platt, isotonic, how to check, and refit after every retrain. Core 6.1 "How to calibrate a head" now holds it. Not taught: RIG/NE, Brier, ECE (Steps 6-7). Untested.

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

### Offline significance is cheap, and it addresses the wrong risk

**The confusion:** given a statistically significant offline difference (0.004 mean nDCG, p <
0.001, 100,000 users), the answer was "not sure". The instinct offered was to look per user.

**The point missed:** at 100,000 users a difference of 0.002 is still significant, so essentially
any real difference clears the bar. A p-value rules out random noise, and random noise was never
the offline risk. The offline risk is the missing-label bias, which makes both models wrong in the
same direction by an unknown amount, and no confidence interval measures bias.

**Why this is worth its own entry:** the mechanics of the interval were taught and were not the
gap. The gap is the conclusion built on them - "very small variance, very large bias" - which
inverts the usual instinct that a significant result is a strong result. Segment analysis, the
answer that was offered, addresses where a change happened and not whether the estimate is biased.

**Status:** in-progress, one occurrence

---

### Failure modes of two designs get swapped

**The confusion:** asked what a score-fusion retrieval design assumes, the answer named
deduplication and overlap. Those are quota-merge failures. In fusion every source scores every
candidate, each candidate has one final score, and dedup does not arise.

The fusion-specific assumption - that every source *can* score every candidate - was not named, and
it is the more fundamental one, because there is no correct value to substitute when a source is
silent.

**Why this is worth its own entry:** both designs were taught in the same section, one after the
other, with their weights explicitly meaning different things. The failure is not a knowledge gap
about either design. It is that a property of one was carried to the other.

**Related:** `weakness/05` records level confusion in its structural form, and this is that shape -
two adjacent designs, each with a distinct failure, and the distinction not held.

**The check to build:** when naming a failure mode, say which design it belongs to and confirm that
design is the one in the question.

**Status:** in-progress, one occurrence

---

### Module 6.6, serving infrastructure - deferred

**Deferred by the user's choice**, 2026-09-03: "skip 6.6 for now, circle back to infra later."

Taught conceptually in chat and not checkpointed. Core was audited before teaching and one
arithmetic defect was fixed on the spot (the three cost optimizations composed to a 62% saving
against a stated 17% target). **The other findings from that audit are recorded here so the
deferred pass does not have to rediscover them:**

```
canary          Core lists "monitor CTR" during a 1-hour 1% canary. Per 6.2 an
                hour of data measures the novelty response. A canary is a SAFETY
                check - crashes, latency, malformed output - not a quality check.

rollback        Core states "rollback to previous model (2 min)" with no
                condition. Rollback is fast only if the change is rollback-safe,
                which is a design property: schema changes, shared-state writes,
                data migrations and logging changes are not trivially reversible.

rollback        (Added 2026-12-08 by the page 5 review.) Core rolls back when
threshold       "metrics drop >2%", but its own alerts call a CTR drop under 5%
                normal variance, and Part 4.3 ships Treatment A with CTR -3.5%
                on purpose. The rule needs a named metric and a baseline. Notes
                topic 5.6.4 repeats the rule; its question uses DAU, where the
                two thresholds agree.

retraining      Core says "retrieval model: every 6-12 hours". That phrase hides
                four different operations at four costs - retrain weights,
                recompute all item embeddings, rebuild the ANN index, refresh a
                user representation. They are coupled: new weights invalidate
                every existing embedding and force an index rebuild. The
                bottleneck is re-embedding and rebuilding, not training. New
                items are the exception and are added incrementally.

feedback loop   Absent. Each model trains on data its predecessor produced, so
                the system narrows toward what it already does. This is the 6.1
                missing-label problem operating on training rather than
                evaluation, and exploration traffic is the same countermeasure.

alerting        Absent. 8 metrics x 288 refreshes = 2,304 checks a day, so a 0.1%
                false-alarm rate per check is >2 false pages daily. This is 6.2's
                multiple-comparisons problem at far greater scale, and the real
                cost is that people stop reading alerts.

silent failure  Absent as a theme, though it appears in 6.1, 6.3 and 6.5. Every
                major failure in Section 6 makes the dashboard look BETTER. A
                monitoring strategy built on "watch for numbers getting worse"
                misses all of them.

fallbacks       Core lists good fallback scenarios but not the two points that
                matter: an untested degraded path does not work when needed, and
                the choice of degraded response is a product decision made before
                the incident. Also worth noting: the fallback ladder is the 6.4
                source table read as a reliability ordering - the sources needing
                least evidence survive the most failures.
```

**Status:** open by the user's choice. Do not re-ask unless requested.

---

### Propensity - deferred, and the teaching approach that failed

**Deferred by the user**, 2026-09-03: "fk I don't understand what's propensity, defer this."

**This is a teaching failure, not a comprehension gap.** Diagnosis, so the next attempt does not
repeat it:

```
what I did wrong
  introduced it INSIDE the IPW answer (Q102), so it arrived as a term in a
  correction formula rather than as a thing
  then re-introduced it in logging design as a column to record
  then spent FOUR consecutive messages defending what it is NOT - not p_ctr,
  not the model's belief, not a frequency count
  never once showed an end-to-end concrete case
```

**Four messages of negative definition is the signal.** When an explanation is mostly "it is not
X", the reader has no object to attach the corrections to, and each correction makes it worse.

**What to try instead, if it is revisited:**

```
1. Start from a log file. Three rows, one extra column, values filled in.
2. Show one number computed twice - once naively, once weighted - and let the
   difference be the motivation. The two-video example (14% vs 30%) already
   does this and should come FIRST, not after the definition.
3. Do not mention p_ctr at all. The distinction between them is a refinement
   that only makes sense once the object exists, and leading with it is what
   derailed this attempt.
4. Name the prerequisite early: a deterministic ranker has no propensity. That
   frames it as a property of the SERVING POLICY rather than of the model, which
   is the actual confusion.
```

**Status:** open by the user's choice. Do not re-raise unless requested.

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
