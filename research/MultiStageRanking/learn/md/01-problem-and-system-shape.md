# 1 The problem and the system shape

A video recommender must pick about 10 videos for one user out of 3 billion, in about 300ms. This section shows why that forces a funnel of three stages, what the system optimizes, and why a good offline score can fail with real users.

**How this section fits.** Every later section explains one part of the shape built here:

- Section 2: the training ideas the stages reuse (See 2).
- Section 3: data, labels, features, and splitting data without leaking the future (See 3).
- Sections 4 to 6: the funnel in order. Retrieval cuts 3 billion videos to 100 (See 4). Ranking scores the 100 and forwards 50 (See 5). Re-ranking picks the 10 that are served (See 6).
- Section 7: offline and online evaluation (See 7). Section 8: production and the latency budget (See 8). Section 9: design lessons (See 9). Section 10: advanced topics (See 10).

Two facts from this section come back everywhere: the catalog is too big to score in full, and an offline score is not an online result.

## 1.1 The scale problem

Can the system just score every video for every request? This module does the math. The size of the gap decides the shape of the whole system (See 1.3).

### 1.1.1 Why naive scoring is impossible

**The question.** If one model scores every video for one user, how long does that take, next to the 300ms the user will wait?

**The math** for one request (3 billion videos, one user):

- At 1ms per video: 3 billion x 1ms = 3 million seconds, about 35 days.
- Even at 1 million videos per second: 3,000 seconds, about 50 minutes.
- The budget is 0.3 seconds, and 3,000 / 0.3 = 10,000. So even the fast case is 10,000 times too slow.

Drag the slider. Each step makes scoring 10 times faster.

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

- To fit, scoring would need 10 billion pairs per second. Even then it would use all 300ms, and the network and the phone, about 130ms together, would get nothing (See 1.3.1).

**So what**

- **Cut first.** No model can score the whole catalog per request. The system must first cut it to a short list of candidates, the videos still in play for this request. This is the **candidate generation problem**.
- **Use stages.** A cheap stage cuts 3 billion to about 100. An expensive model scores only those. A last stage picks the few shown. Each stage cuts the count by a big factor (geometric reduction): 3 billion -> 100 -> 50 -> 10 (See 1.3.1).
- **One big model is out.** Hardware 100 times faster than the fast case still takes 30 seconds, 100 times the budget.

#### Check yourself

1. At 1 million pairs per second, how long does scoring the full catalog take, and how many times the 300ms budget is that?
2. An online store has 300 million products, a 200ms budget, and a model that scores 1 million pairs per second. What does that say about its design?

<details><summary>Answers</summary>

1. 3,000 seconds, which is 50 minutes. 3,000 / 0.3 = 10,000 times the budget.
2. 300 million / 1 million = 300 seconds, 1,500 times the 0.2-second budget. So the store needs the same funnel: a cheap first stage down to a short list, then the expensive model on that list.

</details>

*Source: core 1.1 (The Scale Problem; Why Three Stages); qa Q1, Q41.*

#### What to remember

- 3 billion videos, a 200-300ms budget.
- Scoring everything takes about 35 days at 1ms per pair, and 50 minutes even at 1 million pairs per second: 10,000 times too slow.
- So the system cuts the catalog to a short candidate list first (the candidate generation problem), and runs the expensive model only on that list.

## 1.2 What the system optimizes

What counts as a good recommendation? A model can only learn from what the platform can measure, and that is user actions. This module covers the three signals the ranker trains on, how they differ from the business goals, and why one model learns all three.

### 1.2.1 Three signals, not one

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

By clicks, Video 2 wins by 4x. By seconds watched, Video 1 wins by 10x.

| Signal | What it shows | When the label is known | How much data | Main weakness |
|---|---|---|---|---|
| CTR | interest | within minutes (the tap itself takes seconds) | abundant: every impression gets a label | clickbait and false positives |
| Watch time | satisfaction | 5-30 minutes after the impression | one value per click | delayed and noisy |
| Strong engagement | intent and quality | an hour or more | positive on only 2-5% of views | sparse and delayed |

**Each one alone fails**

- **CTR alone becomes a clickbait optimizer.** The model sees Video 2's 20 clicks. It never sees that people left after 6 seconds. So it shows more clickbait, and users leave. Those clicks are false positives: clicked, but not wanted.
- **Watch time alone is slow.** It is hard to fake: a misleading thumbnail gets a click, not four minutes of watching. But its label comes late, so it misses the quick interest a click shows. Raw seconds also favour long videos (See 3.2.3).
- **Engagement alone is too sparse.** 100 views give only 2 to 5 positives, too few to learn from.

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

**So the system uses all three.** Either one model with three heads (See 1.2.3), or one combined label such as `positive = (click AND watch>30s) OR engagement`, where watch>30s means more than 30 seconds watched (See 2.3). At serving, the three predictions are blended into one score (See 5.5.3).

**If only one can ship, ship click.**

- **Fast:** the label is final within minutes.
- **Dense:** every impression gets a click label, clicked or not.
- **Its cost:** clickbait risk and a weak quality signal. So add watch time next, as the **guardrail**: a metric that must not get worse while the main one improves.

> PITFALL: Watching CTR to catch clickbait. Clickbait drift makes CTR go up. The warning sign is CTR rising while watch time per click falls. Example: 8 clicks with 195 seconds of average watch on a Monday, then 11 clicks with 150 seconds two weeks later (See 3.2.6).

**Same idea elsewhere.** In an online store, purchases happen within 7 days of the impression and returns within 30 days of the purchase. So "purchased and not returned" is final only 37 days later. The store trains often on a fast signal like add-to-cart, and uses the full label only on old impressions. The fastest label is the weakest, and the best label comes last.

#### Check yourself

1. Take the two videos: 5 clicks x 240 seconds against 20 clicks x 6 seconds. What does a click-only model learn, and what does watch time show instead?
2. A job site can train on "applied" (known in minutes, common), "shortlisted" (known in days) and "hired" (known in weeks, rare). Which first, what does it cost, and what next?

<details><summary>Answers</summary>

