## A8.4 Releasing a model

A7 decides whether a new model is better. This module covers how a model reaches production safely, and how it is taken back when it fails. It comes after the latency modules, because a release must also fit the budget: the checklist checks the ranker's 100ms before release day. Topic A8.4.1 gives the release checklist, phase by phase, from training to production. Topic A8.4.2 covers the model registry that serving reads from. Topic A8.4.3 covers the canary, the gradual rollout after a ship decision, and rollback. Topic A8.4.4 covers monitoring and upkeep after launch.

### A8.4.1 Release checklist: from training to release day


**The question.** What must be checked before, during and after shipping a ranker?

Six groups of checks: before training, during training, after training, calibration, at serving, and in production. Most of them are taught elsewhere in these notes, and each row points to its topic.

> EXAMPLE: The checklist for one ranker release. The model is saved as ranking_v2_2026-09-01.

**Before training.**

| Check | Value | Taught in |
|---|---|---|
| Data pipeline tested | features extracted and normalized, no NaN | See A5.4.1 |
| Train, validation and test split created | split by time | See A2.6.1 |
| Hyperparameters set | lr 0.001, batch 256, weight decay 0.001 on the dense layers | See A5.4.8 |
| Optimizer chosen | AdamW for the dense layers, row-wise Adagrad for the embedding tables | See B1.5.4 |
| Loss weights set | 2.0 / 3.3 / 50.0, with no pos_weight on top | See A5.4.4 |

**During training.**

| Check | Value | Taught in |
|---|---|---|
| Loss curves | decrease smoothly | - |
| Per-head metrics | AUC and log loss for each head | See A5.2.1 |
| Gradient norms | per layer, against the last good run: a 10x jump or a fall toward 0 is the signal | See B1.3.1 |
| Dead units | under about 5%; about 50% zeros is normal | See B1.2.2 |
| Overfitting | train loss much lower than validation loss is the sign | See A5.4.8 |

**After training.**

| Check | Value | Taught in |
|---|---|---|
| Test set | evaluate on the held-back test period | See A2.6.1 |
| Saved model | versioned, for example ranking_v2_2026-09-01 | - |
| Results | a written performance summary | - |

**Calibration.**

| Check | Value | Taught in |
|---|---|---|
| Calibrators refit | after every retrain, on fresh held-out data at the real positive rate | See A5.5.2 |
| Calibrators versioned | each with its model | See A5.5.2 |
| Daily check per head | mean predicted probability against the observed rate | See A5.5.2 |
| One change at a time | recalibrate first, then re-tune the blend weights in a separate change | See A5.5.3 |

**Serving.**

| Check | Value | Taught in |
|---|---|---|
| Model latency | under 100ms | See A8.1.3 |
| Numerical stability | no NaN or inf in the outputs | See B1.1.2 |
| A/B test infrastructure | ready before the release | See A5.5.4 |
| Monitoring dashboards | up before the release | See A8.7.3 |

**Production.**

| Check | Value | Taught in |
|---|---|---|
| Latency | alert above 120ms | See A8.1.3 |
| User metrics | CTR, watch time and engagement rate | See A8.7.3 |
| Retraining | the ranker retrains weekly | See A8.5.1 |
| Rollback plan | roll back to the previous model if metrics drop | See A8.4.3 |

Three rows carry numbers that were wrong in earlier notes or that are easy to get wrong.

1. **Loss weights with no pos_weight on top.** The task weights and pos_weight both correct the rarity of engagement. Used together, they count an engagement positive about 2,450 times instead of about 50 (See A5.4.4).
2. **Dead units under about 5%.** This check replaced a line about "ReLU zeros", which mixed the share of zeros with the dead-unit rate (See B1.2.2).
3. **The rollback plan.** If metrics drop more than 2%, on-call is alerted and the previous model is restored in about 2 minutes (See A8.4.3). On-call is the engineer assigned to respond to alerts at that hour.

> FIXED: An earlier checklist chose AdamW for the whole ranker. It added an L2 term "lambda" to the loss, and it asked for gradient norms "in the 0.01-0.1 band". The embedding tables use row-wise Adagrad with no weight decay. AdamW applies weight decay inside the optimizer step, so the loss has no L2 term. The 0.01-0.1 band was this model's observed range, not a rule, so the norms are compared with the last good run.

**The rule.** Each phase has its own checks, and each check has a number to compare against. Run the checks of one phase before moving to the next phase.

**What goes wrong.**

- Stacking pos_weight on the loss weights counts each engagement positive about 2,450 times instead of about 50.
- Checking the share of zeros instead of the dead-unit rate misses dead units. In B1.2.2, 20% dead units raised the share of zeros only from 50% to 60%.
- Shipping without a rollback plan leaves no fast way back when metrics drop more than 2%. The plan restores the previous model in about 2 minutes.
- Reusing an old calibrator after the retrain leaves the blend reading wrong values, and no rank metric shows it.

#### Check yourself

1. Walk through the during-training checks for a new ranker. For each one, say what failure it would catch.
2. A fraud team copies this checklist for its model, which blocks transactions above a score threshold. Which item must they add, and why?
3. Two days after a release, DAU is 2.5% below its level before the release, and latency is normal. What does the checklist tell you to do first?

<details><summary>Answers</summary>

1. Smooth loss curves catch unstable training. Per-head AUC and log loss catch a head whose ranking got worse (AUC) or whose values drifted (log loss). Per-layer gradient norms that jump by an order of magnitude, or fall toward 0, against the last good run catch exploding or vanishing gradients. A dead-unit rate above about 5% catches dead ReLUs. A train loss much lower than the validation loss catches overfitting.
2. Calibration. The threshold reads the score as a probability, so the score must be calibrated. The team should refit a calibrator at every retrain and version it with the model. It should also compare the mean predicted probability with the observed rate daily. A model trained with pos_weight 20 scores a transaction with a real 31% fraud chance at about 0.90. So an uncalibrated threshold blocks many legitimate transactions.
3. The rollback plan. DAU fell more than 2%, which is both the rollback condition and a critical alert. So on-call is paged, and the previous model is restored in about 2 minutes. The bad model's metrics are kept for the post-mortem. Debugging comes after the rollback, starting with the question of A5.6.1: did offline validation drop too?

</details>

*Source: core A8.4 (Production Checklist); core A5.6 (Debugging Deep Network Issues); core A5.4 (Task Weighting Strategies); core A7.5 (How to calibrate a head); core A8.4 (Retraining Schedule; Model Deployment; Deployment Workflow); review R02 #19, R02 #20.*

### A8.4.2 Train -> publish -> serve: the model registry

**The question.** Training ends with a file of weights. What exactly ships to the serving fleet, which checks must it pass first, and how does a serving node switch to it and back?

A model registry answers all three. A model registry is a store of model versions. Each version sits under a tag, such as ranking_v2_2026-09-01, together with everything needed to reproduce its scores. Serving loads models only from the registry. So a rollback means pointing serving at an older tag.

> EXAMPLE: The ranker's registry on the Monday after a weekly retrain. The two older tags are illustrative.
>
> | Tag | State |
> |---|---|
> | ranking_v2_2026-08-18 | kept ready: two versions back |
> | ranking_v2_2026-08-25 | live: serves all traffic |
> | ranking_v2_2026-09-01 | new: trained on Sunday, waiting at the gates |

The new version moves from training to serving in five steps.

1. **The training job exports the inference model.** Training holds more than serving needs. AdamW keeps 2 extra values per weight, m and v, and serving uses neither. Dropout is switched off, and BatchNorm is folded into the next linear layer (See A8.2.3). So the export holds only the weights, in the form the forward pass reads.
2. **The publish job writes the version to the registry,** under its tag, with its bundle. The bundle is the set of files that must travel with the weights. The table below lists them.
3. **The registry runs four validation gates.** The offline metrics must be at or above the live version's. The outputs must contain no NaN or inf. Each head's calibration ratio must be near 1.0. The calibration ratio is the mean predicted probability divided by the observed rate (See A8.7.2). Finally, a load test must stay under the ranker's 100ms budget (See A8.1.3). A failed gate blocks the publish, and the live version keeps serving.
4. **Each serving node loads and warms the new version.** The node loads it beside the old one. It then sends dummy requests through it before it takes any traffic. The first requests on a cold model are slow, because memory is not yet allocated and the kernels and caches are empty. Then a health check runs: a fixed input must give the recorded output. The release continues with shadow mode and the canary (See A8.4.3).
5. **The registry keeps the last N versions ready.** A rollback is then a config change that points traffic at the previous tag. That change takes about 2 minutes.

<figure class="viz" id="viz-A8-4-2-registry">
<svg viewBox="0 0 720 300" role="img" aria-label="The path of a model version from the training job through export, the registry and its gates to a serving node, with the registry's tags and the rollback path to the previous tag">
<defs><marker id="arr-A8-4-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker><marker id="arr-A8-4-2b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>
<text x="4" y="18" font-size="14" font-weight="700" fill="var(--ink)">From training job to serving node</text>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<rect x="4" y="36" width="122" height="76" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="65" y="56" font-weight="700">1. training job</text><text x="65" y="76" fill="var(--mute)">weights, m and v,</text><text x="65" y="94" fill="var(--mute)">dropout on</text>
<rect x="148" y="36" width="122" height="76" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="209" y="56" font-weight="700">2. export</text><text x="209" y="76" fill="var(--mute)">weights only,</text><text x="209" y="94" fill="var(--mute)">BatchNorm folded</text>
<rect x="292" y="36" width="130" height="76" rx="8" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<text x="357" y="56" font-weight="700">3. registry</text><text x="357" y="76" fill="var(--mute)">tag + bundle,</text><text x="357" y="94" fill="var(--mute)">then 4 gates</text>
<rect x="444" y="36" width="122" height="76" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="505" y="56" font-weight="700">4. serving node</text><text x="505" y="76" fill="var(--mute)">load beside old,</text><text x="505" y="94" fill="var(--mute)">warm, health check</text>
<rect x="588" y="36" width="128" height="76" rx="8" fill="var(--soft)" stroke="var(--line)" stroke-dasharray="5 4"/>
<text x="652" y="56" font-weight="700">then</text><text x="652" y="76" fill="var(--mute)">shadow, canary,</text><text x="652" y="94" fill="var(--mute)">A/B test</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A8-4-2)"><path d="M127 74 H145"/><path d="M271 74 H289"/><path d="M423 74 H441"/><path d="M567 74 H585"/></g>
<text x="4" y="146" font-size="13" font-weight="700" fill="var(--ink)">bundle stored with the weights</text>
<g font-size="13" fill="var(--ink)"><text x="4" y="168">- feature schema and version</text><text x="4" y="188">- one calibrator per head</text><text x="4" y="208">- downsampling rate w, label window</text><text x="4" y="228">- retrieval: item tower and its index</text><text x="4" y="248">- data window, metrics, code commit</text></g>
<text x="292" y="146" font-size="13" font-weight="700" fill="var(--ink)">tags in the registry</text>
<rect x="292" y="156" width="200" height="28" rx="4" fill="var(--soft)" stroke="var(--line)"/><text x="302" y="175" font-size="13" fill="var(--mute)">v2_2026-08-18  ready</text>
<rect x="292" y="190" width="200" height="28" rx="4" fill="var(--c1)" fill-opacity="0.2" stroke="var(--c1)"/><text x="302" y="209" font-size="13" fill="var(--ink)">v2_2026-08-25  live</text>
<rect x="292" y="224" width="200" height="28" rx="4" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/><text x="302" y="243" font-size="13" fill="var(--ink)">v2_2026-09-01  new</text>
<path d="M505 113 V204 H496" fill="none" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#arr-A8-4-2b)"/>
<text x="514" y="160" font-size="13" fill="var(--c2)">rollback after 09-01 is</text><text x="514" y="178" font-size="13" fill="var(--c2)">live: back to 08-25,</text><text x="514" y="196" font-size="13" fill="var(--c2)">about 2 minutes</text>
<text x="292" y="284" font-size="13" fill="var(--mute)">A failed gate blocks the publish. The live tag keeps serving.</text>
</svg>
<figcaption>The new version is published with its bundle, gated in the registry, and warmed on each serving node before any user sees it. The dashed magenta path is the rollback: a config change back to a tag that is still loaded and ready.</figcaption>
</figure>

**What the bundle holds, and why.** Each item in the bundle prevents one failure.

| Stored with the weights | What goes wrong without it |
|---|---|
| the feature schema and transformation version | serving feeds features in another order or scale. This is training-serving skew, and it raises no error (See A2.6.5) |
| one calibrator per head | an old calibrator on new logits gives the blend wrong probabilities, while AUC is unchanged (See A5.5.2) |
| the negative downsampling rate w and the label window | the downsampling correction runs with the wrong w, so every pCTR is wrong |
| for retrieval: the item tower version and the index built with it | a user tower and an index from different versions: queries search the wrong space (See A4.6.6) |
| the training data window, the metrics and the code commit | the result cannot be reproduced or compared |

The w row works like this. Negative downsampling keeps every click and each non-click with probability w = 0.093 (See A2.3.2). So the click head trains at about 50% clicks. A correction step maps the head's output p back to the real rate:

```
pCTR = w x p / (w x p + 1 - p)
w = 0.093, p = 0.50   ->   pCTR = 0.085    # the real click rate
w = 0.186, p = 0.50   ->   pCTR = 0.157    # a wrong w, about 1.8x too high
```

Suppose the bundle carries a w of 0.186 from an older pipeline (an illustrative error). Then an average video's pCTR reads 0.157 instead of 0.085. AUC does not change, because the correction keeps the order of the scores. The calibration gate catches it, because the ratio reads well above 1.0.

**The failure attached: parts that share a representation ship as one registry entry.** The retrieval user tower, the item embeddings and the ANN index are one unit. Suppose on-call rolls back the user tower alone. The index still holds vectors from the new item tower. So the old user tower searches a space it was not trained with. It returns wrong neighbors, and nothing raises an error.

> PITFALL: Counting on a 2-minute rollback that needs a re-export or an index rebuild. Such a rollback takes as long as a release. The 2 minutes hold only when the previous version is still loaded and ready. So the rollback path is tested in drills before release day (See A8.4.3).

**The rule.** Ship one versioned artifact that holds everything needed to reproduce its scores. Let the gates decide whether it may serve. Keep the previous versions loaded, so a rollback is a config change.

**What goes wrong.**

- Weights shipped without their feature schema give training-serving skew with no error.
- A new model shipped with the old calibrators gives the blend wrong values, and AUC does not show it.
- A wrong w in the bundle makes every pCTR wrong: 0.157 instead of 0.085 in the example.
- A user tower rolled back without its index searches the wrong space.
- A model served cold makes its first requests slow, so the node warms it before it takes traffic.

#### Check yourself

1. Walk through what happens between Sunday's training job and the first live request scored by ranking_v2_2026-09-01. Name the component that acts at each step.
2. A fraud team adds a merchant-risk feature with a new scaler, retrains, and copies only the new weight file to the servers. What goes wrong, and which bundle item prevents it?
3. A bad retrieval release goes out. On-call rolls back the user tower and leaves the new index. What do users get, and what should the rollback have restored?

<details><summary>Answers</summary>

1. The training job exports the inference model: weights only, dropout off, BatchNorm folded, no m and v. The publish job writes it to the registry under its tag, with its bundle. The registry runs the four gates: offline metrics at or above the live version, no NaN or inf, calibration ratio near 1.0 per head, and a load test under 100ms. Each serving node loads the version beside the old one, warms it with dummy requests and runs the health check. Then shadow mode and the canary follow, and only the canary sends real users to it.
2. The servers feed the merchant-risk feature without the new scaling, or in a different position. That is training-serving skew, and it raises no error, so the fraud scores are quietly wrong. The feature schema and transformation version in the bundle prevent it, because serving reads the schema that matches the weights.
3. Users get wrong neighbors with no error. The index holds vectors from the new item tower, and the old user tower searches that space as if it were its own. The rollback should restore the whole unit from one registry entry: the user tower, the item embeddings and the index built with them.

</details>

*Source: core A8.4 (Train -> Publish -> Serve: the Model Registry; Model Deployment; Deployment Workflow); core A8.2 (Training Model vs Inference Model); core A2.3 (negative downsampling correction); core A4.6 (Recompute vs Retrain); review R02 #47, R02 #48.*

### A8.4.3 Canary, gradual rollout and rollback

**The question.** A new ranker has passed the registry gates. In what order does it reach users, what does each step check, and how is it taken back when something breaks?

The order is fixed. Each step is cheaper than the next, and each step needs what the step before produced.

> EXAMPLE: ranking_v2_2026-09-01 on its way to 10M daily users.
>
> | Step | Share of users who see it | How long | What it checks |
> |---|---|---|---|
> | 1. Offline validation | 0% | before release | nDCG, recall, per-head AUC and log loss on the test set |
> | 2. Registry gates | 0% | before release | metrics, NaN, calibration, load test (See A8.4.2) |
> | 3. Shadow mode | 0%: it scores a copy of live requests | before the canary | latency on real payloads, errors, feature skew, scores |
> | 4. Canary | 1% | 1 hour | crashes, errors, latency |
> | 5. A/B test | 10% for hours 1-24, then 50% | two weeks | quality, against a control arm |
> | 6. Ship decision | 50% | after the test | the result, read with the decision rules |
> | 7. Launch ramp | 50% -> 100% | after the decision | latency, errors, capacity |
> | 8. Post-launch monitoring | 100% | weeks to months | the metrics match the test; long-term effects |

Follow the eight steps in order.

1. **The evaluation job validates offline.** It computes nDCG, recall, and each head's AUC and log loss on the test set. This step costs no traffic, so it runs first.
2. **The registry gates the published version** (See A8.4.2). Every later step deploys this versioned artifact, and every rollback returns to the previous one.
3. **The serving layer runs the model in shadow mode.** It sends a copy of each live request to the new model. The new model scores it, and its output is logged and never served. Users see only the current model's list. So shadow mode finds latency, errors and skew with no user exposed.
4. **The release engineer runs the canary.** On release day the model is deployed to staging, and smoke tests check basic functions. Then 1% of traffic goes to the new model for 1 hour. On-call watches crashes, errors and latency. 1% of 10M DAU is 100k users per day, and one hour sees only a fraction of them. The canary is also the first phase of the A/B test.
5. **The experiment system runs the A/B test.** The treatment ramps to 10% for hours 1-24, then holds 50/50 against the current model for two weeks (See A7.8.5). Quality is measured here, against a control arm.
6. **The team makes the ship decision.** It reads the result with the decision rules (See A7.10.1).
7. **The launch ramp moves the treatment from 50% to 100%.** It watches latency, errors and capacity. The new model now serves twice the traffic it served in the test, so a capacity problem can appear only now.
8. **Post-launch monitoring starts,** and a small holdback keeps the old model for a share of users (See A8.4.4).

Step through the sequence. Each step shows how many users see the new model, and what the step can and cannot check.

<figure class="viz" id="viz-A8-4-3-release">
<div class="ctl"><button type="button" data-s="0">1</button><button type="button" data-s="1">2</button><button type="button" data-s="2">3</button><button type="button" data-s="3">4</button><button type="button" data-s="4">5</button><button type="button" data-s="5">6</button><button type="button" data-s="6">7</button><button type="button" data-s="7">8</button></div>
<svg viewBox="0 0 720 248" role="img" aria-label="The eight release steps in a row, the share of users served by the new model at the chosen step, and what that step checks and cannot check"></svg>
<figcaption>The release sequence for one ranker. Press a step. The bar shows the share of users served by the new model. Steps 1 to 3 expose no user, and quality is measured only from step 5.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A8-4-3-release'),svg=f.querySelector('svg');
const S=[
['offline',[0],'before release','nDCG, recall, per-head AUC and log loss on the test set','how users respond to the new list'],
['gates',[0],'before release','metrics at or above live, no NaN, calibration near 1.0, load test','real payloads and user response'],
['shadow',[0],'before the canary; it scores a copy of live requests','p99 on real payloads, NaN and timeouts, feature skew, score shift','user response: every logged click answers the current list'],
['canary',[1],'1 hour','crashes, errors, latency','quality: one hour measures the novelty response'],
['A/B test',[10,50],'10% for hours 1-24, then 50/50 for two weeks','quality: primary metrics and guardrails against a control arm','effects that build over months'],
['decision',[50],'after the test','the test result, read with the decision rules','nothing new: it reads the result of step 5'],
['ramp',[50,100],'after the decision','latency, errors and capacity at twice the test traffic','quality, which step 5 already measured'],
['monitor',[100],'week 1, month 1, and a holdback for months','metrics match the test; long-term metrics and churn','nothing hidden, if each check runs on time']];
const X0=150,W=540,bx=i=>4+i*89.5;
const draw=k=>{let h=`<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">Step ${k+1} of 8: ${S[k][0]}</text>`;
S.forEach((s,i)=>{const on=i===k,x=bx(i);h+=`<rect x="${x}" y="34" width="84" height="34" rx="6" fill="${on?'var(--c2)':'var(--soft)'}" fill-opacity="${on?0.2:1}" stroke="${on?'var(--c2)':'var(--line)'}" stroke-width="${on?2:1}"/><text x="${x+42}" y="56" text-anchor="middle" font-size="13" fill="var(--ink)"${on?' font-weight="700"':''}>${i+1} ${s[0]}</text>`});
const sh=S[k][1],last=sh[sh.length-1];
h+=`<text x="8" y="112" font-size="13" fill="var(--ink)">new model serves</text><rect x="${X0}" y="96" width="${W}" height="24" rx="4" fill="var(--soft)" stroke="var(--line)"/>`;
if(sh.length>1)h+=`<rect x="${X0}" y="96" width="${Math.max(3,W*sh[0]/100)}" height="24" rx="4" fill="var(--c2)" fill-opacity="0.7"/>`;
h+=`<rect x="${X0}" y="96" width="${Math.max(3,W*last/100)}" height="24" rx="4" fill="var(--c2)" fill-opacity="${sh.length>1?0.3:0.7}"/>`;
[0,25,50,75,100].forEach(p=>{h+=`<line x1="${X0+W*p/100}" y1="122" x2="${X0+W*p/100}" y2="128" stroke="var(--mute)"/><text x="${X0+W*p/100}" y="144" text-anchor="middle" font-size="13" fill="var(--mute)">${p}%</text>`});
const lab=sh.length>1?`${sh[0]}% -> ${sh[1]}% of users`:`${last}% of users`;
h+=`<text x="8" y="174" font-size="14" fill="var(--ink)"><tspan font-weight="700">Share:</tspan> ${lab}. <tspan font-weight="700">Time:</tspan> ${S[k][2]}.</text>`;
h+=`<text x="8" y="204" font-size="14" fill="var(--ink)"><tspan font-weight="700">Checks:</tspan> ${S[k][3]}.</text>`;
h+=`<text x="8" y="234" font-size="14" fill="var(--c2)"><tspan font-weight="700">Cannot check:</tspan> ${S[k][4]}.</text>`;
svg.innerHTML=h;
f.querySelectorAll('button').forEach(b=>{const on=+b.dataset.s===k;b.setAttribute('aria-pressed',String(on));b.style.borderColor=on?'var(--c2)':'';b.style.color=on?'var(--c2)':''})};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.s)));draw(3)})();
</script>
</figure>

