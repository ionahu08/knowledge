# A9 The system as a whole

Sections A4 to A6 built the three stages one at a time, but the stages depend on each other. This section shows how they pass information and limit each other, which design fits which situation, and which lessons carry over to other systems.

**How this section fits.** A1 set the shape of the system: a funnel of retrieval, ranking and re-ranking (See A1.2). A2 and A3 built the training data and the features (See A2, A3). A4 to A6 built each stage, A7 measured the stages, and A8 served them (See A4, A7, A8). Each of those sections looked at one part at a time. This section answers one question: how do the parts behave as one system? Module A9.1 follows information through the pipeline, and shows why retrieval sets the ceiling for every later stage. It also covers how the stages are coupled through data, and how retraining schedules keep each model matched to its users. Module A9.2 shows that every design choice went to the option whose prerequisites exist, and how the design changes with platform size. Module A9.3 collects four lessons and the cycle for choosing the next improvement. Part B then holds the general training and statistics material that Part A uses (See B1, B2).

## A9.1 How the stages work together

How does information pass between the stages, and how does one stage limit the others? Sections A4 to A6 each built one stage and judged it with its own metric. Here the stages run as one system. Topic A9.1.1 follows one request from a user ID to the 10 served videos, and then into the log. Topic A9.1.2 shows that retrieval's recall caps the recall of every later stage. Topic A9.1.3 covers two links outside the request path: the log that every model trains on, and the vectors that some components share. Topic A9.1.4 gives each stage its own retraining schedule, and names the updates that must ship together.

### A9.1.1 Information flow through the pipeline

**The question.** What does each stage hand to the next stage? What must the next stage look up again? And where do the user's reactions go after the 10 videos are shown?

Each stage hands on a shorter list of video IDs with its scores, and nothing else. So every model step first looks up the features it needs. The user's clicks, watches and engagement on the 10 shown videos go into a log. The next retrains of retrieval and ranking read that log.

> EXAMPLE: One request from one user. The times are the budgets of A1.2.3 and A8.1.
>
> | Step | Component that acts | Receives | Hands on |
> |---|---|---|---|
> | 1. Request | the phone | - | a user ID, plus context: time and device |
> | 2. User lookup | the feature store, about 5ms | the user ID | the user's features: profile, recent watches, click rate per category |
> | 3. Retrieval | five sources, one of them the two-tower model with its ANN index; about 50ms | the user's features | 100 candidate video IDs, each with its own source's relevance score |
> | 4. Hydration | the feature store | 100 video IDs | about 300 features for each (user, video) pair |
> | 5. Ranking | DCNv2 and the blend, about 100ms | 100 rows of features | the top 50 IDs, each with three predictions and one blended score |
> | 6. Re-ranking | MMR and the business rules, about 10ms | 50 IDs with scores | 10 selected videos, in order |
> | 7. Serving | the serving system, then the phone | 10 IDs | 10 videos with metadata; the phone draws them in about 80ms |
> | 8. Logging | the logging pipeline | the user's reactions | one row per shown video: clicked, watched past 30 seconds, engaged |

The steps in order, with what each one adds or drops:

1. **The request holds only IDs.** The phone sends a user ID and context. No model can run on an ID alone. So the system first looks up the user's features in a feature store, a key-value store that serves the latest feature values. Filling in the features for an ID is called feature hydration (See A1.2.2).
2. **Retrieval turns the user's features into 100 IDs.** The user tower turns the features into one embedding of 64 numbers. The ANN index holds a precomputed vector for each of 3 billion videos. Its search skips most of the catalog, so it does not score all 3 billion (See A4.1.1). Four more sources add their own candidates. Each source fills a quota of the 100 places: 35 two-tower, 25 content, 15 item-CF, 15 popularity and 10 social (See A4.7.3). A filter then removes videos the user already watched, hid or blocked, so ranking spends no time on them (See A8.3.7).
3. **The scores are not comparable.** Each candidate carries its own source's score: a dot product, a view count or a follow. These scores are on different scales. So the ranker does not order the candidates by them (See A5.1.1).
4. **Hydration fetches the candidates' features.** Retrieval handed on IDs only. So the feature store is asked a second time, now for the 100 videos. It returns each video's features and user-video features, such as "this user's click rate on this creator". About 300 features reach the ranker for each pair: 55 about the user, 235 about the video and 10 about the context (See A3.1.2).
5. **Ranking scores and cuts.** DCNv2 scores all 100 pairs in one forward pass. It outputs three predictions per candidate: click, watch>30s and engagement. The blend turns them into one score, and the ranker sorts the 100 and forwards the top 50 (See A5.5.1). It forwards 50 so that re-ranking has spare videos to choose from (See A1.2.4).
6. **Re-ranking selects 10 of the 50.** MMR picks videos that score well and differ from the ones already picked. Business rules place ads, apply moderation and enforce quotas (See A6.6.2). Re-ranking does not reorder a fixed 10. The three diversity metrics here are category entropy, creator diversity and intra-list similarity. Each depends only on which videos are in the slate, so reordering 10 videos cannot change any of them (See A6.2.2).
7. **Serving returns the 10.** The serving system sends the 10 IDs with the metadata the phone needs to show them. The phone loads the thumbnails and draws the screen.
8. **The log is the only path backwards.** The logging pipeline records each reaction with the user, the video and the time. Retrieval retrains on new logs every 6-12 hours, and the ranker weekly (See A8.5.2). So today's reactions change the models that serve later requests. They never change this request.

<figure class="viz" id="viz-A9-1-1-flow">
<svg viewBox="0 0 720 350" role="img" aria-label="One request in eight steps, from the request to the log, with what each step hands on, and a dashed line from the log back to the retrieval and ranking retrains">
<defs><marker id="arr-A9-1-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker><marker id="arr-A9-1-1d" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>
<g fill="var(--soft)" stroke="var(--line)">
<rect x="2" y="28" width="160" height="100" rx="8"/><rect x="187" y="28" width="160" height="100" rx="8"/><rect x="372" y="28" width="160" height="100" rx="8"/><rect x="557" y="28" width="160" height="100" rx="8"/>
<rect x="557" y="222" width="160" height="100" rx="8"/><rect x="372" y="222" width="160" height="100" rx="8"/><rect x="187" y="222" width="160" height="100" rx="8"/><rect x="2" y="222" width="160" height="100" rx="8"/>
</g>
<g font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">
<text x="82" y="52">1. Request</text><text x="267" y="52">2. User lookup</text><text x="452" y="52">3. Retrieval</text><text x="637" y="52">4. Hydration</text>
<text x="637" y="246">5. Ranking</text><text x="452" y="246">6. Re-ranking</text><text x="267" y="246">7. Serving</text><text x="82" y="246">8. Log</text>
</g>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="82" y="72">the phone</text><text x="267" y="72">feature store</text><text x="452" y="72">5 sources + ANN</text><text x="637" y="72">feature store</text>
<text x="637" y="266">DCNv2 + blend</text><text x="452" y="266">MMR + rules</text><text x="267" y="266">to the phone</text><text x="82" y="266">logging pipeline</text>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="82" y="96">user ID, plus</text><text x="82" y="114">time and device</text>
<text x="267" y="96">profile, watches,</text><text x="267" y="114">click rates</text>
<text x="452" y="96">100 video IDs,</text><text x="452" y="114">source scores</text>
<text x="637" y="96">about 300 features</text><text x="637" y="114">per candidate</text>
<text x="637" y="290">top 50, each with</text><text x="637" y="308">3 predictions</text>
<text x="452" y="290">10 selected</text><text x="452" y="308">from the 50</text>
<text x="267" y="290">10 videos</text><text x="267" y="308">+ metadata</text>
<text x="82" y="290">clicks, watches,</text><text x="82" y="308">engagement</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A9-1-1)">
<path d="M164 78 H183"/><path d="M349 78 H368"/><path d="M534 78 H553"/><path d="M690 130 V218"/>
<path d="M555 272 H536"/><path d="M370 272 H351"/><path d="M185 272 H166"/>
</g>
<g stroke="var(--c2)" stroke-width="2" fill="none" stroke-dasharray="6 4">
<path d="M82 220 V175 H620"/><path d="M452 175 V134" marker-end="url(#arr-A9-1-1d)"/><path d="M620 175 V218" marker-end="url(#arr-A9-1-1d)"/>
</g>
<text x="100" y="198" font-size="13" fill="var(--c2)">next retrains read the log: retrieval every 6-12 hours, ranker weekly</text>
<text x="2" y="344" font-size="13" fill="var(--mute)">The list only shrinks: 3 billion videos, then 100, then 50, then 10.</text>
</svg>
<figcaption>One request, top row left to right, then bottom row right to left. Each box shows the component and what it hands on. The dashed line is the only path backwards: the log feeds the next retrains, so it changes later requests.</figcaption>
</figure>

**The rule.** Each stage hands on IDs and scores, and the next model looks up its own features. The count only shrinks: 3 billion, then 100, then 50, then 10. So a stage can drop a good video, and no stage can add one back (See A9.1.2). The log is the only link from the output back to the models, and it acts at the next retrain.

**What goes wrong.** Each hand-off has its own failure.

- **A missing feature passes silently.** A key that is not found returns a default value. The ranker scores the candidate with no error. Monitoring feature coverage per feature catches it (See A8.7.2).
- **Hydration can use up the ranker's budget.** As an illustration, 100 lookups in a row at 1ms each take 100ms. The ranker's plan gives loading features about 10ms. So the lookups go out as one batched request per shard, with all shards in parallel (See A8.1.3).
- **Re-ranking given only 10 videos can only reorder them.** Then no diversity metric can change.
- **A value not logged at serving is lost.** Inverse propensity weighting needs the chance that each video was shown. That chance must be logged when the video is shown. It cannot be recovered later (See A7.2.2).

> FIXED: An earlier version of this flow went from the arriving user straight to the user embedding. It had no feature lookup step, and it said that retrieval "scores 3B videos". The request holds only IDs, so a lookup comes before each model. The ANN index skips most of the 3 billion videos.

