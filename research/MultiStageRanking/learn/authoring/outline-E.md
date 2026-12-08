# 7 Evaluation: offline and online
> How do we know a retrieval, ranking or re-ranking model is better, now that sections 4-6 have built all three stages?

## 7.1 What evaluation is for [core 6.1, 6.2, 4.8]
> Before any metric: what do "offline" and "online" mean, and which question can each one answer?

### 7.1.1 Offline, online, production: the terms
> The two words describe whether a real user experiences the model, not where the data came from.
- Offline and online evaluation both use production data, so the difference is whether a real user experiences the new model while the rows are written.
- Offline evaluation: your model serves nobody and you replay recorded rows, so it is repeatable and affects no user.
- Online evaluation (an A/B test): your model serves live traffic and the rows are created by it, so users are affected and a test takes weeks and runs once.
- The same row is online while it is written and offline once it lands in the warehouse.
- Offline rows were written by the previous model, so offline evaluation has the missing-label problem (7.2.2); online rows are written by your model, so it does not arise.
- The same two words carry three unrelated distinctions: evaluation, training and feature computation.
- For evaluation and feature computation, online means in the live request path with a user waiting.
- Online training is the exception: in this project it means frequent batch retraining on fresh, incomplete labels every 6-12 hours, and no request waits on it (see section 3, core 2.4).
- Public benchmarks (MovieLens, Criteo) and simulator output are not production data.

### 7.1.2 What offline can answer, and what is central
> Offline evaluation is a cheap filter, so which of its many concepts carry the decisions?
- Models are scored on historical data first, because A/B testing is slow and costs engagement.
- Offline evaluation answers "is this model obviously broken?"; A/B testing answers "is this model better?".
- Improving the offline metric does not turn the first question into the second.
- Central concepts, ranked by how much system behaviour they explain: Recall@K, Precision@K, nDCG@K; AUC + log loss; ROC-AUC vs PR-AUC; the missing-label problem; position bias; temporal split; calibration.
- Supporting concepts refine a decision already framed: graded relevance and gain conventions, popularity baseline and coverage, feature leakage past a correct row split, debugging a moved metric, Platt scaling and isotonic regression.
- Peripheral concepts are names for things already understood: reliability diagram, ECE, Brier score, RIG, MRR, Hit Rate@K, AP vs trapezoidal PR-AUC, offline bootstrap intervals.
- Each peripheral concept is downstream of a central one, so learn it from there.

## 7.2 Building the offline eval set and the missing-label problem [core 6.1]
> Every offline metric is computed on a logged eval set, so what goes into that set, and what can it never contain?

### 7.2.1 Three decisions before any metric
> Each choice about the eval set changes the number before the model is involved.
- Decision 1, what counts as relevant: click < watch >30s < watch to completion < like < share.
  - A stricter label means fewer positives per user, so it lowers the ceiling on Precision@K and raises per-user variance.
  - Match the definition your online metric uses, because otherwise offline and online disagree permanently even when both are computed correctly.
- Decision 2, which users: users with zero positives are usually dropped, so record how many, because changing that filter moves nDCG without touching the model (7.6.4).
- Decision 3, exact or approximate scoring: production retrieval is model plus ANN index, and the index is approximate by design.
  - Evaluating with exact search overstates recall in a fixed direction (illustratively 65% exact against 61% shipped), so the team ships and hunts a bug that does not exist.
  - Evaluate the system you ship; exact search over the catalog is also usually infeasible.

### 7.2.2 The missing-label problem
> The logs only hold labels for what the previous model showed, so offline numbers measure agreement with that model.
- You only have labels for what was shown, because the logs record what the previous model served and nothing about what it never surfaced.
- An item with no row is scored as a negative, but "no row" means "never shown", not "disliked".
- The rows are missing because the previous model chose against those items, so the gap is not random.
- Picks that differ from the previous model have no label, so they are counted as misses, so a new model scores lowest where it differs most.
- The offline number measures how closely the new model matches the old one, which is a different quantity from how good it is.
- More data does not help, because every row comes from one side of the same decision.
- Example: on a six-item catalog where three unshown items would also be engaging, a model picking all the good items scores the same as one picking a single good item, and a model picking only unshown items ranks last.
- Position bias: rank 1 is clicked more regardless of relevance, so reproducing the old ordering scores high; it is the largest single distortion in click logs.
- Selection bias: only items the old model retrieved have labels, so novel but good candidates count as negatives.
- Presentation bias: thumbnail, screen position and autoplay move clicks, so the label partly measures the surface.
- A feedback loop is selection bias repeating across retrains: the model's past choices become its next training and test data, so offline AUC can rise at every retrain while the feed narrows (see 1, core 1.1; 9, core 7.2).
- The missing-label problem is structural, so it sets a ceiling under every other offline metric in this section.

### 7.2.3 Remedies: accept the ceiling, IPW, exploration
> If the labels are missing by design, what can correct for it, and where does each fix stop?
- Remedy 1, cheapest: accept the ceiling and use offline as a filter for obvious failures, not a predictor of lift.
- Remedy 2: inverse propensity weighting (IPW) weights each row by 1 / P(it was shown), so each row stands in for the rows that would exist if the item had been shown its fair share.
- WEAK IPW re-inflates each observed row back to the population it was drawn from (the Horvitz-Thompson estimator), so weighted exposure counts come out equal across items.
- WEAK P(shown), the propensity, must be logged at decision time, because it depends on the live model version, that second's candidate pool and the randomization, and cannot be recovered later.
- WEAK A propensity is a property of the serving policy, not of the model: a deterministic top-K policy has P(shown) of 1 or 0, giving weights 1/1 and 1/0, so IPW needs randomness in serving.
- Small propensities give huge weights (P = 0.01 gives weight 100), so clip them, trading a little bias for much less variance.
- IPW corrects items shown rarely, never items shown never, because at P(shown) = 0 the weight is undefined; so IPW narrows the missing-label problem and does not solve it.
- Remedy 3: exploration traffic serves a small random slice, so part of the log is unbiased by construction; it costs real engagement to buy an evaluable dataset.
- The same problem appears wherever an earlier policy selected what gets observed: page 2+ of web search, ads that lost the auction, rejected loan applicants, screened-out job candidates, blocked spam, treatments not tried.
- Credit scoring calls it reject inference, and its three standard fixes map one-to-one onto the three remedies above.
- The useful transfer question is "what decision produced this data?", because naming the mechanism transfers better than naming a metric.

