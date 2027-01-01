# Q03: Design a short video recommendation system

**Status.** Draft, written 2026-12-28. The collaborator gave the scope, the points to cover, four deep dives and five signals. Claude put them into the six areas, added one question that the structure needs (6.3), and wrote the cores, the references and the table of new requirements, mainly from C2. Later that day the collaborator added ten follow-up points. Eight are questions of their own (2.3, 2.4, 3.4, 4.5, 5.4, 5.5, 5.6 and 6.4), and two are in 3.3 and 5.3. The collaborator has not reviewed it yet. Four readings to confirm: "TTNN" is the two-tower network (4.1); "cover" is a screen of covers that users tap (1.1); "tab" is a tab that plays the videos full screen (1.1); and the "value model" is the step that turns the predictions into one score (1.2). The note gives the scale as billions of users, multi billion examples per day and millions of videos. The exact numbers are Claude's assumptions, and so is the choice to design for the video tab first.

**The prompt.** "Design a short video recommendation system."

**What the prompt leaves open.** The prompt is ambiguous on purpose, and the interviewer says nothing else about the problem. The candidate clears each ambiguity, by a question or by an assumption said aloud. The interviewer then gives that one answer, and never says what is still open.

These ambiguities decide the design. A strong candidate clears most of them in the first five minutes:

| What is open | The answer, when asked | What it decides |
|---|---|---|
| the part to design | "The whole recommendation system at a high level. Then the model that retrieves and the model that ranks, in detail." | how to spend the time (1.3, 4.1, 4.2) |
| how the predictions become one score | "A separate value model does that. Leave it out." | the ranker hands over calibrated predictions, and no score is designed (1.2, 4.2) |
| where users see the videos | "Three places. In the main feed, videos appear between posts. Elsewhere users see covers, and a tap opens the video. A video tab plays one video after another, full screen. Design for the tab first." | the labels, the biases and the features (1.1, 2.2) |
| what counts as success | "People enjoy the videos, spend time with them and come back. How to measure that is up to you." | the goal and the predictions (1.2, 5.2) |
| the number of users | "Billions. Say 2 billion, and 1 billion of them on a given day." | the traffic, and the size of the user table (1.3, 3.3) |
| the number of videos | "Millions. Say 10 million that can be shown at any time." | the stages and the search (1.3, 4.1) |
| the data to learn from | "Several billion training examples a day. Say 5 billion." | the sampling and the training (2.1, 4.4) |
| what a user can do with a video | "Watch it, or swipe to the next one. Like it, comment on it, share it, or follow its creator. Hide it or report it." | the labels and the heads (2.2, 4.3) |
| whether a system is running | "Yes, and it logs every view and every action." | labels exist from the first day (2.1) |
| how many new videos arrive | "About 500,000 a day." | cold start, and how often to train (3.4, 6.4) |

The rest are details. The candidate can ask for them, or assume them and go on:

| What is open | The answer, when asked |
|---|---|
| how much a user watches | "About 50 videos a day in the tab." |
| how the training examples relate to the views | "They are a sample of the views. How to sample is up to you." |
| how long the list is | "10 videos per request. The app asks for the next list before the user reaches the end." |
| how long a video is | "From a few seconds to 3 minutes. Most are under a minute." |
| how fast it must be | "About 300 milliseconds at p99, from the request to the list on the phone." |
| how often users act | "In the tab, 40% of the videos are swiped away within 3 seconds. 3% get a like, 0.3% a comment, 0.5% a share and 0.2% a follow. 0.1% are hidden or reported." |
| new users | "About 1 in 10 users on a given day has little or no history." |
| whether personal history may be used | "Yes, except for users who opted out of personalization." |
| rules on the list | "Nothing that moderation removed, and at most 2 videos per creator in a list." |
| ads | "Another system places them. Leave them out." |
| countries and languages | "Many of both." |

The answers about the scope, the value model and the three places come from the collaborator's note, and so do the orders of magnitude. The exact numbers and the other answers are assumed, mostly as in C2, and the references use them.

**The dimensions.** The collaborator listed the points below. A strong candidate raises most of them without being asked. The interviewer never reads the list out, and notes which ones came unasked. The scoring rule stays: a complete solution and the deep dives count, not the number of dimensions.

| Dimension | Question |
|---|---|
| where users see the videos (feed, cover, tab), and what differs | 1.1 |
| the business goals, what to optimize, and several tasks | 1.2 |
| why several stages | 1.3 |
| what to log | 2.1 |
| labels, from how users engage with the current video | 2.2 |
| popularity bias: fewer rows of popular videos, more rows of new ones | 2.3 |
| training data that represents serving | 2.4 |
| types of features: the user, the history of engagement, the video | 3.1 |
| how many features, and which ones matter | 3.2 |
| deep dive 1: IDs and categories with too many values, such as the creator ID | 3.3 |
| cold start | 3.4 |
| retrieval: the number of candidates, latency, two towers, stored vectors, dot product, several sources | 4.1 |
| ranking: DCNv2 or InterFormer | 4.2 |
| deep dive 2: likes, comments and other signals, with several tasks | 4.3 |
| training | 4.4 |
| negative sampling for retrieval | 4.5 |
| offline metrics: normalized entropy, log loss, AUC | 5.1 |
| online metrics, such as dwell time and completion rate, and the A/B test | 5.2 |
| deep dive 4: offline and online results differ, or the offline metrics improve and the online ones fall | 5.3 |
| the long-term impact of a change | 5.4 |
| groups of users who react differently to a test | 5.5 |
| diversity and fairness | 5.6 |
| serving | 6.1 |
| deep dive 3: a model that is too complex | 6.2 |
| fresh data and stable models | 6.4 |

**The deep dives.** They take place inside the areas. Where one falls on an area with a deep dive of the collaborator, take that one: 3.3 in features, 4.3 in modeling, 5.3 in evaluation, and 6.2 in deployment. In training data, take 2.3 or 2.4. When a candidate may choose and has no preference, take one of the four. The collaborator's follow-up points are a menu for the deep dives and for the short questions: 2.3, 2.4, 3.3, 3.4, 4.5, 5.3 to 5.6 and 6.4. A round reaches only a few of them. The others are no gap.

**The signals.** The collaborator wants a candidate who has a good picture of the whole system and goes into the ML design of each area. These four signals show it. The collaborator's fifth one, explaining the trade-offs, is now a success indicator that every question reports (see `what-to-look-for.md`). The feedback reports each one, with the moment that showed it. They explain the scores of the areas, and they do not replace them.

| Signal | Strong | Weak |
|---|---|---|
| Organized | says the order first and keeps to it: the goal, the stages, the data, the features, the models, the evaluation | jumps between parts, so the interviewer asks where a point belongs |
| Walks through the components unasked | goes on from retrieval to ranking, and from training to serving | stops after one model and waits for the next question |
| Goes deep | reaches the steps, the numbers and what goes wrong, in at least 2 parts | repeats the name of a method when asked how it works |
| Adjusts to a new requirement | says what changes and what stays, and changes the smallest part that works | starts the whole design again, or defends the old one |

**The new requirements.** For the last signal, and for the last row of the red flags. When the model and most of the design are there, the interviewer gives one of these in one sentence, and watches what the candidate changes. An interviewer who changes requirements as a style, such as Jordan, takes them from here. The other two columns are for the interviewer's eyes only.

| The interviewer says | A good answer changes | What stays |
|---|---|---|
| "The pool grows from 10 million videos to 3 billion." | The search: plain vectors would take 768 GB, so the index stores short codes, and it then finds 50-70% of the exact nearest videos instead of about 90% (C2.6.2.4). Most videos get few views, so their content, creator and category describe them (3.3, 4.1, C2.4.3.1). | the ranker, the labels, the metrics |
| "The ranking step gets 50ms, half of what you planned." | The ranker: 8-bit weights first, then fewer candidates or a smaller deep network. Each cut is measured (C2.6.3.4, 6.2). | retrieval, the features, the labels |
| "Every new video must get its first 1,000 views within an hour." | Exploration slots take about 1% of all views. The content places the video at upload, and the item tower computes its vector at once (3.4, C2.5.2.1, C2.7.4). | the structure of both models |
| "The screen with covers becomes the main place." | The tap is a label again, the cover becomes a strong feature, and the position on the screen biases the taps (1.1, C2.5.1.1). | the stages, the two-tower model, the training method |
| "A tenth of the users opt out of personalization." | These users get no user features and no lists of past actions. The context, popular videos and content remain. Their metrics are read apart (3.1, 3.4, 5.5, C2.4.1, C2.2.6). | the models of all other users |
| "Comments now matter most to the company." | The comment head: more weight in training, a check for conflicts with the other heads, and then a focused model (4.3). What a comment is worth belongs to the value model. | the other heads, as long as none gets worse |

**The red flags.** Every question reports the same five (see `what-to-look-for.md`). This table says what each one looks like here, and what the interviewer asks once when it shows. The last row is the requirement that changes in every round.

| Red flag | In this question | The interviewer asks once |
|---|---|---|
| Over-engineering | starts with the InterFormer ranker, hourly training and five sources at once, with no first version and no measured gain | "What would you launch first, and what must be true before you add the rest?" |
| Ignores data quality and bias | reads the logs as what users like, with no word on what the old models chose to show, or on the popular videos that fill them | "What do your logs not show?" |
| Ignores latency and scale | runs the ranker on the whole pool, or adds a model with no word on its time | "How long does that take for one request?" |
| Weak grasp of evaluation | decides on AUC or on the completion rate alone, or ends the A/B test after a few days | "What could make this result wrong?" |
| Cannot adapt the design | starts again, or defends the old design | one sentence of "The new requirements" above |

**How this file is laid out.** Six areas. The candidate chooses the order, and the interviewer follows it: problem navigation, training data, features, modeling, evaluation, and deployment.

- Each area opens with **The core**: what a complete answer says in that area, in a few sentences.
- Modeling also has **The drawing**: the model that the candidate draws, and the parts to ask about.
- Each question has its **Ask:** line, the question as the interviewer asks it, and then a **Reference for a deep dive**: a full answer, with the C2 topic that teaches each point, and a line on what C2 does not hold.
- A candidate is not expected to give every reference. The score rests on a complete solution, which has the main points of every area's core, and on deep dives that hold up under follow-ups (see the interviewer's "Feedback after the session").
- The interview room leaves the references out of the text it sends the interviewer with every reply. The feedback reads them.

**The links.** A number such as C2.6.2 names a topic of RecSys Lab (open `learn/html/index.html`). C2 is the design page for short videos, and this file rests mainly on it. A number that starts with B names a topic of the recommender system wiki. A number such as 2.2 names a question of this file. "Topics cited" at the end lists every topic that the references cite, with its title.

## 1. Problem navigation

**The core.** A complete answer says, in a few sentences:

- The ambiguities that decide the design are cleared first, by a question or by an assumption said aloud: the part to design, where users see the videos, what counts as success, the scale, and the data (see "What the prompt leaves open").
- The place decides the labels. In a full-screen tab every video starts on its own, so there is no click. The first signals are a fast swipe and the watch time (1.1, C2.2.2).
- The goal: users enjoy the videos and come back. Watch time and actions per user per day decide. Daily users, retention and hides are guardrails (C2.2.1).
- What the ranker predicts for each video: a skip, a long watch, a like, a comment and a share. A separate value model turns them into one score, so each prediction must be calibrated (C2.2.2, C2.2.3).
- The scale: 1 billion users a day make about 300,000 requests a second at the peak, and 10 million videos can be shown (C2.2.4).
- The stages: rules and retrieval to about 100, ranking, then the value model and the final rules, in about 300ms (C2.2.5).

