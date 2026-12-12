# A1 Problem clarification and system shape

A video recommender must pick about 10 videos for one user out of 3 billion, in about 300ms. This section names what the system optimizes and shows why the scale forces a funnel of three stages.

**How this section fits.** This is the first section, so it builds on nothing. Every later section explains one part of the shape built here:

- A2 and A3: the training data. A2 turns logged actions into labelled rows without bias or leakage (See A2). A3 turns users, videos and context into features (See A3).
- A4 to A6: the funnel in order. Retrieval cuts 3 billion videos to 100 (See A4). Ranking scores the 100 and forwards 50 (See A5). Re-ranking picks the 10 that are served (See A6).
- A7: offline and online evaluation (See A7). A8: deployment, the latency budget and retraining (See A8). A9: how the stages depend on each other (See A9).
- Part B: how a network is trained (See B1), and the statistics behind an A/B test (See B2). The stage pages point to Part B where they use it.

Two facts from this section come back everywhere. The catalog is too big to score in full, so the work is split into stages. And the labels a model trains on are not the goals the business cares about, so the goals are checked in an A/B test.

## A1.1 Clarifying questions

Which facts about the product must be collected before any design, and what breaks if one is assumed?

### A1.1.1 Clarifying questions before any design

> NOTE: Not in the notes yet. Core A1.1 and the outline cover this topic (overview.html).

### A1.1.2 Clarifying questions: user segments, markets and surfaces

> NOTE: Not in the notes yet. Core A1.1 and the outline cover this topic (overview.html).

### A1.1.3 Items with a limited lifetime: a candidate set that changes

> NOTE: Not in the notes yet. Core A1.1 and the outline cover this topic (overview.html).

## A1.2 Objectives: signals, labels and business goals

What counts as a good recommendation? A1.1 lists the business objective among the facts to collect before any design. This module turns that objective into something a model can learn. A model can only learn from what the platform can measure, and that is user actions. So the module first names the three signals the ranker trains on: click, watch time and engagement. Then it shows why the business goals, such as retention, DAU and revenue, cannot be training labels, and where they are checked instead. The module comes before the funnel, because every stage needs to know what it optimizes.

**Used later by:** the labels of each stage (See A2.2), multi-task learning and the ranker's three heads (See A5.2), the loss weights (See A5.4), and the A/B test tiers (See A5.5).

### A1.2.1 Three signals, not one


**The question.** Which user actions say a recommendation was good? Why is one not enough? If only one can ship, which one?

**The three signals.** Each is measured on an impression: one video shown to one user.

- **CTR (click-through rate):** the share of impressions that get clicked. Shows interest.
- **Watch time:** how long the user watches after the click. Shows satisfaction.
- **Strong engagement:** likes, shares and rewatches. Shows quality.

> EXAMPLE: Two videos, each shown to users 100 times.
>
> | | Video 1: honest cooking video | Video 2: shocking thumbnail, "YOU WON'T BELIEVE THIS" |
> |---|---|---|
> | Clicks per 100 shown | 5 | 20 |
> | Watch time per click | 4 minutes (240 s) | 6 seconds |
> | Total seconds watched | 5 x 240 = 1,200 | 20 x 6 = 120 |

<figure class="viz" id="viz-A1-2-1-clickbait">
<svg viewBox="0 0 700 165" role="img" aria-label="Clicks and seconds watched per 100 impressions for the honest video and the clickbait video">
<g font-size="14" fill="var(--ink)">
<text x="10" y="22" font-weight="700">Clicks per 100 shown</text>
<text x="370" y="22" font-weight="700">Seconds watched per 100 shown</text>
<text x="10" y="62">Video 1, honest</text>
<text x="10" y="112">Video 2, clickbait</text>
<rect x="160" y="46" width="35" height="22" rx="3" fill="var(--c4)" fill-opacity="0.6"/><text x="201" y="62">5</text>
<rect x="160" y="96" width="140" height="22" rx="3" fill="var(--c3)" fill-opacity="0.6"/><text x="306" y="112">20</text>
<rect x="370" y="46" width="264" height="22" rx="3" fill="var(--c4)" fill-opacity="0.6"/><text x="640" y="62">1,200</text>
<rect x="370" y="96" width="26.4" height="22" rx="3" fill="var(--c3)" fill-opacity="0.6"/><text x="402" y="112">120</text>
</g>
<g font-size="13" fill="var(--mute)"><text x="160" y="152">clicks rank Video 2 first</text><text x="370" y="152">watch time ranks Video 1 first</text></g>
<line x1="345" y1="34" x2="345" y2="160" stroke="var(--line)"/>
</svg>
<figcaption>The same two videos, measured two ways, on separate scales. Clicks put the clickbait video first by 4x, and seconds watched put the honest video first by 10x.</figcaption>
</figure>

By clicks, Video 2 wins by 4x. By seconds watched, Video 1 wins by 10x.

| Signal | What it shows | When the label is known | How much data | Main weakness |
|---|---|---|---|---|
| CTR | interest | within minutes (the tap itself takes seconds) | abundant: every impression gets a label | clickbait and false positives |
| Watch time | satisfaction | 5-30 minutes after the impression | one value per click | delayed and noisy |
| Strong engagement | intent and quality | an hour or more | positive on only 2-5% of views | sparse and delayed |

**Each one alone fails**

- **CTR alone becomes a clickbait optimizer.** The model sees Video 2's 20 clicks. It never sees that people left after 6 seconds. So it shows more clickbait, and users leave. Those clicks are false positives: clicked, but not wanted.
- **Watch time alone is slow.** It is hard to fake: a misleading thumbnail gets a click, not four minutes of watching. But its label comes late, so it misses the quick interest a click shows. Raw seconds also favour long videos (See A2.2.5).
- **Engagement alone is too sparse.** 100 views give only 2 to 5 positives, too few to learn from. A view here is a play: a click that starts the video. So at the 8.5% product click rate, 2-5% of views is only about 0.17-0.43% of impressions.

