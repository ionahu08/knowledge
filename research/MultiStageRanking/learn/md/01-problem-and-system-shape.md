# 1 The problem and the system shape

A video recommender must choose about 10 videos for one user out of 3 billion, in about 300ms. This section shows why that forces a funnel of three stages, what the system optimizes, and why a good offline score can fail with real users.

**How this section fits.** This is the first section, so it assumes no earlier one. It answers one question: why does a recommender have the shape it has? Every later section explains one part of that shape. Section 2 teaches the training ideas that the stages reuse (See 2). These are how a network learns, the contrastive loss that trains retrieval, and how one model learns several signals at once. Section 3 covers the data: labels, features, biases, and how to split data without leaking the future into training (See 3). Sections 4, 5 and 6 follow the funnel in order. Retrieval cuts 3 billion videos to 100 (See 4). Ranking scores those 100 and forwards 50 (See 5). Re-ranking selects the 10 videos that are served (See 6). Section 7 measures the system offline and online (See 7). Section 8 runs it in production inside the latency budget (See 8). Section 9 collects the design rules that connect the stages (See 9). Section 10 covers advanced topics, such as sequence features and text and image encoders (See 10). Later sections use two facts from this section again and again. First, the catalog is too large to score in full. Second, an offline score is not an online result.

## 1.1 The scale problem

A recommender answers requests. In each request, one user opens the app and waits for a feed. The simplest design runs one good model on every video in the catalog and serves the top scores. This module computes how long that would take and compares it with the time the user waits. The module comes first because the size of that gap determines the shape of the whole system. It also names the problem the gap creates, the candidate generation problem, and the kind of design that solves it. Every stage in 1.3 exists because of this gap (See 1.3).

### 1.1.1 Why naive scoring is impossible

**The question.** Suppose the system scores every video in the catalog for one user and serves the best 10. How long does that take, and how far is it from the time the user will wait?

> EXAMPLE: One user opens the app.
>
> | Quantity | Value |
> |---|---|
> | Videos in the catalog | 3 billion |
> | Time the user will wait for the feed (the response budget) | 200-300ms |
> | User-video pairs to score for this one request | 3 billion |

Naive scoring means that one model scores every user-video pair, and then the system sorts the scores. The arithmetic takes four steps.

1. The model scores one pair. Suppose one score takes 1ms.
2. The model repeats this for all 3 billion videos. 3 billion x 1ms is 3 million seconds. That is about 35 days, for one request from one user.
3. Now suppose the system is extremely optimized, and the model scores 1 million pairs per second. 3 billion divided by 1 million is 3,000 seconds. That is 50 minutes.
4. The budget is 300ms, which is 0.3 seconds. 3,000 seconds divided by 0.3 seconds is 10,000. So even the optimized system is about 10,000 times too slow.

The figure lets you change the scoring speed. Each step of the slider makes scoring ten times faster.

<figure class="viz" id="viz-1-1-1-speed">
<div class="ctl"><label for="s111">Scoring speed</label><input type="range" id="s111" min="0" max="7" step="1" value="3"><output id="o111"></output></div>
<svg viewBox="0 0 700 190" role="img" aria-label="Time to score all 3 billion videos for one user at the chosen speed, against the 0.3 second budget, on an axis where each grid step is ten times the one before"></svg>
<figcaption>Magenta: the time to score all 3 billion videos for one user at the chosen speed. Green: the 0.3 s budget, on an axis where each grid step is ten times the step to its left.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-1-1-1-speed'),svg=f.querySelector('svg'),r=f.querySelector('#s111'),o=f.querySelector('#o111');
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

Start at 1 million pairs per second and move the slider right. Four more tenfold speed-ups are needed to reach the budget: 10 billion pairs per second. Even at that speed, scoring would use the whole 300ms. Nothing would be left for the network or for drawing the feed on the phone. Those two have budgets of about 130ms together (See 1.3.1).

**The rule.** At this scale, no model can score every video for every request. So the system must first cut the catalog down to a short list of candidates. A candidate is a video that the system is still considering for this request. Producing that short list before any expensive model runs is called the candidate generation problem.

**The solution.** The answer is a multi-stage architecture. Each stage receives a list and passes on a much shorter one.

1. A cheap first stage works on the full catalog and keeps about 100 candidates.
2. An expensive model scores only those candidates.
3. A final stage picks the few videos that are shown.

Each stage divides the count by a factor: 3 billion becomes 100, then 50, then 10 (See 1.3.1). A reduction by factors like this is called geometric reduction. The expensive model sees 100 videos instead of 3 billion, so it can spend much more time on each video.

**What goes wrong.** A single end-to-end model would be simpler: one complex model scores every video, and the top 10 are served. Step 2 above shows its cost. At 1ms per pair, one request takes about 35 days. A faster machine is not enough either. Hardware 100 times faster than the optimized case turns 50 minutes into 30 seconds, and that is still 100 times the budget. So the arithmetic rules out the single complex model.

> KEY: Scoring all 3 billion videos takes 50 minutes even at 1 million pairs per second, and the user waits 0.3 seconds. So the system must cut the catalog to a short candidate list before any expensive model runs.

#### Check yourself

1. Walk through the arithmetic for one user at 1 million pairs per second. How long does scoring the full catalog take, and how many times the 300ms budget is that?
2. An online store has 300 million products and a 200ms budget. Its model scores 1 million pairs per second. How long would scoring every product take for one shopper, and what does that tell you about the store's design?
3. A teammate wants to build one model now and speed up the hardware later until it can score the whole catalog in 300ms. What speed would the hardware need, and what would that leave for the rest of the request?

<details><summary>Answers</summary>

1. 3 billion pairs at 1 million per second is 3,000 seconds, which is 50 minutes. The budget is 0.3 seconds, and 3,000 / 0.3 = 10,000. So the optimized case is about 10,000 times too slow.
2. 300 million / 1 million per second is 300 seconds, which is 5 minutes. The budget is 0.2 seconds, so that is 1,500 times too slow. The store needs the same design: a cheap first stage that cuts the catalog to a short list, and an expensive model only on that list.
3. The hardware would need to score 10 billion pairs per second, which is 10,000 times the optimized case. At that speed, scoring alone uses the full 300ms. The network and the phone also have budgets of about 130ms (See 1.3.1), so the request would still be over budget.

</details>

*Source: core 1.1 (The Scale Problem; Why Three Stages); qa Q1, Q41.*

#### What to remember

- The catalog has 3 billion videos, and the response budget is 200-300ms.
- Scoring every user-video pair at 1ms each takes about 35 days for one request.
- Even at 1 million pairs per second it takes 3,000 seconds (50 minutes), about 10,000 times too slow.
- So the system must cut the catalog to a short candidate list first. This is the candidate generation problem.
- The answer is a multi-stage design: cheap work on the long list, expensive work on the short list.
- One complex end-to-end model is ruled out, because it would take days per request.

## 1.2 What the system optimizes

Module 1.1 fixed what the system can afford. This module asks what a good recommendation is. A model can only be trained toward something the platform can measure, and the platform measures user actions. This system uses three actions: a click, the time spent watching, and strong engagement: a like, a share or a rewatch. The three differ in how fast they arrive, how much data they give, and how easy they are to fake. This module compares them and shows why the system uses all three. It then separates these training signals from the platform's goals: retention, DAU and revenue. Last, it shows why one model learns all three signals, and what that costs. It comes before the funnel in 1.3, because each stage of the funnel is trained and measured against these signals.

### 1.2.1 Three signals, not one

**The question.** Which user actions tell the system that a recommendation was good? Why is one of them not enough? And if only one can be used today, which one?

Each time a video is shown to a user, the system records an impression. Three signals are measured on impressions:

- **Click-through rate (CTR)** is the fraction of impressions that users click. A click is the immediate sign of interest.
- **Watch time** is how long the user watches after the click. It is the sign of satisfaction.
- **Strong engagement** means likes, shares and rewatches. It is the sign of intent and quality.

> EXAMPLE: Two videos, each shown to users 100 times.
>
> | | Video 1: honest cooking video | Video 2: shocking thumbnail, "YOU WON'T BELIEVE THIS" |
> |---|---|---|
> | Clicks per 100 shown | 5 | 20 |
> | Watch time per click | 4 minutes (240 s) | 6 seconds |
> | Total seconds watched | 5 x 240 = 1,200 | 20 x 6 = 120 |

<figure class="viz" id="viz-1-2-1-clickbait">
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

By clicks, Video 2 is four times better. By seconds watched, Video 1 is ten times better. So the two signals rank these videos in opposite orders. Now take each signal alone and follow what a model trained on it does.

1. **CTR alone.** The ranking model is trained on clicks only. Its labels say that Video 2 earned 20 clicks and Video 1 earned 5. Nothing in those labels records that Video 2's viewers left after 6 seconds. So the model ranks videos like Video 2 higher, and each retrain ranks them higher still. The model becomes a clickbait optimizer. Users keep receiving videos that do not deliver what the thumbnail promised, and they leave the platform. Each such click is a false positive: the log records a click, but the user did not want the video.
2. **Watch time alone.** Watch time is harder to fake. A misleading thumbnail can produce a click, but it does not produce four minutes of watching. So watch time is correlated with quality. Its costs are delay and noise. A watch-time label exists only when the user stops watching, 5 to 30 minutes after the impression. The click, the first sign of interest, comes seconds after the impression. So a model trained on watch time alone misses that early interest and gets slow feedback. Raw seconds also favour long videos (See 3.2.3).
3. **Engagement alone.** Likes, shares and rewatches are the strongest sign of quality. But they occur on only 2-5% of views. So 100 views give the model only 2 to 5 positive labels, and those labels arrive an hour or more later. Engagement alone is too sparse to train on.

| Signal | What it shows | When the label is known | How much data | Main weakness |
|---|---|---|---|---|
| CTR | interest | within minutes (the tap itself takes seconds) | abundant: every impression gets a label | clickbait and false positives |
| Watch time | satisfaction | 5-30 minutes after the impression | one value per click | delayed and noisy |
| Strong engagement | intent and quality | an hour or more | positive on only 2-5% of views | sparse and delayed |

<figure class="viz" id="viz-1-2-1-arrival">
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

