# Core Knowledge Index

Core is organized in two sections. Section A is the ML fundamentals. Section B is the recommender system wiki, in the order a system is built. Each module is one file, `<An>-*/<An.m>-*.md`, and matches module An.m of the outline (`learn/authoring/new-outline/`) and of the overview (`learn/html/overview.html`).

Moved 2026-12-11 from the old 8-section layout (REORG-PLAN.md, Phase 3). `MAPPING.md` at the repository root maps every old section to its new place. qa/, review/ and weakness/ keep the old numbers.

**Teaching status** is still recorded by old module (CLAUDE.md, Current State). The line "Moved ... from old core" at the top of each file names its old modules.

## A1 Training a neural network

How does a network turn a loss into weight updates, and which choices keep that training stable and stop it from overfitting?

| Module | File | From old core | Lines |
|---|---|---|---|
| A1.1 Loss, backpropagation and the update | `A1-training/A1.1-loss-backpropagation-and-the-update.md` | 1.2, 4.7 | 167 |
| A1.2 Activation functions | `A1-training/A1.2-activation-functions.md` | 1.2, 4.6 | 136 |
| A1.3 Vanishing and exploding gradients, and normalization | `A1-training/A1.3-vanishing-and-exploding-gradients-and-normalization.md` | 1.2, 4.6, 4.7 | 145 |
| A1.4 Regularization and overfitting | `A1-training/A1.4-regularization-and-overfitting.md` | 1.2, 4.6 | 183 |
| A1.5 Optimizers | `A1-training/A1.5-optimizers.md` | 1.2, 4.7 | 171 |
| A1.6 Learning rate schedule and batch size | `A1-training/A1.6-learning-rate-schedule-and-batch-size.md` | 1.2, 4.7 | 127 |
| A1.7 Attention and transformers | `A1-training/A1.7-attention-and-transformers.md` | 1.2 | 43 |

## A2 Statistics for experiments

How does an A/B test tell a real effect from noise, how many users does it need, and which reading habits break it?

| Module | File | From old core | Lines |
|---|---|---|---|
| A2.1 Hypothesis test basics | `A2-statistics/A2.1-hypothesis-test-basics.md` | 6.2, 4.8 | 82 |
| A2.2 Sample size, power and MDE | `A2-statistics/A2.2-sample-size-power-and-mde.md` | 4.8, 6.2 | 115 |
| A2.3 Variance reduction with CUPED | `A2-statistics/A2.3-variance-reduction-with-cuped.md` | 6.2 | 25 |
| A2.4 Pitfalls: peeking and multiple comparisons | `A2-statistics/A2.4-pitfalls-peeking-and-multiple-comparisons.md` | 4.8, 6.2 | 71 |

## B1 Problem clarification and system shape

What is being built, for whom, at what scale and for which goal, and why must the answer be a funnel of stages?

| Module | File | From old core | Lines |
|---|---|---|---|
| B1.1 Clarifying questions | `B1-problem/B1.1-clarifying-questions.md` | 1.1 | 106 |
| B1.2 Objectives: signals, labels and business goals | `B1-problem/B1.2-objectives-signals-labels-and-business-goals.md` | 1.1 | 228 |
| B1.3 Scale and the funnel: three stages | `B1-problem/B1.3-scale-and-the-funnel-three-stages.md` | 1.1, 7.1, 6.3, 6.6 | 211 |
| B1.4 A working baseline first | `B1-problem/B1.4-a-working-baseline-first.md` | 1.1 | 32 |

## B2 Training data and labels

What data and labels does the system learn from, and what goes wrong with logged data?

| Module | File | From old core | Lines |
|---|---|---|---|
| B2.1 Raw data, collection and sampling | `B2-data-labels/B2.1-raw-data-collection-and-sampling.md` | 2.1, 2.5, 7.1 | 183 |
| B2.2 Labels | `B2-data-labels/B2.2-labels.md` | 2.4 | 207 |
| B2.3 Class imbalance | `B2-data-labels/B2.3-class-imbalance.md` | 4.7, 2.1 | 172 |
| B2.4 Bias in logged data | `B2-data-labels/B2.4-bias-in-logged-data.md` | 2.5, 1.1 | 164 |
| B2.5 Drift | `B2-data-labels/B2.5-drift.md` | 2.5, 7.2 | 129 |
| B2.6 Offline-online consistency: splits, leakage and skew | `B2-data-labels/B2.6-offlineonline-consistency-splits-leakage-and-skew.md` | 2.6, 6.1, 1.1 | 167 |

## B3 Feature engineering

Which features describe the user, the video and the context, and how is each kind encoded?

