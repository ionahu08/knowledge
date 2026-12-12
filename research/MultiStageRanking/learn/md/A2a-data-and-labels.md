# A2 Training data and labels

The models of this system learn from logged user actions. This section turns those logs into training data: the raw data and its sampling, the labels and when they are final, rare positives, the biases of logged data, drift, and a split by time without leakage.

**How this section fits.** A1 named the three signals the system learns from: click, watch time and engagement (See A1.3.1). It also showed that a label is not a business goal (See A1.3.3), and it fixed the funnel that the data must feed (See A1.2). This section answers one question: how do raw logs become training rows that are valid, final and free of the future? Module A2.1 reduces more than 100 million daily interactions to a training sample, and shows when each label is final. Module A2.2 defines the labels of each stage. Module A2.3 handles positives that are rare. Modules A2.4 and A2.5 show how position, selection and drift distort the data. Module A2.6 splits the data by time and removes leakage. Later sections build on all six modules. A3 computes the features of these rows (See A3). Retrieval trains on the click label (See A4), and ranking trains three heads on the labels of A2.2 (See A5). Evaluation needs the time split and labels that are final (See A7).

## A2.1 Raw data, collection and sampling

What arrives from production, and how does it become a dataset that training can handle? A1 named the signals the system learns from. This module starts with what production records: an event every time a user acts on a video, more than 100 million interactions a day. It follows one event through the pipeline stages that turn it into a training row. Next it shows the streaming path that keeps counters current, and what serving logs so that actions can be joined to impressions. Then it shows when each label is final, because a label read too early is wrong. Finally it cuts the daily volume in two steps. A 10% sample keeps the log's click rate, and a second step removes most of the non-clicks. That second step is why these notes quote two click rates, 8.5% and 50%.

**Builds on:** the three signals and their labels (See A1.3.1).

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

**The question.** How does one logged event reach the serving features within minutes and the training tables within hours? And what breaks when one part of that path stops?

A nightly batch job cannot do it alone. It makes every feature up to a day old. Take a video that starts to rise at 09:00. Until the next nightly run, the ranker reads yesterday's count for it. So events flow through a streaming pipeline: a chain of jobs that handles each event within seconds or minutes of its arrival.

> EXAMPLE: User_A clicks the cooking video at 12:00:05 (See A2.1.1). Three jobs need that one click.
>
> | Job | What it does with the click | When it needs the click |
> |---|---|---|
> | Counter job | adds 1 to "clicks on this video in the last 5 minutes" | within seconds, for the next request |
> | Label join | writes click = 1 on the 12:00 impression | when the 5-minute click window closes |
> | Monitoring | adds 1 to the click count of the hour | within minutes |

The pipeline has a fixed order of parts:

```
client and server events -> event log (Kafka) -> stream processor (Flink or Spark Streaming)
                                                   -> online store (Redis): serving features
                                                   -> offline store (HDFS or S3): training tables
```

1. **The event log stores every event first.** The app and the servers send each event to an event log, such as Kafka. The log keeps every event durably and in order. Many consumers read it independently: the counter job, the label join and monitoring. A traffic spike fills the log, and the consumers catch up later. So the app and the servers never wait for a slow consumer. After a bug fix, a job can replay the log from an earlier point and recompute its results.
2. **The stream processor cleans each event.** The stream processor, such as Flink or Spark Streaming, reads the log. It checks that each event has the expected fields. It drops a second copy of an event with the same event ID, and it drops bot traffic (See A2.1.3).
3. **The processor computes windowed aggregates.** A windowed aggregate is a count or a list over a recent period: clicks in the last 5 minutes, the last 10 videos a user clicked, views per hour. Each window uses the event's own timestamp, the time the action happened. Take a click made at 11:59:58 that reaches the processor at 12:00:03. It is counted in the 11:55-12:00 window, because it happened there.
4. **The processor joins actions onto impressions.** Each impression waits for its collection window: the time the pipeline allows for its actions to arrive (See A2.1.4). When the 5-minute click window closes, the row goes to the training table. The retrieval retrain runs every 6-12 hours, and it reads closed rows only.
5. **The processor writes each result twice.** One computation writes to the online store and to the offline store. The online store is a key-value store, such as Redis, that serving reads in milliseconds. The offline store, such as HDFS or S3, holds the training tables. So training and serving read values made by the same code. That prevents training-serving skew: the same feature computed one way in training and another way at serving (See A2.6.5).

<figure class="viz" id="viz-A2-1-2-stream">
<svg viewBox="0 0 720 262" role="img" aria-label="The streaming pipeline: the app and servers send events to an event log; a stream processor cleans them, computes windows by event time and joins actions onto impressions; one computation writes to an online store for serving and an offline store for training">
<defs><marker id="arr-A2-1-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="4" y="96" width="112" height="62" rx="8"/>
<rect x="146" y="96" width="132" height="62" rx="8"/>
<rect x="308" y="70" width="186" height="114" rx="8"/>
</g>
<rect x="548" y="18" width="168" height="80" rx="8" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/>
<rect x="548" y="156" width="168" height="80" rx="8" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="60" y="122">app and</text><text x="60" y="142">servers</text>
<text x="212" y="122">event log</text><text x="212" y="142" fill="var(--mute)" font-size="13">such as Kafka</text>
<text x="401" y="94" font-weight="700">stream processor</text>
<text x="632" y="42" font-weight="700">online store</text><text x="632" y="62" fill="var(--mute)" font-size="13">key-value, such as Redis</text><text x="632" y="82" font-size="13">serving reads it</text>
<text x="632" y="180" font-weight="700">offline store</text><text x="632" y="200" fill="var(--mute)" font-size="13">such as HDFS or S3</text><text x="632" y="220" font-size="13">training tables</text>
</g>
<g font-size="13" fill="var(--ink)">
<text x="322" y="120">1. clean, drop duplicates</text>
<text x="322" y="144">2. window by event time</text>
<text x="322" y="168">3. join actions on impressions</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A2-1-2)">
<path d="M118 127 H142"/><path d="M280 127 H304"/>
<path d="M496 108 C 520 108, 520 58, 544 58"/><path d="M496 148 C 520 148, 520 196, 544 196"/>
</g>
<text x="632" y="132" text-anchor="middle" font-size="13" fill="var(--mute)">one computation, two writes</text>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="212" y="184">other jobs read it too:</text><text x="212" y="202">monitoring, replays</text>
</g>
<text x="4" y="254" font-size="13" fill="var(--mute)">A row reaches the offline store only after its collection window closes.</text>
</svg>
<figcaption>One event, left to right. The event log keeps every event, and several jobs read it. The processor computes each value once and writes it to both stores.</figcaption>
</figure>

**Two processors.** The two named above handle events in different ways.

| Processor | How it handles events | Delay | Fits when |
|---|---|---|---|
| Flink | one event at a time, with state kept inside the job | under a second | features must update within seconds |
| Spark Streaming | micro-batches: events grouped into small batches | seconds | the batch pipeline already runs on Spark, so one API serves both |

Both rows are unverified summaries. Check them against each system's documentation.

**The rule.** Store every event in the log first. Then clean it, count it in the window of its own timestamp, and join it onto its impression. Write each result to both stores from one computation. A row reaches training only after its collection window closes.

**What goes wrong.** Each part has its own failure.

- **A lagging stream job.** The counters stop updating, so a rising video looks flat. An alert on the time since the last update finds the lag (See A3.1.5).
- **The log or the processor is down.** Serving then falls back to cached features from up to 1 hour ago (See A8.8.1).
- **A stopped label consumer.** Impressions keep arriving, and their actions are never joined. When each window closes, the row is written with 0 labels. So real clicks become false negatives: rows labelled 0 whose true label is 1.
- **Two code paths.** A batch job for training and a separate service for serving can compute the same feature differently. Then the model learns from one value and receives another at serving (See A2.6.5).

> KEY: The event log stores every event once, and many jobs read it. The processor computes each value once and writes it to the online and the offline store. So serving is fresh within minutes, and training reads the same values a few hours later.

