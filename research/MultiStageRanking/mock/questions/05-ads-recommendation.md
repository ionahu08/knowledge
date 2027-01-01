# Q05: Design an ads recommendation system

**Status.** Draft, written 2026-12-28. The collaborator gave the question, the rule that it follows C1 without the prediction of order values, the scope that a candidate should choose, and one deep dive: purchases in a store. For that deep dive they also gave five steps, from the checkout to the training label. Claude chose the 20 questions from C1's topics, wrote the cores and the references from C1, and extended the five steps. The collaborator has not reviewed it yet. To confirm: the choice of the questions; the numbers about the stores, which are assumed; and points 5 and 6 of 2.5, a link rate per group of users and two more heads.

**The prompt.** "Design an ads recommendation system."

**What the prompt leaves open.** The prompt is ambiguous on purpose, and the interviewer says nothing else about the problem. The candidate clears each ambiguity, by a question or by an assumption said aloud. The interviewer then gives that one answer, and never says what is still open.

These ambiguities decide the design. A strong candidate clears most of them in the first five minutes:

| What is open | The answer, when asked | What it decides |
|---|---|---|
| what advertisers buy: views, clicks, conversions or sales | "Conversions. Each advertiser wants as many as its budget can buy, and every conversion counts the same." | the scope, and what the model predicts (1.1, 1.2) |
| what an advertiser sets | "A daily budget, and the event that counts, such as a purchase. There is no bid from the advertiser." | the platform sets the bid (1.2, 4.5) |
| what counts as a conversion | "The event that the advertiser chose, within 7 days after a click on the ad." | the labels and their windows (2.1, 2.3) |
| how a conversion becomes known | "The advertiser reports it. Some reports come days later." | labels that arrive late (2.3) |
| where people buy | "Online, to start with. Some advertisers also have stores. We will come to them later." | the deep dive (2.4, 2.5) |
| how the platform earns money | "The ads compete for the slot. The winner pays per impression, at the second price." | a score in dollars, and calibration (1.2, 4.4, 4.5) |
| what counts as success | "Revenue, as long as advertisers get what they pay for and people keep using the app." | the goals and the guardrails (1.1, 5.2) |
| which data exists | "The logs of a running ad system: every impression, every click and every reported conversion." | the training rows (2.1) |
| the scale | "50 million users a day, and 5 million active ads." | the stages (1.3) |

The rest are details. The candidate can ask for them, or assume them and go on:

| What is open | The answer, when asked |
|---|---|
| the part to design | "The whole path, from all ads to the one that we show. We will spend most of the time on the ranking model and its data." |
| where the ads appear | "In a social feed. Each request loads 10 items, and one of them is an ad." |
| how often people open the feed | "About 20 requests per user a day." |
| how fast it must be | "About 160 milliseconds for the ad, while the feed loads. The whole feed has 300, at p99." |
| the ad formats | "Images and short videos, each with a headline." |
| how many ads are new | "100,000 a day." |
| how often people act | "1% of the ads get a click, and 5% of the clicks convert." |
| which ads a user may get | "Only ads that target this user, passed the review and have budget left. There is also a limit on how often a user sees the same ad." |
| whether personal history may be used | "Yes, except for users who opted out of personalization." |

These belong to the deep dive on stores (2.4, 2.5). The interviewer gives them only after that deep dive has started, and only when asked:

| What is open | The answer, when asked |
|---|---|
| what the store records | "A transaction number, the time, the store and the items. If the buyer gives it, also a phone number or an email address." |
| how often the store sends its sales | "At least once a day." |
| how many sales have a phone number or an email address | "About 60%." |
| what the platform has about its users | "The phone number or the email address of the account, also as a hash." |
| how long after the ad a store purchase counts | "7 days after a click. Without a click, 1 day after the ad was shown." |
| whether people agreed to this use | "Some did not. Leave them out." |

The answers about conversions that all count the same, and most answers about the stores, come from the collaborator's notes. The other answers are C1's assumed ones (C1.2.1 to C1.2.6). The 60% is assumed.

**The scope.** The collaborator expects the candidate to limit the scope: campaigns that buy conversions, as many as the budget allows. Predicting the value of an order is left out. An interviewer asks for that explicitly, as Q01 does.

- When the candidate says this scope aloud, the interviewer agrees in one sentence.
- When the candidate has chosen no kind of campaign by the end of 1.1, the interviewer asks once: "An ad platform sells many kinds of campaigns. Which one do you design for?"
- When the candidate starts on order values, on the return on ad spend, or on brand campaigns, the interviewer says once: "Let's leave that out."
- The line on problem navigation in the feedback says whether the scope came unasked. A candidate who leaves order values out loses nothing.

**The deep dives.** One of them takes place in every session: omnichannel, purchases in a store after an ad in the app. It is the collaborator's deep dive. The room reads this table:

| Deep dive | Where | Minutes |
|---|---|---|
| omnichannel: 2.4, then 2.5 | Training data | 6 |

- Start it with the Ask line of 2.4, when the candidate has given the main points of training data.
- An interviewer who goes deep after the design, such as Riley, starts with it there. An interviewer who changes requirements as a style, such as Jordan, gives it as the first change.
- The other deep dive gets the minutes that are left, about 4. When a candidate may choose it and has no preference, take the labels that exist only after a click (2.2), the late conversions (2.3), or calibration (4.4).

**The red flags.** Every question reports the same five (see `what-to-look-for.md`). This table says what each one looks like here, and what the interviewer asks once when it shows. The last row is the requirement that changes in every round.

| Red flag | In this question | The interviewer asks once |
|---|---|---|
| Over-engineering | goes on with order values after "Let's leave that out", or gives each prediction a model of its own before one shared model works | "Which part of the goal needs this?" |
| Ignores data quality and bias | counts a conversion that has not arrived yet as a 0, or learns the rate after a click from the clicks alone, with no word on the other impressions | "When is a 0 in your labels really a 0?" |
| Ignores latency and scale | runs the ranking model on thousands of ads, or gives no stage a time | "How many ads can this model score in its time?" |
| Weak grasp of evaluation | checks the order only, although the prediction sets the price, or lets both groups of the test spend the same budgets | "What could make this result wrong?" |
| Cannot adapt the design | treats a store purchase like an online one, or builds a second system for stores. A good answer adds the link from the sale to the ad and the new labels. The stages, the features and the auction stay | the deep dive on stores is the change: the Ask line of 2.4 |

**How this file is laid out.** Six areas. The candidate chooses the order, and the interviewer follows it: problem navigation, training data, features, modeling, evaluation, and deployment.

- Each area opens with **The core**: what a complete answer says in that area, in a few sentences.
- Modeling also has **The drawing**: the model that the candidate draws, and the parts to ask about.
- Each question has its **Ask:** line, the question as the interviewer asks it, and then a **Reference for a deep dive**: a full answer, with the C1 topic that teaches each point, and a line on what C1 does not hold.
- A candidate is not expected to give every reference. The score rests on a complete solution, which has the main points of every area's core, and on deep dives that hold up under follow-ups (see the interviewer's "Feedback after the session").
- The interview room leaves the references out of the text it sends the interviewer with every reply. The feedback reads them.

**The links.** A number such as C1.6.3 names a topic of RecSys Lab (open `learn/html/index.html`). C1 is the ads design page. It covers two kinds of campaigns, highest volume and highest value, and this file uses only the first. A number such as 2.2 names a question of this file. "Topics cited" at the end lists every topic that the references cite, with its title.

## 1. Problem navigation

**The core.** A complete answer says, in a few sentences:

- The ambiguities that decide the design are cleared first: what advertisers buy, who sets the bid, what counts as a conversion, how the winner pays, the data, and the scale.
- The scope: campaigns that buy as many conversions as a daily budget allows. Every conversion counts the same, and order values are left out (1.1, C1.2.1).
- The goals: the platform's revenue, within limits for the advertisers (cost per conversion, conversions delivered) and for the users (hides, retention) (1.1, C1.2.1).
- The score of an ad in dollars per impression: paced bid x eCVR, the chance that this impression leads to a click and then a conversion. It must be right as a number, because it sets the price (1.2, C1.2.2, C1.2.3).
- The stages: rules from 5 million ads to about 50,000, retrieval to 100, ranking, and an auction that picks one, in about 160ms (1.3, C1.2.5).