## 7.3 Ranking metrics [core 6.1]
> With an eval set fixed, which metrics score a ranked list, and what is each one blind to?

### 7.3.1 What each metric reads
> A metric is defined by which part of the model output it reads, because that fixes what it cannot see.
- A model produces scores, sorting them gives the order, and taking the top K gives the set; each step throws information away and none works in reverse.
- Set-only metrics (category entropy, catalog coverage, intra-list similarity, creator diversity) are blind to order and score values, which is why re-ranking must select rather than reorder (see 6, core 5.1).
- Truncated-order metrics (Recall@K, Precision@K, nDCG@K, MRR, Hit Rate@K) are blind to everything below rank K and to score values.
- Whole-list order metrics (ROC-AUC, PR-AUC / AP) are blind to score values.
- Value metrics (log loss, Brier score, ECE; MAE and RMSE for a continuous target) see ranking and calibration both.
- Any strictly increasing transformation of the scores (halving, adding a constant, log, sigmoid) leaves every order-based metric unchanged, because it preserves every a > b comparison.
- So halving every score changes only log loss among these metrics.
- Reading more is not automatically better: AUC reads less and has one meaning, while log loss mixes calibration error with refinement, so the pair is reported together.
- For any head that outputs a probability, AUC alone is half a report, because a launch gated on AUC cannot see a calibration regression.

### 7.3.2 Recall@K and reporting by segment
> Retrieval's metric: what fraction of relevant items reach the next stage at all?
- Recall@K is the fraction of all relevant items returned in the top K.
- Recall is the ceiling on the whole pipeline, because ranking sorts what retrieval hands it and cannot add to it.
- At Recall@100 = 60%, 40% of what the user would engage with cannot reach them whatever the ranking model does.
- Always report recall by user segment, because an overall number is a traffic-weighted average (segment table: see 4, core 6.4).
- An overall number hides a broken segment: at about 20% warm / 70% regular / 10% new traffic, both 75/65/45 and 90/66/10 report about 65% overall, and the second has a broken cold-start path.
- WEAK A gain in a small segment reads as noise: lifting new-user recall 45% -> 65% moves overall recall by 0.10 x 20 = 2 points, inside week-to-week variation.
- Typical figures are warm 75%, regular 65%, new 45%, overall 65%, which is population-weighted and not the mean of the rows (61.7%).
- An overall figure can never exceed its best segment.
- Report "65% overall; 75 / 65 / 45 for warm / regular / new", because a bare 75% can be the warm figure quoted as if it were overall.
- Hit Rate@K is Recall@K with one positive, so under leave-one-out evaluation they are the same number, which is why papers report Hit Rate and production does not.

### 7.3.3 Precision@K, ceilings and averaging
> Ranking's user-facing metric: what fraction of the K shown items were engaged with, and what caps it?
- Precision@K is the fraction of the K items shown that the user engaged with; it measures the user's experience and says nothing about order within the K.
- Precision@K has a maximum set by the data, not the model: min(R, K) / K for R relevant items available.
- At R = 3, K = 10 the cap is 30%, so 0.18 is 60% of achievable; at R = 40 the same 0.18 is poor.
- Before judging any bounded number, state its maximum in this situation.
- Averaging across users conflates two things, because each user has a different cap, so the average moves when the model changes and when engagement changes.
- Two users with a perfect model can score 0.20 and 0.50.
- As a product number the average is correct, because a narrow user does get a worse feed; as a model number it is confounded.
- R-precision computes precision at K = R, so the cap is 100% for everyone.
- Macro averaging averages the per-user metric so each user counts equally; micro pools counts so heavy users dominate; macro is usual, and you must state which you used.
- Target Precision@K: 15-25%, depending on click rate.

### 7.3.4 nDCG@K and MRR
> How to score position inside the top K, and compare users with different numbers of relevant items.
- nDCG@K: discount at position i = 1 / log2(i + 1); DCG = sum over positions of (gain x discount); nDCG = DCG / Ideal DCG.
- The log discount drops steeply at the top and flatly further down, because rank 1 vs 2 matters and rank 19 vs 20 does not (both off screen).
- WEAK nDCG does two separate things: discounting fixes "Precision@K cannot tell an early hit from a late one", and normalizing fixes "Precision@K cannot be compared across users with different numbers of relevant items".
- WEAK Only normalizing removes the differing-cap confound, because Ideal DCG grows with that user's own count of relevant items; unnormalized DCG for two users (1.631 vs 2.949) is still confounded.
- Normalizing removes the differing-ceiling effect, not every population effect.
- Use nDCG to compare models and Precision@K to describe the product.
- nDCG accepts graded relevance (0/1/2/3): linear gain = grade gives grade 3 -> 3; exponential gain = 2^grade - 1 gives grade 3 -> 7 (the common default).
- State which gain convention you used, because two teams reporting "nDCG@10" under different conventions report different quantities.
- Target: 0.65-0.75 nDCG@10.
- WEAK Evaluate the expression before concluding: two models' nDCG were once judged "slightly" different when the values were 0.850 vs 0.693.
- MRR is the mean over users of 1 / (rank of the first relevant item); it ignores everything after the first hit, so it does not fit a feed.
- MRR appears in research, where holding out each user's latest interaction creates one correct answer, and in search-like surfaces.

