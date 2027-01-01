# Q04: Design a responsive short video recommendation system

**Status.** Draft, written 2026-12-28. The collaborator gave the purpose of the question, the solution points for each area, and what a candidate must show. Claude put the points into six areas, set the split of the time, and wrote the cores and the references, mainly from C2. Claude also wrote 6.1, for the "deployment" half of "evaluation and deployment". The collaborator has not reviewed it yet. To confirm: the split of the time (25 minutes on responsiveness, 13 on the general system); the numbers, most of them as in Q03; and the answer about today's system, which Claude made up so that there is a problem to solve. "TTNN" is read as the two-tower network, and "TC" as the candidate.

**The prompt.** "Design a short video recommendation system that is responsive to a user's recent interactions."

**What the prompt leaves open.** The prompt is ambiguous on purpose, and the interviewer says nothing else about the problem. The candidate clears each ambiguity, by a question or by an assumption said aloud. The interviewer then gives that one answer, and never says what is still open.

These ambiguities decide the design. A strong candidate clears most of them in the first five minutes:

| What is open | The answer, when asked | What it decides |
|---|---|---|
| "recent": how far back | "The last 30 minutes, and mostly the current session." | the list of recent actions and its length (3.2) |
| "interactions": which ones count | "Everything people do with a video in the app: they watch it or swipe to the next one, like it, comment on it, share it, follow its creator, hide it or report it." | what goes into the list, the labels and the rules (1.3, 3.2, 4.4) |
| whether dislikes count as much as likes | "Yes. Both matter." | two kinds of reaction in every stage (1.3, 4.4) |
| "responsive": how soon, and what should change | "What they get next should show it. Tell me how soon you can get there." | when the system runs again, and how fresh the features and the model are (1.3, 2.3, 3.3) |
| whether a system is running, and what is wrong with it | "Yes. It reads each person's history as of last night, and it trains once a day. People say that it keeps showing them what they just rejected." | the gap to close, and the baseline of the A/B test (1.3, 5.2) |
| the part to design | "Everything at a high level. For the details, we will take the ranking model." | how to spend the time |
| what counts as success | "People enjoy the videos and come back. How to measure that is up to you." | the goals (1.1, 5.2) |
| whether new videos matter | "Yes. About 500,000 arrive a day, and their creators expect a fair chance." | the goals for new videos, on both sides (1.1) |
| where people see the videos | "In a tab that plays one video after another, full screen." | the first signals: a fast swipe and the watch time (2.1) |
| the scale | "1 billion users on a given day, and 10 million videos that can be shown at any time." | the stages (1.2) |

The rest are details. The candidate can ask for them, or assume them and go on:

| What is open | The answer, when asked |
|---|---|
| how much a user watches | "About 50 videos a day, in sessions of about 20 videos. Such a session takes about 5 minutes." |
| how long the list is | "10 videos per request. The app asks for the next list when the 7th video starts." |
| how long a video is | "From a few seconds to 3 minutes. Most are under a minute." |
| how fast a request must be | "About 300 milliseconds at p99, from the request until the list is on the phone." |
| how often users act | "40% of the videos are swiped away within 3 seconds. 3% get a like, 0.3% a comment, 0.5% a share and 0.2% a follow. 0.1% are hidden or reported." |
| how late the actions come | "Most come while the video plays. After 10 minutes we have 97% of the likes, 90% of the shares and 85% of the comments. Nearly all come within a day." |
| how soon the server gets an action | "Within about 3 seconds." |
| the data to learn from | "Several billion training examples a day. Say 5 billion, a sample of the views." |
| how the predictions become one score | "A weighted sum. The weights are given." |
| new users | "About 1 in 10 users on a given day has little or no history." |
| whether personal history may be used | "Yes, except for users who opted out of personalization." |
| rules on the list | "Nothing that moderation removed, and at most 2 videos per creator in a list." |
| ads | "Another system places them. Leave them out." |

The collaborator's note gives the 30 minutes, the interactions in the app, both kinds of reaction, the ranking model as the example, and the goals for new videos. The other answers are assumed, most of them as in Q03, and the references use them.

**The time.** This question tests how a candidate adapts a standard system to a real problem. So responsiveness gets about 25 minutes. The other 18 hold the opening and the candidate's questions, about 5, and the general system, 13. This question has no separate deep dives: the depth is in the responsiveness part of each area. The table below holds 39 minutes, and the interviewer's last part 2. The other 4 go to the responsiveness part of one area. The room draws it at the start, from the areas where the interviewer likes to go deep. The candidate never sees these minutes. The interviewer pushes:

- In each area the general question comes first and stays short. A missing detail of the general system goes into the notes, and it gets no follow-up.
- The interviewer goes on with the sentence in the table when the general minutes are used up, even in the middle of a list. The same holds as soon as the candidate has given the core of the general part.
- In the responsiveness part, the interviewer stays on one point until the candidate explains how it works: the fields, the steps, the numbers.
- After 1.3 the interviewer says: "For the rest of the interview, let's take the ranking model as the example."
- An interviewer with a style of their own, such as Jordan's changes of a requirement or Sam's challenges, uses it inside the responsiveness parts.

| Part | Minutes | General, at most | Then the interviewer says |
|---|---|---|---|
| Problem navigation | 12 | 9 | "Good. Now make the system react to what the user did a minute ago. What changes, stage by stage?" |
| Training data | 6 | 3 | "A user does something now. When does a served model have weights that learned from it?" |
| Features | 6 | 2 | "Now the last few minutes. Describe the list of recent actions exactly, field by field." |
| Modeling | 9 | 3 | "How does the ranking model read these recent actions? Add them to your drawing, and take me through it step by step." |
| Evaluation | 4 | 1 | "How do you show that the new system reacts better, and that users gain from it?" |
| Deployment | 2 | 0 | |

An area scores 4.0 or more only when its responsiveness part held under follow-ups. An area whose general part is right and whose responsiveness part is missing stays under 3.0. Here the interviewer goes deep in every area, and not only twice. So the room's signal needs one more area at 4.0 or more than for the other questions: 3 for a strong hire, and 2 for a hire.

**The dimensions.** The collaborator listed the points below. The interviewer never reads the list out, and notes which ones came unasked.

| Dimension | Question |
|---|---|
| the goals of a standard recommendation product | 1.1 |
| the goals for new videos, for the viewers and for the creators | 1.1 |
| scale and latency | 1.2 |
| the whole funnel, with the scale of each part | 1.2 |
| the design for responsiveness: the inputs, the output, collecting signals in real time, retrieval, ranking and post-processing | 1.3 |
| positives and negatives, random negative sampling, popularity | 2.1 |
| joining features and labels, and keeping the features consistent | 2.2 |
| the time from a user's action to a served model that learned from it, and the joining window: lost labels against delay | 2.3 |
| the request, the candidate video and the past interactions, as dense and sparse features | 3.1 |
| the recent interactions: which events, the time since each one, the exact sequence | 3.2 |
| features updated in real time | 3.3 |
| the model, the loss, sparse IDs in a deep network, the user's sequence | 4.1 |
| serving the two-tower network, and approximate nearest-neighbour search | 4.2 |
| modeling the real-time sequence: the time, the events, the IDs, the attention | 4.3 |
| reacting to positive and to negative engagements | 4.4 |
| offline evaluation | 5.1 |
| online evaluation and the A/B test | 5.2 |
| deployment | 6.1 |

