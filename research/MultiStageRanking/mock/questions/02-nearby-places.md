# Q02: Design a nearby places recommender

**Status.** Draft, written 2026-12-28. The collaborator gave the problem setting and 13 dimensions that can come up. Claude put them into six areas, added four questions that the structure needs (1.2, 2.1, 2.3 and 6.3), and wrote the cores and the references, mainly from C3. The collaborator has not reviewed it yet. Two readings to confirm. The collaborator's note says that the interviewer should come up with the dimensions on their own, and this file takes that to mean the candidate. It also asks how to "present" the place database, and this file reads that as how to represent the places for the search and the models (4.1). Later the same day the collaborator found the prompt too precise: "it should be intrinsically ambiguous, and the candidate should be able to clear those ambiguities". So the prompt is now the first sentence of their note, and the rest of their problem statement became answers that the interviewer gives when asked.

**The prompt.** "Design a machine learning system to recommend nearby places you'd be interested in visiting while you are on the go."

**What the prompt leaves open.** The prompt is ambiguous on purpose, and the interviewer says nothing else about the problem. The candidate clears each ambiguity, by a question or by an assumption said aloud. The interviewer then gives that one answer, and never says what is still open.

These ambiguities decide the design. A strong candidate clears most of them in the first five minutes:

| What is open | The answer, when asked | What it decides |
|---|---|---|
| "interested in visiting": what counts as success | "People go to a place they like, and they keep using the app. How to measure that is up to you." | the goal and the labels (1.1, 2.3) |
| "on the go": now, or a later trip | "Now, within about an hour." | the live location, and places that are open on arrival (1.2, 3.1) |
| "nearby": how far, and how people travel | "On foot or by car. How far is up to you." | the radius, and the number of places per query (1.2, 4.1) |
| what the user sees | "A mobile app. When you open it, it shows a list of recommended places nearby. You can also pick a category and see recommended places of that kind." If asked which ones: "Six: bars, landmarks, food, shops, coffee and hotels." | one system for two modes (1.2) |
| how many places, and what is known about them | "We have a database of 100 million places, with rich information about them." | the stages, the place data and the search (1.2, 3.1, 4.1) |
| the traffic | "1 billion queries a day." | the stages and their cost (1.2, 6.2) |
| the data to learn from | "One month of fully logged session data." | the first model (2.1) |
| how the places in that log were chosen | "The app was just showing the closest places." | what the log cannot teach (2.1, 5.1) |
| whether more can be logged | "Yes. You can log and store everything you need." | exploration, and better labels (2.1, 2.2) |
| what is known about the user | "You can use any signal from the device or from the user's profile." | the features, and what is personal (3.2, 3.3) |

The rest are details. The candidate can ask for them, or assume them and go on:

| What is open | The answer, when asked |
|---|---|
| the part to design | "The whole ML backend: the data, the models and how they serve. Not the app itself." |
| the length of the list | "10 cards." |
| what a user can do with a card | "Open it, save it or hide it. In the opened card: tap directions, call or book." |
| what exactly was logged | "Each list with its places in order, the location and time of the query, and every action in the session. No visits, because a visit happens after the session." |
| how often users act | "Of the cards shown, 5% are opened, 0.5% are saved, and 1% get a tap on directions, a call or a booking. We estimate that about 0.3% lead to a visit." |
| how many places are near a user | "About 3,000 within 1 km in a city center, and about 60 within 8 km in a small town." |
| how fast it must be | "About 200 milliseconds at p99, on the server." |
| whether the location is always known | "Only with the user's consent. Some allow it while the app is open, some also in the background, and some not at all." |
| new users and new places | "Yes, both, and new cities too." |
| sponsored places | "None." |
| countries and languages | "Many of both." |

The answers about the app, the places, the traffic, the logs and the user's signals come from the collaborator's problem statement. The others are assumed, mostly as in C3, and the references use them.

**The dimensions.** The collaborator listed 13 dimensions that can come up. A strong candidate raises most of them without being asked. The interviewer never reads the list out, and notes which ones came unasked. The scoring rule stays: a complete solution and the deep dives count, not the number of dimensions.

| Dimension | Question |
|---|---|
| what to optimize for | 1.1 |
| how to measure the quality of the system | 5.1 |
| what data to log | 2.2 |
| which place information is needed, besides name and address | 3.1 |
| which features help the system and the model | 3.2 |
| which models to use, and how they compare | 4.2 |
| how to train the system | 4.3 |
| how to handle a new user | 4.4 |
| how to detect overfitting | 5.2 |
| how to test and launch a new model | 5.3, 6.1 |
| how to represent the place database | 4.1 |
| how to make the system faster | 6.2 |
| how to make it personal | 3.3 |

**The red flags.** Every question reports the same five (see `what-to-look-for.md`). This table says what each one looks like here, and what the interviewer asks once when it shows. The last row is the requirement that changes in every round.

| Red flag | In this question | The interviewer asks once |
|---|---|---|
| Over-engineering | builds a graph network over all places, or reads months of actions per user, before a first model beats the list of popular places nearby. One month of logs cannot train it | "What would you launch first, and what does it miss?" |
| Ignores data quality and bias | trains on the month of logs as if people had chosen among all places, or counts an unknown visit as no visit | "What can this data not teach your model?" |
| Ignores latency and scale | scores every place in the database, or adds a model with no word on its time | "How many places does each stage score for one query?" |
| Weak grasp of evaluation | trusts an offline gain on a log that holds only the closest places | "How far do you trust that result, and why?" |
| Cannot adapt the design | keeps the phone's location as the center, or starts again. A good answer takes the place and the time from the plan: the places around the destination, the opening hours of that day, and a visit label that comes a week later. The stages and the models stay | "New requirement: people can also plan a visit for next weekend. What changes, and what stays?" |

**How this file is laid out.** Six areas. The candidate chooses the order, and the interviewer follows it: problem navigation, training data, features, modeling, evaluation, and deployment.

- Each area opens with **The core**: what a complete answer says in that area, in a few sentences.
- Modeling also has **The drawing**: the model that the candidate draws, and the parts to ask about.
- Each question has its **Ask:** line, the question as the interviewer asks it, and then a **Reference for a deep dive**: a full answer, with the C3 topic that teaches each point, and a line on what C3 does not hold.
- A candidate is not expected to give every reference. The score rests on a complete solution, which has the main points of every area's core, and on deep dives that hold up under follow-ups (see the interviewer's "Feedback after the session").
- The interview room leaves the references out of the text it sends the interviewer with every reply. The feedback reads them.

**The links.** A number such as C3.7.2 names a topic of RecSys Lab (open `learn/html/index.html`). C3 is the design page for nearby places, and this file rests mainly on it. A number that starts with B names a topic of the recommender system wiki. A number such as 2.2 names a question of this file. "Topics cited" at the end lists every topic that the references cite, with its title.

## 1. Problem navigation

**The core.** A complete answer says, in a few sentences:

- The ambiguities that decide the design are cleared first, by a question or by an assumption said aloud: what counts as success, now or later, what the user sees, the scale, and the data and how it was made (see "What the prompt leaves open").
- The goal: users go to a place they like, soon. Intent actions (directions, calls and bookings) per user per day decide. Visits are secondary, because they are late and known for some users only. Retention, hides, latency and closed places shown are guardrails (C3.2.1).
- What the model predicts: for each place, the probability of a click, a save, an intent action and a visit. The score adds each probability x the value of its action (C3.2.2, C3.2.3).
- The two modes share one system. A picked category is a filter before any model, and a feature of the models (1.2).
- The scale: 1 billion queries a day is about 60,000 a second at the peak. Only the places near the user matter: about 3,000 of the 100 million in a city center (C3.2.4, C3.2.5).
- The stages: geo filter and rules, retrieval to about 100, ranking, final rules, in about 200ms (C3.2.5).

