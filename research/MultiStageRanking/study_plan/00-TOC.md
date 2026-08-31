# Study Plan: Multi-Stage Ranking Systems

**Generic Knowledge Base** for understanding multi-stage ranking/recommendation systems  
**Examples:** Kuailive (live streaming), YouTube (video recs), TikTok, e-commerce, job matching, etc.

**Last updated:** 2026-08-27  
**Status:** Partial - Part 1 partially complete, Part 2 complete, Parts 3-7 not yet written

## Writing Status Summary

| Part | Topic | Modules | Status |
|------|-------|---------|--------|
| **1** | Foundation & Theory | 4 | ✅ 3/4 written (missing 1.4 MTL) |
| **2** | Data Pipeline | 1 file | ✅ Complete |
| **3** | Retrieval Stage | 9 | 🚧 Not written |
| **4** | Ranking Stage | 11 | 🚧 Not written |
| **5** | Re-Ranking Stage | 3 | 🚧 Not written |
| **6** | Evaluation & Production | 6 | 🚧 Not written |
| **7** | Reflection & Integration | 2 | 🚧 Not written |
| **TOTAL** | **Generic Knowledge** | **36+ modules** | **~10% complete** |

**What's written:**
- ✅ 01-problem-and-objectives.md
- ✅ 02-data-pipeline.md
- ✅ 03-fundamentals-neural-networks.md
- ✅ 04-fundamentals-contrastive-learning.md

**What needs to be written (after you finish Part 1):**
- 1.4 Multi-Task Learning Theory (completes Part 1)
- 05-17 modules (Parts 3-7 entire)

## Key Principle

This study plan teaches **generic principles** that apply to ANY multi-stage ranking system:
- Short-video platform example: 500M users, 50M creators, 3B videos (but concepts transfer)
- Same architecture solves YouTube recommendations, e-commerce search, job matching, social feeds
- Learn principles, then recognize patterns in different domains

## Study Structure (Organized by Topic, Not Time)

This plan is organized by **logical topic flow**, not duration:
1. **Foundation:** Theory needed before building anything
2. **Data:** Understanding data and features  
3. **Retrieval Stage:** Fast candidate generation (Purpose → architecture → training → inference → evaluation)
4. **Ranking Stage:** Precise scoring (Purpose → architecture → training → inference → evaluation)
5. **Re-Ranking Stage:** Diversity/business constraints
6. **Evaluation & Production:** Measuring impact and deploying
7. **Reflection:** Design trade-offs, alternatives, lessons

Each stage follows the same pattern: **Purpose (WHY) → Architecture (WHAT) → Training (HOW TO OPTIMIZE) → Inference (DEPLOYMENT) → Evaluation (MEASURE)**

---

## Complete Module Map

### Part 1: Foundation & Theory
*Prerequisites for understanding everything else. Read first.*

| Module | File | Topics | Status |
|--------|------|--------|--------|
| **1.1** Problem Definition | `01-problem-and-objectives.md` | Business objectives (engagement/latency/diversity), candidate generation problem, 3-stage rationale | ✅ Complete |
| **1.2** Neural Network Fundamentals | `03-fundamentals-neural-networks.md` | Activations (ReLU), normalization (LayerNorm), dropout, optimization, learning rate | ✅ Complete |
| **1.3** Contrastive Learning Theory ⭐ | `04-fundamentals-contrastive-learning.md` | Softmax → cross-entropy → InfoNCE, temperature, in-batch negatives, L2 normalization | ✅ Complete |
| **1.4** Multi-Task Learning Theory | `09-fundamentals-multitask-learning.md` | Why MTL, task relationships, shared representations, loss weighting strategies | 🚧 Ready |

**Expected outcomes after Part 1:**
- Understand business context and why 3-stage design
- Know neural network components and choices
- Understand InfoNCE loss from first principles
- Know when/why multi-task learning helps

---

