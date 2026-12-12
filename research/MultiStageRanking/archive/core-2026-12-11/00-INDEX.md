# Core Knowledge Index

**Purpose:** Canonical reference index for consolidated textbook-style knowledge, organized by topic and section.

**Organization:** 8 sections, 41 modules total. Each section is a folder containing module files (x.y-topic-name.md format).

**Learning notes:** an illustrated version of this material, taught in order, is at `learn/html/index.html` (source in `learn/md/`). The notes are derived from core, and core stays the authority. See "The Learning Notes" in `../CLAUDE.md`.

---

## Complete Structure

### Section 1: Foundation & Theory (4 modules)
**Folder:** `section-1-foundation/` | **Status:** [x] Complete

| Module | File | Topics |
|--------|------|--------|
| 1.1 | `1.1-problem-definition-business-objectives.md` | Scale problem, business objectives, 3-stage rationale, offline vs online |
| 1.2 | `1.2-neural-network-fundamentals.md` | Activations (ReLU, sigmoid, softmax), normalization, regularization, optimization, learning rate scheduling |
| 1.3 | `1.3-contrastive-learning-retrieval.md` | Cross-entropy vs contrastive loss, InfoNCE formula, in-batch negatives, temperature parameter, cold-start embeddings |
| 1.4 | `1.4-multitask-learning-signal-combination.md` | Signal combination problem, positive/negative transfer, detecting conflicts, task weighting strategies |

---

### Section 2: Data Pipeline & Features (6 modules)
**Folder:** `section-2-data-pipeline/` | **Status:** [x] Complete

| Module | File | Topics |
|--------|------|--------|
| 2.1 | `2.1-data-pipeline-at-scale.md` | Raw data sources (500M users, 50M creators, 3B videos), pipeline stages, stratified sampling |
| 2.2 | `2.2-feature-taxonomy.md` | 55 user + 235 video + 10 context = 300 features, importance hierarchy, sparse vs dense |
| 2.3 | `2.3-feature-engineering-techniques.md` | Embedding dimension formula, log/min-max scaling, text/image encodings |
| 2.4 | `2.4-labeling-strategy.md` | Different labels per stage (retrieval: click, ranking: multi-task), feedback delay, online training |
| 2.5 | `2.5-data-quality-issues.md` | Feedback delay, position bias, selection bias |
| 2.6 | `2.6-data-split-leakage-prevention.md` | Temporal split (correct), random split (wrong), why it matters for recommendations |

---

### Section 3: Retrieval Stage (8 modules)
**Folder:** `section-3-retrieval-stage/` | **Status:** [x] Complete

| Module | File | Topics |
|--------|------|--------|
| 3.1 | `3.1-scale-problem-solution.md` | 3B video bottleneck, ANN/FAISS solution, 50ms latency budget, latency breakdown |
| 3.2 | `3.2-two-tower-neural-network.md` | Two-tower architecture (user tower + item tower), embedding layers, MLP layers, dot product scoring |
| 3.3 | `3.3-vector-search-faiss.md` | How FAISS works, algorithm selection (IVF_FLAT vs IVF_PQ vs HNSW), troubleshooting |
| 3.4 | `3.4-collaborative-filtering.md` | Four CF types, stability dynamics, production mix weights (TTNN 0.35, item-CF 0.15, content 0.25, popularity 0.15, social 0.10) |
| 3.5 | `3.5-multiple-retrieval-sources.md` | TTNN alone 50% recall, multiple sources ~65% recall, blending formula |
| 3.6 | `3.6-cold-start-handling.md` | New video strategy (content+popularity), new user strategy (gradual TTNN ramp) |
| 3.7 | `3.7-hard-negatives-retrieval.md` | Hard negatives: mix a small mined fraction, never train on them alone |
| 3.8 | `3.8-retrieval-architectures-beyond-two-tower.md` | Added 2026-12-07 from review R02 #8, not yet taught. Multi-interest, late interaction, tree-based index, generative retrieval, the pre-ranking stage and how it changes the funnel |

---

### Section 4: Ranking Stage (8 modules)
**Folder:** `section-4-ranking-stage/` | **Status:** [x] Complete

