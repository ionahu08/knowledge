# Tree pages: old numbers -> new numbers

Every lesson page of Sections A and B is a tree page (see `LEARNING-DESIGN.md`). A tree page numbers its
modules and topics in learning order, so the numbers changed when the page was converted. This file
holds one table per page, from the old number of the notes to the new one. Use it to read an old
number, for example in git history or in an old link.

On 2026-12-27 the section letters were swapped: A1-A9 (the recommender) became B1-B9, and B1 and B2 (the ML
fundamentals) became A1 and A2. Only the letter changed: old A5.4.2 is now B5.4.2, and old B1.6 is now A1.6.
The tables below use the old letters, except the two of that day that end the parts on C2 and on C3: they use the new ones.

Core keeps its own numbers. The Source lines of the pages, the outline in `new-outline/` and
`overview.html` use core's numbers, so they did not change. qa/, review/ and weakness/ use the older
core numbers, which `MAPPING.md` translates.

A1 was converted first. The tables for A2 to B2 come from the move tables written by their conversions
on 2026-12-11. In those tables each old module and topic maps to exactly one new number. Where an old
module or topic was split, it maps to the new place of its first part, and the note above the table
names the other part. A number that no old number maps to is new. Every page has a new root (module 1)
and a new last module, which holds the graph and the section in five sentences.

Section C pages renumbered later have their own tables at the end of this file.

Figure ids: A1's figure ids moved with their topics. The pages A2 to B2 kept their old figure ids, so
`viz-A2-1-5-downsample` sits in topic A2.5.1.

## A1 Problem clarification and system shape

A1's table lists the new numbers in page order, with the old notes number and the core module of each.

| New | Title | Old notes number | Core |
|---|---|---|---|
| A1.1 | Problem statement (the root) | new | A1.1, A1.3 |
| A1.2 | Scale and latency | A1.3 | A1.3 |
| A1.2.1 | Scoring every video | A1.3.1 | A1.3 |
| A1.2.2 | The three-stage funnel | A1.3.2 (first half) | A1.3 |
| A1.2.3 | Latency budget | A1.3.2 (second half) | A1.3, A8.1 |
| A1.2.4 | Re-ranking rules | A1.3.3 | A1.3, A6 |
| A1.2.5 | Eligibility filters | A1.3.4 | A1.3 |
| A1.2.6 | Online, nearline and offline | A1.3.5 | A1.3 |
| A1.2.7 | Capacity estimates | A1.3.6 | A1.3 |
| A1.3 | Objectives and metrics | A1.2 | A1.2 |
| A1.3.1 | Feedback signals | A1.2.1 (first half) | A1.2 |
| A1.3.2 | Choosing the signals | A1.2.1 (second half) | A1.2 |
| A1.3.3 | Labels and goals | A1.2.2 (first half) | A1.2 |
| A1.3.4 | Offline evaluation and the A/B test | A1.2.2 (second half) | A1.2, A5.5 |
| A1.3.5 | Creator exposure | A1.2.4 | A1.2 |
| A1.3.6 | Value per impression | A1.2.3 | A1.2 |
| A1.3.7 | Ad auctions | new (core had no topic in the notes) | A1.2 |
| A1.4 | Requirements | A1.1 | A1.1 |
| A1.4.1 | Requirements that shape the funnel | A1.1.1 (questions 1-8) | A1.1 |
| A1.4.2 | Consent, markets and surfaces | A1.1.2 | A1.1 |
| A1.4.3 | Requirements that add rules | A1.1.1 (questions 9-14) | A1.1 |
| A1.4.4 | Expiring items | A1.1.3 | A1.1 |
| A1.5 | Baselines | A1.4 | A1.4 |
| A1.5.1 | The baseline ladder | A1.4.1 | A1.4 |
| A1.6 | Connections and summary (graph, five sentences) | new | none |

Figure ids moved with their topics, for example `viz-A1-3-2-funnel` became `viz-A1-2-2-funnel`.
Two wording fixes inside figures: the consent figure says "the user" in place of a gendered pronoun, and
the ladder figure ends at DCNv2 alone.

The other pages' references to A1 were renumbered by this table: 74 references in 20 files under
`learn/md/`. Their Source lines cite core, so they did not change.

The outline file `learn/authoring/new-outline/A1.md` still lists core's four modules. It was left as it
is, because it describes core A1 and the outline pipeline and `overview.html` read it.

## A2 Training data and labels

Old A2.1 was split. Its topics A2.1.1 to A2.1.4 form the branch A2.2 Data collection, and A2.1.5 moved
to A2.5.1. Old A2.1.1's production table moved to the root A2.1; the rest of that topic is A2.2.1. Old
A2.3 (class imbalance) became A2.5, after the bias branch, and old A2.5 (drift) became A2.7, after
offline-online consistency. New: the root A2.1 and the summary A2.8.

| Old | Old title | New | New title |
|---|---|---|---|
| A2.1 | Raw data, collection and sampling | A2.2 | Data collection |
| A2.1.1 | Sources and pipeline | A2.2.1 | Sources and pipeline |
| A2.1.2 | Streaming data pipeline | A2.2.4 | Streaming data pipeline |
| A2.1.3 | Data collection: what to log, and how labels are joined | A2.2.2 | Impression logs and the label join |
| A2.1.4 | Label delay and the collection window | A2.2.3 | Label delay and the collection window |
| A2.1.5 | Stratified sampling and two click rates | A2.5.1 | Stratified sampling and two click rates |
| A2.2 | Labels | A2.3 | Labels |
| A2.2.1 | Different labels per stage | A2.3.1 | Labels per stage |
| A2.2.2 | Explicit vs implicit feedback, and graded labels | A2.3.2 | Explicit and implicit feedback, and graded labels |
| A2.2.3 | Defining positives and explicit negatives | A2.3.3 | Positives, explicit negatives and sample weights |
| A2.2.4 | Retrieval positives and negatives | A2.3.4 | Retrieval positives and negatives |
| A2.2.5 | Watch time: raw duration vs completion rate | A2.3.5 | Watch time: raw duration and completion rate |
| A2.2.6 | Watch time is the clickbait alarm | A2.3.6 | The clickbait alarm |
| A2.2.7 | Human labels and label quality | A2.3.7 | Human labels and label quality |
| A2.3 | Class imbalance | A2.5 | Sampling and class imbalance |
| A2.3.1 | Imbalanced labels: pos_weight | A2.5.2 | Imbalanced labels: pos_weight |
| A2.3.2 | Negative sampling for ranking training data | A2.5.3 | Negative sampling for ranking training data |
| A2.3.3 | Class weighting vs downsampling: which and when | A2.5.4 | Class weighting vs downsampling |
| A2.4 | Bias in logged data | A2.4 | Bias in logged data |
| A2.4.1 | Position bias | A2.4.1 | Position bias |
| A2.4.2 | Selection bias and the feedback loop | A2.4.2 | Selection bias and the feedback loop |
| A2.4.3 | Popularity bias, network effect and recency bias | A2.4.3 | Popularity bias, network effect and recency bias |
| A2.4.4 | Exploration traffic: serving, policies, cost and logging | A2.4.4 | Exploration traffic |
| A2.5 | Drift | A2.7 | Drift |
| A2.5.1 | Kinds of drift | A2.7.1 | Kinds of drift |
| A2.5.2 | Detecting drift and telling the kinds apart | A2.7.2 | Detecting drift and telling the kinds apart |
| A2.5.3 | Handling drift | A2.7.3 | Handling drift |
| A2.5.4 | Concept drift vs overfitting | A2.7.4 | Concept drift vs overfitting |
| A2.6 | Offline-online consistency: splits, leakage and skew | A2.6 | Offline-online consistency |
| A2.6.1 | Temporal split | A2.6.1 | Temporal split |
| A2.6.2 | Rolling (walk-forward) validation instead of k-fold | A2.6.2 | Rolling (walk-forward) validation |
| A2.6.3 | Three typical leakage cases | A2.6.3 | Three typical leakage cases |
| A2.6.4 | Point-in-time correctness: the fix | A2.6.4 | Point-in-time correctness |
| A2.6.5 | Training-serving skew | A2.6.5 | Training-serving skew |
| A2.6.6 | Sample vs population | A2.6.6 | Sample vs population |

## A3 Feature engineering

No topic was split or merged. Sequence features (old A3.4) now come after content encoders and became
A3.6. Topics were also reordered inside every branch. New: the root A3.1 and the summary A3.7.

| Old | Old title | New | New title |
|---|---|---|---|
| A3.1 | Feature categories | A3.2 | Feature groups |
| A3.1.1 | Three layers of personalization | A3.2.2 | Three layers of personalization |
| A3.1.2 | Feature categories and importance | A3.2.1 | Feature groups and importance |
| A3.1.3 | Account, user x item, tag, social and model-output features | A3.2.5 | Account, user x item, tag, social and model-output features |
| A3.1.4 | Freshness features | A3.2.4 | Freshness features |
| A3.1.5 | Real-time counters and trend features | A3.2.3 | Real-time counters and trend features |
| A3.2 | Categorical features: one-hot, sparse and dense, embeddings | A3.3 | Categorical features |
| A3.2.1 | One-hot encoding vs embeddings | A3.3.2 | One-hot encoding vs embeddings |
| A3.2.2 | Sparse vs dense | A3.3.3 | Sparse vs dense |
| A3.2.3 | Embedding size for categorical features | A3.3.1 | Embedding size for categorical features |
| A3.3 | Numeric features: scaling and missing values | A3.4 | Numeric features |
| A3.3.1 | Log scaling for power-law features | A3.4.2 | Log scaling for power-law features |
| A3.3.2 | Min-max scaling for bounded features | A3.4.3 | Min-max scaling for bounded features |
| A3.3.3 | Choosing a scaling, and ending in a common range | A3.4.1 | Scaling to a common range |
| A3.3.4 | Missing feature values | A3.4.4 | Missing feature values |
| A3.4 | Sequence features: watch history with a transformer | A3.6 | Sequence features |
| A3.4.1 | The problem, and what ships today | A3.6.1 | Watch history as a fixed-size input |
| A3.4.2 | Pooling, attention pooling and transformer compared | A3.6.2 | Pooling, attention pooling and transformer compared |
| A3.4.3 | Short-term and long-term sequence models in industry | A3.6.7 | Short-term and long-term sequence models in industry |
| A3.4.4 | Target attention (DIN): history weighted by the candidate | A3.6.8 | Target attention (DIN) |
| A3.4.5 | The locked transformer design | A3.6.3 | The locked transformer design |
| A3.4.6 | Training: pretrain, then freeze | A3.6.4 | Pretraining and freezing |
| A3.4.7 | The frozen encoder and the retrained item tower | A3.6.5 | The frozen encoder and the retrained item tower |
| A3.4.8 | Integration and serving cost | A3.6.6 | Integration and serving cost |
| A3.5 | Text, image and video: pre-trained encoders | A3.5 | Content encoders |
| A3.5.1 | Why content encoders matter here | A3.5.1 | Content features for new videos |
| A3.5.2 | BERT, ResNet-50 and CLIP compared | A3.5.2 | BERT, ResNet-50 and CLIP compared |
| A3.5.3 | Why CLIP for cold start | A3.5.4 | CLIP for cold start |
| A3.5.4 | When to use each encoder | A3.5.5 | Choosing a content encoder |
| A3.5.5 | Integration: projection and offline precompute | A3.5.3 | Projection and offline precompute |
| A3.5.6 | Costs and what to measure | A3.5.6 | Encoder costs and measurement |
| A3.5.7 | Video content: frames over time | A3.5.7 | Video frames over time |

## A4 Modeling: retrieval

No topic was split or merged. Old modules were merged: A4.1 + A4.6 -> A4.2, and A4.4 + A4.5 -> A4.5. Old
module A4.9 had one topic, and it became topic A4.4.5, so the table maps both A4.9 and A4.9.1 to A4.4.5.
New: the root A4.1 and the summary A4.9.

| Old | Old title | New | New title |
|---|---|---|---|
| A4.1 | Why retrieval exists and its budget | A4.2 | Vector search |
| A4.1.1 | Why exact search is impossible | A4.2.1 | Exact and approximate search |
| A4.1.2 | Where the latency goes | A4.2.7 | Retrieval latency |
| A4.1.3 | Choosing K: why 100, not 50 or 300 | A4.2.8 | Choosing K |
| A4.2 | Collaborative filtering | A4.3 | Collaborative filtering |
| A4.2.1 | CF is a principle, IDs are addresses, and two-tower is one implementation | A4.3.1 | The CF principle |
| A4.2.2 | User-based CF: does not scale | A4.3.2 | User-based CF |
| A4.2.3 | Item-based CF: scales | A4.3.3 | Item-based CF |
| A4.2.4 | Matrix factorization, and why it lost | A4.3.4 | Matrix factorization |
| A4.2.5 | Stability dynamics: the rule behind all four | A4.3.5 | Staleness and the refresh cycle |
| A4.3 | The two-tower model | A4.4 | The two-tower model |
| A4.3.1 | The two-tower model: what it adds and what it costs | A4.4.2 | Trade-offs against MF |
| A4.3.2 | Architecture | A4.4.1 | Two-tower architecture |
| A4.3.3 | Representing watch history in the user tower | A4.4.3 | Watch history input |
| A4.3.4 | Feature crossing inside a two-tower model | A4.4.4 | Feature crossing |
| A4.3.5 | Content and social sub-towers in the item tower | A4.4.7 | Content and social sub-towers |
| A4.4 | Training the two-tower model: InfoNCE | A4.5 | Training |
| A4.4.1 | Why contrastive loss and not cross-entropy | A4.5.1 | Contrastive loss |
| A4.4.2 | The InfoNCE loss | A4.5.2 | The InfoNCE loss |
| A4.4.3 | In-batch negatives and batch size | A4.5.3 | In-batch negatives |
| A4.4.4 | Popularity bias and the logQ correction | A4.5.4 | The logQ correction |
| A4.4.5 | Temperature | A4.5.5 | Temperature |
| A4.4.6 | Why temperature must be tuned in InfoNCE | A4.5.6 | Tuning the temperature |
| A4.4.7 | Temperature or learning rate: which to adjust | A4.5.7 | Temperature or learning rate |
| A4.4.8 | InfoNCE, sampled softmax, BCE and triplet loss compared | A4.5.8 | Loss functions compared |
| A4.5 | Negatives: in-batch, random and hard | A4.5 | Training |
| A4.5.1 | Hard negatives: a small mixture, not all-in | A4.5.13 | Kinds of negatives |
| A4.5.2 | When the model needs hard negatives | A4.8.4 | Hard negatives as a fix |
| A4.5.3 | Why hard negatives alone fail | A4.5.9 | Hard negatives |
| A4.5.4 | Hard negative mechanics | A4.5.10 | Mining hard negatives |
| A4.5.5 | Mixed negatives: in-batch, random and hard in one setup | A4.5.11 | Mixed negatives |
| A4.5.6 | False negatives, temperature, and what to watch | A4.5.12 | False negatives |
| A4.6 | ANN index and serving | A4.2 | Vector search |
| A4.6.1 | Similarity metric and normalization | A4.2.2 | Similarity and normalization |
| A4.6.2 | IVF: nlist and nprobe | A4.2.3 | IVF: nlist and nprobe |
| A4.6.3 | nlist above the sqrt(N) guidance | A4.2.6 | Sizing nlist |
| A4.6.4 | Choosing the index type | A4.2.4 | Index types |
| A4.6.5 | Index sizing and memory | A4.2.5 | Index memory |
| A4.6.6 | Recompute vs retrain, and the index rebuild | A4.4.6 | Recompute, retrain and rebuild |
| A4.7 | Multiple retrieval sources | A4.6 | Multiple sources |
| A4.7.1 | Why one source is not enough | A4.6.1 | Blending sources |
| A4.7.2 | The five sources and what each needs | A4.6.2 | The five sources |
| A4.7.3 | Quota merge vs score fusion | A4.6.3 | Quota merge and score fusion |
| A4.7.4 | Deduplication and source failure | A4.6.4 | Deduplication and failure |
| A4.7.5 | Blend weights and segment-dependent weights | A4.6.5 | Blend weights |
| A4.8 | Cold start: new users, videos and creators | A4.7 | Cold start |
| A4.8.1 | Cold start: which sources are alive | A4.7.1 | Live and dead sources |
| A4.8.2 | What a weak embedding for a new item means | A4.7.2 | Weak embeddings |
| A4.8.3 | Ramping new videos and new users | A4.7.3 | Ramping new videos and users |
| A4.8.4 | New creators | A4.7.4 | New creators |
| A4.9 | Retrieval architectures beyond two-tower | A4.4.5 | Designs beyond two-tower |
| A4.9.1 | Alternatives and the pre-ranking stage | A4.4.5 | Designs beyond two-tower |
| A4.10 | Debugging low recall | A4.8 | Debugging low recall |
| A4.10.1 | CTR drop after an index rebuild | A4.8.1 | CTR drop after a rebuild |
| A4.10.2 | Diagnosing low recall: the measurement ladder | A4.8.2 | The measurement ladder |
| A4.10.3 | Fixes when recall is genuinely too low | A4.8.3 | Fixes for low recall |

