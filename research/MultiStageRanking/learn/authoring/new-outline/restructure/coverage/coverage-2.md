# Coverage check, agent 2: system-design framework (F) and project deep-dive template (T)

Sources: the framework and the template quoted in M/review/R02-review-2026-09-21.md entry 46, with the
full messages recovered from the session transcript (the entry truncates both). Checked 2026-12-11
against M/core/ and M/learn/md/ as they are now. Core: C covered, P partly, M missing. Notes: T taught
(including topics whose note says "Taught for now in ..." another taught topic), S stub only, A absent.
Template points that repeat a framework point are counted once, under F.

| # | Point | Core | Core location | Notes | Notes topic |
|---|---|---|---|---|---|
| F1 | Several objectives coexist, in tiers (primary / secondary / guardrail) | C | A1.2 Signals and goals; A7.8 Metrics Strategy | T | A1.2.2 |
| F2 | Business goals: ads revenue, ROI, retention, DAU, and why they are not labels | C | A1.2 Business Objectives (metric table incl. ROI) | T | A1.2.2 |
| F3 | Engagement metrics: CTR, CVR (share, purchase, comment), dwell time | C | A1.2 table; A1.2 CTR vs CVR; A2.2 Defining Positives (comment, gift) | S | A1.2.3 (CVR stub; CTR/watch taught A1.2.1) |
| F4 | Guardrails: operational cost, latency, churn, user negative feedback, diversity / freshness / fairness | P | A1.2, A7.8 (churn, DAU); A8.7 (negative feedback as A/B guardrail); A1.2 Exposure (Gini guardrail) | T | A1.2.2 (A8.7.2 stub) |
| F5 | Why opt-in / opt-out matters (consent, privacy law, hard constraint) | C | A1.1 User Segments: Opt-in and opt-out | S | A1.1.2 |
| F6 | How to define opt-in/out users (consent flag read at request time; stale-flag failure) | C | A1.1 User Segments | S | A1.1.2 |
| F7 | Existing system: separate model vs single model with indicator for a segment | C | A1.1 User Segments table; A1.1 Q7 | S | A1.1.2 |
| F8 | Clarify scale | C | A1.1 Q2/Q3/Q6; A1.3 Scale Problem | T | A1.3.1 |
| F9 | Clarify latency budget (200-300ms) | C | A1.1 Q5; A1.3 Why Three Stages | T | A1.3.2 |
| F10 | Clarify diversity / cold start / fairness / freshness requirements | P | not in A1.1 question list; topics in A6.1, A1.2 Exposure, A4.8, A3.1 Freshness | T | A6.1.2 |
| F11 | Global / multi-market / multi-language | C | A1.1 Markets and languages | S | A1.1.2 |
| F12 | Data usage constraints (consent, deletion, retention) | C | A1.1 Opt-in; A2.1 Privacy and retention | S | A1.1.2 / A2.1.3 |
| F13 | Engagement surfaces: explore, search, following feed | C | A1.1 Surfaces table | S | A1.1.2 |
| F14 | User segments (and reporting by segment) | C | A1.1 User Segments; A7.3 Coverage by Segment | S | A1.1.2 (A7.3.2 taught) |
| F15 | Retrieval: maximize recall, two-tower | C | A4.1; A4.3 | T | A4.1.1, A4.3.2 |
| F16 | Ranking: NDCG@k, P@k, log loss, AUC; DCNv2 / DeepFM / Wukong, multi-task | C | A5.3; A5.7; A7.3-A7.5 | T | A5.3.10 (metrics A7.3.4/5 stub) |
| F17 | Re-ranking: diversity / cold start via MMR | C | A6.1, A6.3, A6.6 | T | A6.3.1 |
| F18 | Features differ for opted-out users | C | A1.1 User Segments table | S | A1.1.2 |
| F19 | User demographics | C | A3.1 Three Feature Categories | T | A3.1.2 |
| F20 | Account status: account age, followers / following | C | A3.1 Account, User x Item... table | S | A3.1.3 |
| F21 | Long-term preference | C | A3.1 Three Layers; A3.4 Short-Term and Long-Term | S | A3.1.1 |
| F22 | Short-term (session) preference: last ~10 items | C | A3.1 Three Layers; A3.4; A4.3 sequence in user tower | T | A3.4.1 |
| F23 | Item metadata: category, language, country, brand | C | A3.1 Video Features; A1.1 Markets (language) | T | A3.1.2 |
| F24 | Creator features | C | A3.1 Video Features (creator, reputation); A4.8 New Creators | T | A3.1.2 |
| F25 | Item popularity counts (clicks, views, comments) | C | A3.1 Video Features; A3.1 Real-Time Counters | T | A3.1.2 |
| F26 | Landing page of the item | M | - | A | - |
| F27 | Content: image, text, audio | C | A3.5 (audio via transcript in Video Content) | T | A3.5.2 (audio: A3.5.7 stub) |
| F28 | Interaction features: type, timestamp, result | C | A3.1 User x item; A2.1 impression record | S | A3.1.3 |
| F29 | Context / temporal: time of day, day, is_weekend, holiday | P | A3.1 Context (time of day, day of week); holiday only as drift (A2.5, A7.7) | T | A3.1.2 |
| F30 | Device | C | A3.1 Context | T | A3.1.2 |
| F31 | Real-time location | P | A3.1 note (place recommendation); A4.7 Geo channel | A | - |
| F32 | Social graph count feature ("friends who engaged") | C | A3.1 Social graph row | S | A3.1.3 |
| F33 | Graph embedding (node2vec / GNN) fed to the ranker; retrain moves space | C | A3.1 Social graph row; A4.3 sub-towers | S | A3.1.3 |
| F34 | Auxiliary model outputs (sentiment, popularity model) and their dependency risk | C | A3.1 Model outputs; Rules for model-output features | S | A3.1.3 |
| F35 | FE numeric | C | A3.3 | T | A3.3.3 |
| F36 | FE categorical | C | A3.2 | T | A3.2.2, A3.2.3 |
| F37 | FE text | C | A3.5 | T | A3.5.2 |
| F38 | FE image | C | A3.5 | T | A3.5.2 |
| F39 | FE sequence features | C | A3.4 | T | A3.4.1-A3.4.8 |
| F40 | Labels: click, comment, share, like, purchase, dwell time | C | A2.2; A1.2 table | T | A2.2.1 (A2.2.3 stub) |
| F41 | Temporal data split | C | A2.6 Temporal Split | T | A2.6.1 |
| F42 | Retrieval architecture (two-tower) | C | A4.3 Architecture | T | A4.3.2 |
| F43 | Mixed sampling: in-batch + random + hard negatives | C | A4.5 Mixed Negatives | S | A4.5.5 |
| F44 | Hard-negative mining | C | A4.5 Adding Mined Hard Negatives | T | A4.5.4 |
| F45 | InfoNCE with logQ and temperature | C | A4.4 InfoNCE, logQ, Temperature | T | A4.4.2, A4.4.4, A4.4.5 |
| F46 | Triplet loss | C | A4.4 Losses Compared; A4.5 two ways to add hard negatives | S | A4.4.8 |
| F47 | Precompute item embeddings into a vector index | C | A4.6; A3.5 precompute; A8.3 | T | A4.6.6 |
| F48 | ANN search | C | A4.6 | T | A4.6.2-A4.6.4 |
| F49 | Multiple retrieval sources: item CF, popularity, content, social | C | A4.7 Five Retrieval Sources | T | A4.7.2 |
| F50 | DCNv2 with MMoE / PLE | C | A5.3; A5.2 MMoE and PLE | S | A5.2.6 (DCNv2 A5.3.3 taught) |
| F51 | Wukong for large-scale interactions | C | A5.7 | T | A5.7.1-A5.7.7 |
| F52 | Task conflict -> MMoE | C | A5.2 Task Relationships; MMoE and PLE | S | A5.2.6 (A5.2.4 taught) |
| F53 | Sequence models: TransAct, PinnerFormer, InterFormer | C | A3.4 Short-Term and Long-Term Sequence Models | S | A3.4.3 |
| F54 | Losses BCE, CE, RMSE per head | C | A5.4 Loss of the three heads; Watch Time as Regression; B1.1 Regression Losses | T | A5.4.2 (B1.1.3 stub) |
| F55 | Composite loss: loss weights vs serving blend weights | C | A5.4 Task Weighting; A5.5 Loss vs blend weights | T | A5.4.4, A5.5.3 |
| F56 | Recency-weighted loss | C | A2.2 Defining Positives item 5 | S | A2.2.3 |
| F57 | Class-weighted loss for imbalance | C | A2.3 pos_weight; Class Weighting vs Downsampling | T | A2.3.1, A2.3.3 |
| F58 | Challenge: class imbalance | C | A2.3 | T | A2.3.1 |
| F59 | Challenge: time drift | C | A2.5 | T | A2.5.4 (A2.5.1-3 pointers) |
| F60 | Challenge: position bias | C | A2.4 Position Bias | T | A2.4.1 |
| F61 | Challenge: selection bias | C | A2.4 Selection Bias; A7.2 | T | A2.4.2 |
| F62 | Challenge: recency bias | C | A2.4 Popularity Bias, Network Effect and Recency Bias | S | A2.4.3 |
| F63 | Challenge: feedback loop | C | A2.4 Feedback Loop Trap | T | A2.4.2 |
| F64 | Challenge: cold start | C | A4.8 | T | A4.8.1-A4.8.4 |
| F65 | Challenge: overfitting | C | B1.4 | T | B1.4.1 |
| F66 | Challenge: data leakage | C | A2.6 | T | A2.6.3 |
| F67 | Evaluate by segment | C | A7.3 Coverage by Segment; A7.10 Ignoring Segments | T | A7.3.2 (A7.10.2 stub) |
| F68 | Offline: safe, cheap, fast, high bias low variance; online: risky, slow, low bias high variance | C | A7.8 Why Online Testing is Required | S | A7.8.1 |
| F69 | Retrieval metric Recall@k | C | A7.3 Core Metrics; A7.6 | T | A7.3.2 |
| F70 | Ranking metrics Precision@k, NDCG@k | C | A7.3 Precision@K, nDCG@K | S | A7.3.4, A7.3.5 |
| F71 | ROC-AUC and PR-AUC | C | A7.4 | S | A7.4.2 |
| F72 | Log loss | C | A7.5 | S | A7.5.2 |
| F73 | NE (normalized entropy) | C | A7.5 (NE, RIG); A7.6 baselines | S | A7.5.2 |
| F74 | Online: A/B testing | C | A7.8-A7.10 | S | A7.8.2 (A5.5.4 taught) |
| F75 | Model health: ANN recall | C | A8.7 Model Health; A4.10 ladder | S | A8.7.2 (A4.10.2 taught) |
| F76 | Model health: feature drift | C | A8.7 Model Health; A2.5 | S | A8.7.2 (A2.5.2 pointer) |
| F77 | Model health: feature coverage | C | A8.7 Model Health; A8.1 | S | A8.7.2 |
| F78 | Model health: predicted score distribution | C | A8.7 Model Health; A2.5 prediction drift | S | A8.7.2 |
| F79 | Model health: label agreement (calibration, label volume) | C | A8.7 Model Health | S | A8.7.2 |
| F80 | System health: latency p50 / p95 / p99 | C | A8.1 Measuring Latency; A8.7 Monitoring Latency | S | A8.1.4 |
| F81 | System health: throughput, QPS | C | A1.3 Back-of-Envelope Sizing; A8.7 | S | A1.3.6 |
| F82 | System health: operational cost | C | A8.9; A8.7 cost per request | S | A8.9.1 |
| F83 | User negative feedback: dislike, x-out, report, low rating | C | A2.2 item 4; A8.7 Model Health | S | A8.7.2 (A2.2.3 stub) |
| F84 | Offline retrain weekly / daily | C | A8.5 Retraining Schedule | T | A8.5.2 |
| F85 | Online training every few hours | C | A8.5 Feedback Delay & Online Training; Online vs Offline | T | A8.5.2 |
| F86 | Staged rollout: offline eval -> A/B -> launch, 1-10-50-100% | C | A8.4 Rollout Strategy; Model Deployment | S | A8.4.3 (A8.4.1 taught) |
| F87 | Rollback: alerting, fallback, postmortem | C | A8.4; A8.7 alerts; A8.8 fallbacks | S | A8.4.3, A8.8.1 |
| F88 | Training and serving architecture: multi-stage online inference, feature hydration, optimization | C | A8.1 Candidate Preparation, Feature hydration; A8.2; A8.6 | S | A8.1.1 (A8.1.3 taught) |
| T1 | Candidate set that changes (live rooms); training on ended items, serving only live | C | A1.1 Items with a Limited Lifetime | S | A1.1.3 |
| T2 | Why there are more items than interactions | C | A1.1 Limited Lifetime row 3 | S | A1.1.3 |
| T3 | Exposure concentration: top-1% share, Gini, creator churn risk | C | A1.2 Exposure Concentration | S | A1.2.4 |
| T4 | Guardrails: inference latency, GPU compute cost | C | A8.1; A8.9; A1.3 Fleet size | S | A8.9.1 |
| T5 | ML objective as multi-task P(click), P(watch>30s), P(like) | C | A5.2 Architecture; A5.1 | T | A5.2.1 |
| T6 | Scale constraint -> funnel narrows candidates | C | A1.3 | T | A1.3.1 |
| T7 | Latency constraint -> ANN + precomputed embeddings | C | A4.1; A4.6; A8.3 | T | A4.1.1 |
| T8 | Rich-get-richer loop -> a re-ranking stage for diversity | C | A2.4 Feedback Loop; A6.1 | T | A6.1.1 |
| T9 | Watch duration from impression start / end timestamps; impression-ignored as a negative | C | A2.1 Data Collection; A2.2 Watch Time; A2.3 impressions | S | A2.1.3 (A2.2.4 taught) |
| T10 | Comment, gift and gift value as labels (revenue signal) | C | A2.2 Defining Positives item 3 | S | A2.2.3 |
| T11 | Retrieval label: click is enough (binary) | C | A2.2 Why Different Labels Per Stage | T | A2.2.1, A2.2.4 |
| T12 | Ranking labels: is_click, watch>30s, like/comment/gift, watch duration | C | A2.2; A5.1 | T | A2.2.1 |
| T13 | Ranking negatives: shown-not-clicked (impression negatives) | C | A2.3 Ranking Training Data; A4.5 Why Not | S | A2.3.2 (A4.5.1 taught) |
| T14 | Retrieval: positives only plus in-batch negatives | C | A4.4 In-Batch Negatives | T | A4.4.3 |
| T15 | pos_weight = neg/pos in BCEWithLogitsLoss | C | A2.3 pos_weight | T | A2.3.1 |
| T16 | Time-based split prevents leakage | C | A2.6 | T | A2.6.1 |
| T17 | Retrieval goal: top-K with recall over precision; choosing K | C | A4.1 Choosing K; A5.1 | S | A4.1.3 (A4.1.1 taught) |
| T18 | Multimodal CLIP embeddings from cover and title | C | A3.5 Why CLIP for Cold-Start | T | A3.5.3 |
| T19 | Temperature controls similarity sharpness | C | A4.4 Temperature | T | A4.4.5 |
| T20 | Tower hyperparameters: layers, widths, embedding size, ReLU, dropout | C | A4.3 Architecture; B1.2; B1.4 Dropout | T | A4.3.2 |
| T21 | L2 normalization of embeddings: why, and contrastive vs BCE difference | P | A4.6 L2 Normalization (cosine = dot, FAISS) | T | A4.6.1 |
| T22 | No BatchNorm in towers; LayerNorm vs BatchNorm (batch-size dependence, train/serve mismatch) | C | A5.3 BatchNorm vs LayerNorm; B1.3 | T | A5.3.9 (B1.3.3 pointer) |
| T23 | Large batch gives more in-batch negatives; what limits batch size | C | A4.4 Batch Size for InfoNCE | T | A4.4.3 |
| T24 | Early stopping on validation metric; checkpoint selection | C | B1.4 Early Stopping | T | B1.4.4 (pointer to B1.4.1) |
| T25 | Cap positives per user | C | A2.2 Defining Positives item 6 | S | A2.2.3 |
| T26 | Gradient clipping | C | B1.3 Gradient clipping | T | B1.3.1 (B1.3.2 pointer) |
| T27 | Offline: embed items into FAISS; online: encode user, ANN top-K | C | A4.6; A8.1 | T | A4.6.6 (A8.1.1 stub) |
| T28 | Real-time counters: user and item CTR over windows | C | A3.1 Real-Time Counters | S | A3.1.5 |
| T29 | Trend features: viral spike vs sustained growth | C | A3.1 Real-Time Counters (trend ratios) | S | A3.1.5 |
| T30 | Pairwise user x streamer features ("has the user seen this creator") | C | A3.1 User x item row | S | A3.1.3 |
| T31 | Category affinity for cold start | C | A3.1 Video Features; A4.8 | T | A4.8.3 |
| T32 | Watch-time regression head: log target, standardized, MSE vs Huber | C | A5.4 Watch Time as a Regression Head; B1.1 Regression Losses | S | A5.4.3 |
| T33 | Reading RMSE in standardized log space as a multiplicative error | C | A5.4 Reading RMSE | S | A5.4.3 |
| T34 | Equal task weights and why they fail | C | A5.4 Equal weight strategy | T | A5.4.4 |
| T35 | Upsampling negatives is wrong; upsampling positives = class weighting | C | A2.3 Class Weighting vs Downsampling rule 1; Focal Loss and Upsampling | T | A2.3.3 |
| T36 | Downsampling vs class weighting: cost, data kept, calibration correction formula | C | A2.3 Class Weighting vs Downsampling; A2.3 correction | T | A2.3.3 |
| T37 | Class weighting distorts calibration; Platt / isotonic to repair | C | A2.3 point 4; A7.5 | T | A2.3.3 |
| T38 | Numeric features: standardization | C | A3.3; A5.4 Data Pipeline | T | A3.3.3 |
| T39 | Categorical embedding size rule min(64, max(4, card/2)) | C | A3.2 Embedding Dimensions | T | A3.2.3 |
| T40 | DCNv2 cross layer: element-wise product with x0, order L+1 from L layers | C | A5.3 Explicit Interactions; How Layers Build | T | A5.3.4, A5.3.5 |
| T41 | Low-rank cross weights: parameters 2 x d x r per layer, choosing r | C | A5.3 Efficiency: low-rank, layer count and rank | T | A5.3.6 |
| T42 | Cross net no activation; deep net ReLU + dropout | C | A5.3 Implicit Interactions; Cross Network | T | A5.3.4, A5.3.7 |
| T43 | Concatenate cross + deep, shared representation, per-task heads | C | A5.3 Concatenation; Multi-Task Heads | T | A5.3.8 |
| T44 | Heads emit logits; BCEWithLogitsLoss for stability | C | B1.1 Why the heads emit logits | T | B1.1.2 |
| T45 | DCNv1 vs DCNv2 (vector/scalar vs matrix) | C | A5.3 Explicit Interactions ("This matrix is what makes it v2") | T | A5.3.4 |
| T46 | Ranking inference: hydrate features for 100 candidates, forward pass, blend score, top-10 | C | A8.1 Feature hydration; A5.5 Scoring at Serving | T | A5.5.1, A8.1.3 |
| T47 | Blend weights chosen by A/B test with several arms | C | A5.5 A/B Test Structure | T | A5.5.4 |
| T48 | Loss weights normalized before weighting (running-mean normalization) | C | A5.4 Loss normalization by running mean | T | A5.4.6 |
| T49 | MMR formula and greedy loop | C | A6.3 | T | A6.3.1, A6.3.2 |
| T50 | Reading a re-ranking result where diversity does not move | C | A6.7 When Diversity Does Not Move | T | A6.7.1 |
| T51 | Online evaluation and long-term impact need live traffic | C | A7.1; A7.10 Measuring Long-Term Effects | T | A7.1.2 (A7.10.3 stub) |
| T52 | Generative retrieval / generative recommendation as alternatives | P | A4.9 (generative retrieval only) | T | A4.9.1 |
| T53 | AdamW: weight decay decoupled from the adaptive step | C | B1.5 AdamW; Why plain Adam needs the W | S | B1.5.3 |
| T54 | AdamW vs SGD: momentum and per-parameter step | C | B1.5; A5.4 AdamW vs SGD | T | B1.5.2, A5.4.8 |
| T55 | Adam betas: what beta1 and beta2 average, and why 0.9 vs 0.999 | P | B1.5 Adam (formula and defaults only) | T | B1.5.2 |
| T56 | Weight decay shrinks rarely updated rows; sparse embedding tables | C | B1.5 Adagrad, RMSProp... point 2; A5.4 | S | B1.5.4 |
| T57 | LR schedule: warmup + cosine decay | C | A5.4 Warm-up and cosine decay; B1.6 | T | A5.4.8 (B1.6.1 pointer) |
| T58 | LR schedule: ReduceLROnPlateau | M | - | A | - |
| T59 | Choosing the learning rate: grid / random / Bayesian, log scale | C | B1.6 Hyperparameter Tuning | S | B1.6.3 |
| T60 | Hyperparameter tuning on validation, not test | C | B1.6 Hyperparameter Tuning | S | B1.6.3 |
| T61 | Batch size change and the learning rate | C | B1.6 Changing the Batch Size | T | B1.6.2 |
| T62 | Iterations per epoch = rows / batch | C | B1.6 Changing the Batch Size | T | B1.6.2 |
| T63 | Ablation study | C | A5.6 ablation protocol; B1.6 one change at a time | T | A5.6.1 |
| T64 | Counting parameters: Linear(a, b) = a x b + b; embedding tables | C | B1.4 Counting Parameters | S | B1.4.5 |
| T65 | Model size vs data size (rows per ID, train-val gap) | C | B1.4 Counting Parameters | S | B1.4.5 |
| T66 | Activation functions compared: ReLU, sigmoid, tanh, GELU | C | B1.2 | T | B1.2.1 (B1.2.3 stub) |
| T67 | Dropout: inverted scaling 1/(1-p), ensemble view, tune on train-val gap | C | B1.4 Dropout | T | B1.4.2 (pointer to B1.4.1) |
| T68 | Five calls of one training iteration | C | B1.1 What the gradient is for (PyTorch) | T | B1.1.1 |
| T69 | Tags and taxonomy as interest profile; new tags via text/CLIP embedding | C | A3.1 Tags and taxonomy row | S | A3.1.3 |
| T70 | Easy negatives teach coarse, hard teach fine; need both | C | A4.5 Mixed Negatives table | S | A4.5.5 (A4.5.1 taught) |
| T71 | logQ: how p (Q) is estimated | C | A4.4 logQ (frequency over the stream, streaming estimate) | T | A4.4.4 |
| T72 | In-batch negatives too easy; symptoms that hard negatives are needed | C | A4.5 When the Model Needs Hard Negatives | S | A4.5.2 |
| T73 | In-batch never samples the long tail; uniform random negatives (mixed negative sampling) | C | A4.5 Mixed Negatives | S | A4.5.5 |
| T74 | Hard negative sources: ANN mining with rank band, top in-batch, impression negatives, rule-based | C | A4.5 Mixed Negatives (sources table); Adding Mined Hard Negatives | T | A4.5.4 (table in A4.5.5 stub) |
| T75 | False negatives at the top of the mined list: skip the top | C | A4.5 Rank band; defensible position | T | A4.5.4 |
| T76 | Curriculum: add hard negatives after the model ranks sensibly | C | A4.5 Curriculum | S | A4.5.5 |
| T77 | Too many hard negatives collapse broad recall | C | A4.5 Why Not; Cost-Benefit | T | A4.5.3 |
| T78 | Easy:hard ratio (~100:1), tuned on recall@K | C | A4.5 Mixed Negatives Ratio | S | A4.5.5 |
| T79 | One softmax vs separate triplet term with lambda and margin | C | A4.5 Two ways to add hard negatives | S | A4.5.5 |
| T80 | Mask accidental hits (positive inside its own denominator) | C | A4.5 Mask accidental hits | S | A4.5.5 |
| T81 | logQ per sampler group; none for mined negatives | C | A4.5 logQ with two samplers; No logQ on mined | S | A4.5.5 (A4.5.4 taught) |
| T82 | Retune temperature after adding hard negatives | C | A4.5 Re-tune temperature | T | A4.5.4 |
| T83 | Shared vs per-row hard negatives (shapes, cost) | C | A4.5 Shared vs per-row | T | A4.5.4 |
| T84 | InfoNCE vs sampled softmax vs BCE vs triplet: formula, knobs, pros/cons, where used | C | A4.4 Losses Compared | S | A4.4.8 |
| T85 | InfoNCE is softmax cross-entropy over sampled classes | C | A4.4 Cross-Entropy vs Contrastive; Losses Compared | T | A4.4.1 |
| T86 | Why the latency budget is ~300ms, why p99 not the mean, breakdown | P | A8.1 Latency Budget; Optimizing the Tail | S | A8.1.2, A8.1.4 (breakdown A1.3.2 taught) |
| T87 | Precision@k: formula, baseline, ceiling, pairing | C | A7.3 Precision@K; A7.6 baselines | S | A7.3.4 |
| T88 | Recall@k: baseline K/N, ceiling, label bias | C | A7.6; A7.2 | T | A7.3.2 |
| T89 | NDCG@k: discount, graded gain, no fixed baseline, zero-relevant requests | P | A7.3 nDCG@K; A7.6 | S | A7.3.5 |
| T90 | ROC-AUC: TPR/FPR, pair definition, baseline 0.5, imbalance | C | A7.4 | S | A7.4.2 |
| T91 | PR-AUC / AP: baseline = prevalence, depends on negative sampling | C | A7.4; A7.6; A2.3 point 5 | S | A7.4.2, A7.4.3 |
| T92 | Log loss baseline H(p); NE; calibration ratio | C | A7.5; A7.6 | S | A7.5.2 |
| T93 | Choose the metric from how the output is used | C | A7.4 Two Ways to Use Scores; A7.6 menu | S | A7.6.1 |
| T94 | Interpreting a recall number: vs random, vs baseline, several K, ceiling, averaging | C | A7.6; A7.7 popularity baseline; A4.1 Choosing K; A7.3 Macro vs micro | T | A7.3.2 (A7.6.2 stub) |
| T95 | Which AUC under imbalance, and report both | C | A7.4 ROC-AUC invariant / Why ROC-AUC still needed | S | A7.4.3, A7.4.4 |
| T96 | AUC vs log loss; high AUC with bad calibration -> recalibrate, no retrain | C | A7.5 | S | A7.5.1, A7.5.3 |
| T97 | NDCG@k vs AUC (top-K vs whole list) | C | A7.4 Two Ways; PR-AUC vs nDCG@K | S | A7.4.1, A7.4.5 |
| T98 | Offline up, online flat: metric mismatch (whole list, calibration, global vs per-user AUC, proxy label) | P | A7.11; A7.4; A7.5; A1.2 | T | A7.11.2 (A7.11.3 stub) |
| T99 | Offline up, online flat: biased labels, drift, skew | C | A7.11 groups A-C | T | A7.11.2 |
| T100 | Offline up, online flat: rest of system absorbs gain; A/B cannot see it | C | A7.11 Two More Reasons (D, E) | S | A7.11.3 |
| T101 | Debug low recall: slice by segment vs popularity; find the leak (index, ANN, model, K, sources) | C | A4.10 Diagnosing Low Recall | T | A4.10.2 |
| T102 | When user and item embeddings are computed; new item embedded at upload, added to index, refreshed as clicks arrive | C | A4.6 Recompute vs Retrain; A4.8; A3.5 | T | A4.6.6, A4.8.2 |
| T103 | Stage-matched negatives: retrieval easy, ranking hard | C | A4.5 Why Not: Retrieval and Ranking Need Different Negatives | T | A4.5.3 |
| T104 | Clickbait positives -> stronger positives (click + engagement, weighted) | C | A2.2 Defining Positives; A2.2 Clickbait Canary | S | A2.2.3 |
| T105 | Objective by product: ads value (pCTR x bid) vs content (watch time) | C | A1.2 CTR vs CVR, and Optimizing for Value | S | A1.2.3 |
| T106 | When online training pays; its risks and guards | C | A8.5 Online vs Offline; Partial Retraining and Online Learning | S | A8.5.4 (A8.5.2 taught) |
| T107 | Partial retraining: freeze part of the model | C | A8.5 Partial Retraining | S | A8.5.4 |
| T108 | Pre-ranking stage and candidate counts per stage | C | A4.9 Pre-Ranking; A1.3 | T | A4.9.1, A1.3.2 |
| T109 | Multimodal video features: frames, audio, cost, storage, precompute | C | A3.5 Video Content; Costs to plan for | T | A3.5.6 (A3.5.7 stub) |
| T110 | Data parallel for dense layers, model parallel for embedding tables | C | A8.6 Training at Scale | S | A8.6.1 |
| T111 | p99 per stage; tune candidates passed between stages | C | A8.1; A1.3 Why ranking passes 50 | T | A1.3.3 |
| T112 | Calibration monitoring (matters where probability feeds an auction or blend) | C | A8.7 Model Health; A1.2 value formula; A5.5 | S | A8.7.2 (A5.5.2 taught) |
| T113 | Multi-task target choice: CTR, watch time, CVR, completion rate; why ship click first | C | A1.2 metric table, single signal; A2.2 Watch Time | T | A1.2.1 |
| T114 | Classification threshold vs threshold-free metrics | C | A7.4 Why Sweep the Threshold | S | A7.4.1 |
| T115 | NDCG high while Precision@k low (precision ceiling) | C | A7.3 Precision@K ceiling; nDCG normalizing | S | A7.3.4 |