### 1.1 What to optimize for

**Ask:** What would you optimize this system for? Take me from the product goal to what the model predicts.

#### Reference for a deep dive

Optimize for users who go to a place they like, soon after they open the app. Intent actions decide, because they are the closest signal to a visit that every user gives within minutes.

1. **The goal, in tiers** (C3.2.1):
   - Primary: intent actions per user per day. An intent action is a tap on "Directions", a call or a booking.
   - Secondary: visits per consenting user per week. Click rate, actions per click and saves explain the primary result.
   - Guardrails: retention on day 7, hides per 1,000 impressions, p99 latency within 200ms, cost per request, the share of shown places that were closed, and the coverage of open places per area.
   - The visit is the goal, and it cannot decide alone. Only users who allow background location give it, up to a day late.
2. **What the model predicts** (C3.2.2). For each shown place: the probability of a click, a save, an intent action and a visit. A fifth task, the hide, only helps the model learn. It is never served.
   - Clicks alone favour curiosity: a striking photo of a place 15 km away gets the click and no visit.
   - Visits alone leave 3 positives per 1,000 impressions, known hours later.
3. **One score per place** (C3.2.3). Add, over the four actions, the value of the action x its probability. Here are two of the four terms, with one intent action worth 10 clicks (assumed):

   | Place | pClick | pIntent | Score |
   |---|---|---|---|
   | A | 0.10 | 0.005 | 0.10 + 10 x 0.005 = 0.15 |
   | B | 0.05 | 0.020 | 0.05 + 10 x 0.020 = 0.25 |

   - Place B ranks first, although Place A gets twice the clicks.
   - The product team sets the values. A/B tests tune them, with no retraining.
   - The score adds probabilities, so each one must be calibrated.
4. **What stays out of the score** (C3.2.3, C3.7.1). A rule removes a closed place, or one out of reach, before any model runs. A penalty is not enough: a very high score can still outweigh it, and the user finds a locked door.
5. **What the old app optimized.** It sorted by distance alone, and the closest place may be a petrol-station cafe (C3.7.5). In the new design, distance sets the radius and is a feature of the ranker (C3.3.2, C3.3.3).

**Not in C3:** the six categories do not act alike. Nobody books a landmark, so its intent actions are almost only directions. In the list of all categories it competes with restaurants. So measure, per category, how often an intent action leads to a visit (the check of C3.4.2), and set the value of the action per category from it.

### 1.2 The two modes and the scale

**Ask:** How do the product and the scale shape the system? Take me from the numbers to the stages.

#### Reference for a deep dive

One funnel with one set of models serves both modes. The number of places near the user decides the stages, and a picked category removes the other places before any model runs.

1. **The traffic** (the method of C3.2.4; 10 cards per query and a peak of 3 times the average are assumed):
   - On average, 1 billion / 86,400 seconds = about 11,600 queries a second. Over 14 active hours, about 19,800.
   - At the peak, 3 times that: about 60,000 a second.
   - 10 cards per query make 10 billion impressions a day. That is 500 million clicks, 100 million intent actions and at most 30 million visits.
2. **The places** (C3.2.5, C3.3.1). A user can reach only the places nearby: about 3,000 within 1 km in a city center, and about 60 within 8 km in a small town. So the location removes almost all of the 100 million first.
3. **The stages** (C3.2.5; the budgets are assumed):

   | Stage | Places in and out, in a city center | Budget |
   |---|---|---|
   | geo filter and rules | the cells near the user, to about 3,000 | 5ms |
   | retrieval, a cheap model | 3,000 to about 100 | 35ms |
   | feature reads | 100 | 30ms |
   | ranking | 100 scored | 100ms |
   | final rules | 100 to 10 | 10ms |
   | network and slack | | 20ms |

   - Why retrieval: the ranker takes about 1ms per place. All 3,000 would take 3 seconds, 30 times its budget.
   - In a small town the ranker can score all 60 places, so retrieval is skipped.
   - The cost: 60,000 queries x 100 places = 6 million scores a second at the peak. Without retrieval it would be 180 million.
4. **The two modes:**

   | | All categories | One picked category |
   |---|---|---|
   | Places in a city center | about 3,000 | about 500, if the six are equally common |
   | Retrieval | needed | needed above about 100 places, skipped below |
   | Radius (C3.3.2) | 1 km on foot, 8 km by car, doubled until about 50 places pass | the same rule, so a rare category searches further |
   | What the model knows | the user, the place and the hour | the same, and what the user wants now |
   | Final rules | at most 3 of one category, 1 per chain | no cap per category, because it would leave 3 cards. Keep 1 per chain, and vary the kind, such as the cuisine (C3.7.5) |

5. **Why one set of models.** Taste, distance and time act the same way in both modes, so the rows of both teach the same weights. The picked category, or "none", is a feature, because a user who picked "coffee" opens cafes more often than the same user on the list of all.

**Not in C3:** the category mode. C3 has only a filter that the user picks, such as "vegan" (C3.7.1, C3.7.2.5). The count of 500, the column of the picked category and point 5 are worked out for this prompt.

## 2. Training data

**The core.** A complete answer says, in a few sentences:

- What the month of logs can and cannot teach. It holds only the closest places, in order of distance. So it says nothing about a better place further away (2.1, C3.6.1.1).
- What to do about it: from now on, show a small share of random places from the radius and log their probability of being shown. Decide the first launch by an A/B test (C3.6.1.1, C3.8.3).
- The row: one card that a user saw, with its slot, the feature values that the model read, the model versions and the location consent (C3.4.1).
- The labels: click, save, intent action and visit, joined to the row once each window has closed (C3.4.1, C3.4.2).
- A visit is detected from the phone's location, only for users who allow background location. For the others the label is missing, and missing is not 0 (C3.4.2).

### 2.1 What the month of logs can teach

**Ask:** What can you learn from the logs you have, what can you not learn, and what do you do about it?

**Interviewer note.** The answer rests on one fact: the app was just showing the closest places. Give it only when the candidate asks how the places in the log were chosen. If they plan to train on the log without asking, ask once: "What do you need to know about that log first?" If they still do not ask, say it, go on with this question, and note for the feedback that they missed it.

#### Reference for a deep dive

The log can teach which places people like among the ones next to them. It cannot teach when a better place is worth a longer walk, because it never shows a place that has ten closer ones.

1. **What the log holds.** Each list is the 10 closest places, in order of distance. If the places are spread evenly:
   - In a city center, with 3,000 places within 1 km, the 10 closest lie within 1,000 m x sqrt(10 / 3,000) = about 58 m.
   - In one picked category, with 500 places within 1 km, they lie within about 140 m.
   - In a small town, with 60 places within 8 km, they lie within about 3.3 km.
   - So in a city center, 2,990 of the 3,000 places in reach had no chance to be shown to this user.
2. **What it can teach:**
   - Which places people like. A place has rows from the users who stood next to it.
   - What people want, by hour and by area, from the categories they picked. The old order of the places had little effect on these picks.
   - The rate of each action, and the first training rows for the embeddings.