**The rule.** The three signals measure three different things: CTR measures interest, watch time measures satisfaction, and engagement measures quality. Each one alone fails in its own way. So the system uses all three together. One model can learn all three at once with three output heads (See 1.2.3). Or the three can be combined into one label, such as `positive = (click AND watch>30s) OR engagement`. Here watch>30s means the user watched for more than 30 seconds. The two approaches are compared in section 2 (See 2.3). At serving time, the ranking model's three predictions are blended into one score (See 5.5.3).

**Ship click first when only one signal can ship.** The reasons come from the table.

1. Click is fast, because it has almost no feedback delay. The label is final within minutes, while watch time arrives 5-30 minutes late and engagement an hour or more late. So the team can train and iterate right away.
2. Click is dense. Every impression produces a click label, clicked or not.

Click has two known costs: clickbait risk, and a weak signal of quality. So watch time comes next, as the guardrail. A guardrail is a metric that must not get worse while the main metric improves. Watch time detects clickbait drift, the failure that click-only training produces.

> PITFALL: Watching CTR to detect clickbait. Clickbait drift raises CTR, because the model is trained to produce clicks. In one example, 100 impressions gave 8 clicks with 195 seconds of average watch on a Monday, and 11 clicks with 150 seconds two weeks later. CTR went up and watch time per click went down. So the warning sign is CTR rising while watch time per click falls (See 3.2.6).

**Same pattern elsewhere.** An online store faces the same choice. Purchases happen within 7 days of the impression, and returns within 30 days of the purchase. So the label "purchased and not returned" is final only 37 days after the impression. The store trains often on a faster signal, such as add-to-cart or purchase, and trains the full label only on impressions older than 37 days. In both settings the fastest label is the weakest sign of value, and the most reliable label arrives last. So the system trains on the fast signal and checks it against the slower one.

#### Check yourself

1. Use the two videos: 5 clicks x 240 seconds against 20 clicks x 6 seconds. Walk through what a click-only model learns from them, and what watch time shows instead.
2. A job site can train on three signals: "applied" (known within minutes, common), "shortlisted by the employer" (known within days) and "hired" (known within weeks, rare). Which would you train on first, what does it cost, and what would you add next?
3. Engagement is the highest-value signal. Why not train on it alone?

<details><summary>Answers</summary>

1. The click-only model's labels say that Video 2 earned 20 clicks and Video 1 earned 5. So it learns to rank Video 2 above Video 1, by a factor of 4 in clicks. Nothing in its labels shows that Video 2's viewers left after 6 seconds. Watch time gives the opposite order: 1,200 seconds for Video 1 and 120 for Video 2, ten times more for the honest video.
2. Train on "applied" first, for the same reasons as click: it is fast and dense, so the model can be trained and improved right away. The cost matches clickbait: postings that attract applications but lead nowhere get promoted. Add "shortlisted" next as the guardrail, because it is slower but closer to real value. "Hired" plays the role of engagement: the most valuable, but too rare and too slow to train on alone.
3. Engagement occurs on only 2-5% of views, so 100 views give only 2 to 5 positive labels. Those labels also arrive an hour or more late. So the model gets too few positives, too slowly, to learn from engagement alone.

</details>

*Source: core 1.1 (Business Objectives and Metrics); core 2.4 (Watch Time Metric and Normalization; Multi-Task vs Composite Labels); core 2.5 (Feedback Delay); qa Q4, Q5, Q7, Q42; review R02 #6, R01 #15.*

### 1.2.2 Training labels and business goals

**The question.** The platform wants users who come back, and it wants money. Why does the ranker train on clicks, watch time and engagement instead? And how is each kind of metric evaluated?

Retention, DAU and revenue are the real goals, but they cannot be training labels. So the system checks them in a different place: the A/B test that decides whether a model ships. The reasons come in six steps: what a label is, how labels differ from goals, how each kind is evaluated, why each goal fails as a label, how the A/B test reads them, and how the wider set of metrics compares.

**1. A label belongs to one impression.** A training label is the answer stored with one training row, and the ranker learns to predict it. The ranker scores one (user, video) pair at a time. So each training row is one impression, and each label must belong to that impression.

> EXAMPLE: A user opens the app on Monday and is shown 200 videos. Each impression is one training row.
>
> | Monday's row | Click | Watch>30s | Engagement |
> |---|---|---|---|
> | Video 1 | 1 | 1 | like |
> | Video 2 | 0 | 0 | none |
> | ... | ... | ... | ... |
> | Video 200 | 1 | 0 | none |

Each value records what the user did with one video. Each value is known within minutes to an hour. So each one can be the label of its row.

**2. ML metrics and business goals are different numbers.** An ML metric is a number the model is trained on or scored on: the three labels, and scores of how well the model predicts them. A business goal is what the company wants: users who come back, and money. Four goals appear below:

- **D7 retention** is the share of users who come back on day 7.
- **DAU** (daily active users) is the number of users who open the app on a given day.
- **Revenue** here comes from ads and subscriptions.
- **ROI** (return on investment) is money earned divided by money spent, such as a campaign's sales divided by its ad spend.

| | ML metrics | Business goals |
|---|---|---|
| Examples | click, watch>30s, engagement; AUC and log loss of their predictions | retention, DAU, revenue, ROI |
| Belongs to | one impression | the user, the platform or a campaign |
| Known after | minutes to an hour | days to weeks |
| Used by | the trainer, which optimizes it directly | the team, which checks it before a model ships |

The labels are proxies. A proxy is a measurable signal used in place of what the platform cares about. The model only sees the labels. So whether a better label also gives a better goal must be checked separately.

**3. Offline evaluation checks the ML metrics, and the A/B test checks the goals.**

1. **Offline evaluation** runs before any user sees the new model. The team scores the model's predictions against the labels in a held-out log. Each head gets AUC and log loss. AUC is the chance that a head scores a random positive above a random negative. Log loss measures how close the predicted probabilities are to the labels. The ranked list gets ranking scores such as Precision@10 and nDCG@10 (See 1.4.1).
2. **The A/B test** gives the new model to one group of real users and keeps the current model for a control group, for two whole weeks (See 5.5.4). Only real users can show whether people come back and whether money comes in.

Offline evaluation comes first, because it is cheap and needs no users. But it cannot see the goals, and a model can score well offline and still do worse with real users (See 1.4.1). So the A/B test decides whether a model ships. It also measures the label metrics again, on live traffic.

**4. Why each goal is not an ML metric.** Take the four goals one at a time.

1. **Retention.** Add a fifth column to the example: "came back on Tuesday?". The user did come back, so the answer is yes. But it is one answer for the whole day, and it belongs to the user, not to any one video. Suppose the trainer copies "yes" into all 200 rows. Then Video 2, which the user skipped, gets the same label as Video 1, which the user liked. So the label cannot tell a good recommendation from a bad one. Retention is also slow: D7 retention exists only 7 days after the day it measures.
2. **DAU.** DAU is one count per day for the whole platform, about 10 million users here. It has retention's problem summed over every user. One number for all of a day's impressions cannot say which impression was good.
3. **Revenue.** Ads enter the feed through a reserved slot at re-ranking (See 6.7.2). A subscription belongs to the user. So no impression of a normal video has its own revenue label.
4. **ROI.** ROI is a ratio of two totals: money earned over money spent, across a whole campaign or period. One impression has no ROI of its own. So ROI cannot be a label either.

All four belong to the user, the platform or a campaign, and all four take days to weeks. The click label is final within minutes.

<figure class="viz" id="viz-1-2-2-when-known">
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

**5. The A/B test reads three tiers.** The analysis sorts its metrics into three tiers. Churn is the share of users who stop using the app. Session length is how long one visit to the app lasts.

| Tier | Metrics | Its role in the ship decision |
|---|---|---|
| Primary | CTR, watch time, engagement rate | what the change targets; it must improve |
| Guardrail | DAU, session length, D7 retention, churn | what the change does not target; it must not get worse |
| Business | revenue (ads, subscriptions), creator satisfaction | reported, so the decision accounts for money and for creators |

The model ships only when a primary metric improves, the guardrails are stable or up, and the business metrics are positive. The primary tier holds the live versions of the three labels. DAU is a guardrail here, not the target. One ranking change rarely moves DAU measurably in two weeks, because most users return out of habit. So as a primary metric, DAU would make almost every test read "no effect". As a guardrail, it still catches damage that the three labels miss. This system does not track ROI. A company that does reads it in the business tier.

**6. The wider set of metrics.** Other platforms measure more than these. The same two questions place each metric: does it belong to one impression, and how soon is it known?

| Metric | Belongs to | Known after | Strength | Weakness | Role in this system |
|---|---|---|---|---|---|
| CTR | one impression | minutes | dense: every impression gets a label | clickbait | training label; primary |
| Watch time | one click | 5-30 minutes | harder to fake than a click | delayed and noisy; raw seconds favour long videos | training label (watch>30s); primary |
| Completion rate | one click | 5-30 minutes | removes the long-video advantage of raw seconds | favours short videos | monitoring metric |
| Strong engagement | one impression | an hour or more | the strongest sign of quality | positive on only 2-5% of views | training label; primary |
| Conversion (purchase, booking) | one impression | days | closest to revenue | sparse and delayed | not in this system |
| DAU, D7 retention, churn, session length | the user or the platform | days to weeks | long-term satisfaction | no single impression earned it | guardrail |
| Revenue, creator satisfaction | the platform | days to weeks | the business goal | not tied to one normal video | business metric |
| ROI | a campaign or the business | days to weeks | money earned per money spent | a ratio of totals: no impression has one | not tracked |
| Rating | one (user, item) pair | when the user rates | an explicit judgment | only some users rate | not collected |

Three notes on the table:

- **Dwell time** is the general name for the time a user spends on an item: a page, an article or a product. Watch time is dwell time for video.
- **Completion rate** is the share of the video that the user watched. It fixes one bias and adds another. Raw seconds favour long videos. Completion rate favours short ones, because a short video is easier to finish. A user who leaves after 15 seconds gives a 30-second video 15 / 30 = 50% and a 10-minute video 15 / 600 = 2.5% (See 3.2.3).
- **Ratings** are not collected in this system. A short-video feed learns from what users do. The like is its explicit signal, and the engagement head predicts it. A site with star ratings can train on them, because a rating belongs to one (user, item) pair. But only some users rate, so the labels are sparse, as engagement's are.