<figure class="viz" id="viz-A1-2-1-arrival">
<svg viewBox="0 36 700 200" role="img" aria-label="When each label is known after an impression: click within minutes, watch time after 5 to 30 minutes, engagement after an hour or more">
<defs><marker id="arr-1-2-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c3)"/></marker></defs>
<g font-size="14" fill="var(--ink)">
<text x="8" y="62" font-weight="700">Click</text><text x="8" y="80" fill="var(--mute)" font-size="13">every impression</text>
<text x="8" y="118" font-weight="700">Watch time</text><text x="8" y="136" fill="var(--mute)" font-size="13">every click</text>
<text x="8" y="174" font-weight="700">Engagement</text><text x="8" y="192" fill="var(--mute)" font-size="13">2-5% of views</text>
</g>
<circle cx="170" cy="66" r="6" fill="var(--c1)"/>
<rect x="170" y="61" width="34.3" height="10" fill="var(--c1)" fill-opacity="0.4"/>
<text x="214" y="71" font-size="13" fill="var(--ink)">tap within seconds; label collected after about 5 min</text>
<rect x="204.3" y="115" width="171.4" height="14" rx="3" fill="var(--c4)" fill-opacity="0.5" stroke="var(--c4)"/>
<text x="386" y="127" font-size="13" fill="var(--ink)">known 5 to 30 min after the impression</text>
<path d="M581.4 178 H686" stroke="var(--c3)" stroke-width="4" fill="none" marker-end="url(#arr-1-2-1)"/>
<text x="572" y="183" text-anchor="end" font-size="13" fill="var(--ink)">an hour or more</text>
<g stroke="var(--mute)"><line x1="170" y1="208" x2="650" y2="208"/><line x1="170" y1="203" x2="170" y2="213"/><line x1="238.6" y1="203" x2="238.6" y2="213"/><line x1="307.1" y1="203" x2="307.1" y2="213"/><line x1="375.7" y1="203" x2="375.7" y2="213"/><line x1="444.3" y1="203" x2="444.3" y2="213"/><line x1="512.9" y1="203" x2="512.9" y2="213"/><line x1="581.4" y1="203" x2="581.4" y2="213"/><line x1="650" y1="203" x2="650" y2="213"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="170" y="228">0</text><text x="238.6" y="228">10</text><text x="307.1" y="228">20</text><text x="375.7" y="228">30</text><text x="444.3" y="228">40</text><text x="512.9" y="228">50</text><text x="581.4" y="228">60</text><text x="650" y="228">70 min</text></g>
</svg>
<figcaption>Minutes after one impression until each label is known. The click label is final first, and the engagement label last.</figcaption>
</figure>

**So the system uses all three.** Either one model with three heads (See A5.2.1), or one combined label such as `positive = (click AND watch>30s) OR engagement`, where watch>30s means more than 30 seconds watched (See A5.2.2). At serving, the three predictions are blended into one score (See A5.5.3).

**If only one can ship, ship click.**

- **Fast:** the label is final within minutes.
- **Dense:** every impression gets a click label, clicked or not.
- **Its cost:** clickbait risk and a weak quality signal. So add watch time next, as the **guardrail**: a metric that must not get worse while the main one improves.

> PITFALL: Watching CTR to catch clickbait. Clickbait drift makes CTR go up. The warning sign is CTR rising while watch time per click falls. Example: 8 clicks with 195 seconds of average watch on a Monday, then 11 clicks with 150 seconds two weeks later (See A2.2.6).

**Same idea elsewhere.** In an online store, purchases happen within 7 days of the impression and returns within 30 days of the purchase. So "purchased and not returned" is final only 37 days later. The store trains often on a fast signal like add-to-cart, and uses the full label only on old impressions. The fastest label is the weakest, and the best label comes last.

#### Check yourself

1. Take the two videos: 5 clicks x 240 seconds against 20 clicks x 6 seconds. What does a click-only model learn, and what does watch time show instead?
2. A job site can train on "applied" (known in minutes, common), "shortlisted" (known in days) and "hired" (known in weeks, rare). Which first, what does it cost, and what next?

<details><summary>Answers</summary>

1. It ranks Video 2 above Video 1, because its labels show 20 clicks against 5. Nothing in them shows people left Video 2 after 6 seconds. Watch time gives the opposite order: 1,200 seconds against 120.
2. "Applied" first: fast and dense, like click. The cost matches clickbait: postings that draw applications but lead nowhere get pushed up. Add "shortlisted" next as the guardrail. "Hired" is like engagement: most valuable, but too rare and slow to train on alone.

</details>

*Source: core A1.2 (Business Objectives and Metrics); core A2.2 (Watch Time Metric and Normalization); core A5.2 (Multi-Task vs Composite Labels); core A2.1 (Feedback Delay); qa Q4, Q5, Q7, Q42; review R02 #6, R01 #15.*

### A1.2.2 Training labels and business goals


**The question.** The platform wants users to come back, and it wants money. So why train on clicks, watch time and engagement? And how is each kind of metric checked?

Retention, DAU and revenue are the real goals, but they cannot be training labels. So the system checks them in a different place: the A/B test that decides whether a model ships.

**1. A label belongs to one impression.** The ranker scores one (user, video) pair at a time. So each training row is one impression, and its label must belong to that impression.

> EXAMPLE: A user opens the app on Monday and is shown 200 videos. Each impression is one training row.
>
> | Monday's row | Click | Watch>30s | Engagement |
> |---|---|---|---|
> | Video 1 | 1 | 1 | like |
> | Video 2 | 0 | 0 | none |
> | ... | ... | ... | ... |
> | Video 200 | 1 | 0 | none |

Each value says what the user did with one video, and it is known within an hour. So each one can be a label.

**2. ML metrics and business goals are different numbers.**

| | ML metrics | Business goals |
|---|---|---|
| What | what the model trains on or is scored on | what the company wants |
| Examples | click, watch>30s, engagement; AUC and log loss of their predictions | retention, DAU, revenue, ROI |
| Belongs to | one impression | a user, the platform or a campaign |
| Known after | minutes to an hour | days to weeks |
| Checked by | offline evaluation | the A/B test |

- **D7 retention:** the share of users who come back on day 7.
- **DAU** (daily active users): the number of users who open the app on a day.
- **Revenue:** money from ads and subscriptions.
- **ROI** (return on investment): money earned / money spent, such as a campaign's sales / its ad spend.

The labels are **proxies**: signals used in place of the goals. The model only sees the labels, so the goals must be checked separately.