#### Check yourself

1. Follow User_A's click at 12:00:05 through the pipeline. When can the next request read the new click count, and when does the training table get the row?
2. A news app counts reads per article with one nightly batch job. A story breaks at 09:00 and is read widely within the hour. What read count does the ranker see at 10:00, and what changes with a streaming pipeline?
3. The label consumer stops for 2 hours while impressions keep arriving. What happens to the rows of those 2 hours, and how can the team repair them after the fix?

<details><summary>Answers</summary>

1. The app sends the click to the event log within seconds. The processor checks it, drops any duplicate and adds it to the 5-minute click count. It writes the new count to the online store, so the next request reads it within seconds. The label join writes click = 1 on the 12:00 impression. When the click window closes at about 12:05, the row goes to the training table. The next retrieval retrain, within 6-12 hours, reads it.
2. The ranker sees the count from the last nightly run, which was made before the story existed. So the story looks like it has no reads. A streaming pipeline adds each read to the counter within minutes. So at 10:00 the ranker sees the morning's reads.
3. The actions of those rows are never joined. When each window closes, the row is written with 0 labels, so real clicks become false negatives. The event log still holds the click events. So after the fix, the team replays the log for those 2 hours and recomputes the labels.

</details>

*Source: core A2.1 (Streaming Data Pipeline); review R02 #47.*

### A2.1.3 Data collection: what to log, and how labels are joined

**The question.** Which events must be logged before any model is trained? What does one impression record hold? And how do the actions that come later become the labels of that impression?

**Start from the model's needs.** List what each model needs, then the event that supplies it, then whether that event is logged today. An event that is not logged today cannot become a label or a feature for a model trained next month. So logging starts before modeling.

| The model needs | Supplied by | If it is missing |
|---|---|---|
| ranking negatives: shown and not clicked (See A2.3.2) | the impression log | only clicks exist, so the click head cannot learn the chance of a click on a shown video |
| click, watch>30s and engagement labels (See A2.2.1) | action events: click, watch progress, like, share, rewatch | the head for that signal cannot be trained |
| the slot, for position bias (See A2.4.1) | the slot in the impression record | the slot cannot be a feature, and propensity weighting has no input |
| which model chose the impression | the model version in the impression record | logs from two models mix, and the feedback loop cannot be traced (See A2.4.2) |
| the features the model saw | a feature snapshot at serving | training recomputes them later, which risks leakage and skew |
| users, videos and creators | profile and metadata tables | cold-start sources have nothing to use (See A4.8.1) |

Propensity weighting means weighting each click by 1 / the chance that the video was seen or shown (See A2.4.1). It needs that chance logged at the moment of the decision.

**The impression is the base record.** Every training row starts from an impression, not from a click. A ranking negative is a video that was shown and not clicked, so only the impression log holds it.

> EXAMPLE: The impression record of User_A's cooking video at 12:00 on Aug 10 (See A2.1.1).
>
> | Field | Why it is logged |
> |---|---|
> | request ID, user ID, video ID, timestamp | the join key for the actions, and the date for the split (See A2.6.1) |
> | slot and the page it appeared on, such as the home feed | position bias (See A2.4.1) |
> | the model version of each stage | which model produced this part of the log |
> | the retrieval source | recall and coverage per source (See A4.7.1) |
> | P(shown), only when the slot comes from exploration traffic | the propensity for weighting (See A2.4.4) |
> | the feature snapshot, or a pointer to it | training reads the values that serving used |

**How actions become labels.** Four steps, each with its actor.

1. The serving system writes the impression record at 12:00, with its request ID.
2. The app sends each action as its own event: the click at 12:00:05, the watch progress, the like. Each event carries the same request ID and video ID.
3. The label join performs a left join from impressions to actions on those two IDs. A left join keeps every row of the left table, here the impressions. It attaches the matching rows of the right table, here the actions. An impression with no matching action keeps empty action fields.
4. The join writes the labels. User_A's row gets click = 1, watch>30s = 1 and engagement = like. A row with no matching action becomes a negative. But it becomes a negative only after its collection window has closed, because a late action may still arrive (See A2.1.4).

<figure class="viz" id="viz-A2-1-3-join">
<svg viewBox="0 0 720 300" role="img" aria-label="A left join of three impressions with five action events on request ID, and the labelled rows it produces after the collection windows close">
<defs><marker id="arr-A2-1-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="4" y="18" font-size="14" font-weight="700" fill="var(--ink)">Impressions (left table)</text>
<text x="404" y="18" font-size="14" font-weight="700" fill="var(--ink)">Action events (right table)</text>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="4" y="28" width="330" height="28" rx="4"/><rect x="4" y="60" width="330" height="28" rx="4"/><rect x="4" y="92" width="330" height="28" rx="4"/>
<rect x="404" y="28" width="312" height="22" rx="4"/><rect x="404" y="53" width="312" height="22" rx="4"/><rect x="404" y="78" width="312" height="22" rx="4"/><rect x="404" y="103" width="312" height="22" rx="4"/><rect x="404" y="128" width="312" height="22" rx="4"/>
</g>
<g font-size="13" fill="var(--ink)">
<text x="14" y="47">r1  User_A  cooking video  12:00</text>
<text x="14" y="79">r2  User_B  football video  12:00</text>
<text x="14" y="111">r3  User_C  guitar video  12:00</text>
<text x="414" y="44">r1  click at 12:00:05</text>
<text x="414" y="69">r1  watched 4 minutes</text>
<text x="414" y="94">r1  like at 12:06</text>
<text x="414" y="119">r3  click at 12:00:06</text>
<text x="414" y="144">r3  left after 6 seconds</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A2-1-3)"><path d="M169 124 V176"/><path d="M560 154 C 560 168, 480 168, 420 180"/></g>
<text x="190" y="158" font-size="13" fill="var(--mute)">left join on request ID and video ID</text>
<text x="4" y="200" font-size="14" font-weight="700" fill="var(--ink)">Labelled rows, written after each collection window closes</text>
<rect x="4" y="210" width="712" height="24" rx="4" fill="var(--c4)" fill-opacity="0.18" stroke="var(--line)"/>
<rect x="4" y="238" width="712" height="24" rx="4" fill="var(--soft)" stroke="var(--mute)" stroke-dasharray="4 3"/>
<rect x="4" y="266" width="712" height="24" rx="4" fill="var(--c3)" fill-opacity="0.18" stroke="var(--line)"/>
<g font-size="13" fill="var(--ink)">
<text x="14" y="227">r1  click 1, watch&gt;30s 1, engagement like</text>
<text x="14" y="255">r2  no matching action: click 0, watch&gt;30s 0, engagement none, written only after the windows close</text>
<text x="14" y="283">r3  click 1, watch&gt;30s 0, engagement none</text>
</g>
</svg>
<figcaption>Illustration. The left join keeps all three impressions. r2 has no matching action, so its 0 labels are written only once its windows have closed.</figcaption>
</figure>

**Log and wait.** The serving system saves the feature values that the model used, together with the impression. Training waits for the labels. Then it reads the saved values, instead of recomputing them from today's tables.

- Recomputing later reads values that changed after the impression. That is feature leakage (See A2.6.3).
- Recomputing with different code gives values that serving never used. That is training-serving skew (See A2.6.5).
- The cost is storage. Also, a new feature has no logged history until it has been logged for a while. Its past values must then be computed point-in-time: from data before each row's timestamp only (See A2.6.4).

**Log quality.** Five checks keep the log usable.

- **Duplicates.** A client retry sends the same event twice. Deduplicate by event ID, or one click counts as two.
- **Served is not seen.** The server logs what it sent, and the client logs what was displayed. A served video that the user never scrolled to becomes a false negative. So prefer client view events for impressions when they exist.
- **Lost events.** An app that is closed before it sends its events drops those actions. That turns positives into negatives.
- **Bots and invalid traffic.** The cleaning job removes them before labeling (See A2.1.1).
- **Volumes per event type.** A monitoring job tracks how many events of each type arrive. Clicks falling while impressions stay flat points at logging, and not at the model (See A7.7.3).

