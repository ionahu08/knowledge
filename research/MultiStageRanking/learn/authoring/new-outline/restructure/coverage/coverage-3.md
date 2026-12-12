# Coverage report, agent 3: study notes (.docx) and the R02 #47 checklist

Sources checked: M/learn/ML_System_Design_Study_Notes (9).docx (all 2,517 paragraphs, extracted to
text and read in full) and the 22-item checklist quoted in M/review/R02-review-2026-09-21.md entry 47.
Each point was grepped in M/core/ and M/learn/md/ with several wordings, and the matching section was
read. Notes status comes from the topic headings in learn/md/ (a topic whose body is
"> NOTE: Not in the notes yet." is a stub), plus a grep of the topic text, because several core
sections added on 2026-12-11 sit inside notes topics that were written before them.

Out of scope (not knowledge): the study method, "Interview Focus" blocks (importance stars,
probabilities, tiers, study times), the 30-second answer templates as scripts, the memory tricks,
the 40-minute time-allocation template (Appendix K), and the closing interview reminder. The facts
inside the answer templates were counted under their topic.

## Part 1. Points from the study notes (Parts 1 and 3, and the generic points of Part 2)

| # | Point | Core | Notes |
|---|---|---|---|
| 1 | Metric tiers: primary business, secondary, guardrail | covered A1.2 Business Objectives; A7.8 Metrics Strategy (core keeps its own tiers) | taught A1.2.2; stub A7.8.3 |
| 2 | ML objective vs business metric: same number, different role | covered A1.2 (labels vs goals, two evaluations) | taught A1.2.2 |
| 3 | Clarifying-question checklist | partly A1.1 Clarifying Questions | stub A1.1.1 |
| 4 | Surfaces, markets and global constraints | covered A1.1 User Segments, Markets and Surfaces | stub A1.1.2 |
| 5 | Why multi-task: CTR alone gives clickbait, conversion alone too sparse | covered A1.2; A5.2 | taught A1.2.1, A5.2.1 |
| 6 | Pros and cons of CTR, completion, dwell, CVR, retention | covered A1.2; A2.2 Watch Time | taught A1.2.1-2, A2.2.5; stub A1.2.3 (CVR) |
| 7 | One model: dense signals regularize sparse ones, sharing, one model to maintain | covered A5.2 Why Multi-Task | taught A5.2.1 |
| 8 | Cons of one model: conflict, harder tuning, coupled releases | covered A5.2 Why Multi-Task, Task Relationships | taught A5.2.1, A5.2.4 |
| 9 | Real-time vs batch vs hybrid inference | covered A1.3 Online and Offline Components; A8.3 | stub A1.3.5 |
| 10 | Micro-batching / batching across requests | covered A8.2 Latency Optimization | taught A8.2.3 |
| 11 | Tiered inference: a light model on all traffic, escalate to a heavy one on risk or uncertainty | partly A4.9 (pre-ranking stage) | taught A4.9.1 (pre-ranking only) |
| 12 | Offline batch jobs after an update: re-score, mine hard negatives, recalibrate | covered A1.3; A4.5 Mined Hard Negatives; A8.4 registry (calibrator per version) | taught A4.5.4 |
| 13 | Map of online vs offline: purpose, inference, training, evaluation, latency, infrastructure | covered A1.3 Online and Offline Components; A7.1 Terminology | stub A1.3.5, A7.1.1 |
| 14 | What to log: user, item, interaction, context, graph and auxiliary data | covered A2.1 Data Collection; A3.1 | stub A2.1.3 |
| 15 | Explicit vs implicit feedback | covered A2.2 Explicit vs Implicit | stub A2.2.2 |
| 16 | Graded labels (strong, weak, negative, sampled negative) | covered A2.2 Explicit vs Implicit, Graded Labels | stub A2.2.2 |
| 17 | Imbalance: downsample negatives, weighted loss | covered A2.3 | taught A2.3.1, A2.3.3 |
| 18 | Imbalance: focal loss, upsampling positives | covered A2.3 Focal Loss and Upsampling | absent (no topic; one passing mention in A2.3.3) |
| 19 | Temporal drift fixes: time-decay weights, trending, freshness, sequence models, retrain often | covered A2.5 Handling Temporal Drift; A2.2 recency weighting | taught A2.5.3 |
| 20 | Label quality: several raters, agreement, golden set | covered A2.2 Human Labels and Label Quality | stub A2.2.7 |
| 21 | Weak supervision plus a small calibration set; spam labels vs true disinterest | partly A2.2 | stub A2.2.3, A2.2.7 |
| 22 | Leakage: definition and common forms | covered A2.6 | taught A2.6.3 |
| 23 | Leakage prevention: time split, point-in-time, one code path, isolated sets | covered A2.6 | taught A2.6.1, A2.6.4, A2.6.5 |
| 24 | Why retrieval needs negative sampling | covered A4.4; A2.2 retrieval positives | taught A2.2.4, A4.4.3 |
| 25 | In-batch negatives mechanism | covered A4.4 In-Batch Negatives | taught A4.4.3 |
| 26 | Hard negatives: definition and three sources | covered A4.5 Mined Hard Negatives | taught A4.5.4 |
| 27 | In-batch popularity bias; too-hard negatives hurt; mixed setup | covered A4.4 logQ; A4.5 | taught A4.4.4, A4.5.1, A4.5.3; stub A4.5.5 |
| 28 | Ranking: impression negatives, downsampling, the calibration correction, isotonic | covered A2.3 Ranking Training Data; A7.5 | stub A2.3.2, A7.5.3; taught A5.5.2 |
| 29 | Streaming pipeline: client -> Kafka -> Flink -> dual write | covered A2.1 Streaming Data Pipeline | stub A2.1.2 |
| 30 | Flink vs Spark Streaming | covered A2.1 Streaming Data Pipeline | stub A2.1.2 |
| 31 | Kafka internals: topics, producer/consumer, partitions, replication, exactly-once | partly A2.1 | stub A2.1.2 |
| 32 | Feature store: one computation written online and offline | covered A2.6 Preventing Training-Serving Skew | taught A2.6.5 |
| 33 | Typical streaming features (5-min CTR, last 10 clicks, per-device rate, plays per hour) | covered A3.1 Real-Time Counters; A2.1 | stub A3.1.5 |
| 34 | Event log down: fall back to cached features | covered A2.1 failures; A8.8 Scenario 3 | stub A8.8.1 |
| 35 | Funnel and candidate counts per stage | covered A1.3 | taught A1.3.2 |
| 36 | Rule-based filtering at the top of the funnel | covered A1.3 Eligibility Filtering | stub A1.3.4 |
| 37 | Why two-tower: items precomputed, one user embedding + ANN online | covered A4.3 | taught A4.3.2 (A4.3.1 stub) |
| 38 | Two-tower training flow | covered A4.3; A4.4 | taught A4.4.2 |
| 39 | Feature handling: categorical -> embedding, continuous -> normalize, sequences -> encoder | covered A3.2; A3.3; A4.3 | taught A3.2.3, A3.3.3, A4.3.3 |
| 40 | Bucketizing continuous features | missing | absent |
| 41 | Adam for dense layers, Adagrad for sparse tables | covered B1.5; A5.4 optimizer split | taught A5.4.8; stub B1.5.4 |
| 42 | Embedding size and temperature (range, effect) for InfoNCE | covered A4.4 Temperature | taught A4.4.5 |
| 43 | OOV bucket for rare IDs | covered A3.2 Rare and Unseen | stub A3.2.1 |
| 44 | New item's ID row started from content or similar items | covered A4.8 New item: start the ID row | absent |
| 45 | Thin online layer (FTRL) over an offline deep model; the three-way pattern | partly A8.5 | stub A8.5.4 |
| 46 | Two-tower inference: user embedding, ANN, merge, dedup | covered A4.6; A4.7 | taught A4.6, A4.7.4 |
| 47 | Offline batch inference: item embeddings precomputed, user embeddings refreshed | covered A8.3; A1.3 | stub A8.3.1-2 |
| 48 | Content and social sub-towers, refreshed separately | covered A4.3 Splitting the Item Tower | stub A4.3.5 |
| 49 | Triplet, InfoNCE and BCE losses: forms and when to use | covered A4.4 InfoNCE, Sampled Softmax, BCE and Triplet | stub A4.4.8 |
| 50 | Why InfoNCE over BCE for retrieval | covered A4.4 Cross-Entropy vs Contrastive | taught A4.4.1 |
| 51 | Ranking uses BCE per head | covered A5.4 | taught A5.4.2 |
| 52 | InfoNCE steps: similarity matrix, row softmax, diagonal | covered A4.4 | taught A4.4.2-3 |
| 53 | Triplet gradient: only margin-violating triplets learn | covered A4.4 comparison | stub A4.4.8 |
| 54 | Why ANN: exact search is O(N) | covered A4.1; A4.6 | taught A4.1.1 |
| 55 | HNSW: mechanism, pros, cons | covered A4.6 Algorithm Selection | taught A4.6.4 |
| 56 | ScaNN (anisotropic quantization) | missing (skipped in R02 #47) | absent |
| 57 | IVF and IVF-PQ | covered A4.6 | taught A4.6.2, A4.6.4 |
| 58 | Index rebuild frequency; incremental updates | covered A4.6 Recompute vs Retrain; A8.5 FAISS Rebuild | taught A4.6.6, A8.5.3 |
| 59 | Vector DB + sharded KV + feature hydration | covered A8.1 Candidate Preparation | stub A8.1.1 (named in A1.3.2) |
| 60 | Shard the KV by item_id hash; local cache for hot items | covered A8.1; A8.3 Tiered Caching | stub A8.1.1, A8.3.4 |
| 61 | The seven channels: ANN, CF, popularity, content, geo, category, social graph | covered A4.7 Five Sources, Further Channels | taught A4.7.2 (five sources); geo, category and graph 2-hop absent |
| 62 | Item-based vs user-based CF, and why item-based | covered A4.2 | taught A4.2.2-3 |
| 63 | Merge: union, dedup, per-channel quota | covered A4.7 Merging; Two Designs | taught A4.7.3-4 |
| 64 | Picking channels by product type | covered A4.7 Further channels | absent |
| 65 | Three reasons ANN alone is not enough (cold start, hard filters, diversity) | covered A4.7 More Retrieval Channels | taught A4.7.1 (hard-filter reason absent) |
| 66 | Learned or segment-dependent merge weights | covered A4.7 Blending, Vary the weights | taught A4.7.5 |
| 67 | DCNv2: input layer, cross network, deep network, combination | covered A5.3 | taught A5.3.3 |
| 68 | Stacked vs parallel cross and deep | covered A5.3 Stacked vs Parallel | absent (A5.3.8 teaches parallel only) |
| 69 | Numeric features normalized or projected; concatenated into x_0 | covered A5.4 Data Pipeline; A5.3 | taught A5.4.1 |
| 70 | Cross layer formula; L layers give order L+1 | covered A5.3 | taught A5.3.4-5 |
| 71 | Low-rank U V^T (compress, transform, expand) | covered A5.3 Efficiency | taught A5.3.6 |
| 72 | Output logit + BCEWithLogits; one head per task; watch time as regression | covered A5.4; B1.1 | taught A5.4.2, B1.1.2 |
| 73 | DCN v1 vs DCNv2: vector vs matrix weight, rank 1 vs rank d, d vs d^2 vs 2dr | partly A5.3 | absent |
| 74 | Choosing rank r (d/4 start, tune) | covered A5.3 Layer Count and Rank | taught A5.3.6 |
| 75 | The + x_l residual: pass-through, gradient path, small updates | covered A5.3; B1.3 | taught A5.3.5, B1.3.2 |
| 76 | DCNv2 vs DeepFM (pairwise vs higher-order explicit crosses) | covered A5.3 DeepFM Internals, DCNv2 vs Alternatives | taught A5.3.10 |
| 77 | Shared bottom, MMoE, PLE | covered A5.2 MMoE and PLE | stub A5.2.6 |
| 78 | Loss weighting: fixed, uncertainty, GradNorm | covered A5.4 Task Weighting, Automatic weighting | taught A5.4.4, A5.4.6 |
| 79 | DeepFM internals; shared layers get the sum of task gradients | covered A5.3 DeepFM Internals; B1.1 | absent (A5.3.10 compares only) |
| 80 | Ranking labels from action types | covered A2.2; A5.1 | taught A2.2.1, A5.1.2 |
| 81 | Ranking imbalance: downsample to a ratio or weight the loss | covered A2.3 | taught A2.3.3 |
| 82 | Early stopping on validation AUC or log loss; L2 and dropout | covered B1.4 | taught B1.4.4 |
| 83 | Ranking runs online per request, because of user x item features | covered A5.1 Why Ranking Architecture Differs | taught A5.1.3 |
| 84 | Hyperparameter starting values (LR, layers, widths, L2, dropout, embedding size, batch) | covered A5.4 settings; B1.6 | taught A5.4.8 |
| 85 | Order of tuning, coarse to fine | covered B1.6 Hyperparameter Tuning (core's order differs) | stub B1.6.3 |
| 86 | Learning-rate symptoms: stalls -> raise, oscillates -> lower | covered A4.4 Temperature vs Learning Rate; A5.4 | taught A4.4.7 |
| 87 | Warm-up + cosine decay | covered A5.4; B1.6 | taught B1.6.1 |
| 88 | Why re-ranking exists | covered A6.1 | taught A6.1.1-2 |
| 89 | MMR formula and the trade-off weight | covered A6.3 | taught A6.3.1 |
| 90 | Trending score as feature or boost | covered A2.5; A3.1 Real-Time Counters | stub A3.1.5 |
| 91 | Freshness as exponential decay | covered A3.1 Freshness Features; A2.5 | stub A3.1.4 |
| 92 | Fairness: minimum exposure, exposure cap, Gini, long-tail coverage | covered A1.2 Exposure Concentration; A6.6 | stub A1.2.4; taught A6.6.2 |
| 93 | Business rules: sponsored slots, per-category quotas, compliance blocklist | covered A6.6 | taught A6.6.2 |
| 94 | Model families LR, decision tree, RF, GBDT, NN | covered A5.3 Model Families | stub A5.3.1 |
| 95 | Bagging vs boosting | covered A5.3 Model Families | stub A5.3.1 |
| 96 | Cold start, new user: context, onboarding categories, local popularity, short-term profile | covered A4.8 | taught A4.8.1, A4.8.3 |
| 97 | Lookalike users | covered A4.8 Lookalike Users | absent |
| 98 | Cold start, new item: content, similar items' audience, exploration | covered A4.8 | taught A4.8.3 |
| 99 | Exploration quota for low-impression items | covered A2.4 Exploration Traffic; A4.8 | stub A2.4.4; taught A4.8.3 |
| 100 | Overfitting: detection and fixes | covered B1.4 | taught B1.4.1-4 |
| 101 | Bias-variance trade-off | covered B1.4 Bias and Variance by Name | absent |
| 102 | Popularity bias | covered A2.4 Popularity Bias | stub A2.4.3 |
| 103 | Position bias: IPS, position as a feature, randomized traffic | covered A2.4 Position Bias, Propensities | taught A2.4.1 |
| 104 | Feedback loop | covered A2.4 Feedback Loop | taught A2.4.2 |
| 105 | Network effect | covered A2.4 Network Effect | stub A2.4.3 |
| 106 | Early vs late fusion of segment features | missing | absent |
| 107 | Expert module + zero-filled feature mask for opt-out users; no retrain on switch | partly A1.1 Opt-in and opt-out | stub A1.1.2 |
| 108 | One model vs separate models per segment, decided by the segment's share | covered A1.1 Opt-in and opt-out | stub A1.1.2 |
| 109 | Why pretrained encoders | covered A3.5 Why Pretrained Encoders | taught A3.5.1, A3.5.4 |
| 110 | BERT, CNN/ResNet, CLIP, Transformer compared | covered A3.5; A3.4 | taught A3.5.2 |
| 111 | How CLIP is trained; same loss as two-tower | covered A3.5 The Four Encoders | taught A3.5.2 |
| 112 | Three ways to use a pretrained model (direct, frozen, fine-tuned) | covered A3.5 Three Ways to Use One | taught A3.5.4 |
| 113 | CLIP pros and cons vs BERT and CNN | covered A3.5 Comparison, When to Use Each | taught A3.5.4 |
| 114 | Encoder sizes and fp16 memory | covered A3.5 Encoder sizes | absent |
| 115 | Pretrained embeddings concatenated with platform features | covered A3.5 Integration at Scale | taught A3.5.5 |
| 116 | Why behaviour sequences matter (intent, drift, recency) | covered A3.4 | taught A3.4.1 |
| 117 | RNN vs LSTM vs Transformer | covered A3.4 Why Transformer | taught A3.4.2 |
| 118 | Encoding a history: last N, lookup, transformer, pool, feed the ranker | covered A3.4 Architecture, Integration | taught A3.4.5, A3.4.8 |
| 119 | Target attention (DIN) | covered A3.4 Target Attention | stub A3.4.4 |
| 120 | Embedding tables: ID -> row, sparse gradients, O(1) lookup | covered A3.2; B1.5 | taught A3.2.2-3 |
| 121 | Huge tables: sharding or the hashing trick | covered A3.2; A8.6 | stub A3.2.1, A8.6.1 |
| 122 | Choosing embedding dimension | covered A3.2 Embedding Dimensions (core's own rule) | taught A3.2.3 |
| 123 | IDs learned from scratch, content from pretrained encoders | covered A3.2; A3.5 | taught A3.5.4 |
| 124 | How a table trains: only batch rows update; Adagrad for rare rows | covered B1.5 Adagrad; A5.4 optimizer split | taught A5.4.8; stub B1.5.4 |
| 125 | Auxiliary features: social, quality, history stats, context, user level | covered A3.1 Account, User x Item, Social, Model-Output | stub A3.1.3 |
| 126 | Self-supervised signals (next-action, contrastive, GNN) and pretrain + fine-tune | covered A3.4 Pretraining; A3.1 graph embeddings | taught A3.4.6 |
| 127 | Clustering or topic modeling as features | missing | absent |
| 128 | Role of human review | covered A2.2 Human Labels | stub A2.2.7 |
| 129 | Offline model quality vs online business impact | covered A7.1 | taught A7.1.2; stub A7.1.1 |
| 130 | ROC-AUC meaning | covered A7.4 | stub A7.4.2 |
| 131 | PR-AUC for imbalanced data | covered A7.4 | stub A7.4.2-3 |
| 132 | Precision, recall, FPR | covered A7.4 | stub A7.4.2 |
| 133 | TNR, FNR, F1 and the complements | covered A7.4 TNR, FNR and F1 | stub A7.4.2 |
| 134 | Log loss, calibration, value-based use (bidding) | covered A7.5; A1.2 Optimizing for Value | stub A7.5.2, A1.2.3 |
| 135 | ROC vs PR divergence under imbalance | covered A7.4 | stub A7.4.2 |
| 136 | Precision@K, Recall@K | covered A7.3 | taught A7.3.2; stub A7.3.4 |
| 137 | MAP@K | covered A7.3 MAP@K | absent |
| 138 | MRR | covered A7.3 Core Metrics | stub A7.3.5 |
| 139 | nDCG@K with graded relevance | covered A7.3 nDCG@K | stub A7.3.5 |
| 140 | Choosing among ranking metrics | covered A7.3 What Each Metric Reads; A7.6 | stub A7.3.1, A7.6.1 |
| 141 | RMSE and MAE | covered A7.3; B1.1 Regression Losses | stub B1.1.3 |
| 142 | MAPE | missing (skipped in R02 #47) | absent |
| 143 | LR = sigmoid of a linear score; BCE = Bernoulli MLE | covered B1.1 With BCE | taught B1.1.1 |
| 144 | Multi-class cross-entropy via softmax; BCE as the 2-class case | covered B1.1 | taught B1.1.1 |
| 145 | Cross-entropy as minimizing KL divergence | missing (B1.1 has cross-entropy, KL appears only for drift) | absent |
| 146 | BCE vs BCEWithLogitsLoss, stable formula | covered B1.1 Why the heads emit logits | taught B1.1.2 |
| 147 | MSE from Gaussian MLE; MAE or Huber for outliers | partly B1.1 Regression Losses | stub B1.1.3 |
| 148 | Why BCE and not MSE for classification | covered B1.1 | taught B1.1.1 |
| 149 | Why not BCE for regression | covered A5.4 Loss for a Completion-Rate Target (conflicts with the notes, below) | stub A5.4.3 |
| 150 | H0, H1, alpha, beta, power, MDE, p-value | covered B2.1; B2.2 | stub B2.1.1-2, B2.2.2 |
| 151 | alpha = FPR, beta = FNR, power = recall | covered A7.4 TNR, FNR and F1 | stub A7.4.2 |
| 152 | What a p-value is and is not | covered B2.1 | stub B2.1.1 |
| 153 | One-sided vs two-sided tests | partly B2.1 | stub B2.1.3 |
| 154 | A/B flow: metrics, hypotheses, sample size, user-level assignment, run, analyze, decide, ramp | covered A7.8; A7.9; A7.10; A8.4 | stub A7.8.x, A7.10.1 |
| 155 | Sample-size formula and its three drivers | covered B2.2 | stub B2.2.1 |
| 156 | Do not peek; sequential testing | covered B2.4 Peeking | stub B2.4.1 |
| 157 | t-test for continuous, z-test for proportions, and why binary uses z | covered B2.1 Choosing the Test Statistic | stub B2.1.3 |
| 158 | z vs t: known sigma, sample size, normality via the CLT | partly B2.1 | stub B2.1.3 |
| 159 | t-test variants: one-sample, pooled, Welch, paired | partly B2.1 | stub B2.1.3 |
| 160 | Fisher's exact test for small binary samples | missing | absent |
| 161 | Parametric vs non-parametric tests (Mann-Whitney, Wilcoxon, Kruskal-Wallis) | partly B2.1 | stub B2.1.3 |
| 162 | ANOVA for 3+ groups, post-hoc Tukey | partly B2.1; B2.4 | stub B2.4.2 |
| 163 | Chi-square: goodness of fit, independence, homogeneity; SRM | partly B2.1; A7.9 | stub B2.1.3, A7.9.3 |
| 164 | Every z/t test = (observed - hypothesized) / SE | covered B2.1 | stub B2.1.3 |
| 165 | SD vs SE; SE = s / sqrt(n) | covered B2.1 | stub B2.1.3 |
| 166 | sigma vs s; Bessel's n - 1 | missing | absent |
| 167 | t -> df -> t distribution -> p; heavier tails at small df | partly B2.1 | stub B2.1.3 |
| 168 | t-test assumptions and the fix for each violation | partly B2.1; A7.9 | stub B2.1.3, A7.9.4 |
| 169 | CUPED | covered B2.3 | stub B2.3.1 |
| 170 | SRM | covered A7.9 | stub A7.9.3 |
| 171 | Network effects -> cluster randomization | covered A7.9 Interference | stub A7.9.4 |
| 172 | p-hacking -> pre-register metrics | covered B2.4 Multiple comparisons; A5.5 | stub B2.4.2; taught A5.5.4 |
| 173 | Novelty effect -> run longer | covered A7.10; A7.8 | stub A7.10.3, A7.8.4 |
| 174 | Survivorship bias in an A/B test -> intention-to-treat | partly A7.11 | absent |
| 175 | Shadow (dark) mode | covered A8.4 Shadow (Dark) Mode | absent |
| 176 | Offline-online gap: investigation order | covered A7.11 | taught A7.11.2 |
| 177 | Symptom -> likely cause table | covered A7.11 | taught A7.11.2 |
| 178 | Choosing the eval set: stratified vs interaction-weighted; eval cleaner than training | partly A7.2; A2.2 | stub A7.2.1 |
| 179 | Deployment in five parts: serve, update, launch, watch, recover | covered A8 (A8.1, A8.5, A8.4, A8.7, A8.8) | stub for most A8 topics |
| 180 | Seven latency techniques | covered A8.2; A8.3; A1.3 | stub A8.2.1; taught A8.2.3 |
| 181 | Batching across and within requests | covered A8.2 | taught A8.2.3 |
| 182 | Ranking is the bottleneck; 10x traffic; per-stage breakdown of a latency regression | covered A8.1; A8.7 When latency spikes | stub A8.7.5 |
| 183 | Train -> publish -> serve; registry; warm-up and health check; keep N versions | covered A8.4 Model Registry | stub A8.4.2 |
| 184 | Per-stage latency budget | covered A8.1 Latency Budget | taught A1.3.2; stub A8.1.2 |
| 185 | Why p99, not the average | covered A8.1 Optimizing the Tail | stub A8.1.4 |
| 186 | User store, vector index, item store in sequence; local cache | covered A8.1; A8.3 | stub A8.1.1 |
| 187 | Quantization, pruning, distillation, graph compilation | covered A8.2 Training vs Inference Model | taught A8.2.3 (quantization); rest absent |
| 188 | Serving topologies: single server, distributed, GPU, embedding + ANN + KV | partly A8.6; A8.4 | absent |
| 189 | Memory budget: weights + activations x concurrency | covered A1.3 Back-of-Envelope | stub A1.3.6 |
| 190 | CPU vs GPU per workload | covered A8.6 | stub A8.6.2 |
| 191 | Data vs model parallelism; embedding sharding | covered A8.6 | stub A8.6.1 |
| 192 | Synchronous vs asynchronous; parameter servers; stragglers | covered A8.6 | stub A8.6.2 |
| 193 | Optimizers: SGD, Adagrad, Adam, AdamW, FTRL | covered B1.5 | taught B1.5.1-2; stub B1.5.3-4 |
| 194 | Adagrad's decaying rate; RMSProp's moving average | covered B1.5 Adagrad, RMSProp | stub B1.5.4 |
| 195 | AdamW: decoupled weight decay | covered B1.5 AdamW | stub B1.5.3 |
| 196 | Training time and cost estimate (bytes per parameter, GPU-hours, dollars) | partly A1.3; A8.9 | stub A1.3.6, A8.9.1 |
| 197 | Cutting training cost: freeze the encoder, LoRA, mixed precision, gradient accumulation | partly A3.5; A8.5; A1.3 | absent |
| 198 | Update frequency by scenario | partly A8.5 | taught A8.5.1 |
| 199 | Update layers by speed: config changes, head retrains, full retrains; drift-triggered | partly A8.5 Partial Retraining | stub A8.5.4 |
| 200 | FTRL: L1 + L2, sparse weights, online LR | covered A8.5; B1.5 | stub A8.5.4, B1.5.4 |
| 201 | Online learning: pros and cons | covered A8.5 Online vs Offline, Partial Retraining | taught A8.5.2 (batch sense); stub A8.5.4 |
| 202 | Guarding online learning against bad data | covered A8.5 Extra guards | stub A8.5.4 |
| 203 | A/B testing an online-learning model | covered A8.5 Extra guards (item 4) | absent |
| 204 | Staged rollout: offline -> shadow -> canary -> A/B -> ramp | covered A8.4 | stub A8.4.3 |
| 205 | System health: QPS, queue lag, latency percentiles, errors, GPU use | covered A8.7 | stub A8.7.1 |
| 206 | Model health: feature coverage, score distribution | covered A8.7 Model Health; A8.4 | stub A8.7.2 |
| 207 | Label agreement (human vs model) and decision rate as health signals | partly A2.2; A8.7 | absent |
| 208 | User-feedback monitoring (hide rate as early warning) | covered A8.7 Model Health (negative feedback) | stub A8.7.2 |
| 209 | Drift detection: PSI, KL, label drift, concept drift | covered A2.5 | taught A2.5.2 |
| 210 | Feature importance: SHAP, integrated gradients, GBDT gain | covered A3.1 Measuring Feature Importance | absent |
| 211 | Reason codes | missing | absent |
| 212 | Rollback: last N versions, config switch, drills | covered A8.4 | stub A8.4.2-3 |
| 213 | Fallback models and graceful degradation | covered A8.8; A8.2 Degrade | stub A8.8.1, A8.2.4 |
| 214 | Circuit breaker | missing (skipped in R02 #47) | absent |
| 215 | Alerting: page vs ticket, ownership, runbooks | partly A8.7 Alert severity | stub A8.7.4 |
| 216 | Common production failures (ETL, divergence, feature versions, dependencies, upstream models, traffic spikes) | partly A8.7; A8.8; A2.6; A3.1 | absent |
| 217 | Postmortem | missing | absent |
| 218 | Model per stage: online vs offline mode (appendix B) | covered A1.3; A8.5 | stub A1.3.5 |
| 219 | Categorical -> embedding steps (vocabulary or hash, E[id], sparse update) | covered A3.2 | taught A3.2.2 |
| 220 | L1 (sparsity) vs L2 | covered B1.4 | taught B1.4.3 |
| 221 | Dropout: inverted scaling, ensemble view, embedding dropout | partly B1.4 | taught B1.4.2 |
| 222 | Label smoothing and data augmentation as regularizers | missing | absent |
| 223 | Weight decay = L2, and the Adam/AdamW difference | covered B1.5 | stub B1.5.3 |
| 224 | Cold-start feature list (registration source, declared interests, first actions) | covered A4.8; A3.1 Account Status | taught A4.8.1 |
| 225 | Privacy: PII reduction, hashed IDs, aggregates, differential privacy, TTL, feature audits | partly A1.1; A2.1 Privacy and retention | stub A1.1.2 |
| 226 | QPS and storage estimates | covered A1.3 Back-of-Envelope | stub A1.3.6 |
| 227 | Offline-online consistency checklist (one code path, exact timestamps, same label rules, bias correction, drift, shadow) | covered A2.1 collection window; A2.6; A7.11; A8.4 | taught A2.6.4-5, A7.11.2 |
| 228 | Personalization in three layers (Part 2, Q47) | covered A3.1 Three Layers | stub A3.1.1 |
| 229 | Multi-intent objective as multi-task heads (Part 2) | covered A5.2 | taught A5.2.1 |
| 230 | Video features: frames + CNN/ViT + temporal pooling (Part 2, Q48) | covered A3.5 Video Content | stub A3.5.7 |
| 231 | Training model vs inference model (Part 2, Q48) | covered A8.2 Training Model vs Inference Model | absent |
| 232 | Time-aware context features (meal times) (Part 2, Q53) | covered A3.1 context; A2.5 | taught A3.1.2 |
| 233 | Evaluate per segment (Part 2, Q58) | covered A7.3 Coverage by Segment; A1.1 | taught A7.3.2-3 |
| 234 | Non-ML baseline from history (Part 2, Q50) | covered A1.4 | stub A1.4.1 |
| 235 | Calibration by score binning (Part 2, Q52) | covered A7.5 | stub A7.5.3 |
| 236 | Averaging per-class metrics (macro) for many classes (Part 2, Q51) | partly A7.3 (macro vs micro over users only) | absent |

### Part 2 points outside the repository's domain (detection, forecasting, topic classification)

All are **missing** in core and **absent** in the notes. They belong to the other interview problems in
Part 2, not to a video recommender: creation-time vs serving-time enforcement; graded enforcement and
generalized reasons to users; repeat-offender aggregation; landing-page inspection; obfuscation
handling (OCR, subword embeddings, adversarial augmentation, appendix H); separate bad-content and
bad-actor models; detection vs forecasting and credit-risk-style tiers; a dark-mode launch to estimate
savings; one-person-many-accounts contamination of an A/B test; fairness via causal vs non-causal
features; event-attendance ground-truth definitions; user x event candidate explosion; summed
individual predictions are biased (event-level calibration); prediction timing and tiered refresh;
taxonomy design (MECE, hierarchy); multi-topic labels and advertiser self-reports. Count: 16.

## Part 2. The checklist in R02 #47 (22 items)

| # | Item | Core | Notes |
|---|---|---|---|
| C1 | Objective to optimize; pros and cons of each metric | covered A1.2 | taught A1.2.1-2 |
| C2 | Streaming vs batch inference; inference at scale | covered A1.3; A8.2; A8.3 | stub A1.3.5; taught A8.2.3 |
| C3 | Online and offline components | covered A1.3 Online and Offline Components | stub A1.3.5 |
| C4 | Measuring quality: offline, online business metrics, monitoring, diversity and freshness | covered A7; A8.7; A6.4 | taught A6.4; stub most A7 and A8.7 |
| C5 | Why multi-stage; items per stage; latency per stage; why 300ms; why p99; breakdown | covered A1.3; A8.1 | taught A1.3.1-3, A8.1.3; stub A8.1.2, A8.1.4 |
| C6 | Tricks for scale and latency | covered A8.2; A8.3 | stub A8.2.1; taught A8.2.3 |
| C7 | Personalization | covered A3.1 Three Layers | stub A3.1.1 |
| C8 | Features needed and importance order (IDs > history and popularity > context) | covered A3.1 Feature Importance Hierarchy | taught A3.1.2 |
| C9 | Social graph and auxiliary signals: what, how to collect, how to use, how to train sentiment and popularity models | partly A3.1 Account, User x Item, Social, Model-Output | stub A3.1.3 |
| C10 | Features for retrieval vs ranking | covered A3.1 Where each layer enters; A4.3; A5.1 | stub A3.1.1; taught A4.3.4, A5.1.3 |
| C11 | Data collection; collection window; waiting for delayed labels | covered A2.1 collection window, Feedback Delay | taught A2.1.4 |
| C12 | Real-time feedback such as a dislike | covered A8.3 What Happens When a User Hides a Video | stub A8.3.7 |
| C13 | Too many samples: stratified sampling by label and creator, 100M -> 10M | covered A2.1 Key challenge: Scale | taught A2.1.5 |
| C14 | Video features: frame subsampling (one per 60s) | covered A3.5 Video Content | stub A3.5.7 |
| C15 | Streaming data pipeline | covered A2.1 Streaming Data Pipeline | stub A2.1.2 |
| C16 | Dense vs sparse features | covered A3.2 Sparse vs Dense | taught A3.2.2 |
| C17 | Unsupervised signals | partly (see point 127) A3.4; A3.1 | taught A3.4.6 |
| C18 | Short-term and long-term preference features | covered A3.1 Three Layers; A3.4 Short-Term and Long-Term | stub A3.1.1, A3.4.3 |
| C19 | How the two-tower model represents a user and an item | covered A4.3 Architecture | taught A4.3.2 |
| C20 | Categorical -> embedding; choosing the dimension; high cardinality | covered A3.2 | taught A3.2.2-3; stub A3.2.1 |
| C21 | Unseen categorical values | covered A3.2 Rare and Unseen Categorical Values | stub A3.2.1 |
| C22 | Feature engineering per type: categorical, numeric, text, image, sequence | covered A3.2; A3.3; A3.4; A3.5 | taught A3.2-A3.5 (A3.3.1-2 stubs) |

## Points partly covered or missing in core, and what is missing

Study notes:
- 3 Clarifying questions: no question on when prediction is triggered (creation, serving, or event); cold-start ratio and p95/p99 are not asked as such; fairness and compliance constraints not listed (privacy is).
- 11 Tiered inference: escalating from a light model to a heavy one by risk or uncertainty is not described; only the fixed pre-ranking stage is.
- 21 Label quality: weak supervision plus a small high-quality calibration set is absent.
- 31 Kafka: topics, partitions, replication and exactly-once processing are not named.
- 40 Bucketizing continuous features: absent (A3.3 has log and min-max only).
- 45 Three-way pattern: an online-updated thin top layer (FTRL) over a deep model trained offline is not stated; core has partial retraining and FTRL on plain LR separately.
- 56 ScaNN: absent.
- 73 DCN v1: the original vector-weight cross layer and its rank-1 limit are not described; only the d^2 vs 2dr count is.
- 106 Early vs late fusion of segment features: absent.
- 107 Expert module and zero-filled feature mask for opt-out users: absent; A1.1 has one model with an indicator feature vs a separate model.
- 127 Clustering or topic modeling to make features: absent.
- 142 MAPE: absent.
- 145 Cross-entropy as KL minimization: absent (KL appears only for drift).
- 147 MSE as the Gaussian maximum-likelihood loss (least squares): absent.
- 153 One-sided tests: only "two-sided is the default"; when one-sided is used is not said.
- 158 The CLT as the reason large-sample tests are normal: not named.
- 159 One-sample, pooled and paired t-tests: absent; only Welch's.
- 160 Fisher's exact test: absent.
- 161 Wilcoxon signed-rank and Kruskal-Wallis: absent; Mann-Whitney is named once.
- 162 ANOVA is named once; post-hoc tests (Tukey) absent.
- 163 Chi-square for independence and homogeneity: absent; goodness of fit (SRM) is covered.
- 166 sigma vs s, Bessel's n - 1: absent.
- 167 Degrees of freedom and the t distribution's heavier tails: absent beyond "t matters at small n".
- 168 The t-test assumption list (independence, normality, equal variance): not stated as a list.
- 174 Intention-to-treat analysis in an A/B test: absent (survivorship bias is covered for training data).
- 178 Eval-set sampling (stratified by class vs weighted by interaction) and "eval must be cleaner than training": absent.
- 188 Serving topologies (single server and its single point of failure, distributed serving): absent.
- 196 Training run time and dollar cost estimate: absent; bytes per parameter and serving cost are present.
- 197 LoRA and gradient accumulation: absent.
- 198 Update cadence by scenario (ads, moderation, fraud): only this system's cadences plus the general rule.
- 199 The fastest update layer, config changes with no model change (thresholds, quotas): absent.
- 207 Label agreement with human review as a model-health monitor: absent.
- 211 Reason codes: absent.
- 214 Circuit breaker: absent.
- 215 Ownership split (model team vs platform team) and runbooks: absent.
- 216 One list of common production failures: absent; traffic spikes and backpressure absent.
- 217 Postmortems: absent beyond "keep bad model metrics for post-mortem".
- 221 Dropout as an ensemble; embedding dropout: absent.
- 222 Label smoothing; data augmentation as regularization: absent.
- 225 Privacy: hashed IDs, differential privacy, audits of features that reveal sensitive attributes, data categories with TTL: absent; consent, deletion and retention are covered.
- 236 Macro-averaging per-class metrics for a many-class classifier: absent.
- The 16 domain-outside Part 2 points: absent.

Checklist:
- C9 How to train the sentiment and popularity models used as features, and how to collect social signals: absent; what they are and how to use them is covered.
- C17 Clustering and topic modeling: absent (same as point 127).

## Statements in the notes that conflict with core (not counted)

- Tuning order: the notes tune architecture first and learning rate last; core B1.6 tunes the learning rate first.
- "We cannot use BCE for regression, because the label must be 0 or 1": core A5.4 uses BCE on a completion-rate target in [0, 1].
- "Boosting reduces both bias and variance": core A5.3 says this is wrong as a rule.
- "Adding behaviour sequences lifts CTR by 5-15%" and "data issues cause 60-70% of inconsistencies": unsourced numbers; core does not carry them.
- Embedding-dimension rule 6 x cardinality^0.25: core A3.2 uses a different rule.

## Counts

Study notes, in-domain points: 236.
- Core: covered 195, partly 29, missing 12.
- Notes (all 236): taught 98, stub 106, absent 32.
- Of the 195 points covered in core: taught 95, stub 87, absent 13.
- A cell that is taught in part (for example 61, 65, 187) counts as taught.

Study notes, domain-outside Part 2 points: 16. Core missing 16; notes absent 16.

Checklist: 22 items.
- Core: covered 20, partly 2, missing 0.
- Notes: taught 11, stub 11, absent 0. Of the 20 covered in core: taught 10, stub 10.
