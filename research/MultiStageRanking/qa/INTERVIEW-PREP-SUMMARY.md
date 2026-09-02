# Interview Prep: Q&A Summary by Module

**Quick reference for pre-interview review (2 hours)**

> **NOTE, 2026-09-02: this file is a snapshot, not the current answer.** It records what
> was settled at the time each entry was written. Where a later Q&A or a core module has
> superseded an entry, a `SUPERSEDED` note appears beneath it. **Core is authoritative for
> every number.** Do not quote a figure from this file into an interview without checking
> the cited core module first.

Master index of all questions asked during learning, organized by section/module/subsection. Includes settled answers and pending deep-dives.

---

## Section 1: Foundation & Theory

### Module 1.1: Problem Definition & Business Objectives

#### Subsection 1.1.1: The Scale Problem
**Key insight:** 3B videos x 200-300ms latency -> candidate generation problem requires multi-stage architecture

**No Q&A entries yet for this subsection**

---

#### Subsection 1.1.2: Business Objectives

**Q1: Multiple Retrieval Sources & Ensembling**
- **Q:** Beyond TTNN collaborative filtering, what other retrieval sources exist? How do you blend them?
- **Answer:** Use ensemble retrieval: TTNN (40) + Popularity (30) + Content-Based (20) + Social Graph (10) = 100 candidates
- **Why it matters:** Multiple sources naturally solve diversity problem; new creators can surface through non-relevance sources
- **Deep dive needed:** Duplicate handling, weighting strategies, cold-start per-source
- **Status:** [x] Answered | TODO: Deep dive in Module 6.4, 6.6

> **SUPERSEDED 2026-09-02 - the blend above is not the settled answer.** The original
> answer names four sources; core settled on **five**, with different weights, and the
> weights are blending coefficients rather than candidate counts:
>
> ```
> Score = 0.35 TTNN + 0.25 content + 0.15 item-CF + 0.15 popularity + 0.10 social
> ```
>
> Two substantive changes, not just renumbering:
> - **Item-based CF was added as a fifth source.** It is the one that works for users with
>   no embedding, so dropping it removes the main cold-user path.
> - **Content-based rose from 20 to 0.25 and popularity fell from 30 to 0.15.** Popularity
>   was over-weighted; content carries more of the cold-start load.
>
> Authoritative: core 3.4 (the five sources and their stability dynamics) and core 3.5
> (why blending helps - segment coverage, not a better average model). The original entry
> is preserved above because `qa/` is append-only; it is the rung that was climbed, not
> the answer to quote.

**Q2: Terminology - Collaborative Filtering vs Two-Tower Architecture**
- **Q:** Is TTNN same as Collaborative Filtering? Aren't they independent?
- **Answer:** CF = principle (learn from interactions), TTNN = architecture (user + item towers)
- **Correct terminology:** "Neural Collaborative Filtering using TTNN" vs "Traditional CF using Matrix Factorization"
- **Status:** [x] Clarified | TODO: Deep dive in Module 3.2

**Q3: Cold-Start Problem for New Creators**
- **Q:** All metrics (CTR, watch time, engagement) require interaction history. How handle new creators?
- **Key insight:** New creators have zero signals -> need separate retrieval sources (popularity, content-based)
- **Solution sketch:** Popularity-based source, creator reputation bootstrapping, explore/exploit allocation
- **Status:** [x] Identified | TODO: Deep dive in Module 6.4, 6.6 (Production cold-start)

**Q4: How to Combine Multiple Signals (CTR + Watch Time + Engagement)**
- **Q:** How combine three signals? Multi-task with weights? Other approaches?
- **Approaches:**
  1. Multi-task learning (separate heads, weighted combination)
  2. Composite label engineering (derive single binary label)
  3. Weighted ensemble at inference (w1xp_click + w2xp_watch + w3xp_engagement)
  4. Learning-to-rank (learn combination function)
- **Trade-offs:** Separate heads preserve signal relationships; composite label is simpler but loses info
- **Status:** [x] Identified approaches | TODO: Deep dive in Module 1.4 (MTL theory), 4.7-4.8 (Ranking loss)