## A5 Modeling: ranking

No topic was split or merged. Ranking architecture (A5.3) now comes before multi-task learning (old
A5.2, now A5.4), and its topics were reordered. New: the root A5.1 and the summary A5.9.

| Old | Old title | New | New title |
|---|---|---|---|
| A5.1 | The ranking problem | A5.2 | Role of the ranker |
| A5.1.1 | The job: from recall to precision | A5.2.2 | Recall and precision |
| A5.1.2 | Click, watch time and engagement | A5.2.1 | Click, watch time and engagement |
| A5.1.3 | Why the two-tower model is not the ranker | A5.2.3 | Limits of the two-tower model |
| A5.2 | Multi-task structure and task conflict | A5.4 | Multi-task learning |
| A5.2.1 | One model, three heads | A5.4.1 | Multi-task heads |
| A5.2.2 | Alternatives to multi-task heads | A5.4.2 | Alternatives to multi-task heads |
| A5.2.3 | Learning-to-rank losses: pointwise, pairwise, listwise | A5.4.3 | Learning-to-rank losses |
| A5.2.4 | Positive and negative transfer | A5.4.4 | Positive and negative transfer |
| A5.2.5 | Detecting negative transfer | A5.4.5 | Detecting negative transfer |
| A5.2.6 | MMoE and PLE: how they work | A5.4.6 | MMoE and PLE |
| A5.3 | Ranking architecture: DCNv2 and alternatives | A5.3 | Ranking architecture |
| A5.3.1 | Model families: LR, trees, random forest, GBDT and neural networks | A5.3.8 | Model families |
| A5.3.2 | Wide and Deep | A5.3.9 | Wide and Deep |
| A5.3.3 | DCNv2 overview | A5.3.1 | DCNv2 overview |
| A5.3.4 | The cross network | A5.3.2 | Cross network |
| A5.3.5 | How layers build higher-order interactions | A5.3.4 | Interaction order |
| A5.3.6 | Low-rank factorization of the cross weights | A5.3.3 | Low-rank cross weights |
| A5.3.7 | The deep network | A5.3.5 | Deep network |
| A5.3.8 | Combining the paths and sharing the heads | A5.3.7 | Path combination and shared heads |
| A5.3.9 | Normalization: BatchNorm, not LayerNorm | A5.3.6 | Normalization |
| A5.3.10 | Choosing an architecture: DCNv2 vs alternatives | A5.3.10 | Architecture choice |
| A5.4 | Training the ranker: losses, task weights and settings | A5.5 | Training |
| A5.4.1 | Inputs and the forward pass | A5.5.1 | Inputs and the forward pass |
| A5.4.2 | The total loss, and why watch time is not regressed in seconds | A5.5.4 | Total loss |
| A5.4.3 | Watch time as a regression head | A5.5.5 | Watch-time regression |
| A5.4.4 | Task loss weights for three heads | A5.5.2 | Task loss weights |
| A5.4.5 | Over-weighting, retuning, and the order to try strategies | A5.5.3 | Over-weighting and retuning |
| A5.4.6 | Weighting at many heads | A5.5.6 | Weighting at many heads |
| A5.4.7 | Temperature does not balance tasks | A5.5.7 | Temperature and task balance |
| A5.4.8 | The ranker's training settings | A5.5.8 | Training settings |
| A5.5 | Serving: from three heads to one order | A5.6 | Score blending |
| A5.5.1 | Score compositing | A5.6.1 | Score compositing |
| A5.5.2 | Calibration before the blend | A5.6.2 | Calibration |
| A5.5.3 | Choosing the blend weights, and how they differ from loss weights | A5.6.3 | Blend weights |
| A5.5.4 | Tuning blend weights by A/B test | A5.6.4 | Blend-weight A/B tests |
| A5.6 | Debugging the ranker | A5.7 | Debugging |
| A5.6.1 | Performance drop after a retrain: ablation | A5.7.1 | Path ablation |
| A5.6.2 | The ranker debugging ladder: measure before ablating | A5.7.2 | Debugging ladder |
| A5.7 | Scaling the ranker: Wukong | A5.8 | Scaling |
| A5.7.1 | Scaling laws | A5.8.1 | Scaling laws |
| A5.7.2 | Sparse vs dense scaling | A5.8.2 | Sparse and dense scaling |
| A5.7.3 | Why existing interaction architectures stop scaling | A5.8.3 | Limits of interaction architectures |
| A5.7.4 | Architecture: the interaction layer | A5.8.4 | Wukong interaction layer |
| A5.7.5 | Optimized FM and the attentive projection | A5.8.5 | Optimized FM and the attentive projection |
| A5.7.6 | Why the order doubles | A5.8.6 | Order doubling |
| A5.7.7 | Why it works, and scaling up and down | A5.8.7 | Scaling up and down |

## A6 Modeling: re-ranking

No topic was split or merged. Business rules (old A6.6) now come before diversity metrics: they became
A6.5, and diversity metrics (old A6.4) became A6.6. Old A6.2.5 moved to A6.2.4. New: the root A6.1 and
the summary A6.10.

| Old | Old title | New | New title |
|---|---|---|---|
| A6.1 | Why a re-ranking stage exists | A6.2 | Set-level objectives |
| A6.1.1 | Where the stage sits | A6.2.1 | The last stage |
| A6.1.2 | Set-level objectives a pointwise scorer cannot express | A6.2.2 | Pointwise scoring |
| A6.1.3 | Why more capacity, better labels or a diversity feature do not fix it | A6.2.3 | Fixes inside ranking |
| A6.2 | What re-ranking does: selection, then ordering | A6.3 | Selection and ordering |
| A6.2.1 | Stage attribution: which stage does what | A6.3.1 | Stage attribution |
| A6.2.2 | Selection, not sorting | A6.3.2 | Subset selection |
| A6.2.3 | How big the pool should be | A6.3.3 | Pool size |
| A6.2.4 | When the ordering matters | A6.3.4 | The ordering step |
| A6.2.5 | Why re-ranking is a separate box | A6.2.4 | A separate stage |
| A6.3 | The MMR algorithm | A6.4 | The MMR algorithm |
| A6.3.1 | The trade-off and the formula | A6.4.1 | The MMR formula |
| A6.3.2 | The greedy procedure, worked | A6.4.2 | Greedy selection |
| A6.3.3 | Candidates get harder to admit as the slate fills | A6.4.3 | Waiting candidates |
| A6.3.4 | Why max and not mean | A6.4.4 | Max versus mean |
| A6.3.5 | What greedy MMR buys and what it costs | A6.4.5 | Greedy and exhaustive search |
| A6.3.6 | MMR vs learned re-ranking | A6.4.6 | Learned re-ranking |
| A6.4 | Measuring diversity | A6.6 | Diversity metrics |
| A6.4.1 | What a re-ranking experiment measures | A6.6.1 | The re-ranking experiment |
| A6.4.2 | Shannon entropy: what it measures | A6.6.2 | Shannon entropy |
| A6.4.3 | Reading an entropy number: ceiling first, then control | A6.6.3 | Reading an entropy number |
| A6.4.4 | Creator diversity, and what it is blind to | A6.6.4 | Creator diversity |
| A6.4.5 | Intra-list similarity | A6.6.5 | Intra-list similarity |
| A6.4.6 | MMR and entropy: the lever and the gauge | A6.6.6 | Lever and gauge |
| A6.5 | Tuning alpha and reading the A/B test | A6.7 | Testing and tuning |
| A6.5.1 | The A/B result: report both halves | A6.7.1 | The A/B result |
| A6.5.2 | Metric hierarchy: defending a CTR drop | A6.7.2 | Metric hierarchy |
| A6.5.3 | The alpha sweep | A6.7.3 | The alpha sweep |
| A6.5.4 | Diversity is an instrument, not a goal | A6.7.4 | Instrumental metrics |
| A6.6 | Business constraints: nudge or guarantee | A6.5 | Business rules |
| A6.6.1 | A score adjustment cannot deliver a guarantee | A6.5.1 | Nudges and guarantees |
| A6.6.2 | Ads, moderation, new creators and ordering rules | A6.5.2 | Ads, moderation, new creators and ordering rules |
| A6.7 | Debugging re-ranking | A6.8 | Debugging |
| A6.7.1 | Diversity does not move: four causes | A6.8.1 | Flat diversity |
| A6.7.2 | The degenerate case: a pool of near-duplicates | A6.8.2 | Near-duplicate pools |
| A6.7.3 | When a tuned constant stops working | A6.8.3 | Tuned constants |
| A6.8 | Cross-domain transfer | A6.9 | Other domains |
| A6.8.1 | The set-level failure in other domains | A6.9.1 | The set-level failure in other domains |
| A6.8.2 | MMR in other domains, and the RAG case | A6.9.2 | MMR in other domains |
| A6.8.3 | The diversity metrics in e-commerce search | A6.9.3 | Metrics in e-commerce search |

## A7 Evaluation: offline and online

No topic was split or merged, but old modules were merged and split: A7.1.1, A7.1.2 + A7.2.2, A7.2.3 ->
A7.2; A7.4 + A7.5 -> A7.4; A7.6 + A7.7 with A7.2.1 and A7.1.4 -> A7.5; A7.9 + A7.10 -> A7.7; A7.11 +
A7.1.3 -> A7.8. A split old module maps to the branch that holds its first topic, so old A7.2 maps to
A7.5, because old A7.2.1 became A7.5.1. New: the root A7.1 and the summary A7.9.

| Old | Old title | New | New title |
|---|---|---|---|
| A7.1 | Why offline good does not mean online good | A7.2 | Offline and online |
| A7.1.1 | Offline, online, production: the terms | A7.2.1 | Offline, online and production data |
| A7.1.2 | Two different problems | A7.2.2 | The offline and online problems |
| A7.1.3 | The reasons for the gap | A7.8.2 | Reasons for the gap |
| A7.1.4 | What offline can answer, and what is central | A7.5.7 | Offline evaluation as a filter |
| A7.2 | The offline eval set and missing labels | A7.5 | Offline reporting |
| A7.2.1 | Three decisions before any metric | A7.5.1 | The offline eval set |
| A7.2.2 | The missing-label problem | A7.2.3 | The missing-label problem |
| A7.2.3 | Remedies: accept the ceiling, IPW, exploration | A7.2.4 | Remedies for missing labels |
| A7.3 | Ranking metrics | A7.3 | Ranking metrics |
| A7.3.1 | What each metric reads | A7.3.1 | Set, order and value metrics |
| A7.3.2 | Recall@K and reporting by segment | A7.3.2 | Recall@K by segment |
| A7.3.3 | Coverage by segment, TTNN alone vs blended | A7.3.3 | Retrieval sources by segment |
| A7.3.4 | Precision@K, ceilings and averaging | A7.3.4 | Precision@K, ceilings and averaging |
| A7.3.5 | nDCG@K and MRR | A7.3.5 | nDCG@K and MRR |
| A7.4 | Classification metrics | A7.4 | Classification metrics and calibration |
| A7.4.1 | Two ways to use a model's scores, and why sweep | A7.4.1 | Fixed slots and score cutoffs |
| A7.4.2 | ROC-AUC vs PR-AUC: one denominator | A7.4.2 | ROC-AUC and PR-AUC |
| A7.4.3 | Class balance and the downsampling trap | A7.4.3 | Class balance and downsampling |
| A7.4.4 | Why ROC-AUC is still needed | A7.4.4 | ROC-AUC beside PR-AUC, and per-user AUC |
| A7.4.5 | PR-AUC vs nDCG@K | A7.4.5 | PR-AUC beside nDCG@K |
| A7.5 | Calibration and log loss | A7.4 | Classification metrics and calibration |
| A7.5.1 | Why rank metrics cannot see calibration | A7.4.6 | Calibration |
| A7.5.2 | Log loss, RIG and the calibration diagnostics | A7.4.7 | Log loss, RIG and the calibration diagnostics |
| A7.5.3 | How to calibrate a head | A7.4.8 | Platt scaling and isotonic regression |
| A7.6 | The metric menu per stage, with baselines | A7.5 | Offline reporting |
| A7.6.1 | Which metrics each stage reports | A7.5.3 | Metrics per stage |
| A7.6.2 | Random baselines and ceilings for each metric | A7.5.4 | Random baselines and ceilings |
| A7.7 | Making offline numbers trustworthy | A7.5 | Offline reporting |
| A7.7.1 | Popularity baseline and catalog coverage | A7.5.5 | Popularity baseline and catalog coverage |
| A7.7.2 | Offline significance: small variance, large bias | A7.5.6 | Offline significance |
| A7.7.3 | Debugging a metric that moved with no model change | A7.5.2 | Debugging a metric change |
| A7.8 | A/B experiment design | A7.6 | A/B test design |
| A7.8.1 | Offline bias vs online variance | A7.6.1 | Offline bias and online variance |
| A7.8.2 | Hypothesis and variants | A7.6.2 | Hypothesis and variants |
| A7.8.3 | Metric tiers: primary, guardrail, business | A7.6.3 | Metric tiers |
| A7.8.4 | Why the test still runs two weeks | A7.6.4 | Test duration |
| A7.8.5 | Experiment phases | A7.6.5 | Experiment phases |
| A7.9 | Validity checks | A7.7 | Validity and decision |
| A7.9.1 | Four validity checks, and which ones stay silent | A7.7.1 | Validity checks |
| A7.9.2 | Randomization unit and analysis unit | A7.7.2 | Randomization unit and analysis unit |
| A7.9.3 | Sample ratio mismatch and the A/A test | A7.7.3 | Sample ratio mismatch and the A/A test |
| A7.9.4 | Interference between arms | A7.7.4 | Interference between arms |
| A7.10 | Analysis and decision | A7.7 | Validity and decision |
| A7.10.1 | Reading a result and deciding | A7.7.5 | The ship decision |
| A7.10.2 | Pitfalls: confounding, segments, bad data | A7.7.6 | Confounding, segments and bad data |
| A7.10.3 | Long-term effects: holdbacks, surrogates, novelty and cohorts | A7.7.7 | Long-term effects |
| A7.11 | Offline up, online flat: the full checklist | A7.8 | The offline-online gap |
| A7.11.1 | Offline-online correlation | A7.8.1 | Offline-online correlation |
| A7.11.2 | Putting it together: the checklist and a worked case | A7.8.3 | The gap checklist |
| A7.11.3 | Two more reasons offline gains vanish online | A7.8.4 | Gains lost outside the model |

## A8 Deployment and operations

No topic was split or merged. Old modules were merged: A8.1 + A8.2 -> A8.2 Latency, A8.5 + A8.6 -> A8.5
Retraining, and A8.7 + A8.8 -> A8.6 Monitoring and recovery. Old A8.3, A8.4 and A8.9 became A8.3, A8.4
and A8.7. New: the root A8.1 and the summary A8.8.

