# MAPPING: old core -> new core

Core moved on 2026-12-11 (REORG-PLAN.md, Phase 3) from `core/section-N-*/N.M-*.md` to one file per module of the new structure, `core/<Section>-*/<An.m>-*.md`.
qa/, review/, weakness/ and trajectory.md keep the old numbers. Use this file to find where an old section now lives.
Cross-references inside core were rewritten to the new numbers.

On 2026-12-27 the section letters were swapped: A1-A9 (the recommender) became B1-B9, and B1 and B2 (the ML
fundamentals) became A1 and A2. Only the letter changed: old A5.4.2 is now B5.4.2, and old B1.6 is now A1.6.
This file uses the new letters. A record dated before that day (qa/, review/, weakness/, trajectory.md, REORG-PLAN.md,
tree-moves.md, partc-preferences.md, the audit) keeps the old ones.

## Old module -> new modules

| Old | File | Now in |
|---|---|---|
| 1.1 | `section-1-foundation/1.1-problem-definition-business-objectives.md` | B1.3, B1.2, B4.7, B4.2, B7.1, B2.4, B7.11, B2.6, B1.1, B1.4 |
| 1.2 | `section-1-foundation/1.2-neural-network-fundamentals.md` | A1.2, A1.3, B5.3, B4.6, A1.4, A1.5, A1.6, A1.1, A1.7 |
| 1.3 | `section-1-foundation/1.3-contrastive-learning-retrieval.md` | B4.4, B4.5, B4.8 |
| 1.4 | `section-1-foundation/1.4-multitask-learning-signal-combination.md` | B5.2, B5.4, B5.5 |
| 2.1 | `section-2-data-pipeline/2.1-data-pipeline-at-scale.md` | B2.1, B2.3 |
| 2.2 | `section-2-data-pipeline/2.2-feature-taxonomy.md` | B3.1, B3.2 |
| 2.3 | `section-2-data-pipeline/2.3-feature-engineering-techniques.md` | B3.2, B3.3, B3.5 |
| 2.4 | `section-2-data-pipeline/2.4-labeling-strategy.md` | B2.2, B5.2, B8.5 |
| 2.5 | `section-2-data-pipeline/2.5-data-quality-issues.md` | B2.1, B2.4, B2.5 |
| 2.6 | `section-2-data-pipeline/2.6-data-split-leakage-prevention.md` | B2.6 |
| 3.1 | `section-3-retrieval-stage/3.1-scale-problem-solution.md` | B4.1, B4.9 |
| 3.2 | `section-3-retrieval-stage/3.2-two-tower-neural-network.md` | B4.3, B4.4, B4.8, B8.5 |
| 3.3 | `section-3-retrieval-stage/3.3-vector-search-faiss.md` | B4.6, B4.10, B8.5 |
| 3.4 | `section-3-retrieval-stage/3.4-collaborative-filtering.md` | B4.2, B4.3 |
| 3.5 | `section-3-retrieval-stage/3.5-multiple-retrieval-sources.md` | B4.7 |
| 3.6 | `section-3-retrieval-stage/3.6-cold-start-handling.md` | B4.8 |
| 3.7 | `section-3-retrieval-stage/3.7-hard-negatives-retrieval.md` | B4.5, B4.10 |
| 3.8 | `section-3-retrieval-stage/3.8-retrieval-architectures-beyond-two-tower.md` | B4.9 |
| 4.1 | `section-4-ranking-stage/4.1-ranking-problem-formulation.md` | B5.1, B5.2 |
| 4.2 | `section-4-ranking-stage/4.2-ranking-objectives-multitask-learning.md` | B5.2, B5.4 |
| 4.3 | `section-4-ranking-stage/4.3-multitask-weight-tuning-ab-testing.md` | B5.5 |
| 4.4 | `section-4-ranking-stage/4.4-alternative-ranking-strategies.md` | B5.2, B5.3 |
| 4.5 | `section-4-ranking-stage/4.5-ranking-architecture-dcnv2.md` | B5.1, B5.3, B5.4, B5.5 |
| 4.6 | `section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md` | B5.3, A1.3, B5.4, A1.4, B5.6, B8.2, A1.2 |
| 4.7 | `section-4-ranking-stage/4.7-full-training-loop-end-to-end.md` | B5.4, A1.1, B2.3, A1.3, A1.5, A1.6, B5.5, B8.1, B8.4 |
| 4.8 | `section-4-ranking-stage/4.8-ab-testing-production-experimentation.md` | B7.1, B7.8, A2.2, A2.1, A2.4, B7.10, B8.4 |
| 5.1 | `section-5-reranking-stage/5.1-reranking-purpose-framing.md` | B6.1, B6.2, B6.8 |
| 5.2 | `section-5-reranking-stage/5.2-reranking-mmr-algorithm.md` | B6.3, B6.7, B6.8, B6.4, B6.6 |
| 5.3 | `section-5-reranking-stage/5.3-reranking-results.md` | B6.4, B6.5, B6.7, B6.6, B6.8 |
| 6.1 | `section-6-evaluation-production/6.1-evaluation-offline.md` | B7.1, B7.2, B7.3, B7.6, B7.4, B7.5, B7.7, B7.11, B2.6 |
| 6.2 | `section-6-evaluation-production/6.2-evaluation-online.md` | B7.8, B7.1, A2.2, B7.9, A2.3, A2.1, B7.10, A2.4, B8.4 |
| 6.3 | `section-6-evaluation-production/6.3-production-latency.md` | B8.2, B8.1, B1.3, B8.7 |
| 6.4 | `section-6-evaluation-production/6.4-production-retrieval-sources.md` | B4.7, B7.3, B8.1 |
| 6.5 | `section-6-evaluation-production/6.5-production-caching-strategy.md` | B8.3 |
| 6.6 | `section-6-evaluation-production/6.6-production-serving-infrastructure.md` | B8.1, B8.4, B8.5, B8.7, B8.8, B8.9, B8.6, B1.3 |
| 7.1 | `section-7-reflection-integration/7.1-reflection-design-choices.md` | B1.3, B9.2, B4.3, B4.2, B5.3, B5.2, B2.1, B5.4, B5.5, B6.3, B3.3 |
| 7.2 | `section-7-reflection-integration/7.2-reflection-lessons-integration.md` | B9.3, B9.1, B8.1, B8.7, B2.5, B9.2 |
| 8.1 | `section-8-special-topics/8.1-sequence-features-encoding.md` | B3.4 |
| 8.2 | `section-8-special-topics/8.2-text-image-encoders.md` | B3.5 |
| 8.3 | `section-8-special-topics/8.3-wukong-scaling-law.md` | B5.7 |

## Every old section

One line per block that moved. A block cut out of a longer section is listed with its new heading.

