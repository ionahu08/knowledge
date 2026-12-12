# A3 Feature engineering

Each training row describes the user, the video and the moment of the impression with about 300 features. This section lists those features, ranks them by signal, and shows how each kind becomes numbers a model can read: IDs, counts, a watch history, and a title and thumbnail.

**How this section fits.** A2 produced the training rows and their labels (See A2). It also showed that a feature computed after its row's time leaks the future (See A2.6.3). This section fills in the other half of each row: the features. It answers one question: how does each input become numbers that a model can use? Module A3.1 lists the feature groups and which carry the most signal. Module A3.2 turns categorical values, such as IDs, into sparse lists or learned embeddings. Module A3.3 scales numeric features into a common range. Module A3.4 encodes the watch history, and module A3.5 encodes a video's title and thumbnail with a pre-trained encoder. Later sections build on all five modules. The two-tower model looks up the embedding tables of A3.2, and it uses the content encodings of A3.5 for new videos (See A4). The ranker reads the 300 features of each row (See A5).

## A3.1 Feature categories

Which kinds of features does a recommender use, and which matter most? A2 built the training rows and their labels. The features record the user, the video and the moment, as they were before the impression. A feature is one input value of a row, such as a user's age group or a video's view count. This module first sorts a user's features into three layers by how fast they change. Then it lists this system's 300 features in three groups, user, video and context, and ranks them by signal. Five more groups follow, such as user x item and social features. The last two topics add time: freshness features and real-time counters. Each of these must be read as of the impression's own time. The ranking also shows a problem for retrieval: new users and new videos lack the strongest features.

### A3.1.1 Three layers of personalization

**The question.** A user's taste has a part that holds for months and a part that changed ten minutes ago. Which kinds of user signal personalize the feed? How fast does each one change, and where does each one enter retrieval and ranking?

> EXAMPLE: One user opens the app at 21:00 on a Tuesday, on her phone. For six months she watched mostly cooking videos. In this session she has watched three football videos in a row.
>
> | Layer | What it holds | Her values | Changes over | Stored and read as |
> |---|---|---|---|---|
> | Long-term preference | stable taste from all past behaviour | her user ID embedding row; favourite categories: cooking; creator affinity; engagement rate | days to months | trained embedding rows and batch aggregates, read from a store |
> | Short-term intent | what she wants in this session | her last ~5 videos (retrieval) and ~10 (ranking): football; her real-time counters | minutes | streaming features, read per request |
> | Context | the situation of the request | 21:00, Tuesday, phone, feed position, session length | every request | sent with the request |

Three of these names need a definition. Creator affinity is the list of creators she watches. Engagement rate is how often her views end in a like, a share or a rewatch. A real-time counter is a count over a short window, such as her clicks per category in the last hour (See A3.1.5).

The three layers are built in three places, and then each stage reads them:

1. **The retrain and a batch job build the long-term layer.** Each retrain updates her user ID row. A batch job recomputes her favourite categories, creator affinity and engagement rate. A store keeps the results, and each request reads them from it.
2. **A streaming job builds the short-term layer.** It adds each new watch to her list of recent videos within seconds to minutes. It also updates her counters. Each request reads the newest values.
3. **The app sends the context with the request:** the hour, the day of the week, the device, the feed position and the session length.
4. **Retrieval: the user tower reads all three layers.** It runs per request, so it can read the newest values, and it turns them into 64 numbers. The video tower computes each video's 64 numbers offline, before any request. So it cannot read the hour or the device, and context enters the user tower only. The user meets the video only in the dot product of the two lists, a sum of 64 products. So retrieval has no explicit user x item feature (See A4.3.4).
5. **Ranking: the ranker reads all three layers, and more.** It scores about 100 candidates per request. It adds user x item features, such as "has she watched this video's creator" (See A3.1.3). It can also weight her history by its relevance to each candidate, which is called target attention (See A3.4.4).

Popularity is the floor under all three layers. The popularity source returns the same trending videos to every user, so it reads no user feature (See A4.7.2). It still works when all three layers are empty.

<figure class="viz" id="viz-A3-1-1-layers">
<svg viewBox="0 0 720 344" role="img" aria-label="Three layers of user features, long-term, short-term and context, with how fast each changes and how it is stored, joined into the retrieval user tower and the ranker. Popularity reads no user feature">
<defs><marker id="arr-A3-1-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">A user's features in three layers, and where each stage reads them</text>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="8" y="34" width="350" height="72" rx="8"/><rect x="8" y="116" width="350" height="72" rx="8"/><rect x="8" y="198" width="350" height="72" rx="8"/>
</g>
<rect x="410" y="34" width="302" height="110" rx="8" fill="var(--c1)" fill-opacity="0.08" stroke="var(--c1)"/>
<rect x="410" y="162" width="302" height="128" rx="8" fill="var(--c2)" fill-opacity="0.08" stroke="var(--c2)"/>
<g font-size="13" fill="var(--ink)">
<text x="20" y="56" font-size="14" font-weight="700">Long-term preference</text><text x="20" y="76">ID row, favourite categories, creator affinity</text><text x="20" y="96" fill="var(--mute)">days to months; read from a store</text>
<text x="20" y="138" font-size="14" font-weight="700">Short-term intent</text><text x="20" y="158">last ~5 or ~10 videos, real-time counters</text><text x="20" y="178" fill="var(--mute)">minutes; streaming, read per request</text>
<text x="20" y="220" font-size="14" font-weight="700">Context</text><text x="20" y="240">time, day, device, feed position, session</text><text x="20" y="260" fill="var(--mute)">every request; sent with the request</text>
<text x="422" y="56" font-size="14" font-weight="700">Retrieval: the user tower</text><text x="422" y="76">runs per request, reads all 3 layers</text><text x="422" y="95">context enters here only</text><text x="422" y="114">the video tower runs offline</text><text x="422" y="133" fill="var(--mute)">user meets video only in the dot product</text>
<text x="422" y="184" font-size="14" font-weight="700">Ranking: about 100 candidates</text><text x="422" y="204">reads all 3 layers</text><text x="422" y="223">+ user x item features</text><text x="422" y="242">+ history weighted per candidate</text><text x="422" y="261" fill="var(--mute)">one lookup per candidate and feature,</text><text x="422" y="279" fill="var(--mute)">so 100 lookups per request</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none"><path d="M358 70 H380"/><path d="M358 152 H380"/><path d="M358 234 H380"/><path d="M380 70 V234"/></g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A3-1-1)"><path d="M380 89 H406"/><path d="M380 226 H406"/></g>
<rect x="8" y="304" width="704" height="32" rx="8" fill="none" stroke="var(--mute)" stroke-dasharray="5 4"/>
<text x="20" y="325" font-size="13" fill="var(--ink)">Popularity reads no user feature: the floor that still works when all three layers are empty.</text>
</svg>
<figcaption>Each layer changes at its own speed, so each is stored and refreshed differently. Both stages read all three layers. Only ranking adds user x item features and weights the history per candidate.</figcaption>
</figure>

**Why her evening feed can show football.** Her short-term layer holds the three football videos. The user tower reads that layer at 21:00, so this request's user vector includes them. Her long-term layer still says cooking. So retrieval can return football and cooking videos, and the ranker weighs them against her current session.

**The rule.** Store and refresh each layer at the speed it changes. Long-term taste lives in trained rows and batch aggregates. Short-term intent is a streaming feature read per request. Context arrives with each request. Both stages read all three layers. Only ranking adds user x item features and weights the history per candidate.

**What goes wrong.** Each layer has its own failure.

- **Short-term read from a daily or hourly table.** She switched to football in this session, but the table still says cooking. So she gets cooking. This is why this system computes the user embedding per request. An hourly precompute would save about 4ms per request: a 1ms lookup in place of 5ms of compute. It was rejected, because it misses the last hour (See A8.2.2).
- **Long-term only.** One session of unusual viewing cannot change the feed until the next retrain or batch job.
- **Context missing.** Every hour and every device get the same feed. With context, the model can learn, for example, that short videos do better on phones in the morning (an illustration).
- **A new user.** The long-term layer is empty: no trained ID row and no favourite categories. Short-term and context carry the request. The two-tower model starts to help only after about 10 interactions (See A4.8.3).

> PITFALL: Putting a context feature, such as the hour, into the video tower. The video tower computes all 3 billion video vectors offline, before any request exists. So no request's hour is available to it. Context goes into the user tower, and a cross such as hour x category happens only in ranking.

This system's 10 context features hold the hour and the day of the week. Other systems add calendar flags, such as a weekend or a holiday flag, and the user's current location. They belong to the same layer: they describe the request, and they arrive with it.

> KEY: A user's features form three layers. Long-term preference changes over days to months and is read from a store. Short-term intent changes over minutes and is read per request. Context arrives with every request. Retrieval's user tower reads all three. Ranking also reads user x item features.

**Same pattern elsewhere.** A place-recommendation app uses the same three layers. Its context layer also holds the user's current location and whether the user is moving. The generic principle: sort a user's signals by how fast they change, and store and refresh each signal at that speed.

#### Check yourself

1. Use the user from the example. Walk through where her six months of cooking, her three football videos and the 21:00 hour each come from, and where each one enters retrieval and ranking.
2. A music app has a listener's favourite genres over a year, the three songs played in this session, and that it is 8:00 on headphones. Sort these into the three layers. What goes wrong if the app reads the session songs from a table built each night?
3. A user signed up one minute ago. Which layers have values? Which source and which inputs carry the first request?

<details><summary>Answers</summary>

1. The six months of cooking are long-term: her trained ID row and the favourite categories that a batch job computed, read from a store. The three football videos are short-term: a streaming job added them to her recent-video list, and the request reads it. The hour is context, sent with the request. In retrieval, the user tower reads all three per request and outputs 64 numbers. The video tower reads none of them. In ranking, the ranker reads all three, plus user x item features such as "has she watched this creator", and it can weight her history per candidate.
2. Favourite genres over a year are long-term. The three session songs are short-term. The hour and the headphones are context. A nightly table would hold yesterday's songs, not today's three. So the app would recommend for yesterday's mood until the next night. Session songs must be read per request.
3. Only context, and the signup fields such as age, country and device. The long-term layer is empty, and the short-term layer has no watch yet. The popularity source needs no user feature, so it works fully. The user tower reads the signup fields and the context, so its vector is shared by many similar new users. It starts to help after about 10 interactions.

</details>

*Source: core A3.1 (Three Layers of Personalization; Calendar and Location Context Features); core A4.3 (What Can Be Crossed); core A4.7 (Multiple Retrieval Sources); core A4.8 (Cold-Start Handling); core A8.2 (per-request user embedding); review R02 #47, R02 #46.*

### A3.1.2 Feature categories and importance


**The question.** Which inputs describe a user, a video and the moment of a request? And which of them carry the most signal?

> EXAMPLE: One impression, and a few of the features attached to it. The values are an illustration.
>
> | Group | Feature | Value |
> |---|---|---|
> | User | age group | group 2 of 4 |
> | User | watch history length | 42 videos |
> | User | favorite categories | music, comedy, sports |
> | Video | video ID | video_77 |
> | Video | creator | creator_123 |
> | Video | total views | 1,000,000 |
> | Context | time of day | evening |
> | Context | device type | phone |
> | Context | feed position | 3 |

The feature job builds a row like this in four steps (See A2.1.1 for its place in the pipeline):

1. The logging pipeline records the impression: the user, the video, the time, the device and the feed position.
2. The feature job looks up 55 user features. They describe who the user is and what the user did before.
3. The feature job looks up 235 video features. They describe the video's metadata, its content and its popularity.
4. The logged request supplies 10 context features, such as the time of day. The job joins the three groups with the labels of A2.2.

So each row holds 55 + 235 + 10 = 300 features. The three groups hold these kinds of features:

| Group | Count | Kind | Features |
|---|---|---|---|
| User | 55 | demographic | age, country, device |
| | | history | watch history length, average watch duration, engagement rate, favorite categories, creator affinity |
| | | temporal | last active time, activity pattern, seasonality |
| Video | 235 | static metadata | video ID, creator, duration, category, upload time |
| | | content | text, image and speech encodings |
| | | dynamic signals | total views, views in the last 24 hours and 7 days, trending rank, creator reputation |
| Context | 10 | the interaction itself | time of day, day of week, feed position, session length, device type |

Two of these names need a definition. Creator affinity is the list of creators that this user watches. Session length is how long the user has been scrolling in this visit.

The video features change at different speeds. Static metadata and the content encodings are fixed at upload. Dynamic signals such as views are refreshed every hour. So a view count has a different value on every day. A training row must read the value of its own time (See A2.6.3).

**Which features matter most.** The features fall into four tiers:

| Tier | Importance | Features | Reason |
|---|---|---|---|
| 1 | critical | user ID, video ID | identity |
| 2 | high | user history, video popularity (views, trending), user-video affinity (creator match) | past behaviour predicts future behaviour |
| 3 | medium | time of day, device type, category | context |
| 4 | low | upload time, language | weak signal |

**Why the IDs are tier 1.** A video ID is an arbitrary number, and by itself it carries no information. But the model gives each video ID its own row of learned numbers, called an embedding (See A3.2.3). Training adjusts that row each time the video appears in a training batch. Thousands of such updates make the row encode the video's actual audience: who watched it, and what else those viewers watch. No metadata feature holds that. The category records "comedy". The ID row records which comedy viewers watch this video. A user ID works the same way (See A4.2.1).

**Tier 2** holds this user's history and this video's popularity. Both record what happened before, and past behaviour predicts future behaviour. Creator match is the user-video affinity: whether this user already watches this video's creator.

**Tiers 3 and 4** describe the situation. The hour and the device adjust a prediction. Upload time and language carry only a weak signal.

**The rule.** The most useful features record what this user and this video did in the past. Context adjusts the prediction, and weak metadata adds little.

**What goes wrong.** The strongest features are the ones that new users and new videos do not have yet.

