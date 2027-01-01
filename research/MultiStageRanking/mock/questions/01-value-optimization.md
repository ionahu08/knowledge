# Q01: Design an ads ranking model for value optimization

**Status.** Draft, written 2026-12-22 from the collaborator's notes, and kept in step with C1 since then: the value multiplier and its two legs, budget-only campaigns, eCVR with its three kinds of heads, their names, and on 2026-12-25 the blend of the click path and the direct path, with no conversion without a click. On 2026-12-24 Claude's drafted answers were removed at the collaborator's request. The collaborator then gave a tentative answer to each question, and Claude improved each one with what C1 teaches: those are the references below. The same day the collaborator set the scoring rule: a candidate is not expected to cover everything, and a complete solution with a few deep dives is what counts. So each area opens with its core, and the references are material for deep dives. Question 4.4 has a lower priority, because production does not predict the variance. Two answers changed C1 itself (preference P27): no model reads the campaign's bid strategy, and the advertiser's average order value is smoothed toward its group. On 2026-12-28 the collaborator set the rule that a prompt is ambiguous on purpose, and that the candidate clears the ambiguities. So the interviewer now gives the prompt alone, and what was the context became answers. The collaborator's own references are still to come (see "References" at the end).

**The prompt.** "Design an ads ranking model for value optimization."

**What the prompt leaves open.** The prompt is ambiguous on purpose, and the interviewer says nothing else about the problem. The candidate clears each ambiguity, by a question or by an assumption said aloud. The interviewer then gives that one answer, and never says what is still open.

These ambiguities decide the design. A strong candidate clears most of them in the first five minutes:

| What is open | The answer, when asked | What it decides |
|---|---|---|
| "value optimization": whose value, and what is optimized | "The advertiser's. Value optimization, or VO, optimizes an advertiser's return on ad spend, its ROAS." | the goal (1.1, 1.3) |
| what the prediction is used for | "The system predicts how much a given user will spend after an ad impression. It then bids in proportion to that predicted spend." | what the model predicts, and why it must be calibrated (1.1, 5.4) |
| what an advertiser sets | "A daily budget and a bid strategy, and no bid. The platform sets the bid." | the paced bid in the value per impression (1.1) |
| which campaigns compete | "Volume campaigns, which want the most conversions, and value campaigns, which want the most sales. They share one auction." | one score for both (1.1, 1.3) |
| what counts as a conversion | "The action the advertiser wants, mostly a purchase, within 7 days after a click on the ad." | the labels and their windows (2.1, 2.4) |
| where the spend comes from | "The advertiser reports each order and its value. Some reports arrive days after the click, and some have no value." | the value label (1.2, 2.2) |
| the data to learn from | "The logs of a running ad system: every impression and click, and the reported conversions." | the training rows (2.1) |
| the traffic | "About 1 billion ad impressions a day. 1% get a click, and 5% of the clicks convert." | how rare each label is (1.2, 2.1) |

The rest are details. The candidate can ask for them, or assume them and go on:

| What is open | The answer, when asked |
|---|---|
| the part to design | "The ranking model. The stages before it cut the ads to about 100 per request." |
| how fast it must be | "About 100 milliseconds for those 100 ads." |
| where the ads appear | "In a social feed, with one ad slot per request." |
| the ad formats | "Image and short-video ads, each with a headline." |
| how a winner pays | "Per impression, at the second price." |
| how many ads | "5 million active ads, and 100,000 new ones a day." |
| how many users | "50 million a day. They can opt out of personalization." |

The first two answers are the collaborator's words. The others are C1's assumed answers, and the references use them (C1.2.1 to C1.2.6, C1.3.1).

**The red flags.** Every question reports the same five (see `what-to-look-for.md`). This table says what each one looks like here, and what the interviewer asks once when it shows. The last row is the requirement that changes in every round.

| Red flag | In this question | The interviewer asks once |
|---|---|---|
| Over-engineering | predicts the whole distribution of the order value, or builds one model per kind of advertiser, before a conversion part and a value part work | "What does your simplest version get wrong?" |
| Ignores data quality and bias | trains on the order values as they are reported: missing values, several currencies and a few huge orders stay in | "What could be wrong with a reported order value?" |
| Ignores latency and scale | never says how few conversions the value part learns from, or what the model costs per request | "How many rows does the value part see in a day?" |
| Weak grasp of evaluation | judges the value by its order alone, although the bid multiplies the number | "Say every predicted value is 20% too high. Which of your numbers shows it?" |
| Cannot adapt the design | keeps the old window, or starts again. A good answer adds a part for the later days, which trains only once it is final. The parts for the first days, the features and the auction stay | "New information: advertisers now report conversions up to 30 days after the click. What changes, and what stays?" |

**How this file is laid out.** Five areas. The candidate chooses the order, and the interviewer follows it: problem navigation, training data, features, modeling, and evaluation.

- Each area opens with **The core**: what a complete answer says in that area, in a few sentences.
- Modeling also has **The drawing**: the model that the candidate draws, and the parts to ask about.
- Each question has its **Ask:** line, the question as the interviewer asks it, and then a **Reference for a deep dive**: a full answer, with the C1 topic that teaches each point, and a line on what C1 does not hold.
- A candidate is not expected to give every reference. The score rests on a complete solution, which has the main points of every area's core, and on deep dives that hold up under follow-ups (see the interviewer's "Feedback after the session").
- The interview room leaves the references out of the text it sends the interviewer with every reply. The feedback reads them.

**The links.** A number such as C1.7.2 names a topic of the learning notes (open `learn/html/index.html`). C1 is the ads design page. "C1.4.1, group 1c" names group 1, part c of the feature table in C1.4.1. A number such as 2.2 names a question of this file. "Topics cited" at the end lists every topic that the references cite, with its title.

## 1. Problem navigation

**The core.** A complete answer says, in a few sentences:

- The ambiguities that decide the design are cleared first, by a question or by an assumption said aloud: whose value, what the prediction is used for, who sets the bid, what counts as a conversion, the data, and the scale (see "What the prompt leaves open").
- The goal: the advertiser's sales value for its budget. Platform revenue is the primary metric, advertiser value comes second, and users and the system are guardrails (C1.2.1).
- The value per impression is paced bid x eCVR x m. eCVR comes from the conversion heads, and m = the order value / the advertiser's average order value (C1.2.3, C1.7.1).
- Why the split: order values exist only on converted rows, which are rare, and the ratio puts every advertiser on one scale (1.1, 1.2).
- The scale: about 1 billion impressions, 10 million clicks and 500,000 conversions a day (C1.2.4).

### 1.1 Breaking the problem into sub-tasks

**Ask:** How would you decompose the problem into sub-tasks, such as conversion prediction, value prediction or direct value estimation? Discuss the trade-offs of modeling conversion and value separately against predicting the value directly: interpretability, data sparsity and complexity.

#### Reference for a deep dive

Split the value per impression into two predictions, and multiply them.

1. **Conversion:** eCVR = P(conversion given an impression), for the conversions after a click. The ranker blends it from three heads: alpha x CTR x POST_CLICK_CVR + (1 - alpha) x POST_IMPRESSION_CVR, two paths with different strengths and weaknesses (C1.2.3).
2. **Value:** the value multiplier m = this user's expected order value / the advertiser's average order value, given a conversion (C1.3.2, C1.7.2).

The value per impression is paced bid x eCVR x m, summed over two legs: day 1 and days 2-7 (C1.5.1.3, C1.7.1).

- The platform sets the paced bid: max bid x pacing multiplier. A value campaign's max bid is its average order value / a tiny return R (C1.7.2, C1.7.3).
- So the average order value cancels, and the value is in proportion to eCVR x the expected order value (C1.3.2).

The split loses nothing in expectation. An impression with no conversion has a value of 0, so the expected value = P(conversion) x the expected order value given a conversion. So m must predict the mean order value. A head that predicts the median makes every value too low.

Why split instead of predicting the value directly:

- **Sparse labels.** A direct target is 0 on about 99.95% of impressions, because the average eCVR is 0.05% (C1.2.4). It also has a long tail on the rest. The split gives two easier targets:
  - eCVR's heads learn from every impression. On the shared body, the 10 million daily click labels also train the layers that the conversion heads read (C1.2.4, C1.6.3.1).
  - m learns only on converted rows with a reported order value. It is a ratio around 1, on the same scale for every advertiser (C1.3.2).
- **Easier to debug.** Each factor has its own label and its own check (C1.8.1): the calibration ratio of eCVR per segment, and the multiplier per advertiser segment and per decile of the predictions. So a miss in the return on ad spend shows whether the rate or the value is off.
- **One auction.** Volume campaigns use paced bid x eCVR, and value campaigns add one factor, m. Both share the eCVR heads and compete in one auction, on one scale (C1.7.1, C1.7.2).

The cost:

