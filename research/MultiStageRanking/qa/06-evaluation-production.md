# Q&A: Part 06 - evaluation-production

**Purpose:** Append-only record of questions from this part's modules.

---

## Q&A Entries (Chronological)

### 101. What "hits inside a fixed list of 10" means

> **Q:** I don't understand what do you mean by "hits inside a fixed list of 10." please explain using example

A **hit** is an item the user engaged with. "Fixed list" refers to how the metric uses the
model's scores. There are two ways.

Way 1 fills a fixed number of slots. The product shows K items, so sort by score and take the
top K. K comes from the product, not the model. The denominator is always K, and everything
below rank K is invisible to the metric. Recall@K, Precision@K and nDCG@K work this way.

Way 2 picks a score cutoff and acts on everything above it. The number of items acted on moves
with the cutoff, so precision changes at every cutoff. No single cutoff is correct, so you sweep
all of them and take the area under the curve. That is ROC-AUC and PR-AUC.

The two connect at one point: Precision@K is precision at the cutoff where exactly K items are
flagged. PR-AUC is the area under the whole curve.

The imbalance problem only exists in Way 2. In Way 1 the denominator is pinned at K.

*Source: core 6.1, Two Ways to Use a Model's Scores*

---

### 102. How the show probability is calculated and recorded for IPW

> **Q:** 6.1.1 how to calculate and record the show-probabiliy; "Weight the rare shows more heavily... Formally: weight each row by 1 / P(it was shown), called inverse propensity weighting." How to conduct this, show me a minimal example to explain

Two videos. The policy shows A with probability 0.9 and B with 0.1. True click rates, never
directly observed: A 10%, B 50%. Over 1,000 requests, A is shown 900 times for 90 clicks and B
100 times for 50 clicks.

The naive estimate is 140/1000 = 14%. The truth under equal exposure is (10% + 50%)/2 = 30%.
Weighting each row by 1/P gives weights 1.111 and 10. Weighted shows become 1,000 and 1,000, and
weighted clicks 100 and 500, so the estimate is 600/2000 = 30%.

The weighted show counts coming out equal is the mechanism. Dividing by the show probability
re-inflates each observed row back to the population it was drawn from.

P(shown) must be known to the system at decision time and is not recoverable afterwards, because
it depends on the live model version, the candidate pool at that second, and the randomization.
It is written into the impression row as a propensity column alongside timestamp, user, item,
slot and score.

A deterministic top-K policy cannot be corrected this way, because P(shown) is 1 or 0 and the
weights are 1/1 and 1/0. IPW needs randomness in serving: explicit exploration, or stochastic
ranking.

Two limits. Small propensities give very large weights, so at P = 0.01 the weight is 100 and two
extra clicks move the estimate 10 points. And IPW corrects items shown rarely, never items shown
never - at P(shown) = 0 there is nothing to reweight. IPW narrows the missing-label problem
rather than solving it.

*Source: core 6.1, IPW worked on two items*

---

### 103. Is offline data production data

> **Q:** is offline data production data or production data refers to online data?

Both are production data. Offline and online do not describe where the data came from. They
describe whether a real user is experiencing the new model while the rows are being written.

Offline evaluation replays rows already recorded, and no user is affected. Online evaluation
serves a slice of live traffic, and the rows are created by the new model. The same physical row
is online as it is written and offline once it lands in the warehouse.

This is also why each can answer a different question. Offline rows were written by the previous
model, which produces the missing-label problem. Online rows are written by the new model, so the
problem does not arise.

The same two words carry three unrelated distinctions: evaluation, training (2.4), and feature
computation. One rule covers all three - online means in the live request path with a user
waiting.

*Source: core 6.1, Terminology*

> **SUPERSEDED in part, 2026-09-16.** The one rule does not cover training. In core 2.4, "online
> training" means batch retraining every 6-12 hours on fresh, incomplete labels, and no request
> waits on it. The rule holds for evaluation and feature computation. Corrected in core 6.1;
> see review R01 entry 2.

---

### 104. New model scores lower offline than the model in production

> **Q:** (checkpoint 6.1.1) Your team tests a new retrieval model offline on last month's logs. It scores lower than the model currently running in production. Explain how that can happen even if the new model is genuinely better. In your answer, say what is in the log and what is not.

> **User's answer:** The new model recommend lots of new items that didn't exist in the historical log. Those items are potentially relevant items the users would actually engage with. However, since those data were not in the log, they were treated as negative by default, leading to a bad score.

Correct on the mechanism. Items the new model picks that the old model did not show have no row
in the log, are counted as negatives, and lower the score.

One correction to the wording. The items are not new to the catalog. What is missing is a row for
that user-item pair. An item can have been in the catalog for years and still have no row for
this user, because the old model never selected it for them. Reading it as "new items" suggests
the fix is waiting for items to accumulate history, and that is not the fix.

*Source: core 6.1, The Missing-Label Problem*

---

### 105. Spam filter, three years of logs

> **Q:** (checkpoint 6.1.1) A company has run a spam filter for three years. Messages scoring above a threshold are moved to a spam folder, which users almost never open. The team now wants to test a new filter offline, using those three years of data. What problem do you raise, and what would they need in order to get around it?

> **User's answer:** The log only knows whether a email was actually a spam after a user enagegd (report or not) with it. For anything that the old system marked as spam, they have no data. The new system make marks some emails as not spam which was makred as spam by the old system, but since there is no ground truth given by the user, they will be treated as spam automaticlly, making the offline perfomance look bad. But those may be good actually

Correct transfer of the structure. Labels come from user behaviour, blocked messages are not seen,
so blocked messages have no labels. A new filter that unblocks something has no evidence for it
and is scored as wrong.

The second half of the question was not answered. Three remedies, matching the three in 6.1.1:

1. Let a small random sample of would-be-blocked messages through to the inbox. Those messages
   get real user behaviour, unbiased by construction. This is exploration traffic, and the cost
   is real spam reaching real inboxes.
2. Log the filter's score and its block probability at decision time, then reweight by
   1 / P(delivered). This requires the filter to be stochastic near the threshold, and requires
   the column to have been logged three years ago.
3. Sample blocked messages and have humans label them. This has no recommender analogue and is
   available here because a message can be read and judged without the recipient. It is the same
   move as buying bureau data on rejected loan applicants.

*Source: core 6.1, The Missing-Label Problem; remedies list*

---

### 106. Averaging Precision@K when every user has a different cap

> **Q:** Each user should have different precision@k cap and measured precision@k, for all of users, do we just average the precision@k across all the users? Does this make sense? If so, how to interpret the average value?

Yes, the standard practice is per-user Precision@K then averaged. The objection is correct: the
average conflates model quality with how much users engage.

