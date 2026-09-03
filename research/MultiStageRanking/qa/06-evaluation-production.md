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

*Last updated: 2026-09-02*