- **More parts.** C1 keeps one model with nine heads. Production often runs three focused models: a CTR model, a CVR model and a value model (C1.6.3.5; see 4.3).
- **The windows must agree.** eCVR and m of one leg use the same window. So each leg has its own POST_CLICK_CVR, POST_IMPRESSION_CVR and value multiplier heads (C1.5.1.3).
- **Errors multiply:**
  - An eCVR 10% high and an m 10% high give a value 1.1 x 1.1 = 1.21, so 21% high.
  - The same happens inside eCVR. When CTR and POST_CLICK_CVR are each 10% too high, the click path is 21% too high (C1.5.4.2).
  - So every served head is calibrated on live traffic, m with the same steps as the conversion heads. eCVR is then computed from the calibrated heads (C1.5.4.2).
  - A watchdog compares predicted and actual per surface and event: the clicks, the conversions and the value (C1.5.4.2).
  - A multiplier head trained on the log of the value predicts below the mean. Without the correction to the mean, every value of that campaign is 40% too low (C1.6.3.4).

**Not in C1:** the direct formulation itself, and the losses it would need for a target that is mostly 0. The 99.95% is computed from C1's numbers.

### 1.2 What makes spend hard to model

**Ask:** What are the key challenges specific to modeling user spend in this setting? Think of data sparsity, skewed distributions, different scales across advertisers, and measurement uncertainty.

#### Reference for a deep dive

Five challenges: sparse labels, skew, different scales, noisy reports, and delay.

1. **Sparse labels.** Each head trains only on the rows that carry its label (C1.3.2, C1.6.3.3):
   - CTR and POST_IMPRESSION_CVR: every impression, 1 billion a day.
   - POST_CLICK_CVR: clicked impressions only, 10 million a day.
   - The value multiplier: only converted rows with a reported order value that passes the filters. That is at most the 500,000 conversions a day (C1.2.4), and in practice fewer. Some conversions have no order value, such as an app install (C1.6.3.3), and the filters drop placeholders and missing or bad values (C1.3.2).
   - So the value head has at least 1 billion / 500,000 = 2,000 times fewer rows than the CTR head. Trained on those rows alone, it overfits (C1.6.3.1).
   - Handling: take the value label from every advertiser that reports order values, whatever its bid strategy (C1.3.2). In the shared body, the frequent click, long-dwell and hide labels keep the layers general (C1.6.3.1).
2. **Skew.**
   - A value campaign's orders range from $5 to $5,000 (C1.2.3). Even after the ratio and the clip, the multiplier spans 0.05 to 20, a 400x range (C1.6.3.3).
   - In a squared loss, a few large orders would make up most of the loss.
   - Handling: train on log(m) with Huber (C1.6.3.3). A head trained on the log predicts the geometric mean, which is below the mean. For multipliers 0.2 and 1.8, it predicts sqrt(0.2 x 1.8) = 0.6 against a mean of 1.0, so 40% low. So the head is corrected to the mean, x 1 / 0.6 = 1.67 (C1.6.3.3, C1.6.3.4).
3. **Different scales.**
   - In dollars, the advertisers with the largest orders would make up most of the loss (C1.2.3).
   - Handling: predict the multiplier, order value / the advertiser's average order value. Every advertiser is then on one scale, with an average of 1 (C1.2.3).
   - The average comes from the last 28 days, as it stood on the row's day, smoothed toward the advertiser's category in its market. So an advertiser with few orders still gets a stable average (C1.3.2).
   - The same average sets the paced bid, so the dollar scale comes back at serving (C1.3.2, C1.7.2).
   - Convert currencies first. Otherwise 10,000 in one currency and 100 in another are compared as plain numbers (C1.3.2).
4. **Noisy reports.** The order value is whatever the advertiser reports (C1.2.1). Handling (C1.3.2, C1.6.3.3):
   - Duplicate events from client retries: removed by event ID.
   - A placeholder, such as $1.00 on every order: that advertiser's value labels are dropped. Flag advertisers whose values have no spread.
   - Missing, zero or negative values, or an unknown currency: the row is dropped.
   - Wrong values that pass the filters, such as a test order: the clip to 0.05-20 and the Huber loss limit their effect.
   - Attribution is a business rule: it decides which ad gets the order when the user clicked several ads (C1.3.2).
5. **Delay.**
   - The value arrives with the conversion, up to 7 days after the click. 60% of the conversions after a click arrive within 1 day (C1.5.1.3).
   - A recent row without a value label may still get one, so it cannot be read as "no order".
   - Handling: two legs, day 1 and days 2-7, each with its own value multiplier head (C1.5.1.3). Each loss is masked until its label is final (C1.6.3.3).

**Not in C1:** refunds and returns, where an order value shrinks after it is reported.

### 1.3 Value, volume and user experience

**Ask:** How would you prioritize the objectives, such as value against volume against user experience? Consider the advertisers' business goals, user engagement and revenue.

#### Reference for a deep dive

Revenue is the primary goal, and the other two enter as limits, in three tiers (C1.2.1):

- **Primary: platform revenue,** as revenue per user per day.
- **Secondary: advertiser value:** for volume campaigns, cost per conversion, conversions delivered and share of budget spent; for value campaigns, the return on ad spend, sales delivered and share of budget spent. An advertiser whose budget buys fewer conversions spends less later, so future revenue depends on it.
- **Guardrails.** For users: session length, D7 retention, DAU, and ad hides and reports per 1,000 ad impressions. For the system: p99 latency and serving cost. A worse guardrail blocks a launch even when revenue rises.

Revenue alone is not enough. Two rankers can each raise revenue 2%, while one of them also raises ad hides 15% and makes its advertisers pay 30% more per conversion (C1.2.1).

**Value against volume.** The advertiser chooses, per campaign:

- Each campaign sets only a daily budget and a bid strategy, highest volume or highest value (C1.2.1).
- The platform sets the paced bid, max bid x pacing multiplier. The pacer adjusts it so that the budget is spent over the whole day (C1.7.3).
- Each strategy becomes dollars per impression: paced bid x eCVR for volume, times the value multiplier m for value. Both compete in one auction (C1.7.1).
- Calibration makes that comparison fair. An eCVR or an m that reads too high wins impressions it should lose, and its advertiser overpays (C1.7.1).

**User experience, at two levels:**

- **Per ad: the quality value.** The auction ranks by total value = value per impression + quality value + subsidy (C1.7.1).
  - The quality value is 0 for most ads, and below 0 for ads that users hide or report. The platform computes it from the ad's real hides and reports.
  - So ad G, with a value of $0.020 and a quality value of -$0.010, loses to ad H with $0.018.
  - The subsidy is the platform's own term: it boosts a category of ads, such as the ads of new advertisers.
- **Per session: the ad load** (C1.7.4).
  - Going from 1 to 2 ads in 10 raises revenue about 1.8 times at once. Sessions then fall over months: 10% over three months in C1's illustration.
  - So an ad takes a slot only when its value is higher than the value of the organic item it replaces.

So revenue is the objective, and the advertiser's strategy decides what each conversion is worth. Users and latency are guardrails that a launch must not break.

**Not in C1:** nothing.

## 2. Training data

**The core.** A complete answer says, in a few sentences:

- The training rows are shown impressions, logged with their features as served (C1.3.1).
- Clicks and conversions are joined to them within the 7-day attribution window (C1.3.2).
- The value label is the order value / the advertiser's average, on converted rows that pass the filters, clipped to 0.05-20 (C1.3.2).
- Each label is split at day 1, and each part trains only once it is final (C1.3.2).

### 2.1 Rare purchases

**Ask:** How would you handle data sparsity, given that purchases are rare? Discuss sampling strategies, semi-supervised learning and proxy signals.

#### Reference for a deep dive

Four tools: downsampling, more value labels, helper heads on a shared body, and a pretrained encoder.

1. **Sampling: downsample the negatives, and keep every positive** (C1.5.4.1).
   - Keep every click, and with it every row with a conversion. Keep each other row with probability w = 0.0101. So no value label is ever dropped.
   - Training then reads 2% of the rows, about 20 million a day.
   - A batch of 1,024 rows holds about 26 conversions. A random batch holds about 0.5. The value rows are a subset of those conversions.
   - A formula undoes the shift in the predicted rate (C1.5.4.1, C1.5.4.2).
   - The value head's loss is masked to converted rows with a value that passed the filters. It is averaged over its own rows, so the rows it does not train on do not dilute it (C1.6.3.3).
2. **More value labels.**
   - Volume campaigns that report order values give real labels too. So the mask never depends on the bid strategy (C1.3.2, C1.6.3.3).
   - One head pools every advertiser. The multiplier is a ratio on one scale, with an average of 1, so a small advertiser learns from the orders of large ones (C1.2.3).
3. **Proxy signals, as helper heads on a shared body.**
   - The CTR, POST_CLICK_CVR, POST_IMPRESSION_CVR, long-dwell and hide labels exist on many more rows: 1 billion impressions and 10 million clicks a day, against at most 500,000 value rows (C1.2.4).
   - These labels train the layers that the value heads read, and keep them from overfitting the few value rows (C1.6.3.1).
   - A proxy never replaces the target. A model trained on a proxy alone can raise the proxy and hurt the goal: clicks that never convert bring the advertiser no sales (C1.3.2). So the value head keeps its own label, the order value.
   - Balance the heads. A head whose gradient is far larger than the others makes up most of the update of the shared layers. MetaBalance scales each head's gradient toward a target size (C1.6.3.3; see 4.3).
4. **Unlabeled data, through a pretrained encoder.**
   - Each ad's text and image go through a frozen pretrained CLIP, which was never trained on clicks. A learned projection maps its 512 numbers to the ranker's 64 (C1.4.3.3).
   - So a new ad, with no clicks and no orders, has content features from its first request (C1.4.3.3, C1.5.2.1).