> PITFALL: Treating retrieval's scores as a first ranking. The 100 candidates come from five sources, and each score is on its own source's scale. Only the ranker gives all 100 candidates one comparable score.

**Same pattern elsewhere.** An e-commerce search request arrives with a query string and a user ID. Hydration happens twice, as here. The user's features are looked up before retrieval, and each retrieved product's features before ranking. The query string is context, like time and device. The general principle: follow what each step receives and hands on. A model step that receives only IDs must look up features first.

#### Check yourself

1. Walk through one request from the user ID to the 10 served videos. At each step, name the component, what it receives and what it hands on. Why must the user lookup come before retrieval?
2. An online store's search request carries a query string and a user ID. Where does hydration happen, and what does the ranker receive from retrieval?
3. A teammate proposes to skip hydration. The ranker would sort the 100 candidates by their retrieval scores. What goes wrong?

<details><summary>Answers</summary>

1. The phone sends a user ID and context. The feature store returns the user's features. The user tower makes one embedding, and the ANN index and four other sources return 100 video IDs. A filter drops videos the user already watched, hid or blocked. The feature store returns about 300 features per candidate. DCNv2 scores the 100, and the ranker forwards the top 50 with three predictions each. MMR and the business rules select 10. Serving sends them with metadata, and the log records the reactions for the next retrains. The user lookup comes first, because the user tower needs those features to make the embedding that the index searches.
2. Twice. The user's features are looked up before retrieval. Then each retrieved product's features are looked up before ranking. From retrieval the ranker receives only product IDs and their source scores. The query string is context.
3. The scores come from five sources on different scales: a dot product, a view count, a follow. They cannot be compared, so a sort by them has no meaning. Also, the ranker's model crosses user, video and context features, which a two-tower dot product cannot do (See A5.1.3). Without hydration it has no features to cross.

</details>

*Source: core A9.1 (System Integration: How Stages Work Together); core A8.1 (Candidate Preparation: Vector Index, Sharded KV Store and Feature Hydration; Feature hydration; Serving Architecture; Latency Budget and Breakdown); core A5.1 (The Job: Recall -> Precision); core A6.2 (Selection, Not Sorting); core A2.4 (Position Bias: propensity logged at serving); qa Q143; review R02 #28.*

### A9.1.2 Retrieval sets the ceiling

**The question.** Why can no later stage raise the recall that retrieval reaches? What follows for where to spend effort, and for where to save latency?

Ranking and re-ranking choose only among retrieval's candidates. So a good video that retrieval misses is lost for that request, and the system's recall can never exceed retrieval's recall. Here recall is Recall@100: the share of the videos a user engaged with that appear among that user's 100 candidates (See A7.3.2).

> EXAMPLE: An eval set holds 1,000 relevant (user, video) pairs: videos that users engaged with in the test window. Two retrieval systems feed the same kind of ranker.
>
> | | Retrieval Recall@100 = 60% | Retrieval Recall@100 = 75% |
> |---|---|---|
> | Relevant pairs among the candidates | 600 | 750 |
> | Relevant pairs still present after ranking | at most 600 | 650 to 720, depending on ranking quality |
> | Recall after ranking | at most 60% | 65% to 72% |

Follow one relevant video that retrieval missed:

1. Retrieval returns 100 candidates for the user. At 60% recall, 400 of the 1,000 relevant pairs are not among them.
2. The feature store hydrates only the 100 candidates. So the missed video gets no features and no score (See A5.1.1).
3. The ranker scores the 100 and forwards 50. It can move a good candidate up, or cut it. It has no way to add a video it never received.
4. Re-ranking selects 10 of the 50. It also chooses only among what it receives.
5. So each stage's recall is at most the recall of the stage before it. At 60% retrieval recall, the system reaches at most 60%.

At 75% recall, ranking keeps 650 to 720 of the 750 retrieved pairs. A weaker ranker keeps 65 of every 75, which is 86.7%. A stronger one keeps 72 of every 75, which is 96%. So recall after ranking is retrieval recall times the share the ranker keeps, and that share is at most 100%.

<figure class="viz" id="viz-A9-1-2-ceiling">
<div class="ctl"><label for="s912r">Retrieval Recall@100</label><input type="range" id="s912r" min="40" max="90" step="5" value="60"><output id="o912r"></output></div>
<div class="ctl"><button type="button" data-k="0">Ranker A: keeps 65 of every 75</button><button type="button" data-k="1">Ranker B: keeps 72 of every 75</button><button type="button" data-k="2">Perfect ranker: keeps all</button></div>
<svg viewBox="0 0 720 222" role="img" aria-label="1,000 relevant pairs split into those still present after ranking, those found by retrieval and cut by ranking, and those retrieval missed, with retrieval recall marked as the ceiling"></svg>
<figcaption>An illustration on 1,000 relevant (user, video) pairs. Magenta: still present after ranking. Orange: found by retrieval, then cut by ranking. Dashed: missed by retrieval. The black line is retrieval's recall. No ranker moves the magenta bar past it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A9-1-2-ceiling'),svg=f.querySelector('svg'),r=f.querySelector('#s912r'),o=f.querySelector('#o912r'),bs=f.querySelectorAll('button');
const K=[[65,75,'Ranker A keeps 65 of every 75'],[72,75,'Ranker B keeps 72 of every 75'],[1,1,'A perfect ranker keeps all']];let k=0;
const X0=20,W=680,Y=50,H=40;
const n=v=>Math.abs(v-Math.round(v))<1e-9?Math.round(v).toLocaleString('en-US'):'about '+Math.round(v).toLocaleString('en-US');
const p=v=>(Math.round(v*10)/10).toFixed(1);
const T=(x,y,s,a)=>{a=a||{};return `<text x="${x}" y="${y}" font-size="${a.fs||14}" fill="${a.c||'var(--ink)'}"${a.m?` text-anchor="${a.m}"`:''}${a.b?' font-weight="700"':''}>${s}</text>`};
const draw=()=>{const R=+r.value,fr=K[k][0]/K[k][1],ret=R*10,kept=ret*fr,cut=ret-kept,fin=R*fr;
o.textContent=R+'%';bs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
const xr=X0+W*R/100,xk=X0+W*fin/100;
let s=T(xr,30,'ceiling: '+R+'%',{m:'middle',b:1});
s+=`<rect x="${X0}" y="${Y}" width="${(xk-X0).toFixed(1)}" height="${H}" fill="var(--c2)" fill-opacity="0.55"/>`;
if(xr-xk>0.5)s+=`<rect x="${xk.toFixed(1)}" y="${Y}" width="${(xr-xk).toFixed(1)}" height="${H}" fill="var(--c3)" fill-opacity="0.45"/>`;
s+=`<rect x="${xr.toFixed(1)}" y="${Y}" width="${(X0+W-xr).toFixed(1)}" height="${H}" fill="none" stroke="var(--mute)" stroke-dasharray="5 4"/>`;
s+=`<line x1="${xr.toFixed(1)}" y1="40" x2="${xr.toFixed(1)}" y2="98" stroke="var(--ink)" stroke-width="2.5"/>`;
s+=`<rect x="20" y="110" width="14" height="14" fill="var(--c2)" fill-opacity="0.55"/>`+T(40,122,'after ranking: '+n(kept),{fs:13});
s+=`<rect x="250" y="110" width="14" height="14" fill="var(--c3)" fill-opacity="0.45"/>`+T(270,122,'cut by ranking: '+n(cut),{fs:13});
s+=`<rect x="480" y="110" width="14" height="14" fill="none" stroke="var(--mute)" stroke-dasharray="3 3"/>`+T(500,122,'missed by retrieval: '+(1000-ret).toLocaleString('en-US'),{fs:13});
s+=T(20,156,`Retrieval finds ${ret.toLocaleString('en-US')} of the 1,000. ${K[k][2]} it finds: ${n(kept)}.`);
s+=T(20,182,k===2?`Recall after ranking = ${R}% x 1 = ${p(fin)}%.`:`Recall after ranking = ${R}% x ${K[k][0]} / ${K[k][1]} = ${p(fin)}%.`,{b:1});
const nx=R<=75?` Retrieval at ${R+15}% with the same ranker gives ${p((R+15)*fr)}%.`:'';
s+=T(20,208,k===2?`A perfect ranker reaches the ceiling, ${R}%, and no further.`+nx:`Even a perfect ranker stops at ${R}%.`+nx);
svg.innerHTML=s};
bs.forEach((b,i)=>b.addEventListener('click',()=>{k=i;draw()}));r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Where to invest.** The next table assumes, as an illustration, that each ranker keeps the same share at 60% recall as at 75%. Start at 60% retrieval recall with the weaker ranker: 60% x 65 / 75 = 52.0%.

| Change | Recall after ranking | Gain |
|---|---|---|
| A stronger ranker: keeps 72 of 75 | 60% x 72 / 75 = 57.6% | +5.6 points |
| A perfect ranker | 60% | +8.0 points, the most any ranker can add |
| Retrieval raised to 75%, same weaker ranker | 75% x 65 / 75 = 65.0% | +13.0 points |

Even a perfect ranker stops at 60%. Raising retrieval recall moves the ceiling itself. So invest in retrieval recall first, and in ranking precision second. Ranking precision still matters, because it decides which of the found videos reach the top 10 (See A5.1.1).

**Why latency savings at retrieval cost the most.** Retrieval errors cannot be recovered. So a saving taken there costs recall that no later stage gives back. Cutting K, the number of candidates, from 100 to 50 is the clearest case (See A8.2.2):

1. K affects only the short top-K list that the index keeps while it scans. So K = 50 saves at most about 0.03ms of index compute.
2. Recall drops, and no later stage can recover the lost videos.
3. The ranker used to forward the best 50 of 100. Now it forwards all 50, with nothing filtered out.
4. The latency dashboard shows no harm. The damage appears only as Recall@K falling offline and a slow CTR decline online, worst for cold users.

