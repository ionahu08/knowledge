# A7 Evaluation: offline and online

Every model in the funnel is scored on logged data before users see it, and that score can mislead. This section explains how a model is measured offline and why an offline gain can still fail with real users. It also explains how an A/B test decides what ships.

**How this section fits.** A1 named the training signals and the business goals. It showed that offline evaluation checks the labels, and only an A/B test checks the goals (See A1.3.4). A2 showed how logged data is biased, how it drifts, and how to split it without leakage (See A2.4, A2.5 and A2.6). A4 to A6 built the three stages (See A4, A5 and A6). Each stage reported its own numbers: recall for retrieval, AUC and nDCG for ranking, and diversity for re-ranking. This section answers one question: how do you know a new model is better, offline before launch and online with real users? Modules A7.1 to A7.7 cover offline evaluation. They explain why it can mislead and what the eval set can never contain. Then they cover the ranking, classification and calibration metrics, and the metric menu per stage. Last come the checks that make an offline number trustworthy. Modules A7.8 to A7.10 cover the online A/B test: its design, its validity checks, and the decision. Module A7.11 collects every reason an offline gain can vanish online into one checklist. A8 uses these results to release a model and to take it back (See A8.4). B2 holds the statistics that the A/B test needs (See B2).

## A7.1 Why offline good does not mean online good

A model is trained and scored on old data before any user sees it. This module asks why a good score there does not guarantee good results with real users. It opens the section, because every later module deals with one part of that gap. Topic A7.1.1 defines three settings: offline, online and production. Topic A7.1.2 sets the offline problem next to the online one, and sorts the gaps between them into three groups. Topics A7.1.3 and A7.1.4 list the reasons, and what offline evaluation can still answer. The full checklist, with a detector and a fix for each reason, comes at the end of the section (See A7.11.2).

**Builds on:** bias in logged data (See A2.4), drift (See A2.5), and splitting without leakage (See A2.6).

### A7.1.1 Offline, online, production: the terms

**The question.** What do "offline", "online" and "production data" mean in evaluation? The two words say whether a real user experiences the model while the rows are written. They say nothing about where the data came from. This topic follows one row through both roles, and shows what each kind of evaluation can answer.

> EXAMPLE: One impression row, followed for one week. An impression is one video shown to one user.
>
> | When | What happens to the row | Who chose the video | Kind of data |
> |---|---|---|---|
> | Monday 10:02 | the current model picks video V7 for user U1. U1 clicks, and the logging pipeline writes the row | the current model | online for the current model: a real user saw its choice |
> | Monday night | the warehouse stores the row | the current model | offline from now on |
> | Thursday | an evaluation job scores a new model on the row. The new model serves nobody | still the current model | used in an offline evaluation of the new model |

The row moves through six steps, and each step has one actor:

1. **The serving system** runs the current model for U1's request. The model picks V7, and the feed shows it.
2. **The logging pipeline** writes one row when U1 clicks: user, video, slot, time and the click label. A real user experienced the current model's choice while the row was written. So for the current model this is online data.
3. **The warehouse** stores the row. From then on, any job that reads it replays the past.
4. **The evaluation job** scores the new model on the row. The new model serves nobody, so no user is affected, and the job can run again on the same rows. This is offline evaluation.
5. **The new model** might have picked video V9 for U1 instead. The current model never showed V9 to U1, so the log has no row for that pair. The new model's pick has no label, and the test counts it as a miss. This is the missing-label problem (See A7.2.2).
6. **An A/B test** runs the new model on a share of live requests instead. Users see its picks, and the logging pipeline writes rows for them. So every pick of the new model gets a real label, and the missing-label problem does not arise.

<figure class="viz" id="viz-A7-1-1-one-row">
<svg viewBox="0 0 720 236" role="img" aria-label="One row is online data while the current model serves the user and offline data once it is stored and replayed. In an A/B test the new model serves users, so its own picks get rows.">
<defs><marker id="arr-A7-1-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g font-size="14" font-weight="700"><text x="4" y="22" fill="var(--c1)">Online for the current model</text><text x="380" y="22" fill="var(--ink)">Offline from here on</text><text x="4" y="150" fill="var(--c2)">An A/B test: online for the new model</text></g>
<g stroke="var(--line)" fill="var(--soft)"><rect x="4" y="34" width="160" height="72" rx="8"/><rect x="192" y="34" width="160" height="72" rx="8"/><rect x="380" y="34" width="150" height="72" rx="8"/><rect x="558" y="34" width="158" height="72" rx="8"/></g>
<g stroke="var(--c2)" fill="var(--c2)" fill-opacity="0.08"><rect x="4" y="162" width="230" height="60" rx="8"/><rect x="262" y="162" width="220" height="60" rx="8"/><rect x="510" y="162" width="206" height="60" rx="8"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="84" y="58">the current model</text><text x="84" y="76">picks V7 for U1;</text><text x="84" y="94">the feed shows it</text>
<text x="272" y="58">U1 clicks;</text><text x="272" y="76">the logging pipeline</text><text x="272" y="94">writes the row</text>
<text x="455" y="67">the warehouse</text><text x="455" y="85">stores the row</text>
<text x="637" y="58">an evaluation job</text><text x="637" y="76">scores the new model;</text><text x="637" y="94">it serves nobody</text>
<text x="119" y="187">the new model serves</text><text x="119" y="205">a share of live requests</text>
<text x="372" y="187">users see its picks</text><text x="372" y="205">and react to them</text>
<text x="613" y="187">rows are written</text><text x="613" y="205">for its own picks</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A7-1-1)"><path d="M166 70 H188"/><path d="M354 70 H376"/><path d="M532 70 H554"/><path d="M236 192 H258"/><path d="M484 192 H506"/></g>
</svg>
<figcaption>Top: the same row is online data for the model that chose V7, and offline data once it is stored and replayed. Bottom: in an A/B test the new model chooses, so its own picks get rows and labels.</figcaption>
</figure>

Both kinds of evaluation read production data: rows that the real system wrote for real users. Public benchmarks, such as MovieLens and Criteo, are not production data. Neither is the output of a simulator.

| | Offline evaluation | Online evaluation (an A/B test) |
|---|---|---|
| The new model serves | nobody; recorded rows are replayed | a share of live traffic |
| The rows were written by | the previous model | the new model |
| Users affected | none | the users in the test |
| Repeatable | yes: rerun on the same rows | no: weeks of traffic, and one run |
| Missing labels | yes: the new model's different picks have no row | no: every pick gets a row |
| Answers | is the model obviously broken? (See A7.1.4) | is the model better? |

**Three uses of the same two words.** "Online" and "offline" also describe training and feature computation. The meanings differ by area:

| Area | Online means | Offline means |
|---|---|---|
| Evaluation | the new model serves live traffic in an A/B test | the new model is scored on recorded rows |
| Feature computation | computed in the live request path while the user waits, such as a real-time counter | computed ahead of the request, such as by a nightly batch job |
| Training | a batch retrain every 6-12 hours on the latest logs, with clicks as the only label. No request waits on it | a weekly retrain on a full window, after about a day's wait for complete labels |

So for evaluation and feature computation, online means in the live request path with a user waiting. Training is the exception. Online training here is a frequent batch job, and serving always uses the most recently trained model. Updating the model on every event is a different design, and this system does not use it (See A8.5.2).

> FIXED: An earlier version said one rule covers all three areas: online means in the live request path with a user waiting. That rule does not hold for training. Online training in this system is a batch retrain every 6-12 hours, and no request waits on it.

**The rule.** Offline and online say whether a real user experiences the model while the rows are written. So ask one question of any evaluation: who chose what the user saw in these rows? Offline, the previous model chose. Online, the new model chose.

**What goes wrong.** Each misreading of the words leads to a wrong action.

1. **"Offline means not production data."** A team then expects fresher or larger logs to close the gap. The rows are already production data. Their problem is that the previous model chose them, and more rows from that model have the same problem (See A7.2.2).
2. **"Online training updates the model on every click."** A team then expects a click to change the next request's scores, or budgets training time inside the request. Neither is true here, because training is a batch job that no request waits on.
3. **"A benchmark score is an offline evaluation of this system."** No row in MovieLens came from this system's users or this system's choices. So its number is not an evaluation of this system.

> KEY: The same row is online while it is written and offline once it is stored in the warehouse. Offline rows were chosen by the previous model, so a new model's different picks have no label. Online rows are chosen by the new model, so every pick gets one.

#### Check yourself

1. A row is written on Monday while the current model serves user U1. On Thursday an evaluation job scores a new model on it. Walk through it. Is the row production data? Which kind of evaluation is this? What happens to a video that the new model would pick and the old model never showed U1?
2. An online store runs four jobs. (1) A nightly job counts each product's purchases over 30 days. (2) A counter of the user's clicks in this session is updated during the request. (3) A model is retrained every 8 hours on the latest logs. (4) A new model is scored on last month's logs. For each one, say online or offline, and in which of the three senses.
3. A teammate says: "Our offline test uses real production logs, so it measures what users will get." Which part is right, and which part is wrong?

<details><summary>Answers</summary>

1. Yes, it is production data, because the real system wrote it for a real user. This is offline evaluation, because the new model serves nobody and the row is replayed. The video has no row for U1, so the test has no label for it and counts it as a miss.
2. (1) Offline feature computation: a batch job, ahead of any request. (2) Online feature computation: it runs in the request path while the user waits. (3) Online training in the sense used here: a frequent batch retrain that no request waits on. (4) Offline evaluation: the new model serves nobody.
3. The logs are production data, so that part is right. But the previous model chose every row. So the test scores the new model on users' reactions to the old model's choices, and the new model's different picks have no label. Only an A/B test, where the new model chooses, measures what users will get.

</details>

*Source: core A7.1 (Terminology: Offline, Online, Production); core A8.5 (Feedback Delay & Online Training; Online vs Offline Retraining Compared); qa Q103; review R01 #2.*

### A7.1.2 Two different problems


**The question.** How does the problem training solves differ from the one production faces? Why doesn't 0.93 AUC offline guarantee a CTR gain online?

AUC is the chance that the model scores a random clicked video above a random unclicked one. A random model gets 0.5.

> EXAMPLE: The same model, seen in two settings.
>
> | | Offline problem (what training solves) | Online problem (what production faces) | Reason it can fail |
> |---|---|---|---|
> | Given | 100M+ historical interactions | a real user and a live request | - |
> | Find | a model that predicts engagement on a held-out test set | the top 10 videos, served in 200-300ms | - |
> | **A. The offline test measures the wrong thing** | | | See A7.2.2 |
> | Which videos have labels | only the videos the old model showed | any video the new model picks | missing labels (selection bias) |
> | Position | hidden in the labels: the old top slots' clicks count as if the video earned them; the test treats every slot the same | strong position bias: slot 1 gets about 5 times the clicks of slot 10 | position bias |
> | Measured by | only the labels (click, watch>30s, engagement), scored with AUC, Precision@10, nDCG@10 | the same labels live, **plus the business goals: retention, DAU** | label is not the goal: offline never sees the goals |
> | **B. The world changes after the model ships** | | | See A2.4.2 |
> | Data over time | frozen log | today's choices become tomorrow's training data | feedback loop |
> | User preferences | assumed stable | change: action fans want educational videos when school starts | concept drift |
> | Feature values | the old mix of creators | new creators with different features | feature drift |
> | Positive rate | the rate in the training window | can change | base-rate drift |
> | Labels | already arrived | delayed: watch time takes 5-30 minutes | label delay |
> | **C. The training data was not like serving** | | | See A2.6.3 |
> | Which features exist | can include future data, such as a "trending score" from future clicks | only past data exists | feature leakage |
> | Which users | mostly urban users aged 20-30 | also rural users aged 50+ | sample vs population |
> | How a feature is computed | one pipeline, such as a nightly batch job | another pipeline, such as a real-time counter | training-serving skew |

<figure class="viz" id="viz-A7-1-2-two-problems">
<svg viewBox="0 0 720 262" role="img" aria-label="Offline problem: train and score on a log written by the old model. Online problem: the new model chooses, the user reacts, and the reactions become the next log">
<defs><marker id="arr-1-4-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker><marker id="arr-1-4-1b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>
<text x="4" y="20" font-size="14" font-weight="700" fill="var(--ink)">Offline problem: train and test on a recorded log</text>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="4" y="32" width="160" height="64" rx="8"/><rect x="192" y="32" width="140" height="64" rx="8"/><rect x="360" y="32" width="160" height="64" rx="8"/><rect x="548" y="32" width="168" height="64" rx="8"/>
<rect x="4" y="156" width="160" height="64" rx="8"/><rect x="192" y="156" width="140" height="64" rx="8"/><rect x="360" y="156" width="160" height="64" rx="8"/><rect x="548" y="156" width="168" height="64" rx="8"/>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="84" y="52">log of 100M+ past</text><text x="84" y="70">interactions, chosen</text><text x="84" y="88">by the old model</text>
<text x="262" y="52">train the new</text><text x="262" y="70">model on part</text><text x="262" y="88">of the log</text>
<text x="440" y="52">score it on the</text><text x="440" y="70">held-out part;</text><text x="440" y="88">no user sees it</text>
<text x="632" y="60">AUC, Precision@10,</text><text x="632" y="80">nDCG@10</text>
<text x="84" y="184">a real user</text><text x="84" y="202">sends a request</text>
<text x="262" y="176">the new model</text><text x="262" y="194">picks the top 10</text><text x="262" y="212">in 200-300ms</text>
<text x="440" y="176">the user reacts:</text><text x="440" y="194">click, watch,</text><text x="440" y="212">come back or not</text>
<text x="632" y="184">CTR, watch time,</text><text x="632" y="202">retention</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-1-4-1)"><path d="M166 64 H188"/><path d="M334 64 H356"/><path d="M522 64 H544"/><path d="M166 188 H188"/><path d="M334 188 H356"/><path d="M522 188 H544"/></g>
<path d="M440 156 C440 126, 84 126, 84 100" stroke="var(--c2)" stroke-width="2" fill="none" stroke-dasharray="6 4" marker-end="url(#arr-1-4-1b)"/>
<text x="300" y="118" font-size="13" fill="var(--c2)">reactions are written into the next log</text>
<text x="4" y="248" font-size="14" font-weight="700" fill="var(--ink)">Online problem: serve real users, who react to the new model</text>
</svg>
<figcaption>Top: offline, the new model is trained and scored on a log that the old model wrote. Bottom: online, users react to the new model's choices, and the dashed arrow marks the step that offline evaluation never tests.</figcaption>
</figure>

**Follow one model**

- The trainer fits the new model on a log of past impressions and scores it on a held-out part: say 0.93 AUC. The previous model chose every impression in that log.
- In production, the new model chooses what users see. Users now react to choices the log never had.
- Their reactions become the next log. Production creates data. Offline evaluation only replays it.

**The gaps fall into three groups.** The offline test measures the wrong thing (See A7.2.2). The world changes after the model ships (See A2.4.2). The training data was not like serving (See A2.6.3). A7.1.3 lists every reason in one table, with where each one is taught.

**So** an offline score is not an online result. The online effect is measured with an A/B test: users are split at random, the control group keeps the current model, the treatment group gets the new one, and real CTR, watch time and retention are compared, usually over 1-2 weeks (See A7.8).

#### Check yourself

1. A new model scores 0.93 AUC offline, against 0.91 for the current one. What did the offline number measure, and name three gaps between that test and production.
2. Who chose the impressions in the offline test log, and why does that matter for a new model?

<details><summary>Answers</summary>

1. How well the model predicts clicks on a held-out log that the previous model chose. Gaps: feedback loops against frozen data, position bias that the offline problem leaves out, delayed labels against complete ones. Selection bias and concept drift are two more.
2. The previous model chose every impression. So the log only shows how users reacted to the old model's choices. A new model that chooses differently is scored on reactions to videos it would not have shown.

</details>