**Not in C1:** pseudo-labels on unlabeled rows, and other semi-supervised methods.

### 2.2 Skewed values and different scales

**Ask:** How would you handle skewed spend values and the different scales across advertisers? Mention normalization, log transforms, custom losses, and per-advertiser label normalization against heteroskedasticity.

#### Reference for a deep dive

1. **Different scales: normalize per advertiser.**
   - Predict m = order value / the advertiser's average order value (C1.3.2). The average comes from the last 28 days, as it stood on the row's day, smoothed toward the advertiser's category in its market (C1.3.2; see 3.4).
   - Every advertiser is then on one scale, with an average of 1, and the model learns only the user's part (C1.2.3).
   - Convert currencies before dividing (C1.3.2).
   - At serving, the same average sets the max bid, average order value / R. So the dollar scale comes back (C1.3.2, C1.7.2).
   - This also handles the different spread across advertisers. C1's orders range from $5 to $5,000 (C1.2.3). Predict each of those two orders 2x too high:
     - In dollars, the errors are $5,000 and $5. A squared loss weighs the first 5,000^2 / 5^2 = 1,000,000 times more.
     - On the log of the multiplier, both cost ln 2 = 0.69 (C1.6.3.3).
2. **Skew: clip, log, Huber, then correct the bias.**
   - **Clip the ratio** to a range, such as 0.05 to 20, so one very large order cannot make up most of the loss (C1.3.2). A clipped row keeps its order, and its effect is capped.
   - **Train on log(m),** and the head's exp undoes the log at serving (C1.6.3.3). The error becomes relative: a 2x miss costs the same on a large order and on a small one. The log also keeps each row's loss on the scale of the POST_CLICK_CVR losses, so the task-weight balance has less to correct.
   - **Use Huber on the log:** squared for small errors, linear for large ones (C1.6.3.3). The details are in 4.2.
   - **Correct the bias to the mean** (C1.6.3.3, C1.6.3.4). A fit on the log predicts below the mean: for multipliers 0.2 and 1.8, sqrt(0.2 x 1.8) = 0.6 against a mean of 1, so 40% low. The correction is 1 / 0.6 = 1.67, applied after the head. Without it, every value of that campaign is 40% too low, so it wins fewer auctions.

**Not in C1:** a cap at a percentile, and other custom losses, such as quantile, Tweedie or zero-inflated lognormal. The word heteroskedasticity is not in C1 either. Here it means that the spread of the order values differs between advertisers, which the ratio and the log reduce. The 1,000,000 factor is computed from C1's range of $5 to $5,000.

### 2.3 One-off and recurring business models

**Ask:** How would you bring different advertiser business models, one-off against recurring purchases, into the training data? Cover the task formulation, the label generation, and features that capture the business type.

#### Reference for a deep dive

**Task formulation.**

- One value multiplier head per leg, shared by every advertiser (C1.5.1.3). The ratio to the advertiser's average puts one-off and recurring advertisers on one scale (C1.2.3), and the features tell the head the business type.
- A head per business type would split the value rows, which are already the scarcest label (C1.3.2).
- The legs split by delay: day 1, and days 2-7 (C1.5.1.3). A recurring business earns much of its value later, in renewals.
  - A longer leg, such as days 8-30, would hold that value.
  - Its label is final only after 30 days, so its head always trains on rows at least 30 days old. This is the trade-off between freshness and bias of C1.5.1.3.

**Label generation: match the windows.**

- Store each conversion's delay, so that each label can be split by leg (C1.3.2).
- A leg's label is final only when its window closes. Its loss is masked until then (C1.6.3.3).
- At serving, follow the campaign's window. A campaign with a 1-day attribution window reads the day-1 leg alone (C1.6.3.4).
- The value label is the order value / the advertiser's average, as the average stood on the row's day (C1.3.2).
- A conversion with no order value, such as a sign-up or an app install, keeps its conversion label and gets no value label (C1.3.2, C1.6.3.3).

**Features for the business type.**

1. **The campaign's conversion event and its window:** a purchase, a subscription start, a sign-up or an install, and the campaign's attribution window. C1 has the window as a campaign feature (C1.4.1, group 2a).
2. **The advertiser's order profile over the last 28 days:** its average order value, the spread of its order values, and the share of its orders from buyers who ordered before.
   - A subscription advertiser shows a narrow spread, from its fixed plan prices, and a high repeat share. A retailer shows a wide spread.
   - C1 computes the average for the label (C1.3.2) and has the advertiser's category (C1.4.1, group 2b).
3. **The user's orders with this advertiser:** how many, the days since the last one, and its value.
   - For a consumable, a recent buyer is likely to buy again. For a subscription plan, a recent buyer may already be a subscriber. Feature 2 lets the model learn which case applies.
   - C1 has the user's past conversions with this advertiser (C1.4.1, group 3a) and the days since the user's last conversion (group 1c).

**Not in C1:**

- anything on recurring purchases: renewals, a longer leg for them, and whether a label counts the first order in a window or the sum of the orders;
- letting the advertiser report, at the first conversion, a value that already counts the expected renewals, so that the label arrives inside the window;
- the conversion event type, the advertiser's spread and repeat share, and the recency and value per advertiser of the user's orders.

### 2.4 Conversions that arrive after the first day

**Ask:** How would you design the training data pipeline for conversions that arrive more than 1 day after the click? Explain the trade-off between model freshness and label bias, and a possible split into a 1-day and a post-1-day value task.

#### Reference for a deep dive

**The trade-off** (C1.5.1.3):

- A 1 is final when the conversion arrives. A 0 is final only when the 7-day window closes.
- Assume 40% of conversions arrive after day 1, with a true CVR of 5%. Then one-day-old rows show 3%, and a model trained on them learns a rate 40% too low.
- New ads are hit hardest, because all their clicks are recent. A new ad with a $50 paced bid is worth $0.025 per impression at the true rates, but $0.015 with heads 40% low. So it loses auctions it should win.

**Three fixes** (C1.5.1.3):

1. **Wait for the window.** The labels are correct, but the newest rows are 7 days old, and a new ad has no conversion labels for a week.
2. **Model the delay** (Chapelle 2014). Treat a recent 0 as "not converted yet": at these rates, a one-day-old 0 still converts with probability 2.1%. The rows are fresh, but a second model must be fitted and checked. If it is wrong, every conversion prediction is wrong.
3. **Split the label at day 1:** this design.
   - The day-1 label is final after 1 day. It holds 60% of the conversions.
   - The days 2-7 label holds the other 40% and still waits 7 days.
   - The fresh rows are now right: 3% is the true rate of the day-1 label, and the legs add up to 3% + 2% = 5%.

**The pipeline, in order:**

1. **Log** each impression with its features as served (C1.3.1).
2. **Join the labels** (C1.3.2). Clicks arrive within minutes. The advertiser reports each conversion with the click it follows. The join closes after the 7-day attribution window.
3. **Store each conversion's delay** from the click, so that each conversion label and the value label split into a day-1 part and a days 2-7 part (C1.3.2).
4. **Give each leg its own heads:** a POST_CLICK_CVR head, a POST_IMPRESSION_CVR head and a value multiplier head (C1.5.1.3).
5. **Mask each loss by row age** (C1.6.3.3). The day-1 heads train on rows at least 1 day old. The days 2-7 heads train on rows at least 7 days old, because a days 2-7 label read at day 3 is not final.
6. **Add the legs at serving:** value = paced bid x (day-1 eCVR x day-1 m + days 2-7 eCVR x days 2-7 m). A campaign with a 1-day attribution window reads the day-1 leg alone (C1.5.1.3, C1.7.1).
7. **Evaluate with the same window** (C1.5.1.3, C1.5.3.1). Leave a 7-day gap between the training days and the test days, and score only test rows whose window has closed.

**Two more points:**

- **The cost.** Each conversion head exists twice, to train and to calibrate. The split point is a choice, set from the measured delay (C1.5.1.3).
- **A new ad.** After 1 day, its own clicks train the day-1 leg. Its days 2-7 leg comes from features it shares with older ads, such as its advertiser and its category (C1.5.1.3).

**Not in C1:** continuous training that corrects each label once its late conversion arrives (the fake-negative corrections), and whether late orders are larger or smaller than early ones. The separate value head per leg lets the model learn either case.

## 3. Features

**The core.** A complete answer says, in a few sentences:

- The feature groups: the user, the ad and its advertiser, the user with the ad, and the context (C1.4.1).
- Each feature is logged as served, so training sees what the ranker saw (C1.3.1).
- For the value: what the ad sells against what the user usually spends, such as the price against the user's usual range, and the user's past orders (C1.4.1).

### 3.1 Intent, context and the advertiser

**Ask:** What features would you engineer to capture user intent, context and advertiser information? Think of demographics, past behavior, ad content, timing and transaction history.

#### Reference for a deep dive

Group the features by what each one describes, in six groups (C1.4.1).

1. **User.**
   - Demographics: age band, gender, country, language.
   - Long-term preference: account age, sessions per week, interests from past clicks, ad CTR over 30 days, conversions per category in 30 days, days since the last conversion, and the usual price range.
   - Spend: purchase value and purchase count over 14 and 30 days.
   - Recent actions: the lists of the user's last actions. Only the InterFormer ranker's user tower reads them (C1.6.4.1).