### 1.1 Where users see the videos

**Ask:** Where in the app would users see these videos, and what does each place change in your design?

**Interviewer note.** The answer rests on the three places. Let the candidate name the places first. When they ask which one to design for, give the answer from the table. When they choose another one, correct them.

#### Reference for a deep dive

Design for the video tab first. The place decides which signals exist, so it decides the labels, the biases and the most useful features.

1. **The three places, compared** (C2.2.2, C2.2.4):

   | | Main feed | Covers | Video tab |
   |---|---|---|---|
   | What the user sees | a video between two posts, which starts without sound | several covers at once; a tap opens the video | one video, full screen, with sound |
   | What the user came for | news from friends | to pick something | to keep watching |
   | The first signal | whether the user stops scrolling | the tap | a swipe within 3 seconds |
   | Watch time | on every view, often without sound | only after a tap | on every view |
   | The main bias | the place in the feed | the place on the screen, and a cover that promises more than the video holds | how long the session already is |
   | Useful features of the video | the first frames, and the text on them | the cover and the title | the first seconds and the sound |

2. **What the tab changes** (C2.2.2). No tap starts a video, so there is no click to predict. The first label is the skip: the user swipes away within 3 seconds. Every view has a watch time.
3. **A weak video costs more in the tab.** Among covers, the user ignores it. In the tab it fills the screen until the user swipes. Several weak videos in a row can end the session.
4. **One set of models for the three places, or three sets.** Start with one set for the tab. Then add the rows of the other places, with the place as a feature. Keep them if the loss on the tab's rows falls.
   - A signal that exists in one place only, such as the tap on a cover, gets a head of its own. It trains on the rows of that place.
   - The user's history joins all three places. A cover tapped yesterday says something about the tab today.
   - Calibrate per place, because the same video gets other rates in each one (C2.5.4.2).
5. **What goes wrong:**
   - One watch label for all places. Ten seconds without sound in the feed are weaker evidence than ten seconds in the tab.
   - One view counter for all places. A video that starts on its own in the feed collects views that no user asked for, so it looks popular.

**Not in C2:** C2 designs a home feed where a tap starts the video, and C2.2.2 says what a full-screen feed changes. The comparison of the three places and points 3 to 5 are worked out for this prompt.

### 1.2 The goal and what to predict

**Ask:** What would you optimize this system for? Take me from the business goal to what the models predict.

**Interviewer note.** When the candidate starts to design how the predictions become one score, say that a separate value model does it, and ask them to leave it out.

#### Reference for a deep dive

Optimize for videos that users watch long and act on, and check that users come back. The ranker predicts what one view can show, and the value model turns the predictions into a score.

1. **The goal, in tiers** (C2.2.1):
   - Primary: watch time per user per day, and likes, comments and shares per user per day.
   - Guardrails: daily active users, retention on day 7 (D7), and hides and reports per 1,000 views.
   - Business: revenue and creator satisfaction must not drop.
2. **Why one signal is not enough:**
   - Raw watch time favours long videos, and completion favours short ones (B2.3.5).
   - Likes are sparse: 3 of 100 views. Many users watch and never like anything.
   - Comments alone favour videos that start arguments.
3. **What the ranker predicts** (C2.2.2, for a tab with no click):

   | Prediction | It is 1 when | Per 100 views | Its use |
   |---|---|---|---|
   | skip | the user swipes away within 3 seconds | 40 | served |
   | long watch | the user watches longer than most viewers of videos of that length (see 2.2) | 30 | served |
   | like, comment, share | the user does it | 3, 0.3 and 0.5 | served, one head each |
   | follow, hide | the user does it | 0.2 and 0.1 | auxiliary: they help the model learn, and they are not served |

4. **Why retention is not a prediction** (C2.2.2). Each event above is measured on one view. A user who watches 50 videos today and returns tomorrow gives one return, and it belongs to none of the 50 views. So the A/B test checks retention.
5. **Where this design stops** (C2.2.3, C2.5.4.2). The value model multiplies each prediction by what the event is worth, and adds them up. So the ranker must hand over calibrated probabilities: of the views predicted at 3%, about 3% get a like. A like prediction that is 3 times too high acts as if a like were worth 3 times more.
6. **Why several tasks in one model** (C2.6.3.1). One pass gives every prediction. The frequent skips also train the layers that the rare comments read (see 4.3).

**Not in C2:** the skip, the long watch per group of lengths, and one prediction each for like, comment and share. C2's feed predicts a click, a watch over 30 seconds and one engagement event.

### 1.3 Scale and stages

**Ask:** How do the numbers shape the system? Take me from the scale to the stages, and say why you need each one.

#### Reference for a deep dive

Use several stages, because no model that orders the videos well can score all of them in time. Each stage runs a heavier model on fewer videos.

1. **The traffic** (the method of C2.2.4; the peak of 3 times is assumed):
   - 1 billion users x 50 videos = 50 billion views a day. At 10 videos per request, that is 5 billion requests.
   - On average, 5 billion / 86,400 seconds = about 58,000 requests a second. Over 14 active hours, about 99,000.
   - At the peak, 3 times that: about 300,000 a second. Users live in many time zones, so 3 times is on the high side.
