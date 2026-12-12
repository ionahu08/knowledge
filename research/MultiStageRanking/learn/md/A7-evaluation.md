# A7 Evaluation: offline and online

Every model in the funnel is scored on logged data before users see it, and that score can mislead. This section explains how a model is measured offline and why an offline gain can still fail with real users. It also explains how an A/B test decides what ships.

**How this section fits.** A1 named the training signals and the business goals. It showed that offline evaluation checks the labels, and only an A/B test checks the goals (See A1.2.2). A2 showed how logged data is biased, how it drifts, and how to split it without leakage (See A2.4, A2.5 and A2.6). A4 to A6 built the three stages (See A4, A5 and A6). Each stage reported its own numbers: recall for retrieval, AUC and nDCG for ranking, and diversity for re-ranking. This section answers one question: how do you know a new model is better, offline before launch and online with real users? Modules A7.1 to A7.7 cover offline evaluation. They explain why it can mislead and what the eval set can never contain. Then they cover the ranking, classification and calibration metrics, and the metric menu per stage. Last come the checks that make an offline number trustworthy. Modules A7.8 to A7.10 cover the online A/B test: its design, its validity checks, and the decision. Module A7.11 collects every reason an offline gain can vanish online into one checklist. A8 uses these results to release a model and to take it back (See A8.4). B2 holds the statistics that the A/B test needs (See B2).

## A7.1 Why offline good does not mean online good

A model is trained and scored on old data before any user sees it. This module asks why a good score there does not guarantee good results with real users. It opens the section, because every later module deals with one part of that gap. Topic A7.1.1 defines three settings: offline, online and production. Topic A7.1.2 sets the offline problem next to the online one, and sorts the gaps between them into three groups. Topics A7.1.3 and A7.1.4 list the reasons, and what offline evaluation can still answer. The full checklist, with a detector and a fix for each reason, comes at the end of the section (See A7.11.2).

**Builds on:** bias in logged data (See A2.4), drift (See A2.5), and splitting without leakage (See A2.6).

### A7.1.1 Offline, online, production: the terms

> NOTE: Not in the notes yet. Core A7.1 and the outline cover this topic (overview.html).

### A7.1.2 Two different problems


**The question.** How does the problem training solves differ from the one production faces? Why doesn't 0.93 AUC offline guarantee a CTR gain online?

AUC is the chance that the model scores a random clicked video above a random unclicked one. A random model gets 0.5.

> EXAMPLE: The same model, seen in two settings.
>
> | | Offline problem (what training solves) | Online problem (what production faces) | Reason it can fail |
> |---|---|---|---|
> | Given | 100M+ historical interactions | a real user and a live request | - |
> | Find | a model that predicts engagement on a held-out test set | the top 10 videos, served in 200-300ms | - |
> | **A. The offline test measures the wrong thing** | | | See A7.2.2 |
> | Which videos have labels | only the videos the old model showed | any video the new model picks | missing labels (selection bias) |
> | Position | hidden in the labels: the old top slots' clicks count as if the video earned them; the test treats every slot the same | strong position bias: slot 1 gets about 5 times the clicks of slot 10 | position bias |
> | Measured by | only the labels (click, watch>30s, engagement), scored with AUC, Precision@10, nDCG@10 | the same labels live, **plus the business goals: retention, DAU** | label is not the goal: offline never sees the goals |
> | **B. The world changes after the model ships** | | | See A2.4.2 |
> | Data over time | frozen log | today's choices become tomorrow's training data | feedback loop |
> | User preferences | assumed stable | change: action fans want educational videos when school starts | concept drift |
> | Feature values | the old mix of creators | new creators with different features | feature drift |
> | Positive rate | the rate in the training window | can change | base-rate drift |
> | Labels | already arrived | delayed: watch time takes 5-30 minutes | label delay |
> | **C. The training data was not like serving** | | | See A2.6.3 |
> | Which features exist | can include future data, such as a "trending score" from future clicks | only past data exists | feature leakage |
> | Which users | mostly urban users aged 20-30 | also rural users aged 50+ | sample vs population |
> | How a feature is computed | one pipeline, such as a nightly batch job | another pipeline, such as a real-time counter | training-serving skew |

<figure class="viz" id="viz-A7-1-2-two-problems">
<svg viewBox="0 0 720 262" role="img" aria-label="Offline problem: train and score on a log written by the old model. Online problem: the new model chooses, the user reacts, and the reactions become the next log">
<defs><marker id="arr-1-4-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker><marker id="arr-1-4-1b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>
<text x="4" y="20" font-size="14" font-weight="700" fill="var(--ink)">Offline problem: train and test on a recorded log</text>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="4" y="32" width="160" height="64" rx="8"/><rect x="192" y="32" width="140" height="64" rx="8"/><rect x="360" y="32" width="160" height="64" rx="8"/><rect x="548" y="32" width="168" height="64" rx="8"/>
<rect x="4" y="156" width="160" height="64" rx="8"/><rect x="192" y="156" width="140" height="64" rx="8"/><rect x="360" y="156" width="160" height="64" rx="8"/><rect x="548" y="156" width="168" height="64" rx="8"/>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="84" y="52">log of 100M+ past</text><text x="84" y="70">interactions, chosen</text><text x="84" y="88">by the old model</text>
<text x="262" y="52">train the new</text><text x="262" y="70">model on part</text><text x="262" y="88">of the log</text>
<text x="440" y="52">score it on the</text><text x="440" y="70">held-out part;</text><text x="440" y="88">no user sees it</text>
<text x="632" y="60">AUC, Precision@10,</text><text x="632" y="80">nDCG@10</text>
<text x="84" y="184">a real user</text><text x="84" y="202">sends a request</text>
<text x="262" y="176">the new model</text><text x="262" y="194">picks the top 10</text><text x="262" y="212">in 200-300ms</text>
<text x="440" y="176">the user reacts:</text><text x="440" y="194">click, watch,</text><text x="440" y="212">come back or not</text>
<text x="632" y="184">CTR, watch time,</text><text x="632" y="202">retention</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-1-4-1)"><path d="M166 64 H188"/><path d="M334 64 H356"/><path d="M522 64 H544"/><path d="M166 188 H188"/><path d="M334 188 H356"/><path d="M522 188 H544"/></g>
<path d="M440 156 C440 126, 84 126, 84 100" stroke="var(--c2)" stroke-width="2" fill="none" stroke-dasharray="6 4" marker-end="url(#arr-1-4-1b)"/>
<text x="300" y="118" font-size="13" fill="var(--c2)">reactions are written into the next log</text>
<text x="4" y="248" font-size="14" font-weight="700" fill="var(--ink)">Online problem: serve real users, who react to the new model</text>
</svg>
<figcaption>Top: offline, the new model is trained and scored on a log that the old model wrote. Bottom: online, users react to the new model's choices, and the dashed arrow marks the step that offline evaluation never tests.</figcaption>
</figure>