2. **Ad side.**
   - The ad: its ID and category as embeddings, its format, and its age. Text and image embeddings come from a frozen CLIP (C1.4.3.1, C1.4.3.3).
   - The campaign: its attribution window and targeting breadth.
   - The advertiser: its ID, category and account age, and the CTR and CVR over its ads. Add its order profile over 28 days: the average order value and its spread.
   - The landing page: the product's price, brand, rating and number of reviews.
   - Popularity: the ad's impressions, clicks and conversions over 1 hour, 24 hours and 7 days.
3. **User x ad,** among the strongest features.
   - The user's past clicks on this advertiser and conversions with it; whether the user viewed this product before; how often the user saw this ad in 7 days.
   - Match features: the user's CTR on this ad's category, and the price against the user's usual range.
4. **Context and time.**
   - The hour, the day of week, and weekend and holiday flags; the device and its operating system; the city; the slot's depth in the session.
   - The position is a feature in training. At serving, every candidate gets the real slot's value, so the ranking order does not change (C1.6.3.2).
5. **Social graph.** How many accounts the user follows also follow this advertiser, and the user's graph embedding.
6. **Other models.** A quality score of the ad's text and image, a sentiment score of its comments, and a predicted popularity for a new ad.

**Left out on purpose: the campaign's bid strategy.** A user's chance to click or buy does not depend on how the advertiser bids. As an input, the model would learn which users each strategy's auctions won, and every prediction for a campaign would shift when its advertiser switched strategy. The auction reads the bid strategy instead (C1.4.1).

**For the value head, the user's part matters most.**

- The strongest inputs compare the price of what the ad sells with what this user usually spends: the product price, and the price against the user's usual range (C1.4.1).
- The advertiser's mean and spread set its baseline. A small spread keeps m near 1.

**Which model reads which group** (C1.4.1):

- The ranker reads every group. The DCNv2 baseline reads no sequence feature, and the lists enter with the InterFormer ranker (C1.6.3.1, C1.6.4.1).
- Retrieval's ad tower reads only the ad side and the other models' scores. Its user tower reads the user, the context and the graph embedding.
- The user x ad features and the social counts need both sides, so only the ranker reads them.
- A user who opted out of personalization gets only the ad side, the context and the other models' scores.

**No leakage** (C1.3.1, C1.4.2, C1.5.3.1):

- Log each feature with the impression, as served. A counter read after the impression includes the row's own click, so it leaks the label.
- Cut the action list at the impression (C1.4.3.4).
- Train the other models only on data from before the ranker's training cutoff (C1.4.1).

**Not in C1:**

- the user's spend amounts over a window;
- the advertiser's average order value and spread as features (C1 computes the average for the label);
- sale periods and paydays;
- for an ad that sells one product, the product price / the advertiser's average order value, which is close to the label itself.

### 3.2 Encoding skewed spend features

**Ask:** How would you encode spend data, which is skewed and has a high variance, as features? Think of log transforms, bucketing and percentile features.

#### Reference for a deep dive

Make the amounts relative, give the model more than one encoding of each, and store every constant with the model.

1. **Relative spend, two ways.**
   - **The user's usual multiplier.** Divide each past order by its advertiser's average order value, then average over the user's orders.
     - Example: $30 at a shop that averages $20, and $150 at a shop that averages $100. Both multipliers are 1.5, so the user's is 1.5. In dollars, the user's average order is $90, which mixes the two shops.
     - This is the label's quantity, taken from past orders (C1.3.2). It depends only on the user, so the user tower can read it (C1.4.1).
   - **The user against this advertiser:** the user's average order value / this advertiser's average order value.
     - A user who spends $30 per order, at a shop that averages $300, gets 0.1.
     - This is C1's "price against the user's usual range" at the level of the advertiser (C1.4.1, group 3b).
     - It needs the ad, so only the ranker reads it. In the InterFormer ranker, the mixed tower reads it (C1.6.4.1).
   - **Keep the dollar amounts too:** the spend and the order count over 14 and 30 days, in one currency (C1.3.2).
2. **Scale: log, then standardize** (C1.4.3.2).
   - Use ln(x + 1), so a spend of 0 stays 0. Then $10, $100, $1,000 and $10,000 become 2.4, 4.6, 6.9 and 9.2.
   - Then subtract the training mean, and divide by the training standard deviation.
3. **Buckets** (C1.4.3.2).
   - Put the boundaries at training quantiles, and read one embedding row per bucket. Each range then gets an effect of its own, which can rise and then fall.
   - **Zeros break quantile buckets.** If more than 90% of users have 0, every boundary from the 10th to the 90th percentile is 0. The ten buckets then become two: zero and above zero.
   - So give 0 a bucket of its own, and set the quantiles over the users who spent.
4. **Percentile, and how many encodings to feed.**
   - A percentile is the share of training users with a lower value, from 0 to 1.
     - It is bounded, so one very large value cannot stretch it.
     - Computed per market, it compares a user with others in the same market, where prices differ.
     - Its cost: it loses the distances in the tail. $10,000 and $100,000 both read near 1.0 when almost no user spends more.
   - C1 feeds the bucket embedding together with the scaled value, which keeps the resolution inside each bucket (C1.4.3.2).
   - A percentile keeps the same order as the log value, so it adds little once those two are in. Keep it only if the validation data shows a gain.
5. **Missing values and users with few orders.**
   - Missing is not zero (C1.4.3.2). A new user has no history: fill in the training median and add a 0/1 "missing" indicator. A user with history but no orders has a real 0.
   - Pull a user's multiplier toward the average, as C1 does for rates (C1.4.2) and for the advertiser's average (C1.3.2): (sum of multipliers + k x 1) / (orders + k).
     - The prior is 1, because the average multiplier is 1 (C1.2.3).
     - With k = 5 pseudo-orders (assumed), one order with a multiplier of 5 reads (5 + 5) / (1 + 5) = 1.67.
6. **Training equals serving, with no leak.**
   - Store the means, the standard deviations, the boundaries, the percentile tables and the defaults with the model, and use the same ones at serving. If they are recomputed at serving, the same spend gives a different input, with no error (C1.4.3.2).
   - Compute each spend feature as of the impression, and log it as served (C1.3.1, C1.4.2). A spend recomputed later includes the order this impression led to, which is the value label itself.
7. **Data quality.**
   - **C1's checks** (C1.3.2, C1.4.3.2, C1.5.3.2, C1.9.1):
     - filters on order values: placeholders, missing, zero or negative values, and unknown currencies;
     - each bucket's share of rows at serving, because drift collects rows in an end bucket;
     - each feature's PSI against the training window, every hour.
   - **A test per advertiser.** If its 10th percentile is above a reference 99th percentile, at least 90% of its orders fall in the reference's top 1%. A wrong currency or a unit change does this, and C1 says such values can pass its filters (C1.6.3.3).
   - **Pick the reference with care.** First, the advertiser's own last 28 days: a real shop's orders do not all jump at once. For a new advertiser, its category in its region. Against its whole region, a seller of expensive goods fails the test with real orders.
   - **When it fires,** hold that advertiser's values out of the features and the labels, and alert. Clipping each value cannot fix a source whose values are all wrong.
   - **What the error breaks.** The ratios become right again only once all 28 days of the advertiser's average are in the new unit. Until then, new orders are divided by an average made mostly of old ones, so the labels read too high. The dollar sums are wrong from the first day, and so is the value campaign's max bid, average order value / R (C1.7.2).

**Not in C1:**

- percentile features, and normalizing per market;
- the user's spend features, and the user's usual multiplier;
- a bucket of its own for 0;
- pulling a user's average toward a prior;
- the data checks per advertiser, and holding an advertiser's values out.

### 3.3 Time and recency

**Ask:** How can temporal features or recency metrics help model spend? Recent activity and trends can show how likely a purchase is, and how large.

#### Reference for a deep dive

The value per impression is paced bid x eCVR x m (C1.2.3). Time features help both of its predicted parts: eCVR (does the user buy now?) and m (how much?).

1. **Windows matched to each event's rate.**
   - **Frequent events,** over 1 hour, 24 hours and 7 days: the user's impressions and clicks (C1.4.2). These show whether the user is shopping now.
   - **Purchases, over long windows:** the order count and the spend over 28 days and longer, and the days since the last order (C1.4.1, group 1c).
     - A daily user converts after an ad about once every 100 days (C1.6.4.1). So a 7-day purchase count holds 7 / 100 = 0.07 conversions on average, and it is nearly always 0.
     - The days since the last order has a value for every user who ever bought.
     - The value head also reads the user's usual multiplier from 3.2 over the same windows.
   - **A time-decayed count** gives one number in place of many windows: each event counts less as it ages (C1.4.2).
     - With a 24-hour half-life, an event 24 hours old counts 0.5, and one 48 hours old counts 0.25.
     - A short and a long half-life give a fast version and a slow one.
