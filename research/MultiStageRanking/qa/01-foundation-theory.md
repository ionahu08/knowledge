# Q&A: Part 1 - Foundation & Theory

**Topics covered:**
- 1.1 Problem Definition & Business Objectives
- 1.2 Neural Network Fundamentals
- 1.3 Contrastive Learning Theory
- 1.4 Multi-Task Learning Theory

**Purpose:** Append-only record of questions asked and settled answers from Part 1 modules.

---

## Q&A Entries (Chronological)

### 1. Multiple Retrieval Sources & Ensembling

> **Q:** Beyond TTNN collaborative filtering, what other retrieval sources can be considered? How do you blend results from different sources?

**Summary:** Real systems use ensemble retrieval—multiple sources combined to improve coverage and diversity:
- Neural Collaborative Filtering (TTNN)
- Content-Based (similarity to past items)
- Popularity-Based (trending, helps new creators)
- Graph-Based (social, creator connections)
- Keyword/Search-Based

Blending example: 40 videos from TTNN + 30 popularity + 20 content-based + 10 graph = 100 candidates for ranking.

**Why it matters:** Solves the diversity problem naturally; new creators can surface through multiple sources rather than only collaborative filtering.

**Deep dive needed:** Duplicate handling across sources, weighting strategies, cold-start handling per source.

*Context: Part 1.1 discussion on scale problem and three-stage architecture*

---

### 2. Terminology: Collaborative Filtering vs Two-Tower Architecture

> **Q:** Is TTNN the same as Collaborative Filtering? I thought CF was independent from TTNN.

**Clarification:** 
- **Two-Tower Neural Network (TTNN)** = *Architecture* (how you implement)
  - User tower + item tower + similarity computation
- **Collaborative Filtering (CF)** = *Principle* (what you optimize)
  - Learn from user-item interactions ("users who liked X also liked Y")

CF can be implemented multiple ways (matrix factorization, TTNN, graph-based, etc.). TTNN is one implementation of CF, not synonymous with it.

**Better terminology:** "Neural Collaborative Filtering using TTNN" vs "Traditional CF using Matrix Factorization"

**Deep dive needed:** When to use each CF implementation; trade-offs between them; hybrid approaches mixing CF with content.

*Context: Part 1.1 discussion on retrieval sources*

---

*Last updated: 2026-08-27*