*Source: core A7.1 (Offline Problem != Online Problem); core A7.1 (Terminology: Offline, Online, Production); core A7.8 (Why Online Testing is Required; Experiment Design); core A9.3 (Lesson 1: Offline Metrics Don't Guarantee Online Success); qa Q8, Q115.*

### A7.1.3 The reasons for the gap

**The question.** Which reasons make a good offline score fail online, and where is each one taught?

The reasons are taught where their cause lives. The training data and the world after shipping belong to data and labels, so groups B and C are taught in A2. The offline test itself belongs to evaluation, so group A is taught next, in A7.2. This table puts all of them on one page.

| Group | Reason | What happens | Example | Taught in |
|---|---|---|---|---|
| **A. The offline test measures the wrong thing** | Missing labels (selection bias) | only videos the old model showed have labels, so a new model's different picks count as misses | a model that copies the old one scores best offline | See A7.2.2 |
| | Position ignored | the logged clicks came from the old model's slots, and the test treats every slot the same | slot 1 gets about 5 times the clicks of slot 10 for the same video and user | See A2.4.1 |
| | Label is not the goal | offline scores the labels; the goals (DAU, retention) are checked only online | Treatment C: engagement +18.8%, DAU -0.5% | See A1.3.4 |
| | Global AUC instead of per-user AUC | global AUC compares rows of different users, so a model that learns only which users click more raises it; serving sorts one user's candidates at a time | a model that scores every row with its user's click rate: global AUC 0.67, per-user AUC 0.50 | See A7.4.4 |
| **B. The world changes after the model ships** | Feedback loop | the model's picks become its next training data | offline AUC rises at every retrain while coverage falls | See A2.4.2 |
| | Concept drift | the same inputs now predict a different outcome | action fans want educational videos when school starts | See A2.4.2 |
| | Feature drift (input drift) | the inputs move away from the training window | a new mix of creators with different features | See A2.4.2 |
| | Base-rate drift | the positive rate changes; the order can stay right while the probabilities become wrong | clicks fall from 8.5% to 6% | See A2.4.2 |
| | Label delay | the label arrives after the model has served | watch time takes 5-30 minutes, engagement an hour or more | See A2.1.4 |
| **C. The training data was not like serving** | Feature leakage | a feature uses data from after the row's time | AUC 0.92 offline, 0.65 in production | See A2.6.3 |
| | Survivorship bias | training holds only videos that passed moderation and got views; production also serves new, unvetted ones | new videos score worse than the offline number suggests | this row only. No separate detector exists, so report new videos as their own segment. New videos reach users through content-based retrieval and exploration until they have clicks (See A4.8.3) |
| | Sample vs population | the test set is dominated by one user group | mostly urban users aged 20-30, but production also serves rural users aged 50+ | See A2.6.3 |
| | Training-serving skew | the same feature is computed by two pipelines | a nightly batch job in training, a real-time counter at serving | See A2.6.3 |

**How to read it.**
- **The group tells you where to look for the fix.**
  - **Group A** needs an A/B test for most of its reasons, because no offline number can see them. One exception: global AUC vs per-user AUC is found offline, by reporting both.
  - **Group B** needs monitoring, then the fix for each kind. Concept and feature drift: retrain on recent data. Base-rate drift: recalibrate. Label delay: wait for complete labels. The feedback loop: exploration and coverage; retraining alone can make it worse, because each retrain learns more from the model's own picks.
  - **Group C** needs a change to the training data, because retraining on the same data repeats the mismatch. Skew and leakage are pipeline bugs, so fix the pipeline. Sample vs population is not a bug: the rows are computed correctly but cover different users, so report and fix by segment (See A7.11.2).
- **Detect and fix per reason** are in the checklist of A7.11.2, at the end of this section. That table is the diagnostic version of this one.
- **Two more groups start outside the model:** the rest of the system can absorb the gain, or the A/B test cannot see it (See A7.11.3).

**The rule.** When a model is better offline and not online, first name the group, then check the reasons in it. Each group points to a different fix, so a wrong group gives a fix that changes nothing.

#### Check yourself

1. A model gains offline and is flat online. Feature histograms match the training window, and logged serving features match the training values. Which groups and reasons are left?
2. A team retrains every day to fix a gap. For which reasons in the table does that help, and for which does it change nothing?

<details><summary>Answers</summary>

1. Group A (missing labels, position ignored, label is not the goal, global AUC instead of per-user AUC), the feedback loop, concept drift, base-rate drift and label delay. Feature drift is ruled out by the histograms. Training-serving skew is ruled out by the logged features. Leakage needs its own check: a feature can match at serving and still read the future in the training rows.
2. It helps concept drift, feature drift and, partly, base-rate drift (recalibration alone also fixes that). It changes nothing for group C, because the new model learns from the same mismatched or leaked data. It also changes nothing for group A, because the offline test still measures the wrong thing. For the feedback loop it can make things worse, because each retrain learns more from the model's own picks.

</details>

*Source: core A7.11 (Why Offline Gains Fail Online: The Full List; Two More Reasons Offline Gains Vanish Online); core A7.1 (Offline Problem != Online Problem); core A2.5 (Drift: Kinds and Detection); review R02 #30, #31, #36.*

### A7.1.4 What offline can answer, and what is central

**The question.** An offline score cannot say whether a new model is better. So what is offline evaluation for? And which of its many concepts carry the decisions?

Offline evaluation answers one question: is this model obviously broken? An A/B test answers a different one: is this model better? The example shows both questions on four models.

> EXAMPLE: A team has four candidate models. The numbers are illustrative. Three metrics appear here, each defined in its own topic. ROC-AUC is the chance that a model scores a random clicked row above a random unclicked one; a random model gets 0.5 (See A7.4.2). Recall@100 by segment is the share of each user group's relevant videos that retrieval returns (See A7.3.2). nDCG@10 is a score from 0 to 1, higher when the relevant videos sit near the top of the 10 (See A7.3.5).
>
> | Model | Offline result | What it shows |
> |---|---|---|
> | 1 | ROC-AUC 0.35 | below a random model's 0.5, which usually means a bug: flipping the sign of the scores gives 0.65 |
> | 2 | Recall@100 of 90% / 66% / 10% for warm / regular / new users | 65.2% overall looks normal, but new users get 10%: the cold-start path is broken |
> | A | nDCG@10 0.75 | no sign of breakage |
> | B | nDCG@10 0.68 | no sign of breakage |

The four models go through two checks in order:

1. **The training team** produces the four candidates.
2. **The offline evaluation job** scores each one on the held-out log. It costs compute only, and no user sees any of the models.
3. **The job rejects model 1.** ROC-AUC below 0.5 usually means inverted labels, a flipped sign or swapped columns (See A7.4.2).
4. **The job rejects model 2.** Its overall recall hides a segment that is broken (See A7.3.2).
5. **Models A and B pass.** A scores higher, 0.75 against 0.68. The job cannot say which one is better, because the log has labels only for the videos the old model showed. A copies the old order, so its picks match those labels (See A7.2.2).
6. **An A/B test** serves A and B to real users for 1-2 weeks. A changes CTR by -2%, and B by +3%. So B ships.

<figure class="viz" id="viz-A7-1-4-filter">
<svg viewBox="0 0 720 220" role="img" aria-label="Four candidate models pass through offline evaluation, which rejects the broken ones, then through an A/B test, which decides which one is better">
<defs><marker id="arr-A7-1-4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--line)" fill="var(--soft)"><rect x="4" y="30" width="120" height="80" rx="8"/><rect x="560" y="30" width="156" height="80" rx="8"/></g>
<rect x="156" y="22" width="180" height="96" rx="8" fill="var(--c1)" fill-opacity="0.10" stroke="var(--c1)"/>
<rect x="368" y="22" width="160" height="96" rx="8" fill="var(--c2)" fill-opacity="0.10" stroke="var(--c2)"/>
<rect x="156" y="158" width="180" height="56" rx="8" fill="none" stroke="var(--mute)" stroke-dasharray="5 4"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="64" y="56">4 candidate</text><text x="64" y="74">models:</text><text x="64" y="92">1, 2, A, B</text>
<text x="246" y="44" font-weight="700">offline evaluation</text><text x="246" y="66">is it obviously broken?</text><text x="246" y="86">no user sees it;</text><text x="246" y="104">reruns are free</text>
<text x="448" y="44" font-weight="700">A/B test</text><text x="448" y="66">is it better?</text><text x="448" y="86">real users see it;</text><text x="448" y="104">it runs 1-2 weeks</text>
<text x="638" y="56">A: CTR -2%</text><text x="638" y="74">B: CTR +3%</text><text x="638" y="96" font-weight="700" fill="var(--c2)">ship B</text>
<text x="246" y="182">rejected: 1 (ROC-AUC 0.35)</text><text x="246" y="200">and 2 (new users 10%)</text>
<text x="352" y="60" fill="var(--mute)">A, B</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A7-1-4)"><path d="M126 70 H152"/><path d="M338 70 H364"/><path d="M530 70 H556"/><path d="M246 120 V154"/></g>
</svg>
<figcaption>Offline evaluation removes the models that are obviously broken. It cannot rank A against B, so the A/B test decides between them.</figcaption>
</figure>

**Why two checks.** An A/B test is slow and has a cost. It takes 1-2 weeks, and users in a worse arm get a worse feed for that time. Offline evaluation is cheap and repeatable. So every candidate goes through the offline filter first, and only the survivors use A/B traffic.

**The rule.** Offline evaluation answers "is this model obviously broken?". An A/B test answers "is this model better?". A higher offline metric does not turn the first question into the second. In the example, A's 0.75 beats B's 0.68 offline, and A is the worse model online.

**What goes wrong.** A team that ships on the offline gain alone ships model A, and CTR falls by 2%. A team can also read a statistically significant offline difference as strong evidence. On 100,000 users, a difference of 0.004 in mean nDCG@10 gives p < 0.001. The p-value only rules out random noise. The offline risk is the missing-label bias, and no interval measures a bias (See A7.7.2).

**What is central.** Offline evaluation has many concepts. They are ranked here by how much of the system's behaviour each one explains. Central concepts carry decisions. Supporting concepts refine a decision already framed. Peripheral concepts are names for things already understood from a central one.

| Tier | Concept | What it is, and why it matters | Taught in |
|---|---|---|---|
| Central | Recall@K, Precision@K, nDCG@K | the list metrics of retrieval and ranking. What each measures and what each cannot see | See A7.3 |
| Central | AUC with log loss | AUC reads only the order of the scores; log loss also reads their values. The pair gates a launch | See A7.4.2, A7.5.2 |
| Central | ROC-AUC vs PR-AUC | two areas under curves swept over every cutoff. With rare positives one model reads 0.891 and 0.261 | See A7.4.2 |
| Central | The missing-label problem | the log has labels only for what the old model showed. It is the ceiling under every other offline number | See A7.2.2 |
| Central | Position bias | slot 1 gets about 5 times the clicks of slot 10 for the same video and user. It is the largest single distortion in click logs | See A2.4.1 |
| Central | Temporal split | train on earlier days, test on later ones. A random split leaks the future: AUC 0.92 offline, 0.65 in production | See A2.6.1 |
| Central | Calibration | whether a predicted 0.10 means a 10% click rate. No rank metric can see it, and the blend and every threshold need it | See A7.5.1 |
| Supporting | Graded relevance and gain conventions | labels with grades 0 to 3, and how a grade becomes a gain in nDCG | See A7.3.5 |
| Supporting | Popularity baseline and catalog coverage | the signs that a metric rewards agreement with the log | See A7.7.1 |
| Supporting | Feature leakage past a correct row split | a feature built from data after the row's time, even when the rows are split by date | See A2.6.3 |
| Supporting | Debugging a metric that moved | finding the eval-set change behind a moved number | See A7.7.3 |
| Supporting | Platt scaling and isotonic regression | two ways to fit a calibration mapping | See A7.5.3 |
| Peripheral | Reliability diagram, ECE | a picture of calibration, and a one-number summary of that picture | from calibration |
| Peripheral | Brier score | the other proper scoring rule, with a gentler penalty. A proper scoring rule is lowest only at the true probability | from log loss |
| Peripheral | RIG | log loss rescaled against a model that predicts the base rate. A 2014 Facebook ads paper calls the ratio normalized entropy (NE), and RIG = 1 - NE | from log loss |
| Peripheral | MRR, Hit Rate@K | single-answer metrics. When each user has one held-out answer, they become the metrics above | from Recall@K |
| Peripheral | AP vs trapezoidal PR-AUC | two estimators of one area | from PR-AUC |
| Peripheral | Bootstrap and paired intervals | barely matter offline, where the error is bias. They matter a great deal online (See B2.1) | from the missing-label problem |

Nothing peripheral is useless. Each peripheral concept follows from a central one, so learn it from there.

> KEY: Offline evaluation filters out broken models cheaply. Only an A/B test says which surviving model is better. Raising an offline metric does not change which question it answers.

#### Check yourself

1. Walk through why model 1's ROC-AUC of 0.35 settles that model 1 is broken, while A's 0.75 against B's 0.68 does not settle which model is better.
2. A job site has six candidate rankers and time for one two-week A/B test. What does it do offline, and what does the A/B test decide?
3. Name the central concept that each of these comes from: Hit Rate@K, Brier score, RIG.

<details><summary>Answers</summary>

1. A random model scores 0.5, so 0.35 means the model orders clicks below non-clicks more often than chance. That usually comes from a bug such as inverted labels, and it needs no comparison with any other model. The gap between 0.75 and 0.68 is different. The log has labels only for what the old model showed, so a model that copies the old order scores higher whatever its quality. Online, A changed CTR by -2% and B by +3%.
2. It scores all six on the held-out log and drops the obviously broken ones: an AUC below 0.5, a broken segment, a calibration regression. It then sends one or two survivors to the A/B test. The A/B test decides which one is better for real users, because only there does each model choose what users see.
3. Hit Rate@K comes from Recall@K: with one held-out answer per user they are the same number. Brier score comes from log loss: both are proper scoring rules. RIG also comes from log loss: it is log loss rescaled against the base-rate model.

</details>

*Source: core A7.1 (Why Offline Evaluation Exists, and Its Limit; What Is Central and What Is Peripheral; Why A/B Testing); core A7.2 (Remedies, cheapest first); core A7.3 (Core Metrics: Recall@K); core A7.4 (ROC-AUC below 0.5); qa Q115, Q117, Q125; review R01 #21; weakness 06 (offline significance addresses the wrong risk).*

#### What to remember

- Offline and online say whether a real user experiences the model while the rows are written. Both use production data, and the same row is online while it is written and offline once it is stored.
- For evaluation and feature computation, online means in the live request path with a user waiting. Online training here is a batch retrain every 6-12 hours, and no request waits on it.
- Offline: predict the labels on a held-out log (AUC, Precision@10, nDCG@10). Online: serve 10 videos in 200-300ms to real users (CTR, watch time, retention). Only an A/B test measures the online effect.
- The previous model chose every impression in the offline log. So a new model is scored on users' reactions to the old model's choices.
- Production creates data, and offline evaluation only replays it. Users' reactions to the new model become the next log.
- The gaps fall into three groups. A: the offline test measures the wrong thing (missing labels, position, labels that are not the goal). B: the world changes after the model ships (feedback loop, concept drift, feature drift, base-rate drift, label delay). C: the training data was not like serving (feature leakage, sample vs population, training-serving skew).
- Offline evaluation answers "is the model obviously broken?", such as ROC-AUC 0.35 or new-user recall 10%. Only an A/B test answers "is it better?": nDCG@10 0.75 against 0.68 offline became CTR -2% against +3% online.
- Central offline concepts: Recall@K, Precision@K and nDCG@K; AUC with log loss; ROC-AUC vs PR-AUC; the missing-label problem; position bias; the temporal split; calibration. Peripheral ones, such as ECE, RIG and MRR, follow from a central one.

## A7.2 The offline eval set and missing labels

Every offline metric is computed on a logged eval set. This module asks what goes into that set, what it can never contain, and what corrects for it. It comes after A7.1, because the first group of gaps there starts in the eval set: the offline test measures the wrong thing. Topic A7.2.1 covers three decisions made before any metric: what counts as relevant, which users, and exact or approximate scoring. Topic A7.2.2 shows the main limit. The log holds labels only for the videos the old model showed. Its clicks also carry the effect of each slot, and its labels are not the business goal. Topic A7.2.3 covers the remedies and where each one stops: accept the limit, weight rows with IPW, or pay for exploration traffic.

### A7.2.1 Three decisions before any metric

**The question.** Someone builds the eval set before any metric is computed. Which of their choices change the number while the model stays the same, and by how much?

Three decisions do: what counts as relevant, which users and rows go in, and whether candidates are scored exactly or with the shipped index. Each one changes the number with no change to the model.

> EXAMPLE: One user, U1, in the test window. U1 clicked 5 videos. 3 of those were watched for more than 30 seconds, and 1 was watched to completion and liked. U1 shared nothing. The labels form a ladder, from loosest to strictest: click, watch>30s, watch to completion, like, share.
>
> | Label that counts as relevant | U1's relevant videos (R) | Highest possible Precision@10 = min(R, 10) / 10 |
> |---|---|---|
> | click | 5 | 0.5 |
> | watch>30s | 3 | 0.3 |
> | watch to completion | 1 | 0.1 |
> | like | 1 | 0.1 |
> | share | 0 | none: U1 has no relevant video |

**Decision 1: what counts as relevant.** The eval-set builder picks one rung of the ladder, in four steps:

1. **The builder** chooses the label. A stricter rung means fewer relevant videos per user.
2. **The metric job** counts R for each user: 5 relevant videos for U1 under click, 3 under watch>30s.
3. **The cap on Precision@10 falls with R.** Precision@10 is the share of the 10 shown videos that are relevant. U1 can have at most min(R, 10) relevant videos among the 10. So the cap is 0.5 under click and 0.3 under watch>30s, with the same model (See A7.3.4).
4. **Each user's number becomes noisier.** With R = 1, U1's recall can only be 0% or 100%. With R = 5, it can take six values, from 0% to 100% in steps of 20%. So a stricter label needs more users before the average settles.

The label must also match the A/B test. Suppose the A/B test's primary metric counts watch>30s, and the offline set counts clicks. A clickbait video that users click and leave after 6 seconds is then relevant offline and worthless online. The two numbers then disagree permanently, even when both are computed correctly.

**Decision 2: which users and which rows.** Under the share label, U1 has no relevant video. Recall is 0 / 0, and so is nDCG, so neither is defined. Such users are usually dropped. Record how many, because the rule changes the number:

| Rule for users with no relevant video | 1,000 users, 300 with none, mean nDCG 0.70 on the other 700 |
|---|---|
| drop them, and report the count | 0.70 |
| score them 0 | 0.70 x 0.7 = 0.49 |

The model is the same in both rows. A stricter label creates more users with no relevant video. So under "score them 0", nDCG falls with no change to the model (See A7.7.3).

Which rows enter the set also changes the number. Three rules apply:

1. **Sample whole users, not single rows.** Illustrative: 100 heavy users with 200 rows each give 20,000 rows, and 900 light users with 10 rows each give 9,000. Heavy users are 10% of the users and 20,000 / 29,000 = 69% of the rows. Heavy users tend to be warm users, whose recall is the highest segment: 75% against 45% for new users. So a set scored row by row overstates the average user's feed. Average per user, and state the unit.
2. **Stratify by segment.** New users are about 10% of traffic, so a random sample gives them few rows and a noisy number. Draw a fixed number of users per segment. Report each segment, then weight the segments back to their traffic shares. The weighting matters: 75 / 65 / 45 averages to 61.7% plain and 65% traffic-weighted (See A7.3.2).
3. **Clean the labels, but keep the served population.** Removing duplicate rows and bot clicks is correct, because a bot's click is not a preference. A filter that the A/B metric does not apply removes traffic the model will still serve. So apply a filter only when the online metric applies it too, and record how many rows it removed.

**Decision 3: exact or approximate scoring.** Production retrieval is the model plus an ANN index. An ANN (approximate nearest neighbour) index finds most of the top-scoring videos without scoring all 3 billion. Exact search scores every video. So exact search overstates recall, always in the same direction: illustratively 65% exact against 61% with the shipped index. A team that evaluates exactly expects 65%, ships, sees 61%, and looks for a bug that does not exist. Exact search is also usually infeasible: 3 billion videos times 100,000 eval users is 3e14 scores. So evaluate the system you ship (See A7.3.2).

**The rule.** Each decision changes the metric while the model stays the same. So write all three down beside every reported number: the label, the user and row filters with their counts, and exact or shipped scoring.

**What goes wrong.** Each wrong choice has a number attached:

| Decision | Wrong choice | What it costs |
|---|---|---|
| What counts as relevant | clicks offline, watch>30s in the A/B test | permanent disagreement; clickbait counts as relevant offline |
| Which users | users with no relevant video dropped in one run and scored 0 in the next | 0.70 and 0.49 for the same model |
| Which rows | rows sampled one at a time | heavy users fill 69% of the rows while being 10% of users |
| Exact or approximate | exact search | 65% expected, 61% after shipping |

> KEY: The eval set is a set of decisions. The label, the user and row filters, and exact or shipped scoring each move the number with the model unchanged. Two numbers are comparable only when all three match.

#### Check yourself

1. Walk through U1's numbers as the label moves from click to watch>30s, then to share. What happens to R, to the cap on Precision@10, and to whether U1 is in the eval set at all?
2. An online store scores its recommender offline with add-to-cart as the relevant label. Its A/B test's primary metric is purchases. What problem do you expect, and what do you change?
3. Last month's report gave nDCG 0.70. This month gives 0.49 for the same model on a similar log. Which two settings of the eval set do you check first, and why?

<details><summary>Answers</summary>

1. Under click, R = 5 and the cap is 0.5. Under watch>30s, R = 3 and the cap is 0.3. The model did not change, so the lower cap comes from the label alone. Under share, R = 0. U1 has no relevant video, so recall and nDCG are undefined, and U1 is usually dropped and counted.
2. The two numbers disagree permanently. An item that many users add to the cart and few buy counts as relevant offline and earns nothing online. Change the offline label to purchases, the definition the A/B test uses.
3. First, the rule for users with no relevant video: dropping 300 of 1,000 gives 0.70, and scoring them 0 gives 0.70 x 0.7 = 0.49. Second, the label definition: a stricter label creates more users with no relevant video, which lowers nDCG under the "score 0" rule. Both settings should be recorded beside each report, so compare them first.

</details>

*Source: core A7.2 (Building the Offline Eval Set; Sampling the Eval Set); core A7.3 (nDCG@K: Requests with no relevant item; Coverage by User Segment); qa Q109; review R02 #46, #47.*

### A7.2.2 The missing-label problem


**The question.** Which reasons make the offline score itself misleading, even before anything changes in the world?

**1. Missing labels (selection bias)**

- **What it is:** the log only has labels for videos the old model showed (See A2.4.2). A new model's different picks have no label, so they count as misses.
- **Example:** a model can win offline and lose online. An illustrative case:

| Model | Offline nDCG | Online CTR | Why |
|---|---|---|---|
| A | 0.75 | -2% | copies the old ordering, so it looks good on the old log |
| B | 0.68 | +3% | shows new videos that have no labels in the log, so they count as misses offline |

- **Detect:** missing labels can't be seen directly, so look for three signs.
  1. **A popularity baseline scores close to the model.** The baseline recommends the most popular videos to everyone. Popular videos have the most labels, so the metric rewards them. *How to compare:* compute the same metric, such as nDCG@10, on the same held-out log for the baseline and for the model. *How to read:* if the model is only slightly above the baseline, or below it, the metric is mostly rewarding agreement with the log. The size of the gap can't tell you how much better the model is, so offline can't settle it.
  2. **Catalog coverage is low.** Coverage is the share of the catalog that appears in anyone's top-K. A model can score nDCG 0.72 with coverage 0.3%: it shows the same few videos to everyone, and the metric still calls it good.
  3. **The offline gain disappears in the A/B test.** This is the final sign.
