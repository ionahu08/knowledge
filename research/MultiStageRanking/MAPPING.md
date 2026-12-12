# MAPPING: old core -> new core

Core moved on 2026-12-11 (REORG-PLAN.md, Phase 3) from `core/section-N-*/N.M-*.md` to one file per module of the new structure, `core/<Section>-*/<An.m>-*.md`.
qa/, review/, weakness/ and trajectory.md keep the old numbers. Use this file to find where an old section now lives.
Old files are archived in `archive/core-2026-12-11/`. Cross-references inside core were rewritten to the new numbers.

## Old module -> new modules

| Old | File | Now in |
|---|---|---|
| 1.1 | `section-1-foundation/1.1-problem-definition-business-objectives.md` | A1.3, A1.2, A4.7, A4.2, A7.1, A2.4, A7.11, A2.6, A1.1, A1.4 |
| 1.2 | `section-1-foundation/1.2-neural-network-fundamentals.md` | B1.2, B1.3, A5.3, A4.6, B1.4, B1.5, B1.6, B1.1, B1.7 |
| 1.3 | `section-1-foundation/1.3-contrastive-learning-retrieval.md` | A4.4, A4.5, A4.8 |
| 1.4 | `section-1-foundation/1.4-multitask-learning-signal-combination.md` | A5.2, A5.4, A5.5 |
| 2.1 | `section-2-data-pipeline/2.1-data-pipeline-at-scale.md` | A2.1, A2.3 |
| 2.2 | `section-2-data-pipeline/2.2-feature-taxonomy.md` | A3.1, A3.2 |
| 2.3 | `section-2-data-pipeline/2.3-feature-engineering-techniques.md` | A3.2, A3.3, A3.5 |
| 2.4 | `section-2-data-pipeline/2.4-labeling-strategy.md` | A2.2, A5.2, A8.5 |
| 2.5 | `section-2-data-pipeline/2.5-data-quality-issues.md` | A2.1, A2.4, A2.5 |
| 2.6 | `section-2-data-pipeline/2.6-data-split-leakage-prevention.md` | A2.6 |
| 3.1 | `section-3-retrieval-stage/3.1-scale-problem-solution.md` | A4.1, A4.9 |
| 3.2 | `section-3-retrieval-stage/3.2-two-tower-neural-network.md` | A4.3, A4.4, A4.8, A8.5 |
| 3.3 | `section-3-retrieval-stage/3.3-vector-search-faiss.md` | A4.6, A4.10, A8.5 |
| 3.4 | `section-3-retrieval-stage/3.4-collaborative-filtering.md` | A4.2, A4.3 |
| 3.5 | `section-3-retrieval-stage/3.5-multiple-retrieval-sources.md` | A4.7 |
| 3.6 | `section-3-retrieval-stage/3.6-cold-start-handling.md` | A4.8 |
| 3.7 | `section-3-retrieval-stage/3.7-hard-negatives-retrieval.md` | A4.5, A4.10 |
| 3.8 | `section-3-retrieval-stage/3.8-retrieval-architectures-beyond-two-tower.md` | A4.9 |
| 4.1 | `section-4-ranking-stage/4.1-ranking-problem-formulation.md` | A5.1, A5.2 |
| 4.2 | `section-4-ranking-stage/4.2-ranking-objectives-multitask-learning.md` | A5.2, A5.4 |
| 4.3 | `section-4-ranking-stage/4.3-multitask-weight-tuning-ab-testing.md` | A5.5 |
| 4.4 | `section-4-ranking-stage/4.4-alternative-ranking-strategies.md` | A5.2, A5.3 |
| 4.5 | `section-4-ranking-stage/4.5-ranking-architecture-dcnv2.md` | A5.1, A5.3, A5.4, A5.5 |
| 4.6 | `section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md` | A5.3, B1.3, A5.4, B1.4, A5.6, A8.2, B1.2 |
| 4.7 | `section-4-ranking-stage/4.7-full-training-loop-end-to-end.md` | A5.4, B1.1, A2.3, B1.3, B1.5, B1.6, A5.5, A8.1, A8.4 |
| 4.8 | `section-4-ranking-stage/4.8-ab-testing-production-experimentation.md` | A7.1, A7.8, B2.2, B2.1, B2.4, A7.10, A8.4 |
| 5.1 | `section-5-reranking-stage/5.1-reranking-purpose-framing.md` | A6.1, A6.2, A6.8 |
| 5.2 | `section-5-reranking-stage/5.2-reranking-mmr-algorithm.md` | A6.3, A6.7, A6.8, A6.4, A6.6 |
| 5.3 | `section-5-reranking-stage/5.3-reranking-results.md` | A6.4, A6.5, A6.7, A6.6, A6.8 |
| 6.1 | `section-6-evaluation-production/6.1-evaluation-offline.md` | A7.1, A7.2, A7.3, A7.6, A7.4, A7.5, A7.7, A7.11, A2.6 |
| 6.2 | `section-6-evaluation-production/6.2-evaluation-online.md` | A7.8, A7.1, B2.2, A7.9, B2.3, B2.1, A7.10, B2.4, A8.4 |
| 6.3 | `section-6-evaluation-production/6.3-production-latency.md` | A8.2, A8.1, A1.3, A8.7 |
| 6.4 | `section-6-evaluation-production/6.4-production-retrieval-sources.md` | A4.7, A7.3, A8.1 |
| 6.5 | `section-6-evaluation-production/6.5-production-caching-strategy.md` | A8.3 |
| 6.6 | `section-6-evaluation-production/6.6-production-serving-infrastructure.md` | A8.1, A8.4, A8.5, A8.7, A8.8, A8.9, A8.6, A1.3 |
| 7.1 | `section-7-reflection-integration/7.1-reflection-design-choices.md` | A1.3, A9.2, A4.3, A4.2, A5.3, A5.2, A2.1, A5.4, A5.5, A6.3, A3.3 |
| 7.2 | `section-7-reflection-integration/7.2-reflection-lessons-integration.md` | A9.3, A9.1, A8.1, A8.7, A2.5, A9.2 |
| 8.1 | `section-8-special-topics/8.1-sequence-features-encoding.md` | A3.4 |
| 8.2 | `section-8-special-topics/8.2-text-image-encoders.md` | A3.5 |
| 8.3 | `section-8-special-topics/8.3-wukong-scaling-law.md` | A5.7 |

## Every old section

One line per block that moved. A block cut out of a longer section is listed with its new heading.