### 7.3.5 Which metrics each stage reports
> Given the menu, which numbers does each stage actually put on its dashboard?
- Retrieval: Recall@100 and Recall@500 are the numbers that matter, plus catalog coverage to catch a model returning the same items to everybody.
- Retrieval AUC is a training-time diagnostic only, over sampled negatives, because no meaningful ROC curve exists over 3B items and the negatives are drawn rather than observed.
- Ranking: AUC (ranking) + log loss (calibration) for each binary head: CTR, watch>30s, engagement.
- A watch-seconds regression head would use MAE or RMSE, or Spearman if only order matters.
- A policy / abuse head uses PR-AUC, at about 0.05% positives.
- The blended output needs its own metric (nDCG@10, nDCG@20), because every head can improve while the blend gets worse.
- Re-ranking: category entropy (against its ceiling log(K)), creator diversity ratio and intra-list similarity, each beside a relevance number, because returning random items maximizes diversity (see 6, core 5.3).
- PR-AUC / AP is standard in IR and object detection (mAP) and for abuse, fraud and moderation; it is not a CTR metric.
- Catalog coverage is underreported, and it catches a model collapsed onto popular items.

## 7.4 Classification metrics [core 6.1]
> Ranking heads are binary classifiers, so how do threshold-swept metrics behave on rare positives?

### 7.4.1 Two ways to use a model's scores, and why sweep
> Fixed-slot metrics and threshold-swept metrics answer different questions.
- Way 1 fills a fixed number of slots: K comes from the product, the denominator is always K, and everything below rank K is invisible (Recall@K, Precision@K, nDCG@K).
- Way 2 picks a score cutoff: the number of items acted on moves with the cutoff, so precision changes at every cutoff, so you sweep and take the area (ROC-AUC, PR-AUC).
- Precision@K is precision at the cutoff where exactly K items are flagged; PR-AUC is the area under the whole curve.
- If 10 slots become 20, a Way 1 metric is obsolete and a Way 2 metric is unchanged.
- The imbalance problem in 7.4.2 exists only in Way 2, because in Way 1 the denominator is pinned at K.
- The cutoff is not part of the model; it is a product decision ("review 500 a day", "catch 95% of violations", "fill 10 slots").
- Measuring at one cutoff can pick the wrong model, because two models' curves can cross, so evaluating at the default 0.5 can report "about the same".
- AUC ranks many models with one number and cannot show a crossing, so sweep and rank by AUC during development, then read the curve at the business constraint once the operating point is known.
- Reporting AUC without the operating point omits the number that describes what users get.

### 7.4.2 ROC-AUC vs PR-AUC: one denominator
> Why the same model can read 0.891 and 0.261 at once.
- ROC-AUC plots TPR = TP/(TP+FN) against FPR = FP/(FP+TN); PR-AUC plots precision = TP/(TP+FP) against recall = TP/(TP+FN).
- The whole difference is one denominator: FPR divides false positives by FP + TN, precision divides them by TP + FP.
- At low prevalence TN is enormous and TP small, so the same false positives are a small fraction of one denominator and most of the other.
- Reference case: one model at 2% positives (20,000 hits, 980,000 non-hits) gives ROC-AUC 0.891 and PR-AUC 0.261.
- At its "low" cutoff, 147,000 false positives read as FPR 0.15 and as 9.8% precision, so a team reporting FPR 0.15 ships a model where nine of ten surfaced items are wrong.
- WEAK Compute the count, not just the rate: a fraud model at 1% prevalence, 70% recall, FPR 0.08 has precision 8.1%, so "FPR is only 8%" means 39,600 customers wrongly blocked a day.
- A random model scores ROC-AUC 0.5 at any prevalence, and PR-AUC equal to the eval set's prevalence, because a random subset at any cutoff has the prevalence's share of positives.
- PR-AUC 0.261 against a 0.02 baseline is 13x random, a useful model; 0.26 at 40% prevalence is below random.
- Always report the prevalence beside PR-AUC, because skipping it kills a working project or ships a below-random one.
- ROC-AUC below 0.5 usually means a bug (inverted labels, flipped sign, swapped columns): flipping the sign of 0.35 gives 0.65.
- Use a random model for the PR baseline, not a constant one, because a constant score has no cutoff to sweep and its PR curve is degenerate.

### 7.4.3 Class balance and the downsampling trap
> ROC-AUC ignores the class ratio and PR-AUC does not, so resampled eval sets mislead.
- TPR's denominator is positives only and FPR's is negatives only, so changing the class ratio moves neither.
- Precision's denominator mixes both classes, so adding negatives grows FP with TP unchanged and precision falls.
- Doubling the negatives at one cutoff leaves TPR 0.80 and FPR 0.15 and halves precision from 0.098 to 0.052.
- ROC-AUC equals the probability that a random hit scores above a random non-hit, which is 0.5 for a random scorer whatever the counts.
- Downsampled negatives inflate PR-AUC and leave ROC-AUC alone: at one cutoff precision reads 9.8% against 980,000 negatives and 84.2% against 20,000.
- If negatives are downsampled, use the true class ratio or reweight negatives back, because otherwise a team reports PR-AUC 0.84, ships, and finds live precision under 10%.
- WEAK "Use PR-AUC on imbalanced data" is about production prevalence: keeping all positives and 1 in 50 negatives turns a 2% set into a ~50% one, so the premise is gone and ROC-AUC is the trustworthy number.
- WEAK Before applying a conditional rule, state its condition and test it against the case.