**Q5: Watch Time Bias Toward Long Videos**
- **Q:** Raw watch_duration favors long videos. Is completion rate (%) better?
- **Answer:** Both useful:
  - Raw duration: captures time spent (engagement)
  - Completion rate: captures satisfaction independent of length
  - Consider: "User watched 80% of 30s video" != "User watched 80% of 10m video"
- **Status:** [x] Answered | TODO: Deep dive in Module 2.3-2.4 (Feature engineering, labeling)

**Q6: Multi-Task Learning Conflicts Between Labels**
- **Q:** When different labels (click, watch>30%, engagement) are MTL heads, can they conflict?
- **Key insight:** Yes, tasks can conflict:
  - High CTR vs high watch time optimization
  - Rare engagement signal (2-5%) pulls model away from common CTR signal (50%+)
  - Label imbalance creates gradient imbalance
- **Solution:** Task weighting, loss scaling, understanding task relationships
- **Status:** [x] Identified | TODO: Deep dive in Module 1.4 (MTL when does it help?), 4.8 (Class imbalance)

**Q7: Alternative - Composite Binary Label vs Multi-Task**
- **Q:** Instead of MTL, derive composite label? E.g., positive = (click AND watch>30%) OR engagement
- **Approach:** Single binary classification on engineered label
- **Pros:** Simpler, no weight tuning, explicit domain knowledge
- **Cons:** Loses fine-grained signals, hard to adjust later, information loss
- **Trade-off:** MTL learns relationships; composite embeds them at label level
- **Status:** [x] Answered | TODO: Deep dive in Module 2.4 (Labeling), 4.7-4.8 (Loss design)

---

#### Subsection 1.1.3: Why Three Stages?

**Key insight:** Each stage has different complexity, speed, and item count
- Stage 1 (Retrieval): 3B -> 100, ~50ms, simple model, optimize recall
- Stage 2 (Ranking): 100 -> 10, ~100ms, complex model, optimize precision
- Stage 3 (Re-ranking): 100 -> 10 reorder, ~10ms, simple algorithm, optimize diversity

> **SUPERSEDED 2026-09-02 - stages 2 and 3 above are wrong, and stage 3 is the defect
> this knowledge base spent a session removing.** Corrected:
>
> ```
> Retrieval     3B  -> 100   ~50ms    optimize recall
> Ranking       100 -> 50    ~100ms   optimize precision
> Re-ranking    50  -> 10    ~10ms    SELECT, not reorder
> ```
>
> **Why "reorder" is not a small wording issue.** Every diversity metric - category
> entropy, unique-creator ratio, mean intra-list similarity - is a function of *which
> items are present*, so it is unchanged by any permutation. A stage that receives 10
> items and returns the same 10 cannot move the metric it exists to move. Re-ranking
> must receive a pool larger than the slate and *select* from it.
>
> Saying "re-ranking reorders the top 10" in an interview invites exactly the follow-up
> you cannot answer: "then how does it change diversity?"
>
> Authoritative: core 1.1 (stage table), core 5.1 (the invariance arithmetic and why the
> pool is 50).

**No new Q&A entries for this subsection (built on prior understanding)**

---

#### Subsection 1.1.4: Problem Formulation

**Key distinction: Offline Problem != Online Problem**

**Offline (Training):**
- Given: 100M+ historical interactions
- Find: Models predicting engagement on held-out test set
- Optimize: AUC, Precision@10, nDCG@10
- Assumption: User preferences stable during period

**Online (Production):**
- Given: Real user, real-time request
- Find: Serve top-10 in 200-300ms
- Optimize: Real CTR, watch time, retention
- Challenge: Position bias, selection bias, feedback loops, delayed labels

**Why they diverge:**
- Offline assumes stable behavior; online has concept drift
- Offline has no position bias; online strongly does
- Offline is frozen; online has active feedback loops

**Q&A Pending (user will answer):**
1. If offline model achieves 0.93 AUC, guaranteed to improve production CTR?
2. Why model great at predicting watch time offline might fail online?

