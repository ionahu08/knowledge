## A2.4 Bias in logged data

Even with correct labels, how does the logged data misrepresent what users want? A2.2 and A2.3 made each label correct and handled rare positives. The data can still mislead, because the old system decided what was logged. Position bias: the slot where a video was shown changes its click rate, whatever the video. Selection bias: the log holds labels only for what the old system showed. Repeated at every retrain, it becomes a feedback loop, and offline AUC rises while the platform gets worse. Three more biases follow: popularity, the network effect and recency. The last topic teaches the common fix, exploration traffic: where it is served, which policy picks the videos, what it costs and what is logged. A7.1.3 lists every reason an offline gain can fail online (See A7.1.3). The next module covers drift (See A2.5).

**Builds on:** how a logged impression becomes a labelled row (See A2.1.1), and the click label (See A2.2.1).

### A2.4.1 Position bias


**The question.** How does the position of a video in the feed change its click label? And what does a model trained on those labels learn?

> EXAMPLE: Click rate by feed position, for the same video and the same user.
>
> | Feed position | Click rate relative to position 1 |
> |---|---|
> | 1 | 1.0 |
> | 5 | 0.6 |
> | 10 | 0.2 |
>
> The values are an illustration, and the other positions are not given. Position 1 gets 5 times the click rate of position 10: 1.0 against 0.2.

Nothing about the video or the user changed between the rows of the table. Only the position changed. Now take two videos, X and Y, that are equally good for a group of similar users. The log records them in five steps:

1. The old ranker orders the feed. It puts X at position 1 and Y at position 10 for all of these users.
2. The users click X at the position 1 rate and Y at the position 10 rate, which is 0.2 times as high.
3. The logging pipeline writes one row per impression, with its click label. X's rows are clicks 5 times as often as Y's rows.
4. The training pipeline trains the next model on these rows. The model learns that X is 5 times as clickable as Y for these users.
5. The evaluation job scores models on a held-out part of the same log. A model that ranks X above Y matches the labels, so it scores high.

<figure class="viz" id="viz-A2-4-1-position">
<div class="ctl"><button type="button" data-s="0">X at position 1</button><button type="button" data-s="1">Y at position 1</button></div>
<svg viewBox="0 0 720 246" role="img" aria-label="Click rate by feed position, and what the log written by this feed says about two equally good videos"></svg>
<figcaption>Click rates by position, relative to position 1, from the example; the other positions are not given. Swap the two videos, and the log and what a model learns from it follow the position.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-4-1-position'),svg=f.querySelector('svg');
const P=[[1,1.0],[5,0.6],[10,0.2]];
const draw=s=>{const top=s?'Y':'X',bot=s?'X':'Y',rt=P[0][1],rb=P[2][1];
let g=`<text x="0" y="20" font-size="15" font-weight="700" fill="var(--ink)">Click rate by feed position</text><text x="0" y="40" font-size="13" fill="var(--mute)">relative to position 1; same video, same user</text>`;
P.forEach(([p,v],i)=>{const x=30+i*90,h=v*120;g+=`<rect x="${x}" y="${190-h}" width="56" height="${h}" fill="var(--c1)" fill-opacity="0.55"/><text x="${x+28}" y="${184-h}" text-anchor="middle" font-size="14" fill="var(--ink)">${v.toFixed(1)}</text><text x="${x+28}" y="208" text-anchor="middle" font-size="13" fill="var(--ink)">position ${p}</text>`});
g+=`<line x1="20" y1="190" x2="290" y2="190" stroke="var(--mute)"/><text x="58" y="232" text-anchor="middle" font-size="14" font-weight="700" fill="var(--c2)">video ${top}</text><text x="238" y="232" text-anchor="middle" font-size="14" font-weight="700" fill="var(--c2)">video ${bot}</text>`;
g+=`<text x="340" y="40" font-size="15" font-weight="700" fill="var(--ink)">The log written by this feed</text>
<text x="340" y="66" font-size="14" fill="var(--ink)">video ${top}: click rate ${rt.toFixed(1)} (position 1)</text>
<text x="340" y="90" font-size="14" fill="var(--ink)">video ${bot}: click rate ${rb.toFixed(1)} (position 10)</text>
<text x="340" y="130" font-size="15" font-weight="700" fill="var(--ink)">A model trained on this log learns</text>
<text x="340" y="156" font-size="14" fill="var(--c2)">${top} is ${Math.round(rt/rb)}x as clickable as ${bot}</text>
<text x="340" y="198" font-size="14" fill="var(--mute)">In this illustration, X and Y are</text>
<text x="340" y="220" font-size="14" fill="var(--mute)">equally good for these users.</text>`;
svg.innerHTML=g;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.s===s)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.s)));draw(0)})();
</script>
</figure>

**The rule.** A click label mixes two causes: the video, and the position where it was shown. So raw clicks record part of the old ranker's ordering. A model trained on them learns to agree with the old ranker. An offline test on them gives that agreement a high score.

**What goes wrong.** Position bias is the largest single distortion in click logs. It causes two problems.

1. Each retrain learns the old ordering as if it were user preference. So every new model is trained to agree with the model before it.
2. An offline test cannot show that a different ordering is better. A model that ranks Y first disagrees with the labels of this log, so it scores lower, whatever its real quality (See A7.2.2).

**The fixes.** There are two.

1. **Inverse propensity weighting (IPW).** Each click is weighted by 1 / the chance it was seen. It needs probabilities that the serving system records at decision time, and some randomness in serving. So it is taught with the other remedies for missing labels (See A7.2.3).
2. **Position as a training feature, fixed at serving.** Step by step:
   1. **Log the slot.** The logging pipeline writes the slot of every impression next to its click label.
   2. **Train with it.** The slot is one more input feature. Suppose X and Y each appear at slot 1 for some users and at slot 10 for others. The model sees the relative click rate 1.0 at slot 1 and 0.2 at slot 10 for both videos. So it learns that the slot causes the gap, and that X and Y are equally good.
   3. **Serve with a fixed value.** At serving the slot is not known yet, because the ranker is deciding it. So every candidate gets the same value, for example slot 1. Both X and Y are then predicted equal, and the slot no longer decides their order.

| Watch out | Why |
|---|---|
| The same video must appear at different slots | in the five-step log above, X is always at slot 1, so the model cannot tell X's quality from slot 1's effect |
| Keep the slot out of interactions | if the slot mixes with user and video features, the fixed value can change the order. The usual design gives the slot a small separate part of the model whose output is added to the score |
| The scores are "click rate at slot 1" | they are higher than real click rates, so recalibrate before the probabilities are used |
| It fixes position only | a video the old model never showed still has no label (See A2.4.2) |

This fix needs no logged probabilities and no randomness in serving, so it is the simpler of the two.

> FIXED: Older notes gave absolute click rates by position: 50% at position 1, 30% at position 5 and 10% at position 10. Those rates cannot average to the 8.5% product click rate. The rates are now relative to position 1: 1.0, 0.6 and 0.2. The 5x ratio is the point, and it is kept. The 8.5% product rate is an average over all slots, so slot 1 is above it and slot 10 is below it (See A2.1.5).

> KEY: Position changes the click rate 5x for the same video and user: 1.0 at position 1 against 0.2 at position 10, relative to position 1. So a raw click label records where the old ranker put a video, as well as how good the video is.

#### Check yourself

1. X and Y are equally good for a group of users. The old ranker puts X at position 1 and Y at position 10. Walk through what the log records and what the next model learns. Then swap the two positions.
2. An online store shows 10 products per search. Brand A's product usually appears at position 1, and brand B's at position 10. Brand A gets 5 times the clicks. What data would you need before concluding that shoppers prefer brand A?
3. A new model ranks Y above X. On the old log, it scores worse than a model that ranks X first. Does that show the new model is worse?

<details><summary>Answers</summary>

1. The users click X at the position 1 rate and Y at the position 10 rate, 0.2 times as high. The log records these labels, and the next model learns that X is 5 times as clickable as Y. With the positions swapped, the log shows Y clicked 5 times as often as X, and the model learns the reverse. The labels follow the position, while the two videos stay equally good.
2. You need clicks from impressions where the ranker did not choose the position, such as a small random slice of traffic (See A7.2.3). In this section the position effect is 5x. A store with an effect that large could get the whole gap from position alone.
3. No. On the old log, X is clicked 5 times as often as Y, because X held position 1. A model that copies the old order matches those labels, so it scores high whatever its real quality. Propensity weighting, exploration data or an A/B test can compare the two models (See A7.2.3).

</details>

*Source: core A2.4 (Position Bias); core A7.1 (What Is Central and What Is Peripheral; Why Offline Numbers Do Not Transfer: The Missing-Label Problem); core A9.1 (The Stages Are Coupled Through Data, Not Only Through Requests); review R02 #36.*

### A2.4.2 Selection bias and the feedback loop


**The question.** The log holds labels only for the videos that the old system chose to show. What does a new model learn from such a log? What happens when that repeats at every retrain, so that offline AUC rises while the platform gets worse? And what else changes once the model is live?

**1. Selection bias: one day's log**

> EXAMPLE: One day's log for four users, as an illustration. The old model showed them only action videos, A1 to A4. Two documentaries, D1 and D2, were never shown.
>
> | User | A1 | A2 | A3 | A4 | D1 | D2 |
> |---|---|---|---|---|---|---|
> | U1 | 1 | 0 | 1 | no row | no row | no row |
> | U2 | 1 | 1 | no row | 0 | no row | no row |
> | U3 | 0 | no row | 1 | 1 | no row | no row |
> | U4 | no row | 1 | 0 | 0 | no row | no row |
>
> A 1 means the user clicked. A 0 means the video was shown and not clicked. "No row" means the video was never shown to that user.

The log reaches the next model in four steps:

1. The old ranking model scores action highest for these users. So the serving system shows them only action videos.
2. The users click 7 of the 12 action impressions. The logging pipeline writes 12 rows.
3. The documentaries were never shown, so the log has no row for them. "No row" means "never shown". It does not mean "disliked".
4. The training pipeline trains the new model on the 12 rows. The model learns that action is good for these users. It has no evidence at all about documentaries, so it keeps showing action and ignores them.

<figure class="viz" id="viz-A2-4-2-log">
<div class="ctl"><button type="button" data-e="0">The old model's log</button><button type="button" data-e="1">Plus exploration</button></div>
<svg viewBox="0 0 720 252" role="img" aria-label="A log grid of four users and six videos, showing which user and video pairs have a row"></svg>
<figcaption>One day's log for four users, as an illustration. A dashed cell has no row: the old model never showed that video to that user, which says nothing about whether the user likes it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-4-2-log'),svg=f.querySelector('svg');
const U=['U1','U2','U3','U4'],Vd=['A1','A2','A3','A4','D1','D2'];
const base=[[1,0,1,null,null,null],[1,1,null,0,null,null],[0,null,1,1,null,null],[null,1,0,0,null,null]];
const extra=[[1,4,1],[3,5,0]];
const draw=e=>{const G=base.map(r=>r.slice());if(e)extra.forEach(([i,j,v])=>{G[i][j]=v});
let ar=0,ac=0,dr=0,dc=0;G.forEach(r=>r.forEach((v,j)=>{if(v===null)return;if(j<4){ar++;ac+=v}else{dr++;dc+=v}}));
const x0=56,cw=54,y0=50,ch=36,isX=(i,j)=>e&&extra.some(([a,b])=>a===i&&b===j);
let s=`<text x="${x0+2*cw}" y="16" text-anchor="middle" font-size="14" fill="var(--ink)">action</text><text x="${x0+5*cw}" y="16" text-anchor="middle" font-size="14" fill="var(--ink)">documentary</text><line x1="${x0+4*cw}" y1="4" x2="${x0+4*cw}" y2="${y0+4*ch}" stroke="var(--mute)"/>`;
Vd.forEach((v,j)=>{s+=`<text x="${x0+j*cw+cw/2}" y="40" text-anchor="middle" font-size="14" fill="var(--ink)">${v}</text>`});
U.forEach((u,i)=>{const y=y0+i*ch;s+=`<text x="${x0-10}" y="${y+23}" text-anchor="end" font-size="14" fill="var(--ink)">${u}</text>`;
G[i].forEach((v,j)=>{const x=x0+j*cw;
if(v===null)s+=`<rect x="${x+3}" y="${y+3}" width="${cw-6}" height="${ch-6}" fill="none" stroke="var(--mute)" stroke-dasharray="3 3"/>`;
else s+=`<rect x="${x+3}" y="${y+3}" width="${cw-6}" height="${ch-6}" rx="3" fill="${v?'var(--c4)':'var(--c3)'}" fill-opacity="${v?0.45:0.25}" stroke="${isX(i,j)?'var(--c2)':'none'}" stroke-width="3"/><text x="${x+cw/2}" y="${y+23}" text-anchor="middle" font-size="14" fill="var(--ink)">${v}</text>`})});
s+=`<text x="0" y="222" font-size="13" fill="var(--mute)">1 = clicked; 0 = shown, not clicked; dashed = no row, never shown</text>`;
if(e)s+=`<text x="0" y="244" font-size="13" fill="var(--c2)">magenta border = a row from exploration traffic</text>`;
s+=`<text x="420" y="40" font-size="15" font-weight="700" fill="var(--ink)">What the log holds</text>
<text x="420" y="66" font-size="14" fill="var(--ink)">action: ${ar} rows, ${ac} clicked (${Math.round(100*ac/ar)}%)</text>
<text x="420" y="90" font-size="14" fill="var(--ink)">documentary: ${dr?dr+' rows, '+dc+' clicked':'no rows'}</text>
<text x="420" y="130" font-size="15" font-weight="700" fill="var(--ink)">What a new model can learn</text>
<text x="420" y="156" font-size="14" fill="var(--c2)">${e?'U2 clicked a documentary.':'Action is good for these users.'}</text>
<text x="420" y="180" font-size="14" fill="var(--c2)">${e?'The old model never produced this row.':'About documentaries: no evidence.'}</text>`;
svg.innerHTML=s;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.e===e)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.e)));draw(0)})();
</script>
</figure>

**The fix: exploration.** The serving system fills a small random slice of impressions with videos that the model did not choose. The figure adds two such impressions. U2 saw D1 and clicked it. U4 saw D2 and did not click. These rows show how users react to videos the old model would never pick. So the next model has evidence about documentaries for the first time. Exploration has a real cost. Some random videos are a poor match for the user who sees them, so those impressions get fewer clicks and less watch time.

**2. The feedback loop: selection bias at every retrain**

- **What it is:** each retrain is tested on a log made by the model's own choices. The model picks what to show, and what users click becomes the next training set. Online, every recommendation changes tomorrow's data. So a feedback loop is selection bias repeated across many retrains.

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

<figure class="viz" id="viz-A2-4-2-days">
<div class="ctl"><button type="button" data-day="1">Day 1</button><button type="button" data-day="2">Day 2</button><button type="button" data-day="10">Day 10</button><button type="button" data-day="30">Day 30</button></div>
<svg viewBox="0 0 720 190" role="img" aria-label="How the model splits 1,000 feed slots between action and cooking on the chosen day, with the clicks logged where the example gives them"></svg>
<figcaption>The model sets each day's split from the previous day's clicks, and those clicks depended on the previous split. The log never shows what cooking would have earned with more slots.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-4-2-days'),svg=f.querySelector('svg');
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

<figure class="viz" id="viz-A2-4-2-cycle">
<svg viewBox="0 0 720 280" role="img" aria-label="The feedback loop as a cycle of four steps, with offline AUC computed on the log the cycle produces">
<defs><marker id="arr-1-4-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="30" y="16" width="270" height="64" rx="8"/><rect x="420" y="16" width="270" height="64" rx="8"/><rect x="420" y="196" width="270" height="64" rx="8"/><rect x="30" y="196" width="270" height="64" rx="8"/>
</g>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="165" y="42">The ranking model scores</text><text x="165" y="62">action slightly higher</text>
<text x="555" y="42">Serving gives action more</text><text x="555" y="62">slots: 550 against 450</text>
<text x="555" y="222">Users click what they see:</text><text x="555" y="242">1,150 against 800 clicks</text>
<text x="165" y="222">The next retrain reads the</text><text x="165" y="242">gap as a stronger preference</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-1-4-3)"><path d="M302 48 H416"/><path d="M555 82 V192"/><path d="M418 228 H304"/><path d="M165 194 V84"/></g>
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