**The rule.** Quality moves in one direction. Every stage can lose a good video, and no stage can add one back. So the earlier a stage sits, the more its errors cost. Retrieval's recall is the ceiling for the whole system.

**What goes wrong.** A team spends a quarter on a ranker three times larger while retrieval recall is 60%. The system still finds at most 60% of the relevant videos. The ceiling also holds for each segment. New users have about 45% Recall@100 (See A7.3.2). So no ranker can find more than 45% of new users' relevant videos.

> KEY: Ranking and re-ranking choose only among retrieval's candidates. So the system's recall is at most retrieval's recall: 60% caps it at 60%. At 75%, recall after ranking is 65% to 72%. Raise retrieval recall first.

> PITFALL: Treating a better ranker as a fix for low recall. A better ranker moves more of the found videos into the top 10. It cannot add a video that retrieval missed.

**Same pattern elsewhere.** A retrieval-augmented generation (RAG) system retrieves 10 text chunks and gives them to a language model as context. Suppose the chunk with the answer sits at rank 11. It never enters the context. The model cannot cite what it was never shown, so its answer is incomplete (See A6.8.2). The general principle: in any pipeline of filters, the recall of the first filter caps the whole pipeline.

#### Check yourself

1. Retrieval Recall@100 is 60%. Walk through what happens to a relevant video that retrieval missed, stage by stage. What is the most the system can find?
2. A RAG system's retriever puts the chunk with the answer into the top 10 for 70% of questions. A team proposes a stronger language model. For what share of questions, at most, can the answer come from the context? Where should the effort go first?
3. A teammate proposes cutting K from 100 to 50 to save latency. What does it save, what does it cost, and why can the cost go unnoticed?

<details><summary>Answers</summary>

1. The missed video is not among the 100 candidates. The feature store hydrates only those 100, so the video gets no features and no score. The ranker sorts and cuts the 100 it received. Re-ranking selects from the 50 it received. Neither can add the missed video. So the system finds at most 60% of the relevant videos, however good the ranker is.
2. At most 70%. In the other 30%, the answer chunk never enters the context, so no language model can use it. So raise the retriever's recall first. A stronger model helps only within the 70% where the answer is present.
3. It saves at most about 0.03ms, because K affects only the top-K list kept during the scan. It costs recall for good: the lost videos cannot be recovered, and ranking now forwards all 50 candidates with nothing filtered. The latency dashboard shows no harm. The cost appears only as lower offline recall and a slow CTR decline, worst for cold users.

</details>

*Source: core A9.1 (Key Dependency: Retrieval Quality Sets Ceiling); core A5.1 (The Job: Recall -> Precision); core A8.2 (Reduce candidates returned; the general lesson on retrieval savings); core A7.3 (Core Metrics: Recall@K; Coverage by User Segment); core A6.8 (The Same Algorithm in Other Domains: the RAG case); qa Q133, Q143.*

### A9.1.3 Coupling through data: feedback loop and shared representations

**The question.** Within one request, the stages are linked by the lists they hand on. How are they also linked across requests and releases? And what goes wrong when nobody watches those links?

Two links sit outside the request path. First, the log that trains retrieval and ranking is written by the pipeline's own choices. So each model is trained to agree with its predecessor. Second, some components share a vector space. A retrain moves that space, so those components must be updated together.

**1. The training feedback loop**

> EXAMPLE: A platform with two categories, action and cooking, as in A2.4.2. Each day the models fill 1,000 feed slots.
>
> | Day | Action slots | Cooking slots |
> |---|---|---|
> | 1 | 500 | 500 |
> | 2 | 550 | 450 |
> | 10 | 800 | 200 |
> | 30 | 950 | 50 |
>
> On day 1, action collected 1,000 clicks and cooking 900. The gap may be a real preference, or noise.

One turn of the loop, with the component that acts at each step:

1. Serving shows the slates that re-ranking selected. On day 1 that is 500 action slots and 500 cooking slots.
2. The logging pipeline writes a row for every shown video. A video that was never shown gets no row. "No row" means "never shown". It does not mean "disliked".
3. The next retrieval retrain, 6-12 hours later, and the next ranker retrain, a week later, read this log. Action got slightly more clicks, so both models score action a little higher.
4. The new models give action 550 slots on day 2. Action collects more clicks, partly because it had more slots. The log does not record what cooking would have earned with those slots.
5. Each turn repeats steps 1 to 4 on a more lopsided log. By day 30 cooking has 50 slots, and nobody changed any setting.

The log is written by all three stages together. A video that retrieval never returns is never ranked or served. So it gets no row, and no retrain can learn from it.

Offline AUC is computed on the same log. Most of that log is action rows, which the models predict well. So offline AUC rises at every retrain while the feed narrows (See A2.4.2). This is the missing-label problem of offline evaluation, acting on training: the log holds labels only for what the previous model showed (See A7.2.2). The countermeasure is the same as there. Exploration traffic gives a small share of slots, for example 1%, to videos the model did not choose. Those rows show how users react to videos the model would not pick. Each exploration slot has a cost, because it replaces a ranked video with one the model rates lower.

**How to see the loop: exposure diversity.** Exposure diversity is how evenly the platform's impressions are spread across videos, or across creators. Catalog coverage is a different number: how many distinct videos were shown at all. The entropy below is Shannon entropy over the impression shares, with the natural log, so its unit is nats (See A6.4.2). Its ceiling for 1,000 videos is log(1,000) = 6.91.

> EXAMPLE: Two models show the same 1,000 videos (illustrative numbers). Model A spreads its impressions evenly. Model B gives 90% of them to 10 videos, and spreads the other 10% evenly over the other 990.
>
> | | Model A | Model B |
> |---|---|---|
> | Catalog coverage | 1,000 videos | 1,000 videos |
> | Share of impressions taken by the top 1% of videos (10 videos) | 1% | 90% |
> | Entropy of the impression shares | 6.91 nats | 3.09 nats |
> | Entropy as a share of its ceiling of 6.91 | 100% | 45% |

Coverage cannot tell the two models apart, and both measures of exposure diversity can. A feedback loop first moves impressions onto fewer videos. Niche videos still get a few impressions, so coverage barely changes. Only later do some videos drop to zero impressions, and then coverage falls. So exposure diversity falls first, and coverage falls later. Both are numbers for the whole platform. Per-slate diversity, such as intra-list similarity, category entropy and creator diversity, looks at one user's 10 videos (See A6.4).

**2. Shared representations**

The two-tower model's video tower turns each video into 64 numbers. The ANN index stores those numbers for all 3 billion videos. So the tower and the index share one vector space.

1. The trainer retrains the two-tower model. The video tower's weights change, so every video vector moves to a new space.
2. The index still holds the old vectors. The new user tower now queries that old index.
3. In the illustration of A4.6.6, a cooking fan moves from position 10 to 70. In the old index, position 70 holds sports videos. So the fan gets sports videos, and nothing raises an error (See A4.6.6).
4. So three things ship together: the new weights, all 3 billion videos re-embedded with the new tower, and the index rebuilt from those vectors. One such cycle takes about 3 hours from data cutoff to serving (See A8.5.3).

The same rule covers other pairs in this system:

| Component | Shares a space with | So it must |
|---|---|---|
| The ANN index | the video tower | be rebuilt with every retrain |
| An hourly re-embed job | the current index | load the weights that built that index (See A4.6.6) |
| The frozen watch-history encoder | the item-embedding table it reads | read its own snapshot of that table, or be re-pretrained with each item-tower release (See A3.4.7) |
| The ranker | graph embeddings or upstream model scores that it reads as features | use the version it was trained with, or be retrained or recalibrated when the upstream model changes (See A3.1.3) |

<figure class="viz" id="viz-A9-1-3-couplings">
<svg viewBox="0 0 720 336" role="img" aria-label="Two couplings outside the request path: the training loop from serving through the log to the retrains and back, and a retrain whose new vector space forces three updates to ship together">
<defs><marker id="arr-A9-1-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker><marker id="arr-A9-1-3d" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>
<text x="8" y="18" font-size="14" font-weight="700" fill="var(--ink)">Coupling 1: every model trains on the log the pipeline wrote</text>
<text x="8" y="42" font-size="13" fill="var(--c4)">exploration: e.g. 1% random slots</text>
<g fill="var(--soft)" stroke="var(--line)">
<rect x="8" y="50" width="150" height="56" rx="8"/><rect x="184" y="50" width="166" height="56" rx="8"/><rect x="376" y="30" width="150" height="44" rx="8"/><rect x="376" y="82" width="150" height="44" rx="8"/><rect x="556" y="50" width="158" height="56" rx="8"/>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="83" y="73">Serving shows</text><text x="83" y="93">the selected 10</text>
<text x="267" y="73">The log has rows</text><text x="267" y="93">for shown videos only</text>
<text x="451" y="49">retrieval retrain</text><text x="451" y="66">every 6-12 hours</text>
<text x="451" y="101">ranker retrain</text><text x="451" y="118">weekly</text>
<text x="635" y="73">new models pick</text><text x="635" y="93">the next slates</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A9-1-3)">
<path d="M160 78 H180"/><path d="M352 70 L372 55"/><path d="M352 86 L372 101"/><path d="M528 55 L552 70"/><path d="M528 101 L552 86"/>
</g>
<path d="M635 108 V142 H83 V110" stroke="var(--c2)" stroke-width="2" fill="none" stroke-dasharray="6 4" marker-end="url(#arr-A9-1-3d)"/>
<text x="359" y="162" font-size="13" fill="var(--c2)" text-anchor="middle">the next log comes from the new picks, so it is more lopsided than the last</text>
<text x="8" y="196" font-size="14" font-weight="700" fill="var(--ink)">Coupling 2: a retrain moves a shared vector space</text>
<rect x="8" y="216" width="176" height="74" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="96" y="240" font-weight="700">two-tower retrain</text><text x="96" y="260">every video vector</text><text x="96" y="278">moves to a new space</text></g>
<rect x="214" y="204" width="500" height="96" rx="10" fill="none" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 4"/>
<g fill="var(--soft)" stroke="var(--line)"><rect x="226" y="224" width="150" height="56" rx="8"/><rect x="388" y="224" width="150" height="56" rx="8"/><rect x="550" y="224" width="152" height="56" rx="8"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="301" y="247">3 billion videos</text><text x="301" y="267">re-embedded</text>
<text x="463" y="247">ANN index</text><text x="463" y="267">rebuilt</text>
<text x="626" y="247">frozen encoder</text><text x="626" y="267">matched to its table</text>
</g>
<path d="M186 253 H210" stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A9-1-3)"/>
<text x="464" y="322" font-size="13" fill="var(--c2)" text-anchor="middle">if one part ships alone, the parts disagree about what a vector means</text>
</svg>
<figcaption>Top: the training loop. Rows exist only for shown videos, both retrains read them, and the new models choose the next slates. Bottom: the dashed frame holds the updates that ship as one release after a two-tower retrain.</figcaption>
</figure>