**Privacy and retention.** Log only what users consented to, and support deletion on request. The retention limit on raw logs also limits the training period. A model cannot train on months of history that were not kept.

**The rule.** Decide what each model needs before training it, and log those events now. Make the impression the base record, with its join key, slot, model versions, source, propensity and feature snapshot. Join the actions onto it, and write a 0 only after the window closes.

**What goes wrong.** Each missing field removes one later use, as the first table shows. Without the impression log, the system has clicks and no negatives. Without the slot, position bias cannot be corrected. Without the feature snapshot, training recomputes features and risks leakage and skew. And each quality problem changes labels: a duplicate doubles a click, and a lost or unseen event writes a 0 where the user would have acted.

> KEY: A training row starts from an impression record, not from a click. The actions are joined onto it by request ID and video ID, and a missing action becomes a 0 only when the window closes. The record also saves the features that serving used, so training never recomputes them.

#### Check yourself

1. Walk through how User_A's 12:00 impression gets its three labels. Which records are joined, on which key, and when may a missing action be written as 0?
2. An online store wants to train a model of "purchase, given that the product was shown" next quarter. Today it logs only purchases and product page views. What must it log first, and why can it not train the model now?
3. Clicks per hour fell 10% overnight, impressions stayed flat, and no model changed. Where do you look first, and why?

<details><summary>Answers</summary>

1. The serving system writes the impression record with its request ID. The app sends the click, the watch progress and the like as separate events, each with the same request ID and video ID. The label join does a left join from the impression to these events on the two IDs. It writes click = 1, watch>30s = 1 and engagement = like. A missing action may be written as 0 only after that label's collection window has closed.
2. It must log impressions: every product shown in a list, with its slot and the model version. Today it has only positives, the purchases. A purchase model also needs the products that were shown and not bought. Those rows do not exist yet, so the model cannot be trained until the impression log has run for a while.
3. Look at logging first. Fewer clicks with the same number of impressions can come from click events that were lost before they were sent. No model changed, so the model is the less likely cause. The volume per event type points at the click events. The next check is the client that sends them.

</details>

*Source: core A2.1 (Data Collection: What to Log and How Labels Are Joined; Feature logging at serving ("log and wait")); review R02 #45.*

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

**Same pattern elsewhere.** An online store trains on the label "purchased and not returned". Purchases happen within 7 days of the impression, and returns within 30 days of the purchase. A nightly job that trains on yesterday's impressions gets mostly false 0s, because most purchases have not happened yet. Some of its 1s will also be returned later. So the store trains the full label only on impressions older than 37 days. It uses a faster signal, such as add-to-cart, for frequent training (See A1.3.2).

#### Check yourself

1. A video is shown at 12:00. Walk through when each of its three labels becomes final. Why can a training job at 12:10 trust a click 0 but not an engagement 0?
2. A loan model labels a loan "defaulted" after 90 days of missed payments. The team retrains every night on loans issued in the past week. What default rate do those rows show, and what would you change?
3. An offline test set is exported with its last day's rows included, before their engagement labels are final. What happens to the measured engagement rate, and how do you fix the export?
4. A teammate asks why the system needs a watch-time alarm at all. Start from label delay and walk the chain to the alarm.

<details><summary>Answers</summary>

1. The click label is final at about 12:05. The tap comes within seconds, and the pipeline collects click labels after about 5 minutes. The watch>30s label is final when watching stops, between 12:05 and 12:30. Engagement takes an hour or more. At 12:10 the click window has closed, so a click 0 is final. The engagement window is still open, so an engagement 0 may still become a like or a share.
2. No loan issued in the past week can have 90 days of missed payments. So every one of those rows is labelled "not defaulted", and the rows show a default rate of zero. All the future defaults among them are false 0s. Train the default label only on loans older than 90 days. For frequent retraining, use a signal that is known sooner.
3. Late positives in those rows are recorded as 0. So the measured engagement rate is too low, and the model looks worse on those rows than it is. Drop the rows whose label window has not closed, or leave a gap before the export time.
4. Click labels are final after about 5 minutes, and the watch and engagement labels take minutes to hours. So a run on fresh logs can trust only clicks, and the retrieval model retrains every 6-12 hours on clicks only. A click label cannot record that the user left after a few seconds. So each online run ranks clickbait a little higher, and the click rate rises. The weekly run on complete labels corrects the drift, but only once a week. Between weekly runs, watch time per click shows the drift, because it falls while clicks rise. So the alarm watches watch time per click.

</details>

*Source: core A2.1 (Feedback Delay); core A8.5 (Feedback Delay and Online Training; Retraining Schedule; FAISS Rebuild Frequency and Model Retraining Coupling); core A2.2 (Which Metric Is the Clickbait Canary); core A2.5 (Concept Drift (Temporal Overfitting)); core A5.1 (Three Engagement Signals: Signal 1); core A2.6 (Temporal Evaluation; Leave a gap where labels are delayed); qa Q38; review R01 #2, #15, R02 #10.*

### A2.1.5 Stratified sampling and two click rates


**The question.** How does the pipeline cut 100 million interactions a day down to a dataset that training can handle? And why do these notes quote two click rates, 8.5% and 50%?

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

- Production has 500 million users, 50 million creators, 3 billion videos and more than 100 million interactions a day. The pipeline runs raw events -> filter and clean -> feature engineering -> labeling -> temporal split -> training.
- A stream processor reads the event log, computes each value once and writes it to the online store for serving and the offline store for training. So serving is fresh within minutes, and training reads the same values.
- A training row starts from an impression record. Actions are joined onto it by request ID and video ID, and the record saves the features that serving used, so training never recomputes them.
- A click label is final after about 5 minutes, watch>30s after 5-30 minutes, and engagement after an hour or more. A 1 is final when the action happens, and a 0 only when the window closes.
- So online training uses clicks only, and evaluation leaves a gap day between training and the evaluated period. Reading labels early turns late positives into false 0s.
- The pipeline keeps a 10% stratified sample, 10 million rows, chosen with a fixed random seed. Stratifying by label keeps the 8.5% click rate. Stratifying by creator, inside each label group, keeps every creator's share.
- Negative downsampling then keeps one non-click per click, so the training set is 50% clicks. 8.5% is the product click rate and 50% is the training-set rate. Name the dataset every time.
- A click head trained at 50% outputs probabilities that are too high, so it is calibrated before the blend (See A7.5.3).

## A2.2 Labels

What does each stage learn to predict, and what counts as a positive or a negative? A2.1 produced the training rows and showed when each label is final. This module asks which label each row carries. Retrieval and ranking train on different labels. Most labels are implicit, read from behaviour, and graded labels order them by strength. The module then sets which actions count as positives and negatives, and how much each row weighs. Retrieval learns from clicked pairs, with the other videos of a batch as negatives. Watch time needs a unit, because raw seconds favour long videos. The module then shows which metric detects drift toward clickbait. It ends with human labels, for questions that logs cannot answer. The training objective of each stage follows from these choices (See A4.4, A5.4).

**Builds on:** the three signals and why a label belongs to one impression (See A1.3), and when each label is final (See A2.1.4).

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

The noise is cheaper at retrieval than at ranking, because retrieval's two mistakes cost different amounts (See A1.2.2). The ranker's watch head gives a clickbait candidate a low P(watch>30s), so the ranker pushes it down. But the noise is not free. Each clickbait candidate takes one of the 100 slots, and a good video could have had that slot. No later stage can add back a good video that retrieval did not return. Weighting positives by engagement strength reduces the noise (See A2.2.3). So retrieval trains on a fast label, because its job is to find candidates. Ranking trains on slower labels, because its job is to score them.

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

**What goes wrong.** A ranker trained on clicks alone becomes a clickbait optimizer (See A1.3.2). Impression 2 gets the same click label as impression 1. And a scorer that uses the engagement head's largest entry ranks the videos with the highest P(none) first.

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

