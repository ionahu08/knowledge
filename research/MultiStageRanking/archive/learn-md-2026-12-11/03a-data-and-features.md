# 3 Data and features

The models of section 2 learn from logged user actions. This section turns those logs into training data. It covers the sample, the labels and their timing, the features, the biases, and a split by time.

**How this section fits.** Section 1 named the three signals the system learns from: clicks, watch time and engagement (See 1.2.1). It also showed that a good offline score does not guarantee a good online result (See 1.4). Section 2 taught how a model learns from labels (See 2). It covered the contrastive loss of retrieval and multi-task learning. This section connects the two. It answers one question: how do raw logs become training rows, without bias and without leaking the future? Module 3.1 reduces more than 100 million daily interactions to a training sample. Module 3.2 defines the labels of each stage and when each label is final. Module 3.3 describes the features of users, videos and context (See 3.3). Module 3.4 shows how position, selection and drift distort the data (See 3.4). Module 3.5 splits the data by time and removes leakage (See 3.5). Later sections build on all five modules. Retrieval trains on the click label (See 4). Ranking trains three heads on the labels of 3.2 (See 5). Evaluation needs the time split and labels that are final (See 7).

## 3.1 Raw data and sampling

Section 2 assumed that training rows already exist. This module starts one step earlier, with what production records. The logging system writes an event every time a user acts on a video. The platform produces more than 100 million interactions a day. The module first follows one event through the pipeline stages that turn it into a training row. Then it shows how the pipeline cuts the daily volume in two steps. A 10% sample keeps the log's click rate, and a second step removes most of the non-clicks. That second step is why this knowledge base quotes two click rates, 8.5% and 50%. The module comes first, because the later modules compute every label, feature and split on these rows.

**Builds on:** loss weights for the three heads (See 2.3).

### 3.1.1 Sources and pipeline

**The question.** What raw data does production record, and which stages turn it into training rows?

> EXAMPLE: What arrives from production.
>
> | Quantity | Value |
> |---|---|
> | Users | 500 million |
> | Creators | 50 million |
> | Videos (the whole library, uploaded over time) | 3 billion |
> | Interactions per day | more than 100 million |

A raw event is one record of one user acting on one video at one time. Take one impression. At 12:00 on Aug 10, User_A sees a cooking video, clicks it, watches 4 minutes and likes it. The logging system records three raw events: the click, the watch and the like. Each event records the user, the video and a timestamp.

The pipeline turns such events into training rows in six stages.

1. **Raw events.** The logging system records every click, watch and engagement action as it happens.
2. **Filter and clean.** A cleaning job removes invalid events, such as bot traffic and logging errors. A bot's clicks would otherwise become click labels that no real user produced.
3. **Feature engineering.** A feature job computes the inputs of each row: embeddings, normalized numbers and text encodings (See 3.3).
4. **Labeling.** A labeling job attaches the labels. Did the user click? Did the user watch for more than 30 seconds? Which engagement action followed (See 3.2.1)?
5. **Train, validation and test split.** A split job assigns each row to a set by its date, so no future data leaks into training (See 3.5.1).
6. **Training.** The trainer reads the training rows, and the retrieval and ranking models learn from them.

<figure class="viz" id="viz-3-1-1-pipeline">
<svg viewBox="0 0 720 252" role="img" aria-label="The six pipeline stages from raw events to training, and below them the two cuts in daily volume: a 10 percent stratified sample, then a training set with one non-click per click">
<defs><marker id="arr-3-1-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="4" y="20" font-size="14" font-weight="700" fill="var(--ink)">Stages, from a logged event to a training row</text>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="4" y="32" width="102" height="52" rx="8"/><rect x="126" y="32" width="102" height="52" rx="8"/><rect x="248" y="32" width="102" height="52" rx="8"/><rect x="370" y="32" width="102" height="52" rx="8"/><rect x="492" y="32" width="102" height="52" rx="8"/>
</g>
<rect x="614" y="32" width="102" height="52" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="55" y="54">raw</text><text x="55" y="72">events</text>
<text x="177" y="54">filter</text><text x="177" y="72">and clean</text>
<text x="299" y="54">feature</text><text x="299" y="72">engineering</text>
<text x="421" y="63">labeling</text>
<text x="543" y="54">temporal</text><text x="543" y="72">split</text>
<text x="665" y="63">training</text>
</g>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="55" y="104">clicks,</text><text x="55" y="120">watches,</text><text x="55" y="136">engagement</text>
<text x="177" y="104">remove bots</text><text x="177" y="120">and logging</text><text x="177" y="136">errors</text>
<text x="299" y="104">embeddings,</text><text x="299" y="120">normalization,</text><text x="299" y="136">text encoding</text>
<text x="421" y="104">click,</text><text x="421" y="120">watch&gt;30s,</text><text x="421" y="136">engagement type</text>
<text x="543" y="104">by date:</text><text x="543" y="120">no future data</text><text x="543" y="136">in training</text>
<text x="665" y="104">retrieval and</text><text x="665" y="120">ranking models</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-3-1-1)"><path d="M108 58 H122"/><path d="M230 58 H244"/><path d="M352 58 H366"/><path d="M474 58 H488"/><path d="M596 58 H610"/></g>
<line x1="4" y1="152" x2="716" y2="152" stroke="var(--line)"/>
<text x="4" y="176" font-size="14" font-weight="700" fill="var(--ink)">Daily volume, cut before training</text>
<g stroke="var(--line)" fill="var(--soft)"><rect x="4" y="188" width="170" height="56" rx="8"/><rect x="275" y="188" width="170" height="56" rx="8"/></g>
<rect x="546" y="188" width="170" height="56" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<g text-anchor="middle" fill="var(--ink)">
<text x="89" y="210" font-size="14" font-weight="700">full daily log</text><text x="89" y="230" font-size="13">100M+ rows, 8.5% clicked</text>
<text x="360" y="210" font-size="14" font-weight="700">stratified sample</text><text x="360" y="230" font-size="13">10M rows, 8.5% clicked</text>
<text x="631" y="210" font-size="14" font-weight="700">training set</text><text x="631" y="230" font-size="13">50% of rows clicked</text>
</g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="224" y="207">keep 10%</text><text x="224" y="236">per group</text><text x="495" y="207">1 non-click</text><text x="495" y="236">per click</text></g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-3-1-1)"><path d="M178 216 H270"/><path d="M449 216 H541"/></g>
</svg>
<figcaption>Top: the six stages that every logged event passes through. Bottom: the two cuts in daily volume. The sample keeps the click rate at 8.5%, and only the downsampling step changes it, to 50% (explained in 3.1.2).</figcaption>
</figure>

Now follow User_A's impression through the stages.

- The cleaning job keeps the three events, because a real user produced them.
- The feature job computes User_A's features and the video's features as of 12:00 on Aug 10. A feature computed later contains information from after the impression. The video's total views at the end of August is one example (See 3.5.2).
- The labeling job writes click = 1, watch>30s = 1 and engagement = like. It can write the like only after User_A has had time to act. That can take an hour or more (See 3.2.4).
- The split job reads the date. Aug 10 falls in the training period, Aug 1-25. An impression on Aug 30 would go to the test set, Aug 29-31.
- The trainer reads the row together with millions of others.

**The volume problem.** Training cannot store and process 100 million interactions every day. So the pipeline keeps a sample: 10% of each day, chosen so that the label rates stay the same. A second step then removes most of the non-clicked rows. The next topic explains both steps (See 3.1.2).

**The rule.** Every training row is one logged interaction that passed through the same stages. A cleaning job kept it as valid. Its features were computed as of its own time. Its labels were attached once they were final. Its set was chosen by its date.

**What goes wrong.** Each stage has its own failure, and later topics teach each one.

- A pipeline without the cleaning stage lets bot clicks into the click labels.
- A feature computed after the row's time puts the future into training. A total view count taken at the end of the month is one example (See 3.5.2).
- Labels written before they are final record late likes and shares as 0 (See 3.2.4).
- A random split instead of a split by date puts a user's later sessions into training (See 3.5.2).

Leakage has a measured cost. In the random-split example, the features were also computed over the whole month. AUC there is 0.92 offline and 0.65 in production (See 3.5.2).

> KEY: A training row is one logged interaction that passed four checks. It is valid, and its features are computed as of its own time. Its labels are final, and its date decides its set.

#### Check yourself

1. Follow User_A's impression from 12:00 on Aug 10 through the six stages. What does each stage do to it, and which stage has to wait the longest?
2. A music app logs 100 million plays a day, each with a user, a song and a timestamp. Which stages does its pipeline need before training, and why can it not train on every play?
3. A teammate computes each video's total views once, on Sept 1, and joins that number onto every August row. Which stage did this break, and what does an Aug 3 row now contain?

<details><summary>Answers</summary>