### Old 1.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-17 | 1.1 The Scale Problem | A1.3 | The Scale Problem |
| 18-68 | 1.2 Business Objectives & Metrics | A1.2 | Business Objectives & Metrics |
| 69-108 | 1.2.1 Multiple Retrieval Sources & Ensemble Blending | A4.7 | Multiple Retrieval Sources & Ensemble Blending |
| 109-136 | 1.2.2 Terminology: Collaborative Filtering vs Two-Tower Architecture | A4.2 | Terminology: Collaborative Filtering vs Two-Tower Architecture |
| 137-193 | 1.2.3 CTR vs CVR, and Optimizing for Value | A1.2 | CTR vs CVR, and Optimizing for Value |
| 194-204 | 1.3 Why Three Stages | A1.3 | Why Three Stages |
| 205-206 | Why ranking passes 50 and not 10 | A1.3 | Why ranking passes 50 and not 10 |
| 207-220 | The 160ms is model time only | A1.3 | The 160ms is model time only |
| 221-243 | 1.4 Offline Problem != Online Problem | A7.1 | Offline Problem != Online Problem |
| 244-267 | The Feedback Loop Trap (why high AUC can still hurt the platform) | A2.4 | The Feedback Loop Trap (why high AUC can still hurt the platform) |
| 268-335 | Why Watch-Time Models Fail Online Specifically | A7.11 | Why Watch-Time Models Fail Online Specifically |
| 336-353 | Training-serving skew, example | A2.6 | Training-serving skew, example |
| 354-381 | 1.5 Clarifying Questions Before Any Design | A1.1 | Clarifying Questions Before Any Design |
| 382-408 | 1.6 A Working Baseline First | A1.4 | A Working Baseline First |
| 409-447 | 1.7 User Segments, Markets and Surfaces | A1.1 | User Segments, Markets and Surfaces |
| 448-468 | 1.8 Items with a Limited Lifetime: A Candidate Set That Changes | A1.1 | Items with a Limited Lifetime: A Candidate Set That Changes |
| 469-504 | 1.9 Exposure Concentration and Creator-Side Goals | A1.2 | Exposure Concentration and Creator-Side Goals |
| 505-538 | 1.10 Online and Offline Components | A1.3 | Online and Offline Components |
| 539-575 | 1.11 Eligibility Filtering at the Top of the Funnel | A1.3 | Eligibility Filtering at the Top of the Funnel |
| 576-595 | 1.12 Preventing Training-Serving Skew | A2.6 | Preventing Training-Serving Skew |

### Old 1.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-52 | 2.1 Activation Functions (Inject Non-Linearity) | B1.2 | Activation Functions (Inject Non-Linearity) |
| 53-103 | 2.2 Normalization (Stabilize Training) | B1.3 | Normalization (Stabilize Training) |
| 104-125 | The Normalization Layers | B1.3 | The Normalization Layers |
| 126-127 | Which one for the ranking model here? BatchNorm | A5.3 | Which one for the ranking model here? BatchNorm |
| 128-138 | L2 Normalization (for embeddings) | A4.6 | L2 Normalization (for embeddings) |
| 139-164 | RMSNorm | B1.3 | RMSNorm |
| 165-170 | 2.3 Regularization (Prevent Overfitting) | B1.4 | Regularization (Prevent Overfitting) |
| 171-196 | Dropout | B1.4 | Dropout |
| 197-205 | L1/L2 Regularization | B1.4 | L1/L2 Regularization |
| 206-226 | Detecting Overfitting (the signature to look for) | B1.4 | Detecting Overfitting (the signature to look for) |
| 227-249 | Early Stopping | B1.4 | Early Stopping |
| 250-278 | Bias and Variance: Underfitting and Overfitting by Name | B1.4 | Bias and Variance: Underfitting and Overfitting by Name |
| 279-299 | 2.4 Optimization Algorithms (Update Weights) | B1.5 | Optimization Algorithms (Update Weights) |
| 300-336 | Adam (Adaptive Moment Estimation) | B1.5 | Adam (Adaptive Moment Estimation) |
| 337-367 | 2.5 Learning Rate Scheduling (Adapt During Training) | B1.6 | Learning Rate Scheduling (Adapt During Training) |
| 368-405 | Changing the Batch Size: Adjust the Learning Rate | B1.6 | Changing the Batch Size: Adjust the Learning Rate |
| 406-418 | 2.6 Layering the Concepts | B1.1 | Layering the Concepts |
| 419-420 | What backpropagation computes, per weight | B1.3 | What backpropagation computes, per weight |
| 421-434 | What the gradient is for | B1.1 | What the gradient is for |
| 435-477 | With binary cross-entropy | B1.1 | With binary cross-entropy |
| 478-514 | 2.7 tanh, and the Activation Functions Side by Side | B1.2 | tanh, and the Activation Functions Side by Side |
| 515-553 | 2.8 Regression Losses: MSE, MAE and Huber | B1.1 | Regression Losses: MSE, MAE and Huber |
| 554-600 | 2.9 Hyperparameter Tuning | B1.6 | Hyperparameter Tuning |
| 601-640 | 2.10 Counting Parameters, and Model Size vs Data Size | B1.4 | Counting Parameters, and Model Size vs Data Size |
| 641-689 | 2.11 Adagrad, RMSProp, and Choosing an Optimizer | B1.5 | Adagrad, RMSProp, and Choosing an Optimizer |
| 690-726 | 2.12 Attention and the Transformer Block | B1.7 | Attention and the Transformer Block |

### Old 1.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-47 | 3.1 Cross-Entropy vs Contrastive Loss | A4.4 | Cross-Entropy vs Contrastive Loss |
| 48-72 | 3.2 InfoNCE Loss Deep Dive | A4.4 | InfoNCE Loss Deep Dive |
| 73-115 | Adding Mined Hard Negatives: the Mechanics | A4.5 | Adding Mined Hard Negatives: the Mechanics |
| 116-182 | 3.3 In-Batch Negatives (Efficiency Trick) | A4.4 | In-Batch Negatives (Efficiency Trick) |
| 183-208 | Popularity Bias from In-Batch Negatives: logQ Correction | A4.4 | Popularity Bias from In-Batch Negatives: logQ Correction |
| 209-280 | 3.4 Temperature Parameter (Controls Softmax Sharpness) | A4.4 | Temperature Parameter (Controls Softmax Sharpness) |
| 281-307 | 3.5 Temperature vs Learning Rate (Diagnostic Framework) | A4.4 | Temperature vs Learning Rate (Diagnostic Framework) |
| 308-334 | 3.6 Cold-Start Items and Embedding Quality | A4.8 | Cold-Start Items and Embedding Quality |
| 335-361 | 3.7 InfoNCE, Sampled Softmax, BCE and Triplet Loss Compared | A4.4 | InfoNCE, Sampled Softmax, BCE and Triplet Loss Compared |

### Old 1.4

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-30 | 4.1 The Signal Combination Problem | A5.2 | The Signal Combination Problem |
| 31-73 | 4.2 Task Relationships: Positive vs Negative Transfer | A5.2 | Task Relationships: Positive vs Negative Transfer |
| 74-106 | 4.3 Detecting Negative Transfer (Warning Signs) | A5.2 | Detecting Negative Transfer (Warning Signs) |
| 107-174 | 4.4 Task Weighting Strategies | A5.4 | Task Weighting Strategies |
| 175-232 | Over-Weighting: the oscillation failure mode | A5.4 | Over-Weighting: the oscillation failure mode |
| 233-258 | 4.5 Resolving Conflicts & Tuning Weights | A5.4 | Resolving Conflicts & Tuning Weights |
| 259-278 | Trade-off: MTL vs Composite Label | A5.2 | Trade-off: MTL vs Composite Label |
| 279-317 | 4.6 Temperature Does NOT Balance Tasks (a distinction worth keeping straight) | A5.4 | Temperature Does NOT Balance Tasks (a distinction worth keeping straight) |
| 318-331 | 4.7 Multi-Task Weighting at Scale (Many Heads) | A5.4 | Multi-Task Weighting at Scale (Many Heads) |
| 332-333 | Loss weights are not A/B tested | A5.5 | Loss weights are not A/B tested |
| 334-451 | Loss normalization by running mean | A5.4 | Loss normalization by running mean |
| 452-462 | Detecting negative transfer without reading curves | A5.2 | Detecting negative transfer without reading curves |
| 463-495 | 4.8 MMoE and PLE: How They Work | A5.2 | MMoE and PLE: How They Work |