### 7.4.4 Why ROC-AUC is still needed
> PR-AUC answers usability at production prevalence, but it has costs that ROC-AUC does not.
- Prevalence drifts and PR-AUC moves with it: one unchanged model reads PR-AUC 0.261 at 2% and 0.158 at 1% while ROC-AUC holds at 0.891.
- So PR-AUC cannot separate "the model got worse" from "positives got rarer" (label drift: see 9, core 7.2).
- The eval set may not carry production's class ratio (7.4.3).
- ROC-AUC is comparable across markets, quarters and benchmarks; PR-AUC is not.
- ROC-AUC 0.88 is readable alone, while PR-AUC 0.79 is not until someone supplies the prevalence, which is usually lost by the time the number reaches a slide.
- ROC-AUC has a direct reading as ranking quality, with no reference to a cutoff.
- ROC-AUC high, PR-AUC low vs prevalence: the model ranks well and imbalance makes it unusable, so fix the operating point or candidate pool.
- ROC-AUC low, PR-AUC low: the model does not rank well, so fix the model.
- ROC-AUC unchanged, PR-AUC dropped: prevalence moved and nothing is wrong.
- PR-AUC wins at low prevalence, because the useful part of the ROC curve is compressed near FPR = 0, so ROC-AUC barely moves while that region changes a lot.
- Use ROC-AUC to track over time, compare across datasets and separate model change from prevalence change; use PR-AUC to decide usability at production prevalence; report both, with prevalence.

### 7.4.5 PR-AUC vs nDCG@K
> Both read the order, so what separates them is how much of the list each looks at.
- PR-AUC (average precision) reads the whole ranked list with binary labels; nDCG@K reads only the top K, accepts graded labels and is user-facing.
- Reordering does not separate them, because AP is rank-based and moves too.
- Truncation separates them: identical top 10 with a third positive at rank 11 vs rank 50 gives identical nDCG@10 and different AP.
- AP is precision sampled at each positive, averaged over the positives, not over all ranks.
- "PR-AUC" and "average precision" are two estimators of one area: a trapezoid interpolates and runs optimistic on a sparse curve, so use sklearn.metrics.average_precision_score.
- Both up: genuine improvement that reaches the user.
- AP up, nDCG@K flat: improvement below rank K, real and invisible to users, usually a retrieval or deep-ranking win.
- AP flat, nDCG@K up: the top K improved while something deeper degraded.
- AP down, nDCG@K up: overfitting the visible window, so check for position-bias exploitation.
- Do not say "PR-AUC measures the scores, nDCG measures the ordering", because both measure ordering.

## 7.5 Calibration and log loss [core 6.1]
> Every metric so far ignores score values, but the serving blend uses them as numbers, so how do we measure and fix the values?

### 7.5.1 Why rank metrics cannot see calibration
> A score used as a number needs a metric that reads the number.
- Recall@K, Precision@K, nDCG@K, ROC-AUC, PR-AUC and AP are all rank-based, so multiplying every score by 3 and adding 0.2 moves none of them.
- Serving-time blending uses scores as numbers: final = 0.5*p_ctr + 0.3*p_watch + 0.2*p_engagement (blend weights: see 5, core 4.3).
- If p_ctr is systematically 3x too high, CTR dominates whatever weight is set, while every ranking metric says the model is fine.
- Example: with click inflated 3x, video X (0.20 click) overtakes video Y (0.17 click, 0.16 watch), 0.332 vs 0.313, although nothing about the videos changed.
- A threshold rule ("suppress if P(report) > 0.05") on an uncalibrated score is a threshold on nothing in particular.
- Training with pos_weight breaks calibration deliberately by inflating positive-class probabilities, so a head trained that way and used in a blend must be recalibrated (pos_weight: see 5, core 4.7).
- Negative downsampling does the same: training data about 50% clicks vs real 8.5%, so the CTR head says 0.50 where the truth is 0.085.
- No rank-based metric warns you that recalibration was skipped.

### 7.5.2 Log loss, RIG and the calibration diagnostics
> Log loss is the one number that reads the values, so how is it read and normalized?
- log loss = -(1/N) * sum[ y*log(p) + (1-y)*log(1-p) ].
- Log loss is a proper scoring rule, minimized only when p equals the true probability, so predicting 0.9 for a 60% event raises log loss while AUC does not move.
- A confident wrong prediction costs much more than an uncertain one, which is the mechanism.
- Read log loss with AUC beside it, because log loss mixes calibration error and refinement.
  - AUC flat, log loss improved: calibration fixed, ranking unchanged.
  - AUC improved, log loss flat: ranking improved and calibration degraded by about as much.
  - AUC flat, log loss worse: something rescaled the scores, so look for a missing recalibration step.
- Raw log loss is not comparable across datasets, because it decreases as prevalence decreases.
- WEAK Normalized entropy NE = model log loss / base-rate log loss, and RIG = 1 - NE; Facebook's 2014 ads paper calls it normalized entropy.
- WEAK Base-rate log loss -[p*log(p) + (1-p)*log(1-p)] is the entropy of the label: 0.0980 at p = 0.02 and 0.6931 (the maximum) at p = 0.50.
- WEAK RIG = 1 is perfect, 0 equals predicting the base rate, below 0 is worse; production CTR RIG values are often single-digit percent, which is normal.
- WEAK Brier score (mean squared error on probabilities) is the other proper scoring rule, easier to read and gentler on confident errors; log loss is more common for CTR.
- WEAK A reliability diagram buckets predictions into ten bins and compares mean prediction to observed rate, so a calibrated model tracks the diagonal; ECE is the bin-size-weighted average gap.
- Use the diagram to locate miscalibration and log loss to gate on it.

### 7.5.3 How to calibrate a head
> Calibration is a separate mapping between each head and the blend, so the model itself is unchanged.
- Calibration maps a head's raw output to the rate actually observed at that output; the model's weights are untouched.
- Fit on data held out from training, at the real positive rate, with one fit per head.
- One calibrator per head, because heads are distorted for different reasons (CTR by negative downsampling, and any head trained with pos_weight by that weight).
- Method A, known distortion: corrected = r x p / (r x p + 1 - p) with r = w / k, for negatives kept at fraction w and pos_weight k.
  - With w = 0.085 / 0.915 = 0.093 and k = 1: 0.20 -> 0.023, 0.50 -> 0.085, 0.80 -> 0.271.
- Method B, Platt scaling: corrected = sigmoid(a x z + b), with z the raw logit, fit as a one-input logistic regression on every held-out row by log loss.
  - b shifts everything and fixes the base rate; a stretches or squashes and fixes over- or under-confidence; downsampling is mostly a base-rate shift, so b does most of the work.
  - Two parameters, so a few thousand rows is plenty; it assumes an S-shaped error.
  - Feed it the raw logit, not the probability.
  - It folds into the head's final linear layer, so serving cost is effectively zero.