**3. Offline evaluation checks the ML metrics. The A/B test checks the goals.**

- **Offline evaluation is cheap, fast and safe.** It uses historical data, a held-out log, and checks how well the model predicts. Its metrics include Recall@k, Precision@k and nDCG@k for a ranked list, and AUC and log loss for each head.
- **Online evaluation, the A/B test, is more expensive, slower and riskier.** It runs on real traffic in production, and checks whether the business goals are met. Its metrics come in three tiers: primary, guardrail (also called secondary) and business (step 5).

| | Offline evaluation | A/B test |
|---|---|---|
| When | before any user sees the model | on real users, for two whole weeks (See A5.5.4) |
| Data | a held-out log | live traffic: the new model for one group, the current model for a control group |
| Answers | "is this model obviously broken?" | "is this model better?" |

AUC is the chance that a head scores a random positive above a random negative. Log loss measures how close its probabilities are to the labels. A model can win offline and lose online (See A7.1.3), so the A/B test decides.

**4. Why each goal can't be a label.** Add a column "came back on Tuesday?" to the example. The answer is yes, but it is one answer for the user's whole day.

| Goal | Why it can't be a label |
|---|---|
| Retention | one answer per user per day. Copied into all 200 rows, it gives the skipped Video 2 the same label as the liked Video 1. Also slow: D7 retention needs 7 days. |
| DAU | one count per day for the whole platform, about 10 million users. It can't say which impression was good. |
| Revenue | ads come from a reserved slot at re-ranking (See A6.6.2), and a subscription belongs to the user. A normal video's impression has no revenue of its own. |
| ROI | a ratio of two totals over a whole campaign or period. One impression has no ROI. |

<figure class="viz" id="viz-A1-2-2-when-known">
<svg viewBox="0 0 700 290" role="img" aria-label="Time after an impression until each metric is known, on a log scale: the three training labels within about an hour, DAU after a day, D7 retention after 7 days, and the A/B test running two weeks">
<defs><marker id="arr-1-2-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c3)"/></marker></defs>
<text x="8" y="22" font-size="13" font-weight="700" fill="var(--mute)">Training labels: each belongs to one impression</text>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="8" y="51">Click</text><text x="8" y="81">Watch time</text><text x="8" y="111">Engagement</text></g>
<circle cx="273.4" cy="46" r="6" fill="var(--c1)"/>
<text x="285" y="51" font-size="13" fill="var(--ink)">about 5 min</text>
<rect x="273.4" y="74" width="81.7" height="14" rx="3" fill="var(--c4)" fill-opacity="0.5" stroke="var(--c4)"/>
<text x="365" y="86" font-size="13" fill="var(--ink)">5 to 30 min</text>
<path d="M386.7 106 H470" stroke="var(--c3)" stroke-width="4" fill="none" marker-end="url(#arr-1-2-2)"/>
<text x="482" y="111" font-size="13" fill="var(--ink)">an hour or more</text>
<line x1="8" y1="128" x2="692" y2="128" stroke="var(--line)"/>
<text x="8" y="150" font-size="13" font-weight="700" fill="var(--mute)">A/B test metrics: each belongs to the user or the platform</text>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="8" y="179">DAU</text><text x="8" y="207">D7 retention</text><text x="8" y="235">A/B test</text></g>
<circle cx="531.6" cy="174" r="6" fill="var(--c2)"/>
<text x="519" y="179" font-size="13" fill="var(--ink)" text-anchor="end">counted once a day</text>
<circle cx="620.4" cy="202" r="6" fill="var(--c2)"/>
<text x="608" y="207" font-size="13" fill="var(--ink)" text-anchor="end">needs 7 days to exist</text>
<rect x="200" y="223" width="452" height="16" rx="3" fill="var(--soft)" stroke="var(--mute)"/>
<text x="210" y="235" font-size="13" fill="var(--ink)">runs two whole weeks</text>
<g stroke="var(--mute)"><line x1="200" y1="252" x2="660" y2="252"/><line x1="200" y1="247" x2="200" y2="257"/><line x1="305" y1="247" x2="305" y2="257"/><line x1="386.7" y1="247" x2="386.7" y2="257"/><line x1="531.6" y1="247" x2="531.6" y2="257"/><line x1="620.4" y1="247" x2="620.4" y2="257"/><line x1="652" y1="247" x2="652" y2="257"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="200" y="274">1 min</text><text x="305" y="274">10 min</text><text x="386.7" y="274">1 h</text><text x="531.6" y="274">1 day</text><text x="620.4" y="274">7 d</text><text x="652" y="274">14 d</text></g>
</svg>
<figcaption>Time after an impression until each metric is known, on a log scale. The three training labels are known within about an hour. DAU and D7 retention take days, so the A/B test, which runs two whole weeks, reads them.</figcaption>
</figure>

**5. The A/B test reads three tiers.** Churn is the share of users who stop using the app. Session length is how long one visit lasts.

| Tier | Metrics | Role in the ship decision |
|---|---|---|
| Primary | CTR, watch time, engagement rate | what the change targets; must improve |
| Guardrail | DAU, session length, D7 retention, churn | not the target; must not get worse |
| Business | revenue (ads, subscriptions), creator satisfaction | not the target; must not get worse |

- A model ships only if a primary metric improves, and the guardrails and business metrics are stable or up. A primary gain with a real business drop does not ship (See A5.5.4).
- **Business goals vs the business tier.** DAU and retention are business goals (step 2). But in a ranking A/B test they sit in the guardrail tier, because the change does not target them. The business tier holds the goals left over: revenue and creator satisfaction.
- DAU is a guardrail, not the target. One ranking change rarely moves DAU measurably in two weeks, because most users come back out of habit. As a guardrail it still catches damage the labels miss.
- This system doesn't track ROI. A company that does reads it in the business tier.

**6. The wider set of metrics.** Two questions place any metric: does it belong to one impression, and how soon is it known?