### 1.1 The goals and the scope

**Ask:** Who does this system serve, what do you optimize, and what do you leave out?

**Interviewer note.** The scope should come from the candidate (see "The scope").

#### Reference for a deep dive

Optimize the platform's revenue, within limits that protect the advertisers and the users. Design for campaigns that buy as many conversions as their daily budget allows, and leave out the value of the orders.

1. **Three parties, three tiers** (C1.2.1):

   | Tier | For whom | Numbers |
   |---|---|---|
   | primary | the platform | revenue per user per day |
   | secondary | the advertisers | conversions delivered; cost per conversion; share of the budget spent |
   | guardrail | the users | hides and reports per 1,000 ads; session length; retention on day 7 (D7) |
   | guardrail | the system | p99 latency; serving cost per request |

2. **Why revenue alone is not enough** (C1.2.1). Two rankers both raise revenue per user by 2%. One of them also makes each conversion 30% more expensive, and raises the hides by 15%. Revenue rates the two the same. But an advertiser who gets fewer conversions spends less later, and users who hide ads come back less often.
3. **The scope, by kind of campaign:**

   | What the campaign buys | What the model must predict | In this design |
   |---|---|---|
   | the most conversions for the budget (highest volume) | the chance of a conversion | yes: a daily budget and nothing else is the most common setup (C1.2.1) |
   | the most sales for the budget (highest value) | also how large the order will be | no: it needs one more label, one more head and one more calibration (C1.7.2) |
   | clicks | the chance of a click | not apart: a conversion needs a click first, so this prediction is there anyway |
   | many people to see the ad | almost nothing | no |

4. **How to say it.** "I design for advertisers who want the most conversions for a daily budget. I leave out order values, because they need a model of their own. Is that fine?" One sentence, one check, and on.
5. **The number of ads stays fixed** (C1.7.4). More ads raise revenue at once, and retention falls over months. That is a separate decision, with its own long test.
6. **What goes wrong.** The candidate starts with order values. The time goes to skewed amounts and regression losses, and the basic chain from the click to the conversion stays thin.

**Not in C1:** the table of the campaigns. C1 designs for the first two kinds.

### 1.2 From the goal to a score

**Ask:** You have two ads for the same user. How do you decide which one to show, and what must your model predict for that?

#### Reference for a deep dive

Turn each ad into dollars per impression: what one conversion is worth to the campaign, times the chance that this impression leads to one. The model predicts that chance, and the chance must be right as a number.

1. **The score** (C1.2.2, C1.2.3):

   ```
   value per impression = paced bid x eCVR
   eCVR = 0.5 x CTR x POST_CLICK_CVR + 0.5 x POST_IMPRESSION_CVR
   ```

   - The paced bid is an amount per conversion. The platform sets it from the campaign's budget (4.5).
   - eCVR is the chance that one impression leads to a click and then to a conversion.
2. **One auction** (C1.2.2):

   | Ad | Paced bid | eCVR | Value per impression |
   |---|---|---|---|
   | D | $10 | 0.08% | $0.008 |
   | E | $60 | 0.015% | $0.009 |
   | F | $20 | 0.06% | $0.012 |

   F wins, although E bids three times as much. F pays the value of the runner-up, $0.009. That is 0.009 / 0.0006 = $15 per conversion, below its bid of $20.
3. **Three predictions, on two paths** (C1.2.3):

   | | The click path | The direct path |
   |---|---|---|
   | Formula | CTR x POST_CLICK_CVR | POST_IMPRESSION_CVR |
   | Strong | its two rates are about 1% and 5%, so positives are less rare in each head | it learns from every impression |
   | Weak | the second factor learns only from clicks, and two errors multiply | its positives are rare: 5 in 10,000 rows |

   Take a CTR of 2%, a POST_CLICK_CVR of 6% and a POST_IMPRESSION_CVR of 0.1%. The click path gives 2% x 6% = 0.12%. So eCVR is 0.5 x 0.12% + 0.5 x 0.1% = 0.11%.
4. **Why the number must be right, and not only the order** (C1.2.2). In a video feed, predictions that are all 2 times too high change nothing. Here F still wins, and pays $30 per conversion against a bid of $20. So every prediction in the score is calibrated (4.4).
5. **What stays out of the score** (C1.2.3). The chance of a long look at the ad, and the chance of a hide, are auxiliary outputs. They help the model learn, and the auction never reads them.
6. **What goes wrong.** Ranking by the bid alone picks E, and ranking by eCVR alone picks D. Ranking by clicks picks ads that get clicked and sell nothing.

**Not in C1:** nothing. C1 has one more factor in the score, for campaigns that buy sales.

### 1.3 The stages

**Ask:** Follow one request from start to end. Which stages do you need, and how much time does each one get?

#### Reference for a deep dive

Use four stages: rules, retrieval, ranking and the auction. Each one does more work on fewer ads, because the ranking model needs about 1ms per ad.

1. **The traffic** (C1.2.4). 50 million users x 20 requests = 1 billion requests a day, with one ad each. That is about 11,600 a second, and about 35,000 at the peak (3 times the average, assumed). It brings 10 million clicks and 500,000 conversions a day.
2. **The stages** (C1.2.5, C1.6.5):

   | Stage | Ads in and out | What runs | Time |
   |---|---|---|---|
   | rules and retrieval | 5 million to 50,000 to 100 | targeting, review, budget; then the two-tower model and other sources | 50ms |
   | ranking | 100 scored | one model with several heads | 100ms |
   | auction | 100 to 1 | one sort, the price, the log entry | 10ms |
   | together | | | 160ms |

3. **Why 100.** Ranking all 50,000 allowed ads at 1ms each would take 50 seconds.
4. **What runs outside the request** (C1.6.2.4, C1.7.3). The vectors of the ads and their index are computed in advance. The bid of each campaign is updated every few minutes.
5. **The way back.** The shown ad is logged with the features that the model read. Clicks come within minutes, and conversions within 7 days (2.1, 2.3).
6. **What goes wrong.** The rules run after retrieval. Only about 1% of the ads are allowed for a given user, so about 1 of the 100 is left (C1.6.1).

**Not in C1:** nothing.

## 2. Training data

**The core.** A complete answer says, in a few sentences:

- One row per ad that a user saw, with the features as the ranker read them. Its labels: the click, the conversion after the impression, and the conversion after the click (2.1, C1.3.2).
- A label that does not exist yet, or cannot exist, is left out of the loss. It is never a 0 (2.1).
- POST_CLICK_CVR learns only from clicks, 1% of the impressions, and scores every candidate. POST_IMPRESSION_CVR learns from every impression, so the blend of the two is less wrong (2.2, C1.5.1.2).
- A conversion can come 7 days after the click. The label is split at day 1, so that 60% of the conversions train after one day (2.3, C1.5.1.3).

Two more points belong to the deep dive on stores. A complete solution does not need them before that:

- A hashed phone number or email address leads from the sale to the account. The account leads to its last click within 7 days, or to its last view within 1 day (2.4).
- Sales that cannot be linked look like zeros. So users who cannot be matched are left out, and the predicted rate is divided by the share of sales that can be linked (2.5).

### 2.1 Rows and labels

**Ask:** What does one training example look like, and which labels does it carry?

#### Reference for a deep dive

One row is one ad that one user saw. It holds the features that the ranker read, and one label per event. A label exists only when the event was possible and its window has closed.

1. **What is logged with each impression** (C1.3.1): the IDs of the request, the user, the ad and the campaign; the time and the slot; the features and the predictions; the paced bid and the price; the version of the model; and the probability of showing this ad.
2. **The labels** (C1.3.2):

   | Label | 1 | 0 | Missing | Final after |
   |---|---|---|---|---|
   | click | the user clicked | the user did not | never | minutes |
   | conversion after the impression | a click, then a conversion within 7 days | the window closed without both | the window is open | 7 days |
   | conversion after the click | the click led to a conversion within 7 days | the window closed without one | no click, or the window is open | 7 days |
   | long look: more than 10 seconds | yes | no | never | minutes |
   | hide or report | yes | no | never | minutes |

   The last two train auxiliary heads.
