# core

old content lines 5196, new 6778; exact 4819, edited 334, missing 43
words: old 72348, new 120651

## Missing (no new line with similarity >= 0.6)

- [core/section-1-foundation/1.3-contrastive-learning-retrieval.md] (0.51) - **Scale does not matter.** Multiplying every p by a constant adds the same term to every logit in the row, and softmax ignores a constant shift.
    nearest: scale does not matter. multiplying every p by a constant adds the same term to every logit in the row, and softmax ignores a constant shift. this holds when every negative in the row comes from one sa
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.53) | Signal | Rate | Feedback | Issue |
    nearest: signal training-set rate (after downsampling) product rate feedback issue
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.58) | Engagement | 2-5% | Delayed | High-value signal, but sparse |
    nearest: engagement 2% of rows (4% of clicks) #% of impressions (4% of plays; range 2-5% of plays, #) delayed high-value signal, but sparse
- [core/section-2-data-pipeline/2.4-labeling-strategy.md] (0.45) - Accept this; ranking stage filters out low-quality clicks
    nearest: accept the ceiling. offline as a filter for obvious failures, not a predictor of lift.
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (0.41) Position 1: shown to 100% of users -> 50% click
    nearest: position 1: #
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (0.39) Position 5: shown to 100% of users -> 30% click
    nearest: position bias the largest single distortion in click logs
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (0.42) Position 10: shown to 100% of users -> 10% click
    nearest: for each position i=10 to 20:
- [core/section-3-retrieval-stage/3.3-vector-search-faiss.md] (0.58) - Highest impact: a mismatch changes the results of every query, and no error is raised. If the items were not normalized when the index was built, every distance is wrong. If only the query is unnormalized, its length changes which cells an L2 index probes. (Corrected 2026-12-07: said a mismatch "i
    nearest: highest impact: if the item vectors were indexed without the normalization used in training, every distance is wrong, the results of every query change, and no error is raised. (corrected 2026-12-07: 
- [core/section-3-retrieval-stage/3.3-vector-search-faiss.md] (0.45) - Fastest to verify: confirm embeddings were normalized both when building the index and when querying
    nearest: fastest to verify: check the norms of a sample of indexed item vectors (each should be #), then of a few query vectors at serving
- [core/section-4-ranking-stage/4.3-multitask-weight-tuning-ab-testing.md] (0.49) - CTR down 3.5% (acceptable; watch time > clicks)
    nearest: alarm if watch time per click drops 2%
- [core/section-4-ranking-stage/4.5-ranking-architecture-dcnv2.md] (0.46) - Rank chosen by measurement: raise r until the validation metric stops improving; 32 here
    nearest: overfitting has one unmistakable signature: training loss keeps falling while validation loss stops falling, then rises.
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (0.46) 1. Increase L2 to 0.01-0.05
    nearest: weight too low - increase from 30 to 50
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (0.52) - Check gradient norms (should be 0.01-0.1)
    nearest: gradnorm per-head gradient norms at the shared layer
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (0.53) - Inspect its gradient norms (are they in the 0.01-0.1 band?)
    nearest: gradnorm per-head gradient norms at the shared layer
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (0.4) - Example: 1M->400k params, 63% latency reduction, <0.5% performance loss
    nearest: examples: views, engagement counts, latency metrics
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.0) = 0.624 + 514.8 + 24.45 + 5.0 = 544.874
    nearest: 
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.55) | Rare features and ID embedding rows | a rarely updated row learns slowly at a learning rate tuned for frequent rows | keeps up |
    nearest: rare features and id embedding rows a rarely updated row learns slowly at a learning rate tuned for frequent rows a rare row gets a full-size step when it does get a gradient; but dense adamw also dec
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.53) Phase 1 (epochs 0-10): Linearly increase from 0 -> max_lr
    nearest: phase 1 (hours 0-1): canary
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.51) Phase 3 (epochs 100+): Constant min_lr (plateau)
    nearest: phase 1 (hours 0-1): canary
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.57) - [ ] Hyperparameters configured (lr=0.001, batch=256, lambda=0.001)
    nearest: [ ] hyperparameters configured (lr=#, batch=256, adamw weight decay=# on dense layers; row-wise adagrad and no decay on embedding tables)
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.51) - [ ] Optimizer chosen (AdamW recommended, see Optimization above)
    nearest: [ ] optimizer chosen (adamw for the dense layers, row-wise adagrad for the embedding tables; see #, this ranker's optimizer split)
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.52) - [ ] Check gradient norms (0.01-0.1 range)
    nearest: gradnorm per-head gradient norms at the shared layer
- [core/section-4-ranking-stage/4.8-ab-testing-production-experimentation.md] (0.46) **Gradual Rollout (Recommended).** This is the launch schedule after a SHIP decision, not the experiment schedule above:
    nearest: the measured difference is then smaller than the true effect, and the experiment understates its
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.49) 3. DAU is up 0.5%, so retention is not being harmed
    nearest: dau business the retention check
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.57) - DAU up 0.5%, so no retention harm
    nearest: dau business the retention check
- [core/section-6-evaluation-production/6.1-evaluation-offline.md] (0.4) finalize means a test period starting the instant training ends reads labels still settling.
    nearest: each fold leaves a gap before its test period, as long as the label window, so the last training rows have complete labels (#, collection window). features are computed point-in-time in every fold (#)
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.45) 1. compare query to nlist centroids
    nearest: search query interpretation, source, recency
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.44) 2. scan every vector in the nprobe selected cells   <- dominates
    nearest: find the nprobe nearest cells (hnsw over the centroids, #)
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.41) distance ops (the scan)     1,920,000
    nearest: the scan 30,000 items x 64 dims = 1,920,000 operations
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.55) heap ops at K=100             199,316
    nearest: heap ops at k=100 199,316 (worst case: log2(k) per scanned vector)
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.48) The 1.6% does not depend on nprobe: both the scan and the heap work grow with the
    nearest: every system. the others depend on what the models read and how they train.
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.4) Saving 3ms out of 50ms needs a 6% cut. Changing K gets ~1.6%, in the cheapest
    nearest: run a/b tests longer, because both arms keep changing during the test.
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.54) part of the loop. **The levers that actually move IVF latency are nprobe and
    nearest: 0.03ms. the levers that change index work are nprobe and nlist (#),
- [core/section-6-evaluation-production/6.6-production-serving-infrastructure.md] (0.57) **Before shipping new model:**
    nearest: before training:
- [core/section-6-evaluation-production/6.6-production-serving-infrastructure.md] (0.56) 1. **Offline validation:** nDCG, recall metrics on test set
    nearest: offline validation: ndcg, recall, and per-head auc and log loss on the test set (#). it costs no traffic, so it runs first.
- [core/section-6-evaluation-production/6.6-production-serving-infrastructure.md] (0.54) 2. **Canary deployment:** 1% traffic for 1 hour (1% of 10M DAU is 100k users per day; one hour sees a fraction of them)
    nearest: canary: 1% of traffic for 1 hour (1% of 10m dau is 100k users per day; one hour sees a fraction of them), watching crashes, errors and latency. it is a safety check only, because an hour of data measu
- [core/section-6-evaluation-production/6.6-production-serving-infrastructure.md] (0.58) 3. **Monitor metrics:** CTR, latency, errors
    nearest: monitor for crashes, errors, latency
- [core/section-6-evaluation-production/6.6-production-serving-infrastructure.md] (0.27) 4. **Gradual rollout:** 1% -> 10% -> 50% -> 100% over 3 days
    nearest: (fixed 2026-12-11: said "if canary ok: gradual rollout", which skipped the a/b test. [[r02]] entry 48.)
- [core/section-6-evaluation-production/6.6-production-serving-infrastructure.md] (0.55) 5. **A/B test:** Compare against previous model
    nearest: compare training curves against the previous known-good run
- [core/section-6-evaluation-production/6.6-production-serving-infrastructure.md] (0.41) Model staleness       < 24h     > 48h
    nearest: no model training needed
- [core/section-6-evaluation-production/6.6-production-serving-infrastructure.md] (0.59) - [ ] If canary OK: gradual rollout
    nearest: [ ] if canary bad: rollback + investigate
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.19) Parts 1.4 and below.
    nearest: about 3 hours in the workflow below. the 6-12 hour cadence is a choice above that minimum.
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.0) any of them (Part 5.1)
    nearest: 

## Edited

- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) - (Corrected 2026-12-07: listed "likes, comments, gifts" and "direct revenue". The engagement head in this system predicts none / like / share / rewatch, Parts 2.4 and 4.1.)
    new: (corrected 2026-12-07: listed "likes, comments, gifts" and "direct revenue". the engagement head in this system predicts none / like / share / rewatch, # and #.)
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (1.0) **If you could ship only ONE signal today, which?** Click. It is fast, dense, and has the shortest feedback delay: the click comes seconds after the impression and is collected within about 5 minutes (Part 2.5). So you can train and iterate quickly. (Corrected 2026-12-07: said click "has no feedback
    new: if you could ship only one signal today, which? click. it is fast, dense, and has the shortest feedback delay: the click comes seconds after the impression and is collected within about 5 minutes (#). so you can train and iterate quickly. (corrected 2026-12-07: said click "has no feedback delay".) y
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (1.0) **Signals and goals.** Retention, DAU and revenue are the real goals, but they cannot be training labels. So the system checks them in a different place: the A/B test that decides whether a model ships (Part 4.3). (Added 2026-12-08, review R02 entry 24: this section listed only the three training si
    new: signals and goals. retention, dau and revenue are the real goals, but they cannot be training labels. so the system checks them in a different place: the a/b test that decides whether a model ships (#). (added 2026-12-08, review r02 entry 24: this # listed only the three training signals and never s
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (1.0) - **Why they are not labels.** The ranker scores one (user, video) pair at a time, so each training label must belong to one impression. A user shown 200 videos on Monday who returns on Tuesday gives one return, and no single impression earned it. Copying it into all 200 rows gives a skipped video t
    new: why they are not labels. the ranker scores one (user, video) pair at a time, so each training label must belong to one impression. a user shown 200 videos on monday who returns on tuesday gives one return, and no single impression earned it. copying it into all 200 rows gives a skipped video the sam
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) - **Two evaluations.** Offline evaluation scores the model's predictions of the labels on a held-out log: AUC and log loss per head (Part 4.2), Precision@10 and nDCG@10 for the list (Part 6.1). The A/B test measures the goals on real users, and re-measures the label metrics on live traffic as its pr
    new: two evaluations. offline evaluation scores the model's predictions of the labels on a held-out log: auc and log loss per head (#), precision@10 and ndcg@10 for the list (#). the a/b test measures the goals on real users, and re-measures the label metrics on live traffic as its primary tier (#). a mo
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (1.0) - **Where they are checked.** The A/B test reads three tiers (Part 4.3): primary (CTR, watch time, engagement rate), guardrail (DAU, session length, D7 retention, churn) and business (revenue, creator satisfaction). DAU is a guardrail for a ranking change, because one change rarely moves it measurab
    new: where they are checked. the a/b test reads three tiers (#): primary (ctr, watch time, engagement rate), guardrail (dau, session length, d7 retention, churn) and business (revenue, creator satisfaction). dau is a guardrail for a ranking change, because one change rarely moves it measurably in two wee
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) | Watch time (dwell time on other surfaces) | one click | 5-30 min | harder to fake than a click | delayed, noisy; raw seconds favour long videos (Part 2.4) | label (watch>30s); primary |
    new: watch time (dwell time on other surfaces) one click 5-30 min harder to fake than a click delayed, noisy; raw seconds favour long videos (#) label (watch 30s); primary
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) | Completion rate | one click | 5-30 min | removes the long-video advantage of raw seconds | favours short videos (Part 2.4) | monitoring metric |
    new: completion rate one click 5-30 min removes the long-video advantage of raw seconds favours short videos (#) monitoring metric
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.94) | Strong engagement | one impression | an hour or more | strongest sign of quality | positive on 2-5% of views | label; primary |
    new: strong engagement one impression an hour or more strongest sign of quality positive on 2-5% of views (plays, above) label; primary
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) - Merge by per-source quotas: each source fills its own share of the candidate list, because the sources do not share one score scale, and popularity has no per-user score (Part 6.4) (Corrected 2026-12-07: said "Rank by combined score or random interleaving", which Part 6.4 argues against for candid
    new: merge by per-source quotas: each source fills its own share of the candidate list, because the sources do not share one score scale, and popularity has no per-user score (#) (corrected 2026-12-07: said "rank by combined score or random interleaving", which # argues against for candidate generation.)
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (1.0) (Corrected 2026-12-07: the second line said "65-75%", which mixed the average with the warm-user figure. An average cannot exceed its best segment, and new users sit at 45%, so the average lands well below 75%. Parts 3.5 and 6.4 hold the per-segment numbers.)
    new: (corrected 2026-12-07: the second line said "65-75%", which mixed the average with the warm-user figure. an average cannot exceed its best segment, and new users sit at 45%, so the average lands well below 75%. # and # hold the per-segment numbers.)
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (1.0) - Item-based CF: stable (videos don't change preferences hourly); needs no user embedding, so it works from a user's first watched video, but returns nothing at zero interactions (Part 3.4). (Corrected 2026-12-07: said "works for cold users", which overstated it.)
    new: item-based cf: stable (videos don't change preferences hourly); needs no user embedding, so it works from a user's first watched video, but returns nothing at zero interactions (#). (corrected 2026-12-07: said "works for cold users", which overstated it.)
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (1.0) **Why ranking passes 50 and not 10.** Ranking scores all 100 candidates; the question is how many it forwards. Re-ranking's job is to satisfy set-level constraints (diversity, ad slots, moderation), and it can only do that if it has alternatives to choose between. Hand it exactly 10 and the only mov
    new: why ranking passes 50 and not 10. ranking scores all 100 candidates; the question is how many it forwards. re-ranking's job is to satisfy set-level constraints (diversity, ad slots, moderation), and it can only do that if it has alternatives to choose between. hand it exactly 10 and the only move le
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (1.0) **The 160ms is model time only.** End to end a request also needs network (~50ms) and client rendering (~80ms), so the budgets add up to ~290ms against a 300ms total - roughly 10ms unallocated, not 140ms. These numbers are budgets: the most time each stage may take. Most requests finish well inside 
    new: the 160ms is model time only. end to end a request also needs network (~50ms) and client rendering (~80ms), so the budgets add up to ~290ms against a 300ms total - roughly 10ms unallocated, not 140ms. these numbers are budgets: the most time each stage may take. most requests finish well inside them
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (1.0) **These counts are this system's design, not a fixed rule.** When retrieval returns thousands of candidates, a pre-ranking stage sits between retrieval and ranking (for example 3B -> 5,000 -> 300 -> 50 -> 10). See Part 3.8 (review R02 #8).
    new: these counts are this system's design, not a fixed rule. when retrieval returns thousands of candidates, a pre-ranking stage sits between retrieval and ranking (for example 3b - 5,000 - 300 - 50 - 10). see # (review r02 #8).
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (1.0) - Training leaves position out of the problem; in production every item is shown at a position, and position alone strongly changes clicks (position 1 gets about five times the clicks of position 10 for the same video and user, Part 2.5). The training logs were themselves shaped by position.
    new: training leaves position out of the problem; in production every item is shown at a position, and position alone strongly changes clicks (position 1 gets about five times the clicks of position 10 for the same video and user, #). the training logs were themselves shaped by position.
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) **Selection bias vs feedback loop.** Selection bias is the missing labels at one moment: only shown items have labels (Part 6.1). A feedback loop is that bias compounding across retrains.
    new: selection bias vs feedback loop. selection bias is the missing labels at one moment: only shown items have labels (#). a feedback loop is that bias compounding across retrains.
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) | A. The offline test measures the wrong thing | Missing labels (selection bias) | only items the previous model showed have labels; a new model's different picks count as misses, so the metric measures agreement with the old model (Part 6.1) | compare against a popularity baseline and report catalo
    new: a. the offline test measures the wrong thing missing labels (selection bias) only items the previous model showed have labels; a new model's different picks count as misses, so the metric measures agreement with the old model (#) compare against a popularity baseline and report catalog coverage (#);
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) | | Position ignored | offline leaves position out; online, position 1 gets about five times the clicks of position 10 for the same video and user (Part 2.5) | no separate detector in core; the 5x figure is the click rate of the same video and user at different positions | propensity weighting, whic
    new: position ignored offline leaves position out; online, position 1 gets about five times the clicks of position 10 for the same video and user (#) no separate detector in #; the 5x figure is the click rate of the same video and user at different positions propensity weighting, which needs p(shown) log
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.97) | | Label is not the goal | offline scores the labels; the goals (DAU, retention) are checked only online (Business Objectives and Metrics, above) | guardrail metrics in the A/B test: Treatment C, engagement +18.8%, DAU -0.5% (Part 4.3) | the tier rule: ship only with primary up and guardrails stabl
    new: label is not the goal offline scores the labels; the goals (dau, retention) are checked only online (#, business objectives & metrics) guardrail metrics in the a/b test: treatment c, engagement +#%, dau -#% (#) the tier rule: ship only with primary up and guardrails stable; a falling guardrail means
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.92) | B. The world changes after the model ships | Feedback loop | the model's choices become its next training data; offline AUC rises at every retrain (above) | catalog coverage and exposure diversity falling across retrains (Part 7.2) | exploration traffic, coverage tracked across retrains, retention
    new: b. the world changes after the model ships feedback loop the model's choices become its next training data; offline auc rises at every retrain (#, the feedback loop trap) catalog coverage and exposure diversity falling across retrains (#) exploration traffic, coverage tracked across retrains, retent
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.98) | | Concept drift | the same inputs now predict a different outcome (Part 2.5) | accuracy on recent labeled data drops while inputs are stable; a same-period held-out slice stays fine (Parts 2.5, 7.2) | retrain more often, not more regularization (Part 2.5) |
    new: concept drift the same inputs now predict a different outcome (#) accuracy on recent labeled data drops while inputs are stable; a same-period held-out slice stays fine (#) retrain more often, not more regularization (#)
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) | | Feature drift (input drift) | feature distributions, traffic or content mix move away from the training window (above, Part 7.2) | feature histograms vs the training window, a distance score such as PSI; segment shares (Part 7.2) | retrain on recent data (Part 7.2) |
    new: feature drift (input drift) feature distributions, traffic or content mix move away from the training window (above, #) feature histograms vs the training window, a distance score such as psi; segment shares (#) retrain on recent data (#)
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) | | Label delay | watch time takes 5-30 minutes, engagement 1+ hour; recent 0 labels can be late positives (Part 2.5) | no separate detector in core; known in advance from each label's window (Part 2.5) | offline training waits for complete labels; online training uses clicks only; evaluation leaves
    new: label delay watch time takes 5-30 minutes, engagement 1+ hour; recent 0 labels can be late positives (#) no separate detector in #; known in advance from each label's window (#) offline training waits for complete labels; online training uses clicks only; evaluation leaves a gap before the test peri
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) | C. The training data was not like serving | Feature leakage | a feature computed from data after the row's timestamp; random split AUC 0.92 offline, 0.65 in production (Part 2.6) | an offline score far above production; check that every feature is computable before its row's timestamp (Parts 2.6, 
    new: c. the training data was not like serving feature leakage a feature computed from data after the row's timestamp; random split auc # offline, # in production (#) an offline score far above production; check that every feature is computable before its row's timestamp (#) temporal split plus point-in-
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) | | Survivorship bias | training holds only videos that passed moderation and got views; production serves new, unvetted ones (above) | no separate detector in core; report metrics for new videos as their own segment (Part 6.1) | new videos go through content-based retrieval and exploration traffic 
    new: survivorship bias training holds only videos that passed moderation and got views; production serves new, unvetted ones (above) no separate detector in #; report metrics for new videos as their own segment (#) new videos go through content-based retrieval and exploration traffic until two-tower has 
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) | | Sample vs population | the test set is dominated by one user group (above) | report metrics by segment; an overall number hides a broken segment (Part 6.1) | report and fix by segment (Part 6.1) |
    new: sample vs population the test set is dominated by one user group (above) report metrics by segment; an overall number hides a broken segment (#) report and fix by segment (#)
- [core/section-1-foundation/1.1-problem-definition-business-objectives.md] (0.99) | | Training-serving skew | the same feature is computed differently at serving than in training (Part 7.2) | log serving features and compare with training values for the same rows (Part 7.2) | fix the pipeline; do not retrain (Part 7.2) |
    new: training-serving skew the same feature is computed differently at serving than in training (#) log serving features and compare with training values for the same rows (#) fix the pipeline; do not retrain (#)
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (0.98) - Cons: about 2x slower than ReLU; no benefit for ranking MLPs (Part 4.6)
    new: cons: about 2x slower than relu; no benefit for ranking mlps (#)
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (0.64) **Solution:** normalization keeps activations in a workable range, roughly 0.1 to 10. This is *why* the layers below exist. (Clarified 2026-12-07: this said "activations (and therefore gradients)". The 0.1 to 10 range is for activations. Part 4.6 gives a separate healthy range for per-layer gradient
    new: solution: normalization keeps activations in a workable range, roughly # to 10. this is why the layers below exist. (clarified 2026-12-07: this said "activations (and therefore gradients)". the # to 10 range is for activations. # gives a separate range for per-layer gradient norms, # to #.) that # t
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (0.99) | Few layers | the number of factors | the ranker's deep path has 4 layers (Part 4.6) |
    new: few layers the number of factors the ranker's deep path has 4 layers (#)
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (0.99) | Residual connection | gives the gradient a path that skips the product | the cross network's `+ x_l` term (Part 4.6) |
    new: residual connection gives the gradient a path that skips the product the cross network's + x l term (#)
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (0.99) - Normalizes: each feature across the samples in one batch (per-feature across batch; 256 samples in the ranking training loop, Part 4.7)
    new: normalizes: each feature across the samples in one batch (per-feature across batch; 256 samples in the ranking training loop, #)
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (1.0) **Which one for the ranking model here? BatchNorm.** Ranking trains with large batches (256 here, inside the 100-1000 range where batch statistics are reliable), so BatchNorm's statistics are stable and its main weakness does not apply. LayerNorm solves a problem this system does not have, and costs
    new: which one for the ranking model here? batchnorm. ranking trains with large batches (256 here, inside the 100-1000 range where batch statistics are reliable), so batchnorm's statistics are stable and its main weakness does not apply. layernorm solves a problem this system does not have, and costs a l
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (0.98) - Used: the ranking model's deep layers, rate 0.2-0.3 (Part 4.6)
    new: used: the ranking model's deep layers, rate #-# (#)
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (0.79) - Used: ranking model uses L2=0.001
    new: used: ranking model
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (0.61) - Used: the ranking model, in its AdamW form (Part 4.7)
    new: used: the ranking model's deep layers, rate #-# (#)
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (1.0) **Warmup is required once the learning rate is scaled up.** Early gradients are large and inconsistent. Ramp the learning rate linearly over the first few epochs, then apply cosine decay. This is why Part 4.7 prescribes warmup.
    new: warmup is required once the learning rate is scaled up. early gradients are large and inconsistent. ramp the learning rate linearly over the first few epochs, then apply cosine decay. this is why # prescribes warmup.
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (1.0) **Exception: InfoNCE.** Both rules assume a bigger batch measures the same loss with less noise. With in-batch negatives a bigger batch adds negatives, so the loss itself becomes a harder task. Neither rule transfers. Re-tune learning rate and temperature together and measure (Part 1.3).
    new: exception: infonce. both rules assume a bigger batch measures the same loss with less noise. with in-batch negatives a bigger batch adds negatives, so the loss itself becomes a harder task. neither rule transfers. re-tune learning rate and temperature together and measure (#).
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (0.99) **This project.** Ranking trains at batch 256 with AdamW at lr 0.001 (Part 4.7). Moving to batch 1024 is k = 4, so the square-root rule gives lr 0.001 -> 0.002. Keep the warmup. Retrieval's 128-256 band is set by memory, false negatives and the retrain window, not by the learning rate (Part 1.3).
    new: this project. ranking trains at batch 256 with adamw at lr # (#). moving to batch 1024 is k = 4, so the square-root rule gives lr # - #. keep the warmup. retrieval's 128-256 band is set by memory, false negatives and the retrain window, not by the learning rate (#).
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (0.99) **Check.** Loss oscillating means the learning rate is too high. Smooth but slow means too low (Part 1.3, Temperature vs Learning Rate).
    new: check. loss oscillating means the learning rate is too high. smooth but slow means too low (#, temperature vs learning rate).
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (1.0) The gradient keeps the MSE shape, error times input, with error `p - y` in place of `2 * (y_hat - y)`. The error lies between -1 and 1, and it is nonzero for negatives (Part 1.4). (Added 2026-12-09, review R02 entry 33.)
    new: the gradient keeps the mse shape, error times input, with error p - y in place of 2 (y hat - y) . the error lies between -1 and 1, and it is nonzero for negatives (#). (added 2026-12-09, review r02 entry 33.)
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (0.99) proper scoring rules (Part 6.1). (Added 2026-12-11, review R02 entry 41.)
    new: proper scoring rules (#). (added 2026-12-11, review r02 entry 41.)
- [core/section-1-foundation/1.2-neural-network-fundamentals.md] (1.0) The true class gets error `p_c - 1` (pushed up); every other class gets `p_k` (pushed down). BCE is the K = 2 case, and InfoNCE is this loss over the batch's candidates with scores divided by tau, giving `(p - y) / tau` (Part 1.3). (Added 2026-12-10, review R02 entry 39.)
    new: the true class gets error p c - 1 (pushed up); every other class gets p k (pushed down). bce is the k = 2 case, and infonce is this loss over the batch's candidates with scores divided by tau, giving (p - y) / tau (#). (added 2026-12-10, review r02 entry 39.)
- [core/section-1-foundation/1.3-contrastive-learning-retrieval.md] (0.99) **Ratio.** Mostly in-batch, a small mined fraction. In-batch negatives teach broad recall, which is retrieval's job (Part 3.7 owns the policy).
    new: ratio. mostly in-batch, a small mined fraction. in-batch negatives teach broad recall, which is retrieval's job (# owns the policy).
- [core/section-1-foundation/1.3-contrastive-learning-retrieval.md] (0.94) **No logQ on mined negatives.** The logQ correction (below, under In-Batch Negatives) subtracts log(p_j), where p_j is the probability the item was sampled as a negative. In-batch negatives are sampled by popularity, which p_j estimates. Mined negatives are selected by ANN score, so there is no popu
    new: no logq on mined negatives. the logq correction (#, popularity bias from in-batch negatives: logq correction) subtracts log(p j), where p j is the probability the item was sampled as a negative. in-batch negatives are sampled by popularity, which p j estimates. mined negatives are selected by ann sc
- [core/section-1-foundation/1.3-contrastive-learning-retrieval.md] (1.0) **More negatives is better in theory.** InfoNCE is a lower bound on mutual information that improves with log(N). A larger N is a closer approximation to a full softmax over the whole catalog. Training at batch 4096 works, which is consistent with this. SimCLR (batch 4096-8192) and CLIP (batch 32768
    new: more negatives is better in theory. infonce is a lower bound on mutual information that improves with log(n). a larger n is a closer approximation to a full softmax over the whole catalog. training at batch 4096 works, which is consistent with this. simclr (batch 4096-8192) and clip (batch 32768) ke
- [core/section-1-foundation/1.3-contrastive-learning-retrieval.md] (0.99) | Re-tuning | Learning rate and temperature both need re-tuning when the batch changes (Part 1.2, Learning Rate Scheduling) |
    new: re-tuning learning rate and temperature both need re-tuning when the batch changes (#, learning rate scheduling)
- [core/section-1-foundation/1.3-contrastive-learning-retrieval.md] (1.0) 3. **Fewer updates per epoch** - at a fixed dataset size, doubling the batch halves the number of gradient steps. At a fixed learning rate each step stays about the same size, because the update uses the mean gradient over the batch. So the model covers less ground per epoch, and the learning rate m
    new: fewer updates per epoch - at a fixed dataset size, doubling the batch halves the number of gradient steps. at a fixed learning rate each step stays about the same size, because the update uses the mean gradient over the batch. so the model covers less ground per epoch, and the learning rate must be 
- [core/section-1-foundation/1.3-contrastive-learning-retrieval.md] (1.0) **Limitation:** In-batch negatives are mostly *random* negatives, not *hard* negatives. The model faces harder negatives at inference (similar items the user did not interact with). The mechanics of adding mined negatives are in "Adding Mined Hard Negatives" above. Whether to add them is examined in
    new: limitation: in-batch negatives are mostly random negatives, not hard negatives. the model faces harder negatives at inference (similar items the user did not interact with). the mechanics of adding mined negatives are in "adding mined hard negatives" above. whether to add them is examined in # - the
- [core/section-1-foundation/1.3-contrastive-learning-retrieval.md] (1.0) **Reading the numbers.** The sharper softmax has the SMALLER error: 0.462 on the positive at T = 0.07 against 0.653 at T = 1. The gradient at T = 0.07 is about 10 times larger only because of the factor 1/T = 14.3. Under plain SGD that factor changes the step size, so T and the learning rate interac
    new: reading the numbers. the sharper softmax has the smaller error: # on the positive at t = # against # at t = 1. the gradient at t = # is about 10 times larger only because of the factor 1/t = #. under plain sgd that factor changes the step size, so t and the learning rate interact. adam divides each 
- [core/section-1-foundation/1.3-contrastive-learning-retrieval.md] (1.0) - Still improving, but slowly -> Temperature too high, or learning rate too low. Both give smooth, slow convergence (Part 1.2, Changing the Batch Size). A learning rate that is too high shows up as oscillation, not as slow progress. (Corrected 2026-12-07: this line said "learning rate too high", whi
    new: still improving, but slowly - temperature too high, or learning rate too low. both give smooth, slow convergence (#, changing the batch size). a learning rate that is too high shows up as oscillation, not as slow progress. (corrected 2026-12-07: this line said "learning rate too high", which neither
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.84) | CTR | 50%+ | Fast | Clickbait gaming, false positives |
    new: cons: clickbait gaming, false positives
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.77) | Watch Time | ~30% of impressions (60% of clicks) | Delayed | Slow feedback |
    new: watch 30s 30% of rows (60% of clicks) #% of impressions (60% of clicks) delayed slow feedback
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.98) Part 7.1 covers why, and what it costs in calibration.
    new: # covers why, and what it costs in calibration.
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.76) CTR (50%): weight = 1/0.50 = 2.0
    new: ctr (50% of training rows): weight = 1/# = #
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.82) Watch (30% of impressions): weight = 1/0.30 = 3.3
    new: watch (30% of training rows): weight = 1/# = #
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.8) Engagement (2%): weight = 1/0.02 = 50.0
    new: engagement (2% of training rows): weight = 1/# = #
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (1.0) **One correction for rare positives, not both.** Inverse-frequency task weights and `pos_weight` (Part 4.7) both correct the rare-positive problem. Inverse frequency scales a whole head's loss between heads. `pos_weight` scales the positive examples inside one head. Using both corrects the same imba
    new: one correction for rare positives, not both. inverse-frequency task weights and pos weight (#) both correct the rare-positive problem. inverse frequency scales a whole head's loss between heads. pos weight scales the positive examples inside one head. using both corrects the same imbalance twice. at
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.99) (Corrected 2026-12-07: the composite label read `watch>30%`. The threshold is 30 seconds of watching, as in Part 2.4.)
    new: (corrected 2026-12-07: the composite label read watch 30% . the threshold is 30 seconds of watching, as in #.)
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.98) Temperature belongs to the InfoNCE softmax in RETRIEVAL (Part 1.3).
    new: temperature belongs to the infonce softmax in retrieval (#).
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.97) (Part 2.4, 4.5). Its logits come straight from a
    new: (#, #). its logits come straight from a
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (1.0) **One side effect.** Dividing by T also multiplies that softmax's gradient by 1/T (Part 1.3). So in a multi-task model, a lower T raises the task's share of the total as a side effect. It changes the push split inside the softmax at the same time, so it cannot set the share on its own. The task weig
    new: one side effect. dividing by t also multiplies that softmax's gradient by 1/t (#). so in a multi-task model, a lower t raises the task's share of the total as a side effect. it changes the push split inside the softmax at the same time, so it cannot set the share on its own. the task weight sets the
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (1.0) (Corrected 2026-12-08: the table said temperature fixes "weak gradients inside a task", and an analogy treated temperature as a volume control on one task's gradient. Temperature decides how the push is split inside one softmax, and it scales that softmax's gradient by 1/T only as a side effect (Par
    new: (corrected 2026-12-08: the table said temperature fixes "weak gradients inside a task", and an analogy treated temperature as a volume control on one task's gradient. temperature decides how the push is split inside one softmax, and it scales that softmax's gradient by 1/t only as a side effect (#).
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.99) | Rare positives inside a head | `pos_weight` (Part 4.7), or inverse-frequency task weights, not both (4.4) |
    new: rare positives inside a head pos weight (#), or inverse-frequency task weights, not both (#)
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (0.99) **Loss weights are not A/B tested.** A loss weight only takes effect during training, so each arm would need its own trained model (Part 4.3). Blend weights are what an A/B test tunes. (Clarified 2026-12-08: said "Never A/B test loss weights". It can be done, with one trained model per arm; Part 4.3
    new: loss weights are not a/b tested. a loss weight only takes effect during training, so each arm would need its own trained model (#). blend weights are what an a/b test tunes. (clarified 2026-12-08: said "never a/b test loss weights". it can be done, with one trained model per arm; # gives that cost a
- [core/section-1-foundation/1.4-multitask-learning-signal-combination.md] (1.0) Before normalization, a hand-set weight on the watch head, say 0.3, partly compensated for units, and nobody could tell how much was units and how much was intent. After normalization, the same 0.3 means one thing: this head matters 30% as much. (This 0.3 is an illustration. It is not the 0.3 watch 
    new: before normalization, a hand-set weight on the watch head, say #, partly compensated for units, and nobody could tell how much was units and how much was intent. after normalization, the same # means one thing: this head matters 30% as much. (this # is an illustration. it is not the # watch weight o
- [core/section-2-data-pipeline/2.1-data-pipeline-at-scale.md] (0.98) Full dataset: 100M interactions/day (product click rate 8.5%, Part 4.8)
    new: full dataset: 100m interactions/day (product click rate #%, #)
- [core/section-2-data-pipeline/2.1-data-pipeline-at-scale.md] (0.98) Training set: negatives downsampled after sampling (Part 7.1)
    new: training set: negatives downsampled after sampling (#)
- [core/section-2-data-pipeline/2.1-data-pipeline-at-scale.md] (1.0) **Two different click rates.** 8.5% is the product rate and is what the stratified sample keeps. 50% is the rate after negative downsampling, one negative per positive, and is the rate Part 1.4's loss weights use. Both are correct; they describe different datasets.
    new: two different click rates. #% is the product rate and is what the stratified sample keeps. 50% is the rate after negative downsampling, one negative per positive, and is the rate #'s loss weights use. both are correct; they describe different datasets.
- [core/section-2-data-pipeline/2.2-feature-taxonomy.md] (0.99) - Text/image embeddings: [0.21, -0.08, 0.44, ...] (512 dims from CLIP, 64 after projection; essentially all non-zero) (Corrected 2026-12-07: said 768 dims, BERT's size; the chosen encoder is CLIP, Part 8.2.)
    new: text/image embeddings: [#, -#, #, ...] (512 dims from clip, 64 after projection; essentially all non-zero) (corrected 2026-12-07: said 768 dims, bert's size; the chosen encoder is clip, #.)
- [core/section-2-data-pipeline/2.3-feature-engineering-techniques.md] (1.0) **This system uses CLIP, not BERT + ResNet-50 (Part 8.2, Decision Record).** BERT and ResNet give two unrelated embedding spaces. The only link between them is what the click-trained tower learns from other videos' clicks. CLIP's link comes from about 400M image-text pairs before any click, so CLIP 
    new: this system uses clip, not bert + resnet-50 (#, decision record). bert and resnet give two unrelated embedding spaces. the only link between them is what the click-trained tower learns from other videos' clicks. clip's link comes from about 400m image-text pairs before any click, so clip puts both i
- [core/section-2-data-pipeline/2.3-feature-engineering-techniques.md] (0.99) **Key principle:** All features end up in comparable ranges (roughly [-1, 1] or [0, 1]) so no feature dominates the gradients, and one learning rate suits every feature (Part 4.7).
    new: key principle: all features end up in comparable ranges (roughly [-1, 1] or [0, 1]) so no feature dominates the gradients, and one learning rate suits every feature (#).
- [core/section-2-data-pipeline/2.4-labeling-strategy.md] (0.98) - High-value signal; P(any engagement) = 1 - P(none) (Part 4.5)
    new: high-value signal; p(any engagement) = 1 - p(none) (#)
- [core/section-2-data-pipeline/2.4-labeling-strategy.md] (1.0) **Production approach:** this system trains the `watch_duration > 30s` head (see Part 4.5), and tracks completion rate as a *monitoring* metric rather than a training label. Raw duration favours long videos and completion rate favours short ones (above); a fixed 30s threshold is simpler and was what
    new: production approach: this system trains the watch duration 30s head (see #), and tracks completion rate as a monitoring metric rather than a training label. raw duration favours long videos and completion rate favours short ones (above); a fixed 30s threshold is simpler and was what shipped. (correc
- [core/section-2-data-pipeline/2.4-labeling-strategy.md] (0.85) Collect 6-hour batch -> Wait ~5 min for click labels -> Retrain every 6 hours
    new: collect the latest 6-12 hours - wait ~5 min for click labels - retrain every 6-12 hours
- [core/section-2-data-pipeline/2.4-labeling-strategy.md] (0.97) labels, Part 6.6. Clarified 2026-12-07.)
    new: labels, #. clarified 2026-12-07.)
- [core/section-2-data-pipeline/2.4-labeling-strategy.md] (0.99) -> Action: manual review, or roll back the new model (Part 4.8 covers canary and rollout)
    new: action: manual review, or roll back the new model (# covers canary and rollout)
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (0.99) **Negative labels are the risk.** A 1 is final when the action happens. A 0 is final only after the action window closes. Training on recent impressions records late positives as 0: false negatives that make engagement look rarer than it is. This is why online training uses clicks only (Part 2.4), a
    new: negative labels are the risk. a 1 is final when the action happens. a 0 is final only after the action window closes. training on recent impressions records late positives as 0: false negatives that make engagement look rarer than it is. this is why online training uses clicks only (#), and why eval
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (0.77) 1. **Inverse propensity weighting (IPW).** Weight each click by 1 / the chance it was seen. Needs propensities logged at decision time and some randomness in serving (Part 6.1).
    new: inverse propensity weighting (ipw). weight each click by 1 / the chance it was seen. needs propensities logged at decision time and some randomness in serving (#). how the chance of being seen at each slot is estimated: estimating position propensities, below.
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (0.84) Training: X gets 50% clicks at slot 1 and 10% at slot 10; Y likewise
    new: training: x gets relative click rate # at slot 1 and # at slot 10; y likewise
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (0.99) | It fixes position only | a video the old model never showed still has no label (missing labels, Part 6.1) |
    new: it fixes position only a video the old model never showed still has no label (missing labels, #)
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (0.62) **Solution:** Explore/exploit (randomly show items to collect unbiased data).
    new: solution: explore/exploit (randomly show items to collect unbiased data). how exploration traffic is served, sized, paid for and logged: exploration traffic, below.
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (0.99) Temporal split is the correct way to split data (Part 6), but it introduces a failure mode that *looks* like overfitting and is not.
    new: temporal split is the correct way to split data (#), but it introduces a failure mode that looks like overfitting and is not.
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (0.98) Train:  Aug 1-25   -> users prefer action videos
    new: train: aug 1-24 - users prefer action videos
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (0.98) (validation Aug 26-28 and test Aug 29-31, Part 6.1)
    new: (validation aug 26-28 and test aug 29-31, #)
- [core/section-2-data-pipeline/2.5-data-quality-issues.md] (1.0) 2. **Retrain frequently** rather than reaching for stronger regularization. The retrieval model retrains online every 6-12h; the ranker retrains weekly on complete labels (Part 2.4). (Clarified 2026-12-07: did not say which model retrains every 6-12h.)
    new: retrain frequently rather than reaching for stronger regularization. the retrieval model retrains online every 6-12h; the ranker retrains weekly on complete labels (#). (clarified 2026-12-07: did not say which model retrains every 6-12h.)
- [core/section-2-data-pipeline/2.6-data-split-leakage-prevention.md] (0.88) Training:   Aug 1-25  (25 days, ~81%)
    new: training: aug 1-24 (24 days, ~77%)
- [core/section-2-data-pipeline/2.6-data-split-leakage-prevention.md] (0.79) - Training: learn what mattered Aug 1-25
    new: training: learn what mattered aug 1-24 (aug 25 is the gap)
- [core/section-3-retrieval-stage/3.1-scale-problem-solution.md] (0.77) - Flat k-means partitions 3B videos into 1M Voronoi cells (an inverted file, IVF)
    new: flat k-means partitions 3b videos into 1m voronoi cells (an inverted file, ivf). flat means one level of k-means at build time
- [core/section-3-retrieval-stage/3.1-scale-problem-solution.md] (0.85) - Query: Find top-K nearest clusters to user (fast), then exact search within them
    new: query: find the nearest clusters to the user (fast), then search exactly within them
- [core/section-3-retrieval-stage/3.1-scale-problem-solution.md] (0.81) - Result: about 40ms latency at the production setting (within the 50ms budget), 50-70% ANN recall: the fraction of the exact-search top-100 that the index returns (Part 3.3). Ranking drops wrongly included candidates but cannot recover missed ones. (Corrected 2026-12-07: said "50ms latency" and "Ra
    new: result: index compute of about 0.73m operations per query, under 1ms (#). the vector-search call is budgeted at about 40ms at the production setting (within the 50ms budget); # has not measured where that time goes. ann recall is 50-70%: the fraction of the exact-search top-100 that the index return
- [core/section-3-retrieval-stage/3.1-scale-problem-solution.md] (0.99) **Note on the budget:** 50ms is retrieval's budget: the most time the stage may take (Part 6.3). Most requests take less. The 70ms upper end goes over the budget. It is the tail you manage with caching and by tuning nprobe down (Part 3.3), not headroom you have. (Corrected 2026-12-07: called the 50m
    new: note on the budget: 50ms is retrieval's budget: the most time the stage may take (#). most requests take less. the 70ms upper end goes over the budget. it is the tail you manage with caching and by tuning nprobe down (#), not headroom you have. (corrected 2026-12-07: called the 50ms a "p50 target", 
- [core/section-3-retrieval-stage/3.1-scale-problem-solution.md] (1.0) Worth stating plainly because the intuitive guess is wrong: the expensive part is *not* model inference or feature fetching. It is comparing one user vector against three billion item vectors. Optimizing inference before fixing search is optimizing the wrong 10%: computing the user embedding takes a
    new: worth stating plainly because the intuitive guess is wrong: the expensive part is not model inference or feature fetching. it is comparing one user vector against three billion item vectors. optimizing inference before fixing search is optimizing the wrong 10%: computing the user embedding takes abo
- [core/section-3-retrieval-stage/3.1-scale-problem-solution.md] (0.99) This system sends retrieval's 100 candidates straight to the ranker. Systems whose retrieval returns thousands of candidates add a pre-ranking stage between the two: a small cross model that cuts the thousands to a few hundred before the full ranker runs. The funnel shape in Part 1.1 is one design c
    new: this system sends retrieval's 100 candidates straight to the ranker. systems whose retrieval returns thousands of candidates add a pre-ranking stage between the two: a small cross model that cuts the thousands to a few hundred before the full ranker runs. the funnel shape in # is one design choice, 
- [core/section-3-retrieval-stage/3.2-two-tower-neural-network.md] (0.99) - Temperature T=0.07: controls how sharp the softmax is, and so which negatives get most of the push (Part 1.3). (Clarified 2026-12-08: said it controls "gradient sharpness".)
    new: temperature t=#: controls how sharp the softmax is, and so which negatives get most of the push (#). (clarified 2026-12-08: said it controls "gradient sharpness".)
- [core/section-3-retrieval-stage/3.2-two-tower-neural-network.md] (1.0) Captures order-dependent patterns that averaging destroys. Costs meaningfully more latency, for a gain that no number here measures: no source compares a sequence model with mean-pooling (Part 8.1). (Corrected 2026-12-08: said the gain "usually does not show up in production metrics", a frequency cl
    new: captures order-dependent patterns that averaging destroys. costs meaningfully more latency, for a gain that no number here measures: no source compares a sequence model with mean-pooling (#). (corrected 2026-12-08: said the gain "usually does not show up in production metrics", a frequency claim wit
- [core/section-3-retrieval-stage/3.2-two-tower-neural-network.md] (1.0) **A two-tower model does cross user and item features, at rank 64.** The score is `u . v = u1*v1 + ... + u64*v64`. Each term multiplies a user-side quantity by an item-side quantity, so each term is a feature cross. So the table of all user-item scores can have rank at most 64, and training picks th
    new: a two-tower model does cross user and item features, at rank 64. the score is u . v = u1 v1 + ... + u64 v64 . each term multiplies a user-side quantity by an item-side quantity, so each term is a feature cross. so the table of all user-item scores can have rank at most 64, and training picks the ran
- [core/section-3-retrieval-stage/3.2-two-tower-neural-network.md] (0.99) | More vectors per side | K user vectors, K ANN queries, merged. The max over K dot products is not a single dot product, so this adds expressiveness | Part 3.8 (multi-interest, late interaction) |
    new: more vectors per side k user vectors, k ann queries, merged. the max over k dot products is not a single dot product, so this adds expressiveness # (multi-interest, late interaction)
- [core/section-3-retrieval-stage/3.2-two-tower-neural-network.md] (1.0) Two-tower restricts where interactions happen, not whether they happen. Crossing inside a tower is unrestricted. Crossing across towers is limited to rank 64. When that is not enough, the options replace or extend the retrieval stage (Part 3.8).
    new: two-tower restricts where interactions happen, not whether they happen. crossing inside a tower is unrestricted. crossing across towers is limited to rank 64. when that is not enough, the options replace or extend the retrieval stage (#).
- [core/section-3-retrieval-stage/3.2-two-tower-neural-network.md] (1.0) **What "weak" means.** The embedding exists and can be retrieved, but it carries little reliable information about the audience. With the ID part untrained, the position comes from metadata alone and lands near the average of similar-looking items: a new "5-minute vegan pasta" video sits among cooki
    new: what "weak" means. the embedding exists and can be retrieved, but it carries little reliable information about the audience. with the id part untrained, the position comes from metadata alone and lands near the average of similar-looking items: a new "5-minute vegan pasta" video sits among cooking v
- [core/section-3-retrieval-stage/3.2-two-tower-neural-network.md] (0.99) **Consequence:** do not rely on embeddings alone for cold-start items. Blend with content-based and popularity sources until interactions accumulate (see Part 6).
    new: consequence: do not rely on embeddings alone for cold-start items. blend with content-based and popularity sources until interactions accumulate (see #).
- [core/section-3-retrieval-stage/3.2-two-tower-neural-network.md] (0.98) - **Offline (weekly):** Complete labels (watch time, engagement), Part 2.4
    new: offline (weekly): complete labels (watch time, engagement), #
- [core/section-3-retrieval-stage/3.3-vector-search-faiss.md] (1.0) **What "recall" means in this part.** Every recall figure in Part 3.3 is ANN recall: the fraction of the exact-search top-100 that the index returns for the same query vector. It measures only what the index loses against brute force. It has two sources:
    new: what "recall" means in this part. every recall figure in # is ann recall: the fraction of the exact-search top-100 that the index returns for the same query vector. it measures only what the index loses against brute force. it has two sources:
- [core/section-3-retrieval-stage/3.3-vector-search-faiss.md] (1.0) IVF_FLAT's ~90% is the first loss alone. IVF_PQ adds the second. End-to-end retrieval Recall@100 in Parts 3.5 and 6.4 (TTNN alone 50% average, 70% warm users) is a different quantity: the fraction of items the user actually engaged with that reach the candidate list. It includes the model's errors a
    new: ivf flat's ~90% is the first loss alone. ivf pq adds the second. end-to-end retrieval recall@100 in # and # (ttnn alone 50% average, 70% warm users) is a different quantity: the fraction of items the user actually engaged with that reach the candidate list. it includes the model's errors as well as 
- [core/section-3-retrieval-stage/3.3-vector-search-faiss.md] (0.79) **How to set them:** measure offline first. ANN recall is measured against exact search on a sample of queries, and latency on the serving hardware. Then confirm the chosen setting end to end in an A/B test. nlist is fixed at build time, and changing it means rebuilding the index. nprobe is chosen p
    new: how to set them: measure offline first. ann recall is measured against exact search on a sample of queries, and latency on the serving hardware. then confirm the chosen setting end to end in an a/b test. nlist is fixed at build time, and changing it means rebuilding the index. nprobe is chosen per q
- [core/section-3-retrieval-stage/3.3-vector-search-faiss.md] (0.82) **1. L2 normalization mismatch** (check first)
    new: l2 normalization mismatch on the item side (check first)
- [core/section-3-retrieval-stage/3.3-vector-search-faiss.md] (0.98) Offline retraining: Weekly (complete labels wait 24h, Part 2.4)
    new: offline retraining: weekly (complete labels wait 24h, #)
- [core/section-3-retrieval-stage/3.3-vector-search-faiss.md] (0.99) | The inputs; what they predict still holds | Recompute with the current tower | User watch history changes: user tower runs per request (Part 3.4). New video uploaded: item tower runs on its metadata and the vector is added to the index; weak, because its ID part is untrained (Part 3.6) |
    new: the inputs; what they predict still holds recompute with the current tower user watch history changes: user tower runs per request (#). new video uploaded: item tower runs on its metadata and the vector is added to the index; weak, because its id part is untrained (#)
- [core/section-3-retrieval-stage/3.3-vector-search-faiss.md] (0.99) | What the inputs predict | Retrain | A trend links videos from unrelated categories; a new item's first 100+ interactions must enter its ID embedding; seasonal drift (Part 2.5); click-only drift toward clickbait (Part 2.4) |
    new: what the inputs predict retrain a trend links videos from unrelated categories; a new item's first 100+ interactions must enter its id embedding; seasonal drift (#); click-only drift toward clickbait (#)
- [core/section-3-retrieval-stage/3.4-collaborative-filtering.md] (0.99) **MF is not limited because it uses IDs. It is limited because it uses only IDs** (Part 7.1).
    new: mf is not limited because it uses ids. it is limited because it uses only ids (#).
- [core/section-3-retrieval-stage/3.4-collaborative-filtering.md] (1.0) **Cost:** O(items^2) in principle, but extremely sparse - most video pairs never co-occur. In practice you keep rows only for the head of the catalog (the items that actually get co-watched): each row stores the item's top-100 neighbor IDs at 4 bytes each. A few hundred million rows (300M x 100 x 4 
    new: cost: o(items^2) in principle, but extremely sparse - most video pairs never co-occur. in practice you keep rows only for the head of the catalog (the items that actually get co-watched): each row stores the item's top-100 neighbor ids at 4 bytes each. a few hundred million rows (300m x 100 x 4 byte
- [core/section-3-retrieval-stage/3.4-collaborative-filtering.md] (1.0) **Strengths:** needs no user embedding, only at least one watched video as the lookup key. So it returns nothing for a user with zero interactions, and it works from the first watched video onward (Parts 3.6, 6.4). Also simple, no training, stable.
    new: strengths: needs no user embedding, only at least one watched video as the lookup key. so it returns nothing for a user with zero interactions, and it works from the first watched video onward (#, #). also simple, no training, stable.
- [core/section-3-retrieval-stage/3.4-collaborative-filtering.md] (1.0) **Why frequent retraining is not a weakness here:** it is the mechanism that handles preference drift. The index rebuilds in the background (Part 3.3), so serving is unaffected. User-based CF needed the same freshness and could not afford it; TTNN can.
    new: why frequent retraining is not a weakness here: it is the mechanism that handles preference drift. the index rebuilds in the background (#), so serving is unaffected. user-based cf needed the same freshness and could not afford it; ttnn can.
- [core/section-3-retrieval-stage/3.4-collaborative-filtering.md] (0.99) Per-source detail, blending arithmetic, and segment coverage: Parts 3.5 and 6.4.
    new: per-source detail, blending arithmetic, and segment coverage: # and #.
- [core/section-3-retrieval-stage/3.5-multiple-retrieval-sources.md] (0.99) These are end-to-end retrieval Recall@100 figures: the fraction of items the user engaged with that reach the candidate list. They are not the ANN recall of Part 3.3.
    new: these are end-to-end retrieval recall@100 figures: the fraction of items the user engaged with that reach the candidate list. they are not the ann recall of #.
- [core/section-3-retrieval-stage/3.5-multiple-retrieval-sources.md] (1.0) **How the weights are used.** Part 6.4 recommends quota merge for candidate generation: each source retrieves its own top-N, the lists are unioned and deduplicated, and ranking scores the merged pool. Under quota merge a weight is the share of candidate slots a source gets. The same vector can also 
    new: how the weights are used. # recommends quota merge for candidate generation: each source retrieves its own top-n, the lists are unioned and deduplicated, and ranking scores the merged pool. under quota merge a weight is the share of candidate slots a source gets. the same vector can also be read as 
- [core/section-3-retrieval-stage/3.5-multiple-retrieval-sources.md] (0.99) (Clarified 2026-12-07: item-CF needs a watched video as its lookup key, so it helps a new user only from the first watch on (Part 3.6). The row read "item-CF + content + popularity carry these".)
    new: (clarified 2026-12-07: item-cf needs a watched video as its lookup key, so it helps a new user only from the first watch on (#). the row read "item-cf + content + popularity carry these".)
- [core/section-3-retrieval-stage/3.5-multiple-retrieval-sources.md] (0.99) segment unless every segment reaches it. Part 6.4 puts blended warm users at 75%, so 75% is the
    new: segment unless every segment reaches it. # puts blended warm users at 75%, so 75% is the
- [core/section-3-retrieval-stage/3.5-multiple-retrieval-sources.md] (0.99) **Segment names differ between this table and Part 6.4** and the two are not directly comparable.
    new: segment names differ between this table and # and the two are not directly comparable.
- [core/section-3-retrieval-stage/3.5-multiple-retrieval-sources.md] (0.99) This table splits by what is cold (new users, new videos); Part 6.4 splits users by history depth
    new: this table splits by what is cold (new users, new videos); # splits users by history depth
- [core/section-3-retrieval-stage/3.5-multiple-retrieval-sources.md] (0.99) (warm / regular / new). Part 6.4 is the authoritative per-segment source; use it when quoting a
    new: (warm / regular / new). # is the authoritative per-segment source; use it when quoting a
- [core/section-3-retrieval-stage/3.6-cold-start-handling.md] (0.97) (30-40% recall on new videos, per Part 3.5)
    new: (30-40% recall on new videos, per #)
- [core/section-3-retrieval-stage/3.7-hard-negatives-retrieval.md] (1.0) | 1. Measurement or model? | Score the old model on the new eval set; confirm the eval runs model + ANN index (Part 6.1) | Old model also dropped -> the eval window, label definition, user filter or label join changed |
    new: measurement or model? score the old model on the new eval set; confirm the eval runs model + ann index (#) old model also dropped - the eval window, label definition, user filter or label join changed
- [core/section-3-retrieval-stage/3.7-hard-negatives-retrieval.md] (0.64) | 2. Index or model? | On a user sample, rerun with exact search over embeddings freshly computed by the current model | Recall jumps -> index: normalization mismatch, nprobe/nlist reset, index built from old embeddings (Part 3.3). Stays low -> not the index; step 3 finds where |
    new: index or model? on a user sample, compute the ttnn source's recall@k twice: through the index, and with exact search over embeddings freshly computed by the current model. compare that exact-vs-index gap with the same gap at the last good model exact search always beats an index whose ann recall is 
- [core/section-3-retrieval-stage/3.7-hard-negatives-retrieval.md] (0.98) | 3. Where is it low? | Break recall down by user segment and by source, including the post-dedup mix | Only cold segments -> cold-start sources or segment weights (Parts 3.6, 6.4). Warm users too -> TTNN training: temperature or LR plateau, missing logQ correction, label noise, no mined negatives (
    new: where is it low? break recall down by user segment and by source, including the post-dedup mix only cold segments - cold-start sources or segment weights (# and #). warm users too - ttnn training: temperature or lr plateau, missing logq correction, label noise, no mined negatives (# and #)
- [core/section-3-retrieval-stage/3.7-hard-negatives-retrieval.md] (0.99) 4. **Add retrieval sources** - blending sources lifts *effective* recall from ~50% (TTNN alone) to ~65% on average and 75% for warm users (Parts 3.5, 6.4), mostly by covering new users and new videos. This is the highest-leverage fix. (Corrected 2026-12-07: said "65-75%", which mixed the average wit
    new: add retrieval sources - blending sources lifts effective recall from ~50% (ttnn alone) to ~65% on average and 75% for warm users (# and #), mostly by covering new users and new videos. this is the highest-leverage fix. (corrected 2026-12-07: said "65-75%", which mixed the average with the warm-user 
- [core/section-3-retrieval-stage/3.7-hard-negatives-retrieval.md] (1.0) 5. **Mix a small mined fraction into the in-batch negatives** - the standard pattern above. For how mined negatives enter the InfoNCE loss (the denominator, cost, mining and refresh, which rank band to take, no logQ on mined negatives), see "Adding Mined Hard Negatives: the Mechanics" in Part 1.3
    new: mix a small mined fraction into the in-batch negatives - the standard pattern above. for how mined negatives enter the infonce loss (the denominator, cost, mining and refresh, which rank band to take, no logq on mined negatives), see "adding mined hard negatives: the mechanics" in #
- [core/section-3-retrieval-stage/3.7-hard-negatives-retrieval.md] (1.0) - **False negatives when mining.** A mined hard negative is close to what the user likes but was not clicked, and "not clicked" usually means "not seen" (Part 6.1). The closest mined items are the most likely to be items the user would like, so take hard negatives from below the top of the mined lis
    new: false negatives when mining. a mined hard negative is close to what the user likes but was not clicked, and "not clicked" usually means "not seen" (#). the closest mined items are the most likely to be items the user would like, so take hard negatives from below the top of the mined list.
- [core/section-3-retrieval-stage/3.8-retrieval-architectures-beyond-two-tower.md] (1.0) A two-tower model crosses user and item features only through a rank-64 dot product, because the item vector must be computable without the user (Part 3.2). The designs below relax that limit. They differ in how much of the retrieval stage they replace.
    new: a two-tower model crosses user and item features only through a rank-64 dot product, because the item vector must be computable without the user (#). the designs below relax that limit. they differ in how much of the retrieval stage they replace.
- [core/section-3-retrieval-stage/3.8-retrieval-architectures-beyond-two-tower.md] (1.0) **How it changes the funnel.** The three-stage funnel in Parts 1.1 and 6.3 (3B -> 100 -> 50 -> 10) is one design, not a fixed shape. With pre-ranking, retrieval can return far more candidates, because the ranker no longer sees all of them. The cost of the cross model is bounded by the candidate coun
    new: how it changes the funnel. the three-stage funnel in # and # (3b - 100 - 50 - 10) is one design, not a fixed shape. with pre-ranking, retrieval can return far more candidates, because the ranker no longer sees all of them. the cost of the cross model is bounded by the candidate count chosen for the 
- [core/section-4-ranking-stage/4.1-ranking-problem-formulation.md] (0.99) collects click labels after about a 5-minute attribution window (Part 2.5)
    new: collects click labels after about a 5-minute attribution window (#)
- [core/section-4-ranking-stage/4.1-ranking-problem-formulation.md] (0.99) - Measured in seconds; trained as a binary label, watched more than 30s (Part 2.4)
    new: measured in seconds; trained as a binary label, watched more than 30s (#)
- [core/section-4-ranking-stage/4.1-ranking-problem-formulation.md] (0.98) - Challenge: only 2-5% of views get engagement (rare signal; Part 1.1)
    new: challenge: only 2-5% of views get engagement (rare signal; #)
- [core/section-4-ranking-stage/4.1-ranking-problem-formulation.md] (0.98) - Requires loss weight tuning (Part 1.4); the serving blend is tuned separately by A/B test (Part 4.3)
    new: requires loss weight tuning (#); the serving blend is tuned separately by a/b test (#)
- [core/section-4-ranking-stage/4.1-ranking-problem-formulation.md] (0.99) Reason: Per-task metrics + flexible weights + conflict detection (early warning system) outweigh complexity. A/B test the serving blend weights quarterly to keep the system fresh (Part 4.3).
    new: reason: per-task metrics + flexible weights + conflict detection (early warning system) outweigh complexity. a/b test the serving blend weights quarterly to keep the system fresh (#).
- [core/section-4-ranking-stage/4.2-ranking-objectives-multitask-learning.md] (0.98) L_watch = binary cross-entropy on watch>30s (Part 2.4)
    new: l watch = binary cross-entropy on watch 30s (#)
- [core/section-4-ranking-stage/4.2-ranking-objectives-multitask-learning.md] (0.98) Inverse frequency at the training-set positive rates (Part 1.4):
    new: inverse frequency at the training-set positive rates (#):
- [core/section-4-ranking-stage/4.2-ranking-objectives-multitask-learning.md] (0.99) **The rare head gets the largest loss weight.** With equal weights the CTR head supplies about 25x the positive-class signal of the engagement head, and engagement is drowned out (Part 1.4). A smaller weight on engagement makes that worse. Retune down if the engagement loss starts to oscillate (Part
    new: the rare head gets the largest loss weight. with equal weights the ctr head supplies about 25x the positive-class signal of the engagement head, and engagement is drowned out (#). a smaller weight on engagement makes that worse. retune down if the engagement loss starts to oscillate (#).
- [core/section-4-ranking-stage/4.2-ranking-objectives-multitask-learning.md] (1.0) **These weights already correct the rare-positive problem, so the heads use no `pos_weight`.** `pos_weight` corrects the same problem inside one head. Using both corrects it twice. The alternative design is `pos_weight` inside each head plus task weights that state priority only (Part 4.7, review R0
    new: these weights already correct the rare-positive problem, so the heads use no pos weight . pos weight corrects the same problem inside one head. using both corrects it twice. the alternative design is pos weight inside each head plus task weights that state priority only (#, review r02 #20).
- [core/section-4-ranking-stage/4.2-ranking-objectives-multitask-learning.md] (0.99) **These are not the serving blend weights.** The 0.5 / 0.3 / 0.2 in Part 4.5 combine the trained heads at serving time and are a config change. Loss weights need a retrain (Part 7.1).
    new: these are not the serving blend weights. the # / # / # in # combine the trained heads at serving time and are a config change. loss weights need a retrain (#).
- [core/section-4-ranking-stage/4.2-ranking-objectives-multitask-learning.md] (0.98) - Up-weight the rare head in the loss so it is not drowned out (Part 1.4)
    new: up-weight the rare head in the loss so it is not drowned out (#)
- [core/section-4-ranking-stage/4.2-ranking-objectives-multitask-learning.md] (0.99) - Combine the heads at serving with a separate, configurable blend (Part 4.5)
    new: combine the heads at serving with a separate, configurable blend (#)
- [core/section-4-ranking-stage/4.2-ranking-objectives-multitask-learning.md] (0.98) - A/B test blend weights in production (Part 4.3)
    new: a/b test blend weights in production (#)
- [core/section-4-ranking-stage/4.2-ranking-objectives-multitask-learning.md] (0.99) **Cost: coupled releases.** A retrain to improve one head also changes the shared layers, so every head's predictions change. All heads must be checked again before shipping, so the three signals ship together. Conflict and per-head loss weights are the other costs (Part 1.4). (Added 2026-12-08, rev
    new: cost: coupled releases. a retrain to improve one head also changes the shared layers, so every head's predictions change. all heads must be checked again before shipping, so the three signals ship together. conflict and per-head loss weights are the other costs (# and #). (added 2026-12-08, review r
- [core/section-4-ranking-stage/4.3-multitask-weight-tuning-ab-testing.md] (0.99) score = w_CTR x p_ctr + w_watch x p_watch + w_engagement x (1 - p_eng[none])   (Part 4.5)
    new: score = w ctr x p ctr + w watch x p watch + w engagement x (1 - p eng[none]) (#)
- [core/section-4-ranking-stage/4.3-multitask-weight-tuning-ab-testing.md] (0.99) Loss weights can also be A/B tested, but then each arm needs its own trained model. That cost is why loss weights are set from class balance (Part 1.4) and the quarterly test tunes the blend.
    new: loss weights can also be a/b tested, but then each arm needs its own trained model. that cost is why loss weights are set from class balance (#) and the quarterly test tunes the blend.
- [core/section-4-ranking-stage/4.3-multitask-weight-tuning-ab-testing.md] (0.99) - Sample size does not set the duration. At 10M DAU and 25% per arm, one day gives 2.5M users per arm, a watch-time MDE of about 0.64% (Part 4.8)
    new: sample size does not set the duration. at 10m dau and 25% per arm, one day gives 2.5m users per arm, a watch-time mde of about #% (#)
- [core/section-4-ranking-stage/4.3-multitask-weight-tuning-ab-testing.md] (0.99) - The two weeks are for novelty decay, a whole-week weekday mix, and D7 retention, which needs 7 days to exist (Part 6.2)
    new: the two weeks are for novelty decay, a whole-week weekday mix, and d7 retention, which needs 7 days to exist (#)
- [core/section-4-ranking-stage/4.3-multitask-weight-tuning-ab-testing.md] (1.0) **Why DAU and retention are guardrails, not primary.** A primary metric is what the change targets and what responds within the test. A guardrail is what the change does not target but must not damage, so it is checked for harm only (Part 6.2). DAU belongs there for a ranking change because:
    new: why dau and retention are guardrails, not primary. a primary metric is what the change targets and what responds within the test. a guardrail is what the change does not target but must not damage, so it is checked for harm only (#). dau belongs there for a ranking change because:
- [core/section-4-ranking-stage/4.3-multitask-weight-tuning-ab-testing.md] (1.0) (Clarified 2026-12-08: watch time is average seconds per session, as in Part 4.8. DAU is each arm scaled to the whole platform; at 25% per arm, each arm gets about 2.5M users a day. The table has no business rows, so it cannot show the fourth ship condition; Treatment A's verdict assumes that revenu
    new: (clarified 2026-12-08: watch time is average seconds per session, as in #. dau is each arm scaled to the whole platform; at 25% per arm, each arm gets about 2.5m users a day. the table has no business rows, so it cannot show the fourth ship condition; treatment a's verdict assumes that revenue and c
- [core/section-4-ranking-stage/4.3-multitask-weight-tuning-ab-testing.md] (0.68) **Treatment A:** [x] SHIP
    new: treatment b: [ ] reject
- [core/section-4-ranking-stage/4.4-alternative-ranking-strategies.md] (0.99) (Corrected 2026-12-07: the negative read "not clicked", which left a click watched under 30 seconds with no engagement unlabelled. Part 2.4 defines the negative as every other row.)
    new: (corrected 2026-12-07: the negative read "not clicked", which left a click watched under 30 seconds with no engagement unlabelled. # defines the negative as every other row.)
- [core/section-4-ranking-stage/4.5-ranking-architecture-dcnv2.md] (0.99) There is no watch-duration regression head. Watch time is trained as the binary watch>30s label (Part 2.4).
    new: there is no watch-duration regression head. watch time is trained as the binary watch 30s label (#).
- [core/section-4-ranking-stage/4.5-ranking-architecture-dcnv2.md] (0.98) Where (inverse frequency at the training-set positive rates, Part 1.4):
    new: where (inverse frequency at the training-set positive rates, #):
- [core/section-4-ranking-stage/4.5-ranking-architecture-dcnv2.md] (1.0) **Loss weights and blend weights are different numbers with different jobs.** The loss weights above decide what the model learns, and they up-weight the rare head so it is not drowned out. The 0.5 / 0.3 / 0.2 below decide how the trained heads are combined at serving. Changing a loss weight needs a
    new: loss weights and blend weights are different numbers with different jobs. the loss weights above decide what the model learns, and they up-weight the rare head so it is not drowned out. the # / # / # below decide how the trained heads are combined at serving. changing a loss weight needs a retrain; 
- [core/section-4-ranking-stage/4.5-ranking-architecture-dcnv2.md] (0.99) 2. **With calibrated head outputs, the score is the expected value of an impression.** Uncalibrated, an inflated p_click makes a weight of 1 act like a larger one (Part 6.1, How to calibrate a head).
    new: with calibrated head outputs, the score is the expected value of an impression. uncalibrated, an inflated p click makes a weight of 1 act like a larger one (#, how to calibrate a head).
- [core/section-4-ranking-stage/4.5-ranking-architecture-dcnv2.md] (0.99) 3. **A/B test around the starting point:** one trained model, several blend configs, no retraining (Part 4.3).
    new: a/b test around the starting point: one trained model, several blend configs, no retraining (#).
- [core/section-4-ranking-stage/4.5-ranking-architecture-dcnv2.md] (0.99) | **DeepFM** | NOTE: Factorization Machine (2nd order only) | [x] | [x] High (lower latency than DCNv2, Part 4.4) | NOTE: Low |
    new: deepfm note: factorization machine (2nd order only) [x] [x] high (lower latency than dcnv2, #) note: low
- [core/section-4-ranking-stage/4.5-ranking-architecture-dcnv2.md] (1.0) (Corrected 2026-12-08: Efficiency means serving compute. DeepFM was rated Medium, below DCNv2, while Part 4.4 gives DeepFM the lower latency. A Production Use column of star ratings was removed, because no source supports it.)
    new: (corrected 2026-12-08: efficiency means serving compute. deepfm was rated medium, below dcnv2, while # gives deepfm the lower latency. a production use column of star ratings was removed, because no source supports it.)
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (1.0) - DNN alone: needs many more parameters to learn pairwise interactions, because MLPs learn multiplication poorly (Part 8.3), and converges slowly. (Corrected 2026-12-08: said "exponentially more", which no source supports.)
    new: dnn alone: needs many more parameters to learn pairwise interactions, because mlps learn multiplication poorly (#), and converges slowly. (corrected 2026-12-08: said "exponentially more", which no source supports.)
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (1.0) **Solution for DCNv2:** two things already handle it. The deep network is only 4 layers AND every layer has BatchNorm (see the architecture in Part 4.5). The cross network's `+ x_l` term is itself a residual connection, which is why gradients survive that path.
    new: solution for dcnv2: two things already handle it. the deep network is only 4 layers and every layer has batchnorm (see the architecture in #). the cross network's + x l term is itself a residual connection, which is why gradients survive that path.
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (0.98) (L_task = the weighted BCE/CE multi-task loss, Part 4.7)
    new: (l task = the weighted bce/ce multi-task loss, #)
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (1.0) (Corrected 2026-12-08: the example used "[-50, 100, 200]". In this ranker BatchNorm follows ReLU (Part 4.5), so its inputs are never negative. [0, 100, 200] gives mean 100, standard deviation 81.6 and [-1.22, 0, 1.22].)
    new: (corrected 2026-12-08: the example used "[-50, 100, 200]". in this ranker batchnorm follows relu (#), so its inputs are never negative. [0, 100, 200] gives mean 100, standard deviation # and [-#, 0, #].)
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (1.0) **At serving.** BatchNorm uses the mean and variance saved during training, so it is a fixed rescale that can be folded into the next linear layer at no extra cost. (Corrected 2026-12-08: said the preceding layer. BatchNorm follows ReLU here (Part 4.5), so only the next layer can absorb it.) LayerNo
    new: at serving. batchnorm uses the mean and variance saved during training, so it is a fixed rescale that can be folded into the next linear layer at no extra cost. (corrected 2026-12-08: said the preceding layer. batchnorm follows relu here (#), so only the next layer can absorb it.) layernorm computes
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (0.85) Start baseline: 300->1024->512->256->128, ReLU, L2=0.001, no dropout yet (the finished design in Part 4.5 has dropout after each ReLU)
    new: start baseline: 300- 1024- 512- 256- 128, relu, adamw weight decay # on the dense layers, no dropout yet (the finished design in # has dropout after each relu)
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (0.67) 3. Decrease L2 regularization
    new: more predictable regularization
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (0.99) - Profile which component: cross (~2ms) or deep (~45ms)? The whole forward pass is budgeted at 50ms (Part 4.7).
    new: profile which component: cross (~2ms) or deep (~45ms)? the whole forward pass is budgeted at 50ms (#).
- [core/section-4-ranking-stage/4.6-deep-network-details-implicit-interaction-learning.md] (0.99) - (Clarified 2026-12-08: neither figure is the whole ranker's. Part 6.3 measures the whole ranker at 100 -> 75ms after int8, 1.33x, because int8 speeds up the matrix multiplications only. The deep path is about 45ms of the 90ms plan (Part 4.7), so a 63% cut cannot apply to the whole ranker; this par
    new: (clarified 2026-12-08: neither figure is the whole ranker's. # measures the whole ranker at 100 - 75ms after int8, 1.33x, because int8 speeds up the matrix multiplications only. the deep path is about 45ms of the 90ms plan (#), so a 63% cut cannot apply to the whole ranker; this part does not say wh
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.99) Part 2.2 counts 55 user + 235 video + 10 context = 300 **features**. A feature count is not an input width. After embedding, the three ID features alone take 192 dims (64 each, the Part 2.3 cap). Part 4 uses a 300-dim input x_0 as a simplifying figure for all parameter and shape arithmetic.
    new: # counts 55 user + 235 video + 10 context = 300 features . a feature count is not an input width. after embedding, the three id features alone take 192 dims (64 each, the # cap). # uses a 300-dim input x 0 as a simplifying figure for all parameter and shape arithmetic.
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.99) (Clarified 2026-12-08: the cross line read W_l^T x_l with no b_l; Part 4.5 writes W_l x_l + b_l. The deep block leaves out the BatchNorm and dropout that follow each ReLU in Part 4.5.)
    new: (clarified 2026-12-08: the cross line read w l^t x l with no b l; # writes w l x l + b l. the deep block leaves out the batchnorm and dropout that follow each relu in #.)
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.94) (binary label, Part 2.4)
    new: (binary label, #)
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (1.0) - Scale the target first, for example divide by 600, or use the binary head this system trains. (Clarified 2026-12-08: dividing by 600 also divides the MSE by 600^2 = 360,000, so 156 becomes about 0.0004, far below the BCE terms. The loss weights must then be retuned, or each loss divided by its run
    new: scale the target first, for example divide by 600, or use the binary head this system trains. (clarified 2026-12-08: dividing by 600 also divides the mse by 600^2 = 360,000, so 156 becomes about #, far below the bce terms. the loss weights must then be retuned, or each loss divided by its running me
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (1.0) **What `pos_weight` costs: calibration.** A head trained with `pos_weight` over-predicts, so its probabilities are inflated on purpose. Recalibrate that head (Part 6.1) before the serving blend, because the blend reads the probabilities as probabilities. No ranking metric shows the problem: AUC and 
    new: what pos weight costs: calibration. a head trained with pos weight over-predicts, so its probabilities are inflated on purpose. recalibrate that head (#) before the serving blend, because the blend reads the probabilities as probabilities. no ranking metric shows the problem: auc and ndcg are unchan
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.82) L_total = 2.0 x L_ctr + 3.3 x L_watch + 50.0 x L_eng + lambda x sum(W^2)
    new: l total = # x l ctr + # x l watch + # x l eng
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.99) (inverse-frequency loss weights at the training-set rates 50% / 30% / 2%, Part 1.4;
    new: (inverse-frequency loss weights at the training-set rates 50% / 30% / 2%, #;
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.85) no pos_weight, since these weights already correct the rare positives; L2 regularization added)
    new: no pos weight, since these weights already correct the rare positives)
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.98) Retune per Part 1.4 if the engagement loss oscillates. These are not the 0.5 / 0.3 / 0.2 serving blend weights (Part 4.5).
    new: retune per # if the engagement loss oscillates. these are not the # / # / # serving blend weights (#).
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.71) L_total = 2.0 x 0.312 + 3.3 x 156 + 50.0 x 0.489 + 5.0
    new: l total = # x l ctr + # x l watch + # x l eng
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.86) 3.3 x 156 = 514.8, which is 94% of the total loss. The gradient follows the same units. The MSE gradient per row is 2 x (prediction - target): at an MSE of 156 the root-mean-square error is about 12.5 seconds, so a typical row's gradient is about 25, while a BCE push |p - y| is at most 1. So the wat
    new: # x 156 = #, which is 95% of the total loss. (fixed 2026-12-11: the sum also held a # l2 term, giving # and 94%. weight decay is applied by adamw, not added to the loss (above). [[r02]] entry 48.) the gradient follows the same units. the mse gradient per row is 2 x (prediction - target): at an mse o
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.99) (Same update as Part 1.2's form, velocity = 0.9 x velocity + gradient and W = W - lr x velocity,
    new: (same update as #'s form, velocity = # x velocity + gradient and w = w - lr x velocity,
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (1.0) - One constant rate cannot suit the whole run: too small is slow, and too large overshoots near the end (Part 1.2). (Clarified 2026-12-08: said "Too low late: slow convergence, stuck in local minima"; the schedule lowers the rate late on purpose.)
    new: one constant rate cannot suit the whole run: too small is slow, and too large overshoots near the end (#). (clarified 2026-12-08: said "too low late: slow convergence, stuck in local minima"; the schedule lowers the rate late on purpose.)
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.76) Warm-up + Cosine Decay (modern, recommended):
    new: warm-up + cosine decay (modern, recommended), set in steps over one pass:
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.6) Phase 2 (epochs 10-100): Cosine decay from max_lr -> min_lr (0.00001 in qa Q20)
    new: decay: cosine from max lr - min lr (# in qa q20) over the rest of the pass
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.98) **Score compositing (serving blend weights, Part 4.5):**
    new: score compositing (serving blend weights, #):
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.98) Sort the 100 by score and forward the top 50 to re-ranking (Part 5.1)
    new: sort the 100 by score and forward the top 50 to re-ranking (#)
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.99) Use `1 - p_eng[none]`, not the largest softmax entry. The largest entry is usually P(none), which would raise the score of candidates predicted to get no engagement (Part 4.5).
    new: use 1 - p eng[none] , not the largest softmax entry. the largest entry is usually p(none), which would raise the score of candidates predicted to get no engagement (#).
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.99) - [ ] Loss weights set (2.0 / 3.3 / 50.0, Part 1.4), and no `pos_weight` on top of them
    new: [ ] loss weights set (# / # / #, #), and no pos weight on top of them
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.98) - [ ] Monitor per-head metrics (AUC and log loss for each head, Part 6.1)
    new: [ ] monitor per-head metrics (auc and log loss for each head, #)
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.99) Per-batch activation sparsity of ~50% is normal and is a different quantity (Part 4.6)
    new: per-batch activation sparsity of ~50% is normal and is a different quantity (#)
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.97) **Calibration (Part 6.1, [[R02]] entry 19):**
    new: calibration (#, [[r02]] entry 19):
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.99) - [ ] Monitor the primary user metrics (CTR, watch time, engagement rate; Part 4.3)
    new: [ ] monitor the primary user metrics (ctr, watch time, engagement rate; #)
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (0.98) - [ ] Periodic retraining (ranking weekly, Part 6.6)
    new: [ ] periodic retraining (ranking weekly, #)
- [core/section-4-ranking-stage/4.7-full-training-loop-end-to-end.md] (1.0) (Corrected 2026-12-08: the Production group said "Monitor business metrics" for CTR, watch time and engagement. Part 4.3 lists these three as primary metrics; its business metrics are revenue and creator satisfaction.)
    new: (corrected 2026-12-08: the production group said "monitor business metrics" for ctr, watch time and engagement. # lists these three as primary metrics; its business metrics are revenue and creator satisfaction.)
- [core/section-4-ranking-stage/4.8-ab-testing-production-experimentation.md] (0.96) depends on it - see Part 6.2)
    new: depends on it - see #)
- [core/section-4-ranking-stage/4.8-ab-testing-production-experimentation.md] (0.99) novelty decay, day-of-week seasonality and delayed metrics, not by statistics** (Part 6.2). The
    new: novelty decay, day-of-week seasonality and delayed metrics, not by statistics (#). the
- [core/section-4-ranking-stage/4.8-ab-testing-production-experimentation.md] (0.99) A significant drop blocks the ship, as a guardrail loss does (Part 6.2, Decision Framework). "Business" here names the A/B tier. DAU and retention are business goals too (Part 1.1), but a ranking test reads them as guardrails, because the change does not target them. The business tier holds the goal
    new: a significant drop blocks the ship, as a guardrail loss does (#, decision framework). "business" here names the a/b tier. dau and retention are business goals too (#), but a ranking test reads them as guardrails, because the change does not target them. the business tier holds the goals left over: r
- [core/section-4-ranking-stage/4.8-ab-testing-production-experimentation.md] (0.67) This is the experiment schedule. It matches Part 6.2 Experiment Phases. The launch rollout after a ship decision is a separate schedule (Rollout Strategy, below).
    new: this is the experiment schedule. it matches # experiment phases. the launch rollout after a ship decision is a separate schedule (#, rollout strategy). the full release order (offline validation, registry, shadow, canary, a/b test, ship decision, launch ramp, monitoring) is in #, model deployment.
- [core/section-4-ranking-stage/4.8-ab-testing-production-experimentation.md] (0.98) - Novelty effects peak day 2-3 and decay by day 5 (Part 6.2)
    new: novelty effects peak day 2-3 and decay by day 5 (#)
- [core/section-4-ranking-stage/4.8-ab-testing-production-experimentation.md] (0.99) What a small effect cannot survive at this scale is the novelty response and the weekday mix, not the sample size. That is why the test still runs whole weeks (Part 6.2).
    new: what a small effect cannot survive at this scale is the novelty response and the weekday mix, not the sample size. that is why the test still runs whole weeks (#).
- [core/section-4-ranking-stage/4.8-ab-testing-production-experimentation.md] (0.98) or use a method built for repeated looks (Part 6.2)
    new: or use a method built for repeated looks (#)
- [core/section-4-ranking-stage/4.8-ab-testing-production-experimentation.md] (0.98) and one is all it takes to declare a win (Part 6.2, review R02 #21)
    new: and one is all it takes to declare a win (#, review r02 #21)
- [core/section-4-ranking-stage/4.8-ab-testing-production-experimentation.md] (0.98) **Ongoing:** Weekly ranking retraining (Part 6.6), quarterly blend tuning (Part 4.3), watch for data drift
    new: ongoing: weekly ranking retraining (#), quarterly blend tuning (#), watch for data drift
- [core/section-5-reranking-stage/5.1-reranking-purpose-framing.md] (0.98) Re-ranked output (Part 5.2 shows the arithmetic):
    new: re-ranked output (# shows the arithmetic):
- [core/section-5-reranking-stage/5.1-reranking-purpose-framing.md] (0.98) Category diversity is Shannon entropy (Part 5.3):
    new: category diversity is shannon entropy (#):
- [core/section-5-reranking-stage/5.1-reranking-purpose-framing.md] (0.98) **The same holds for all three diversity metrics in Part 5.3:**
    new: the same holds for all three diversity metrics in #:
- [core/section-5-reranking-stage/5.1-reranking-purpose-framing.md] (1.0) **Why not 10 (the floor).** With no alternatives, the only operation available is permutation, and the arithmetic above shows permutation cannot move any diversity metric. The stage would be inert. Moderation raises the floor further: the filter removes flagged videos before MMR (Part 5.3), so a poo
    new: why not 10 (the floor). with no alternatives, the only operation available is permutation, and the arithmetic above shows permutation cannot move any diversity metric. the stage would be inert. moderation raises the floor further: the filter removes flagged videos before mmr (#), so a pool of exactl
- [core/section-5-reranking-stage/5.1-reranking-purpose-framing.md] (1.0) (Corrected 2026-12-08: the Goal row said "maximize predicted engagement" and "trade engagement for constraints"; in this system engagement is one head's signal. The last row said ranking cannot change without retraining, but its blend weights are config (Part 1.4).)
    new: (corrected 2026-12-08: the goal row said "maximize predicted engagement" and "trade engagement for constraints"; in this system engagement is one head's signal. the last row said ranking cannot change without retraining, but its blend weights are config (#).)
- [core/section-5-reranking-stage/5.1-reranking-purpose-framing.md] (1.0) Job recommendations make the multi-axis case clearly. "At most 2 openings per employer" is one constraint; "mix stretch roles with safe matches" is a second on a different axis; "some remote, some local" is a third. A single similarity number cannot express all three, so the system needs MMR for the
    new: job recommendations make the multi-axis case clearly. "at most 2 openings per employer" is one constraint; "mix stretch roles with safe matches" is a second on a different axis; "some remote, some local" is a third. a single similarity number cannot express all three, so the system needs mmr for the
- [core/section-5-reranking-stage/5.2-reranking-mmr-algorithm.md] (1.0) **Which stage this runs in:** re-ranking, never ranking. Ranking scores items one at a time and cannot reason about a set, so a set-level method has nothing to attach to there (Part 5.1). Pair them as DCNv2 belongs to ranking, MMR belongs to re-ranking.
    new: which stage this runs in: re-ranking, never ranking. ranking scores items one at a time and cannot reason about a set, so a set-level method has nothing to attach to there (#). pair them as dcnv2 belongs to ranking, mmr belongs to re-ranking.
- [core/section-5-reranking-stage/5.2-reranking-mmr-algorithm.md] (0.99) **Starting state.** These five are the top of the ~50-candidate pool ranking forwarded (Part 5.1); the other 45 are scored the same way at every step.
    new: starting state. these five are the top of the ~50-candidate pool ranking forwarded (#); the other 45 are scored the same way at every step.
- [core/section-5-reranking-stage/5.2-reranking-mmr-algorithm.md] (0.99) This walkthrough uses alpha = 0.5 to keep the arithmetic readable. Production runs alpha = 0.6 (Part 5.3).
    new: this walkthrough uses alpha = # to keep the arithmetic readable. production runs alpha = # (#).
- [core/section-5-reranking-stage/5.2-reranking-mmr-algorithm.md] (1.0) **Note this is about the score, not the compute.** Whether the compute grows as the slate fills depends on the implementation, and it is not the reason candidates become harder to admit. Keeping each candidate's running max needs one new comparison per candidate per slot: about 405 for 10 of 50, wit
    new: note this is about the score, not the compute. whether the compute grows as the slate fills depends on the implementation, and it is not the reason candidates become harder to admit. keeping each candidate's running max needs one new comparison per candidate per slot: about 405 for 10 of 50, within 
- [core/section-5-reranking-stage/5.2-reranking-mmr-algorithm.md] (0.99) 1. **Fast.** Greedy and local, so it fits the 10ms budget with room to spare (Part 5.1).
    new: fast. greedy and local, so it fits the 10ms budget with room to spare (#).
- [core/section-5-reranking-stage/5.2-reranking-mmr-algorithm.md] (0.97) selecting, and no alpha can help (Part 5.1)
    new: selecting, and no alpha can help (#)
- [core/section-5-reranking-stage/5.2-reranking-mmr-algorithm.md] (1.0) The fault is upstream - retrieval returned a homogeneous candidate set, or ranking forwarded too few. Consistent with the rule in Part 6.3: **retrieval errors are unrecoverable**, because no later stage can score or select an item that was never returned.
    new: the fault is upstream - retrieval returned a homogeneous candidate set, or ranking forwarded too few. consistent with the rule in #: retrieval errors are unrecoverable , because no later stage can score or select an item that was never returned.
- [core/section-5-reranking-stage/5.2-reranking-mmr-algorithm.md] (0.99) A natural assumption is that MMR optimizes the diversity metrics of Part 5.3. It does not. It never computes them.
    new: a natural assumption is that mmr optimizes the diversity metrics of #. it does not. it never computes them.
- [core/section-5-reranking-stage/5.2-reranking-mmr-algorithm.md] (1.0) If the constraint is hard and stated in labels, similarity is the wrong tool. "At most 2 videos per creator" is a count, not a distance. Enforce it with an explicit quota check inside the selection loop, not by tuning alpha and hoping. That is what the business-constraints section of Part 5.3 is doi
    new: if the constraint is hard and stated in labels, similarity is the wrong tool. "at most 2 videos per creator" is a count, not a distance. enforce it with an explicit quota check inside the selection loop, not by tuning alpha and hoping. that is what the business-constraints # of # is doing.
- [core/section-5-reranking-stage/5.2-reranking-mmr-algorithm.md] (0.99) That loop is the alpha table in Part 5.3. Alpha is the input, entropy is an outcome. **You never set entropy, and MMR never reads it**, which is why tuning alpha does not move entropy by a predictable amount.
    new: that loop is the alpha table in #. alpha is the input, entropy is an outcome. you never set entropy, and mmr never reads it , which is why tuning alpha does not move entropy by a predictable amount.
- [core/section-5-reranking-stage/5.3-reranking-results.md] (1.0) **What is being measured.** Re-ranking selects 10 items from a ~50-candidate pool (Part 5.1), so control and treatment serve *different sets*, not the same set in a different order. That is what makes the stage measurable at all.
    new: what is being measured. re-ranking selects 10 items from a ~50-candidate pool (#), so control and treatment serve different sets , not the same set in a different order. that is what makes the stage measurable at all.
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.99) (Clarified 2026-12-08: watch time is average seconds per session, as in Part 4.8. DAU is each arm scaled to the whole platform; a 50/50 test has about 5M users per arm.)
    new: (clarified 2026-12-08: watch time is average seconds per session, as in #. dau is each arm scaled to the whole platform; a 50/50 test has about 5m users per arm.)
- [core/section-5-reranking-stage/5.3-reranking-results.md] (1.0) (Clarified 2026-12-08: "business" here means a metric the platform values for itself, against the CTR proxy. Part 6.2 groups the same metrics differently: watch time and CTR are primary, DAU is a guardrail, and business metrics are revenue.)
    new: (clarified 2026-12-08: "business" here means a metric the platform values for itself, against the ctr proxy. # groups the same metrics differently: watch time and ctr are primary, dau is a guardrail, and business metrics are revenue.)
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.92) **If watch time had fallen alongside CTR, none of this would apply.** The argument works because watch time and DAU moved the right way; it is not a general licence to dismiss a CTR drop. Engagement rate, listed above as a business metric, fell 0.1pp (-3.1% relative); this decision does not weigh th
    new: if watch time had fallen alongside ctr, none of this would apply. the argument works only if watch time rose significantly and dau did not drop significantly; it is not a general licence to dismiss a ctr drop. engagement rate, listed above as a business metric, fell 0.1pp (-#% relative); this decisi
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.61) - Watch time up 3.6%, the primary goal
    new: watch time up #%, the primary goal; the ship needs it significant at p < # (#)
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.98) - CTR down 2.4%, the price of the items swapped out (Part 5.1)
    new: ctr down #%, the price of the items swapped out (#)
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.98) (Part 5.2). A lower alpha can admit an item from a category
    new: (#). a lower alpha can admit an item from a category
- [core/section-5-reranking-stage/5.3-reranking-results.md] (1.0) **A non-monotonic diversity column is therefore not proof of a bug.** Check the pipeline first: alpha not reaching the scorer, a pool that changed between runs, a metric computed on the wrong slate - the input-side checks from Part 5.2. If the pipeline is correct and a label metric is flat or revers
    new: a non-monotonic diversity column is therefore not proof of a bug. check the pipeline first: alpha not reaching the scorer, a pool that changed between runs, a metric computed on the wrong slate - the input-side checks from #. if the pipeline is correct and a label metric is flat or reversed while in
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.93) **Number 5 follows from the section above.** (Corrected 2026-12-08: also said Number 5 "is the one people miss", a frequency no source gives.) A tuned constant is a measurement with an expiry date. Anything chosen empirically needs re-tuning on a schedule, because the curve it sits on belongs to a d
    new: number 5 follows from the alpha sweep in # (tuning alpha for optimal trade-off). (corrected 2026-12-08: also said number 5 "is the one people miss", a frequency no source gives.) a tuned constant is a measurement with an expiry date. anything chosen empirically needs re-tuning on a schedule, because
- [core/section-5-reranking-stage/5.3-reranking-results.md] (1.0) **The discriminator, as in Part 5.2's debugging section: measure the inputs, not the output.** Every cause above produces the same falling watch-time line. They separate only at the pool, the embeddings and the user mix.
    new: the discriminator, as in #'s debugging #: measure the inputs, not the output. every cause above produces the same falling watch-time line. they separate only at the pool, the embeddings and the user mix.
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.91) Tuning alpha or adding a penalty shifts probabilities. If someone says "exactly one," "at most two," or "never," that is a **count or a filter**, and no amount of penalty weight delivers it. This is the same argument as Part 5.2: a count is not a distance.
    new: tuning alpha or adding a penalty shifts probabilities. if someone says "exactly one," "at most two," or "never," that is a count or a filter , and no amount of penalty weight delivers it. this is the same argument as # (when you do want counts inside the algorithm): a count is not a distance.
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.99) **Ordering constraints need the ordering step, not selection** (Part 5.1). "The ad must not be in slot 1" is about arrangement. Selecting the right 10 items cannot satisfy it; only placing them can.
    new: ordering constraints need the ordering step, not selection (#). "the ad must not be in slot 1" is about arrangement. selecting the right 10 items cannot satisfy it; only placing them can.
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.99) **None of this requires retraining.** Quotas, filters, reserved slots and alpha are all config, which is the operational argument for re-ranking being its own stage (Part 5.1).
    new: none of this requires retraining. quotas, filters, reserved slots and alpha are all config, which is the operational argument for re-ranking being its own stage (#).
- [core/section-5-reranking-stage/5.3-reranking-results.md] (0.99) Video: creator and category. Commerce: brand and price band. Job search: employer and seniority. News: story and outlet. The structure from Part 5.1 never changes; only the axis names do.
    new: video: creator and category. commerce: brand and price band. job search: employer and seniority. news: story and outlet. the structure from # never changes; only the axis names do.
- [core/section-6-evaluation-production/6.1-evaluation-offline.md] (0.99) **The same two words carry three unrelated distinctions:** evaluation (here), training (Part 2.4),
    new: the same two words carry three unrelated distinctions: evaluation (here), training (#),
- [core/section-6-evaluation-production/6.1-evaluation-offline.md] (0.98) why re-ranking must SELECT rather than reorder (Part 5.1)
    new: why re-ranking must select rather than reorder (#)
- [core/section-6-evaluation-production/6.1-evaluation-offline.md] (0.98) **Always report recall by segment** (Part 6.4), for two reasons.
    new: always report recall by segment (#), for two reasons.
- [core/section-6-evaluation-production/6.1-evaluation-offline.md] (0.98) trivially maximized by returning random items (Part 5.3).
    new: trivially maximized by returning random items (#).
- [core/section-6-evaluation-production/6.1-evaluation-offline.md] (0.96) 1. Serving-time blending (Part 4.5)
    new: serving-time blending (#)
- [core/section-6-evaluation-production/6.1-evaluation-offline.md] (0.99) **The base-rate log loss is the Shannon entropy of the label distribution** - the Part 5.3 formula
    new: the base-rate log loss is the shannon entropy of the label distribution - the # formula
- [core/section-6-evaluation-production/6.1-evaluation-offline.md] (0.99) **Connection to `pos_weight` (Part 4.7).** Training with `pos_weight` breaks calibration
    new: connection to pos weight (#). training with pos weight breaks calibration
- [core/section-6-evaluation-production/6.1-evaluation-offline.md] (0.61) **Leave a gap where labels are delayed.** A "watched to completion" label taking 24 hours to
    new: leave a gap where labels are delayed. the engagement label (like, share, rewatch) arrives an
- [core/section-6-evaluation-production/6.1-evaluation-offline.md] (0.99) bias is gone and variance is the limit (Part 6.2). Compute the interval anyway, but do not mistake
    new: bias is gone and variance is the limit (#). compute the interval anyway, but do not mistake
- [core/section-6-evaluation-production/6.2-evaluation-online.md] (0.75) **The one-line relationship with Part 6.1:**
    new: the one-line relationship with offline evaluation (#-#):
- [core/section-6-evaluation-production/6.2-evaluation-online.md] (0.8) Watch time: mean 195s, sigma 500s          (same values as Part 4.8)
    new: watch time: mean 195s, sigma 500s (same values as #, sample size and duration)
- [core/section-6-evaluation-production/6.2-evaluation-online.md] (0.76) Duration is set by novelty and seasonality (above), but the *detectable effect* is set by variance.
    new: duration is set by novelty and seasonality (#, so the reason to run for two weeks is not statistical power), but the detectable effect is set by variance.
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.99) p99 latency: 280ms (99% of requests under this; the baseline in Part 6.6)
    new: p99 latency: 280ms (99% of requests under this; the baseline in #)
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.98) p99 <= 300ms (the total budget; alert when p99 exceeds it, Part 6.6)
    new: p99 <= 300ms (the total budget; alert when p99 exceeds it, #)
- [core/section-6-evaluation-production/6.3-production-latency.md] (1.0) **The breakdown and the percentiles measure different things.** The stage numbers in the breakdown above are budgets: the most time each stage may take. Their sum, 290ms, leaves 10ms unallocated (Part 1.1). Most requests finish every stage well under its budget, so the median request takes 120ms. Th
    new: the breakdown and the percentiles measure different things. the stage numbers in the breakdown above are budgets: the most time each stage may take. their sum, 290ms, leaves 10ms unallocated (#). most requests finish every stage well under its budget, so the median request takes 120ms. the slowest 1
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.98) system computes the user embedding per request (Part 3.4)
    new: system computes the user embedding per request (#)
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.99) - Savings: 10ms (Part 6.5). This is the saving that takes retrieval from 50ms to 40ms:
    new: savings: 10ms (#). this is the saving that takes retrieval from 50ms to 40ms:
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.78) nprobe 10 (the production setting, Part 3.3):
    new: nprobe 10 and 8-byte pq codes (the production setting, #):
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.75) difference                     30,000   = about 1.6% of search cost
    new: difference 30,000 = at most about 4% of index compute
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.62) number of vectors scanned.
    new: number of layers: 3
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.72) nlist** (Part 3.3), because they set how many vectors get scanned at all.
    new: because they set how many vectors get scanned at all. (fixed 2026-12-11: the scan
- [core/section-6-evaluation-production/6.3-production-latency.md] (0.98) p99 latency            > 300ms (the budget; baseline ~280ms, Part 6.6)
    new: p99 latency 300ms (the budget; baseline ~280ms, #)
- [core/section-6-evaluation-production/6.4-production-retrieval-sources.md] (0.98) context features (Part 3.4)       has no history, so the score is a
    new: context features (#) has no history, so the score is a
- [core/section-6-evaluation-production/6.4-production-retrieval-sources.md] (0.99) a weight treats them as the same kind of number. This is the calibration problem from Part 6.1 in a
    new: a weight treats them as the same kind of number. this is the calibration problem from # in a
- [core/section-6-evaluation-production/6.4-production-retrieval-sources.md] (0.98) reliable by being made more sophisticated (Part 6.3).
    new: reliable by being made more sophisticated (#).
- [core/section-6-evaluation-production/6.4-production-retrieval-sources.md] (0.95) mix by segment (Part 3.6).
    new: mix by segment (#).
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.99) Part 6.6 records why this module's earlier savings figures were withdrawn: any savings figure has to
    new: # records why this #'s earlier savings figures were withdrawn: any savings figure has to
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.99) **Does this go stale faster than you can refresh it?** (Same question as Part 3.4.) It sorts the
    new: does this go stale faster than you can refresh it? (same question as #.) it sorts the
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.99) requests queue, latency goes non-linear (Part 6.3), and retries can make it worse.
    new: requests queue, latency goes non-linear (#), and retries can make it worse.
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.99) retrieval-latency trade in Part 6.3 - the benefit is measured and the cost is not.
    new: retrieval-latency trade in # - the benefit is measured and the cost is not.
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.98) Computed per request: ~5ms in the user tower (Part 6.3)
    new: computed per request: ~5ms in the user tower (#)
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.99) User preferences change within hours, so the embedding is computed at serving time (Part 3.4).
    new: user preferences change within hours, so the embedding is computed at serving time (#).
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.98) Update frequency: every 6-12 hours, with each TTNN retrain (Part 3.3)
    new: update frequency: every 6-12 hours, with each ttnn retrain (#)
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.98) Use IVF_PQ: ~36 GB (24 GB codes + 12 GB ID lists, Part 3.3)
    new: use ivf pq: ~36 gb (24 gb codes + 12 gb id lists, #)
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.99) Latency saving: 10ms per request (Part 6.3: takes retrieval from 50ms to 40ms)
    new: latency saving: 10ms per request (#: takes retrieval from 50ms to 40ms)
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.99) FAISS index            6-12h   Rebuilt with every TTNN retrain (see Part 3.3 - the index
    new: faiss index 6-12h rebuilt with every ttnn retrain (see # - the index
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (1.0) **Social signals in retrieval.** Here the item tower reads ID and content only (Part 3.2), so counts reach retrieval through the popularity source. Putting counts into the item tower is a valid alternative. The counts then reach the index only when an item is re-embedded: at the next rebuild, or soo
    new: social signals in retrieval. here the item tower reads id and content only (#), so counts reach retrieval through the popularity source. putting counts into the item tower is a valid alternative. the counts then reach the index only when an item is re-embedded: at the next rebuild, or sooner by re-e
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.96) near-generic vector (Part 3.6).
    new: near-generic vector (#).
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.98) accumulate. TTNN's share rises as history builds (Part 3.6).
    new: accumulate. ttnn's share rises as history builds (#).
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.98) Cache hit rate:   target 90%+, typical 92% (Part 6.6)
    new: cache hit rate: target 90%+, typical 92% (#)
- [core/section-6-evaluation-production/6.5-production-caching-strategy.md] (0.99) - Hit rate drops below 85% -> cache too small or corrupted (same threshold as Part 6.6)
    new: hit rate drops below 85% - cache too small or corrupted (same threshold as #)
- [core/section-6-evaluation-production/6.6-production-serving-infrastructure.md] (0.97) 1. Rebuild FAISS index (~1 hour, per Part 3.3)
    new: rebuild faiss index (~1 hour, per #)
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.98) Part 6.4, applied to architecture instead of to candidates.
    new: #, applied to architecture instead of to candidates.
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.98) 8.5%   the product's real click-through rate. Parts 4.8, 5.3, 6.6.
    new: #% the product's real click-through rate. #, #, #.
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.99) it** (Part 6.1, calibration). Recalibrate on a held-out set at the true prevalence before blending.
    new: it (#, calibration). recalibrate on a held-out set at the true prevalence before blending.
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.99) (Corrected 2026-12-08: read "large gradient", "tiny gradient" and "Ratio: 25x imbalance", as if the total gradients differed 25x. The 25x is the push toward the positive class, Part 1.4.)
    new: (corrected 2026-12-08: read "large gradient", "tiny gradient" and "ratio: 25x imbalance", as if the total gradients differed 25x. the 25x is the push toward the positive class, #.)
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.98) losses diverge (Part 1.4). It is not available at step 0
    new: losses diverge (#). it is not available at step 0
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.93) TRAINING   L_total = 2.0*L_ctr + 3.3*L_watch + 50.0*L_eng           (Parts 1.4, 4.2, 4.7)
    new: training l total = # l ctr + # l watch + # l eng (#)
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.99) SERVING    score   = 0.5*p_ctr + 0.3*p_watch + 0.2*(1 - p_eng_none)  (Parts 4.1, 4.5, 6.1)
    new: serving score = # p ctr + # p watch + # (1 - p eng none) (#, #, #)
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.99) retraining.** Part 4.3 tunes the serving blend. Loss weights can be A/B tested too, but each arm
    new: retraining. # tunes the serving blend. loss weights can be a/b tested too, but each arm
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.91) **Correction, 2026-09-16.** Earlier versions of Parts 4.2, 4.5, 4.7 and this section used
    new: correction, 2026-09-16. earlier versions of # #, #, # (now # to #) and this # used
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.99) weight. That gives the rarest head less than an equal share, which is the Part 1.4 equal-weights
    new: weight. that gives the rarest head less than an equal share, which is the # equal-weights
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.99) engagement loss oscillates (Part 1.4). Escalate to dynamic loss-weighting only when per-task
    new: engagement loss oscillates (#). escalate to dynamic loss-weighting only when per-task
- [core/section-7-reflection-integration/7.1-reflection-design-choices.md] (0.98) quarterly A/B test (Part 4.3) tunes the serving blend, not these.
    new: quarterly a/b test (#) tunes the serving blend, not these.
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) Mechanism: offline labels come from what the previous model showed (Part 6.1)
    new: mechanism: offline labels come from what the previous model showed (#)
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) (Corrected 2026-12-08: said "CTR's gradient is ~25x larger". The 25x is the push toward the positive class; the total gradient is not 25x larger, Part 1.4.)
    new: (corrected 2026-12-08: said "ctr's gradient is ~25x larger". the 25x is the push toward the positive class; the total gradient is not 25x larger, #.)
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) **What ships is fixed inverse-frequency loss weights, not loss-weighting.** Part 7.1 records the
    new: what ships is fixed inverse-frequency loss weights, not loss-weighting. # records the
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) it carries an oscillation failure mode (Part 1.4). The quarterly A/B test tunes the separate
    new: it carries an oscillation failure mode (#). the quarterly a/b test tunes the separate
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.95) serving blend (Part 4.3).
    new: serving blend (#).
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) beats a model, because the model has nothing to learn from. This is the Part 7.1 pattern again -
    new: beats a model, because the model has nothing to learn from. this is the # pattern again -
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (1.0) **Feature hydration** is the standard term for the lookup steps: a request arrives holding only IDs, and the system fills in ("hydrates") the full features for each ID from a feature store, a key-value store that serves the latest feature values online. It happens twice, once for the user before ret
    new: feature hydration is the standard term for the lookup steps: a request arrives holding only ids, and the system fills in ("hydrates") the full features for each id from a feature store, a key-value store that serves the latest feature values online. it happens twice, once for the user before retriev
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.97) Retrieval trained on Aug 1-25 features
    new: retrieval trained on aug 1-24 features
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.97) Ranking trained on Aug 1-25 features
    new: ranking trained on aug 1-24 features
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.81) anything that shares a representation: a retrieval retrain and its ANN index rebuild (below).
    new: anything that shares a representation: a retrieval retrain and its ann index rebuild (the stages are coupled through data, above).
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.96) - Per-head metrics (AUC and log loss for each head, Part 6.1)
    new: per-head metrics (auc and log loss for each head, # and #)
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) category entropy, creator diversity, Part 5.3), which looks at one user's 10. (Added 2026-12-10,
    new: category entropy, creator diversity, #), which looks at one user's 10. (added 2026-12-10,
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) Drift means the data being served moves away from the data the model was trained on. Accuracy falls with no error, and "nobody changed anything" is the typical report (Part 5.3).
    new: drift means the data being served moves away from the data the model was trained on. accuracy falls with no error, and "nobody changed anything" is the typical report (#).
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) | Concept drift | what the same inputs predict (Part 2.5) | accuracy on recent labeled data drops while inputs are stable | retrain more often |
    new: concept drift what the same inputs predict (#) accuracy on recent labeled data drops while inputs are stable retrain more often
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) | Base-rate drift | the positive rate | actual rate vs mean predicted rate; PR-AUC moves with the model unchanged (Part 6.1) | recalibrate |
    new: base-rate drift the positive rate actual rate vs mean predicted rate; pr-auc moves with the model unchanged (#) recalibrate
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) | Training-serving skew (look-alike) | the same feature computed differently at serving (Part 4.6) | log serving features and compare with training values for the same rows | fix the pipeline; do not retrain |
    new: training-serving skew (look-alike) the same feature computed differently at serving (#) log serving features and compare with training values for the same rows fix the pipeline; do not retrain
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.97) | Feedback loop (look-alike) | the model shapes its own training data (Part 1.1, above) | catalog coverage and exposure diversity falling across retrains | exploration traffic |
    new: feedback loop (look-alike) the model shapes its own training data (#, #) catalog coverage and exposure diversity falling across retrains exploration traffic
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) **Two speeds of check.** Without labels (features, scores, segment mix) is fast. With labels (AUC, log loss, predicted vs actual rate) waits for label delay (Part 2.5).
    new: two speeds of check. without labels (features, scores, segment mix) is fast. with labels (auc, log loss, predicted vs actual rate) waits for label delay (#).
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (1.0) **What each kind breaks.** Concept drift and input drift lower accuracy, so they cause most of the slow quality losses with no code change. Base-rate drift leaves the ranking order intact but makes the predicted probabilities wrong, so it breaks calibration and moves PR-AUC (a random model's PR-AUC 
    new: what each kind breaks. concept drift and input drift lower accuracy, so they cause most of the slow quality losses with no code change. base-rate drift leaves the ranking order intact but makes the predicted probabilities wrong, so it breaks calibration and moves pr-auc (a random model's pr-auc equa
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) | Time-aware features | time of day, day of week, season (Part 2.2) | handles only repeating patterns |
    new: time-aware features time of day, day of week, season (#) handles only repeating patterns
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) | Freshness score | `freshness = exp(-lambda * dt)`, dt = time since upload or last activity; a feature, or a boost at re-ranking (the freshness slot, Part 5.1) | lambda sets how fast it decays, and is tuned |
    new: freshness score freshness = exp(-lambda dt) , dt = time since upload or last activity; a feature, or a boost at re-ranking (the freshness slot, #) lambda sets how fast it decays, and is tuned
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) | Trending score | recent engagement rate, such as likes, comments and shares per hour; a feature or a re-ranking boost (trending rank, Part 2.2) | compute it only from data before the row's time, or it leaks the label (Part 1.1) |
    new: trending score recent engagement rate, such as likes, comments and shares per hour; a feature or a re-ranking boost (trending rank, #) compute it only from data before the row's time, or it leaks the label (#)
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) | Sequence models | encode the user's recent actions in order, so short-term interest enters each request (Part 8.1) | more serving cost than aggregate features |
    new: sequence models encode the user's recent actions in order, so short-term interest enters each request (#) more serving cost than aggregate features
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.78) | Online learning | update the model on each new event (for example FTRL for linear models) | not used in this system: its "online training" is batch retraining every 6 hours on clicks (Part 2.4) |
    new: online learning update the model on each new event (for example ftrl for linear models) not used in this system: its "online training" is batch retraining every 6-12 hours on clicks (#). (fixed 2026-12-11: said every 6 hours; the cadence is 6-12 hours everywhere else. [[r02]] entry 48.)
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) - Retrieval weak on cold-start (recall 45% vs 75% for warm users, blended, Part 6.4)
    new: retrieval weak on cold-start (recall 45% vs 75% for warm users, blended, #)
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.98) 0.5 points - inside week-to-week variation (Part 6.1).
    new: # points - inside week-to-week variation (#).
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) - Caching becomes critical (Part 6.5). No savings percentage is given here;
    new: caching becomes critical (#). no savings percentage is given here;
- [core/section-7-reflection-integration/7.2-reflection-lessons-integration.md] (0.99) Part 6.6 records why the previously stated figures did not survive checking
    new: # records why the previously stated figures did not survive checking
- [core/section-8-special-topics/8.1-sequence-features-encoding.md] (0.98) > - Retrieval user tower (last ~5 videos) - see Part 3.2
    new: retrieval user tower (last ~5 videos) - see #
- [core/section-8-special-topics/8.1-sequence-features-encoding.md] (0.99) > - Ranking feature hydration (last ~10 videos) - source Q82; no Part 4 module covers this yet
    new: ranking feature hydration (last ~10 videos) - source q82; no # # covers this yet
- [core/section-8-special-topics/8.1-sequence-features-encoding.md] (0.98) - Hidden dimension: 64  (matches the 64-dim item tower, Part 3.2)
    new: hidden dimension: 64 (matches the 64-dim item tower, #)
- [core/section-8-special-topics/8.1-sequence-features-encoding.md] (0.99) (Clarified 2026-12-08: the code did not name the norm. norm1 and norm2 are LayerNorm, which Part 1.2 lists for Transformers.)
    new: (clarified 2026-12-08: the code did not name the norm. norm1 and norm2 are layernorm, which # lists for transformers.)
- [core/section-8-special-topics/8.1-sequence-features-encoding.md] (0.99) The transformer is frozen, but its inputs come from the TTNN item tower, which retrains every 6-12 hours (Part 3.3). Each retrain moves every item embedding to a new vector space (Part 7.2). A frozen encoder reading embeddings from a newer tower is reading a space it was never trained on. Nothing er
    new: the transformer is frozen, but its inputs come from the ttnn item tower, which retrains every 6-12 hours (#). each retrain moves every item embedding to a new vector space (#). a frozen encoder reading embeddings from a newer tower is reading a space it was never trained on. nothing errors, and the 
- [core/section-8-special-topics/8.1-sequence-features-encoding.md] (0.99) (illustrative only - the shipped ranker is the 428-dim DCNv2 of Part 4.5, not this stack)
    new: (illustrative only - the shipped ranker is the 428-dim dcnv2 of #, not this stack)
- [core/section-8-special-topics/8.1-sequence-features-encoding.md] (0.99) (Corrected 2026-12-07: called each row a ranking request. A ranking request scores 100 candidates (Part 6.3), so one request gives 100 rows.)
    new: (corrected 2026-12-07: called each row a ranking request. a ranking request scores 100 candidates (#), so one request gives 100 rows.)
- [core/section-8-special-topics/8.1-sequence-features-encoding.md] (1.0) (Corrected 2026-12-07: said the total "fits in latency budget". The shipped ranking stage already takes the whole 100ms budget at baseline, and 75ms after quantization (Part 6.3). So the encoder's extra time, at least step 3's ~5ms, fits only next to the quantized ranker.)
    new: (corrected 2026-12-07: said the total "fits in latency budget". the shipped ranking stage already takes the whole 100ms budget at baseline, and 75ms after quantization (#). so the encoder's extra time, at least step 3's ~5ms, fits only next to the quantized ranker.)
- [core/section-8-special-topics/8.2-text-image-encoders.md] (1.0) Cold-start is the whole reason this module exists. A brand-new video has no interactions, so the TTNN item tower has nothing behavioral to embed (see Part 3.2, out-of-distribution cold start). The only signal available on day one is **content**: the title text and the thumbnail image.
    new: cold-start is the whole reason this # exists. a brand-new video has no interactions, so the ttnn item tower has nothing behavioral to embed (see #, out-of-distribution cold start). the only signal available on day one is content : the title text and the thumbnail image.
- [core/section-8-special-topics/8.2-text-image-encoders.md] (1.0) **Note the objective.** CLIP is trained with the same contrastive setup as your TTNN - a two-tower model, in-batch negatives, temperature-scaled softmax (Part 1.3). CLIP's two towers are text and image instead of user and item. If you understand InfoNCE, you already understand how CLIP was trained.
    new: note the objective. clip is trained with the same contrastive setup as your ttnn - a two-tower model, in-batch negatives, temperature-scaled softmax (#). clip's two towers are text and image instead of user and item. if you understand infonce, you already understand how clip was trained.
- [core/section-8-special-topics/8.2-text-image-encoders.md] (1.0) (Corrected 2026-12-07: this block said a cold-start item has no interaction data, so the mechanism "fails exactly when you need it". The new video lacks its own clicks, but the shared projections and tower train on other videos' clicks and apply to it. That is why content inputs place a new video at
    new: (corrected 2026-12-07: this block said a cold-start item has no interaction data, so the mechanism "fails exactly when you need it". the new video lacks its own clicks, but the shared projections and tower train on other videos' clicks and apply to it. that is why content inputs place a new video at
- [core/section-8-special-topics/8.2-text-image-encoders.md] (0.94) L2-normalize (Part 3.3)
    new: l2-normalize (#)
- [core/section-8-special-topics/8.2-text-image-encoders.md] (1.0) **Store the encoder output, not the projected 64-dim vector.** The projection is part of the item tower, and the tower retrains every 6-12 hours (Part 3.3). A 64-dim vector stored at upload was produced by the projection as it was on upload day, so it goes stale at the next retrain. The 512-dim enco
    new: store the encoder output, not the projected 64-dim vector. the projection is part of the item tower, and the tower retrains every 6-12 hours (#). a 64-dim vector stored at upload was produced by the projection as it was on upload day, so it goes stale at the next retrain. the 512-dim encoder output 
- [core/section-8-special-topics/8.2-text-image-encoders.md] (0.97) ANN index         IVF_PQ                   = ~36 GB  (Part 3.3)
    new: ann index ivf pq = ~36 gb (#)
- [core/section-8-special-topics/8.3-wukong-scaling-law.md] (1.0) **Units.** GFLOP/example is billions of floating-point operations (multiplies or adds) to process one training example. FLOP is a count; FLOPS is a rate and rates hardware. One order of magnitude is 10x. For scale: a 64-dim dot product is about 128 FLOP; one full-rank DCNv2 cross layer (300 x 300 we
    new: units. gflop/example is billions of floating-point operations (multiplies or adds) to process one training example. flop is a count; flops is a rate and rates hardware. one order of magnitude is 10x. for scale: a 64-dim dot product is about 128 flop; one full-rank dcnv2 cross layer (300 x 300 weight
- [core/section-8-special-topics/8.3-wukong-scaling-law.md] (1.0) **Multi-hot input.** A categorical feature is a vector with one slot per value; "hot" slots are 1. One-hot has one hot slot; multi-hot has several (a set, such as liked categories). Each hot slot's row is looked up and the rows are pooled, usually by sum. Only hot indices are stored, which is what m
    new: multi-hot input. a categorical feature is a vector with one slot per value; "hot" slots are 1. one-hot has one hot slot; multi-hot has several (a set, such as liked categories). each hot slot's row is looked up and the rows are pooled, usually by sum. only hot indices are stored, which is what makes
- [core/section-8-special-topics/8.3-wukong-scaling-law.md] (0.97) | DCNv2 (Part 4.5) | +1 (multiplies by x_0) | 7 | 63 |
    new: dcnv2 (#) +1 (multiplies by x 0) 7 63
- [core/section-8-special-topics/8.3-wukong-scaling-law.md] (0.99) **Reachable is not exhaustive.** Each layer keeps nF + nL embeddings, so the model learns which high-order combinations to keep. This is the same "which products to keep" role weights play in Part 4.5.
    new: reachable is not exhaustive. each layer keeps nf + nl embeddings, so the model learns which high-order combinations to keep. this is the same "which products to keep" role weights play in #.
- [core/section-8-special-topics/8.3-wukong-scaling-law.md] (0.98) 2. Serving has a latency budget (Part 6.3), so the served model is small.
    new: serving has a latency budget (#), so the served model is small.