### Old 1.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-17 | 1.1 The Scale Problem | B1.3 | The Scale Problem |
| 18-68 | 1.2 Business Objectives & Metrics | B1.2 | Business Objectives & Metrics |
| 69-108 | 1.2.1 Multiple Retrieval Sources & Ensemble Blending | B4.7 | Multiple Retrieval Sources & Ensemble Blending |
| 109-136 | 1.2.2 Terminology: Collaborative Filtering vs Two-Tower Architecture | B4.2 | Terminology: Collaborative Filtering vs Two-Tower Architecture |
| 137-193 | 1.2.3 CTR vs CVR, and Optimizing for Value | B1.2 | CTR vs CVR, and Optimizing for Value |
| 194-204 | 1.3 Why Three Stages | B1.3 | Why Three Stages |
| 205-206 | Why ranking passes 50 and not 10 | B1.3 | Why ranking passes 50 and not 10 |
| 207-220 | The 160ms is model time only | B1.3 | The 160ms is model time only |
| 221-243 | 1.4 Offline Problem != Online Problem | B7.1 | Offline Problem != Online Problem |
| 244-267 | The Feedback Loop Trap (why high AUC can still hurt the platform) | B2.4 | The Feedback Loop Trap (why high AUC can still hurt the platform) |
| 268-335 | Why Watch-Time Models Fail Online Specifically | B7.11 | Why Watch-Time Models Fail Online Specifically |
| 336-353 | Training-serving skew, example | B2.6 | Training-serving skew, example |
| 354-381 | 1.5 Clarifying Questions Before Any Design | B1.1 | Clarifying Questions Before Any Design |
| 382-408 | 1.6 A Working Baseline First | B1.4 | A Working Baseline First |
| 409-447 | 1.7 User Segments, Markets and Surfaces | B1.1 | User Segments, Markets and Surfaces |
| 448-468 | 1.8 Items with a Limited Lifetime: A Candidate Set That Changes | B1.1 | Items with a Limited Lifetime: A Candidate Set That Changes |
| 469-504 | 1.9 Exposure Concentration and Creator-Side Goals | B1.2 | Exposure Concentration and Creator-Side Goals |
| 505-538 | 1.10 Online and Offline Components | B1.3 | Online and Offline Components |
| 539-575 | 1.11 Eligibility Filtering at the Top of the Funnel | B1.3 | Eligibility Filtering at the Top of the Funnel |
| 576-595 | 1.12 Preventing Training-Serving Skew | B2.6 | Preventing Training-Serving Skew |

### Old 1.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-52 | 2.1 Activation Functions (Inject Non-Linearity) | A1.2 | Activation Functions (Inject Non-Linearity) |
| 53-103 | 2.2 Normalization (Stabilize Training) | A1.3 | Normalization (Stabilize Training) |
| 104-125 | The Normalization Layers | A1.3 | The Normalization Layers |
| 126-127 | Which one for the ranking model here? BatchNorm | B5.3 | Which one for the ranking model here? BatchNorm |
| 128-138 | L2 Normalization (for embeddings) | B4.6 | L2 Normalization (for embeddings) |
| 139-164 | RMSNorm | A1.3 | RMSNorm |
| 165-170 | 2.3 Regularization (Prevent Overfitting) | A1.4 | Regularization (Prevent Overfitting) |
| 171-196 | Dropout | A1.4 | Dropout |
| 197-205 | L1/L2 Regularization | A1.4 | L1/L2 Regularization |
| 206-226 | Detecting Overfitting (the signature to look for) | A1.4 | Detecting Overfitting (the signature to look for) |
| 227-249 | Early Stopping | A1.4 | Early Stopping |
| 250-278 | Bias and Variance: Underfitting and Overfitting by Name | A1.4 | Bias and Variance: Underfitting and Overfitting by Name |
| 279-299 | 2.4 Optimization Algorithms (Update Weights) | A1.5 | Optimization Algorithms (Update Weights) |
| 300-336 | Adam (Adaptive Moment Estimation) | A1.5 | Adam (Adaptive Moment Estimation) |
| 337-367 | 2.5 Learning Rate Scheduling (Adapt During Training) | A1.6 | Learning Rate Scheduling (Adapt During Training) |
| 368-405 | Changing the Batch Size: Adjust the Learning Rate | A1.6 | Changing the Batch Size: Adjust the Learning Rate |
| 406-418 | 2.6 Layering the Concepts | A1.1 | Layering the Concepts |
| 419-420 | What backpropagation computes, per weight | A1.3 | What backpropagation computes, per weight |
| 421-434 | What the gradient is for | A1.1 | What the gradient is for |
| 435-477 | With binary cross-entropy | A1.1 | With binary cross-entropy |
| 478-514 | 2.7 tanh, and the Activation Functions Side by Side | A1.2 | tanh, and the Activation Functions Side by Side |
| 515-553 | 2.8 Regression Losses: MSE, MAE and Huber | A1.1 | Regression Losses: MSE, MAE and Huber |
| 554-600 | 2.9 Hyperparameter Tuning | A1.6 | Hyperparameter Tuning |
| 601-640 | 2.10 Counting Parameters, and Model Size vs Data Size | A1.4 | Counting Parameters, and Model Size vs Data Size |
| 641-689 | 2.11 Adagrad, RMSProp, and Choosing an Optimizer | A1.5 | Adagrad, RMSProp, and Choosing an Optimizer |
| 690-726 | 2.12 Attention and the Transformer Block | A1.7 | Attention and the Transformer Block |

### Old 1.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-47 | 3.1 Cross-Entropy vs Contrastive Loss | B4.4 | Cross-Entropy vs Contrastive Loss |
| 48-72 | 3.2 InfoNCE Loss Deep Dive | B4.4 | InfoNCE Loss Deep Dive |
| 73-115 | Adding Mined Hard Negatives: the Mechanics | B4.5 | Adding Mined Hard Negatives: the Mechanics |
| 116-182 | 3.3 In-Batch Negatives (Efficiency Trick) | B4.4 | In-Batch Negatives (Efficiency Trick) |
| 183-208 | Popularity Bias from In-Batch Negatives: logQ Correction | B4.4 | Popularity Bias from In-Batch Negatives: logQ Correction |
| 209-280 | 3.4 Temperature Parameter (Controls Softmax Sharpness) | B4.4 | Temperature Parameter (Controls Softmax Sharpness) |
| 281-307 | 3.5 Temperature vs Learning Rate (Diagnostic Framework) | B4.4 | Temperature vs Learning Rate (Diagnostic Framework) |
| 308-334 | 3.6 Cold-Start Items and Embedding Quality | B4.8 | Cold-Start Items and Embedding Quality |
| 335-361 | 3.7 InfoNCE, Sampled Softmax, BCE and Triplet Loss Compared | B4.4 | InfoNCE, Sampled Softmax, BCE and Triplet Loss Compared |

### Old 1.4

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-30 | 4.1 The Signal Combination Problem | B5.2 | The Signal Combination Problem |
| 31-73 | 4.2 Task Relationships: Positive vs Negative Transfer | B5.2 | Task Relationships: Positive vs Negative Transfer |
| 74-106 | 4.3 Detecting Negative Transfer (Warning Signs) | B5.2 | Detecting Negative Transfer (Warning Signs) |
| 107-174 | 4.4 Task Weighting Strategies | B5.4 | Task Weighting Strategies |
| 175-232 | Over-Weighting: the oscillation failure mode | B5.4 | Over-Weighting: the oscillation failure mode |
| 233-258 | 4.5 Resolving Conflicts & Tuning Weights | B5.4 | Resolving Conflicts & Tuning Weights |
| 259-278 | Trade-off: MTL vs Composite Label | B5.2 | Trade-off: MTL vs Composite Label |
| 279-317 | 4.6 Temperature Does NOT Balance Tasks (a distinction worth keeping straight) | B5.4 | Temperature Does NOT Balance Tasks (a distinction worth keeping straight) |
| 318-331 | 4.7 Multi-Task Weighting at Scale (Many Heads) | B5.4 | Multi-Task Weighting at Scale (Many Heads) |
| 332-333 | Loss weights are not A/B tested | B5.5 | Loss weights are not A/B tested |
| 334-451 | Loss normalization by running mean | B5.4 | Loss normalization by running mean |
| 452-462 | Detecting negative transfer without reading curves | B5.2 | Detecting negative transfer without reading curves |
| 463-495 | 4.8 MMoE and PLE: How They Work | B5.2 | MMoE and PLE: How They Work |