**Follow one model**

- The trainer fits the new model on a log of past impressions and scores it on a held-out part: say 0.93 AUC. The previous model chose every impression in that log.
- In production, the new model chooses what users see. Users now react to choices the log never had.
- Their reactions become the next log. Production creates data. Offline evaluation only replays it.

**The gaps fall into three groups.** The offline test measures the wrong thing (See A7.2.2). The world changes after the model ships (See A2.4.2). The training data was not like serving (See A2.6.3). A7.1.3 lists every reason in one table, with where each one is taught.

**So** an offline score is not an online result. The online effect is measured with an A/B test: users are split at random, the control group keeps the current model, the treatment group gets the new one, and real CTR, watch time and retention are compared, usually over 1-2 weeks (See A7.8).

#### Check yourself

1. A new model scores 0.93 AUC offline, against 0.91 for the current one. What did the offline number measure, and name three gaps between that test and production.
2. Who chose the impressions in the offline test log, and why does that matter for a new model?

<details><summary>Answers</summary>

1. How well the model predicts clicks on a held-out log that the previous model chose. Gaps: feedback loops against frozen data, position bias that the offline problem leaves out, delayed labels against complete ones. Selection bias and concept drift are two more.
2. The previous model chose every impression. So the log only shows how users reacted to the old model's choices. A new model that chooses differently is scored on reactions to videos it would not have shown.

</details>