3. **What it cannot teach:**
   - **Places further away.** Their probability of being shown, P(shown), was 0. The usual correction weights a row by 1 / P(shown), and a place that was never shown has no row to weight (C3.6.1.1).
   - **The slot or the distance.** The closest place is always at the top. A card in slot 10 gets fewer clicks because it is further away, or because it is lower on the screen. Within one list, nothing tells the two apart. Both ways of training on this log go wrong:
     - The model does not read the slot. It then gives the slot's effect to the distance, and ranks far places too low.
     - The model reads the slot. It can then give part of the distance's effect to the slot. At serving every place gets slot 1, so it ranks far places too high.
   - **Whether the new list is better.** An offline test on this log can only reorder the 10 closest places (see 5.1).
4. **What to do:**
   - **Explore at once** (C3.6.1.1). On 1% of the slots, which is one card in every 10 queries, show a random place from the open places in the radius. Put it in a random slot, and log P(shown).
     - That gives 100 million rows a day with far places, and their slot does not depend on the distance.
     - It is only about one row per place a day. So these rows teach how the rates fall with the distance, per category. They do not teach how good each single place is.
     - The cost is measurable: compare the actions per impression on these slots with ordinary slots at the same position.
   - **Train a first model on the month.** Give it the slot in training (C3.6.1.1). Until the exploration rows have arrived, keep a mild decay on distance in the score as a guard (C3.3.3).
   - **Separate the slot from the distance by density.** In a city center the 10 cards lie within 58 m, about 40 seconds on foot. So the drop from slot 1 to slot 10 there is almost all the slot's effect. With that effect fixed, the lists of less dense areas show the effect of the distance.
   - **Decide by an A/B test** against the closest-first list (see 5.3).

**Not in C3:** C3 starts from a simple feed with impression logs (C3.2.6). The closest-first log, the distances above, the random slot of an exploration card and the separation by density are worked out for this prompt.

### 2.2 What to log from now on

**Ask:** What would you log from now on, and what does each field make possible?

#### Reference for a deep dive

Log one row for every card that a user saw, with everything the server knew when it chose the card. A field that was not logged cannot be recovered later.

1. **The row** (C3.4.1). One row is one place card, shown to one user in one slot, so a query writes 10 rows.
   - Count the cards that the phone displayed. The server also counts cards that the user never scrolled to.
   - Keep the cards that nobody opened. They are the negatives, so a log of clicks alone cannot train a click probability.
2. **The fields** (C3.4.1; the last row is for this prompt):

   | Field | What it makes possible |
   |---|---|
   | request ID, user ID, place ID, time | joining the actions; splitting the data by time |
   | the slot, 1 to 10 | correcting for position |
   | the raw feature values that the model read | training on the same values as serving |
   | model versions, retrieval source, predictions and score | finding which model made a list; checking the serving code |
   | an exploration flag and P(shown) | reweighting the rows of places shown at random |
   | the experiment arm | splitting every metric by arm |
   | the coarse cell of the query, and the location consent | metrics per area; knowing whether a visit label can exist |
   | the mode and the picked category; the radius; the number of eligible places | metrics per mode; rebuilding what the query could have shown |

3. **The actions.** Each click, save, tap on directions, call, booking and hide, with its request ID, place ID, event ID and time. Visits, for the users who allow background location (see 2.3).
4. **The size** (C3.2.4, C3.4.1). 10 billion rows a day at 1 KB each (assumed) is 10 TB a day. The 10 rows of a query share the user, the context and the user's past actions, so store those once per query.
5. **What not to log** (C3.4.3). The prompt allows everything. The user's consent sets the limit:
   - Store the coarse cell, not raw coordinates. Raw traces show where people live and work.
   - Keep a precise trace only until its visit label is joined.
   - Read the consent at each query. Delete the list of visited places when the user withdraws it.

**Not in C3:** the last row of the table. Two more points:
- The exact distances to 10 known places give the user's position back. So round the distance feature, and let the model read the same rounded value at serving.
- For a small sample of queries, log all 100 scored places. That shows what the ranker chose from.

### 2.3 Labels, and how you know that a user visited

**Ask:** How do you turn these logs into training labels, and how do you know that a user visited a place?

#### Reference for a deep dive

Give each impression one label per action. Join the actions by request ID and place ID, once the window of each action has closed. A visit needs one more step: detect it from the phone's location, for the users who allow background location.

1. **The labels** (C3.4.1, C3.4.2; the windows are assumed):

   | Label | It is 1 when | Final after | Known for |
   |---|---|---|---|
   | click | the user opens the card | a few minutes | every impression |
   | save | the user saves the place | a few minutes | every impression |
   | intent | the user taps directions, calls or books | 1 hour | every impression |
   | visit | the user opened the card, and is detected at the place | 24 hours | users who allow background location |
   | hide | the user hides or reports the place | a few minutes | every impression |

2. **The visit, step by step** (C3.4.2, C3.6.1.3):
   - Detection: the phone stays within some distance of the place for some minimum time.
   - Attribution: the visit goes to the impression whose card the user opened in the 24 hours before.
   - Noise: a phone's location can be off by tens of meters. In a city center the 10 closest places all lie within about 60 m, so one stop can fit several places.
   - So prefer the place that the user acted on, use its outline on the map, and drop the label when two places remain equally likely.
3. **A missing label is not a 0** (C3.4.2). Two users open the same card and walk there. Only the first allows background location. A 0 for the second would teach the model that this user did not go, and pVisit would come out too low for everybody. So the visit loss leaves that row out. It also leaves out a user who went without opening the card.
4. **Which rows each label uses** (C3.6.1.2). Every impression that has the label, and not only the clicked ones. At serving, the model scores places that nobody has clicked yet. In C3's example, a head trained on the clicked rows alone values far places 3 times too high.
5. **The delay** (C3.6.1.3). A 0 is final only when the window has closed. So the visit label waits a day. The other four are final within the hour.
6. **Check the stand-in** (C3.4.2). An intent action stands in for a visit. On the users whose visits are known, measure how often one leads to the other, per category and travel mode.

**Not in C3:** the month of session logs holds no visits, because a visit happens after the session. So the first model has no visit head, and the head joins once the new logs hold visits. A hotel may also need longer windows than a cafe. So set each window from the measured delay, per category.

## 3. Features

**The core.** A complete answer says, in a few sentences:

- Place data beyond the name and the address: exact coordinates, opening hours, closed for good, category, price level, ratings, photos and reviews, and recent actions (C3.5.1, C3.5.2).
- Four groups of features: the user, the place, the user and the place together, and the request (C3.5.1).
- The ones to expect the most from: distance x category, hour x category, recent actions per impression, and the match with the user's tastes (C3.3.3, C3.3.4, C3.5.1).
- Personal: long-term tastes and the last actions, which join within seconds and enter both retrieval and ranking (C3.5.3.4, C3.7.2.1).
- Every value is as of the time of the query. Log it at serving, and train on the logged value (C3.5.2, C3.6.2.2).

### 3.1 What you need to know about each place

**Ask:** Besides its name and address, what information do you need about each place, and what does each piece decide?

#### Reference for a deep dive

Ask of each piece which decision it feeds: may the place be shown, is it good, and what is it like?