| Metric | Belongs to | Known after | Strength | Weakness | Role here |
|---|---|---|---|---|---|
| CTR | one impression | minutes | dense: every impression gets a label | clickbait | label; primary |
| Watch time | one click | 5-30 minutes | harder to fake than a click | delayed and noisy; raw seconds favour long videos | label (watch>30s); primary |
| Completion rate | one click | 5-30 minutes | removes the long-video advantage of raw seconds | favours short videos | monitoring metric |
| Strong engagement | one impression | an hour or more | the strongest sign of quality | positive on only 2-5% of views | label; primary |
| Conversion (purchase, booking) | one impression | days | closest to revenue | sparse and delayed | not in this system |
| DAU, D7 retention, churn, session length | the user or the platform | days to weeks | long-term satisfaction | no single impression earned it | guardrail |
| Revenue, creator satisfaction | the platform | days to weeks | the business goal | not tied to one normal video | business metric |
| ROI | a campaign or the business | days to weeks | money earned per money spent | a ratio of totals: no impression has one | not tracked |
| Rating | one (user, item) pair | when the user rates | an explicit judgment | only some users rate | not collected |

- **Dwell time** is the general name for time spent on an item: a page, an article, a product. Watch time is dwell time for video.
- **Completion rate** favours short videos, because they are easier to finish. A user who leaves after 15 seconds gives a 30-second video 15 / 30 = 50% and a 10-minute video 15 / 600 = 2.5% (See A2.2.5).
- **Ratings** are not collected here. A short-video feed learns from what users do, and the like is its explicit signal. A site with star ratings can train on them, but only some users rate, so the labels are sparse.

**What goes wrong.** A label can improve while a goal gets worse. In one A/B test, Treatment C raised engagement by 18.8% while DAU fell by 0.5% (See A5.5.4). By engagement alone it is a big win. The DAU guardrail sent it to investigation instead of shipping. The same gap shows up in the feedback loop (See A2.4.2) and in watch time as a delayed proxy (See A7.11.2).

> WEAK: These two are easy to confuse: a label getting better, and the goal getting better. The model only sees the labels, so it can raise a label and lower a goal, as Treatment C did. To tell them apart, read the guardrails as well as the primary metrics. Check yourself question 2 tests this.

> PITFALL: Making DAU the primary metric of a ranking test. One ranking change rarely moves DAU in two weeks, so almost every test would read "no effect". The tier depends on the change: for a re-engagement change, such as notifications, DAU or retention is the primary metric.

**Same idea elsewhere.** An online store trains on purchases, which belong to one impression. Its goal, customers who come back, belongs to the customer, so the store checks it in the A/B test.

#### Check yourself

1. A user is shown 200 videos on Monday and comes back on Tuesday. What happens if "came back on Tuesday" is copied into all 200 rows as the label? Where is Tuesday's return checked instead?
2. A new ranker raises engagement by 18.8%, and DAU falls by 0.5%. A teammate says the drop can be ignored, because one ranking change rarely moves DAU. What does the tier rule say?

<details><summary>Answers</summary>

1. All 200 rows get label 1, so the skipped Video 2 looks as good as the liked Video 1. The label carries no information about which video was good. The return belongs to the user, so the A/B test checks it, with DAU and D7 retention as guardrails.
2. "DAU rarely moves" is why DAU is a guardrail and not the primary metric. It is not a reason to ignore a drop. A guardrail must not get worse, and here it fell. So the arm does not ship as it is: it is investigated for at least two more weeks (See A5.5.4).

</details>

*Source: core A1.2 (Business Objectives and Metrics: Signals and goals); core A5.2 (Per-signal metrics); core A7.1 (Terminology: Offline, Online, Production); core A5.5 (Step 4: Measure metrics; Why DAU and retention are guardrails, not primary; Treatment C); core A2.2 (Raw Duration vs Completion Rate); core A6.6 (Ad placement); review R02 #24, #35, R01 #20.*

### A1.2.3 CTR vs CVR, and optimizing for value

> NOTE: Not in the notes yet. Core A1.2 and the outline cover this topic (overview.html).

### A1.2.4 Exposure concentration and creator-side goals

> NOTE: Not in the notes yet. Core A1.2 and the outline cover this topic (overview.html).

#### What to remember

- CTR shows interest: fast and dense, but open to clickbait. Watch time shows satisfaction: hard to fake, 5-30 minutes late. Strong engagement shows quality: only 2-5% of views, an hour or more late.
- Each alone fails, so the system uses all three. If only one can ship, ship click, with watch time as the guardrail.
- A label belongs to one impression. Retention, DAU, revenue and ROI belong to users, the platform or a campaign, so they can't be labels.
- Offline evaluation checks the labels. The A/B test checks the goals: DAU and retention as guardrails, revenue as a business metric.
- A label can improve while a goal gets worse: Treatment C raised engagement by 18.8% while DAU fell by 0.5%.

## A1.3 Scale and the funnel: three stages

Can the system just score every video for every request? A1.2 named what the system optimizes. This module asks whether it can be computed in time. It first does the math: scoring all 3 billion videos for one user is 10,000 times too slow, even with a fast model. So the work is split into three stages. Each stage has its own job, candidate count, time budget, model and metric. The module also explains one odd-looking choice: ranking hands on 50 videos although the user sees only 10. The size of the gap decides the shape of the whole system. So every later page about a stage builds on this module.

**Used later by:** one page per stage: retrieval, which exists because of this gap (See A4.1), ranking (See A5) and re-ranking (See A6). Also the latency budget (See A8.1).

### A1.3.1 Why naive scoring is impossible


**The question.** If one model scores every video for one user, how long does that take, next to the 300ms the user will wait?

**The math** for one request (3 billion videos, one user):

- At 1ms per video: 3 billion x 1ms = 3 million seconds, about 35 days.
- Even at 1 million videos per second: 3,000 seconds, about 50 minutes.
- The budget is 0.3 seconds, and 3,000 / 0.3 = 10,000. So even the fast case is 10,000 times too slow.

Drag the slider. Each step makes scoring 10 times faster.