3. **Four kinds of rows** (C1.3.2):

   | What happened | Click | Conversion after the impression | Conversion after the click |
   |---|---|---|---|
   | the user saw the ad, and nothing else | 0 | 0 | missing |
   | clicked, did not buy | 1 | 0 | 0 |
   | clicked and bought | 1 | 1 | 1 |
   | did not click, and bought online later | 0 | 0 | missing |

   In the last row, the second label is 0 because it counts a click and then a conversion. For store purchases a view counts too, with a label of its own (2.4, 2.5).
4. **The negatives** are ads that were shown. An ad that was never shown has no row (2.2). Retrieval takes its negatives from all ads (4.1).
5. **The join** (C1.3.2). The advertiser reports each online conversion with the ID of the click. Remove events that came twice, and clicks from bots. When a user clicked two ads for the same product, the last click gets the conversion. This is a business rule, so store it with the data.
6. **What goes wrong.** A clicked row gets a 0 on day 2, and the purchase comes on day 3. The model learns from a wrong 0 (2.3).

**Not in C1:** the label for store purchases.

### 2.2 Labels that exist only for some ads

**Ask:** Your model scores many ads per request. For which of them do you ever get a conversion label, and what does that do to the model?

#### Reference for a deep dive

Only for ads that won the auction and then got a click. So the training rows differ from the ads that the model scores, and they do so twice: through the auction, and through the click.

1. **The first gap: the auction** (C1.5.1.1). Only the winner is shown. An ad that the old model scored too low has no rows, so the next model scores it too low again.
   - The fix is exploration. In about 1% of the requests, show an allowed ad that the ranker would not choose. Log the probability of showing it, so that a row can count 1 / probability.
   - It costs the revenue of those slots, so measure that.
2. **The second gap: the click** (C1.5.1.2). POST_CLICK_CVR learns from clicked rows only. An example with two kinds of ads:

   | Ads | Impressions | CTR | Clicks | Conversions per click |
   |---|---|---|---|---|
   | they match the user's last searches | 1,000,000 | 4% | 40,000 | 6% |
   | all others | 1,000,000 | 0.25% | 2,500 | 1% |

   94% of the clicked rows are of the first kind. Suppose the head predicts 3% for the others, in place of 1%. Then the click path values them 3 times too high.
3. **Three fixes** (C1.5.1.2):

   | Fix | How | What it costs |
   |---|---|---|
   | one head on all impressions | the label is "clicked and converted" | rare positives: 5 in 10,000 |
   | two heads on all impressions (ESMM) | train CTR, and the product CTR x POST_CLICK_CVR | POST_CLICK_CVR learns only through the product |
   | weights | a clicked row counts 1 / CTR | large weights where the CTR is small, so the result is noisy |

4. **The choice here** (C1.5.1.2). Keep the POST_CLICK_CVR head, where 5 in 100 rows are positive. Add a POST_IMPRESSION_CVR head on every impression. Then blend the two paths. In the example, the other ads come out 2 times too high in place of 3. A smaller weight on the click path helps further, and each head is calibrated before the blend (4.4).
5. **A quick check** (C1.5.1.2). POST_IMPRESSION_CVR / CTR must be close to POST_CLICK_CVR. In the example it says 1% against 3%, so the click path is wrong for these ads.
6. **The position** (C1.5.1.1). An ad early in the session gets more clicks. So the slot is a feature in training, and serving passes the real slot.
7. **What goes wrong.** Rows without a click get a 0 for "conversion after the click". The head then predicts "clicked and converted". Multiplied by CTR, the click counts twice, and every value is too low.

**Not in C1:** nothing.

### 2.3 Conversions that come late

**Ask:** A click from yesterday has no conversion yet. What do you do with it in training?

#### Reference for a deep dive

Do not call it a 0 yet. Split the label at day 1: the conversions of the first day can train after one day, and the rest after seven.

1. **The problem** (C1.5.1.3). A 1 is final when it arrives. A 0 is final only when the 7 days are over.
   - Assume that 5% of the clicks convert, and 60% of those conversions come within a day. Then clicks that are one day old show 3%. A model that trains on them predicts 40% too low.
   - The error is largest for new ads, because all their clicks are recent. They lose auctions that they should win.
2. **Three options** (C1.5.1.3):

   | Option | Good | Bad |
   |---|---|---|
   | wait 7 days | every label is right | the newest row is a week old, and a new ad has no conversion label for a week |
   | model the delay | fresh rows | a second model; when it is wrong, every conversion rate is wrong |
   | split the label at day 1 | fresh rows with right labels, for 60% of the conversions | two heads in place of one |

3. **The choice: split** (C1.3.2, C1.6.3.3). One head for day 1, and one for days 2 to 7. A row counts for the first head when it is 1 day old, and for the second when it is 7 days old. The two predictions add up: 3% + 2% = 5%.
   - So yesterday's click trains the day-1 head with a final 0, and waits 6 more days for the other head.
4. **In the evaluation** (C1.5.3.1). Leave 7 days between the training days and the test days, and score only test rows whose window has closed.
5. **How much a recent 0 says** (C1.5.1.3). A click without a conversion after one day still converts with a chance of 2.1%.
6. **What goes wrong.** The daily training uses all rows until yesterday, with a 0 for "not yet". All conversion rates come out too low, and most of all for new ads. The error differs between ads, so the pacer, which sets one bid per campaign (4.5), cannot repair it (C1.7.3).

**Not in C1:** nothing.

### 2.4 Omnichannel: from the store sale to the ad

**Ask:** Many advertisers sell online and in their own stores. A user sees an ad in the app, and some days later buys in the store. How would you design the data pipeline that links the two? Start with the data you need.

**Interviewer note.** This is the collaborator's deep dive, together with 2.5. "Omnichannel" means that the same person can buy online or in a store. Take it in this order, and let the candidate finish one part before the next one:

- The data: which sources, and from whom.
- The person: "How do you find out that the buyer in the store is this user of the app?"
- The time: "The sale reaches you days after the ad. Which ad gets it?"
- Then the labels, with 2.5.

Take one or two harder follow-ups:

- "The buyer pays cash and leaves no phone number. What then?"
- "Two people share one phone number. Who gets the purchase?"
- "How do you know that your matches are right?"

The facts about the stores are in the third table of "What the prompt leaves open". Give each one only when asked.

#### Reference for a deep dive

Link them through the person. The store records a phone number or an email address with the sale. The platform has the same one on an account, and that account has a history of ads. A time rule then picks the ad. Three things make the link reliable: exact keys, one time rule, and a match rate that is measured.

1. **The data that is needed:**

   | Source | What it holds | What it is for |
   |---|---|---|
   | the ad log | user, ad, request, and the time of every impression and every click | the ads that a sale can go to |
   | the sales of the store | transaction number, time with time zone, store, items; a phone number or an email address if the buyer gave one | the event |
   | the accounts | the verified phone number and email address of each user, and whether the user agreed | the bridge from the buyer to the user |
   | the online orders | order number, email address, click ID | they show orders that would count twice, and how good the match is (point 6) |

2. **Which key says who bought?**

   | Key | How it links | Weak point |
   |---|---|---|
   | the email address, for the receipt or a loyalty program | the account has the same address | people have more than one |
   | the phone number, for a loyalty program | the account has the same number | a family can share one |
   | a code in the ad that the buyer shows at the checkout | it holds the click ID, so no person has to be identified | few buyers use it |
   | the payment card | the account has the same card | the platform rarely has a card, and the rules for card data are strict |
   | the location of the phone, if the user agreed | it shows a visit to the store | a visit is no purchase |

   - The transaction number says which sale it is. It does not say who bought, so a phone number or an email address must come with it.
   - Use exact keys only. A guess from a name and a postal code finds more buyers, and also wrong ones. A wrong match gives a purchase to a user who bought nothing.
   - The same keys repair online orders that lost their click ID. For example, a user clicks the ad on a phone and orders on a laptop.