**The rule.** Train on signals that belong to one impression and are known within minutes to an hour, and score them offline, because only those can be labels. Check the goals that belong to the user, the platform or a campaign in the A/B test, because a label can improve while a goal gets worse.

**What goes wrong.** A model can improve a label and still hurt a goal. In one A/B test, Treatment C raised engagement by 18.8% while DAU fell by 0.5% (See 5.5.4). Read by engagement alone, C is a large win. The DAU guardrail stopped it: C went to investigation, with at least two more weeks to see whether the drop held. The same gap appears twice more on this page. The feedback loop raises clicks while the product gets worse (See 1.4.2). And watch time is a delayed proxy for satisfaction (See 1.4.3).

> PITFALL: Making DAU the primary metric of a ranking test. One ranking change rarely moves DAU measurably in two weeks, so almost every test would read "no effect". For a ranking change, DAU is a guardrail: it is checked for harm, and the primary metrics decide. The tier belongs to the experiment. For a re-engagement change, such as notifications or reminder emails, DAU or retention is the primary metric, because that change targets it.

**Same pattern elsewhere.** An online store trains on purchases, because each purchase belongs to one impression, although it arrives days later. The store's goal is customers who come back and buy again. That goal belongs to the customer, so the store checks it in the A/B test, as this system checks DAU. In both settings, a proxy that belongs to one impression is the label, and the goal is checked in the A/B test.

#### Check yourself

1. A user is shown 200 videos on Monday and comes back on Tuesday. Walk through what happens if "came back on Tuesday" is copied into all 200 training rows as the label. Where does the system check Tuesday's return instead?
2. A music app trains its ranker on "song played for more than 30 seconds". The company's goal is the number of paying subscribers. Where does that goal enter, and why not as a label?
3. In a two-week test, a new ranker raises engagement by 18.8%, and DAU falls by 0.5%. A teammate says the DAU drop can be ignored, because one ranking change rarely moves DAU. What does the tier rule say, and what happens to this arm?

<details><summary>Answers</summary>

1. All 200 rows get label 1. Video 2, which the user skipped, gets the same label as Video 1, which the user liked. So the label carries no information about which recommendation was good, and the ranker cannot learn from it. The return belongs to the user, so the A/B test checks it. DAU and D7 retention are guardrails there: they are compared between the users who got the new model and the control group.
2. A subscription belongs to the user, not to one song play. So no single play can carry it as a label, in the same way that no single video earned Tuesday's return. The app trains on the per-play signal, which is known within minutes. It checks paying subscribers in the A/B test, as a business metric.
3. "DAU rarely moves" is the reason DAU is a guardrail and not the primary metric. It is not a reason to ignore a drop. A guardrail must not get worse, and here it fell. So the arm does not ship as it is. This is Treatment C (See 5.5.4). The decision there is to investigate, with at least two more weeks to see whether the drop holds.

</details>

*Source: core 1.1 (Business Objectives and Metrics: Signals and goals); core 4.2 (Per-signal metrics); core 6.1 (Terminology: Offline, Online, Production); core 4.3 (Step 4: Measure metrics; Why DAU and retention are guardrails, not primary; Treatment C); core 2.4 (Raw Duration vs Completion Rate); core 5.3 (Ad placement); review R02 #24, R01 #20.*

### 1.2.3 One model for three signals: what it gains and what it costs

**The question.** The ranker learns click, watch time and engagement in one model with three heads. Why one model, and not three separate models? And what does sharing cost?

One model shares its layers across the three signals. So the plentiful click and watch labels train the same layers that the rare engagement prediction reads. The system also trains and serves one model instead of three. The cost is that two signals can pull the shared layers in opposite directions. Loss weights do not fix that, and a change of architecture does.

Two designs are compared. A head is a small final layer that turns the shared numbers into one prediction (See 5.2.1).

- **Three separate models.** A click model, a watch model and an engagement model. Each has its own layers and learns only from its own labels.
- **One model, three heads.** Shared layers turn each user-video pair into a list of numbers. Three heads read that list: one predicts click, one predicts watch>30s, and one predicts engagement.

<figure class="viz" id="viz-1-2-3-shared">
<svg viewBox="0 0 700 240" role="img" aria-label="Three separate models, each with its own layers and one output, beside one model whose shared layers feed three small heads">
<defs><marker id="arr-1-2-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<line x1="350" y1="8" x2="350" y2="232" stroke="var(--line)"/>
<text x="20" y="24" font-size="14" font-weight="700" fill="var(--ink)">Three separate models</text>
<text x="370" y="24" font-size="14" font-weight="700" fill="var(--ink)">One model, three heads</text>
<g fill="var(--soft)" stroke="var(--mute)"><rect x="20" y="40" width="90" height="64" rx="4"/><rect x="130" y="40" width="90" height="64" rx="4"/><rect x="240" y="40" width="90" height="64" rx="4"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="65" y="77">own layers</text><text x="175" y="77">own layers</text><text x="285" y="77">own layers</text></g>
<rect x="370" y="40" width="310" height="64" rx="4" fill="var(--c1)" fill-opacity="0.15" stroke="var(--c1)"/>
<text x="525" y="68" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">shared layers</text>
<text x="525" y="88" font-size="13" fill="var(--mute)" text-anchor="middle">trained by all three labels</text>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-1-2-3)"><line x1="65" y1="104" x2="65" y2="124"/><line x1="175" y1="104" x2="175" y2="124"/><line x1="285" y1="104" x2="285" y2="124"/><line x1="425" y1="104" x2="425" y2="124"/><line x1="525" y1="104" x2="525" y2="124"/><line x1="625" y1="104" x2="625" y2="124"/></g>
<g fill="var(--panel)" stroke="var(--c1)"><rect x="20" y="126" width="90" height="28" rx="4"/><rect x="130" y="126" width="90" height="28" rx="4"/><rect x="240" y="126" width="90" height="28" rx="4"/><rect x="380" y="126" width="90" height="28" rx="4"/><rect x="480" y="126" width="90" height="28" rx="4"/><rect x="580" y="126" width="90" height="28" rx="4"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="65" y="145">click</text><text x="175" y="145">watch&gt;30s</text><text x="285" y="145">engagement</text><text x="425" y="145">click</text><text x="525" y="145">watch&gt;30s</text><text x="625" y="145">engagement</text></g>
<text x="20" y="184" font-size="13" fill="var(--ink)">3 full forward passes per candidate</text>
<text x="20" y="204" font-size="13" fill="var(--mute)">each model learns only from</text>
<text x="20" y="222" font-size="13" fill="var(--mute)">its own labels</text>
<text x="370" y="184" font-size="13" fill="var(--ink)">1 shared forward pass, then 3 small heads</text>
<text x="370" y="204" font-size="13" fill="var(--mute)">every label trains the layers</text>
<text x="370" y="222" font-size="13" fill="var(--mute)">that the engagement head reads</text>
</svg>
<figcaption>Left: three models, each with its own layers. Right: one model whose shared layers feed three small heads. Each candidate needs three forward passes on the left and one on the right.</figcaption>
</figure>

> EXAMPLE: Take 1,000 views from the training data. Every view has a click label and a watch label. Engagement is positive on only 2-5% of views, so 20 to 50 of the 1,000 views have an engagement positive.
>
> | Design | What trains the layers that the engagement prediction reads |
> |---|---|
> | Three separate models | only the 1,000 engagement labels, with 20 to 50 positives |
> | One model, three heads | all three sets of labels: 1,000 click labels, 1,000 watch labels and the 1,000 engagement labels |

The mechanism, step by step:

1. **The separate engagement model** learns from its own labels only. Its 1,000 views give it 20 to 50 positives, and engagement alone is too sparse to train on (See 1.2.1).
2. **The shared model's trainer** adds the three losses with loss weights. So each update changes the shared layers using all three labels (See 5.2.1).
3. Click and watch labels come with many more positives than engagement labels. So they give the shared layers far more examples to learn from, such as which users like cooking videos.
4. **The engagement head** reads the same shared numbers. So it starts from what the click and watch labels taught, and it does not depend on its 20 to 50 positives alone. This is positive transfer: one task helps train another (See 2.3.2). It also works as regularization. Regularization is anything that keeps a model from fitting a few training examples too closely. Here the click and watch labels keep the shared layers from being fit to the few engagement positives alone.
5. **At serving**, the shared model runs the shared layers once per candidate, then three small heads. Three separate models need three full forward passes per candidate. They are also three models to train, deploy and monitor.

| | Three separate models | One model, three heads |
|---|---|---|
| What trains the engagement prediction | its own labels: 2-5% positive | all three signals, through the shared layers |
| Relationships between the signals | not learned: the models share nothing | learned in the shared layers |
| Forward passes per candidate | three full ones | one through the shared layers, then three small heads |
| Models to train, deploy and monitor | three | one |
| Blend weights A/B tested without a retrain | yes | yes |
| Conflict between signals | none: each model has its own layers | possible: the signals share layers |
| Loss weights to set | none: one loss per model | one per head |

**The rule.** Share layers when a rare, valuable signal sits next to plentiful, related ones. The plentiful signals train the shared layers, and the rare signal gains from them.

**What goes wrong.** Sharing has two costs.

1. **Signals can conflict.** This is negative transfer: two tasks push the shared layers in opposite directions. A short promo video gets clicks from curiosity, and users leave without engaging. On such videos the click loss pushes the shared numbers toward "show more promo videos", and the engagement loss pushes them the other way (See 2.3.2 for the worked numbers). To detect it, the team trains each head alone once. If a head predicts its label worse in the shared model than alone, sharing hurt it (See 2.3.3). The fix is architecture. MMoE (multi-gate mixture of experts) gives the model several expert networks and one gate per task, so conflicting tasks can use different experts. PLE adds experts that belong to one task only (See 2.3.6).
2. **More settings to tune.** Each head needs a loss weight. This system sets them from class balance: 2.0 for click, 3.3 for watch and 50.0 for engagement (See 5.2.3). At a hundred heads, the weights can no longer be set by hand (See 2.3.6).

> PITFALL: Raising a loss weight to fix two conflicting heads. A loss weight decides how much each task counts when the tasks compete for the shared layers. It does not let both tasks win. If click and engagement pull the shared layers in opposite directions, a larger engagement weight improves engagement predictions at the cost of click predictions. Weights fix scale, and architecture fixes conflict.