- Method C, isotonic regression: a non-decreasing step function fit to observed rates, which handles any error shape but wants tens of thousands of rows with thousands of positives.
- Temperature scaling, sigmoid(z/T), is Platt with b = 0, used for multiclass.
- Binned charts are for seeing the error; the fit itself uses every row, unbucketed.
- Check: reliability diagram on the diagonal, log loss decreases, AUC unchanged for A and B.
- Platt with a positive slope is strictly increasing, so it cannot change AUC; an AUC drop after Platt (0.78 -> 0.74) means a bug, such as the calibrator applied to the wrong head.
- Isotonic flat steps create ties, so it can move AUC slightly, never by much.
- Apply after each head and before the blend, and refit after every retrain, with the calibrator versioned alongside the model.
- Do not calibrate and re-tune blend weights in the same change, because the old weights were partly compensating for the inflation.
- Monitor per head, daily: mean predicted probability against the observed rate, because no rank metric shows a calibration regression.
- WEAK Calibration reporting (RIG, Brier, ECE) and correction were deferred by the user and remain untested.

## 7.6 Making offline numbers trustworthy [core 6.1]
> Metrics exist; now, what must surround them so an offline number means what it seems to?

### 7.6.1 Popularity baseline and catalog coverage
> A model must beat a non-personalized floor, and that floor exposes the missing-label bias.
- Before reporting any number, compute it for a popularity baseline: return the K most popular items, the same list for every user, with no training.
- It is not the popularity retrieval source at weight 0.15, which is a live production source.
- The baseline often comes close to a trained model and sometimes beats it.
- WEAK It scores well because popular items were shown most by the previous model, so they are the items with labels, so they are the items a log-based metric can reward.
- The baseline is not good at recommending; it is good at agreeing with the log.
- So the gap between a model and the baseline is contaminated by an unknown amount, and neither a small nor a large gap settles quality offline.
- A model that only beats "no model" is not validated; beat popularity, then the incumbent, then A/B test.
- Report catalog coverage, the fraction of the catalog in anyone's top K over the eval period.
- A model with nDCG 0.72 and coverage 0.3% serves the same few thousand items to everybody, and every rank metric calls that excellent.

### 7.6.2 Offline-online correlation
> Why a better offline number can be a worse model.
- A model ranking items in almost the same order as the incumbent scores high offline, because that is what the metric rewards.
- The A/B test does not compare against a log, so that similarity gives it no advantage online.
- State the bias with its direction: "offline metrics are biased toward the model that produced the log, because the labels come from what that model chose to show".
- "Offline metrics are noisy" points at the wrong fix, because it suggests more data.
- Gap example: offline test AUC 0.82 with online metrics flat or down, from distribution drift, feedback loops, effects offline metrics miss, and canaries that catch bugs but not effectiveness.

### 7.6.3 Temporal splits and feature leakage
> Production predicts the future, so the eval set must too, in its rows and in its features.
- Use a temporal split, not a random one, because a random split lets the model learn from events that had not happened at test time.
- Random split example: a test row is a user's Aug 2 click while training holds the same user's Aug 10-30 sessions (see 3, core 2.6, for split and leakage basics).
- Splitting the rows is not enough, because features can be computed across the boundary.
  - A video's total view count computed after the boundary contains test-period clicks (an Aug 3 row shows 5 million views instead of 2,000).
  - "Sports videos watched this week" counts test-week watches.
  - An item embedding retrained on the full range has seen the test interactions.
- Cut feature computation at the same timestamp as the rows: every feature must be answerable from data strictly before its row's event time.
- The standard term is point-in-time correctness, and feature stores exist to provide it.
- Computation time decides whether a feature leaks, not feature type: a nightly follower count joined by request date is safe, while the same job run once after the boundary and backfilled leaks.
- So the fix is never to drop the feature, only to recompute it as of the correct moment.
- Symptom of leakage: offline far better than online (AUC 0.92 vs 0.65, core 2.6).
- Leave a gap where labels are delayed, because a "watched to completion" label takes 24 hours to finalize, so a test period starting the instant training ends reads labels still settling.

### 7.6.4 Offline significance: small variance, large bias
> Is an offline difference real, and does "significant" mean "ship"?
- Every metric here is an average over users, so a number without a spread is not a result.
- Bootstrap over users: resample with replacement, recompute the mean 1000 times, take the 2.5th and 97.5th percentiles.
- A paired comparison is better: both models score the same users, so put the interval on the per-user difference and user-level variance cancels.
- At per-user nDCG@10 standard deviation 0.3 and 100,000 users, one mean has 95% half-width 0.0019 and an unpaired difference 0.0026.
- Unpaired, a 0.01 difference is about 3.8 half-widths and 0.002 is not significant; paired, 0.002 becomes significant once the per-user correlation rho exceeds about 0.42.
- Use the half-width for a difference, not for one mean, when comparing models.
- WEAK So essentially any real offline difference is significant at 100,000 users, and a p-value only rules out random noise, which was never the offline risk.
- WEAK The offline risk is the missing-label bias, which makes both models wrong in the same direction by an unknown amount, and no confidence interval measures bias.
- An interval around a biased estimate is a precise measurement of the wrong quantity, so a significant offline difference is not an argument for shipping.
- Compute the interval anyway, but do not mistake computing it for validating the model; online the situation reverses (7.7.1).

