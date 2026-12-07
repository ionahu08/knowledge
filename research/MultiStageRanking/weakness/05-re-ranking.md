# Learning Gaps: Part 05 - Re-Ranking Stage

**Purpose:** Track concepts, distinctions, and skills that are hard to grasp or need repeated explanation.

---

## Tracked Gaps

### Stage attribution: which stage selects, which stage orders (Q86, checkpoint R1)

**The confusion:** which of ranking and re-ranking does the selecting, and which does the ordering. Surfaced twice, in two different costumes:

1. "we usually use MMR at ranking" - placing a set-level algorithm in the pointwise stage
2. Checkpoint R1: "Ranking model only takes care of the selection not ordering" - backwards on both halves

The second is the more interesting one. It appeared *after* the selection-vs-ordering distinction had been taught for Q10, which suggests the new distinction was absorbed and then attached to the wrong pair of things. Selection vs ordering is a split *inside* stage 3. It is not a contrast between stage 2 and stage 3.

**What helped:** the stage table with an explicit fourth column for what each stage looks at when deciding:

```
Retrieval    outputs a set        decides per item, per source
Ranking      outputs an ordering  decides per item, independently
Re-ranking   outputs both         decides per item IN LIGHT OF what it already picked
```

The last column is the whole difference. Re-ranking is the only stage whose decision about one item depends on the other items it has already chosen. Framing the question that way ("which stage's decision depends on its own previous decisions?") got a correct answer where "which stage selects?" did not.

**Also worth keeping:** the pairing "DCNv2 belongs to ranking, MMR belongs to re-ranking" as a memory hook.

