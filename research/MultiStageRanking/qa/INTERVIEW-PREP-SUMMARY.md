# Interview Prep: Q&A Summary by Module

**Quick reference for pre-interview review (2 hours)**

Master index of all questions asked during learning, organized by section/module/subsection. Includes settled answers and pending deep-dives.

---

## Section 1: Foundation & Theory

### Module 1.1: Problem Definition & Business Objectives

#### Subsection 1.1.1: The Scale Problem
**Key insight:** 3B videos × 200-300ms latency → candidate generation problem requires multi-stage architecture

**No Q&A entries yet for this subsection**

---

#### Subsection 1.1.2: Business Objectives

**Q1: Multiple Retrieval Sources & Ensembling**
- **Q:** Beyond TTNN collaborative filtering, what other retrieval sources exist? How do you blend them?
- **Answer:** Use ensemble retrieval: TTNN (40) + Popularity (30) + Content-Based (20) + Social Graph (10) = 100 candidates
- **Why it matters:** Multiple sources naturally solve diversity problem; new creators can surface through non-relevance sources
- **Deep dive needed:** Duplicate handling, weighting strategies, cold-start per-source
- **Status:** ✅ Answered | 🚧 Deep dive in Module 6.4, 6.6

**Q2: Terminology - Collaborative Filtering vs Two-Tower Architecture**
- **Q:** Is TTNN same as Collaborative Filtering? Aren't they independent?
- **Answer:** CF = principle (learn from interactions), TTNN = architecture (user + item towers)
- **Correct terminology:** "Neural Collaborative Filtering using TTNN" vs "Traditional CF using Matrix Factorization"
- **Status:** ✅ Clarified | 🚧 Deep dive in Module 3.2

**Q3: Cold-Start Problem for New Creators**
- **Q:** All metrics (CTR, watch time, engagement) require interaction history. How handle new creators?
- **Key insight:** New creators have zero signals → need separate retrieval sources (popularity, content-based)
- **Solution sketch:** Popularity-based source, creator reputation bootstrapping, explore/exploit allocation
- **Status:** ✅ Identified | 🚧 Deep dive in Module 6.4, 6.6 (Production cold-start)

**Q4: How to Combine Multiple Signals (CTR + Watch Time + Engagement)**
- **Q:** How combine three signals? Multi-task with weights? Other approaches?
- **Approaches:**
  1. Multi-task learning (separate heads, weighted combination)
  2. Composite label engineering (derive single binary label)
  3. Weighted ensemble at inference (w1×p_click + w2×p_watch + w3×p_engagement)
  4. Learning-to-rank (learn combination function)
- **Trade-offs:** Separate heads preserve signal relationships; composite label is simpler but loses info
- **Status:** ✅ Identified approaches | 🚧 Deep dive in Module 1.4 (MTL theory), 4.7-4.8 (Ranking loss)

**Q5: Watch Time Bias Toward Long Videos**
- **Q:** Raw watch_duration favors long videos. Is completion rate (%) better?
- **Answer:** Both useful:
  - Raw duration: captures time spent (engagement)
  - Completion rate: captures satisfaction independent of length
  - Consider: "User watched 80% of 30s video" ≠ "User watched 80% of 10m video"
- **Status:** ✅ Answered | 🚧 Deep dive in Module 2.3-2.4 (Feature engineering, labeling)

**Q6: Multi-Task Learning Conflicts Between Labels**
- **Q:** When different labels (click, watch>30%, engagement) are MTL heads, can they conflict?
- **Key insight:** Yes, tasks can conflict:
  - High CTR vs high watch time optimization
  - Rare engagement signal (2-5%) pulls model away from common CTR signal (50%+)
  - Label imbalance creates gradient imbalance
- **Solution:** Task weighting, loss scaling, understanding task relationships
- **Status:** ✅ Identified | 🚧 Deep dive in Module 1.4 (MTL when does it help?), 4.8 (Class imbalance)

