## 2.3 Multi-task learning and signal combination

Click, watch time and engagement each fail as the only training signal (See 1.2.1), so the ranking model must learn all three. This module covers how one model learns three signals at once: the three designs, when tasks help or hurt each other, how to set the loss weights, and one fix that does not work, temperature. Section 5 applies it to the ranker's own heads (See 5.2).

**Builds on:** the three signals and why each fails alone (See 1.2).

**Used later by:** the ranker's objectives and loss weights (See 5.2) and its serving blend (See 5.5). Page 1 previews the trade-off (See 1.2.3), and labels and sampling build on it (See 3.1, 3.2).

### 2.3.1 The combination problem and three approaches

**The question.** How do three signals become one model, and which design does this system use?

**The labels.** Each training row is one impression: one video shown to one user. All three designs start from the same three labels.

> EXAMPLE: The three labels of one impression, and how often each is positive in the training set.
>
> | Signal | Label | Positive rate in the training set |
> |---|---|---|
> | Click | clicked or not | 50% |
> | Watch time | watched more than 30 seconds (watch>30s) or not | 30% of impressions, which is 60% of clicks |
> | Engagement | none, like, share or rewatch | 2-5% have any engagement |
>
> The 50% is after negative downsampling, which keeps one non-click per click. The product's real click rate is 8.5% (See 3.1.2). Watch time and engagement need a click first, so their rates cannot exceed the click rate.

**The three designs.** Follow one impression: the user clicked, watched 45 seconds, and did not like, share or rewatch.