3. **The steps:**
   1. **At the checkout,** the store records the transaction number and the time. If the buyer gives a phone number or an email address, the store keeps it with the sale.
   2. **Before sending,** the store writes both in one standard form: the address in small letters and without spaces, the phone number with its country code. Then it hashes them with the same function as the platform (SHA-256).
   3. **At least once a day,** the store sends every sale, also those without a phone number or an address. These are needed to compute the share that can be linked (2.5).
   4. **The platform cleans the file.** It removes sales that came twice, by transaction number. It removes returns. It also removes online orders that were picked up in the store, because the online tracking has already counted them.
   5. **The platform finds the user.** It looks up each hash among the hashes of its accounts. One account is a match. No account, or two of them, is no match.
   6. **The platform finds the ad.** It reads the user's history with this advertiser: the last click in the 7 days before the sale. If there is none, it takes the last impression in the 1 day before the sale.
   7. **That impression gets the purchase.** Its row was logged with the features when the ad was shown. So only the label is added, by the IDs of the request and the ad (2.1). A sale with no click and no impression goes to no ad.
4. **An example:**

   | When | What happens |
   |---|---|
   | Monday 18:00 | the user sees ad A of a shoe shop, and does not click |
   | Wednesday 09:00 | the user clicks ad B of the same shop |
   | Friday 17:30 | someone buys shoes in the store, and gives an email address for the receipt |
   | Saturday 02:00 | the store sends Friday's sales |

   The hash of the address leads to the user's account. The last click within 7 days is the one on ad B. So the impression of B gets the purchase, and the impression of A does not.
5. **Why a view counts here, and not online.** An online purchase usually follows a click. A person who walks into a store often never clicked. The window after a view is short, 1 day, because a longer one collects more purchases that would have happened without the ad.
6. **How good is the match?** Some online orders carry both a click ID and an email address. The click ID says whose click it was, so these orders test the match. For users who have an address on file (illustrative):
   - In 80% of the orders the address leads to the same account, and in 3% to another account. In 17% it leads to none, because the buyer used another address.
   - So 80 of 83 matches are right, which is 96%. And the match finds 80% of the buyers.
7. **Privacy.** A hash is still personal data: anyone can hash all phone numbers and compare. So match only people who agreed, on both sides. Use the result only for this, and delete the hashes after the match.
8. **What goes wrong:**
   - One side hashes "Anna@example.com", and the other "anna@example.com". The two hashes have nothing in common, so the match is lost, and no error appears.
   - The store sends its local time without the time zone. A sale at 09:30 in a city 8 hours behind UTC happens at 17:30 UTC. Read as 09:30 UTC, it seems to come before a click at 12:00 UTC, so the link is lost.
   - The store sends only the sales with a phone number. Then nobody can tell how many sales are missing.

**Not in C1:** store purchases. C1 has conversions that come with a click ID, and leaves out conversions without a click (C1.2.3, C1.3.2). The main steps and the two windows are the collaborator's. The other keys, the test with online orders and the failures are general practice.

### 2.5 Omnichannel: from the link to the label

**Ask:** Now turn the linked sales into training labels. Which rows get a one, which get a zero, and when is a label final?

**Interviewer note.** The point is what a 0 means. Let the candidate find that some sales can never be linked. If they give a 0 to every row without a match, ask: "The buyer left no phone number. What does your model learn from that row?" If time is left, ask: "The purchase came after the ad. Did the ad cause it?"

#### Reference for a deep dive

A linked purchase gives a 1 to one impression. A 0 needs three things: the window has closed, the sales have arrived, and this user could have been matched. The sales that nobody can link make the learned rate too low, so correct it.

1. **The label of one impression:**

   | Case | Label |
   |---|---|
   | a purchase was linked to this impression, within 7 days after its click | 1 |
   | a purchase was linked to this impression, with no click, within 1 day after it | 1 |
   | no purchase was linked, the window has closed, and all sales of these days have arrived | 0 |
   | the window is open, or a day of sales is missing | missing |
   | the advertiser sends no store sales | missing |
   | the account has no phone number and no email address, or the user did not agree | missing |

   A missing label leaves the row out of the loss for this label, as in 2.1. The other labels of the row still count.
2. **When a label is final.** The window, plus the time until the sales arrive. With one file a day, that is 1 + 1 = 2 days after an impression without a click. After a click, it is 7 + 1 = 8 days.
   - In the example of 2.4, ad A has its final 0 on Wednesday, when Tuesday's sales have arrived. Ad B gets its 1 on Saturday.
   - Every sale has two times: when it happened, and when it arrived. The first decides which ad gets it. The second decides when a label is final.
   - Split the label as in 2.3: day 1, final after 2 days, and days 2 to 7, final after 8 days.
   - Use one age limit per head, for ones and zeros alike. A 1 is known as soon as the sale arrives, and a 0 only when the window closes. If each entered the training when it is known, the newest rows would hold only ones, and the rate would come out too high.
3. **The sales that cannot be linked** (illustrative). Take 1 million impressions of users who can be matched. They lead to 400 store purchases: 200 within 1 day after a view, and 200 after a click.
   - In 60% of the sales, the buyer gives a phone number or an address. 80% of those lead to the right account. So the link rate is 0.6 x 0.8 = 48%.
   - Only 192 of the 400 are linked. The other 208 look like zeros.
   - The model learns a rate of 0.019% in place of 0.04%. Divided by 0.48, it is right again.
   - The store's file gives the 60%, because it holds every sale. The online orders with a click ID give the 80% (2.4).
   - That 80% holds for users who can be matched. The rows of all others are left out already (point 1), so the correction must not count them again.
4. **Without the correction.** Say that the same impressions also bring 500 online purchases.
   - The advertiser reads 692 conversions in place of 900. Its cost per conversion looks 30% too high, so it moves its budget away.
   - The store part of eCVR is too low, and the online part is right. So the campaign loses auctions for people who live near a store. The pacer (4.5) cannot repair that, because the error differs between impressions (C1.7.3).
5. **The link rate differs between people.** Assume that members of the loyalty program make 40% of the purchases, and that 90% of theirs are linked. Of all other purchases, 20% are linked. Together that is the 48%.
   - At the same true rate, the model scores a member 4.5 times as high. So it learns who shows a loyalty card.
   - One rate per advertiser does not correct this. Use one per group of users: those with an earlier linked purchase, and all others.
   - The sales file cannot give these rates, because a sale without a link has no user. Store visits can. Take users who share their location, and compare the linked purchases per visit in the two groups. This assumes that both groups buy equally often per visit.
6. **In the model and in the score:**
   - Add two heads, one per part of the label. They predict per impression, because half of these purchases have no click. They share the body with the other heads, so clicks and online conversions help them (4.2).
   - Keep every row with a store purchase. The sampling of 4.3 drops 98 of 99 rows without a click, so it would lose almost half of the store purchases. A kept purchase without a click counts once for the store heads, and the other heads leave it out.
   - eCVR is then the online part, plus the store part / the link rate. Every purchase counts the same, so the value stays paced bid x eCVR.
   - Past store purchases are also a strong feature. There the time of arrival counts, because serving could not read a sale before its file came (3.2).
7. **Did the ad cause the purchase?** The label only says that the purchase came after the ad. A customer who shops there every third day buys within a day after about a third of the views, with or without an ad.
   - So test it. For one advertiser, a random group of users gets none of its ads. Suppose 1 million users with its ads make 10,000 linked store purchases, and 1 million without make 9,000. Then the ads caused 1,000 of them. The link rate is the same in both groups, so the comparison holds.
   - Suppose that the time rule gave 4,000 purchases to the ads. Then only a quarter of these were caused by an ad. So shorten the window after a view, or count this part less.
8. **What to watch every day,** per advertiser:
   - the number of sales per store, against the same weekday;
   - the share of sales with a phone number or an address, and the share that leads to an account;
   - the time until the file arrives.