**Status:** TODO: Pending user answers

---

### Module 1.2: Neural Network Fundamentals
**Status:** Not yet covered

**Expected topics:**
- Activations (ReLU, sigmoid, softmax)
- Normalization (batch norm, layer norm)
- Dropout
- Optimization (SGD, Adam)
- Learning rate scheduling

---

### Module 1.3: Contrastive Learning Theory
**Status:** [x] Complete (8 checkpoint questions answered)

**Settled Understanding:**
- **InfoNCE loss:** Learns ranking principles (positive > negative), generalizes to unseen items (unlike cross-entropy)
- **Temperature parameter:** T=0.07 is empirical default; low T->sharp gradients (fast but overconfident early), high T->soft gradients (slow)
- **Diagnostic for T vs LR:** Smooth loss curve then plateau = temperature problem; oscillating loss = learning rate
- **In-batch negatives:** 3x faster training, gradient dilution per-negative (diminishing returns after batch=256)
- **Gradient sharpness:** T controls how sharp softmax output is -> larger gradients -> faster learning
- **Cold-start items:** Embeddings alone are weak for new items; need hybrid (embeddings + content features)
- **Why model doesn't collapse:** InfoNCE loss explicitly pushes negatives DOWN; principle generalizes to inference

**Deep dives deferred:**
- Q2: Gradient dilution mechanism (revisit batch size tuning later)
- Hard negative mining (Module 3.8)
- FAISS integration (Module 3.7)

---

### Module 1.4: Multi-Task Learning Theory
**Status:** [x] Complete (9 checkpoint questions answered)

**Settled Understanding:**
- **Task relationships:** Positive transfer (both signals improve together) vs negative transfer (signals conflict)
- **Class imbalance problem:** 2% engagement rate -> 20x smaller gradients than 50% CTR rate -> signal drowns out without weighting

> **SUPERSEDED 2026-09-02:** the ratio is **~25x**, not 20x - it is 50/2. Core 1.4 states
> 25x in three places. Core also sharpens what is 25x weaker: not the gradient overall
> (negatives still contribute, since the per-example gradient is p - y and is nonzero for
> them), but specifically the push toward the positive class. Authoritative: core 1.4.
- **Equal weights fail:** Simple approach doesn't work when task positive rates differ drastically
- **Fixed vs dynamic weighting:** Inverse frequency (simple) vs loss-weighted (adapts per-epoch)
- **Loss-weighted formula:** weight = loss (direct), NOT 1/loss (inverse); high-loss task gets high weight
- **Detecting conflicts:** Loss divergence (one improves while other worsens), or recall metric divergence
- **Resolving conflicts:** Identify ROOT cause (e.g., CTR vs engagement conflict, not "watch time conflicts" as symptom)
- **Over-weighting:** High weight -> large gradients -> oscillation if weight too extreme
- **MTL vs composite:** MTL provides per-task metrics (catch conflicts early); composite simpler but loses visibility

**Key misconception corrected:**
- User initially misidentified watch time as conflicting task (symptom)
- Correct: CTR and engagement conflict; watch time caught in middle
- Also corrected loss-weighted formula from 1/loss to direct loss weighting

**Deep dives deferred:**
- Learned task weighting (gradient-based, not manual tuning)
- Task-specific regularization for rare signals
- Hierarchical MTL (more than 3 tasks)

---

## Section 2: Data Pipeline & Features

### Module 2.1-2.5: Complete Coverage
**Status:** [x] Complete (3 key Q&A entries answered)