- **Fix,** cheapest first:
  1. **Use offline only to catch obvious failures,** and let the A/B test judge gains.
  2. **Inverse propensity weighting (IPW):** weight each logged row by 1 / P(shown), so rarely shown videos count as much as often shown ones. It can't fix videos that were never shown (See A2.4.1).
  3. **Exploration traffic:** show random videos to a small slice of users, so every video can get labels. It costs some real clicks and watch time (See A2.4.2).
  - The full treatment, with the limits of IPW, belongs to A7.2.3 (See A7.2.3).
- **Watch out:** more rows don't fix it. A billion rows still only hold what the old model showed. The error is a bias, so it doesn't shrink (See A7.8.1).

> WEAK: These two are easy to confuse: noise and bias. Noise is random error, and it shrinks with more test rows. Bias is error in one direction, and more rows don't shrink it. Offline, the main risk is bias, so a statistically significant offline gain can still be wrong. Only an online test removes it.

**Same idea elsewhere.** Selection bias shows up wherever an earlier decision picks what gets observed:

| Domain | Has data for | Has no data for |
|---|---|---|
| Web search | results on page 1 | everything on page 2 and later |
| Ads | the ad that won the auction | conversions for the ads that lost |
| Credit scoring | approved loans and their repayment | repayment by rejected applicants |

**2. Position ignored**

Offline does have position bias. It is hidden in the labels, and the test does not know it is there. Step by step:

1. **The clicks in the log already carry the effect of position.** The old model put video X in slot 1. Video Y, just as good, sat in slot 10. Relative to slot 1, slot 10 gets about 0.2 of the clicks. So X got about 5 times as many clicks as Y. For the same video and user, that is a 5x spread (See A2.4.1). These clicks are the labels.
2. **The offline test treats a label as a property of the video.** It only asks: which videos does the new model put on top, and are their labels 1? It does not know that X would also lose clicks in slot 10. So it treats every slot the same.
3. **Result:** the old top videos carry clicks that their slots earned. A new model that copies the old order gets all those clicks credited to it, so its offline score is high.
4. **Online is different.** When the new model goes live, the videos it puts in slot 1 really get more clicks, and the videos in slot 10 really get fewer. The position effect really happens.

> FIXED: An earlier version gave absolute click rates: 50% in slot 1 and 10% in slot 10. Those rates cannot average to the product's 8.5% click rate, because 8.5% is the average over all slots. The 5x ratio between the slots is the point, and it stays.

- **Detect:** no separate detector exists. The 5x figure compares the same video and user at different positions.
- **Fix,** two options (See A2.4.1):
  1. **Inverse propensity weighting (IPW),** the same fix as for missing labels: each click is weighted by 1 / the chance it was seen.
  2. **Position as a training feature:** train with each impression's slot as a feature, then set the slot to the same value, such as 1, for every candidate at serving. The model learns how much of a click came from the slot, and the fixed value removes it from the order.
- **Watch out:** the weight needs the chance each video was shown, logged when it was shown. It cannot be recovered later.

**3. Label is not the goal**

- **What it is:** offline scores the labels (click, watch, engagement). The goals, such as DAU and retention, are checked only online.
- **Example:** Treatment C raised engagement by 18.8% while DAU fell by 0.5% (See A1.3.4).
- **Detect:** guardrail metrics in the A/B test.
- **Fix:** ship only if a primary metric improves and the guardrails hold. A falling guardrail sends the change to investigation (See A5.5.4).
- **Watch out:** "DAU rarely moves" is why DAU is a guardrail. It is not a reason to ignore a drop.

#### Check yourself

1. A teammate wants to make the offline result trustworthy by testing on ten times more logged rows. Does that work?
2. Why does a model that keeps the old ordering look good offline, for two different reasons in this group?

<details><summary>Answers</summary>

1. No. Ten times more rows from the same old model still have no labels for what it never showed. That is a bias, so more data doesn't shrink it. Only an online test removes it.
2. Missing labels: the old ordering's videos are the ones with labels, so its picks match the log. Position ignored: its videos sat in the old top slots, so the clicks those slots earned are credited to it.

</details>

*Source: core A7.11 (Why Offline Gains Fail Online: The Full List); core A7.2 (Why Offline Numbers Do Not Transfer: The Missing-Label Problem; Compare Against a Popularity Baseline); core A2.4 (Position Bias); core A5.5 (Treatment C; Why DAU and retention are guardrails); qa Q115; weakness 06 (offline significance addresses the wrong risk); review R02 #30, #36.*

### A7.2.3 Remedies: accept the ceiling, IPW, exploration

**The question.** The log has labels only for what the old model showed. What can correct for that, and where does each correction stop?

Three remedies exist, cheapest first: accept the ceiling, weight the rows with IPW, and pay for exploration traffic. IPW needs one extra column in the log, so the example starts from the log.

> EXAMPLE: Three rows of an impression log, with one extra column. P(shown) is the probability that the serving system showed this video for this request. It is called the propensity.
>
> | Request | User | Video | Slot | Clicked | P(shown) | Weight = 1 / P(shown) |
> |---|---|---|---|---|---|---|
> | 1 | U1 | A | 1 | 0 | 0.9 | 1.11 |
> | 2 | U2 | B | 1 | 1 | 0.1 | 10 |
> | 3 | U3 | A | 1 | 1 | 0.9 | 1.11 |

Now scale the log up. On each request the serving system shows one of two videos: A with probability 0.9, B with probability 0.1. The true click rates are 10% for A and 50% for B, and nobody observes them directly. The question to answer: what click rate would the two videos have with equal exposure? The truth is (10% + 50%) / 2 = 30%. Over 1,000 requests the log holds:

| Video | Times shown | Clicks | Weight per row | Weighted shows | Weighted clicks |
|---|---|---|---|---|---|
| A | 900 | 90 | 1 / 0.9 = 1.11 | 1,000 | 100 |
| B | 100 | 50 | 1 / 0.1 = 10 | 1,000 | 500 |
| Total | 1,000 | 140 | | 2,000 | 600 |

The estimate is built in five steps:

1. **The serving system** draws at random on each request: B with probability 0.1, A with probability 0.9. It knows the probability at the moment it decides.
2. **The logging pipeline** writes that probability into the impression row, next to the time, user, video, slot and score.
3. **A naive estimate** divides all clicks by all shows: 140 / 1,000 = 14%. It is far below 30%, because the weaker video, A, got 90% of the shows.
4. **The evaluation job** weights each row by 1 / P(shown). Each of A's 900 rows counts 1.11, and each of B's 100 rows counts 10. So each video now stands for 1,000 shows, the number it would have had with equal exposure.
5. **The weighted estimate** is 600 weighted clicks / 2,000 weighted shows = 30%. It matches the truth.

The weighted shows come out equal, 1,000 and 1,000, and that is the mechanism. Each observed row is scaled up to the number of rows it stands for. This weighting is called inverse propensity weighting (IPW). The estimator is known as the Horvitz-Thompson estimator.