<figure class="viz" id="viz-A1-3-1-speed">
<div class="ctl"><label for="s111">Scoring speed</label><input type="range" id="s111" min="0" max="7" step="1" value="3"><output id="o111"></output></div>
<svg viewBox="0 0 700 190" role="img" aria-label="Time to score all 3 billion videos for one user at the chosen speed, against the 0.3 second budget, on an axis where each grid step is ten times the one before"></svg>
<figcaption>Magenta: the time to score all 3 billion videos for one user at the chosen speed. Green: the 0.3 s budget, on an axis where each grid step is ten times the step to its left.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A1-3-1-speed'),svg=f.querySelector('svg'),r=f.querySelector('#s111'),o=f.querySelector('#o111');
const N=3e9,B=0.3,names=['1 thousand','10 thousand','100 thousand','1 million','10 million','100 million','1 billion','10 billion'];
const X=t=>110+(Math.log10(t)+1)*66;
const num=v=>v>=1?Math.round(v).toLocaleString('en-US'):String(v);
const human=t=>t>=86400?'about '+(t/86400>=10?Math.round(t/86400):(t/86400).toFixed(1))+' days':t>=3600?'about '+(t/3600).toFixed(1)+' hours':t>=60?Math.round(t/60)+' minutes':'';
const ticks=[];for(let e=-1;e<=7;e++){const x=110+(e+1)*66;ticks.push(`<line x1="${x}" y1="150" x2="${x}" y2="162" stroke="var(--mute)"/>`);if((e+1)%2===0)ticks.push(`<text x="${x}" y="180" text-anchor="middle" fill="var(--mute)" font-size="13">${num(Math.pow(10,e))} s</text>`)}
const draw=()=>{const k=+r.value,v=1e3*Math.pow(10,k),t=N/v,ratio=Math.round(t/B),x=X(t),xb=X(B);
o.textContent=names[k]+' pairs per second'+(k===0?' (1ms per pair)':k===3?' (the optimized case)':'');
const line2=ratio>1?`That is ${ratio.toLocaleString('en-US')} times the 0.3 s budget.`:'That uses the whole 0.3 s budget, with nothing left for the network or the phone.';
const lab=x>420?`<text x="${x-12}" y="114" text-anchor="end" fill="var(--ink)" font-size="14">${num(t)} s</text>`:`<text x="${x+12}" y="129" fill="var(--ink)" font-size="14">${num(t)} s</text>`;
const hm=human(t);
svg.innerHTML=`<text x="8" y="24" fill="var(--ink)" font-size="15">Time to score all 3 billion videos for one user: ${num(t)} s${hm?' ('+hm+')':''}.</text>
<text x="8" y="46" fill="var(--ink)" font-size="15">${line2}</text>
<text x="8" y="93" fill="var(--mute)" font-size="14">user waits</text><text x="8" y="129" fill="var(--mute)" font-size="14">score all 3B</text>
<line x1="${xb}" y1="76" x2="${xb}" y2="100" stroke="var(--c4)" stroke-width="4"/><text x="${xb+10}" y="93" fill="var(--c4)" font-size="14">0.3 s budget</text>
<line x1="${xb}" y1="124" x2="${x}" y2="124" stroke="var(--mute)" stroke-width="2" stroke-dasharray="5 4"/>
<circle cx="${x}" cy="124" r="7" fill="var(--c2)"/>${lab}
<line x1="110" y1="156" x2="638" y2="156" stroke="var(--mute)"/>${ticks.join('')}`};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

- To fit, scoring would need 10 billion pairs per second. Even then it would use all 300ms, and the network and the phone, about 130ms together, would get nothing (See A1.3.2).

**So what**

- **Cut first.** No model can score the whole catalog per request. The system must first cut it to a short list of candidates, the videos still in play for this request. This is the **candidate generation problem**.
- **Use stages.** A cheap stage cuts 3 billion to about 100. An expensive model scores only those. A last stage picks the few shown. Each stage cuts the count by a big factor (geometric reduction): 3 billion -> 100 -> 50 -> 10 (See A1.3.2).
- **One big model is out.** Hardware 100 times faster than the fast case still takes 30 seconds, 100 times the budget.

#### Check yourself

1. At 1 million pairs per second, how long does scoring the full catalog take, and how many times the 300ms budget is that?
2. An online store has 300 million products, a 200ms budget, and a model that scores 1 million pairs per second. What does that say about its design?

<details><summary>Answers</summary>

1. 3,000 seconds, which is 50 minutes. 3,000 / 0.3 = 10,000 times the budget.
2. 300 million / 1 million = 300 seconds, 1,500 times the 0.2-second budget. So the store needs the same funnel: a cheap first stage down to a short list, then the expensive model on that list.

</details>

*Source: core A1.3 (The Scale Problem; Why Three Stages); qa Q1, Q41.*

### A1.3.2 Jobs, candidate counts and latency per stage


**The question.** What does each stage do, on how many videos, in how much time, and why does each use a different metric?

> EXAMPLE: One request, followed through the system.
>
> | Stage | Job | Count in -> out | Time budget | Model | Metric |
> |---|---|---|---|---|---|
> | Retrieval | find relevant candidates | 3 billion -> 100 | about 50ms | simple (two-tower) | Recall@100 |
> | Ranking | score precisely | 100 -> 50 | about 100ms | complex: DCNv2 multi-task here; alternatives include DeepFM, Wukong and InterFormer | list: Precision@k, nDCG@k (k = 10 here); per head: ROC-AUC, PR-AUC, log loss |
> | Re-ranking | select the final slate, accounting for diversity, fairness, freshness and business rules (ads, moderation) | 50 -> 10 | about 10ms | simple (MMR) | diversity: category coverage (entropy), creator diversity, intra-list similarity or diversity (ILS / ILD); plus nDCG@10 |

> NOTE: The models named here are not all at the same level. Some are a whole model for a stage. Others are an add-on part inside one.
>
> | Model | Stage | Level | What it does |
> |---|---|---|---|
> | Two-tower | retrieval | whole model | user tower + video tower, scored by dot product |
> | PinnerFormer (Pinterest) | retrieval | add-on: a stronger user tower | reads the user's long action history and outputs one user embedding, computed once a day. The embedding is also a feature for ranking |
> | DCNv2, DeepFM, Wukong | ranking | whole model | crosses the input features. One can replace another |
> | InterFormer (Meta) | ranking | whole model | crosses the features and models the action sequence in one network, passing information both ways |
> | TransAct (Pinterest) | ranking | add-on: a module inside a ranker | reads the user's most recent actions in real time. Its output goes into a ranker such as DCNv2 |
>
> Not yet in core. PinnerFormer, TransAct and InterFormer come from a discussion on 2026-12-08 and still need checking against their papers.