2. **Why one model cannot do it** (C2.2.5). At 1ms per video, 10 million videos take 10,000 seconds per request. That is almost 3 hours.
3. **The stages** (C2.2.5; the budgets are C2's):

   | Stage | Videos in and out | What runs | Budget |
   |---|---|---|---|
   | rules and retrieval | 10 million to 100 | the two-tower model and other sources | 50ms |
   | ranking | 100 scored | DCNv2 with one head per event | 100ms |
   | value model and final rules | 100 to 10 | outside this design; at most 2 videos per creator | 10ms |
   | network and phone | | | 130ms |

   Together 290ms of the 300ms.
4. **What each stage is judged by** (C2.6.5). Retrieval by recall, because no later stage can bring back a video that it missed. Ranking by the quality of its probabilities, because the value model adds them.
5. **Why about 100 candidates** (C2.2.5, B4.2.8). The ranker scores 100 in about 50ms and 200 in about 100ms. More candidates raise recall and cost ranking time. When recall needs thousands, add a small pre-ranking model between the two (see 6.2).
6. **What it costs.** 300,000 requests x 100 videos = 30 million scores a second at the peak. One GPU ranks about 200 requests a second (C2.2.4), so the peak needs about 1,500 GPUs at full use. A cheaper ranker is worth a lot here.
7. **The data.** 50 billion views a day, and 5 billion training examples. So the training set is a sample, 1 in 10 (see 4.4).

**Not in C2:** the numbers. C2 has 10 million daily users and 3 billion videos, and this reference uses its method.

## 2. Training data

**The core.** A complete answer says, in a few sentences:

- One training example is one video that appeared on the user's screen, with the feature values that the models read at the request (C2.3.1).
- The labels come from what the user did with that video: a skip, the watch time, a like, a comment, a share, a follow, a hide (C2.3.2).
- Watch time becomes a yes-or-no label per group of video lengths, because raw seconds favour long videos and completion favours short ones (2.2, B2.3.5).
- The training set is a sample: every view with an action, and 1 in 16 of the others. Each of those counts 16 times in the loss (C2.5.4.1).
- The log holds only what the old models showed, and popular videos fill most of it. So a small share of the views shows videos that the models did not choose, with the probability logged (2.3, C2.5.1.1).

### 2.1 What to log

**Ask:** What would you log, and what does one training example look like?

**Interviewer note.** Users watch about 50 billion videos a day, and there are about 5 billion training examples. A strong candidate notices that the two differ. When they ask, say that the examples are a sample of the views, and that the sampling is up to them.

#### Reference for a deep dive

Log one row for every video that appeared on the user's screen, with everything the models read when they chose it. A field that was not logged cannot be recovered later.

1. **The row** (C2.3.1). One row is one view: one video, one user, one moment.
   - Count the videos that appeared on the screen. The app loads the next videos ahead, so the server sends more videos than the user sees.
   - Keep the views with no action. They are the negatives, so a log of actions alone cannot train a probability.
2. **The fields** (C2.3.1; the last two rows are for this prompt):

   | Field | What it makes possible |
   |---|---|
   | request ID, user ID, video ID, time | joining the actions; splitting the data by time |
   | the raw feature values that the models read | training on the same values as serving |
   | model versions, retrieval source, predictions | finding which model chose a video; checking the serving code |
   | an exploration flag and P(shown), the probability of being shown | reweighting the rows of videos shown at random |
   | the experiment arm | every metric per arm |
   | the place, and how many videos the user had already watched in the session | metrics per place; correcting for how long the session already is |
   | the watch time, the video's length, and how the view ended | the skip and the long-watch labels |

3. **The actions.** Each like, comment, share, follow, hide and report, with its request ID, video ID, event ID and time.
4. **One training example, written out** (illustrative):

   | Part | Values |
   |---|---|
   | keys | request R1, user U, video V, 20:04, video tab, 7th video of the session |
   | user | country, language, the last 100 long watches, the last 100 actions, the last 100 skips |
   | video | creator, 24 seconds long, uploaded 3 hours ago, content vector, 4.5% likes per view so far |
   | user and video | watched this creator 5 times in 30 days, skipped once |
   | request | evening, phone, Wi-Fi |
   | labels | watched 31 seconds, because the video repeated: skip 0, long watch 1, like 1, comment 0, share 0, follow 0, hide 0 |
   | weight | 1, because the view has an action |

5. **Log the user's part once per request** (C2.3.1). The 10 videos of a list share the user, the request and the lists of past actions.
6. **Which rows train.** 50 billion views a day are more than the training needs. Keep every view with an action, and 1 in 16 of the others (see 4.4).
7. **What goes wrong:**
   - Videos that were sent and never seen are counted as views. Each one becomes a false negative (C2.3.1).
   - A feature is computed again at training time. The video's like count then holds the row's own like (C2.4.2).
   - P(shown) is not logged. The exploration rows cannot be reweighted later (C2.3.1).

**Not in C2:** the videos that the app loads ahead, the last two fields, and the example.

### 2.2 Labels from engagement

**Ask:** How do you turn what a user did with a video into labels?

#### Reference for a deep dive

Give each view one label per event. Turn the watch time into a label per group of video lengths, because one threshold for all lengths favours some lengths.

1. **The labels** (C2.3.2; the rates are assumed):

   | Label | It is 1 when | Rate | It comes |
   |---|---|---|---|
   | skip | the user swipes away within 3 seconds | 40% | within seconds |
   | long watch | the watch time is above the threshold of the video's length group | 30% | when the view ends |
   | like, comment, share, follow | the user does it | 3%, 0.3%, 0.5%, 0.2% | mostly during the view |
   | hide | the user hides or reports the video | 0.1% | within seconds |

2. **Watch time, four ways** (B2.3.5, C2.3.2). Video A is 20 seconds long and was watched to the end. Video B is 2 minutes long and was watched for 40 seconds.

   | Measure | Video A | Video B | What it favours |
   |---|---|---|---|
   | raw seconds | 20 | 40 | long videos |
   | completion | 100% | 33% | short videos |
   | watched over 30 seconds | 0 | 1 | long videos: one play of a 20-second video can never reach it |
   | above the threshold of its length group | 1 | 0 | no length |

3. **The threshold per length group.** For each group, take the watch time that 70% of its views stay under (the seconds are illustrative):

   | Length of the video | Threshold |
   |---|---|
   | up to 15 seconds | 14 seconds |
   | 15 to 30 seconds | 19 seconds |
   | 30 to 60 seconds | 30 seconds |
   | 1 to 3 minutes | 45 seconds |

   - In every group, about 30% of the views get a 1. So a video cannot gain from its length alone.
   - Compute the thresholds on recent days, and store them with the model version.
   - A phone left on a table repeats one video for an hour. The label counts that view once. An average of raw seconds would not.
4. **A skip is not a hide** (C2.3.2, C2.4.3.4). A skip is weak evidence: the user may have seen the video before. A hide is explicit and rare. So they are two labels.
5. **Which rows carry a label** (C2.5.1.2). All of them. A skipped video with no like is a true 0. So each head learns from the same views that it scores at serving.
6. **A missing label is not a 0** (C2.3.2). An app that closes before it sends the watch time leaves the skip and the long watch unknown. Leave that row out of these two losses, and keep it in the others.
7. **When a label is final** (C2.5.1.3). A 1 is final when the action arrives, and a 0 when the window closes. C2 waits 24 hours, because an action can come hours later. In the tab the like button is beside the playing video. So measure the delay, and choose one window for all labels.
8. **What is not a label** (C2.3.2). Completion is reported in the A/B test. Retention belongs to a user over days.

**Not in C2:** the skip, the thresholds per length group, and seven yes-or-no labels. C2 uses a click, a fixed 30 seconds, and one engagement label with four classes.

### 2.3 Popular videos and new ones

**Ask:** Which videos fill most of your training data, and what does that do to the models?

**Interviewer note.** The collaborator's point is popularity bias: viral videos are over-represented in the training data. If the candidate does not get there, ask how many rows a viral video has, and how many a new one has.

#### Reference for a deep dive

Popular videos fill most of the rows. So keep only a part of their rows, keep more rows of new videos, and let the system show some videos that it would not choose itself.

1. **How the bias grows** (B2.4.3, C2.5.1.1). The system shows a popular video more often, so the video collects more likes. The next model learns from these rows and scores it higher. Then the system shows it even more. Part of popularity is real quality, so remove only the part that comes from being shown.
2. **Fewer rows of popular videos, and more rows of new ones** (illustrative):

   | Video | Views a day | Rows today | Rows after the change | How |
   |---|---|---|---|---|
   | viral | 3 million | 300,000 | 30,000 | 1 in 10 of all its rows |
   | average | 5,000 | 500 | 500 | no change |
   | new | 1,000 | 100 | 1,000 | all its views, each counts once |

   The viral video had 3,000 times as many rows as the new one. Now it has 30 times as many.
3. **Drop rows by video, never by label.** With 1 in 10 of all its rows, the viral video keeps its like rate of 3%. With 1 in 10 of its liked rows only, the rate falls to about 0.3%, and the model learns that nobody likes the video. The mix of videos changes in both cases, so fit the calibration on rows at the real mix (4.2).
4. **Use real rows, and no copies.** The log already holds the other 900 views of the new video, because 4.4 keeps only 1 in 16 of the views without an action. For all new videos together, they add 9% to the rows of a day. Counting the same 100 rows ten times adds nothing new, and the model fits those rows too closely.
5. **The features carry the bias too** (C2.5.1.1). A view count says how often the system showed a video. A rate per view says how users reacted. So rely on the rates, and smooth them (3.1).
6. **The log still holds only what the system showed.** Sampling cannot change that. Exploration slots can: they show videos that the models did not choose, with P(shown) logged (3.4, C2.7.4).
7. **How you know that it works.** Read normalized entropy and predicted / observed for the top 1% of the videos, for the middle, and for new videos. Follow the share of the views that goes to the top 1% over the weeks (C2.7.3).
8. **What goes wrong.** The team reads only the total loss. Popular videos fill most of the test rows too. So the total looks better while the predictions for new videos get worse.

**Not in C2:** the sampling per video, and its numbers. C2's fix for popularity bias is exploration.

### 2.4 Training data that represents serving

**Ask:** How do you ensure that your training data represents the serving distribution?

#### Reference for a deep dive

List how the training rows differ from the live requests, fix each difference at its source, and compare the two every day. The largest difference is the choice of the videos.

1. **Five differences:**

   | Difference | Where it comes from | The fix |
   |---|---|---|
   | the videos | the ranker scores 100 per request, and only the 10 shown ones get labels | exploration slots, with P(shown) logged (C2.5.1.1) |
   | the sampling | all views with an action are kept, and 1 in 16 of the others | each of the others counts 16 times (4.4, C2.5.4.1) |
   | the feature values | a job computes them again for training | train on the values that serving logged (C2.5.2.2) |
   | the groups of users | a job drops some rows, such as those of users without a history | compare the share of each group every day (point 4) |
   | the time | tastes change, and 5% of the videos are new every day | train daily, and test on later days (C2.5.3.1, C2.5.3.2) |

2. **Most scores never get a label** (C2.5.1.2). 5 billion requests x 100 videos make 500 billion scores a day. Only 50 billion of these videos are shown, so 90% of the scores belong to videos with no label. The old ranker placed them too low to show. When the new ranker scores one of them too high, no training row says so. The exploration rows close a part of this gap.
3. **What the weights do, in numbers.** 1.5 billion of the 5 billion rows have a like: 30%. Of the views, 3% have one. With the weights, the like head learns 3%. Without them it learns 30%, and the value model gives far too much credit for likes.
4. **The daily comparison** (C2.5.2.2, C2.5.3.2). Take the requests of one day, and the weighted training rows of the same day. Compare the share of each group of users and videos. For each feature, compare how many rows have a value, and how the values are spread.
   - An example (illustrative): new users make 5% of the views, and 0.2% of the training rows. The job that adds the lists of past actions drops every row without a list. Nothing raises an error, and the ranker learns almost nothing about new users.
5. **Test at the real mix** (B2.6.6). The test rows carry the same weights, and each group gets its own number. Two retrieval models can both reach about 65% recall in total, while one finds 45% for new users and the other 10%.
6. **What goes wrong.** The team adds more rows of the same kind. More rows of the videos that the old model chose say nothing about the videos that it did not choose.

**Not in C2:** the count of the scores without a label, and the job that drops new users.

## 3. Features

**The core.** A complete answer says, in a few sentences:

- Four groups: the user, the video, the two together, and the request. The user's past actions enter as rates and as lists, one list per kind of action (C2.4.1, C2.4.3.4).
- The strongest ones: what this user did before, how the video did in the last hours, and what this user did with this creator (3.2, B3.2.1).
- Each type has its own treatment: a table of learned rows for IDs, a log for counts, buckets for the length, and a pretrained encoder for frames, sound and text (C2.4.3.1, C2.4.3.2, C2.4.3.3).
- IDs with too many values: a row only for IDs seen often enough, one shared row for the rest, and hashing where the table is too large (3.3, C2.4.3.1).
- New videos start from their content and their creator, and new users from the request and their first swipes (3.4, C2.5.2.1).
- The number of features is decided by tests. A group stays when removing it raises the loss by more than the noise (3.2).
- Every value is as of the request. Serving logs it, and training reads the logged value (C2.4.2).

### 3.1 The features and how they enter the models

**Ask:** Which features would you build? Take me through the groups, and say how each type enters the models.

#### Reference for a deep dive

Build four groups, and give the user's history the most care. Two users with the same country, age and phone differ mainly in what they watched.

1. **The groups** (C2.4.1):

   | Group | Examples | Read by |
   |---|---|---|
   | the user | country, language, age of the account, share of long watches per category | user tower, ranker |
   | the user's history | lists of up to 100 past videos, one list per kind of action | user tower: the last few. The InterFormer ranker: all lists (4.2) |
   | the video | ID, creator, category, language, length, sound, content vector | item tower, ranker |
   | the video's recent rates | skips, long watches, likes, comments and shares per view, over 1 hour, 24 hours and 7 days | ranker; the item tower reads the 7-day values only |
   | the user and the video together | this user's rate of long watches on this creator and category; time since the last video of this creator; the video's length against the length this user usually watches | ranker only |
   | the request | local hour, day of week, phone, network, videos already watched in this session | user tower, ranker |

2. **The history of engagement, as lists** (C2.4.3.4, C2.6.4.1). Keep one list per kind of action:

   | List | Per day, at 50 videos | What 100 entries cover |
   |---|---|---|
   | long watches | 15 | about a week |
   | likes, comments, shares and follows | 2 | about 50 days |
   | skips and hides | 20 | 5 days |
   | covers tapped in the other places | differs per user | differs per user |

   - One list of the last 100 views would hold about 40 skips and 4 actions. So the rare, strong signals would almost disappear.
   - Each entry holds the video ID and the time. The kind of action is the list itself.
3. **How each type enters** (C2.4.3.1, C2.4.3.2, C2.4.3.3, C2.4.3.4):

   | Type | Example | Treatment |
   |---|---|---|
   | ID with many values | video, creator, sound | one learned row of 64 numbers per value (see 3.3) |
   | category with few values | phone type, day of week | a small learned row |
   | count | views in 24 hours | log(1 + x), then standardized |
   | rate | likes per view | smoothed toward the average rate, then standardized |
   | number whose effect rises and then falls | length of the video | buckets with one row each, beside the scaled value |
   | content | frames, sound, text | a pretrained encoder runs once at upload; a learned layer maps its 512 numbers to 64 |
   | list | the last 100 long watches | the mean of the entries' rows, or the user tower of the InterFormer ranker |
   | missing value | no history yet | a default and a "missing" flag, because missing is not zero |

4. **Smooth the rates** (C2.4.2). A new video has 2 likes in 10 views, a rate of 20%. Add 100 views at the average rate of 3%: (2 + 3) / (10 + 100) = 4.5%. Without this, a few lucky views put a new video above every other one.
5. **Which model may read which group** (C2.4.1). The item tower runs before the request, once per video. So it can read nothing about the user. The features of the user and the video together wait for the ranker.
6. **What goes wrong:**
   - A profile that is computed once a day. A user who has watched cooking for a year watches three football videos tonight, and still gets cooking (C2.4.1).
   - A count computed after the view. It holds the row's own like (C2.4.2).

**Not in C2:** the sound as an ID, the videos already watched in the session, and the list from the other places.

### 3.2 How many features, and which ones matter

**Ask:** How many features would you use, and how would you find out which ones matter?

#### Reference for a deep dive

Start with a few dozen strong features, and let a test decide every addition. A feature matters when the loss on later days rises without it.

1. **Say what you count.** One ID is one feature and 64 input numbers. The user, the video and the creator alone take 192 numbers (B3.3.1). C2's ranker reads 300 input numbers per video (C2.6.3.1). Large systems grow to several hundred features (B5.8.2).
2. **Why not every feature you can think of:**
   - Each one is read for 100 videos on every request.
   - Each one is a job that can break, and a value that can differ between training and serving.
   - 300 inputs already form 44,850 pairs (C2.6.3.1). The model has to learn which of them matter.
3. **What to expect** (B3.2.1):

   | Importance | Features |
   |---|---|
   | highest | the video ID and the user ID, once their rows are trained |
   | high | the user's history; the video's recent rates; the user and the creator together |
   | medium | the hour, the phone, the category |
   | low | the upload time, the language |

4. **How to measure it** (B3.2.1):

   | Method | How | Use it for | Weak point |
   |---|---|---|---|
   | remove a group and retrain | compare the loss with the full model | the decision | one training run per group |
   | shuffle one column of the test data | see how much the loss rises | a fast first look | two features that say the same both look useless |
   | split one prediction into shares (SHAP, integrated gradients) | read the share of each input | explaining one score | shows what the model uses, and not what would happen without it |

5. **The procedure.** Train the full model three times with other random seeds. The difference between the runs is the noise. Then remove one group at a time, retrain, and keep the group if the loss rises by more than the noise. Test features that say the same as one group, such as the likes of 1 hour and of 24 hours.
6. **Read new users apart** (B3.2.5). The numbers are illustrative. They show the normalized entropy of the long-watch head, where lower is better:

   | Model | All views | Views of new users |
   |---|---|---|
   | all features | 0.800 | 0.880 |
   | without the user's history | 0.818 | 0.881 |
   | without the video's recent rates | 0.811 | 0.901 |
   | without country, language and account age | 0.801 | 0.894 |
   | the noise between two runs | 0.001 | 0.002 |

   In the first column, country, language and account age look useless. For new users they matter, because a new user has little else.
7. **What goes wrong.** One feature is far stronger than all others. First check when it was computed. A count that holds events from after the view looks excellent offline, and it does not exist at serving (C2.5.3.1).

**Not in C2:** the methods and the order come from the wiki (B3.2.1, B3.2.5). The table of losses is worked out for this prompt.

### 3.3 IDs with too many values

**Ask:** Some of your features are IDs, such as the creator of a video. How do you handle an ID that has far too many different values?

**Interviewer note.** This is the collaborator's first deep dive, with the creator ID and its millions of values as the example. If asked: 3 million creators. Stay on one ID until the candidate gives the size of its table, and says what a rare ID and a new ID read.

#### Reference for a deep dive

Give each ID a learned row in an embedding table, and keep the table affordable with fewer, shared or shorter rows. Then describe the IDs that have little data by something else that is known about them.

1. **Why learned rows, and not one input per value** (C2.4.3.1). A one-hot input has one position per value. With 10 million videos and a first layer of 1,024 units, that takes 10.24 billion weights. Rows of 64 numbers take 640 million, 16 times fewer. Videos that the same users like also end up with similar rows.
2. **The tables here** (64 numbers of 4 bytes per row; the number of creators is assumed):

   | ID | Values | Table | The problem |
   |---|---|---|---|
   | user | 2 billion | 512 GB | the size; a daily user adds only about 5 training examples a day |
   | video | 10 million | 2.56 GB | 500,000 new ones a day, 5% of the pool |
   | creator | 3 million | 0.77 GB | many creators have only a few videos |

3. **Five ways to keep a table affordable** (C2.4.3.1, B3.3.2, B3.3.1):

   | Way | What it does | What it costs |
   |---|---|---|
   | a minimum count | an ID seen too rarely shares one row with all other rare IDs, the out-of-vocabulary (OOV) row | rare IDs look the same |
   | hashing | 2 billion users share 200 million rows: 51 GB, and about 10 users per row | users who share a row look the same |
   | two hashes | each user reads two rows, by two hash functions, and adds them; almost no two users share both | two lookups, and still some noise |
   | shorter rows | 32 numbers in place of 64: half the memory | some quality: 32 is good, 64 is better |
   | no ID at all | the user is described by the list of videos they watched | a taste that is older than the list is lost |

4. **The choice per ID:**
   - **Video:** one row each, above the minimum count. A video gets about 500 training examples a day on average (5 billion / 10 million). So most rows train within a day or two.
   - **User:** start with no user ID. The lists of past videos read the video table, so they need no table of their own. They also change after every swipe, with no training. Then test a hashed user table of 200 million rows, and keep it only if the loss falls.
   - **Creator:** the table is small, and the rare creators are the problem. 5 billion training examples over 3 million creators are about 1,700 a day on average, and most of them go to a few creators. So each creator above the minimum count gets a row, and the rest share the OOV row. Beside the ID, describe every creator by the average content vector of their videos, their main category and their smoothed rates. A creator has these from the first video on.
5. **A new ID** (C2.5.2.1; the rest of cold start is in 3.4). A video uploaded an hour ago has no trained row. Start its row as the average of the rows of the videos with the nearest content. The other choices are worse:
   - A random row says nothing about the video.
   - The OOV row is safe, and it gives every new video the same input.
   - A hashed row belongs to other videos, so it is a specific and wrong input (C2.4.3.1).
6. **Training the tables** (C2.6.3.3). Row-wise Adagrad updates only the rows that appear in the batch. AdamW would shrink all others at every step. One pass over the data, because rows of IDs overfit from the second pass on.
7. **The map from ID to row is part of the model** (C2.4.3.1). Serving with an older map reads the wrong rows, and nothing raises an error.
8. **What goes wrong.** A hash table with as many rows as IDs. About 37% of its rows stay empty, so other rows hold two or more IDs (C2.4.3.1).

**Not in C2:** two hashes per ID, the sizes for this prompt, and the choice to start without a user ID. C2 keeps a user ID row for each of its 500 million users.

### 3.4 Cold start: new videos and new users

**Ask:** What do your models do with a video that nobody has watched yet, and with a user they know nothing about?

#### Reference for a deep dive

Describe a new video by its content and its creator, and a new user by the request. Then collect their own data fast. In the tab every swipe is a signal, so a few views already say a lot.

1. **What is missing, and what is there** (C2.5.2.1):

   | | Missing | There from the first moment |
   |---|---|---|
   | new video | its own row in the table, its rates | the content vector, the creator, the category, the length, the sound |
   | new user | the lists of past actions, the rates | country, language, phone, hour, stated interests |
   | new creator | followers, past videos | the content of the first video, the rates of its category |

2. **A new video, step by step** (C2.5.2.1, C2.7.4):
   - At upload, the item tower computes its vector. Its row starts as the average of the rows of similar videos (3.3), and its rates start at its creator's rates.
   - Exploration slots show it to users who watch similar videos. 333 views give about 100 long watches, at the average rate of 30%. That is enough to start training its own row.
   - The better half of the new videos gets 1,000 more views. After that, a good video needs no slots, because retrieval finds it.
   - The cost: 500,000 x 333 + 250,000 x 1,000 = 417 million views a day, or 0.8% of all views.
3. **Judge it by the frequent signals first.** After 333 views, a long-watch rate of 30% is known to about 5 points either way. A like rate of 3% is known to about 2 points either way, so it says little yet.
4. **A new user:**
   - The first list holds popular videos in the user's language and country, on different topics (4.1, C2.6.2.5).
   - The app asks for the second list at the 7th video, so that list already uses the reactions to six videos. This needs no training, because the user tower reads the lists of past actions on every request (C2.9.2).
   - An empty list is marked as missing. With zeros in its place, the model reads the user as one who skips everything (C2.5.2.1).
5. **Read both groups apart** (C2.8.2.1). For new videos: the time until the first 333 views, and predicted / observed. For new users: the watch time of the first session, and how many come back. A gain of 20 points for 10% of the users changes the total by only 2 points.
6. **What goes wrong:**
   - A new user gets only the most popular videos. Almost everybody watches these, so the reactions say little about this user.
   - Every new video gets the same boost, however users react. Weak videos then take the views that good new ones need.

**Not in C2:** the two steps of exploration, and their cost. In C2, 100 clicks for every new video would take 59% of all views, so exploration reaches only some of them.

## 4. Modeling

**The core.** A complete answer says, in a few sentences:

- Retrieval: a two-tower model. The item tower computes 64 numbers per video before the request, the user tower runs once per request, and the score is the dot product of the two (C2.6.2.1).
- About 100 candidates within 50ms, from several sources: two-tower, similar content, videos watched together, popular videos, and followed creators (C2.6.2.5).
- Ranking: one DCNv2 with one head per event scores the 100. The InterFormer ranker is the upgrade: a user tower reads the lists of past actions, once per request (C2.6.3.1, C2.6.4.1).
- Several tasks: the frequent labels, such as the skip, train the shared layers that the rare ones, such as the comment, read. Separate them only after a measured conflict (C2.6.3.1).
- Training: the two-tower model on long watches with sampled negatives, and the ranker on the sampled views, with one cross-entropy per head (4.4, 4.5, C2.6.2.3, C2.6.3.3).
- Freshness: 5% of the pool is new every day, so the ranker trains daily, and the two-tower model every few hours (4.4, C2.9.2).

**The drawing.** The candidate draws the ranking model, from the features to the heads. When the round goes deeper on retrieval, they draw the two towers instead. Details to ask about, one at a time:

- how a video ID and a count get into the network, and how many numbers go in;
- what one cross layer computes, and what the deep network beside it adds;
- where the two networks meet, and what one head looks like;
- where the length of the session enters, and why it cannot change the order;
- where the user's last videos enter;
- which parts run once per request, and which ones run for every video;
- how large the model is, and which part holds the most weights;
- for the two towers: what each one reads, when each one runs, and what the two can compute together.

### 4.1 Retrieval

**Ask:** How do you get from the whole pool to a short list for one user? Cover the model, the number of candidates and the time it takes.

**Interviewer note.** The answer rests on the number of videos. If the candidate has not asked for it, ask once: "What do you need to know about the pool first?"

#### Reference for a deep dive

Use a two-tower model as the main source. All work on the video side happens before the request, so one request costs one run of the user tower and one search.

1. **The two towers** (C2.6.2.1, C2.6.2.2):

   ```
   once per request                       before the request, once per video

   country, language, hour, phone,        video ID, creator, category, length,
   mean of the last long watches          content vector, 7-day counts
             |                                       |
         user tower                              item tower
      a few full layers                       a few full layers
             |                                       |
        64 numbers                              64 numbers
             |                                       |
             +------------- dot product -------------+
                                 |
                         score of the video
   ```

   | | User tower | Item tower |
   |---|---|---|
   | Runs | once per request, about 5ms | before the request, once per video |
   | Reads | country, language, hour, phone; the mean of the rows of the last long watches | the video's ID, creator, category, length, content vector and 7-day counts |
   | Gives | the user's vector: 64 numbers of total length 1 | the video's vector: 64 numbers of total length 1 |

   - The score of a video is the dot product of the two vectors. Both have length 1, so only the direction counts.
   - The two sides meet only there. So "this user's rate of likes on this creator" cannot be used, and it waits for the ranker.
2. **The search over 10 million videos** (C2.6.2.4, B4.2.4, B4.2.6):
   - The vectors take 10 million x 64 x 4 bytes = 2.56 GB. One machine holds them without compression.
   - An exact scan needs 640 million multiply-adds per request, and reads all 2.56 GB. At 100 GB a second (B4.2.1), that is about 26ms of a whole machine. It fits the budget, and it is too expensive at 300,000 requests a second.
   - So group the vectors into 20,000 cells of about 500 videos, and open the 40 cells nearest to the user. That compares 20,000 centres and 20,000 videos: 2.56 million multiply-adds, 250 times fewer.
   - An index with plain vectors finds about 90% of the exact top 100 (C2.6.2.4). Opening more cells raises that, with no rebuild.
3. **How many candidates** (B4.2.8). 100 to start with. The search takes about the same time for 100 or 1,000. The ranker does not: 50ms for 100, and 100ms for 200. Measure Recall@K for several K, and choose the K above which the gain is too small for the ranker's extra time.
4. **Several sources** (C2.6.2.5; the numbers of videos are illustrative):

   | Source | Finds | User with history | New user |
   |---|---|---|---|
   | two-tower | videos near the user's vector | 35 | 10 |
   | similar content | videos like the last long watches, or like the stated interests | 25 | 30 |
   | watched together | videos that the same people watched | 15 | 0 |
   | popular | the most watched of the last hours, in the user's languages | 15 | 60 |
   | followed creators | their recent videos | 10 | 0 |

   - Merge by a fixed number per source, because their scores are on different scales. Then remove duplicates, and fill up from the two-tower list.
   - In C2's numbers this lifts Recall@100 from about 50% to 65%, and for new users from 15% to 45%.
5. **New videos** (3.4, C2.5.2.1, C2.6.2.4). The item tower computes a vector at upload, from the content and the creator. So a new video can be found within minutes, before anybody has watched it.
6. **What goes wrong:**
   - A new user tower goes live with the old video vectors. Vectors of two trainings do not match, and nothing raises an error (C2.6.2.4).
   - The effort goes into a faster user tower. It takes 5ms of the 50ms, so a faster one gains little. The search takes most of the time (B4.2.7).

**Not in C2:** the search over 10 million videos. C2 has 3 billion, so it needs compressed codes, and it finds only 50-70% of the exact nearest videos.

### 4.2 Ranking

**Ask:** Which model would you use to score the short list? Draw it on the board, and compare it with the alternatives you considered.

**Interviewer note.** The collaborator expects DCNv2 or InterFormer. A candidate may choose another model that crosses features or reads the user's history. Judge the reasons and the numbers.

#### Reference for a deep dive

Start with DCNv2, and move to the InterFormer ranker when a test shows that the lists of past actions lower the loss. With only 100 videos left, the model can read the user and the video together.

1. **The two models, compared** (C2.6.3.1, C2.6.3.2, C2.6.4.1, C2.6.4.4):

   | | DCNv2 ranker | InterFormer ranker |
   |---|---|---|
   | Reads the user's past as | rates and counts | four lists of up to 100 events, event by event |
   | Structure | 2 cross layers beside a deep network of 1,024, 512, 256 and 128 units | a user tower gives 128 numbers per request; then a DCNv2 with 8 cross layers scores each video |
   | Multiply-adds per request | about 109 million | about 189 million: 53 for the user, 136 for the 100 videos |
   | Gains | explicit products of three features, at little cost | each past event gets its own weight, and the user's other features steer it |
   | Costs | the weight and the time of each past event are lost | 74% more work per request; every training row needs the lists |

2. **Why a cross network** (C2.6.3.1). "Likes cooking" x "is a cooking video" is a product of two features. A plain deep network learns products poorly. The cross layers add 90,600 weights to the 1 million of the deep network, and about 2ms.
3. **The simpler models** (C2.6.3.1):
   - Logistic regression needs every product of features written by hand.
   - Boosted trees learn no row per ID, so 10 million video IDs need hand-made counts first.
   - A plain deep network reads IDs well, and its products are only approximate.
4. **The drawing: DCNv2** (C2.6.3.2; the sizes are assumed). It runs once per video:

   ```
     user        video       user x video      context
       |           |             |                |
       +-----------+-----+-------+----------------+
                         |
                  x_0: 300 numbers
                         |
             +-----------+-----------+
             |                       |
       cross network            deep network
       2 layers, rank 75        1,024 -> 512 -> 256 -> 128
             |                       |
        300 numbers             128 numbers
             |                       |
             +-----------+-----------+
                         |
                joined: 428 numbers
                         |                 length of the session
                         |                       |
          seven heads, one linear layer each, plus one number for the session:
            skip, long watch, like, comment, share     sigmoid
            follow, hide (auxiliary)                   sigmoid
   ```

   | Detail | A good answer |
   |---|---|
   | how a video ID gets in | It picks one row of a learned table, 64 numbers. A rare or new video reads a shared row (C2.4.3.1). |
   | how a count gets in | As one number, after a log and standardizing (C2.4.3.2). |
   | one cross layer | It mixes its input into 300 weighted sums, multiplies them entry by entry with x_0, and adds its input back. Each layer multiplies by x_0 once more, so 2 layers reach products of 3 features. |
   | the deep network | It learns the patterns that are not products. It starts wide, to find many of them, and narrows, to keep the useful ones. |
   | one head | One linear layer on the 428 numbers: 428 weights and 1 bias. Then a sigmoid, because one view can get a like and a comment. |
   | the user's last videos | DCNv2 reads only rates and counts of them. The InterFormer ranker adds a user tower that reads four lists of up to 100 events. It gives 128 of the 300 numbers (C2.6.4.1). |
   | how often each part runs | Everything runs once per video, so 100 times per request. In the InterFormer ranker the user tower runs once, and the rest 100 times. |
   | the size | 1,090,851 weights outside the ID tables: 997,000 in the deep network, 91,000 in the cross layers and 3,000 in the heads. The ID tables are far larger: 10 million videos x 64 numbers are up to 640 million. |

5. **How long the session already is.** Users skip more after many videos. In training this number enters as a small term of its own, added to each head. At serving all 100 videos get the same value, so it cannot change their order. C2 treats the slot this way (C2.6.3.2).
6. **After the network: calibration** (C2.5.4.2). The value model adds the predictions, so their level must be right.
   - The weight of 16 in the loss already restores the real rates. So the formula that C2 uses for its click head is not needed (C2.5.4.1).
   - One layer of buckets per served head corrects what is left: per bucket of predictions, the observed rate / the predicted rate, on held-out views.
7. **When to upgrade** (C2.6.4.1). First fix the data, the labels, the features and the calibration. Then add the mean of each list to DCNv2. If the loss on later days falls, the lists hold signal. The new ranker ships only after it wins an A/B test.

**Not in C2:** seven yes-or-no heads, and the length of the session in place of the slot. C2 has four heads with seven output numbers, so the size is the same.

### 4.3 Likes, comments and other signals

**Ask:** Watch time is one signal. Which other signals do users give, and how do you use them in the models?

**Interviewer note.** This is the collaborator's second deep dive: several tasks in one model. If the candidate only lists the signals, ask what happens to the rarest one during training.

#### Reference for a deep dive

Predict each signal with its own head on shared layers, so that the frequent signals help the rare ones. Use the same signals as features too: the user's past likes, and the likes per view of the video.

1. **Three uses of the same signal:**

   | Use | Example | Where |
   |---|---|---|
   | a label | one head per action | the ranker |
   | a feature | the list of videos that the user liked; the video's comments per view in 24 hours | both models |
   | a weight | a long watch with a like counts 2.0, and one without 1.0 | the positives of retrieval (C2.6.2.3) |

2. **Why shared layers help the rare signal** (C2.6.3.1, B5.4.1). A day has 20 billion skips and 150 million comments. A model trained on comments alone has 3 positives in 1,000 views, and fits them too closely. On shared layers, the skips and the long watches also teach the model what the user and the video are like.
3. **The heads.** Seven: five served (skip, long watch, like, comment, share) and two auxiliary (follow, hide). One yes-or-no head per action, because one view can get a like and a comment. Each head is one linear layer of 429 numbers. So a new signal costs almost nothing at serving.
4. **Which signal gets a head.** It must be measured on one view, say something that the others do not, and have enough positives. A comment needs care, because people also comment when they are angry. The head predicts only that a comment comes. A text model that reads the comments can split the label into friendly and angry ones.
5. **How much each head counts in training** (C2.6.3.3). Without weights, the frequent signals decide most of each update to the shared layers.
   - MetaBalance scales each head's gradient toward the size of a target head's, at every step. The target is one of the served heads, picked at random. Say the target has size 0.10 and the like head 0.01. Then raw = 0.10 / 0.01 = 10, and applied = 1 + 0.3 x (10 - 1) = 3.7.
   - Then a grid search sets one fixed scale per group: skip and long watch at 1, the three served actions, and the two auxiliary heads. Three values for each of the last two groups make 9 training runs.
   - These weights say what the model learns. What a comment is worth belongs to the value model.
6. **When two signals conflict** (C2.6.3.1, B5.4.5). A video that provokes gets many comments and many skips. The gradients of the comment head and the long-watch head then have opposite signs, so each step helps one and hurts the other.
   - Detect it: train each head alone once. A head that is worse in the shared model loses from the sharing. Or measure the angle between the gradients of two heads.
   - Fix it, in this order: new weights; several small expert networks with one gate per head (MMoE); experts that belong to one head (PLE).
7. **What production often does** (C1.6.3.5, C2.6.3.1). When no weights make every head good at once, use one focused model per main prediction: one for the watch, and one for the actions. Each keeps the other heads as auxiliary heads. The cost is two passes per video, and two models to train and release.
8. **What goes wrong:**
   - One label for "any action". When the number falls, nobody can tell which action changed.
   - An auxiliary head is served. It was tuned to help the others, and it is not calibrated (C1.6.3.5).

**Not in C2:** seven yes-or-no heads, the text of the comments, and the scales per group. C2 puts like, share and rewatch into one head with four classes, and it has no comment.

### 4.4 Training

**Ask:** How would you train these models on this much data? Cover the rows, the losses, and how you keep the models up to date.

#### Reference for a deep dive

Train two models on the same log, with different rows and losses. Read each row once, and continue from the last model every day, because 5% of the videos are new each day.

1. **The ranker's rows** (C2.5.4.1):

   | Views | A day | Kept | Each kept row counts |
   |---|---|---|---|
   | with an action | 2 billion | all | once |
   | without an action | 48 billion | 1 in 16: 3 billion | 16 times |
   | together | 50 billion | 5 billion | |

   - A batch of 1,024 rows then holds about 307 likes and 31 comments. A random batch holds 31 and 3.
   - The weight of 16 brings back the real rates for all seven heads.
2. **The ranker's loss** (C2.6.3.3). One binary cross-entropy per head, averaged over the rows whose label is known, times the weight of the head (see 4.3). Cross-entropy is lowest at the true rate, and the value model needs that rate.
3. **The two-tower model** (C2.6.2.3):
   - Positives: long watches, weight 1.0, and 2.0 with a like, comment or share. There are 15 billion a day, so take a sample, and cap each user.
   - Negatives: the videos of the batch's other rows, 500 random videos from the pool, and a few hard ones (see 4.5).
   - Loss: InfoNCE at temperature 0.07, with the logQ correction for popular videos (see 4.5).
4. **How often** (C2.9.2; how to stay stable is in 6.4). After a week without training, 3.5 million of the 10 million videos would have no trained row. So a weekly ranker, as in C2, is too slow here.
   - The ranker: every day, continue from the last model with the newest day whose labels are final. Each row is read once.
   - The two-tower model and all video vectors: every few hours.
   - From the beginning on several weeks: when a feature or the structure changes.
   - Between two trainings, only the inputs change: the rates of the last hour, and the user's lists (C2.4.2).
5. **The split** (C2.5.3.1). Train on the past, and test on later days, with a gap as long as the label window. With daily training this needs no extra work: score each new day with yesterday's model before training on it.
6. **The optimizers** (C2.6.3.3). AdamW for the dense layers, and row-wise Adagrad for the tables.
7. **How much data is enough.** Train on a quarter, a half and all of the sampled rows. Stop adding rows where the loss on later days no longer falls. Do the same for the 1 in 16.
8. **The InterFormer ranker changes the sampling** (C2.6.4.3). Its user tower costs 53 million multiply-adds per request, and the kept rows of one request share it. With this sampling, a request that keeps any row keeps about 1.5. A row then costs about 33 times as much as with DCNv2. Sampling whole requests, 1 in 10, brings that to 6 times, and it keeps a tenth of the likes.

**Not in C2:** the counts, training that continues from the last model each day, and point 8 for this sampling. In C2 the ranker trains from the beginning once a week.

### 4.5 Negatives for retrieval

**Ask:** How do you choose the negatives for the retrieval model?

#### Reference for a deep dive

Draw most negatives at random from the whole pool, because the model searches the whole pool. Add the other rows' videos, which cost nothing extra, and a few hard ones.

1. **Why not the skipped videos** (C2.6.2.3). The old system had chosen them for this user, so most of them fit the user at least a little. The model must also keep out the videos that do not fit at all, such as those in another language. Skips alone give it no example of these. The ranker does learn from skips, because it scores videos that were chosen in the same way.
2. **Three kinds** (C2.6.2.3; the numbers are C2's, per row of a batch of 256):

   | Kind | Number | What it teaches | Its weakness |
   |---|---|---|---|
   | the other rows' videos (in-batch) | 255 | broad taste; their vectors are computed anyway | popular videos come up too often |
   | random ones from the pool | 500 | low scores for the rest of the pool, also for videos that nobody watches for long | most of them are easy |
   | hard ones: the model's own ranks 101 to 500 for this user | 8 | fine differences inside a topic | the user would like some of them |

3. **The correction for popular videos: logQ** (C2.6.2.3). Say a viral video is the positive of 50 rows in a batch of 100, and a small one of 1 row. The viral one is a negative about 50 times as often, so training pushes it down about 50 times as hard. The correction subtracts the log of how often a video is drawn, and then both get about the same push. It acts in training only. The popularity bias of 2.3 stays, because the correction does not change what users see (B2.4.3).
4. **Hard negatives need care** (C2.6.2.3). Add them once the model ranks sensibly, and renew them as the model changes. Leave out its top 100. "Not watched" mostly means "not shown", so the user would have liked many of them (B2.3.4). Also leave out every video that the user watched for long.
5. **How to choose the mix.** Compare Recall@100 on later days, over the whole pool, with 0, 4, 8 and 16 hard ones per row. It should rise for users with a history, and it must not fall for new users.
6. **What goes wrong:**
   - Only the other rows' videos. A video that nobody watches for long is then never a negative. Its score is arbitrary, and it can reach anybody's list.
   - Only hard ones. The model learns the fine differences and loses the broad ones, so recall falls for everybody.

**Not in C2:** long watches as the positives, and the test of four amounts. C2's positives are clicks.

## 5. Evaluation

**The core.** A complete answer says, in a few sentences:

- Offline, on days after the training days: Recall@100 for retrieval; normalized entropy, AUC per user and calibration for each head of the ranker (C2.8.1).
- Normalized entropy is the log loss / the log loss of always predicting the average rate. So a rare comment and a frequent skip can be compared (C2.8.1).
- Online: an A/B test split by user, for two whole weeks. Watch time and actions per user per day decide, and daily users, retention and hides must not get worse (C2.8.1, C2.8.3).
- Completion rate and watch time per video explain the result. They do not decide it, because each one favours some lengths (5.2).
- When offline and online disagree, first compare the inputs of serving with those of training. Then look for leakage, and then outside the model (C2.8.1, 5.3).

### 5.1 Offline metrics

**Ask:** How would you compare two models offline, before any user sees them?

#### Reference for a deep dive

Score both models on the same later days, with one metric per job: the right videos found, the right order, and the right probabilities. Offline numbers decide which model gets an A/B test.

1. **The test days** (C2.5.3.1, C2.8.1). Days after the training days, with a gap as long as the label window. At the real rates: the sampled rows count 1 or 16 times, as in training.
2. **The metrics** (C2.8.1):

   | Stage | Metric | What it shows | Compare it with |
   |---|---|---|---|
   | retrieval | Recall@100 | the share of the long-watched videos that reach the ranker | the popular videos alone |
   | ranking, per head | log loss, and normalized entropy (NE) | the quality of the probabilities | 1.0: always predicting the average rate |
   | ranking, per head | AUC, and AUC per user | the order; per user, the order inside one user's list | the live model on the same rows |
   | ranking, per head | predicted rate / observed rate | the level that the value model reads | 1.0 |

3. **Why NE, with numbers.** Always predicting the average rate gives a different log loss for each head:

   | Head | Rate | Log loss of predicting the rate |
   |---|---|---|
   | skip | 40% | 0.673 |
   | long watch | 30% | 0.611 |
   | like | 3% | 0.135 |
   | share | 0.5% | 0.031 |
   | comment | 0.3% | 0.020 |

   A log loss of 0.02 for comments looks far better than 0.6 for skips, and both say nothing. A like head with a log loss of 0.1145 has an NE of 0.1145 / 0.1347 = 0.85. So it removes 15% of the log loss that the average rate leaves.
4. **Why AUC per user** (C2.8.1, B7.4.4). Some users like many videos, and some like none. A model that uses only this gets a good AUC over all rows. It gives every video of one user the same score, so its AUC per user is 0.50.
5. **Read AUC and log loss together** (C2.8.1):

   | AUC | Log loss | It means |
   |---|---|---|
   | same | better | the level improved, and the order stayed |
   | better | same | the order improved, and the level got worse |
   | same | worse | the scores were rescaled: check the calibration |

6. **The final order belongs to the value model.** Keep the live one fixed, feed it the new predictions, and compare nDCG@10, a score for the order of the top 10.
7. **Read the segments** (C2.8.2.1). New users, new videos, and each group of lengths. One overall number can hide a broken segment (see 5.5 and 5.6).
8. **What offline cannot show** (C2.8.1). Labels exist only for videos that the old models showed. A new model that chooses other videos gets no credit for them. So the A/B test decides.

**Not in C2:** the rates of this prompt, and the check with a fixed value model.

### 5.2 Online metrics and the A/B test

**Ask:** How would you test a new model online? Which numbers decide, and which ones only explain?

#### Reference for a deep dive

Split the users at random between the current model and the new one, for two whole weeks. Watch time and actions per user per day decide, and every limit is written down before the test.

1. **The numbers, by role** (C2.8.1):

   | Role | Numbers |
   |---|---|
   | decide | watch time per user per day; likes, comments and shares per user per day |
   | must not get worse | daily users, D7 retention, hides and reports per 1,000 views, p99 latency, cost per request |
   | explain | completion rate, watch time per video, skip rate, videos per session, share of views on new videos |

   Watch time is also called dwell time.
2. **Why completion rate and watch time per video only explain.** Two lists, with illustrative numbers:

   | List | Length | Average watch | Completion |
   |---|---|---|---|
   | short videos | 15 seconds | 9 seconds | 60% |
   | long videos | 60 seconds | 18 seconds | 30% |

   Completion prefers the first list, and watch time per video prefers the second. Both can change because the model shows other lengths, with no change in how much users like the videos. The total per user counts both lists in the same way.
3. **The test** (C2.8.3):
   - Split by user, so that one user always gets one model.
   - Two whole weeks: the first reaction to something new fades, and weekends differ from weekdays.
   - Before reading any result, check that the two groups have the planned sizes.
4. **How many users** (C2.8.3). In C2, 10 million users in two halves show a change of 0.45% in watch time after one day. Here that is 1% of the daily users. So many tests can run side by side, and the two weeks are the limit.
5. **Look at the whole app.** Watch time in the tab can rise because users spend less time in the main feed. So count the time of the whole app too.
6. **What can make the result wrong** (C2.8.3, C2.7.1):
   - Both groups share the videos and the creators. A video that the new model shows more becomes popular, and the current model then shows it more too. The gain looks smaller than it is.
   - The value model was tuned on the predictions of the current model. A new level of one head acts like a new weight.
   - The change touches few users. If 5% of the users gain 4%, the total gains 0.2%. So compare only the users whose list could change.
7. **After the launch** (C2.9.3). A small group stays on the old model for months, to show slow effects such as retention (see 5.4).

**Not in C2:** the two lists, and the time that moves between the places of the app.

### 5.3 Offline and online disagree

**Ask:** Your new ranker is clearly better offline, and in the A/B test the online metrics get worse. What do you do?

**Interviewer note.** This is the collaborator's fourth deep dive. Choose one cause before you ask, and answer every check from it. One that fits: the video's views of the last 24 hours come from a nightly job in training, and from a live counter at serving. Then logged requests, scored again offline, give other scores than serving gave. If asked what got worse: the watch time per user, by 1.5% since the first day.

#### Reference for a deep dive

First protect the users: stop the test when a limit is crossed, and keep its logs. Then check whether serving gives the model the same inputs as training. Then look for leakage, and then for causes outside the model. This order starts with the cheapest checks.

1. **Stop, or go on?** (C2.8.3) A guardrail is crossed, and the loss is larger than the noise: end the test, and give everybody the old model. The logged requests hold what the checks need. A small change within the noise is no loss yet, so let the test run its two weeks.
2. **The checks, in order** (C2.8.1, C2.8.2.2, B7.8.2, B7.8.4):

   | Step | Check | A bad result points to |
   |---|---|---|
   | 1 | score logged requests again offline, and compare with the scores that serving gave | different inputs at serving, a wrong model version, or wrong constants |
   | 2 | was online lower from the first day, and is one feature far too strong? | leakage |
   | 3 | per arm: p99, the share of requests with a fallback list, the videos that the rules removed | the rest of the system |
   | 4 | per head and segment: predicted rate / observed rate | calibration, so the value model reads wrong numbers |
   | 5 | which head got better offline, and which number fell online? | an offline metric that is not the goal: better like predictions can move short, much-liked videos up, and the watch time falls |
   | 6 | the metrics on the exploration rows, which the old model did not choose | labels that favour the old model |
   | 7 | the smallest change that the test can show, and the share of users that the change touches | the test itself. This explains a missing gain, and no clear loss |

3. **Different inputs at serving: training-serving skew** (C2.5.2.2):
   - Two programs compute one feature. Training reads a nightly count, and serving reads a live counter. For a video that rises today, the two differ by all of today's views.
   - In this app: the next list is requested before the user reaches the end. The request does not hold the last swipes. A training job that builds the lists later does hold them.
   - The fix: log the values that serving read, and train on them. A value that was not logged is computed as of the request, with the code that serving runs. The scaling constants and the maps from ID to row ship with the model.
   - Training again does not help, because the new model learns from the same wrong values.
4. **Leakage** (C2.5.3.1). The training data holds something that serving will not have:
   - A random split. In C2's example it gave an AUC of 0.92 offline, and 0.65 in production.
   - A count that was computed later. It holds the row's own like.
   - The fix: split by time with a gap, and compute every value as of the request.
5. **The offline test measures something else** (C2.8.1). Only videos that the old model showed have labels. So a copy of the old model gets a good score, and a better model that chooses other videos does not. More data of the same kind does not help. Exploration slots do (C2.5.1.1).
6. **The rest of the system** (C2.8.1, B7.8.4). The new model is slower, so more requests get the fallback list. The rules remove the new videos. Or the value model still has the weights of the old predictions.
7. **The world changed** (C2.5.3.2). A sound was popular in the training days, and the trend is over. The model is good at launch and gets worse over time.
8. **How to find most of this before the test** (C2.9.3). In shadow mode the new model scores live requests and serves nothing. Compare its scores with the offline scores of the same requests.
9. **Afterwards.** Add the check that would have found the cause to the offline checks, such as step 1. Then test the corrected model again from the beginning, and do not reuse the first test.
10. **What goes wrong.** Every gap is called skew. Only skew and leakage are errors in the data pipeline (B7.8.3). A team that "fixes the pipeline" when the labels favour the old model changes nothing.

**Not in C2:** the lists that are requested early, the value model as a cause of its own, and point 9. The order of the checks joins C2.8.2.2 with the wiki's groups of reasons.

### 5.4 Long-term impact

**Ask:** How do you measure the long-term impact of a change to the recommendations?

#### Reference for a deep dive

A two-week test shows the first reaction only. So keep a small group of users on the old system for months, and compare how many come back. For decisions that cannot wait, use early numbers that predicted the late ones before.

1. **What two weeks cannot show** (B7.7.7, C2.7.3):
   - Users are curious about anything new. The curiosity is highest on days 2 and 3, and it is mostly gone by day 5 (C2.8.3).
   - Each user slowly gets fewer topics, gets bored, and comes back less often. That takes months.
   - Creators whose videos get no views stop uploading. That takes months too.
2. **A group that stays on the old system** (B7.7.7, C2.9.3). 1% of the daily users are 10 million. Against everybody else, they show a change of about 0.23% in watch time after one day. So the size is no problem here. The cost: these users keep an older product, and the old models must keep running. Each month, compare retention, days active, watch time and topics per user.
3. **One group for all launches of a quarter.** Ten launches that gained 0.5% each in their tests make 5.1% together. When the group shows a gap of only 3% (illustrative), a part of those gains faded or overlapped. The 3% is the number to use.
4. **Early numbers in place of late ones** (surrogates, B7.7.7). For example, the days active in the first two weeks stand for the retention after three months. Use one only when it predicted the late number in past launches. A number that works for one kind of change can fail for another: clicks predict retention when the ranking gets better, and they mislead when the covers promise too much.
5. **Read the effect by the day since each user's first use** (B7.7.7; illustrative). Say it is +6% on the first day, +4% on the second, and +2% from the third day on. The lasting effect is 2%. With a third of the users in each state, the average shows 4%. New users never saw the old system, so they show the lasting effect at once.
6. **What goes wrong:**
   - The old group's model trains on the logs of all users. Then it learns from the new system's choices too, and the gap gets too small. To see whether the topics narrow, train it on its own group's logs (B7.7.7).
   - The team reads the effect on creators from this group. Both groups share the creators, so the effect does not show there (see 5.6).

**Not in C2:** the comparison with the sum of ten launches, and the numbers for 1 billion users.

### 5.5 Groups of users who react differently

**Ask:** How do you handle an experiment where different user segments respond differently?

#### Reference for a deep dive

First make sure that the difference is real. A clear loss in an important group stops the launch, even when the total gains. Then find the cause, and fix it for that group.

1. **The total hides the loss** (B7.7.6; illustrative). New users lose 5%, and all others gain 4%. New users make 5% of the watch time, so the total still shows +3.6%.
2. **Is the difference real?**
   - Choose the groups before the test: new and returning users, country, language, phone (B7.7.6).
   - 10 metrics in 5 groups are 50 comparisons. At p < 0.05, two or three of them look significant by luck. So ask for p < 0.001 (0.05 / 50), or for the same result in a second test.
   - Put each user into a group by data from before the test. The new model can turn light users into heavy ones. Then "heavy users" are different people in the two arms, and the comparison is wrong.
3. **The decision, written down before the test** (C2.8.3, B7.7.5):

   | Result | Decision |
   |---|---|
   | every group gains or stays the same | launch |
   | one group loses a little, within its limit | launch, and watch that group |
   | an important group loses more than 2% | no launch. Fix the cause first, or launch for the other groups only (point 5) |

4. **Usual causes:**

   | Group | Cause | Fix |
   |---|---|---|
   | new users | the new model relies on the lists of past actions, and theirs are empty | the length of the history as a feature; enough rows of new users (2.4) |
   | slow networks | the heavier model answers later, and these users already wait the longest | a lighter model (6.2) |
   | small languages | few videos, and few training rows | more candidates by content (4.1) |
   | heavy users | they have already seen many of the best videos | more candidates, and a filter for seen videos |

5. **Launch for some groups only?** It works for a while: new users keep the old ranker. The cost is two models to train, watch and release, and a sudden change when a user moves from one group to the other. So the aim stays one model that serves both groups well.
6. **What goes wrong.** After the test, the team cuts the users into 20 groups, finds one with a gain, and launches for it. At p < 0.05, about one of 20 looks significant by luck.

**Not in C2:** groups by data from before the test, the causes, and the launch for some groups only.

### 5.6 Diversity and fairness

**Ask:** How do you measure diversity and fairness, and what do you do with the numbers?

#### Reference for a deep dive

Diversity says how different one user's videos are. Fairness says who gets the views, and for whom the system works well. Give each one its own number and its own limit. Watch time and retention still decide.

1. **Diversity, per user** (C2.7.2, B6.6.2, B6.6.4, B6.6.5). Measure it over a session or a week, because in the tab one list follows the other:

   | Number | What it says | Example |
   |---|---|---|
   | entropy over topics | how evenly the videos spread over the topics | 10 videos on 4 topics, as 6, 2, 1 and 1: 1.09. The highest value for 4 topics is 1.39 |
   | entropy over creators | the same for the creators | five creators with 4, 2, 2, 1 and 1 videos: 1.47. With 2 each: 1.61 |
   | similarity inside the list | how alike the content vectors are | 0.9 means near-copies, and 0.3 means varied videos |

2. **Fairness to creators: who gets the views** (C2.7.3):
   - the share of the views that goes to the top 1% of the creators;
   - the Gini coefficient: 0 when all creators get the same, and near 1 when one creator gets everything. Four creators with 100, 0, 0 and 0 views have 0.75;
   - the share of the views on new videos, and the number of different videos shown at all.
3. **Fair compared with what?** Equal views for everybody is not the goal, because users like some videos more. So compare creators whose videos do equally well (illustrative):

   | Creators | Long-watch rate | Views per video |
   |---|---|---|
   | large | 35% | 50,000 |
   | small | 35% | 4,000 |

   Users like both equally, and the large ones get 12.5 times the views. So the gap comes from the system.
4. **Fairness to users.** Compare Recall@100, AUC per user and predicted / observed for each language, each country, and new users (5.1). A good total can hide a group for which the system works badly.
5. **What you do with the numbers:**
   - Each one gets a limit before the A/B test, such as "topics per user per week must not fall". None of them is the goal. A random list is the most diverse one, and nobody wants to watch it (C2.7.2).
   - Several parts of the design change them: fixed shares per source (4.1), fewer rows of viral videos (2.3), exploration slots (3.4), at most 2 videos per creator in a list, and a last step that avoids near-copies (C2.7.2).
   - A boost raises the average for new creators. Only reserved slots guarantee a minimum (C2.7.3).
6. **Test it by market** (C2.8.3). The two arms of a normal test share the creators, so a creator who gains in one arm gains in the other too. Split by country or by language in place of users. The gain in retention comes late (5.4).
7. **What goes wrong.** Diversity is measured per list only. Every list holds ten creators, and every user gets the same ten. The number looks perfect, and almost all creators get no views.

**Not in C2:** the comparison at equal quality, and fairness between groups of users.

## 6. Deployment

**The core.** A complete answer says, in a few sentences:

- Before the request: the video vectors, the content vectors and the recent rates. Per request: the user tower, the search, the features of 100 videos, one ranking pass, the calibration (C2.6.3.4).
- A stage that is late gets a list that was decided in advance, such as popular videos (C2.6.3.4).
- A ranker that is too heavy: find the heavy part, compute the user's part once per request, use 8-bit weights, and add a stage so that the heavy model scores fewer videos (6.2, C2.6.5).
- A launch goes in steps: offline checks, shadow mode, a small share of traffic, the A/B test, then everybody. A rollback takes minutes (C2.9.3).
- After the launch, watch the inputs, the predictions, the users' hides and the spread over creators. Update the counters by the minute, retrieval every few hours, and the ranker daily (C2.9.1, C2.9.2, 4.4).

### 6.1 Serving one request

**Ask:** Walk me through one request, from the moment the user opens the app. What is computed when?

**Interviewer note.** Keep this on the models: what is computed before the request, and what during it. When the candidate turns to servers, caches or databases, ask what the model needs at that step.

#### Reference for a deep dive

Compute everything that does not depend on the user before the request. What is left fits into the 160ms of the three model stages.

1. **When each part is computed** (C2.4.3.3, C2.6.2.4, C2.9.2):

   | When | What |
   |---|---|
   | at upload | the content vector of the video, and its first two-tower vector |
   | every few hours | all video vectors, together with a new user tower |
   | within seconds to minutes | the recent rates of each video, and the user's lists |
   | during the request | everything that depends on this user and this moment |

2. **The request, step by step** (C2.2.5, C2.6.3.4):

   | Step | Time |
   |---|---|
   | read the user's features and lists; run the user tower; search; merge the sources and apply the rules, down to 100 videos | 50ms |
   | read the features of the 100 videos (10ms) and prepare them (5ms) | 15ms |
   | one pass of the ranker over 100 rows | 50ms |
   | calibrate, score and sort (20ms), and return (5ms) | 25ms |
   | the value model and the final rules, down to 10 | 10ms |
   | network and phone | 130ms |

3. **The ranker in serving mode** (C2.6.3.4). All 100 videos in one batch, with the user's part copied to each row. Batch normalization uses the averages of training. With the averages of the 100 videos, the score of one video would depend on the other 99.
4. **Popular videos when a stage is late** (C2.6.3.4, B8.2.9). If retrieval has not answered after 40ms, take the popular videos in the user's language. If the ranker is late, take a list that was decided in advance. The rules run on these lists too. Watch the share of requests that get them.
5. **When to ask for the next list.** An early request hides the wait, and it misses the last swipes. With a request at the 7th video, the next list is chosen without what the user did on videos 7 to 10. Shorter lists react faster. Lists of 5 double the traffic to about 600,000 requests a second at the peak.
6. **The same inputs as in training** (C2.5.2.2). Log the values that the ranker read, and train on them.

**Not in C2:** point 5.

### 6.2 A model that is too complex

**Ask:** A new ranker is five times as heavy as the current one, and clearly better offline. It does not fit the time you have. What do you do?

**Interviewer note.** This is the collaborator's third deep dive. If asked: the current ranker takes 50ms for the 100 videos, and the new one takes 250ms. Keep this on the model and the stages.

#### Reference for a deep dive

Find out which part is heavy. Compute the user's part once per request, then make the weights cheaper, and then add a stage, so that the heavy model scores only the best few videos.

1. **The problem in numbers.** Today 100 videos take 50ms, or 0.5ms each. The new ranker needs 2.5ms each, so 250ms for 100. The ranking step has 100ms, and 40ms of it go to reading, preparing, sorting and returning.
2. **Is the heavy part the user or the video?** (C2.6.4.1, C2.6.4.4). A part that reads only the user can run once, beside retrieval, and serve all 100 videos. In the InterFormer ranker this part costs 53 million multiply-adds. Run per video, it would cost 5.3 billion.
3. **Cheaper weights** (C2.6.3.4, B8.2.8). 8-bit weights in place of 32-bit took the ranking step from 100ms to 75ms, and nDCG from 0.72 to 0.71. Only the forward pass gets faster, so its 50ms became about 25ms. Check the calibration again afterwards.
4. **One more stage** (C2.6.5). Each model scores fewer videos than the one before it:

   | Stage | Videos | Multiply-adds per video | Per request |
   |---|---|---|---|
   | pre-ranking: a small model | 1,000 to 100 | 0.02 million | 21 million |
   | the current ranker | 100 to 20 | 1.09 million | 109 million |
   | the new ranker | 20 | 5.45 million | 109 million |
   | all three | | | about 240 million, against 545 million for the new ranker on all 100 |

   - If the time follows the work, the three take 10 + 50 + 50 = 110ms. With 8-bit weights, about 55ms. With the 40ms of the other steps that is 95ms, so it fits.
   - Pre-ranking also lets retrieval return 1,000 videos, which raises recall. It reads few inputs, such as the two stored vectors and some rates, because it reads them for 1,000 videos.
   - Its job is to keep what the ranker would put on top. So train it to copy the ranker's scores, and measure how many of the ranker's top 10 it keeps.
5. **Or put the new model's knowledge into a small one: distillation** (C2.6.4.4). Train the current ranker on the scores of the new one, beside the real labels. Serving costs the same as today. The small model stays a little worse than its teacher, so measure the gap.
6. **What each option costs** (C2.6.3.4, C2.6.5):

   | Option | Saves | Costs |
   |---|---|---|
   | the user's part once | almost all of that part | the user's part cannot read the video |
   | 8-bit weights | about half of the forward pass | a little quality; calibrate again |
   | one more stage | most of the heavy model's work | a good video can be lost earlier; one more model to train |
   | a smaller deep network | time in proportion to its size | in the wiki's measure 100ms became 60ms, and nDCG fell from 0.72 to 0.68 (B8.2.8) |
   | distillation | all of the extra work | a second training, and part of the gain |

7. **Does the gain pay for it?** The three stages do about 2.2 times the work of today's ranker. The peak would need about 3,300 GPUs in place of 1,500. So the A/B test reads the cost per request beside the watch time.
8. **What goes wrong.** Only the last model is retrained. The pre-ranking model still copies the old ranker, so it removes the videos that the new ranker would put on top.

**Not in C2:** the chain of two rankers and its numbers. C2.6.5 says when a pre-ranking stage pays, and C2.6.4.4 names distillation.

### 6.3 Launch, monitoring and updates

**Ask:** How do you launch a new model, and what do you watch and update once it is live?

#### Reference for a deep dive

Launch in steps, each cheaper than the next, and keep the previous version loaded. Then watch four groups of numbers, and update each part as fast as its inputs change.

1. **The steps** (C2.9.3):

   | Step | What happens | What it checks |
   |---|---|---|
   | offline checks | the new model against the live one, on later days | NE per head, calibration, and 100 videos within the budget |
   | shadow mode | it scores a copy of live requests, and serves nothing | latency, errors, the average prediction per head |
   | canary | 1% of the traffic for an hour: about 3,000 requests a second at the peak | crashes, errors, latency |
   | A/B test | two whole weeks | the decision (see 5.2) |
   | ramp | step by step to everybody | capacity and latency |

2. **The rollback** (C2.9.3). It takes about 2 minutes, and parts that belong together go back together: the user tower with the video vectors, and the ranker with its calibration.
3. **What to watch** (C2.9.1):

   | Group | Checks |
   |---|---|
   | the model | predicted rate / observed rate per head; the share of rows with a value, per feature; the distribution of the scores |
   | the service | p99, errors, the share of fallback lists, the age of each model and counter |
   | the users | skip rate, watch time per user, hides and reports per 1,000 views |
   | the videos | the share of views on new videos, and on the top 1% of creators |

4. **What to update** (C2.9.2, 4.4, 6.4):

   | Part | How often |
   |---|---|
   | the user's lists, and the rates of the last hour | seconds to minutes |
   | the two-tower model and all video vectors | every few hours |
   | the ranker | daily, then hourly if a test shows a gain |
   | the calibration | with each new model, and when the rates shift |
   | the thresholds of the long watch | with each full training |

5. **When the data changes** (C2.5.3.2). Find the kind first. In a holiday week all rates rise, and the order stays right: fit the calibration again. When a sound goes out of fashion, the same features predict something else: train on the newest days.
6. **One alert, step by step** (C2.9.1). Watch time per user falls by 2% overnight. Check the service and the age of each model first, because that is the fastest check. Then the share of rows with a value, per feature. Then the scores, and then the labels.

**Not in C2:** the daily ranker, the skip rate and the thresholds.

### 6.4 Fresh data and stable models

**Ask:** What is your strategy for data freshness and model stability?

#### Reference for a deep dive

Let the inputs bring most of the freshness, because they change within seconds and leave the weights as they are. Train the weights daily, and let no update serve before it has passed automatic checks.

1. **Two ways to be up to date** (C2.4.2, C2.9.2):

   | | Fresh inputs | Fresh weights |
   |---|---|---|
   | What changes | the lists of past actions, the rates of the last hour | what the model learned about videos, sounds and trends |
   | How fast | seconds to minutes | hours to a day |
   | The risk | a counter that stops | a bad day of data is learned |

2. **How often to train: measure what age costs** (illustrative). Score the same day with models of different ages, and read the normalized entropy of the long-watch head:

   | Last trained | 1 day ago | 2 days ago | 4 days ago | 7 days ago |
   |---|---|---|---|---|
   | Normalized entropy | 0.800 | 0.803 | 0.809 | 0.818 |

   - A model that is a week old loses 0.018, far more than the noise of 0.001 (3.2). So train daily.
   - C2 names two conditions for training within minutes: patterns change fast, and labels arrive fast (C2.9.2). Both can hold in the tab. So test hourly training once daily training works.
3. **What makes an update bad:**
   - An error in the log. The like events stop at 14:00, and that day shows a like rate of 1.75% in place of 3%, with even traffic over the day.
   - Labels that are not final. A late action counts as a 0 (C2.5.1.3).
   - An unusual day, such as a holiday (C2.5.3.2).
4. **The checks before an update serves** (C2.9.3; the limits are illustrative):

   | Check | It stops the update when |
   |---|---|
   | the rows per hour, the rate of each label, and the share of rows with a value per feature | one of them is far from the same weekday of the last weeks |
   | normalized entropy per head on the newest rows, against the live model | it is worse by more than the noise |
   | predicted / observed per head | it is outside 0.95 to 1.05 |
   | the top 10 of the same 10,000 requests, today and yesterday | on average, fewer than 7 of the 10 videos are the same |

   The last check finds a model that is equally good on average and very different for each user.
5. **Going back** (C2.9.3). Serving returns to the last good version within minutes. The training must go back too. Tomorrow's training continues from today's weights, so a learned error stays in them. So continue from the last good weights, and repair or leave out the bad rows.
6. **Against slow damage:**
   - Train from the beginning on several weeks at fixed times. Compare the result with the model that was only continued.
   - Keep a copy without updates on a small share of the traffic. It shows what the updates bring (C2.9.2).
   - Fit the calibration again with every update (C2.5.4.2).
7. **What goes wrong.** A new model, a new calibration and new weights of the value model start on the same day. Watch time falls, and nobody can tell which change caused it. So change one at a time (B8.5.1).

**Not in C2:** the table of model age, the check of the top 10, and going back in the training. In C2 the ranker trains from the beginning once a week.

## References

None yet. The collaborator's research goes here, as in Q01.

## Topics cited

Every topic that a core or a reference cites, with its title on the page.

| Topic | Title |
|---|---|
| C1.6.3.5 | The DCNv2 ranker: Focused models in production |
| C2.2.1 | Business objectives |
| C2.2.2 | Model objective |
| C2.2.3 | Value blend |
| C2.2.4 | Scale |
| C2.2.5 | Latency budget and stages |
| C2.3.1 | Impression logs and the collection window |
| C2.3.2 | Labels and the label join |
| C2.4.1 | Feature groups |
| C2.4.2 | Keeping serving features real-time |
| C2.4.3.1 | Feature engineering by type: Categorical features |
| C2.4.3.2 | Feature engineering by type: Numeric features |
| C2.4.3.3 | Feature engineering by type: Text, image, video and audio |
| C2.4.3.4 | Feature engineering by type: Sequence features |
| C2.5.1.1 | Labels: missing and late: Biases in logged data and exploration |
| C2.5.1.2 | Labels: missing and late: Sample selection bias |
| C2.5.1.3 | Labels: missing and late: Late labels |
| C2.5.2.1 | Features: new users and videos, and skew: Cold start |
| C2.5.2.2 | Features: new users and videos, and skew: Training-serving consistency |
| C2.5.3.1 | Time: later days and drift: Data leakage |
| C2.5.3.2 | Time: later days and drift: Drift |
| C2.5.4.1 | Probabilities: downsampling and calibration: Imbalanced labels: negative downsampling |
| C2.5.4.2 | Probabilities: downsampling and calibration: Calibration |
| C2.6.2.1 | Two-tower retrieval: Overview |
| C2.6.2.2 | Two-tower retrieval: Architecture |
| C2.6.2.3 | Two-tower retrieval: Training |
| C2.6.2.4 | Two-tower retrieval: Inference |
| C2.6.2.5 | Two-tower retrieval: Additional retrieval sources |
| C2.6.3.1 | The DCNv2 ranker: Overview |
| C2.6.3.2 | The DCNv2 ranker: Architecture |
| C2.6.3.3 | The DCNv2 ranker: Training |
| C2.6.3.4 | The DCNv2 ranker: Inference |
| C2.6.4.1 | The InterFormer ranker: Overview |
| C2.6.4.3 | The InterFormer ranker: Training |
| C2.6.4.4 | The InterFormer ranker: Inference |
| C2.6.5 | Trade-offs across stages |
| C2.7.1 | Blend weights |
| C2.7.2 | Diversity with MMR |
| C2.7.3 | Creator exposure and freshness |
| C2.7.4 | Exploration slots |
| C2.8.1 | Offline and online metrics |
| C2.8.2.1 | Evaluating each model: Two-tower retrieval |
| C2.8.2.2 | Evaluating each model: The DCNv2 ranker |
| C2.8.3 | A/B test design |
| C2.9.1 | Monitoring |
| C2.9.2 | Offline retraining and online learning |
| C2.9.3 | Staged rollout and rollback |
| B2.3.4 | Retrieval positives and negatives |
| B2.3.5 | Watch time: raw duration and completion rate |
| B2.4.3 | Popularity bias, network effect and recency bias |
| B2.6.6 | Sample vs population |
| B3.2.1 | Feature groups and importance |
| B3.2.5 | Account, user x item, tag, social and model-output features |
| B3.3.1 | Embedding size for categorical features |
| B3.3.2 | One-hot encoding vs embeddings |
| B4.2.1 | Exact and approximate search |
| B4.2.4 | Index types |
| B4.2.6 | Sizing nlist |
| B4.2.7 | Retrieval latency |
| B4.2.8 | Choosing K |
| B5.4.1 | Multi-task heads |
| B5.4.5 | Detecting negative transfer |
| B5.8.2 | Sparse and dense scaling |
| B6.6.2 | Shannon entropy |
| B6.6.4 | Creator diversity |
| B6.6.5 | Intra-list similarity |
| B7.4.4 | ROC-AUC beside PR-AUC, and per-user AUC |
| B7.7.5 | The ship decision |
| B7.7.6 | Confounding, segments and bad data |
| B7.7.7 | Long-term effects |
| B7.8.2 | Reasons for the gap |
| B7.8.3 | The gap checklist |
| B7.8.4 | Gains lost outside the model |
| B8.2.8 | Ranker optimizations |
| B8.2.9 | Graceful degradation |
| B8.5.1 | Retrain cadence |
