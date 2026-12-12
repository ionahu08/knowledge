# A2 Training data and labels

The models of this system learn from logged user actions. This section turns those logs into training data: the raw data and its sampling, the labels and when they are final, rare positives, the biases of logged data, drift, and a split by time without leakage.

**How this section fits.** A1 named the three signals the system learns from: click, watch time and engagement (See A1.2.1). It also showed that a label is not a business goal (See A1.2.2), and it fixed the funnel that the data must feed (See A1.3). This section answers one question: how do raw logs become training rows that are valid, final and free of the future? Module A2.1 reduces more than 100 million daily interactions to a training sample, and shows when each label is final. Module A2.2 defines the labels of each stage. Module A2.3 handles positives that are rare. Modules A2.4 and A2.5 show how position, selection and drift distort the data. Module A2.6 splits the data by time and removes leakage. Later sections build on all six modules. A3 computes the features of these rows (See A3). Retrieval trains on the click label (See A4), and ranking trains three heads on the labels of A2.2 (See A5). Evaluation needs the time split and labels that are final (See A7).

## A2.1 Raw data, collection and sampling

What arrives from production, and how does it become a dataset that training can handle? A1 named the signals the system learns from. This module starts with what production records. The logging system writes an event every time a user acts on a video, more than 100 million interactions a day. The module first follows one event through the pipeline stages that turn it into a training row. Then it shows when each label of that row is final, because a label read too early is wrong. Finally it shows how the pipeline cuts the daily volume in two steps. A 10% sample keeps the log's click rate, and a second step removes most of the non-clicks. That second step is why this knowledge base quotes two click rates, 8.5% and 50%. In between, it shows what each impression record must hold, how actions are joined onto it, and how long the join stays open. The module comes first, because the later modules compute every label, feature and split on these rows.

**Builds on:** the three signals and their labels (See A1.2.1).

### A2.1.1 Sources and pipeline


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
3. **Feature engineering.** A feature job computes the inputs of each row: embeddings, normalized numbers and text encodings (See A3.2, A3.3 and A3.5).
4. **Labeling.** A labeling job attaches the labels. Did the user click? Did the user watch for more than 30 seconds? Which engagement action followed (See A2.2.1)?
5. **Train, validation and test split.** A split job assigns each row to a set by its date, so no future data leaks into training (See A2.6.1).
6. **Training.** The trainer reads the training rows, and the retrieval and ranking models learn from them.

<figure class="viz" id="viz-A2-1-1-pipeline">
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
<figcaption>Top: the six stages that every logged event passes through. Bottom: the two cuts in daily volume. The sample keeps the click rate at 8.5%, and only the downsampling step changes it, to 50% (explained in A2.1.5).</figcaption>
</figure>

Now follow User_A's impression through the stages.

- The cleaning job keeps the three events, because a real user produced them.
- The feature job computes User_A's features and the video's features as of 12:00 on Aug 10. A feature computed later contains information from after the impression. The video's total views at the end of August is one example (See A2.6.3).
- The labeling job writes click = 1, watch>30s = 1 and engagement = like. It can write the like only after User_A has had time to act. That can take an hour or more (See A2.1.4).
- The split job reads the date. Aug 10 falls in the training period, Aug 1-24. An impression on Aug 30 would go to the test set, Aug 29-31.
- The trainer reads the row together with millions of others.

**The volume problem.** Training cannot store and process 100 million interactions every day. So the pipeline keeps a sample: 10% of each day, chosen so that the label rates stay the same. A second step then removes most of the non-clicked rows. A later topic explains both steps (See A2.1.5).

**The rule.** Every training row is one logged interaction that passed through the same stages. A cleaning job kept it as valid. Its features were computed as of its own time. Its labels were attached once they were final. Its set was chosen by its date.

**What goes wrong.** Each stage has its own failure, and later topics teach each one.

- A pipeline without the cleaning stage lets bot clicks into the click labels.
- A feature computed after the row's time puts the future into training. A total view count taken at the end of the month is one example (See A2.6.3).
- Labels written before they are final record late likes and shares as 0 (See A2.1.4).
- A random split instead of a split by date puts a user's later sessions into training (See A2.6.3).

Leakage has a measured cost. In the random-split example, the features were also computed over the whole month. AUC there is 0.92 offline and 0.65 in production (See A2.6.3).

> KEY: A training row is one logged interaction that passed four checks. It is valid, and its features are computed as of its own time. Its labels are final, and its date decides its set.

#### Check yourself

1. Follow User_A's impression from 12:00 on Aug 10 through the six stages. What does each stage do to it, and which stage has to wait the longest?
2. A music app logs 100 million plays a day, each with a user, a song and a timestamp. Which stages does its pipeline need before training, and why can it not train on every play?
3. A teammate computes each video's total views once, on Sept 1, and joins that number onto every August row. Which stage did this break, and what does an Aug 3 row now contain?

<details><summary>Answers</summary>

1. The logging system records the click, the watch and the like, each with the user, the video and the time. The cleaning job keeps them, because a real user produced them. The feature job computes the features as of 12:00 on Aug 10. The labeling job writes click = 1, watch>30s = 1 and engagement = like. The split job places the row in training, because Aug 10 falls in Aug 1-24. Then the trainer reads it. The labeling stage waits longest, because an engagement label can take an hour or more to become final.
2. The same six stages: raw events, filter and clean, feature engineering, labeling, a split by date, and training. 100 million plays a day is more than training can store and process. So the app also needs a stratified sample, as in A2.1.5.
3. It broke feature engineering, because a feature must be computed as of its row's time. Take a video that went viral on Aug 20. Its Aug 3 row now shows 5 million views instead of the 2,000 it had on Aug 3. So the feature contains each video's future popularity.

</details>

*Source: core A2.1 (Raw Data Sources; Pipeline stages; Key challenge: Scale); core A2.1 (Feedback Delay); core A2.6 (Temporal Split; Random Split); core A2.6 (Temporal Evaluation); review R01 #1.*

### A2.1.2 Streaming data pipeline

> NOTE: Not in the notes yet. Core A2.1 and the outline cover this topic (overview.html).

### A2.1.3 Data collection: what to log, and how labels are joined


**The question.** Which events must production log before a model can train on them? What does one impression record hold? And how do the actions that come later become the labels of that record?

Logging comes before modeling. An event that is not logged today cannot become a label or a feature for a model trained next month. So the first step for a new model is a list of the data it needs, checked against what the system logs today.

> EXAMPLE: User_A's request, followed to two training rows.
>
> At 12:00 on Aug 10, User_A opens the home feed. This is the impression of A2.1.1. The server answers request req_81 with a slate of videos. Two of them are the cooking video V7 in slot 1 and a travel video V9 in slot 2. User_A taps V7 after 4 seconds, watches 4 minutes and likes it. User_A never taps V9.

**The impression record.** The serving system writes one record for each video it shows, at the moment it shows it. The table shows V7's record. V9's record has the same fields, with slot 2 and the retrieval source item-CF.

| Field | V7's value | Why it is logged |
|---|---|---|
| request ID, user ID, video ID, timestamp | req_81, User_A, V7, Aug 10 12:00:00 | the join key for the actions, and the time for the split by date (See A2.6.1) |
| slot and surface | slot 1, home feed | position bias (See A2.4.1) |
| model version of each stage | the retrieval, ranking and re-ranking versions that served req_81 | which model produced this log |
| retrieval source | TTNN, the two-tower model | recall and coverage per source (See A4.7.1) |
| P(shown) | empty, because slot 1 is an ordinary slot | for a slot filled by exploration traffic: the propensity that IPW needs (See A7.2.3) |
| feature snapshot, or a pointer to it | the feature values the ranker read at 12:00 | training uses the served values ("log and wait", below) |

Two terms in the table need a definition. A propensity is the probability that the system showed this video in this slot. Inverse propensity weighting (IPW) weights each logged row by 1 / P(shown), to correct for what the old system chose to show.

**The impression is the base record.** Every training row starts from an impression, not from a click. V9 shows why. V9 has no click, so a log of clicks alone has no row for V9. But V9 is the negative the ranking model needs: shown, and not clicked (See A2.3.2).

**The join, step by step.**

1. At 12:00 the serving system writes the impression records of V7 and V9.
2. The app sends each of User_A's actions as an event. Every event carries the request ID and the video ID. Here there are three events, all on V7: the click at 12:00:04, the watch progress while it plays, and the like at 12:04:10.
3. A join job matches events to impressions on the pair (request ID, video ID). This pair is the join key. The request ID separates two showings of the same video to the same user.
4. The join is a left join. A left join keeps every row of the left table, here the impressions, whether or not an event matches it. So V9 keeps its row. A row with no match gets empty action columns.
5. V7's row gets click = 1, watch>30s = 1 and engagement = like. Each 1 is final the moment its event arrives.
6. V9's row has no match. At 12:02 its click column is empty, and empty does not yet mean 0, because User_A could still tap V9. The join stays open for a fixed time after the impression, called the collection window. The click window closes after about 5 minutes. Only then does the join job write click = 0, and V9 becomes a negative.

The figure shows the two logs and the joined rows at three times. Choose a time.