**The rule.** Every model that trains on the log learns its predecessor's choices along with the users' preferences. Components that share a representation must be updated together. Otherwise the system serves two parts that disagree about what a vector means.

**What goes wrong.** Each coupling fails without an error. The feedback loop takes cooking from 500 slots to 50 in 30 days, while offline AUC rises at every retrain. A retrain shipped without its rebuild returns wrong neighbors, and recall collapses. So after a CTR drop that follows a rebuild, one of the four checks is whether serving points at the new index (See A4.10.1).

> KEY: Two couplings sit outside the request path. Every model trains on a log that the pipeline wrote, so the system narrows across retrains unless exploration adds rows the model did not choose. Components that share a vector space ship together.

> PITFALL: Concluding that no feedback loop is running because catalog coverage is flat. The loop moves impressions onto fewer videos before it stops showing any video. So watch exposure diversity, such as the top 1% share, next to coverage.

**Same pattern elsewhere.** Hiring has the same loop. A company's records hold performance only for the people it hired. A model trained on them learns the earlier hiring decisions along with real performance (See A2.4.2). A job board that runs a two-tower model has the same shared space. After a retrain, every posting must be re-embedded and the index rebuilt. In any system, ask two questions. Which earlier decision produced this training data? Which components read the same vectors?

#### Check yourself

1. Walk through one turn of the feedback loop with the action and cooking numbers. Name the component that acts at each step. Why does offline AUC rise while the feed narrows?
2. An online shop's search ranker sends more and more sales to its 20 largest sellers, while every seller still gets some orders. Which number shows this, and which does not?
3. A team retrains the item tower and rebuilds the index. It keeps last month's frozen watch-history encoder unchanged. What goes wrong, and what are the two fixes?

<details><summary>Answers</summary>

1. Serving shows 500 action and 500 cooking slots. The logging pipeline writes rows only for shown videos: action gets 1,000 clicks and cooking 900. The retrieval and ranker retrains read that log and score action a little higher, so day 2 gives action 550 slots. More slots bring more clicks, and the next retrain reads them as a stronger preference. Offline AUC is computed on the same lopsided log. That log holds mostly action rows, which the models predict well, and few cooking labels to be wrong about. So AUC rises.
2. Exposure diversity per seller shows it, because the top sellers' share of sales keeps rising. Coverage does not, because every seller still gets at least one order.
3. The encoder's weights were fitted to last month's item embeddings. Each retrain moved every embedding to a new space. So the encoder now reads numbers it was not trained on. Its output still has 64 numbers, so nothing errors, and the watch-history summary gets worse with no alert. Fix A: the encoder reads its own snapshot of the table it was trained on. Fix B: the encoder is re-pretrained with each item-tower release and ships with it.

</details>

*Source: core A9.1 (The Stages Are Coupled Through Data, Not Only Through Requests); core A2.4 (Selection Bias; The Feedback Loop Trap); core A7.2 (Why Offline Numbers Do Not Transfer: The Missing-Label Problem); core A4.6 (Recompute vs Retrain); core A8.5 (FAISS Rebuild Frequency and Model Retraining Coupling); core A3.4 (the frozen encoder and the retrained item tower); core A3.1 (Account, User x Item, Tag, Social and Model-Output Features); core A4.10 (Troubleshooting); qa Q143; review R02 #37.*

### A9.1.4 Cross-stage consistency and retraining schedules

**The question.** Users' interests change after a model is trained. How often should each stage get a new model? And which updates must happen together?

Each stage retrains on its own schedule, matched to how fast its inputs change. Retrieval retrains every 6-12 hours, the ranker weekly, and re-ranking's parameters change quarterly. The schedules are not synchronized, and they do not need to be. Only components that share a representation must ship together.

> EXAMPLE: Both models were trained once, on the logs of Aug 1-24 (See A2.5.4).
>
> | Period | What users prefer | What the models learned |
> |---|---|---|
> | Aug 1-24, the training window | action videos | action videos |
> | From Aug 26, when school starts | educational videos | still action videos |
>
> On Sep 15 the models still serve the August preference. Nothing has failed, and no alert has been raised.

Step by step:

1. The trainer fits the retrieval model and the ranker on the Aug 1-24 logs. In that period these users preferred action videos.
2. School starts on Aug 26. The same users, with the same features, now prefer educational videos. So the same inputs now predict a different outcome. This is concept drift (See A2.5.4).
3. The serving system keeps using the August models in September. They still score action videos higher. Every component runs correctly, so nothing raises an error.
4. The models are optimized for old behaviour. The fix is a retraining schedule for each stage, so that each model keeps reading recent data.

**One schedule per stage.** Each stage reads inputs that change at a different speed. So each gets its own interval.

| Stage | Schedule | Why this speed | What stops it going faster |
|---|---|---|---|
| Retrieval | every 6-12 hours on clicks; weekly on complete labels | new videos and trends reach it first, and click labels arrive in about 5 minutes | each run also re-embeds 3 billion videos and rebuilds the index: about 3 hours from data cutoff to serving. Click-only runs also drift toward clickbait |
| Ranker | weekly | it needs complete labels: watch>30s, and engagement, which takes an hour or more | a faster run would train on incomplete labels |
| Ranking blend weights | a quarterly A/B test | they follow platform strategy, which changes slowly | each test runs two whole weeks (See A5.5.4) |
| Re-ranking | parameters such as alpha, penalties and quotas revisited quarterly; a new rule the same day | it has no trained model, and business rules change slowly | - |

The rule behind the table: the interval follows how fast the inputs change and how much staleness costs. An update faster than its labels arrive trains on incomplete labels. An update slower than its inputs change serves a model of a world that no longer exists. A drift alert can also start a retrain before its scheduled time (See A2.5.2).

**What need not be synchronized.** Between two ranker retrains, retrieval retrains 14 to 28 times. That is fine. Retrieval hands the ranker video IDs, and the ranker looks up its own features for them (See A9.1.1). So the two can retrain at different times.

**What must ship together.** Anything that shares a representation (See A9.1.3). A retrieval retrain ships with its re-embedded catalog and its rebuilt index. A frozen encoder that reads item embeddings ships with the table it reads.

<figure class="viz" id="viz-A9-1-4-cadence">
<svg viewBox="0 0 720 266" role="img" aria-label="Two weeks of September, one row per update: models trained once on August data, retrieval retrains every 12 hours with an index rebuild each, ranker retrains weekly, and no re-ranking change"></svg>
<figcaption>Two weeks in September, one row per kind of update. Each blue mark is one retrieval retrain, drawn at the 12-hour end of the 6-12 hour range, and each ships with its index rebuild. The weekday of the ranker's run is an illustration. The top row is the alternative: models trained once on August data.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A9-1-4-cadence'),svg=f.querySelector('svg');
const X0=176,X1=690,D=14,x=d=>X0+(X1-X0)*d/D;
const T=(x,y,s,a)=>{a=a||{};return `<text x="${x}" y="${y}" font-size="${a.fs||13}" fill="${a.c||'var(--ink)'}"${a.m?` text-anchor="${a.m}"`:''}${a.b?' font-weight="700"':''}>${s}</text>`};
let s='';
[['trained once',41],['retrieval',97],['ranker',151],['re-ranking, blend',207]].forEach(([n,y])=>{s+=T(8,y,n,{b:1,fs:14})});
s+=`<rect x="${X0}" y="26" width="${X1-X0}" height="22" rx="4" fill="none" stroke="var(--c3)" stroke-dasharray="6 4"/>`+T(X0+8,42,'the Aug 1-24 models keep serving, unchanged',{c:'var(--c3)'});
s+=T(X0,66,'newest training data: Aug 24. The users changed on Aug 26.',{c:'var(--mute)'});
let runs=0;for(let h=0;h<D*24;h+=12){runs++;s+=`<rect x="${(x(h/24)+1).toFixed(1)}" y="84" width="9" height="18" rx="2" fill="var(--c1)" fill-opacity="0.55" stroke="var(--c1)"/>`}
s+=T(X0,122,runs+' runs in two weeks; each ships with a re-embed and an index rebuild',{c:'var(--mute)'});
[6,13].forEach(d=>{s+=`<rect x="${(x(d)+2).toFixed(1)}" y="138" width="18" height="18" fill="var(--c4)" fill-opacity="0.5" stroke="var(--c4)"/>`});
s+=T(X0,176,'weekly, on complete labels: 2 runs',{c:'var(--mute)'});
s+=`<line x1="${X0}" y1="203" x2="${X1}" y2="203" stroke="var(--mute)" stroke-dasharray="4 4"/>`;
s+=T(X0,224,'no change in these two weeks: parameters are revisited quarterly',{c:'var(--mute)'});
s+=`<line x1="${X0}" y1="240" x2="${X1}" y2="240" stroke="var(--mute)"/>`;
[0,7,14].forEach(d=>{s+=`<line x1="${x(d)}" y1="236" x2="${x(d)}" y2="244" stroke="var(--mute)"/>`+T(x(d),260,'Sep '+(d+1),{m:'middle',c:'var(--mute)'})});
svg.innerHTML=s})();
</script>
</figure>