*Source: core A7.1 (Offline Problem != Online Problem); core A7.1 (Terminology: Offline, Online, Production); core A7.8 (Why Online Testing is Required; Experiment Design); core A9.3 (Lesson 1: Offline Metrics Don't Guarantee Online Success); qa Q8, Q115.*

### A7.1.3 The reasons for the gap

**The question.** Which reasons make a good offline score fail online, and where is each one taught?

The reasons are taught where their cause lives. The training data and the world after shipping belong to data and labels, so groups B and C are taught in A2. The offline test itself belongs to evaluation, so group A is taught next, in A7.2. This table puts all of them on one page.

| Group | Reason | What happens | Example | Taught in |
|---|---|---|---|---|
| **A. The offline test measures the wrong thing** | Missing labels (selection bias) | only videos the old model showed have labels, so a new model's different picks count as misses | a model that copies the old one scores best offline | See A7.2.2 |
| | Position ignored | the logged clicks came from the old model's slots, and the test treats every slot the same | slot 1 gets about 5 times the clicks of slot 10 for the same video and user | See A2.4.1 |
| | Label is not the goal | offline scores the labels; the goals (DAU, retention) are checked only online | Treatment C: engagement +18.8%, DAU -0.5% | See A1.2.2 |
| | Global AUC instead of per-user AUC | global AUC compares rows of different users, so a model that learns only which users click more raises it; serving sorts one user's candidates at a time | a model that scores every row with its user's click rate: global AUC 0.67, per-user AUC 0.50 | core A7.4 only, not in the notes yet |
| **B. The world changes after the model ships** | Feedback loop | the model's picks become its next training data | offline AUC rises at every retrain while coverage falls | See A2.4.2 |
| | Concept drift | the same inputs now predict a different outcome | action fans want educational videos when school starts | See A2.4.2 |
| | Feature drift (input drift) | the inputs move away from the training window | a new mix of creators with different features | See A2.4.2 |
| | Base-rate drift | the positive rate changes; the order can stay right while the probabilities become wrong | clicks fall from 8.5% to 6% | See A2.4.2 |
| | Label delay | the label arrives after the model has served | watch time takes 5-30 minutes, engagement an hour or more | See A2.1.4 |
| **C. The training data was not like serving** | Feature leakage | a feature uses data from after the row's time | AUC 0.92 offline, 0.65 in production | See A2.6.3 |
| | Survivorship bias | training holds only videos that passed moderation and got views; production also serves new, unvetted ones | new videos score worse than the offline number suggests | core A7.11 only, not in the notes yet |
| | Sample vs population | the test set is dominated by one user group | mostly urban users aged 20-30, but production also serves rural users aged 50+ | See A2.6.3 |
| | Training-serving skew | the same feature is computed by two pipelines | a nightly batch job in training, a real-time counter at serving | See A2.6.3 |

**How to read it.**
- **The group tells you where to look for the fix.**
  - **Group A** needs an A/B test for most of its reasons, because no offline number can see them. One exception: global AUC vs per-user AUC is found offline, by reporting both.
  - **Group B** needs monitoring, then the fix for each kind. Concept and feature drift: retrain on recent data. Base-rate drift: recalibrate. Label delay: wait for complete labels. The feedback loop: exploration and coverage; retraining alone can make it worse, because each retrain learns more from the model's own picks.
  - **Group C** needs a change to the training data, because retraining on the same data repeats the mismatch. Skew and leakage are pipeline bugs, so fix the pipeline. Sample vs population is not a bug: the rows are computed correctly but cover different users, so report and fix by segment (See A7.11.2).
- **Detect and fix per reason** are in the checklist of A7.11.2, at the end of this section. That table is the diagnostic version of this one.
- **Two more groups start outside the model:** the rest of the system can absorb the gain, or the A/B test cannot see it (See A7.11.3).

**The rule.** When a model is better offline and not online, first name the group, then check the reasons in it. Each group points to a different fix, so a wrong group gives a fix that changes nothing.

#### Check yourself

1. A model gains offline and is flat online. Feature histograms match the training window, and logged serving features match the training values. Which groups and reasons are left?
2. A team retrains every day to fix a gap. For which reasons in the table does that help, and for which does it change nothing?

<details><summary>Answers</summary>

1. Group A (missing labels, position ignored, label is not the goal, global AUC instead of per-user AUC), the feedback loop, concept drift, base-rate drift and label delay. Feature drift is ruled out by the histograms. Training-serving skew is ruled out by the logged features. Leakage needs its own check: a feature can match at serving and still read the future in the training rows.
2. It helps concept drift, feature drift and, partly, base-rate drift (recalibration alone also fixes that). It changes nothing for group C, because the new model learns from the same mismatched or leaked data. It also changes nothing for group A, because the offline test still measures the wrong thing. For the feedback loop it can make things worse, because each retrain learns more from the model's own picks.

</details>

*Source: core A7.11 (Why Offline Gains Fail Online: The Full List; Two More Reasons Offline Gains Vanish Online); core A7.1 (Offline Problem != Online Problem); core A2.5 (Drift: Kinds and Detection); review R02 #30, #31, #36.*

### A7.1.4 What offline can answer, and what is central

> NOTE: Not in the notes yet. Core A7.1 and the outline cover this topic (overview.html).

#### What to remember

- Offline: predict the labels on a held-out log (AUC, Precision@10, nDCG@10). Online: serve 10 videos in 200-300ms to real users (CTR, watch time, retention). Only an A/B test measures the online effect.
- The previous model chose every impression in the offline log. So a new model is scored on users' reactions to the old model's choices.
- Production creates data, and offline evaluation only replays it. Users' reactions to the new model become the next log.
- The gaps fall into three groups. A: the offline test measures the wrong thing (missing labels, position, labels that are not the goal). B: the world changes after the model ships (feedback loop, concept drift, feature drift, base-rate drift, label delay). C: the training data was not like serving (feature leakage, sample vs population, training-serving skew).

## A7.2 The offline eval set and missing labels

Every offline metric is computed on a logged eval set. This module asks what goes into that set, what it can never contain, and what corrects for it. It comes after A7.1, because the first group of gaps there starts in the eval set: the offline test measures the wrong thing. Topic A7.2.1 covers three decisions made before any metric: what counts as relevant, which users, and exact or approximate scoring. Topic A7.2.2 shows the main limit. The log holds labels only for the videos the old model showed. Its clicks also carry the effect of each slot, and its labels are not the business goal. Topic A7.2.3 covers the remedies and where each one stops: accept the limit, weight rows with IPW, or pay for exploration traffic.

### A7.2.1 Three decisions before any metric

> NOTE: Not in the notes yet. Core A7.2 and the outline cover this topic (overview.html).

### A7.2.2 The missing-label problem


**The question.** Which reasons make the offline score itself misleading, even before anything changes in the world?

**1. Missing labels (selection bias)**

- **What it is:** the log only has labels for videos the old model showed (See A2.4.2). A new model's different picks have no label, so they count as misses.
- **Example:** a model can win offline and lose online. An illustrative case:

| Model | Offline nDCG | Online CTR | Why |
|---|---|---|---|
| A | 0.75 | -2% | copies the old ordering, so it looks good on the old log |
| B | 0.68 | +3% | shows new videos that have no labels in the log, so they count as misses offline |

- **Detect:** missing labels can't be seen directly, so look for three signs.
  1. **A popularity baseline scores close to the model.** The baseline recommends the most popular videos to everyone. Popular videos have the most labels, so the metric rewards them. *How to compare:* compute the same metric, such as nDCG@10, on the same held-out log for the baseline and for the model. *How to read:* if the model is only slightly above the baseline, or below it, the metric is mostly rewarding agreement with the log. The size of the gap can't tell you how much better the model is, so offline can't settle it.
  2. **Catalog coverage is low.** Coverage is the share of the catalog that appears in anyone's top-K. A model can score nDCG 0.72 with coverage 0.3%: it shows the same few videos to everyone, and the metric still calls it good.
  3. **The offline gain disappears in the A/B test.** This is the final sign.
- **Fix,** cheapest first:
  1. **Use offline only to catch obvious failures,** and let the A/B test judge gains.
  2. **Inverse propensity weighting (IPW):** weight each logged row by 1 / P(shown), so rarely shown videos count as much as often shown ones. It can't fix videos that were never shown (See A2.4.1).
  3. **Exploration traffic:** show random videos to a small slice of users, so every video can get labels. It costs some real clicks and watch time (See A2.4.2).
  - The full treatment, with the limits of IPW, belongs to A7.2.3 (See A7.2.3).
- **Watch out:** more rows don't fix it. A billion rows still only hold what the old model showed. The error is a bias, so it doesn't shrink (See A7.8.1).

> WEAK: These two are easy to confuse: noise and bias. Noise is random error, and it shrinks with more test rows. Bias is error in one direction, and more rows don't shrink it. Offline, the main risk is bias, so a statistically significant offline gain can still be wrong. Only an online test removes it.

**Same idea elsewhere.** Selection bias shows up wherever an earlier decision picks what gets observed:

| Domain | Has data for | Has no data for |
|---|---|---|
| Web search | results on page 1 | everything on page 2 and later |
| Ads | the ad that won the auction | conversions for the ads that lost |
| Credit scoring | approved loans and their repayment | repayment by rejected applicants |

**2. Position ignored**

Offline does have position bias. It is hidden in the labels, and the test does not know it is there. Step by step:

1. **The clicks in the log already carry the effect of position.** The old model put video X in slot 1. Video Y, just as good, sat in slot 10. Relative to slot 1, slot 10 gets about 0.2 of the clicks. So X got about 5 times as many clicks as Y. For the same video and user, that is a 5x spread (See A2.4.1). These clicks are the labels.
2. **The offline test treats a label as a property of the video.** It only asks: which videos does the new model put on top, and are their labels 1? It does not know that X would also lose clicks in slot 10. So it treats every slot the same.
3. **Result:** the old top videos carry clicks that their slots earned. A new model that copies the old order gets all those clicks credited to it, so its offline score is high.
4. **Online is different.** When the new model goes live, the videos it puts in slot 1 really get more clicks, and the videos in slot 10 really get fewer. The position effect really happens.

> FIXED: An earlier version gave absolute click rates: 50% in slot 1 and 10% in slot 10. Those rates cannot average to the product's 8.5% click rate, because 8.5% is the average over all slots. The 5x ratio between the slots is the point, and it stays.

- **Detect:** core has no separate detector. The 5x figure compares the same video and user at different positions.
- **Fix,** two options (See A2.4.1):
  1. **Inverse propensity weighting (IPW),** the same fix as for missing labels: each click is weighted by 1 / the chance it was seen.
  2. **Position as a training feature:** train with each impression's slot as a feature, then set the slot to the same value, such as 1, for every candidate at serving. The model learns how much of a click came from the slot, and the fixed value removes it from the order.
- **Watch out:** the weight needs the chance each video was shown, logged when it was shown. It cannot be recovered later.

**3. Label is not the goal**

- **What it is:** offline scores the labels (click, watch, engagement). The goals, such as DAU and retention, are checked only online.
- **Example:** Treatment C raised engagement by 18.8% while DAU fell by 0.5% (See A1.2.2).
- **Detect:** guardrail metrics in the A/B test.
- **Fix:** ship only if a primary metric improves and the guardrails hold. A falling guardrail sends the change to investigation (See A5.5.4).
- **Watch out:** "DAU rarely moves" is why DAU is a guardrail. It is not a reason to ignore a drop.

#### Check yourself

1. A teammate wants to make the offline result trustworthy by testing on ten times more logged rows. Does that work?
2. Why does a model that keeps the old ordering look good offline, for two different reasons in this group?

<details><summary>Answers</summary>

1. No. Ten times more rows from the same old model still have no labels for what it never showed. That is a bias, so more data doesn't shrink it. Only an online test removes it.
2. Missing labels: the old ordering's videos are the ones with labels, so its picks match the log. Position ignored: its videos sat in the old top slots, so the clicks those slots earned are credited to it.

</details>

*Source: core A7.11 (Why Offline Gains Fail Online: The Full List); core A7.2 (Why Offline Numbers Do Not Transfer: The Missing-Label Problem; Compare Against a Popularity Baseline); core A2.4 (Position Bias); core A5.5 (Treatment C; Why DAU and retention are guardrails); qa Q115; weakness 06 (offline significance addresses the wrong risk); review R02 #30, #36.*

### A7.2.3 Remedies: accept the ceiling, IPW, exploration

> NOTE: Not in the notes yet. Core A7.2 and the outline cover this topic (overview.html).

#### What to remember

- The log holds labels only for the videos the old model showed. A new model's different picks have no label, so they count as misses. Illustratively, Model A scores nDCG 0.75 offline and -2% CTR online, and Model B scores 0.68 and +3%.
- Missing labels cannot be seen directly. Three signs show them. A popularity baseline scores close to the model. Catalog coverage is low (nDCG 0.72 with coverage 0.3%). The offline gain disappears in the A/B test.
- The fixes, cheapest first: use offline only to catch obvious failures, weight rows by 1 / P(shown) with IPW, and pay for exploration traffic. IPW cannot fix videos that were never shown.
- Missing labels are a bias, so more rows do not shrink the error. A statistically significant offline gain can still be wrong.
- The log's clicks carry the effect of each slot: slot 1 gets about 5 times the clicks of slot 10. The offline test credits those clicks to the video, so a copy of the old order scores high.
- Offline scores the labels. The goals, such as DAU and retention, are checked only online, with guardrails: Treatment C raised engagement by 18.8% while DAU fell by 0.5%.

## A7.3 Ranking metrics

The eval set is now fixed. This module asks which metrics score a ranked list, what each one cannot see, and why every recall number must name its segment. It comes after A7.2, because each metric here is computed on that eval set and inherits its missing labels. Topic A7.3.1 sorts the metrics by what they read: the set, the order or the score values. Topic A7.3.2 starts with retrieval's metric, Recall@K. Retrieval must put the videos the user would engage with into its 100 candidates. No later stage can recover a video that retrieval missed (See A9.1.2). Topic A7.3.3 compares the two-tower model alone with all five sources blended, one user segment at a time. Topics A7.3.4 and A7.3.5 cover Precision@K, nDCG@K and MRR.

### A7.3.1 What each metric reads

> NOTE: Not in the notes yet. Core A7.3 and the outline cover this topic (overview.html).

### A7.3.2 Recall@K and reporting by segment


**The question.** Which metric measures retrieval? And why is one overall recall number not enough?

> EXAMPLE: One user in the eval set engaged with 4 videos in the test window. Those 4 are the relevant items for this user. Retrieval returns its 100 candidates for the user, and 3 of the 4 are among them. So Recall@100 for this user is 3 / 4 = 75%.

The metric follows from that example:

```
Recall@K = relevant items in the top K / all relevant items      K = 100 here
```

The eval set fixes what counts as relevant, such as a click or a watch of more than 30 seconds. A stricter label gives fewer relevant items per user (See A7.2.1).

**Evaluate the system that ships.** Production retrieval is the model plus the ANN index, and the index is approximate. Exact search scores every video and returns the model's true top 100. The index skips most of the catalog to stay inside its latency budget, so it misses some of those videos. Two numbers illustrate the gap: exact search gives Recall@100 = 65%, and the shipped index gives 61%. A team that evaluates with exact search expects 65%. Then it ships, sees 61%, and looks for a bug that does not exist. Exact search is also usually infeasible. 3 billion videos times a 100,000-user eval set is 3e14 scores.

**Two numbers called recall.** ANN recall is the share of the exact-search top 100 that the index returns for the same query vector. It measures only what the index loses (See A4.6.2). Recall@100 is the share of the user's relevant items among the 100 candidates. It measures the whole retrieval system against the videos users actually engaged with, so it includes the model's errors as well as the index's. The two can have similar values, but one cannot replace the other. So name which one every time.

**Segments.** Users are split into three segments by history depth: how many interactions they have.

| Segment | History | Share of traffic | Recall@100, all sources blended |
|---|---|---|---|
| Warm | 500+ interactions | about 20% | about 75% |
| Regular | 10-499 | about 70% | about 65% |
| New | fewer than 10 | about 10% | about 45% |
| Overall | | | about 65% |

The overall figure is weighted by traffic. 0.2 x 75 + 0.7 x 65 + 0.1 x 45 = 15 + 45.5 + 4.5 = 65.0. The plain mean of the three rows is 61.7, and it is wrong, because regular users carry 70% of the traffic. An overall figure can also never exceed its best segment. Two reasons follow for reporting every segment.

1. **An overall number can hide a broken segment.** A second system has 90% / 66% / 10%. Its overall recall is 0.2 x 90 + 0.7 x 66 + 0.1 x 10 = 18 + 46.2 + 1 = 65.2. Its new users get 10% recall, so its cold-start path is broken. The overall number cannot show it, because new users are a tenth of the traffic.
2. **A real gain in a small segment looks like noise.** A cold-start fix lifts new-user recall from 45% to 65%, a 20-point gain. The overall number changes by 0.10 x 20 = 2 points, from 65% to 67%. Week-to-week variation in recall is often 1-2 points. So the overall figure cannot tell the win apart from noise.

<figure class="viz" id="viz-A7-3-2-mix">
<div class="ctl"><button type="button" data-p="0">Typical: 75 / 65 / 45</button><button type="button" data-p="1">Broken cold path: 90 / 66 / 10</button><button type="button" data-p="2">New users improved: 75 / 65 / 65</button></div>
<div class="ctl"><span><label for="s4101w">Warm</label> <input type="range" id="s4101w" min="0" max="100" step="1" value="75"> <output id="o4101w"></output></span><span><label for="s4101r">Regular</label> <input type="range" id="s4101r" min="0" max="100" step="1" value="65"> <output id="o4101r"></output></span><span><label for="s4101n">New</label> <input type="range" id="s4101n" min="0" max="100" step="1" value="45"> <output id="o4101n"></output></span></div>
<svg viewBox="0 0 720 322" role="img" aria-label="Recall at 100 per user segment, drawn with width equal to the segment's share of traffic, and the traffic-weighted overall recall"></svg>
<figcaption>Bar width is the segment's share of traffic, and bar height is its Recall@100. The magenta line is the traffic-weighted overall recall. The broken cold-start path still reads 65.2% overall, and a 20-point gain for new users moves the line by 2 points.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-3-2-mix'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const sl=['w','r','n'].map(k=>f.querySelector('#s4101'+k)),out=['w','r','n'].map(k=>f.querySelector('#o4101'+k));
const share=[0.2,0.7,0.1],name=['warm','regular','new'],P=[[75,65,45],[90,66,10],[75,65,65]];
const X0=70,WD=560,Y0=262,SC=2;
const draw=()=>{const v=sl.map(s=>+s.value);out.forEach((o,i)=>{o.textContent=v[i]+'%'});
bs.forEach(b=>{b.setAttribute('aria-pressed',String(P[+b.dataset.p].every((x,i)=>x===v[i])))});
const ov=v.reduce((a,x,i)=>a+x*share[i],0),mean=(v[0]+v[1]+v[2])/3;
let s=`<text x="8" y="20" font-size="14" fill="var(--ink)">Overall = 0.2 x ${v[0]} + 0.7 x ${v[1]} + 0.1 x ${v[2]} = ${ov.toFixed(1)}%</text>`;
s+=`<text x="8" y="40" font-size="14" fill="var(--mute)">Plain mean of the three rows: ${mean.toFixed(1)}% (wrong: it ignores the traffic shares)</text>`;
[0,25,50,75,100].forEach(t=>{const y=Y0-t*SC;s+=`<line x1="${X0}" y1="${y}" x2="${X0+WD}" y2="${y}" stroke="var(--line)"/><text x="${X0-6}" y="${y+4}" text-anchor="end" font-size="13" fill="var(--mute)">${t}%</text>`});
let x=X0;v.forEach((r,i)=>{const w=WD*share[i],h=r*SC;
s+=`<rect x="${x+1}" y="${Y0-h}" width="${w-2}" height="${h}" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/>`;
s+=`<text x="${x+w/2}" y="${Y0+18}" text-anchor="middle" font-size="13" fill="var(--ink)">${name[i]}: ${r}%</text><text x="${x+w/2}" y="${Y0+34}" text-anchor="middle" font-size="13" fill="var(--mute)">${Math.round(share[i]*100)}% of traffic</text>`;x+=w});
const yo=Y0-ov*SC;
s+=`<line x1="${X0}" y1="${yo}" x2="${X0+WD}" y2="${yo}" stroke="var(--c2)" stroke-width="3"/><text x="${X0+WD+6}" y="${yo-3}" font-size="13" fill="var(--c2)">overall</text><text x="${X0+WD+6}" y="${yo+13}" font-size="13" fill="var(--c2)">${ov.toFixed(1)}%</text>`;
s+=`<text x="${X0}" y="${Y0+54}" font-size="13" fill="var(--mute)">Bar width = share of traffic. Bar height = Recall@100.</text>`;
svg.innerHTML=s};
bs.forEach(b=>b.addEventListener('click',()=>{P[+b.dataset.p].forEach((x,i)=>{sl[i].value=x});draw()}));
sl.forEach(s=>s.addEventListener('input',draw));draw()})();
</script>
</figure>

