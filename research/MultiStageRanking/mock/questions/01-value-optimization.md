# Q01: Design an ads ranking model for value optimization

**Status.** Draft, written 2026-12-22 from the collaborator's notes. Updated on 2026-12-23, after C1 took in value optimization: the value multiplier, the two legs, the heads of the ranker with their loss masks, and the total value. Updated again the same day for C1's budget-only campaigns: the advertiser sets a daily budget and a bid strategy, and the platform sets the paced bid. Updated on 2026-12-24 for C1's eCVR: three kinds of heads on the conversion path (CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR), nine heads in all, conversions with no click, the blend into eCVR, and value calibration. The three names were aligned the same day: before that, this file called them pCTR, pCVR and pConv. The collaborator's own references are still to come (see "References" at the end).

**The prompt.** "Design an ads ranking model for value optimization."

**Context the interviewer gives.** Value optimization (VO) optimizes an advertiser's return on ad spend (ROAS). The system predicts how much a given user will spend after an ad impression. It then bids in proportion to that predicted spend.

**How this file is laid out.** Five areas, asked in order: problem navigation, training data, features, modeling, and evaluation. Each question has three parts:

- **Ask:** the question, as the interviewer asks it.
- **A strong answer:** the potential answer, point by point, with the repo topic that teaches each point.
- **Not in the repo yet:** points that the repo does not teach. They are general practice, still to be checked.

**The links.** A number such as C1.7.2 names a topic of the learning notes (open `learn/html/index.html`). C1 is the ads design page. The A and B pages teach the general material. "C1.4.1 1c" names group 1, part c of the feature table in C1.4.1. "Topics cited" at the end lists every topic with its title.

## The design a strong answer reaches

It is C1's ads design, read for a value campaign: its advertiser sets a daily budget and asks for the highest value, the most sales for that budget (C1.2.1, C1.7.2). With the budget fixed, the most sales is also the highest return on ad spend.

1. Retrieval returns about 100 candidates from the two-tower model and the other sources (C1.6.2).
2. One multi-task ranker scores each candidate: the DCNv2 ranker (C1.6.3) or the InterFormer ranker (C1.6.4). Its heads for this problem:
   - CTR, the predicted chance of a click, trained with BCE on every impression;
   - POST_CLICK_CVR, the predicted chance of a conversion after a click, trained with BCE on the clicked rows, with one head per leg: day 1, and days 2-7 (C1.5.1.2, C1.5.1.3);
   - POST_IMPRESSION_CVR, the predicted chance that the impression leads to a conversion, after a click or with no click (a view-through conversion), trained with BCE on every impression, also with one head per leg (C1.3.2, C1.6.3.3);
   - eCVR, the estimated conversion rate of one impression, which the model's last layer blends from the three for each leg: a click path, CTR x the mean of POST_CLICK_CVR and POST_IMPRESSION_CVR / CTR, and an impression path, POST_IMPRESSION_CVR, mixed half and half (C1.2.2);
   - the value multiplier given a conversion: the order value as a multiple of the advertiser's average order value. It is a regression head per leg, trained on converted rows with a reported order value (C1.6.3.2, C1.6.3.3).
3. Each loss is masked to the rows where its label exists and is final. The campaign's bid strategy is not part of the mask. So a volume campaign's rows train the value multiplier heads when its advertiser reports order values (C1.6.3.3).
4. Calibration is a chain. Each head gets a bucket layer for each model version, after a training correction that undoes the downsampling on the CTR head. The blend then gives eCVR, and serving learns a segment correction on eCVR from the live logs. The value multiplier head is corrected to the mean. Value calibration then matches the sum of eCVR x multiplier to the value that the advertisers report, per segment (C1.5.4.2, C1.6.3.4).
5. The value per impression is paced bid x eCVR x multiplier, summed over the two legs. The advertiser states no bid and no return, so the platform sets the paced bid: max bid x pacing multiplier. The max bid is the average order value / a tiny return R, such as 0.01. So the value is in proportion to eCVR x the predicted order value, and the pacer sets its level so that the budget is spent (C1.7.1, C1.7.2, C1.7.3).
6. That value enters the same auction as the ads of volume campaigns, which use the same formula without the multiplier. The auction adds a quality value for the user and a subsidy, and ranks by the total value (C1.7.1, C1.7.4).
7. Offline, the value head is judged on relative error, order and calibration. Online, an A/B test with a budget split compares each campaign's return on ad spend between the two arms (C1.8.1, C1.8.3, C1.7.2).

## 1. Problem navigation

### 1.1 Breaking the problem into sub-tasks

**Ask:** How would you decompose the problem into sub-tasks, such as conversion prediction, value prediction or direct value estimation? Discuss the trade-offs of modeling conversion and value separately against predicting the value directly: interpretability, data sparsity and complexity.

**A strong answer:**

- **Names the target first:** the user's expected spend per impression. The ad's value in the auction is that spend times one number per campaign, which the pacer sets so that the daily budget is spent (C1.7.2, C1.7.3, A1.3.6).
- **Gives the two formulations:**

