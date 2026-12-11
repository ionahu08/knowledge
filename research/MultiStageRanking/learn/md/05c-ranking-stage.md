## 5.4 Training the ranker

The ranking network is now fixed: a cross path, a deep path and three heads (See 5.3.2). This module trains it, and it answers one question. How does one batch go from raw features to updated weights, and which choices keep that process stable? It comes after 5.3 because every step here acts on the layers and shapes that 5.3 built. The module follows one batch of 256 rows through the training loop. First the forward pass turns the batch into logits. Then the losses turn the logits into one number, inside each head and across the three heads. Then the backward pass carries the gradient to every weight, and AdamW updates the weights. Finally a schedule sets the learning rate, and regularization keeps the model from memorizing its training data. Each step applies a tool from section 2 to this model.

**Builds on:** training basics: the update, optimizers and the learning-rate schedule (See 2.1).

### 5.4.1 Inputs and the forward pass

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

1. An embedding table maps each ID or category to a learned list of numbers. Each ID gets 64 numbers, the cap of the size rule. The 30 categories get 30 / 2 = 15 numbers, and age_group gets 4 (See 3.3.3).
2. A one-hot encoding writes a category as a list with a single 1. premium_status has two values, so it becomes [1, 0] or [0, 1].
3. The feature pipeline standardizes each continuous feature. It subtracts the feature's mean and divides by its standard deviation. So every continuous feature ends with mean 0 and standard deviation 1 (See 3.3.4).

**Why standardize.** A weight's gradient equals its input value times the gradient arriving at its output. Suppose total_watch_hours entered in raw hours, in the thousands, while engagement_rate stayed between 0 and 1. Then the weights on watch hours would get gradients about a thousand times larger. The updates would mostly change those weights, and no single learning rate would suit both features. After standardization every continuous feature has the same scale, so one learning rate works for all of them.

**300 is a simplifying figure.** The 16 features in the table already take 230 numbers. The full row has 300 features: 55 about the user, 235 about the video and 10 about the moment (See 3.3.1). After embedding, the three IDs alone take 192 numbers. So a real input row is wider than 300 numbers. These notes still treat the input as 300 numbers per row for every shape and parameter count, because that keeps the arithmetic simple.

**The forward pass, step by step.**

1. The data loader stacks 256 rows into one batch. At 300 numbers per row, the batch x_0 is a 256 x 300 table of 76,800 numbers.
2. The cross path applies 6 cross layers to x_0. Layer l computes `x_{l+1} = x_0 * (W_l x_l + b_l) + x_l`, where `*` multiplies position by position (See 5.3.3). Each layer keeps 300 numbers per row, so the path ends with x_6, a 256 x 300 table.
3. The deep path reads the same x_0. Four dense layers map each row from 300 numbers to 1,024, then 512, 256 and 128. Each layer applies ReLU, then BatchNorm and dropout, which keep the width (See 5.3.6). The path ends with y_4, a 256 x 128 table.
4. The concat step places x_6 and y_4 side by side. Each row now has 300 + 128 = 428 numbers, the shared representation.
5. Three heads read the same 428 numbers. The click head and the watch head each output 1 number per row. The engagement head outputs 4 numbers per row, one per class: none, like, share and rewatch.
6. Every head stops at logits. A logit is a raw score with no bound, such as -3.1 or 7.4. The heads apply no sigmoid or softmax, because the loss function applies them in a stable way (See 5.4.2).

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

<figure class="viz" id="viz-5-4-1-shapes">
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
- A head applies sigmoid itself. Then one confident row can make the training loss infinite (See 5.4.2).

> KEY: One batch is 256 x 300. The cross path outputs 256 x 300, the deep path 256 x 128, and the concat 256 x 428. The heads output logits: 256 x 1, 256 x 1 and 256 x 4.

**Same pattern elsewhere.** An online store's ranker with click, add-to-cart and purchase heads runs the same forward pass. One batch is a table of rows and features. Shared layers compute one representation per row, and each binary head outputs one logit per row. In general, a multi-task model computes the shared representation once per row, and each head is a small layer on top of it.

#### Check yourself

1. Walk one batch of 256 rows through the forward pass. Give the shape after the cross path, after the deep path, after the concat, and out of each head. Why does the engagement head output 4 numbers per row when the other two output 1?
2. A job site trains a ranker of the same design on batches of 64 rows. Its cross path keeps 200 numbers per row, and its deep path ends at 64. It has two binary heads: "applies" and "is shortlisted". What shape enters the heads, and what comes out of each?
3. A new feature, a creator's follower count, enters as a raw number between 0 and 50 million. What happens in training, and what should the pipeline do to the feature first?

<details><summary>Answers</summary>

1. The batch x_0 is 256 x 300. The cross path keeps the width, so x_6 is 256 x 300. The deep path narrows each row to 128, so y_4 is 256 x 128. The concat joins them into 256 x 428. The click and watch heads output 256 x 1 logits each. The engagement head outputs 256 x 4, because it scores four classes, and the softmax in its loss needs one logit per class.
2. The concat joins 200 + 64 = 264 numbers per row, so the heads read a 64 x 264 table. Each binary head outputs one logit per row: 64 x 1.
3. A weight's gradient equals its input value times the gradient arriving at its output. So the weights on the follower count get gradients up to millions of times larger than the weights on a standardized feature. The updates mostly change those weights, and no single learning rate suits the model. The pipeline should log-scale the count and then standardize it (See 3.3.4).

</details>

*Source: core 4.7 (Data Pipeline: Raw Features to Tensors; Forward Pass: Data -> Predictions); core 4.5 (DCNv2 Architecture Overview; Multi-Task Heads (Shared Representations)); core 2.3 (Embedding Dimensions for Categorical Features; Normalization Strategies for Continuous Features); qa Module 4.6 checkpoint (Q1, Q2).*

### 5.4.2 Losses on logits, for numerical stability

**The question.** Why do the heads output logits instead of probabilities? And what computes each loss from the logits?

Each loss needs a probability. The sigmoid turns a logit z into the probability `p = 1 / (1 + exp(-z))`, and the softmax does the same for a list of logits (See 2.1.2). Binary cross-entropy (BCE) is the loss of one yes-or-no row: `-(y log p + (1 - y) log(1 - p))`, where the label y is 1 or 0. Two arrangements compute it. A by-hand version applies the sigmoid first and then the BCE formula. A fused loss takes the logit and computes the loss directly. On paper both give the same number. In float32, the 32-bit number format that holds the model's numbers, they do not.

> EXAMPLE: One row of the click head. The head outputs the logit z = 17.4, so it predicts a click with near certainty. The label is y = 0: the user did not click.
>
> | | By hand | Fused: BCEWithLogitsLoss |
> |---|---|---|
> | Step 1 | p = sigmoid(17.4) = 0.999999972, stored in float32 as exactly 1.0 | no probability is formed |
> | Step 2 | loss = -log(1 - p) = -log(0) | loss = max(z, 0) - z x y + log(1 + exp(-17.4)) |
> | Result | inf | 17.4 |

The mechanism has five steps.

1. The click head outputs z = 17.4 for the row.
2. The by-hand code applies the sigmoid and stores p in float32. The exact value is 0.999999972. The largest float32 number below 1 is 0.99999994, and 0.999999972 is closer to 1.0. So float32 stores p as exactly 1.0.
3. The label is 0, so the loss is -log(1 - p) = -log(0). The log of 0 is minus infinity, so the loss is inf, infinity.
4. Backpropagation needs the gradient of -log(1 - p), which is 1 / (1 - p) = infinity. It multiplies that by the sigmoid's slope at p = 1.0, which is 0. Infinity times 0 is NaN, "not a number". The update writes NaN into the weights, and every later loss is NaN. Training cannot continue.
5. The fused loss never forms p. BCEWithLogitsLoss computes `max(z,0) - z*y + log(1 + exp(-|z|))` straight from z. Here that is 17.4 - 0 + log(1 + 0.000000028) = 17.4. The loss is large but finite, and so is its gradient.

A correct prediction breaks the by-hand formula too. With y = 1, the formula still evaluates its second term, (1 - y) x log(1 - p) = 0 x (-infinity). That product is NaN. The fused loss gives log(1 + exp(-17.4)) = 0.000000028, a correct small loss.

