# Section C preferences: the reader's own frame

The reader prepares the Section C system designs (C1 to C3) with a frame of their own. This file logs each
preference: the rule, the reason, the corrections made to the reader's version, and the pages it is
applied to. Read it before editing any Section C page.

On 2026-12-27 the section letters were swapped: A1-A9 (the recommender) became B1-B9, and B1 and B2 (the ML
fundamentals) became A1 and A2. Only the letter changed: old A5.4.2 is now B5.4.2, and old B1.6 is now A1.6.
Entries dated before that day use the old letters. P39, and what the table says about P39, use the new ones.

How to apply a preference:

- Apply it to C1 first. Apply it to C2 and C3 only when the reader asks. (On 2026-12-13 the
  collaborator asked for C1's whole frame on C2 to C4: "including how things are rolled out, how to group
  things to make it easier to understand, how to separate 'what should lay out' vs what's explanation,
  etc. just make the rest similar with C1". So P2 to P6 were applied to them that day. On 2026-12-27 the
  reader asked again, for everything decided on C1 since then: P39.)
- Follow the frame, not every word of it. Where the reader's version is wrong or incomplete, the page
  follows what is correct, and the "Corrections" list below says what changed and why. The reader asked
  for this list, so that they know what they had wrong or missed.
- Every other rule still holds: LEARNING-DESIGN.md (R1 to R10 and section 7), GUIDE.md, the
  "general practice, not yet in core" marking, and plain ASCII.

Topic numbers in a dated note are those of its date; `tree-moves.md` maps them to the current numbers.
The names in a dated note are those of its date too. The notes before P24 (2026-12-24) write pCTR, pCVR
and pConv, and "click head", "CVR head" and "conv head". The pages now write CTR, POST_CLICK_CVR and
POST_IMPRESSION_CVR, for the predictions and for their heads.

**Change, 2026-12-13: C4 merged into C1.** The collaborator found C1 and C4 "very similar" and approved
merging them: C4's own topics, its two figures and every fact C1 lacked moved into C1, and C1's root
states C4's prompt as a narrower wording. The notes below that name C4 record what was done before the
merge; `tree-moves.md` maps each C4 topic to its place in C1.

| # | Preference | Set | Applied to | Pending |
|---|---|---|---|---|
| P1 | The baseline is two-tower + DCNv2, with no simpler ladder; since 2026-12-19 C1's upgrade splits the ranker into an InterFormer-style user tower and a DCNv2 mixed tower | 2026-12-12, 2026-12-19 | C1, C2, C3 (the InterFormer ranker is the upgrade on C2 and C3 since 2026-12-27, P39) | - |
| P2 | The facts are grouped in the reader's order; they sit in the Scale topic, not the root | 2026-12-12, 2026-12-13 | C1, C2, C3 | - |
| P3 | Problem navigation follows the reader's frame (six topics); since 2026-12-13 it says what, not how, and keeps what to lay out apart from the explanations | 2026-12-12, 2026-12-13 | C1, C2, C3 | - |
| P4 | Data, labels and features follow the reader's six-part frame; since a later change the same day, in two branches (Training data and labels, then Features) | 2026-12-13 | C1, C2, C3 | - |
| P5 | One word for what the advertiser sets: the bid, with its unit; CPC, target CPA and CPM appear only in one names note | 2026-12-13; changed by P21 on 2026-12-23 | C1 | - (C2 and C3 have no advertisers) |
| P6 | Every topic keeps what to lay out apart from the explanations: a framed box, then closed Why, Terms and Follow-ups blocks | 2026-12-13 | C1, C2, C3 | - |
| P7 | No long paragraph: a paragraph of several points becomes a lead sentence and bold-lead bullets, with no content lost | 2026-12-14 | C1; C2 and C3 on 2026-12-27 (P39) | - |
| P8 | A modeling topic follows the reader's model frame (overview, architecture, training, inference, evaluation), in numbered parts that each keep P6's two layers | 2026-12-15 | C1 (C1.5.1, C1.5.2; C1.6.3 on 2026-12-19); C2 (C2.6.2 to C2.6.4) and C3 (C3.7.2 to C3.7.4) on 2026-12-27 (P39) | - |
| P9 | The branches follow the request path, and Evaluation and deployment is the last branch before the summary | 2026-12-16 | C1; C2 and C3 on 2026-12-27 (P39) | - |
| P10 | Training data and labels has three topics: the logs, the labels, then the typical challenges and their fixes, one part per problem | 2026-12-16; changed by P11 on 2026-12-17 | C1; C2 and C3 on 2026-12-27 (P39) | - |
| P11 | The data challenges are their own branch after Features, in four topics that follow the parts of a training row (labels, features, time, probabilities), with cold start, training-serving consistency and drift among them | 2026-12-17 | C1; C2 (C2.5) and C3 (C3.6) on 2026-12-27 (P39) | - |
| P12 | The feature groups follow the reader's six-group template (user, item, interaction, context and time, social graph, other models), with a column for opted-out users | 2026-12-17 | C1 (C1.4.1); C2 (C2.4.1) and C3 (C3.5.1) on 2026-12-27 (P39) | - |
| P13 | The Features branch lists the features first, then says how they are computed and prepared: groups, counters, then feature engineering by type as one topic with three parts | 2026-12-17 | C1 (C1.4); C2 (C2.4) and C3 (C3.5) on 2026-12-27 (P39) | - |
| P14 | A long Why block is organized for memory: one section per numbered part of the box, its items in the order of the box's table, and What goes wrong in the same order | 2026-12-17 | C1 (C1.4.1, C1.4.2); C2 and C3 on 2026-12-27 (P39) | other C1 Why blocks, when the reader asks |
| P15 | The eligibility rules are their own topic, the first of the models branch (Rules and models), because they run first on the request path | 2026-12-22 | C1 (C1.6.1); C2 (C2.6.1) and C3 (C3.7.1) on 2026-12-27 (P39) | - |
| P16 | Evaluation and Deployment are two branches. Each model's evaluation is a part of C1.8.2, not a part of its model topic, and Deployment has three topics: monitoring (model, system, user negative feedback, business), offline retraining and online learning, staged rollout and rollback | 2026-12-22 | C1 (C1.8, C1.9); C2 (C2.8, C2.9) and C3 (C3.8, C3.9) on 2026-12-27 (P39) | - |
| P17 | Value optimization beside conversion optimization: the value head predicts a multiplier and not dollars, conversions and value are split into a day-1 leg and a days 2-7 leg, the auction reads a paced bid, and one tree gives each ad a total value with a quality value and a subsidy; the ranker has seven masked heads on one body, and each mask goes by the head's label, never by the ad's goal. New material is integrated into the topics that exist, with no new topic or part | 2026-12-22, 2026-12-23; changed by P21 on 2026-12-23 and by P23 on 2026-12-24 | C1 (C1.2.1, C1.2.2, C1.3.1, C1.3.2, C1.4.1, C1.5.1.3, C1.6.3, C1.6.4, C1.7.1 to C1.7.4, C1.8.1, C1.8.2.2) | none: C2 and C3 have no order values |
| P18 | The choice between the design and one alternative reads as Pros, then Cons, each a numbered list with bold leads, then a "So:" that says when to switch; not a two-column table | 2026-12-23 | C1 (C1.6.3.1); C2 (C2.6.3.1) and C3 (C3.7.3.1) on 2026-12-27 (P39) | - |
| P19 | A comparison of several models reads as a chain: each model has How, Pros and Cons, and each con names the later model that fixes it; a table sums up the chain (Model, Fixes from the model before, Leaves open); where two models fix two different cons, they are two branches, closed by "Why X over Y here" | 2026-12-23 | C1 (C1.6.3.1); as one short table, C2 (C2.6.3.1) and C3 (C3.7.3.1) on 2026-12-27 (P39) | - |
| P20 | The quality value and the subsidy are side terms: the page gives their purpose and what usually happens, never how they are computed. The quality value is how good the ad is for the user (0 for most ads, below 0 for a few bad ones); the subsidy boosts a category of ads, never one advertiser, and can be below 0; one example each shows the ad with the highest value per impression losing | 2026-12-23; changed by P38 on 2026-12-27 | C1 (C1.2.2, C1.7.1, C1.7.3, C1.7.4) | none: C2 and C3 have no auction |
| P21 | Campaigns set only a daily budget and a bid strategy, highest volume or highest value, and the platform sets the bid: paced bid = max bid x pacing multiplier. A value campaign's max bid is its average order value / a tiny return R; a volume campaign's comes from a table; the pacer sets the level; the return and the cost per conversion show up later, as metrics. Bids that advertisers set, billing per click, click and reach campaigns, and goals for the cost or the return are left out | 2026-12-23 | C1 (every branch; mostly C1.2.1, C1.2.3, C1.5.4.2 and C1.7.1 to C1.7.3), mock Q01 | none: C2 and C3 have no auction |
| P22 | Calibration is a chain of three steps on a network output trained with log loss on downsampled rows: a training correction that undoes the downsampling (every training run), a bucket layer with one capped multiplier per bucket of predictions (every model version), then a segment correction that serving learns from the live logs per surface x event x model, with a logistic regression curve for opted-in users and one multiplier for opted-out users. Each step multiplies the output of the step before it, is learned on that output, and is faster, more local and more specific. The five causes, Platt against isotonic and the reliability-diagram part are dropped | 2026-12-23; changed by P23 on 2026-12-24; replaced by P41 on 2026-12-29 on C1 and in mock/ | C1 (C1.5.4.2; its words in C1.3.1, C1.5.3, C1.5.4, C1.6.3, C1.6.4, C1.8, C1.9), mock Q01; steps 1 and 2 on C2 (C2.5.4.2) and C3 (C3.6.4.2) on 2026-12-27 (P39) | none: step 3 and value calibration belong to the ads design |
| P23 | The conversion path has three kinds of heads: CTR = P(click given an impression), CVR = P(conversion given a click) and conv = P(conversion given an impression), which also counts a conversion with no click (view-through). A row has three labels (click, conv, conv after click), the CTR and conv heads train on every row, and the CVR head on the clicked rows. The auction reads eCVR, the estimated conversion rate of one impression: a 50/50 blend of the CVR head with conv / CTR, times CTR, then mixed with conv by alpha. The value of an ad is paced bid x eCVR, calibration runs on eCVR, and value campaigns get one more correction, value calibration | 2026-12-24; the names changed by P24 the same day; the blend, the conversions with no click and the label of row d changed by P36 on 2026-12-25; the calibration of eCVR and value calibration changed by P41 on 2026-12-29 | C1 (C1.2.1 to C1.2.4, C1.3.1, C1.3.2, C1.5.1.2, C1.5.1.3, C1.5.4.1, C1.5.4.2, C1.6.3, C1.6.4, C1.7.1 to C1.7.3, C1.8.1, C1.8.2.2, C1.8.2.3, C1.9.1, C1.10), mock Q01 | none: C2 and C3 have no advertisers and no auction |
| P24 | One name for each of the three predictions on the conversion path, and for its head: CTR = P(click given an impression), POST_CLICK_CVR = P(conversion given a click) and POST_IMPRESSION_CVR = P(conversion given an impression). The pages no longer write pCTR, pCVR or pConv, nor click head, CVR head or conv head. eCVR keeps its name. CTR and CVR also stay the names of the observed rates, so a sentence that could mean either one says "the predicted CTR" | 2026-12-24 | C1 (every topic that names a head or its output, five figures, nine link reasons), one sentence of C2.2.3, mock Q01 and Morgan's example probe | none in Section C: C2 and C3 keep "the click head" for their own click task. Section A (A1, A8), the overview and core keep pCTR and pCVR: the reader did not ask for them |
| P25 | The task weights part says what production does, then what this design does. Production trains two models: a rate model (the CTR head and the conversion heads) with one fixed task weight per head from a grid search on held-out data, and a value model with MetaBalance toward its main head. This design keeps nine heads in one model: MetaBalance on all nine, with a served head picked at random as the target, then a grid search of a fixed scale around that result. The part gives no survey of weighting methods | 2026-12-24; changed by P37 and P38 on 2026-12-27 | C1 (C1.6.3.3 parts c and e; one sentence each in C1.2.3, C1.5.4.1, C1.6.3.1 and C1.6.3.4, two in C1.8.2.2, one link reason), mock Q01; C2 (C2.6.3.3) and C3 (C3.7.3.3) on 2026-12-27 (P39), with no sentence on production | - |
| P26 | On C1 the DCNv2 ranker is a baseline that reads no sequence feature, and the InterFormer ranker is the upgrade that adds the sequence features. C1 gives one full solution for sequence features, the InterFormer ranker, and one simple method to compare it with, the mean of the tokens. TransAct, PinnerFormer, SIM and the other papers' methods are not discussed. Section A gets only what core holds | 2026-12-24 | C1 (C1.4.3.4 cut to the list and the mean; C1.6 and its question; C1.6.2.2, C1.6.3.1, C1.6.3.2, C1.6.4.1 to C1.6.4.4, C1.8.2.3; one row each in C1.4.3, C1.5.3.2 and C1.9.2; C1.10; four links); C2 and C3 on 2026-12-27 (P39) | Section A was not edited: A3.6 and A5.8.4 already teach what core holds |
| P27 | No model reads the campaign's bid strategy as a feature: the auction reads it, and as an input the model would learn which users each strategy's auctions won. The advertiser's average order value, which the value label and the max bid use, is smoothed toward its category's average in its market with k = 50 pseudo-orders, in place of dropping an advertiser's rows from the value label until it has 50 orders | 2026-12-24 | C1 (C1.3.2, C1.4.1, C1.5.2.1, C1.6.2.1, C1.7.2; two new links and one link reason), mock Q01 (answers 3.1 and 3.4) | none: C2 and C3 have no campaigns and no order values |
| P28 | The InterFormer ranker's pooling block is named the summarizer. Its method keeps the name attention pooling, and it is PMA (pooling by multihead attention), shown in full: learned seeds as the queries, W_q, W_k, W_v, W_o, 4 heads. It pools each of the four lists into its own 32 rows, so 4 x 32 = 128 summary rows join the 32 user rows | 2026-12-24 | C1 (C1.6.4 and its four parts, C1.8.2.3, one link reason); C2 (C2.6.4.2) and C3 (C3.7.4.2) on 2026-12-27 (P39) | - |
| P29 | The InterFormer ranker's optional transformer layers run within each list: an event reads the other events of its own list, never those of the other three. One layer is then about 89 million multiply-adds, against 120 million for the 400 events together | 2026-12-24 | C1 (C1.6.4 and its parts 1, 2 and 4, C1.8.2.3); C2 (C2.6.4.2) and C3 (C3.7.4.2) on 2026-12-27 (P39) | - |
| P30 | C1.7.3 opens its lay-out with the intuition of pacing from the campaign's side: it takes part in every auction, at a level that spends its daily budget by tonight, wins where its ad fits the user best and the price is low enough, and bids a bit lower when it spends too fast and a bit higher when too slow | 2026-12-24 | C1 (C1.7.3) | none |
| P31 | C1.7.1 opens its lay-out with the steps of one request, from the refresh to the price; its example of the two bid strategies gains a third ad, X, that converts more often but has small orders, so m changes the winner, and the example shows the price | 2026-12-24 | C1 (C1.7.1) | none |
| P32 | C1.6.4.2 writes the PFFN's weight generator in the most familiar form, as the paper's appendix does: one linear transform, W_PFFN = X_sum W, and the PFFN as W_PFFN e, a linear layer whose matrix comes from the user; no sum of outer products and no other reading; it states that W_PFFN has rank at most 8 | 2026-12-24 | C1 (C1.6.4.2) | none |
| P33 | C1.6.4.2's Why has no section "DHEN in place of DCNv2" and no section "How it relates to the InterFormer paper"; the traces of both go with them (the summary entries, the Source clauses, the DHEN term, the core A5.7 citation) | 2026-12-24 | C1 (C1.6.4.2) | none |
| P34 | C1.6.4.2's PFFN is a small MLP, 128 -> 64 -> 128 with ReLU, and its two matrices and two biases come from a weight generator MLP with a bottleneck of 256, whose long output vector is cut and reshaped; replaces P32's single linear transform | 2026-12-24 | C1 (C1.6.4.1-C1.6.4.4, C1.8.2.3); C2 (C2.6.4.2) and C3 (C3.7.4.2) on 2026-12-27 (P39) | - |
| P35 | the value multiplier heads are scored by normalized RMSE, the head's RMSE over the RMSE of always predicting 1.0 (every order at the advertiser's average, which a model that knows nothing about the user predicts), as the probability heads are scored by NE, the log loss over the log loss of always predicting the average rate | 2026-12-25 | C1 (C1.8.1, C1.8.2.2, C1.8.2.3, C1.9.1, C1.9.3) | none |
| P36 | The three kinds of heads predict the conversions after a click. The eCVR of each leg = alpha x CTR x POST_CLICK_CVR + (1 - alpha) x POST_IMPRESSION_CVR: the click path and the direct path, blended to make eCVR more stable, because each path has a strength (click path: more training signal, a rare event split into two more common ones; direct path: no sample selection bias, no compounding error) and a weakness (click path: sample selection bias, errors that multiply; direct path: very sparse labels, so noisier). A row with a conversion and no click is masked in the POST_IMPRESSION_CVR loss. The material does not talk about conversions with no click. Replaces P23's nested blend and its view-through conversions | 2026-12-25 | C1 (C1.2.1, C1.2.2, C1.2.4, C1.3.1, C1.3.2, C1.5.1.2, C1.5.1.3, C1.5.4.1, C1.5.4.2, C1.6.3.1 to C1.6.3.4, C1.6.4.1, C1.7.1, C1.7.2, C1.8.1, C1.8.2.2, C1.9.1), mock Q01 | none: C2 and C3 have no advertisers and no auction |
| P37 | Production's focused models are a topic of their own, C1.6.5, beside the design's one model: a CTR model, a CVR model (POST_CLICK_CVR and POST_IMPRESSION_CVR) and a value model, each multi-task, with main heads that are served and calibrated and auxiliary heads that are trained and never served; the seesaw as the reason; eCVR reads CTR from the CTR model and both kinds of CVR from the CVR model; MetaBalance toward each model's main head. Elsewhere only contradicting lines change. Replaces P25's two production models | 2026-12-27 | C1 (C1.6.5 new; C1.6 intro, C1.6.3.1, C1.6.3.3; Trade-offs across stages renumbered C1.6.6), mock Q01; one sentence each on C2 (C2.6.3.1) and C3 (C3.7.3.1) on 2026-12-27 (P39) | none: C2 and C3 keep one model, and have no topic on focused models |
| P38 | The long-dwell and hide heads stay as auxiliary heads that help the main heads predict better: never served, never calibrated, no launch gate. The quality value is computed from the ad's real hides and reports, not from predictions; the page drops every sentence on the heads feeding it, and the heads get a short mention only. Revises P20 | 2026-12-27 | C1 (C1.2.3, C1.5.4.2, C1.6, C1.6.3.1 to C1.6.3.4, C1.7, C1.7.1, C1.7.4, C1.8.2.2, C1.10), mock Q01; the hide as an auxiliary head on C2 (C2.6.3) and C3 (C3.7.3) on 2026-12-27 (P39) | none: C2 and C3 have no quality value |
| P39 | C2 and C3 follow C1's frame and the design decisions that are not about ads, each with its own problem, facts and numbers: the branches in C1's order, the DCNv2 ranker with no sequence feature, the InterFormer ranker as the upgrade in place of Wukong, MetaBalance and a grid search, calibration in two steps, the hide as an auxiliary head, no survey of papers | 2026-12-27 | C2, C3 (every branch) | - |
| P40 | Training-serving consistency has two ways to get a training value, and one rule for preprocessing. Skew has one cause: training computes a value a second time. A value that serving logged is never computed again. A value that was not logged is recomputed as of the impression's time (on C2 and C3, the request's time), with the code that serving runs, from the events that had arrived by then. The log holds raw values, and the constants ship with the model | 2026-12-28 | C1 (C1.5.2.2 rewritten; C1.4.2; the parts table of C1.5.2; two lines of C1.3.1), C2 (C2.5.2.2 rewritten; C2.4.2; the parts table of C2.5.2), C3 (C3.6.2.2 rewritten; C3.5.2; the parts table of C3.6.2; two lines of C3.4.1), mock Q02 to Q05 | - |
| P41 | Calibration has three steps, and the value multiplier takes the same ones. Step 1 undoes the negative downsampling or the class weight, with no derivation in the calibration topic. Step 2 calibrates each head on live traffic: opted-in users get a logistic calibrator on the predicted p, the surface and the segment, refit every 30 minutes; opted-out users get actual / predicted per segment, refit every hour. eCVR is then computed from the calibrated heads and is not calibrated itself. Step 3 is a watchdog on predicted / actual per surface and event: 10% off is normal, and its correction is capped at 20%. A surface is an app platform, and a segment is a type of conversion. Replaces P22, and the calibration of eCVR in P23 | 2026-12-29 | C1 (C1.5.4.2 rewritten; its words in C1.2.3, C1.3.1, C1.5.1.2, C1.5.2.1, C1.5.4, C1.6.3 to C1.6.5, C1.7.1, C1.7.3, C1.8 to C1.10), mock Q01 and Q05 | C2 and C3, when the reader asks: they keep the two steps of P39 |

---

## P1. The baseline is two-tower + DCNv2, with no simpler ladder

**Rule.** The first models are a two-tower model for retrieval and DCNv2 for ranking. No popularity
list, rule, smoothed-rate score or logistic regression step comes before them. The upgrade after launch
replaces DCNv2 with Wukong or InterFormer, one part at a time, and each upgrade ships only if it wins an
A/B test.

**Why.** The reader said (translated): "I don't need a simpler baseline; my baseline is TTNN and
DCNv2, and the upgrade is to replace DCNv2 with Wukong or InterFormer."

**Where it lives on a page.** There is no Baseline branch (LEARNING-DESIGN.md section 7, "No Baseline
branch"). The models are named at the opening of Modeling. Since 2026-12-13 the stages topic of Problem
navigation names the stages only, on every page (see the change under P3).
The upgrade path is the Modeling topic "Upgrading the ranker to Wukong"; on C1, since 2026-12-19, a
user tower and a mixed tower, titled "The InterFormer ranker" since 2026-12-20 (see the changes below).
A definition that an old ladder topic held, such as the smoothed CTR, moved to the first topic that
uses it.

**Corrections.** None to the preference. One consequence is stated on the pages: with DCNv2 as the first
model, a bad result has two suspects, the model and the pipeline. So the pipeline is checked directly
(an offline score far above expectation points to leakage; good offline with poor online points to
training-serving skew).

**Change, 2026-12-19: on C1 the upgrade adds a user model and keeps DCNv2 (the collaborator).** The
collaborator asked to "replace C1.6.3 Wukong realted stuff" with an InterFormer-style design. So C1's
upgrade no longer replaces DCNv2: a user model reads four lists of the user's events, steered by the
user's other features, and gives one user embedding per request, which a DCNv2 with 8 cross layers
crosses with each ad. The baseline of this rule is unchanged. C2 and C3 keep Wukong until the reader
asks. The details are under P8 (addition of 2026-12-19).

**Change, later on 2026-12-19: a user tower and a mixed tower (the collaborator).** The collaborator
named the two parts of C1's upgrade. The user tower is the user model above. The mixed tower is the
DCNv2 that crosses its embedding with each ad's item and interaction features. Both are now taught in
full. The details are under P8 (second addition of 2026-12-19).

**Applied.** C1 on 2026-12-12 (commit ee383ca). The collaborator removed the Baseline branch from all
four pages the same day (90554e9 for C1, b820ae6 for C2 to C4).

---

## P2. The root's facts table is grouped in the reader's order

**Rule.** The table "The scene, with assumed numbers" in C?.1 has three columns: Group, Fact and Assumed
value. The group name is written on the first row of its group only. The groups come in this order:

1. Items: active count, new per day.
2. Users: total or monthly active (MAU), daily active (DAU).
3. Requests: requests per user per day, items per request, and the ad load (or the page's counterpart)
   as its own row.
4. Interactions: the rates of the events the page predicts.
5. The goal: what the customer pays for, or what the platform maximizes.
6. Latency budget, with its percentile.

A group with no fact on the page is left out, not filled with a guess. A new assumed value also goes into
the matching clarifying question, so the two places agree.

**Corrections to the reader's template.**

- The template lists likes, shares, comments and gifts as interactions. Keep only the events the page's
  system predicts. Gifts belong to live streaming. For ads, the events are clicks and conversions.
- The template lists dwell time as something advertisers pay for. In core, advertisers pay per
  impression, per click or per conversion. Dwell time is not a billed event.
- "Conversion rate" is not what an advertiser pays for. The advertiser pays for a conversion; the rate
  belongs to Interactions.

**Applied.** C1 on 2026-12-12 (commit ec057fe; MAU 100 million was added as a new assumption, in the
table and in the clarifying question).

**Change, 2026-12-13: the root table merged into Scale (C1).** The reader saw that the root's table
repeated the Scale topic's questions, and asked to merge them. Each topic of Problem navigation already
opens with Question, Assumed answer and What changes, so the root table was a second copy. On C1:

- The Scale topic's table has one row per fact, in the groups above (Items, Users, Requests,
  Interactions), each with its question and what changes if the answer differs.
- The goal row is in Business objectives, and the latency row in Latency budget and stages. Both topics
  already held them.
- The root keeps the prompt, the five words, the job in one sentence and the time plan.

Applied to C2 to C4 together with P3 on 2026-12-13, at the collaborator's request.

---

## P3. Problem navigation follows the reader's five-part frame

**The reader's frame, as given.**

1. Business objectives. 1.1 Primary, such as revenue. 1.2 Secondary, such as user engagement: click,
   dwell time. 1.3 Guardrail, such as operational cost, DAU, churn rate, user negative feedback. Also
   find a place for what advertisers pay for.
2. What the model optimizes for: click-through rate, CVR, dwell time; multi-task vs single-task.
3. Scale: active ads and new ads per day; DAU; requests per user, items per request, ad load; the
   interactions, such as prior CTR and CVR.
4. Latency at p99, such as 300ms.
5. Others: whether diversity, freshness and fairness matter for ads ranking; cold start; data
   constraints, such as users who opt out of personalization.

**Rule.** Problem navigation has six topics, in this order, with these names (R9: titles are names). The
reader's five parts map to them; the auction is the one topic the reader's frame did not name:

| Topic | Name | Holds |
|---|---|---|
| C?.2.1 | Business objectives | the goal tiers (primary, secondary, guardrail) with one metric each, and what the customer pays for |
| C?.2.2 | Model objective | what the model optimizes for: the candidate targets (CTR, CVR, dwell time, negative feedback), one task or several, and that the predictions must be calibrated. Since 2026-12-13 on C1: no loss and no network (see the change below) |
| C?.2.3 | Ad auction (C1); on another page, the step that turns predictions into the final score | the ranking score (eCPM), the price rule and why it was chosen |
| C?.2.4 | Scale | one question per fact, in the groups of P2; traffic and data step by step; label counts |
| C?.2.5 | Latency budget and stages | the budget and its percentile, the stages that the budget and the candidate counts force, the time split. Since 2026-12-13 on C1: the stages in plain words, with no model names |
| C?.2.6 | Other constraints | diversity, freshness and fairness; cold start; data limits; hard rules |

Each topic opens its content with the questions to ask: Question, Assumed answer, What changes if the
answer differs. The old single table of clarifying questions is split, so each question sits in the topic
it decides. Later branches cite the topic that holds what they use (for example, the stages are cited as
the latency topic). On C1 since 2026-12-13, the questions and answers sit in each topic's "What to lay
out" box, what changes if an answer differs sits in its Why block, and log loss and AUC are cited as the
data split (C1.3.9).

**The reader's clarification (2026-12-12).** "Model objective" means only what the model optimizes for, such
as CTR, CVR or dwell time. The auction strategy, such as choosing the second price, goes in its own place.
So C1.2.2 holds the targets, the loss and the number of tasks (the loss moved out on 2026-12-13; see the
change below), and C1.2.3 Ad auction holds the eCPM
ranking, the three-ad example, the second price and the first-price comparison. C1.6.1 (then C1.7.1) keeps
only the rules for several slots (GSP, VCG). The auction stays in Problem navigation because earlier-placed topics
use it: the stages topic, and calibration in the data branch.

**Corrections to the reader's frame (C1, ads).**

- **1.1 Primary: revenue is right.** It is measured as revenue per user per day, so two A/B arms of
  different sizes compare. Revenue alone is not enough as a goal: a higher ad load, or ads that users
  hide, raise revenue within a test while users leave over months. That is why the guardrails exist.
- **1.2 Secondary: user engagement is in the wrong tier for an ad system.** An ad click is the billed
  event, so it counts in revenue; CTR and CVR are secondary only as diagnostics that explain a revenue
  change. Time in the app is a guardrail, because each ad takes an organic item's slot: the ad system can
  only lose engagement. The missing secondary goal is advertiser value: cost per conversion against the
  target, share of budget spent, conversions per dollar. (In an organic feed, such as C2, engagement is
  the primary goal, and the reader's 1.2 fits there.)
- **1.3 Guardrails: right, with additions.** Operational cost is the serving cost per request. Churn is
  read in a two-week test as D7 retention. Added: session length, and p99 latency as the system
  guardrail. User negative feedback is ad hides and reports per 1,000 ad impressions.
- **What advertisers pay for** goes at the end of Business objectives, because it defines revenue (price
  per billed event times billed events), and it decides what the model must predict, which is the next
  topic.
- **"What advertisers pay for" mixes two things (found 2026-12-13).** Keep the advertiser's goal (clicks,
  conversions, reach) apart from the billed event (impression, click, conversion). A target-CPA advertiser
  wants conversions, but the platform bids for it per impression and charges per impression, so it pays
  for impressions that do not convert. The billed event decides who loses money on a wrong prediction:
  the advertiser when billed per impression (an overestimated pCVR makes each conversion cost more than
  the target), the platform when billed per click. Taking part in an auction costs
  nothing; only the winner pays, and only for its billed event. A row for conversions billed per
  conversion was removed on 2026-12-13 at the reader's request, because that billing is less common;
  the table keeps per click (CPC), target CPA billed per impression, and reach (CPM).
- **2. Dwell time is not a model target for ads.** It is not billed, so it does not enter eCPM; it can
  enter only through a user-value head, which C1 leaves out. Single task or multi-task is decided by the
  bid mix: click bids need pCTR alone; conversion bids need pCTR and pCVR, as two heads on one network.
  Missing from the frame: the price uses pCTR as a number (second price), so the predictions must be
  calibrated, which is why log loss and not AUC alone approves a model. (Since 2026-12-13 C1.2.2 says only
  that there are two tasks and that the predictions must be calibrated; the heads are taught in C1.3.8 and
  C1.4.3, and log loss and AUC in C1.3.9.)
- **3. "Prior CTR" is the wrong term here.** The prior is the smoothing prior of the feature pipeline.
  The scale fact is the base rate (1% of ad impressions get a click), and it sets the label counts per
  day and the class imbalance. Missing from the frame: the derived numbers (requests per second at the
  average and at the peak, labels per day, log size per day), and MAU next to DAU.
- **4. The stages belong with the latency budget.** The budget and the candidate counts together force
  the stages (eligibility rules, retrieval, ranking, auction with pacing), and later branches use them.
  So the latency topic also holds the stages, their time split and the funnel figure.
- **5. Diversity, freshness and fairness do matter for ads, in other forms.** One ad per request means no
  list to diversify inside a request; diversity becomes a frequency cap across requests (and a spacing
  rule with several slots). Freshness is how soon a new ad is servable. Fairness is legal targeting rules
  (housing, jobs, credit) checked before any model, and delivery to new and small advertisers. Missing
  from the frame: whether logs exist (the DCNv2 baseline of P1 needs them), and the hard rules (policy
  review, targeting, spent budget), which run at eligibility before any model.

**For C2 to C4.** The five topics stay; their content follows each problem. A page without advertisers
replaces "what advertisers pay for" with the page's own revenue model or leaves it out, and its primary
goal may be engagement (C2) or another value (C3, C4).

**Applied.** C1 on 2026-12-12; C2, C3 and C4 on 2026-12-13, at the collaborator's request. The third topic
is C2.2.3 Value blend, C3.2.3 Expected-value score, and C4.2.3 Value ranking and the ad auction (old
C4.5.1 and C4.5.3 merged into it, as C1.2.3 holds the value of an impression and the second price).

**Change, 2026-12-13: what, not how, in two layers (C1).** Set by the collaborator after reading C1.2.
Two parts.

1. **Problem navigation says what, not how.** The collaborator said: "Problem navigation is about figure
   out what's the problem, what are we predicting. But in terms how to do it, like what loss to use, what
   head to use those are technical details." So the branch keeps the goals and their metrics, the
   predicted events and the number of tasks, the auction, the scale, the latency budget with the stages
   it forces, and the other constraints. The loss, the heads, the model of each stage, the index and the
   serving details left C1.2. Nothing was deleted: each definition moved to the first later topic that
   needs it.
   - The two-tower model and the ANN index went to C1.3.2, where the feature groups first need them. The
     consent flag and the two designs for opted-out users went there too.
   - The per-user count that the frequency cap reads went to C1.3.3.
   - The cross went to C1.3.5, and the head to C1.3.8.
   - Log loss and AUC went to C1.3.9, the data split that scores the test days.
   - DCNv2 is defined at the opening of C1.4, and the case for one model with two heads (shared
     learning, one serving pass) is in C1.4.3.

   C1.2.2 still says that the predictions must be calibrated. That is a fact about what is predicted: the
   value multiplies each prediction by a bid. C1.2.5 names the stages in plain words, and its funnel
   figure says how each stage scores (rules and a cheap score, a learned model) with no model names.
   C1.2.3 Ad auction keeps its content, because the reader placed the auction in Problem navigation.
2. **What to lay out is kept apart from the explanations.** The collaborator found the branch hard to
   read: what to say was mixed with the reasons, the definitions and the follow-ups. So it was easy to
   lose the big picture, and hard to skip a part they already knew. Each topic now has one framed box,
   "What to lay out" (the questions, the assumed answers and what they decide). Under it come closed
   blocks: Why, Terms and Follow-ups. The branch opening says how to read them, and one button opens or
   closes every block. LEARNING-DESIGN.md section 7 describes the format. The same day the collaborator
   asked for this on every topic of C1; that rule is P6.

Both parts were applied to C2 to C4 on 2026-12-13, at the collaborator's request.

**Change, 2026-12-13: an impression is not a model target (C1).** Set by the collaborator: "We never
predict impression", so listing it as a candidate target is "a super weird thing to discuss". C1.2.2 lost
its impression rows in the candidate-target table and in the label table, and its first follow-up now
gives the conversion bids as the only reason for a second task. What a bid per 1,000 impressions is worth
stays in the Business objectives table (C1.2.1), because it is a bid type, not a prediction. The same
holds on every page.

---

## P4. Data, labels and features follow the reader's six-part frame, in one branch

**Set** 2026-12-13. **Applied to** C1, C2, C3.

**The reader's words (2026-12-13, translated in part).** Merge the training-data branch and the features
branch into one, named something like "Data, labels, features and feature engineering". Do not lose any
content; the change is only to the logical order, to make learning easier. The frame:

1. Data collection, for example the window.
2. Features by group: user features, ad features, user-interaction features, context and temporal
   features.
3. Feature engineering: categorical (one-hot, embedding), numeric (how to process), visual, text, audio.
4. Labeling strategy.
5. Data split.
6. Challenges to watch: imbalanced data, position bias, selection bias, popularity bias, feedback loop.

**Rule.** One branch, C?.3 Data, labels and features, with its topics in the reader's order. A tree page
has one level of topics under a branch, so the six parts are an order, not headings; the branch intro
names them. On C1:

| Part | C1 topics |
|---|---|
| 1 Data collection | C1.3.1 Impression logs and the collection window |
| 2 Features by group | C1.3.2 Feature groups; C1.3.3 Counters and freshness |
| 3 Feature engineering | C1.3.4 Categorical features; C1.3.5 Numeric features; C1.3.6 Text, image, video and audio |
| 4 Labels | C1.3.7 Labels and the label join; C1.3.8 Conversion labels |
| 5 Data split | C1.3.9 Data split and leakage |
| 6 Challenges | C1.3.10 Imbalanced labels; C1.3.11 Calibration; C1.3.12 Biases in logged data and exploration; C1.3.13 Cold start; C1.3.14 Training-serving consistency |

The later branches moved up by one: Modeling is C1.4, Evaluation and deployment C1.5, Auction and pacing
C1.6, Connections and summary C1.7. `tree-moves.md` has the full table.

**Corrections and additions to the reader's frame (C1, ads).**

- **The window is the collection window**: how long the join of label events to impressions stays open.
  It sits in part 1 because it decides when a row can be used. For conversions it is the 7-day
  attribution window. The labels in part 4 use it.
- **Context and temporal features.** Added weekend and holiday flags per market (core A3.1): day of week
  cannot express a holiday. The time-based features beyond the clock (real-time counters, ad age, decayed
  counts) are their own topic under the groups.
- **Numeric processing was missing from the page.** Added from core A3.3: log then standardize, min-max,
  quantile buckets. Missing values moved there from training-serving consistency, because the default is
  part of how a feature is prepared.
- **Audio has no encoder of its own in this design.** Speech is transcribed and goes into the text
  encoder, with on-screen text read by OCR (core A3.5).
- **Labeling for ads is mostly about time.** A 0 is final only when its window closes. The ground truth is
  the event the advertiser values; for a conversion campaign the click is a proxy.
- **Selection bias appears twice.** Winners-only logs (part 6) and clicked-only conversion rows (part 4).
  The feedback loop is selection bias repeated across retrains. Popularity bias was added to the biases
  topic (core A2.4).
- **Challenges the frame did not list.** Calibration (the price uses the predictions as numbers, and
  downsampling distorts them), cold start, and training-serving consistency.

**For C2 to C4.** The six parts stay; the topics follow each page's data, for example watch-time labels
in C2.

**Applied.** C1 on 2026-12-13; C2, C3 and C4 the same day, at the collaborator's request, in two branches as
on C1. A part that a page lacked got a topic from core: the collection window (C2.3.1 and C4.3.1 rebuilt,
C3.4.1 new), the data split (C2.3.3), counters (C2.4.2, C4.4.2), and categorical and numeric features
(C2.4.3 and C2.4.4, C3.5.2 and C3.5.3, C4.4.3 and C4.4.4). `tree-moves.md` has each page's table.

**Change, 2026-12-13: two branches again (C1).** Set by the collaborator, who found the one branch too long
(14 topics, about 9,500 words, twice any other branch) and saw two kinds of content in it: "features are
something we process the data to get", while data is "how to collect, what to collect, there are delays,
there are inbalance issues". So C1 has two branches again, with the names C2 to C4 use: C1.3 Training data
and labels, then C1.4 Features. The six parts stay, in their order within each branch:

| Part | C1 topics |
|---|---|
| 1 Data collection | C1.3.1 Impression logs and the collection window |
| 4 Labels | C1.3.2 Labels and the label join; C1.3.3 Conversion labels |
| 5 Data split | C1.3.4 Data split and leakage |
| 6 Challenges in the data | C1.3.5 Imbalanced labels; C1.3.6 Calibration; C1.3.7 Biases in logged data and exploration |
| 2 Features by group | C1.4.1 Feature groups; C1.4.2 Counters and freshness |
| 3 Feature engineering | C1.4.3 Categorical features; C1.4.4 Numeric features; C1.4.5 Text, image, video and audio |
| 6 Challenges in the features | C1.4.6 Cold start; C1.4.7 Training-serving consistency |

Data comes first, because the features are computed from the logged data. Cold start and training-serving
consistency moved with the features, because both build on feature topics. One link was turned around: the
split no longer cites the counters topic, and the counters topic now cites the split's point-in-time rule.
Conversion labels gained a one-line definition of the embedding, because the features branch comes after it.

**Change, 2026-12-13: C4 merged into C1.** C1's Conversion labels topic was split in two, as C4 had it:
part 4 is now C1.3.2 Labels and the label join, C1.3.3 Sample selection bias and CTCVR (which keeps the
definitions of the head and the embedding) and C1.3.4 Delayed conversions. Part 5 is C1.3.5 Data split and
leakage, and part 6 of the data is C1.3.6 to C1.3.8. The features branch kept its numbers.
The numbers of the later branches went up by one: Modeling is C1.5, Evaluation and deployment C1.6, Auction
and pacing C1.7, Connections and summary C1.8. `tree-moves.md` has the table. On C1 the "one branch" part of
the rule above no longer holds; the six parts and their order do.

---

## P5. One word for what the advertiser sets: the bid

**Changed by P21 (2026-12-23).** No advertiser sets a bid any more, so the three bids with their units
left the page. The rule itself stays: one word for one thing. The words are now bid strategy, max bid,
pacing multiplier and paced bid. The names note in C1.2.1 holds bid cap, target CPA and target ROAS, the
three settings that the design leaves out. The notes below record what was done before P21.

**The reader's words (2026-12-13).** On "The bid or the target says what one click, conversion or
impression is worth to the advertiser": "seems like bid and target are same thing so please don't use
different words for the same thing. Otherwise this will cause confusion and would be hard me to
understand".

**The rule.** What the advertiser sets is always called the bid, with its unit: a bid per click (CPC),
a bid per conversion (target CPA), a bid per 1,000 impressions (CPM). What the platform enters in the
auction for a target-CPA advertiser is a bid per impression. "Target" alone, and "target cost", are not
used. The general form of the rule is in GUIDE.md section 4, "One word for one thing".

**Second correction, same day.** The first pass kept "target CPA" as the name of the bid per conversion
and used it in formulas ("target CPA x pCTR x pCVR"). The reader asked: "why you are still using
'target' here". So the industry names CPC, target CPA and CPM now appear once, in a "Names used in ads
systems" note under the C1.2.1 table, and the Source line. Everywhere else, formulas included, the page
says bid per click, bid per conversion and bid per 1,000 impressions. A target-CPA advertiser is a
"conversion advertiser"; a target-CPA campaign is a "conversion campaign". "Target" now means only a
model target (C1.2.2); "targeting" is the audience rule, a different word.

**What the reader had right, and what the page adds.** The bid and the target CPA play the same role:
each says what one event is worth to the advertiser, and each enters the value of an impression. C1.2.1
explains what a bid per conversion means when billing is per impression: the advertiser never pays its
bid for one conversion; the bid per conversion is the most it accepts to pay, on average, per
conversion, and with calibrated pCTR and pCVR the second price keeps the average at or below it.

**Changed on C1.** C1.2.1 (table, a paragraph on the one word, a paragraph on why the bid per
conversion is called a target, the two-step list, the assumed answer, What goes wrong, follow-ups),
the advertiser rows of the two metric tables (C1.2.1, C1.5.1), C1.2.3 (mixed bid types, Key idea),
C1.3.11, C1.3.12 ("the target" meaning the share to remove became "the aim"), C1.6.1.

**Applied.** C1 on 2026-12-13; C4 the same day, at the collaborator's request (the names note is under the
C4.2.1 table, and the bids carry their unit). C2 and C3 have no advertisers; C2's one comparison with an
ads score says bid per conversion.

---

## P6. Every topic keeps what to lay out apart from the explanations

**Rule.** After the question box and "When to raise it.", each topic has one framed box, "What to lay
out": what the answer says about the topic in the first pass, such as the questions, the assumed answers,
the choices and what they decide. Under it, closed blocks hold the explanations: Why (the example, the
reasons, what goes wrong), Terms (the definitions) and Follow-ups (each interviewer question next to its
answer). A figure stays visible, right after the box. The page has one "How to read this page" note after
its map, and each branch opens with a button that opens or closes the blocks of that branch.
LEARNING-DESIGN.md section 7 gives the markup.

**Why.** The collaborator found a topic hard to read when what to say was mixed with its explanations:
"it is easy to get lost when diving into those explanations, forgetting the big picture", and a part
they already knew was hard to skip. With the boxes alone, the reader keeps the whole answer in view, and
opens a block only for what they need.

**Set.** 2026-12-13 by the collaborator: first for Problem navigation (see the change under P3), then for
the rest of C1 the same day ("It looks good, please apply this to the rest of the C1").

**Applied.** C1 on 2026-12-13: every topic of C1.2 to C1.7 (numbers after the split under P4). The prompt (C1.1) and the
summary module (C1.8) keep their form. No content was deleted; each topic's text was regrouped into the box and the
blocks. C2, C3 and C4 the same day, at the collaborator's request: every topic of C?.2 to C?.7.

---

## P7. No long paragraph: bullets with a bold lead

**The reader's words (2026-12-14),** written in Chinese and given here in English. On the C1.2.1
paragraph "Why user engagement is a guardrail here": do not write one big paragraph; split this one into
several bullets, such as 1. click, conversion; 2. time in the app; 3. dwell time on an ad. Lose no
content, only rephrase. The rule applies to every long paragraph in Section C. Change C1 first; the reader
decides on the others after reviewing it.

**The rule.**

- A paragraph that holds several points becomes a lead sentence and a list. The lead keeps the bold
  title, if there is one, and the sentence that frames the points, ending in a colon.
- Each bullet takes one point and starts with a short bold label: the case, the party or the step it
  covers (for example "Ad clicks.", "Time in the app.", "Dwell time on an ad.").
- A sequence (an example that unfolds, a chain of steps) becomes a numbered list. Parallel points become
  bullets.
- A long list item becomes a lead sentence and a nested list.
- Nothing is cut and no fact is added. Sentences are only split, reordered or reworded.
- A paragraph of two or three short sentences stays a paragraph.
- **Table cells too (2026-12-17).** The reader, on a C1.4.1 cell with five features joined by semicolons:
  "shows the content in this tables in bullet format rather than long paragraph". A cell with several
  features lists them as bullets, one feature each; features of one object may share a bullet with a
  label ("the campaign: goal, bid type, targeting breadth"). A cell with one item stays text. Applied to
  the C1.4.1 and C1.4.3 tables; `style.css` gained `.tbl td ul` and `.tbl td li`.

**What counted as long on C1.** Five or more sentences, or 60 or more words, or four sentences with 50
or more words: 114 paragraphs and list items. 107 were converted. Seven short ones with no list in them
stayed (the C1.1 numbers line, three short "What to lay out" items in C1.4.2, two in C1.2, one lead-in
in C1.5.5). Question boxes, Source lines, figures and the interviewer's questions were not touched.

**Checked.** A word-bag comparison of each old and new paragraph showed no lost content words beyond
rewording (for example "moves" -> "changes", "suffer" -> "the error is largest", "the floor" -> "at
least as good as the current version"). Every link was kept. The same pass gave the remaining prose
bids their unit (P5): "bid per conversion x pCTR x pCVR" in C1.2.3 (five places), C1.3.6 and C1.5.3,
and "bid per click x pCTR" in C1.2.3 and C1.3.7. The figure labels keep their short form.

**Applied.** C1 on 2026-12-14. Not yet applied to C2 or C3: the reader decides after reviewing C1.

---

## P8. A modeling topic follows the reader's model frame, in numbered parts

**The reader's words (2026-12-15).** On C1.5.1: "I am reading 1.5.1 and what I feels the modeling part
is too rough and missed lots of important points. I give you an example here, please help me supplement
current content". The frame they gave:

```
1.5.1 TTNN
1.5.1.1 Overview: goal, ad in and out, input features
1.5.1.2 Architecture
1.5.1.3 Training details
 a. negative sampling comparison and some key knowlegdes: e.g. Random negative, hard negative, and In-batch negative
 b. Info-NCE loss
 C. recency - weighted loss
1.5.1.4 inferenc
 a. multi-source retrieval
 b. ANN
 c. pre-compute embeddings
etc
```

They closed with: "This is just the frame idea, you help me supplement current frame for 1.5.1".

**The rule.**

- A modeling topic runs in the order the model is built and used: Overview (the goal, what goes in and
  out, what each part reads), Architecture, Training, Inference, Evaluation.
- A tree page has one level of topics under a branch (P4), so the parts are not tree nodes. Each part is
  an h4 heading inside the topic, numbered C1.5.1.1 to C1.5.1.5, with the ids pC1-5-1-1 to pC1-5-1-5.
  The topic keeps its title, its question and its tree-data entry. It opens with a numbered list of the
  parts, each linked to its heading.
- Each part keeps P6's two layers: its own "What to lay out" box, then its own Why, Terms and Follow-ups
  blocks, then its own Source line. A part with sub-steps marks them with letters inside its box (a to
  e in training).
- "When to raise it." says what the first pass gives: the overview, and one line from each other part.
- P7 holds inside the parts.

**Corrections and additions to the reader's frame (C1.5.1).**

- **Positives come first.** The frame started training with the negatives. A row and its positive are
  defined before the negatives can be, so training opens with "a. Rows and positives": clicks and why
  not conversions, weights by strength, a cap per user. The frame's three items follow as b, d and e,
  with hard negative mining as c (see the addition below).
- **The negatives are compared in one table**: where each kind comes from, how many per clicked ad, what
  it teaches, and whether it gets the logQ correction. Added: the ratio (about 100:1 easy to hard in the
  EBR paper), masking accidental hits, hard negatives last, the symptoms that show the need for them,
  mining (a rank band below the top, refresh, shared against per-row), and why ads shown and not
  clicked are not retrieval negatives.
- **InfoNCE** gained its formula with a logQ correction for each sampler, temperature in numbers, batch
  size, and a comparison with BPR, triplet and BCE.
- **The recency weight is a sample weight on each row's loss**, w = 0.5 ^ (age / half-life). It is no
  separate loss and no feature. The half-life is tuned on a validation period after the training
  window, never on the test days. Added: effective rows in numbers, and recency bias (the user tower
  keeps its 30-day features beside the session).
- **Inference follows the data flow.** The frame listed multi-source retrieval first. The page has
  precomputed ad vectors first (with new ads, the retrain-and-rebuild rule and why bids stay out), then
  the ANN search, then the merge of the sources.
- **"Pre-compute embeddings" covers the ad side only.** The user vector is computed per request. A
  retrain moves every vector, so the new user tower and the rebuilt index ship as one version.
- **ANN gained the numbers of this scene**: 5 million x 64 x 4 bytes = 1.28 GB, so no compression;
  HNSW or IVF_FLAT; nprobe as the runtime setting; and where the targeting rules run, since about 1% of
  ads are eligible (two rows of general practice, listed in `partc-not-in-core.md`).
- **Architecture was a gap in the old topic.** Added: the layers of each tower, the shared ID table for
  the session list, L2 normalization with its worked example, and the table of what can be crossed.
- **Evaluation is part 5, the frame's "etc"**: Recall@100 by segment and by source, ANN recall against
  exact search, the steps that find the cause of low recall, and an A/B test before a launch.
- **Nothing was deleted.** Each sentence of the old topic is in a part: the I/O table and the worked
  score in the overview; the training steps, why these negatives, logQ and their follow-ups in training;
  the targeting placements, bids, the second source and the merge in inference; Recall@100 in the
  overview's terms and in part 5.

**Checked.** `build.py`, `check.py --page C1 --render` in light and dark mode, and `check-constants.py`:
all OK. Every new number was recomputed: 1.28 GB of vectors and about 0.64 GB of HNSW links; 3.2 million
multiply-adds; effective rows of about 100 and 220 million; -log(500 / 5,000,000) = +9.2; 755 to 8,
about 94:1. tree-data gained six links into C1.5.1 (from C1.2.4, C1.3.4, C1.3.5, C1.4.2, C1.4.3 and
C1.4.5), so the summary's graph shows them.

**Addition, 2026-12-15: negative mining as its own step.** The reader's words: "please also ensure add
negative mining somewhere". Mining was only in the closed Why block. Now the training box has five
steps: a. rows and positives, b. negatives, c. hard negative mining, d. InfoNCE, e. recency. Step c lays
out when to mine, the search of the mining index, the rank band below the top, the refresh every N
steps, how the mined ads enter the loss, and what to check. The Why block labels its paragraphs with the
same letters, and its mining group gained a worked example for one user (illustrative numbers), what to
watch after mining starts, dropping the ads the user clicked later in the log, and the names online and
offline mining (general practice, listed in `partc-not-in-core.md`). Three follow-ups on mining were
added, and the Terms block defines the mining index and a warm user. All of it comes from core A4.5.
Checked the same way as above: all OK.

**Addition, 2026-12-15: the ranker in five parts, with its heads and losses folded in.** The reader
asked: "If I also do similar supplement to the ranking stage 1.5.2 what should I add, give me
suggestion". The suggestions used the same frame and offered two layouts: keep Multi-task heads (then
C1.5.3) and Loss choices (then C1.5.4) as topics of their own, or fold them into the parts of C1.5.2.
The reader chose: "fold them into C1.5.2's parts".

**The rule, as applied.** C1.5.2 has five parts, as C1.5.1 does. The two topics are inside it now, and
the later topics moved up by two: Upgrading the ranker to Wukong is C1.5.3, and Trade-offs across stages
is C1.5.4 (`tree-moves.md` has the table). The question box was widened to cover the two heads: "How
does the DCNv2 ranker turn the 100 retrieved ads into calibrated pCTR and pCVR inside its 100ms, and why
is it the ranker to start with?"

**Corrections and additions.**
- **The ranker's negatives are shown ads.** The old system chose them, so they look like the ranker's
  100 candidates; retrieval leaves them out for the same reason. So the ranker has no hard negative
  mining, no InfoNCE and no logQ correction: it trains BCE per head with task weights (core A2.3).
- **Part 4 keeps the frame's word, Inference.** The suggestion called it Serving; the page uses the
  reader's word, as C1.5.1 does.
- **New in training:** one training step on a batch of 256; the optimizer split (AdamW on the dense
  layers, row-wise Adagrad on the tables, no L2 term) with the memory of the ad ID table; one pass
  counted in steps, and why a second pass overfits the IDs; partial retraining between daily runs; the
  changes for overfitting and underfitting.
- **New in inference:** one batched lookup and one forward pass per request; the model in serving mode
  (dropout off, BatchNorm on its saved statistics, folded); a calibrator per head; the training model
  against the serving model; GPU batching, about 175 GPUs at the peak (illustrative); what each speed-up
  saves and costs.
- **New in evaluation:** each head against the same head of the live ranker; the single-task check; the
  ablation of each network; the steps that find the cause of a drop, cheapest first (core A5.6).
- **The session's clicked ads** are mean-pooled, and target attention (DIN) is the upgrade to test (core
  A3.4).
- **The DeepFM follow-up compares and does not reorder.** It asks "Why DCNv2 and not DeepFM?", so P1
  holds: DCNv2 stays the first ranker.
- **The loss weight is written as two numbers.** The heads topic wrote "w x BCE(...)", but w is also the
  downsampling rate of C1.3.6, which the same training part uses. So the loss reads "2 x BCE(...) + 40 x
  BCE(...)", and the ratio, 20, is stated in words.
- **Bids keep their unit (P5).** "bid x pCTR x pCVR" from the heads topic now reads "bid per conversion
  x pCTR x pCVR", and "the conversion bid" reads "the conversion ad's bid per impression".
- **Nothing was deleted.** Each sentence of the three old topics is in a part. The old C1.5.2: the goal
  list, the crosses example, the alternatives and the tree design in the overview; the input, the cross
  layer, the low rank, the parameters, cross against deep and parallel or stacked in the architecture;
  the slow-ranker failure in inference; the pipeline follow-up in evaluation. The heads topic: the
  shared body, the example and task conflict in the architecture; the ESMM loss, the loss weight and the
  retraining in training; loss weights against auction weights and the calibrator follow-up in
  inference; the single-task check in evaluation. The losses topic: all in training.

**Checked.** `build.py`, `check.py --page C1 --render` (6 figures, 0 JavaScript errors, no tree warning)
and `check-constants.py`: all OK. Every new number was recomputed: 256 / 40 = 6.4; 5 million x 64 = 320
million weights, 1.28 GB, with 2.56 GB of AdamW state against 20 MB for row-wise Adagrad; 21 x 20
million = 420 million rows, about 1.6 million steps at batch 256; 35,000 / 200 = 175 GPUs and 35,000 /
10 = 3,500 CPU cores; e^-0.1 = 0.90 and e^-1 = 0.37. tree-data: the links of the two old topics name
C1.5.2 now (two pairs merged), and eight links into C1.5.2 were added, from C1.2.3, C1.2.5, C1.3.5,
C1.3.8, C1.4.1, C1.4.6, C1.4.7 and C1.5.1. No screenshots were taken of this change.

**Applied.** C1.5.1 and C1.5.2 on 2026-12-15. Pending, when the reader asks: C2.5.1 and C3.6.1, and
C1.5.3 (Upgrading the ranker to Wukong).

**Addition, 2026-12-19: a sixth part, Additional retrieval sources (the collaborator).** The
collaborator's words: "for retrieval, please add that, for retrieval, two tower is just one retrieval
source, should also include, popularity based and item based retrieval", then "you could add an
additional section under C1.6.1 to make minimal changes to the existing structure" and "something
like, additional retrieval sources".

**As applied.** C1.6.1 keeps its title, its question and its five parts, so no number moved. A sixth
part, C1.6.1.6 Additional retrieval sources, follows Evaluation. Its box opens with a table of the four
sources (the two-tower model, item-based, popularity, and the highest-value source that C1.6.1.4
already had): what each returns, what it needs before it returns anything, and what it adds. Then a.
item-based retrieval (co-clicks over 30 days, the cosine, a minimum count, each ad's top 100
neighbours, rebuilt daily; the user's last 10 clicked ads as seeds), b. popularity (the eligible ads
ranked by their 24-hour clicks, from the counters of C1.4.2) and c. the mix (illustrative quotas 60 /
15 / 15 / 10, the item-based slots going to popularity for a user with no click, the fill after
deduplication, all within the 50ms). Outside the part, four places changed: the parts list and the
table of contents name C1.6.1.6; the C1.6 branch box says that retrieval merges several sources;
C1.4.1's term reads "Retrieval's main source is a two-tower model"; and the summary's first sentence
reads "retrieval from a two-tower model and additional sources". Four tree links into C1.6.1 (from
C1.2.4, C1.4.2, C1.5.1 and C1.5.2) gained a sentence for the part's references; no link was added.

**Corrections and additions.**
- **Beside the two-tower model, not before it, so P1 holds.** All the sources run on every request.
  Popularity is no first step that the two-tower model replaces: it stays because it always returns ads.
- **Ads make item-based thin.** A user clicks about 0.2 ads a day, and an ad gets about 60 clicks in 30
  days. So many requests have no seed, and most co-click counts are small. The part adds the 30-day
  look-back and a minimum count.
- **The cosine, not raw counts** (core A4.2), with an ads example: raw counts put a campaign with 3
  million clickers first, though its 45 co-clicks are close to the 30 that chance gives; the cosine puts
  an ad with 2,000 clickers first, by about 34 times.
- **Popularity picks among the eligible ads**, because a global list filtered afterwards keeps about 1
  ad in 100. This, the fill and the smoothed-CTR follow-up are general practice, listed in
  `partc-not-in-core.md`.

**Checked.** `build.py`, `check.py --page C1 --render` (8 figures, 0 JavaScript errors) and
`check-constants.py`: all OK. Every new number was recomputed: 10 million / 50 million = 0.2 clicks per
user a day; 1,000 x 3,000,000 / 100 million = 30 and 1,000 x 2,000 / 100 million = 0.02; 45 / sqrt(3
billion) = 0.0008 and 40 / sqrt(2 million) = 0.028, about 34 times; 3 / sqrt(3,000) = 0.055; 5 million x
100 x 8 bytes = 4 GB; 50,000 comparisons at 1 billion a second = 0.05ms; 60 + 15 + 15 + 10 = 100. The
part was checked in a screenshot, with its explanations open. C2 and C3 already run several retrieval
sources, so nothing is pending there.

**Addition, 2026-12-19: C1.6.3 rewritten as an InterFormer-style user model, in five parts (the
collaborator).** The collaborator's words: "For C1.6.3, I feel like we need a complete changes, the
following is my idea for an upgraded and more sophisticated design that is much closer to SOTA", then
the design in four points, and "plase replace C1.6.3 Wukong realted stuff with this one and rewrite this
section". Then: "For this one, please draw figure for architecture visualization", and "after this,
please draw arhitecture visualization for two tower and DCNv2 as well". The design, in short:

1. DCNv2 reads all the user, item and interaction features, joined.
2. The user's sequence features and other features become one user embedding ("one embedding vector,
   but not multiple vectors (? still not confirmed)").
3. In InterFormer style: 4 event sources x 100 events x 128 numbers. A linear compression embedding of
   the other features generates the PFFN weights ("I believed from another layer (MLP style?)"). The
   PFFN processes each 128-number event. Attention pooling with 32 seeds gives 32 x 128 summary tokens.
   They join the non-sequence features in a DCNv2, and a linear layer or MLP gives the user embedding,
   which joins the item and interaction features in a DCNv2 of about 8 layers.
4. Why: the PFFN lets the user's other features steer the summary; DCNv2 can be replaced by DHEN-like
   layers; everything trains together, and serving computes the user embedding once and reuses it;
   transformer layers can be added after the PFFN.

**As applied.** C1.6.3 became "Upgrading the ranker: an InterFormer-style user model" (renamed later the
same day; see the second addition below), in the five parts
of P8: Overview, Architecture (with a figure), Training, Inference and Evaluation. Its question: "How does
the upgraded ranker turn the user's four event lists and other features into one user embedding per
request, and cross it with each of the 100 ads?" Outside the topic, five places changed: the table of
contents; C1.6's question ("...how does the ranker grow to use more of the user's history?") and the
upgrade bullet of its box; C1.6.2.1, which no longer names Wukong; and the summary, which reads "a DCNv2
ranker that later adds a user model over the user's event lists". Three tree links into C1.6.3 were
added, from C1.2.4, C1.4.1 and C1.4.3. Architecture figures were also added to C1.6.1.2 (the two towers
and their shared ad ID table) and C1.6.2.2 (DCNv2, with one cross layer drawn inside).

**Corrections and additions.**
- **One vector, as the design.** The collaborator left it open. One vector keeps x_0 at 300 numbers. The
  32 summary rows in x_0 would make it 4,268 numbers per ad and the first deep layer 14 times larger. A
  follow-up names the other option: target attention over the 32 rows, in the ranker.
- **The user model reads no candidate.** InterFormer's non-sequence side holds the candidate ad's
  features, so its PFFN runs once per candidate. Here the user model reads only the user and the
  context, so it runs once per request: about 19 million multiply-adds, against about 1.9 billion once
  per ad. The candidate meets the user in the ranker's 8 cross layers.
- **The weight generator, from the paper.** InterFormer's main text writes it as an MLP; its appendix
  uses one learned layer, W_PFFN = X_sum W. The page shows the one-layer form, M = u_1 v_1^T + ... +
  u_8 v_8^T, and names the MLP.
- **"Reuse" means within one request.** The user embedding is computed once per request and copied into
  the 100 rows. Stored across requests, it misses the last minutes of events, so the default follows
  core A8.3: cache the inputs and compute the embedding per request.
- **Pooling here, though C1.4.3.4 skips attention pooling in the ranker.** There it would replace target
  attention over one list. Here the pooling must not read the candidate, and the PFFN makes its weights
  depend on the user.
- **Illustrative numbers:** the four event sources, 32 user rows of 128, 8 compressed rows, rank 256 in
  the user DCNv2 and 8 cross layers in the ranker.
- **The old topic's rules moved to Evaluation:** change one part at a time; the current version is the
  floor; check the size of the predictions, not only their order.
- **Wukong leaves C1 only.** C2.5.5 and C3.6.4 still teach Wukong as the upgrade, and core A5 and the A5
  page keep it.

**Checked.** `build.py`, `check.py --render` (all 14 pages; C1 has 11 figures, 0 JavaScript errors and no
tree warning) and `check-constants.py`: all OK. Every new number was recomputed: the user model's
9,459,072 weights and 19,431,424 multiply-adds per request; 8 x (2 x 300 x 75 + 300) = 362,400 cross
weights, 1,360,506 ranker parameters (25% more than 1,088,706) and 1,356,184 multiply-adds per ad; 155
million against 109 million per request (43% more); the user model as 12.5% of the work per request and
93.5% per training row, about 19 times the old ranker's work per row; a transformer layer of 119,603,200
multiply-adds, 6.2 times the rest of the user model; 400 x 10 = 4,000 bytes per row and 20 million x
4,000 = 80 GB a day; 2ms x 4 = 8ms for 8 cross layers, about 56ms per forward pass. The topic was
checked in screenshots with its explanations open, and the three figures in light and dark.

**Applied.** C1.6.3 on 2026-12-19. Pending, when the reader asks: the same upgrade on C2 and C3.

**Second addition, 2026-12-19: the user tower and the mixed tower (the collaborator).** The
collaborator's words: "it's not only about user model, please make it complete, the user embedding will
be connected with item and interaction and go through DCNv2, we call this mixed tower, the other is user
tower. make it complete".

**As applied.** C1.6.3 became "Upgrading the ranker: a user tower and a mixed tower" (retitled "The
InterFormer ranker" on 2026-12-20, see the fourth addition). Its question then: "How does the upgraded
ranker turn the user's event lists and other features into one user embedding per request in a user
tower, and cross it with each ad's item and interaction features in a mixed tower?"
Each of the five parts now covers both towers:
- **Overview.** The goal names the two towers and what each one reads. A new Why section, "The two
  towers", says why the work is split (about 19 million multiply-adds once per request, about 1.36
  million once per ad), why the second tower is called mixed, and how this user tower differs from
  retrieval's.
- **Architecture.** Table a is the user tower (steps 1-8). A new table b is the mixed tower (steps 9-14):
  x_0 of 300 numbers, 8 cross layers at rank 75, the deep network of 4 layers, the join of 428 numbers,
  the two heads and the product. The steps are listed by tower, and a new Why section gives the mixed
  tower's depth, rank, parameters and work per ad. The one figure became two, one per tower.
- **Training, Inference and Evaluation.** "User model" became "user tower", and "ranker" became "mixed
  tower" where it meant the part run once per ad. Inference names the one batched lookup of the 100 ads'
  features. The ablations are grouped by tower, with a DHEN layer against more cross layers in the mixed
  tower.

Outside the topic, the table of contents, C1.6's upgrade bullet, the summary, the tree node and the tree
links from C1.4.1 and C1.4.3 use the new names. A new tree link from C1.6.1 says how the ranker's user
tower differs from retrieval's.

**Corrections and additions.**
- **"User tower" has two meanings on C1.** Retrieval's two-tower model (C1.6.1) has a user tower too. The
  topic separates them in its Terms, in a Why bullet and in the new tree link. Retrieval's user tower
  trains on its own loss and meets the ad only in a dot product. The ranker's user tower trains with the
  mixed tower on the ranker's loss and meets each ad in the cross layers.
- **What each tower reads, by the groups of C1.4.1.** The user tower reads the user's own groups
  (demographics, account status, long-term preference, the graph embedding), the recent actions as the
  four event lists in place of the short-term preference, and the context. The mixed tower reads the ad
  side and the other models' scores as item features, the user x ad group and the social counts with the
  advertiser as interaction features, and the context again. The user's own features are not repeated in
  x_0, because the embedding carries them.
- **The numbers did not change.** The mixed tower is the part the first version called the ranker, so
  its 1,360,506 parameters and 1,356,184 multiply-adds per ad stay. They now have their own table.
- **One rounding fixed.** The work per request rises by 43%, not 42%: 155,049,824 / 108,618,400 = 1.427.

**Checked.** `build.py`, `check.py --render` (all 14 pages; C1 has 12 figures, 0 JavaScript errors) and
`check-constants.py`: all OK. The two figures were checked in light and dark, and the Architecture box
in screenshots. The mixed tower's table was recomputed: 8 x (2 x 300 x 75 + 300) = 362,400 cross
weights; 997,248 for the deep network with its biases; 2 x (428 + 1) = 858 for the heads; 1,360,506 in
all.

**Applied.** C1.6.3, later on 2026-12-19. Pending, when the reader asks: C2 and C3, which keep Wukong.

**Third addition, 2026-12-20: the standard names (the collaborator).** The collaborator's words, on the
user tower's figure: "Four event lists -> this is sequence feature", "Pooling by 32 seeds -> this is
attention pooling", "update".

**As applied.** The four event lists are named the user's sequence features, and the pooling by 32
seeds is named attention pooling with 32 seeds: in the figure, the step tables, the step bullets, the
Why headings, the parameter table, the comparison with InterFormer, the Terms (a new entry, attention
pooling), the follow-up and the Source lines. The question box and tree node now read "the user's
sequence features and other features". The Overview names the lists as the sequence features of
C1.4.3.4, and the step bullet says that, as in C1.4.3.4's attention pooling, the weights are learned
and do not depend on the ad. Outside the topic, C1.6's upgrade bullet, the summary and the tree link
from C1.4.3 use the same names. No number changed.

**Checked.** `build.py`, `check.py --render` (all 14 pages, 0 JavaScript errors) and
`check-constants.py`: all OK. The user tower's figure was checked in light and dark.

**Fourth addition, 2026-12-20: the title (the collaborator).** The collaborator's words: "C1.6.3
Upgrading the ranker: a user tower and a mixed tower -> Change the title to something like this -
interformer ranker".

**As applied.** C1.6.3 is now "The InterFormer ranker", in the form of its sibling C1.6.2, "The DCNv2
ranker". Its question box and tree node begin "How does the InterFormer ranker turn", as C1.6.2's begin
"How does the DCNv2 ranker turn". The model is named the InterFormer ranker wherever the topic said "the
upgraded ranker": the Terms entries for the two towers and the follow-up "Is the InterFormer ranker
still DCNv2?". The table of what changes now compares the DCNv2 ranker with the InterFormer ranker. "The
upgrade" still names the change from the DCNv2 ranker, as in "the upgrade ships only if it beats the
live ranker". The Overview says where the name comes from: the ranker follows InterFormer (Meta, 2024),
and its user tower lets the user's other features steer how the event lists are read. Outside the
topic, the table of contents, C1.6's upgrade bullet and the summary use the new name. No number changed.

**Checked.** `build.py`, `check.py --render` (all 14 pages, 0 JavaScript errors) and
`check-constants.py`: all OK. The heading, the question box and the Overview were checked in
screenshots.

## P9. The branches follow the request path; evaluation comes last

**The reader's words (2026-12-16).** On C1.1's list of branches: "why put auction and pacing last, is
this logic right?" Then, after the answer below: "adjust".

**The rule.**

- The branches run in the order of one request: the limits, the data and labels, the features, the
  models, then what runs after the ranker (the auction and pacing on C1). Evaluation and deployment is
  the last branch before Connections and summary, because it tests and ships the whole system.
- This matches the root's time plan, where the deep dives come before the last minutes on evaluation,
  rollout and rollback.
- R4 still holds: no topic links to a later topic. So a passage in an earlier branch that tests or ships
  something moves into the evaluation topics, which link back to it.

**Why Auction and pacing had been last.** Three of its passages used Evaluation and deployment: pacing
inside an A/B test (Budget pacing), and the long-term holdout, the user guardrails and the holdout's
biases (Ad load). R4 forced the branch after evaluation.

**What changed on C1.** The passages moved into C1.7.1 and C1.7.2, and the two branches swapped: Auction
and pacing is C1.6, Evaluation and deployment C1.7. The evaluation root names the auction branch among
what the earlier topics set up. Ad load kept its trade-off and its mechanisms; its "What goes wrong" now
states the two calibration needs its box already gave. `tree-moves.md` has the table.

**Checked.** `build.py`, `check.py --page C1` and `check-constants.py`: all OK. No topic links to a later
topic, and every tree-data link runs from an earlier topic to a later one.

**Applied.** C1 on 2026-12-16. Pending, when the reader asks: C2, where Re-ranking and exploration (C2.7)
comes after Evaluation and deployment (C2.6). C3 already ends with evaluation.

## P10. Training data and labels: logs, labels, then the challenges and their fixes

**The reader's words (2026-12-16).** "I would like to re-frame 1.3 this way: 1.3.1 keep it as is, 1.3.2
keep it as is, 1.3.3 current 1.3.3 -- 1.3.8 typical challenges. Keep the content, just reindex to have a
better logic. Tell me what you think before changing." After the answer below: "go ahead".

**The rule.**

- The branch has three topics: what is logged (C1.3.1), how the labels are made (C1.3.2), and what makes
  the data or the predictions wrong, with the fixes (C1.3.3).
- The third topic has one part per problem, in the format of P8: numbered h4 parts, each with its own
  box, Why, Terms, Follow-ups and Source line. The topic opens with a table: part, problem, fix.
- The side menu lists the parts under the topic, so each part stays one click away.

**Corrections to the reader's frame.**

- **The name is "Typical challenges and their fixes".** Two of the six, Data split and Calibration, are
  fixes rather than challenges. Each part pairs a problem with its fix, so the name covers all six.
- **The order of the six stays.** Data split defines log loss and AUC before Calibration uses them;
  Calibration undoes the effect of downsampling; logged-data bias builds on selection bias.
- **This changes P4,** where the data split was its own part of the frame. It is now one of the
  challenges: future information leaking into training, fixed by a time split with a gap.

**Checked.** `build.py`, `check.py --page C1 --render` (6 figures, 0 JavaScript errors, no tree
warning) and `check-constants.py`: all OK. A word diff against the old page lost only the six Builds-on
lines, the five "Question to answer" and "When to raise it" labels, and the branch intro's old wording.

**Applied.** C1 on 2026-12-16. Pending, when the reader asks: C2 and C3. Changed by P11 on 2026-12-17: the
challenges are now a branch of their own after Features.

## P11. The data challenges: one branch after Features, in four groups

**The reader's words (2026-12-17, translated).** Feedback on C1.3.3: "1. The logic is messy and the six
points are fragmented. Can you group or re-order them so they are easier to remember? 2. Should the page
add drift, such as concept drift and feature drift? Is it a data challenge? 3. I want to move 1.4.6 and
1.4.7 up here as data challenges. Does that make sense logically? 4. Put the challenges in a logical
order and give me a clear story line, so the points are no longer scattered." After the answer below:
"go ahead".

**The story line.** The models learn from past logs and score live requests. Each challenge is one way
the training data differs from serving. The four groups follow the parts of a training row:

| Topic | Question | Parts, in order |
|---|---|---|
| C1.5.1 Labels: missing and late | Which rows have a label, and when is it final? | logged-data bias (shown), sample selection bias (clicked), delayed conversions (converted) |
| C1.5.2 Features: new ads and skew | Does every ad have its features, computed the same way at serving? | cold start, training-serving consistency |
| C1.5.3 Time: later days and drift | Does the model hold on later days? | data split and leakage (before launch), drift (after launch) |
| C1.5.4 Probabilities: downsampling and calibration | Are the predictions at the right level? | downsampling, calibration (the last check) |

**The rule.**

- The labels group follows the funnel of a conversion label: shown, clicked, converted. Each step loses
  labels, so each part is one step.
- Calibration comes last, because it is also the check that finds most problems above: clicked-only
  rows, late conversions, base-rate drift and downsampling each leave the predictions at the wrong level
  in some segment.
- The branch intro names three look-alikes side by side: drift (the world changes), training-serving
  skew (one feature computed two ways at once) and the feedback loop (the model changes its own data).

**Corrections to the reader's frame.**

- **Cold start and training-serving consistency cannot move up into C1.3.** Both build on feature
  topics: cold start uses the CLIP embeddings, the OOV row and the smoothed counters; skew uses the
  scaling constants and the missing-value defaults. On 2026-12-13 they moved with the features for this
  reason (P4). So the challenges moved down, after the features, as a branch of their own.
- **Drift is a data challenge,** in the time group: the training data comes from the past, and serving
  is the future. It is taught from core A2.5, with ads examples marked as general practice.
- **The data split is no longer a step of its own** (P4 part 5): it is the first part of the time group,
  testing on later days before launch.

**Checked.** `build.py`, `check.py --page C1 --render` (6 figures, 0 JavaScript errors, no tree warning)
and `check-constants.py`: all OK. A word diff against the page before the move lost only the replaced
intros of C1.3, C1.4 and the old C1.3.3, the old Builds-on lines and the old question of the features.

**Applied.** C1 on 2026-12-17. Pending, when the reader asks: C2 and C3.

## P12. Feature groups: six groups, with a column for opted-out users

**The reader's words (2026-12-17).** "For 1.4.1 table, I would like to frame the table in a more structure
way. Here is a grouping template, please refer to it and re-organze the current 1.4.1 table without lossing
information. If necessary, you can supplement info." The template:

1. Features, for opt-in users and opt-out users.
2. User: demographics; account status; long-term preference; short-term preference (the session, such as
   the last 10 clicked items).
3. Item: metadata; creator features; popularity signals; the landing page; content (image, text, audio).
4. Interaction features: interaction type, timestamp, result.
5. Context and temporal features: time of day, day, weekend, holiday; device; real-time location.
6. Social graph features: simple counts ("how many of Alice's friends saved this restaurant"); a graph
   embedding (node2vec or a GNN) fed to the ranking model.
7. Auxiliary signals from other models on the platform: a sentiment model, a popularity model.

**The rule.** One table, grouped as the template, each group's name and a short description in its first
row only, and the parts lettered a, b, c within the group. Every row keeps "Changes over", and a last
column says whether a user who opted out of personalization gets the row.

**Corrections to the reader's frame (C1, ads).**

- **Opt-in and opt-out is a column, not a top split.** The groups are the same for both kinds of user;
  only which rows an opted-out user gets differs: the ad side, the context with the city only, and the
  other models' scores of the ad.
- **The item is the ad side.** Metadata holds the ad and its campaign; the creator is the advertiser; the
  landing page is the product on the advertiser's page, with its load time; popularity is the ad's
  counters, taught in C1.4.2.
- **Interaction type, timestamp and result are fields of the event log, not features.** As features they
  become the user's past actions on this ad, product or advertiser, counted by type, time and result. A
  second part, the match between the user and the ad (the user's CTR on the category, the price against
  the usual range), has no place in the template and was kept.
- **The slot's depth in the session** has no place in the template either. It stays in context.
- **Social counts are ranker-only, and the user's graph embedding may go into the user tower,** because
  the count depends on the user and the advertiser, and the embedding on the user alone.
- **Supplemented:** gender and account status (core A3.1), device operating system, coarse and precise
  location (core A3.1), the landing page's load time, the user's past conversions with this advertiser,
  social counts and graph embeddings, and other models' scores with their three rules (core A3.1). The
  ads versions are listed in `partc-not-in-core.md`. Gender came with a What goes wrong bullet: age or
  gender as features for housing, jobs and credit ads.

**Checked.** `build.py`, `check.py --page C1` and `check-constants.py`: all OK. A word diff of C1.4.1 lost
only "four", "pair" and "side" from the old group sentence; every example of the old table is in the new
one. "All four feature groups" in C1.6.2.1 and its tree link now say six.

**Applied.** C1 on 2026-12-17. Pending, when the reader asks: C2 and C3.

## P13. Features: what there is, then how it is made

**The reader's words (2026-12-17, translated).** "How are 1.4.1 and 1.4.2 related; could they be merged
into one section?" Offered: A, keep them apart and state the relation; B, merge them into one topic with
three parts. The reader chose A. Then: "1.4.3 to 1.4.5 should be merged into one section with three
points: feature engineering, the strategy for each type of feature: categorical, numeric, and
text/image/video/audio."

**The rule.** The Features branch has three topics, in this order:

1. **Feature groups** (C1.4.1): what there is. Every feature, in the groups of P12, and which model may
   read each group.
2. **Keeping serving features real-time** (C1.4.2; titled "Counters and freshness" until
   2026-12-17): how the rows that change within minutes are computed. It opens
   with a line naming the rows of the group table it computes.
3. **Feature engineering by type** (C1.4.3): how each type is prepared, one part per type (categorical,
   numeric, content), with a table of the parts at the top.

**Corrections to the reader's frame (C1).**

- **Counters stay a topic of their own, not a part of feature engineering by type.** They compute values
  from the event log; the three parts prepare values that exist. And the numeric part scales the counts,
  so the counters come first.
- **This changes P4,** where the counters were part of "features by group". They are now the step between
  the list and the preparation.

**Checked.** `build.py`, `check.py --page C1 --render` (6 figures, 0 JS errors), `check-constants.py`:
all OK. A tag-balance check of the whole page: 0 errors. A word diff lost only the three topics' repeated
header lines (Builds on, Question to answer, When to raise it) and the old intro's wording.

**Applied.** C1 on 2026-12-17. Pending, when the reader asks: C2 and C3.

---

## P14. A Why block is organized for memory

**The reader's words (2026-12-17, translated).** "Reorganize the bullets under the Why expansion of
1.4.1. You may reorder them or regroup them, so that the logic flows better and they are easier to
understand and remember." Asked right after asking for the use of the two kinds of social features to be
added to the same block.

**The rule.**

- The Why block has one `ex-sec` section per numbered part of the box, named as in the box
  (LEARNING-DESIGN.md section 7 already asks this for lettered boxes).
- Inside a section that follows a table, the items follow the table's rows, and each bold label starts
  with the row's name ("Ad side: advertiser features carry new ads."). So the reader can recall the block
  by walking down the table.
- A worked example of how one feature reaches each model goes to the part about which model reads what,
  not to the part about the groups.
- What goes wrong stays one section at the end, in the same order as the items above it.
- No repeats. A point that the same topic already makes, in the box, in a follow-up or in another item,
  is cut from the Why block. A failure that only restates the rule above it joins that rule as one
  sentence. A row of the table may have no item.

**C1.4.1, as applied.**

1. The groups: User x ad (a click that does not become a conversion), Social graph (trust and taste;
   inputs for a new user; how a graph embedding is learned, added later the same day), Other models
   (three rules).
2. Which model may read which group: a count per category (three ways), the use of the social counts and
   graph embeddings (new; the version failure joined the version rule), opted-out users (two designs).
3. What goes wrong: age or gender, no advertiser features, no frequency features, a stale consent flag.

**Cut at the reader's request (2026-12-17).** Asked which items were too fragmentary, the reader cut all
nine offered: the User item (account status for new users) and the Ad side item (advertiser features for
new ads), each said again in the box, a follow-up or What goes wrong; the Context item (the holiday flag);
the lead sentence of part 2; the two rules after the count per category ("zero is not missing", taught in
C1.4.3.2, and "the 30 days end at the impression time", from C1.3.1), which also removed the tree link
C1.3.1 -> C1.4.1; the last sentence of the opted-out paragraph (the consent flag, kept in What goes
wrong); and three What goes wrong items (a user x ad feature in the ad tower, features of the click only,
graph versions), each said in the box, a follow-up or the paragraph above.

**Corrections made with it (C1.4.1).**

- **The advertiser's graph embedding is an advertiser feature (row 2b), not a social row (5b).** It
  depends only on the advertiser, so the ad tower may read it, and an opted-out user may get it, like the
  rest of the ad side. Row 5b keeps the user's vector.
- **"Among the strongest ranking features" names only the user x ad features.** Core A3.1 says it of
  user x item features; it does not rank social counts, which are 0 for most pairs.

**Applied.** C1.4.1 on 2026-12-17. Pending, when the reader asks: the other long Why blocks of C1, and
C2 and C3.

**C1.4.2, applied the same day.** The reader: "the bullets of 1.4.2 Counters and freshness also look
scattered; what is its narrative logic?" The Why block ran 2 -> 3 -> 1 -> 3 -> 4 against the box, part 3
(freshness) held three kinds of things (a feature, a way to keep a window, a training-serving check), and
two examples served one formula. The reader approved the proposed order, the life of one counter:

1. What to count: the windowed counts, today's count per user and ad, the trend ratio, and ad age.
2. How they stay current: the streaming pipeline, event log (Kafka) -> stream processor (Flink or Spark
   Streaming) -> feature store (online store for serving, offline store with timestamps for training),
   and the three ways a window moves (event times, hourly buckets, a decayed count). The reader asked for
   the pipeline by name: "kafka -> flink/spark -> feature store 1) online store 2) offline store".
3. Few impressions: smooth the rate, with one example (0 clicks in 20 impressions) for the formula.
4. Training: use the logged value; a feature added later reads the offline store as of each row's time.

The Why block follows the four parts. The real-time Q&A ("How does a feature keep up with real-time
changes?", the reader's own question of the same day) leads part 2. Cut as repeats: the one-line
"Decayed counts" and "Why log the value" items, and the What goes wrong items that Follow-ups 1 and 2
already answer; the alert on a stale counter moved into Follow-up 2. The topic was renamed twice the same day: first
"Real-time features: the streaming pipeline", then "Keeping serving features real-time". The reader:
the title should say something like "how to ensure features at serving are real-time features", so
that one reading of it tells why the topic exists. **Rule for Section C titles:** a topic title says
the problem the topic solves, not only the name of what it covers.

**C1.4.2, second pass (same day).** The reader asked whether the Why block's logic flowed, and approved
all five changes offered: part 4 became a table of the three sources a training row can read (recomputed,
never; the offline store as of the row's time, for a feature added later; the logged value, the default),
which removed a contradiction with part 2, where the offline store read as the training source; part 2
became two Q&As (how a value reaches the ranker, in pipeline order; how a 24-hour window moves forward);
the one-second gap moved to part 4 as the example of lag; two fragments were cut (the log's other
readers; staleness as an input); part 3 opens with the problem (one click moves 0% to 4.8%) before the
formula.

**Analogies (2026-12-17).** The reader proposed "the online store is a camera with only the latest
photo; the offline store is a recorder of every moment" and asked for it in C1.4.2. GUIDE.md and
CLAUDE.md ban a metaphor for a mechanism. At the reader's request an analogy may appear as a labelled
memory aid ("A way to remember it: ...") next to the literal statement, never in place of it. Its
limits are stated with it: the recorder saves a frame per change, not every moment, and starts only
when the feature is created.

**C1.4.2, third pass (same day).** Part 2 had grown to four Q&As, two of them about training. Approved by
the reader: part 2 keeps the pipeline itself (how long it takes; how a 24-hour window moves; how a
feature that changes with the clock stays current, added at the reader's question about ad age; what
each store holds); part 4 opens with how a training row forms from the impression log, then the three
sources, whose first row now names the online store. "What is not seconds" joined the impression-log
Q&A, and "retraining never reads the online store" joined the table, as repeats. The clock Q&A went to
part 2, not part 1 as first offered, because it answers "how do they stay current".

**C1.4.2 part 4 (same day).** The reader asked whether training may recompute a counter if it counts only
events before the impression. The box got one bullet with the claim (no leak, but it can differ from
what the ranker read); at the reader's request the three reasons (late writes, other code, missing
events) moved to a Q&A in the Why, part 4, after The leak and The lag. The box keeps claims; the Why
keeps the reasons.
Then the reader asked whether "a recompute with a cutoff" and "Exception: a feature added later" were one
thing. They were: the exception says when, the recompute says how. Merged into one box bullet (read the
offline store if the feature has a history there, else recompute from the event log strictly before the
impression); the Why Q&A became "How does training recompute a feature added later?".
Order check (same day): the Why items now follow the box. Part 2: how long the pipeline takes, what each
store holds, how a 24-hour window moves, the clock features. Part 4: the three-sources table rows and
the bullets run default (the lag), never (the leak), exception (the recompute Q&A).

**C1.4.3.1 (2026-12-17).** Box point 1 now says how one-hot is done (a vocabulary gives each value a
position; the vector has 1 there and 0 elsewhere). Box point 2's five bullets became three decisions:
row size, which row each value reads (seen often, rare, never seen, no value), and versioning. The Why
got P14's sections: "1." holds "Why not one-hot for a feature with many values?" (the same computation;
the width decides the size; more is shared; no 5-million-wide input), replacing "One-hot shares
nothing", which implied that one-hot cannot learn similarity although one-hot into a first layer is an
embedding of width 1,024 (core A3.2); "2." holds a vocabulary or hashing; What goes wrong follows the box.
Then, at the reader's request, the Q&A was cut to four sentences: size (one-hot gives each ad 1,024
weights of its own; an embedding 64, with a shared layer), 16 times fewer, nearby rows for ads that
behave alike. The 5-million-wide input and the ad format line were dropped as minor.

**C1.3.1 (2026-12-17).** The reader listed what training-serving consistency needs logged (model version,
embedding table version, scaling constants, bucket boundaries, missing-value defaults) and asked what
else, in C1.3.1. The box now separates two places: the record, per row (the table gained the experiment
arm, and "raw" feature values), and the model artifact, per model version (ID-to-row maps and hash
settings; scaling constants, bucket boundaries, missing-value defaults; downsampling rate and calibration
map; feature definition versions). The Why, part 2, says which goes where and why, what each constant
breaks if it differs, and why the record keeps raw values.

**C1.4.3.3 (2026-12-17).** At the reader's request the Why gained two Q&As: "How is CLIP trained, and how
is it used?" (training in five steps with a 3-pair similarity table; use in four steps), first in the
Why, and "How does a video ad become one vector?" (three steps, then the mean and a small sequence model
each step by step, a trade-off table and how to choose), after the three ways to use an encoder. The
box's video bullet names the sequence model as the upgrade.

**C1.4.3.4 (2026-12-17).** Added at the reader's request after C1.4.3.3, from the reader's own frame (a
transformer over the last n items; freeze or train jointly; decoder or encoder; TransAct or PinnerFormer;
other industry methods), corrected in chat first. Box: 1 the list as input (token = item row + action type
+ time; organic actions; pad and mask; cut at the impression), 2 encoders from the cheapest with an
upgrade order, 3 short and long (TransAct, PinnerFormer, SIM), 4 two design choices (freeze or train;
causal or bidirectional). C1.4.3.4 is now the one place that teaches sequence encoders. C1.6.1 keeps the
session mean step by step and one table of which encoders fit the user tower; its mean-gaps list, the
long encoder table and "How they combine" were removed. C1.6.2's session bullet points back to C1.4.3.4.

**C1.4.3.4, second pass (2026-12-17).** The reader asked whether the box and the Why could be organized
better, and approved all eleven changes. Box: part 2 holds only the encoders of one list (the long-history
row moved to part 3); the upgrade order joined the So line, so it no longer names part 3's encoders early;
the square-growth claim stays once, in part 3; the reasons left the box (organic actions, both design
choices); part 1 gained the streaming pipeline that keeps the list fresh; part 3 gained "Together". Why:
one running example (5 actions, candidates B and C) used in every part; part 1 gained why a fixed length
and a mask (5 of 50 gives 0.1 of the mean), why organic actions (1% CTR, 20 ads a day assumed, 250 days
for 50 clicks) and why the streaming pipeline; part 3 opens with the per-request arithmetic and closes with
how they combine; the empty list is only a follow-up; four follow-ups that repeated the box were replaced;
What goes wrong follows the box order and gained unmasked padding. Also fixed: the box said "thousands of
actions" for PinnerFormer, which reads up to 256.

**C1.4.3.4, third pass (2026-12-17).** A reread found nine changes, all approved. Part 1's lead said "Each
action becomes one token" over five bullets of which one was about tokens; it now says the list is built
and served in five numbered steps, in the life of the list (which actions, token, fixed length, kept fresh,
cut at the impression). Part 3's lead gives both reasons for the split: the per-candidate cost with the
square growth, and a long history that changes little within a day (the second reason explains why a
long-history encoder that does not read the candidate still runs offline). The So line adds SIM last.
The transformer's cost cell names the mechanism. Why: the example's ranker scores 100 candidates, two of
them B and C; the time row has its reason; attention pooling has an item (same weights for B and C); the
order gap and the transformer item use the example's real order; "Why split" holds the two reasons.

**C1.4.3.3, logic pass (2026-12-17).** The reader asked for the logic of C1.4.3.3 to be checked and
approved all nine changes. The box was a flat list by content type that mixed which encoder, when it runs
and how the model reads it; it is now four numbered parts in data-flow order (1 which encoder, 2 when it
runs, 3 how the model reads it, 4 each content type), and "They never change" became "They stay valid
until the ad's content or the encoder changes". The Why has one section per part. The four "Use in the
ads system" steps were removed (three were the box parts, one repeated the Example). Why frozen is said
once, in part 1. Part 4 gained why a transcript for audio. All four follow-ups repeated the Why and were
replaced (a changed image, a new encoder version, showing the content features help, many languages).
C1.4.3.4 part 2 gained a back link: the mean of a video's frames has the same two gaps.

**C1.4.3.3, the two encoders (2026-12-17).** The reader noticed that the page never said CLIP's encoders
are transformers. Training step 2 now names a text transformer and a vision transformer (ViT), each ending
in a linear projection to 512. A Q&A after the 3-pair table, "What is inside the two encoders?", walks the
text transformer (BPE tokens, causal mask, the EOS output) and ViT-B/32 (49 patches, a CLS token, no mask)
in four steps each, and ends with the two ways to take one vector from a transformer. Terms gained vision
transformer and CLS token.

**C1.4.3.3 and C1.4.3.4, joint logic pass (2026-12-17).** Eight changes, all approved. C1.4.3.3: the
Why's part 1 now explains what is inside the two encoders before how CLIP is trained (the model, then how
its weights are learned), and the length-1 scaling moved into training step 3; the projection's reason
moved from part 1 to part 3, which now gives two reasons (it adapts the frozen output; it keeps the input
small); What goes wrong no longer repeats the arithmetic of parts 2 and 3; the audio item's title names
on-screen text too. C1.4.3.4: the split's first reason names a transformer, not any encoder that reads
the candidate, because target attention grows linearly; SIM gained "Why search first"; the example names
the parts that use it; part 4 links back to CLIP's two ways to take one vector (EOS, CLS).

**C1.4.3.3, the box links its parts (2026-12-18).** The reader asked for the reason that links one box
part to the next to sit in the box itself, as one short explanation. Part 3 now says why the projection
exists (the stored 512 numbers come from a frozen encoder never trained on clicks) and why the 512 are
stored (the projection changes at every retrain). Part 4 now says that each content type ends in one of
CLIP's two encoders, so the rules of parts 2 and 3 apply to every type unchanged. The Why keeps the
longer versions with the numbers.

**C1.4.3.3, the video Q&A (2026-12-18).** The reader asked for the two ways to turn a video into one
vector, their trade-offs and how to choose. The Q&A existed, but its title named only the first, so the
title now names all three. Way 2 gained how one vector comes out: a CLS token in front of the 15 frame
vectors, no mask, the CLS output, as in the ViT. The cost row gives 225 pairs of frames per layer, 22,500
for 100 video ads. The comparison with a transformer over 100 actions (about 44 times fewer) sits in
C1.4.3.4, because C1.4.3.3 may not link forward.

**C1.4.3.3, what a transformer reads (2026-12-18).** The reader sometimes could not picture a transformer's
input, and wrote four lines to fix it: one matrix per input, one row per token, for text, an image, a
video and a user's list. Checked and refined: a text row is the token's row plus a position row; an
image has a CLS row too (50 rows, width 768); a video row is a frame's 512 numbers from the ViT, so a
video passes through two transformers; a user's list has one row per action with N fixed by padding, and
TransAct makes one matrix per candidate. The first three are a table in C1.4.3.3 part 1. The fourth went
into C1.4.3.4 (the fixed-length step and the TransAct steps), because C1.4.3.3 may not name a later topic.

**C1.4.3.3 and C1.4.3.4, logic pass (2026-12-18).** Six changes, all approved. Two were wrong claims:
the transformer's cost in the C1.4.3.4 table is the highest of the four only when the candidate joins
each token (2,500 pairs per layer once per request for 50 actions, 250,000 with the candidate); and the
video's temporal transformer reads only the ad, so it runs once per ad after each retrain, not per
request. The 44-times comparison with TransAct compared an encoder of the ad with one of the user and the
candidate, so it was replaced by a rule at the start of C1.4.3.4 part 3: where an encoder can run
depends on what it reads. Smaller: the frames are combined because the ranker reads one content vector
per ad (a fixed count of 16 frames removed the old reason); the two ways to pick a row joined the matrix
paragraph; a shorter text is padded to 77 and the causal mask keeps the padding out of the EOS row; the
text projection is 512 to 512 because it is a separate layer for the shared space; "unchanged" left the
box's part 4; the cut at the impression points to C1.3.1 in both places.

**C1.4.3.3, a diagram of CLIP's two encoders (2026-12-18).** The reader could not tell what "the top
layer" was: a decoder, whether there is an FFN, whether the 12 layers count blocks, and what the last
output looks like. A static SVG (viz-C1-4-3-3-clip) now sits under the two step lists, inside the Why,
at the reader's request: it is static, so it draws when the block opens. Each arrow carries the shape of
the data. The steps now say "12 blocks", name the FFN and the LayerNorm, say the text block is a GPT
decoder block with no cross-attention, and take "the last block's output". Terms gained FFN and
LayerNorm, because the page defines LayerNorm only in a later topic.

**C1.4.3.3, music-only sound and the encoder versions (2026-12-18).** The reader asked what happens when
an ad's sound is music only, and what ResNet and ViT-B/32 are. A fifth follow-up answers the first: the
empty transcript is a missing value, speech detection keeps lyrics out of the transcript, and three
upgrades are kept only if a test shows the music matters. The paragraph "What is inside the two
encoders?" now names what B and 32 mean, says ResNet is a CNN with residual connections, and lists
CLIP's larger ViTs with the cost of a smaller patch.

**C1.4.3.3, the last steps of each encoder (2026-12-18).** The reader read the arrow label "77 x 512" as a
projection, and asked whether the EOS row passes through two projections. It passes through one. The
steps now walk the end in order: the last block outputs 77 x 512, a LayerNorm rescales each row and
keeps the shape, only the EOS row is kept (512 numbers), and one 512 x 512 weight matrix, with no bias,
projects it. The ViT's end reads the same way (50 x 768, the CLS row, one 768 x 512 matrix). In the
figure, every arrow label names rows ("77 rows x 512", "1 row: 512"), the boxes name the weight
matrices, and the caption says an arrow label is the shape of the data, not a layer.

**C1.4.3.3, versions in their own Q&A, and three answers (2026-12-18).** The reader found the version
details too crowded in the opening paragraph of "What is inside the two encoders?", and asked for them
in their own Q&A. That paragraph is now "Both are transformers." A Q&A after the matrix table, "What does
ViT-B/32 mean, and which other versions did CLIP train?", gives the two parts of the name, a table of
four ViTs (blocks and width, image, patches, output), and three bullets: a smaller patch costs more, a
larger output changes the projection, and five ResNets. Two Q&As after the figure answer why text has a
causal mask and the image none (the contrastive loss does not need it; the paper kept it for a language
model), and why 8 and 12 heads (64 numbers per head on both sides). The CLS term says its input is a
learned row, the same for every input.

**C1.4.3.3, where 77 comes from (2026-12-18).** The reader read "a 77 x 512 matrix" and asked why it is
not n x 512, with n the number of tokens; the page had used n for the rows of the matrix. Now n means
only the tokens of the text, start and EOS included. Text step 1 pads the n tokens to 77 rows and says
why 77: CLIP learned 77 position rows, in every OpenAI version, and a longer limit needs new training or
stretched position rows. Step 3 splits the 77 rows into n tokens and 77 - n padding rows, with EOS at row
n. The matrix table's column is "Rows", the paragraph writes B x rows x d_model, and the figure's arrow
reads "77 ids: n tokens + padding". A sixth follow-up covers a description longer than 77 tokens.

**C1.4.3.3, why pad if only the EOS row is read (2026-12-18).** The reader doubted that padding was
needed, since only one row is read. Text step 1 now says the padding does not change the result (the EOS
row never reads it) and exists because a batch is computed as one block. Step 3 says the EOS row is
found as the position of the EOS token, not the last row, because after padding the last row is padding.

**C1.4.3.3, the text encoder's steps filled in (2026-12-18).** The reader asked for three things in the
text encoder's steps. A new step 2 turns each token into a vector (a token table plus a learned position
table, 77 x 512) before any block reads it. Step 3 says each of the two sublayers is wrapped by a
LayerNorm before it and a residual connection after it: h = x + Attention(LayerNorm(x)), then
h + FFN(LayerNorm(h)). The last step says why a 512 x 512 projection is still needed: the shared space
has its own size per CLIP version (RN50 projects 512 to 1,024), and a full matrix trained only for the
match with images separates that job from the blocks' rows. Terms gained residual connection.

**C1.4.3.3, the ViT's steps filled in the same way (2026-12-18).** At the reader's request the ViT's steps
now mirror the text encoder's five: cut the patches; turn them into vectors (a linear layer 3,072 -> 768,
a learned CLS row, a learned position table, and the LayerNorm CLIP's ViT adds before the first block);
12 blocks with the same wrapped sublayers and no mask; the last block's 50 x 768, a LayerNorm, and the
CLS row; and the 768 x 512 projection, where the first reason for a projection is plain because the size
changes. The figure's ViT box now names that LayerNorm too.

**C1.4.3.3, why CLIP's projection separates two jobs (2026-12-18).** The reader found the first version
abstract and liked this order of explanation: the two jobs the row has (inside the blocks; at the end,
the match with images), what happens without the projection (one row must do both), what happens with
it (the blocks keep any form, the projection maps the EOS row once), and why the part before it cannot
do the job (LayerNorm changes each number on its own: [a, b] can become [2a, 0.5b], never [a + b, a - b]).
Use this order when a page explains why a component exists.

**C1.4.3.3, what the CLS row is for (2026-12-18).** The reader asked what CLS stands for and why it is
added. A Q&A after "Why a causal mask" answers in the order the reader liked: the full name and where it
comes from (BERT, then ViT); the job (one vector from 50 output rows); without a CLS row (one patch's row,
or the mean with every patch the same weight); with it (attention with learned weights, about as good as
the mean in the ViT paper); and why the text encoder takes EOS (a CLS row in front sees only itself under
the causal mask).

**C1.4.3.3, the causal-mask Q&A cut (2026-12-18).** At the reader's request, the sentences on why CLIP
kept a causal mask (the contrastive loss does not need it; ALIGN's BERT; a pretrained language model or a
next-token loss) were deleted, with their Source and not-in-core entries.
The reader then asked for a sentence that changing the order of the tokens changes the meaning. It was
added with its limit stated: text is read in one direction and the causal mask follows that direction,
an image has no reading direction, and the order itself is kept by the position rows in both encoders,
so "dog bites man" and "man bites dog" differ even with no mask.

**C1.4.3.3, the reader's own mnemonic (2026-12-18).** Under "What does a transformer read? One matrix per
input." sits the reader's own summary, in Chinese, made into a rhyming chant: one matrix per sentence,
image, video and user list, one row per token, patch, frame and action; every row d_model wide, B of
them stacked; as many rows out as in, one row (EOS or CLS) taken. The Chinese is written as HTML
entities, so the file stays plain ASCII and check.py passes. Line 4 names the user's action list from
C1.4.3.4 without a link, at the reader's request: the four lines are memorized together.

**C1.4.3.3, the video trade-offs as pros and cons (2026-12-18).** The reader asked for the five-row
table (storage, order, a frame shown briefly, training, when it runs) to be shorter, in their own
pros-and-cons form. It is now the sequence model against the mean: two pros (keeps the order; learns
which frames matter) and three cons (more storage; more to train; a batch job after each retrain). The
third con says the batch job runs the sequence model again over the stored frame vectors, not CLIP.

**C1.4.3.4 review fixes (2026-12-18).** The reader approved four of eight review items. (1) Part 2's
title "from the cheapest" contradicted its own table (a transformer without the candidate, 2,500 pairs
once per request, is below target attention's 5,000), so the order is now named by what sets each
action's weight: the same for all, one learned network, the candidate, every other action. (2) "A
pretrained user vector uses causal attention" became "usually", and the train-with-the-ranker Why cell
now says why the ranker's loss trains it. (3) Attention pooling now says how its weights arise and links
to the ViT's CLS row; target attention is introduced as attention pooling with the candidate setting the
weights. (4) "What a transformer adds" now ends with the output step: one row per action, pooled or one
row kept. Not applied: the repeat in part 3, "embedding" against "vector", the mask in attention, two
missing Terms.

**C1.4.3.4, the four encoders on a video's frames (2026-12-18).** The reader asked whether the video's
two ways in C1.4.3.3 are rows 1 and 4 of the encoder table, and whether rows 2 and 3 also work. A Q&A at
the end of part 2 answers it: yes, with the two sides swapped (the ad's frames are the list, the user is
the other side), so "Reads the candidate?" becomes "Reads the user?". It sits in C1.4.3.4, not C1.4.3.3,
because C1.4.3.3 comes before the table; and at the end of part 2, not after the video sentence, because
it needs all four encoders explained first.
The So line now says why its upgrade order skips attention pooling: in the ranker, target attention is
also cheap (5,000 weights per request) and weights each action by the candidate. Attention pooling's use
is the user tower (C1.6.1.2).

**C1.4.3.4 part 1 title (2026-12-18).** "The list is built and served in five steps" became "The list
follows five rules": which actions go in and which copy training reads are rules, not steps in order.

**C1.4.3.4, organic actions and one mixed list (2026-12-18).** The reader asked whether the list mixes
all action types, and whether organic actions help an ad ranker. "Why organic actions" now gives four
reasons in bullets: the same interests (an organic item and an ad match through the CLIP vector), more
data, fresher, and the ranker's training on ad labels sets how much each counts. The follow-up "Clicks
and hides: one list or two?" now gives the reasons for one list (type in the token, order across types,
a rare type alone is mostly padding, one encoder) and its cost: frequent and organic actions push rare
ones out, fixed by merged repeats and a short separate list or reserved positions.

**C1.4.3.4 scope and links, all review items applied (2026-12-19).** (1) The question now reads "a
user's past actions"; part 1 says part 3 adds the long-term group's year of actions, and the box names
the long history as the long-term preference group (C1.4.1). (2) C1.4.1's short-term cell now matches
C1.4.3.4: recent actions of every type, such as the last 50, not only this session's clicks. C1.6.1.2
says why its session list holds only ads (it reads the ad ID table) and that organic actions can join
through their CLIP vectors. (3) The box's part 3 opens with the rule "what an encoder reads sets where
it runs", the link from part 2's "Reads the candidate?" column. (4) Part 4 is titled "Where it runs sets
how it trains". (5)-(8): the repeated "only the ranker can run them" cut; "long-history embedding"
became "vector" in all four places; SIM's vector named in how they combine; the mask in attention; two
Terms (attention pooling, bidirectional attention).
Found while checking: C1.6.2.2's ranker input said "the ads clicked in this session ... the mean of their
ID rows", against C1.4.3.4's ranker list. It now reads "the user's recent actions, organic ones
included, ... the mean of their tokens". The user tower's ads-only session list (C1.6.1) stays, with its
reason stated in C1.6.1.2.

**C1.4.3.4, "Why organic actions" shortened (2026-12-19).** The reader found four bullets too long. They
are now two, matching the lead sentence: the same interests (with the CLIP match and the training on ad
clicks that sets how much each counts), and far more and fresher (the 1% CTR arithmetic).

**C1.4.3.4, the token's size (2026-12-19).** The reader asked whether the joined token is a vector or 3
numbers. Each step now gives its row size by the rule of C1.4.3.1 (ad ID 64; 5 action types, 4; 8 time
buckets assumed, 4), and step 4 says the rows are joined end to end into 72 numbers.

**C1.4.3.4, SIM against DIN (2026-12-19).** The reader asked whether SIM and DIN are the same thing. The
SIM paragraph now ends: SIM is target attention (DIN) with a search before it, as the funnel puts cheap
retrieval before the costly ranker.

**C1.4.3.4, how to choose (2026-12-19).** The reader asked whether the chat answer on which encoder
industry uses, its trade-offs and how to choose was in the Why expansion; it was there only in pieces
(the box table, the gaps in part 2, the rule in part 3, the So line). A section "How to choose" now sits
before "What goes wrong": what published systems use (with the caveat that internal choices are mostly
not public), a trade-off table with a last row of published examples and their companies, and three
questions in order (which model, which gap, can the system pay). Each example was checked against its
paper on 2026-12-19; claims about what companies run internally are avoided.

**C1.4.3.4, the encoders by three gaps (2026-12-19).** The reader saw that the four encoders differ on
three things: different weights for actions, a different vector per candidate, the order. Part 2 is now
built on them. The box table's columns are the three gaps and the cost (the How and Reads-the-candidate
columns are gone; a vector per candidate is the same fact as reading the candidate). In Why, the mean has
three gaps, not two (the old first gap mixed gaps 1 and 2), and each encoder's heading names the gaps it
closes. The trade-offs table, with the three gaps as its first rows, and "What published systems use"
moved from the end of the topic to the end of part 2, so the summary comes right after the four
encoders; "How to choose" keeps only the three questions, named by gap. The video Q&A says the three gaps
carry over to frames.

**C1.4.3.4, a figure of the four encoders (2026-12-19).** The reader could not picture target attention
or how the shapes change. viz-C1-4-3-4-encoders (generated by a scratch script) sits after the mean's
three gaps: four lanes turn the same 5 x 72 list into 1 x 72, each lane labelled with its shapes, bars
for each action's share of the weight, and an output box per lane. Two controls show the gaps: the
candidate switch (B or C) changes only target attention's weights; reversing the order moves the
weights with their actions, so only the transformer, with its fixed position rows, reads a different
input. The shares are an illustration, said in the caption; the mean's 1/5 is computed.
Under the figure, "All four are weights times the list" gives the shapes in one table: weights (1 x 5;
1 x 5 per candidate; 5 x 5 per layer) times the 5 x 72 list gives 1 x 72 (100 x 72 for 100 candidates;
5 x 72 pooled for the transformer), and target attention's small network reads 72 + 64 = 136 numbers.

**C1.5 Note on the offline-online gap: groups D and E (2026-12-19).** The reader met "groups D and E"
in the Note and could not find them: the Note named only groups A to C, and its links (A7.2.2, A7.8.2)
teach only those. The Note now says the reasons fall into five groups, names D (the rest of the system
removes the gain) and E (the A/B test cannot see the gain) with a link to A7.8.4, and the "So" bullet
no longer calls A7.8.2 the full list. A7.2.2 is unchanged, so it still has no forward reference.

**C1, the links to Section B and three corrections (2026-12-27).** The work on C2 and C3 (P39) found these
problems on C1, and the reader asked for them to be fixed. This entry uses the new section letters.
- **Links to other pages.** C1 had 11 links to B1.3.6, B5.4.6, B5.8, B7.2.2, B7.2.3, B7.8.2 and B7.8.4. A
  Section C page links to no other page (LEARNING-DESIGN.md, section 7), so C1 now says what each link led to:
  - The Note of C1.5 names the reasons of groups D and E, and of group A, itself. So the reader who looked for
    groups D and E still finds them. It also names survivorship bias, and says what sample vs population means.
    A Source line cites core B7.11.
  - C1.5.1.1 has its own example of IPW, with two ads: a plain average CTR of 1.2% where equal exposure gives
    2%. It takes the place of "a naive 14% becomes 30%", which was worked only on the B7 page.
  - The Terms of C1.2.1 still say that the wiki writes pCTR and pCVR (P24), with no link.
- **C1.6.3.1.** The Why block had no closing tag since 2026-12-23, so Terms and Follow-ups were inside it. They
  are blocks of their own again.
- **C1.6.4.2.** The Terms, the first follow-up and the Source line still had the PFFN of P32, one matrix. They now
  follow P34: a small FFN with two matrices and two biases, built from the user's features.
- **The link graph.** Nine links of the text were missing from `tree-data`, and three links of `tree-data` had no
  "see" in the text. Both now agree: 135 links.

**C1.5.1.1, the biases by cause, kind and fix (2026-12-19).** The reader asked whether the four biases
cause the gap between training and serving, or come from it. The box now starts with the cause (the
log is written by the old model), puts the four biases in two kinds (winners only and position make the
data differ from serving now, in the rows and in the labels; the feedback loop and popularity make the
difference grow with each retrain), and gives one fix per bias in a table with what each fix cannot do;
"So" names exploration as the main fix, because it is in three rows. The position feature's three
sub-points moved from the box to a new "How each fix works" in Why. IPW now names its two probabilities
(core A2.4): P(shown) corrects winners only, P(seen | slot) corrects position; before, one phrase
("shown in that slot") mixed them. The Example walks ads X and Y through the four biases, one step each.

**C1.5, the rest of the branch checked one topic at a time (2026-12-19).** The reader asked for a
check of each topic after C1.5.1.1. The frame of the branch (label, features, days, probability)
stayed. The changes, by topic:
- C1.5.1 table: the fix column of C1.5.1.1 follows its new box (exploration first, as the main fix).
- C1.5.1.2: the clicked share is "1% at the assumed CTR" in the box; the example's own share (2.1%) is
  no longer called 1% in Why. The joint label predicts CTCVR directly (core A1.2), not "pCTR x pCVR".
  "So" names the design's choice, two heads (ESMM), which the ranker uses: it trains the product and
  keeps a CVR head with its own calibrator. Why shows the two fixes on the S1/S2 example (25 / 1,000,000
  = 0.000025; pCVR = 0.000025 / 0.0025 = 0.01) in place of four bullets that repeated the box.
- C1.5.1.3: the four window rules (a copy of C1.3.1) became one sentence; "new ads are hit hardest" is
  said twice, not three times; the 2.1% of a recent 0 is tied to the delay model.
- C1.5.2.1: the box follows the question's two parts: the first score (content, ID row, counters, a new
  advertiser, the vector in retrieval), the first labels (exploration, retrain), then the check
  (calibration on new ads). "Ads expire" is headed as why content features carry most of the weight.
- C1.5.2.2: the missing-value default is in the preprocessing row of the table; detection is step 3;
  "So" is one sentence; the feature store Term says it keeps the history, read point-in-time for
  training and latest for serving.
- C1.5.3.1: the box is the three ways the future enters (rows, labels, features), one rule each, then
  the candidates (not leakage) and the score; "why AUC alone is not enough" has its own heading in Why.
- C1.5.3.2: three kinds and one symptom; the reading of the checks and the response are one table
  (signal, kind, response), with the skew response added from Why.
- C1.5.4.1: the rules come before "So"; class weight and focal loss are introduced in the box before the
  rules use them; Why explains class weight once.
- C1.5.4.2: the box gives the reason first (the prediction sets the price), and for click-priced ads it
  says an error on one ad changes the winner or the price. The D, E, F example in Why says pCTR and pCVR
  are both 2 times too high (every value 4 times), so the 3-times cost no longer reads against the
  2-times bound, which was for pCVR alone.

**C1.5.1.1, the same facts once (2026-12-19).** The reader asked for a shorter topic with the same logic
and no lost detail. The order stays; each repeated fact is now said once. Box point 1 gives only the
cause ("the old model wrote the log, so it chose every row and every position"), since the question
line already says what the log holds. In Why, the Example and the list "Four biases, in two kinds"
became one list: each bias is its step on ads X and Y plus the details only the old list had. The
follow-up on the serving position and the one on offline metrics were removed; their extra half
sentences moved into Why. The IPW bullet "neither one helps an ad never shown" (also in the table and
in What goes wrong) and the last sentence of the follow-up on exploration rows (also in the follow-up
on logging) were removed. About 11% fewer words (1,306 -> 1,164 visible words).

**C1.5.1.1, a follow-up on the feedback loop and popularity bias (2026-12-19).** The reader asked how
the two differ. The new follow-up (first of four) says the loop is the mechanism and popularity bias one
result of it, then compares them by the variable (any variable against past impressions; a user's
sports interest as a loop with no popular ad), the paths in (training rows only, against also count
features: ad X with 10,000 clicks at 1% CTR outscores ad Z with 15 at 1.5% on total clicks, through a
real-time counter with no retrain), what is wrong (all of the loop's tilt, only part of popularity) and
the fixes. The count-feature path is listed in partc-not-in-core.md (C1 now 73).

**C1.5.1.1, exposure tracking in "How each fix works" (2026-12-19).** The reader asked for it there.
The new bullet says it measures the loop and popularity bias and does not correct them; what it counts
after each retrain (the impression share of new ads and new advertisers, and catalog coverage); what a
fall across retrains means (illustrative 8%, 6%, 4%); why it is cheap (impressions only, no labels);
and what it triggers (more exploration, or a check of the count features).

**C1.5.1.1, a follow-up on why P(shown) is logged (2026-12-19).** The reader asked for it. It replaces
the follow-up "What must be logged for the exploration rows?", whose two facts it keeps, so the fact is
said once; it comes after the follow-up on how exploration rows are used. It names the two steps that
use P(shown) (the training weight; offline evaluation, A7.2.3), why it is logged at decision time (the
pool, epsilon and policy change; logged with the policy version and a flag for the exploration rows),
and what is lost without it.

**C1.5.1.1, a follow-up on why exploration traffic and why IPW (2026-12-19).** The reader asked for it.
One follow-up (third of five, before the one on how exploration rows are used) compares the two in a
table, in the order the reader liked (2026-12-18): the job, without it, with it, why the other cannot
do it, and the cost. Exploration creates rows that IPW cannot (P(shown) = 0 gives no row); IPW lets
the 99% of ordinary rows train with the 1% of exploration rows. So they work as a pair.

**C1.5.1.2, a follow-up on two heads trained on all impressions (2026-12-19).** The reader trains two
heads on all impressions and asked whether the bias is then gone. The new follow-up (last of five)
says it depends on the conversion loss, not the input data, and compares three setups on the S1/S2
example: a masked CVR loss (still biased: 42,500 of 2,000,000 rows, S2 at 3% against 1%); unclicked
rows labeled 0 (no bias, but the head is CTCVR, so a product with pCTR counts the click twice); and
ESMM (no bias). It ends with the check (which rows, which output), that a separate model and a head
share the bias, and that ESMM removes only the click step (the auction step and delays remain).

**C1.5.1.2, what IPW trains on (2026-12-19).** The reader asked about the unclicked rows under IPW, and
then why the box said all three fixes "train the conversion task for all impressions". That sentence
was wrong for IPW, which trains on clicked rows only. The box now says each fix makes the conversion
task stand for all impressions: the joint label and the two heads train on all impressions, and IPW
weights each clicked row to stand for the impressions like it. The IPW row of the table says it uses
clicked rows only, and its cost adds the assumption that unclicked impressions with the same features
would convert like the clicked ones (general practice, listed in partc-not-in-core.md; C1 now 74).
The same phrase in the C1.5.1 table was fixed too.

**C1.5.1.2, clipping the IPW weight (2026-12-19).** The reader asked what fixes "a small pCTR gives a
very large weight". The follow-up "Why not just weight the clicked rows by 1 / pCTR?" now says why the
variance is large (25 conversion rows, each counted 400 times) and gives the fix from core A7.2: clip
the weight at M. With M = 100, S2 carries 20% of the weight instead of 50% (2,500 x 100 = 250,000 of
1,250,000): a little bias for much less variance. M is chosen on held-out data by log loss; ESMM needs
no weight. The Source line cites the A7.2 section; choosing M by log loss is general practice (C1 now 75).

**C1.5.2.1, cold start for new users, new ads and new advertisers (2026-12-19).** The reader asked for
three kinds of cold start, each with its handling, and named three ideas to include: several retrieval
sources (popularity, item-based, content-based, search-based), with each kind leaning on different
ones; asking a new user for interests at sign-up; and simple sources first, moving to the two-tower
model as interactions arrive. The topic was rewritten around them.
- The box: 1. the three kinds, what each lacks and what exists from the first request (table); 2.
  retrieval, the six sources and what each returns for a new user and a new ad, with quotas that shift
  by segment (table; a new advertiser's ads follow the new-ad column); 3. the ramp per kind, at about
  10 and 100 actions for a user and about 100 and 1,000 clicks for an ad (core A4.8; illustrative);
  4. first labels (exploration) and the check (calibration per segment).
- Additions to the reader's frame, all from core A4.7 and A4.8: the sign-up categories as a sixth
  source (the category channel), lookalike users, why a source returns nothing (no lookup key), and why
  a user recovers within a session (the user tower runs per request) while an ad waits for a retrain.
  Organic likes reach a new user through content-based retrieval (their CLIP vectors as queries), not
  through the user tower, whose list holds ad actions (C1.6.1.2). The popularity source adds to popularity
  bias, so its quota shrinks as actions grow.
- P1 still holds: popularity and the category channel are cold-start sources for a segment, merged by
  quota, not a baseline step before the two-tower model.
- Nothing of the old topic was lost: content, the starting ID row, the smoothed counters, the retrieval
  vector, exploration, the retrain, the calibration check and the three old Why paragraphs are in the new
  places. The follow-up "How many impressions until the two-tower model learns a new ad's ID?", which
  repeated the Example, became "A new user opens the app for the first time. Where do the candidates
  come from?".
- C1.5.2 is now "Features: new users and ads, and skew", with its question, parts table, tree-data
  entry and the Features bullet of C1.5 in step; tree-data gained the link C1.4.1 -> C1.5.2.
- "Works: it needs nothing from the user" (of popularity) tripped the guard for the old content-based
  defect, so the cell says "it is the same for every user in the country".

**C1.5.1.2, the box and follow-ups brought in step with the added follow-ups (2026-12-19).** After several
follow-ups were added, the reader asked what logic needed updating. Changes: the box says why the bias
needs a non-random click ("if the click were random, the clicked rows would only be fewer, not
different"); the sentence above the fixes table no longer repeats the IPW row; "So" adds that two
heads alone are not enough (the conversion loss must be on the product over all impressions); the
joint label's 0.05% is "at the assumed rates". Why shows all three fixes on the S1/S2 example, IPW
included (weights 25 and 400, each kind carrying 1,000,000; the 997,500 unclicked S2 rows stood for by
the weights). The follow-ups went from five to four: the two-heads question comes first; the two IPW
questions became "What are IPW's two weaknesses, and their fixes?" (calibration; variance and the
clip); "Does the joint label remove the bias?" became "Joint label or two heads: which one, and why?".
The topic grew from 1,580 to 1,678 visible words, mostly the IPW item in Why.

**C1.5.2.1, bullets in the table of the three kinds (2026-12-20).** The reader asked for the table cells
of box part 1 as bullets, not run-on text (P7). Each cell is now a short lead-in and a list: what is
empty for a new user, what a new ad lacks, and what each kind has from the first request. A single
point stays a sentence. The wording is unchanged.

**C1.5.2.1, social-graph and geo-based retrieval in the sources table (2026-12-20).** The reader asked
for both. Social graph: the ads of the advertisers the user follows, and ads clicked by the accounts
the user follows (core A4.7's graph 2-hop); it works for a new user who follows accounts before the
first click (C1.4.1), and only partly for a new ad (its advertiser's followers; a new advertiser has
none). Geo-based: a spatial index over ad locations, queried with the request's city or consented
precise location (C1.4.1); it works from the first request for a new user, and from creation for an
ad with a location. The follow-up "Where do the candidates come from?" names both. Logged in
partc-not-in-core.md, because core has these channels for videos only.

**C1.5.2.1, the sources table ordered and colored (2026-12-20).** The reader asked for the order
two-tower, item-based, content-based, popularity, geo-based, sign-up categories, search-based, social
graph, with the sources that work best for a new user in red and for a new ad in blue. Red (New user
column): popularity, geo-based and the sign-up categories, which work from the first request for every
new user. Blue (New ad column): content-based and search-based, which work from the ad's creation.
Conditional cells stay plain: content-based for a new user is thin, geo-based for a new ad needs a
location, social graph needs follows. A line under the table says what the colors mean. The box's
quota sentence and the first step of the new-user ramp now name geo-based retrieval, and say that
content-based retrieval adds some candidates rather than carrying them. The colors are two classes in
assets/style.css, .t-red and .t-blue, bold and with a dark-mode value.

**C1.5.2.1, the first step of the new-ad ramp in three bullets (2026-12-20).** The reader asked what
the step meant. It packed three inputs into one sentence and did not define the ID row or say why
computing the vector needs no retrain. It is now three bullets: content (known at creation); a
starting ID row (the ad's row in the embedding table, normally learned from its own clicks, started as
the mean of the k nearest ads' rows by CLIP embedding); a smoothed CTR (2% at 0 impressions and 1.7% at
0 clicks in 20, with C1.4.2's advertiser rate of 2% and a = 100). A closing sentence says the ad tower
computes the vector with its trained weights and changes none of them, so the ad enters the ANN index
with no retrain.

**C1.5.2.1, a short version of the new-ad path (2026-12-20).** The reader found the step detail
complex and asked whether "content-based retrieval first, then the two-tower model" is enough. It is
the main line; two points complete it: exploration gives the first clicks, and the ranker scores the
ad from content features and a smoothed CTR. At the reader's request, the three-sentence version now
opens the New ad item of the ramp, before the steps, which are its detail. The starting ID row and
the embedding-only updates are deep dives for "how do you shorten the wait".

**C1.5.2.1, the New ad item in the order an ad moves through the system (2026-12-20).** The reader
was confused by the item: it listed inputs under "First request", did not say which models read the
ID row, and named exploration only in the short version. Now: the short version says why exploration
is needed (the first score is a guess, so the ad may keep losing the auction and never be shown), "as
more clicks accumulate", and "a CTR smoothed toward its advertiser's rate"; then six steps: 1. at
creation, the three inputs (the starting ID row read by the ranker and by the ad tower, each from its
own table); 2. retrieval by two paths, content-based and two-tower, and whom each reaches; 3. scoring,
which decides the auction; 4. first clicks from exploration, with 80 clicks in 2,000 impressions
reading 3.9%; 5. about 100 clicks; 6. about 1,000 clicks; and a So. "Borrowed ID row" was drafted and
dropped: the page calls it the starting ID row everywhere, one name for one thing.

**What trains an ID row, said one way (2026-12-20).** The reader asked whether the ID row is the ad ID's
embedding (yes: the vocabulary maps the ID to a row, and the row is looked up) and why it has to do
with clicks if clicks are a separate feature. The answer: the click is the label that trains the row;
the smoothed CTR is the separate feature; the row learns who clicks the ad, which one CTR number
cannot hold. "Learned from the ad's own clicks" was imprecise, because unclicked impressions train the
row too. Six places now say "its own impressions and their click labels": the starting-ID-row bullet
of C1.5.2.1 (with why unclicked impressions count), its step at about 100 clicks, the Why paragraph on
similar ads, the follow-up on the k nearest ads, the New ad row of the three-kinds table ("No
impressions or clicks yet"), and the C1.6.1 table on what a retrain must bring in. Counts that gate a
step ("about 100 clicks") stay in clicks, because the positives are the scarce part.

**C1.5.2.1, why a user is personalized within a session and an ad waits for a retrain (2026-12-20).** At
the reader's request, the Why paragraph was rephrased around one contrast: the user's new information
goes into an input (the action list, read by the user tower at every request), the ad's into a weight
(the ID row, changed only by training). Bullets: the user, the ad, a 10:00 / 10:01 example, and the
ad's counters, which are inputs and update within minutes. The summary line of the Why block follows.

**C1.8.3, monitoring in three groups (2026-12-20).** The reader asked whether the deployment monitoring
covers system health, model health and the metrics named in C1.5. It did not: latency and errors were
checked only before the launch, and half of C1.5's checks were missing. Box part 2 is now three groups.
System health: p99 of the ranker and the ad path against the C1.2.5 budgets, errors and timeouts, model
and index age against the retrain interval, counter freshness (C1.4.2). Model health: coverage, served
against training values (C1.5.2.2), PSI on feature histograms and the segment mix (C1.5.3.2), score
distributions, calibration per head and segment with new users, new ads and new advertisers named
(C1.5.2.1), the 1-day pCVR ratio, label volume. Business: spend rate, revenue per 1,000 impressions,
negative feedback, the share of impressions to new ads and new advertisers and the cost of exploration
slots (C1.5.1.1). The Why table has a Group column and 16 rows. Tree-data gained C1.2.5, C1.4.2 and
C1.5.3 -> C1.8.3.

**C1.3.1, the exploration fields of the record (2026-12-20).** The reader asked whether the impression
log logs the exploration flag, the policy and P(shown). It logged only "P(shown), when the ad was
picked at random", which C1.5.1.1 contradicts on two points: it also logs a flag and the policy
version, and it weights every row by 1 / P(shown) when exploration and auction rows train together.
The record table now has a row for the exploration flag and the policy version, and P(shown) is logged
for every row, for that weighting and for offline evaluation. The Why list of per-row values follows.
No link to C1.5.1.1, which comes later on the page.

**C1.5.2.2, the four causes of skew worked one by one (2026-12-20).** The reader asked for the chat
explanation of the causes-and-prevention table in the page. The Why block now has one part per cause,
each with why it happens, an example and the prevention: 1. two implementations (7 full days in SQL
against 7 x 24 hours in the service; at 10:00 they cover different hours); 2. different freshness (a
new ad with 500 clicks by noon reads 0 in a nightly training row), with "the mismatch is the problem,
not the age"; 3. preprocessing (vocabulary row 87 against 203; ln against log10, 4.6 against 2.0; the
median against 0); 4. values recomputed later (120 at the impression against 5,000 a month later, and
the row's own click as a leak), with log and wait. Then why logging is the strongest prevention and its
limit (a new feature has no logged history), a four-row summary table, the detection paragraph, and
What goes wrong. The old Example, the log10 paragraph and the missing-value paragraph were merged into
causes 2 and 3; the retrain point stays in its follow-up only.
- Follow-up the same day: the C1.8.3 alert table now matches the C1.5.2.2 follow-up on detecting skew.
  "Served against training values" alerts when a feature's share of rows with a value, its mean or its
  distribution differs from training; "Feature coverage" alerts on a sudden drop against its recent
  level, the sign of a broken upstream job.

**C1.5.3.1, one story: test the way the model serves (2026-12-20).** The reader asked for the gap to be
explained by two points: the model at serving was itself trained with a gap, so the test should match
serving; and training labels must not hold conversions from the test days. The box now runs: 1. the
principle (test the way the model serves; the future enters through rows, labels and features); 2.
rows, split by time; 3. labels, the 7-day gap with two reasons (serving has the same gap; training
labels stay out of the test days, with a landing page that breaks on day 24) and complete test labels;
4. features; 5. candidates; 6. the score; and a So that restates the principle. Why gained the gap on
an ASCII timeline. The follow-up "Why must the gap be as long as the attribution window?" repeated the
box and became "Production retrains every few hours. Does the conversion model really serve with a
7-day gap?" (yes, if it waits for complete labels; with a delay fix, the test reads labels as of the
cutoff and applies the same fix). Both reasons are in core A2.6 (Leave a gap where labels are delayed).
- Later the same day the reader still found it scattered and gave a frame: what leakage is, its three
  sources with prevention, the checks that detect it. The box now runs: 1. what leakage is, with the
  principle (test the way the model serves); 2. three sources in one table (rows, labels, features)
  with the prevention for each, then the two reasons for the 7-day gap; 3. detect leakage, a table of
  five checks (offline gain against the last model, offline against online, one feature too strong,
  training values against logged values, timestamps against the cutoff); 4. the rest of the offline
  test (candidates, score); So. Why follows the numbers, with a part 3 that runs three checks on ad P's
  recomputed CTR. The follow-up "Offline AUC jumps..." moved into the box; "Why split by time and not
  at random?" became "Why not k-fold cross-validation, and what replaces it?" (a rolling backtest, core
  A2.6). Three of the checks are logged in partc-not-in-core.md.
- The detection table was too long for the box. Part 3 is now two sentences: the sign is an offline
  gain that is too large (far above the last model's, or missing in the A/B test); to find the source,
  look for one feature that is far too strong and compare its training values with the logged ones.
  The timestamp check was dropped.
- The reader asked whether "one feature far too strong" means feature ablation. Yes, in two steps:
  permutation importance first (shuffle one column in the validation set, no retrain), then an
  ablation of the suspects (retrain without them), with correlated features removed as one group (core
  A3.1, Measuring Feature Importance). The box sentence names both; Why part 3 on ad P shows them.
- Part 4 of the box ("The rest of the offline test") read as loose ends. It is now titled by the
  problem it solves: "Two more ways the test can differ from serving, even with no leakage", whose
  offline numbers then do not predict the A/B result. Its bullets are named by the problem too:
  "Candidates that serving could not show" and "A score that reads only the order". Why part 4 follows.
- Part 4 of C1.5.3.1 (candidates and the score) was not about leakage and repeated C1.8.1, so it moved
  out. C1.5.3.1 is now "Data leakage", asking how the future leaks into training and how to prevent
  and detect it, in three parts: what it is, three sources with prevention, detection. Removed with
  part 4: Why's "Why AUC alone is not enough" (C1.8.1 has "Read AUC and log loss together" and the 2x
  case) and its A1.1 citation. Moved to C1.8.1: the What goes wrong item on the eligibility filter and
  the follow-up on a campaign that ended on day 25 (C1.8.1 now has seven follow-ups and cites A1.1).
  The Terms for log loss and AUC stay in C1.5.3.1, because its detection uses AUC and C1.6 cites them
  there before C1.8 is reached. The TOC entry and the C1.5.3 parts table follow the new title.
- C1.5.3.2 (Drift) now follows the structure of C1.5.3.1: 1. what drift is (against leakage: leakage
  makes the offline numbers too good from the start, drift makes a good model worse over time; skew
  and the feedback loop look like drift and a retrain fixes neither); 2. three kinds, with the response
  in the kinds table; 3. detect at two speeds, with prediction drift moved from the kinds table to the
  hourly checks as a symptom, and a Signal | Kind table whose last row is "not drift". Why follows the
  numbers (drift or overfitting and the look-alikes; the holiday sale; why PSI cannot find concept
  drift). The PSI follow-up moved into Why and became "How often should you retrain, and how do you
  decide?" (core A8.5 Cadence by domain; the fixed-model test is general practice).
- The reader's own frame for drift: "serving data moves apart from training data as time goes, since
  users' preferences and ad content patterns shift over time". Part 1 of C1.5.3.2 now opens with it,
  as bullets: Definition (in the reader's words), What changes (the ads, what users want from the same
  ads, the overall rate; one kind each in part 2), Not leakage, Look-alikes.
- The reader listed six methods for drift (time features, freshness and trending, recency-weighted
  loss, sequence models, retraining and online learning, recalibration) and asked for a summary. It is
  a C1.5.3.2 follow-up, "Which methods handle drift, and where does each act?", grouped by what each
  method changes: the inputs (works at the next request), the weights (waits for a retrain), the output
  level. All six are in core A2.5, Handling Temporal Drift.
- The reader checked the drift signals of C1.5.3.2 against the C1.8.3 monitors. Feature histograms,
  segment mix, score distribution and predicted against observed were there; accuracy was not, so
  concept drift (stable inputs, accuracy down) had no monitor, and the calibration row's "while AUC is
  stable" read a number nobody tracked. C1.8.3 now monitors log loss or NE and AUC per head on recent
  days with complete labels, in the box and as a Model row of the Why table.
- Part 3 of C1.5.3.2 was rewritten as the chat explanation the reader understood: two kinds of
  checks that differ in one thing, whether they wait for the labels. Without labels: fast, sees only
  the data (feature histograms by PSI, segment mix, score histogram as a symptom), and blind to concept
  drift. With labels: sees whether the model is still right, but late (accuracy; predicted against
  observed, 5% against 7%; clicks in minutes, conversions after 7 days). Then a table with one column
  per kind of check names the kind. Why part 3 now works PSI out on "ad category" (20/50/30 to
  40/40/20, PSI about 0.20), since the box now says why PSI misses concept drift.
- "Against the level at launch" was vague. The accuracy check in C1.5.3.2 part 3 and the C1.8.3
  accuracy row now compare NE and AUC on recent days with the same model's numbers in its first days
  of serving: the offline score differs from live numbers for other reasons, and raw log loss changes
  with the base rate, which NE removes.
- The reader could not remember the signal table of C1.5.3.2 and asked for a grouping. It is now two
  steps, with the memory line "first our own system, then the world; our system has three pipelines,
  the world three things". Step 1 (not drift): the features (bug or skew), the labels (a broken label
  pipeline, which looks like base-rate drift), the training loop (feedback loop), each with its fix.
  Step 2 (drift): the inputs (input drift, or input drift the model already handles), the order
  (concept drift), the level (base-rate drift). Then two problems the tables cannot catch, because
  they were there from the first day: overfitting and skew present from launch.
- C1.5.4 in the reader's order (what it is, causes, fix, check), with each fact said once.
  C1.5.4.1: 1. the problem (compute on easy non-clicks; 0.5 conversions per batch), 2. the fix
  (downsample), 3. its side effect and the correction (r = w), 4. a table comparing downsampling, a
  class weight and focal loss (rows read, level at a 1% rate, way back to the real rate), then r = w / k
  and why downsampling at billions of rows, 5. two rules. Why follows the numbers; the follow-up
  "class weighting or downsampling?" went into part 4. C1.5.4.2: 1. what calibration is (predicted 2%,
  about 2% clicked) and why ads need it, 2. a new table of what moves the level (downsampling and
  friends, clicked-only pCVR, late conversions, base-rate drift, a retrain), 3. how to calibrate, with
  "refit after every retrain" moved here from the check, 4. how to check, with the two traps of the
  ratio (an overall 1.0 hides segments; a base-rate model also scores 1.0). Removed as repeats: two
  What goes wrong items, the base-rate drift paragraph in Why, and the follow-ups "Why add a
  calibrator?" and "The overall ratio is 1.00. Are you done?". The C1.5.4 root no longer lists causes.
- The reader found C1.5.3.2 too long for an interview (785 words in the box) and asked to trim it.
  The box is now the two-to-three-minute answer (353 words): 1. what drift is (definition, what
  changes); 2. one kinds table with Kind, Ads example, Sign and Response, so the separate signal table
  went away; 3. two kinds of checks as two bullets; So. The depth moved, not deleted: Not leakage, the
  look-alikes and the problems from the first day to Why part 1; segment mix, prediction drift, 5%
  against 7% and NE against raw log loss to Why part 3; the three-pipeline table and the memory line
  to a follow-up "How do you tell drift from a problem in your own system?" (replacing "The score
  histogram moved overnight"); input drift with stable accuracy to a follow-up. NE is now in Terms,
  because C1.8.1, which defined it, comes later.
- The reader asked how to tell leakage from overfitting. It is a C1.5.3.1 follow-up: ask which score
  is wrong (overfitting: only training; leakage: training and the offline test together), with 0.20
  against 0.45 log loss and 0.92 against 0.65 AUC, and a three-row table that adds drift: overfitting
  shows offline, leakage at launch, drift over the weeks after launch. The fixes do not swap.
- C1.5.3.2 Why, reorganized. Part 1 is one table of five problems that make a model worse than
  expected (leakage, overfitting, skew, feedback loop, drift), with When it shows, How to tell it from
  drift and Fix, then the overfitting test with its loss table and one line on what the monitors
  cannot catch (problems present from the first day are in the baseline). Part 3 follows the box: the
  checks without labels (segment mix, prediction drift, PSI worked out), then with labels (NE, 5%
  against 7%). What goes wrong keeps only the two items the table does not already say.
- C1.5.4.1 again, box, Why and follow-ups. The box now runs problem -> which method -> how -> the
  level -> rules: part 2 is a table of the three methods against the two costs of part 1 (rows read,
  conversions per batch), so the reason for downsampling follows the problem; part 4 keeps only the
  level and the way back, with r = w / k. Why gives the mechanism the reader lacked: every exact
  correction is one step on the odds (1 / w, k, k / w), focal loss is not (18 times at 1%, 4 times at
  8.5%); and the conversion head with two ads (odds 51 and 21 times). Follow-up "Why keep all clicks"
  (the box answers it) became "Why not upsample the clicks instead?" (core A2.3). Odds is in Terms.
- C1.5.4.1 Why, reordered to follow the box: 1. the problem; 2. new, which method by how rare the
  positives are (30% against 1% at billions of rows, core A2.3) and two traps of a class weight (few
  positives per batch, counting the rarity twice with a task weight); 3. choosing w; 4. why correct
  (50 times), one step on the odds, where the formula comes from (a row is kept by its label alone, so
  every row's odds grow by 1 / w; the formula is that step written with p, checked on a 5% ad), a stale
  w; 5. the conversion head and evaluation. The reader asked where the formula comes from.
- The reader asked how to say the downsampling correction aloud in an interview. The 30-second
  spoken version is the first C1.5.4.1 follow-up, "How do you explain the correction in one breath?":
  why downsample, the side effect, why it must be undone (the price), the exact fix on the odds, and
  storing w with the model. It says why before how, and the formula in words.
- C1.5.4.1 Why part 4 no longer says twice that downsampling multiplies the odds by 1 / w: it runs
  why correct, where the formula comes from (label-only sampling, every row's odds times 1 / w, the
  formula as that step, the 5% check), the same step for a class weight (k, and k / w for both), focal
  loss has no such step, a stale w. The Why line on evaluation went, because the follow-up says more.
  Follow-ups now follow the box: one breath, upsampling (part 2), evaluation (part 5).
- The reader wrote the correction as p_actual / ((1 - p_actual) x w) = p_predicted / (1 - p_predicted)
  and asked to see how corrected = r x p / (r x p + 1 - p) follows. Why part 4 now solves that
  equation in three steps (multiply by w; solve odds = o for p_actual; put o back and clear the
  fraction), names p = p_predicted, corrected = p_actual, r = w, and keeps the 5% check.
- C1.5.4.1 part 4 now opens in spoken words, as the reader asked: downsampling changes the click rate
  in the training data from 1% to 50%; the model learns that rate, so it predicts about 50%; to match
  the real 1%, correct the predictions back, once. "Correct" is kept, not "calibrate", because the
  page keeps "calibrate" for fitting a calibrator on held-out data.
- The reader listed the pros of downsampling as less data and an easy formula. C1.5.4.1 part 3 now
  ends with "Pros and costs of downsampling" as nested bullets: pros (2% compute; enough positives
  per batch, which a class weight cannot give; the dropped rows are mostly easy; the exact formula,
  which a class weight also has, so it is no edge) and costs (hard negatives dropped too, so w trades
  compute for data; the level must be corrected once; the conversion head and evaluation; little gain
  at mild imbalance). So now names the full batches as well as the compute.
- C1.5.4.2 part 3 now runs in the order a calibrator lives, because the reader asked whether
  calibration is used at serving: 1. fit, offline, after every retrain, per head, on held-out data at
  the real rates, not the training rows (core A7.5), with the method table; 2. ship with the model;
  3. apply at serving, after each head and before the auction; 4. refit alone for base-rate drift.
  Why: the conversion-bids case is flat prose, not three nested bullets; What goes wrong now holds
  only failures the box does not state (a calibrator fit on the training rows; a new model with the
  old calibrator). Follow-up "Every pCTR is 2 times too high" (Why answers it) became "Why keep the
  calibrator as a separate step, instead of inside the model?".
- C1.5.4.2 part 3 again. The reader asked whether the calibrator can be fit on the validation set,
  with a gap, and found the four steps scattered. The part now opens with the whole story in one
  sentence (learned offline, shipped with its model, used on every request, updated alone), the steps
  have spoken titles (learn the mapping on data the model has not seen; ship it with its model; use
  it on every request; update it alone when the level drifts), and the method table follows the list
  instead of breaking it. Why part 3 adds "Which days to fit on": validation days after the training
  days with the test's 7-day gap, only closed label windows, never the test days.
- C1.3.1 against the new C1.5.4.2: the Why said the calibration map changes only at a retrain, but
  C1.5.4.2 refits it alone between retrains. The map now has its own version, in the box ("The
  output") and in the Why (each row logs both versions). The record gains "raw head outputs, before
  calibration", so the calibrators can be refit on the newest complete days without running the model
  again; the Per row list names them too.
- The reader liked the chat summary of the calibrator ("one sentence, then four short steps") and
  asked for the same style on the page. C1.5.4.2 part 3 is now one sentence on what a calibrator is,
  then four one-line steps: learn it on data the model has not seen; ship it with its model; use it on
  every request; refit it alone when the level drifts (a new calibration version of the same model).
  The reasons moved out of the steps; Why already holds them (which days to fit on; What goes wrong:
  the training rows, the old calibrator). Style to reuse: one summary sentence, then short numbered
  steps, each a bold spoken title and one line.
- C1.5.4.2 Why part 3 gains "How Platt scaling works", asked for in simple, clear language: what it
  is (a logistic regression with one input, the logit z; a and b fit by log loss), a four-row example
  of a too-confident conversion head (a = 0.8, b = -0.5, checked on the 50% row), four steps, a table
  for reading a and b, two rules (the input is z; one pair fixes only a shift and a stretch), and the
  downsampling correction as a Platt fit with a = 1 and b = ln w.
- C1.5.4.2 Why part 3 gains "How isotonic regression works", in the same simple form as the Platt
  block: what it is (a table that never goes down), a six-row example of a conversion head too high in
  the middle, four steps (each group its rate; merge a group lower than the one before, weighted by
  rows, 7.7% not 7.5%; repeat; ship the table and look up), the final table, why Platt cannot fit it,
  two facts (the fit runs on every row; the input can be p or z), and the cost with few rows (a step
  of 0 makes those ads bid nothing). The AUC sentence now says why isotonic can change AUC.
- C1.5.4.2 Why part 3 gains "Which one to use": the three calibrators side by side (fits, fixes,
  data needed, pros, costs, at serving) and a three-step choice (known cause: the formula; few rows or
  only a shift and a stretch: Platt; many rows and a complex shape: isotonic). The isotonic cost no
  longer repeats the choice. Follow-up 3 (Platt or isotonic for few clicks, now answered twice above)
  became "The click head is downsampled, and then the whole level drifts. Which calibrator do you
  refit?": a Platt scaling after the formula.
- C1.5.4.2 logic pass. One name for one method: "the correction formula" (was Known distortion, the
  formula, the downsampling correction); one phrase for Platt's error: "only a shift and a stretch"
  (was "an S-shaped error"). Box part 4 reads the click ratio every hour and the conversion ratio once
  its 7-day windows close. Why gains part 4, How to check: the Platt example read as a reliability
  diagram, an overall 1.0 that hides new ads at 1.3 and old ads at 0.9, and the AUC and log loss
  paragraph moved from part 3. Follow-up "Why keep the calibrator as a separate step" (every reason
  already stated) became "The ratio is 1.3 for new ads and 0.9 for old ads, and 1.0 overall. What do
  you do?".
- 2026-12-21. C1.5.4.2 box method table: the How column now says each method in spoken words first,
  then its formula (correction formula: we kept about 1 in 100 non-clicks, so undo it, 50% back to 1%;
  Platt: learn two numbers, b moves every prediction up or down, a sets how confident; isotonic: sort,
  read the real rate in each range, merge a range lower than the one before, look it up at serving).
  The reader then asked to keep the original summary sentence of each How cell first, and add the
  spoken detail after it: summary, then detail.
- C1.5.4.2 box part 4 title, in the reader's words: "How to check that the calibration is right: one
  comparison, two tools, two paces, two traps", then one sentence for the comparison (predictions
  against observed rates; the ratio splits it by segment, the reliability diagram by prediction
  level). Why part 4 has the same title, without the count.
- C1.5.4.2 box, trap 2: the reader did not follow "a model that predicts the base rate for every row".
  It now names a lazy model that predicts the average rate, 2.5%, for every ad: its predicted total
  matches the observed total, so the ratio is 1.0, but it cannot tell a 4% ad from a 1% ad, so AUC is
  0.5.
- Update cadence. The reader found retrain, re-inference and the index rebuild confusing, because
  each topic stated its own cadence and no place put them side by side. C1.8.3 Why "Update cadence"
  is now one table, fastest first: each part, its action (recompute, rebuild, full or partial
  retrain, refit, config), how often, and the topic that teaches it. Two lines follow it: retrieval
  retrains more often than the ranker because clicks arrive within minutes and conversions take 7
  days; this design uses batch retrains, and online learning is an option for the click head only.
  C1.6.1.4 Why "Recompute or retrain" gains a third row: a partial retrain of the user tower alone,
  with the ad tower frozen, keeps the index valid with no rebuild. The table sits in C1.8.3 because
  the last topic may link every earlier one (R4).
- C1.6.1.3 Why, temperature. The reader did not follow "a row stops adding to the update once the
  clicked ad leads by a small margin". A new paragraph "What the push is" now comes first: the clicked
  ad is pulled up by 1 - its share, each negative is pushed down by its own share, so the closer the
  clicked ad's share is to 1, the smaller the row's push. The temperature table gains the row's push
  (0.653, 0.462, 0.101), and the T = 0.02 cell reads 2.7 times. "Too low a T" became two numbered
  problems: a lead of 0.05 already gives 90%, so the push is 0.10 and the gap stops widening; the
  0.10 left goes mostly to the top negative (0.074), often an ad the user would also like.
- C1.6.1.3 Why, temperature tuning. The reader did not follow "The loss goes flat early, or recall
  stops before the loss: raise T", and then asked why beating the most similar ad does not also beat
  the millions of medium ads (it does not: the row's top negative is the top of a few hundred, not of
  5 million). Tuning is now four sub-bullets under "read two curves, the training loss and the
  validation recall": loss flat early, raise T; loss falling while recall stops, raise T, because
  each row pushes only its top one or two negatives while recall needs the clicked ad above
  thousands of catalog ads that are not in the row; slow and smooth, lower T first; oscillates, lower
  the learning rate. The reader chose the bullet alone, without the worked rank example.
- C1.6.1.3 Why, temperature tuning, second sub-bullet. The reader asked why the loss keeps falling
  when recall stops. One sentence added, without numbers: the loss counts only the row's negatives,
  so pushing down an ad that is already below the clicked ad lowers the loss and leaves the clicked
  ad's rank unchanged.
- C1.6.1.3 Why, temperature. At the reader's request, a bullet "Why a low T" now comes before "A low
  T stretches the narrow band": normalized vectors put every score between -1 and 1; the ratio of two
  shares is exp(score difference / T), so at T = 1 the largest ratio is e^2 = 7.4; even a perfect
  model (clicked ad at 1, all 755 negatives at -1) gives the clicked ad under 1% of the softmax. The
  reader's draft said the ratio is set by the "absolute logit"; it is set by the difference.
- C1.6.1.3 Why, "Why a low T": the reader did not follow "would give the clicked ad under 1% of the
  softmax" and asked for spoken words with no numbers. It now reads: even a perfect model has this
  problem; with the highest score for the clicked ad and the lowest for every negative, the many
  negatives together still take most of the softmax, so the loss stays high even when the order is
  right.
- C1.6.1.3 Why, temperature tuning. At the reader's request, a figure follows the Tuning bullet:
  viz-C1-6-1-3-tuning, four columns (flat early; recall stops first; slow and smooth; jumps up and
  down), each with the training loss on top and the validation recall below, against a dashed healthy
  run, and the action under each column. The caption labels it an illustration, not measured data.
- C1.6.1.4 Why. The reader asked whether a new ad tower needs the user tower trained with it. A new
  paragraph "Which tower a retrain updates" now follows "Recompute or retrain": the loss needs both
  vectors, so every step runs both towers, and a retrain chooses which it updates. A table compares
  both towers (the default: the ad vectors move, rebuild, ship the pair as one version), the ad tower
  frozen (no rebuild, ship the user tower alone), and the user tower frozen (rebuild, ship the index
  alone), with one line on when each is worth it. The partial-retrain row added to the Recompute or
  retrain table on 2026-12-21 moved into this table, so the fact is stated once.
- C1.6.1.2 and C1.6.1.4. The reader asked whether ads must be re-embedded when their features update
  in the online store between retrains. C1.6.1.2 now names the ad tower's counts: the ad's 7-day
  impressions and clicks, log-scaled (table, figure label and figure description). C1.6.1.4 Why adds
  "Ad features between rebuilds" after "Status between rebuilds": a table of features by how fast
  they change (almost never, little within a day, by the minute), whether the ad tower reads them,
  and how the newest value is used; re-embedding is a recompute, so the space and the user tower stay;
  training rows read the ad features the served vector was computed from, not their newest values.
- C1.6.1.4, the indexes. The reader did not follow "each vector links to about 16 neighbours, and a
  query follows the links", asked for FAISS, asked for the principles of HNSW, IVF_FLAT and IVF_PQ with
  a figure, and thought the "vectors fit uncompressed" bullet unimportant. Box b: that bullet became
  "The index" (HNSW or IVF_FLAT, built with a library such as FAISS; 1.28 GB, so no compression), and
  the runtime setting names efSearch beside nprobe. Why adds "How each index finds the nearest ads"
  before "The index, by size": a three-panel schematic (viz-C1-6-1-4-indexes), one bullet per index
  (build, query, what it misses), an HNSW walk in numbers (A to F, 8 dot products), and why the walk
  is approximate. Terms: HNSW reworded, efSearch and FAISS added.
- C1.6.1.4 box b: the reader asked why the index bullet did not name IVF_PQ, and asked for a verb in
  the bold lead. It now reads "Choose the index." and ends "Not IVF_PQ: the 5 million vectors take
  only 1.28 GB, so its compression would cost ANN recall and save memory the index does not need."
- C1.6.1.4 box: the reader pointed out that the index is chosen after the embedding, to store the
  vectors. The index bullet moved from b (ANN search) to a (precomputed ad vectors), right after
  "Offline", as "Choose the index to store them in." So a says how the vectors are stored and b how
  they are searched.
- C1.6.1.4 Why: the reader remembered "nprobe and another n...", nlist. The IVF_FLAT bullet now names
  nlist. After the HNSW walk, "The settings of each index": a table of build settings (a change means
  a rebuild) against query settings, per index (IVF_FLAT nlist / nprobe; IVF_PQ nlist, m, nbits /
  nprobe; HNSW M, efConstruction / efSearch), then nlist near sqrt(N) (2,236 for 5 million; FAISS
  suggests 4 to 16 times that) and the share scanned, about nprobe / nlist. Terms add nlist, M,
  efConstruction, and m and nbits under PQ.
- C1.6.1.4 trimmed for logic (3,265 -> 3,035 words), each fact once: the Why now follows the box
  as parts a (index types, by size, recompute or retrain, which tower a retrain updates, ad
  features), b (index settings, targeting placement) and c (deduplication), then What goes wrong.
  Merged in: the ship-together bullets into the retrain table's bullets; bids, budget and status as
  a fourth row of the ad-features table; "re-embedding is a recompute" into Recompute or retrain;
  the top-10,000 filter arithmetic into the targeting table; the HNSW link bytes into the size
  table; the 0.5% share into the IVF_FLAT bullet. Removed: the "A second source" Why (in box c) and
  its failed-source bullet (in What goes wrong). Box "Offline" no longer builds the index before it
  is chosen. Follow-up 3 became "When would you switch to IVF_PQ?" (3 billion items, 768 GB) and
  follow-up 5 "Traffic peaks: what can you change at once?" (lower nprobe or efSearch).
- C1.6.1.4 box "Choose the index to store them in.": the reader asked for "when to use IVF_PQ" in
  place of "not IVF_PQ". Now: switch to IVF_PQ only when the plain vectors no longer fit in memory,
  such as 3 billion vectors at 768 GB plain and about 36 GB as IVF_PQ (core A4.6); 5 million at
  1.28 GB stay uncompressed. Follow-up 3 said the same, so it became "which of the two errors of
  approximate scores can the ranker fix?" (only wrong ads let in; right ads pushed out are lost).
- C1.6.1.4 box b: "The runtime setting." became "Tune the runtime setting." with three sub-bullets
  (nprobe, efSearch, and what a larger value does). The reader did not follow "Each trades ANN
  recall against compute"; it now says a larger value searches more ads, so ANN recall goes up and
  the compute per query goes up too.
- C1.6.1.4 box b: the other two bold leads carry verbs too: "Search once per request." and
  "Filter inside the search."

## P15. The eligibility rules are their own topic, first in Rules and models

**The reader's words (2026-12-22, translated).** On the inference box bullet "Filter inside the search":
"I think this one can go, because rule filtering belongs mainly to the eligibility rules. So should 1.6
get a 1.6.1 before the two-tower model, then reindex, a part that says which eligibility rules there are
(I remember earlier sections discussed budget, frequency per hour, policy and so on)?" After the answer
below: "go ahead".

**The rule.**

- The rules are a stage of the request path, so they get a topic of their own at the head of the models
  branch, renamed Rules and models. Its box: list the rules (three groups, one per party), run each rule
  at its speed (slow rules inside the search, fast rules per request), filter inside retrieval and not
  after it, filter the merged list again.
- The rules table lives there and nowhere else. C1.2.5 keeps only the stage and its count.
- R4 decides what stays behind: the placement table needs the index, so it stays in the inference topic
  and links back.

**Applied.** C1 on 2026-12-22 (`tree-moves.md` has the table). Checked: `build.py`, `check.py --page C1`
and `check-constants.py` all OK; the one tree warning (C1.5.4 uses C1.3.1) was there before.
- C1.6.2.4 Why, HNSW: the reader asked whether the walk's points are ads, how the entry ad is chosen,
  and how one walk returns 100 ads, then asked for the mechanism restated more simply. The bullet is
  now "walk from ad to ad, toward higher scores" (the graph's points are the ads; the user's vector only
  scores them) with three sub-bullets: build (links and each ad's random top layer), the upper layers
  walked one ad at a time from one entry ad, and the bottom layer searched with a list of efSearch ads,
  of which the best 100 are returned. The walk table is now "one walk on an upper layer"; "Why it is
  approximate" and the HNSW and efSearch terms say the same.
- C1.6.2.4 part c (several sources, merged) moved into C1.6.2.6 Additional retrieval sources, at the
  reader's request, so that every fact on the sources is in one topic: the value gap as a Why bullet
  on the highest-value source; merge by quota (scores never compared) joined the quotas bullet of box
  c; "measure the mix after the fill" joined the deduplication bullet; the 20-from-five-sources example
  joined "Why deduplication changes the mix"; the failures on fused scores and on a failed source, the
  quota-merge term and the quota follow-up moved with them, with the A4.7 citations and the value-source
  claim. C1.6.2.4 is now a. store and b. search only, and no longer links forward to C1.6.2.6.
- C1.6.2.4 Why "Recompute or retrain" rephrased after the reader asked for it to be explained: a tower
  is a function set by its weights; ask whether only the inputs changed or the link between the inputs
  and the clicks; the table's examples in plain words (running shoes, a new ad's ID row is a weight, gift
  ads in December); a bullet on why a recompute keeps the space and a retrain needs a rebuild; and a new
  bullet on why ad vectors rarely need a recompute (the ad tower reads only slow inputs, and each
  retrain re-embeds every ad) while the user tower runs on every request.
- C1.6.2.4 Why: "Ad vectors rarely need a recompute" became the question "Why do ad vectors rarely need
  a recompute?" with three reasons, at the reader's request: little changes between retrains (slow
  inputs, each retrain re-embeds every ad; the user tower runs per request); a per-minute recompute of
  5 million ads is about 83,000 ad-tower runs a second, more than twice the 35,000 peak requests, plus
  an index write per vector (a search per write in HNSW); the fast signals go to the ranker, which reads
  them for only 100 ads.

## P16. Evaluation and Deployment are two branches

**The reader's words (2026-12-22, translated).** "Can 1.6.2.5, 1.6.3.5 and 1.6.4.5 move to section 1.8?
Also I want to separate deployment from evaluation, and split deployment into sub-sections, such as this
reference frame: (1) Monitoring: model health (ANN recall, feature drift, feature coverage, predicted
score distribution, label agreement), system health (latency percentiles p50, p95, p99, throughput, QPS,
operational cost), user negative feedback (dislike, X-out, report, low rating); (2) offline retrain and
continuous online learning; (3) staged rollout and rollback (offline eval, online A/B, launch, 10% to
100%; rollback: alerting, fallback, postmortem); (4) training and serving architecture." After the plan:
"drop 1.9.4, change the rest."

**The rule.**

- C1.8 Evaluation holds every evaluation: the gates and the online metrics (C1.8.1), each model's
  evaluation as one part of C1.8.2, and the A/B test with shared budgets (C1.8.3). This changes P8: a
  model topic now has four parts (overview, architecture, training, inference), and its parts list says
  where its evaluation is.
- C1.9 Deployment follows the reader's frame, without the architecture topic: Monitoring (C1.9.1),
  Offline retraining and online learning (C1.9.2), Staged rollout and rollback (C1.9.3).
- The business group of monitors stays, as a fourth group, because the rollback trigger (revenue per
  1,000 ad impressions down more than 2%) and spend running ahead of plan live there.
- The cadence keeps core A8.5's numbers (two-tower every 6-12 hours, ranker daily, embedding tables
  hourly), not the frame's "weekly".

**Applied.** C1 on 2026-12-22 (`tree-moves.md` has the table). Checked: `build.py`, `check.py --page C1`
and `check-constants.py` all OK; the one tree warning (C1.5.4 uses C1.3.1) was there before.

- 2026-12-22. The reader asked whether C1.5.2.1 (Cold start) and C1.6.2.5 (Additional retrieval
  sources) repeat each other. They did, with three conflicts: popularity defined two ways (highest
  CTR in the country and category; most clicks in the last 24 hours), quotas in C1.6.2.5 with no
  content-based, geo-based or sign-up source though C1.5.2.1 needs them, and two follow-ups on a
  user with no clicks with different answers. Rule applied: C1.6.2.5 holds the sources and the mix;
  C1.5.2.1 holds only the newcomers. C1.6.2.5's table now has every source (content-based,
  geo-based, sign-up categories, and search-based and social graph as optional), and the quotas are
  a table of two rows, a user with clicks and a new user's first request (illustrative). C1.5.2.1
  part 2 became a short table by newcomer (carry the first requests, join later), each source with a
  one-line definition, because R4 bars a link to the later C1.6.2.5. Removed from C1.5.2.1: "Why a
  source returns nothing" and the same-quotas failure; removed from C1.6.2.5: the follow-up on a user
  who never clicked an ad. Popularity is the 24-hour count everywhere.

## P17. Value optimization, the paced bid and the total value tree

**The reader's words (2026-12-22).** "the real auction is more complicated. what we have right now is
roughly advertiser will propose a max bid per conversion, so we compute the ad value. this is called
conversion optimization [...] But there is another way, which is called value optimization [...] the
model will predict how much the user would spend by a multiplier of what on average the user would spend
[...] it's something like bid x (CTRxCVR) x m, bid is average spending / ROAS [...] please also include
paced bid, there is a ratio for it, it's something like a curve during the day to adjust the ratio based
on budget". On the auction: "the auction need to find a unified way to compare every one together [...]
it should go through a tree, to compute day 1 leg for value, and day 2-7 leg for value and then sum them
together, and also add some quality value and subsidies (I'm not sure what's that)". On the models: "In
real production, they are separate models I've seen this, but for system design, we could put it together
as multi tasks with a same backbone to simplify right? There are also day 1 fast conversion and day 2-7
slow conversion head for CVR and value". On the data: "collect data for value model [...] drop rows
without mean value, also drop advertiser that send placeholder values, etc also need to separate day 1
or day 2-7." Three later notes the same day: "the value prediction is a value multiplier, not the value
directly"; "could add an additional head for dwell time over a threshold as another head, there would be
more, but during system design, we don't need to mention that much"; "when training with multi task for
CTR and CVR and value, probably proper masking is needed". A fourth note on 2026-12-23, after the first
version had added one topic and one part: "integrate the new stuff together, but not simply adding new
sub sections". A fifth note the same day, after the push: "so for rows that are only pay per click, CVR
and value will be masked out?", followed by "what I'm saying might also not be correct, what do you think
is the correct way to deal with this?"

**The rule.**

- (Changed by P21: no advertiser states a return. The max bid is the average order value / a tiny R,
  and the paced bid is the max bid x the pacing multiplier.) Two ways to value a conversion, named
  conversion optimization and value optimization. A value
  advertiser states the return on ad spend it asks for. Its bid per conversion is its average order
  value / the return asked for, and its value per impression is bid x pCTR x pCVR x m. (Changed by
  P23: the value per impression is paced bid x eCVR x m.)
- The value head predicts the value multiplier m, a ratio to the advertiser's average order value. It
  does not predict dollars. The label, its filters and its clip are in the labels topic.
- The conversion label and the value label are split by delay into a day-1 leg and a days 2-7 leg. Each
  leg has its own CVR head and its own value multiplier head, and the legs add up. (Changed by P23:
  each leg also has a conv head, and its own eCVR.)
- (Changed by P23: nine heads, with a conv head per leg; each CVR loss counts the clicked rows only.)
  The design presents one body with seven heads (CTR, two CVR, two value multiplier, long dwell, hide),
  each loss masked to the rows where its label exists and is final. The page says that production
  systems often run separate models, and that a real ranker has more heads. It names no further head.
- (Changed by P21: paced bid = max bid x pacing multiplier, and the multiplier also sets the level
  of the bid.) Pacing sends a paced bid, bid x pacing ratio. The ratio follows the budget through the day.
- One tree computes each ad's total value: value per impression (the legs, from the paced bid) + quality
  value + subsidy. Every advertiser goal becomes dollars per impression in it. (Changed by P21: one
  branch per bid strategy.)
- New material is integrated into the topics that exist. It adds no topic and no part, and the page has
  one design: no "first pass" model with "further" heads, and no auction topic beside the auction topic.
  The ranker has its seven heads in each of its four parts (overview, architecture, training, inference),
  and the total value tree is the body of Ranking and pricing. A later topic of the branch explains one
  term of the tree.
- (Changed by P21: every campaign counts conversions, so the condition on conversion tracking is
  gone. A mask goes by label and row age, never by the campaign's bid strategy.) Each head's mask goes
  by whether its own label exists and is final, never by the ad's goal. A
  conversion label exists only for an ad whose conversions the platform can see: in the app, or through
  the advertiser's conversion tracking. So a click advertiser with conversion tracking trains the CVR
  heads, and the conversion losses mask every row of an ad without it, clicked or not. A value label
  comes from any advertiser whose reported order value passes the filters.

**Corrections to the reader's version.**

- The multiplier is a ratio to the advertiser's average order value, as it stood on the row's day. It is
  not a ratio to what the user spends on average. On 2026-12-23 the reader confirmed what they meant:
  what this user is predicted to spend on one order / the advertiser's average order value, which is the
  page's definition. The correction was to the wording only.
- The value label exists only on converted rows: it is a value per conversion, not per click. A row
  with no conversion gets no value label, and is never given the label 0.
- The legs and the attribution window are two things. The window (7 days, or 1 day as a campaign
  setting) says which conversions count. The legs split the label by delay inside the window, so the
  day-1 part can train before the window closes. A campaign with a 1-day window reads the day-1 leg
  alone. The split at day 1 and day 7 is sensible, because 1-day and 7-day click windows are common
  settings; the 60% and 40% shares are the page's assumption.
- One multi-task model is a fair simplification for a design answer. The page still says what it costs
  (task conflict, one retraining pace, joint releases) and when a head moves to its own model.
- (Superseded by P20.) The quality value and the subsidy change the order, and the advertiser pays for
  neither: the price subtracts both. The reader's version did not say who pays.
- (Superseded by P20.) Subsidy: no public source was found for the term. The page gives one reading, marked as general
  practice in its Source line: an amount the platform adds to an ad's total value for a goal of its own,
  such as a new ad's first impressions. It is not exploration traffic, whose rows carry P(shown). The
  reader should confirm this reading against what they have seen.
- (Superseded by P21: no campaign pays per click.) A pay-per-click row is not masked from the CVR
  heads because the ad pays per click. It is masked when
  the platform cannot see the ad's conversions, because a 0 there would be a guess. The value heads mask
  it unless it converted with a reported order value that passed the filters. Before this note the page
  counted every row old enough in the conversion losses, and took value labels only from value
  advertisers.

**Applied.** C1 on 2026-12-22, as one new topic and one new part; integrated on 2026-12-23:

- C1.1 (the deep-dive list names existing topics; eight branches), C1.2.1 (a sales advertiser, the two
  names, the multiplier), C1.2.2 (one model with five tasks, the quality value), C1.2.3 (one unit for
  every goal), C1.2.5 (the ranking stage gives calibrated predictions).
- C1.3.1 (the record holds the served prediction of each task and every amount the auction used), C1.3.2
  (the value label, its filters and clip, the delay of each conversion), C1.5.1.3 (the two legs).
- C1.6.3 The DCNv2 ranker keeps its four parts, with seven heads in each. C1.6.3.1: the seven
  predictions, one model against several, and when to split a head off. C1.6.3.2: the heads in the step
  table, in the figure and in the parameter table (3,003 of 1,090,851). C1.6.3.3: one loss term per head,
  with its label, loss, mask and weight; the task weights 2, 67 and 100; figure `viz-C1-6-3-3-masks`.
  C1.6.3.4: a calibrator per head, and the correction to the mean of a value multiplier head. The
  regression terms of the old order-value head moved to C1.6.3.3 from C1.7.2.
- C1.6.4 The InterFormer ranker carries the same seven heads: 1,362,651 parameters and 1,358,324
  multiply-adds per ad. C1.6.5 (the stage table).
- (Changed by P23 on 2026-12-24, in the two entries above: nine heads, 3,861 of 1,091,709 parameters;
  the task weights 2, 33 and 50, with 2,500 and 5,000 for the conv heads; a bucket layer per head and
  the blend into eCVR; 1,363,509 parameters and 1,359,180 multiply-adds per ad.)
- C1.7.1 Ranking and pricing opens with the total value tree: one branch per advertiser goal, where each
  number comes from, the two terms that no advertiser pays for, then the price; figure
  `viz-C1-7-1-tree`. C1.7.2 (retitled Value optimization and the value multiplier, rewritten), C1.7.3
  (the pacing ratio and the paced bid; figure `viz-C1-7-3-ratio`), C1.7.4 (the quality value, with a
  dwell credit and a quality value below 0).
- C1.8.1 (an offline row for the value multiplier), C1.8.2.2 (each head scored on its masked rows, the
  value multiplier checks, the legs add up), C1.10 (the five sentences).
- Checked: `build.py`, `check.py --page C1 --render` in light and dark, and `check-constants.py`, all OK;
  the one tree warning (C1.5.4 uses C1.3.1) was there before. Every number of the examples was
  recomputed by a script, which also checks that the page prints them, and the code of the tree figure
  and of the pacing figure was run in Node against the page's numbers.
- After the fifth note (2026-12-23): C1.3.2 (which ads have a conversion label, who reports a value, an
  advertiser that pays per click, the term conversion tracking), C1.4.1 (the campaign goal: reach,
  clicks, conversions or sales), C1.6.3.3 (the mask by tracking in parts c and d, row 6 of the batch
  example and of figure `viz-C1-6-3-3-masks`, row 3 as an app install with no order value, a ninth
  follow-up), the tree link C1.2.6 -> C1.3.2, and mock Q01. Checked the same way: all OK, with the same
  one tree warning.

## P18. A trade-off reads as pros, then cons

**The reader's words (2026-12-23).** After the table "One model or several" in C1.6.3.1, and after
pointing to A5.4.1: "for example I remember 1. pros 1) enable knowledge sharing between heads especially
for sparse tasks 2) dense tasks can act as regularizer for sparse task to avoid overfitting 3) cheaper
to train, run, maintain and deploy a single model than multiple 4) xx 2. cons a. can have task conflict
which needs loss weighting or MMoE/PLE b. sometimes loss weighting can not fix c. more knobs to tune d.
iteration become slower. I like this format better."

**The rule.** When the design picks one option over one alternative, the Why gives the pros of the
pick as a numbered list, then its cons as a numbered list, each item with a bold lead that states the
claim, then one "So:" with the rule for when to switch. A table stays for a comparison of three or more
options, such as the alternatives to DCNv2.

**Corrections.** The reader's list had a fourth pro to fill in. A5.4.1's further advantages (each
signal visible on its own, a serving blend that changes without a retrain, a metric per head) compare
one model with a composite label, not with separate models, which have them too. So C1.6.3.1 has three
pros. Retraining pace, which A5.4.1 does not list, joins con d: the days 2-7 heads read labels at least
7 days old.

**Applied.** C1.6.3.1 on 2026-12-23: the table and "When to split a head off" became three pros, four
cons and a "So:" (start with one body; split a head off when it still loses to its single-task model
with MMoE or PLE, or needs its own pace or release). The follow-up on separate models shrank to a
spoken answer. C1.6.3.2's Why section "Task conflict" (sharing helps, sharing hurts, the fix) was
removed, because cons a and b now hold it; its box line on MMoE and PLE stays.

- 2026-12-23. The reader asked whether C1.6 teaches MMoE and PLE, how far to go in a design answer,
  and whether it has the loss-weighting strategies they remembered ("all losses decrease together; if
  one task's loss is high, raise its weight; if several oscillate, tune the learning rate", plus three
  or four formulas). C1 named MMoE and PLE only, and had inverse frequency and the oscillation failure
  only. Added, from core A5.2 and A5.4 with links to A5.4.6, A5.5.3 and A5.5.6: in C1.6.3.2 Why, "How
  MMoE and PLE work" (shared bottom, experts, one gate per head, why it eases a conflict, PLE's private
  experts and the seesaw, the cost) with an ad example of three experts and two gates; terms shared
  bottom, expert and gate. In C1.6.3.3 Why, under part e: "Tuning the task weights: count the heads that
  go wrong" (one head oscillates: its weight is too high; one stalls: too low; every head oscillates:
  the learning rate; one up and another down: a conflict, so MMoE, PLE or PCGrad), and "Methods that
  set the weights" (inverse frequency, loss-weighted, uncertainty weighting, DWA, GradNorm, PCGrad, each
  with what it fixes and where it fails), then running-mean normalization, random loss weighting as the
  baseline, why inverse frequency here, and the opposite directions of the loss-weighted rule and
  uncertainty weighting. Correction to the reader's version: the learning rate is the cause when every
  head oscillates, not several; one head that oscillates needs a lower weight. The failure "a task
  weight set too high" left What goes wrong, because the table holds it.

- 2026-12-23. C1.6.3.1 Why, "The alternatives": rebuilt from the reader's own notes, in their note
  style (Pros / Cons sub-bullets), keeping every point: a. classic models (logistic regression, decision
  tree, ensembles, bagging, boosting with GBDT as the example, GBDT + LR from the old section, SVM); b.
  neural networks; c. which neural net (a table of DNN, DeepFM, DCNv1 and DCNv2, then why DCNv2 over a
  DNN, over DCNv1 and over DeepFM). The old table's GBDT row went into GBDT's cons; the follow-up "Why
  DCNv2 and not DeepFM?" went into the DeepFM part, so three follow-ups remain. Corrections to the
  notes: boosting reduces mainly bias, not "both bias and variance" (core A5.3), and it suits weak
  (high-bias) learners such as shallow trees, not complex ones; ensembles do not both reduce a tree's
  variance (bagging does, boosting reduces bias); multicollinearity is not something LR fails to
  "model": correlated features make its weights unstable; DCNv1 gives each input dimension one weight
  shared by every output position (rank 1), not one weight for all pairs; low-rank DCNv2 has fewer
  parameters than a full matrix but more than DCNv1's 2d per layer; NNs do not "solve" collinearity,
  it hurts them less. Added: SVM outputs a margin, not a probability, so the auction would need Platt
  scaling; the page's own numbers for low rank (d = 300, r = 75: 90,000 to 45,000 per layer). Dropped:
  "train more reliably and stably at scale", which has no source here; the rank cap and the ease of
  optimizing explicit crosses carry the same point. SVM and DCN-Mix are marked general practice.

- 2026-12-23. C1.6.3.1 Why, "The alternatives", c. Which neural net: at the reader's request, Wukong and
  InterFormer joined the table, with two parts after "Why DCNv2 over DeepFM". "Why Wukong over DCNv2: an
  interaction scaling law" (the reader's idea): DCNv2 stops improving as it grows, the scaling law and
  Wukong's measured line, stacked FM blocks with the order doubling, why it scales, when it pays off.
  "Why InterFormer over the others: sequence and non-sequence features steer each other" (the reader's
  idea, "let them boost each other"): late fusion goes one way, InterFormer's flow goes both ways at
  every layer (core A3.4), less is lost than in one mean, Wukong and InterFormer fix different gaps and
  can be combined, when it pays off. Wukong is not on C1 elsewhere since 2026-12-19, so this part is
  its only place on the page.

- 2026-12-23. C1.6.3.1 Why, cleaned at the reader's request ("can the logic be improved or made
  cleaner"). SVM removed entirely, at the reader's decision: outdated, nobody uses it for ranking (its
  part, its term and its not-in-core row). The rest as proposed:
  1. The Why block follows the box (P14): The goal (why probabilities), Ranking against retrieval (what
     the ranker can cross; the items reordered to Retrieval, The ranker, Context), Why it is the first
     ranker (the cross example, then the alternatives), One model, where production often runs several
     (pros, cons, So).
  2. The alternatives: a. classic models as LR, decision tree, then ensembles with bagging, boosting and
     GBDT + LR nested under them, so GBDT + LR leads into b. neural networks; c. which neural net to
     start with, DCNv2, its parts in the table's row order (DNN, DeepFM, DCNv1); d. after DCNv2, two
     upgrades for two gaps (Wukong, InterFormer), with "Against Wukong" turned into d's So.
  3. Repeats cut: bias and variance said once, in the bagging and boosting leads; DeepFM's "simpler CTR
     tasks" kept only in its So, and its rank sentence left to the DCNv1 part; DCNv1's "The result" kept
     only its new points; the follow-up "Why DCNv2 and not gradient-boosted trees?" removed, its 5
     million ad IDs and "trees split on raw values" moved into GBDT's cons (two follow-ups remain).
  4. 90,000 made unambiguous: 90,000 to 45,000 per layer, so the 2 cross layers hold 90,000 weights, the
     number the box gives; DeepFM's So says 90,000 weights, not 90,600 parameters.

- 2026-12-23. At the reader's request ("make sure this content is also covered in A1-A9"), the C1.6.3
  additions of the day were checked against Sections A and B, point by point. Already taught there: the
  pros and cons of one body (A5.4.1), MMoE and PLE (A5.4.1, A5.4.6), the weight-tuning table and the
  weighting methods (A5.5.3, A5.5.6), the model families, bagging, boosting and GBDT + LR (A5.3.8), DCN
  v1 against v2 and low rank (A5.3.2, A5.3.3), DeepFM against DCNv2 (A5.3.10), the MLP and the dot
  product (A5.8.3), Wukong and the scaling law (A5.8), late fusion and InterFormer (A3.6.7). Missing,
  so added to core first (dated notes) and then to the A5 page: collinear features and "expensive to
  train" (core A5.3, A5.3.8); which trees each ensemble uses, and AdaBoost's reweighting (core A5.3,
  A5.3.8); DCN-Mix (core A5.3, A5.3.3); when a head moves to its own model (core A5.2, A5.4.1); a
  history enters pooled, and Wukong and InterFormer as fixes for different gaps (core A5.7, A5.8.4;
  InterFormer Sec. 4.2 read for its open interaction module). C1's Source line now cites these, and
  two not-in-core rows were deleted (DCN-Mix; Wukong and InterFormer) and one narrowed to the claim
  about what production systems run. The interview opening line stays on C1 only.

## P19. Several models read as a chain, each fixing the one before

**The reader's words (2026-12-23),** written in Chinese and given here in English. After asking for "Why
DeepFM over a DNN" and "Why InterFormer over Wukong" in C1.6.3.1 part c: "do you think it is better to
compare them one pair at a time, or, like the classic models, to list pros and cons and say what the next
model fixed in this one?" Asked for the recommended version ("change it").

**The rule.**

- Each model is one item with How, Pros and Cons, the format of the classic models (P18 for one
  alternative; this rule for a series).
- Each con ends by naming the model that fixes it ("DeepFM adds explicit pairs."), so one model's con is
  the next model's fix, said once.
- A table sums up the chain, with the columns Model, Fixes (from the model before) and Leaves open.
- The item labels name the step: "DeepFM, over a DNN: explicit pairs.", not "why it beats", because a
  later model fixes one weakness and is not better in every setting.
- Where two models each fix a different con of the same model, they are branches, not steps. The part
  closes with "Why X over Y here": the reasons for this design, then a "So:".
- The rule for when to fall back to a simpler model stays, as the "So:" of the model it compares with
  ("So, against DeepFM:").

**Applied.** C1.6.3.1 part c on 2026-12-23: DNN, DeepFM, DCNv1, DCNv2, each with How, Pros and Cons. The
old "Why DCNv2 over a DNN" split between the DNN's cons (an MLP learns even a dot product poorly) and
DCNv2's pros (the deep network still learns the higher orders); "Why DCNv2 over DeepFM" became DeepFM's
cons, DCNv1's pros (explicit crosses are easier to optimize) and DCNv2's "So, against DeepFM"; "Why
DCNv2 over DCNv1" became DCNv1's cons and DCNv2's pros (a weight per pair, low rank, the rank caps the
capacity, DCN-Mix). The table's columns changed from Crosses, Fits when and Failure to the chain's. Part
d: Wukong and InterFormer as two branches with Fixes, How, Pros, Cons and When it pays off, closed by
"Why InterFormer over Wukong here": the gap here is in the history (an ad click every 5 days against
many likes and views a day), and the cost per ad (Wukong's compute is paid by every ad, 100 times per
request; InterFormer's user tower runs once per request). New: DeepFM's pros (the pairs explicit, a rare
pair scored through shared embeddings, lower latency than DCN).

- 2026-12-23. C1.6.3.2 checked against the reader's DCNv2 notes and a figure from the DCN-V2 paper (its
  Figure 2, one cross layer) with the low-rank steps. Already there: the three parts, x_0 as the shared
  input, the cross formula, order L + 1 from L layers, parallel and stacked, the deep blocks, the heads.
  Added: the low-rank layer as a formula and three steps (compress h = V_l^T x_l, project back
  g = U_l h + b_l, multiply by x_0 and add x_l), in the Why and in the figure's side panel, which split
  its one box into two; the name Hadamard product; counts log-scaled then standardized, and no
  projection, because x_0 is one flat list (DLRM projects); where the logit comes from (each head's
  linear layer, no activation); a stacked design has no join. Corrections to the notes: the bias b_l is
  added before the multiply, so x_0 multiplies it too (the reader's figure puts b outside the product,
  and its last step drops it); this design puts BatchNorm after the ReLU (core A5.3), where the notes
  had Linear -> BN -> ReLU -> Dropout, which many implementations use (marked general practice);
  the deep network's last layer is not the logit here, because the heads read its 128 numbers.

- 2026-12-23. C1.6.3.2 Why shortened and ordered by the box (P14), at the reader's OK. Sections: The
  steps (the input x_0, the deep network with where the logit comes from, parallel or stacked, the
  parameters), The cross layer (term by term, then low rank in three steps), Settings (how to pick
  them, moved from What goes wrong), One body, seven heads (a shared cross, then MMoE and PLE with
  their example), What goes wrong (a composite label; every new head). Cut as repeats: the paragraph
  "each layer multiplies by x_0 once" (said in the box and the figure); the Why's copy of the cross
  formula (the box keeps it, now named the Hadamard product); "What a head costs" (the box and the
  parameter table); the example's separate pCVR model and shared embeddings (a follow-up and the box);
  the cross-against-deep table (the box, the parameter table and a follow-up); two What goes wrong
  items, a sigmoid on a value multiplier (the box) and an MLP alone (a follow-up). Also on C1.6.3.1:
  "every pair of dimensions" became "every pair of positions (i, j), position i of x_0 and position j
  of x_l", and DCNv1's con reads "every pair of positions (i, j) gets the weight w_l[j], the same for
  every position i: 300 weights for 90,000 pairs".

- 2026-12-23. C1.6.3.1 DCNv1 and DCNv2: "pair" became "feature pair" and "position i" became "the
  feature at position i", so the pair is clear on review; one sentence says a position holds one
  number (a numeric feature, or one number of an embedding). DCNv1's con opens with its cause: "only
  one scalar per layer, x_l . w_l, so the feature pairs share their weights". At the reader's request,
  a worked x_1 example after DCNv2 (x_0 = [1, 2, 3], biases 0: v1 with w_0 = [0, 1, 0] gives
  [3, 6, 9] = 3 x x_0; v2 with rows [0, 1, 0], [0, 0, 1], [1, 0, 0] gives [3, 8, 6]) and a two-panel
  figure, viz-C1-6-3-1-x1, with the weight rows, what each position reads, the product and its
  feature pair, and x_1.

- 2026-12-23. C1.6.3.1 DCNv1 and DCNv2 shortened by 29%, keeping the plain style: the feature pair is
  defined once (in DCNv1's con), the order L + 1 is said once (DCNv1's pros), the reader's sentence is
  split (v1's single global pattern ends DCNv1's con; "DCNv2 replaces w_l with a full d x d matrix
  W_l, letting each layer learn multiple independent interaction patterns" is DCNv2's How), and the
  d = 1,000 low-rank example is cut. Then, at the reader's request, DCNv2's two cons became two
  bullets with their mechanism (a bigger cross network gave no gain in the Wukong paper; the history
  is the mean of its tokens, so no single past action reaches the cross layers), and a new pro, "Why
  low rank is enough", gives core A5.3's three reasons (redundant inputs, few interaction factors,
  rare pairs sharing patterns) and the paper's rank d / 4 lesson.

- 2026-12-23. C1.6.3.1: DHEN added to the chain between DCNv2 and Wukong, at the reader's request, from
  the DHEN paper (Zhang et al. 2022, KDD; copy saved as papers/DHEN.pdf). DCNv2 now has three gaps:
  one kind of interaction (DHEN fixes), stops improving as compute grows (Wukong), the history pooled
  (InterFormer). DHEN's item follows P19: Fixes, How in four steps (input list, several modules,
  ensemble with shortcut and normalization, stacking), three pros with the paper's numbers, four cons
  each naming its fix, When it pays off. Wukong is now "over DHEN": it keeps DHEN's layer shape with
  two fixed modules (same Meta group); the Wukong paper does not test DHEN, and the page says so.
  Also: the table gained a DHEN row, "Why InterFormer over DHEN and Wukong here", a follow-up "Why not
  start with DHEN?", NE and DHEN in Terms, and C1.6.4's DHEN definition became a pointer back.

- 2026-12-23. C1.6.3.2's step table: the CVR-heads row says each head trains only through pCTR x pCVR
  (ESMM), so the product is pCTCVR and the head stays pCVR (the reader asked whether the heads are
  really CTCVR). The box's exp bullet says the head trains on log(m), so its linear layer outputs
  log m. C1.6.3.3 part c, at the reader's request: "Why the log of the multiplier" as four bullets
  (where the log comes from, an even range, relative error, features as factors), "Why Huber, and not
  MSE or RMSE" as five (the formula, the capped gradient on e = 0.2 and 4 with delta = 1, why
  outliers remain after the log, RMSE trains like MSE, delta), then the bias example; RMSE in Terms;
  core B1.1 (Regression Losses) cited.

- 2026-12-23. C1.6.3.1 "Why low rank is enough": the three reasons shortened to one sentence each, at the
  reader's OK ("a few dozen crosses" written as "a limited number", since core gives no number).
  C1.6.3.3 "Why the log of the multiplier" gained two bullets, after the reader asked whether the log
  is there to make a right-skewed m normal: the goal is symmetric residuals given the features, not a
  normal m; and the log-normal link (MSE on the log is the maximum-likelihood fit, Huber for heavier
  tails, the mean is the geometric mean x exp(sigma^2 / 2)), marked general practice.

- 2026-12-23. C1.6.3.2 deep network: a bullet "ReLU and dropout both write zeros, for different
  reasons", after the reader noticed both set values to 0: one vector h = [2, -1, 3, -0.5] through
  ReLU (negatives, every step and at serving, the non-linearity) and through dropout (random
  positions, training only, doubled by 1 / (1 - p)), then their gradients (dead ReLU against one step).
  Core B1.2 and B1.4 cited.

- 2026-12-23. C1.6.3.2 "Wide, then narrow" rewritten from the reader's own sentences, as three bullets:
  wide first, so the model is expressive enough (each neuron a weighted sum plus a ReLU, one pattern
  each); then narrow, to keep what helps (fewer, higher-level features; 128 + 300 = 428 for the heads);
  why not 1,024 everywhere (3,145,728 weights in the last three layers, about 4.6x the 688,128).

- 2026-12-23. C1.6.3.2 "The cross layer": after the term-by-term list, "Why the residual + x_l", from
  the reader's three pros, sharpened: it keeps every lower-order cross; the gradient reaches the early
  layers through the 1 in 1 + f'(x) (0.5^10 without it); each layer learns only a change; an unhelpful
  layer can become the identity (x_0 (*) 0 + x_l = x_l), in principle and not guaranteed (the DHEN
  paper's list). The fourth item of the list now only says the residual adds the input back.
  Residual learning marked general practice (He et al. 2016).

- 2026-12-23. C1.6.3.3 part a, the negatives bullet, reworded at the reader's request: "the head's event
  did not happen, such as a shown ad with no click"; "the live system chose these ads"; "Retrieval does
  not use them as its main negatives, for the same reason", with the eligible set's size (about 50,000)
  and "most of them were never shown". The old "leaves them out" skipped the step.

- 2026-12-23. C1.6.3.3 part c: after "Why the product loss", the reader asked that the page hold how the
  product loss is computed: five steps for one row and one leg (pCTR and pCVR from their logits, their
  product p, the label clicked and converted in that leg, the BCE on p, the leg's term as the mean over
  its masked rows times its task weight).

- 2026-12-23. C1.6.3.3: Why part e gained "Why weight the heads at all" (mean BCE 0.693, 0.078 and
  0.056 at the true rates; the click loss 8.9 and 12.4 times the conversion losses; weight x rate = 1).
  Then, at the reader's OK, the topic was cut by 10% of its text and its Why sectioned by the box
  (P14): One training step; a. Rows and negatives; b. Downsampling; c. The product loss; c. The value
  multiplier loss; d. Masks; e. Task weights; f. Optimizers and passes; g. Retraining and fit; What goes
  wrong. Cut as repeats: the box's "One correction" (merged) and g's "Delayed conversions"; "Opposite
  directions"; six of eight What goes wrong items (kept: focal loss at p = 0.15, a masked loss divided
  by the batch size); six of nine follow-ups (kept: task weight against pos_weight, a listwise loss,
  how to set the weights). Moved into Why d: the age mask's failure on new ads, "the newest rows still
  train", and why a click ad with tracking keeps its conversion labels.

- 2026-12-23. C1.6.3.3's box as questions and answers, at the reader's request ("rephrase the title to
  make it a Q&A easier to understand", then "all of them"): the seven part titles became questions
  (a. What is one training row, and what are its labels? ... g. How often does the model retrain?), and
  each bullet's bold lead became the question its bullet answers (What are the weights? Why a task
  weight and not pos_weight? ...). Headings (h3, h4) stay statements, as the tree check requires. The
  Why headings keep their names. Other topics keep their format until the reader asks.

- 2026-12-23. After the reader's questions on task weights, pos_weight and the value multiplier
  weight, at the reader's choice of items 1, 2, 3, 5, 6 and 7:
  - C1.6.3.3 box e: "Why weight 1 for the value multipliers?" names the mechanism (averaging over its
    own converted rows already divides by the rate; the log keeps a row's loss the size of a BCE term),
    and Why e gains "Why the value multiplier losses need no such weight" (1 / 3.8 = 67 / 256 = 0.26;
    1 / 2.6 = 100 / 256 = 0.39; Huber 2.5 at a residual of 3 against a BCE of 2.3 at p = 0.1).
  - C1.6.3.3 box e: "Why a task weight and not pos_weight?" states that pos_weight k trains to the
    same predictions as upsampling positives k times or keeping 1 / k of the negatives, and that
    downsampling's w = 0.0101 acts like a pos_weight of 99. Terms: pos_weight is PyTorch's name for
    the class weight of C1.5.4.1.
  - Fixed, core first: "a task weight scales one head's step" holds for plain SGD only. Under AdamW a
    constant on one loss cancels in the layers only that loss trains, and the weight sets the task's
    share of the shared-layer updates (core A5.4, qa 36 SUPERSEDED in part, A5.5.3, C1.6.3.3, C2).
  - Fixed: core A5.3 and A5.3.5 no longer say the widening or the narrowing prevents overfitting.
  - DHEN moved into core A5.7 (a new section) and the A5 page (A5.8.3, with a check question and a
    What to remember line; A5.8.4 "Where the layer comes from"). C1.6.3.1 and C1.6.4 cite it; four
    not-in-core rows deleted (C1: 121). Three check-constants rules added and replayed.

- 2026-12-23. C1.6.3.3 Why c, the Huber passage, reordered to the reader's logic ("what's Huber loss,
  how to calculate it, cap usage, what is delta, how to set its value; compare Huber, MSE and MAE and
  why Huber here; why cap"): retitled "Why Huber, and not MSE or MAE", a summary sentence, then six
  numbered steps: what Huber computes (0.02 and 3.5 at e = 0.2 and 4), the cap, what delta is, how to
  set delta (three steps; 1.345 x the residual standard deviation, general practice, a new not-in-core
  row, C1: 122), a table of MSE, MAE and Huber (loss, gradient, the outlier's pull, what each fits) with
  why Huber over each and RMSE as a metric, and why a cap is needed after the log. Terms gained MAE.

- 2026-12-23. C1.6.3.3 "Why the log of the multiplier" cut from six bullets to three, at the reader's
  request ("too complex... keep the 3 most important bullets... enough to answer an interview
  question"): a lead sentence (the pipeline trains on log(m), exp undoes it), then the largest orders do
  not dominate, relative error, and features as factors. Cut: where the log comes from (folded into the
  lead), the goal is not a normal m, and the link to the log-normal; its not-in-core row deleted (C1:
  121) and the unused term "geometric mean" removed. Block text 1,677 -> 622 characters, 63% shorter.

- 2026-12-23. C1.6.3.3 "Why the log of the multiplier": the three bullets rewritten in the words of a
  spoken interview answer, at the reader's request: it keeps a few large orders from dominating the
  loss (right-skewed over a 400x range), it makes the error relative (a 2x miss costs the same either
  way), and it keeps the loss on the scale of the BCE heads, so no large task weight (part e). "Features
  act as factors" was dropped for the third.

- 2026-12-23. C1.6.3.3 "Why the log of the multiplier": "It makes the error relative" merged into "It
  keeps a few large orders from dominating the loss", at the reader's OK, because the relative error is
  the mechanism behind that bullet, not a second reason. Two bullets remain: large orders do not
  dominate (a 2x miss costs 0.69 on a large order and on a small one, too high or too low), and the loss
  stays on the scale of the BCE heads.

- 2026-12-23. C1.6.3.3 "Why the log of the multiplier": the second bullet names its comparison, at the
  reader's request ("which BCE heads?"): "each converted row's loss on the scale of the CVR losses",
  since the value multiplier and the CVR head of the same leg train on the same conversions (per row,
  Huber 2.5 at a residual of 3 against a BCE of 2.3; per converted row, 1 / 3.8 = 67 / 256 = 0.26).

- 2026-12-23. C1.6.3.3 Huber passage rewritten in the layout of the reader's sample: one line (Huber
  combines MSE and MAE: squared for small errors, linear for large), the two cases of the formula as
  bullets, "Why this design" in three bullets (MSE, MAE, Huber, with the 20x and 5x pulls), and "Why it is
  needed here" in one paragraph with delta. Cut: the cap and delta as separate steps, the three-step
  delta recipe with 1.345 x the standard deviation (its not-in-core row deleted, C1: 120), and the
  comparison table. RMSE moved to its Terms entry.

- 2026-12-23. C1.6.3.3 Huber passage: "Why it is needed here" split into three bullets, at the reader's
  OK after asking twice how to set delta: outliers remain after the log (a residual up to 6, from -3 to
  +3; wrong values), delta as the line between a normal error and an outlier, and how to set it (read a
  first model's held-out residuals, put delta where the tail starts, compare 0.5, 1 and 2; delta = 1 is
  a factor of e in the log).

- 2026-12-23. C1.6.3.3 "Why converted rows only" opens with the formula its bullets rely on, at the
  reader's request ("a formula appears from nowhere"): the multiplier is used only for value
  campaigns, whose value of one impression = paced bid x pCTR x pCVR x m (see C1.2.2), with pCVR the
  chance of an order and m its size against the advertiser's average (worded with P21's terms at the
  merge with P21: it first said "value advertisers" and "bid per conversion").

- 2026-12-23. C1.6.3.3 "Why not one head for value per click" opens with what the alternative is, at
  the reader's request: one regression head predicting pCVR x m as one number, label m for a converted
  click and 0 otherwise. Its bullets now say why that fails: most labels are 0 and 0 has no log, so the
  large orders dominate again; one head learns two things; two heads give each its own loss, with the
  same product, and volume campaigns need pCVR anyway, in paced bid x pCTR x pCVR (corrected the same
  day: it said "pCVR alone"; worded with P21's terms at the merge).

- 2026-12-23. C1.6.3.3 follow-up 4, at the reader's request: "The auction reads only pCTR x pCVR. Why
  not train one CTCVR head on all impressions?" Same number and no selection bias; it differs in a
  rarer label (0.03% = 1% x 3%), in ESMM writing the product into the model (click causes stay in
  pCTR), and in checking each factor; the cost is that pCVR learns only through the product and absorbs
  what pCTR leaves. A new not-in-core row (C1: 121).

- 2026-12-24 (P23). The four notes above quote the page as it stood on 2026-12-23. The design no longer
  trains pCVR through the product, so these passages changed: the step table gives the CVR heads the
  clicked rows and the conv heads every row; the formulas read "paced bid x eCVR x m" and "paced bid x
  eCVR"; follow-up 4 of C1.6.3.3 now asks "The conv head already trains on every impression and has
  no selection bias. Why keep the CVR heads?", and the comparison with ESMM stays in its answer and in
  C1.5.1.2 ("Why not ESMM here").

- 2026-12-24. C1.6.4.1 box: "The three aims" after the two towers, at the reader's request, from the
  reader's own summary of the upgrade: read the history properly, not as a mean; let the user's other
  features steer how it is read; pay for it once per request. The clause "which steer what it keeps
  from the lists" and the sentence "Its user tower lets the user's other features steer how the event
  lists are read" were removed, because aim 2 states them. Aim 3 drops "that leaves budget for 8 cross
  layers" from the chat version: the page does not tie the 8 cross layers to that saving.

- 2026-12-24. C1.6.4.2 "c. The steps", attention pooling: one sentence that the two 32s are separate
  choices, the number of user features (assumed) and the number of seeds (tuned), so step 7 would join
  any two counts. At the reader's request, after asking where the 32 comes from.

- 2026-12-24. C1.6.4.1 restructured at the reader's OK, as problem -> design -> aims -> details -> when
  to upgrade. Box: "The problem" first (the mean loses three things, moved from Why); "The goal"
  renamed "The design: two towers", with the outputs as one sentence and the InterFormer name; "The
  limit" after the aims (one gap stays: every ad gets the same user embedding, the price of aim 3;
  moved from Why); the "Work per request" row of What changes removed (In and out gives the runs);
  When to upgrade 2 gains its failure (no gap: compute and training time for no gain); the So line
  follows the aims. Why, one section per box part (P14): "The design: two towers" opens with why the
  outputs stay (moved from What changes); "The three aims" holds only the mechanism (seeds, one matrix
  per user); "Why the user tower reads no candidate" removed, not moved, because aim 3 and the limit
  state it and Follow-up 1 gives its numbers; the repeated last sentence of "Pick the part by
  measurement" and the whole What goes wrong section removed, each item now stated once elsewhere.
  Merged the same day with P23: the outputs are the nine predictions of the heads, and the auction
  reads six final predictions.

- 2026-12-24. C1.6.4.1 aim 1 rewritten at the reader's request: the DCNv2 ranker can also read the
  history with the mean, attention pooling or a transformer that reads no ad; they differ in the
  weights per action and the order; all three read the same events the same way for every user, which
  aim 2 changes. Aims 2 and 3 kept. Corrected from the reader's version, which said the three encoders
  also have the problem of aim 3: they read no ad, so they already run once per request (C1.4.3.4's
  table: 2,500 pairs once per request). Aim 3 is the constraint the user tower keeps, against designs
  that read the candidate. The sentence on one list per event source was dropped: the four-lists part
  of the box states it, and its Why explains it.

- 2026-12-24. C1.6.4.1 "The problem" rewritten at the reader's request, because the DCNv2 ranker can
  use the mean, attention pooling or a transformer that reads no ad: whichever it uses, two gaps stay
  (every user's events are read the same way; every candidate gets the same vector). To state each fact
  once, aim 1 lost its link and its last two sentences (now in the problem), and the limit opens with
  "The second gap stays" in place of "One gap of the mean stays".

- 2026-12-24. C1.6.4.1 In and out, the feature lookup's output: the 32 user rows are one row of 128
  numbers for each feature of the user and of the request's context, 32 in all (assumed), as in
  C1.6.4.2 step 1. At the reader's request.

- 2026-12-24. C1.6.4.1 "The problem": the two gaps in plain words, at the reader's request: two users
  with the same events get the same summary (history vector), and the summary is the same for every ad
  it scores. The reader keeps the word "summary" and asked for "(history vector)" after it, once.

- 2026-12-24. C1.6.4.1, the token paragraph of the four lists, at the reader's request: the token is
  as in C1.4.3.4 without the action-type row, because the list gives the source; the 4 x 100 x 128
  table is read by the user tower as one list of 400 rows, as in C1.6.4.2 steps 5-6.

- 2026-12-24. C1.6.4.1 "The problem": "or a transformer" became "or a transformer-based summarizer",
  at the reader's request.

- 2026-12-24. C1.6.4.1 "The problem", the second gap, at the reader's request: "and the summary is the
  same for every ad it scores" became "and for one user, all 100 ads that the ranker scores get that
  same summary", because "it" was unclear and the sentence did not name one user and the 100 ads.

- 2026-12-24. C1.6.4.1 "The problem": the two gaps became two bullets, each led by what the encoder
  does not consider, at the reader's request: the user's other features (two users with the same
  events get the same summary), and the candidate ad (for one user, all 100 ads get that same
  summary). Corrected from the reader's version, which led the first gap with "it doesn't consider
  different candidate": that gap is about the user, and the candidate is the second gap.

- 2026-12-24. C1.6.4.1 "The design: two towers": "The upgrade splits the ranker into two towers" became
  "The upgrade changes the user's side of the input. A user tower reads the user's features and history
  first, and the DCNv2 and its heads become the mixed tower", at the reader's request ("the ranker" was
  too broad). Not "only the input": the mixed tower also goes from 2 to 8 cross layers.

- 2026-12-24. The same sentence, at the reader's request: "The upgrade splits the ranker into two
  towers" kept as the lead, then "Specifically, it changes the user's side of the input: ...".

- 2026-12-24. The same sentence, in the reader's frame: the DCNv2 body stays and becomes the mixed tower
  (its cross and deep networks and its heads); the user's input features, their other features and
  their history, get a tower of their own, the user tower.

- 2026-12-24. C1.6.4.1: the part "The sequence features: four event lists" renamed "What the user tower
  reads: four event lists", at the reader's request; its Why section and C1.6.4's list of parts follow.

- 2026-12-24. C1.6.4.1 "What the user tower reads" as four numbered steps, from the reader's own list:
  split the history by source into four lists of at most the last 100 events (with the table); turn
  each event into a token of 128 numbers (the token details); stack into 4 x 100 x 128 and flatten into
  400 rows for the user tower; pad each list shorter than 100 and mask the padding.

- 2026-12-24. C1.6.4.1: the part renamed "How the sequence features enter the user tower: four event
  lists", at the reader's request (the part gives the input; the reading itself is C1.6.4.2), with its
  Why section and C1.6.4's list of parts. Each of the four steps now opens with a bold cue word, from
  the reader's list: Split, Tokenize, Stack, Pad.

- 2026-12-24. C1.6.4.1 Why, the four-lists section: "Other sources fit the same way" (hides, searches or
  saves as more lists; each adds 100 rows; 500 rows give 250,000 pairs per transformer layer against
  160,000; keep a source only if it lowers the validation log loss), at the reader's request after
  asking whether the four sources are the only ones. Marked general practice; not-in-core C1: 131.

- 2026-12-24. C1.6.4.1 step "Tokenize" in sub-steps, at the reader's request, on the example "clicked
  running-shoe ad A 3 minutes ago": the item's ID row (ad ID table, 64; conversions also the ad ID table;
  likes and views the feed's own ID table, no width given), the time row (bucket "0 to 5 minutes", 4
  numbers, 8 buckets assumed), the action-type row skipped (the reader listed an action-type table; this
  design drops it because the list gives the source), the join (68 numbers), and the source's linear
  layer (68 x 128 for an ad source) to 128; all trained with the ranker's loss.

- 2026-12-24. C1.6.4.1 Why, "Why four lists, and not one": the purpose first, "So that no source crowds
  out another", and the last sentence "Four lists give each source its own 100 places", at the
  reader's request after asking whether the purpose is to keep one source from dominating.

- 2026-12-24. C1.6.4.2 "c. The steps": the PFFN bullet split in two, to match steps 3 and 4 of the
  table and the figure, at the reader's request after noticing that the weight generator had no bullet
  (the compression bullet named it before it was introduced). "Weight generator": the 8 rows to one
  128 x 128 matrix per request, by outer products with a learned 8 x 128 table. "The personalized FFN":
  each event times the user's matrix, 400 x 128 in and out. The formula stays only in the Why (P14).

- 2026-12-24. C1.6.4.2 user tower figure: shapes in letters, with this design's numbers as the example
  in brackets, at the reader's request ("F*dm (32 rows x 128)"): F user and context features (32), d_m
  numbers per row (128), K compressed rows (8), S lists (4), L events per list (100), N = S x L (400),
  Q seeds (32). The caption defines the letters. Layer counts and the rank stay numbers. Boxes grew
  to two lines (letters, then numbers), so the figure is taller (viewBox 588).

- 2026-12-24. C1.6.4.2 reorganized for understanding, at the reader's request ("logic optimization"),
  after a run of questions on what each step is for (LCE as mixing, the PFFN's purpose, whether the
  transformer weights events, the missing weight generator): (1) "c. The steps" for the user tower in
  three stages, "Build the user's matrix (steps 1-3)", "Read the history with the matrix (steps 4-6)",
  "Combine what the user did with who the user is (steps 7-8)", each bullet opening with its purpose;
  the PFFN "No event gets a weight here", the transformer's weights "how much each event reads each
  other event", the pooling "The only step that weights the events"; (2) bullets numbered as the
  table, with new bullets for step 1 and step 7, and the "two 32s" sentences moved from the pooling to
  the join; (3) the transformer cost and the DHEN bullet out of the steps, kept once in the Why (the
  cost gains "So layers are added one at a time"; the DHEN section gains "in either tower"); (4) the
  table's step 4 input says the lists are flattened into N x d_m; (5) table (a) in the figure's
  letters, defined once in the box's opening, the figure caption pointing to them. Table (b) and the
  mixed tower figure keep numbers; the bullets keep numbers as the concrete case.

- 2026-12-24. C1.6.4.2 Why, "5. Transformer layers": "Order and source" (no position index, the order
  from each token's time row, a position meaningless after flattening, the time rows showing gaps and
  comparing across lists; the source from each source's own linear layer; no causal mask, as the image
  patches of C1.4.3.3; no CLS row, the seeds give the summary), at the reader's request after asking
  whether the transformer is the candidate-free one and whether it has positional encoding. "The time
  rows give the order" left "What they add" (P14); the Why summary line names the new part.

- 2026-12-24. C1.6.4.2 mixed tower figure: shapes in letters, numbers in brackets, as in the user tower
  figure, at the reader's request: d_m the user embedding (128), d_i the ad's item and interaction
  features (172), d_0 = d_m + d_i the width of x_0 (300), d_h the deep network's output (128); the join
  d_0 + d_h (428). Layer counts, the rank 75 and the hidden widths 1,024, 512, 256 stay numbers. The
  caption defines the letters. Table (b) keeps numbers.

- 2026-12-24. C1.6.4.2 "c. The steps", bullets 1 to 9 (and 11-13's join): letters first, the number
  in brackets after, at the reader's request ("F rows (32)", "F x K table of weights (32 x 8)", "N
  events in and N out (400)", "Q seeds (32)", "(Q + F) x d_m = 64 x 128 = 8,192"; the join's "two
  32s" now "Q and F are separate choices, both 32 here"). The mixed tower's letters (d_i, d_0, d_h)
  joined the user tower's in the box's opening, so they are defined before step 9; the mixed tower
  figure's caption now points to them. Layer counts and ranks stay numbers.

- 2026-12-24. C1.6.4.2 "c. The steps": each bold lead is a verb and a noun, what the step does, with
  the component's name in brackets to match the tables and figures, at the reader's request ("not a
  bare noun like User rows"): "Map each feature to a user row", "Compress the user rows (linear
  compression)", "Generate one matrix per user (weight generator)", "Rewrite each event with the
  user's matrix (personalized FFN, PFFN)", "Let the events read each other (transformer layers,
  optional)", "Weight the events and pool them into Q summary rows (attention pooling)", "Join the
  summary rows with the user rows", "Cross them into one user embedding (user DCNv2)", "Join the user
  embedding with each ad's features (x_0)", "Cross the features of x_0 (cross network)", "Run the deep
  network, join the two outputs and predict (heads)". The purpose sentences that the leads now say
  were cut from the bodies of steps 3, 4 and 5.

- 2026-12-24. C1.6.4.2 Why 5: "Order and source" split into "Order" (no position index, the time row;
  a position meaningless after flattening; the gaps; no causal mask) and "Source" (no source row, each
  source's own linear layer; so the same item gives a different token per list), each as sub-bullets,
  at the reader's request ("too long, order and source separately, bullets"). The CLS sentence, which
  is neither, became its own short bullet "No CLS row".

- 2026-12-24. C1.6.4.2 Why 5, "Order": the sub-bullets reordered, at the reader's request: the two on
  the time row first, then the flattening, then the causal mask.

- 2026-12-24. C1.6.4.2 Why 5, "Source" rewritten, at the reader's request after it read as if the
  transformer had a linear layer per source: the per-source linear layer is named as Tokenize's (the
  source is set before the transformer); the transformer layers share one set of weights across the
  four lists (196,608 per layer in the table), so events of different lists can be compared, and they
  tell the sources apart through the tokens.

- 2026-12-24. C1.6.4.2 Why 6: "Why the transformer layers mix the lists, and the summarizer does not"
  (different jobs: the events read each other across lists, as a click after a view; the summarizer
  keeps each source's own 32 rows; each event already carries the other lists when it is pooled), at
  the reader's request after asking why one step separates the sources and the other does not.

- 2026-12-24. C1.6.4.2's box ends with "After the structure: training and inference, in brief", at the
  reader's request (what to say after the structure, as bullets, in the reader's three points):
  training, log the lists with each impression, cut at serving time; inference, run the user tower
  once per request beside retrieval (within 50ms, copied into the 100 rows, an exact split), and do
  not cache the user embedding across requests (cache the inputs). Each links to C1.6.4.3 or C1.6.4.4,
  which stay the deep dives. The reader left out "the same loss and rows as the DCNv2 ranker".

- 2026-12-24. C1.6.4.2: two static figures, at the reader's request ("visualize each step of attention
  pooling and the transformer layer, with the matrix shapes"), drawn to scale (rows down, numbers
  across), letters with numbers in brackets. viz-C1-6-4-2-transformer, at the end of Why 5: input N x
  d_m; queries, keys, values with one shared set of W_q, W_k, W_v; the N x N weights (magenta); weights
  x values, W_o, residual; the FFN N x 512 -> N x d_m; output N x d_m; one head shown, d_k the head's
  width. viz-C1-6-4-2-pma, after Why 6's step list and code: the list's L x d_m events, the Q x d_m
  seeds (blue), the projections, the Q x L weights per head (4 heads of 32), Q x 32 -> Q x d_m, and
  the S lists stacked into S x Q x d_m (128 rows). Its rows follow the step list's numbers 1 to 5.

- 2026-12-24. C1.6.4.2 Why 5: "Inside one layer" between "What they add" and "Order", at the reader's
  request (Q, K, V, FFN): four numbered steps on the N events, Project (W_q, W_k, W_v, N x d_m each),
  Weight (query . key / sqrt(d_k), softmax per row, N x N, padding 0), Read (weighted sum of values,
  W_o, residual), FFN (d_m -> 512 -> d_m, residual); heads, the LayerNorms as in C1.4.3.3, and the
  output shape after. Points to the figure at the end of Why 5.

- 2026-12-24. C1.6.4.2 Why 5, "Order": the causal-mask item gives both reasons, at the reader's
  request ("the task is to summarize, not to predict the next event"): a causal mask hides the later
  tokens when each token predicts the next one, as in text pretraining; here no event is a target, and
  the target, the impression's labels, comes after the whole list, so no event can see it.

- 2026-12-24. C1.6.4.2 transformer figure: rows 2 and 5 name the LayerNorm ("2. LayerNorm, then
  project", "5. LayerNorm, then FFN on each event"), and the caption says each block starts with a
  LayerNorm and ends with a residual connection, at the reader's request, to match "Inside one layer".

- 2026-12-24. Merged with P29 (the transformer layers run within each list) and P32 (the weight
  generator as one linear transform), which came in before these edits were committed. Redone for P29:
  "Inside one layer" works on the L events of one list (L x d_m, L x L weights of 100 x 100, each list
  its own weights, assumed); the Order and Source sub-bullets start from P29's "Order and source"
  (the gap the time row gives, in place of the flattening; each event reads the 99 others of its list;
  the source needs nothing more because the events that read each other come from one list); the
  transformer figure is redrawn for one list (L x d_m, L x L) plus a row for the S lists. Dropped:
  "the transformer layers share one set of weights across the four lists" and the Why 6 bullet "Why
  the transformer layers mix the lists, and the summarizer does not", which P29's "Why within each
  list" replaces. The PMA figure and "After the structure: training and inference, in brief" are
  unchanged. P32 touched nothing these edits touch.

- 2026-12-25. C1.2.2 Terms: POST_IMPRESSION_CVR and eCVR defined apart, at the reader's request after
  they read as the same thing: POST_IMPRESSION_CVR is the output of one head, one estimate of the rate;
  eCVR is the final estimate of the same probability, blended from three heads and calibrated, and the
  number the auction reads. The eCVR entry ends "So POST_IMPRESSION_CVR and eCVR estimate the same
  rate: the first is one head's output, and eCVR combines three heads." "click path" stays until the
  reader decides on the proposed rename to CTCVR.

- 2026-12-25. C1.7.1 point 1: the formula tree simplified, at the reader's request, to five lines,
  with eCVR in the reader's form, 0.5 x p(click | imp) x p(conv | click) + 0.5 x p(conv | imp); the
  click path and blended POST_CLICK_CVR lines are gone. A list under it explains every term in one or
  two sentences. The design does not change: p(conv | click) is defined as the blended POST_CLICK_CVR
  of C1.2.2, so every number stays (0.105% in C1.2.2, 1.5 times in C1.5.1.2, the figure's values), and
  eCVR's entry names the figure's click path and impression path. Each p() names its head (CTR,
  POST_CLICK_CVR, POST_IMPRESSION_CVR) once, as a names note. The sentence after the block ("The last
  three lines are the blend of C1.2.2...") left, since the eCVR entry says the calibration.

- 2026-12-25. C1.7.1 restructured, at the reader's request, to follow the tree: 1. the tree (with "Three
  parts" pointing to points 2 to 4, and the logging bullet); 2. the paced bid (who sets what, a table of
  max bid / pacing multiplier / paced bid per strategy, "The max bid sets only the scale", "The pacer sets
  the level"); 3. the predictions per leg (the two legs and the 1-day rule, eCVR with its three p() terms,
  m); 4. the platform's two terms, unchanged; 5. one sort and the price (the value per impression and
  eCPM per strategy, calibration makes the comparison fair, second price, GSP). Removed as repeats: the
  term list under the tree (spread into points 2 to 4), point 3 "Where each number comes from", and the
  bullets "The platform bids for every campaign" and "The comparison comes last". The request steps 3
  and 4 point to points 3 and 2. The Why follows the new order: 2 gains "An inaccurate max bid still
  works" (table $100, multiplier 0.2, again $20) and the pacing bullet from the old Why 3; 3 holds why
  the legs add, what eCVR errors cost, what a wrong number does and P and Q; 5 holds V, W, X and GSP.
  No link to C1.7.2 or C1.7.3, because check.py rejects links to later topics. Every number is
  unchanged; the Source line and the C1.7.1 row of partc-not-in-core.md gain the scale and level claim.

- 2026-12-25. C1.7.1 point 2 rewritten as a chain, at the reader's request: why the platform sets the
  bid, then paced bid = max bid x pacing multiplier, then three numbered steps: 1. the pacer sets the
  level (down when spend runs ahead of plan, up when behind); 2. so the max bid only has to be high
  enough, because the multiplier is at most 1; 3. where the max bid comes from, with R explained as a
  return on ad spend (an order value / a return is the most one conversion may cost: $80 / 4 = $20) and
  0.01 chosen so the max bid is far above any needed level. The table follows as the summary, then
  "Only the product counts" (0.005 is small because $8,000 is large; the auction reads $20 and $40).
  Why 2 puts the pacing bullet before "An inaccurate max bid still works", in the box's order.

- 2026-12-25. C1.7.1 Follow-ups gain a seventh question, from the reader's own question: "If the pacer
  moves the multiplier until the budget lasts the day, why does the max bid matter? Why not one large
  max bid for every campaign?" Answer: once settled it would not matter; the max bid sets each
  campaign's start. Advertisers with $20 and $500 orders start at $10 and $250 with the average order
  value / R, and both at $50 with one $10,000 max bid, 5 times off; at most 10% per 15 minutes
  (assumed) takes 16 to 17 updates, about 4 hours. So the max bid must be large enough and on the right
  scale. The 10% limit is stated as assumed, with no pointer to the later pacing topic.

- 2026-12-25. The C1.7.1 Follow-up on the max bid reorganized, at the reader's request, and widened to
  their next question (why divide the average order value by R at all): "Why does the max bid matter,
  and why is it the average order value / R?" The answer leads with the two limits of the pacer (the
  multiplier at most 1; at most 10% per 15 minutes, assumed), then one numbered step per limit: the
  first needs a max bid high enough (the order value alone, $80, stops a campaign that must bid $100;
  R = 0.01 multiplies it by 100), the second needs the right scale ($20 and $500 orders, $10 and $250
  against $50 for both, about 4 hours to correct). It ends "the order value sets the scale and R sets
  the room", and the table number of a volume campaign does both jobs.

- 2026-12-25. C1.7.1 point 1 and point 3: p(conv | imp) renamed p(click & conv | imp). The reader proposed p(conv | imp & click) to make it less
  confusing; that conditions on the click, so it is p(conv | click), the POST_CLICK_CVR head, and not
  the POST_IMPRESSION_CVR head, which since P36 predicts a click and then a conversion per impression.
  The joint event before the bar keeps the impression as the denominator. The eCVR entry gains "Both
  terms estimate the same chance, because p(click | imp) x p(conv | click) = p(click & conv | imp)."

- 2026-12-26. Problem navigation: the Ad auction (now C1.2.2) comes before the Model objective (now
  C1.2.3), at the reader's request, because the auction's rule decides what the model must predict. This
  changes P3's order: business objectives, the auction, then what the model optimizes, then scale,
  latency and the other constraints. The reader first proposed merging all of C1.7 into C1.2; on advice
  they kept C1.7 after the models (it is how, not what; deep dives; it links back to C1.3, C1.5 and C1.6
  thirty times; P9's request path) and swapped only the two topics. Details and the number table are in
  tree-moves.md. "Calibrated" is now defined in the auction's Terms; the model objective opens with "The
  auction ranks and prices the ads by the value of one impression (see C1.2.2). So the model predicts,
  for each impression, what that value needs."

- 2026-12-26. C1.2.1 Why 1: a paragraph "Revenue now and revenue later", at the reader's request. The
  reader noted that revenue on one day is set by the budgets and asked whether advertiser value should be
  the primary goal, since it moves first. Kept: platform revenue stays primary. The paragraph says that a
  better ranker changes what each budget buys, that revenue grows later, and on the same day only for
  campaigns that could not spend their budget, so the A/B test reads advertiser value as the early sign
  and revenue must not drop. It also says why advertiser value is not the objective on its own: a lower
  price per impression raises every return and cuts revenue. Marked general practice, not yet in core.

- 2026-12-27. C1.2.1 goals table: advertiser value split into two rows, at the reader's request: volume
  campaigns (cost per conversion, conversions delivered, share of budget spent) and value campaigns
  (return on ad spend, sales delivered, share of budget spent). The reader asked whether ad engagement
  should list m; not m, because the table holds observed metrics and m is a prediction (C1.8 evaluates
  it). Its observed counterpart, sales per conversion, joins CTR and CVR, which now explain changes in
  advertiser value and revenue: return on ad spend = CTR x CVR x sales per conversion / price per
  impression. Terms gain sales per conversion, the metrics table gains the two counts, with one sentence
  on why counts are read beside ratios. Mock Q01's copy of the table is split the same way.

- 2026-12-27. C1.8.1 launch table: the Advertisers row split the same way as C1.2.1 (volume campaigns:
  cost per conversion, conversions delivered, share of budget spent; value campaigns: the return on ad
  spend, sales delivered, share of budget spent). "Conversions per dollar" removed as a metric, because it
  is 1 / cost per conversion (one term per concept): in C1.8.1, in C1.8.3 point 3 (now cost per
  conversion, the return on ad spend of value campaigns and the share of budget spent) and in mock Q01.

- 2026-12-27. C1.2.1 point 2 opens with two clarifying questions, in the reader's template: Q1 "What does
  an advertiser set for a campaign?" and Q2 "Which bid strategies do the campaigns use: only highest
  volume, only highest value, or both?", each with an Assume line and a Why ask line. The reader first
  phrased Q2 as "what does the model optimize for, value or volume"; it asks about the advertisers instead,
  because each campaign picks its strategy and the model serves both kinds, and what the model optimizes
  is C1.2.3's question. The paced bid bullet below the table drops "The platform bids for the campaign",
  which Q1's Why ask now says.

- 2026-12-27. C1.2.1 point 2: Q2's Why ask now reads "the two strategies compute the value of one
  impression with different formulas, in the table below. So the bid strategy decides which predictions
  that value needs. A value campaign needs one more prediction, the value multiplier", in the reader's
  wording, with the middle sentence taken from the box's So line. The So line keeps only the billing
  consequence, "the advertiser pays for each impression, and a prediction that is too high makes it
  overpay", because it follows from the Billing bullet and does not explain why Q2 is asked.

- 2026-12-27. C1.2.1 Why 1: the paragraph "Revenue now and revenue later" becomes a heading that names
  the question it answers, "Why the A/B test reads advertiser value first, while revenue stays the
  objective", and six bullets with bold leads (revenue on one day; what a better ranker changes; revenue
  later; the exception; so, in the A/B test; why advertiser value is not the objective), at the reader's
  request: no long paragraph. The Why summary line follows.

- 2026-12-27. C1.2.1 Why 2, at the reader's request: the logic list puts "the paced bid enters the value
  of an impression" (now 3) before "every campaign is billed per impression" (now 4), so the paced bid
  steps (1 to 3) and the billing steps (4 to 5) each run in one line, in the box's order. The subsections
  follow: what a value campaign adds, the paced bid and the budget, then why every campaign is billed per
  impression, what the paced bid means when billing is per impression, and who pays for a wrong
  prediction. The value campaign's Billing bullet moved into the billing subsection, as its last
  sentence. No text changed otherwise.

- 2026-12-27. C1.2.2's question now reads "How do the paced bids and the predictions pick the winning ad,
  which price rule sets what the winner pays, and how is that different from ranking short videos for
  watch time?", at the reader's request ("which price rule" in place of "set its price"). The reader's
  draft also wrote "the bids" and dropped the comparison with short videos; kept "the paced bids" (P5)
  and the comparison, because the box, a Why section, the contrast figure and the C1.2 root answer it.

- 2026-12-27. C1.2.2 box, "Say why", rewritten as a chain at the reader's request: the winner pays the
  runner-up's value, not its own; so the paced bid decides only whether the ad wins, not what it pays; so
  one paced bid per campaign is enough, and it can be what one conversion is worth to the campaign, with
  no guess about the other bids; under the first price the platform would have to guess the runner-up's
  value in every auction. The reader's draft said the paced bid "can reflect the real value of a bid";
  the page says "what one conversion is worth to the campaign", the definition in C1.2.1.

- 2026-12-27. C1.2.1 Why 2, "What a value campaign adds": one sentence, "So while the predictions are
  right, the return on ad spend stays at or above 80 / 40 = 2." The reader had read the paced bid as the
  cost per conversion for a volume campaign and as the return on ad spend for a value campaign. The
  paced bid is the input; it bounds the outcomes: the cost per conversion stays at or below it, and the
  return on ad spend at or above the average order value / the paced bid, while the predictions are right.

- 2026-12-27. C1.2.3 box: the value is written as a tree, in the form of C1.7.1, at the reader's request:
  total value = value of one impression + quality value; value of one impression = paced bid x eCVR x m
  (m the value multiplier, 1 for a volume campaign), in place of one line per campaign kind; eCVR = 0.5 x
  p(click | imp) x p(conv | click) + 0.5 x p(click & conv | imp), as in C1.7.1. The tree leaves out what
  C1.2.3 has not taught yet: the legs, the subsidy and max bid x pacing multiplier. The quality value
  paragraph drops "The auction adds it to the value of the impression", which the tree says.
  POST_IMPRESSION_CVR is now defined as P(click & conversion | impression) in the C1.2.3 and C1.6.3
  tables and in not-in-core, matching C1.7.1.

- 2026-12-27. C1.2.3 review, "all" at the reader's request. (1) The tree's total value adds the subsidy, as
  in C1.7.1, with one sentence: an amount the platform adds for a category of ads, which the model predicts
  nothing for. (2) eCVR's formula appears once, in the tree: "How eCVR is computed" names the two paths and
  alpha, and the worked block keeps only the numbers. (3) "One formula" (m = 1 for a volume campaign) is
  left only in the tree. (4) The Why example names ad F of C1.2.2. (5) The box opens with a clarifying
  question in the Q / Assume / Why ask form: which event a campaign counts; the Why subsection "Why ask
  early what campaigns count" moves to the front, in the box's order. (6) Four follow-ups that repeated the
  Why were dropped (three predictions, calibration, long dwell, multiplier); two stay. (7) One term: "value
  of one impression" and "value of an impression" become "value per impression" on the whole page, in
  GUIDE.md and in mock Q01.

- 2026-12-27. Why two legs and why two paths, said in the main boxes as issue and fix, at the reader's
  request ("language simple, logic clear"). C1.2.3 box: "Why two paths. Each path fixes the issue of the
  other": the click path fixes rare labels and has the sample selection bias and a product of errors; the
  direct path fixes the sample selection bias and is noisy; so the blend is steadier. The C1.2.3 Why keeps
  only what the box does not say: "The two paths, in numbers" (0.1% = 2% x 5%, 1 in 20 against 1 in
  1,000, 21%), alpha tuned, calibration after the blend; its strength and weakness table is gone. C1.7.1
  box point 3: "Two legs" gains the issue (conversions arrive late, so recent rows read 0; waiting 7 days
  makes the rows old) and the fix (split at day 1: final after 1 day, 60% of the conversions; see
  C1.5.1.3); "Why two paths" is its own bullet, and the issue clauses left the p(...) definitions. C1.2.3
  does not mention the legs, which C1.5.1.3 teaches later.

- 2026-12-27. C1.2.3 box order, at the reader's request: the box now follows the tree. The eCVR thread runs
  without a break (what eCVR is, naming CTR = p(click | imp), POST_CLICK_CVR = p(conv | click) and
  POST_IMPRESSION_CVR = p(click & conv | imp); how it is computed; why two paths), then one sentence on m
  (a prediction: this user's expected order value / the advertiser's average; only value campaigns use
  it), then the quality value and the subsidy. The candidate-target table moved from the middle of the eCVR
  thread to just before the So line, as "Every candidate target, and which ones this design predicts", and
  its first column keeps only the names, which the eCVR paragraph now defines.

- 2026-12-27. "Buy", not "count", for what a campaign pays to get, at the reader's request ("count" was
  hard to read). C1.2.3's clarifying question now reads "What does the campaign buy with its budget:
  clicks, or conversions such as purchases or app installs?", and its Why ask says how the answer sets the
  value per impression (the paced bid times p(click), or times eCVR) and so the tasks. Every "a campaign
  counts clicks / conversions / dwell time" on the page became "buys" (C1.2.1, C1.2.3, C1.3.2, C1.5.4.2
  and one tree-data link), matching C1.2.1's "what the campaign's budget should buy". "Count" stays where
  it means the attribution window ("counts conversions for 7 days", "counts the day-1 leg alone") or a
  number.

- 2026-12-27. C1.2.3's clarifying question covers value campaigns, at the reader's request: Assume reads
  "conversions, for both volume and value campaigns (see C1.2.1)", and Why ask holds a table of what the
  campaign buys (clicks; conversions, volume; conversions, value), its value per impression and its tasks
  (1, 3, 4). The reader proposed asking volume or value again here, assuming volume only, and counting
  heads and legs in C1.2.3; kept instead: volume or value stays C1.2.1's Q2, the assumption stays both,
  and C1.2.3 counts tasks, because the legs come with the delayed conversions of C1.5.1.3. The Why
  subsection "How many tasks" repeated the new table and was dropped. C1.6.3.1 gains the reader's head
  count: "Volume campaigns read seven of these heads. Value campaigns also read the two m heads."

- 2026-12-27. Revises P36's "The material does not talk about conversions with no click", at the reader's
  decision. C1.2.3 names them once: the box says "This design counts only click-through conversions: a click
  on the ad, then a conversion. View-through conversions, with no click, are out of scope (assumed)." The
  Why gains "If view-through conversions counted, how would eCVR change?", in the reader's points: add a
  term, p(no click & conv | imp), from a separate head or model, outside the blend, whose two weights still
  sum to 1; why add and not blend (the blend averages two estimates of one quantity; a view-through
  conversion is a different event), with an illustrative 0.11% + 0.03%; each campaign decides whether and
  how it counts view-through, and a discount it sets is a business weight, not a blend weight; the labels
  are noisier and not always caused by the ad. The rest of P36 stands: the heads, the masking of a
  conversion with no click in the POST_IMPRESSION_CVR loss, and no view-through anywhere else.

- 2026-12-27. C1.2.3 box, after the view-through sentence, two notes at the reader's request: "Why left out"
  (to keep the design small: a task with its own head or model, labels the ad did not always cause, six
  tasks already, little interview time; production adds them for the campaigns that count view-through)
  and "One model, also to keep it small" (production often splits the tasks across several models, such
  as a rate model and a value model; each can still have one main head and auxiliary heads; eCVR then
  combines their outputs). The reader's draft said "5-9 heads" and "a separate model for each task"; the
  page says six tasks (the legs and the nine heads come later) and "several models", as C1.6.3.1 does.
  C1.6.3.1's Why "One model, where production often runs several" gains "A split model still has several
  heads", with a CTR head as the auxiliary example and each output calibrated on its own.

- 2026-12-27. C1.2.4 Why, "The baseline the model must beat", at the reader's request: the reader read a
  constant 1% as already perfect. It now says that 1% is right on average but cannot tell which
  impressions get a click, and shows a model with the same 1% average that does better: 5% on 100
  impressions with 5 clicks and 0.56% on 900 with 5 clicks, log loss 0.0508 against 0.0560 (computed).
  Calibration checks only the average.

- 2026-12-27. The C1.7 root opens with the handoff from the models, at the reader's request: "From the
  ranker to the auction. The ranker gives the predictions per ad. The auction then turns them into one
  value per ad, and picks and prices the winner." The plan sentence below now starts "This branch starts
  with that one value, the total value". The reader had asked whether C1.7 should become C1.6.5; it stays
  its own branch (P9: the request path already runs ranker, then auction; pacing and ad load are not a
  stage of the request; the renumbering would touch about 375 references).

- 2026-12-27, on the rebase onto the collaborator's 35c10a4 (C1.6.5 Focused models in production; the
  long-dwell and hide heads auxiliary, never served). C1.2.3's "One model, also to keep it small" now names
  the three focused models (a CTR model, a CVR model, a value model) and says eCVR combines the outputs of
  the CTR model and the CVR model. C1.6.3.1's "A split model still has several heads" is removed, because
  C1.6.5 now teaches it. C1.6.3.1 now says "Volume campaigns read five of these heads, the ones inside eCVR.
  Value campaigns also read the two m heads", in place of seven and nine, since the auxiliary heads are not
  served. The C1.7 root keeps the collaborator's list item (no P(long dwell) and P(hide)) and the new
  handoff sentence.

- 2026-12-27. C1.2.3 box: eCVR in three points, in the reader's frame. 1. What it is: the definition, and
  how to read it (0.11% is about 11 conversions in 10,000 such impressions; times a paced bid of $20,
  illustrative, one impression is worth $0.022). 2. Why two paths, from three predictions: the three
  probabilities, the two paths, the worked block, and the issue each path fixes. 3. What this design leaves
  out, and why: view-through conversions, and several models (one model for all six tasks; its why is now
  that each prediction needs the same label, loss and calibration in either design, so one model shows all
  of them with less to explain). The value multiplier, quality value and subsidy follow, as in the tree.
  The Why now has "The two paths, in numbers" before "If view-through conversions counted", in box order.

- 2026-12-27. C1.3.1, the record table, at the reader's request, to help remember the third group: its rows
  now run in the order of one decision. Experiment arm, model versions, raw feature values, the head
  outputs and model output before the last correction, the served predictions after it, the exploration
  flag and policy version, P(shown). The group label reads "which models ran, what they read and said, and
  who picked the ad". The three groups and their order stay.

- 2026-12-27. C1.3.1, the record table, "What it cost": the field cell now follows the value tree, at the
  reader's request, to help remember it: "the bid strategy; every amount of the value tree that is not a
  prediction (see C1.2.3): the paced bid, the quality value and the subsidy; the eCPM; the price charged".
  It replaces "every other amount that the auction used". The max bid and the pacing multiplier are not
  named, because C1.7 teaches them.

- 2026-12-27. C1.3.1, the record table, "What it cost": the field cell is now four bullets, at the reader's
  request: The formula (the bid strategy), The amounts (every number in that formula that is not a
  prediction: the paced bid, the quality value and the subsidy), The score (the eCPM, the total value times
  1,000), The price (the price charged). The reader's note on "every other amount" is left out, because
  the table no longer uses that phrase.

- 2026-12-27. C1.3.1, at the reader's question whether model versions should also cover embedding table
  versions, pretrained model versions and constants such as missing-value defaults: the constants and the
  embedding tables trained with the model are already covered, because the model artifact stores them per
  version. An input with its own schedule is not. The record table's row now reads "model versions, and
  the version of each input that updates on its own schedule, such as the pretrained encoder of the ad's
  images", and the constants bullet ends with "Inputs with their own schedule. A pretrained encoder, or an
  embedding table refreshed apart from the model, can change while the model version stays the same. So the
  record logs its version too."

- 2026-12-27. C1.3.1 Why, "Why the record holds more than the labels", in the reader's order: 1. the
  features the model read (a value computed later is a different value); 2. three more jobs, each with its
  own fields: correcting bias (slot position; P(shown) and the exploration flag), checking calibration (the
  prediction before and after the last correction), replaying past auctions (the bid strategy, the paced
  bid, the eCPM and the price); 3. log them at serving. The reader's draft said training serves the three
  jobs; only bias correction is part of training, so the page says "three more jobs". "Before and after
  calibration" became "before and after the last correction", since the bucket layers calibrate inside
  the model and the last correction runs in serving.

- 2026-12-27. C1.3.2, at the reader's note that it did not discuss the heads of volume and value
  campaigns. The reader said 7 and 9 heads; since 35c10a4 the auction reads 5 heads for a volume campaign
  and 7 for a value campaign, of 9 trained, and the labels do not split by bid strategy. So the label table
  gains a "Trains" column; point 4 ends "So a row carries up to nine labels, one per head"; a paragraph
  "The labels do not depend on the bid strategy" says that every row trains each head whose label it has,
  and that the bid strategy changes only which heads the auction reads; the So line ends with the nine
  labels. The not-in-core C1 count is now 139 (one row from the C1.3.1 own-schedule edit, one from this).

- 2026-12-27. C1.3.2 reordered, at the reader's request, so that the box answers its question in order:
  which labels (1. the labels, 2. the value label, 3. the delay, with the nine labels and "The labels do
  not depend on the bid strategy"), how they are joined (4. the label join), which is ground truth (5).
  The Why follows: the value label, the volume campaign that reports values and the delay first, then the
  join and attribution. The So line now leads with the nine labels and drops "trained the direct way",
  which read like eCVR's direct path.

- 2026-12-27. C1.3.2, under the label table, at the reader's question why the labels are not per leg:
  "Two heads from one label. Point 3 splits each conversion label and the value label at day 1. So each of
  them trains two heads: one on the part within 1 day of the click, and one on the part on days 2 to 7."
  The table stays one row per event, because the four kinds of rows and the value label rules are written
  for the 7-day labels.

- 2026-12-27. The label "Conversion" (per impression: a click and then a conversion) is now "Conversion
  after the impression", at the reader's request, beside "Conversion after the click", so the two labels
  read like their heads, POST_IMPRESSION_CVR and POST_CLICK_CVR. Renamed where that one label is meant: the
  C1.3.2 label table and the table of the four kinds of rows, its So line, example, join step, follow-ups,
  What goes wrong and Source; C1.2.3's Terms table ("conversion of the impression"); tree-data; C1.6.3.3
  ("The label of the conversion after the impression"). Where both labels are meant, the page says "both
  conversion labels" (C1.3.2's attribution example, C1.4.2's example) or keeps the plural "conversion
  labels".

- 2026-12-27. C1.3.2's label table: each Value cell is three bullets, at the reader's request: 1 when, 0
  when, missing when (the value multiplier: a ratio, never 0, missing when). A paragraph under the table
  defines Missing as a loss mask, so the "Missing" and "A 0 needs a closed window" bullets under the four
  kinds of rows are gone; the table now says both. The reason for masking kind d is revised: its label is
  uncertain, because the logs may have missed a click, such as one on another device; a 1 would count a
  conversion with no click; the rows are few, so the mask changes the rate very little. The old reason, "a 0
  would count a buyer as a negative", was Claude's reading (not-in-core says so) and did not hold: the head's
  event is a click and then a conversion, which did not happen. The follow-up and What goes wrong follow:
  the failure is now a kind-d row labeled 1. The mask itself, the collaborator's rule of 2026-12-25, stays.

- 2026-12-27. Revises P36's mask, at the reader's decision: a row with a conversion and no click (kind d)
  is now a 0 for the conversion after the impression, and the POST_IMPRESSION_CVR losses count it. The
  reader's argument: POST_IMPRESSION_CVR = P(click & conversion | impression) is defined over every
  impression, and on a kind-d row the click did not happen. Claude agreed and added two points: CTR counts
  the row as a non-click, so a mask makes the direct path estimate a different rate from the click path
  (CTR x POST_CLICK_CVR), though the page says both paths estimate one rate; and the mask's reason given on
  the page earlier the same day (a click the logs missed) does not hold, because the CTR label would then
  be wrong too and CTR still counts the row. The difference in the rate is small (1,000 / 1,000,000 = 0.100%
  against 1,000 / 999,700 = 0.1003%, illustrative), and eCVR's last correction would absorb it. P36 records
  the collaborator's words "we also mask out rows that is with conversion but no click (we tried to use all
  the impression data)", which may be a result from practice; the reader means to ask the collaborator what
  got worse with all impressions. Changed: C1.3.2 (label table, the four kinds, the kind-d paragraph, the
  So line, the follow-up, What goes wrong now also names the mask, Source), tree-data, C1.5.1.2, C1.6.3.2,
  C1.6.3.3 (loss table, kinds table, the batch example's row 7, the masks figure, Source). The POST_CLICK_CVR
  and value multiplier heads still mask the row. The 1 / w weight now reads "each kept row with no click"
  (11 places), because a kept kind-d row is a non-click that downsampling kept like any other.

- 2026-12-27. C1.3.2 label table, value multiplier, Missing: "when no click was followed by a conversion
  (kinds a, b and d, below), when the order has no reported value, or when its value fails the filters".
  The reader asked whether it should say "no conversion after the click or impression". Not added: the two
  conversion labels mark one event, a click and then a conversion, and "or impression" would read as
  including kind d, whose order the value heads leave out, because eCVR counts only conversions after a
  click and m must describe those orders.

- 2026-12-27. C1.3.2, the table of the four kinds of rows gains a "Value multiplier" column, at the reader's
  request: missing on kinds a, b and d; on kind c "the ratio, such as 200 / 80 = 2.5; missing with no
  reported value" (the $200 order and the $80 average of the Why's worked value label).

- 2026-12-27. C1.3.2, three small fixes at the reader's request. "Every campaign buys conversions, so the
  platform sees the conversions of every ad" moved from between the two tables of point 1 to point 4, as
  "Where the conversions come from". The Terms define "converted row" as a row of kind c, a click followed
  by a conversion, because kind d is now named as a conversion with no click and about 10 places on the page
  say "converted rows" for kind c; the So line says "converted rows (kind c)". Point 5's proxy sentence
  reads "It arrives within minutes, and 20 times as often as a conversion", in place of "so it is the faster
  proxy", which compared it with nothing.

- 2026-12-27. C1.3.2: point 3, the delay of each conversion, is merged into "Two heads from one label"
  under the label table, at the reader's request, with the reason in two sentences: a 7-day label is final
  only after 7 days, so the newest rows it can train on are a week old; the day-1 label is final after 1
  day and holds about 60% of the conversions (assumed in C1.3.1), so most conversions reach the model 6
  days sooner. "The labels do not depend on the bid strategy" follows it. The join and ground truth are now
  points 3 and 4, the Trains column says "(see below)", and the Why's "Why the delay is stored" comes first.

- 2026-12-27. C1.3.2's "Two heads from one label" now says "So the six labels of the table train nine heads:
  click, long dwell and hide train one head each, and the conversion after the impression, the conversion
  after the click and the value multiplier train two each", at the reader's request. The reader wrote "5
  labels"; the table has six.

- 2026-12-27. C1.3.2's point 3, the label join, is one sentence, at the reader's request, since the join's
  mechanics do not change the design: "After each label's window closes, a left join on the request ID and
  the ad ID attaches the click and conversion events to the impressions, once duplicates and invalid traffic
  are removed." "Where the conversions come from" moved into the Why's "The label join, step by step" as
  its first step.

- 2026-12-27. C1.3.2's point 4, ground truth and proxies, at the reader's request: the ground truth says
  why (the campaign pays for the conversion, see C1.2.3), and the proxy says how the click is used (it
  trains CTR and gives the shared layers more signal) and what goes wrong with clicks alone.

- 2026-12-27. C1.3.2 renamed "Labels and the heads they train", at the reader's request, with the question
  "Which labels does each impression carry, when is each one missing, which heads do they train, and which
  label is the ground truth?". The join is one sentence of the box now, so it left the title and the
  question.

- 2026-12-27. C1.2.3 Why, "Events that no campaign buys", gains one short bullet after "Why auxiliary
  tasks", at the reader's request, short as P38 asks: "Why not served. No part of the score reads them: no
  campaign buys these events, and the quality value uses the ad's real hides and reports. Serving a head
  would add calibration, monitoring and a launch check for a number that nothing reads."

- 2026-12-27. C1.3.2's point 4 rephrased in the order of the chat explanation the reader liked, kept
  short: ground truth is what the campaign pays for; the click is a proxy the campaign does not pay for,
  fast and dense, so it trains CTR and the shared layers, and alone it misleads (50 clicks and 1 conversion
  would beat 10 clicks and 5, illustrative); the long-term goals are in no label, because a label records
  one impression.

- 2026-12-27. C1.3.1's point 3 opens with the label events, at the reader's note that the topic did not
  say which events give the labels or when they happen: a table of the click, the long dwell and hide, and
  the conversion, with who logs each and what it carries (IDs, the order value and currency, the time), and
  "The time from the click to the conversion decides whether a conversion falls inside the window." It
  does not point to C1.3.2's join or day-1 split, which come later. Not-in-core C1 count: 140.

- 2026-12-27. C1.4.1's Follow-ups gain a second question, at the reader's request: "The user has a top-10
  list of topics, each with an interest score. How does it reach the user tower, and how does it reach the
  ranker?", answered as a count per category is in the Why (an interest-weighted mean of topic embeddings,
  empty slots skipped; the ad's topic score, or 0, in the ranker). A follow-up, so the Why does not repeat
  the mechanism (P14). Six questions became seven.

- 2026-12-28. C1.5.1 reviewed at the reader's request, five changes: (1) the C1.5.1 table blends "the two
  paths" into eCVR, not "the two heads", and a recent 0 makes "the conversion heads" too low, not
  POST_CLICK_CVR alone (C1.3.2's What goes wrong had the same slip, fixed too); (2) C1.5.1.2's last
  follow-up says why a cost per conversion above the bid leads to the check: eCVR is too high somewhere;
  (3) C1.5.1.2's names of the two selection biases cut to three sentences (no ESAM, survey, MNAR or third
  meaning), since C1 is no literature review (P26); (4) C1.5.1.3's four follow-ups, which each repeated the
  box or the Why (P14), became one: "Why split at 1 day?"; (5) its 60% marked assumed.

- 2026-12-28. C1.5.1.2's point 3 writes the blend in probabilities, at the reader's request, in C1.2.3's
  notation: "eCVR = alpha x p(click | imp) x p(conv | click) + (1 - alpha) x p(click & conv | imp)",
  then which term is the click path and which the direct path, with their heads.
- 2026-12-28: C1.5.3.1 leakage table, Labels row: "so the last training rows collect labels during the test days" replaced by a concrete case: "So if the test started on day 22, a day-21 click could take its label from a conversion on day 24, a test day." The reader asked for an added example of the training labels leaking a test-day feature, such as "clicks in the last 7 days"; that feature is computed before its row's time, so it does not leak, and the example shows the label itself as the test-day event instead.
- 2026-12-28: C1.5.3.1 point 3, Detect leakage: the one long paragraph became three bullets in order, at the reader's request ("too hard to understand"): the sign (an offline gain that is too large), the suspect (one feature far stronger than the rest: permutation importance, then an ablation), and the proof (its training values differ from the values that serving logged for the same rows).
- 2026-12-28: C1.9.1 gained catalog coverage, the second share of C1.5.1.1's exposure tracking, which was missing there: in the Business bullet ("the share of eligible ads that get any impression (catalog coverage)") and in the alert table row ("Share of impressions to new ads and new advertisers, and catalog coverage": they fall across retrains). Found when the reader asked whether every detection check of C1.5 is in C1.9.1; the others were. C1.9.1's Source line now cites core B8.5 (catalog coverage tracked over time).
- 2026-12-29: C1.7.1 Follow-ups gained an eighth question, at the reader's request: "The quality value comes from the ad's real hides and reports. How would the predicted long dwell and hide enter it?" The answer: quality value = w_d x (p_d - mean_d) - w_h x (p_h - mean_h); each prediction times the dollars one event is worth; the means make an average ad 0; the weights usually set by A/B tests; ad G's -$0.010 from p_h = 2.2% against 0.2% at w_h = $0.50; the gain and the cost. The design keeps the real hides and reports (the collaborator, 2026-12-27). Source line and partc-not-in-core.md (now 143) updated.
- 2026-12-29: Focused models in production moved from C1.6.5, after the InterFormer ranker, into the DCNv2 ranker as C1.6.3.5, at the reader's request: say first that production runs separate models, then that the design discusses one. C1.6.3.1 opens with that frame ("One model here, three in production"), moved from the end of its What to lay out. The topic's logic was fixed: the reasons to split are the seesaw, after task weights and MMoE or PLE, and the retraining pace; "Each model has one main prediction" (wrong for the CVR model's four main heads) became "MetaBalance toward its main heads (see C1.6.3.3)"; its pros and cons, the mirror of the one-body pros and cons in C1.6.3.1's Why, were cut, and what is new joined "What changes from one model"; the repeated checks of a new CTR model became one What goes wrong bullet, and the follow-ups went from three to two. Trade-offs across stages moved back to C1.6.5. P37's rule, tree-moves.md, partc-not-in-core.md and the question files Q01, Q03 and Q05 follow; data.js was rebuilt, and the room on claude.ai was not republished.
- 2026-12-29: C1.6.4.5 Further upgrades, a new part 5 of the InterFormer ranker, at the reader's request: "after InterFormer, briefly discuss the further upgrades, such as MMoE, DHEN and Wukong; do not spend much time, only a few words to tell the interviewer what they do; put the important details in the Why in case the interviewer digs". What to lay out: one framing line, one table (MMoE then PLE, DHEN, Wukong: the part each changes and the sign that calls for it) and a So: line. The Why: where each sits in the InterFormer ranker and what it costs (paid once per ad in the mixed tower); the DHEN and Wukong details with the paper numbers, moved from part d of C1.6.3.1's Why, which now keeps one line for each and its qualitative "Why InterFormer over DHEN and Wukong here"; what goes wrong. MMoE's details stay in C1.6.3.2, because C1.6.3.5 uses them. The NE term moved with the numbers. C1.6.4's parts list, the TOC, partc-not-in-core.md (now 144) and tree-moves.md follow.
- 2026-12-29: C1.6.3.1 logic review, at the reader's request ("can the logic of C1.6.3.1 be improved further"), applied: (1) the Why's "One model, where production often runs several" moved to the top of the Why as "One model here, three in production", to follow the What to lay out, which now opens with that frame; (2) part d no longer lists the three upgrades a third time (the table's last three rows and DCNv2's three gaps already do): it is now "d. Why InterFormer over DHEN and Wukong here", the DHEN and Wukong lines were cut, and the InterFormer paper's idea (late fusion, the two-way flow, the non-sequential models, less is lost) moved to a new first section of C1.6.4.1's Why, with the late fusion term; its "When it pays off" was cut, because C1.6.4.1 has how to pick the part to upgrade; (3) the So: line now concludes the box: "with about 1ms per ad, the ranker can cross the user and the ad inside one network and give the nine predictions in one pass, which retrieval cannot afford for 50,000 ads. DCNv2 does this with a small cross network, so it sets the baseline for every later ranker."; (4) the follow-up "Why present one model?" was cut, because the frame says it; (5) "Why not start with DHEN?" lost the two sentences that C1.6.4.5 holds; (6) "Why not order by the two-tower score?" kept only its own points, one score and an InfoNCE level; (7) the goal no longer repeats "five of them into eCVR"; (8) the nine-heads table uses C1.2.3's notation: p(click | imp), p(conv | click), p(click & conv | imp), p(dwell | imp) and p(hide | imp). C1.6.3.1's Source no longer cites core B3.4 (Fusion), which C1.6.4.1's Source already cites.
## P20. The quality value and the subsidy: their purpose, and one example each

**The reader's words (2026-12-23).** Asked for Claude's understanding of the two terms, the reader
explained: "quality value is something for how good the ad is for the user in dollars. bad ads will cost
the company later, since [users] might use the app less for example. Bad signal is hiding the ad,
reporting it, etc. good signal is tapping show more, saving the ad etc. most ads get 0, a few bad ones
get negative values." And: "subsidy is for the company to boost some ads as a percentage. for example,
new advertiser, the product the company want to grow, some could also get negative subsidy for example
the advertiser unlikely to pay their bill." Then: "This is deviating too much from the real important
problem, so you don't need to mention how to compute it, but rather describe the purpose, what's usually
happen, that's it, to simplify." Then: "you could just give quality value and subsidy value examples, to
show that some ads with highest ad value sometimes lose due to this. and that's it". Then: "So have you
considered the auction to be based on ads value x (1 + subsidy) + quality value? do you think it's
necessary to mention subsidy is a percentage? I think we could just say oh subsidy is something we need
to add, but hide the details of how to calculate to simplify". And: "I heard that in order to reduce
legal risk, subsidy could only be applied to categories but not a specific advertiser".

**The rule.**

- The quality value and the subsidy are side terms of the total value. The page gives their purpose and
  what usually happens. It never says how they are computed: no formula, no exchange rate, and no
  worked computation of either term.
- The quality value is how good the ad is for the user, in dollars. A bad ad costs the platform later,
  because users who see bad ads use the app less. Bad signals: hides and reports. Good signals: "show
  more" taps and saves. Most ads get 0, and a few bad ones get a value below 0.
- The subsidy is an amount that the platform adds to boost a category of ads, for a goal of its own:
  the ads of new advertisers, or a product it wants to grow. It is below 0 for advertisers that are
  unlikely to pay their bills. It applies to a whole category and never to one specific advertiser,
  because a rule for one advertiser would raise the legal risk.
- One example each shows the ad with the highest value per impression losing: ad G to ad H through a
  quality value, and ad W to ad N through a subsidy.
- The tree keeps the line total value = value per impression + quality value + subsidy. The reader's
  form, value x (1 + subsidy) + quality value, gives the same total when the subsidy is read in
  dollars, so the page does not say that the subsidy is a percentage.

**Corrections to the reader's version.** None. The long dwell stays a good signal for the quality
value, beside the reader's examples, because the ranker keeps its long-dwell head.

**Applied.** C1 on 2026-12-23:

- C1.2.2: the quality value as how good the ad is for the user, with no exchange rate; the long dwell
  enters it as a good signal; the What-goes-wrong bullet on dwell seconds added to dollars was removed.
- C1.7.1: part 4 of the box, now "Two terms that the platform adds"; the price with no subtraction
  formula; figure `viz-C1-7-1-tree` without its two toggles, the quality value and the subsidy shown as
  $0 for most ads; Why part 4 holds the two examples; ad W's quality value is $0, so its total value is
  $0.0112; the subsidy term, its follow-up and the Source line were rewritten; two What-goes-wrong
  bullets on the subsidy were removed.
- C1.7.3: ad W at a pacing ratio of 0.4, whose total value halves to $0.0056.
- C1.7.4: the hide term, the dwell credit, their exchange rates, the price examples and four follow-ups
  were removed. The quality value refinement and one follow-up say what usually happens.
- Tree links: C1.6.3 -> C1.7.4 removed; three reasons reworded (see `tree-moves.md`). Mock Q01: the
  strong answers on the auction and on user experience.
- Checked: `build.py`, `check.py --page C1 --render` in light and dark, `check-constants.py`, the number
  script, and the tree figure's code in Node: all OK, with the same one tree warning (C1.5.4 uses
  C1.3.1).
- Numbers changed by P21 the same day: ad W's total value is $0.0280, the subsidy example is ad N at
  $0.0260 + $0.0030 = $0.0290 against W, and W at half its pacing multiplier is worth $0.0140.

## P21. Budget-only campaigns: the platform sets the bid

**The reader's words (2026-12-23, spelling corrected).** "to make it realistic, we start with what real
advertiser will do to determine bidding strategy. most advertiser will only say ok I have some budget
per day, please make sure I have highest volume of conversion, or make sure I have highest total value,
like the most purchase revenue. I understand there are different asks like set a bid cap, or set a ROAS
goal (for every dollar I spend make sure I have 4 dollar revenue), but let's skip this because this make
it too complicated." Why most advertisers set only a budget: "1. the right number for ROAS or cost per
conversion is hard to know, that depends on competition the advertiser cannot see. many advertiser
simply say they don't know what to set. 2. spending become unpredictable also a too strict target loses
most auctions and spends little 3. they don't know what to set. 4. budget only is the easiest default.
5. the budget pacer is something around 0.005? this is guess." What happens with a budget-only highest
value campaign: "1. start with a tiny ROAS, there is no R from the advertiser, so use a small R e.g. =
0.01 2. the pacer control the bid level. paced bid = multiplier x the max bid (average order value / R)
3. the model decides m, who worth more. 4. ROAS show up later as a metric". Then: "highest volume is the
same with 3 differences 1. there is no tiny R, max bid is from a lookup table. This could be inaccurate,
but it will be tuned over time, this generic number works because the budget pacer could move the
multiplier until the budget get spent. 2. there is no m". On the auction: "ads from different campaign
with different bid strategies will need to compare together at the very end to determine which one to
select. calibration is super important, since if one model over predicts, its ad win impression they
shouldn't and those advertiser overpay. calibration make sure the comparison is fair." Two notes while
the work ran: "you have to update the auction related material to apply the above, and remove things
that are making it too complicated, or not realistic", and "I remember there is discussion for pay by
click (the advertiser will pay some money per click), pay by conversion, you could remove them."

**The rule.**

- An advertiser gives a daily budget and a bid strategy, and nothing else. Highest volume asks for the
  most conversions for the budget. Highest value asks for the most sales for the budget. No advertiser
  states a bid, a cost goal or a return. C1.2.1 names the three settings that the design leaves out,
  once: a bid cap, a cost goal per conversion and a goal for the return on ad spend.
- C1.2.1 says why most advertisers set only a budget. The right number depends on competition that the
  advertiser cannot see. A goal that is too strict loses most auctions, so the campaign spends little.
  A budget alone is the easiest setup and the default.
- The platform bids for every campaign: paced bid = max bid x pacing multiplier. The pacer moves the
  multiplier until the budget is spent over the day, so the multiplier also sets the level of the bid.
- A value campaign, in four steps. A tiny return R, 0.01, gives the max bid: average order value / R.
  The pacer sets the level. The model decides m, who is worth more. The return on ad spend shows up
  later, as a metric.
- A volume campaign is the same with three differences. It has no R: its max bid comes from a table
  that the platform keeps and tunes. It has no m. Its later metric is the cost per conversion. An
  inaccurate table number still works, because the pacer moves the multiplier until the budget is spent.
- The ads of both strategies enter one auction, and the comparison comes last: one sort by total value.
- Calibration makes the comparison fair. If one head reads too high, the ads that read it win
  impressions that they should lose, and their advertisers overpay.
- Left out, as too complicated or not realistic: bids that advertisers set (per click, per conversion,
  per 1,000 impressions), billing per click and per conversion, click and reach campaigns, the return
  asked for, the mask condition on conversion tracking, truthful bidding and VCG, the A, B, C auction
  with prices per click, and the example of mixed bid types. Every campaign is billed per impression.
- P5 continues with new words: bid strategy, volume campaign and value campaign, max bid, pacer, pacing
  multiplier and paced bid. The page does not use "pacing ratio", "bid type", "conversion advertiser"
  or "value advertiser".

**What Claude added or assumed, for the reader to confirm.**

- The third difference. The reader wrote "3 differences" and listed two. The page gives the later
  metric as the third: the cost per conversion in place of the return on ad spend.
- "the budget pacer is something around 0.005" is read as the pacing multiplier of a value campaign:
  8,000 x 0.005 = $40. The volume example uses 0.4 on a max bid of $50 (illustrative).
- The key of the lookup table: one number per kind of conversion, such as $50 for a purchase (assumed).
- The pacing multiplier is between 0 and 1, so the max bid is the most the paced bid can be (assumed).
  A multiplier that stays at 1 with budget unspent is then the sign of a max bid that is too low.
- What the pacer corrects (C1.7.3, part 4). A uniform error on a campaign's predictions is corrected
  within hours: the spend runs ahead, and the multiplier comes down. An error that differs between
  impressions stays. So with a pacer, calibration matters most per segment and per head.
- The full-value return, R / pacing multiplier (0.01 / 0.005 = 2), and why a larger budget lowers the
  return. Also: for a spent budget, the most sales is the highest return.
- The price is never above the winner's own value per impression (C1.7.1, item 5).
- The masks. Every campaign counts conversions, so the condition "the platform can see the ad's
  conversions" was removed. Row 6 of the batch example is now a volume campaign whose advertiser
  reports order values: its $40 order against an $80 average trains the value multiplier head with the
  label 0.5.
- Throttling stays only as the named alternative in the four-auction example of C1.7.3. The generalized
  second price stays, per impression. The fallback auction of a slow ranker is paced bid x smoothed CTR
  x smoothed CVR.

**Corrections to the reader's version.** None to the logic. Two details:

- Points 1 and 3 of the reasons say the same thing, so the page has three reasons.
- A generic table number works only while it is not too low. A number below the level that the
  campaign needs holds the multiplier at 1, and the budget is not spent (C1.7.2).

**Applied.** C1 on 2026-12-23, with no topic added and no number changed:

- C1.1 (the terms campaign and bid; the task sentence). C1.2.1 (the bid strategy table, why most
  advertisers set only a budget, what the design leaves out, why every campaign is billed per
  impression, what the paced bid means, who pays for a wrong prediction, the names note). C1.2.2 (the
  paced bid in the value formulas). C1.2.3 (ads D, E and F as the only auction; the second price
  against the first price with paced bids; figure `viz-C1-2-3-contrast` with new texts). C1.2.4 to
  C1.2.6 (wording; the paragraph on reach ads and the cap was removed).
- C1.3.1 (the auction fields of the record), C1.3.2 (every campaign counts conversions; a volume
  campaign that reports order values), C1.4.1 (the campaign's bid strategy as a feature).
- C1.5.4.2: a new figure under the kept id `viz-C1-3-7-auction`, ads P and Q, with the error of the
  value multiplier head on a slider. C1.5.1 and C1.5.3: wording.
- C1.6.2 (the paced bid in the highest-value source), C1.6.3 (the heads read by each bid strategy; the
  masks by label and row age; row 6 of figure `viz-C1-6-3-3-masks`; the fallback auction), C1.6.4.
- C1.7 and C1.7.1 (the tree with the max bid and the pacing multiplier; one branch per bid strategy;
  ads V and W; figure `viz-C1-7-1-tree` with two strategies and two windows). C1.7.2 (rewritten under
  the same title: the four steps and the three differences). C1.7.3 (rewritten: the pacer, the
  multiplier, what the pacer corrects; figure `viz-C1-7-3-ratio` with new texts and the same
  simulation).
- C1.8.1 and C1.8.3 (advertiser metrics compared between the arms), C1.9.1 to C1.9.3, C1.10 (the five
  sentences).
- The map: the questions of C1.2.3, C1.7 and C1.7.1 to C1.7.3, 18 link reasons and three new links
  (see `tree-moves.md`).
- C2.2.3: one sentence now says "the campaign's bid per conversion".
- `mock/`: Q01 and Morgan's debugging probe. Q01's context line follows the collaborator's first
  wording, "optimizes ... return on ad spend". Its design summary and strong answers use the paced bid.
  The point "a ROAS goal with a minimum volume" was removed.
- `partc-not-in-core.md`: the C1 rows of the old design (bids that advertisers set, billing per click,
  the return asked for, the mask condition) were removed or reworded, and rows for the budget-only
  design were added.
- `GUIDE.md`: a note under the rule "One word for one thing", with the page's new words.
- Merged with the owner's commits of the same day, which restructured C1.6.3.1 to C1.6.3.3 (P18, P19 and
  the Q&A box of C1.6.3.3). Their structure was kept, and this preference's wording was applied to it:
  the mask question of part d ("Does the campaign's bid strategy set the mask?"), the loss table, the
  Why of part d (the bullets on an advertiser without conversion tracking and on a click ad were
  removed; row 6 says why a volume campaign's value labels are kept), and "the value per impression
  needs the expected value, a mean" in the Huber part.
- Checked: `build.py`; `check.py --page C1 --render` in light and dark, with no tree warning left;
  `check-constants.py`; a script that recomputes every number of the new examples and checks what the
  page prints; the code of the tree, pacing and P-and-Q figures run in Node; Q01's citations; the
  room's test. All OK.

## P22. Calibration as a chain of three steps

**Replaced by P41 (2026-12-29)** on C1 and in the mock questions. C2 and C3 keep steps 1 and 2 of this chain.

**The reader's words (2026-12-23, spelling corrected).** "let's work on calibration, right now it's too
general. I will write down a specific series of actions to do calibration properly. network output
trained on downsampled data use log loss (log loss is for probability) -> step 1 undo downsampling ->
step 2 bucket layer calibration -> model output -> step 3 segment correction -> final. 1. training
correction, during training, use log loss, undo downsampling using the equation we already have, it
could fix the fake high rate caused by dropping negatives, every training run. 2. bucket layer, bucket
by prediction, multiplier = actual clicks / sum of predictions in the bucket, capped 0.5-2.0, skip if
bucket has too few examples, every model version. 3. segment correction, during service, from live
logs, compare the model's output with what actually happened per segment (surface x event x model).
opted in users get a small logistic regression curve, opt out users get one actual / predicted ratio.
this is trying to solve drift since training and segment specific errors. each step multiplies the
previous step's output. each step is learned on the previous step's output. each step is faster and
more local and more specific." Two notes: "regarding sum of predictions, it's the sum of the predicted
ctr values", and "surface, event, model is something like: surface, where the ad is shown, different
app, different places; event, click, purchase, app install, etc; model is which model, simple." Then:
"update the calibration with this as well. please drop the too complicated stuff that we have right
now. make this just with what described above".

**The rule.**

- Calibration is one chain: network output -> step 1, the training correction -> step 2, the bucket
  layer -> model output -> step 3, the segment correction -> final prediction. The auction reads the
  final prediction. (Changed by P23: steps 1 and 2 run per head and give the head outputs; the blend
  of the head outputs is the model output, eCVR; step 3 gives the final eCVR, which the auction reads.)
- Step 1 undoes the downsampling with the correction formula and the w of the training run. Nothing is
  fit. Every training run sets it.
- Step 2 groups the predictions into buckets by their value. Each bucket gets one multiplier: its actual
  clicks / the sum of its predicted CTRs, capped between 0.5 and 2.0. A bucket with too few rows keeps
  1.0. Every model version gets its own bucket layer.
- Step 3 runs in serving, from the live logs, per segment: one surface x one event x one model.
  Opted-in users get a small logistic regression curve, and opted-out users get one multiplier, actual /
  predicted. It fixes drift since training and the errors of one segment.
- Three rules connect the steps: each multiplies the output of the step before it, each is learned on
  that output, and each is faster, more local and more specific.
- The page keeps what calibration is and why ads need it. It drops the rest of the old topic: the five
  causes of miscalibration, one calibrator per head with Platt scaling against isotonic regression, the
  choice between them, and the reliability-diagram part.

**What Claude added or assumed, for the reader to confirm.**

- Part 1 of the box (what calibration is, why ads need it) and the P-and-Q figure were kept from the old
  topic. A second figure follows one prediction through the chain.
- Words. "Multiplier" is actual / predicted. "Calibration ratio" stays predicted / observed, as on the
  rest of the page, so a ratio of 1.25 calls for a multiplier of 0.8. Step 1 is "the training
  correction", step 2 "the bucket layer", step 3 "the segment correction". The logistic regression
  curve is "also known as Platt scaling", in Terms only.
- Where the steps run. Steps 1 and 2 are layers of the model: they ship and roll back with it. Step 3
  is a table in serving, with one entry per segment and group of users. Serving logs the model output
  and the final prediction with each impression, and learns the next correction from them.
- Numbers, all marked on the page: a bucket is skipped below 10,000 rows (assumed); step 3 is learned
  every hour (assumed); a new model version starts with no correction and learns its own (assumed).
  The bucket table and the segment tables are illustrative.
- Which rows fit the bucket layer: held-out days after the training days, at the real rate, with final
  labels, and never the test days.
- Why opted-out users get one multiplier (assumed): the platform cannot always link an outcome to the
  impression that caused it, the totals per segment still exist, and one number stays stable in a
  small segment. The reader gave the rule and no reason.
- The other heads. The reader's chain is written for clicks. The page adds: a conversion head that
  predicts a rate per click needs no step 1; the long-dwell and hide losses count each kept non-click
  1 / w = 99 times, because no formula undoes the downsampling for them and a multiplier capped at 0.5
  cannot (the old page gave this as a second option); a value multiplier head keeps its correction to
  the mean. (Changed by P23: the conv heads are counted the same way, the weight applies to each kept
  row with no click and no conversion, and value calibration follows the correction to the mean.)
- The design has one surface, the feed. A search page and another app are examples only.
- The drift topic (C1.5.3.2) now answers base-rate drift with "a correction of the level from the live
  logs", paused while the label pipeline is broken. C1.9.1 gained one monitor: the size of each segment
  correction.

**Corrections to the reader's version.** None. Two points were made exact. "Each step multiplies": the
curve of step 3 multiplies the odds, and step 1 multiplies the odds by w. "Every training run" and
"every model version" are the same event when each retrain ships a new version, so the page gives each
step its own row in one table.

**Applied.** C1 and the mock question on 2026-12-23 and 2026-12-24:

- C1.5.4.2 Calibration, rewritten: a new question, the box in five parts, figure
  `viz-C1-5-4-2-chain`, Why in five sections, Terms, four follow-ups and the Source line.
- Its words on the rest of the page. C1.3.1 (the record holds the model output of each task; the
  artifact holds the calibration multipliers), C1.5.1.2, C1.5.3 and C1.5.3.2 (the level correction),
  C1.5.4 and C1.5.4.1, C1.6.3.1, C1.6.3.3 (the weights of the long-dwell and hide losses), C1.6.3.4,
  C1.6.4.1, C1.6.4.3, C1.6.4.4, C1.8.1, C1.8.2.2, C1.9, C1.9.1, C1.9.2 and C1.9.3 (the bucket layers
  ship and roll back with the model).
- The map: one new link, C1.2.6 -> C1.5.4, and six link reasons reworded (see `tree-moves.md`).
- `mock/`: Q01's design summary and four of its lines use the three steps.
- `partc-not-in-core.md`: the rows on Platt scaling after the correction formula and on one calibrator
  per segment left the list; rows for the chain, the bucket layer, the segment correction and the new
  monitor were added.
- C2 and C3 were left alone: they keep one calibrator per head.
- Merged with the owner's commit of 2026-12-23 (the Huber passage of C1.6.3.3 and its fourth
  follow-up): one Source line needed both changes.
- Checked: `build.py`; `check.py --page C1 --render` in light and dark; `check.py` on all pages;
  `check-constants.py`; a script that recomputes every number of the new examples and checks what the
  page prints; Q01's citations; the room's test. All OK. The lint flags "surface", which is the
  reader's term for where an ad is shown.

## P23. Three kinds of heads, eCVR and value calibration

**Changed by P41 (2026-12-29).** Each head is calibrated, and eCVR is computed from the calibrated heads. The value
multiplier takes the same steps as the conversion heads.

**The reader's words (2026-12-24, spelling corrected).** "okokok after some investigation, let's update
the following too. 1. for modeling, there are 3 heads. click (CTR) - P(click | impression), conv|click
(CVR) - P(conversion | click), conv - P(conversion | impression) including click then buy conversions.
2. data - click label, conv label, conv/click label. a. saw the ad, nothing else: 0 0 missing. b.
clicked, didn't buy: 1 0 0. c. clicked and bought: 1 1 1. d. didn't click, bought later (view
through): 0 0 missing. 3. which row trains which head: CTR head - all rows. Conv head - all rows. CVR
head - row b and c. this will include head construction in modeling, data collection, and also the
prediction tree to determine the auction based on ad value. in real production we are actually
computing estimated CVR, eCVR. we need this because the ad value finally boils down to be based on the
impression. conversion is not only from clicked and then converted, but also view through conversion.
we have to consider both. the ad value is using eCVR with the paced bid to compute. how to compute: 1.
head output, for example, CTR = 0.2, CVR (conv | click) = 6%, conv (per impression) = 0.1%. 2. blend
post click CVR: conv / CTR = 0.1% / 2% = 5%, blended 50/50 with direct 6% = 5.5%. 3. combine the two
paths: eCVR = alpha x (post click CVR x CTR) + (1 - alpha) x P(conv | impression) = 0.105%. 4. then
calibrated based on eCVR. oh remember value calibration is also needed, please remember to update
this, this is something I missed earlier. something like sum (eCVR x eROAS) / sum (real conversion) x
real ROAS reported by advertiser (?)". Then: "after everything is done, please commit and push".

**The rule.**

- Three kinds of heads predict the path to a conversion: CTR = P(click | impression), CVR =
  P(conversion | click), and conv = P(conversion | impression). The conv head also counts a conversion
  with no click, a view-through conversion.
- A row has three labels: the click, the conversion of the impression, and the conversion after the
  click. The last one is missing on a row with no click. There are four kinds of rows: saw the ad and
  nothing else; clicked and did not convert; clicked and converted; did not click and converted later.
- The CTR head and the conv head train on every row. The CVR head trains on the clicked rows.
- The auction reads eCVR, the estimated conversion rate of one impression, because the value of an ad
  is counted per impression and a conversion comes after a click or with no click. The value is the
  paced bid x eCVR, times the value multiplier for a value campaign.
- eCVR is computed from the three head outputs. The implied pCVR is conv / CTR. The blended pCVR is a
  50/50 mean of the CVR head and the implied pCVR. The click path is the blended pCVR x CTR. eCVR =
  alpha x the click path + (1 - alpha) x conv.
- Calibration runs on eCVR.
- A value campaign needs one more correction, value calibration: the predicted value against the value
  that the advertisers report.
- The change reaches the heads (modeling), the labels (data) and the tree that gives each ad its value
  (the auction).

**What Claude added or assumed, for the reader to confirm.**

- Words. pConv is the conv head's output, P(conversion | impression). A conversion with no click is a
  "view-through conversion". "Implied pCVR", "blended pCVR", "click path" and "impression path" name
  the steps of the blend. The levels of the calibration chain are the network output, the head outputs
  (pCTR, pCVR, pConv), the model output (eCVR) and the final eCVR.
- The two legs of P17 stay. Each leg has a CVR head, a conv head, a value multiplier head and its own
  eCVR. So the three kinds of heads are nine heads for six tasks: CTR; CVR, conv and value multiplier
  for each leg; long dwell; hide. A head has 429 parameters, so the heads hold 9 x 429 = 3,861 of the
  DCNv2 ranker's 1,091,709, and the InterFormer ranker has 1,363,509.
- ESMM left the design. The reader gave the CVR head the clicked rows, so each head has its own BCE
  loss, and no loss sits on a product. ESMM stays as a named alternative, with two reasons against it
  here: its product has no place for a conversion with no click, and an error that pCTR leaves is
  absorbed by pCVR. The owner's follow-up of 2026-12-23 on one CTCVR head was reworded (see the note
  dated 2026-12-24 at the end of P19).
- Selection bias (C1.5.1.2). The design's answer is now the two heads and the blend: the conv head has
  no selection bias, and pConv / pCTR is a second estimate of pCVR. The blend lowers the bias of the
  direct pCVR and does not remove it: from 3 times to 1.5 times in the topic's example. The topic keeps
  its title, Sample selection bias and CTCVR.
- View-through conversions, all assumed: the window is 1 day after the impression; the conversion is
  matched to the last ad of the advertiser that the user saw; the rate is 1 in 10,000 impressions.
  They fall in the day-1 leg. With them the scale topic counts 100,000 more conversions a day, an
  average eCVR of 0.06%, $0.03 per impression at a $50 paced bid, an eCPM of $30 and $30 million a
  day (before: $0.025, $25 and $25 million).
- The weights. The 50/50 and alpha = 0.5 are the reader's. The page calls them assumed and says that
  they are tuned on held-out data, by the log loss of eCVR. With them eCVR = 0.25 x pCTR x pCVR + 0.75
  x pConv, and the page states this identity.
- Where the blend sits in the chain of P22. Steps 1 and 2 run per head: the training correction on the
  click head only, and one bucket layer per probability head. The blend is the last layer of the model
  and ships with it. Step 3, the segment correction, runs on eCVR. The event of a segment is the
  campaign's conversion event, such as a purchase or an app install; P22's click event is kept for a
  platform that also sells clicks. Head outputs that are each exact still give an eCVR of 0.0575%
  against a true 0.06% at the assumed rates, so the level is set after the blend.
- Downsampling. Every row with a view-through conversion is kept, because it is a positive of the conv
  head, and it counts w times in the click loss so the correction formula stays exact. The conv loss
  counts each kept row with no click and no conversion 1 / w = 99 times, as the long-dwell and hide
  losses do.
- Task weights, each the inverse of the head's rate on its own rows: 2 for the click loss, 33 and 50
  for the CVR losses (before: 67 and 100, under the product loss), 2,500 and 5,000 for the conv losses.
- Value calibration. The page reads the reader's formula as one ratio per segment, in serving: the sum
  of final eCVR x m over the impressions / the sum of the reported multipliers over the conversions.
  Serving divides m by the ratio. "eROAS" is read as the predicted value multiplier m, and "real ROAS
  reported by advertiser" as the reported multiplier, the order value over the advertiser's average.
  The reader marked the formula with a question mark, so this reading needs a check. Example: 720 /
  600 = 1.20, so an m of 1.5 becomes 1.25.
- The total value tree (C1.7.1) gained one level: the eCVR of each leg, above its click path and its
  impression path. The figure's head outputs were chosen so that the leg eCVRs stay 0.03% and 0.02%,
  and no dollar amount of the old figure changed.
- What follows from the rule on other topics: the fallback for a ranker that times out is paced bid x
  the ad's smoothed conversion rate per impression (before: smoothed CTR x smoothed CVR); the early
  alarm of monitoring is on eCVR, 0.06 / 0.04 = 1.5 (before: 1.67 on pCVR); the offline tables score
  pConv and eCVR, and check the value calibration ratio; a user has about one conversion every 83 days
  (before: 100), from 600,000 conversions a day.
- Two examples of P22 changed with the new numbers: the bucket of the chain is 1.5% to 2.5% (the
  chain's 1.82% falls in it), and the curve of step 3 has a = 0.88 and b = -0.91.

**Corrections to the reader's version.**

- Row d, the view-through row. The reader wrote "0 0 missing". The conversion label of the impression
  must be 1 there: the conv head is "including" these conversions, and row d is the only kind of row
  that teaches a conversion with no click. The page has 0, 1, missing.
- "CTR = 0.2". The worked steps divide by 2% (0.1% / 2% = 5%), so the page uses pCTR = 2%.
- "3 heads". They are three kinds of heads. With the two legs and the other tasks the ranker has nine.

**Applied.** C1 and the mock question on 2026-12-24:

- Problem navigation. C1.2.1 (eCVR in the value of an impression), C1.2.2 (three predictions, the
  blend with the reader's numbers, six tasks), C1.2.3 (the example auctions read eCVR; figure
  `viz-C1-2-3-contrast`), C1.2.4 (the view-through count and the new averages).
- Data. C1.3.1 (the record), C1.3.2 (three labels and the four kinds of rows), C1.5.1.2 and C1.5.1.3
  (the two heads per leg, the blend, "Why not ESMM here"), C1.5.4.1 (which rows are kept, the weights
  of the conv loss), C1.5.4.2 (the chain per head, the blend, step 3 on eCVR, value calibration;
  figures `viz-C1-5-4-2-chain` and `viz-C1-3-7-auction`).
- Models. C1.6.3.1 to C1.6.3.4 and C1.6.4.1 to C1.6.4.3: nine heads, the loss table, the masks, the
  task weights, the parameter tables, the blend at inference; figures `viz-C1-6-3-2-arch`,
  `viz-C1-6-3-3-masks` and `viz-C1-6-4-2-mixed-tower`.
- Auction. C1.7.1 (the tree with the eCVR level; figure `viz-C1-7-1-tree`), C1.7.2 and C1.7.3.
- Evaluation and deployment. C1.8.1, C1.8.2.2, C1.8.2.3, C1.9.1 and C1.9.3.
- The map: eight new links and the link reasons that named pCVR, the ESMM loss or seven heads (see
  `tree-moves.md`).
- `mock/`: Q01's design summary and expected answers use the three kinds of heads, eCVR and value
  calibration. Morgan's persona file did not change.
- `partc-not-in-core.md`: seven new rows, and the rows on the heads, the losses, the fallback and the
  alarm rewritten (C1: 131).
- C2 and C3 were left alone: they have no advertisers and no auction.
- Reviewed: three reviewers read the changed page, each on one part of it (C1.1 to C1.5, C1.6, and
  C1.7 to C1.10). Each finding was read on the page before any edit. What they found, and what changed:
  - Words of the older designs that the first pass had left: "six branches" in C1.1 (there are
    eight); "98% of the non-clicks" in C1.5.4.1 (99%); budget pacing that "decides whether each
    budgeted ad takes part" in C1.2.5 (a leftover from before P21; pacing sets the paced bid); the GSP
    price as "the value per impression of the ad one rank below" in a follow-up of C1.7.1 (a leftover
    from before P20; the rule of part 5 holds); calibration "per head" where eCVR is also read, in
    C1.8.2.3, C1.9.1 and C1.9.3; "the auction reads pCTR" in C1.6.3.3 (the blend reads it).
  - Consequences of the view-through conversions that the first pass had missed. pConv learns from
    about 17 times fewer positives than pCTR, and pCVR from 20 times fewer (C1.2.4, C1.3.2). A kept
    view-through row counts w times in the click loss, and C1.6.3.3 now says so too. With exact
    heads, pConv / pCTR is 6% against a pCVR of 5% at the assumed rates, so a check that compares the
    two starts from that gap (C1.5.1.2). The per-row weights of the value multiplier loss and of the
    CVR loss match in the days 2-7 leg (0.39 both) and differ a little in the day-1 leg (0.20 against
    0.26), which holds the view-through rows (C1.6.3.3).
  - A statement that the blend made false. A head output is no longer a factor of a leg. C1.7.1 now
    says that eCVR and m scale their leg and the paced bid both legs, and that the error of one head
    is smaller in eCVR. Its new example: a day-1 pCVR 2 times too high gives an eCVR 30% too high and
    a value 13% too high for ad W. A day-1 eCVR 2 times too high still gives a value 43% too high.
  - Words. "Selection bias" names the auction's, and "sample selection bias" the click's, in the
    text and in two link reasons. "Head" is now defined in the Terms of C1.2.2, where the page first
    uses it. C1.3.1 names the head outputs and the model output of the record apart.
  - Monitoring (C1.9.1) gained the value calibration ratio per segment, beside the size of each
    segment correction.
  - Older sentences that were wrong and are corrected: the holiday answer of C1.7.3 (when the traffic
    of every hour doubles, the plan does not change; the pacer lowers the multiplier, and a first
    multiplier set from the expected traffic avoids the early overspend); the return "read after the
    day" in C1.7.2 (after the attribution window closes); the label-agreement row of C1.9.1 (NE is
    higher or AUC is lower; the day-1 labels are final after 1 day); the slot sentence of C1.7.1
    (every candidate gets the same slot value, as C1.6.3.2 says).
  - Left as they are: ten pointers from one part to a later part of the same topic, all there before
    this change; the good signals of the quality value, "show more" taps and saves, which are the
    reader's words of P20 although no head predicts them; the latency step of C1.8.2.2's table, which
    its lay-out line does not name.
- Checked, on the final page: `build.py`; `check.py --page C1 --render` in light and dark (19 figures,
  0 JS errors, 0 empty); `check.py` on all pages; `check-constants.py`; a script that recomputes
  every number of the eCVR example, the chain, the weights, the batch example, the parameter counts
  and the tree, and checks what the page prints; a second script that recomputes every "a x b = c" on
  the page (206 expressions; the 10 it flags hold ln, sqrt, sigmoid or a chain of two equalities, and
  each was recomputed by hand); the Node tests of the auction, pacing and mask figures; a diff of the
  tree data against the last commit (39 topics, 9 links added, 26 reasons reworded, as `tree-moves.md`
  lists them); Q01's citations (63 of 63); the room's test. All OK. The lint flags "surface", the
  reader's term, and one older sentence on the causal mask.

## P24. One name for each prediction: CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR

**The reader's words (2026-12-24).** "please align the word to be CTR, POST_CLICK_CVR,
POST_IMPRESSION_CVR".

**The rule.**

- The three kinds of heads of P23, and their outputs, have these names: CTR = P(click | impression),
  POST_CLICK_CVR = P(conversion | click) and POST_IMPRESSION_CVR = P(conversion | impression).
- A head has the name of its output: the CTR head, the POST_CLICK_CVR head and the
  POST_IMPRESSION_CVR head. Its loss and its term of the total loss have the same name.
- The names of P23 are no longer written:

  | Before | Now |
  |---|---|
  | pCTR | CTR |
  | pCVR | POST_CLICK_CVR |
  | pConv | POST_IMPRESSION_CVR |
  | click head, CTR head | CTR head |
  | CVR head | POST_CLICK_CVR head |
  | conv head | POST_IMPRESSION_CVR head |
  | implied pCVR, blended pCVR | implied POST_CLICK_CVR, blended POST_CLICK_CVR |
  | click loss, CVR loss, conv loss | CTR loss, POST_CLICK_CVR loss, POST_IMPRESSION_CVR loss |

- eCVR keeps its name. So do the model output and the final eCVR of P22 and P23.

**What Claude added or assumed, for the reader to confirm.**

- The scope. The request is one line. It is read this way: the three names replace pCTR, pCVR and
  pConv everywhere on C1 and in the mock question, for the predictions and for their heads.
- CTR now names two things on C1: the prediction, and the observed click-through rate (a metric, a
  feature, a base rate). The Terms of C1.2.1 say so. A sentence that could mean either one says "the
  predicted CTR" (13 places). CVR alone stays the observed rate of conversions per click.
- A new Terms entry in C1.2.2 explains the names: POST_CLICK means after a click, POST_IMPRESSION
  means after an impression, CVR means a conversion rate, and a head has the name of its output.
- Words that stay. The labels keep plain words: the click label, the conversion label of the
  impression, and the label of a conversion after the click. "Conversion heads" still names the
  POST_CLICK_CVR and POST_IMPRESSION_CVR heads together. The click task and the conversion task keep
  their names.
- The old names stay in five places of C1, on purpose. The Terms of C1.2.1 say that Section A writes
  pCTR and pCVR (see A1.3.6), so that a reader who comes from A1 can match the names. The Source line
  of C1.2.2 says that core writes them. Three Source lines cite the core section "Calibration of pCTR
  sets the price" by its title.
- The names are long, so some layouts changed. No content changed with them.
  - Formula blocks. The four blocks of C1.2.2, C1.5.1.2 and C1.7.1 were aligned again. The longest
    line has 80 characters, which fits the box.
  - The table of the batch example in C1.6.3.3 (seven rows against nine losses). Its header has two
    rows: POST_CLICK_CVR, POST_IMPRESSION_CVR and Multiplier each stand over a day 1 column and a
    days 2-7 column. No other table of the site has a header of two rows. The table was wider than
    its box before the change, and it is narrower now.
  - `viz-C1-6-3-2-arch` and `viz-C1-6-4-2-mixed-tower` draw the nine heads as a grid: a CTR box,
    then the rows POST_CLICK_CVR, POST_IMPRESSION_CVR and Value multiplier, each with a day 1 box and
    a days 2-7 box, then Long dwell and Hide. Before, two dashed groups held the heads of each leg.
  - `viz-C1-6-3-3-masks` has wider head boxes.
  - `viz-C1-7-1-tree` has wider path boxes. The four lines of arithmetic that stood under the tree,
    inside the drawing, are now a list under it.
  - `viz-C1-5-4-2-chain` names the two other head outputs beside the blend. The line "builds eCVR
    from the three head outputs" left the figure.
- Two sentences of C1.6.3.3 were reworded, because the new names made them say nothing: "The leg's
  CVR head gives pCVR" is now "The leg's POST_CLICK_CVR head gives its probability the same way", and
  the POST_IMPRESSION_CVR sentence after it is "does the same".
- No number changed. No topic, part, title or question changed, and no link was added or removed.

**Corrections to the reader's version.** None. The names are the reader's choice.

**Applied.** On 2026-12-24:

- C1: every topic that names a head or its output. They are C1.2.1 to C1.2.5, C1.3.1, C1.3.2, C1.4.1,
  C1.4.3.2, C1.5.1 and its three parts, C1.5.2.1, C1.5.2.2, C1.5.3.1, C1.5.4.1, C1.5.4.2, C1.6, C1.6.1,
  C1.6.2.3, C1.6.3.1 to C1.6.3.4, C1.6.4.2, C1.7.1, C1.8.1, C1.8.2.2, C1.8.2.3, C1.9.2, C1.9.3 and
  C1.10. Also the five figures named above, and the reasons of nine links of the map (see
  `tree-moves.md`).
- C2: one sentence of C2.2.3 names the score of an ads ranker. It now reads "bid per conversion x CTR
  x POST_CLICK_CVR". C2 and C3 keep "the click head" for their own click task.
- `mock/`: Q01 uses the three names (15 replacements), and `app/data.js` was rebuilt from it. Morgan's
  example probe named pCVR. It now reads "Why factorize into eCVR and an order value, instead of one
  head for spend?".
- `partc-not-in-core.md`: 13 rows reworded for the names. No row was added or removed (C1: 131).
- `GUIDE.md`: the paragraph on C1's words.
- Not changed: the pages of Section A (A1 teaches pCTR and pCVR, and A8 uses pCTR), `overview.html`,
  core and the outline files, because the request was read as one about the Section C design. Also
  not changed: the room's test, where a made-up candidate says "pCTR x pCVR", and the older entries
  of this file and of `tree-moves.md`, which are dated notes.

**Checked,** on the final files: `build.py`; `check.py --page C1 --render` in light and dark (19
figures, 0 JS errors, 0 empty), with the five changed figures and the changed tables looked at in the
screenshots; `check.py --page C2 --render` and `check.py` on all pages; `check-constants.py`; the
script of P23 that recomputes the numbers of the page, with the new names and with guards for the old
ones (pCTR 5 times, pCVR 2 times, pConv and the old head names 0 times); the script that recomputes
every "a x b = c" on the page (206 expressions, the same 10 flagged as under P23, each recomputed by
hand again); the Node tests of the auction, pacing and mask figures; the value tree in its four states
in headless Chrome, with every line of its list read; a diff of the tree data against the last commit
(39 topics, 119 links, nine reasons reworded, nothing else); Q01's citations (63 of 63); the room's
test. All OK. The lint flags the same six sentences as before the change. Two small defects stay,
both line breaks inside a name in a narrow first column: the loss table of C1.6.3.3 breaks
"POST_CLICK_CVR, days 2-7" after "2-", and the gate example of C1.6.3.2 breaks "POST_CLICK_CVR, day 1"
before "1". The stylesheet has no rule that keeps a name on one line, and none was added.

## P25. Task weights: what production does, then MetaBalance and a grid search

**The reader's words (2026-12-24).** Four messages, in this order.

1. "let's update multi task head weight balancing method. what's actively used is the following 1. a
   fixed scale per head and it's a manual process to determine the fixed scale. Use grid search and
   evaluate on held out data, for example evaluate on the eCVR to detemine which compbination is the
   best. 2. When there are different tyle of head, like CTR CVR like head is log loss, value head is
   hubber loss, use meta balance to automatically tune. usually this means that there is a main head.
   The scenario is a bit complicated here, since we are predict all rate head and value head together.
   in production, usually there is a main head, for example there is a model specifically for value,
   then ctr cvr is just for help. Then with the main head we coudl use meta balance to be someting like
   the following 1. measure each head's gradient size, keep a running average to smooth 2. choose
   target size, usually main heads, if several heads matter, pick a served head at randome at each
   step 3. compute each head raw scale with raw = target size / this head's size 4. relax with r = 0.3
   applied = 1 + 0.3 x (raw - 1) 5. scale each head's gradient The rationale is bigger gradients takes
   over the shared layer and slows down the main head's learning. Please think of a way to deal with
   our case for all heads together. do not yet modify the document"
2. "please don't focus too much on what the page currently say, it's mostly about reseaech, and I doubt
   they are not used widely in industry. what I'm saying I'm sure is widely used."
3. "how about this, you coudl say usually in industry, we seaprate CTR both CVR model from value. for
   model to predict CTR and both CVR, all important, and they are all rates probability, so we coudl
   simply to grid search and evaluate on held out data to detemine. for value model, value become the
   main head, then we apply metabalance? Right now for simplify of system design interview, we put
   everythign together then we just need to use meta balance to determine the weight based on relative
   scale of gradient, and then do grid search around the value? does this sound reasonable?"
4. "so let's say something like, in real rpoduction this is waht happened. but for our current setting,
   we do something like this In this design, one model with nine heads. ok? simplify the weight
   choosing section, and remove the complicated literature review like content, and only keep what we
   discussed above."

**The rule.**

- Part e of C1.6.3.3 says what production does, and then what this design does.
- What production does: it usually trains two models.
  - The rate model holds the CTR head and the conversion heads. Every head is served, and every head
    predicts a probability with log loss. Each head gets one fixed task weight. The search is manual:
    a grid search, scored on held-out data, for example by the log loss of eCVR.
  - The value model has one main head, the value head. Its CTR head and its conversion heads only
    help. Its losses are of two kinds (Huber and log loss), so MetaBalance sets the weights.
- What this design does: one model with nine heads, to keep the answer simple. MetaBalance runs on all
  nine heads. All nine are served, so the target is a served head picked at random at each step. A grid
  search then tunes a fixed scale around that result.
- MetaBalance in five steps: a running average of the size of each head's gradient; a target size
  (the main head's, or that of a served head picked at random at each step); raw = target size / this
  head's size; applied = 1 + 0.3 x (raw - 1); scale each head's gradient.
- The reason to balance: a gradient far larger than the others makes up most of the update of the
  shared layers, so the other heads learn more slowly.
- The part gives no survey of weighting methods. This is the general rule for a Section C topic: what
  production does and the chosen design, not a review of papers.

**What Claude added or assumed, for the reader to confirm.**

- How the two steps combine. The page keeps the balance on during the whole training, and the grid
  search tunes a fixed scale around 1 (0.5, 1 and 2 are given as an illustration). A head's task
  weight is its applied scale x its fixed scale, and the fixed scale multiplies the balanced gradient.
  The other reading of "grid search around the value" was not taken: one run with the balance, then
  the scales it found are frozen, and the grid searches around those frozen numbers.
- One fixed scale per kind of head. The two legs of a kind share it. There are six kinds: CTR,
  POST_CLICK_CVR, POST_IMPRESSION_CVR, value multiplier, long dwell and hide.
- The size of the grid is not on the page. Six kinds at three values each would be 3^6 = 729
  combinations, so a real search is coarser. The page does not say how production keeps it small.
- The scores of the grid. The log loss of eCVR scores the five heads that the blend reads. eCVR does
  not read the value multiplier, the long-dwell or the hide head, so the page scores them on their own
  held-out losses. A new pitfall says that a grid scored on eCVR alone cannot show a worse value
  multiplier head.
- What r = 0.3 does. Size after = 0.7 x the head's own size + 0.3 x the target size. So the balance
  brings the sizes closer and does not make them equal. The example has a target of 0.10, a head at
  0.40 (raw 0.25, applied 0.775, size after 0.31) and a head at 0.001 (raw 100, applied 30.7, size
  after 0.0307). These sizes are illustrative, and the page says so.
- What the random pick does. Averaged over the steps, the target size is the mean size of the nine
  heads, so no head is the main head.
- Where the size is measured. The page says "on the shared layers". It does not say which layer, nor
  what the extra backward passes cost.
- The words. "Fixed scale" is the reader's word. "Raw" and "applied scale" come from the reader's
  formula. The page does not say "multiplier" for any of them, because that word already names the
  value multiplier and the pacing multiplier.
- The reader's reason, in literal words. "Bigger gradients takes over the shared layer" is written as
  "A gradient far larger than the others makes up most of that sum, so the other heads learn more
  slowly."
- The citation. MetaBalance is cited once, in the Terms, as He et al. 2022. That paper balances toward
  one target task. The random pick among served heads is the reader's production rule, and the Source
  line says that the collaborator described it.
- What left the page: the inverse-frequency weights 2, 33, 50, 2,500 and 5,000 and the Weight column of
  the loss table; the arithmetic on positives per batch; the table of the mean BCE per head; why the
  value multiplier losses had weight 1; tuning from the loss curves; the table of methods (inverse
  frequency, loss-weighted, uncertainty weighting, DWA, GradNorm, PCGrad) and the note on random loss
  weighting. Section A still teaches the inverse-frequency weights, the loss curves and the automatic
  methods (A5.5.2, A5.5.3 and A5.5.6), from core A5.4. So nothing was moved there.
- What moved inside the topic: the example and the table of "Which losses keep the level" went from
  part e to part c, where the losses are chosen. The box of part c has one bullet for it. The long
  bullet "Why a task weight and not pos_weight?" left the box of part e. Its points stay in that new
  bullet, in follow-up 1 and in C1.5.4.1.
- Sentences changed elsewhere, to agree with the part: the example of separate models in C1.6.3.1 is
  now "a rate model, with the CTR head and the conversion heads, and a value model"; C1.5.4.1 says "a
  task weight set from the head's positive rate"; C1.6.3.4 says "the task weights of C1.6.3.3"; C1.2.3
  and C1.8.2.2 say "task weight" where they said "loss weight"; the reason of the link C1.5.4 -> C1.6.3
  lost its sentence on the weights.
- C2 and C3 were not changed. Their rankers have three heads and inverse-frequency task weights, as
  core teaches them.

**Corrections to the reader's version.** None. One point follows from the reader's own formula and is
stated on the page: with r = 0.3 a head keeps 70% of the distance to the target size.

**Applied.** On 2026-12-24:

- C1.6.3.3: the boxes of parts c and e, the loss table, the "So:" line, the summary of the Why block,
  the training-step example, the Why sections c and e, one pitfall, six Terms, follow-up 3 and the
  Source line.
- C1.2.3, C1.5.4.1, C1.6.3.1, C1.6.3.4 and C1.8.2.2: the sentences named above. The Source line of
  C1.6.4.3 no longer cites the core section "The rare head gets the largest loss weight; no pos_weight;
  not the blend weights".
- `mock/`: the bullet on the weights between the heads in Q01, area 4.3, and `app/data.js` rebuilt.
- `partc-not-in-core.md`: one row added for the task weights, and two reworded (C1: 132).
- `tree-moves.md`: one link reason.

**Checked,** on the final files: `build.py`; `check.py --page C1 --render` in light and dark (19
figures, 0 JS errors, 0 empty); the changed parts rendered alone and looked at: the box of part c with
its table, the box of part e, and the Why sections c and e, two of them in dark mode as well;
`check.py` on all pages; `check-constants.py`, where a first wording ("a much larger gradient")
matched a rule written for the temperature topic and was reworded; the script that recomputes the
numbers of the page, now with the example of the five steps and with guards for the removed weights;
the script that recomputes every "a x b = c" (208 expressions, the same 10 flagged as under P23); the
Node tests of the tree and of the auction, pacing and mask figures; the check of part references (no
new forward reference, none without a link); Q01's citations (63 of 63); the room's test. All OK. The
lint flags the same six sentences as before the change.

## P26. The DCNv2 ranker is a baseline without sequence features; the InterFormer ranker adds them

**The reader's words (2026-12-24).** Four messages, in this order, and one choice.

1. "Another request, the logic for DCNv2 rank and interformer ranker is that, we want to create a
   baseline first with DCNv2 without considering sequence feature, then we upgrade to interformer
   architecture and say that now we need to consider sequence feature so we upgrade to interformer
   ranker. please make this change commit and push"
2. "DCNv2 sequence feature move to section A."
3. Asked what should stay on C1 and what Section A should receive: "for C1, it's aiming for interview,
   please don't make it like a literature review, sequence feature please only include some simple
   methods and then with what's in the interformer section. for transact, pinnerformer SIM, please
   remove them." For the details that core lacks, the reader chose "Only what core holds": Section A
   gets only the points that core already backs, and the other details leave the pages and are listed
   here.
4. "in C1 we only need one full solutoing for sequence feature with the current interformer ranker,
   that's it. for other complicated papers to deal with sequence feautre, we don't dicsus here, other
   wise it will become a omprehensive literature reveiw that takes too much much time. you only need to
   keep a simple method to compare"

**The rule.**

- The DCNv2 ranker is the baseline. It reads no sequence feature: none of the lists of the user's
  recent actions.
- The InterFormer ranker is the upgrade, and the reason for it is the sequence features: the design
  now reads them, so the ranker changes to the InterFormer architecture.
- C1 holds one full solution for sequence features: the InterFormer ranker, as C1.6.4 already builds
  it.
- C1 keeps one simple method to compare with. Methods of other papers are not discussed: TransAct,
  PinnerFormer and SIM are removed.
- C1 is an interview answer, so no topic reads as a review of papers. This repeats the rule of P25 for
  a second topic, so it is now written in LEARNING-DESIGN.md section 7 and in CLAUDE.md.
- Section A gets only what core holds.

**What Claude added or assumed, for the reader to confirm.**

- The simple method is the mean of the tokens. The reader wrote "some simple methods" and then "a
  simple method": the page keeps one. Its three gaps stay, with the example: every action weighs the
  same, every candidate gets the same vector, and the order is lost.
- Where the simple method is taught: C1.4.3.4. That part now has two parts in its box. Part 1, the list
  as input with its five rules, stays. Part 2 is "The simple encoder: the mean of the tokens": what it
  gives, what it loses, and what it is for. The figure of the four encoders is removed, so C1 has 18
  figures.
- What the baseline reads of the user's past: counts and rates only, such as the ad CTR over 30 days.
  It reads none of the short-term preference part of the user group. x_0 stays at 300 numbers, which
  the page gives as assumed and does not break down.
- The sign for the upgrade. The page had two signs: an encoder such as target attention beats the mean
  in an A/B test, or the ranker's error is largest for users with long histories. Both left. The new
  sign is a cheap test: join the mean of each list's tokens to x_0, and if the log loss on the
  validation data goes down, the lists hold signal. The reader did not state this test.
- The ablation in C1.8.2.3. The user tower's reading of the four lists is compared with the mean of
  each list's tokens in its place. A new bullet says what it shows: the live ranker is the baseline,
  which reads no sequence feature, so part of the upgrade's gain comes from reading the lists at all,
  and the mean ablation separates that part from the user tower's own gain.
- Retrieval is unchanged in design. The user tower of the two-tower model still reads the ads clicked
  in this session as the mean of their rows. The reader's messages name the DCNv2 ranker, so the
  retrieval model was not made list-free. Its table of encoders left, and one rule stays: an encoder in
  this tower must not read the ad.
- One list against four. The example of C1.4.3.4 keeps one list with an action-type row in each token.
  The InterFormer ranker keeps its four lists, one per event source. The follow-up on clicks and hides
  now calls one list "the simple choice", and its fix is a separate list for each type of action.
- Terms that lost their definition in C1.4.3.4 are defined where they are used. In C1.6.4.2, attention
  pooling is defined against the plain mean, the self-attention reference points to the transformer
  blocks of C1.4.3.3, and "target attention" became "the candidate ad can then weight the 32 rows
  itself".
- The chain of models in C1.6.3.1 (P19) stays. Only its sentences on the history changed: a sequence
  feature can enter DCNv2, DHEN or Wukong only pooled, and this baseline reads none.
- The question of C1.6 now ends with "how does the ranker grow to read the user's sequence features?".
- Section A was not edited. A3.6 (A3.6.1 to A3.6.8) already teaches every point of the removed
  material that core A3.4 holds: the mean in ranking and in retrieval's user tower, attention pooling,
  the transformer, the short-term and long-term models with TransAct and PinnerFormer, fusion with
  InterFormer, the cost by length and per candidate, and target attention (DIN), which runs only in
  ranking. A5.8.4 teaches that a history enters the interaction layers pooled, from core A5.7.
- C2 and C3 were not changed. The reader named C1.
- The merge with the owner's commit 5686c21 of the same day. That commit rewrote "The problem" of
  C1.6.4.1 as two gaps of any encoder that reads no ad, and aim 1 as what a better encoder than the
  mean adds (the dated notes at the end of P19). Its first sentences said that the DCNv2 ranker reads
  the user's recent actions with one encoder, and that, as built, the encoder is the mean of their
  tokens. That contradicts this preference. So the first sentences now say: the DCNv2 ranker is the
  baseline and reads no sequence feature; it can read a list with one encoder that reads no ad; the
  simple one is the mean; attention pooling or a transformer-based summarizer can take its place.
  Attention pooling is defined there in place, and the reference to C1.4.3.4 for the two other encoders
  left, because C1.4.3.4 no longer teaches them. The two gaps, aim 1, the limit, the token paragraph
  and the 32 user rows stay as that commit wrote them. Two sentences of C1.6.3.1 were aligned with it:
  a list enters DCNv2 as one pooled vector, and the mean is the simple pooling. Aim 1 names attention
  pooling and a transformer in three sentences. This preference asks for one simple method on C1, so
  the two readers may want to settle whether those three sentences stay.
- The details below left the pages, and core does not hold them. They are listed so that they can
  enter core later:
  - SIM: a search of a long history for the actions related to the candidate, then target attention
    over them, with the cost example of 10,000 actions;
  - causal against bidirectional attention for an encoder of a list;
  - the four encoders written as weights times the list, and the same four on a video's frames;
  - the cost per request of a transformer that reads the candidate (250,000 pairs per layer for 50
    actions and 100 candidates);
  - where an encoder can run, set by what it reads: only the ad, only the user, or both;
  - a long history encoded once a day, because one day changes it little, and that daily vector as a
    feature of retrieval's user tower or as one more user row of the InterFormer ranker;
  - attention pooling as one scoring network, like the CLS row of a ViT, and why a ranker skips it
    for target attention;
  - target attention beside the user tower, in the mixed tower;
  - the paper details of TransAct (the 100 most recent actions, the candidate joined to each) and of
    PinnerFormer (up to 256 actions from the last year, trained on the actions of the following days);
  - the table of published examples (YouTube 2016, DLRM 2019, ComiRec-SA 2020, DIN 2018, BST 2019);
  - the three questions for choosing an encoder.

**Corrections to the reader's version.** None.

**Applied.** On 2026-12-24:

- C1.4.3.4: the box, the Why block, the pitfalls, the Terms, two follow-ups and the Source line; the
  row of the part in the table of C1.4.3, and one sentence in the opening of C1.4.
- C1.6: the question, and the bullets on ranking and on the upgrade.
- C1.6.2.2: the bullet on the mean, the block on encoders in the user tower, one pitfall, two Terms
  removed, and the Source line.
- C1.6.3.1: what the ranker reads, the comparison with retrieval, three rows of the chain table, the
  cons of DCNv2, DHEN and Wukong, the InterFormer entry and "Why InterFormer over DHEN and Wukong
  here". C1.6.3.2: the bullet "No sequence feature" and the Source line.
- C1.6.4.1: the first sentences of the problem (merged with the owner's rewrite of the same day), the
  first row of "What changes", the second item of "When to upgrade" and follow-up 1. C1.6.4.2: six places and the Source line. C1.6.4.3: the sentence on a frozen vector,
  one bullet removed, follow-up 1. C1.6.4.4: follow-up 1.
- C1.8.2.3: the first ablation and a new bullet in the Why block. C1.5.3.2 and C1.9.2: one table row
  each. C1.10: the first item of the summary.
- The Source lines of C1.6.3.1, C1.6.4.1 and C1.8.2.3 name the baseline and the mean as general
  practice, not yet in core.
- The tree data: one question, three link reasons and one new link (`tree-moves.md`).
- `partc-not-in-core.md`: three rows removed, five reduced to what stays on the page, one row added for
  the baseline and the mean (C1: 130).
- `LEARNING-DESIGN.md` section 7 and `CLAUDE.md`: the baseline, and the rule "No review of papers".
- `mock/`: no change. Q01 names neither the removed methods nor the ranker's history input.

**Checked,** on the final files, after the merge: `build.py`; `check.py --page C1 --render` in light and dark (18
figures, 0 JS errors, 0 empty); the changed parts rendered alone and looked at: the box of C1.4.3.4,
its section on the mean in dark mode, the problem of C1.6.4.1, what the ranker reads in C1.6.3.1 in
dark mode, and the block on encoders in C1.6.2.2; `check.py` on all pages; `check-constants.py`; the
script that recomputes the numbers of the page, now with guards for the removed methods and with the
numbers that stay in C1.4.3.4; the script that recomputes every "a x b = c" (204 expressions, the same
10 flagged as under P23); the Node tests of the tree and of the auction, pacing and mask figures; the
check of part references (no new forward reference, none without a link, after the new link C1.4.3 ->
C1.8.2); a search of the page for the removed names (none left; "Target Attention (DIN)" stays only in
the core titles of four Source lines); Q01's citations (63 of 63); the room's test. All OK. The lint
flags the same six sentences as before the change.

## P27. The bid strategy is not a feature; the average order value is smoothed toward its group

**The reader's words (2026-12-24).** Two tentative answers to the mock question Q01, then one choice.

1. Q3.1, on the features: "context and timing: placement, device, time of day and sale period etc ban
   features that leak label or the campaing goal."
2. Q3.4, on advertisers of different sizes: "normalize within advertiser, divide the label by it's mean
   value, falling back to vertical or region mean for new advertiser. the feature only need to explain
   relative differences."
3. Asked whether to make the two C1 changes that these answers imply (drop the bid strategy from the
   features; smooth each advertiser's average toward its group in place of dropping its rows until it
   has 50 orders): "I agree with you".

**The rule.**

- No model reads the campaign's bid strategy as a feature. The auction reads it (C1.2.3).
- The advertiser's average order value is the mean of its attributed orders over 28 days, smoothed
  toward its group, its category in its market: average = (sum of its orders + k x the group's
  average) / (its number of orders + k), with k = 50 pseudo-orders (assumed). The value label and the
  max bid use this one average. No advertiser's rows are dropped for having few orders. Placeholders
  and bad values are still dropped.

**What Claude added or assumed, for the reader to confirm.**

- The reason for the bid strategy: a user's chance to click or buy does not depend on how the
  advertiser bids. As an input, the model would learn which users each strategy's auctions won, and
  every prediction for a campaign would shift when its advertiser switched strategy. C1.4.1 states it
  as a pitfall.
- The bid strategy also left retrieval's ad tower (C1.6.2.1), for the same reason. The reader's answer
  was about the features in general, and Claude's question named the ranker.
- The group is the advertiser's category in its market. The reader wrote "vertical or region mean";
  the page uses both together.
- A smoothed average in place of a switch to the group's mean. An advertiser starts near its group's
  average, and its own orders take over as they grow, so no label jumps on the day the advertiser
  reaches a fixed number of orders. k = 50 keeps the scale of the old threshold. The worked example:
  the group's average is $80, and 3 orders total $600, so the smoothed average is $87; one more order
  of $1,000 moves it to $104, against $200 and $400 for the plain mean.
- The same average at serving. The max bid is the average / R, and the multiplier is the order value /
  the average, so the average cancels in their product. A new advertiser's value campaign has an
  average from its first day.
- C1.5.2.1: a new advertiser's average order value starts at its category's average in its market.

**Applied (2026-12-24).** C1.3.2: the average, the rows to drop, the worked example, the same average
at serving, and the Source line. C1.4.1: group 2a, a new pitfall, and the Source line. C1.5.2.1: the
follow-up on a new advertiser. C1.6.2.1: the ad tower's inputs. C1.7.2: the max bid. Two tree links,
C1.2.3 -> C1.4.1 and C1.3.2 -> C1.5.2, and a new reason for C1.3.2 -> C1.7.2. In
partc-not-in-core.md, the C1.3.2 row of the value label is rewritten and one row is added for C1.4.1
and C1.6.2.1, so C1 has 132 rows.

**Checked.** The build; check.py with rendering, light mode (18 figures, 0 JS errors; the lint flags
the same six sentences as before); check-constants; the tree test; $87 and $104 recomputed.

## P28. The summarizer: attention pooling (PMA) of each list into 32 rows

**The reader's words (2026-12-24), in order.**

1. "Attention pooling in interformer architecture, this name might have different meaning under different
   circumstances, now we replace it with "summarizer", this is much cleaner name. The idea is like this, we
   have different length of events, but we always want to get it to 32 tokens, like compressing or
   sumarizing the information to 32 tokens. so we add 32 seed tokens, and do full transformer on all
   tokens, finally get the last 32 tokens as if information is summarized to them. What's this called? It
   feels like this is not what you mention here in the doc."
2. "I checked again, it is actually not using what I mentioned above, it's using PMA. the material right
   now is using PMA right?"
3. "Cool let's refine what happened. it's still called attention pooling, let's keep using this word, this
   block is summarizer. it's summarizeing each sequence into 32 tokens, if 4 sequences, finally there will
   be in total 32x4 tokens."
4. "Let me describe the procedures of PMA, to make sure I understand it correctly. 1. it will have say 100
   tokens from events, each with 128 dimention. 2. we have to pool them into 32 tokens with 128 dimention.
   3. each event token is added with positional embeeding (learning from embeedding layer) 4. use event
   otkens as K V. 5. use the 32 tokens as Q, each will go though an addtiioanl linear transform W_q but
   still keep the same 128 dimention. 6. then do regular attention to get the final output. 7. we are only
   do it once right? 8. how the Q is initialized?"
5. "oh so the Q is also learn parameter right for the full dataset, the full dataset shares the same
   learned query"
6. "Cool have you updated with PMA? and explain how PMA is done?"
7. "please mention that this is PMA, what's the full name of PMA?"

**What happened.** After message 1 Claude rewrote C1.6.4 for the mechanism described there: 32 seed tokens
joined to the events, transformer layers on all the rows, and the outputs at the seed tokens kept (the CLS
token with 32 rows). After message 2 that rewrite was undone in full: the page was rebuilt from git HEAD
plus the P27 batches, and the rebuild was checked to give the rewritten page when the rewrite was applied
again. The design was PMA all along. Message 3 gave the names and the pooling per list. Messages 4 to 6
asked for PMA as it is done, with W_q, and the page then moved from the simplest form (one head, each
seed's dot products with the events as the weights) to PMA in full. Message 7 asked for its full name.

**The rule.**

- The block is named the summarizer. Its method is named attention pooling, and the page says that this
  attention pooling is PMA, pooling by multihead attention (Set Transformer, Lee et al. 2019). The full
  name comes at the first mention of PMA in each part that uses it.
- The summarizer pools each list on its own into 32 summary rows, whatever the length of the list. Four
  lists give 4 x 32 = 128 summary rows, and step 7 joins them with the 32 user rows: 160 rows, 20,480
  numbers.
- PMA is shown in full, as the InterFormer paper writes it (PMA(Q_PMA, S) = MHA(Q_PMA, K, V) in the paper's
  letters): the seeds through W_q are the queries, the events through W_k and W_v are the keys and the
  values, a softmax per head over the events with the padding masked, the heads joined and mapped by W_o.
  One attention step. The seeds are learned with the model, shared by every row of the data and fixed
  after training (message 5). The page writes queries, keys and values in words, because C1.6.4.2's
  letters use Q, K and S for counts (the seeds per list, the compressed rows, the lists).

**What Claude added or assumed, for the reader to confirm.**

- Each list has its own seeds and projections (assumed): 4 x (32 x 128 + 4 x 128 x 128) = 278,528
  parameters. The reader did not say whether the lists share them.
- 4 heads of 32 (assumed). Q is computed once after training, since the seeds and W_q are then fixed.
- Order: the reader's step 3 adds a learned position embedding. The page keeps its time row inside each
  event token, says that attention pooling itself ignores the order, and adds a What goes wrong item for
  event tokens with no time row.
- The Set Transformer's layers around the attention step (an FFN on the events; a residual of the seeds,
  LayerNorm, FFN, LayerNorm) are named and left out, because the InterFormer paper writes only the
  attention step.
- The reason for one summary per list: the many views and likes cannot outweigh the few ad clicks and
  conversions, which is why the lists are kept apart (C1.6.4.1).
- Costs. PMA per request: K and V 13,107,200, the weights and the weighted sums 3,276,800, W_o 2,097,152,
  18,481,152 in all. The user DCNv2 reads 20,480 numbers: at rank 256 it has 21,012,480 parameters and
  20,971,520 multiply-adds, and the linear layer 2,621,568 and 2,621,440. The user tower is 23,913,856
  parameters and 48,791,552 multiply-adds (about 49 million, against 19 million before P28). The work
  per request is about 185 million, against 155 million before P28 and 109 million for the DCNv2 ranker
  (+70%); a training row costs about 46 times the DCNv2 ranker's, and the user tower is 97% of it; the
  user tower is about one quarter of the serving work; a transformer layer is about 2.5 times the rest of
  the user tower; with the candidate inside, the user tower would cost about 4.9 billion, 36 times the
  mixed tower; one more seed costs about 42,000 multiply-adds per list in PMA and 128 numbers in the
  user DCNv2's input; the 128 rows passed to the mixed tower would make x_0 16,556 numbers.
- The paper table names the paper's tokens as CLS tokens, PMA tokens and recent tokens, and says the CLS
  tokens are the summary of the non-sequence features, read with the sequence by self-attention.
- A new follow-up: why the seeds read each list in one attention step, and not join the events as tokens
  inside transformer layers as a CLS row does (the design of message 1).
- C1.6.4.1 keeps attention pooling among the simple encoders and drops "a transformer-based summarizer",
  so the summarizer names one block only.

**Applied (2026-12-24).** C1.6.4: the part list. C1.6.4.1: the encoders of the problem, how the user tower
does it (PMA and its full name), why two towers, a follow-up. C1.6.4.2: steps 6 to 8 in the table, the
steps (the summarizer's step names PMA in full), the So line, the figure ("Summarizer: attention pooling
(PMA)") and its description, the Why list, a new block "Attention pooling step by step" with six steps
and a code block, a new reason (each list on its own), the cost of PMA, the Set Transformer's extra
layers, the rank of the user DCNv2, the parameter table, the paper table, What goes wrong (the time row),
the Terms (summarizer; seed and PMA with the queries, keys and values), the follow-ups (four now; the
first one with W_k) and the Source line. C1.6.4.3 and C1.6.4.4: the costs that follow. C1.8.2.3: the
seeds per list. The tree link C1.4.3 -> C1.6.4. In partc-not-in-core.md, the C1.6.4 row and the ablation
row. The scratch recompute script now checks 2 x 20,480 x 5,120 = 209.7 million and 128 x 100 = 12,800.

**Merged (2026-12-24)** with the collaborator's C1.6.4.2 of the same day (commits 07c155c and ed4bc4d: the user
tower in three stages, shapes in letters with the numbers in brackets, step leads as a verb and a noun). The
summarizer was written into that form: the box's opening says "Q seeds per list (32)"; table (a) step 6 is
"Summarizer: attention pooling (PMA) of each list with Q seeds", N x d_m in, S x Q x d_m (4 x 32 x 128) out;
the join is (S x Q + F) x d_m = 160 x 128 = 20,480 in table (a), step 7 and the figure; step 6's lead is
"Weight the events and pool each list into Q summary rows (summarizer, attention pooling)"; step 7 says Q is
the number of seeds per list; the figure's summarizer box reads "N x d_m -> S x Q x d_m, each list on its
own". The Why sections keep numbers, as the collaborator's do.

**Checked.** Every new number recomputed in a script; the build; check.py with rendering in light and dark
(18 figures, 0 JS errors; the lint flags the same six sentences as before); check-constants; the tree
test; the forward reference check (nothing new); the figure test; the P22-P26 recompute; the arithmetic
scan (the same 12 known false positives; one more expression it cannot parse, "(4 x 32 = 128", which is
right); the user tower figure looked at in light and dark. No old user tower number is left in C1.6.4 or
C1.8.2.3. All of it was run again after the merge, with Q01's citations and the room's test.

## P29. The transformer layers run within each list

**The reader's words (2026-12-24).** "Transformer layers, optional -> This is also done per sequence individually,
not together", and then "after, commit and push".

**The rule.** The optional transformer layers of the user tower run within each of the four lists: an event reads
the other 99 events of its list, and never the events of another list. N rows still come out, and the summarizer
then pools each list (P28).

**What Claude added or assumed, for the reader to confirm.**

- Each list has its own transformer weights (assumed), as each list has its own seeds and projections in the
  summarizer (P28): 4 x 196,608 = 786,432 parameters per layer, without biases. The multiply-adds do not depend
  on this.
- A new bullet, "Why within each list": the attention costs a quarter (4 x 100 x 100 = 40,000 pairs per layer,
  against 400 x 400 = 160,000), and the many views and likes cannot outweigh the few ad clicks and conversions.
  What it gives up: an event never reads another list's events, so the like of the running video and the click
  on ad A of C1.4.3.4 are combined only when the user DCNv2 crosses the lists' summary rows.
- The cost of a layer: the four projections 26,214,400, the scores and the weighted sums 10,240,000, the FFN of
  512 52,428,800; 88,883,200 in all, about 89 million, against 119,603,200 for the 400 events together. That is
  about two thirds of the mixed tower's 136 million, and about 1.8 times the rest of the user tower (48,791,552),
  against 2.5 times before.
- The collaborator's "Order and source" bullet of the same day, where it assumed one flattened sequence: the
  reason for no position index is now the gap the time row gives (the third most recent click may be 3 minutes or
  3 days old), in place of "position 101 starts the conversions list"; "they compare across lists" is gone; the
  source needs nothing more, because the events that read each other come from one list; each event reads the 99
  others of its list, in place of all 399.
- The example in "What they add" was a click after the view of a sports-watch ad: two lists, and an ad view is in
  none of the four. It is now a click after a click on a sports-watch ad, both in the ad clicks list.
- C1.6.4.1: the Stack step says the personalized FFN reads the table as 400 rows, and the transformer layers and
  the summarizer read each list on its own. A fifth list adds 100 x 100 = 10,000 pairs per layer to the 40,000
  of four, and 32 x 128 = 4,096 numbers to the user DCNv2's input, in place of "500 rows give 250,000 pairs per
  layer, against 160,000 for 400".

**Applied (2026-12-24).** C1.6.4: the part list. C1.6.4.1: the Stack step, and other sources. C1.6.4.2: table (a)
step 5, the bullet of step 5 (its lead now "Let the events of each list read each other"), the figure ("N x d_m
-> N x d_m, each list on its own") and its description, the Why list, the Why of step 5 (what they add, why
within each list, order and source, the cost), the step "Once" in the Why of step 6, the parameter table, What
goes wrong, the paper table, the fourth follow-up and the Source line. C1.6.4.4: the table and two sentences.
C1.8.2.3: the cost of a layer. partc-not-in-core.md: the C1.6.4 row.

**Checked.** The numbers in a script (the same formula gives the old 119,603,200 for the 400 events together);
the build; check.py with rendering in light and dark (18 figures, 0 JS errors; the lint flags the same six
sentences as before); check-constants; the tree test; the forward reference check (nothing new); the figure
test; the P22-P26 recompute; the arithmetic scan (the same 12 known false positives); the user tower figure
looked at in light and dark. No 399, 120 million or 2.5 times is left in C1.6.4 or C1.8.2.3.

## P30. The pacing intuition, from the campaign's side

**The reader's words (2026-12-24).** First a question: "it's like oh I have to spend 100 dollars a whole day,
let's spread this out evenly. I don't care whether I got it or not right now, even I lose all, but when other ad
used up their budget, it will be my turn eventually right?" Claude answered that the plan follows the traffic,
that a paced campaign never sits out, and that the other campaigns are paced too, so no turn comes from their
running out; it offered a better intuition. The reader then wrote: "The better intuition: "I take part in every
auction today, but at a level where I'll have spent about $100 by tonight. I win the impressions where my ad
fits the user best and the price is low enough. If I spend too fast, I bid a bit lower; if too slow, a bit
higher." -> Add this intuition to pace".

**The rule.** C1.7.3 states the intuition of pacing in the campaign's own voice, before the lay-out's four
points, which explain its parts.

**What Claude added or assumed, for the reader to confirm.**

- The place: the first paragraph of "What to lay out", under the lead "The idea, from the campaign's side", and
  a closing line, "The four points below are the parts of it."
- $1,000 in place of "about $100", to match the topic's own example and figure, and "I will" in place of
  "I'll", as the page writes no contractions.
- Not added: the misconception in the reader's question ("lose now, and win when the other campaigns run out of
  budget") as a What goes wrong item. The reader asked for the intuition only.

**Applied (2026-12-24).** C1.7.3: the lay-out's first paragraph.

**Checked.** The build; check.py with rendering in light and dark (18 figures, 0 JS errors; the lint flags the
same six sentences as before); check-constants; the tree test; the forward reference check (nothing new); the
figure test; the P22-P26 recompute; the arithmetic scan (the same 12 known false positives).

## P31. One request through the auction

**The reader's words (2026-12-24).** The reader summed up the auction: "I see I see the pacing is for each campaign
based on say budget left, and then the m is used to picking up user that spend more. in reality it's like oh this
user is refreshing, I need to pick on ad, based on current budget for this campaing, I could leverage m to determine
ad value based on how much the user would spend. the ads here could be from different campaigns, finally the ad
value just compare together to select". Claude confirmed it with six steps, an example of three ads and three
refinements. The reader then asked: "Can you add this to auction section? where do you think is the best place".

**The rule.** C1.7.1, the topic of the one number that ranks every ad and of the price, opens its lay-out with the
steps of one request: the refresh, the eligible ads from many campaigns, the predictions, the paced bid read from
the pacer's latest multiplier, one sort by total value (and the organic item, with a load chosen per request), the
second price and the spend that feeds the pacer.

**What Claude added or assumed, for the reader to confirm.**

- The place: C1.7.1, because the branch's introduction says the branch "starts with the one number that ranks every
  ad, its total value, and with the price". The steps open the lay-out, and its five points explain them.
- The example: in place of the chat's ads A, B and C, a third ad X joins the existing example of V and W, so the
  page keeps one set of numbers. X is a value campaign at the same paced bid of $40, with an eCVR of 0.05% and
  0.03% on its two legs and m = 0.5: $0.0160. Without m it would read $0.0320 and beat W's $0.0200; with m, W
  wins at $0.0280 and pays X's $0.0160.
- The chat's three refinements were not added here: pacing against the traffic still to come is C1.7.3's spend
  plan, the model choosing the users is C1.7.2, and the organic item is C1.2.4 and C1.7.4. Step 5 points to C1.2.4.
- Step 3 names P(long dwell) and P(hide) as the predictions behind the quality value, as the branch's introduction
  does.

**Applied (2026-12-24).** C1.7.1: the lay-out's opening, the Why list, the example of point 2 (a row for X, the order,
the price, the 1-day values), the Source line. partc-not-in-core.md: the C1.7.1 row.

**Checked.** Every new number recomputed; the build; check.py with rendering in light and dark (18 figures, 0 JS
errors; the lint flags the same six sentences as before); check-constants; the tree test; the forward reference
check (nothing new; every new link points back); the figure test; the P22-P26 recompute; the arithmetic scan (the
same 12 known false positives).

## P32. The PFFN's weight generator is one linear transform, written simply

**The reader's words (2026-12-24).** First: "I'm looking at The PFFN step by step / this is confusing, seems like you
are using outer product of the results after linear compression to directly get the weight matrix? is this standard
way to do it?" Claude answered that the sum of 8 outer products is the matrix product X_sum W written out, from the
paper's appendix, that generated weights are standard (a hypernetwork) in several forms, and that the matrix has rank
at most 8. The reader pasted the paper's appendix A.2.2 and wrote: "This is waht I got from the paper, seems like they
are not using outer product / it's just another linear transform?" Claude rewrote the passage with the paper's names,
read as the compression run the other way. The reader then wrote: "okok please simplify, it's just a linear transform,
please write it in the most familiar and simple way. update and commit and push".

**The rule.** C1.6.4.2 writes the weight generator in the most familiar form: one linear transform, W_PFFN = X_sum W, and
the PFFN as PFFN(e) = W_PFFN e, a linear layer whose matrix comes from the user. It defines X_sum (the user's 8
compressed rows, as the columns of a 128 x 8 matrix) and W (a learned 8 x 128 matrix, the same for every user), and adds
no other reading: no sum of outer products, no mixing of rows, no view from the event's side.

**What Claude added or assumed, for the reader to confirm.**

- The paper's names, X_sum, W and W_PFFN, in place of u_1 to u_8, v_1 to v_8 and M.
- The lead: a plain linear layer multiplies every event by one learned 128 x 128 matrix; the PFFN uses a matrix built
  from this user's rows by one more linear transform.
- One sentence kept in "What it learns": W_PFFN has rank at most 8, the number of compressed rows.
- Not added: a residual, PFFN(e) = e + W_PFFN e, which Claude proposed so that each event keeps its own 128 numbers.
  It is a change of design, and waits for the reader's answer.

**Applied (2026-12-24).** C1.6.4.2: step 3 of the lay-out; "The PFFN step by step", with its code block, its two
definitions, the cost and "What it learns". The first rewrite's range replace also deleted the heading
"5. Transformer layers", because its end marker was that heading; the second rewrite restored it before the commit.

**Checked.** The costs, 131,072 and 6.6 million, unchanged; the whole diff against the last commit (only the two
passages); the build; check.py with rendering in light and dark (18 figures, 0 JS errors; the lint flags the same six
sentences as before); check-constants; the tree test; the forward reference check (nothing new); the figure test; the
P22-P26 recompute; the arithmetic scan (the same 12 known false positives).

## P33. No DHEN section and no paper comparison in the InterFormer ranker's Why

**The reader's words (2026-12-24).** "DHEN in place of DCNv2, please remove this from "why"". Then, while Claude was
working: "How it relates to the InterFormer paper, remove this as well".

**The rule.** C1.6.4.2's Why explains the design step by step and ends with What goes wrong. It has no section on
DHEN in place of DCNv2, and no table comparing the design with the InterFormer paper.

**What Claude added or assumed, for the reader to confirm.**

- Removed with the two sections, because they served only them: the summary entries ("DHEN; the InterFormer paper
  compared"), the clause "DHEN can replace either" (in the removed table), the Source clauses ("DHEN in place of DCNv2
  in either tower", "the comparison with the paper and its reported gains"), the DHEN term, and the core A5.7
  citation, which named DHEN only. The two ledger clauses in partc-not-in-core.md went too.
- Kept: the paper's names inside the steps (linear compressed embedding, the PFFN's formula from the appendix, PMA as
  the paper writes it, self-attention after the PFFN in the paper), because they explain the steps.
- Kept, outside C1.6.4.2: DHEN as one of the three upgrades after DCNv2 in C1.6.3.1, with the note that an
  InterFormer-style ranker's interaction part can stay DCNv2 or become DHEN, and the ablation "a DHEN layer against
  more cross layers" in C1.8.2.3, with its row in partc-not-in-core.md. The reader asked about this Why only.
- Lost with the table: the paper's reported gains (0.15% in normalized entropy; 0.6% in topline metrics from pilot
  launches in 2024), how its candidate steers the sequence, its MaskNet merge, and its CLS, PMA and recent tokens.

**Applied (2026-12-24).** C1.6.4.2: the Why's summary, the two sections, the Terms, the Source line.
partc-not-in-core.md: two clauses of the C1.6.4 rows.

**Checked.** The whole diff against the last commit (only the pieces above); no DHEN, A5.7 or comparison left in the
topic; no link from another topic into the removed sections; the build; check.py with rendering in light and dark
(18 figures, 0 JS errors; the lint flags the same six sentences as before); check-constants; the tree test; the
forward reference check (nothing new); the figure test; the P22-P26 recompute; the arithmetic scan (the same 12
known false positives).

## P34. The PFFN is a small MLP, and an MLP generates its weights

**The reader's words (2026-12-24).** "okok about PFFN and how to generate it's way, simple linear is not enough, its a small
MLP with Relu, let's make it slightly more complicate to make sense. / basically the PFFN is a MLP with a bottle neck from
128 to 64 then back to 128. the weight generation is another MLP with bottle neck which is trying to generate all the 2
weight matrixes and 2 bias for PFFN with a bottleneck of 256, and the final output could be a long vector, and then cut
and reshape to the 2 weight matrixes and 2 bias / update"

**The rule.** The PFFN is a small MLP, d_m -> d_f -> d_m (128 -> 64 -> 128), with ReLU in between and no weights of its
own. The weight generator is a second MLP, with a bottleneck of d_g (256): the user's 8 compressed rows, flattened to
1,024 numbers, go to 256 and then to one vector of 16,576 numbers, which is cut and reshaped into W_1 (64 x 128),
b_1 (64), W_2 (128 x 64) and b_2 (128). This replaces P32's single linear transform; the page keeps the paper
appendix's linear form only as a one-line contrast (its matrix has rank at most 8).

**What Claude added or assumed, for the reader to confirm.**

- ReLU after the generator's bottleneck, as in the PFFN (the reader said "MLP with bottle neck").
- The generator's input: the 8 compressed rows, flattened to 1,024 numbers.
- The order of the cut: W_1, b_1, W_2, b_2.
- No residual around the PFFN, and no special scaling or initialization of the generated weights.
- The letters d_f (64) and d_g (256), added to the lay-out's list of letters.
- Two reasons on the page: why an FFN and not one matrix (the ReLU lets each user's weights pass some parts of an
  event and cut others to 0; the two matrices are 16,384 numbers to generate, as many as one 128 x 128 matrix), and
  why a bottleneck in the generator (its last layer has 4,243,456 weights, against 16,973,824 from the 1,024 inputs
  directly).
- The numbers (summ/nums5.py): the generator has 4,522,432 parameters and does 4,505,600 multiply-adds per request;
  the PFFN stays at 6,553,600; the user tower goes from 23,913,856 to 28,435,264 parameters and from 48,791,552 to
  53,166,080 multiply-adds (about 53 million, against 49). Derived: about 189 million per request, 73% more than the
  DCNv2 ranker's 109 million (against 185 million and 70%); a training row about 50 times the DCNv2 ranker's (against
  46), with the user tower 97.5% of it (against 97%); the user tower about 28% of a request (against one quarter);
  with the candidate inside, about 5.3 billion, 39 times the mixed tower (against 4.9 billion and 36 times); a
  transformer layer about 1.7 times the rest of the user tower (against 1.8).

**Applied (2026-12-24).** C1.6.4.2: the letters, rows 3 and 4 of table a, the two stage leads, steps 3 and 4, the So line,
the user tower figure (two labels of the generator, the PFFN's label, the arrow, the description, the caption), "Why
compress to 8", the example, "The PFFN step by step", rows 3 and 4 and the total of the parameter table, and What goes
wrong. C1.6.4.1: the two cost sentences and the PFFN sentence. C1.6.4.3: the cost per row, the user tower's shares, the
growth, the follow-up. C1.6.4.4: the work table, the reuse, where the work goes, the transformer layer, the candidate
warning, the follow-up. C1.8.2.3: the PFFN ablation, twice. partc-not-in-core.md: the C1.6.4 row.

**Checked.** Every number recomputed; the arithmetic scan (224 checked, the same 12 known false positives, none of them
new); no mention left of the single matrix or of the old totals; the build; check.py with rendering in light and dark (18
figures, 0 JS errors; the lint flags the same six sentences as before); the user tower figure looked at in light and dark,
its labels inside their boxes; check-constants; the tree test; the forward reference check (nothing new); the figure
test; the P22-P26 recompute.

## P35. The value multiplier heads are scored by normalized RMSE, as the probability heads are by NE

**The reader's words (2026-12-25).** "Cool Cool, please also check another thing in evaluation, the metrics we use for
click or conversion rate is normalized entropy, the model's average log loss divided by the log loss of a know nothing
model that always predicts the averag rate. / simlar metrics for value multipler as well, normalized RMSE the RMSE of the
model over RMSE of always predicting 1.0, it's like 1.0 is know nothing, the model always predict average order value. /
could you check whether this is in the evlauton?"

**What the check found.** NE was already in C1.8.1, with the reader's definition: a row of the offline table, the worked
example (0.0532 / 0.0560 = 0.95), the base-rate log loss of each kind of head, the term and a follow-up; C1.5.3.2, C1.9.1
and C1.9.3 use it too. Normalized RMSE was nowhere. RMSE appeared once, as a term of C1.6.3.3. The value multiplier heads
were judged by the Huber loss on the log and by their level: the mean predicted multiplier / the mean observed one, per
advertiser segment and per decile, and the value calibration ratio.

**The rule.** Each value multiplier head is scored by normalized RMSE = the head's RMSE / the RMSE of always predicting
1.0. m = 1.0 says that the user's order equals the advertiser's average order value, so 1.0 is what a model that knows
nothing about the user predicts, as the base rate is for a probability. 1.0 or more means that the head adds nothing to
the average; lower is better. The level checks stay beside it.

**What Claude added or assumed, for the reader to confirm.**

- The rows: each head on the rows its mask keeps, those with a conversion in its leg and a value label; the label clipped
  to 0.05 to 20, as in training.
- The prediction: the head output after the correction to the mean, before value calibration; and RMSE on m, not on
  log(m), because the auction multiplies m.
- Why divide: the RMSE of always predicting 1.0 is about the spread of the labels (their standard deviation, since they
  average about 1.0), so the division lets days and advertiser segments compare, as NE does across click rates.
- The example, on C1.6.3.3's advertiser with orders of $10 and $90 (labels 0.2 and 1.8): always 1.0 gives an RMSE of
  0.8; a head that predicts 0.8 and 1.2 gives 0.6 and a normalized RMSE of 0.75; the head that cannot tell the users
  apart, with no correction to the mean, predicts 0.6, with an RMSE of sqrt(0.80) = 0.894 and a normalized RMSE of 1.12;
  with the correction it predicts 1.0 and scores exactly 1.0. The numbers are illustrative.
- In C1.8.2.2 normalized RMSE replaces the Huber loss on the log as the score of the value multiplier heads.
- The same score added where NE is listed per head: C1.8.2.3, the monitors of C1.9.1 and the offline gate of C1.9.3.
- One follow-up question in C1.8.1 (now eight).

**Applied (2026-12-25).** C1.8.1: a row of the offline table; in the Why, a part with the example, the two formulas and
five reasons (why 1.0, why divide, the rows, on m and not its log, read it with the level), and its entry in the summary
line; the term; the follow-up; the Source clause. C1.8.2.2: the value multiplier line and the Source clause. C1.8.2.3: the
per-head line. C1.9.1: the label-agreement monitor, in the list and in the table. C1.9.3: the offline validation.
tree-data: a link C1.6.3 -> C1.8.1, and the C1.7.2 -> C1.8.1 link names the new score. partc-not-in-core.md: a row for
normalized RMSE, and the Huber clause leaves the C1.8.2.2 row.

**Checked.** The example recomputed; the arithmetic scan (226 checked, the same 12 known false positives, none of them
new); the build; check.py with rendering in light and dark (18 figures, 0 JS errors; the lint flags the same six
sentences as before); the new part looked at in a rendering; check-constants; the tree test; the forward reference check
(nothing new); the figure test; the P22-P26 recompute.

## P36. The conversion path corrected: one blend of two paths, and no view-through conversion

**The reader's words (2026-12-25).** First: "I think the One number per ad. subsection has some issue with the equation,
for each leg, the eCVR should simply be alpha x P(click|imp) x P(conv | click) + (1 - alpha) x P(conv | imp) update".
Then, after "wait a minute let me double check before editting": "okokokok let's simplify, here is the corrected story.
/ the 3 head we have is all for clicked based impression. There will be a separate model to predict non click based CVR,
but that's out of scope for this design. let's not talk about this in the material. so we blend it like alpha x
P(click|impression) x P(conversion|click) + (1-alpha) x P(convesion|impression) is just for making this clicked based CVR
more stable. because each way comes with it's strength and weaknesses. / click path / strength: more trainig signal, a
rare event (about 0.1% of impression) is split into more common ones (CTR about 2%, post click conversion rate is about
5%), so each model see more positives. / weakness: selection bias, post click CVR is only learned from clicked
impression, but it has to score every impression in production, and errors could multiply / direct path / strength: no
selectoin bias, no compunrding error / weakness: very sparse labels, it's noiser. / So this means that when training post
impression conversion, we also mask out rows that is with conversion but no click (we tried to use all the impression
data). / update the doc and please address anythign there is not aligned with what I have above."

**The rule.**

- The three kinds of heads, CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR, all predict the conversions that follow a click.
  eCVR is the chance that an impression leads to a click and then a conversion.
- The eCVR of each leg = alpha x CTR x POST_CLICK_CVR + (1 - alpha) x POST_IMPRESSION_CVR. The first term is the click
  path, the second the direct path. The blend makes eCVR more stable, because each path has a strength and a weakness:
  - click path: more training signal, because a rare event (a conversion on about 0.1% of impressions) is split into two
    more common ones (a click on about 2%, a conversion on about 5% of clicks); its weaknesses are the sample selection
    bias (POST_CLICK_CVR learns on clicked impressions and scores every impression) and errors that multiply;
  - direct path: no sample selection bias and no compounding error; its weakness is very sparse labels, so it is noisier.
- When the POST_IMPRESSION_CVR heads train, a row with a conversion and no click is masked. They train on every other
  impression.
- The material does not talk about conversions with no click, nor about the separate model that predicts them.
- It replaces P23's nested blend (the implied and the blended POST_CLICK_CVR, the 50/50 weight) and P23's view-through
  conversions.

**What Claude added or assumed, for the reader to confirm.**

- Words. "Direct path", the reader's word, replaces the page's "impression path". The page writes "sample selection
  bias" for the reader's "selection bias", because C1.5.1.2 gives the bias from the click that name and keeps "selection
  bias" for the auction's.
- The labels (C1.3.2). A row of kind d (no click, a conversion later) has no conversion label: "missing" in the table of
  the four kinds, as the conversion after the click is on a row with no click. So the POST_IMPRESSION_CVR heads mask it
  by the page's usual rule (a loss counts a row only when its label exists and is final), and so do the value multiplier
  heads, which need a converted row. The reason the page gives is Claude's: the model predicts the conversions after a
  click, so a 1 does not fit the row, and the user did buy, so a 0 would count a buyer as a negative. The label join
  still matches a conversion with no click to the last ad of the advertiser that the user saw within 1 day (assumed),
  because the mask must find these rows.
- The reader's numbers (0.1%, 2%, 5%) are those of C1.2.2's example ad (CTR 2%, POST_IMPRESSION_CVR 0.1%), so the
  strengths cite them for that ad; the page-wide rates stay a 1% CTR and 5% per click. "Each model sees more positives"
  is written as "each head learns a more common event": the CTR head has many more positives (20 times as many clicks as
  conversions), and the POST_CLICK_CVR label is 1 on 1 clicked row in 20, against 1 impression in 1,000 for the direct
  path. The two conversion heads see the same conversions.
- "Errors could multiply" gets one example: two heads each 10% too high give a click path 21% too high.
- The rates go back to their values before P23: 500,000 conversions a day, an average eCVR of 0.05%, $0.025 per
  impression at a $50 paced bid, an eCPM of $25, $25 million a day, one conversion per user every 100 days, 20 times
  fewer positives for both conversion heads, a day-1 conversion on 0.03% of impressions, NE's base rate 0.05% with H(p)
  = 0.0043, and the early alarm 0.05 / 0.03 = 1.67.
- The examples, recomputed. C1.2.2: 0.5 x 0.12% + 0.5 x 0.1% = 0.11%. C1.5.4.2's chain: 0.11%, and the segment curve
  (odds x 0.9) gives 0.099%. C1.5.1.2's S2 ads: click path 0.000075, eCVR 0.00005, 2 times too high against 3 times for
  the click path alone, so the blend still halves the error. C1.7.1's ad W: POST_CLICK_CVR 3.2% and 2.2% (before 3.6%
  and 2.6%), so its eCVRs stay 0.03% and 0.02% and no dollar amount changes; a day-1 POST_CLICK_CVR 2 times too high now
  gives an eCVR 53% too high and a value 23% too high (before 30% and 13%).
- Statements that the correction made false, rewritten. C1.5.4.2 said that heads that are each exact give a wrong eCVR;
  with exact heads both paths now agree. It now says that heads that are each calibrated can still give a wrong eCVR,
  because POST_CLICK_CVR is calibrated on the clicked rows and applied to every impression, and the errors of two heads
  multiply. C1.5.1.2 keeps the check of POST_CLICK_CVR against POST_IMPRESSION_CVR / CTR, which agree at 5% when the
  three heads are right (before: a gap of 6% against 5%, from the view-through conversions). ESMM keeps one reason
  against it here, that its POST_CLICK_CVR has no loss of its own; the reason about a conversion with no click left.
- Downsampling (C1.5.4.1, C1.6.3.3). A row with a conversion and no click is no longer kept with probability 1, and no
  longer counts w times in the CTR loss: it is a non-click like any other.
- The masks figure's row 7 and the batch table: the row of kind d is masked in both POST_IMPRESSION_CVR heads and both
  value multiplier heads, so it counts in 3 of the 9 losses. "Why a fresh row with no click is masked too" keeps one
  argument, which needs no conversion with no click: counting such rows would add only 0s to the newest days.
- The tree figure of C1.7.1 computes the click path as CTR x POST_CLICK_CVR and names the second path the direct path.

**Corrections to the reader's version.** None, apart from the name "sample selection bias" (see above).

**Applied (2026-12-25).** C1: C1.2.1 (eCVR and the conversion), C1.2.2 (the lay-out, a table of the two paths' strengths
and weaknesses in the Why, the terms, a follow-up, the Source), C1.2.4 (the rates), C1.3.1, C1.3.2 (the labels, kind d,
the proxy at 20 times, a follow-up), C1.5.1.2, C1.5.1.3, C1.5.4.1, C1.5.4.2 (the text, the table and
`viz-C1-5-4-2-chain`), C1.6.3.1, C1.6.3.2, C1.6.3.3 (the loss table, the masks table, `viz-C1-6-3-3-masks`, the batch
example), C1.6.3.4, C1.6.4.1, C1.7.1 (the tree, ad W, `viz-C1-7-1-tree`), C1.7.2, C1.8.1, C1.8.2.2, C1.9.1; six link
reasons. `mock/`: Q01's cores and references (the rates, eCVR's definition, the calibration example, the batch, the
alarm), `app/data.js` rebuilt; the room on claude.ai is not republished. `partc-not-in-core.md`: rows rewritten, the row
on the counts of view-through conversions removed, a row for the two paths (C1: 132; the header had stayed at 132 when
P35 added a row). `tree-moves.md`: an entry for P36, with a note on the three links that P27 and P35 added without an entry there.

**Merged with the owner's commit 55eea04 (2026-12-25).** That commit, made the same day at the reader's request
before P36, restructured C1.7.1 to follow the tree, wrote eCVR in the reader's form, 0.5 x p(click | imp) x
p(conv | click) + 0.5 x p(conv | imp), and defined POST_IMPRESSION_CVR and eCVR apart in C1.2.2's Terms. Its
structure and its wording are kept, and P36 is applied inside them:

- C1.7.1 point 3: p(conv | click) is the output of the leg's POST_CLICK_CVR head, which has the sample selection
  bias, in place of the blended POST_CLICK_CVR; p(conv | imp) predicts a click and then a conversion, has no
  sample selection bias and is noisy alone, in place of "after a click or with no click" and the view-through
  conversions; eCVR names the click path and the direct path of the figure, with alpha = 0.5 (assumed).
- C1.7.1 Why 3, "What a wrong number does": the day-1 POST_CLICK_CVR 2 times too high gives an eCVR 53% too high
  and a value 23% too high, as in P36 (that commit kept 30% and 13%, from the blended POST_CLICK_CVR).
- C1.7.1's Source: "its click path and its direct path". C1.2.2's Terms: the two definitions kept apart,
  each on a click and then a conversion, and the entries on the implied POST_CLICK_CVR and on view-through
  conversions left, as in P36.
- So the dated entry above, "2026-12-25. C1.7.1 point 1", no longer holds where it defines p(conv | click) as the
  blended POST_CLICK_CVR and keeps the numbers 0.105% and 1.5 times: P36 gives the POST_CLICK_CVR head, 0.11% and
  2 times. Its proposed rename of the click path to CTCVR is not applied, because the reader's P36 story names the
  two paths the click path and the direct path.
- After the merge: the same checks, with 20 figures (the commit added two in C1.6.4.2), 123 links.

**Checked.** build.py; check.py with rendering in light and dark (18 figures, 0 JS errors; the same six lint lines);
check-constants; the tree test; the forward reference check (nothing new); the figure test, and the masks figure's rows
against the batch table; a recompute script for P22 to P26 and P36, which recomputes every changed number and checks that
no old string is left on the page or in its figures; the arithmetic scan (218 checked, the same 12 known false positives);
Q01's citations (32 topics, none missing); the room's test.

## P37. Production's focused models: a topic of their own

**The reader's words (2026-12-27).** First: "Another modeling insight for C1, even though the current design is all
the head together and using the output from all the head. But actually in production, there is a CTR focused model,
CVR cofused model (including 2 types of CVR), and also seaprate value model. The reason for this is that there will
always be see-saw, you cannot make all heads best at the same time. It's much easier to focus on only one thing at a
time and optimize it to it's best. But this does not mean suddenly it becomes single head model. It's still multi head
multi task. It has a main head that we want it to be the best, other head are becoming auxillary head to provide
denser signal, for exmaple, value model, it will also contain CTR two types of CVR and other heads to help and provide
auxillary or/and denser signals, it's just that we can tolerate it to be not the best, but only the main head is the
best and well calibrated. for example, CTR usually has common helper heads (dwell etc), CVR use CTR and common helper
headds as helper, and value use CTR CVR and common helper heads as helper, etc. Could you find a place to put this
into C1? provide your suggestion first and let me think about it." Then: "No need to update everything, I feel like it
could be a standalone sub section to explain this?" To Claude's question "eCVR. It reads CTR from the CTR model and
both CVRs from the CVR model, and the helper copies are never served. Is that right?": "True". On the task weights:
"If there is a main head, then use metabalance is most straightforward".

**The rule.**

- Focused models in production is C1.6.3.5, part 5 of C1.6.3 The DCNv2 ranker, after Inference and before the
  InterFormer ranker (C1.6.5, after the InterFormer ranker, from 2026-12-27 to 2026-12-29). C1.6.3.1 opens with the
  frame: one model here, three in production. The design answer still presents the one model; part 5 is raised if
  the interviewer asks how production runs the ranker.
- Production often runs three focused models, each multi-task. The CTR model: main head CTR; auxiliary heads long
  dwell and hide. The CVR model: main heads POST_CLICK_CVR and POST_IMPRESSION_CVR, one of each per leg; auxiliary
  heads CTR, long dwell and hide. The value model: main heads the value multiplier, one per leg; auxiliary heads CTR,
  both kinds of CVR, long dwell and hide.
- Main heads are served and calibrated. Auxiliary heads give the shared layers denser signals; they are trained and
  never served, and they may be less accurate.
- The reasons to split: the seesaw, when task weights and then MMoE or PLE still leave a head below its single-task
  model, and the retraining pace (2026-12-29; at first the seesaw alone: no set of task weights makes every head its
  best at once).
- eCVR reads CTR from the CTR model and both kinds of CVR from the CVR model; m comes from the value model. The
  auxiliary copies are never served.
- Task weights: MetaBalance toward each model's main head. A model with several main heads picks one of them at random
  as the target at each step, by P25's rule.
- Elsewhere on the page only the lines that contradict it change: C1.6.3.1 (the one-model paragraph, its follow-up,
  the Source) and C1.6.3.3 part e (production's practice, its Why, its follow-up, the Source).
- It replaces P25's production practice, two models (a rate model with fixed task weights from a grid search, a value
  model with MetaBalance). P25's rule for this design stays: MetaBalance with a served head picked at random as the
  target, then a grid search per kind of head.

**What Claude added or assumed, for the reader to confirm.**

- The topic's place, its title and its question; "auxiliary head" as the page's word, with "helper head" given in the
  Terms.
- The common auxiliary heads named as long dwell and hide, the two this design has (the reader wrote "dwell etc").
- The CVR model's four main heads and the value model's two, one per leg as in the design.
- What changes from one model: three forward passes per ad (about three times the compute; the models can run side by
  side, so the latency grows less), eCVR read from two models with the segment correction learned on their pair, three
  trainings, releases and sets of monitors, and the CTR model retraining on rows minutes old.
- Pros, then cons, as P18 orders them. Pros: each main prediction can be at its best; each model retrains and ships on
  its own; an error is easier to place. Cons: about three times the compute; the models change at different times, so
  a new CTR model changes eCVR; each model trains its own auxiliary heads.
- The example, illustrative: a higher task weight on the value multiplier heads takes their normalized RMSE from 0.80
  to 0.78 and the CTR head's NE from 0.850 to 0.856.
- Three follow-ups: why not single-task models; why not serve the CVR model's CTR head; what to check when a new CTR
  model ships.

**Corrections to the reader's version.** None.

**Applied (2026-12-27).** C1: C1.6.5 (new), the C1.6 intro, C1.6.3.1, C1.6.3.3 part e; Trade-offs across stages
renumbered to C1.6.6; three new link reasons. `tree-moves.md`, `partc-not-in-core.md`. `mock/`: Q01 4.3 and its other
lines on production's models, with `app/data.js` rebuilt.

**Checked.** build.py; check.py with rendering in light and dark (20 figures, 0 JS errors; the same six lint lines and
the same tree note as the last commit); check-constants; the DCNv2 figure and the new topic looked at in screenshots;
Q01's citations; the room's test.

## P38. Long dwell and hide: auxiliary heads; the quality value from real hides and reports

**The reader's words (2026-12-27).** First: "long dewell and hide, let's not make this design too complicated by also
using them. simplify, if it is used somewhere, please remove content for this". While Claude was removing them: "do
not remove qualiyt term"; "quality value is computed from real hides, and reports, but not predictions."; "dwell and
hide heads -> You could talk about it, but don't spend long content as if this is very important"; "nonon please do
not drop the head, the head is auxillary, it shoudl be there, just we don't use it to compute quality value anymore,
those are auxillary head"; and "my core ask is: drop the discuss for using it to determine ad quality value. it is
just auxillary head to leverage those signal to predict main head better".

**The rule.**

- The long-dwell and hide heads stay, as auxiliary heads: their labels help the shared layers, so the main heads
  predict better. They are never served: no calibration, no part of the score reads them, and they do not gate a
  launch. Their losses keep the weight of 99.
- The quality value stays in the total value. It is computed from the ad's real hides and reports, not from
  predictions. The good signals of P20 ("show more" taps and saves) left with this definition.
- The page drops every sentence on the heads feeding the quality value, and the heads get a short mention, not long
  content.
- It revises P20: the page now names the quality value's inputs, and it still gives no formula.

**What Claude added or assumed, for the reader to confirm.**

- Why auxiliary, in C1.2.3: their labels arrive within minutes, on every impression, while a conversion arrives days
  later.
- In serving the forward pass still gives nine predictions; calibration and the blend take the seven served ones, and
  the auction gets four outputs, an eCVR and an m per leg.
- In this design's task weights, MetaBalance picks its target among the seven served heads, and the grid search scores
  the auxiliary heads' fixed scales by the served heads' scores.
- C1.5.4.2's worked example of the weight of 99 moved from the long dwell to the POST_IMPRESSION_CVR heads: with 5% of
  clicks converting, 2.5% on the kept rows against 0.05% in the full log, 50 times too high, which a bucket multiplier
  capped at 0.5 cannot undo.
- C1.7.1's request gains one step: each ad reads its quality value, which the platform computes outside the request.
- The two heads stay in the DCNv2 figure, under the label "auxiliary".

**Corrections to the reader's version.** None.

**Applied (2026-12-27).** C1: C1.2.3 (the quality value, the targets, the Why section on events that no campaign buys,
How many tasks, the Terms, the Source), C1.5.4.2, the C1.6 intro, C1.6.3.1 to C1.6.3.4 (with `viz-C1-6-3-2-arch`), the
C1.7 intro, C1.7.1, C1.7.4, C1.8.2.2, C1.10; one link reason. `partc-not-in-core.md`. `mock/`: Q01's lines on the
quality value and the two heads.

**Checked.** build.py; check.py with rendering in light and dark (20 figures, 0 JS errors; the same six lint lines and
the same tree note as the last commit); check-constants; the DCNv2 figure and the new topic looked at in screenshots;
Q01's citations; the room's test.

## P39. C2 and C3 follow C1's frame and design decisions

**The reader's words (2026-12-27).** "now please update C2 and C3 by referencing C1 go go go, plesae use 2 sub-agents to
do this."

This entry uses the new section letters, and so do the tables of the same day in `tree-moves.md`.

**The rule.** C2 and C3 take C1's frame and every design decision that is not about ads. Each page keeps its own problem,
facts and numbers, names no other page, and is one full answer on its own.

- **The frame (P7 to P16).** The branches run in C1's order. The data challenges are a branch of their own, the
  eligibility rules are the first topic of Rules and models, and Evaluation and Deployment are two branches before the
  summary. The long topics hold numbered parts, 29 on each page.
- **The first ranker (P26)** is DCNv2 with C1's sizes: 300 numbers in, 2 low-rank cross layers of rank 75 beside a deep
  network of 1,024 -> 512 -> 256 -> 128, and 428 numbers out. It reads no list of the user's actions.
- **The upgrade (P1, P28, P29, P34)** is the InterFormer ranker with C1's sizes and names, in place of Wukong. Wukong is
  one row of the table that compares the ranking models. C2's four lists are clicks, watches over 30 seconds, likes with
  shares and rewatches, and skips. C3's are opened, intent, saved and visited.
- **The heads.** C2 serves click, watch>30s and engagement. C3 serves click, save, intent and visit. On both, the hide is an
  auxiliary head: it helps the shared layers, and it is never served (P38).
- **The rows of each head.** The click head is corrected with the downsampling formula. In every other loss a kept row with no
  click counts 1 / w times, so those heads train at the real rate, and no formula has to correct them.
- **The task weights (P25)** come from MetaBalance and then a grid search. The pages do not say what production trains.
- **One model.** MMoE, then PLE, when two heads conflict. One focused model per main prediction when no task weights make every
  head good at once: one sentence, no topic (P37).
- **Calibration (P22)** keeps its first two steps: the training correction, then one bucket layer per served number.
- **The metrics.** Per head: log loss, NE, AUC, AUC per user or per request, and the calibration ratio. nDCG@10 for the final
  score, and Recall@100 for retrieval.
- **No survey (P26).** The table below lists what left.
- **Ten items per request.** C1 shows one ad per request. C2 and C3 show 10 items, so what rests on the rows of a request was
  derived again: the shared features and the lists are logged once per request, a request's rows stay on one side of the
  split, the counters are cut at the request time, and the user tower runs once in training for all the kept rows of a request.

**What stays C1's own,** because it is about ads: the auction, the bids and the budgets; eCVR and its two paths; the value
multiplier, the quality value and the subsidy; step 3 of the calibration chain and value calibration; the topic on
production's focused models.

**One rule for the slot, added by Claude.** C1 passes the real position of the ad slot at serving, because the slot is
reserved before the ranking runs. C2 and C3 rank before any slot is known, so serving gives every candidate slot 1. A served prediction
then means "the rate if this item were shown in slot 1", and all the candidates can be compared. So:

- What reads the level scores each logged row with the slot it had: the fit of the bucket layers, log loss, NE and the
  calibration ratio.
- What reads the order gives every row slot 1, as at serving: AUC, AUC per user or per request, and nDCG@10.
- The served predictions in the log are for slot 1. They check serving (the logged features, scored again, must give the same
  numbers), and they are not compared with the observed rates as they are.

Bucket layers fit on slot-1 predictions would compare a slot-1 prediction with a click rate over slots 1 to 10. With
relative rates of 1.0, 0.6 and 0.2 (illustrative), every multiplier would come out near 0.6. A bucket with too few rows, which keeps
1.0, would then read about 1.7 times too high beside its neighbours.

**The record table.** C2.3.1 and C3.4.1 take the order that C1.3.1 got the same day: the arm, the model versions, the
features, the predictions, then who picked the item.

**Choices on C2, for the reader to confirm.**

1. The slot is a table with one learned number per slot and head, added to the head's raw score.
2. The vector index is IVF_PQ with 8-byte codes: 36 GB, 1 million cells, 10 searched. The plain vectors would take 768 GB.
3. The grid search fixes the click head's scale at 1 and tries three values for each other head: 27 runs.
4. Retrieval's positives are weighted 0.5, 1.0 and 2.0, with at most 100 clicks per user and a half-life of 7 days.
5. A new user's first request fills 100 slots with two-tower 10, content-based 30, popularity 60, and none from the other two.
6. The eligibility rules run inside retrieval's 50ms, in three groups and at two speeds. A private video is a new rule.
7. The 10 videos of a request count the ad slot, as on the old page. If ads are logged elsewhere, 200 million rows a day
   become 180 million.
8. When a user takes two actions on one video, the engagement class is the rarer one.

**Choices on C3, for the reader to confirm.**

1. The save button and the intent buttons sit inside the opened card, and a visit counts only after an opened card. A user who
   went without opening the card gives a missing visit label, not a 0.
2. The 0.3% visit rate is measured on users who allow background location, so 1.2 million visits a day is an upper bound.
3. Every request with a radius gets an exact scan, up to 20,000 places. An ANN index serves only a search with no radius,
   such as a whole country.
4. The places a user hid and the filter the user picked are eligibility rules.
5. The list of visited places is location data, with its own privacy rule.
6. Retrieval counts a click as 0.2 of an intent action, and adds 32 negatives from the same area.
7. The ranker retrains daily.

**Corrections to the old pages.**

| Page | Old | Now |
|---|---|---|
| C2.2.3 | 96% of plays have no engagement | per impression, 99.66%, because the ranker scores impressions |
| C2.5.4.1 | a 5% sample, and then w = 0.093 | one step: w = 0.093 keeps 34 million rows a day |
| C2.7.2 | the MMR example at alpha 0.5; 10 of 50 is about 10 billion subsets | alpha 0.6, which the design runs; 9 of 50, because one slot is the ad's, about 2.5 billion |
| C2.6.5 | the recall ceiling at 60%; pre-ranking ends at 300 | 65%, the recall that this design reaches; it ends at 100, because 300 videos take the ranker about 150ms |
| C2.8.1 | the base-rate log loss 0.0980, at 2% | 0.0227, at the real 0.34% |
| C3.4.2 | every head trains on all impressions | the visit head leaves out the rows with no visit label |
| C3.7.5 | the wide radius is 32 km | 8 km in a big city, by the page's own radius rule |
| C3.7.2.4 | an index is rebuilt at each retrain | the place vectors are computed again; an exact scan needs no index |

**What left the pages, and where the wiki teaches it.**

| Left | Core |
|---|---|
| Wukong as the upgrade: the scaling laws, sparse against dense scaling, its layer | B5.7 |
| Platt scaling, isotonic regression, the reliability diagram | B7.5 |
| the inverse-frequency task weights 2.0, 3.3 and 50.0, and the other weighting methods | B5.4 |
| target attention (DIN) and a transformer over one list, as separate upgrades | B3.4 |
| MIND, ComiRec, ColBERT, TDM, Deep Retrieval, TIGER and COLD | B4.9 |
| the 5% sample of the log | B2.1 |
| a hide as a negative with a larger weight | B2.2 |
| the old network sizes: 6 cross layers at rank 32 on C2, a 512-256-128 deep network on C3 | B5.3 |
| the comparison of the blend with an ads score | B1.2 |

**Applied (2026-12-27).** Every branch of C2 and C3. `partc-not-in-core.md` (C2 from 4 rows to 52, C3 from 29 to 65),
`tree-moves.md`, LEARNING-DESIGN.md section 7, GUIDE.md and CLAUDE.md. Two sub-agents wrote the pages, one each. Claude
then read every box and every explanation, computed the derived numbers again, and made the edits on the slot rule.

**Checked.** build.py; check.py with rendering in light and dark (C2: 7 figures, C3: 8 figures, 0 JS errors); check-constants;
every figure looked at; every cited core module and section title exists; the old pages read against the new ones for
lost content; the room's test. C2 grew from about 24,700 words to 54,300, and C3 from 24,700 to 56,400. The aim was
40,000 to 50,000. C1 has 119,000.

## P40. Training-serving consistency: two ways to get a training value, and one rule for preprocessing

**The reader's words (2026-12-28).** "For C1.5.2.2 Training-serving consistency, there are 4 points, but I feel like
they are overlapping with each other. my simplification is actuallly, try to use one pipeline to compute all features at
log time -> this will gaurantee no two implementation issue, no freshness issue. if need add new feature, then we need to
log timestamp and compute it strictly based on time. then preprocessing difference is that for exsiting feature, just use
waht's logged and computed at log time, if new, then use time stamp to process it carefully. so finaly it's just 2 ways of
mitigation right? think about it". Claude agreed, proposed the version below and asked whether to write it. The reader
said "rewrite commit and push".

**The rule.**

- Skew has one cause: training computes a value a second time. Three of the old topic's four causes were three ways
  that the second computation differs: other code, data of another age, later events.
- Two ways to get the training value. If serving logged it, training reads the raw value that the ranker read and never
  computes it again. If serving did not log it, training takes the value as of the impression's time, from the offline
  store or recomputed from the stored events.
- One rule for preprocessing, the old fourth cause: the log holds raw values, and the ID vocabulary, the scaling
  constants, the bucket boundaries and the missing-value defaults ship with the model.
- The daily check of coverage and distribution stays, because logging does not help when an upstream job breaks later.

**Corrections to the reader's version.**

- Preprocessing is not read from the log, even for an existing feature. The constants can change at every retrain. With a
  daily retrain and a 30-day window, one training set would mix the constants of about 30 models. C1.3.1 already logged
  raw values, so that a retrain can compute new constants.
- "Existing or new" became "logged or not logged". A changed definition has no valid logged value either. Neither has an
  ad that was not shown in the request, and retrieval needs such ads for its negatives.

**What Claude added or assumed, for the reader to confirm.**

- The recompute is cut by the time each event arrived, and its windows use the time the event happened. The old rule of
  C1.4.2 cut by the time the event happened, so it counted a click that the ranker could not have read. The offline store
  keeps the time of each write, so a value read as of the impression carries serving's lag.
- The recompute runs the code that serving runs, and it is checked: the new feature is logged for some days before any
  model reads it, and the two values of those days are compared row by row.
- A feature whose definition changed gets a new version, and it counts as a new feature.
- C1.3.1 said that a field that serving did not log cannot be recovered later, as a label or as a feature. It now says
  that the field is lost as a label, and that a feature can at best be recomputed from old events.
- The follow-ups went from five to four. "Coverage fell from 99% to 60%" moved into Why, and "How do you detect skew after
  a launch?" into the last answer. New: recompute the history of a new feature, or wait until the log holds it. "Why does a
  feature store prevent skew?" became "What is the feature store still for?".

**Applied (2026-12-28).** C1: C1.5.2.2 rewritten; the parts table of C1.5.2; C1.4.2 (the pipeline, part 4 of the box, the
store table, the three sources, the lag, the recompute, the Terms, the Source); two lines of C1.3.1; the link C1.3.1 ->
C1.5.2 is new, and C1.4.2 -> C1.5.2 has a longer reason. `partc-not-in-core.md` (C1 from 140 rows to 142). `mock/`: Q05's
answer 3.2. The entry of 2026-12-20 on the four causes describes the old version. C2 and C3 followed later the same day
(below). Core B2.6 keeps its table of four causes.

**Checked.** The numbers of the topic recomputed (ln 100 = 4.6, log10 100 = 2.0); build.py; check.py with rendering (20
figures, 0 JS errors, the same six lint lines as the last commit); check-constants; the topic, the parts table and the
changed part of C1.4.2 looked at in screenshots, in light and dark and at phone width; Q05's citations; the room's test.
The box went from four rows to two, and the explanations from 776 words to 681.

**Applied to C2 and C3 (2026-12-28).** Claude offered the same change for C2 and C3, and the reader said "yes update and
commit and push". C2.5.2.2 and C3.6.2.2 now have the four parts of C1.5.2.2, with examples about videos and places. What
differs from C1:

- The cut is the time of the request, because all 10 items of a request read their features before any of them is shown.
- C3's list of six causes is gone. The units, the time zone, the cached location and the road map are now examples of the
  three differences. The coarse location of a user without consent is a follow-up: training reads the coarse value from
  the log.
- C3 also says that logging does not correct a wrong value: with a cached location, the logged distance is wrong too.
- C2 keeps its question on what a model version must include, and C3 its question on travel time.
- The explanations are shorter than C1's, because other topics of the same page already teach the log and the constants.

Also changed: C2.4.2 and C3.5.2 (the exception for a value that was not logged, the two times of an event, the offline
store, the event log); two lines of C3.4.1; the parts tables of C2.5.2 and C3.6.2; the new link C3.4.1 -> C3.6.2 and the
reasons of four other links; `partc-not-in-core.md` (C2 from 52 rows to 54, C3 from 65 to 66); and in `mock/` the answers on
skew in Q02 and Q03, and Q04's 2.2 and 3.3. Checked with build.py, check.py with rendering (7 and 8 figures, 0 JS errors, no
new lint lines), check-constants, the room's test, and screenshots in light, in dark and at phone width.

## P41. Calibration in three steps, and the value multiplier takes the same ones

**The reader's words (2026-12-29).** "okok let's switch attention to calibration. I'm gonna simplify step of
calibration. 1. the first step is undo the subsampling/weight for negative sample. No need to derive the equation here.
2. the second step is during live traffic, opt-in traffice: use a logistic calibrator, taking the predicted p from the
model with surface and segment features as input, and label is the real click or conversion, refit every 30min. opt out
traffic, use actual / predicted total click or conversion per segmetn , refit every 1 hour (slower). finally combine the
heads to compute eCVR, eCVR is not calibrated, but computed after the above calibration per head. 3. step 3 watchdog for
calibration drift. for each surface and event, compute predicted / actual. +-10% is ignored and considered as normal,
beyond +-20% is capped. surface is different app platforms, and segment is different conversion type for example, like app
install, web purchase, etc. we wnat to simplfy the calibratoin to this to make things easier. please go ahead an make the
change". Then, on the value multiplier: "value calibration need to be kept", "you just follow the procedue I mentioned
above to discuss the value calibration.", "It should be the same as CVR", "at least a lot similar".

**The rule.**

- Step 1: undo the negative downsampling, or a class weight. The topic names the formula and gives one number. The
  derivation stays in C1.5.4.1.
- Step 2: calibrate each head on live traffic. Opted-in users: one logistic calibrator per head. It reads the predicted
  p, the surface and the segment, its label is the real click or conversion, and it is refit every 30 minutes. Opted-out
  users: actual / predicted per segment, refit every hour.
- Then eCVR is computed from the calibrated heads. It has no calibrator of its own.
- Step 3: a watchdog compares predicted / actual for each surface and event. 10% off is normal, and the correction is
  capped at 20%.
- The value multiplier takes the same steps. There is nothing to undo, and its label is the reported multiplier.
- A surface is an app platform. A segment is a type of conversion, such as an app install or a web purchase.

**What it replaces.** P22's bucket layer (one multiplier per range of the prediction, capped at 0.5 to 2.0), P22's segment
correction on eCVR, and the names of the levels between the steps (network output, model output, final eCVR). P23's
calibration of eCVR, and its value calibration as one last correction. The correction to the mean of the value multiplier
heads (1 / 0.6 = 1.67) stays: it is part of the model (C1.6.3.3, C1.6.3.4), and not a calibration step.

**What Claude read into it or added, for the reader to confirm.**

- "Beyond +-20% is capped": from 10% to 20% the watchdog divides the prediction by the whole ratio. Beyond 20% it divides
  by 1.20, or by 0.80 when the prediction is too low, and a person gets an alert. The alert is Claude's addition.
- "Different app platforms": the page's examples are the iOS app, the Android app and the web.
- An event is a click, or a conversion of one segment. For the value multiplier, the watchdog compares the predicted value
  with the reported value.
- Only final labels count. So a refit every 30 minutes reads clicks that are minutes old, and conversions that are 1 day
  old (day-1 leg) or 7 days old (days 2-7 leg).
- The calibrator of the value multiplier is a linear regression, because the multiplier is not a probability. For
  opted-out users its factor is the reported value / the sum of eCVR x m.
- A new model version gets its own first calibrators, fit before the launch on held-out days. The live refits replace them.
- Why opted-out users get one factor per segment (assumed, as in P22): the platform cannot always link an outcome to its
  impression, so only totals are known.

**Applied (2026-12-29).** C1: C1.5.4.2 rewritten, with its second figure redrawn (one impression through the steps, one
column per head) and the first one unchanged; the lines that rested on the old chain in C1.2.3, C1.3.1, C1.5.1.2, C1.5.2.1,
C1.5.4, C1.6.3.1 to C1.6.3.4, C1.6.4.1 to C1.6.4.3, C1.6.5, C1.7.1, C1.7.3, C1.8.1, C1.8.2.1, C1.8.2.2, C1.9 to C1.9.3 and
C1.10; 14 link reasons of the map. `partc-not-in-core.md`: five rows replaced and four reworded, still 143 for C1. `mock/`:
Q01 (1.1, 2.2, 3.4, 4.1, 4.3, 5.2, 5.3, 5.4 and the core of modeling) and Q05 (4.4 rewritten; 2.2, 6.1, 6.2 and two cores).
Not applied to C2 and C3: they keep a training correction and a bucket layer (P39), until the reader asks.

**Checked.** Every number of the topic recomputed (1.82%, 2.0%, 0.11%, 0.83 and 1.25, $80, $18.75, 21%); a search of C1 and
the mock questions for the old terms; build.py; check.py on every page, and with rendering on C1 (20 figures, 0 JS errors);
check-constants; the topic looked at in screenshots, in light and dark and at phone width; the citations of Q01 and Q05;
the room's test. The topic went from about 5,100 words to 2,600.