| Formulation | What it predicts | What it trains on |
|---|---|---|
| Factorized | the chance of a conversion per impression x the order value given a conversion. C1 builds the first factor, eCVR, from CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR | the CTR and POST_IMPRESSION_CVR heads on every impression, and the POST_CLICK_CVR heads on clicked rows; the value head on converted rows only |
| Direct | the spend per impression, in one head | every impression; the label is 0 on almost every row |

- **Compares them:**

| | Factorized | Direct |
|---|---|---|
| Interpretability | each factor is checked and calibrated alone, so a lower return on ad spend traces to fewer conversions or to smaller orders | one number, so a miss cannot be traced to a factor |
| Data sparsity | the conversion part learns from every impression through the POST_IMPRESSION_CVR head, and from the clicked rows through the POST_CLICK_CVR head; the value part learns from the converted rows only | every row trains the head, but the label is 0 on almost every row, and a few large orders dominate the loss |
| Complexity | several heads, each calibrated on its own, and a blend; the errors of the factors multiply | one head and one calibration; one loss must handle the zeros and the heavy tail together |
| Reuse | eCVR already serves volume campaigns (C1.2.2) | a new head beside the others |

- **Says what form the value factor takes.** C1 predicts a multiplier of the advertiser's average order value, and not dollars, so every advertiser is on one scale (C1.2.2, C1.7.2).
- **Mentions the middle ground:** one head that outputs P(purchase) and the shape of the value distribution, such as a zero-inflated lognormal (see 4.2).
- **Recommends:** start factorized, because the probability heads exist and each factor can be debugged. Test the direct or the zero-inflated head as an ablation.

**Not in the repo yet:** the direct formulation, and this comparison.

### 1.2 What makes spend hard to model

**Ask:** What are the key challenges specific to modeling user spend in this setting? Think of data sparsity, skewed distributions, different scales across advertisers, and measurement uncertainty.

**A strong answer:**

- **Sparsity.** Purchases are rare. With C1's assumed rates, a CTR of 1% and a CVR of 5%, one impression in 2,000 converts after a click, and one in 10,000 converts with no click (C1.2.4). Only the converted rows carry a value, and only from advertisers who send a value with the event. Many advertisers send only a count (C1.7.2, C1.5.4.1).
- **Skew.** Order values span orders of magnitude, and a few large orders hold much of the total. A squared error on raw dollars is dominated by them (C1.6.3.3). Watch time has the same long tail (A5.5.5).
- **Scale across advertisers.** One model serves a $5 in-app purchase and a $2,000 flight (illustrative). An error of $10 is large for one and small for the other. C1 makes the same point with average orders of $8 and $800 (C1.2.2).
- **Measurement uncertainty.** The value comes from the advertiser's own report. It can carry the wrong currency, a placeholder, test events, duplicates or later refunds. C1 drops a row from the value label when its value is a placeholder, missing, zero or negative, or in an unknown currency (C1.3.2). Attribution decides which ad gets the credit, and in which window. C1 also counts a conversion with no click, within 1 day of the impression (C1.3.2). The value arrives up to 7 days after the click (C1.5.1.3).
- **The prediction sets the price.** A predicted value 20% too high makes the ad's value per impression 20% too high. The ad then wins impressions that it should lose, and its advertiser overpays for them: the same budget buys fewer sales (C1.5.4.2, C1.7.1).

**Not in the repo yet:** test events, duplicates and refunds in reported values, and attribution choices.

### 1.3 Value, volume and user experience

**Ask:** How would you prioritize the objectives, such as value against volume against user experience? Consider the advertisers' business goals, user engagement and revenue.

**A strong answer:**

- **The advertiser picks the bid strategy.** It sets a daily budget and asks for the highest volume, the most conversions, or for the highest value, the most sales. It states no bid. Each strategy becomes a value per impression, so the ads of both compete in one auction (C1.2.1, C1.7.1, C1.7.2).
- **Value moves impressions toward large orders.** Conversions can fall while sales rise. In C1.7.2, ad S gets 16 times the conversions of ad T, and T gets 2.5 times the sales.
- **User experience enters the score.** The score adds a quality value: 0 for most ads, and below 0 for the few that users often hide or report. So the ad with the highest value per impression sometimes loses. The ad load decides how many slots show ads (C1.7.1, C1.7.4).
- **One order of goals.** Platform revenue is primary. Advertiser value is secondary. No campaign states a goal, so it is read per campaign and compared between the two arms of an A/B test. User and system metrics are guardrails (C1.2.1, C1.7.2).
- **The long term.** A predicted value that is too high makes the same budget buy fewer sales. Revenue alone does not show it during the test, and the advertiser spends less later (C1.2.1, C1.8.1, A7.7.7).
- **The budget.** The predictions choose which impressions to buy. The pacer sets the level of the paced bid, and so how fast the budget is spent: paced bid = max bid x pacing multiplier (C1.7.3).

**Not in the repo yet:** nothing in this answer. C1 leaves out bid caps, cost goals per conversion and goals for the return on ad spend, and names them in C1.2.1.