- A new video has an untrained ID row and no views yet. A new creator adds one more gap: no user watches that creator yet, so creator match is empty too. On the video side, the model then has only the category, the content encodings, the upload time and the language. So the video's embedding is a rough guess from metadata, called a weak embedding (See A4.8.2).
- A new user has no watch history. The user tower reads a default value in its strongest input. So the user's vector depends on age, country and device, which millions of users share. Millions of new users get the same vector and the same recommendations (See A4.8.1).

> KEY: Each row holds 300 features: 55 about the user, 235 about the video and 10 about the moment. The IDs and the history carry the most signal, because they record what this user and this video did before. New users and new videos lack exactly those features.

#### Check yourself

1. Walk through why the video ID is the strongest single feature. What happens to the video's ID row during training, and what does the row hold after thousands of clicks?
2. A music app recommends songs. It has five features: song ID, the user's play history, the request hour, the song's plays in the last 7 days, and its language. Put each into the user, item or context group. Then give it the tier of its counterpart in this system.
3. A teammate wants to drop the video ID feature "because an ID is an arbitrary number". Which videos lose the most, and which lose almost nothing?

<details><summary>Answers</summary>

1. The model gives the video ID its own row of learned numbers. Training adjusts that row each time the video appears in a batch. Thousands of such updates make the row encode who watched the video and what else those viewers watch. No metadata feature holds that, so the ID is tier 1.
2. Song ID is an item feature in tier 1, like the video ID. The play history is a user feature in tier 2, like watch history. The hour is a context feature in tier 3, like time of day. Plays in the last 7 days is an item feature in tier 2, like video popularity. Language is an item feature in tier 4, as it is for videos.
3. Old videos lose the most. Their ID rows were trained on thousands of clicks, so they encode the real audience. New videos lose almost nothing, because their ID rows are still untrained. The ID carries no information by itself. It is the address of a row that training fills with what the clicks showed.

</details>

*Source: core A3.1 (Three Feature Categories; Feature Importance Hierarchy); core A4.8 (Why New Items Get Weak Embeddings); core A4.2 (The Objection That Always Comes Up: "IDs Carry No Information"); core A8.3 (Refresh Cadence by Input); qa Q39; review R01 #17, R02 #13.*

### A3.1.3 Account, user x item, tag, social and model-output features

**The question.** A3.1.2 described a row by the user, the video and the moment. A ranker also reads five more groups of features. What does each group add, and what does each one need?

> EXAMPLE: One ranking request. The user from A3.1.1 is shown a candidate: a new pasta video by creator_X, whom she follows. The values are illustrations.
>
> | Group | Feature | Value |
> |---|---|---|
> | Account status | account age; followers; following; sessions per week | 400 days; 12; 85; 9 |
> | User x item | has she watched this creator; her click rate on cooking; time since she last watched this creator | yes; 0.30; 2 days |
> | Tags | her share of recent watches per tag | cooking 0.6, vegan 0.3, football 0.1 |
> | Social graph | followed accounts that liked this video | 3 |
> | Model outputs | a quality classifier's score for this video | 0.92 |

The five groups, one at a time:

**1. Account status: account age, follower and following counts, and activity level, such as sessions per week.** These values exist from signup. So a new user has them, while her history features are still empty. An average over all rows is dominated by warm users. So account features can show low importance on average and high importance for new users. Dropping them because of the average weakens cold start. Their counts follow a power law: most users have a few followers, and a few users have millions. So they need log scaling. With ln(x + 1), 12 followers become 2.56 and 2,000,000 become 14.51 (See A3.3.1).

**2. User x item: a value that depends on this user and this video together.** Examples are "has she watched this creator", "her click rate on this category" and "time since she last interacted with this creator". These are among the strongest ranking features: user-video affinity is tier 2 (See A3.1.2). The ranker reads them in three steps:

1. Retrieval passes about 100 candidates to the ranker.
2. For each candidate, the feature service looks up the value of each user x item feature for this user and this video.
3. So each such feature costs one lookup per candidate: 100 lookups per request.

These features cannot enter the two-tower video tower. The video tower must compute each video's 64 numbers without the user, so that all 3 billion can be computed in advance and indexed (See A4.3.4). A user x item value changes with the user, so it fails that test.

**3. Tags: her interests as a list of numbers over tags.** Each number is her share of recent watches with that tag, as in the example. The profile is compact and readable. A new tag, such as "air-fryer", has no trained embedding row, so the model has no input for it. Two fixes exist. Map the new tag to existing tags by the similarity of its text embedding or its CLIP embedding (See A3.5.3). Or replace tag IDs with text embeddings, so that a new tag gets a meaningful input from its first day.

**4. Social graph: what the people she follows did.** The simple feature is a count: how many accounts she follows engaged with this video or this creator. The richer feature is a graph embedding. A method such as node2vec or a GNN (a graph neural network) learns one list of numbers per user from the follow graph, offline. These features carry trust and taste from people she chose to follow. Graph embeddings move to a new space at every retrain, like item embeddings (See A4.6.6). So the ranker must read the version it was trained with. The follow graph is also a retrieval source: the social source returns new uploads by followed creators (See A4.7.2). As a feature, the graph scores candidates that any source returned.

**5. Model outputs: scores from other models on the platform.** Examples are quality, integrity and sentiment classifiers, and a popularity predictor. They add judgments that the ranker cannot learn from its own labels. They also bring a dependency. In an illustration, the ranker trains while version 1 of a quality classifier gives a typical good video 0.60. The quality team retrains its classifier, and version 2 gives the same video 0.80. The ranker's weights are unchanged. Its input changed from 0.60 to 0.80, so its score changes, and the ranker's own release shows no cause.

Three rules handle the dependency:

1. Log the upstream model's version with each impression, as for the ranker's own models (See A2.1.3).
2. Retrain or recalibrate the ranker when the upstream model changes. Monitor that input's distribution, as for any feature drift (See A2.5.2).
3. Train the upstream model only on data before the ranker's training cutoff. Otherwise its score carries information from the test period, which is leakage (See A2.6.3, case 3).

**The rule.** Each group adds signal and comes with a condition. Account features need log scaling and help new users most. User x item features belong to ranking only, at one lookup per candidate. A new tag needs a content-based input. Graph embeddings and model outputs come from other models, so the ranker must read the version it was trained with.

**What goes wrong.**

- **A user x item feature in the video tower.** The video's vector then depends on the user, so the 3 billion vectors can no longer be computed in advance, and the index cannot be used.
- **A new tag with only an ID.** It has no trained row, so the tag profile ignores it until a retrain.
- **A graph embedding from a newer retrain.** It lies in a different space than the one the ranker learned, so the input is wrong and nothing errors.
- **An upstream retrain with no ranker retrain.** The same video's quality input changes from 0.60 to 0.80, and the ranker's scores change with no change to the ranker.

> PITFALL: Judging account features by their average importance. Warm users dominate the average, so the features look weak. For a new user they are among the few inputs that exist.

**Same pattern elsewhere.** Ads ranking computes user x item features the same way. "This user's past click rate with this advertiser" depends on both sides, so it is computed per ad, at ranking time (See A4.3.4). The generic principle: compute in advance what depends on one side only, and compute per pair only what depends on both.

#### Check yourself

1. Walk through why "has she watched this creator" cannot enter the two-tower video tower. What does it cost in ranking for one request?
2. A job site ranks postings for a job seeker. It has the seeker's account age, whether the seeker applied to this company before, the seeker's skill tags, the number of the seeker's contacts who work at this company, and a spam classifier's score for the posting. Put each into one of the five groups, and name one condition for each.
3. The quality team retrains its classifier on Monday. The ranker is not retrained. On Tuesday the ranker's click rate changes. What happened, and which three rules would have handled it?

<details><summary>Answers</summary>

1. The video tower must compute every video's 64 numbers without knowing the user. Then all 3 billion vectors can be computed in advance and searched with the index. "Has she watched this creator" has a different value for every user, so the video side would depend on the user. In ranking it costs one lookup per candidate, so 100 lookups per request for each such feature.
2. Account age is account status: it exists at signup, so it helps new seekers most. "Applied to this company before" is user x item: ranking only, one lookup per posting. The skill tags are tags: a new skill tag needs an input from its text embedding. The contacts at the company are a social-graph count: a graph embedding would need the version the ranker was trained with. The spam score is a model output: log the spam model's version, and retrain the ranker when it changes.
3. The classifier's retrain shifted its output for the same posts, for example from 0.60 to 0.80. The ranker's input changed with no change to the ranker, so its scores changed. The rules: log the classifier's version with each impression, retrain or recalibrate the ranker when the classifier changes and monitor that input, and train the classifier only on data before the ranker's training cutoff.

</details>

*Source: core A3.1 (Account, User x Item, Tag, Social and Model-Output Features; Measuring Feature Importance: measure by segment); core A4.3 (What Can Be Crossed); core A4.7 (Multiple Retrieval Sources); core A2.6 (leakage); review R02 #46, R02 #47.*

### A3.1.4 Freshness features

**The question.** A view count says how many people watched. It does not say when. Which time features does the ranker need, and how is each one computed so that training and serving read the same thing?

> EXAMPLE: Two videos each have 1,000 views in the last 7 days. Video P was uploaded 2 hours ago. Video Q was uploaded 6 days, or 144 hours, ago.
>
> | Video | Views in 7 days | Item age | Views per hour since upload |
> |---|---|---|---|
> | P | 1,000 | 2 hours | 1,000 / 2 = 500 |
> | Q | 1,000 | 144 hours | 1,000 / 144 = 6.9 |

The view count is the same input for both videos. With item age next to it, the model can see that P gathers views 72 times as fast as Q. Freshness features are the inputs that describe time in this way. There are four kinds:

| Feature | Definition | What it lets the model do | Failure |
|---|---|---|---|
| Item age | impression time minus upload time | tell "new, few views" from "old, few views"; learn how users respond to new videos | computed at training-job time: training rows read older than they were |
| User recency | time since the user's last action or session | tell a user back after a month from a user active a minute ago | read from a daily table: a user active in this session looks absent |
| Time-decayed counts | counts in windows, or counts where old events weigh less | weight recent behaviour above lifetime totals | lifetime counts let an old viral video outscore a current one |
| Feature staleness | the age of a feature value when the model reads it | discount a value computed long ago | training reads one staleness and serving another: training-serving skew |

**1. Item age.** The feature job subtracts the video's upload time from the row's impression time. Raw upload time is a timestamp, not a usable feature. The same upload time means a new video in one row and an old video in a row a month later. This is why upload time alone is tier 4 (See A3.1.2), while item age is a useful input.

The failure is to subtract from the wrong clock. A row's impression was on Aug 3 at 10:00, for a video uploaded at 08:00, so its true age is 2 hours. A training job that runs on Sept 1 at 00:00 and uses its own clock writes 688 hours, about 29 days. Serving computes each request's true age. So the training rows read older than they were, and the model learns from skewed inputs (See A2.6.5).

**2. User recency.** It is the time since the user's last action or session. It separates a user who comes back after a month, whose history is old, from a user who was active a minute ago. The failure is to read it from a daily table. Suppose she returns at 20:00 after 30 days away. The table was built at 00:00, so at 21:00, in the middle of her session, it still reads 30 days. An active user looks absent.

**3. Time-decayed counts.** Each event counts less as it gets older. The half-life is the age at which an event counts half. The count is:

```
decayed count = sum over events of exp(-lambda x event age)
lambda = ln 2 / half-life
24-hour half-life: an event 24 hours old counts 0.5; 48 hours old, 0.25
```

A worked case, with a 24-hour half-life. A video got one view at hour 0, one at hour 12 and one at hour 24. At hour 48 those views are 48, 36 and 24 hours old. They count 0.250 + 0.354 + 0.500 = 1.104.

The counter does not need to store the three events. It keeps one number and updates it in two steps:

```
on each new event:   c = c x exp(-lambda x dt) + 1     # dt = time since the last update
at request time:     c x exp(-lambda x time since the last update)
```

1. At hour 0 the counter sets c = 1.
2. At hour 12 it decays c by 12 hours, to 0.707, and adds 1: c = 1.707.
3. At hour 24 it decays c to 1.207 and adds 1: c = 2.207.
4. At hour 48 a request reads c and decays it by the 24 hours since the last update: 2.207 x 0.5 = 1.104.

The result equals the sum over the three events. So one number per item replaces a stored window of events. The figure shows how the half-life changes each event's weight.

