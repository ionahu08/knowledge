## A5.4 Training the ranker: losses, task weights and settings

Module A5.3 fixed the network: a cross path, a deep path and three heads (See A5.3.3). This module trains it, and it answers three questions. What does one training step compute? How much does each of the three task losses count? And with which settings does the run go? It comes after A5.3 and A5.2, because every step acts on the layers of A5.3, and the loss weights correct the task imbalance of A5.2. The module follows one batch of 256 rows through one training step: the forward pass, the losses, the backward pass and the update (See A5.4.1). It shows the regression target that a watch head in seconds would need (See A5.4.3). Then it sets the task loss weights for three heads and for about a hundred, and shows why temperature is the wrong knob (See A5.4.4). Last come the optimizers, the learning-rate schedule and regularization (See A5.4.8).

**One training step of the ranker.** The steps run in this order for every batch. Some steps are taught in A2 and B1, so the last column says where.

| Step | What happens to the batch | Taught in |
|---|---|---|
| 1. Forward pass | the 256 x 300 batch runs through the cross path and the deep path. The concat gives 428 shared numbers per row, and the heads output logits: 256 x 1, 256 x 1 and 256 x 4 | See A5.4.1 |
| 2. Loss of each head, from logits | each loss function applies the sigmoid or softmax itself, in a stable way. BCE for the click and watch heads, CE for the engagement head, each averaged over the 256 rows | See B1.1.2 |
| 3. Rare positives inside a head | pos_weight would count each positive row of one head N times. This system does not use it, because the task weights of step 4 already correct the rare positives (See A2.3.3) | See A2.3.1 |
| 4. Weighted total | L_total = 2.0 x L_ctr + 3.3 x L_watch + 50.0 x L_eng. The weights are 1 / the positive rates 50%, 30% and 2% | See A5.4.2, A5.4.4 |
| 5. Backward pass | the three heads' gradients meet at the 428 shared numbers, weighted 2.0 / 3.3 / 50.0. The concat then splits them: 300 to the cross path and 128 to the deep path | See B1.3.1, Step 6 |
| 6. Update | AdamW updates the dense layers. Row-wise Adagrad updates the embedding rows that were in the batch | See A5.4.8, Part 1 |
| 7. Learning-rate schedule | the schedule sets the learning rate of this step: a linear warm-up, then a cosine decay to 0.00001 over one pass | See A5.4.8, Part 2 |
| 8. Regularization | AdamW's weight decay of 0.001 acts inside the update, and dropout acts in the forward pass. The gap between training and validation loss decides whether to regularize more or add capacity | See A5.4.8, Part 3 |

**Builds on:** the three heads and their losses (See A5.2.1), the imbalance between the tasks (See A5.2.4), and the DCNv2 network (See A5.3.3).

**Background:** the update, optimizers and the learning-rate schedule (See B1.1, B1.5, B1.6).

**Used later by:** the serving blend, which uses a separate set of weights (See A5.5.3).

### A5.4.1 Inputs and the forward pass


**The question.** What goes into one training batch? And what shape comes out of each step of the forward pass, the computation from the input features to the head outputs?

> EXAMPLE: The features named for one training row, and how many numbers each one becomes.
>
> | Group | Features, with how each enters and its numbers | Numbers |
> |---|---|---|
> | User | user_id (embedding, 64), age_group (embedding, 4), premium_status (one-hot, 2) | 70 |
> | User | watch_history_days, engagement_rate, avg_watch_time (standardized, 1 each) | 3 |
> | Video | video_id (embedding, 64), creator_id (embedding, 64), category (embedding, 15) | 143 |
> | Video | video_length, video_age, total_watch_hours, engagement_rate (standardized, 1 each) | 4 |
> | Context | time_of_day (4), device (3), feed_position (3) | 10 |
> | Total | 16 features | 230 |

Three kinds of encoding produce these numbers.

1. An embedding table maps each ID or category to a learned list of numbers. Each ID gets 64 numbers, the cap of the size rule. The 30 categories get 30 / 2 = 15 numbers, and age_group gets 4 (See A3.2.3).
2. A one-hot encoding writes a category as a list with a single 1. premium_status has two values, so it becomes [1, 0] or [0, 1].
3. The feature pipeline standardizes each continuous feature. It subtracts the feature's mean and divides by its standard deviation. So every continuous feature ends with mean 0 and standard deviation 1 (See A3.3.3).

**Why standardize.** A weight's gradient equals its input value times the gradient arriving at its output. Suppose total_watch_hours entered in raw hours, in the thousands, while engagement_rate stayed between 0 and 1. Then the weights on watch hours would get gradients about a thousand times larger. The updates would mostly change those weights, and no single learning rate would suit both features. After standardization every continuous feature has the same scale, so one learning rate works for all of them.

**300 is a simplifying figure.** The 16 features in the table already take 230 numbers. The full row has 300 features: 55 about the user, 235 about the video and 10 about the moment (See A3.1.2). After embedding, the three IDs alone take 192 numbers. So a real input row is wider than 300 numbers. These notes still treat the input as 300 numbers per row for every shape and parameter count, because that keeps the arithmetic simple.

**The forward pass, step by step.**

1. The data loader stacks 256 rows into one batch. At 300 numbers per row, the batch x_0 is a 256 x 300 table of 76,800 numbers.
2. The cross path applies 6 cross layers to x_0. Layer l computes `x_{l+1} = x_0 * (W_l x_l + b_l) + x_l`, where `*` multiplies position by position (See A5.3.4). Each layer keeps 300 numbers per row, so the path ends with x_6, a 256 x 300 table.
3. The deep path reads the same x_0. Four dense layers map each row from 300 numbers to 1,024, then 512, 256 and 128. Each layer applies ReLU, then BatchNorm and dropout, which keep the width (See A5.3.7). The path ends with y_4, a 256 x 128 table.
4. The concat step places x_6 and y_4 side by side. Each row now has 300 + 128 = 428 numbers, the shared representation.
5. Three heads read the same 428 numbers. The click head and the watch head each output 1 number per row. The engagement head outputs 4 numbers per row, one per class: none, like, share and rewatch.
6. Every head stops at logits. A logit is a raw score with no bound, such as -3.1 or 7.4. The heads apply no sigmoid or softmax, because the loss function applies them in a stable way (See B1.1.2).

| Step | Input | Output |
|---|---|---|
| Batch | 256 rows of features | x_0: 256 x 300 |
| Cross layer 1 | x_0 | x_1: 256 x 300 |
| Cross layers 2 to 6 | x_0 and the previous layer's output | x_6: 256 x 300 |
| Deep layer 1 | x_0: 256 x 300 | y_1: 256 x 1,024 |
| Deep layer 2 | y_1 | y_2: 256 x 512 |
| Deep layer 3 | y_2 | y_3: 256 x 256 |
| Deep layer 4 | y_3 | y_4: 256 x 128 |
| Concat | x_6 and y_4 | shared: 256 x 428 |
| Click head | shared | 256 x 1 logits |
| Watch head | shared | 256 x 1 logits |
| Engagement head | shared | 256 x 4 logits |

<figure class="viz" id="viz-A5-4-1-shapes">
<svg viewBox="0 0 720 300" role="img" aria-label="Forward pass of one batch: a 256 by 300 batch feeds a cross path that keeps 300 numbers per row and a deep path that narrows each row to 128 numbers; the concat joins them into 428 numbers per row, and three heads output 1, 1 and 4 logits per row">
<defs><marker id="arr-5-4-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g fill="none" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-4-1)">
<path d="M120 140 C145 140 145 66 168 66"/><path d="M120 160 C145 160 145 239 168 239"/>
<path d="M400 66 C420 66 420 140 438 140"/><path d="M400 239 C420 239 420 160 438 160"/>
<path d="M550 140 C570 140 570 52 588 52"/><path d="M550 150 H588"/><path d="M550 160 C570 160 570 248 588 248"/>
</g>
<rect x="8" y="118" width="112" height="64" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1.5"/>
<rect x="170" y="34" width="230" height="64" rx="6" fill="var(--panel)" stroke="var(--c1)" stroke-width="1.5"/>
<g fill="var(--panel)" stroke="var(--c4)" stroke-width="1.5"><rect x="170" y="214" width="50" height="50" rx="6"/><rect x="230" y="214" width="50" height="50" rx="6"/><rect x="290" y="214" width="50" height="50" rx="6"/><rect x="350" y="214" width="50" height="50" rx="6"/></g>
<rect x="440" y="108" width="110" height="84" rx="6" fill="var(--panel)" stroke="var(--c2)" stroke-width="2"/>
<g fill="var(--panel)" stroke="var(--line)" stroke-width="1.5"><rect x="590" y="22" width="122" height="60" rx="6"/><rect x="590" y="120" width="122" height="60" rx="6"/><rect x="590" y="218" width="122" height="60" rx="6"/></g>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="64" y="144">batch x_0</text><text x="64" y="166">256 x 300</text>
<text x="285" y="60">cross path: 6 cross layers</text>
<text x="195" y="244">1024</text><text x="255" y="244">512</text><text x="315" y="244">256</text><text x="375" y="244">128</text>
<text x="495" y="134">concat</text><text x="495" y="156">256 x 428</text>
<text x="651" y="47">click head</text><text x="651" y="145">watch head</text>
</g>
<text x="651" y="243" font-size="13" fill="var(--ink)" text-anchor="middle">engagement head</text>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="285" y="82">x_1 to x_6: 256 x 300 each</text>
<text x="285" y="204">deep path: 4 dense layers with ReLU</text>
<text x="285" y="286">y_1 to y_4, ending at y_4: 256 x 128</text>
<text x="495" y="178">300 + 128</text>
<text x="651" y="68">256 x 1 logits</text><text x="651" y="166">256 x 1 logits</text><text x="651" y="264">256 x 4 logits</text>
</g>
</svg>
<figcaption>One batch through the forward pass. The cross path keeps 300 numbers per row, the deep path narrows each row to 128, and the concat joins them into 428 shared numbers that all three heads read.</figcaption>
</figure>

**The rule.** One batch is a 256 x 300 table. The cross path keeps 300 numbers per row, the deep path narrows each row to 128, and the concat joins them into 428 shared numbers. The three heads read the same 428 numbers and output logits: 1, 1 and 4 per row.

**What goes wrong.**

- A continuous feature enters unscaled. Its weights get gradients far larger than the others, so the updates mostly change those weights.
- The 300 is read as the true input width. The 16 listed features alone take 230 numbers, and the IDs take 192. So any weight count that starts from 300 is smaller than a real model's.
- A head applies sigmoid itself. Then one confident row can make the training loss infinite (See B1.1.2).

> KEY: One batch is 256 x 300. The cross path outputs 256 x 300, the deep path 256 x 128, and the concat 256 x 428. The heads output logits: 256 x 1, 256 x 1 and 256 x 4.

**Same pattern elsewhere.** An online store's ranker with click, add-to-cart and purchase heads runs the same forward pass. One batch is a table of rows and features. Shared layers compute one representation per row, and each binary head outputs one logit per row. In general, a multi-task model computes the shared representation once per row, and each head is a small layer on top of it.

#### Check yourself

1. Walk one batch of 256 rows through the forward pass. Give the shape after the cross path, after the deep path, after the concat, and out of each head. Why does the engagement head output 4 numbers per row when the other two output 1?
2. A job site trains a ranker of the same design on batches of 64 rows. Its cross path keeps 200 numbers per row, and its deep path ends at 64. It has two binary heads: "applies" and "is shortlisted". What shape enters the heads, and what comes out of each?
3. A new feature, a creator's follower count, enters as a raw number between 0 and 50 million. What happens in training, and what should the pipeline do to the feature first?

<details><summary>Answers</summary>

1. The batch x_0 is 256 x 300. The cross path keeps the width, so x_6 is 256 x 300. The deep path narrows each row to 128, so y_4 is 256 x 128. The concat joins them into 256 x 428. The click and watch heads output 256 x 1 logits each. The engagement head outputs 256 x 4, because it scores four classes, and the softmax in its loss needs one logit per class.
2. The concat joins 200 + 64 = 264 numbers per row, so the heads read a 64 x 264 table. Each binary head outputs one logit per row: 64 x 1.
3. A weight's gradient equals its input value times the gradient arriving at its output. So the weights on the follower count get gradients up to millions of times larger than the weights on a standardized feature. The updates mostly change those weights, and no single learning rate suits the model. The pipeline should log-scale the count and then standardize it (See A3.3.3).

</details>

*Source: core A5.4 (Data Pipeline: Raw Features to Tensors; Forward Pass: Data -> Predictions); core A5.4 (DCNv2 Architecture Overview; Multi-Task Heads (Shared Representations)); core A3.2 (Embedding Dimensions for Categorical Features; Normalization Strategies for Continuous Features); qa Module 4.6 checkpoint (Q1, Q2).*

### A5.4.2 The total loss, and why watch time is not regressed in seconds


**The question.** How do the three head losses add up to the one number that training minimizes? And what breaks when one head's loss is in different units?

> EXAMPLE: The total loss of the ranker for one batch.
>
> ```
> L_total = 2.0 x L_ctr + 3.3 x L_watch + 50.0 x L_eng
> ```
>
> | Term | What it is |
> |---|---|
> | L_ctr | BCE of the click head, averaged over the 256 rows |
> | L_watch | BCE of the watch>30s head, averaged over the 256 rows |
> | L_eng | CE of the 4-class engagement head, averaged over the 256 rows |
> | 2.0 / 3.3 / 50.0 | the loss weights: 1 / the training-set positive rates 50%, 30% and 2% (See A5.4.4) |
> | Weight decay | not a term of this loss: AdamW applies it in the optimizer step, 0.001 on the dense layers (See A5.4.8) |

The mechanism has four steps.

1. Each head's loss function averages its loss over the 256 rows. The click and watch heads use BCEWithLogitsLoss, and the engagement head uses CrossEntropyLoss (See B1.1.2). All three losses are on the order of 1, written O(1).
2. The total multiplies each loss by its fixed loss weight and adds the three products.
3. Backpropagation sends one gradient into the 428 shared numbers. It is the weighted sum of the three heads' gradients, written out below (See B1.3.1, Step 6).
4. So each head's effect on the shared layers is its fixed weight times its own gradient. The weights do not change with the size of each loss. A head's share of the update therefore depends on its weight and on the scale of its gradient.

```
dL/d(shared) = 2.0 x dL_ctr/d(shared) + 3.3 x dL_watch/d(shared) + 50.0 x dL_eng/d(shared)
```

**The units problem.** Suppose the watch head predicted watch time in seconds, instead of the yes-or-no label watch>30s. Cross-entropy needs a probability or a class, and seconds are neither: they run from 0 to 600 and beyond. So the head would need a regression loss. MSE, the mean squared error, averages (prediction - target)^2 over the rows. Huber is a similar loss that grows more slowly for large errors. MSE on raw seconds reads in the hundreds, because it squares errors measured in seconds.

> EXAMPLE: One batch of 256 rows with a watch head that regresses raw seconds with MSE.
>
> | Term | Weighted value | Share of the total |
> |---|---|---|
> | Click: 2.0 x 0.312 | 0.624 | 0.1% |
> | Watch: 3.3 x 156, MSE on seconds | 514.8 | 95.4% |
> | Engagement: 50.0 x 0.489 | 24.45 | 4.5% |
> | Total | 539.874 | 100% |