<figure class="viz" id="viz-A2-1-3-join">
<div class="ctl"><button type="button" data-t="120">12:02</button><button type="button" data-t="360">12:06</button><button type="button" data-t="86400">next day 12:00</button></div>
<svg viewBox="0 0 720 404" role="img" aria-label="The impression log and the action events of request req_81, and the training rows a left join produces at the chosen time, with open labels shown dashed"></svg>
<figcaption>Top left: the two impression records, written at 12:00. Top right: the action events received by the chosen time. Bottom: the training rows after the left join. A dashed box is a label whose window is still open, so it is not a 0 yet.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-1-3-join'),svg=f.querySelector('svg');
const ev=[['click',4,'12:00:04'],['watch reaches 30 s',34,'12:00:34'],['like',250,'12:04:10']];
const lab=['click','watch&gt;30s','engagement'],cx=[300,450,600];
const v7=[[1,4],[1,34],['like',250]];const win=[300,86400,86400];
const when={120:'12:02, 2 minutes after the impressions',360:'12:06, 6 minutes after the impressions',86400:'12:00 the next day, 24 hours later'};
const msg={120:['V9 has no matching event yet. Its click label is open, not 0.','User_A could still tap V9 within the click window of about 5 minutes.'],
360:['The click window has closed, so V9 now has click = 0: shown and not clicked.','Its watch and engagement windows are longer, so those labels are still open.'],
86400:['Every window has closed. V9 is a negative on all three labels.','V7 keeps the three positives it received in the first 5 minutes.']};
const cell=(x,y,st,txt)=>{const dash=st==='open'?' stroke-dasharray="4 3"':'',stroke=st==='open'?'var(--mute)':st==='zero'?'var(--c2)':'var(--line)';
return `<rect x="${x-62}" y="${y-19}" width="124" height="28" rx="5" fill="var(--soft)" stroke="${stroke}"${dash}/><text x="${x}" y="${y}" text-anchor="middle" fill="${st==='open'?'var(--mute)':'var(--ink)'}" font-size="14">${txt}</text>`};
const draw=T=>{let s=`<text x="8" y="22" fill="var(--ink)" font-size="15">The join job reads both logs at ${when[T]}.</text>`;
s+=`<text x="8" y="54" fill="var(--ink)" font-size="14" font-weight="700">Impression log (server, 12:00)</text>`;
s+=`<g font-size="13" fill="var(--mute)"><text x="8" y="78">request</text><text x="88" y="78">video</text><text x="150" y="78">slot</text><text x="200" y="78">source</text></g>`;
[['V7','1','TTNN'],['V9','2','item-CF']].forEach((r,i)=>{const y=102+i*24;s+=`<g font-size="14" fill="${r[0]==='V9'?'var(--c2)':'var(--ink)'}"><text x="8" y="${y}">req_81</text><text x="88" y="${y}">${r[0]}</text><text x="150" y="${y}">${r[1]}</text><text x="200" y="${y}">${r[2]}</text></g>`});
s+=`<line x1="350" y1="40" x2="350" y2="176" stroke="var(--line)"/>`;
s+=`<text x="366" y="54" fill="var(--ink)" font-size="14" font-weight="700">Action events received (app)</text>`;
s+=`<g font-size="13" fill="var(--mute)"><text x="366" y="78">request</text><text x="440" y="78">video</text><text x="490" y="78">event</text><text x="640" y="78">time</text></g>`;
const got=ev.filter(e=>e[1]<=T);got.forEach((e,i)=>{const y=102+i*24;s+=`<g font-size="14" fill="var(--ink)"><text x="366" y="${y}">req_81</text><text x="440" y="${y}">V7</text><text x="490" y="${y}">${e[0]}</text><text x="640" y="${y}">${e[2]}</text></g>`});
s+=`<text x="366" y="${102+got.length*24}" fill="var(--mute)" font-size="13">no event for V9</text>`;
s+=`<defs><marker id="arr-A2-1-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>`;
s+=`<path d="M350 190 V218" stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A2-1-3)"/><text x="366" y="210" fill="var(--mute)" font-size="13">left join on request ID and video ID</text>`;
s+=`<text x="8" y="248" fill="var(--ink)" font-size="14" font-weight="700">Training rows</text>`;
lab.forEach((l,j)=>{s+=`<text x="${cx[j]}" y="248" text-anchor="middle" fill="var(--mute)" font-size="13">${l}</text>`});
[['V7',v7.map(c=>c[1]<=T?['final',c[0]]:['open','open'])],['V9',win.map(w=>w<=T?['zero','0']:['open','open'])]].forEach((r,i)=>{const y=284+i*40;
s+=`<text x="8" y="${y}" fill="${r[0]==='V9'?'var(--c2)':'var(--ink)'}" font-size="14" font-weight="700">req_81, ${r[0]}</text>`;
r[1].forEach((c,j)=>{s+=cell(cx[j],y,c[0],c[1])})});
s+=`<text x="8" y="366" fill="var(--ink)" font-size="14">${msg[T][0]}</text><text x="8" y="390" fill="var(--mute)" font-size="13">${msg[T][1]}</text>`;
svg.innerHTML=s;
f.querySelectorAll('button').forEach(b=>{const on=+b.dataset.t===T;b.setAttribute('aria-pressed',String(on));b.style.borderColor=on?'var(--c2)':'';b.style.color=on?'var(--c2)':''})};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.t)));draw(120)})();
</script>
</figure>

Read the figure at the three times.

- **12:02.** V7's click and watch labels are final. Its like comes at 12:04:10, so its engagement label is still open. V9 has no event, and all three of its labels are open.
- **12:06.** The click window has closed. So V9's click label is now 0, a final negative. V7's like has arrived.
- **The next day at 12:00.** The offline training run waits about 24 hours, until every label is final. V9 is 0 on all three labels, because watching and engagement can only follow a click.

A join job that writes 0 into every empty column at once turns each late action into a false 0. A2.1.4 shows the cost, and how long each window should be.

**What each model needs.** Before modeling, the team lists what each model needs, the event that supplies it, and whether that event is logged today. Each row of the table has its failure attached.

| The model needs | Supplied by | If it is missing |
|---|---|---|
| Negatives for ranking: shown and not clicked | the impression log | only clicks exist, so P(click given shown) cannot be trained (See A2.3.2) |
| Click, watch>30s and engagement labels | action events: click, watch progress, like, share, rewatch | the head for that signal cannot be trained (See A2.2.1) |
| Position, for position bias | the slot in the impression record | position cannot be a feature, and IPW has no propensity (See A2.4.1) |
| Which model chose the impression | the model version in the impression record | logs from two models mix, and the feedback loop cannot be traced (See A2.4.2) |
| The features the model saw | a feature snapshot at serving | training recomputes them later, which risks leakage and skew (below) |
| Users, videos, creators | profile and metadata tables | cold-start sources have nothing to use (See A4.8.1) |

**Feature logging at serving ("log and wait").** The serving system saves the feature values the model used, together with the impression. Then the pipeline waits for the labels. Training reads the saved values and does not recompute them from today's tables. Take one feature of V7: its views in the last 7 days, read by the ranker at 12:00 on Aug 10.

1. **Recomputing later causes leakage.** A training job on Aug 25 reads today's tables, so it gets V7's views up to Aug 25. That count includes views after the impression. So the row holds information from its own future, which the model will not have at serving. This is feature leakage (See A2.6.3).
2. **Recomputing with other code causes skew.** A training job can compute the feature with its own code, separate from the serving code. Then it can produce a different value from the one serving used. The model then trains on one value and is served another. This is training-serving skew (See A2.6.5).
3. **The cost.** The snapshots need storage. A new feature also has no logged history. Its past values must then be computed point-in-time: from data before each row's timestamp only (See A2.6.4).

**Log quality.** Each of these five failures changes the labels before any model sees them.

- **Duplicates.** A client retry sends the same click event twice. The pipeline deduplicates by event ID. Without that step, one click counts as two.
- **Served is not seen.** The server logs what it sent. The client logs what the screen displayed. Suppose the server sent a video for slot 10, and User_A never scrolled down to it. The server log records it as shown and not clicked, which is a false negative (See A2.3.2). So the pipeline prefers the client's view events for impressions, when they exist.
- **Lost events.** An app that closes before it sends its events drops the actions. A dropped like turns a positive into a negative.
- **Bots and invalid traffic.** The cleaning job removes them before labeling (See A2.1.1). Otherwise bot clicks become click labels.
- **Volume per event type.** A monitoring job tracks the count of each event type. Clicks that fall while impressions stay flat point at the logging, not at the model (See A7.7.3).

**Privacy and retention.** The system logs only what users consented to. It also deletes a user's data on request. Raw logs are kept only for a limited time, and this retention limit also limits the training period. A model cannot train on months of history that were not kept.

**The rule.** Every training row starts from an impression record, written at serving with the feature values the model used. Actions join onto it by request ID and video ID, in a left join. A missing action becomes a 0 only after its collection window closes.

> KEY: The impression is the base record. A shown video with no action is a negative, but only after its window closes. Training reads the features that serving logged, not a later recomputation.

**Same pattern elsewhere.** An online store logs one impression for each product on a search results page, with the request, the slot and the model version. Add-to-cart and purchase events carry the request ID and the product ID. A left join gives each impression its labels. Purchases can arrive up to 7 days after the click, so a purchase 0 is final only after 7 days. In every ranking system, the training row is the impression, and the outcome is joined onto it later.

#### Check yourself

1. Walk V9 from 12:00 to its training row. What is in its click column at 12:02 and at 12:06, and which component writes the 0?
2. A job site logs every application with the user, the job and the time. The team wants a model of P(apply given shown). What record is missing, which fields must it hold, and how do applications become labels?
3. A teammate wants to drop the feature snapshot to save storage, and recompute the features at training time instead. Which two failures does this risk? Use V7's 7-day view count.
4. One morning the daily click count is much lower, while impressions are flat and no model shipped. Where do you look first, and which log failures turn positives into negatives?

<details><summary>Answers</summary>

