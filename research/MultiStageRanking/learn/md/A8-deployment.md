# A8 Deployment and operations

A trained model must still answer every request in time, reach users safely, and stay fresh. This section explains how the system meets its 300ms latency budget, releases and rolls back a model, retrains each stage, and stays healthy in production.

**How this section fits.** A1 set the 300ms budget and split it across the three stages (See A1.3.2). A4 to A6 built the stages: retrieval with its ANN index, the DCNv2 ranker, and MMR re-ranking (See A4, A5 and A6). A7 showed how a new model is judged, offline and in an A/B test (See A7). This section answers one question: how does that system run in production? Modules A8.1 to A8.3 cover time: where the 300ms go, which savings are worth taking, and what can be cached. Modules A8.4 to A8.6 cover change: releasing a model, retraining each stage, and the training infrastructure. Modules A8.7 to A8.9 cover health: monitoring, fallbacks when a component fails, and cost. A9 then looks at the system as a whole, including how one stage limits another (See A9).

## A8.1 The request path and the latency budget

A1 split the 300ms request across the three stages (See A1.3.2). This module follows one request through the services it touches, and shows where each millisecond goes. It opens the section, because every later module trades against this budget: a faster model, a cache, a release check. Topic A8.1.1 traces the request path. Topic A8.1.2 divides the 300ms end-to-end budget. Topic A8.1.3 opens the ranker's 100ms and finds the step worth cutting. Topic A8.1.4 explains why the tail, and not the median, is the number to watch. Topic A8.1.5 asks whether every user gets the same budget.

### A8.1.1 The request path

> NOTE: Not in the notes yet. Core A8.1 and the outline cover this topic (overview.html).

### A8.1.2 The 300ms end-to-end budget

> NOTE: Not in the notes yet. Core A8.1 and the outline cover this topic (overview.html).

### A8.1.3 The ranker's 100ms budget


**The question.** The ranker has 100ms for each request. Where do those milliseconds go, and which part is worth cutting?

> EXAMPLE: The ranker's plan for one request with 100 candidates. The ranker here means the whole ranking stage, from loading features to returning the order.
>
> | Step | Planned time |
> |---|---|
> | Load features | 10ms |
> | Preprocess | 5ms |
> | Forward pass | 50ms |
> | Score and rank | 20ms |
> | Return | 5ms |
> | Total | 90ms, inside the 100ms budget |

The five steps run in order, because each one needs the output of the one before.

1. **The ranker loads features** for the user and the 100 candidates: 10ms.
2. **Preprocessing** prepares the 100 x 300 input table: 5ms.
3. **The forward pass** runs both paths and the three heads on all 100 candidates: 50ms. Inside it, the cross path takes about 2ms and the deep path about 45ms.
4. **Score and rank** computes the blend score of A5.5.1 for every candidate and sorts the 100: 20ms.
5. **Return** sends the top 50 to re-ranking: 5ms.