## Points partly covered or missing in core

Partly:

- F4 Guardrails. Churn, DAU, negative feedback (A2.2 item 4, A8.7) and exposure Gini (A1.2) are A/B guardrails. Latency and operational cost appear only as budgets and production monitors (A8.1, A8.7, A8.9), never as A/B guardrail metrics that block a ship. Freshness and diversity are not named as A/B guardrails.
- F10 Clarifying diversity, cold start, fairness and freshness requirements. A1.1's eight questions do not ask about them. The topics are in A6.1, A1.2 (Exposure), A4.8 and A3.1 (Freshness), but nothing says to collect them before design.
- F29 Context features. Time of day and day of week are listed (A3.1). is_weekend and holiday are not named as features; holidays appear only as a cause of drift (A2.5) or of a moved eval window (A7.7).
- F31 Real-time location. Core names it only in a one-line note about place recommendation (A3.1) and as a Geo retrieval channel (A4.7). It does not cover location as a context feature: what it adds, how fresh it must be, or its privacy constraint.
- T21 L2 normalization of embeddings. A4.6 covers why (dot product = cosine, FAISS). Core does not cover how normalization ties to temperature (bounded scores, so tau sets the sharpness) or what changes when the towers train with BCE instead of a contrastive loss.
- T52 Generative approaches. Generative retrieval is in A4.9. A generative recommender used as the ranking model (realtime and non-realtime variants) is absent. TransAct and PinnerFormer appear only as sequence encoders (A3.4).
- T55 Adam betas. B1.5 gives the formulas and the 0.9 / 0.999 defaults. It does not explain what they mean: beta averages over about 1 / (1 - beta) steps, so about 10 steps for direction and 1,000 for scale, and why that asymmetry is chosen.
- T86 The latency budget. A8.1 gives the 300ms budget ("user tolerance"), the breakdown and the case for the tail. It does not explain where the number comes from: perception thresholds, the recommendation call as one slice of the page load, and what a delay costs in engagement or revenue. It also does not say that heavy users hit the tail more often.
- T89 nDCG@k. Discount, graded gain, no fixed baseline and ceiling 1 are covered (A7.3, A7.6). Core gives no rule for requests with no relevant item, where IDCG = 0 (skip the request or score it 0). MAP@K states this rule for itself.
- T98 Offline up, online flat: metric mismatch. Whole list vs top (A7.4), calibration (A7.5) and proxy label (A7.11 group A) are covered. The global vs per-user AUC case is missing: global AUC rises because the model learns which users click more, while no single user's order improves. Per-user (grouped) AUC is not mentioned anywhere in core.