9. **What goes wrong:**
   - A store's file does not arrive, and the rows get zeros. The model learns that these ads sell nothing. With the rule of point 1, the labels are missing until the file comes.
   - The rows close after 7 days, and the sales of day 7 arrive on day 8. So the purchases of day 7 are never counted.

**Not in C1:** this question. C1 has the parts it is built on, for online conversions: labels that are missing, a 0 that is final only when the window closes, and the split at day 1 (C1.3.2, C1.5.1.3). The rule on positives, negatives and closed windows is the collaborator's. The rows that are left out, the link rate, the groups, the two heads and the test are general practice.

## 3. Features

**The core.** A complete answer says, in a few sentences:

- The groups: the user, the user's recent actions, the ad, its advertiser and its content, the user and the ad together, and the request (3.1, C1.4.1).
- The user and the ad together, such as past clicks on this advertiser, are among the strongest features. Only the ranker can read them, because the ad vectors are computed in advance for all users (3.1).
- Counters over the last hour, day and week are updated within minutes, and their rates are smoothed toward the advertiser's rate (3.2, C1.4.2).
- Training reads the values that serving logged. A count that is computed later holds the row's own click (3.2).
- A new ad starts from its content and its advertiser's history, and exploration gives it its first impressions (3.3, C1.5.2.1).

### 3.1 The groups of features

**Ask:** Which features would you build? Say for each group which model may read it.

#### Reference for a deep dive

Describe the user, the ad, both together, and the request. The ad tower may read only what does not depend on the user.

1. **The groups** (C1.4.1, C1.6.2.1):

   | Group | Examples | User tower | Ad tower | Ranker |
   |---|---|---|---|---|
   | the user | age band, country, interests, conversions per category in 30 days | yes | | yes |
   | recent actions | the last clicks, likes, views and hides | the ads clicked in this session | | in the upgrade (4.2) |
   | the ad and its product | ad ID, category, format, age of the ad, price | | yes | yes |
   | the advertiser | advertiser ID, CTR and conversion rate over all its ads | | yes | yes |
   | the content | a vector of the text and the image | | yes | yes |
   | the user and the ad together | past clicks and conversions with this advertiser, how often the user saw this ad | | | yes |
   | the request | hour, weekday, device, city, slot | yes | | yes |

2. **Why the ad tower reads no user.** It runs in advance, once per ad, for all users.
3. **What helps with the conversion** (C1.4.1). The user's past conversions with this advertiser, and the price against the prices that this user usually pays. They describe what happens after the click.
4. **How each type enters** (C1.4.3.1, C1.4.3.2, C1.4.3.3):
   - An ID picks a row in a learned table: 64 numbers for an ad. An ID that is too rare, or new, reads one shared row.
   - A count becomes ln(x + 1), and is then scaled. A missing value gets a default and a flag.
   - Text and images go through a pretrained encoder once per ad. The model maps its 512 numbers to 64.
5. **The bid and the budget are no features** (C1.6.2.4). They change by the minute, and the auction reads them.
6. **Users who opted out** (C1.4.1). Only the ad side and the request remain. Read their metrics apart.
7. **What goes wrong.** "Past clicks on this advertiser" goes into the ad tower. The vector would then differ per user, so it could not be stored.

**Not in C1:** nothing.

### 3.2 Fresh at serving, the same in training

**Ask:** Which of these features must be fresh to the minute? And how do you make sure that training gets the same values as serving?

#### Reference for a deep dive

Counts must be fresh, because the weights of the model learn about the last hour only at the next training. Training then reads the values that serving logged.

1. **What must be fresh** (C1.4.2): impressions, clicks and conversions per ad, per advertiser and per user, over 1 hour, 24 hours and 7 days; how often this user saw this ad today; and the user's last actions.
2. **How** (C1.4.2). One streaming job updates them within seconds to minutes. The same computation feeds serving and the history for training.
3. **Smooth the rates** (C1.4.2, C1.5.2.1). Add 100 assumed impressions at the advertiser's rate. With an advertiser rate of 2%, an ad with 0 clicks in 20 impressions reads (0 + 2) / (20 + 100) = 1.7%, and not 0%.
4. **The same values in training** (C1.5.2.2, C1.5.3.1):

   | What goes wrong | The result | Prevention |
   |---|---|---|
   | a count is computed again later | it holds the row's own click, so the offline result looks too good | train on the logged value |
   | training computes a feature with other code than serving | two windows, two values | train on the logged value |
   | a map from ID to row is built again | IDs read the rows of other IDs, and no error appears | the maps and constants ship with the model |

5. **A feature that is new** has no logged values (C1.4.2, C1.5.2.2). Compute it as of the time of each impression, with the code that serving runs, from the events that had arrived by then. Log it from now on, so only the earlier days need this.
6. **Store purchases as a feature** (2.5). The time of arrival decides here too. A sale from Friday that arrived on Saturday was not there for Friday's requests.
7. **The check** (C1.5.2.2). Every day, compare the served and the training values per feature: how often it is present, and how it is distributed.

**Not in C1:** store purchases as a feature, in point 6.

### 3.3 New ads

**Ask:** A new ad starts today. What do your models read about it, and how does it get its first impressions?

#### Reference for a deep dive

Borrow from what is known: its content, similar ads and its advertiser. Then give it its first impressions by exploration, because an ad that is never shown never gets a label.

1. **How often it happens** (C1.2.4, C1.2.6). 100,000 new ads a day, 2% of the active ones. So this is a main path of the system.
2. **What the models read on day one** (C1.5.2.1):
   - the vectors of its text and image;
   - an ID row that starts as the mean of the rows of the ads with the most similar content;
   - a CTR smoothed toward its advertiser's rate. For a new advertiser, the rate of its category takes that place.
3. **How it gets into the 100** (C1.5.2.1). The ad tower computes its vector at creation, with no training. A content source finds it too.
4. **The first impressions** (C1.5.1.1, C1.5.2.1). Exploration takes about 1% of the requests: 10 million a day, or 100 per new ad. At a CTR of 1%, that is one click. So its own clicks cannot carry a new ad on the first day, and the borrowed values must be good.
5. **The next steps** (C1.5.2.1; the counts are illustrative). 80 clicks in 2,000 impressions raise its smoothed CTR to 3.9%, so it wins auctions on its own. After about 100 clicks, the next training gives it an ID row of its own.
6. **Its conversions come late** (C1.5.1.3). All its clicks are recent, so a missing conversion must not count as a 0 (2.3).
7. **New users** (C1.5.2.1). They start with popular ads, ads near them and the interests that they chose at sign-up. After about 10 actions, the list of recent actions takes over.
8. **What goes wrong.** All new ads read the one shared row for unknown IDs. Then the ID says the same about every new ad.

**Not in C1:** the 100 impressions per new ad, computed from C1's numbers.

## 4. Modeling

**The core.** A complete answer says, in a few sentences:

- Retrieval: the rules first, then a two-tower model that learned from clicks, a search among the stored ad vectors, and a few other sources with fixed shares (4.1, C1.6.2.1).
- Ranking: one DCNv2 with several heads: CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR, the last two for day 1 and for days 2 to 7 (4.2, C1.6.3.2).
- The loss: one cross-entropy per head, only on the rows where its label exists and is final. Most rows without a click are dropped at random (4.3, C1.6.3.3).
- Calibration in three steps: undo the dropped rows, calibrate each head on live traffic, and correct a drift per surface and event. eCVR is computed from the calibrated heads (4.4, C1.5.4.2).
- The auction: the highest paced bid x eCVR wins and pays the value of the runner-up. The pacer moves the bid, so that the budget lasts the day (4.5, C1.7.1, C1.7.3).

**The drawing.** The candidate draws the ranking model, from the features to the heads. Details to ask about, one at a time:

- how an ID and a count get into the network, and how many numbers go in;
- what one cross layer computes, and what the deep network beside it adds;
- where the two networks meet, and what one head looks like;
- where the user's last actions enter;
- which parts run once per request, and which ones run for every ad;
- how large the model is, and which part holds the most weights;
- after the deep dive on store purchases: what they change in the drawing.