1. It ranks Video 2 above Video 1, because its labels show 20 clicks against 5. Nothing in them shows people left Video 2 after 6 seconds. Watch time gives the opposite order: 1,200 seconds against 120.
2. "Applied" first: fast and dense, like click. The cost matches clickbait: postings that draw applications but lead nowhere get pushed up. Add "shortlisted" next as the guardrail. "Hired" is like engagement: most valuable, but too rare and slow to train on alone.

</details>

*Source: core 1.1 (Business Objectives and Metrics); core 2.4 (Watch Time Metric and Normalization; Multi-Task vs Composite Labels); core 2.5 (Feedback Delay); qa Q4, Q5, Q7, Q42; review R02 #6, R01 #15.*

### 1.2.2 Training labels and business goals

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
| When | before any user sees the model | on real users, for two whole weeks (See 5.5.4) |
| Data | a held-out log | live traffic: the new model for one group, the current model for a control group |
| Answers | "is this model obviously broken?" | "is this model better?" |

AUC is the chance that a head scores a random positive above a random negative. Log loss measures how close its probabilities are to the labels. A model can win offline and lose online (See 1.4.1), so the A/B test decides.

**4. Why each goal can't be a label.** Add a column "came back on Tuesday?" to the example. The answer is yes, but it is one answer for the user's whole day.

| Goal | Why it can't be a label |
|---|---|
| Retention | one answer per user per day. Copied into all 200 rows, it gives the skipped Video 2 the same label as the liked Video 1. Also slow: D7 retention needs 7 days. |
| DAU | one count per day for the whole platform, about 10 million users. It can't say which impression was good. |
| Revenue | ads come from a reserved slot at re-ranking (See 6.7.2), and a subscription belongs to the user. A normal video's impression has no revenue of its own. |
| ROI | a ratio of two totals over a whole campaign or period. One impression has no ROI. |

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

**5. The A/B test reads three tiers.** Churn is the share of users who stop using the app. Session length is how long one visit lasts.

| Tier | Metrics | Role in the ship decision |
|---|---|---|
| Primary | CTR, watch time, engagement rate | what the change targets; must improve |
| Guardrail | DAU, session length, D7 retention, churn | not the target; must not get worse |
| Business | revenue (ads, subscriptions), creator satisfaction | reported, so money and creators count |

- A model ships only if a primary metric improves, the guardrails are stable or up, and the business metrics are positive.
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
- **Completion rate** favours short videos, because they are easier to finish. A user who leaves after 15 seconds gives a 30-second video 15 / 30 = 50% and a 10-minute video 15 / 600 = 2.5% (See 3.2.3).
- **Ratings** are not collected here. A short-video feed learns from what users do, and the like is its explicit signal. A site with star ratings can train on them, but only some users rate, so the labels are sparse.

**What goes wrong.** A label can improve while a goal gets worse. In one A/B test, Treatment C raised engagement by 18.8% while DAU fell by 0.5% (See 5.5.4). By engagement alone it is a big win. The DAU guardrail sent it to investigation instead of shipping. The same gap shows up in the feedback loop (See 1.4.2) and in watch time as a delayed proxy (See 1.4.3).

> WEAK: These two are easy to confuse: a label getting better, and the goal getting better. The model only sees the labels, so it can raise a label and lower a goal, as Treatment C did. To tell them apart, read the guardrails as well as the primary metrics. Check yourself question 2 tests this.

> PITFALL: Making DAU the primary metric of a ranking test. One ranking change rarely moves DAU in two weeks, so almost every test would read "no effect". The tier depends on the change: for a re-engagement change, such as notifications, DAU or retention is the primary metric.

**Same idea elsewhere.** An online store trains on purchases, which belong to one impression. Its goal, customers who come back, belongs to the customer, so the store checks it in the A/B test.

#### Check yourself

1. A user is shown 200 videos on Monday and comes back on Tuesday. What happens if "came back on Tuesday" is copied into all 200 rows as the label? Where is Tuesday's return checked instead?
2. A new ranker raises engagement by 18.8%, and DAU falls by 0.5%. A teammate says the drop can be ignored, because one ranking change rarely moves DAU. What does the tier rule say?

<details><summary>Answers</summary>

1. All 200 rows get label 1, so the skipped Video 2 looks as good as the liked Video 1. The label carries no information about which video was good. The return belongs to the user, so the A/B test checks it, with DAU and D7 retention as guardrails.
2. "DAU rarely moves" is why DAU is a guardrail and not the primary metric. It is not a reason to ignore a drop. A guardrail must not get worse, and here it fell. So the arm does not ship as it is: it is investigated for at least two more weeks (See 5.5.4).

</details>

*Source: core 1.1 (Business Objectives and Metrics: Signals and goals); core 4.2 (Per-signal metrics); core 6.1 (Terminology: Offline, Online, Production); core 4.3 (Step 4: Measure metrics; Why DAU and retention are guardrails, not primary; Treatment C); core 2.4 (Raw Duration vs Completion Rate); core 5.3 (Ad placement); review R02 #24, R01 #20.*

### 1.2.3 Why one model for three signals

**The question.** Why train click, watch time and engagement in one model with three heads, instead of three separate models? And what does it cost?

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

**Pros**

- **Common signals help the rare one.** Click and watch labels are plentiful, but engagement is only 2-5% of views. All three labels train the shared layers that the engagement head reads, so engagement learns from far more data than its own few positives.
- **Related tasks share what they learn.** A user who likes cooking videos clicks them and watches them longer. The model learns "likes cooking" once, and every head uses it.
- **Less overfitting.** Dense signals act as regularizers for sparse signals, reducing overfitting. Click labels every view and watch time every click, while engagement gives only 20 to 50 positives per 1,000 views.
- **Cheaper.** One model to train, deploy and monitor. At serving, one shared pass per candidate instead of three full models.

**Cons**

- **Tasks can fight.** On a short promo video, curiosity brings clicks, but people leave without liking it. So click and engagement push the shared layers in opposite ways, and one or both get worse (See 2.3.2). To check, train each head alone once. If a head does worse in the shared model, sharing hurt it (See 2.3.3). To handle it, you need something like MMoE. Proper loss weighting alone is not enough (next point).
- **Loss weights don't fix a fight.** A weight only decides which task wins. The fix is a different model shape, MMoE or PLE, which give the tasks separate expert networks (See 2.3.6).
  - **Why weights can't fix it:** the shared layers have one set of parameters. Say click wants one parameter at 10 and engagement wants it at 0. A loss weight only moves it toward one side, so one task wins and the other loses.
  - **MMoE** (multi-gate mixture of experts) replaces the shared layers with several small networks, called experts. Each task has its own gate: a small network that decides how much of each expert's output that task uses. So click and engagement can lean on different experts, and stop pulling on the same parameters.
  - **PLE** (progressive layered extraction) goes one step further. Each task gets its own private experts, plus shared experts for what both tasks need. It was built because MMoE still lets tasks pull against each other when there are many tasks.