| Old | Old title | New | New title |
|---|---|---|---|
| A8.1 | The request path and the latency budget | A8.2 | Latency |
| A8.1.1 | The request path | A8.2.1 | Request path |
| A8.1.2 | The 300ms end-to-end budget | A8.2.2 | End-to-end latency budget |
| A8.1.3 | The ranker's 100ms budget | A8.2.3 | Ranker latency budget |
| A8.1.4 | Percentiles and the tail | A8.2.4 | Percentiles and tail latency |
| A8.1.5 | Latency by user segment | A8.2.5 | Latency by user segment |
| A8.2 | Making the system faster | A8.2 | Latency |
| A8.2.1 | The four ways to make anything faster | A8.2.6 | Kinds of latency fix |
| A8.2.2 | Retrieval optimisations, and why cutting K is the wrong lever | A8.2.7 | Retrieval optimizations |
| A8.2.3 | Ranking optimisations: profiling, smaller networks, quantization, GPU batching | A8.2.8 | Ranker optimizations |
| A8.2.4 | Degrading at the tail | A8.2.9 | Graceful degradation |
| A8.3 | Caching and pre-computation | A8.3 | Caching |
| A8.3.1 | Why cache, and the rule that sorts everything | A8.3.1 | Cacheability |
| A8.3.2 | What is cached | A8.3.2 | Cached objects |
| A8.3.3 | TTLs, invalidation and refresh cadence by input | A8.3.3 | TTLs, invalidation and refresh cadence |
| A8.3.4 | Tiered caching | A8.3.4 | Tiered caching |
| A8.3.5 | How caching fails | A8.3.5 | Cache failure modes |
| A8.3.6 | Cache health monitoring | A8.3.6 | Cache health monitoring |
| A8.3.7 | What happens when a user hides or dislikes a video | A8.3.7 | Hides and dislikes |
| A8.4 | Releasing a model | A8.4 | Model release |
| A8.4.1 | Release checklist: from training to release day | A8.4.1 | Release checklist |
| A8.4.2 | Train -> publish -> serve: the model registry | A8.4.2 | Model registry |
| A8.4.3 | Canary, gradual rollout and rollback | A8.4.3 | Canary, gradual rollout and rollback |
| A8.4.4 | After launch: monitoring and upkeep | A8.4.4 | Post-launch monitoring and upkeep |
| A8.5 | Retraining schedule | A8.5 | Retraining |
| A8.5.1 | Retrain cadence per stage | A8.5.1 | Retrain cadence |
| A8.5.2 | Online vs offline retraining | A8.5.2 | Online and offline retraining |
| A8.5.3 | What a retrieval retrain actually involves | A8.5.3 | Retrieval retrain cycle |
| A8.5.4 | Partial retraining and when online learning is worth it | A8.5.4 | Partial retraining and online learning |
| A8.6 | Training infrastructure | A8.5 | Retraining |
| A8.6.1 | Training at scale: data and model parallelism | A8.5.5 | Data and model parallelism |
| A8.6.2 | CPU vs GPU, synchronous vs asynchronous training, parameter servers | A8.5.6 | Training hardware and parameter servers |
| A8.7 | Monitoring and alerting | A8.6 | Monitoring and recovery |
| A8.7.1 | Three views of system health | A8.6.1 | Three views of system health |
| A8.7.2 | Model health: calibration, feature coverage and negative feedback | A8.6.2 | Model health |
| A8.7.3 | Dashboards and thresholds | A8.6.3 | Dashboards and thresholds |
| A8.7.4 | Alert severity and alert fatigue | A8.6.4 | Alert severity and alert fatigue |
| A8.7.5 | Triage when latency spikes | A8.6.5 | Latency triage |
| A8.7.6 | Silent failures: damage that improves the dashboard | A8.6.6 | Silent failures |
| A8.8 | Disaster recovery | A8.6 | Monitoring and recovery |
| A8.8.1 | Fallback scenarios | A8.6.7 | Fallback scenarios |
| A8.8.2 | Principles for fallbacks | A8.6.8 | Fallback principles |
| A8.9 | Cost | A8.7 | Cost |
| A8.9.1 | The bill for 10M DAU, and where it goes | A8.7.1 | Cost breakdown |

## A9 The system as a whole

Old A9.1 became two branches: A9.2 (old A9.1.1 and A9.1.2) and the new A9.3 Coupling across retrains
(old A9.1.3 and A9.1.4). The table maps A9.1 to A9.2, the branch with its first part. Old A9.1.3 was
split into A9.3.1 Training feedback loop and the new A9.3.2 Shared representations; the table maps it to
A9.3.1. New: the root A9.1, A9.3, A9.3.2 and the summary A9.6.

| Old | Old title | New | New title |
|---|---|---|---|
| A9.1 | How the stages work together | A9.2 | The request path |
| A9.1.1 | Information flow through the pipeline | A9.2.1 | Information flow |
| A9.1.2 | Retrieval sets the ceiling | A9.2.2 | The recall ceiling |
| A9.1.3 | Coupling through data: feedback loop and shared representations | A9.3.1 | Training feedback loop |
| A9.1.4 | Cross-stage consistency and retraining schedules | A9.3.3 | Retraining schedules |
| A9.2 | Choosing a design for the situation | A9.4 | Design choices |
| A9.2.1 | Choose the option whose prerequisites exist | A9.4.1 | Prerequisites of a design option |
| A9.2.2 | Scaling by platform size | A9.4.2 | Scaling by platform size |
| A9.3 | Lessons and the improvement cycle | A9.5 | Lessons and the improvement cycle |
| A9.3.1 | Four lessons | A9.5.1 | Four lessons |
| A9.3.2 | Continuous improvement cycle | A9.5.2 | Continuous improvement cycle |

## B1 Training a neural network

Old B1.3.1 was split into B1.4.1 Backpropagation through many layers (its steps 1 to 5) and the new
B1.4.4 The ranker's backward pass; the table maps it to B1.4.1. Optimizers (old B1.5) now come before
regularization (old B1.4, now B1.6), and early stopping (old B1.4.4) moved to B1.6.2. New: the root
B1.1, B1.4.4 and the summary B1.9.

| Old | Old title | New | New title |
|---|---|---|---|
| B1.1 | Loss, backpropagation and the update | B1.2 | Loss, backpropagation and the update |
| B1.1.1 | The three steps of one update | B1.2.1 | The three steps of one update |
| B1.1.2 | Losses on logits, for numerical stability | B1.2.2 | Losses on logits |
| B1.1.3 | Regression losses: MSE, MAE and Huber | B1.2.3 | Regression losses: MSE, MAE and Huber |
| B1.2 | Activation functions | B1.3 | Activation functions |
| B1.2.1 | Why non-linear activations, and which one goes where | B1.3.1 | Non-linear activations |
| B1.2.2 | ReLU sparsity vs dead neurons | B1.3.2 | ReLU sparsity and dead neurons |
| B1.2.3 | tanh and GELU | B1.3.3 | tanh and GELU |
| B1.3 | Vanishing and exploding gradients, and normalization | B1.4 | Vanishing and exploding gradients, and normalization |
| B1.3.1 | Why deep gradients vanish or explode | B1.4.1 | Backpropagation through many layers |
| B1.3.2 | Detecting and fixing unstable gradients | B1.4.2 | Gradient norms and clipping |
| B1.3.3 | Normalization: BatchNorm and LayerNorm | B1.4.3 | Normalization layers |
| B1.4 | Regularization and overfitting | B1.6 | Regularization and overfitting |
| B1.4.1 | The overfitting signature | B1.6.1 | The overfitting signature |
| B1.4.2 | Dropout | B1.6.3 | Dropout |
| B1.4.3 | L2 and L1 penalties | B1.6.4 | L2 and L1 penalties |
| B1.4.4 | Early stopping, and combining the tools | B1.6.2 | Early stopping, bias and variance |
| B1.4.5 | Counting parameters, and model size vs data size | B1.6.5 | Parameter counts and data size |
| B1.5 | Optimizers | B1.5 | Optimizers |
| B1.5.1 | Gradient descent and momentum | B1.5.1 | Gradient descent and momentum |
| B1.5.2 | Adam | B1.5.2 | Adam |
| B1.5.3 | AdamW: weight decay outside the division | B1.5.3 | AdamW and decoupled weight decay |
| B1.5.4 | Adagrad, RMSProp, and which optimizer for which parameters | B1.5.4 | Adagrad and RMSProp |
| B1.6 | Learning rate schedule and batch size | B1.7 | Learning rate schedule and batch size |
| B1.6.1 | Changing the learning rate during training | B1.7.1 | Learning rate schedules |
| B1.6.2 | Batch size and the learning rate | B1.7.2 | Batch size and the learning rate |
| B1.6.3 | Hyperparameter tuning | B1.7.3 | Hyperparameter tuning |
| B1.7 | Attention and transformers | B1.8 | Attention and transformers |
| B1.7.1 | Attention and the transformer block | B1.8.1 | Attention and the transformer block |

## B2 Statistics for experiments

Old B2.1.3 was split. Its standard-error part became the new B2.2.1 Standard error, and the rest is
B2.2.4, which keeps the old title; the table maps it to B2.2.4. New: the root B2.1, B2.2.1 and the
summary B2.6.

| Old | Old title | New | New title |
|---|---|---|---|
| B2.1 | Hypothesis test basics | B2.2 | Hypothesis tests |
| B2.1.1 | p-values and confidence intervals | B2.2.2 | p-values and confidence intervals |
| B2.1.2 | Type I and Type II errors, and power | B2.2.3 | Type I and Type II errors, and power |
| B2.1.3 | Choosing the test statistic | B2.2.4 | Choosing the test statistic |
| B2.2 | Sample size, power and MDE | B2.3 | Sample size |
| B2.2.1 | Sample size per arm | B2.3.1 | Sample size per arm |
| B2.2.2 | MDE and the cost of more power | B2.3.2 | MDE and the cost of more power |
| B2.2.3 | When sample size binds | B2.3.3 | When sample size binds |
| B2.3 | Variance reduction with CUPED | B2.4 | Variance reduction |
| B2.3.1 | Reducing variance with CUPED | B2.4.1 | CUPED |
| B2.4 | Pitfalls: peeking and multiple comparisons | B2.5 | Peeking and multiple comparisons |
| B2.4.1 | Peeking | B2.5.1 | Peeking |
| B2.4.2 | Multiple comparisons | B2.5.2 | Multiple comparisons |

## C1 Interview design: ads recommendation (Section C)

Renumbered on 2026-12-12, when the Baseline branch (old C1.3) was removed at the collaborator's request.
The page is now one full design: the first pass through the other branches does the work the Baseline
branch did. Old C1.3.2 moved up to become C1.2.2, and old C1.3.4 merged into C1.2.3. The rows marked "-"
have no new topic; the last column says where their content went. Figure ids: `viz-C1-3-4-funnel` is now
`viz-C1-2-3-funnel`, `viz-C1-4-4-auction` is `viz-C1-3-4-auction`, and `viz-C1-9-graph` is
`viz-C1-8-graph`, with its arrow markers `mk-C1-9` and `mk-C1-9-on` now `mk-C1-8` and `mk-C1-8-on`.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.1 | The prompt: pick 1 of 5 million ads for each ad slot | C1.1 | The prompt: pick 1 of 5 million ads for each ad slot |
| C1.2 | Problem navigation | C1.2 | Problem navigation |
| C1.2.1 | Clarifying questions | C1.2.1 | Clarifying questions |
| C1.2.2 | Scale and stages | C1.2.3 | Scale, stages and latency |
| C1.3 | Baseline | - | removed: the branch became the first pass through the other branches (C1.1 time plan) |
| C1.3.1 | Baseline and upgrade path | - | removed: the models moved to C1.2.3 and the C1.5 opening, the upgrade path to C1.5.4 |
| C1.3.2 | Objective and auction | C1.2.2 | Objective and auction |
| C1.3.3 | Rows, labels and features | - | removed: the row and labels moved to C1.3.1, the smoothed CTR to C1.4.2 |
| C1.3.4 | Stages and latency | - | merged into C1.2.3; the targeting placements moved to C1.5.1 |
| C1.3.5 | Evaluation and launch | - | removed: log loss and AUC moved to C1.2.2, the two-week test to C1.6.1 |
| C1.3.6 | Follow-up questions after the baseline | - | removed: picking the part to upgrade by segment gaps moved to C1.5.4 |
| C1.4 | Training data and labels | C1.3 | Training data and labels |
| C1.4.1 | Impression logs | C1.3.1 | Impression logs and labels |
| C1.4.2 | Conversion labels | C1.3.2 | Conversion labels |
| C1.4.3 | Negative downsampling | C1.3.3 | Negative downsampling |
| C1.4.4 | Calibration | C1.3.4 | Calibration |
| C1.4.5 | Position bias and exploration | C1.3.5 | Position bias and exploration |
| C1.4.6 | Leakage and time splits | C1.3.6 | Leakage and time splits |
| C1.5 | Features | C1.4 | Features |
| C1.5.1 | Feature groups | C1.4.1 | Feature groups |
| C1.5.2 | Counters and freshness | C1.4.2 | Counters and freshness |
| C1.5.3 | Embeddings | C1.4.3 | Embeddings |
| C1.5.4 | Cold start | C1.4.4 | Cold start |
| C1.5.5 | Training-serving consistency | C1.4.5 | Training-serving consistency |
| C1.6 | Modeling | C1.5 | Modeling |
| C1.6.1 | Two-tower retrieval | C1.5.1 | Two-tower retrieval |
| C1.6.2 | The DCNv2 ranker | C1.5.2 | The DCNv2 ranker |
| C1.6.3 | Multi-task heads | C1.5.3 | Multi-task heads |
| C1.6.4 | Scaling with Wukong | C1.5.4 | Upgrading the ranker to Wukong |
| C1.6.5 | Trade-offs across stages | C1.5.5 | Trade-offs across stages |
| C1.7 | Evaluation and deployment | C1.6 | Evaluation and deployment |
| C1.7.1 | Offline and online metrics | C1.6.1 | Offline and online metrics |
| C1.7.2 | A/B tests with shared budgets | C1.6.2 | A/B tests with shared budgets |
| C1.7.3 | Rollout and rollback | C1.6.3 | Rollout and rollback |
| C1.8 | Auction and pacing | C1.7 | Auction and pacing |
| C1.8.1 | Ranking and pricing | C1.7.1 | Ranking and pricing |
| C1.8.2 | Budget pacing | C1.7.2 | Budget pacing |
| C1.8.3 | Ad load | C1.7.3 | Ad load |
| C1.9 | Connections and summary | C1.8 | Connections and summary |

### C1 Problem navigation, reorganized (2026-12-12)

Later the same day the Problem navigation branch was reorganized to follow the reader's own frame
(`partc-preferences.md`, P3): business objectives, then what the model optimizes, then scale, latency and
the other constraints. The old clarifying-questions table was split across the five new topics, so each
question now sits in the topic it decides. The figure `viz-C1-2-3-funnel` is now `viz-C1-2-5-funnel`, and
its arrow marker `arr-c1-2-3` is `arr-c1-2-5`.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.2 | Problem navigation | C1.2 | Problem navigation |
| - | - | C1.2.1 | Business objectives (new: the goal tiers, and what advertisers pay for) |
| C1.2.1 | Clarifying questions | - | split: what advertisers pay for to C1.2.1; ads, users, requests, ad load and formats to C1.2.4; the latency budget and the stages question to C1.2.5; logs, hard rules and opted-out users to C1.2.6; the bid-type example to C1.2.2 |
| C1.2.2 | Objective and auction | C1.2.2 | Model objective (what the model optimizes: the candidate targets, log loss, one task or two) |
| C1.2.2 | Objective and auction | C1.2.3 | Ad auction (eCPM, the three-ad auction, the second price, choosing the price rule) |
| C1.2.3 | Scale, stages and latency | C1.2.4 | Scale (the questions, traffic and data, the label counts) |
| C1.2.3 | Scale, stages and latency | C1.2.5 | Latency budget and stages (p99, the stages, the time split, the funnel figure) |
| - | - | C1.2.6 | Other constraints (new: diversity, freshness and fairness for ads; cold start; data limits; hard rules) |

The first-price against second-price comparison moved from C1.7.1 to C1.2.3; C1.7.1 keeps the rules for
several slots (GSP, VCG).

### C1 Data, labels and features, merged (2026-12-13)