### Old 2.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-24 | 1.1 Raw Data Sources | B2.1 | Raw Data Sources |
| 25-50 | Key challenge: Scale (stratified sampling, two click rates) | B2.1 | Key challenge: Scale (stratified sampling, two click rates) |
| 51-90 | 1.2 Ranking Training Data: Impressions, Negatives and Downsampling | B2.3 | Ranking Training Data: Impressions, Negatives and Downsampling |
| 91-118 | 1.3 Data Collection: What to Log and How Labels Are Joined | B2.1 | Data Collection: What to Log and How Labels Are Joined |
| 119-135 | The collection window | B2.1 | The collection window |
| 136-155 | Feature logging at serving ("log and wait") | B2.1 | Feature logging at serving ("log and wait") |
| 156-194 | 1.4 Class Weighting vs Downsampling: Which and When | B2.3 | Class Weighting vs Downsampling: Which and When |
| 195-230 | 1.5 Focal Loss and Upsampling Positives | B2.3 | Focal Loss and Upsampling Positives |
| 231-257 | 1.6 Streaming Data Pipeline | B2.1 | Streaming Data Pipeline |

### Old 2.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-25 | 2.1 Three Feature Categories | B3.1 | Three Feature Categories |
| 26-43 | 2.2 Feature Importance Hierarchy | B3.1 | Feature Importance Hierarchy |
| 44-65 | 2.3 Sparse vs Dense Representation | B3.2 | Sparse vs Dense Representation |
| 66-102 | 2.4 Freshness Features | B3.1 | Freshness Features |
| 103-137 | 2.5 Real-Time Counters and Trend Features | B3.1 | Real-Time Counters and Trend Features |
| 138-163 | 2.6 Account, User x Item, Tag, Social and Model-Output Features | B3.1 | Account, User x Item, Tag, Social and Model-Output Features |
| 164-193 | 2.7 Three Layers of Personalization | B3.1 | Three Layers of Personalization |
| 194-215 | 2.8 Measuring Feature Importance | B3.1 | Measuring Feature Importance |

### Old 2.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-45 | 3.1 Embedding Dimensions for Categorical Features | B3.2 | Embedding Dimensions for Categorical Features |
| 46-81 | 3.2 Normalization Strategies for Continuous Features | B3.3 | Normalization Strategies for Continuous Features |
| 82-101 | 3.3 Text and Image Encodings | B3.5 | Text and Image Encodings |
| 102-109 | Key principle: comparable ranges, and log scaling alone is not normalization | B3.3 | Key principle: comparable ranges, and log scaling alone is not normalization |
| 110-133 | 3.4 Missing Feature Values | B3.3 | Missing Feature Values |
| 134-164 | 3.5 One-Hot Encoding vs Embeddings | B3.2 | One-Hot Encoding vs Embeddings |
| 165-192 | 3.6 Rare and Unseen Categorical Values | B3.2 | Rare and Unseen Categorical Values |

### Old 2.4

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-36 | 4.1 Why Different Labels Per Stage | B2.2 | Why Different Labels Per Stage |
| 37-48 | Why multi-task instead of composite? | B5.2 | Why multi-task instead of composite? |
| 49-84 | 4.2 Watch Time Metric & Normalization | B2.2 | Watch Time Metric & Normalization |
| 85-140 | 4.3 Multi-Task vs Composite Labels | B5.2 | Multi-Task vs Composite Labels |
| 141-177 | 4.4 Feedback Delay & Online Training | B8.5 | Feedback Delay & Online Training |
| 178-210 | Which Metric Is the Clickbait Canary? | B2.2 | Which Metric Is the Clickbait Canary? |
| 211-244 | 4.5 Defining Positives and Explicit Negatives | B2.2 | Defining Positives and Explicit Negatives |
| 245-283 | 4.6 Explicit vs Implicit Feedback, and Graded Labels | B2.2 | Explicit vs Implicit Feedback, and Graded Labels |
| 284-308 | 4.7 Human Labels and Label Quality | B2.2 | Human Labels and Label Quality |

### Old 2.5

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-17 | 5.1 Feedback Delay | B2.1 | Feedback Delay |
| 18-54 | 5.2 Position Bias | B2.4 | Position Bias |
| 55-68 | 5.3 Selection Bias | B2.4 | Selection Bias |
| 69-109 | 5.4 Concept Drift (Temporal Overfitting) | B2.5 | Concept Drift (Temporal Overfitting) |
| 110-137 | 5.5 Popularity Bias, Network Effect and Recency Bias | B2.4 | Popularity Bias, Network Effect and Recency Bias |
| 138-165 | 5.6 Drift Names and How They Map | B2.5 | Drift Names and How They Map |
| 166-189 | 5.7 Estimating Position Propensities | B2.4 | Estimating Position Propensities |
| 190-220 | 5.8 Exploration Traffic | B2.4 | Exploration Traffic |

### Old 2.6

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-18 | 6.1 Temporal Split (Correct) | B2.6 | Temporal Split (Correct) |
| 19-39 | 6.2 Random Split (Wrong for Recommendation) | B2.6 | Random Split (Wrong for Recommendation) |
| 40-51 | 6.3 Why This Matters for Recommendations | B2.6 | Why This Matters for Recommendations |
| 52-82 | 6.4 Rolling (Walk-Forward) Validation Instead of k-Fold | B2.6 | Rolling (Walk-Forward) Validation Instead of k-Fold |

### Old 3.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-15 | The Bottleneck: 3B Videos, 50ms Latency | B4.1 | The Bottleneck: 3B Videos, 50ms Latency |
| 16-35 | Latency Breakdown (Production Reality) | B4.1 | Latency Breakdown (Production Reality) |
| 36-41 | The Funnel Can Include a Pre-Ranking Stage | B4.9 | The Funnel Can Include a Pre-Ranking Stage |
| 42-71 | Choosing K: Why 100, Not 50 or 300 | B4.1 | Choosing K: Why 100, Not 50 or 300 |

### Old 3.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-21 | Architecture | B4.3 | Architecture |
| 22-35 | Training | B4.4 | Training |
| 36-59 | Why Temperature Matters Here But Not in Classification | B4.4 | Why Temperature Matters Here But Not in Classification |
| 60-88 | Representing Sequence Features in the User Tower | B4.3 | Representing Sequence Features in the User Tower |
| 89-112 | What Can Be Crossed Inside a Two-Tower Model | B4.3 | What Can Be Crossed Inside a Two-Tower Model |
| 113-136 | Why New Items Get Weak Embeddings (Out-of-Distribution) | B4.8 | Why New Items Get Weak Embeddings (Out-of-Distribution) |
| 137-143 | Training Cadence | B8.5 | Training Cadence |
| 144-171 | Splitting the Item Tower into Content and Social Sub-Towers | B4.3 | Splitting the Item Tower into Content and Social Sub-Towers |