- **More knobs.** Each head needs a loss weight: 2.0, 3.3 and 50.0 here (See 5.2.3). With many heads, setting them by hand stops working (See 2.3.6).
- **Iteration gets slower.** Even if you only want to improve one task, you still have to revalidate all of them before shipping, so releases end up coupled together.

**MMoE and PLE in one picture.** In MMoE (left), both gates use Expert C (user interest) at 50%. But the click gate leans on Expert A (thumbnail appeal), and the engagement gate leans on Expert B (content quality). So a promo video with a strong thumbnail and weak content can raise the click prediction without pulling the engagement prediction up with it. In PLE (right), each gate puts most of its weight on its own private expert, 70% and 75%, and uses the shared experts only for what both tasks need.

<figure class="viz" id="viz-1-2-3-experts">
<div class="pair">
<div>
<h4>MMoE: all experts shared</h4>
<svg viewBox="0 0 480 418" role="img" aria-label="MMoE: three shared experts. The click gate and the engagement gate each mix all three with their own weights">
<defs><marker id="arr-1-2-3-mmoe" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="40" y="8" width="150" height="32" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/><text x="115" y="29" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Click tower</text>
<rect x="290" y="8" width="150" height="32" rx="6" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/><text x="365" y="29" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Engagement tower</text>
<rect x="40" y="74" width="150" height="32" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/><text x="115" y="95" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Click gate</text>
<rect x="290" y="74" width="150" height="32" rx="6" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/><text x="365" y="95" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Engagement gate</text>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-1-2-3-mmoe)"><line x1="115" y1="74" x2="115" y2="43"/><line x1="365" y1="74" x2="365" y2="43"/></g>
<line x1="95" y1="106" x2="85" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="3.33" stroke-linecap="round"/>
<line x1="115" y1="106" x2="240" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="2.22" stroke-linecap="round"/>
<line x1="135" y1="106" x2="395" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="5.56" stroke-linecap="round"/>
<line x1="345" y1="106" x2="85" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="1.11" stroke-linecap="round"/>
<line x1="365" y1="106" x2="240" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="4.44" stroke-linecap="round"/>
<line x1="385" y1="106" x2="395" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="5.56" stroke-linecap="round"/>
<rect x="20" y="170" width="130" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="85" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Expert A</text><text x="85" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">thumbnail appeal</text>
<rect x="175" y="170" width="130" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="240" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Expert B</text><text x="240" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">content quality</text>
<rect x="330" y="170" width="130" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="395" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Expert C</text><text x="395" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">user interest</text>
<rect x="160" y="272" width="160" height="32" rx="6" fill="var(--mute)" fill-opacity="0.10" stroke="var(--mute)"/><text x="240" y="293" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Input (video + user)</text>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-1-2-3-mmoe)"><line x1="200" y1="272" x2="85" y2="219"/><line x1="240" y1="272" x2="240" y2="219"/><line x1="280" y1="272" x2="395" y2="219"/></g>
<g fill="none" stroke="var(--mute)" stroke-dasharray="4 4" stroke-width="1.2" marker-end="url(#arr-1-2-3-mmoe)"><polyline points="160,288 6,288 6,90 36,90"/><polyline points="320,288 474,288 474,90 444,90"/></g>
<rect x="6" y="318" width="468" height="44" rx="6" fill="var(--soft)"/><text x="18" y="335" font-size="12" fill="var(--mute)">Click gate weights</text><text x="18" y="354" font-size="14" font-weight="700" fill="var(--ink)">A 30% / B 20% / C 50%</text>
<rect x="6" y="368" width="468" height="44" rx="6" fill="var(--soft)"/><text x="18" y="385" font-size="12" fill="var(--mute)">Engagement gate weights</text><text x="18" y="404" font-size="14" font-weight="700" fill="var(--ink)">A 10% / B 40% / C 50%</text>
</svg>
</div>
<div>
<h4>PLE: private + shared experts</h4>
<svg viewBox="0 0 480 418" role="img" aria-label="PLE: a click-only expert, two shared experts and an engagement-only expert. Each gate reads its own private expert and the shared ones, never the other task's private expert">
<defs><marker id="arr-1-2-3-ple" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="40" y="8" width="150" height="32" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/><text x="115" y="29" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Click tower</text>
<rect x="290" y="8" width="150" height="32" rx="6" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/><text x="365" y="29" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Engagement tower</text>
<rect x="40" y="74" width="150" height="32" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/><text x="115" y="95" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Click gate</text>
<rect x="290" y="74" width="150" height="32" rx="6" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/><text x="365" y="95" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Engagement gate</text>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-1-2-3-ple)"><line x1="115" y1="74" x2="115" y2="43"/><line x1="365" y1="74" x2="365" y2="43"/></g>
<line x1="95" y1="106" x2="63" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="7.78" stroke-linecap="round"/>
<line x1="115" y1="106" x2="181" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="2.22" stroke-linecap="round"/>
<line x1="135" y1="106" x2="299" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="1.11" stroke-linecap="round"/>
<line x1="345" y1="106" x2="181" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="1.11" stroke-linecap="round"/>
<line x1="365" y1="106" x2="299" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="1.67" stroke-linecap="round"/>
<line x1="385" y1="106" x2="417" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="8.33" stroke-linecap="round"/>
<rect x="10" y="170" width="106" height="46" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/><text x="63" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Click-only</text><text x="63" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">private expert</text>
<rect x="128" y="170" width="106" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="181" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Shared 1</text><text x="181" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">both tasks</text>
<rect x="246" y="170" width="106" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="299" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Shared 2</text><text x="299" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">both tasks</text>
<rect x="364" y="170" width="106" height="46" rx="6" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/><text x="417" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Engage-only</text><text x="417" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">private expert</text>
<rect x="160" y="272" width="160" height="32" rx="6" fill="var(--mute)" fill-opacity="0.10" stroke="var(--mute)"/><text x="240" y="293" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Input (video + user)</text>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-1-2-3-ple)"><line x1="200" y1="272" x2="63" y2="219"/><line x1="226.667" y1="272" x2="181" y2="219"/><line x1="253.333" y1="272" x2="299" y2="219"/><line x1="280" y1="272" x2="417" y2="219"/></g>
<g fill="none" stroke="var(--mute)" stroke-dasharray="4 4" stroke-width="1.2" marker-end="url(#arr-1-2-3-ple)"><polyline points="160,288 6,288 6,90 36,90"/><polyline points="320,288 474,288 474,90 444,90"/></g>
<rect x="6" y="318" width="468" height="44" rx="6" fill="var(--soft)"/><text x="18" y="335" font-size="12" fill="var(--mute)">Click gate weights</text><text x="18" y="354" font-size="14" font-weight="700" fill="var(--ink)">Own 70% / Shared 1 20% / Shared 2 10%</text>
<rect x="6" y="368" width="468" height="44" rx="6" fill="var(--soft)"/><text x="18" y="385" font-size="12" fill="var(--mute)">Engagement gate weights</text><text x="18" y="404" font-size="14" font-weight="700" fill="var(--ink)">Shared 1 10% / Shared 2 15% / Own 75%</text>
</svg>
</div>
</div>
<figcaption>Line thickness = gate weight. Dashed lines: each gate also reads the input, so its weights change per video. Left, MMoE: every expert is shared, and each gate mixes all three. Right, PLE: each task also has a private expert, and no line goes from a gate to the other task's private expert. Expert labels and weights are made up for illustration; a real model learns them in training.</figcaption>
</figure>