<figure class="viz" id="viz-A8-1-3-budget">
<svg viewBox="0 0 720 245" role="img" aria-label="The ranker's planned 90ms as five segments against its 100ms budget and the 120ms alert, and a zoom into the 50ms forward pass split into the cross path at 2ms, the deep path at 45ms and the rest at 3ms">
<text x="8" y="18" font-size="14" fill="var(--ink)" font-weight="700">The ranker's plan inside its 100ms budget</text>
<rect x="110" y="58" width="44" height="34" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/>
<text x="132" y="80" font-size="13" fill="var(--ink)" text-anchor="middle">10</text>
<text x="132" y="52" font-size="13" fill="var(--ink)" text-anchor="middle">load</text>
<rect x="154" y="58" width="22" height="34" fill="var(--c1)" fill-opacity="0.5" stroke="var(--c1)"/>
<text x="165" y="80" font-size="13" fill="var(--ink)" text-anchor="middle">5</text>
<text x="165" y="108" font-size="13" fill="var(--mute)" text-anchor="middle">preprocess</text>
<rect x="176" y="58" width="220" height="34" fill="var(--c2)" fill-opacity="0.35" stroke="var(--c2)"/>
<text x="286" y="80" font-size="13" fill="var(--ink)" text-anchor="middle">50</text>
<text x="286" y="52" font-size="13" fill="var(--ink)" text-anchor="middle">forward pass</text>
<rect x="396" y="58" width="88" height="34" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/>
<text x="440" y="80" font-size="13" fill="var(--ink)" text-anchor="middle">20</text>
<text x="440" y="108" font-size="13" fill="var(--mute)" text-anchor="middle">score and rank</text>
<rect x="484" y="58" width="22" height="34" fill="var(--c1)" fill-opacity="0.5" stroke="var(--c1)"/>
<text x="495" y="80" font-size="13" fill="var(--ink)" text-anchor="middle">5</text>
<text x="495" y="52" font-size="13" fill="var(--ink)" text-anchor="middle">return</text>
<rect x="506" y="58" width="44" height="34" fill="none" stroke="var(--mute)" stroke-dasharray="5 4"/>
<text x="528" y="80" font-size="13" fill="var(--mute)" text-anchor="middle">10</text>
<text x="528" y="108" font-size="13" fill="var(--mute)" text-anchor="middle">spare</text>
<line x1="550" y1="40" x2="550" y2="126" stroke="var(--ink)" stroke-width="2"/>
<text x="550" y="36" font-size="13" fill="var(--ink)" text-anchor="middle">budget 100</text>
<line x1="638" y1="40" x2="638" y2="126" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 4"/>
<text x="638" y="36" font-size="13" fill="var(--c2)" text-anchor="middle">alert 120</text>
<text x="8" y="80" font-size="14" fill="var(--ink)" font-weight="700">ranker</text>
<line x1="110" y1="122" x2="660" y2="122" stroke="var(--mute)"/>
<line x1="110" y1="118" x2="110" y2="126" stroke="var(--mute)"/>
<text x="110" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">0</text>
<line x1="220" y1="118" x2="220" y2="126" stroke="var(--mute)"/>
<text x="220" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">25</text>
<line x1="330" y1="118" x2="330" y2="126" stroke="var(--mute)"/>
<text x="330" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">50</text>
<line x1="440" y1="118" x2="440" y2="126" stroke="var(--mute)"/>
<text x="440" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">75</text>
<line x1="550" y1="118" x2="550" y2="126" stroke="var(--mute)"/>
<text x="550" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">100</text>
<line x1="660" y1="118" x2="660" y2="126" stroke="var(--mute)"/>
<text x="660" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">125 ms</text>
<text x="8" y="190" font-size="14" fill="var(--ink)" font-weight="700">forward pass</text>
<text x="8" y="207" font-size="13" fill="var(--mute)">zoomed</text>
<rect x="110" y="172" width="22.4" height="34" fill="var(--c1)" fill-opacity="0.6" stroke="var(--c1)"/>
<rect x="132.4" y="172" width="504" height="34" fill="var(--c2)" fill-opacity="0.35" stroke="var(--c2)"/>
<rect x="636.4" y="172" width="33.6" height="34" fill="var(--mute)" fill-opacity="0.25" stroke="var(--mute)"/>
<text x="110" y="166" font-size="13" fill="var(--ink)">cross path 2</text>
<text x="384.4" y="194" font-size="13" fill="var(--ink)" text-anchor="middle">deep path 45</text>
<text x="670" y="166" font-size="13" fill="var(--ink)" text-anchor="end">rest 3</text>
<line x1="110" y1="216" x2="670" y2="216" stroke="var(--mute)"/>
<line x1="110" y1="212" x2="110" y2="220" stroke="var(--mute)"/>
<text x="110" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">0</text>
<line x1="222" y1="212" x2="222" y2="220" stroke="var(--mute)"/>
<text x="222" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">10</text>
<line x1="334" y1="212" x2="334" y2="220" stroke="var(--mute)"/>
<text x="334" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">20</text>
<line x1="446" y1="212" x2="446" y2="220" stroke="var(--mute)"/>
<text x="446" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">30</text>
<line x1="558" y1="212" x2="558" y2="220" stroke="var(--mute)"/>
<text x="558" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">40</text>
<line x1="670" y1="212" x2="670" y2="220" stroke="var(--mute)"/>
<text x="670" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">50 ms</text>
</svg>
<figcaption>Top: the ranking block of the 300ms request (See A1.3.2), split into the ranker's plan: 90ms of its 100ms budget, with the alert at 120ms. Bottom: the 50ms forward pass on a wider scale. The deep path is most of it.</figcaption>
</figure>

The plan leaves 10ms of the budget unused. The deep path alone takes 45ms, half of the plan. The cross path takes about 2ms, so halving it would save about 1ms. So the deep path is the place to cut when the ranker is slow (See A8.2.3).