1. **The information** (C3.5.1, C3.5.2):

   | Information | What it decides | It changes |
   |---|---|---|
   | exact coordinates | the cell, the distance and the travel time | rarely |
   | opening hours: a weekly schedule, exceptions by date, the time zone | the rule "open at arrival" (C3.3.4) | on some dates; checked per query |
   | closed for good | the rule that removes it (C3.7.1) | once; checked per query |
   | category, chain, and attributes such as "vegan" | the category mode, the filters and the caps on the list | rarely |
   | price level | the match with what the user usually pays | rarely |
   | ratings, and the number of reviews | the minimum quality, and a feature | daily |
   | photos, and the text of the reviews | content vectors, so a new place has a description on its first day (C3.5.3.3) | when content is added |
   | actions per impression over 1 hour, 24 hours and 7 days | what is popular now, and what is rising | by the minute |
   | the outline on the map | which place a visit belongs to (C3.6.1.3) | rarely |

2. **Smooth the ratings** (C3.5.2). Pull each rating toward the average of all places, as if every place had 20 more reviews of 4.0 stars (assumed). Without this, two reviews put Place A first:
   - Place A, 2 reviews of 5.0 stars: (10 + 80) / 22 = 4.09.
   - Place B, 900 reviews with an average of 4.6: (4,140 + 80) / 920 = 4.59.
3. **Use rates, not counts** (C3.3.2). A favourite village restaurant gets 30 intent actions a month, and an average downtown cafe gets 300, because more people pass by the cafe. Actions per impression compare the two fairly.
4. **Closures need a fast path** (C3.5.2). A bakery closes on Monday, and the catalog hears of it on Wednesday. For two days the app sends users to a locked door. So use every signal: the owners, the users' reports, and actions that fall to zero.
5. **Unknown hours are not "open"** (C3.3.4). Keep such a place only when recent actions at this hour show that it is usually open.

**Not in C3:** three points about this database:
- Map every place to the six categories. A place can belong to two, such as a hotel bar.
- Merge duplicates. The same cafe entered twice splits its history and can take two cards.
- Treat missing hours per category. A landmark such as a bridge has no opening hours, and a user can always visit it.

### 3.2 The model's features

**Ask:** Which features would you build for the models? Pick the few you expect to matter most, and say how each one enters the model.

#### Reference for a deep dive

Build four groups: the user, the place, the user and the place together, and the request. Expect the most from the distance, the hour, the place's recent actions and the match with the user's tastes.

1. **The groups** (C3.5.1):

   | Group | Examples |
   |---|---|
   | the user | the share of past actions per category, the usual price level and travel distance, the last places, the language |
   | the place | ID, category, chain, price level, smoothed rating, "closes within 30 minutes", photo and review vectors, recent actions per impression |
   | the user and the place together | distance, distance / the user's usual distance, opened or visited before, the user's share for this category |
   | the request | local hour, day of week, holiday, travel mode, weather, coarse cell, picked category |

2. **The ones to expect the most from:**
   - **Distance, crossed with the category** (C3.3.3). The model learns that people go further for dinner than for coffee, if the data shows it. For the top few dozen places, use the travel time: two cafes 600 m away can be 7 and 30 minutes away, when a river lies between.
   - **Local hour x category** (C3.3.4). For example, cafes in the morning and bars at night.
   - **Intent actions per impression** over 1 hour, 24 hours and 7 days, smoothed (C3.5.1, C3.5.2). The 1-hour rate / the 24-hour rate shows a place that is rising now.
   - **The user's share of past actions for this category** (C3.5.1).
3. **How each kind enters the model** (C3.5.3.1, C3.5.3.2, C3.5.3.3):
   - IDs and categories: one embedding row per value. A place ID gets 64 numbers. Places seen too rarely share one row.
   - Counts: ln(x + 1), then standardized.
   - Distance: quantile buckets with one embedding row each, and the scaled value beside it.
   - Photos and reviews: a frozen encoder runs when the content is added. A learned layer maps its 512 numbers to 64.
   - A missing value: a default and a "missing" flag. Missing is not zero.
4. **Which model reads which group** (C3.5.1, C3.7.2.1). The place vectors are computed offline, with no user. So retrieval reads the user on one side and the place on the other. Only the ranker reads the features of the two together, and the distance is one of them.
5. **The signals of the device:**
   - The location, read at each query. A walker moves about 0.8 km in 10 minutes, and a driver about 8 km (C3.3.3).
   - The travel mode, from the phone's motion: still, walking or driving (C3.3.2).
   - The local time and the language (C3.5.1).
6. **What goes wrong:**
   - A count computed after the impression includes the row's own action, so it leaks the label. Train on the value that serving logged (C3.5.2).
   - The home area is used in place of the current location: a traveller gets places near home (C3.5.1).
   - The server's hour is used in place of the local hour: breakfast places appear at dinner time (C3.3.4).

**Not in C3:** the picked category as a feature, and the direction of travel. For a user on the go, a place ahead costs less time than one behind. The last few positions of the phone give the direction, and it matters most for a driver.

### 3.3 Making it personal

**Ask:** How would you make the recommendations personal, and how would you show that it helps?

#### Reference for a deep dive

Give both models the user's tastes and last actions: retrieval in its user tower, and the ranker in the features of the user and the place together. Then show, on returning users, that the list beats one that is the same for everybody.

1. **What the system knows about a user** (C3.5.1, C3.5.3.4):
   - Long-term tastes: the share of past actions per category, the usual price level, and the usual travel distance per travel mode.
   - The last actions: the places opened, saved, acted on and visited. A new action joins within seconds, so the next query reads it with no retrain.
   - This user and this place: opened, saved or visited before, and how often it was shown in 7 days.
2. **Where it enters.** A vegetarian and a steak lover stand at the same spot at the same hour. Popular-nearby gives both the same list (C3.6.2.1). Their past actions change three parts:
   - Retrieval: the user tower turns the tastes, the last 20 places, the hour and the travel mode into 64 numbers (C3.7.2.1). So the two users get different vectors, and different places.
   - The third source: item-based co-occurrence adds the places that users of the same recent places also acted on (C3.7.2.5).
   - Ranking: the user's share for this place's category, and its price level against the user's usual one (C3.5.1).

   The later upgrade, the InterFormer ranker, reads four lists of up to 100 past actions. Test it cheaply first: add the mean of each list to the current ranker, and see whether the validation loss falls (C3.7.4.1).
3. **The moment counts too** (C3.7.2.2). The same user can want coffee at 8:00 and a bar at 22:00. So the user tower reads the hour together with the tastes.
4. **In a new city** (C3.7.2.5) the user's tastes still help, and the list of past places does not. Those places have no neighbours within the radius. So the quotas for two-tower, popular-nearby and item-based change from 65 / 25 / 20 to 80 / 30 / 0.
5. **The limits:**
   - Without consent for the precise location or for visits, those features are missing. "Unknown" must not read as "never went" (C3.4.3, C3.5.1).
   - The model shows more of what it already showed, so the feed narrows at each retrain. The caps per category and the exploration slots work against it (C3.6.1.1, C3.7.5).
6. **How to show that it helps** (C3.8.1). Compare nDCG@10 and AUC per request with popular-nearby, which is the same for every user at one spot. Read returning and new users apart. Then run an A/B test.

**Not in C3:** "visited before" means different things per category. People return to a cafe, and seldom to a landmark. So the ranker must cross the two features.

## 4. Modeling

**The core.** A complete answer says, in a few sentences:

- Each place is stored by where it is, under a cell of a grid, and by what it is like, as a vector. The cells give the eligible places in the radius, and a dot product scores each of them (C3.3.1, C3.7.2.4).
- Retrieval: a two-tower model, beside popular-nearby and item-based co-occurrence, keeps about 100 places (C3.7.2.1, C3.7.2.5).
- Ranking: a DCNv2 with one head per action scores them, and the calibrated outputs give the score. The InterFormer ranker is the upgrade (C3.7.3.1, C3.7.4.1).
- Training: the two-tower model on the places that users acted on, and the ranker on every shown card, with fewer rows that got no click (C3.7.2.3, C3.7.3.3).
- Cold start: popular-nearby and the request itself for a new user; photos, reviews and exploration slots for a new place (C3.6.2.1).