| Module | File | From old core | Lines |
|---|---|---|---|
| B3.1 Feature categories | `B3-features/B3.1-feature-categories.md` | 2.2 | 249 |
| B3.2 Categorical features: one-hot, sparse and dense, embeddings | `B3-features/B3.2-categorical-features-onehot-sparse-and-dense.md` | 2.3, 2.2 | 130 |
| B3.3 Numeric features: scaling and missing values | `B3-features/B3.3-numeric-features-scaling-and-missing-values.md` | 2.3, 7.1 | 159 |
| B3.4 Sequence features: watch history with a transformer | `B3-features/B3.4-sequence-features-watch-history-with-a.md` | 8.1 | 379 |
| B3.5 Text, image and video: pre-trained encoders | `B3-features/B3.5-text-image-and-video-pretrained-encoders.md` | 8.2, 2.3 | 313 |

## B4 Modeling: retrieval

How does the system cut billions of videos to a few hundred candidates in tens of milliseconds, including for new users and new videos?

| Module | File | From old core | Lines |
|---|---|---|---|
| B4.1 Why retrieval exists and its budget | `B4-retrieval/B4.1-why-retrieval-exists-and-its-budget.md` | 3.1 | 69 |
| B4.2 Collaborative filtering | `B4-retrieval/B4.2-collaborative-filtering.md` | 1.1, 3.4, 7.1 | 333 |
| B4.3 The two-tower model | `B4-retrieval/B4.3-the-twotower-model.md` | 3.4, 7.1, 3.2 | 150 |
| B4.4 Training the two-tower model: InfoNCE | `B4-retrieval/B4.4-training-the-twotower-model-infonce.md` | 1.3, 3.2 | 333 |
| B4.5 Negatives: in-batch, random and hard | `B4-retrieval/B4.5-negatives-inbatch-random-and-hard.md` | 3.7, 1.3 | 156 |
| B4.6 ANN index and serving | `B4-retrieval/B4.6-ann-index-and-serving.md` | 1.2, 3.3 | 238 |
| B4.7 Multiple retrieval sources | `B4-retrieval/B4.7-multiple-retrieval-sources.md` | 1.1, 3.5, 6.4 | 363 |
| B4.8 Cold start: new users, videos and creators | `B4-retrieval/B4.8-cold-start-new-users-videos-and.md` | 3.6, 1.3, 3.2 | 203 |
| B4.9 Retrieval architectures beyond two-tower | `B4-retrieval/B4.9-retrieval-architectures-beyond-twotower.md` | 3.8, 3.1 | 59 |
| B4.10 Debugging low recall | `B4-retrieval/B4.10-debugging-low-recall.md` | 3.3, 3.7 | 64 |

## B5 Modeling: ranking

How does one model score each candidate on click, watch time and engagement, and turn three scores into one order?

| Module | File | From old core | Lines |
|---|---|---|---|
| B5.1 The ranking problem | `B5-ranking/B5.1-the-ranking-problem.md` | 4.1, 4.5 | 82 |
| B5.2 Multi-task structure and task conflict | `B5-ranking/B5.2-multitask-structure-and-task-conflict.md` | 1.4, 4.2, 2.4, 4.1, 4.4, 7.1 | 467 |
| B5.3 Ranking architecture: DCNv2 and alternatives | `B5-ranking/B5.3-ranking-architecture-dcnv2-and-alternatives.md` | 4.4, 4.5, 4.6, 1.2, 7.1 | 601 |
| B5.4 Training the ranker: losses, task weights and settings | `B5-ranking/B5.4-training-the-ranker-losses-task-weights.md` | 4.7, 4.5, 1.4, 4.2, 7.1, 4.6 | 682 |
| B5.5 Serving: from three heads to one order | `B5-ranking/B5.5-serving-from-three-heads-to-one.md` | 4.5, 4.7, 1.4, 7.1, 4.3 | 215 |
| B5.6 Debugging the ranker | `B5-ranking/B5.6-debugging-the-ranker.md` | 4.6 | 63 |
| B5.7 Scaling the ranker: Wukong | `B5-ranking/B5.7-scaling-the-ranker-wukong.md` | 8.3 | 252 |

## B6 Modeling: re-ranking

Why does the final slate need a separate set-level step, how does it work, and how is it measured and tuned?