<figure class="viz" id="viz-A3-1-4-decay">
<div class="ctl"><label for="hl314">Half-life</label><input type="range" id="hl314" min="0" max="4" step="1" value="2"><output id="o314"></output></div>
<svg viewBox="0 0 700 300" role="img" aria-label="The weight of one event against its age in hours, for the chosen half-life, with the three events of the worked case marked"></svg>
<figcaption>The weight of one event against its age, over 7 days. The magenta points are the three views of the worked case, read at hour 48. A shorter half-life makes old events count less.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-1-4-decay'),svg=f.querySelector('svg'),r=f.querySelector('#hl314'),o=f.querySelector('#o314');
const H=[6,12,24,48,168],AG=[48,36,24],x0=60,x1=640,X=a=>x0+a/168*(x1-x0),Y=w=>200-w*160;
const f2=v=>v.toFixed(3);
const draw=()=>{const h=H[+r.value],lam=Math.log(2)/h,w=a=>Math.exp(-lam*a);o.textContent=h<168?h+' hours':'168 hours (7 days)';
let s=`<text x="8" y="20" font-size="15" fill="var(--ink)">Half-life ${h} hours: lambda = ln 2 / ${h} = ${lam.toFixed(4)} per hour</text>`;
for(let d=0;d<=7;d++){const x=X(24*d);s+=`<line x1="${x}" y1="40" x2="${x}" y2="200" stroke="var(--line)"/><text x="${x}" y="220" text-anchor="middle" font-size="13" fill="var(--mute)">${24*d}h</text>`}
s+=`<line x1="${x0}" y1="200" x2="${x1}" y2="200" stroke="var(--mute)"/><text x="52" y="${Y(1)+5}" text-anchor="end" font-size="13" fill="var(--mute)">1.0</text><text x="52" y="${Y(0.5)+5}" text-anchor="end" font-size="13" fill="var(--mute)">0.5</text><text x="52" y="${Y(0)+5}" text-anchor="end" font-size="13" fill="var(--mute)">0</text>`;
const hx=X(h),right=h<120;
s+=`<line x1="${hx}" y1="40" x2="${hx}" y2="200" stroke="var(--c1)" stroke-dasharray="5 4"/><text x="${right?hx+6:hx-6}" y="54" text-anchor="${right?'start':'end'}" font-size="13" fill="var(--c1)">half-life: weight 0.5</text>`;
let pts=[];for(let a=0;a<=168;a+=1)pts.push(X(a).toFixed(1)+','+Y(w(a)).toFixed(1));
s+=`<polyline points="${pts.join(' ')}" fill="none" stroke="var(--c1)" stroke-width="2.5"/>`;
let sum=0;AG.forEach(a=>{const v=w(a);sum+=v;s+=`<circle cx="${X(a)}" cy="${Y(v)}" r="6" fill="var(--c2)"/><text x="${X(a)+9}" y="${Y(v)-7}" font-size="13" fill="var(--ink)">${f2(v)}</text>`});
s+=`<text x="8" y="250" font-size="14" fill="var(--ink)">Three views, 48, 36 and 24 hours old, count ${AG.map(a=>f2(w(a))).join(' + ')} = ${f2(sum)}.</text>`;
s+=`<text x="8" y="274" font-size="14" fill="var(--ink)">One view 7 days old counts ${w(168)<0.0001?'less than 0.0001':w(168)<0.01?w(168).toFixed(4):f2(w(168))}. A lifetime count would give every view the weight 1.</text>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

The read step must apply the decay up to the request time. Without it, a video that stopped getting views keeps the count from its last view. In the worked case, suppose no view comes after hour 24. One week later, at hour 192, the correct count is 2.207 x 0.5^7 = 0.017. A counter without the read step still reports 2.207.

Lifetime counts fail in a different way. In an illustration, an old viral video has 5,000,000 lifetime views and got 100 yesterday. A current video has 20,000 views, all in the last day. The lifetime count puts the old video 250 times higher, and the last-24-hours count puts the current one 200 times higher. Windowed counts are the other way to weight recent events (See A3.1.5). No formula sets the half-life: it is tuned.

**4. Feature staleness.** It is the age of a feature value when the model reads it, so the model can discount a value computed long ago. The failure is a different staleness in training and at serving. For example, training rows join values up to 24 hours old from a daily table, while serving reads values minutes old from a streaming store (an illustration). The same input then means two things, which is training-serving skew (See A2.6.5).

**The point-in-time rule.** Every freshness feature is computed from "now". In training, "now" is the row's impression time. At serving, "now" is the request time. Computing from any other time is leakage or skew, as the item-age example showed (See A2.6.4).

**A feature, or a re-ranking slot.** A freshness feature lets the ranker learn from clicks how much users want new videos. But it learns only from impressions of new videos, and the previous system decided how many were shown (See A7.2.2). The freshness rule at re-ranking guarantees a new video in every slate, such as at least 1 of the 10 under a day old (See A6.6.2). It does not depend on that history.

**The rule.** Compute time features as differences from the row's own "now": the impression time in training and the request time at serving. Weight counts by recency, with windows or with exponential decay, and apply the decay again when the count is read.

**What goes wrong.**

- **Item age from the job's clock.** A 2-hour-old video reads 688 hours in training.
- **User recency from a daily table.** A user active for an hour still reads 30 days away.
- **Decay with no read step.** A video with no views for a week still reads 2.207 in place of 0.017.
- **Lifetime counts.** An old viral video outranks a current one by 250 to 1, though the current one leads 200 to 1 over the last day.

> KEY: Freshness features are differences from "now": item age, user recency, decayed counts and the staleness of a value. "Now" is the impression time in training and the request time at serving. A decayed count uses lambda = ln 2 / half-life, so with a 24-hour half-life a 48-hour-old event counts 0.25.

**Same pattern elsewhere.** Drift handling uses the same form, `exp(-lambda x dt)` (See A2.5.3). A freshness score decays with the time since upload. A recency-weighted loss multiplies each training sample's loss by the same weight. The generic principle: an exponential decay with a tuned half-life turns "how long ago" into a weight between 0 and 1.

#### Check yourself

1. Walk through the decayed counter for views at hours 0, 12 and 24, with a 24-hour half-life. What does a request read at hour 48? What does it read at hour 192 if no view arrives after hour 24, with and without the read step?
2. An online store uses "days since the product was listed", "days since the shopper's last visit" and "purchases with a 7-day half-life". The last-visit value comes from a table built each night. A shopper returns after 30 days and browses for an hour. What does the model read, and what is the fix?
3. A training job runs on Sept 1 at 00:00 and computes item age as "now minus upload time". A row's impression was on Aug 3 at 10:00, for a video uploaded on Aug 3 at 08:00. What does the row read, what does serving read for a similar video, and what is the fix?

<details><summary>Answers</summary>

1. At hour 0 the counter is 1. At hour 12 it decays to 0.707 and adds 1, so it is 1.707. At hour 24 it decays to 1.207 and adds 1, so it is 2.207. At hour 48 the request decays it by 24 hours: 2.207 x 0.5 = 1.104. That equals 0.250 + 0.354 + 0.500 for views 48, 36 and 24 hours old. At hour 192 the read step decays it by 168 hours, seven half-lives: 2.207 x 0.5^7 = 0.017. Without the read step the counter still reports 2.207.
2. The table still says 30 days, so the model treats an active shopper as absent during the whole visit. Recency must be computed from "now", the request time, using the newest activity. So it is read from a store that is updated during the session, not from a nightly table.
3. The row reads 688 hours, about 29 days, because the job subtracted from its own clock. Serving computes the true age of a similar video, 2 hours. So training and serving disagree, which is skew. The fix is the point-in-time rule: in training, "now" is the impression time, so the row reads 2 hours.

</details>

*Source: core A3.1 (Freshness Features); core A2.5 (freshness score and recency-weighted loss); core A2.6 (point-in-time correctness; training-serving skew); core A6.1 (freshness slot); core A7.2 (missing labels); review R02 #44.*

### A3.1.5 Real-time counters and trend features

**The question.** A video started trending 20 minutes ago. The ranker's weights were trained hours or days ago. Which input tells the ranker what happened in the last minutes and hours?

Real-time counters do. They are counts and rates over short windows, updated by a streaming job and read at each request. The weights cannot hold this information, because even the fastest retrain runs only every 6-12 hours (See A8.5.1).

> EXAMPLE: Two videos each got 1,000 views in the last hour.
>
> | Video | Views, last hour | Views, last 7 days | Views per hour over 7 days | Ratio: last hour / 7 days |
> |---|---|---|---|---|
> | A | 1,000 | 168,000 | 1,000 | 1.0: steady |
> | B | 1,000 | 16,800 | 100 | 10: rising |

The last hour alone gives A and B the same input. The ratio of a short window to a long window, each as a rate per hour, shows that B is rising and A is steady. The numbers are illustrations.

**The pipeline, step by step.**

1. The event log records each impression, click and view as it happens (See A2.1.2).
2. A streaming job reads the log and updates the counters within seconds to minutes. Per video, it counts impressions, clicks and the click rate over the last 5 minutes, 1 hour, 24 hours and 7 days. Per user, it counts, for example, clicks per category in the last hour.
3. The job writes the counters to an online key-value store, a store that returns one value per key within milliseconds.
4. At each request, the ranker reads the counters of the user and of each candidate.

**Two ratios tell a spike from growth.** One ratio shows change, but not what kind. A second ratio at a longer scale tells a short spike from sustained growth. The numbers below are illustrations.

| Video | Last hour | Last 24 hours | Last 7 days | 1h / 24h ratio | 24h / 7d ratio | Pattern |
|---|---|---|---|---|---|---|
| A | 1,000 | 24,000 | 168,000 | 1,000 / 1,000 = 1.0 | 1,000 / 1,000 = 1.0 | steady |
| C | 5,000 | 28,000 | 172,000 | 5,000 / 1,167 = 4.3 | 1,167 / 1,024 = 1.14 | spike |
| D | 2,000 | 36,000 | 84,000 | 2,000 / 1,500 = 1.33 | 1,500 / 500 = 3.0 | sustained growth |

Each ratio divides rates per hour. For video C, 28,000 views over 24 hours is 1,167 per hour, and 172,000 over 168 hours is 1,024 per hour. C's last hour is far above its day, and its day is close to its week: a spike. D's hour is above its day, and its day is above its week: sustained growth.

**Smoothing low counts.** A rate from a few impressions is mostly noise. A new video with 2 clicks in 3 impressions has a raw click rate of 0.667. A proven video with 1,500 clicks in 10,000 impressions has 0.15. Ranked by raw rate, the new video comes first on the evidence of 3 impressions. The fix pulls a low count toward a prior, a starting estimate such as the product's average click rate:

```
smoothed CTR = (clicks + a x prior_ctr) / (impressions + a)
prior_ctr = 0.085 (the product's click rate), a = 100 pseudo-impressions (illustrative)
2 clicks / 3 impressions:          raw 0.667, smoothed (2 + 8.5) / 103 = 0.102
2,000 clicks / 3,000 impressions:  raw 0.667, smoothed 2,008.5 / 3,100 = 0.648
```

The smoothing step adds a pseudo-impressions that click at the prior rate. With 3 real impressions, the 100 pseudo-impressions dominate, so the result stays near 0.085. With 3,000 real impressions, they hardly matter. The proven video's smoothed rate is (1,500 + 8.5) / 10,100 = 0.149. So the new video now ranks below it, until more impressions confirm its rate. The prior can also be set per category instead of one global rate.

<figure class="viz" id="viz-A3-1-5-smooth">
<div class="ctl"><label for="i315">Impressions</label><input type="range" id="i315" min="0" max="6" step="1" value="0"><output id="o315"></output><label for="a315">a</label><input type="range" id="a315" min="0" max="3" step="1" value="2"><output id="p315"></output></div>
<svg viewBox="0 0 700 236" role="img" aria-label="Raw and smoothed click rate of a new video that is clicked 2 times in every 3 impressions, against the prior and a proven video's smoothed rate"></svg>
<figcaption>A new video clicked 2 times in every 3 impressions. Move the impressions to see the smoothed rate approach the raw 0.667. Set a to 0 to switch smoothing off. The green mark is the proven video's smoothed rate: 1,500 clicks in 10,000 impressions.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-1-5-smooth'),svg=f.querySelector('svg'),ri=f.querySelector('#i315'),ra=f.querySelector('#a315'),oi=f.querySelector('#o315'),oa=f.querySelector('#p315');
const I=[3,9,30,90,300,900,3000],A=[0,10,100,1000],P=0.085,x0=170,W=490,X=v=>x0+v/0.7*W,fmt=v=>v.toLocaleString('en-US');
const sm=(c,i,a)=>(c+a*P)/(i+a);
const draw=()=>{const i=I[+ri.value],c=i*2/3,a=A[+ra.value];oi.textContent=fmt(i);oa.textContent=fmt(a);
const raw=c/i,s=sm(c,i,a),pv=sm(1500,10000,a),xs=X(s),xr=X(raw),xp=X(P),xv=X(pv);
let g=`<text x="8" y="20" font-size="15" fill="var(--ink)">${fmt(c)} clicks in ${fmt(i)} impressions, a = ${fmt(a)}${a?'':' (no smoothing)'}</text>`;
g+=`<text x="8" y="56" font-size="14" fill="var(--ink)">raw click rate</text><rect x="${x0}" y="42" width="${xr-x0}" height="20" rx="3" fill="var(--c3)" fill-opacity="0.6"/><text x="${xr+6}" y="57" font-size="13" fill="var(--ink)">${raw.toFixed(3)}</text>`;
g+=`<text x="8" y="94" font-size="14" fill="var(--ink)">smoothed</text><rect x="${x0}" y="80" width="${Math.max(2,xs-x0)}" height="20" rx="3" fill="var(--c2)" fill-opacity="0.8"/><text x="${Math.max(xs,x0+2)+6}" y="95" font-size="13" fill="var(--ink)">${s.toFixed(3)}</text>`;
g+=`<line x1="${xp}" y1="106" x2="${xp}" y2="126" stroke="var(--mute)" stroke-width="2"/><line x1="${xv}" y1="106" x2="${xv}" y2="126" stroke="var(--c4)" stroke-width="3"/>`;
g+=`<line x1="${x0}" y1="126" x2="${x0+W}" y2="126" stroke="var(--mute)"/>`;
for(let k=0;k<=7;k++){const v=k/10,x=X(v);g+=`<line x1="${x}" y1="126" x2="${x}" y2="131" stroke="var(--mute)"/><text x="${x}" y="146" text-anchor="middle" font-size="13" fill="var(--mute)">${v===0?'0':v.toFixed(1)}</text>`}
g+=`<text x="${xp-4}" y="166" text-anchor="end" font-size="13" fill="var(--mute)">prior 0.085</text><text x="${xv+4}" y="166" font-size="13" fill="var(--c4)">proven video ${pv.toFixed(3)}</text>`;
const above=s>pv;
g+=`<text x="8" y="198" font-size="14" fill="var(--ink)">${a?`Smoothed: (${fmt(c)} + ${fmt(a)} x 0.085) / (${fmt(i)} + ${fmt(a)}) = ${s.toFixed(3)}.`:`With a = 0 the smoothed rate equals the raw rate, ${raw.toFixed(3)}.`}</text>`;
g+=`<text x="8" y="222" font-size="14" fill="${above?'var(--c3)':'var(--c4)'}">The new video ranks ${above?'above':'below'} the proven video${above&&i<10?', on the evidence of '+i+' impressions':''}.</text>`;
svg.innerHTML=g};
ri.addEventListener('input',draw);ra.addEventListener('input',draw);draw()})();
</script>
</figure>

**Training must use the value as of the impression.** Two ways give it. The serving system logs the value the ranker read, with the impression (See A2.1.3). Or the training pipeline recomputes the value point-in-time, from events before the impression only (See A2.6.4). A counter recomputed later leaks the label, step by step:

1. At 12:00 the ranker reads "2 clicks in 3 impressions in the last hour" for a video, and shows it. This impression is clicked at 12:01.
2. A training job later recomputes the counter for that row over the hour after 12:00. The count now includes the 12:01 click.
3. So every clicked row reads one click more than every unclicked row with the same history. The feature carries its own row's label, which is leakage.

**A stale counter needs an alert.** Suppose the streaming job stops at 14:00. The store keeps the last values, so at 15:00 video D still reads its 14:00 counts. A rising video then looks flat, and nothing errors. Serving also reads values that differ from those training saw, which is training-serving skew (See A2.6.5). Two alerts catch it: one on the time since each counter's last update, and one on the volume of events the job reads.

**The rule.** Read recent activity from counters over several windows, and compare windows with ratios of rates. Smooth low counts toward a prior. Train on the value as of the impression. Alert when the counters stop updating.

**What goes wrong.**

- **No counters.** The weights reflect the data of the last retrain, 6-12 hours old or more, so a video that started trending 20 minutes ago looks like any other.
- **No smoothing.** A new video with 2 clicks in 3 impressions reads 0.667 and ranks above a proven video at 0.15.
- **Counters recomputed after the fact.** Each clicked row reads its own click, so the feature leaks the label.
- **A stalled streaming job.** The store keeps serving old values, rising videos look flat, and no error appears.

> KEY: Real-time counters count events per user and per video over windows from 5 minutes to 7 days. A ratio of a short window's rate to a long window's rate shows change, and two ratios tell a spike from growth. Smoothing with a prior of 0.085 and a = 100 turns 2 clicks in 3 impressions into 0.102 in place of 0.667.

#### Check yourself

1. Videos C and D both have a last-hour rate above their 24-hour rate. Walk through the two ratios for each, and say which one is a spike and which one is growing.
2. An online store ranks products by conversion rate. A new product has 3 purchases in 4 views. A proven product has 3,000 purchases in 4,000 views. The store's average conversion rate is 0.02. With a = 100, what is each smoothed rate, and which ranks first?
3. The streaming job that updates the counters stalls for 2 hours. What does the ranker read in those 2 hours, what happens to rising videos, and which two alerts catch it?

<details><summary>Answers</summary>

1. Video C: 5,000 per hour in the last hour against 1,167 per hour over 24 hours gives 4.3. 1,167 per hour against 1,024 per hour over 7 days gives 1.14. The hour is far above the day, and the day is close to the week, so C is a spike. Video D: 2,000 against 1,500 gives 1.33, and 1,500 against 500 gives 3.0. Both ratios are above 1, so D is growing over days.
2. New product: (3 + 100 x 0.02) / (4 + 100) = 5 / 104 = 0.048. Proven product: (3,000 + 2) / (4,000 + 100) = 3,002 / 4,100 = 0.732. Both raw rates are 0.75. Smoothing leaves the proven product almost unchanged and pulls the new one toward 0.02. So the proven product ranks first until the new one has more views.
3. The store keeps the last values, so the ranker reads counts from 2 hours ago. A video that started rising in those 2 hours looks flat, and nothing errors. Serving also reads values unlike the ones training saw. The alerts are on the time since each counter's last update and on the volume of events the job reads.

</details>

*Source: core A3.1 (Real-Time Counters and Trend Features; Freshness Features); core A2.1 (streaming pipeline; feature logging); core A2.6 (point-in-time correctness; training-serving skew); core A8.5 (retrain cadence); review R02 #46.*

#### What to remember

- A user's features form three layers. Long-term preference changes over days to months and is read from a store. Short-term intent, such as the last ~5 videos in retrieval and ~10 in ranking, changes over minutes and is read per request. Context arrives with each request. Popularity uses none of them.
- Each row holds 300 features: 55 about the user, 235 about the video and 10 about the moment. The tiers: the user and video IDs are critical, history and popularity high, context medium, and upload time and language low.
- An ID carries no information by itself. It is the address of an embedding row that training fills with what the clicks showed. New users and new videos lack the strongest features, so their embeddings are weak guesses from metadata.
- User x item features, such as "has the user watched this creator", are among the strongest ranking features. They cannot enter the video tower, and they cost one lookup per candidate: 100 per request.
- A model-output feature changes when its upstream model is retrained. Log the upstream version, retrain or recalibrate the ranker when it changes, and train the upstream model only on data before the ranker's cutoff.
- Freshness features are differences from "now": item age is the impression time minus the upload time. A decayed count uses lambda = ln 2 / half-life, so with a 24-hour half-life a 48-hour-old event counts 0.25. Decay again at read time.
- Real-time counters cover 5 minutes to 7 days, because the fastest retrain runs every 6-12 hours. Two window ratios tell a spike from growth. Smoothing with a prior of 0.085 and a = 100 turns 2 clicks in 3 impressions into 0.102.
- Static metadata and content encodings are fixed at upload, views refresh every hour, and counters within minutes. So every time feature and counter is read as of the impression in training and as of the request at serving. Otherwise it leaks the label or differs from serving.

## A3.2 Categorical features: one-hot, sparse and dense, embeddings

How is a categorical feature turned into numbers a model can use? A3.1 listed the features of a row. Many of them are categorical: they take one value out of a fixed set, such as one of 4 age groups or one of 50 million creators. A model reads only numbers, so each value needs a list of numbers. This module first compares the two ways to give it one, a one-hot list and a learned embedding, and covers rare and new values. Then it sorts features into sparse and dense. The split matters because an ID-like feature in dense form would need 50 million numbers per row. Then the module sets the size of a categorical feature's learned embedding. It shows that the constants of the usual formula are measured, not derived. Choosing the size uses overfitting, which B1.4 covers in general (See B1.4.1).

**Builds on:** the 300 features of a row and their tiers (See A3.1.2).

### A3.2.1 One-hot encoding vs embeddings

**The question.** A categorical value can enter the model as a one-hot list or as a learned embedding. When is one-hot enough? Why do features with millions of values need embeddings or hashing, and what happens to values that are rare or new?

A categorical feature takes one value out of a fixed set. Its cardinality is the number of values in the set. Two encodings turn a value into numbers:

- **One-hot.** A list as long as the cardinality, with a 1 in the value's position and 0 everywhere else. Age group 2 of 4 is [0, 1, 0, 0].
- **Embedding.** A learned table with one row of d numbers per value. A lookup returns the value's row (See A3.2.3).

> EXAMPLE: The age group has cardinality 4. Here is a table of learned weights with one row per group and 4 numbers per row. It is the same table as in A3.2.3, and the values are an illustration.
>
> | Row | 4 learned numbers |
> |---|---|
> | group 1 | 0.12, -0.40, 0.05, 0.31 |
> | group 2 | -0.22, 0.18, 0.47, -0.09 |
> | group 3 | 0.08, 0.36, -0.15, 0.27 |
> | group 4 | -0.30, -0.11, 0.20, 0.44 |

**The two are one computation.** Suppose the one-hot list for group 2 enters a first layer whose weights are this table.

1. The first layer has one row of weights per input position: 4 rows of 4 numbers.
2. It multiplies each input number by that position's row and adds the results: 0 x row 1 + 1 x row 2 + 0 x row 3 + 0 x row 4.
3. Every term is zero except row 2. So the layer outputs row 2: -0.22, 0.18, 0.47, -0.09.
4. An embedding lookup reads row 2 directly. It returns the same 4 numbers with no multiplication.

So one-hot into a first layer of width H is an embedding of width H. The embedding layer differs in two ways. First, d is chosen much smaller than a first layer's width, by the formula of A3.2.3. Second, the lookup never builds the list as long as the cardinality.

<figure class="viz" id="viz-A3-2-1-onehot">
<div class="ctl"><button type="button" data-g="0">Group 1</button><button type="button" data-g="1">Group 2</button><button type="button" data-g="2">Group 3</button><button type="button" data-g="3">Group 4</button></div>
<svg viewBox="0 0 720 240" role="img" aria-label="A one-hot list for the chosen age group, multiplied by a 4 by 4 table of weights, selects one row of the table"></svg>
<figcaption>Pick a group. The one-hot list has a single 1, so the multiplication keeps exactly one row of the table. An embedding lookup returns that row without multiplying.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-2-1-onehot'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const Wt=[[0.12,-0.40,0.05,0.31],[-0.22,0.18,0.47,-0.09],[0.08,0.36,-0.15,0.27],[-0.30,-0.11,0.20,0.44]];
const n=v=>v.toFixed(2);
const draw=g=>{bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.g===g)));
let s=`<text x="8" y="20" font-size="15" fill="var(--ink)">The one-hot list for group ${g+1}, times the 4 x 4 weight table</text>`;
s+=`<text x="48" y="48" text-anchor="middle" font-size="13" fill="var(--mute)">one-hot</text><text x="300" y="48" text-anchor="middle" font-size="13" fill="var(--mute)">weight table: one row per input position</text><text x="617" y="96" text-anchor="middle" font-size="13" fill="var(--mute)">output: 4 numbers</text>`;
for(let i=0;i<4;i++){const y=56+i*32,on=i===g;
s+=`<rect x="30" y="${y}" width="36" height="28" rx="4" fill="${on?'var(--c2)':'var(--soft)'}" fill-opacity="${on?0.3:1}" stroke="${on?'var(--c2)':'var(--line)'}"/><text x="48" y="${y+19}" text-anchor="middle" font-size="14" fill="var(--ink)">${on?1:0}</text>`;
s+=`<rect x="120" y="${y}" width="360" height="28" rx="4" fill="${on?'var(--c2)':'var(--soft)'}" fill-opacity="${on?0.18:1}" stroke="${on?'var(--c2)':'var(--line)'}" stroke-width="${on?2:1}"/><text x="132" y="${y+19}" font-size="13" fill="var(--mute)">row ${i+1}</text>`;
Wt[i].forEach((v,j)=>{s+=`<text x="${215+j*72}" y="${y+19}" text-anchor="middle" font-size="14" fill="${on?'var(--ink)':'var(--mute)'}">${n(v)}</text>`})}
s+=`<text x="93" y="126" text-anchor="middle" font-size="18" fill="var(--ink)">x</text><text x="502" y="126" text-anchor="middle" font-size="18" fill="var(--ink)">=</text>`;
s+=`<rect x="525" y="104" width="185" height="28" rx="4" fill="var(--c2)" fill-opacity="0.3" stroke="var(--c2)"/><text x="617" y="123" text-anchor="middle" font-size="14" fill="var(--ink)">${Wt[g].map(n).join(', ')}</text>`;
s+=`<text x="8" y="206" font-size="14" fill="var(--ink)">${[0,1,2,3].map(i=>(i===g?1:0)+' x row '+(i+1)).join(' + ')} = row ${g+1}.</text>`;
s+=`<text x="8" y="230" font-size="14" fill="var(--ink)">A lookup reads row ${g+1} directly: the same 4 numbers, with no multiplication.</text>`;
svg.innerHTML=s};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.g)));draw(1)})();
</script>
</figure>

**How they compare.** H is the width of the first layer, and d is the embedding size.

| | One-hot into the model | Embedding |
|---|---|---|
| Numbers per value entering the model | a list as long as the cardinality; H weights per value in the first layer | d, from `min(64, max(4, cardinality // 2))` |
| Parameters | cardinality x H | cardinality x d |
| Values that behave alike | every pair of values is equally different | d numbers per value can place values that behave alike near each other, so the layers after the lookup treat them alike |
| A rare value | trained only by its own rows | trained only by its own rows too; a value seen a handful of times keeps a poorly trained row |
| A value not seen in training | no position | no row: it needs a reserved "unknown" row or hashing |

**Memory, with creator_id.** creator_id has 50 million values.

- As an embedding with d = 64: 50 million x 64 = 3.2 billion parameters. At 4 bytes each, that is 12.8 GB.
- As one-hot into a first layer of 1,024 units, the width of the ranker's deep network (See A5.3.7): 50 million x 1,024 = 51.2 billion parameters, 204.8 GB. That is 16 times more.

**When one-hot is fine.** Features with few values, where every value has many training rows. Examples are device type (3 values), premium status (2) and age group (4). At cardinality 4 the formula gives d = 4, the same width as one-hot, so the choice changes little. At high cardinality one-hot fails on memory and gives the values no shared structure.

**The hashing trick.** A hash function turns any value into a large number, always the same number for the same value. Then `row = hash(value) mod B` keeps the remainder after dividing by B, so it gives a row number from 0 to B - 1.

- The table has B rows, whatever the cardinality. A value never seen before still gets a row at serving, and no vocabulary has to be updated.
- The cost is collisions. Values that hash to the same row share one vector, so the model cannot tell them apart. N values in B rows put N / B values in each row on average: 1 billion IDs in 100 million rows put about 10 in each (See A5.7.2).
- B = N does not remove collisions, because the hash places values at random. Four IDs hashed into 4 rows can go to rows 2, 0, 2 and 3. Row 1 stays empty, and row 2 holds two IDs. At large N, about 37% of the rows (1/e) stay empty, so other rows hold two or more values.
- Two fixes exist. More rows reduce sharing and cost memory. A vocabulary gives each frequent value its own row, and hashing handles the rest.

**Rare values stay noisy.** The backward pass updates only the embedding rows of IDs in the batch. This is a sparse update (See B1.4.5). So an ID seen in a handful of training rows gets a handful of updates, and its row stays close to its random start. The model then reads a nearly random vector for that ID, which differs from ID to ID and has no meaning.

The fix is a minimum-frequency threshold, m. The vocabulary is built from the training window. Every ID seen fewer than m times maps to one shared out-of-vocabulary (OOV) row. That row trains on the rows of all rare IDs together, so it learns what "a rare item" predicts on average. m is tuned on validation data.

| m | Effect | Failure |
|---|---|---|
| too low | rare IDs keep their own rows | those rows stay near random and add noise |
| too high | many real IDs from the long tail share the OOV row | IDs with enough data to learn lose their own signal |

The threshold also trains the row for "not seen in training", because rare training IDs now map to it (See A3.3.4). Without a threshold, no training row reaches that row, and it stays at its random start.

**New values at serving.** About 100k new videos arrive per day. Retrains come every 6-12 hours, so 25k to 50k new videos have no row at any time. A new ID can read one of three things:

| Option | What the new ID reads | Failure |
|---|---|---|
| OOV row | the learned "rare item" average | none beyond the average: the new video is not told apart from other rare videos |
| Hashing | the row of whatever IDs share its bucket | another video's trained vector: a specific, wrong input |
| A new row, randomly initialized | a random vector | noise until the next retrain trains it |

The OOV row is the safe default. Until the retrain, the content features carry what is specific to the new video (See A3.5.1).

**The vocabulary is part of the model version.** The map from ID to row is built at training time. Serving must use the same map. A map from a different build sends IDs to other IDs' rows, and nothing errors. That is training-serving skew (See A2.6.5).

**The rule.** Use one-hot only for features with few values and many rows per value. Use an embedding table for everything else, with a minimum-frequency threshold and a shared OOV row. Use hashing when new values must get a row without a vocabulary update, and give it enough rows. Ship the vocabulary with the model.

**What goes wrong.**

- **One-hot for creator_id.** 51.2 billion parameters, 16 times the embedding's 3.2 billion.
- **Hashing into exactly N rows.** About 37% of the rows stay empty, so many IDs share a vector.
- **No frequency threshold.** Rare IDs read near-random rows, and the "unseen" row never trains.
- **A vocabulary from a different build.** IDs read other IDs' rows, with no error.

**Same pattern elsewhere.** Hashed title n-grams use the same trick. Any word group in a new title maps to one of 2^20 = 1,048,576 buckets, so no word list needs an update (See A3.2.2). The generic principle: a fixed-size table gives every value a row at the cost of sharing, and more rows reduce the sharing.

#### Check yourself

1. Walk through why the one-hot list for age group 3, entered into a first layer, gives the same output as an embedding lookup of row 3. What does creator_id cost each way?
2. An online store hashes 40 million product IDs into a table of 40 million rows. A teammate says each product now has its own row. About how many rows stay empty, and what does a product that shares a row read? What are the two fixes?
3. A video uploaded 3 hours after the last retrain becomes a candidate. What could its ID lookup return under each of the three options, and which is the safe default?

<details><summary>Answers</summary>

1. The one-hot list is [0, 0, 1, 0]. The first layer multiplies each input by its row and adds: 0 x row 1 + 0 x row 2 + 1 x row 3 + 0 x row 4. Only row 3 remains: 0.08, 0.36, -0.15, 0.27. A lookup reads row 3 directly and returns the same numbers. creator_id as an embedding with d = 64 costs 3.2 billion parameters, 12.8 GB. As one-hot into a 1,024-unit layer it costs 51.2 billion, 16 times more.
2. About 37% of 40 million, roughly 14.7 million rows, stay empty. So many products share a row. A product in a shared row reads one vector that training fitted to all the products in that row, so the model cannot tell them apart. The fixes are more rows, or a vocabulary that gives the frequent products their own rows, with hashing for the rest.
3. Under the OOV row, it reads the learned "rare item" average. Under hashing, it reads the trained row of whatever videos share its bucket, which is a specific but wrong input. Under a new random row, it reads noise until the next retrain. The OOV row is the safe default, and the content features carry what is specific to the video until the retrain.

</details>

*Source: core A3.2 (One-Hot Encoding vs Embeddings; Rare and Unseen Categorical Values; Embedding Dimensions for Categorical Features); core A5.7 (sparse scaling, hash collisions); core A5.3 (deep network width); core A3.3 (Missing Feature Values); review R02 #44, R02 #47.*

### A3.2.2 Sparse vs dense


**The question.** Some features have a value in almost every position of their list. Others are almost all zeros. Which features are which, and why does the storage format matter?

A feature is stored as a list of numbers. Dense storage writes every position of the list, zeros included. Sparse storage writes only the positions that are not zero.

> EXAMPLE: Two features of one user, stored both ways.
>
> | Feature | Full list | Dense storage writes | Sparse storage writes |
> |---|---|---|---|
> | age group | 4 positions: [0, 1, 0, 0] | 4 numbers | 1 entry: position 2 |
> | favorite categories | 1,000 positions, 3 of them set to 1 | 1,000 numbers | 3 entries: music, comedy, sports |

The age group is a one-hot list: one position per group, with a 1 at the user's group. It has zeros too, but the list has only 4 positions. Sparse storage would save at most 3 numbers, so the age group is stored dense. The favorite categories list has 1,000 positions and only 3 ones. Dense storage would write 997 zeros that carry no information. So this feature is stored sparse.

The same test sorts every feature of the row:

| Feature | Kind | Values per row |
|---|---|---|
| age group | dense: one-hot | 4 |
| user history length | dense: one number | 1, for example 42 |
| total views | dense: one number | 1, for example 1,000,000 |
| text embedding | dense: learned numbers | 512, essentially all non-zero |
| favorite categories | sparse: ID-like | 3 of 1,000 categories |
| creator affinity | sparse: ID-like | 100 of 50 million creators |
| hashed title n-grams | sparse: bag of tokens | a few hundred of 2^20 = 1,048,576 buckets |

Two of these kinds need a definition.

- An ID-like feature lists items out of a huge set, by their IDs. Creator affinity names 100 creators out of 50 million.
- A bag of tokens records which words or word groups occur in a text, without their order. An n-gram is a run of n words from the title, such as "cooking hacks". Hashing maps each n-gram to one of 1,048,576 numbered buckets. A title fills only a few hundred of them.

<figure class="viz" id="viz-A3-2-2-sizes">
<svg viewBox="0 0 720 330" role="img" aria-label="Numbers written per row for five features: the length of the full list against the number of non-zero entries, on a log scale"></svg>
<figcaption>Numbers written per row, on a log scale where each grid line is 10 times the one before. Sparse storage writes only the magenta entries, so it saves the most for creator affinity and nothing for the text embedding.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-2-2-sizes'),svg=f.querySelector('svg');
const R=[{n:'age group (one-hot)',k:'dense',full:4,nz:1},{n:'text embedding',k:'dense',full:512,nz:512,lab:'512 (all of them)'},
{n:'favorite categories',k:'sparse',full:1000,nz:3},{n:'hashed title n-grams',k:'sparse',full:1048576,lo:100,hi:999,lab:'a few hundred'},
{n:'creator affinity',k:'sparse',full:50000000,nz:100}];
const x0=200,dx=55,W=v=>Math.log10(v)*dx,fmt=v=>v.toLocaleString('en-US');
const ticks=['1','10','100','1K','10K','100K','1M','10M','100M'];
let s=`<rect x="0" y="6" width="14" height="14" fill="var(--c1)" fill-opacity="0.6"/><text x="22" y="18" font-size="14" fill="var(--ink)">positions in the full list: dense storage writes all of them</text>
<rect x="0" y="28" width="14" height="14" fill="var(--c2)" fill-opacity="0.85"/><text x="22" y="40" font-size="14" fill="var(--ink)">non-zero entries: sparse storage writes only these</text>`;
for(let d=0;d<=8;d++){const x=x0+d*dx;s+=`<line x1="${x}" y1="56" x2="${x}" y2="304" stroke="var(--line)"/><text x="${x}" y="322" font-size="13" text-anchor="middle" fill="var(--mute)">${ticks[d]}</text>`}
R.forEach((r,i)=>{const y=60+i*50,wf=W(r.full);
s+=`<text x="0" y="${y+16}" font-size="14" fill="var(--ink)">${r.n}</text><text x="0" y="${y+34}" font-size="13" fill="var(--mute)">${r.k}</text>`;
s+=`<rect x="${x0}" y="${y+2}" width="${wf}" height="17" fill="var(--c1)" fill-opacity="0.6"/><text x="${x0+wf+6}" y="${y+15}" font-size="13" fill="var(--ink)">${fmt(r.full)}</text>`;
if(r.lo){const w1=W(r.lo),w2=W(r.hi);s+=`<rect x="${x0}" y="${y+22}" width="${w1}" height="17" fill="var(--c2)" fill-opacity="0.85"/><rect x="${x0+w1}" y="${y+22}" width="${w2-w1}" height="17" fill="var(--c2)" fill-opacity="0.35"/><text x="${x0+w2+6}" y="${y+35}" font-size="13" fill="var(--ink)">${r.lab}</text>`}
else{const w=Math.max(3,W(r.nz));s+=`<rect x="${x0}" y="${y+22}" width="${w}" height="17" fill="var(--c2)" fill-opacity="0.85"/><text x="${x0+w+6}" y="${y+35}" font-size="13" fill="var(--ink)">${r.lab||fmt(r.nz)}</text>`}});
svg.innerHTML=s})();
</script>
</figure>

**Embeddings are dense by construction.** An encoder such as BERT, CLIP or ResNet turns a title or an image into a list of learned numbers (See A3.5.5). Each number can take any value. So the list has no structural zeros, meaning zeros that the format forces, like the 997 empty categories. The 512-number text embedding from CLIP has essentially no zeros. Sparse storage would still write all 512 values, and their positions as well. It saves nothing.

> PITFALL: Expecting a sparse input to give a sparse embedding. A title's n-grams fill a few hundred of 1,048,576 buckets, so the n-gram feature is sparse. The 512 numbers that CLIP computes from the same title are dense.

**Why the format matters: scale.** 10 million interactions x 300 features = 3 billion feature values. The ID-like features would make this far larger in dense form. Suppose creator affinity were stored densely. Each row would then need 50 million numbers for that one feature, and 10 million rows would need 500 trillion. Sparse storage writes 100 entries per row, so 1 billion in total. Sparse storage saves computation as well as memory.

**The rule.** A feature is sparse when it is a very long list with almost all zeros: ID-like features and bags of tokens. Store only its non-zero entries. Everything else is dense, including every embedding.

**What goes wrong.** Dense storage of creator affinity takes 50 million numbers per row in place of 100 entries. Sparse storage of an embedding gains nothing, because almost every value is non-zero.

#### Check yourself

1. Creator affinity lists the 100 creators a user watches, out of 50 million. Walk through what dense storage and sparse storage each write for one row. Then multiply by 10 million rows.
2. An online store builds four features for each visit. Two are the IDs of the 12 products viewed, out of 40 million, and the shopper's age group, one of 5. The other two are the cart total and a 64-number embedding of the search query. Which are sparse, and which are dense?
3. A teammate proposes to store the 512-number text embeddings in sparse format "to save memory". What does it save?

<details><summary>Answers</summary>

1. Dense storage writes all 50 million positions, and all but 100 of them are zero. Sparse storage writes only the 100 creators. Over 10 million rows, dense storage needs 500 trillion numbers (10 million x 50 million). Sparse storage needs 1 billion entries (10 million x 100).
2. The viewed products are sparse: 12 entries out of 40 million, an ID-like feature. The age group is dense: a one-hot list of 5 positions. The cart total is dense: one number. The query embedding is dense: an embedding has no structural zeros, even for a short query.
3. Nothing. The embedding's 512 numbers are essentially all non-zero. So sparse storage still writes every value, and it also writes each value's position. Sparse storage only helps when almost all positions are zero.

</details>

*Source: core A3.2 (Sparse vs Dense Representation); qa Q39.*

### A3.2.3 Embedding size for categorical features


**The question.** A categorical feature becomes a list of learned numbers, called its embedding. How many numbers should that list have? And where do the constants of the usual formula come from?

A categorical feature takes one value out of a fixed set: one of 4 age groups, one of 30 video categories, one of 50 million creators. The cardinality is the number of values in the set.

> EXAMPLE: The age group has cardinality 4. Its embedding table has one row per group, and each row holds 4 learned numbers. The values are an illustration; training sets them.
>
> | Age group | Embedding: 4 learned numbers |
> |---|---|
> | group 1 | 0.12, -0.40, 0.05, 0.31 |
> | group 2 | -0.22, 0.18, 0.47, -0.09 |
> | group 3 | 0.08, 0.36, -0.15, 0.27 |
> | group 4 | -0.30, -0.11, 0.20, 0.44 |

The table works in three steps:

1. The model's embedding layer reads the user's group, say group 2.
2. The layer looks up row 2 and passes its 4 numbers to the next layer.
3. During training, the gradient adjusts the row that was used. So each table row learns from the training rows of the users in that group.

The table holds cardinality x dim learned numbers. Here that is 4 x 4 = 16. The embedding size, dim, is the number of columns. This formula sets it:

```
dim = min(64, max(4, cardinality // 2))
```

Read it from the inside out:

1. `cardinality // 2` halves the cardinality and drops any remainder.
2. `max(4, ...)` raises the result to at least 4. This is the floor.
3. `min(64, ...)` lowers the result to at most 64. This is the cap.

| Feature | Cardinality | cardinality // 2 | dim | Which step decides | Table size |
|---|---|---|---|---|---|
| age_group | 4 | 2 | 4 | the floor | 4 x 4 = 16 |
| video_category | 30 | 15 | 15 | the halving | 30 x 15 = 450 |
| creator_id | 50 million | 25 million | 64 | the cap | 50 million x 64 = 3.2 billion |
| user_id | 500 million | 250 million | 64 | the cap | 500 million x 64 = 32 billion |

The floor decides below cardinality 8, because 7 // 2 = 3 is less than 4. The halving decides from 8 to 127, and gives 4 to 63. The cap decides from 128 up, because 128 // 2 = 64. The slider shows every case.

<figure class="viz" id="viz-A3-2-3-dim">
<div class="ctl"><label for="c333">cardinality</label><input type="range" id="c333" min="0" max="12" step="1" value="5"><output id="o333"></output></div>
<svg viewBox="0 0 720 320" role="img" aria-label="The embedding size formula applied step by step to the chosen cardinality, with dim plotted against cardinality on a log scale"></svg>
<figcaption>Move the slider to apply the formula step by step. The plot marks the floor below cardinality 8, the halving from 8 to 127 and the cap from 128 up, with the four features of the table.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-2-3-dim'),svg=f.querySelector('svg'),r=f.querySelector('#c333'),o=f.querySelector('#o333');
const C=[2,4,7,8,10,30,100,127,128,1000,1000000,50000000,500000000];
const N={4:'age_group',30:'video_category',50000000:'creator_id',500000000:'user_id'};
const dimOf=c=>Math.min(64,Math.max(4,Math.floor(c/2)));
const fmt=v=>v>=1e9?(v/1e9)+' billion':v>=1e6?(v/1e6)+' million':v.toLocaleString('en-US');
const x0=60,dx=70,X=c=>x0+Math.log10(c)*dx,Y=d=>272-d*1.875,xEnd=X(1e9);
let curve=[];for(let c=1;c<=200;c++)curve.push(X(c).toFixed(1)+','+Y(dimOf(c)).toFixed(1));curve.push(xEnd+','+Y(64));
const ticks=['1','10','100','1K','10K','100K','1M','10M','100M','1B'];
const draw=()=>{const c=C[+r.value],h=Math.floor(c/2),m=Math.max(4,h),d=Math.min(64,m);o.textContent=fmt(c);
const who=h<4?'the floor decides':h>64?'the cap decides':h===64?'the halving gives exactly the cap':h===4?'the halving gives exactly the floor':'the halving decides';
let s=`<text x="0" y="20" font-size="15" font-weight="700" fill="var(--ink)">cardinality = ${fmt(c)}${N[c]?' ('+N[c]+')':''}</text>
<text x="0" y="46" font-size="14" fill="var(--ink)">1. cardinality // 2 = ${fmt(h)}</text>
<text x="0" y="68" font-size="14" fill="var(--ink)">2. max(4, ${fmt(h)}) = ${fmt(m)}</text>
<text x="0" y="90" font-size="14" fill="var(--ink)">3. min(64, ${fmt(m)}) = ${d}</text>
<text x="0" y="116" font-size="14" fill="var(--c2)">dim = ${d}: ${who}</text>
<text x="380" y="46" font-size="14" fill="var(--ink)">table: ${fmt(c)} rows x ${d} numbers</text>
<text x="380" y="68" font-size="14" fill="var(--ink)">= ${fmt(c*d)} learned numbers</text>`;
s+=`<rect x="${x0}" y="146" width="${X(8)-x0}" height="126" fill="var(--soft)"/><rect x="${X(128)}" y="146" width="${xEnd-X(128)}" height="126" fill="var(--soft)"/>`;
s+=`<text x="${(x0+X(8))/2}" y="140" text-anchor="middle" font-size="13" fill="var(--mute)">floor: 4</text><text x="${(X(8)+X(128))/2}" y="140" text-anchor="middle" font-size="13" fill="var(--mute)">halving</text><text x="${(X(128)+xEnd)/2}" y="140" text-anchor="middle" font-size="13" fill="var(--mute)">cap: 64</text>`;
for(let k=0;k<=9;k++){const x=x0+k*dx;s+=`<line x1="${x}" y1="272" x2="${x}" y2="277" stroke="var(--mute)"/><text x="${x}" y="292" text-anchor="middle" font-size="13" fill="var(--mute)">${ticks[k]}</text>`}
s+=`<line x1="${x0}" y1="272" x2="${xEnd}" y2="272" stroke="var(--mute)"/><text x="52" y="${Y(64)+5}" text-anchor="end" font-size="13" fill="var(--mute)">64</text><text x="52" y="${Y(4)+5}" text-anchor="end" font-size="13" fill="var(--mute)">4</text><text x="4" y="${Y(34)}" font-size="13" fill="var(--mute)">dim</text>
<text x="${(x0+xEnd)/2}" y="312" text-anchor="middle" font-size="13" fill="var(--mute)">cardinality (log scale)</text>`;
s+=`<polyline points="${curve.join(' ')}" fill="none" stroke="var(--c1)" stroke-width="2.5"/>`;
const lab={4:[0,-12,'middle'],30:[-8,-12,'end'],50000000:[0,-12,'middle'],500000000:[0,-12,'middle']};
for(const k in N){const cc=+k,x=X(cc),y=Y(dimOf(cc)),L=lab[k];s+=`<circle cx="${x}" cy="${y}" r="4" fill="var(--mute)"/><text x="${x+L[0]}" y="${y+L[1]}" text-anchor="${L[2]}" font-size="13" fill="var(--ink)">${N[k]}</text>`}
const xc=X(c),yc=Y(d);s+=`<line x1="${xc}" y1="${yc}" x2="${xc}" y2="272" stroke="var(--c2)" stroke-dasharray="4 3"/><circle cx="${xc}" cy="${yc}" r="6" fill="var(--c2)"/>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Where the constants come from.** No theory produces 64 or // 2. Both are empirical rules of thumb. The cap comes from these measured results:

| dim | Result |
|---|---|
| 32 | good: captures basic patterns |
| 64 | excellent: captures nuanced patterns |
| 128 | about +5% (the metric is not given), a marginal gain |
| 256 | about no gain, at 4x the memory |

For the creator table, 4x the memory means 12.8 billion learned numbers in place of 3.2 billion. The halving has the same kind of evidence. Dividing by 3 gave too few numbers per row and lost information. Dividing by 1 gave too many and overfit: the extra numbers learned noise in the training rows (See B1.4.1). Dividing by 2 held up in practice. The floor of 4 keeps a minimum of expressive power for small features.

> WEAK: These two are easy to confuse: a constant that is derived and a constant that is measured. 64 and // 2 are measured. So the correct answer to "why 64?" is "the measured gain above 64 was small", and no formula produces it. The test: a derived constant comes with an argument that fixes its value. A measured constant comes with a table of results, like the one above.

> NOTE: A feature count is not an input width. A row has 300 features (See A3.1.2). The user, video and creator IDs alone take 192 numbers after embedding: 64 each. Later sections still use a 300-number input as a simplifying figure for shape arithmetic (See A5.4.1).

**The rule.** Each categorical feature gets a table with one row per value and dim learned numbers per row, with dim = min(64, max(4, cardinality // 2)). The constants are measured.

**What goes wrong.** A dim that is too large costs memory: dim 256 for creators uses 4x the memory of dim 64, for about no gain. A dim that is too small loses information, as with cardinality // 3. A dim as large as the cardinality, cardinality // 1, overfits. The formula avoids both within the range that was measured.

#### Check yourself

1. Work three features through the formula step by step: video_category (30), age_group (4) and creator_id (50 million). For each, say which step decides the result.
2. An online store has 2,000 brands and 12 clothing sizes. What embedding size does the formula give each, and how many learned numbers does each table hold?
3. A teammate asks why the cap is 64 and not 128, since 128 is "more expressive". What is the honest answer, and what would 128 cost for the creator table?

<details><summary>Answers</summary>

1. video_category: 30 // 2 = 15, max(4, 15) = 15, min(64, 15) = 15. The halving decides. age_group: 4 // 2 = 2, max(4, 2) = 4, min(64, 4) = 4. The floor decides. creator_id: 50 million // 2 = 25 million, max(4, 25 million) = 25 million, min(64, 25 million) = 64. The cap decides.
2. Brands: 2,000 // 2 = 1,000, which the cap lowers to 64. The table holds 2,000 x 64 = 128,000 numbers. Sizes: 12 // 2 = 6, which lies between 4 and 64, so dim = 6. The table holds 12 x 6 = 72 numbers.
3. 64 is a measured value, not a derived one. Going from 64 to 128 gave about +5%, a marginal gain. At 128 the creator table doubles from 3.2 billion to 6.4 billion learned numbers. At 256 it reaches 12.8 billion, 4x the memory, for about no gain.

</details>

*Source: core A3.2 (Embedding Dimensions for Categorical Features); core A5.4 (Data Pipeline: Raw Features to Tensors); qa Q39, Q45; trajectory (measured vs derived constants).*

#### What to remember

- One-hot times a weight table selects one row, so one-hot into a first layer is an embedding of that layer's width. For creator_id, an embedding with d = 64 has 3.2 billion parameters (12.8 GB), and one-hot into 1,024 units has 51.2 billion, 16 times more.
- Hashing gives any value a row in a fixed table, at the cost of shared rows. Even B = N leaves about 37% of the rows empty. Rare IDs share one OOV row. Between retrains 25k-50k new videos have no row, and the OOV row is the safe default for them.
- A sparse feature is a very long list that is almost all zeros, such as creator affinity: 100 of 50 million creators. Store only its non-zero entries. Embeddings are dense, so sparse storage saves nothing on them.
- An embedding table has one row of learned numbers per category. Its size is dim = min(64, max(4, cardinality // 2)): 64 for creator and user IDs, 15 for 30 categories, 4 for 4 age groups.
- 64 and // 2 are measured, not derived: dim 128 gave about +5%, and dim 256 gave about no gain at 4x the memory.
- A feature count is not an input width: the user, video and creator IDs alone take 192 numbers after embedding.

## A3.3 Numeric features: scaling and missing values

How are continuous features brought to a common range, and what is done when a value is missing? A3.2 turned categorical values into lists of numbers. Numeric features are numbers already, but their ranges differ widely. A view count can be 100 or 100 million, while an age lies between 18 and 75. Raw values that large dominate the gradients, so no single learning rate suits every feature. This module shows log scaling for skewed counts and min-max scaling for bounded features. The third topic chooses between them and makes every feature end in a common range. The last topic covers a value that is missing, and why zero is the wrong fill.

### A3.3.1 Log scaling for power-law features

**The question.** View counts run from 0 to hundreds of millions, and most videos have few views. How does log scaling turn such counts into usable inputs, and what does it cost?

A power-law feature has many small values and a few huge ones. View counts and engagement counts are examples.

> EXAMPLE: Four videos and their view counts.
>
> | Video | Views | Gap to the video above |
> |---|---|---|
> | A | 10 | |
> | B | 100 | 90 |
> | C | 1,000 | 900 |
> | D | 1,000,000 | 999,000 |

D's count is 1,000 times C's. The model reads these counts next to ages below 100 and rates below 1. Raw values this large dominate the gradients, so no single learning rate suits every feature (See A3.3.3). Huge outliers such as D make it worse.

**Log scaling, step by step.**

1. The scaling step adds 1 to each count. A count of 0 becomes 1, and log(1) = 0. So a video with no views gets 0, because log(0) itself is undefined.
2. It takes the base-10 logarithm. log10 counts the factors of 10: log10(10) = 1, log10(100) = 2 and log10(1,000,000) = 6.
3. The four counts become 1.04, 2.00, 3.00 and 6.00.

| Video | Views | log10(views + 1) | ln(views + 1) |
|---|---|---|---|
| A | 10 | 1.04 | 2.40 |
| B | 100 | 2.00 | 4.62 |
| C | 1,000 | 3.00 | 6.91 |
| D | 1,000,000 | 6.00 | 13.82 |

The natural logarithm, ln, gives the same shape in a different unit. Each 10x step adds 1 with log10 and 2.30 with ln. With ln, the counts 100, 1,000, 10,000 and 100,000,000 become 4.6, 6.9, 9.2 and 18.4 (See A3.3.3).

<figure class="viz" id="viz-A3-3-1-axes">
<svg viewBox="0 0 720 206" role="img" aria-label="The four view counts on a plain scale, where three of them sit at the left end, and after log10 of views plus 1, where each 10x step is one unit">
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">The same four videos on two scales</text>
<g font-size="14" fill="var(--ink)"><text x="8" y="66">raw views</text><text x="8" y="156">log10(views + 1)</text></g>
<line x1="150" y1="62" x2="690" y2="62" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="150" y1="62" x2="150" y2="67"/><line x1="285" y1="62" x2="285" y2="67"/><line x1="420" y1="62" x2="420" y2="67"/><line x1="555" y1="62" x2="555" y2="67"/><line x1="690" y1="62" x2="690" y2="67"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="150" y="82">0</text><text x="285" y="82">250,000</text><text x="420" y="82">500,000</text><text x="555" y="82">750,000</text><text x="690" y="82" text-anchor="end">1,000,000</text></g>
<circle cx="150" cy="62" r="6" fill="var(--c2)"/><circle cx="690" cy="62" r="6" fill="var(--c2)"/>
<text x="160" y="50" font-size="13" fill="var(--ink)">A, B and C: 10, 100 and 1,000, all at the left end</text><text x="690" y="50" text-anchor="end" font-size="13" fill="var(--ink)">D</text>
<line x1="150" y1="152" x2="690" y2="152" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="150" y1="152" x2="150" y2="157"/><line x1="240" y1="152" x2="240" y2="157"/><line x1="330" y1="152" x2="330" y2="157"/><line x1="420" y1="152" x2="420" y2="157"/><line x1="510" y1="152" x2="510" y2="157"/><line x1="600" y1="152" x2="600" y2="157"/><line x1="690" y1="152" x2="690" y2="157"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="150" y="172">0</text><text x="240" y="172">1</text><text x="330" y="172">2</text><text x="420" y="172">3</text><text x="510" y="172">4</text><text x="600" y="172">5</text><text x="690" y="172">6</text></g>
<circle cx="243.7" cy="152" r="6" fill="var(--c2)"/><circle cx="330.4" cy="152" r="6" fill="var(--c2)"/><circle cx="420" cy="152" r="6" fill="var(--c2)"/><circle cx="690" cy="152" r="6" fill="var(--c2)"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="243.7" y="140">A</text><text x="330.4" y="140">B</text><text x="420" y="140">C</text><text x="690" y="140">D</text></g>
<text x="8" y="198" font-size="13" fill="var(--ink)">After the log, each 10x step in views is one unit, and D is 6.00 against C's 3.00.</text>
</svg>
<figcaption>Top: on a plain scale, A, B and C are indistinguishable next to D. Bottom: after log10(views + 1), equal ratios become equal gaps, so all four are spread out and the order is kept.</figcaption>
</figure>

**What log scaling gives.**

- **The order stays.** A video with more views still gets a larger value.
- **Equal ratios become equal gaps.** 100 to 1,000 and 1,000 to 10,000 are both +1. From 10 to 100 is +0.96, because of the +1.
- **Outliers shrink.** D was 1,000 times C. After the log it is 6.00 against 3.00, twice as large.
- **It is the safer choice when the distribution is unknown.** It keeps the order of any positive count, and it compresses a long tail if one exists.

**What it costs.** It loses the exact magnitude. A 10x gap in raw counts becomes a gap of 1 unit after log10, whatever the starting value. From 10 to 100 views is 90 extra views. From 100,000 to 1,000,000 is 900,000 extra views. Both become a gap of 1. So the input no longer shows that one gap is 10,000 times the other.

**Log alone is not enough.** Its outputs here run from 1.04 to 6.00, or from 2.40 to 13.82 with ln. Both are far outside [0, 1]. So a second step must follow, one of two:

- **Min-max** maps the smallest value to 0 and the largest to 1 (See A3.3.2).
- **A z-score** subtracts the mean and divides by the standard deviation, so the values center on 0 (See A3.3.3).

**The base does not matter after the second step.** ln is 2.303 times log10, so the two lists differ only in scale. After min-max, both give 0, 0.19, 0.40 and 1.0 for A, B, C and D.

**The rule.** Apply ln(x + 1) or log10(x + 1) to power-law counts and to features whose distribution is unknown. Then apply min-max or a z-score. Accept that exact magnitudes are lost.

**What goes wrong.**

- **No log.** D at 1,000,000 sits next to features below 1, and it dominates the gradients.
- **No +1.** A video with 0 views gives log(0), which is undefined.
- **Log alone.** Values of 1 to 6, or 2.4 to 13.8, sit next to features inside [0, 1].
- **Expecting exact gaps.** 90 extra views and 900,000 extra views give the same gap of 1.

> PITFALL: Reading log scaling as "making the numbers small". It changes their spacing: equal ratios become equal gaps. Large outputs such as 18.4 for 100 million views still need a second step.

**Same pattern elsewhere.** Latency measurements are skewed in the same way: most requests are fast, and a few are very slow. So latency features get log scaling too. Follower counts on the account side follow a power law as well (See A3.1.3). The generic principle: when values span several factors of 10, compare them by ratio, and a log turns ratios into gaps.

#### Check yourself

1. Walk the counts 10, 100, 1,000 and 1,000,000 through log10(x + 1). What does each 10x step add, and what has the model lost?
2. A job site has the feature "applications per posting". It runs from 0 to 50,000, and most postings have fewer than 20. Which scaling fits, what does a posting with 0 applications get, and what must follow?
3. One teammate uses log10(x + 1) and another uses ln(x + 1). Both then apply min-max. Do their inputs to the model differ?

<details><summary>Answers</summary>

1. The step adds 1 to each count and takes log10: 1.04, 2.00, 3.00 and 6.00. Each 10x step adds 1. The order stays, and D is now twice C instead of 1,000 times. The model has lost the exact magnitudes: 90 extra views and 900,000 extra views both appear as a gap of 1.
2. Log scaling, because the counts are heavily skewed toward small values. A posting with 0 applications gets log(0 + 1) = 0. The +1 is what makes 0 usable. A min-max step or a z-score must follow, because log10(50,001) is about 4.7, outside [0, 1].
3. No. ln is 2.303 times log10, so the two lists differ only by a constant factor. Min-max divides that factor out. For 10, 100, 1,000 and 1,000,000 both give 0, 0.19, 0.40 and 1.0.

</details>

*Source: core A3.3 (Normalization Strategies for Continuous Features: Log Scaling; Feature Engineering: Log Scaling vs Min-Max; Key principle: comparable ranges, and log scaling alone is not normalization; Decision); core A3.1 (account features need log scaling); qa Q39.*

### A3.3.2 Min-max scaling for bounded features

**The question.** An age lies between 18 and 75, and a completion rate between 0 and 1. How does min-max scaling map such a bounded feature into [0, 1], and when does it break?

> EXAMPLE: Four users with ages 18, 35, 50 and 75. The training data has min 18 and max 75.

**Min-max, step by step.**

1. The scaling step reads the min and the max. Here they are 18 and 75, so the range is 75 - 18 = 57.
2. It subtracts the min from each value: 0, 17, 32 and 57.
3. It divides by the range: 0, 0.30, 0.56 and 1.0.

```
x_scaled = (x - min) / (max - min)
(35 - 18) / 57 = 0.30      (50 - 18) / 57 = 0.56
```

Every value now lies in [0, 1]. The relative distances stay. 35 is 17 years above 18, and 17 is 0.30 of the 57-year range.

**What min-max gives.** It is easy to read: 0 is the youngest user in the data, and 1 the oldest. It keeps the differences in magnitude. Equal gaps in age become equal gaps in the input. Log scaling does not do that (See A3.3.1).

**The bounds change every value.** With min 18 and max 100, the range is 82. Ages 18, 35, 50 and 100 become 0, 0.21, 0.39 and 1.0. So age 35 reads 0.30 under one set of bounds and 0.21 under the other.

**When it breaks.** Min-max needs bounds that hold for every future value. A new value above the max breaks the range. A 90-year-old user scaled with max 75 gets (90 - 18) / 57 = 1.26. That is outside [0, 1], and no training row had a value above 1.

<figure class="viz" id="viz-A3-3-2-bounds">
<div class="ctl"><label for="m332">max</label><input type="range" id="m332" min="0" max="5" step="1" value="0"><output id="o332"></output></div>
<svg viewBox="0 0 700 214" role="img" aria-label="Ages 18, 35 and 50 and a new user aged 90 after min-max scaling with min 18 and the chosen max, against the range 0 to 1"></svg>
<figcaption>Min-max with min 18 and the chosen max. The green band is [0, 1]. With max 75 the new 90-year-old falls outside it. A larger max brings 90 inside, but every other age then reads a smaller value.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-3-2-bounds'),svg=f.querySelector('svg'),r=f.querySelector('#m332'),o=f.querySelector('#o332');
const M=[75,80,85,90,95,100],AGE=[18,35,50],x0=60,W=600,X=v=>x0+v/1.4*W;
const draw=()=>{const mx=M[+r.value],rg=mx-18,sc=a=>(a-18)/rg,v90=sc(90),out=v90>1;o.textContent=mx;
let s=`<text x="8" y="20" font-size="15" fill="var(--ink)">min = 18, max = ${mx}: (x - 18) / ${rg}</text>`;
s+=`<rect x="${x0}" y="40" width="${X(1)-x0}" height="96" fill="var(--c4)" fill-opacity="0.15"/><text x="${X(1)-6}" y="56" text-anchor="end" font-size="13" fill="var(--ink)">[0, 1]</text>`;
AGE.forEach((a,i)=>{const x=X(sc(a));s+=`<circle cx="${x}" cy="84" r="6" fill="var(--c1)"/><text x="${i?x:x-2}" y="${i===1?108:76}" text-anchor="${i?'middle':'start'}" font-size="13" fill="var(--ink)">${a}: ${sc(a).toFixed(2)}</text>`});
const x9=X(v90);s+=`<circle cx="${x9}" cy="120" r="7" fill="${out?'var(--c3)':'var(--c2)'}"/><text x="${x9>520?x9-12:x9+12}" y="125" text-anchor="${x9>520?'end':'start'}" font-size="13" fill="var(--ink)">new user, 90: ${v90.toFixed(2)}</text>`;
s+=`<line x1="${x0}" y1="140" x2="${x0+W}" y2="140" stroke="var(--mute)"/>`;
for(let k=0;k<=7;k++){const v=k*0.2,x=X(v);s+=`<line x1="${x}" y1="140" x2="${x}" y2="145" stroke="var(--mute)"/><text x="${x}" y="160" text-anchor="middle" font-size="13" fill="var(--mute)">${v===0?'0':v.toFixed(1)}</text>`}
s+=`<text x="8" y="186" font-size="14" fill="${out?'var(--c3)':'var(--ink)'}">${out?'90 reads '+v90.toFixed(2)+': outside [0, 1], and no training row had a value above 1.':'90 reads '+v90.toFixed(2)+', inside [0, 1].'}</text>`;
s+=`<text x="8" y="208" font-size="14" fill="var(--ink)">${mx===75?'Age 35 reads 0.30. A larger max makes every age read a smaller value.':'Age 35 reads '+sc(35).toFixed(2)+' here, against 0.30 with max 75.'}</text>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Natural bounds and observed bounds.** Some features have bounds by definition. A completion rate lies in [0, 1], and a percentile in [0, 100], for every possible value. Min-max can never break on them. An age has no fixed maximum, so its max is the largest value seen in training, and a new user can exceed it.

**The rule.** Use min-max for features with natural, known bounds, such as completion rate and percentiles. Keep the same min and max at training and at serving, because the bounds change every input. For a feature whose bounds come from the data, expect values outside [0, 1].

**What goes wrong.**

- **A value above the max.** The 90-year-old reads 1.26, a value no training row had.
- **Different bounds at serving.** Age 35 reads 0.30 in training and 0.21 at serving, so the model receives a different input for the same user, which is training-serving skew (See A2.6.5).
- **Min-max on a skewed count.** With a max of 100 million views, views of 100, 1,000 and 10,000 become 0, 0.000009 and 0.000099, almost the same number (See A3.3.3).

> PITFALL: Taking the max from the training data and treating it as a natural bound. The oldest user in the training data is not the oldest possible user.

**Same pattern elsewhere.** Completion rates and percentiles have natural bounds, so min-max suits them directly. A store's discount between 0% and 70%, or a star rating from 1 to 5, works the same way. The generic principle: min-max is safe exactly when no future value can fall outside the bounds.

#### Check yourself

1. Walk ages 18, 35, 50 and 75 through min-max with min 18 and max 75. Then compute age 35 again with max 100. Why do the two values differ?
2. A store has a star rating from 1 to 5 and a discount from 0% to 70%. Scale a 3.5-star rating and a 35% discount with min-max.
3. Two features are min-max scaled from the training data: a percentile and a user's age. Which one can produce a value above 1 at serving, and why?

<details><summary>Answers</summary>

1. The range is 75 - 18 = 57. Subtracting 18 gives 0, 17, 32 and 57, and dividing by 57 gives 0, 0.30, 0.56 and 1.0. With max 100 the range is 82, so age 35 gives 17 / 82 = 0.21. The same age reads a different value because the bounds set the scale. So training and serving must use the same bounds.
2. The rating: (3.5 - 1) / (5 - 1) = 2.5 / 4 = 0.625. The discount: (35 - 0) / (70 - 0) = 0.5.
3. The age. A percentile lies in [0, 100] by definition, so no value can exceed its bounds. The age's max is only the oldest user seen in training. A new user who is older gets a value above 1, such as 1.26 for a 90-year-old when the max was 75.

</details>

*Source: core A3.3 (Normalization Strategies for Continuous Features: Min-Max Scaling; Min-max scaling (for bounded features); Decision: Log for unknowns, Min-Max for known bounds); core A2.6 (training-serving skew); qa Q39.*

### A3.3.3 Choosing a scaling, and ending in a common range


**The question.** A view count can be 100 or 100 million. An age lies between 18 and 75. How are such numbers brought into one common range before the model reads them?

A continuous feature is a number, such as a view count, an age or a completion rate.

> EXAMPLE: Four videos and their view counts.
>
> | Video | Views |
> |---|---|
> | A | 100 |
> | B | 1,000 |
> | C | 10,000 |
> | D | 100,000,000 |

**Why raw values fail.** The model reads these counts next to ages below 100 and rates below 1. Raw values this large dominate the gradients. So no single learning rate suits every feature.

**Step 1: log scaling.** The scaling step computes ln(x + 1) for each value. ln is the natural logarithm. The +1 handles a count of 0, because ln(0) is undefined.

| Video | Views | ln(views + 1) |
|---|---|---|
| A | 100 | 4.62 |
| B | 1,000 | 6.91 |
| C | 10,000 | 9.21 |
| D | 100,000,000 | 18.42 |

Each 10x step adds about 2.3, because ln 10 = 2.30. So A, B and C are evenly spaced, and D sits 4 steps of 2.3 above C. The order of the videos stays the same.

**Step 2: a second scaling.** Log values from 4.6 to 18.4 are still far from the range of the other features. So a second step follows, and either of two methods works:

- Min-max: (x - min) / (max - min). The four values become 0, 0.17, 0.33 and 1.0.
- z-score: subtract the mean, then divide by the standard deviation. The standard deviation is the typical distance of a value from the mean. Here the mean is 9.79 and the standard deviation is 5.24. So the values become -0.99, -0.55, -0.11 and 1.65.

<figure class="viz" id="viz-A3-3-3-scale">
<div class="ctl"><button type="button" data-m="0">Raw</button><button type="button" data-m="1">Min-max on raw</button><button type="button" data-m="2">ln(x + 1)</button><button type="button" data-m="3">ln, then min-max</button></div>
<svg viewBox="0 0 720 256" role="img" aria-label="The four view counts of the example after the chosen scaling, one row per video"></svg>
<figcaption>The four view counts of the example after each scaling, one row per video. Only ln(x + 1) followed by min-max keeps the videos apart and puts every value in [0, 1].</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-3-3-scale'),svg=f.querySelector('svg');
const V=[100,1000,10000,100000000],L=V.map(v=>Math.log(v+1)),n=['A','B','C','D'];
const mm=a=>{const lo=Math.min(...a),hi=Math.max(...a);return a.map(v=>(v-lo)/(hi-lo))};
const mean=L.reduce((a,b)=>a+b)/4,sd=Math.sqrt(L.reduce((a,b)=>a+(b-mean)**2,0)/4),z=L.map(v=>((v-mean)/sd).toFixed(2));
const f01=v=>v===0?'0':v===1?'1':v<0.001?v.toFixed(6):v.toFixed(2),mr=mm(V);
const M=[{v:V,hi:1e8,t:[0,0.25,0.5,0.75,1],tl:['0','25M','50M','75M','100M'],fv:v=>v.toLocaleString('en-US'),
note:[`Video D has ${(V[3]/V[0]).toLocaleString('en-US')} times the views of video A.`,'Raw values this large dominate the gradients next to features near 1.']},
{v:mr,hi:1,t:[0,0.25,0.5,0.75,1],tl:['0','0.25','0.5','0.75','1'],fv:f01,
note:[`A, B and C become ${f01(mr[0])}, ${f01(mr[1])} and ${f01(mr[2])}.`,'Their views differ 100x, and the model receives almost the same number.']},
{v:L,hi:20,t:[0,0.25,0.5,0.75,1],tl:['0','5','10','15','20'],fv:v=>v.toFixed(2),band:1,
note:[`Each 10x step adds ${Math.log(10).toFixed(1)}, so A, B and C are evenly spaced.`,`But the values run from ${L[0].toFixed(1)} to ${L[3].toFixed(1)}, far outside [0, 1] (the green band).`]},
{v:mm(L),hi:1,t:[0,0.25,0.5,0.75,1],tl:['0','0.25','0.5','0.75','1'],fv:f01,
note:['The even spacing stays, and every value is now in [0, 1].',`A z-score in place of min-max gives ${z.join(', ').replace(/, ([^,]*)$/,' and $1')}.`]}];
const x0=190,W=500;
const draw=m=>{const S=M[m];let s='';
if(S.band){const w=W/S.hi;s+=`<rect x="${x0}" y="22" width="${w}" height="156" fill="var(--c4)" fill-opacity="0.2"/><text x="${x0+w/2}" y="16" text-anchor="middle" font-size="13" fill="var(--ink)">[0, 1]</text>`}
S.v.forEach((v,i)=>{const y=44+i*40,x=x0+v/S.hi*W,right=x<560;
s+=`<text x="0" y="${y+5}" font-size="14" fill="var(--ink)">${n[i]}: ${V[i].toLocaleString('en-US')} views</text><line x1="${x0}" y1="${y}" x2="${x0+W}" y2="${y}" stroke="var(--line)"/>
<circle cx="${x}" cy="${y}" r="6" fill="var(--c2)"/><text x="${right?x+12:x-12}" y="${y-8}" text-anchor="${right?'start':'end'}" font-size="14" fill="var(--ink)">${S.fv(v)}</text>`});
s+=`<line x1="${x0}" y1="186" x2="${x0+W}" y2="186" stroke="var(--mute)"/>`;
S.t.forEach((t,k)=>{const x=x0+t*W;s+=`<line x1="${x}" y1="186" x2="${x}" y2="191" stroke="var(--mute)"/><text x="${x}" y="205" text-anchor="middle" font-size="13" fill="var(--mute)">${S.tl[k]}</text>`});
s+=`<text x="0" y="232" font-size="14" fill="var(--ink)">${S.note[0]}</text><text x="0" y="252" font-size="14" fill="var(--mute)">${S.note[1]}</text>`;
svg.innerHTML=s;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.m===m)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.m)));draw(0)})();
</script>
</figure>