1. At 12:00 the serving system writes V9's impression record, with req_81, slot 2 and the source item-CF. The app sends no event for V9. At 12:02 the left join keeps V9's row with an empty click column, because the click window is still open. Empty is not 0 yet: User_A could still tap V9. The click window closes after about 5 minutes. So at 12:06 the join job writes click = 0, and V9 is a negative for the click head. Its watch and engagement labels become 0 when their longer windows close.
2. The impression log is missing. With applications only, every row is a positive, so P(apply given shown) cannot be trained. Each impression record must hold the request ID, user ID, job ID and timestamp, the slot and surface, the model version of each stage, the retrieval source, P(shown) for exploration slots, and the feature snapshot. Each application event carries the request ID and the job ID. A left join from impressions to applications labels each impression. An impression with no application becomes a 0 only after its collection window closes.
3. First, leakage. A job that recomputes on a later date reads V7's views after Aug 10, so the row contains its own future. Second, skew. A job with its own code can compute a different 7-day count from the one the ranker read at 12:00. Then the model trains on one value and is served another. The snapshot prevents both, at the cost of storage.
4. Look at the logging first, because clicks fell while impressions stayed flat. A monitoring job on the volume of each event type shows this split. Lost events turn positives into negatives: an app that closes before sending drops the click. A consumer that stops reading the action events has the same effect, because the impressions then get no actions and become false negatives (See A2.1.2).

</details>

*Source: core A2.1 (Data Collection: What to Log and How Labels Are Joined; Feature logging at serving ("log and wait"); Log quality; Privacy and retention; Streaming Data Pipeline: Failures attached; Key challenge: Scale, Note on the label rates); core A2.6 (Training-serving skew; point-in-time correctness); core A7.2 (IPW); review R02 #45.*

### A2.1.4 Label delay and the collection window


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

<figure class="viz" id="viz-A2-1-4-wait">
<div class="ctl"><button type="button" data-t="5">12:05</button><button type="button" data-t="10">12:10</button><button type="button" data-t="30">12:30</button><button type="button" data-t="60">13:00</button><button type="button" data-t="1440">next day 12:00</button></div>
<svg viewBox="0 0 720 326" role="img" aria-label="Four viewers of a video shown at 12:00, and the labels a training job records for them at the chosen time, with false zeros marked"></svg>
<figcaption>Illustration: four viewers of one video shown at 12:00. Magenta: a 0 that will later become a positive. Dashed outline: a 0 whose action window is still open, so it may still change. Solid outline: a final label.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-1-4-wait'),svg=f.querySelector('svg');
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

**Choosing the window.** The collection window is how long the label join stays open after an impression (See A2.1.3). It is also called the attribution window or the label window. When it closes, the row's labels are fixed. The 5-minute wait for clicks above is one such window. The three labels become final at different speeds, so the window decides which late actions count.

> EXAMPLE: V2 in the figure shares the video 2 hours after the impression. Suppose the engagement window closes after 30 minutes. Then the join closes V2's row at 12:30 with engagement = 0. The share arrives at 14:00, after the row has closed, so it is never counted.

A window can fail in two directions. The usual answer is a separate window for each label.

| Window | What happens | Example |
|---|---|---|
| Too short | late actions arrive after the row closed, so they are recorded as 0. These false negatives make the slow signals look rarer than they are, and the model learns to under-predict them. Engagement suffers most, because it arrives last | a 30-minute engagement window records V2's share as 0 |
| Too long | rows wait longer before training can use them, so the model learns trends later. The online retrain every 6-12 hours cannot wait for a long window | a click window as long as the engagement window would hold back click rows that are final after about 5 minutes |
| One window per label | the click head uses a short window, so the online retrain uses clicks only. Watch time and engagement wait for the long window. The offline training run waits 24 hours for all labels | the 6-12 hour online run reads click rows; the weekly offline run reads rows that are at least 24 hours old |

**Six rules for the window.** Each rule comes with what goes wrong when it is broken.

1. **Set the window from the measured delay of each action.** The team measures, from the logs, how long after the impression each action arrives. The window closes after nearly all of them have arrived. A window chosen without that measurement turns the slowest positives into negatives, and no error message appears.
2. **Use rows only after their window closes.** A row with an open window looks like a negative. Training on the newest impressions while their windows are open is the false-0 problem shown in the figure above.
3. **Use the same window in training and evaluation.** Suppose training uses a 24-hour window and evaluation a 1-hour window. The evaluation set then misses every action after the first hour, so its positive rate is lower than the rate training saw. The model's predicted rates look too high, so calibration looks wrong and PR-AUC changes. The model did not change (See A7.4.2 and A7.5.1).
4. **Leave a gap before the test period.** The rows near the end of the training period need their windows to close before the test period starts. So the split by date leaves a gap between training end and test start (See A2.6.1). The last row of the table below shows the gap day.
5. **Record the window with the dataset**, as the downsampling rate w is recorded (See A2.3.2). A retrain with a different window gets different label rates. The loss weights are the inverses of the label rates (See A5.4.4), and calibration depends on the label rates too. So both change with the window. A label join that starts to catch more delayed labels also changes an offline metric with no model change (See A7.7.3).
6. **Decide what happens to actions after the window.** The pipeline either drops them, or the next full retrain re-labels those rows. A dropped late like is lost for good, so its row keeps a false 0. A re-label in the next full retrain corrects that row. A third option models the delay directly. This is the delayed-feedback approach (See A1.2.3).

**What follows from it.** Label delay is the cause of the retraining schedule, the clickbait alarm and the evaluation gap. The rows run in order: each one follows from the rows above it. Each row is taught in full in the topic named in the last column.

| Consequence | What happens | Example | Taught in |
|---|---|---|---|
| Retrieval retrains on clicks, on two schedules | click labels are final after about 5 minutes, so the online run every 6-12 hours trains on clicks only. The weekly offline run waits about 24 hours, until all three labels are final | a 6-hour batch closes at 12:00 and trains on its click labels | See A2.2.4 |
| Two schedules fix two problems | one run cannot have both fresh data and complete labels. The online run fixes staleness, and the weekly run fixes incompleteness. The ranker retrains only weekly | a video that goes viral on Tuesday reaches the online model within hours, and the offline model on Sunday | See A8.5.2 |
| Click-only runs drift toward clickbait | a click label cannot record that the user left after a few seconds. So each online run ranks clicked-and-left videos a little higher, and more frequent runs drift faster | an hourly online run on the same click labels makes the drift faster | See A8.5.2 |
| Watch time per click is the alarm | clicks rise while watch time per click falls. A monitoring job raises an alarm after an online retrain if watch time per click drops by more than 2%. The weekly run on complete labels corrects the drift | clicks 8% -> 11%, watch time per click 195 s -> 150 s | See A2.2.6 |
| Clickbait drift is not concept drift | the users stay the same, and the click-only retrains change the model. So the fix is complete labels. Recent data is the fix for concept drift | concept drift: users want educational videos when school starts on Aug 26 | See A2.5.4 |
| Every retrieval retrain forces a rebuild | a retrain moves all 3 billion video vectors, so a re-embed of the catalog and an index rebuild ship with it | a new user tower searching the old index returns wrong neighbors, with no error | See A4.6.6 |
| One retrieval cycle takes about 3 hours | training takes 1 hour, the re-embed and rebuild about 1 hour, then the deploy. The 6-12 hour cadence is a choice above that minimum | data cutoff at 12:00, serving at 15:00 | See A8.5.3 |
| Evaluation leaves a gap day | the engagement label arrives an hour or more late, and the offline retrain waits about 24 hours for it. So the split leaves one day out between training and validation | train Aug 1-24, leave Aug 25 out, validate Aug 26-28 | See A2.6.1 |

**How to read it.** Read the rows as one chain. Labels become final at different speeds. So the fast run can use clicks only, and the slow run waits. The fast run drifts toward clickbait, so watch time per click is the alarm between runs, and the weekly run is the correction. Every retrieval run also pays for a rebuild. The last row applies the same delay to evaluation: a test period that starts the instant training ends reads labels that are still settling.

**What goes wrong.** A model retrained on recent impressions with all three labels learns from false 0s. It underestimates engagement, because the late likes and shares are missing from its labels. An offline test set exported before its labels are final makes the same error in the measurement.

> FIXED: Older notes gave the click label three different timings. One file said "seconds", and another said "5 minutes". A third said the online retrain waits 1 hour for click labels. The first two describe different moments of the same label. The tap happens seconds after the impression, and the pipeline treats click labels as collected after about 5 minutes. The online retrain waits those 5 minutes, not an hour.

> FIXED: Older notes justified the gap with a "watched to completion" label that takes 24 hours to become final. This system does not train on completion. Completion rate is a monitoring metric (See A2.2.5). The gap exists because the engagement label arrives late, and the offline retrain waits about 24 hours for it.

**Same pattern elsewhere.** An online store trains on the label "purchased and not returned". Purchases happen within 7 days of the impression, and returns within 30 days of the purchase. A nightly job that trains on yesterday's impressions gets mostly false 0s, because most purchases have not happened yet. Some of its 1s will also be returned later. So the store trains the full label only on impressions older than 37 days. It uses a faster signal, such as add-to-cart, for frequent training (See A1.2.1).

#### Check yourself

