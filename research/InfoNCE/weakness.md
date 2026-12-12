# Weaknesses & Learning Gaps

**Purpose:** Track concepts, distinctions, and skills that are hard to grasp, require repeated explanation, or feel fragile. This helps both you (for focused review) and Claude (for better teaching tailored to your struggles).

**Rules:**
- Append-only; never delete entries (even when you overcome them - mark as overcome instead)
- Record the specific confusion, not just "this is hard"
- Include what explanation worked or didn't work
- Link to qa.md entries that address this weakness

---

## Current Weaknesses

### Confidence, learning speed, and what temperature does (taught wrong earlier - re-test)

**What's hard:** Earlier teaching said "confident models learn slowly" and "temperature is a learning-speed dial: high early, low late." Both were wrong. The current mental model probably holds the wrong version.

**The correct version:** The push on each score is q - y. Confident and right gives a tiny push. Confident and wrong gives the largest push. Temperature matters only when scores are capped (cosine). With unbounded scores, the model can undo any T.

**What might help:** Derive q - y by hand once. Then fill the three-row table: 0.99 and right, 0.50, 0.01 and wrong.

**Status:** in-progress - re-test in review Section 3 (2026-09-13).

**Related:** [[Correction: the push from softmax + cross-entropy is q - y]], [[Correction: temperature only matters when scores are capped]]

---

### In-batch gotchas: false-negative share and the logQ sign (taught wrong earlier - re-test)

**What's hard:** Earlier teaching said larger batches dilute false negatives. It also wrote logQ for trending as "subtract 0.916."

**The correct version:** The share of false negatives stays about the same as B grows; only the count grows. logQ subtracts log(p_i), which is negative, so every logit goes up, and rare items go up more. Popularity then cancels out of the total push.

**What might help:** Work through "times it appears x push each time" once with numbers.

**Status:** in-progress - re-test in review Section 5 (2026-09-13).

**Related:** [[Correction: false negatives, logQ sign, and batch size]]

---

### Bits vs. nats: reading a number from code (Section 1 review, 2026-09-13)

**What's hard:** Code printed 1.213 as the entropy of (1/2, 1/4, 1/8, 1/8). The answer recomputed 1.75 in bits and concluded the code was wrong.

**Why it's hard:** The notes work in bits (log2). Code uses ln, so it reports nats. The two differ by a constant factor of 0.693, so a nats value looks like a wrong bits value.

**What helped:** ln(x) = log2(x) x ln 2, so nats = bits x 0.693. Check: 1.75 x 0.693 = 1.213.

**Status:** re-taught 2026-09-13; re-test skipped at the user's direction. Watch for it in later sections.

**Related:** [[What entropy actually measures]]

---

### Finishing answers: derivations stop at the setup, numbers left uncomputed (Section 1 review, 2026-09-13)

**What's hard:** Q3 listed the three requirements for S(p) but never showed that log meets them. Q2, Q4 and Q5 set up the right expression but stopped before the number (4 bits, 10 bits, 1.5 bits). Q1 gave log2(64) = 8 instead of 6. Q6 gave the right answer, but its reason restated the conclusion.

**What might help:** End every answer with the number or a conclusion line. For a derivation: requirements, then the candidate, then one check per requirement. For log2, count halvings: 64, 32, 16, 8, 4, 2, 1 is 6 steps.

**Status:** re-taught 2026-09-13; re-test skipped at the user's direction. Watch for it in later sections.

**Related:** [[Entropy with no formulas - the guessing game]]

---

### Why rare events dominate entropy: only half the reason (Section 1 review, 2026-09-13)

**What's hard:** The answer said a rare event's surprise is large. It missed the other half: the common event's surprise is almost zero.

**What helped:** A contribution table with p x surprise per row. A: 0.97 x 0.04 = 0.04. Each rare one: 0.01 x 6.64 = 0.07.

**Status:** re-taught 2026-09-13; re-test skipped at the user's direction. Watch for it in later sections.

**Related:** [[Entropy as expected surprise - and the equation read off it]]

---

### A rare event does not save an impossible belief (Section 2 review, 2026-09-13)

**What's hard:** With q_D = 0 and p_D = 10^-6, the answer said the average loss stays low because p_D is tiny.

**Why it's hard:** Everywhere else, a small p shrinks its term. That intuition fails when the other factor is infinite.

**What helped:** p_D log(1/q_D) = 10^-6 * inf = inf. Per example: the one example where D is clicked has loss -log 0 = inf, and any batch mean that contains inf is inf.

**Status:** re-taught 2026-09-13; re-test skipped at the user's direction. Watch for it in later sections.

**Related:** [[Cross-entropy as the surprise you pay for wrong beliefs]]

---

### Class vs. sample in the loss formula (Section 2 review, 2026-09-13)