> WEAK: These two are easy to confuse: the canary and the A/B test. Both send a small share of users to the new model. The canary is a safety check. It looks for crashes, errors, latency and malformed output. One hour of data measures the novelty response, the short-lived change in behaviour when users see something new. So a canary that shows CTR up 3% says nothing about quality. The A/B test measures quality, because it runs two weeks against a control arm.

**What shadow mode checks, and what it cannot.** Shadow mode sits between offline evaluation and the canary.

| Check | How | Failure it catches |
|---|---|---|
| latency under real load | p99 of the shadow call on real payloads | a model that meets 100ms on a benchmark and misses it on real feature payloads |
| errors | NaN, inf, timeouts, empty outputs | a crash or a NaN that offline data never triggered |
| feature coverage and skew | the features served to the shadow, against the training data | a missing join, a renamed feature, a different scaler |
| score distribution | mean prediction per head against the current model; overlap of the two top-10 lists per request | a calibration shift that would distort the blend; a model that reorders nearly everything |

Shadow mode cannot measure user response. Users never see the shadow's list. Every logged click answers the current model's list, so a quality metric from shadow logs has the missing-label problem (See A7.2.2). Three rules come with it, each with its failure:

- The shadow is called asynchronously. A synchronous call adds its latency to the served request and uses up part of the 300ms budget.
- The shadow writes to no shared state: caches, real-time counters, exclusion lists, the training log. A write changes what control users see. That is interference between arms (See A7.9.4).
- A sample of traffic is usually enough. Every mirrored request costs compute.

**A new build restarts the ramp at 1%.** Sometimes the build that ships differs from the tested build: a re-export, or a retrain on fresher data. Then the launch ramp restarts at a 1% canary:

```
Day 0:   1% canary (1 hour of monitoring)
Day 1:  10% (24 hours of monitoring)
Day 2:  50% (24 hours of monitoring)
Day 3+: 100% if all is healthy
```

This catches bugs early with a limited blast radius. The blast radius is the share of users a failure reaches. The cost is 3-4 days to full launch.

**The day before release.** The pre-release checks are a code review with 2 approvals, offline metrics that meet the threshold, a load test at 10x peak traffic, updated documentation, and a tested rollback procedure.

**Rollback.** The plan is fixed before release day:

```
metric drops by more than 2%  ->  on-call is alerted  ->  previous model restored (about 2 minutes)
the bad model's metrics are kept for the post-mortem
```

A failed canary takes the same path: roll back, then investigate.

> WEAK: The rollback rule "metrics drop by more than 2%" needs a named metric and a baseline. In the alert table, a CTR drop under 5% counts as normal variance, and a DAU drop over 2% is critical (See A8.7.4). So the two rules agree for DAU and disagree for CTR. Name the metric, its baseline and its threshold before release day.

> WEAK: Rollback is fast only when the change is rollback-safe. Rollback-safe is a design property of the change. Four kinds of change are not trivially reversible: schema changes, writes to shared state, data migrations and logging changes. Restoring the previous model in 2 minutes does not undo a cache the new model wrote, or a day of training rows logged in a new format.

> FIXED: An earlier sequence ran canary -> gradual rollout to 100% -> A/B test. The A/B test then came after every user had the new model, so it had no control arm. The same notes restarted every launch at 1%, even after a model had served 50% for two weeks. And the release-day list said "if canary OK: gradual rollout", which skipped the A/B test.

**The rule.** Expose users only after the checks that need no users have passed. Measure quality only in the A/B test. Grow the share in steps, and keep a tested way back at every step.

**What goes wrong.**

- Ramping to 100% before the A/B test removes the control arm. The test can then measure nothing.
- Reading quality from the 1-hour canary reads the novelty response.
- A synchronous shadow call adds its latency to every served request.
- A shadow that writes to shared state changes what control users see.
- A rollback rule with no named metric is ambiguous for CTR, where 2% is inside normal variance.
- A change that is not rollback-safe leaves its effects behind after the 2-minute rollback.

**Same pattern elsewhere.** A policy or abuse model uses the same setup under the name dark launch. It logs what enforcement would have done. So the false-positive count is known before any user is blocked. In general, run a new decision on real inputs with its output switched off before letting it act.

#### Check yourself

1. Walk through steps 3 to 7 for ranking_v2_2026-09-01. For each step, say what it can detect and what it cannot.
2. A bank's new fraud model will decline card payments. Which step lets the team count wrongly declined payments before any customer is declined, and what must that step never do?
3. After a successful two-week test, the team retrains the model on one more week of data and ships that build. Which steps repeat, and how long does the ramp take?

<details><summary>Answers</summary>

1. Shadow mode detects latency on real payloads, NaN and timeouts, feature skew and score shifts. It cannot measure user response, because users never see its list. The canary detects crashes, errors and latency on 1% of users for an hour. It cannot measure quality, because an hour measures the novelty response. The A/B test measures quality against a control arm over two weeks. It cannot see effects that build over months. The ship decision reads that result. The launch ramp from 50% to 100% detects capacity, latency and error problems at twice the test traffic.
2. A dark launch: shadow mode for a policy model. The model scores live payments and logs what it would have declined, and no payment is declined. So the team can count false declines first. It must run asynchronously, so it adds no time to a payment. And it must write no shared state, such as a block list, so it changes nothing that real customers see.
3. The new build differs from the tested build, so the ramp restarts at a 1% canary. Day 0 is 1% for an hour, day 1 is 10%, day 2 is 50%, and from day 3 it serves 100% if all is healthy. That takes 3-4 days. Like every version, the new build is first published and gated in the registry.

</details>

*Source: core A8.4 (Model Deployment; Shadow (Dark) Mode Before the Canary; Rollout Strategy; Release Day; Deployment Workflow (Release Checklist)); core A7.8 (Experiment Phases); core A8.7 (Alert severity); weakness 06 (Module 6.6 audit: canary, rollback, rollback threshold); review R02 #47, R02 #48.*

### A8.4.4 After launch: monitoring and upkeep

**The question.** The new ranker now serves 100% of users. How is it watched over the next hours, weeks and months, and what upkeep keeps it healthy?

The checks become less frequent over time, because different failures appear on different clocks. A crash or a latency problem shows within minutes. The novelty response fades by about day 5. A loss of retention can take weeks or months to show.

> EXAMPLE: The watch schedule after ranking_v2_2026-09-01 reaches 100%.
>
> | When | Check | What it catches |
> |---|---|---|
> | first hour | metrics every 5 minutes: 12 checks | crashes, errors, latency at full traffic |
> | rest of the first day | every 30 minutes | problems at the daily traffic peak |
> | first week | once a day | a slow drift in CTR, watch time or engagement |
> | end of week 1 | the metrics match the experiment results | a launch that behaves differently from the test |
> | month 1 | long-term metrics stable, churn not rising | slow damage, such as lower retention |
> | months | a holdback group on the old system | the cumulative long-term effect |

The schedule runs in six steps.

1. **On-call checks the metrics every 5 minutes in the first hour.** The model serves twice the traffic it served in the test. So a capacity or latency problem shows here first, and the response is a rollback in about 2 minutes (See A8.4.3).
2. **On-call checks every 30 minutes for the rest of the first day.** One day includes the daily traffic peak.
3. **The team checks once a day in the first week,** and then compares the week's metrics with the experiment results. A gap means something differs between the test and the launch. Examples: the shipped build differs from the tested build, the traffic doubled, or the arms interfered during the test (See A7.9.4).
4. **At month 1, the team checks that long-term metrics are stable and churn is not rising.** A two-week test measures two weeks. A repetitive feed lowers retention, and retention changes over weeks. So a launch can pass its A/B test and still lower retention six months later.
5. **A holdback group measures the long-term effect.** A holdback is a small share of users, for example 1-5% (illustrative), who stay on the old system for months after launch. Comparing them with everyone else measures the cumulative effect on retention and watch time.
6. **The team writes down what it learned,** so the next release starts from it.

<figure class="viz" id="viz-A8-4-4-clock">
<svg viewBox="0 0 720 216" role="img" aria-label="Time since launch on a scale from 5 minutes to 6 months, with the check frequency in each period and the failures that appear in each period">
<text x="4" y="18" font-size="14" font-weight="700" fill="var(--ink)">Time since launch, and how often the metrics are checked</text>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<rect x="40" y="40" width="150" height="34" rx="4" fill="var(--c2)" fill-opacity="0.35" stroke="var(--c2)"/><text x="115" y="62">every 5 min</text>
<rect x="190" y="40" width="192" height="34" rx="4" fill="var(--c2)" fill-opacity="0.22" stroke="var(--c2)"/><text x="286" y="62">every 30 min</text>
<rect x="382" y="40" width="118" height="34" rx="4" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/><text x="441" y="62">daily</text>
<rect x="500" y="40" width="196" height="34" rx="4" fill="var(--soft)" stroke="var(--line)"/><text x="598" y="62">week 1, month 1, holdback</text>
</g>
<line x1="40" y1="94" x2="696" y2="94" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="40" y1="90" x2="40" y2="98"/><line x1="190" y1="90" x2="190" y2="98"/><line x1="382" y1="90" x2="382" y2="98"/><line x1="500" y1="90" x2="500" y2="98"/><line x1="588" y1="90" x2="588" y2="98"/><line x1="696" y1="90" x2="696" y2="98"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="40" y="114">5 min</text><text x="190" y="114">1 hour</text><text x="382" y="114">1 day</text><text x="500" y="114">1 week</text><text x="588" y="114">1 month</text><text x="716" y="114" text-anchor="end">6 months</text></g>
<g font-size="13" fill="var(--ink)">
<circle cx="60" cy="144" r="5" fill="var(--c2)"/><text x="72" y="148">crash, errors, latency</text>
<circle cx="480" cy="144" r="5" fill="var(--c3)"/><text x="492" y="148">novelty fades, about day 5</text>
<circle cx="600" cy="176" r="5" fill="var(--c1)"/><text x="588" y="180" text-anchor="end">retention and churn: weeks to months</text>
</g>
<text x="4" y="208" font-size="13" fill="var(--mute)">The axis is logarithmic: equal distances mean equal multiples of time.</text>
</svg>
<figcaption>The check frequency falls as time since launch grows, because each failure shows on its own clock: a crash in minutes, the end of the novelty response in about 5 days, a loss of retention over weeks or months.</figcaption>
</figure>

**What the holdback costs.** The holdback users get the older system for months. The old model, its features and its index must keep running and stay compatible. The small arm also gives wide intervals. A 1% holdback at 10M DAU holds about 100k daily users. That is enough to detect a change in watch time of about 2.3%, against about 0.45% for a 50/50 test (See A7.10.3). The holdback also shares creators and the item pool with launched users. So it is partly treated, and the measured difference understates the effect.

**Upkeep, for as long as the model serves.**

| Task | How often | Taught in |
|---|---|---|
| the ranker's latency alert | above 120ms | See A8.1.3 |
| CTR, watch time and engagement rate | on the 5-minute dashboard | See A8.7.3 |
| the rollback plan | kept ready | See A8.4.3 |
| ranker retraining | weekly | See A8.5.1 |
| blend weight tuning | quarterly | See A5.5.4 |
| data drift | monitored continuously | See A2.5.2 |

**The rule.** Watch each failure at the speed it appears. Check often while a fast failure is still possible, and keep a long-running comparison for the failures that take months.

**What goes wrong.**

- Stopping after the first day misses the end of the novelty response, which comes around day 5.
- Stopping after week 1 misses a loss of retention that takes months.
- A launch whose effect builds over time, such as a diversity or exploration change, needs a holdback. Without one, the team can claim only "no harm within two weeks".
- A week-1 result that differs from the test, with no one comparing the two, hides a build or traffic difference.

#### Check yourself

1. Walk through the first week after ranking_v2_2026-09-01 reaches 100%. How often are the metrics checked, and what failure does each period catch?
2. A news app launches a new homepage ranker after a two-week test that showed reading time +3%. What should it check at the end of week 1, at month 1, and with a holdback?
3. A team launches a diversity change with no holdback, because the two-week test showed no harm. A quarter later retention is down. What can the team say about the cause?

<details><summary>Answers</summary>

1. In the first hour, every 5 minutes: 12 checks. The model serves twice its test traffic, so crashes, errors and latency problems show here, and the response is a 2-minute rollback. For the rest of the first day, every 30 minutes, which covers the daily traffic peak. Then once a day for the week, for slow drifts in CTR, watch time or engagement. At the end of week 1 the team compares the metrics with the test result.
2. At the end of week 1, that reading time is up by about the 3% the test showed. A gap means the launch differs from the test. At month 1, that long-term metrics are stable and churn is not rising. With a holdback of a small share of users on the old ranker, the cumulative effect on retention over months.
3. Very little. Without a holdback, nothing compares launched users with users on the old system over the quarter. The test showed only "no harm within two weeks". Seasonality, other launches and the diversity change are mixed together in the quarter's retention.

</details>

*Source: core A8.4 (Post-Release (24h monitoring); Post-Launch Monitoring; Model Deployment, steps 7 and 8; Production Checklist); core A7.10 (Measuring Long-Term Effects); core A7.8 (Experiment Phases).*

#### What to remember

- A release has six groups of checks: before training, during training, after training, calibration, serving and production. The loss weights are 2.0 / 3.3 / 50.0 with no pos_weight on top; stacking both counts an engagement positive about 2,450 times instead of about 50.
- The dense layers use AdamW with weight decay 0.001, and the embedding tables use row-wise Adagrad with no decay. Gradient norms are compared with the last good run, and dead units must stay under about 5%.
- Refit and version each head's calibrator at every retrain. An old calibrator leaves the blend reading wrong values, and no rank metric shows it.
- The registry stores each version under a tag with its bundle: feature schema, one calibrator per head, the downsampling rate w, and for retrieval the item tower with its index. A failed gate blocks the publish, and the live version keeps serving.
- The release order: offline validation, registry gates, shadow mode, a 1% canary for 1 hour, the A/B test (10%, then 50/50 for two weeks), the ship decision, the launch ramp 50% -> 100%, monitoring. A new build restarts the ramp at 1% and takes 3-4 days.
- The canary is a safety check for crashes, errors and latency. One hour measures the novelty response, so quality is read only in the A/B test.
- Rollback points traffic at the previous registry tag in about 2 minutes, when the named metric drops more than 2%. It is fast only for rollback-safe changes, and a user tower rolls back together with its index.
- After launch: checks every 5 minutes in the first hour, every 30 minutes in the first day, daily in the first week. Week 1 must match the test, month 1 checks retention and churn, and a holdback measures the long-term effect.

## A8.5 Retraining schedule

A8.4 released one model. This module asks how often each stage gets a new one, and what one retrain involves. It comes after A8.4, because every retrain produces a model that must reach serving, and retrieval's retrain also needs an index rebuild. Topic A8.5.1 gives the cadence per stage: retrieval every 6-12 hours and weekly, ranking weekly, and re-ranking by config only. Topic A8.5.2 explains why the system retrains on two schedules, one for fresh data and one for complete labels. Topic A8.5.3 follows one retrieval retrain from data cutoff to serving. Topic A8.5.4 covers partial retraining, and when learning from every event is worth it.

### A8.5.1 Retrain cadence per stage

**The question.** Why does each stage get a new model at a different rate, and what sets each rate?

Each stage's cadence follows two speeds: how fast its labels become final, and how fast its inputs change. So retrieval retrains online every 6-12 hours on clicks, and offline every week on complete labels. The ranker retrains weekly. Re-ranking does not retrain at all: its diversity weights change quarterly, as a config edit. Config is a setting that the team edits without retraining any model.

> EXAMPLE: The three stages side by side.
>
> | Stage | What is updated | How often | Why at this speed |
> |---|---|---|---|
> | Retrieval | the two-tower weights, the re-embedded catalog and the rebuilt index | online every 6-12 hours on clicks; offline weekly on complete labels | trends and new videos reach it first, and click labels are final in about 5 minutes. The risk: a frequent run on fresh clicks can fit noise |
> | Ranking | the ranker's weights and its calibrators | weekly | it needs complete labels, and watch time and engagement take minutes to hours to become final. Weekly runs on complete labels are more stable and less noisy |
> | Re-ranking | diversity weights, as config | quarterly, with no retraining | the weights follow platform strategy, and users' taste for diversity is stable from month to month |

A team sets the cadence of any stage by asking three questions in order.

1. **How fast do the stage's labels become final?** A click label is final in about 5 minutes. Watch>30s takes 5-30 minutes, and engagement an hour or more (See A2.1.4). A run that reads labels before they are final trains on false 0s. So the ranker, which learns all three signals, waits for complete labels.
2. **How fast do the stage's inputs change?** A trend rises and fades within hours. A user's taste changes over weeks. Platform strategy changes over quarters. A model updated slower than its inputs change serves a world that no longer exists.
3. **What does one update cost?** One retrieval run retrains the towers, re-embeds 3 billion videos and rebuilds the index. The re-embed and rebuild take about 1 hour, and one cycle takes about 3 hours from data cutoff to serving (See A8.5.3). One ranker run goes through the release sequence (See A8.4.3). A config edit costs no compute and takes effect within minutes.

Retrieval answers question 2 with "hours", because new videos and trends reach it first. Its fast label, the click, lets it retrain that often. But clicks alone drift toward clickbait. So retrieval runs two schedules. The online run fixes staleness, and the weekly offline run on all three labels fixes incompleteness (See A8.5.2). Between runs, an alarm is raised if watch time per click drops by more than 2% (See A2.2.6).

**The three schedules are not synchronized, and they need not be.** Retrieval hands the ranker video IDs, and the ranker looks up its own features for them (See A8.1.1). Neither model reads the other's weights or vectors. So the ranker can retrain on Sunday while retrieval retrains every few hours. What must ship together is anything that shares a representation: a retrieval retrain and its index rebuild (See A9.1.3). A new user tower searching an old index returns wrong neighbors, with no error (See A4.6.6).

**The cadence of every layer, fastest first.** A production system changes at several layers. Each layer has its own speed, cost and gate.

| Layer | What changes | Cadence here | Retrain? | Gate before it serves |
|---|---|---|---|---|
| config | blend weights 0.5 / 0.3 / 0.2; re-ranking alpha, penalties, quotas, filters; thresholds | blend and re-ranking quarterly; filters when policy changes | no | config review and canary; an A/B test for weights |
| online retrain | the retrieval model and its index | every 6-12 hours | yes | offline metrics; index rebuilt with the tower |
| partial retrain | heads or dense layers, embeddings frozen | between full runs (See A8.5.4) | partly | offline metrics against the last full run |
| full retrain | the whole ranker | weekly | yes | the release sequence (See A8.4.3) |
| model change | architecture, features, loss | per project | yes | offline evaluation, then an A/B test |

A trigger can also override a schedule. A drift alert can start a retrain before its scheduled time (See A2.5.3).

**The failure attached: the fastest layer has the fewest gates.** A config change skips the model release sequence. It passes no registry gate, no shadow mode, and no canary unless one is built for configs. The model-health checks do not see it either, because every head's scores and calibration are unchanged. Two illustrative cases:

- The engagement blend weight is entered as 2.0 instead of 0.2. The engagement term is now 10 times larger, and larger than the click and watch weights combined (0.8). The order shifts toward the videos the engagement head favours.
- A per-creator quota is set to 0 instead of 2. Every candidate fails the quota check, and the slate comes back empty.

Only the served-list metrics show either case: CTR, watch time, and the share of empty or short slates. The controls:

| Control | Why |
|---|---|
| configs versioned and reviewed like code | a rollback is a revert to the previous version |
| range checks at load: weights in [0, 1], quotas >= 1 | both cases above are rejected before they serve |
| a canary per config change, with the same metrics as a model canary | it limits the share of users exposed |
| one change log for configs and models | an incident can be matched to the last change of either kind |
| one change at a time where they interact | a recalibration and a blend re-tune in one change cannot be told apart |

> FIXED: Some earlier notes said retrieval retrains "every 6 hours". Everywhere else the cadence is 6-12 hours. The 6-hour batch in the timeline of A8.5.3 is one point in that range.

