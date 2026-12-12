# Reorganization Plan: two parts, framework first

DRAFT for review, 2026-12-11. Decisions taken the same day (section 0). Phase 2 done the same day, waiting for review: the new outline is in `learn/authoring/new-outline/` (A1-A8, B1-B2, the old-to-new map, and the merge ledgers), and the new overview is `learn/html/overview-new.html`. The eight gaps were added to core 1.1, 2.1, 2.2, 2.3 and 4.5. The old outline and overview are unchanged. After review, the order of work is: outlines and overview first, then core, then learn/md (Phase 2-4 below). **Update, same day:** the review fixes, the gaps and a restructure were applied; section 2a holds the structure Phase 3 follows, and the new overview is `learn/html/overview.html`.

## 0. Decisions taken, 2026-12-11

The user answered D1-D7 and the two open lists. Where this section and the sections below disagree, this section wins.

| # | Decision |
|---|---|
| D1 | (b): A5.4 keeps one "the ranker's training settings" topic; the generic mechanics move to B1 |
| D2 | (a): multi-task learning stays in A5 |
| D3 | Statistics moves to Part B as **B2 Statistics for experiments**: p-values and confidence intervals (7.10.1), sample size, power and MDE (7.8.3), CUPED (7.9.5), and the peeking and multiple-comparison pitfalls (part of 7.10.2). Everything else about offline and online evaluation stays in A7 |
| D4 | (a): classification metrics and calibration stay in A7 |
| D5 | (a): stage-specific evaluation and debugging stay with the stage |
| D6 | Cold start goes into retrieval, merged with multiple retrieval sources (A4.6), because several sources are the main fix for cold start. A3.6 is removed; training-serving consistency becomes A3.6 |
| D7 | Notes for A7 and A8 stay on hold |
| Section 6 | The repeated neighbours are **merged now**, in Phase 2, with no content lost. Each merge is recorded in a ledger (old bullet -> new bullet) |
| Section 7 | The gaps are **filled now**: core first (dated notes), then the outline, then the notes, so core and the HTML agree |

## 1. Goal and rules

**The three problems this plan fixes:**

1. **ML fundamentals and recommender knowledge are mixed.** Backpropagation, the training loop, optimizers and L1/L2 sit in section 2 of a recommender course. They are general ML, so they move to a separate part.
2. **The recommender logic jumps ahead.** Page 1 already teaches offline-vs-online gaps, drift and leakage before data, features or models exist. The new order follows the framework: problem -> training data -> features -> modeling -> evaluation -> deployment.
3. **The course is too big to see as one thing.** Two parts make the framework visible first: Part A is the framework, Part B holds the details.

**Rules for the move:**

- **No content is deleted.** Every outline bullet, every core paragraph, every figure and every check question lands in exactly one new place. A script checks this (Phase 5).
- **Move first, merge later.** Some topics become neighbours that say the same thing (section 6). They are listed, not merged. Merging needs your approval, topic by topic.
- **qa/, review/ and weakness/ are not renumbered.** qa/ is append-only, and review/weakness entries record what was asked at the time. One mapping file (old number -> new number) makes the old references readable.
- **One numbering for core and learn.** Today core 4.7 is notes page 5.4. After the move, core and the notes use the same numbers.

## 2. Decisions for you

| # | Question | Options | Recommendation |
|---|---|---|---|
| D1 | The ranker's own training settings (AdamW, cosine with warmup, BatchNorm, L2 0.001, dropout 0.3): where? | (a) all in Part B with the generic mechanics; (b) Part A keeps one "the ranker's settings" table with the reason for each choice, and Part B keeps the mechanics | **(b)**. The choices are recommender decisions; the mechanics are ML. Nothing is lost, because the reasons move with the table |
| D2 | Multi-task learning (negative transfer, detection, weighting strategies, many heads): where? | (a) Part A, ranking; (b) Part B, as generic MTL | **(a)**. Combining click, watch and engagement is the core objective question of a recommender |
| D3 | A/B statistics (p-values and confidence intervals, sample size and power, CUPED): where? | (a) Part A, evaluation; (b) Part B, "statistics for experiments" | **(a) for now**. Your reference framework puts A/B tests under evaluation, and the sections are written around the recommender example. Move later if Part A evaluation feels too heavy |
| D4 | Classification metrics and calibration (ROC-AUC, PR-AUC, log loss): where? | (a) Part A, evaluation; (b) Part B | **(a)**, same reason as D3 |
| D5 | Stage-specific evaluation and debugging (diversity metrics, MMR debugging, low-recall debugging, ranker ablation): with the stage, or in evaluation? | (a) stay with their stage; (b) all move to section 7 | **(a)**. They only make sense next to the stage. Section 7 keeps the shared metrics, and Recall@K moves there |
| D6 | Cold start: features or retrieval? | (a) section 3, features, as in your framework; (b) section 4, retrieval | **(a)**. It joins "embeddings for new items" and the CLIP encoder into one module |
| D7 | Notes for sections 7-8 | Pages 7-9 of the notes were never written (on hold). Their content exists in core and the outlines only | Keep them on hold. The move only places the outline topics; the notes get written later in the new order |

## 2a. Revised structure after the review (2026-12-11). Phase 3 follows this

This section replaces section 3 as the target. Section 3 is kept as the first draft.