<figure class="viz" id="viz-A1-3-2-funnel">
<svg viewBox="0 32 720 216" role="img" aria-label="The funnel: 3 billion videos, retrieval to 100 candidates, ranking to 50, re-ranking to 10 served, with the model, time and metric of each stage">
<defs><marker id="arr-1-3-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="2" y="40" width="94" height="200" rx="8"/>
<rect x="220" y="75" width="84" height="130" rx="8"/>
<rect x="428" y="90" width="84" height="100" rx="8"/>
</g>
<rect x="636" y="105" width="80" height="70" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="49" y="136" font-weight="700">3 billion</text><text x="49" y="156">videos</text>
<text x="262" y="136" font-weight="700">100</text><text x="262" y="156">candidates</text>
<text x="470" y="136" font-weight="700">50</text><text x="470" y="156">scored</text>
<text x="676" y="136" font-weight="700">10</text><text x="676" y="156">served</text>
</g>
<g font-size="13" text-anchor="middle">
<text x="158" y="92" font-size="14" font-weight="700" fill="var(--c1)">retrieval</text><text x="158" y="110" fill="var(--ink)">two-tower + ANN</text>
<text x="158" y="166" fill="var(--ink)">about 50ms</text><text x="158" y="184" fill="var(--mute)">Recall@100</text>
<text x="366" y="92" font-size="14" font-weight="700" fill="var(--c1)">ranking</text><text x="366" y="110" fill="var(--ink)">DCNv2, 3 heads</text>
<text x="366" y="166" fill="var(--ink)">about 100ms</text><text x="366" y="184" fill="var(--mute)">Precision@10</text><text x="366" y="200" fill="var(--mute)">nDCG@10</text>
<text x="574" y="92" font-size="14" font-weight="700" fill="var(--c1)">re-ranking</text><text x="574" y="110" fill="var(--ink)">MMR</text>
<text x="574" y="166" fill="var(--ink)">about 10ms</text><text x="574" y="184" fill="var(--mute)">diversity</text><text x="574" y="200" fill="var(--mute)">+ nDCG</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-1-3-1)"><path d="M102 140 H214"/><path d="M310 140 H422"/><path d="M518 140 H630"/></g>
</svg>
<figcaption>One request, left to right: above each arrow the stage and its model, below it the time budget and the metric. Box sizes are not to scale.</figcaption>
</figure>

**One request, step by step**

1. **Fetch user features:** the request carries only a user ID and context such as time and device. So the system first looks up the user's features in a **feature store**: profile, recent watches, click rate per category. This lookup is called **feature hydration**.
2. **Retrieval:** a two-tower model turns those features into a list of 64 numbers, called an embedding. Every video's embedding is computed in advance and stored in a FAISS index, kept in the retrieval servers' memory and rebuilt after each retrain (See A4.6.5). The index finds the 100 closest videos. It does approximate nearest neighbor (ANN) search: it skips most of the catalog, so it is fast but can miss some matches (See A4.1.1). Two-tower is one of five retrieval sources. The sources' lists are merged into the 100 candidates, and in core's example two-tower supplies 35 of them (See A4.7.1).
3. **Hydrate the candidates:** retrieval returns only 100 video IDs. So the system looks up each video's features, plus user-video features such as "this user's click rate on this creator".
4. **Ranking:** DCNv2 scores the 100 from those user and video features. It has three outputs, one per signal (See A1.2.1), so it is a multi-task model. It keeps the top 50.
5. **Re-ranking:** MMR (maximal marginal relevance; Carbonell and Goldstein, SIGIR 1998) picks 10 videos that score well and are not too similar to each other, and puts them in order.
6. **Serving** sends the 10 to the phone.

**Why each stage has its own metric**

**Core idea:** each stage has a different job, so each uses its own metric.

| Stage | Biggest risk | Metric |
|---|---|---|
| **Retrieval** | Missing a good video. Extra weak ones are fine, since ranking drops them. A missed one never comes back. | **Recall@100**: how many of the videos the user would like made it into the 100 |
| **Ranking** | A bad video in the top 10, or a good one ranked too low | **Precision@10**: how many of the 10 the user engages with. **nDCG@10**: are the good ones near the top (See A7.3). **Per head**: ROC-AUC and PR-AUC, are positives scored above negatives (See A7.4); log loss, are the probabilities right (See A7.5) |
| **Re-ranking** | All 10 are too alike | **Diversity**: how many categories (category coverage), how many creators (creator diversity), how similar each pair is (ILS / ILD). **Plus nDCG**, so good videos aren't pushed out for the sake of variety (See A1.3.3) |

At 60% retrieval recall, the system can find at most 60% of the videos the user would engage with.

**The latency budget**

| Part | Budget |
|---|---|
| Retrieval | about 50ms |
| Ranking | about 100ms |
| Re-ranking | about 10ms |
| Model stages together | 160ms |
| Network overhead: sending the request to a free server, and passing data between services (their own work is counted elsewhere) | about 50ms |
| Phone rendering: after the list arrives, loading the thumbnails and drawing the screen | about 80ms |
| Total | 290ms of 300ms, so about 10ms is spare |

- The median request takes about 120ms (See A8.1.2). But the slowest requests use nearly every budget at once. So a stage more than 10ms over its budget pushes them past 300ms. Ranking at 150ms makes it 340ms.