The training-data branch and the features branch became one branch in the reader's six-part order
(`partc-preferences.md`, P4): data collection, feature groups, feature engineering, labels, the split, and
the problems in the data. No content was dropped. The later branches moved up by one. The figure
`viz-C1-3-4-auction` is now `viz-C1-3-11-auction`, and `viz-C1-8-graph` is now `viz-C1-7-graph`.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.3 | Training data and labels | C1.3 | Data, labels and features |
| C1.3.1 | Impression logs and labels | C1.3.1 | Impression logs and the collection window (the row, the record, log and wait, served is not seen; new: the collection window) |
| C1.3.1 | Impression logs and labels | C1.3.7 | Labels and the label join (the labels, the join, ground truth and proxies) |
| C1.4 | Features | - | merged into C1.3 |
| C1.4.1 | Feature groups | C1.3.2 | Feature groups (regrouped into user, ad side, user x ad, context and time; new: weekend and holiday flags) |
| C1.4.2 | Counters and freshness | C1.3.3 | Counters and freshness |
| C1.4.3 | Embeddings | C1.3.4 | Categorical features: one-hot and embeddings |
| - | - | C1.3.5 | Numeric features: scaling, buckets and missing values (new, from core A3.3; the missing values moved here from C1.4.5) |
| C1.4.3 | Embeddings | C1.3.6 | Text, image, video and audio: pretrained encoders (new: audio) |
| C1.3.2 | Conversion labels | C1.3.8 | Conversion labels |
| C1.3.6 | Leakage and time splits | C1.3.9 | Data split and leakage |
| C1.3.3 | Negative downsampling | C1.3.10 | Imbalanced labels: negative downsampling |
| C1.3.4 | Calibration | C1.3.11 | Calibration |
| C1.3.5 | Position bias and exploration | C1.3.12 | Biases in logged data and exploration (new: popularity bias) |
| C1.4.4 | Cold start | C1.3.13 | Cold start |
| C1.4.5 | Training-serving consistency | C1.3.14 | Training-serving consistency |
| C1.5, C1.5.n | Modeling | C1.4, C1.4.n | Modeling |
| C1.6, C1.6.n | Evaluation and deployment | C1.5, C1.5.n | Evaluation and deployment |
| C1.7, C1.7.n | Auction and pacing | C1.6, C1.6.n | Auction and pacing |
| C1.8 | Connections and summary | C1.7 | Connections and summary |

### C1 Data, labels and features, split again (2026-12-13)

Later the same day the collaborator split the branch in two again (`partc-preferences.md`, the change under P4):
C1.3 Training data and labels holds what the system collects and learns from (collection, labels, the split
and the problems in the data), and C1.4 Features holds what the models read (groups, encoding, cold start,
training-serving consistency). The reader's six parts stay, in their order within each branch. No content was
dropped. The numbers of the later branches went up by one. The figure `viz-C1-3-11-auction` is now
`viz-C1-3-6-auction`, and `viz-C1-7-graph` is now `viz-C1-8-graph`, with its arrow markers `mk-C1-7` and
`mk-C1-7-on` now `mk-C1-8` and `mk-C1-8-on`.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.3 | Data, labels and features | C1.3 | Training data and labels |
| - | - | C1.4 | Features (new branch root) |
| C1.3.1 | Impression logs and the collection window | C1.3.1 | Impression logs and the collection window |
| C1.3.7 | Labels and the label join | C1.3.2 | Labels and the label join |
| C1.3.8 | Conversion labels | C1.3.3 | Conversion labels |
| C1.3.9 | Data split and leakage | C1.3.4 | Data split and leakage |
| C1.3.10 | Imbalanced labels: negative downsampling | C1.3.5 | Imbalanced labels: negative downsampling |
| C1.3.11 | Calibration | C1.3.6 | Calibration |
| C1.3.12 | Biases in logged data and exploration | C1.3.7 | Biases in logged data and exploration |
| C1.3.2 | Feature groups | C1.4.1 | Feature groups |
| C1.3.3 | Counters and freshness | C1.4.2 | Counters and freshness |
| C1.3.4 | Categorical features: one-hot and embeddings | C1.4.3 | Categorical features: one-hot and embeddings |
| C1.3.5 | Numeric features: scaling, buckets and missing values | C1.4.4 | Numeric features: scaling, buckets and missing values |
| C1.3.6 | Text, image, video and audio: pretrained encoders | C1.4.5 | Text, image, video and audio: pretrained encoders |
| C1.3.13 | Cold start | C1.4.6 | Cold start |
| C1.3.14 | Training-serving consistency | C1.4.7 | Training-serving consistency |
| C1.4, C1.4.n | Modeling | C1.5, C1.5.n | Modeling |
| C1.5, C1.5.n | Evaluation and deployment | C1.6, C1.6.n | Evaluation and deployment |
| C1.6, C1.6.n | Auction and pacing | C1.7, C1.7.n | Auction and pacing |
| C1.7 | Connections and summary | C1.8 | Connections and summary |

### C1 C4 merged in (2026-12-13)

At the collaborator's request C4 (ranking for value) was merged into C1, because the two pages answered
the same problem: 27 of C4's 32 topics had a twin in C1. C4's own topics, its two figures and every fact
C1 lacked moved into C1, on C1's numbers; the C4 page was deleted. C1's root states C4's prompt as a
narrower wording of its own question. Three topics are new, and C1.3.3 was split in two. The table under
C4 below says where each C4 topic went. Figure ids: `viz-C1-3-6-auction` is now `viz-C1-3-7-auction`;
C4's `viz-C4-2-3-contrast` is now `viz-C1-2-3-contrast` and `viz-C4-2-5-budget` is now
`viz-C1-2-5-budget`, with their inner ids renamed the same way (`c4-2-3-k` to `c1-2-3-k`, and so on).