**The drawing.** The candidate draws the ranking model, from the features to the heads. Details to ask about, one at a time:

- how a place ID and the distance get into the network, and how many numbers go in;
- what one cross layer computes, and what the deep network beside it adds;
- where the two networks meet, and what one head looks like;
- where the slot of the card enters, and what the model reads for it at serving;
- where the user's last places enter;
- which parts run once per query, and which ones run for every place;
- how large the model is, and which part holds the most weights.

### 4.1 Representing the 100 million places

**Ask:** How would you represent the places, so that each query finds a good short list near the user?

#### Reference for a deep dive

Represent each place twice: by where it is, as a cell of a grid over the map, and by what it is like, as a vector of 64 numbers. The cell finds the places in reach, and the vector orders them.

1. **Where it is** (C3.3.1, C3.3.2):
   - Offline, store each place under a cell, such as a 6-character geohash of about 1.2 km x 0.6 km.
   - Per query, read every cell that the circle around the user overlaps. The user's own cell alone would miss a place 100 m away, across the edge.
   - Compute the exact distances, and apply the rules: in reach, open at arrival, not closed for good, above the minimum quality, and of the picked category.
   - If fewer than 50 places pass, double the radius: from 1 km up to 4 km on foot, and from 8 km up to 32 km by car.
2. **What it is like** (C3.7.2.1, C3.7.2.4). A network, the place tower, reads the place's ID, category, price level, cell, photos and reviews, and gives 64 numbers.
   - It runs offline, once per place: 100 million x 64 x 4 bytes = 25.6 GB.
   - It reads nothing about the user or the query. So the vectors can be stored.
3. **The search** (C3.7.2.4). The user tower runs once per query and gives 64 numbers too. The score of a place is the dot product of the two.
   - 3,000 x 64 = 192,000 multiply-adds, about 0.2ms on one core.
   - This exact scan skips no place, so it needs no approximate index (ANN). An ANN index is for a search with no radius, such as a whole country.
4. **Why the location comes first** (C3.2.5). A city with 20,000 places holds 0.02% of the 100 million. So the 100 best places of the whole world would hold about 0.02 places of this city.
5. **More than one source** (C3.7.2.5). Popular-nearby and item-based co-occurrence run beside the two-tower model. Merge the three by quota, such as 65 / 25 / 20, because their scores are on different scales. Then run the rules again on the merged list.
6. **A picked category** (C3.7.2.5). The filter runs while the cells are read, so the scan sees only that category. When 100 places or fewer pass, all of them go to the ranker.
7. **Keeping it current** (C3.7.2.4, C3.6.2.1). A new place gets its cell and its vector on its first day. A retrain moves all the vectors, so the new vectors and the new user tower ship as one version.

**Not in C3:** the numbers for 100 million places are computed here with C3's method, and C3's category index serves a filter such as "vegan", not the six categories.

### 4.2 Which models, and how they compare

**Ask:** Which models would you use at each stage? Draw the ranking model on the board. Compare your choices with the alternatives you considered.

**Interviewer note.** Expect neural networks. A short comparison with older models, such as logistic regression and boosted trees, is enough: do not push on them.

#### Reference for a deep dive

Use a two-tower model for retrieval and a DCNv2 ranker, and keep the InterFormer ranker as the upgrade. The number of places at a stage decides how large its model can be.

1. **Retrieval: 3,000 places in about 35ms** (C3.7.2.1, C3.7.2.2, C3.7.2.5):

   | Option | For | Against | Role here |
   |---|---|---|---|
   | popular-nearby | needs nothing about the user | the same list for everybody at one spot | second source, the fallback, and the one to beat |
   | item-based co-occurrence | follows the last actions, with no model to train | empty for a new user, or in a new city | third source |
   | two-tower | learns taste from every user's actions; one dot product per place | the user and the place meet only in that dot product, so it cannot read the distance | the main source |
   | the ranker on all 3,000 | crosses every feature | 3 seconds, 30 times its budget | none |

2. **Ranking: 100 places in about 100ms** (C3.7.3.1, C3.7.4.1):

   | Model | For | Against |
   |---|---|---|
   | logistic regression | small and fast | a person builds every cross by hand |
   | boosted trees (GBDT) | cross numeric features well | learn no embedding per ID, so 100 million place IDs need hand-made counts first |
   | DNN | learns crosses from embeddings | approximates a product of features poorly |
   | DeepFM | an explicit product for every pair | stops at two features |
   | DCNv2 | explicit products of three features with 2 cross layers, beside a DNN | reads no list of past actions |
   | InterFormer ranker | reads the lists of past actions, once per query | 74% more work per query (C3.7.4.4), and the logs must hold the lists |

3. **Why DCNv2 first** (C3.7.3.1). "A cafe, early in the morning, for a user on foot" is a cross of three features. DeepFM stops at two. The cross network adds 90,600 weights to the 1 million of the deep network, so it adds little time.
4. **The drawing: the DCNv2 ranker** (C3.7.3.2, C3.7.3.4; the sizes are assumed). It runs once per place:

   ```
     user        place       user x place      request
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
                         |                 slot, 1 to 10
                         |                       |
          five heads, one linear layer each, plus one number for the slot:
            click, save, intent, visit, hide           sigmoid
   ```

   | Detail | A good answer |
   |---|---|
   | how a place ID gets in | It picks one row of a learned table, 64 numbers. A place that was seen too rarely reads a shared row (C3.5.3.1). |
   | how the distance gets in | As a bucket with a learned row, and as a scaled number beside it (C3.5.3.2). |
   | one cross layer | It mixes its input into 300 weighted sums, multiplies them entry by entry with x_0, and adds its input back. Each layer multiplies by x_0 once more, so 2 layers reach products of 3 features, such as category x hour x travel mode. |
   | the deep network | It learns the patterns that are not products. It starts wide, to find many of them, and narrows, to keep the useful ones. |
   | one head | One linear layer on the 428 numbers, and a sigmoid. |
   | the slot | It stays outside the two networks and adds one number to each head. At serving every place reads slot 1, so the order does not change (C3.6.1.1). |
   | the user's last places | This model reads only shares and counts of them. The InterFormer ranker adds a user tower that reads four lists of 100 actions. It gives 128 of the 300 numbers (C3.7.4.1). |
   | how often each part runs | Everything runs once per place, so 100 times per query. In the InterFormer ranker the user tower runs once, and the rest 100 times. |
   | the size | About 1.09 million weights outside the ID tables, nearly all of them in the deep network, and about 109 million multiply-adds for 100 places. |

5. **One ranker with five heads** (C3.7.3.1). The rare visit head shares its layers with the click head, which has about 17 times more positives (5% against 0.3%). Check each head against a model trained on that head alone. If the shared one is worse, the heads conflict. Then replace the shared layers with several expert networks (MMoE or PLE), or train one focused model per main prediction.
6. **When to upgrade** (C3.7.4.1). First fix the data, the labels, the features and the calibration. Then add the mean of each list of past actions to DCNv2. If the loss on the validation days falls, the lists hold signal. The new ranker ships only after it beats the current one in an A/B test.

**Not in C3:** measured gains. C3 gives the reason for each choice, and no results on one dataset. So the offline test and the A/B test have to confirm the order of the table.