### Part 2: Data Pipeline & Features
*Everything about data: raw → features → labels → train/val/test split*

| Module | File | Topics | Status |
|--------|------|--------|--------|
| **2.1** Data Pipeline Overview | `02-data-pipeline.md` (Part 1) | Raw dataset (500M users, 50M creators, 3B videos, 100M+ interactions sampled) | ✅ Complete |
| **2.2** Feature Taxonomy & Importance | `02-data-pipeline.md` (Part 2) | 55 user features, 250 item features, multimodal, temporal context | ✅ Complete |
| **2.3** Feature Engineering Techniques | `02-data-pipeline.md` (Part 3-4) | Embeddings (formula: min(64, max(4, cardinality/2))), normalization, text/image encoding | ✅ Complete |
| **2.4** Labeling Strategy | `02-data-pipeline.md` (Part 5) | Why different labels per stage (retrieval: click, ranking: multi-task) | ✅ Complete |
| **2.5** Data Split & Leakage Prevention | `02-data-pipeline.md` (Part 6) | Temporal split (no future data leakage), train 80% / val 10% / test 10% | ✅ Complete |

**Expected outcomes after Part 2:**
- Know every feature and why it matters
- Understand feature engineering trade-offs
- Know labeling strategy per stage
- Understand temporal split importance

---