### Old 3.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-63 | Choosing a Similarity Metric | B4.6 | Choosing a Similarity Metric |
| 64-69 | How It Works | B4.6 | How It Works |
| 70-134 | Algorithm Selection | B4.6 | Algorithm Selection |
| 135-149 | Index Sizing and Parameter Tuning | B4.6 | Index Sizing and Parameter Tuning |
| 150-175 | FAISS defaults are tuned for speed, not for your recall target | B4.6 | FAISS defaults are tuned for speed, not for your recall target |
| 176-199 | nlist = 1M is above the sqrt(N) range, and that has a cost | B4.6 | nlist = 1M is above the sqrt(N) range, and that has a cost |
| 200-203 | How to set them | B4.6 | How to set them |
| 204-234 | Troubleshooting (CTR drops after rebuild) | B4.10 | Troubleshooting (CTR drops after rebuild) |
| 235-285 | FAISS Rebuild Frequency & Model Retraining Coupling | B8.5 | FAISS Rebuild Frequency & Model Retraining Coupling |
| 286-299 | Recompute vs Retrain | B4.6 | Recompute vs Retrain |

### Old 3.4

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-34 | First: TTNN Is an Architecture, Not a Paradigm | B4.2 | First: TTNN Is an Architecture, Not a Paradigm |
| 35-93 | The Objection That Always Comes Up: "IDs Carry No Information" | B4.2 | The Objection That Always Comes Up: "IDs Carry No Information" |
| 94-129 | Type 1: User-Based CF - Does Not Scale (the stability problem) | B4.2 | Type 1: User-Based CF - Does Not Scale (the stability problem) |
| 130-184 | Type 2: Item-Based CF - Scales (stable patterns) | B4.2 | Type 2: Item-Based CF - Scales (stable patterns) |
| 185-217 | Type 3: Matrix Factorization - Superseded by TTNN | B4.2 | Type 3: Matrix Factorization - Superseded by TTNN |
| 218-240 | Type 4: TTNN (Neural CF) - Scales with FAISS | B4.3 | Type 4: TTNN (Neural CF) - Scales with FAISS |
| 241-276 | Key Insight: Stability Dynamics | B4.2 | Key Insight: Stability Dynamics |
| 277-306 | Item-CF Similarity: Normalizing the Co-Watch Count | B4.2 | Item-CF Similarity: Normalizing the Co-Watch Count |

### Old 3.5

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-43 | (preamble) | B4.7 | (module introduction) |
| 44-53 | More Retrieval Channels, and Why ANN Alone Is Not Enough | B4.7 | More Retrieval Channels, and Why ANN Alone Is Not Enough |
| 54-67 | Further channels | B4.7 | Further channels |
| 68-74 | Merging and preparing the candidates | B4.7 | Merging and preparing the candidates |

### Old 3.6

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-42 | Which Sources Are Even Available? | B4.8 | Which Sources Are Even Available? |
| 43-65 | New Videos (New Content) | B4.8 | New Videos (New Content) |
| 66-85 | New Users (New Accounts) | B4.8 | New Users (New Accounts) |
| 86-119 | New Creators (New Channels) | B4.8 | New Creators (New Channels) |
| 120-133 | Lookalike Users and Initializing a New Item's ID Row | B4.8 | Lookalike Users and Initializing a New Item's ID Row |
| 134-146 | New item: start the ID row from similar items | B4.8 | New item: start the ID row from similar items |

### Old 3.7

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-8 | (preamble) | B4.5 | (module introduction) |
| 9-28 | Why Not: Retrieval and Ranking Need Different Negatives | B4.5 | Why Not: Retrieval and Ranking Need Different Negatives |
| 29-40 | The Cost-Benefit of Going All-In | B4.5 | The Cost-Benefit of Going All-In |
| 41-58 | Diagnosing Low Recall Before Fixing It | B4.10 | Diagnosing Low Recall Before Fixing It |
| 59-66 | What to Do Instead When Recall Is Too Low | B4.10 | What to Do Instead When Recall Is Too Low |
| 67-76 | The defensible position, stated precisely | B4.5 | The defensible position, stated precisely |
| 77-109 | Mixed Negatives: In-Batch, Random and Hard in One Setup | B4.5 | Mixed Negatives: In-Batch, Random and Hard in One Setup |
| 110-133 | When the Model Needs Hard Negatives | B4.5 | When the Model Needs Hard Negatives |

### Old 3.8

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-12 | (preamble) | B4.9 | (module introduction) |
| 13-18 | Changes That Stay Inside the Index | B4.9 | Changes That Stay Inside the Index |
| 19-24 | Changes That Replace the Index | B4.9 | Changes That Replace the Index |
| 25-38 | Adding a Stage: Pre-Ranking | B4.9 | Adding a Stage: Pre-Ranking |
| 39-49 | Choosing Among Them | B4.9 | Choosing Among Them |

### Old 4.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-14 | The Job: Recall -> Precision | B5.1 | The Job: Recall -> Precision |
| 15-45 | Three Engagement Signals | B5.1 | Three Engagement Signals |
| 46-120 | Approaches to Combining Signals | B5.2 | Approaches to Combining Signals |

### Old 4.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-14 | Architecture | B5.2 | Architecture |
| 15-32 | Training | B5.2 | Training |
| 33-38 | The rare head gets the largest loss weight; no pos_weight; not the blend weights | B5.4 | The rare head gets the largest loss weight; no pos_weight; not the blend weights |
| 39-43 | Per-signal metrics | B5.2 | Per-signal metrics |
| 44-64 | Why Multi-Task? | B5.2 | Why Multi-Task? |

### Old 4.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-77 | A/B Test Structure | B5.5 | A/B Test Structure |
| 78-109 | Example Outcome Analysis | B5.5 | Example Outcome Analysis |
| 110-121 | Quarterly Iteration | B5.5 | Quarterly Iteration |

### Old 4.4

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-15 | Strategy 1: Multi-Task (Recommended) | B5.2 | Strategy 1: Multi-Task (Recommended) |
| 16-32 | Strategy 2: Composite Label | B5.2 | Strategy 2: Composite Label |
| 33-40 | Strategy 3: Learning-to-Rank | B5.2 | Strategy 3: Learning-to-Rank |
| 41-72 | Strategy 4: A Simpler Architecture (DeepFM instead of DCNv2) | B5.3 | Strategy 4: A Simpler Architecture (DeepFM instead of DCNv2) |
| 73-112 | Model Families for Ranking: LR, Trees, Ensembles, Neural Networks | B5.3 | Model Families for Ranking: LR, Trees, Ensembles, Neural Networks |
| 113-138 | DeepFM Internals: the FM Part and the Deep Part | B5.3 | DeepFM Internals: the FM Part and the Deep Part |
| 139-168 | Learning-to-Rank Losses: Pointwise, Pairwise, Listwise | B5.2 | Learning-to-Rank Losses: Pointwise, Pairwise, Listwise |