**What happened on 2026-12-11, after Phase 2:**

1. **Review.** Four review agents read the new outline as learners building a recommender knowledge base. Their reports are in `learn/authoring/new-outline/checks/kb-review-2026-12-11/`. They found wrong or contradictory claims (W), gaps (G) and order problems (S).
2. **Fixes in core first.** Every W item was fixed in core with a dated `(Fixed 2026-12-11: ... [[R02]] entry 48.)` note, and SUPERSEDED lines were added in qa where a settled answer changed. The outline lines that repeated the old claims were corrected with `FIXED(R02 #48)` tags.
3. **Gaps added to core, then to the outline.** Exploration traffic and position propensity estimation (core 2.5), learning-to-rank losses (4.4), the ranker debugging ladder (4.6), item-CF similarity normalization (3.4), attention and the transformer block (1.2), long-term effects (6.2), and pointers from Part A to Part B.
4. **Restructure.** The outline was reordered so each topic comes after what it needs. Every topic and cross-reference was renumbered by script. The old-to-new map is `learn/authoring/new-outline/MAP-restructure.json`.

**The main order changes:**

| Change | Why |
|---|---|
| New section A9 "The system as a whole": the stage coupling (was A6.9), choosing a design (was A1.5.2-A1.5.3), lessons (was A8.9) | These look back over the whole system. In A1 they came before their prerequisites; in A6 they were not about re-ranking |
| A1 starts with the clarifying questions; sizing (was A8.8.2) joins the scale problem; the baseline comes last | The facts come before the design that uses them |
| A2: label delay merged into the collection window; one "Class imbalance" module; skew (was A3.6.1) joins leakage in "Offline-online consistency" | One home for each idea |
| A4: collaborative filtering before two-tower; "Negatives" module; sources and cold start split | CF -> MF -> two-tower is the dependency order; cold start was hidden inside sources |
| A5: multi-task structure (with MMoE next to negative transfer) split from training with task weights; loss vs blend weights in one place (A5.5.3); model families before DCNv2; Wukong last | The weights topics were stated five times; DCNv2 was taught before the models it is chosen against |
| A6: debugging moved after the diversity metrics | Its measurements are defined there |
| A7: metric menu and baselines after all metrics; the "offline up, online flat" checklist at the end | They used terms taught later |
| A8: request path with the latency budget; one release sequence (checklist -> registry -> canary -> after launch); training infrastructure split from the retraining schedule | Release order disagreed between two places |
| B1.7 Attention and transformers | Used in A3.4, A4.2 and A5.3 with no fundamentals topic |

**Size:** 302 topics in 74 modules (307 topics before five merges; no bullet lost: 2,755 bullet lines before and after).

**Design choices to confirm** (core marks each one as a design choice):

| Value | Now | Reference |
|---|---|---|
| Engagement rate and its loss weight | 2% of training rows, 4% per play, 0.34% per impression; weight 50 | All three loss weights are 1 / training-set rate |
| Model staleness alert | Retrieval above 24h, ranker above 8 days | Per model, from each retrain cadence |
| DCNv2 cross layers and rank | 6 layers, rank 32 (unchanged, marked as a design choice) | Paper: gains plateau after about 2 layers; rank = d / 4 (75 at d = 300) keeps full-rank accuracy |
| Ranking GPU fleet | 50 (unchanged, marked as a design choice) | Peak needs about 6; 10 at 60% utilization; 20 with two failover regions; 60 for a 10x load test |

**The revised structure.** "From" gives the topic numbers before the restructure (new topics are placed in their first slot, for example SLOT-ATTN as B1.3.4). The module's core tags list its main sources; the exact source of each bullet is in the outline.

**A1. Problem clarification and system shape**

| Module | Topics | From (outline before the restructure) | Core |
|---|---|---|---|
| A1.1 Clarifying questions | 3 | A1.2.1, A1.2.3, A1.2.4 | 1.1 |
| A1.2 Objectives: signals, labels and business goals | 4 | A1.3.1, A1.3.2, A1.3.3, A1.3.4 | 1.1 |
| A1.3 Scale and the funnel: three stages | 6 | A1.1.1, A1.4.1 + A1.5.1, A1.4.2, A1.4.3, A1.4.4, A8.8.2 | 1.1, 6.6, 7.1 |
| A1.4 A working baseline first | 1 | A1.2.2 | 1.1 |

**A2. Training data and labels**

| Module | Topics | From (outline before the restructure) | Core |
|---|---|---|---|
| A2.1 Raw data, collection and sampling | 5 | A2.1.1, A2.1.6, A2.1.2, A2.1.3 + A2.3.1 + A2.3.2, A2.1.4 | 2.1 |
| A2.2 Labels | 7 | A2.2.1, A2.2.7, A2.2.5, A2.2.2, A2.2.3, A2.3.3, A2.2.8 | 2.4, 2.5, 3.2, 3.3, 3.7, 4.6, 4.7 |
| A2.3 Class imbalance | 3 | A2.2.4, A2.1.5, A2.2.6 | 2.1, 2.4, 1.4, 6.1 |
| A2.4 Bias in logged data | 4 | A2.4.1, A2.4.2, A2.4.3, A2.4.4 | 1.1, 2.5 |
| A2.5 Drift | 4 | A2.5.1, A2.5.2, A2.5.3, A2.5.4 | 1.1, 2.5, 7.2 |
| A2.6 Offline-online consistency: splits, leakage and skew | 6 | A2.6.1, A2.6.5, A2.6.2, A2.6.3, A3.6.1, A2.6.4 | 1.1, 2.6, 6.1 |