### Part 3: Retrieval Stage
*Find top-100 candidates fast. High recall (don't miss relevant items), low latency (~50ms).*

| Module | File | Topics | Status |
|--------|------|--------|--------|
| **3.1** Purpose & Problem Framing | `05-retrieval-stage-architecture.md` (Part 1) | Why retrieval: 10B+ pairs, must narrow to 100 fast, goal is recall not precision | 🚧 Ready |
| **3.2** Architecture Overview | `05-retrieval-stage-architecture.md` (Part 2) | Two-tower design (user tower + item tower), embeddings, MLP blocks | 🚧 Ready |
| **3.3** Architecture Details | `05-retrieval-stage-architecture.md` (Part 3-5) | Embedding layers, MLP blocks [1024→512], LayerNorm, ReLU, dropout, L2 norm | 🚧 Ready |
| **3.4** Training: Loss Function | `06-retrieval-stage-training.md` (Part 1) | InfoNCE loss, temperature τ=0.07, why this loss, gradient flow | 🚧 Ready |
| **3.5** Training: Sampling Strategy | `06-retrieval-stage-training.md` (Part 2) | In-batch negatives (4096 batch = 4095 negatives), vs hard negative mining | 🚧 Ready |
| **3.6** Training: Hyperparameters | `06-retrieval-stage-training.md` (Part 3) | Batch size 4096, LR 0.001, warmup, gradient clip 1.0, early stopping, convergence | 🚧 Ready |
| **3.7** Inference: FAISS & ANN | `07-retrieval-stage-inference.md` (Part 1-2) | Approximate nearest neighbor, FAISS indexing, offline embedding precompute, online query | 🚧 Ready |
| **3.8** Inference: Multiple Sources | `07-retrieval-stage-inference.md` (Part 3) | Why diversify retrieval sources, collaborative filtering, content-based, popularity, graph-based | 🚧 Ready |
| **3.9** Evaluation: Metrics | `08-retrieval-stage-evaluation.md` | Recall@100 = 0.39, interpretation, tradeoff with ranking stage | 🚧 Ready |

**Expected outcomes after Part 3:**
- Explain two-tower architecture and why it's chosen
- Understand InfoNCE loss deeply
- Know in-batch negatives vs alternatives
- Know FAISS works and inference speed-accuracy tradeoffs
- Interpret recall metrics and retrieval-ranking tradeoff

---

### Part 4: Ranking Stage
*Score 100 items precisely using multiple engagement signals. High precision (~44% top-10 clicked), moderate latency (~100ms).*

| Module | File | Topics | Status |
|--------|------|--------|--------|
| **4.1** Purpose & Problem Framing | `10-ranking-stage-architecture.md` (Part 1) | Why ranking: refine 100 candidates, goal is precision, multi-task engagement | 🚧 Ready |
| **4.2** Formula Reference ⭐ | `04A-formula-reference-ranking.md` | All loss functions (BCE, CE, MSE, InfoNCE), evaluation metrics (nDCG, Precision@k, Recall@k, ROC-AUC, PR-AUC), regularization (L1/L2), loss mismatches | ✅ Complete |
| **4.2b** Features for Ranking | `10-ranking-stage-architecture.md` (Part 2) | Same 292 + 30 new real-time features (CTR windows, video trends, pairwise signals) | 🚧 Ready |
| **4.3** Architecture Overview ⭐ | `05-ranking-stage-architecture.md` | Why ranking architecture differs from retrieval, DCNv2 design, explicit (cross) interactions, implicit (deep) interactions, multi-task output | ✅ Complete |
| **4.4** Architecture: Cross Network ⭐ | `06-ranking-cross-network.md` | Cross network formula, low-rank factorization (rank-32), layer-by-layer interactions, gradient flow, production tuning | ✅ Complete |
| **4.5** Architecture: Deep Network | `10-ranking-stage-architecture.md` (Part 5) | MLP blocks [1024, 512, 256], implicit interactions, activation/regularization | 🚧 Ready |
| **4.6** Architecture: Task Heads | `10-ranking-stage-architecture.md` (Part 6) | 4 heads (is_click, watch>30s, is_like, watch_duration), linear layers, output formats | 🚧 Ready |
| **4.7** Training: Multi-Task Loss | `11-ranking-stage-training.md` (Part 1-2) | Loss per task (BCE for binary, MSE for regression), composite loss, task weighting | 🚧 Ready |
| **4.8** Training: Class Imbalance ⭐ | `11-ranking-stage-training.md` (Part 3) | 90% negatives problem, pos_weight strategy vs downsampling, gradient implications | 🚧 Ready |
| **4.9** Training: Hyperparameters | `11-ranking-stage-training.md` (Part 4) | Batch size 4096, LR 0.001, embedding dim formula, early stopping, no L1/L2 | 🚧 Ready |
| **4.10** Inference: Scoring | `12-ranking-stage-evaluation.md` (Part 1) | Feature hydration, batch forward pass, composite score (0.8*click + 0.1*watch + 0.1*like) | 🚧 Ready |
| **4.11** Evaluation: Metrics ⭐ | `12-ranking-stage-evaluation.md` (Part 2) | AUC 0.923, Precision@10 0.44, nDCG@10 0.89, RMSE 0.67, metric interpretation | 🚧 Ready |

**Expected outcomes after Part 4:**
- Understand DCNv2 architecture and why chosen
- Explain explicit (cross) vs implicit (deep) interactions
- Know low-rank factorization in cross networks
- Understand multi-task learning and loss composition
- Know class imbalance strategies in detail
- Interpret ranking metrics and business trade-offs

---

### Part 5: Re-Ranking Stage
*Adjust final ranking for diversity. Trade off engagement for ecosystem health.*

| Module | File | Topics | Status |
|--------|------|--------|--------|
| **5.1** Purpose & Problem Framing | `13-reranking-stage.md` (Part 1) | Rich-get-richer loop, diversity objective, engagement-diversity tradeoff | 🚧 Ready |
| **5.2** MMR Algorithm | `13-reranking-stage.md` (Part 2) | Maximal marginal relevance formula, λ parameter, greedy selection | 🚧 Ready |
| **5.3** Results & Interpretation | `13-reranking-stage.md` (Part 3) | nDCG delta -0.024%, diversity delta ~0%, what this means | 🚧 Ready |

**Expected outcomes after Part 5:**
- Explain MMR algorithm and parameter tuning
- Understand why diversity optimization failed here (suggests ranking already diverse)
- Know when to optimize at ranking vs re-ranking stage

---

### Part 6: Evaluation & Production
*How to measure real impact and deploy at scale.*

| Module | File | Topics | Status |
|--------|------|--------|--------|
| **6.1** Offline Evaluation | `14-evaluation-framework.md` (Part 1-2) | Why offline eval, metrics per stage, validation protocol, limitations | 🚧 Ready |
| **6.2** Online Evaluation ⭐ (Missing) | `14-evaluation-framework.md` (Part 3) | A/B testing framework, statistical testing, offline-online gap, debiasing | 🚧 Ready |
| **6.3** Latency Budget & Optimization | `15-deployment-and-production.md` (Part 1) | 200-300ms budget breakdown, optimization strategies (caching, batching, quantization) | 🚧 Ready |
| **6.4** Multiple Retrieval Sources | `15-deployment-and-production.md` (Part 2) | Why diversify sources, collaborative filtering, content-based, popularity, graph-based, social | 🚧 Ready |
| **6.5** Caching & Pre-computation | `15-deployment-and-production.md` (Part 3) | What to cache, invalidation strategy, offline pre-rank vs online | 🚧 Ready |
| **6.6** Model Serving & Updates | `15-deployment-and-production.md` (Part 4) | Online serving architecture, model versioning, canary deployment, rollback | 🚧 Ready |

**Expected outcomes after Part 6:**
- Design an A/B testing framework
- Understand offline-online metric divergence
- Know deployment trade-offs and optimization strategies
- Understand production architecture and monitoring

---

### Part 7: Reflection & Integration
*Why these choices? What worked? What would you change?*

| Module | File | Topics | Status |
|--------|------|--------|--------|
| **7.1** Design Choices & Alternatives ⭐ | `16-design-choices-and-alternatives.md` | Why TTNN vs single-tower? Why DCNv2 vs DeepFM/AutoInt? Why InfoNCE vs triplet loss? | 🚧 Ready |
| **7.2** Lessons Learned | `17-lessons-and-future-work.md` | What worked well, what didn't, if rebuilding what changes | 🚧 Ready |

**Expected outcomes after Part 7:**
- Articulate tradeoffs of architectural choices
- Explain why alternatives were chosen or rejected
- Identify improvements for next iteration

---

## How to Use This Plan

### Learning Progression

**Start with Part 1 (Foundation):**
- Must understand problem, neural networks, contrastive learning, multi-task learning BEFORE architecture
- This is theory, grounded in your system

**Then Part 2 (Data):**
- Understanding data is prerequisite for understanding any modeling choice
- Features drive architecture (high-dim input → need embeddings)

**Then Parts 3-5 (Stages):**
- Each stage follows same pattern: Purpose → Architecture → Training → Inference → Evaluation
- Read in order; each builds on prior understanding

**Then Part 6 (Production):**
- Knowing models is useless if you can't deploy/evaluate
- Production constraints (latency) explain architectural choices

**Finally Part 7 (Reflection):**
- Now you're equipped to understand tradeoffs
- Compare alternatives makes sense once you know the system deeply

### How Each Module Works

1. **Read the module end-to-end** (20-30 min for foundational, 30-40 for architecture)
2. **Answer 5 checkpoint questions** (test understanding, not recall)
3. **Ask clarifying questions** - I explain deeply, use examples
4. **Log settled answers to qa.md** (append-only record)
5. **Move to next module** only when confident

### Recording Your Learning

- **qa.md:** Append questions & settled answers (provenance layer)
- **trajectory.md:** Update after each part (your learning progression)
- **weakness.md:** Flag concepts that needed re-teaching
- **core.md:** Consolidate when ~5-10 related qa.md entries exist (textbook-style reference)

---

## Estimated Learning Time (Per Part)

| Part | Topic | Duration | Modules |
|------|-------|----------|---------|
| **1** | Foundation & Theory | 10-12 hours | 4 modules |
| **2** | Data Pipeline & Features | 3-4 hours | All in one file |
| **3** | Retrieval Stage | 12-14 hours | 9 modules |
| **4** | Ranking Stage | 14-16 hours | 11 modules |
| **5** | Re-Ranking Stage | 2-3 hours | 3 modules |
| **6** | Evaluation & Production | 8-10 hours | 6 modules |
| **7** | Reflection | 4-5 hours | 2 modules |
| **TOTAL** | End-to-End Understanding | **53-64 hours** | **38 modules** |

**Pacing suggestion:** 4-6 hours/week = 10-15 weeks of deliberate study (not rushing)

---

## Prerequisites Assumed

- **Python/PyTorch basics:** Can read code, understand tensors, matrix operations
- **Linear algebra:** Matrix multiplication, norms, dot product, basic concepts
- **Basic statistics:** Mean, variance, distributions, probability
- **Calculus:** Derivatives, chain rule (conceptual, not proofs)
- **Machine learning basics:** Classification, regression, train/test splits

**Not required:** NLP/CV expertise, production ML ops experience, distributed systems knowledge

---

## Learning Checkpoint System

### After Each Module (5 questions per module)
- Tests **understanding**, not recall
- Flags misconceptions before moving on
- If any question feels shaky → re-read section or ask clarification

### After Each Part (comprehensive checkpoint)
- 10-question integration test (cross-module connections)
- Consolidate related qa.md entries into trajectory.md
- Identify remaining gaps

### After Full Study Plan
- **Consolidate to core.md:** Textbook-style reference organized pedagogically
- **End-to-end walkthrough:** User request → retrieval → ranking → re-ranking → response
- **Reflection:** What surprised you? What would you change if rebuilding?

---

## How This Connects to Knowledge Base

**Study Plan** guides *what* to learn (structure and sequence)  
**Knowledge Base** records *your* learning journey (qa.md, trajectory.md, weakness.md, core.md)

### During Study:
1. Answer checkpoint questions (understand deeply)
2. Ask clarifying questions (I explain, use examples)
3. Log settled understanding to **qa.md** (append-only)
4. Move to next module only when confident

### After Each Part:
1. Update **trajectory.md** with learning progression
2. Flag concepts in **weakness.md** that needed re-teaching
3. Identify patterns in your learning (when do you struggle?)

### After Full Study:
1. Consolidate **qa.md** entries into **core.md** (textbook reference)
2. Review **weakness.md** (what needs reinforcement?)
3. You now have comprehensive reference + understanding of your learning style

---

## Study Philosophy

**Depth First, Not Breadth**
- Better to understand 1 concept deeply than 10 concepts shallowly
- Push back if explanations skip steps or feel hand-wavy
- "I don't understand" is progress (shows boundary of current knowledge)

**Connected Learning**
- Each module builds on prior modules intentionally
- Theory first (Part 1) → Data (Part 2) → Architecture (Parts 3-5) → Production (Part 6) → Reflection (Part 7)
- This order prevents "how do I apply this?" questions with no answer

**Verification Built In**
- 5 checkpoint questions per module test actual understanding
- Not multiple choice (which can hide gaps)
- Can be answered in writing or verbally
- Reveals exactly where confusion remains

---

## Getting Started

**Step 1:** Read this entire TOC (takes 10-15 min)  
**Step 2:** Start Part 1, Module 1.1: `01-problem-and-objectives.md`  
**Step 3:** Work through the module, answer 5 checkpoint questions  
**Step 4:** Ask any clarifying questions; I'll explain deeply  
**Step 5:** Once confident, log to qa.md and move to next module  

**Don't skip the checkpoint questions.** They're not busywork—they're your verification system.

---

**Ready to start?** Open `01-problem-and-objectives.md` and begin Module 1.1