### Old 4.5

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-36 | Why Ranking Architecture Differs from Retrieval | B5.1 | Why Ranking Architecture Differs from Retrieval |
| 37-73 | DCNv2 Architecture Overview | B5.3 | DCNv2 Architecture Overview |
| 74-107 | Explicit Interactions (Cross Network) | B5.3 | Explicit Interactions (Cross Network) |
| 108-136 | Efficiency: low-rank factorization, why low rank works, layer count and rank | B5.3 | Efficiency: low-rank factorization, why low rank works, layer count and rank |
| 137-163 | Implicit Interactions (Deep Network) | B5.3 | Implicit Interactions (Deep Network) |
| 164-185 | Concatenation: Why Cross + Deep? | B5.3 | Concatenation: Why Cross + Deep? |
| 186-204 | Multi-Task Heads (Shared Representations) | B5.3 | Multi-Task Heads (Shared Representations) |
| 205-214 | Loss function of the three heads | B5.4 | Loss function of the three heads |
| 215-216 | Loss weights and blend weights are different numbers | B5.5 | Loss weights and blend weights are different numbers |
| 217-240 | Scoring at Serving Time | B5.5 | Scoring at Serving Time |
| 241-253 | Choosing the Blend Weights | B5.5 | Choosing the Blend Weights |
| 254-295 | Wide and Deep, and How DCNv2 Differs | B5.3 | Wide and Deep, and How DCNv2 Differs |
| 296-313 | DCNv2 vs Alternatives | B5.3 | DCNv2 vs Alternatives |
| 314-368 | How Layers Build Higher-Order Interactions | B5.3 | How Layers Build Higher-Order Interactions |
| 369-392 | Stacked vs Parallel: Two Ways to Join the Cross and Deep Networks | B5.3 | Stacked vs Parallel: Two Ways to Join the Cross and Deep Networks |

### Old 4.6

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-23 | Why Deep Network Complements Cross Network | B5.3 | Why Deep Network Complements Cross Network |
| 24-44 | Architecture Design: 300->1024->512->256->128 | B5.3 | Architecture Design: 300->1024->512->256->128 |
| 45-67 | Activation Functions: ReLU Choice | B5.3 | Activation Functions: ReLU Choice |
| 68-95 | How Implicit Interactions Emerge | B5.3 | How Implicit Interactions Emerge |
| 96-118 | Gradient Flow & Vanishing Gradient Problem | A1.3 | Gradient Flow & Vanishing Gradient Problem |
| 119-120 | Solution for DCNv2: why its gradients do not vanish | B5.4 | Solution for DCNv2: why its gradients do not vanish |
| 121-131 | Production Regularization & Hyperparameter Tuning | A1.4 | Production Regularization & Hyperparameter Tuning |
| 132-138 | Dropout | A1.4 | Dropout |
| 139-193 | Batch Normalization, and BatchNorm vs LayerNorm for ranking | B5.3 | Batch Normalization, and BatchNorm vs LayerNorm for ranking |
| 194-207 | Tuning strategy: overfitting and underfitting | B5.4 | Tuning strategy: overfitting and underfitting |
| 208-241 | Debugging Deep Network Issues | B5.6 | Debugging Deep Network Issues |
| 242-248 | High inference latency (>100ms) | B8.2 | High inference latency (>100ms) |
| 249-292 | Strategic Sparsity vs Dead Neurons | A1.2 | Strategic Sparsity vs Dead Neurons |
| 293-315 | Debugging a Ranker: the Measurement Ladder | B5.6 | Debugging a Ranker: the Measurement Ladder |

### Old 4.7

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-28 | Data Pipeline: Raw Features to Tensors | B5.4 | Data Pipeline: Raw Features to Tensors |
| 29-62 | Forward Pass: Data -> Predictions | B5.4 | Forward Pass: Data -> Predictions |
| 63-77 | Loss Computation: Predictions -> Loss Values | A1.1 | Loss Computation: Predictions -> Loss Values |
| 78-82 | If watch time were predicted in seconds instead | B5.4 | If watch time were predicted in seconds instead |
| 83-108 | Why the heads emit logits and never apply sigmoid/softmax themselves | A1.1 | Why the heads emit logits and never apply sigmoid/softmax themselves |
| 109-150 | Handling class imbalance inside a task: pos_weight | B2.3 | Handling class imbalance inside a task: pos_weight |
| 151-159 | Use inverse-frequency task weights or pos_weight, never both | B5.4 | Use inverse-frequency task weights or pos_weight, never both |
| 160-161 | What pos_weight costs: calibration | B2.3 | What pos_weight costs: calibration |
| 162-185 | Multi-task loss, and the raw-seconds batch example | B5.4 | Multi-task loss, and the raw-seconds batch example |
| 186-209 | Backward Pass: Loss -> Weight Updates | B5.4 | Backward Pass: Loss -> Weight Updates |
| 210-217 | Where gradients vanish or explode | A1.3 | Where gradients vanish or explode |
| 218-219 | For DCNv2 (4 layers deep) vanishing is rare | B5.4 | For DCNv2 (4 layers deep) vanishing is rare |
| 220-235 | Optimization: Gradient Descent Variants | A1.5 | Optimization: Gradient Descent Variants |
| 236-251 | Adam | A1.5 | Adam |
| 252-262 | AdamW | A1.5 | AdamW |
| 263-273 | AdamW vs SGD with momentum | B5.4 | AdamW vs SGD with momentum |
| 274-275 | Why plain Adam needs the W | A1.5 | Why plain Adam needs the W |
| 276-285 | This ranker's optimizer split | B5.4 | This ranker's optimizer split |
| 286-291 | Learning Rate Scheduling | A1.6 | Learning Rate Scheduling |
| 292-302 | Warm-up and cosine decay in steps over one pass | B5.4 | Warm-up and cosine decay in steps over one pass |
| 303-323 | Serving: Predictions to Rankings | B5.5 | Serving: Predictions to Rankings |
| 324-334 | Latency budget (100ms total) | B8.1 | Latency budget (100ms total) |
| 335-378 | Production Checklist | B8.4 | Production Checklist |
| 379-407 | Watch Time as a Regression Head | B5.4 | Watch Time as a Regression Head |
| 408-433 | Loss for a Completion-Rate Target in [0, 1] | B5.4 | Loss for a Completion-Rate Target in [0, 1] |

### Old 4.8

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-18 | Why A/B Testing (Offline != Online) | B7.1 | Why A/B Testing (Offline != Online) |
| 19-43 | Experiment Design | B7.8 | Experiment Design |
| 44-71 | Sample size and duration | A2.2 | Sample size and duration |
| 72-92 | Metrics Strategy | B7.8 | Metrics Strategy |
| 93-120 | Running the Experiment | B7.8 | Running the Experiment |
| 121-134 | Statistical Concepts | A2.1 | Statistical Concepts |
| 135-146 | Why 80% and not 90% or 95% power | A2.2 | Why 80% and not 90% or 95% power |
| 147-154 | The two risks being balanced: Type I and Type II | A2.1 | The two risks being balanced: Type I and Type II |
| 155-162 | What this costs you in detection range | A2.2 | What this costs you in detection range |
| 163-168 | This table describes a product where sample size binds | A2.2 | This table describes a product where sample size binds |
| 169-185 | Minimum Detectable Effect (MDE) | A2.2 | Minimum Detectable Effect (MDE) |
| 186-198 | Common Pitfalls & Solutions | A2.4 | Common Pitfalls & Solutions |
| 199-209 | Pitfall 2: Multiple comparisons | A2.4 | Pitfall 2: Multiple comparisons |
| 210-252 | Pitfalls 3-5: confounding, data quality, ignoring segments | B7.10 | Pitfalls 3-5: confounding, data quality, ignoring segments |
| 253-283 | Analyzing Results | B7.10 | Analyzing Results |
| 284-296 | Rollout Strategy | B8.4 | Rollout Strategy |
| 297-301 | Post-Launch Monitoring | B8.4 | Post-Launch Monitoring |

