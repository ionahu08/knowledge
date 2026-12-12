## A2.4 Bias in logged data

Even with correct labels, how does the logged data misrepresent what users want? A2.2 and A2.3 made each label correct and handled rare positives. The data can still mislead, because the old system decided what was logged. This module shows two ways it does, each with its mechanism and its fix. Position bias: the slot where a video was shown changes its click rate, whatever the video. Selection bias: the log holds labels only for what the old system chose to show. Repeated at every retrain, selection bias becomes a feedback loop, and offline AUC rises while the platform gets worse. Both biases are among the reasons an offline gain can fail online. A7.1.3 lists all of the reasons, and A7.2.2 covers the evaluation side (See A7.1.3, A7.2.2). The next module covers a third distortion, drift, where the users themselves change (See A2.5).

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

Selection bias is one way the data after launch differs from the training log. Two more follow: drift and label delay. Label delay is taught in full in A2.1.4. Drift has its own module (See A2.5), but its kinds, detection and handling are taught for now only in this block.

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
- **Detect:** core has no separate detector. Each label's delay is known in advance.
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

> NOTE: Not in the notes yet. Core A2.4 and the outline cover this topic (overview.html).

### A2.4.4 Exploration traffic: serving, policies, cost and logging

> NOTE: Not in the notes yet. Core A2.4 and the outline cover this topic (overview.html).

#### What to remember

- Position changes the click rate 5x for the same video and user: relative rates 1.0 at position 1, 0.6 at position 5 and 0.2 at position 10. So raw clicks partly record where the old ranker put each video.
- The 8.5% product click rate is an average over all slots, so slot 1 is above it and slot 10 is below it.
- Position bias has two fixes: propensity weighting, which needs probabilities logged at serving time (See A7.2.3), and the slot as a training feature, set to one fixed value at serving.
- The log has rows only for what the old model showed. "No row" means "never shown", so a new model learns the old model's choices, such as "action is good".
- Exploration fills a small random slice of impressions with videos the model did not choose. Those impressions get fewer clicks and less watch time.
- Selection bias repeated across retrains is the feedback loop: 500 / 500 slots on day 1 become 950 / 50 by day 30, while offline AUC rises at every retrain. Track catalog coverage and exposure diversity, and use retention as an A/B guardrail.

## A2.5 Drift

Why does a model get worse when nothing has failed, and how do you tell the causes apart? A2.4 showed how the old system's choices distort the log. This module covers a distortion that needs no choice at all: the world changes after the data is logged. User interests, the feature inputs and the overall click rate can all change. A model trained on the old data then gets worse, although no code changed and no job failed. The module names the kinds of drift, how each is detected and how each is handled. Its written topic separates concept drift from overfitting. The two give the same training curve, and they need opposite fixes. Drift is also one of the reasons an offline gain can fail online. A7.1.3 lists all of them (See A7.1.3).

### A2.5.1 Kinds of drift

> NOTE: Taught for now in A2.4.2, part 3, "Temporal drift": concept drift, feature drift and base-rate drift (See A2.4.2). Core A2.5 covers this topic, including prediction drift, which the notes do not teach yet.

### A2.5.2 Detecting drift and telling the kinds apart

> NOTE: Taught for now in A2.4.2, part 3, "Temporal drift", the "Detect, by kind" list (See A2.4.2). Core A2.5 covers this topic.

### A2.5.3 Handling drift

> NOTE: Taught for now in A2.4.2, part 3, "Temporal drift", the "Handle it" list (See A2.4.2). Core A2.5 covers this topic.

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

- Overfitting means the model learned the noise in its training rows. Concept drift means it learned a true pattern of its period, and then the world changed.
- Both give the same curve: training loss decreases while validation loss rises. Their fixes are opposite: regularize for overfitting, and retrain more often on recent data for drift.
- A held-out slice from the training period separates them. Overfitting: 0.20, 0.45, 0.47. Drift: 0.30, 0.31, 0.45.
- Concept drift changes what the same inputs predict, so feature histograms cannot detect it. Accuracy on recent labeled data decreases instead.
- Here the retrieval model retrains every 6-12 hours on clicks, and the ranker weekly on complete labels. Clickbait drift is a different problem: the users stay the same, and the click-only retrains change the model.

## A2.6 Offline-online consistency: splits, leakage and skew

How is data split so that an offline score predicts production? A2.5 showed that the world changes from one period to the next. Production always predicts the future from the past, so the evaluation must do the same, in two ways. First, A2.6.1 splits the rows by date, with a gap day for labels that arrive late. Second, A2.6.3 shows that a correct split of the rows is not enough. Features and upstream models can still carry information from after the split date. This is called leakage. Its cost has been measured: one leaking setup scored AUC 0.92 offline and 0.65 in production. A2.6.3 also names two related gaps: a test set that does not represent the users served, and a feature computed differently in training and at serving. So this module holds some of the reasons an offline gain can fail online. A7.1.3 lists all of them (See A7.1.3).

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

> NOTE: Not in the notes yet. Core A2.6 and the outline cover this topic (overview.html).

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

**Two more gaps between training data and serving.** These two are not leakage. Their own topics, A2.6.6 and A2.6.5, are not written yet, so both are taught here. They give the same symptom: a model that looks better offline than it is online.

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

> NOTE: Taught for now in A2.6.3, case 2 and the paragraph after it, and the fix of case 3 (See A2.6.3). Core A2.6 covers this topic.

### A2.6.5 Training-serving skew

> NOTE: Taught for now in A2.6.3, "Two more gaps between training data and serving", the "Training-serving skew" block (See A2.6.3). Core A2.6 covers this topic.

### A2.6.6 Sample vs population

> NOTE: Taught for now in A2.6.3, "Two more gaps between training data and serving", the "Sample vs population" block (See A2.6.3). Core A2.6 covers this topic.

#### What to remember

- Split by time: train Aug 1-24 (about 77%), leave Aug 25 out as the gap, validate Aug 26-28 (about 10%) and test Aug 29-31 (about 10%). Production always predicts the future from the past.
- The gap exists because the engagement label arrives an hour or more late, and the offline retrain waits about 24 hours for it. It costs one day of training data.
- Leakage means the model sees, in training or offline testing, information it will not have at serving time.
- Case 1, random split: a user's Aug 10-30 sessions train the model that is tested on the user's Aug 2 click. Fix: split the rows by time.
- Case 2, a feature computed after the cutoff: an Aug 3 row shows 5,000,000 views in place of 2,000. Fix: point-in-time correctness. The computation time decides whether a feature leaks, not the feature's type.
- Case 3, an upstream model trained on all data: its embeddings already learned the test-period clicks. Fix: train it only on data before the cutoff.
- The symptom is offline far better than production: AUC 0.92 offline and 0.65 in production in the random-split example. A test set that does not represent the users served, and training-serving skew, give the same symptom.