**The signals.** The collaborator wants to see whether a candidate can change a standard recommendation system to solve a real problem, and above all how the candidate changes the model. These six signals show it. The feedback reports each one, with the moment that showed it. They explain the scores of the areas, and they do not replace them.

| Signal | Strong | Weak |
|---|---|---|
| Solid on the general system | gives the goals, the stages, the data, the model and the evaluation in a few right sentences each | needs questions for a stage or for the labels, or spends the interview on the general system |
| Changes the whole funnel | says what changes in collecting the signals, in retrieval, in ranking and in post-processing, and which change brings the most | changes the ranking model only, or writes "real time" beside every stage |
| Covers likes and dislikes | treats a like, a skip and a hide in different ways, without being asked | speaks only about likes until the interviewer asks about a hide |
| Knows what delays the training data | adds up the delay from the action to the served weights, and compares the lost labels with the waiting time | says "train in real time", with no joining window |
| Describes the real-time features exactly | names the fields of one entry, the time since the action, the length of the list, and how training gets the same list | says "use the recent history" |
| Changes the model for it | goes from one action to the prediction: time, action, IDs, attention by candidate, and what it costs | names a transformer, and cannot say what goes in and what comes out |

**The red flags.** Every question reports the same five (see `what-to-look-for.md`). This table says what each one looks like here, and what the interviewer asks once when it shows. The last row is the requirement that changes in every round.

| Red flag | In this question | The interviewer asks once |
|---|---|---|
| Over-engineering | starts with training after every action, before the ranker reads the recent actions as a feature | "What would you launch first, and why?" |
| Ignores data quality and bias | trains on fresh rows with no word on the actions that come later, or on a list of actions that holds more than serving had | "What is missing from these fresh rows?" |
| Ignores latency and scale | runs attention over a long history for every video, with no word on its time | "What does this add to the time of one request?" |
| Weak grasp of evaluation | shows a lower loss, and nothing that says whether the system reacts | "How would you show that it reacts?" |
| Cannot adapt the design | keeps the plan for long sessions, or starts again. A good answer reacts inside the first list, by ranking the rest of it again after a strong action, and lets the earlier sessions count more at the start. The structure of the model stays | "New information: half of the sessions now end after 5 videos. What changes, and what stays?" |

**How this file is laid out.** Six areas. The candidate chooses the order, and the interviewer follows it: problem navigation, training data, features, modeling, evaluation, and deployment.

- Each question's title says which part it belongs to: the general system, or responsiveness.
- Each area opens with **The core**: what a complete answer says in that area, in a few sentences.
- Modeling also has **The drawing**: the model that the candidate draws, and the parts to ask about.
- Each question has its **Ask:** line, the question as the interviewer asks it, and then a **Reference for a deep dive**: a full answer, with the C2 topic that teaches each point, and a line on what C2 does not hold. The references of the general questions are short on purpose.
- A candidate is not expected to give every reference. The score rests on a complete solution, which has the main points of every area's core, and on the responsiveness parts that hold up under follow-ups (see the interviewer's "Feedback after the session").
- The interview room leaves the references out of the text it sends the interviewer with every reply. The feedback reads them.

**The links.** A number such as C2.6.2 names a topic of RecSys Lab (open `learn/html/index.html`). C2 is the design page for short videos, and this file rests mainly on it. A number that starts with B names a topic of the recommender system wiki. A number such as 2.2 names a question of this file. "Topics cited" at the end lists every topic that the references cite, with its title.

## 1. Problem navigation

**The core.** A complete answer says, in a few sentences:

- The ambiguities that decide the design are cleared first: how far back "recent" reaches, which interactions count, likes and dislikes, how soon the reaction must come, and what is wrong today.
- The goals: users watch long, act on videos and come back. New videos must suit the viewers who get them, and give each creator a fair chance (1.1, C2.2.1).
- The funnel: 10 million videos, about 100 after retrieval, 10 after ranking and the final rules, in about 300ms, at about 300,000 requests a second at the peak (1.2, C2.2.5).
- Two ways to react. Fresh features make the system react to this user, within seconds. Fresh weights make it react to what all users do, such as on a new video, within minutes (1.3).
- What changes in each stage: every action is sent at once; retrieval and ranking read the recent actions on every request; a hide removes videos by a rule; and a strong action ranks the rest of the list again (1.3).

### 1.1 General: the goals

**Ask:** What are the goals of this product? Cover the videos that are new, too.

**Interviewer note.** Keep this short. If the candidate speaks only about the viewers of new videos, ask once: "And the person who made the video?"

#### Reference for a deep dive

Optimize for videos that users watch long and act on, and check that users come back. A new video has goals on two sides: the viewers who get it, and the creator who made it.

1. **The standard goals, in tiers** (C2.2.1):
   - Primary: watch time per user per day, and likes, comments and shares per user per day.
   - Guardrails: daily users, retention on day 7 (D7), and hides and reports per 1,000 views.
   - Business: revenue, and creators who keep uploading.
2. **The goals for new videos** (C2.5.2.1, C2.2.6, C2.7.3; the numbers are illustrative):

   | Side | The goal | How to measure it |
   |---|---|---|
   | viewers | new videos that suit them, and few weak ones | skip rate and long-watch rate on videos younger than a day, against all videos |
   | creators | every new video gets enough views to be judged | the share of new videos with 1,000 views within a day; the time to these 1,000 views; creators who upload again within 30 days |

3. **The two sides conflict.** 1,000 views for each of 500,000 new videos are 500 million views a day, 1% of all views. Some of these videos are weak, and viewers lose time on them. So the product team sets the share, and content matching picks the first viewers (C2.7.4).
4. **What responsiveness adds.** The first reactions to a new video should change its reach within the hour. When most of its first viewers skip it, it needs no more test views. When they watch it to the end, it should reach more people at once.
5. **The new risk.** A system that reacts strongly shows more and more of one topic. So topics per user per week becomes a guardrail (5.2).

**Not in C2:** the numbers for new videos, and topics per user as a guardrail.

### 1.2 General: the funnel and its scale

**Ask:** Draw the stages, from all videos down to the list on the screen, with rough numbers for each one.

#### Reference for a deep dive

Use several stages, because no model that orders the videos well can score all of them in time. Each stage runs a heavier model on fewer videos.