### 4.1 Retrieval

**Ask:** How do you get from all active ads to a short list for one user? Cover the model, its training, and the search.

#### Reference for a deep dive

Apply the rules inside the search. Find the nearest ads with a two-tower model, and add a few other sources, because one model misses some good ads.

1. **The rules** (C1.6.1). They leave about 50,000 of the 5 million ads. Rules that rarely change, such as targeting, are stored with the ads and applied during the search. Rules that change at any moment, such as the budget and the limit on repeats, are checked on every request.
2. **The model** (C1.6.2.1, C1.6.2.2). The user tower runs per request. It reads the profile, the request and the mean of the ads clicked in this session. The ad tower runs in advance, on the ad, its content and its advertiser. Each gives 64 numbers, and the score is their dot product.
3. **The training** (C1.6.2.3):
   - Positives: clicks, about 300 million in 30 days. Conversions are 20 times rarer and come late.
   - Negatives per click: 255 from the batch, 500 random ads, and 8 hard ones.
   - The loss is InfoNCE with a temperature of 0.07. The logQ correction keeps popular ads from being pushed down too far, because they appear most often as negatives.
4. **The search** (C1.6.2.4). 5 million ads x 64 numbers are 1.28 GB, so the vectors fit in memory as they are. An index such as HNSW or IVF returns the 100 nearest allowed ads.
5. **Other sources** (C1.6.2.5), for a user with clicks (illustrative shares of the 100):

   | Two-tower | Ads clicked by similar users | High value in the user's categories | Popular | Similar content | Near the user |
   |---|---|---|---|---|---|
   | 60 | 15 | 10 | 5 | 5 | 5 |

6. **What retrieval cannot judge.** It learned from clicks, so it cannot tell which click leads to a purchase. So the high-value source adds ads with a high bid that the click-based sources miss, and the ranker decides (C1.6.2.5).
7. **What goes wrong** (C1.6.2.4). A new user tower searches the vectors of the old ad tower. The two do not match, and no error appears. So they ship together.

**Not in C1:** nothing.

### 4.2 The ranking model

**Ask:** Draw your ranking model on the board. Which outputs does it have, and why several?

#### Reference for a deep dive

Use one DCNv2 with one head per prediction. The heads share a body, so the many clicks help the rare conversions.

1. **The drawing** (C1.6.3.2; the sizes are assumed). It runs once per ad:

   ```
     user         ad         user x ad         context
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
                         |
          seven heads, one linear layer each:
            CTR                                        sigmoid
            POST_CLICK_CVR: day 1, days 2 to 7         sigmoid
            POST_IMPRESSION_CVR: day 1, days 2 to 7    sigmoid
            long look, hide (auxiliary)                sigmoid
   ```

   | Detail | A good answer |
   |---|---|
   | how an ID gets in | It picks one row of a learned table: 64 numbers for an ad, 12 for the hour. A rare or new ad reads a shared row (C1.4.3.1). |
   | how a count gets in | As one number, after a log and standardizing (C1.4.3.2). |
   | one cross layer | It mixes its input into 300 weighted sums, multiplies them entry by entry with x_0, and adds its input back. Each layer multiplies by x_0 once more, so 2 layers reach products of 3 features. |
   | the deep network | It learns the patterns that are not products. It starts wide, to find many of them, and narrows, to keep the useful ones. |
   | one head | One linear layer on the 428 numbers: 428 weights and 1 bias. A sigmoid turns its output into a probability. |
   | how often each part runs | Everything runs once per ad, so 100 times per request. In the upgrade (point 5) the user tower runs once, and the rest 100 times. |
   | the size | About 1.09 million weights outside the ID tables: 997,000 in the deep network, 91,000 in the cross layers and 3,000 in the heads. The ID tables are far larger: 5 million ads x 64 numbers are up to 320 million. |
   | store purchases | Two more heads on the same 428 numbers (2.5). |

2. **The heads** (C1.6.3.1, C1.6.3.2):

   | Head | It predicts | Served |
   |---|---|---|
   | CTR | a click, per impression | yes |
   | POST_CLICK_CVR: day 1, and days 2 to 7 | a conversion, per click | yes |
   | POST_IMPRESSION_CVR: day 1, and days 2 to 7 | a click and a conversion, per impression | yes |
   | long look, hide | the event, per impression | no: auxiliary |

   Seven heads, each one linear layer on the 428 numbers. Store purchases add two more (2.5).
3. **Why one body** (C1.6.3.1). There are 20 clicks for each conversion. Through the shared layers, the conversion heads also learn from the clicks.
4. **What production often does** (C1.6.3.5). It runs two focused models: one for CTR, and one for the conversion rates. Each keeps the other heads as auxiliary heads. The reason: heads that share layers can hurt each other, and a focused model is tuned for its own predictions only.
5. **The upgrade: the InterFormer ranker** (C1.6.4.1, C1.6.4.4). The first model reads no list of recent actions. The upgrade adds a user tower that reads four lists of 100 events: ad clicks, conversions, likes and views.
   - It runs once per request and gives one vector for all 100 ads. So a request costs 189 million multiply-adds in place of 109 million.
   - Its limit: it reads no ad, so the history is not weighted for each ad.
   - First test the mean of each list, which is cheap. Build the tower only if the loss falls.
6. **What goes wrong** (C1.8.2.2). A new head makes another one worse. So compare each head with a model that is trained for this head alone.

**Not in C1:** the two heads for store purchases. C1 has nine heads, with two for the order value.

### 4.3 Training the ranking model

**Ask:** How do you train it? Cover the rows, the loss of each output, and the balance between them.

#### Reference for a deep dive

Keep every click and few of the other rows. Give each head a cross-entropy on the rows where its label is final. Then balance the heads by the size of their gradients.

1. **The rows** (C1.5.4.1). Keep every click, and 1 of 99 rows without a click. So 20 million rows a day remain of 1 billion. A batch of 1,024 rows then holds about 512 clicks and 26 conversions, in place of 10 and 0.5.
2. **The loss of each head** (C1.6.3.3):

   | Head | Rows that count |
   |---|---|
   | CTR | every row |
   | POST_CLICK_CVR, day 1 | clicked, at least 1 day old |
   | POST_CLICK_CVR, days 2 to 7 | clicked, at least 7 days old |
   | POST_IMPRESSION_CVR, day 1 | every row at least 1 day old |
   | POST_IMPRESSION_CVR, days 2 to 7 | every row at least 7 days old |
   | long look, hide | every row |

   - Every head predicts a yes or a no, so every loss is a cross-entropy.
   - A row without a click counts 99 times for the heads that train on all rows, because 98 of 99 such rows were dropped. The CTR head is the exception: it gets its level back by a formula (4.4).
3. **The balance** (C1.6.3.3). Without it, the head with the largest gradient decides what the shared layers learn. MetaBalance scales each gradient toward the size of one served head, picked at random at each step. Then a grid search on held-out days sets one fixed weight per kind of head. In a focused model, the main head is the target.
4. **The rest** (C1.6.3.3). AdamW for the network, Adagrad for the rows of the ID tables, one pass over the data, and a new model every day.
5. **What to avoid** (C1.5.4.1, C1.6.3.3). Extra weight on the positives, and the focal loss. Both raise the predicted rates, and so the prices.
6. **What goes wrong.** Two conversion rates look fine alone, and the daily training used rows with an open window. The error is in the labels, so no weight between the heads repairs it (2.3).

**Not in C1:** nothing.

### 4.4 Calibration

**Ask:** Your predictions decide what advertisers pay. How do you make sure that a predicted rate is the real rate?

#### Reference for a deep dive

Undo the dropped rows, calibrate each head on live traffic, and compute eCVR from the calibrated heads. Then a watchdog corrects what still drifts.