Read the batch in three steps.

1. The MSE on raw seconds is 156, which is 500 times the click loss of 0.312. BCE and CE stay on the order of 1, while squared seconds are large numbers.
2. The watch term is 3.3 x 156 = 514.8 of 539.874, which is 95.4% of the total. Its gradient is large too. For one row, the gradient of MSE is 2 x (prediction - target), measured in seconds, while a BCE push is at most 1. So the watch head gives the largest part of the gradient that reaches the shared layers.
3. The loss weights stop meaning what they say. Engagement's weight of 50.0 was set to counter its 2% positive rate. Its term is now only 4.5% of the total.

> FIXED: Older notes added an L2 term, lambda x sum(W^2), to this loss. The batch total then read 544.874, with the watch term at 94.5%. The ranker trains with AdamW, which applies weight decay inside the optimizer step, so the loss has no L2 term. The total is 539.874, and the watch term is 95.4%.

Without any weights, the same three losses would give the watch head 99.5% of the total (See A5.4.6). So the weights do not cause the problem. The units do.

**Lowering the watch weight does not fix it.** The figure keeps the seconds design and lets you lower the watch weight.

<figure class="viz" id="viz-A5-4-2-terms">
<div class="ctl"><label for="s544">Watch loss weight</label><input type="range" id="s544" min="0" max="6" step="1" value="0"><output id="o544"></output></div>
<svg viewBox="0 0 700 284" role="img" aria-label="The four terms of the total loss for a batch whose watch head regresses raw seconds with MSE, and the watch term's share of the total as its weight changes"></svg>
<figcaption>The batch example with the watch head regressing raw seconds. At the weight 3.3 the watch term is 95.4% of the total, and the weight must be lowered to 0.004 before the watch term equals the click term.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-4-2-terms'),svg=f.querySelector('svg'),r=f.querySelector('#s544'),o=f.querySelector('#o544');
const WV=[3.3,1,0.3,0.1,0.03,0.01,0.004],X0=20,W=660;
const draw=()=>{const w=WV[+r.value];o.textContent=w;
const T=[{n:'click',f:'2.0 x 0.312',v:0.624,c:'var(--c1)'},{n:'watch',f:`${w} x 156`,v:w*156,c:'var(--c2)'},{n:'engagement',f:'50.0 x 0.489',v:24.45,c:'var(--c4)'}];
const tot=T.reduce((a,t)=>a+t.v,0),fm=v=>String(+v.toFixed(3));
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">Watch head regressing raw seconds: MSE = 156.</text>
<text x="8" y="44" font-size="15" fill="var(--c2)">Watch weight ${w}: the watch term is ${(100*T[1].v/tot).toFixed(1)}% of the total loss.</text>`;
let x=X0;T.forEach(t=>{const wd=W*t.v/tot;g+=`<rect x="${x.toFixed(1)}" y="58" width="${Math.max(wd,1).toFixed(1)}" height="34" fill="${t.c}" fill-opacity="0.7"/>`;x+=wd});
T.forEach((t,i)=>{const yy=124+i*26;g+=`<rect x="20" y="${yy-11}" width="14" height="12" fill="${t.c}" fill-opacity="0.7"/><text x="42" y="${yy}" font-size="14" fill="var(--ink)">${t.n}</text><text x="150" y="${yy}" font-size="14" fill="var(--ink)">${t.f} = ${fm(t.v)}</text><text x="470" y="${yy}" text-anchor="end" font-size="14" fill="var(--ink)">${(100*t.v/tot).toFixed(1)}%</text>`});
g+=`<text x="150" y="${124+3*26}" font-size="14" fill="var(--ink)">total = ${+tot.toFixed(3)}</text><text x="470" y="${124+3*26}" text-anchor="end" font-size="14" fill="var(--ink)">100%</text>`;
const m=w===0.004?['At 0.004 the watch term equals the click term, 0.624.','A weight this small converts units. It no longer states priority.']:['The watch weight would have to be lowered to 0.004','before the watch term equals the click term.'];
g+=`<text x="8" y="256" font-size="14" fill="var(--c2)">${m[0]}</text><text x="8" y="276" font-size="14" fill="var(--c2)">${m[1]}</text>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

The watch weight has to be lowered to 0.004 before the watch term equals the click term. That weight converts units. It says nothing about how much watch time matters. With weights like this, nobody can tell how much of a weight is units and how much is priority.

Three designs remove the units problem.

1. Use a binary label. This system trains watch time as watch>30s with BCEWithLogitsLoss, so all three losses stay O(1) (See A2.2.5).
2. Scale the target. Dividing the seconds by 600 puts most targets between 0 and 1, so the loss is no longer in the hundreds. It also divides the MSE by 600^2 = 360,000, so 156 becomes about 0.0004, far below the BCE terms. So the loss weights must be retuned after it.
3. Normalize each loss by its running mean, a rolling average of that loss over recent batches. Every head then reads about 1, and the loss weights state priority only (See A5.4.6).

**Loss weights are not blend weights.** The serving blend has its own weights, 0.5 / 0.3 / 0.2, and combines the three probabilities into one score (See A5.5.1). The loss weights decide what the model learns, and changing them needs a retrain. The blend weights decide how the outputs combine, and changing them is a config change. So the A/B test tunes the blend weights. A test of loss weights would need its own trained model in every arm (See A5.4.4).

> PITFALL: Writing the ranker's total loss with an MSE watch head on seconds and with the blend weights 0.5 / 0.3 / 0.2 as loss weights. An earlier lesson in this knowledge base did both. The MSE term takes most of the total, and the blend weights give the rare engagement head the smallest loss weight.

**The rule.** The total loss adds the three head losses with the fixed weights 2.0 / 3.3 / 50.0. Weight decay is applied by the optimizer, not added to the loss. Fixed weights express priority only when every loss is on the same scale. So every head in this system uses a loss of order 1: BCE for click and watch>30s, and CE for engagement.

**What goes wrong.** A loss in other units makes up most of the total: 95.4% for MSE on seconds, while the weights were chosen to mean something else. A weight tuned to hide the units, such as 0.004, no longer states priority. And if the engagement loss oscillates in training, its weight of 50.0 is too high, so lower it (See A5.4.5).

> KEY: L_total = 2.0 x L_ctr + 3.3 x L_watch + 50.0 x L_eng. The gradient into the shared layers is weighted by these fixed numbers. A watch head on raw seconds would be 95.4% of the total, so watch time is trained as the binary watch>30s label.

**Same pattern elsewhere.** A store model can predict purchase with BCE and order value in dollars with MSE. It has the same problem: the dollar loss would hold most of the total. A model with about a hundred heads mixes counts, seconds and probabilities. So it divides each loss by its running mean before the weights apply (See A5.4.6). In general, a weighted sum of losses expresses priority only when the losses are in comparable units.

#### Check yourself

1. Walk through the seconds batch. Why does the watch term take 95.4% of the total when its weight is only 3.3? What share does the engagement term get, and why does that defeat its weight of 50.0?
2. A store model has two heads. Its purchase head is trained with BCE, and its loss is about 0.4. Its order-value head predicts dollars with MSE, and its loss is 2,500. Both weights are 1. What share of the total is the order-value term? What happens to the purchase head in training, and what would you change?
3. A teammate asks why the watch head cannot simply predict seconds with cross-entropy, like the other heads. What do you answer?

<details><summary>Answers</summary>

1. MSE squares errors measured in seconds, so it reads 156, while BCE and CE read about 0.3 to 0.5. The weight 3.3 multiplies a number that is already 500 times the click loss. So 3.3 x 156 = 514.8 is 95.4% of 539.874. The engagement term, 50.0 x 0.489 = 24.45, is only 4.5% of the total. Its weight was set to counter the 2% positive rate, but now the units decide each head's share.
2. The order-value term is 2,500 of 2,500.4, which is 99.98% of the total. Its gradient is in dollars too: 2 x (prediction - target) per row, against a BCE push of at most 1. So the order-value head gives almost all of the gradient that reaches the shared layers, and the purchase head learns little. Change the design: scale the dollar target, use a bounded label, or divide each loss by its running mean (See A5.4.6).
3. Cross-entropy needs a probability or a class, and seconds are neither, because they run from 0 to 600 and beyond. So a seconds head needs a regression loss, MSE or Huber. MSE on raw seconds reads in the hundreds and takes 95.4% of the total loss in the batch example. So this system trains the binary label watch>30s with BCE instead, and all three losses stay O(1).

</details>

*Source: core B1.1 (Loss Computation: Predictions -> Loss Values; Multi-Task Loss; Batch example: a watch head regressing raw seconds; Backward Pass: Loss -> Weight Updates); core A5.4 (Multi-task loss, and the raw-seconds batch example; Loss normalization by running mean); qa Q78; review R02 #17; qa Module 4.6 checkpoint (Q3).*

### A5.4.3 Watch time as a regression head

**The question.** Suppose the watch head predicted watch time as a number, instead of the label watch>30s. What would its target and its loss be, and how is its error read? What other targets exist?

The target would be y = log(1 + seconds), standardized with the training mean and std. The loss would be MSE or Huber on that value, and its error reads as a factor on (1 + seconds). This system still trains the binary watch>30s head. Its output is a probability, and the serving blend adds probabilities.

> EXAMPLE: Watch times and their log targets.
>
> | Seconds watched | y = log(1 + seconds) |
> |---|---|
> | 0 | 0 |
> | 10 | 2.398 |
> | 20 | 3.045 |
> | 100 | 4.615 |
> | 200 | 5.303 |
> | 3,600 (a video left playing for an hour) | 8.189 |
>
> Raw seconds run from 0 to 3,600 here. The log values run from 0 to 8.2.

The regression head works in six steps.

1. **The label pipeline** computes y = log(1 + seconds). Watch time runs from 0 to 600 seconds and beyond, with a long tail. The log compresses the tail, and the +1 keeps 0 seconds at y = 0.
2. **The trainer** standardizes y: `z = (y - mean) / std`, with the mean and the std of y on the training set. The loss is then O(1), on the order of 1, like the BCE and CE heads. So the head no longer takes 95.4% of the total loss, as raw seconds did (See A5.4.2).
3. **The head** outputs one number, the predicted z, with no sigmoid.
4. **The loss** is MSE on z. MSE on a log measures relative error, because `log(1 + a) - log(1 + b) = log((1 + a) / (1 + b))`. So 20 s against 10 s is an error of 0.65, and 200 s against 100 s is 0.69. On raw seconds, the squared errors would be 100 and 10,000.
5. **Huber loss** is the alternative. It is quadratic for errors below a setting delta and linear above it, so each row's gradient is capped at delta (See B1.1.3). Take delta = 1 as an illustration. Under MSE, a row with an error of 5 pushes 5 times as hard as a row with an error of 1. Under Huber, both push equally hard. So one outlier, such as a video left playing for an hour, cannot pull the whole batch.
6. **Serving** undoes the standardization: `y = z x std + mean`, then `seconds = exp(y) - 1`. It must use the same mean and std as training. So the mean and std are versioned with the model.

**Reading RMSE.** RMSE, the root of the mean squared error, is in the units of z. Two steps turn it into seconds.

1. RMSE on z is in standard deviations of y. Multiply by the std to get natural-log units: `e = RMSE_z x std`.
2. An error of e in log units is a factor of about exp(e) on (1 + seconds).

Illustration: std = 1.5 and RMSE_z = 0.4 give e = 0.6, and exp(0.6) = 1.82. For a true watch of 100 s, (1 + seconds) = 101. So a typical prediction falls between 101 / 1.82 - 1 = 54 s and 101 x 1.82 - 1 = 183 s. The slider sets RMSE_z.

<figure class="viz" id="viz-A5-4-3-range">
<div class="ctl"><label for="r543">RMSE on z</label><input type="range" id="r543" min="0" max="9" step="1" value="3"><output id="o543"></output></div>
<svg viewBox="0 0 700 300" role="img" aria-label="An axis of watch seconds spaced by log(1 + seconds). For a true watch of 100 seconds, the band of typical predictions widens as the RMSE on z grows. Below, 10 to 20 seconds and 100 to 200 seconds take about the same distance"></svg>
<figcaption>The axis is spaced by log(1 + seconds), with std = 1.5 (an illustration). The band shows a typical prediction for a true 100 s watch. It is a factor on (1 + seconds), so it is even around 100 s on this axis, and in seconds it reaches further above 100 s than below. The lower row shows why: doubling from 10 s and doubling from 100 s are about the same distance in log units.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-4-3-range'),svg=f.querySelector('svg'),r=f.querySelector('#r543'),o=f.querySelector('#o543');
const SD=1.5,L=s=>Math.log(1+s),X=s=>40+L(s)/L(3600)*620,T=(x,y,t,a)=>`<text x="${x}" y="${y}" ${a}>${t}</text>`;
const draw=()=>{const rz=(+r.value+1)/10,e=rz*SD,fc=Math.exp(e),lo=101/fc-1,hi=101*fc-1;o.textContent=rz.toFixed(1);
let s=T(8,22,`RMSE on z = ${rz.toFixed(1)}, so e = ${rz.toFixed(1)} x 1.5 = ${e.toFixed(2)} log units, a factor of exp(${e.toFixed(2)}) = ${fc.toFixed(2)}.`,'font-size="14" fill="var(--ink)"');
s+=`<line x1="40" y1="80" x2="660" y2="80" stroke="var(--mute)"/>`;
[0,10,30,100,300,1000,3600].forEach(v=>{s+=`<line x1="${X(v).toFixed(1)}" y1="80" x2="${X(v).toFixed(1)}" y2="86" stroke="var(--mute)"/>`+T(X(v).toFixed(1),102,v,'text-anchor="middle" font-size="13" fill="var(--mute)"')});
s+=T(40,62,'seconds watched, spaced by log(1 + seconds)','font-size="13" fill="var(--mute)"');
s+=`<rect x="${X(lo).toFixed(1)}" y="122" width="${(X(hi)-X(lo)).toFixed(1)}" height="26" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/>`;
s+=`<line x1="${X(100).toFixed(1)}" y1="114" x2="${X(100).toFixed(1)}" y2="156" stroke="var(--c2)" stroke-width="3"/>`+T(X(100).toFixed(1),174,'true: 100 s','text-anchor="middle" font-size="13" fill="var(--c2)"');
s+=T((X(lo)-6).toFixed(1),140,lo.toFixed(0)+' s','text-anchor="end" font-size="13" fill="var(--ink)"')+T((X(hi)+6).toFixed(1),140,hi.toFixed(0)+' s','font-size="13" fill="var(--ink)"');
[[10,20],[100,200]].forEach(([a,b],i)=>{const y=210;s+=`<line x1="${X(a).toFixed(1)}" y1="${y}" x2="${X(b).toFixed(1)}" y2="${y}" stroke="var(--c4)" stroke-width="4"/><line x1="${X(a).toFixed(1)}" y1="${y-7}" x2="${X(a).toFixed(1)}" y2="${y+7}" stroke="var(--c4)" stroke-width="2"/><line x1="${X(b).toFixed(1)}" y1="${y-7}" x2="${X(b).toFixed(1)}" y2="${y+7}" stroke="var(--c4)" stroke-width="2"/>`+T(((X(a)+X(b))/2).toFixed(1),y+26,`${a} s -&gt; ${b} s: ${(L(b)-L(a)).toFixed(2)}`,'text-anchor="middle" font-size="13" fill="var(--ink)"')});
s+=T(8,266,`A typical prediction for a true 100 s watch falls between ${lo.toFixed(0)} s and ${hi.toFixed(0)} s.`,'font-size="14" fill="var(--c2)"');
s+=T(8,288,`The band ends at 101 / ${fc.toFixed(2)} - 1 and 101 x ${fc.toFixed(2)} - 1: a factor on (1 + seconds).`,'font-size="14" fill="var(--c2)"');
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Two cautions about the training rows.**

- Trained on all impressions, every non-click row has y = 0. That is 50% of the rows in the downsampled training set. So the head predicts a mix of click probability and watch time.
- Trained on clicked rows only, the head predicts watch time given a click. Then it has the selection bias of CVR: the clicked rows are not a random sample of the impressions (See A1.3.6).

A third caution concerns serving. The output is not a probability, while the serving blend adds probabilities (See A5.5.1). So the output must be rescaled, and the blend weights retuned.

**The options for a watch-time target.**

| Option | Loss | Pros | Cons |
|---|---|---|---|
| watch>30s (this system) | BCE | O(1) loss; a calibrated probability for the blend; outliers have no effect | drops magnitude: 31 s and 10 minutes count the same; one threshold for every video length |
| log(1 + seconds), standardized | MSE or Huber | keeps magnitude; relative error | not a probability; many zero rows; the mean and std must match at serving |
| Completion rate | BCE on a fraction in [0, 1], or MSE | bounded; relative to the video's length | favours short videos (See A2.2.5) |
| Weighted logistic regression | BCE, positives weighted by watch seconds | one classifier; exp(logit) estimates the expected watch time per impression | the estimate needs a low click rate; long watches dominate the weights |

**Weighted logistic regression** (Covington et al., YouTube 2016, check against the paper). Clicked impressions are positives, each with a weight equal to its watch time T. Non-clicked impressions are negatives with weight 1. The learned odds, exp(logit), are then about the sum of T divided by the number of negatives. That equals E[T] / (1 - P), where E[T] is the expected watch time per impression and P is the click rate.

> EXAMPLE: 1,000 impressions at the product click rate of 8.5%, with 195 s watched per click (an illustration).
>
> | Quantity | Value |
> |---|---|
> | clicks; total watch time | 85; 85 x 195 = 16,575 s |
> | E[T], watch time per impression | 16,575 / 1,000 = 16.6 s |
> | learned odds: total watch time / negatives | 16,575 / 915 = 18.1 s |
> | ratio | 1 / (1 - 0.085) = 1.093, so 9.3% high |
> | the same data after downsampling to one negative per click | 16,575 / 85 = 195 s, the watch time per click |

At a small P the odds are close to E[T]. At P = 0.085 they are 9.3% high, and higher for items with a high click rate. Negative downsampling changes the odds too (See A2.1.5). So this head needs the true negative rate, or a correction.

**A completion-rate target.** Completion rate is seconds watched divided by the video's length, a fraction in [0, 1]. The usual loss is BCE with a soft label: a sigmoid head, with the rate y as the BCE target.

```
L = -[ y log p + (1 - y) log(1 - p) ],   p = sigmoid(z),   dL/dz = p - y
```

Take one row with y = 0.6. At p = 0.9 the loss is 0.984 and the gradient +0.3. At p = 0.3 the loss is 0.865 and the gradient -0.3. At p = 0.6 the loss is 0.673 and the gradient 0.

- The gradient p - y is 0 at p = y. Over many rows with the same features, the expected loss is lowest at p = E[y | x]. So the head learns the expected completion rate.
- The loss stays O(1), so the loss weights keep their meaning. `BCEWithLogitsLoss` accepts float targets in [0, 1], so the stable fused form still applies (See B1.1.2).
- The loss floor is not 0. At y = 0.6 the lowest possible loss is the label's entropy, 0.673. Read the loss curve against that floor.
- Soft-label BCE is weighted logistic regression: a positive row with weight y plus a negative row with weight 1 - y. YouTube's watch-time version is a different loss. It weights positives by seconds, and its odds estimate expected watch time.
- MSE on the rate is also lowest at E[y | x]. Through a sigmoid, though, MSE multiplies the error by the slope p(1 - p). So a confidently wrong head learns slowly. At z = -5 with y = 1, the gradient is -0.0132 under MSE and -0.9933 under BCE (See B1.1.1).

**The rule.** A watch-time regression head trains on y = log(1 + seconds), standardized, with MSE or Huber. Its RMSE times the std is a log error e, and exp(e) is the typical factor of error. A target in [0, 1] uses BCE with a soft label. This system keeps watch>30s, because the blend needs a calibrated probability.

**What goes wrong.**

- A completion rate above 1, from a loop or a rewatch, makes the weight 1 - y negative. The loss then has no lower bound and pushes p toward 1. Clip y to [0, 1].
- A serving job that standardizes with a different mean and std than training shifts every prediction. So version them with the model.
- A regression output fed into the blend as if it were a probability changes the blend's meaning. Rescale it and retune the weights.
- Completion favours short videos, so a blend that uses it needs a check by video length.

> FIXED: Older notes put the raw-seconds watch term at 94.5% of the total, because the loss also held an L2 term. The ranker trains with AdamW, which applies weight decay in the optimizer, so the share is 95.4% (See A5.4.2). The log target and standardization remove that share.

> KEY: A regression watch head trains on z = (log(1 + seconds) - mean) / std with MSE or Huber. Its error is relative: 20 s against 10 s is 0.65, and 200 s against 100 s is 0.69. RMSE_z 0.4 at std 1.5 means a factor of 1.82: 54 s to 183 s for a true 100 s.

> PITFALL: Reading RMSE on z as seconds. An RMSE of 0.4 is 0.4 standard deviations of the log target. It becomes a factor of 1.82 on (1 + seconds), and a fixed number of seconds only for one true value.

**Same pattern elsewhere.** A store that predicts order value in dollars has the same long tail as watch time. A log target turns errors into ratios, so a $20 error on a $10 order counts more than a $20 error on a $1,000 order. The general principle: a long-tailed target is trained in log space, and its error is read as a factor.

#### Check yourself

1. Walk through the regression head for a true watch of 100 s, with mean 3.0 and std 1.5 for y (illustrations). What are y and z? The head predicts z = 1.4. What does serving output in seconds?
2. A store predicts order value with a log target, std 1.2, and reports RMSE_z = 0.5. For a true order of $99, what range does a typical prediction fall in?
3. A completion head has a label of 1.3 on a row where the user looped a short video. Walk through what the loss does, and what you change.

<details><summary>Answers</summary>

1. y = log(101) = 4.615. z = (4.615 - 3.0) / 1.5 = 1.077. For the predicted z = 1.4, serving computes y = 1.4 x 1.5 + 3.0 = 5.1. Then seconds = exp(5.1) - 1 = 163 s. The serving job must use the same mean 3.0 and std 1.5 as training.
2. e = 0.5 x 1.2 = 0.6, so the factor is exp(0.6) = 1.82. Here (1 + value) = 100. So a typical prediction falls between 100 / 1.82 - 1 = $54 and 100 x 1.82 - 1 = $181.
3. The negative-row term, -(1 - y) log(1 - p), has the weight 1 - y = -0.3. So it becomes 0.3 x log(1 - p), which falls without limit as p approaches 1. The row's loss is -0.55 at p = 0.9 and -2.07 at p = 0.999, so training pushes p toward 1. Clip the label to [0, 1] before training, so this row becomes y = 1.

</details>

*Source: core A5.4 (Watch Time as a Regression Head; Loss for a Completion-Rate Target in [0, 1]; If watch time were predicted in seconds instead; Multi-task loss, and the raw-seconds batch example); core B1.1 (Loss Computation; MSE through a sigmoid); core A2.1 (Note on the label rates); review R02 #46, R02 #47, R02 #48.*

### A5.4.4 Task loss weights for three heads


**The question.** With three heads, how much should each head count in the training loss? Which part of the model should correct for the rare engagement positives, and what must not be combined with the task weights?

Each head's loss weight is one over its positive rate in the training set: 2.0 for click, 3.3 for watch>30s and 50.0 for engagement. So the rarest head gets the largest weight. The weights act only in training, so changing one needs a retrain. They correct the rare positives once, so no head also gets a pos_weight.

> EXAMPLE: The three heads in one batch of 256 training rows, the ranker's batch size.
>
> | Head | Positive rate in the training set | Loss weight: 1 / rate | Positive rows per batch | Positives x weight |
> |---|---|---|---|---|
> | Click | 50% | 1 / 0.50 = 2.0 | 128 | 256 |
> | Watch>30s | 30% | 1 / 0.30 = 3.3 | 76.8 | 253.4 |
> | Engagement | 2% | 1 / 0.02 = 50.0 | 5.12 | 256 |
>
> All three rates are training-set rates, after negative downsampling. The 50% is the click rate after downsampling, and the product's real click rate is 8.5%. Engagement's 2% of rows is 4% of plays (See A2.1.5).

The mechanism has three steps.

1. **Equal weights leave engagement almost unlearned.** The batch has 128 click positives and 5.12 engagement positives. So the push toward click positives is 25 times the push toward engagement positives (See A5.2.4). Engagement positives are only about 2.4% of the positive rows.
2. **Inverse frequency evens out the push.** The trainer multiplies each head's loss by 1 / rate. So each head's positives count about 256 per batch, the size of the whole batch.
3. **A smaller engagement weight makes it worse.** Suppose the serving blend 0.5 / 0.3 / 0.2 were reused as loss weights. Click positives would count 0.5 x 128 = 64, and engagement positives 0.2 x 5.12 = 1.024. That is 62.5 times weaker, against 25 times with equal weights.

The 25x measures only the push toward the positive class. Each head's negatives add gradient too, so the total gradients of the heads do not differ by 25x.

**Three strategies.** The batch of 128 from A5.2.4 shows the three ways to set the weights. Its ratios are the same as in the batch of 256.

| Head | Positive rate | Positive rows per batch of 128 |
|---|---|---|
| Click | 50% | 64 |
| Watch>30s | 30% | 38.4 |
| Engagement | 2% | 2.56 |

| Strategy | Weights | Effect on the batch | Cost |
|---|---|---|---|
| 1. Equal | 1 / 1 / 1 | engagement has 2.56 of 104.96 positives, 2.4% (3.8% against click alone), so the model barely learns it | fails under class imbalance |
| 2. Inverse frequency | 1 / positive rate: 1 / 0.50 = 2.0, 1 / 0.30 = 3.3, 1 / 0.02 = 50.0 | positives count 2.0 x 64 = 128, 3.3 x 38.4 = 126.7, 50.0 x 2.56 = 128, so engagement's share rises from 2.4% to about 33% | fixed: doesn't adapt as tasks converge at different speeds |
| 3. Loss-weighted (dynamic) | proportional to each head's current loss: 0.5 : 0.4 : 0.8 at epoch 1, 0.3 : 0.25 : 0.7 at epoch 5 | a head still behind gets more weight; engagement keeps the highest | a weight that grows too large makes its task oscillate (See A5.4.5) |

- **Why inverse frequency works from step 1.** It needs only the positive rates, which are known before training.
- **Where 50.0 comes from.** The 2% training-set rate of any engagement, `P(any engagement) = 1 - P(none)`. At the 5% end of the range the weight would be 1 / 0.05 = 20.0 (See A5.4.5).

<figure class="viz" id="viz-A5-4-4-inverse">
<div class="ctl"><button type="button" id="b234e">Equal weights</button><button type="button" id="b234i">Inverse-frequency weights</button></div>
<div class="ctl"><label for="s234">Engagement positive rate</label><input type="range" id="s234" min="2" max="5" step="1" value="2"><output id="o234"></output></div>
<svg viewBox="0 0 720 236" role="img" aria-label="Positive rows per batch of 128 for each head, the loss weight, and the weighted positives, under equal or inverse-frequency weights"></svg>
<figcaption>Weighted positives count each positive row as many times as its head's loss weight. With equal weights at 2%, engagement has 2.56 of them against 64 for click. Inverse frequency makes the three bars about equal at any engagement rate.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-4-4-inverse'),svg=f.querySelector('svg'),r=f.querySelector('#s234'),o=f.querySelector('#o234'),be=f.querySelector('#b234e'),bi=f.querySelector('#b234i');
let inv=false;const B=128,SC=2.2,X0=330;
const fm=v=>v>=100?v.toFixed(1).replace(/\.0$/,''):String(Math.round(v*100)/100);
const draw=()=>{const re=+r.value/100;o.textContent=r.value+'%';
const H=[{n:'click',p:0.5},{n:'watch>30s',p:0.3},{n:'engagement',p:re}];
H.forEach(h=>{h.k=B*h.p;h.w=inv?Math.round(10/h.p)/10:1;h.c=h.w*h.k});
const tot=H.reduce((a,h)=>a+h.c,0),sh=100*H[2].c/tot;
const head=inv?"Inverse frequency: loss weight = 1 / positive rate.":"Equal weights: every head's loss has weight 1.";
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">${head}</text>
<text x="8" y="46" font-size="15" fill="var(--ink)">Engagement's share of the weighted positives: ${sh.toFixed(1)}%.</text>
<g font-size="13" fill="var(--mute)"><text x="8" y="78">head</text><text x="200" y="78" text-anchor="end">positives</text><text x="300" y="78" text-anchor="end">weight</text><text x="${X0}" y="78">weighted positives = weight x positives</text></g>`;
H.forEach((h,i)=>{const y=96+i*46,w=Math.max(2,h.c*SC);
g+=`<text x="8" y="${y+17}" font-size="14" fill="var(--ink)">${h.n.replace('>','&gt;')}</text>
<text x="200" y="${y+17}" text-anchor="end" font-size="14" fill="var(--ink)">${fm(h.k)}</text>
<text x="300" y="${y+17}" text-anchor="end" font-size="14" fill="var(--ink)">${inv?h.w.toFixed(1):'1'}</text>
<rect x="${X0}" y="${y}" width="${w.toFixed(1)}" height="24" rx="3" fill="${i===2?'var(--c2)':'var(--c1)'}" fill-opacity="${i===2?0.75:0.45}"/>
<text x="${(X0+w+6).toFixed(1)}" y="${y+17}" font-size="14" fill="var(--ink)">${fm(h.c)}</text>`});
svg.innerHTML=g;be.setAttribute('aria-pressed',String(!inv));bi.setAttribute('aria-pressed',String(inv))};
be.addEventListener('click',()=>{inv=false;draw()});bi.addEventListener('click',()=>{inv=true;draw()});r.addEventListener('input',draw);draw()})();
</script>
</figure>
> PITFALL: Writing the loss-weighted rule as weight = 1 / loss. An earlier lesson did. It is backwards: the slowest task would get the smallest weight. The rule is weight = loss. Uncertainty weighting ends at 1 / loss on purpose, for a different reason (See A5.4.6).

**Where the weights act.** The loss weights are part of the training configuration of the weekly retrain. They decide what the model learns. So changing one needs a new training run. The new model then needs new calibrators, one per head, before its outputs can be blended (See A5.5.2).

**Retuning from the per-head losses.** Inverse frequency is the starting point. During training, the team watches each head's loss (See A5.4.5).

| What the per-head losses show | Cause | Action |
|---|---|---|
| one head's loss oscillates, the others are smooth | that head's weight is too high | lower it, for example 100 -> 50 -> 30 |
| every head's loss oscillates | the learning rate is too high | lower the learning rate |
| one head gets worse while the others improve | a conflict between the tasks (See A5.2.5) | switch to loss-weighting, strategy 3 above, where weight = current loss |
| one head's loss stalls | its weight is too low | raise it, for example 30 -> 50 |

**Loss weights are not A/B tested.** A blend weight is a config value on one trained model. So a blend test with four arms needs one model, its three calibrators and four configs (See A5.5.4). A loss weight takes effect only in training. So a loss-weight test with four arms needs four trained models. Each model needs its own three calibrators, 12 in all. Because of that cost, loss weights are set from class balance, and the A/B test tunes the blend.

**One correction for rare positives, not two.** pos_weight is one number passed to a head's BCE loss. It counts every positive row of that head N times (See A2.3.1).

- **Task weight:** multiplies a head's whole loss, positives and negatives. Works between heads.
- **pos_weight:** multiplies only the positive rows inside one head. Works within it.
- **Both fix the same problem, so using both fixes it twice.** The usual pos_weight at 2% is 98 / 2 = 49. With the task weight of 50 on top, one engagement positive counts about 50 x 49 = 2,450 times.

<figure class="viz" id="viz-A5-4-4-twice">
<svg viewBox="0 0 720 262" role="img" aria-label="How many times one engagement positive and one engagement negative count in the total loss under four configurations, on a scale where each grid step is ten times the one before">
<g stroke="var(--line)"><line x1="250" y1="36" x2="250" y2="234"/><line x1="355" y1="36" x2="355" y2="234"/><line x1="460" y1="36" x2="460" y2="234"/><line x1="565" y1="36" x2="565" y2="234"/><line x1="670" y1="36" x2="670" y2="234"/></g>
<rect x="250" y="12" width="14" height="12" fill="var(--c2)" fill-opacity="0.7"/><text x="270" y="23" font-size="13" fill="var(--ink)">one positive counts as</text>
<rect x="470" y="12" width="14" height="12" fill="var(--c1)" fill-opacity="0.5"/><text x="490" y="23" font-size="13" fill="var(--ink)">one negative counts as</text>
<g font-size="14" fill="var(--ink)"><text x="8" y="60">No correction</text><text x="8" y="108">Task weight 50</text><text x="8" y="156">pos_weight 49</text><text x="8" y="204">Both</text></g>
<g font-size="13" fill="var(--mute)"><text x="8" y="76">all weights 1</text><text x="8" y="124">the running example</text><text x="8" y="172">the alternative, task weight 1</text><text x="8" y="220">corrects the imbalance twice</text></g>
<g fill="var(--c2)" fill-opacity="0.7"><rect x="250" y="48" width="3" height="12"/><rect x="250" y="96" width="178.4" height="12"/><rect x="250" y="144" width="177.5" height="12"/><rect x="250" y="192" width="355.9" height="12"/></g>
<g fill="var(--c1)" fill-opacity="0.5"><rect x="250" y="64" width="3" height="12"/><rect x="250" y="112" width="178.4" height="12"/><rect x="250" y="160" width="3" height="12"/><rect x="250" y="208" width="178.4" height="12"/></g>
<g font-size="13" fill="var(--ink)">
<text x="259" y="58">1</text><text x="259" y="74">1</text>
<text x="434.4" y="106">50</text><text x="434.4" y="122">50</text>
<text x="433.5" y="154">49</text><text x="259" y="170">1</text>
<text x="611.9" y="202" font-weight="700" fill="var(--c2)">2,450</text><text x="434.4" y="218">50</text>
</g>
<line x1="250" y1="236" x2="670" y2="236" stroke="var(--mute)"/>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="250" y="252">1</text><text x="355" y="252">10</text><text x="460" y="252">100</text><text x="565" y="252">1,000</text><text x="670" y="252">10,000</text></g>
</svg>
<figcaption>How many times one engagement row counts in the total loss. Each grid step is ten times the one before. A task weight multiplies positives and negatives alike, pos_weight multiplies only positives, and both together count a positive 2,450 times.</figcaption>
</figure>
| Configuration | Task weights | pos_weight |
|---|---|---|
| Running example | 2.0 / 3.3 / 50.0, by inverse frequency | none, in any head |
| Alternative | set by priority only | inside each head |

pos_weight belongs to BCE. The engagement head is a softmax, so in the alternative it uses a per-class weight in its cross-entropy loss instead.

> FIXED: Older notes taught inverse-frequency task weights and pos_weight as two fixes for rare positives, without saying which one to use. Used together, they count an engagement positive about 50 x 49 = 2,450 times instead of about 50. The running example uses the task weights 2.0 / 3.3 / 50.0 with no pos_weight. The alternative puts pos_weight inside each head (See A2.3.1) and keeps task weights that state priority only.

**Loss weights are not serving weights.**

| | Loss weights (training) | Blend weights (serving) |
|---|---|---|
| Values | 2.0 / 3.3 / 50.0 | 0.5 / 0.3 / 0.2 |
| Decide | what the model learns | how the three outputs combine into one score |
| Set by | class balance, then retuned from the losses | business value, then picked by A/B test |
| Changing one | needs a retrain | is a config change |
| Needs first | nothing | calibrated head outputs (See A5.5.2) |

> PITFALL: Using 0.5 / 0.3 / 0.2 as the loss weights too. Earlier versions did. The rare engagement head would get the smallest weight, 0.2 against 0.5 for click, which makes the equal-weights failure worse.

> WEAK: These three are easy to confuse: loss weights, calibration and blend weights. Loss weights (2.0 / 3.3 / 50.0) act in training and decide what the model learns. Calibration is a lookup after each head that maps its raw outputs to observed rates. It changes probability values and produces no weights. Blend weights (0.5 / 0.3 / 0.2) combine the calibrated outputs into one score. They come from business value and are picked by A/B test. The test is to ask what each step outputs: a trained model, corrected probabilities, or one score per video. Nothing computes the blend weights from the calibration.

The figure shows the three steps in the order a prediction passes through them.

<figure class="viz" id="viz-A5-4-4-steps">
<svg viewBox="0 0 720 258" role="img" aria-label="Three separate steps: loss weights in training, calibration after each head, and blend weights at serving, with what each is set from, how it changes, and what it outputs">
<defs><marker id="arr-5-2-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g fill="var(--soft)" stroke="var(--ink)"><rect x="4" y="34" width="226" height="94" rx="8"/><rect x="247" y="34" width="226" height="94" rx="8"/><rect x="490" y="34" width="226" height="94" rx="8"/></g>
<g stroke="var(--mute)" stroke-width="2" marker-end="url(#arr-5-2-3)"><line x1="231" y1="81" x2="245" y2="81"/><line x1="474" y1="81" x2="488" y2="81"/></g>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="14" y="56">1. Loss weights</text><text x="257" y="56">2. Calibration</text><text x="500" y="56">3. Blend weights</text></g>
<g font-size="13" fill="var(--mute)"><text x="14" y="76">in training</text><text x="257" y="76">after each head</text><text x="500" y="76">at serving</text></g>
<g font-size="13" fill="var(--ink)"><text x="14" y="98">2.0 x L_click + 3.3 x L_watch</text><text x="14" y="117">+ 50.0 x L_eng</text><text x="257" y="98">maps raw outputs to real rates</text><text x="257" y="117">click head: 0.50 -&gt; 0.085</text><text x="500" y="98">0.5 x p_click + 0.3 x p_watch</text><text x="500" y="117">+ 0.2 x (1 - p_none)</text></g>
<g font-size="13" fill="var(--ink)"><text x="14" y="154">Set from: 1 / positive rate</text><text x="257" y="154">Fit on: held-out data</text><text x="500" y="154">Set from: business value</text>
<text x="14" y="176">Changed by: a retrain</text><text x="257" y="176">Refit: at every retrain</text><text x="500" y="176">Chosen by: A/B test, config</text>
<text x="14" y="198">Output: a trained model</text><text x="257" y="198">Output: probabilities</text><text x="500" y="198">Output: one score per video</text></g>
<g font-size="13" fill="var(--c2)"><text x="14" y="228">Calibration outputs no weights.</text><text x="14" y="248">The blend weights are chosen from business value and picked by A/B test.</text></g>
</svg>
<figcaption>The three steps act at three different times. Only the first one changes what the model learns. The calibration example is the click head, which outputs about 0.50 where the real click rate is about 0.085 (See A5.5.2).</figcaption>
</figure>
**The rule.** Set loss weights by inverse frequency at the training-set rates: 2.0, 3.3 and 50.0. Correct rare positives once, by these task weights or by pos_weight. Retune from the per-head losses, and retrain after every change. Keep the loss weights separate from the serving blend 0.5 / 0.3 / 0.2, which is chosen and tested on its own (See A5.5.3).

**What goes wrong.** Each broken rule has a number.

- Equal weights: the push toward engagement positives is 25 times weaker than toward click positives.
- The serving blend reused as loss weights: 62.5 times weaker.
- Task weights and pos_weight together: an engagement positive counts about 2,450 times.
- An engagement weight of 100: the engagement loss oscillates while the others stay smooth (See A5.4.5).
- A loss weight tested in four A/B arms: four trained models and 12 calibrators, where a blend test needs one model.

> KEY: Loss weights are one over the training-set positive rate: 2.0, 3.3 and 50.0. They decide what the model learns, act only in training, and need a retrain to change. The serving blend 0.5 / 0.3 / 0.2 is a different set with a different job.

#### Check yourself

1. Using a batch of 128, why do equal weights leave engagement almost unlearned, and what do 2.0 / 3.3 / 50.0 change?
2. A teammate changes the engagement loss weight from 50.0 to 30.0. Walk through every step that must run before users see the effect. What happens to the blend config?
3. A store's purchase head has 1% positives. What is its inverse-frequency weight? If the team also sets the default pos_weight, how many times does one purchase positive count?
4. A job site's ranker has an "applied" head, positive on 40% of training rows, and a "hired" head, positive on 0.5%. What inverse-frequency weights do they get? The team wants to compare three settings of the hired weight in an A/B test this week. What does that cost, compared with a blend test?
5. A teammate keeps the watch weight 3.3 and also sets the watch head's pos_weight to its default, negatives / positives. How many times does one watch positive count? What are the two correct configurations?

<details><summary>Answers</summary>

1. Engagement has 2.56 of 104.96 positives, 2.4%, so the update follows click and watch. With the weights, positives count 128, 126.7 and 128, about equal, and engagement's share rises to about one third.
2. The weight is part of the training configuration, so a new training run is needed. After it, the team refits the three calibrators for the new model, one per head. Then it checks each head's AUC and log loss offline, and tests the new model online before rollout. The blend config does not change: 0.5 / 0.3 / 0.2 stays as it is. The loss weight changed what the model learns, and the blend only combines the model's outputs.
3. 1 / 0.01 = 100. The default pos_weight is 99 / 1 = 99, so one positive counts 100 x 99 = 9,900 times. Pick one of the two.
4. The weights are 1 / 0.40 = 2.5 for "applied" and 1 / 0.005 = 200 for "hired". Three arms with three loss weights need three trained models, each with its own two calibrators: 6 calibrators. A blend test with three arms runs on one trained model with its two calibrators. Only the config differs between its arms.
5. At 30% positives the default pos_weight is 70 / 30 = 2.33. With both, a watch positive counts 3.3 x 2.33 = 7.7 times instead of 3.3. The first correct configuration is the running example: task weights 2.0 / 3.3 / 50.0 and no pos_weight. The second puts pos_weight inside each head and uses task weights that state priority only.

</details>

*Source: core A5.4 (4.4 Task Weighting Strategies; One correction for rare positives, not both; Over-Weighting: the oscillation failure mode; 4.5 Resolving Conflicts and Tuning Weights; 4.7 Never A/B test loss weights); core A5.2 (Training); core A5.5 (Multi-Task Blend Weight Tuning); core A5.5 (Choosing the Blend Weights); core A2.3 (Handling class imbalance inside a task: pos_weight); core A2.1 (Multi-Task Learning: Why Equal Weights Fail; Note on the label rates); qa Q32, Q34, Q36, Q37, Q46, Q49; review R01 #8, R02 #20; weakness 04 (Calibration vs blend weights).*

### A5.4.5 Over-weighting, retuning, and the order to try strategies


**The question.** What does a task weight that is too high look like, how is it different from a learning rate that is too high, and in which order should the strategies be tried?

> EXAMPLE: The engagement weight is raised to 100, twice its inverse-frequency value of 50.
>
> | Epoch | Engagement loss | Click loss |
> |---|---|---|
> | 18 | decreases fast, and the parameters pass the minimum | smooth |
> | 19 | increases, because the next step goes back past the minimum | smooth |
> | 20 | decreases again, and the cycle repeats | smooth |

**Why only engagement oscillates**

- The optimizer moves each parameter by learning rate x gradient (See B1.1.1). So the engagement part of each step is `lr x 100 x dL_eng`, twice its size at weight 50.
- A step that big passes the minimum. The next step points back and passes it again. So the engagement loss goes up and down.
- The click part is `lr x 2.0 x dL_click`, unchanged, so the click loss stays smooth.

<figure class="viz" id="viz-A5-4-5-bowl">
<div class="ctl"><label for="w235">Engagement weight</label><input type="range" id="w235" min="0" max="2" step="1" value="2"><output id="ow235"></output></div>
<div class="ctl"><label for="l235">Learning rate</label><input type="range" id="l235" min="0" max="2" step="1" value="1"><output id="ol235"></output></div>
<svg viewBox="0 0 720 296" role="img" aria-label="Eight update steps on a bowl-shaped loss for the click head and the engagement head, at the chosen learning rate and engagement weight"></svg>
<figcaption>Illustration: each head adjusts one parameter on a bowl-shaped loss, from the same start. Each dot is the parameter after one update, and each update moves it by learning rate x task weight x slope. Weight 100 makes only the engagement head jump across the bottom. A 2x learning rate makes both heads jump.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-4-5-bowl'),svg=f.querySelector('svg'),rl=f.querySelector('#l235'),rw=f.querySelector('#w235'),ol=f.querySelector('#ol235'),ow=f.querySelector('#ow235');
const LR=[0.5,1,2],WT=[30,50,100],CC=0.475,CE=0.019,XM=1.25,N=8;
const kind=g=>g<=-1?2:g<0?1:0;
const word=['smooth: every step moves toward the bottom','oscillates: steps jump across the bottom','unstable: the jumps grow and leave the chart'];
const mk=(id,c)=>`<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${c}"/></marker>`;
const panel=(cx,col,m,title,g)=>{const X=x=>(cx+x*120).toFixed(1),Y=x=>(250-x*x*90).toFixed(1);
let d='';for(let i=0;i<=50;i++){const x=-XM+2*XM*i/50;d+=(i?' L':'M')+X(x)+' '+Y(x)}
let s=`<text x="${cx}" y="84" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${title}</text><path d="${d}" fill="none" stroke="var(--mute)" stroke-width="2"/><line x1="${cx}" y1="252" x2="${cx}" y2="262" stroke="var(--mute)"/>`;
let x=-1;const pts=[[X(x),Y(x)]];
for(let n=0;n<N;n++){const nx=g*x;
if(Math.abs(nx)>XM){const t=(XM*XM-x*x)/(nx*nx-x*x),xc=x+t*(nx-x);s+=`<line x1="${X(x)}" y1="${Y(x)}" x2="${X(xc)}" y2="${Y(XM)}" stroke="${col}" stroke-width="2" marker-end="url(#${m})"/>`;break}
s+=`<line x1="${X(x)}" y1="${Y(x)}" x2="${X(nx)}" y2="${Y(nx)}" stroke="${col}" stroke-width="1.5" stroke-opacity="0.75"/>`;
x=nx;pts.push([X(x),Y(x)]);if(Math.abs(x)<0.015)break}
s+=pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${i?3.5:5.5}" fill="${i?col:'var(--panel)'}" stroke="${col}" stroke-width="2"/>`).join('');
s+=`<text x="${cx-128}" y="180" text-anchor="end" font-size="13" fill="var(--mute)">start</text>`;
s+=`<text x="${cx}" y="286" text-anchor="middle" font-size="14" fill="${kind(g)?col:'var(--ink)'}">${word[kind(g)]}</text>`;
return s};
const draw=()=>{const lr=LR[+rl.value],w=WT[+rw.value];ol.textContent=lr+'x';ow.textContent=String(w);
const gc=1-lr*2*CC,ge=1-lr*w*CE,kc=kind(gc),ke=kind(ge);
const msg=!kc&&!ke?'Neither head oscillates.'+(lr<1?' The lower learning rate also slows the click head.':''):!kc?'Only the engagement head oscillates, so its task weight is too high.':!ke?'Only the click head oscillates.':'Both heads oscillate, so the learning rate is too high.';
svg.innerHTML=`<defs>${mk('m235a','var(--c1)')}${mk('m235b','var(--c2)')}</defs><text x="8" y="22" font-size="15" fill="var(--ink)">${msg}</text><text x="8" y="46" font-size="14" fill="var(--mute)">Learning rate x task weight: click ${lr} x 2.0 = ${(lr*2).toFixed(1)}, engagement ${lr} x ${w} = ${lr*w}.</text>`+panel(180,'var(--c1)','m235a','Click head, weight 2.0',gc)+panel(540,'var(--c2)','m235b','Engagement head, weight '+w,ge)};
rl.addEventListener('input',draw);rw.addEventListener('input',draw);draw()})();
</script>
</figure>