**What's hard:** The answer read -sum_i y_i log p_i as a total over samples and sum_x p_x log(1/q_x) as a mean over samples. Both sums run over classes. The general formula was also written with q_true inside the sum. Q6 mixed the two forms, writing -log 4 where -log 1/4 was needed.

**What helped:** A role table. Outside the log is the truth: p_x in the notes, y_i in papers. Inside the log is the belief: q_x in the notes, p_i in papers. The index is a class. Averaging over samples is a separate outer step: L = -(1/N) sum_n sum_i y_{n,i} log q_{n,i}.

**Status:** re-taught 2026-09-13; re-test skipped at the user's direction. Watch for it in later sections.

**Related:** [[The formulas, lightly - entropy and cross-entropy side by side]], [[Why the one-hot label appears as an exponent - $\log(p_i^{y_i}) = y_i\log p_i$]]

---

### Question scope confusion (minor)

**What's hard:** Occasionally misinterpreting what a question is asking (e.g., thinking Q3 asked "what causes the gap in general" vs. "what happens to the gap when q=p").

**Why it's hard:** When a question has multiple interpretations, easy to focus on one interpretation and answer that without noticing the shift.

**What didn't work:** Just re-stating the question in the same words.

**What might help:** Explicitly separating multi-part questions with clear demarcation (e.g., "Part A:", "Part B:"). When asking about a specific condition, state it clearly first.

**Status:** resolved - clarified instantly once the question was reframed with "when q = p, specifically..."

**Related:** [[Understanding checkpoint: entropy and cross-entropy together]]

---

## Overcome Weaknesses

*(once you solidify understanding, move entries here with a note on what helped)*

### Temperature interpretation discovery

**What was learned:** Derived an alternative, more intuitive way to understand temperature: "As T increases, the ratio between classes decreases, and it becomes less confident and softer." This is mechanically equivalent to the standard "gaps are squashed" explanation but more directly connects to the confidence level.

**Why this matters:** Shows ability to synthesize understanding into alternative framings. The insight connects temperature directly to model confidence rather than just gap magnification.

**How it was discovered:** After understanding temperature from the gap perspective, proactively asked "Can I interpret this differently?" and discovered the confidence/ratio interpretation.

**Status:** mastered - this becomes a useful teaching tool for explaining temperature.

**Related:** [[Softmax understanding checkpoint: gaps, temperature, and confidence]]

---

### Natural gradient-concept discovery (positive pattern)

**What happened:** During Phase 2 Module 1, despite marking "derivatives and gradients" for later learning, naturally arrived at gradient concepts (e.g., "gradient is close to zero," "small updates") when explaining why confidence suppresses learning.

**Why this matters:** Shows ability to independently discover mechanisms without explicit teaching. Indicates understanding is deep enough that next concepts are predictable.

**Status:** observed and confirmed - ready for formal gradient/derivative instruction when that section is reached.

**Status update 2026-09-13:** "Gradient is close to zero when confident" holds only when the model is confident and right. A confident wrong model gets the largest push. See [[Correction: the push from softmax + cross-entropy is q - y]].

**Related:** [[Softmax mechanics: why smoothness matters for training]]

---

### Pipeline coherence understanding (strength)

**What was demonstrated:** During Phase 2, Module 2, showed clear ability to see how softmax and cross-entropy fit together as seamless stages with no gaps or conversions. Understood that each stage was designed for the next.

**Why this matters:** Shows ability to synthesize understanding across multiple concepts into a coherent system. This is a key skill for grasping complex machine learning pipelines.

**Evidence:** When asked "How do softmax and cross-entropy work together?", immediately identified that softmax outputs are exactly what cross-entropy needs. No prompting required.

**Status:** confirmed strength - this capability shows understanding is sufficiently deep to move to scale/complexity topics.

**Related:** [[Softmax + cross-entropy pipeline: end-to-end coherence]]

---

### Contrastive learning synthesis (strength)

**What was demonstrated:** During Phase 2, Module 3, showed clear understanding of how contrastive learning works: discriminating real from fake teaches generalization without explicitly modeling the full distribution.

**Why this matters:** Contrastive learning is a major paradigm in modern ML. Understanding why sampling works (NCE) is crucial for grasping retrieval systems, embeddings, and scale-efficient training.

**Evidence:** Correctly identified that "more negatives = better approximation" and understood that the model learns discrimination (gaps matter), not absolute scores. Synthesized this into understanding why InfoNCE = softmax + cross-entropy on a shortlist.

**Status:** confirmed strength - ready for production-scale concepts (two-tower, in-batch negatives).

**Related:** [[InfoNCE emergence: why sampling negatives approximates the full problem]]

---

### Forward reference: InfoNCE vs. Embeddings (teacher insight - study after Phase 3)