> WEAK: These two are easy to confuse: an overall number that hides a broken segment, and an overall number that hides a real gain. Both are reasons to report by segment, but they fit different situations. A team that shipped a cold-start fix and saw no change in the overall number has the second situation. The answer needs the arithmetic. New users are 10% of traffic, so a 20-point gain adds only 0.10 x 20 = 2 points overall. A conclusion that stops before that number is not yet supported.

**The rule.** Report "65% overall; 75 / 65 / 45 for warm / regular / new". Do not report a bare "recall is 65%". A bare number is ambiguous, and a warm-user 75% can be quoted as if it were the overall figure. Also say which split a number comes from. The split above is by history depth. The retrieval section used a split by what is cold: warm users, new users and new videos (See A4.7.1). In that split, new videos reach 30-40% with TTNN alone and 40-50% with all sources. The history-depth split is the one to quote per user segment.

**What goes wrong.** Each reason has a cost. A team that reads only the overall number can run a system whose new users get 10% recall, while the dashboard shows 65.2%. Another team can ship a fix that lifts new users by 20 points. The overall line moves by 2 points, inside the weekly variation, so the team concludes that the fix did nothing.

**Same pattern elsewhere.** A job site ships a change aimed at new graduates, who are 5% of its users. The overall application rate rises by 1 point. If nobody else changed, graduates rose by about 1 / 0.05 = 20 points. So the per-segment numbers are needed, to confirm that the gain sits in that segment and nothing else moved. Any average over a mixed population weights each group by its size. So a small group needs its own line in the report.