**The question.** Some labels are judgments that the user states. Most are inferred from what the user did. How do the two kinds differ as labels? And how can behaviours of different strength become one graded label?

> EXAMPLE: Five impressions for one user.
>
> | Impression | What the user did | Kind of feedback |
> |---|---|---|
> | 1 | scrolled past | implicit: a weak negative |
> | 2 | clicked, left after 10 seconds | implicit |
> | 3 | clicked, watched 4 minutes | implicit |
> | 4 | clicked, watched, then liked | implicit (the watch) and explicit (the like) |
> | 5 | tapped "not interested" | explicit: a negative |

**Explicit feedback** is a judgment that the user states: a rating, a like, a follow, a dislike, a hide, a report. **Implicit feedback** is inferred from behaviour: an impression with no click, a click, the watch duration, completion, a skip, a rewatch. The two kinds differ in four ways.

| | Explicit | Implicit |
|---|---|---|
| Meaning | clear intent | inferred. A click can be clickbait or a mis-tap, and no click can mean "not seen" |
| Volume | sparse. Engagement follows only 2-5% of views, and only some users rate | dense. Every impression gives a row |
| Negatives | dislike, hide and report state "did not want" | no direct negative. A skip or a scroll-past is a weak one |
| Bias | only users who choose to respond give it | position bias and exposure bias: only shown videos get labels (See A2.4.1, A2.4.2) |

**What this system uses.** It trains mostly on implicit feedback: the click and watch>30s labels. The engagement head mixes both kinds. A like is explicit, and a rewatch is implicit. Explicit negatives, such as a hide, enter as heavily weighted negatives or through a separate head (See A2.2.3).

**Graded labels.** Implicit signals have an order of strength. So they can map to grades:

| Grade (illustrative) | Signal | Gain for nDCG, 2^grade - 1 |
|---|---|---|
| 0 | shown, skipped | 0 |
| 1 | click, watch under 30s | 1 |
| 2 | click, watch>30s | 3 |
| 3 | click, watch>30s, then like or share | 7 |

The grades have two uses.

1. **Offline evaluation.** nDCG scores a ranked list by its gains. DCG adds up each item's gain divided by log2(position + 1). nDCG divides DCG by the DCG of the best possible order, so 1.0 is a perfect order (See A7.3.5). With graded gains, nDCG gives more credit when the liked video sits above the merely clicked one. Binary labels give both videos the same gain.
2. **Sample weights.** Retrieval has one label, the click. So the grades become a weight on each row (See A2.2.3).

The ranker does not need grades as labels. Its three heads predict the levels separately, and the serving blend combines them (See A5.5.1).

**Worked: binary against graded gains.** Take three videos for one user. L was clicked, watched and liked: grade 3. C was clicked and left within 30 seconds: grade 1. S was skipped: grade 0. Compare two orders.

1. The evaluation job computes the discounts. Position 1 divides by log2(2) = 1, position 2 by log2(3) = 1.585, and position 3 by 2.
2. With binary click labels, L and C both have gain 1. Order L, C, S gives DCG 1 + 1 / 1.585 = 1.631. Order C, L, S gives the same 1.631. So both orders get nDCG 1.0.
3. With exponential gains, L has gain 7 and C has gain 1. Order L, C, S gives 7 + 1 / 1.585 = 7.631, which is the best order. Order C, L, S gives 1 + 7 / 1.585 = 5.417. So its nDCG is 5.417 / 7.631 = 0.71.

<figure class="viz" id="viz-A2-2-2-grades">
<div class="ctl"><button type="button" data-g="0">binary: 1, 1, 0</button><button type="button" data-g="1">linear: 3, 1, 0</button><button type="button" data-g="2">exponential: 7, 1, 0</button></div>
<svg viewBox="0 0 720 230" role="img" aria-label="Two orders of the same three videos, with their gains, DCG and nDCG under the chosen gain mapping"></svg>
<figcaption>Three videos: L liked (grade 3), C clicked and left (grade 1), S skipped (grade 0). Switch the gain mapping. Binary gains score both orders 1.0; graded gains score the order with the liked video second lower.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-2-2-grades'),svg=f.querySelector('svg');
const maps=[{n:'binary click labels',g:{L:1,C:1,S:0}},{n:'linear gains, gain = grade',g:{L:3,C:1,S:0}},{n:'exponential gains, gain = 2^grade - 1',g:{L:7,C:1,S:0}}];
const orders=[['L','C','S'],['C','L','S']],nm={L:'L liked',C:'C clicked',S:'S skipped'};
const dcg=(o,g)=>o.reduce((s,v,i)=>s+g[v]/Math.log2(i+2),0);
const draw=k=>{const g=maps[k].g,ideal=dcg(orders[0],g);
let s=`<text x="8" y="22" font-size="15" fill="var(--ink)">Gain mapping: ${maps[k].n}</text>`;
orders.forEach((o,r)=>{const y=48+r*82,d=dcg(o,g);
s+=`<text x="8" y="${y+28}" font-size="14" font-weight="700" fill="var(--ink)">Order ${r+1}</text>`;
o.forEach((v,i)=>{const x=86+i*124;
s+=`<rect x="${x}" y="${y}" width="114" height="44" rx="6" fill="${v==='L'?'var(--c2)':'var(--soft)'}" fill-opacity="${v==='L'?0.18:1}" stroke="var(--line)"/><text x="${x+57}" y="${y+19}" text-anchor="middle" font-size="13" fill="var(--ink)">${i+1}. ${nm[v]}</text><text x="${x+57}" y="${y+37}" text-anchor="middle" font-size="13" fill="var(--mute)">gain ${g[v]}</text>`});
s+=`<text x="470" y="${y+19}" font-size="14" fill="var(--ink)">DCG ${d.toFixed(3)}</text><text x="470" y="${y+39}" font-size="14" fill="${r?'var(--c2)':'var(--ink)'}">nDCG ${(d/ideal).toFixed(2)}</text>`});
s+=`<text x="8" y="218" font-size="14" fill="var(--mute)">The best order, L first, has DCG ${ideal.toFixed(3)}. nDCG divides each order's DCG by it.</text>`;
svg.innerHTML=s;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.g===k)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.g)));draw(2)})();
</script>
</figure>

**The same pattern in other products.** The order of strength carries over with other signals. A follow, a purchase or a booking is a strong positive. A click or a save is a weak positive. An impression with no click is a sampled negative. A hide or a report is an explicit negative.

**The rule.** Implicit feedback gives a row for every impression, and its meaning is inferred. Explicit feedback states intent, and it is sparse. Graded labels turn behaviours of different strength into one number, for nDCG or for sample weights.

**What goes wrong.**

- **The team chooses the grades.** So a different mapping gives a different nDCG. In the example, order C, L, S scores 0.71 with exponential gains and 0.80 with linear gains (gain = grade). So report the mapping with every nDCG number.
- **A hide cannot be a negative gain.** Standard nDCG uses gains of 0 or more. So hides and reports are counted as a separate guardrail, outside nDCG (See A2.2.3).
- **Implicit labels carry exposure bias.** Only shown videos have any feedback, so a video that was never shown has no grade at all (See A2.4.2).

> KEY: Explicit feedback states what the user wants and is sparse. Implicit feedback is dense and must be interpreted. Graded labels order the implicit signals, so nDCG can rank a liked video above a merely clicked one. Report the gain mapping with the number.

#### Check yourself

1. Walk through nDCG for the orders L, C, S and C, L, S, first with binary click labels and then with exponential gains. Why do binary labels give both orders 1.0?
2. An online store logs: shown and not clicked, clicked, added to cart, purchased, and "hide this item". Propose grades for an offline nDCG. Where does "hide this item" go?
3. Two teams report nDCG for the same ranked list: 0.71 and 0.80. Neither made an arithmetic error. How can both be right, and what must each report?

<details><summary>Answers</summary>