**Settled Understanding:**
- **Scale and sampling:** 500M users, 50M creators, 3B videos, 100M+ daily interactions -> stratified sample to 10M (maintain distribution)
- **Feature taxonomy:** 55 user features + 250 video features + context features; organize by importance (Tier 1-4)
- **Embedding dimensions:** Formula min(64, max(4, cardinality//2)) balances expressiveness vs overfitting
- **Normalization strategy:** Log scaling for power-law (views, engagement); min-max for bounded (age, percentiles); log if unsure
- **Labeling per stage:** Retrieval = binary click (fast feedback); ranking = multi-task (click, watch>30s, engagement)
- **Online vs offline training:** Offline waits 24h for complete labels; online retrains 6-12h on clicks, monitors watch time separately
- **Feedback delay solution:** Accept incomplete labels online (clicks only), validate on watch time metrics, weekly full retrains with complete data
- **Temporal split mandatory:** Train on past (Aug 1-25), test on future (Aug 28-31); prevents data leakage that destroys offline-online alignment
- **Data quality issues:** Position bias (location changes click rate 5x), selection bias (old model biases training data)

**Interview answer on feedback delay (smooth, 60s):**
> "In production, we face a feedback delay problem. When a user clicks a video, we get that signal immediately. But to know if they actually watched or engaged, we need to wait 5-30 minutes. For offline training, we can afford to wait 24 hours for complete labels - clicks, watch time, and engagement - so the model learns all three signals together. For online retraining, we choose fast + incomplete: retrain every 6 hours on clicks only, because trends change hourly. Clicks and early watch time correlate closely anyway. We monitor watch time separately to catch if the model drifts, and do a full retrain weekly with complete labels to correct any drift. So the strategy is: train fast on clicks to stay fresh, validate on watch time to catch problems, and do weekly deep retraining on complete data."

**Deep dives deferred:**
- Debiasing strategies (propensity weighting for position bias, explore/exploit for selection bias)
- Advanced feature interactions
- Streaming vs batch label collection

---

## Section 3: Retrieval Stage

### Modules 3.1-3.9

**Status:** Not yet covered (but referenced in Q1, Q2)

**Expected deep-dives:**
- Module 3.2: Two-tower architecture (clarify TTNN vs CF from Q2)
- Module 3.7-3.8: FAISS, ANN search, multiple sources (address Q1, Q3)

---

## Section 4: Ranking Stage

### Modules 4.1-4.11

**Status:** Not yet covered (but heavily referenced in Q&A)

**Expected deep-dives:**
- Module 4.7-4.8: Multi-task loss (Q4, Q6, Q7)
- Module 4.8: Class imbalance handling (Q6)

---

## Section 5: Re-Ranking Stage

### Modules 5.1-5.3

**Status:** Not yet covered

---

## Section 6: Evaluation & Production

### Modules 6.1-6.6

**Status:** Not yet covered (but referenced in Q&A)

**Expected deep-dives:**
- Module 6.4: Multiple retrieval sources (Q1, Q3)
- Module 6.6: Production cold-start handling (Q3)

---

## Section 7: Reflection & Integration

### Modules 7.1-7.2

**Status:** Not yet covered

---

---

## Quick Interview Prep Checklist

### [x] Settled Understanding (Can explain to senior engineer)
- [x] Scale problem & three-stage necessity
- [x] Stage roles: retrieval (recall), ranking (precision), re-ranking (diversity)
- [x] Business objectives: CTR vs watch time vs engagement, why all three matter
- [x] Offline vs online problem distinction
- [x] Multi-source retrieval for diversity/cold-start
- [x] CF (principle) vs TTNN (architecture) distinction
- [x] Neural network fundamentals (activations, normalization, regularization, optimization)
- [x] Contrastive learning (InfoNCE loss, why it generalizes, in-batch negatives)
- [x] Temperature parameter (what it does, how to tune, T vs LR diagnostics)
- [x] Multi-task learning (positive vs negative transfer, task weighting, conflict detection)
- [x] Class imbalance in tasks (rare signals drowned out, fixed vs dynamic weighting)
- [x] Data pipeline at scale (sampling, 292 features, Tier 1-4 importance)
- [x] Feature engineering (embedding dimensions formula, log vs min-max scaling)
- [x] Labeling strategy (retrieval binary vs ranking multi-task; why different)
- [x] Online vs offline training (offline waits, online retrains fast; validate on watch time)
- [x] Data leakage prevention (temporal split mandatory; random split breaks offline/online alignment)

### TODO: Pending Deep-Dives (Know basics, not expert level yet)
- [ ] Learned task weighting (gradient-based, automatic tuning)
- [ ] Hard negative mining for retrieval
- [ ] FAISS integration with L2 normalized embeddings
- [ ] Task-specific regularization for rare signals
- [ ] Hierarchical MTL (more than 3 tasks)
- [ ] Debiasing strategies (position bias, selection bias)

### Will Learn Later (Not yet covered)
- [ ] Retrieval architecture & multiple sources (Module 3)
- [ ] Ranking loss functions & training (Module 4)
- [ ] Re-ranking for diversity (Module 5)
- [ ] Production deployment & A/B testing (Module 6)

---

## Interview Strategy

**If asked about:** | **You know:** | **You don't yet:**
---|---|---
Architecture rationale | [x] Why three stages (scale x complexity) | Details of each model (TTNN specifics, DCNv2 design)
Business metrics | [x] CTR + watch time + engagement tradeoffs; class imbalance effects | How to actually train (loss functions, regularization)
Cold-start | [x] Need multiple sources; embeddings alone weak for new items | Which sources work best, weighting strategies, content-based features
Offline vs online | [x] They're different; data arrives slowly; retrain fast on incomplete data | How to bridge gap (A/B testing, full debiasing)
Data quality | [x] Sampling maintains distribution; temporal split prevents leakage; position/selection bias exists | Debiasing techniques (propensity weighting, explore/exploit)
Feature engineering | [x] Embedding dimensions formula; log vs min-max; sparse vs dense | FAISS details, embedding quality metrics, feature interactions
Signal combination | [x] MTL vs composite; task weighting; detect conflicts; online training on clicks | Learned weighting, hierarchical MTL, task-specific regularization
Retrieval training | [x] InfoNCE loss, temperature tuning, in-batch negatives, multi-task labeling | TTNN architecture, FAISS, hard negative mining

---

## Live Interview Simulation Results

**Conducted:** 2026-08-30, Post-Sections 1-2 Learning  
**Questions:** 9 (Q1-Q9)  
**Format:** Open-ended MLE interview on ranking systems

### Interview Q&A Index

| Q | Topic | Module | Q# | Result |
|---|-------|--------|-----|--------|
| Q1 | Three-stage architecture | 1.1 | Q41 | [x] Strong |
| Q2 | Signal selection | 1.1-1.4 | Q42 | [x] Strong |
| Q3 | Online training strategy | 2.4 | Q43 | [x] Strong |
| Q4 | Embedding dimensions | 2.3 | Q45 | Gap (empirical, not theoretical) |
| Q5 | Temporal split mechanism | 2.5 | Q48 | [x] Strong |
| Q6 | Temperature diagnostics | 1.3 | Q47 | [x] Strong |
| Q7 | Signal conflicts | 1.4 | Q46 | [x] Strong |
| Q8 | Weight tuning oscillation | 1.4 | Q46-follow | Gap (confused weight vs LR) |
| Q9 | Systems integration | Holistic | Q44 | [x] Strong |

### Gaps Logged & Clarified

**Gap 1: Embedding Formula Empirical Basis**
- **Q45:** User understood *what* formula does, not *why* these constants
- **Clarified:** 64 is empirical (diminishing returns), cardinality//2 is heuristic (not theoretical)
- **Status:** [in-progress] Need to internalize empirical vs theoretical distinction

**Gap 2: Task Weight vs Learning Rate Confusion**
- **Q46 Follow-up:** User said "reduce learning rate" when actual problem was "reduce task weight"
- **Clarified:** Task-specific oscillation -> task weight issue; global oscillation -> LR issue
- **Status:** [in-progress] Learn to distinguish task-level vs model-level instability

**Overall Score:** 7/9 strong answers (78%)  
**Interview Ready:** Yes, production-level understanding of Sections 1-2  
**Next Module:** Section 3 (Retrieval Stage)

---

*Last updated: 2026-08-30*
*Status: Modules 1.1-1.4, 2.1-2.5 complete; Section 1-2 arc finished. Module 3 (Retrieval Stage) next.*