#### Check yourself

1. Walk through how the overall 65.0% is computed from 75 / 65 / 45. Why is 61.7% wrong?
2. A music app's new listeners are 8% of its traffic. A cold-start change lifts their Recall@100 from 30% to 55%. By how much does the overall number change? Would a dashboard with 1-2 points of weekly variation show it?
3. A dashboard says "recall 75%". Last quarter's report said "recall 65%". What do you ask before calling it a 10-point improvement?

<details><summary>Answers</summary>

1. Multiply each segment's recall by its share of traffic, then add. 0.2 x 75 = 15, 0.7 x 65 = 45.5 and 0.1 x 45 = 4.5, so the total is 65.0. The plain mean (75 + 65 + 45) / 3 = 61.7 gives each segment the same weight. But regular users are 70% of traffic and new users only 10%. So the plain mean gives new users too much weight and regular users too little.
2. The segment gains 25 points, and 0.08 x 25 = 2.0 points overall. That is inside the weekly variation of 1-2 points, so the overall number cannot show the gain. The per-segment table shows it.
3. Ask which segment and which split each number describes. 75% matches the warm-user figure, and 65% matches the overall one, so the two may not be comparable at all. Also ask whether both were measured on the system that ships, the model plus the ANN index.

</details>

*Source: core A7.2 (Building the Offline Eval Set; Core Metrics: Recall@K); core A7.3 (Coverage by User Segment); core A4.7 (Multiple Retrieval Sources); core A4.6 (Algorithm Selection: what "recall" means in this part); qa Q108, Q109, Q112; review R01 #18; weakness 06 (reasoning stops one step before the deciding number).*

