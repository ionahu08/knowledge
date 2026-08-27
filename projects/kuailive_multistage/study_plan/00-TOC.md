# Study Plan: Multi-Stage Recommendation System (Kuaishou Live Streaming)

**Last updated:** 2026-08-27  
**Status:** In progress - foundational modules

## Study Structure

This plan is organized by learning progression: foundational concepts → architecture → training → evaluation → production → reflection.

Each module is designed for deep understanding, not surface-level knowledge. You'll ask clarifying questions as you progress, which feed into the qa.md learning record.

---

## Module Index (Reading Order)

### Phase 1: Problem Setup & Fundamentals (Weeks 1-2)

| Module | File | Topics | Depth | Status |
|--------|------|--------|-------|--------|
| 1. Problem & Objectives | `01-problem-and-objectives.md` | Business goals, 3-stage rationale, latency constraints | Foundational | Ready |
| 2. Data Pipeline | `02-data-pipeline.md` | Feature taxonomy, engineering, labeling, data split | Deep | Ready |
| 3. Neural Network Fundamentals | `03-fundamentals-neural-networks.md` | Activations, normalization, dropout, optimization basics | Deep | Ready |
| 4. Contrastive Learning Theory | `04-fundamentals-contrastive-learning.md` | Softmax, cross-entropy, InfoNCE, temperature | Deep | Ready |

**Expected outcomes after Phase 1:**
- Understand why this problem requires a 3-stage design
- Be able to explain every feature and its role
- Know softmax/cross-entropy math cold
- Understand temperature parameter intuition

---

### Phase 2: Retrieval Stage (Weeks 3-4)

| Module | File | Topics | Depth | Status |
|--------|------|--------|-------|--------|
| 5. Retrieval Architecture | `05-retrieval-stage-architecture.md` | Two-tower design, embedding layers, MLP blocks | Deep | Ready |
| 6. Retrieval Training | `06-retrieval-stage-training.md` | InfoNCE loss, in-batch negatives, hyperparameters, convergence | Deep | Ready |
| 7. ANN & FAISS | `07-retrieval-stage-inference.md` | FAISS fundamentals, offline/online inference, multiple retrieval sources | Deep | Ready |
| 8. Retrieval Evaluation | `08-retrieval-stage-evaluation.md` | Recall@100 interpretation, metrics, baselines | Deep | Ready |

**Expected outcomes after Phase 2:**
- Explain why dot product + L2 norm makes geometric sense
- Understand in-batch negatives vs hard negative mining
- Know how FAISS works and why it's chosen
- Interpret recall metrics and understand retrieval-ranking tradeoff

---

### Phase 3: Ranking Stage - Theory (Week 5)

| Module | File | Topics | Depth | Status |
|--------|------|--------|-------|--------|
| 9. Multi-Task Learning Theory | `09-fundamentals-multitask-learning.md` | MTL motivation, task relationships, shared representations, loss weighting | Deep | Ready |

**Expected outcomes after Phase 3:**
- Explain when MTL helps vs hurts
- Understand task interference and positive transfer
- Know different loss weighting strategies and their trade-offs

---

### Phase 4: Ranking Stage - Architecture & Training (Weeks 6-7)

| Module | File | Topics | Depth | Status |
|--------|------|--------|-------|--------|
| 10. Ranking Architecture | `10-ranking-stage-architecture.md` | DCNv2 components, cross networks, deep networks, task heads | Deep | Ready |
| 11. Ranking Training | `11-ranking-stage-training.md` | Multi-task loss, class imbalance strategies, hyperparameters | Deep | Ready |
| 12. Ranking Evaluation | `12-ranking-stage-evaluation.md` | AUC, Precision@10, nDCG@10, RMSE interpretation | Deep | Ready |

**Expected outcomes after Phase 4:**
- Understand what explicit vs implicit feature interactions mean
- Explain low-rank factorization in cross networks (why and how)
- Know class imbalance strategies in detail (not just names)
- Interpret ranking metrics and when to use which

---

### Phase 5: Re-Ranking & Diversity (Week 8)

| Module | File | Topics | Depth | Status |
|--------|------|--------|-------|--------|
| 13. Re-Ranking Stage | `13-reranking-stage.md` | MMR algorithm, diversity problem, results interpretation | Deep | Ready |

**Expected outcomes after Phase 5:**
- Explain why Ranking + Re-ranking might not work (why MMR had minimal impact here)
- Understand tradeoffs between engagement and diversity
- Know when diversity should be addressed at ranking vs re-ranking

---

### Phase 6: Evaluation & Production (Weeks 9-10)

| Module | File | Topics | Depth | Status |
|--------|------|--------|-------|--------|
| 14. Evaluation Framework | `14-evaluation-framework.md` | Offline vs online eval, A/B testing, metrics, offline-online gap | Deep | Ready |
| 15. Deployment & Production | `15-deployment-and-production.md` | Latency budget, caching, model serving, multiple retrieval sources | Deep | Ready |