### Old 2.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-24 | 1.1 Raw Data Sources | A2.1 | Raw Data Sources |
| 25-50 | Key challenge: Scale (stratified sampling, two click rates) | A2.1 | Key challenge: Scale (stratified sampling, two click rates) |
| 51-90 | 1.2 Ranking Training Data: Impressions, Negatives and Downsampling | A2.3 | Ranking Training Data: Impressions, Negatives and Downsampling |
| 91-118 | 1.3 Data Collection: What to Log and How Labels Are Joined | A2.1 | Data Collection: What to Log and How Labels Are Joined |
| 119-135 | The collection window | A2.1 | The collection window |
| 136-155 | Feature logging at serving ("log and wait") | A2.1 | Feature logging at serving ("log and wait") |
| 156-194 | 1.4 Class Weighting vs Downsampling: Which and When | A2.3 | Class Weighting vs Downsampling: Which and When |
| 195-230 | 1.5 Focal Loss and Upsampling Positives | A2.3 | Focal Loss and Upsampling Positives |
| 231-257 | 1.6 Streaming Data Pipeline | A2.1 | Streaming Data Pipeline |

### Old 2.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-25 | 2.1 Three Feature Categories | A3.1 | Three Feature Categories |
| 26-43 | 2.2 Feature Importance Hierarchy | A3.1 | Feature Importance Hierarchy |
| 44-65 | 2.3 Sparse vs Dense Representation | A3.2 | Sparse vs Dense Representation |
| 66-102 | 2.4 Freshness Features | A3.1 | Freshness Features |
| 103-137 | 2.5 Real-Time Counters and Trend Features | A3.1 | Real-Time Counters and Trend Features |
| 138-163 | 2.6 Account, User x Item, Tag, Social and Model-Output Features | A3.1 | Account, User x Item, Tag, Social and Model-Output Features |
| 164-193 | 2.7 Three Layers of Personalization | A3.1 | Three Layers of Personalization |
| 194-215 | 2.8 Measuring Feature Importance | A3.1 | Measuring Feature Importance |

### Old 2.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-45 | 3.1 Embedding Dimensions for Categorical Features | A3.2 | Embedding Dimensions for Categorical Features |
| 46-81 | 3.2 Normalization Strategies for Continuous Features | A3.3 | Normalization Strategies for Continuous Features |
| 82-101 | 3.3 Text and Image Encodings | A3.5 | Text and Image Encodings |
| 102-109 | Key principle: comparable ranges, and log scaling alone is not normalization | A3.3 | Key principle: comparable ranges, and log scaling alone is not normalization |
| 110-133 | 3.4 Missing Feature Values | A3.3 | Missing Feature Values |
| 134-164 | 3.5 One-Hot Encoding vs Embeddings | A3.2 | One-Hot Encoding vs Embeddings |
| 165-192 | 3.6 Rare and Unseen Categorical Values | A3.2 | Rare and Unseen Categorical Values |

### Old 2.4

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-36 | 4.1 Why Different Labels Per Stage | A2.2 | Why Different Labels Per Stage |
| 37-48 | Why multi-task instead of composite? | A5.2 | Why multi-task instead of composite? |
| 49-84 | 4.2 Watch Time Metric & Normalization | A2.2 | Watch Time Metric & Normalization |
| 85-140 | 4.3 Multi-Task vs Composite Labels | A5.2 | Multi-Task vs Composite Labels |
| 141-177 | 4.4 Feedback Delay & Online Training | A8.5 | Feedback Delay & Online Training |
| 178-210 | Which Metric Is the Clickbait Canary? | A2.2 | Which Metric Is the Clickbait Canary? |
| 211-244 | 4.5 Defining Positives and Explicit Negatives | A2.2 | Defining Positives and Explicit Negatives |
| 245-283 | 4.6 Explicit vs Implicit Feedback, and Graded Labels | A2.2 | Explicit vs Implicit Feedback, and Graded Labels |
| 284-308 | 4.7 Human Labels and Label Quality | A2.2 | Human Labels and Label Quality |

### Old 2.5

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-17 | 5.1 Feedback Delay | A2.1 | Feedback Delay |
| 18-54 | 5.2 Position Bias | A2.4 | Position Bias |
| 55-68 | 5.3 Selection Bias | A2.4 | Selection Bias |
| 69-109 | 5.4 Concept Drift (Temporal Overfitting) | A2.5 | Concept Drift (Temporal Overfitting) |
| 110-137 | 5.5 Popularity Bias, Network Effect and Recency Bias | A2.4 | Popularity Bias, Network Effect and Recency Bias |
| 138-165 | 5.6 Drift Names and How They Map | A2.5 | Drift Names and How They Map |
| 166-189 | 5.7 Estimating Position Propensities | A2.4 | Estimating Position Propensities |
| 190-220 | 5.8 Exploration Traffic | A2.4 | Exploration Traffic |

### Old 2.6

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-18 | 6.1 Temporal Split (Correct) | A2.6 | Temporal Split (Correct) |
| 19-39 | 6.2 Random Split (Wrong for Recommendation) | A2.6 | Random Split (Wrong for Recommendation) |
| 40-51 | 6.3 Why This Matters for Recommendations | A2.6 | Why This Matters for Recommendations |
| 52-82 | 6.4 Rolling (Walk-Forward) Validation Instead of k-Fold | A2.6 | Rolling (Walk-Forward) Validation Instead of k-Fold |

### Old 3.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-15 | The Bottleneck: 3B Videos, 50ms Latency | A4.1 | The Bottleneck: 3B Videos, 50ms Latency |
| 16-35 | Latency Breakdown (Production Reality) | A4.1 | Latency Breakdown (Production Reality) |
| 36-41 | The Funnel Can Include a Pre-Ranking Stage | A4.9 | The Funnel Can Include a Pre-Ranking Stage |
| 42-71 | Choosing K: Why 100, Not 50 or 300 | A4.1 | Choosing K: Why 100, Not 50 or 300 |

### Old 3.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-21 | Architecture | A4.3 | Architecture |
| 22-35 | Training | A4.4 | Training |
| 36-59 | Why Temperature Matters Here But Not in Classification | A4.4 | Why Temperature Matters Here But Not in Classification |
| 60-88 | Representing Sequence Features in the User Tower | A4.3 | Representing Sequence Features in the User Tower |
| 89-112 | What Can Be Crossed Inside a Two-Tower Model | A4.3 | What Can Be Crossed Inside a Two-Tower Model |
| 113-136 | Why New Items Get Weak Embeddings (Out-of-Distribution) | A4.8 | Why New Items Get Weak Embeddings (Out-of-Distribution) |
| 137-143 | Training Cadence | A8.5 | Training Cadence |
| 144-171 | Splitting the Item Tower into Content and Social Sub-Towers | A4.3 | Splitting the Item Tower into Content and Social Sub-Towers |