**Same pattern elsewhere.** An online store has the same shape: clicks on products are common, and purchases are rare. In one shared model, the click labels train the layers that the purchase head reads. When tasks conflict, the same fix applies: YouTube's published multi-task ranker uses MMoE (Zhao et al., RecSys 2019). The general principle: share layers between related signals, and give conflicting signals separate experts.

#### Check yourself

1. Walk through how click labels change the engagement prediction in the shared model. Why does the same not happen with three separate models?
2. A job site predicts "applied" (common) and "hired" (rare) for each job shown to a user. Should it train one shared model or two separate ones? What does sharing gain, and what should the team check after training?
3. In the shared model, click and engagement pull the shared layers in opposite directions on short promo videos. A teammate raises engagement's loss weight from 50 to 100. What changes, and what would fix the conflict?

<details><summary>Answers</summary>

1. The trainer adds the click, watch and engagement losses, so the click loss changes the shared layers at every update. The engagement head reads those shared layers. So what the click labels taught about the user's interests becomes part of the engagement head's input, and the engagement prediction changes with it. With three separate models, the click model's layers belong to the click model only. The engagement model learns from its own labels, with 2-5% positives.
2. One shared model. "Applied" plays the role of click: it is common, so it trains the shared layers that the "hired" head reads. "Hired" plays the role of engagement: rare and valuable. After training, the team trains each head alone once and compares. If the "hired" head predicts worse in the shared model than alone, the two tasks conflict. Then the fix is architecture, such as MMoE, and not a larger weight.
3. The weight decides how much engagement counts when the two tasks compete for the shared layers. So engagement wins more often, and click predictions get worse. The conflict stays, because both tasks still pull the same shared numbers in opposite directions. Over-weighting has a further cost (See 2.3.5). The fix is architecture: MMoE or PLE lets the two tasks use different experts, so they stop competing for the same numbers.

</details>

*Source: core 4.2 (Why Multi-Task?: Advantage 3, Transfer learning); core 4.1 (Approach 3: Weighted Ensemble at Serving); core 1.4 (Task Relationships: Positive vs Negative Transfer; Multi-Task Weighting at Scale; Conflict: architecture, not weights; Detecting negative transfer without reading curves); qa Q6, Q29, Q30, Q31, Q69; review R02 #25.*

#### What to remember

- CTR measures interest. It is fast and abundant, and it is open to clickbait.
- Watch time measures satisfaction. It is harder to fake, but it arrives 5-30 minutes late and is noisy.
- Strong engagement measures quality, but it is positive on only 2-5% of views and arrives an hour or more late.
- Each signal alone fails: CTR becomes a clickbait optimizer (in the example, 4x the clicks and one tenth of the watch time), watch time gives slow feedback, and engagement is too sparse to train on.
- Ship click first when only one signal can ship, then add watch time as the guardrail against clickbait drift.
- A label belongs to one impression. Retention, DAU, revenue and ROI are business goals that no single impression earned, so they cannot be labels. Offline evaluation scores the labels; the A/B test checks the goals: DAU and retention as guardrails, revenue as a business metric.
- A label can improve while a goal gets worse: Treatment C raised engagement by 18.8% while DAU fell by 0.5%, so it went to investigation instead of shipping.
- One model with three heads lets the plentiful click and watch labels train the layers that the rare engagement head reads. Its costs are conflict between signals, which needs architecture (MMoE, PLE) rather than a larger weight, and a loss weight per head.

## 1.3 The funnel: three stages

Module 1.1 showed that no single model can score the catalog in time. Module 1.2 named the three signals that define a good result. This module puts the two together. The work is split into three stages: retrieval, ranking and re-ranking. Each stage gets a share of the time budget, a model that fits that share, and a metric that matches its job. The module also explains two choices that look odd at first. Ranking hands on 50 videos although the user sees only 10. And retrieval draws its candidates from five sources instead of one model.

### 1.3.1 Jobs, candidate counts and latency per stage

**The question.** What does each stage do, on how many candidates, and in how much time? And why does each stage use a different metric?

> EXAMPLE: One request, followed through the system. The user opens the app, and 10 videos must appear on the phone.
>
> | Stage | Job | Count in -> out | Time budget | Model | Metric |
> |---|---|---|---|---|---|
> | Retrieval | find relevant candidates | 3 billion -> 100 | about 50ms | simple (two-tower) | Recall@100 |
> | Ranking | score precisely | 100 -> 50 | about 100ms | complex (DCNv2, multi-task) | Precision@10, nDCG@10 |
> | Re-ranking | select the final slate | 50 -> 10 | about 10ms | simple (MMR) | diversity + nDCG |

<figure class="viz" id="viz-1-3-1-funnel">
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

The request moves through four steps.

1. **Retrieval** receives the request. A two-tower model turns the user into a list of 64 numbers, called an embedding. Every video's embedding was computed in advance. A search index finds the 100 videos whose embeddings best match the user's. This index does approximate nearest neighbor (ANN) search. It skips most of the catalog, so it is fast, but it can miss some good matches (See 4.1.1). Retrieval has a budget of about 50ms.
2. **Ranking** receives the 100 candidates. A complex model, DCNv2, scores each one from many user and video features. It has three outputs, one for each signal (See 1.2.1), so it is a multi-task model. Ranking sorts the 100 by score and forwards the top 50. Its budget is about 100ms.
3. **Re-ranking** receives the 50. A simple algorithm, MMR, picks 10 videos that score well and are not too similar to each other, and it puts them in order. MMR stands for maximal marginal relevance (Carbonell and Goldstein, SIGIR 1998). Its budget is about 10ms.
4. **Serving** sends the 10 videos to the phone, and the phone draws the feed.

Each stage hands the next one a shorter list with more information per video:

| Stage | Receives | Hands on |
|---|---|---|
| Retrieval | 1 user, and 3 billion video embeddings of 64 numbers each, computed in advance | 100 video IDs, with relevance scores |
| Ranking | 100 candidates, each with user and video features | the top 50, each with 3 predictions: click, watch, engagement |
| Re-ranking | 50 scored candidates | 10 videos, chosen and ordered |

**Why each stage has its own metric.** The table uses three metrics. Recall@100 counts the videos this user would engage with, and reports the fraction of them that are among the 100 retrieved. Precision@10 is the fraction of the 10 shown videos that the user engages with. nDCG@10 is a score between 0 and 1. It is higher when the engaged videos are near the top of the 10 (See 7.3).

- **Retrieval optimizes recall.** Retrieval can make two kinds of mistake. It can include a marginal video: ranking then scores it low and drops it, so the cost is small. Or it can miss a good video: no later stage can add it back, because ranking only scores what retrieval returns. So missing is the expensive mistake, and retrieval is tuned to miss as little as possible. At 60% retrieval recall, the whole system can find at most 60% of the videos the user would engage with.
- **Ranking optimizes precision.** The user sees only the top 10, so ranking is judged on how many of those 10 are good. Ranking also has the largest time share, 100ms for 100 videos, so it can afford a complex model.
- **Re-ranking uses diversity plus nDCG.** Its job concerns the list as a whole, so it is measured on the whole list. Diversity measures how varied the 10 are, and nDCG measures how well they are ordered (See 1.3.2).

**The latency budget.** Each stage has a time budget: the most time it may take. The three model stages have budgets of 50 + 100 + 10 = 160ms. That covers model time only. A request also spends time on the network: about 50ms for load balancing and RPC, which are the calls between services. Then the phone needs about 80ms to render the feed, which means drawing it on the screen. So the budgets add up to 160 + 50 + 80 = 290ms, against a total budget of 300ms. Most requests finish well under these budgets. The median request takes about 120ms: half of all requests are faster than that (See 8.1.1).

<figure class="viz" id="viz-1-3-1-budget">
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

The budgets add up to 290ms, so only about 10ms of the 300ms is unallocated. The slowest requests use close to every budget at once. So a stage that runs more than 10ms over its budget pushes those requests past 300ms. Ranking at 150ms instead of 100ms brings their total to 340ms. That is 40ms over the 300ms budget. The latency alert reports it, and users notice the delay. Retrieval at 60ms brings it to exactly 300ms, with no margin left. Section 8 covers the budget with its percentiles and alerts (See 8.1.1).

> PITFALL: Subtracting 160ms from 300ms and planning a ranking model that uses the 140ms "left over". The 160ms covers the model stages only. The network and rendering take another 130ms, so only about 10ms is left.

> FIXED: Earlier versions presented 3B -> 100 -> 50 -> 10 as the only shape of the funnel. A system whose retrieval returns thousands of candidates adds a small pre-ranking model before the full ranker: 3B -> 5,000 -> 300 -> 50 -> 10. This system needs none, because DCNv2 scores all 100 candidates within its 100ms budget (See 4.9.1).

#### Check yourself

1. Follow one request through the three stages: the count, the model and the time budget at each stage. Then add the network and the rendering. How much of the 300ms is unallocated?
2. An online store's first stage finds 60% of the products a shopper would buy. The team plans to spend a quarter on a better ranker. What is the most the store's final list can find, and where should the effort go first?
3. A teammate wants a ranking model that takes 200ms, "because the model stages only use 160ms of 300ms". What is the end-to-end total?

<details><summary>Answers</summary>

1. Retrieval cuts 3 billion videos to 100 with a two-tower model, with a budget of about 50ms. Ranking scores the 100 with DCNv2 and forwards 50, with about 100ms. Re-ranking selects 10 of the 50 with MMR, with about 10ms. The model stages add up to 160ms. The network adds about 50ms and rendering about 80ms, so the budgets add up to about 290ms, and about 10ms is unallocated.
2. At most 60%, because the ranker only scores what the first stage returns. A perfect ranker can only order the 60% it receives, and no later stage can add a missed product back. So the effort should go to the first stage's recall first, and to ranking precision second.
3. 50 + 200 + 10 + 50 + 80 = 390ms, which is 90ms over the 300ms budget. Even 150ms for ranking gives 340ms.

</details>

*Source: core 1.1 (Why Three Stages); core 6.3 (Latency Budget and Breakdown); core 3.8 (Adding a Stage: Pre-Ranking); core 6.1 (Core Metrics); core 7.2 (System Integration: How Stages Work Together; Key Dependency: Retrieval Quality Sets Ceiling); qa Q41; review R02 #8.*