### Old 5.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-10 | Where This Stage Sits | B6.1 | Where This Stage Sits |
| 11-25 | Why Re-Ranking Exists | B6.1 | Why Re-Ranking Exists |
| 26-55 | Why More Capacity and Better Labels Do Not Fix This | B6.1 | Why More Capacity and Better Labels Do Not Fix This |
| 56-75 | Which Stage Does What | B6.2 | Which Stage Does What |
| 76-104 | The Re-Ranking Problem | B6.1 | The Re-Ranking Problem |
| 105-160 | Selection, Not Sorting | B6.2 | Selection, Not Sorting |
| 161-173 | How Big Should the Pool Be? | B6.2 | How Big Should the Pool Be? |
| 174-197 | So When Does the Ordering Matter? | B6.2 | So When Does the Ordering Matter? |
| 198-220 | Re-Ranking vs Ranking | B6.2 | Re-Ranking vs Ranking |
| 221-254 | The Same Pattern in Other Domains | B6.8 | The Same Pattern in Other Domains |

### Old 5.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-22 | The Diversity-Relevance Trade-Off | B6.3 | The Diversity-Relevance Trade-Off |
| 23-53 | MMR Algorithm | B6.3 | MMR Algorithm |
| 54-106 | Example Walkthrough | B6.3 | Example Walkthrough |
| 107-130 | Candidates Get Harder to Admit as the Slate Fills | B6.3 | Candidates Get Harder to Admit as the Slate Fills |
| 131-158 | Why Max and Not Mean | B6.3 | Why Max and Not Mean |
| 159-175 | Why MMR Works, and What It Costs | B6.3 | Why MMR Works, and What It Costs |
| 176-199 | When Diversity Does Not Move: Debugging | B6.7 | When Diversity Does Not Move: Debugging |
| 200-215 | The Degenerate Case: An Entire Pool of Near-Duplicates | B6.7 | The Degenerate Case: An Entire Pool of Near-Duplicates |
| 216-246 | The Same Algorithm in Other Domains | B6.8 | The Same Algorithm in Other Domains |
| 247-265 | MMR and Entropy Are Not Connected | B6.4 | MMR and Entropy Are Not Connected |
| 266-273 | The two ways they disagree | B6.4 | The two ways they disagree |
| 274-290 | The Diagnostic Signature You Will Actually See | B6.4 | The Diagnostic Signature You Will Actually See |
| 291-294 | Why this is an advantage, not a flaw | B6.4 | Why this is an advantage, not a flaw |
| 295-306 | When you do want counts inside the algorithm | B6.6 | When you do want counts inside the algorithm |
| 307-320 | Where they actually meet | B6.4 | Where they actually meet |

### Old 5.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-18 | Measuring Re-Ranking Impact | B6.4 | Measuring Re-Ranking Impact |
| 19-68 | Shannon Entropy: What It Measures | B6.4 | Shannon Entropy: What It Measures |
| 69-110 | Diversity Metrics | B6.4 | Diversity Metrics |
| 111-145 | Creator diversity | B6.4 | Creator diversity |
| 146-159 | Intra-list similarity | B6.4 | Intra-list similarity |
| 160-184 | Engagement Metrics | B6.5 | Engagement Metrics |
| 185-207 | Metric hierarchy: defending a CTR drop | B6.5 | Metric hierarchy: defending a CTR drop |
| 208-215 | Decision: SHIP | B6.5 | Decision: SHIP |
| 216-251 | Tuning alpha for Optimal Trade-Off | B6.5 | Tuning alpha for Optimal Trade-Off |
| 252-265 | Diversity Is an Instrument, Not a Goal | B6.5 | Diversity Is an Instrument, Not a Goal |
| 266-298 | When a Tuned Constant Stops Working | B6.7 | When a Tuned Constant Stops Working |
| 299-314 | Business Constraints: What MMR Can and Cannot Guarantee | B6.6 | Business Constraints: What MMR Can and Cannot Guarantee |
| 315-357 | Ad placement, moderation, new creators and ordering constraints | B6.6 | Ad placement, moderation, new creators and ordering constraints |
| 358-392 | The Metrics in Another Domain: E-Commerce Search | B6.8 | The Metrics in Another Domain: E-Commerce Search |

### Old 6.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-4 | (preamble) | B7.1 | (module introduction) |
| 5-43 | What Is Central and What Is Peripheral | B7.1 | What Is Central and What Is Peripheral |
| 44-73 | Terminology: Offline, Online, Production | B7.1 | Terminology: Offline, Online, Production |
| 74-84 | Why Offline Evaluation Exists, and Its Limit | B7.1 | Why Offline Evaluation Exists, and Its Limit |
| 85-105 | Building the Offline Eval Set | B7.2 | Building the Offline Eval Set |
| 106-158 | What Each Metric Reads | B7.3 | What Each Metric Reads |
| 159-182 | Core Metrics | B7.3 | Core Metrics |
| 183-203 | 2. Precision@K (ranking) | B7.3 | Precision@K (ranking) |
| 204-254 | 3. nDCG@K | B7.3 | nDCG@K |
| 255-293 | Which Metrics You Would Actually Report | B7.6 | Which Metrics You Would Actually Report |
| 294-316 | Two Ways to Use a Model's Scores | B7.4 | Two Ways to Use a Model's Scores |
| 317-334 | Why Sweep the Threshold at All | B7.4 | Why Sweep the Threshold at All |
| 335-387 | Classification Metrics: ROC-AUC vs PR-AUC | B7.4 | Classification Metrics: ROC-AUC vs PR-AUC |
| 388-411 | ROC-AUC Is Invariant to Class Balance. PR-AUC Is Not | B7.4 | ROC-AUC Is Invariant to Class Balance. PR-AUC Is Not |
| 412-454 | Why ROC-AUC Is Still Needed | B7.4 | Why ROC-AUC Is Still Needed |
| 455-495 | Ranking Metrics: PR-AUC vs nDCG@K | B7.4 | Ranking Metrics: PR-AUC vs nDCG@K |
| 496-511 | What These Metrics Do Not Measure: Calibration | B7.5 | What These Metrics Do Not Measure: Calibration |
| 512-564 | The single number that measures it: log loss | B7.5 | The single number that measures it: log loss |
| 565-588 | Connection to `pos_weight` (Part 4.7) | B7.5 | Connection to `pos_weight` (Part 4.7) |
| 589-624 | Random Baselines and Ceilings for Each Metric | B7.6 | Random Baselines and Ceilings for Each Metric |
| 625-648 | Why Offline Numbers Do Not Transfer: The Missing-Label Problem | B7.2 | Why Offline Numbers Do Not Transfer: The Missing-Label Problem |
| 649-693 | Remedies, cheapest first | B7.2 | Remedies, cheapest first |
| 694-715 | Compare Against a Popularity Baseline | B7.7 | Compare Against a Popularity Baseline |
| 716-725 | Offline-Online Correlation | B7.11 | Offline-Online Correlation |
| 726-764 | Two More Reasons Offline Gains Vanish Online | B7.11 | Two More Reasons Offline Gains Vanish Online |
| 765-769 | Temporal Evaluation | B2.6 | Temporal Evaluation |
| 770-789 | Splitting the rows is not enough - features leak too | B2.6 | Splitting the rows is not enough - features leak too |
| 790-800 | Leave a gap where labels are delayed | B2.6 | Leave a gap where labels are delayed |
| 801-838 | Is an Offline Difference Real? | B7.7 | Is an Offline Difference Real? |
| 839-863 | Debugging: The Metric Moved and Nobody Changed the Model | B7.7 | Debugging: The Metric Moved and Nobody Changed the Model |
| 864-896 | TNR, FNR and F1, and How Alpha, Beta and Power Map onto Them | B7.4 | TNR, FNR and F1, and How Alpha, Beta and Power Map onto Them |
| 897-924 | MAP@K: Mean Average Precision at K | B7.3 | MAP@K: Mean Average Precision at K |