- **Detect:** watch two platform-wide numbers across retrains. AUC will not show the problem, because it rises at every retrain.
  - **Catalog coverage:** how many different videos get shown at all.
  - **Exposure diversity:** how evenly impressions are spread across videos or creators. Example (illustrative): two models both show the same 1,000 videos. One spreads impressions evenly. The other gives 90% of them to 10 videos. Coverage is the same; exposure diversity is much lower for the second. Common measures: the share of impressions taken by the top 1% of videos, or the entropy of the impression distribution.
  - **Why both:** the loop first concentrates impressions on fewer videos, and only later stops showing videos entirely. So exposure diversity falls first, and coverage falls later.
  - **Not the same as re-ranking diversity:** ILS and category entropy look at one user's 10 videos. These two look at the whole platform (See A6.4).
- **Fix:** the three fixes below.

| Fix | What it does | Why it helps | Cost |
|---|---|---|---|
| Exploration traffic | gives a small share of slots, for example 1%, to random videos | the model didn't choose that part of the log, so it shows reactions to videos the model wouldn't pick | some random videos are a poor match, so some engagement is lost |
| Catalog coverage, tracked across retrains | computes each week the share of the catalog shown to at least one user | a drop week on week means the loop is running; AUC won't show it | - |
| Retention as an A/B guardrail | checks whether users come back next week, not just whether they clicked today | the loop raises clicks while the product gets worse | - |

> PITFALL: Reading day 2 as proof that users prefer action. Action got 350 more clicks, but also 100 more slots. Compare clicks per slot, and trust it only on slots the model didn't choose, such as exploration traffic.

**The rule.** Training data records the old system's choices as well as the users' preferences. "Users like action" and "the old model showed action" produce the same log. Only rows that the model did not choose can tell the two apart. Repeated at every retrain, the bias grows, because each log is more lopsided than the last.

**What goes wrong.** The new model learns "action is good" and ignores other genres. Then it shows even more action, and the next log is more lopsided. Each retrain repeats this selection bias, and the repeated bias is the feedback loop of part 2. In its example, cooking's share of the feed decreased from 500 of 1,000 slots to 50 by day 30.

> PITFALL: Treating a missing row as a 0. A 0 says the user saw the video and did not click. A missing row says only that the old model did not show the video. Counting it as a 0 records the old model's choice as the user's dislike.

**Same pattern elsewhere.** The useful question in any domain is "what decision produced this data?". Two more cases have the same structure as the log above:

| Domain | The decision that produced the data | Has labels for | Has no labels for |
|---|---|---|---|
| Hiring | who was hired | performance of the people hired | performance of the people screened out |
| Spam filtering | which messages were blocked | messages that were delivered | whether the blocked messages were wanted |

In every such system, an earlier decision chose what gets observed. A model trained on the result learns that decision along with the users' preferences.

**3. Two more changes once the model is live**

Selection bias is one way the data after launch differs from the training log. Two more follow: drift and label delay. Label delay is taught in full in A2.1.4. Drift has its own module, where A2.5.1 to A2.5.3 teach its kinds, detection and handling in full (See A2.5.1). A short form follows.

**Temporal drift.** User interests, item popularity and the data itself change over time.

- **Detect, by kind:**
  - **Concept drift** (interests change): accuracy on recent labels drops while inputs are stable.
  - **Feature drift** (inputs change): feature histograms vs the training window, e.g. PSI. No labels needed, so it is fast.
  - **Base-rate drift** (overall click rate changes): actual rate vs mean predicted rate.
- **Handle it:**
  - **Time-aware features:** time of day, season, recency of the user's interactions.
  - **Freshness and trending scores,** as features or as a boost at re-ranking.
  - **Recency-weighted training:** weight each sample's loss by exp(-lambda * dt).
  - **Sequence models** (RNN, Transformer) for short-term interest.
  - **Retrain often** (retrieval every 6-12 hours, ranking weekly), or online learning.
  - **Recalibrate** when only the base rate moved; no retraining needed.

**Label delay**

- **What it is:** watch time takes 5-30 minutes to arrive, and engagement an hour or more. Online, new requests are served before the label exists.
- **Example:** an impression from 10 minutes ago is recorded as "no like", but the user may still like it (See A2.1.4).
- **Detect:** no separate detector exists. Each label's delay is known in advance, from its collection window.
- **Fix:** offline training waits for complete labels. Online training uses clicks only. Evaluation leaves a gap before the test period.
- **Watch out:** the risk is in the 0 labels. A 1 is final when it happens. A 0 is final only after the window closes.

#### Check yourself

1. Walk through how the four users' log teaches the new model that "action is good". Then say what the two exploration rows add.
2. A hospital trains a model on patient outcomes under the treatments that doctors chose. What decision produced the data, what has no label, and what can the model not learn?
3. In the log, U1 has a row for A2 with click = 0, and no row for D1. What does each one tell the model about U1?
4. On day 2, action got 1,150 clicks and cooking 800. Why is that not proof that users prefer action, and why does offline AUC keep rising?
5. Offline AUC improved at each of the last five retrains, while catalog coverage fell from 12% to 4%. What is happening, and what do you add?

<details><summary>Answers</summary>

1. The old model showed only action, so all 12 rows are action rows, and 7 of them are clicks. The documentaries have no rows. The new model learns from these rows that action gets clicks. It has no evidence about documentaries, so it keeps showing action. The exploration rows show D1 to U2 and D2 to U4. U2 clicked D1, so the log now holds evidence that the old model could never produce.
2. The doctors' choice of treatment produced the data. The outcome of the treatment that was not tried has no label. So the model learns outcomes only for the treatments that doctors already chose for each kind of patient. It cannot learn whether the other treatment would have done better.
3. The A2 row is a real negative label: U1 saw A2 and did not click. The missing D1 row tells the model nothing about U1's taste. It records only that the old model never showed D1 to U1. Counting it as a 0 would turn the old model's choice into U1's dislike.
4. Action had 550 slots and cooking 450, and more slots bring more clicks whatever users prefer. The log doesn't say what cooking would have earned with equal slots. AUC rises because the test log comes from the same loop: mostly action rows the model predicts well, and almost no cooking labels.
5. A feedback loop: each retrain is tested on its own choices, so AUC rises while the system shows less and less of the catalog. Add exploration traffic, put coverage on the dashboard next to AUC, and use retention as an A/B guardrail.

</details>

*Source: core A2.4 (Selection Bias; The Feedback Loop Trap); core A7.11 (Why Offline Gains Fail Online: The Full List); core A2.1 (Feedback Delay); core A2.5 (Concept Drift; Drift: Kinds and Detection); core A7.2 (Why Offline Numbers Do Not Transfer: The Missing-Label Problem); core A2.6 (Temporal Evaluation); core A9.1 (The Stages Are Coupled Through Data, Not Only Through Requests); qa Q8; review R02 #2, #30, #31, #37, #38, R01 #11, #13; weakness 06 (cross-domain transfer).*

### A2.4.3 Popularity bias, network effect and recency bias

**The question.** A2.4.1 and A2.4.2 covered position bias and selection bias. Which other biases does logged data carry? Three more: popularity bias, the network effect and recency bias. How does each one form, and what fixes it?

**1. Popularity bias**

> EXAMPLE: Two videos with the same click rate, 8.5% (illustrative). The old model showed video A 10,000 times and video B 100 times.
>
> | Video | Impressions | Clicks | Positive training rows | View count feature |
> |---|---|---|---|---|
> | A | 10,000 | 850 | 850 | 10,000 |
> | B | 100 | 8.5 on average | 8.5 on average | 100 |

The two videos earn clicks at the same rate. But A has 100 times as many positive rows, and a view count 100 times as large. The loop has four steps:

1. Serving shows popular videos more, so they get more impressions.
2. More impressions bring more clicks, so the training data holds more positive rows for them.
3. The next model trains on those rows and on popularity features such as view counts and trending rank (See A3.1.5). So it scores the popular videos higher.
4. Higher scores bring more impressions in the next round, and step 1 repeats.

<figure class="viz" id="viz-A2-4-3-loop">
<svg viewBox="0 0 720 300" role="img" aria-label="The popularity loop as a cycle of four steps, with the fixes placed at the step where each acts, and logQ shown outside the loop">
<defs><marker id="arr-A2-4-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="20" y="20" width="250" height="56" rx="8"/><rect x="450" y="20" width="250" height="56" rx="8"/><rect x="450" y="176" width="250" height="56" rx="8"/><rect x="20" y="176" width="250" height="56" rx="8"/>
</g>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="145" y="44">1. Serving shows popular</text><text x="145" y="64">videos more often</text>
<text x="575" y="44">2. More impressions bring</text><text x="575" y="64">more clicks</text>
<text x="575" y="200">3. More positive rows and</text><text x="575" y="220">higher view counts</text>
<text x="145" y="200">4. The next model scores</text><text x="145" y="220">popular videos higher</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A2-4-3)"><path d="M272 48 H446"/><path d="M575 78 V172"/><path d="M448 204 H274"/><path d="M145 174 V80"/></g>
<g font-size="13" text-anchor="middle">
<text x="360" y="104" fill="var(--c4)">fixes at step 1: exploration slots,</text>
<text x="360" y="122" fill="var(--c4)">MMR diversity, per-creator caps</text>
<text x="360" y="148" fill="var(--c4)">tracked: long-tail coverage, top-1% share</text>
</g>
<text x="20" y="262" font-size="13" fill="var(--mute)">Outside the loop: logQ corrects how often popular videos appear as in-batch negatives during</text>
<text x="20" y="282" font-size="13" fill="var(--mute)">retrieval training. It does not change what serving shows, so steps 1 to 4 continue.</text>
</svg>
<figcaption>The popularity loop. The fixes act on step 1, what serving shows. The tracked numbers show whether the loop is running.</figcaption>
</figure>

**Part of popularity is real quality.** Some videos are popular because users like them. So the target is the share of exposure that comes from past exposure, and not popularity itself.

**Symptoms.** Two numbers rise across retrains, and one falls (See A1.3.5).

- **The top-1% share** is the share of all impressions that go to the top 1% of videos or creators.
- **The Gini coefficient of exposure** measures how unequally impressions are spread. It is 0 when every creator gets the same number of impressions, and close to 1 when one creator gets all of them.
- **Catalog coverage**, the share of the catalog shown to at least one user, falls.

**The logQ correction does not fix it.** In retrieval training, each row's negatives are the other rows' clicked videos. A popular video appears as a negative in many rows, so training pushes its score down more often. The logQ correction removes that sampling effect (See A4.4.4). It acts only inside training. The exposure loop above runs through what serving shows, so logQ leaves it untouched.

**2. Network effect**

Users and creators are connected, so one exposure changes what others see.

- **Creator side.** More followers give more visibility, through the social retrieval source and the following feed (See A4.7.2). That visibility brings more followers. So established creators grow, and new ones stay invisible.
- **Social spread.** A shared video reaches the sharer's followers. So one user's exposure changes other users' behaviour.
- **Interference in A/B tests.** A treatment user shares a video with a control user. Or the treatment raises a creator's counts, which the control model also reads. Then the two arms are not independent, and a test randomized by user is biased (See A7.9.4).

The fixes: exploration and quotas for new creators (See A4.8.4, A6.6.2). For tests, randomize by cluster, such as a region or a group of connected users, so that most interactions stay inside one arm. Or run a switchback test, which alternates the whole system between the variants over time (See A7.9.4).

**3. Recency bias**

Recency-weighted training and short-term features over-react to recent behaviour (See A2.2.3). One evening of cooking videos fills the next day's feed with cooking. The fix keeps long-term profile features, such as category affinity over weeks, next to the short-term ones. Then one session does not replace the profile. Tune the recency half-life on the period after the training window (See A2.2.3). The item side has the same problem: too strong a freshness boost hides older videos that still satisfy users (See A3.1.4).

**All five biases in one table.**

| Bias | Mechanism | Fix |
|---|---|---|
| Position | the slot changes the click rate 5x for the same video (See A2.4.1) | propensity weighting, or the slot as a training feature fixed at serving |
| Selection and feedback loop | only shown videos get labels, repeated across retrains (See A2.4.2) | exploration traffic, coverage tracked, retention as a guardrail |
| Popularity | exposure creates clicks, and clicks create exposure | exploration slots (See A2.4.4), diversity in MMR (See A6.3.1), per-creator caps (See A6.6.2), long-tail coverage tracked |
| Network effect | followers create visibility, and shares spread exposure | exploration and quotas for new creators; cluster-randomized or switchback tests |
| Recency | recent actions outweigh the lasting profile | long-term features next to short-term ones; the half-life tuned on the following period |

**The rule.** Each bias has one variable that distorts the log or feeds back into it: the slot, the shown set, past exposure, followers or recent actions. Name that variable first. Then fix it where it enters: in what serving shows, in the features, or in the test design.

**What goes wrong.** Without these fixes, the platform concentrates. In the example, A keeps 100 times B's positive rows at the same click rate, and the next round widens the gap. New creators get no audience and stop uploading. A user-randomized test of a social feature reports an effect that is biased by the shares between arms.

> KEY: Popularity bias is the feedback loop with past exposure as the variable. The fix acts on what serving shows; logQ acts only on in-batch negatives in training. Network effects spread one exposure to other users, and recency bias lets one session replace the profile.

#### Check yourself

1. Walk through the popularity loop with videos A and B. At which step does the logQ correction act, and why does it not stop the loop?
2. A podcast app recommends shows partly by follower count, and its social tab shows what friends played. Which bias does each create, and what is one fix for each?
3. A user watched cooking videos for one evening. The next day the whole feed is cooking. Which bias is this, and what change to the features fixes it?

<details><summary>Answers</summary>

1. Serving showed A 10,000 times and B 100 times. At the same 8.5% click rate, A collected 850 positive rows and B about 8.5. The next model scores A higher, so serving shows A even more. logQ acts inside retrieval training: it reduces how often a popular video is pushed down as an in-batch negative. It does not change what serving shows, so the loop continues.
2. Follower count creates the creator-side network effect: shows with many followers get visibility, which brings more followers. Exploration and quotas for new shows are one fix. The social tab spreads one user's plays to friends, so in an A/B test the arms interfere. Randomizing by cluster, or a switchback test, is the fix for the test.
3. Recency bias: short-term features and recency weighting over-react to one session. Keep long-term profile features, such as category affinity over weeks, next to the short-term ones, so the evening does not replace the profile.

</details>

*Source: core A2.4 (Popularity Bias, Network Effect and Recency Bias); core A1.2 (Exposure Concentration); core A4.4 (logQ Correction); core A7.9 (interference between arms); review R02 #47.*

### A2.4.4 Exploration traffic: serving, policies, cost and logging

**The question.** Exploration traffic shows some videos that the ranker would not choose. A2.4.2 and A2.4.3 name it as the fix. Where is it served, which policy picks the videos, what does it cost, and what must be logged with it?

**What it is for.** Three uses.

1. **Data the model did not choose.** Without it, every label comes from the old model's picks. Then the feedback loop narrows the catalog at each retrain (See A2.4.2).
2. **A propensity above 0.** Propensity weighting divides each click by P(shown), the chance that the system showed the video. A deterministic top-K gives each video a P(shown) of 0 or 1, so it cannot correct a video it never shows (See A7.2.3).
3. **First impressions for new videos and creators.** The two-tower model needs about 100 clicks before it learns a new video (See A4.8.3).

**Where it is served.** The re-ranking stage reserves one slot on a share of requests, in the same way it reserves the ad slot (See A6.6.2). A reserved slot is a guarantee. A new-creator boost inside MMR is only a nudge, because a boosted video can still lose to the other candidates. The slot is filled from an exploration pool. The pool holds new uploads and low-confidence videos that pass moderation and eligibility. Content-based retrieval matches them to the user (See A4.8.1). A pool drawn uniformly from all 3 billion videos would show mostly irrelevant videos: a high cost for little information.

**Policies.** A policy decides which pool video fills the slot. Three policies follow. They differ in how they use the evidence so far.