| Module | File | Topics |
|--------|------|--------|
| 4.1 | `4.1-ranking-problem-formulation.md` | Recall -> precision transition, three engagement signals (CTR, watch time, engagement) |
| 4.2 | `4.2-ranking-objectives-multitask-learning.md` | Multi-task architecture, loss functions, per-signal metrics, why multi-task helps |
| 4.3 | `4.3-multitask-weight-tuning-ab-testing.md` | Serving blend weight A/B test (one model, several blend configs), hypothesis definition, metrics strategy (primary/secondary/business), decision framework |
| 4.4 | `4.4-alternative-ranking-strategies.md` | Strategy 1: multi-task (recommended), Strategy 2: composite label, Strategy 3: learning-to-rank |
| 4.5 | `4.5-ranking-architecture-dcnv2.md` | Why TTNN fails for ranking, DCNv2 overview, cross network, deep network, concatenation, multi-task heads, serving-time blending |
| 4.6 | `4.6-deep-network-details-implicit-interaction-learning.md` | Deep network complement, 300->1024->512->256->128 architecture, ReLU choice, implicit interactions, gradient flow, regularization |
| 4.7 | `4.7-full-training-loop-end-to-end.md` | Data pipeline -> features -> forward pass -> loss -> backward pass -> optimization -> serving, production checklist |
| 4.8 | `4.8-ab-testing-production-experimentation.md` | Why A/B testing, experiment design, sample size, metrics strategy, running experiments, statistical concepts, analysis & decision |

---

### Section 5: Re-Ranking Stage (3 modules)
**Folder:** `section-5-reranking-stage/` | **Status:** Complete - all three modules taught, checkpointed and consolidated. The only section past 4 to have been through the full learning loop

| Module | File | Status |
|--------|------|--------|
| 5.1 | `5.1-reranking-purpose-framing.md` | Why a pointwise scorer cannot do set-level objectives, selection vs sorting, when ordering matters, cross-domain pattern |
| 5.2 | `5.2-reranking-mmr-algorithm.md` | MMR formula, alpha direction, greedy trace through slot 3, why max not mean, monotonicity, greedy's NP-hard cost, debugging when diversity does not move, degenerate pool, cross-domain (search/summarization/RAG), why MMR and entropy are not connected |
| 5.3 | `5.3-reranking-results.md` | What Shannon entropy measures and how to read it (ceiling then control), the three diversity metrics and what each is blind to, entropy as a general tool, reporting both halves of the A/B, alpha tuning and why the peak is not the diversity maximum, diversity as instrument not goal, metric drift when config is unchanged, nudge vs guarantee for business constraints, e-commerce transfer |

---

### Section 6: Evaluation & Production (6 modules)
**Folder:** `section-6-evaluation-production/` | **Status:** 6.1 complete (Q101-Q126). 6.2 taught through validity checks, 6.3/6.4/6.5 taught and checkpointed. 6.6 deferred by the user, audited with findings in `weakness/06`

| Module | File | Status |
|--------|------|--------|
| 6.1 | `6.1-evaluation-offline.md` | Offline/online/production terminology; eval-set construction; the missing-label problem with worked six-item case, three biases, IPW derived in full, reject inference across five domains; Recall@K / Precision@K / nDCG@K / MRR with their ceilings and averaging; fixed-slot vs threshold metrics; why the threshold is swept at all; ROC-AUC vs PR-AUC with the threshold sweep, class-balance invariance, the downsampling trap, and why both are reported; PR-AUC vs nDCG; calibration and log loss; popularity baseline and coverage; temporal splits and feature leakage; offline significance; debugging a moved metric |
| 6.2 | `6.2-evaluation-online.md` | Experiment design, sample size, power/MDE, experiment phases, p-value interpretation |
| 6.3 | `6.3-production-latency.md` | End-to-end budget (50+100+10+50+80 = 290ms), p50/p95/p99, optimization techniques |
| 6.4 | `6.4-production-retrieval-sources.md` | Five sources and weights, blending arithmetic, coverage by user segment |
| 6.5 | `6.5-production-caching-strategy.md` | What to cache, TTLs, tiered caching (local/Redis/DB), cold-start on cache miss |
| 6.6 | `6.6-production-serving-infrastructure.md` | Request path, canary + rollout, retraining schedule, monitoring/alerting, disaster recovery, cost |

---