### Old 6.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-28 | Why Online Testing is Required | B7.8 | Why Online Testing is Required |
| 29-36 | Offline metrics don't capture | B7.1 | Offline metrics don't capture |
| 37-53 | Experiment Design | B7.8 | Experiment Design |
| 54-72 | Sample size, and why it is not what sets the duration | A2.2 | Sample size, and why it is not what sets the duration |
| 73-110 | So the reason to run for two weeks is not statistical power | B7.8 | So the reason to run for two weeks is not statistical power |
| 111-126 | Metrics Strategy | B7.8 | Metrics Strategy |
| 127-169 | Experiment Phases | B7.8 | Experiment Phases |
| 170-201 | Validity: Four Checks Before Any Result Is Readable | B7.9 | Validity: Four Checks Before Any Result Is Readable |
| 202-225 | 1. Randomization unit, and matching the analysis unit to it | B7.9 | Randomization unit, and matching the analysis unit to it |
| 226-241 | 2. Sample ratio mismatch (SRM) | B7.9 | Sample ratio mismatch (SRM) |
| 242-261 | 3. Interference between arms | B7.9 | Interference between arms |
| 262-268 | 4. A/A test | B7.9 | A/A test |
| 269-288 | Reducing Variance Instead of Waiting | A2.3 | Reducing Variance Instead of Waiting |
| 289-308 | Statistical Concepts | A2.1 | Statistical Concepts |
| 309-331 | Decision Framework | B7.10 | Decision Framework |
| 332-348 | Common Pitfalls | A2.4 | Common Pitfalls |
| 349-354 | Pitfall 2: Ignoring Segments | B7.10 | Pitfall 2: Ignoring Segments |
| 355-371 | Pitfall 3: Multiple Comparisons | A2.4 | Pitfall 3: Multiple Comparisons |
| 372-379 | Post-Experiment Analysis | B7.10 | Post-Experiment Analysis |
| 380-411 | Shadow (Dark) Mode Before the Canary | B8.4 | Shadow (Dark) Mode Before the Canary |
| 412-440 | Choosing the Test Statistic | A2.1 | Choosing the Test Statistic |
| 441-460 | Measuring Long-Term Effects | B7.10 | Measuring Long-Term Effects |

### Old 6.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-29 | The Four Ways to Make Anything Faster | B8.2 | The Four Ways to Make Anything Faster |
| 30-54 | Optimizing the Tail, Not the Average | B8.1 | Optimizing the Tail, Not the Average |
| 55-72 | At the Tail, Degrade Rather Than Optimize | B8.2 | At the Tail, Degrade Rather Than Optimize |
| 73-91 | Latency Budget & Breakdown | B8.1 | Latency Budget & Breakdown |
| 92-116 | Measuring Latency | B8.1 | Measuring Latency |
| 117-206 | Latency Optimization | B8.2 | Latency Optimization |
| 207-228 | For Ranking (100ms baseline) | B8.2 | For Ranking (100ms baseline) |
| 229-247 | Fleet size against peak need | B1.3 | Fleet size against peak need |
| 248-259 | Trade-off: Speed vs Accuracy | B8.2 | Trade-off: Speed vs Accuracy |
| 260-274 | Monitoring Latency | B8.7 | Monitoring Latency |
| 275-281 | When latency spikes | B8.7 | When latency spikes |
| 282-299 | Latency for Different User Segments | B8.1 | Latency for Different User Segments |
| 300-333 | Training Model vs Inference Model | B8.2 | Training Model vs Inference Model |

### Old 6.4

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-60 | Why Multiple Sources Matter | B4.7 | Why Multiple Sources Matter |
| 61-137 | Five Retrieval Sources | B4.7 | Five Retrieval Sources |
| 138-176 | Two Designs, and "Weight" Means Something Different in Each | B4.7 | Two Designs, and "Weight" Means Something Different in Each |
| 177-197 | Deduplication silently changes the allocation, and not evenly | B4.7 | Deduplication silently changes the allocation, and not evenly |
| 198-228 | Blending at Runtime | B4.7 | Blending at Runtime |
| 229-247 | Coverage by User Segment | B7.3 | Coverage by User Segment |
| 248-259 | Production Tuning | B7.3 | Production Tuning |
| 260-270 | Vary the weights by what evidence exists, not by a fixed vector | B4.7 | Vary the weights by what evidence exists, not by a fixed vector |
| 271-306 | Candidate Preparation: Vector Index, Sharded KV Store and Feature Hydration | B8.1 | Candidate Preparation: Vector Index, Sharded KV Store and Feature Hydration |

### Old 6.5

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-26 | Why Caching Matters | B8.3 | Why Caching Matters |
| 27-41 | The Question That Sorts Everything | B8.3 | The Question That Sorts Everything |
| 42-56 | A Cached Object Is Only As Cacheable As Its Most Volatile Field | B8.3 | A Cached Object Is Only As Cacheable As Its Most Volatile Field |
| 57-86 | The Cost of a Miss Is Not the Cost of a Request | B8.3 | The Cost of a Miss Is Not the Cost of a Request |
| 87-105 | Caching the Output Is a Correctness Failure That Looks Like a Quality Failure | B8.3 | Caching the Output Is a Correctness Failure That Looks Like a Quality Failure |
| 106-163 | What to Cache? | B8.3 | What to Cache? |
| 164-188 | Cache Invalidation Strategy | B8.3 | Cache Invalidation Strategy |
| 189-208 | Refresh Cadence by Input | B8.3 | Refresh Cadence by Input |
| 209-246 | Tiered Caching | B8.3 | Tiered Caching |
| 247-260 | Cold Start: New User | B8.3 | Cold Start: New User |
| 261-277 | Monitoring Cache Health | B8.3 | Monitoring Cache Health |
| 278-308 | What Happens When a User Hides a Video | B8.3 | What Happens When a User Hides a Video |

### Old 6.6

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-20 | Serving Architecture | B8.1 | Serving Architecture |
| 21-41 | Model Deployment | B8.4 | Model Deployment |
| 42-61 | Retraining Schedule | B8.5 | Retraining Schedule |
| 62-81 | Monitoring & Alerting | B8.7 | Monitoring & Alerting |
| 82-99 | Alert severity | B8.7 | Alert severity |
| 100-142 | Disaster Recovery | B8.8 | Disaster Recovery |
| 143-151 | Deployment Workflow (Release Checklist) | B8.4 | Deployment Workflow (Release Checklist) |
| 152-161 | Release Day | B8.4 | Release Day |
| 162-167 | Post-Release (24h monitoring) | B8.4 | Post-Release (24h monitoring) |
| 168-216 | Cost Optimization | B8.9 | Cost Optimization |
| 217-263 | Partial Retraining and Online Learning | B8.5 | Partial Retraining and Online Learning |
| 264-310 | Training at Scale: Data and Model Parallelism | B8.6 | Training at Scale: Data and Model Parallelism |
| 311-340 | Model Health: Calibration, Feature Coverage and Negative Feedback | B8.7 | Model Health: Calibration, Feature Coverage and Negative Feedback |
| 341-380 | Train -> Publish -> Serve: the Model Registry | B8.4 | Train -> Publish -> Serve: the Model Registry |
| 381-424 | Training Hardware: CPU vs GPU, Synchronous vs Asynchronous, Parameter Servers | B8.6 | Training Hardware: CPU vs GPU, Synchronous vs Asynchronous, Parameter Servers |
| 425-454 | Online vs Offline Retraining Compared | B8.5 | Online vs Offline Retraining Compared |
| 455-500 | Back-of-Envelope Sizing | B1.3 | Back-of-Envelope Sizing |