```
user   good available   hits in top 10   Precision@10   cap    fraction of cap
A            2                2             0.20        0.20        100%
B           10                2             0.20        1.00         20%
C            5                3             0.30        0.50         60%

average Precision@10   0.233        average fraction of cap   60%
```

Users A and B score the same. For A the model did everything possible; for B it captured a fifth.

The interpretation depends on the use. As a product number, "2.3 of 10 slots were good for an
average user" is correct and the cap is not a defence - a narrow user really does get a worse
feed. As a model number it is confounded, because it rises when users engage more with no model
change.

This is the concrete reason nDCG divides by Ideal DCG. nDCG normalizes each user against their
own ceiling before averaging. Use nDCG to compare models, Precision@K to describe the product.

R-precision self-normalizes by computing precision at K = R, so the cap is 100% for everyone.

Macro averaging weights each user equally; micro pools the counts so each relevant item counts
equally and heavy users dominate. For recall with 2/10/5 relevant items and 2/4/3 found, macro is
0.667 and micro is 0.529. Macro is the usual choice.

*Source: core 6.1, Precision@K*

---

### 107. Is MRR used in recommendation systems

> **Q:** Because MMR is only used when there is only one correct answer, so usually it is usally not used in RecSys right?

Mostly correct. MRR uses only the first hit, and a feed shows ten items where a user may engage
with four, so it is the wrong tool for feed ranking.

Two places it does appear. Recommendation research commonly evaluates by holding out each user's
single most recent interaction and ranking it against sampled negatives, which creates exactly
one correct answer by construction - this is why MRR and Hit Rate fill the sequential-
recommendation literature and almost no production dashboards. And search-like surfaces inside a
recommendation product (in-app search, autocomplete, known-item lookup) genuinely have one right
answer.

*Source: core 6.1, Core Metrics*

---

### 108. Why a recall number needs a segment attached

> **Q:** "Step 4: A recall number needs a user segment attached" --> I don't understand why we need to discuss this?

Two reasons.

An overall number can hide a broken segment. At roughly 20% warm, 70% regular, 10% new traffic,
75/65/45 and 90/66/10 both report about 65% overall. In the second, new users get 10% recall and
the cold-start path is broken. The overall number cannot show it, because new users are a tenth
of traffic.

An improvement in a small segment looks like noise. Lifting new-user recall from 45% to 65% is a
20-point segment gain and moves the overall number by 0.10 x 20 = 2 points, which is inside
week-to-week variation. Reporting only the overall number makes a real win indistinguishable from
nothing.

A third, smaller reason: numbers get quoted out of context. "Our recall is 75%" turning out to be
the warm-user figure is a defect that shipped in this knowledge base.

*Source: core 6.1, Recall@K*

---

### 109. Why it matters how you score three billion items

> **Q:** "3. How do you check 3 billion videos?" --> I don't even understand why we care about this question

Because exact and approximate search give different numbers, and production uses the approximate
one.

To compute Recall@100 you need the 100 candidates the model would return. Scoring all 3 billion
items exactly and sorting gives one answer. Running the FAISS index gives another, because the
index skips most of the catalog to stay inside the latency budget and misses some items exact
search would find.

```
exact search    Recall@100 = 65%
FAISS index     Recall@100 = 61%    <- what users actually get
```

Evaluating exactly overstates recall by a fixed amount in a fixed direction. The team ships, sees
61%, and looks for a bug that does not exist.

The rule is to evaluate the system you ship. Production is model plus index, so the index's
approximation error belongs in the measurement. Exact search is also usually infeasible: 3e9
items times a 100,000-user eval set is 3e14 score computations.

*Source: core 6.1, Building the Offline Eval Set*

---

### 110. A rise in average Precision@10 is not evidence on its own

> **Q:** (checkpoint 6.1.2) Your team reports that average Precision@10 rose from 0.22 to 0.25 after a model change. A colleague concludes the new model is better. What else would you check before agreeing, and why does nDCG not have this problem?

> **User's answer:** average Precision@10 is impacted by two factors: model and the data; The value can increase just because users have more enagegments during a period. nDCG fixes this by mainly considering the ordering --> giving more discount to to position near the bottom, and normalizing by divided by idel_DCG. Why enagements won't impact it is because not only how many of them in the displayed matter, the ordering is more important.

The confound is stated correctly. The mechanism is attributed to the wrong half of nDCG.

nDCG does two separate things. Discounting fixes the fact that Precision@K cannot tell an early
hit from a late one. Normalizing fixes the fact that Precision@K cannot be compared across users
with different numbers of relevant items. Only the second removes this confound.

```
          relevant items   model puts them at   Precision@10   DCG     nDCG
user X          2              pos 1, 2            0.20        1.631   1.00
user Y          5              pos 1-5             0.50        2.949   1.00
```

Both models are perfect. Precision reports 0.20 and 0.50. nDCG reports 1.00 and 1.00. The DCG
column is discounting without normalizing, and it still favours the user with more relevant items
at 1.631 against 2.949. Ordering is not what makes nDCG robust here.

What else to check for the 0.22 -> 0.25 rise: whether relevant items per user changed between the
eval windows, whether the user filter changed, whether the label definition changed, and above
all, re-run the OLD model on the NEW eval set. If it also rises, the data moved.

*Source: core 6.1, nDCG@K*

---

### 111. nDCG@10 computed for two hit positions

> **Q:** (checkpoint 6.1.2) Model A has hits at positions 1 and 5, model B at positions 2 and 3, same user with 2 relevant items. Both reported as nDCG@10 = 0.85. Compute each and say whether the report can be correct.

> **User's answer:** nDCG@10_A = (1 + 0.387)/(1+0.631); nDCG@10_B = (0.631 + 0.5)/(1+0.631). The report should be incorrect because with the same denominator, the numerator of A is slightly larger than B

Both setups correct, including Ideal DCG as the two largest discounts. Conclusion correct.

```
A:  1.387 / 1.631 = 0.850
B:  1.131 / 1.631 = 0.693
```

The gap is not slight. A's numerator is 22.6% larger and the nDCG gap is 0.157. This changes the
strength of the conclusion available: at a small gap, "both 0.85" could be a rounding artifact and
the report might stand. At 0.850 against 0.693 there is no rounding story, and one of the two
reported numbers is definitely wrong.

*Source: core 6.1, nDCG@K*

---

### 112. An improvement that does not appear in the overall recall number

> **Q:** (checkpoint 6.1.2) Retrieval recall has been flat at 65% for three months. The cold-start team says they shipped a change that should have helped a lot. Nobody can see it in the number. What do you tell them to do, and what do you expect to find?

> **User's answer:** should look into the recall across different segments and see in which user segment the value is abnormally low; What I expect is regular users' recall will be closest to the overall value becuase this segment is the marjority in the population. The new user segment would have a lower value and the warm user group would have the highest value.

The action is correct: break recall out by segment. The expectation describes the normal healthy
shape of the table rather than this situation.