**The rule.** Give each stage the retraining interval that matches how fast its inputs change, and no shorter than its labels need. Synchronize only what shares a vector space.

**What goes wrong.** Each wrong schedule has its own cost.

- **Train once.** The August models serve September users with August preferences. Offline metrics on an August test window do not show it, because they are computed on a period that has already passed.
- **Retrain faster than the labels arrive.** Click-only runs drift toward clickbait, because clicks are the only label that arrives within their window. The weekly run on complete labels corrects it. Between runs, an alarm is raised if watch time per click drops by more than 2% (See A2.2.6, A8.5.2).
- **Force one schedule on all stages.** A weekly retrieval retrain would miss a video that goes viral on Tuesday until the next week. A ranker retrained every 6-12 hours would train on incomplete labels.
- **Ship a retrieval retrain without its rebuild.** The new user tower queries an old index and returns wrong neighbors, with no error (See A4.6.6).

> PITFALL: "All models must retrain together to stay consistent." Only components that share a vector space must ship together. Retrieval and the ranker exchange IDs, so they can run on different schedules.

> NOTE: Two kinds of drift need different fixes. In concept drift the users change, as when school starts on Aug 26, so the fix is recent data. In clickbait drift the users stay the same, and click-only retrains change the model, so the fix is complete labels (See A2.5.4).

**Same pattern elsewhere.** The interval rule holds in other domains. In ads, budgets and campaigns start and stop within hours. So budget and pacing settings change within minutes, and click models retrain often or online. In fraud detection, attackers change their behaviour in response to the model. A confirmed label, such as a chargeback, can arrive weeks later. So rules and thresholds change within minutes to hours, and they carry most of the fast response.

#### Check yourself

1. Walk through what happens when models trained on Aug 1-24 serve users on Sep 15. Then say what the schedule per stage changes, stage by stage.
2. A news app sees article opens within seconds, "read to the end" within 10 minutes, and subscriptions within days. Its editors change the front-page rules about once a month. Set an interval for a retrieval model trained on opens, for a ranker trained on all three labels, and for the rules.
3. A teammate wants one weekly job that retrains every stage, "so the stages stay consistent". What does the system lose, and what does it actually need to keep in step?

<details><summary>Answers</summary>

1. The trainer fitted both models when users preferred action videos. School starts on Aug 26, and the same users now prefer educational videos. On Sep 15 the models still score action higher, and nothing raises an error. With the schedule, retrieval retrains every 6-12 hours on fresh clicks, so it reads September behaviour within hours. The ranker retrains weekly on complete labels, so it reads September behaviour within about a week. Re-ranking's parameters stay, because business rules change slowly.
2. The retrieval model retrains often on opens, the fast label, for example every few hours. That buys freshness. The ranker retrains only after the subscription labels have settled, so less often, for example weekly. Between its runs, an alarm watches for opens rising while reading to the end falls. The rules change as configuration when the editors change them, about monthly.
3. It loses freshness. Retrieval would first see a video that goes viral on Tuesday at the next weekly run. It gains nothing for the ranker, which already runs weekly. Consistency needs only that shared representations ship together: each retrieval retrain with its re-embedded videos and rebuilt index, and the frozen encoder with the table it reads.

</details>

*Source: core A9.1 (Cross-Stage Consistency Matters; The Stages Are Coupled Through Data); core A8.5 (Retraining Schedule; Feedback Delay and Online Training; Update Layers by Speed, and Cadence by Domain); core A2.5 (Concept Drift (Temporal Overfitting)); core A5.5 (Quarterly Iteration); core A6.1 (Re-Ranking vs Ranking: what changes how often); review R02 #10.*

#### What to remember

- One request: user ID, then a user lookup, then retrieval (100 IDs with source scores), then hydration (about 300 features per candidate), then ranking (top 50 with three predictions), then re-ranking (10 selected from 50), then serving and the log. Each stage hands on only IDs and scores.
- Retrieval searches 3 billion precomputed vectors with an ANN index that skips most of them. Its source scores are not comparable, so the ranker scores the 100 again.
- Retrieval's recall caps the system: 60% Recall@100 allows at most 60% after ranking. At 75%, ranking keeps 65% to 72%. So invest in retrieval recall first.
- Cutting K from 100 to 50 saves at most about 0.03ms and loses recall for good, with no sign on the latency dashboard.
- Every model trains on a log written by the pipeline's own choices. Slots go from 500 / 500 to 950 / 50 in 30 days while offline AUC rises. Exploration traffic is the countermeasure, and exposure diversity falls before coverage does.
- Components that share a vector space ship together: the new weights, 3 billion re-embedded videos and the rebuilt index, and the frozen encoder with the table it reads.
- Each stage has its own interval: retrieval every 6-12 hours, the ranker weekly, the blend and re-ranking parameters quarterly. The intervals need not be synchronized.

## A9.2 Choosing a design for the situation

Which option fits which situation, and how does the design change with platform size? A9.1 showed how the finished stages depend on each other. This module looks back at how they were chosen. Topic A9.2.1 shows that five choices across the system made the same trade. Each went to the option whose prerequisites exist, and that gives one question to ask about any new choice. Topic A9.2.2 asks which choices change when the platform has 1M, 10M or 100M daily active users, and which problems grow with size.

### A9.2.1 Choose the option whose prerequisites exist

**The question.** Five design choices in this system each picked one option over another. What do the five have in common? And how does that help with a choice the system has not met yet?

Each choice went to the option that needs less information that does not exist. The winner was neither the most powerful option nor the most principled one. It was the one whose prerequisites actually exist here.

> EXAMPLE: The five choices.
>
> | Chosen | Rejected | The rejected option needs | Why that is missing here |
> |---|---|---|---|
> | the two-tower model (TTNN) | matrix factorization (MF) | interaction history for every item | a video uploaded an hour ago has none |
> | DCNv2 | Wide and Deep | a list of feature crosses, written by a human in advance | nobody knows in advance which crosses carry signal |
> | MMR | learned re-ranking | diversity labels | nobody can define how diverse one user's feed should be |
> | fixed loss weights: 2.0 / 3.3 / 50.0 | dynamic loss-weighting | each head's current loss | at step 0 there is no loss yet |
> | log scaling, then min-max, for counts | min-max alone | known bounds | a view count has no known maximum |

Walk through each choice, with what happens if the rejected option ships:

1. **TTNN over MF.** MF learns one list of numbers per video from the table of user-video interactions. A video uploaded an hour ago has no interactions. So it gets no list, and MF cannot recommend it. The two-tower item tower also reads the video's metadata. So it embeds a new video at upload, weakly: 30-40% recall for new videos (See A4.2.4, A4.8.2). About 100,000 new videos arrive every day.
2. **DCNv2 over Wide and Deep.** Wide and Deep adds a wide part: a linear model over crosses that a human lists. Its deep part learns interactions only implicitly. So it cannot learn an explicit cross that nobody listed. DCNv2's cross network learns explicit crosses from the data, up to order 7 with 6 layers (See A5.3.2, A5.3.10).
3. **MMR over learned re-ranking.** A learned diversity model needs labels that say how diverse each feed should be. "How diverse should this user's feed be" has no ground truth to train on. MMR needs no labels. It takes one parameter, alpha, and an A/B test sets it. This system runs alpha = 0.6 (See A6.3.6, A6.5.3).
4. **Fixed loss weights over dynamic weighting.** Dynamic loss-weighting sets each head's weight from its current loss value. At step 0 there are no loss values yet, and the method can also oscillate (See A5.4.5). Fixed inverse-frequency weights need only each head's positive rate in the training set, which is known before training: 1 / 0.50 = 2.0, 1 / 0.30 = 3.3 and 1 / 0.02 = 50.0 (See A5.4.4). Dynamic weighting is held in reserve for when the heads' losses actually diverge.
5. **Log scaling over min-max.** Min-max maps a value x to (x - min) / (max - min), so it needs both bounds. A view count can be 100 or 100 million, and next month's maximum is unknown. A value above the old maximum leaves the range. For example, ages scaled on 18 to 75 turn a 90-year-old into 1.26. So counts get ln(x + 1) first, then min-max or a z-score. Min-max alone stays for features with known bounds, such as age or completion rate (See A3.3.3).

**The question to ask.** For a new choice, ask "what does each option require, and do I have it?". The retrieval sources were sorted by the same question: each source works only when its evidence exists for the request (See A4.7.2). Here the question is applied to architecture instead of to candidates.

The question rules options out. It does not choose among the options that remain. DCNv2 and DeepFM both have their prerequisites here. So an A/B test against a DeepFM baseline decides between them (See A5.3.10).

**The rule.** Before asking which option is better, ask what each option requires and whether that exists here. Rule out the options whose prerequisites are missing. Then let a measurement choose among the rest.

**What goes wrong.** An option with a missing prerequisite fails in a specific way. MF gives each of the 100,000 daily uploads no representation at all. Learned re-ranking has no labels to learn from. Dynamic weighting has nothing to divide by at step 0. Min-max puts a new extreme outside [0, 1], so the model receives a value that no training row had.

> NOTE: No comparison of learned re-ranking against MMR was run here. The argument is about which labels exist, and it is not a benchmark result. One more reason is recorded for MMR. Business rules such as ads and promotions dominate the diversity objective, and MMR plus rules is simpler and faster.

> WEAK: Understanding of this pattern has not been tested yet, because its checkpoint was skipped. The risk is remembering the five pairs as five separate facts. The test is to apply the question to a choice that is not in the list, as question 2 below does.

> KEY: Each of the five choices went to the option whose prerequisites exist. For any new choice, ask what each option requires and whether you have it. Then measure among the options that pass.