**Q7: Alternative - Composite Binary Label vs Multi-Task**
- **Q:** Instead of MTL, derive composite label? E.g., positive = (click AND watch>30%) OR engagement
- **Approach:** Single binary classification on engineered label
- **Pros:** Simpler, no weight tuning, explicit domain knowledge
- **Cons:** Loses fine-grained signals, hard to adjust later, information loss
- **Trade-off:** MTL learns relationships; composite embeds them at label level
- **Status:** ✅ Answered | 🚧 Deep dive in Module 2.4 (Labeling), 4.7-4.8 (Loss design)

---

#### Subsection 1.1.3: Why Three Stages?

**Key insight:** Each stage has different complexity, speed, and item count
- Stage 1 (Retrieval): 3B → 100, ~50ms, simple model, optimize recall
- Stage 2 (Ranking): 100 → 10, ~100ms, complex model, optimize precision
- Stage 3 (Re-ranking): 100 → 10 reorder, ~10ms, simple algorithm, optimize diversity

**No new Q&A entries for this subsection (built on prior understanding)**

---

#### Subsection 1.1.4: Problem Formulation

**Key distinction: Offline Problem ≠ Online Problem**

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

**Status:** 🚧 Pending user answers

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
**Status:** Not yet covered

**Expected topics:**
- Softmax vs cross-entropy
- InfoNCE loss
- Temperature parameter
- In-batch negatives vs hard negative mining
- L2 normalization

---

### Module 1.4: Multi-Task Learning Theory
**Status:** Not yet covered (but heavily referenced in Q&A)

**Expected topics (from Q4, Q6, Q7):**
- When does MTL help?
- Task relationships (positive/negative transfer)
- Shared representations
- Loss weighting strategies
- Conflict detection

---

## Section 2: Data Pipeline & Features

### Module 2.1-2.5: Data Pipeline Overview

**Status:** Not yet covered (but referenced in Q3, Q5, Q7)

**Expected topics (from Q&A):**
- 2.3: Feature Engineering - normalization, handling long-biased features
- 2.4: Labeling Strategy - composite vs multi-task labels, watch time normalization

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

### ✅ Settled Understanding (Can explain to senior engineer)
- [ ] Scale problem & three-stage necessity
- [ ] Stage roles: retrieval (recall), ranking (precision), re-ranking (diversity)
- [ ] Business objectives: CTR vs watch time vs engagement, why all three matter
- [ ] Offline vs online problem distinction
- [ ] Multi-source retrieval for diversity/cold-start
- [ ] CF (principle) vs TTNN (architecture) distinction

### 🚧 Pending Deep-Dives (Know basics, not expert level yet)
- [ ] How to combine signals (MTL vs composite label trade-offs)
- [ ] Multi-task learning conflicts & resolution
- [ ] Feature engineering (watch time bias, normalization)
- [ ] Production cold-start strategies
- [ ] Class imbalance in ranking

### ❓ Will Learn Later (Not yet covered)
- [ ] Neural network fundamentals (Module 1.2)
- [ ] Contrastive learning theory (Module 1.3)
- [ ] Multi-task learning theory (Module 1.4)
- [ ] Data pipeline & labeling details (Module 2)
- [ ] Retrieval architecture & FAISS (Module 3)
- [ ] Ranking loss functions & training (Module 4)
- [ ] Production deployment & A/B testing (Module 6)

---

## Interview Strategy

**If asked about:** | **You know:** | **You don't yet:**
---|---|---
Architecture rationale | ✅ Why three stages (scale × complexity) | Details of each model (TTNN specifics, DCNv2 design)
Business metrics | ✅ CTR + watch time + engagement tradeoffs | How to actually train on these (loss functions)
Cold-start | ✅ Need multiple sources | Which sources work best, weighting strategies
Offline vs online | ✅ They're different | How to bridge gap (A/B testing, debiasing)
Feature engineering | ✅ Completion rate > raw duration | Specific techniques, normalization formulas
Multi-tasking | ✅ Can use separate heads or composite label | MTL theory, when it helps vs hurts

---

*Last updated: 2026-08-29*
*Status: Module 1.1 complete, pending answers to 1.1.4 checkpoint questions*