**At a glance**

| | Three separate models | One model, three heads |
|---|---|---|
| What trains the engagement prediction | its own labels only: 2-5% positive | all three labels, through the shared layers |
| Related tasks | each model learns "likes cooking" on its own | learned once, used by every head |
| Overfitting on rare engagement | high: 20 to 50 positives per 1,000 views | lower: the dense signals act as regularizers |
| Cost to run | three models to train, deploy and monitor; three full passes per candidate | one model; one shared pass, then three small heads |
| Tasks fighting | can't happen | can happen (See 2.3.2) |
| Loss weights | none: one loss per model | one per head: 2.0, 3.3 and 50.0 here (See 5.2.3) |
| Releases | each model ships on its own | a retrain for one head changes the shared layers, so all heads are checked again and ship together |

**Same idea elsewhere.** An online store has common clicks and rare purchases. In one shared model, the clicks help the purchase head. YouTube's published ranker uses MMoE for its conflicting tasks (Zhao et al., RecSys 2019).

#### Check yourself

1. Why does the engagement head learn better in the shared model than in a model of its own?
2. Click and engagement fight on promo videos. A teammate doubles engagement's loss weight. Does that fix it?

<details><summary>Answers</summary>

1. In the shared model, the click and watch labels also train the layers that the engagement head reads. So it learns from far more data than its own 20 to 50 positives per 1,000 views. A model of its own sees only those few.
2. No. The weight only decides which task wins, so engagement gets better and click gets worse (See 2.3.5). The fight stays. The fix is MMoE or PLE, which give the two tasks separate experts.

</details>

*Source: core 4.2 (Why Multi-Task?: Advantage 3, Transfer learning; Cost: coupled releases); core 4.1 (Approach 3: Weighted Ensemble at Serving); core 1.4 (Task Relationships: Positive vs Negative Transfer; Multi-Task Weighting at Scale; Conflict: architecture, not weights; Detecting negative transfer without reading curves); qa Q6, Q29, Q30, Q31, Q69; review R02 #25.*

#### What to remember

- CTR shows interest: fast and dense, but open to clickbait. Watch time shows satisfaction: hard to fake, 5-30 minutes late. Strong engagement shows quality: only 2-5% of views, an hour or more late.
- Each alone fails, so the system uses all three. If only one can ship, ship click, with watch time as the guardrail.
- A label belongs to one impression. Retention, DAU, revenue and ROI belong to users, the platform or a campaign, so they can't be labels.
- Offline evaluation checks the labels. The A/B test checks the goals: DAU and retention as guardrails, revenue as a business metric.
- A label can improve while a goal gets worse: Treatment C raised engagement by 18.8% while DAU fell by 0.5%.
- One model with three heads lets the common labels help the rare one. Its costs: tasks can fight (fixed by MMoE or PLE, not by weights), more knobs, slower releases.

## 1.3 The funnel: three stages

1.1 showed that no single model is fast enough. 1.2 named the signals. This module splits the work into three stages, each with its own time budget, model and metric. It also explains two odd-looking choices: ranking hands on 50 videos although the user sees 10, and retrieval uses five sources.

### 1.3.1 Jobs, candidate counts and latency per stage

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

**One request, step by step**

1. **Fetch user features:** the request carries only a user ID and context such as time and device. So the system first looks up the user's features in a **feature store**: profile, recent watches, click rate per category. This lookup is called **feature hydration**.
2. **Retrieval:** a two-tower model turns those features into a list of 64 numbers, called an embedding. Every video's embedding is computed in advance and stored in a FAISS index, kept in the retrieval servers' memory and rebuilt after each retrain (See 4.5.5). The index finds the 100 closest videos. It does approximate nearest neighbor (ANN) search: it skips most of the catalog, so it is fast but can miss some matches (See 4.1.1).
3. **Hydrate the candidates:** retrieval returns only 100 video IDs. So the system looks up each video's features, plus user-video features such as "this user's click rate on this creator".
4. **Ranking:** DCNv2 scores the 100 from those user and video features. It has three outputs, one per signal (See 1.2.1), so it is a multi-task model. It keeps the top 50.
5. **Re-ranking:** MMR (maximal marginal relevance; Carbonell and Goldstein, SIGIR 1998) picks 10 videos that score well and are not too similar to each other, and puts them in order.
6. **Serving** sends the 10 to the phone.

**Why each stage has its own metric**

**Core idea:** each stage has a different job, so each uses its own metric.