- **Epsilon-greedy.** With probability epsilon, the slot shows a pool video drawn at random. Otherwise it shows the ranked choice. P(shown) is known exactly. With a pool of M videos, each pool video's P(shown) in the slot is epsilon / M. For example, epsilon = 0.1 and M = 1,000 give 0.0001 (illustrative). The cost: it explores weak videos as often as promising ones.
- **UCB (upper confidence bound).** The slot shows the video with the highest `mean click rate + c x sqrt(ln N / n_i)`. Here n_i is the video's impressions, N is the total, and c is a tuned constant. A video with few impressions gets a large bonus, and the bonus shrinks as n_i grows. At N = 10,000, sqrt(ln N / n_i) is 0.68 at 20 impressions, 0.21 at 200 and 0.03 at 10,000. UCB is deterministic, so it gives no P(shown) for weighting unless randomness is added.
- **Thompson sampling.** The policy keeps, for each video, a Beta(1 + clicks, 1 + non-clicks) distribution. A Beta distribution here is a spread of possible click rates: centred near the observed rate, and narrower with more impressions. For each request, the policy draws one rate from each video's distribution and shows the video with the highest draw.

> EXAMPLE: Thompson sampling for one new video against one established video (illustrative).
>
> | Video | Evidence | Distribution | Mean | Spread (standard deviation) | New video's draw is higher |
> |---|---|---|---|---|---|
> | Established | 850 clicks in 10,000 impressions | Beta(851, 9151) | 0.085 | 0.003 | - |
> | New, early | 1 click in 20 impressions | Beta(2, 20) | 0.09 | 0.06 | about 46% of the time |
> | New, later | 10 clicks in 200 impressions | Beta(11, 191) | 0.054 | 0.016 | about 4% of the time |

Follow the new video through the policy.

1. After 20 impressions, the policy knows little about the new video. Its distribution is wide, so its draw is often high. It wins the slot about 46% of the time.
2. After 200 impressions, the evidence shows a click rate near 5.4%. The distribution narrows around 5.4%, below the established video's 8.5%. So the new video wins only about 4% of the time.
3. So exploration falls as evidence grows, with no rule written for it. A video with good early clicks keeps winning draws, and a weak one stops.

P(shown) exists for Thompson sampling, but no formula gives it. It must be computed by simulation at the moment of the decision.

<figure class="viz" id="viz-A2-4-4-thompson">
<div class="ctl"><button type="button" data-k="0">new video: 1 click in 20</button><button type="button" data-k="1">new video: 10 clicks in 200</button></div>
<svg viewBox="0 0 720 250" role="img" aria-label="The middle 90 percent of the click-rate distributions of a new video and an established video, and how often the new video's draw is higher"></svg>
<figcaption>Illustration. Each band holds the middle 90% of a video's possible click rates, from the 5th to the 95th percentile; the tick is the mean. The share of wins is computed from the two Beta distributions.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-4-4-thompson'),svg=f.querySelector('svg');
const lg=x=>{const c=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];x-=1;let a=c[0];const t=x+7.5;for(let i=1;i<9;i++)a+=c[i]/(x+i);return 0.5*Math.log(2*Math.PI)+(x+0.5)*Math.log(t)-t+Math.log(a)};
const N=8000,hi=0.4,dx=hi/N;
const dens=(a,b)=>{const lb=lg(a)+lg(b)-lg(a+b),d=[];for(let i=0;i<N;i++){const x=(i+0.5)*dx;d.push(Math.exp((a-1)*Math.log(x)+(b-1)*Math.log(1-x)-lb))}return d};
const cum=d=>{const F=[];let s=0;for(let i=0;i<N;i++){s+=d[i]*dx;F.push(s)}return F};
const qt=(F,p)=>{for(let i=0;i<N;i++)if(F[i]>=p)return (i+0.5)*dx;return hi};
const est=[851,9151],dE=dens(...est),FE=cum(dE);
const cases=[{n:'1 click in 20 impressions',a:2,b:20},{n:'10 clicks in 200 impressions',a:11,b:191}];
const X=r=>110+r*1600;
const band=(y,a,b,F,col,name)=>{const m=a/(a+b),sd=Math.sqrt(a*b/((a+b)*(a+b)*(a+b+1))),q1=qt(F,0.05),q2=qt(F,0.95);
return `<text x="8" y="${y+18}" font-size="14" fill="var(--ink)">${name}</text><rect x="${X(q1)}" y="${y}" width="${Math.max(2,X(q2)-X(q1))}" height="26" rx="4" fill="${col}" fill-opacity="0.35" stroke="${col}"/><line x1="${X(m)}" y1="${y-4}" x2="${X(m)}" y2="${y+30}" stroke="var(--ink)" stroke-width="2"/><text x="${X(0.25)+24}" y="${y+18}" font-size="13" fill="var(--mute)">mean ${m.toFixed(3)}, sd ${sd.toFixed(3)}</text>`};
const draw=k=>{const c=cases[k],dN=dens(c.a,c.b),FN=cum(dN);let win=0;for(let i=0;i<N;i++)win+=dN[i]*FE[i]*dx;
let s=`<text x="8" y="22" font-size="15" fill="var(--ink)">New video after ${c.n}, against an established video</text>`;
s+=band(50,c.a,c.b,FN,'var(--c2)','new video');
s+=band(104,est[0],est[1],FE,'var(--c1)','established');
const ticks=[0,0.05,0.1,0.15,0.2,0.25].map(t=>`<line x1="${X(t)}" y1="156" x2="${X(t)}" y2="164" stroke="var(--mute)"/><text x="${X(t)}" y="182" text-anchor="middle" font-size="13" fill="var(--mute)">${t.toFixed(2)}</text>`).join('');
s+=`<line x1="${X(0)}" y1="160" x2="${X(0.25)}" y2="160" stroke="var(--mute)"/>${ticks}<text x="${X(0.125)}" y="200" text-anchor="middle" font-size="13" fill="var(--mute)">click rate</text>
<text x="8" y="236" font-size="15" fill="var(--c2)" font-weight="700">The new video's draw is higher in about ${Math.round(win*100)}% of requests.</text>`;
svg.innerHTML=s;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.k===k)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.k)));draw(0)})();
</script>
</figure>

**How much.** A small reserved share, for example 1% of slots (illustrative). The explore/exploit share of A4.8.4, 20%, is a different quantity. It is the share of new-creator traffic that goes to low-confidence content (See A4.8.4).

**What it costs.** Each exploration slot replaces a ranked video with one that the model rates lower. Illustrative: 1% of impressions are exploration, and explored videos are clicked at 5% instead of 8.5%. Then the product click rate is 0.99 x 8.5% + 0.01 x 5% = 8.465%, about 8.47%. That is a relative drop of 0.41%.

- **Measure the cost directly.** Run an A/B test with and without exploration slots. Or compare the click rate of exploration slots with ordinary slots at the same position.
- **Limit the cost** with a capped share, a pool filtered for relevance, and a bandit that stops exploring a video once its evidence is enough. A bandit is a policy that updates its choices as clicks arrive, as UCB and Thompson sampling do.
- **The benefit shows slowly.** Catalog coverage and new-creator retention improve over months. A two-week test does not show it (See A7.10.3).

**Logging.** The serving system logs P(shown) and the policy version with the impression, at the moment of the decision (See A2.1.3).

1. P(shown) depends on that second's pool and policy. So it cannot be recomputed later. If it was not logged, the exploration data cannot be reweighted.
2. On the exploration slots alone, every pool video has the same P(shown). So that slice is an unbiased sample of the pool, and it needs no reweighting.
3. Propensity weighting is needed when exploration rows are mixed with ordinary rows, whose P(shown) is close to 1 (See A7.2.3).
4. The slot's position also changes its clicks. So the slot is logged too, and corrected for (See A2.4.1).

**The new-video ramp.** A4.8.3 sets which source serves a new video at each level of evidence. Content-based retrieval comes first, then an exploration slice, then the two-tower model after about 100 clicks (See A4.8.3). Exploration is the mechanism behind the slice. A bandit runs the ramp for each video: a video with good early clicks gets more exploration traffic, and a weak one gets less.

**The rule.** Reserve a small, capped share of slots for exploration, filled from a relevance-filtered pool. Choose the video with a policy that uses the evidence, and log P(shown), the policy version and the slot at decision time.

**What goes wrong.**

- **No exploration.** The feed narrows at each retrain. Propensity weighting cannot correct videos that were never shown. New videos never get their first clicks.
- **Too much exploration, or a uniform pool.** The click rate falls for little information.
- **P(shown) not logged.** The exploration rows cannot be reweighted later, because the propensity depended on that moment's pool and policy.

> KEY: Exploration is a reserved slot on a small share of requests, filled from a filtered pool. Epsilon-greedy knows P(shown) exactly; UCB is deterministic; Thompson sampling explores a video less as its evidence grows, from 46% of wins to 4% in the example. At 1% of slots, the illustrative cost is 8.5% -> 8.47% clicks.

#### Check yourself

1. Walk through Thompson sampling for the new video. Why does it win about 46% of draws after 20 impressions and about 4% after 200?
2. A music app reserves 1 of its 20 daily playlist tracks for songs from new artists. Explored songs are played to the end at half the usual rate. Which numbers must it log for each explored track, and how should it measure the cost?
3. A team mixes exploration rows with ordinary rows in one training set, and did not log P(shown). Why can it not fix this later?

<details><summary>Answers</summary>

1. After 20 impressions with 1 click, the new video's distribution, Beta(2, 20), has mean 0.09 and a spread of 0.06. So its draw is often above the established video's 0.085, which has a spread of only 0.003. That happens in about 46% of draws. After 200 impressions with 10 clicks, Beta(11, 191) has mean 0.054 and spread 0.016. Most of its draws now fall below 0.085, so it wins only about 4%.
2. It must log, with each explored track, the probability that the policy showed that track, the policy version and the track's position in the playlist. To measure the cost, it can run an A/B test with and without the reserved track. Or it can compare the completion rate of explored tracks with ordinary tracks at the same position.
3. P(shown) depended on the pool and the policy at the moment of each decision, and neither is stored. The ordinary rows have P(shown) close to 1, and the exploration rows far less. Without the logged values, the training set cannot weight the two kinds correctly.

</details>

*Source: core A2.4 (Exploration Traffic; Selection Bias; The Feedback Loop Trap); core A4.8 (new-video ramp); core A6.6 (reserved slots); core A7.2 (P(shown) and IPW); review R02 #48.*

#### What to remember

- Position changes the click rate 5x for the same video and user: relative rates 1.0 at position 1, 0.6 at position 5 and 0.2 at position 10. The 8.5% product click rate is an average over all slots.
- Position bias has two fixes: propensity weighting, which needs probabilities logged at serving time (See A7.2.3), and the slot as a training feature, set to one fixed value at serving.
- The log has rows only for what the old model showed. "No row" means "never shown", so a new model learns the old model's choices, such as "action is good".
- Selection bias repeated across retrains is the feedback loop: 500 / 500 slots on day 1 become 950 / 50 by day 30, while offline AUC rises at every retrain. Track catalog coverage and exposure diversity, and use retention as an A/B guardrail.
- Popularity bias is the feedback loop with past exposure as the variable. Its fixes act on what serving shows; the logQ correction acts only on in-batch negatives in training, so it leaves the loop running.
- The network effect makes user-randomized tests biased, so social features need cluster-randomized or switchback tests. Recency bias needs long-term profile features next to the short-term ones.
- Exploration reserves one re-ranking slot on a small share of requests, filled from a relevance-filtered pool. Log P(shown), the policy version and the slot at decision time. Illustrative cost at 1% of slots: clicks 8.5% -> 8.47%.
- Thompson sampling explores a video less as its evidence grows: a new video wins about 46% of draws after 1 click in 20 impressions, and about 4% after 10 clicks in 200.

## A2.5 Drift

Why does a model get worse when nothing has failed, and how do you tell the causes apart? A2.4 showed how the old system's choices distort the log. This module covers a distortion that needs no choice at all: the world changes after the data is logged. User interests, the feature inputs and the overall click rate can all change. A model trained on the old data then gets worse, although no code changed and no job failed. A2.5.1 names four kinds of drift and two look-alikes. A2.5.2 shows how fast and slow checks tell them apart, and A2.5.3 how each kind is handled. A2.5.4 separates concept drift from overfitting, which give the same training curve and need opposite fixes. A7.1.3 lists every reason an offline gain can fail online (See A7.1.3).

### A2.5.1 Kinds of drift

**The question.** What can change between the data a model was trained on and the data it serves? Drift means the data being served moves away from the training data. The model then gets worse, and nothing reports an error. This topic names the four kinds of drift, two problems that look like drift, and how one kind is measured.

**Why drift matters.** Three facts make it dangerous.

- Nothing breaks visibly. The model runs, and its old test-set scores still look good.
- The damage shows slowly, as online metrics fall over weeks. It is often blamed on the season.
- "Nobody changed anything" is the typical report. The code stayed the same, and the data around it moved.

> EXAMPLE: Four changes after a model ships, one of each kind.
>
> | Kind | What changed | Example |
> |---|---|---|
> | Input drift | the inputs look different | more new users arrive, or new creators change the video features |
> | Concept drift | the same inputs now mean something different | during Aug 1-24 these users preferred action videos; from Aug 26, back-to-school season, the same users with the same features prefer educational videos |
> | Base-rate drift | how often the positive happens | the click rate falls from 8.5% to 6% |
> | Prediction drift | the model's scores look different | the average predicted click rate rises |

Write x for a row's features and y for its label. Each kind changes a different part.

1. **Input drift** changes the distribution of x: feature values, the traffic mix or the content mix. What x predicts stays the same. Input drift is also called feature drift. It lowers accuracy, because the feature ranges the model learned no longer describe the incoming data. The response is to retrain on recent data.
2. **Concept drift** changes what the same x predicts. The inputs can look exactly as before. It lowers accuracy, and the response is to retrain more often. A2.5.4 separates it from overfitting (See A2.5.4).
3. **Base-rate drift** changes the rate of y, such as clicks 8.5% -> 6%. The order of the scores can stay right. When the rate falls, every predicted probability stays at the old level, so all of them are too high together. That breaks calibration: the predicted probabilities no longer match the real rates (See A7.5.1). PR-AUC also changes with the model unchanged, because a random model's PR-AUC equals the positive rate (See A7.6.2). The response is to recalibrate. No retraining is needed for this kind alone.
4. **Prediction drift** changes the distribution of the model's scores. It is a symptom. One of the kinds above, or a bug, produces it. So the response is to find which one.

**Two look-alikes.** Two problems give the same symptoms, and neither is drift.

- **Training-serving skew.** The same feature is computed one way in training and another way at serving. Nothing changed over time. The fix is in the pipeline, and retraining does not help (See A2.6.5).
- **The feedback loop.** The model trains on data that its own recommendations produced, so the system slowly narrows. The fix is exploration traffic (See A2.4.2, A9.1.3).

**Other names for the same kinds.** Other texts use other names. The mapping:

| Name in other texts | What changes | Name in these notes |
|---|---|---|
| data drift, feature drift, covariate shift | the distribution of x; what x predicts stays the same | input drift |
| label drift, prior shift | the rate of y | base-rate drift |
| concept drift | what the same x predicts | concept drift |
| prediction drift, score drift | the distribution of the scores | prediction drift |
| model drift, model decay | the model's accuracy falls | a symptom of any kind above |
| content drift, catalog drift | the mix of items in the catalog or the candidate pool | input drift on the item side (See A6.7.3) |

"Data drift" is used in two ways. Some texts mean input drift only. Others mean any change in the data, label drift included. So ask which one is meant. "Model drift" names a symptom. The model did not change; the data did. So it calls for measuring the inputs, the scores and the base rate one at a time (See A2.5.2).

**Measuring input drift.** A monitoring job compares a bucketed histogram of each feature now against the training window. Two distance scores are common. Write a_i for the current share of bucket i, and e_i for its share in the training window.

```
KL divergence:  KL(a, e) = sum over buckets of a_i x ln(a_i / e_i)            not symmetric
PSI:            PSI      = sum over buckets of (a_i - e_i) x ln(a_i / e_i)     = KL(a, e) + KL(e, a)
```

PSI is the population stability index. It equals the sum of KL in both directions, so swapping the two histograms gives the same PSI.