## 2. Training data

### 2.1 Rare purchases

**Ask:** How would you handle data sparsity, given that purchases are rare? Discuss sampling strategies, semi-supervised learning and proxy signals.

**A strong answer:**

- **Keep every positive.** Downsample the negatives at a recorded rate. Then undo the downsampling with the formula, and calibrate with a bucket layer and a segment correction (C1.5.4.1, C1.5.4.2, A2.5.4).
- **Learn the rare task through the dense ones.** A POST_IMPRESSION_CVR head trains on every impression beside the POST_CLICK_CVR head on the clicked rows, and eCVR blends the two. ESMM, which trains POST_CLICK_CVR through CTR x POST_CLICK_CVR on every impression, is the alternative (C1.5.1.2). The shared body lets the click labels train the layers that the conversion and value heads read (C1.6.3.1, C1.6.3.2, A5.4.1).
- **Pool the advertisers.** One model with advertiser and category features lets a small advertiser borrow from similar ones. Smooth a sparse rate toward its group's rate (C1.4.2). An advertiser's average order value can be smoothed the same way.
- **Use more days for the value head.** Converted rows are few, so take a longer history and weight the rows by recency (A2.7.3).
- **Proxy signals.** Landing-page views, add-to-carts and started checkouts are more frequent than purchases and lead to them. Use them as auxiliary heads and as features. C3 builds the same kind of ladder from proxy labels to the goal (C3.4.2).
- **Semi-supervised learning, with care.** Pretrain user representations on organic activity, which is far more plentiful. Pseudo-labels on unconverted rows feed the model's own errors back into training.

**Not in the repo yet:** auxiliary heads on upper-funnel events, pretraining, pseudo-labels, and smoothing the order value.

### 2.2 Skewed values and different scales

**Ask:** How would you handle skewed spend values and the different scales across advertisers? Mention normalization, log transforms, custom losses, and per-advertiser label normalization against heteroskedasticity.

**A strong answer:**

- **Log transform of the label.** Train on the log of the value with MSE or Huber, which fits relative errors. C1 takes the log of the multiplier and uses Huber (C1.6.3.3, A5.5.5).
- **Correct the log's bias.** The log head predicts near the geometric mean, which is below the mean. With orders of $10 and $90 against an average of $50, the multipliers are 0.2 and 1.8. Their geometric mean is 0.6 against a mean of 1.0, so the value per impression comes out 40% low. Calibrate the head to the mean (C1.6.3.3, C1.6.3.4).
- **Huber.** Each row's gradient is capped at delta, so one huge order cannot dominate a batch (B1.2.3).
- **Per-advertiser label normalization.** Divide each value by the advertiser's average order value. C1 uses the average of the last 28 days, as it stood on the row's day (assumed). The head predicts this multiplier, which averages 1, and the max bid, which holds the average order value, multiplies it back (C1.3.2, C1.7.2). Labels from a cheap shop and from an airline then share one scale. The spread no longer grows with the advertiser's prices, which is the heteroskedasticity. In log space, the same step subtracts the advertiser's mean log value.
- **One currency.** Convert every value at the exchange rate of the event's day. C1 drops a row whose currency is unknown (C1.3.2).
- **Caps.** Cap values above a high percentile per advertiser, such as the 99.9th. C1 clips the multiplier to a range, 0.05 to 20 (C1.3.2). Capping lowers the mean, so calibrate afterwards.
- **Row weights.** Weight the rows so that the largest advertisers do not dominate the loss.
- **Losses built for this shape:** a zero-inflated lognormal or a Tweedie loss (see 4.2).

**Not in the repo yet:** converting between currencies, caps at a percentile, row weights by advertiser, and the zero-inflated and Tweedie losses.

### 2.3 One-off and recurring business models

**Ask:** How would you bring different advertiser business models, one-off against recurring purchases, into the training data? Cover the task formulation, the label generation, and features that capture the business type.

**A strong answer:**

- **The label differs by business model:**

| Business model | Example | What the value label holds |
|---|---|---|
| One-off | an online store | the order values in the attribution window, such as 7 days after the click |
| Recurring | a subscription, or a game with in-app purchases | the first payment is small and most value comes later, so the label is revenue over a longer horizon (day 7 or day 30), or a predicted lifetime value that the advertiser sends |

- **Recurring labels arrive later.** They make the delay problem worse (see 2.4). A short-horizon label plus a learned ratio to the long horizon keeps the training rows fresh.
- **Three formulations:**
  1. one value head, with business-type features;
  2. one head per business type, on a shared body;
  3. separate models for very different verticals.

  More heads give each head a cleaner label distribution and fewer rows. Start with 1 or 2.
- **Label generation rules.** Count every purchase in the window, or only the first: the advertiser chooses. Remove duplicates. Subtract refunds when they are reported. A free trial is worth 0 until its first payment. The window and the label join are set as in C1.3.1 and C1.3.2.
- **Features:** the business type, the vertical, the conversion event, and the advertiser's repeat-purchase rate (see 3.4).