**Expected outcomes after Phase 6:**
- Design an A/B testing framework for this system
- Explain why offline and online metrics diverge
- Know deployment trade-offs (latency vs accuracy, freshness vs speed)

---

### Phase 7: Reflection & Integration (Week 11)

| Module | File | Topics | Depth | Status |
|--------|------|--------|-------|--------|
| 16. Design Choices & Alternatives | `16-design-choices-and-alternatives.md` | Why TTNN? Why DCNv2? Why these losses? Alternatives considered | Deep | Ready |
| 17. Lessons & Future Work | `17-lessons-and-future-work.md` | What worked, what didn't, what to change if rebuilding | Deep | Ready |

**Expected outcomes after Phase 7:**
- Articulate tradeoffs of architectural choices
- Explain why alternatives were (or weren't) chosen
- Identify specific improvements for next iteration

---

## Checkpoints & Verification

**After each module:**
- 5 verification questions (test understanding, not recall)
- Record answers in qa.md if not yet logged
- Flag confusions to weakness.md
- Update trajectory.md with learning progression

**After each phase (4 modules):**
- 10-question integration test (cross-module connections)
- Consolidate related qa.md entries to trajectory.md
- Identify gaps or misconceptions needing re-teaching

**After full study plan (all phases):**
- Consolidate to core.md (textbook-style reference)
- Walk through one end-to-end example (user request → ranking → result)
- Identify what you'd change if rebuilding from scratch

---

## How to Use This Plan

1. **Read** the module file end-to-end (get the full picture)
2. **Ask questions** - I'll explain deeply, use examples
3. **Verify** - Answer the 5 checkpoint questions
4. **Record** - Log settled understanding to qa.md
5. **Move on** only when confident (not just familiar)

**Depth first, not breadth.** It's better to understand 1 concept deeply than 10 concepts shallowly. Push back if explanations skip steps or feel hand-wavy.

---

## Module Overview (Quick Reference)

### Foundational Concepts
- **Problem framing:** Why this system? Why 3 stages?
- **Data:** How raw data becomes features? Why these features?
- **Neural networks:** Activations, normalization, optimization
- **Contrastive learning:** Softmax, cross-entropy, InfoNCE, temperature

### Retrieval Stage
- **Architecture:** Two towers, embeddings, MLPs
- **Training:** InfoNCE loss, in-batch negatives, convergence
- **Inference:** FAISS, ANN search, multiple sources
- **Evaluation:** Recall@100, metric interpretation

### Ranking Stage
- **Theory:** Multi-task learning, task relationships
- **Architecture:** DCNv2, cross networks, deep networks
- **Training:** Multi-task loss, class imbalance
- **Evaluation:** AUC, Precision@10, nDCG@10

### Integration
- **Re-ranking:** Diversity via MMR
- **Evaluation:** Offline vs online, A/B testing
- **Production:** Latency, caching, serving
- **Reflection:** Design choices, alternatives, lessons

---

## Estimated Timeline

| Phase | Duration | Modules | Effort |
|-------|----------|---------|--------|
| 1: Fundamentals | 2 weeks | 4 | Moderate (many "why" questions) |
| 2: Retrieval | 2 weeks | 4 | Moderate (concrete architecture) |
| 3: MTL Theory | 1 week | 1 | Light (sets up ranking) |
| 4: Ranking | 2 weeks | 3 | Heavy (complex architecture + loss design) |
| 5: Re-ranking | 1 week | 1 | Light (simpler than ranking) |
| 6: Evaluation & Production | 2 weeks | 2 | Moderate (breadth not depth) |
| 7: Reflection | 1 week | 2 | Light (integration + critique) |
| **Total** | **11 weeks** | **17 modules** | **Consistent daily work** |

---

## Prerequisites Assumed

- **Python/PyTorch basics:** Can read code, understand tensors, matrix operations
- **Linear algebra:** Matrix multiplication, norms, dot product, eigenvalues (at high level)
- **Basic statistics:** Mean, variance, distributions, p-values (refresher if needed)
- **Calculus:** Derivatives, chain rule, gradients (conceptual, not proofs)
- **Machine learning basics:** Classification, regression, training/test split, cross-validation

**Not required:** Deep NLP/CV knowledge, production ML ops experience

---

## How This Connects to Knowledge Base

As you complete each module:

1. **qa.md** - Add questions you asked and settled answers (append-only)
2. **trajectory.md** - Update learning progression and prerequisites
3. **weakness.md** - Flag concepts that needed re-teaching (e.g., "Class imbalance: confusion about pos_weight formula, fixed by working through gradient flow example")
4. **core.md** - Consolidate when ~5 related entries exist (after Phases 1, 2, 4, etc.)

The study plan guides *what* to learn. The knowledge base records *your* learning journey.

---

**Ready to start Phase 1?** Begin with module 01-problem-and-objectives.md