**A3. Feature engineering**

| Module | Topics | From (outline before the restructure) | Core |
|---|---|---|---|
| A3.1 Feature categories | 5 | A3.1.5, A3.1.1, A3.1.4, A3.1.2, A3.1.3 | 2.2 |
| A3.2 Categorical features: one-hot, sparse and dense, embeddings | 3 | A3.2.1, A3.2.2, A3.2.3 | 2.2, 2.3 |
| A3.3 Numeric features: scaling and missing values | 4 | A3.3.1, A3.3.2, A3.3.3, A3.3.4 | 2.2, 2.3, 7.1, 7.2 |
| A3.4 Sequence features: watch history with a transformer | 8 | A3.4.1, A3.4.2, A3.4.7, A3.4.8, A3.4.3, A3.4.4, A3.4.5, A3.4.6 | 8.1 |
| A3.5 Text, image and video: pre-trained encoders | 7 | A3.5.1, A3.5.2, A3.5.3, A3.5.4, A3.5.5, A3.5.6, A3.5.7 | 2.2, 2.3, 8.2 |

**A4. Modeling: retrieval**

| Module | Topics | From (outline before the restructure) | Core |
|---|---|---|---|
| A4.1 Why retrieval exists and its budget | 3 | A4.1.1, A4.1.2, A4.1.3 | 3.1 |
| A4.2 Collaborative filtering | 5 | A4.7.1 + A4.2.3, A4.7.2, A4.7.3, A4.7.4, A4.7.6 | 1.1, 3.4, 7.1, 7.2 |
| A4.3 The two-tower model | 5 | A4.7.5, A4.2.1, A4.2.2, A4.2.4, A4.2.5 | 3.2, 3.4 |
| A4.4 Training the two-tower model: InfoNCE | 8 | A4.3.1, A4.3.2, A4.3.3, A4.3.4, A4.3.5, A4.3.6, A4.3.7, A4.3.8 | 1.3, 3.2, 3.7 |
| A4.5 Negatives: in-batch, random and hard | 6 | A4.4.1, A4.4.6, A4.4.2, A4.4.3, A4.4.5, A4.4.4 | 1.3, 3.2, 3.7 |
| A4.6 ANN index and serving | 6 | A4.5.1, A4.5.2, A4.5.3, A4.5.4, A4.5.5, A4.5.6 | 1.2, 3.3 |
| A4.7 Multiple retrieval sources | 5 | A4.6.1, A4.6.2, A4.6.3, A4.6.4, A4.6.5 | 3.5, 6.4 |
| A4.8 Cold start: new users, videos and creators | 4 | A4.6.6, A4.6.7, A4.6.8, A4.6.9 | 3.6, 3.2, 1.3 |
| A4.9 Retrieval architectures beyond two-tower | 1 | A4.8.1 | 3.8 |
| A4.10 Debugging low recall | 3 | A4.9.1, A4.9.2, A4.9.3 | 3.3, 3.7 |

**A5. Modeling: ranking**

| Module | Topics | From (outline before the restructure) | Core |
|---|---|---|---|
| A5.1 The ranking problem | 3 | A5.1.1, A5.1.2, A5.3.1 | 4.1 |
| A5.2 Multi-task structure and task conflict | 6 | A5.2.1, A5.2.2, A5.2.11, A5.2.3, A5.2.4, A5.2.10 | 1.4, 4.1, 4.2, 4.4 |
| A5.3 Ranking architecture: DCNv2 and alternatives | 10 | A5.3.11, A5.3.9, A5.3.2, A5.3.3, A5.3.4, A5.3.5, A5.3.6, A5.3.7, A5.3.8, A5.3.10 | 4.4, 4.5, 4.6, 7.1, 7.2 |
| A5.4 Training the ranker: losses, task weights and settings | 8 | A5.4.1, A5.4.2, A5.4.4, A5.2.5, A5.2.6, A5.2.7, A5.2.9, A5.4.3 | 4.7, 4.6, 1.4 |
| A5.5 Serving: from three heads to one order | 4 | A5.5.1, A5.5.2, A5.5.3 + A5.2.8, A5.5.4 | 4.5, 4.7, 4.3 |
| A5.6 Debugging the ranker | 2 | A5.7.1, A5.7.2 | 4.6, 4.7 |
| A5.7 Scaling the ranker: Wukong | 7 | A5.6.1, A5.6.2, A5.6.3, A5.6.4, A5.6.5, A5.6.6, A5.6.7 | 8.3 |

**A6. Modeling: re-ranking**