**Not in the repo yet:** labels by business model, lifetime-value labels, and the three formulations.

### 2.4 Conversions that arrive after the first day

**Ask:** How would you design the training data pipeline for conversions that arrive more than 1 day after the click? Explain the trade-off between model freshness and label bias, and a possible split into a 1-day and a post-1-day value task.

**A strong answer:**

- **The problem.** A 0 is final only when the attribution window closes, and so is a value (C1.5.1.3). C1 assumes that 40% of conversions arrive after the first day. A model trained on rows 1 day old sees 60% of the conversions after a click, so the conversion predictions and the value come out too low. New ads lose the most, because all their clicks are recent.
- **Three designs:**

| Design | Freshness | Labels | Cost |
|---|---|---|---|
| Wait for the 7-day window | the newest rows are 7 days old | complete | new ads and campaigns have no labels for a week |
| Model the delay (Chapelle 2014) | fresh | corrected by a delay model | a second model to fit and check |
| Split by time: a 1-day task and a post-1-day task | the 1-day task trains on rows 1 day old | the post-1-day task trains on rows whose window has closed | two heads or models, each with its own calibration, two data windows |

- **The split, in detail.** The value is v_1d + v_after_1d. C1 calls the two parts legs: a day-1 leg and a days 2-7 leg. Each leg has its own POST_CLICK_CVR head, POST_IMPRESSION_CVR head and value multiplier head, so its own eCVR, and the value per impression is the sum of the legs (C1.5.1.3, C1.6.3.2, C1.7.1).
  - v_1d trains on rows whose first day has closed. It is fresh, so it covers new ads and new trends.
  - v_after_1d trains on older rows with complete windows. The share of value that arrives late changes slowly and depends on the vertical, so its staleness costs less. It can also be predicted as a ratio to v_1d.
  - Serving adds the two.
- **The trade-off.** Freshness against label bias. The larger the late share, the more the post-1-day task matters. Large purchases may take longer to decide, so the late share of value can exceed the late share of conversions (an assumption to check; C1.7.2 assumes it in one example).
- **Continuous training.** Send a row again when its late conversion arrives, and correct the loss for the earlier fake negative (Ktena et al. 2019, check against the paper).
- **Evaluation.** Test rows need complete windows (C1.8.1). The 1-day value gives an early read, as C1.9.1 does for eCVR.

**Not in the repo yet:** continuous training with a fake-negative correction, the late value as a ratio to the 1-day value, and whether late orders are larger.

## 3. Features

### 3.1 Intent, context and the advertiser

**Ask:** What features would you engineer to capture user intent, context and advertiser information? Think of demographics, past behavior, ad content, timing and transaction history.

**A strong answer** groups them as C1 does (C1.4.1), and adds the spend features:

| Group | Examples | Why it predicts spend | Repo |
|---|---|---|---|
| User | age band, country, language; account age, sessions per week | spending power and habits | C1.4.1 1a, 1b |
| User's purchases | conversions per category in 30 days; days since the last conversion; the usual price range; past order amounts (total, mean, maximum) over 7, 30 and 90 days | the size of past orders predicts the next one | C1.4.1 1c; the amounts not yet |
| User's recent actions | the last 50 clicks, likes, views and hides; add-to-carts and purchases with their amounts | intent in this session | C1.4.1 1d, C1.4.3.4, C1.6.4; add-to-carts and amounts not yet |
| Ad and product | ad ID, category, format, ad age; the campaign's bid strategy and attribution window; product price, brand, rating, number of reviews; text and image embeddings | the price sets the scale of the order | C1.4.1 2a, 2d, 2e; C1.4.3.3 |
| Advertiser | advertiser ID, category, account age, CTR and CVR over its ads; its order values (mean, median, 90th percentile) | the typical order size of this advertiser | C1.4.1 2b; the order values not yet |
| User x ad | past clicks on this advertiser and conversions with it; viewed this product before; the price against the user's usual range | a repeat buyer, and a price the user usually pays | C1.4.1 3a, 3b |
| Context | hour, day of week, weekend and holiday flags; device type and operating system; city | when and where people spend | C1.4.1 4a, 4b, 4c |
| Other models | an ad-quality score; a predicted popularity for a new ad | judgments the ranker cannot learn from its own labels | C1.4.1 6a |

**Not in the repo yet:** order amounts of users and advertisers, and add-to-carts and purchases in the recent actions.

### 3.2 Encoding skewed spend features

**Ask:** How would you encode spend data, which is skewed and has a high variance, as features? Think of log transforms, bucketing and percentile features.

**A strong answer:**