### 7.6.5 Debugging a metric that moved with no model change
> When the number moves and nobody touched the model, which single measurement separates the causes?
- For each cause, find the one measurement that separates it from the others.
- Eval window moved (weekend, holiday, season): score the old model on the new eval set; if true, the old model moves too.
- Label join changed (delayed labels now caught): compare positives per user, old set vs new; if true, the ratio is not 1.0.
- Candidate set shrank (index rebuild, filter): count candidates per request; fewer items means fewer ways to be wrong.
- Low-activity users filtered out: check user count and the positives-per-user distribution, because a mean over users rises when low-ceiling users leave.
- A feature started leaking: ablate it and rescore; one feature causing a large drop is the sign.
- Run the old-model-on-new-set check first, because one command splits the whole cause space: if the old model also moves, the data moved.
- Measure the inputs, not the output, because the metric is the symptom.
- "Nobody changed anything" points at the pipeline: data, labels or population moving upstream is the more common cause (drift kinds: see 9, core 7.2).

## 7.7 Why online testing is required [core 6.2, 4.8]
> Offline evaluation cannot remove its bias, so the model must be shown to real users; what does that change?

### 7.7.1 Offline bias vs online variance
> The two kinds of evaluation fail in opposite directions, which is why both exist.
- Bias is an error in the same direction on every rerun, and more data does not reduce it.
- Variance is random wobble from a limited sample, and more data reduces it.
- Offline: bias is large because the labels came from a different model, and variance is negligible because the log has millions of rows and reruns are free.
- Offline example: reruns on fresh 100,000-user samples give 0.712, 0.713, 0.711, all too low by a similar amount for a model that picks differently.
- Online: bias is gone because your model chose what to show and the user reacted to it.
- Online variance is the limit, because you cannot add users beyond the DAU and every user exposed to a possibly worse model costs real engagement.
- Online example: lift estimates of +2.6% on day 1, +1.8% on day 3, +2.1% with a narrow range by week 2.
- Offline you have unlimited sample and contaminated labels; online you have clean labels and a sample you must pay for.
- So section 7.2-7.6 is mostly about bias, and online work is mostly about variance and validity.
- Offline a p-value rules out wobble and wobble was never the problem; online wobble is the problem, so power, sample size, CUPED and SRM checks all live online.
- At 10M daily users online wobble shrinks within a day; at 80k it can take months.

### 7.7.2 What offline metrics cannot capture
> The effects that only appear when real users see the new model.
- Position bias: top items get clicks regardless of relevance.
- Novelty effects: users try the new behaviour, then revert.
- Feedback loops: recommendations change user behaviour, which changes future data.
- User selection: who actually uses the feature.
- The answer is an A/B test with real users over 1-2 weeks.

## 7.8 A/B experiment design [core 6.2, 4.8]
> Online testing is required, so how is one experiment specified before it starts?

### 7.8.1 Hypothesis and variants
> State a specific, testable claim and what each arm serves.
- Hypothesis: the new ranking model will improve watch time by 3-5% over the current production model, without harming DAU or retention.
- 4.8's version: adding explicit feature interactions via the cross network will improve watch time by 3-5% over the deep network alone, with guardrails CTR drop < 3% and DAU stable.
- Two arms: control is the current production model, treatment is the new model (DCNv2 with cross network), at 50/50 for 2 weeks.
- Multiple arms: control plus 6-layer, 8-layer and 10-layer cross-network treatments at 25% each.
- More arms means less traffic per arm, so a larger MDE (7.8.3).

### 7.8.2 Metric tiers: primary, guardrail, business
> Which metrics decide the test, which only block it, and why DAU is a guardrail.
- Primary metrics are what the change targets and can move within the test: watch time (scale 195s), CTR (scale 8.5%), engagement (scale 3.2%, high variance).
- Guardrail metrics are what the change does not target but must not damage, so they are checked for harm, not searched for wins.
  - DAU: alert if drop > 0.5%.
  - Retention D7: alert if drop > 1%.
  - Session length: alert if drop > 5%.
  - Churn rate: alert if rise > 0.5pp.
- Business metrics (revenue from ads and subscriptions, creator revenue and satisfaction) are reported so the decision accounts for money and the creator side.
- DAU is a guardrail because it catches damage the primary misses: watch time per user +4% with DAU -0.5% means remaining users watch more while fewer come back.
- DAU is a poor primary for a ranking change, because most users return out of habit, so one ranking change rarely moves DAU measurably in two weeks and almost every test would read "no effect".
- DAU also moves slowly, over days and weeks like D7 retention, so it works as an alarm beside fast metrics and not as a way to pick a winner.
- The tier belongs to the experiment, not the metric: for a push-notification change DAU or retention is primary and watch time per session is a guardrail.
- Defining 1-2 primary metrics up front is also the main defence against multiple comparisons (7.10.2).

### 7.8.3 Sample size, power and MDE
> How many users are needed, and why at 10M DAU the answer does not set the duration.
- Watch time has mean 195s and sigma 500s, and every sample-size number depends on that sigma.
- n per arm = 2 * (1.96 + 0.84)^2 * sigma^2 / effect^2, so detecting 3% (5.85s) at 80% power and alpha 0.05 needs 114,500 per arm.
- At 10M DAU and 50/50, each arm gets 5,000,000 users a day, so 114,500 arrives in about 33 minutes and one full day is about 44x over-powered.
- A 2.5% MDE needs about 165k per arm, which arrives in about 48 minutes with 2 arms at 50/50 (95 minutes with 4 arms at 25%), so one day is about 30x over-powered (15x at 25% per arm).
- MDE at 80% power after one day: 2 arms at 50/50 (5,000,000 per arm) 0.45%; 4 arms at 25% (2,500,000) 0.64%; 10% of traffic (1,000,000) 1.02%.
- MDE depends on the sample per arm, not on how long the test runs, and scales as 1/sqrt(n), so 4x the sample halves it.
- From 2.5% to 1% MDE costs 6.25x the sample; to 0.5% costs 25x, which is ~4.1M per arm, still under one day at this scale.
- Power = 1 - beta, the probability of detecting a real effect: 80% power means a real 3% gain is detected 80% of the time and missed 20% by chance.
- Power is bought with sample size non-linearly, because n scales as (z_alpha/2 + z_beta)^2: at a 2.5% MDE, 70% power needs ~130k, 80% ~165k, 90% ~221k, 95% ~273k per arm.
- Type I error (alpha = 0.05) is shipping a change that does not work; Type II error (beta = 0.20) is missing one that does.
- 80% power treats shipping a bad change as ~4x worse than missing a good one, which can be retried next quarter.
- At 10M DAU sample size never binds and 80% is a convention, so the power table is the cost curve a smaller product faces.
- At 80k DAU a detectable effect may need months, so change the experiment rather than extend it: a bigger change, a more sensitive metric, or a decision made another way.
- CTR and engagement MDEs depend on their per-user variance, which this project has not stated, so no number is given for them.