After loading features (10ms) and the forward pass (50ms), 100 - 10 - 50 = 40ms remain. Preprocessing, scoring and returning use 30ms of them. So the spare time is 10ms, not 40ms.

**The alert.** In production, an alert triggers when the ranker's latency goes above 120ms, which is 20ms past its budget. The ranker is one block of the 300ms request, and A1.3.2 showed the whole request (See A1.3.2). If ranking takes 150ms, the end-to-end total becomes 340ms, past the 300ms budget.

> NOTE: The ranker's 120ms alert and the 120ms end-to-end median are two different numbers. The whole request has a measured p50 of 120ms and a p99 of 280ms. Its alert triggers when p99 goes above 300ms (See A8.1.4).

**The rule.** Plan every step of the ranker inside its 100ms budget, and keep some time spare. The forward pass is half of the budget, and the deep path is most of the forward pass. So latency work starts with the deep path.

**What goes wrong.**

- Letting the ranker grow past its budget. At 150ms, the request takes 340ms end to end (See A1.3.2).
- Reading 100 - 50 - 10 = 40ms as free time. Preprocessing, scoring and returning still need 30ms of it.
- Optimizing the cross path first. It takes about 2ms, so it cannot pay for any real overrun.

#### Check yourself

1. Walk through the ranker's plan. How much of the 100ms is planned, which step is largest, and how much of that step is the deep path?
2. A teammate says: "Loading features takes 10ms and the forward pass 50ms, so scoring can take 40ms." What is wrong?
3. One day the ranker takes 110ms. Has the alert triggered? What does the extra 10ms do to the 290ms plan of the whole request?

<details><summary>Answers</summary>

1. The plan is 10 + 5 + 50 + 20 + 5 = 90ms, so 10ms of the budget is unused. The forward pass is the largest step, at 50ms. Inside it, the deep path takes about 45ms, which is 90% of the forward pass and half of the whole plan. The cross path takes about 2ms.
2. The 40ms is all the time left after those two steps. Preprocessing (5ms), score and rank (20ms) and return (5ms) also come out of it, which is 30ms. So only 10ms is spare.
3. No. The alert triggers above 120ms. But the ranker is 10ms over its 100ms budget. The whole request's plan of 290ms becomes 300ms, so no margin is left under the 300ms budget.

</details>

*Source: core A5.5 (Serving: Predictions to Rankings); core A5.6 (Debugging Deep Network Issues: High Inference Latency); core A8.4 (Production Checklist); core A8.1 (Latency Budget and Breakdown; Measuring Latency); qa Module 4.6 checkpoint (Q7).*

### A8.1.4 Percentiles and the tail

> NOTE: Not in the notes yet. Core A8.1 and the outline cover this topic (overview.html).

### A8.1.5 Latency by user segment

> NOTE: Not in the notes yet. Core A8.1 and the outline cover this topic (overview.html).

#### What to remember

- The ranker's plan for 100 candidates: load features 10ms, preprocess 5ms, forward pass 50ms, score and rank 20ms, return 5ms. The total is 90ms, inside the 100ms budget.
- The forward pass is half of the plan. Inside it, the deep path takes about 45ms and the cross path about 2ms. So latency work starts with the deep path.
- After features and the forward pass, 40ms remain. Preprocessing, scoring and returning need 30ms of it, so only 10ms is spare.
- The ranker's alert triggers above 120ms. A ranker at 150ms makes the request 340ms, past the 300ms budget.
- The ranker's 120ms alert and the whole request's 120ms median are different numbers. The request's own alert watches p99 against 300ms.

## A8.2 Making the system faster

A8.1 showed where the 300ms go. This module asks which savings are worth taking when a stage runs over its budget, and which savings are traps. It comes after A8.1, because a cut is worth something only where the time actually is. Topic A8.2.1 gives the four ways to make any system faster. Topic A8.2.2 covers retrieval. Cutting K there saves almost no time, and it costs recall that no later stage can recover. Topic A8.2.3 covers the ranker: profile first, then shrink or quantize the deep path, and measure quality after every cut. Topic A8.2.4 covers what to drop when a request runs late.

### A8.2.1 The four ways to make anything faster

> NOTE: Not in the notes yet. Core A8.2 and the outline cover this topic (overview.html).

### A8.2.2 Retrieval optimisations, and why cutting K is the wrong lever

> NOTE: Not in the notes yet. Core A8.2 and the outline cover this topic (overview.html).

### A8.2.3 Ranking optimisations: profiling, smaller networks, quantization, GPU batching