### 4.3 Training

**Ask:** How would you train the system? Cover the rows, the losses, the rare labels, and how you keep it up to date.

#### Reference for a deep dive

Train two models on the same log. The two-tower model learns from the places that users acted on, and the ranker learns from every card they were shown.

1. **The two-tower model** (C3.7.2.3):
   - Positives: intent actions with weight 1.0, and the other clicks with weight 0.2.
   - Negatives: the places of the batch's other rows, and 32 random places from the same area. The geo filter already removes far places, so serving needs the order among the places on the same streets.
   - Loss: InfoNCE, a softmax that scores the true place above its negatives, at temperature 0.07. Popular places are drawn as negatives more often. The logQ correction keeps them from being scored too low.
2. **The ranker's rows** (C3.7.3.3, C3.6.4.1). One row per shown card, with the features as served and the slot. 95% of the rows have no click. So keep every click and about one other row per click: 10 billion impressions become 1 billion rows a day. A batch of 1,024 rows then holds about 512 clicks and 102 intent actions, where a random batch holds 51 and 10.
3. **The ranker's losses** (C3.7.3.3). One binary cross-entropy per head, because the score reads each output as a probability.
   - Save, intent, visit and hide: each kept row with no click counts 19 times. That brings back the real rates.
   - Visit: leave out the rows whose visit label is missing or not final (see 2.3).
4. **The weight of each head** (C3.7.3.3). The click head's gradients are far larger than the visit head's, so without weights the click head decides most of each update to the shared layers.
   - MetaBalance scales each head at every step. Its target is the gradient size of one served head, picked at random: raw = target size / this head's size, and applied = 1 + 0.3 x (raw - 1). A head with 4 times the target's size goes to 3.1 times.
   - Then a grid search sets one fixed scale per head, on held-out days.
   - These weights decide what the model learns. The values of the score (see 1.1) decide what an action is worth, and changing them needs no retraining.
5. **Calibration, after training** (C3.6.4.1, C3.6.4.2):
   - The click head learned a click rate of 50%, and the real one is 5%. With w = 0.0526, the share of the rows without a click that was kept: corrected = w x p / (w x p + 1 - p). It maps 0.50 back to 0.05.
   - Then each served head gets one multiplier per bucket of its predictions, learned on held-out days.
6. **Passes and optimizers** (C3.7.3.3). One pass over the data, because models with large ID tables tend to overfit from the second pass on. AdamW for the dense layers, and row-wise Adagrad for the embeddings.
7. **The split** (C3.6.3.1). Train on days 1-24, skip day 25 for the visits that are still to come, validate on days 26-28 and test on days 29-31.
8. **Keeping it up to date** (C3.9.2). The two-tower model retrains every 6-12 hours, with all the place vectors, and the ranker retrains daily.
9. **The order for this app** (see 2.1 and 2.3). The first models train on the month of closest places. The next ones add the exploration rows. The visit head joins when the logs hold visits.

**Not in C3:** the size. At 1 billion rows a day, 24 days hold 24 billion rows, 25 times as many as in C3. To read them all every day costs a lot. So keep fewer rows with no click, or continue from yesterday's model with the newest day.

### 4.4 Cold start: new users, places and cities

**Ask:** A new user opens the app for the first time. What do they see, and how does the system learn what they like? What about a new place, or a new city?

#### Reference for a deep dive

The first list rests on what the query itself says: the location, the hour, the travel mode and the language. Each action then changes the next list within seconds.

1. **The first query** (C3.6.2.1, C3.7.2.5):
   - Retrieval asks for 90 places from popular-nearby and 20 from the two-tower model, whose user vector rests on the hour and the travel mode. After duplicates, about 100 remain. Item-based co-occurrence has nothing to start from.
   - The ranker still orders them, by distance, hour x category and recent actions. The user's own features are missing: each one gets a default and a "missing" flag, and the empty list of past actions reads a learned vector (C3.5.3.2, C3.5.3.4).
2. **The first actions** (C3.6.2.1). An opened card joins the user's list within seconds, so the next query reads it with no retrain. Item-based co-occurrence also works from the first action on.
3. **Why not popular-nearby alone** (C3.6.2.1). A vegetarian and a steak lover at the same spot and hour get the same list.
4. **A new place** (C3.6.2.1):
   - Day 1: it joins its cell. Its photos and reviews give content vectors. Its ID row starts from the average of similar places, and its smoothed rates start at the average of all places.
   - The first days: exploration slots show it to nearby users, and their actions update its counters.
   - The next retrain: a row learned from its own impressions replaces the starting row.
5. **A new city or country** (C3.6.2.1). Popular-nearby from the catalog, multilingual encoders for the reviews, one global model with market features, and exploration for the first local actions.
6. **How to check** (C3.8.1, C3.9.1). Report new users and new places apart, because one overall number can hide them.

**Not in C3:** the picked category is the clearest first signal. A new user who taps "coffee" says what they want now. The profile can add more, such as favourite kinds of places chosen at sign-up.

## 5. Evaluation

**The core.** A complete answer says, in a few sentences:

- Offline, on days after the training days, with a gap for late labels: Recall@100 inside the radius for retrieval; NE, AUC per request and calibration per head for the ranker; nDCG@10 for the final list (C3.8.1, C3.6.3.1).
- By segment: city center and small town, new and returning users, and each mode (C3.8.1, 5.1).
- Overfitting: compare the training loss with the loss on held-out requests of the same days. A model that is good there and bad on later days has drifted (C3.7.3.3, C3.6.3.2, B2.7.4).
- Online: an A/B test split by user, for two whole weeks. Intent actions per user decide, and the limits of the guardrails are set before the test (C3.8.1, C3.8.3).
- The old log cannot show the gain over the closest-first list, because it has no rows for places further away. So the A/B test decides the first launch (5.1).

### 5.1 Measuring the quality

**Ask:** How would you measure the quality of this system, offline and online?

#### Reference for a deep dive

Offline metrics choose which model reaches an A/B test, and the A/B test decides. Each stage gets the metric of its own job.

1. **Offline, per stage** (C3.8.1):

   | Stage | Metric | What it shows |
   |---|---|---|
   | retrieval | Recall@100, inside the radius | the share of the places users acted on that reach the ranker |
   | ranking, per head | NE (normalized entropy): the log loss / the log loss of always predicting the average rate | the quality of the probabilities |
   | ranking, per head | AUC per request | the order inside one list |
   | ranking, per head | predicted rate / observed rate | the level, which the score needs |
   | the final list | nDCG@10, with a credit of 10 for an intent action and 1 for a click | whether the good places are near the top |

   - Recall@100 counts only the queries that use retrieval. In a small town, or in a picked category with 100 places or fewer, every place reaches the ranker, so the recall is always 1 (C3.8.2.1).
   - An example of nDCG@10: a list with its intent action in slot 2 and its click in slot 5 scores 0.63. The best order scores 1.0.
2. **The test set** (C3.6.3.1, C3.8.1). Use days after the training days, with a one-day gap for late visits. Rebuild each query's candidates as serving saw them: inside the radius, open at that hour, after the same rules.
3. **The segments** (C3.8.1). City center and small town, walking and driving, new and returning users, with and without a precise location. Cities hold most of the queries, so a loss in small towns does not show in the total. For this app, add the two modes and each category.
4. **What to compare with** (C3.8.1). Popular-nearby, the current model and, for the first launch, the closest-first list.
5. **Online** (C3.2.1, C3.8.1). Intent actions per user per day decide. Click rate, actions per click, saves and visits explain. Retention, hides, latency, cost, closed places shown and coverage must not get worse.
6. **Why the offline test is weak for the first launch** (C3.8.1):
   - The old app never showed the places further away, so they have no label.
   - Its closest places had the top slots, and top slots get extra clicks. So the log favours the closest-first order.
   - So judge the first model on the rows of the exploration slots, and let the A/B test decide.