### 1.3.2 Why ranking forwards 50 and not 10

**The question.** The user sees 10 videos. Why does ranking hand re-ranking 50 candidates instead of its top 10?

Ranking forwards 50 so that re-ranking can choose which 10 to serve. The reason starts with how ranking scores. Ranking scores each video on its own. The score of a video depends on the user and that video, and on nothing else. This is called pointwise scoring. So ranking's scores contain no information about whether its top 10 repeat each other. "Six of the 10 are sports" is a fact about the list, and no single video's features contain it.

> EXAMPLE: The top of ranking's 50-video pool.
>
> | Rank | Video | Score | Category | Creator |
> |---|---|---|---|---|
> | 1 | Video_A | 0.92 | sports | creator_1 |
> | 2 | Video_B | 0.91 | sports | creator_1 |
> | 3 | Video_C | 0.88 | comedy | creator_4 |
> | 4 | Video_D | 0.87 | sports | creator_9 |
> | 5 | Video_E | 0.85 | music | creator_7 |
>
> Video_B has the same creator and the same category as Video_A. Three of the top four are sports.

Re-ranking serves Video_A first, then Video_C, then Video_E. Video_B has the second-highest score in the pool, and it is not in the top three. Re-ranking left it out of the top three, because it nearly duplicates Video_A. A stage that could only reorder the top 10 would have had to keep it.

Now count diversity on a whole slate. A slate is the list of 10 videos served together. Take a slate with 6 sports, 2 comedy, 1 music and 1 news video. The figure has two buttons. The first reorders the same 10 videos. The second swaps 2 sports videos for 2 news videos from the rest of the pool.

<figure class="viz" id="viz-1-3-2-slate">
<div class="ctl"><button type="button" id="b132r">Reorder the 10</button><button type="button" id="b132s">Swap 2 sports for 2 news from the pool</button><button type="button" id="b132x">Start again</button></div>
<svg viewBox="0 0 720 272" role="img" aria-label="A slate of 10 videos by category, with its category counts and entropy, which change only when videos are swapped in from the pool"></svg>
<figcaption>Press "Reorder" as often as you like: the counts and the entropy never change. Press "Swap": the set changes, so both diversity numbers change.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-1-3-2-slate'),svg=f.querySelector('svg');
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
<text x="4" y="146" fill="var(--ink)" font-size="14">Category entropy: ${h.toFixed(4)}, which is ${pct}% of the upper limit for 4 categories, 1.3863</text>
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

The figure shows two diversity numbers. The first is the size of the largest category: 6 of 10. The second is category entropy, a diversity score that is higher when the videos are spread more evenly across categories (See 6.5). It uses only the category shares: `H = -sum_i p_i log p_i`, where p_i is the share of the slate in category i. The sum runs over the 4 categories, not over the 10 videos. Here the shares are 0.6, 0.2, 0.1 and 0.1, so H = 1.0889. With 4 categories, the upper limit is log(4) = 1.3863.

Reordering does not change any share, so both numbers stay the same: sports stays at 6, and H stays at 1.0889. The swap changes the shares to 0.4, 0.2, 0.1 and 0.3. Sports drops to 4, and H rises to 1.2799. That is 17.5% higher, and it moves the slate from 79% to 92% of the upper limit.

The mechanism, step by step:

1. Ranking scores all 100 candidates and sorts them by score.
2. Ranking forwards its top 50, so re-ranking has alternatives to choose from.
3. Re-ranking selects 10 of the 50 under set-level constraints. A set-level constraint is a rule about the whole list. Diversity is one: not too many videos from one creator or one category. Ad slots are another, such as "exactly 1 ad in the top 10". Moderation rules decide which videos may be shown.
4. Re-ranking puts the chosen 10 in order.

**The rule.** This system measures diversity with three metrics. Category entropy is the one above. Creator diversity is the number of distinct creators in the slate, divided by 10. Intra-list similarity is the average similarity over all pairs of videos in the slate. All three depend only on which videos are in the slate, and none of their formulas uses the order (See 6.5). So a re-ranking stage that receives exactly 10 videos can only permute them, and no permutation changes these metrics. Selecting 10 out of 50 lets re-ranking change the set, and only a change of the set changes them (See 6.2.2).

**Why 50 and not all 100.** The videos at ranks 51 to 100 are the ones ranking scored lowest. Admitting them would let re-ranking trade relevance for diversity. So 50 gives enough alternatives without bringing back videos that ranking rejected (See 6.2.3).

> PITFALL: Describing re-ranking as "reordering the top 10". Earlier versions of this knowledge base said so in several files. A stage that only reorders cannot change any of the three diversity metrics, so it could not do the job that re-ranking exists for.

> WEAK: These two are easy to confuse: which stage selects, and which stage orders. All three stages narrow the list, and two of them produce an order. Ranking orders 100 videos by score and cuts at 50, and it decides each video on its own. Re-ranking chooses 10 of the 50 and orders them, and its choice for slot 4 depends on what it put in slots 1 to 3. The test question: which stage's decision about one video depends on the other videos it has already picked? Only re-ranking. A short rule to remember: DCNv2 belongs to ranking, and MMR belongs to re-ranking.

**Same pattern elsewhere.** A RAG system (retrieval-augmented generation) retrieves text chunks for a question and passes the top 10 to a language model. Suppose 6 of the 10 chunks only repeat passages that are already among the other 4. Then the model receives four distinct facts instead of ten. The chunk that holds the missing piece of the answer sits at rank 11, so it never reaches the model. The retriever scores each chunk on its own, so it has no information about the duplicates. Selecting a varied 10 from a larger pool with MMR makes room for chunk 11 (See 6.8.2). A job site's ranker can fill its top 10 with openings at one employer, and an online store can show ten near-identical black sneakers. All three cases have the same four parts. The scorer judges one item at a time. The failure exists only in the list. The pool is bigger than the slate. A final stage chooses from the pool.

#### Check yourself

1. Use the slate with 6 sports, 2 comedy, 1 music and 1 news video. Walk through what happens to the sports count and to the entropy in two cases. (a) Re-ranking only reorders the 10. (b) Re-ranking swaps 2 sports videos for 2 news videos from the pool.
2. A job site shows its ranker's top 10 openings, and 8 of them are at one employer. The team adds a final stage that receives exactly those 10. What can that stage change, and what must the team change instead?
3. A colleague says: "Ranking does the selection, and re-ranking does the ordering." What is wrong with this sentence?

<details><summary>Answers</summary>

1. (a) Reordering keeps the same 10 videos, so the counts stay at 6, 2, 1 and 1. The largest category stays at 6 of 10, and the entropy stays at 1.0889. (b) The swap changes the set to sports 4, comedy 2, music 1 and news 3. The largest category falls to 4, and the entropy rises to 1.2799, which is 17.5% higher.
2. With exactly 10 openings, the stage can only change their order, so 8 of the 10 stay at one employer in every order. The team must forward a larger pool, for example 50, so that the final stage can select openings from other employers.
3. Both halves are wrong. Ranking produces an order: it sorts 100 candidates by score and cuts at 50. Re-ranking does both: it selects 10 of the 50 and orders them. The real difference is that re-ranking's choice for each slot depends on the videos it already picked, and ranking's choice never does.

</details>

*Source: core 1.1 (Why Three Stages: why ranking passes 50 and not 10); core 5.1 (Why Re-Ranking Exists; Which Stage Does What; The Re-Ranking Problem; Selection, Not Sorting; How Big Should the Pool Be?; Re-Ranking vs Ranking; The Same Pattern in Other Domains); core 5.2 (The Same Algorithm in Other Domains); core 5.3 (Shannon Entropy: What It Measures); qa Q85, Q86, Q91; weakness 05 (stage attribution).*

### 1.3.3 Retrieval uses several sources, and CF is a principle, not a model

**The question.** Where do retrieval's 100 candidates come from? And how does collaborative filtering (CF) relate to the two-tower model?

Start with two cases that the two-tower model handles badly:

- A cooking video uploaded an hour ago. Nobody has clicked it yet.
- A new user who has never watched anything.

The two-tower model learns from clicks. The new video has no clicks, and the new user has no history. So for both, the model has little to work from. A user or a video with no interaction history is called a cold-start case. For new users, two-tower recall is about 15%, against about 70% for warm users, the users with a long history. One source is therefore not enough, and retrieval blends five sources.

> EXAMPLE: The blend for 100 candidates. TTNN is short for two-tower neural network.
>
> | Source | Slots | What it uses | What it adds |
> |---|---|---|---|
> | Two-tower (TTNN) | 35 | embeddings learned from clicks | personalization |
> | Content-based | 25 | the video's own description: title, category, creator | videos similar to the user's past ones; works for new videos |
> | Item-based CF | 15 | counts of which videos were watched together | needs no user embedding, only one watched video |
> | Popularity | 15 | what is trending | discovery of new content |
> | Social | 10 | the creators the user follows | trusted creators |

The blend runs in three steps:

1. Each source retrieves its own candidates. Each source gets a share of the 100 slots, set by how reliable it is for this user's segment: warm users, new users, and so on.
2. The merge step removes duplicates, so a video that two sources found appears once.
3. The merge step keeps coverage, so the 100 candidates include many creators and categories. Ranking then scores the merged list.