<figure class="viz" id="viz-A7-2-3-ipw">
<div class="ctl"><label for="s7223">P(shown) for video B</label><input type="range" id="s7223" min="0" max="5" step="1" value="2"><output id="o7223"></output></div>
<svg viewBox="0 0 720 290" role="img" aria-label="Expected log of 1,000 requests for two videos at the chosen show probability for video B, with the naive and the IPW estimates of the click rate under equal exposure"></svg>
<figcaption>Expected counts over 1,000 requests, with true click rates of 10% for A and 50% for B. Move B's show probability to the right. The naive estimate follows the mix of shows. The IPW estimate stays at 30%, but one extra click on B moves it further, and at 0 it has nothing to weight.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-2-3-ipw'),svg=f.querySelector('svg'),r=f.querySelector('#s7223'),o=f.querySelector('#o7223');
const Ps=[0.5,0.3,0.1,0.05,0.01,0],N=1000,ra=0.10,rb=0.50,truth=(ra+rb)/2;
const n=v=>Math.round(v).toLocaleString('en-US'),pc=v=>(100*v).toFixed(1)+'%',w2=v=>v.toFixed(2);
const draw=()=>{const pb=Ps[+r.value],pa=1-pb;o.textContent=String(pb);
const sa=N*pa,sb=N*pb,ca=ra*sa,cb=rb*sb,naive=(ca+cb)/N;
let s=`<text x="0" y="20" font-size="14" font-weight="700" fill="var(--ink)">Expected log over 1,000 requests</text>`;
const cols=[0,90,190,280,400,540],hd=['video','shown','clicks','P(shown)','weight 1/P','weighted shows'];
hd.forEach((h,i)=>{s+=`<text x="${cols[i]}" y="46" font-size="13" fill="var(--mute)">${h}</text>`});
[['A',sa,ca,pa],['B',sb,cb,pb]].forEach((d,j)=>{const y=70+j*24,p=d[3],w=p>0?1/p:null;
const cells=[d[0],n(d[1]),n(d[2]),String(+p.toFixed(2)),w===null?'1/0: none':w2(w),w===null?'no rows':n(d[1]*w)];
cells.forEach((c,i)=>{s+=`<text x="${cols[i]}" y="${y}" font-size="14" fill="${j?'var(--c2)':'var(--ink)'}">${c}</text>`})});
const X0=230,SC=8,ipw=pb>0?(ca/pa+cb/pb)/(sa/pa+sb/pb):null;
const bars=[['naive: clicks / shows',naive,'var(--c3)'],['IPW: weighted',ipw,'var(--c1)'],['truth: equal exposure',truth,'var(--c4)']];
[0,10,20,30,40,50].forEach(t=>{const x=X0+t*SC;s+=`<line x1="${x}" y1="120" x2="${x}" y2="226" stroke="var(--line)"/><text x="${x}" y="242" text-anchor="middle" font-size="13" fill="var(--mute)">${t}%</text>`});
bars.forEach((b,i)=>{const y=124+i*34;s+=`<text x="${X0-10}" y="${y+18}" text-anchor="end" font-size="14" fill="var(--ink)">${b[0]}</text>`;
if(b[1]===null){s+=`<text x="${X0+8}" y="${y+18}" font-size="14" fill="var(--c2)">undefined: B has no rows to weight</text>`}
else{const w=100*b[1]*SC;s+=`<rect x="${X0}" y="${y}" width="${w}" height="24" rx="3" fill="${b[2]}" fill-opacity="0.55"/><text x="${X0+w+8}" y="${y+18}" font-size="14" fill="var(--ink)">${pc(b[1])}</text>`}});
const msg=pb>0?`One more click on B adds ${w2(1/pb)} weighted clicks: the IPW estimate moves ${(100*(1/pb)/(sa/pa+sb/pb)).toFixed(2)} points.`:'B is never shown: the weight 1/0 is undefined, so IPW cannot estimate B.';
s+=`<text x="0" y="276" font-size="14" fill="var(--ink)">${msg}</text>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Three conditions.** IPW works only when all three hold.

| Condition | Why it is needed | What happens without it |
|---|---|---|
| P(shown) is logged at decision time | the probability depends on the live model version, the candidate pool at that second and the random draw | it cannot be recovered later, so old logs cannot be weighted |
| Serving has randomness | a deterministic top-K policy shows each video with probability 1 or 0, so the weights are 1/1 and 1/0 | no weighting is possible |
| Large weights are clipped | at P(shown) = 0.01 the weight is 100. With 2,000 weighted shows, two extra clicks move the estimate by 200 / 2,000 = 10 points | the estimate is very noisy. A cap on the weights trades a little bias for much less variance |

> WEAK: These two are easy to confuse: a property of the model, and a property of the serving policy. The serving policy is the rule that turns scores into what is shown, including any random draw. P(shown) belongs to the policy. The test: a ranker that always shows its top 10 has no propensity between 0 and 1, whatever model produced its scores.

**The limit.** IPW corrects videos that were shown rarely. It never corrects videos that were never shown. At P(shown) = 0 the weight is 1/0, and there is no row to weight in any case. So IPW narrows the missing-label problem. It does not solve it.

**Remedy 1: accept the ceiling.** Use offline evaluation as a filter for obvious failures, not as a predictor of the online lift (See A7.1.4). It costs nothing and needs no change to serving.

**Remedy 3: exploration traffic.** The serving system fills a small random slice of impressions with videos the model did not choose. That part of the log is unbiased by construction, and it holds videos the old model never showed. It costs real clicks and watch time, because some random videos are a poor match. Illustrative: 1% of impressions go to exploration, and explored videos are clicked at 5% instead of 8.5%. The product click rate falls from 8.5% to about 8.47%, a relative drop of 0.41%. Each exploration slot draws from its pool of videos at random, so every pool video has the same P(shown) there. The exploration slice alone therefore needs no weighting. IPW is needed when exploration rows are mixed with ordinary rows, whose P(shown) is near 1. How exploration slots are served, sized and paid for: See A2.4.4.

> FIXED: An earlier version said exploration "costs engagement". In this system, engagement names one signal: likes, shares and rewatches. Exploration costs more than that, because random videos also get fewer clicks and less watch time. So the cost is now stated as real clicks and watch time.

**The same weighting for position.** Position bias needs a second propensity. P(seen at slot k) is the chance that the user looks at slot k, relative to slot 1. A click needs the user to see the video and then want it, so P(click at slot k) = P(seen at slot k) x P(click if seen). This is called the examination hypothesis. With the relative rates 1.0, 0.6 and 0.2 at slots 1, 5 and 10, a click weighs 1 at slot 1, 1 / 0.6 = 1.67 at slot 5, and 1 / 0.2 = 5 at slot 10 (See A2.4.1).

Raw click rates per slot do not give these numbers. The old ranker put its best videos in the top slots, so slot 1's raw rate mixes the slot effect with better videos. An estimate needs the same videos at different slots:

| Method | How | Cost | Failure |
|---|---|---|---|
| Result randomization | on a small share of requests, shuffle the top slots or swap one pair, so the same mix of videos reaches every slot | those requests get a worse order; a pair swap costs less than a full shuffle | too small a share leaves the deep slots with few clicks and a noisy estimate |
| Intervention harvesting | A/B arms and successive models already put the same video at different slots for comparable users | none | traffic that was not randomized mixes user differences into the estimate |
| Position as a feature | the model learns the slot effect itself (See A2.4.1) | none | the slot interacts with other features and changes the order |

Joachims et al. (2017) estimate the propensities with swaps, and Agarwal et al. (2019) from the logs of several rankers (check against the papers). Clip the weights of the deepest slots, because their estimates are the noisiest. Re-estimate per product page and device, and after any layout change such as autoplay or a new card size. Position weighting corrects P(seen at slot k) only. A video that was never shown has no click to weight.

**Same pattern elsewhere.** A spam filter moves messages above a threshold into a spam folder that users almost never open. So blocked messages have no labels, and a new filter that unblocks some of them is scored as wrong. Its remedies match the ones above:

| Remedy | For the spam filter | Its cost or condition |
|---|---|---|
| Exploration | let a small random sample of would-be-blocked messages reach the inbox | real spam reaches real inboxes |
| IPW | log the block probability when each message arrives, then weight delivered messages by 1 / P(delivered) | the filter must be random near the threshold, and the column must already be in the old logs |
| Human labels | people read a sample of blocked messages and label them | no recommender analogue: a message can be judged without its recipient |

Credit scoring calls this problem reject inference, and its three standard fixes map one-to-one onto the three remedies here. The question that transfers to any domain is: what decision produced this data?

**The rule.** IPW scales each logged row by 1 / P(shown), so every video stands for equal exposure. It needs P(shown) logged at decision time and randomness in serving, and its weights need a cap. It cannot help a video that was never shown, so exploration traffic covers that case at a cost in clicks and watch time.

**What goes wrong.** Each remedy stops somewhere, and each missing piece has a cost:

| Missing piece | What happens |
|---|---|
| An offline number used to choose between two working models | a model that copies the old order wins offline (nDCG 0.75 against 0.68) and loses online (-2% against +3% CTR) |
| P(shown) not logged | the log cannot be weighted later, because the propensity depended on that second's pool and policy |
| No exploration | the feed narrows at each retrain, IPW cannot reach never-shown videos, and new videos never get their first clicks |
| Too much exploration, or a pool drawn from the whole catalog | the click rate falls, and little is learned |

> KEY: IPW weights each row by 1 / P(shown), so each video stands for equal exposure: 14% naive becomes 30% weighted. It needs P(shown) logged at decision time and randomness in serving. It cannot fix a video that was never shown, which is what exploration traffic is for.

#### Check yourself

1. Walk through the two-video example. Why is the naive estimate 14%, and how do the weights turn it into 30%?
2. A news app always shows its top 10 by score, with no randomness, and last year's logs have no propensity column. The team wants to apply IPW to those logs. What is missing, and what must change before next year?
3. Video C was shown with P(shown) = 0.01. What weight does each of its rows get? In an estimate built on 2,000 weighted shows, what do two extra clicks on C do? What do you change, and what does that cost?

<details><summary>Answers</summary>

1. The naive estimate divides 140 clicks by 1,000 shows. A got 900 of the shows and has the lower rate, so the estimate is pulled toward A's 10%. The weights 1.11 and 10 scale each video to 1,000 weighted shows. The weighted clicks are 100 and 500, so the estimate is 600 / 2,000 = 30%, the rate with equal exposure.
2. Two things are missing. A deterministic top 10 shows each video with probability 1 or 0, so the weights are 1 or undefined; IPW needs randomness in serving. And P(shown) must be logged at decision time, because it depended on that day's model version and candidate pool. So last year's logs cannot be corrected. Before next year, add a random element such as exploration slots, and write P(shown) into every impression row.
3. Each row gets weight 100. Two extra clicks add 200 weighted clicks, so the estimate moves by 200 / 2,000 = 10 points. Clip the weights at a cap. That cuts the variance a lot and adds a little bias.

</details>

*Source: core A7.2 (Remedies, cheapest first; IPW, and its three constraints; the same problem in other domains); core A2.4 (Estimating Position Propensities; Exploration Traffic); qa Q102, Q105; review R02 #36, #48; weakness 06 (inverse propensity weighting; propensity, and the teaching approach that failed).*

#### What to remember

- Three eval-set decisions change the number with the model unchanged. The label: click to watch>30s cuts U1's relevant videos from 5 to 3 and the Precision@10 cap from 0.5 to 0.3. The user filter: 300 of 1,000 users with no relevant video give nDCG 0.70 when dropped and 0.49 when scored 0. The scoring: exact search reads 65% where the shipped index gives 61%.
- The log holds labels only for the videos the old model showed. A new model's different picks have no label, so they count as misses. Illustratively, Model A scores nDCG 0.75 offline and -2% CTR online, and Model B scores 0.68 and +3%.
- Missing labels cannot be seen directly. Three signs show them. A popularity baseline scores close to the model. Catalog coverage is low (nDCG 0.72 with coverage 0.3%). The offline gain disappears in the A/B test.
- The fixes, cheapest first: use offline only to catch obvious failures, weight rows by 1 / P(shown) with IPW, and pay for exploration traffic. With two videos shown 900 and 100 times, IPW turns a naive 14% into the true 30%.
- IPW needs P(shown) logged at decision time and randomness in serving. At P(shown) = 0.01 the weight is 100, so clip the weights. It cannot fix videos that were never shown; exploration covers them at a cost in clicks and watch time.
- Missing labels are a bias, so more rows do not shrink the error. A statistically significant offline gain can still be wrong.
- The log's clicks carry the effect of each slot: slot 1 gets about 5 times the clicks of slot 10. The offline test credits those clicks to the video, so a copy of the old order scores high.
- Offline scores the labels. The goals, such as DAU and retention, are checked only online, with guardrails: Treatment C raised engagement by 18.8% while DAU fell by 0.5%.

## A7.3 Ranking metrics

The eval set is now fixed. This module asks which metrics score a ranked list, what each one cannot see, and why every recall number must name its segment. It comes after A7.2, because each metric here is computed on that eval set and inherits its missing labels. Topic A7.3.1 sorts the metrics by what they read: the set, the order or the score values. Topic A7.3.2 starts with retrieval's metric, Recall@K. Retrieval must put the videos the user would engage with into its 100 candidates. No later stage can recover a video that retrieval missed (See A9.1.2). Topic A7.3.3 compares the two-tower model alone with all five sources blended, one user segment at a time. Topics A7.3.4 and A7.3.5 cover ranking's metrics: Precision@K with its cap, then nDCG@K, MAP@K and MRR.

### A7.3.1 What each metric reads

**The question.** Ranking metrics come in many names. Which part of the model's output does each one read? And which changes can it therefore not see?

A model gives each candidate a score. Sorting the scores gives the order. Taking the first K of the order gives the set. Each step throws information away, and none can be reversed: the order cannot give back the scores, and the set cannot give back the order. So every metric reads one of the three, and it cannot see a change that leaves its input the same.

```
the SCORES  -> (sort) ->  the ORDER  -> (take the top K) ->  the SET
```

> EXAMPLE: One user and four candidate videos, with K = 2. The scores are illustrative.
>
> | Video | Category | Score | Clicked |
> |---|---|---|---|
> | A | sports | 0.80 | yes |
> | B | comedy | 0.60 | no |
> | C | sports | 0.30 | yes |
> | D | music | 0.20 | no |
>
> The order is A, B, C, D, and the set is the top 2, {A, B}.

Six metrics are computed on this user, one or more from each family:

1. **Category entropy of the top 2** reads only the set. It measures how evenly the set spreads over categories: 0.693 for two different categories, 0 for one (See A6.4.2).
2. **Recall@2** is the share of all clicked videos that are in the top 2: 1 / 2 = 50%. **Precision@2** is the share of the top 2 that was clicked: 1 / 2 = 50%.
3. **nDCG@2** also reads the order inside the top 2. It gives more credit to a hit in slot 1 than in slot 2: 0.613 here (See A7.3.5).
4. **ROC-AUC** reads the whole order. It is the share of (clicked, unclicked) pairs in which the clicked video scores higher. A beats B and D, and C beats D, but C loses to B. So it is 3 / 4 = 0.75 (See A7.4.2).
5. **Log loss** reads the score values. It averages -ln of the probability that the model gave to what really happened: -ln 0.80 for A, -ln 0.40 for B, and so on. Here it is 0.642 (See A7.5.2).

Now change the scores in four ways, and watch which numbers move:

<figure class="viz" id="viz-A7-3-1-reads">
<div class="ctl"><button type="button" data-c="0">Start</button><button type="button" data-c="1">Halve every score</button><button type="button" data-c="2">Swap C and D</button><button type="button" data-c="3">Swap A and B</button><button type="button" data-c="4">Swap B and C</button></div>
<svg viewBox="0 0 720 262" role="img" aria-label="Four videos ranked by score with the top 2 marked, and six metrics with the family each one reads; values that changed from the start are highlighted"></svg>
<figcaption>Each button changes the scores. A metric changes only when the part of the output it reads changes. Magenta marks a value that differs from the start.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-3-1-reads'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const V=['A','B','C','D'],cat=['sports','comedy','sports','music'],lab=[1,0,1,0];
const S=[[.8,.6,.3,.2],[.4,.3,.15,.1],[.8,.6,.2,.3],[.6,.8,.3,.2],[.8,.3,.6,.2]];
const note=['Start: the order is A, B, C, D, and the top 2 is {A, B}.','Halving keeps every comparison, so the order stays. Only log loss reads the values.','C and D swap below the top 2. The top 2 is the same, so only AUC and log loss change.','A and B swap inside the top 2. The set is the same, so entropy, Recall@2 and Precision@2 stay.','C enters the top 2. The set changes, so every metric changes.'];
const M=sc=>{const ord=[0,1,2,3].sort((a,b)=>sc[b]-sc[a]),top=ord.slice(0,2),h=top.filter(i=>lab[i]).length,D=p=>1/Math.log2(p+2);
const dcg=top.reduce((a,i,p)=>a+lab[i]*D(p),0),idcg=D(0)+D(1);let c=0;
[0,2].forEach(p=>[1,3].forEach(n=>{c+=sc[p]>sc[n]?1:sc[p]===sc[n]?0.5:0}));
const ll=-sc.reduce((a,s,i)=>a+Math.log(lab[i]?s:1-s),0)/4,ent=cat[top[0]]===cat[top[1]]?0:Math.log(2);
return {ord,v:[ent,h/2,h/2,dcg/idcg,c/4,ll]}};
const fm=[v=>v.toFixed(3),v=>Math.round(100*v)+'%',v=>Math.round(100*v)+'%',v=>v.toFixed(3),v=>v.toFixed(2),v=>v.toFixed(3)];
const nm=['category entropy','Recall@2','Precision@2','nDCG@2','ROC-AUC','log loss'],fam=['the set','order to K','order to K','order to K','whole order','values'];
const base=M(S[0]);
const draw=k=>{const m=M(S[k]),sc=S[k];
let s=`<text x="0" y="20" font-size="14" font-weight="700" fill="var(--ink)">Ranked list, K = 2</text>`;
m.ord.forEach((i,p)=>{const y=52+p*36;s+=`<text x="0" y="${y}" font-size="14" fill="var(--ink)">${p+1}. ${V[i]}</text><text x="52" y="${y}" font-size="14" fill="var(--mute)">${cat[i]}</text><text x="128" y="${y}" font-size="14" fill="var(--ink)">${sc[i].toFixed(2)}</text><text x="182" y="${y}" font-size="14" fill="${lab[i]?'var(--c4)':'var(--mute)'}">${lab[i]?'clicked':'not clicked'}</text>`});
s+=`<line x1="0" y1="102" x2="266" y2="102" stroke="var(--c1)" stroke-dasharray="5 4"/><text x="272" y="107" font-size="13" fill="var(--c1)">top 2</text>`;
s+=`<text x="330" y="20" font-size="14" font-weight="700" fill="var(--ink)">Metric</text><text x="490" y="20" font-size="14" font-weight="700" fill="var(--ink)">reads</text><text x="590" y="20" font-size="14" font-weight="700" fill="var(--ink)">value</text>`;
m.v.forEach((v,j)=>{const y=52+j*28,ch=fm[j](v)!==fm[j](base.v[j]);
s+=`<text x="330" y="${y}" font-size="14" fill="var(--ink)">${nm[j]}</text><text x="490" y="${y}" font-size="14" fill="var(--mute)">${fam[j]}</text><text x="590" y="${y}" font-size="14" font-weight="${ch?700:400}" fill="${ch?'var(--c2)':'var(--ink)'}">${fm[j](v)}</text>`;
if(ch)s+=`<text x="648" y="${y}" font-size="13" fill="var(--mute)">was ${fm[j](base.v[j])}</text>`});
s+=`<text x="0" y="246" font-size="14" fill="var(--ink)">${note[k]}</text>`;
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.c===k)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.c)));draw(0)})();
</script>
</figure>

The four changes sort the metrics into four families:

| Family | Metrics | Cannot see |
|---|---|---|
| Reads the set only | category entropy, catalog coverage, intra-list similarity, creator diversity | the order and the score values. So a re-ranking stage that only reorders changes none of them, and it must select a different set (See A6.2.2) |
| Reads the order, cut at K | Recall@K, Precision@K, nDCG@K, MRR, Hit Rate@K | everything below rank K, and the score values. Recall@K and Precision@K use the order only to decide which K videos are in. nDCG@K and MRR also read the order inside the K |
| Reads the whole order | ROC-AUC, PR-AUC and its estimate AP | the score values |
| Reads the values | log loss, Brier score, ECE; MAE and RMSE for a continuous target such as watch time | none of the above: it sees the ranking and the calibration |

**The rule.** Any strictly increasing change of the scores leaves every order metric unchanged. Halving, adding a constant, taking a log and applying a sigmoid are all strictly increasing. Such a function keeps every "a > b" comparison, so it keeps the order, so it keeps everything computed from the order. This is why Platt scaling can fix calibration without changing AUC. Platt scaling fits a sigmoid with a positive slope, so it is strictly increasing. Isotonic regression is only non-decreasing. Its flat steps give different scores the same value, and those ties can change AUC slightly, never by much (See A7.5.3).

**Reading more is not better on its own.** AUC reads less, and it has one meaning, so a change in it is easy to read. Log loss reads more, and it mixes two things: calibration error, and how well the scores separate clicks from non-clicks. So a change in log loss is ambiguous until AUC is placed beside it. That is why the two are reported as a pair.

**What goes wrong.** A launch gated on AUC alone cannot see a calibration regression. For example, a click head that outputs 0.50 for an average video whose real click rate is 0.085 can keep its AUC. The blend of the three heads reads 0.50 as a number, so the final order changes, and no order metric shows why (See A7.5.1). AUC alone is half a report for any head that outputs a probability.

> KEY: A metric cannot see a change that leaves its input the same. Set metrics miss any reordering. Top-K metrics miss everything below rank K. AUC misses any rescaling that keeps the order. Only value metrics such as log loss read the scores themselves.

#### Check yourself

1. Halve every score in the example. Walk through which of the six numbers change, and why.
2. A moderation model removes every item scored above 0.9. A retrain raises every score by 0.05 and leaves the order unchanged. What happens to ROC-AUC, PR-AUC and log loss? What happens to the set of removed items?
3. Which of Platt scaling and isotonic regression can change AUC, and why?

<details><summary>Answers</summary>

1. Only log loss changes, from 0.642 to 0.819. Halving keeps every comparison, so the order stays A, B, C, D and the top 2 stays {A, B}. Entropy reads the set, the four other metrics read the order, so they all stay. Log loss reads the values: A was clicked and now gets 0.40 instead of 0.80, so its term -ln 0.40 = 0.916 replaces -ln 0.80 = 0.223.
2. ROC-AUC and PR-AUC stay, because adding a constant is strictly increasing. Log loss changes, because the values changed. The threshold 0.9 is fixed, so items that scored between 0.85 and 0.90 now cross it, and more items are removed. No order metric shows this. The count of removed items and log loss do.
3. Isotonic regression can. Its flat steps give different scores the same value, and those ties can change AUC slightly. Platt scaling has a positive slope, so it is strictly increasing and leaves AUC exactly the same.

</details>

*Source: core A7.3 (What Each Metric Reads); core A7.5 (What These Metrics Do Not Measure: Calibration; Connection to pos_weight); core A2.3 (Ranking Training Data: Impressions, Negatives and Downsampling); qa Q121, Q123; review R01 #9.*

### A7.3.2 Recall@K and reporting by segment


**The question.** Which metric measures retrieval? And why is one overall recall number not enough?

> EXAMPLE: One user in the eval set engaged with 4 videos in the test window. Those 4 are the relevant items for this user. Retrieval returns its 100 candidates for the user, and 3 of the 4 are among them. So Recall@100 for this user is 3 / 4 = 75%.

The metric follows from that example:

```
Recall@K = relevant items in the top K / all relevant items      K = 100 here
```

The eval set fixes what counts as relevant, such as a click or a watch of more than 30 seconds. A stricter label gives fewer relevant items per user (See A7.2.1).

**Evaluate the system that ships.** Production retrieval is the model plus the ANN index, and the index is approximate. Exact search scores every video and returns the model's true top 100. The index skips most of the catalog to stay inside its latency budget, so it misses some of those videos. Two numbers illustrate the gap: exact search gives Recall@100 = 65%, and the shipped index gives 61%. A team that evaluates with exact search expects 65%. Then it ships, sees 61%, and looks for a bug that does not exist. Exact search is also usually infeasible. 3 billion videos times a 100,000-user eval set is 3e14 scores.

**Two numbers called recall.** ANN recall is the share of the exact-search top 100 that the index returns for the same query vector. It measures only what the index loses (See A4.6.2). Recall@100 is the share of the user's relevant items among the 100 candidates. It measures the whole retrieval system against the videos users actually engaged with, so it includes the model's errors as well as the index's. The two can have similar values, but one cannot replace the other. So name which one every time.

**Segments.** Users are split into three segments by history depth: how many interactions they have.

| Segment | History | Share of traffic | Recall@100, all sources blended |
|---|---|---|---|
| Warm | 500+ interactions | about 20% | about 75% |
| Regular | 10-499 | about 70% | about 65% |
| New | fewer than 10 | about 10% | about 45% |
| Overall | | | about 65% |

The overall figure is weighted by traffic. 0.2 x 75 + 0.7 x 65 + 0.1 x 45 = 15 + 45.5 + 4.5 = 65.0. The plain mean of the three rows is 61.7, and it is wrong, because regular users carry 70% of the traffic. An overall figure can also never exceed its best segment. Two reasons follow for reporting every segment.

1. **An overall number can hide a broken segment.** A second system has 90% / 66% / 10%. Its overall recall is 0.2 x 90 + 0.7 x 66 + 0.1 x 10 = 18 + 46.2 + 1 = 65.2. Its new users get 10% recall, so its cold-start path is broken. The overall number cannot show it, because new users are a tenth of the traffic.
2. **A real gain in a small segment looks like noise.** A cold-start fix lifts new-user recall from 45% to 65%, a 20-point gain. The overall number changes by 0.10 x 20 = 2 points, from 65% to 67%. Week-to-week variation in recall is often 1-2 points. So the overall figure cannot tell the win apart from noise.

<figure class="viz" id="viz-A7-3-2-mix">
<div class="ctl"><button type="button" data-p="0">Typical: 75 / 65 / 45</button><button type="button" data-p="1">Broken cold path: 90 / 66 / 10</button><button type="button" data-p="2">New users improved: 75 / 65 / 65</button></div>
<div class="ctl"><span><label for="s4101w">Warm</label> <input type="range" id="s4101w" min="0" max="100" step="1" value="75"> <output id="o4101w"></output></span><span><label for="s4101r">Regular</label> <input type="range" id="s4101r" min="0" max="100" step="1" value="65"> <output id="o4101r"></output></span><span><label for="s4101n">New</label> <input type="range" id="s4101n" min="0" max="100" step="1" value="45"> <output id="o4101n"></output></span></div>
<svg viewBox="0 0 720 322" role="img" aria-label="Recall at 100 per user segment, drawn with width equal to the segment's share of traffic, and the traffic-weighted overall recall"></svg>
<figcaption>Bar width is the segment's share of traffic, and bar height is its Recall@100. The magenta line is the traffic-weighted overall recall. The broken cold-start path still reads 65.2% overall, and a 20-point gain for new users moves the line by 2 points.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-3-2-mix'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const sl=['w','r','n'].map(k=>f.querySelector('#s4101'+k)),out=['w','r','n'].map(k=>f.querySelector('#o4101'+k));
const share=[0.2,0.7,0.1],name=['warm','regular','new'],P=[[75,65,45],[90,66,10],[75,65,65]];
const X0=70,WD=560,Y0=262,SC=2;
const draw=()=>{const v=sl.map(s=>+s.value);out.forEach((o,i)=>{o.textContent=v[i]+'%'});
bs.forEach(b=>{b.setAttribute('aria-pressed',String(P[+b.dataset.p].every((x,i)=>x===v[i])))});
const ov=v.reduce((a,x,i)=>a+x*share[i],0),mean=(v[0]+v[1]+v[2])/3;
let s=`<text x="8" y="20" font-size="14" fill="var(--ink)">Overall = 0.2 x ${v[0]} + 0.7 x ${v[1]} + 0.1 x ${v[2]} = ${ov.toFixed(1)}%</text>`;
s+=`<text x="8" y="40" font-size="14" fill="var(--mute)">Plain mean of the three rows: ${mean.toFixed(1)}% (wrong: it ignores the traffic shares)</text>`;
[0,25,50,75,100].forEach(t=>{const y=Y0-t*SC;s+=`<line x1="${X0}" y1="${y}" x2="${X0+WD}" y2="${y}" stroke="var(--line)"/><text x="${X0-6}" y="${y+4}" text-anchor="end" font-size="13" fill="var(--mute)">${t}%</text>`});
let x=X0;v.forEach((r,i)=>{const w=WD*share[i],h=r*SC;
s+=`<rect x="${x+1}" y="${Y0-h}" width="${w-2}" height="${h}" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/>`;
s+=`<text x="${x+w/2}" y="${Y0+18}" text-anchor="middle" font-size="13" fill="var(--ink)">${name[i]}: ${r}%</text><text x="${x+w/2}" y="${Y0+34}" text-anchor="middle" font-size="13" fill="var(--mute)">${Math.round(share[i]*100)}% of traffic</text>`;x+=w});
const yo=Y0-ov*SC;
s+=`<line x1="${X0}" y1="${yo}" x2="${X0+WD}" y2="${yo}" stroke="var(--c2)" stroke-width="3"/><text x="${X0+WD+6}" y="${yo-3}" font-size="13" fill="var(--c2)">overall</text><text x="${X0+WD+6}" y="${yo+13}" font-size="13" fill="var(--c2)">${ov.toFixed(1)}%</text>`;
s+=`<text x="${X0}" y="${Y0+54}" font-size="13" fill="var(--mute)">Bar width = share of traffic. Bar height = Recall@100.</text>`;
svg.innerHTML=s};
bs.forEach(b=>b.addEventListener('click',()=>{P[+b.dataset.p].forEach((x,i)=>{sl[i].value=x});draw()}));
sl.forEach(s=>s.addEventListener('input',draw));draw()})();
</script>
</figure>

> WEAK: These two are easy to confuse: an overall number that hides a broken segment, and an overall number that hides a real gain. Both are reasons to report by segment, but they fit different situations. A team that shipped a cold-start fix and saw no change in the overall number has the second situation. The answer needs the arithmetic. New users are 10% of traffic, so a 20-point gain adds only 0.10 x 20 = 2 points overall. A conclusion that stops before that number is not yet supported.

**The rule.** Report "65% overall; 75 / 65 / 45 for warm / regular / new". Do not report a bare "recall is 65%". A bare number is ambiguous, and a warm-user 75% can be quoted as if it were the overall figure. Also say which split a number comes from. The split above is by history depth. The retrieval section used a split by what is cold: warm users, new users and new videos (See A4.7.1). In that split, new videos reach 30-40% with TTNN alone and 40-50% with all sources. The history-depth split is the one to quote per user segment.

**What goes wrong.** Each reason has a cost. A team that reads only the overall number can run a system whose new users get 10% recall, while the dashboard shows 65.2%. Another team can ship a fix that lifts new users by 20 points. The overall line moves by 2 points, inside the weekly variation, so the team concludes that the fix did nothing.

**Same pattern elsewhere.** A job site ships a change aimed at new graduates, who are 5% of its users. The overall application rate rises by 1 point. If nobody else changed, graduates rose by about 1 / 0.05 = 20 points. So the per-segment numbers are needed, to confirm that the gain sits in that segment and nothing else moved. Any average over a mixed population weights each group by its size. So a small group needs its own line in the report.

#### Check yourself

1. Walk through how the overall 65.0% is computed from 75 / 65 / 45. Why is 61.7% wrong?
2. A music app's new listeners are 8% of its traffic. A cold-start change lifts their Recall@100 from 30% to 55%. By how much does the overall number change? Would a dashboard with 1-2 points of weekly variation show it?
3. A dashboard says "recall 75%". Last quarter's report said "recall 65%". What do you ask before calling it a 10-point improvement?

<details><summary>Answers</summary>

1. Multiply each segment's recall by its share of traffic, then add. 0.2 x 75 = 15, 0.7 x 65 = 45.5 and 0.1 x 45 = 4.5, so the total is 65.0. The plain mean (75 + 65 + 45) / 3 = 61.7 gives each segment the same weight. But regular users are 70% of traffic and new users only 10%. So the plain mean gives new users too much weight and regular users too little.
2. The segment gains 25 points, and 0.08 x 25 = 2.0 points overall. That is inside the weekly variation of 1-2 points, so the overall number cannot show the gain. The per-segment table shows it.
3. Ask which segment and which split each number describes. 75% matches the warm-user figure, and 65% matches the overall one, so the two may not be comparable at all. Also ask whether both were measured on the system that ships, the model plus the ANN index.

</details>

*Source: core A7.2 (Building the Offline Eval Set; Core Metrics: Recall@K); core A7.3 (Coverage by User Segment); core A4.7 (Multiple Retrieval Sources); core A4.6 (Algorithm Selection: what "recall" means in this part); qa Q108, Q109, Q112; review R01 #18; weakness 06 (reasoning stops one step before the deciding number).*

### A7.3.3 Coverage by segment, TTNN alone vs blended


**The question.** How much do the other four sources add on top of the two-tower model, in each user segment?

> EXAMPLE: Recall@100 by segment, measured twice: with TTNN alone, and with all five sources blended.
>
> | Segment | History | TTNN alone | All five sources | Gain in points | Relative gain |
> |---|---|---|---|---|---|
> | Warm | 500+ | 70% | 75% | +5 | +7% |
> | Regular | 10-499 | 50% | 65% | +15 | +30% |
> | New | fewer than 10 | 15% | 45% | +30 | +200% |
> | Average | | 50% | 65% | +15 | +30% |

The relative gain divides the gain by the TTNN-alone value. For warm users it is 5 / 70 = 7%, and for new users it is 30 / 15 = 200%. Each segment gains a different amount, for a reason tied to its history:

1. Warm users have long histories. TTNN has a lot to read, so it alone reaches 70%. Item-CF finds many of the same videos as TTNN, so it adds little that is new (See A4.7.4). The other sources add 5 points.
2. Regular users have 10-499 interactions. TTNN has less history to read and reaches 50%. The other sources cover part of what TTNN misses, and they add 15 points.
3. New users have fewer than 10 interactions. TTNN's vector is close to one that millions of users share, so it reaches 15% (See A4.8.1). Content and popularity need no history, and item-CF works from the first watch on. Together they add 30 points, which triples recall.

<figure class="viz" id="viz-A7-3-3-segments">
<svg viewBox="0 0 720 252" role="img" aria-label="Recall at 100 by user segment, for the two-tower model alone and for all five sources blended">
<rect x="300" y="10" width="14" height="12" fill="var(--mute)" fill-opacity="0.45"/><text x="320" y="21" font-size="13" fill="var(--ink)">TTNN alone</text>
<rect x="420" y="10" width="14" height="12" fill="var(--c2)" fill-opacity="0.75"/><text x="440" y="21" font-size="13" fill="var(--ink)">all five sources</text>
<g font-size="14" fill="var(--ink)"><text x="8" y="62">warm (500+)</text><text x="8" y="116">regular (10-499)</text><text x="8" y="170">new (under 10)</text><text x="8" y="224">average</text></g>
<g fill="var(--mute)" fill-opacity="0.45"><rect x="150" y="40" width="280" height="16"/><rect x="150" y="94" width="200" height="16"/><rect x="150" y="148" width="60" height="16"/><rect x="150" y="202" width="200" height="16"/></g>
<g fill="var(--c2)" fill-opacity="0.75"><rect x="150" y="60" width="300" height="16"/><rect x="150" y="114" width="260" height="16"/><rect x="150" y="168" width="180" height="16"/><rect x="150" y="222" width="260" height="16"/></g>
<g font-size="13" fill="var(--ink)"><text x="436" y="53">70%</text><text x="456" y="73">75%</text><text x="356" y="107">50%</text><text x="416" y="127">65%</text><text x="216" y="161">15%</text><text x="336" y="181">45%</text><text x="356" y="215">50%</text><text x="416" y="235">65%</text></g>
<g font-size="13" fill="var(--ink)"><text x="560" y="63">+5 points (+7%)</text><text x="560" y="117">+15 points (+30%)</text><text x="560" y="171">+30 points (+200%)</text><text x="560" y="225">+15 points (+30%)</text></g>
</svg>
<figcaption>Recall@100 by user segment, for TTNN alone (grey) and all five sources blended (magenta). The blend adds 5 points for warm users and 30 points for new users.</figcaption>
</figure>

**The rule.** Multiple sources help new users most: +30 points, +200% relative. They add little for warm users. The blend does not improve TTNN itself. The other sources cover the users that TTNN has no history for. So adding sources beats tuning one model when cold users are a large share of traffic.

**Dashboard targets.** A daily dashboard tracks each segment against a target. Warm users: 75% or more. TTNN alone reaches 70%, so TTNN carries most of it, and blending supplies the last 5 points. Regular users: 65% or more, which needs multiple sources. Cold users: 45% or more, where multiple sources are critical.

**What goes wrong.** Reading only the average gain. The average rises from 50% to 65%, a 30% relative gain, and that looks like a moderate gain for everyone. In fact it is 5 points for warm users and a tripling for new users. A team that judges a new source on warm users alone sees at most 5 points, and so underrates it.

#### Check yourself

1. Walk through why new users gain 30 points from the blend, while warm users gain only 5.
2. A news app grows fast, so new readers are 30% of its traffic and warm readers 70%. TTNN alone reaches 60% for warm readers and 20% for new readers. With more sources, warm readers reach 65% and new readers 50%. How much does overall recall rise, and which segment supplies most of the rise?
3. In this system, average recall rises from about 50% to 65%. Which segment contributes most of that rise: the one with the largest gain per user, or another one? Show the arithmetic.

<details><summary>Answers</summary>

1. For warm users, TTNN has a long history to read and already reaches 70%. The other sources can add only what TTNN misses, and they add 5 points. For new users, TTNN's vector is close to one that millions share, so it reaches 15%. Content and popularity need no history, and item-CF works from the first watch. So they find videos that TTNN cannot, and recall rises from 15% to 45%.
2. Before: 0.7 x 60 + 0.3 x 20 = 42 + 6 = 48.0. After: 0.7 x 65 + 0.3 x 50 = 45.5 + 15 = 60.5. The rise is 12.5 points. Warm readers supply 0.7 x 5 = 3.5 points, and new readers supply 0.3 x 30 = 9.0 points. New readers supply most of it, because they gain the most and they are a large share of traffic.
3. TTNN alone, weighted by traffic: 0.2 x 70 + 0.7 x 50 + 0.1 x 15 = 14 + 35 + 1.5 = 50.5. Blended: 65.0. The rise is 14.5 points. Warm users supply 0.2 x 5 = 1.0, regular users 0.7 x 15 = 10.5, and new users 0.1 x 30 = 3.0. Regular users supply most of the rise, because they are 70% of traffic. New users gain the most per user but are only 10% of traffic. This is the same arithmetic that makes a new-user gain hard to see in the overall number (See A7.3.2).

</details>

*Source: core A4.7 (Why Multiple Sources Matter; Coverage by User Segment; Production Tuning; Two Designs); core A4.7 (Multiple Retrieval Sources); core A7.3 (Core Metrics: Recall@K); qa Q63, Q138; review R01 #18.*

### A7.3.4 Precision@K, ceilings and averaging

**The question.** Precision@K is ranking's user-facing metric: the share of the K shown videos that the user engaged with. What caps it for each user? And what goes wrong when it is averaged over users?

> EXAMPLE: Three users, each shown 10 videos, so K = 10. R counts the videos in the eval set that the user engaged with: the relevant videos available.
>
> | User | Relevant available (R) | Hits in the top 10 | Precision@10 | Cap = min(R, 10) / 10 | Share of the cap |
> |---|---|---|---|---|---|
> | A | 2 | 2 | 0.20 | 0.20 | 100% |
> | B | 10 | 2 | 0.20 | 1.00 | 20% |
> | C | 5 | 3 | 0.30 | 0.50 | 60% |
> | Average | | | 0.233 | | 60% |

The table is built in five steps:

1. **The ranking stage** puts 10 videos in front of each user.
2. **The metric job** counts the hits, the shown videos that the user engaged with. A and B have 2 each, and C has 3.
3. **It divides by K = 10.** So A and B both score 0.20, and C scores 0.30.
4. **It can also compute each user's cap.** A user with R relevant videos can have at most min(R, K) hits in the top K. So the best possible Precision@10 is min(R, 10) / 10. For A the cap is 0.20, so the model did everything possible. For B the cap is 1.00, so the model got a fifth of what was possible.
5. **It averages over users:** (0.20 + 0.20 + 0.30) / 3 = 0.233.

<figure class="viz" id="viz-A7-3-4-caps">
<svg viewBox="0 0 720 196" role="img" aria-label="Precision at 10 for three users, drawn inside each user's cap, the highest value their number of relevant videos allows">
<rect x="130" y="8" width="14" height="12" fill="var(--c2)" fill-opacity="0.7"/><text x="150" y="19" font-size="13" fill="var(--ink)">Precision@10</text>
<rect x="270" y="8" width="14" height="12" fill="var(--c1)" fill-opacity="0.18" stroke="var(--c1)" stroke-dasharray="3 2"/><text x="290" y="19" font-size="13" fill="var(--ink)">cap = min(R, 10) / 10</text>
<g font-size="14" fill="var(--ink)"><text x="0" y="56">User A, R = 2</text><text x="0" y="102">User B, R = 10</text><text x="0" y="148">User C, R = 5</text></g>
<g fill="var(--soft)" stroke="var(--line)"><rect x="130" y="38" width="360" height="26"/><rect x="130" y="84" width="360" height="26"/><rect x="130" y="130" width="360" height="26"/></g>
<g fill="var(--c1)" fill-opacity="0.18" stroke="var(--c1)" stroke-dasharray="3 2"><rect x="130" y="38" width="72" height="26"/><rect x="130" y="84" width="360" height="26"/><rect x="130" y="130" width="180" height="26"/></g>
<g fill="var(--c2)" fill-opacity="0.7"><rect x="130" y="43" width="72" height="16"/><rect x="130" y="89" width="72" height="16"/><rect x="130" y="135" width="108" height="16"/></g>
<g font-size="14" fill="var(--ink)"><text x="500" y="56">0.20 of cap 0.20: 100%</text><text x="500" y="102">0.20 of cap 1.00: 20%</text><text x="500" y="148">0.30 of cap 0.50: 60%</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="130" y="178">0</text><text x="310" y="178">0.5</text><text x="490" y="178">1.0</text></g>
</svg>
<figcaption>Users A and B both score 0.20. For A that is the cap, and for B it is a fifth of the cap. The average Precision@10 of 0.233 cannot show the difference.</figcaption>
</figure>

**State the cap before judging the number.** At R = 3 and K = 10, the cap is 30%. So a Precision@10 of 0.18 is 60% of what is achievable. At R = 40, the cap is 100%, and the same 0.18 is poor. So state the maximum of any number that has one, and only then judge the number.

**Averaging mixes two things.** Each user has a different cap, so the average changes when the model changes. It also changes when users engage with more or fewer videos. Two users can get a perfect model and still score 0.20 and 0.50, because one has 2 relevant videos and the other has 5. The average is correct as a product number, because a user with few relevant videos really does get a worse feed. It is confounded as a model number.

Two fixes give a model number:

- **R-precision** computes precision at K = R for each user. Then every user's cap is 100%.
- **nDCG@K** divides each user's score by that user's best possible score, so it removes the differing caps too (See A7.3.5). Use nDCG to compare models, and Precision@K to describe the product.

**Macro or micro.** Macro averaging computes the metric per user, then averages, so each user counts equally. Micro averaging pools the counts first, so heavy users count more. Example with recall: three users have 2, 10 and 5 relevant videos, and the model finds 2, 4 and 3 of them. Macro recall is (2/2 + 4/10 + 3/5) / 3 = 0.667. Micro recall is (2 + 4 + 3) / (2 + 10 + 5) = 9 / 17 = 0.529. Macro is the usual choice. State which one you used.

**What it cannot see.** Precision@K says nothing about the order inside the K. Hits in slots 1 and 2 and hits in slots 9 and 10 both give a Precision@10 of 0.20. The typical target is 15-25%, depending on the click rate.

**The rule.** Precision@K describes what the user sees. Read it against its cap, min(R, K) / K. Compare models with a normalized metric, because the average of Precision@K moves with engagement as well as with the model.

**What goes wrong.** Average Precision@10 rises from 0.22 to 0.25 after a model change, and a colleague credits the model. The rise can come from the data alone: users had more relevant videos in the new eval window, or the label or user filter changed. The check is to rerun the old model on the new eval set. A rise for the old model too means the data moved.

> PITFALL: Reading a higher average Precision@K as a better model. The average moves with each user's cap, so it rises when users engage more, with no change to the model. Rerun the old model on the same eval set before crediting the new one.

#### Check yourself

1. Users A and B both score Precision@10 = 0.20. Walk through what share of their cap each one reached, and why.
2. A job site shows 20 jobs per page. One user has only 4 matching jobs in their city, and the model puts 3 of them on the page. What are the Precision@20, its cap and the share of the cap?
3. Average Precision@10 rose from 0.22 to 0.25 after a model change. What do you check before crediting the model?

<details><summary>Answers</summary>

1. A has R = 2, so at most 2 of the 10 slots can hold a relevant video, and the cap is 0.20. A's 0.20 is 100% of it. B has R = 10, so the cap is 1.00, and B's 0.20 is 20% of it. The model did everything possible for A and found a fifth of what was possible for B.
2. Precision@20 is 3 / 20 = 0.15. The cap is min(4, 20) / 20 = 0.20. So the model reached 0.15 / 0.20 = 75% of its cap. The 0.15 looks low and is good.
3. Check whether relevant videos per user changed between the two eval windows, and whether the label or the user filter changed. Then rerun the old model on the new eval set. A rise for the old model too means the rise came from the data. nDCG divides by each user's own best score, so it removes the part of the rise that comes from higher caps.

</details>

*Source: core A7.3 (Precision@K (ranking)); qa Q106, Q110.*

### A7.3.5 nDCG@K and MRR

**The question.** How do you score where the hits sit inside the top K, and compare users who have different numbers of relevant videos? And when is MRR, which reads only the first hit, the right metric instead?

> EXAMPLE: One user with 2 relevant videos, and K = 10. Two models each put both videos in the top 10.
>
> | Model | Slots of the 2 hits | Precision@10 |
> |---|---|---|
> | A | 1 and 5 | 0.20 |
> | B | 2 and 3 | 0.20 |
>
> Precision@10 cannot tell the two models apart. nDCG@10 can.

The metric job computes nDCG@10 in five steps:

1. **It gives each slot a discount** of 1 / log2(i + 1) for slot i. Slot 1 gets 1.000, slot 2 gets 0.631, slot 3 0.500, slot 4 0.431 and slot 5 0.387.
2. **It gives each video a gain:** 1 if relevant, 0 if not. Graded gains come later in this topic.
3. **It adds gain x discount over the 10 slots.** This is DCG. For A: 1.000 + 0.387 = 1.387. For B: 0.631 + 0.500 = 1.131.
4. **It computes Ideal DCG,** the DCG of the best possible order for this user: both relevant videos in slots 1 and 2. That is 1.000 + 0.631 = 1.631.
5. **It divides:** nDCG = DCG / Ideal DCG. For A: 1.387 / 1.631 = 0.850. For B: 1.131 / 1.631 = 0.693.

```
discount at slot i = 1 / log2(i + 1)
DCG                = sum over slots of (gain x discount)
nDCG               = DCG / Ideal DCG      # Ideal DCG: this user's relevant videos placed first
```

<figure class="viz" id="viz-A7-3-5-slots">
<div class="ctl"><button type="button" data-p="0">A: hits at 1 and 5</button><button type="button" data-p="1">B: hits at 2 and 3</button><button type="button" data-p="2">Perfect, 5 hits at 1 to 5</button><button type="button" data-p="3">No hits</button></div>
<svg viewBox="0 0 720 270" role="img" aria-label="Ten slots of a ranked list with the relevant ones marked, each slot's discount, and the resulting Precision at 10, DCG, Ideal DCG, nDCG at 10 and reciprocal rank"></svg>
<figcaption>Click a slot to mark or unmark a relevant video. This user's relevant videos are exactly the marked ones, so Ideal DCG puts that many hits in the first slots. Moving a hit down lowers nDCG; Precision@10 changes only with the number of hits.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-3-5-slots'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const D=i=>1/Math.log2(i+1),P=[[1,5],[2,3],[1,2,3,4,5],[]];let H=new Set(P[0]);
const X0=80,SP=63,W=55;
const draw=()=>{const h=[...H].sort((a,b)=>a-b),R=h.length;
let s=`<text x="0" y="18" font-size="14" fill="var(--ink)">Click a slot to mark it relevant. Marked: ${R} of 10.</text>`;
s+=`<text x="0" y="64" font-size="13" fill="var(--mute)">slot</text><text x="0" y="104" font-size="13" fill="var(--mute)">discount</text>`;
for(let i=1;i<=10;i++){const x=X0+(i-1)*SP,on=H.has(i);
s+=`<g data-i="${i}" style="cursor:pointer"><rect x="${x}" y="36" width="${W}" height="44" rx="5" fill="${on?'var(--c2)':'var(--soft)'}" fill-opacity="${on?0.7:1}" stroke="${on?'var(--c2)':'var(--line)'}"/><text x="${x+W/2}" y="64" text-anchor="middle" font-size="14" fill="var(--ink)">${i}</text></g><text x="${x+W/2}" y="104" text-anchor="middle" font-size="13" fill="var(--mute)">${D(i).toFixed(3)}</text>`}
const dcg=h.reduce((a,i)=>a+D(i),0);let id=0;for(let i=1;i<=R;i++)id+=D(i);
const terms=v=>v.length===0?'0':v.length<=5?v.map(i=>D(i).toFixed(3)).join(' + '):'the sum of '+v.length+' discounts';
const ideal=[];for(let i=1;i<=R;i++)ideal.push(i);
const L=[`Precision@10 = ${R} / 10 = ${(R/10).toFixed(2)}`];
if(R===0){L.push('DCG = 0, and Ideal DCG = 0 because there is no relevant video.','nDCG@10 = 0 / 0: undefined. Skip this user and count it.','Reciprocal rank: no first hit.')}
else{L.push(`DCG = ${terms(h)} = ${dcg.toFixed(3)}`,`Ideal DCG = ${terms(ideal)} = ${id.toFixed(3)}   (${R} hits in the first ${R} slots)`,`nDCG@10 = ${dcg.toFixed(3)} / ${id.toFixed(3)} = ${(dcg/id).toFixed(3)}`,`Reciprocal rank = 1 / ${h[0]} = ${(1/h[0]).toFixed(2)}   (first hit in slot ${h[0]})`)}
L.forEach((t,j)=>{s+=`<text x="0" y="${140+j*28}" font-size="14" fill="${j===3&&R>0?'var(--c2)':'var(--ink)'}" font-weight="${j===3&&R>0?700:400}">${t}</text>`});
svg.innerHTML=s;bs.forEach(b=>{const p=P[+b.dataset.p];b.setAttribute('aria-pressed',String(p.length===R&&p.every(i=>H.has(i))))})};
svg.addEventListener('click',e=>{const g=e.target.closest('[data-i]');if(!g)return;const i=+g.dataset.i;if(H.has(i))H.delete(i);else H.add(i);draw()});
bs.forEach(b=>b.addEventListener('click',()=>{H=new Set(P[+b.dataset.p]);draw()}));draw()})();
</script>
</figure>

**Why a log.** The discount drops steeply at the top and flatly further down:

| Slot | 1 | 2 | 10 | 19 | 20 |
|---|---|---|---|---|---|
| 1 / log2(i + 1) | 1.000 | 0.631 | 0.289 | 0.231 | 0.228 |
| 1 / i, for comparison | 1.000 | 0.500 | 0.100 | 0.053 | 0.050 |

Moving a hit from slot 1 to slot 2 loses 0.369. Moving it from slot 19 to slot 20 loses 0.004, because both slots are off screen and their order barely matters. A plain 1 / i falls faster: slot 10 keeps 0.100 of slot 1's credit, against 0.289 under the log.

**Two separate jobs.** nDCG does two things, and each one fixes a different weakness of Precision@K:

| Part of nDCG | What it fixes |
|---|---|
| Discounting | Precision@K cannot tell an early hit from a late one: models A and B both score 0.20 |
| Normalizing, the division by Ideal DCG | Precision@K cannot be compared across users with different numbers of relevant videos |

Only the normalizing removes the differing caps of A7.3.4. Two users with perfect lists show it:

| User | Relevant videos | The model puts them at | Precision@10 | DCG | nDCG |
|---|---|---|---|---|---|
| X | 2 | slots 1 and 2 | 0.20 | 1.631 | 1.00 |
| Y | 5 | slots 1 to 5 | 0.50 | 2.949 | 1.00 |

Both lists are perfect. DCG, which discounts and does not normalize, still favours Y: 2.949 against 1.631. Ideal DCG grows with each user's own count of relevant videos, so the division brings both to 1.00. Normalizing removes the effect of different caps. It does not remove every difference between user groups. So use nDCG to compare models, and Precision@K to describe the product.

> WEAK: These two are easy to confuse: discounting and normalizing. One recorded answer credited the discount with removing the cap problem. The test is the pair above: DCG without the division reads 1.631 against 2.949 for two perfect lists, so discounting alone removes none of the cap problem.

> WEAK: Evaluate the expression before drawing a conclusion. Models A and B were once both reported as nDCG@10 = 0.85. One recorded answer wrote both expressions correctly and called A's numerator "slightly" larger. The values are 0.850 and 0.693, a gap of 0.157, so rounding cannot explain the report, and one of the two numbers is wrong.

**Graded relevance.** nDCG also accepts grades in place of 0 and 1, such as 0 to 3. In this system, click, watch>30s, like and share get increasing grades. Two conventions turn a grade into a gain:

```
linear        gain = grade          grade 3 -> gain 3
exponential   gain = 2^grade - 1    grade 3 -> gain 7    (the common default)
```

Exponential gain weights the single best video far more. Example: three slots hold grades 3, 1 and 0, and a second model swaps the first two to 1, 3, 0. Linear gain gives the swapped list nDCG 2.893 / 3.631 = 0.797. Exponential gain gives it 5.417 / 7.631 = 0.710. So state which convention you used. Two teams that both report "nDCG@10" under different conventions report different quantities. The typical target is nDCG@10 of 0.65-0.75.

**A user with no relevant video.** Every gain is 0, so DCG = 0 and Ideal DCG = 0, and nDCG = 0 / 0 is undefined. No ranking can put a relevant video into a list that holds none. This system skips such users and reports how many it skipped. Scoring them 0 instead lowers the average by the share of empty users: 0.70 becomes 0.49 when 300 of 1,000 users are empty (See A7.2.1). Two runs that skip different counts are not comparable. A metric library may apply either rule by default, so check which one it uses.

**MAP@K, the binary-label relative.** AP@K (average precision at K) reads precision only at the slots of the hits, adds those values, and divides by min(R, K). MAP@K is the mean of AP@K over users with at least one relevant video.

```
AP@K  = (1 / min(R, K)) x sum over hit slots i <= K of Precision@i
MAP@K = mean of AP@K over users with at least one relevant video
```

Example, K = 5. User 1 has R = 3 and hits at slots 1, 3 and 5: (1/1 + 2/3 + 3/5) / 3 = 0.756. User 2 has R = 1 and one hit at slot 2: (1/2) / 1 = 0.500. MAP@5 = (0.756 + 0.500) / 2 = 0.628. Moving user 1's hits to slots 3, 4 and 5 lowers AP@5 to 0.478. Some libraries divide by R instead of min(R, K), so state which one you used.

| | MAP@K | nDCG@K |
|---|---|---|
| Relevance | binary only | graded (0 to 3) |
| Position weight | implicit: a hit raises the precision at every later hit | explicit: 1 / log2(i + 1) |
| Normalizer | min(R, K) | Ideal DCG |
| User 1 above | 0.756 | 0.885 |

The two can rank models differently on the same lists, because their weights differ. This feed has graded labels, so it uses nDCG@K. MAP@K suits binary labels, where every relevant item counts the same.

**MRR.** MRR (mean reciprocal rank) is the mean over users of 1 / (slot of the first relevant video). Three users with first hits at slots 2, 1 and 4 give (0.5 + 1 + 0.25) / 3 = 0.583. MRR ignores everything after the first hit: a list with hits at slots 1 and 2 and a list with hits at slots 1 and 10 both give 1.0. A feed shows 10 videos, and a user may engage with several, so MRR does not fit a feed. It fits two places:

1. **Research evaluation with one held-out answer.** Holding out each user's most recent interaction (leave-one-out) creates exactly one correct answer per user.
2. **Search-like parts of a product,** such as in-app search, autocomplete and looking up a known video. They have one right answer.

**Hit Rate@K** is Recall@K with one relevant item: did the one answer appear in the top K? Under leave-one-out the two are the same number. So papers report Hit Rate and MRR, and production dashboards do not.

**What goes wrong.** Each setting changes the number:

| Mistake | Result |
|---|---|
| Crediting the discount for the cap fix | a team trusts unnormalized DCG across users; X and Y, both perfect, read 1.631 and 2.949 |
| Mixed gain conventions | two "nDCG@10" values for one model differ: 0.797 against 0.710 for the same swap |
| Different rules for empty users | 0.70 against 0.49 for one model |
| MRR on a feed | every hit after the first is ignored |

> KEY: nDCG = DCG / Ideal DCG. The discount gives more credit to early hits: hits at slots 1 and 5 score 0.850, at 2 and 3 score 0.693. The division by Ideal DCG removes each user's cap: two perfect lists both score 1.00. MRR and Hit Rate fit settings with one answer, not a feed.

#### Check yourself

1. One user has 2 relevant videos. Walk through nDCG@10 for hits at slots 1 and 5, and for hits at slots 2 and 3.
2. A video app adds a search box, where each query has one known target video. Which of nDCG@10, Precision@10 and MRR fits best? What does a reciprocal rank of 0.25 mean for one query?
3. Two teams report nDCG@10 of 0.80 and 0.71 for the same model on the same eval set. Name two settings that could explain the gap.

<details><summary>Answers</summary>

1. The discounts are 1.000, 0.631, 0.500, 0.431 and 0.387 for slots 1 to 5. Hits at 1 and 5 give DCG 1.000 + 0.387 = 1.387. Hits at 2 and 3 give 0.631 + 0.500 = 1.131. Ideal DCG puts both hits in slots 1 and 2: 1.631. So nDCG@10 is 1.387 / 1.631 = 0.850 and 1.131 / 1.631 = 0.693. Precision@10 is 0.20 for both.
2. MRR, because each query has one right answer, and MRR reads exactly where that answer appears. A reciprocal rank of 0.25 means the target appeared in slot 4. Precision@10 would be at most 0.10 for every query, and nDCG@10 with one relevant item reduces to the discount of its slot.
3. The gain convention: linear and exponential gains give different values for the same lists. The rule for users with no relevant video: skipping them and scoring them 0 give different averages. A third is the label definition, which changes how many videos count as relevant.

</details>

*Source: core A7.3 (nDCG@K; MAP@K: Mean Average Precision at K; MRR); qa Q107, Q110, Q111; review R02 #46, #47; weakness 06 (two mechanisms inside one metric get fused; reasoning stops one step before the deciding number).*

#### What to remember

- A metric reads the set, the order cut at K, the whole order, or the score values, and it cannot see a change that leaves its input the same. Halving every score changes only log loss, so AUC is reported with log loss.
- Recall@100 = relevant items among the 100 candidates / all relevant items. It measures the whole retrieval system, while ANN recall (the share of the exact-search top 100 that the index returns) measures only the index.
- Evaluate the system that ships, the model plus the ANN index. Exact search overstates recall (illustratively 65% against 61% shipped) and would need 3e14 scores.
- Segments by history: warm 500+ (about 20% of traffic), regular 10-499 (about 70%), new under 10 (about 10%). Blended recall is 75 / 65 / 45, traffic-weighted 65.0. 90 / 66 / 10 also reads about 65%, and a 20-point new-user gain moves the overall number by 2 points. So report "65% overall; 75 / 65 / 45 for warm / regular / new".
- TTNN alone against all sources: warm 70% to 75%, regular 50% to 65%, new 15% to 45%, average 50% to 65%. New users gain the most.
- Name the split. By history depth as above, or by what is cold, where new videos reach 30-40% with TTNN alone and 40-50% blended.
- Precision@K is capped at min(R, K) / K: at R = 3 and K = 10 the cap is 30%, so 0.18 is 60% of achievable. Its average over users moves with engagement as well as with the model: two perfect lists score 0.20 and 0.50.
- nDCG = DCG / Ideal DCG, with discount 1 / log2(i + 1). Hits at slots 1 and 5 score 0.850, at 2 and 3 score 0.693. Only the division by Ideal DCG removes the cap. MRR reads only the first hit, so it does not fit a feed.

## A7.4 Classification metrics

Each head of the ranking model is scored as a binary classifier: it gives every row a probability of being positive. This module asks how metrics that sweep a score cutoff behave when positives are rare, as clicks, watches and engagements are. It comes after A7.3, because A7.3's metrics fill a fixed number of slots, and a classifier's scores can also be used with a cutoff. Topic A7.4.1 separates the two uses and explains why classification metrics sweep every cutoff. Topic A7.4.2 shows that ROC-AUC and PR-AUC differ in one denominator, so one model can read 0.891 and 0.261. Topic A7.4.3 shows which metrics change with the share of positives, and the trap of a downsampled eval set. Topic A7.4.4 explains why ROC-AUC is still reported, and adds per-user AUC. Topic A7.4.5 separates PR-AUC from nDCG@K.

### A7.4.1 Two ways to use a model's scores, and why sweep

**The question.** A product can use a model's scores in two ways. It can fill a fixed number of slots, or act on every item above a score cutoff. Which metrics belong to each way? And why do classification metrics sweep every cutoff instead of measuring at one?

> EXAMPLE: Two models, P and Q, score the same 1,000 items: 100 hits and 900 non-hits. A hit is an item that should be acted on, such as a video the user engages with, or a message that is spam. The product flags the top N items by score. Precision is the share of flagged items that are hits. Recall is the share of all 100 hits that are flagged.
>
> | Top N flagged | P: hits, non-hits | P precision | P recall | Q: hits, non-hits | Q precision | Q recall |
> |---|---|---|---|---|---|---|
> | 50 | 40, 10 | 0.800 | 0.40 | 20, 30 | 0.400 | 0.20 |
> | 200 | 55, 145 | 0.275 | 0.55 | 60, 140 | 0.300 | 0.60 |
> | 500 | 70, 430 | 0.140 | 0.70 | 92, 408 | 0.184 | 0.92 |

**Way 1: fill a fixed number of slots.** A feed has K slots, so the product takes the top K. K comes from the product, not from the model. The denominator of Precision@K is always K, and everything below rank K is invisible. Recall@K, Precision@K and nDCG@K work this way (See A7.3).

**Way 2: pick a score cutoff.** The product acts on every item above a cutoff, such as blocking every message that scores above 0.9. The number of items acted on changes with the cutoff, so precision changes at every cutoff. No single cutoff suits every product. So the metric sweeps every cutoff, draws a curve, and takes the area under it. ROC-AUC and PR-AUC work this way (See A7.4.2).

The two ways meet at one point. Precision@K is the precision at the cutoff where exactly K items are flagged. In the example, P's precision at the top 50 is its Precision@50, 0.800. PR-AUC is the area under the whole curve.

| | Way 1: fixed slots | Way 2: swept cutoff |
|---|---|---|
| The cutoff comes from | the product's slot count | every value, swept |
| Reads | the top K only | all candidates |
| Answers | is what the user sees good? | can the model separate hits from non-hits? |
| If 10 slots become 20 | the metric no longer describes the product | unchanged |

**Why sweep.** The cutoff decision happens in four steps, and the model takes part in none of them:

1. **The model team** delivers scores. The cutoff is not part of the model.
2. **The product owner** picks the cutoff later, from a product constraint: "review 500 a day", "catch 95% of violations", "fill 10 slots". Each product picks a different one.
3. **One cutoff can rank the models either way,** because their curves cross. At the top 50, P wins on precision, 0.800 against 0.400. At the top 200 they are about tied, 0.275 against 0.300. At the top 500, Q wins on recall, 0.92 against 0.70.
4. **An evaluation at one default cutoff** reports one of these points. Suppose the default score cutoff of 0.5 happens to flag about 200 items. Then the evaluation reports "about the same". A product that reviews 500 items a day and ships P loses 22 points of recall.

<figure class="viz" id="viz-A7-4-1-cross">
<div class="ctl"><button type="button" data-k="50">Top 50 flagged</button><button type="button" data-k="200">Top 200 flagged</button><button type="button" data-k="500">Top 500 flagged</button></div>
<svg viewBox="0 0 720 204" role="img" aria-label="Precision and recall of models P and Q when the product flags the top 50, 200 or 500 of 1,000 items"></svg>
<figcaption>The same two models at three cutoffs. P wins at 50 flagged, the two are about tied at 200, and Q wins at 500. A single area under the curve gives one ranking and cannot show this crossing.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-4-1-cross'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const D={50:[[40,10],[20,30]],200:[[55,145],[60,140]],500:[[70,430],[92,408]]},H=100,M=['P','Q'];
const draw=k=>{const d=D[k],pr=d.map(m=>m[0]/k),rc=d.map(m=>m[0]/H);
let s=`<text x="0" y="20" font-size="14" fill="var(--ink)">1,000 items: 100 hits and 900 non-hits. The product acts on the top ${k}.</text>`;
s+=`<text x="190" y="50" font-size="13" fill="var(--mute)">precision = hits flagged / ${k}</text><text x="470" y="50" font-size="13" fill="var(--mute)">recall = hits flagged / 100</text>`;
d.forEach((m,i)=>{const y=62+i*40;s+=`<text x="0" y="${y+17}" font-size="14" fill="var(--ink)">${M[i]}: ${m[0]} hits, ${m[1]} non-hits</text>`;
[[190,pr[i],pr[i].toFixed(3)],[470,rc[i],rc[i].toFixed(2)]].forEach(([x,v,t])=>{s+=`<rect x="${x}" y="${y}" width="180" height="24" fill="var(--soft)" stroke="var(--line)"/><rect x="${x}" y="${y}" width="${180*v}" height="24" fill="${i?'var(--c1)':'var(--c2)'}" fill-opacity="0.6"/><text x="${x+186}" y="${y+17}" font-size="14" fill="var(--ink)">${t}</text>`})});
const v=k===50?[`At the top 50, P wins on precision: ${pr[0].toFixed(3)} against ${pr[1].toFixed(3)}.`,'A team that reviews 50 items a day should ship P.']:k===200?[`At the top 200 the two are about tied: precision ${pr[0].toFixed(3)} against ${pr[1].toFixed(3)}.`,`Recall is ${rc[0].toFixed(2)} against ${rc[1].toFixed(2)}.`]:[`At the top 500, Q wins on recall: ${rc[1].toFixed(2)} against ${rc[0].toFixed(2)}.`,`A team that reviews 500 a day and ships P loses ${Math.round(100*(rc[1]-rc[0]))} points of recall.`];
s+=`<text x="0" y="168" font-size="14" fill="var(--ink)">${v[0]}</text><text x="0" y="192" font-size="14" fill="var(--ink)">${v[1]}</text>`;
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.k===k)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.k)));draw(50)})();
</script>
</figure>

**The rule.** Develop with the area, and operate with the curve. AUC ranks dozens of candidate models with one number, so it suits development. One number cannot show a crossing. So once the operating point is known, read the curve at that point. A report of AUC without the operating point leaves out the number that describes what users get.

**What goes wrong.** Three mistakes follow from mixing up the two ways:

1. **Comparing at a default cutoff.** The evaluation picks one point on each curve, and that point may not be the product's. In the example, shipping P to a team that reviews 500 a day costs 22 points of recall.
2. **Keeping a Way 1 metric after the product changes.** The feed grows from 10 slots to 20, and the dashboard still reports Precision@10. That number no longer describes what users see. ROC-AUC and PR-AUC stay valid, because they never used K.
3. **Expecting the imbalance problem everywhere.** Way 2 metrics change with the share of positives (See A7.4.2). Way 1 metrics do not have that problem, because their denominator is pinned at K.

> KEY: The cutoff is a product decision, made after the model. Fixed-slot metrics measure one product's K. Swept metrics measure how well the model separates hits from non-hits over every cutoff. A crossing between two models shows only on their curves.

#### Check yourself

1. A product flags the top 500 items. Walk through why one AUC number cannot choose between P and Q for it, and what does.
2. A moderation team can review 50 items a day. A fraud team must catch at least 90% of all fraud. Using the table, which model does each team ship?
3. The feed changes from 10 slots to 20. Which reported metrics must change, and which stay valid?

<details><summary>Answers</summary>

1. AUC sums each model's performance over every cutoff into one number, so it gives one ranking for all products. P and Q cross: P is better at the top 50, Q at the top 500. The product's operating point is the top 500, so read the curves there: Q's recall is 0.92 against P's 0.70. Ship Q.
2. The moderation team flags 50 a day, so it compares precision at the top 50: P's 0.800 against Q's 0.400. It ships P. The fraud team needs recall of at least 0.90. Only Q reaches it in the table, with 0.92 at the top 500, so it ships Q.
3. Precision@10, Recall@10 and nDCG@10 must change to K = 20, because K comes from the product. ROC-AUC and PR-AUC stay valid, because they sweep every cutoff and never used K.

</details>

*Source: core A7.4 (Two Ways to Use a Model's Scores; Why Sweep the Threshold at All); qa Q101, Q114, Q119.*

### A7.4.2 ROC-AUC vs PR-AUC: one denominator

**The question.** One model reads ROC-AUC 0.891 and PR-AUC 0.261 on the same eval set. Both numbers sweep the same cutoffs over the same scores. Why do they differ so much, and how is each one read?

At any cutoff, every row falls into one of four cells. A hit is a positive row, such as a click. A non-hit is a negative row.

| | Flagged (score above the cutoff) | Not flagged |
|---|---|---|
| Hit | TP, true positive | FN, false negative |
| Non-hit | FP, false positive | TN, true negative |

> EXAMPLE: The reference case. One model scores 1,000,000 rows with 2% positives: 20,000 hits and 980,000 non-hits. Four cutoffs, from strict to loose:
>
> | Cutoff | Recall (TPR) | FPR | TP | FP | Precision |
> |---|---|---|---|---|---|
> | high | 0.20 | 0.005 | 4,000 | 4,900 | 44.9% |
> | mid | 0.50 | 0.03 | 10,000 | 29,400 | 25.4% |
> | low | 0.80 | 0.15 | 16,000 | 147,000 | 9.8% |
> | very low | 0.95 | 0.40 | 19,000 | 392,000 | 4.6% |
>
> ROC-AUC = 0.891 and PR-AUC = 0.261.

The metric job builds the two curves in four steps:

1. **It sweeps the cutoff** and counts TP, FP, TN and FN at each value.
2. **For the ROC curve, it computes two rates.** TPR = TP / (TP + FN) is the share of hits that are flagged. It is the same number as recall. FPR = FP / (FP + TN) is the share of non-hits that are flagged.
3. **For the PR curve, it computes** precision = TP / (TP + FP), the share of flagged rows that are hits, against recall.
4. **It takes the area under each curve.** ROC-AUC is the area under TPR against FPR. PR-AUC is the area under precision against recall.

```
FPR       = FP / (FP + TN)     divides by all non-hits
precision = TP / (TP + FP)     divides by all flagged rows
```

**The whole difference is one denominator.** Both formulas put false positives on top. FPR divides them by all non-hits, FP + TN. Precision compares them with all flagged rows, TP + FP. At 2% positives, TN is enormous and TP is small. So the same false positives are a small share of one denominator and most of the other. At the "low" cutoff, 147,000 false positives read as FPR = 147,000 / 980,000 = 0.15. They also read as precision = 16,000 / 163,000 = 9.8%, because 147,000 of the 163,000 flagged rows are wrong. A team that reports FPR 0.15 as a small error rate ships a model where nine of every ten flagged items are wrong.

<figure class="viz" id="viz-A7-4-2-denominator">
<div class="ctl"><button type="button" data-c="0">high</button><button type="button" data-c="1">mid</button><button type="button" data-c="2">low</button><button type="button" data-c="3">very low</button></div>
<svg viewBox="0 0 720 340" role="img" aria-label="The ROC curve and the PR curve of one model at 2 percent positives, with the selected cutoff marked on both, and two bars showing the false positives as a share of all non-hits and of all flagged rows"></svg>
<figcaption>Choose a cutoff. The same false positives are divided by all non-hits for FPR, and compared with all flagged rows for precision. The dashed lines are a random model: the diagonal for ROC, and a flat line at the prevalence, 0.02, for PR.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-4-2-denominator'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const C=[['high',.20,.005],['mid',.50,.03],['low',.80,.15],['very low',.95,.40]],P=20000,N=980000;
const n=v=>String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g,',');
const pr=C.map(c=>c[1]*P/(c[1]*P+c[2]*N));
const roc=[[0,0]].concat(C.map(c=>[c[2],c[1]]),[[1,1]]),prc=[[0,pr[0]]].concat(C.map((c,i)=>[c[1],pr[i]]),[[1,P/(P+N)]]);
const plot=(x0,pts,ttl,xl,yl,base,k)=>{const X=v=>x0+170*v,Y=v=>210-170*v;let s=`<text x="${x0}" y="18" font-size="14" font-weight="700" fill="var(--ink)">${ttl}</text><text x="${x0-8}" y="46" text-anchor="end" font-size="13" fill="var(--mute)">1</text><text x="${x0-8}" y="214" text-anchor="end" font-size="13" fill="var(--mute)">0</text><text x="${x0+170}" y="228" text-anchor="middle" font-size="13" fill="var(--mute)">1</text><text x="${x0+85}" y="244" text-anchor="middle" font-size="13" fill="var(--mute)">${xl}</text><text x="${x0+4}" y="34" font-size="13" fill="var(--mute)">${yl}</text>`;
s+=`<line x1="${x0}" y1="40" x2="${x0}" y2="210" stroke="var(--line)"/><line x1="${x0}" y1="210" x2="${x0+170}" y2="210" stroke="var(--line)"/>`+base(X,Y);
s+=`<polyline fill="none" stroke="var(--c1)" stroke-width="2.5" points="${pts.map(p=>X(p[0])+','+Y(p[1])).join(' ')}"/><circle cx="${X(pts[k+1][0])}" cy="${Y(pts[k+1][1])}" r="6" fill="var(--c2)"/>`;return s};
const draw=k=>{const c=C[k],TP=c[1]*P,FP=c[2]*N,FL=TP+FP;
let s=plot(50,roc,'ROC curve, area 0.891','FPR','TPR',(X,Y)=>`<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="var(--mute)" stroke-dasharray="4 4"/>`,k);
s+=plot(285,prc,'PR curve, area 0.261','recall','precision',(X,Y)=>`<line x1="${X(0)}" y1="${Y(.02)}" x2="${X(1)}" y2="${Y(.02)}" stroke="var(--mute)" stroke-dasharray="4 4"/>`,k);
const T=[`Cutoff: ${c[0]}`,`TP ${n(TP)}, FN ${n(P-TP)}`,`FP ${n(FP)}, TN ${n(N-FP)}`,'FPR = FP / all non-hits',`= ${n(FP)} / ${n(N)} = ${c[2]}`,'precision = TP / all flagged',`= ${n(TP)} / ${n(FL)} = ${(100*TP/FL).toFixed(1)}%`];
T.forEach((t,j)=>{s+=`<text x="492" y="${46+j*24}" font-size="14" font-weight="${j===0?700:400}" fill="${j===4?'var(--c3)':j===6?'var(--c2)':'var(--ink)'}">${t}</text>`});
const bar=(y,lab,parts,txt)=>{let x=180,r=`<text x="0" y="${y+17}" font-size="14" fill="var(--ink)">${lab}</text>`;parts.forEach(([w,col])=>{r+=`<rect x="${x}" y="${y}" width="${520*w}" height="24" fill="${col}" fill-opacity="0.45" stroke="var(--line)"/>`;x+=520*w});return r+`<text x="186" y="${y+17}" font-size="14" fill="var(--ink)">${txt}</text>`};
s+=bar(262,`all ${n(N)} non-hits`,[[FP/N,'var(--c3)'],[1-FP/N,'var(--soft)']],`FP ${n(FP)} = ${(100*FP/N).toFixed(1)}% of this bar`);
s+=bar(298,`all ${n(FL)} flagged`,[[FP/FL,'var(--c3)'],[TP/FL,'var(--c4)']],`FP ${n(FP)} = ${(100*FP/FL).toFixed(1)}% of this bar`);
s+=`<text x="0" y="336" font-size="13" fill="var(--mute)">Orange: false positives. Green: true positives. Grey: true negatives.</text>`;
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.c===k)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.c)));draw(2)})();
</script>
</figure>

**Read each area against a random model.** A random model gives every row a random score:

| Metric | A random model scores | Why |
|---|---|---|
| ROC-AUC | 0.5, at any prevalence | at any cutoff, the share of hits flagged equals the share of non-hits flagged, so TPR = FPR and the curve is the diagonal |
| PR-AUC | the prevalence of the eval set | random flags are a random subset, and a random subset has the prevalence's share of hits at every cutoff |

So ROC-AUC 0.891 against a 0.5 baseline says nothing about precision. PR-AUC 0.261 against a 0.02 baseline is 13 times random, so the model is useful. The same 0.26 at 40% positives is below random, because the baseline there is 0.40. So always report the prevalence beside PR-AUC. A reader without it can abandon a working project, or ship a model worse than random.

ROC-AUC also has a direct reading. It equals the probability that the model scores a randomly chosen hit above a randomly chosen non-hit. A random scorer gets 0.5 by symmetry, whatever the counts.

**Two details about baselines:**

- **ROC-AUC below 0.5 usually means a bug.** The model ranks non-hits above hits more often than chance. Inverted labels, a flipped sign or swapped columns cause this. Flip the sign of a 0.35, and it reads 0.65.
- **Use a random model as the baseline, not a constant one.** A model that gives every row the same score has no cutoff to sweep, so its PR curve is degenerate. The prevalence baseline comes from random scores.

**Four rates, two independent.** The confusion matrix gives four rates over the true classes:

| Rate | Formula | Other names | Relation |
|---|---|---|---|
| TPR | TP / (TP + FN) | recall, sensitivity | |
| FNR | FN / (FN + TP) | miss rate | 1 - TPR |
| FPR | FP / (FP + TN) | fall-out | |
| TNR | TN / (TN + FP) | specificity | 1 - FPR |

So the ROC curve already holds all four. At the "low" cutoff there are 16,000 TP, 4,000 FN, 147,000 FP and 833,000 TN, so TPR 0.80, FNR 0.20, FPR 0.15 and TNR 0.85.

**F1** = 2 x P x R / (P + R), where P is precision and R is recall. It is low when either one is low. On the reference case it reads 0.277, 0.337, 0.175 and 0.088 from the high cutoff to the very low one, so it picks the mid cutoff. It has three limits:

1. It weighs precision and recall equally. That is a product decision, made by choosing the metric. F-beta weights recall beta times as much.
2. It uses precision, so it changes with prevalence, as PR-AUC does.
3. It ignores TN, and it scores one cutoff. So it suits a classifier at a fixed cutoff, such as an abuse filter. A ranking head is used across the whole order, so F1 does not suit it.

> WEAK: Compute the count, not only the rate. A fraud model scores 500,000 transactions a day, 1% fraudulent. At its cutoff it catches 70% of the fraud with FPR 0.08. So TP = 0.70 x 5,000 = 3,500, and FP = 0.08 x 495,000 = 39,600. Precision is 3,500 / 43,100 = 8.1%. "FPR is only 8%" and "we wrongly block 39,600 customers a day" are the same fact. A comparative word such as "low" where a number belongs is the signal to compute.

**The rule.** Read ROC-AUC against 0.5 and PR-AUC against the prevalence. Report PR-AUC with the prevalence beside it. At a chosen cutoff, compute the counts of false positives, not only FPR.

**What goes wrong.** Each misreading has a cost:

| Misreading | Result |
|---|---|
| FPR 0.15 read as a small error rate | 147,000 wrong flags, nine in every ten flagged items |
| PR-AUC 0.26 read with no prevalence | judged "bad" at 2% positives, where it is 13 times random |
| ROC-AUC 0.35 read as a poor model | a sign bug left in place; flipped, it reads 0.65 |

**The same pattern elsewhere: A/B tests.** Treat an A/B test as a classifier. Its input is an experiment, and "positive" means the test declares the result significant (See B2.1.2).

| Test term | Classifier rate | Value used here |
|---|---|---|
| alpha (Type I error) | FPR over experiments with no real effect | 0.05 |
| 1 - alpha | TNR | 0.95 |
| beta (Type II error) | FNR over experiments with a real effect of the minimum detectable size | 0.20 |
| power = 1 - beta | TPR at that effect size | 0.80 |

The precision of the tests then depends on prevalence too: on how many tested ideas really work. Illustrative: 100 of 1,000 experiments have a real effect. The test finds 80 of them, and it also flags 45 of the 900 with no effect. So 80 / 125 = 64% of significant results are real, although alpha is 5%. This is the same denominator effect as FPR against precision.

> KEY: FPR divides false positives by all non-hits, and precision compares them with all flagged rows. At 2% positives, 147,000 false positives are FPR 0.15 and 90% of everything flagged. ROC-AUC's random baseline is 0.5; PR-AUC's is the prevalence.

#### Check yourself

1. Walk through the "low" cutoff of the reference case: compute FPR and precision from the counts, and say why they look so different.
2. A spam filter runs on 1,000,000 emails a day, 5% spam. At its cutoff it catches 90% of spam with FPR 0.02. How many legitimate emails does it block a day, and what is its precision?
3. Two teams report AUC 0.35. One reported ROC-AUC, the other PR-AUC at 20% positives. What can you say about each?

<details><summary>Answers</summary>

1. FPR = 147,000 / 980,000 = 0.15, because it divides by all non-hits. Precision = 16,000 / (16,000 + 147,000) = 16,000 / 163,000 = 9.8%, because it compares with all flagged rows. Non-hits are 98% of the data, so the FPR denominator is huge. The flagged rows are mostly false positives, so precision is low.
2. There are 50,000 spam and 950,000 legitimate emails. TP = 0.90 x 50,000 = 45,000. FP = 0.02 x 950,000 = 19,000. So it blocks 19,000 legitimate emails a day, and precision is 45,000 / 64,000 = 70.3%.
3. ROC-AUC 0.35 is below the 0.5 baseline, which usually means a bug. Check for inverted labels or a flipped sign: flipped, it reads 0.65. PR-AUC 0.35 at 20% positives is 1.75 times the 0.20 baseline, so the model is better than random. At 40% positives the same 0.35 would be worse than random.

</details>

*Source: core A7.4 (Classification Metrics: ROC-AUC vs PR-AUC; TNR, FNR and F1, and How Alpha, Beta and Power Map onto Them; ROC-AUC Is Invariant to Class Balance. PR-AUC Is Not); qa Q81, Q84, Q113, Q116, Q117; review R01 #6; review R02 #47; weakness 06 (reasoning stops one step before the deciding number).*

### A7.4.3 Class balance and the downsampling trap

**The question.** The share of positives in an eval set is called its prevalence. Which metrics change when the prevalence changes, with the model unchanged? And why does an eval set with downsampled negatives mislead?

> EXAMPLE: The model of A7.4.2 at its "low" cutoff: recall 0.80 and FPR 0.15. The 20,000 hits stay the same. Only the number of non-hits changes.
>
> | Non-hits in the eval set | Prevalence | TP | FP | TPR | FPR | Precision |
> |---|---|---|---|---|---|---|
> | 20,000 (downsampled, 1 in 49 kept) | 50% | 16,000 | 3,000 | 0.80 | 0.15 | 84.2% |
> | 980,000 (production) | 2% | 16,000 | 147,000 | 0.80 | 0.15 | 9.8% |
> | 1,960,000 (doubled) | 1.0% | 16,000 | 294,000 | 0.80 | 0.15 | 5.2% |
>
> TPR and FPR stay the same in every row. Precision ranges from 84.2% to 5.2%.

The eval job computes each rate from its own counts, in four steps:

1. **It counts TP and FN inside the hits.** The hits did not change, so TP stays 16,000, and TPR = 16,000 / 20,000 = 0.80 in every row.
2. **It counts FP and TN inside the non-hits.** Doubling the non-hits doubles both FP and TN, because the model flags the same share of them. So FPR = FP / (FP + TN) stays 0.15.
3. **It divides TP by TP + FP for precision.** TP comes from the hits and FP from the non-hits. Doubling the non-hits doubles FP and leaves TP alone. So precision falls from 0.098 to 0.052.
4. **It sweeps every cutoff.** Each point of the ROC curve keeps its place, so ROC-AUC stays 0.891. Each point of the PR curve moves, so PR-AUC changes.

```
TPR       = TP / (TP + FN)     denominator: the hits only
FPR       = FP / (FP + TN)     denominator: the non-hits only
precision = TP / (TP + FP)     denominator: both classes mixed
```

**The general rule.** TPR and FPR are within-class rates. Each one counts inside one class, so the ratio between the classes cancels out of both. Precision mixes both classes in one denominator, so the ratio does not cancel. So ROC-AUC does not change with the class ratio, and PR-AUC does. The same holds for a random model: at 2% hits and at 50% hits, its TPR equals its FPR at every cutoff, while its precision equals the prevalence.

<figure class="viz" id="viz-A7-4-3-balance">
<div class="ctl"><button type="button" data-n="20000">20,000 non-hits</button><button type="button" data-n="98000">98,000</button><button type="button" data-n="490000">490,000</button><button type="button" data-n="980000">980,000</button><button type="button" data-n="1960000">1,960,000</button></div>
<svg viewBox="0 0 720 268" role="img" aria-label="The same model scored on eval sets with 20,000 hits and a varying number of non-hits: ROC-AUC, TPR and FPR stay fixed while precision and PR-AUC change with the prevalence"></svg>
<figcaption>Only the number of non-hits changes; the model and its four cutoffs stay the same. PR-AUC is the trapezoid area over those four cutoffs. 1,960,000 non-hits give a prevalence of 1.01%, so PR-AUC reads 0.159 there. At exactly 1% it reads 0.158 (See A7.4.4).</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-4-3-balance'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const T=[.20,.50,.80,.95],F=[.005,.03,.15,.40],P=20000;
const n=v=>String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g,',');
const draw=N=>{const pr=T.map((t,i)=>t*P/(t*P+F[i]*N)),prev=P/(P+N),xs=[0].concat(T,[1]),ys=[pr[0]].concat(pr,[prev]);
let a=0;for(let i=0;i<5;i++)a+=(xs[i+1]-xs[i])*(ys[i]+ys[i+1])/2;
let s=`<text x="0" y="20" font-size="14" fill="var(--ink)">20,000 hits and ${n(N)} non-hits: prevalence ${(100*prev).toFixed(prev<0.02?2:1)}%</text>`;
const W=560,tot=P+N;s+=`<rect x="0" y="32" width="${W*P/tot}" height="20" fill="var(--c4)" fill-opacity="0.6"/><rect x="${W*P/tot}" y="32" width="${W*N/tot}" height="20" fill="var(--soft)" stroke="var(--line)"/><text x="${W+10}" y="47" font-size="13" fill="var(--mute)">green: hits</text>`;
const rows=[['TPR at the low cutoff','0.80',0,'var(--ink)'],['FPR at the low cutoff','0.15',0,'var(--ink)'],['ROC-AUC','0.891',0,'var(--ink)'],['precision at the low cutoff',(100*pr[2]).toFixed(1)+'%',pr[2],'var(--c2)'],['PR-AUC',a.toFixed(3),a,'var(--c2)'],['random PR-AUC = prevalence',prev.toFixed(3),prev,'var(--mute)']];
rows.forEach((r,j)=>{const y=84+j*28;s+=`<text x="0" y="${y}" font-size="14" fill="var(--ink)">${r[0]}</text><text x="240" y="${y}" font-size="14" font-weight="700" fill="${r[3]}">${r[1]}</text>`;
if(j>2){s+=`<rect x="320" y="${y-14}" width="300" height="18" fill="var(--soft)" stroke="var(--line)"/><rect x="320" y="${y-14}" width="${300*r[2]}" height="18" fill="${j===5?'var(--mute)':'var(--c2)'}" fill-opacity="0.6"/>`}
else s+=`<text x="320" y="${y}" font-size="13" fill="var(--mute)">same at every class ratio</text>`});
s+=`<text x="0" y="256" font-size="14" fill="var(--ink)">PR-AUC is ${(a/prev).toFixed(1)} times its random baseline.${N===980000?' This is production.':N===20000?' Production reads 0.261.':''}</text>`;
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.n===N)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.n)));draw(980000)})();
</script>
</figure>

**The trap: downsampled negatives.** Downsampling keeps every positive and a fraction of the negatives, to save storage or compute. It raises the prevalence, so it raises precision and PR-AUC, and it leaves ROC-AUC alone. In the example, keeping 1 in 49 of the non-hits leaves 20,000 of them. At the "low" cutoff precision reads 84.2% on that eval set and 9.8% in production. PR-AUC reads about 0.90 against 0.261. A team that trusts the downsampled number ships the model and then finds live precision under 10%. Nothing is wrong with the model or with the metric. The eval set has the wrong class ratio.

Two fixes give the production number:

1. **Evaluate at the true class ratio.** Keep every negative in the eval set, or sample both classes at the same rate.
2. **Reweight the negatives back to their real frequency.** Each kept negative counts 49 times, because 1 in 49 was kept. The 3,000 false positives then count as 147,000, and precision returns to 16,000 / 163,000 = 9.8%.

> WEAK: These two are easy to confuse: the class ratio in production, and the class ratio of an eval set after resampling. The rule "use PR-AUC on imbalanced data" describes production. An eval set that keeps every positive and 1 in 50 negatives turns 20,000 positives and 980,000 negatives into 20,000 and 19,600, a prevalence of 50.5%. The imbalance is gone, so the rule's premise is gone, and ROC-AUC is the trustworthy number. Before applying a rule with a condition, state the condition and test it against the case: "is this eval set still imbalanced?"

**What goes wrong.** Each mistake gives a wrong number:

| Mistake | Result |
|---|---|
| PR-AUC on a downsampled eval set | 0.90 reported, 0.261 in production; precision 84.2% offline, 9.8% live |
| PR-AUC compared across two eval sets with different prevalence | the same model reads 0.261 at 2% and 0.159 with twice the negatives |
| "Use PR-AUC on imbalanced data" applied to a 50.5% eval set | trust placed in the corrupted number and taken from the clean one |

**The same pattern elsewhere.** A moderation classifier reports PR-AUC 0.30 on an eval set that is 25% violations. In production 0.5% of items are violations. On the eval set the random baseline is 0.25, so 0.30 is only 1.2 times random. The number says nothing about precision at 0.5%. Rescore at the production ratio, or reweight the negatives, and report ROC-AUC beside it. Training sets are downsampled in the same way, for a different reason, and there it changes the predicted probabilities (See A2.3.2).

> KEY: TPR and FPR each count inside one class, so ROC-AUC does not change with the class ratio. Precision mixes the classes, so PR-AUC does. An eval set with downsampled negatives inflates precision from 9.8% to 84.2%; reweight the negatives or use the true ratio.

#### Check yourself

1. Walk through why doubling the non-hits leaves FPR at 0.15 and halves precision from 0.098 to 0.052.
2. To save storage, an eval set keeps every positive and 1 in 50 negatives. It reports ROC-AUC 0.88 and PR-AUC 0.79. Which can you trust, and what happens after you ship?
3. A medical test is checked on 500 sick and 500 healthy patients, and its precision is 90%. In the clinic, 1 patient in 100 is sick. Which of its sensitivity (TPR), its specificity (TNR) and its precision carry over to the clinic?

<details><summary>Answers</summary>

1. FPR counts inside the non-hits. Doubling them doubles FP from 147,000 to 294,000 and doubles TN too, so the share flagged stays 0.15. Precision divides TP by TP + FP. TP stays 16,000, because the hits did not change, and FP doubles. So precision goes from 16,000 / 163,000 = 0.098 to 16,000 / 310,000 = 0.052.
2. Trust ROC-AUC. Keeping 1 in 50 negatives turns a 2% set into about 50% positives, so PR-AUC measures a class ratio that production does not have. Precision falls after shipping: in the reference case, 84.2% on a downsampled set against 9.8% in production at the same cutoff. Rescore PR-AUC at the true ratio, or reweight each kept negative by 50.
3. Sensitivity and specificity carry over, because each counts inside one class. Precision does not, because it mixes the classes. The eval set was 50% sick and the clinic is 1% sick. So a much larger share of the flagged patients will be healthy. With equal classes, 90% precision means TPR is 9 times FPR. At 1% sick, precision is then 0.01 / (0.01 + 0.99 / 9) = 8.3%.

</details>

*Source: core A7.4 (ROC-AUC Is Invariant to Class Balance. PR-AUC Is Not; Classification Metrics: ROC-AUC vs PR-AUC); core A2.3 (Ranking Training Data: Impressions, Negatives and Downsampling); qa Q113, Q118, Q120; review R01 #6; review R02 #48; weakness 06 (a rule applied outside the conditions that make it true).*

### A7.4.4 Why ROC-AUC is still needed

**The question.** PR-AUC shows the cost of false positives at the real prevalence, and ROC-AUC does not. So why report ROC-AUC at all? And what does AUC miss when the rows come from many users?

> EXAMPLE: The model of A7.4.2, unchanged, scored in two months. In the second month positives fall from 2% to 1% of rows. Each cutoff keeps its TPR and FPR.
>
> | Cutoff (TPR, FPR) | Precision at 2% | Precision at 1% |
> |---|---|---|
> | high (0.20, 0.005) | 44.9% | 28.8% |
> | mid (0.50, 0.03) | 25.4% | 14.4% |
> | low (0.80, 0.15) | 9.8% | 5.1% |
> | very low (0.95, 0.40) | 4.6% | 2.3% |
> | PR-AUC | 0.261 | 0.158 |
> | ROC-AUC | 0.891 | 0.891 |

A monthly dashboard reads these numbers in four steps:

1. **The dashboard reports PR-AUC each month.** It falls from 0.261 to 0.158, a drop of 39%.
2. **A reader suspects a model regression,** because nothing on the dashboard says the prevalence moved.
3. **ROC-AUC stays at 0.891,** because TPR and FPR each count inside one class (See A7.4.3).
4. **So the pair says the model ranks as well as before, and positives got rarer.** This is base-rate drift: the rate of the label changes (See A2.5.1). PR-AUC alone cannot tell "the model got worse" from "positives got rarer".

**Six reasons to keep ROC-AUC.** Each one is a cost of PR-AUC:

1. **Prevalence drifts, and PR-AUC changes with it,** as in the example.
2. **The eval set may not carry production's class ratio,** as with downsampled negatives (See A7.4.3).
3. **Comparison across datasets.** Two markets, two quarters, a published benchmark: ROC-AUC is comparable across them, and PR-AUC is not.
4. **A fixed baseline is readable alone.** ROC-AUC 0.88 means something on its own. PR-AUC 0.79 does not, until someone supplies the prevalence. The prevalence is usually lost by the time the number reaches a slide.
5. **ROC-AUC has a direct reading** as ranking quality: the chance that a random hit scores above a random non-hit, with no reference to a cutoff.
6. **The pair locates the problem,** where one number cannot:

| ROC-AUC | PR-AUC | Meaning | Action |
|---|---|---|---|
| high | low against the prevalence | the model ranks well, and the imbalance makes it unusable at this cutoff | change the operating point or the candidate pool |
| low | low | the model does not rank well | fix the model |
| unchanged | dropped | the prevalence changed | nothing is wrong with the model |

**Where PR-AUC is the better metric.** At low prevalence, the useful part of the ROC curve covers only a narrow range of FPR near 0. In the reference case, the ROC area between FPR 0 and 0.03 is 0.009, about 1% of the 0.891. Yet precision in that region ranges from 44.9% to 25.4%. So a change there barely changes ROC-AUC and changes PR-AUC a lot. Illustrative: raise the TPR of the high cutoff from 0.20 to 0.40, with FPR still 0.005. ROC-AUC goes from 0.891 to 0.894. PR-AUC goes from 0.261 to 0.357, because precision at that cutoff rises from 44.9% to 62.0%. A model with ROC-AUC 0.891 and 9.8% precision at its operating point is the failure that PR-AUC exists to catch.

| Use | For |
|---|---|
| ROC-AUC | tracking a model over time; comparing across datasets or segments; telling a model change from a prevalence change |
| PR-AUC, with the prevalence | deciding whether the model is usable at production prevalence |

**Global AUC against per-user AUC.** Both AUCs above pool every row. Global AUC counts the share of (click, non-click) pairs that the model orders correctly, over all logged rows. Most of those pairs hold rows from two different users. Serving never compares two users: it sorts the candidates of one request for one user. So only pairs inside one user change what any user sees.

> EXAMPLE: Two users, three rows each. U1 clicked rows a and b, and not c. U2 clicked row d, and not e or f. The model uses no video feature: it gives each row its user's click rate, 0.67 for U1's rows and 0.33 for U2's. A tied pair counts as half correct.
>
> | | (click, non-click) pairs | Correct | AUC |
> |---|---|---|---|
> | Global | 3 x 3 = 9 | a and b above e and f: 4. Ties a-c, b-c, d-e, d-f: 4 x 0.5 = 2. d below c: 0 | 6 / 9 = 0.67 |
> | U1 alone | 2 x 1 = 2 | ties a-c, b-c: 1 | 0.50 |
> | U2 alone | 1 x 2 = 2 | ties d-e, d-f: 1 | 0.50 |

Global AUC 0.67 reads as a useful model. For ranking one user's feed, it is a random model. A model that learns only "U1 clicks more than U2" orders many cross-user pairs correctly, so global AUC rises. Inside each user the order does not change, so no feed changes.

**Per-user AUC** (GAUC, grouped AUC) computes AUC inside each user, then averages:

```
GAUC = sum over users u of (w_u x AUC_u) / sum over users u of w_u
       w_u = the user's impressions or clicks, or 1 for an unweighted mean
```

- **Weights.** Impression or click weights make a user with 3 rows count less than a user with 3,000. State which weight you used.
- **Users with one class.** A user with only clicks, or only non-clicks, has no pair, so AUC_u is undefined. Skip the user and report how many were skipped. nDCG@K and MAP@K use the same rule for a user with no relevant video (See A7.3.5).
- **Per request.** Grouping by request instead of by user matches serving more closely, because one request is one sorted list.

GAUC does not see everything. A shift that affects all of one user's rows still changes the probability values, and those values feed calibration and the blend of the three heads (See A7.5.1). So report GAUC beside log loss, not instead of it.

**The rule.** Report ROC-AUC and PR-AUC together, with the prevalence beside PR-AUC. For a ranking head, report per-user AUC beside global AUC.

**What goes wrong.** Each single number misses a case:

| Report | What it misses |
|---|---|
| PR-AUC alone | a 39% drop from 0.261 to 0.158 with the model unchanged |
| ROC-AUC alone | 9.8% precision at the operating point behind 0.891 |
| Global AUC alone | a gain that comes only from differences between users; per-user AUC stays flat, and the A/B test is flat too (See A7.1.3) |

> KEY: ROC-AUC tracks the model, and PR-AUC with its prevalence says whether the model is usable. The pair separates a model change from a prevalence change. For ranking, compute AUC inside each user, because serving sorts one user's candidates at a time.

#### Check yourself

1. PR-AUC fell from 0.261 to 0.158 between two months, and ROC-AUC stayed at 0.891. Walk through what changed and what did not.
2. A job site ranks jobs for each search query. A new model raises global AUC from 0.74 to 0.77, and AUC computed per query stays at 0.70. What did the model learn, and will job seekers see better lists?
3. Two markets report PR-AUC 0.30 and 0.20 for the same model. Can you say where the model works better? What would you compare instead?

<details><summary>Answers</summary>

1. ROC-AUC uses TPR and FPR, which count inside one class each, so it stayed. The model ranks as well as before. PR-AUC uses precision, which mixes the classes. Positives fell from 2% to 1%, so at each cutoff false positives became a larger share of the flagged rows, and precision fell. So the prevalence changed and the model did not.
2. It learned differences between queries, such as which queries have more applications overall. That orders more cross-query pairs, so global AUC rises. Inside each query the order did not improve, so per-query AUC stays at 0.70, and job seekers see the same lists.
3. No. PR-AUC depends on each market's prevalence, so the two numbers have different baselines. Compare ROC-AUC across the markets, and read each PR-AUC as a multiple of its own market's prevalence.

</details>

*Source: core A7.4 (Why ROC-AUC Is Still Needed; Global AUC vs Per-User AUC (GAUC)); core A2.5 (Drift Names and How They Map; Drift: Kinds and Detection); qa Q115; review R02 #46.*

### A7.4.5 PR-AUC vs nDCG@K

**The question.** PR-AUC and nDCG@K both score a ranked list, and both read only the order, not the score values. So what separates them, and what does a change in one and not the other tell you?

> EXAMPLE: One user, a long ranked list, and 3 relevant videos. Two models agree on the top 10.
>
> | Model | Slots of the 3 relevant videos | AP (whole list) | nDCG@10 |
> |---|---|---|---|
> | A | 1, 3 and 11 | 0.6465 | 0.7039 |
> | B | 1, 3 and 50 | 0.5756 | 0.7039 |
>
> nDCG@10 cannot tell the two apart. AP can.

AP (average precision) is the usual estimate of PR-AUC for a ranked list. The metric job computes it for model A in three steps:

1. **It walks down the list** and stops at each relevant video.
2. **At each stop, it computes the precision so far:** the share of the slots up to here that hold a relevant video. At slot 1 that is 1/1. At slot 3 it is 2/3. At slot 11 it is 3/11.
3. **It averages these precisions over the relevant videos,** not over all slots: (1 + 0.667 + 0.273) / 3 = 0.6465. For model B the third stop is at slot 50, with precision 3/50, so AP is (1 + 0.667 + 0.060) / 3 = 0.5756.

nDCG@10 adds the discounts of the relevant videos inside the top 10 only: 1.000 for slot 1 and 0.500 for slot 3. Ideal DCG puts the 3 videos in slots 1 to 3: 1.000 + 0.631 + 0.500 = 2.131. So both models score 1.500 / 2.131 = 0.7039 (See A7.3.5). Slot 11 and slot 50 are both outside the 10.

<figure class="viz" id="viz-A7-4-5-truncation">
<div class="ctl"><label for="s7245">Slot of the third relevant video</label><input type="range" id="s7245" min="4" max="50" step="1" value="11"><output id="o7245"></output></div>
<svg viewBox="0 0 720 230" role="img" aria-label="A ranked list of 50 slots with relevant videos at slots 1, 3 and a movable third slot; AP reads the whole list and nDCG at 10 reads only the first 10 slots"></svg>
<figcaption>Relevant videos sit at slots 1 and 3, and the slider moves the third. Inside the top 10, both metrics change. Past slot 10, nDCG@10 stays at 0.7039 while AP keeps falling.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-4-5-truncation'),svg=f.querySelector('svg'),r=f.querySelector('#s7245'),o=f.querySelector('#o7245');
const D=i=>1/Math.log2(i+1),ID=D(1)+D(2)+D(3);
const draw=()=>{const k=+r.value,h=[1,3,k];o.textContent=String(k);
const ap=(1/1+2/3+3/k)/3,dcg=h.filter(i=>i<=10).reduce((a,i)=>a+D(i),0),nd=dcg/ID;
let s=`<rect x="34" y="34" width="132" height="40" fill="none" stroke="var(--c1)" stroke-width="2" stroke-dasharray="5 3"/><text x="34" y="26" font-size="13" fill="var(--c1)">nDCG@10 reads slots 1-10</text><text x="700" y="26" text-anchor="end" font-size="13" fill="var(--mute)">AP reads all 50 slots</text>`;
for(let i=1;i<=50;i++){const x=38+(i-1)*13,on=h.includes(i);s+=`<rect x="${x}" y="40" width="10" height="28" fill="${on?'var(--c2)':'var(--soft)'}" fill-opacity="${on?0.8:1}" stroke="var(--line)"/>`;if(i===1||i===10||i===20||i===30||i===40||i===50)s+=`<text x="${x+5}" y="90" text-anchor="middle" font-size="13" fill="var(--mute)">${i}</text>`}
const L=[[`AP = (1/1 + 2/3 + 3/${k}) / 3 = ${ap.toFixed(4)}`,'var(--c3)'],[`nDCG@10 = ${dcg.toFixed(3)} / ${ID.toFixed(3)} = ${nd.toFixed(4)}`,'var(--c1)'],[k<=10?`Slot ${k} is inside the top 10, so both metrics count it.`:`Slot ${k} is outside the top 10, so only AP counts it.`,'var(--ink)']];
L.forEach((t,j)=>{s+=`<text x="0" y="${130+j*28}" font-size="14" font-weight="${j<2?700:400}" fill="${t[1]}">${t[0]}</text>`});
s+=`<text x="0" y="214" font-size="13" fill="var(--mute)">Magenta: relevant videos. Ideal DCG puts all 3 in slots 1 to 3.</text>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Truncation separates them, and reordering does not.** Both metrics are rank-based. Moving a relevant video earlier raises AP. It also raises nDCG@K whenever the new slot is inside the top K. So two models that differ only in the order of their top slots differ in both metrics. Four of the ten ways to place 2 relevant videos among 5 slots show it:

| Relevant slots | AP | nDCG@3 |
|---|---|---|
| 1 and 2 | 1.000 | 1.000 |
| 1 and 3 | 0.833 | 0.920 |
| 2 and 3 | 0.583 | 0.693 |
| 4 and 5 | 0.325 | 0.000 |

What separates them is how much of the list each one reads:

| | PR-AUC (AP) | nDCG@K |
|---|---|---|
| Reads | the whole ranked list | only the top K |
| Labels | binary only | graded |
| User-facing | no | yes: K is what the user sees |
| Question | does the model separate hits from non-hits anywhere in the list? | are the best videos in the visible window, near its top? |

**Two estimators of one area.** "PR-AUC" and "average precision" are used for the same thing, and they are two estimators of one area. AP adds the precision at each positive. A trapezoid under the PR curve joins the measured points with straight lines, and it reads optimistic when the curve has few points. `sklearn.metrics.average_precision_score` computes AP, and it is the one to use.

**Reading the pair.** A change in one and not the other says where in the list the change happened:

| AP | nDCG@K | Meaning |
|---|---|---|
| up | up | a real improvement, and it reaches the user |
| up | flat | an improvement below rank K. It is real and users do not see it. Usually a retrieval or deep-ranking gain |
| flat | up | the top K improved, and something deeper got worse. The model can ship, and it still got worse below rank K |
| down | up | the model fits the visible window at the cost of the rest. Check whether it exploits position bias |

**The rule.** Report AP to check that the model separates hits from non-hits over the whole list. Report nDCG@K to check what the user sees. Read them together to locate a change.

**What goes wrong.** Reporting nDCG@10 alone misses every change below rank 10: models A and B both read 0.7039, and AP shows 0.6465 against 0.5756. A retrieval change that lifts many relevant videos from rank 50 to rank 15 raises AP and leaves nDCG@10 the same. Reporting AP alone cannot show whether the gain reached the 10 slots that users see.

> PITFALL: "PR-AUC measures the scores, nDCG measures the ordering." Both measure the ordering. What differs is how much of the list each one reads. A related wrong claim is that PR-AUC is not position-weighted. AP has no explicit discount like 1 / log2(i + 1), and it is still position-sensitive: moving a positive earlier raises the precision at that positive.

> KEY: AP and nDCG@K both read only the order. AP reads the whole list; nDCG@K reads the top K. A third relevant video at slot 11 or at slot 50 gives the same nDCG@10, 0.7039, and AP of 0.6465 against 0.5756.

#### Check yourself

1. Walk through AP for relevant videos at slots 1, 3 and 11, then at 1, 3 and 50. Why does nDCG@10 not change?
2. A product-search page shows 20 results. A new model raises AP from 0.41 to 0.45, and nDCG@20 stays at 0.62. Where did the improvement happen, and will shoppers notice it?
3. A colleague says "AP ignores position, so use nDCG when order matters." What is wrong with this?

<details><summary>Answers</summary>

1. AP stops at each relevant video and computes the precision so far: 1/1, 2/3 and 3/11. The average over the 3 relevant videos is 0.6465. At slot 50 the third precision is 3/50, so AP is 0.5756. nDCG@10 adds discounts only for slots 1 to 10. Slots 11 and 50 are both outside, so both lists give DCG 1.500, Ideal DCG 2.131 and nDCG@10 0.7039.
2. Below rank 20. AP reads the whole list, so it rose. nDCG@20 reads only the 20 shown results, so it stayed flat. Shoppers see the same first page, so they will not notice it. The gain may matter to a later page or a later stage.
3. AP is position-sensitive: moving a relevant item earlier raises the precision at that item, so AP rises. It has no explicit discount, and it reads the whole list. Use nDCG@K because it reads only what the user sees and accepts graded labels.

</details>

*Source: core A7.4 (Ranking Metrics: PR-AUC vs nDCG@K); qa Q83 (and its SUPERSEDED note).*

#### What to remember

- A product either fills K slots (Recall@K, Precision@K, nDCG@K) or acts on every item above a score cutoff (ROC-AUC, PR-AUC). The cutoff is a product decision, and two models' curves can cross: P wins at the top 50, Q at the top 500.
- FPR divides false positives by all non-hits, and precision compares them with all flagged rows. At 2% positives, 147,000 false positives are FPR 0.15 and 9.8% precision: ROC-AUC 0.891 and PR-AUC 0.261 for one model.
- A random model scores ROC-AUC 0.5 at any prevalence, and PR-AUC equal to the prevalence. 0.261 at 2% is 13 times random; 0.26 at 40% is below random. ROC-AUC below 0.5 usually means a bug.
- At a chosen cutoff, compute the counts: FPR 0.08 at 1% fraud means 39,600 legitimate transactions blocked a day and 8.1% precision.
- TPR and FPR count inside one class, so ROC-AUC ignores the class ratio. Precision mixes the classes, so downsampled negatives inflate it from 9.8% to 84.2%. Use the true ratio, or reweight the negatives.
- "Use PR-AUC on imbalanced data" is about production. An eval set with all positives and 1 in 50 negatives is 50.5% positive, so trust ROC-AUC there.
- Report both: an unchanged model reads PR-AUC 0.261 at 2% and 0.158 at 1%, with ROC-AUC 0.891 at both. For ranking, add per-user AUC: global AUC 0.67 can be 0.50 inside every user.
- AP and nDCG@K both read the order. Truncation separates them: a third relevant video at slot 11 or 50 gives nDCG@10 0.7039 both times and AP 0.6465 against 0.5756.