The scenario is an improvement that is invisible, not a segment that is broken. Those are the two
separate reasons for segment reporting, and this one calls for the second.

```
new users are about 10% of traffic
their recall went 45% -> 65%, a 20-point gain

effect on the overall number:  0.10 x 20 = 2 points
overall recall:                65% -> 67%
```

Week-to-week variation in recall is often 1 to 2 points, so a genuine 20-point win in the target
segment is indistinguishable from noise in the overall figure. The expected breakdown is warm
unchanged, regular unchanged, new 45% -> 65%. The change worked and the reporting hid it.

*Source: core 6.1, Recall@K, segment reporting*

---

### 113. Is ROC-AUC affected by class imbalance

> **Q:** Will Roc-AUC score be impacted by imbalanced class. E.g. we know our model is just random prediction

No. A random model scores ROC-AUC 0.5 at every prevalence.

Its scores are random, so at any cutoff the fraction of hits above it equals the fraction of
non-hits above it. TPR = FPR at every cutoff, the ROC curve is the diagonal, and the area is 0.5.

```
RANDOM model, cutoff flags the top X% of all items

2% hits (20,000 / 980,000)          50% hits (500,000 / 500,000)
 top 10%  TPR .10  FPR .10  prec .02   top 10%  TPR .10  FPR .10  prec .50
 top 30%  TPR .30  FPR .30  prec .02   top 30%  TPR .30  FPR .30  prec .50
 top 60%  TPR .60  FPR .60  prec .02   top 60%  TPR .60  FPR .60  prec .50
```

TPR and FPR are identical at both prevalences. Precision equals the prevalence at every cutoff,
which is why PR-AUC's baseline moves and ROC-AUC's does not.

The reason, in one sentence: ROC-AUC is the probability that the model scores a randomly chosen
hit above a randomly chosen non-hit. For a random scorer that is 0.5 by symmetry.

This holds for real models too. TPR is computed inside the hits, FPR inside the non-hits, and
neither looks outside its own group, so the class ratio does not move either. Precision mixes both
groups in one denominator, so PR-AUC does move.

The practical trap: downsampling negatives inflates PR-AUC and leaves ROC-AUC alone. Same model
at recall 0.80 and FPR 0.15, precision is 9.8% against 980,000 negatives and 84.2% when they are
downsampled to 20,000. If negatives are downsampled, PR-AUC is meaningless unless the eval set
uses the true class ratio or the negatives are reweighted.

*Source: core 6.1, ROC-AUC Is Invariant to Class Balance*

---

### 114. Why a curve across thresholds rather than one threshold

> **Q:** We we need a curve at different threshold for precision/recall/FPR

Because the cutoff is not part of the model. The model produces scores; the cutoff is a separate
decision made later by whoever runs the product, and it differs per product.

Measuring at one cutoff can pick the wrong model. 1,000 items, 100 hits, 900 non-hits:

```
model P                                     model Q
flag  50: TP=40 FP= 10  rec .40  prec .800  flag  50: TP=20 FP= 30  rec .20  prec .400
flag 200: TP=55 FP=145  rec .55  prec .275  flag 200: TP=60 FP=140  rec .60  prec .300
flag 500: TP=70 FP=430  rec .70  prec .140  flag 500: TP=92 FP=408  rec .92  prec .184
```

At flag 50 P wins on precision, 0.800 to 0.400. At flag 200 they are roughly tied. At flag 500 Q
wins on recall, 0.92 to 0.70. The curves cross, so neither model is better in general.

Evaluating at 0.5 because it is the default returns "about the same". If the product operates at
flag 500, that choice costs 22 points of recall.

AUC collapses the curve to one number so dozens of candidate models can be ranked automatically.
The cost is that one number cannot show a crossing. Use AUC to rank candidates during
development, and the curve when the decision matters and the operating point is known. The curve
is for choosing; the single point is for operating.

*Source: core 6.1, Why Sweep the Threshold at All*

---

### 115. If PR-AUC is better, why keep ROC-AUC

> **Q:** Feels like PR-AUC curves is always better than ROC-AUC, we do we still need it

Six reasons. The first is the one that costs teams time.

**Prevalence drifts and PR-AUC moves with it.** Same model, unchanged, as the fraud rate falls
from 2% to 1%:

```
prevalence 2%                          prevalence 1%
TPR .20 FPR .005  prec 44.9%           TPR .20 FPR .005  prec 28.8%
TPR .50 FPR .030  prec 25.4%           TPR .50 FPR .030  prec 14.4%
TPR .80 FPR .150  prec  9.8%           TPR .80 FPR .150  prec  5.1%
TPR .95 FPR .400  prec  4.6%           TPR .95 FPR .400  prec  2.3%

PR-AUC  = 0.261                        PR-AUC  = 0.158    dropped 39%
ROC-AUC = 0.891                        ROC-AUC = 0.891    unchanged
```

PR-AUC cannot separate "the model got worse" from "positives got rarer".

The other five: the eval set may not carry production's class ratio (Q113); ROC-AUC is comparable
across datasets and PR-AUC is not; a fixed baseline is readable without context, and ROC-AUC below
0.5 is a visible bug signal; ROC-AUC has a direct reading as the probability that a random hit
scores above a random non-hit; and the pair localizes the problem where one number cannot.

Where PR-AUC genuinely wins: at low prevalence the useful part of the ROC curve is compressed near
FPR = 0, so ROC-AUC barely moves while that region changes a lot.

Report both, with the prevalence next to the PR-AUC.

*Source: core 6.1, Why ROC-AUC Is Still Needed*

---

### 116. Fraud model reported as ready at 8% FPR

> **Q:** (checkpoint 6.1.3) A fraud model scores 500,000 transactions a day. 1% are fraudulent. At the chosen cutoff it catches 70% of the fraud and its FPR is 0.08. The team writes "FPR is only 8%. This is ready to ship." What is your assessment?

> **User's answer:** The FPR is low and the recall is high but I feel there are two issues: (1) Only consider metrics at a threshold is not enough to evaluate a model, it woudl be better to see the trade-off across all threshold. So AUC score would be necesity (2) Only considering Recall and FPR overlooks imbalanced class issue, these metrics could look deceptively high but when looking at PR-AUC score, this value will be low

Point 2 is correct and is the relevant one. The number was not computed, and the number is what
settles it:

```
500,000 transactions, 1% fraud  ->  5,000 fraud, 495,000 legitimate
TP = 0.70 x 5,000   =  3,500
FP = 0.08 x 495,000 = 39,600
flagged per day     = 43,100
precision = 3,500 / 43,100 = 8.1%
```

The team blocks 43,100 transactions a day and 39,600 belong to legitimate customers, so 92% of
what they flag is wrong. "FPR is only 8%" and "we wrongly block 39,600 customers a day" are the
same fact stated two ways; only the second ends the discussion.