2. **Trend ratios.**
   - Divide the short window's rate by the long window's rate, both per day. A steady user reads 1, and a user who is speeding up reads more than 1 (C1.4.2).
     - Example: $70 in 7 days and $120 in 28 days. Per day, that is $10 against $4.29, a ratio of 2.3.
     - As raw sums, 7-day spend / 28-day spend is at most 1, because the long window contains the short one.
   - Smooth both windows before dividing, as C1 does so that a new ad's first clicks do not read as a trend (C1.4.2).
   - A user with no purchase in either window has a ratio of 0 / 0. Fill in the default, and add a "missing" indicator (C1.4.3.2).
   - Purchase ratios stay noisy, so compute the trend on clicks as well: the 1-hour rate / the 24-hour rate (C1.4.2).
3. **Fresh values, with no leak** (C1.4.2).
   - The streaming job brings the last hour into the ranker. A daily batch job would miss a sale that started this morning.
   - Apply the decay up to the request time. Otherwise, a user who stopped buying keeps the count from their last order.
   - Each feature window ends at the impression and looks back. The label window starts there and looks forward. Log each value as served.
4. **The calendar** (C1.4.1, group 4a).
   - The hour, the day of week, and the weekend and holiday flags of the user's market.
   - A sale that comes back every year is not drift once a time feature lets the model learn it from past years (C1.5.3.2). The short windows catch what is new this year.
   - **A sale changes the value label too.** A shop's orders are divided by an average over 28 days of full prices. When discounts make orders smaller, their multipliers read lower.
   - So the value head needs to know that the shop's prices changed. One feature does this: the advertiser's average order value over the last 24 hours / its average over 28 days, both from orders before the impression.
5. **The event lists, in the InterFormer ranker** (C1.6.4.1).
   - The user tower reads four lists, with the last 100 events in each: ad clicks, conversions, likes and views. The DCNv2 baseline reads none.
   - Each event's token holds the item and the time since the event, so the lists keep how recent each event is.
   - The counts say how often and how much. The lists say which items, and in what order.
   - **The conversions list is short:** about 4 events a year for a daily user. So the counts and the days since the last order still hold most of the purchase history.
   - **The tokens hold no order value.** For the value head, add each order's multiplier, in buckets, to its conversion token.
6. **Which model reads which feature** (C1.4.1).
   - Features of the user alone, including the lists, go into the user tower.
   - Features of the user and this advertiser together are computed per candidate, so only the ranker reads them. Examples: the user's past conversions with this advertiser, and the time since the user last saw this ad (group 3a).

**Not in C1:**

- the spend over windows, and a spend trend ratio;
- the advertiser's recent average order value against its 28-day average;
- the order value in each conversion token.

### 3.4 Advertiser scale and business type

**Ask:** How would you add features for the different advertiser scales and business models? Think of advertiser identity, business-model flags, and normalization within advertiser groups.

#### Reference for a deep dive

Advertisers differ in size and in how they sell. Where an advertiser has history, the features give its identity. Where it has none, they give its group. Scale features tell the two cases apart.

1. **Identity, where there is history** (C1.4.1, C1.4.3.1).
   - The advertiser ID is an embedding of 64 numbers.
   - An advertiser seen a minimum number of times in training gets its own row. Rarer ones share the out-of-vocabulary row, which learns what a rare advertiser predicts on average. A new advertiser reads that row until a retrain.
   - Use a vocabulary. Hashing would give a new advertiser another advertiser's trained row.
   - Add the graph embedding of the advertiser's account (C1.4.1, group 2b).
2. **Features that need no history,** for small and new advertisers (C1.4.2, C1.5.2.1).
   - The category, the account age, the content of its ads and, for a product, its price.
   - Its rates, smoothed toward its category's rates. A new advertiser starts at the category's rates, and its average order value at its category's average in its market (C1.3.2).
   - For a new shop, the product price shows its price level.
3. **Scale** (C1.4.2).
   - The advertiser's impressions, clicks and conversions over 1 hour, 24 hours and 7 days, logged and standardized (C1.4.3.2). Add its orders over 28 days.
   - These let the model tell an advertiser whose ID row and rates rest on many rows from one whose rest on few.
4. **How it sells.**
   - The vertical is C1's advertiser category (C1.4.1, group 2b). The campaign's attribution window is a campaign feature (group 2a).
   - The conversion event: a one-off order, a subscription, or an in-app purchase.
   - The order profile from 2.3: the spread of the order values and the share of repeat buyers. A subscription shows a narrow spread, so its multipliers stay near 1.
5. **Normalization within the advertiser and its group** (C1.3.2).
   - **The label** is the order value / the advertiser's average. Each advertiser's multipliers then average 1, so the features explain only the user's part (C1.2.3).
   - **A small advertiser's average rests on few orders.** With a plain mean, one large order can double it. So the average is smoothed toward its group, the category in its market: average = (sum of its orders + k x the group's average) / (its number of orders + k), with k = 50 pseudo-orders (assumed).
     - Example: the group's average is $80. A shop whose 3 orders total $600 gets (600 + 4,000) / 53 = $87. One more order of $1,000 moves it to 5,600 / 54 = $104. With a plain mean, it would go from $200 to $400.
     - As orders come in, its own mean takes over, so no label jumps on the day it reaches a fixed number of orders.
   - **The same average at serving.** The max bid is the average / R, and the multiplier is the order value / the average. So the average cancels in their product, and the value per impression follows the expected order, whichever average is used (C1.3.2, C1.7.2).
   - **Features within groups:** the advertiser's CVR / its category's CVR, and its average order value / its group's.
6. **Scale in the checks** (C1.5.2.1, C1.6.3.4, C1.8.1).
   - If a few large advertisers give most rows, the model fits them best.
   - So check the multiplier's calibration per advertiser segment, and correct it per leg and per segment. Report new advertisers as a group of their own.

**Not in C1:**

- the business-model features: the event type, the spread and the repeat share;
- the 28-day order count as a scale feature;
- the features normalized within groups.

## 4. Modeling

**The core.** A complete answer says, in a few sentences:

- A multi-task ranker: the DCNv2 ranker as the baseline, with a shared body and one head per prediction. Production often splits it into three focused models: a CTR model, a CVR model and a value model (C1.6.3.5).
- The value head trains with Huber on log m, on converted rows only, and its output is corrected to the mean (C1.6.3.3, C1.6.3.4).
- Calibration of every served head on live traffic, m included, because the auction multiplies each prediction by money (C1.5.4.2).

**The drawing.** The candidate draws the ranker, from the features to the heads. With three focused models, one of them is enough. Details to ask about, one at a time:

- how an ID and a count get into the network, and how many numbers go in;
- what one cross layer computes, and what the deep network beside it adds;
- where the two networks meet, and what one head looks like;
- why a value head ends differently from the other heads;
- where the user's last actions enter;
- which parts run once per request, and which ones run for every ad;
- how large the model is, and which part holds the most weights.

### 4.1 The model, sparsity and skew

**Ask:** What type of model would you use? Draw it on the board. And how would you handle data sparsity and skew?

**Interviewer note.** Expect deep neural networks with suitable losses. Do not prompt for gradient-boosted trees or other older methods. Push on regularization and robust training.

#### Reference for a deep dive

A deep multi-task network: the DCNv2 ranker as the baseline, then the InterFormer ranker. Sparsity is handled by the shared body and the masks, and skew by the label and the loss. Overfitting is held down by weight decay, one pass over the data, and the ID vocabulary.

**The drawing** of the baseline (C1.6.3.2; the sizes are assumed). It runs once per ad:

```
  user         ad         user x ad         context
    |           |             |                |
    +-----------+-----+-------+----------------+
                      |
               x_0: 300 numbers
                      |
          +-----------+-----------+
          |                       |
    cross network            deep network
    2 layers, rank 75        1,024 -> 512 -> 256 -> 128
          |                       |
     300 numbers             128 numbers
          |                       |
          +-----------+-----------+
                      |
             joined: 428 numbers
                      |
       nine heads, one linear layer each:
         CTR                                        sigmoid
         POST_CLICK_CVR: day 1, days 2 to 7         sigmoid
         POST_IMPRESSION_CVR: day 1, days 2 to 7    sigmoid
         value multiplier m: day 1, days 2 to 7     exp
         long dwell, hide (auxiliary)               sigmoid
```

| Detail | A good answer |
|---|---|
| how an ID gets in | It picks one row of a learned table: 64 numbers for an ad, 12 for the hour. A rare or new ad reads a shared row (C1.4.3.1). |
| how a count gets in | As one number, after a log and standardizing (C1.4.3.2). |
| one cross layer | It mixes its input into 300 weighted sums, multiplies them entry by entry with x_0, and adds its input back. Each layer multiplies by x_0 once more, so 2 layers reach products of 3 features. Its weights go from 300 to 75 numbers and back, which halves them. |
| the deep network | It learns the patterns that are not products. It starts wide, to find many of them, and narrows, to keep the useful ones. |
| one head | One linear layer on the 428 numbers: 428 weights and 1 bias. A sigmoid turns its output into a probability. |
| a value head | It ends in exp, because m is positive and can be above 1. It trains on log m, so an output of 0 gives 1, and +3 gives about 20. |
| the user's last actions | The baseline reads only counts and rates of them. The InterFormer ranker adds a user tower that reads four lists of 100 events. It gives 128 of the 300 numbers, and the cross network then has 8 layers (C1.6.4.1). |
| how often each part runs | Everything runs once per ad, so 100 times per request. In the InterFormer ranker the user tower runs once, and the rest 100 times. |
| the size | About 1.09 million weights outside the ID tables: 997,000 in the deep network, 91,000 in the cross layers and 4,000 in the heads. The ID tables are far larger: 5 million ads x 64 numbers are up to 320 million. |