### 7.8.4 Why the test still runs two weeks
> If power arrives within the hour, three other constraints set the duration.
- Novelty and primacy: users react to the change itself, and the reaction decays over roughly 5 days, so days 1-4 measure the change being new rather than good.
- Day-of-week seasonality: weekday and weekend behaviour differ, so a partial week is a biased sample; run whole weeks.
- Delayed metrics: D7 retention needs 7 days to exist, and no amount of traffic produces it faster.
- If you treat power as the constraint, you reach 114,500 before lunch, ship on day one and measure the novelty response instead of the effect.
- WEAK One week fails all three together: novelty fades by about day 5, leaving 2 clean days.
- WEAK Those 2 clean days are a weekend, so one week stops being a whole week once the novelty days are cut.
- WEAK D7 exists only for the day-0 cohort in a one-week test, so a retention guardrail is gone.
- The same formula gives opposite conclusions at 80k and at 10M DAU, depending only on whether the sample needed exceeds the sample available.

### 7.8.5 Experiment phases
> How traffic ramps over the two weeks, and what each phase watches.
- Phase 1, canary (hours 0-1): 1% to treatment, watching crashes, errors and latency.
- WEAK An hour of data measures the novelty response, so a canary is a safety check (crashes, latency, malformed output), not a quality check, although core also lists CTR and watch time here (canary and rollout: see 8, core 6.6).
- Phase 2, ramp (hours 1-24): 10% to treatment, watching stability over 24 hours and early novelty.
- Phase 3, novelty decay (days 1-7): 50% to treatment; novelty peaks on days 2-3 and decays by day 5, and true behaviour emerges from day 5.
- Statistical power was already sufficient within the hour, so the wait is for novelty to decay, not for the sample to accumulate.
- Phase 4, second full week (days 7-14): hold 50%; metrics are stable after day 7, the weekday mix is unbiased and D7 exists for week-1 entrants.
- Core 4.8 now uses the same experiment schedule; its 1% -> 10% -> 50% -> 100% sequence is the launch rollout after a ship decision, a separate thing (see 7.10.4).

## 7.9 Validity and variance reduction [core 6.2]
> A significant result from an invalid experiment measures nothing, so which checks must pass before any metric is read?

### 7.9.1 Four validity checks, and which ones stay silent
> Only one check runs during the test, so the others must be settled before it.
- The four checks are randomization unit, sample ratio mismatch (SRM), interference and the A/A test.
- SRM is an automated monitor during the run, and it alerts loudly when wrong.
- Randomization unit is a design decision made before the test, and if it is wrong you do not find out.
- Interference is a design decision made before the test, and if it is wrong you do not find out.
- The A/A test is platform validation run on a schedule, and it fails visibly.
- A wrong randomization unit makes p-values too small by a constant factor, so every experiment looks fine individually.
- Interference makes the measured effect smaller than the truth, so it reads as an idea that did not work rather than a defect.
- A defect that makes results look wrong gets found; one that makes them look weak gets attributed to the idea; one that makes them look fine never gets found.
- So SRM is worth automating, and the other two must be settled before the experiment starts.

### 7.9.2 Randomization unit and analysis unit
> Randomize by user, and analyze at the unit you randomized.
- User-level randomization is the standard: one user always sees one variant.
- Session-level randomization is valid only when the treatment cannot carry over between sessions, which for a recommender is almost never, because the model learns from behaviour it caused.
- Randomizing by user and analyzing by session treats correlated sessions as independent, so the standard error is understated.
- The variance inflation is the design effect 1 + (k-1) x rho for k sessions per user with intra-user correlation rho.
  - 5 sessions, rho 0.3: design effect 2.2, true SE 1.48x the naive one.
  - 5 sessions, rho 0.5: design effect 3.0, true SE 1.73x.
  - 10 sessions, rho 0.3: design effect 3.7, true SE 1.92x.
- So false positives arrive at several times the stated rate; analyze at the randomized unit or use a clustered standard error.

### 7.9.3 Sample ratio mismatch and the A/A test
> Check that the arms got the traffic they were assigned, and that the platform itself is sound.
- At 10M users and 50/50, the expected count per arm is 5M with a standard deviation of 1,581.
- Observed 50.05 / 49.95 is a 5,000 deviation (3.2 SD); 50.10 / 49.90 is 10,000 (6.3 SD); 50.40 / 49.60 is 40,000 (25.3 SD).
- A 3-SD band is +/-0.095%, so anything past about 0.1% is a defect, not noise.
- SRM causes: an assignment bug, a variant crashing and losing users, a redirect dropping traffic, bot filtering applied to one arm.
- An experiment with SRM is not readable at all, because the arms differ in who is in them, so check it first and stop if it fails.
- An A/A test runs control against control, and about 95% of A/A comparisons should be non-significant at alpha 0.05.
- If they are not, the assignment, logging or variance estimate is broken, and no A/B result from that system can be trusted.
- Run an A/A test before trusting a new platform and after any change to assignment or logging.

### 7.9.4 Interference between arms
> A recommender's arms share an item pool, so one arm can partly treat the other.
- The standard assumption is that one user's treatment does not affect another user's outcome.
- A recommender breaks it: treatment users watch more of creator X, X's popularity signals rise, and control users are then shown more X.
- So the control arm is partly treated and the measured difference is smaller than the true effect.
- The same applies to any shared, finite resource: ad inventory, promoted slots, a creator's attention.
- Fix 1: randomize by cluster (geography, language market, social-graph cluster) so most interactions stay inside one arm.
- Fix 2: switchback tests that alternate the whole system between variants over time.