<figure class="viz" id="viz-5-4-2-float32">
<div class="ctl"><label for="s542">Logit z</label><input type="range" id="s542" min="0" max="240" step="1" value="174"><output id="o542"></output></div>
<div class="ctl"><button type="button" id="b542n">Label y = 0</button><button type="button" id="b542p">Label y = 1</button></div>
<svg viewBox="0 0 700 340" role="img" aria-label="Loss of one row against its logit z, computed by hand from a float32 probability and by the fused loss; the by-hand loss becomes infinite or NaN once the probability rounds to exactly 1.0"></svg>
<figcaption>The sigmoid output is rounded to float32. Above z = 17.33 it is exactly 1.0, and the loss by hand becomes inf for label 0 and NaN for label 1, while the fused loss works from z and stays finite (for label 1 the loss axis is logarithmic).</figcaption>
<script>
(()=>{const f=document.getElementById('viz-5-4-2-float32'),svg=f.querySelector('svg'),r=f.querySelector('#s542'),o=f.querySelector('#o542'),bn=f.querySelector('#b542n'),bp=f.querySelector('#b542p');
let y=0;const X0=80,X1=640,Y0=310,Y1=140,ZM=24;
const P=z=>Math.fround(1/(1+Math.exp(-z)));
const fused=(z,t)=>Math.max(z,0)-z*t+Math.log1p(Math.exp(-Math.abs(z)));
const hand=(z,t)=>{const p=P(z);return -(t*Math.log(p)+(1-t)*Math.log(1-p))};
let lo=16,hi=19;for(let k=0;k<60;k++){const m=(lo+hi)/2;if(P(m)===1)hi=m;else lo=m}
const ZB=hi,TOP=Math.fround(1-Math.pow(2,-24));
const px=z=>X0+z*(X1-X0)/ZM;
const py=v=>y===0?Y0-Math.min(v,25)*(Y0-Y1)/25:Y0-(Math.max(-12,Math.min(0,Math.log10(v)))+12)*(Y0-Y1)/12;
const fv=v=>Number.isNaN(v)?'NaN':!Number.isFinite(v)?'inf':v>=0.001?v.toFixed(4):v.toExponential(2);
const draw=()=>{const z=+r.value/10,p=P(z),ex=1/(1+Math.exp(-z)),h=hand(z,y),fu=fused(z,y);o.textContent=z.toFixed(1);
bn.setAttribute('aria-pressed',String(y===0));bp.setAttribute('aria-pressed',String(y===1));
const pn=p===1?', exactly 1.0':p===TOP?', the largest float32 below 1':'';
let grid='';(y===0?[0,5,10,15,20,25]:[-12,-9,-6,-3,0]).forEach(t=>{const yy=(y===0?py(t):py(Math.pow(10,t))).toFixed(1);grid+=`<line x1="${X0}" y1="${yy}" x2="${X1}" y2="${yy}" stroke="var(--line)"/><text x="${X0-8}" y="${(+yy+4).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--mute)">${y===0?t:(t===0?'1':'1e'+t)}</text>`});
let xt='';for(let t=0;t<=ZM;t+=4)xt+=`<line x1="${px(t)}" y1="${Y0}" x2="${px(t)}" y2="${Y0+5}" stroke="var(--mute)"/><text x="${px(t)}" y="${Y0+20}" text-anchor="middle" font-size="13" fill="var(--mute)">${t}</text>`;
let pf='',ph='',on=true;for(let i=0;i<=480;i++){const zz=i*ZM/480;pf+=(i?' L':'M')+px(zz).toFixed(1)+' '+py(fused(zz,y)).toFixed(1);if(on&&P(zz)===1)on=false;if(on)ph+=(i?' L':'M')+px(zz).toFixed(1)+' '+py(hand(zz,y)).toFixed(1)}
const xb=px(ZB),xz=px(z).toFixed(1);
svg.innerHTML=`<text x="8" y="22" font-size="15" fill="var(--ink)">Logit z = ${z.toFixed(1)}, label y = ${y}. Exact sigmoid: ${ex.toFixed(9)}.</text>
<text x="8" y="46" font-size="15" fill="var(--ink)">Stored in float32: p = ${p.toFixed(8)}${pn}.</text>
<text x="8" y="70" font-size="15" fill="${Number.isFinite(h)?'var(--ink)':'var(--c2)'}">By hand from p: -(y log p + (1 - y) log(1 - p)) = ${fv(h)}</text>
<text x="8" y="94" font-size="15" fill="var(--c1)">Fused from z: max(z, 0) - z*y + log(1 + exp(-|z|)) = ${fv(fu)}</text>
<line x1="80" y1="117" x2="104" y2="117" stroke="var(--c1)" stroke-width="5" stroke-opacity="0.45"/><text x="110" y="122" font-size="13" fill="var(--ink)">fused loss, from z</text>
<line x1="280" y1="117" x2="304" y2="117" stroke="var(--c2)" stroke-width="2"/><text x="310" y="122" font-size="13" fill="var(--ink)">loss by hand, from the float32 p</text>
<text x="8" y="136" font-size="13" fill="var(--mute)">loss</text>${y===1?`<text x="${X1}" y="122" text-anchor="end" font-size="13" fill="var(--mute)">log scale</text>`:''}
${grid}<line x1="${X0}" y1="${Y0}" x2="${X1}" y2="${Y0}" stroke="var(--mute)"/>${xt}
<text x="${X1+8}" y="${Y0+4}" font-size="13" fill="var(--mute)">logit z</text>
<line x1="${xb.toFixed(1)}" y1="${Y1}" x2="${xb.toFixed(1)}" y2="${Y0}" stroke="var(--c2)" stroke-dasharray="5 4"/>
<text x="${(xb-6).toFixed(1)}" y="${Y1+16}" text-anchor="end" font-size="13" fill="var(--c2)">from z = ${ZB.toFixed(2)}, p is exactly 1.0</text>
<text x="${(xb-6).toFixed(1)}" y="${Y1+32}" text-anchor="end" font-size="13" fill="var(--c2)">and the loss by hand is ${y===0?'inf':'NaN'}</text>
<path d="${pf}" stroke="var(--c1)" stroke-width="5" stroke-opacity="0.45" fill="none"/><path d="${ph}" stroke="var(--c2)" stroke-width="2" fill="none"/>
<line x1="${xz}" y1="${Y1}" x2="${xz}" y2="${Y0}" stroke="var(--ink)" stroke-opacity="0.4"/>
<circle cx="${xz}" cy="${py(fu).toFixed(1)}" r="5" fill="var(--c1)"/>${Number.isFinite(h)?`<circle cx="${xz}" cy="${py(h).toFixed(1)}" r="3.5" fill="var(--c2)"/>`:''}`};
r.addEventListener('input',draw);bn.addEventListener('click',()=>{y=0;draw()});bp.addEventListener('click',()=>{y=1;draw()});draw()})();
</script>
</figure>

**The engagement head: softmax and cross-entropy.** The engagement head has 4 logits. Its loss is cross-entropy (CE): minus the log of the probability that the softmax gives the true class. CrossEntropyLoss computes `logsumexp(logits) - logit_correct`, where `logsumexp(logits) = log(sum_j exp(logit_j))`. It evaluates logsumexp with the log-sum-exp trick. The trick subtracts the largest logit before taking exp, and adds it back after the log. So no exp can overflow, that is, exceed the largest number float32 can hold.

> EXAMPLE: Engagement logits [2.0, 0.9, 0.6, -0.5] for [none, like, share, rewatch] (See 2.1.2). The true class is like. The second column adds 100 to every logit.
>
> | | Logits as given | Every logit + 100 |
> |---|---|---|
> | exp of each logit, by hand | 7.389, 2.460, 1.822, 0.607 | exp(102) = 2.0e44, above the float32 maximum 3.4e38, so inf |
> | Softmax by hand | 0.60, 0.20, 0.15, 0.05 | inf / inf = NaN |
> | exp after subtracting the largest logit | 1, 0.333, 0.247, 0.082, sum 1.662 | the same |
> | logsumexp = largest + log(sum) | 2.0 + 0.508 = 2.508 | 102.0 + 0.508 = 102.508 |
> | Loss = logsumexp - logit of like | 2.508 - 0.9 = 1.608 | 102.508 - 100.9 = 1.608 |

The softmax depends only on the differences between logits. So adding 100 to every logit changes neither the probabilities nor the loss: 1.608 in both columns. The softmax prints P(like) as 0.20, but its exact value is 0.2003. So this loss is 1.608, while the rounded 0.20 of 5.2.1 gives 1.6094. The by-hand softmax fails on the second column, and the fused loss does not.

**Sigmoid and softmax return at serving.** At serving, the blend adds real probabilities: `score = 0.5 x p_ctr + 0.3 x p_watch + 0.2 x (1 - p_eng[none])` (See 5.5.1). So the serving code applies sigmoid and softmax after the heads. Training applies them only inside the loss.

**Why BCE at all, rather than MSE on the probability:** with BCE the gradient is p - y, so a confidently wrong row still gets a large update (See 2.1.1).

**The rule.** The heads output raw logits, and the loss function owns the activation. The click and watch heads use BCEWithLogitsLoss, and the engagement head uses CrossEntropyLoss. Sigmoid and softmax appear outside the loss only at serving, where the blend needs a probability.

**What goes wrong.** One saturated row is enough to stop training. Its NaN gradient enters the batch gradient, which is an average over the rows. Any average that contains NaN is NaN. So the saturated head and the shared layers become NaN in one update, and from the next step every output is NaN.

> PITFALL: Applying sigmoid inside the head because serving needs a probability. Training then computes BCE from a float32 p, and one confident row gives inf or NaN. Keep the head linear, and let the serving code apply sigmoid after it.

> KEY: The loss function owns the activation. BCEWithLogitsLoss and CrossEntropyLoss compute the loss from logits and never form a probability, so no value rounds to exactly 0 or 1. Sigmoid and softmax are applied outside the loss only at serving.

**Same pattern elsewhere.** The retrieval model's InfoNCE loss is also minus the log of a softmax, over one batch's similarity scores divided by the temperature T (See 2.2.2). So it equals `logsumexp(s_j / T) - s_pos / T`, and the same trick can evaluate it without overflow. In general, a log-probability is computed from logits, never from a probability stored in float32.

#### Check yourself