1. **The model** (C1.6.3.1, C1.6.4.1).
   - **Baseline:** DCNv2, with 2 cross layers and a deep network of 4 layers. It reads every feature group except the sequence features.
   - **The cheap test:** join the mean of each list's tokens to the input. If the validation log loss goes down, the lists hold signal.
   - **The upgrade, the InterFormer ranker:**
     - The user tower runs once per request. It turns the 32 user rows and the four lists of 100 events into one user embedding of 128 numbers.
     - The mixed tower runs once per ad: a DCNv2 with 8 cross layers. Its input is the user embedding joined with the ad's item, interaction and context features, 300 numbers.
     - Nine heads: CTR; POST_CLICK_CVR, POST_IMPRESSION_CVR and the value multiplier, one of each per leg; and two auxiliary heads, long dwell and hide, which are never served (C1.6.3.3).
     - Serving calibrates each served head and blends the rates into eCVR. The auction reads eCVR and m (C1.5.4.2).
   - **The value heads** predict the log of the multiplier, and exp undoes the log at serving (C1.6.3.3).
2. **Sparsity** (details in 2.1).
   - The value heads share the body with heads that have far more labels: 10 million clicks a day, against at most 500,000 value rows (C1.2.4, C1.6.3.1).
   - Each loss is masked to its own rows and averaged over them, and MetaBalance balances the heads' gradients (C1.6.3.3).
   - Downsampling the non-clicks puts more conversions in each batch (C1.5.4.1).
3. **Skew** (details in 2.2 and 4.2): clip the label, train on its log with Huber, and correct it to the mean after the head (C1.3.2, C1.6.3.3, C1.6.3.4).
4. **Regularization** (C1.6.3.2, C1.6.3.3).
   - **Dense layers:** AdamW with weight decay 0.001, and no L2 term in the loss.
   - **Embedding tables:** row-wise Adagrad, with no weight decay. A row that is absent from a batch does not move.
     - With dense AdamW, an unseen row would shrink to 0.90 of its size after 100,000 steps.
     - The rarest IDs, such as new ads, are absent most often.
   - **Rare IDs** share the out-of-vocabulary row, so no ID gets a row trained on only a few examples (C1.4.3.1).
   - **One pass per daily retrain.** A second pass overfits the ID rows, because each row sees the same few examples again. Measure the validation loss after each pass.
   - **When the training loss is far below the validation loss:** raise the weight decay to 0.01 to 0.05 on the dense layers, add dropout of 0.2, or narrow the first layer from 1,024 to 512.
   - **The shared body:** the frequent labels keep the value heads from fitting their few rows (C1.6.3.1).
5. **Robust training.**
   - **Huber's gradient** is at most delta, so one wrong order cannot move the model far (C1.6.3.3).
   - **The learning rate** warms up, then follows a cosine decay over the pass (C1.6.3.3).
   - **BatchNorm** after each ReLU keeps each layer's outputs in a stable range, so a larger learning rate is safe (C1.6.3.2).
   - **Inputs:** log, then standardize, so that no feature dominates the gradients (C1.4.3.2).
   - **Bad labels:** the filters drop placeholders, missing, zero and negative values, and unknown currencies before training (C1.3.2).

**Not in C1:** gradient clipping.

### 4.2 A loss for outliers and skew

**Ask:** How would you design the loss to handle outliers and skewed data? Think of Huber loss, quantile loss, or weighted losses that reduce the effect of outliers.

#### Reference for a deep dive

The value heads train with Huber on the log of the clipped multiplier, on converted rows only. A correction after the head brings the prediction back to the mean (C1.6.3.3, C1.6.3.4).

1. **Three layers against outliers.**
   - **Clip** the multiplier to 0.05 to 20, so one very large order cannot dominate the loss (C1.3.2).
   - **Take the log,** so the error is relative. A 2x miss costs 0.69 on a large order and on a small one (C1.6.3.3).
   - **Huber:** squared for small errors, linear for large ones (C1.6.3.3).
2. **Why Huber** (C1.6.3.3).
   - With MSE, an error of 4 pulls 20 times as hard as an error of 0.2.
   - With Huber and delta = 1, it pulls only 5 times as hard. Near 0, Huber is smooth like MSE, so it converges well.
   - MAE has the same gradient for every error and no derivative at 0, so it does not settle near the optimum.
   - Outliers remain after the clip and the log. log(m) runs from -3 to +3, so a residual can reach 6. A test order or a wrong currency can pass the filters.
3. **Set delta where the normal errors end** (C1.6.3.3).
   - Read the residuals of a first model on held-out rows, and put delta where the tail starts. Then compare 0.5, 1 and 2.
   - On the log, delta = 1 counts a miss of more than a factor of e, about 2.7, as an outlier.
4. **Correct the bias** (C1.6.3.3, C1.6.3.4).
   - A fit on the log predicts below the mean.
     - Example: half of the orders are $10 and half are $90, against an average of $50.
     - The fit predicts sqrt(0.2 x 1.8) = 0.6, which is 40% low.
   - The correction is the mean observed multiplier / the mean predicted one: 1 / 0.6 = 1.67. It is applied per leg and per advertiser segment.
   - Without it, the value campaign's values are 40% too low, so it wins fewer auctions.
5. **Which rows count** (C1.6.3.3).
   - Only rows with a conversion and a value label that passed the filters. A label of 0 for "no order" would mix "no order" with "a small order".
   - The loss is averaged over its own rows, and its gradient is balanced against the other heads (see 4.3).
6. **The other losses named in the question.**
   - **A quantile loss** predicts a quantile, such as the median.
     - The auction needs the mean, because the value per impression is paced bid x eCVR x m, an expected value (C1.7.1).
     - For a right-skewed label, the median is below the mean, so it would undervalue every value campaign.
     - It suits the question of uncertainty better: the 10th and 90th percentiles give a range (see 4.4).
   - **Weighted losses.**
     - A weight that shrinks the large errors is what Huber already does, with one setting: delta.
     - A weight by order size would change the level, because the head would then predict a weighted mean.
     - C1's row weights do another job: they undo the downsampling (C1.6.3.3).

**Not in C1:** quantile loss, and weights by order size.

### 4.3 Several models or one multi-task model

**Ask:** Would you use multiple models or a multi-task approach? Why? For example, separate models for conversion and value, or a shared architecture with task-specific outputs.

#### Reference for a deep dive

Use three focused models, each multi-task: a CTR model, a CVR model and a value model. Each has a shared body, main heads that are served and calibrated, and auxiliary heads that only help the shared layers learn (C1.6.3.5).

1. **Why split** (C1.6.3.5, C1.6.3.1).
   - The seesaw: the heads of one model share its layers, so a change that helps one head can hurt another. No set of task weights makes every head its best at once.
   - C1's rule: start with one body. Split a head off when it still loses to its single-task model even with MMoE or PLE, or when it needs its own retraining pace or its own release.
   - In one model, every head retrains on one schedule and ships in one release. A change aimed at the value heads still needs all nine heads checked before it ships.
2. **What each model holds** (C1.6.3.5).
   - **The CTR model:** main head CTR; auxiliary heads long dwell and hide.
   - **The CVR model:** main heads POST_CLICK_CVR and POST_IMPRESSION_CVR, one of each per leg; auxiliary heads CTR, long dwell and hide.
   - **The value model:** main heads the value multiplier, one per leg; auxiliary heads CTR, both kinds of CVR, long dwell and hide.
   - Each model stays multi-task, because the auxiliary heads give the shared layers denser signals. The CVR and value models borrow from the click labels: 10 million a day, against 500,000 conversions and at most 500,000 value rows (C1.2.4). An auxiliary head may be less accurate, because it is never served.
3. **What serving reads** (C1.6.3.5, C1.2.3).
   - eCVR takes CTR from the CTR model and both kinds of CVR from the CVR model. m comes from the value model.
   - The auxiliary copies, such as the CTR head of the CVR model, are never served: their task weights were set to help the main heads, and they are not calibrated.
4. **How each model balances its heads: MetaBalance toward the main head** (C1.6.3.3, C1.6.3.5). The auxiliary heads only help, so their gradients should not be larger than the main head's. The sizes differ by loss (Huber on a log, BCE) and by label rate, and they change during training. So the scales are computed again at every step:
   1. Measure each head's gradient size on the shared layers, as a running average.
   2. Take the main head's size as the target. With several main heads, such as one per leg, pick one of them at random at each step.
   3. raw = target size / this head's size.
   4. Relax it with r = 0.3: applied = 1 + 0.3 x (raw - 1).

   An auxiliary head at 4 times the target goes to 3.1 times. With r = 1, every head would get the target's size. With r = 0, nothing would change.
5. **The coupling between the models** (C1.2.3, C1.5.1.3, C1.5.4.2, C1.6.3.5).
   - The value per impression is paced bid x eCVR x m, summed over the two legs. eCVR reads the CTR model and the CVR model, and m reads the value model.
   - A value release changes only m, so the volume campaigns do not move.
   - A CTR or CVR release changes eCVR, and with it the value of every campaign. So after either, check eCVR's calibration ratio per segment, and the value calibration ratio too (C1.8.1). The new model needs its own calibrators, and those of the other two models stay.
   - The models must split the legs at the same point. The day-1 eCVR multiplies the day-1 m, and the days 2-7 eCVR multiplies the days 2-7 m.