<figure class="viz" id="viz-1-3-3-blend">
<svg viewBox="0 0 720 300" role="img" aria-label="The 100 candidate slots by source, and Recall@100 by user segment for the two-tower model alone and for all five sources">
<text x="4" y="20" font-size="14" font-weight="700" fill="var(--ink)">Where the 100 candidates come from (slots per source)</text>
<rect x="4" y="30" width="245" height="36" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/>
<rect x="249" y="30" width="175" height="36" fill="var(--c4)" fill-opacity="0.3" stroke="var(--c4)"/>
<rect x="424" y="30" width="105" height="36" fill="var(--c3)" fill-opacity="0.3" stroke="var(--c3)"/>
<rect x="529" y="30" width="105" height="36" fill="var(--hi)" fill-opacity="0.8" stroke="var(--mute)"/>
<rect x="634" y="30" width="70" height="36" fill="var(--mute)" fill-opacity="0.25" stroke="var(--mute)"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="126.5" y="53">two-tower 35</text><text x="336.5" y="53">content 25</text><text x="476.5" y="53">item-CF 15</text><text x="581.5" y="53">popularity 15</text><text x="669" y="53">social 10</text></g>
<text x="4" y="104" font-size="14" font-weight="700" fill="var(--ink)">Recall@100 by segment</text>
<rect x="420" y="93" width="14" height="12" fill="var(--mute)" fill-opacity="0.45"/><text x="440" y="104" font-size="13" fill="var(--ink)">two-tower alone</text>
<rect x="570" y="93" width="14" height="12" fill="var(--c2)" fill-opacity="0.75"/><text x="590" y="104" font-size="13" fill="var(--ink)">all five sources</text>
<g font-size="14" fill="var(--ink)"><text x="4" y="141">warm users</text><text x="4" y="187">new users</text><text x="4" y="233">new videos</text><text x="4" y="279">average</text></g>
<g fill="var(--mute)" fill-opacity="0.45"><rect x="150" y="118" width="308" height="15"/><rect x="150" y="164" width="66" height="15"/><rect x="150" y="210" width="132" height="15"/><rect x="150" y="256" width="220" height="15"/></g>
<rect x="282" y="210" width="44" height="15" fill="var(--mute)" fill-opacity="0.18"/>
<g fill="var(--c2)" fill-opacity="0.75"><rect x="150" y="137" width="330" height="15"/><rect x="150" y="183" width="198" height="15"/><rect x="150" y="229" width="176" height="15"/><rect x="150" y="275" width="286" height="15"/></g>
<rect x="326" y="229" width="44" height="15" fill="var(--c2)" fill-opacity="0.3"/>
<g font-size="13" fill="var(--ink)"><text x="464" y="130">70%</text><text x="486" y="149">75%</text><text x="222" y="176">15%</text><text x="354" y="195">45%</text><text x="332" y="222">30-40%</text><text x="376" y="241">40-50%</text><text x="376" y="268">about 50%</text><text x="442" y="287">about 65%</text></g>
</svg>
<figcaption>Top: how many of the 100 slots each source fills. Bottom: Recall@100 by segment, where the blend adds 5 points for warm users and 30 points for new users.</figcaption>
</figure>

The gain differs by segment. Two-tower alone reaches about 50% recall on average: 70% for warm users and 15% for new users. With all five sources, warm users rise only to 75%, and new users rise to 45%. New videos rise from 30-40% to 40-50%. The average rises to about 65%. The average cannot reach 75%, because an average cannot be higher than its best segment, and new users sit at 45%. Weighted by how many users are in each segment, it comes to about 65% (See 4.6). The other sources do not improve the two-tower model. They cover the users and videos that it has no history for.

> PITFALL: Quoting the blend as "65-75% recall". Older notes did. That range mixes the average for all users (about 65%) with the warm-user figure (75%). Name the segment every time you quote a recall number.

Now the second half of the question. Collaborative filtering is the principle of learning from who interacted with what. In words: users who liked X also like Y. Item-based CF applies the principle directly, with no trained model at all.

> EXAMPLE: Which videos were watched together with "5-min pasta".
>
> | Video | Also watched by | Count |
> |---|---|---|
> | recipe channel | User_A, User_B, User_C | 3 |
> | cooking tips | User_A, User_C | 2 |
> | 10-min risotto | User_B | 1 |
> | diet recipes | User_C | 1 |

1. Offline, a nightly job counts, for each pair of videos, how many users watched both. It stores one row per video.
2. User_D watches "5-min pasta". Item-based CF looks up that row.
3. It ranks the row by count and returns the top 2: recipe channel and cooking tips.

No step looked at what the videos are about. Only the counts were used.

The two-tower model applies the same principle with a neural network. One tower turns the user's features into a list of numbers. The other tower turns a video's features into a list of the same length. The score is the dot product of the two lists: multiply them position by position, then add the results.

| Position | User | Cooking video | Sports video |
|---|---|---|---|
| 1 | 2 | 3 | 0 |
| 2 | 0 | 0 | 3 |
| 3 | 1 | 1 | 1 |
| Dot product with the user | | 2x3 + 0x0 + 1x1 = 7 | 2x0 + 0x3 + 1x1 = 1 |

Real embeddings have 64 numbers each:

| Step | Input | Output |
|---|---|---|
| User tower | the user's features | 64 numbers |
| Video tower | one video's features | 64 numbers |
| Dot product | the two lists of 64 numbers | 1 score |

Training on clicks raises the dot product for user-video pairs that were clicked, and lowers it for pairs that were not. So users with similar click histories end up with similar embeddings. The model learns the same co-watch pattern that the counts record.

So CF and the two-tower model are different kinds of thing. CF is a principle, and the two-tower model is one architecture that applies it:

| Concept | What it is | Examples |
|---|---|---|
| Collaborative filtering (CF) | a principle: learn from user-video interactions | matrix factorization, item-based CF, two-tower, graph-based CF |
| Two-tower neural network (TTNN) | an architecture: user tower + video tower + dot product | one way to implement CF |

The implementations trade off differently:

- **Matrix factorization** is the older, linear version of the two-tower idea. It is simple and proven. It cannot use side features, meaning information beyond the IDs, such as age, country or category. It also needs a full retrain to produce embeddings for new users or new videos.
- **Two-tower** is more complex. It trains in parallel on GPUs, so retraining is fast, and it can use real-time features such as the user's latest watches.
- **Item-based CF** is stable. The pairs of videos that get watched together change slowly, so a table rebuilt every night stays valid. It needs no user embedding, so it works for users with very little history.

> NOTE: Item-based CF is often said to work for cold users. Precisely, it needs no user embedding, but it needs at least one watched video as the key for its lookup. So it returns nothing for a user with zero interactions, and it works from the first watched video onward (See 4.8.1).

> PITFALL: Saying "two-tower vs CF". That compares an architecture with a principle. Compare two-tower (neural CF) with matrix factorization (traditional CF) and with item-based CF: all three are CF. The training objective makes a model collaborative. A two-tower model trained on clicks is CF, and one that also takes content features as input is a hybrid of CF and content (See 4.7).

**Same pattern elsewhere.** An online store's "bought together" list is CF. It can find complementary products that share no metadata, because buyers put them in the same basket. Content similarity can only compare the attributes that someone chose to record. So stores, like video platforms, keep both kinds of source: CF for patterns in behaviour, and content for new items with no behaviour yet.

#### Check yourself

1. Walk through how item-based CF picks videos for User_D, who just watched "5-min pasta". Which step uses the content of any video?
2. A bookshop team says: "We replaced CF with a two-tower model." What is imprecise in that sentence, and what would you ask them?
3. A brand-new user with zero interactions opens the app. Which of the five sources can return anything, and what changes after the first watched video?

<details><summary>Answers</summary>

1. A nightly job counted, for each pair of videos, how many users watched both. For "5-min pasta" the row is recipe channel 3, cooking tips 2, 10-min risotto 1 and diet recipes 1. Item-based CF looks up that row, ranks it by count and returns the top entries. No step uses the content of any video. Only the counts are used.
2. A two-tower model trained on purchases is itself CF. So the team replaced one CF implementation with another, for example matrix factorization with neural CF. Ask what the model is trained on, and whether it takes content features as input. A model that also takes content features is a hybrid of CF and content.
3. Popularity works fully, because it needs nothing about the user. Content-based works only from signup context, such as country or language, so its results are thin. The two-tower model returns candidates, but weak ones, at about 15% recall. Item-based CF returns nothing, because there is no watched video to look up. Social returns nothing, because the user follows nobody. Item-based CF starts to work from the first watched video, because that video gives it a key for the lookup.

</details>

*Source: core 1.1 (Multiple Retrieval Sources and Ensemble Blending; Terminology: Collaborative Filtering vs Two-Tower Architecture); core 3.4 (First: TTNN Is an Architecture, Not a Paradigm; The Objection That Always Comes Up; Type 2: Item-Based CF; Type 3: Matrix Factorization; Type 4: TTNN; Production mix); core 3.5 (Multiple Retrieval Sources); qa Q1, Q2, Q3, Q63, Q144; review R02 #13.*

#### What to remember

- Retrieval cuts 3 billion videos to 100 in about 50ms with a two-tower model, measured by Recall@100.
- Ranking cuts 100 to 50 in about 100ms with DCNv2 and three heads, measured by Precision@10 and nDCG@10.
- Re-ranking selects 10 of the 50 in about 10ms with MMR, measured by diversity plus nDCG.
- The model stages have budgets that add up to 160ms. With the network (50ms) and rendering (80ms) the budgets add up to 290ms, so only about 10ms of the 300ms is unallocated.
- Retrieval optimizes recall, because a missed video cannot be recovered by any later stage. Ranking optimizes precision, because the user sees only 10.
- Ranking forwards 50 so that re-ranking can select. Reordering a fixed 10 cannot change the system's three diversity metrics, because they depend only on the set.
- Retrieval blends five sources (35 / 25 / 15 / 15 / 10 slots). Two-tower alone reaches about 50% recall, and the blend about 65%.
- CF is a principle: learn from interactions. Two-tower, matrix factorization and item-based CF are implementations of it.

## 1.4 The offline problem is not the online problem

Modules 1.1 to 1.3 described the system that serves a request. A model is trained and scored on historical data before it serves any user. This module asks why a good score on that data does not guarantee good results with real users. It comes last in this section, because the answer depends on the funnel. The system chooses what users see, and what they see becomes its next training data. The module first separates the two problems. Then it follows the feedback loop that this choice creates. Finally it lists the specific ways a watch-time model fails online.

### 1.4.1 Two different problems

**The question.** What exactly differs between the problem that training solves and the problem that production faces? And why does 0.93 AUC offline not guarantee a CTR gain online?

AUC is the chance that the model scores a random clicked video above a random unclicked one. A random model gets 0.5. Retention is the share of users who come back, for example on day 7.

> EXAMPLE: The same model, seen in two settings.
>
> | | Offline problem (what training solves) | Online problem (what production faces) |
> |---|---|---|
> | Given | 100M+ historical interactions | a real user and a live request |
> | Find | a model that predicts engagement on a held-out test set | the top 10 videos, served in 200-300ms |
> | Measured by | AUC, Precision@10, nDCG@10 | real CTR, watch time, retention |
> | Data | frozen, and preferences assumed stable | changing, with feedback loops active |
> | Position | not part of the problem | strong position bias: top slots get clicks |
> | Labels | complete | delayed: watch time takes 5-30 minutes |