**Telling the two causes apart.** The learning rate scales every task's step. A task weight scales one task's step.

| What oscillates | Cause | Fix |
|---|---|---|
| one task's loss, while the others stay smooth | that task's weight is too high | lower that weight, for example 100 -> 50 -> 30 |
| every task's loss | the learning rate is too high | lower the learning rate |

- With dynamic weights, cap the largest weight instead.
- Lowering the learning rate also stops a one-task oscillation, but it slows every task to fix one.
- The opposite error: a loss that still stalls after a change has a weight too low. Raise it, for example from 30 to 50.

> WEAK: Easy to confuse: a task weight too high and a learning rate too high. Both look like "the loss oscillates". Count the oscillating tasks. In one recorded case the engagement weight was 20.0, only the engagement loss oscillated after epoch 15, and the first diagnosis wrongly blamed the learning rate.

**The order to try strategies.** Loss-weighting can't run at step 0, because there are no loss values yet.

1. **Before training: inverse frequency.** The positive rates are known. Static, easy to script, correct from the first step.
2. **During training: watch each task's loss.** Keep inverse frequency while the losses are stable. Switch to loss-weighting only when one task gets worse while the others improve.
3. **Weekly batch retrain: inverse frequency again.** Simpler, reproducible, and fine when no tasks conflict.