1. The logging system records the click, the watch and the like, each with the user, the video and the time. The cleaning job keeps them, because a real user produced them. The feature job computes the features as of 12:00 on Aug 10. The labeling job writes click = 1, watch>30s = 1 and engagement = like. The split job places the row in training, because Aug 10 falls in Aug 1-25. Then the trainer reads it. The labeling stage waits longest, because an engagement label can take an hour or more to become final.
2. The same six stages: raw events, filter and clean, feature engineering, labeling, a split by date, and training. 100 million plays a day is more than training can store and process. So the app also needs a stratified sample, as in 3.1.2.
3. It broke feature engineering, because a feature must be computed as of its row's time. Take a video that went viral on Aug 20. Its Aug 3 row now shows 5 million views instead of the 2,000 it had on Aug 3. So the feature contains each video's future popularity.

</details>

*Source: core 2.1 (Raw Data Sources; Pipeline stages; Key challenge: Scale); core 2.5 (Feedback Delay); core 2.6 (Temporal Split; Random Split); core 6.1 (Temporal Evaluation); review R01 #1.*

### 3.1.2 Stratified sampling and two click rates

**The question.** How does the pipeline cut 100 million interactions a day down to a dataset that training can handle? And why does this knowledge base quote two click rates, 8.5% and 50%?

> EXAMPLE: One day's log, and what each step keeps.
>
> | Step | What it keeps | Click rate |
> |---|---|---|
> | The full daily log | more than 100 million interactions | 8.5% |
> | Stratified sampling | 10% of every label and creator group: 10 million rows | 8.5% |
> | Negative downsampling | every clicked row, and one non-clicked row per click | 50% |

A group of rows that share a value is called a stratum. Sampling each stratum separately is called stratified sampling. Here the sampling job uses two kinds of stratum, labels and creators. Then a second job downsamples the negatives. A negative is a row whose label is 0, here a row with no click.

1. **Split by label.** The sampling job splits the day's rows into two groups: clicked and not clicked.
2. **Split by creator.** Inside each label group, the sampling job splits the rows again, by creator.
3. **Keep 10% of every group.** A fixed random seed chooses the rows. So a rerun of the job picks exactly the same rows, and the training data is reproducible.
4. **The result.** The sample has 10 million rows. Every label group kept exactly 10%, so the click rate is still 8.5%: 850,000 clicked rows and 9,150,000 others. Every creator also kept 10% of its rows, so each creator's share of the sample equals its share of the log.
5. **Downsample the negatives.** A downsampling job keeps all 850,000 clicked rows and 850,000 of the non-clicked rows. That is 0.085 / 0.915 = 9.3% of the non-clicks. The training set is now 50% clicks.

The table shows steps 1 to 4 on a small log of 20,000 rows from two creators.

| Group | Rows in the log | Rows kept (10%) |
|---|---|---|
| creator_1, clicked | 1,440 | 144 |
| creator_1, not clicked | 14,560 | 1,456 |
| creator_2, clicked | 260 | 26 |
| creator_2, not clicked | 3,740 | 374 |
| All groups | 20,000, of which 1,700 clicked (8.5%) | 2,000, of which 170 clicked (8.5%) |

Each of the four groups kept exactly 10%. So the click rate stays at 8.5%, and creator_2 keeps its 20% share of the rows. Creator_2's own click rate also stays at 6.5%.

**Why two stratifications.** Each one protects a different property of the sample.

- **By label.** The sample keeps the full log's label rates. So the downsampling step starts from the true class ratio, 8.5 clicks to 91.5 non-clicks. The share of non-clicks kept, 0.085 / 0.915 = 9.3%, is computed from that ratio. The calibration step uses the same share (See 7.5.3).
- **By creator.** The sample keeps the catalog's diversity. So the model does not overfit to the head creators, the few creators who collect most of the interactions.
- **Both at once.** The creator split runs inside each label group. The two are applied together, not as alternatives.