### Old 3.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-63 | Choosing a Similarity Metric | A4.6 | Choosing a Similarity Metric |
| 64-69 | How It Works | A4.6 | How It Works |
| 70-134 | Algorithm Selection | A4.6 | Algorithm Selection |
| 135-149 | Index Sizing and Parameter Tuning | A4.6 | Index Sizing and Parameter Tuning |
| 150-175 | FAISS defaults are tuned for speed, not for your recall target | A4.6 | FAISS defaults are tuned for speed, not for your recall target |
| 176-199 | nlist = 1M is above the sqrt(N) range, and that has a cost | A4.6 | nlist = 1M is above the sqrt(N) range, and that has a cost |
| 200-203 | How to set them | A4.6 | How to set them |
| 204-234 | Troubleshooting (CTR drops after rebuild) | A4.10 | Troubleshooting (CTR drops after rebuild) |
| 235-285 | FAISS Rebuild Frequency & Model Retraining Coupling | A8.5 | FAISS Rebuild Frequency & Model Retraining Coupling |
| 286-299 | Recompute vs Retrain | A4.6 | Recompute vs Retrain |

### Old 3.4

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-34 | First: TTNN Is an Architecture, Not a Paradigm | A4.2 | First: TTNN Is an Architecture, Not a Paradigm |
| 35-93 | The Objection That Always Comes Up: "IDs Carry No Information" | A4.2 | The Objection That Always Comes Up: "IDs Carry No Information" |
| 94-129 | Type 1: User-Based CF - Does Not Scale (the stability problem) | A4.2 | Type 1: User-Based CF - Does Not Scale (the stability problem) |
| 130-184 | Type 2: Item-Based CF - Scales (stable patterns) | A4.2 | Type 2: Item-Based CF - Scales (stable patterns) |
| 185-217 | Type 3: Matrix Factorization - Superseded by TTNN | A4.2 | Type 3: Matrix Factorization - Superseded by TTNN |
| 218-240 | Type 4: TTNN (Neural CF) - Scales with FAISS | A4.3 | Type 4: TTNN (Neural CF) - Scales with FAISS |
| 241-276 | Key Insight: Stability Dynamics | A4.2 | Key Insight: Stability Dynamics |
| 277-306 | Item-CF Similarity: Normalizing the Co-Watch Count | A4.2 | Item-CF Similarity: Normalizing the Co-Watch Count |

### Old 3.5

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-43 | (preamble) | A4.7 | (module introduction) |
| 44-53 | More Retrieval Channels, and Why ANN Alone Is Not Enough | A4.7 | More Retrieval Channels, and Why ANN Alone Is Not Enough |
| 54-67 | Further channels | A4.7 | Further channels |
| 68-74 | Merging and preparing the candidates | A4.7 | Merging and preparing the candidates |

### Old 3.6

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-42 | Which Sources Are Even Available? | A4.8 | Which Sources Are Even Available? |
| 43-65 | New Videos (New Content) | A4.8 | New Videos (New Content) |
| 66-85 | New Users (New Accounts) | A4.8 | New Users (New Accounts) |
| 86-119 | New Creators (New Channels) | A4.8 | New Creators (New Channels) |
| 120-133 | Lookalike Users and Initializing a New Item's ID Row | A4.8 | Lookalike Users and Initializing a New Item's ID Row |
| 134-146 | New item: start the ID row from similar items | A4.8 | New item: start the ID row from similar items |

### Old 3.7

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-8 | (preamble) | A4.5 | (module introduction) |
| 9-28 | Why Not: Retrieval and Ranking Need Different Negatives | A4.5 | Why Not: Retrieval and Ranking Need Different Negatives |
| 29-40 | The Cost-Benefit of Going All-In | A4.5 | The Cost-Benefit of Going All-In |
| 41-58 | Diagnosing Low Recall Before Fixing It | A4.10 | Diagnosing Low Recall Before Fixing It |
| 59-66 | What to Do Instead When Recall Is Too Low | A4.10 | What to Do Instead When Recall Is Too Low |
| 67-76 | The defensible position, stated precisely | A4.5 | The defensible position, stated precisely |
| 77-109 | Mixed Negatives: In-Batch, Random and Hard in One Setup | A4.5 | Mixed Negatives: In-Batch, Random and Hard in One Setup |
| 110-133 | When the Model Needs Hard Negatives | A4.5 | When the Model Needs Hard Negatives |

### Old 3.8

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-12 | (preamble) | A4.9 | (module introduction) |
| 13-18 | Changes That Stay Inside the Index | A4.9 | Changes That Stay Inside the Index |
| 19-24 | Changes That Replace the Index | A4.9 | Changes That Replace the Index |
| 25-38 | Adding a Stage: Pre-Ranking | A4.9 | Adding a Stage: Pre-Ranking |
| 39-49 | Choosing Among Them | A4.9 | Choosing Among Them |

### Old 4.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-14 | The Job: Recall -> Precision | A5.1 | The Job: Recall -> Precision |
| 15-45 | Three Engagement Signals | A5.1 | Three Engagement Signals |
| 46-120 | Approaches to Combining Signals | A5.2 | Approaches to Combining Signals |

### Old 4.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-14 | Architecture | A5.2 | Architecture |
| 15-32 | Training | A5.2 | Training |
| 33-38 | The rare head gets the largest loss weight; no pos_weight; not the blend weights | A5.4 | The rare head gets the largest loss weight; no pos_weight; not the blend weights |
| 39-43 | Per-signal metrics | A5.2 | Per-signal metrics |
| 44-64 | Why Multi-Task? | A5.2 | Why Multi-Task? |

### Old 4.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-77 | A/B Test Structure | A5.5 | A/B Test Structure |
| 78-109 | Example Outcome Analysis | A5.5 | Example Outcome Analysis |
| 110-121 | Quarterly Iteration | A5.5 | Quarterly Iteration |

### Old 4.4

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-15 | Strategy 1: Multi-Task (Recommended) | A5.2 | Strategy 1: Multi-Task (Recommended) |
| 16-32 | Strategy 2: Composite Label | A5.2 | Strategy 2: Composite Label |
| 33-40 | Strategy 3: Learning-to-Rank | A5.2 | Strategy 3: Learning-to-Rank |
| 41-72 | Strategy 4: A Simpler Architecture (DeepFM instead of DCNv2) | A5.3 | Strategy 4: A Simpler Architecture (DeepFM instead of DCNv2) |
| 73-112 | Model Families for Ranking: LR, Trees, Ensembles, Neural Networks | A5.3 | Model Families for Ranking: LR, Trees, Ensembles, Neural Networks |
| 113-138 | DeepFM Internals: the FM Part and the Deep Part | A5.3 | DeepFM Internals: the FM Part and the Deep Part |
| 139-168 | Learning-to-Rank Losses: Pointwise, Pairwise, Listwise | A5.2 | Learning-to-Rank Losses: Pointwise, Pairwise, Listwise |

### Old 4.5

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-36 | Why Ranking Architecture Differs from Retrieval | A5.1 | Why Ranking Architecture Differs from Retrieval |
| 37-73 | DCNv2 Architecture Overview | A5.3 | DCNv2 Architecture Overview |
| 74-107 | Explicit Interactions (Cross Network) | A5.3 | Explicit Interactions (Cross Network) |
| 108-136 | Efficiency: low-rank factorization, why low rank works, layer count and rank | A5.3 | Efficiency: low-rank factorization, why low rank works, layer count and rank |
| 137-163 | Implicit Interactions (Deep Network) | A5.3 | Implicit Interactions (Deep Network) |
| 164-185 | Concatenation: Why Cross + Deep? | A5.3 | Concatenation: Why Cross + Deep? |
| 186-204 | Multi-Task Heads (Shared Representations) | A5.3 | Multi-Task Heads (Shared Representations) |
| 205-214 | Loss function of the three heads | A5.4 | Loss function of the three heads |
| 215-216 | Loss weights and blend weights are different numbers | A5.5 | Loss weights and blend weights are different numbers |
| 217-240 | Scoring at Serving Time | A5.5 | Scoring at Serving Time |
| 241-253 | Choosing the Blend Weights | A5.5 | Choosing the Blend Weights |
| 254-295 | Wide and Deep, and How DCNv2 Differs | A5.3 | Wide and Deep, and How DCNv2 Differs |
| 296-313 | DCNv2 vs Alternatives | A5.3 | DCNv2 vs Alternatives |
| 314-368 | How Layers Build Higher-Order Interactions | A5.3 | How Layers Build Higher-Order Interactions |
| 369-392 | Stacked vs Parallel: Two Ways to Join the Cross and Deep Networks | A5.3 | Stacked vs Parallel: Two Ways to Join the Cross and Deep Networks |