| Design | What it stores and trains | This impression |
|---|---|---|
| 1. Multi-task | 3 labels. One model: shared layers, then 3 output heads (a head is a small final layer that makes one task's prediction). Each head has its own loss; the trainer adds them with loss weights | click 1, watch>30s 1, engagement none |
| 2. Composite label | 1 bit from a rule: `positive = (click AND watch>30s) OR engagement`. One head, one loss, binary cross-entropy (BCE) | (1 AND 1) OR 0 = 1, a positive |
| 3. Ensemble at inference | 3 labels, 3 separate models. At serving, a weighted sum such as `0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x P(any engagement)` | each model gets its own label |

<figure class="viz" id="viz-2-3-1-approaches">
<svg viewBox="0 0 720 296" role="img" aria-label="Three ways to combine three signals: one model with shared layers and three heads, one model trained on a composite label, and three separate models blended at serving">
<defs><marker id="arr-2-3-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle"><text x="120" y="18">1. Multi-task</text><text x="360" y="18">2. Composite label</text><text x="600" y="18">3. Ensemble at inference</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="120" y="36">one model, three heads</text><text x="360" y="36">one model, one label</text><text x="600" y="36">three separate models</text></g>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="60" y="48" width="120" height="28" rx="6"/><rect x="300" y="48" width="120" height="28" rx="6"/><rect x="540" y="48" width="120" height="28" rx="6"/>
<rect x="280" y="94" width="160" height="34" rx="6"/>
<rect x="492" y="94" width="68" height="34" rx="6"/><rect x="566" y="94" width="68" height="34" rx="6"/><rect x="640" y="94" width="68" height="34" rx="6"/>
<rect x="310" y="146" width="100" height="28" rx="6"/>
<rect x="22" y="192" width="194" height="28" rx="6"/><rect x="300" y="192" width="120" height="28" rx="6"/><rect x="492" y="192" width="216" height="28" rx="6"/>
</g>
<rect x="20" y="94" width="200" height="34" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<g fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"><rect x="22" y="146" width="62" height="28" rx="6"/><rect x="88" y="146" width="62" height="28" rx="6"/><rect x="154" y="146" width="62" height="28" rx="6"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="120" y="67">features</text><text x="360" y="67">features</text><text x="600" y="67">features</text>
<text x="120" y="116">shared layers</text><text x="360" y="116">one model</text>
<text x="526" y="108">click</text><text x="526" y="123">model</text><text x="600" y="108">watch</text><text x="600" y="123">model</text><text x="674" y="108">eng.</text><text x="674" y="123">model</text>
<text x="53" y="165">click</text><text x="119" y="165">watch</text><text x="185" y="165">eng.</text><text x="360" y="165">one head</text>
<text x="526" y="165">P(click)</text><text x="600" y="165">P(watch)</text><text x="674" y="165">P(eng.)</text>
<text x="119" y="211">blend 0.5 / 0.3 / 0.2</text><text x="360" y="211">P(positive)</text><text x="600" y="211">blend 0.5 / 0.3 / 0.2</text>
<text x="120" y="244">train: 3 losses, weighted sum</text><text x="360" y="244">train: 1 loss on 1 label</text><text x="600" y="244">train: 3 models, separately</text>
</g>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="120" y="264">loss weights 2.0 / 3.3 / 50.0</text><text x="360" y="264">label = (click AND watch&gt;30s)</text><text x="360" y="282">OR engagement</text><text x="600" y="264">no shared layers</text>
</g>
<g stroke="var(--mute)" stroke-width="1.5" fill="none" marker-end="url(#arr-2-3-1)">
<path d="M120 76 V92"/><path d="M53 128 V144"/><path d="M119 128 V144"/><path d="M185 128 V144"/><path d="M53 174 V190"/><path d="M119 174 V190"/><path d="M185 174 V190"/>
<path d="M360 76 V92"/><path d="M360 128 V144"/><path d="M360 174 V190"/>
<path d="M600 76 L528 92"/><path d="M600 76 V92"/><path d="M600 76 L672 92"/><path d="M526 128 V150"/><path d="M600 128 V150"/><path d="M674 128 V150"/><path d="M526 172 V190"/><path d="M600 172 V190"/><path d="M674 172 V190"/>
</g>
</svg>
<figcaption>Approaches 1 and 3 both blend three predictions at serving. They differ in training: one model with shared layers, against three separate models. Approach 2 turns the three signals into one label before training.</figcaption>
</figure>

**The shared model and its shapes.** This system uses design 1. Its model is DCNv2, a network with two paths that model feature interactions (See 5.3.2). Here only the shapes matter.

| Step | Input | Output |
|---|---|---|
| Features | one user-video pair | 300 numbers |
| Shared layers (DCNv2's two paths) | 300 numbers | 428 numbers |
| Click head | the 428 shared numbers | 1 score -> sigmoid -> P(click) |
| Watch head | the 428 shared numbers | 1 score -> sigmoid -> P(watch>30s) |
| Engagement head | the 428 shared numbers | 4 scores -> softmax -> P(none), P(like), P(share), P(rewatch) |
| Training loss | the 3 head losses | 1 number: `2.0 x L_click + 3.3 x L_watch + 50.0 x L_eng` |

- **Sigmoid and softmax.** A sigmoid turns one score into a probability between 0 and 1. A softmax turns several scores into probabilities that add up to 1 (See 2.1.2). So `P(any engagement) = 1 - P(none)` (See 5.5.1).
- **Heads are cheap.** The three heads have 428 + 428 + 428 x 4 = 2,568 parameters in total. A separate 428 -> 1024 -> 128 tower per task would need about 569,000 parameters each.
- **Unlike two-tower.** The retrieval model has two towers that meet only in a dot product (See 4.3.1). The ranker has one shared body and three small heads.

**Pros of multi-task (design 1)**

- **A metric per signal.** Each head keeps its own metric, so a conflict between signals shows early.
- **Tunable per task.** Each head has its own loss weight.
- **Tasks help each other.** Shared layers let one task help train another, as click and watch time do (See 2.3.2).
- **Keeps the serving blend.** The outputs are still blended at serving, with 0.5 / 0.3 / 0.2 (See 5.5.1). The balance can change by config, with no retrain.

**Cons of the other two**

- **Composite label loses information.** A click with 45 seconds and no engagement, and a click with 10 minutes and a share, get the same label. So the model can't learn that the second was worth more. A click watched for 5 seconds leaves no record at all. With one output there is no per-signal metric, and changing the rule means relabelling and retraining.
- **Ensemble trains apart.** The three models miss the links between the signals, and nothing enforces a trade-off during training.
- **Multi-task's own cost:** more complexity and more hyperparameters.

**At a glance**

| | 1. Multi-task | 2. Composite label | 3. Ensemble at inference |
|---|---|---|---|
| Models | 1, with shared layers and 3 heads | 1, with 1 head | 3, trained separately |
| Labels | 3 | 1 bit, made by a rule | 3 |
| Metrics per task | yes | no | yes |
| Change the balance of the signals | loss weights need a retrain; the serving blend is a config change | write a new rule, relabel the data, retrain | change the blend weights, no retrain |
| Main strength | per-task metrics show conflicts early; weights can be tuned | simplest: one loss, one head, domain logic in the label | each signal is optimized on its own |
| Main cost | more complexity and more hyperparameters | three signals become one bit | the models train apart and miss the relationships between signals |

- The blend weights 0.5 / 0.3 / 0.2 are a different set from the loss weights 2.0 / 3.3 / 50.0 (See 2.3.4).
- A fourth design, learning-to-rank, trains on a ranking metric directly (See 5.2.2). The label side of the same choice is in section 3 (See 3.2.2).

> PITFALL: Writing the composite rule as `watch>30%`. Earlier versions did. The threshold is 30 seconds, the same as the watch head's label. 30% would be a completion rate, which this system only monitors (See 3.2.3).

**Same idea elsewhere.** A store's ranker can keep one head each for click, add-to-cart and purchase, and blend them at serving by the value of each event (See 5.5.3).

#### Check yourself

1. Follow the impression (clicked, watched 45 seconds, no engagement) through the three designs. What labels, outputs and losses does each have?
2. Next quarter, engagement should count more in the final ranking. What must change under each design?

<details><summary>Answers</summary>

1. Multi-task: three labels (1, 1, none), one model, three outputs, three weighted losses added. Composite: one bit, (1 AND 1) OR 0 = 1, one output, one loss. Ensemble: three labels, three models, each with one output and one loss.
2. Multi-task: raise the engagement blend weight, a config change with no retrain. Composite: write a new rule, relabel and retrain. Ensemble: raise the engagement blend weight, also a config change.

</details>

*Source: core 1.4 (The Signal Combination Problem; Trade-off: MTL vs Composite Label); core 2.1 (Note on the label rates); core 2.4 (Multi-Task vs Composite Labels); core 4.1 (Approaches to Combining Signals); core 4.5 (Multi-Task Heads; Scoring at Serving Time); qa Q4, Q7, Q31; review R01 #8.*

### 2.3.2 Positive and negative transfer

**The question.** When does learning one task help another, and when do two tasks work against each other?

**Every task changes the same shared numbers.** Each task's gradient gives a change for the shared layers, and the update adds the changes of all tasks (See 2.1.1). So the question is whether the changes point the same way.

> EXAMPLE: A shared layer with only two numbers. The change each task's gradient gives them on two kinds of batch. The numbers are an illustration.
>
> | Batch | Task | Change to number 1 | Change to number 2 |
> |---|---|---|---|
> | videos the users are interested in | click | +0.4 | +0.3 |
> | | watch | +0.3 | +0.4 |
> | | sum | +0.7 | +0.7 |
> | short promo videos | click | +0.4 | +0.3 |
> | | engagement | -0.4 | -0.2 |
> | | sum | 0.0 | +0.1 |

- **Positive transfer (interest batch).** Interested users click more and watch longer. So both losses decrease when the shared numbers encode "this user likes this kind of video". The changes add up to +0.7 and +0.7, larger than either alone, so both tasks learn faster together.
- **Negative transfer (promo batch).** A short promo gets clicks from curiosity, but users leave early and don't engage. Click pushes such videos up, engagement pushes them down. On number 1 the changes cancel; on number 2 only +0.1 is left.
- **The cosine measures it.** The angle between two tasks' change arrows shows whether they agree. Its cosine is +1 for the same direction, 0 at a right angle, -1 for opposite. Here click and watch have 0.96, click and engagement -0.98. It works the same with many numbers (See 2.3.3).

<figure class="viz" id="viz-2-3-2-angle">
<div class="ctl"><label for="s232">Angle between the two tasks' steps</label><input type="range" id="s232" min="30" max="180" step="15" value="30"><output id="o232"></output></div>
<svg viewBox="0 0 720 292" role="img" aria-label="Two tasks' steps for two shared numbers drawn as arrows, with their sum and the cosine of the angle between them"></svg>
<figcaption>Illustration: each task's gradient gives a step for two shared numbers, drawn as an arrow, and the update is their sum. Past 90 degrees the cosine is negative, and part of each step points against the other. Past 120 degrees the sum is shorter than either step, and at 180 degrees the steps cancel.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-3-2-angle'),svg=f.querySelector('svg'),r=f.querySelector('#s232'),o=f.querySelector('#o232');
const O={x:230,y:236},L=130,a0=15*Math.PI/180,R=Math.PI/180;
const P=(a,l)=>({x:O.x+l*Math.cos(a),y:O.y-l*Math.sin(a)});
const mk=(id,c)=>`<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${c}"/></marker>`;
const lab=(p,a,txt,col)=>{const dx=Math.cos(a),dy=-Math.sin(a),an=dx>0.3?'start':dx<-0.3?'end':'middle';return `<text x="${(p.x+14*dx).toFixed(1)}" y="${(p.y+14*dy+5).toFixed(1)}" text-anchor="${an}" font-size="14" fill="${col}">${txt}</text>`};
const draw=()=>{const th=+r.value,t=th*R;o.textContent=th+' degrees';
const p1=P(a0,L),p2=P(a0+t,L),s={x:p1.x+p2.x-O.x,y:p1.y+p2.y-O.y},c=Math.cos(t),m=2*Math.cos(t/2);
const cs=(Math.abs(c)<0.005?0:c).toFixed(2);
const msg=th===180?'Opposite directions: the two steps cancel. Negative transfer.':th>90?'Negative cosine: part of each step points against the other. Negative transfer.':th===90?'Cosine 0: neither step adds to or takes away from the other.':'Positive cosine: the steps partly agree. Positive transfer.';
const sa=Math.atan2(O.y-s.y,s.x-O.x),q1=P(a0,34),q2=P(a0+t,34);
let g=`<defs>${mk('m232a','var(--c1)')}${mk('m232b','var(--c2)')}${mk('m232c','var(--ink)')}</defs>
<text x="8" y="22" font-size="15" fill="var(--ink)">Angle ${th} degrees. Cosine ${cs}. The sum is ${m.toFixed(2)} times one task's step.</text>
<text x="8" y="46" font-size="15" fill="var(--ink)">${msg}</text>
<path d="M${q1.x.toFixed(1)} ${q1.y.toFixed(1)} A34 34 0 0 0 ${q2.x.toFixed(1)} ${q2.y.toFixed(1)}" fill="none" stroke="var(--mute)"/>
<line x1="${O.x}" y1="${O.y}" x2="${p1.x.toFixed(1)}" y2="${p1.y.toFixed(1)}" stroke="var(--c1)" stroke-width="3" marker-end="url(#m232a)"/>
<line x1="${O.x}" y1="${O.y}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="var(--c2)" stroke-width="3" marker-end="url(#m232b)"/>`;
if(m>0.15)g+=`<line x1="${O.x}" y1="${O.y}" x2="${s.x.toFixed(1)}" y2="${s.y.toFixed(1)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#m232c)"/>`;
g+=lab(p1,a0-30*R,'click task','var(--c1)')+lab(p2,a0+t+30*R,'other task','var(--c2)');
if(m>0.5)g+=lab(s,sa,'sum: the update','var(--ink)');
g+=`<circle cx="${O.x}" cy="${O.y}" r="4" fill="var(--ink)"/>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Class imbalance decides who wins a conflict.** For a head with BCE, the gradient on one row's score is `p - y` (p the prediction, y the label). Call its size the push. A positive row pushes up by 1 - p. A negative row pushes down by p.

> EXAMPLE: One batch of 128 rows. Both heads predict p = 0.5 for every row. Engagement is treated as one yes or no label here.
>
> | | Click head | Engagement head |
> |---|---|---|
> | Positive rows | 64 (50%) | 2.56 (2%), on average |
> | Negative rows | 64 | 125.44 |
> | Push up from the positives, 1 - p = 0.5 each | 32 | 1.28 |
> | Push down from the negatives, p = 0.5 each | 32 | 62.72 |
> | Total push | 64 | 64 |

- **The total push is the same, 64.** The total gradient doesn't shrink with the positive rate, because negatives push too.
- **The push toward positives is 25 times weaker** for engagement: 1.28 against 32, the same ratio as 2.56 positives against 64.
- **So on promo videos the update follows click.** With equal weights, the model learns little about what an engagement positive looks like. Loss weights fix this (See 2.3.4).

**The pair is not fixed.** Click and engagement conflict on curiosity clicks. In data where the users who click are mostly the users who engage, the same pair shares the interest signal and helps each other.

**What goes wrong.** With equal weights, the click head's metrics improve while the engagement head's stay flat or get worse (See 2.3.3).

#### Check yourself

1. Walk through what a batch of promo videos does to the shared numbers, and why class imbalance makes it worse, using a batch of 128.
2. A teammate says negative transfer needs one common task and one rare task. What is wrong, and what does imbalance add?

<details><summary>Answers</summary>

1. Click pushes promo videos up (+0.4, +0.3), engagement pushes them down (-0.4, -0.2), so the sum is only (0.0, +0.1). The batch has 64 click positives and 2.56 engagement positives, so click's push toward its positives is 25 times stronger, and the update mostly follows click.
2. Negative transfer comes from labels that disagree on the same videos, so two tasks with equal rates can still conflict. Imbalance decides which side wins: the rare task's push toward its positives is smaller.

</details>

*Source: core 1.4 (Task Relationships: Positive vs Negative Transfer; Detecting negative transfer without reading curves); core 2.1 (Two different click rates); core 7.1 (Multi-Task Learning: Why Equal Weights Fail); qa Q6, Q29.*

### 2.3.3 Detecting negative transfer

**The question.** After 10 epochs, which measurements show that two tasks conflict, and how do you name the conflict?

> EXAMPLE: A model trained with equal loss weights. After 10 epochs the dashboard shows:
>
> | Sign | Click | Engagement |
> |---|---|---|
> | 1. Loss at epoch 1 -> epoch 10 | 0.50 -> 0.30 | 0.80 -> 0.75 |
> | 2. Recall on each task's own labels | 0.85 | 0.50 |
> | 3. Positive rows per batch of 128 | 64 | about 2.56 |

<figure class="viz" id="viz-2-3-3-signs">
<svg viewBox="0 0 720 222" role="img" aria-label="Three warning signs after 10 epochs with equal weights: the losses, recall per task, and positives per batch, for click and engagement">
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="8" y="18">1. Loss per task</text><text x="252" y="18">2. Recall per task</text><text x="496" y="18">3. Positives per batch</text></g>
<g font-size="13" fill="var(--mute)"><text x="8" y="36">epoch 1 and epoch 10</text><text x="252" y="36">on each task's own labels</text><text x="496" y="36">batch of 128 rows</text></g>
<g stroke="var(--line)"><line x1="232" y1="10" x2="232" y2="214"/><line x1="476" y1="10" x2="476" y2="214"/></g>
<g stroke="var(--mute)"><line x1="50" y1="190" x2="190" y2="190"/><line x1="50" y1="186" x2="50" y2="194"/><line x1="190" y1="186" x2="190" y2="194"/><line x1="262" y1="190" x2="466" y2="190"/><line x1="506" y1="190" x2="710" y2="190"/></g>
<line x1="50" y1="130" x2="190" y2="170" stroke="var(--c1)" stroke-width="3"/><circle cx="50" cy="130" r="4" fill="var(--c1)"/><circle cx="190" cy="170" r="4" fill="var(--c1)"/>
<line x1="50" y1="70" x2="190" y2="80" stroke="var(--c2)" stroke-width="3"/><circle cx="50" cy="70" r="4" fill="var(--c2)"/><circle cx="190" cy="80" r="4" fill="var(--c2)"/>
<g font-size="13" fill="var(--ink)"><text x="42" y="134" text-anchor="end">0.50</text><text x="198" y="174">0.30</text><text x="42" y="74" text-anchor="end">0.80</text><text x="198" y="84">0.75</text></g>
<g font-size="13" text-anchor="middle"><text x="120" y="168" fill="var(--c1)">click</text><text x="120" y="64" fill="var(--c2)">engagement</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="50" y="208">epoch 1</text><text x="190" y="208">epoch 10</text></g>
<rect x="290" y="71" width="56" height="119" fill="var(--c1)" fill-opacity="0.45"/><rect x="390" y="120" width="56" height="70" fill="var(--c2)" fill-opacity="0.6"/>
<rect x="530" y="70" width="56" height="120" fill="var(--c1)" fill-opacity="0.45"/><rect x="630" y="185.2" width="56" height="4.8" fill="var(--c2)" fill-opacity="0.6"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="318" y="64">0.85</text><text x="418" y="113">0.50</text><text x="558" y="63">64</text><text x="658" y="178">2.56</text></g>
<text x="658" y="158" font-size="13" fill="var(--c2)" text-anchor="middle">25x fewer</text>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="318" y="208">click</text><text x="418" y="208">engagement</text><text x="558" y="208">click</text><text x="658" y="208">engagement</text></g>
</svg>
<figcaption>The three warning signs after 10 epochs with equal loss weights. Panel 1 draws only epochs 1 and 10, the two values the example gives.</figcaption>
</figure>

**Three signs**

- **The losses diverge.** Click decreased by 0.20, 40% of its start. Engagement decreased by 0.05, about 6%. So click learns and engagement has stalled.
- **Recall per task diverges.** 0.85 for click, 0.50 for engagement. So the model ranks well for click only.
- **The gradients are imbalanced.** 64 against about 2.56 positives per batch, a ratio of 25. So the push toward engagement positives is about 25 times weaker (See 2.3.2).

**Name the pair, not the symptom.** Suppose click improves, watch time stays flat, and engagement gets worse. Watch time agrees with click (both carry the interest signal), so it is not in conflict. Its flat loss is a symptom of click dominance. The diagnosis is "click and engagement conflict".

**The fix follows the diagnosis**

- Raise the engagement weight and lower the click weight.
- Keep watch time at a medium weight.
- Don't raise the watch weight: its changes point the same way as click's, so it adds to the side that already dominates.
- Then watch the engagement loss. Oscillation means the weight is too high; a stall means too low (See 2.3.5).

> WEAK: Easy to confuse: the head that shows a symptom, and the pair of tasks that conflict. A flat or worse head is where a problem shows. The conflict is between the two tasks whose labels disagree on the same videos. Ask: which two tasks disagree, and which head has the largest push? Raising the symptom head's weight, here watch time, makes it worse.

**Without reading curves.** Three curves can be read by eye; a hundred can't (See 5.2.4).

- **Single-task baseline:** train each head alone once, and flag any head whose multi-task AUC is below its single-task AUC. AUC is the chance a head scores a random positive above a random negative (See 7.4.2).
- **Gradient cosine:** cheaper. A negative cosine between two tasks' gradients at the shared layer means they change it in opposite directions.

#### Check yourself

1. Walk through the three signs with the numbers. What does each one show?
2. A job site trains "applied" (common), "shortlisted" (less common) and "hired" (rare). Applied improves, shortlisted stays flat, hired gets worse. Which pair do you investigate, and which weight do you raise?

<details><summary>Answers</summary>

1. Losses: click fell 40%, engagement about 6%, so only click learns. Recall: 0.85 against 0.50, so the model ranks for click. Positives per batch: 64 against 2.56, so engagement's push toward its positives is 25 times weaker.
2. Applied and hired. Shortlisted is the symptom, like watch time. Raise the hired weight, lower the applied weight, keep shortlisted medium. A negative gradient cosine between applied and hired confirms it.

</details>

*Source: core 1.4 (Detecting Negative Transfer; Resolving Conflicts and Tuning Weights; Detecting negative transfer without reading curves); qa Q30, Q33, Q46.*

### 2.3.4 Task weighting strategies

**The question.** How should the three loss weights be set, and which part of the model should correct for the rare engagement positives?

> EXAMPLE: One batch of 128 rows at the training-set positive rates.
>
> | Head | Positive rate | Positive rows per batch |
> |---|---|---|
> | Click | 50% | 64 |
> | Watch>30s | 30% | 38.4 |
> | Engagement | 2% | 2.56 |

**Three strategies**

| Strategy | Weights | Effect on the batch | Cost |
|---|---|---|---|
| 1. Equal | 1 / 1 / 1 | engagement has 2.56 of 104.96 positives, 2.4% (3.8% against click alone), so the model barely learns it | fails under class imbalance |
| 2. Inverse frequency | 1 / positive rate: 1 / 0.50 = 2.0, 1 / 0.30 = 3.3, 1 / 0.02 = 50.0 | positives count 2.0 x 64 = 128, 3.3 x 38.4 = 126.7, 50.0 x 2.56 = 128, so engagement's share rises from 2.4% to about 33% | fixed: doesn't adapt as tasks converge at different speeds |
| 3. Loss-weighted (dynamic) | proportional to each head's current loss: 0.5 : 0.4 : 0.8 at epoch 1, 0.3 : 0.25 : 0.7 at epoch 5 | a head still behind gets more weight; engagement keeps the highest | a weight that grows too large makes its task oscillate (See 2.3.5) |

- **Why inverse frequency works from step 1.** It needs only the positive rates, which are known before training.
- **Where 50.0 comes from.** The 2% rate of any engagement, `P(any engagement) = 1 - P(none)`. At the 5% end of the range the weight would be 1 / 0.05 = 20.0 (See 2.3.5).

<figure class="viz" id="viz-2-3-4-inverse">
<div class="ctl"><button type="button" id="b234e">Equal weights</button><button type="button" id="b234i">Inverse-frequency weights</button></div>
<div class="ctl"><label for="s234">Engagement positive rate</label><input type="range" id="s234" min="2" max="5" step="1" value="2"><output id="o234"></output></div>
<svg viewBox="0 0 720 236" role="img" aria-label="Positive rows per batch of 128 for each head, the loss weight, and the weighted positives, under equal or inverse-frequency weights"></svg>
<figcaption>Weighted positives count each positive row as many times as its head's loss weight. With equal weights at 2%, engagement has 2.56 of them against 64 for click. Inverse frequency makes the three bars about equal at any engagement rate.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-3-4-inverse'),svg=f.querySelector('svg'),r=f.querySelector('#s234'),o=f.querySelector('#o234'),be=f.querySelector('#b234e'),bi=f.querySelector('#b234i');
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

> PITFALL: Writing the loss-weighted rule as weight = 1 / loss. An earlier lesson did. It is backwards: the slowest task would get the smallest weight. The rule is weight = loss. Uncertainty weighting ends at 1 / loss on purpose, for a different reason (See 2.3.6).

**One correction for rare positives, not two.** pos_weight is one number passed to a head's BCE loss. It counts every positive row of that head N times (See 5.4.3).

- **Task weight:** multiplies a head's whole loss, positives and negatives. Works between heads.
- **pos_weight:** multiplies only the positive rows inside one head. Works within it.
- **Both fix the same problem, so using both fixes it twice.** The usual pos_weight at 2% is 98 / 2 = 49. With the task weight of 50 on top, one engagement positive counts about 50 x 49 = 2,450 times.

<figure class="viz" id="viz-2-3-4-twice">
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

> FIXED: Earlier versions taught inverse-frequency task weights and pos_weight as two separate fixes and never said which to use. Together they count an engagement positive about 2,450 times instead of about 50. The running example now uses task weights only.

**Loss weights are not serving weights.**

| | Loss weights (training) | Blend weights (serving) |
|---|---|---|
| Values | 2.0 / 3.3 / 50.0 | 0.5 / 0.3 / 0.2 |
| Decide | what the model learns | how the three outputs combine into one score |
| Set by | class balance, then retuned from the losses | business value, then picked by A/B test |
| Changing one | needs a retrain | is a config change |
| Needs first | nothing | calibrated head outputs (See 5.5.2) |

> PITFALL: Using 0.5 / 0.3 / 0.2 as the loss weights too. Earlier versions did. The rare engagement head would get the smallest weight, 0.2 against 0.5 for click, which makes the equal-weights failure worse.

#### Check yourself

1. Using a batch of 128, why do equal weights leave engagement almost unlearned, and what do 2.0 / 3.3 / 50.0 change?
2. A store's purchase head has 1% positives. What is its inverse-frequency weight? If the team also sets the default pos_weight, how many times does one purchase positive count?

<details><summary>Answers</summary>

1. Engagement has 2.56 of 104.96 positives, 2.4%, so the update follows click and watch. With the weights, positives count 128, 126.7 and 128, about equal, and engagement's share rises to about one third.
2. 1 / 0.01 = 100. The default pos_weight is 99 / 1 = 99, so one positive counts 100 x 99 = 9,900 times. Pick one of the two.

</details>

*Source: core 1.4 (Task Weighting Strategies; One correction for rare positives, not both); core 4.2 (Training); core 4.7 (Handling class imbalance inside a task: pos_weight); core 7.1 (Multi-Task Learning: Why Equal Weights Fail); qa Q32, Q34, Q37, Q49; review R01 #8, R02 #20.*

### 2.3.5 Over-weighting, and the order to try strategies

**The question.** What does a task weight that is too high look like, how is it different from a learning rate that is too high, and in which order should the strategies be tried?

> EXAMPLE: The engagement weight is raised to 100, twice its inverse-frequency value of 50.
>
> | Epoch | Engagement loss | Click loss |
> |---|---|---|
> | 18 | decreases fast, and the parameters pass the minimum | smooth |
> | 19 | increases, because the next step goes back past the minimum | smooth |
> | 20 | decreases again, and the cycle repeats | smooth |

**Why only engagement oscillates**

- The optimizer moves each parameter by learning rate x gradient (See 2.1.1). So the engagement part of each step is `lr x 100 x dL_eng`, twice its size at weight 50.
- A step that big passes the minimum. The next step points back and passes it again. So the engagement loss goes up and down.
- The click part is `lr x 2.0 x dL_click`, unchanged, so the click loss stays smooth.

<figure class="viz" id="viz-2-3-5-bowl">
<div class="ctl"><label for="w235">Engagement weight</label><input type="range" id="w235" min="0" max="2" step="1" value="2"><output id="ow235"></output></div>
<div class="ctl"><label for="l235">Learning rate</label><input type="range" id="l235" min="0" max="2" step="1" value="1"><output id="ol235"></output></div>
<svg viewBox="0 0 720 296" role="img" aria-label="Eight update steps on a bowl-shaped loss for the click head and the engagement head, at the chosen learning rate and engagement weight"></svg>
<figcaption>Illustration: each head adjusts one parameter on a bowl-shaped loss, from the same start. Each dot is the parameter after one update, and each update moves it by learning rate x task weight x slope. Weight 100 makes only the engagement head jump across the bottom. A 2x learning rate makes both heads jump.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-3-5-bowl'),svg=f.querySelector('svg'),rl=f.querySelector('#l235'),rw=f.querySelector('#w235'),ol=f.querySelector('#ol235'),ow=f.querySelector('#ow235');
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

*Source: core 1.4 (Over-Weighting: the oscillation failure mode; Choosing Between Them; Resolving Conflicts and Tuning Weights); core 7.1 (Decision: fixed inverse-frequency loss weights); qa Q36, Q46, Q49.*

### 2.3.6 Weighting at scale: many heads

**The question.** The recipe so far sets three weights by hand. What changes at about a hundred heads?

The full treatment is in the ranking stage (See 5.2.4). This topic gives the reasons and a map.

**Why the recipe breaks**

- **Too many weights.** A hundred weights can't be set by hand or swept by A/B tests. A loss weight acts only in training, so each A/B arm would need its own trained model. A/B tests tune blend weights instead.
- **Too many curves.** A hundred loss curves can't be read by eye, so the monitoring of 2.3.5 doesn't scale.
- **Too many pairs.** 100 x 99 / 2 = 4,950 pairs of tasks might conflict.

**Each job of a weight gets its own tool**

| Problem | Tool |
|---|---|
| Losses in different units | divide each loss by its own running mean, or use an automatic weighting method |
| Priority between heads | a few weight tiers, set by hand |
| Rare positives inside a head | pos_weight, or inverse-frequency task weights, not both (See 2.3.4) |
| Two heads with gradients in opposite directions | architecture: MMoE, PLE, or gradient surgery |
| Business trade-off | the serving blend, a config change with no retrain |

- **Weights fix scale, not conflict.** A weight only decides which task's gradient is the bigger part of each update. MMoE gives each task its own gate over several expert networks, so conflicting tasks use different experts and stop updating the same parameters.
- **The units problem in one number.** If the watch head predicted raw seconds with mean squared error (MSE), the three losses would read 0.31, 156 and 0.49. The watch head would be 99.5% of the total, only because of its units (See 5.2.4).
- **Uncertainty weighting goes the other way.** It learns one weight per head, ending at about 1 / loss. Loss-weighting reads a high loss as "behind, give more weight". Uncertainty weighting reads it as "hard to predict, give less weight".

#### Check yourself

1. Why does the three-task recipe break at a hundred heads? Count the pairs, and say why loss weights can't be tuned by A/B test.
2. In a 60-head ranker, two heads' gradients have a negative cosine. A teammate proposes raising one weight. What does that change, and what removes the conflict?

<details><summary>Answers</summary>

1. Too many weights to set by hand; each A/B arm would need its own trained model, since a loss weight acts only in training; too many curves to read; and 4,950 pairs that might conflict.
2. It only makes that head's gradient the bigger part of each update, so one task gains at the other's cost and the conflict stays. An architecture such as MMoE removes it, because the heads can use different experts.

</details>

*Source: core 1.4 (Multi-Task Weighting at Scale (Many Heads)); review R02 #16, #17, #18.*

### 2.3.7 Temperature does not balance tasks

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

<figure class="viz" id="viz-2-3-7-levels">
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

1. **Where temperature lives.** InfoNCE divides each similarity by T before one softmax (See 2.2.6). Lowering T from 1.0 to 0.07 raised the positive's share from 35% to 54%. That softmax belongs to one task.
2. **The ranking heads have none.** Click and watch use a sigmoid with BCE. The engagement head's softmax takes its four scores straight from a dense layer, with no temperature parameter.
3. **Even a knob inside the task wouldn't help.** Suppose something doubled the engagement gradient. With equal weights, its push toward positives grows from 1.28 to 2.56, against 32 for click (See 2.3.2). Click is still 12.5 times stronger.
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

*Source: core 1.4 (Temperature Does NOT Balance Tasks); core 1.3 (Temperature Parameter); qa Q35.*

#### What to remember

- Three designs: multi-task (shared layers, three heads), a composite label, or three models blended at serving. This system uses multi-task, so each signal keeps its own metric.
- Tasks whose labels agree help each other (click and watch). Tasks whose labels disagree, like click and engagement on promo videos, push the shared layers in opposite directions.
- With equal weights, the push toward engagement positives is about 25x weaker than toward click: 2.56 against 64 positives per batch of 128. Name a conflict by its pair; a flat head like watch time can be a symptom.
- Loss weights 2.0 / 3.3 / 50.0 are 1 / positive rate. They are not the serving blend 0.5 / 0.3 / 0.2. Correct rare positives once: task weights or pos_weight, never both (about 2,450x).
- One task oscillating means its weight is too high; every task oscillating means the learning rate. Start with inverse frequency.
- Temperature can't balance tasks. At about 100 heads, normalization, tiers, automatic methods and architecture replace hand-set weights; weights fix scale, not conflict.