### A7.3.3 Coverage by segment, TTNN alone vs blended


**The question.** How much do the other four sources add on top of the two-tower model, in each user segment?

> EXAMPLE: Recall@100 by segment, measured twice: with TTNN alone, and with all five sources blended.
>
> | Segment | History | TTNN alone | All five sources | Gain in points | Relative gain |
> |---|---|---|---|---|---|
> | Warm | 500+ | 70% | 75% | +5 | +7% |
> | Regular | 10-499 | 50% | 65% | +15 | +30% |
> | New | fewer than 10 | 15% | 45% | +30 | +200% |
> | Average | | 50% | 65% | +15 | +30% |

The relative gain divides the gain by the TTNN-alone value. For warm users it is 5 / 70 = 7%, and for new users it is 30 / 15 = 200%. Each segment gains a different amount, for a reason tied to its history:

1. Warm users have long histories. TTNN has a lot to read, so it alone reaches 70%. Item-CF finds many of the same videos as TTNN, so it adds little that is new (See A4.7.4). The other sources add 5 points.
2. Regular users have 10-499 interactions. TTNN has less history to read and reaches 50%. The other sources cover part of what TTNN misses, and they add 15 points.
3. New users have fewer than 10 interactions. TTNN's vector is close to one that millions of users share, so it reaches 15% (See A4.8.1). Content and popularity need no history, and item-CF works from the first watch on. Together they add 30 points, which triples recall.

<figure class="viz" id="viz-A7-3-3-segments">
<svg viewBox="0 0 720 252" role="img" aria-label="Recall at 100 by user segment, for the two-tower model alone and for all five sources blended">
<rect x="300" y="10" width="14" height="12" fill="var(--mute)" fill-opacity="0.45"/><text x="320" y="21" font-size="13" fill="var(--ink)">TTNN alone</text>
<rect x="420" y="10" width="14" height="12" fill="var(--c2)" fill-opacity="0.75"/><text x="440" y="21" font-size="13" fill="var(--ink)">all five sources</text>
<g font-size="14" fill="var(--ink)"><text x="8" y="62">warm (500+)</text><text x="8" y="116">regular (10-499)</text><text x="8" y="170">new (under 10)</text><text x="8" y="224">average</text></g>
<g fill="var(--mute)" fill-opacity="0.45"><rect x="150" y="40" width="280" height="16"/><rect x="150" y="94" width="200" height="16"/><rect x="150" y="148" width="60" height="16"/><rect x="150" y="202" width="200" height="16"/></g>
<g fill="var(--c2)" fill-opacity="0.75"><rect x="150" y="60" width="300" height="16"/><rect x="150" y="114" width="260" height="16"/><rect x="150" y="168" width="180" height="16"/><rect x="150" y="222" width="260" height="16"/></g>
<g font-size="13" fill="var(--ink)"><text x="436" y="53">70%</text><text x="456" y="73">75%</text><text x="356" y="107">50%</text><text x="416" y="127">65%</text><text x="216" y="161">15%</text><text x="336" y="181">45%</text><text x="356" y="215">50%</text><text x="416" y="235">65%</text></g>
<g font-size="13" fill="var(--ink)"><text x="560" y="63">+5 points (+7%)</text><text x="560" y="117">+15 points (+30%)</text><text x="560" y="171">+30 points (+200%)</text><text x="560" y="225">+15 points (+30%)</text></g>
</svg>
<figcaption>Recall@100 by user segment, for TTNN alone (grey) and all five sources blended (magenta). The blend adds 5 points for warm users and 30 points for new users.</figcaption>
</figure>

**The rule.** Multiple sources help new users most: +30 points, +200% relative. They add little for warm users. The blend does not improve TTNN itself. The other sources cover the users that TTNN has no history for. So adding sources beats tuning one model when cold users are a large share of traffic.

**Dashboard targets.** A daily dashboard tracks each segment against a target. Warm users: 75% or more. TTNN alone reaches 70%, so TTNN carries most of it, and blending supplies the last 5 points. Regular users: 65% or more, which needs multiple sources. Cold users: 45% or more, where multiple sources are critical.

**What goes wrong.** Reading only the average gain. The average rises from 50% to 65%, a 30% relative gain, and that looks like a moderate gain for everyone. In fact it is 5 points for warm users and a tripling for new users. A team that judges a new source on warm users alone sees at most 5 points, and so underrates it.

#### Check yourself

1. Walk through why new users gain 30 points from the blend, while warm users gain only 5.
2. A news app grows fast, so new readers are 30% of its traffic and warm readers 70%. TTNN alone reaches 60% for warm readers and 20% for new readers. With more sources, warm readers reach 65% and new readers 50%. How much does overall recall rise, and which segment supplies most of the rise?
3. In this system, average recall rises from about 50% to 65%. Which segment contributes most of that rise: the one with the largest gain per user, or another one? Show the arithmetic.

<details><summary>Answers</summary>

1. For warm users, TTNN has a long history to read and already reaches 70%. The other sources can add only what TTNN misses, and they add 5 points. For new users, TTNN's vector is close to one that millions share, so it reaches 15%. Content and popularity need no history, and item-CF works from the first watch. So they find videos that TTNN cannot, and recall rises from 15% to 45%.
2. Before: 0.7 x 60 + 0.3 x 20 = 42 + 6 = 48.0. After: 0.7 x 65 + 0.3 x 50 = 45.5 + 15 = 60.5. The rise is 12.5 points. Warm readers supply 0.7 x 5 = 3.5 points, and new readers supply 0.3 x 30 = 9.0 points. New readers supply most of it, because they gain the most and they are a large share of traffic.
3. TTNN alone, weighted by traffic: 0.2 x 70 + 0.7 x 50 + 0.1 x 15 = 14 + 35 + 1.5 = 50.5. Blended: 65.0. The rise is 14.5 points. Warm users supply 0.2 x 5 = 1.0, regular users 0.7 x 15 = 10.5, and new users 0.1 x 30 = 3.0. Regular users supply most of the rise, because they are 70% of traffic. New users gain the most per user but are only 10% of traffic. This is the same arithmetic that makes a new-user gain hard to see in the overall number (See A7.3.2).

</details>

*Source: core A4.7 (Why Multiple Sources Matter; Coverage by User Segment; Production Tuning; Two Designs); core A4.7 (Multiple Retrieval Sources); core A7.3 (Core Metrics: Recall@K); qa Q63, Q138; review R01 #18.*

### A7.3.4 Precision@K, ceilings and averaging