### Old 4.6

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-23 | Why Deep Network Complements Cross Network | A5.3 | Why Deep Network Complements Cross Network |
| 24-44 | Architecture Design: 300->1024->512->256->128 | A5.3 | Architecture Design: 300->1024->512->256->128 |
| 45-67 | Activation Functions: ReLU Choice | A5.3 | Activation Functions: ReLU Choice |
| 68-95 | How Implicit Interactions Emerge | A5.3 | How Implicit Interactions Emerge |
| 96-118 | Gradient Flow & Vanishing Gradient Problem | B1.3 | Gradient Flow & Vanishing Gradient Problem |
| 119-120 | Solution for DCNv2: why its gradients do not vanish | A5.4 | Solution for DCNv2: why its gradients do not vanish |
| 121-131 | Production Regularization & Hyperparameter Tuning | B1.4 | Production Regularization & Hyperparameter Tuning |
| 132-138 | Dropout | B1.4 | Dropout |
| 139-193 | Batch Normalization, and BatchNorm vs LayerNorm for ranking | A5.3 | Batch Normalization, and BatchNorm vs LayerNorm for ranking |
| 194-207 | Tuning strategy: overfitting and underfitting | A5.4 | Tuning strategy: overfitting and underfitting |
| 208-241 | Debugging Deep Network Issues | A5.6 | Debugging Deep Network Issues |
| 242-248 | High inference latency (>100ms) | A8.2 | High inference latency (>100ms) |
| 249-292 | Strategic Sparsity vs Dead Neurons | B1.2 | Strategic Sparsity vs Dead Neurons |
| 293-315 | Debugging a Ranker: the Measurement Ladder | A5.6 | Debugging a Ranker: the Measurement Ladder |

### Old 4.7

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-28 | Data Pipeline: Raw Features to Tensors | A5.4 | Data Pipeline: Raw Features to Tensors |
| 29-62 | Forward Pass: Data -> Predictions | A5.4 | Forward Pass: Data -> Predictions |
| 63-77 | Loss Computation: Predictions -> Loss Values | B1.1 | Loss Computation: Predictions -> Loss Values |
| 78-82 | If watch time were predicted in seconds instead | A5.4 | If watch time were predicted in seconds instead |
| 83-108 | Why the heads emit logits and never apply sigmoid/softmax themselves | B1.1 | Why the heads emit logits and never apply sigmoid/softmax themselves |
| 109-150 | Handling class imbalance inside a task: pos_weight | A2.3 | Handling class imbalance inside a task: pos_weight |
| 151-159 | Use inverse-frequency task weights or pos_weight, never both | A5.4 | Use inverse-frequency task weights or pos_weight, never both |
| 160-161 | What pos_weight costs: calibration | A2.3 | What pos_weight costs: calibration |
| 162-185 | Multi-task loss, and the raw-seconds batch example | A5.4 | Multi-task loss, and the raw-seconds batch example |
| 186-209 | Backward Pass: Loss -> Weight Updates | A5.4 | Backward Pass: Loss -> Weight Updates |
| 210-217 | Where gradients vanish or explode | B1.3 | Where gradients vanish or explode |
| 218-219 | For DCNv2 (4 layers deep) vanishing is rare | A5.4 | For DCNv2 (4 layers deep) vanishing is rare |
| 220-235 | Optimization: Gradient Descent Variants | B1.5 | Optimization: Gradient Descent Variants |
| 236-251 | Adam | B1.5 | Adam |
| 252-262 | AdamW | B1.5 | AdamW |
| 263-273 | AdamW vs SGD with momentum | A5.4 | AdamW vs SGD with momentum |
| 274-275 | Why plain Adam needs the W | B1.5 | Why plain Adam needs the W |
| 276-285 | This ranker's optimizer split | A5.4 | This ranker's optimizer split |
| 286-291 | Learning Rate Scheduling | B1.6 | Learning Rate Scheduling |
| 292-302 | Warm-up and cosine decay in steps over one pass | A5.4 | Warm-up and cosine decay in steps over one pass |
| 303-323 | Serving: Predictions to Rankings | A5.5 | Serving: Predictions to Rankings |
| 324-334 | Latency budget (100ms total) | A8.1 | Latency budget (100ms total) |
| 335-378 | Production Checklist | A8.4 | Production Checklist |
| 379-407 | Watch Time as a Regression Head | A5.4 | Watch Time as a Regression Head |
| 408-433 | Loss for a Completion-Rate Target in [0, 1] | A5.4 | Loss for a Completion-Rate Target in [0, 1] |

### Old 4.8

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-18 | Why A/B Testing (Offline != Online) | A7.1 | Why A/B Testing (Offline != Online) |
| 19-43 | Experiment Design | A7.8 | Experiment Design |
| 44-71 | Sample size and duration | B2.2 | Sample size and duration |
| 72-92 | Metrics Strategy | A7.8 | Metrics Strategy |
| 93-120 | Running the Experiment | A7.8 | Running the Experiment |
| 121-134 | Statistical Concepts | B2.1 | Statistical Concepts |
| 135-146 | Why 80% and not 90% or 95% power | B2.2 | Why 80% and not 90% or 95% power |
| 147-154 | The two risks being balanced: Type I and Type II | B2.1 | The two risks being balanced: Type I and Type II |
| 155-162 | What this costs you in detection range | B2.2 | What this costs you in detection range |
| 163-168 | This table describes a product where sample size binds | B2.2 | This table describes a product where sample size binds |
| 169-185 | Minimum Detectable Effect (MDE) | B2.2 | Minimum Detectable Effect (MDE) |
| 186-198 | Common Pitfalls & Solutions | B2.4 | Common Pitfalls & Solutions |
| 199-209 | Pitfall 2: Multiple comparisons | B2.4 | Pitfall 2: Multiple comparisons |
| 210-252 | Pitfalls 3-5: confounding, data quality, ignoring segments | A7.10 | Pitfalls 3-5: confounding, data quality, ignoring segments |
| 253-283 | Analyzing Results | A7.10 | Analyzing Results |
| 284-296 | Rollout Strategy | A8.4 | Rollout Strategy |
| 297-301 | Post-Launch Monitoring | A8.4 | Post-Launch Monitoring |