1. Walk through what happens to one row with logit z = 18 and label y = 0. First compute the loss by hand in float32, and then with BCEWithLogitsLoss. Where exactly does the by-hand version fail, and what happens to the weights after the update?
2. A spam filter outputs one logit per email and trains in float32. Its engineer computes `p = sigmoid(z)` and then the BCE formula from p. After a day of training the model is very confident on many emails, and every loss becomes NaN. What happened, and what one change fixes it?
3. The engagement logits of one row are [52, 50.9, 50.6, 49.5], and the true class is like. What is the loss? Why does a by-hand softmax still work here, when it failed at logits near 100?

<details><summary>Answers</summary>

1. By hand, sigmoid(18) = 0.999999985, and float32 stores it as exactly 1.0. The loss is -log(1 - 1.0) = -log(0) = inf. Backpropagation multiplies the infinite gradient by the sigmoid's slope, which is 0 at p = 1.0, and gets NaN. The update writes NaN into every weight, and every later loss is NaN. BCEWithLogitsLoss computes max(18, 0) - 18 x 0 + log(1 + exp(-18)) = 18.000000015 directly from z. The loss and its gradient are finite.
2. As the model became confident, some logits grew large enough that the float32 sigmoid rounded to exactly 1.0 or 0.0. Then the log of 0 gave minus infinity. A wrong row gave inf, and a correct row gave 0 x (-infinity) = NaN. One NaN in the batch makes the whole gradient NaN, and the update writes NaN into the weights. The fix is to pass the logits to BCEWithLogitsLoss, which never forms p.
3. Subtract the largest logit, 52. The differences are [0, -1.1, -1.4, -2.5], the same as for [2.0, 0.9, 0.6, -0.5]. So the softmax and the loss are the same as before: 1.608. By hand, exp(52) = 3.8e22, which float32 can still hold, because its maximum is 3.4e38. At 102, exp(102) = 2.0e44 is above that maximum and becomes inf. The fused loss works at both.

</details>

*Source: core 4.7 (Loss Computation: Predictions -> Loss Values); core 4.5 (Scoring at Serving Time); core 1.2 (Sigmoid; Softmax (multi-class); Output Layer Rule); core 1.3 (InfoNCE); qa Q78; review R02 #41.*

### 5.4.3 Class imbalance inside one head: pos_weight

**The question.** One head has rare positives. How do you make its positive rows count more? And why is a weight that makes the positives dominate the loss still the right fix?

pos_weight is one number passed to a head's BCE loss. It counts every positive row of that head N times.

```
plain BCE          positive row costs   -log(p)
pos_weight = N     positive row costs   -N x log(p)
                   negative row costs   -log(1 - p)      # unchanged
```

In PyTorch it is one argument: `nn.BCEWithLogitsLoss(pos_weight=torch.tensor([10.0]))`.

**Why it exists.** With rare positives, a head can score well by predicting "no" for every row. At 2% positives that head is 98% accurate and finds no positive at all. It is accurate and useless. pos_weight makes a missed positive expensive. Its default value is negatives / positives, which is 98 / 2 = 49 at 2% positives.

> EXAMPLE: One batch of 256 rows for a binary head: 23 positives and 233 negatives, so 9% positive. The head has learned little so far. Its losses match a prediction of about p = 0.10 for every row.
>
> | | 23 positives | 233 negatives |
> |---|---|---|
> | Loss per row | -log(p) = 2.30 | -log(1 - p) = 0.104 |
> | Total loss | 52.97 | 24.15 |
> | Share of the loss | 69% | 31% |
> | Push per row | 1 - p = 0.900 | p = 0.0985 |
> | Total push | 23 x 0.900 = 20.70 | 233 x 0.0985 = 22.95 |
> | Share of the push | 47% | 53% |

The push is the size of a row's gradient at the head's logit, `|p - y|` (See 2.3.2). The update to the weights is built from the pushes. The loss values never enter it. So the push is the number to count.

The mechanism has five steps.

1. The loss function computes each row's loss. A positive row costs -log(0.10) = 2.30, because the head gives it a low p. A negative row costs only 0.104, because its low p is already close to its label 0.
2. So the 23 positives hold 52.97 of the 77.12 total loss, 69%. Read by loss, the positives already dominate.
3. Backpropagation computes each row's push. A positive's push is 1 - p = 0.900. A negative's push is p = 0.0985, about 9 times smaller.
4. So the 23 positives give 20.70 of push and the 233 negatives give 22.95. The positives are 9% of the rows and already supply 47% of the gradient, about half.
5. pos_weight = N multiplies each positive's loss and each positive's push by N. At N = 10 the positives give 207.0 of push against 22.95, which is 90% of the gradient. Their loss share rises from 69% to 96%: 529.7 of 553.85.