| Old | Old title | New | New title |
|---|---|---|---|
| C1.3.3 | Conversion labels | C1.3.3 | Sample selection bias and CTCVR (the selection bias, with C4.3.3) |
| C1.3.3 | Conversion labels | C1.3.4 | Delayed conversions (new: the delay and the attribution window, with C4.3.4) |
| C1.3.4 | Data split and leakage | C1.3.5 | Data split and leakage |
| C1.3.5 | Imbalanced labels: negative downsampling | C1.3.6 | Imbalanced labels: negative downsampling |
| C1.3.6 | Calibration | C1.3.7 | Calibration |
| C1.3.7 | Biases in logged data and exploration | C1.3.8 | Biases in logged data and exploration |
| - | - | C1.5.4 | Loss choices (new, from C4.6.2) |
| C1.5.4 | Upgrading the ranker to Wukong | C1.5.5 | Upgrading the ranker to Wukong |
| C1.5.5 | Trade-offs across stages | C1.5.6 | Trade-offs across stages |
| - | - | C1.7.2 | Return on ad spend and order value (new, from C4.5.3) |
| C1.7.2 | Budget pacing | C1.7.3 | Budget pacing |
| C1.7.3 | Ad load | C1.7.4 | Ad load (with C4.5.1's term for ads that users hide) |

### C1 Ranker topics folded into C1.5.2 (2026-12-15)

At the reader's request ("fold them into C1.5.2's parts"), the topics on the ranker's heads and its
losses moved into C1.5.2. It now has five numbered parts in the reader's model frame
(`partc-preferences.md`, P8): overview, architecture, training, inference and evaluation. The parts are
`<h4>` headings, not tree nodes. No content was dropped. C1.5.2's question was widened to cover the two
heads, and the root's list of deep dives names C1.5.2's training part where it named Loss choices. The
later topics of the branch moved up by two. No figure id changed. The tree-data links of the two old
topics now name C1.5.2, and the two pairs that became duplicates were merged into one link each.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.5.2 | The DCNv2 ranker | C1.5.2 | The DCNv2 ranker (five parts; the overview, the input, the cross and deep networks and the alternatives kept; training, inference and evaluation new) |
| C1.5.3 | Multi-task heads | C1.5.2 | merged: the two heads, the shared cross and task conflict to part 2; the ESMM loss, the loss weight and the retraining to part 3; loss weights against auction weights and the calibrator per head to part 4; the single-task check to part 5 |
| C1.5.4 | Loss choices | C1.5.2 | merged: the loss of each head, the task weights, pos_weight, focal loss and the losses with no fixed level to part 3 |
| C1.5.5 | Upgrading the ranker to Wukong | C1.5.3 | Upgrading the ranker to Wukong |
| C1.5.6 | Trade-offs across stages | C1.5.4 | Trade-offs across stages |

### C1 Auction and pacing before Evaluation and deployment (2026-12-16)

The reader asked why Auction and pacing came last. It came last because three of its passages used
Evaluation and deployment: pacing inside an A/B test, and the long-term holdout and the guardrails for a
change in ad load. The reader chose the order of the request path, with evaluation and deployment last.
So those passages moved into the evaluation topics, and the two branches swapped places. Budget pacing
lost its A/B paragraph, which C1.7.2 already stated; C1.7.2 now links to Budget pacing. Ad load lost its
measurement steps, its three test failures and two follow-ups: the steps, one failure and one follow-up
went to C1.7.1, and the holdout's two biases and their follow-up to C1.7.2. Ad load's failures are now
the two calibration needs its box already stated. The three tree-data links between the branches were
turned around. No figure id changed.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.6 | Evaluation and deployment | C1.7 | Evaluation and deployment |
| C1.6.1 | Offline and online metrics | C1.7.1 | Offline and online metrics (gained the ad load steps) |
| C1.6.2 | A/B tests with shared budgets | C1.7.2 | A/B tests with shared budgets (gained the holdout's two biases) |
| C1.6.3 | Rollout and rollback | C1.7.3 | Rollout and rollback |
| C1.7 | Auction and pacing | C1.6 | Auction and pacing |
| C1.7.1 | Ranking and pricing | C1.6.1 | Ranking and pricing |
| C1.7.2 | Return on ad spend and order value | C1.6.2 | Return on ad spend and order value |
| C1.7.3 | Budget pacing | C1.6.3 | Budget pacing |
| C1.7.4 | Ad load | C1.6.4 | Ad load (the measurement moved to C1.7.1 and C1.7.2) |

### C1 Typical challenges and their fixes (2026-12-16)

At the reader's request ("1.3.3 current 1.3.3 -- 1.3.8 typical challenges ... keep the content, just
reindex to have a better logic"), the six topics after the labels became the six parts of one topic,
C1.3.3 Typical challenges and their fixes. Each part pairs one problem with its fix, and the topic opens
with a table of the six. The parts are `<h4>` headings with the ids `pC1-3-3-1` to `pC1-3-3-6`, as in
C1.5.1 and C1.5.2, and the side menu lists them under the topic. Each part keeps its box, Why, Terms,
Follow-ups and Source line; its old question opens it as "The question." The topic's "When to raise it"
keeps the six old markers: calibration in every answer, the rest if time allows. The six Builds-on lines
were dropped, because the order of the parts keeps them. tree-data: the six nodes became one, the links
between them were dropped, and the links that became duplicates were merged (74 links to 62). No figure
id changed: `viz-C1-3-7-auction` sits in C1.3.3.5. C1.4 and later keep their numbers.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.3.3 | Sample selection bias and CTCVR | C1.3.3.1 | Sample selection bias and CTCVR (part of C1.3.3 Typical challenges and their fixes) |
| C1.3.4 | Delayed conversions | C1.3.3.2 | Delayed conversions |
| C1.3.5 | Data split and leakage | C1.3.3.3 | Data split and leakage |
| C1.3.6 | Imbalanced labels: negative downsampling | C1.3.3.4 | Imbalanced labels: negative downsampling |
| C1.3.7 | Calibration | C1.3.3.5 | Calibration |
| C1.3.8 | Biases in logged data and exploration | C1.3.3.6 | Biases in logged data and exploration |

### C1 Data challenges as their own branch (2026-12-17)

At the reader's request ("the 6 points are fragmented ... group or re-order them so they are easy to
remember"; "move 1.4.6 and 1.4.7 up here as data challenges"; "should drift be added"), the challenges
became a branch of their own after Features: C1.5 Data challenges and their fixes. Cold start and
Training-serving consistency could not move into C1.3, because both build on feature topics (CLIP
embeddings, the OOV row, smoothed counters, scaling constants). So the challenges moved after the
features instead. The branch has four topics, one per part of a training row, and each topic holds its
parts as `<h4>` headings (ids `pC1-5-N-M`), in the format of C1.6.1 and C1.6.2. A new part, Drift
(C1.5.3.2), is taught from core A2.5. Modeling and the branches after it moved down by one. Two links
were turned around: the counters topic (C1.4.2) now cites C1.3.1 for "log and wait", and the split
cites the counters; the sentence on the second selection bias and the names note moved from the
logged-data part to the selection-bias part, which now comes after it. No figure id changed:
`viz-C1-3-7-auction` sits in C1.5.4.2 and `viz-C1-8-graph` in C1.9.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.3.3 | Typical challenges and their fixes | - | split into C1.5.1 to C1.5.4 (branch C1.5 Data challenges and their fixes) |
| C1.3.3.6 | Biases in logged data and exploration | C1.5.1.1 | Biases in logged data and exploration (in C1.5.1 Labels: missing and late) |
| C1.3.3.1 | Sample selection bias and CTCVR | C1.5.1.2 | Sample selection bias and CTCVR |
| C1.3.3.2 | Delayed conversions | C1.5.1.3 | Delayed conversions |
| C1.4.6 | Cold start | C1.5.2.1 | Cold start (in C1.5.2 Features: new ads and skew) |
| C1.4.7 | Training-serving consistency | C1.5.2.2 | Training-serving consistency |
| C1.3.3.3 | Data split and leakage | C1.5.3.1 | Data split and leakage (in C1.5.3 Time: later days and drift) |
| - | - | C1.5.3.2 | Drift (new) |
| C1.3.3.4 | Imbalanced labels: negative downsampling | C1.5.4.1 | Imbalanced labels: negative downsampling (in C1.5.4 Probabilities: downsampling and calibration) |
| C1.3.3.5 | Calibration | C1.5.4.2 | Calibration |
| C1.5 to C1.5.4 | Modeling and its topics | C1.6 to C1.6.4 | the same titles |
| C1.6 to C1.6.4 | Auction and pacing and its topics | C1.7 to C1.7.4 | the same titles |
| C1.7 to C1.7.3 | Evaluation and deployment and its topics | C1.8 to C1.8.3 | the same titles |
| C1.8 | Connections and summary | C1.9 | Connections and summary |

### C1 Feature engineering as one topic (2026-12-17)

At the reader's request ("1.4.3 -- 1.4.5 ... merge into 3 points under one section, feature engineering:
the strategy for each type of feature"), the three encoding topics became the parts of one topic,
C1.4.3 Feature engineering by type, as `<h4>` headings (ids `pC1-4-3-M`). The topic opens with a table of
its parts: the feature type, examples from the groups, and the method. C1.4.1 Feature groups and C1.4.2
Counters and freshness were not merged: the branch now lists the features first (C1.4.1), then says how
the fast rows are computed (C1.4.2) and how each type is prepared (C1.4.3). The branch intro says so, and
C1.4.2 gained a line naming the rows of the C1.4.1 table it computes. Links into the old topics now point
to the parts; the tree links from the three topics were joined, and a link C1.4.2 -> C1.4.3 was added,
because the numeric part scales the counts. No figure moved.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.4.3 | Categorical features: one-hot and embeddings | C1.4.3.1 | Categorical features: one-hot and embeddings (in C1.4.3 Feature engineering by type) |
| C1.4.4 | Numeric features: scaling, buckets and missing values | C1.4.3.2 | Numeric features: scaling, buckets and missing values |
| C1.4.5 | Text, image, video and audio: pretrained encoders | C1.4.3.3 | Text, image, video and audio: pretrained encoders |

**Renamed (2026-12-17):** C1.4.2 "Counters and freshness" -> "Keeping serving features real-time".
The number is unchanged; the C1.4 question now asks "how are the real-time features computed".

### C1 Eligibility rules as their own topic (2026-12-22)

At the reader's request ("add a 1.6.1 before the two-tower model, then reindex; this part says which
eligibility rules there are"), the branch C1.6 Modeling became C1.6 Rules and models, with a new first
topic, C1.6.1 Eligibility rules, because the rules run first on the request path. The rules table, its
"a low score is not a rule" bullet and two failures (targeting as a score penalty, a spent budget checked
late) moved there from C1.2.5, which keeps the stage and its count (5 million to about 50,000). From the
two-tower inference topic, the box bullets on filtering inside the search and on the merged pool moved
there too, with their failures. The placement table stays in the inference topic, because it needs the
index, and it links back to C1.6.1. The topics after it moved down by one. Anchors, figure ids
(`viz-C1-6-1-*` is now `viz-C1-6-2-*`, and so on) and tree-data moved with them. Tree links: C1.2.1 ->
C1.2.5 became C1.2.1 -> C1.6.1, C1.2.5 -> C1.7.3 became C1.6.1 -> C1.7.3, and C1.2.5 -> C1.6.1, C1.2.6 ->
C1.6.1 and C1.6.1 -> C1.6.2 were added.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.6 | Modeling | C1.6 | Rules and models |
| - | - | C1.6.1 | Eligibility rules (new; the rules table from C1.2.5) |
| C1.6.1 | Two-tower retrieval | C1.6.2 | Two-tower retrieval (its parts C1.6.1.1 to C1.6.1.6 are C1.6.2.1 to C1.6.2.6) |
| C1.6.2 | The DCNv2 ranker | C1.6.3 | The DCNv2 ranker (parts C1.6.3.1 to C1.6.3.5) |
| C1.6.3 | The InterFormer ranker | C1.6.4 | The InterFormer ranker (parts C1.6.4.1 to C1.6.4.5) |
| C1.6.4 | Trade-offs across stages | C1.6.5 | Trade-offs across stages |

### C1 Evaluation and Deployment as two branches (2026-12-22)

At the reader's request ("move 1.6.2.5, 1.6.3.5 and 1.6.4.5 to section 1.8; split deployment from
evaluation, with sub-sections: monitoring, offline retrain and online learning, staged rollout and
rollback"), the evaluation part of each model moved into C1.8, renamed Evaluation, as the parts of a new
topic C1.8.2 Evaluating each model. The old C1.8.3 Rollout and rollback became a new branch, C1.9
Deployment, in three topics: its monitors went to C1.9.1, its update cadence and online learning to
C1.9.2, and its release sequence and rollback to C1.9.3. C1.9.1 has four groups (model, system, user
negative feedback, business) and adds ANN recall, p50 and p95, QPS and throughput, and cost; C1.9.3 adds
the postmortem (core A8.8). Links from C1.6.3 and C1.6.4 to their evaluation parts would now point
forward, so they were removed or reworded. In C1.6.2, Additional retrieval sources moved up from
C1.6.2.6 to C1.6.2.5. Connections and summary became C1.10. No figure id changed. Tree links into the
old C1.8.3 were split among C1.9.1 to C1.9.3, and the links that described evaluation moved to C1.8.2.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.6.2.5 | Evaluation (of two-tower retrieval) | C1.8.2.1 | Two-tower retrieval (in C1.8.2 Evaluating each model) |
| C1.6.2.6 | Additional retrieval sources | C1.6.2.5 | Additional retrieval sources |
| C1.6.3.5 | Evaluation (of the DCNv2 ranker) | C1.8.2.2 | The DCNv2 ranker |
| C1.6.4.5 | Evaluation (of the InterFormer ranker) | C1.8.2.3 | The InterFormer ranker |
| C1.8 | Evaluation and deployment | C1.8 | Evaluation |
| - | - | C1.8.2 | Evaluating each model (new; its parts are listed above) |
| C1.8.2 | A/B tests with shared budgets | C1.8.3 | A/B tests with shared budgets |
| C1.8.3 | Rollout and rollback | C1.9.1, C1.9.2, C1.9.3 | Monitoring; Offline retraining and online learning; Staged rollout and rollback (C1.9 Deployment, new branch) |
| C1.9 | Connections and summary | C1.10 | Connections and summary |

### C1 Value optimization, the paced bid and the total value (2026-12-22, integrated 2026-12-23)

At the reader's request (preference P17: value optimization with a value multiplier, a day-1 leg and a
days 2-7 leg, a paced bid, and a tree that adds a quality value and a subsidy), the material went into
the topics that exist. No topic and no part was added, and none changed its number, so no anchor moved.
A first version on 2026-12-22 had added a part C1.6.3.5 Further heads and a topic C1.7.5 The total value
tree. Both were dissolved the next day, at the reader's request, before the work was pushed, so only two
commits in the history hold them.

- C1.7.2 was renamed and rewritten around the value multiplier. Its order-value head, which predicted
  dollars, became the two value multiplier heads of the ranker, and its regression terms (regression
  head, MSE, Huber loss, geometric mean) moved to C1.6.3.3 with the loss.
- C1.6.3 The DCNv2 ranker has seven heads in each of its four parts. Its question changed.
- C1.7.1 Ranking and pricing opens with the total value tree. Its question changed.
- New figures: `viz-C1-6-3-3-masks`, `viz-C1-7-1-tree` and `viz-C1-7-3-ratio`. The figures
  `viz-C1-6-3-2-arch` and `viz-C1-6-4-2-mixed-tower` keep their ids and now draw seven heads.
- Tree links added: C1.2.1 -> C1.3.2, C1.2.2 -> C1.3.2, C1.2.2 -> C1.6.3, C1.2.4 -> C1.6.3, C1.3.2 ->
  C1.6.3, C1.2.1 -> C1.7.1, C1.2.2 -> C1.7.1, C1.3.1 -> C1.7.1, C1.3.2 -> C1.7.2, C1.7.2 -> C1.7.3 and
  C1.2.2 -> C1.7.4. Later on 2026-12-23, when the reader asked which heads train on a click advertiser's
  rows: C1.2.6 -> C1.3.2 (which ads have a conversion label).
- The reasons of nine older links were reworded for the new terms: C1.5.1 -> C1.6.3, C1.5.4 -> C1.6.3,
  C1.5.1 -> C1.7.1, C1.6.3 -> C1.7.1, C1.2.1 -> C1.7.2, C1.5.1 -> C1.7.2, C1.6.3 -> C1.7.2, C1.6.3 ->
  C1.7.4 and C1.7.2 -> C1.8.1.
- Later on 2026-12-23 (preference P20: the quality value and the subsidy with no computation), the link
  C1.6.3 -> C1.7.4 was removed, because C1.7.4 no longer names the hide head. The reasons of C1.5.1 ->
  C1.7.1, C1.6.3 -> C1.7.1 and C1.2.2 -> C1.7.4 were reworded. The figure `viz-C1-7-1-tree` lost its two
  toggles and keeps its id.
- Later still on 2026-12-23 (preference P21: campaigns that set only a daily budget and a bid strategy),
  the auction material was rewritten. No topic was added and no number changed, so no anchor moved.
  The questions of C1.2.3, C1.7, C1.7.1, C1.7.2 and C1.7.3 changed. Tree links added: C1.5.1 -> C1.7.3
  and C1.5.4 -> C1.7.3 (what the pacer corrects), and C1.3.1 -> C1.5.4 (the calibrator is fit on the
  logged raw outputs), which clears the tree warning that every earlier check printed. The reasons of 18
  older links were reworded for the new terms. The figure under the id `viz-C1-3-7-auction` is new: ads
  P and Q, with the error of the value multiplier head. `viz-C1-7-1-tree` now has two bid strategies
  and two windows. `viz-C1-2-3-contrast`, `viz-C1-6-3-3-masks` and `viz-C1-7-3-ratio` keep their
  drawings, with new texts and a new row 6 in the masks figure.

| Old | Old title | New | New title |
|---|---|---|---|
| C1.7.2 | Return on ad spend and order value | C1.7.2 | Value optimization and the value multiplier (renamed and rewritten; the head's loss and its log bias are in C1.6.3.3, and its correction to the mean in C1.6.3.4) |

### C1 Calibration as a chain, then eCVR (2026-12-23 and 2026-12-24)

Two requests of the reader changed many topics and moved none. No topic and no part was added, none
changed its number, and no anchor moved.

Preference P22 (2026-12-23), calibration as a chain of three steps:

- C1.5.4.2 Calibration was rewritten, and its question changed.
- New figure: `viz-C1-5-4-2-chain`, one prediction through the chain. `viz-C1-3-7-auction` keeps its id.
- Tree link added: C1.2.6 -> C1.5.4 (opted-in users get a curve, opted-out users one multiplier).
- The reasons of six links were reworded: C1.2.5 -> C1.5.4, C1.3.1 -> C1.5.4, C1.5.3 -> C1.5.4,
  C1.5.4 -> C1.6.3, C1.5.4 -> C1.8.1 and C1.5.4 -> C1.8.2.

Preference P23 (2026-12-24), three kinds of heads, eCVR and value calibration:

- The question of C1.5.4.2 changed again: it now ends at the eCVR that the auction reads. No other
  question and no title changed. C1.5.1.2 keeps its title, Sample selection bias and CTCVR, and now
  presents ESMM as an alternative to the design.
- No figure was added. `viz-C1-6-3-2-arch` and `viz-C1-6-4-2-mixed-tower` keep their ids and draw nine
  heads. `viz-C1-6-3-3-masks` has nine heads and a seventh row, a view-through row. `viz-C1-7-1-tree`
  has one more level: the eCVR of the leg, above its click path and its impression path.
  `viz-C1-5-4-2-chain` shows the blend between step 2 and step 3. `viz-C1-3-7-auction`,
  `viz-C1-2-3-contrast` and `viz-C1-2-5-funnel` keep their drawings, with eCVR in their texts.
- Tree links added: C1.2.2 -> C1.5.1 (the blend answers selection bias), C1.2.1 -> C1.5.4 and
  C1.2.2 -> C1.5.4 and C1.3.2 -> C1.5.4 (value calibration, the chain ending at eCVR, the rows that
  downsampling keeps), C1.2.2 -> C1.6.4 (the mixed tower ends in the same blend), C1.5.4 -> C1.7.2
  (the auction reads m after value calibration), and C1.5.4 -> C1.9.1 and C1.5.4 -> C1.9.2 (the
  monitors and the update cadence of the calibration steps; these two had no entry before).
- The reasons of 23 links were reworded for the new terms: C1.2.2 -> C1.2.4, C1.2.3 -> C1.2.4,
  C1.2.2 -> C1.3.2, C1.2.3 -> C1.5.4, C1.5.1 -> C1.5.4, C1.5.1 -> C1.6.2, C1.2.2 -> C1.6.3, C1.2.3 -> C1.6.3,
  C1.2.4 -> C1.6.3, C1.4.2 -> C1.6.3, C1.5.1 -> C1.6.3, C1.5.4 -> C1.6.3, C1.2.4 -> C1.6.4,
  C1.5.1 -> C1.7.1, C1.5.4 -> C1.7.1, C1.6.3 -> C1.7.1, C1.5.1 -> C1.7.2, C1.5.1 -> C1.7.3,
  C1.5.4 -> C1.8.1, C1.5.1 -> C1.9.1, C1.5.1 -> C1.8.2, C1.5.4 -> C1.8.2 and C1.6.3 -> C1.8.2.

### C1 The names CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR (2026-12-24)

Preference P24 renamed the three kinds of heads on the conversion path, and their outputs. No topic and
no part was added, none changed its number, no anchor moved, and no title or question changed.

- No link was added or removed. The reasons of nine links were reworded for the names:
  C1.2.2 -> C1.2.4, C1.2.2 -> C1.5.1, C1.5.1 -> C1.5.2, C1.2.2 -> C1.6.3, C1.2.4 -> C1.6.3,
  C1.5.1 -> C1.6.3, C1.5.4 -> C1.6.3, C1.6.3 -> C1.7.1 and C1.5.1 -> C1.8.2.
- No figure was added, and every figure keeps its id. Five were redrawn for the longer names.
  `viz-C1-6-3-2-arch` and `viz-C1-6-4-2-mixed-tower` draw the nine heads as a grid: one row for each
  kind of head that has a leg, and one box per leg. `viz-C1-6-3-3-masks` has wider head boxes.
  `viz-C1-7-1-tree` has wider path boxes, and its arithmetic is a list under the drawing.
  `viz-C1-5-4-2-chain` names the two other head outputs beside the blend.
- The entries above keep the names of their dates: pCTR, pCVR and pConv.

### C1 Task weights by MetaBalance and a grid search (2026-12-24)

Preference P25 changed how C1.6.3.3 sets the task weights. No topic and no part was added, none changed
its number, no anchor moved, and no title or question changed.

- No link was added or removed. The reason of one link lost a sentence: C1.5.4 -> C1.6.3 no longer
  derives the task weights 2, 33, 50, 2,500 and 5,000 from the rates of the downsampled rows.
- No figure was added or changed.
- Inside C1.6.3.3, the example and the table of "Which losses keep the level" moved from part e (task
  weights) to part c (the conversion losses).

### C1 The DCNv2 ranker as a baseline without sequence features (2026-12-24)

Preference P26 made the DCNv2 ranker a baseline that reads no sequence feature, and cut C1.4.3.4 to the
list as input and one simple encoder, the mean of the tokens. No topic and no part was added or removed,
none changed its number, no anchor moved, and no title changed.

- One question changed, in its heading box and in the tree data. C1.6 was "Which rules and which model
  run at each stage, and how does the ranker grow to use more of the user's history?". It is now "Which
  rules and which model run at each stage, and how does the ranker grow to read the user's sequence
  features?".
- One figure was removed: `viz-C1-4-3-4-encoders`, the four encoders of one list. C1 has 18 figures.
- One link was added: C1.4.3 -> C1.8.2. C1.8.2.3 now names the mean of C1.4.3.4 as the ablation that
  the user tower must beat. C1 has 120 links.
- Three link reasons were reworded, each to drop the encoders that left the page:
  - C1.4.3 -> C1.6.2: "An encoder of that list must not read the ad, and the mean does not." replaced
    "Only sequence encoders that do not read the ad fit in the user tower."
  - C1.4.3 -> C1.6.3: "The DCNv2 ranker reads no sequence feature: none of the lists of recent actions."
    replaced the sentence on target attention and a real-time transformer.
  - C1.4.3 -> C1.6.4: the reason now names the mean as the simple encoder that the user tower is
    compared with, and no longer names target attention.
- Inside C1.4.3.4, the box had four parts and now has two. Part 1, the list as input, stays. Parts 2 to 4
  (the encoders of one list, short and long histories, where an encoder runs) and "How to choose" were
  replaced by one part, "2. The simple encoder: the mean of the tokens".
- Two references to C1.4.3.4 were repointed or dropped because their target left the page: the
  self-attention reference of C1.6.4.2 now points to C1.4.3.3, and the references to the long-history
  branch left C1.6.4.3 and C1.6.4.4. One row left the table of C1.9.2: the long-history user vector.

### C1 The conversion path corrected: one blend, no view-through conversion (2026-12-25)

Preference P36 corrected the conversion path: the three kinds of heads predict the conversions after a
click, eCVR is alpha x CTR x POST_CLICK_CVR + (1 - alpha) x POST_IMPRESSION_CVR, and a row with a
conversion and no click is masked in the POST_IMPRESSION_CVR losses. No topic and no part was added or
removed, none changed its number, no anchor moved, no title changed, and no figure was added or removed.
No link was added or removed: C1 has 123 links.

- Six link reasons were reworded:
  - C1.2.2 -> C1.2.4: the label counts per day count clicks and conversions, and the conversion heads
    learn from 20 times fewer positives (before: three kinds of events, with the conversions with no click).
  - C1.2.3 -> C1.2.4: "$25 million at $0.025" replaced "$30 million at $0.03".
  - C1.3.2 -> C1.5.4: downsampling keeps every row with a click, kinds b and c, and a share w of the others
    (before: also every row with a view-through conversion).
  - C1.3.2 -> C1.6.3: the reason adds that a row of kind d, a conversion with no click, has no conversion
    label.
  - C1.2.4 -> C1.6.3: "500,000 a day" replaced "600,000 a day".
  - C1.2.4 -> C1.6.4: one conversion per user every 100 days, from 500,000 a day (before: about every 83
    days, from 600,000).
- Two figures changed inside: `viz-C1-7-1-tree` (the click path is CTR x POST_CLICK_CVR, the second path is
  named the direct path, and the day-1 and days 2-7 POST_CLICK_CVR are 3.2% and 2.2%, so no node's number
  changed) and `viz-C1-6-3-3-masks` (row 7 is a row of kind d, masked in the POST_IMPRESSION_CVR and value
  multiplier heads). `viz-C1-5-4-2-chain` shows the new eCVR, 0.11%, and final eCVR, 0.099%.
- Two earlier changes added links that this file did not log, so C1 went from the 120 links of the entry before to
  123:
  - P27 (2026-12-24, commit 5d11f38) added two: C1.2.3 -> C1.4.1 (the auction reads each campaign's bid
    strategy, so no model reads it as a feature) and C1.3.2 -> C1.5.2 (a new advertiser's average order value
    starts at its category's average in its market).
  - P35 (2026-12-25) added one, C1.6.3 -> C1.8.1 (the value multiplier heads scored by normalized RMSE), and
    reworded the reason of C1.7.2 -> C1.8.1.
- The owner's commit of the same day (55eea04), merged with P36, changed no link, no topic and no heading. It
  added two figures in C1.6.4.2, `viz-C1-6-4-2-transformer` and `viz-C1-6-4-2-pma`, and reordered the box of
  C1.7.1 into five points that follow the tree. C1 has 20 figures.

### C1 Ad auction before Model objective (2026-12-26)

At the reader's request, the Ad auction comes before the model objective in Problem navigation, because
the auction's rule decides what the model must predict: the advertiser gives a budget and a bid strategy
(C1.2.1), the auction ranks and prices the ads by the value of one impression (C1.2.2), so the model
predicts the events of that value, calibrated (C1.2.3). The reader first asked to move all of C1.7 into
C1.2; C1.7 stays after the models, on the request path, because it holds the deep dives and links back to
C1.3, C1.5 and C1.6. The two topics swapped numbers, anchors (`#sC1-2-2` and `#sC1-2-3`), the figure id
(`viz-C1-2-3-contrast` is now `viz-C1-2-2-contrast`, with its markers `c1-2-2-k` and `c1-2-2-o`) and
their tree-data nodes. The parents swapped too: the Ad auction builds on C1.2.1, and the model objective
builds on the Ad auction. Every tree link kept its pair of topics, under the new numbers. The auction
lost its four links to the model objective: the value of one impression now points to C1.2.1, the two
mentions of calibration point nowhere because the auction's Terms now define "calibrated" (moved from
the model objective's Terms), and the quality value is glossed in place. The Problem navigation root
lists the steps in the new order. `partc-not-in-core.md`, GUIDE.md and mock Q01 (with `app/data.js`
rebuilt) use the new numbers; the room on claude.ai is not republished.

| Old | Title | New |
|---|---|---|
| C1.2.2 | Model objective | C1.2.3 |
| C1.2.3 | Ad auction | C1.2.2 |

### C1 Focused models in production, a new topic (2026-12-27)

At the reader's request ("No need to update everything, I feel like it could be a standalone sub section
to explain this?"), production's three focused models got a topic of their own (preference P37): C1.6.5
Focused models in production, a child of C1.6.3 The DCNv2 ranker, placed after the InterFormer ranker.
Trade-offs across stages moved from C1.6.5 to C1.6.6, with its anchor (`#sC1-6-5` is now `#sC1-6-6`), its
tree-data node and its one tree link. No other topic or part moved. The same day the long-dwell and hide
heads became auxiliary heads (preference P38), with no change of numbers.

| Old | Title | New |
|---|---|---|
| - | Focused models in production (new) | C1.6.5 |
| C1.6.5 | Trade-offs across stages | C1.6.6 |

### C1 Focused models inside the DCNv2 ranker (2026-12-29)

At the reader's request (say first that production runs separate models, then that the design discusses one),
Focused models in production became part 5 of C1.6.3 The DCNv2 ranker: C1.6.3.5, after Inference and before
the InterFormer ranker. Its anchor is now `#pC1-6-3-5`. Its tree-data node was removed, and its three tree links
were folded into the links from C1.2.3, C1.2.4 and C1.5.4 to C1.6.3. Trade-offs across stages moved back from
C1.6.6 to C1.6.5, with its anchor (`#sC1-6-6` is now `#sC1-6-5`) and its tree-data node and link. C1.6.3.1 now
opens with the frame, one model here and three in production. The question files Q01, Q03 and Q05 follow.

| Old | Title | New |
|---|---|---|
| C1.6.5 | Focused models in production | C1.6.3.5 |
| C1.6.6 | Trade-offs across stages | C1.6.5 |

### C1 Further upgrades, a new part of the InterFormer ranker (2026-12-29)

At the reader's request (a short word on MMoE, DHEN and Wukong after InterFormer, with the details in the Why),
C1.6.4 The InterFormer ranker gained part 5, C1.6.4.5 Further upgrades (`#pC1-6-4-5`). The detailed DHEN and
Wukong paragraphs, with the paper numbers, moved there from part d of C1.6.3.1's Why, which keeps one line for
each. No topic was renumbered, and tree-data did not change.

## C2 Interview design: short-video recommendation (Section C)

Renumbered on 2026-12-12, when the Baseline branch (old C2.3) was removed at the collaborator's request.
The page is now one full design: the first pass through the topics marked "In every answer" does the work
the Baseline branch did. One topic is new: C2.2.2 Objective and the value blend, built from old C2.3.1 and
old C2.3.4. Old C2.2.3 Stage selection became C2.2.4 Stages and models, which gained the model of each
stage, the retrieval sources, Recall@100, the re-ranking rules and the request path. Old C2.3.2 moved to
C2.5.1, and old C2.3.3 merged into C2.5.2. The rows marked "-" have no new topic; the last column says
where their content went. Figure ids: `viz-C2-3-5-baseline` is now `viz-C2-2-4-request`, with its arrow
marker `arr-C2-3-5` now `arr-C2-2-4`, and `viz-C2-9-graph` is `viz-C2-8-graph`, with its arrow markers
`mk-C2-9` and `mk-C2-9-on` now `mk-C2-8` and `mk-C2-8-on`.

| Old | Old title | New | New title |
|---|---|---|---|
| C2.1 | The prompt | C2.1 | The prompt |
| C2.2 | Problem navigation | C2.2 | Problem navigation |
| C2.2.1 | Clarifying questions | C2.2.1 | Clarifying questions |
| C2.2.2 | Scale and latency | C2.2.3 | Scale and latency |
| C2.2.3 | Stage selection | C2.2.4 | Stages and models |
| C2.3 | Baseline | - | removed: the branch became the first pass through the topics marked "In every answer" (C2.1 time plan) |
| C2.3.1 | Objective and labels | - | removed: the goal, the three events, the goal metrics and the retention follow-up moved to C2.2.2; the row and its labels moved to C2.3.1 |
| C2.3.2 | Candidate generation | C2.5.1 | Two-tower retrieval and sources (the sources table and Recall@100 moved to C2.2.4) |
| C2.3.3 | Ranking model | - | merged into C2.5.2: the DCNv2 description, training, loss weights, latency, BatchNorm at serving and two follow-ups; the ladder and "DeepFM first" were dropped |
| C2.3.4 | Value blend and re-ranking | - | removed: the blend, P(none), the ads analogy and the largest-probability follow-up moved to C2.2.2; the re-ranking rules, the hard-rule failure and the ad follow-up moved to C2.2.4; loss weights against blend weights moved to C2.5.2 |
| C2.3.5 | Serving, evaluation and launch | - | removed: the request path and its figure moved to C2.2.4; log loss and AUC to C2.2.2; the timeout fallback to C2.5.2; the A/B engagement rate to C2.6.2; the offline table, the online metrics and the launch steps were already in C2.6.1 to C2.6.3 |
| C2.3.6 | Follow-up questions after the baseline | - | removed: each short answer was already a topic: C2.4.4 (new videos and users), C2.3.4 (position), C2.3.3 (late labels), C2.5.4 (blend weights), C2.7.1 (MMR), C2.5.5 (scaling), C2.3.1 and C2.6.3 (clickbait drift) |
| C2.4 | Training data and labels | C2.3 | Training data and labels |
| C2.4.1 | Signals, proxies and the real goal | C2.3.1 | Rows, labels and the real goal |
| C2.4.2 | Data collection | C2.3.2 | Data collection |
| C2.4.3 | Delayed labels and leakage | C2.3.3 | Delayed labels and leakage |
| C2.4.4 | Position bias and the feedback loop | C2.3.4 | Position bias and the feedback loop |
| C2.4.5 | Imbalance and calibration | C2.3.5 | Imbalance and calibration |
| C2.5 | Features | C2.4 | Features |
| C2.5.1 | User history and context | C2.4.1 | User history and context |
| C2.5.2 | Video and creator features | C2.4.2 | Video and creator features |
| C2.5.3 | Content embeddings | C2.4.3 | Content embeddings |
| C2.5.4 | Cold start | C2.4.4 | Cold start |
| C2.5.5 | Training-serving consistency | C2.4.5 | Training-serving consistency |
| C2.6 | Modeling | C2.5 | Modeling |
| C2.6.1 | The DCNv2 ranker | C2.5.2 | The DCNv2 ranker |
| C2.6.2 | Multi-task heads | C2.5.3 | Multi-task heads |
| C2.6.3 | Blend weights | C2.5.4 | Blend weights |
| C2.6.4 | Scaling to Wukong | C2.5.5 | Upgrading the ranker to Wukong |
| C2.6.5 | Retrieval beyond two-tower | C2.5.6 | Retrieval beyond two-tower |
| C2.7 | Evaluation and deployment | C2.6 | Evaluation and deployment |
| C2.7.1 | Offline metrics and their limits | C2.6.1 | Offline metrics and their limits |
| C2.7.2 | A/B test design | C2.6.2 | A/B test design |
| C2.7.3 | Staged rollout and rollback | C2.6.3 | Staged rollout and rollback |
| C2.8 | Re-ranking and exploration | C2.7 | Re-ranking and exploration |
| C2.8.1 | Diversity with MMR | C2.7.1 | Diversity with MMR |
| C2.8.2 | Creator exposure and freshness | C2.7.2 | Creator exposure and freshness |
| C2.8.3 | Exploration slots | C2.7.3 | Exploration slots |
| C2.9 | Connections and summary | C2.8 | Connections and summary |

### C2 C1's frame applied (2026-12-13)

At the collaborator's request C2 took C1's frame: the facts of the root moved into Problem navigation,
which now has C1's six topics and says what, not how; the data and features branches follow the six-part
order; and every topic has the two layers (`partc-preferences.md`, P2 to P4 and P6). No content was
dropped. The figure `viz-C2-2-4-request` is now `viz-C2-2-5-request`, and its arrow marker `arr-C2-2-4`
is `arr-C2-2-5`.

| Old | Old title | New | New title |
|---|---|---|---|
| C2.1 | The prompt | C2.1 | The prompt (its scene table moved into Problem navigation) |
| C2.2 | Problem navigation | C2.2 | Problem navigation |
| C2.2.1 | Clarifying questions | C2.2.1 to C2.2.6 | each question moved to the topic it decides |
| C2.2.2 | Objective and the value blend | C2.2.1, C2.2.2, C2.2.3 | the goal tiers to Business objectives, the events and retention to Model objective, the blend to Value blend; log loss and AUC to C2.3.3 |
| C2.2.3 | Scale and latency | C2.2.4, C2.2.5 | the load to Scale, the budget to Latency budget and stages; the index size to C2.5.1 |
| C2.2.4 | Stages and models | C2.2.5, C2.2.6 | the stages to Latency budget and stages, the rules to Other constraints; two-tower and ANN to C2.4.1, the sources table to C2.4.6, the request path to C2.4.7, DCNv2 and the heads to the C2.5 opening, recall and retrieval time against K to C2.5.1 |
| - | - | C2.2.1 to C2.2.6 | Business objectives, Model objective, Value blend, Scale, Latency budget and stages, Other constraints |
| C2.3 | Training data and labels | C2.3 | Training data and labels |
| C2.3.2 | Data collection | C2.3.1 | Impression logs and the collection window (with the window from old C2.3.3) |
| C2.3.1 | Rows, labels and the real goal | C2.3.2 | Rows, labels and the real goal |
| C2.3.3 | Delayed labels and leakage | C2.3.1, C2.3.3 | the window to C2.3.1; the split and leakage to the new C2.3.3 |
| - | - | C2.3.3 | Data split and leakage (new, with core A2.6) |
| C2.3.5 | Imbalance and calibration | C2.3.4 | Imbalance and calibration |
| C2.3.4 | Position bias and the feedback loop | C2.3.5 | Biases in logged data (adds popularity bias, core A2.4) |
| C2.4 | Features | C2.4 | Features |
| C2.4.1 | User history and context | C2.4.1 | Feature groups (with old C2.4.2's table, and two-tower and ANN) |
| C2.4.2 | Video and creator features | C2.4.1 to C2.4.4 | the table to C2.4.1, the counters and rates to C2.4.2, the IDs to C2.4.3, the log-scaling follow-up to C2.4.4 |
| - | - | C2.4.2 | Counters and freshness (new, with core A3.1) |
| - | - | C2.4.3 | Categorical features: one-hot and embeddings (new, with core A3.2) |
| - | - | C2.4.4 | Numeric features: scaling, buckets and missing values (new, with core A3.3; the missing values came from old C2.4.5) |
| C2.4.3 | Content embeddings | C2.4.5 | Text, image, video and audio: pretrained encoders |
| C2.4.4 | Cold start | C2.4.6 | Cold start (with the sources table) |
| C2.4.5 | Training-serving consistency | C2.4.7 | Training-serving consistency (with the request path) |
| C2.5 to C2.8 | Modeling, Evaluation and deployment, Re-ranking and exploration, Connections and summary | C2.5 to C2.8 | unchanged numbers and titles; DCNv2 and the heads are now defined at the C2.5 opening |

### C2 brought up to C1's design (2026-12-27)

At the reader's request ("now please update C2 and C3 by referencing C1"), C2 took C1's frame and design
decisions of that date (preferences P1, P7 to P16, P18, P19, P25, P26, P28, P29 and P34). The data challenges are
a branch of their own, the rules come before the models, the long topics have numbered parts, the InterFormer
ranker took the place of Wukong as the upgrade, and Evaluation and Deployment are two branches at the end. The last
column says where the rest of a topic's content went and what left the page; a row with no old number is new.
The three old figures keep their ids, although `viz-C2-8-graph` now sits in C2.10. Four figures are new:
`viz-C2-6-2-2-arch`, `viz-C2-6-3-2-arch`, `viz-C2-6-4-2-user-tower` and `viz-C2-6-4-2-mixed-tower`, with the arrow markers
`arr-C2-6-2-2`, `arr-C2-6-3-2`, `arr-C2-6-4-2-u` and `arr-C2-6-4-2-m`.

| Old | Old title | New | New title |
|---|---|---|---|
| C2.1 | The prompt | C2.1 | The prompt (the time plan names the new branches) |
| C2.2 | Problem navigation | C2.2 | Problem navigation |
| C2.2.1 | Business objectives | C2.2.1 | Business objectives |
| C2.2.2 | Model objective | C2.2.2 | Model objective (adds a hide, as an auxiliary task) |
| C2.2.3 | Value blend | C2.2.3 | Value blend (the comparison with an ads score left; core B1.2) |
| C2.2.4 | Scale | C2.2.4 | Scale |
| C2.2.5 | Latency budget and stages | C2.2.5, C2.6.1 | Latency budget and stages; the list of filter rules to C2.6.1 Eligibility rules, the stage and its count stay |
| C2.2.6 | Other constraints | C2.2.6 | Other constraints (adds the users who opted out of personalization) |
| C2.3 | Training data and labels | C2.3 | Training data and labels |
| C2.3.1 | Impression logs and the collection window | C2.3.1, C2.3.2, C2.4.2, C2.5.1.3, C2.5.4.1, C2.9.1, C2.9.2 | Impression logs and the collection window; the label join, duplicates and bots to C2.3.2, the counters and the two stores to C2.4.2, the wait for late labels to C2.5.1.3, stratifying by creator to C2.5.4.1, the event volumes to C2.9.1, the retraining rhythm to C2.9.2; the 5% sample left |
| C2.3.2 | Rows, labels and the real goal | C2.3.2, C2.3.1, C2.9.1 | Labels and the label join; the row to C2.3.1, the clickbait alarm to C2.9.1 |
| C2.3.3 | Data split and leakage | C2.5.3.1 | Data leakage |
| C2.3.4 | Imbalance and calibration | C2.5.4.1, C2.5.4.2 | Imbalanced labels: negative downsampling; calibration to C2.5.4.2; the task weights 2.0, 3.3 and 50.0 left (core B5.4; C2.6.3.3 has the new ones), and so did Platt scaling, isotonic regression and the reliability diagram (core B7.5) |
| C2.3.5 | Biases in logged data | C2.5.1.1 | Biases in logged data and exploration |
| C2.4 | Features | C2.4 | Features |
| C2.4.1 | Feature groups | C2.4.1, C2.4.3.4 | Feature groups, now six groups; the list of the user's recent actions to C2.4.3.4; target attention and the transformer over the list left (core B3.4) |
| C2.4.2 | Counters and freshness | C2.4.2 | Keeping serving features real-time |
| C2.4.3 | Categorical features: one-hot and embeddings | C2.4.3.1 | Categorical features |
| C2.4.4 | Numeric features: scaling, buckets and missing values | C2.4.3.2 | Numeric features |
| C2.4.5 | Text, image, video and audio: pretrained encoders | C2.4.3.3, C2.8.2.1 | Text, image, video and audio; what to measure to C2.8.2.1 |
| C2.4.6 | Cold start | C2.5.2.1, C2.6.2.5, C2.8.2.1 | Cold start; the table of the sources to C2.6.2.5, recall by segment to C2.8.2.1 |
| C2.4.7 | Training-serving consistency | C2.5.2.2, C2.6.3.4, C2.9.3 | Training-serving consistency; the request path to C2.6.3.4, the comparison in shadow mode to C2.9.3 |
| C2.5 | Modeling | C2.6 | Rules and models |
| C2.5.1 | Two-tower retrieval and sources | C2.6.2, C2.6.2.1, C2.6.2.2, C2.6.2.3, C2.6.2.4, C2.6.2.5, C2.8.2.1, C2.9.2 | Two-tower retrieval, in five parts: Overview, Architecture, Training, Inference, Additional retrieval sources; recall by segment also to C2.8.2.1, the retraining cycle to C2.9.2 |
| C2.5.2 | The DCNv2 ranker | C2.6.3, C2.6.3.1, C2.6.3.2, C2.6.3.3, C2.6.3.4 | The DCNv2 ranker, in four parts: Overview, Architecture, Training, Inference; 6 cross layers at rank 32 became 2 at rank 75 |
| C2.5.3 | Multi-task heads | C2.6.3.1, C2.6.3.2, C2.6.3.3 | merged into the parts of The DCNv2 ranker: the heads and the choice of one model, the shapes, the losses and the task weights |
| C2.5.4 | Blend weights | C2.7.1, C2.8.3 | Blend weights; the four-arm test to C2.8.3 |
| C2.5.5 | Upgrading the ranker to Wukong | C2.6.4, C2.6.4.1, C2.6.4.2, C2.6.4.3, C2.6.4.4 | The InterFormer ranker, in four parts; when to upgrade and the three rules to C2.6.4.1; Wukong stays as one row of a table in C2.6.3.1 (core B5.7) |
| C2.5.6 | Retrieval beyond two-tower | C2.6.5, C2.6.2.3 | Trade-offs across stages; the logQ correction and mined hard negatives to C2.6.2.3; MIND, ComiRec, ColBERT, TDM, Deep Retrieval, TIGER and COLD left (core B4.9) |
| C2.6 | Evaluation and deployment | C2.8, C2.9 | two branches: Evaluation, then Deployment |
| C2.6.1 | Offline metrics and their limits | C2.8.1, C2.5.3.2, C2.8.2.1, C2.8.3 | Offline and online metrics; the drift checks to C2.5.3.2, the metrics per segment to C2.8.2.1, the change that touches 5% of the traffic to C2.8.3 |
| C2.6.2 | A/B test design | C2.8.3, C2.8.1 | A/B test design; the metric tiers and their limits to C2.8.1 |
| C2.6.3 | Staged rollout and rollback | C2.9.3, C2.9.1 | Staged rollout and rollback; the alerts to C2.9.1 |
| C2.7 | Re-ranking and exploration | C2.7 | Blend, re-ranking and exploration |
| C2.7.1 | Diversity with MMR | C2.7.2, C2.8.3 | Diversity with MMR; the A/B test of alpha to C2.8.3 |
| C2.7.2 | Creator exposure and freshness | C2.7.3, C2.8.3 | Creator exposure and freshness; the test design for creators to C2.8.3 |
| C2.7.3 | Exploration slots | C2.7.4, C2.8.3 | Exploration slots; the long-term holdback to C2.8.3 |
| C2.8 | Connections and summary | C2.10 | Connections and summary |
| - | - | C2.4.3 | Feature engineering by type (holds four parts, one per type of feature) |
| - | - | C2.5 | Data challenges and their fixes (new branch: the four ways in which the training data differs from what serving meets) |
| - | - | C2.5.1 | Labels: missing and late (holds three parts) |
| - | - | C2.5.1.2 | Sample selection bias (new, from core B1.2) |
| - | - | C2.5.2 | Features: new users and videos, and skew (holds two parts) |
| - | - | C2.5.3 | Time: later days and drift (holds two parts) |
| - | - | C2.5.3.2 | Drift (new, from core B2.5 and the drift checks of old C2.6.1) |
| - | - | C2.5.4 | Probabilities: downsampling and calibration (holds two parts) |
| - | - | C2.6.1 | Eligibility rules (new, from the filter rules of old C2.2.5 and core B1.3) |
| - | - | C2.8.2 | Evaluating each model (holds three parts, one per model) |
| - | - | C2.8.2.1 | Two-tower retrieval (from old C2.4.5, C2.4.6 and C2.5.1, and core B4.10) |
| - | - | C2.8.2.2 | The DCNv2 ranker (new, from core B5.6) |
| - | - | C2.8.2.3 | The InterFormer ranker (new, for the upgrade) |
| - | - | C2.9 | Deployment (new branch, from old C2.6.3) |
| - | - | C2.9.1 | Monitoring (from the alerts of old C2.6.3, the clickbait alarm of old C2.3.2 and core B8.7) |
| - | - | C2.9.2 | Offline retraining and online learning (from the retraining rhythm of old C2.3.1 and C2.5.1, and core B8.5) |

## C3 Interview design: nearby places (Section C)

Renumbered on 2026-12-12, when the Baseline branch (old C3.3) was removed at the collaborator's request.
The page is now one full design: the first pass through the other branches does the work the Baseline
branch did. Old C3.3.3 merged into C3.2.3, and the training row of old C3.3.2 moved to C3.4.1. The rows
marked "-" have no new topic; the last column says where their content went. Figure ids:
`viz-C3-3-3-funnel` is now `viz-C3-2-3-funnel` (its arrow marker `arr-C3-3-3` is `arr-C3-2-3`),
`viz-C3-4-1-cells` is `viz-C3-3-1-cells`, and `viz-C3-9-graph` is `viz-C3-8-graph`, with its arrow markers `mk-C3-9` and `mk-C3-9-on`
now `mk-C3-8` and `mk-C3-8-on`.

| Old | Old title | New | New title |
|---|---|---|---|
| C3.1 | The prompt: 10 places within reach in about 200ms | C3.1 | The prompt: 10 places within reach in about 200ms |
| C3.2 | Problem navigation | C3.2 | Problem navigation |
| C3.2.1 | Clarifying questions | C3.2.1 | Clarifying questions |
| C3.2.2 | Success actions and the objective | C3.2.2 | Success actions and the objective |
| C3.2.3 | Scale, latency and stages | C3.2.3 | Scale, latency and stages |
| C3.3 | Baseline | - | removed: the branch became the first pass through the other branches (C3.1 time plan) |
| C3.3.1 | Popular-nearby and the baseline ladder | - | removed: the ladder was dropped; the models and the three jobs of popular-nearby moved to C3.2.3, the smoothed rating to C3.5.1, the comparison with popular-nearby to C3.7.1 |
| C3.3.2 | Baseline labels, objective and features | - | removed: the training row and the labels moved to C3.4.1, the place-ID embedding and "closes within 30 minutes" to C3.5.1, the question why "open" is not a ranking feature to C3.3.4 |
| C3.3.3 | Baseline stages and serving | - | merged into C3.2.3; the reason to keep popular-nearby moved to C3.6.1 |
| C3.3.4 | Baseline evaluation and launch | - | removed: the A/B test and guardrail definitions moved to C3.1, log loss and AUC to C3.2.2, Recall@100 to C3.6.1, AUC per request, nDCG@10 and the comparison with popular-nearby to C3.7.1, the primary metric, D7 and the split unit to C3.7.2 |
| C3.3.5 | Follow-up questions after the baseline | - | removed: closures, privacy and deep-dive requests during the pass moved to the C3.1 time plan, "why not sort by rating" to C3.2.3; its other questions are deep dives that C3.3 to C3.6 hold |
| C3.4 | Geographic retrieval | C3.3 | Geographic retrieval |
| C3.4.1 | Geographic cells and radius queries | C3.3.1 | Geographic cells and radius queries |
| C3.4.2 | Density and the adaptive radius | C3.3.2 | Density and the adaptive radius |
| C3.4.3 | Distance and travel time | C3.3.3 | Distance and travel time |
| C3.4.4 | Time of day and opening hours | C3.3.4 | Time of day and opening hours |
| C3.5 | Training data and labels | C3.4 | Training data and labels |
| C3.5.1 | Proxy labels and the true goal | C3.4.1 | Training rows and proxy labels |
| C3.5.2 | Delayed and noisy visit labels | C3.4.2 | Delayed and noisy visit labels |
| C3.5.3 | Imbalance, sampling and calibration | C3.4.3 | Imbalance, sampling and calibration |
| C3.5.4 | Position bias and feedback loops | C3.4.4 | Position bias and feedback loops |
| C3.5.5 | Leakage and time-based splits | C3.4.5 | Leakage and time-based splits |
| C3.5.6 | Location privacy and consent | C3.4.6 | Location privacy and consent |
| C3.6 | Features | C3.5 | Features |
| C3.6.1 | User, place and context features | C3.5.1 | User, place and context features |
| C3.6.2 | Photos and reviews as embeddings | C3.5.2 | Photos and reviews as embeddings |
| C3.6.3 | Freshness of place data | C3.5.3 | Freshness of place data |
| C3.6.4 | Missing data and cold start | C3.5.4 | Missing data and cold start |
| C3.6.5 | Training-serving consistency | C3.5.5 | Training-serving consistency |
| C3.7 | Modeling | C3.6 | Modeling |
| C3.7.1 | Two-tower retrieval with location | C3.6.1 | Two-tower retrieval with location |
| C3.7.2 | DCNv2 ranker with multi-task heads | C3.6.2 | DCNv2 ranker with multi-task heads |
| C3.7.3 | Multi-stage trade-offs | C3.6.3 | Multi-stage trade-offs |
| C3.7.4 | Scaling the ranker to Wukong | C3.6.4 | Upgrading the ranker to Wukong |
| C3.8 | Evaluation and deployment | C3.7 | Evaluation and deployment |
| C3.8.1 | Offline evaluation with location-aware splits | C3.7.1 | Offline evaluation with location-aware splits |
| C3.8.2 | Online metrics and the A/B test | C3.7.2 | Online metrics and the A/B test |
| C3.8.3 | Staged rollout, guardrails and rollback | C3.7.3 | Staged rollout, guardrails and rollback |
| C3.9 | Connections and summary | C3.8 | Connections and summary |

### C3 C1's frame applied (2026-12-13)

At the collaborator's request C3 took C1's frame: the facts of the root moved into Problem navigation,
which now has C1's six topics and says what, not how; the data and features branches follow the six-part
order; and every topic has the two layers (`partc-preferences.md`, P2 to P4 and P6). Geographic retrieval
stays C3.3, before the data branch, because later branches build on it (R3). No content was dropped. The
figure `viz-C3-2-3-funnel` is now `viz-C3-2-5-funnel`, and its arrow marker `arr-C3-2-3` is `arr-C3-2-5`.

| Old | Old title | New | New title |
|---|---|---|---|
| C3.1 | The prompt | C3.1 | The prompt (its facts table moved into Problem navigation) |
| C3.2 | Problem navigation | C3.2 | Problem navigation |
| C3.2.1 | Clarifying questions | C3.2.1 to C3.2.6 | each question moved to the topic it decides: the goal and the success action to C3.2.1 and C3.2.2, the counts to C3.2.4, the budget to C3.2.5, the limits to C3.2.6 |
| - | - | C3.2.1 | Business objectives (new; the goal tiers also stay in C3.7.2) |
| C3.2.2 | Success actions and the objective | C3.2.2 | Model objective |
| C3.2.2 | Success actions and the objective | C3.2.3 | Expected-value score (log loss and AUC moved to C3.4.4) |
| C3.2.3 | Scale, latency and stages | C3.2.4 | Scale |
| C3.2.3 | Scale, latency and stages | C3.2.5 | Latency budget and stages (the model names moved to C3.3.1 and the C3.6 opening) |
| - | - | C3.2.6 | Other constraints (new) |
| C3.3, C3.3.n | Geographic retrieval | C3.3, C3.3.n | Geographic retrieval (C3.3.1 gained the two-tower model and the ANN index) |
| C3.4 | Training data and labels | C3.4 | Training data and labels |
| - | - | C3.4.1 | Impression logs and the collection window (new, from core A2.1) |
| C3.4.1 | Training rows and proxy labels | C3.4.2 | Training rows and proxy labels |
| C3.4.2 | Delayed and noisy visit labels | C3.4.3 | Delayed and noisy visit labels |
| C3.4.5 | Leakage and time-based splits | C3.4.4 | Data split and leakage |
| C3.4.3 | Imbalance, sampling and calibration | C3.4.5 | Imbalance, sampling and calibration |
| C3.4.4 | Position bias and feedback loops | C3.4.6 | Biases in logged data and exploration |
| C3.4.6 | Location privacy and consent | C3.4.7 | Location privacy and consent |
| C3.5 | Features | C3.5 | Features |
| C3.5.1 | User, place and context features | C3.5.1 | Feature groups (its one-hot paragraph moved to C3.5.2) |
| - | - | C3.5.2 | Categorical features: one-hot and embeddings (new: from old C3.5.1 and C3.5.4, and core A3.2) |
| - | - | C3.5.3 | Numeric features: scaling, buckets and missing values (new: from old C3.5.4, and core A3.3) |
| C3.5.2 | Photos and reviews as embeddings | C3.5.4 | Photos and reviews: pretrained encoders |
| C3.5.3 | Freshness of place data | C3.5.5 | Freshness of place data |
| C3.5.4 | Missing data and cold start | C3.5.6 | Cold start (its category row went to C3.5.2, its numbers and missing values to C3.5.3) |
| C3.5.5 | Training-serving consistency | C3.5.7 | Training-serving consistency |
| C3.6, C3.6.n | Modeling | C3.6, C3.6.n | Modeling (DCNv2 is now defined at the opening) |
| C3.7, C3.7.n | Evaluation and deployment | C3.7, C3.7.n | Evaluation and deployment |
| C3.8 | Connections and summary | C3.8 | Connections and summary |

### C3 C1's frame and design applied (2026-12-27)

At the reader's request C3 took C1's current frame and design decisions: the data challenges are a branch of
their own (C3.6), Modeling is now Rules and models (C3.7) with the eligibility rules first, and Evaluation (C3.8)
and Deployment (C3.9) are two branches. Nine topics are numbered into 29 parts (h4 headings, with ids such as
`pC3-7-3-1`). The upgrade of the ranker is the InterFormer ranker in place of Wukong. Geographic retrieval stays C3.3,
before the data branch (R3). The figures `viz-C3-map`, `viz-C3-2-5-funnel`, `viz-C3-3-1-cells` and `viz-C3-8-graph` keep their ids;
`viz-C3-7-2-2-arch`, `viz-C3-7-3-2-arch`, `viz-C3-7-4-2-user-tower` and `viz-C3-7-4-2-mixed-tower` are new. `partc-preferences.md`
lists what left the page.

| Old | Old title | New | New title |
|---|---|---|---|
| C3.1 | The prompt | C3.1 | The prompt (eight branches in place of six; the time plan follows them) |
| C3.2, C3.2.1 to C3.2.4 | Problem navigation | the same | the same titles (C3.2.2 gained the hide as an auxiliary task; C3.2.3 says that its formula shows two of the four terms) |
| C3.2.5 | Latency budget and stages | C3.2.5, C3.7.1 | the budget, the stages and their counts stay; the eligibility rules are taught in C3.7.1 Eligibility rules |
| C3.2.6 | Other constraints | C3.2.6, C3.7.1 | the constraints stay; how each hard rule runs is in C3.7.1 |
| C3.3, C3.3.1 to C3.3.4 | Geographic retrieval | the same | the same titles (C3.3.1: an exact scan inside a radius, an ANN index only without one) |
| C3.4 | Training data and labels | C3.4 | Training data and labels (three topics) |
| C3.4.1 | Impression logs and the collection window | C3.4.1 | Impression logs and the collection window |
| C3.4.2 | Training rows and proxy labels | C3.4.2 | Labels and the label join |
| C3.4.3 | Delayed and noisy visit labels | C3.4.2 | Labels and the label join (consent, detection, attribution, joining) |
| C3.4.3 | Delayed and noisy visit labels | C3.6.1.3 | Delayed and noisy visits (the delay, the noise); "why not visits as the primary metric" is in C3.8.1 |
| C3.4.4 | Data split and leakage | C3.6.3.1 | Data leakage; "why AUC alone is not enough" is in C3.8.1 |
| C3.4.5 | Imbalance, sampling and calibration | C3.6.4.1 | Imbalanced labels: negative downsampling |
| C3.4.5 | Imbalance, sampling and calibration | C3.6.4.2 | Calibration (two steps: the training correction, then the bucket layer) |
| C3.4.6 | Biases in logged data and exploration | C3.6.1.1 | Biases in logged data and exploration; exposure as a monitor is in C3.9.1 |
| C3.4.7 | Location privacy and consent | C3.4.3 | Location privacy and consent (with the list of visited places as location data) |
| C3.5 | Features | C3.5 | Features (three topics) |
| C3.5.1 | Feature groups | C3.5.1 | Feature groups (one table of six groups) |
| C3.5.1 | Feature groups | C3.5.2 | Keeping serving features real-time (its counters and its smoothed rating) |
| C3.5.2 | Categorical features: one-hot and embeddings | C3.5.3.1 | Categorical features |
| C3.5.3 | Numeric features: scaling, buckets and missing values | C3.5.3.2 | Numeric features |
| C3.5.4 | Photos and reviews: pretrained encoders | C3.5.3.3 | Photos and reviews |
| - | - | C3.5.3, C3.5.3.4 | Feature engineering by type (new, the topic of the four parts); Sequence features (new) |
| C3.5.5 | Freshness of place data | C3.5.2 | Keeping serving features real-time |
| C3.5.6 | Cold start | C3.6.2.1 | Cold start |
| C3.5.7 | Training-serving consistency | C3.6.2.2 | Training-serving consistency; shadow mode as a check for skew is in C3.9.3 |
| - | - | C3.6 | Data challenges and their fixes (new branch: C3.6.1 Labels, C3.6.2 Features, C3.6.3 Time, C3.6.4 Probabilities) |
| - | - | C3.6.1.2 | Sample selection bias (new: the click step and the consent step) |
| - | - | C3.6.3.2 | Drift (new) |
| C3.6 | Modeling | C3.7 | Rules and models |
| - | - | C3.7.1 | Eligibility rules (from old C3.2.5, C3.2.6 and C3.3) |
| C3.6.1 | Two-tower retrieval with location | C3.7.2, C3.7.2.1 to C3.7.2.5 | Two-tower retrieval: Overview, Architecture, Training, Inference, Additional retrieval sources |
| C3.6.2 | DCNv2 ranker with multi-task heads | C3.7.3, C3.7.3.1 to C3.7.3.4 | The DCNv2 ranker: Overview, Architecture, Training, Inference |
| C3.6.3 | Multi-stage trade-offs | C3.7.5 | Trade-offs across stages |
| C3.6.4 | Upgrading the ranker to Wukong | C3.7.4, C3.7.4.1 to C3.7.4.4 | The InterFormer ranker: Overview, Architecture, Training, Inference (the rules of the upgrade stay; Wukong is one row of the table of models in C3.7.3.1) |
| C3.7 | Evaluation and deployment | C3.8, C3.9 | Evaluation; Deployment |
| C3.7.1 | Offline evaluation with location-aware splits | C3.6.3.1 | Data leakage (the split, the held-out cities, the candidates as serving saw them) |
| C3.7.1 | Offline evaluation with location-aware splits | C3.8.1 | Offline and online metrics (the metrics per stage, AUC per request, the segments, the two references) |
| C3.7.2 | Online metrics and the A/B test | C3.8.1 | Offline and online metrics (the tiers of online metrics) |
| C3.7.2 | Online metrics and the A/B test | C3.8.3 | A/B test design (the split unit, the duration, interference) |
| - | - | C3.8.2, C3.8.2.1 to C3.8.2.3 | Evaluating each model (new; one part per model) |
| C3.7.3 | Staged rollout, guardrails and rollback | C3.9.3 | Staged rollout and rollback |
| C3.7.3 | Staged rollout, guardrails and rollback | C3.9.1 | Monitoring (the guardrails as checks after the launch, in four groups) |
| - | - | C3.9.2 | Offline retraining and online learning (new; the retrains of old C3.4.1, C3.5.5 and C3.6.1) |
| C3.8 | Connections and summary | C3.10 | Connections and summary |

## C4 Interview design: ranking for value (Section C)

Renumbered on 2026-12-12, when the Baseline branch (old C4.3) was removed at the collaborator's request.
The page is now one full design: the first pass through the topics marked "In every answer" does the work
the Baseline branch did. Every branch after it moved up by one. Two topics were retitled: old C4.4.4
"Imbalance and calibration checks" is now C4.3.4 "Imbalance and calibration", and old C4.7.3 "Scaling to
Wukong" is now C4.6.3 "Upgrading the ranker to Wukong". The rows marked "-" have no new topic; the last
column says where their content went. Figure ids: `viz-C4-9-graph` is now `viz-C4-8-graph`, and its arrow
markers `mk-C4-9` and `mk-C4-9-on` are now `mk-C4-8` and `mk-C4-8-on`. `viz-C4-map`,
`viz-C4-2-2-contrast` and `viz-C4-2-3-budget` keep their ids.

| Old | Old title | New | New title |
|---|---|---|---|
| C4.1 | The prompt: rank ads by bid x pCTR x pCVR | C4.1 | The prompt: rank ads by bid x pCTR x pCVR |
| C4.2 | Problem navigation | C4.2 | Problem navigation |
| C4.2.1 | Clarifying questions | C4.2.1 | Clarifying questions |
| C4.2.2 | Value and engagement ranking | C4.2.2 | Value and engagement ranking |
| C4.2.3 | Scale, latency and stages | C4.2.3 | Scale, latency and stages |
| C4.3 | Baseline | - | removed: the branch became the first pass through the topics marked "In every answer" (C4.1 time plan) |
| C4.3.1 | Objective, labels and metrics | - | removed: the objective table and log loss moved to C4.2.2, the labels and the attribution window to C4.3.1; the metrics were already in C4.7.1 and C4.7.2 |
| C4.3.2 | DCNv2 with two heads | - | removed: the input x0, the cross and deep networks, the parameter table and the training settings moved to C4.6.1 |
| C4.3.3 | Calibration and the auction | - | removed: the calibrator on the serving path moved to C4.2.3, Platt scaling and isotonic regression to C4.3.4; the uniform-error case is C4.5.1 |
| C4.3.4 | Serving, evaluation and launch | - | removed: the request path and "log and wait" moved to C4.2.3; the offline checks, online metrics, launch steps and rollback were already in C4.3.5, C4.7.1, C4.7.2 and C4.7.4 |
| C4.3.5 | Follow-up questions after the baseline | - | removed: each part it left out has its own topic; the advice on which deep dives to offer first moved to the C4.1 time plan |
| C4.4 | Training data and labels | C4.3 | Training data and labels |
| C4.4.1 | Clicks, purchases and attribution windows | C4.3.1 | Clicks, purchases and attribution windows |
| C4.4.2 | Sample selection bias and CTCVR | C4.3.2 | Sample selection bias and CTCVR |
| C4.4.3 | Delayed purchases | C4.3.3 | Delayed purchases |
| C4.4.4 | Imbalance and calibration checks | C4.3.4 | Imbalance and calibration |
| C4.4.5 | Feedback loops and leakage | C4.3.5 | Feedback loops and leakage |
| C4.5 | Features | C4.4 | Features |
| C4.5.1 | Feature groups | C4.4.1 | Feature groups |
| C4.5.2 | Embeddings and pretrained encoders | C4.4.2 | Embeddings and pretrained encoders |
| C4.5.3 | Cold start for new ads | C4.4.3 | Cold start for new ads |
| C4.5.4 | Training-serving consistency | C4.4.4 | Training-serving consistency |
| C4.6 | Objective and pricing | C4.5 | Objective and pricing |
| C4.6.1 | Expected revenue per impression | C4.5.1 | Expected revenue per impression |
| C4.6.2 | User-experience terms | C4.5.2 | User-experience terms |
| C4.6.3 | Second price and truthful bids | C4.5.3 | Second price and truthful bids |
| C4.6.4 | Budget pacing | C4.5.4 | Budget pacing |
| C4.6.5 | Bid products and order value | C4.5.5 | Bid products and order value |
| C4.7 | Modeling | C4.6 | Modeling |
| C4.7.1 | The DCNv2 multi-task ranker | C4.6.1 | The DCNv2 multi-task ranker |
| C4.7.2 | Loss choices | C4.6.2 | Loss choices |
| C4.7.3 | Scaling to Wukong | C4.6.3 | Upgrading the ranker to Wukong |
| C4.7.4 | Retrieval before the ranker | C4.6.4 | Retrieval before the ranker |
| C4.8 | Evaluation and deployment | C4.7 | Evaluation and deployment |
| C4.8.1 | Offline metrics | C4.7.1 | Offline metrics |
| C4.8.2 | Online metrics and guardrails | C4.7.2 | Online metrics and guardrails |
| C4.8.3 | A/B tests with shared budgets | C4.7.3 | A/B tests with shared budgets |
| C4.8.4 | Staged rollout and rollback | C4.7.4 | Staged rollout and rollback |
| C4.9 | Connections and summary | C4.8 | Connections and summary |

### C4 C1's frame applied (2026-12-13)

At the collaborator's request C4 took C1's frame: the facts of the root moved into Problem navigation,
which now has C1's six topics and says what, not how; the data and features branches follow the six-part
order; the bid is named with its unit (P5); and every topic has the two layers (`partc-preferences.md`, P2
to P6). The value of an impression and the second price moved into Problem navigation as its scoring step,
as C1.2.3 Ad auction holds them. Objective and pricing stays before Modeling, because Modeling and
Evaluation use its topics (R3). No content was dropped. The figure `viz-C4-2-2-contrast` is now
`viz-C4-2-3-contrast`, and `viz-C4-2-3-budget` is `viz-C4-2-5-budget`, with their inner ids renamed the
same way; the one-line lead-in before each figure moved into its caption.

| Old | Old title | New | New title |
|---|---|---|---|
| C4.1 | The prompt | C4.1 | The prompt (its scene table moved: the facts to C4.2.4, the goal to C4.2.1, the latency to C4.2.5) |
| C4.2 | Problem navigation | C4.2 | Problem navigation |
| C4.2.1 | Clarifying questions | C4.2.1 | Business objectives (its rows also went to C4.2.2, C4.2.4, C4.2.5, C4.2.6 and C4.6.4) |
| - | - | C4.2.2 | Model objective (new) |
| C4.2.2 | Value and engagement ranking | C4.2.3 | Value ranking and the ad auction (with old C4.5.1 and C4.5.3) |
| - | - | C4.2.4 | Scale (new: the facts of the root, one question each) |
| C4.2.3 | Scale, latency and stages | C4.2.5 | Latency budget and stages (the model names moved to C4.6.4 and the C4.6 opening) |
| - | - | C4.2.6 | Other constraints (new) |
| C4.3 | Training data and labels | C4.3 | Training data and labels |
| C4.3.1 | Clicks, purchases and attribution windows | C4.3.1 | Impression logs and the collection window |
| C4.3.1 | Clicks, purchases and attribution windows | C4.3.2 | Labels and the label join |
| C4.3.2 | Sample selection bias and CTCVR | C4.3.3 | Sample selection bias and CTCVR |
| C4.3.3 | Delayed purchases | C4.3.4 | Delayed purchases |
| C4.3.5 | Feedback loops and leakage | C4.3.5 | Data split and leakage |
| C4.3.4 | Imbalance and calibration | C4.3.6 | Imbalanced labels: negative downsampling |
| C4.3.4 | Imbalance and calibration | C4.3.7 | Calibration |
| C4.3.5 | Feedback loops and leakage | C4.3.8 | Biases in logged data and exploration |
| C4.4 | Features | C4.4 | Features |
| C4.4.1 | Feature groups | C4.4.1 | Feature groups |
| C4.4.1 | Feature groups | C4.4.2 | Counters and freshness |
| C4.4.2 | Embeddings and pretrained encoders | C4.4.3 | Categorical features: one-hot and embeddings |
| C4.4.1 | Feature groups | C4.4.4 | Numeric features: scaling, buckets and missing values (with core A3.3) |
| C4.4.2 | Embeddings and pretrained encoders | C4.4.5 | Text, image, video and audio: pretrained encoders |
| C4.4.3 | Cold start for new ads | C4.4.6 | Cold start |
| C4.4.4 | Training-serving consistency | C4.4.7 | Training-serving consistency |
| C4.5 | Objective and pricing | C4.5 | Objective and pricing |
| C4.5.1 | Expected revenue per impression | C4.2.3 | merged into Value ranking and the ad auction |
| C4.5.2 | User-experience terms | C4.5.1 | User-experience terms |
| C4.5.3 | Second price and truthful bids | C4.2.3 | merged into Value ranking and the ad auction |
| C4.5.4 | Budget pacing | C4.5.2 | Budget pacing |
| C4.5.5 | Bid products and order value | C4.5.3 | Bid products and order value |
| C4.6 to C4.8 | Modeling, Evaluation and deployment, Connections and summary | C4.6 to C4.8 | unchanged numbers and titles; DCNv2 is now defined at the C4.6 opening, two-tower and the ANN index in C4.6.4 |

### C4 merged into C1 (2026-12-13)

At the collaborator's request C4 was merged into C1 and its page was deleted (see "C1 C4 merged in" above).
C4's purchases are C1's conversions, its sellers are C1's advertisers, and its numbers were restated on
C1's assumed values; C4's own example auction (ads D, E and F) kept its numbers. Facts that C1 already
stated were not repeated. C4's map and its graph (`viz-C4-map`, `viz-C4-8-graph`) are not kept: C1's map
and graph draw the merged tree, and C4's dashed links that still hold are C1 links now.

| C4 | C4 title | C1 | C1 title |
|---|---|---|---|
| C4.1 | The prompt: rank ads by bid x pCTR x pCVR | C1.1 | The prompt (C4's prompt is its narrower wording) |
| C4.2 | Problem navigation | C1.2 | Problem navigation |
| C4.2.1 | Business objectives | C1.2.1 | Business objectives |
| C4.2.2 | Model objective | C1.2.2 | Model objective |
| C4.2.3 | Value ranking and the ad auction | C1.2.3 | Ad auction (mixed bid types, several slots, GSP and VCG to C1.7.1) |
| C4.2.4 | Scale | C1.2.4 | Scale |
| C4.2.5 | Latency budget and stages | C1.2.5 | Latency budget and stages |
| C4.2.6 | Other constraints | C1.2.6 | Other constraints |
| C4.3 | Training data and labels | C1.3 | Training data and labels |
| C4.3.1 | Impression logs and the collection window | C1.3.1 | Impression logs and the collection window |
| C4.3.2 | Labels and the label join | C1.3.2 | Labels and the label join |
| C4.3.3 | Sample selection bias and CTCVR | C1.3.3 | Sample selection bias and CTCVR |
| C4.3.4 | Delayed purchases | C1.3.4 | Delayed conversions |
| C4.3.5 | Data split and leakage | C1.3.5 | Data split and leakage |
| C4.3.6 | Imbalanced labels: negative downsampling | C1.3.6 | Imbalanced labels: negative downsampling |
| C4.3.7 | Calibration | C1.3.7 | Calibration |
| C4.3.8 | Biases in logged data and exploration | C1.3.8 | Biases in logged data and exploration |
| C4.4 | Features | C1.4 | Features |
| C4.4.1 to C4.4.7 | the seven feature topics | C1.4.1 to C1.4.7 | the same seven titles |
| C4.5 | Objective and pricing | C1.7 | Auction and pacing |
| C4.5.1 | User-experience terms | C1.7.4 | Ad load |
| C4.5.2 | Budget pacing | C1.7.3 | Budget pacing |
| C4.5.3 | Bid products and order value | C1.7.2 | Return on ad spend and order value |
| C4.6 | Modeling | C1.5 | Modeling |
| C4.6.1 | The DCNv2 multi-task ranker | C1.5.2, C1.5.3 | The DCNv2 ranker; Multi-task heads (the P(hide) head to C1.7.4, the order-value head to C1.7.2) |
| C4.6.2 | Loss choices | C1.5.4 | Loss choices (the order-value loss to C1.7.2, the P(hide) loss to C1.7.4) |
| C4.6.3 | Upgrading the ranker to Wukong | C1.5.5 | Upgrading the ranker to Wukong |
| C4.6.4 | Retrieval before the ranker | C1.5.1 | Two-tower retrieval |
| C4.7 | Evaluation and deployment | C1.6 | Evaluation and deployment |
| C4.7.1 | Offline metrics | C1.6.1 | Offline and online metrics |
| C4.7.2 | Online metrics and guardrails | C1.6.1 | Offline and online metrics |
| C4.7.3 | A/B tests with shared budgets | C1.6.2 | A/B tests with shared budgets |
| C4.7.4 | Staged rollout and rollback | C1.6.3 | Rollout and rollback |
| C4.8 | Connections and summary | C1.8 | Connections and summary |
