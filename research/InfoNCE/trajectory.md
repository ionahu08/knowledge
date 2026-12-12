# Learning Trajectory - InfoNCE

**Purpose:** Document your learning progression, prerequisites, and learning style. Helps Claude understand how you learn best and what order makes sense for future topics.

---

## Your Learning Pattern

### How you learn best

1. **Intuition-first always.** Start with concrete examples and build mental pictures before formulas. Formulas come as compressed versions of the intuition you already have.
2. **Concrete tables over abstract statements.** Seeing the arithmetic laid out in tables (nights x surprise, etc.) makes concepts stick. Numbers in rows and columns beat paragraphs.
3. **Proactive clarification.** You ask follow-up questions and test your understanding frequently. This catches misunderstandings early.
4. **Alternative framings help.** Once you understand one way, discovering a different interpretation deepens mastery (e.g., temperature as "confidence via ratio shrinking").
5. **No LaTeX in teaching.** Plain text formulas (e.g., log(1/p)) are clearer than formatted math notation on this interface.

### Weakness patterns to watch

- **Scoping confusion:** Initially mixed up "what determines a single value" vs. "what determines an average." Resolved by explicit side-by-side tables with clear variable labels (p vs q).
- **Question scope:** Occasionally interpreted multi-part questions as asking something slightly different. Clarified by restating each part explicitly.
- **Both resolved quickly** once the issue was named and reframed.

---

## Learning Progression So Far

### Arc 1: Foundations (Entropy & Cross-Entropy)

**Covered:**
- Entropy as average surprise / average questions (guessing game framing)
- Why surprise = log(1/p) (multiplicative probabilities need additive cost)
- Cross-entropy as surprise you pay for wrong beliefs
- The gap = cross-entropy minus entropy (fixable by learning)
- **Key insight:** p vs q distinction (one letter changes everything)

**Prerequisites for next arc:** Must understand that:
- Entropy is unchangeable (genuine randomness in reality)
- Cross-entropy is the loss (what you actually pay)
- The gap is entirely due to belief-reality mismatch

**Order was:** entropy basics -> entropy as sum -> cross-entropy scenario -> entropy-to-cross-entropy transition

---

### Arc 2: Bridge to Production (Softmax)

**Covered:**
- Why e^x is necessary (prevents negative probabilities, preserves gaps)
- Why only gaps matter (exponential cancellation)
- Temperature as a confidence dial (low T = sharp, high T = soft)
- **User discovery:** Temperature as "ratio shrinking" (alternative framing that clicked)
- Connection to cross-entropy (softmax manufactures the q)

**Prerequisites for this arc:** Must have solid entropy/cross-entropy foundation. Cannot understand softmax without knowing what it's converting into (valid probability beliefs for cross-entropy).

**Order was:** scores & the problem -> e^x solution -> gaps matter -> temperature -> checkpoint testing

---

## Learning Progression Continued

### Arc 3: Training Dynamics (Softmax Mechanics)

**Covered:**
- Why hard max can't train (cliff, no feedback signal)
- Why softmax trains (smooth curve, continuous feedback)
- Confidence kills learning (when certain, models are insensitive to nudges)
- Temperature as a learning dial (high T = fast initial learning, low T = fine-tuning)
- **Key insight:** Training strategy: start uncertain (high T), gradually sharpen (lower T)

**Prerequisites for this arc:** Must understand softmax smoothness vs. hard max cliff. Cannot grasp temperature's role without knowing confidence suppresses learning signals.

**Order was:** hard max problem -> softmax solution -> confidence-learning tradeoff -> temperature strategy -> checkpoint testing

**Correction (2026-09-13):** The last three "Covered" bullets were taught wrong. The push on each score is q - y, so a confident wrong model gets the largest push. Temperature is not a learning dial when scores are unbounded. See the Corrections section of qa.md.

### Arc 4: The Complete Pipeline (Softmax + Cross-Entropy Integration)