Example: the engagement weight is set at the 5% end, 1 / 0.05 = 20.0, and its loss oscillates. The first fix stays with inverse frequency and lowers it to 10.0. Loss-weighting comes only if engagement is still bad. Escalate only when the simpler strategy fails, because dynamic weighting adds its own failure, the oscillation.

#### Check yourself

1. With the engagement weight at 100, walk through epochs 18 to 20. Why does the click loss stay smooth?
2. A store's purchase loss oscillates while its click loss converges. A teammate proposes halving the learning rate. What do you do instead?

<details><summary>Answers</summary>

1. Each engagement step is lr x 100 x its gradient, twice its size at 50. At 18 the step passes the minimum, at 19 it comes back past it, at 20 it passes again. The click step, lr x 2.0 x its gradient, didn't change, so click stays smooth.
2. Only one task oscillates, so lower the purchase head's weight, for example by half. Halving the learning rate would also slow the click head, which was training fine.

</details>

*Source: core A5.4 (Over-Weighting: the oscillation failure mode; Choosing Between Them; Resolving Conflicts and Tuning Weights); core A5.4 (Decision: fixed inverse-frequency loss weights); qa Q36, Q46, Q49.*

### A5.4.6 Weighting at many heads


**The question.** The recipe so far sets three weights by hand. How does weighting change when a ranker has about a hundred heads instead of three?