<figure class="viz" id="viz-A1-3-2-budget">
<svg viewBox="0 0 720 206" role="img" aria-label="The 300ms budget as stacked bars: the model stages use 160ms, and with network and rendering the total is 290ms, which leaves 10ms">
<g font-size="14" fill="var(--ink)"><text x="8" y="75">model stages only</text><text x="8" y="151">end to end</text></g>
<g stroke="var(--c1)">
<rect x="150" y="52" width="90" height="36" fill="var(--c1)" fill-opacity="0.3"/>
<rect x="240" y="52" width="180" height="36" fill="var(--c1)" fill-opacity="0.45"/>
<rect x="420" y="52" width="18" height="36" fill="var(--c1)" fill-opacity="0.2"/>
<rect x="150" y="128" width="90" height="36" fill="var(--c1)" fill-opacity="0.3"/>
<rect x="240" y="128" width="180" height="36" fill="var(--c1)" fill-opacity="0.45"/>
<rect x="420" y="128" width="18" height="36" fill="var(--c1)" fill-opacity="0.2"/>
</g>
<rect x="438" y="52" width="252" height="36" fill="none" stroke="var(--mute)" stroke-dasharray="5 4"/>
<rect x="438" y="128" width="90" height="36" fill="var(--c3)" fill-opacity="0.35" stroke="var(--c3)"/>
<rect x="528" y="128" width="144" height="36" fill="var(--c4)" fill-opacity="0.35" stroke="var(--c4)"/>
<rect x="672" y="128" width="18" height="36" fill="none" stroke="var(--c2)" stroke-dasharray="4 3"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="195" y="75">retrieval 50</text><text x="330" y="75">ranking 100</text><text x="429" y="45">re-ranking 10</text>
<text x="564" y="75" fill="var(--mute)">looks free: 140</text>
<text x="195" y="151">retrieval 50</text><text x="330" y="151">ranking 100</text>
<text x="483" y="151">network 50</text><text x="600" y="151">rendering 80</text>
<text x="682" y="121" text-anchor="end" fill="var(--c2)">10 left</text>
</g>
<line x1="690" y1="34" x2="690" y2="180" stroke="var(--ink)" stroke-width="2"/>
<text x="690" y="26" text-anchor="end" font-size="13" fill="var(--ink)">300ms budget</text>
<g stroke="var(--mute)"><line x1="150" y1="180" x2="690" y2="180"/><line x1="150" y1="176" x2="150" y2="184"/><line x1="240" y1="176" x2="240" y2="184"/><line x1="330" y1="176" x2="330" y2="184"/><line x1="420" y1="176" x2="420" y2="184"/><line x1="510" y1="176" x2="510" y2="184"/><line x1="600" y1="176" x2="600" y2="184"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="150" y="200">0</text><text x="240" y="200">50</text><text x="330" y="200">100</text><text x="420" y="200">150</text><text x="510" y="200">200</text><text x="600" y="200">250</text><text x="690" y="200">300 ms</text></g>
</svg>
<figcaption>Stage budgets in milliseconds: the model stages alone on top, the full request below. Network and rendering take 130 of the 140 that looks free, so only about 10 is unallocated.</figcaption>
</figure>

> PITFALL: "The model stages use 160ms of 300ms, so ranking can take 140ms more." The 160ms is model time only. Network and rendering take another 130ms, so only about 10ms is left.

> FIXED: Older notes showed 3B -> 100 -> 50 -> 10 as the only funnel. When retrieval returns thousands of candidates, a small pre-ranking model is added: 3B -> 5,000 -> 300 -> 50 -> 10. This system needs none, because DCNv2 scores all 100 within its 100ms (See A4.9.1).

#### Check yourself

1. Follow one request: count, model and budget at each stage. Add the network and the phone. How much of the 300ms is spare?
2. An online store's first stage finds 60% of the products a shopper would buy. The team wants to spend a quarter on a better ranker. What is the most the final list can find, and where should the effort go first?

<details><summary>Answers</summary>

1. Retrieval: 3 billion -> 100, two-tower, about 50ms. Ranking: 100 -> 50, DCNv2, about 100ms. Re-ranking: 50 -> 10, MMR, about 10ms. That is 160ms. Network about 50ms and rendering about 80ms bring it to 290ms, so about 10ms is spare.
2. At most 60%. The ranker only orders what the first stage returns, and nothing later can add a missed product back. So fix the first stage's recall first.

</details>

*Source: core A1.3 (Why Three Stages); core A1.3 (Latency Budget and Breakdown); core A4.9 (Adding a Stage: Pre-Ranking); core A4.6 (Index Sizing); core A8.3 (FAISS Index (In-Memory)); core A7.3 (Core Metrics); core A7.6 (per-head AUC and log loss); core A5.3 (Strategy 4: DeepFM); core A5.7 (Wukong); core A6.1 (Why Re-Ranking Exists); core A6.4 (Measuring Re-Ranking Impact); core A9.1 (System Integration: How Stages Work Together; feature hydration; Key Dependency: Retrieval Quality Sets Ceiling); qa Q41; review R02 #8, R02 #26, R02 #28.*

### A1.3.3 Why ranking forwards 50 and not 10


**The question.** The user sees only 10 videos. Why does ranking hand re-ranking 50?

- **Spares to pick from.** Ranking scores 100 videos but sends 50 to re-ranking, so re-ranking has spare videos to pick from.
- **Rules on the whole list.** Re-ranking applies rules on the whole list: diversity, ad slots, and moderation. Ranking can't, because it scores each video on its own.
- **10 would only allow reordering.** With only 10 videos, re-ranking can only reorder them. Reordering doesn't change diversity, because the three diversity metrics here (category entropy, creator diversity, intra-list similarity) only look at which videos are in the list, not their order. Picking 10 out of 50 is what lets re-ranking make a real change (See A6.2.2).
- **Moderation needs backups.** If a flagged video is removed, re-ranking needs a backup to fill its slot. An ad slot needs no spare, because the ad comes from the ad system (See A6.6.2).
- **Why not all 100.** Ranks 51 to 100 are the videos ranking scored lowest. 50 gives enough choice without bringing those back (See A6.2.3).

Try it: "Reorder" never changes the counts or the entropy. "Swap" brings in videos from the pool, so it does.