| Stage | Biggest risk | Metric |
|---|---|---|
| **Retrieval** | Missing a good video. Extra weak ones are fine, since ranking drops them. A missed one never comes back. | **Recall@100**: how many of the videos the user would like made it into the 100 |
| **Ranking** | A bad video in the top 10, or a good one ranked too low | **Precision@10**: how many of the 10 the user engages with. **nDCG@10**: are the good ones near the top (See 7.3). **Per head**: ROC-AUC and PR-AUC, are positives scored above negatives (See 7.4); log loss, are the probabilities right (See 7.5) |
| **Re-ranking** | All 10 are too alike | **Diversity**: how many categories (category coverage), how many creators (creator diversity), how similar each pair is (ILS / ILD). **Plus nDCG**, so good videos aren't pushed out for the sake of variety (See 1.3.2) |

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

- The median request takes about 120ms (See 8.1.1). But the slowest requests use nearly every budget at once. So a stage more than 10ms over its budget pushes them past 300ms. Ranking at 150ms makes it 340ms.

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

> PITFALL: "The model stages use 160ms of 300ms, so ranking can take 140ms more." The 160ms is model time only. Network and rendering take another 130ms, so only about 10ms is left.

> FIXED: Older notes showed 3B -> 100 -> 50 -> 10 as the only funnel. When retrieval returns thousands of candidates, a small pre-ranking model is added: 3B -> 5,000 -> 300 -> 50 -> 10. This system needs none, because DCNv2 scores all 100 within its 100ms (See 4.9.1).

#### Check yourself

1. Follow one request: count, model and budget at each stage. Add the network and the phone. How much of the 300ms is spare?
2. An online store's first stage finds 60% of the products a shopper would buy. The team wants to spend a quarter on a better ranker. What is the most the final list can find, and where should the effort go first?

<details><summary>Answers</summary>

1. Retrieval: 3 billion -> 100, two-tower, about 50ms. Ranking: 100 -> 50, DCNv2, about 100ms. Re-ranking: 50 -> 10, MMR, about 10ms. That is 160ms. Network about 50ms and rendering about 80ms bring it to 290ms, so about 10ms is spare.
2. At most 60%. The ranker only orders what the first stage returns, and nothing later can add a missed product back. So fix the first stage's recall first.

</details>

*Source: core 1.1 (Why Three Stages); core 6.3 (Latency Budget and Breakdown); core 3.8 (Adding a Stage: Pre-Ranking); core 3.3 (Index Sizing); core 6.5 (FAISS Index (In-Memory)); core 6.1 (Core Metrics; per-head AUC and log loss); core 4.4 (Strategy 4: DeepFM); core 8.3 (Wukong); core 5.1 (Why Re-Ranking Exists); core 5.3 (Measuring Re-Ranking Impact); core 7.2 (System Integration: How Stages Work Together; feature hydration; Key Dependency: Retrieval Quality Sets Ceiling); qa Q41; review R02 #8, R02 #26, R02 #28.*

### 1.3.2 Why ranking forwards 50 and not 10

**The question.** The user sees 10 videos. Why does ranking hand re-ranking 50 instead of its top 10?

So that re-ranking can **choose** which 10 to show. Ranking scores each video on its own (pointwise scoring). So it can't see that its top 10 repeat each other. "Six of the 10 are sports" is a fact about the list, not about any one video.

> EXAMPLE: The top of ranking's 50-video pool.
>
> | Rank | Video | Score | Category | Creator |
> |---|---|---|---|---|
> | 1 | Video_A | 0.92 | sports | creator_1 |
> | 2 | Video_B | 0.91 | sports | creator_1 |
> | 3 | Video_C | 0.88 | comedy | creator_4 |
> | 4 | Video_D | 0.87 | sports | creator_9 |
> | 5 | Video_E | 0.85 | music | creator_7 |

- Re-ranking serves Video_A, then Video_C, then Video_E. Video_B is second by score, but it nearly duplicates Video_A (same creator, same category), so it is left out of the top three. A stage that could only reorder the top 10 would have to keep it.

**Diversity needs a different set, not a different order.** Take a slate (the 10 videos served together) with 6 sports, 2 comedy, 1 music and 1 news. One button reorders the 10. The other swaps 2 sports videos for 2 news videos from the pool.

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

- **Category entropy** is a diversity score that is higher when the videos spread evenly over categories. How to compute it comes in 6.5.2. Here, only the result matters:

| Slate | Sports videos | Category entropy |
|---|---|---|
| Start | 6 | 1.0889 |
| Reorder the 10 | 6 | 1.0889, unchanged |
| Swap 2 sports for 2 news | 4 | 1.2799, 17.5% higher |

The system has three diversity metrics, and all three depend only on which videos are in the slate. So only selecting from a bigger pool can change them (See 6.2.2).

| Diversity metric | What it measures |
|---|---|
| Category entropy | how evenly the 10 spread over categories |
| Creator diversity | distinct creators / 10 |
| Intra-list similarity | average similarity over all pairs of videos |

Re-ranking also applies other rules about the whole list, such as exactly 1 ad in the top 10, and moderation. Moderation also needs spares: if a flagged video is removed, re-ranking needs a backup to fill its slot. An ad slot does not: the ad comes from the ad system, and MMR fills the other 9 slots from the pool (See 6.7.2).

**Why 50 and not all 100.** Ranks 51 to 100 are the videos ranking scored lowest. 50 gives enough choice without bringing those back (See 6.2.3).

> PITFALL: Calling re-ranking "reordering the top 10". Older notes did. A stage that only reorders cannot change any of the three diversity metrics, so it could not do its job.

> WEAK: These two are easy to confuse: which stage selects, and which stage orders. Ranking orders 100 by score and cuts at 50, judging each video alone. Re-ranking picks 10 of the 50 and orders them, and its pick for slot 4 depends on slots 1 to 3. Quick rule: DCNv2 is ranking, MMR is re-ranking.

**Same idea elsewhere.** A RAG system (retrieval-augmented generation) passes the top 10 text chunks to a language model. If 6 of them repeat the other 4, the model gets 4 facts, and the chunk with the missing fact sits at rank 11. Picking a varied 10 from a bigger pool with MMR makes room for it (See 6.8.2). Job sites (10 openings at one employer) and stores (ten near-identical black sneakers) have the same problem.

#### Check yourself