> EXAMPLE: The user mix by history depth (illustrative). In the training window, 10% of requests come from new users, 70% from regular users and 20% from warm users. This week it is 25%, 60% and 15%.
>
> | Bucket | Training share e | This week a | (a - e) x ln(a / e) |
> |---|---|---|---|
> | new | 0.10 | 0.25 | 0.15 x 0.916 = 0.137 |
> | regular | 0.70 | 0.60 | -0.10 x -0.154 = 0.015 |
> | warm | 0.20 | 0.15 | -0.05 x -0.288 = 0.014 |
> | PSI | | | 0.167 |
>
> KL(a, e) = 0.093 and KL(e, a) = 0.074. Their sum is the PSI, 0.167.

<figure class="viz" id="viz-A2-5-1-psi">
<div class="ctl"><label for="p251">New users this week</label><input type="range" id="p251" min="0" max="5" step="1" value="3"><output id="o251"></output></div>
<svg viewBox="0 0 720 250" role="img" aria-label="The user mix in the training window against this week, at the chosen share of new users, with PSI and KL in both directions"></svg>
<figcaption>Illustration: the user mix by history depth. Move the share of new users away from the training window's 10%. PSI grows, and it is the sum of the two KL directions. No label enters either score.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-5-1-psi'),svg=f.querySelector('svg'),r=f.querySelector('#p251'),o=f.querySelector('#o251');
const E=[10,70,20],A=[[10,70,20],[15,67,18],[20,64,16],[25,60,15],[30,56,14],[40,48,12]],nm=['new','regular','warm'];
const draw=()=>{const a=A[+r.value].map(v=>v/100),e=E.map(v=>v/100);o.textContent=A[+r.value][0]+'%';
let psi=0,k1=0,k2=0;a.forEach((v,i)=>{psi+=(v-e[i])*Math.log(v/e[i]);k1+=v*Math.log(v/e[i]);k2+=e[i]*Math.log(e[i]/v)});
let s=`<rect x="420" y="10" width="14" height="12" fill="var(--c1)" fill-opacity="0.55"/><text x="440" y="21" font-size="13" fill="var(--ink)">training window</text><rect x="560" y="10" width="14" height="12" fill="var(--c2)" fill-opacity="0.6"/><text x="580" y="21" font-size="13" fill="var(--ink)">this week</text>`;
nm.forEach((n,i)=>{const x=60+i*130,h1=e[i]*190,h2=a[i]*190;
s+=`<rect x="${x}" y="${170-h1}" width="44" height="${h1}" fill="var(--c1)" fill-opacity="0.55"/><text x="${x+22}" y="${164-h1}" text-anchor="middle" font-size="13" fill="var(--ink)">${Math.round(e[i]*100)}%</text>
<rect x="${x+50}" y="${170-h2}" width="44" height="${h2}" fill="var(--c2)" fill-opacity="0.6"/><text x="${x+72}" y="${164-h2}" text-anchor="middle" font-size="13" fill="var(--ink)">${Math.round(a[i]*100)}%</text>
<text x="${x+47}" y="190" text-anchor="middle" font-size="14" fill="var(--ink)">${n}</text>`});
s+=`<line x1="50" y1="170" x2="410" y2="170" stroke="var(--mute)"/>
<text x="440" y="80" font-size="15" fill="var(--c2)" font-weight="700">PSI = ${psi.toFixed(3)}</text>
<text x="440" y="108" font-size="14" fill="var(--ink)">KL(this week, training) = ${k1.toFixed(3)}</text>
<text x="440" y="132" font-size="14" fill="var(--ink)">KL(training, this week) = ${k2.toFixed(3)}</text>
<text x="440" y="156" font-size="14" fill="var(--mute)">sum of the two KL values = ${(k1+k2).toFixed(3)}</text>
<text x="8" y="232" font-size="14" fill="var(--mute)">Both scores read only the inputs. A change in what the inputs predict leaves them at 0.</text>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

Both scores read only x. So neither can find concept drift, where x looks the same and only what it predicts has changed (See A2.5.2).

**The rule.** Name the kind before choosing a fix. Input drift moves x, concept drift moves what x predicts, and base-rate drift moves the rate of y. Prediction drift is a symptom of one of them or of a bug. Skew and the feedback loop look like drift and need their own fixes.

**What goes wrong.** Each kind breaks something different, so a single response fails.

| Kind | What it breaks | Wrong response, and why |
|---|---|---|
| Input drift | accuracy | waiting for labels before looking: a histogram finds it the same day |
| Concept drift | accuracy | stronger regularization: data from the training period still does not describe the later period |
| Base-rate drift | calibration and PR-AUC; the order can stay right | a full retrain: recalibration alone is enough |
| Prediction drift | nothing by itself | treating it as a cause: it points to another kind or to a bug |
| Skew (look-alike) | accuracy at serving | retraining: the new model learns from the same mismatched values |
| Feedback loop (look-alike) | catalog coverage and exposure diversity | trusting offline AUC: it rises at every retrain |

> KEY: Drift is the served data moving away from the training data, and it reports no error. Input drift moves x, concept drift moves what x predicts, base-rate drift moves the rate of y, and prediction drift is a symptom. PSI = KL(a, e) + KL(e, a), read from feature histograms only, so it cannot find concept drift.

#### Check yourself

1. Walk through the PSI of the user-mix example. Which bucket contributes most, and why does PSI not change if you swap the two histograms?
2. After interest rates rise, a credit-risk model sees applicants whose incomes and histories look the same as before, but more of them default. Which kinds of drift are these?
3. A fraud model: a new merchant category brings larger transaction amounts, while fraudsters keep the same tactics. Which kind of drift is it, and which check finds it first?

<details><summary>Answers</summary>

1. The new-user bucket contributes most: (0.25 - 0.10) x ln(2.5) = 0.137 of the 0.167. The regular and warm buckets add 0.015 and 0.014. Swapping a and e flips the sign of both (a - e) and ln(a / e), so each term stays the same. PSI is the sum of KL in both directions, 0.093 + 0.074.
2. Concept drift, because the same inputs now lead to more defaults. And base-rate drift, because defaults are more common overall. The inputs look the same, so a histogram of incomes and histories finds neither. Accuracy and the predicted against the actual default rate on recent loans find them.
3. Input drift: the inputs moved, and what they predict did not. A histogram of transaction amounts against the training window finds it first. It needs no labels, so it works the same day.

</details>

*Source: core A2.5 (Drift Names and How They Map; Drift: Kinds and Detection); core A7.4 (a random model's PR-AUC equals the positive rate); review R01 #11, R02 #31, #38.*

### A2.5.2 Detecting drift and telling the kinds apart

**The question.** A metric is falling, and no job failed. Which checks find drift, and how do you read them together to tell the kinds apart?

Every kind of drift produces the same falling online number. So the falling number cannot say which kind is at work. The kinds separate only when the inputs, the scores and the base rate are checked one at a time.

> EXAMPLE: Five incidents (illustrative). In each, an online metric is falling.
>
> | Incident | Feature histograms | Score histogram | Accuracy on recent labels | Predicted vs actual rate | Reading |
> |---|---|---|---|---|---|
> | 1 | new-user share 10% -> 25% (PSI 0.167) | shifted | down | - | input drift |
> | 2 | unchanged | - | down | - | concept drift |
> | 3 | unchanged | average predicted click rate up 30% overnight, no retrain | - | - | a bug or training-serving skew |
> | 4 | unchanged | unchanged | unchanged | predicted 8.5%, actual 6% | base-rate drift |
> | 5 | - | - | offline AUC rising at every retrain | - | catalog coverage falling: a feedback loop |

The checks run at two speeds.

1. **Fast checks, with no labels.** A monitoring job compares each important feature's histogram this week with the training window, using a distance score such as PSI (See A2.5.1). It does the same for the score histogram. It also tracks the share of each user segment and device. None of these needs a label, so they run the same day.
2. **Slow checks, with labels.** An evaluation job computes accuracy on recent days, as AUC and log loss. It also compares the actual positive rate with the mean predicted rate. These wait for the labels, and the labels arrive late: an engagement label takes an hour or more (See A2.1.4).
3. **Across retrains.** A platform-wide job tracks catalog coverage and exposure diversity, the share of the catalog shown and how evenly impressions are spread (See A2.4.2). These numbers fall in a feedback loop, while offline AUC rises.

**Read them together.**

| Inputs | Scores | Accuracy | Calibration | Most likely | Response |
|---|---|---|---|---|---|
| shifted | - | down | - | input drift | retrain on recent data |
| stable | - | down | - | concept drift | retrain more often |
| stable | shifted | any | - | a bug or training-serving skew | fix the pipeline; do not retrain |
| stable | - | stable | off | base-rate drift | recalibrate |
| coverage and exposure diversity falling across retrains | - | looks fine | - | feedback loop | exploration traffic |

Here "calibration off" means the mean predicted rate no longer matches the actual rate.

**Why feature histograms can never find concept drift.** In concept drift the inputs look the same. Only what they predict has changed. So every feature histogram matches the training window, and PSI stays near 0. Only labels show it: accuracy on recent labelled data falls while the inputs are stable.

**Why scores shifted with stable inputs point to a bug.** The model is a fixed function of its inputs. If the inputs did not move and no retrain happened, its scores cannot move by themselves. So something between the inputs and the scores changed. That is a bug, or a feature computed differently at serving than in training, which is training-serving skew (See A2.6.5). Check the serving path before retraining anything.

**The rule.** Run the fast checks first: feature histograms, the score histogram and segment shares. Then read the slow checks when the labels arrive: accuracy and predicted against actual rate. Diagnose from the combination. Do not diagnose from the falling online number alone.

**What goes wrong.** The falling number looks the same under every cause, so a team that studies only that number can name causes and cannot choose between them. A team that retrains on incident 3 learns from the same broken values. A team that retrains on incident 4 pays for a full retrain where recalibration alone was enough.

> WEAK: These two are easy to confuse: naming a possible cause of a falling metric, and telling the possible causes apart. Naming input drift, concept drift or a bug is easy. The useful step is the measurement that separates them. The falling metric cannot be that measurement, because it looks the same under every cause. The rule that separates them: measure the inputs, not the output. Check the feature histograms, the score histogram and the base rate one at a time.

> KEY: Fast checks need no labels: feature and score histograms and segment shares. Slow checks need labels: accuracy and predicted against actual rate. Inputs shifted with accuracy down is input drift. Inputs stable with accuracy down is concept drift. Scores shifted with stable inputs is a bug or skew. Only calibration off is base-rate drift.

#### Check yourself

1. Walk through incident 4. The click rate falls from 8.5% to 6%, and the feature histograms are unchanged. Which checks show it, which kind is it, and what is the cheapest correct fix?
2. An online store's purchase model loses accuracy in December. Feature histograms show many more first-time buyers than in the training window. Which reading comes first, and what do you do?
3. Inputs and accuracy are stable, but PR-AUC fell this month. A teammate says the model got worse. What else could explain it, and which check decides?

<details><summary>Answers</summary>

1. The feature histograms are unchanged, so it is not input drift. Accuracy is unchanged too. The check that shows it is the actual rate against the mean predicted rate: the model still predicts about 8.5% on average, and the actual rate is 6%. So it is base-rate drift. The order of the scores can still be right, while every probability is too high. The cheapest correct fix is recalibration on recent data, with no retrain.
2. Inputs shifted and accuracy down reads as input drift. The fast check found it without labels. Retrain on recent data that includes the new mix of buyers.
3. Base-rate drift: a random model's PR-AUC equals the positive rate, so PR-AUC moves when the positive rate moves, with the model unchanged. The check that decides is the actual positive rate against the mean predicted rate over the same month. If the rate fell, recalibrate.

</details>

*Source: core A2.5 (Drift: Kinds and Detection); core A6.7 (When a Tuned Constant Stops Working: measure the inputs, not the output); review R01 #11, R02 #31; weakness 05 (production debugging: the discrimination step).*

### A2.5.3 Handling drift

**The question.** Drift has been found and its kind named (See A2.5.2). Which methods keep the model current? "Temporal drift", also called temporal dynamics, is the umbrella name for user interests, item popularity and the data changing over time. Under it, the kinds stay separate, because each kind has its own fix.

> EXAMPLE: Two changes on a food delivery app.
>
> | Change | Repeats? | How it is handled |
> |---|---|---|
> | more orders every Friday evening | yes, every week | the model learns it from time features, so it is no longer drift |
> | 500 new restaurants sign up this month | no | input drift on the item side: detect it with feature histograms, then retrain |

The same split holds for videos. Viewing changes by time of day and by day of week, and those patterns repeat. Back-to-school in late August is a new pattern for the model, so it needs fresh data (See A2.5.4).

**Predictable change: model the time.** A change that repeats is learned by the model once it has the right features. Then it is no longer drift.

| Method | What it does | Watch out |
|---|---|---|
| Time-aware features | time of day, day of week, season (See A3.1.2) | handles only patterns that repeat in the training data |
| Freshness score | `freshness = exp(-lambda x dt)`, with dt the time since upload or since the last activity. A feature, or a boost at re-ranking | lambda sets how fast it decays, and it is tuned |
| Trending score | the recent engagement rate, such as likes, comments and shares per hour. A feature, or a boost at re-ranking (See A3.1.5) | compute it only from data before the row's time, or it leaks the label (See A2.6.3) |
| Sequence models | encode the user's recent actions in order, so short-term interest enters each request (See A3.4.1) | they cost more at serving than aggregate features |

**Unpredictable change: update the model.**

| Method | What it does | Watch out |
|---|---|---|
| Frequent retraining | per stage: retrieval every 6-12 hours, the ranker weekly (See A8.5.1) | a monthly retrain is too slow for a feed |
| Recency-weighted loss | multiplies each row's loss by `w = exp(-lambda x dt)`, with dt the row's age, so recent behaviour counts more | a sample weight, not a feature. Too large a lambda throws away most of the data |
| Online learning | updates the model on each new event, for example FTRL for linear models | not used in this system. Its "online training" is batch retraining every 6-12 hours on clicks (See A8.5.2) |
| Recalibration | refits the map from score to probability on recent data | the fix for base-rate drift alone. No retraining is needed |

**Recency weighting, worked.** The recency weight of A2.2.3 and this loss weight are the same curve. A half-life h gives `lambda = ln 2 / h`. So a 30-day half-life is lambda = 0.693 / 30 = 0.0231 per day. A row 30 days old then gets exp(-0.0231 x 30) = 0.5, and a row 90 days old gets 0.125. Too large a lambda, such as a 7-day half-life, gives a 30-day-old row 0.051. Rows spread evenly over 90 days then average about 0.12 of a full weight, so most of the data barely counts (See A2.2.3).

**The procedure.** Four steps, each with its actor.

1. **The monitoring job detects the kind first** (See A2.5.2). Feature drift and base-rate drift are not changes in user interest, so a model that handles time well still needs detection.
2. **The team picks the response by kind.** Input drift: retrain on recent data. Concept drift: retrain more often. Base-rate drift: recalibrate. A bug or skew: fix the pipeline.
3. **An evaluation job watches validation loss as an early warning.** The test set shows the problem too late.
4. **The online A/B test is the ground truth.** Offline metrics are computed on a period that has already passed.

**The rule.** Detect by kind first, then pick the response. Model repeating change with time features. Update the model for change that does not repeat, and recalibrate when only the base rate moved.

**What goes wrong.** Merging the kinds into one "temporal drift" loses two things.

- **Base-rate drift needs only recalibration.** Treated as general drift, it gets a full retrain, and the cost of that retrain is wasted.
- **Input drift is found the same day, without labels.** Treated as general drift, it may wait for labels before anyone looks.

Two more failures follow from the tables. A retrain once a month is too slow for a feed where trends change within hours. And time features cannot help with a new event, because they learn only patterns that repeat in the training data.

> KEY: Repeating change is modelled with time features, freshness and trending scores, and sequence models. Change that does not repeat needs an update: retraining (retrieval every 6-12 hours, the ranker weekly), a recency-weighted loss, or recalibration when only the base rate moved. Detect the kind before choosing.

#### Check yourself

1. The click rate falls from 8.5% to 6%, and the feature histograms are unchanged. Walk through which kind this is and what the cheapest correct fix is.
2. A team uses a recency-weighted loss with lambda = 0.099 per day. What is the half-life, and what weight does a 30-day-old row get?
3. A model with time-of-day and season features loses accuracy during a new kind of event it never saw. Why did the time features not help, and what does?

<details><summary>Answers</summary>

1. The inputs are stable and the overall rate moved, so it is base-rate drift. The ranking order can still be right, but the probabilities are too high. Recalibrate on recent data; no retrain is needed.
2. The half-life is ln 2 / lambda = 0.693 / 0.099 = 7 days. A 30-day-old row gets exp(-0.099 x 30) = 0.051. So last month's rows barely count, and the model forgets lasting tastes.
3. Time features learn only patterns that repeat in the training data. A new event has no earlier example, so the change does not repeat. Retraining on recent data handles it, with monitoring to detect it.

</details>

*Source: core A2.5 (Handling Temporal Drift; Concept Drift (Temporal Overfitting): How to handle drift); core A3.1 (Freshness Features: lambda = ln 2 / half-life); review R02 #38.*

### A2.5.4 Concept drift vs overfitting


**The question.** Training loss decreases while validation loss rises. That curve can mean overfitting or concept drift. How do you tell them apart, and why does it matter?

Two definitions come first. Overfitting means the model learned the noise in its training rows in place of the general pattern (See B1.4.1). Concept drift means the model learned a true pattern of its training period, and then the world changed. The same inputs now predict a different outcome.

> EXAMPLE: A month of logs split by date, with a change of season inside it. A2.6.1 covers how to split by date.
>
> | Period | Dates | What users prefer |
> |---|---|---|
> | Training | Aug 1-24 | action videos |
> | Gap (A2.6.1) | Aug 25 | not used |
> | Later period | Aug 26-31: validation Aug 26-28, test Aug 29-31 | educational videos, because school starts |

A model trained on Aug 1-24 learned that these users want action. That was true. In the later period, the same users with the same features want educational videos. So validation loss rises, and the curve looks like overfitting.

The two causes give the same curve, and their fixes are opposite:

| | Overfitting | Concept drift |
|---|---|---|
| What the model memorized | noise in the training rows | the training period |
| Symptom | training loss decreases, validation loss rises | training loss decreases, validation loss rises |
| Fix | regularization: dropout, L2, early stopping | retrain more often, on recent data |
| Why the other fix fails | - | regularizing harder does not make August data describe September |

Here L2 means L2 regularization: a penalty on the sum of the squared weights, added to the loss (See B1.4.3). It is unrelated to the L2 normalization of A3.5.5.

**The direct test.** The evaluation scores one more set: held-out rows from the training period itself.

1. The split job sets aside a random slice of the Aug 1-24 rows before training. The model never trains on them.
2. The evaluation job scores three sets after training: the training rows, the held-out slice and the later period.
3. An overfit model is bad on both unseen sets. It never learned the general pattern, so new rows from its own period fail too.
4. A drifted model is fine on the held-out slice and bad only on the later period. Its knowledge is correct for its own period and out of date after it.

| | Training loss | Held-out, same period | Later period |
|---|---|---|---|
| Overfitting | 0.20 | 0.45 | 0.47 |
| Drift | 0.30 | 0.31 | 0.45 |

The held-out column separates the two cases. The overfit model's loss rises from 0.20 to 0.45 on rows from its own period. The drifted model's loss rises only from 0.30 to 0.31 there.

<figure class="viz" id="viz-A2-5-4-diagnose">
<svg viewBox="0 0 720 282" role="img" aria-label="Timeline of the training and later periods, and loss bars for the overfitting and drift cases on training rows, same-period held-out rows and the later period"></svg>
<figcaption>The held-out rows from the training period separate the two cases. The overfit model is already bad on them (0.45); the drifted model is fine on them (0.31) and bad only on the later period (0.45).</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-5-4-diagnose'),svg=f.querySelector('svg');
const X=d=>40+(d-1)*20;
let s=`<rect x="${X(1)}" y="20" width="${X(25)-X(1)}" height="28" fill="var(--c1)" fill-opacity="0.3"/><text x="${(X(1)+X(25))/2}" y="39" text-anchor="middle" font-size="14" fill="var(--ink)">training rows: Aug 1-24, users prefer action</text>
<rect x="${X(25)}" y="20" width="${X(26)-X(25)}" height="28" fill="none" stroke="var(--mute)" stroke-dasharray="3 3"/><text x="${(X(25)+X(26))/2}" y="62" text-anchor="middle" font-size="11" fill="var(--mute)">gap</text>
<rect x="${X(26)}" y="20" width="${X(29)-X(26)}" height="28" fill="var(--c3)" fill-opacity="0.35"/><text x="${(X(26)+X(29))/2}" y="39" text-anchor="middle" font-size="13" fill="var(--ink)">26-28</text>
<rect x="${X(29)}" y="20" width="${X(32)-X(29)}" height="28" fill="var(--c2)" fill-opacity="0.3"/><text x="${(X(29)+X(32))/2}" y="39" text-anchor="middle" font-size="13" fill="var(--ink)">29-31</text>
<text x="${X(1)}" y="68" font-size="13" fill="var(--mute)">held-out slice: rows from Aug 1-24, kept out of training</text>
<text x="${X(32)}" y="88" text-anchor="end" font-size="13" fill="var(--mute)">later period: back-to-school, users prefer educational videos</text>`;
const K=[['training rows','var(--c1)'],['held-out, same period','var(--c4)'],['later period','var(--c3)']];
K.forEach(([n,c],i)=>{const x=40+i*200;s+=`<rect x="${x}" y="112" width="14" height="14" fill="${c}" fill-opacity="0.7"/><text x="${x+22}" y="124" font-size="14" fill="var(--ink)">${n}</text>`});
const G=[['Overfitting',[0.20,0.45,0.47],120],['Drift',[0.30,0.31,0.45],420]];
G.forEach(([name,v,gx])=>{v.forEach((val,i)=>{const h=val*200,x=gx+i*62;s+=`<rect x="${x}" y="${250-h}" width="50" height="${h}" fill="${K[i][1]}" fill-opacity="0.7"/><text x="${x+25}" y="${244-h}" text-anchor="middle" font-size="14" fill="var(--ink)">${val.toFixed(2)}</text>`});
s+=`<text x="${gx+87}" y="272" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${name}</text>`});
s+=`<line x1="100" y1="250" x2="660" y2="250" stroke="var(--mute)"/>`;
svg.innerHTML=s})();
</script>
</figure>

> PITFALL: Reading the same-period score as an estimate of production performance. The slice comes from the training period, and production always predicts a later period. The slice only tells overfitting and drift apart.

**A second check.** Ask whether the later period differs in structure from the training period: a season change, a holiday, a product launch or a new cohort of creators. A gap only across such a boundary points to drift. A gap at every time split points to overfitting.

**How to handle drift.**

1. Watch validation loss as an early warning. The test set shows the problem too late.
2. Retrain often, on recent data. In this system the retrieval model retrains online every 6-12 hours, and the ranker retrains weekly on complete labels (See A8.5.2). Do not reach for stronger regularization.
3. Do not wait 30 days between retrains on a platform where trends change every hour.
4. Treat the online A/B test as the ground truth. Offline metrics are proxies computed on a period that has already passed.

**Concept drift is one kind of drift.** Input drift changes the distributions of the features. Concept drift changes what the same inputs predict, while the inputs stay the same. So feature histograms cannot detect concept drift. Accuracy on recent labeled data decreases instead (See A2.5.1).

> NOTE: The drift toward clickbait in A2.2.6 and A8.5.2 is a different problem. There the users stay the same. The click-only retrains change the model, so each run ranks clicked-and-left videos a little higher. In concept drift the users change, as when school starts on Aug 26. A model that stays the same then makes out-of-date predictions. The fixes differ too: complete labels for clickbait drift, and recent data for concept drift.

**The rule.** Overfitting fails on new rows from its own period. Drift fails only on a later period. Score a same-period held-out slice to tell them apart. Then regularize for overfitting, or retrain more often for drift.

**What goes wrong.** The wrong fix leaves the problem in place. Stronger regularization makes a drifted model fit August less closely, and the training data still holds nothing from September.

> KEY: The same curve, training loss down and validation loss up, has two causes with opposite fixes. A held-out slice from the training period separates them: an overfit model is already bad there (0.45), and a drifted model is not (0.31).

**Same pattern elsewhere.** A fraud model's precision decreases after a new scam pattern appears. On a held-out slice from its training period, it still scores well. So the cause is drift, and the fix is to retrain on recent labeled data more often.

#### Check yourself

1. Walk through the diagnosis with the two rows of the table. Which number separates the two cases, and what does each fix change?
2. An online store trains on Nov 1-20 and validates on Nov 21-30, which holds a holiday sale. Validation loss is far above training loss. The same-period held-out slice scores close to the training loss. Overfitting or drift, and what do you do?
3. Training loss is 0.20, the same-period held-out slice 0.44 and the later period 0.52. What is going on?

<details><summary>Answers</summary>

1. The same-period held-out slice separates them. The overfit model goes from 0.20 on its training rows to 0.45 on unseen rows from the same period. So it never learned the general pattern. The drifted model goes from 0.30 to only 0.31 there, and fails only on the later period, at 0.45. Regularization makes an overfit model memorize less noise. Frequent retraining gives a drifted model data from the new period.
2. Drift. The model is fine on unseen rows from its own period and fails only after a structural change, the holiday sale. Retrain on recent data more often. Stronger regularization would not teach the model what shoppers do during the sale.
3. Mostly overfitting, because the model is already bad on its own period: 0.20 against 0.44. The further rise to 0.52 on the later period suggests some drift on top. Fix the overfitting first, then check whether a retrain on recent data closes the rest of the gap.

</details>

*Source: core A2.5 (Concept Drift (Temporal Overfitting)); core B1.4 (L1/L2 Regularization); core A2.5 (Drift: Kinds and Detection); qa Q43 (data pipeline file); review R01 #11, R01 #16.*

#### What to remember

- Drift is the served data moving away from the training data, with no error. Input drift moves the features x, concept drift moves what x predicts, base-rate drift moves the rate of the label, and prediction drift is a symptom. Skew and the feedback loop only look like drift.
- PSI = KL(a, e) + KL(e, a) compares feature histograms: a user mix of 10 / 70 / 20 that moves to 25 / 60 / 15 gives PSI 0.167. It reads only the inputs, so it cannot find concept drift.
- Fast checks need no labels: feature and score histograms, segment shares. Slow checks need labels: AUC, log loss, predicted against actual rate. Inputs shifted with accuracy down: input drift. Inputs stable with accuracy down: concept drift. Scores shifted with stable inputs: a bug or skew. Only calibration off: base-rate drift.
- Repeating change is learned from time features, freshness and trending scores, and sequence models. Other change needs an update: retraining, a recency-weighted loss, or recalibration when only the base rate moved. Detect the kind first.
- Overfitting means the model learned the noise in its training rows. Concept drift means it learned a true pattern of its period, and then the world changed. Both give the same curve; regularize for overfitting, and retrain more often for drift.
- A held-out slice from the training period separates them. Overfitting: 0.20, 0.45, 0.47. Drift: 0.30, 0.31, 0.45.
- Here the retrieval model retrains every 6-12 hours on clicks, and the ranker weekly on complete labels. Clickbait drift is a different problem: the users stay the same, and the click-only retrains change the model.

## A2.6 Offline-online consistency: splits, leakage and skew

How is data split so that an offline score predicts production? A2.5 showed that the world changes from one period to the next. Production always predicts the future from the past, so the evaluation must do the same. A2.6.1 splits the rows by date, with a gap day for labels that arrive late. A2.6.2 replaces k-fold cross-validation with folds that move forward in time. A2.6.3 shows that a correct split is not enough: features and upstream models can still carry information from after the split date. This is called leakage, and one leaking setup scored AUC 0.92 offline and 0.65 in production. A2.6.4 teaches the fix, point-in-time correctness. A2.6.5 and A2.6.6 cover two related gaps: a feature computed differently at serving, and a test set unlike the users served. A7.1.3 lists every reason an offline gain can fail online (See A7.1.3).

**Builds on:** the split job of the pipeline (See A2.1.1), label delay (See A2.1.4), and drift (See A2.5).

### A2.6.1 Temporal split


**The question.** How should a month of logs be divided into training, validation and test sets, so that evaluation imitates production?

Each set has one job. The training set is what the model learns from. The validation set tunes settings, such as when to stop training. The test set scores the finished model once.

> EXAMPLE: Logs from Aug 1-31, split by date.
>
> | Set | Dates | Days | Share of the month |
> |---|---|---|---|
> | Training | Aug 1-24 | 24 | about 77% |
> | Gap, not used | Aug 25 | 1 | about 3% |
> | Validation | Aug 26-28 | 3 | about 10% |
> | Test | Aug 29-31 | 3 | about 10% |
>
> The shares count days: 24 of 31 is 77.4%, 1 of 31 is 3.2%, and 3 of 31 is 9.7%.

The split works in five steps:

1. The split job reads each row's date and assigns the row to a set by its date alone.
2. The trainer learns from the Aug 1-24 rows only.
3. The split job leaves the Aug 25 rows out. The engagement label arrives an hour or more after the impression, and the offline retrain waits about 24 hours for it. So in production the model always serves with its last day of data missing. Without the gap, the offline model would have one more recent day than production ever has, and a training row from the last evening could take its label from an event inside the validation period (See A2.1.4).
4. The tuning step chooses settings on the Aug 26-28 rows, which the model never trained on.
5. The evaluation job scores the finished model once, on the Aug 29-31 rows.

So every evaluated row is later than every training row. Production works the same way: a model trained on the past serves requests from the future.

<figure class="viz" id="viz-A2-6-1-split">
<svg viewBox="0 0 720 246" role="img" aria-label="Two timelines of August: a temporal split into training, validation and test days, and a random split that mixes rows from every day"></svg>
<figcaption>Top: every evaluated row is later than every training row, as in production, and the dashed day is the gap. Bottom: a random split puts rows from every day into training, so user U's later sessions train the model that is then tested on U's Aug 2 click.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-6-1-split'),svg=f.querySelector('svg');
const X=d=>40+(d-1)*20;
let s=`<defs><marker id="arr-3-5-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>`;
s+=`<text x="0" y="18" font-size="15" font-weight="700" fill="var(--ink)">Temporal split</text>`;
for(let d=1;d<=31;d++){if(d===25){s+=`<rect x="${X(d)+0.5}" y="28.5" width="18" height="25" fill="none" stroke="var(--mute)" stroke-dasharray="3 3"/>`;continue}const c=d<=24?'var(--c1)':d<=28?'var(--c3)':'var(--c2)';s+=`<rect x="${X(d)}" y="28" width="19" height="26" fill="${c}" fill-opacity="0.5"/>`}
s+=`<text x="${X(1)+10}" y="70" text-anchor="middle" font-size="13" fill="var(--mute)">Aug 1</text><text x="${X(25)+10}" y="70" text-anchor="middle" font-size="13" fill="var(--mute)">gap: Aug 25</text><text x="${X(31)+10}" y="70" text-anchor="middle" font-size="13" fill="var(--mute)">Aug 31</text>
<text x="${(X(1)+X(25))/2}" y="90" text-anchor="middle" font-size="14" fill="var(--ink)">train Aug 1-24, about 77%</text>
<text x="716" y="90" text-anchor="end" font-size="14" fill="var(--ink)">validate Aug 26-28, about 10%</text>
<text x="716" y="110" text-anchor="end" font-size="14" fill="var(--ink)">test Aug 29-31, about 10%</text>`;
s+=`<text x="0" y="132" font-size="15" font-weight="700" fill="var(--ink)">Random split</text>`;
for(let d=1;d<=31;d++){s+=`<rect x="${X(d)}" y="164" width="19" height="21" fill="var(--c1)" fill-opacity="0.5"/><rect x="${X(d)}" y="185" width="19" height="5" fill="var(--c2)" fill-opacity="0.8"/>`}
s+=`<path d="M${X(10)} 160 V154 H${X(30)+19} V160" fill="none" stroke="var(--c1)" stroke-width="2"/><text x="${(X(10)+X(30)+19)/2}" y="146" text-anchor="middle" font-size="14" fill="var(--ink)">user U's sessions from Aug 10-30: in training</text>`;
s+=`<path d="M${X(10)-4} 158 C ${X(7)} 150, ${X(3)} 150, ${X(2)+10} 161" fill="none" stroke="var(--c2)" stroke-width="2" marker-end="url(#arr-3-5-1)"/>`;
s+=`<circle cx="${X(2)+9.5}" cy="198" r="5" fill="var(--c2)"/><text x="${X(1)}" y="218" font-size="14" fill="var(--ink)">test row: user U, video V, Aug 2</text>
<text x="${X(1)}" y="238" font-size="13" fill="var(--mute)">each day: 80% of its rows train the model (blue), 20% test it (magenta)</text>`;
svg.innerHTML=s})();
</script>
</figure>

