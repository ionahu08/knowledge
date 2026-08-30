# Learning Trajectory: MultiStageRanking

## Learning Pattern

### Your Thinking Style
- **Architecture-first:** Naturally thinks in systems (embeddings → vector DB → ANN retrieval → ranking)
- **Production-focused:** Asks about ensemble methods, blending sources, real-world implementation
- **Business-aware:** Understands long-term ecosystem health over short-term metrics
- **Precision-oriented:** Catches terminology nuances (CF ≠ TTNN; they are orthogonal concepts)

### Prerequisites & Foundations
- Strong understanding of embedding-based retrieval
- Familiar with collaborative filtering concepts
- Understands latency constraints drive architecture
- Thinks about diversity and ecosystem health

### Learning Sequence
1. Scale problem → motivated three-stage architecture
2. Retrieval stage (recall priority) → ranking stage (precision priority)
3. Business objectives (engagement signals) → diversity constraints
4. Single source limitation → ensemble retrieval sources

---

## Current Understanding

### What's clear ✅ (Modules 1.1-1.4, 2.1-2.5 Complete)

**Architecture & Problem:**
- Scale problem (3B items, 200-300ms latency → need stages)
- Three-stage architecture (retrieval, ranking, re-ranking)
- Each stage's job: retrieval (recall), ranking (precision), re-ranking (diversity)
- Offline problem ≠ online problem (A/B testing required)

**Business Metrics:**
- Three signals matter: CTR (interest) + watch time (satisfaction) + engagement (quality)
- Can't optimize just one; need all three
- Diversity matters for long-term platform health
- Multiple retrieval sources naturally solve diversity

**Neural Network Fundamentals:**
- Activations inject non-linearity (ReLU, sigmoid, softmax)
- Normalization stabilizes training (batch norm, layer norm, L2 norm)
- Regularization prevents overfitting (dropout, L1/L2, early stopping)
- Optimization algorithms: Adam is production standard
- Learning rate scheduling: cosine annealing by default
- How to speed up training: use cosine annealing (not increasing lr or batch size)

**Contrastive Learning for Retrieval:**
- InfoNCE loss learns ranking principles (positive > negative), not class mappings
- Generalizes to unseen items unlike cross-entropy
- Temperature controls gradient sharpness (T=0.07 default, diagnose by loss curve shape)
- In-batch negatives are efficient (3× faster) with diminishing returns after batch=256
- Gradient dilution: each negative contributes less as batch grows, but principle still works
- Cold-start items need hybrid approach (embeddings + content features)

**Multi-Task Learning for Signal Combination:**
- Task relationships: positive transfer (signals help each other) vs negative transfer (signals conflict)
- CTR ↔ Watch time: positive transfer (both driven by interest)
- CTR ↔ Engagement: negative transfer (clickbait vs genuine interest)
- Class imbalance amplifies conflict (2% engagement → 20× smaller gradient than 50% CTR)
- Equal weights fail: rare signals drowned out by abundant signals
- Fixed weights (inverse frequency) vs dynamic weights (loss-weighted)
- Loss-weighted strategy: direct weighting (weight = loss), not inverse
- Detect conflicts by loss divergence or recall metric imbalance
- Resolve by increasing weight on conflicting/rare task (not symptom task)

**Data Pipeline & Features:**
- Raw scale: 500M users, 50M creators, 3B videos, 100M+ daily interactions
- Sampling: stratified sampling to 10M maintains distribution, reduces compute
- Three feature categories: user (55), video (250), context (interaction-specific)
- Embedding dimensions: min(64, max(4, cardinality//2)) formula balances expressiveness/overfitting
- Normalization: log scaling for power-law distributions (views, engagement); min-max for bounded (age, percentiles)
- Labeling strategy: retrieval uses binary click; ranking uses multi-task (click, watch>30s, engagement)
- Online vs offline training: offline waits 24h for complete labels; online retrains 6-12h on clicks only, monitors watch time
- Feedback delay solution: accept incomplete labels online, validate offline, weekly full retrains
- Data quality issues: position bias, selection bias, label leakage
- Temporal split mandatory: train on past (Aug 1-25), test on future (Aug 28-31) to avoid data leakage

### What's in progress 🚧
- Module 3.1-3.3: Retrieval fundamentals (candidate generation, TTNN, embedding strategies)
- Hard negative mining for retrieval (Module 3.8)
- FAISS integration with embeddings (Module 3.7)
- Debiasing strategies (position bias, selection bias) (Module 6)

### What's still open ❓
- Module 3.4-3.9: Retrieval complete pipeline (vector search, FAISS, hard negatives, multiple sources)
- **CLIP Deep-Dive (Resume Interview Prep):** Need to compare BERT/ResNet/CLIP-Text/CLIP-Image for interview answers (Q55, pending after Section 3)
- Module 4: Ranking loss functions and multi-task design
- Module 5: Re-ranking for diversity
- Module 6: Production deployment & A/B testing
- Module 7: Reflection & integration

---

## Concept Connections

**Scale Problem** 
→ drives three-stage architecture
→ retrieval (recall) vs ranking (precision)
→ multiple sources improve recall without harming precision
→ diversity as business objective

**Ensemble Retrieval**
→ naturally solves diversity
→ requires duplicate handling
→ influences what ranking stage receives

**Long-term vs Short-term**
→ engagement signals (CTR, watch time, likes)
→ diversity constraints
→ platform ecosystem sustainability

---

*Last updated: 2026-08-27*