1. A video is shown at 12:00. Walk through when each of its three labels becomes final. Why can a training job at 12:10 trust a click 0 but not an engagement 0?
2. A loan model labels a loan "defaulted" after 90 days of missed payments. The team retrains every night on loans issued in the past week. What default rate do those rows show, and what would you change?
3. An offline test set is exported with its last day's rows included, before their engagement labels are final. What happens to the measured engagement rate, and how do you fix the export?
4. A teammate asks why the system needs a watch-time alarm at all. Start from label delay and walk the chain to the alarm.
5. A team closes the engagement window after 30 minutes, to get fresher rows. Walk through what happens to V2's row and to the engagement head. Which rule did the team break?
6. An online store's conversion model trains with a long purchase window. A colleague builds the test set with a much shorter window, to get results sooner. The model is unchanged. What happens to the test set's purchase rate, to calibration and to PR-AUC, and which rule was broken?

<details><summary>Answers</summary>

1. The click label is final at about 12:05. The tap comes within seconds, and the pipeline collects click labels after about 5 minutes. The watch>30s label is final when watching stops, between 12:05 and 12:30. Engagement takes an hour or more. At 12:10 the click window has closed, so a click 0 is final. The engagement window is still open, so an engagement 0 may still become a like or a share.
2. No loan issued in the past week can have 90 days of missed payments. So every one of those rows is labelled "not defaulted", and the rows show a default rate of zero. All the future defaults among them are false 0s. Train the default label only on loans older than 90 days. For frequent retraining, use a signal that is known sooner.
3. Late positives in those rows are recorded as 0. So the measured engagement rate is too low, and the model looks worse on those rows than it is. Drop the rows whose label window has not closed, or leave a gap before the export time.
4. Click labels are final after about 5 minutes, and the watch and engagement labels take minutes to hours. So a run on fresh logs can trust only clicks, and the retrieval model retrains every 6-12 hours on clicks only. A click label cannot record that the user left after a few seconds. So each online run ranks clickbait a little higher, and the click rate rises. The weekly run on complete labels corrects the drift, but only once a week. Between weekly runs, watch time per click shows the drift, because it falls while clicks rise. So the alarm watches watch time per click.
5. V2 shares 2 hours after the impression. The join closes V2's row at 12:30 with engagement = 0, so the share is never counted. Every engagement that comes after 30 minutes is lost in the same way. So the engagement rate in training is lower than the true rate, and the engagement head learns to under-predict engagement. The team broke rule 1: the window was not set from the measured delay. Engagement takes an hour or more, so its window must stay open longer. Fresh rows can come from the click label instead, with its short window.
6. The short window misses every purchase that comes after it closes. So the test set's purchase rate is lower than the rate the model was trained on. The model's predicted rates then look too high, so calibration looks wrong, and PR-AUC changes too. Nothing in the model changed. The colleague broke rule 3: use the same window in training and evaluation.

</details>

*Source: core A2.1 (Feedback Delay); core A8.5 (Feedback Delay and Online Training; Retraining Schedule; FAISS Rebuild Frequency and Model Retraining Coupling); core A2.2 (Which Metric Is the Clickbait Canary); core A2.5 (Concept Drift (Temporal Overfitting)); core A5.1 (Three Engagement Signals: Signal 1); core A2.6 (Temporal Evaluation; Leave a gap where labels are delayed); core A2.1 (The collection window); core A7.7 (metric moved with no model change); qa Q38; review R01 #2, #15, R02 #10, #45.*

### A2.1.5 Stratified sampling and two click rates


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

- **By label.** The sample keeps the full log's label rates. So the downsampling step starts from the true class ratio, 8.5 clicks to 91.5 non-clicks. The share of non-clicks kept, 0.085 / 0.915 = 9.3%, is computed from that ratio. The calibration step uses the same share (See A7.5.3).
- **By creator.** The sample keeps the catalog's diversity. So the model does not overfit to the head creators, the few creators who collect most of the interactions.
- **Both at once.** The creator split runs inside each label group. The two are applied together, not as alternatives.

<figure class="viz" id="viz-A2-1-5-downsample">
<div class="ctl"><label for="s312">Share of non-clicks kept</label><input type="range" id="s312" min="0" max="3" step="1" value="0"><output id="o312"></output></div>
<svg viewBox="0 0 720 300" role="img" aria-label="The training set built from 10,000 sampled impressions at the chosen share of non-clicks kept, its click rate, and what a model trained on it outputs for three videos against their real click chances"></svg>
<figcaption>Top bar: magenta for the clicks, blue for the non-clicks kept, a dashed outline for the non-clicks dropped. Move the slider to the right: the click rate rises from 8.5% to 50%, and the model's outputs grow with it, while the real click chances stay fixed.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-1-5-downsample'),svg=f.querySelector('svg'),r=f.querySelector('#s312'),o=f.querySelector('#o312');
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

**Two click rates.** The two numbers describe two different datasets, and both are correct (See A5.4.4).

| Number | Which dataset | Used for |
|---|---|---|
| 8.5% | the product: all impressions, and the stratified sample | dashboards and A/B tests, where the CTR baseline is 8.5%; the rate that calibration maps the click head back to |
| 50% | the training set after negative downsampling | the loss weights: 1 / 0.50 = 2.0 for the click head (See A5.4.4) |

The training set also has rates for the other two labels. In the training set, 50% of rows are clicked. 30% of rows are clicked and watched for more than 30 seconds. 2% of rows have an engagement action. The loss weights are the inverses of these rates: 2.0, 3.3 and 50.0.

Watch and engagement can only follow a click. So the watched rows and the engaged rows are subsets of the clicked rows. Their rates cannot exceed the click rate. 30% of all rows is 60% of the clicked rows.

**What downsampling does to predicted probabilities.** A model trained at a 50% click rate outputs probabilities calibrated to 50%, not to 8.5%. The figure shows it with three videos. Video Q has a real click chance of 8.5%, the average. A model trained on the downsampled set outputs 50% for it. Video P's 2.3% becomes 20%, and video R's 27.1% becomes 80%. The order of the three videos stays the same, so AUC and every other rank-based metric are unchanged. But the serving blend adds the head outputs as numbers. So inflated click outputs have the same effect as a larger click weight in the blend (See A5.5.2). The fix is a calibration step after the click head. It maps the outputs back to real rates before the blend. With the 9.3% share, it maps 0.50 back to 0.085 (See A7.5.3).

**The rule.** Stratified sampling keeps every label rate and every creator's share. Negative downsampling changes the click rate on purpose, from 8.5% to 50%. So every click rate must name its dataset: 8.5% for the product, 50% for the training set.

**What goes wrong.**

- A sample drawn without a fixed seed cannot be reproduced, so two training runs train on different data.
- A sample that ignores creators can lose the catalog's diversity, and the model overfits to the head creators.
- A click head used in the blend without calibration outputs 0.50 for an average video whose real chance is 0.085. No rank-based metric shows the problem.
- An evaluation set built from downsampled rows inflates precision. In the reference case of A7.4.3, at 2% positives, precision at one cutoff reads 9.8% with all 980,000 negatives and 84.2% after the negatives are downsampled to 20,000 (See A7.4.3). The click head's own numbers differ, because its positive rate is 8.5%. The direction is the same.

> WEAK: These two are easy to confuse: the class ratio in production, and the class ratio of a dataset after downsampling. A rule stated for one does not hold for the other. One recorded case is the rule "use PR-AUC on imbalanced data". It describes production prevalence. Keeping all positives and 1 in 50 negatives turns a 2% evaluation set into one of about 50%. So the rule's premise, a rare positive class, no longer holds, and ROC-AUC becomes the trustworthy number (See A7.4.3). The test: before using a rate, name the dataset it was measured on.

#### Check yourself

1. Walk through the click rate from the full log, through the 10% sample, to the training set. Which step changes it, and why does the step before it leave it unchanged?
2. A fraud team's log is 1% fraud. They keep every fraud case and an equal number of normal transactions, and train a model. It outputs 0.50 for an average transaction, and the team reads that as "a 50% fraud risk". What is the real rate, and which step is missing?
3. A report says the training set's watch>30s rate is 60%, while its click rate is 50%. Watching requires a click. Is the report wrong?

<details><summary>Answers</summary>

1. The full log has 8.5% clicks. The stratified sample keeps 10% of every label group, so it still has 8.5% clicks. The downsampling step keeps every click and only one non-click per click, so the training set has 50% clicks. Only downsampling changes the rate, because it treats the two label groups differently. Sampling keeps the same 10% of both.
2. The training data is 50% fraud, while the real rate is 1%. So the model outputs about 0.50 for an average transaction whose real fraud chance is 1%. The missing step is calibration on held-out data at the real rate. The team kept about 1 normal transaction in 99, a share of 0.01 / 0.99. With that share, the formula of A7.5.3 maps 0.50 back to 0.01.
3. It depends on the denominator. 60% of all training rows is impossible, because only 50% of the rows are clicked. 60% of the clicked rows is exactly the system's rate. 30% of the rows divided by 50% of the rows is 60%. So ask which rows the rate was computed over.

</details>

*Source: core A2.1 (Key challenge: Scale; Two different click rates; Note on the label rates; Two stratifications, one sample); core A5.2 (The Signal Combination Problem); core A2.1 (Two different CTR rates); core A7.5 (What These Metrics Do Not Measure: Calibration; How to calibrate a head; ROC-AUC Is Invariant to Class Balance); review R01 #9; weakness 06 (a rule applied outside its conditions).*

#### What to remember