### Old 5.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-10 | Where This Stage Sits | A6.1 | Where This Stage Sits |
| 11-25 | Why Re-Ranking Exists | A6.1 | Why Re-Ranking Exists |
| 26-55 | Why More Capacity and Better Labels Do Not Fix This | A6.1 | Why More Capacity and Better Labels Do Not Fix This |
| 56-75 | Which Stage Does What | A6.2 | Which Stage Does What |
| 76-104 | The Re-Ranking Problem | A6.1 | The Re-Ranking Problem |
| 105-160 | Selection, Not Sorting | A6.2 | Selection, Not Sorting |
| 161-173 | How Big Should the Pool Be? | A6.2 | How Big Should the Pool Be? |
| 174-197 | So When Does the Ordering Matter? | A6.2 | So When Does the Ordering Matter? |
| 198-220 | Re-Ranking vs Ranking | A6.2 | Re-Ranking vs Ranking |
| 221-254 | The Same Pattern in Other Domains | A6.8 | The Same Pattern in Other Domains |

### Old 5.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-22 | The Diversity-Relevance Trade-Off | A6.3 | The Diversity-Relevance Trade-Off |
| 23-53 | MMR Algorithm | A6.3 | MMR Algorithm |
| 54-106 | Example Walkthrough | A6.3 | Example Walkthrough |
| 107-130 | Candidates Get Harder to Admit as the Slate Fills | A6.3 | Candidates Get Harder to Admit as the Slate Fills |
| 131-158 | Why Max and Not Mean | A6.3 | Why Max and Not Mean |
| 159-175 | Why MMR Works, and What It Costs | A6.3 | Why MMR Works, and What It Costs |
| 176-199 | When Diversity Does Not Move: Debugging | A6.7 | When Diversity Does Not Move: Debugging |
| 200-215 | The Degenerate Case: An Entire Pool of Near-Duplicates | A6.7 | The Degenerate Case: An Entire Pool of Near-Duplicates |
| 216-246 | The Same Algorithm in Other Domains | A6.8 | The Same Algorithm in Other Domains |
| 247-265 | MMR and Entropy Are Not Connected | A6.4 | MMR and Entropy Are Not Connected |
| 266-273 | The two ways they disagree | A6.4 | The two ways they disagree |
| 274-290 | The Diagnostic Signature You Will Actually See | A6.4 | The Diagnostic Signature You Will Actually See |
| 291-294 | Why this is an advantage, not a flaw | A6.4 | Why this is an advantage, not a flaw |
| 295-306 | When you do want counts inside the algorithm | A6.6 | When you do want counts inside the algorithm |
| 307-320 | Where they actually meet | A6.4 | Where they actually meet |

### Old 5.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-18 | Measuring Re-Ranking Impact | A6.4 | Measuring Re-Ranking Impact |
| 19-68 | Shannon Entropy: What It Measures | A6.4 | Shannon Entropy: What It Measures |
| 69-110 | Diversity Metrics | A6.4 | Diversity Metrics |
| 111-145 | Creator diversity | A6.4 | Creator diversity |
| 146-159 | Intra-list similarity | A6.4 | Intra-list similarity |
| 160-184 | Engagement Metrics | A6.5 | Engagement Metrics |
| 185-207 | Metric hierarchy: defending a CTR drop | A6.5 | Metric hierarchy: defending a CTR drop |
| 208-215 | Decision: SHIP | A6.5 | Decision: SHIP |
| 216-251 | Tuning alpha for Optimal Trade-Off | A6.5 | Tuning alpha for Optimal Trade-Off |
| 252-265 | Diversity Is an Instrument, Not a Goal | A6.5 | Diversity Is an Instrument, Not a Goal |
| 266-298 | When a Tuned Constant Stops Working | A6.7 | When a Tuned Constant Stops Working |
| 299-314 | Business Constraints: What MMR Can and Cannot Guarantee | A6.6 | Business Constraints: What MMR Can and Cannot Guarantee |
| 315-357 | Ad placement, moderation, new creators and ordering constraints | A6.6 | Ad placement, moderation, new creators and ordering constraints |
| 358-392 | The Metrics in Another Domain: E-Commerce Search | A6.8 | The Metrics in Another Domain: E-Commerce Search |

### Old 6.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-4 | (preamble) | A7.1 | (module introduction) |
| 5-43 | What Is Central and What Is Peripheral | A7.1 | What Is Central and What Is Peripheral |
| 44-73 | Terminology: Offline, Online, Production | A7.1 | Terminology: Offline, Online, Production |
| 74-84 | Why Offline Evaluation Exists, and Its Limit | A7.1 | Why Offline Evaluation Exists, and Its Limit |
| 85-105 | Building the Offline Eval Set | A7.2 | Building the Offline Eval Set |
| 106-158 | What Each Metric Reads | A7.3 | What Each Metric Reads |
| 159-182 | Core Metrics | A7.3 | Core Metrics |
| 183-203 | 2. Precision@K (ranking) | A7.3 | Precision@K (ranking) |
| 204-254 | 3. nDCG@K | A7.3 | nDCG@K |
| 255-293 | Which Metrics You Would Actually Report | A7.6 | Which Metrics You Would Actually Report |
| 294-316 | Two Ways to Use a Model's Scores | A7.4 | Two Ways to Use a Model's Scores |
| 317-334 | Why Sweep the Threshold at All | A7.4 | Why Sweep the Threshold at All |
| 335-387 | Classification Metrics: ROC-AUC vs PR-AUC | A7.4 | Classification Metrics: ROC-AUC vs PR-AUC |
| 388-411 | ROC-AUC Is Invariant to Class Balance. PR-AUC Is Not | A7.4 | ROC-AUC Is Invariant to Class Balance. PR-AUC Is Not |
| 412-454 | Why ROC-AUC Is Still Needed | A7.4 | Why ROC-AUC Is Still Needed |
| 455-495 | Ranking Metrics: PR-AUC vs nDCG@K | A7.4 | Ranking Metrics: PR-AUC vs nDCG@K |
| 496-511 | What These Metrics Do Not Measure: Calibration | A7.5 | What These Metrics Do Not Measure: Calibration |
| 512-564 | The single number that measures it: log loss | A7.5 | The single number that measures it: log loss |
| 565-588 | Connection to `pos_weight` (Part 4.7) | A7.5 | Connection to `pos_weight` (Part 4.7) |
| 589-624 | Random Baselines and Ceilings for Each Metric | A7.6 | Random Baselines and Ceilings for Each Metric |
| 625-648 | Why Offline Numbers Do Not Transfer: The Missing-Label Problem | A7.2 | Why Offline Numbers Do Not Transfer: The Missing-Label Problem |
| 649-693 | Remedies, cheapest first | A7.2 | Remedies, cheapest first |
| 694-715 | Compare Against a Popularity Baseline | A7.7 | Compare Against a Popularity Baseline |
| 716-725 | Offline-Online Correlation | A7.11 | Offline-Online Correlation |
| 726-764 | Two More Reasons Offline Gains Vanish Online | A7.11 | Two More Reasons Offline Gains Vanish Online |
| 765-769 | Temporal Evaluation | A2.6 | Temporal Evaluation |
| 770-789 | Splitting the rows is not enough - features leak too | A2.6 | Splitting the rows is not enough - features leak too |
| 790-800 | Leave a gap where labels are delayed | A2.6 | Leave a gap where labels are delayed |
| 801-838 | Is an Offline Difference Real? | A7.7 | Is an Offline Difference Real? |
| 839-863 | Debugging: The Metric Moved and Nobody Changed the Model | A7.7 | Debugging: The Metric Moved and Nobody Changed the Model |
| 864-896 | TNR, FNR and F1, and How Alpha, Beta and Power Map onto Them | A7.4 | TNR, FNR and F1, and How Alpha, Beta and Power Map onto Them |
| 897-924 | MAP@K: Mean Average Precision at K | A7.3 | MAP@K: Mean Average Precision at K |