1. The discounts are 1, 1 / 1.585 and 1 / 2 for positions 1 to 3. With binary labels, L and C both have gain 1, so either order gives DCG 1 + 1 / 1.585 = 1.631, and both get nDCG 1.0. The click label cannot tell the liked video from the clicked one. With exponential gains, L has gain 7. L first gives 7.631, and C first gives 5.417, which is nDCG 0.71.
2. Shown and not clicked: grade 0. Clicked: a weak positive, grade 1. Added to cart: grade 2. Purchased: the strong positive, grade 3. "Hide this item" cannot take a negative gain in standard nDCG, so it goes to a separate guardrail, such as hides per 1,000 impressions.
3. They used different gain mappings. With exponential gains (0, 1, 3, 7), the order C, L, S scores 0.71. With linear gains (0, 1, 2, 3), it scores 0.80. Each team must state its mapping with the number.

</details>

*Source: core A2.2 (Explicit vs Implicit Feedback, and Graded Labels); core A7.3 (gain mappings for nDCG); review R02 #47.*

### A2.2.3 Defining positives and explicit negatives

**The question.** A2.2.1 decided what counts as a 1: a click for retrieval, and one label per head for ranking. How much should each 1 and each 0 count? Six choices set that, and each has its own failure.

> EXAMPLE: Five training rows of one user.
>
> | Row | What happened | Age of the row | Label |
> |---|---|---|---|
> | 1 | clicked, left within 30 seconds | 2 days | positive |
> | 2 | clicked, watched more than 30 seconds | 30 days | positive |
> | 3 | clicked, watched, then liked | 90 days | positive |
> | 4 | shown and scrolled past | 5 days | negative |
> | 5 | shown, then "not interested" | 10 days | negative |
>
> With plain labels, rows 1 to 3 count the same, and rows 4 and 5 count the same.

A sample weight is a number that multiplies one row's loss term. A weight of 2.0 makes the row count twice. A weight of 0.5 makes it count half. Each choice below sets a weight, or decides what counts as a label at all.

**1. Click alone, or click plus engagement.** Retrieval trains on the click (See A2.2.1). So row 1, a clickbait-like click, is the same positive as row 3, a full watch with a like. Then retrieval learns to return clickbait. Ranking can push a clickbait candidate down. It cannot bring back a good video that retrieval did not return, because ranking only scores retrieval's output (See A1.2.2).

**2. Weight positives by engagement strength.** Every click stays a positive, and each row gets a sample weight by what followed.

| Positive | Sample weight (illustrative) |
|---|---|
| click, watch under 30s | 0.5 |
| click, watch>30s | 1.0 |
| click, watch>30s, then like or share | 2.0 |

So clickbait clicks count less, without being removed. Row 1 counts 0.5 and row 3 counts 2.0. This matters most for retrieval, which has one label. The ranker already separates these cases with its three heads.

**3. Comment and gift.** Neither is a label in this system, because the engagement head predicts none, like, share or rewatch. A platform with comments adds them as one more engagement class. A gift is a payment from a viewer, as on live-streaming platforms. It is the value signal of an impression, and it is very sparse. It fits the expected-value form of the blend (See A1.3.6): `pClick x P(gift | click) x expected gift value` is one more term. Both probabilities must be calibrated before they are multiplied.

**4. Explicit negative feedback.** Dislike, "not interested", hide and report are the only labels that say the user did not want the video. A scroll-past 0, like row 4, can mean "not seen". Row 5 says "did not want".

- **As a label.** A row with explicit negative feedback gets a large negative weight, for example 10 times an ordinary negative (illustrative). Or a separate head predicts P(negative feedback), and the blend subtracts it with a large weight.
- **As a guardrail.** The A/B test tracks hides and reports per 1,000 impressions. A model that raises clicks can raise hides too.
- **Also a moderation input.** A report goes to moderation, which filters videos before re-ranking (See A6.6.2).

**5. Recency weighting.** Recent behaviour can count more than old behaviour.

```
weight = 0.5 ^ (age / half-life)
30-day half-life:   2 days -> 0.955    30 days -> 0.5    90 days -> 0.125
```

The half-life is the age at which a row counts half. It is the same exponential form as the decayed counts of A3.1.4 (See A3.1.4). The slider shows the trade-off.