- Production has 500 million users, 50 million creators, 3 billion videos and more than 100 million interactions a day.
- The pipeline runs raw events -> filter and clean -> feature engineering -> labeling -> temporal split -> training. Each training row is valid, with features computed as of its own time. Its labels are final, and its date decides its set.
- A click label is final after about 5 minutes, watch>30s after 5-30 minutes, and engagement after an hour or more. A 1 is final when the action happens, and a 0 only when the window closes.
- Every training row starts from an impression record, logged at serving with the feature values the model used. Actions join onto it by request ID and video ID in a left join, and a missing action becomes a 0 only after its collection window closes.
- So online training uses clicks only, and evaluation leaves a gap day between training and the evaluated period. Reading labels early turns late positives into false 0s. Each label gets its own window, set from the measured delay and kept the same in training and evaluation.
- The pipeline keeps a 10% stratified sample, 10 million rows, chosen with a fixed random seed. Stratifying by label keeps the 8.5% click rate. Stratifying by creator, inside each label group, keeps every creator's share.
- Negative downsampling then keeps one non-click per click, so the training set is 50% clicks. 8.5% is the product click rate and 50% is the training-set rate, so name the dataset every time.
- A click head trained at 50% outputs probabilities that are too high, so it is calibrated before the blend (See A7.5.3).

## A2.2 Labels

What does each stage learn to predict, and what counts as a positive or a negative? A2.1 produced the training rows and showed when each label is final. This module asks which label each row carries. Retrieval and ranking train on different labels. Retrieval learns from clicked user-video pairs, with the other videos of a batch as its negatives. The ranker keeps three separate labels, one per signal. Watch time needs a choice of unit, because raw seconds favour long videos. Finally, the module shows which metric detects drift toward clickbait between retrains. The module comes before the models, because the training objective of each stage follows from these choices (See A4.4, A5.4).

**Builds on:** the three signals and why a label belongs to one impression (See A1.2), and when each label is final (See A2.1.4).

### A2.2.1 Different labels per stage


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
2. The two-tower model trains on the clicked pairs. Each clicked user-video pair is a positive in the InfoNCE loss (See A4.4.2).
3. Three reasons favour the click. Retrieval's goal is high recall: find the relevant candidates fast. The click is the fastest feedback. And a binary label keeps training simple.
4. The cost is noise. A clickbait video collects clicks, and its users leave. The design accepts that noise for speed and volume, and the noise has a cost.

The noise is cheaper at retrieval than at ranking, because retrieval's two mistakes cost different amounts (See A1.3.2). The ranker's watch head gives a clickbait candidate a low P(watch>30s), so the ranker pushes it down. But the noise is not free. Each clickbait candidate takes one of the 100 slots, and a good video could have had that slot. No later stage can add back a good video that retrieval did not return. Weighting positives by engagement strength reduces the noise (See A2.2.3). So retrieval trains on a fast label, because its job is to find candidates. Ranking trains on slower labels, because its job is to score them.

> FIXED: Older notes said the design accepts the noise "because the ranking stage filters out low-quality clicks". Ranking only re-scores what retrieval returns. So each clickbait candidate still takes one of the 100 slots, and it costs recall.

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

The shared layers are the DCNv2 ranker (See A5.3). The ranker could instead train one head on a composite label that mixes the three signals. A5.2.2 shows why three heads are the default (See A5.2.2).

**Reading the engagement head.** The serving blend needs one engagement number: the probability of any engagement. That number is `P(any engagement) = 1 - P(none)`.

> EXAMPLE: The engagement head outputs [P(none), P(like), P(share), P(rewatch)] = [0.6, 0.2, 0.15, 0.05].
>
> P(any engagement) = 1 - 0.6 = 0.4. The largest entry is 0.6, and it is P(none): the chance that the user does nothing.

A scorer that takes the largest entry would use 0.6 here. So it would rank higher the videos most likely to get no engagement. That is the opposite of the goal (See A5.5.1).

**The rule.** Each stage trains on the label that fits its job. Retrieval needs recall and speed. So it trains on the fast, abundant click label, and the design accepts the label's noise. Each clickbait positive still costs a candidate slot. Ranking must separate good candidates from clickbait. So it trains three heads that separate interest, satisfaction and high-value engagement.

**What goes wrong.** A ranker trained on clicks alone becomes a clickbait optimizer (See A1.2.1). Impression 2 gets the same click label as impression 1. And a scorer that uses the engagement head's largest entry ranks the videos with the highest P(none) first.

> PITFALL: Reading the engagement head by its largest entry. The largest entry is usually P(none), so the score is highest for videos predicted to get no engagement. Use 1 - P(none).

#### Check yourself

1. Walk through the labels of the two impressions at each stage. Which stage gives them the same label, and why does the system accept that?
2. A job site's first stage picks 100 openings out of 5 million for each candidate, and trains on "applied". Its second stage trains on "applied", "shortlisted" and "hired". Why may the first stage use the noisier label?
3. An engagement head outputs [0.85, 0.08, 0.05, 0.02]. What is P(any engagement), and what number would a scorer that takes the largest entry use?

<details><summary>Answers</summary>

1. Retrieval gives both impressions click = 1, because both were clicked. Ranking gives 1, 1, like and 1, 0, none, so it separates the honest video from the clickbait. The design accepts retrieval's noise for speed and volume. The ranker scores a clickbait candidate low and pushes it down. The candidate still takes one of the 100 slots, which a good video could have had. A missed good video could never be recovered.
2. The first stage's job is recall: find the openings worth scoring. A weak opening in its list costs one slot, and the second stage scores it with richer labels and pushes it down. An opening that the first stage misses never reaches the second stage. "Applied" is also the fastest and most abundant of the three labels.
3. P(any engagement) = 1 - 0.85 = 0.15. The largest entry is P(none) = 0.85. So that scorer would use 0.85, the chance that the user does nothing.

</details>

*Source: core A2.2 (Why Different Labels Per Stage); core A5.1 (Three Engagement Signals); core A5.3 (architecture diagram); core A5.5 (composite score: use 1 - P(none)); core A1.3 (Why Three Stages); qa Q4.*

### A2.2.2 Explicit vs implicit feedback, and graded labels

> NOTE: Not in the notes yet. Core A2.2 and the outline cover this topic (overview.html).

### A2.2.3 Defining positives and explicit negatives

> NOTE: Not in the notes yet. Core A2.2 and the outline cover this topic (overview.html).

### A2.2.4 Retrieval positives and negatives


**The question.** Which user-video pairs does the two-tower model learn from? Which of them are positives, and which are negatives? And how soon after a video is shown is each label known?

> EXAMPLE: One training batch of four rows. Each row is one click from the log.
>
> | Row | User | Clicked video |
> |---|---|---|
> | 1 | A | 5-minute pasta recipe |
> | 2 | B | football highlights |
> | 3 | C | guitar lesson |
> | 4 | D | vegetable soup recipe |

A positive is an observed user-video interaction, here a click. The loss pulls the user and the positive video together. That means it raises their score. A negative is a video that the loss pushes away from the user. That means it lowers their score. Retrieval takes its negatives from the batch itself, in four steps.

1. The training job reads B rows. Here B = 4. Each row's clicked video is that row's positive.
2. The user tower embeds the 4 users, and the video tower embeds the 4 videos. That is 8 tower passes.
3. For user A, the loss uses A's own video, the pasta recipe, as the positive. The other 3 rows' videos are A's negatives. They are called in-batch negatives. Each row gets B - 1 = 3 of them.
4. The loss raises A's score with the pasta recipe and lowers A's scores with the other three (See A4.4.6). It does the same for every row.

<figure class="viz" id="viz-A2-2-4-batch">
<svg viewBox="0 0 700 252" role="img" aria-label="A batch of four users and their four clicked videos. Each user's own clicked video is the positive, and the other three videos are in-batch negatives. The soup video is a possible false negative for user A">
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="215" y="30">pasta (A)</text><text x="330" y="30">football (B)</text><text x="445" y="30">guitar (C)</text><text x="560" y="30">soup (D)</text>
</g>
<g font-size="14" fill="var(--ink)" text-anchor="end">
<text x="150" y="69">user A</text><text x="150" y="117">user B</text><text x="150" y="165">user C</text><text x="150" y="213">user D</text>
</g>
<g stroke-width="1.5">
<rect x="160" y="44" width="110" height="40" rx="4" fill="var(--c2)" fill-opacity="0.22" stroke="var(--c2)"/>
<rect x="275" y="44" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="390" y="44" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="505" y="44" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--c3)" stroke-width="3"/>
<rect x="160" y="92" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="275" y="92" width="110" height="40" rx="4" fill="var(--c2)" fill-opacity="0.22" stroke="var(--c2)"/>
<rect x="390" y="92" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="505" y="92" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="160" y="140" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="275" y="140" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="390" y="140" width="110" height="40" rx="4" fill="var(--c2)" fill-opacity="0.22" stroke="var(--c2)"/>
<rect x="505" y="140" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="160" y="188" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="275" y="188" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="390" y="188" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="505" y="188" width="110" height="40" rx="4" fill="var(--c2)" fill-opacity="0.22" stroke="var(--c2)"/>
</g>
<g font-size="14" text-anchor="middle">
<text x="215" y="69" fill="var(--ink)">positive</text><text x="330" y="69" fill="var(--mute)">negative</text><text x="445" y="69" fill="var(--mute)">negative</text><text x="560" y="69" fill="var(--ink)">negative?</text>
<text x="215" y="117" fill="var(--mute)">negative</text><text x="330" y="117" fill="var(--ink)">positive</text><text x="445" y="117" fill="var(--mute)">negative</text><text x="560" y="117" fill="var(--mute)">negative</text>
<text x="215" y="165" fill="var(--mute)">negative</text><text x="330" y="165" fill="var(--mute)">negative</text><text x="445" y="165" fill="var(--ink)">positive</text><text x="560" y="165" fill="var(--mute)">negative</text>
<text x="215" y="213" fill="var(--mute)">negative</text><text x="330" y="213" fill="var(--mute)">negative</text><text x="445" y="213" fill="var(--mute)">negative</text><text x="560" y="213" fill="var(--ink)">positive</text>
</g>
<text x="388" y="248" font-size="13" fill="var(--mute)" text-anchor="middle">each row: 1 positive and B - 1 = 3 in-batch negatives</text>
</svg>
<figcaption>One batch of 4 clicks. The shaded diagonal holds each row's positive, and every other cell is an in-batch negative. The cell with the thick border is user A against the soup recipe: user A never saw that video, so this negative may be wrong.</figcaption>
</figure>