Missing:

- F26 Landing page of the item, as a feature (the page a click leads to; for ads and e-commerce).
- T58 ReduceLROnPlateau, as a learning-rate schedule (B1.6 has step, exponential, cosine and warmup only).

## Counts

- Points: 203 (88 framework, 115 project template).
- Core: 191 covered, 10 partly, 2 missing.
- Notes: 111 taught, 89 stub only, 3 absent (F26, F31, T58).
- Of the 191 points covered in core, 87 are only stubs in the notes. Most are in A1.1, A3.1.3, A3.1.5, A4.5.5, A7.3-A7.8 and A8.

Out of scope (not knowledge): interview framing and logistics (target level, background, "not presentation but discussion", "agree then pivot" script, close, "fill in [X million]", "my two questions", "answer the question asked first"); presentation order and wording ("Increase!!/Reduce!!" objective phrasing); the project's own facts and numbers (KuaiLive dataset sizes and dates, feature counts, layer sizes, dims 400/800/1200, lr 0.001 / 0.01, batch 4096, epochs, recall 0.39, AUC 0.92-0.95, P@10 0.44, NDCG 0.89, RMSE 0.67, MMR deltas, 30% positive rate, parameter totals 7M / 10.7M, the DCNv2 vs TTNN dedup difference); "difference between software and ML system design" (an interview-format point).
