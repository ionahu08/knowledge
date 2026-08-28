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

### What's clear ✅
- Scale problem (3B items, 200-300ms latency → need stages)
- Three-stage architecture (retrieval, ranking, re-ranking)
- Retrieval should optimize for recall (not precision)
- Ranking should optimize for precision (fewer items, more time)
- Diversity matters for long-term platform health
- Multiple retrieval sources improve coverage

### What's in progress 🚧
- Business objectives (CTR vs watch time vs engagement signals)
- Why diversity optimization often fails at re-ranking stage
- Duplicate handling across retrieval sources
- Feature engineering and why it matters

### What's still open ❓
- Neural network fundamentals (activations, normalization, optimization)
- Contrastive learning theory (InfoNCE loss, temperature, in-batch negatives)
- Multi-task learning strategies
- Class imbalance handling in ranking
- Production deployment & A/B testing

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