**Why in-batch negatives.** They are free. The 4 videos were already embedded as positives for their own rows, so using them as negatives adds no tower passes. They are also the right kind of negative for retrieval. A random video from another row is usually of a different type: football or guitar against a pasta recipe. So pushing it away teaches broad preference: "does this user like this type of content?" Retrieval must answer exactly that question (See A4.5.3).

In-batch negatives also carry a bias. A popular video is clicked often, so it appears in many batches and is pushed away many times. The logQ correction removes that bias (See A4.4.4).

**Noisy negatives.** Look at row 1 again. The soup recipe is a negative for user A only because user D clicked it. User A never saw it. In the log, "not clicked" usually means "not shown", and that is different from "disliked". So every in-batch negative is a noisy label. User A likes cooking and might well like the soup recipe. For a random in-batch video this risk is small, because most random videos are of a different type. For a mined hard negative the risk is large. A hard negative is chosen for being close to what the user likes (See A4.5.3).

**Noisy positives.** Positives can be wrong too. An accidental click, or a click on a misleading thumbnail, enters the batch as a positive. The loss then pulls the user toward a video the user did not want. Noisy positives lower recall. So cleaning them is one of the fixes for low retrieval recall (See A4.10.3).

**When the labels arrive.** Labels become final at different times: a click after about 5 minutes, watch>30s after 5 to 30 minutes, and engagement after an hour or more. A 1 is final when the action happens. A 0 is final only when the time to act has passed (See A2.1.4).

So retrieval retrains on two schedules (See A8.5.2).

1. The online retrain runs every 6-12 hours on fresh logs. Fresh logs have incomplete labels: the newest rows have no final watch>30s or engagement label yet. So this run uses clicks only. It is a batch job, so no request waits for it.
2. The offline retrain runs weekly. It waits about 24 hours, so that the watch>30s and engagement labels in its window are complete.

The ranking model has only the weekly schedule, because it needs complete labels (See A8.5.2).

**The rule.** The two-tower model learns from clicked pairs, against the other rows' videos as negatives. Its retrain schedule follows the label delays: fast runs use clicks, and the slow run waits for complete labels.

**What goes wrong.** Training on clicks alone drifts toward clickbait. A misleading thumbnail earns clicks, and a click-only label cannot record that the user left after a few seconds. Between the weekly runs, watch time per click is the alarm. Clickbait drift makes the click rate rise and watch time per click fall (See A2.2.6). The weekly run on complete labels is the only correction for this drift. Running the online retrain more often makes the drift faster, because each run trains on the same click-only labels (See A8.5.3).

> KEY: A positive is a clicked pair. The negatives are the other rows' videos, B - 1 per row, free because they are already embedded. "Not clicked" usually means "not shown", so every negative is noisy. Fresh logs have incomplete labels, so the 6-12 hour retrain uses clicks only. The weekly retrain waits about 24 hours for complete labels.

#### Check yourself

1. Walk through a batch of 4 rows. For user A, which video is the positive and which are negatives? How many tower passes does the batch need, and why do the negatives cost nothing extra?
2. A news app trains a two-tower model on article clicks with in-batch negatives. It also wants to learn from shares, which can arrive a day after the click. It retrains every 6 hours. Which label can the 6-hour run use, and what does the app need in order to learn from shares?
3. In one batch, user A clicked a pasta recipe and user D clicked a soup recipe. Why is the soup video a poor negative for user A? Why does the same problem matter much more for mined hard negatives?

<details><summary>Answers</summary>

1. The pasta recipe is user A's positive. Football, guitar and soup, the other rows' clicks, are A's 3 in-batch negatives. The batch needs 8 tower passes: 4 users and 4 videos. The negatives cost nothing extra, because each one was already embedded as the positive of its own row.
2. The 6-hour run can use clicks only. A share can take a day, so a row from 6 hours ago with no share yet is not a true 0. The app needs a slower run that waits until the share labels are final, as the weekly offline retrain does here. Without it, the model learns only what gets clicked.
3. User A never saw the soup video, so "not clicked" does not mean "disliked". User A likes cooking and might like it, so pushing it away teaches the wrong thing. Random in-batch videos are usually of another type, so this case is rare. Mined hard negatives are chosen for being close to the user's taste, so many of them are videos like this one (See A4.5.3).

</details>

*Source: core A2.2 (Why Different Labels Per Stage); core A2.1 (Feedback Delay); core A8.5 (Training; Training Cadence); core A4.5 (Why Not: Retrieval and Ranking Need Different Negatives; What to Do Instead When Recall Is Too Low); core A4.4 (In-Batch Negatives; logQ Correction); review R01 #2, R01 #15, R02 #10.*

### A2.2.5 Watch time: raw duration vs completion rate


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

<figure class="viz" id="viz-A2-2-5-length">
<div class="ctl"><label for="s323">Video length</label><input type="range" id="s323" min="0" max="4" step="1" value="0"><output id="o323"></output></div>
<svg viewBox="0 0 720 226" role="img" aria-label="Raw seconds watched, completion rate and the watch over 30 seconds label for a viewer who watches five sixths of a video of the chosen length"></svg>
<figcaption>The viewer always watches five sixths (83%) of the video. Raw seconds grow with the video's length, the completion rate stays at 83%, and the watch&gt;30s label changes at the 30-second line.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-2-5-length'),svg=f.querySelector('svg'),r=f.querySelector('#s323'),o=f.querySelector('#o323');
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

**What this system trains.** The ranker's watch head predicts watch_duration > 30s, a binary label (See A2.2.1). Completion rate is tracked as a monitoring metric, not as a training label. Raw seconds favour long videos, and completion rate favours short ones. The fixed 30-second threshold is simpler, and it is what shipped.

The threshold still reads seconds. In the example, viewer A watched 25 seconds, so A's watch>30s label is 0. Viewer B's label is 1. Completion rate gives both viewers 83%.

A head that predicts raw seconds would also need a different loss. Seconds have no upper limit, so the head would need a regression loss such as MSE. In one batch example, the MSE on raw seconds is 156, while the click and engagement losses are 0.312 and 0.489. The weighted watch term is then 95% of the total loss (See A5.4.2).

> FIXED: Older notes gave this share as 94%, from a total that also held an L2 term of 5.0. Weight decay is applied by the optimizer, not added to the loss. So the share is 514.8 of 539.874, which is 95%.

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

*Source: core A2.2 (Watch Time Metric and Normalization); core A5.1 (Three Engagement Signals: Signal 2); core A5.4 (If watch time were predicted in seconds); qa Q5; review R02 #24.*

### A2.2.6 Watch time is the clickbait alarm


**The question.** Labels become final at different speeds (See A2.1.4). So the system retrains on two schedules: the retrieval model every 6-12 hours on clicks only, and both models weekly on complete labels (See A8.5.2). The online retrains use clicks only, so the model can drift toward clickbait between the weekly runs. Which metric detects that drift, and why not the click rate?

Watch time detects it. The click rate cannot, because clickbait drift makes the click rate go up.

A click-only model drifts toward clickbait (See A1.2.1). An honest video gets 5 clicks per 100 shown and 4 minutes per click: 1,200 seconds watched. A clickbait video gets 20 clicks and 6 seconds per click: 120 seconds watched. A click-only model's labels show 20 clicks against 5, so the model ranks the clickbait higher. Every online retrain ranks clickbait a little higher.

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
5. The online A/B test remains the ground truth. Validation metrics detect drift between retrains. Only an online experiment confirms the effect on real users (See A7.8).

<figure class="viz" id="viz-A2-2-6-alarm">
<div class="ctl"><button type="button" id="b326u">Clicks went up</button><button type="button" id="b326d">Clicks went down</button><label for="s326">Watch time per click</label><input type="range" id="s326" min="0" max="9" step="1" value="0"><output id="o326"></output></div>
<svg viewBox="0 0 720 220" role="img" aria-label="The change in watch time per click after one online retrain, against the 2 percent alarm threshold, with the reading that the direction of the clicks gives"></svg>
<figcaption>The start is the two-week example: clicks up, watch time per click down 23.1%. Move the slider and switch the click direction. The alarm depends on watch time alone, and the click direction distinguishes clickbait drift from other failures.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-2-6-alarm'),svg=f.querySelector('svg'),r=f.querySelector('#s326'),o=f.querySelector('#o326'),bu=f.querySelector('#b326u'),bd=f.querySelector('#b326d');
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

*Source: core A2.2 (Which Metric Is the Clickbait Canary; Monitoring setup; Feedback Delay and Online Training); core A1.2 (Business Objectives and Metrics); qa Q44; review R02 #6, R01 #2; weakness 05 (production debugging: the discrimination step).*

### A2.2.7 Human labels and label quality

> NOTE: Not in the notes yet. Core A2.2 and the outline cover this topic (overview.html).

#### What to remember