Correction to point 1: the team has already chosen a cutoff, so it is their operating point. AUC
is a fair general critique but not the immediate problem, which is precision at the point they
picked.

*Source: core 6.1, Metric Choice*

---

### 117. Two teams both report AUC 0.35

> **Q:** (checkpoint 6.1.3) Two teams, two problems, both report AUC 0.35. One reported ROC-AUC, the other PR-AUC. What can you say about each?

> **User's answer:** We can't make the judgement based on a single AUC value, we should compare the value against the baseline we we have a ramdom gussing model. For PR-AUC, the baseline can change based on data distribution... e.g. if 20% positive, the baseline would be 0.2, then the 0.35 can proves it's a good model but when 40% positive, the baseline would be 0.4, the model will be worse than random guess. For ROC-AUC, the baseline will always be 0.5 regardless of the data distribution. compared with the baseline, 0.35 is worse than random guess so the model is poor

Correct and complete, including the part usually missed: at 40% positives a PR-AUC of 0.35 is
worse than random.

One addition. ROC-AUC below 0.5 usually indicates a bug rather than a bad model. 0.35 means the
model ranks non-hits above hits more often than chance; flipping the sign of the scores gives
0.65. Check for inverted labels, a flipped sign, or swapped columns before concluding the model
is poor.

*Source: core 6.1, baselines*

---

### 118. Eval set built by downsampling negatives 1 in 50

> **Q:** (checkpoint 6.1.3) To save storage, the eval set keeps every positive and samples 1 in 50 of the negatives. They report ROC-AUC = 0.88 and PR-AUC = 0.79. Which can you trust? What happens after you ship?

> **User's answer:** I cannot judge if the data is balanced or not after adjusting the sampling. So in case unimbalance exists, I would say PR-AUC is more trustable since it handles imbalanced data better than PR-AUC. If positives are majority, PR-AUC would not be trustful because even if my model just guess all value as positives, both precision and recall are still high but it will have a very high FPR

Backwards. **ROC-AUC is the number to trust here and PR-AUC is the corrupted one.**

The sampling removed the imbalance. At a true rate of 2%:

```
before:  20,000 positives   980,000 negatives    prevalence  2.0%
after :  20,000 positives    19,600 negatives    prevalence 50.5%
```

"Use PR-AUC on imbalanced data" is a statement about production prevalence. Once the eval set is
resampled, PR-AUC measures a class ratio that does not exist in production. ROC-AUC is unaffected,
because TPR and FPR are each computed inside one class.

After shipping, live precision collapses: 84.2% on the downsampled eval set against 9.8% in
production, same model, same cutoff.

The final sentence of the answer is correct and argues for the opposite conclusion. PR metrics do
look good when positives are common, and this eval set was just made 50% positive. Both pieces
were present and were joined the wrong way round.

*Source: core 6.1, ROC-AUC Is Invariant to Class Balance*

---

### 119. Higher AUC but ship the other model

> **Q:** (checkpoint 6.1.3) Model P has a higher ROC-AUC than model Q. Under what circumstances would you ship Q anyway?

> **User's answer:** When the data is imbalanced e.g. only 5% positives in the data and model Q have higher PR-AUC than P. In this case, the ROC-AUC is misleading high, PR-AUC is more reliable. It's likely that the model with lower ROC-AUC have much higher PR-AUC compared with the baseline

Correct, and a different valid answer from the one being tested.

The second circumstance: **the curves cross and the operating point decides**, even comparing on
one metric.

```
             flag 50           flag 200          flag 500
model P    precision .800    precision .275    recall .70
model Q    precision .400    precision .300    recall .92
```

P is better at flag 50, Q at flag 500. If the product reviews 500 items a day, ship Q whatever
the area says. An area cannot show a crossing.

*Source: core 6.1, Why Sweep the Threshold at All*

---

### 120. Why class balance moves PR-AUC and not ROC-AUC

> **Q:** (checkpoint 6.1.3) Explain to a colleague why the class balance of an evaluation set changes PR-AUC but leaves ROC-AUC unchanged. Build your explanation from the denominators.

> **User's answer:** Because we need to consider the impact of imalanced data on the metrics, so we will set the model as random guess as the default condition. xxxx  (not attempted)

Everything follows from which class each denominator counts.

```
TPR       = TP / (TP + FN)     denominator = the positives only
FPR       = FP / (FP + TN)     denominator = the negatives only
Precision = TP / (TP + FP)     denominator = BOTH classes mixed
```

The ROC curve is built from TPR and FPR, and each looks at one class only. Adding negatives cannot
move TPR at all, and cannot move FPR either, because FP and TN grow by the same factor and the
ratio holds.

Precision divides by TP + FP, where TP comes from the positives and FP from the negatives. Add
negatives and FP grows while TP does not, so precision falls. Same model, same cutoff, doubling
the negatives:

```
              TPR     FPR     precision
before        0.80    0.15      0.098
after         0.80    0.15      0.052
```

In one sentence: ROC-AUC is built from two within-class rates, so the ratio between classes
cancels. Precision mixes both classes in one denominator, so it does not.

*Source: core 6.1, ROC-AUC Is Invariant to Class Balance*

---

### 121. Where log loss sits relative to the six ranking metrics

> **Q:** before 6.1.4, question regarding 6.1.3. You mention 6 metrics, how do you think log-loss? Is it another metrics we should consider other than the 6?

Log loss is not a seventh metric of the same kind. It is a different family.

The organizing question is what each metric reads. A model produces scores; the order derives from
the scores by sorting, and the set derives from the order by truncation. Each step discards
information, and none is reversible.

```
READS THE SET ONLY          entropy, coverage, intra-list similarity
                            blind to order and values (Part 5.1)
READS THE ORDER, TOP K      Recall@K, Precision@K, nDCG@K, MRR, Hit Rate@K
                            blind below rank K, and to values
READS THE ORDER, WHOLE LIST ROC-AUC, PR-AUC / AP
                            blind to values
READS THE VALUES            log loss, Brier, ECE; MAE/RMSE for continuous targets
                            sees ranking and calibration both
```

The six metrics of 6.1.3 occupy the middle two families. Log loss is the fourth, which is why it
appears only in 6.1.4.

Log loss catches what AUC cannot because it sits one level up: values determine order, so it sees
everything AUC sees plus the scale.

Reading more is not automatically better. AUC has one meaning and is easy to interpret; log loss
mixes calibration error with refinement, so a change is ambiguous until AUC is placed beside it.
This is why the pair is reported rather than either alone.

Yes, log loss should be considered, and it is not optional. For any head that outputs a
probability, AUC alone is half a report, and a launch gated on AUC will not see a calibration
regression.

*Source: core 6.1, What Each Metric Reads*

---

### 122. Computing RIG, and whether larger is better