6. **What three models cost** (C1.6.3.1, C1.6.3.5).
   - One model gives all nine predictions in one forward pass per ad, within the ranker's 1 ms per ad. It needs one training job, one registry entry and one set of monitors.
   - Three models need three of each: about three times the compute, and each trains its own auxiliary heads. They can run side by side, so the latency grows less.
   - The value model is needed only for ads of value campaigns, because the auction never reads a multiplier for a volume campaign's ads (C1.3.2).
7. **Conflicts inside a model** (C1.6.3.1).
   - **Negative transfer:** one head's gradients pull the shared layers away from what another head needs, so that head loses accuracy.
   - **The check:** the head does worse than its single-task model, which is the same body trained for that head alone. For the value head, compare the held-out loss.
   - **The fixes:** tune the task weights, or replace the shared top with MMoE or PLE. These give each head its own mix of expert networks.

**Not in C1:** serving the value model only for the ads of value campaigns.

### 4.4 Uncertainty in the value

**Ask:** How would you model the uncertainty or variance in the measured spend? Think of probabilistic models, or heteroscedastic regression that predicts the variance beside the mean.

**Interviewer note.** Low priority: production predicts only the mean. Ask this only if time remains. Accept a short answer, and do not push.

#### Reference for a deep dive

- Serve the mean, because the auction reads an expected value: paced bid x eCVR x m (C1.7.1).
- Handle the uncertainty without a variance head:
  - pull small samples toward a prior: smoothed rates (C1.4.2), and the smoothed average order value (C1.3.2);
  - limit outliers with the clip and Huber (C1.3.2, C1.6.3.3);
  - check the level per advertiser segment and per decile of the predictions, and correct it per leg and per segment (C1.6.3.4, C1.8.1);
  - give new ads exploration traffic, because their predictions are the least certain (C1.5.2.1).

**Not in C1:** a head that predicts the variance beside the mean (heteroscedastic regression).

## 5. Evaluation

**The core.** A complete answer says, in a few sentences:

- Offline: NE for the probability heads, and for the value heads their held-out loss and their calibration ratio per segment (C1.8.1).
- Online: an A/B test in which revenue per user decides, and the advertiser, user and system metrics can each block the launch (C1.8.1).
- After launch: calibration per segment, feature coverage and drift (C1.9.1), with a staged rollout and rollback (C1.9.3).

### 5.1 Offline metrics

**Ask:** Which offline metrics would show how accurately the model predicts user spend? Think of RMSE, MAE, normalized metrics, or distribution metrics such as the KL divergence.

#### Reference for a deep dive

Score the value heads on three things: the error on the log, the level, and the order of the predictions. Compute all three on the normalized label, per leg, on held-out days.

1. **Why the normalized label.** In dollars, the advertisers with the largest orders would dominate a metric, just as they would dominate the loss (C1.2.3). The multiplier puts every advertiser on one scale.
2. **Error, on the log of the multiplier.**
   - **The held-out Huber loss on log m,** which is the head's own loss (C1.6.3.3). A grid search scored on eCVR alone cannot see a worse value head, because eCVR does not read m.
   - **RMSE and MAE on log m.** On the log, a 2x miss costs the same on a large order and on a small one (C1.6.3.3).
   - **On m itself, RMSE mostly measures the largest orders.**
     - Example: one order with m = 20, predicted at 1, has an error of 19.
     - Next to 99 rows with errors of 0.5, that one order holds 361 / (361 + 24.75) = 94% of the squared error.
   - **Normalize like NE** (C1.8.1). Divide by the error of the best constant prediction.
     - On the multiplier, the constant is 1, because each advertiser's multipliers average 1 (C1.2.3). On the log, it is the mean of log m on the training rows.
     - A value below 1 means the model beats the baseline that puts every order at the advertiser's average.
   - **Why normalize.** A subscription advertiser's multipliers stay near 1, so even a constant has a small raw error there. The normalized error compares days, legs and segments, as NE does for rates.
3. **Level: calibration** (C1.6.3.4, C1.8.1).
   - Divide the mean predicted multiplier by the mean observed one, per leg and per advertiser segment. After the correction, this ratio stays near 1.
   - The log metrics cannot see the level. A head that fits the log well can still be 40% low on the mean (see 4.2).
   - The value calibration ratio per segment checks the product eCVR x m, which spans both models (C1.5.4.2).
   - Ship on calibration as well as on the error (C1.8.1).
4. **Order: per decile of the predictions** (C1.8.1).
   - Sort the rows by predicted multiplier into ten equal groups, the deciles. In each group, compare the mean predicted multiplier with the mean observed one.
   - The observed means should rise from the first decile to the tenth, so users with larger orders get larger multipliers. Each decile's ratio should be near 1.
5. **Which rows** (C1.5.3.1, C1.6.3.3).
   - Use only rows in the head's mask: a conversion, with a value label that passed the filters.
   - Split by time with a 7-day gap, and keep only test rows whose label window has closed.
6. **Distribution metrics, such as the KL divergence.**
   - A calibrated prediction of the mean is less spread out than the labels, because each label also holds noise that no feature predicts. So a model whose predictions matched the label distribution would have a larger error.
   - Use these metrics to compare the predictions between days or between model versions. C1 does this with PSI and the score distribution per head (C1.5.3.2, C1.9.1).

**Not in C1:** RMSE, MAE and their normalized forms for the value head (C1 uses the held-out Huber loss), and the KL divergence.

### 5.2 Validating with outliers and skew

**Ask:** How would you validate the model, given outliers and skewed data? Think of robust metrics, stratified evaluation and segment analysis.

#### Reference for a deep dive

Validate in four steps: robust metrics on the clipped label, several time folds to show how much the results move, groups by size, and segments read one at a time.

1. **Robust metrics.**
   - Score the label as training sees it: clipped to 0.05 to 20, after the same filters (C1.3.2).
   - The head's held-out Huber loss on log m grows only linearly for large errors, so one order cannot swing it (C1.6.3.3). Report MAE on log m beside it.
   - Do not trim the largest errors. Those orders are the ones a value campaign pays most for: an order with m = 10 is worth 10 average orders to it. Look at them as a group instead (point 3).
2. **Time folds** (C1.5.3.1).
   - Run a rolling backtest, each fold with the 7-day gap:
     - train on weeks 1-4, test on week 5;
     - train on weeks 1-5, test on week 6;
     - train on weeks 1-6, test on week 7.
   - Report the mean and the spread across folds. A result that holds in one fold describes only that period.
   - Within one fold, resample users with replacement and recompute the metric many times. The spread of the results gives an interval. Keep all of a user's rows together, because a big spender's rows move together.
3. **Groups by size.**
   - **By the prediction, for calibration.** Make ten groups by predicted multiplier. In each, compare the mean predicted multiplier with the mean observed one (C1.8.1).
   - **By the observed order, to see the tail.** The largest orders also hold noise that no feature predicts, so a good prediction of the mean sits below them. Their ratio is not expected to be 1. Use this group to see how much of the tail the model captures.
4. **Segments.** An overall number hides a broken segment (C1.8.2.1), and calibration can be right in total but wrong in every segment (C1.5.4.2).
   - the type of conversion, such as a web purchase or an app install (C1.5.4.2);
   - the surface, which is the app platform: the iOS app, the Android app or the web (C1.5.4.2);
   - the attribution window: a 1-day campaign reads the day-1 leg alone, so report each leg (C1.5.1.3);
   - the advertiser's size (see 3.4), and the advertiser segment (C1.8.1);
   - new users, new ads and new advertisers (C1.5.2.1);
   - users who opted out of personalization, who get fewer features (C1.4.1);
   - country and device (C1.5.3.2).
   - **Value campaigns on their own.** The value labels also come from volume campaigns, but the auction reads m only for value campaigns (C1.3.2). So their rows decide whether the model is ready.
   - **Read each segment against the whole, with its interval.** A small segment's metric swings the most.

**Not in C1:**

- trimmed metrics;
- an interval from resampling users;
- groups by the observed order;
- reporting value campaigns apart from the volume campaigns that send values.

### 5.3 The online A/B test

**Ask:** Which online A/B testing strategies would you use to measure the business impact? Think of traffic splits, incremental spend, conversion lift and long-term revenue, while watching for bias and instability.

#### Reference for a deep dive

Run a user-split test with split budgets for two weeks, and read three groups of metrics plus the system guardrails. Keep a long-term holdout for the slow effects.

1. **The split** (C1.8.3).
   - Randomize by user, and analyze per user: revenue per user per day.
   - **Shared budgets break a plain user split.**
     - Example: a campaign has a $100 daily budget, and users are split 50/50.
     - The new model wins more of its auctions. So the treatment arm spends $70 and the control arm $30, and the test reads +133%.
     - After launch, the budget still caps spend at $100. If the campaign always spent its full budget, its revenue does not change. If it spent $80 under the old model, the true gain is +25%.
   - **Budget split.** Split each campaign's budget by the arms' traffic shares, $50 and $50 here. Give each arm its own pacing multiplier, set from that arm's spend alone. The cost: a small budget split in two spends unevenly.
   - **Other designs, each with a cost:**
     - cluster by market: few units, so wide intervals;
     - switchback: the whole system alternates between the models in blocks of time, and effects carry over from one block to the next.