1. The slate has 6 sports, 2 comedy, 1 music and 1 news. What happens to the sports count and the entropy if re-ranking (a) only reorders, (b) swaps 2 sports for 2 news?
2. A colleague says: "Ranking does the selection, and re-ranking does the ordering." What is wrong?

<details><summary>Answers</summary>

1. (a) Nothing: sports stays at 6, and entropy stays at 1.0889. (b) Sports drops to 4, and entropy rises to 1.2799, 17.5% higher.
2. Both halves. Ranking produces an order: it sorts 100 by score and cuts at 50. Re-ranking does both: it picks 10 of the 50 and orders them. The real difference: re-ranking's pick for each slot depends on what it already picked. Ranking's never does.

</details>

*Source: core 1.1 (Why Three Stages: why ranking passes 50 and not 10); core 5.1 (Why Re-Ranking Exists; Which Stage Does What; The Re-Ranking Problem; Selection, Not Sorting; How Big Should the Pool Be?; Re-Ranking vs Ranking; The Same Pattern in Other Domains); core 5.2 (The Same Algorithm in Other Domains); core 5.3 (Shannon Entropy: What It Measures); qa Q85, Q86, Q91; weakness 05 (stage attribution).; review R02 #29*

### 1.3.3 Retrieval uses several sources, and CF is a principle, not a model

**The question.** Where do retrieval's 100 candidates come from? And how does collaborative filtering (CF) relate to the two-tower model?

**Why one source is not enough.** The two-tower model learns from clicks. A video uploaded an hour ago has no clicks, and a new user has no history. Both are **cold-start** cases. For new users, two-tower recall is about 15%, against about 70% for warm users (users with a long history). So retrieval blends five sources.

> EXAMPLE: The blend for 100 candidates. TTNN is short for two-tower neural network.
>
> | Source | Slots | What it uses | What it adds |
> |---|---|---|---|
> | Two-tower (TTNN) | 35 | embeddings learned from clicks | personalization |
> | Content-based | 25 | the video's own description: title, category, creator | videos similar to the user's past ones; works for new videos |
> | Item-based CF | 15 | counts of which videos were watched together | needs no user embedding, only one watched video |
> | Popularity | 15 | what is trending | discovery of new content |
> | Social | 10 | the creators the user follows | trusted creators |

- Each source fills its own share of slots, set by how reliable it is for this user's segment (warm users, new users, and so on).
- The merge step removes duplicates and keeps a spread of creators and categories. Then ranking scores the merged list.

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

**What the blend buys**

| Segment | Two-tower alone | All five sources |
|---|---|---|
| Warm users | 70% | 75% |
| New users | 15% | 45% |
| New videos | 30-40% | 40-50% |
| Average | about 50% | about 65% (See 4.6) |

The other sources don't make the two-tower better. They cover the users and videos it has no history for.

> PITFALL: Quoting the blend as "65-75% recall". That mixes the all-user average (about 65%) with the warm-user figure (75%). Always name the segment.

**CF is a principle, not a model.** CF means learning from who interacted with what: users who liked X also like Y.

**Item-based CF** does it with counts and no model at all:

> EXAMPLE: Which videos were watched together with "5-min pasta".
>
> | Video | Also watched by | Count |
> |---|---|---|
> | recipe channel | User_A, User_B, User_C | 3 |
> | cooking tips | User_A, User_C | 2 |
> | 10-min risotto | User_B | 1 |
> | diet recipes | User_C | 1 |

A nightly job counts, for each pair of videos, how many users watched both. User_D watches "5-min pasta", so item-based CF looks up that row and returns the top 2: recipe channel and cooking tips. Nothing looked at what the videos are about.

**The two-tower model** does it with a network. One tower turns the user into 64 numbers, the other turns a video into 64 numbers, and the score is their dot product: multiply position by position, then add. A tiny 3-number version:

| Position | User | Cooking video | Sports video |
|---|---|---|---|
| 1 | 2 | 3 | 0 |
| 2 | 0 | 0 | 3 |
| 3 | 1 | 1 | 1 |
| Dot product with the user | | 2x3 + 0x0 + 1x1 = 7 | 2x0 + 0x3 + 1x1 = 1 |

Training on clicks raises the dot product for clicked pairs and lowers it for the rest. So users with similar click histories get similar embeddings: the same co-watch pattern the counts record.

| Concept | What it is | Examples |
|---|---|---|
| Collaborative filtering (CF) | a principle: learn from user-video interactions | matrix factorization, item-based CF, two-tower, graph-based CF |
| Two-tower neural network (TTNN) | an architecture: user tower + video tower + dot product | one way to implement CF |

**How the implementations differ**

| Method | Strengths | Limits |
|---|---|---|
| Matrix factorization | the older, linear version of two-tower; simple and proven | can't use side features (anything beyond IDs, such as age or category); needs a full retrain for new users or videos |
| Two-tower | trains fast in parallel on GPUs; can use real-time features such as the user's latest watches | more complex |
| Item-based CF | stable: co-watch pairs change slowly, so a table rebuilt nightly stays valid; needs no user embedding | needs at least one watched video (note below) |

> NOTE: Item-based CF is often said to work for cold users. It needs no user embedding, but it needs at least one watched video to look up. So it returns nothing for a user with zero interactions, and works from the first watched video on (See 4.8.1).

> PITFALL: Saying "two-tower vs CF". That compares an architecture with a principle. Compare two-tower (neural CF) with matrix factorization (traditional CF) or item-based CF: all three are CF. A two-tower model trained on clicks is CF. One that also takes content features is a CF and content hybrid (See 4.7).

**Same idea elsewhere.** A store's "bought together" list is CF. It finds products that go together but share no metadata, because buyers put them in the same basket. So stores, like video apps, keep both: CF for behaviour patterns, content for new items.

#### Check yourself

1. Walk through how item-based CF picks videos for User_D, who just watched "5-min pasta". Which step uses the content of any video?
2. A brand-new user with zero interactions opens the app. Which of the five sources return anything, and what changes after the first watched video?

<details><summary>Answers</summary>

1. A nightly job already counted co-watches. For "5-min pasta" the row is recipe channel 3, cooking tips 2, 10-min risotto 1, diet recipes 1. Item-based CF looks it up and returns the top entries. No step uses video content, only the counts.
2. Popularity works fully, since it needs nothing about the user. Content-based works only from signup context such as country or language, so it is thin. Two-tower returns weak candidates, at about 15% recall. Item-based CF and social return nothing: no watched video to look up, and no followed creators. Item-based CF starts working from the first watched video.