**Not in C3:** the closest-first list as a reference, the metrics per mode and category, and the test on the exploration rows.

### 5.2 Detecting overfitting

**Ask:** How would you detect that your model overfits, and how would you tell it apart from other problems that look the same?

**Interviewer note.** If the candidate only describes two loss curves, ask once: what can a held-out set from the same old app not show?

#### Reference for a deep dive

Compare the loss on the training rows with the loss on held-out requests from the same days. A large gap there is overfitting. A model that is good on those requests and bad on later days has another problem.

1. **Three sets of rows** (B2.7.4; the losses are illustrative):

   | | Training rows | Held out, same days | Later days |
   |---|---|---|---|
   | overfitting | 0.20 | 0.45 | 0.47 |
   | drift | 0.30 | 0.31 | 0.45 |

   Hold out whole requests. The 10 rows of one request share the user and the hour, so they stay on one side (C3.6.3.1).
2. **Where to look first:**
   - Rare places. Each place ID has its own row of 64 numbers: 100 million x 64 = 6.4 billion weights. A row trained on a few impressions can memorize them. So read the gap by the number of impressions that a place has.
   - Rare labels. A visit follows only 3 of 1,000 impressions, so a model trained on visits alone fits its few positives too closely (C3.7.3.1).
   - A small log (C3.7.4.1). The visit head has little data at first, because the old app logged no visits.
3. **The fixes** (C3.7.3.3). Make one pass over the data. If a gap remains, raise the weight decay, then add dropout of 0.2, then narrow the first layer to 512. Let places seen too rarely share one embedding row (C3.5.3.1). With more than one pass, stop when the validation loss stops falling.
4. **Problems that look the same** (C3.6.3.2):

   | Problem | How to tell | Fix |
   |---|---|---|
   | leakage | the offline test is too good, and online is lower from the first day | feature values as of the row's time; a gap before the test days |
   | training-serving skew | the served values differ from the training values of the same rows | train on the logged values; the constants ship with the model |
   | drift | good at launch, and worse over time | retrain on recent days |
   | feedback loop | the coverage of places falls from retrain to retrain | exploration slots |

5. **Fitting the old app's choices** (C3.6.1.1). Held-out rows from the closest-first app hold only the closest places, like the training rows. So they cannot show this problem. Score the exploration rows too. A model that is good on the old rows and bad on places shown at random has learned what the old app chose to show.

**Not in C3:** the table of losses comes from the wiki (B2.7.4). The gap by the number of impressions and the test on the exploration rows are worked out for this prompt.

### 5.3 The A/B test

**Ask:** The new ranking wins offline. How would you test it online, and what could make the result wrong?

#### Reference for a deep dive

Split the users at random between the current list and the new one, at the same time, for two whole weeks. Intent actions per user decide, and every limit is written down before the test starts.

1. **The split** (C3.8.3). Split by user, so that one user always sees one variant. With a split by request, the actions on one list become the history that the other list reads.
2. **The length** (C3.8.3). Two whole weeks cover weekdays and weekends, and the first reaction to something new fades. At 1 billion queries a day, the number of users is not what needs the time. Read the visits one day later, when their window has closed.
3. **The decision** (C3.8.1). Intent actions per user per day go up, and no guardrail gets worse. The click rate alone can mislead. It rises from 5.0% to 5.5%, and the actions per click fall from 20% to 17%. So the actions per impression fall from 1.0% to 0.935%.
4. **What can make the result wrong** (C3.8.3). The users of both arms share the same places:
   - Popularity counters. The new list sends more people to a few places, and their counters rise. The control list then shows these places more too, so the gain looks smaller than it is.
   - Crowding. The users of the new list fill the seats of a place, and fewer are left for the others. So the gain looks larger than it is.
   - When the treatment changes something that users share, split many regions at random, and analyze per region.
5. **Do not compare one city with another** (C3.8.3). Weather, holidays and a local festival would read as an effect of the model.
6. **Read it by segment** (C3.8.1). Small towns apart from city centers, and each mode apart.
7. **After the launch** (C3.9.3). A small group of users stays on the old model for months. It shows the slow effects: coverage, new places and retention.

**Not in C3:** the first test runs against the closest-first list, and the offline test cannot predict its size (see 5.1). So start with a small share of the users, such as the 10% for a day of C3.9.3.

## 6. Deployment

**The core.** A complete answer says, in a few sentences:

- The launch goes in steps: offline gates, shadow mode, a canary, the A/B test, then a ramp region by region (C3.9.3).
- A rollback takes minutes. The user tower goes back with its place vectors, and the ranker with its calibration (C3.9.3).
- Speed comes from doing less per query: rules first, stored place vectors, the ranker on about 100 places only, and a smaller or quantized ranker. When the ranker is late, the user gets popular-nearby (C3.7.3.4, C3.7.5).
- After the launch, watch the model, the service, the users' hides, and the closed places shown, per region (C3.9.1).
- Closures and opening hours change at once, and the counters by the minute. The ranker retrains daily, and the two-tower model every 6-12 hours (C3.9.2).

### 6.1 Launching and rolling back

**Ask:** Your model passed the offline test. Walk me through the launch, and tell me how you would undo it.

#### Reference for a deep dive

Release in steps, each one cheaper than the next. Keep the previous version loaded, so that a rollback takes minutes.

1. **The steps** (C3.9.3):

   | Step | What happens | What it checks |
   |---|---|---|
   | offline gates | the new model against the live one, on later days | NE per head, nDCG@10, the calibration, and a p99 within 100ms for 100 places |
   | registry | the model becomes one versioned package | the weights, the calibration multipliers, the sampling rate and the feature definitions go together |
   | shadow mode | it scores a copy of live queries, and serves nothing | latency, errors, the mean prediction per head, and the feature distributions |
   | canary | 1% of the traffic for an hour: here about 600 queries a second at the peak | crashes, errors and latency |
   | A/B test | 10% for a day, then 50/50 for two weeks | the decision (see 5.3) |
   | ramp | to 100%, region by region | capacity, latency and errors |

2. **What shadow mode finds** (C3.9.3). A new ranker passed the offline gates. In shadow mode it predicted a mean click rate of 8%, where the live model predicted 5% on the same queries. It carried the calibration multipliers of an older version. The release stopped there, and no user saw it.
3. **Region by region** (C3.9.3). Start with a dense center, a suburb and a small town, across two time zones and two languages. A problem of local data, such as opening hours in a new format, then reaches few users.
4. **The rollback** (C3.9.3):
   - The trigger: a guardrail crosses its limit, or a key metric falls by more than 2%.
   - The user tower and the place vectors go back together. Vectors from two trainings do not match, so the scores would have no meaning.
   - The ranker goes back with its calibration multipliers and its sampling rate.
   - Place data has a rollback of its own. Wrong opening hours are not in any model.

**Not in C3:** only the size of the canary, computed for this prompt.

### 6.2 Making it faster

**Ask:** The slowest 1% of the queries take longer than the latency budget. How would you make the system faster, and what does each step cost?

**Interviewer note.** Keep this on the model and the stages. If the candidate turns to servers, caches or databases, ask what they would change in the model.