**Min-max alone, for bounded features.** An age has natural bounds. With min 18 and max 75, the range is 57. Ages 18, 35, 50 and 75 become 0, 0.30, 0.56 and 1.0. For example, (35 - 18) / 57 = 0.30. Min-max keeps the relative distances, and every value fits in [0, 1].

**Choosing between them.**

| The data | Scaling | Examples |
|---|---|---|
| power-law or highly skewed: many small values, a few huge ones | ln(x + 1), then min-max or z-score | views, engagement counts, latency |
| distribution unknown | ln(x + 1), then min-max or z-score; the safer choice | |
| natural, known bounds | min-max | age, completion rate, percentiles |

**The rule.** Log-scale skewed counts and unknown distributions, and then apply min-max or a z-score. Scale bounded features with min-max directly. Every feature should end in a comparable range, about [-1, 1] or [0, 1]. Then no feature dominates the gradients, and one learning rate suits every feature.

**What goes wrong.** Each wrong choice has a number:

1. Min-max on raw views turns A, B and C into 0, 0.000009 and 0.000099. Their views differ 100x, and the model receives almost the same number for all three.
2. Log alone leaves values from 4.6 to 18.4. They are far outside [0, 1], next to features that are inside it.
3. Min-max with a value above the max breaks the range. A 90-year-old user gets (90 - 18) / 57 = 1.26, and no training row had a value above 1.
4. Log scaling loses exact magnitudes. A 10x gap in views becomes a gap of 2.3, whatever the starting value (See A3.3.1).

