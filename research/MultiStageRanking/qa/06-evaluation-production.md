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

*Last updated: 2026-09-02*