**Same pattern elsewhere.** Position bias has two fixes, and the question picks between them for old logs. Inverse propensity weighting (IPW) weights each row by 1 / P(shown). It needs that probability logged when the video was shown, and above 0. A deterministic top-K ranker gives each video a probability of 0 or 1. The second fix trains with each impression's slot as a feature, and the log holds the slot (See A7.2.2). The general principle: an option is available only when every input it needs is available.

#### Check yourself

1. Walk through why MF cannot recommend a video uploaded an hour ago, and what the two-tower model does instead. How large is the problem at about 100,000 uploads a day?
2. A team wants to correct position bias in last year's logs, which a deterministic top-K ranker produced. The logs record the slot of each impression and no probability of being shown. Which fix has its prerequisites: IPW, or the slot as a training feature? Why?
3. A new feature, "seconds since the creator's last upload", ranges from a few seconds to several years. Which scaling do you use, and why not min-max alone?

<details><summary>Answers</summary>

1. MF learns one list of numbers per video from the interaction table. The new video has no interactions, so it has no list, and no dot product can score it. The two-tower item tower reads the video's title, category and creator. So it gives the video a vector at upload, and the index adds it at once. The vector is weak, with 30-40% recall for new videos, because the ID part is untrained. With about 100,000 uploads a day, MF would leave every new video without a representation until it had interactions and the next retrain ran.
2. The slot as a training feature. Its only prerequisite is the slot, and the logs hold it. IPW needs P(shown) for each impression, logged when it was shown. A deterministic top-K ranker gives each video a probability of 0 or 1, so there is no usable weight. A probability that was not logged cannot be recovered afterwards.
3. ln(x + 1), then min-max or a z-score. The values are skewed over a huge range, and the maximum is not known in advance. Min-max alone would put almost every value close to 0. And a longer gap later would fall outside [0, 1].

</details>

*Source: core A9.2 (Every design choice made the same trade); core A9.3 (Lesson 2: the decision on fixed loss weights; Lesson 4); core A4.3 (Retrieval Stage: Why TTNN Over Matrix Factorization?); core A5.3 (Wide and Deep, and How DCNv2 Differs); core A6.3 (Re-Ranking: MMR vs Learning-Based); core A5.4 (Decision: fixed inverse-frequency loss weights); core A3.3 (Decision: Log for unknowns, Min-Max for known bounds); core A2.4 and A7.2 (IPW needs a propensity above 0); core A1.1 (cold-start shares); qa Q142; weakness 07 (Module 7.1 checkpoint skipped).*

### A9.2.2 Scaling by platform size

**The question.** This system serves 10M daily active users (DAU). Which design choices would differ at 1M or at 100M DAU? And which problems grow as the platform grows?

The choices that change with size concern serving and operations. They are the number of servers, the caching, how retraining runs, how features are served and how experiments run. Four earlier problems also grow with size: the offline-online gap, class imbalance, cold start and the business constraints.

> EXAMPLE: What each size needs.
>
> | Concern | 1M DAU | 10M DAU, this system | 100M DAU |
> |---|---|---|---|
> | Model serving | a single model server is enough | multiple model servers with load balancing | retrieval and ranking distributed |
> | Caching | not critical: computation is cheap | critical | multi-level: memory, Redis, database |
> | Retraining | manual is fine: the data is small | an automated schedule | - |
> | Experiments | - | A/B testing infrastructure required | a sophisticated experiment framework |
> | Features | - | - | real-time feature serving |
> | Cold start | - | - | becomes critical |
>
> A dash means that no change is listed at that size.

Go up in size step by step:

1. **At 1M DAU** one model server carries the load. Computation is cheap, so a cache is not critical. The data is small, so a person can start each retrain by hand.
2. **At 10M DAU** the system handles about 20M requests a day, at 2 per user (See A1.2.7). Several model servers share the load behind a load balancer. Caching becomes critical (See A8.3.1). Retraining runs on an automated schedule: retrieval every 6-12 hours and the ranker weekly (See A8.5.1). An A/B testing setup is required to decide which model ships (See A7.8).
3. **At 100M DAU** retrieval and ranking are distributed across machines. Caching has several levels: memory, then Redis, then the database (See A8.3.4). Features are served in real time. The experiment framework is more sophisticated. Cold start becomes critical.

<figure class="viz" id="viz-A9-2-2-sizes">
<svg viewBox="0 0 720 346" role="img" aria-label="What each platform size needs, at 1M, 10M and 100M daily active users, for model serving, caching, retraining, experiments, features and cold start"></svg>
<figcaption>Read each row from left to right. A magenta border marks a need that first appears at that size, and a dash means no change is listed. No row names a model: the changes concern serving, operations and cold start.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A9-2-2-sizes'),svg=f.querySelector('svg');
const T=(x,y,s,a)=>{a=a||{};return `<text x="${x}" y="${y}" font-size="${a.fs||13}" fill="${a.c||'var(--ink)'}"${a.m?` text-anchor="${a.m}"`:''}${a.b?' font-weight="700"':''}>${s}</text>`};
const CX=[128,324,520],CW=188;
const H=[['1M DAU',''],['10M DAU','this system'],['100M DAU','']];
const R=[['Model serving',[[['one model server'],0],[['several servers,','load balancing'],1],[['retrieval and ranking','distributed'],1]]],
['Caching',[[['not critical:','computation is cheap'],0],[['critical'],1],[['multi-level: memory,','Redis, database'],1]]],
['Retraining',[[['manual is fine:','small data'],0],[['automated','schedule'],1],[['-'],0]]],
['Experiments',[[['-'],0],[['A/B testing','infrastructure'],1],[['sophisticated','framework'],1]]],
['Features',[[['-'],0],[['-'],0],[['real-time','feature serving'],1]]],
['Cold start',[[['-'],0],[['-'],0],[['becomes critical'],1]]]];
let s='';
H.forEach((h,j)=>{s+=T(CX[j]+CW/2,22,h[0],{m:'middle',b:1,fs:14});if(h[1])s+=T(CX[j]+CW/2,40,h[1],{m:'middle',c:'var(--c2)'})});
R.forEach((row,i)=>{const y=54+i*48;s+=T(8,y+27,row[0],{b:1,fs:14});
row[1].forEach((c,j)=>{const x=CX[j],L=c[0],nw=c[1];
s+=`<rect x="${x}" y="${y}" width="${CW}" height="42" rx="6" fill="var(--soft)" stroke="${nw?'var(--c2)':'var(--line)'}" stroke-width="${nw?2:1}"/>`;
if(L.length===1)s+=T(x+CW/2,y+26,L[0],{m:'middle',c:L[0]==='-'?'var(--mute)':'var(--ink)'});
else L.forEach((l,k)=>{s+=T(x+CW/2,y+18+k*17,l,{m:'middle'})})})});
svg.innerHTML=s})();
</script>
</figure>

**What it costs at 10M DAU.** The bill is about $360k a month: $0.036 per user per month, and $0.0006 per request (See A8.9.1). Ranking servers take $250k of it, about 70%. Ranking is the only stage that runs a deep model on many candidates per request. Absolute spend rises with traffic. So cost per user and cost per request are the numbers to compare across sizes.

**Problems that grow with size.** Four problems from earlier sections get worse as the platform grows. No number is recorded for how much each one grows.

- The gap between offline and online results widens (See A7.1.3).
- Class imbalance needs more careful tuning (See A2.3).
- Cold start becomes more of a problem (See A4.8).
- Diversity and business constraints become more complex (See A6.6).

**A stage that size can add.** The funnel 3B -> 100 -> 50 -> 10 is one valid design. Some systems have retrieval return thousands of candidates. Then the usual addition is a pre-ranking stage: a light cross model that cuts them to a few hundred before the full ranker. One example funnel is 3B -> 5,000 -> 300 -> 50 -> 10 (See A4.9.1). This system returns 100, and DCNv2 scores all 100 within its budget, so it needs no pre-ranking stage.

> FIXED: Earlier notes presented 3B -> 100 -> 50 -> 10 as the only shape of the funnel. A system whose retrieval returns thousands of candidates adds a pre-ranking stage, such as 3B -> 5,000 -> 300 -> 50 -> 10.

**The rule.** Size changes the infrastructure around the models: servers, caching, retraining, feature serving and experiments. Compare cost per user and per request, because absolute spend grows with traffic. Expect the earlier problems to grow with size.

**What goes wrong.** Savings get multiplied as if they were independent. An earlier version credited caching, quantization and batching with 25%, 40% and 15% savings. Multiplied, those leave 0.75 x 0.60 x 0.85 = 0.38 of the bill, a 62% saving. All three act on the same $250k ranking line, and they overlap in how they save. So multiplying them was never valid, and none of the three was measured. No savings percentage is given now. A real figure needs a measurement on the actual hardware and workload.

> PITFALL: Adding up or multiplying the savings from caching, quantization and batching. All three act on the same ranking servers and overlap. Only a measurement on the real workload gives their combined saving.

#### Check yourself

1. A platform grows from 1M to 10M DAU. Walk through which parts of the design change. Which parts of the system do not appear in the list at all?
2. A job site with 100M users wants retrieval to return 5,000 candidates per request, so that new users get more breadth. Its ranker can score only a few hundred candidates within budget. What does the funnel need?
3. A cost proposal for the 10M DAU system claims that caching, quantization and batching save 25%, 40% and 15%, so 62% together. What is wrong with it?

<details><summary>Answers</summary>

1. One model server becomes several behind a load balancer. Caching goes from not critical to critical. Retraining goes from manual runs to an automated schedule. A/B testing infrastructure becomes required. The three model stages and their models do not appear in the list. The changes concern serving and operations.
2. A pre-ranking stage: a light cross model that cuts the 5,000 candidates to a few hundred. The full ranker then scores those. Retrieval keeps its dot product. The funnel becomes 5,000, then a few hundred, then the ranker's output.
3. All three act on the same $250k ranking line, and they overlap. So their savings cannot be multiplied as if they were independent. None of the three figures was measured. The combined saving must come from a measurement on the real hardware and workload.

</details>