> PITFALL: Treating ln(x + 1) as the whole normalization. Its outputs in the example run from 4.6 to 18.4. A min-max step or a z-score must follow.

**Same pattern elsewhere.** The choice depends on the shape of the data, so it carries over to any numeric feature. Latency measurements are skewed, so they get log scaling. Completion rates and percentiles have natural bounds, so they get min-max.

#### Check yourself

1. Walk through ln(x + 1) for 100, 1,000 and 10,000. What does each 10x step add, and what does that do to the spacing?
2. An online store has two numeric features. Review counts per product run from 0 to several hundred thousand, and most products have fewer than 50. The discount always lies between 0% and 70%. Which scaling suits each, and what must follow the first one?
3. The age feature was min-max scaled with min 18 and max 75. A 90-year-old user signs up. What value does the model receive, and why is that a problem?

<details><summary>Answers</summary>

1. ln(101) = 4.62, ln(1,001) = 6.91 and ln(10,001) = 9.21. Each 10x step adds about 2.3, which is ln 10. So counts with the same ratio between them end the same distance apart, and the three counts are evenly spaced.
2. Review counts are highly skewed, so they get ln(x + 1). A min-max step or a z-score must follow, because log values lie far outside [0, 1]. The discount has known bounds, so min-max with min 0% and max 70% maps it to [0, 1] directly.
3. (90 - 18) / 57 = 1.26. That is outside [0, 1], and no training row had a value above 1. Min-max needs bounds that hold for new values, so it breaks when a value exceeds them.