### Old 6.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-28 | Why Online Testing is Required | A7.8 | Why Online Testing is Required |
| 29-36 | Offline metrics don't capture | A7.1 | Offline metrics don't capture |
| 37-53 | Experiment Design | A7.8 | Experiment Design |
| 54-72 | Sample size, and why it is not what sets the duration | B2.2 | Sample size, and why it is not what sets the duration |
| 73-110 | So the reason to run for two weeks is not statistical power | A7.8 | So the reason to run for two weeks is not statistical power |
| 111-126 | Metrics Strategy | A7.8 | Metrics Strategy |
| 127-169 | Experiment Phases | A7.8 | Experiment Phases |
| 170-201 | Validity: Four Checks Before Any Result Is Readable | A7.9 | Validity: Four Checks Before Any Result Is Readable |
| 202-225 | 1. Randomization unit, and matching the analysis unit to it | A7.9 | Randomization unit, and matching the analysis unit to it |
| 226-241 | 2. Sample ratio mismatch (SRM) | A7.9 | Sample ratio mismatch (SRM) |
| 242-261 | 3. Interference between arms | A7.9 | Interference between arms |
| 262-268 | 4. A/A test | A7.9 | A/A test |
| 269-288 | Reducing Variance Instead of Waiting | B2.3 | Reducing Variance Instead of Waiting |
| 289-308 | Statistical Concepts | B2.1 | Statistical Concepts |
| 309-331 | Decision Framework | A7.10 | Decision Framework |
| 332-348 | Common Pitfalls | B2.4 | Common Pitfalls |
| 349-354 | Pitfall 2: Ignoring Segments | A7.10 | Pitfall 2: Ignoring Segments |
| 355-371 | Pitfall 3: Multiple Comparisons | B2.4 | Pitfall 3: Multiple Comparisons |
| 372-379 | Post-Experiment Analysis | A7.10 | Post-Experiment Analysis |
| 380-411 | Shadow (Dark) Mode Before the Canary | A8.4 | Shadow (Dark) Mode Before the Canary |
| 412-440 | Choosing the Test Statistic | B2.1 | Choosing the Test Statistic |
| 441-460 | Measuring Long-Term Effects | A7.10 | Measuring Long-Term Effects |

### Old 6.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-29 | The Four Ways to Make Anything Faster | A8.2 | The Four Ways to Make Anything Faster |
| 30-54 | Optimizing the Tail, Not the Average | A8.1 | Optimizing the Tail, Not the Average |
| 55-72 | At the Tail, Degrade Rather Than Optimize | A8.2 | At the Tail, Degrade Rather Than Optimize |
| 73-91 | Latency Budget & Breakdown | A8.1 | Latency Budget & Breakdown |
| 92-116 | Measuring Latency | A8.1 | Measuring Latency |
| 117-206 | Latency Optimization | A8.2 | Latency Optimization |
| 207-228 | For Ranking (100ms baseline) | A8.2 | For Ranking (100ms baseline) |
| 229-247 | Fleet size against peak need | A1.3 | Fleet size against peak need |
| 248-259 | Trade-off: Speed vs Accuracy | A8.2 | Trade-off: Speed vs Accuracy |
| 260-274 | Monitoring Latency | A8.7 | Monitoring Latency |
| 275-281 | When latency spikes | A8.7 | When latency spikes |
| 282-299 | Latency for Different User Segments | A8.1 | Latency for Different User Segments |
| 300-333 | Training Model vs Inference Model | A8.2 | Training Model vs Inference Model |

### Old 6.4

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-60 | Why Multiple Sources Matter | A4.7 | Why Multiple Sources Matter |
| 61-137 | Five Retrieval Sources | A4.7 | Five Retrieval Sources |
| 138-176 | Two Designs, and "Weight" Means Something Different in Each | A4.7 | Two Designs, and "Weight" Means Something Different in Each |
| 177-197 | Deduplication silently changes the allocation, and not evenly | A4.7 | Deduplication silently changes the allocation, and not evenly |
| 198-228 | Blending at Runtime | A4.7 | Blending at Runtime |
| 229-247 | Coverage by User Segment | A7.3 | Coverage by User Segment |
| 248-259 | Production Tuning | A7.3 | Production Tuning |
| 260-270 | Vary the weights by what evidence exists, not by a fixed vector | A4.7 | Vary the weights by what evidence exists, not by a fixed vector |
| 271-306 | Candidate Preparation: Vector Index, Sharded KV Store and Feature Hydration | A8.1 | Candidate Preparation: Vector Index, Sharded KV Store and Feature Hydration |

### Old 6.5

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-26 | Why Caching Matters | A8.3 | Why Caching Matters |
| 27-41 | The Question That Sorts Everything | A8.3 | The Question That Sorts Everything |
| 42-56 | A Cached Object Is Only As Cacheable As Its Most Volatile Field | A8.3 | A Cached Object Is Only As Cacheable As Its Most Volatile Field |
| 57-86 | The Cost of a Miss Is Not the Cost of a Request | A8.3 | The Cost of a Miss Is Not the Cost of a Request |
| 87-105 | Caching the Output Is a Correctness Failure That Looks Like a Quality Failure | A8.3 | Caching the Output Is a Correctness Failure That Looks Like a Quality Failure |
| 106-163 | What to Cache? | A8.3 | What to Cache? |
| 164-188 | Cache Invalidation Strategy | A8.3 | Cache Invalidation Strategy |
| 189-208 | Refresh Cadence by Input | A8.3 | Refresh Cadence by Input |
| 209-246 | Tiered Caching | A8.3 | Tiered Caching |
| 247-260 | Cold Start: New User | A8.3 | Cold Start: New User |
| 261-277 | Monitoring Cache Health | A8.3 | Monitoring Cache Health |
| 278-308 | What Happens When a User Hides a Video | A8.3 | What Happens When a User Hides a Video |

### Old 6.6

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-20 | Serving Architecture | A8.1 | Serving Architecture |
| 21-41 | Model Deployment | A8.4 | Model Deployment |
| 42-61 | Retraining Schedule | A8.5 | Retraining Schedule |
| 62-81 | Monitoring & Alerting | A8.7 | Monitoring & Alerting |
| 82-99 | Alert severity | A8.7 | Alert severity |
| 100-142 | Disaster Recovery | A8.8 | Disaster Recovery |
| 143-151 | Deployment Workflow (Release Checklist) | A8.4 | Deployment Workflow (Release Checklist) |
| 152-161 | Release Day | A8.4 | Release Day |
| 162-167 | Post-Release (24h monitoring) | A8.4 | Post-Release (24h monitoring) |
| 168-216 | Cost Optimization | A8.9 | Cost Optimization |
| 217-263 | Partial Retraining and Online Learning | A8.5 | Partial Retraining and Online Learning |
| 264-310 | Training at Scale: Data and Model Parallelism | A8.6 | Training at Scale: Data and Model Parallelism |
| 311-340 | Model Health: Calibration, Feature Coverage and Negative Feedback | A8.7 | Model Health: Calibration, Feature Coverage and Negative Feedback |
| 341-380 | Train -> Publish -> Serve: the Model Registry | A8.4 | Train -> Publish -> Serve: the Model Registry |
| 381-424 | Training Hardware: CPU vs GPU, Synchronous vs Asynchronous, Parameter Servers | A8.6 | Training Hardware: CPU vs GPU, Synchronous vs Asynchronous, Parameter Servers |
| 425-454 | Online vs Offline Retraining Compared | A8.5 | Online vs Offline Retraining Compared |
| 455-500 | Back-of-Envelope Sizing | A1.3 | Back-of-Envelope Sizing |