- **Log, then standardize:** ln(x + 1), then a z-score with the training mean and standard deviation (C1.4.3.2, A3.4.2).
- **Quantile buckets.** Set the boundaries at the training quantiles, and read one embedding row per bucket. Feed both the bucket embedding and the scaled value (C1.4.3.2).
- **Percentiles within a group.** The user's spend as a percentile among the advertiser's buyers, or among the category's buyers. The price as a percentile of the advertiser's catalog. These put different scales on one range. C1 already has one relative feature: the price against the user's usual range (C1.4.1 3b).
- **Missing is not zero.** A user with no purchases differs from a user whose purchases are unknown. Add a 0/1 missing indicator (C1.4.3.2, A3.4.4).
- **Clip before scaling,** so one huge order does not set the range.
- **Store the constants with the model:** the means, the deviations and the bucket boundaries, so serving computes the same values as training (C1.4.3.2, C1.5.2.2).

**Not in the repo yet:** percentile features within a group, and clipping before scaling.

### 3.3 Time and recency

**Ask:** How can temporal features or recency metrics help model spend? Recent activity and trends can show how likely a purchase is, and how large.

**A strong answer:**

- **Recent activity predicts the next purchase.** A user who added items to a cart an hour ago is closer to buying than one who browsed a month ago.
- **Counts over several windows:** 1 hour, 24 hours and 7 days, with a trend ratio of the 1-hour rate to the 24-hour rate (C1.4.2).
- **Time-decayed counts,** which keep one number per key: each event counts less as it ages (C1.4.2).
- **Recency, frequency and monetary value (RFM),** a classic feature set for customer value. C1 has recency (days since the last conversion) and frequency (conversions per category in 30 days) in C1.4.1 1c. Monetary value is spend over the same windows.
- **Seasonality.** C1 has weekend and holiday flags (C1.4.1 4a). Paydays and sales events also raise order values, which is a kind of drift (C1.5.3.2).
- **Sequences.** The user tower reads the recent events in order, with their times (C1.4.3.4, C1.6.4).
- **The ad's age** tells a new ad with few conversions from an old ad with a low rate (C1.4.2, A3.2.4).
- **No leakage.** Compute every feature from events before the impression (C1.5.3.1).

**Not in the repo yet:** spend over time windows (the monetary part of RFM), and paydays and sales events.

### 3.4 Advertiser scale and business type

**Ask:** How would you add features for the different advertiser scales and business models? Think of advertiser identity, business-model flags, and normalization within advertiser groups.

**A strong answer:**

- **Advertiser identity.** The advertiser ID embedding learns each advertiser's level (C1.4.1 2b, C1.4.3.1). A new advertiser falls back to its category and vertical features (C1.5.2.1).
- **Business-model flags.** C1 has the campaign's bid strategy and attribution window (C1.4.1 2a) and the advertiser's category (2b). Add the conversion event (purchase, subscription, in-app purchase) and the currency.
- **Scale features:** the advertiser's daily spend, its conversions per day, and the mean and spread of its order values, each log-scaled or bucketed.
- **Normalization within groups:** a user's spend relative to the vertical's average; a product's price relative to the advertiser's median price (see 3.2).
- **Crosses.** DCNv2 crosses the business type with the user features, so one model learns a different pattern for each type (C1.6.3.2).

**Not in the repo yet:** the conversion-event flag, advertiser scale features, and normalization within groups.

## 4. Modeling

### 4.1 The model, sparsity and skew

**Ask:** What type of model would you use, and how would you handle data sparsity and skew?

**Interviewer note.** Expect deep neural networks with suitable losses. Do not prompt for gradient-boosted trees or other older methods. Push on regularization and robust training.

**A strong answer:**

- **A deep multi-task ranker:** C1's DCNv2 ranker (C1.6.3) or the InterFormer ranker (C1.6.4), with the value multiplier heads (C1.6.3.2). It fits because:
  - embeddings handle sparse IDs: users, ads and advertisers (C1.4.3.1);
  - the cross network learns products such as the user's usual price range x the product's price (C1.6.3.2);
  - the user tower reads the recent events (C1.6.4);
  - one body serves every head.

  A5.3.8 explains why the ranker is a neural network rather than trees.
- **Sparsity:** the shared body, a POST_IMPRESSION_CVR head on every impression, a value loss only on the converted rows, and pooled advertisers (see 2.1).
- **Skew:** a log label with Huber, or a zero-inflated lognormal head (see 4.2), and per-advertiser normalization (see 2.2).
- **Regularization:** dropout (B1.6.3), L2 penalties (B1.6.4), early stopping (B1.6.2), BatchNorm in the deep network (C1.6.3.2), and one pass over the data per daily retrain (C1.6.3.3).
- **Robust training:** Huber's capped gradient (B1.2.3), gradient clipping (B1.4.2), capped labels (see 2.2), and an alert on loss spikes.

**Not in the repo yet:** nothing beyond the points of 2.2 and 4.2. C1.6.3.2 shows the value multiplier heads beside the CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR heads, and C1.6.3.3 has their masks.

### 4.2 A loss for outliers and skew

**Ask:** How would you design the loss to handle outliers and skewed data? Think of Huber loss, quantile loss, or weighted losses that reduce the effect of outliers.

**A strong answer** compares the choices:

| Loss | What it fits | For the value | Repo |
|---|---|---|---|
| MSE on the raw value | the mean | a few large orders dominate it | B1.2.3 |
| MSE or Huber on the log of the value | about the mean of the log | relative errors, robust; biased low, so it needs a correction to the mean | C1.6.3.3 (Huber on the log of the multiplier), A5.5.5 |
| Huber on the raw value | the mean in the center, a linear loss in the tail | caps each row's gradient; still in dollars | B1.2.3 |
| Quantile (pinball) loss | a chosen quantile | the median is robust, but it is below the mean of a right-skewed value, so a bid from it is low; good for bands such as the 10th and 90th percentiles | not yet |
| Zero-inflated lognormal (ZILN) | P(value > 0), and the lognormal's mu and sigma | the zeros and the tail in one head; gives the mean and the spread | not yet |
| Tweedie | the mean of a value that is often exactly 0 | one head over every impression | not yet |
| Weighted loss | any of the above, with row weights | caps the weight of extreme rows or of the largest advertisers | not yet |

- **ZILN in detail.** The head outputs three numbers: p, the chance of a purchase (through a sigmoid); mu; and sigma (through a softplus). The loss is BCE on the purchase plus the lognormal negative log-likelihood on the purchased rows. The expected value is p x exp(mu + sigma^2 / 2). Source: Wang, Liu and Miao 2019, "A Deep Probabilistic Model for Customer Lifetime Value Prediction" (check against the paper).
- **Every choice moves the mean.** So calibrate the value head after training (C1.5.4.2, C1.6.3.4).

**Not in the repo yet:** the quantile, ZILN, Tweedie and weighted losses.

### 4.3 Several models or one multi-task model

**Ask:** Would you use multiple models or a multi-task approach? Why? For example, separate models for conversion and value, or a shared architecture with task-specific outputs.

**A strong answer:**

- **Default: one shared body with task heads:** CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR, the value multiplier, and the two quality heads, a long dwell and a hide (C1.6.3.1, C1.6.3.2, A5.4.1, C1.7.4). C1 names nine heads, because the POST_CLICK_CVR, POST_IMPRESSION_CVR and value heads are split by leg.
- **Why share.** The dense click labels train the shared layers that the sparse value head reads. One pass at serving scores every head, from the same features.
- **Mask each loss.** The value loss counts only on converted rows with a reported order value, because only they have a value. The campaign's bid strategy is not part of any mask: a volume campaign's rows train the value heads when its advertiser reports order values. Each leg's loss counts only on rows old enough for its label to be final (C1.6.3.3).
- **When the tasks conflict,** MMoE or PLE give each head its own mix of experts (A5.4.6).
- **Separate models when the data windows differ.** The post-1-day value trains on older rows with complete windows (see 2.4), so it can be its own model on its own schedule. C1 compares one body with separate models, which production systems often run (C1.6.3.1).
- **Task weights between the heads** need tuning (A5.5.2). C1 sets them in two steps: MetaBalance scales each head's gradient toward the size of a target head's, and a grid search on held-out data then sets one fixed scale per kind of head (C1.6.3.3). Production often splits the heads into two models: a rate model with fixed weights from the grid search alone, and a value model with MetaBalance toward the value head.

**Not in the repo yet:** nothing in this answer. C1.6.3.1 has the comparison of one model with several.

### 4.4 Uncertainty in the value

**Ask:** How would you model the uncertainty or variance in the measured spend? Think of probabilistic models, or heteroscedastic regression that predicts the variance beside the mean.

**A strong answer:**

- **Two kinds of uncertainty.** The value itself is noisy: on the same ad, one user spends $0 and another $500. The model is also unsure where data is thin, such as for new advertisers.
- **Heteroscedastic regression.** The head predicts a mean and a variance for each row: in log space, mu and sigma. It trains with the Gaussian negative log-likelihood. ZILN does the same for the positive part (see 4.2).
- **Uses of sigma:**
  1. a mean correction per row, exp(mu + sigma^2 / 2), instead of one global factor (C1.6.3.3 shows the bias it corrects);
  2. a safer value: lower the value per impression where sigma is large, to protect the advertiser's return on ad spend;
  3. exploration: give uncertain new ads some traffic (C1.5.1.1);
  4. monitoring: watch the segments where sigma grows.
- **Model uncertainty.** An ensemble, or dropout at inference, gives a spread across models. It costs several forward passes, so it suits offline analysis better than serving.
- **Noise in the labels.** Clean them (duplicates, currency, test events), use a robust loss, and down-weight advertisers whose reported values look unreliable.

**Not in the repo yet:** all of this, except exploration.

## 5. Evaluation

### 5.1 Offline metrics

**Ask:** Which offline metrics would show how accurately the model predicts user spend? Think of RMSE, MAE, normalized metrics, or distribution metrics such as the KL divergence.

**A strong answer:**