</details>

*Source: core A3.3 (Normalization Strategies for Continuous Features; Text and Image Encodings, key principle); core A5.4 (Normalization); core A3.3 (Feature Engineering: Log Scaling vs Min-Max); qa Q39.*

### A3.3.4 Missing feature values

**The question.** Some rows have no value for a feature. What should the model receive in its place, and why is zero the wrong answer?

Values go missing in four common ways. A new user has no history, so "average watch duration" is undefined. An optional profile field was never filled. A read from the feature store timed out at serving. A logging job failed for an hour.

> EXAMPLE: The feature "average watch duration" for three users. The training data has a mean of 60 seconds and a standard deviation of 40 seconds. The numbers are illustrations.
>
> | User | History | Average watch duration |
> |---|---|---|
> | U1 | 200 watches | 90 seconds |
> | U2 | 50 watches, each closed after a moment | 2 seconds |
> | U3 | signed up a minute ago, no watches | undefined |

**Missing is not zero.** Two features show the difference:

- "Views in the last 24 hours = 0" is a value. It means nobody watched.
- U3's average watch duration is unknown. U3 has no average, so 0 seconds is false.

Filling U3 with 0 seconds gives U3 the input of a user who opens videos and leaves at once, like U2. So the model predicts for a user like U2.

A z-score adds a second problem. The z-score of 0 seconds is (0 - 60) / 40 = -1.5. But a pipeline that fills the 0 after standardizing gives z = 0, which is the training mean, 60 seconds. So "fill with 0" after standardization is mean imputation, and U3 reads as a typical user.