**The question.** The ranker takes more than its 100ms. Which part do you cut?

Profile first. Profiling means timing each part of the model separately. The deep path takes about 45ms of the 50ms forward pass, and the cross path about 2ms. So the cuts go to the deep path: smaller or fewer layers, and 8-bit integer weights.

> EXAMPLE: A profile of one forward pass over 100 candidates.
>
> | Part | Time |
> |---|---|
> | Cross path | about 2ms |
> | Deep path | about 45ms |
> | The rest | about 3ms |
> | Forward pass | 50ms |

The procedure has four steps.

1. **Profile the two paths.** Here the deep path takes about 45ms and the cross path about 2ms. Halving the cross path would save about 1ms, so the work goes to the deep path.
2. **Shrink the deep path.** Reduce the layer widths, for example 1024 -> 512 and 512 -> 256, or remove a layer.
3. **Quantize.** Store the weights as int8, an 8-bit integer, instead of float32. Each weight then takes 1 byte instead of 4, so the model is 4x smaller. The quoted speedup is 2-4x.
4. **Measure quality after each cut,** on the same offline metric, and stop when the loss is too high.

The deep path today is 300 -> 1024 -> 512 -> 256 -> 128 (See A5.3.7). The table applies the two width cuts of step 2, counting each layer's weights plus its biases.

| Layer | Before: input -> output | Parameters | After: input -> output | Parameters |
|---|---|---|---|---|
| 1 | 300 -> 1024 | 300 x 1024 + 1024 = 308,224 | 300 -> 512 | 300 x 512 + 512 = 154,112 |
| 2 | 1024 -> 512 | 1024 x 512 + 512 = 524,800 | 512 -> 256 | 512 x 256 + 256 = 131,328 |
| 3 | 512 -> 256 | 512 x 256 + 256 = 131,328 | 256 -> 256 | 256 x 256 + 256 = 65,792 |
| 4 | 256 -> 128 | 256 x 128 + 128 = 32,896 | 256 -> 128 | 256 x 128 + 128 = 32,896 |
| Total | | 997,248, about 1M | | 384,128, about 384k |

The output stays 128 numbers. So the concatenation with the cross path still gives 428 numbers, and the heads do not change.

**What the cut can save, as illustrative arithmetic.** About 1M to about 400k parameters is 60% fewer. Suppose the deep path's time scales with its parameters. Then its 45ms falls by at most 60%, to about 18ms. The 90ms plan then takes about 63ms, a 30% cut, and the 50ms forward pass takes about 23ms. The quality cost must be measured. A smaller version of this ranker reached 60ms, and its nDCG fell from 0.72 to 0.68.

> FIXED: An earlier version said this cut gave "63% latency reduction, <0.5% performance loss". The deep path is about 45 of the 90ms plan, so even removing it saves at most half of the plan. The 0.5% had no source, and it conflicts with the measured fall to nDCG 0.68.

**What int8 gave on this ranker.** Measured on this ranker, int8 weights cut latency from 100ms to 75ms. Quality changed little: nDCG went from 0.72 to 0.71. int8 makes the matrix multiplications faster. Loading features, sorting and returning do not change. So the whole ranker gains less than the quoted 2-4x: 100ms to 75ms is 1.33x.

**The rule.** Profile before cutting. Cut the part that holds the time, here the deep path, and measure quality after every cut.

**What goes wrong.**

- Cutting without a profile. Work on the cross path saves at most about 2ms.
- Cutting too far. A smaller version of the ranker reached 60ms. But its nDCG fell from 0.72 to 0.68, a loss judged too high. The quantized version kept 0.71 at 75ms.
- Expecting more than the deep path holds. It is 45 of the 90ms plan, so even removing it entirely saves at most half of the ranker's time.

**Same pattern elsewhere.** Quantization is one case of a general way to make a system faster. The system does less work, and it pays with a small, measured loss of accuracy. Retrieval's approximate nearest-neighbour search is another case of the same trade (See A8.2.1). In general, profile first, then cut where the time is, and price every cut in quality.

#### Check yourself

1. Walk through the latency fix for this ranker: the profile, the cuts, and the check after each cut. Use the numbers of this topic.
2. A product-search ranker spends 8ms in a feature-crossing layer and 70ms in a large MLP per request. It must save 30ms. Where do you look first, and why?
3. A teammate cuts the deep path's parameters by 60% and plans the whole ranker 60% faster, at 90 x 0.4 = 36ms. What is wrong? What is the best plan this cut can give?