1. **The traffic** (the method of C2.2.4; the peak of 3 times is assumed). 1 billion users x 50 videos = 50 billion views a day, or 5 billion requests. Over 14 active hours that is about 99,000 a second, and about 300,000 at the peak.
2. **The stages** (C2.2.5; the budgets are C2's):

   | Stage | Videos in and out | What runs | Budget |
   |---|---|---|---|
   | rules and retrieval | 10 million to 100 | the two-tower model with a nearest-neighbour search, and other sources | 50ms |
   | ranking | 100 scored | one model with one head per event | 100ms |
   | post-processing | 100 to 10 | the weighted sum, the rules of the list, a few slots for new videos | 10ms |
   | network and phone | | | 130ms |

3. **Why stages.** At 1ms per video, the ranker would need 10,000 seconds for 10 million videos.
4. **What it costs.** 300,000 requests x 100 videos = 30 million scores a second. One GPU ranks about 200 requests a second (C2.2.4), so the peak needs about 1,500 GPUs at full use.
5. **The way back.** Each view is logged with its features, the actions join it, and both models train on the result (2.2). Today this takes more than a day, so it is the slowest part of the system (2.3).

**Not in C2:** the numbers. C2 has 10 million daily users and 3 billion videos.

### 1.3 Responsiveness: the whole system

**Ask:** Now make this system react to what the user did a minute ago. What goes in, what should come out, and what changes in each stage?

**Interviewer note.** If the candidate speaks only about likes and long watches, ask once: "The user just hid a video. What happens?" Note that it did not come unasked. After this question say: "For the rest of the interview, let's take the ranking model as the example."

#### Reference for a deep dive

Two things make the system react. Fresh features show the models what this user just did, within seconds. Fresh weights teach the models what all users just did, within minutes. In both cases the system must also run again soon, or the user still gets a list that was chosen before the action.

1. **What goes in:**

   | Signal | Example | How often | What uses it |
   |---|---|---|---|
   | weak negative | swiped away within 3 seconds | 8 of 20 videos | the list of recent actions |
   | strong negative | hide, report | 1 of 1,000 videos | a rule at once, and the list |
   | weak positive | a long watch | 6 of 20 videos | the list |
   | strong positive | like, comment, share, follow | 1 of 25 videos | the list, and a new ranking run |

2. **What should come out: the next videos, chosen with the last action.** The feature is fresh after 3 seconds. The list is the slow part, because its 10 videos were chosen earlier. Count the videos that still play before the first one that was chosen with the action:

   | Option | Videos that still play | Extra ranking runs |
   |---|---|---|
   | lists of 10, the next one requested at the 7th video | 4 to 13, on average 8.5: about 2 minutes | none |
   | lists of 5, the next one requested at the 4th video | 2 to 6, on average 4: about 1 minute | twice as many runs |
   | lists of 10, and after a strong action the rest of the list is ranked again | 1, because the next video is already loaded | 4 for every 10 lists |

   Choose the third one. It ranks the same 100 candidates again, so it needs no new retrieval. A small model on the phone can do the same with fewer features.
3. **What changes in each stage:**

   | Stage | Today | Changed |
   |---|---|---|
   | collecting the signals | the history as of last night | each action reaches the user's list within about 3 seconds (3.3, C2.4.2) |
   | rules | moderation, blocked creators | a hidden video is gone at the next request, and so is its creator if the user asks for that (C2.6.1, B8.3.7) |
   | retrieval | the user's vector from last night | the user tower runs on every request and reads the last actions, in about 5ms (C2.6.2.1). One more source finds videos like the last ones that the user watched long or liked |
   | ranking | rates and counts from last night | the ranker reads the list of recent actions, and weighs each action for each candidate (4.3) |
   | post-processing | at most 2 videos per creator | also at most 4 of 10 videos on one topic, so that one like does not fill the list (C2.7.2) |
   | training | once a day | all the time (2.3) |

4. **Two ways to react, compared:**

   | | Fresh features | Fresh weights |
   |---|---|---|
   | What is updated | the user's list and the counters | the model |
   | The delay | about 3 seconds | 14 to 24 minutes (2.3) |
   | It reacts to | this user: three cooking videos skipped in a row | all users: a video from an hour ago, a new sound |
   | What it cannot do | use a pattern that the model has not learned | react to one user, because one user's actions hardly change weights that a billion users share |

   So build the features first, because the complaint is about single users. Then add the training.
5. **A hide acts at three speeds** (B8.3.7): at once by the rule, at the next request through the list, and at the next training as a label. A model that reads only the positive history does not change after a hide.
6. **What goes wrong:**
   - Real-time features, and the same list of 10. The data is 3 seconds old, and the user still waits 2 minutes.
   - Only the ranker changes. The user turns to football, and retrieval still returns cooking. The ranker can only order what it gets.
   - A hide removes the whole topic. The user hid one cooking video because they had seen it before.

**Not in C2:** the new ranking run after a strong action, the count of videos that still play, and the limit per topic. C2 has the streaming counters and lists, the user tower per request, and the rules.

## 2. Training data

**The core.** A complete answer says, in a few sentences:

- The ranker's positives are the views with the action, and its negatives are the views without it. The two-tower model draws its negatives at random from the pool, because it searches the whole pool (2.1, C2.6.2.3).
- Negatives from the same batch lower the scores of popular videos too much. The logQ correction removes that (2.1, B4.5.4).
- The features are logged when the ranker reads them, and the labels join them by request ID and video ID (2.2, C2.3.1).
- From an action to a served model that learned from it, daily training takes 28 to 52 hours, and most of that is waiting. A joining window of 10 minutes with continuous training takes 14 to 24 minutes (2.3).
- A short window loses late labels: after 10 minutes, 15% of the comments are missing. Late actions come in as extra rows, and a daily run on complete labels corrects the rest (2.3).

### 2.1 General: positives, negatives and sampling

**Ask:** What are the positives and the negatives of your models, and how do you sample the negatives?

**Interviewer note.** One follow-up is worth its time here: "Why are the negatives of the two models different?" If the candidate brings up random negatives, ask: "What does that do to popular videos?"

#### Reference for a deep dive

The ranker learns from what users were shown: a view with the action is a positive, and a view without it is a negative. Retrieval needs random videos as negatives, because it chooses from the whole pool.

1. **The ranker** (C2.3.2, B2.5.3). One row per view, and one label per event: skip, long watch, like, comment, share, follow, hide.
   - Negatives are dropped at random only to save work. Every view with an action stays, and 1 in 16 of the others, each counted 16 times. So 50 billion views become 5 billion rows (C2.5.4.1).
   - Random videos from the pool are not used. Nobody was shown them, so a 0 would be a guess. They are also too easy: the ranker must order 100 videos that retrieval already found relevant.
2. **The two-tower model** (C2.6.2.3). The positives are long watches, with a weight of 2.0 when a like, comment or share came with them. The negatives:

   | Kind | Where it comes from | Per positive | What it teaches |
   |---|---|---|---|
   | in the batch | the positives of the other rows | 255 | broad taste |
   | random | drawn evenly from the 10 million videos | 500 | the videos that nobody watched, such as new ones |
   | hard | ranks 101 to 500 of the current model, not watched | 8 | fine differences |

   The skipped videos are left out. The old system had already chosen them, so they do not look like the pool.
3. **Popularity** (B4.5.4, B2.4.3). Negatives from the batch are other users' positives, so popular videos appear most often and are pushed down too far. The logQ correction subtracts the log of each video's sampling rate from its score, in training only. In the wiki's example, a video in 50 of 100 rows gets 50 times the push of a video in 1 row. With the correction both get the same push.
   - This corrects the sampling only. Popular videos are also shown more, so they collect more positives, and the next model shows them more. Exploration slots and the limits in the list act on that.
4. **With continuous training.** A batch then holds only the last minutes, and so do its negatives. The 500 random videos keep the rest of the pool in the training.
5. **What goes wrong.** Random videos as negatives for the ranker. Its probabilities come out too low, because they describe videos that nobody was shown.

**Not in C2:** the skip and the long watch as labels, and point 4.

### 2.2 General: joining features and labels

**Ask:** How do features and labels come together in one training row? And how do you make sure that training gets the same features as serving?

#### Reference for a deep dive

Log the features when the ranker reads them, and join the labels to that log later. Then training cannot get other values than serving had.

1. **Two ways to join** (C2.3.1, C2.4.2, C2.5.2.2, B2.6.4):

   | | Log at serving, then join the labels | Look the features up later |
   |---|---|---|
   | How | each view stores the values that the ranker read | each view stores IDs and a time, and a job looks up each feature as of that time |
   | The same as serving | yes, because it is the same value | only with the code that serving runs, and only with the events that had arrived by then |
   | Good for | everything, above all features that change by the second | a new feature, which no log holds yet |
   | Costs | the storage of all values | a history of every feature, with times |

2. **The steps** (C2.3.2). Take each view. Join its actions by request ID and video ID, and keep the views without actions, because they are the negatives. Remove duplicates and bots. Close the row when the joining window ends (2.3).
3. **Once per request.** The 10 views of a list share the user's part, so it is stored once (C2.3.1).
4. **Why it matters more here.** The list of recent actions changes about every 15 seconds. An error of a few seconds changes which actions are in it (3.3).
5. **How to enforce it** (C2.5.2.2). Train on the logged value, and compute only what no log holds. The scaling constants and the maps from ID to row ship with the model. Every day, score a sample of logged requests again offline: the scores must equal the ones that serving gave.
6. **What goes wrong.** A count is computed again at training time. It then holds the row's own like, and the offline result looks too good (C2.4.2).

**Not in C2:** the costs of the two ways, and point 4.

### 2.3 Responsiveness: from an action to a model that learned from it

**Ask:** A user does something now. When does a served model have weights that learned from it? How do you make that faster, and what does it cost?

**Interviewer note.** The answer rests on how late the actions come. If the candidate has not asked for that, ask once: "What do you need to know about the labels to choose the window?" Do not accept "train in real time" without a joining window.

#### Reference for a deep dive

With daily training about 40 hours pass, and most of that is waiting. Continuous training brings it to about 20 minutes. The price is the joining window: a short one loses the labels that come late.

1. **The delay, step by step** (illustrative):

   | Step | Daily training | Continuous training |
   |---|---|---|
   | the action reaches the log | seconds | seconds |
   | the row waits for its labels: the joining window | 24 hours | 10 minutes |
   | the row waits for the next training run | 0 to 24 hours | none |
   | training, checks and loading | 4 hours | 4 minutes |
   | the served model waits for its next update | none | 0 to 10 minutes |
   | together | 28 to 52 hours | 14 to 24 minutes |

2. **The window: lost labels against delay** (C2.5.1.3). The share of the actions that have arrived; the rows for 1 minute and 1 hour are illustrative:

   | Window | Skips and long watches | Likes | Shares | Comments |
   |---|---|---|---|---|
   | 1 minute | 90% | 80% | 55% | 40% |
   | 10 minutes | 100% | 97% | 90% | 85% |
   | 1 hour | 100% | 99% | 96% | 94% |
   | 1 day | 100% | 100% | 100% | 100% |

   - An action that comes after the window is missing, so its row says 0. With 10 minutes, the comment head learns a rate of 0.255% in place of 0.3%, which is 15% too low. That is 22.5 million wrong zeros a day.
   - The two most frequent signals, skips and long watches, are complete after 10 minutes, because no video is longer than 3 minutes. So 10 minutes fits this product.
   - A long window also needs space, because the rows wait with all their features. 10 minutes hold about 350 million views. A day holds 144 times as many.
3. **How to get the lost labels back:**
   - A late action makes one extra row with the same features and the label 1, for that head only. For a rare label this is nearly exact: the comment head then learns 0.2999% in place of 0.3%.
   - Once a day, a run on complete labels trains the daily model, with the 24-hour window. The continuous training then goes on from that model. So the errors of the stream last a day at most.
4. **What it means for the job that makes the training data:**
   - It runs all the time, and each row is used once, in the order of time.
   - The logged features wait until the window closes. Nothing is computed again.
   - Sampling comes after the window, because only then is it known whether a view has an action.
   - The rows of a whole day are no longer mixed. At nine in the evening in one country, most rows come from there. The daily run corrects that.
5. **What to update how often.** The rows of the ID tables change fastest, because a new video starts without a trained row. Send only the rows that changed, every 10 minutes. The other layers, about 1 million weights, change slowly, so a new copy every hour is enough. Test both rhythms.
6. **What fresh weights bring, and what they do not:**
   - A new video that spreads fast gets a trained row within the hour. With daily training it would wait until the next day or longer.
   - An average video gets 5,000 views a day. That is 35 in 10 minutes, and 3 or 4 of them are kept as rows. So a slow new video still depends on its content.
   - This one user hardly changes the weights. The reaction to this user comes from the features (3.2).
7. **When it is worth it** (C2.9.2, B8.5.4). Two conditions must hold: patterns change faster than the training cycle, and labels arrive fast. Both hold here, because trends last hours, and the skip and the watch are known within minutes.
8. **What goes wrong:**
   - A window of 1 minute. 60% of the comments come later, so the comment head learns a rate that is 60% too low.
   - No daily run. The lost labels and every strange hour stay in the weights.

**Not in C2:** continuous training. C2.9.2 describes it as an option with its risks, and does not use it, because only its click label is fast. The delays per action, the extra rows for late actions, and sending only the changed rows are general practice.

## 3. Features

**The core.** A complete answer says, in a few sentences:

- The request, the video and the user, each with IDs, which pick learned rows, and with numbers, which are scaled. The past enters as rates and as lists (3.1, C2.4.1).
- The list of recent actions: the last 100 views of the last 30 minutes, one entry per view, in the order of time, with likes and skips together (3.2).
- One entry: the video, its creator and its content; what the user did; the share that was watched; and the seconds since then (3.2).
- Counters over the same 30 minutes, such as the user's skips on the candidate's topic (3.2).
- The list is about 3 seconds behind, so the app also sends its last actions with the request. Training reads the list exactly as serving read it (3.3).

### 3.1 General: the request, the video and the history

**Ask:** Which features describe the request, the video and the user's past? How does each kind enter a deep network?

#### Reference for a deep dive

Describe each side with IDs and with numbers. An ID picks a learned row, a number is scaled, and a list of past videos becomes one vector.

1. **The features** (C2.4.1):

   | | Sparse: IDs and categories | Dense: numbers |
   |---|---|---|
   | the request | country, language, phone, hour | videos already watched in this session |
   | the candidate video | video ID, creator, sound, category | length, age, content vector, skip and long-watch rates of the last hour and day |
   | the user | favourite categories, and the user ID if a test shows a gain | long-watch rate, actions per day |
   | the past interactions | the IDs of the last 100 long watches, and of the last 100 actions | counts per category and per creator, the time since each action |
   | the user and the video together | | this user's rates on this creator and on this category |

2. **How each kind enters** (C2.4.3.1, C2.4.3.2, C2.4.3.4):
   - An ID picks its row in a table of learned rows, 64 numbers for a video. Rare IDs share one row.
   - A count enters as log(1 + x), then standardized. A rate is smoothed toward the average first (C2.4.2).
   - A list: look up the row of each past video, then take the mean of the rows, or let an attention weigh them (4.1).
   - A missing value gets a default and a "missing" flag.
3. **Where the history is used:**
   - In retrieval, the user tower reads the mean of the last few videos, beside the user's profile. The item tower reads nothing about the user (C2.6.2.2).
   - In ranking, the rates of the user and the video together are among the strongest features (B3.2.5). The lists enter through a sequence part (4.1).
4. **The gap.** These lists reach back days or weeks. They say what the user likes in general, and not what the user wants now.

**Not in C2:** the sound as an ID, and the videos already watched in the session.

### 3.2 Responsiveness: the list of recent actions

**Ask:** Which features show the model what the user just did? Describe the list of recent actions exactly, as if I had to build it.

**Interviewer note.** Push for the exact definition: which events, which fields, how the time is written, how long the list is, and what an empty list looks like. "The recent history" is no answer.

#### Reference for a deep dive

Use one list with the last 100 views of the last 30 minutes, the newest first, with one entry per view. Each entry says which video it was, what the user did with it, and how many seconds ago.

1. **One entry, field by field** (C2.4.3.4 has the video, the action and the time; the sizes are assumed):

   | Field | Example | How it enters |
   |---|---|---|
   | video | video V | its row in the shared video table: 64 numbers |
   | content | the frames, the sound and the text as one vector | mapped to 64 numbers; it describes a new video whose row is not trained yet |
   | creator | creator A | its row: 64 numbers |
   | what the user did: one or more of skip, long watch, watched to the end, like, comment, share, follow, hide, report | long watch and like | a learned row of 16 numbers per action; the rows of one view are added |
   | the share of the video that was watched | 85% | a learned row of 8 numbers per range |
   | the time since the view ended | 40 seconds | a learned row of 8 numbers per range: up to 10 and 30 seconds, and up to 1, 2, 5, 10, 20 and 30 minutes |

   Together 224 numbers per entry.
2. **An example list:**

   | Seconds ago | Video | What the user did | Watched |
   |---|---|---|---|
   | 15 | cooking, creator A | skip | 5% |
   | 33 | cooking, creator B | skip | 8% |
   | 70 | cooking, creator A | skip | 4% |
   | 110 | football, creator C | long watch, like | 100% |
   | 160 | comedy, creator D | none of these | 40% |

   The profile from last night says "cooking". The list says that cooking is over for now, and that football works.
3. **Why these choices:**
   - **Likes and skips in one list.** Their order carries meaning: a like on football, then three skips on cooking. C2 keeps one list per kind of action, because its lists cover weeks, and the skips would push out the rest. This list covers a short time. 30 minutes without a pause hold about 120 videos, and a usual session holds 20. So 100 entries are enough.
   - **One entry per view.** A view with a like and a share is one video. Two entries would count it twice.
   - **Views with no reaction too.** They are 30% of the views, and they show which topics the user has just had.
   - **The time since the action, and not the time of day.** "40 seconds ago" appears in millions of rows, and "20:04:12" in almost none.
   - **Ranges that get wider.** 5 or 35 seconds ago makes a difference. 25 or 26 minutes ago does not.
4. **Counters over the same 30 minutes,** as numbers for each candidate:
   - the user's views, skips and long watches on the candidate's topic, and on its creator;
   - the seconds since the last skip on this topic;
   - the smoothed skip rate on this topic: with 4 skips in 5 cooking videos, (4 + 5 x 40%) / (5 + 5) = 60%, against 40% on average.
   - Today's ranker can read these numbers with no new layer. So they are the first step.
5. **An empty list.** At the start of a session the list has no entries. A flag says so, and the long lists do the work. In a session of 20 videos, the first 10 are chosen this way. That is one more reason to rank the rest of a list again (1.3).
6. **What goes wrong:**
   - Only likes in the list. A user who skips ten videos looks like a user who did nothing.
   - Every view that ends early counts as a skip. A user who gets a call closes the app. So store how the view ended: a swipe, or the app closed.

**Not in C2:** one list for likes and skips, several actions per entry, the share that was watched, and counters per topic over 30 minutes.

### 3.3 Responsiveness: fresh at serving, the same in training

**Ask:** How fresh are these features when the ranker reads them? And how do you make sure that training gets the same list?

#### Reference for a deep dive

The user's list holds an action about 3 seconds after it happened. That is too late for the very last action, so the app sends its last actions with the request. Training reads the list that serving logged, because a list that is built later holds actions that serving did not have.

1. **The way of one action** (C2.4.2). The app sends it when the view ends. A streaming job adds it to the user's list, and updates the counters of the video and of the user. The next request reads both. Together about 3 seconds.
2. **The last action is always missing.** The app asks for the next list when the 7th video starts. At that same moment the user has just left the 6th video. So the stream cannot have this action yet. The fix: the app puts its last few actions into the request, and serving joins them with the list and removes duplicates.
3. **The same list in training:**
   - Log the list as the ranker read it, once per request. 100 entries of about 15 bytes are 1,500 bytes, or 7.5 TB a day for 5 billion requests.
   - A list built later is different when it takes each action by the time it happened. It then also holds the actions that serving was still missing. The model learns to use an entry that is absent at serving, and it looks better offline than it is.
   - The first version has no logged lists yet. Build them with the time each action arrived (C2.4.2, C2.5.2.2), or log for some days before training.
4. **How to check it.** Every day, score logged requests again offline and compare with the served scores (C2.5.2.2). Also compare the actions in the request with the list: an action older than 10 seconds must be in both. And watch the share of empty lists among active users.
5. **When the stream is late.** No error appears, and the lists only get older (C2.4.2). The actions in the request still arrive. In training, some rows lose their newest entries on purpose, so the model also works without them (4.4).
6. **A new value needs no training.** The next request reads it, and the same weights give another score. This is why features react in seconds, and weights in minutes (1.3).

**Not in C2:** the actions sent with the request.

## 4. Modeling

**The core.** A complete answer says, in a few sentences:

- The ranker: IDs become learned rows, all features are joined, DCNv2 multiplies them with each other, and each event has its own head and its own cross-entropy (4.1, C2.6.3.2).
- The two-tower model at serving: the video vectors are computed in advance, the user's vector on every request, and the search compares it with a small part of the videos (4.2, C2.6.2.4).
- The recent actions: each entry becomes one vector, from its video, its action and its time. Attention then compares each candidate with each entry. So the same list says one thing about a cooking video, and another about a football video (4.3).
- Liked and rejected entries are pooled apart. So the model gets both answers: how close is this video to what the user just liked, and how close to what the user just rejected? (4.4)
- The cost: most of the new part runs once per request, and the ranking step still fits its 100ms (4.3).
- Against overreacting: the long history stays in the input, some training rows lose their newest entries, and the list has a limit per topic (4.4).

**The drawing.** The candidate draws the ranking model twice: in a few boxes for the general part (4.1), and then with the recent actions in it (4.3). The details to ask about belong to the second drawing: the four points of the interviewer note in 4.3, and which parts run once per request, and which ones run for every candidate.

### 4.1 General: the ranking model

**Ask:** Draw your ranking model in a few boxes. What is its loss? How do IDs get into a deep network?

#### Reference for a deep dive

Use one DCNv2 with one head per event. The IDs enter as rows of learned tables, which train together with the network.

1. **IDs** (C2.4.3.1, C2.6.3.3). Each ID picks one row of its table: 64 numbers for a video. A training step changes only the rows of the IDs in its batch. IDs that are too rare share one row.
2. **The network** (C2.6.3.2; the sizes are assumed). All features join into 300 numbers per video. Two cross layers form products of up to 3 features, beside a deep network of 1,024, 512, 256 and 128 units. About 1.1 million weights, and about 50ms for 100 videos. In a few boxes:

   ```
                       +--> cross network: 300 numbers --+
   x_0: 300 numbers ---+                                 +--> 428 numbers --> seven heads
                       +--> deep network:  128 numbers --+
   ```

3. **The heads and the loss** (C2.2.2, C2.6.3.3). Skip, long watch, like, comment and share are served. Follow and hide are auxiliary heads: they help the model learn, and they are not served. One cross-entropy per head, and a weight per head. The predictions are calibrated, because the weighted sum adds them (C2.5.4.2).
4. **The user's sequence** (C2.4.3.4, C2.6.4.1):
   - The simple way: the mean of the rows of the last videos. It loses the order, the weight of each action, and the candidate.
   - The upgrade in C2, the InterFormer ranker: a user tower reads four long lists once per request, and gives one vector of 128 numbers for all candidates.
5. **What is missing for responsiveness.** That vector is the same for every candidate, and each list holds one kind of action. So the model cannot compare a candidate with the last skips, entry by entry (4.3).

**Not in C2:** seven yes-or-no heads. C2 has four heads with seven output numbers.

### 4.2 General: serving the two-tower model

**Ask:** How do you serve the two-tower model? How does approximate nearest-neighbour search work, at a high level?

**Interviewer note.** Ask this only when general minutes are left.

#### Reference for a deep dive

Compute the video side before the request and the user side during it. Then compare the user's vector only with the videos that lie near it.

1. **Two sides** (C2.6.2.1). The item tower gives each video 64 numbers in advance. The user tower gives the user 64 numbers per request, in about 5ms. The score is the dot product of the two.
2. **Why approximate** (B4.2.1). An exact search compares the user with all 10 million videos: 640 million multiply-adds, and 2.56 GB to read. That is about 26ms of a whole machine, too much for 300,000 requests a second.
3. **How it works** (B4.2.3). Before the request, group the vectors into 20,000 cells, each around a centre. For a request, compare the user's vector with the 20,000 centres, open the 40 nearest cells, and compare it with their 20,000 videos. That is 250 times less work.
   - It misses good videos in cells that it did not open. Opening more cells finds more of them, and takes longer.
   - The other common way is a graph (HNSW): each vector links to its neighbours, and the search goes from neighbour to neighbour toward the user's vector. It needs more memory (C2.6.2.4).
4. **What responsiveness changes.** Only the user's vector, which reads the last actions on every request. The video side stays as it is.
5. **What goes wrong.** A new user tower searches vectors of the old item tower. The two do not match, and no error appears. So they ship together (C2.6.2.4).

**Not in C2:** the numbers for 10 million videos. C2 has 3 billion, so it needs compressed vectors.

### 4.3 Responsiveness: reading the recent actions

**Ask:** How does the ranking model read the user's recent actions? Draw it, and go step by step, from one action to the prediction.

**Interviewer note.** This is the center of the interview. Follow up on four points until the candidate explains each one: how the time enters, how the action enters, how the IDs enter, and how the attention works. For each step, ask what goes in and what comes out.

#### Reference for a deep dive

Turn each action into one vector. Let the actions read each other, once per request. Then let each candidate weigh the actions, and give the result to DCNv2 beside the other features.

1. **The steps** (the sizes are assumed, as in C2.6.4.2). The drawing, with one letter per step:

   ```
   once per request                              once per candidate

   100 recent actions: video, action, time       the candidate: video, content, creator
                    |                                             |
   a. one vector per action: 100 x 128                   query: 128 numbers
                    |                                             |
   b. transformer layer: 100 x 128                                |
                    |                                             |
            keys and values --------------------> c. attention, twice
                                                     over the liked actions:     32 numbers
                                                     over the rejected actions:  32 numbers
                                                                  |
                         the ranker's 300 numbers ---> d. joined: 364 numbers
                                                                  |
                                                     +------------+------------+
                                                     |                         |
                                               cross network             deep network
                                                     |                         |
                                                     +------------+------------+
                                                                  |
                                                     e. joined, then seven heads
   ```

   | Step | Goes in | Comes out | Runs |
   |---|---|---|---|
   | a. one vector per entry | the fields of 3.2: 224 numbers | 128 numbers | once per request |
   | b. one transformer layer over the list | 100 x 128 | 100 x 128: each action has read the others | once per request |
   | c. attention by candidate | the candidate, and the 100 actions | 2 vectors of 32 numbers, one for liked and one for rejected (4.4) | once per candidate |
   | d. join | the 300 inputs of the ranker, and these 64 | 364 numbers | once per candidate |
   | e. DCNv2 and the heads | 364 numbers | the seven predictions | once per candidate |

2. **The time** (step a). Eight ranges, each with a learned row, as in 3.2.
   - Other forms are log(1 + seconds) as one number, and a fixed decay, such as half the weight after 5 minutes.
   - A fixed decay treats all actions alike. A hide from 20 minutes ago still counts, and a skip from 20 minutes ago says little.
   - So the effect of time must depend on the action. One learned row per pair of action and time range does that: 9 x 8 = 72 rows. Two separate rows in a plain attention do not, because there the weight is one factor for the action times one factor for the time. Step b can learn it too.
3. **The action** (step a). One learned row per kind of action, and the rows of one view are added. Do not write a like as +1 and a skip as -1. The model learns what each action means for each head: a skip on a similar video raises the skip prediction and lowers the long-watch prediction.
4. **The IDs** (step a). The entries use the same video table as the candidate, so the model can compare the two. The content vector stands beside the row, because a video from an hour ago has no trained row yet.
5. **The transformer layer** (step b, C2.6.4.2). "The third skip in a row on cooking" is a pattern over several entries. Step c weighs each entry alone, so step b must find such patterns first. It is the most expensive step. Keep it only if the loss falls.
6. **The attention by candidate** (step c, B3.6.8), for one candidate:
   - The candidate's video row, content and creator are mapped to 128 numbers: the query.
   - Each action gives 128 numbers to compare, the key, and 128 numbers to pass on, the value.
   - The dot product of query and key says how related the action is to this candidate. A softmax over the list turns these numbers into weights that add up to 1.
   - The output is the sum of the values, each times its weight.
   - One extra, empty entry takes part. When nothing in the list is related to the candidate, it gets the weight. Without it, unrelated actions would still get weights that add up to 1.
7. **What it costs per request:**

   | Part | Runs | Multiply-adds |
   |---|---|---|
   | today's DCNv2 | 100 candidates | 109 million |
   | steps a and b, and the keys and values | once | 28 million |
   | the attention of step c | 100 candidates | 6 million |
   | the wider input of DCNv2 | 100 candidates | 9 million |
   | together | | 152 million, 39% more |

   - Steps a and b need no candidate, so they run while retrieval runs. The rest adds about 7ms to the 50ms of the model. So the ranking step takes about 97 of its 100ms.
   - A small network per pair, as in DIN (B3.6.8), would cost about 246 million for the 10,000 pairs. The dot products cost about 100 times less.
   - Training pays more. A request keeps only about 1.5 rows to share steps a and b. So a row costs about 18 times as much as today, and about 5 times without step b (the count of C2.6.4.3).
8. **The order of building** (C2.6.4.1). First the counters of 3.2. Then the mean of the entries. Then the attention by candidate. Then the transformer layer. Each step stays only if the loss on later days falls.
9. **What goes wrong.** The model reads the mean of the whole list. The like on football and the skips on cooking become one vector, and every candidate gets the same one.

**Not in C2:** attention by candidate. C2's user tower reads no candidate, so that it runs once per request (C2.6.4.1), and the wiki teaches target attention (B3.6.8). The empty entry and the rows per pair of action and time are general practice.

### 4.4 Responsiveness: likes and dislikes

**Ask:** The user likes some videos and rejects others. How does the model treat the two, and how do you keep it from overreacting?

**Interviewer note.** Check that the candidate separates a skip from a hide. If they treat both alike, ask: "How often does each one happen?"

#### Reference for a deep dive

Treat them as different signals everywhere: in the list, in the labels and in the rules. A hide acts at once through a rule. A skip is weak evidence, so only the model may judge it.

1. **What each signal says:**

   | Signal | How often | What it can mean | What acts on it |
   |---|---|---|---|
   | like, comment, share, follow | 1 of 25 views | more like this; a comment can also be angry | the model, and a new ranking run |
   | long watch | 30% of views | liked it | the model |
   | skip | 40% of views | not now, not this, or seen before | the model only |
   | hide, report | 1 of 1,000 views | never this | a rule at once, and the model |

   - **No rule for skips.** With 40% skips, three in a row happen by chance in 6% of the cases. The topic decides whether they mean something, and the model reads the topic.
   - **A rule for hides.** A user hides about one video in 20 days. The reaction must be right the first time, and a lower score cannot guarantee that (C2.2.6).
2. **Pool them apart** (step c of 4.3). One attention runs over the liked entries, and one over the rejected ones. Each has its own empty entry. The weights for the list of 3.2 (illustrative):

   | Candidate | Rejected: cooking, 15 s | Rejected: cooking, 33 s | Rejected: cooking, 70 s | Rejected: empty | Liked: football, 110 s | Liked: empty |
   |---|---|---|---|---|---|---|
   | a cooking video | 0.40 | 0.30 | 0.20 | 0.10 | 0.05 | 0.95 |
   | a football video | 0.02 | 0.02 | 0.01 | 0.95 | 0.90 | 0.10 |

   The cooking video is close to three rejected videos and to no liked one. So its skip prediction rises. The football video is the opposite case. A view with no reaction is in neither pool, and step b still reads it. DCNv2 can also multiply the two vectors with the long-term taste: a user who loved cooking for a year gets a smaller change.
3. **In the labels** (C2.2.2). The skip has its own head, which is served with a negative weight. The hide is an auxiliary head, and the rule acts on it.
4. **What the rule removes** (C2.6.1, B8.3.7). The video, for good. The creator, when the user chose "no more from this creator". The topic never: the model only lowers it.
5. **Three controls against overreacting:**
   - **The long history stays in the input,** beside the recent list. Without it, one session replaces the taste of a year (B2.4.3).
   - **Some training rows lose their newest entries.** For a share of the rows, remove all entries younger than a random time. Then the model cannot rely on the last entry alone. It also works when the stream is late (3.3).
   - **A limit in the list:** at most 4 of 10 videos on one topic, and a few slots for other topics (C2.7.2, C2.7.4). After one like on football the user gets more football, and other videos too.
6. **How a topic comes back.** The skips leave the list after 30 minutes. The next day the long history brings cooking back. If the user keeps skipping it, the daily features change as well.
7. **What goes wrong:**
   - One attention over likes and skips together. A skipped cooking video gets a high weight for a cooking candidate, because the two are similar. Its vector is then mixed with the liked ones, and the sign is partly lost.
   - Only the positive history is read. After a hide, nothing changes in the model (B8.3.7).
   - No limit per topic. One like fills the next lists, these lists become the training data, and the next model shows even fewer topics.

**Not in C2:** the two pools, the removed entries in training, and the limit per topic. C2 has MMR for variety (C2.7.2), and skips and hides in one list (C2.6.4.1).

## 5. Evaluation

**The core.** A complete answer says, in a few sentences:

- Offline, on days after the training days: normalized entropy, AUC per user and calibration for each head (5.1, C2.8.1).
- A test of the reaction itself. Remove the last minutes from the list, and see how much worse the predictions get. Add one action, and check that the right scores change (5.1).
- Online: an A/B test split by user, for two whole weeks. Watch time and actions per user per day decide (5.2, C2.8.3).
- Numbers that show the reaction, such as the skip rate after three skips on one topic, and repeated hides. Topics per user per week must not fall (5.2).
- Separate groups for fresh features and for fresh weights, so that the gain of each is known (5.2).

### 5.1 Offline: is it better, and does it react?

**Ask:** How do you compare two rankers offline? And how do you test offline that the new one reacts to recent actions?

**Interviewer note.** Give the usual metrics one minute. The second half of the question is the point.

#### Reference for a deep dive

Score both models on later days with the usual metrics. Then test the reaction directly: take actions out of the list, or put one in, and see what the predictions do.

1. **The usual metrics** (C2.8.1). Per head: normalized entropy (NE), which is the log loss / the log loss of always predicting the average rate; AUC per user; and predicted rate / observed rate. On days after the training days, at the real rates (C2.5.3.1).
2. **By the length of the list** (illustrative; NE of the long-watch head, lower is better):

   | Entries in the list | Today's ranker | New ranker |
   |---|---|---|
   | none | 0.800 | 0.800 |
   | 1 to 10 | 0.802 | 0.788 |
   | more than 10 | 0.804 | 0.776 |

   The gain must grow with the number of recent actions. If views with an empty list gain as much, something else has changed.
3. **Take the last minutes away.** Score the same views with a shorter list (illustrative, for views with more than 10 entries):

   | Removed from the list | NE |
   |---|---|
   | nothing | 0.776 |
   | the last minute | 0.783 |
   | the last 10 minutes | 0.796 |
   | everything | 0.803 |

   This shows what fresh features are worth. Here a list that is one minute late loses about a quarter of the gain.
4. **Put one action in.** Take logged requests, add skips on cooking to the list, and score again (illustrative):

   | Skips on cooking added | Skip prediction, cooking videos | Skip prediction, all others |
   |---|---|---|
   | none | 0.38 | 0.40 |
   | one | 0.43 | 0.40 |
   | three | 0.55 | 0.41 |

   The right scores change, and the others stay. The same test with a like must lower the skip prediction of similar videos. It finds a model that ignores the list, and one that overreacts.
5. **How fast the weights get old.** Train up to a point in time. Score the views of the next 10 minutes, the next hour and the next day. The loss rises with the distance, and the curve shows how often an update pays. Read new videos apart.
6. **What offline cannot show** (C2.8.1). The log comes from the slow system. After three skips on cooking it still showed cooking. So the log does not say how the user would have responded to other videos, or how long the session would have lasted. The A/B test does.

**Not in C2:** points 2 to 5.

### 5.2 Online: do users gain from it?

**Ask:** How do you test it online? Which numbers show that users gain from the faster reaction?

#### Reference for a deep dive

Split the users into three groups: today's system, fresh features, and fresh features with fresh weights. The totals per user decide. The numbers about the reaction explain why.

1. **The groups** (C2.8.3). Split by user, for two whole weeks, and check the sizes of the groups first.

   | Group | Features | Weights |
   |---|---|---|
   | A: today | as of last night | trained daily |
   | B | real time | trained daily |
   | C | real time | trained all the time |

   B against A is the gain of the features, and C against B the gain of the training. Each group gets 1% of the users, 10 million. From C2's numbers, two such groups show a change of about 0.3% in watch time after one day.
2. **The numbers, by role** (C2.8.1; the third row is for this prompt):

   | Role | Numbers |
   |---|---|
   | decide | watch time per user per day; likes, comments and shares per user per day |
   | must not get worse | daily users, D7 retention, hides per 1,000 views, topics per user per week, the share of views on new videos, p99 latency, cost per request |
   | show the reaction | the skip rate of the next 10 videos after three skips on one topic; the share of hides followed by a second hide on the same topic or creator within a day; the long-watch rate of the next 10 videos after a like |

3. **Reading a result** (illustrative):

   | Number | A | B |
   |---|---|---|
   | watch time per user | 100 | 101.2 |
   | skip rate after three skips on one topic | 46% | 41% |
   | hides followed by a second one | 12% | 7% |
   | topics per user per week | 14 | 12 |

   The reaction works, and watch time rises. But users get fewer topics, and the harm of that can come months later (C2.7.3). So do not launch it like this. Lower the limit per topic, and test again. After the launch, keep a small group on the old system for months (C2.9.3).
4. **What continuous training changes in a test:**
   - The model of group C changes during the test. A frozen copy of it on a small share of users shows what the updates are worth (C2.9.2).
   - All groups write into the same log, and all models train on it. What users of C do with a new video also reaches B at its next daily training. So the measured difference is smaller than the real one.
5. **What goes wrong.** The team celebrates that the list changes more after an action. A random list changes a lot too. The numbers about the reaction explain a result, and they never decide it.

**Not in C2:** the three groups, the numbers about the reaction, and topics per user.

## 6. Deployment

**The core.** A complete answer says, in a few sentences:

- Launch the fresh features first, with daily training. Then launch the continuous training. Each goes through shadow mode, a small share of traffic and an A/B test (6.1, C2.9.3).
- Every new set of weights passes automatic checks on the newest rows before it serves. The last good version stays ready (6.1).
- Each day the continuous training starts again from the model with complete labels (2.3).
- Watch how late the actions reach the list, the age of the weights, and predicted rate / observed rate per head (6.1).

### 6.1 Responsiveness: a model that never stops training

**Ask:** How do you launch and watch a model whose weights change all day?

#### Reference for a deep dive

Launch the features before the continuous training, because they bring the larger gain with the smaller risk. Then let automatic checks decide on each new set of weights, because nobody can review one every 10 minutes.

1. **Two launches** (C2.9.3). First the list, the counters and the new model, trained daily. Then the continuous training. Each one goes from shadow mode, where it scores live requests and serves nothing, to 1% of the traffic, to the A/B test, to everybody.
2. **Checks before new weights serve** (C2.9.2, B8.5.4):

   | Check | It stops |
   |---|---|
   | score the newest rows before training on them: the loss must stay near that of the last hours | bots, and errors in the log |
   | predicted rate / observed rate per head | a wrong level in the weighted sum |
   | a limit on the size of each training step | one burst of strange events |

   If a check fails, the last good weights keep serving, and somebody is told.
3. **The way back.** Keep a copy of the weights from every hour, and the daily model. Each day the continuous training starts again from the daily model. So an error lasts a day at most (2.3).
4. **What to watch** (the limits are illustrative):

   | Number | Alert when |
   |---|---|
   | actions in the request that are older than 10 seconds and missing from the list | over 1% |
   | empty lists, among users active in the last 5 minutes | over 2% |
   | the age of the served weights | over 1 hour |
   | the share of the labels that arrive within the window | it falls by 2 points |
   | predicted rate / observed rate, per head | outside 0.95 to 1.05 |

5. **One failure, step by step.** The streaming job stops at 14:00. The lists stop growing, and no error appears (C2.4.2). The alert on missing actions fires within a minute, because the request and the list no longer agree. Until the job runs again, the last actions in the request still arrive, and the model works with the shorter list, because it was trained with such lists (4.4).
6. **The loop gets faster** (C2.9.2). What the model shows now becomes its training data 20 minutes later. If it shows too much of one kind of video, it also learns that faster. So keep the exploration slots, and watch the share of views on the top 1% of the videos.

**Not in C2:** the checks and alerts for continuous training. C2.9.2 lists the risks of online learning and a control for each.

## References

None yet. The collaborator's research goes here, as in Q01.

## Topics cited

Every topic that a core or a reference cites, with its title on the page.

| Topic | Title |
|---|---|
| C2.2.1 | Business objectives |
| C2.2.2 | Model objective |
| C2.2.4 | Scale |
| C2.2.5 | Latency budget and stages |
| C2.2.6 | Other constraints |
| C2.3.1 | Impression logs and the collection window |
| C2.3.2 | Labels and the label join |
| C2.4.1 | Feature groups |
| C2.4.2 | Keeping serving features real-time |
| C2.4.3.1 | Feature engineering by type: Categorical features |
| C2.4.3.2 | Feature engineering by type: Numeric features |
| C2.4.3.4 | Feature engineering by type: Sequence features |
| C2.5.1.3 | Labels: missing and late: Late labels |
| C2.5.2.1 | Features: new users and videos, and skew: Cold start |
| C2.5.2.2 | Features: new users and videos, and skew: Training-serving consistency |
| C2.5.3.1 | Time: later days and drift: Data leakage |
| C2.5.4.1 | Probabilities: downsampling and calibration: Imbalanced labels: negative downsampling |
| C2.5.4.2 | Probabilities: downsampling and calibration: Calibration |
| C2.6.1 | Eligibility rules |
| C2.6.2.1 | Two-tower retrieval: Overview |
| C2.6.2.2 | Two-tower retrieval: Architecture |
| C2.6.2.3 | Two-tower retrieval: Training |
| C2.6.2.4 | Two-tower retrieval: Inference |
| C2.6.3.2 | The DCNv2 ranker: Architecture |
| C2.6.3.3 | The DCNv2 ranker: Training |
| C2.6.4.1 | The InterFormer ranker: Overview |
| C2.6.4.2 | The InterFormer ranker: Architecture |
| C2.6.4.3 | The InterFormer ranker: Training |
| C2.7.2 | Diversity with MMR |
| C2.7.3 | Creator exposure and freshness |
| C2.7.4 | Exploration slots |
| C2.8.1 | Offline and online metrics |
| C2.8.3 | A/B test design |
| C2.9.2 | Offline retraining and online learning |
| C2.9.3 | Staged rollout and rollback |
| B2.4.3 | Popularity bias, network effect and recency bias |
| B2.5.3 | Negative sampling for ranking training data |
| B2.6.4 | Point-in-time correctness |
| B3.2.5 | Account, user x item, tag, social and model-output features |
| B3.6.8 | Target attention (DIN) |
| B4.2.1 | Exact and approximate search |
| B4.2.3 | IVF: nlist and nprobe |
| B4.5.4 | The logQ correction |
| B8.3.7 | Hides and dislikes |
| B8.5.4 | Partial retraining and online learning |