**The fix for a continuous feature: a default plus an indicator.** The pipeline does three steps:

1. It computes a default once from the training data, such as the training median. It stores the default with the model version.
2. It fills each missing value with that default. The input stays in the normal range.
3. It adds a binary indicator feature, `x_missing`: 1 when the value was missing, 0 otherwise.

The indicator lets the model learn a separate effect for "unknown". Without it, U3 and a user whose real average equals the median get the same input. With it, the two rows differ in the indicator.

**The fix for a categorical feature: two reserved rows.** The embedding table reserves one row for "missing" and one for "value not seen in training". Both train like any other row, so the model learns what an unknown category predicts (See A3.2.1).

**Tree models need no fill.** Gradient-boosted trees learn, at each split, which branch missing values follow. This is the sparsity-aware split finding of XGBoost (Chen and Guestrin 2016; check against the paper).

| Feature kind | Fix | What the model learns | Failure if skipped |
|---|---|---|---|
| Continuous | fill a default (training median or mean) and add `x_missing` | a separate effect for "unknown" | default only: a new user and a user at the median get the same input |
| Categorical | reserve a "missing" row and a "not seen in training" row | what an unknown category predicts | an unseen value at serving has no row: the lookup fails or returns an arbitrary row |
| Any, in tree models | none: each split learns a branch for missing values | the branch for missing values | none from missing values; the same-default rule below still applies |