**Status:** in-progress (core 5.1 now has the ordering-vs-selection split as its own section; core 5.2 states MMR's stage explicitly)

---

### Shannon entropy: the sum runs over categories, not items (checkpoint Q2)

**The confusion:** writing entropy for a slate of 3 type-A and 7 type-B items as

```
H = -0.3*log(0.3)*3 - 0.7*log(0.7)*7     = 2.8313   (wrong)
```

Each term was multiplied by its item count, which counts every item twice - once through `p`, once through the multiplier. The correct form has one term per category:

```
H = -(0.3*log(0.3) + 0.7*log(0.7))       = 0.6109   (correct)
```

The underlying concept was right the whole time: reordering does not change counts, so it cannot change H. Only the formula was wrong.

**What helped:** the ceiling as an instant error check. Entropy over K categories cannot exceed `log(K)`. With 2 categories the maximum is `log(2) = 0.6931`, so a result of 2.83 is four times the maximum possible value and is self-evidently a bug. This is faster than re-deriving the formula.

**Status:** corrected on the first re-ask and held (R1 restated it correctly as a sum over categories). Core 5.3 now defines entropy properly, including the ceiling check.

---

### Stopping one step before the number (Q2, Q7, R2)

**The confusion:** not a knowledge gap. Three separate questions asked for arithmetic and got a correct setup with no evaluation:

- Q2: asked to compute, reorder, compute again. Asserted the invariance instead.
- Q7: asked for counts producing an entropy gap. Gave the concept, no counts.
- R2: asked to compute entropy for 5/3/2. Wrote the expression correctly, did not evaluate it.

The formulas were right every time. The final step was skipped every time.

**Why it matters:** the number carries information the expression does not. "H = 1.03 against a ceiling of 1.10, so this slate is nearly as even as three categories allow" is a finding. "H equals minus the sum of p log p" is a restatement of the definition. Under interview conditions the second reads as uncertainty about whether the number will come out.

**What helped:** naming it directly as a habit rather than re-teaching the concept. Re-explaining entropy would have been the wrong move, since entropy was understood.

**Teaching implication:** when this user sets up a formula correctly, the next prompt is "now evaluate it," not "let me explain that again."

**Update 2026-09-02 (Module 5.2 checkpoint): better in its narrow form, still present in its general one.**

The habit was named explicitly before the 5.2 checkpoint rather than re-taught. It did not recur: Q2 asked for arithmetic and came back with `0.48 - 0.36 = 0.12`, then a correct recomputation for the added item and an explanation of why it was unchanged. Naming worked where re-teaching would not have, since nothing was misunderstood.

But the same shape appeared one level up. Q3 asked for a **case** where max and mean pick different candidates, and got the principle ("mean dilutes, redundancy is pairwise") with no case. Correct, and not what was asked.

So the entry generalizes: **the habit is stopping short of the demonstration.** Skipping the number is its narrow form; skipping the worked example is the same move on a bigger unit. Both leave a claim standing where evidence was requested.

**Status:** improved on numbers, open on demonstrations

---

### Correct knowledge does not surface under a different framing (5.1 Q1/Q4, 5.2 Q2/Q5b, 5.3 Q3/Q7)

**The confusion:** not a confusion. The fact is known and gets stated correctly, then is not retrieved when the same fact is asked for in different words.

**Three occurrences, three modules. This is the most reliable finding in the project about how answers come out.**

| Module | Answered correctly | Missed |
|--------|-------------------|--------|
| 5.1 | Q4: "ranking scores each item independently without referring to other items" | Q1: why more capacity does not fix diversity - restated the symptom instead |
| 5.2 | Q2: "the MMR value is only impacted by the max similarity, regardless of other items with smaller similarity" | Q5b: why candidates get harder to admit - answered about compute cost instead |
| 5.3 | Q3: "it's a score boost... even at 99% likelihood there is still 1%... to ensure 100% we should use programmatic coding" | Q7: a moderation penalty of -0.5 - **not attempted at all** |

In every case the correct statement and the missed question were **in the same checkpoint, minutes apart.**

**The 5.3 pair is the cleanest evidence, because it was a deliberate test.** Q3 and Q7 were placed four questions apart specifically to check whether this pattern would repeat. Q3 got a complete, well-argued answer. Q7 got "I don't know the answer." The two questions are the same fact - a score adjustment cannot deliver a guarantee - wearing different clothes: one about ad placement and legal, one about moderation and safety.

**Note the escalation across the three.** In 5.1 the missed question got a wrong answer. In 5.2 it got an answer to a different question. In 5.3 it was not attempted. The subjective sense of "I don't know this" is strongest exactly where the knowledge is most firmly held elsewhere.

**What helped:** showing the two answers side by side and naming that they are the same fact. Re-explaining the mechanism would have been wasted - it had already been explained, and correctly repeated back.

**Teaching implication - this is the useful part:**

> When an answer is wrong, check whether the same fact was answered correctly elsewhere in the same checkpoint **before** re-teaching. If it was, the fix is to connect the two answers, not to re-explain either one.

**Diagnostic for the user:** when a question feels unfamiliar - especially when the reaction is "I don't know this" - ask what has already been established in this session that bears on it. The material is usually present; retrieval under a new surface form is what fails.

**A related shape, seen once, worth watching for.** In the 5.3 checkpoint, Q4 and Q6 both received the same generic answer - "look at more metrics, consider the whole picture." Q4 wanted the metric hierarchy; Q6 was a teach-back wanting "diversity is instrumental, not terminal." Where the pattern above is a **failure to retrieve** a specific fact under new words, this is the inverse: **one general frame applied to two questions that needed different specifics.** Both are matching failures rather than knowledge gaps. If it recurs, it earns its own entry.

**Interview relevance, which is why this matters more than the individual topics.** An interviewer will not ask the question in the words core used. Reframing is the normal condition of an interview, not an unusual one. A fact that only surfaces under its original phrasing is not yet usable.

**Status:** open, and now the highest-priority pattern in this file (3 occurrences, 3 modules, escalating)

---

### Open by choice: Module 5.2 re-asks R1-R4

Four re-ask questions were issued after the 5.2 checkpoint and **were not answered.** Skipped by the user's decision, on the judgment that 5.2 is unlikely to be a main interview focus.

**Status: open by choice, not resolved.** This is a priority call, not a demonstration of understanding. A future session should not read this as closed.

Specifically untested:
- articulating monotonicity without prompting (core 5.2 now has the trace)
- producing the max-vs-mean worked case (core 5.2 now has it)
- the degenerate-pool mechanism, that MMR silently becomes relevance ranking (core 5.2 now has it)
- naming the two MMR terms for RAG (core 5.2 now has it)

All four are written into core, so the material is available if this is revisited.

---

### Production debugging under time pressure (4.7, 5.2 Q6, 5.3 Q9)

**The confusion:** not a confusion - a consistent shortfall. Three occasions across the project, in unrelated modules.

| Where | Asked | Result |
|-------|-------|--------|
| Module 4.7 | "metric dropped, what do you check first" | flagged as weak in the checkpoint |
| Module 5.2 Q6 | diversity did not move after shipping alpha - three hypotheses and how to tell them apart | one good hypothesis, no discrimination step |
| Module 5.3 Q9 | watch time drifted with no config change - where do you look | not attempted |

**The specific missing piece, now identifiable from three samples:** naming a plausible cause is not the difficulty. **The discrimination step is** - saying what measurement separates cause 1 from cause 3, when all of them produce the same symptom.

**What helped:** the framing that recurs in both core sections written for this - *measure the inputs, not the output.* The served slate, or the falling metric, looks identical under every candidate cause. They separate only at the pool, the embeddings, the upstream stage, the user mix.

**The second missing piece, from 5.3 Q9:** "nobody changed the config" is treated as evidence that the model is not the problem. It is the opposite - it is the reason to suspect a tuned constant, because **a tuned constant is a measurement with an expiry date.**

**Status:** open. Core 3.3, core 5.2 (debugging section) and core 5.3 (drift section) now all carry the material. It has never been answered correctly at a checkpoint.

**Update 2026-09-16:** the user asked for a debugging procedure for low retrieval recall during review. Review R01 entry 7 and core 3.7 "Diagnosing Low Recall Before Fixing It" now hold a three-step version built on the discrimination step (measurement vs model, index vs model, where it is low). It was taught, not tested; the entry's check questions are the test.

---

### Open by choice: Module 5.3 Q7 and Q9

Two checkpoint questions not attempted, logged as weakness at the user's direction rather than re-asked.

- **Q7** - the moderation penalty. Covered by Q93; also an instance of the reframing pattern above, since Q3 of the same checkpoint answered the same fact correctly.
- **Q9** - metric drift with no config change. Covered by Q96; also the third instance of the production-debugging entry above.

**Status: open.** Both are written into core (5.3's business-constraints and drift sections). Neither has been demonstrated.

---

### Cross-domain transfer (5.1 Q6, 5.3 Q8)

**The confusion:** applying a pattern learned in the video example to a different domain. Two occurrences, both in Section 5.

| Where | Asked | Result |
|-------|-------|--------|
| 5.1 Q6 | describe the set-level failure in job recommendations, and what the pool would be | **not attempted** - "Don't know the answer" |
| 5.3 Q8 | which diversity metrics transfer to e-commerce, which need redefining, what to add | two of three classifications right; **creator diversity dropped as "not needed"** rather than recognized as renamed to brand/seller; the "what would you add" half not attempted |

**Why this one matters more than a normal gap.** The parent `research/CLAUDE.md` states plainly that this repository is *generic knowledge with examples, not a case study*, and that questions should test "cross-domain thinking" and "pattern recognition." A weakness in transfer is a weakness in the thing the repository exists to build.

**The specific failure shape:** a domain-specific instance is held as though it were the concept. "Creator diversity" is stored as *a video metric* rather than as *the axis along which redundancy hurts this user*. So when the domain changes, the metric looks inapplicable instead of renamed - and brand diversity, which is the identical failure, gets discarded.

**What helps:** replacing the question. Not *"does this metric transfer?"* but:

> **"What is the axis along which redundancy hurts this particular user?"**

Video: creator and category. Commerce: brand and price band. Jobs: employer and seniority. News: story and outlet. Core 5.1 and 5.3 both now carry that framing explicitly.

**Status:** open (2 occurrences, and directly against the stated purpose of the knowledge base)

---

### Reading a metric without its scale (5.3 Q10)

**The confusion:** asked what is needed to judge "our category entropy is 1.09", the answer named the control and stopped. The ceiling `log(K)` was not mentioned.

**Why it matters more than it sounds:** the ceiling is the decisive half. The same 1.09 is 99% of maximum with 3 categories and 36% with 20. Without K the number cannot be read at all, whereas without the control it can at least be placed on a scale.

**What helped:** the four-row table showing one number receiving four verdicts. The general habit worth building: **a bounded metric is meaningless without its bound**, which applies well beyond entropy - to recall@K, to any normalized score, to nDCG.

**Status:** in-progress (core 5.3 now has the reading procedure: ceiling first, then control)

---

### Taught wrong and graded correct: diversity metrics "must" be monotonic in alpha (5.3 Q1)

**The confusion:** not the user's. Core 5.3 stated that diversity metrics are forced to move monotonically as alpha changes, so a non-monotonic sweep means a pipeline bug. The 5.3 checkpoint Q1 answer repeated that claim and was graded correct.

**What is actually true:** the direction is expected, not guaranteed. Entropy and creator diversity read labels MMR never sees, which core 5.2 already said. Greedy selection can also change an early pick when alpha moves, and every later pick depends on it. A non-monotonic column is a reason to check the pipeline, not proof of a bug.

**Why it is logged here:** a claim that was taught and then confirmed at a checkpoint is held with confidence. It will not be questioned unless someone raises it. It also connects to the open production-debugging entry above: "the sweep was not monotonic, so the pipeline is broken" is the kind of wrong discrimination step that entry is about.

**What helped:** not yet taught. Core 5.3 was corrected 2026-09-16 and qa/05 carries a SUPERSEDED note on the 5.3 checkpoint summary.

**Status:** core defect fixed; the corrected understanding has not been tested

---

*Last updated: 2026-09-16*