**Covered:**
- Softmax and cross-entropy as seamless stages (no gaps, no conversions)
- Softmax outputs exactly what cross-entropy needs (valid probabilities)
- Q=0 catastrophe prevention (softmax structural guarantee)
- Temperature's effect on the entire pipeline (not just softmax)
- Why the pipeline is safe and differentiable (smooth end-to-end)
- **Key insight:** The pipeline is coherent because each stage was designed for the next

**Prerequisites for this arc:** Must understand both softmax and cross-entropy separately. Cannot grasp end-to-end coherence without knowing what each component does.

**Order was:** separate understanding -> pipeline stages -> safety guarantees -> temperature in context -> checkpoint testing

### Arc 5: Scaling via Sampling (InfoNCE Emergence)

**Covered:**
- The wasteful denominator (computing 1M exponentials for one number)
- Sampling a shortlist as the solution (same pipeline, smaller scope)
- The NCE claim: discriminating real from noise teaches generalization
- Why more negatives = better approximation = stronger learning
- Why the model learns discrimination, not absolute scores (contrastive)
- Softmax output as ranking signal, not calibrated probability
- **Key insight:** InfoNCE is not new machinery, just softmax + cross-entropy on a sampled scope

**Prerequisites for this arc:** Must understand why the denominator is expensive, why only one number matters in cross-entropy, and how the full pipeline works. Cannot grasp why sampling works without this foundation.

**Order was:** wasteful computation -> sampling solution -> NCE theory -> approximation tradeoff -> contrastive property -> ranking vs. probability -> checkpoint testing

---

## What's Next (Open)

**Phase 2 complete.** All three modules covered: Softmax Mechanics, Complete Pipeline, InfoNCE Emergence.

### Arc 6: Production Retrieval Architecture (Two-Tower)