<figure class="viz" id="viz-5-4-3-posweight">
<div class="ctl"><label for="s543">pos_weight N</label><input type="range" id="s543" min="0" max="5" step="1" value="0"><output id="o543"></output></div>
<svg viewBox="0 0 700 300" role="img" aria-label="Share of the rows, of the loss and of the gradient that comes from the 23 positives of a batch of 256, as pos_weight changes"></svg>
<figcaption>A batch of 23 positives and 233 negatives. At N = 1 the positives already hold 69% of the loss and 47% of the gradient. At N = 10, about this batch's negatives / positives, they give 90% of the gradient.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-5-4-3-posweight'),svg=f.querySelector('svg'),r=f.querySelector('#s543'),o=f.querySelector('#o543');
const NV=[1,2,3,5,10,20],NP=23,NN=233,LP=52.97,LN=24.15,QP=0.9,QN=0.0985,X0=190,W=470;
const GP=NP*QP,GN=NN*QN;
const draw=()=>{const n=NV[+r.value];o.textContent=n;
const R=[{k:'Rows',a:NP,b:NN,s:'23 positives and 233 negatives'},
{k:'Loss',a:n*LP,b:LN,s:`positives ${n} x 52.97 = ${(n*LP).toFixed(2)}, negatives 24.15`},
{k:'Gradient (push)',a:n*GP,b:GN,s:`positives ${n} x 23 x 0.900 = ${(n*GP).toFixed(2)}, negatives 233 x 0.0985 = ${GN.toFixed(2)}`}];
const gs=100*n*GP/(n*GP+GN);
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">pos_weight N = ${n}: a positive costs -${n} x log(p), a negative still costs -log(1 - p).</text>
<text x="8" y="46" font-size="15" fill="var(--c2)">The positives are 9% of the rows and give ${gs.toFixed(0)}% of the gradient.</text>
<rect x="${X0}" y="62" width="14" height="12" fill="var(--c2)" fill-opacity="0.75"/><text x="${X0+20}" y="73" font-size="13" fill="var(--ink)">positives</text>
<rect x="${X0+110}" y="62" width="14" height="12" fill="var(--c1)" fill-opacity="0.5"/><text x="${X0+130}" y="73" font-size="13" fill="var(--ink)">negatives</text>
<text x="${X0+W/2}" y="84" text-anchor="middle" font-size="13" fill="var(--mute)">half</text>`;
R.forEach((q,i)=>{const yy=94+i*66,sh=q.a/(q.a+q.b),wa=W*sh,wb=W-wa;
g+=`<text x="8" y="${yy+19}" font-size="14" fill="var(--ink)">${q.k}</text>
<rect x="${X0}" y="${yy}" width="${wa.toFixed(1)}" height="28" fill="var(--c2)" fill-opacity="0.75"/>
<rect x="${(X0+wa).toFixed(1)}" y="${yy}" width="${wb.toFixed(1)}" height="28" fill="var(--c1)" fill-opacity="0.5"/>
<line x1="${X0+W/2}" y1="${yy-4}" x2="${X0+W/2}" y2="${yy+32}" stroke="var(--ink)" stroke-dasharray="3 3" stroke-opacity="0.7"/>`;
if(wa>=40)g+=`<text x="${X0+6}" y="${yy+19}" font-size="13" fill="var(--ink)">${(100*sh).toFixed(1)}%</text>`;
if(wb>=40)g+=`<text x="${X0+W-6}" y="${yy+19}" text-anchor="end" font-size="13" fill="var(--ink)">${(100-100*sh).toFixed(1)}%</text>`;
g+=`<text x="${X0}" y="${yy+46}" font-size="13" fill="var(--mute)">${q.s}</text>`});
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Read pos_weight as a statement of priority.** At N = 1 the gradient is already split about half and half. So pos_weight does not bring the head to a 50/50 balance. It goes past that balance on purpose, to 90% at N = 10. The team states that finding the rare positive matters more than being exactly right about the many negatives. The head then learns what distinguishes a positive, instead of learning that almost every row is negative. The price is calibration, described below.

> WEAK: These two are easy to confuse: the share of the loss and the share of the gradient. pos_weight = 10 raises the positives' loss share from 69% to 96%, which looks like making the imbalance worse. The weights change by the gradient, so count the push instead: the positives' share moves from 47% to 90%. The test questions: how large is each row's push, and how many rows have it?

**pos_weight works inside one head.** It multiplies only the positive rows inside one head's loss. A task weight multiplies a whole head's loss, positives and negatives alike, so it works between heads (See 5.2.3). Both tools correct the same rare-positive problem. So a system picks one of them for a rare head. This system uses inverse-frequency task weights 2.0 / 3.3 / 50.0 and no pos_weight. The alternative puts pos_weight inside each head and sets the task weights by priority only.

> FIXED: Earlier versions of this knowledge base taught inverse-frequency task weights and pos_weight as two separate fixes for rare positives, and never said to pick one. Used together on a head with 2% positives, they count one positive about 50 x 49 = 2,450 times instead of about 50 (See 2.3.4). The running example now uses task weights only.

**The engagement head uses a per-class weight.** pos_weight is a parameter of the BCE loss, and BCE has one positive class. The engagement head is a 4-class softmax trained with CrossEntropyLoss. Its equivalent is a per-class weight: the loss of each row is multiplied by the weight of that row's true class.

**What pos_weight costs: calibration.** A head trained with pos_weight over-predicts, so its probabilities are inflated on purpose. The blend at serving reads them as real probabilities (See 5.5.1). So a calibration step after the head must map each output back to the real rate before the blend (See 5.5.2). For pos_weight 10 on data at the real positive rate, an output of 0.50 maps back to about 0.09 (See 7.5.3). No rank metric shows the problem. AUC and nDCG depend only on the order of the scores, and the calibration map is monotone: it keeps the order. So AUC and nDCG cannot show whether the step was skipped.

**The rule.** pos_weight multiplies the positive rows inside one head's BCE loss. Its default is negatives / positives. Read it as a priority: it moves the positives from about half of the gradient to most of it. For a rare head, use pos_weight or inverse-frequency task weights, never both. Recalibrate a head trained with pos_weight before the blend.

**What goes wrong.**

- Stacking both corrections counts a positive about 2,450 times at 2% positives, against about 50 with one of them.
- Skipping the recalibration leaves the head's outputs inflated. In the blend, an inflated head acts as if its blend weight were larger, and the order of the candidates changes (See 5.5.2).
- Judging pos_weight by the loss share. At N = 10 the positives hold 96% of the loss, so the imbalance looks worse. The gradient share, 90%, is the number that describes the update.

> KEY: pos_weight counts each positive row of one BCE head N times. In the batch of 23 positives and 233 negatives, the positives already give 47% of the gradient at N = 1. At N = 10 they give 90%. It states a priority and acts inside one head. It inflates the head's probabilities, so the head is recalibrated before the blend.

**Same pattern elsewhere.** An online store's purchase head has 1% positives. Its default pos_weight is 99 / 1 = 99. The same choice applies there: pos_weight inside the head, or an inverse-frequency task weight of 100, and only one of them. In general, a weight on the positive rows states how much finding a rare positive matters, and the probabilities it inflates are corrected before use.

#### Check yourself

1. In the batch above, the head predicts about p = 0.10 for every row. Walk through why the 23 positives already supply about half the gradient at pos_weight 1. Then compute their share at pos_weight 5.
2. An online store's purchase head has 1% positives. The team sets the inverse-frequency task weight 100 and also adds pos_weight at its default value. How many times does one purchase row count? What should the team change?
3. A teammate trains the click head with pos_weight 10. After adding a calibration step, they see that the head's AUC did not change, and they conclude that the step was not needed. What is wrong with this reasoning?

<details><summary>Answers</summary>

1. A positive's push is 1 - p = 0.900, and a negative's push is p = 0.0985. The 23 positives give 23 x 0.900 = 20.70, and the 233 negatives give 233 x 0.0985 = 22.95. So the positives supply 20.70 / 43.65 = 47% of the gradient, about half, while being 9% of the rows. Each positive pushes about 9 times harder, because the head is wrong about it. At pos_weight 5 the positives give 5 x 20.70 = 103.5 against 22.95, which is 103.5 / 126.45 = 82%.
2. The default pos_weight is negatives / positives = 99 / 1 = 99. With the task weight 100 on top, one purchase row counts 100 x 99 = 9,900 times, while a purchase negative counts 100 times. Both tools correct the same rarity, so the rarity is corrected twice. The team should keep one: the task weight 100 with no pos_weight, or pos_weight 99 with a task weight set by priority only.
3. AUC depends only on the order of the scores. The calibration map keeps the order, so AUC reads the same with or without it. The blend reads the values. Without calibration, a raw 0.50 enters the blend where the real rate is about 0.09. So the head acts as if its blend weight were larger (See 5.5.2). A value metric such as log loss, or a reliability diagram, shows the difference (See 7.5.2).

</details>

*Source: core 4.7 (Handling class imbalance inside a task: pos_weight; Multi-Task Loss); core 1.4 (One correction for rare positives, not both); core 6.1 (Connection to pos_weight; How to calibrate a head); qa Q80; review R02 #20; trajectory (The Central Pattern: Concept vs Mechanism).*

### 5.4.4 The total loss, and why watch time is not regressed in seconds

**The question.** How do the three head losses add up to the one number that training minimizes? And what breaks when one head's loss is in different units?

> EXAMPLE: The total loss of the ranker for one batch.
>
> ```
> L_total = 2.0 x L_ctr + 3.3 x L_watch + 50.0 x L_eng + lambda x sum(W^2)
> ```
>
> | Term | What it is |
> |---|---|
> | L_ctr | BCE of the click head, averaged over the 256 rows |
> | L_watch | BCE of the watch>30s head, averaged over the 256 rows |
> | L_eng | CE of the 4-class engagement head, averaged over the 256 rows |
> | 2.0 / 3.3 / 50.0 | the loss weights: 1 / the training-set positive rates 50%, 30% and 2% (See 5.2.3) |
> | lambda x sum(W^2) | L2 regularization: lambda times the sum of every squared weight, with lambda = 0.001 (See 5.4.8) |

The mechanism has four steps.

1. Each head's loss function averages its loss over the 256 rows. The click and watch heads use BCEWithLogitsLoss, and the engagement head uses CrossEntropyLoss (See 5.4.2). All three losses are on the order of 1, written O(1).
2. The total multiplies each loss by its fixed loss weight, adds the three products, and adds the L2 term.
3. Backpropagation sends one gradient into the 428 shared numbers. It is the weighted sum of the three heads' gradients, written out below.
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
> | Watch: 3.3 x 156, MSE on seconds | 514.8 | 94.5% |
> | Engagement: 50.0 x 0.489 | 24.45 | 4.5% |
> | L2 term | 5.0 | 0.9% |
> | Total | 544.874 | 100% |

Read the batch in three steps.

1. The MSE on raw seconds is 156, which is 500 times the click loss of 0.312. BCE and CE stay on the order of 1, while squared seconds are large numbers.
2. The watch term is 3.3 x 156 = 514.8 of 544.874, which is 94.5% of the total. Its gradient is large too. For one row, the gradient of MSE is 2 x (prediction - target), measured in seconds, while a BCE push is at most 1. So the watch head gives the largest part of the gradient that reaches the shared layers.
3. The loss weights stop meaning what they say. Engagement's weight of 50.0 was set to counter its 2% positive rate. Its term is now only 4.5% of the total.

Without any weights, the same three losses would give the watch head 99.5% of the total (See 2.3.6). So the weights do not cause the problem. The units do.

**Lowering the watch weight does not fix it.** The figure keeps the seconds design and lets you lower the watch weight.

<figure class="viz" id="viz-5-4-4-terms">
<div class="ctl"><label for="s544">Watch loss weight</label><input type="range" id="s544" min="0" max="6" step="1" value="0"><output id="o544"></output></div>
<svg viewBox="0 0 700 284" role="img" aria-label="The four terms of the total loss for a batch whose watch head regresses raw seconds with MSE, and the watch term's share of the total as its weight changes"></svg>
<figcaption>The batch example with the watch head regressing raw seconds. At the weight 3.3 the watch term is 94.5% of the total, and the weight must be lowered to 0.004 before the watch term equals the click term.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-5-4-4-terms'),svg=f.querySelector('svg'),r=f.querySelector('#s544'),o=f.querySelector('#o544');
const WV=[3.3,1,0.3,0.1,0.03,0.01,0.004],X0=20,W=660;
const draw=()=>{const w=WV[+r.value];o.textContent=w;
const T=[{n:'click',f:'2.0 x 0.312',v:0.624,c:'var(--c1)'},{n:'watch',f:`${w} x 156`,v:w*156,c:'var(--c2)'},{n:'engagement',f:'50.0 x 0.489',v:24.45,c:'var(--c4)'},{n:'L2 term',f:'lambda x sum(W^2)',v:5,c:'var(--c3)'}];
const tot=T.reduce((a,t)=>a+t.v,0),fm=v=>v===5?'5.0':String(+v.toFixed(3));
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">Watch head regressing raw seconds: MSE = 156.</text>
<text x="8" y="44" font-size="15" fill="var(--c2)">Watch weight ${w}: the watch term is ${(100*T[1].v/tot).toFixed(1)}% of the total loss.</text>`;
let x=X0;T.forEach(t=>{const wd=W*t.v/tot;g+=`<rect x="${x.toFixed(1)}" y="58" width="${Math.max(wd,1).toFixed(1)}" height="34" fill="${t.c}" fill-opacity="0.7"/>`;x+=wd});
T.forEach((t,i)=>{const yy=124+i*26;g+=`<rect x="20" y="${yy-11}" width="14" height="12" fill="${t.c}" fill-opacity="0.7"/><text x="42" y="${yy}" font-size="14" fill="var(--ink)">${t.n}</text><text x="150" y="${yy}" font-size="14" fill="var(--ink)">${t.f} = ${fm(t.v)}</text><text x="470" y="${yy}" text-anchor="end" font-size="14" fill="var(--ink)">${(100*t.v/tot).toFixed(1)}%</text>`});
g+=`<text x="150" y="${124+4*26}" font-size="14" fill="var(--ink)">total = ${+tot.toFixed(3)}</text><text x="470" y="${124+4*26}" text-anchor="end" font-size="14" fill="var(--ink)">100%</text>`;
const m=w===0.004?['At 0.004 the watch term equals the click term, 0.624.','A weight this small converts units. It no longer states priority.']:['The watch weight would have to be lowered to 0.004','before the watch term equals the click term.'];
g+=`<text x="8" y="256" font-size="14" fill="var(--c2)">${m[0]}</text><text x="8" y="276" font-size="14" fill="var(--c2)">${m[1]}</text>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

The watch weight has to be lowered to 0.004 before the watch term equals the click term. That weight converts units. It says nothing about how much watch time matters. With weights like this, nobody can tell how much of a weight is units and how much is priority.

Three designs remove the units problem.

1. Use a binary label. This system trains watch time as watch>30s with BCEWithLogitsLoss, so all three losses stay O(1) (See 3.2.3).
2. Scale the target. Dividing the seconds by 600 puts most targets between 0 and 1, so the loss is no longer in the hundreds. It also divides the MSE by 600^2 = 360,000, so 156 becomes about 0.0004, far below the BCE terms. So the loss weights must be retuned after it.
3. Normalize each loss by its running mean, a rolling average of that loss over recent batches. Every head then reads about 1, and the loss weights state priority only (See 5.2.4).

**Loss weights are not blend weights.** The serving blend has its own weights, 0.5 / 0.3 / 0.2, and combines the three probabilities into one score (See 5.5.1). The loss weights decide what the model learns, and changing them needs a retrain. The blend weights decide how the outputs combine, and changing them is a config change. So the A/B test tunes the blend weights. A test of loss weights would need its own trained model in every arm (See 5.2.3).

> PITFALL: Writing the ranker's total loss with an MSE watch head on seconds and with the blend weights 0.5 / 0.3 / 0.2 as loss weights. An earlier lesson in this knowledge base did both. The MSE term takes most of the total, and the blend weights give the rare engagement head the smallest loss weight.

**The rule.** The total loss adds the three head losses with the fixed weights 2.0 / 3.3 / 50.0, plus the L2 term. Fixed weights express priority only when every loss is on the same scale. So every head in this system uses a loss of order 1: BCE for click and watch>30s, and CE for engagement.

**What goes wrong.** A loss in other units makes up most of the total: 94.5% for MSE on seconds, while the weights were chosen to mean something else. A weight tuned to hide the units, such as 0.004, no longer states priority. And if the engagement loss oscillates in training, its weight of 50.0 is too high, so lower it (See 2.3.5).

> KEY: L_total = 2.0 x L_ctr + 3.3 x L_watch + 50.0 x L_eng + lambda x sum(W^2). The gradient into the shared layers is weighted by these fixed numbers. A watch head on raw seconds would be 94.5% of the total, so watch time is trained as the binary watch>30s label.

**Same pattern elsewhere.** A store model can predict purchase with BCE and order value in dollars with MSE. It has the same problem: the dollar loss would hold most of the total. A model with about a hundred heads mixes counts, seconds and probabilities. So it divides each loss by its running mean before the weights apply (See 5.2.4). In general, a weighted sum of losses expresses priority only when the losses are in comparable units.

#### Check yourself

1. Walk through the seconds batch. Why does the watch term take 94.5% of the total when its weight is only 3.3? What share does the engagement term get, and why does that defeat its weight of 50.0?
2. A store model has two heads. Its purchase head is trained with BCE, and its loss is about 0.4. Its order-value head predicts dollars with MSE, and its loss is 2,500. Both weights are 1. What share of the total is the order-value term? What happens to the purchase head in training, and what would you change?
3. A teammate asks why the watch head cannot simply predict seconds with cross-entropy, like the other heads. What do you answer?

<details><summary>Answers</summary>

1. MSE squares errors measured in seconds, so it reads 156, while BCE and CE read about 0.3 to 0.5. The weight 3.3 multiplies a number that is already 500 times the click loss. So 3.3 x 156 = 514.8 is 94.5% of 544.874. The engagement term, 50.0 x 0.489 = 24.45, is only 4.5% of the total. Its weight was set to counter the 2% positive rate, but now the units decide each head's share.
2. The order-value term is 2,500 of 2,500.4, which is 99.98% of the total. Its gradient is in dollars too: 2 x (prediction - target) per row, against a BCE push of at most 1. So the order-value head gives almost all of the gradient that reaches the shared layers, and the purchase head learns little. Change the design: scale the dollar target, use a bounded label, or divide each loss by its running mean (See 5.2.4).
3. Cross-entropy needs a probability or a class, and seconds are neither, because they run from 0 to 600 and beyond. So a seconds head needs a regression loss, MSE or Huber. MSE on raw seconds reads in the hundreds and takes 94.5% of the total loss in the batch example. So this system trains the binary label watch>30s with BCE instead, and all three losses stay O(1).

</details>

*Source: core 4.7 (Loss Computation: Predictions -> Loss Values; Multi-Task Loss; Batch example: a watch head regressing raw seconds; Backward Pass: Loss -> Weight Updates); core 1.4 (Loss normalization by running mean); qa Q78; review R02 #17; qa Module 4.6 checkpoint (Q3).*

### 5.4.5 Backward pass and gradient flow

**The question.** How does the gradient get from the three heads back to every weight? And why does it not vanish on the way in this network?

The backward pass runs the forward pass in reverse. It starts at the loss and computes, layer by layer, how much each weight changed the loss (See 2.1.1). The forward pass has two paths and three heads. So the gradients merge where the heads meet and split where the paths were joined.

> EXAMPLE: The route of the gradient for one batch, with its size at each step.
>
> | Step | Input | Output |
> |---|---|---|
> | Loss functions | the three losses | gradients at the logits: 256 x 1, 256 x 1 and 256 x 4 |
> | Heads | the gradients at the logits | three gradients at the shared numbers, 256 x 428 each |
> | Weighted sum | the three, times 2.0, 3.3 and 50.0 | one gradient at the shared numbers, 256 x 428 |
> | Concat, in reverse | 256 x 428 | 256 x 300 to the cross path and 256 x 128 to the deep path |
> | Deep layers 4 to 1 | 256 x 128 | 256 x 256, 256 x 512, 256 x 1,024, then 256 x 300 |
> | Cross layers 6 to 1 | 256 x 300 | 256 x 300 at every layer |

The mechanism has six steps.

1. Each loss function gives the gradient at its head's logits. For a BCE head that is p - y per row, and its size is the push (See 5.4.3).
2. Each head passes its gradient back to the 428 shared numbers. The three gradients arrive at the same numbers. They are added, each multiplied by its fixed loss weight (See 5.4.4).
3. The concat step splits the 428 back into its parts. The first 300 go to the cross path's output x_6, and the last 128 go to the deep path's output y_4.
4. In the deep path, each layer multiplies the gradient by its weights and by the slope of its ReLU. The slope is 1 where the unit's input was positive and 0 where it was not. So a unit that output 0 for a row passes no gradient for that row, and its weights get no update from that row.
5. In the cross path, each layer has two routes back. One goes through the multiply, `x_0 * (W_l x_l + b_l)`. The other goes through the "+ x_l" term, a residual connection. The residual route passes the gradient straight back, multiplied by 1.
6. On the way, every layer computes the gradient of its own weights. The optimizer then uses these gradients to update the weights (See 5.4.6).

<figure class="viz" id="viz-5-4-5-flow">
<svg viewBox="0 0 720 320" role="img" aria-label="Backward pass from right to left: three loss gradients weighted by 2.0, 3.3 and 50.0 are added at the 428 shared numbers, then split into the cross path, whose plus x_l terms pass the gradient back with factor 1, and the deep path, whose ReLUs pass gradient only where their input was positive">
<defs><marker id="arr-5-4-5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g fill="none" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-4-5)">
<path d="M596 46 C576 46 576 116 558 116"/><path d="M596 136 H558"/><path d="M596 226 C576 226 576 156 558 156"/>
<path d="M446 108 C426 108 426 61 408 61"/><path d="M446 160 C426 160 426 238 408 238"/>
<path d="M176 61 C150 61 150 138 122 138"/><path d="M176 238 C150 238 150 158 122 158"/>
</g>
<path d="M446 128 C428 128 428 106 408 106 H180" fill="none" stroke="var(--c4)" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#arr-5-4-5)"/>
<rect x="8" y="118" width="112" height="60" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1.5"/>
<rect x="176" y="30" width="230" height="62" rx="6" fill="var(--panel)" stroke="var(--c1)" stroke-width="1.5"/>
<g fill="var(--panel)" stroke="var(--c4)" stroke-width="1.5"><rect x="176" y="214" width="50" height="48" rx="6"/><rect x="236" y="214" width="50" height="48" rx="6"/><rect x="296" y="214" width="50" height="48" rx="6"/><rect x="356" y="214" width="50" height="48" rx="6"/></g>
<rect x="446" y="96" width="110" height="80" rx="6" fill="var(--panel)" stroke="var(--c2)" stroke-width="2"/>
<g fill="var(--panel)" stroke="var(--line)" stroke-width="1.5"><rect x="596" y="20" width="116" height="52" rx="6"/><rect x="596" y="110" width="116" height="52" rx="6"/><rect x="596" y="200" width="116" height="52" rx="6"/></g>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="64" y="143">input x_0</text><text x="64" y="165">256 x 300</text>
<text x="291" y="55">cross path: 6 layers</text>
<text x="201" y="243">1024</text><text x="261" y="243">512</text><text x="321" y="243">256</text><text x="381" y="243">128</text>
<text x="501" y="121">shared</text><text x="501" y="143">428 per row</text>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="654" y="42">click loss</text><text x="654" y="132">watch loss</text><text x="654" y="222">engagement loss</text>
</g>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="654" y="62">x 2.0</text><text x="654" y="152">x 3.3</text><text x="654" y="242">x 50.0</text>
<text x="501" y="165">weighted sum</text>
<text x="291" y="77">multiply route in each layer</text>
<text x="291" y="204">deep path: 4 layers with BatchNorm</text>
<text x="291" y="282">ReLU slope: 1 where the input was positive, else 0</text>
<text x="360" y="312">the gradient moves from right to left</text>
</g>
<text x="291" y="124" font-size="13" fill="var(--c4)" text-anchor="middle">+ x_l: factor 1 at every layer</text>
</svg>
<figcaption>The backward pass, right to left. The three head gradients are weighted and added at the 428 shared numbers, then split: the deep path passes through 4 layers of ReLUs, and the cross path's + x_l terms pass the gradient back unchanged.</figcaption>
</figure>

**Why the gradient survives here.** On the way back, each layer multiplies the gradient by one factor (See 2.1.3). As an illustration, take a factor of 0.2 per layer and a gradient of 0.1 at the output.

| Layers passed | Gradient that reaches the first layer |
|---|---|
| 3 | 0.1 x 0.2^3 = 0.0008, about 0.001 |
| 4, the deep path here | 0.1 x 0.2^4 = 0.00016 |
| 10 | 0.1 x 0.2^10 = 0.00000001 |

At 10 or more layers the first layers stop learning. This network avoids that in both paths.

- The deep path has only 4 layers, and every layer has BatchNorm. BatchNorm keeps every layer's input in a stable range, so gradient sizes stay consistent between layers (See 5.3.8).
- The cross path has 6 layers, and each has the "+ x_l" residual. The residual route multiplies the gradient by 1 at every layer. So part of the gradient reaches the first cross layer without shrinking.

**Healthy gradient norms.** Log each layer's gradient norm during training (See 2.1.3). In a healthy run of this ranker, every layer's norm stays between 0.01 and 0.1. Two patterns are warnings. The first layers' norms trending toward 0 means vanishing. A norm that jumps by several powers of ten means exploding, and the fix is a lower learning rate.

**ReLU zeros are normal, up to a point.** In a batch, about half of a layer's ReLU outputs are 0. That is normal sparsity, and each of those units still learns from the rows where it was active. A unit that outputs 0 for every row in the batch gets no gradient at all, so its weights never change. That unit is dead. A healthy run has under 5% dead units (See 5.6.1).

**The rule.** The gradient reaches the 428 shared numbers as the weighted sum of the three heads' gradients, and then splits into the two paths. It stays usable because the deep path is short and normalized, and each cross layer has a residual. Healthy per-layer gradient norms are between 0.01 and 0.1.

**What goes wrong.** A deeper plain stack loses the gradient. With 10 or more layers and no normalization or residual, factors below 1 multiply to about 0.00000001, and the first layers stop learning. Factors above 1 do the opposite: the norm grows by powers of ten, and the weights become NaN (See 2.1.3). A run whose norms leave the 0.01 to 0.1 band shows one of these two problems.

> KEY: The three head gradients meet at the 428 shared numbers, weighted by 2.0, 3.3 and 50.0. The deep path has only 4 layers with BatchNorm, and each cross layer's + x_l passes the gradient back multiplied by 1. So the gradient does not vanish, and healthy per-layer norms stay between 0.01 and 0.1.

**Same pattern elsewhere.** The watch-history Transformer wraps each of its sub-blocks in the same kind of term, for example `x = norm1(x + self_attention(x, mask))` (See 10.1.3). In general, a term that adds a layer's input to its output gives the gradient a route with factor 1. A normalization layer keeps each layer's values in a workable range (See 2.1.3).

#### Check yourself

1. Walk the gradient back from the three losses to the input. Where do the three head gradients meet, how are they combined, and where does the gradient split?
2. A team builds a 12-layer MLP ranker with no normalization and no residual connections. With a factor of 0.2 per layer and a gradient of 0.1 at the output, what reaches the first layer? Which features of DCNv2 would they copy to fix it?
3. During training, the gradient norm of deep layer 1 goes 0.05, 0.004, 0.0003 over three epochs, while deep layer 4 stays at 0.05. Separately, 3% of the units in deep layer 2 output 0 for every row of the batch. Which of the two is a problem?

<details><summary>Answers</summary>

1. Each loss gives a gradient at its head's logits, p - y per row for the BCE heads. Each head passes its gradient back to the 428 shared numbers. There the three are added as 2.0 x the click gradient + 3.3 x the watch gradient + 50.0 x the engagement gradient. The concat then splits the 428: the first 300 go back into the cross path, and the last 128 into the deep path. The deep path passes the gradient through 4 layers of weights and ReLU slopes. The cross path passes it through 6 layers, each with a multiply route and a residual route.
2. 0.1 x 0.2^12 = 0.0000000004, so the first layer practically stops learning. They could add BatchNorm to every layer, which keeps each layer's input in a stable range. They could add residual terms like the cross path's + x_l, which pass the gradient back multiplied by 1. Fewer layers would also help: DCNv2's deep path has only 4.
3. The first one is a problem. Layer 1's norm leaves the 0.01 to 0.1 band and trends toward 0, while layer 4 stays healthy. That pattern is a vanishing gradient. The second one is healthy, because 3% dead units is under the 5% limit.

</details>

*Source: core 4.7 (Backward Pass: Loss -> Weight Updates; Production Checklist); core 4.6 (Gradient Flow & Vanishing Gradient Problem; Debugging Deep Network Issues); core 8.1 (Transformer Encoder Architecture); qa Q77; qa Module 4.6 checkpoint (Q4).*

### 5.4.6 Optimizer: AdamW over SGD with momentum

**The question.** Which optimizer turns the gradients into weight updates? And why does the ranker use AdamW instead of SGD with momentum?

Both optimizers appeared in 2.1.5. Here they are in the form that the ranker's training loop uses.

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

> NOTE: 2.1.5 wrote momentum as velocity = 0.9 x velocity + gradient and W = W - lr x velocity. While lr is constant, the two forms give the same updates. Under a schedule they differ: the form above applies each step's lr as that step's gradient enters the velocity.

SGD with momentum uses one learning rate for every weight. Adam divides each weight's step by sqrt(v_hat), the size of that weight's recent gradients. So every weight gets its own step size (See 2.1.5). AdamW is Adam with one change: it applies weight decay outside that division.

**What the "W" changes.** Weight decay shrinks every weight a little toward 0 at each step. Under SGD it has the same effect as L2 regularization, which adds lambda x sum(w^2) to the loss (See 2.1.4). Plain Adam with L2 adds the L2 gradient, 2 x lambda x W, to the data gradient, and then divides the sum by sqrt(v_hat). AdamW subtracts lr x weight_decay x W after the division instead.

> EXAMPLE: Two embedding weights, both equal to 1.0. Weight A gets gradients of size about 1, so its sqrt(v_hat) is about 1. Weight B gets gradients of size about 0.01, so its sqrt(v_hat) is about 0.01. L2 uses lambda = 0.001, so the L2 gradient is 2 x 0.001 x 1.0 = 0.002 for each. AdamW uses weight_decay = 0.002, which gives the same shrink under plain SGD.
>
> | | Weight A, gradients of size 1 | Weight B, gradients of size 0.01 |
> |---|---|---|
> | Step from the data gradient, Adam | about 1 lr | about 1 lr |
> | Decay step, Adam + L2: 0.002 / sqrt(v_hat) | 0.002 lr | 0.2 lr |
> | Decay step, AdamW: weight_decay x W | 0.002 lr | 0.002 lr |

Read the table in three steps.

1. Adam gives both weights a data step of about 1 lr, because it divides each gradient by its own size (See 2.1.5).
2. Under Adam + L2, the decay is divided by sqrt(v_hat) too. A's decay step is 0.002 lr, which is 0.2% of its data step. B's decay step is 0.2 lr, which is 20% of its data step. So B is shrunk 100 times harder than A.
3. Under AdamW, the decay comes after the division. Both weights shrink by lr x 0.002 x 1.0 = 0.002 lr, so the decay is even.

In an embedding table, the most active rows behave like A, and the rarely active rows behave like B. So with plain Adam + L2, the most active rows get almost no regularization and can grow very large. Meanwhile the rare rows shrink toward 0. AdamW removes this difference.

<figure class="viz" id="viz-5-4-6-decay">
<div class="ctl"><button type="button" id="b546a">Adam + L2</button><button type="button" id="b546w">AdamW</button></div>
<svg viewBox="0 0 700 290" role="img" aria-label="Step from the data gradient and step from the weight decay for two weights, under Adam with L2 and under AdamW, on a logarithmic scale"></svg>
<figcaption>Two weights equal to 1.0, on a logarithmic scale. Adam + L2 divides the decay by sqrt(v_hat), so weight B is shrunk 100 times harder than weight A, while AdamW gives both the same 0.002 lr decay.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-5-4-6-decay'),svg=f.querySelector('svg'),ba=f.querySelector('#b546a'),bw=f.querySelector('#b546w');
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
| Rare ID embedding rows | learn slowly at a rate tuned for frequent rows | keep up |
| Mixed gradient sizes: embeddings, deep layers, heads | needs tuning per part | handled per weight |
| Tuning | learning rate and schedule searched carefully | defaults usually work: lr 0.001, betas 0.9 / 0.999 |
| Regularization | L2 and weight decay are the same, and even | decay outside the division, so even |
| Extra memory | 1 value per weight | 2 values per weight |

The betas are the two averaging factors, 0.9 for m and 0.999 for v. A recommender's embedding tables are full of rarely updated rows, so the second row of the table decides the choice. A rare creator's embedding row gets a gradient about once every 1,000 batches. Under SGD, the one learning rate is tuned for rows that get a gradient in almost every batch. So the rare row takes a few small steps and learns slowly. AdamW divides each row's step by that row's own recent gradient size. So the rare row's steps are not held to the scale of the frequent rows, and it keeps up.

**The cost is memory.** AdamW stores two extra numbers per weight, m and v. SGD with momentum stores one, the velocity. So a 128 GB embedding table needs about 256 GB of optimizer state under AdamW, against about 128 GB under SGD with momentum.

**The rule.** Train the ranker with AdamW at its defaults, lr 0.001 and betas 0.9 / 0.999. Its per-weight step size suits embedding tables with rare rows and mixed gradient sizes. Its decay is even across weights. Budget two extra stored numbers per weight.

**What goes wrong.**

- Plain Adam with L2 regularizes unevenly. A weight with gradients of size 0.01 is shrunk 100 times harder than a weight with gradients of size 1.
- SGD with momentum at one learning rate leaves rare rows learning slowly. It also needs a careful search over the learning rate and the schedule.
- AdamW's memory is easy to forget. A 128 GB table needs about 256 GB of optimizer state on top of its weights.

> PITFALL: Adding L2 to the loss and training with plain Adam, on the belief that this equals AdamW. The two are the same under SGD. Under Adam the L2 gradient is divided by sqrt(v_hat), so the decay becomes uneven.

> KEY: AdamW gives each weight its own step size and applies weight decay outside the division by sqrt(v_hat). So rare embedding rows keep up, and every weight shrinks by the same fraction. The cost is two extra stored numbers per weight.

**Same pattern elsewhere.** A language model's embedding table has the same mix. A frequent word's row gets a gradient at every step, and a rare word's row only now and then (See 2.1.5). An online store's product table has it too. In general, a model with large ID embedding tables needs a per-weight step size, and its weight decay must stay outside the division.

#### Check yourself

1. Weights A and B both equal 1.0. A's gradients have size about 1 and B's about 0.01, and lambda = 0.001. Walk through the decay part of one step under Adam + L2, and under AdamW with weight_decay = 0.002. Which weight is regularized more under each?
2. A team trains a model with 10 billion float32 parameters on GPUs with tight memory. How much optimizer memory does AdamW need, and how much more than SGD with momentum?
3. A teammate proposes switching the ranker to SGD with momentum to save memory, keeping lr 0.001 and the same schedule. What do you expect for a rare creator's embedding row? What would SGD need before it could match AdamW?

<details><summary>Answers</summary>

1. Under Adam + L2, the L2 gradient is 2 x 0.001 x 1.0 = 0.002 for both weights. Adam divides it by sqrt(v_hat). So A's decay step is 0.002 / 1 = 0.002 lr, and B's is 0.002 / 0.01 = 0.2 lr: B is shrunk 100 times harder. Under AdamW the decay is lr x 0.002 x 1.0 = 0.002 lr for both, applied after the division. So both are regularized equally.
2. A float32 number takes 4 bytes, so the weights take 10 billion x 4 bytes = 40 GB. SGD with momentum stores one extra value per weight, another 40 GB. AdamW stores two, 80 GB. So AdamW needs 40 GB more.
3. lr 0.001 was chosen for AdamW, whose steps are about 1 lr whatever the gradient size. Under SGD with momentum the step is built from lr x gradient, so weights with small or rare gradients barely move. The rare creator's row would learn slowly. SGD would need a careful search over the learning rate and the schedule, and separate tuning for the embeddings, the deep layers and the heads.

</details>

*Source: core 4.7 (Optimization: Gradient Descent Variants; AdamW vs SGD with momentum; Why plain Adam needs the "W"); core 1.2 (Optimization Algorithms: SGD with Momentum; Adam); review R01 #12; qa Module 4.6 checkpoint (Q5).*

### 5.4.7 Learning rate schedule

**The question.** Should the learning rate stay the same for the whole training run? If not, how does the ranker change it, and from which starting values?

> EXAMPLE: Two constant learning rates for the ranker, and where each one fails.
>
> | Constant rate | At the start, from random weights | Late, near good weights |
> |---|---|---|
> | High: 0.001 for the whole run | the large, inconsistent early gradients make training unstable | the steps overshoot good values |
> | Low: 0.00001 for the whole run | stable, but progress is slow | converges slowly and can get stuck |

So no constant rate suits both ends of training. A rate high enough for fast progress is unstable at the start and too large at the end. A rate low enough to be safe makes slow progress throughout. A schedule is a rule that changes the learning rate during training (See 2.1.6).

**The ranker's schedule: warmup, then cosine decay.** The scheduler sets the learning rate in three phases.

1. Warmup, epochs 0 to 10. The scheduler raises lr linearly from 0 to lr_max = 0.001. At epoch 5 it is 0.0005. So the first steps stay small while the gradients from random weights are large and inconsistent.
2. Cosine decay, epochs 10 to 100. The scheduler lowers lr along a cosine curve from 0.001 to lr_min = 0.00001. The rate decreases slowly at first, fastest in the middle, and slowly again at the end. At epoch 55, the middle, it is 0.000505.
3. Plateau, after epoch 100. The rate stays at 0.00001, so late steps make only small adjustments.

```
epochs 0-10      lr = 0.001 x t / 10
epochs 10-100    lr = 0.00001 + 0.5 x (0.001 - 0.00001) x (1 + cos(pi x (t - 10) / 90))
after 100        lr = 0.00001
```

| Epoch | 0 | 5 | 10 | 55 | 100 | 120 |
|---|---|---|---|---|---|---|
| Learning rate | 0 | 0.0005 | 0.001 | 0.000505 | 0.00001 | 0.00001 |

The figure in 2.1.6 draws this curve (See 2.1.6).

**The baseline values.** The ranker starts from three hyperparameters: learning rate 0.001, batch size 256 and L2 lambda 0.001. AdamW keeps its default betas on top (See 5.4.6).

**When the batch size changes.** A bigger batch gives fewer steps of about the same length, so the learning rate must rise with it (See 2.1.6). For AdamW, raise it by sqrt(k) or less, where k is the factor by which the batch grew. Going from 256 to 1,024 is k = 4, so lr rises to at most 0.002. Keep the warmup, because the higher rate multiplies the large early gradients.

**The rule.** Warm up from 0 to 0.001 over epochs 0 to 10, decay along a cosine to 0.00001 by epoch 100, and then hold. Start from lr 0.001, batch 256 and lambda 0.001. Change the learning rate whenever the batch size changes.

**What goes wrong.**

- Without warmup, the full rate meets the large early gradients, and training is unstable from the start. With a scaled-up rate, the loss can spike or become NaN in the first few hundred steps (See 2.1.6).
- Without decay, a rate of 0.001 late in training overshoots, and the loss oscillates instead of settling.
- A constant low rate is stable but slow, and it can get stuck.
- A bigger batch at an unchanged rate moves the weights less far per epoch. So the model learns less in the same number of epochs.

> KEY: The ranker warms up from 0 to 0.001 over epochs 0 to 10, decays along a cosine to 0.00001 by epoch 100, and then holds. Its baseline is lr 0.001, batch 256 and lambda 0.001.

#### Check yourself

1. A teammate says a constant learning rate is simpler. What goes wrong at each end of training with a constant rate? What schedule would you use instead, and what is the rate at epochs 0, 5, 10, 55 and 100?
2. An image model trains for 200 epochs. It warms up over the first 20 epochs and then decays along a cosine to the end, with lr_max = 0.01 and lr_min = 0. What is the rate at epochs 10, 20, 110 and 200?
3. The team moves the ranker from batch 256 to batch 1,024 and keeps lr 0.001. What do you expect to see, and what should change?

<details><summary>Answers</summary>

1. A rate high enough for progress is unstable at the start, because the gradients from random weights are large and inconsistent. The same rate overshoots late in training. A rate low enough to be safe is slow. Use warmup and then cosine decay. The rate is 0 at epoch 0, 0.0005 at epoch 5, 0.001 at epoch 10, 0.000505 at epoch 55, and 0.00001 at epoch 100.
2. Epoch 10 is halfway through the warmup, so the rate is 0.005. Epoch 20 ends the warmup at 0.01. Epoch 110 is the middle of the decay from epoch 20 to epoch 200, where the cosine term is 0. So the rate is 0.5 x 0.01 = 0.005. Epoch 200 ends the decay at lr_min = 0.
3. Batch 1,024 takes 4 times fewer steps per epoch, and each step has about the same length. So each epoch moves the weights about 4 times less far, and the model learns less in the same number of epochs. Raise the rate by sqrt(4) = 2 or less, to at most 0.002, and keep the warmup (See 2.1.6).

</details>

*Source: core 4.7 (Learning Rate Scheduling; Production Checklist); core 1.2 (Learning Rate Scheduling; Cosine Annealing; Changing the Batch Size: Adjust the Learning Rate); qa Q20; review R02 #1; qa Module 4.6 checkpoint (Q6).*

### 5.4.8 Regularization and capacity tuning

**The question.** How do you tell overfitting from underfitting in the ranker? And which settings do you change for each?

Capacity is how much a model can fit. Here the layer widths and the number of layers set it. A model overfits when it memorizes its training data, noise included. A model underfits when it has not yet learned the patterns in its training data (See 2.1.4).

> EXAMPLE: Two training runs of the ranker. The numbers are an illustration.
>
> | Run | Training loss | Validation loss | Reading |
> |---|---|---|---|
> | A | 0.20 | 0.45 | training loss far below validation loss: overfitting |
> | B | 0.44 | 0.45 | both high and close together: underfitting |

**The tuning recipe, step by step.**

1. The team trains the baseline: the deep path 300 -> 1024 -> 512 -> 256 -> 128 with ReLU, and L2 with lambda = 0.001.
2. It compares the two losses. Training loss far below validation loss means overfitting, as in run A. Both losses high means underfitting, as in run B.
3. Against overfitting, it regularizes more and removes capacity, in this order. It raises L2 to 0.01-0.05, adds dropout at 0.2 if the run trains without it, and narrows the first layer from 1024 to 512.
4. Against underfitting, it adds capacity and regularizes less. It widens the first layer from 1024 to 2048, adds a layer at the end (... -> 128 -> 64), and lowers L2.

The capacity moves change the parameter count of the deep path. A layer from width a to width b has a x b weights and b biases.

| Configuration | Deep path | Weights and biases | Numbers the heads read |
|---|---|---|---|
| Baseline | 300 -> 1024 -> 512 -> 256 -> 128 | 997,248 | 300 + 128 = 428 |
| Overfitting: narrow | 300 -> 512 -> 512 -> 256 -> 128 | 580,992 | 428 |
| Underfitting: widen | 300 -> 2048 -> 512 -> 256 -> 128 | 1,829,760 | 428 |
| Underfitting: add a layer | 300 -> 1024 -> 512 -> 256 -> 128 -> 64 | 1,005,504 | 300 + 64 = 364 |

The baseline has 307,200 + 524,288 + 131,072 + 32,768 = 995,328 weights and 1,024 + 512 + 256 + 128 = 1,920 biases. That is 997,248 parameters, about 1.0M (See 5.3.6).

<figure class="viz" id="viz-5-4-8-capacity">
<div class="ctl"><button type="button" id="b548a">Baseline</button><button type="button" id="b548b">Overfitting: narrow</button><button type="button" id="b548c">Underfitting: widen</button><button type="button" id="b548d">Underfitting: add a layer</button></div>
<svg viewBox="0 0 700 292" role="img" aria-label="Layer widths of the deep path and the parameters of each layer, for the baseline and three moves of the tuning recipe"></svg>
<figcaption>The deep path's layer widths under each move of the tuning recipe. Below each layer is its parameter count: the weights from the layer before it plus one bias per unit.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-5-4-8-capacity'),svg=f.querySelector('svg'),bs=[...f.querySelectorAll('button')];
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

**L2, dropout and early stopping work together.** They act at three different places, so each does a job the others cannot (See 2.1.4).

- L2 adds lambda x sum(w^2) to the loss, so large weights cost more. The ranker starts at lambda = 0.001.
- Dropout sets a random 20-30% of a layer's units to 0 at each training step. So no unit can rely on a particular other unit. This prevents co-adaptation, where units only work in fixed combinations.
- Early stopping keeps the checkpoint with the best validation loss.

So the model keeps all three. When the combination regularizes too strongly, reduce the strength of each instead of removing one. Removing one also removes the job that only it does.

**The rule.** Read the gap between the training and validation losses. A large gap means overfitting: regularize more, and then narrow. Both losses high means underfitting: widen or deepen, and regularize less. Keep L2, dropout and early stopping together, and weaken each one rather than removing one.

**What goes wrong.**

- Drift is read as overfitting. Concept drift is a change in the data over time, and it gives the same curves: training loss decreases while validation loss rises. Stronger regularization does not fix drift. So also score a held-out slice from the training period. An overfit model is bad on both slices: train 0.20, same period 0.45, later 0.47. A drifting model is fine on the same period and bad later: 0.30, 0.31 and 0.45 (See 3.4.3).
- A production drop is treated as a capacity problem. If validation looked fine in training and only production dropped, the pattern points at serving: distribution shift, training-serving skew or a stale feature pipeline (See 5.6.2).
- The cost of widening is not counted. The 2048 version has 1.83 times the baseline's parameters. The deep path already takes about 45 ms of the 50 ms forward pass, against about 2 ms for the cross path (See 5.6.3).

> KEY: Training loss far below validation loss means overfitting: raise L2 to 0.01-0.05, add dropout, and narrow 1024 -> 512. Both losses high means underfitting: widen 1024 -> 2048, add a layer, and lower L2. The baseline deep path has 997,248 parameters. L2, dropout and early stopping stay on together.

**Same pattern elsewhere.** Any model with a held-out validation set reads its capacity the same way. A job site's matching model compares the same two losses and turns the same knobs: regularization strength, width and depth. In general, the gap between training and validation loss decides whether to add capacity or to remove it.

#### Check yourself

1. Run A ends with training loss 0.20 and validation loss 0.45. Walk through the recipe: what do you change, in which order, and what does each change do to the deep path's weight count?
2. A job site's matching model ends training with training loss 0.31 and validation loss 0.33. A wider version of the same model reaches a lower training loss. What is the reading, and which changes do you try?
3. A teammate's ranker uses L2 = 0.01 and dropout 0.3, and it now underfits. They propose to remove dropout entirely. What do you suggest instead, and why?

<details><summary>Answers</summary>

1. The gap between 0.20 and 0.45 means overfitting. First raise L2 from 0.001 to 0.01-0.05, and the parameter count stays 997,248. Then add dropout at 0.2 if the run trains without it, and the count still stays the same. Then narrow the first layer from 1024 to 512, which lowers the count to 580,992.
2. Both losses are high and close together, and more capacity lowers the training loss. So the model underfits. Widen the first layer, add a layer, and lower L2.
3. Keep both, and reduce the strength of each: for example, L2 back toward 0.001 and dropout toward 0.2. L2 acts in the loss and dropout acts in the forward pass, so each does a job the other cannot. Removing dropout would remove its job entirely.

</details>

*Source: core 4.6 (Architecture Design: 300->1024->512->256->128; Production Regularization & Hyperparameter Tuning; Debugging Deep Network Issues); core 1.2 (Regularization: Dropout; L1/L2 Regularization; Detecting Overfitting; How They Combine); core 2.5 (Concept Drift (Temporal Overfitting)); core 4.7 (Production Checklist); qa Q15, Q16; qa Module 4.6 checkpoint (Q8).*

#### What to remember

- One batch is 256 x 300, where 300 is a simplifying figure. The cross path outputs 256 x 300, the deep path 256 x 128, and the concat 256 x 428. The heads output logits: 256 x 1, 256 x 1 and 256 x 4.
- The heads output logits, and BCEWithLogitsLoss and CrossEntropyLoss compute the loss from them. By hand in float32, sigmoid(17.4) rounds to exactly 1.0, and the loss becomes inf or NaN.
- pos_weight counts each positive of one BCE head N times; the default is negatives / positives, 49 at 2%. With 23 positives and 233 negatives, positives hold 69% of the loss but 47% of the gradient, and N = 10 takes them to 90%.
- Use pos_weight or inverse-frequency task weights for a rare head, never both: both together count a positive about 2,450 times. A head trained with pos_weight is recalibrated before the blend: 0.50 maps back to about 0.09 at N = 10.
- L_total = 2.0 x L_ctr + 3.3 x L_watch + 50.0 x L_eng + lambda x sum(W^2). A watch head on raw seconds would be 94.5% of the total, so watch time is the binary watch>30s label.
- The gradients meet at the 428 shared numbers as a weighted sum and split into the two paths. The 4-layer deep path with BatchNorm and the cross path's + x_l keep them from vanishing. Healthy norms are 0.01 to 0.1.
- AdamW gives each weight its own step size and decays outside sqrt(v_hat). Adam + L2 shrinks a weight with gradients of 0.01 100 times harder than one with gradients of 1. AdamW costs two values per weight: 256 GB for a 128 GB table.
- The schedule warms up from 0 to 0.001 over epochs 0 to 10 and decays along a cosine to 0.00001 by epoch 100. Overfitting: raise L2 to 0.01-0.05, add dropout, narrow 1024 -> 512. Underfitting: widen to 2048, add a layer, lower L2.