| Metric | What it reads | Note | Repo |
|---|---|---|---|
| RMSE and MAE on log(1 + value) | the typical relative error | an RMSE in log units reads as a factor | A5.5.5, A7.5.3 |
| RMSE and MAE in dollars | the error that enters the value per impression | dominated by a few large orders | B1.2.3 |
| Normalized Gini, or the Spearman correlation | how well the predictions order the rows by value | the auction compares ads, so the order matters | Spearman in A7.5.3; Gini not yet |
| Calibration ratio: sum of predicted / sum of observed value, overall and per segment | the level, which sets the value per impression and the price | should be near 1.0 | C1.8.1, C1.5.4.2 |
| Decile chart: rows in ten groups by predicted value, mean predicted against mean observed in each | calibration across the whole range | the value version of C1's bucket table: predicted against observed in each bucket | C1.5.4.2; C1.8.1 reads the multiplier per decile |
| KL divergence between the predicted and the observed distribution | the shape of the distribution | needs a predicted distribution, such as ZILN's, or two histograms | KL for drift only, A2.7.1 |
| Log loss, NE, AUC and calibration of the CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR heads, and of eCVR | the probability heads, and the number that the auction reads | as in C1 | C1.8.1 |

- **Complete labels.** Every test row's window has closed (C1.8.1).
- **The product too.** The value per impression uses eCVR x the multiplier, so also compare that product with the observed sales per impression. C1 does this per segment as value calibration: the sum of eCVR x multiplier over the impressions against the sum of the reported multipliers over the conversions (C1.5.4.2).

**Not in the repo yet:** normalized Gini, and the KL divergence for a value.

### 5.2 Validating with outliers and skew

**Ask:** How would you validate the model, given outliers and skewed data? Think of robust metrics, stratified evaluation and segment analysis.

**A strong answer:**

- **Robust metrics:** the median absolute error, the MAE in log space, and each metric with and without the top 0.1% of orders (illustrative).
- **Confidence intervals.** A few large orders move the mean, so bootstrap the metric over users (A7.5.6).
- **Stratified evaluation:** per vertical, per business type, per bucket of observed value, new against old advertisers, new against repeat buyers, and per country and currency.
- **Calibration per advertiser,** weighted by spend. C1.7.2 reads the outcomes per campaign for the same reason.
- **A time split with a gap,** and complete labels (C1.5.3.1, C1.8.1).
- **Enough large orders in the eval set.** Sample them at a higher rate, then weight back to the real rates (A2.5.1, A7.5.1).

**Not in the repo yet:** robust metrics for a value, and the value strata.

### 5.3 The online A/B test

**Ask:** Which online A/B testing strategies would you use to measure the business impact? Think of traffic splits, incremental spend, conversion lift and long-term revenue, while watching for bias and instability.

**A strong answer:**

- **The unit of the split.** A user split with shared budgets overstates the gain, because the arms take money from each other. Use a budget split, clusters by market, or a switchback (C1.8.3, A7.7.4).
- **The metrics:**
  - advertisers: the purchase value delivered; each value campaign's return on ad spend, compared between the arms; conversions; cost per conversion; the share of budget spent (C1.7.2, C1.8.1, C1.8.3);
  - the platform: revenue per user per day (C1.2.1);
  - users, as guardrails: hides, session length and retention (C1.2.1).
- **Read late.** The value arrives up to 7 days after the click, so read the test after the windows close (C1.7.2).
- **A heavy-tailed metric needs more users.** Use CUPED, a capped version of the value metric, or more traffic (B2.4.1, B2.3.3).
- **Incremental spend.** The A/B test compares two models. It does not show whether the ads caused the purchases. A lift study does: a holdout group sees none of the advertiser's ads, and the difference in purchases is the lift.
- **The long term.** A long-running holdout shows advertiser retention and spend growth (A7.7.7).
- **Instability.** Watch the swings of the pacing multipliers, and whether the treatment arm wins by raising prices (C1.8.3, C1.7.3).

**Not in the repo yet:** lift studies, and capping a value metric to cut its variance.

### 5.4 Monitoring bias and variance in production

**Ask:** How would you monitor for bias and variance issues after launch? Think of coverage, calibration of the predicted spend, drift, and disparities between segments over time.

**A strong answer:**

- **Calibration** of the predicted value per advertiser and per segment, read when the windows close. The 1-day value gives an early read, as C1.9.1 does for eCVR with the share of conversions that arrive within the first day.
- **Coverage:** the share of conversions that carry a value, the advertisers with no value events, and missing features (A8.6.2).
- **Drift:** feature drift (PSI), and drift in the distribution of order values, with seasonality (C1.5.3.2, A2.7.2).
- **Segment disparities:** new advertisers, small markets and verticals. An under-predicted segment loses auctions that it should win (C1.5.2.1).
- **Advertiser outcomes:** the distribution of the return on ad spend over the value campaigns, over time (C1.7.2).
- **Variance:** day-to-day swings in an ad's predicted value and in its campaign's pacing multiplier.
- **Alerts and rollback** (C1.9.1, C1.9.3).

**Not in the repo yet:** value coverage, drift in order values, and the variance of predicted values as a monitor.

## Points to check

Every "Not in the repo yet" point above, gathered by area. They are general practice written from memory, and the collaborator's research will confirm or correct them.