1. **What an error costs** (C1.5.4.2). In the auction of 1.2, let E's eCVR be 1.5 times too high. E is then worth $0.0135, so it wins and pays $0.012 per impression. With its true rate, that is $80 per conversion against a bid of $60. And F loses an impression that it should win.
2. **Step 1: undo the dropped rows** (C1.5.4.1, C1.5.4.2). Only the CTR head needs the formula, w x p / (w x p + 1 - p) with w = 0.0101. An output of 0.647 becomes 1.82%. The other heads need no formula: their rows are all kept, or their loss already counts the dropped rows (4.3).
3. **Step 2: calibrate each head on live traffic** (C1.5.4.2).

   | Users | Calibrator | Learned from | Refit |
   |---|---|---|---|
   | opted in | a logistic regression per head: it reads the predicted rate, the surface and the segment | each prediction with its real click or conversion | every 30 minutes |
   | opted out | one factor per segment: actual / predicted, for example 1,000 / 800 = 1.25 | two totals per segment | every hour |

   - A surface is an app platform, such as the iOS app, the Android app or the web. A segment is the type of conversion, such as an app install or a web purchase.
   - Only final labels count: a click after minutes, a conversion after 1 day or 7 days.
4. **Then compute eCVR** (C1.2.3, C1.5.4.2). 2%, 6% and 0.1% give 0.11%. eCVR has no calibrator of its own, so a wrong eCVR can be traced to one head.
5. **Step 3: a watchdog for drift** (C1.5.4.2). For each surface and event, it compares predicted / actual. An event is a click, or a conversion of one segment.
   - Within 10% is normal. Between 10% and 20% off, it divides the prediction by the ratio. Further off, the correction is capped at 20%, and a person looks for the cause.
   - Why the cap: if half of the conversions stop arriving, the ratio reads 2.0. A full correction would halve every eCVR.
   - It also finds small errors that multiply. Two heads that are each 10% too high make the click path 21% too high.
6. **Why the calibrator reads the segment** (C1.5.4.2). Web purchases are predicted at 600 and observed at 480. App installs are predicted at 400 and observed at 520. The total is right, 1,000 of 1,000, and both segments are wrong.
7. **What the pacer repairs, and what not** (C1.7.3). An error on a whole campaign is gone within hours, because its bid moves. An error that differs between impressions stays: in C1's example, $18 per conversion in place of $14.
8. **With store purchases** (2.5). The two store heads get their own calibrators, because their labels come later and are incomplete. The division by the link rate comes after that.
9. **What goes wrong** (C1.5.4.2). The calibrators learn from rows whose window is still open. Late conversions count as zeros, and every rate comes out too low.

**Not in C1:** point 8.

### 4.5 The auction and the budget

**Ask:** You have the predictions. How do you pick the winner and its price? And how does a budget last the whole day?

#### Reference for a deep dive

The ad with the highest total value wins, and pays the value of the runner-up. The platform moves each campaign's bid during the day, so that the budget is spent evenly.

1. **The total value** (C1.7.1):

   ```
   total value = paced bid x eCVR + quality value + subsidy
   ```

   - The quality value is 0 for most ads. It is below 0 for the few ads that users often hide or report. The platform counts these events; no model predicts them.
   - The subsidy helps a whole group of ads, such as those of new advertisers.
   - Example: ad G is worth $0.020 and has a quality value of -$0.010. Ad H is worth $0.018 with none. H wins.
2. **The price** (C1.2.2). The winner pays the least amount that still wins. Its own bid only decides whether it wins. So one bid per campaign is enough, and nobody has to guess the bids of the others.
3. **Where the bid comes from** (C1.7.1). The advertiser gives only a budget. The platform takes a high amount per kind of conversion, such as $50, and multiplies it by a number between 0 and 1. At 0.4, the paced bid is $20.
4. **The pacer** (C1.7.3). Every few minutes, it compares the money spent with a plan that follows the traffic of the day.
   - At noon the plan says $400, and the campaign has spent $520. So the multiplier goes down, from 0.5 toward 0.38, by at most 10% per step.
   - A lower bid loses the expensive auctions first and keeps the cheap ones. In C1's example, that gives 2 impressions for the money that buys 1.2 when auctions are skipped at random.
5. **What the pacer cannot do** (C1.7.3). It moves all bids of a campaign together. So it cannot find the right people. That needs right predictions (4.4).
6. **What goes wrong** (C1.7.3). There is no pacer. In C1's example, a budget of $1,000 is gone at 13:36, and the campaign misses 60% of the day's traffic.

**Not in C1:** nothing.

## 5. Evaluation

**The core.** A complete answer says, in a few sentences:

- Offline, on later days, after a gap of 7 days, with closed windows and at the real rates: normalized entropy, AUC per user, and predicted / observed, for each head and for eCVR (5.1, C1.8.1).
- Retrieval apart, by Recall@100 (5.1, C1.8.2.1).
- Online: an A/B test over two whole weeks. Conversions and cost per conversion show the gain first. Revenue must not fall, and hides and retention must not get worse (5.2, C1.2.1).
- The two groups share the campaigns' budgets, so split the budgets as well. Otherwise the test counts money that one group took from the other (5.2, C1.8.3).

### 5.1 Offline

**Ask:** How do you show offline that a new ranking model is better than the current one?

#### Reference for a deep dive

Score both models on the same later rows, with complete labels. Judge the order and the level apart, because the level sets the price.

1. **The split** (C1.5.3.1). Train on days 1 to 21, leave out days 22 to 28, and test on days 29 to 35. Score on day 42, when the last window has closed. The gap copies serving: the newest click with a complete label is always 7 days old.
2. **The metrics** (C1.8.1), for each head and for eCVR:

   | Metric | What it judges |
   |---|---|
   | normalized entropy (NE): the log loss / the log loss of always predicting the average rate | the probabilities |
   | AUC per user | the order |
   | predicted / observed, per segment | the level |

   Example: a log loss of 0.0532 at a CTR of 1% is 0.0532 / 0.0560 = 0.95.
3. **Why NE, and not the log loss** (C1.8.1). Always predicting the average already gives 0.0560 for clicks, 0.1985 for conversions per click, and 0.0043 for conversions per impression. So the raw values of two heads cannot be compared.
4. **Reading them together** (C1.8.1). AUC the same and log loss better: the level improved. AUC better and log loss the same: the order improved, and the level got worse.
5. **By group:** new ads, new advertisers, each kind of conversion, and store purchases apart from online ones.
6. **Retrieval** (C1.8.2.1). Recall@100: the share of the clicked ads that retrieval returns among its 100, from the ads that were allowed at that time.
7. **What offline cannot show** (C1.8.1). Only past winners have labels. Prices and bids react to the new model only online. So the A/B test decides.
8. **What goes wrong** (C1.5.3.1). Rows are split at random. The model then trains on clicks from the test days, and the gain disappears online.

**Not in C1:** store purchases as a group.

### 5.2 Online

**Ask:** How do you test the new model online, and which numbers decide?

**Interviewer note.** If the candidate splits only the users, ask: "Both groups share the same advertisers. What does that do to your result?"

#### Reference for a deep dive

Split the users and also split every budget. Then read the advertisers' numbers first, because the budgets limit how much the revenue can rise during the test.

1. **The problem** (C1.8.3). Users are split 50/50, and a campaign has $100 a day. The new model wins more auctions, so its group spends $70 and the other $30. The test reads +133%. After the launch, the campaign still spends $100.
2. **Three designs** (C1.8.3):

   | Design | How | What it costs |
   |---|---|---|
   | split the budgets | each group gets its share of every budget, and its own pacer | half of a small budget is spent unevenly |
   | split by market | each country or region runs one model | few units, so only large changes show |
   | switch over time | the whole system alternates between the models, for example every few hours | effects carry over from one block to the next |

   Choose the first one, for most campaigns.
3. **What decides** (C1.2.1, C1.8.1):

   | For whom | Numbers | Rule |
   |---|---|---|
   | the advertisers | conversions delivered, cost per conversion, share of the budget spent | must get better |
   | the platform | revenue per user per day | must not fall |
   | the users | hides and reports per 1,000 ads, session length, D7 retention | must not get worse |
   | the system | p99 latency, cost per request | within the limits |

   On one day, the revenue is close to the sum of the budgets, whichever model runs. A better model buys more conversions with them. The advertisers then spend more later (C1.2.1).