- Retrieval trains on one binary click label. The design accepts its noise for speed and volume, and each clickbait positive still costs a candidate slot. Ranking trains three heads: click, watch>30s, and a 4-class engagement softmax.
- The engagement head is read as P(any engagement) = 1 - P(none), never by its largest entry.
- A retrieval positive is a clicked user-video pair. Its in-batch negatives are the other rows' clicked videos: B - 1 per row, free because they are already embedded.
- A random in-batch video is usually of a different type, so in-batch negatives teach broad preference, which is retrieval's question.
- "Not clicked" usually means "not shown", so every negative is noisy. The risk grows the closer a negative is to the user's taste. Noisy clicks in the positives lower recall.
- Fresh logs have incomplete labels. So the 6-12 hour retrain uses clicks only, and the weekly retrain waits about 24 hours for complete labels (See A8.5.2).
- Raw seconds favour long videos: 25 s and 500 s are both 83% completion. Completion rate favours short videos: 15 seconds is 50% of a 30-second video and 2.5% of a 10-minute one. The system trains watch>30s and monitors completion rate.
- Clickbait drift raises the click rate. The alarm is watch time per click falling by more than 2% after an online retrain, while clicks rise.

## A2.3 Class imbalance

Positives are rare: how are they weighted, and how are the predicted probabilities corrected afterwards? A2.2 defined the labels. The engagement head is positive on only 2% of training rows. A head with rare positives can score well by predicting "no" for every row, and it then finds no positive at all. This module shows how a weight on the positive rows, pos_weight, makes a missed positive expensive. It counts what the weight changes in the gradient, which differs from what it changes in the loss. It also names the cost: the head's probabilities become too high, so they must be corrected before the serving blend reads them. Negative downsampling, met in A2.1.5, is the other tool for the same problem.

### A2.3.1 Imbalanced labels: pos_weight


**The question.** One head has rare positives. How do you make its positive rows count more? And why is a weight that makes the positives dominate the loss still the right fix?

pos_weight is one number passed to a head's BCE loss. It counts every positive row of that head N times.

```
plain BCE          positive row costs   -log(p)
pos_weight = N     positive row costs   -N x log(p)
                   negative row costs   -log(1 - p)      # unchanged
```

In PyTorch it is one argument: `nn.BCEWithLogitsLoss(pos_weight=torch.tensor([10.0]))`.

**Why it exists.** With rare positives, a head can score well by predicting "no" for every row. At 2% positives that head is 98% accurate and finds no positive at all. It is accurate and useless. pos_weight makes a missed positive expensive. Its default value is negatives / positives, which is 98 / 2 = 49 at 2% positives.

> EXAMPLE: One batch of 256 rows for a binary head: 23 positives and 233 negatives, so 9% positive. The head has learned little so far. Its losses match a prediction of about p = 0.10 for every row.
>
> | | 23 positives | 233 negatives |
> |---|---|---|
> | Loss per row | -log(p) = 2.30 | -log(1 - p) = 0.104 |
> | Total loss | 52.97 | 24.15 |
> | Share of the loss | 69% | 31% |
> | Push per row | 1 - p = 0.900 | p = 0.0985 |
> | Total push | 23 x 0.900 = 20.70 | 233 x 0.0985 = 22.95 |
> | Share of the push | 47% | 53% |

The push is the size of a row's gradient at the head's logit, `|p - y|` (See A5.2.4). The update to the weights is built from the pushes. The loss values never enter it. So the push is the number to count.

The mechanism has five steps.

1. The loss function computes each row's loss. A positive row costs -log(0.10) = 2.30, because the head gives it a low p. A negative row costs only 0.104, because its low p is already close to its label 0.
2. So the 23 positives hold 52.97 of the 77.12 total loss, 69%. Read by loss, the positives already dominate.
3. Backpropagation computes each row's push. A positive's push is 1 - p = 0.900. A negative's push is p = 0.0985, about 9 times smaller.
4. So the 23 positives give 20.70 of push and the 233 negatives give 22.95. The positives are 9% of the rows and already supply 47% of the gradient, about half.
5. pos_weight = N multiplies each positive's loss and each positive's push by N. At N = 10 the positives give 207.0 of push against 22.95, which is 90% of the gradient. Their loss share rises from 69% to 96%: 529.7 of 553.85.