> **Q:** how to calculate "RIG = 1 - (model log loss) / (log loss of predicting the base rate)" can I say the log loss of predicting the base rate: plog(1/p) where both p is the actual probability? Is the RIG larger better?

The proposed formula covers the positives only. The base-rate model predicts the constant p for
every item, including the negatives, and those contribute as well:

```
a fraction p    of items have y = 1, each contributing  -log(p)
a fraction 1-p  of items have y = 0, each contributing  -log(1-p)

base-rate log loss = -[ p*log(p) + (1-p)*log(1-p) ]
```

That expression is the Shannon entropy of the label distribution, the Part 5.3 formula with two
categories, which is where the name normalized entropy comes from.

```
p = 0.02 -> H = 0.0980       p = 0.10 -> H = 0.3251       p = 0.50 -> H = 0.6931
```

At p = 0.02, with a base-rate log loss of 0.0980:

```
model log loss 0.0980 -> NE 1.000  RIG  0.000   no better than the average
model log loss 0.0850 -> NE 0.867  RIG +0.133
model log loss 0.0500 -> NE 0.510  RIG +0.490
model log loss 0.0000 -> NE 0.000  RIG +1.000   perfect
model log loss 0.1200 -> NE 1.224  RIG -0.224   worse than the average
```

Larger is better. The range is (-inf, 1], and 0 is the meaningful zero: the model has learned
nothing beyond the average rate. Production CTR values are often single-digit percent, which is
normal. RIG is a ratio of two log losses, so the logarithm base cancels.

*Source: core 6.1, Calibration*

---

### 123. Why halving every score leaves ROC-AUC unchanged

> **Q:** in step1 why after shifting model2's scores halved and shifted against model1, why the ROC-AUC, PR-AUC can still be idemtical, I think the values will not be identical becasue at different threshold, the Recall/Precision/FPR will all be changed so the area under the curve should also be changed.

The threshold is swept over every value, so it is not a fixed list carried from one model to the
next. When the scores change, the thresholds change with them.

```
MODEL 1                        MODEL 2
t = 0.90  flags {A}            t = 0.50  flags {A}
t = 0.70  flags {A,B}          t = 0.40  flags {A,B}
t = 0.60  flags {A,B,C}        t = 0.35  flags {A,B,C}
t = 0.30  flags {A,B,C,D}      t = 0.20  flags {A,B,C,D}
t = 0.10  flags all            t = 0.10  flags all
```

The threshold values differ and the flagged sets are identical. Precision, recall and FPR are
computed from the flagged set, not from the threshold value, so both models produce the same
(FPR, TPR) points and the same curve.

The pairwise definition shows it more directly. ROC-AUC is the fraction of (positive, negative)
pairs where the positive scores higher. With positives A, C and negatives B, D, E, both models get
5 of 6 = 0.8333. Every line is a comparison `score_i > score_j`, and halving and shifting both
sides does not change which is larger.

**General rule: any strictly increasing transformation of the scores leaves every order-based
metric unchanged** - halving, adding a constant, taking a log, applying a sigmoid. A non-monotonic
transformation would change them.

This is also why Platt scaling and isotonic regression are safe recalibration methods. Both are
strictly increasing, so they change the values and cannot change AUC.

*Source: core 6.1, Calibration*

> **SUPERSEDED in part, 2026-09-16.** Platt scaling is strictly increasing and leaves AUC
> unchanged. Isotonic regression is only non-decreasing: its flat steps map different scores to the
> same value, and those ties can move AUC slightly. Both remain valid recalibration methods.
> Corrected in core 6.1; see review R01 entry 9.

---

### 124. A correct temporal split with a leaking feature

> **Q:** (checkpoint 6.1.5) Training through Aug 25, test Aug 28-31, every test row verified after Aug 27. nDCG@10 = 0.81 offline and 0.62 in the A/B test. Which of (a) video category, (b) creator follower count computed nightly on the day of the request, (c) video average watch-completion rate computed over its lifetime as of Sept 1 explains the gap?

> **User's answer:** c) leaks - recompute at request time. I would do the aggregation for events occuring before each row's timestamp to aovid future info leaking into the training data

Correct, with the right fix stated precisely.

Two additions. The standard term for the fix is **point-in-time correctness**: every feature value
must be reconstructible from data that existed at the row's event time. Feature stores exist to
provide it.

And (b) is safe because of **when it was computed**, not because follower count is a safe kind of
feature. Run the same nightly job once on Sept 1 and backfill it across all dates and (b) leaks
exactly as (c) does. Computation time decides whether a feature leaks; feature type does not. The
fix is therefore never to drop a feature, only to recompute it as of the correct moment.

*Source: core 6.1, Temporal Evaluation*

---

### 125. A significant offline difference is not an argument for shipping

> **Q:** (checkpoint 6.1.5) Two models on 100,000 users. Model B's mean nDCG@10 is 0.004 higher. The team reports p < 0.001 and recommends shipping B. What is your assessment?

> **User's answer:** not sure, what I guess is mean NDCG@k is not the only metrics we should look at. We also need to see per user

The significance claim is correct:

```
standard error = 0.3 / sqrt(100,000) = 0.00095
95% half-width = 1.96 x 0.00095      = 0.0019
observed 0.004 = 2.2x the half-width -> significant
```

That is not the problem. At this sample size almost any real difference clears the bar - 0.002 is
still 1.1x the half-width. So p < 0.001 only says the difference is not random noise, and **random
noise was never the offline risk**.

The offline risk is the missing-label bias, which makes both models wrong in the same direction by
an unknown amount. No confidence interval measures bias; an interval around a biased estimate is a
precise measurement of the wrong quantity.

Assessment: the statistics are correct and are not an argument for shipping, because they rule out
the one failure mode offline evaluation was never at risk of. 0.004 is a small effect, the
offline-online correlation is weak, and the A/B test is the only thing that answers whether B is
better.

Looking per user is a reasonable but different concern - segment analysis says where a change
happened, and does not address bias.

*Source: core 6.1, Is an Offline Difference Real?*

> **SUPERSEDED in part, 2026-09-16.** The half-width above (0.0019) is for one model's mean. A
> difference between two models needs the half-width of the difference: 1.96 x 0.3 x
> sqrt(2/100000) = 0.0026 unpaired. The 0.004 in the question is still significant (1.5x). The
> 0.002 example is not significant unpaired, and is significant paired once the two models'
> per-user scores correlate above about 0.42. The assessment - significance addresses variance,
> and the offline risk is bias - is unchanged. Corrected in core 6.1.

---

### 126. Why the popularity baseline scores well, and what to tell a colleague

> **Q:** (checkpoint 6.1.5) Your model scores nDCG@10 = 0.66 and the popularity-only baseline scores 0.64. A colleague wants to cancel the project. What do you tell them, and what would you measure?