| Module | File | From old core | Lines |
|---|---|---|---|
| B6.1 Why a re-ranking stage exists | `B6-reranking/B6.1-why-a-reranking-stage-exists.md` | 5.1 | 87 |
| B6.2 What re-ranking does: selection, then ordering | `B6-reranking/B6.2-what-reranking-does-selection-then-ordering.md` | 5.1 | 141 |
| B6.3 The MMR algorithm | `B6-reranking/B6.3-the-mmr-algorithm.md` | 5.2, 7.1 | 209 |
| B6.4 Measuring diversity | `B6-reranking/B6.4-measuring-diversity.md` | 5.3, 5.2 | 229 |
| B6.5 Tuning alpha and reading the A/B test | `B6-reranking/B6.5-tuning-alpha-and-reading-the-ab.md` | 5.3 | 115 |
| B6.6 Business constraints: nudge or guarantee | `B6-reranking/B6.6-business-constraints-nudge-or-guarantee.md` | 5.2, 5.3 | 80 |
| B6.7 Debugging re-ranking | `B6-reranking/B6.7-debugging-reranking.md` | 5.2, 5.3 | 78 |
| B6.8 Cross-domain transfer | `B6-reranking/B6.8-crossdomain-transfer.md` | 5.1, 5.2, 5.3 | 159 |

## B7 Evaluation: offline and online

How do you know a new model is better, offline before launch and online with real users?

| Module | File | From old core | Lines |
|---|---|---|---|
| B7.1 Why offline good does not mean online good | `B7-evaluation/B7.1-why-offline-good-does-not-mean.md` | 6.1, 1.1, 6.2, 4.8 | 140 |
| B7.2 The offline eval set and missing labels | `B7-evaluation/B7.2-the-offline-eval-set-and-missing.md` | 6.1 | 130 |
| B7.3 Ranking metrics | `B7-evaluation/B7.3-ranking-metrics.md` | 6.1, 6.4 | 236 |
| B7.4 Classification metrics | `B7-evaluation/B7.4-classification-metrics.md` | 6.1 | 292 |
| B7.5 Calibration and log loss | `B7-evaluation/B7.5-calibration-and-log-loss.md` | 6.1 | 102 |
| B7.6 The metric menu per stage, with baselines | `B7-evaluation/B7.6-the-metric-menu-per-stage-with.md` | 6.1 | 80 |
| B7.7 Making offline numbers trustworthy | `B7-evaluation/B7.7-making-offline-numbers-trustworthy.md` | 6.1 | 90 |
| B7.8 A/B experiment design | `B7-evaluation/B7.8-ab-experiment-design.md` | 6.2, 4.8 | 259 |
| B7.9 Validity checks | `B7-evaluation/B7.9-validity-checks.md` | 6.2 | 112 |
| B7.10 Analysis and decision | `B7-evaluation/B7.10-analysis-and-decision.md` | 4.8, 6.2 | 141 |
| B7.11 Offline up, online flat: the full checklist | `B7-evaluation/B7.11-offline-up-online-flat-the-full.md` | 6.1, 1.1 | 126 |

## B8 Deployment and operations

How does the system meet its latency budget, ship safely, stay fresh and stay healthy?

| Module | File | From old core | Lines |
|---|---|---|---|
| B8.1 The request path and the latency budget | `B8-deployment/B8.1-the-request-path-and-the-latency.md` | 6.4, 6.6, 7.2, 6.3, 4.7 | 166 |
| B8.2 Making the system faster | `B8-deployment/B8.2-making-the-system-faster.md` | 6.3, 4.6 | 284 |
| B8.3 Caching and pre-computation | `B8-deployment/B8.3-caching-and-precomputation.md` | 6.5 | 312 |
| B8.4 Releasing a model | `B8-deployment/B8.4-releasing-a-model.md` | 4.7, 6.6, 4.8, 6.2 | 190 |
| B8.5 Retraining schedule | `B8-deployment/B8.5-retraining-schedule.md` | 3.2, 6.6, 2.4, 3.3 | 257 |
| B8.6 Training infrastructure | `B8-deployment/B8.6-training-infrastructure.md` | 6.6 | 96 |
| B8.7 Monitoring and alerting | `B8-deployment/B8.7-monitoring-and-alerting.md` | 7.2, 6.6, 6.3 | 141 |
| B8.8 Disaster recovery | `B8-deployment/B8.8-disaster-recovery.md` | 6.6 | 192 |
| B8.9 Cost | `B8-deployment/B8.9-cost.md` | 6.6 | 54 |

## B9 The system as a whole

With every stage understood, how do the stages depend on each other, which design fits which situation, and what was learned?

| Module | File | From old core | Lines |
|---|---|---|---|
| B9.1 How the stages work together | `B9-system/B9.1-how-the-stages-work-together.md` | 7.2 | 104 |
| B9.2 Choosing a design for the situation | `B9-system/B9.2-choosing-a-design-for-the-situation.md` | 7.1, 7.2 | 59 |
| B9.3 Lessons and the improvement cycle | `B9-system/B9.3-lessons-and-the-improvement-cycle.md` | 7.2 | 109 |