| Area | Points |
|---|---|
| Problem navigation | the direct formulation and its comparison with the factorized one; test events, duplicates and refunds in reported values, and attribution |
| Training data | auxiliary heads on upper-funnel events; pretraining and pseudo-labels; smoothing the order value; currency conversion, percentile caps and row weights; labels by business model; continuous training with a fake-negative correction; whether late orders are larger |
| Features | order amounts of users and advertisers; percentiles within a group; the monetary part of RFM; the conversion-event flag and advertiser scale features |
| Modeling | the quantile, ZILN, Tweedie and weighted losses; heteroscedastic regression and the uses of sigma |
| Evaluation | normalized Gini and KL for a value; robust metrics and value strata; lift studies; capped metrics; value coverage and drift as monitors |

Moved into the repo on 2026-12-22, from the collaborator's description of value optimization: per-advertiser label normalization (the value multiplier, C1.3.2), the 1-day and post-1-day split (the two legs, C1.5.1.3), the value head in the architecture (C1.6.3.2), the loss masks (C1.6.3.3), one model against separate models (C1.6.3.1), and a check of the multiplier per decile (C1.8.1). They are still general practice: C1 marks each one in its Source line.

Changed on 2026-12-23, from the collaborator's description of how advertisers set up a campaign: the advertiser gives a daily budget and a bid strategy, with no bid and no goal for the return. The platform sets the paced bid, as a max bid times a pacing multiplier (C1.2.1, C1.7.1, C1.7.2, C1.7.3). The point "a ROAS goal with a minimum volume" was removed, because C1 leaves such goals out.

Papers named above, to check against the source: Chapelle 2014 (delayed feedback); Ktena et al. 2019 (fake negatives in continuous training); Wang, Liu and Miao 2019 (ZILN).

## References

From the collaborator's research. To be added.

## Topics cited

| Topic | Title |
|---|---|
| A1.3.6 | Value per impression |
| A2.5.1 | Stratified sampling and two click rates |
| A2.5.4 | Class weighting vs downsampling |
| A2.7.1 | Kinds of drift |
| A2.7.2 | Detecting drift and telling the kinds apart |
| A2.7.3 | Handling drift |
| A3.2.4 | Freshness features |
| A3.4.2 | Log scaling for power-law features |
| A3.4.4 | Missing feature values |
| A5.3.8 | Model families |
| A5.4.1 | Multi-task heads |
| A5.4.6 | MMoE and PLE |
| A5.5.2 | Task loss weights |
| A5.5.5 | Watch-time regression |
| A7.5.1 | The offline eval set |
| A7.5.3 | Metrics per stage |
| A7.5.6 | Offline significance |
| A7.7.4 | Interference between arms |
| A7.7.7 | Long-term effects |
| A8.6.2 | Model health |
| B1.2.3 | Regression losses: MSE, MAE and Huber |
| B1.4.2 | Gradient norms and clipping |
| B1.6.2 | Early stopping, bias and variance |
| B1.6.3 | Dropout |
| B1.6.4 | L2 and L1 penalties |
| B2.3.3 | When sample size binds |
| B2.4.1 | CUPED |
| C1.2.1 | Business objectives |
| C1.2.2 | Model objective |
| C1.2.4 | Scale |
| C1.3.1 | Impression logs and the collection window |
| C1.3.2 | Labels and the label join |
| C1.4.1 | Feature groups |
| C1.4.2 | Keeping serving features real-time |
| C1.4.3.1 | Categorical features: one-hot and embeddings |
| C1.4.3.2 | Numeric features: scaling, buckets and missing values |
| C1.4.3.3 | Text, image, video and audio: pretrained encoders |
| C1.4.3.4 | Sequence features: turning a user's actions into a vector |
| C1.5.1.1 | Biases in logged data and exploration |
| C1.5.1.2 | Sample selection bias and CTCVR |
| C1.5.1.3 | Delayed conversions |
| C1.5.2.1 | Cold start |
| C1.5.2.2 | Training-serving consistency |
| C1.5.3.1 | Data leakage |
| C1.5.3.2 | Drift |
| C1.5.4.1 | Imbalanced labels: negative downsampling |
| C1.5.4.2 | Calibration |
| C1.6.2 | Two-tower retrieval |
| C1.6.3 | The DCNv2 ranker |
| C1.6.3.1 | The DCNv2 ranker: Overview |
| C1.6.3.2 | The DCNv2 ranker: Architecture |
| C1.6.3.3 | The DCNv2 ranker: Training |
| C1.6.3.4 | The DCNv2 ranker: Inference |
| C1.6.4 | The InterFormer ranker |
| C1.7.1 | Ranking and pricing |
| C1.7.2 | Value optimization and the value multiplier |
| C1.7.3 | Budget pacing |
| C1.7.4 | Ad load |
| C1.8.1 | Offline and online metrics |
| C1.8.3 | A/B tests with shared budgets |
| C1.9.1 | Monitoring |
| C1.9.3 | Staged rollout and rollback |
| C3.4.2 | Training rows and proxy labels |