**Covered:**
- Why two towers: splitting the model for scale
- Separation enables precomputation (item tower doesn't see user)
- Training: both towers optimize together on InfoNCE loss
- Serving: offline precomputation + online fast KNN lookup
- Cold start: new items with known features (works), new feature values (doesn't)
- Embeddings as learned representations shaped by loss function
- **Key insight:** Separating towers transforms serving from impossible (million pairs) to feasible (milliseconds)

**Prerequisites for this arc:** Must understand InfoNCE loss, softmax + cross-entropy pipeline, and why scale requires a different approach. Cannot grasp why separation matters without knowing the scale problem.

**Order was:** scale problem -> two-tower solution -> training/serving split -> cold start boundary -> understanding embeddings -> testing understanding

### Arc 7: Efficient Training (In-Batch Negatives)

**Covered:**
- Why in-batch negatives are free (no extra forward passes, no extra sampling)
- B x B matrix structure (diagonal = positives, off-diagonal = negatives)
- Connection to InfoNCE (same loss formula, batch items as candidates)
- Batch size as a quality hyperparameter (more negatives = harder quiz = stronger signal)
- Gotcha 1: Popularity bias (popular items get suppressed, mitigation: logQ correction)
- Gotcha 2: False negatives (some should be positives, but tolerable as noise at scale)
- **Key insight:** In-batch negatives enable massive efficiency gains; tradeoffs are small costs at scale

**Prerequisites for this arc:** Must understand two-tower architecture and InfoNCE loss. Cannot grasp why in-batch works without knowing what we're sampling from and what the loss measures.

**Order was:** problem (sampling is expensive) -> solution (use batch items) -> B x B matrix -> connection to InfoNCE -> batch size effects -> gotchas and mitigations

**Proactive learning:** User asked about mitigations before being taught Module 3, showing anticipatory production thinking.

### Phase 3: Production Reality (COMPLETE)

**Status: All three modules covered and consolidated**

**Module 1: Two-tower architecture** [x]
- Why separation enables scale
- Training: both towers optimize on InfoNCE
- Serving: offline precomputation + online KNN lookup
- Cold start: new items with known features work

**Module 2: In-batch negatives** [x]
- B x B matrix structure (diagonal positives, off-diagonal negatives)
- Why they're free (no extra forward passes)
- Connection to InfoNCE (same loss, batch items as candidates)
- Batch size as initial quality factor

**Module 3: Four Production Gotchas** [x]

1. **Normalized embeddings + temperature** (deep dive)
   - Two types of flatness (learnable vs. structural)
   - Temperature as learning dial (unbounded) vs. recovery lever (bounded)
   - Resolution of Phase 2 / Phase 3 apparent contradiction
   - Why small tau is mandatory for normalized embeddings

2. **Popularity bias** (taught, deeper understanding pending)
   - Why popular items get suppressed as negatives
   - logQ correction as fairness mechanism
   - Status: flagged for deeper study on logQ mechanics

3. **False negatives** [x]
   - Why they exist and why they're tolerable at scale
   - How larger batches dilute the noise

4. **Batch size as quality knob** [x]
   - Direct relationship to number of negatives and discrimination difficulty
   - Why production systems train with thousands

**Key learning pattern:** User proactively catches apparent contradictions by connecting material across modules. Demonstrates sophisticated synthesis and critical thinking.

**Correction (2026-09-13):** Three points in Module 3 were taught wrong: "temperature as learning dial (unbounded)", "larger batches dilute the noise" of false negatives, and the sign in the logQ example. See the Corrections section of qa.md.

### Review pass (2026-09-13)

Full review before the interview: 5 sections, 12 modules, 10 questions per section, with the derivations for each section.

- Section 1 Entropy: 1.1 Surprise; 1.2 Entropy as average surprise
- Section 2 Cross-entropy: 2.1 The cost of wrong beliefs; 2.2 Cross-entropy as the training loss
- Section 3 Softmax: 3.1 Scores to beliefs; 3.2 Temperature; 3.3 Training signal (q - y)
- Section 4 InfoNCE: 4.1 The shortlist loss; 4.2 Why it works and what it outputs
- Section 5 Two-tower retrieval: 5.1 Architecture and cold start; 5.2 In-batch negatives; 5.3 The four gotchas

Re-test the two corrected weaknesses in Sections 3 and 5.

- **Section 1 done (2026-09-13).** Concepts held. Slips: log2 arithmetic, bits vs. nats, and answers that stop before the final number or skip the derivation step. The re-test was skipped at the user's direction. In review mode the user prefers to log small slips and keep moving.
- **Section 2 done (2026-09-13).** Module 2.1 is solid. Module 2.2 is shaky: a sign slip in the one-hot collapse, the product-to-sum derivation left blank, class vs. sample confused inside the loss formula, and q = 0 with a small p. The re-test was skipped. Not yet consolidated into qa.md or core.md.

### Post-Phase-3 Deep Dives (skipping Phase 4 synthesis)

**Next: Embeddings as geometric spaces**
- How does InfoNCE loss shape the learned metric space?
- Why do similar items end up close together?
- The connection between loss functions and geometry
- Metric learning intuition

**Then: InfoNCE != embeddings**
- InfoNCE = training signal; embeddings = learned representations
- How they work together in two-tower systems

**Optional later:** Derivatives/gradients, numerical stability, advanced temperature scheduling

---

## Learning Style Summary

| Aspect | Your Preference |
|---|---|
| Examples | Concrete; real numbers in tables; 8-nights pattern |
| Formulas | After intuition is solid; paper-style plain notation (H(p,q) = -sum_x p_x log q_x), no words inside formulas, no rendered LaTeX |
| Depth | Understand why, not just what |
| Testing | Frequent; you ask questions and verify often |
| Discovery | You benefit from finding alternative framings yourself |
| Terminology | Prefer clarity over formality; avoid jargon until it's earned |
| Pacing | Self-correcting; catch misconceptions when clarified |

---

## Prerequisite Map

```
guessing game (questions = surprise)
        v
entropy as average surprise over a distribution
        v
cross-entropy (p vs q, the gap)
        v
[FOUNDATION SOLID]
        v
softmax (scores -> beliefs)
        v
softmax + cross-entropy pipeline
        v
InfoNCE (sampling trick at scale)
```

No prerequisites can be skipped. Each builds on the one before.

---

**Last updated:** 2026-09-13 (corrections applied across qa.md, core.md and weakness.md; review pass started)