<figure class="viz" id="viz-3-1-2-downsample">
<div class="ctl"><label for="s312">Share of non-clicks kept</label><input type="range" id="s312" min="0" max="3" step="1" value="0"><output id="o312"></output></div>
<svg viewBox="0 0 720 300" role="img" aria-label="The training set built from 10,000 sampled impressions at the chosen share of non-clicks kept, its click rate, and what a model trained on it outputs for three videos against their real click chances"></svg>
<figcaption>Top bar: magenta for the clicks, blue for the non-clicks kept, a dashed outline for the non-clicks dropped. Move the slider to the right: the click rate rises from 8.5% to 50%, and the model's outputs grow with it, while the real click chances stay fixed.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-1-2-downsample'),svg=f.querySelector('svg'),r=f.querySelector('#s312'),o=f.querySelector('#o312');
const C=850,N=9150,W0=C/N,ws=[1,0.5,0.2,W0],names=['100%: no downsampling','50%','20%','9.3%: one non-click per click'];
const outs=[0.2,0.5,0.8],truth=outs.map(p=>W0*p/(W0*p+1-p)),vn=['Video P','Video Q','Video R'];
const pct=v=>(100*v).toFixed(1)+'%',fmt=v=>Math.round(v).toLocaleString('en-US'),S=0.06;
const draw=()=>{const k=+r.value,w=ws[k],kept=N*w,drop=N-kept,rate=C/(C+kept);
o.textContent=names[k];
let s=`<text x="10" y="20" fill="var(--ink)" font-size="14" font-weight="700">Per 10,000 impressions in the stratified sample</text>
<rect x="10" y="32" width="${C*S}" height="30" fill="var(--c2)" fill-opacity="0.75"/>
<rect x="${10+C*S}" y="32" width="${kept*S}" height="30" fill="var(--c1)" fill-opacity="0.45"/>`+
(drop>0?`<rect x="${10+C*S+kept*S}" y="32" width="${drop*S}" height="30" fill="none" stroke="var(--mute)" stroke-dasharray="4 3"/>`:'')+
`<text x="10" y="84" fill="var(--ink)" font-size="14">Kept: ${fmt(C)} clicks and ${fmt(kept)} non-clicks.${drop>0?' Dropped: '+fmt(drop)+' non-clicks.':' Nothing dropped.'}</text>
<text x="10" y="108" fill="var(--c2)" font-size="15" font-weight="700">Click rate of the training set: ${pct(rate)}</text>
<text x="10" y="140" fill="var(--ink)" font-size="14" font-weight="700">Three videos: the real click chance, and what a model trained on this set outputs</text>`;
truth.forEach((t,i)=>{const y=152+i*40,out=t/(t+w*(1-t));
s+=`<text x="10" y="${y+21}" fill="var(--ink)" font-size="14">${vn[i]}</text>
<rect x="100" y="${y}" width="${t*500}" height="14" fill="var(--mute)" fill-opacity="0.45"/><text x="${106+t*500}" y="${y+12}" fill="var(--mute)" font-size="13">real ${pct(t)}</text>
<rect x="100" y="${y+17}" width="${out*500}" height="14" fill="var(--c2)" fill-opacity="0.75"/><text x="${106+out*500}" y="${y+29}" fill="var(--ink)" font-size="13">model ${pct(out)}</text>`});
s+=`<text x="10" y="288" fill="var(--mute)" font-size="13">The order of P, Q and R is the same at every setting. Only the sizes of the outputs change.</text>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Two click rates.** The two numbers describe two different datasets, and both are correct (See 9.2.3).

| Number | Which dataset | Used for |
|---|---|---|
| 8.5% | the product: all impressions, and the stratified sample | dashboards and A/B tests, where the CTR baseline is 8.5%; the rate that calibration maps the click head back to |
| 50% | the training set after negative downsampling | the loss weights: 1 / 0.50 = 2.0 for the click head (See 2.3.4) |

The training set also has rates for the other two labels. In the training set, 50% of rows are clicked. 30% of rows are clicked and watched for more than 30 seconds. 2% of rows have an engagement action. The loss weights are the inverses of these rates: 2.0, 3.3 and 50.0.

Watch and engagement can only follow a click. So the watched rows and the engaged rows are subsets of the clicked rows. Their rates cannot exceed the click rate. 30% of all rows is 60% of the clicked rows.

**What downsampling does to predicted probabilities.** A model trained at a 50% click rate outputs probabilities calibrated to 50%, not to 8.5%. The figure shows it with three videos. Video Q has a real click chance of 8.5%, the average. A model trained on the downsampled set outputs 50% for it. Video P's 2.3% becomes 20%, and video R's 27.1% becomes 80%. The order of the three videos stays the same, so AUC and every other rank-based metric are unchanged. But the serving blend adds the head outputs as numbers. So inflated click outputs have the same effect as a larger click weight in the blend (See 5.5.2). The fix is a calibration step after the click head. It maps the outputs back to real rates before the blend. With the 9.3% share, it maps 0.50 back to 0.085 (See 7.5.3).

**The rule.** Stratified sampling keeps every label rate and every creator's share. Negative downsampling changes the click rate on purpose, from 8.5% to 50%. So every click rate must name its dataset: 8.5% for the product, 50% for the training set.

**What goes wrong.**

- A sample drawn without a fixed seed cannot be reproduced, so two training runs train on different data.
- A sample that ignores creators can lose the catalog's diversity, and the model overfits to the head creators.
- A click head used in the blend without calibration outputs 0.50 for an average video whose real chance is 0.085. No rank-based metric shows the problem.
- An evaluation set built from downsampled rows inflates precision. At one cutoff, precision reads 9.8% with all 980,000 negatives and 84.2% after the negatives are downsampled to 20,000 (See 7.4.3).

> WEAK: These two are easy to confuse: the class ratio in production, and the class ratio of a dataset after downsampling. A rule stated for one does not hold for the other. One recorded case is the rule "use PR-AUC on imbalanced data". It describes production prevalence. Keeping all positives and 1 in 50 negatives turns a 2% evaluation set into one of about 50%. So the rule's premise, a rare positive class, no longer holds, and ROC-AUC becomes the trustworthy number (See 7.4.3). The test: before using a rate, name the dataset it was measured on.

#### Check yourself

1. Walk through the click rate from the full log, through the 10% sample, to the training set. Which step changes it, and why does the step before it leave it unchanged?
2. A fraud team's log is 1% fraud. They keep every fraud case and an equal number of normal transactions, and train a model. It outputs 0.50 for an average transaction, and the team reads that as "a 50% fraud risk". What is the real rate, and which step is missing?
3. A report says the training set's watch>30s rate is 60%, while its click rate is 50%. Watching requires a click. Is the report wrong?

<details><summary>Answers</summary>

1. The full log has 8.5% clicks. The stratified sample keeps 10% of every label group, so it still has 8.5% clicks. The downsampling step keeps every click and only one non-click per click, so the training set has 50% clicks. Only downsampling changes the rate, because it treats the two label groups differently. Sampling keeps the same 10% of both.
2. The training data is 50% fraud, while the real rate is 1%. So the model outputs about 0.50 for an average transaction whose real fraud chance is 1%. The missing step is calibration on held-out data at the real rate. The team kept about 1 normal transaction in 99, a share of 0.01 / 0.99. With that share, the formula of 7.5.3 maps 0.50 back to 0.01.
3. It depends on the denominator. 60% of all training rows is impossible, because only 50% of the rows are clicked. 60% of the clicked rows is exactly the system's rate. 30% of the rows divided by 50% of the rows is 60%. So ask which rows the rate was computed over.

</details>

*Source: core 2.1 (Key challenge: Scale; Two different click rates; Note on the label rates; Two stratifications, one sample); core 1.4 (The Signal Combination Problem); core 7.1 (Two different CTR rates); core 6.1 (What These Metrics Do Not Measure: Calibration; How to calibrate a head; ROC-AUC Is Invariant to Class Balance); review R01 #9; weakness 06 (a rule applied outside its conditions).*

#### What to remember

- Production has 500 million users, 50 million creators, 3 billion videos and more than 100 million interactions a day.
- The pipeline runs raw events -> filter and clean -> feature engineering -> labeling -> temporal split -> training.
- Each training row is valid, with features computed as of its own time. Its labels are final, and its date decides its set.
- The pipeline keeps a 10% stratified sample, 10 million rows, chosen with a fixed random seed.
- Stratifying by label keeps the 8.5% click rate. Stratifying by creator, inside each label group, keeps every creator's share.
- Negative downsampling then keeps one non-click per click, so the training set is 50% clicks.
- 8.5% is the product click rate and 50% is the training-set rate. Name the dataset every time.
- A click head trained at 50% outputs probabilities that are too high, so it is calibrated before the blend (See 7.5.3).

## 3.2 Labels

Module 3.1 produced the training rows. This module asks what label each row has, and when that label can be trusted. Retrieval and ranking train on different labels. The ranker also keeps three separate labels instead of one combined label. Watch time needs a choice of unit, because raw seconds favour long videos. Then the module turns to time. A click label is final within minutes, watch time within half an hour, and engagement after an hour or more. That timing explains why the system retrains on two schedules. It also explains why watch time is the alarm between them.

**Builds on:** the three signals and why labels belong to one impression (See 1.2), how one model learns several labels (See 2.3), and InfoNCE, which trains on the click label (See 2.2).

### 3.2.1 Different labels per stage

**The question.** Which label does each stage train on, and why do retrieval and ranking use different labels?

> EXAMPLE: Two impressions, labelled for each stage.
>
> | Impression | What the user did | Retrieval label | Ranking labels: click, watch>30s, engagement |
> |---|---|---|---|
> | 1: honest cooking video | clicked, watched 4 minutes, liked | 1 | 1, 1, like |
> | 2: clickbait video | clicked, left after 6 seconds | 1 | 1, 0, none |

Retrieval gives both impressions the same label. Ranking separates them.

**Retrieval's label** is one binary click label.

1. The labeling job writes 1 if the user clicked, and 0 otherwise.
2. The two-tower model trains on the clicked pairs. Each clicked user-video pair is a positive in the InfoNCE loss (See 2.2.2).
3. Three reasons favour the click. Retrieval's goal is high recall: find the relevant candidates fast. The click is the fastest feedback. And a binary label keeps training simple.
4. The cost is noise. A clickbait video collects clicks, and its users leave. The design accepts that noise, because the ranking stage filters out low-quality clicks.

The noise is cheap at retrieval because retrieval's two mistakes cost different amounts (See 1.3.1). A clickbait video among the 100 candidates is a marginal include. The ranker's watch head gives it a low P(watch>30s), so the ranker drops it. A good video that retrieval misses is different: no later stage can add it back. So retrieval trains on a fast label, because its job is to find candidates. Ranking trains on slower labels, because its job is to score them.

**Ranking's labels.** The ranker has three heads. A head is a small output layer that predicts one label from a representation that all heads share.

1. The click head predicts is_click, a binary label. It is the interest signal.
2. The watch head predicts watch_duration > 30s, a binary label. It is the satisfaction signal.
3. The engagement head predicts the engagement type, one of four classes: none, like, share or rewatch. It uses a softmax, so its four outputs are probabilities that add up to 1. It is the high-value signal.

| Step | Input | Output |
|---|---|---|
| Shared layers | one candidate's 300 input features | 428 numbers, read by all three heads |
| Click head | the 428 numbers | 1 number: P(click) |
| Watch head | the 428 numbers | 1 number: P(watch>30s) |
| Engagement head | the 428 numbers | 4 numbers that add up to 1: P(none), P(like), P(share), P(rewatch) |

The shared layers are the DCNv2 ranker of section 5 (See 5.3).

**Reading the engagement head.** The serving blend needs one engagement number: the probability of any engagement. That number is `P(any engagement) = 1 - P(none)`.

> EXAMPLE: The engagement head outputs [P(none), P(like), P(share), P(rewatch)] = [0.6, 0.2, 0.15, 0.05].
>
> P(any engagement) = 1 - 0.6 = 0.4. The largest entry is 0.6, and it is P(none): the chance that the user does nothing.

A scorer that takes the largest entry would use 0.6 here. So it would rank higher the videos most likely to get no engagement. That is the opposite of the goal (See 5.5.1).

**The rule.** Each stage trains on the label that fits its job. Retrieval needs recall and speed. So it trains on the fast, abundant click label, and the design accepts the label's noise. Ranking must separate good candidates from clickbait. So it trains three heads that separate interest, satisfaction and high-value engagement.

**What goes wrong.** A ranker trained on clicks alone becomes a clickbait optimizer (See 1.2.1). Impression 2 gets the same click label as impression 1. And a scorer that uses the engagement head's largest entry ranks the videos with the highest P(none) first.

> PITFALL: Reading the engagement head by its largest entry. The largest entry is usually P(none), so the score is highest for videos predicted to get no engagement. Use 1 - P(none).

#### Check yourself

1. Walk through the labels of the two impressions at each stage. Which stage gives them the same label, and why does the system accept that?
2. A job site's first stage picks 100 openings out of 5 million for each candidate, and trains on "applied". Its second stage trains on "applied", "shortlisted" and "hired". Why may the first stage use the noisier label?
3. An engagement head outputs [0.85, 0.08, 0.05, 0.02]. What is P(any engagement), and what number would a scorer that takes the largest entry use?

<details><summary>Answers</summary>

1. Retrieval gives both impressions click = 1, because both were clicked. Ranking gives 1, 1, like and 1, 0, none, so it separates the honest video from the clickbait. The design accepts retrieval's noise, because a clickbait candidate is only a marginal include. The ranker scores it low and drops it. A missed good video could never be recovered.
2. The first stage's job is recall: find the openings worth scoring. A weak opening in its list costs little, because the second stage scores it with richer labels and drops it. An opening that the first stage misses never reaches the second stage. "Applied" is also the fastest and most abundant of the three labels.
3. P(any engagement) = 1 - 0.85 = 0.15. The largest entry is P(none) = 0.85. So that scorer would use 0.85, the chance that the user does nothing.

</details>

*Source: core 2.4 (Why Different Labels Per Stage); core 4.1 (Three Engagement Signals); core 4.5 (architecture diagram; composite score: use 1 - P(none)); core 1.1 (Why Three Stages); qa Q4.*

### 3.2.2 Multi-task heads vs composite label

**The question.** The three labels could be combined into one label before training. Why does the system keep three separate heads instead?

> EXAMPLE: Five impressions.
>
> | Row | What the user did | Composite label | Click | Watch>30s | Engagement |
> |---|---|---|---|---|---|
> | A | clicked, watched 240 s, liked | 1 | 1 | 1 | like |
> | B | clicked, watched 6 s | 0 | 1 | 0 | none |
> | C | did not click | 0 | 0 | 0 | none |
> | D | clicked, watched 45 s | 1 | 1 | 1 | none |
> | E | clicked, watched 20 s, shared | 1 | 1 | 0 | share |

**The composite label.** A composite label combines the signals into one bit before training. The rule puts domain knowledge into the label: the team's definition of a good recommendation.

```
positive = (click AND watch>30s) OR engagement
negative = every other row
```

One binary head then trains with one loss: `L = BCE(logits, label)`. Here is the rule applied to the five rows.

1. Row A clicked and watched 240 seconds, so the first part holds. Positive.
2. Row B clicked but watched only 6 seconds, and has no engagement. Negative.
3. Row C did not click. Negative.
4. Row D clicked and watched 45 seconds. Positive.
5. Row E watched only 20 seconds, but it shared the video, so the OR part holds. Positive.

Five different outcomes become two labels. A, D and E share the label 1, although only A has all three signals. B and C share the label 0, although B is a click and C is not. Row B is the clickbait pattern: a click followed by an exit. The composite label has no value for "clicked but did not watch".

**The multi-task alternative.** The multi-task model keeps the three labels of 3.2.1 as three heads. Its loss adds the three head losses with weights:

```
L = w_ctr x L_ctr + w_watch x L_watch + w_eng x L_eng
```

In this system the weights are 2.0, 3.3 and 50.0 (See 2.3.4). Every row keeps its own three labels. So the five rows stay five different cases in training.

<figure class="viz" id="viz-3-2-2-labels">
<svg viewBox="0 0 720 252" role="img" aria-label="Rows A to E grouped by the composite label into two groups, and the same rows with their three head labels, five different label sets">
<text x="4" y="20" font-size="14" font-weight="700" fill="var(--ink)">Composite label: one bit per row</text>
<text x="372" y="20" font-size="14" font-weight="700" fill="var(--ink)">Three heads: three labels per row</text>
<line x1="352" y1="6" x2="352" y2="246" stroke="var(--line)"/>
<rect x="4" y="32" width="332" height="88" rx="8" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/>
<rect x="4" y="132" width="332" height="88" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<g font-size="13" fill="var(--ink)"><text x="14" y="52">label 1</text><text x="14" y="152">label 0</text></g>
<g stroke="var(--line)" fill="var(--panel)">
<rect x="70" y="58" width="80" height="50" rx="6"/><rect x="160" y="58" width="80" height="50" rx="6"/><rect x="250" y="58" width="80" height="50" rx="6"/>
<rect x="160" y="158" width="80" height="50" rx="6"/>
</g>
<rect x="70" y="158" width="80" height="50" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<g text-anchor="middle" fill="var(--ink)">
<text x="110" y="79" font-size="15" font-weight="700">A</text><text x="110" y="98" font-size="13">240 s, like</text>
<text x="200" y="79" font-size="15" font-weight="700">D</text><text x="200" y="98" font-size="13">45 s</text>
<text x="290" y="79" font-size="15" font-weight="700">E</text><text x="290" y="98" font-size="13">20 s, share</text>
<text x="110" y="179" font-size="15" font-weight="700">B</text><text x="110" y="198" font-size="13">6 s</text>
<text x="200" y="179" font-size="15" font-weight="700">C</text><text x="200" y="198" font-size="13">no click</text>
</g>
<text x="4" y="242" font-size="13" fill="var(--mute)">5 different outcomes, 2 labels</text>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="384" y="48">row</text><text x="470" y="48">click</text><text x="565" y="48">watch&gt;30s</text><text x="665" y="48">engagement</text></g>
<rect x="364" y="94" width="352" height="28" rx="5" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="384" y="84" font-weight="700">A</text><text x="470" y="84">1</text><text x="565" y="84">1</text><text x="665" y="84">like</text>
<text x="384" y="113" font-weight="700">B</text><text x="470" y="113">1</text><text x="565" y="113">0</text><text x="665" y="113">none</text>
<text x="384" y="142" font-weight="700">C</text><text x="470" y="142">0</text><text x="565" y="142">0</text><text x="665" y="142">none</text>
<text x="384" y="171" font-weight="700">D</text><text x="470" y="171">1</text><text x="565" y="171">1</text><text x="665" y="171">none</text>
<text x="384" y="200" font-weight="700">E</text><text x="470" y="200">1</text><text x="565" y="200">0</text><text x="665" y="200">share</text>
</g>
<text x="372" y="242" font-size="13" fill="var(--mute)">5 different outcomes, 5 different label sets</text>
</svg>
<figcaption>Left: the composite rule puts A, D and E in one group and B and C in the other. Right: the three heads give every row its own labels. Row B, a click followed by an exit after 6 seconds, ends up in the same group as row C, which has no click.</figcaption>
</figure>

**What the composite label costs.** It has four costs.

1. **Information.** Three signals become one bit, as rows A to E show.
2. **Flexibility.** The rule is fixed when the labels are written. Suppose the team decides that engagement now matters more than watch time. The multi-task system changes a serving blend weight. That is a configuration change, and it can be A/B tested the same day (See 5.5.3). The composite system must write new labels for every row and retrain.
3. **Monitoring.** The composite model reports one number. The multi-task model reports a metric per head, so a conflict between signals shows early. CTR going up while watch time per click goes down is the clickbait signal (See 3.2.6). The composite model cannot show which signal failed.
4. **Relationships between tasks.** The multi-task model learns how the signals relate. For example, click and watch time share an interest signal, so learning one helps the other (See 2.3.2). The composite model trains only on their combination.

The composite label has real advantages. It is simpler: one loss, one head, no loss weights to tune. And its rule states the team's definition of a good recommendation explicitly.

| | Multi-task heads | Composite label |
|---|---|---|
| Information | keeps all three signals | one bit per row |
| Changing priorities | change a serving blend weight | relabel every row and retrain |
| Debugging | a metric per head | one number |
| Complexity | three loss weights to tune | one loss, no weights |
| Fits | ranking on several signals | a simple binary decision |

**The rule.** The production choice is multi-task heads, because they keep every signal visible and every weight adjustable (See 2.3.1). A composite label fits a simple binary decision, where one bit is the whole question.

**What goes wrong.** A composite model reports one number for all three signals. Suppose clicks rise while watching falls. The composite metric changes, but it does not show which signal changed. The multi-task model shows the click head's metric rising and the watch head's metric falling. That is the clickbait pattern.

> FIXED: Older notes wrote the composite rule as "click AND watch>30%". The threshold is 30 seconds of watching, the same threshold as the watch head.

#### Check yourself

1. Apply the composite rule to rows A to E. Which rows share a label, and what does each shared label fail to record?
2. A news app trains one label: positive = (opened AND read to the end) OR shared. Opens rise, and reading to the end falls. What can the team see with this label, and what would three heads show?
3. The team decides that engagement matters more than watch time. What must change in each design?

<details><summary>Answers</summary>

1. A, D and E get 1, and B and C get 0. The 1 does not record that only A has all three signals: D has no engagement, and E watched only 20 seconds. The 0 does not record that B clicked and left after 6 seconds, while C never clicked. So the clickbait pattern in B gets the same label as no interest at all.
2. With one label, the team sees one rate change, and it cannot tell which part changed. With three heads, the open metric rises while the read-to-the-end metric falls. That is the clickbait pattern of 3.2.6, visible as soon as it starts.
3. In the multi-task design, the team raises the serving blend weight of the engagement head. That is a configuration change, A/B tested without retraining. In the composite design, the label rule itself must change, so every row is relabelled and the model is retrained.

</details>

*Source: core 2.4 (Why multi-task instead of composite; Multi-Task vs Composite Labels); core 1.4 (The Signal Combination Problem; Trade-off: MTL vs Composite Label); core 4.1 (Approaches to Combining Signals); qa Q7, Q31, Q69.*

### 3.2.3 Watch time: raw duration vs completion rate

**The question.** Long videos collect more seconds of watching. How should watch time be measured so that long videos do not win by default?

> EXAMPLE: Two viewers, equally satisfied.
>
> | Video | Length | Watched | Raw duration | Completion rate |
> |---|---|---|---|---|
> | A | 30 s | 25 s | 25 s | 83% |
> | B | 10 min (600 s) | 8 min 20 s | 500 s | 83% |

The two measures turn the same logged seconds into different numbers.

1. The logging system records how many seconds each viewer watched: 25 for A and 500 for B.
2. Raw duration uses those seconds as they are. By raw duration, B wins by 20x, because 500 / 25 = 20.
3. Completion rate divides the seconds by the video's length: 25 / 30 = 83% and 500 / 600 = 83%. By completion rate, A and B are equal.

Both viewers watched five sixths of their video. Raw duration still rates B 20 times higher. That gap is the length bias: a long video collects more seconds at the same satisfaction. The figure keeps the viewer's behaviour fixed at 83% and changes only the video's length.

<figure class="viz" id="viz-3-2-3-length">
<div class="ctl"><label for="s323">Video length</label><input type="range" id="s323" min="0" max="4" step="1" value="0"><output id="o323"></output></div>
<svg viewBox="0 0 720 226" role="img" aria-label="Raw seconds watched, completion rate and the watch over 30 seconds label for a viewer who watches five sixths of a video of the chosen length"></svg>
<figcaption>The viewer always watches five sixths (83%) of the video. Raw seconds grow with the video's length, the completion rate stays at 83%, and the watch&gt;30s label changes at the 30-second line.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-2-3-length'),svg=f.querySelector('svg'),r=f.querySelector('#s323'),o=f.querySelector('#o323');
const L=[30,60,120,300,600],names=['30 seconds','1 minute','2 minutes','5 minutes','10 minutes'],adj=['30-second','1-minute','2-minute','5-minute','10-minute'],X0=170,PX=500/600;
const draw=()=>{const k=+r.value,len=L[k],sec=len*5/6,comp=sec/len,lab=sec>30?1:0,ratio=sec/25;
o.textContent=names[k];
svg.innerHTML=`<text x="8" y="22" fill="var(--ink)" font-size="15">A ${adj[k]} video. The viewer watches ${Math.round(sec)} seconds of it.</text>
<text x="8" y="66" fill="var(--ink)" font-size="14">raw seconds</text>
<rect x="${X0}" y="50" width="${sec*PX}" height="22" rx="3" fill="var(--c3)" fill-opacity="0.6"/>
<text x="${Math.max(X0+sec*PX,X0+30*PX)+10}" y="66" fill="var(--ink)" font-size="14">${Math.round(sec)} s</text>
<line x1="${X0+30*PX}" y1="42" x2="${X0+30*PX}" y2="80" stroke="var(--c2)" stroke-width="2" stroke-dasharray="4 3"/>
<text x="${X0+30*PX+6}" y="96" fill="var(--c2)" font-size="13">30-second threshold</text>
<text x="8" y="134" fill="var(--ink)" font-size="14">completion rate</text>
<rect x="${X0}" y="118" width="${comp*500}" height="22" rx="3" fill="var(--c4)" fill-opacity="0.6"/>
<text x="${X0+comp*500+8}" y="134" fill="var(--ink)" font-size="14">${Math.round(comp*100)}%</text>
<text x="8" y="176" fill="var(--ink)" font-size="14">watch&gt;30s label</text>
<text x="${X0}" y="176" fill="${lab?'var(--c4)':'var(--mute)'}" font-size="15" font-weight="700">${lab}</text>
<text x="8" y="212" fill="var(--mute)" font-size="14">Raw seconds: ${ratio}x the 25 s of the 30-second video. Completion rate: the same 83%.</text>`};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

The two measures answer two different questions.

- **Raw duration** measures time spent: how much time did the user invest? It measures the time invested, and it favours long videos.
- **Completion rate** measures satisfaction relative to the video's length: was the user satisfied with this video? 83% of a 30-second video and 83% of a 10-minute video both indicate high satisfaction. It has the opposite bias: short videos are easier to finish. A viewer who leaves after 15 seconds gives A 15 / 30 = 50% and B 15 / 600 = 2.5%. So the same 15 seconds favour A by 20x.

> FIXED: Older notes said completion rate measures satisfaction whatever the video's length, and called it the better signal in principle. It is not length-neutral. A short video is easier to finish, so completion rate favours short videos, as raw seconds favour long ones.

**What this system trains.** The ranker's watch head predicts watch_duration > 30s, a binary label (See 3.2.1). Completion rate is tracked as a monitoring metric, not as a training label. Raw seconds favour long videos, and completion rate favours short ones. The fixed 30-second threshold is simpler, and it is what shipped.

The threshold still reads seconds. In the example, viewer A watched 25 seconds, so A's watch>30s label is 0. Viewer B's label is 1. Completion rate gives both viewers 83%.

A head that predicts raw seconds would also need a different loss. Seconds have no upper limit, so the head would need a regression loss such as MSE. In one batch example, the MSE on raw seconds is 156, while the click and engagement losses are 0.312 and 0.489. The weighted watch term is then 94% of the total loss (See 5.4.4).

**The rule.** Before training on a satisfaction measure, check how it changes with the video's length. Raw seconds grow with length. So a model trained to maximize raw seconds favours long videos, whatever the viewers thought of them. Completion rate has the opposite problem. For the same seconds watched, it shrinks as the video gets longer, so it favours short videos.

**What goes wrong.** A model trained on raw duration predicts 500 seconds for video B and 25 for video A. So it ranks B far above A, although both viewers were equally satisfied. Across the catalog, short videos lose ranking positions to long ones at the same satisfaction.

> PITFALL: Comparing raw watch seconds across videos of different lengths. 500 seconds against 25 seconds looks like a 20x difference in satisfaction. Both viewers watched 83% of their video.

#### Check yourself

1. Walk through raw duration and completion rate for videos A and B. Which video does each measure favour, by how much, and what is each viewer's watch>30s label?
2. A podcast app ranks episodes by minutes listened. A 20-minute episode and a 2-hour episode are each played 75% of the way. What does each measure say about them?
3. A viewer watches all of a 25-second video. What is the completion rate, and what is the watch>30s label?

<details><summary>Answers</summary>

1. Raw duration is 25 seconds for A and 500 for B, so it favours B by 20x. Completion rate is 25 / 30 = 83% for A and 500 / 600 = 83% for B, so it rates them equal. A's watch>30s label is 0, because 25 seconds is under the threshold. B's label is 1.
2. The listening times are 15 minutes and 90 minutes. So raw duration favours the long episode by 6x. Completion rate is 75% for both, so it rates them equal. Raw duration has the same length bias here as for videos.
3. The completion rate is 100%. The watch>30s label is 0, because one full view lasts 25 seconds. The threshold reads seconds, so this full view gets the same label as a 25-second exit from a 10-minute video. Completion rate distinguishes the two: 100% against about 4%.

</details>

*Source: core 2.4 (Watch Time Metric and Normalization); core 4.1 (Three Engagement Signals: Signal 2); core 4.7 (If watch time were predicted in seconds); qa Q5; review R02 #24.*

### 3.2.4 Feedback delay

**The question.** The three labels of one impression do not arrive together. Why do they arrive at different speeds, and what goes wrong when training reads them too early?

A label is final only after the user has had time to act. The three actions take different amounts of time, so the three labels become final at different times.

> EXAMPLE: One video, shown at 12:00.
>
> | Label | When the user acts | When the label is final | Why |
> |---|---|---|---|
> | Click | about 12:00:05 | about 12:05 | the tap takes seconds; the pipeline then waits about 5 minutes before it treats click labels as collected |
> | Watch>30s | while watching | a 1 once 30 seconds are watched; watch time overall 12:05 to 12:30 | a 0 is known only when watching stops short of 30 seconds; watch time takes 5-30 minutes to observe |
> | Like, share or rewatch | often after watching, sometimes much later | 13:00 or later | people share after finishing, come back later, or rewatch the next day |

The 5-minute wait for clicks is called the attribution window: the time the pipeline allows for a click on an impression.

**Why a 0 is the risky label.** The mechanism has five steps.

1. A 1 is final the moment the action happens. The like label becomes 1 when the user likes the video, and it stays 1. The watch label becomes 1 once 30 seconds have been watched, and it stays 1.
2. A 0 is final only after the action window closes. At 12:10, a video with no like yet does not have a real 0. The user may like it at 12:40.
3. A training job that reads the 12:00 impressions at 12:10 writes every missing action as 0.
4. So late positives enter training as 0. They are false negatives: rows labelled negative whose true label is positive.
5. The clicks are final by 12:10, so the click labels are correct. Many likes and shares have not happened yet, so the engagement labels are too low. The model learns that engagement is rarer than it is.

The figure follows four viewers of one video and lets you choose when the training job reads their labels.

<figure class="viz" id="viz-3-2-4-wait">
<div class="ctl"><button type="button" data-t="5">12:05</button><button type="button" data-t="10">12:10</button><button type="button" data-t="30">12:30</button><button type="button" data-t="60">13:00</button><button type="button" data-t="1440">next day 12:00</button></div>
<svg viewBox="0 0 720 326" role="img" aria-label="Four viewers of a video shown at 12:00, and the labels a training job records for them at the chosen time, with false zeros marked"></svg>
<figcaption>Illustration: four viewers of one video shown at 12:00. Magenta: a 0 that will later become a positive. Dashed outline: a 0 whose action window is still open, so it may still change. Solid outline: a final label.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-2-4-wait'),svg=f.querySelector('svg');
const rows=[['V1','clicks at 5 s, watches 6 min, likes at 6 min',[[1,0.1],[1,6],['like',6]]],
['V2','clicks at 3 s, watches 25 min, shares 2 hours later',[[1,0.1],[1,25],['share',120]]],
['V3','clicks at 6 s, leaves after 6 s of watching',[[1,0.1],[0,0.2],['none',1440]]],
['V4','does not click',[[0,5],[0,5],['none',5]]]];
const cols=[['click','about 5 min',470],['watch&gt;30s','5-30 min',570],['engagement','1 hour or more',670]];
const zero=[0,0,'none'],pos=v=>v!==0&&v!=='none';
const when={5:'12:05, 5 minutes later',10:'12:10, 10 minutes later',30:'12:30, 30 minutes later',60:'13:00, 1 hour later',1440:'12:00 the next day, 24 hours later'};
const draw=T=>{let s=`<text x="8" y="22" fill="var(--ink)" font-size="15">A training job reads the 12:00 impressions at ${when[T]}.</text>`;
cols.forEach(c=>{s+=`<text x="${c[2]}" y="50" text-anchor="middle" fill="var(--ink)" font-size="14" font-weight="700">${c[0]}</text><text x="${c[2]}" y="68" text-anchor="middle" fill="var(--mute)" font-size="13">${c[1]}</text>`});
let fz=0,eng=0,wat=0;
rows.forEach((r,i)=>{const y=102+i*50;
s+=`<text x="8" y="${y}" fill="var(--ink)" font-size="14" font-weight="700">${r[0]}</text><text x="40" y="${y}" fill="var(--ink)" font-size="13">${r[1]}</text>`;
r[2].forEach((c,j)=>{const v=c[0],x=cols[j][2],known=c[1]<=T;
const st=known?'final':pos(v)?'false':'open',shown=st==='false'?zero[j]:v;
if(st==='false')fz++;if(j===1&&pos(shown))wat++;if(j===2&&pos(shown))eng++;
const fill=st==='false'?'var(--c2)':'var(--soft)',fo=st==='false'?0.2:1,stroke=st==='false'?'var(--c2)':st==='open'?'var(--mute)':'var(--line)',dash=st==='open'?' stroke-dasharray="4 3"':'';
s+=`<rect x="${x-42}" y="${y-20}" width="84" height="29" rx="5" fill="${fill}" fill-opacity="${fo}" stroke="${stroke}"${dash}/><text x="${x}" y="${y}" text-anchor="middle" fill="var(--ink)" font-size="14">${shown}</text>`;
if(st==='false')s+=`<text x="${x}" y="${y+23}" text-anchor="middle" fill="var(--c2)" font-size="13">later: ${v}</text>`})});
s+=`<text x="8" y="294" fill="var(--ink)" font-size="14">Recorded positives: watch&gt;30s on ${wat} of 4 rows, engagement on ${eng} of 4. Final counts: 2 and 2.</text>
<text x="8" y="318" fill="${fz?'var(--c2)':'var(--ink)'}" font-size="14">False 0s in this read: ${fz}.</text>`;
svg.innerHTML=s;
f.querySelectorAll('button').forEach(b=>{const on=+b.dataset.t===T;b.setAttribute('aria-pressed',String(on));b.style.borderColor=on?'var(--c2)':'';b.style.color=on?'var(--c2)':''})};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.t)));draw(5)})();
</script>
</figure>

Read the figure at three times.

- **12:05.** The click labels are final. V1 and V2 are still watching, so their watch and engagement labels are written as 0. All four of those zeros will later become positives.
- **12:30.** Both viewers have stopped watching, so the watch labels are final. Only V2's share is still missing. It comes 2 hours after the impression.
- **The next day at 12:00.** Every window has closed, so every label is final. Engagement is positive on 2 of the 4 rows. A job that read the log at 12:10 or 13:00 recorded only 1 of 4.

**The rule.** A label is final only after the user has had time to act. A 1 is final when the action happens, and a 0 only when the action window closes. Training or evaluating before the window closes turns late positives into false 0s.

**What follows from it.** Two design choices of this system come from this rule.

1. **Online training uses clicks only.** Click labels are final after about 5 minutes, so a frequent retrain can trust them. The watch and engagement labels are not final yet (See 3.2.5).
2. **Evaluation leaves a gap between the end of training and the start of the test period.** A "watched to completion" label can take 24 hours to become final. A test period that starts the instant training ends reads labels that are still settling (See 7.6.3).

**What goes wrong.** A model retrained on recent impressions with all three labels learns from false 0s. It underestimates engagement, because the late likes and shares are missing from its labels. An offline test set exported before its labels are final makes the same error in the measurement.

> FIXED: Older notes gave the click label three different timings. One file said "seconds", and another said "5 minutes". A third said the online retrain waits 1 hour for click labels. The first two describe different moments of the same label. The tap happens seconds after the impression, and the pipeline treats click labels as collected after about 5 minutes. The online retrain waits those 5 minutes, not an hour.

**Same pattern elsewhere.** An online store trains on the label "purchased and not returned". Purchases happen within 7 days of the impression, and returns within 30 days of the purchase. A nightly job that trains on yesterday's impressions gets mostly false 0s, because most purchases have not happened yet. Some of its 1s will also be returned later. So the store trains the full label only on impressions older than 37 days. It uses a faster signal, such as add-to-cart, for frequent training (See 1.2.1).

#### Check yourself

1. A video is shown at 12:00. Walk through when each of its three labels becomes final. Why can a training job at 12:10 trust a click 0 but not an engagement 0?
2. A loan model labels a loan "defaulted" after 90 days of missed payments. The team retrains every night on loans issued in the past week. What default rate do those rows show, and what would you change?
3. An offline test set is exported with its last day's rows included, before their engagement labels are final. What happens to the measured engagement rate, and how do you fix the export?

<details><summary>Answers</summary>

1. The click label is final at about 12:05. The tap comes within seconds, and the pipeline collects click labels after about 5 minutes. The watch>30s label is final when watching stops, between 12:05 and 12:30. Engagement takes an hour or more. At 12:10 the click window has closed, so a click 0 is final. The engagement window is still open, so an engagement 0 may still become a like or a share.
2. No loan issued in the past week can have 90 days of missed payments. So every one of those rows is labelled "not defaulted", and the rows show a default rate of zero. All the future defaults among them are false 0s. Train the default label only on loans older than 90 days. For frequent retraining, use a signal that is known sooner.
3. Late positives in those rows are recorded as 0. So the measured engagement rate is too low, and the model looks worse on those rows than it is. Drop the rows whose label window has not closed, or leave a gap before the export time.

</details>

*Source: core 2.5 (Feedback Delay); core 2.4 (Feedback Delay and Online Training); core 4.1 (Three Engagement Signals: Signal 1); core 6.1 (Temporal Evaluation: leave a gap where labels are delayed); qa Q38; review R01 #15, R02 #10.*

### 3.2.5 Online and offline retraining

**The question.** The system retrains on two schedules. Why two, and what does each one buy?

Two schedules exist because one run cannot have both fresh data and complete labels. Labels arrive at different speeds (See 3.2.4). So a run either trains on fresh data with incomplete labels, or waits for complete labels and trains on older data. This system does both.

> EXAMPLE: The two runs side by side.
>
> | | Online retrain | Offline retrain |
> |---|---|---|
> | How often | every 6-12 hours | weekly |
> | Data | the latest batch of logs, for example the last 6 hours | a full window of logs |
> | Label wait | about 5 minutes, for the clicks | about 24 hours, for all labels |
> | Labels | clicks only | click, watch>30s and engagement |
> | Buys | freshness: viral videos, creator momentum | quality: all three signals, and a correction of drift |
> | Costs | drifts toward clickbait | misses everything between runs |

**Which model.** The online runs retrain the retrieval model. The weekly run retrains both models: the retrieval model, and the ranker, which retrains only then (See 8.5.1).

**The word "online".** Online training in this system means a frequent batch retrain on the latest logs. The model is not updated on every event, and no user request waits for the training. Serving uses the most recently trained model. Online evaluation and online feature computation are different. Both run in the live request path, with a user waiting (See 7.1.1).

**One week, step by step.**

1. On Sunday, the offline job trains on a full window of logs. It waited about 24 hours, so every label is final. The model learns clicks, watch time and engagement together.
2. Every 6 hours, the online job collects the latest 6-hour batch. It waits about 5 minutes for the click labels and retrains on clicks only. At 6-hour spacing that is 28 runs in a week, and at 12-hour spacing 14 runs.
3. Click-only runs are useful between offline runs, because clicks and early watch time correlate closely.
4. Between runs, a monitoring job measures watch time and engagement separately. A drop means the model is drifting toward clicks (See 3.2.6).
5. On the next Sunday, the offline job retrains on complete labels again. That run corrects the drift that accumulated during the week, and it resets the baseline for the next week.

<figure class="viz" id="viz-3-2-5-week">
<svg viewBox="0 0 720 250" role="img" aria-label="One week of retraining: an online retrain every 6 hours on clicks only, a weekly offline retrain on complete labels, and a video that goes viral on Tuesday">
<text x="4" y="20" font-size="14" font-weight="700" fill="var(--ink)">One week of retraining</text>
<text x="327" y="46" font-size="13" fill="var(--c2)">Tuesday: a video goes viral</text>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="4" y="81">online</text><text x="4" y="139">offline</text></g>
<g fill="var(--c1)"><circle cx="112" cy="76" r="4"/> <circle cx="134" cy="76" r="4"/> <circle cx="156" cy="76" r="4"/> <circle cx="178" cy="76" r="4"/> <circle cx="200" cy="76" r="4"/> <circle cx="222" cy="76" r="4"/> <circle cx="244" cy="76" r="4"/> <circle cx="266" cy="76" r="4"/> <circle cx="288" cy="76" r="4"/> <circle cx="310" cy="76" r="4"/> <circle cx="354" cy="76" r="4"/> <circle cx="376" cy="76" r="4"/> <circle cx="398" cy="76" r="4"/> <circle cx="420" cy="76" r="4"/> <circle cx="442" cy="76" r="4"/> <circle cx="464" cy="76" r="4"/> <circle cx="486" cy="76" r="4"/> <circle cx="508" cy="76" r="4"/> <circle cx="530" cy="76" r="4"/> <circle cx="552" cy="76" r="4"/> <circle cx="574" cy="76" r="4"/> <circle cx="596" cy="76" r="4"/> <circle cx="618" cy="76" r="4"/> <circle cx="640" cy="76" r="4"/> <circle cx="662" cy="76" r="4"/> <circle cx="684" cy="76" r="4"/> <circle cx="706" cy="76" r="4"/></g>
<circle cx="332" cy="76" r="7" fill="var(--c2)"/>
<rect x="84" y="128" width="12" height="12" fill="var(--c4)" stroke="var(--c4)"/>
<text x="104" y="139" font-size="13" fill="var(--mute)">this Sunday's run</text>
<text x="692" y="139" font-size="13" fill="var(--mute)" text-anchor="end">next Sunday's run: the first to see the viral video</text>
<rect x="700" y="128" width="12" height="12" fill="var(--c4)" stroke="var(--c2)" stroke-width="3"/>
<line x1="321" y1="54" x2="321" y2="164" stroke="var(--c2)" stroke-width="2" stroke-dasharray="5 4"/>
<line x1="90" y1="164" x2="706" y2="164" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="90" y1="160" x2="90" y2="168"/><line x1="178" y1="160" x2="178" y2="168"/><line x1="266" y1="160" x2="266" y2="168"/><line x1="354" y1="160" x2="354" y2="168"/><line x1="442" y1="160" x2="442" y2="168"/><line x1="530" y1="160" x2="530" y2="168"/><line x1="618" y1="160" x2="618" y2="168"/><line x1="706" y1="160" x2="706" y2="168"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="134" y="184">Sun</text><text x="222" y="184">Mon</text><text x="310" y="184">Tue</text><text x="398" y="184">Wed</text><text x="486" y="184">Thu</text><text x="574" y="184">Fri</text><text x="662" y="184">Sat</text></g>
<circle cx="10" cy="210" r="4" fill="var(--c1)"/>
<text x="22" y="214" font-size="13" fill="var(--ink)">online: every 6-12 hours, the latest logs, clicks only, about 5 minutes of label wait</text>
<rect x="4" y="228" width="12" height="12" fill="var(--c4)" stroke="var(--c4)"/>
<text x="22" y="238" font-size="13" fill="var(--ink)">offline: weekly, a full window, click + watch&gt;30s + engagement, about 24 hours of label wait</text>
</svg>
<figcaption>Blue dots: online retrains every 6 hours, 28 in the week, each on the latest logs with clicks only. Green squares: the weekly offline retrains on complete labels. Magenta: a video goes viral on Tuesday. The next online run trains on it within hours. A model trained only offline first trains on it at the next Sunday's run, on the right.</figcaption>
</figure>

**Why each run alone fails.**

- **Online alone drifts toward clickbait.** Its labels record only who clicked. Nothing in a click label records that the user left after 6 seconds. So each run ranks videos that are clicked and then left a little higher.
- **Running the online job more often does not fix that drift.** The cause is the click-only label, not stale data. More frequent runs on the same incomplete labels drift faster.
- **Offline alone misses trends.** A video that goes viral on Tuesday is invisible to a model last trained on Sunday.

**The rule.** The two runs fix two different problems. The online run fixes staleness: the world has changed since the last run. The offline run fixes incompleteness: the online runs trained on only one of the three signals. Neither run fixes the other's problem. So the system runs both, and it monitors watch time between them. Section 8 gives each stage's own retraining schedule (See 8.5.1).

**What goes wrong.** A team that keeps only the online run ships a model that drifts toward clickbait. No run on complete labels corrects the drift. A team that keeps only the weekly run serves a model that has never trained on this week's viral videos.

> PITFALL: Reading "online training" as a model that updates on every click while users wait. Here it is a batch retrain every 6-12 hours. No request waits for it, and serving uses the most recently trained model.

**Same pattern elsewhere.** The online store of 3.2.4 runs the same two schedules. It retrains often on a fast signal, such as add-to-cart, to stay fresh. It trains the full label, purchased and not returned, only on impressions older than 37 days. By then that label is final.

#### Check yourself

1. A video goes viral on Tuesday. Walk through when the online model and the offline model first learn from it, and which labels each run uses.
2. A news app records opens within seconds, "read to the end" within 10 minutes, and subscriptions within days. Design its two retraining schedules. What does each one buy, and what does each one cost?
3. A teammate wants to run the online retrain every hour instead of every 6 hours, to stop the drift toward clickbait. What happens?

<details><summary>Answers</summary>

1. The next online run collects the latest batch of logs. It waits about 5 minutes for the click labels, then retrains on clicks. So the online model learns from the video within hours. The offline model last trained on Sunday has never trained on the video. It learns from it at the next weekly run, with all three labels final.
2. A frequent run trains on opens, the fast label. It buys freshness: a story that breaks today reaches the model the same day. It costs drift toward headlines that are opened and not read. An infrequent run waits until the subscription labels are final and trains on all three labels. It buys quality and corrects the drift. It costs everything that happens between its runs. Between runs, alarm when opens rise while reading to the end falls.
3. The drift gets faster, not slower. Its cause is the click-only label. So each extra run on the same labels ranks clickbait a little higher again. The fix is the weekly run on complete labels, with watch time as the alarm between runs.

</details>

*Source: core 2.4 (Feedback Delay and Online Training); core 2.5 (Feedback Delay); core 6.1 (Terminology: Offline, Online, Production); core 6.6 (Retraining Schedule); core 3.3 (Retraining and Rebuild Cadence); qa Q38, Q43 (online training and retrain scheduling); review R01 #2, R01 #15, R02 #10.*

### 3.2.6 Watch time is the clickbait alarm

**The question.** The online retrains use clicks only, so the model can drift toward clickbait between the weekly runs. Which metric detects that drift, and why not the click rate?

Watch time detects it. The click rate cannot, because clickbait drift makes the click rate go up.

Section 1 showed why a click-only model drifts (See 1.2.1). An honest video gets 5 clicks per 100 shown and 4 minutes per click: 1,200 seconds watched. A clickbait video gets 20 clicks and 6 seconds per click: 120 seconds watched. A click-only model's labels show 20 clicks against 5, so the model ranks the clickbait higher. Every online retrain ranks clickbait a little higher.

> EXAMPLE: The same feed, measured on a Monday and again after two weeks of click-only retrains.
>
> | | Shown | Clicked | Click rate | Average watch per click |
> |---|---|---|---|---|
> | Monday | 100 | 8 | 8% | 195 s |
> | Two weeks later | 100 | 11 | 11% | 150 s |
> | Change | | | up 37.5% | down 23.1% |

Take the three signals in turn.

1. **The click rate is useless as an alarm.** The click is the training signal, and clickbait drift makes it go up. So the click rate rises during the failure. In the example it rose from 8% to 11%.
2. **Watch time is the alarm.** It changes in the opposite direction: users click and then leave, so watch time per click falls. In the example it fell from 195 to 150 seconds.
3. **Engagement confirms.** It changes in the same direction as watch time. But it occurs on only 2-5% of views, so it changes too slowly to raise an alarm quickly. It confirms an alarm, and it does not raise one.

**Alarm on the divergence.** Each metric alone is ambiguous. Watch time can fall for reasons unrelated to the model. A holiday, a trend toward short videos, or a different mix of users can lower it. Clicks can rise because the model really improved. Only clicks rising while watch time per click falls identifies clickbait drift.

| Clicks | Watch time per click | Reading |
|---|---|---|
| up | up | the model improved |
| up | down | clickbait drift: the alarm |
| down | down | something else is broken |

**The monitoring setup**, step by step.

1. A monitoring job runs after each online retrain, every 6-12 hours. It measures watch time per click on a held-out validation set.
2. The job raises an alarm if watch time per click drops by more than 2%. With the Monday value of 195 seconds as the baseline, that is any value under 191.1 seconds.
3. The team reviews the new model by hand, or rolls back to the previous model.
4. The weekly offline retrain trains on all three signals, with complete labels. That run corrects the accumulated drift and resets the baseline for the next week.
5. The online A/B test remains the ground truth. Validation metrics detect drift between retrains. Only an online experiment confirms the effect on real users (See 7.7).

<figure class="viz" id="viz-3-2-6-alarm">
<div class="ctl"><button type="button" id="b326u">Clicks went up</button><button type="button" id="b326d">Clicks went down</button><label for="s326">Watch time per click</label><input type="range" id="s326" min="0" max="9" step="1" value="0"><output id="o326"></output></div>
<svg viewBox="0 0 720 220" role="img" aria-label="The change in watch time per click after one online retrain, against the 2 percent alarm threshold, with the reading that the direction of the clicks gives"></svg>
<figcaption>The start is the two-week example: clicks up, watch time per click down 23.1%. Move the slider and switch the click direction. The alarm depends on watch time alone, and the click direction distinguishes clickbait drift from other failures.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-2-6-alarm'),svg=f.querySelector('svg'),r=f.querySelector('#s326'),o=f.querySelector('#o326'),bu=f.querySelector('#b326u'),bd=f.querySelector('#b326d');
const vals=[-23.1,-10,-5,-3,-2.5,-1.5,-1,0,1,3];let up=true;
const X=v=>60+(v+25)*20,sign=v=>(v>0?'+':'')+v.toFixed(1)+'%';
const draw=()=>{const v=vals[+r.value],alarm=v<-2;o.textContent=sign(v);
[[bu,up],[bd,!up]].forEach(([b,on])=>{b.setAttribute('aria-pressed',String(on));b.style.borderColor=on?'var(--c2)':'';b.style.color=on?'var(--c2)':''});
let l1,l2='',l3='';
if(alarm){l1=`Alarm: watch time per click fell by ${(-v).toFixed(1)}%, more than the 2% threshold.`;
l2=up?'Clicks rose at the same time: this is the clickbait drift signature.':'Clicks fell too: something other than clickbait drift is broken.';
l3='Action: review the new model by hand, or roll back to the previous model.'}
else{l1=v<0?`No alarm: a drop of ${(-v).toFixed(1)}% is within the 2% threshold.`:'No alarm: watch time per click did not fall.';
if(v>0&&up)l2='Clicks and watch time both rose: the model improved.'}
const ticks=[-25,-20,-15,-10,-5,0,5].map(t=>`<line x1="${X(t)}" y1="96" x2="${X(t)}" y2="104" stroke="var(--mute)"/><text x="${X(t)}" y="122" text-anchor="middle" fill="var(--mute)" font-size="13">${t>0?'+':''}${t}%</text>`).join('');
svg.innerHTML=`<text x="8" y="22" fill="var(--ink)" font-size="15">After one online retrain: clicks went ${up?'up':'down'}, and watch time per click changed by ${sign(v)}.</text>
<rect x="${X(-25)}" y="56" width="${X(-2)-X(-25)}" height="34" fill="var(--c3)" fill-opacity="0.15"/>
<text x="${X(-24.5)}" y="48" fill="var(--c3)" font-size="13">alarm zone: a drop of more than 2%</text>
<line x1="${X(-2)}" y1="50" x2="${X(-2)}" y2="100" stroke="var(--c3)" stroke-width="2"/><text x="${X(-2)}" y="44" text-anchor="middle" fill="var(--c3)" font-size="13">-2%</text>
<line x1="${X(-25)}" y1="100" x2="${X(5)}" y2="100" stroke="var(--mute)"/>${ticks}
<circle cx="${X(v)}" cy="73" r="8" fill="var(--c2)"/>
<text x="8" y="156" fill="var(--ink)" font-size="14">${l1}</text>
<text x="8" y="180" fill="var(--ink)" font-size="14">${l2}</text>
<text x="8" y="204" fill="var(--ink)" font-size="14">${l3}</text>`};
bu.addEventListener('click',()=>{up=true;draw()});bd.addEventListener('click',()=>{up=false;draw()});r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The rule.** Alarm on the divergence: clicks rising while watch time per click falls. The click rate is the training signal, so it rises during exactly the failure the alarm must detect.

**What goes wrong.** A team that watches the click rate during click-only retraining reads the drift as success. In the example, the click rate rose 37.5%, while each click brought 23.1% less watching. Users keep receiving videos that do not deliver what the thumbnail promised, and they leave the platform.

> KEY: Clickbait drift raises the click rate, because the click is what the model is trained to produce. Watch time per click falls at the same time. So the alarm measures watch time per click. The click direction distinguishes clickbait drift from other failures.

> WEAK: These two are easy to confuse: naming a possible cause of a drop, and telling the possible causes apart. Watch time per click can fall because of clickbait drift, a holiday, or a change in the user mix. Naming one of them is easy. The useful step is a second measurement that separates them. Here it is the click rate over the same period. Clicks up with watch time down is clickbait drift. Both down means something else is broken.

#### Check yourself

1. Use the Monday and two-week numbers. Walk through why the click rate rose during the drift. What did the alarm measure instead, and would a 2% alarm have caught the drift?
2. An online store retrains often on clicks, and retrains on purchases net of returns once those labels are final. What is its alarm between runs?
3. One online retrain lowers watch time per click on the validation set by 3%. Clicks are down too. Does the alarm trigger, and is this clickbait drift?

<details><summary>Answers</summary>

1. The model trains on clicks only, so each retrain favours videos that collect clicks, including clickbait. That raised the click rate from 8% to 11%. Users who click clickbait leave early, so watch time per click fell from 195 to 150 seconds. That is a drop of 23.1%, far beyond the 2% threshold, so the alarm triggers. Clicks rose at the same time, so the pattern is clickbait drift.
2. Clicks rising while purchases fall or returns rise. Clicks are the store's fast training signal, so they rise during the drift. Purchases net of returns fall.
3. The alarm triggers, because the drop is more than 2%. But both metrics fell, so the pattern is not clickbait drift. Something else is broken, so the review starts from what else changed, and not from the click-only training.

</details>

*Source: core 2.4 (Which Metric Is the Clickbait Canary; Monitoring setup; Feedback Delay and Online Training); core 1.1 (Business Objectives and Metrics); qa Q44; review R02 #6, R01 #2; weakness 05 (production debugging: the discrimination step).*

#### What to remember

- Retrieval trains on one binary click label, and the design accepts its noise. Ranking trains three heads: click, watch>30s, and a 4-class engagement softmax.
- The engagement head is read as P(any engagement) = 1 - P(none), never by its largest entry.
- The composite label `positive = (click AND watch>30s) OR engagement` turns three signals into one bit. Its rule is fixed when the labels are written, and it has no per-task metrics. So the system uses three heads.
- Raw seconds favour long videos: 25 s and 500 s are both 83% completion. Completion rate favours short videos: 15 seconds is 50% of a 30-second video and 2.5% of a 10-minute one. The system trains watch>30s and monitors completion rate.
- A click label is final after about 5 minutes, watch>30s after 5-30 minutes, and engagement after an hour or more. A 1 is final when the action happens, and a 0 only when the window closes.
- Online retrains run every 6-12 hours on clicks only and fix staleness. The weekly offline retrain waits about 24 hours for complete labels and fixes incompleteness.
- Clickbait drift raises the click rate. The alarm is watch time per click falling by more than 2% after an online retrain, while clicks rise.