<figure class="viz" id="viz-A2-3-1-posweight">
<div class="ctl"><label for="s543">pos_weight N</label><input type="range" id="s543" min="0" max="5" step="1" value="0"><output id="o543"></output></div>
<svg viewBox="0 0 700 300" role="img" aria-label="Share of the rows, of the loss and of the gradient that comes from the 23 positives of a batch of 256, as pos_weight changes"></svg>
<figcaption>A batch of 23 positives and 233 negatives. At N = 1 the positives already hold 69% of the loss and 47% of the gradient. At N = 10, about this batch's negatives / positives, they give 90% of the gradient.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-3-1-posweight'),svg=f.querySelector('svg'),r=f.querySelector('#s543'),o=f.querySelector('#o543');
const NV=[1,2,3,5,10,20],NP=23,NN=233,LP=52.97,LN=24.15,QP=0.9,QN=0.0985,X0=190,W=470;
const GP=NP*QP,GN=NN*QN;
const draw=()=>{const n=NV[+r.value];o.textContent=n;
const R=[{k:'Rows',a:NP,b:NN,s:'23 positives and 233 negatives'},
{k:'Loss',a:n*LP,b:LN,s:`positives ${n} x 52.97 = ${(n*LP).toFixed(2)}, negatives 24.15`},
{k:'Gradient (push)',a:n*GP,b:GN,s:`positives ${n} x 23 x 0.900 = ${(n*GP).toFixed(2)}, negatives 233 x 0.0985 = ${GN.toFixed(2)}`}];
const gs=100*n*GP/(n*GP+GN);
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">pos_weight N = ${n}: a positive costs -${n} x log(p), a negative still costs -log(1 - p).</text>
<text x="8" y="46" font-size="15" fill="var(--c2)">The positives are 9% of the rows and give ${gs.toFixed(0)}% of the gradient.</text>
<rect x="${X0}" y="62" width="14" height="12" fill="var(--c2)" fill-opacity="0.75"/><text x="${X0+20}" y="73" font-size="13" fill="var(--ink)">positives</text>
<rect x="${X0+110}" y="62" width="14" height="12" fill="var(--c1)" fill-opacity="0.5"/><text x="${X0+130}" y="73" font-size="13" fill="var(--ink)">negatives</text>
<text x="${X0+W/2}" y="84" text-anchor="middle" font-size="13" fill="var(--mute)">half</text>`;
R.forEach((q,i)=>{const yy=94+i*66,sh=q.a/(q.a+q.b),wa=W*sh,wb=W-wa;
g+=`<text x="8" y="${yy+19}" font-size="14" fill="var(--ink)">${q.k}</text>
<rect x="${X0}" y="${yy}" width="${wa.toFixed(1)}" height="28" fill="var(--c2)" fill-opacity="0.75"/>
<rect x="${(X0+wa).toFixed(1)}" y="${yy}" width="${wb.toFixed(1)}" height="28" fill="var(--c1)" fill-opacity="0.5"/>
<line x1="${X0+W/2}" y1="${yy-4}" x2="${X0+W/2}" y2="${yy+32}" stroke="var(--ink)" stroke-dasharray="3 3" stroke-opacity="0.7"/>`;
if(wa>=40)g+=`<text x="${X0+6}" y="${yy+19}" font-size="13" fill="var(--ink)">${(100*sh).toFixed(1)}%</text>`;
if(wb>=40)g+=`<text x="${X0+W-6}" y="${yy+19}" text-anchor="end" font-size="13" fill="var(--ink)">${(100-100*sh).toFixed(1)}%</text>`;
g+=`<text x="${X0}" y="${yy+46}" font-size="13" fill="var(--mute)">${q.s}</text>`});
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Read pos_weight as a statement of priority.** At N = 1 the gradient is already split about half and half. So pos_weight does not bring the head to a 50/50 balance. It goes past that balance on purpose, to 90% at N = 10. The team states that finding the rare positive matters more than being exactly right about the many negatives. The head then learns what distinguishes a positive, instead of learning that almost every row is negative. The price is calibration, described below.

> WEAK: These two are easy to confuse: the share of the loss and the share of the gradient. pos_weight = 10 raises the positives' loss share from 69% to 96%, which looks like making the imbalance worse. The weights change by the gradient, so count the push instead: the positives' share moves from 47% to 90%. The test questions: how large is each row's push, and how many rows have it?

**pos_weight works inside one head.** It multiplies only the positive rows inside one head's loss. A task weight multiplies a whole head's loss, positives and negatives alike, so it works between heads (See A5.4.4). Both tools correct the same rare-positive problem. So a system picks one of them for a rare head. This system uses inverse-frequency task weights 2.0 / 3.3 / 50.0 and no pos_weight. The alternative puts pos_weight inside each head and sets the task weights by priority only.

> FIXED: Earlier versions of this knowledge base taught inverse-frequency task weights and pos_weight as two separate fixes for rare positives, and never said to pick one. Used together on a head with 2% positives, they count one positive about 50 x 49 = 2,450 times instead of about 50 (See A5.4.4). The running example now uses task weights only.

**The engagement head uses a per-class weight.** pos_weight is a parameter of the BCE loss, and BCE has one positive class. The engagement head is a 4-class softmax trained with CrossEntropyLoss. Its equivalent is a per-class weight: the loss of each row is multiplied by the weight of that row's true class.

**What pos_weight costs: calibration.** A head trained with pos_weight over-predicts, so its probabilities are inflated on purpose. The blend at serving reads them as real probabilities (See A5.5.1). So a calibration step after the head must map each output back to the real rate before the blend (See A5.5.2). For pos_weight 10 on data at the real positive rate, an output of 0.50 maps back to about 0.09 (See A7.5.3). No rank metric shows the problem. AUC and nDCG depend only on the order of the scores, and the calibration map is monotone: it keeps the order. So AUC and nDCG cannot show whether the step was skipped.

**The rule.** pos_weight multiplies the positive rows inside one head's BCE loss. Its default is negatives / positives. Read it as a priority: it moves the positives from about half of the gradient to most of it. For a rare head, use pos_weight or inverse-frequency task weights, never both. Recalibrate a head trained with pos_weight before the blend.

**What goes wrong.**

- Stacking both corrections counts a positive about 2,450 times at 2% positives, against about 50 with one of them.
- Skipping the recalibration leaves the head's outputs inflated. In the blend, an inflated head acts as if its blend weight were larger, and the order of the candidates changes (See A5.5.2).
- Judging pos_weight by the loss share. At N = 10 the positives hold 96% of the loss, so the imbalance looks worse. The gradient share, 90%, is the number that describes the update.

> KEY: pos_weight counts each positive row of one BCE head N times. In the batch of 23 positives and 233 negatives, the positives already give 47% of the gradient at N = 1. At N = 10 they give 90%. It states a priority and acts inside one head. It inflates the head's probabilities, so the head is recalibrated before the blend.

**Same pattern elsewhere.** An online store's purchase head has 1% positives. Its default pos_weight is 99 / 1 = 99. The same choice applies there: pos_weight inside the head, or an inverse-frequency task weight of 100, and only one of them. In general, a weight on the positive rows states how much finding a rare positive matters, and the probabilities it inflates are corrected before use.

#### Check yourself

1. In the batch above, the head predicts about p = 0.10 for every row. Walk through why the 23 positives already supply about half the gradient at pos_weight 1. Then compute their share at pos_weight 5.
2. An online store's purchase head has 1% positives. The team sets the inverse-frequency task weight 100 and also adds pos_weight at its default value. How many times does one purchase row count? What should the team change?
3. A teammate trains the click head with pos_weight 10. After adding a calibration step, they see that the head's AUC did not change, and they conclude that the step was not needed. What is wrong with this reasoning?

<details><summary>Answers</summary>

1. A positive's push is 1 - p = 0.900, and a negative's push is p = 0.0985. The 23 positives give 23 x 0.900 = 20.70, and the 233 negatives give 233 x 0.0985 = 22.95. So the positives supply 20.70 / 43.65 = 47% of the gradient, about half, while being 9% of the rows. Each positive pushes about 9 times harder, because the head is wrong about it. At pos_weight 5 the positives give 5 x 20.70 = 103.5 against 22.95, which is 103.5 / 126.45 = 82%.
2. The default pos_weight is negatives / positives = 99 / 1 = 99. With the task weight 100 on top, one purchase row counts 100 x 99 = 9,900 times, while a purchase negative counts 100 times. Both tools correct the same rarity, so the rarity is corrected twice. The team should keep one: the task weight 100 with no pos_weight, or pos_weight 99 with a task weight set by priority only.
3. AUC depends only on the order of the scores. The calibration map keeps the order, so AUC reads the same with or without it. The blend reads the values. Without calibration, a raw 0.50 enters the blend where the real rate is about 0.09. So the head acts as if its blend weight were larger (See A5.5.2). A value metric such as log loss, or a reliability diagram, shows the difference (See A7.5.2).

</details>

*Source: core A2.3 (Handling class imbalance inside a task: pos_weight; Multi-Task Loss); core A5.4 (One correction for rare positives, not both); core A7.5 (Connection to pos_weight; How to calibrate a head); qa Q80; review R02 #20; trajectory (The Central Pattern: Concept vs Mechanism).*

### A2.3.2 Negative sampling for ranking training data

> NOTE: Not in the notes yet. Core A2.3 and the outline cover this topic (overview.html).

### A2.3.3 Class weighting vs downsampling: which and when

**The question.** Three tools correct rare positives: negative downsampling, pos_weight and an inverse-frequency task weight. What does each one act on, which ones inflate a head's probabilities, and which does this system use?

| Tool | Acts on | Inflates the head's probabilities? | How it is undone | Used in this system? | Taught in |
|---|---|---|---|---|---|
| Negative downsampling | the training data: every positive is kept, and each negative with probability w | yes. The click head trains at 50% clicks, so it outputs 0.50 for an average video whose real chance is 0.085 | a calibration step after the head. For the click head, `r x p / (r x p + 1 - p)` with r = w = 0.093 maps 0.50 back to 0.085. The watch and engagement heads need Platt scaling or isotonic regression at the real rate | yes, w = 0.093: one non-click kept per click | See A2.1.5, A7.5.3 |
| pos_weight (class weighting) | the positive rows inside one head's BCE loss, each counted k times | yes. With k = 10 at the real rate, an output of 0.50 maps back to about 0.09 | the same formula with r = 1 / k. With downsampling as well, r = w / k | no | See A2.3.1 |
| Inverse-frequency task weight | a whole head's loss, positive and negative rows alike, between heads | no: it scales positive and negative rows by the same factor, so the head's loss is still minimized at the true probability | nothing to undo | yes: 2.0 / 3.3 / 50.0 | See A5.4.4 |

**How to read it.**
- **One correction for the rarity of a head.** pos_weight and inverse-frequency task weights correct the same rarity. Used together at 2% positives, they count an engagement positive about 50 x 49 = 2,450 times, against about 50 with one of them (See A5.4.4). So this system uses task weights and no pos_weight.
- **Downsampling runs first.** The task weights are computed from the rates of the downsampled training set: 50%, 30% and 2%. So a retrain that changes w changes both the task weights and the calibration. Record w with the model.
- **Recalibrate every inflated head before the blend.** The blend adds the head outputs as values, so an inflated head acts as if its blend weight were larger (See A5.5.2). AUC cannot show a skipped calibration, because the calibration map keeps the order.
- **Which and when.** Both downsampling and class weighting can set a 1:1 class ratio, with the same correction. Here w = 0.093 trains on 17 rows per 100 impressions. Class weighting with k = 91.5 / 8.5 = 10.8 trains on all 100, with the same r = 0.093. So downsampling saves compute, and class weighting keeps every negative.
  - **Mild imbalance, such as 30% positive:** use class weighting, or nothing. A 1:1 downsample keeps 60% of the rows and discards 57% of the negatives.
  - **Severe imbalance at scale, about 1% positive:** downsample the negatives and correct. A 1:1 downsample keeps 2 rows per 100, and most of the dropped negatives are easy rows that add almost nothing to the gradient.
- **Upsampling.** Duplicating each positive k times gives the same loss as pos_weight = k, at more compute. Upsampling negatives moves the ratio further from balance.

**The rule.** Use one correction for the rarity of each head: inverse-frequency task weights or pos_weight, never both. Recalibrate any head whose probabilities are inflated before the blend, with the correction that matches what was done in training.

#### Check yourself

1. Walk through the click head of this system. Which tools act on it? What does it output for an average video, and which step maps that output back before the blend?
2. An ads team's log has 8.5% clicks. It downsamples negatives at w = 0.093, trains its click head with pos_weight 10, and uses no task weights. Its calibration step uses r = 0.093. What should r be, and what does the wrong r do to an average ad?

<details><summary>Answers</summary>

1. Negative downsampling keeps one non-click per click, so the training set is 50% clicks. The task weight 2.0 multiplies the whole click loss, and there is no pos_weight. So the head outputs about 0.50 for an average video, whose real click chance is 0.085. The calibration step after the head uses r = w = 0.093 and maps 0.50 back to 0.085 before the blend.
2. r should be w / k = 0.093 / 10 = 0.0093. In training, each click counts 10 times and the classes are 1:1, so the head outputs about 10 / 11 = 0.909 for an average ad. With r = 0.0093 the step maps 0.909 back to 0.085. With r = 0.093 it maps 0.909 to about 0.48, so the corrected odds are 10 times too high. The click term then counts far more in any blend than its weight says.

</details>

*Source: core A2.3 (Ranking Training Data: Impressions, Negatives and Downsampling; Class Weighting vs Downsampling: Which and When; Focal Loss and Upsampling Positives; What pos_weight costs: calibration); core A5.4 (Task Weighting Strategies: Inverse Frequency Weighting; Use inverse-frequency task weights or pos_weight, never both); core A5.5 (Loss weights and blend weights are different numbers); core A7.5 (How to calibrate a head); review R02 #20, #44, #46, #47.*

#### What to remember

- pos_weight counts each positive row of one BCE head N times. Its default is negatives / positives: 49 at 2% positives.
- Count the push, not the loss. In a batch of 23 positives and 233 negatives at p = 0.10, the positives hold 69% of the loss and already give 47% of the gradient at N = 1.
- At N = 10 the positives give 90% of the gradient. So pos_weight states a priority: finding the rare positive matters more than being exact on the many negatives.
- pos_weight acts inside one head, and a task weight acts between heads. For a rare head use one of them, never both: together they count a positive about 2,450 times at 2% positives.
- This system uses inverse-frequency task weights 2.0 / 3.3 / 50.0 and no pos_weight. The 4-class engagement head would use a per-class weight.
- A head trained with pos_weight over-predicts, so it is recalibrated before the blend. AUC and nDCG cannot show a skipped calibration, because the calibration map keeps the order.
- Negative downsampling and pos_weight both inflate a head's probabilities. For the click head, one formula undoes both, with r = w / k. Downsampling saves compute, and class weighting keeps every row (See A2.3.3).