</details>

*Source: core 1.1 (Multiple Retrieval Sources and Ensemble Blending; Terminology: Collaborative Filtering vs Two-Tower Architecture); core 3.4 (First: TTNN Is an Architecture, Not a Paradigm; The Objection That Always Comes Up; Type 2: Item-Based CF; Type 3: Matrix Factorization; Type 4: TTNN; Production mix); core 3.5 (Multiple Retrieval Sources); qa Q1, Q2, Q3, Q63, Q144; review R02 #13.*

#### What to remember

- Retrieval: 3 billion -> 100, two-tower, about 50ms, Recall@100. Ranking: 100 -> 50, DCNv2 with three heads, about 100ms, Precision@10 and nDCG@10. Re-ranking: 50 -> 10, MMR, about 10ms, diversity plus nDCG.
- The budgets add up to 160ms for the models and 290ms with the network (50ms) and rendering (80ms). Only about 10ms of the 300ms is spare.
- Retrieval goes for recall, because a missed video can't come back. Ranking goes for precision, because the user sees only 10.
- Ranking forwards 50 so re-ranking can select. Reordering a fixed 10 can't change the diversity metrics, which depend only on the set.
- Retrieval blends five sources (35 / 25 / 15 / 15 / 10 slots). Two-tower alone reaches about 50% recall, the blend about 65%.
- CF is a principle: learn from interactions. Two-tower, matrix factorization and item-based CF are ways to do it.

## 1.4 The offline problem is not the online problem

A model is trained and scored on old data before any user sees it. This module asks why a good score there does not guarantee good results with real users. It comes last, because the answer depends on the funnel: the system chooses what users see, and what they see becomes its next training data.

### 1.4.1 Two different problems

**The question.** How does the problem training solves differ from the one production faces? Why doesn't 0.93 AUC offline guarantee a CTR gain online?

AUC is the chance that the model scores a random clicked video above a random unclicked one. A random model gets 0.5.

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

**Follow one model**

- The trainer fits the new model on a log of past impressions and scores it on a held-out part: say 0.93 AUC. The previous model chose every impression in that log.
- In production, the new model chooses what users see. Users now react to choices the log never had.
- Their reactions become the next log. Production creates data. Offline evaluation only replays it.

**The gaps**

- **Frozen data vs feedback loops.** Online, every recommendation changes tomorrow's data (See 1.4.2).
- **No position vs position bias.** For the same video and user, position 1 gets about 50% clicks and position 10 about 10%, a 5x spread (See 3.4.1).
- **Complete labels vs delayed labels.** Online, new requests are served before the watch-time label exists.
- **Selection bias.** The log has labels only for videos the old system showed (See 3.4.2).
- **Concept drift.** Users change. Action fans in early August want educational videos when school starts (See 3.4.3).

**So** an offline score is not an online result. The online effect is measured with an A/B test: users are split at random, the control group keeps the current model, the treatment group gets the new one, and real CTR, watch time and retention are compared, usually over 1-2 weeks (See 7.7).

**What goes wrong.** A model can win offline and lose online. An illustrative case:

| Model | Offline nDCG | Online CTR | Why |
|---|---|---|---|
| A | 0.75 | -2% | copies the old ordering, so it looks good on the old log |
| B | 0.68 | +3% | shows new videos that have no labels in the log, so they count as misses offline |

More rows don't fix it: a billion rows still only hold what the old model showed. The error is a bias, so it doesn't shrink (See 7.7.1).

> WEAK: These two are easy to confuse: noise and bias. Noise is random error, and it shrinks with more test rows. Bias is error in one direction, and more rows don't shrink it. Offline, the main risk is bias, so a statistically significant offline gain can still be wrong. Only an online test removes it.

#### Check yourself

1. A new model scores 0.93 AUC offline, against 0.91 for the current one. What did the offline number measure, and name three gaps between that test and production.
2. A teammate wants to make the offline result trustworthy by testing on ten times more logged rows. Does that work?

<details><summary>Answers</summary>

1. How well the model predicts clicks on a held-out log that the previous model chose. Gaps: feedback loops against frozen data, position bias that the offline problem leaves out, delayed labels against complete ones. Selection bias and concept drift are two more.
2. No. Ten times more rows from the same old model still have no labels for what it never showed. That is a bias, so more data doesn't shrink it. Only an online test removes it.

</details>