*Source: core A9.2 (Scaling Insights); core A8.9 (Cost Optimization); core A4.9 (Adding a Stage: Pre-Ranking); core A1.3 (Back-of-Envelope Sizing); core A1.1 (10M DAU); review R02 #8.*

#### What to remember

- Five choices made the same trade: TTNN over MF, DCNv2 over Wide and Deep, MMR over learned re-ranking, fixed loss weights over dynamic weighting, log scaling over min-max. Each rejected option needs information that does not exist here.
- For a new choice, ask "what does each option require, and do I have it?". The question rules options out, and an A/B test chooses among the rest.
- No comparison of learned re-ranking against MMR was run. The argument is about which labels exist.
- 1M DAU: one server, caching not critical, manual retraining. 10M DAU, this system: several servers, critical caching, automated retraining, A/B infrastructure, about $360k a month with ranking about 70%. 100M DAU: distributed retrieval and ranking, multi-level caching, real-time features, cold start critical.
- A system whose retrieval returns thousands of candidates usually adds a pre-ranking stage: 3B -> 5,000 -> 300 -> 50 -> 10.
- No caching savings percentage is given. The old 25% / 40% / 15% figures were multiplied into 62%, acted on one $250k line, and were never measured.

## A9.3 Lessons and the improvement cycle

What did building this system teach that transfers to other systems? A9.1 and A9.2 described the system and its choices. This module states four lessons, each with its number and its mechanism. Offline metrics do not guarantee online success. Class imbalance matters more than model complexity. Cold start needs a blend of sources. Diversity is a business decision. Then the module gives the cycle for improving the live system: find the largest gap, test one change, read the result per segment, and move to the next gap. The cycle uses the segment arithmetic of A7.3.2.

### A9.3.1 Four lessons

**The question.** Building this system produced four lessons that carry over to other systems. What is each lesson, which number shows it, and which mechanism explains it?

There are four lessons. Offline metrics do not guarantee online success, so always run an A/B test. Class imbalance matters more than model complexity, so check the task weights before changing the architecture. Cold start needs a blend of sources, because one model cannot handle it. Diversity is a business decision, because "how diverse should this feed be" has no ground truth to train on.

> EXAMPLE: The four lessons and the number behind each.
>
> | Lesson | The number | Mechanism |
> |---|---|---|
> | 1. Offline does not guarantee online | Model A: nDCG 0.75 offline, CTR -2% online. Model B: nDCG 0.68 offline, CTR +3% online. An illustrative case | the offline labels come from what the previous model showed |
> | 2. Imbalance before complexity | at equal loss weights, the push toward click positives is 25 times the push toward engagement positives | the model optimizes what its loss asks for |
> | 3. Cold start needs a blend | new users: TTNN alone 15% Recall@100, all sources 45% | the two-tower model needs history that new users lack |
> | 4. Diversity is a business decision | no diversity label exists; an A/B test sets MMR's alpha (0.6 here) | a model needs labels, and nobody can define one |

**Lesson 1: offline metrics do not guarantee online success.** nDCG@10 scores the order of the top 10 against the best possible order (See A7.3.5).

1. The offline eval set is a log that the previous model wrote. Only the videos it showed have labels (See A7.2.2).
2. Model A reproduces the old ordering. Its top videos are the ones with labels, and they sat in the old top slots. So it scores nDCG 0.75 offline.
3. Model B shows different videos. They have no labels in the log, so they count as misses, and it scores 0.68.
4. In the A/B test, users react to what each model actually shows, with no log involved. In the illustration, Model A's CTR falls 2% and Model B's rises 3%.

These numbers illustrate the pattern. They are not a measurement from this project. The action: use offline evaluation to catch obvious failures, and let the A/B test judge gains (See A7.8).

**Lesson 2: class imbalance matters more than model complexity.**

1. In a training batch of 256 rows, 50% are click positives and 2% are engagement positives. Both are training-set rates, after negative downsampling (See A2.1.5).
2. That gives 128 click positives against 5.12 engagement positives. At equal loss weights, the push toward click positives is 128 / 5.12 = 25 times the push toward engagement positives (See A5.4.4).
3. So the model learns click and leaves engagement almost unlearned.
4. A bigger model does not change this. It still optimizes what its loss asks for, and the loss still counts click positives 25 times as much.
5. Inverse-frequency loss weights fix it: 2.0 for click, 3.3 for watch>30s and 50.0 for engagement. Each head's positives then count about 256 per batch.

The 25x is the push toward the positive class only. The heads' total gradients do not differ by 25x, because each head's negatives add gradient too. The action: before changing the architecture, check the task weighting.

**Lesson 3: cold start needs a blend of sources.**

1. For a new user, the two-tower model's strongest input, watch history, is empty. Age, country and device decide the vector, and millions of users share those values. So TTNN alone reaches about 15% Recall@100 for new users (See A4.8.1).
2. Content-based retrieval and popularity need no watch history. Item-CF starts to work after the first watched video.
3. Blending all five sources raises new-user recall to about 45% (See A7.3.3).
4. No tuning of the two-tower model can supply the missing history. The other sources cover the users it has no history for.

The action: treat cold start as its own problem, with its own source mix and its own blend weights (See A4.7.5).

**Lesson 4: diversity is a business decision.**

1. A learned diversity model needs labels that say how diverse each feed should be.
2. Nobody can define such a label. "How diverse should this user's feed be" has no ground truth.
3. MMR needs no labels. It takes one parameter, alpha, and an A/B test sets it (See A6.5.3).
4. The test judges alpha by watch time, which the platform values for itself. Alpha 0.3 wins all three diversity metrics, yet its watch time is 2.0% below that of alpha 0.6 (See A6.5.4).

The general form: an objective with no ground truth is better served by an explicit rule with a tunable parameter than by a model, because the model has nothing to learn from. This is the pattern of A9.2.1 again (See A9.2.1). No comparison of learned re-ranking against MMR was run. The argument is about which labels exist.

**The rule.** Each lesson names a move that looks like progress and the mechanism that defeats it. A higher offline score is computed on the old model's labels. A bigger model optimizes the same unbalanced loss. A better two-tower model still has no history for new users. A diversity model has no labels.

**What goes wrong.** Ignoring each lesson has a cost. Shipping on the offline score picks Model A, and CTR falls 2%. Adding layers at equal weights leaves engagement unlearned. Relying on the two-tower model alone leaves new users at 15% recall. A diversity model has no labels to train on.

> KEY: Offline gains need an A/B test. Check the task weights before the architecture. Blend sources for cold start. Set diversity with a rule and a parameter tuned by A/B test.

> PITFALL: Reading lesson 1 as "offline metrics are useless". Offline evaluation still catches obvious failures cheaply. It cannot judge the gain of a model that shows videos the old model did not show.

**Same pattern elsewhere.** Lesson 4 holds on a job site. "At most 2 openings per employer" is an explicit rule with a number. No label says how many employers a seeker wants on one page. So the site uses quotas for the hard rules and MMR for the soft diversity (See A6.8.1). Lesson 1 holds in credit scoring. The data has repayment only for approved loans, so a new approval policy is scored against missing labels (See A7.2.2).

#### Check yourself

1. Walk through why Model A can score nDCG 0.75 offline and lose 2% CTR online, while Model B scores 0.68 and gains 3%.
2. A fraud team trains one model with three heads: "flagged by a reviewer" (20% positives in the training set), "disputed" (3%) and "chargeback" (0.5%). The chargeback head is weak, so the team plans to double the number of layers. What do you check first? What are the inverse-frequency weights?
3. A job site wants to train a model that predicts how many different employers each seeker wants on a page. What is missing, and what would you do instead?

<details><summary>Answers</summary>

1. The offline log was written by the previous model, so only the videos it showed have labels. Model A keeps the old ordering. Its top videos have labels and sat in the old top slots, so nDCG gives 0.75. Model B shows new videos with no labels in the log. They count as misses, so nDCG gives 0.68. Online, users react to what each model actually shows, and no log is involved. In the illustration, Model A's CTR falls 2% and Model B's rises 3%.
2. The task weighting. At equal weights, the push toward "flagged" positives is 20 / 0.5 = 40 times the push toward chargeback positives. More layers would still optimize the same loss. The inverse-frequency weights are 1 / 0.20 = 5, 1 / 0.03 = 33.3 and 1 / 0.005 = 200.
3. A label is missing. Nobody can define how many employers a seeker wants, so a model has nothing to learn from. Use an explicit rule with a number, such as at most 2 openings per employer. Add MMR for the softer diversity, with its alpha tuned by an A/B test on a metric the site values, such as applications.

</details>

*Source: core A9.3 (Lesson 1; Lesson 2; Lesson 3; Lesson 4); core A7.2 (Why Offline Numbers Do Not Transfer: The Missing-Label Problem); core A5.4 (Task loss weights; Decision: fixed inverse-frequency loss weights); core A5.2 (the push toward the positive class); core A4.7 (Coverage by User Segment); core A4.8 (Which Sources Are Even Available?); core A6.3 (Re-Ranking: MMR vs Learning-Based); core A6.5 (the alpha sweep); core A6.8 (The Same Pattern in Other Domains); qa Q142.*

### A9.3.2 Continuous improvement cycle

**The question.** The system is live, and every stage works. How do you choose the next improvement, test it, and read the result?

Run an eight-week cycle. First measure every stage and find the largest gap. Then test one change aimed at that gap. Then read the result per segment. Then move to the next bottleneck.

> EXAMPLE: The measurements at the start of one cycle.
>
> | Stage | Metric | Value | Reading |
> |---|---|---|---|
> | Retrieval | Recall@100, overall | 65% | weak on cold start: 45% for new users against 75% for warm users, all sources blended |
> | Ranking | nDCG@10 | 0.70 | good: the margin to the ideal is recorded as only 5% |
> | Whole system | CTR | 8.5% | within target |
>
> How the ideal for ranking was measured is not recorded.

The cycle, phase by phase:

1. **Weeks 1-2: find the bottleneck.** The team reads the dashboard per segment. New users reach 45% Recall@100, against 75% for warm users. Ranking has only a 5% margin left, and CTR is within target. So the largest gap is retrieval for cold-start users.
2. **Weeks 3-4: form a hypothesis and test it.** Content-based retrieval needs no watch history, so it can serve new users (See A4.7.2). The hypothesis: a larger content weight raises cold-start recall. The A/B test compares a content weight of 0.30 against the baseline of 0.25. Under quota merge, that moves content from 25 to 30 of the 100 slots (See A4.7.5).
3. **Weeks 5-6: measure and decide, per segment.** Cold users are about 10% of traffic. So a 5-point gain in their recall moves overall recall by 0.10 x 5 = 0.5 points, from 65.0% to 65.5%. Week-to-week variation in recall is often 1-2 points (See A7.3.2). So the overall number cannot show the gain, and the segment number can. No end-to-end CTR figure is given for this test, because none was measured.
4. **Weeks 7-8: the next priority.** Ranking nDCG@10 has stalled at 0.70. The hypothesis: the cross network may not capture the interactions well. The experiment: add an attention layer to the ranking model.
5. **Repeat.** The cycle starts again with the next bottleneck. Each pass ships one incremental improvement.

<figure class="viz" id="viz-A9-3-2-readout">
<div class="ctl"><label for="s932s">Segment's share of traffic</label><input type="range" id="s932s" min="5" max="30" step="1" value="10"><output id="o932s"></output></div>
<div class="ctl"><label for="s932g">Gain in the segment's recall</label><input type="range" id="s932g" min="0" max="30" step="1" value="5"><output id="o932g"></output></div>
<svg viewBox="0 0 720 290" role="img" aria-label="The four phases of the improvement cycle, and the change in overall recall that a gain in one segment produces, against week-to-week variation of up to 2 points"></svg>
<figcaption>Top: the eight-week cycle, with weeks 5-6 marked. Bottom: a recall gain in one segment, and what it does to the overall number. The shaded band behind the overall change covers up to 2 points, inside week-to-week variation. The start values are this cycle's: 10% of traffic, 5 points.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A9-3-2-readout'),svg=f.querySelector('svg'),ss=f.querySelector('#s932s'),sg=f.querySelector('#s932g'),os=f.querySelector('#o932s'),og=f.querySelector('#o932g');
const P=[['Weeks 1-2','find the largest gap'],['Weeks 3-4','test one change'],['Weeks 5-6','read per segment'],['Weeks 7-8','next bottleneck']];
const T=(x,y,s,a)=>{a=a||{};return `<text x="${x}" y="${y}" font-size="${a.fs||13}" fill="${a.c||'var(--ink)'}"${a.m?` text-anchor="${a.m}"`:''}${a.b?' font-weight="700"':''}>${s}</text>`};
const X0=190,U=15,r2=v=>String(Math.round(v*100)/100);
const draw=()=>{const sh=+ss.value/100,g=+sg.value,ch=sh*g;os.textContent=ss.value+'%';og.textContent=g+' points';
let s=`<defs><marker id="arr-A9-3-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>`;
P.forEach((p,i)=>{const x=8+i*178;s+=`<rect x="${x}" y="8" width="164" height="48" rx="6" fill="var(--soft)" stroke="${i===2?'var(--c2)':'var(--line)'}" stroke-width="${i===2?2.5:1}"/>`+T(x+82,28,p[0],{m:'middle',b:1})+T(x+82,47,p[1],{m:'middle'});
if(i<3)s+=`<path d="M${x+165} 32 H${x+177}" stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A9-3-2)"/>`});
s+=T(8,88,'Weeks 5-6: what the overall number can show',{b:1,fs:14});
s+=`<rect x="${X0}" y="140" width="${2*U}" height="36" fill="var(--hi)"/>`;
s+=T(8,123,'segment gain')+T(8,163,'overall change');
s+=`<rect x="${X0}" y="106" width="${g*U}" height="24" fill="var(--c1)" fill-opacity="0.55"/>`+T(X0+g*U+8,123,g+' points');
s+=`<rect x="${X0}" y="146" width="${(ch*U).toFixed(1)}" height="24" fill="var(--c2)" fill-opacity="0.7"/>`+T(X0+Math.max(ch,2)*U+8,163,`${sh.toFixed(2)} x ${g} = ${r2(ch)} points`,{b:1});
s+=`<line x1="${X0}" y1="182" x2="${X0+30*U}" y2="182" stroke="var(--mute)"/>`;
[0,5,10,15,20,25,30].forEach(t=>{s+=`<line x1="${X0+t*U}" y1="178" x2="${X0+t*U}" y2="186" stroke="var(--mute)"/>`+T(X0+t*U,200,String(t),{m:'middle',c:'var(--mute)'})});
s+=T(X0+30*U,216,'points of recall',{m:'end',c:'var(--mute)'});
s+=`<rect x="8" y="206" width="14" height="14" fill="var(--hi)"/>`+T(28,218,'up to 2 points: inside week-to-week variation',{c:'var(--mute)'});
if(g===0)s+=T(8,250,'No gain in the segment, so the overall number has nothing to show.',{b:1,fs:14});else s+=T(8,250,ch<=2?'Inside the weekly variation: the overall number cannot show this gain. Read the segment.':'Above the weekly variation: the overall number shows it. The segment shows where it came from.',{b:1,fs:14,c:ch<=2?'var(--c2)':'var(--ink)'});
s+=T(8,276,'This cycle: 10% of traffic and a 5-point gain move overall recall from 65.0% to 65.5%.',{c:'var(--mute)'});
svg.innerHTML=s};
ss.addEventListener('input',draw);sg.addEventListener('input',draw);draw()})();
</script>
</figure>

**The rule.** Measure every stage, and pick the largest gap. Change one thing aimed at it. Read the result in the segment the change targets. Compute what that segment's gain does to the overall number before judging it.

**What goes wrong.**

- **Reading only the overall number.** The team sees overall recall move from 65.0% to 65.5%, inside the weekly variation. It drops a fix that worked for new users.
- **Skipping the measurement.** An attention layer tested in week 1 would spend the first test on a stage with a 5% margin, while new users sit at 45% recall.
- **Reporting a number that nobody measured.** The content-weight test has no CTR figure. A figure invented to complete the story would be fabricated arithmetic.

> WEAK: These two are easy to confuse: "the fix did nothing" and "the fix worked in a segment too small to move the overall number". The arithmetic separates them. New users are 10% of traffic, so a 5-point gain adds only 0.10 x 5 = 0.5 points overall. A conclusion that stops before that number is not yet supported.

> PITFALL: Confusing the content weight with MMR's alpha. The content weight, 0.25 here, is retrieval's blend weight for the content source. MMR's alpha, 0.6 here, is re-ranking's weight on relevance against similarity (See A6.3.1). They act in different stages.

**Same pattern elsewhere.** A job site ships a change aimed at new graduates, who are 5% of its users. The overall application rate rises by 1 point. Assume nothing else changed. Then the graduates' rate rose by about 1 / 0.05 = 20 points (See A7.3.2). So the readout includes the graduate segment directly. In any product, a change aimed at a small group needs that group's own line in the readout.

#### Check yourself

1. Walk through the four phases with this system's numbers. Name what is measured or changed in each phase. Why does the cycle start with retrieval and not with ranking?
2. A music app's new listeners are 15% of its traffic. A cold-start change lifts their recall by 4 points. Week-to-week variation in overall recall is 1-2 points. What does the overall number show, and how do you read the test?
3. After the content-weight test, a teammate wants to add the attention layer and also raise the content weight again, in the same A/B test. What is the problem?

<details><summary>Answers</summary>

1. Weeks 1-2: the team measures Recall@100 per segment (45% for new users, 75% for warm users, 65% overall), nDCG@10 at 0.70 and CTR at 8.5%. Retrieval for new users is the largest gap, and ranking has only a 5% margin, so the cycle starts with retrieval. Weeks 3-4: an A/B test raises the content weight from 0.25 to 0.30, because content needs no watch history. Weeks 5-6: the team reads new-user recall directly, because a 5-point gain moves the overall number by only 0.5 points. Weeks 7-8: ranking nDCG has stalled at 0.70, so the next test adds an attention layer to the ranker.
2. The overall number moves by 0.15 x 4 = 0.6 points. That is inside the 1-2 points of weekly variation, so the overall number cannot show the gain. Read the new-listener segment, where the gain is 4 points.
3. With two changes in one test, a result cannot be assigned to either change. The two act in different stages and are read in different metrics: recall per segment for the content weight, and nDCG and the online metrics for the ranker. So test one change at a time.

</details>

*Source: core A9.3 (Continuous Improvement Cycle); core A7.3 (Coverage by User Segment; Core Metrics: Recall@K); core A4.7 (Production Tuning; Blending at Runtime); core A8.5 (Update Layers by Speed: one change at a time where they interact); weakness 06 (reasoning stops one step before the deciding number); review R01 #18.*

#### What to remember

- Lesson 1: offline labels come from the old model, so always A/B test. Illustratively, Model A scores nDCG 0.75 and loses 2% CTR, and Model B scores 0.68 and gains 3%.
- Lesson 2: at equal weights, click positives get 25 times the push of engagement positives (128 against 5.12 per batch of 256). Check the task weights (2.0 / 3.3 / 50.0) before the architecture.
- Lesson 3: for new users, TTNN alone reaches 15% Recall@100 and all sources blended 45%. Treat cold start as its own problem.
- Lesson 4: no diversity label exists, so MMR uses one parameter, alpha, set by A/B test (0.6 here).
- The cycle: measure (recall 65%, nDCG 0.70, CTR 8.5%), find the largest gap (new users at 45% against 75% for warm users), test one change (content weight 0.30 against 0.25), read per segment, then move to the next bottleneck (ranker nDCG stalled at 0.70).
- A 5-point gain in a segment with 10% of traffic moves the overall number by 0.5 points, inside 1-2 points of weekly variation. So read the segment.