| Module | Topics | From (outline before the restructure) | Core |
|---|---|---|---|
| A6.1 Why a re-ranking stage exists | 3 | A6.1.1, A6.1.2, A6.1.3 | 5.1 |
| A6.2 What re-ranking does: selection, then ordering | 5 | A6.2.1, A6.2.2, A6.2.3, A6.2.4, A6.2.5 | 5.1, 5.3 |
| A6.3 The MMR algorithm | 6 | A6.3.1, A6.3.2, A6.3.3, A6.3.4, A6.3.5, A6.3.6 | 5.2, 7.1, 7.2 |
| A6.4 Measuring diversity | 6 | A6.5.1, A6.5.2, A6.5.3, A6.5.4, A6.5.5, A6.5.6 | 5.3, 5.2 |
| A6.5 Tuning alpha and reading the A/B test | 4 | A6.6.1, A6.6.2, A6.6.3, A6.6.4 | 5.3 |
| A6.6 Business constraints: nudge or guarantee | 2 | A6.7.1, A6.7.2 | 5.3, 5.2 |
| A6.7 Debugging re-ranking | 3 | A6.4.1, A6.4.2, A6.6.5 | 5.2, 5.3 |
| A6.8 Cross-domain transfer | 3 | A6.8.1, A6.8.2, A6.8.3 | 5.1, 5.2, 5.3 |

**A7. Evaluation: offline and online**

| Module | Topics | From (outline before the restructure) | Core |
|---|---|---|---|
| A7.1 Why offline good does not mean online good | 4 | A7.1.1, A7.1.2, A7.1.3, A7.1.4 | 1.1, 6.1, 6.2, 4.8 |
| A7.2 The offline eval set and missing labels | 3 | A7.2.1, A7.2.2, A7.2.3 | 1.1, 6.1 |
| A7.3 Ranking metrics | 5 | A7.3.1, A7.3.2, A7.3.3, A7.3.4, A7.3.5 | 6.1, 3.5, 6.4 |
| A7.4 Classification metrics | 5 | A7.4.1, A7.4.2, A7.4.3, A7.4.4, A7.4.5 | 6.1 |
| A7.5 Calibration and log loss | 3 | A7.5.1, A7.5.2, A7.5.3 | 6.1 |
| A7.6 The metric menu per stage, with baselines | 2 | A7.3.6, A7.3.7 | 6.1 |
| A7.7 Making offline numbers trustworthy | 3 | A7.6.1, A7.6.3, A7.6.4 | 6.1 |
| A7.8 A/B experiment design | 5 | A7.7.1, A7.8.1, A7.8.2, A7.8.3, A7.8.4 | 6.2, 4.8 |
| A7.9 Validity checks | 4 | A7.9.1, A7.9.2, A7.9.3, A7.9.4 | 6.2 |
| A7.10 Analysis and decision | 3 | A7.10.1, A7.10.2, A7.10.3 | 6.2, 4.8 |
| A7.11 Offline up, online flat: the full checklist | 3 | A7.6.2, A7.1.5, A7.1.6 | 1.1, 6.1, 6.2 |

**A8. Deployment and operations**

| Module | Topics | From (outline before the restructure) | Core |
|---|---|---|---|
| A8.1 The request path and the latency budget | 5 | A8.4.1, A8.1.1, A8.1.2, A8.1.3, A8.1.4 | 6.6, 6.3, 4.5, 4.7, 4.3 |
| A8.2 Making the system faster | 4 | A8.2.1, A8.2.2, A8.2.3, A8.2.4 | 6.3, 4.6, 4.7 |
| A8.3 Caching and pre-computation | 7 | A8.3.1, A8.3.2, A8.3.3, A8.3.4, A8.3.5, A8.3.6, A8.3.7 | 6.5 |
| A8.4 Releasing a model | 4 | A8.4.2, A8.4.5, A8.4.3, A8.4.4 | 6.6, 6.2, 4.8 |
| A8.5 Retraining schedule | 4 | A8.5.1, A8.5.2, A8.5.3, A8.5.4 | 6.6, 7.2, 2.4, 2.5, 3.3 |
| A8.6 Training infrastructure | 2 | A8.5.5, A8.5.6 | 6.6 |
| A8.7 Monitoring and alerting | 6 | A8.6.1, A8.6.6, A8.6.2, A8.6.3, A8.6.4, A8.6.5 | 6.3, 6.6, 7.2 |
| A8.8 Disaster recovery | 2 | A8.7.1, A8.7.2 | 6.6 |
| A8.9 Cost | 1 | A8.8.1 | 6.6 |

**A9. The system as a whole**

| Module | Topics | From (outline before the restructure) | Core |
|---|---|---|---|
| A9.1 How the stages work together | 4 | A6.9.1, A6.9.2, A6.9.3, A6.9.4 | 7.2 |
| A9.2 Choosing a design for the situation | 2 | A1.5.2, A1.5.3 | 7.1 |
| A9.3 Lessons and the improvement cycle | 2 | A8.9.1, A8.9.2 | 7.2 |

**B1. Training a neural network**

| Module | Topics | From (outline before the restructure) | Core |
|---|---|---|---|
| B1.1 Loss, backpropagation and the update | 3 | B1.1.1, B1.1.2, B1.1.3 | 1.2, 4.7 |
| B1.2 Activation functions | 3 | B1.2.1, B1.2.2, B1.2.3 | 1.2, 4.6, 4.7 |
| B1.3 Vanishing and exploding gradients, and normalization | 3 | B1.3.1, B1.3.2, B1.3.3 | 1.2, 4.6, 4.7 |
| B1.4 Regularization and overfitting | 5 | B1.4.1, B1.4.2, B1.4.3, B1.4.4, B1.4.5 | 1.2, 4.6 |
| B1.5 Optimizers | 4 | B1.5.1, B1.5.2, B1.5.3, B1.5.4 | 1.2, 4.7 |
| B1.6 Learning rate schedule and batch size | 3 | B1.6.1, B1.6.2, B1.6.3 | 1.2, 4.7 |
| B1.7 Attention and transformers | 1 | B1.3.4 | 1.2 |