**Training must contain missing values.** Suppose the training pipeline drops every row with a missing feature. Then two things fail:

1. The "missing" embedding row gets no update, so it stays at its random start. The indicator's weight is never learned either. At serving, every missing value reaches untrained parameters.
2. New users like U3 leave the training data. The model then trains on a sample that differs from the users it serves, which is the sample vs population mismatch (See A7.11.2).

**Training and serving must use the same default.** Suppose training fills the median and serving fills 0. The model learned one meaning for the input and receives another. That is training-serving skew (See A2.6.5).

**A NaN must never reach the network.** NaN (not a number) is the value a failed read or a division by zero can produce. Every sum that includes a NaN is NaN. So one NaN input makes that candidate's score NaN.

**Monitor the missing rate per feature at serving.** A sudden rise means a pipeline failure, not a change in users. Feature coverage is the share of requests where the value is present and not the default (See A8.7.2). A drop from 99% to 60% means an upstream job broke. The model then receives the default for most requests, and it raises no error. Missing values that rise slowly are a kind of input drift (See A2.5.1).

**The rule.** Fill a continuous feature with a training-time default and add a missing indicator. Reserve "missing" and "unseen" rows for categorical features. Keep rows with missing values in training. Use the same default in training and at serving. Monitor the missing rate.

**What goes wrong.**

- **Fill with 0 seconds.** U3 reads as a user who closes every video at once, like U2.
- **Fill with 0 after a z-score.** U3 reads as a typical 60-second user.
- **Drop rows with missing values.** The "missing" row stays at its random start, and new users leave the training data.
- **A different default at serving.** The model receives an input it never saw in training.
- **No coverage monitor.** Coverage falls from 99% to 60%, and most requests get the default with no error.

> PITFALL: Writing "missing" as 0 because 0 looks neutral. For a count, 0 is a real value. For an average, 0 is an extreme value. After a z-score, 0 is the mean. None of these means "unknown".

> KEY: Missing is not zero. Fill a continuous feature with a stored training default and add an indicator. Give categorical features "missing" and "unseen" rows. Keep missing rows in training, use the same default at serving, and alert when coverage drops.

**Same pattern elsewhere.** The unseen-category row of A3.2.1 is the same idea for IDs. A rare or new ID maps to a shared row, and that row trains only if training rows map to it. The generic principle: "unknown" needs its own input, and that input needs training data.

#### Check yourself

1. Walk through what the model receives for new user U3 under three choices: fill with 0 seconds, fill with 0 after a z-score, and fill the median plus an indicator.
2. A job site has the feature "years of experience". Some applicants leave it blank. The training pipeline drops every row with a blank. What happens at serving to an applicant who leaves it blank?
3. On Monday the coverage of "average watch duration" falls from 99% to 60%. Users have not changed. What most likely happened, what does the model receive, and why does no error appear?

<details><summary>Answers</summary>

1. Fill with 0 seconds: U3's input is the value of a user who closes every video at once. After the z-score it is -1.5, far below the mean of 60 seconds. Fill with 0 after a z-score: U3's input is z = 0, the training mean, so U3 reads as a typical 60-second user. The median plus an indicator: U3 gets the median, which is in the normal range, and `x_missing` = 1. So the model can learn a separate effect for users with no history.
2. No training row had a blank, so the indicator's weight and any "missing" row never trained. The blank applicant's input reaches parameters that are still at their random start, or a default the model never saw. Also, applicants who leave fields blank are missing from training. Keep those rows, fill the default and set the indicator.
3. An upstream job broke, for example a feature-store read or a logging job. For 40% of requests the model now receives the default in place of the real value. The default is a valid number, so nothing errors. Only the coverage monitor shows it.

</details>

*Source: core A3.3 (Missing Feature Values); core A3.2 (Rare and Unseen Categorical Values); core A8.7 (Model Health: Calibration, Feature Coverage and Negative Feedback); core A2.6 (training-serving skew); core A2.5 (input drift); core A7.11 (sample vs population); review R02 #44.*

#### What to remember

- Raw counts such as views run from 100 to 100 million. Values that large dominate the gradients next to features near 1.
- ln(x + 1) suits skewed counts: each 10x step adds 2.3, so 100, 1,000 and 10,000 become 4.62, 6.91 and 9.21. A min-max step or a z-score must follow.
- Min-max on raw views turns 100, 1,000 and 10,000 into 0, 0.000009 and 0.000099, almost the same number.
- Min-max suits bounded features such as age, and it breaks when a value exceeds the bounds: a 90-year-old gets 1.26.
- Every feature should end in a comparable range, about [-1, 1] or [0, 1], so one learning rate suits every feature.
- Missing is not zero. Fill a continuous feature with a training default stored with the model, and add an `x_missing` indicator. Give categorical features "missing" and "unseen" rows, and keep missing rows in training.
- Use the same default at training and serving, keep NaN out of the network, and monitor coverage per feature: a drop from 99% to 60% means an upstream job broke.