<figure class="viz" id="viz-A1-3-3-slate">
<div class="ctl"><button type="button" id="b132r">Reorder the 10</button><button type="button" id="b132s">Swap 2 sports for 2 news from the pool</button><button type="button" id="b132x">Start again</button></div>
<svg viewBox="0 0 720 272" role="img" aria-label="A slate of 10 videos by category, with its category counts and entropy, which change only when videos are swapped in from the pool"></svg>
<figcaption>Press "Reorder" as often as you like: the counts and the entropy never change. Press "Swap": the set changes, so both diversity numbers change.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A1-3-3-slate'),svg=f.querySelector('svg');
const C={sports:'var(--c1)',comedy:'var(--c3)',music:'var(--c4)',news:'var(--c2)'},cats=['sports','comedy','music','news'];
const start=['sports','sports','comedy','sports','music','sports','news','sports','comedy','sports'],pool0=['news','news','sports','comedy','music'];
let slate,pool,swapped,msg;
const H=s=>{let h=0;cats.forEach(c=>{const p=s.filter(x=>x===c).length/s.length;if(p>0)h-=p*Math.log(p)});return h};
const h0=H(start);
const tile=(c,x,y,w,h,fs)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${C[c]}" fill-opacity="0.22" stroke="${C[c]}"/><text x="${x+w/2}" y="${y+h/2+5}" text-anchor="middle" fill="var(--ink)" font-size="${fs}">${c}</text>`;
const draw=()=>{const n={};cats.forEach(c=>{n[c]=slate.filter(x=>x===c).length});
let big=cats[0];cats.forEach(c=>{if(n[c]>n[big])big=c});
const h=H(slate),pct=Math.round(100*h/Math.log(4)),ch=100*(h/h0-1);
svg.innerHTML=`<text x="4" y="20" fill="var(--ink)" font-size="14" font-weight="700">Served slate: 10 videos</text>`+
slate.map((c,i)=>tile(c,4+i*71.5,30,64,44,13)).join('')+
`<text x="4" y="102" fill="var(--ink)" font-size="14">Counts: ${cats.map(c=>c+' '+n[c]).join(', ')}</text>
<text x="4" y="124" fill="var(--ink)" font-size="14">Largest category: ${big}, ${n[big]} of 10</text>
<text x="4" y="146" fill="var(--ink)" font-size="14">Category entropy: ${h.toFixed(4)}</text>
<text x="4" y="168" fill="var(--c2)" font-size="14">${Math.abs(ch)>0.05?'Entropy against the start: +'+ch.toFixed(1)+'%':'Entropy against the start: no change'}</text>
<text x="4" y="196" fill="var(--mute)" font-size="13">Rest of the pool: 40 more candidates (5 shown)</text>`+
pool.map((c,i)=>tile(c,4+i*71.5,204,64,34,12)).join('')+
`<text x="370" y="226" fill="var(--mute)" font-size="13">... and 35 more</text>
<text x="4" y="264" fill="var(--ink)" font-size="14">${msg}</text>`};
const reset=()=>{slate=start.slice();pool=pool0.slice();swapped=false;msg='Start: a served slate of 10 videos.';draw()};
f.querySelector('#b132r').addEventListener('click',()=>{for(let i=slate.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=slate[i];slate[i]=slate[j];slate[j]=t}msg='Reordered: the same 10 videos in a new order. No count changed.';draw()});
f.querySelector('#b132s').addEventListener('click',()=>{if(swapped){msg='Already swapped. Press "Start again" to undo it.';draw();return}
let k=0;for(let i=slate.length-1;i>=0&&k<2;i--){if(slate[i]==='sports'){slate[i]='news';k++}}
let m=0;for(let i=0;i<pool.length&&m<2;i++){if(pool[i]==='news'){pool[i]='sports';m++}}
swapped=true;msg='Selected: 2 sports videos out, 2 news videos in from the pool. The set changed.';draw()});
f.querySelector('#b132x').addEventListener('click',reset);reset()})();
</script>
</figure>

> WEAK: Easy to mix up: ranking orders 100 by score and cuts at 50, judging each video alone. Re-ranking picks 10 of the 50 and orders them, and each pick depends on the ones before it. Quick rule: DCNv2 is ranking, MMR is re-ranking.

#### Check yourself

1. Why can't re-ranking improve diversity if it only gets 10 videos?
2. A colleague says: "Ranking does the selection, and re-ranking does the ordering." What is wrong?

<details><summary>Answers</summary>

1. It can only reorder them, and the diversity metrics look only at which videos are in the list. Reordering keeps the same 10, so every diversity number stays the same.
2. Both halves. Ranking sorts 100 by score and cuts at 50. Re-ranking picks 10 of the 50 and orders them, and each pick depends on what it already picked.

</details>

*Source: core A1.3 (Why Three Stages: why ranking passes 50 and not 10); core A6.1 (Why Re-Ranking Exists; The Re-Ranking Problem); core A6.2 (Which Stage Does What; Selection, Not Sorting; How Big Should the Pool Be?; Re-Ranking vs Ranking); core A6.8 (The Same Pattern in Other Domains); core A6.8 (The Same Algorithm in Other Domains); core A6.4 (Shannon Entropy: What It Measures); qa Q85, Q86, Q91; weakness 05 (stage attribution); review R02 #29*

### A1.3.4 Eligibility filtering at the top of the funnel

> NOTE: Not in the notes yet. Core A1.3 and the outline cover this topic (overview.html).

### A1.3.5 Online and offline components

> NOTE: Not in the notes yet. Core A1.3 and the outline cover this topic (overview.html).

### A1.3.6 Back-of-envelope sizing: QPS, storage and memory

> NOTE: Not in the notes yet. Core A1.3 and the outline cover this topic (overview.html).

#### What to remember

- 3 billion videos, a 200-300ms budget. Scoring everything takes about 35 days at 1ms per pair, and 50 minutes even at 1 million pairs per second: 10,000 times too slow.
- So the system cuts the catalog to a short candidate list first (the candidate generation problem), and runs the expensive model only on that list.
- Retrieval: 3 billion -> 100, two-tower, about 50ms, Recall@100. Ranking: 100 -> 50, DCNv2 with three heads, about 100ms, Precision@10 and nDCG@10. Re-ranking: 50 -> 10, MMR, about 10ms, diversity plus nDCG.
- The budgets add up to 160ms for the models and 290ms with the network (50ms) and rendering (80ms). Only about 10ms of the 300ms is spare.
- Retrieval goes for recall, because a missed video can't come back. Ranking goes for precision, because the user sees only 10.
- Ranking forwards 50 so re-ranking can select. Reordering a fixed 10 can't change the diversity metrics, which depend only on the set.

## A1.4 A working baseline first

Once the facts and objectives are known, what is the first system to ship, and how is it improved?

### A1.4.1 A working baseline first

> NOTE: Not in the notes yet. Core A1.4 and the outline cover this topic (overview.html).