2. **The metrics, and who decides** (C1.8.1).
   - **Platform:** revenue per user per day must rise, with statistical significance. Also read revenue per 1,000 ad impressions, CTR and CVR.
   - **Advertisers:** for volume campaigns, cost per conversion, conversions delivered and share of budget spent; for value campaigns, the return on ad spend (C1.7.2), sales delivered and share of budget spent. None of them may get worse than in control.
   - **Users (guardrails):** session length, D7 retention, DAU, and hides and reports per 1,000 ad impressions must not get significantly worse.
   - **System (guardrails):** p99 latency and serving cost per request must stay within budget.
   - **Watch for overcharging.** A model can win revenue by raising prices. The advertiser metrics show it: cost per conversion rises, and for value campaigns the return on ad spend falls (C1.8.3).
3. **How long** (C1.8.1).
   - Two weeks, for three reasons. Users react to the change itself for about 5 days. Weekdays differ from weekends. And D7 retention needs 7 days.
   - Conversions arrive up to 7 days after the click (C1.5.1.3). So read the conversion and value metrics only after the last test day's windows have closed.
4. **The long-term holdout** (C1.7.4, C1.8.3).
   - Some effects take months. A higher ad load raises revenue at once, while retention falls over months.
   - Keep a small group on the old model for months. Name its two biases before trusting the sign of the result:
     - It shares content with the launched users, so it is partly treated. That makes the measured difference too small.
     - It shares advertisers' budgets. The launched users' extra spend uses budget the holdout would have used. That makes the revenue difference too large.
5. **Bias and instability during the test.**
   - **Calibration per arm.**
     - The new model has its own calibrators, because a calibrator is learned on the outputs of one model (C1.5.4.2).
     - Check that the calibration ratio is near 1 in both arms, for eCVR and for the value (C1.8.1). Otherwise the treatment arm can win auctions with predictions that are too high, and the test credits the model for them.
   - **Pacing.** Compare each arm's share of budget spent. If it differs between the arms, part of the revenue gap comes from pacing.
   - **Shared signals bias the other way.** An ad's click counters are computed from both arms, which makes the measured effect too small (C1.8.3).

**Not in C1:**

- a conversion lift study, which measures incremental spend. Attributed conversions include orders that would have happened anyway, so the study compares all orders of users who could see the campaign with those of users held out from it;
- waiting for the label windows to close before reading the test.

### 5.4 Monitoring bias and variance in production

**Ask:** How would you monitor for bias and variance issues after launch? Think of coverage, calibration of the predicted spend, drift, and disparities between segments over time.

#### Reference for a deep dive

Watch four things: the level (bias), the error and the spread (variance), the inputs (coverage and drift), and the segments over time. Then watch the business numbers.

1. **Bias: the level, as labels arrive** (C1.9.1).
   - **The live calibration of m** (C1.5.4.2). It takes the same steps as the conversion heads:
     - Opted-in users: a linear regression on the predicted m, the surface and the type of conversion, refit every 30 minutes. Its label is the reported multiplier.
     - Opted-out users: the reported value / the predicted value, per type of conversion, refit every hour. For example, 600 / 720 = 0.83, so an m of 1.5 becomes 1.25.
     - A watchdog then compares the predicted value with the reported one. It ignores 10%, and its correction is capped at 20%.
   - **The calibration ratio** of eCVR and of each head, per hour, surface and event. Alert when it is more than 20% away from 1.0 while AUC is stable: the watchdog is then at its cap (C1.5.4.2).
   - **The value calibration ratio** per surface and event, and the multiplier's mean predicted / mean observed per advertiser segment (C1.8.1). Alert when either stays far from 1.0, which points to the value heads or the reported order values.
   - **The watchdog's corrections.** A correction brings the ratio back near 1, so after it the ratio looks fine (C1.5.4.2). One that stays on for days shows a problem in the data or in the model.
   - **When each can be read:** clicks daily, the day-1 legs after 1 day, and the days 2-7 legs once their windows close.
   - **The early alarm:**
     - Predicted 7-day conversions / conversions seen in the first day should be 0.05 / 0.03 = 1.67.
     - A value far from 1.67 flags an eCVR error days before the window closes.
     - The day-1 multiplier's ratio can also be read after 1 day.
2. **Variance: the error and the spread.**
   - **The error** on recent days whose labels are complete, compared with the same model's first days of serving.
     - For the value heads, use the normalized error on log m (see 5.1). For the probability heads, use NE and AUC (C1.9.1).
     - A worse error with stable inputs means concept drift.
   - **The spread of the predictions:** the mean and percentiles of each head's scores. Alert when they shift while the inputs are stable (C1.9.1).
3. **Coverage** (C1.3.2, C1.9.1).
   - **Each feature's present share.** A sudden drop against its recent level means an upstream job broke.
   - **Served values against training values.** A difference means training-serving skew.
   - **Label volume per event type:** alert when clicks or conversions drop while impressions are flat.
   - **For the value heads:** the share of conversions with a value label that passed the filters, per advertiser. A drop means an advertiser stopped sending values, or sends a placeholder value.
4. **A sudden jump, against slow drift** (C1.5.3.2, C1.9.1).
   - **A sudden jump** usually comes from the platform's own pipeline. A feature job that sends default values keeps latency flat and lowers quality with no error. Fix the job, or roll back.
   - **Slow drift** shows in each feature's PSI against the training window, checked every hour. Find the kind of drift first:
     - PSI rises while accuracy is stable: the model already handles the new inputs. Keep watching, and retrain at the regular interval.
     - Accuracy falls while the inputs are stable: concept drift. Retrain on recent data.
     - The level moves, as in a holiday sale: base-rate drift. Correct the level from the live logs.
5. **Segments over time.**
   - New users, new ads and new advertisers are read on their own (C1.9.1). Add the advertiser segments (C1.8.1), region and device (C1.5.3.2), and the advertiser's size (see 3.4).
   - Track the share of impressions to new ads and new advertisers across retrains. If it falls, the feedback loop is giving them fewer impressions with each retrain (C1.9.1).
6. **Business** (C1.8.1, C1.9.1).
   - The spend rate against each campaign's plan, and the return on ad spend of value campaigns.
   - Revenue per 1,000 ad impressions: a drop of more than 2% starts a rollback.
   - Hides and reports per 1,000 ad impressions. They arrive seconds after the impression, so they move before revenue does.
7. **When an alert fires** (C1.9.1):
   1. Check system health and the ages of the model and index first, because a failed job is the cheapest cause to rule out.
   2. Then check feature coverage and the score distribution, to see whether the inputs or the model changed.
   3. Then search for the cause step by step (C1.8.2.2).

**Not in C1:**

- the normalized error on log m as a live check;
- the day-1 multiplier's ratio as an early alarm;
- the share of conversions with a value label, per advertiser;
- the advertiser's size as a monitored segment.

## References

From the collaborator's research. To be added.

## Topics cited

Every topic that a core or a reference cites, with its title on the page.

| Topic | Title |
|---|---|
| C1.2.1 | Business objectives |
| C1.2.3 | Model objective |
| C1.2.4 | Scale |
| C1.3.1 | Impression logs and the collection window |
| C1.3.2 | Labels and the heads they train |
| C1.4.1 | Feature groups |
| C1.4.2 | Keeping serving features real-time |
| C1.4.3.1 | Feature engineering by type: Categorical features: one-hot and embeddings |
| C1.4.3.2 | Feature engineering by type: Numeric features: scaling, buckets and missing values |
| C1.4.3.3 | Feature engineering by type: Text, image, video and audio: pretrained encoders |
| C1.4.3.4 | Feature engineering by type: Sequence features: turning a user's actions into a vector |
| C1.5.1.3 | Labels: missing and late: Delayed conversions |
| C1.5.2.1 | Features: new users and ads, and skew: Cold start |
| C1.5.3.1 | Time: later days and drift: Data leakage |
| C1.5.3.2 | Time: later days and drift: Drift |
| C1.5.4.1 | Probabilities: downsampling and calibration: Imbalanced labels: negative downsampling |
| C1.5.4.2 | Probabilities: downsampling and calibration: Calibration |
| C1.6.3.1 | The DCNv2 ranker: Overview |
| C1.6.3.2 | The DCNv2 ranker: Architecture |
| C1.6.3.3 | The DCNv2 ranker: Training |
| C1.6.3.4 | The DCNv2 ranker: Inference |
| C1.6.3.5 | The DCNv2 ranker: Focused models in production |
| C1.6.4.1 | The InterFormer ranker: Overview |
| C1.7.1 | Ranking and pricing |
| C1.7.2 | Value optimization and the value multiplier |
| C1.7.3 | Budget pacing |
| C1.7.4 | Ad load |
| C1.8.1 | Offline and online metrics |
| C1.8.2.1 | Evaluating each model: Two-tower retrieval |
| C1.8.2.2 | Evaluating each model: The DCNv2 ranker |
| C1.8.3 | A/B tests with shared budgets |
| C1.9.1 | Monitoring |
| C1.9.3 | Staged rollout and rollback |