**B2. Statistics for experiments**

| Module | Topics | From (outline before the restructure) | Core |
|---|---|---|---|
| B2.1 Hypothesis test basics | 3 | B2.1.1, B2.1.2, B2.1.3 | 6.2, 4.8 |
| B2.2 Sample size, power and MDE | 3 | B2.2.1, B2.2.2, B2.2.3 | 6.2, 4.8 |
| B2.3 Variance reduction with CUPED | 1 | B2.3.1 | 6.2 |
| B2.4 Pitfalls: peeking and multiple comparisons | 2 | B2.4.1, B2.4.2 | 6.2, 4.8 |


## 3. The new structure (first draft, superseded by section 2a)

All 252 topics of the outlines are placed. Four topics split in two (section 5); every other topic appears once.

Old numbers are the **notes page numbers** used in the overview (outline-A to F), with the core module in brackets. "x.y.z part" means the topic splits; section 5 lists those splits.

### Part A: The recommender system (the framework)

**A1. Problem clarification and system shape**

| New module | From (notes) | From (core) |
|---|---|---|
| A1.1 The scale problem | 1.1.1 | 1.1 |
| A1.2 Objectives: three signals, labels and business goals | 1.2.1, 1.2.2 | 1.1 |
| A1.3 The funnel: stages, candidate counts, latency per stage | 1.3.1, 1.3.2 | 1.1 |
| A1.4 How scale decides the architecture | 9.1.1, 9.1.2, 9.2.6 | 7.1 |

**A2. Training data and labels**

| New module | From (notes) | From (core) |
|---|---|---|
| A2.1 Raw data and sampling | 3.1.1, 3.1.2 | 2.1 |
| A2.2 Labels per stage: positives, negatives, timing | 3.2.1, 4.2.1, 3.2.2, 3.2.3, 3.2.6 | 2.4, 3.2, 3.3, 3.7 |
| A2.3 Imbalanced labels: pos_weight | 5.4.3 | 4.7 |
| A2.4 Label delay and retraining | 3.2.4, 3.2.5, 1.4.3 part (label delay) | 2.4, 2.5, 1.1 |
| A2.5 Bias in logged data: position, selection, feedback loop | 3.4.1, 3.4.2, 1.4.3 part (feedback loop) | 2.5, 1.1 |
| A2.6 Drift: kinds, detection, handling | 3.4.3, 1.4.3 part (temporal drift), 9.4.1, 9.4.2 | 2.5, 7.2, 1.1 |
| A2.7 Splitting without leakage; sample vs population | 3.5.1, 3.5.2, 1.4.4 part (leakage, sample vs population) | 2.6, 1.1 |

**A3. Feature engineering**

| New module | From (notes) | From (core) |
|---|---|---|
| A3.1 Feature categories and importance | 3.3.1 | 2.2 |
| A3.2 Sparse vs dense, embeddings and their size | 3.3.2, 3.3.3 | 2.2, 2.3 |
| A3.3 Scaling continuous features | 3.3.4, 9.2.5 | 2.3, 7.1 |
| A3.4 Sequence features: watch history with a transformer | 10.1.1 - 10.1.6 | 8.1 |
| A3.5 Text, image and video: pre-trained encoders | 3.3.5, 10.2.1 - 10.2.6 | 2.3, 8.2 |
| A3.6 Cold start | 4.8.1 - 4.8.4, 2.2.8 | 3.6, 3.2, 6.4, 1.3 |
| A3.7 Training-serving consistency | 1.4.4 part (training-serving skew), 1.4.5 part (consistency section) | 1.1 |

**A4. Modeling: retrieval**

| New module | From (notes) | From (core) |
|---|---|---|
| A4.1 Why retrieval exists, and its budget | 4.1.1, 4.1.2 | 3.1 |
| A4.2 The two-tower model | 4.3.1 - 4.3.4 | 3.2, 3.4 |
| A4.3 Training it: InfoNCE, in-batch negatives, logQ, temperature | 2.2.1 - 2.2.4, 2.2.6, 2.2.7, 4.4.1 | 1.3, 3.2 |
| A4.4 Hard negatives | 2.2.5, 4.4.2, 4.4.3 | 1.3, 3.7 |
| A4.5 ANN index and serving | 4.5.1 - 4.5.7 | 3.3 |
| A4.6 Multiple retrieval sources | 1.3.3 part (sources), 4.6.1 - 4.6.5 | 3.5, 6.4, 1.1 |
| A4.7 Collaborative filtering | 1.3.3 part (CF is a principle), 4.7.1 - 4.7.5, 9.2.1 | 3.4, 7.1 |
| A4.8 Beyond two-tower, and pre-ranking | 4.9.1 | 3.8 |
| A4.9 Debugging low recall | 4.11.1 - 4.11.3 | 3.3, 3.7 |

**A5. Modeling: ranking**