<details><summary>Answers</summary>

1. The profile shows the cross path at about 2ms and the deep path at about 45ms of the 50ms forward pass. So the deep path is cut. Cutting the widths 1024 -> 512 and 512 -> 256 takes it from about 997k to about 384k parameters. Quantizing to int8 makes the weights 4x smaller, with a quoted speedup of 2-4x. Measured on this ranker, int8 gave 100ms -> 75ms with nDCG 0.72 -> 0.71. After each cut, quality is measured on the same offline metric. A smaller model that fell to nDCG 0.68 was judged too costly.
2. Look at the MLP first, because it holds 70ms of the time. Even removing the crossing layer entirely saves only 8ms, less than the 30ms needed. So shrink the MLP's widths or layers, or quantize it, and measure quality after each change.
3. The 60% applies only to the deep path, which takes 45 of the 90ms. Even removing it entirely leaves 45ms, so 36ms is impossible from this cut. If the deep path's time scales with its parameters, it falls from 45ms to about 18ms, a saving of about 27ms. The plan becomes about 90 - 27 = 63ms, a 30% cut. Quality must then be measured.

</details>

*Source: core A5.3 (Architecture Design: 300->1024->512->256->128; Debugging Deep Network Issues: High Inference Latency); core A8.1 (the latency budget); core A8.2 (Latency Optimization: For Ranking; Trade-off: Speed vs Accuracy; The Four Ways to Make Anything Faster); qa Module 4.6 checkpoint (Q7).*

### A8.2.4 Degrading at the tail

> NOTE: Not in the notes yet. Core A8.2 and the outline cover this topic (overview.html).

#### What to remember

- Profile before cutting. In the ranker's 50ms forward pass, the deep path takes about 45ms and the cross path about 2ms.
- Cutting the deep path's widths (1024 -> 512, 512 -> 256) takes it from about 997k to about 384k parameters. The output stays 128 numbers, so the heads do not change.
- The deep path is 45 of the 90ms plan, so even removing it saves at most half. A 60% cut of its parameters saves about 27ms at best: the plan falls to about 63ms, a 30% cut.
- int8 weights are 4x smaller, with a quoted 2-4x speedup. Measured on this ranker: 100ms -> 75ms (1.33x), with nDCG 0.72 -> 0.71.
- Measure quality after every cut. A smaller version reached 60ms, but its nDCG fell from 0.72 to 0.68, a loss judged too high.

## A8.3 Caching and pre-computation

Which parts of the system can be computed once and reused, and how does caching fail?

### A8.3.1 Why cache, and the rule that sorts everything

> NOTE: Not in the notes yet. Core A8.3 and the outline cover this topic (overview.html).

### A8.3.2 What is cached

> NOTE: Not in the notes yet. Core A8.3 and the outline cover this topic (overview.html).

### A8.3.3 TTLs, invalidation and refresh cadence by input

> NOTE: Not in the notes yet. Core A8.3 and the outline cover this topic (overview.html).

### A8.3.4 Tiered caching

> NOTE: Not in the notes yet. Core A8.3 and the outline cover this topic (overview.html).

### A8.3.5 How caching fails

> NOTE: Not in the notes yet. Core A8.3 and the outline cover this topic (overview.html).

### A8.3.6 Cache health monitoring

> NOTE: Not in the notes yet. Core A8.3 and the outline cover this topic (overview.html).

### A8.3.7 What happens when a user hides or dislikes a video

> NOTE: Not in the notes yet. Core A8.3 and the outline cover this topic (overview.html).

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
3. **The rollback plan.** If metrics drop more than 2%, on-call is alerted and the previous model is restored in about 2 minutes (See A8.4.3).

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

> NOTE: Not in the notes yet. Core A8.4 and the outline cover this topic (overview.html).

### A8.4.3 Canary, gradual rollout and rollback

> NOTE: Not in the notes yet. Core A8.4 and the outline cover this topic (overview.html).

### A8.4.4 After launch: monitoring and upkeep

> NOTE: Not in the notes yet. Core A8.4 and the outline cover this topic (overview.html).

#### What to remember