**Key distinction to explore later:** InfoNCE and embeddings are two separate things working together:
- **Embeddings** = the output vectors learned by the towers (the representations)
- **InfoNCE** = the loss function that trains those embeddings
- Together they create a learned metric space where similar items stay close

**Teacher's insight:** InfoNCE doesn't just classify; it **shapes geometric space**. The loss function guides where user and item embeddings live in embedding space, arranging them so similar stuff (interacting pairs) stays closer.

**Why this matters:** This is the bridge between "loss function" (Phase 2) and "retrieval system" (Phase 3 and beyond). Understanding that InfoNCE is the training signal that creates meaningful geometry is crucial.

**Status:** flagged for deep study post-Phase 3. Currently beyond scope but should revisit after understanding two-tower architecture and in-batch negatives.

**Related:** Will connect to [[Two-tower architecture]] and [[In-batch negatives]] after Phase 3.

---

### Cold start clarification: new items vs. new feature values (resolved)

**What was confusing:** The statement "new item can be embedded without retraining" seemed to assume the embedding layer would magically handle unseen categories.

**The clarification:** "New item" has a specific meaning:
- A completely new item in the catalog
- With **zero engagement signals** (no clicks, no views yet)
- But with **known feature values** (category, brand, region all appeared in training)

This is different from: an existing item getting updated features, or a brand-new category appearing.

**Why it works:** The tower learned to represent features (not just memorize interactions). So features it's seen before can be recombined into new items without retraining.

**Why it has limits:** If a feature value is truly novel (unseen in training), the embedding layer breaks. This requires advanced strategies (feature hashing, pre-trained embeddings).

**Status:** resolved - distinction between new items (zero engagement, known features) vs. unseen feature values now clear.

**How it was resolved:** User's own clarification ("new item probably without any engagement signals, right?") identified the exact boundary of the simple solution.

**Related:** [[Two-tower cold start: new items vs. new feature values]]

---

### Two-tower architecture synthesis (strength - Phase 3, Module 1)

**What was demonstrated:** Understanding of why two-tower architecture enables scale, how precomputation and separation work, and the training/serving distinction.

**Why this matters:** Two-tower is the dominant architecture for retrieval at scale. Understanding its structure is crucial for production recommendation systems.