#### Reference for a deep dive

First find the stage that is over its budget. Then do less work per query: fewer places, a smaller model, or work that is done before the query arrives.

1. **Measure the slowest queries, not the average** (C3.2.5). 1% of 1 billion queries is 10 million slow queries a day. Compare the p99 of each stage with its budget (see 1.2).
2. **What the design already does:**
   - Work done before the query: the place vectors, the photo and review vectors, and the popular-nearby lists (C3.7.2.4, C3.5.3.3, C3.7.3.4).
   - The funnel: rules, then one dot product per place, then the ranker on 100 places only (C3.7.5).
   - The user once per query: one user vector for retrieval, and in the InterFormer ranker one user embedding for all 100 places. That part runs beside the geo filter and retrieval, so it adds no time while it meets its deadline (C3.7.4.4).
3. **The ranker has half of the budget, so look there first** (C3.7.3.4, B8.2.6):

   | Change | What it saves | What it costs |
   |---|---|---|
   | store the weights in 8 bits (int8) | the ranking step goes from 100ms to 75ms in the wiki's measure | nDCG goes from 0.72 to 0.71; check the calibration again |
   | score 50 places, not 100 | up to half of the feature reads and of the ranking | the places that retrieval ranked 51 to 100 are lost; measure Recall@50 |
   | a smaller deep network | at most its share: about 45ms of a 50ms pass | accuracy: in the wiki's measure a smaller ranker took 60ms, and nDCG fell from 0.72 to 0.68 |
   | distillation: a small model learns to copy the scores of the large one (C3.7.4.4) | the difference in size between the two | a second model to train, and some accuracy |
   | fewer cross layers | little: about 2ms | crosses of fewer features |

4. **A wide search needs one more stage** (C3.7.5). A driver in a big city can have 20,000 places within 8 km. Retrieval keeps 1,000 of them, a small pre-ranking model cuts these to 100, and the ranker scores the 100.
5. **When the ranker is late** (C3.7.3.4). Return popular-nearby for the user's cell. The list is reasonable, and it is not personal. Watch the share of queries that get it.
6. **The cost at this scale.** In C3's measure, one GPU ranks 200 queries a second (C3.7.3.4). So a peak of 60,000 needs about 300 GPUs. A ranker with a third less work saves about 100 of them.

**Not in C3:** the number of GPUs, computed for this prompt. With only six categories, popular-nearby can also be computed in advance per cell and category, so the category mode has its own fallback.

### 6.3 Monitoring and updates

**Ask:** The system is live. What do you watch, what do you update, and how often?

#### Reference for a deep dive

Watch four groups of numbers, each per region. Update each part as fast as its inputs change, and no faster than its labels arrive.

1. **What to watch** (C3.9.1):

   | Group | Checks | What an alert points to |
   |---|---|---|
   | the model | the share of rows with a value, per feature; the score distribution per head; predicted / observed rate | a broken feature job, skew or drift |
   | the service | p50, p95 and p99; errors; the share of queries that get the fallback; the age of each model and counter | a slow stage, or a job that stopped |
   | the users | hides and reports per 1,000 impressions | cards that users reject |
   | the product and the places | intent actions per user per day; closed places shown; coverage per area; the share of impressions of the top 1% of places | bad place data, or a list that narrows |

2. **Why per region** (C3.9.1). Broken opening hours in one country are a small part of the overall number.
3. **Why closed places have a check of their own** (C3.9.1). A closed place can have a correct pClick, because users do open its card. So no check of the model shows it.
4. **What to update** (C3.9.2, C3.5.2):

   | Part | How often |
   |---|---|
   | closures and opening hours | at once |
   | the counts of the last hour | seconds to minutes |
   | ratings | daily |
   | the two-tower model, with all the place vectors | every 6-12 hours |
   | the ranker | daily |
   | the calibration multipliers | with each model version, and when the rates drift |

5. **Drift** (C3.6.3.2). Find the kind first:
   - The rates changed. In a week of storms, people open cards as before and go out less. The order stays right, and pVisit reads too high. Fit the level again on the newest days, with no retrain.
   - What the features predict changed. In the first warm week, terraces draw visits. Retrain on recent days.
6. **One alert, step by step** (C3.9.1). Intent actions per user fall by 3% overnight. That is more than 2%, so start the rollback. Meanwhile check, in this order: the service, the closed places per region, the features and the scores, and then the model.

**Not in C3:** read each check per mode and per category too. One category can break alone, such as hotels after a change to the booking link.

## References

None yet. The collaborator's research goes here, as in Q01.

## Topics cited

Every topic that a core or a reference cites, with its title on the page.

| Topic | Title |
|---|---|
| C3.2.1 | Business objectives |
| C3.2.2 | Model objective |
| C3.2.3 | Expected-value score |
| C3.2.4 | Scale |
| C3.2.5 | Latency budget and stages |
| C3.2.6 | Other constraints |
| C3.3.1 | Geographic cells and radius queries |
| C3.3.2 | Density and the adaptive radius |
| C3.3.3 | Distance and travel time |
| C3.3.4 | Time of day and opening hours |
| C3.4.1 | Impression logs and the collection window |
| C3.4.2 | Labels and the label join |
| C3.4.3 | Location privacy and consent |
| C3.5.1 | Feature groups |
| C3.5.2 | Keeping serving features real-time |
| C3.5.3.1 | Feature engineering by type: Categorical features |
| C3.5.3.2 | Feature engineering by type: Numeric features |
| C3.5.3.3 | Feature engineering by type: Photos and reviews |
| C3.5.3.4 | Feature engineering by type: Sequence features |
| C3.6.1.1 | Labels: missing and late: Biases in logged data and exploration |
| C3.6.1.2 | Labels: missing and late: Sample selection bias |
| C3.6.1.3 | Labels: missing and late: Delayed and noisy visits |
| C3.6.2.1 | Features: new users and places, and skew: Cold start |
| C3.6.2.2 | Features: new users and places, and skew: Training-serving consistency |
| C3.6.3.1 | Time: later days and drift: Data leakage |
| C3.6.3.2 | Time: later days and drift: Drift |
| C3.6.4.1 | Probabilities: downsampling and calibration: Imbalanced labels: negative downsampling |
| C3.6.4.2 | Probabilities: downsampling and calibration: Calibration |
| C3.7.1 | Eligibility rules |
| C3.7.2.1 | Two-tower retrieval: Overview |
| C3.7.2.2 | Two-tower retrieval: Architecture |
| C3.7.2.3 | Two-tower retrieval: Training |
| C3.7.2.4 | Two-tower retrieval: Inference |
| C3.7.2.5 | Two-tower retrieval: Additional retrieval sources |
| C3.7.3.1 | The DCNv2 ranker: Overview |
| C3.7.3.2 | The DCNv2 ranker: Architecture |
| C3.7.3.3 | The DCNv2 ranker: Training |
| C3.7.3.4 | The DCNv2 ranker: Inference |
| C3.7.4.1 | The InterFormer ranker: Overview |
| C3.7.4.4 | The InterFormer ranker: Inference |
| C3.7.5 | Trade-offs across stages |
| C3.8.1 | Offline and online metrics |
| C3.8.2.1 | Evaluating each model: Two-tower retrieval |
| C3.8.3 | A/B test design |
| C3.9.1 | Monitoring |
| C3.9.2 | Offline retraining and online learning |
| C3.9.3 | Staged rollout and rollback |
| B2.7.4 | Concept drift vs overfitting |
| B8.2.6 | Kinds of latency fix |