| New module | From (notes) | From (core) |
|---|---|---|
| A5.1 The ranking problem | 5.1.1, 5.1.2 | 4.1 |
| A5.2 Combining signals: multi-task learning | 1.2.3, 2.3.1 - 2.3.7, 5.2.1 - 5.2.4, 9.2.3 | 1.4, 4.1, 4.2, 4.4, 7.1 |
| A5.3 Ranking architecture: DCNv2 and alternatives | 5.3.1 - 5.3.9, 9.2.2 | 4.5, 4.6, 4.4, 7.1 |
| A5.4 Training the ranker | 5.4.1, 5.4.4, and the D1 settings table | 4.7 |
| A5.5 Serving: three heads to one order | 5.5.1 - 5.5.4 | 4.5, 4.7, 4.3 |
| A5.6 Scaling the ranker: Wukong | 10.3.1 - 10.3.7 | 8.3 |
| A5.7 Debugging: a drop after a retrain | 5.6.2 | 4.7 |

**A6. Modeling: re-ranking, and the stages together**

| New module | From (notes) | From (core) |
|---|---|---|
| A6.1 - A6.8 Re-ranking, unchanged order | 6.1 - 6.8, plus 9.2.4 into A6.3 (MMR) | 5.1 - 5.3, 7.1 |
| A6.9 How the stages work together | 9.3.1 - 9.3.4 | 7.2 |

**A7. Evaluation: offline and online**

| New module | From (notes) | From (core) |
|---|---|---|
| A7.1 Why offline good does not mean online good | 1.4.1, 1.4.5 part (checklist, worked case), 7.1.1, 7.1.2 | 1.1, 6.1, 6.2, 4.8 |
| A7.2 The offline eval set and missing labels | 1.4.2, 7.2.1 - 7.2.3 | 1.1, 6.1 |
| A7.3 Ranking metrics | 7.3.1 - 7.3.5, 4.10.1, 4.10.2 | 6.1, 3.5, 6.4 |
| A7.4 Classification metrics (D4) | 7.4.1 - 7.4.5 | 6.1 |
| A7.5 Calibration and log loss (D4) | 7.5.1 - 7.5.3 | 6.1 |
| A7.6 Making offline numbers trustworthy | 7.6.1 - 7.6.5 | 6.1 |
| A7.7 Why online testing is required | 7.7.1, 7.7.2 | 6.2, 4.8 |
| A7.8 A/B experiment design (D3) | 7.8.1 - 7.8.5 | 6.2, 4.8 |
| A7.9 Validity and variance reduction (D3) | 7.9.1 - 7.9.5 | 6.2 |
| A7.10 Analysis and decision (D3) | 7.10.1 - 7.10.4 | 6.2, 4.8 |

**A8. Deployment and operations**

| New module | From (notes) | From (core) |
|---|---|---|
| A8.1 The latency budget | 8.1.1 - 8.1.3, 5.5.5 | 6.3, 4.5 |
| A8.2 Making the system faster | 8.2.1 - 8.2.4, 5.6.3 | 6.3, 4.7 |
| A8.3 Caching and pre-computation | 8.3.1 - 8.3.6 | 6.5 |
| A8.4 Serving path and release | 8.4.1 - 8.4.3, 5.6.4 | 6.6, 4.7 |
| A8.5 Retraining schedule | 8.5.1 - 8.5.3 | 6.6, 7.2 |
| A8.6 Monitoring and alerting | 8.6.1 - 8.6.3, 9.5.1, 9.5.2 | 6.3, 6.6, 7.2 |
| A8.7 Disaster recovery | 8.7.1, 8.7.2 | 6.6 |
| A8.8 Cost | 8.8.1 | 6.6 |
| A8.9 Lessons and the improvement cycle | 9.6.1, 9.6.2 | 7.2 |

### Part B: ML fundamentals (the details)

**B1. Training a neural network**

| New module | From (notes) | From (core) |
|---|---|---|
| B1.1 Loss, backpropagation and the update; losses on logits | 2.1.1, 5.4.2 | 1.2, 4.7 |
| B1.2 Activation functions; ReLU sparsity vs dead units | 2.1.2, 5.6.1 | 1.2, 4.6, 4.7 |
| B1.3 Vanishing and exploding gradients, normalization | 2.1.3, 5.4.5 | 1.2, 4.6, 4.7 |
| B1.4 Regularization and overfitting; capacity tuning | 2.1.4, 5.4.8 | 1.2, 4.6 |
| B1.5 Optimizers; AdamW vs SGD with momentum | 2.1.5, 5.4.6 | 1.2, 4.7 |
| B1.6 Learning rate schedule and batch size | 2.1.6, 5.4.7 | 1.2, 4.7 |

**B2 and B3 exist only if you choose (b) for D3 or D4:** B2 Classification metrics and calibration, B3 Statistics for experiments. Part B is also where future general topics go (attention and transformers, embedding geometry).

**Size after the move (notes words, pages 1-6 and 10 as written):** Part A about 192,000, Part B about 16,000 (page 2.1 plus topics 5.4.2, 5.4.5 - 5.4.8 and 5.6.1). Part B is small because most of the course is recommender-specific already. D2-D4 are the levers if you want it larger.

## 4. What each old page becomes