**The rule.** Cadence follows how fast the inputs change and how much staleness costs. An update faster than the labels arrive trains on incomplete labels. An update slower than the inputs change serves an out-of-date model. The fastest layer, config, needs its own gates, because the model gates do not see it.

**What goes wrong.**

- Retraining the ranker every few hours trains its watch and engagement heads on false 0s.
- Retraining retrieval only weekly serves a model that has never trained on this week's trends.
- Retrieval online alone drifts toward clickbait, and more frequent runs make it drift faster (See A8.5.2).
- Shipping a retrieval retrain without its index rebuild returns wrong neighbors with no error.
- A config typo, such as 2.0 for 0.2, serves at once and passes every model check.

**Same pattern elsewhere.** The same rule sets cadence in other domains.

| Domain | How fast the inputs change | Cost of staleness | Cadence |
|---|---|---|---|
| ads | budgets, bids and campaigns start, stop and change within hours | money spent on stopped or exhausted campaigns; missed delivery | budget and pacing config within minutes; click models retrained often or online (See A8.5.4) |
| moderation and fraud | adversaries change behaviour in response to the model | each hour of a missed new pattern lets that abuse through | rules and thresholds within minutes to hours; models retrained as labelled attacks arrive. A confirmed label such as a chargeback can take weeks, so config carries most of the fast response |
| this video system | trends within hours; taste over weeks; strategy over quarters | a missed trend; slowly falling relevance | retrieval 6-12 hours, ranker weekly, blend and re-ranking quarterly |

In general, an update faster than the labels arrive learns from false 0s, and an update slower than the inputs change serves a stale model. Where the inputs change faster than the labels arrive, a fast layer on a fast signal runs beside a slow layer on the complete label.

#### Check yourself

1. Walk through the three questions for the ranker. What answer does each give, and why does the ranker end up weekly?
2. A food-delivery app ranks restaurants. Restaurants open and close within hours, while "ordered again within 30 days" is its main label. Which layer handles the opening hours, and how often can the reorder model retrain on complete labels?
3. A teammate wants to move the ranker's retrain to Thursday, while retrieval keeps its own schedule. Does anything break? What would break if retrieval's index were rebuilt on Thursday only?

<details><summary>Answers</summary>

1. Labels: the ranker learns click, watch>30s and engagement, and engagement takes an hour or more to be final, so it must wait for complete labels. Inputs: user taste changes over weeks, so weekly keeps it current. Cost: each run goes through the release sequence and refits the calibrators. A weekly run on complete labels is also more stable and less noisy than a click-only run. So weekly.
2. The opening hours are an input that changes within hours, so they belong in the fast layer: a filter or config updated within minutes, with no retrain. The reorder label is final only after 30 days. So the reorder model can train on complete labels only for orders at least 30 days old. A faster signal, such as a click on the menu, can drive a frequent retrain in between.
3. Nothing breaks. The ranker reads video IDs from retrieval and looks up its own features, so the two schedules are independent. An index rebuilt only on Thursday would break retrieval. Every retrieval retrain moves all video vectors, so between a retrain and Thursday the new user tower would search an old index and return wrong neighbors.

</details>

*Source: core A8.5 (Retraining Schedule; Training Cadence; Update Layers by Speed, and Cadence by Domain; FAISS Rebuild Frequency and Model Retraining Coupling; Feedback Delay and Online Training); core A9.1 (Cross-Stage Consistency Matters; Shared representations); core A2.1 (Feedback Delay); review R02 #10, R02 #47, R02 #48.*

### A8.5.2 Online vs offline retraining


**The question.** The system retrains on two schedules. Why two, and what does each one buy?

Two schedules exist because one run cannot have both fresh data and complete labels. Labels arrive at different speeds (See A2.1.4). So a run either trains on fresh data with incomplete labels, or waits for complete labels and trains on older data. This system does both.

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

**Which model.** The online runs retrain the retrieval model. The weekly run retrains both models: the retrieval model, and the ranker, which retrains only then (See A8.5.1).

**The word "online".** Online training in this system means a frequent batch retrain on the latest logs. The model is not updated on every event, and no user request waits for the training. Serving uses the most recently trained model. Online evaluation and online feature computation are different. Both run in the live request path, with a user waiting (See A7.1.1).

**One week, step by step.**

1. On Sunday, the offline job trains on a full window of logs. It waited about 24 hours, so every label is final. The model learns clicks, watch time and engagement together.
2. Every 6 to 12 hours, the online job collects the latest batch of logs. It waits about 5 minutes for the click labels and retrains on clicks only. At 6-hour spacing that is 28 runs in a week, and at 12-hour spacing 14 runs.
3. Click-only runs are useful between offline runs, because clicks and early watch time correlate closely.
4. Between runs, a monitoring job measures watch time and engagement separately. A drop means the model is drifting toward clicks (See A2.2.6).
5. On the next Sunday, the offline job retrains on complete labels again. That run corrects the drift that accumulated during the week, and it resets the baseline for the next week.

<figure class="viz" id="viz-A8-5-2-week">
<svg viewBox="0 0 720 250" role="img" aria-label="One week of retraining: an online retrain every 6 hours, the fast end of the 6-12 hour range, on clicks only, a weekly offline retrain on complete labels, and a video that goes viral on Tuesday">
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
<figcaption>Blue dots: online retrains at 6-hour spacing, the fast end of the 6-12 hour range, 28 in the week, each on the latest logs with clicks only. Green squares: the weekly offline retrains on complete labels. Magenta: a video goes viral on Tuesday. The next online run trains on it within hours. A model trained only offline first trains on it at the next Sunday's run, on the right.</figcaption>
</figure>

**Why each run alone fails.**

- **Online alone drifts toward clickbait.** Its labels record only who clicked. Nothing in a click label records that the user left after 6 seconds. So each run ranks videos that are clicked and then left a little higher.
- **Running the online job more often does not fix that drift.** The cause is the click-only label, not stale data. More frequent runs on the same incomplete labels drift faster.
- **Offline alone misses trends.** A video that goes viral on Tuesday is invisible to a model last trained on Sunday.

**The rule.** The two runs fix two different problems. The online run fixes staleness: the world has changed since the last run. The offline run fixes incompleteness: the online runs trained on only one of the three signals. Neither run fixes the other's problem. So the system runs both, and it monitors watch time between them. A8.5.1 gives each stage's own retraining schedule (See A8.5.1).

**What goes wrong.** A team that keeps only the online run ships a model that drifts toward clickbait. No run on complete labels corrects the drift. A team that keeps only the weekly run serves a model that has never trained on this week's viral videos.

> PITFALL: Reading "online training" as a model that updates on every click while users wait. Here it is a batch retrain every 6-12 hours. No request waits for it, and serving uses the most recently trained model.

**Same pattern elsewhere.** The online store of A2.1.4 runs the same two schedules. It retrains often on a fast signal, such as add-to-cart, to stay fresh. It trains the full label, purchased and not returned, only on impressions older than 37 days. By then that label is final.

#### Check yourself

1. A video goes viral on Tuesday. Walk through when the online model and the offline model first learn from it, and which labels each run uses.
2. A news app records opens within seconds, "read to the end" within 10 minutes, and subscriptions within days. Design its two retraining schedules. What does each one buy, and what does each one cost?
3. A teammate wants to run the online retrain every hour instead of every 6-12 hours, to stop the drift toward clickbait. What happens?

<details><summary>Answers</summary>

1. The next online run collects the latest batch of logs. It waits about 5 minutes for the click labels, then retrains on clicks. So the online model learns from the video within hours. The offline model last trained on Sunday has never trained on the video. It learns from it at the next weekly run, with all three labels final.
2. A frequent run trains on opens, the fast label. It buys freshness: a story that breaks today reaches the model the same day. It costs drift toward headlines that are opened and not read. An infrequent run waits until the subscription labels are final and trains on all three labels. It buys quality and corrects the drift. It costs everything that happens between its runs. Between runs, alarm when opens rise while reading to the end falls.
3. The drift gets faster, not slower. Its cause is the click-only label. So each extra run on the same labels ranks clickbait a little higher again. The fix is the weekly run on complete labels, with watch time as the alarm between runs.

</details>

*Source: core A8.5 (Feedback Delay and Online Training); core A2.1 (Feedback Delay); core A7.1 (Terminology: Offline, Online, Production); core A8.5 (Retraining Schedule); core A8.5 (Retraining and Rebuild Cadence); qa Q38, Q43 (online training and retrain scheduling); review R01 #2, R01 #15, R02 #10.*

### A8.5.3 What a retrieval retrain actually involves


**The question.** How often does retrieval retrain, and what limits how often it can?

Retrieval retrains online every 6-12 hours on fresh clicks, and offline every week on complete labels. Every retrain ships with a re-embed of the catalog and an index rebuild, which take about 1 hour. One cycle, from data cutoff to serving, takes about 3 hours. The 6-12 hour cadence is a choice above that minimum.

> EXAMPLE: One online run in the production timeline.
>
> | Time | Step |
> |---|---|
> | 12:00 | the batch of interactions from 6:00 to 12:00 is collected |
> | 13:00 | the trainer retrains the two-tower model (1 hour of training) |
> | 14:00 | the index job re-embeds the catalog and rebuilds the FAISS index (1 hour) |
> | 15:00 | the new weights, the new video vectors and the new index are deployed together |
> | 18:00 | the next run starts, 6 hours later |

Follow the run step by step:

1. At 12:00 the pipeline closes the 6-hour batch. The online run trains on click labels only, because watch time and engagement are not final yet (See A2.2.4).
2. At 13:00 the trainer retrains the two-tower model on the batch, which takes 1 hour.
3. At 14:00 the index job runs the new video tower on all 3 billion videos. It rebuilds the index from the new vectors, which takes about 1 hour.
4. At 15:00 the new weights, the re-embedded videos and the rebuilt index go live together. Until then, serving uses the previous set. The rebuild runs in the background, so no request waits on it.

From the data cutoff at 12:00 to serving at 15:00 takes about 3 hours. The next batch closes at 18:00. So in this timeline, 3 of every 6 hours pass between a deploy and the next data cutoff.