*Source: core 1.1 (Offline Problem != Online Problem); core 2.5 (Position Bias; Feedback Delay; Concept Drift); core 6.1 (Terminology: Offline, Online, Production; Why Offline Numbers Do Not Transfer: The Missing-Label Problem); core 6.2 (Why Online Testing is Required; Experiment Design); core 7.2 (Lesson 1: Offline Metrics Don't Guarantee Online Success); qa Q8, Q115; weakness 06 (offline significance addresses the wrong risk).*

### 1.4.2 The feedback loop trap

**The question.** How can offline AUC rise at every retrain while the platform gets worse?

Because each retrain is tested on a log made by the model's own choices. The model picks what to show, and what users click becomes the next training set. That is a **feedback loop**.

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

**The loop**

1. Day 1: 500 / 500 slots. Action gets 1,000 clicks, cooking 900. Maybe a real preference, maybe noise.
2. The retrain reads that log and scores action a bit higher, so day 2 gives action 550 slots and cooking 450.
3. Users click what they see: action 1,150, cooking 800. The next retrain reads that as a stronger preference, but action also had 100 more slots.
4. This repeats: 800 / 200 by day 10, 950 / 50 by day 30. Cooking creators get almost no views and stop uploading.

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

- The log never records what cooking would have earned with the slots it lost. So "users like action more" and "the model showed action more" look the same in the log.
- It starts even with no real preference. One user likes cooking and travel equally and clicks half of what is shown:

| Round | Model shows | Clicks logged (average) | Next model learns |
|---|---|---|---|
| 1 | 8 cooking, 2 travel | 4 cooking, 1 travel | "clicks cooking 4x more" |
| 2 | 9 cooking, 1 travel | 4.5 cooking, 0.5 travel | "cooking even more dominant" |
| 3 | 10 cooking, 0 travel | 5 cooking, 0 travel | "only likes cooking" |

**Why offline AUC rises.** The test log comes from the same loop, so it is mostly action rows, which the model predicts well. Cooking was rarely shown, so it has almost no labels to be wrong about. Online, short-term CTR can even rise, because users click what they are shown. Meanwhile niche creators leave and long-term retention falls.

**Selection bias vs feedback loop**

| | Selection bias | Feedback loop |
|---|---|---|
| Scope | one day's log | many retrains in a row |
| What happens | only shown videos have labels, so "never offered" is read as "not liked" | that bias repeats, and each log is more lopsided than the last |

**Three fixes**

| Fix | What it does | Why it helps | Cost |
|---|---|---|---|
| Exploration traffic | gives a small share of slots, for example 1%, to random videos | the model didn't choose that part of the log, so it shows reactions to videos the model wouldn't pick | some random videos are a poor match, so some engagement is lost |
| Catalog coverage, tracked across retrains | computes each week the share of the catalog shown to at least one user | a drop week on week means the loop is running; AUC won't show it | - |
| Retention as an A/B guardrail | checks whether users come back next week, not just whether they clicked today | the loop raises clicks while the product gets worse | - |

> PITFALL: Reading day 2 as proof that users prefer action. Action got 350 more clicks, but also 100 more slots. Compare clicks per slot, and trust it only on slots the model didn't choose, such as exploration traffic.

**Same idea elsewhere.** Selection bias shows up wherever an earlier decision picks what gets observed:

| Domain | Has data for | Has no data for |
|---|---|---|
| Web search | results on page 1 | everything on page 2 and later |
| Ads | the ad that won the auction | conversions for the ads that lost |
| Credit scoring | approved loans and their repayment | repayment by rejected applicants |

#### Check yourself

1. On day 2, action got 1,150 clicks and cooking 800. Why is that not proof that users prefer action, and why does offline AUC keep rising?
2. Offline AUC improved at each of the last five retrains, while catalog coverage fell from 12% to 4%. What is happening, and what do you add?

<details><summary>Answers</summary>

1. Action had 550 slots and cooking 450, and more slots bring more clicks whatever users prefer. The log doesn't say what cooking would have earned with equal slots. AUC rises because the test log comes from the same loop: mostly action rows the model predicts well, and almost no cooking labels.
2. A feedback loop: each retrain is tested on its own choices, so AUC rises while the system shows less and less of the catalog. Add exploration traffic, put coverage on the dashboard next to AUC, and use retention as an A/B guardrail.

</details>

*Source: core 1.1 (The Feedback Loop Trap); core 6.1 (Why Offline Numbers Do Not Transfer: The Missing-Label Problem); qa Q8; review R02 #2, R01 #13.*

### 1.4.3 Why watch-time models fail online

**The question.** A model predicts watch time well on the offline test set. Which gaps make it fail in production?

Watch time is a proxy for satisfaction, which shows up later as retention and repeat views. Each gap below widens the distance between the proxy and real satisfaction.

> EXAMPLE: A watch-time model is trained on August logs and tested on a held-out part of August. Its offline numbers are excellent. In September it is deployed.
>
> | Gap | In the offline data | In production | Why it hurts |
> |---|---|---|---|
> | 1. Survivorship bias (the most dangerous) | only videos that passed moderation and got views | brand-new, unvetted videos | the model never saw the failures it now has to score |
> | 2. Label delay | every watch time is already in the log | watch time is known 5-30 minutes later | the user has left before the label exists, so the model optimizes a 30-second proxy, not retention and repeat views |
> | 3. User behaviour drift | August preferences | September users | tastes shift with the seasons, such as short videos in summer and long binges in winter |
> | 4. Feature drift | the old mix of creators | new creators with different features | creator age, verification rates and upload cadence change, so the learned value ranges no longer fit |
> | 5. Feature leakage | a "trending score" computed from future clicks | the feature does not exist yet | offline the feature contains the answer; online it is missing, and accuracy collapses |
> | 6. Sample vs population | mostly urban users aged 20-30 | also rural users aged 50+ | the score describes the users who dominate the logs, not everyone served |

**What goes wrong.** Every gap gives the same symptom: good offline, worse online. Leakage can be large: in the random-split example of section 3, AUC is 0.92 offline and 0.65 in production (See 3.5.2). Drift is slower: online metrics fall over weeks, and the fall is often blamed on seasonality (See 9.4).

**Same idea elsewhere.** A fraud model reads "chargebacks per merchant" on the day the data was exported, so old rows count chargebacks filed later, possibly their own label. The rule everywhere: every input to a row must be computable from data that existed before that row's timestamp.

#### Check yourself

1. Why can a model trained only on videos that passed moderation and got views mis-score a video uploaded a minute ago?
2. A loan model uses "number of late payments by this borrower", read on the day the training data was exported. Is that a leak, and how do you fix it?

<details><summary>Answers</summary>

1. Every training example survived both filters. A new upload has passed neither, and may be exactly the kind the filters remove. The model has never seen such a video, so its prediction has nothing behind it.
2. Yes. A row for an old loan counts late payments made after that row's time, possibly on that very loan. Count only late payments made before each row's timestamp.

</details>

*Source: core 1.1 (Why Watch-Time Models Fail Online Specifically); core 2.6 (Random Split (Wrong for Recommendation)); core 6.1 (Core Metrics: report recall by segment); core 7.2 (Drift: Kinds and Detection; Continuous Improvement Cycle); qa Q9; review R01 #1, R01 #11.*

#### What to remember

- Offline: predict engagement on a held-out log (AUC, Precision@10, nDCG@10). Online: serve 10 videos in 200-300ms to real users (CTR, watch time, retention).
- Offline data is frozen, has no position and has complete labels. Production has feedback loops, a 5x position effect and delayed labels. So every model must pass an A/B test.
- In a feedback loop the model's choices become its next training data: 500 / 500 becomes 950 / 50 by day 30, while offline AUC keeps rising.
- Three fixes: about 1% exploration traffic, catalog coverage tracked across retrains, and retention as an A/B guardrail.
- Watch-time models fail online through survivorship bias, label delay, behaviour drift, feature drift, feature leakage and population mismatch.