> NOTE: Not in the notes yet. Core A7.3 and the outline cover this topic (overview.html).

### A7.3.5 nDCG@K and MRR

> NOTE: Not in the notes yet. Core A7.3 and the outline cover this topic (overview.html).

#### What to remember

- Recall@100 = relevant items among the 100 candidates / all relevant items. It measures the whole retrieval system against the videos users actually engaged with.
- Evaluate the system that ships, the model plus the ANN index. Exact search overstates recall (illustratively 65% against 61% shipped) and would need 3e14 scores.
- ANN recall is a different number: the share of the exact-search top 100 that the index returns. It measures only the index.
- Segments by history: warm 500+ (about 20% of traffic), regular 10-499 (about 70%), new under 10 (about 10%). Blended recall is 75 / 65 / 45, and the traffic-weighted overall is 65.0.
- 90 / 66 / 10 also reads about 65% overall, and a 20-point new-user gain moves the overall number by 2 points. So report "65% overall; 75 / 65 / 45 for warm / regular / new".
- TTNN alone against all sources: warm 70% to 75%, regular 50% to 65%, new 15% to 45%, average 50% to 65%. New users gain the most.
- Name the split. By history depth as above, or by what is cold, where new videos reach 30-40% with TTNN alone and 40-50% blended.

## A7.4 Classification metrics

Ranking heads are binary classifiers, so how do threshold-swept metrics behave on rare positives?

### A7.4.1 Two ways to use a model's scores, and why sweep

> NOTE: Not in the notes yet. Core A7.4 and the outline cover this topic (overview.html).

### A7.4.2 ROC-AUC vs PR-AUC: one denominator

> NOTE: Not in the notes yet. Core A7.4 and the outline cover this topic (overview.html).

### A7.4.3 Class balance and the downsampling trap

> NOTE: Not in the notes yet. Core A7.4 and the outline cover this topic (overview.html).

### A7.4.4 Why ROC-AUC is still needed

> NOTE: Not in the notes yet. Core A7.4 and the outline cover this topic (overview.html).

### A7.4.5 PR-AUC vs nDCG@K

> NOTE: Not in the notes yet. Core A7.4 and the outline cover this topic (overview.html).

## A7.5 Calibration and log loss

Every metric so far ignores score values, but the serving blend uses them as numbers, so how do we measure and fix the values?

### A7.5.1 Why rank metrics cannot see calibration

> NOTE: Not in the notes yet. Core A7.5 and the outline cover this topic (overview.html).

### A7.5.2 Log loss, RIG and the calibration diagnostics

> NOTE: Not in the notes yet. Core A7.5 and the outline cover this topic (overview.html).

### A7.5.3 How to calibrate a head

> NOTE: Not in the notes yet. Core A7.5 and the outline cover this topic (overview.html).

## A7.6 The metric menu per stage, with baselines

With every metric defined, which ones does each stage report, and what value would a random model get?

### A7.6.1 Which metrics each stage reports

> NOTE: Not in the notes yet. Core A7.6 and the outline cover this topic (overview.html).

### A7.6.2 Random baselines and ceilings for each metric

> NOTE: Not in the notes yet. Core A7.6 and the outline cover this topic (overview.html).

## A7.7 Making offline numbers trustworthy

Metrics exist; now, what must surround them so an offline number means what it seems to?

### A7.7.1 Popularity baseline and catalog coverage

> NOTE: Not in the notes yet. Core A7.7 and the outline cover this topic (overview.html).

### A7.7.2 Offline significance: small variance, large bias

> NOTE: Not in the notes yet. Core A7.7 and the outline cover this topic (overview.html).

### A7.7.3 Debugging a metric that moved with no model change

> NOTE: Not in the notes yet. Core A7.7 and the outline cover this topic (overview.html).

## A7.8 A/B experiment design

Why is an online test required, and how is the experiment set up?

### A7.8.1 Offline bias vs online variance

> NOTE: Not in the notes yet. Core A7.8 and the outline cover this topic (overview.html).

### A7.8.2 Hypothesis and variants

> NOTE: Not in the notes yet. Core A7.8 and the outline cover this topic (overview.html).

### A7.8.3 Metric tiers: primary, guardrail, business

> NOTE: Not in the notes yet. Core A7.8 and the outline cover this topic (overview.html).

### A7.8.4 Why the test still runs two weeks

> NOTE: Not in the notes yet. Core A7.8 and the outline cover this topic (overview.html).

### A7.8.5 Experiment phases

> NOTE: Not in the notes yet. Core A7.8 and the outline cover this topic (overview.html).

## A7.9 Validity checks

A significant result from an invalid experiment measures nothing, so which checks must pass before any metric is read?

### A7.9.1 Four validity checks, and which ones stay silent

> NOTE: Not in the notes yet. Core A7.9 and the outline cover this topic (overview.html).

### A7.9.2 Randomization unit and analysis unit

> NOTE: Not in the notes yet. Core A7.9 and the outline cover this topic (overview.html).

### A7.9.3 Sample ratio mismatch and the A/A test

> NOTE: Not in the notes yet. Core A7.9 and the outline cover this topic (overview.html).

### A7.9.4 Interference between arms

> NOTE: Not in the notes yet. Core A7.9 and the outline cover this topic (overview.html).

## A7.10 Analysis and decision

The test is valid and has run its weeks, so how are the results read, what traps remain, and what ships?

### A7.10.1 Reading a result and deciding

> NOTE: Not in the notes yet. Core A7.10 and the outline cover this topic (overview.html).

### A7.10.2 Pitfalls: confounding, segments, bad data

> NOTE: Not in the notes yet. Core A7.10 and the outline cover this topic (overview.html).

### A7.10.3 Long-term effects: holdbacks, surrogates, novelty and cohorts

> NOTE: Not in the notes yet. Core A7.10 and the outline cover this topic (overview.html).

## A7.11 Offline up, online flat: the full checklist

Modules A7.1 to A7.10 built the pieces of evaluation one at a time. This module puts them together for a common failure: a model wins offline, and the A/B test shows no gain. It comes last, because the checklist needs every earlier piece. These are the gaps of A7.1, the missing labels of A7.2, the metrics of A7.3 to A7.7, and the A/B test of A7.8 to A7.10. Topic A7.11.1 explains why a better offline number can come from a worse model. Topic A7.11.2 lists every reason with its detector and its fix. It also works one case in which a watch-time model hits five reasons at once. Topic A7.11.3 covers two more reasons, outside the model, that can erase a real gain or hide it from the A/B test.

### A7.11.1 Offline-online correlation