<figure class="viz" id="viz-A8-5-3-cadence">
<div class="ctl"><label for="s457">Retrain every</label><input type="range" id="s457" min="3" max="12" step="1" value="6"><output id="o457"></output></div>
<svg viewBox="0 0 720 300" role="img" aria-label="The production timeline of one online run from 12:00 to 15:00, and the runs across one day at the chosen retraining cadence"></svg>
<figcaption>Top: one online run in the production timeline. Bottom: the runs across one day at the chosen cadence. Each blue block is one run, from data cutoff to serving. One run takes about 3 hours, which is the minimum cycle. The 6-12 hour cadence is a choice above it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A8-5-3-cadence'),svg=f.querySelector('svg'),r=f.querySelector('#s457'),o=f.querySelector('#o457');
const CY=3,T=h=>40+(h-6)*640/13,D=h=>40+h*640/24;
let top=`<text x="8" y="18" fill="var(--ink)" font-size="14" font-weight="700">One online run</text>
<path d="M${T(12)} 40 V34 H${T(15)} V40" fill="none" stroke="var(--c1)" stroke-width="2"/><text x="${T(13.5)}" y="28" text-anchor="middle" fill="var(--c1)" font-size="13">about 3 hours: data cutoff to serving</text>
<rect x="${T(6)}" y="44" width="${T(12)-T(6)}" height="18" rx="3" fill="var(--soft)" stroke="var(--line)"/><text x="${T(9)}" y="57" text-anchor="middle" fill="var(--ink)" font-size="13">6-hour batch of interactions, 6:00 to 12:00</text>
<rect x="${T(12)}" y="44" width="${T(15)-T(12)}" height="18" rx="3" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/>
<line x1="${T(6)}" y1="70" x2="${T(19)}" y2="70" stroke="var(--mute)"/>`;
[6,9,12,15,18].forEach(h=>{top+=`<line x1="${T(h)}" y1="66" x2="${T(h)}" y2="74" stroke="var(--mute)"/><text x="${T(h)}" y="88" text-anchor="middle" fill="var(--mute)" font-size="13">${h}:00</text>`});
[[12,'batch closes',106],[13,'retrain (1 h)',124],[14,'rebuild (1 h)',106],[15,'deploy',124],[18,'next run',106]].forEach(e=>{top+=`<circle cx="${T(e[0])}" cy="70" r="4" fill="var(--c2)"/><text x="${T(e[0])}" y="${e[2]}" text-anchor="middle" fill="var(--ink)" font-size="13">${e[1]}</text>`});
top+=`<path d="M${T(12)} 132 V138 H${T(18)} V132" fill="none" stroke="var(--mute)"/><text x="${T(15)}" y="154" text-anchor="middle" fill="var(--mute)" font-size="13">6 hours between runs in this timeline</text>
<line x1="0" y1="166" x2="720" y2="166" stroke="var(--line)"/>`;
const draw=()=>{const N=+r.value,per=24/N,ps=Number.isInteger(per)?String(per):per.toFixed(1),gap=N-CY;
o.textContent=N+' hours';
let h=top+`<text x="8" y="190" fill="var(--ink)" font-size="14" font-weight="700">Retrain every ${N} hours: ${ps} runs a day</text>
<line x1="40" y1="232" x2="680" y2="232" stroke="var(--mute)"/>`;
for(let t=0;t<24;t+=N){const e=Math.min(t+CY,24);h+=`<rect x="${D(t).toFixed(1)}" y="206" width="${(D(e)-D(t)-1).toFixed(1)}" height="22" rx="3" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/><line x1="${D(t).toFixed(1)}" y1="202" x2="${D(t).toFixed(1)}" y2="236" stroke="var(--c2)" stroke-width="2"/>`}
[0,6,12,18,24].forEach(t=>{h+=`<text x="${D(t)}" y="250" text-anchor="middle" fill="var(--mute)" font-size="13">${t}:00</text>`});
const l2=gap===0?'The next data cutoff comes as the previous run is deployed. This is the minimum.':`Then ${gap} hour${gap>1?'s pass':' passes'} before the next data cutoff. ${N>=6?'Inside':'Below'} the production range of 6-12 hours.`;
h+=`<text x="8" y="274" fill="var(--ink)" font-size="13">Each run takes about 3 hours from data cutoff to serving.</text><text x="8" y="294" fill="var(--ink)" font-size="13">${l2}</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

> FIXED: R02 #10 said that the index rebuild, not the training, "sets the 6-hour floor" for retrieval retraining. A 1-hour rebuild does not by itself force 6 hours. In the timeline above, training takes 1 hour and the rebuild takes 1 hour. One cycle takes about 3 hours from data cutoff to serving. The rebuild adds to every cycle, and the 6-12 hour cadence is a choice above that minimum.

So what sets 6-12 hours? It is a choice. Frequent runs keep the model fresh on new trends, such as a video that goes viral. Each run also costs a full training run, a re-embed of 3 billion videos, and a rebuild. And online runs on fresh clicks carry a risk of fitting noise (See A8.5.1).

**Online and offline runs fix different problems.** The online run fixes staleness: the world has moved since the last run. The offline run fixes incompleteness: the online run sees only one of the three signals.

| | Online retrain | Offline retrain |
|---|---|---|
| How often | every 6-12 hours | weekly |
| Labels | clicks only | click, watch>30s and engagement, after waiting about 24 hours |
| Fixes | staleness: viral videos, new trends | incompleteness: all three signals, and drift |
| Costs | drifts toward clickbait | misses everything between runs |
| Index | rebuilt with every run | rebuilt with every run |

Neither run fixes the other's problem, so both run. Online alone drifts toward clickbait, because nothing in click labels records that people left. Offline alone cannot see a video that went viral on Tuesday until the next weekly run.

> PITFALL: Running the online retrain more often to stop clickbait drift. The drift comes from training on click labels only, and staleness does not cause it. So more frequent runs on the same incomplete labels drift faster. The fix is the weekly run on complete labels. Between runs, watch time is the alarm: clicks rising while watch time per click falls (See A2.2.6).

"Online training" here means a frequent batch job. The model is not updated on every event, and no request waits on it (See A8.5.2). Ranking retrains weekly, and re-ranking changes only its configuration (See A8.5.1).

**What goes wrong.** Three failures, one for each part of the schedule:

- A retrain that ships without its rebuild serves new user vectors against an old index, and returns wrong neighbors with no error (See A4.6.6).
- Online runs alone drift toward clickbait. After each online run, the monitoring job measures watch time per click on a held-out set. It raises an alarm if watch time per click drops by more than 2% (See A2.2.6).
- Offline runs alone miss trends between the weekly runs.

**Same pattern elsewhere.** An online store sees clicks within seconds, but purchases and returns take 2 to 14 days to settle. It runs a frequent retrain on clicks for freshness, and an infrequent one on purchases net of returns once those labels settle. The alarm between runs is clicks rising while purchases fall or returns rise. The rule holds wherever labels arrive at different speeds. A fast run on the fast label buys freshness. A slow run on the complete label corrects its drift.

#### Check yourself

1. Walk through one online run from 12:00 to 15:00. What runs at each step? Why can the new user tower not go live at 14:00?
2. A news app's two-tower model sees clicks at once, while "read to the end" and "shared" arrive hours later. It retrains every 6 hours on clicks. What does that run fix, what does it not fix, and what would you add?
3. A teammate proposes retraining retrieval every hour to stop clickbait drift. Does that work? What is the shortest cycle this pipeline allows?

<details><summary>Answers</summary>

1. At 12:00 the 6-hour batch closes. From 13:00 the trainer retrains the model for 1 hour. From 14:00 the index job re-embeds all 3 billion videos with the new video tower. It rebuilds the index, for about 1 hour. At 15:00 the new weights, vectors and index go live together. At 14:00 the index still holds the old vectors. So a new user tower would search the old space and return wrong neighbors, with no error.
2. The 6-hour run fixes staleness: it picks up new stories and trends quickly. It does not fix incompleteness, because it trains on clicks only. So it can drift toward headlines that get clicks and are not read. Add an infrequent run on the complete labels, once "read to the end" and "shared" have settled. Between runs, alarm on clicks rising while reading to the end falls.
3. It does not work. The drift comes from click-only labels, so hourly runs on the same labels drift faster. The weekly run on complete labels corrects it. And one cycle takes about 3 hours from data cutoff to serving: training, then the re-embed and rebuild, then the deploy. That cycle is the minimum, and the 6-12 hour cadence is a choice above it.

</details>

*Source: core A8.5 (FAISS Rebuild Frequency and Model Retraining Coupling); core A8.5 (Feedback Delay and Online Training; Which Metric Is the Clickbait Canary?); core A4.2 (Type 4: TTNN); core A8.3 (What to Cache: FAISS Index); core A8.5 (Retraining Schedule); qa Q51; review R02 #10, R02 #12, R01 #2.*

### A8.5.4 Partial retraining and when online learning is worth it

**The question.** Between full retrains, how can part of a model be refreshed? And when is it worth updating the model on the live stream of events, with the risks that brings?

The schedule above runs two batch retrains: every 6-12 hours on clicks, and weekly on complete labels. Two other options change how much is retrained and how often. Partial retraining freezes part of the model and trains the rest on new data. Online learning updates the model on a stream of events, within seconds or minutes. This system uses partial runs between full runs. It does not use online learning.

> EXAMPLE: Where the ranker's parameters sit.
>
> | Part | Parameters |
> |---|---|
> | the deep network | about 1 million weights |
> | the creator_id embedding table alone | 50 million rows x 64 = 3.2 billion |
>
> So a run that freezes the embedding tables trains a small fraction of the weights. It also keeps no optimizer state for the frozen ones.

**Three ways to freeze.**

| Freeze | Retrain | What it saves |
|---|---|---|
| the embedding tables | the dense layers and the heads | most parameters are embeddings, so the run updates a small fraction of the weights: less compute, and no optimizer state for frozen weights |
| the shared bottom of the ranker | one head, for example after that head's label definition changes | the other heads keep their validated behaviour |
| the item tower (retrieval) | the user tower | the item embeddings do not move, so the ANN index stays valid and the rebuild, about 1 hour, is skipped |

Follow the third option through one run.

1. **The training job loads the last full model.**
2. **It freezes the item tower.** No gradient flows into the item tower, and the optimizer keeps no state for it.
3. **It trains the user tower on the new days of logs.**
4. **The index job has nothing to do.** The item embeddings did not move, so the index built with them stays valid (See A4.6.6). The 1-hour rebuild is skipped.
5. **Validation scores the partial model against the last full model** on the same recent days. Then the new user tower goes through the release sequence.

Fewer weights change, so the new version behaves closer to the validated one. So a partial run is also cheaper to validate.

**The failure attached: the frozen parts go stale.** About 100k new videos arrive per day. A frozen embedding table or item tower gives them no trained ID rows. A trend that links two unrelated categories needs new item embeddings, and a frozen item tower cannot produce them. So a full retrain stays on the schedule, and partial runs fill the time between full runs. The staleness is detected by scoring the partial model and the last full model on the same recent validation days. A growing gap, or falling recall for new items, means the full retrain is due.

**Online learning.** Online learning updates the weights on every event, or on every small mini-batch, within seconds or minutes. This system's "online training" is different: a batch retrain every 6-12 hours (See A8.5.2). The classic case of online learning is logistic regression for ad click prediction, trained with FTRL-Proximal (McMahan et al. 2013, "Ad Click Prediction: a View from the Trenches"; check against the paper). FTRL-Proximal gives every feature its own learning rate. It uses an L1 penalty to keep most weights at exactly 0 (See B1.4.3).

Online learning is worth its cost only when two conditions hold together.

1. **Patterns change faster than the retrain cycle.** Ad campaigns start and stop within hours. Trending and live content peak and fade within hours. A 6-12 hour cycle sees them late.
2. **Labels arrive fast.** A click label is collected in about 5 minutes, so it can be learned online. Engagement takes an hour or more, so an online model learns it late or not at all.

The figure shows condition 1. A trend rises at 13:00 and fades by 19:00. The batch cycle of A8.5.3 serves each model about 3 hours after its data cutoff.

<figure class="viz" id="viz-A8-5-4-trend">
<div class="ctl"><label for="s854">Batch retrain every</label><input type="range" id="s854" min="6" max="12" step="1" value="6"><output id="o854"></output></div>
<svg viewBox="0 0 720 280" role="img" aria-label="A short trend from 13:00 to 19:00, the batch retrain cycles at the chosen interval, and when the first model trained on the trend starts serving"></svg>
<figcaption>Illustration: a trend that lasts from 13:00 to 19:00. Each blue block is one batch run, from data cutoff to serving, about 3 hours. Magenta marks the first model that has trained on the trend. An online learner updates within minutes of the first events.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A8-5-4-trend'),svg=f.querySelector('svg'),r=f.querySelector('#s854'),o=f.querySelector('#o854');
const X=t=>40+t*640/30,T0=13,T1=19,CY=3;
const v=t=>t<T0||t>T1?0:t<=15?(t-T0)/2:(T1-t)/4;
const hh=t=>t>=24?`${t-24}:00 the next day`:`${t}:00`;
let pts=[];for(let t=12;t<=20;t+=0.25)pts.push(`${X(t).toFixed(1)},${(96-v(t)*50).toFixed(1)}`);
const base=`<text x="8" y="22" font-size="14" font-weight="700" fill="var(--ink)">trend (illustration)</text>
<polyline points="${pts.join(' ')}" fill="var(--c3)" fill-opacity="0.25" stroke="var(--c3)" stroke-width="2"/>
<line x1="${X(0)}" y1="96" x2="${X(30)}" y2="96" stroke="var(--line)"/>
<text x="${X(16)}" y="40" font-size="13" fill="var(--c3)">13:00 to 19:00</text>`;
const draw=()=>{const N=+r.value;o.textContent=N+' hours';
let h=base+`<text x="8" y="124" font-size="14" font-weight="700" fill="var(--ink)">batch retrain every ${N} hours</text>`;
let first=null;
for(let c=0;c<30;c+=N){const d=c+CY,hit=first===null&&c>T0;if(hit)first=d;
h+=`<rect x="${X(c).toFixed(1)}" y="134" width="${(X(Math.min(d,30))-X(c)).toFixed(1)}" height="22" rx="3" fill="${hit?'var(--c2)':'var(--c1)'}" fill-opacity="${hit?0.35:0.3}" stroke="${hit?'var(--c2)':'var(--c1)'}"/>`;
if(d<=30)h+=`<circle cx="${X(d).toFixed(1)}" cy="145" r="4" fill="${hit?'var(--c2)':'var(--c1)'}"/>`}
h+=`<text x="8" y="186" font-size="14" font-weight="700" fill="var(--ink)">online learning</text><line x1="${X(T0)}" y1="194" x2="${X(T1)}" y2="194" stroke="var(--c4)" stroke-width="6" stroke-opacity="0.6"/><text x="${X(T1)+8}" y="199" font-size="13" fill="var(--c4)">updates within minutes</text>`;
h+=`<line x1="${X(0)}" y1="210" x2="${X(30)}" y2="210" stroke="var(--mute)"/>`;
[0,6,12,18,24,30].forEach(t=>{h+=`<line x1="${X(t)}" y1="206" x2="${X(t)}" y2="214" stroke="var(--mute)"/><text x="${X(t)}" y="228" text-anchor="middle" font-size="13" fill="var(--mute)">${t>=24?(t-24)+':00':t+':00'}</text>`});
const lag=first-T0;
h+=`<text x="8" y="250" font-size="13" fill="var(--ink)">The first batch model trained on the trend serves at ${hh(first)}, ${lag} hours after it began.</text><text x="8" y="270" font-size="13" fill="var(--ink)">${first>=T1?'The trend faded at 19:00, before that model served.':'The trend is past its peak, and it ends at 19:00.'}</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

At a 6-hour cadence, the data cutoff at 18:00 is the first to include the trend, and that model serves at 21:00. The trend faded at 19:00. At a 12-hour cadence, the first such model serves at 3:00 the next day.

**Risks, and the control for each.**

| Risk | Control |
|---|---|
| a bad pattern is learned within minutes: bot traffic, or a logging bug that drops positives | progressive validation: score each event before training on it, and alert when that score falls (check against the paper) |
| the feedback loop runs faster: the model's choices become its training data within minutes (See A9.1.3) | exploration traffic; catalog coverage tracked over time |
| click-only labels drift toward clickbait, as in the 6-12 hour run | watch time per click as the alarm; the weekly full retrain on complete labels |
| no fixed version exists to test or roll back to | a holdout slice of traffic that compares the live model with a frozen copy; snapshots at intervals, so a rollback restores the last one that passed validation |

Four further guards apply to event-level learning.

1. Filter anomalous input before training: a traffic source far above its usual rate, or a label rate outside its normal range.
2. Cap each update: clip the gradient and limit the change per weight per step. So one burst of events cannot move the model far.
3. Fall back to the last offline model when drift detection triggers.
4. Run A/B tests longer, because both arms keep changing during the test.

Debugging and rollback are harder too, because no fixed version exists between snapshots.

> KEY: Partial retraining trades staleness of the frozen part for a cheaper, safer run, so a full retrain stays on the schedule. Online learning pays only when patterns change faster than the retrain cycle and the label arrives within minutes.

**The rule.** Freeze what changes slowly and retrain what changes fast, and keep the full retrain on the schedule. Move to event-level learning only when both conditions hold: patterns faster than the cycle, and labels within minutes.

**What goes wrong.**

- A partial run with a frozen item tower gives the 100k new videos a day no trained ID rows.
- Partial runs with no full retrain let the gap to a full model grow, and recall for new items falls.
- An online learner learns a bot burst or a logging bug within minutes, unless input is filtered and updates are capped.
- An online learner on clicks alone drifts toward clickbait, as the 6-12 hour run does.
- An online learner has no fixed version, so a rollback needs snapshots taken in advance.

**Same pattern elsewhere.** Ad click prediction is the domain where both conditions hold. Campaigns start and stop within hours, and a click label arrives within minutes. So ad click models are the classic case of online learning. In general, update a model as fast as its patterns change, but no faster than its labels arrive.

#### Check yourself

1. Walk through a partial retrain that freezes the item tower. What does each component do, which step is skipped, and why must a full retrain still come?
2. A live-streaming app ranks streams that start and end within an hour. Its label is "watched for at least 1 minute". Do the two conditions for online learning hold? What guards would you add?
3. The ranker's engagement label definition changes to count comments. Which freeze option fits, and what does it protect?

<details><summary>Answers</summary>

1. The training job loads the last full model and freezes the item tower, so no gradient reaches it and it keeps no optimizer state. It trains the user tower on the new days. The item embeddings do not move, so the index stays valid and the 1-hour rebuild is skipped. Validation compares the partial model with the last full model on the same recent days. A full retrain must still come, because the frozen item tower gives the 100k new videos a day no trained ID rows. It also cannot produce the new item embeddings a trend between unrelated categories needs.
2. Both hold. Streams start and end within an hour, faster than a 6-12 hour cycle. The 1-minute label is final 1 minute after a viewer joins. Guards: filter anomalous input such as a bot burst, cap each update, score each event before training on it, and fall back to the last offline model when drift is detected. Keep snapshots for rollback, and a holdout slice against a frozen copy.
3. Freeze the shared bottom and retrain only the engagement head. The click and watch heads then keep their validated behaviour, and only the head whose label changed is retrained.

</details>

*Source: core A8.5 (Partial Retraining and Online Learning; Online vs Offline Retraining Compared; Update Layers by Speed, and Cadence by Domain); core A4.6 (Recompute vs Retrain); core B1.4 (parameter counts); review R02 #46, R02 #47.*

#### What to remember

- Retrieval retrains online every 6-12 hours on clicks, and offline every week on complete labels. The ranker retrains weekly, and re-ranking changes only its config, quarterly. The three schedules need not be synchronized.
- Cadence follows how fast the labels become final and how fast the inputs change. Config is the fastest layer and passes none of the model gates, so it needs its own: versioning, range checks and a canary.
- Two schedules exist because one run cannot have both fresh data and complete labels. The online run fixes staleness, and the offline run fixes incompleteness.
- "Online training" here is a frequent batch retrain. No request waits for it, and serving uses the most recently trained model.
- Online runs alone drift toward clickbait, and running them more often makes the drift faster. Between runs, an alarm is raised if watch time per click drops by more than 2%.
- One retrieval cycle takes about 3 hours from data cutoff to serving. Training takes 1 hour, and re-embedding 3 billion videos and rebuilding the index take about 1 hour. Then comes the deploy. The 6-12 hour cadence is a choice above that minimum.
- The new weights, the new video vectors and the new index go live together. A new user tower searching an old index returns wrong neighbors with no error.
- Partial retraining freezes part of the model; freezing the item tower skips the 1-hour rebuild. The frozen part goes stale, so a full retrain stays scheduled. Online learning pays only when patterns change faster than the retrain cycle and labels arrive within minutes.

## A8.6 Training infrastructure

A8.5 set how often each model retrains. This module asks where that training runs: how it is spread across machines, and on what hardware. It comes after A8.5, because every scheduled retrain needs machines that can hold the model and finish the run. The ranker has two kinds of parameter of very different sizes. Its deep network has about 1 million weights, and its creator_id table alone has 3.2 billion. So the two kinds are split in different ways. Topic A8.6.1 splits the work across GPUs: every GPU copies the small dense layers, and the large embedding tables are cut into pieces. Topic A8.6.2 matches each workload to CPUs or GPUs, compares synchronous and asynchronous training, and explains the parameter-server design that CPU recommendation training used.

### A8.6.1 Training at scale: data and model parallelism

**The question.** How is a model trained when one GPU is too slow for the data, and when its embedding tables do not fit in one GPU at all?

Two kinds of parameter need two kinds of parallelism. The dense layers are small, so every GPU keeps a full copy and takes a slice of the batch. This is data parallelism. The embedding tables are large, so each table is cut into pieces held by different GPUs. This is model parallelism for embeddings, called sharding. The usual setup combines the two.

> EXAMPLE: The sizes that force the split, at 4 bytes per number.
>
> | Part | Numbers | Memory |
> |---|---|---|
> | the ranker's deep network | about 1 million weights | about 4 MB |
> | the creator_id table | 50 million rows x 64 = 3.2 billion | 12.8 GB |
> | a video ID table, one 64-number row per video (illustrative) | 3 billion rows x 64 = 192 billion | 768 GB |
>
> One GPU in this example holds 80 GB.

**Data parallelism, for the dense layers.** It runs in three steps.

1. Each of G GPUs holds a full copy of the model.
2. The data loader splits each batch into G parts. Each GPU computes gradients on its part.
3. An all-reduce averages the gradients across the GPUs. An all-reduce is a collective operation: every GPU sends its gradients, and every GPU receives their average. So every copy applies the same update, and the copies stay identical.

The global batch is G times the per-GPU batch. With 8 GPUs at 256 each it is 2,048, so the batch grew by k = 8. AdamW then needs a larger learning rate: 0.001 x sqrt(8) = about 0.0028, with warmup (See B1.6.2).

**The failure attached.** Every GPU holds the whole model. So data parallelism alone fails once one table does not fit in one GPU's memory. The 3-billion-row table shows how far it is from fitting.

```
3B rows x 64 numbers x 4 bytes   =   768 GB    weights
Adam m and v: 2 x 768 GB         = 1,536 GB    optimizer state
total                            = 2,304 GB    2,304 / 80 = 28.8, so at least 29 GPUs
```

That count comes before the activations and the dense layers. This ranker trains its tables with row-wise Adagrad, which keeps one number per row (See B1.5.4). For this table that state is 3B x 4 bytes = 12 GB. The weights alone still need 768 / 80 = 9.6, so at least 10 GPUs. Either way, no single GPU holds the table. Change the table size and the optimizer below.

<figure class="viz" id="viz-A8-6-1-memory">
<div class="ctl"><label for="s861">Table rows</label><input type="range" id="s861" min="0" max="5" step="1" value="5"><output id="o861"></output><button type="button" id="b861a">Adam m and v</button><button type="button" id="b861g">row-wise Adagrad</button></div>
<svg viewBox="0 0 720 230" role="img" aria-label="Memory of one embedding table with 64 numbers per row, weights plus optimizer state, drawn as the number of 80 GB GPUs it fills"></svg>
<figcaption>One embedding table with 64 numbers per row and 4 bytes per number. Each square is one 80 GB GPU. Blue is the weights and orange the optimizer state. The count excludes activations and the dense layers.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A8-6-1-memory'),svg=f.querySelector('svg'),r=f.querySelector('#s861'),o=f.querySelector('#o861'),ba=f.querySelector('#b861a'),bg=f.querySelector('#b861g');
const R=[[10e6,'10M',''],[50e6,'50M',' (the creator_id table)'],[100e6,'100M',' (3B IDs hashed)'],[300e6,'300M',''],[1e9,'1B',''],[3e9,'3B',' (one row per video)']];
let adam=true;const G=80,fmt=v=>v>=100?Math.round(v).toLocaleString('en-US'):v>=10?(+v.toFixed(1)).toString():(+v.toFixed(2)).toString();
const draw=()=>{const [n,lab,note]=R[+r.value];o.textContent=lab+' rows';
const W=n*64*4/1e9,S=adam?2*W:n*4/1e9,T=W+S,need=Math.ceil(T/G-1e-9);
[ba,bg].forEach((b,i)=>{const on=(i===0)===adam;b.setAttribute('aria-pressed',String(on));b.style.borderColor=on?'var(--c2)':'';b.style.color=on?'var(--c2)':''});
let h=`<text x="8" y="22" font-size="14" fill="var(--ink)">Weights: ${lab} rows x 64 x 4 bytes = ${fmt(W)} GB${note}.</text>`;
h+=`<text x="8" y="44" font-size="14" fill="var(--ink)">${adam?'Adam m and v: 2 x '+fmt(W)+' GB':'Row-wise Adagrad: one number per row'} = ${fmt(S)} GB. Total ${fmt(T)} GB.</text>`;
h+=`<text x="8" y="66" font-size="14" font-weight="700" fill="${need>1?'var(--c2)':'var(--ink)'}">${need>1?`${fmt(T)} / 80 = ${(T/G).toFixed(1)}, so at least ${need} GPUs: data parallelism alone cannot hold it.`:`It fits in one 80 GB GPU (${Math.round(100*T/G)}% of it).`}</text>`;
for(let i=0;i<30;i++){const x=8+(i%15)*47,y=86+Math.floor(i/15)*58,s=40;
const wf=Math.min(Math.max(W-G*i,0),G)/G,tf=Math.min(Math.max(T-G*i,0),G)/G;
h+=`<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="4" fill="var(--soft)" stroke="var(--line)"/>`;
if(wf>0)h+=`<rect x="${x}" y="${y}" width="${(s*wf).toFixed(1)}" height="${s}" rx="4" fill="var(--c1)" fill-opacity="0.6"/>`;
if(tf>wf)h+=`<rect x="${(x+s*wf).toFixed(1)}" y="${y}" width="${(s*(tf-wf)).toFixed(1)}" height="${s}" rx="2" fill="var(--c3)" fill-opacity="0.6"/>`}
h+=`<rect x="8" y="208" width="14" height="12" fill="var(--c1)" fill-opacity="0.6"/><text x="28" y="219" font-size="13" fill="var(--ink)">weights</text><rect x="100" y="208" width="14" height="12" fill="var(--c3)" fill-opacity="0.6"/><text x="120" y="219" font-size="13" fill="var(--ink)">optimizer state</text><text x="260" y="219" font-size="13" fill="var(--mute)">each square: one 80 GB GPU</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);ba.addEventListener('click',()=>{adam=true;draw()});bg.addEventListener('click',()=>{adam=false;draw()});draw()})();
</script>
</figure>

**Hashing caps the table size.** Hashing maps each ID to one of a fixed number of rows (See A3.2.1). 3B IDs hashed into 100M rows take 100M x 64 x 4 bytes = 25.6 GB, or 76.8 GB with Adam state. That is close to one 80 GB GPU. The cost is about 30 IDs per row on average, and IDs in one row share one vector, so the model cannot tell them apart (See A5.7.2). A vocabulary for frequent IDs plus hashing for the rest keeps the frequent IDs apart.

**Model parallelism for embeddings: sharding.** Each table is split across GPUs in one of three ways.

| Scheme | Split | Fits when |
|---|---|---|
| table-wise | whole tables placed on different GPUs | many tables, each small enough for one GPU |
| row-wise | the rows of one table split by ID range or by hash | one table too large for one GPU |
| column-wise | the 64 numbers of each row split, for example numbers 0-31 and 32-63 | very wide rows; it spreads the lookup work |

**The hybrid setup, worked.** Take the 3B-row table with Adam state on 32 GPUs, split row-wise. Each GPU holds 3B / 32 = 93.75M rows. That is 24 GB of weights and 48 GB of Adam state, 72 GB in all, under 80 GB. Every GPU also holds a full copy of the dense layers, about 4 MB. One training step then runs in five steps.

1. **Each GPU takes its slice of the batch,** 256 examples.
2. **Each GPU finds the owner of every row it needs.** The row of a video ID sits on the GPU given by its ID range or hash.
3. **An all-to-all exchanges the looked-up rows.** In an all-to-all, every GPU sends each other GPU the rows that GPU's examples need.
4. **Each GPU runs the dense layers forward and backward** on its 256 examples, with its own copy.
5. **The dense gradients are averaged with an all-reduce,** as in data parallelism. The GPU that owns each embedding row applies that row's update.

So the tables are sharded and exchanged with all-to-all, and the dense layers are replicated and averaged with all-reduce. TorchRec, a PyTorch library, provides table-wise, row-wise and column-wise sharding, and a planner that picks a scheme per table (check against the docs). The DLRM paper describes this hybrid design (Naumov et al. 2019; check against the paper).

<figure class="viz" id="viz-A8-6-1-hybrid">
<svg viewBox="0 0 720 222" role="img" aria-label="Four GPUs in the hybrid setup: each holds a full copy of the dense layers and one quarter of the embedding rows, with an all-to-all for rows and an all-reduce for dense gradients">
<defs><marker id="arr-A8-6-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="4" y="18" font-size="14" font-weight="700" fill="var(--ink)">Hybrid parallelism, drawn with 4 GPUs</text>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<rect x="20" y="34" width="150" height="104" rx="8" fill="var(--soft)" stroke="var(--line)"/><text x="95" y="54" font-weight="700">GPU 1</text>
<rect x="196" y="34" width="150" height="104" rx="8" fill="var(--soft)" stroke="var(--line)"/><text x="271" y="54" font-weight="700">GPU 2</text>
<rect x="372" y="34" width="150" height="104" rx="8" fill="var(--soft)" stroke="var(--line)"/><text x="447" y="54" font-weight="700">GPU 3</text>
<rect x="548" y="34" width="150" height="104" rx="8" fill="var(--soft)" stroke="var(--line)"/><text x="623" y="54" font-weight="700">GPU 4</text>
<rect x="32" y="64" width="126" height="28" rx="4" fill="var(--c1)" fill-opacity="0.25" stroke="var(--c1)"/><text x="95" y="83">dense: full copy</text>
<rect x="208" y="64" width="126" height="28" rx="4" fill="var(--c1)" fill-opacity="0.25" stroke="var(--c1)"/><text x="271" y="83">dense: full copy</text>
<rect x="384" y="64" width="126" height="28" rx="4" fill="var(--c1)" fill-opacity="0.25" stroke="var(--c1)"/><text x="447" y="83">dense: full copy</text>
<rect x="560" y="64" width="126" height="28" rx="4" fill="var(--c1)" fill-opacity="0.25" stroke="var(--c1)"/><text x="623" y="83">dense: full copy</text>
<rect x="32" y="100" width="126" height="28" rx="4" fill="var(--c3)" fill-opacity="0.25" stroke="var(--c3)"/><text x="95" y="119">rows: 1st quarter</text>
<rect x="208" y="100" width="126" height="28" rx="4" fill="var(--c3)" fill-opacity="0.25" stroke="var(--c3)"/><text x="271" y="119">rows: 2nd quarter</text>
<rect x="384" y="100" width="126" height="28" rx="4" fill="var(--c3)" fill-opacity="0.25" stroke="var(--c3)"/><text x="447" y="119">rows: 3rd quarter</text>
<rect x="560" y="100" width="126" height="28" rx="4" fill="var(--c3)" fill-opacity="0.25" stroke="var(--c3)"/><text x="623" y="119">rows: 4th quarter</text>
</g>
<g stroke="var(--c3)" stroke-width="2" fill="none" marker-end="url(#arr-A8-6-1)"><path d="M95 140 V160 H271 V142"/><path d="M447 140 V160 H623 V142"/></g>
<text x="20" y="180" font-size="13" fill="var(--c3)">all-to-all: rows go to the GPUs whose examples need them</text>
<line x1="20" y1="194" x2="698" y2="194" stroke="var(--c1)" stroke-width="2" stroke-dasharray="6 4"/>
<text x="698" y="214" font-size="13" fill="var(--c1)" text-anchor="end">all-reduce: dense gradients averaged</text>
</svg>
<figcaption>Each GPU replicates the small dense layers and owns one quarter of the embedding rows. Orange arrows: the all-to-all that moves looked-up rows in each step, two of the many pairs drawn. Blue dashed line: the all-reduce that keeps the dense copies identical.</figcaption>
</figure>

**The rule.** Replicate what is small and shard what is large. Count the optimizer state in the memory budget, and scale the learning rate when the global batch grows.

**What goes wrong.**

- Data parallelism alone, with a table larger than one GPU: the copy does not fit. The 3B-row table needs at least 29 GPUs with Adam state.
- Counting only the weights: 768 GB becomes 2,304 GB once Adam's m and v are added.
- Growing the global batch 8x with the learning rate unchanged, or scaled up with no warmup (See B1.6.2).
- Hashing too hard to fit one GPU: 30 IDs per row share one vector, and the model cannot tell them apart.

#### Check yourself

1. Walk through one training step of the hybrid setup on 32 GPUs. What does each GPU hold, and when does each of the two exchanges happen?
2. A text model has a 50,000-token vocabulary with 1,024 numbers per token and 300 million dense weights. Compute its memory with Adam state. Does it need sharding, or is data parallelism enough on 80 GB GPUs?
3. The team moves the ranker from 8 to 32 GPUs with data parallelism for the dense layers. What happens to the global batch, and what learning rate does the square-root rule suggest?

<details><summary>Answers</summary>

1. Each GPU holds a full copy of the dense layers and 93.75M of the 3B rows: 24 GB of weights and 48 GB of Adam state, 72 GB. Each GPU takes 256 examples and finds which GPU owns each row it needs. An all-to-all moves the looked-up rows to the GPUs whose examples need them. Each GPU runs the dense layers forward and backward. Then an all-reduce averages the dense gradients, and each owner updates its rows.
2. The vocabulary table is 50,000 x 1,024 x 4 bytes = about 0.2 GB, or about 0.6 GB with Adam state. The dense weights are 300M x 4 bytes = 1.2 GB, or 3.6 GB with Adam state. About 4.2 GB in all fits easily in one 80 GB GPU. So data parallelism is enough, and nothing needs sharding.
3. The global batch grows from 2,048 to 32 x 256 = 8,192, so k = 32 against the single-GPU batch of 256. The square-root rule gives 0.001 x sqrt(32) = about 0.0057, with warmup. Treat it as a starting point and measure.

</details>

*Source: core A8.6 (Training at Scale: Data and Model Parallelism); core B1.6 (batch size and the learning rate); core A5.4 (This ranker's optimizer split); core B1.5 (row-wise Adagrad memory); core A3.2 (hashing); review R02 #46.*

### A8.6.2 CPU vs GPU, synchronous vs asynchronous training, parameter servers

**The question.** Which hardware runs which workload? How do several workers combine their gradients? And why did CPU recommendation training use parameter servers?

Dense matrix math goes to GPUs. Branching logic and memory-bound work go to CPUs. Workers combine gradients in one of two ways. In synchronous training they wait for each other and apply one averaged update. In asynchronous training each worker sends its gradient when it is ready, and no one waits. Parameter servers made asynchronous training on many CPU machines possible. That suited models that are mostly embedding tables.

> EXAMPLE: Which hardware runs which workload in this system.
>
> | Workload | Hardware | Why |
> |---|---|---|
> | deep network training | GPU | dense matrix multiplies run in parallel on thousands of units |
> | GBDT, feature ETL, joins | CPU | branching logic and little matrix math |
> | high-QPS neural inference: the ranker | GPU with batching | batching spreads the fixed cost of each call: 200 requests per second per GPU against 10 per CPU core (See A8.2.3) |
> | low-QPS or light inference; ANN search on a compressed index | CPU | cheaper and simpler: here retrieval runs on 30 CPU servers (See A8.9.1) |
> | embedding lookups | CPU RAM, or sharded GPU memory | memory-bound: a lookup reads a row and does no multiplication |
>
> GBDT is gradient-boosted decision trees (See A5.3.1). ETL (extract, transform, load) is the jobs that turn raw logs into features.

**Synchronous training** runs in three steps per update.

1. Every worker holds the same weights and computes a gradient on its slice of the batch.
2. An all-reduce averages the gradients (See A8.6.1).
3. All workers apply the same update.

The result equals one large batch, and it is reproducible. **The failure attached:** every step waits for the slowest worker.

**Asynchronous training** has no common step.

1. Each worker pulls the current parameters from the parameter servers.
2. It computes a gradient on its own batch.
3. It pushes the gradient. The parameter servers apply it at once, without waiting for any other worker.

No worker waits. **The failure attached: stale gradients.** While one worker computes, the others update the same weights. So its gradient was computed at weights that no longer exist. With N workers taking turns, a gradient is about N - 1 updates old (illustrative). Convergence is noisier, and training can diverge at a high learning rate. Two controls: bound the staleness, so no worker runs more than s steps ahead of the slowest, or lower the learning rate.

<figure class="viz" id="viz-A8-6-2-sync">
<svg viewBox="0 0 720 290" role="img" aria-label="Three workers with different compute times: synchronous steps that wait for the slowest worker, and asynchronous pushes labelled with how many updates old each gradient is"></svg>
<figcaption>Illustration: three workers that need 2.2, 3.1 and 4.3 time units per gradient. Top: synchronous steps, where dashed boxes are time spent waiting. Green lines: the averaged updates. Bottom: asynchronous pushes. Each number is how many updates other workers applied while that gradient was computed, and magenta marks 3 or more.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A8-6-2-sync'),svg=f.querySelector('svg');
const c=[2.2,3.1,4.3],H=13,X=t=>90+t*46,M=Math.max(...c);
let h=`<text x="8" y="18" font-size="14" font-weight="700" fill="var(--ink)">Synchronous: each step waits for the slowest worker</text>`;
const steps=Math.floor(H/M+1e-9);
c.forEach((cw,w)=>{const y=30+w*24;h+=`<text x="8" y="${y+14}" font-size="13" fill="var(--ink)">worker ${w+1}</text>`;
for(let k=0;k<steps;k++){const s=k*M;h+=`<rect x="${X(s).toFixed(1)}" y="${y}" width="${(cw*46).toFixed(1)}" height="18" rx="3" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/>`;
if(M-cw>1e-9)h+=`<rect x="${X(s+cw).toFixed(1)}" y="${y}" width="${((M-cw)*46).toFixed(1)}" height="18" rx="3" fill="none" stroke="var(--mute)" stroke-dasharray="4 3"/>`}});
for(let k=1;k<=steps;k++)h+=`<line x1="${X(k*M).toFixed(1)}" y1="26" x2="${X(k*M).toFixed(1)}" y2="104" stroke="var(--c4)" stroke-width="2"/>`;
const idle=c.map(cw=>(M-cw).toFixed(1));
h+=`<text x="8" y="124" font-size="13" fill="var(--ink)">${steps} averaged updates in ${H} units. Worker 1 waits ${idle[0]} and worker 2 waits ${idle[1]} units of every ${M}.</text>`;
h+=`<text x="8" y="152" font-size="14" font-weight="700" fill="var(--ink)">Asynchronous: each worker pushes when ready</text>`;
const ev=[];c.forEach((cw,w)=>{for(let t=cw;t<=H+1e-9;t+=cw)ev.push([t,w,t-cw])});ev.sort((a,b)=>a[0]-b[0]);
const st=ev.map(([t,w,p])=>ev.filter(e=>e[0]>p+1e-9&&e[0]<t-1e-9).length);
c.forEach((cw,w)=>{h+=`<text x="8" y="${178+w*24}" font-size="13" fill="var(--ink)">worker ${w+1}</text>`});
ev.forEach(([t,w,p],i)=>{const y=164+w*24;h+=`<rect x="${X(p).toFixed(1)}" y="${y}" width="${((t-p)*46-2).toFixed(1)}" height="18" rx="3" fill="${st[i]>=3?'var(--c2)':'var(--c1)'}" fill-opacity="0.35" stroke="${st[i]>=3?'var(--c2)':'var(--c1)'}"/><text x="${(X(t)-8).toFixed(1)}" y="${y+14}" text-anchor="end" font-size="13" fill="var(--ink)">${st[i]}</text>`});
h+=`<line x1="${X(0)}" y1="240" x2="${X(H)}" y2="240" stroke="var(--mute)"/>`;
for(let t=0;t<=H;t+=2)h+=`<line x1="${X(t)}" y1="236" x2="${X(t)}" y2="244" stroke="var(--mute)"/><text x="${X(t)}" y="258" text-anchor="middle" font-size="13" fill="var(--mute)">${t}</text>`;
h+=`<text x="8" y="258" font-size="13" fill="var(--mute)">time units</text>`;
const avg=st.reduce((a,b)=>a+b,0)/st.length,mx=Math.max(...st);
h+=`<text x="8" y="282" font-size="13" fill="var(--ink)">${ev.length} updates, and no worker waits. A gradient is ${avg.toFixed(1)} updates old on average, about N - 1 = 2; the oldest is ${mx}.</text>`;
svg.innerHTML=h})();
</script>
</figure>

The slowest worker suffers most. Its gradients take longest to compute, so more updates arrive in between. In the figure its last gradient is 4 updates old.

**The parameter-server setup** splits the work into three roles.

| Role | Holds | Does |
|---|---|---|
| reader | nothing persistent | reads log files, parses rows, hashes IDs, builds batches |
| trainer (worker) | the dense layers and one batch | runs the forward and backward pass; pulls the embedding rows its batch needs and pushes their gradients |
| parameter server | one shard of the parameters, mainly embedding rows by hash of ID | stores them, runs the optimizer update, answers pulls |

**Why CPU recommendation training used it.** The model is mostly embedding tables, with little dense compute per row. The creator_id table alone is 3.2 billion parameters (See B1.4.5). Tables of hundreds of GB fit in the combined RAM of many CPU machines, and they did not fit in GPU memory. Staleness also costs less for embeddings. A batch of 256 touches at most 256 of the creator table's 50 million rows, about 0.0005%. So two workers rarely update the same row at once. Every worker updates the dense layers, so those take the full staleness.

GPU training with sharded tables, all-to-all and all-reduce is now common where the tables fit in the total GPU memory (See A8.6.1). Very large sparse CPU systems still run asynchronous parameter servers. Li et al. 2014, "Scaling Distributed Machine Learning with the Parameter Server", describes the design (check against the paper).

> PITFALL: Expecting asynchronous training to give the same model as synchronous training, only faster. Each asynchronous gradient was computed at older weights, so the two runs follow different paths. Asynchronous runs are also not reproducible, because the order of the pushes changes from run to run.

**The rule.** Put dense matrix math on GPUs and branching or memory-bound work on CPUs. Use synchronous training when the model fits in the total GPU memory, because it is equal to one large batch. Asynchronous parameter servers trade stale gradients for no waiting. The trade is cheapest for embedding rows, which few workers touch at once.

**What goes wrong.**

- A synchronous step is as slow as its slowest worker. In the figure, worker 1 waits 2.1 of every 4.3 units.
- Asynchronous gradients are stale, about N - 1 updates old. At a high learning rate, training can diverge.
- The dense layers take the full staleness, because every worker updates them.
- A table of hundreds of GB placed on one GPU does not fit. It needs sharding across GPUs, or the RAM of many CPU machines.

#### Check yourself

1. Walk through one asynchronous update by a trainer in the parameter-server setup. What does it pull, what does it push, and why can its gradient be stale?
2. A team trains a click model for an ads platform on 200 CPU machines with asynchronous parameter servers. Its loss becomes unstable after they add more trainers. Why, and what two controls do they have?
3. Why does staleness hurt the embedding rows less than the dense layers? Use the creator table and a batch of 256.

<details><summary>Answers</summary>

1. A reader builds a batch with hashed IDs. The trainer pulls the current dense weights and the embedding rows its batch needs from the parameter servers. It runs the forward and backward pass and pushes the gradients. The parameter servers apply them at once. Meanwhile, other trainers pushed their own updates, so the weights the gradient was computed at have already changed. With N trainers, it is about N - 1 updates old.
2. More trainers make each gradient older, about N - 1 updates with N trainers. Stale gradients make convergence noisier and can make it diverge at a high learning rate. The controls are to bound the staleness, so no trainer runs more than s steps ahead of the slowest, or to lower the learning rate.
3. A batch of 256 touches at most 256 of the creator table's 50 million rows, about 0.0005%. So two workers rarely update the same row at the same time, and a row's gradient is rarely computed at an outdated value. Every worker updates every dense weight in every step, so the dense layers take the full staleness.

</details>

*Source: core A8.6 (Training Hardware: CPU vs GPU, Synchronous vs Asynchronous, Parameter Servers; Training at Scale); core A8.2 (GPU batching); core A8.9 (Cost Optimization); core B1.4 (parameter counts); review R02 #47.*

#### What to remember

- The dense layers are small (the deep network has about 1 million weights, about 4 MB) and the embedding tables are large (creator_id alone is 3.2 billion). So the dense layers are replicated and the tables are sharded.
- Data parallelism: every GPU holds a full copy, takes a slice of the batch, and an all-reduce averages the gradients. 8 GPUs x 256 = 2,048, so AdamW's learning rate becomes 0.001 x sqrt(8) = about 0.0028, with warmup.
- A 3B-row table of 64 numbers is 768 GB of weights and 2,304 GB with Adam's m and v: at least 29 GPUs of 80 GB. Data parallelism alone cannot hold it.
- Sharding splits a table table-wise, row-wise or column-wise, and an all-to-all moves the looked-up rows in every step. Hashing 3B IDs into 100M rows takes 25.6 GB (76.8 GB with Adam state), with about 30 IDs sharing each row.
- Synchronous training equals one large batch and waits for the slowest worker. Asynchronous training never waits, and each gradient is about N - 1 updates old.
- Parameter servers hold sharded embedding rows in CPU RAM and run the optimizer; readers build batches and trainers compute gradients. Staleness costs less for embedding rows, because one batch touches very few of them.
- GPUs run dense math: training, and the ranker at 200 requests per second per GPU. CPUs run GBDT, feature ETL and ANN search on a compressed index.

## A8.7 Monitoring and alerting

A8.4 to A8.6 put a model into production and kept it fresh. This module asks how the team learns within minutes that production is broken, without so many false alarms that people stop reading them. It comes after release and retraining, because every release and every retrain is a change that monitoring must check. Topic A8.7.1 shows why no single metric is enough, and reads three views together. Topic A8.7.2 adds model health: the checks that the answers are still good while latency and errors look fine. Topic A8.7.3 gives the dashboard and its alert lines. Topic A8.7.4 sorts alerts by severity and counts the false pages. Topic A8.7.5 gives the order of checks when latency jumps. Topic A8.7.6 covers the serious failures, which make the dashboard look better.

### A8.7.1 Three views of system health

**The question.** Why is no single metric enough to tell whether the system is healthy?

Each stage can fail while the other stages' metrics stay unchanged. So the team watches three views, one per part of the system, and reads the disagreement between them.

> EXAMPLE: One morning the dashboard shows CTR down 6% (an illustrative case).
>
> | View | Its metrics | This morning |
> |---|---|---|
> | retrieval | Recall@100, cold-start recall, diversity of the candidates | unchanged |
> | ranking | nDCG@10, AUC and log loss per head, fairness across creators and categories | unchanged |
> | system | end-to-end CTR, watch time and engagement; DAU, retention and churn; latency; cost per request | CTR down 6% |
>
> The pipeline views are fine, and the system view is down. So the problem is outside the models: the UI, an app crash, the network, or a client release.

Each view answers its own question.

1. **The retrieval view asks whether the candidates included good videos.** Recall@100 is the share of the videos a user engaged with that appear among retrieval's 100 (See A7.3.2). Cold-start recall is the same number for new users. Candidate diversity asks whether the 100 already cover several kinds of video.
2. **The ranking view asks whether ranking ordered the candidates well.** nDCG@10 scores the order of the top 10, with more credit for good videos higher up (See A7.3.5). AUC and log loss are read per head: AUC for the order within a head, log loss for its values. Fairness asks whether some creators or categories are pushed down.
3. **The system view asks whether users got value, and whether the system can carry the traffic.** It holds the engagement metrics, the platform metrics (DAU, retention, churn), latency and cost per request.
4. **The on-call engineer reads the views together.** This is the engineer assigned to respond to alerts at that hour. The pattern of agreement points at the faulty part.

**Why one view is not enough.** Ranking's metrics are computed on the candidates that retrieval returned. Suppose retrieval stops returning some good videos. Ranking never sees them, so its nDCG on the remaining candidates can stay flat. Retrieval sets a ceiling that no later stage can raise: at 60% retrieval recall, the whole pipeline is capped at 60% (See A9.1.2). In the other direction, the model metrics cannot see a broken app screen at all.

**Three patterns, and how to read them.**

| Pattern | Reading |
|---|---|
| system down, pipeline fine | not the model: the UI, a crash, the network, a client release |
| pipeline up, system flat | a real improvement that did not reach the user, usually in positions below the 10 that are shown |
| everything better than usual | check whether something got easier rather than better: the eval set, a user filter, the candidate count |

The third row needs care. A metric can rise because the task changed. An eval set with fewer hard users, or a filter that removes them, raises the metrics with no better model.

**The rule.** Watch one view per part of the system, and diagnose from the disagreement between them. A drop in only the system view points outside the models. A gain in only the pipeline views points at positions the user never sees.

**What goes wrong.**

- Watching only CTR shows that something broke, and not where.
- Watching only the model metrics misses an app crash or a UI change.
- Reading "everything better than usual" as success, when the eval set or a filter changed.
- Reading a flat nDCG as "retrieval is fine". nDCG is computed on retrieval's output, so it cannot see what retrieval lost.

#### Check yourself

1. CTR drops 6%, while Recall@100, nDCG@10 and the per-head AUCs are unchanged. Walk through what each view says and where you look next.
2. An online shop sees orders fall 5% in an afternoon. Search recall and the ranking metrics are unchanged, and checkout errors have risen. Which view shows the fault, and is it a model problem?
3. Offline Recall@100 rises from 65% to 75% overnight with no model change. What do you check before reporting a gain?

<details><summary>Answers</summary>

1. The retrieval view is unchanged, so the candidate sets still hold good videos. The ranking view is unchanged, so their order is as good as before. Only the system view is down. So the fault is outside the models: look at the UI, app crashes, the network and recent client releases.
2. The system view, through the checkout errors. The pipeline metrics are unchanged, so the search models still return and order products as before. This is not a model problem. The checkout path is failing.
3. Whether something got easier rather than better. Check the eval set: did it change, or lose hard users? Check the user filters, and check the candidate count. A gain with no model change is first a sign that the measurement changed.

</details>

*Source: core A8.7 (Monitoring the Full Pipeline; The Lesson That Runs Through All of A7 and A8); qa Q143; core A9.1 (retrieval sets the ceiling).*

### A8.7.2 Model health: calibration, feature coverage and negative feedback

**The question.** Latency and errors say that the service answers. Which measurements say that the answers are still good?

System health and model health are separate. System health is latency, QPS, errors and cost. Model health is whether the predictions are still right. A model can degrade while every system metric stays green.

> EXAMPLE: At 09:00 a feature pipeline starts returning default values for one user feature (an illustrative case). The lookup does not fail. It returns the default.
>
> | Metric | 08:00 | 10:00 |
> |---|---|---|
> | p99 latency | 280ms | 280ms |
> | error rate | 0.01% | 0.01% |
> | coverage of the feature | 99% | 60% |
>
> Latency and errors are unchanged, so every system metric stays green. The model receives defaults for 40% of requests and scores them with no error. Only the coverage check shows the cause.

<figure class="viz" id="viz-A8-7-2-health">
<svg viewBox="0 0 720 262" role="img" aria-label="Four small charts from 06:00 to 15:00: p99 latency and error rate stay flat, feature coverage drops from 99% to 60% at 09:00, and CTR declines slowly after 09:00">
<text x="4" y="18" font-size="14" font-weight="700" fill="var(--ink)">A feature pipeline starts returning defaults at 09:00</text>
<g font-size="13" fill="var(--ink)">
<text x="10" y="46" font-weight="700">p99 latency</text><text x="350" y="46" text-anchor="end" fill="var(--mute)">280 ms</text>
<rect x="10" y="54" width="340" height="60" rx="4" fill="var(--soft)" stroke="var(--line)"/><line x1="10" y1="84" x2="350" y2="84" stroke="var(--c1)" stroke-width="2"/>
<text x="370" y="46" font-weight="700">error rate</text><text x="710" y="46" text-anchor="end" fill="var(--mute)">0.01%</text>
<rect x="370" y="54" width="340" height="60" rx="4" fill="var(--soft)" stroke="var(--line)"/><line x1="370" y1="98" x2="710" y2="98" stroke="var(--c1)" stroke-width="2"/>
<text x="10" y="144" font-weight="700">coverage of the feature</text><text x="350" y="144" text-anchor="end" fill="var(--c2)">99% -> 60%</text>
<rect x="10" y="152" width="340" height="60" rx="4" fill="var(--soft)" stroke="var(--line)"/><path d="M10 158 H123 V191 H350" fill="none" stroke="var(--c2)" stroke-width="2"/>
<text x="370" y="144" font-weight="700">CTR (illustration)</text><text x="710" y="144" text-anchor="end" fill="var(--mute)">declines slowly</text>
<rect x="370" y="152" width="340" height="60" rx="4" fill="var(--soft)" stroke="var(--line)"/><path d="M370 168 H483 L710 194" fill="none" stroke="var(--c3)" stroke-width="2"/>
</g>
<g stroke="var(--mute)" stroke-dasharray="4 3"><line x1="123" y1="54" x2="123" y2="114"/><line x1="483" y1="54" x2="483" y2="114"/><line x1="123" y1="152" x2="123" y2="212"/><line x1="483" y1="152" x2="483" y2="212"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="10" y="232" text-anchor="start">06:00</text><text x="123" y="232">09:00</text><text x="350" y="232" text-anchor="end">15:00</text><text x="370" y="232" text-anchor="start">06:00</text><text x="483" y="232">09:00</text><text x="710" y="232" text-anchor="end">15:00</text></g>
<text x="4" y="256" font-size="13" fill="var(--mute)">Top: system health. Bottom left: model health. Bottom right: the user metric.</text>
</svg>
<figcaption>The system metrics stay flat after 09:00, so no system alert is raised. The coverage check drops from 99% to 60% at once. CTR declines slowly; its shape is an illustration.</figcaption>
</figure>

**The model-health checks.** Each check reads one way in which the answers can go wrong.

| Check | Measure | A change means |
|---|---|---|
| calibration | per head, per hour and per segment: mean predicted / mean observed, read after the label window | a ratio away from 1.0 with AUC stable: the base rate drifted, or a recalibration was skipped (See A7.5.3) |
| feature coverage | per feature: the share of requests where the value is present and is not the default | a drop, such as 99% to 60%, means an upstream job broke; the model receives defaults and raises no error |
| feature drift | per feature: the histogram against the training window, with a distance score such as PSI | the inputs moved (See A2.5.2) |
| score distribution | per head: the mean and percentiles of the predicted scores, per hour | scores shifted while the inputs are stable: a bug, or training-serving skew (See A2.6.5) |
| ANN recall | exact search on a sample of queries, such as 1,000 per hour; the overlap of its top 100 with the index result | the index is losing items: built from old embeddings, or nprobe reset (See A4.10.2) |
| label volume | events per hour for each type: click, watch>30s, engagement | a drop is a logging fault; a retrain on those logs learns a wrong base rate |
| negative feedback | dislikes, hides, "not interested" and reports per 1,000 impressions | users receive content they do not want |

PSI, the population stability index, is a distance score between two histograms: 0 when they match, larger as they differ.

**Calibration, worked.** The calibration ratio divides the mean predicted probability by the observed rate. A healthy click head predicts a mean of 0.085, and 8.5% of impressions are clicked, so the ratio is 1.0. Suppose a retrain shipped with an old calibrator, and the click outputs run 3 times too high (the case of A5.5.2). The mean prediction is then 0.255 against an observed 0.085, a ratio of 3.0. AUC does not change, because the order within the head is unchanged. But the blend now counts the click term 3 times too much.

The label window sets how fast each check can respond. Click calibration can be read after about 5 minutes. Engagement calibration can be read only after an hour or more, because the engagement label arrives that late (See A2.1.4).

**Negative feedback is the early warning.** A "not interested" or a report arrives seconds after the impression. D7 retention, the share of users who come back on day 7, needs 7 days. So a rising negative-feedback rate is the first signal that the feed serves unwanted content. That includes clickbait that raises CTR. It serves as an A/B guardrail and as a production alert. Each user gives few such actions, so the rate is read per 1,000 impressions and per segment, not per user.

**Label volume protects the next retrain.** A logging fault that drops engagement events looks like users engaging less. A retrain on those logs would learn the lower rate. So a drop in label volume blocks the next retrain at its registry gate, and the live model keeps serving (See A8.4.2).

> KEY: System health says the service answers. Model health says the answers are still good. A pipeline that returns defaults keeps latency flat and lowers quality with no error, so feature coverage and calibration need their own checks.

**The rule.** Monitor the inputs (coverage, drift, label volume), the outputs (score distribution, calibration) and the users' direct reaction (negative feedback) per hour and per segment. Read each one only after its label window.

**What goes wrong.**

- A feature store that returns defaults raises no error. Without a coverage check, quality falls and nothing alerts.
- A calibration ratio read before the label window counts late positives as 0s. The observed rate reads too low, so the ratio reads too high.
- A logging fault that is not caught feeds the next retrain a wrong base rate.
- Negative feedback read per user is mostly zeros. Read per 1,000 impressions, it shows the trend.

#### Check yourself

1. Walk through the 09:00 case. Which metrics stay flat, which check shows the cause, and why does the model raise no error?
2. A music app's skip head has AUC 0.80, unchanged, while its mean predicted skip rate is 0.40 and the observed rate is 0.20. What is the calibration ratio, and what are the two likely causes?
3. The engagement head's calibration ratio reads 1.4 when it is computed 10 minutes after the impressions. Is the head broken?

<details><summary>Answers</summary>

1. p99 latency stays at 280ms and the error rate at 0.01%, because the lookup still answers. It returns a default instead of the value. Feature coverage drops from 99% to 60%, and that check shows the cause. The model takes the defaults as ordinary inputs and scores them, so it raises no error. CTR then declines slowly.
2. The ratio is 0.40 / 0.20 = 2.0. AUC is stable, so the order within the head is fine and the values are off. The two likely causes are drift in the base rate and a skipped recalibration after a retrain.
3. Not yet known. Engagement takes an hour or more to arrive, so at 10 minutes many late positives are still recorded as 0. The observed rate reads too low, so the ratio reads too high. Read it again after the label window.

</details>

*Source: core A8.7 (Model Health: Calibration, Feature Coverage and Negative Feedback); core A7.5 (calibration); core A2.5 (PSI); core A2.1 (Feedback Delay); core A8.8 (Production Failure Modes: upstream ETL or logging fault); review R02 #46.*

### A8.7.3 Dashboards and thresholds

**The question.** Which metrics does the team watch, and where are the alert lines?

Each metric has a baseline, its normal value, and an alert line. The critical dashboard refreshes every 5 minutes.

> EXAMPLE: The critical dashboard.
>
> | Metric | Baseline | Alert when | Distance from baseline |
> |---|---|---|---|
> | CTR | 8.5% | below 8.0% | down 5.9% |
> | Watch time | 195s | below 190s | down 2.6% |
> | Engagement | 3.2% | below 3.0% | down 6.3% |
> | DAU | 10M | below 9.95M | down 0.5% |
> | P99 latency | 280ms | above 300ms | the budget |
> | Error rate | 0.01% | above 0.05% | 5 times the baseline |
> | Staleness, retrieval | under 12h | above 24h | the 6-12 hour retrain plus a margin |
> | Staleness, ranking | under 7 days | above 8 days | the weekly retrain one day late |
> | Cache hit rate | 92% | below 85% | |

The dashboard works in three steps.

1. **Every 5 minutes, the monitoring job computes each metric** over the latest window. That is 288 refreshes a day.
2. **It compares each value with its alert line.**
3. **A crossing raises an alert.** Its severity decides who is told and how fast (See A8.7.4).

<figure class="viz" id="viz-A8-7-3-lines">
<svg viewBox="0 0 720 208" role="img" aria-label="How far below its baseline each user metric may fall before its alert line: CTR 5.9%, watch time 2.6%, engagement 6.3%, DAU 0.5%, with the 2% rollback rule marked">
<text x="4" y="18" font-size="14" font-weight="700" fill="var(--ink)">How far each metric may fall before its alert line</text>
<g font-size="13" fill="var(--ink)">
<text x="8" y="50">CTR: 8.5% -> 8.0%</text><rect x="230" y="36" width="364.7" height="20" rx="3" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/><text x="603" y="51">5.9%</text>
<text x="8" y="80">watch time: 195s -> 190s</text><rect x="230" y="66" width="159" height="20" rx="3" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/><text x="397" y="81">2.6%</text>
<text x="8" y="110">engagement: 3.2% -> 3.0%</text><rect x="230" y="96" width="387.5" height="20" rx="3" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/><text x="626" y="111">6.3%</text>
<text x="8" y="140">DAU: 10M -> 9.95M</text><rect x="230" y="126" width="31" height="20" rx="3" fill="var(--c2)" fill-opacity="0.45" stroke="var(--c2)"/><text x="269" y="141">0.5%</text>
</g>
<line x1="354" y1="30" x2="354" y2="152" stroke="var(--c2)" stroke-width="2" stroke-dasharray="5 4"/>
<text x="362" y="140" font-size="13" fill="var(--c2)">2%: the rollback rule</text>
<line x1="230" y1="160" x2="664" y2="160" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="230" y1="156" x2="230" y2="164"/><line x1="354" y1="156" x2="354" y2="164"/><line x1="478" y1="156" x2="478" y2="164"/><line x1="602" y1="156" x2="602" y2="164"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="230" y="180">0%</text><text x="354" y="180">2%</text><text x="478" y="180">4%</text><text x="602" y="180">6%</text></g>
<text x="664" y="202" font-size="13" fill="var(--mute)" text-anchor="end">fall below the baseline</text>
</svg>
<figcaption>Each bar is the drop from the baseline to the alert line. DAU's line is 0.5% away, so a 2% DAU drop alerts. CTR's line is 5.9% away, so a 2% CTR drop crosses no line.</figcaption>
</figure>

**The lines differ in relative size.** DAU alerts at 0.5% below baseline, 50,000 users. Watch time alerts at 2.6%, CTR at 5.9% and engagement at 6.3%. So a 2% CTR drop crosses no line, and a 0.6% DAU drop does. This is why the 2% rollback rule needs a named metric (See A8.4.3).

**Two error-rate numbers.** The critical dashboard alerts above 0.05%. A separate rule pages on-call above 0.1% (See A8.7.4). The two do not conflict. Between 0.05% and 0.1% the alert is a warning. Above 0.1% it is critical.

**The latency dashboard** watches the serving fleet with its own lines.

| Metric | Alert when |
|---|---|
| p50 latency | above 150ms |
| p95 latency | above 200ms |
| p99 latency | above 300ms, the budget; the baseline is about 280ms |
| error rate | above 0.1% |
| GPU memory use | above 80% |
| request queue depth | above 100 |

p50, p95 and p99 are percentiles: p99 is the latency that 99% of requests stay under (See A8.1.4). The queue depth counts requests waiting for a GPU. It grows when requests arrive faster than the servers finish them (See A8.7.5).

**Staleness lines follow each model's retrain interval.** Staleness is the age of the serving model. Retrieval retrains every 6-12 hours on clicks, and weekly on complete labels. So its age normally stays under 12 hours, and it alerts above 24 hours. The ranker retrains weekly, so it normally stays under 7 days, and it alerts above 8 days: the weekly retrain one day late. Each line is the retrain interval plus a margin. The margin is a design choice, set by how many missed runs a model can tolerate.

> FIXED: An earlier dashboard had one staleness row for every model: under 24 hours as the baseline, and an alert above 48 hours. The ranker retrains weekly, so its normal age passes 48 hours every week. That row would alert every week for a healthy ranker. The lines are now set per model.

**Cache hit rate** is the share of lookups that find their value in the cache. Its baseline is 92%. Below 85%, the cache is too small or corrupted (See A8.3.6).

**The rule.** Give each metric its own baseline and its own alert line. Set a model's staleness line from its own retrain interval.

**What goes wrong.**

- One staleness line for all models: the weekly ranker alerts every week, and people learn to ignore it.
- Reading a CTR drop of 2% as an alert. It is inside CTR's line, which is 5.9% away.
- Treating the 0.05% error-rate line as a page. It is a warning; paging starts above 0.1%.
- Watching latency without queue depth and GPU memory. Those two show the servers filling up.

#### Check yourself

1. Walk through one refresh where DAU reads 9.94M and CTR reads 8.3%. Which lines are crossed, and by how much did each metric fall?
2. A podcast app retrains its episode ranker every 3 days. How would you set its staleness line, and what goes wrong if it copies the retrieval line of 24 hours?
3. The error rate reads 0.07%. Which line has it crossed, and is anyone paged?

<details><summary>Answers</summary>

1. DAU fell from 10M to 9.94M, 0.6%, which is below the 9.95M line, so it alerts. CTR fell from 8.5% to 8.3%, about 2.4%, which is above the 8.0% line, so it does not alert. The refresh compares each value with its own line, and the lines sit at different relative distances.
2. Set it at the retrain interval plus a margin: normally under 3 days, alerting at 3 days plus the number of missed runs the team tolerates. A 24-hour line would alert on every healthy cycle, because the model is normally up to 3 days old.
3. It has crossed the dashboard line of 0.05%. It is in the warning band, 0.05-0.1%, so an alert is sent and no one is paged. Paging starts above 0.1%.

</details>

*Source: core A8.7 (Monitoring and Alerting; Monitoring Latency; Alert severity); core A8.1 (Measuring Latency); core A8.3 (Monitoring Cache Health); review R02 #48.*

### A8.7.4 Alert severity and alert fatigue

**The question.** Which alerts wake someone up, and what do too many alerts cost?

Alerts come in three severities. Only CRITICAL alerts page on-call. On-call is the engineer assigned to respond to alerts at that hour. A page is an alert that reaches that engineer at once, at any hour. Too many pages cost more than the engineer's sleep. People stop treating pages as urgent once most pages need no action, and then a real page is missed.

> EXAMPLE: The severity table.
>
> | Severity | What happens | Triggered by |
> |---|---|---|
> | CRITICAL | pages on-call at once | error rate above 0.1%; p99 latency above 500ms; CTR down more than 10%; DAU down more than 2% |
> | WARNING | alerts, with no page | error rate 0.05-0.1%; p99 latency 300-500ms; CTR down 5-10% |
> | INFO | logged for review | normal variance, under 5% |

An alert moves through four steps.

1. **The monitoring job checks each metric** every 5 minutes against its lines (See A8.7.3).
2. **It assigns a severity** from the table above.
3. **A CRITICAL alert pages on-call.** A WARNING goes to the team's alert channel, and INFO goes to the log.
4. **The page links to a runbook,** and the on-call engineer starts with its first step.

**The rule behind the split.** Page when users are harmed now and a person can act now. Otherwise, open a ticket for working hours. A p99 above 500ms harms every slow request now, and a rollback can fix it now. A CTR drop of 5-10% is a warning, and the team reviews it in working hours. Past 10% it becomes critical and pages.

**How many false pages.** A check can alert when nothing is wrong. Call the share of checks that do this the false-alarm rate per check. Suppose 8 metrics are checked every 5 minutes.

```
8 metrics x 288 refreshes a day  =  2,304 checks a day
2,304 x 0.1% false-alarm rate    =  2.3 false alerts a day
```

A rate of 0.1% per check sounds negligible. But at 2,304 checks a day, it gives more than 2 false pages every day. This is the multiple-comparisons problem: each check is a test, and many tests at a fixed false-alarm rate produce false alarms in proportion to their number (See B2.4.2). Move the slider to change the rate per check.

<figure class="viz" id="viz-A8-7-4-fatigue">
<div class="ctl"><label for="s874">False-alarm rate per check</label><input type="range" id="s874" min="0" max="6" step="1" value="3"><output id="o874"></output></div>
<svg viewBox="0 0 720 270" role="img" aria-label="False alerts over one week from 8 metrics checked every 5 minutes, at the chosen false-alarm rate per check, one square per false alert"></svg>
<figcaption>8 metrics, each checked every 5 minutes: 2,304 checks a day. Each square is one false alert, spread over the days in proportion to the expected count. No real incident is drawn.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A8-7-4-fatigue'),svg=f.querySelector('svg'),r=f.querySelector('#s874'),o=f.querySelector('#o874');
const R=[0.0001,0.0002,0.0005,0.001,0.002,0.005,0.01],N=8*288,D=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const pc=v=>(v*100).toString()+'%';
const draw=()=>{const q=R[+r.value],e=N*q,wk=7*e,p1=1-Math.pow(1-q,N);o.textContent=pc(q);
let h=`<text x="8" y="22" font-size="14" fill="var(--ink)">8 metrics x 288 checks a day = ${N.toLocaleString('en-US')} checks. At ${pc(q)} per check:</text>`;
h+=`<text x="8" y="44" font-size="14" font-weight="700" fill="${e>=1?'var(--c2)':'var(--ink)'}">${e.toFixed(e<10?1:0)} false alerts a day, about ${Math.round(wk)} a week. Chance of at least one in a day: ${Math.round(p1*100)}%.</text>`;
const base=232;
D.forEach((d,i)=>{const n=Math.floor(e*(i+1)+1e-9)-Math.floor(e*i+1e-9),x=70+i*90;
for(let k=0;k<n;k++){const col=k%2,row=Math.floor(k/2);h+=`<rect x="${x+col*14}" y="${base-14-row*14}" width="11" height="11" rx="2" fill="var(--c2)" fill-opacity="0.6"/>`}
h+=`<text x="${x+12}" y="${base+20}" text-anchor="middle" font-size="13" fill="var(--mute)">${d}</text><text x="${x+12}" y="${base+38}" text-anchor="middle" font-size="13" fill="var(--ink)">${n}</text>`});
h+=`<line x1="60" y1="${base}" x2="690" y2="${base}" stroke="var(--mute)"/>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

At 0.1% per check, a week brings about 16 false alerts. At 1%, it brings about 161, 23 a day. No team reads 23 false pages a day with care.

> WEAK: These two are easy to confuse: the false-alarm rate of one check, and the number of false pages per day. The first is a share, 0.1%, and it sounds negligible. The second multiplies that share by the number of checks, 2,304 a day, and gives more than 2 false pages daily. The cost is that people stop reading alerts, so a real page gets missed.

**Runbooks.** Each paging alert links to a runbook. A runbook states what the alert means, the first checks (as in A8.7.5), the mitigation steps and whom to escalate to. The mitigation steps are concrete: the rollback command, or the switch for a circuit breaker or a fallback (See A8.8.2). The on-call engineer at night often does not own the failing component. So the runbook puts mitigation first and diagnosis second.

**Ownership.** Each alert names one owning team. A split for this system (a design choice):

| Team | Owns | Paged for |
|---|---|---|
| model team | models, calibrators, retrain pipelines, registry entries, model configs such as blend weights | a CTR or engagement drop; calibration; a bad model or config push |
| platform (serving) team | the serving fleet, latency, scaling, breakers, caches, feature-store availability | error rate, p99 latency, capacity |
| data pipeline team | logging, ETL, label and feature pipelines | label volume, feature coverage, staleness |

The failure attached is an alert with no owner. A feature-coverage drop is an example. The model team sees quality fall, the platform team sees a healthy service, and neither team acts.

> WEAK: Alerting on "numbers got worse" misses the most serious failures in this system. Each of them makes the dashboard look better or leaves it unchanged (See A8.7.6). So severity rules alone cannot catch them.

Drift detection, the comparison of today's inputs with the training data, has its own checks (See A2.5.2).

**The rule.** Page only when users are harmed now and a person can act now. Keep the paging list short, because false pages grow with the number of checks. Give every paging alert a runbook and one owning team.

**What goes wrong.**

- Paging on every metric: 2,304 checks a day at 0.1% give more than 2 false pages a day, and real pages get ignored.
- Adding metrics to the paging list "to be safe": 16 metrics give 4,608 checks and about 4.6 false pages a day.
- A runbook that starts with diagnosis: the on-call engineer diagnoses a component they do not own, and the mitigation waits.
- An alert with no owner: every team sees a reason why it is not theirs.

#### Check yourself

1. Walk through why a 0.1% false-alarm rate per check gives more than 2 false pages a day in this system.
2. A hospital monitor checks 12 vital signs every minute, each with a 0.1% false-alarm rate. How many false alarms does one patient's monitor raise in a day, and what does that do to the nurses?
3. A CTR drop of 7% appears at 03:00. Which severity is it, is anyone woken, and what would change that?

<details><summary>Answers</summary>

1. 8 metrics are checked every 5 minutes, so 288 times a day each: 8 x 288 = 2,304 checks. Each check alerts falsely 0.1% of the time, so 2,304 x 0.001 = 2.3 false alerts a day. On-call gets more than 2 false pages daily if all of them page.
2. 12 signs x 1,440 minutes = 17,280 checks a day. At 0.1% that is about 17 false alarms a day for one patient. The nurses learn that most alarms need no action, so they respond more slowly, and a real alarm can be missed. This is the same multiple-comparisons effect.
3. A CTR drop of 5-10% is a WARNING. It sends an alert and pages no one, and the team reviews it in working hours. It would page if CTR fell more than 10%, or if a critical line were crossed at the same time, such as DAU down more than 2% or p99 above 500ms.

</details>

*Source: core A8.7 (Alert severity; Monitoring and Alerting); core A8.8 (Postmortems, Runbooks and Ownership); core B2.4 (multiple comparisons); weakness 06 (Module 6.6 audit: alerting, silent failure).*

### A8.7.5 Triage when latency spikes

**The question.** p99 latency jumps. What do you check first, and in what order?

Four checks, in order: the model version, the traffic, the infrastructure, and the data freshness. The list starts with the change that is quickest to undo.

> EXAMPLE: At 14:05, p99 latency rises from its 280ms baseline to 450ms (an illustrative case). That is in the warning band, 300-500ms.
>
> | Check | The question | Where to look | If yes |
> |---|---|---|---|
> | 1. model version | was a new model deployed? | the change log and the registry | roll back to the previous tag, about 2 minutes |
> | 2. traffic | did DAU or QPS spike? | QPS, request queue depth above 100, GPU use | shed load and apply backpressure; scale out |
> | 3. infrastructure | is a GPU down? | the fleet's health checks, GPU memory above 80% | replace it; meanwhile the others carry its share of the load |
> | 4. data freshness | is the retrieval index stale? | retrieval staleness above 24 hours; ANN recall | rebuild the index (about 1 hour), or roll back the tower and the index together |

Walk through the four checks.

1. **On-call checks the model version first.** A deploy happens at a known time, and the registry can undo it in about 2 minutes (See A8.4.2). A deploy at 14:00 followed by a jump at 14:05 points straight at the new model.
2. **Then on-call checks the traffic.** Near saturation, latency rises faster than load. A system that is comfortable at 60% utilization can fail at 85% (See A8.1.4). So latency problems often appear suddenly and follow traffic rather than deploys.
3. **Then on-call checks the infrastructure.** A GPU that is down removes capacity. The same traffic then loads each remaining GPU more.
4. **Finally, on-call checks data freshness.** The staleness line on the dashboard shows whether the index rebuild ran (See A8.7.3).

**Why traffic makes every request slow.** A GPU ranking server handles 200 requests per second. Suppose 300 arrive per second (an illustrative spike).

1. The queue grows by 300 - 200 = 100 requests every second.
2. After 1 second, 100 requests wait ahead of a new one. It waits 100 / 200 = 0.5 seconds before its forward pass starts.
3. 0.5 seconds is longer than the whole 300ms budget.
4. So every request that arrives after that point misses the budget, not only the extra third.

The figure shows the wait of a newly arriving request as the spike goes on.

<figure class="viz" id="viz-A8-7-5-queue">
<div class="ctl"><label for="s875">Requests arriving per second</label><input type="range" id="s875" min="150" max="400" step="25" value="300"><output id="o875"></output><button type="button" id="b875">Shed load to 200 per second</button></div>
<svg viewBox="0 0 720 270" role="img" aria-label="The wait of a newly arriving request at a ranking server that handles 200 requests per second, over 3 seconds, against the 300ms budget"></svg>
<figcaption>One ranking server that finishes 200 requests per second. Arrivals are drawn as perfectly even, so no queue forms below 200 per second. Real arrivals vary, so latency rises before 100% load (See A8.1.4).</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A8-7-5-queue'),svg=f.querySelector('svg'),r=f.querySelector('#s875'),o=f.querySelector('#o875'),b=f.querySelector('#b875');
const C=200,B=0.3,X=t=>80+t*200,Y=w=>210-Math.min(w,1)*150;let shed=false;
const draw=()=>{const a=+r.value,eff=shed?Math.min(a,C):a,g=Math.max(0,eff-C),w=t=>g*t/C;
o.textContent=a+' per second';b.setAttribute('aria-pressed',String(shed));b.style.borderColor=shed?'var(--c2)':'';b.style.color=shed?'var(--c2)':'';
let h=`<line x1="${X(0)}" y1="${Y(B)}" x2="${X(3)}" y2="${Y(B)}" stroke="var(--c4)" stroke-width="2" stroke-dasharray="6 4"/><text x="${X(3)}" y="${Y(B)-6}" text-anchor="end" font-size="13" fill="var(--c4)">the whole 300ms budget</text>`;
h+=`<line x1="${X(0)}" y1="210" x2="${X(3)}" y2="210" stroke="var(--mute)"/><line x1="${X(0)}" y1="60" x2="${X(0)}" y2="210" stroke="var(--mute)"/>`;
[0,1,2,3].forEach(t=>{h+=`<line x1="${X(t)}" y1="206" x2="${X(t)}" y2="214" stroke="var(--mute)"/><text x="${X(t)}" y="230" text-anchor="middle" font-size="13" fill="var(--mute)">${t} s</text>`});
[0,0.5,1].forEach(v=>{h+=`<text x="${X(0)-8}" y="${Y(v)+5}" text-anchor="end" font-size="13" fill="var(--mute)">${v} s</text>`});
h+=`<text x="${X(3)}" y="230" text-anchor="end" font-size="13" fill="var(--mute)" dx="0" dy="18">time since the spike began</text>`;
const tc=g>0?Math.min(3,1/g*C):3;
h+=`<polyline points="${X(0)},${Y(0)} ${X(tc).toFixed(1)},${Y(w(tc)).toFixed(1)}${tc<3?` ${X(3)},${Y(1)}`:''}" fill="none" stroke="var(--c2)" stroke-width="3"/>`;
if(tc<3)h+=`<text x="${X(tc)+6}" y="${Y(1)+16}" font-size="13" fill="var(--c2)">above 1 s</text>`;
let l1,l2;
if(g===0){l1=shed&&a>C?`Shedding ${a-C} requests a second to the fallback keeps the queue empty.`:`${a} arrive each second, and the server can finish ${C}: no queue forms.`;l2='A new request starts its forward pass at once and finishes within budget.'}
else{const tx=B*C/g;l1=`${a} arrive each second, and the server finishes ${C}: the queue grows by ${g} requests a second.`;
l2=`After 1 s a new request waits ${g} / ${C} = ${(g/C).toFixed(2)} s. From ${tx.toFixed(1)} s on, the wait alone exceeds 300ms.`}
h+=`<text x="8" y="22" font-size="14" fill="var(--ink)">${l1}</text><text x="8" y="44" font-size="14" font-weight="700" fill="${g?'var(--c2)':'var(--ink)'}">${l2}</text>`;
h+=`<text x="8" y="80" font-size="13" fill="var(--mute)">wait</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);b.addEventListener('click',()=>{shed=!shed;draw()});draw()})();
</script>
</figure>

**Two controls for a spike.**

1. **Backpressure.** Each service's queue has a fixed limit. Beyond it, the service rejects a new request at once with a "busy" reply. The caller then serves its fallback at once, instead of waiting for a timeout. A request that would wait past the budget is rejected early, because an answer after 300ms is already useless.
2. **Load shedding.** The system drops or degrades the lowest-priority work first, so the work that remains finishes in time. An order for this system (a design choice):
   - first, work no user is waiting for: shadow traffic (See A8.4.3), background cache refreshes, extra logging;
   - then, a share of requests served from the cached or popularity list instead of the full pipeline (See A8.2.4);
   - last, the full pipeline for the remaining requests.

In the example, shedding one third of the requests to the fallback lets the other 200 per second finish within budget. Without shedding, almost no request finishes within budget.

**Scaling out does not cover the first minutes.** A new ranking server must load and warm the model before it takes traffic (See A8.4.2). So shedding carries the load until the new capacity arrives. A spike known in advance, such as a scheduled event, is handled by adding capacity before it. The release checklist's load test at 10x peak traffic checks that these controls work (See A8.4.3).

**The rule.** Check the most recent change first, then the load, then the machines, then the data. Under overload, reject or degrade early, so the requests that remain finish in time.

**What goes wrong.**

- Starting with deep diagnosis while a fresh deploy sits in the change log. A 2-minute rollback would have ended the incident.
- Letting a 300-per-second spike queue on a 200-per-second server: after 1 second every new request waits 0.5 seconds.
- Retrying requests that time out during a spike. Each retry adds load to the overloaded server.
- Counting on autoscaling for the first minutes. New servers must load and warm the model first.

#### Check yourself

1. p99 jumps to 450ms at 14:05, five minutes after a model deploy. Walk through the four checks. Where do you stop, and what do you do?
2. A ticket-sales site's checkout service handles 1,000 requests per second, and 3,000 arrive when a concert goes on sale. Without controls, what happens to a request that arrives after 1 second? What do backpressure and load shedding change?
3. Arrivals are 250 per second against 200 per second of capacity. How long does a new request wait after 2 seconds?

<details><summary>Answers</summary>

1. The first check, the model version, finds a deploy at 14:00. So on-call rolls back to the previous registry tag, which takes about 2 minutes, and watches p99 return toward 280ms. The next checks follow only if p99 stays high after the rollback: traffic, then GPUs, then index freshness.
2. The queue grows by 2,000 requests a second. After 1 second a new request waits 2,000 / 1,000 = 2 seconds before it is served, so it fails, and so does almost every later one. Backpressure rejects requests beyond the queue limit at once with "busy", so the caller can show a fallback quickly. Load shedding serves two thirds of the requests a degraded response, so the 1,000 per second that remain finish in time.
3. The queue grows by 50 requests a second, so after 2 seconds 100 requests wait ahead. At 200 per second that is 100 / 200 = 0.5 seconds, which is past the 300ms budget.

</details>

*Source: core A8.7 (When latency spikes; Monitoring Latency); core A8.8 (Traffic Spikes: Backpressure and Load Shedding; Production Failure Modes); core A8.1 (Optimizing the Tail); core A8.4 (Train -> Publish -> Serve, step 4); review R02 #47.*

### A8.7.6 Silent failures: damage that improves the dashboard

**The question.** Why do the worst failures in this system not trigger alerts?

Every serious failure in this system makes the dashboard look better, or leaves it unchanged. An alert triggers when a number gets worse. So a monitoring strategy built on "alert when numbers get worse" catches none of these failures.

> EXAMPLE: A team caches each user's final ranked feed for 15 minutes.
>
> | Signal | What it shows | Dashboard |
> |---|---|---|
> | latency | improves, because most requests skip the pipeline | looks better |
> | cost | improves, because fewer model calls run | looks better |
> | error rate | unchanged, because nothing is failing | nothing is failing |
>
> Meanwhile the product is broken. A user watches three cooking videos, and the feed does not change for 15 minutes.

A silent failure is approved and stays in production in four steps.

1. **A team proposes a change with a benefit the dashboard measures:** lower latency, or lower cost.
2. **The cost appears where no one looks daily:** in an offline report, or in a slow decline over weeks.
3. **Every watched signal says the change worked,** so it is approved.
4. **The damage builds over weeks.** Engagement then declines, and the decline is blamed on the model, the content mix or the season.

**Five failures with the same shape.**

| Failure | What the dashboard shows | The damage |
|---|---|---|
| retrieval quality cut for latency, such as a lower nprobe (See A8.2.2) | latency improves | Recall@K falls offline, and CTR declines slowly online, worst for cold users |
| the final feed cached (See A8.3.5) | latency and cost improve | the feed ignores what the user just did; engagement declines over weeks |
| an uncalibrated blend (See A5.5.2) | every ranking metric is unchanged | with click outputs 3 times too high, video X beats video Y, 0.332 to 0.313, although Y is better |
| negative downsampling in the eval set (See A7.4.3) | PR-AUC improves | precision reads 84.2% against 20,000 kept negatives, and the true value against all 980,000 is 9.8% |
| interference between A/B arms (See A7.9.4) | the effect looks small, not broken | the test measures the wrong effect, and no validity check raises an alarm |

**The cheapest saving to approve is the most expensive one to take.** Compare two proposals that each save 20ms (round numbers, for illustration).

| Proposal | The visible cost | The real cost |
|---|---|---|
| reduce nprobe | none on the dashboard; latency improves at once | a recall drop on an offline report nobody reads daily, and a slow CTR decline blamed on the season |
| quantize the ranker | "1% of nDCG", a specific number in the proposal that a named person signs off | that 1% |

The proposal with the larger real cost carries the smaller visible cost. A retrieval error is also permanent, because no later stage can score a video that retrieval never returned.

**The defence: place the damage metric beside the improving one.** Each metric that a change can improve gets a partner on the same dashboard. The partner is the metric that shows the damage.

<figure class="viz" id="viz-A8-7-6-pairs">
<svg viewBox="0 0 720 210" role="img" aria-label="Four metric pairs: latency with recall, nDCG with coverage, AUC with calibration, and the aggregate with per-segment results">
<defs><marker id="arr-A8-7-6" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="20" y="20">the metric a change improves</text><text x="420" y="20">placed beside it: shows the damage</text></g>
<g font-size="14" fill="var(--ink)">
<rect x="20" y="34" width="260" height="34" rx="6" fill="var(--c4)" fill-opacity="0.2" stroke="var(--c4)"/><text x="34" y="56">latency</text>
<rect x="420" y="34" width="280" height="34" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/><text x="434" y="56">recall</text>
<rect x="20" y="78" width="260" height="34" rx="6" fill="var(--c4)" fill-opacity="0.2" stroke="var(--c4)"/><text x="34" y="100">nDCG</text>
<rect x="420" y="78" width="280" height="34" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/><text x="434" y="100">coverage</text>
<rect x="20" y="122" width="260" height="34" rx="6" fill="var(--c4)" fill-opacity="0.2" stroke="var(--c4)"/><text x="34" y="144">AUC</text>
<rect x="420" y="122" width="280" height="34" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/><text x="434" y="144">calibration</text>
<rect x="20" y="166" width="260" height="34" rx="6" fill="var(--c4)" fill-opacity="0.2" stroke="var(--c4)"/><text x="34" y="188">the aggregate</text>
<rect x="420" y="166" width="280" height="34" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/><text x="434" y="188">per segment</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A8-7-6)"><path d="M284 51 H416"/><path d="M284 95 H416"/><path d="M284 139 H416"/><path d="M284 183 H416"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="350" y="45">same panel</text></g>
</svg>
<figcaption>The four pairs. Green: the metric a change can improve. Magenta: the metric beside it that would show the damage, on the same dashboard panel.</figcaption>
</figure>

Each pair catches one kind of silent failure. Recall beside latency catches a retrieval cut taken for speed. Calibration beside AUC catches a blend fed wrong values. Per-segment results beside the aggregate catch a gain for most users that hides a loss for cold users. Coverage beside nDCG shows whether a better order came from showing fewer distinct videos.

> WEAK: These two are easy to confuse: a failure that makes a number worse, and a failure that makes a number better. Most monitoring is built for the first. The serious failures in this system are of the second kind. The test is to ask, for every change that improves the dashboard, which metric would show its cost, and whether that metric is on the same panel.

**The rule.** For every metric that a change can improve, put the metric that would show its damage on the same panel. Treat a change whose benefit is measured and whose cost is not as unproven.

**What goes wrong.**

- A latency dashboard alone approves a recall cut, and the CTR decline is blamed on the season.
- A cached feed passes every monitor, while users see the same feed for 15 minutes.
- AUC alone cannot see an uncalibrated blend, because the order within each head is unchanged.
- PR-AUC on a downsampled eval set reads 84.2% precision where the truth is 9.8%.

#### Check yourself

1. Walk through why caching the final feed for 15 minutes passes every monitor. Which metric would show the damage?
2. A support team adds a rule that auto-closes any ticket with no customer reply within 24 hours. Average time to close improves. Which metric belongs beside it?
3. Two proposals each save 20ms: reduce nprobe, or quantize the ranker at 1% of nDCG. Which is easier to approve, and which costs more? Why?

<details><summary>Answers</summary>

1. Latency improves, because most requests skip the pipeline. Cost improves, because fewer model calls run. The error rate is unchanged, because nothing fails. So every watched signal says the change worked. The damage is that the feed ignores what the user just did, and engagement declines over weeks. Only engagement shows it, declining over weeks, so engagement must sit beside latency and cost when such a change is judged.
2. A metric that shows whether the closed tickets were actually solved, such as the share of auto-closed tickets that the customer reopens. Time to close improves by definition when tickets close sooner. The pair shows whether the improvement is real.
3. Reducing nprobe is easier to approve: its benefit appears on the latency dashboard at once, and its cost sits in an offline recall report and in a slow CTR decline. It costs more, because retrieval errors are permanent: no later stage can score a video that was never returned. Quantizing states its cost, 1% of nDCG, in the proposal, so a person must accept it by name.

</details>

*Source: core A8.7 (The Lesson That Runs Through All of A7 and A8); core A8.2 (Retrieval: why the cost is permanent; the cheapest saving to approve); core A8.3 (Caching the Output Is a Correctness Failure); core A7.4 (the downsampling trap); core A5.5 (calibration before the blend); qa Q143; weakness 06 (Module 6.6 audit: silent failure).*

#### What to remember

- No single metric shows system health. Three views are read together: retrieval (Recall@100), ranking (nDCG@10, AUC and log loss per head) and the system (CTR, watch time, DAU, latency, cost). The system view down with the pipeline fine points outside the models.
- Model health is separate from system health: a feature store that returns defaults keeps latency flat. Watch the calibration ratio (1.0 is healthy), feature coverage (99% -> 60% means a broken job), label volume, and negative feedback per 1,000 impressions.
- The critical dashboard refreshes every 5 minutes. CTR 8.5% alerts below 8.0%, watch time 195s below 190s, engagement 3.2% below 3.0%, DAU 10M below 9.95M, p99 280ms above 300ms, cache hit rate 92% below 85%.
- Staleness lines follow each model's retrain interval: retrieval alerts above 24 hours, and the weekly ranker above 8 days.
- CRITICAL pages on-call: error rate above 0.1%, p99 above 500ms, CTR down more than 10%, DAU down more than 2%. WARNING alerts without a page, and INFO is logged.
- 8 metrics x 288 refreshes = 2,304 checks a day, so a 0.1% false-alarm rate per check gives more than 2 false pages a day. Page only when users are harmed now and a person can act now.
- A latency spike is checked in this order: the model version, traffic, GPUs, index freshness. At 300 requests per second against 200 of capacity, a new request waits 0.5 seconds after 1 second.
- The serious failures make the dashboard look better. Place recall beside latency, coverage beside nDCG, calibration beside AUC, and per-segment results beside the aggregate.

## A8.8 Disaster recovery

A8.7 detects that a component has failed. This module decides what the user sees while it is down. It comes after monitoring, because a fallback starts only once a failure is detected, and the fallback's own state must be monitored too. Each fallback trades some quality for an answer within the budget: a stale list, lower recall, or less personal features. Topic A8.8.1 gives the fallback and the recovery for each major failure, with their times, and the signal that detects each failure. Topic A8.8.2 gives the principles that make a fallback work when it is needed. It must be tested in drills, chosen in advance, filtered like the normal list, and switched on by a circuit breaker.

### A8.8.1 Fallback scenarios

**The question.** When a component fails, what does the user see instead of an error page, and how does the system recover?

Each major component has a fallback chosen in advance. The fallback serves a worse answer at once, and the recovery steps restore the normal path afterwards.

> EXAMPLE: Three failures, their fallbacks and their recovery.
>
> | Failure | Fallback | What the user sees | Recovery |
> |---|---|---|---|
> | model serving crashes | precomputed results from the cache: yesterday's top-10 per user | a stale but consistent feed, better than an error page | restart the model service (5 min), warm the caches (10 min), resume |
> | the FAISS index is corrupted | content-based retrieval | reasonable recommendations, fast; recall falls from 65% to 45% | rebuild the index (about 1 hour), test it on a canary (10 min), roll it out gradually (30 min) |
> | the feature service is down: no user or item features load | cached features from 1 hour ago | recommendations slightly less personal | restart the feature service, repopulate the cache, resume |

Follow the second scenario step by step.

1. **The monitoring job detects the failure.** ANN recall on sampled queries collapses, or the index's health check fails (See A8.7.2).
2. **The retrieval service switches the two-tower source to content-based retrieval.** Content-based retrieval finds videos whose own description matches a query: the title, category, creator and thumbnail. It does not use the two-tower index, so it still works while that index is corrupted.
3. **Users get recommendations with lower recall,** 45% instead of 65%. Ranking and re-ranking run as usual on the candidates.
4. **The index job rebuilds the index** from the current video vectors, which takes about 1 hour.
5. **The release engineer tests the new index on a canary** for 10 minutes, then rolls it out gradually over 30 minutes. Then the two-tower source serves again.

<figure class="viz" id="viz-A8-8-1-recovery">
<svg viewBox="0 0 720 268" role="img" aria-label="Recovery timelines in minutes: model serving back in about 15 minutes, the index back in about 100 minutes, and the feature service with no times set">
<line x1="20" y1="30" x2="660" y2="30" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="20" y1="26" x2="20" y2="34"/><line x1="116" y1="26" x2="116" y2="34"/><line x1="212" y1="26" x2="212" y2="34"/><line x1="404" y1="26" x2="404" y2="34"/><line x1="660" y1="26" x2="660" y2="34"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="20" y="18">0</text><text x="116" y="18">15</text><text x="212" y="18">30</text><text x="404" y="18">60</text><text x="660" y="18">100 minutes</text></g>
<text x="20" y="56" font-size="14" fill="var(--ink)"><tspan font-weight="700">model serving crashes</tspan> -> fallback: yesterday's top-10 per user</text>
<rect x="20" y="64" width="32" height="20" rx="3" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/><rect x="52" y="64" width="64" height="20" rx="3" fill="var(--c3)" fill-opacity="0.45" stroke="var(--c3)"/>
<text x="20" y="102" font-size="13" fill="var(--mute)">restart 5 min, warm caches 10 min, resume: back in about 15 minutes</text>
<text x="20" y="132" font-size="14" fill="var(--ink)"><tspan font-weight="700">index corrupted</tspan> -> fallback: content-based retrieval, recall 65% -> 45%</text>
<rect x="20" y="140" width="384" height="20" rx="3" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/><text x="212" y="155" font-size="13" fill="var(--ink)" text-anchor="middle">rebuild the index, about 1 hour</text>
<rect x="404" y="140" width="64" height="20" rx="3" fill="var(--c3)" fill-opacity="0.45" stroke="var(--c3)"/><text x="436" y="155" font-size="13" fill="var(--ink)" text-anchor="middle">canary</text>
<rect x="468" y="140" width="192" height="20" rx="3" fill="var(--c4)" fill-opacity="0.35" stroke="var(--c4)"/><text x="564" y="155" font-size="13" fill="var(--ink)" text-anchor="middle">gradual rollout</text>
<text x="20" y="178" font-size="13" fill="var(--mute)">rebuild 60 min, canary 10 min, rollout 30 min: back in about 100 minutes</text>
<text x="20" y="208" font-size="14" fill="var(--ink)"><tspan font-weight="700">feature service down</tspan> -> fallback: cached features from 1 hour ago</text>
<rect x="20" y="216" width="640" height="20" rx="3" fill="none" stroke="var(--mute)" stroke-dasharray="5 4"/><text x="340" y="231" font-size="13" fill="var(--mute)" text-anchor="middle">restart the service, repopulate the cache, resume: no durations set</text>
<text x="20" y="256" font-size="13" fill="var(--mute)">Each fallback serves from the moment of failure until its recovery ends.</text>
</svg>
<figcaption>Recovery times for the three scenarios, in minutes from the failure. The fallback covers the whole bar. Model serving is back in about 15 minutes; the index takes about 100, because the rebuild alone takes about an hour.</figcaption>
</figure>

> FIXED: Content-based retrieval still needs a query. The query is a seed video, such as a recent watch, or signup context for a user with no interactions: country, language, device, a stated interest. An earlier table said content-based retrieval needs no input from the user at all. That describes the item side, where every video's description exists from upload. It does not describe the query.

**Detect and respond: the longer list.** The three scenarios are three rows of a longer list. Each row names the signal that detects the failure, and the first response. The first response limits the harm. The fix comes after it.

| Failure | Detected by | First response |
|---|---|---|
| a dependency is slow | per-dependency latency and timeouts; request p99 above 300ms | a timeout with a default; a circuit breaker (See A8.8.2) |
| a dependency is down | error rate per dependency; above 0.1% pages | the circuit breaker and that dependency's fallback |
| feature store outage | errors; feature coverage drops, such as 99% to 60% | cached features (scenario 3). A lookup that returns defaults raises no error, so the coverage check is the only signal |
| model serving crashes | error rate; the ranking service's health check fails | cached per-user results (scenario 1) |
| bad model push | canary errors and latency; calibration ratio away from 1.0; a score shift; a CTR alert | roll back to the previous registry tag, about 2 minutes |
| bad config push | the served-list metrics change while model health is unchanged; the change log | revert to the previous config version |
| stale or mismatched index | retrieval staleness above 24 hours; ANN recall on sampled queries | rebuild (about 1 hour), or roll back the tower and the index as one unit |
| upstream ETL or logging fault | label volume per type drops; feature drift | block the next retrain at its gate; the live model keeps serving |
| feature version mismatch: training and serving compute a feature differently | the score distribution shifts while the inputs look stable; shadow mode before release | roll back to the model whose stored feature schema matches serving |
| an upstream model changes: another team's embedding is used as a feature | feature drift (PSI) on that model's outputs | pin the upstream version; retrain on the new one before switching |
| cache emptied, or a stampede | cache hit rate below 85% | warm before serving; one request recomputes a hot key |
| traffic spike | QPS; request queue depth above 100 | load shedding and backpressure; scale out (See A8.7.5) |

A stampede is many requests missing the same expired cache key at once, so all of them recompute the same value (See A8.3.5).

**The rule.** Give every component a fallback that answers within the budget, at lower quality. Name the signal that detects each failure, and act first to limit the harm, then to fix.

**What goes wrong.**

- No fallback for model serving: a crash shows users an error page until the service is back, about 15 minutes.
- Waiting for the index rebuild with no fallback: retrieval is down for about 100 minutes.
- A feature-store outage that returns defaults is not caught without a coverage check, because it raises no error.
- Content-based retrieval planned as the fallback for a brand-new user, with no seed video and no signup context: it has no query to run.

#### Check yourself

1. Walk through the corrupted-index scenario from detection to recovery. What serves meanwhile, what does it cost, and how long does it take?
2. A hotel-booking site's price service goes down. What is the equivalent of "cached features from 1 hour ago", and what does the user lose?
3. On-call proposes content-based retrieval as the fallback for users who opened the app for the first time and skipped signup. What is wrong?

<details><summary>Answers</summary>

1. ANN recall on sampled queries collapses, or the index health check fails. The retrieval service switches the two-tower source to content-based retrieval, so users still get reasonable recommendations, and recall falls from 65% to 45%. The index job rebuilds the index in about 1 hour. A canary tests it for 10 minutes, and a gradual rollout takes 30 minutes. So the fallback serves for about 100 minutes.
2. Serving the last cached prices, for example from an hour before. The user sees prices that may be an hour old, so some are slightly wrong, instead of an error page. The cache keeps search working, at the cost of freshness.
3. Content-based retrieval needs a query: a seed video or signup context. A user with no interactions who skipped signup offers neither. So the fallback has nothing to match against. Popularity needs nothing about the user, so popularity still works there.

</details>

*Source: core A8.8 (Disaster Recovery; Production Failure Modes: Detect and Respond); core A8.5 (rebuild time); core A4.7 (content-based retrieval); core A8.3 (The Cost of a Miss); review R02 #13, R02 #47.*

### A8.8.2 Principles for fallbacks

**The question.** A fallback is listed for every failure. What makes it work at the moment it is needed?

Four things. The degraded response is chosen before the incident. It has run in a drill. It applies the hard filters. And a circuit breaker switches to it at once, instead of letting every request wait for a timeout.

> EXAMPLE: Retrieval goes down, and the caller has no circuit breaker.
>
> | Per request | Time spent |
> |---|---|
> | wait for retrieval's timeout | 40ms of the 300ms budget, on a call that cannot succeed |
> | one retry | 80ms in total, and twice the load on the failing service |
>
> The failing service is already overloaded, and now it receives more requests, so it cannot recover. A circuit breaker stops these calls and serves the fallback at once.

**How a circuit breaker works.** A circuit breaker stops calls to a failing dependency and serves a fallback in their place. It sits in the caller, one breaker per dependency.

1. **Closed, the normal state.** The caller's calls go through. The breaker counts failures and timeouts over a recent window.
2. **Open.** The breaker opens when failures pass a threshold, such as half of the last 20 calls (illustrative). For a cooldown, such as 30 seconds (illustrative), every request skips the call and gets the fallback at once. The failing service receives no traffic, so it can recover.
3. **Half-open.** After the cooldown, the breaker lets a few trial calls through. The breaker closes if they succeed, and it opens again if they fail.
4. **The monitoring job alerts when any breaker opens.** Users still get an answer, so without this alert no one learns of the outage.

<figure class="viz" id="viz-A8-8-2-breaker">
<svg viewBox="0 0 720 272" role="img" aria-label="The three states of a circuit breaker: closed, open and half-open, with the transitions between them">
<defs><marker id="arr-A8-8-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="10" y="90" width="190" height="90" rx="8" fill="var(--c4)" fill-opacity="0.15" stroke="var(--c4)" stroke-width="2"/>
<g font-size="13" fill="var(--ink)"><text x="24" y="114" font-size="14" font-weight="700">closed (normal)</text><text x="24" y="134">calls go through;</text><text x="24" y="152">failures and timeouts</text><text x="24" y="170">are counted</text></g>
<rect x="480" y="10" width="230" height="90" rx="8" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)" stroke-width="2"/>
<g font-size="13" fill="var(--ink)"><text x="494" y="32" font-size="14" font-weight="700">open</text><text x="494" y="52">every request gets the</text><text x="494" y="70">fallback at once;</text><text x="494" y="88">the dependency gets no traffic</text></g>
<rect x="480" y="150" width="230" height="80" rx="8" fill="var(--c3)" fill-opacity="0.15" stroke="var(--c3)" stroke-width="2"/>
<g font-size="13" fill="var(--ink)"><text x="494" y="174" font-size="14" font-weight="700">half-open</text><text x="494" y="196">a few trial calls</text><text x="494" y="214">go through</text></g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A8-8-2)"><path d="M202 112 L476 58"/><path d="M530 102 V146"/><path d="M610 148 V104"/><path d="M478 196 L204 160"/></g>
<g font-size="13" fill="var(--ink)"><text x="212" y="40">failures pass the threshold, such as</text><text x="212" y="58">half of the last 20 calls</text>
<text x="522" y="128" text-anchor="end">after the cooldown, such as 30 s</text>
<text x="618" y="122">trial calls</text><text x="618" y="138">fail</text>
<text x="212" y="222">trial calls succeed</text></g>
<text x="10" y="262" font-size="13" fill="var(--mute)">The caller holds one breaker for each dependency. The threshold and the cooldown are illustrative.</text>
</svg>
<figcaption>The three states of a circuit breaker. Green: normal service. Magenta: every request gets the fallback, and the failing service gets time to recover. Orange: a few trial calls test whether it has.</figcaption>
</figure>

**The fallback for each dependency in this system.**

| Dependency down | Fallback |
|---|---|
| retrieval | a popularity or trending list, or the user's cached candidates |
| ranking model | the cached per-user top-10 (scenario 1 of A8.8.1) |
| feature store | cached features from an hour ago (scenario 3) |
| FAISS index | content-based retrieval (scenario 2) |

**How a breaker is set wrong.**

| Failure | Result | Control |
|---|---|---|
| threshold too sensitive | one short slowdown opens the breaker, and all users get the lower-quality fallback for the cooldown | require a minimum number of calls in the window; use a short cooldown |
| threshold too loose | requests keep waiting for timeouts while the dependency is down | set the threshold from the dependency's normal error rate |
| no one sees the outage | users see an answer, so no user-facing error metric changes | alert when any breaker opens; the time spent open is an availability metric |

**Choose the degraded response before the incident.** What a user sees during an outage is a product decision: a stale list, a popularity list, or a feed with less personalization. The degraded response is an error page if nobody decides it in advance. The same rule applies to slow requests at the tail (See A8.2.4).

> WEAK: These two are easy to confuse: a fallback that is listed in a design, and a fallback that has run. A drill is a planned test that switches the fallback on before any incident. A degraded path that has never run in a drill can fail at the moment it is needed.

**A fallback still applies the hard filters.** Hard filters remove what must never be served: removed content, videos the user hid, blocked creators. A cached or popularity list was built before the latest removals, hides and blocks. Served unfiltered, it shows removed content. So the filter step runs on fallback lists too (See A8.3.7). For example, a user hides a video at 10:00, and ranking crashes at 10:05. Yesterday's cached top-10 for that user still holds the video. The filter step must drop it before the list is served.

**After the incident: the postmortem.** After every paging incident, the team writes a postmortem in four parts.

1. **Impact:** the users affected, the duration, the metric loss.
2. **Timeline:** when the failure started, was detected, was mitigated and was resolved. Time to detect and time to mitigate are the two numbers that action items reduce.
3. **Root cause:** the chain of causes, including why the existing checks did not catch it.
4. **Action items:** each with one owner and a date.

The registry keeps the bad model's metrics for this write-up (See A8.4.2). The postmortem is blameless: it describes gaps in the system and the process, not the person who made the change. People who expect blame leave details out, and the timeline is then wrong. The failure attached: action items with no owner are not done, and the same incident happens again.

**The rule.** Decide each degraded response in advance, run it in drills, filter it like the normal list, and switch to it with a breaker that alerts when it opens.

**What goes wrong.**

- No breaker: every request spends 40ms of its 300ms on a call that cannot succeed, and retries double the load on the failing service.
- A breaker with no alert: users get the fallback for hours, and no error metric changes.
- A fallback that never ran in a drill fails when it is needed.
- A cached list served without the filter step shows a video the user hid minutes earlier.
- No decision in advance: the degraded response is an error page.

#### Check yourself

1. Retrieval goes down at 12:00. Walk through what the breaker in the caller does, from the first failures to the return of normal service.
2. A shop's checkout calls a fraud-scoring service, which goes down during a sale. Who decides what happens to orders meanwhile, and when must they decide?
3. A breaker is set to open after 1 failure in the last 20 calls. What happens on a normal day, and how would you set it instead?

<details><summary>Answers</summary>

1. The breaker is closed, so calls go through, and it counts failures and timeouts. It opens when failures pass the threshold, such as half of the last 20 calls. For the cooldown, such as 30 seconds, every request gets the popularity list or the user's cached candidates at once, and retrieval receives no traffic. The monitoring job alerts that the breaker opened. After the cooldown, a few trial calls go through. The breaker closes if they succeed, and normal retrieval resumes. It opens again for another cooldown if they fail.
2. The decision is made before any incident, and it is a product decision: what a customer gets while the check is down. The engineers then build that response and run it in a drill. Without that decision, the degraded response is an error page at the checkout.
3. The threshold is too sensitive. One short slowdown opens the breaker, so all users get the lower-quality fallback for the whole cooldown. Set the threshold from the dependency's normal error rate, require a minimum number of calls in the window, and use a short cooldown.

</details>

*Source: core A8.8 (Production Failure Modes: Detect and Respond; Circuit Breakers; Postmortems, Runbooks and Ownership); core A8.2 (At the Tail, Degrade Rather Than Optimize); core A8.3 (What Happens When a User Hides a Video); weakness 06 (Module 6.6 audit: fallbacks); review R02 #47.*

#### What to remember

- Every component needs a fallback that answers within the budget, at lower quality. The degraded response is an error page if no one chooses it in advance.
- Model serving crashes: serve yesterday's cached top-10 per user. Recovery is a restart of 5 minutes and cache warming of 10 minutes, about 15 minutes in all.
- Index corrupted: serve content-based retrieval, with recall falling from 65% to 45%. Recovery is a rebuild of about 1 hour, a canary of 10 minutes and a rollout of 30 minutes, about 100 minutes in all.
- Feature service down: serve cached features from 1 hour ago, so recommendations are slightly less personal. A store that returns defaults raises no error, so the coverage check is the only signal.
- Content-based retrieval still needs a query: a seed video, or signup context for a new user.
- A circuit breaker in the caller opens after a threshold, such as half of the last 20 calls, and serves the fallback for a cooldown, such as 30 seconds. An open breaker must alert, because users still see an answer.
- A fallback must run in drills, and it still applies the hard filters: removed content, hidden videos, blocked creators.
- After every paging incident, a blameless postmortem records impact, timeline, root cause and action items, each with one owner and a date.

## A8.9 Cost

The earlier modules made the system fast, fresh, monitored and safe to fail. This module asks what it costs to run, and where effort to reduce that cost should go. It comes last because each earlier choice appears on the bill. GPU ranking (A8.2) is the largest line. The caches (A8.3) add memory servers. Failover and the load test (A8.4, A8.8) set how many GPUs the fleet holds. Topic A8.9.1 reads the bill for 10M daily active users line by line. Ranking is about 70% of it, so cost work is almost entirely ranking work. The topic also explains why the fleet holds 50 ranking GPUs when the peak needs about 6, and why savings claims must be measured rather than multiplied.

### A8.9.1 The bill for 10M DAU, and where it goes

**The question.** What does the system cost per month, and which line is worth reducing?

About $360k a month for 10M daily active users (DAU), and ranking is about 70% of it. So cost optimization is almost entirely a ranking question.

> EXAMPLE: A typical monthly bill for 10M DAU.
>
> | Component | Instances | Machine type | Cost per month |
> |---|---|---|---|
> | ranking servers | 50 | GPU (A100) | $250k |
> | retrieval servers | 30 | CPU (16-core) | $30k |
> | Redis cache | 10 | memory-optimized | $20k |
> | model storage | 2 | high-capacity | $10k |
> | database | 5 | replicated | $50k |
> | **total** | | | **$360k** |

Read the bill in four steps.

1. **The team totals the lines:** $360k a month.
2. **The team divides by users and by requests.** $360k / 10M users = $0.036 per user per month. The system serves 20M requests a day, so 600M a month in a 30-day month. $360k / 600M = $0.0006 per request.
3. **The team finds the largest line.** Ranking is $250k of $360k, 69.4%, about 70%.
4. **The team directs cost work at that line.** The other four lines total $110k. Even at zero, they would cut the bill by only 31%.

<figure class="viz" id="viz-A8-9-1-bill">
<svg viewBox="0 0 720 240" role="img" aria-label="The monthly bill as bars: ranking $250k (69%), database $50k (14%), retrieval $30k (8%), Redis cache $20k (6%), model storage $10k (3%)">
<text x="4" y="20" font-size="14" font-weight="700" fill="var(--ink)">The monthly bill for 10M daily active users: $360k</text>
<g font-size="13" fill="var(--ink)">
<text x="190" y="57" text-anchor="end">ranking: 50 GPU servers</text><rect x="200" y="42" width="400" height="22" rx="3" fill="var(--c2)" fill-opacity="0.45" stroke="var(--c2)"/><text x="608" y="58">$250k, 69%</text>
<text x="190" y="89" text-anchor="end">database: 5 servers</text><rect x="200" y="74" width="80" height="22" rx="3" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/><text x="288" y="90">$50k, 14%</text>
<text x="190" y="121" text-anchor="end">retrieval: 30 CPU servers</text><rect x="200" y="106" width="48" height="22" rx="3" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/><text x="256" y="122">$30k, 8%</text>
<text x="190" y="153" text-anchor="end">Redis cache: 10 servers</text><rect x="200" y="138" width="32" height="22" rx="3" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/><text x="240" y="154">$20k, 6%</text>
<text x="190" y="185" text-anchor="end">model storage: 2 servers</text><rect x="200" y="170" width="16" height="22" rx="3" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/><text x="224" y="186">$10k, 3%</text>
</g>
<path d="M392 74 H402 V192 H392" fill="none" stroke="var(--mute)" stroke-width="1.5"/>
<g font-size="13" fill="var(--ink)"><text x="412" y="128">the other four lines:</text><text x="412" y="146">$110k together, 31%</text></g>
<text x="4" y="226" font-size="13" fill="var(--mute)">Even with the other four lines at zero, the bill would fall by only 31%.</text>
</svg>
<figcaption>Bar lengths are to scale. Magenta: the ranking line. Of all the stages, only ranking runs a deep model over many candidates per request. Blue: the other lines.</figcaption>
</figure>

**Why ranking dominates.** Of all the stages, only ranking runs a deep model over many candidates per request. Retrieval is an index lookup, and re-ranking handles about fifty items (See A1.2.2).

**Three optimizations, all on the same line.**

| Optimization | What it changes |
|---|---|
| better caching | fewer model calls reach the ranking servers (See A8.3.1) |
| quantization | a smaller GPU class is needed per call (See A8.2.3) |
| batching | more requests are served per GPU-second (See A8.2.3) |

All three act on the same $250k ranking line, and they overlap in mechanism. For example, caching removes calls, so fewer requests per second reach each GPU. At low traffic a batch is sent before it fills, so each GPU serves fewer requests per second (See A1.2.7). So a saving measured for batching alone shrinks once caching is in place.

> PITFALL: An earlier version of this bill listed independent savings of 25% for caching, 40% for quantization and 15% for batching. Composed, they give 0.75 x 0.60 x 0.85 = 0.38, a 62% saving: from $360k to about $138k. The stated target was $300k, which needs only a 17% saving, so the two claims disagree by a factor of almost four. The three act on the same $250k ranking line and overlap in mechanism, so multiplying them was never valid. No replacement percentages are given, because none were measured. A savings figure must come from a measurement on the actual hardware and workload.

**Why 50 ranking GPUs.** At 200 requests per second per GPU, the peak needs far fewer.

| Sizing | Arithmetic | GPUs |
|---|---|---|
| peak at 100% utilization | 1,200 QPS / 200 | 6 |
| peak at 60% utilization, because latency rises near saturation | 1,200 / (200 x 0.6) | 10 |
| two regions, each able to take the whole peak on failover | 2 x 10 | 20 |
| the release checklist's load test at 10x peak | 12,000 / 200 | 60 |

QPS is queries per second, and 1,200 QPS is an illustrative peak (See A1.2.7). So 50 sits between a failover-sized fleet and the load-test size. The fleet size follows from the utilization target and the failover design. Write those down before sizing.

> FIXED: An earlier version listed 50 ranking GPUs with no reason recorded, about 8 times the 6 that the peak needs. The 50 is a design choice. The table above gives the usual reasons: a utilization target, failover capacity and a load test. Treat the number as illustrative until the utilization target and the failover design are written down.

**Track cost per user and cost per request.** Total spend rises with traffic, so it says nothing about efficiency. At $0.036 per user per month and $0.0006 per request, a change that keeps these flat while traffic grows is efficient.

**The rule.** Read the bill per line and per unit. Spend cost work on the largest line, and accept a savings figure only when it was measured on the actual hardware and workload.

**What goes wrong.**

- Cost work on a small line: removing all four non-ranking lines saves at most 31%.
- Multiplying the savings of optimizations that act on the same line: the 62% claim needs about $222k cut from a $250k line, 89% of it.
- Sizing the fleet from the peak alone: 6 GPUs leaves no headroom, no failover and no capacity for the load test.
- Tracking the total bill: it grows with traffic even when every request costs the same.

#### Check yourself

1. Walk through how the bill gives $0.036 per user and $0.0006 per request. Why track these rather than the $360k total?
2. A news app spends $100k a month: $60k on GPU ranking, $10k on storage and $30k on everything else. One team proposes halving storage, and another proposes cutting ranking by 20%. Which saves more, and by how much?
3. A proposal claims a 62% saving from caching, quantization and batching together. What two checks does it fail?

<details><summary>Answers</summary>

1. $360k divided by 10M users gives $0.036 per user per month. 20M requests a day is 600M a month, and $360k / 600M gives $0.0006 per request. The total rises with traffic, so a larger bill can mean more users and the same efficiency. The per-unit numbers change only when the cost of serving one user or one request changes.
2. Halving storage saves $5k, 5% of the bill. Cutting ranking by 20% saves $12k, 12%. The ranking cut saves more than twice as much, because ranking is the largest line.
3. First, the savings act on the same ranking line and overlap in mechanism, so they cannot be multiplied. A 62% cut of the $360k bill would need about $222k from the $250k ranking line, 89% of it. Second, the percentages were never measured on the actual hardware and workload. A savings figure must come from such a measurement.

</details>

*Source: core A8.9 (Cost Optimization); core A1.3 (Fleet size against peak need; Back-of-Envelope Sizing); review R02 #48.*

#### What to remember

- A typical bill for 10M DAU is $360k a month: ranking $250k, database $50k, retrieval $30k, Redis $20k, storage $10k.
- That is $0.036 per user per month and $0.0006 per request (600M requests a month). Track these, because the total grows with traffic.
- Ranking is about 70% of the bill. Of all the stages, only ranking runs a deep model over many candidates per request. Removing all the other lines would save only 31%.
- Caching, quantization and batching all act on the same ranking line and overlap, so their savings do not multiply. No savings percentages are given, because none were measured.
- The peak needs about 6 GPUs. A 60% utilization target needs 10, failover across two regions needs 20, and the 10x load test needs 60. The 50 in the bill is a design choice between the failover size and the load-test size.