Hand-set weights stop working at about a hundred heads. Four tools take over their jobs. Normalization makes the losses comparable, a few tiers set the priority, an automatic method can set per-head detail, and architecture handles conflict. Two cheap checks replace reading the loss curves.

**Why the recipe breaks.** The three-head recipe of A5.4.4 and A5.4.5 breaks for three reasons.

1. **Too many weights.** A hundred weights cannot be set by hand or swept by A/B tests. A loss weight takes effect only in training, so every arm would need its own trained model. A/B tests tune blend weights instead.
2. **Too many curves.** A hundred loss curves cannot be read by eye, so the monitoring of A5.4.5 does not scale.
3. **Too many pairs.** A hundred heads form 100 x 99 / 2 = 4,950 pairs. So about 5,000 pairs of heads might conflict.

> FIXED: Earlier notes answered the weighting question only for three heads: set each weight by hand, then retune it by reading each head's loss curve. That recipe does not work at a hundred heads, for the three reasons above. Loss normalization, weight tiers, automatic methods and architecture take over instead.

**Each job of a weight gets its own tool.** The rest of this topic takes the rows in order.

| Problem | Tool |
|---|---|
| Losses in different units | divide each loss by its own running mean, or use an automatic weighting method |
| Priority between heads | a few weight tiers, set by hand |
| Rare positives inside a head | pos_weight, or inverse-frequency task weights, not both (See A5.4.4) |
| Two heads with gradients in opposite directions | architecture: MMoE, PLE, or gradient surgery |
| Business trade-off | the serving blend, a config change with no retrain |

**Step 1: make the losses comparable.** Heads in different units produce losses of very different size.

> EXAMPLE: Three heads, with the watch head predicting raw seconds with mean squared error (MSE). This system's watch head uses the watch>30s label instead.
>
> | Head | Loss | Value | Share of the total |
> |---|---|---|---|
> | Click | BCE | 0.31 | 0.2% |
> | Watch | MSE on raw seconds | 156 | 99.5% |
> | Engagement | CE | 0.49 | 0.3% |
> | Total | | 156.8 | 100% |

The watch head also gets almost all the gradient, because its gradient per row, 2 x (prediction - target), is in seconds, while a BCE push is at most 1 (See A5.4.2). That share comes from the units alone, and nobody chose it. The cheapest fix is loss normalization by running mean. It takes three steps.

1. The trainer keeps a running mean of each head's loss: its average over the last N batches. Here the running means are 0.30, 150 and 0.50.
2. At each step, the trainer divides each loss by its own running mean. That gives 0.31 / 0.30 = 1.03, 156 / 150 = 1.04 and 0.49 / 0.50 = 0.98.
3. So every head reads about 1, written O(1), and each gets about a third of the total.

Three details make it work.

- **Use a running mean.** Losses shrink during training. A divisor fixed at step 0 stops matching the losses: after a 10x drop, the heads are out of balance again.
- **Treat the running mean as a constant in backpropagation.** Otherwise the gradients also flow through the normalizer.
- **Read the new number correctly.** A normalized loss says whether the head is improving relative to its recent level. It no longer says how big the loss is. So a converged head still reads about 1 and keeps a full share of the gradient.

The figure shows the three cases. The third one fixes the divisors at the start values, and then the watch loss drops 10x.

<figure class="viz" id="viz-A5-4-6-norm">
<div class="ctl"><button type="button" data-s="0" aria-pressed="true">Raw losses</button><button type="button" data-s="1" aria-pressed="false">Divided by running mean</button><button type="button" data-s="2" aria-pressed="false">Fixed divisor, after a 10x drop</button></div>
<svg viewBox="0 0 720 256" role="img" aria-label="Each head's loss and its share of the total loss, raw, divided by its running mean, and divided by a fixed divisor after the watch loss drops tenfold"></svg>
<figcaption>Illustration with the losses 0.31, 156 and 0.49. The bars show each head's share of the total loss. In the third case, the click and engagement losses have not changed.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-4-6-norm'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const H=['Click (BCE)','Watch (MSE, seconds)','Engagement (CE)'],C=['var(--c1)','var(--c2)','var(--c3)'],Y=[72,112,152];
const S=[{L:[0.31,156,0.49],LS:['0.31','156','0.49'],D:null},{L:[0.31,156,0.49],LS:['0.31','156','0.49'],D:[0.30,150,0.50],DS:['0.30','150','0.50']},{L:[0.31,15.6,0.49],LS:['0.31','15.6','0.49'],D:[0.31,156,0.49],DS:['0.31','156','0.49']}];
const tx=(x,y,s,a)=>{a=a||{};return `<text x="${x}" y="${y}" font-size="${a.fs||13}" fill="${a.c||'var(--ink)'}"${a.b?' font-weight="700"':''}${a.m?' text-anchor="'+a.m+'"':''}>${s}</text>`;};
function draw(i){const st=S[i];bs.forEach((b,j)=>b.setAttribute('aria-pressed',j===i?'true':'false'));
const U=st.L.map((l,j)=>st.D?l/st.D[j]:l),tot=U.reduce((a,b)=>a+b,0),sh=U.map(u=>100*u/tot);
let s=tx(8,40,'Head',{c:'var(--mute)',b:1})+tx(190,40,'Loss used in the total',{c:'var(--mute)',b:1})+tx(392,40,'Share',{c:'var(--mute)',b:1,m:'end'});
Y.forEach((y,j)=>{const v=st.D?`${st.LS[j]} / ${st.DS[j]} = ${U[j].toFixed(2)}`:st.LS[j];
s+=tx(8,y,H[j])+tx(190,y,v)+tx(392,y,sh[j].toFixed(1)+'%',{m:'end',b:1});
s+=`<rect x="404" y="${y-15}" width="300" height="22" fill="var(--soft)"/><rect x="404" y="${y-15}" width="${(3*sh[j]).toFixed(1)}" height="22" fill="${C[j]}"/>`;});
s+=tx(190,190,'Total: '+(tot>10?tot.toFixed(1):tot.toFixed(2)),{b:1});
const N=[[`The watch loss is in seconds squared, so it reads 156.`,`So the watch head gets ${sh[1].toFixed(1)}% of the total from its units alone.`],
[`Each loss is divided by its own running mean over recent batches.`,`Every head now reads about 1, and each gets about a third of the total.`],
[`The divisors stayed at the start values while the watch loss dropped from 156 to 15.6.`,`So watch falls to ${sh[1].toFixed(1)}% of the total. A running mean would follow the loss down.`]][i];
s+=tx(8,222,N[0],{c:'var(--mute)'})+tx(8,244,N[1],{c:'var(--mute)'});
svg.innerHTML=s;}
bs.forEach((b,j)=>b.addEventListener('click',()=>draw(j)));draw(0);})();
</script>
</figure>

**Weights still do jobs after normalization.** Before normalization, one weight did several jobs at once.

| Job a weight did | After normalization |
|---|---|
| fix the units | normalization does it |
| express priority | still set by hand |
| hold down auxiliary heads | still set by hand |
| damp a conflict | still set by hand |
| correct rare positives inside a head | a separate tool: pos_weight, or inverse frequency (See A5.4.4) |

A hand-set weight of 0.3 on the watch head used to mix two things. Part of it compensated for the units, and part of it stated intent. Nobody could tell the two parts apart. After normalization, the same 0.3 means one thing: this head matters 30% as much. This 0.3 is an illustration, and it is unrelated to the 0.3 watch weight of the serving blend. Normalization also leaves two problems alone. It does not fix class imbalance inside a head, and it does not fix two heads that pull the shared layers in opposite directions.

**Step 2: set weights by tier.** After normalization, the choice is three or four tier values instead of a hundred weights. Each head gets a tier by its role.

| Tier | Role | Weight |
|---|---|---|
| Primary | feeds the serving score | 1.0 |
| Secondary | business-relevant, but not in the score | 0.3 |
| Auxiliary | exists only to help the shared layers | 0.1 |
| Probation | new, or suspected of conflicting | 0.05 |

The test for the tier is one question: does this head's output reach the user? Typically 5 to 10 heads are primary, and the rest are auxiliary. In this system all three heads feed the serving blend, so all three would be primary. An automatic method can then set per-head detail on top of the tier value. So a person sets the intent, and the method sets the detail. A second option clusters the heads into 5 to 10 groups, by label frequency, label correlation or business meaning. The team then tunes one weight per group.

**Step 3: an automatic method, chosen with care.** Two methods set the weights from the losses, and they read the losses in opposite ways.

*Uncertainty weighting* (Kendall et al., CVPR 2018) learns one number s_i per head.

```
L_total = sum_i [ exp(-s_i) * L_i + s_i ]
```

The weight is exp(-s_i). The `+ s_i` term is a guard: lowering a weight raises it, so the optimizer cannot set every weight to zero. At the optimum, each weight equals 1 / L_i, so every weighted loss ends at 1.

```
click        L = 0.30   ->  weight 3.33
watch        L = 0.50   ->  weight 2.00
engagement   L = 2.00   ->  weight 0.50     # hard to predict, so less weight
```

So uncertainty weighting lowers the weight of a head it cannot predict.

*DWA, Dynamic Weight Average* (Liu et al., CVPR 2019), reads the rate of change instead of the size.

```
r_i = L_i(now) / L_i(before)       # near 1.0: barely improving
w_i = K * softmax(r_i / T)         # K = number of heads
```

The softmax turns the ratios into shares that add up to 1 (See B1.2.1), and K scales the shares so the weights average 1.

```
K = 3, T = 2
click        0.50 -> 0.40   r = 0.80   weight 0.94    # improving fast
watch        0.60 -> 0.57   r = 0.95   weight 1.02    # slow
engagement   0.90 -> 0.89   r = 0.99   weight 1.04    # stuck
```