**The rule.** Split by time and keep the time order: train on the past, test on the future. Production always predicts the future, so the evaluation must do the same. Where labels arrive late, leave a gap between training and the evaluated days. The cost is one day of training data.

**What goes wrong.** A random split shuffles the month and puts 80% of the rows in training. Then rows from Aug 30 train the model, and rows from Aug 2 test it. User behaviour changes over the month, so the model learns patterns that had not happened yet on the test day. The measured example combines a random split with features computed over the whole month. It scored AUC 0.92 offline and 0.65 in production (See A2.6.3).

A split by time is necessary, and it is not sufficient. Features and upstream models must also stop at the cutoff (See A2.6.3).

> FIXED: Older notes used other dates for this split. One file had validation Aug 26-27 and test Aug 28-31. A drift example trained on Aug 1-15 and tested on Aug 26-31. The split then became train Aug 1-25, validate Aug 26-28, test Aug 29-31, with no gap. That contradicted the rule to leave a gap where labels are delayed. The split now trains on Aug 1-24 and leaves Aug 25 out.

> KEY: Train Aug 1-24, leave Aug 25 out as the gap, validate Aug 26-28, test Aug 29-31. Every evaluated row is later than every training row, as in production.

#### Check yourself

1. Walk through why the temporal split imitates production. Which rows train the model, which tune it, and which score it once?
2. A hotel booking site logs searches and bookings for March 1-31. Propose a split. What goes wrong with a random 80/20 split?
3. A teammate splits the rows by time correctly, but computes "total views" once over Aug 1-31 and joins it onto every row. Is the evaluation now safe?