> **User's answer:** Other than nDCG@10, I wil also look at catalog coverage, which also measure how personalized the recommended list is to each user. The baseline method is expected to have much lower catalog rate than that of the trained model

The measurement is right, and the expected direction is right. The first half of the question was
not answered.

The colleague's inference is that 0.66 against 0.64 means the model is barely better than doing
nothing. That inference is wrong, because **the popularity baseline is not good at recommending -
it is good at agreeing with the log.** The previous model showed popular items most often, so
popular items are the ones with labels, so they are the ones a log-based metric can reward.

The 0.02 gap is therefore a contaminated comparison by an unknown amount. It does not support "the
model is barely better", and a large gap would not support the reverse. Offline evaluation cannot
settle it.

What to say: the baseline is strong for a reason unrelated to quality; coverage will separate them,
around 0.2% for popularity against double digits for the model; and the offline gap does not
predict the online gap, so run the A/B test.

*Source: core 6.1, Compare Against a Popularity Baseline*

---

### 127. Does the two-week rule hold at 80k DAU and at 20M DAU

> **Q:** (checkpoint 6.2.1) A team at a startup with 80,000 daily users adopts the two-week rule. Two years later the same people work at a company with 20 million daily users and keep running two-week experiments. Is the rule correct in both places? Give the reason it holds in each case.

> **User's answer:** For the first case, 2 weeks might not be enough give the smaple size is not that large (<100k)... For the 2nd case when the company gained more users, the 2 week is probability enough; When making the desicion about the experiment duration, we need to consider, sample size in each arm, the minimal detetcion effect we want to observe, significant level and power. For the 2nd case, the 1st week is used let the novelty effect fade, the 2nd week is to collect a whole week cleanup data

Correct on both cases, with the reasons correctly separated. At 80k the constraint is sample size;
at 20M it is novelty decay plus one clean week.

Two refinements. At 80k, "might not be enough" is often an understatement - the effect is
frequently not detectable in any acceptable time, and the right response is to change the
experiment rather than extend it.

At 20M, "two weeks is probably enough" still frames duration as a sample-size question. The sharper
statement is that sample size never enters the decision. The four factors listed (sample size per
arm, MDE, alpha, power) are the case-1 list; in case 2 none of them decides anything.

*Source: core 6.2, sample size and duration*

---

### 128. Why 6.1 is about bias and 6.2 is about variance

> **Q:** (checkpoint 6.2.1) Section 6.1 concluded that offline evaluation has large bias and very small variance. Section 6.2 is mostly about variance and validity. Explain why the two sections have opposite emphasis.

> **User's answer:** Because offline eveluation cannot solved bias introduced by not having unserved data in the log which would be treated as negative automaticlly... Some common issues like position bias, selection bias essentially refer to the same thing caused by this bias. [Online] evaluation solves this bias since it evaluates based on the items itself serves and how the user reacts... For online evaluation, it cares whether the Online metrics is significantly improved rather than due to random noises

The offline half is complete and correct, including position and selection bias being instances of
one problem rather than three separate ones.

What was missing is the trade itself. Each method has exactly one of the two problems:

```
OFFLINE   bias large (labels from a different model)
          variance negligible (millions of rows, rerunning is free)
ONLINE    bias gone (your model chose what to show)
          variance the limit (DAU is fixed, and exposure costs engagement)
```

Offline gives unlimited sample and contaminated labels. Online gives clean labels and a sample you
must pay for. That asymmetry is the answer.

*Source: core 6.2, Why Online Testing is Required*

---

### 129. Shortening an experiment from two weeks to one

> **Q:** (checkpoint 6.2.1) Take each of the three reasons an experiment runs two weeks. For each, say whether a one-week experiment is acceptable and what you would lose.

> **User's answer:** not acceptable; The first week is to let the Novelty effect diminish, the 2nd week is to collect a whole week's clean data; with only 1 week, metric improvement might be just because of noverty effect not because the model really improves; Also since user's enagement pattern is different on weekdays and weekends So after the novelty effect is gone, collecting a whole week clean data is important

Two of the three reasons addressed correctly. The third, metrics that need time to exist, was not
addressed, and it is where one week fails hardest: D7 retention exists only for the day-0 cohort,
so everyone who joined on days 1-6 has no value. If retention is a guardrail, the guardrail is gone.

There is also an interaction between the first two reasons that the answer treats separately.
Novelty fades by about day 5, so the clean data in a one-week test is days 6 and 7, which is a
weekend. One week is a whole week in aggregate, but the usable part of it is not.

```
novelty          not acceptable. 2 clean days remain.
day of week      acceptable alone; not acceptable after the novelty cut.
delayed metrics  not acceptable. D7 exists for the day-0 cohort only.
```

*Source: core 6.2, sample size and duration*

---

### 130. Are the four validity checks production monitors

> **Q:** Those are some production checkers to make sure it is actually working right?

Only one of the four is a running check.

```
                     what it is             when            if wrong, how found?
SRM                  automated monitor      during the run  it alerts, loudly
Randomization unit   design decision        before          you do not
Interference         design decision        before          you do not
A/A test             platform validation    on a schedule   it fails visibly
```

SRM is a genuine monitor: continuous, cheap, and it fires an alert, so the experiment can be
stopped and the cause fixed. A/A is also visible but tests the platform rather than any particular
experiment.

The randomization unit is a decision, not a check. Splitting by user and analyzing by session turns
nothing red; the p-values are simply too small by a constant factor and every experiment looks fine
individually.

Interference is worse because it errs in the reassuring direction. Contamination between arms makes
the measured effect smaller than the truth, which reads as a change that did not work rather than
as a defect, so good changes get rejected and the idea takes the blame.

```
a defect that makes results look WRONG   gets found
a defect that makes results look WEAK    gets attributed to the idea
a defect that makes results look FINE    never gets found
```

That is why SRM is worth automating and the other two must be settled before the experiment starts.
No monitor added later will find them.

*Source: core 6.2, Validity*

> **SUPERSEDED in part, 2026-12-11.** Only contamination through shared signals errs in the
> reassuring direction. Competition for a shared, finite resource, such as an advertiser's daily
> budget, makes the measured effect larger than the truth, so the result looks FINE. Corrected in
> core A7.9 (old 6.2), Interference between arms.

---

### 131. Categorizing three latency fixes and their limits

> **Q:** (checkpoint 6.3) Ranking is 40ms over budget. For each proposal, say which of the four ways to go faster it is and what it costs: (a) quantize float32 to int8, (b) precompute user embeddings hourly, (c) split ranking across four machines.

> **User's answer:** a) Do less work -- quantizetion will improve the latency and easy to conduct but it may reduce the accuracy a bit. b) Do it Early -- The limit whether the embedding refresh is faster than the the speed the stored embeddings go stale. c) Do it in parallel -- ... the more machine we split the task into, the more likely one of them get slower and the final waiting time is determined by the slowest machine. So we trade latency for throughput