<figure class="viz" id="viz-1-4-1-two-problems">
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

Follow one model from training to production:

1. The training pipeline reads a log of past impressions and reactions. The previous model chose every impression in that log.
2. The trainer fits the new model on part of the log and scores it on a held-out part. Say the result is 0.93 AUC. No user has seen the new model yet.
3. In production, the new model chooses what each user sees. The users now react to choices that the log never contained.
4. Their reactions become new rows of the log. So production creates data, while offline evaluation only replays it.

The rows of the table name the gaps:

- **Frozen data against feedback loops.** Offline, the data does not change while the model is scored. Online, every recommendation changes the next day's data (See 1.4.2).
- **Position left out against position bias.** The offline problem predicts a click for a user and a video, with no position in it. In production every video is shown at a position, and position alone changes the click rate. For the same video and user, position 1 gets about 50% clicks and position 10 about 10%, a 5x spread (See 3.4.1).
- **Known labels against delayed labels.** Offline training waits until the labels are complete. Online, the system serves new requests before the watch-time label exists, 5-30 minutes after the impression.
- **Selection bias.** The log holds labels only for the videos the old system chose to show (See 3.4.2).
- **Concept drift.** Users change. For example, users who preferred action videos in early August prefer educational videos at the end of August, when school starts. A model trained on early August still serves them (See 3.4.3).

**The rule.** An offline score measures how well a model predicts reactions in a log that the previous model wrote. The online result depends on what the new model chooses to show. The log has no reactions to choices that the previous model never made. So 0.93 AUC offline does not guarantee a CTR gain online. The online effect is measured with an A/B test. In an A/B test, users are split at random into two groups. The control group keeps the current model, and the treatment group gets the new one. The two groups are compared on real CTR, watch time and retention, usually over 1-2 weeks (See 7.7).

**What goes wrong.** A model can win offline and lose online. In an illustrative case, Model A scores nDCG 0.75 offline and loses 2% CTR online. Model B scores 0.68 offline and gains 3% CTR. Model A reproduces the old ordering, so it scores well on the old log. Model B shows different videos, and those videos have no labels in the log, so they count as misses. More logged data does not fix this. A log with 1 billion rows still holds labels only for what the old model showed. So the offline error is a bias in one direction, and it does not shrink with more rows (See 7.7.1).

> KEY: An offline score is computed on a log that the previous model wrote. Online, the new model chooses what users see, and the log has no reactions to choices the previous model never made. So a better offline AUC must still pass an A/B test.

> WEAK: These two are easy to confuse: noise and bias. Noise is random error, and it shrinks as the test set grows. So a difference measured on many rows can be statistically significant. Bias is error in one direction, and it stays the same size however many rows are added. Offline, the main risk is bias: the log has no labels for what the old model never showed. So a significant offline gain can still be wrong, and only an online test removes the bias.

#### Check yourself

1. A new model scores 0.93 AUC offline, against 0.91 for the current model. Walk through what the offline number measured, and name three gaps between that test and production.
2. An online store's new ranker beats the old one on last month's logged clicks. The log only holds products the old ranker showed, at the positions it chose. Give two reasons the store's click rate might not improve, and say how to find out.
3. A teammate proposes to make the offline result trustworthy by evaluating on ten times more logged rows. Does that work?

<details><summary>Answers</summary>

1. The 0.93 measures how well the model predicts clicks in a held-out part of the log, and the previous model chose every impression in that log. First gap: production has feedback loops, while the test data is frozen. Second: production has strong position bias, and the offline problem leaves position out. Third: online labels are delayed, while the offline labels are complete. Selection bias and concept drift are two more.
2. First, products the old ranker never showed have no labels. So the offline test cannot measure shoppers' clicks on the products that only the new ranker would show. Second, the logged clicks were shaped by the old positions. Top slots got more clicks partly because they were on top, so a ranker that copies the old order looks better offline than it is. An A/B test finds out: split shoppers at random and compare the click rates under the two rankers.
3. No. Ten times more rows from the same old model still have no labels for what it never showed. The error is a bias, so it stays the same size with more data. Only an online test removes it.

</details>

*Source: core 1.1 (Offline Problem != Online Problem); core 2.5 (Position Bias; Feedback Delay; Concept Drift); core 6.1 (Terminology: Offline, Online, Production; Why Offline Numbers Do Not Transfer: The Missing-Label Problem); core 6.2 (Why Online Testing is Required; Experiment Design); core 7.2 (Lesson 1: Offline Metrics Don't Guarantee Online Success); qa Q8, Q115; weakness 06 (offline significance addresses the wrong risk).*

### 1.4.2 The feedback loop trap

**The question.** How can offline AUC rise at every retrain while the platform gets worse?

Offline AUC can rise at every retrain because each retrain is tested on a log that the model's own choices produced. This is a feedback loop: the model chooses what to show, and what users click becomes the next training set.

> EXAMPLE: A platform with two categories, action and cooking. Each day the model splits 1,000 feed slots between them.
>
> | Day | Action slots | Action clicks | Cooking slots | Cooking clicks |
> |---|---|---|---|---|
> | 1 | 500 | 1,000 | 500 | 900 |
> | 2 | 550 | 1,150 | 450 | 800 |
> | 10 | 800 | not given | 200 | not given |
> | 30 | 950 | not given | 50 | not given |
>
> Each slot is seen by many users over the day, so one slot can collect several clicks.

<figure class="viz" id="viz-1-4-2-days">
<div class="ctl"><button type="button" data-day="1">Day 1</button><button type="button" data-day="2">Day 2</button><button type="button" data-day="10">Day 10</button><button type="button" data-day="30">Day 30</button></div>
<svg viewBox="0 0 720 190" role="img" aria-label="How the model splits 1,000 feed slots between action and cooking on the chosen day, with the clicks logged where the example gives them"></svg>
<figcaption>The model sets each day's split from the previous day's clicks, and those clicks depended on the previous split. The log never shows what cooking would have earned with more slots.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-1-4-2-days'),svg=f.querySelector('svg');
const D={1:{a:500,c:500,ka:1000,kc:900,n:['Action looks slightly better: 1,000 clicks against 900.','The gap may be a real preference, or it may be noise.']},
2:{a:550,c:450,ka:1150,kc:800,n:['Action got 100 more slots, so it collected more clicks.','The log does not record what cooking would have earned with those slots.']},
10:{a:800,c:200,n:['Each retrain read the bigger click gap as a stronger preference,','so the model gave action even more slots.']},
30:{a:950,c:50,n:['Cooking gets 50 slots out of 1,000.','Cooking creators get almost no views and stop uploading.']}};
const fmt=v=>v.toLocaleString('en-US');
const draw=d=>{const s=D[d],wa=700*s.a/1000,wc=700-wa;
const la=`<text x="${10+wa/2}" y="64" text-anchor="middle" fill="var(--ink)" font-size="14">action ${fmt(s.a)}</text>`;
const lc=wc>=100?`<text x="${10+wa+wc/2}" y="64" text-anchor="middle" fill="var(--ink)" font-size="14">cooking ${fmt(s.c)}</text>`:`<text x="710" y="100" text-anchor="end" fill="var(--ink)" font-size="14">cooking ${fmt(s.c)}</text>`;
const clicks=s.ka?`Clicks logged: action ${fmt(s.ka)}, cooking ${fmt(s.kc)}.`:'The example gives clicks for days 1 and 2 only.';
svg.innerHTML=`<text x="10" y="22" fill="var(--ink)" font-size="15" font-weight="700">Day ${d}: how the model split 1,000 slots</text>
<rect x="10" y="36" width="${wa}" height="44" fill="var(--c3)" fill-opacity="0.35" stroke="var(--c3)"/><rect x="${10+wa}" y="36" width="${wc}" height="44" fill="var(--c4)" fill-opacity="0.35" stroke="var(--c4)"/>${la}${lc}
<text x="10" y="128" fill="var(--ink)" font-size="14">${clicks}</text>
<text x="10" y="156" fill="var(--mute)" font-size="14">${s.n[0]}</text><text x="10" y="178" fill="var(--mute)" font-size="14">${s.n[1]}</text>`;
f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.day===d)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.day)));draw(1)})();
</script>
</figure>

Follow the loop through its steps:

1. On day 1 the slots are split 500 to 500. Users click action 1,000 times and cooking 900 times. The gap may be a real preference, or it may be noise.
2. The next retrain reads the day 1 log, so the ranking model scores action slightly higher.
3. The serving system follows the scores and gives action more slots on day 2: 550 against 450.
4. Users click what they are shown, so action collects 1,150 clicks and cooking 800. The logging pipeline writes those clicks into the training log.
5. The next retrain reads 1,150 against 800 as a stronger preference for action. But action also had 100 more slots.
6. Steps 2 to 5 repeat at every retrain. By day 10 the split is 800 to 200, and by day 30 it is 950 to 50. Cooking creators get almost no views and stop uploading.

<figure class="viz" id="viz-1-4-2-cycle">
<svg viewBox="0 0 720 280" role="img" aria-label="The feedback loop as a cycle of four steps, with offline AUC computed on the log the cycle produces">
<defs><marker id="arr-1-4-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="30" y="16" width="270" height="64" rx="8"/><rect x="420" y="16" width="270" height="64" rx="8"/><rect x="420" y="196" width="270" height="64" rx="8"/><rect x="30" y="196" width="270" height="64" rx="8"/>
</g>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="165" y="42">The ranking model scores</text><text x="165" y="62">action slightly higher</text>
<text x="555" y="42">Serving gives action more</text><text x="555" y="62">slots: 550 against 450</text>
<text x="555" y="222">Users click what they see:</text><text x="555" y="242">1,150 against 800 clicks</text>
<text x="165" y="222">The next retrain reads the</text><text x="165" y="242">gap as a stronger preference</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-1-4-2)"><path d="M302 48 H416"/><path d="M555 82 V192"/><path d="M418 228 H304"/><path d="M165 194 V84"/></g>
<g font-size="14" text-anchor="middle"><text x="360" y="124" fill="var(--ink)">Each pass makes the log more lopsided.</text><text x="360" y="150" fill="var(--c2)">Offline AUC is computed on this log,</text><text x="360" y="170" fill="var(--c2)">so it rises at every retrain.</text></g>
</svg>
<figcaption>Steps 2 to 5 of the loop, with the day 2 numbers. No step measures what users would do with the videos they were not shown.</figcaption>
</figure>