- A release has six groups of checks: before training, during training, after training, calibration, serving and production. Run one phase's checks before moving to the next.
- The loss weights are 2.0 / 3.3 / 50.0, with no pos_weight on top. Stacking both counts an engagement positive about 2,450 times instead of about 50.
- The dense layers use AdamW with weight decay 0.001, and the embedding tables use row-wise Adagrad with no decay. The loss has no L2 term.
- Gradient norms are checked per layer against the last good run. A jump of an order of magnitude, or a fall toward 0, is the signal.
- Dead units must stay under about 5%. About 50% zeros per batch is normal, and it is a different quantity.
- Refit and version each head's calibrator at every retrain. An old calibrator leaves the blend reading wrong values, and no rank metric shows it.
- If metrics drop more than 2%, on-call is alerted and the previous model is restored in about 2 minutes.

## A8.5 Retraining schedule

A8.4 released one model. This module asks how often each stage gets a new one, and what one retrain involves. It comes after A8.4, because every retrain produces a model that must reach serving, and retrieval's retrain also needs an index rebuild. Topic A8.5.1 gives the cadence per stage: retrieval every 6-12 hours and weekly, ranking weekly, and re-ranking by config only. Topic A8.5.2 explains why the system retrains on two schedules, one for fresh data and one for complete labels. Topic A8.5.3 follows one retrieval retrain from data cutoff to serving. Topic A8.5.4 covers partial retraining, and when learning from every event is worth it.

### A8.5.1 Retrain cadence per stage

> NOTE: Taught for now in A8.5.2 (retrieval every 6-12 hours on clicks and weekly on complete labels; the ranker weekly only) and A8.5.3 (one retrieval retrain; re-ranking changes only its config). The table in A2.1.4 lists what follows from label delay, including the two schedules. Core A8.5 covers this topic.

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

> NOTE: Not in the notes yet. Core A8.5 and the outline cover this topic (overview.html).

#### What to remember

- Retrieval retrains online every 6-12 hours on clicks, and offline every week on complete labels. The ranker retrains weekly, and re-ranking changes only its config.
- Two schedules exist because one run cannot have both fresh data and complete labels. The online run fixes staleness, and the offline run fixes incompleteness.
- "Online training" here is a frequent batch retrain. No request waits for it, and serving uses the most recently trained model.
- Online runs alone drift toward clickbait, and running them more often makes the drift faster. Between runs, an alarm is raised if watch time per click drops by more than 2%.
- One retrieval cycle takes about 3 hours from data cutoff to serving. Training takes 1 hour, and re-embedding 3 billion videos and rebuilding the index take about 1 hour. Then comes the deploy. The 6-12 hour cadence is a choice above that minimum.
- The new weights, the new video vectors and the new index go live together. A new user tower searching an old index returns wrong neighbors with no error.

## A8.6 Training infrastructure

How is training spread across machines, and on what hardware?

### A8.6.1 Training at scale: data and model parallelism

> NOTE: Not in the notes yet. Core A8.6 and the outline cover this topic (overview.html).

### A8.6.2 CPU vs GPU, synchronous vs asynchronous training, parameter servers

> NOTE: Not in the notes yet. Core A8.6 and the outline cover this topic (overview.html).

## A8.7 Monitoring and alerting

How do you know in minutes that production is broken, without drowning in false alarms?

### A8.7.1 Three views of system health

> NOTE: Not in the notes yet. Core A8.7 and the outline cover this topic (overview.html).

### A8.7.2 Model health: calibration, feature coverage and negative feedback

> NOTE: Not in the notes yet. Core A8.7 and the outline cover this topic (overview.html).

### A8.7.3 Dashboards and thresholds

> NOTE: Not in the notes yet. Core A8.7 and the outline cover this topic (overview.html).

### A8.7.4 Alert severity and alert fatigue

> NOTE: Not in the notes yet. Core A8.7 and the outline cover this topic (overview.html).

### A8.7.5 Triage when latency spikes

> NOTE: Not in the notes yet. Core A8.7 and the outline cover this topic (overview.html).

### A8.7.6 Silent failures: damage that improves the dashboard

> NOTE: Not in the notes yet. Core A8.7 and the outline cover this topic (overview.html).

## A8.8 Disaster recovery

When a component fails, what does the user see instead of an error?

### A8.8.1 Fallback scenarios

> NOTE: Not in the notes yet. Core A8.8 and the outline cover this topic (overview.html).

### A8.8.2 Principles for fallbacks

> NOTE: Not in the notes yet. Core A8.8 and the outline cover this topic (overview.html).

## A8.9 Cost

What does the system cost to run, and where should optimisation effort go?

### A8.9.1 The bill for 10M DAU, and where it goes

> NOTE: Not in the notes yet. Core A8.9 and the outline cover this topic (overview.html).
