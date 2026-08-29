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

### What's clear ✅ (Module 1 Complete)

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

### What's in progress 🚧
- How to combine multiple signals (multi-task learning, task weighting)
- Contrastive learning for retrieval training
- Feature engineering and normalization strategies

### What's still open ❓
- Module 1.3: Contrastive learning theory (InfoNCE loss, temperature, in-batch negatives)
- Module 1.4: Multi-task learning strategies and conflicts
- Module 2: Data pipeline, feature engineering, labeling strategies
- Module 4: Ranking loss functions and multi-task design
- Module 6: Production deployment & A/B testing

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