<details><summary>Answers</summary>

1. The model trains on Aug 1-24, Aug 25 is left out as the gap, the settings are tuned on Aug 26-28, and the finished model is scored once on Aug 29-31. Every scored row is later than every training row. Production also serves the future with a model trained on the past, so the test imitates production.
2. Train on March 1-24, leave March 25 out as a gap if the booking labels arrive late, validate on March 26-28 and test on March 29-31. A random split puts late-March rows into training. A test row from early March is then scored by a model that has seen the same traveller's later searches and bookings. That model was trained on rows from after the booking. At a real early-March request, the booking has not happened yet.
3. No. A time split of the rows is necessary but not sufficient. Each training row reads a view count that includes views from after its own date, up to Aug 31. Compute the feature as of each row's own timestamp (See A2.6.3).

</details>

*Source: core A2.6 (Temporal Split (Correct); Random Split (Wrong for Recommendation); Why This Matters for Recommendations); core A2.6 (Temporal Evaluation); qa Q40, Q48.*

### A2.6.2 Rolling (walk-forward) validation instead of k-fold

**The question.** Why does k-fold cross-validation leak on logged data? What replaces it, and how are settings chosen under a split by time?

k-fold cross-validation splits the rows into k groups, called folds. It trains on k - 1 folds and tests on the remaining one, k times, so every fold is tested once.

> EXAMPLE: August logs, 5 folds.
>
> | Version | How the folds are made | Test fold 3 holds | Its training rows include |
> |---|---|---|---|
> | Shuffled 5-fold | rows shuffled, then cut into 5 folds | rows from every day of August | rows from after every test row's date |
> | Blocked 5-fold | consecutive days: Aug 1-6, 7-12, 13-18, 19-24, 25-31 | Aug 13-18 | Aug 1-12 and Aug 19-31 |

**Why k-fold leaks here.**

1. **Shuffled k-fold** puts rows from after a test row's date into training. A test row from user U on Aug 2 is then scored by a model that trained on U's sessions from Aug 10-30. That is the random split of A2.6.3, case 1, repeated k times. So it inflates the offline score in the same way: AUC 0.92 offline and 0.65 in production in the measured case (See A2.6.3).
2. **Blocked k-fold** does not fix it. A middle block, such as Aug 13-18, is tested with training blocks on both sides. So the model still trains on Aug 19-31, its future.

**The rolling-origin backtest.** Train on the past, test on the next period, then move the cutoff forward (illustrative weeks):

```
fold 1:  train weeks 1-4   gap   test week 5
fold 2:  train weeks 1-5   gap   test week 6
fold 3:  train weeks 1-6   gap   test week 7
```

1. **Every fold tests only on the future of its training data.** Production always predicts the future from the past, so each fold imitates production (See A2.6.1).
2. **Each fold leaves a gap before its test period.** The gap is as long as the label window, so the last training rows have complete labels (See A2.1.4). Features are computed point-in-time in every fold (See A2.6.4).
3. **The window can expand or slide.** The example expands the training window. A sliding window keeps its length fixed, such as the last 4 weeks. Match the window to how production retrains.
4. **The cutoff steps by the retrain cadence.** The ranker retrains weekly, so a weekly step tests the model as it will be used (See A8.5.1).
5. **The evaluation job reports the mean and the spread across folds.** A result that holds in one fold only describes that period.

<figure class="viz" id="viz-A2-6-2-rolling">
<svg viewBox="0 0 720 300" role="img" aria-label="Shuffled k-fold, blocked k-fold and a rolling-origin backtest on a time axis, with training rows in blue, test rows in magenta and gaps dashed"></svg>
<figcaption>Blue: training rows. Magenta: test rows. Dashed: the gap. Only the rolling-origin folds keep every training row before every test row.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-6-2-rolling'),svg=f.querySelector('svg');
const X=d=>150+(d-1)*18;let s='';
s+=`<text x="8" y="40" font-size="14" fill="var(--ink)">Shuffled 5-fold</text><text x="8" y="58" font-size="13" fill="var(--mute)">one fold, August</text>`;
for(let d=1;d<=31;d++){s+=`<rect x="${X(d)}" y="28" width="17" height="22" fill="var(--c1)" fill-opacity="0.5"/><rect x="${X(d)}" y="50" width="17" height="6" fill="var(--c2)" fill-opacity="0.8"/>`}
s+=`<text x="${X(1)}" y="74" font-size="13" fill="var(--c2)">test rows on every day, and training rows on every day</text>`;
s+=`<text x="8" y="104" font-size="14" fill="var(--ink)">Blocked 5-fold</text><text x="8" y="122" font-size="13" fill="var(--mute)">fold 3, August</text>`;
for(let d=1;d<=31;d++){const t=d>=13&&d<=18;s+=`<rect x="${X(d)}" y="92" width="17" height="28" fill="${t?'var(--c2)':'var(--c1)'}" fill-opacity="${t?0.6:0.5}"/>`}
s+=`<text x="${(X(13)+X(19))/2}" y="140" text-anchor="middle" font-size="13" fill="var(--ink)">test Aug 13-18</text><text x="${(X(19)+X(32))/2}" y="140" text-anchor="middle" font-size="13" fill="var(--c2)">training after the test block</text>`;
s+=`<text x="8" y="176" font-size="14" fill="var(--ink)">Rolling origin</text><text x="8" y="194" font-size="13" fill="var(--mute)">weeks 1 to 7</text>`;
const W=w=>150+(w-1)*72;
for(let w=1;w<=7;w++)s+=`<text x="${W(w)+35}" y="292" text-anchor="middle" font-size="13" fill="var(--mute)">week ${w}</text>`;
[4,5,6].forEach((n,i)=>{const y=172+i*36;
s+=`<rect x="${W(1)}" y="${y}" width="${W(n+1)-W(1)-1}" height="26" fill="var(--c1)" fill-opacity="0.5"/>`;
s+=`<rect x="${W(n+1)+0.5}" y="${y+0.5}" width="11" height="25" fill="none" stroke="var(--mute)" stroke-dasharray="3 3"/>`;
s+=`<rect x="${W(n+1)+12}" y="${y}" width="59" height="26" fill="var(--c2)" fill-opacity="0.6"/>`;
s+=`<text x="${W(n+2)+8}" y="${y+18}" font-size="13" fill="var(--ink)">fold ${i+1}</text>`});
svg.innerHTML=s})();
</script>
</figure>

**Choosing settings under a split by time.** Settings such as the learning rate or a half-life are chosen on validation periods. They are never chosen on the test period (See B1.6.3).

- **With one split.** Train on Aug 1-24, and choose the settings on Aug 26-28. Then retrain on Aug 1-27 with the chosen settings, leave Aug 28 out as the gap, and score Aug 29-31 once.
- **With rolling folds.** Choose the setting with the best mean across the folds' validation periods. Prefer a setting that wins in most folds over one that wins by a large margin in one fold.
- **Time-dependent settings need this most.** These are the recency half-life (See A2.2.3), the length of the training window, and the decay rate of freshness features (See A3.1.4).

**When the folds are worth their cost.** Each fold is a full training run, so 3 folds cost 3 trainings. At this scale, one temporal split already has a small spread from sampling users (See A7.7.2). So use folds for small datasets, to check that a setting holds across seasons, and to find a result that holds in one period only.

**The rule.** Every evaluated row must be later than every training row of its fold, with a gap as long as the label window. So use a rolling-origin backtest instead of k-fold, step it by the retrain cadence, and report the mean and spread across folds. Choose settings on validation periods only.

**What goes wrong.** Shuffled k-fold is a random split repeated k times, so it inflates the offline score in the same way. In the measured random-split case, AUC was 0.92 offline and 0.65 in production. Blocked k-fold still trains its middle folds on their future. A setting chosen on the test period makes the final test score optimistic, because the test period has then been used twice.

> KEY: k-fold leaks on logged data, shuffled or blocked, because a test fold has training rows from after its dates. A rolling-origin backtest trains on the past, leaves a gap, tests on the next period and moves the cutoff forward by the retrain cadence.

#### Check yourself

1. Walk through blocked 5-fold for fold 3 of August. Which training rows come from after the test block, and why does that leak?
2. A news app validates a click model with 5-fold cross-validation over one month of logs. What goes wrong, and what should it use instead?
3. A team retrains weekly and wants to tune the recency half-life. Describe a three-fold backtest, and how it picks the half-life.

<details><summary>Answers</summary>

1. Fold 3 tests on Aug 13-18 and trains on Aug 1-12 and Aug 19-31. The Aug 19-31 rows come from after the test block. So the model has seen the same users' later sessions, which a real request on Aug 13 could not have. The offline score is too high, as in the random split.
2. Shuffled folds put rows from after a test fold's dates into training, so the model sees its own future, and the score is inflated. Use a rolling-origin backtest: train on the past, leave a gap as long as the label window, test on the next period, and move the cutoff forward.
3. Fold 1 trains on weeks 1-4 and tests on week 5. Fold 2 trains on weeks 1-5 and tests on week 6. Fold 3 trains on weeks 1-6 and tests on week 7. Each fold leaves a gap before its test week. Each half-life is trained and scored in every fold. The team picks the half-life with the best mean, and prefers one that wins in most folds over one that wins by a large margin once.

</details>

*Source: core A2.6 (Rolling (Walk-Forward) Validation Instead of k-Fold; Random Split (Wrong for Recommendation)); review R02 #47.*

### A2.6.3 Three typical leakage cases


**The question.** How does information from the future get into training or offline testing, even when the rows are split by time? How is each case fixed? And which other gaps between training data and serving look the same from offline?

Leakage means the model sees, in training or offline testing, information that it will not have at serving time. So leakage makes offline scores better than production can deliver.

> EXAMPLE: Three ways August logs can leak, with their fixes.
>
> | Case | What leaks | Fix |
> |---|---|---|
> | 1. Random split | the user's later sessions | split the rows by time |
> | 2. A feature computed after the cutoff | the video's later popularity | compute each feature as of the row's time |
> | 3. An upstream model trained on all data | the test-period clicks, inside the embeddings | train that model only on data before the cutoff |

**Case 1: random split.**

1. The split job shuffles all August rows. It puts 80% in training and 20% in test.
2. One test row is user U's click on video V on Aug 2.
3. Training holds U's sessions from Aug 10-30. So the model has already seen how U behaves later in the month.
4. V's features, such as total views and trending rank, were computed over all of Aug 1-31. So they encode outcomes that had not happened on Aug 2.
5. The model scores the Aug 2 row far too easily. A real request on Aug 2 has only the history before Aug 2.

This is the measured example: AUC 0.92 offline and 0.65 in production. The fix is to split the rows by time (See A2.6.1).

**Case 2: a feature computed after the cutoff.** Here the time split is correct.

1. Video V had 2,000 views on Aug 3. It went viral on Aug 20.
2. The feature job computes "total views" once, on Sept 1, and gets 5,000,000.
3. The join writes 5,000,000 onto every row of V, including the row from Aug 3.
4. The model learns that a video with millions of views on Aug 3 gets clicks. Nobody could know on Aug 3 that V would reach millions. So the feature carries information about which videos will become popular.

The fix is to compute every feature as of the row's own timestamp. This is called point-in-time correctness. A feature store, the service that keeps feature values for training and serving, exists to provide it.

**The computation time decides whether a feature leaks. The feature's type does not.** A creator's follower count from a nightly job, joined to each row by date, is safe. The same job run once on Sept 1 and copied back to every date leaks, like the view count above. So the fix is never to drop the feature. The fix is to recompute it as of the correct moment.

**Case 3: an upstream model trained on all data.**

1. The ranker uses item embeddings from the two-tower model as input features.
2. The two-tower model was retrained on the whole month, Aug 1-31.
3. The ranker's own split is correct. But the embeddings already learned the clicks of the validation and test days.
4. So the ranker's test rows read features that were trained on their own labels.

The fix is to train any model that produces a feature only on data before the cutoff.

<figure class="viz" id="viz-A2-6-3-leak">
<div class="ctl"><button type="button" data-p="0">Leaking pipeline</button><button type="button" data-p="1">Point-in-time pipeline</button></div>
<svg viewBox="0 0 720 300" role="img" aria-label="Cases 2 and 3 on one timeline: where the view-count feature and the item embeddings get their values, in a leaking pipeline and in a point-in-time pipeline"></svg>
<figcaption>Cases 2 and 3 on one timeline; the dashed day is the gap. In the leaking pipeline, both features take information from after the row's time. In the point-in-time pipeline, neither does.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-6-3-leak'),svg=f.querySelector('svg');
const X=d=>40+(d-1)*20;
const draw=p=>{let s=`<defs><marker id="arr-3-5-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker><marker id="arr-3-5-2b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c4)"/></marker></defs>`;
s+=`<rect x="${X(1)}" y="8" width="${X(25)-X(1)}" height="24" fill="var(--c1)" fill-opacity="0.25"/><text x="${(X(1)+X(25))/2}" y="25" text-anchor="middle" font-size="13" fill="var(--ink)">training rows, Aug 1-24</text><rect x="${X(25)+0.5}" y="8.5" width="19" height="23" fill="none" stroke="var(--mute)" stroke-dasharray="3 3"/>
<rect x="${X(26)}" y="8" width="${X(32)-X(26)}" height="24" fill="var(--c2)" fill-opacity="0.25"/><text x="${(X(26)+X(32))/2}" y="25" text-anchor="middle" font-size="13" fill="var(--ink)">val + test</text>
<line x1="${X(1)}" y1="40" x2="${X(33)}" y2="40" stroke="var(--mute)"/>`;
[[3,'Aug 3'],[20,'Aug 20'],[26,'Aug 26'],[32,'Sept 1']].forEach(([d,t])=>{const x=X(d)+10;s+=`<line x1="${x}" y1="40" x2="${x}" y2="46" stroke="var(--mute)"/><text x="${x}" y="60" text-anchor="middle" font-size="13" fill="var(--mute)">${t}</text>`});
s+=`<text x="0" y="92" font-size="14" font-weight="700" fill="var(--ink)">Case 2: total views of video V, on its Aug 3 row</text>
<circle cx="${X(3)+10}" cy="126" r="6" fill="var(--c2)"/><text x="${X(3)+10}" y="148" text-anchor="middle" font-size="13" fill="var(--ink)">Aug 3 row</text>
<line x1="${X(20)+10}" y1="131" x2="${X(20)+10}" y2="142" stroke="var(--mute)" stroke-dasharray="3 3"/><text x="${X(20)+10}" y="156" text-anchor="middle" font-size="13" fill="var(--mute)">V goes viral</text>`;
if(p===0)s+=`<circle cx="${X(32)+10}" cy="126" r="6" fill="var(--mute)"/><text x="716" y="148" text-anchor="end" font-size="13" fill="var(--ink)">computed on Sept 1</text>
<path d="M${X(32)} 126 H${X(3)+20}" fill="none" stroke="var(--c2)" stroke-width="2" marker-end="url(#arr-3-5-2)"/><text x="${(X(3)+X(32))/2+10}" y="118" text-anchor="middle" font-size="14" fill="var(--c2)">5,000,000 views, counted up to Sept 1</text>`;
else s+=`<path d="M${X(1)} 126 H${X(3)}" fill="none" stroke="var(--c4)" stroke-width="2" marker-end="url(#arr-3-5-2b)"/><text x="${X(3)+24}" y="118" font-size="14" fill="var(--c4)">2,000 views, counted only up to Aug 3</text>`;
s+=`<text x="0" y="192" font-size="14" font-weight="700" fill="var(--ink)">Case 3: item embeddings from the two-tower model</text>`;
if(p===0)s+=`<rect x="${X(1)}" y="204" width="${X(26)-X(1)}" height="24" fill="var(--c1)" fill-opacity="0.35"/><rect x="${X(26)}" y="204" width="${X(32)-X(26)}" height="24" fill="var(--c2)" fill-opacity="0.55"/><text x="${X(1)+8}" y="221" font-size="13" fill="var(--ink)">two-tower model trained on Aug 1-31</text>
<text x="0" y="250" font-size="13" fill="var(--mute)">The embeddings already learned the clicks that the ranker is tested on.</text>`;
else s+=`<rect x="${X(1)}" y="204" width="${X(25)-X(1)}" height="24" fill="var(--c1)" fill-opacity="0.35"/><text x="${X(1)+8}" y="221" font-size="13" fill="var(--ink)">two-tower model trained on Aug 1-24 only</text>
<text x="0" y="250" font-size="13" fill="var(--mute)">The embeddings learned nothing from the validation or test days.</text>`;
s+=`<text x="0" y="284" font-size="14" fill="${p?'var(--c4)':'var(--c2)'}">${p?'Every input is computable from data before the row\'s time.':'Both features carry information from after the row\'s time.'}</text>`;
svg.innerHTML=s;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.p===p)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.p)));draw(0)})();
</script>
</figure>