### Old 7.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-21 | What Is True Across All of Them | B1.3 | What Is True Across All of Them |
| 22-42 | Every design choice made the same trade | B9.2 | Every design choice made the same trade |
| 43-63 | Retrieval Stage: Why TTNN Over Matrix Factorization? | B4.3 | Retrieval Stage: Why TTNN Over Matrix Factorization? |
| 64-79 | Matrix Factorization (SVD/ALS) | B4.2 | Matrix Factorization (SVD/ALS) |
| 80-111 | Ranking Stage: Why DCNv2 Over Wide & Deep? | B5.3 | Ranking Stage: Why DCNv2 Over Wide & Deep? |
| 112-124 | Learning-to-Rank | B5.2 | Learning-to-Rank |
| 125-140 | Multi-Task Learning: Why Equal Weights Fail | B2.1 | Multi-Task Learning: Why Equal Weights Fail |
| 141-174 | Equal weight strategy | B5.4 | Equal weight strategy |
| 175-194 | The ranking model has two sets of task weights | B5.5 | The ranking model has two sets of task weights |
| 195-202 | Decision: fixed inverse-frequency loss weights | B5.4 | Decision: fixed inverse-frequency loss weights |
| 203-233 | Re-Ranking: MMR vs Learning-Based | B6.3 | Re-Ranking: MMR vs Learning-Based |
| 234-253 | Feature Engineering: Log Scaling vs Min-Max | B3.3 | Feature Engineering: Log Scaling vs Min-Max |
| 254-271 | Min-max scaling (for bounded features) | B3.3 | Min-max scaling (for bounded features) |
| 272-274 | Decision: Log for unknowns, Min-Max for known bounds | B3.3 | Decision: Log for unknowns, Min-Max for known bounds |

### Old 7.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-16 | Lesson 1: Offline Metrics Don't Guarantee Online Success | B9.3 | Lesson 1: Offline Metrics Don't Guarantee Online Success |
| 17-36 | Lesson 2: Class Imbalance Matters More Than Model Complexity | B9.3 | Lesson 2: Class Imbalance Matters More Than Model Complexity |
| 37-49 | Lesson 3: Cold-Start Requires Hybrid Strategies | B9.3 | Lesson 3: Cold-Start Requires Hybrid Strategies |
| 50-65 | Lesson 4: Diversity is a Business Decision, Not a Model Decision | B9.3 | Lesson 4: Diversity is a Business Decision, Not a Model Decision |
| 66-99 | System Integration: How Stages Work Together | B9.1 | System Integration: How Stages Work Together |
| 100-101 | Feature hydration | B8.1 | Feature hydration |
| 102-117 | Key Dependency: Retrieval Quality Sets Ceiling | B9.1 | Key Dependency: Retrieval Quality Sets Ceiling |
| 118-140 | Cross-Stage Consistency Matters | B9.1 | Cross-Stage Consistency Matters |
| 141-162 | Monitoring the Full Pipeline | B8.7 | Monitoring the Full Pipeline |
| 163-182 | The Lesson That Runs Through All of Section 6 | B8.7 | The Lesson That Runs Through All of B7 and B8 |
| 183-208 | The Stages Are Coupled Through Data, Not Only Through Requests | B9.1 | The Stages Are Coupled Through Data, Not Only Through Requests |
| 209-229 | Drift: Kinds and Detection | B2.5 | Drift: Kinds and Detection |
| 230-260 | Handling Temporal Drift | B2.5 | Handling Temporal Drift |
| 261-301 | Continuous Improvement Cycle | B9.3 | Continuous Improvement Cycle |
| 302-331 | Scaling Insights | B9.2 | Scaling Insights |

### Old 8.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-4 | (preamble) | B3.4 | (module introduction) |
| 5-25 | Overview | B3.4 | Overview |
| 26-67 | Why Transformer for Sequences? | B3.4 | Why Transformer for Sequences? |
| 68-88 | Short-Term and Long-Term Sequence Models in Industry | B3.4 | Short-Term and Long-Term Sequence Models in Industry |
| 89-113 | Target Attention (DIN): History Weighted by the Candidate | B3.4 | Target Attention (DIN): History Weighted by the Candidate |
| 114-174 | Architecture: Locked Design | B3.4 | Architecture: Locked Design |
| 175-233 | Training Strategy: Pretrain + Freeze | B3.4 | Training Strategy: Pretrain + Freeze |
| 234-250 | Constraint: the frozen encoder and the retrained item tower | B3.4 | Constraint: the frozen encoder and the retrained item tower |
| 251-296 | Technical Details (Deferred Implementation) | B3.4 | Technical Details (Deferred Implementation) |
| 297-321 | Pretraining Loss | B3.4 | Pretraining Loss |
| 322-361 | Integration with Ranking Model | B3.4 | Integration with Ranking Model |
| 362-375 | Current Status & Next Steps | B3.4 | Current Status & Next Steps |

### Old 8.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-4 | (preamble) | B3.5 | (module introduction) |
| 5-12 | Why This Matters Here | B3.5 | Why This Matters Here |
| 13-53 | The Four Encoders | B3.5 | The Four Encoders |
| 54-69 | Comparison | B3.5 | Comparison |
| 70-105 | The Core Argument: Why CLIP for Cold-Start | B3.5 | The Core Argument: Why CLIP for Cold-Start |
| 106-148 | When to Use Each | B3.5 | When to Use Each |
| 149-163 | Encoder sizes | B3.5 | Encoder sizes |
| 164-196 | Integration at Scale | B3.5 | Integration at Scale |
| 197-212 | Costs to plan for | B3.5 | Costs to plan for |
| 213-240 | Video Content: Frames Over Time | B3.5 | Video Content: Frames Over Time |
| 241-265 | Decision Record | B3.5 | Decision Record |
| 266-285 | What to Measure | B3.5 | What to Measure |

### Old 8.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-8 | (preamble) | B5.7 | (module introduction) |
| 9-34 | Scaling Laws | B5.7 | Scaling Laws |
| 35-54 | Sparse Scaling vs Dense Scaling | B5.7 | Sparse Scaling vs Dense Scaling |
| 55-83 | Why Existing Interaction Architectures Stop Scaling | B5.7 | Why Existing Interaction Architectures Stop Scaling |
| 84-139 | Architecture | B5.7 | Architecture |
| 140-187 | Optimized FM and the attentive projection | B5.7 | Optimized FM and the attentive projection |
| 188-207 | Why the Order Doubles: Binary Exponentiation | B5.7 | Why the Order Doubles: Binary Exponentiation |
| 208-229 | Why It Works: The Paper's Three Arguments (Sec. 3.9) | B5.7 | Why It Works: The Paper's Three Arguments (Sec. 3.9) |
| 230-248 | Scaling Up and Down | B5.7 | Scaling Up and Down |