A large T pushes every weight toward 1, and a small T makes the differences larger. So DWA raises the weight of the heads that make the least progress. The figure applies both methods to the same three heads.

<figure class="viz" id="viz-A5-4-6-auto">
<div class="ctl"><label for="t524">DWA temperature T</label><input type="range" id="t524" min="0" max="5" step="1" value="3"><output id="ot524"></output></div>
<svg viewBox="0 0 720 286" role="img" aria-label="Weights that uncertainty weighting and DWA give to the click, watch and engagement heads, for losses 0.50 to 0.40, 0.60 to 0.57 and 0.90 to 0.89, at the chosen DWA temperature"></svg>
<figcaption>Both rules applied to the heads of the DWA example: losses 0.50 -> 0.40, 0.60 -> 0.57 and 0.90 -> 0.89. Uncertainty weighting gives the largest weight to the smallest loss (click). DWA gives it to the head that improved least (engagement). A small T spreads DWA's weights apart, and a large T brings them all close to 1.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-4-6-auto'),svg=f.querySelector('svg'),r=f.querySelector('#t524'),o=f.querySelector('#ot524');
const TS=[0.25,0.5,1,2,5,10],B4=[0.50,0.60,0.90],NW=[0.40,0.57,0.89],H=['click','watch','engagement'],C=['var(--c1)','var(--c4)','var(--c3)'],BY=236,SC=56;
const tx=(x,y,s,a)=>{a=a||{};return `<text x="${x}" y="${y}" font-size="${a.fs||13}" fill="${a.c||'var(--ink)'}"${a.b?' font-weight="700"':''}${a.m?' text-anchor="'+a.m+'"':''}>${s}</text>`;};
function panel(x0,w,sub){let s='';w.forEach((v,j)=>{const cx=x0+70+j*96,h=v*SC;
s+=`<rect x="${cx-24}" y="${(BY-h).toFixed(1)}" width="48" height="${h.toFixed(1)}" fill="${C[j]}"/>`+tx(cx,(BY-h-6).toFixed(1),v.toFixed(2),{m:'middle',b:1})+tx(cx,BY+18,H[j],{m:'middle'})+tx(cx,BY+38,sub[j],{m:'middle',c:'var(--mute)'});});
s+=`<line x1="${x0+10}" y1="${BY-SC}" x2="${x0+316}" y2="${BY-SC}" stroke="var(--mute)" stroke-dasharray="4 3"/>`+tx(x0+322,BY-SC+4,'1.0',{c:'var(--mute)'});
s+=`<line x1="${x0+10}" y1="${BY}" x2="${x0+330}" y2="${BY}" stroke="var(--ink)"/>`;return s;}
function draw(){const T=TS[+r.value];o.textContent=T;
const uw=NW.map(l=>1/l),rr=NW.map((l,j)=>l/B4[j]),e=rr.map(x=>Math.exp(x/T)),z=e.reduce((a,b)=>a+b,0),dw=e.map(x=>3*x/z);
let s=tx(8,20,'Uncertainty weighting',{b:1,fs:14})+tx(8,40,'settled weight = 1 / L_now',{c:'var(--mute)'});
s+=tx(372,20,`DWA at T = ${T}`,{b:1,fs:14})+tx(372,40,'w = 3 x softmax(r / T), r = L_now / L_before',{c:'var(--mute)'});
s+=`<line x1="360" y1="8" x2="360" y2="280" stroke="var(--line)"/>`;
s+=panel(0,uw,NW.map(l=>'L = '+l.toFixed(2)))+panel(364,dw,rr.map(x=>'r = '+x.toFixed(2)));
svg.innerHTML=s;}
r.addEventListener('input',draw);draw();})();
</script>
</figure>

**The two methods make opposite calls on a stuck head.**

| A head whose labels are mostly noise, so it never improves | Result |
|---|---|
| Uncertainty weighting | the loss stays high, so the weight goes down: correct |
| DWA | the ratio stays near 1.0, so the weight goes up: wrong |

Uncertainty weighting fails on the opposite case. A converged head has a small loss, so 1 / L keeps its weight high. DWA cannot tell a head that is stuck because the task is hard from one that is stuck because nothing is left to learn. At a hundred heads, some heads almost certainly have labels that are mostly noise. That favors uncertainty weighting.

Two more methods act on the gradients. GradNorm (Chen et al., ICML 2018) balances how fast the heads train, using each head's gradient norm at the shared layer. A gradient norm is the size of the gradient. PCGrad (Yu et al., 2020) removes the part of one head's gradient that conflicts with another head's gradient. Both need each head's gradient at the shared layer, so both are expensive at 100 heads. The costs compare as follows.

| Method | Extra cost at 100 heads |
|---|---|
| DWA | two stored loss values per head; no extra parameters and no extra backward passes, so the cheapest |
| Uncertainty weighting | 100 learned numbers |
| GradNorm | per-head gradient norms at the shared layer |
| PCGrad | per-head gradients, plus about 10,000 pairwise comparisons |

Random loss weighting (Lin et al., 2021) draws the weights at random at each step, and it is a strong baseline. So benchmark any method against it before trusting a gain. Note also the direction of uncertainty weighting. The loss-weighting strategy of A5.4.4 sets weight = loss. Uncertainty weighting sets weight = 1 / loss, the opposite direction, with a learned guard (See A5.4.4).

**Step 4: use architecture for conflict.** A weight only decides which task's gradient is the larger part of each update to the shared layers. So a weight can fix a difference in scale, and it cannot fix a conflict. Routing sends conflicting tasks to different parameters, so they no longer update the same ones.

- **MMoE** (Ma et al., KDD 2018) has several expert networks and one gate per task. A gate is a small layer that sets how much its task reads from each expert. Conflicting tasks are routed to different experts, so they stop updating the same parameters.
- **PLE** (Tang et al., RecSys 2020) separates shared experts from task-specific experts. It was built because MMoE still shows a seesaw with many tasks: one task improves while another gets worse.
- **PCGrad** is the gradient method above.

**Detecting negative transfer without reading curves.** Two checks replace the hundred curves.

1. Train a single-task baseline for each head once. Then flag any head whose multi-task AUC is below its own single-task baseline.
2. A cheaper proxy is the cosine similarity between two heads' gradients at the shared layer (See A5.2.5). A negative value means the two heads pull the shared layer in opposite directions.

The business trade-off between the heads stays in the serving blend. It is configuration and needs no retrain (See A5.5.3).

**The rule.** At about a hundred heads, give each job of the old weight its own tool. Normalize each loss by its running mean, and set priority by tier. Trust an automatic method only after it beats random weights. Use architecture for conflicts, because a weight fixes scale and does not fix conflict.

**What goes wrong.** Each skipped step has a visible failure.

- Raw losses in mixed units: one MSE head in seconds takes 99.5% of the total.
- A divisor fixed at step 0: after the watch loss drops 10x, watch falls to 4.8% of the total in the figure's illustration.
- DWA on a head with noise labels: the head that can never improve gets the largest weight.
- An automatic method that does not beat random loss weighting: its gain is not shown.
- Raising one weight to settle a conflict: one task gains at the other's cost, and the conflict stays.

> KEY: At a hundred heads, normalization fixes the units, tiers set priority, an automatic method can set per-head detail, and architecture handles conflict. Two checks replace the curves: a single-task baseline per head, and the gradient cosine between heads.

#### Check yourself

1. Walk through loss normalization for the losses 0.31, 156 and 0.49, with running means 0.30, 150 and 0.50. Why must the divisor be a running mean, and why is it held constant in backpropagation?
2. Why does the three-task recipe break at a hundred heads? Count the pairs, and say why loss weights can't be tuned by A/B test.
3. A store's ranker has 60 heads. One head predicts a label that turns out to be mostly noise. The team uses DWA. What happens to that head's weight? What would uncertainty weighting do instead?
4. In a 60-head ranker, two heads' gradients have a negative cosine. A teammate proposes raising one weight. What does that change, and what removes the conflict?
5. After normalization, a teammate removes all weights, because "every head now reads about 1". What jobs did the weights still do, and what should replace them?

<details><summary>Answers</summary>

1. The trainer divides each loss by its own running mean. That gives 0.31 / 0.30 = 1.03, 156 / 150 = 1.04 and 0.49 / 0.50 = 0.98. Before, the watch head was 99.5% of the total. Now each head is about a third. The divisor must follow the loss, because losses shrink during training. A divisor fixed at step 0 stops matching the losses after a 10x drop, and the heads are out of balance again. The running mean is held constant in backpropagation, so no gradient flows through the normalizer.
2. Too many weights to set by hand; each A/B arm would need its own trained model, since a loss weight acts only in training; too many curves to read; and 4,950 pairs that might conflict.
3. The noise head never improves, so its ratio L_now / L_before stays near 1.0. DWA gives the largest weights to the heads with the highest ratios, so it raises this head's weight. That is wrong, because the head has nothing to learn. Uncertainty weighting sets the weight to about 1 / L. The noise head's loss stays high, so its weight goes down, which is correct.
4. It only makes that head's gradient the bigger part of each update, so one task gains at the other's cost and the conflict stays. An architecture such as MMoE removes it, because the heads can use different experts.
5. The weights still expressed priority, held down auxiliary heads and damped conflicts. Normalization only fixed the units. A few tiers replace the individual weights: primary 1.0 for the heads that feed the serving score, secondary 0.3, auxiliary 0.1 and probation 0.05. Conflicts between heads need architecture, such as MMoE or PLE.

</details>

*Source: core A5.4 (4.7 Multi-Task Weighting at Scale (Many Heads); Loss normalization by running mean; Weight tiers; Automatic weighting methods; Conflict: architecture, not weights); review R02 #16, #17, #18.*

### A5.4.7 Temperature does not balance tasks


**The question.** A lower temperature makes a softmax sharper. Can it fix the imbalance between engagement and click?

No. Temperature works inside one task, and the imbalance is between tasks. Also, the ranking heads have no temperature to turn.

> EXAMPLE: The two knobs side by side.
>
> | | Temperature | Task weight |
> |---|---|---|
> | Scope | within one task | between tasks |
> | What it controls | how sharp that task's softmax is | how much that task's gradient adds to the total |
> | What it fixes | a softmax too flat to separate the positive from close negatives | one task dominating the others |
> | Where it exists in this system | the InfoNCE softmax of retrieval | the multi-task loss of ranking |

<figure class="viz" id="viz-A5-4-7-levels">
<svg viewBox="0 0 720 244" role="img" aria-label="Temperature divides the scores inside the single softmax of retrieval; task weights multiply the three ranking head losses before they are added">
<defs><marker id="arr-2-3-7" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<line x1="318" y1="6" x2="318" y2="238" stroke="var(--line)"/>
<g font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle"><text x="154" y="18">Retrieval: one task</text><text x="520" y="18">Ranking: three tasks</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="154" y="36">InfoNCE: one softmax per training row</text><text x="520" y="36">no head has a temperature</text></g>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="24" y="48" width="260" height="28" rx="6"/><rect x="24" y="140" width="260" height="28" rx="6"/><rect x="24" y="186" width="260" height="28" rx="6"/>
<rect x="334" y="48" width="118" height="42" rx="6"/><rect x="460" y="48" width="118" height="42" rx="6"/><rect x="586" y="48" width="118" height="42" rx="6"/>
<rect x="400" y="176" width="240" height="28" rx="6"/>
</g>
<g fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"><rect x="24" y="94" width="260" height="28" rx="6"/><rect x="358" y="110" width="70" height="28" rx="6"/><rect x="484" y="110" width="70" height="28" rx="6"/><rect x="610" y="110" width="70" height="28" rx="6"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="154" y="67">scores: 1 positive, the negatives</text><text x="154" y="113">divide every score by T</text><text x="154" y="159">softmax -&gt; P(positive)</text><text x="154" y="205">loss = -log P(positive)</text>
<text x="393" y="65">click head</text><text x="519" y="65">watch head</text><text x="645" y="65">engagement head</text>
<text x="393" y="129">x 2.0</text><text x="519" y="129">x 3.3</text><text x="645" y="129">x 50.0</text>
<text x="520" y="195">total loss: add the three</text>
</g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="393" y="82">sigmoid + BCE</text><text x="519" y="82">sigmoid + BCE</text><text x="645" y="82">softmax + CE</text></g>
<g font-size="13" fill="var(--c2)" text-anchor="middle"><text x="154" y="234">T acts inside one task</text><text x="520" y="230">task weights act between the tasks</text></g>
<g stroke="var(--mute)" stroke-width="1.5" fill="none" marker-end="url(#arr-2-3-7)">
<path d="M154 76 V92"/><path d="M154 122 V138"/><path d="M154 168 V184"/>
<path d="M393 90 V108"/><path d="M519 90 V108"/><path d="M645 90 V108"/>
<path d="M393 138 L470 174"/><path d="M519 138 V174"/><path d="M645 138 L570 174"/>
</g>
</svg>
<figcaption>Where each knob acts. Temperature divides the scores inside one task's softmax, and only retrieval has it. Task weights multiply whole head losses before the three are added.</figcaption>
</figure>

**Follow the tempting fix**

1. **Where temperature lives.** InfoNCE divides each similarity by T before one softmax (See A4.4.5). Lowering T from 1.0 to 0.07 raised the positive's share from 35% to 54%. That softmax belongs to one task.
2. **The ranking heads have none.** Click and watch use a sigmoid with BCE. The engagement head's softmax takes its four scores straight from a dense layer, with no temperature parameter.
3. **Even a knob inside the task wouldn't help.** Suppose something doubled the engagement gradient. With equal weights, its push toward positives grows from 1.28 to 2.56, against 32 for click (See A5.2.4). Click is still 12.5 times stronger.
4. **The task weight does fix it.** 2.0 x 32 = 64 for click and 50.0 x 1.28 = 64 for engagement. Now they are equal.

Reaching for the wrong knob wastes a tuning cycle: a new model is trained, and the problem is still there.

> WEAK: Easy to confuse: temperature and task weight. Both change a gradient's size. Temperature changes how the scores inside one softmax compare. A task weight changes how much one task's loss counts against the others. Ask: at which level is the problem? A softmax that can't separate a positive from its negatives -> temperature. A loss that barely moves while another task improves -> task weights.

#### Check yourself

1. Using the pushes 32 and 1.28, why can't a lower temperature give engagement a bigger share of the update?
2. Name the knob. (a) A retrieval softmax gives the clicked video only 35%, because its score is barely above the negatives'. (b) A store's purchase loss barely moves while its click loss improves.

<details><summary>Answers</summary>

1. The total adds each task as weight x gradient. Even doubling engagement's gradient inside the task gives 2.56 against 32, still 12.5 times weaker. Only the weights between tasks change the ratio: 2.0 and 50.0 make both 64.
2. (a) Temperature: the problem is inside one softmax. (b) Task weights: the problem is between two tasks.

</details>

*Source: core A5.4 (Temperature Does NOT Balance Tasks); core A4.4 (Temperature Parameter); qa Q35.*

### A5.4.8 The ranker's training settings


**The question.** Which training settings does the ranker use, and why each one? Which optimizer turns the gradients into weight updates, how does the learning rate change during the run, and how is the model's capacity tuned?