<figure class="viz" id="viz-A2-2-3-halflife">
<div class="ctl"><label for="hl223">Half-life</label><input type="range" id="hl223" min="0" max="4" step="1" value="2"><output id="o223"></output></div>
<svg viewBox="0 0 720 250" role="img" aria-label="Recency weights of training rows of different ages at the chosen half-life, and the average weight of rows spread evenly over 90 days"></svg>
<figcaption>Illustration: the half-life values are examples, and the rows are spread evenly over a 90-day window. A short half-life makes old rows count almost nothing, so fewer rows effectively train the model.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-2-3-halflife'),svg=f.querySelector('svg'),r=f.querySelector('#hl223'),o=f.querySelector('#o223');
const H=[7,14,30,60,90],ages=[0,2,7,14,30,60,90];
const draw=()=>{const h=H[+r.value];o.textContent=h+' days';
const w=a=>Math.pow(0.5,a/h);let avg=0;for(let d=0;d<90;d++)avg+=w(d)/90;
let s=`<text x="8" y="22" font-size="15" fill="var(--ink)">Weight of a row by its age, at a half-life of ${h} days</text>`;
ages.forEach((a,i)=>{const x=40+i*92,v=w(a),ht=v*130;
s+=`<rect x="${x}" y="${180-ht}" width="56" height="${ht}" fill="var(--c1)" fill-opacity="0.55"/><text x="${x+28}" y="${174-ht}" text-anchor="middle" font-size="14" fill="var(--ink)">${v.toFixed(3)}</text><text x="${x+28}" y="198" text-anchor="middle" font-size="13" fill="var(--mute)">${a} days</text>`});
s+=`<line x1="30" y1="180" x2="690" y2="180" stroke="var(--mute)"/>
<text x="8" y="232" font-size="14" fill="var(--c2)">Average weight of rows spread evenly over 90 days: ${avg.toFixed(2)}</text>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

- **A short half-life** follows new trends quickly. But it leaves fewer effective rows: at a 7-day half-life, a 30-day-old row counts 0.051. So the model is less stable, and it forgets lasting tastes.
- **A long half-life** is stable, and it follows trends slowly.
- **Tune it on the period after the training window.** Production always serves the period after training, so the half-life is chosen by how well the model does there (See A2.6.1, A2.6.2).

**6. Cap the positives per user.** Take a heavy user with 2,000 clicks in the training window (illustrative). That one user contributes as many positives as 100 users with 20 clicks each. Without a cap, heavy users fill the batches and the loss. Then the model fits their tastes, and those differ from a typical user's. So each user is capped at a fixed number of positives, for example the most recent 100 (illustrative). Covington et al. (2016, YouTube) generate a fixed number of training examples per user for this reason; check this against the paper. Report metrics by user segment to see the effect (See A7.3.2).

**The rule.** Each row's weight states how much that row should count. Weight positives by what followed the click, give explicit negatives their own large weight, decay old rows, and cap heavy users. Tune the half-life on the period after the training window.

**What goes wrong.** Each choice has a failure on both sides.

| Choice | Failure if skipped | Failure if overdone |
|---|---|---|
| Engagement weights | retrieval learns clickbait | weights that are too steep leave only engagement positives, 2-5% of views, which is too sparse |
| Explicit negatives | a hide counts the same as a scroll-past, so the clearest sign of dislike is lost | - |
| Recency weighting | the model follows trends slowly | too short a half-life leaves few effective rows and forgets lasting tastes |
| Per-user cap | heavy users dominate the batches and the loss | - |

> KEY: Labels decide what counts as a 1. Sample weights decide how much each row counts. Engagement strength, explicit negatives, age and a per-user cap each set a weight. Each one has a failure when it is skipped, and two of them also fail when overdone.

#### Check yourself

1. Walk through the five rows of the example. What engagement weight does each positive get? What recency weight does each positive get at a 30-day half-life? How should row 5 differ from row 4?
2. A job site trains its first stage on "applied". It also logs "applied and got a reply from the employer" and "hid this job". Which of the six choices apply, and how?
3. A team sets the half-life to 7 days. A user watches cooking videos once a month, every month. What weight does a 30-day-old cooking row get, and what does the model learn about this user?

<details><summary>Answers</summary>

1. Row 1, a click with a watch under 30 seconds, gets 0.5. Row 2, a watch over 30 seconds, gets 1.0. Row 3, with a like, gets 2.0. At a 30-day half-life, the recency weights are 0.5 ^ (2 / 30) = 0.955, 0.5 and 0.125. Row 4 is an ordinary negative and may only mean "not seen". Row 5 is explicit negative feedback, so it gets a large negative weight or feeds a separate negative head. It also counts toward the hide guardrail.
2. Engagement weights: an application followed by a reply from the employer counts more than an application alone. Explicit negatives: "hid this job" gets a large negative weight or its own head, and hides per 1,000 impressions become a guardrail. Recency weighting and a per-user cap apply too, if job tastes change over time and a few users apply to hundreds of jobs.
3. 0.5 ^ (30 / 7) = 0.051. So last month's cooking row counts about 5% of a new row. The model mostly forgets the monthly cooking interest. A longer half-life keeps it.

</details>

*Source: core A2.2 (Defining Positives and Explicit Negatives); core A3.1 (Freshness Features: exponentially decayed counts); review R02 #46.*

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

A click-only model drifts toward clickbait (See A1.3.2). An honest video gets 5 clicks per 100 shown and 4 minutes per click: 1,200 seconds watched. A clickbait video gets 20 clicks and 6 seconds per click: 120 seconds watched. A click-only model's labels show 20 clicks against 5, so the model ranks the clickbait higher. Every online retrain ranks clickbait a little higher.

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

**The question.** Some questions have no label in the logs at all. Is this video allowed under the platform's rules? Is it good quality? Is it relevant to this search query? People must label those. Which uses need human labels, and how do you know whether the labels are good?

Logged labels come from behaviour on what the previous model showed. A click says the user wanted to see the video. It does not say the video is allowed. So human reviewers label these questions. Human labels are slow and expensive. So they are used for quality and governance, and the logs supply the scale.

> EXAMPLE: Two reviewers each label 100 videos as "allowed" or "not allowed" (illustrative).
>
> | | Reviewer 2: allowed | Reviewer 2: not allowed |
> |---|---|---|
> | Reviewer 1: allowed | 85 | 5 |
> | Reviewer 1: not allowed | 5 | 5 |
>
> Each reviewer marks 90 videos "allowed". They agree on 85 + 5 = 90 of the 100 videos.

90% agreement looks high. But each reviewer flagged 10 videos as "not allowed", and they agree on only 5 of them. The agreement measure below shows how much of the 90% chance alone would give.

**Four uses of human labels.**

| Use | What the reviewers produce | Why the logs cannot do it |
|---|---|---|
| Golden evaluation set | a small, carefully labelled set, sampled independently of the current model | the logs have labels only for what the logging model showed (See A2.4.2) |
| Policy and quality labels | spam, prohibited, low quality: training data for the classifiers behind moderation and eligibility filters (See A1.2.5, A6.6.2) | user reports cover only what users saw and chose to report |
| Label audits | a sample of logged labels checked by hand: does watch>30s mean satisfaction, are bots left in | the logs cannot check themselves |
| Fairness audits | whether the model treats groups of creators or users differently | needs a judgment about the groups |

**Quality control for human labels.** Four steps.

1. **Several reviewers label each item.** A vote decides, or an expert settles the disagreements. With a single reviewer, the truly ambiguous items look settled.
2. **The team measures agreement beyond chance.** Raw agreement misleads when one class dominates. Cohen's kappa corrects for that, as worked below.
3. **The team inserts gold questions.** These are items with a known answer, mixed into each reviewer's queue. They measure each reviewer's accuracy.
4. **The team audits continuously.** Content and policy change, so a set labelled once goes out of date. A sample is labelled again on a schedule.

**Kappa, worked.** p_observed is the share of items where the two reviewers agree. p_chance is the agreement that two reviewers would reach by labelling at random with their own rates.

```
kappa    = (p_observed - p_chance) / (1 - p_chance)
p_chance = 0.9 x 0.9 + 0.1 x 0.1 = 0.82       # both "allowed" by chance, or both "not allowed"
kappa    = (0.90 - 0.82) / (1 - 0.82) = 0.08 / 0.18 = 0.44
```

Kappa is 1 for perfect agreement and 0 for agreement at chance level. Here 90% raw agreement is only kappa 0.44. A low kappa means the guideline is unclear or the task is ambiguous. So the team fixes the guideline before training on the labels.

The slider keeps the raw agreement at 90% and changes how often each reviewer says "allowed".

<figure class="viz" id="viz-A2-2-7-kappa">
<div class="ctl"><label for="k227">Each reviewer marks "allowed"</label><input type="range" id="k227" min="0" max="4" step="1" value="4"><output id="o227"></output></div>
<svg viewBox="0 0 720 230" role="img" aria-label="Agreement table of two reviewers on 100 videos with 90 percent raw agreement, the chance agreement and Cohen's kappa at the chosen share of allowed labels"></svg>
<figcaption>Illustration: 100 videos, two reviewers, raw agreement fixed at 90%. As one class dominates, chance alone gives more agreement, so the same 90% means a lower kappa.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A2-2-7-kappa'),svg=f.querySelector('svg'),r=f.querySelector('#k227'),o=f.querySelector('#o227');
const P=[50,60,70,80,90];
const draw=()=>{const p=P[+r.value],q=p/100;o.textContent=p+'% of videos';
const a=p-5,d=95-p,pc=q*q+(1-q)*(1-q),k=(0.9-pc)/(1-pc);
const cell=(x,y,v,hi)=>`<rect x="${x}" y="${y}" width="110" height="40" rx="4" fill="${hi?'var(--c4)':'var(--soft)'}" fill-opacity="${hi?0.25:1}" stroke="var(--line)"/><text x="${x+55}" y="${y+26}" text-anchor="middle" font-size="15" fill="var(--ink)">${v}</text>`;
let s=`<text x="250" y="22" text-anchor="middle" font-size="13" fill="var(--mute)">Reviewer 2</text>
<text x="195" y="42" text-anchor="middle" font-size="13" fill="var(--ink)">allowed</text><text x="310" y="42" text-anchor="middle" font-size="13" fill="var(--ink)">not allowed</text>
<text x="130" y="76" text-anchor="end" font-size="13" fill="var(--ink)">R1 allowed</text><text x="130" y="120" text-anchor="end" font-size="13" fill="var(--ink)">R1 not allowed</text>`;
s+=cell(140,50,a,1)+cell(255,50,5,0)+cell(140,94,5,0)+cell(255,94,d,1);
s+=`<text x="8" y="168" font-size="13" fill="var(--mute)">Green cells: the two reviewers agree, ${a} + ${d} = 90 of 100.</text>`;
const X=400;
s+=`<text x="${X}" y="62" font-size="14" fill="var(--ink)">observed agreement: 0.90</text>
<text x="${X}" y="88" font-size="14" fill="var(--ink)">chance agreement: ${q.toFixed(1)} x ${q.toFixed(1)} + ${(1-q).toFixed(1)} x ${(1-q).toFixed(1)} = ${pc.toFixed(2)}</text>
<text x="${X}" y="114" font-size="14" fill="var(--c2)" font-weight="700">kappa = (0.90 - ${pc.toFixed(2)}) / (1 - ${pc.toFixed(2)}) = ${k.toFixed(2)}</text>
<rect x="${X}" y="132" width="300" height="20" fill="var(--soft)" stroke="var(--line)"/><rect x="${X}" y="132" width="${300*k}" height="20" fill="var(--c2)" fill-opacity="0.6"/>
<text x="${X}" y="170" font-size="13" fill="var(--mute)">0</text><text x="${X+300}" y="170" text-anchor="end" font-size="13" fill="var(--mute)">1</text>
<text x="8" y="210" font-size="14" fill="var(--ink)">The raw agreement is 90% at every setting. Kappa falls from 0.80 at 50% to 0.44 at 90%.</text>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The pattern.** Train on large, noisy labels: behaviour, user reports and rules. Evaluate and calibrate on the small, clean, human-labelled set.

**The rule.** Use human labels where behaviour gives no label, and keep them few and clean. Measure their agreement beyond chance with kappa, not as raw agreement. Fix the guideline when kappa is low, and label a sample again on a schedule.

**What goes wrong.**

- **A golden set drawn from what the current model shows** inherits its bias: it has no items the model never showed. So sample it from the catalog or from the candidate pool.
- **One reviewer's labels used for training and for evaluation.** The classifier learns that reviewer's errors. The evaluation cannot show them, because those errors count as the truth.
- **Training on labels with low kappa.** The reviewers disagree on many items, so the labels follow an unclear guideline. Fix the guideline first.

> KEY: Logs cannot say whether a video is allowed, good or relevant, so people label those questions. Human labels are few and costly, so they serve evaluation, policy and audits. Check them with kappa: 90% raw agreement with a 90% majority class is only kappa 0.44.

#### Check yourself

1. Walk through the kappa computation for the two reviewers. Why is 90% raw agreement only 0.44 here?
2. A search team asks reviewers whether a result is relevant to a query. On task A each reviewer marks 50% of results relevant, and they agree on 80%. On task B each marks 80% relevant, and they also agree on 80%. Compute kappa for both. Which guideline needs work?
3. A team builds its golden evaluation set from yesterday's served impressions. What does the set lack, and how should it be sampled instead?

<details><summary>Answers</summary>

1. Each reviewer says "allowed" for 90% of videos. Two reviewers labelling at random with those rates would agree on 0.9 x 0.9 + 0.1 x 0.1 = 0.82 of the videos. So only 0.90 - 0.82 = 0.08 of the agreement comes from judgment, out of a possible 1 - 0.82 = 0.18. Kappa = 0.08 / 0.18 = 0.44. Of the 10 videos each reviewer flagged, they agree on only 5.
2. Task A: chance agreement 0.5 x 0.5 + 0.5 x 0.5 = 0.50, so kappa = (0.80 - 0.50) / 0.50 = 0.60. Task B: chance 0.8 x 0.8 + 0.2 x 0.2 = 0.68, so kappa = (0.80 - 0.68) / 0.32 = 0.375. Task B's guideline needs work. Its 80% agreement is mostly what chance would give.
3. It lacks every video that yesterday's model did not show, so it carries the same missing-label bias as the logs. Sample it from the catalog or from the candidate pool, independently of the current model.

</details>

*Source: core A2.2 (Human Labels and Label Quality); review R02 #47.*

#### What to remember

- Retrieval trains on one binary click label. Ranking trains three heads: click, watch>30s, and a 4-class engagement softmax, read as P(any engagement) = 1 - P(none), never by its largest entry.
- Implicit feedback is dense and must be interpreted; explicit feedback is clear and sparse. Graded labels with gains 0 / 1 / 3 / 7 let nDCG rank a liked video above a clicked one: 0.71 for the wrong order, where binary labels give 1.0. Report the gain mapping with the number.
- Labels decide what counts as a 1, and sample weights decide how much each row counts: engagement strength, explicit negatives, age (0.5 at one half-life) and a per-user cap.
- A retrieval positive is a clicked user-video pair. Its in-batch negatives are the other rows' clicked videos: B - 1 per row, free because they are already embedded. "Not clicked" usually means "not shown", so every negative is noisy.
- Fresh logs have incomplete labels. So the 6-12 hour retrain uses clicks only, and the weekly retrain waits about 24 hours for complete labels (See A8.5.2).
- Raw seconds favour long videos: 25 s and 500 s are both 83% completion. Completion rate favours short videos. The system trains watch>30s and monitors completion rate.
- Clickbait drift raises the click rate. The alarm is watch time per click falling by more than 2% after an online retrain, while clicks rise.
- Human labels answer what logs cannot, for evaluation, policy and audits. Check agreement with kappa: 90% raw agreement with a 90% majority class is only kappa 0.44.

## A2.3 Class imbalance

Positives are rare: how are they weighted, which rows are the negatives, and how are the probabilities corrected afterwards? A2.2 defined the labels. The engagement head is positive on only 2% of training rows. A head with rare positives can score well by predicting "no" for every row, and it then finds no positive at all. This module shows how a weight on the positive rows, pos_weight, makes a missed positive expensive. It counts what the weight changes in the gradient, which differs from what it changes in the loss. Next it defines the ranker's negatives, shown and not clicked, and downsamples them to save compute. Both tools make the head's probabilities too high, so they must be corrected before the serving blend reads them. The module ends with when to use which tool.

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

**The question.** Retrieval takes its negatives from other users' clicks (See A2.2.4). What is a negative for the ranker? Why are random catalog videos not used as ranking negatives? And how are negatives downsampled without breaking the predicted probabilities?

> EXAMPLE: One request (illustrative). Re-ranking served 10 videos in slots 1 to 10. The user clicked the videos in slots 2 and 5, then left the app.
>
> | Rows | Click label | Used as |
> |---|---|---|
> | slots 2 and 5 | 1 | positives |
> | slots 1, 3 and 4 | 0 | negatives: shown above a click, so likely seen |
> | slots 6 to 10 | 0 | negatives, but possibly never seen |
> | the other 3 billion videos | no row | not used: never shown |

**The ranking row is an impression.** Each row is one video shown to one user. It holds the user, video and context features, the slot, and the response. The labels come from the response: click; clicked and watched more than 30 seconds; the engagement type (See A2.2.1). A video that was shown and not clicked is a negative for all three heads.

**Why unshown videos are not ranking negatives.** Three reasons, each with its own failure.

1. **Ranking scores retrieval's output, not the catalog.** At serving, the ranker orders about 100 candidates that retrieval already judged relevant (See A1.2.2). Random catalog videos are mostly unrelated to the user, so they are easy to separate. A model trained on them learns to separate relevant from unrelated. Retrieval already did that. The ranker must order 100 relevant candidates.
2. **An unshown video has no label.** The user never saw it, so a 0 for it is a guess and not an observation (See A2.4.2).
3. **The probabilities would describe a different population.** The blend reads the click head as the chance of a click on a shown video, `P(click | shown)` (See A5.5.1). Rows the user never saw would lower the predicted rate, for a reason that does not exist at serving.

| | Retrieval | Ranking |
|---|---|---|
| Scores at serving | the whole catalog, 3 billion videos | about 100 retrieved candidates |
| Negatives | other rows' positives in the batch, plus a share of mined negatives (See A2.2.4) | shown, not clicked |
| Correction | logQ, for the popularity of in-batch negatives (See A4.4.4) | the downsampling correction (below) |
| Loss | InfoNCE, a softmax over the batch | BCE per binary head, a softmax for engagement |

**Impression negatives carry noise.** A video the user scrolled past without looking at is labelled 0. Low slots have more of these, because of position bias (See A2.4.1). Two options handle it.

- **Keep only impressions the user plausibly saw.** One rule keeps the impressions above the lowest clicked slot in the session. In the example, the lowest click is slot 5, so slots 1 to 5 stay and slots 6 to 10 are dropped.
- **Give the slot to the model as a feature.** The model then explains part of each 0 by the slot (See A2.4.1).

<figure class="viz" id="viz-A2-3-2-negatives">
<svg viewBox="0 0 720 236" role="img" aria-label="Ten served slots of one request: two clicks, three negatives above the lowest click, five possibly unseen negatives below it, and three billion unshown videos that give no rows">
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">One request: 10 served slots</text>
<g font-size="13" text-anchor="middle">
<rect x="8" y="34" width="60" height="50" rx="6" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/><text x="38" y="54" fill="var(--ink)">slot 1</text><text x="38" y="73" fill="var(--ink)">0</text>
<rect x="78" y="34" width="60" height="50" rx="6" fill="var(--c2)" fill-opacity="0.3" stroke="var(--c2)"/><text x="108" y="54" fill="var(--ink)">slot 2</text><text x="108" y="73" fill="var(--ink)">1</text>
<rect x="148" y="34" width="60" height="50" rx="6" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/><text x="178" y="54" fill="var(--ink)">slot 3</text><text x="178" y="73" fill="var(--ink)">0</text>
<rect x="218" y="34" width="60" height="50" rx="6" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/><text x="248" y="54" fill="var(--ink)">slot 4</text><text x="248" y="73" fill="var(--ink)">0</text>
<rect x="288" y="34" width="60" height="50" rx="6" fill="var(--c2)" fill-opacity="0.3" stroke="var(--c2)"/><text x="318" y="54" fill="var(--ink)">slot 5</text><text x="318" y="73" fill="var(--ink)">1</text>
<g fill="none" stroke="var(--mute)" stroke-dasharray="4 3"><rect x="372" y="34" width="60" height="50" rx="6"/><rect x="442" y="34" width="60" height="50" rx="6"/><rect x="512" y="34" width="60" height="50" rx="6"/><rect x="582" y="34" width="60" height="50" rx="6"/><rect x="652" y="34" width="60" height="50" rx="6"/></g>
<text x="402" y="54" fill="var(--mute)">slot 6</text><text x="402" y="73" fill="var(--mute)">0?</text>
<text x="472" y="54" fill="var(--mute)">slot 7</text><text x="472" y="73" fill="var(--mute)">0?</text>
<text x="542" y="54" fill="var(--mute)">slot 8</text><text x="542" y="73" fill="var(--mute)">0?</text>
<text x="612" y="54" fill="var(--mute)">slot 9</text><text x="612" y="73" fill="var(--mute)">0?</text>
<text x="682" y="54" fill="var(--mute)">slot 10</text><text x="682" y="73" fill="var(--mute)">0?</text>
</g>
<line x1="360" y1="28" x2="360" y2="120" stroke="var(--c3)" stroke-width="2"/>
<text x="352" y="112" text-anchor="end" font-size="13" fill="var(--ink)">above the lowest click: kept</text>
<text x="368" y="112" font-size="13" fill="var(--mute)">below it: possibly unseen, dropped</text>
<rect x="8" y="148" width="704" height="56" rx="8" fill="none" stroke="var(--mute)" stroke-dasharray="4 3"/>
<text x="360" y="172" text-anchor="middle" font-size="14" fill="var(--ink)">The other 3 billion videos were never shown to this user</text>
<text x="360" y="192" text-anchor="middle" font-size="13" fill="var(--mute)">no rows: an unshown video has no label, and it would teach a task retrieval already did</text>
<text x="8" y="228" font-size="13" fill="var(--mute)">Magenta: positives. Blue: negatives the user likely saw.</text>
</svg>
<figcaption>Illustration of one request. The ranker's rows are the 10 impressions. With the plausibly-seen rule, slots 6 to 10 are dropped; with the slot as a feature, they are kept.</figcaption>
</figure>

**Downsampling the negatives.** Six steps, each with its actor.

1. **Why.** At the 8.5% product click rate, 91.5% of impressions are negatives. Once the model has trained for a while, most of them are easy. It predicts p close to 0 for them, so each one adds p - y, close to 0, to the gradient. They still cost most of the compute.
2. **How.** A downsampling job keeps every positive, because positives are the rare class. It keeps each negative with probability w. One negative per positive gives w = 0.085 / 0.915 = 0.093. Per 100 impressions, the job keeps 8.5 clicks and 91.5 x 0.093 = 8.5 non-clicks: 17 rows, 50% of them clicked (See A2.1.5).
3. **The model predicts at the training rate.** A calibration step after the click head corrects it with `corrected = r x p / (r x p + 1 - p)`. Here r = w / k, and k is pos_weight (1 if none). With w = 0.093, it maps 0.50 back to 0.085 (See A7.5.3).
4. **The formula is exact for the click head only.** Per 100 impressions, 5.1 are clicked and watched past 30 seconds, and 3.4 are clicked and not watched. The job keeps all 3.4 of those watch negatives, and only 9.3% of the non-clicks. So the watch head's training rate, 30%, is not one rescale of its real rate, 5.1%. The click formula with r = 0.093 maps the watch head's 0.30 to 0.038, while the real rate is 0.051. So the watch and engagement heads are calibrated with Platt scaling or isotonic regression, fitted on held-out data at the real rate (See A7.5.3).
5. **Evaluate at the real rate.** Downsampled negatives inflate precision and PR-AUC. In a reference case at 2% positives, precision at one cutoff reads 9.8% with all 980,000 negatives and 84.2% with 20,000 of them (See A7.4.3). The click head's own numbers differ, because its rate is 8.5%. The direction is the same.
6. **Record w with the model.** The correction and the loss weights are both computed from the training-set rates, so both depend on w (See A5.4.4). A retrain that changes w and keeps the old correction makes every corrected probability wrong.

**The rule.** A ranking negative is a video that was shown and not clicked. Unshown videos give no rows. Downsample the easy negatives to save compute, then correct the click head with the formula and the other heads with a fitted map. Evaluate at the real rate, and store w with the model.

**What goes wrong.**

- Random catalog videos as negatives teach the ranker a task retrieval already did, and they lower the predicted click rate below `P(click | shown)`.
- Low-slot impressions kept as plain 0s include videos the user never saw, so some 0s are false negatives.
- The click formula applied to the watch head gives 0.038 where the real rate is 0.051.
- A retrain with a new w and the old correction leaves every corrected probability wrong.

> KEY: For the ranker, a negative is an impression with no click. Unshown videos give no rows. Downsampling keeps every positive and a share w of the negatives. One formula undoes it for the click head, and a fitted calibration undoes it for the other heads.

#### Check yourself

1. Walk through the rows of the example request. Which are positives, which are negatives, which may be dropped, and why do the 3 billion unshown videos give no rows?
2. A hotel booking site's ranker orders 50 hotels per search. A teammate adds random hotels from the whole country as extra negatives. Name the three problems this causes.
3. A teammate applies the click formula with r = 0.093 to the watch head, whose average output is 0.30. What does the formula return, what is the real rate, and what should the teammate use instead?

<details><summary>Answers</summary>

1. Slots 2 and 5 were clicked, so they are positives. Slots 1, 3 and 4 were shown above a click and not clicked, so they are negatives the user likely saw. Slots 6 to 10 are negatives that the user may never have seen: drop them, or keep them and give the model the slot. The other videos were never shown, so they have no label, and they would teach the ranker to separate unrelated videos, which retrieval already does.
2. First, random hotels are easy to separate, so the ranker learns what retrieval already did, and not how to order 50 relevant hotels. Second, the user never saw those hotels, so their 0 is a guess. Third, the booking head would no longer predict the chance of a booking for a shown hotel, so its probabilities would be too low at serving.
3. 0.093 x 0.30 / (0.093 x 0.30 + 0.70) = 0.038. The real rate is 0.051, because the watch head kept all of its clicked-but-not-watched negatives. The teammate should fit Platt scaling or isotonic regression on held-out data at the real rate.

</details>

*Source: core A2.3 (Ranking Training Data: Impressions, Negatives and Downsampling); core A2.1 (Key challenge: Scale, rates per click); core A7.5 (How to calibrate a head); core A7.4 (downsampling inflates PR-AUC); review R02 #44, #48.*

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
- A ranking negative is an impression with no click; unshown videos give no rows. Downsampling keeps every positive and w = 0.093 of the negatives. The click head is corrected by formula; the watch and engagement heads need Platt scaling or isotonic regression, because the formula gives 0.038 where the real watch rate is 0.051.
- Negative downsampling and pos_weight both inflate a head's probabilities. For the click head, one formula undoes both, with r = w / k. Downsampling saves compute, and class weighting keeps every row (See A2.3.3).