**How to detect it.** The symptom is an offline score far above production. Check that every feature can be computed from data before its row's timestamp. Feature stores provide this point-in-time computation (See A2.6.4).

**The rule.** Every input to a row must be computable from data that existed before that row's timestamp. A correct time split of the rows is necessary, and it is not sufficient. Features and upstream models must stop at the same cutoff.

**What goes wrong.** All three cases give the same symptom: offline scores far better than production. In the random-split example, AUC was 0.92 offline and 0.65 in production. A common leakage bug is an aggregate such as total views. The pipeline computes it once over the whole month and joins it onto every row. Other features leak the same way: "sports videos watched this week" counts watches from the test week.

> PITFALL: Dropping a feature because it leaked. The view count leaked because it was computed on Sept 1. The same count, computed as of each row's time, is safe.

> KEY: Leakage enters in three ways: through the split, through features computed late and through upstream models trained late. One test covers all three. Every input must be computable from data before the row's timestamp.

**Same pattern elsewhere.** A fraud model reads "chargebacks per merchant" on the day the data was exported. So old rows count chargebacks filed after each row's time, possibly the row's own label. The test is the same in every domain: every input to a row must be computable from data that existed before that row's timestamp.

**Two more gaps between training data and serving.** These two are not leakage. Their own topics teach them in full (See A2.6.5, A2.6.6). A short form of each follows. They give the same symptom: a model that looks better offline than it is online.

**Sample vs population**

- **What it is:** the test set is mostly one group of users, so the score describes them, not everyone served.
- **Example:** the logs are dominated by urban users aged 20-30, and production also serves rural users aged 50+.
- **Detect:** report metrics by segment. At 20% warm, 70% regular and 10% new users, both 75 / 65 / 45 and 90 / 66 / 10 report about 65% overall (See A7.3.2).
- **Fix:** report and fix by segment.
- **Watch out:** a gain in a small segment is hard to see in the overall number.

**Training-serving skew**

- **What it is:** the same feature is computed one way in training and another way at serving.
- **Example:** training reads "views in the last 7 days" from a nightly batch job, which is up to one day old. Serving reads a real-time counter. The model learned one meaning and gets another.
- **Detect:** log the features at serving, and compare them with the training values for the same rows. Feature histograms against the training window are the related check for feature drift (See A2.4.2, part 3).
- **Fix:** fix the pipeline. A feature store helps, because training and serving read the same stored values.
- **Watch out:** do not retrain. The new model would learn from the same mismatched values.
- **Why offline can't see it:** the offline test uses the training pipeline, so offline everything matches and the score looks good. The other pipeline appears only at serving, so the drop shows up online only.

#### Check yourself

1. Walk through case 2 for video V. What does its Aug 3 row show in the leaking pipeline and in the point-in-time pipeline, and what does the model learn from each?
2. A music app's next-song ranker uses song embeddings from a model trained on all of last year's plays. The ranker is tested on December plays. Which case is this, and what is the fix?
3. A creator's follower count comes from a nightly job and is joined to each row by date. Is that a leak? What changes if the same job runs once on Sept 1 and its output is copied to every date?
4. Overall recall is 65% for both an old and a new model. Users are 20% warm, 70% regular and 10% new. Why is "no change" not yet a safe conclusion, and what do you report?
5. A loan model uses "number of late payments by this borrower", read on the day the training data was exported. Is that a leak, and how do you fix it?

<details><summary>Answers</summary>

1. In the leaking pipeline, the row shows 5,000,000 views, the count from Sept 1. The model learns that videos with millions of views on Aug 3 get clicks, and nobody could know that count on Aug 3. In the point-in-time pipeline, the row shows 2,000 views, the count as of Aug 3. The model learns from the information that a real Aug 3 request would have.
2. Case 3: an upstream model trained on all data. The embedding model has already learned the December plays, so the ranker's test rows read features that were trained on their own labels. Train the embedding model only on plays from before the December cutoff.
3. The nightly job is safe, because each row gets the count from its own date. The single Sept 1 run copied to every date leaks, because each row then reads a count from after its own time. The feature is the same in both cases. Only the computation time differs.
4. The overall number is a weighted mix of the segments, so very different models can give the same total. Segment recalls of 75 / 65 / 45 and 90 / 66 / 10 both give about 65% overall, but the second one fails new users. Report recall by segment.
5. Yes. A row for an old loan counts late payments made after that row's time, possibly on that very loan. Count only late payments made before each row's timestamp.

</details>

*Source: core A2.6 (Temporal Split (Correct); Random Split (Wrong for Recommendation); Temporal Evaluation); core A7.11 (Why Watch-Time Models Fail Online Specifically; Why Offline Gains Fail Online: The Full List); core A7.3 (Core Metrics: report recall by segment); core A4.8 (New Videos); core A2.5 (Drift: Kinds and Detection); qa Q9, Q40, Q48, Q124; review R01 #1, R02 #30.*

### A2.6.4 Point-in-time correctness: the fix

**The question.** A2.6.3 showed two ways features leak: a feature computed after the cutoff, and an upstream model trained on all data (See A2.6.3). How is every feature computed so that it cannot leak?

**The fix in one sentence.** Every input to a row must be computable from data that existed strictly before that row's timestamp, its event time. The standard term is **point-in-time correctness**. A feature store, the service that keeps feature values for training and serving, exists to provide it.

> EXAMPLE: Video V from A2.6.3. It had about 2,000 views on Aug 3, went viral on Aug 20, and had 5,000,000 views by Sept 1. A feature job computes V's total views every night at 00:00 and stores each value with its timestamp.
>
> | Training row | Leaking join: one value computed on Sept 1 | Point-in-time join: the last value stored before the row |
> |---|---|---|
> | V shown at 12:00 on Aug 3 | 5,000,000 | the value stored at 00:00 on Aug 3: about 2,000 |
> | V shown at 18:00 on Aug 20 | 5,000,000 | the value stored at 00:00 on Aug 20: the count before the viral day |

**The point-in-time join, step by step.**

1. **The feature job stores a history.** Every night it computes the feature for every video and writes the value with its timestamp to the offline store. It never overwrites the old values.
2. **Each training row carries its own timestamp**, the moment of the impression.
3. **The training join reads, for each row, the most recent stored value whose timestamp is before the row's timestamp.** The Aug 3 row at 12:00 reads the value stored at 00:00 on Aug 3. It does not read the value stored at 00:00 on Aug 4, because that one counts views from after 12:00 on Aug 3.
4. **Serving reads the latest value.** At a real request on Aug 3 at 12:00, the latest stored value is also the one from 00:00 on Aug 3. So training and serving see the same number for the same moment.

<figure class="viz" id="viz-A2-6-4-asof">
<svg viewBox="0 0 720 230" role="img" aria-label="Nightly stored values of a video's total views on a timeline, two training rows, the point-in-time join that reads the last value before each row, and the leaking join that reads the value from Sept 1"></svg>
<figcaption>Each dot is a value stored at 00:00 by the nightly job. Green: the point-in-time join reads the last dot before the row. Magenta, dashed: the leaking join copies the Sept 1 value onto every row.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-6-4-asof'),svg=f.querySelector('svg');
const X=d=>40+(d-1)*20;let s=`<defs><marker id="arr-A2-6-4g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c4)"/></marker><marker id="arr-A2-6-4m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>`;
s+=`<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">Stored values of V's total views, one per night</text>`;
s+=`<line x1="${X(1)}" y1="64" x2="${X(32)}" y2="64" stroke="var(--mute)"/>`;
for(let d=1;d<=32;d++)s+=`<circle cx="${X(d)}" cy="64" r="3.5" fill="var(--c1)" fill-opacity="0.8"/>`;
[[1,'Aug 1'],[3,'Aug 3'],[20,'Aug 20']].forEach(([d,t])=>{s+=`<text x="${X(d)}" y="48" text-anchor="middle" font-size="13" fill="var(--mute)">${t}</text>`});
s+=`<text x="${X(32)+4}" y="48" text-anchor="end" font-size="13" fill="var(--mute)">Sept 1: 5,000,000</text>`;
const rows=[[3.5,'Aug 3, 12:00 row: reads about 2,000',148],[20.75,'Aug 20, 18:00 row',196]];
rows.forEach(([d,t,y])=>{const fl=Math.floor(d);
s+=`<rect x="${X(d)-6}" y="${y-12}" width="12" height="12" fill="var(--ink)"/><text x="${X(d)-6}" y="${y+18}" font-size="13" fill="var(--ink)">${t}</text>`;
s+=`<path d="M${X(d)-6} ${y-10} L${X(fl)+3} 70" fill="none" stroke="var(--c4)" stroke-width="2" marker-end="url(#arr-A2-6-4g)"/>`;
s+=`<path d="M${X(32)-2} 70 L${X(d)+6} ${y-12}" fill="none" stroke="var(--c2)" stroke-width="1.5" stroke-dasharray="5 4" marker-end="url(#arr-A2-6-4m)"/>`});
svg.innerHTML=s})();
</script>
</figure>

**The computation time decides whether a feature leaks. The feature's type does not.** A creator's follower count from a nightly job, joined to each row by the last value before the row, is safe. The same job run once on Sept 1, with its output copied back to every date, leaks like the view count above. So the fix is never to drop the feature. The fix is to recompute it as of the correct moment.

**The same rule covers time itself.** A feature such as a video's age, or the time since the user's last visit, is a function of "now". In training, "now" is the row's impression time. At serving, it is the request time. A video's age computed at the export date makes every old row look older than it was at the impression (See A3.1.4).

**Upstream models follow the same cutoff.** The ranker uses item embeddings from the two-tower model as features. If the two-tower model trained on all of August, its embeddings already learned the clicks of the validation and test days (See A2.6.3, case 3). So any model that produces a feature trains only on data before the cutoff. For a ranker trained on Aug 1-24, the two-tower model behind its features also trains on Aug 1-24 only.

**New features need a point-in-time backfill.** The serving system logs the feature values it used, with each impression (See A2.1.3). A new feature has no such log yet. So its past values are computed for each old row from data before that row's timestamp only.

**The rule.** For every row, compute every input from data that existed strictly before the row's timestamp. Store feature values as a history with timestamps, and join each row to the last value before it. Train every upstream model only on data before the cutoff.

**What goes wrong.**

- **One value computed after the cutoff.** The Aug 3 row reads 5,000,000 views where about 2,000 was true. The model learns from each video's future popularity, and the offline score is too high.
- **A window that crosses the boundary.** "Sports videos watched this week", computed at the end of the test week, counts watches from the test week.
- **An upstream model trained on all data.** The ranker's test rows read embeddings that were trained on their own labels.
- **Dropping the feature.** The team loses a useful input, while the leak came from when it was computed.

> KEY: Point-in-time correctness: every input to a row comes from data strictly before the row's timestamp. A feature store keeps a timestamped history, so training reads the last value before each row and serving reads the latest. Upstream models train only on data before the cutoff.

#### Check yourself

1. Walk through the point-in-time join for V's row at 12:00 on Aug 3. Which stored value does it read, and why not the value stored at 00:00 on Aug 4?
2. A ranker uses "days since the user's last visit". The training export computes it on the export day, with the export day as "now" and the user's latest visit before it. Is that a leak, and what is the fix?
3. A ranker trains on Aug 1-24. Its item embeddings come from a two-tower model that was retrained on Aug 1-31. The time split of the ranker's rows is correct. Is the evaluation safe?

<details><summary>Answers</summary>

1. It reads the value stored at 00:00 on Aug 3, about 2,000 views, because that is the last value stored before 12:00 on Aug 3. The value stored at 00:00 on Aug 4 counts views from the rest of Aug 3, after the impression. A real request at 12:00 on Aug 3 could not have read it.
2. Yes. The latest visit before the export day can come after the row's impression. So an old row reads whether the user came back later, which a real request could not know. The fix uses the row's impression time as "now", and the user's last visit before that time.
3. No. The embeddings learned the clicks of Aug 26-31, which are the ranker's validation and test labels. So the test rows read features that were trained on their own labels. Retrain the two-tower model on Aug 1-24 only.

</details>

*Source: core A2.6 (Splitting the rows is not enough - features leak too; Temporal Split (Correct); Preventing Training-Serving Skew: point-in-time reads); core A2.1 (Feature logging at serving ("log and wait")); core A3.1 (Freshness Features: point-in-time rule); qa Q124; review R01 #1.*

### A2.6.5 Training-serving skew

**The question.** Why can a model with correct data and no leakage still score worse in production than offline? Training-serving skew is one reason: the same feature is computed one way in training and another way at serving. How does skew arise, why does the offline test miss it, and how is it prevented?

> EXAMPLE: The feature "views in the last 7 days" for one video (illustrative). The video was uploaded at 00:00 on Aug 9 and gets 1,000 views every hour. Consider the moment 12:00 on Aug 10.
>
> | Side | Where the value comes from | Value at 12:00 on Aug 10 |
> |---|---|---|
> | Training | a nightly batch job, last run at 00:00 on Aug 10, so up to one day old | 24 hours x 1,000 = 24,000 |
> | Serving | a real-time counter | 36 hours x 1,000 = 36,000 |

The model learned what the feature means from training values, which lag by up to a day. At serving, it receives current values, which run higher for a growing video. So the model learned one meaning of the feature and receives another.

**How skew forms.** Four steps.

1. **Two code paths compute one feature.** A batch job computes it for training. A service computes it at serving.
2. **The two paths differ.** The difference can be the freshness, as above. It can be the window edge, the default for a missing value, or the preprocessing constants.
3. **The offline test uses the training path.** So offline, training and test values match, and the score looks good.
4. **The serving path appears only in production.** So the drop shows up online only.