### 7.9.5 Reducing variance with CUPED
> Duration is fixed by novelty and seasonality, but the detectable effect is set by variance, which pre-experiment data can cut.
- CUPED uses each user's pre-period value of the metric to predict their in-period value, then analyzes the residual.
- With pre/in-period correlation rho, variance is multiplied by 1 - rho^2.
  - rho 0.5: variance x 0.75, MDE 13% smaller, same power at 0.75x the sample.
  - rho 0.7: variance x 0.51, MDE 29% smaller, same power at 0.51x the sample.
  - rho 0.8: variance x 0.36, MDE 40% smaller, same power at 0.36x the sample.
- rho is typically high for engagement metrics, because last week's behaviour predicts this week's well.
- The estimate stays unbiased; only its variance falls.
- The prerequisite is a pre-experiment window of the same metric for the same users, so the decision to retain it comes before the experiment.
- CUPED addresses variance, so it belongs online, where variance binds, and not offline, where it is already negligible.

## 7.10 Analysis and decision [core 6.2, 4.8]
> The test is valid and has run its weeks, so how are the results read, what traps remain, and what ships?

### 7.10.1 p-values and confidence intervals
> What the two statistics say, and what they do not.
- p < 0.05 means: if there were truly no effect, a result at least this extreme would appear less than 5% of the time.
- A p-value is not the probability the result is due to chance and not the probability the null is true.
- Example confidence interval: treatment effect +3.2% watch time, 95% CI [1.8%, 4.6%].
- The interval excludes 0%, so the effect is statistically significant.

### 7.10.2 Pitfalls: peeking, multiple comparisons, confounding, segments, bad data
> The five ways a correctly run test still produces a wrong conclusion.
- Peeking: checking daily and shipping the first day p < 0.05 appears gives about fourteen chances to cross the threshold on a true null, so the false positive rate is far above 5%.
- At this scale peeking's risk is not small sample, and the novelty response makes early days really different, so an early positive can be real and temporary.
- Fix for peeking: pre-commit to the 2-week duration and analyze at day 14, or use group sequential designs or always-valid p-values, never a fixed-horizon p-value checked daily.
- Multiple comparisons: each metric has its own 5% false positive rate at alpha 0.05.
  - 5 metrics: expected 0.25 false positives, P(at least one) = 23%.
  - 10 metrics: expected 0.50, P(at least one) = 40%.
  - 20 metrics: expected 1.00, P(at least one) = 64%.
- The expected count understates the problem, because declaring a win needs only one metric, and at 10 metrics that chance is 40%.
- Slicing counts too: 10 metrics across 5 segments is 50 comparisons.
- Fix: 1-2 primary metrics chosen before the test, the rest as guardrails checked for harm; correct with Bonferroni (alpha = 0.05 / 10 = 0.005) or Benjamini-Hochberg if several are truly primary.
- FIXED(R02 #21) Confounding means something other than your change differs between the arms, so you cannot tell which caused the result.
- FIXED(R02 #21) A marketing campaign running during a user-randomized test does not confound it, because both arms experience the campaign and it cancels in the difference.
- FIXED(R02 #21) Confounding appears when you split by time (old model last week, new model this week, so a holiday in week 2 reads as a model win) or by geography (US new, Canada old, and the US has Thanksgiving).
- FIXED(R02 #21) The fix is to randomize by user ID and run both arms at the same time; what survives is two experiments on the same users whose effects interact, which needs coordination or a factorial design.
- Ignoring segments: overall +3% watch time can hide new users at -5% and returning users at +4%, so pre-specify segment analysis (new vs returning, geography, device).
- Bad training data: wrong click labels or watch time off 10% are learned by the model, and offline metrics look fine because they use the same broken labels, so validate data before training and spot-check labels by hand.

### 7.10.3 Reading a result and deciding
> A worked outcome, the ship rule, and what to investigate.
- Example outcome, control vs DCNv2: watch time 195.2s -> 200.1s (+2.5%, p < 0.01); CTR 8.51% -> 8.31% (-2.4%, p < 0.05, within the 3% guardrail).
- Same example: engagement -0.9%, DAU +0.1% and retention D7 +0.1% (all not significant); revenue $2.1M -> $2.15M (+2.4%, p < 0.05); new users -1.5% watch time (slight harm, small population).
- Ship if the primary metric improves (p < 0.05), no guardrail degrades significantly, no critical segment is harmed and the business case is positive.
- Do not ship if the primary improves while a guardrail (DAU, retention) degrades, or if a critical segment is harmed by more than 2%.
- Example: watch time +3% and revenue +2% with DAU -0.4% (significant) is not a ship yet, because a guardrail is breached; break DAU down by segment and run longer, since revenue does not override a guardrail by default.
- Investigate mixed results, where some metrics rise and some fall.
- Investigate an effect present in week 1 that shrinks or disappears in week 2, because that is a novelty response, not a power problem: at 10M DAU a 1-2% watch-time effect is detectable within the first day.
- After every experiment: segment analysis (new users, geography, devices), cohort analysis (day 1, day 5, day 14 separately), a sensitivity check (still significant with 20% less sample?), and a written record of why it shipped or not.

### 7.10.4 Rollout and post-launch monitoring
> After a ship decision, how the change reaches everyone and how it is watched.
- Gradual rollout: day 0 1% canary (1 hour monitoring), day 1 10% (24h), day 2 50% (24h), day 3+ 100% if healthy.
- Gradual rollout catches bugs early with a limited blast radius, at the cost of 3-4 days to full launch.
- Week 1 after launch: verify metrics match the experiment results.
- Month 1: check long-term metrics are stable and churn is not rising.
- Ongoing: weekly ranking retraining, quarterly blend tuning and data-drift monitoring (see 8, core 6.6; 5, core 4.3; 9, core 7.2).