| Old page | Goes to |
|---|---|
| 1 Problem and system shape | A1 (1.1-1.3), A2 and A3 (1.4.3, 1.4.4), A7 (1.4.1, 1.4.2, 1.4.5), A4 and A5 (1.3.3, 1.2.3) |
| 2 Learning foundations | B1 (2.1), A4 (2.2), A3 (2.2.8), A5 (2.3) |
| 3 Data and features | A2 (3.1, 3.2, 3.4, 3.5), A3 (3.3) |
| 4 Retrieval | A4, except 4.2.1 -> A2, 4.8 -> A3, 4.10 -> A7 |
| 5 Ranking | A5, except 5.4.3 -> A2, 5.4.2/5.4.5-5.4.8/5.6.1 -> B1, 5.5.5/5.6.3/5.6.4 -> A8 |
| 6 Re-ranking | A6, unchanged |
| 7 Evaluation | A7, unchanged |
| 8 Production | A8, unchanged |
| 9 Design choices and lessons | spread out: A1 (9.1, 9.2.6), A2 (9.4), A3 (9.2.5), A4-A6 (9.2.1-9.2.4, 9.3), A8 (9.5, 9.6) |
| 10 Advanced | A3 (10.1, 10.2), A5 (10.3) |

## 5. Topics that split across two places

Each part moves whole; nothing in it is rewritten except the transition sentences.

| Topic | Part 1 goes to | Part 2 goes to |
|---|---|---|
| 1.3.3 Retrieval sources, and CF is a principle | A4.6: several sources | A4.7: CF as a principle |
| 1.4.3 The world changes after the model ships | A2.5: feedback loop | A2.6: temporal drift; A2.4: label delay |
| 1.4.4 The training data was not like serving | A2.7: leakage, sample vs population | A3.7: training-serving skew |
| 1.4.5 Putting it together | A3.7: consistency section | A7.1: checklist and worked case |
| Core 1.1 (problem definition) | A1: scale, objectives, funnel | A2, A3, A7: the offline-online list |
| Core 4.6, 4.7 (ranker network and training loop) | A5: ranker decisions (D1) | B1: generic mechanics |
| Core 7.1, 7.2 (design choices, lessons) | each comparison and lesson goes to the module it compares (section 3) | |

## 6. Neighbours that will repeat each other (merge later, with your approval)

After the move these pairs sit in the same section. Each pair currently says some of the same things. They are listed here and not merged.

| New module | Repeated pair |
|---|---|
| A2.4 | 3.2.5 online and offline retraining vs 8.5.2 (A8.5) |
| A2.5 | 1.4.3 feedback loop vs 3.4.2 selection bias |
| A2.6 | 1.4.3 temporal drift vs 3.4.3 concept drift vs 9.4 kinds of drift: three passes on drift |
| A2.7 | 1.4.4 feature leakage vs 3.5.2 three leakage cases vs 7.6.3 (A7.6) |
| A3.5 | 3.3.5 text and image encodings vs 10.2 encoders |
| A4.7 | 1.3.3 CF principle vs 4.7 four types of CF |
| A5.2 | 1.2.3 why one model vs 2.3.1 combination problem vs 5.2.1 one model, three heads |
| A2.2 / A5.2 | 3.2.2 multi-task heads vs composite label vs 5.2.2 alternatives |
| A5.3 | 5.3.8 BatchNorm not LayerNorm vs B1.3 normalization |
| A5.4 / B1 | the D1 settings table vs 2.1.4 - 2.1.6 |
| B1.2 | 2.1.2 dying ReLU vs 5.6.1 sparsity vs dead neurons |
| A7.2 | 1.4.2 missing labels and position bias vs 7.2.2 and 7.2.3 remedies vs 3.4.1 position bias (A2.5) |
| A7.3 | 4.10.1 Recall@K by segment vs 7.3.2 |
| A8.4 | 8.4.2 canary and rollback vs 7.10.4 rollout (A7.10) |

## 7. Your reference framework vs core: gaps

These items of your framework have no section in core. Under the closure rule they are not added by the move. They are filled later through questions, core first.

| Framework item | Status in core |
|---|---|
| Clarifying questions as a checklist (users, DAU/MAU, catalog size, scale, latency, which stages are needed) | The facts exist (A1); no clarifying-questions list |
| A working baseline first (popularity, heuristic, logistic regression) | Only the popularity baseline as an eval reference (7.6.1) |
| CTR vs CVR trade-off, ads, value optimization | CVR appears in two files only; no ads ranking |
| Missing feature values | Not covered |
| One-hot encoding vs embeddings | Mentioned in passing; no comparison |
| Freshness as a feature | Mentioned under caching and drift; not as a feature |
| Negative sampling strategies for ranking data (not retrieval) | Retrieval negatives are covered; ranking-side sampling only as stratified sampling |
| Wide and Deep as its own model | Only as an alternative in a comparison |
| Different domain (nearby places, ads) | Examples are video; cross-domain sections exist per stage |

## 8. What else changes