> NOTE: Not in the notes yet. Core A7.11 and the outline cover this topic (overview.html).

### A7.11.2 Putting it together: the checklist and a worked case


**The question.** A model improves offline, and the A/B test shows no gain or a loss. What are all the possible reasons, and how do you find and fix each one?

**Core idea:** the reasons fall into three groups, by where the gap starts.

| Reason | Group | Detect | Fix |
|---|---|---|---|
| Missing labels | A | popularity baseline, catalog coverage | offline as a filter; IPW; exploration |
| Position ignored | A | (no separate detector) | IPW, or position as a training feature |
| Label is not the goal | A | A/B guardrails | ship only if guardrails hold |
| Feedback loop | B | coverage falling across retrains | exploration, coverage, retention guardrail |
| Concept drift | B | recent accuracy drops, inputs stable | retrain more often |
| Feature drift | B | feature histograms (PSI) | retrain on recent data |
| Base-rate drift | B | actual rate vs mean predicted rate | recalibrate |
| Label delay | B | (delay known in advance) | wait for complete labels; clicks online |
| Feature leakage | C | offline far above production | temporal split, point-in-time features |
| Sample vs population | C | metrics by segment | report and fix by segment |
| Training-serving skew | C | compare logged serving features with training | fix the pipeline, not retrain |

**Which reasons are training-serving consistency problems**

- **Why sort them:** the fix depends on it. A consistency problem is a bug: you find it by comparing logged serving values with training values, and you fix the pipeline. The other reasons happen even with a perfect pipeline.
- **The common mistake:** calling every offline/online gap "training-serving skew". Only skew and leakage really are consistency problems.

| Reason | Consistency problem? | Why |
|---|---|---|
| Training-serving skew | yes | this is the definition: the same feature, two pipelines. The offline test uses the training pipeline, so it can't see the mismatch (See A2.6.3) |
| Feature leakage | yes, closely related | training rows hold values that serving can never have, because they come from the future. Skew is two pipelines; leakage is one pipeline reading the wrong time. Both are fixed the same way: build each feature only from data that existed at the row's time |
| Sample vs population | partly | the features are computed correctly and the same way. But training covers different users than serving. The mismatch is in which rows, not in how values are computed, so a pipeline fix doesn't help. Report and fix by segment |
| Missing labels, position ignored, label is not the goal | no | training and serving data match. The problem is in what the offline test counts (See A7.2.2) |
| Feedback loop, concept drift, feature drift, base-rate drift, label delay | no | training and serving matched on the day the model shipped. Then the world moved. Fix it by monitoring and retraining (See A2.4.2) |

Skew is a bug you find by comparing logged feature values. The other reasons need an A/B test, exploration traffic, drift monitoring or retraining.

**Worked case: one watch-time model hits five reasons at once.** Watch time is a proxy for satisfaction, which shows up later as retention and repeat views. Each gap below widens the distance between the proxy and real satisfaction.

> EXAMPLE: A watch-time model is trained on August logs and tested on a held-out part of August. Its offline numbers are excellent. In September it is deployed.
>
> | Gap | In the offline data | In production | Why it hurts |
> |---|---|---|---|
> | 1. Label delay | every watch time is already in the log | watch time is known 5-30 minutes later | the user has left before the label exists, so the model optimizes a 30-second proxy, not retention and repeat views |
> | 2. User behaviour drift | August preferences | September users | tastes shift with the seasons, such as short videos in summer and long binges in winter |
> | 3. Feature drift | the old mix of creators | new creators with different features | creator age, verification rates and upload cadence change, so the learned value ranges no longer fit |
> | 4. Feature leakage | a "trending score" computed from future clicks | the feature does not exist yet | offline the feature contains the answer; online it is missing, and accuracy collapses |
> | 5. Sample vs population | mostly urban users aged 20-30 | also rural users aged 50+ | the score describes the users who dominate the logs, not everyone served |

**What goes wrong.** Every gap gives the same symptom: good offline, worse online. Leakage can be large: in the random-split example of A2.6, AUC is 0.92 offline and 0.65 in production (See A2.6.3). Drift is slower: online metrics fall over weeks, and the fall is often blamed on seasonality (See A2.5).

#### Check yourself

1. A new model gains offline and loses online. Feature histograms match the training window, and logged serving features match the training values. Which group of reasons is left, and what do you check next?
2. A team sees online accuracy fall after launch and plans to retrain. For which two reasons in the list does retraining not help?

<details><summary>Answers</summary>

1. Group C's skew is ruled out, and so is feature drift. Group A is left, plus concept drift, the feedback loop and label delay. Next, check the A/B guardrails for "label is not the goal", compare against a popularity baseline and catalog coverage for missing labels, and check accuracy on recent labeled data for concept drift.
2. Training-serving skew: the new model learns from the same mismatched values, so fix the pipeline. Feature leakage: the leaked feature is still in the training data, so recompute it point-in-time.

</details>

*Source: core A7.11 (Why Offline Gains Fail Online: The Full List; Why Watch-Time Models Fail Online Specifically); core A2.1 (Feedback Delay); core A2.4 (Position Bias); core A2.5 (Concept Drift); core A2.6 (Random Split); core A7.11 (Missing-Label Problem; Compare Against a Popularity Baseline; Temporal Evaluation; Core Metrics: report recall by segment); core A5.5 (Treatment C; Why DAU and retention are guardrails); core A4.8 (New Videos); core A2.5 (Drift: Kinds and Detection; Continuous Improvement Cycle); qa Q9; review R01 #1, R01 #11, R02 #30.*

### A7.11.3 Two more reasons offline gains vanish online

> NOTE: Not in the notes yet. Core A7.11 and the outline cover this topic (overview.html).

#### What to remember

- Eleven reasons explain an offline gain that fails online, in three groups. A: the offline test measures the wrong thing. B: the world changes after the model ships. C: the training data was not like serving.
- Each reason has its own detector. Examples: a popularity baseline and catalog coverage, A/B guardrails, and coverage across retrains. Others are feature histograms (PSI), the actual rate against the mean predicted rate, and metrics by segment.
- Only training-serving skew and feature leakage are consistency problems. Find them by comparing logged serving features with training values, and fix the pipeline. Retraining does not help.
- The other reasons happen even with a perfect pipeline. They need an A/B test, exploration traffic, drift monitoring or retraining.
- One watch-time model, trained on August logs and deployed in September, can hit five reasons at once. They are label delay, behaviour drift, feature drift, feature leakage and sample vs population.
- Every gap gives the same symptom. Leakage can be large: with a random split, AUC is 0.92 offline and 0.65 in production.