**Evidence:** Correctly identified:
- The impossibility of online scoring millions of pairs
- Why separation enables precomputation (item tower doesn't see user)
- Training: both towers optimize together on InfoNCE
- Serving: offline precomputation + online fast lookup
- Cold start boundary (known vs. unknown features)
- Embeddings learn similarity in a metric space

**Status:** confirmed strength - deep understanding of why the architecture works. Ready for production details (in-batch negatives, serving patterns).

**Minor area for future depth:** Embeddings as learned representations that shape geometric space (vs. direct feature representations). But this is post-Phase 3 material.

**Related:** [[Two-tower architecture: splitting for scale]]

---

### In-batch negatives synthesis (strength - Phase 3, Module 2)

**What was demonstrated:** Deep understanding of why in-batch negatives work, how they connect to InfoNCE, and why batch size is a quality knob.

**Why this matters:** In-batch negatives are the core efficiency trick of modern retrieval training. Understanding why they're free and their gotchas is essential for production systems.

**Evidence:** Correctly identified:
- No extra forward passes = free negatives
- B x B matrix structure (diagonal positives, off-diagonal negatives)
- Same cross-entropy formula as InfoNCE, just batch items as candidates
- Batch size = number of negatives = learning signal quality
- False negatives problem and why it's tolerable
- Popularity bias and the need for correction

**Proactive learning:** User asked about mitigations (logQ correction, why false negatives are acceptable) before being taught, showing anticipatory thinking about production issues.

**Status:** confirmed strength - ready for production gotchas (logQ correction, batch size as hyperparameter, serving implications).

**Related:** [[In-batch negatives: getting free negatives from the training batch]]

---

### Apparent contradiction resolved: Phase 2 vs. Gotcha 1 (strength - Phase 3, Module 3)

**What was confused:** The apparent contradiction between two statements:
- Phase 2: "Small gaps + soft softmax = model is uncertain = strong gradients = fast learning"
- Gotcha 1: "Small gaps + flat softmax = no meaningful signal = weak gradients = slow learning"

Both described small gaps producing soft softmax, yet with opposite learning consequences. This seemed contradictory.

**Why it was initially confusing:** The surface description (small gaps -> soft softmax) is identical in both cases. Without distinguishing *why* the gaps are small, it looks like the same phenomenon with different outcomes - which seems impossible.

**The key distinction:** The root cause of small gaps differs:
- **Phase 2:** Small gaps are temporary, reflecting model's current uncertainty. Gaps are *real* but haven't yet grown. As learning progresses, gaps naturally widen (unbounded score space).
- **Gotcha 1:** Small gaps are structural, trapped by normalized embedding bounds [-1,1]. Gaps are *capped* and cannot grow. Temperature scaling is required to magnify them.

**What resolved it:** 
1. User asked proactively: "Wait, in Phase 2 you said small gaps help fast learning, but now you're saying small gaps cause slow learning?" 
2. This triggered recognition that the root causes are different
3. The terminology distinction (learnable vs. structural) crystallized the resolution
4. Both statements are now compatible: same observation (soft softmax), different explanations, different solutions

**Why this matters:** This is a sophisticated observation about the difference between:
- Learning dynamics (how a model progresses through training)
- Numerical constraints (hardware-imposed limits on representation)

These are orthogonal problems that happen to produce similar symptoms, which is why conflating them is easy but wrong.

**Evidence of understanding:** User caught this independently by connecting Phase 2 material with Phase 3, and asked clarifying questions. Demonstrated ability to:
- Spot apparent contradictions in teaching
- Track connections across modules
- Distinguish between same-looking phenomena with different causes

**Status:** resolved and upgraded to strength - this is exactly the kind of critical thinking that prevents misconceptions from calcifying. Shows deep engagement with material and ability to synthesize across topics.

**Status update 2026-09-13:** The learnable-vs-capped distinction is right. The "strong gradients vs. weak gradients" part is wrong: the same softmax output gives the same push, q - y. What differs is whether the scores can keep growing. See [[Correction: temperature only matters when scores are capped]].

**How it was resolved:** See [[Apparent contradiction: Phase 2 vs. Gotcha 1]] and [[Two types of "flat softmax"]] in qa.md for detailed exploration.

**Related:** [[Softmax mechanics: why smoothness matters for training]], [[Temperature schedule for normal classification]]

---

### Scoping: what determines a single value vs. an average

*(Moved here from Current Weaknesses on 2026-09-13; it was listed in both places.)*

**What's hard:** Distinguishing whether a quantity depends on one thing vs. two things when they're both in the formula. Specifically: does a single event's surprise depend on belief only, or on both belief and reality?

**Why it's hard:** In cross-entropy, the formula multiplies both (reality x belief), so it's easy to think both matter for every part. But really, a single event's surprise value is frozen by the belief; reality only matters when averaging over many events.

**What didn't work:** Initially, just saying "surprise comes from belief." Needed the explicit distinction: "single event's surprise = belief only" vs. "average surprise = belief x reality."

**What might help:** Always use a concrete table with rows for individual events, a products column, and a sum row. Visual separation helps clarify the two scopes.

**Status:** resolved - understood after explicit table walkthrough. Further solidified by clarifying the p -> q transition between entropy and cross-entropy.

**How it was resolved:** Showing side-by-side tables with p and q clearly labeled in different columns made the distinction concrete. Understanding that "one letter changes and everything shifts" was the aha moment.

**Related:** [[Cross-entropy: the cost of wrong beliefs]], [[Entropy is the sum, not just one multiplication]], [[Entropy to cross-entropy: the one-letter change]]

---

### Temperature scheduling for unbounded classification (pattern mastery)

**Status update 2026-09-13: superseded.** The pattern below was taught wrong. Temperature is not a learning-speed dial when scores are unbounded, and "small tau late prevents overfitting" points the wrong way. See [[Correction: temperature only matters when scores are capped]]. The entry is kept as a record.

**What was demonstrated:** Understanding that temperature is a learning-rate dial in normal (unbounded) classification, distinct from its role as a numerical recovery lever in bounded embeddings.

**Why this matters:** Temperature scheduling is a key hyperparameter in deep learning. Confusing when to use high vs. low tau can significantly impact training speed and generalization. This distinction (learning dial vs. recovery lever) prevents misapplication.

**Pattern mastered:**
- Early training -> large tau (encourage exploration, keep model uncertain while learning)
- Late training -> small tau (sharpen predictions, prevent overfitting via over-hedging)
- Why: Soft softmax early = strong gradients in uncertain state; sharp softmax late = crystallizes learned distinctions

**Key insight:** In unbounded score spaces, tau controls learning speed by controlling the confidence/uncertainty tradeoff. In bounded spaces (Gotcha 1), tau is mandatory for signal recovery, not a learning knob.

**Status:** confirmed understanding - ready for advanced scheduling strategies (annealing, coupling with learning rate, etc.).

**Related:** [[Temperature schedule for normal classification]], [[Two types of "flat softmax"]]

---

## Template

### [Concept Name]

**What's hard:** [Specific confusion or misconception]

**Why it's hard:** [Root cause - is it notation? Intuition gap? Too abstract? Something else?]

**What didn't work:** [Explanations or approaches that fell flat]

**What might help:** [Clues about your learning style that could unlock this]

**Status:** in-progress / resolved

**Related:** [[qa-entry-name]] or [[core-section]]