4. **How long** (C1.8.1). Two whole weeks. The conversions of the last day are complete 7 days after the test ends, and the store purchases after 8.
5. **A bad sign** (C1.2.1). Revenue rises by 3%, and the cost per conversion by 20%. Then eCVR is probably too high, and advertisers overpay. Do not launch. Check predicted / observed per campaign first.
6. **What goes wrong.** The test ends, and the team reads the conversions on the same day. The new model learned from fresher data and shows more new ads, whose conversions are still missing. It looks worse than it is.

**Not in C1:** the complete labels after the test, and point 6.

## 6. Deployment

**The core.** A complete answer says, in a few sentences:

- Each part changes as fast as its data allows: counters and bids within minutes, retrieval every 6 to 12 hours, the ranker every day (6.1, C1.9.2).
- A new model goes from offline checks to shadow mode, to 1% of the traffic, to the A/B test, to everybody (6.2, C1.9.3).
- Once it is live, watch predicted / observed conversions per surface and event, the reported conversions per advertiser, and the features. Also watch the hides, the latency, and the spend against the plan (6.2, C1.9.1).
- The model, its calibration and its features go back together, within minutes (6.2, C1.9.3).

### 6.1 How often each part changes

**Ask:** Which parts of this system must change within minutes, and which can wait longer? Why?

#### Reference for a deep dive

Update each part as fast as its inputs change, and no faster than its labels arrive.

1. **The parts** (C1.9.2; the rhythms are assumed):

   | Part | How often | Why |
   |---|---|---|
   | counters and lists of actions | seconds to minutes | they carry what happened in the last hour |
   | the bid of each campaign | every few minutes | the spend must follow the plan |
   | the calibrators (4.4, step 2) | every 30 minutes; every hour for opted-out users | rates change between two trainings |
   | the ID tables of the ranker | for example every hour | new ads get a row of their own |
   | the two-tower model and its index | every 6 to 12 hours | clicks are complete within minutes |
   | the ranker | every day | the labels of day 1 are final after one day |
   | the store part | every day | the files come once a day (2.5) |

2. **What changes in the world** (C1.5.3.2). New ads change the inputs: train on newer data. A product goes out of season, so the same features now predict fewer conversions: train on newer data, and count recent rows more. A holiday raises all conversion rates: the calibrators follow, and the model needs no training.
3. **Training all the time** (C1.9.2). It can pay for CTR, because clicks come within minutes. For conversions it gains less, because their labels are late.
4. **What goes wrong** (C1.9.2). The new model starts with the calibrators of the old one (4.4, step 2). They were learned on other outputs, so every price is wrong.

**Not in C1:** the row for the store part.

### 6.2 Launch and watch

**Ask:** How do you launch a new ranking model, and what do you watch once it is live?

#### Reference for a deep dive

Launch in steps that each find another kind of error. After the launch, watch the labels as closely as the model, because a broken report looks like a bad ad.

1. **The steps** (C1.9.3):

   | Step | Traffic | What it finds |
   |---|---|---|
   | offline checks | none | a worse loss or a wrong level |
   | shadow mode: it scores live requests and serves nothing | none | features that differ from training; other winners and prices |
   | a small start | 1%, about an hour | crashes, slow answers |
   | the A/B test | 10% for a day, then half, for two weeks | what advertisers and users gain |
   | everybody | 100% | load |

2. **What to watch** (C1.9.1; the limits are illustrative):

   | Number | Alert when |
   |---|---|
   | predicted / observed eCVR per surface and event: the day-1 part after 1 day, the whole after 7 | outside 0.8 to 1.2, where the correction is capped (4.4) |
   | conversions per click, per advertiser | half of the same weekday last week |
   | the share of rows in which each feature is present | it falls by 2 points |
   | hides and reports per 1,000 ads | 10% above last week |
   | spend against the plan | many campaigns off in the same direction |
   | p99 latency of the ranker | over 100ms |

3. **One failure, step by step.** An advertiser changes its website, and its conversion reports stop at noon.
   - The clicks go on, so its rows look like clicks without a purchase. After a day they are zeros in the day-1 label.
   - The next model scores its ads lower, and they lose auctions. Its budget stays unspent.
   - The alert on conversions per click fires on the same day. The fix: treat this advertiser's conversion labels as missing from noon on, until the reports are back. A missing file from a store is the same case (2.5).
4. **The way back** (C1.9.3). A switch sends the traffic to the last version, in about 2 minutes. The model, its calibrators and its feature definitions switch together.
5. **A slow ranker** (C1.6.3.4). When it does not answer in time, the auction uses the paced bid x the smoothed conversion rate of the ad.
6. **What goes wrong.** The team watches the revenue only. Other ads win the auctions that this advertiser loses, so the revenue stays about the same for days.

**Not in C1:** the failure in point 3, and the limits of the alerts.

## References

None yet. The collaborator's research goes here, as in Q01.

## Topics cited

Every topic that a core or a reference cites, with its title on the page.

| Topic | Title |
|---|---|
| C1.2.1 | Business objectives |
| C1.2.2 | Ad auction |
| C1.2.3 | Model objective |
| C1.2.4 | Scale |
| C1.2.5 | Latency budget and stages |
| C1.2.6 | Other constraints |
| C1.3.1 | Impression logs and the collection window |
| C1.3.2 | Labels and the heads they train |
| C1.4.1 | Feature groups |
| C1.4.2 | Keeping serving features real-time |
| C1.4.3.1 | Feature engineering by type: Categorical features: one-hot and embeddings |
| C1.4.3.2 | Feature engineering by type: Numeric features: scaling, buckets and missing values |
| C1.4.3.3 | Feature engineering by type: Text, image, video and audio: pretrained encoders |
| C1.5.1.1 | Labels: missing and late: Biases in logged data and exploration |
| C1.5.1.2 | Labels: missing and late: Sample selection bias and CTCVR |
| C1.5.1.3 | Labels: missing and late: Delayed conversions |
| C1.5.2.1 | Features: new users and ads, and skew: Cold start |
| C1.5.2.2 | Features: new users and ads, and skew: Training-serving consistency |
| C1.5.3.1 | Time: later days and drift: Data leakage |
| C1.5.3.2 | Time: later days and drift: Drift |
| C1.5.4.1 | Probabilities: downsampling and calibration: Imbalanced labels: negative downsampling |
| C1.5.4.2 | Probabilities: downsampling and calibration: Calibration |
| C1.6.1 | Eligibility rules |
| C1.6.2.1 | Two-tower retrieval: Overview |
| C1.6.2.2 | Two-tower retrieval: Architecture |
| C1.6.2.3 | Two-tower retrieval: Training |
| C1.6.2.4 | Two-tower retrieval: Inference |
| C1.6.2.5 | Two-tower retrieval: Additional retrieval sources |
| C1.6.3.1 | The DCNv2 ranker: Overview |
| C1.6.3.2 | The DCNv2 ranker: Architecture |
| C1.6.3.3 | The DCNv2 ranker: Training |
| C1.6.3.4 | The DCNv2 ranker: Inference |
| C1.6.3.5 | The DCNv2 ranker: Focused models in production |
| C1.6.4.1 | The InterFormer ranker: Overview |
| C1.6.4.4 | The InterFormer ranker: Inference |
| C1.6.5 | Trade-offs across stages |
| C1.7.1 | Ranking and pricing |
| C1.7.2 | Value optimization and the value multiplier |
| C1.7.3 | Budget pacing |
| C1.7.4 | Ad load |
| C1.8.1 | Offline and online metrics |
| C1.8.2.1 | Evaluating each model: Two-tower retrieval |
| C1.8.2.2 | Evaluating each model: The DCNv2 ranker |
| C1.8.3 | A/B tests with shared budgets |
| C1.9.1 | Monitoring |
| C1.9.2 | Offline retraining and online learning |
| C1.9.3 | Staged rollout and rollback |