<figure class="viz" id="viz-A2-6-5-paths">
<div class="ctl"><button type="button" data-s="0">Two code paths</button><button type="button" data-s="1">One feature store</button></div>
<svg viewBox="0 0 720 270" role="img" aria-label="How the feature views in the last 7 days reaches training and serving: with two code paths the values differ, with one feature store both read the same value"></svg>
<figcaption>Illustration, the video from the example at 12:00 on Aug 10. With two code paths, training and serving read different values for the same moment. With one computation written to two stores, they read the same value.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-6-5-paths'),svg=f.querySelector('svg');
const box=(x,y,w,t1,t2,c)=>`<rect x="${x}" y="${y}" width="${w}" height="52" rx="8" fill="var(--soft)" stroke="${c||'var(--line)'}"/><text x="${x+w/2}" y="${y+22}" text-anchor="middle" font-size="14" fill="var(--ink)">${t1}</text><text x="${x+w/2}" y="${y+41}" text-anchor="middle" font-size="13" fill="var(--mute)">${t2}</text>`;
const ar=(x1,y1,x2,y2)=>`<path d="M${x1} ${y1} L${x2} ${y2}" fill="none" stroke="var(--mute)" stroke-width="2" marker-end="url(#arr-A2-6-5)"/>`;
const draw=k=>{let s=`<defs><marker id="arr-A2-6-5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>`;
if(k===0){
s+=`<text x="8" y="22" font-size="14" font-weight="700" fill="var(--ink)">Two code paths</text>`;
s+=box(8,40,230,'nightly batch job','SQL, last run 00:00 Aug 10')+ar(240,66,290,66)+box(292,40,150,'value: 24,000','up to one day old','var(--c1)')+ar(444,66,494,66)+box(496,40,216,'training rows','the model learns 24,000');
s+=box(8,140,230,'real-time counter','service code')+ar(240,166,290,166)+box(292,140,150,'value: 36,000','current','var(--c2)')+ar(444,166,494,166)+box(496,140,216,'ranker at serving','the model receives 36,000');
s+=`<text x="8" y="236" font-size="14" fill="var(--c2)">Same video, same moment, two values: the model learned one meaning and receives another.</text>
<text x="8" y="258" font-size="13" fill="var(--mute)">The offline test reads the training path only, so it cannot show the gap.</text>`}
else{
s+=`<text x="8" y="22" font-size="14" font-weight="700" fill="var(--ink)">One feature store</text>`;
s+=box(8,90,200,'one feature definition','one streaming job')+ar(210,104,290,66)+ar(210,128,290,166);
s+=box(292,40,170,'online store','latest value: 36,000','var(--c1)')+ar(464,66,494,66)+box(496,40,216,'ranker at serving','reads the latest value');
s+=box(292,140,170,'offline store','value with timestamp','var(--c1)')+ar(464,166,494,166)+box(496,140,216,'training rows','read the value as of 12:00: 36,000');
s+=`<text x="8" y="236" font-size="14" fill="var(--c4)">One computation, written twice: both sides read 36,000 for the same moment.</text>
<text x="8" y="258" font-size="13" fill="var(--mute)">Logging the served values with each impression goes further: training reads exactly what serving used.</text>`}
svg.innerHTML=s;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.s===k)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.s)));draw(0)})();
</script>
</figure>

**Detection.** A logging job saves the feature values that serving used, with each impression. A comparison job then reads the training values for the same rows and compares the two (See A7.11.2). For the example video, the comparison shows 24,000 in training against 36,000 at serving. Feature histograms against the training window are a different check, for input drift (See A2.5.1).

**Do not retrain.** A new model trains on the same mismatched values, so it learns the same wrong meaning. The fix is in the pipeline.

**Prevention.** Skew appears whenever two code paths compute the same feature. So prevention removes the second path. Four causes, four preventions.

| Cause | Example | Prevention |
|---|---|---|
| Two implementations of one feature | training counts views with a SQL job; serving counts them in the service code, with a different window edge | one feature definition, run in the batch job and in the streaming job (See A2.1.2) |
| Different freshness | the example above: a nightly value in training, a real-time counter at serving | a feature store: one stored history serves both sides. Serving reads the latest value; training reads the value as of each row's timestamp (See A2.6.4) |
| Preprocessing that differs | min-max constants recomputed at serving: with bounds 18-75, age 35 scales to (35 - 18) / 57 = 0.30; with bounds 18-100, to 17 / 82 = 0.21. Also vocabularies or hash tables rebuilt, or a different default for a missing value | ship the preprocessing constants and the vocabulary with the model, as one versioned artifact (See A3.3.2, A3.3.4) |
| Values recomputed after the fact | training recomputes a feature months later from tables that have changed since | log the served feature values with the impression, and train on them (See A2.1.3) |

**The feature store, in one line.** A streaming or batch job computes each feature once and writes it twice. The online store gets the latest value, for serving. The offline store gets the value with its timestamp, for training. One computation feeds both stores, so the two sides cannot differ in code.

**Logging served features is the strongest prevention.** Training then uses exactly what serving used. The cost is storage. And a new feature has no logged history, so its past values must be computed point-in-time (See A2.6.4).

**Prevention does not remove detection.** A shared code path can still read a stale input. For example, a streaming job that lags behind the log leaves its counters frozen (See A3.1.5). So keep the comparison of logged and training values on a sample of rows.

**Skew among the other offline-online gaps.** Several reasons make a model look better offline than online. Only some of them are consistency problems, where the training data differs from what serving sees.

| Reason | Consistency problem? |
|---|---|
| Training-serving skew | yes, by definition |
| Feature leakage | yes, closely related: training sees data that serving cannot (See A2.6.3) |
| Survivorship bias, sample vs population | partly: the training data does not look like serving data, but the pipeline is consistent (See A2.6.6) |
| Missing labels, position ignored, label is not the goal | no: the offline test measures the wrong thing |
| Feedback loop, concept drift, feature drift, label delay | no: the world changes after the model ships |

Skew is a bug found by comparing logged feature values. The other reasons need an A/B test, exploration traffic, drift monitoring or retraining.

**The rule.** Compute each feature once, in one code path, and let training and serving read the same stored values. Log the served values with each impression. Ship the preprocessing constants with the model. Keep comparing logged and training values on a sample of rows.

**What goes wrong.**

- **Retraining to fix skew.** The new model learns from the same mismatched values.
- **Trusting the offline score.** The offline test reads the training path, so it reports no problem.
- **Removing detection after prevention.** A lagging streaming job still serves stale values from the shared path.

> KEY: Skew is one feature computed two ways. The offline test cannot see it, because it reads the training path. Detect it by comparing served and training values for the same rows. Prevent it with one code path, a feature store, preprocessing shipped with the model, and logged served features. Retraining does not fix it.

#### Check yourself

1. Walk through the example. Why does the model receive 36,000 where it learned from 24,000-style values, and why does the offline test not show it?
2. A search ranker's training job maps query words to ids with a vocabulary built last month. The serving service rebuilds its vocabulary every day. What problem is this, and what is the prevention?
3. A team moved to a feature store and removed the comparison of logged and training values. What can still go wrong?

<details><summary>Answers</summary>

1. Training reads the nightly batch value, computed at 00:00 on Aug 10: 24 hours of views, 24,000. Serving reads the real-time counter at 12:00: 36 hours of views, 36,000. The offline test reads the training path for both its training and test rows, so its values match, and the gap appears only at serving.
2. Training-serving skew from preprocessing that differs: the same word can map to different ids in training and at serving. Ship the vocabulary with the model, as one versioned artifact, so serving uses the same mapping as training.
3. The shared code path can still read a stale input. For example, a streaming job that lags behind the log leaves its counters frozen, so serving reads old values. Only the comparison of logged and training values on a sample of rows shows it.

</details>

*Source: core A2.6 (Training-serving skew, example; Preventing Training-Serving Skew); core A3.3 (Min-Max Scaling); core A7.11 (Why Offline Gains Fail Online: The Full List); core A2.1 (Feature logging at serving ("log and wait")); review R02 #30, #47.*

### A2.6.6 Sample vs population

**The question.** An offline score is an average over the rows of the test set. What if those rows come from different users or videos than the ones production serves? This is the gap between the sample, the rows the test set holds, and the population, the traffic production serves. How does it mislead, and how is it found?

> EXAMPLE: Two retrieval models, scored by recall on three user segments. A user's segment depends on how much history the user has: warm users have 500 or more interactions, regular users 10-499 and new users fewer than 10. Production traffic is about 20% warm, 70% regular and 10% new.
>
> | Model | Warm | Regular | New | Overall in production |
> |---|---|---|---|---|
> | A | 75% | 65% | 45% | 0.2 x 75 + 0.7 x 65 + 0.1 x 45 = 65% |
> | B | 90% | 66% | 10% | 0.2 x 90 + 0.7 x 66 + 0.1 x 10 = 65.2% |
>
> Now suppose the test set holds almost no new users (illustrative). With warm and regular users in their production ratio, 2 to 7, A scores 67.2% and B scores 71.3%. Offline, B looks 4 points better. In production, the two tie, and B fails new users.

The overall number is a weighted mix of the segments. The weights are the segments' shares of the rows. So the same models give different overall numbers on test sets with different mixes.

**How the gap misleads.** Four steps.

1. **The logs over-represent some users.** For example, the logs are dominated by urban users aged 20-30, while production also serves rural users aged 50 and over.
2. **The test set inherits that mix.** It is cut from the same logs.
3. **The offline score weights each segment by its share of the test rows.** A segment that is rare in the test set barely moves the score.
4. **Production weights each segment by its share of traffic.** So the offline score describes the test users, and not everyone served.

<figure class="viz" id="viz-A2-6-6-mix">
<div class="ctl"><label for="k266">New users in the test set</label><input type="range" id="k266" min="0" max="3" step="1" value="0"><output id="o266"></output></div>
<svg viewBox="0 0 720 240" role="img" aria-label="Overall recall of models A and B on a test set with the chosen share of new users, against their overall recall at the production mix"></svg>
<figcaption>Illustration. Per-segment recall stays fixed: A is 75, 65 and 45; B is 90, 66 and 10. Only the test set's mix changes. At 10% new users the test mix matches production, and the two models tie.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-6-6-mix'),svg=f.querySelector('svg'),r=f.querySelector('#k266'),o=f.querySelector('#o266');
const S=[0,0.02,0.05,0.10],A=[75,65,45],B=[90,66,10];
const tot=(m,w)=>m[0]*w[0]+m[1]*w[1]+m[2]*w[2];
const X=v=>200+(v-40)*12;
const bar=(y,v,col,lab)=>`<text x="8" y="${y+17}" font-size="14" fill="var(--ink)">${lab}</text><rect x="${X(40)}" y="${y}" width="${X(v)-X(40)}" height="24" fill="${col}" fill-opacity="0.55"/><text x="${X(v)+6}" y="${y+17}" font-size="14" fill="var(--ink)">${v.toFixed(1)}%</text>`;
const draw=()=>{const s=S[+r.value],w=[(1-s)*2/9,(1-s)*7/9,s],P=[0.2,0.7,0.1];o.textContent=Math.round(s*100)+'%';
const ta=tot(A,w),tb=tot(B,w);
let t=`<text x="8" y="22" font-size="14" font-weight="700" fill="var(--ink)">Test set: ${Math.round(w[0]*100)}% warm, ${Math.round(w[1]*100)}% regular, ${Math.round(s*100)}% new</text>`;
t+=bar(36,ta,'var(--c1)','model A, offline')+bar(66,tb,'var(--c2)','model B, offline');
t+=`<text x="8" y="126" font-size="14" font-weight="700" fill="var(--ink)">Production: 20% warm, 70% regular, 10% new</text>`;
t+=bar(140,tot(A,P),'var(--c1)','model A, production')+bar(170,tot(B,P),'var(--c2)','model B, production');
t+=`<text x="8" y="226" font-size="14" fill="${tb-ta>0.5?'var(--c2)':'var(--c4)'}">${tb-ta>0.5?'Offline, B leads by '+(tb-ta).toFixed(1)+' points; in production the two tie.':'The test mix matches production: offline and production agree.'}</text>`;
svg.innerHTML=t};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Detection: report by segment.** The evaluation job reports the metric for each segment, next to the overall number (See A7.3.2). Per-segment numbers do not depend on the test set's mix. In the example, B's 10% for new users shows at once, whatever the mix.

**Two more facts about the overall number.**

- **It is weighted by traffic, so it is not the plain mean of the segments.** For A, the plain mean of 75, 65 and 45 is 61.7%, while the traffic-weighted overall is 65%. An overall number can never exceed its best segment.
- **A gain in a small segment is hard to see in it.** Lifting new-user recall from 45% to 65% moves the overall number by 0.10 x 20 = 2 points. That is inside the normal week-to-week variation.

**Survivorship bias: the same gap on the video side.** The training data holds only videos that passed moderation and lived long enough to get views. Production also serves new, unvetted videos. So the model never saw the failure cases it must now score. For a watch-time model, a video that failed early has no watch time to learn from. No separate detector exists. Report the metrics for new videos as their own segment. The fix sends new videos through content-based retrieval and exploration traffic until the two-tower model has their clicks (See A4.8.3, A2.4.4).

**How this gap differs from skew.** Sample vs population and survivorship bias are only partly consistency problems. The pipeline is consistent, and every feature is computed the same way in training and at serving. But the rows do not look like the traffic served (See A2.6.5).

**The rule.** State the segment with every metric. Report each segment next to the overall number, and give the overall number at the production mix. Fix a weak segment directly, as with new users or new videos.

**What goes wrong.**

- **One overall number.** It hides a broken segment, as with model B's 10% for new users.
- **A test set with a different mix.** The offline ranking of two models can differ from their production ranking, as in the example.
- **A small-segment gain judged by the overall number.** A 20-point gain for new users reads as noise.

> KEY: An offline score describes the users and videos in the test set. Production weights the segments by traffic. Report every metric by segment, next to the overall number: per-segment numbers do not depend on the mix. Survivorship bias is the same gap for videos, so report new videos as their own segment.

#### Check yourself

1. Walk through the example with a test set of 0% new users. Why does B look 4 points better offline, and why do the two tie in production?
2. A food delivery app evaluates its ranker on orders from three large cities. It launches in small towns. What gap is this, and what should the team report?
3. A watch-time model was trained on videos that survived moderation and got views. It does well offline and poorly on new uploads. Which bias is this, and what serves new videos meanwhile?

<details><summary>Answers</summary>

1. With no new users, the test set is 22% warm and 78% regular. B's warm recall, 90%, beats A's 75%, and their regular recall is nearly equal, so B leads by about 4 points. Production adds 10% new users, where B gets 10% and A gets 45%. That loss cancels B's lead, so both come to about 65%.
2. Sample vs population: the test set describes city users, and production now also serves small-town users. The team should report the metrics per segment, with small towns as a segment of their own, and fix that segment directly.
3. Survivorship bias: the model never saw the videos that failed early, and production serves them. Report metrics for new videos as their own segment. Content-based retrieval and exploration traffic serve new videos until the two-tower model has their clicks.

</details>

*Source: core A7.11 (Why Watch-Time Models Fail Online Specifically: survivorship bias, sample vs population mismatch; Why Offline Gains Fail Online: The Full List); core A7.3 (Core Metrics: report recall by segment; Coverage by User Segment); core A2.6 (Training-serving skew, example: which reasons are consistency problems); review R01 #18, R02 #30.*

#### What to remember

- Split by time: train Aug 1-24 (about 77%), leave Aug 25 out as the gap, validate Aug 26-28 (about 10%) and test Aug 29-31 (about 10%). The gap exists because the engagement label arrives an hour or more late, and the offline retrain waits about 24 hours for it.
- k-fold leaks on logged data, shuffled or blocked, because a test fold has training rows from after its dates. A rolling-origin backtest trains on the past, leaves a gap, tests on the next period and steps by the retrain cadence. Choose settings on validation periods only.
- Leakage means the model sees, in training or offline testing, information it will not have at serving time. Three cases: a random split, a feature computed after the cutoff, and an upstream model trained on all data.
- The symptom is offline far better than production: AUC 0.92 offline and 0.65 in production in the random-split example.
- Point-in-time correctness: every input to a row comes from data strictly before the row's timestamp. The Aug 3 row reads about 2,000 views, not the 5,000,000 of Sept 1. The computation time decides whether a feature leaks, not the feature's type.
- Training-serving skew is one feature computed two ways, and the offline test cannot see it. Detect it by comparing served and training values for the same rows. Prevent it with one code path and logged served features; retraining does not fix it.
- An offline score describes the test set's users. At 20% warm, 70% regular and 10% new users, both 75 / 65 / 45 and 90 / 66 / 10 give about 65% overall, so report every metric by segment. Survivorship bias is the same gap for new videos.