All three categorized correctly with the right limits. The phrasing on (b) applies the Section 3
test exactly.

Two refinements. On (b) there is a second limit besides refresh rate: an hour-old embedding does
not know what the user did in the last hour, which for someone mid-session is the most informative
hour there is. The question is both "can we refresh fast enough" and "is a stale view good enough
for this decision".

On (c) the trade is not latency for throughput. Splitting across four machines makes the median
faster, because each machine does a quarter of the work; what it costs is the tail. That is median
latency bought with tail latency. Latency-for-throughput is the batching trade, technique 2.

*Source: core 6.3, The Four Ways to Make Anything Faster*

---

### 132. Six faster services, slower product

> **Q:** (checkpoint 6.3) A team splits one large service into six smaller ones. Each new service is measurably faster than the part it replaced. User-visible latency is worse. How?

> **User's answer:** Split work across multiple machine; The main limit is the tail -- the more machine we split the task into, the more likely one of them get slower and the final waiting time is determined by the slowest machine. So we trade latency for throughput

The mechanism is right. Two things missing.

First, the compounding, which is what makes "each part faster" and "the total slower" compatible:

```
6 services, each fast 99% of the time -> the request is fast about 94% of the time
```

A request completes only when every service has completed, so request-level reliability is the
product of the components. Every component can improve its own p99 while the composition gets
worse.

Second, a median effect distinct from the tail effect. Six services connected by five network hops
pay serialization and a round trip at each boundary, on every request, fast or slow. Even with no
tail effect at all, six fast services with five hops can be slower than one slower service with
none.

```
tail effect     compounding p99s      makes slow requests more common
median effect   added network hops    makes every request slower by a fixed amount
```

*Source: core 6.3, Optimizing the Tail*

---

### 133. Which 20ms saving to take, and which is easier to approve

> **Q:** (checkpoint 6.3) Two proposals each saving 20ms: (a) reduce nprobe in the ANN search, (b) quantize the ranking model at a cost of 1% nDCG. Which do you pick and why? Which is easier to approve, and why is that a problem?

> **User's answer:** I would do b since since the the quantization the ranking model is at later stage, whcih will pose less impact on the downstrem pipleline compared with the retrieval stage. Since if the recall is lower, it means it miss lots of potentially good candidates which cannot be recovered by any of the downstream operations

The choice and its reasoning are correct. The second half was not answered.

Option (a) is far easier to approve, because of what each proposal costs on paper:

```
reduce nprobe    cost is a recall drop on an offline report nobody reads daily,
                 plus a slow CTR decline attributed to seasonality or content mix.
                 Benefit appears on the latency dashboard immediately.
quantize         cost is "1% of nDCG" - a specific number, in the proposal, that a
                 named person signs off on.
```

The proposal with the larger real cost carries the smaller visible cost. The problem is that any
review process weighing stated costs will systematically favour changes whose costs are unstated -
not through carelessness, but because one cost is measured and the other is not. This is why the
retrieval asymmetry has to be written into the proposal.

*Source: core 6.3, Latency Optimization*

---

### 134. Cold start restated: most sources return nothing

> **SUPERSEDED (2026-12-07):** content-based needs a query as well as item metadata: a seed item, or signup context for a zero-interaction user. So it is thin, not at full strength, in the new-user cells, see core 6.4, 3.6 and review R02 #13.

> **Q:** (6.4, taught) Why does a recommender keep unsophisticated retrieval sources like popularity?

Cold start is usually described as low recall for new users, which suggests a model performing
badly. The accurate version is that most sources return nothing at all - the model is not running.

Each source needs particular evidence before it can produce anything:

```
source        needs                          dead when
TTNN          user history AND item history  user is new, or item is new
item-CF       item co-watch history          item is new
content       item metadata only             never
popularity    nothing about the user         never
social        an explicit follow             user follows nobody
```

```
                   old item                 new item
old user     everything works         content, popularity, social
new user     content, popularity,     content, popularity
             item-CF (weakly)
```

A new user looking at new content has two live sources, neither of which knows anything about them.
Popularity is not in the mix because it is good. It is there because it always returns something.

*Source: core 6.4, Why Multiple Sources Matter*

> **SUPERSEDED in part, 2026-09-16.** TTNN is not dead for a new user or a new item. The
> production tower is a hybrid that also reads content and context features (core 3.4), so it is
> weak rather than dead: 15% recall on new users and 30-40% on new videos (core 3.5, 3.6). The
> tables above leave it out of every new-user and new-item cell. Core 6.4 now lists it as
> TTNN (weak) there. Item-CF and social remain dead in those cells, so the point about
> unsophisticated sources being kept still holds.

---

### 135. Score fusion versus quota merging, and why it matters

> **Q:** (6.4, taught) The blending formula multiplies each source's score by a weight and sums them. What does that assume?

It assumes the five scores are the same kind of number. A TTNN dot product, a normalized view count
and a binary follow flag are unrelated quantities. This is the calibration problem from Part 6.1 in
a new place: a source whose scores run systematically higher dominates the blend regardless of its
weight, and tuning the weight down to compensate leaves the weight meaning something other than
what it says.

It also assumes every source can score every candidate, which is false. Content-based retrieval
surfaces items TTNN would never reach, and popularity produces no per-user score at all.

Two designs exist, and "weight" means something different in each:

```
SCORE FUSION   weight = coefficient in a linear combination
               requires comparable scales and full coverage
QUOTA / MERGE  weight = how many slots each source gets
               requires nothing about scales
```

Quota is usually the right design for candidate generation, because the sources do not share a
candidate universe. Ranking then scores the merged pool with one model, which is where a single
comparable score is finally produced. The blend does not need to be accurate, it needs to be
inclusive - retrieval's job is coverage, ranking's job is precision.

Two further consequences. Deduplication silently changes the allocation, because sources overlap
and the shortfall concentrates in whichever overlap most, so effective weights are not configured
weights. And a source failing should reduce the candidate count rather than fail the request, or
the system has been made less reliable by being made more sophisticated.

*Source: core 6.4, Two Designs*

---

### 136. Which retrieval sources are alive for a new user and a new job

> **Q:** (checkpoint 6.4) A job board with five sources. A brand-new user uploads a resume; a startup posts its first-ever job. (1) Which sources can produce anything? (2) One of these is far more valuable on a job board than in video. Which, and why?

> **User's answer:** (1) job co-application CF, skills and title matching, most-applied-to jobs. (2) skills and title matching

(1) Two of three. Skills/title matching and most-applied-to are correct. Job co-application CF is
dead on both counts: it needs a seed the user already applied to, and the new job has no applicants
so it appears in nobody's co-application data.