| Item | Change |
|---|---|
| `core/` | New folders: `core/A1-problem/`, ..., `core/A8-deployment/`, `core/B1-training/`. Files renamed to the new numbers. Split modules cut at existing headings. `00-INDEX.md` rewritten |
| `learn/md/` | Files renamed to `A1-...md` ... `B1-...md`. Topic numbers and headings renumbered. "Used later by" and "Builds on" lines rewritten from the new links. Module openings and transition sentences rewritten where a topic now comes earlier or later |
| Cross-references | about 1,084 "See x.y.z" links in learn/md and about 335 "Part x.y" references in core, rewritten by a script from the mapping file |
| `learn/authoring/outline-*.md`, overview | Rebuilt in the new order first (Phase 2), for your review |
| `learn/build.py`, `check.py` | Page numbering assumes two-digit prefixes; updated for A1-A8, B1 |
| `check-constants.py` | Rules use text patterns, not paths, so they should still work. Rerun, and replay the rules on the moved files |
| `MAPPING.md` (new) | Old number -> new number, for notes topics and core modules. qa/, review/, weakness/ keep their old numbers and point here |
| `CLAUDE.md`, `README.md`, `trajectory.md` | Page table and folder map updated |
| Memory | The page-rule memory and the "pages 7-9 owed Builds-on lines" note updated |

## 9. Phases

1. **Phase 1, decide.** You review this plan and answer D1-D7. Adjust any row of section 3.
2. **Phase 2, outlines and overview.** Rewrite outline-A to F into the new order and rebuild the overview. You read the new overview as the map, before any core or notes file changes. Cheap to change at this point.
3. **Phase 3, core.** Move and split core files to match. Run the Step 4 citation scripts and check-constants. **Done 2026-12-11:** 494 old blocks (121 cut from longer sections) went into 74 module files; all 8,028 content lines landed once (no-loss check); 1,013 cross-references and 61 above/below pointers were rewritten to the new numbers; 38 cut pieces carry their section's citation footnote as a shared footnote; the outline's core references point to the new modules. Old core is in `archive/core-2026-12-11/`, the map in `MAPPING.md`. The scripts and assignment files are in `learn/authoring/new-outline/restructure/core-move/`.
4. **Phase 4, notes.** Move and split learn/md files, renumber, rewrite links and transitions, rebuild, check light and dark. **Done 2026-12-11:** a script (`learn/authoring/new-outline/restructure/notes-move/notes_move.py`) moved all 170 written note topics, unchanged, into the new order: 11 pages (A1-A9, B1, B2) in 28 files. It renumbered headings, the 279 figure ids and the "See" links, and confirmed that all 12,766 content lines arrived. Five agents then did the editing: ledes and "How this section fits", module openings, 15 merged topics, "What to remember" lists, 110 ambiguous links, transitions, and the stale claims that core corrected on 2026-12-11. Compared with the moved copy: no figure or heading lost, no qa or review citation lost; one check question fewer (A5.2.2: three questions that asked the same thing became one). 147 of the 302 topics have no notes yet and are stubs that point to core (mostly A7, A8, A9, B2). Core fixes found on the way: A2.5 and A9.1 still trained on Aug 1-25 (now Aug 1-24 with the gap day); A5.4's tuning recipe and B1.4 still said "L2" for the ranker (now AdamW weight decay); the B1 outline said "AdamW everywhere" (fixpost/P2.md). `build.py` is no longer paused; it groups pages by section prefix and runs `make_index.py`, whose cards now link to the pages. `check.py` resolves links into the archive and into the overview. `check-constants.py` has 14 new rules for the 2026-12-11 corrections, each replayed: every rule fires on the archived pre-fix files and is silent on the current ones. It now scans the new outline in place of the archived old outlines. The old notes are in `archive/learn-md-2026-12-11/`.
5. **Phase 5, no-loss check.** A script compares before and after: every outline bullet, every core line (headings and footers excepted), every figure id and every check question appears exactly once. Word counts per part are reported. Commit only when you ask. **Done 2026-12-11**, against commit 6172e76 (before the reorganization). The script and the classifications are in `learn/authoring/new-outline/restructure/phase5/`.

| Part | Old content lines | Present (normalized) | Close match (edited) | No close match | Lost | Words old -> new |
|---|---|---|---|---|---|---|
| core | 5,196 | 4,819 | 334 | 43 | 0 | 72,348 -> 120,651 |
| notes | 11,867 | 11,222 | 450 | 195 | 0 | 264,224 -> 275,701 |
| outline | 2,668 | 2,137 | 332 | 199 | 0 | 48,805 -> 70,818 |

Each line with no close match was read against the new files. Core: 43, all corrections with dated notes or the same content in other words. Notes: 37 corrections, 107 kept in other words, 51 openings and summaries rewritten by design. Outline: 28 corrections, 59 kept, 112 headings and pointers rewritten by design. Figures: 171 of 171 present exactly once. Check questions and answers: 477 -> 475, the A5.2.2 merge of three questions that asked the same thing. qa gained 12 SUPERSEDED notes and lost no line; review, weakness and trajectory are unchanged. Core's growth in words comes from the gap additions (G1-G6) and the corrections, made before the move; the move itself kept every line (Phase 3). One defect found: core A5.2 said learning-to-rank "directly optimizes" nDCG and was rejected because it "assumes a single ranking metric", which its own LTR-losses section contradicts. Fixed in core, the outline (fixpost/P3.md) and the notes, with a check-constants rule that fires 6 times on the base commit.
6. **Phase 6, merges (later, optional).** Go through section 6 one pair at a time, with your approval for each.

Phases 2-5 run one at a time, and each ends with a report and your go-ahead.