Each setting answers one problem of this model. The dense layers use AdamW, because it gives each weight its own step size and applies weight decay evenly. The embedding tables use row-wise Adagrad with no weight decay, because their rare rows must not shrink between updates. The learning rate warms up and then decays along a cosine over one pass of the training window. And the gap between the training and validation losses decides whether to add capacity or regularization.

> EXAMPLE: The ranker's baseline settings.
>
> | Setting | Value | Why |
> |---|---|---|
> | Optimizer, dense layers (cross path, deep path, heads) | AdamW, lr 0.001, betas 0.9 / 0.999, weight_decay 0.001 | per-weight step size; decay outside the division |
> | Optimizer, embedding tables | row-wise Adagrad, no weight decay | a row absent from the batch neither moves nor shrinks |
> | Batch size | 256 rows | the batch of A5.4.1 |
> | Schedule | linear warm-up over the first steps, then cosine decay to 0.00001 over one pass | stable start, small steps at the end |
> | Passes over the training window | usually 1 | ID embeddings overfit from the second pass |
> | Deep path | 300 -> 1024 -> 512 -> 256 -> 128, ReLU, dropout | the capacity baseline that the tuning recipe starts from |

**Part 1: the optimizer.** Both optimizers appeared in B1 (See B1.5.2). Here they are in the form that the ranker's training loop uses.

```
SGD with momentum
  velocity = 0.9 x velocity + lr x gradient
  W        = W - velocity

AdamW
  m     = 0.9 x m + 0.1 x gradient            # running mean of the gradient
  v     = 0.999 x v + 0.001 x gradient^2      # running mean of the squared gradient
  m_hat = m / (1 - 0.9^t)                     # bias correction, t = step number
  v_hat = v / (1 - 0.999^t)
  W     = W - lr x m_hat / (sqrt(v_hat) + eps) - lr x weight_decay x W
```

> NOTE: B1 writes momentum as velocity = 0.9 x velocity + gradient and W = W - lr x velocity. While lr is constant, the two forms give the same updates. Under a schedule they differ: the form above applies each step's lr as that step's gradient enters the velocity.

SGD with momentum uses one learning rate for every weight. Adam divides each weight's step by sqrt(v_hat), the size of that weight's recent gradients. So every weight gets its own step size (See B1.5.2). AdamW is Adam with one change: it applies weight decay outside that division.

**What the "W" changes.** Weight decay shrinks every weight a little toward 0 at each step. Under SGD it has the same effect as L2 regularization, which adds lambda x sum(w^2) to the loss (See B1.4.3). Plain Adam with L2 adds the L2 gradient, 2 x lambda x W, to the data gradient, and then divides the sum by sqrt(v_hat). AdamW subtracts lr x weight_decay x W after the division instead.

> EXAMPLE: Two weights, both equal to 1.0. Weight A gets gradients of size about 1, so its sqrt(v_hat) is about 1. Weight B gets gradients of size about 0.01, so its sqrt(v_hat) is about 0.01. L2 uses lambda = 0.001, so the L2 gradient is 2 x 0.001 x 1.0 = 0.002 for each. AdamW uses weight_decay = 0.002, which gives the same shrink under plain SGD.
>
> | | Weight A, gradients of size 1 | Weight B, gradients of size 0.01 |
> |---|---|---|
> | Step from the data gradient, Adam | about 1 lr | about 1 lr |
> | Decay step, Adam + L2: 0.002 / sqrt(v_hat) | 0.002 lr | 0.2 lr |
> | Decay step, AdamW: weight_decay x W | 0.002 lr | 0.002 lr |

Read the table in three steps.

1. Adam gives both weights a data step of about 1 lr, because it divides each gradient by its own size (See B1.5.2).
2. Under Adam + L2, the decay is divided by sqrt(v_hat) too. A's decay step is 0.002 lr, which is 0.2% of its data step. B's decay step is 0.2 lr, which is 20% of its data step. So B is shrunk 100 times harder than A.
3. Under AdamW, the decay comes after the division. Both weights shrink by lr x 0.002 x 1.0 = 0.002 lr, so the decay is even.

Frequently updated weights behave like A, and rarely updated weights behave like B. So with plain Adam + L2, the most active weights get almost no regularization and can grow very large. Meanwhile the rare ones shrink toward 0. AdamW removes this difference.

<figure class="viz" id="viz-A5-4-8-decay">
<div class="ctl"><button type="button" id="b546a">Adam + L2</button><button type="button" id="b546w">AdamW</button></div>
<svg viewBox="0 0 700 290" role="img" aria-label="Step from the data gradient and step from the weight decay for two weights, under Adam with L2 and under AdamW, on a logarithmic scale"></svg>
<figcaption>Two weights equal to 1.0, on a logarithmic scale. Adam + L2 divides the decay by sqrt(v_hat), so weight B is shrunk 100 times harder than weight A, while AdamW gives both the same 0.002 lr decay.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-4-8-decay'),svg=f.querySelector('svg'),ba=f.querySelector('#b546a'),bw=f.querySelector('#b546w');
let mode='l2';const L2G=2*0.001*1.0,WD=0.002,X0=220,W=440;
const px=v=>X0+(Math.log10(v)+3)*W/3;
const R=[{n:'Weight A',d:'gradients of size about 1',s:1},{n:'Weight B',d:'gradients of size about 0.01',s:0.01}];
const fm=v=>String(+v.toPrecision(3));
const draw=()=>{ba.setAttribute('aria-pressed',String(mode==='l2'));bw.setAttribute('aria-pressed',String(mode==='w'));
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">${mode==='l2'?'Adam + L2: the L2 gradient 2 x 0.001 x 1.0 = 0.002 is divided by sqrt(v_hat).':'AdamW, weight_decay 0.002: the decay lr x 0.002 x W comes after the division.'}</text>`;
R.forEach((q,i)=>{const y0=48+i*90,dec=mode==='l2'?L2G/q.s:WD*1.0;
g+=`<text x="8" y="${y0+18}" font-size="14" font-weight="700" fill="var(--ink)">${q.n}</text><text x="8" y="${y0+38}" font-size="13" fill="var(--mute)">${q.d}</text><text x="8" y="${y0+56}" font-size="13" fill="var(--mute)">sqrt(v_hat) = ${q.s}</text>
<rect x="${X0}" y="${y0+4}" width="${(px(1)-X0).toFixed(1)}" height="24" fill="var(--c1)" fill-opacity="0.5"/><text x="${X0+6}" y="${y0+21}" font-size="13" fill="var(--ink)">data step: about 1 lr</text>
<rect x="${X0}" y="${y0+34}" width="${(px(dec)-X0).toFixed(1)}" height="24" fill="var(--c2)" fill-opacity="0.75"/><text x="${(px(dec)+6).toFixed(1)}" y="${y0+51}" font-size="13" fill="var(--ink)">decay step: ${fm(dec)} lr</text>`});
g+=`<line x1="${X0}" y1="226" x2="${X0+W}" y2="226" stroke="var(--mute)"/>`;
[0.001,0.01,0.1,1].forEach(t=>{const x=px(t).toFixed(1);g+=`<line x1="${x}" y1="226" x2="${x}" y2="232" stroke="var(--mute)"/><text x="${x}" y="248" text-anchor="middle" font-size="13" fill="var(--mute)">${t} lr</text>`});
g+=`<text x="8" y="248" font-size="13" fill="var(--mute)">log scale</text>
<text x="8" y="278" font-size="14" fill="var(--c2)">${mode==='l2'?'Weight B is shrunk 100 times harder than weight A.':'Both weights are shrunk by the same 0.002 lr.'}</text>`;
svg.innerHTML=g};
ba.addEventListener('click',()=>{mode='l2';draw()});bw.addEventListener('click',()=>{mode='w';draw()});draw()})();
</script>
</figure>
**AdamW against SGD with momentum.** The table compares them on six points.

| | SGD with momentum | AdamW |
|---|---|---|
| Step size | one learning rate for all weights | per weight, divided by its own recent gradient size |
| Rare ID embedding rows | learn slowly at a rate tuned for frequent rows | a rare row gets a full-size step when it does get a gradient; but dense AdamW also decays every row at every step and moves absent rows on stale momentum |
| Mixed gradient sizes: embeddings, deep layers, heads | needs tuning per part | handled per weight |
| Tuning | learning rate and schedule searched carefully | defaults usually work: lr 0.001, betas 0.9 / 0.999 |
| Regularization | L2 and weight decay are the same, and even | decay outside the division, so even |
| Extra memory | 1 value per weight | 2 values per weight |

The betas are the two averaging factors, 0.9 for m and 0.999 for v. A recommender's embedding tables are full of rarely updated rows. A rare creator's embedding row gets a gradient about once every 1,000 batches. Under SGD, the one learning rate is tuned for rows that get a gradient in almost every batch. So the rare row takes a few small steps and learns slowly. AdamW divides each row's step by that row's own recent gradient size, so the rare row gets a full-size step when its gradient comes.

**Why the tables do not use AdamW.** Dense AdamW has two costs on an embedding table.

1. **It shrinks rows that are not in the batch.** AdamW multiplies every weight by (1 - lr x weight_decay) at every step, gradient or not. At this ranker's 0.001, an unseen row falls to e^-0.1 = 0.90 of its size after 100,000 steps. At the PyTorch default of 0.01 it falls to 0.37.
2. **It moves rows that are not in the batch.** An absent row has gradient 0, but its m from earlier batches is not 0. So the row keeps moving on stale momentum.

The rarest IDs are absent most often, so they suffer most. So the ranker splits its optimizers (See B1.5.4). AdamW, with lr 0.001 and weight_decay 0.001, updates the dense layers: the cross path, the deep path and the heads. Row-wise Adagrad with no weight decay updates the embedding tables. Adagrad gives each row a step from its own gradient history. A row absent from the batch has gradient 0, so under Adagrad it neither moves nor shrinks. A sparse (lazy) Adam that updates only the rows in the batch, or AdamW with the tables excluded from weight decay, would have the same effect.

**The cost is memory.** AdamW stores two extra numbers per weight, m and v. SGD with momentum stores one, the velocity. So a 128 GB embedding table would need about 256 GB of optimizer state under AdamW, against about 128 GB under SGD with momentum. Row-wise Adagrad keeps one value per row: 2 GB for that table's 500M rows.

> FIXED: Older notes said the ranker trains with AdamW everywhere, and that rare embedding rows "keep up" under AdamW. Dense AdamW decays every row at every step and moves absent rows on stale momentum, so rare rows shrink and drift. The ranker uses AdamW for the dense layers and row-wise Adagrad with no weight decay for the embedding tables.

**Part 2: the learning-rate schedule.** No constant learning rate suits both ends of training.

> EXAMPLE: Two constant learning rates for the ranker, and where each one fails.
>
> | Constant rate | At the start, from random weights | Late, near good weights |
> |---|---|---|
> | High: 0.001 for the whole run | the large, inconsistent early gradients make training unstable | the steps overshoot good values |
> | Low: 0.00001 for the whole run | stable, but progress is slow | converges slowly and can get stuck |

A rate high enough for fast progress is unstable at the start and too large at the end. A rate low enough to be safe makes slow progress throughout. A schedule is a rule that changes the learning rate during training (See B1.6.1).

**The ranker's schedule is set in steps over one pass.** The ranker retrains weekly on logged impressions, and it makes one pass over its training window (See A8.5.1). As an illustration, one week of downsampled impressions is 200M impressions a day x 8.5% clicked x 2 rows per click. That is 34M rows a day and 238M a week. One pass at batch 256 is then about 930,000 steps. The scheduler sets the learning rate in two phases.

1. **Warm-up, over the first steps** (illustrative: 1,000). The scheduler raises lr linearly from 0 to lr_max = 0.001. At step 500 it is 0.0005. So the first steps stay small while the gradients from random weights are large and inconsistent.
2. **Cosine decay, over the rest of the pass.** The scheduler lowers lr along a cosine curve from 0.001 to lr_min = 0.00001. The rate decreases slowly at first, fastest in the middle, and slowly again at the end. At the middle of the decay, about step 465,000, it is 0.000505.

```
steps 0-1,000         lr = 0.001 x t / 1,000
steps 1,000-N         lr = 0.00001 + 0.5 x (0.001 - 0.00001) x (1 + cos(pi x (t - 1,000) / (N - 1,000)))
                      # N = steps in one pass, about 930,000
```

| Step | 0 | 500 | 1,000 | about 465,000 | about 930,000 |
|---|---|---|---|---|---|
| Learning rate | 0 | 0.0005 | 0.001 | 0.000505 | 0.00001 |

B1 draws the shape of a warm-up and cosine schedule (See B1.6.2).

**One pass is a tuned constant.** Models with large ID embedding tables tend to overfit from the second pass on, because each row sees the same few examples again. This is called the one-epoch phenomenon (Zhang et al. 2022). So the team measures validation loss after each pass. A rise after pass 1 settles the number of passes at 1.

> FIXED: Older notes gave the schedule in epochs: warm-up over epochs 0 to 10, cosine decay to epoch 100, then a constant rate. That schedule does not fit a weekly retrain from logs, which makes one pass. A hundred passes over the same window would also overfit the ID embeddings.

**When the batch size changes.** A bigger batch gives fewer steps of about the same length, so the learning rate must rise with it (See B1.6.2). For AdamW, raise it by sqrt(k) or less, where k is the factor by which the batch grew. Going from 256 to 1,024 is k = 4, so lr rises to at most 0.002. Keep the warm-up, because the higher rate multiplies the large early gradients.

**Part 3: regularization and capacity.** Capacity is how much a model can fit. Here the layer widths and the number of layers set it. A model overfits when it memorizes its training data, noise included. A model underfits when it has not yet learned the patterns in its training data (See B1.4.1).

> EXAMPLE: Two training runs of the ranker. The numbers are an illustration.
>
> | Run | Training loss | Validation loss | Reading |
> |---|---|---|---|
> | A | 0.20 | 0.45 | training loss far below validation loss: overfitting |
> | B | 0.44 | 0.45 | both high and close together: underfitting |

**The tuning recipe, step by step.**

1. The team trains the baseline: the deep path 300 -> 1024 -> 512 -> 256 -> 128 with ReLU, and AdamW weight decay 0.001.
2. It compares the two losses. Training loss far below validation loss means overfitting, as in run A. Both losses high means underfitting, as in run B.
3. Against overfitting, it regularizes more and removes capacity, in this order. It raises the weight decay to 0.01-0.05, adds dropout at 0.2 if the run trains without it, and narrows the first layer from 1024 to 512.
4. Against underfitting, it adds capacity and regularizes less. It widens the first layer from 1024 to 2048, adds a layer at the end (... -> 128 -> 64), and lowers the weight decay.

The capacity moves change the parameter count of the deep path. A layer from width a to width b has a x b weights and b biases.