### Section 7: Reflection & Integration (2 modules)
**Folder:** `section-7-reflection-integration/` | **Status:** Taught and defect-fixed (Q142-Q143). Checkpoints skipped by the user, so understanding is untested. **7.2 still carried the reorder-a-fixed-slate defect that four other files had been corrected for, and the guard rule did not catch it - see `CLAUDE.md`**

| Module | File | Status |
|--------|------|--------|
| 7.1 | `7.1-reflection-design-choices.md` | TTNN vs MF, DCNv2 vs Wide&Deep vs LTR, weighting strategy, MMR vs learned re-ranking, scaling choices |
| 7.2 | `7.2-reflection-lessons-integration.md` | Lessons learned, cross-stage information flow, retrieval ceiling, monitoring the full pipeline |

---

### Section 8: Special Topics (4 modules)
**Folder:** `section-8-special-topics/` | **Status:** Deferred by the user. 8.1 draft, 8.2 reviewed but never questioned. First defect pass 2026-09-16 (8.1 frozen-encoder constraint and residuals, 8.2 stored-vector design)

| Module | File | Status |
|--------|------|--------|
| 8.1 | `8.1-sequence-features-encoding.md` | DRAFT (locked design, implementation deferred; production ships mean-pool) |
| 8.2 | `8.2-text-image-encoders.md` | BERT vs ResNet vs CLIP-Text vs CLIP-Image: pre-training, cross-modal alignment, selection, 512->64 projection, precompute-at-upload |
| 8.3 | `8.3-wukong-scaling-law.md` | DRAFT. Wukong paper (ICML 2024): scaling laws, sparse vs dense scaling, why DLRM and MLPs stop scaling, stacked FM layers (FMB + LCB), optimized and attentive FM, order doubling per layer, the Sec. 3.9 arguments, shapes through one layer. Q145-Q161 |
| 8.4 | `8.4-interformer.md` (not yet created) | Started 2026-10-04. InterFormer paper (Meta, arXiv 2411.09852): interleaved learning of sequence and non-sequence features. Core file is written only from the Q&A |

---

## Navigation

**By Learning Stage:**
- Foundation (Section 1) -> prerequisites for everything
- Data (Section 2) -> feeds all subsequent stages
- Retrieval (Section 3) -> candidate generation
- Ranking (Section 4) -> scoring & precision
- Re-Ranking (Section 5) -> diversity & constraints
- Evaluation & Production (Section 6) -> validation & deployment
- Reflection (Section 7) -> design trade-offs
- Special Topics (Section 8) -> focused deep-dives

**By Completeness:**
- [x] Complete: Sections 1-4 (25 modules, all content word-for-word from consolidated Parts), plus 3.8 added from review R02 and not yet taught
- Complete: Section 5 (3 modules, all taught and checkpointed; Q85-Q100 logged)
- Complete: Module 6.1 (Q101-Q126), Modules 6.3-6.5, Section 7 (Q142-Q143)
- Deferred by the user: 6.2.3-6.2.4, Module 6.6
- Deferred by the user: Section 8 (8.2 reviewed but unquestioned; 8.1 draft, transformer design locked, implementation deferred)
- In progress: 8.3 Wukong paper reading (Q145-Q161), draft, not checkpointed
- In progress: 8.4 InterFormer paper reading, started 2026-10-04, no Q&A yet

---

**Summary:**
- **Total modules:** 41 (26 in sections 1-4 + 11 in sections 5-7 + 4 in section 8; 8.1 and 8.3 are drafts, 8.4 is started)
- **Total sections:** 8
- **Organization:** Topic-based, with x.y.z module numbering (Section.Module.Part)
- **Format:** Each section is a folder; each module is an .md file with ## Part X headers

*Last updated: 2026-09-16*
*Structure: Sections 1-5 complete and questioned against. Module 6.1 complete. 6.2-6.5 taught and checkpointed; 6.6 and Section 7 taught without a checkpoint. Section 8 deferred.*
*2026-09-16: a full read found defects in content marked complete, in Sections 1-8, and they were fixed without teaching. See CLAUDE.md Current State.*
*Note: treat "written" as untested until a checkpoint has been run against it. Running the loop on Section 5 produced three core defects in content marked complete. Running it on 6.1 produced seven more defects and fourteen gaps in a module that had already been corrected once and passed the citation script.*