### Old 7.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-21 | What Is True Across All of Them | A1.3 | What Is True Across All of Them |
| 22-42 | Every design choice made the same trade | A9.2 | Every design choice made the same trade |
| 43-63 | Retrieval Stage: Why TTNN Over Matrix Factorization? | A4.3 | Retrieval Stage: Why TTNN Over Matrix Factorization? |
| 64-79 | Matrix Factorization (SVD/ALS) | A4.2 | Matrix Factorization (SVD/ALS) |
| 80-111 | Ranking Stage: Why DCNv2 Over Wide & Deep? | A5.3 | Ranking Stage: Why DCNv2 Over Wide & Deep? |
| 112-124 | Learning-to-Rank | A5.2 | Learning-to-Rank |
| 125-140 | Multi-Task Learning: Why Equal Weights Fail | A2.1 | Multi-Task Learning: Why Equal Weights Fail |
| 141-174 | Equal weight strategy | A5.4 | Equal weight strategy |
| 175-194 | The ranking model has two sets of task weights | A5.5 | The ranking model has two sets of task weights |
| 195-202 | Decision: fixed inverse-frequency loss weights | A5.4 | Decision: fixed inverse-frequency loss weights |
| 203-233 | Re-Ranking: MMR vs Learning-Based | A6.3 | Re-Ranking: MMR vs Learning-Based |
| 234-253 | Feature Engineering: Log Scaling vs Min-Max | A3.3 | Feature Engineering: Log Scaling vs Min-Max |
| 254-271 | Min-max scaling (for bounded features) | A3.3 | Min-max scaling (for bounded features) |
| 272-274 | Decision: Log for unknowns, Min-Max for known bounds | A3.3 | Decision: Log for unknowns, Min-Max for known bounds |

### Old 7.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-2 | (preamble) | (title only, dropped) |  |
| 3-16 | Lesson 1: Offline Metrics Don't Guarantee Online Success | A9.3 | Lesson 1: Offline Metrics Don't Guarantee Online Success |
| 17-36 | Lesson 2: Class Imbalance Matters More Than Model Complexity | A9.3 | Lesson 2: Class Imbalance Matters More Than Model Complexity |
| 37-49 | Lesson 3: Cold-Start Requires Hybrid Strategies | A9.3 | Lesson 3: Cold-Start Requires Hybrid Strategies |
| 50-65 | Lesson 4: Diversity is a Business Decision, Not a Model Decision | A9.3 | Lesson 4: Diversity is a Business Decision, Not a Model Decision |
| 66-99 | System Integration: How Stages Work Together | A9.1 | System Integration: How Stages Work Together |
| 100-101 | Feature hydration | A8.1 | Feature hydration |
| 102-117 | Key Dependency: Retrieval Quality Sets Ceiling | A9.1 | Key Dependency: Retrieval Quality Sets Ceiling |
| 118-140 | Cross-Stage Consistency Matters | A9.1 | Cross-Stage Consistency Matters |
| 141-162 | Monitoring the Full Pipeline | A8.7 | Monitoring the Full Pipeline |
| 163-182 | The Lesson That Runs Through All of Section 6 | A8.7 | The Lesson That Runs Through All of A7 and A8 |
| 183-208 | The Stages Are Coupled Through Data, Not Only Through Requests | A9.1 | The Stages Are Coupled Through Data, Not Only Through Requests |
| 209-229 | Drift: Kinds and Detection | A2.5 | Drift: Kinds and Detection |
| 230-260 | Handling Temporal Drift | A2.5 | Handling Temporal Drift |
| 261-301 | Continuous Improvement Cycle | A9.3 | Continuous Improvement Cycle |
| 302-331 | Scaling Insights | A9.2 | Scaling Insights |

### Old 8.1

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-4 | (preamble) | A3.4 | (module introduction) |
| 5-25 | Overview | A3.4 | Overview |
| 26-67 | Why Transformer for Sequences? | A3.4 | Why Transformer for Sequences? |
| 68-88 | Short-Term and Long-Term Sequence Models in Industry | A3.4 | Short-Term and Long-Term Sequence Models in Industry |
| 89-113 | Target Attention (DIN): History Weighted by the Candidate | A3.4 | Target Attention (DIN): History Weighted by the Candidate |
| 114-174 | Architecture: Locked Design | A3.4 | Architecture: Locked Design |
| 175-233 | Training Strategy: Pretrain + Freeze | A3.4 | Training Strategy: Pretrain + Freeze |
| 234-250 | Constraint: the frozen encoder and the retrained item tower | A3.4 | Constraint: the frozen encoder and the retrained item tower |
| 251-296 | Technical Details (Deferred Implementation) | A3.4 | Technical Details (Deferred Implementation) |
| 297-321 | Pretraining Loss | A3.4 | Pretraining Loss |
| 322-361 | Integration with Ranking Model | A3.4 | Integration with Ranking Model |
| 362-375 | Current Status & Next Steps | A3.4 | Current Status & Next Steps |

### Old 8.2

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-4 | (preamble) | A3.5 | (module introduction) |
| 5-12 | Why This Matters Here | A3.5 | Why This Matters Here |
| 13-53 | The Four Encoders | A3.5 | The Four Encoders |
| 54-69 | Comparison | A3.5 | Comparison |
| 70-105 | The Core Argument: Why CLIP for Cold-Start | A3.5 | The Core Argument: Why CLIP for Cold-Start |
| 106-148 | When to Use Each | A3.5 | When to Use Each |
| 149-163 | Encoder sizes | A3.5 | Encoder sizes |
| 164-196 | Integration at Scale | A3.5 | Integration at Scale |
| 197-212 | Costs to plan for | A3.5 | Costs to plan for |
| 213-240 | Video Content: Frames Over Time | A3.5 | Video Content: Frames Over Time |
| 241-265 | Decision Record | A3.5 | Decision Record |
| 266-285 | What to Measure | A3.5 | What to Measure |

### Old 8.3

| Old lines | Old heading | New module | New heading |
|---|---|---|---|
| 1-8 | (preamble) | A5.7 | (module introduction) |
| 9-34 | Scaling Laws | A5.7 | Scaling Laws |
| 35-54 | Sparse Scaling vs Dense Scaling | A5.7 | Sparse Scaling vs Dense Scaling |
| 55-83 | Why Existing Interaction Architectures Stop Scaling | A5.7 | Why Existing Interaction Architectures Stop Scaling |
| 84-139 | Architecture | A5.7 | Architecture |
| 140-187 | Optimized FM and the attentive projection | A5.7 | Optimized FM and the attentive projection |
| 188-207 | Why the Order Doubles: Binary Exponentiation | A5.7 | Why the Order Doubles: Binary Exponentiation |
| 208-229 | Why It Works: The Paper's Three Arguments (Sec. 3.9) | A5.7 | Why It Works: The Paper's Three Arguments (Sec. 3.9) |
| 230-248 | Scaling Up and Down | A5.7 | Scaling Up and Down |