**What the log is missing.** The log never records what cooking would have earned with the 100 slots it lost. So "users like action more" and "the model showed action more" produce the same log.

The loop starts even without a real preference. Take one user who likes cooking and travel equally, and who clicks half of whatever is shown:

| Round | Model shows | Clicks logged (average) | Next model learns |
|---|---|---|---|
| 1 | 8 cooking, 2 travel | 4 cooking, 1 travel | "clicks cooking 4x more" |
| 2 | 9 cooking, 1 travel | 4.5 cooking, 0.5 travel | "cooking even more dominant" |
| 3 | 10 cooking, 0 travel | 5 cooking, 0 travel | "only likes cooking" |

The user never preferred cooking. Cooking got more clicks because it got more slots.

**Why offline AUC rises.**

1. The offline test log comes from the same loop. It is mostly action rows, because the model showed mostly action.
2. The model predicts clicks on action well. So its AUC on that log is high, and it rises as each log holds more action rows.
3. Cooking was rarely shown, so it has almost no labels. So the test cannot measure whether showing more cooking would do better.

Online, short-term CTR can even rise, because users click what they are shown. Meanwhile niche creators get no impressions and leave the catalog, and long-term retention falls. Offline AUC keeps rising during all of this.

**Selection bias versus a feedback loop.** Selection bias is about one day's log. Only shown videos have labels, and a missing row is read as "not liked" when the truth is "never offered". A feedback loop is that selection bias repeated across many retrains, with each log more lopsided than the last.

**Three fixes**, each with its reason and its cost:

1. **Exploration traffic.** The serving system gives a small share of slots, for example 1%, to randomly chosen videos. The model did not choose that part of the log, so it shows how users react to videos the model would not pick. It costs real engagement, because some random videos are a poor match for the user who sees them.
2. **Catalog coverage, tracked across retrains.** Catalog coverage is the share of the catalog that was shown to at least one user. A monitoring job computes it every week. A fall week on week means the loop is running, and AUC does not show it.
3. **Retention as an A/B guardrail.** The A/B test checks whether users come back next week, as well as whether they clicked today. The loop raises clicks while the product gets worse, so clicks alone cannot detect it.

> PITFALL: Reading the day 2 numbers as proof that users prefer action. Action got 350 more clicks, but it also got 100 more slots. Compare click rates per slot instead of click counts, and trust the comparison only on slots that the model did not choose, such as exploration traffic.

**Same pattern elsewhere.** Selection bias, the one-day version of the problem, appears wherever an earlier decision chooses what gets observed:

| Domain | Has data for | Has no data for |
|---|---|---|
| Web search | results on page 1 | everything on page 2 and later |
| Ads | the ad that won the auction | conversions for the ads that lost |
| Credit scoring | approved loans and their repayment | repayment by rejected applicants |

In any system whose decisions produce its own training data, past choices reappear in the data as if they were user preferences.

#### Check yourself

1. On day 2, action got 1,150 clicks and cooking got 800. Why is that not evidence that users prefer action? Then walk through why offline AUC rises during the loop.
2. A job site showed mostly large companies at first. A year later its model "knows" that candidates prefer large companies. What would you check before believing it?
3. Offline AUC improved at each of the last five retrains, while catalog coverage fell from 12% to 4%. What is happening, and what do you add?

<details><summary>Answers</summary>

1. Action had 550 slots and cooking had 450. More slots produce more clicks whatever users prefer, and the log does not record what cooking would have earned with equal slots. Offline AUC rises because the test log comes from the same loop. It is mostly action rows, the model predicts clicks on those well, and cooking has almost no labels to be wrong about.
2. Check whether small companies were ever shown enough to be clicked. Compare click rates per impression, not raw click counts. Then use exploration traffic that shows small companies to some candidates, so that part of the data was not chosen by the model.
3. A feedback loop. Each retrain is tested on a log of the model's own choices, so AUC rises. Meanwhile the share of the catalog that the system shows falls from 12% to 4%. Add exploration traffic, put coverage on the dashboard next to AUC, and use retention as the A/B guardrail.

</details>

*Source: core 1.1 (The Feedback Loop Trap); core 6.1 (Why Offline Numbers Do Not Transfer: The Missing-Label Problem); qa Q8; review R02 #2, R01 #13.*

### 1.4.3 Why watch-time models fail online

**The question.** A model predicts watch time well on the offline test set. Which specific gaps make it fail in production?

Watch time is a proxy: a measurable signal used in place of what the platform cares about. The platform cares about satisfaction, which appears later as retention and repeat views. Watch time is also delayed. Each failure below widens the gap between the proxy and real satisfaction.

> EXAMPLE: A watch-time model is trained on August logs and tested on a held-out part of August. Its offline numbers are excellent. In September it is deployed.
>
> | Gap | In the offline data | In production |
> |---|---|---|
> | 1. Survivorship bias | only videos that passed moderation and got views | brand-new, unvetted videos |
> | 2. Label delay | every watch time is already in the log | watch time is known 5-30 minutes later |
> | 3. User behaviour drift | August preferences | September users |
> | 4. Feature drift | the old mix of creators | new creators with different features |
> | 5. Feature leakage | a "trending score" computed from future clicks | the feature does not exist yet |
> | 6. Sample vs population | mostly urban users aged 20-30 | also rural users aged 50+ |

Each gap, with its mechanism:

1. **Survivorship bias, the most dangerous for watch time.** Survivorship bias means the training data holds only the cases that passed a filter. Here moderation removed some videos, and only videos that got views have watch-time labels. So the model learned watch time only for videos that survived both filters. In production it scores brand-new, unvetted videos. It never saw the failure cases that it now has to score.
2. **Label delay.** Watch time takes 5-30 minutes to observe. The user has already left the session when the system learns "the user watched 30 seconds". So the model optimizes a 30-second proxy, while real satisfaction is retention and repeat views.
3. **User behaviour drift.** Preferences shift with the seasons: short videos in summer, long binges in winter. A model trained in August scores September traffic with August assumptions.
4. **Feature drift.** New creators change the feature distribution itself. The average creator age drops, verification rates change, and upload cadence changes. The value ranges that the model learned no longer describe the incoming data.
5. **Feature leakage.** A "trending score" computed from future clicks contains the label. Offline, prediction looks excellent, because the feature reads the answer. Online, the future clicks do not exist yet, so the feature is not available and accuracy collapses.
6. **Sample vs population mismatch.** Urban users aged 20-30 dominate the historical logs, so they dominate the test set. Production also serves rural users aged 50 and over. So the offline metric describes a different population from the one the system serves.

**The rule.** Watch time is a delayed proxy for satisfaction. The offline test measures that proxy on logged videos, logged users, logged features and labels that already exist. Production changes all four. The videos are new and unvetted. The users drift, or were rare in the logs. The features are computed without the future. The labels arrive late. Each change widens the gap between the proxy and the satisfaction of the users actually served.

**What goes wrong.** Every gap gives the same symptom: the model scores well offline and worse online. The drop can be large. In the random-split example of section 3, features such as the trending rank were computed over the whole month. AUC there is 0.92 offline and 0.65 in production (See 3.5.2). Drift works more slowly: online metrics fall over weeks, and the fall is often blamed on seasonality (See 9.4).

> PITFALL: Treating an excellent offline watch-time score as a forecast. Offline, the model is graded on videos that survived moderation, on the users who dominate the logs, and with labels that already exist. In production, none of the three holds.

**Same pattern elsewhere.** A fraud model uses the feature "chargebacks per merchant", read on the day the dataset was exported. Early rows then count chargebacks that were filed later, possibly their own label. Offline the model looks excellent, and in production those future chargebacks do not exist yet. The rule is the same in every domain: every input to a row must be computable from data that existed before that row's timestamp.

#### Check yourself

1. Walk through survivorship bias. Why can a model trained only on videos that passed moderation and got views mis-score a video uploaded a minute ago?
2. A loan model uses "number of late payments by this borrower", read on the day the training data was exported. Is that a leak, and how do you fix it?
3. The offline test set is mostly urban users aged 20-30, and the model's offline score is excellent. Production also serves rural users aged 50 and over. What does the offline number tell you about those users, and what would you measure?

<details><summary>Answers</summary>

1. Moderation removed some videos, and only videos that got views have watch-time labels. So every training example is a video that survived both filters. A new upload has passed neither filter. It may be exactly the kind of video the filters remove. The model has never seen such a video, so its prediction has no support in the training data.
2. Yes, it leaks. A row for an old loan counts late payments that happened after that row's time, possibly on the very loan the row is about. Count only the late payments made before each row's timestamp.
3. Very little. The older rural users are a small share of the test set, so the overall score is mostly the urban users' score. An overall number can hide a segment where the model fails. So report the metric separately for each segment, such as age group and region, and check the older rural users' number before trusting the average. Read the online A/B result by segment as well.

</details>

*Source: core 1.1 (Why Watch-Time Models Fail Online Specifically); core 2.6 (Random Split (Wrong for Recommendation)); core 6.1 (Core Metrics: report recall by segment); core 7.2 (Drift: Kinds and Detection; Continuous Improvement Cycle); qa Q9; review R01 #1, R01 #11.*

#### What to remember

- The offline problem predicts engagement on a held-out log (AUC, Precision@10, nDCG@10). The online problem serves 10 videos in 200-300ms to real users (CTR, watch time, retention).
- Offline data is frozen, has no position in it and has complete labels. Production has feedback loops, a 5x position effect and delayed labels.
- 0.93 AUC offline does not guarantee a CTR gain, so every model must pass an A/B test.
- In a feedback loop the model's choices become its next training data: a 500 / 500 split becomes 950 / 50 by day 30.
- Offline AUC rises at every retrain in a loop, because the test log holds what the model chose to show.
- Selection bias is one day's missing labels. A feedback loop is that bias repeated across retrains.
- Three fixes break the loop: about 1% exploration traffic, catalog coverage tracked across retrains, and retention as an A/B guardrail.
- Watch-time models fail online through survivorship bias, label delay, behaviour drift, feature drift, feature leakage and population mismatch.