The core table contributed to this error and has been corrected. It stated only the item half of
item-CF's requirement. **item-CF needs two things** - the item to have co-occurrence history, AND
the user to have at least one interaction to seed from. A user with zero interactions gives it
nothing to be similar to. It is the first source to come alive, since one click is enough, which
makes it the bridge out of cold start rather than a cold-start source.

(2) The source is correct; the reason was not given. A resume and a job posting are both rich text
describing the same thing - skills, titles, seniority, domain - so content matching compares two
dense descriptions in one concept space. Video metadata is thin (category, duration, hashtags) and
there is no user-side document to match against. Content-based retrieval is close to a primary
source on a job board and a cold-start backstop in video.

*Source: core 6.4, Why Multiple Sources Matter*

---

### 137. What a weighted-sum retrieval design assumes

> **Q:** (checkpoint 6.4) All five sources score every candidate, multiply by weights, sum, take top 100. (1) Name two assumptions. (2) For each, say what breaks if it is false.

> **User's answer:** (1) Assumption1: The socre scale is the same across the five sources. Assumption2: There is no overlap between the sources so the setup weight is equal configured weight. (2) Assumption1 breaks: Some sources with larger scale will dominal the blended the retrieval and some will be underepresented. Assumption2: even if thieor summed weight score = 1, there are not 100 item after deduplicate

Assumption 1 and its consequence are correct.

Assumption 2 belongs to the other design. Overlap and deduplication are quota-merge problems and do
not arise in score fusion, where every source scores every candidate and each candidate has one
final score.

The second assumption of score fusion is that **every source can score every candidate**, which is
usually false. Popularity has no per-user score, content-based reaches items TTNN's index never
surfaces, and social produces nothing outside followed creators. What goes in the blank? Zero
penalizes an item for a source's silence; the source mean is arbitrary. There is no correct answer,
which is the strongest argument for quota merging - it never asks the question.

The two designs fail differently and the failures do not transfer: dedup is a quota failure, the
coverage gap is a fusion failure.

*Source: core 6.4, Two Designs*

---

### 138. Aggregate recall, and 100 configured candidates arriving as 65

> **Q:** (checkpoint 6.4) Aggregate recall goes 50% to 65%. (1) Why might that understate the change? (2) Each source was configured for 20 candidates, 100 in total, but the merged pool has 65 unique items. What happened, and does it matter?

> **User's answer:** (1) It may have much larger impact for some segements of users e.g. cold start users. (2) Because there are overlaps between outputs from different sources. If the retrieved items are too few it can lower the recall@k, we can consider increasing the quota from different sources to reach a 100 retrieval. Also for users in different segment, it would be better to setup different quota...

(1) Correct. The gain concentrates in cold-start users, so the aggregate understates it.

(2) The cause is correct and the fixes are sensible. What is missing is that **the shortfall is not
spread evenly.** The 35 lost items come from wherever overlap is highest, which is between the
sources doing similar work - TTNN and item-CF surface many of the same items. The surviving pool is
therefore not the configured mix at a smaller size; it is shifted away from the overlapping sources
and toward the ones that stand alone.

Raising the quota to reach 100 treats it as a volume problem. It is also a composition problem, and
raising the quota buys more of whatever survived rather than restoring the intended balance.
Effective weights cannot be read off the config file.

*Source: core 6.4, Two Designs*

---

### 139. Staleness tolerance inside a single cached object

> **Q:** (checkpoint 6.5) Four items - restaurant menu, current wait time, list of restaurants serving a postcode, personalized ordering. (1) Rank by safe cache duration. (2) Which one bundles two very different staleness tolerances, and what would you do?

> **User's answer:** (1) menu > postcode list > wait time > personalized ordering; menu barely changes, personalized ordering cache will make the system stop responding to users. (2) d; it bundle user interactions which requires more frequent refresh and resturant which needs less

(1) Correct, with both extreme reasons right. Menu and postcode list are close enough that either
order is defensible.

(2) The reasoning is sound but applied to the wrong item. The personalized ordering does combine
slow and fast inputs, but it is the object you simply do not cache, so identifying it produces no
action.

The answer is the postcode list, and it is the interesting case because it looks safe - shared and
slow-moving:

```
WHICH restaurants serve this postcode   changes rarely
WHETHER each is open right now          changes constantly
```

Cache it for an hour and you show restaurants that closed twenty minutes ago.

**General form: a cached object is only as cacheable as its most volatile field.** When one field
forces a short TTL on a large object, split the object - cache the slow-moving set, check the
volatile field live. Same rule as "cache the inputs, compute the ordering", one level down.

*Source: core 6.5*

---

### 140. What a cold cache does to capacity

> **Q:** (checkpoint 6.5) A service at 95% hit rate on comfortable CPU deploys a new version, restarting every machine. (1) What happens and why? (2) Two things you could do, and their costs.

> **User's answer:** (1) There will be no cache to hit, because when it start, eveything need to be cached from the beginning and everthing requires the complete computation. (2) Not sure

(1) The cause is correct. The consequence is the part that matters:

```
normal        95% hit rate  ->   5% of requests take the slow path
after deploy   0% hit rate  ->  100% of requests take the slow path
```

That is 20x the load on the slow path, on hardware provisioned for the normal case. CPU saturates,
requests queue, latency goes non-linear, and retries can compound it. A cache does not only make
the system faster - it changes what the system is capable of and hides that. Capacity planning has
to assume the cache is empty.

(2) Options and costs:

```
roll out gradually                    a longer deploy window. Usually first choice.
warm the cache before serving         deploy time and complexity
shared cache surviving restarts       a network hop per read, plus a dependency
provision for the cold case           money, permanently, for a rare event
serve degraded results while warming  quality briefly, and deciding in advance
                                      what degraded means
```

*Source: core 6.5*

---

### 141. Why caching the final feed is invisible to monitoring

> **Q:** (checkpoint 6.5) A team caches each user's final ranked feed for 15 minutes. Latency and cost improve, no errors appear. (1) What breaks, and why does no monitor catch it? (2) What would you cache instead?

> **User's answer:** (1) Caching the outpuut for each user will stop the model serving the user. Because with the cache the list, the user will watch the same items within the period the cache works. (2) I would cache relatively static features like item embedding, item metadata

(1) The first half is correct - the feed stops responding within a session. The second half was not
answered.

```
latency      improves     dashboard looks better
cost         improves     dashboard looks better
error rate   unchanged    nothing is failing
```

Every signal being watched says the change worked. The damage appears as engagement declining over
weeks and is attributed to the model, the content mix, or seasonality. It is a correctness failure
presenting as a quality failure - the same shape as the retrieval-latency trade in Part 6.3, where
the benefit is measured and the cost is not.

(2) Correct. Add candidate lists, the popularity table and the ANN index. The rule: cache the
inputs, compute the ordering, because the ordering is what the user is judging.

*Source: core 6.5*

---

*Last updated: 2026-09-03*