| Configuration | Deep path | Weights and biases | Numbers the heads read |
|---|---|---|---|
| Baseline | 300 -> 1024 -> 512 -> 256 -> 128 | 997,248 | 300 + 128 = 428 |
| Overfitting: narrow | 300 -> 512 -> 512 -> 256 -> 128 | 580,992 | 428 |
| Underfitting: widen | 300 -> 2048 -> 512 -> 256 -> 128 | 1,829,760 | 428 |
| Underfitting: add a layer | 300 -> 1024 -> 512 -> 256 -> 128 -> 64 | 1,005,504 | 300 + 64 = 364 |

The baseline has 307,200 + 524,288 + 131,072 + 32,768 = 995,328 weights and 1,024 + 512 + 256 + 128 = 1,920 biases. That is 997,248 parameters, about 1.0M (See A5.3.7).

<figure class="viz" id="viz-A5-4-8-capacity">
<div class="ctl"><button type="button" id="b548a">Baseline</button><button type="button" id="b548b">Overfitting: narrow</button><button type="button" id="b548c">Underfitting: widen</button><button type="button" id="b548d">Underfitting: add a layer</button></div>
<svg viewBox="0 0 700 292" role="img" aria-label="Layer widths of the deep path and the parameters of each layer, for the baseline and three moves of the tuning recipe"></svg>
<figcaption>The deep path's layer widths under each move of the tuning recipe. Below each layer is its parameter count: the weights from the layer before it plus one bias per unit.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-4-8-capacity'),svg=f.querySelector('svg'),bs=[...f.querySelectorAll('button')];
const C=[{n:'Baseline',d:[300,1024,512,256,128]},{n:'Overfitting: narrow the first layer, 1024 -> 512',d:[300,512,512,256,128]},{n:'Underfitting: widen the first layer, 1024 -> 2048',d:[300,2048,512,256,128]},{n:'Underfitting: add a layer, 128 -> 64',d:[300,1024,512,256,128,64]}];
const cnt=d=>d.reduce((a,v,i)=>i?a+d[i-1]*v+v:0,0),B0=cnt(C[0].d),nf=v=>v.toLocaleString('en-US');let k=0;
const draw=()=>{bs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
const d=C[k].d,tot=cnt(d),last=d[d.length-1],YB=240,SC=150/2048,X0=40,DX=110;
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">${C[k].n}.</text>
<text x="8" y="44" font-size="15" fill="var(--ink)">Deep path parameters: ${nf(tot)}, which is ${(tot/B0).toFixed(2)} times the baseline.</text>
<text x="8" y="66" font-size="15" fill="var(--ink)">The heads read 300 + ${last} = ${300+last} numbers per row.</text>`;
d.forEach((v,i)=>{const h=Math.max(3,v*SC),x=X0+i*DX;
g+=`<rect x="${x}" y="${(YB-h).toFixed(1)}" width="44" height="${h.toFixed(1)}" fill="${i?'var(--c4)':'var(--soft)'}" fill-opacity="${i?0.6:1}" stroke="var(--line)"/><text x="${x+22}" y="${YB+18}" text-anchor="middle" font-size="14" fill="var(--ink)">${v}</text>`;
if(i)g+=`<text x="${x+22}" y="${YB+40}" text-anchor="middle" font-size="13" fill="var(--mute)">${nf(d[i-1]*v+v)}</text>`});
g+=`<text x="${X0+22}" y="${YB+40}" text-anchor="middle" font-size="13" fill="var(--mute)">input</text>`;
svg.innerHTML=g};
bs.forEach((b,i)=>b.addEventListener('click',()=>{k=i;draw()}));draw()})();
</script>
</figure>
**Weight decay, dropout and early stopping work together.** They act at three different places, so each does a job the others cannot (See B1.4.4).

- Weight decay shrinks every weight toward 0 at each step, so large weights cost more. The ranker applies it through AdamW at 0.001 on the dense layers, inside the optimizer step and not as a term of the loss (See A5.4.2).
- Dropout sets a random 20-30% of a layer's units to 0 at each training step. Ranking models typically use p = 0.3. So no unit can rely on a particular other unit. This prevents co-adaptation, where units only work in fixed combinations.
- Early stopping keeps the checkpoint with the best validation loss.

So the model keeps all three. When the combination regularizes too strongly, reduce the strength of each instead of removing one. Removing one also removes the job that only it does.

> FIXED: Older notes added L2 to the loss as lambda x sum(W^2), with lambda = 0.001, while the optimizer was AdamW. Under Adam an L2 term in the loss is divided by each weight's gradient history, the uneven form that AdamW exists to avoid. Regularization is AdamW's weight decay, applied in the optimizer step, so the tuning recipe raises or lowers the weight decay.

**The rule.** Train the dense layers with AdamW at its defaults, lr 0.001 and betas 0.9 / 0.999, with weight_decay 0.001. Train the embedding tables with row-wise Adagrad and no weight decay. Warm up, then decay along a cosine to 0.00001 over one pass, and change the learning rate whenever the batch size changes. Read the gap between the training and validation losses. A large gap means overfitting: regularize more, and then narrow. Both losses high means underfitting: widen or deepen, and regularize less. Keep weight decay, dropout and early stopping together, and weaken each one rather than removing one.

**What goes wrong.**

- Plain Adam with L2 regularizes unevenly. A weight with gradients of size 0.01 is shrunk 100 times harder than a weight with gradients of size 1.
- Dense AdamW on the embedding tables shrinks unseen rows: to 0.90 of their size after 100,000 steps at weight_decay 0.001, and to 0.37 at 0.01.
- SGD with momentum at one learning rate leaves rare rows learning slowly. It also needs a careful search over the learning rate and the schedule.
- AdamW's memory is easy to forget. A 128 GB table would need about 256 GB of optimizer state on top of its weights.
- Without warm-up, the full rate meets the large early gradients, and training is unstable from the start. With a scaled-up rate, the loss can spike or become NaN in the first few hundred steps (See B1.6.2).
- Without decay, a rate of 0.001 late in training overshoots, and the loss oscillates instead of settling. A constant low rate is stable but slow, and it can get stuck.
- A bigger batch at an unchanged rate moves the weights less far per pass. So the model learns less from the same data.
- Drift is read as overfitting. Concept drift is a change in the data over time, and it gives the same curves: training loss decreases while validation loss rises. Stronger regularization does not fix drift. So also score a held-out slice from the training period. An overfit model is bad on both slices: train 0.20, same period 0.45, later 0.47. A drifting model is fine on the same period and bad later: 0.30, 0.31 and 0.45 (See A2.5.4).
- A production drop is treated as a capacity problem. If validation looked fine in training and only production dropped, the pattern points at serving: distribution shift, training-serving skew or a stale feature pipeline (See A5.6.1).
- The cost of widening is not counted. The 2048 version has 1.83 times the baseline's parameters. The deep path already takes about 45 ms of the 50 ms forward pass, against about 2 ms for the cross path (See A8.2.3).

> PITFALL: Adding L2 to the loss and training with plain Adam, on the belief that this equals AdamW. The two are the same under SGD. Under Adam the L2 gradient is divided by sqrt(v_hat), so the decay becomes uneven.

> KEY: AdamW (lr 0.001, weight_decay 0.001) trains the dense layers, and row-wise Adagrad with no weight decay trains the embedding tables. The learning rate warms up and decays along a cosine to 0.00001 over one pass. Training loss far below validation loss means overfitting: raise weight decay to 0.01-0.05, add dropout, and narrow 1024 -> 512. Both losses high means underfitting: widen 1024 -> 2048, add a layer, and lower the weight decay.

**Same pattern elsewhere.** A language model's embedding table has the same mix as the ranker's ID tables. A frequent word's row gets a gradient at every step, and a rare word's row only now and then (See B1.5.2). An online store's product table has it too. In general, a model with large ID embedding tables needs a per-weight step size, and its decay must not shrink the rows that are absent from a batch. The capacity rule transfers too. A job site's matching model compares the same two losses and turns the same knobs: regularization strength, width and depth. In general, the gap between training and validation loss decides whether to add capacity or to remove it.

#### Check yourself

1. Weights A and B both equal 1.0. A's gradients have size about 1 and B's about 0.01, and lambda = 0.001. Walk through the decay part of one step under Adam + L2, and under AdamW with weight_decay = 0.002. Which weight is regularized more under each?
2. A team trains a model with 10 billion float32 parameters on GPUs with tight memory. How much optimizer memory does AdamW need, and how much more than SGD with momentum?
3. A teammate proposes switching the ranker's optimizers to SGD with momentum to save memory, keeping lr 0.001 and the same schedule. What do you expect for a rare creator's embedding row? What would SGD need before it could match the current setup?
4. A teammate says a constant learning rate is simpler. What goes wrong at each end of training with a constant rate? What schedule would you use instead, and what is the rate at steps 0, 500 and 1,000, in the middle of the decay, and at the end of the pass?
5. An image model trains for 200 epochs. It warms up over the first 20 epochs and then decays along a cosine to the end, with lr_max = 0.01 and lr_min = 0. What is the rate at epochs 10, 20, 110 and 200?
6. The team moves the ranker from batch 256 to batch 1,024 and keeps lr 0.001. What do you expect to see, and what should change?
7. Run A ends with training loss 0.20 and validation loss 0.45. Walk through the recipe: what do you change, in which order, and what does each change do to the deep path's weight count?
8. A job site's matching model ends training with training loss 0.31 and validation loss 0.33. A wider version of the same model reaches a lower training loss. What is the reading, and which changes do you try?
9. A teammate's ranker uses weight decay 0.01 and dropout 0.3, and it now underfits. They propose to remove dropout entirely. What do you suggest instead, and why?

<details><summary>Answers</summary>

1. Under Adam + L2, the L2 gradient is 2 x 0.001 x 1.0 = 0.002 for both weights. Adam divides it by sqrt(v_hat). So A's decay step is 0.002 / 1 = 0.002 lr, and B's is 0.002 / 0.01 = 0.2 lr: B is shrunk 100 times harder. Under AdamW the decay is lr x 0.002 x 1.0 = 0.002 lr for both, applied after the division. So both are regularized equally.
2. A float32 number takes 4 bytes, so the weights take 10 billion x 4 bytes = 40 GB. SGD with momentum stores one extra value per weight, another 40 GB. AdamW stores two, 80 GB. So AdamW needs 40 GB more.
3. lr 0.001 was chosen for adaptive optimizers, whose steps are about 1 lr whatever the gradient size. Under SGD with momentum the step is built from lr x gradient, so weights with small or rare gradients barely move. The rare creator's row would learn slowly. Today its table uses row-wise Adagrad, which gives each row a step from its own gradient history. SGD would need a careful search over the learning rate and the schedule, and separate tuning for the embeddings, the deep layers and the heads.
4. A rate high enough for progress is unstable at the start, because the gradients from random weights are large and inconsistent. The same rate overshoots late in training. A rate low enough to be safe is slow. Use a warm-up and then cosine decay over one pass. The rate is 0 at step 0, 0.0005 at step 500 and 0.001 at step 1,000. It is 0.000505 in the middle of the decay, about step 465,000, and 0.00001 at the end of the pass, about step 930,000.
5. Epoch 10 is halfway through the warmup, so the rate is 0.005. Epoch 20 ends the warmup at 0.01. Epoch 110 is the middle of the decay from epoch 20 to epoch 200, where the cosine term is 0. So the rate is 0.5 x 0.01 = 0.005. Epoch 200 ends the decay at lr_min = 0.
6. Batch 1,024 takes 4 times fewer steps per pass, and each step has about the same length. So the pass moves the weights about 4 times less far, and the model learns less from the same data. Raise the rate by sqrt(4) = 2 or less, to at most 0.002, and keep the warm-up (See B1.6.2).
7. The gap between 0.20 and 0.45 means overfitting. First raise the weight decay from 0.001 to 0.01-0.05, and the parameter count stays 997,248. Then add dropout at 0.2 if the run trains without it, and the count still stays the same. Then narrow the first layer from 1024 to 512, which lowers the count to 580,992.
8. Both losses are high and close together, and more capacity lowers the training loss. So the model underfits. Widen the first layer, add a layer, and lower the regularization.
9. Keep both, and reduce the strength of each: for example, weight decay back toward 0.001 and dropout toward 0.2. Weight decay acts in the optimizer step and dropout acts in the forward pass, so each does a job the other cannot. Removing dropout would remove its job entirely.

</details>

*Source: core A5.4 (AdamW vs SGD with momentum; This ranker's optimizer split; Warm-up and cosine decay in steps over one pass; Multi-task loss, and the raw-seconds batch example; Tuning strategy: overfitting and underfitting; Learning Rate Scheduling; Production Checklist); core B1.5 (Optimization: Gradient Descent Variants; Optimization Algorithms: SGD with Momentum; Adam; AdamW; Why plain Adam needs the "W"; Adagrad, RMSProp, and Choosing an Optimizer); core B1.6 (Learning Rate Scheduling; Cosine Annealing; Changing the Batch Size: Adjust the Learning Rate); core A5.3 (Architecture Design: 300->1024->512->256->128; Production Regularization & Hyperparameter Tuning; Debugging Deep Network Issues); core B1.4 (Regularization: Dropout; L1/L2 Regularization; Detecting Overfitting; How They Combine); core A2.5 (Concept Drift (Temporal Overfitting)); core A8.4 (Production Checklist); qa Q15, Q16, Q20; review R01 #12, R02 #1, R02 #48; qa Module 4.6 checkpoint (Q5, Q6, Q8).*

#### What to remember

- One batch is 256 x 300, where 300 is a simplifying figure. The cross path outputs 256 x 300, the deep path 256 x 128, and the concat 256 x 428. The heads output logits: 256 x 1, 256 x 1 and 256 x 4.
- L_total = 2.0 x L_ctr + 3.3 x L_watch + 50.0 x L_eng, with no L2 term. A watch head on raw seconds would be 95.4% of the total, so watch time is the binary watch>30s label.
- A regression watch head would train on z = (log(1 + seconds) - mean) / std with MSE or Huber, so its error is relative: 0.65 for 20 s against 10 s, 0.69 for 200 s against 100 s. RMSE_z x std = e, and exp(e) is the factor of error. A target in [0, 1] uses soft-label BCE, whose floor is the label's entropy, 0.673 at y = 0.6.
- Loss weights are 1 / training-set positive rate: 2.0 / 3.3 / 50.0. Equal weights make the push toward engagement positives 25x weaker; the blend 0.5 / 0.3 / 0.2 as loss weights, 62.5x weaker. Correct rare positives once: task weights or pos_weight, never both (about 2,450x).
- Loss weights need a retrain, so the A/B test tunes the blend instead. One task oscillating means its weight is too high; every task oscillating means the learning rate. Start with inverse frequency.
- At about 100 heads, normalization by running mean, weight tiers, automatic methods and architecture replace hand-set weights. Weights fix scale, not conflict. Temperature works inside one softmax, so it cannot balance tasks.
- AdamW (lr 0.001, weight_decay 0.001) trains the dense layers, and row-wise Adagrad with no weight decay trains the embedding tables. Adam + L2 shrinks a weight with gradients of 0.01 100 times harder than one with gradients of 1.
- The learning rate warms up and then decays along a cosine to 0.00001 over one pass of the weekly window, about 930,000 steps. Overfitting: raise weight decay to 0.01-0.05, add dropout, narrow 1024 -> 512. Underfitting: widen to 2048, add a layer, lower the weight decay.
