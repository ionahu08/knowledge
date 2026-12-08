## 2.3 Multi-task learning and signal combination

Module 1.2 showed that click, watch time and engagement each fail as the only training signal (See 1.2.1). So the ranking model must learn all three. Module 2.2 trained the retrieval model on one signal with one loss. This module asks how one model learns three signals at once. It comes after 2.1 and 2.2 because the answer is about gradients: how much each task's loss changes the parameters that the tasks share. The module first compares three ways to combine the signals. Next it shows when tasks help or hurt each other, and how to detect a conflict. Then it sets the loss weights and shows what a weight set too high does. It ends with a fix that does not work: temperature. Section 5 applies all of this to the ranker's own heads (See 5.2).

### 2.3.1 The combination problem and three approaches

**The question.** The ranking model must learn from three signals: click, watch time and engagement. What are the ways to turn three signals into one model, and which one does this system use?

There are three ways: one model with three heads, one model with one combined label, or three separate models. This system uses the first. All three approaches start from the same labels.

Each training row is one impression: one video shown to one user. The label pipeline records three facts about it.

> EXAMPLE: The three labels of one impression, and how often each is positive in the training set.
>
> | Signal | Label | Positive rate in the training set |
> |---|---|---|
> | Click | clicked or not | 50% |
> | Watch time | watched more than 30 seconds (watch>30s) or not | 30% of impressions, which is 60% of clicks |
> | Engagement | none, like, share or rewatch | 2-5% have any engagement |
>
> The 50% is the click rate after negative downsampling, which keeps one non-click per click. The product's real click rate is 8.5% (See 3.1.2). Watch time and engagement need a click first, so their rates cannot exceed the click rate.

Now follow one impression through each approach. The user clicked, watched 45 seconds, and did not like, share or rewatch.

1. **Multi-task learning.** The label pipeline keeps all three labels: click 1, watch>30s 1, engagement none. One model reads the features through shared layers. Three output heads read the shared layers. A head is a small final layer that turns the shared numbers into one task's prediction. Each head has its own loss, and the trainer adds the three losses with explicit loss weights.
2. **Composite label.** The label pipeline combines the three signals into one bit with a hand-written rule: `positive = (click AND watch>30s) OR engagement`. Here (1 AND 1) OR 0 = 1, so the impression is a positive. The model has one head and one loss, binary cross-entropy (BCE).
3. **Ensemble at inference.** Three separate models train on the three labels, each on its own. At serving, a weighted sum turns their three predictions into one score, for example `0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x P(any engagement)`.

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

**The shared model and its shapes.** Approach 1 is the design this system uses. Its ranking model is DCNv2, a network with two paths that model feature interactions (See 5.3.2). Here only the shapes matter.

| Step | Input | Output |
|---|---|---|
| Features | one user-video pair | 300 numbers |
| Shared layers (DCNv2's two paths) | 300 numbers | 428 numbers |
| Click head | the 428 shared numbers | 1 score -> sigmoid -> P(click) |
| Watch head | the 428 shared numbers | 1 score -> sigmoid -> P(watch>30s) |
| Engagement head | the 428 shared numbers | 4 scores -> softmax -> P(none), P(like), P(share), P(rewatch) |
| Training loss | the 3 head losses | 1 number: `2.0 x L_click + 3.3 x L_watch + 50.0 x L_eng` |

A sigmoid turns one score into a probability between 0 and 1. A softmax turns several scores into probabilities that add up to 1 (See 2.1.2). The engagement head predicts four classes. So its probability of any engagement is `P(any engagement) = 1 - P(none)` (See 5.5.1).

Compare this with the two-tower model of retrieval (See 4.3.1). That model has two separate towers that meet only in a dot product. The ranking model has one shared body and three small heads. The heads are cheap: 428 + 428 + 428 x 4 = 2,568 parameters in total. A separate 428 -> 1024 -> 128 tower for each task would need about 569,000 parameters per task.

**What each approach gives and costs.**

| | 1. Multi-task | 2. Composite label | 3. Ensemble at inference |
|---|---|---|---|
| Models | 1, with shared layers and 3 heads | 1, with 1 head | 3, trained separately |
| Labels | 3 | 1 bit, made by a rule | 3 |
| Metrics per task | yes | no | yes |
| Change the balance of the signals | loss weights need a retrain; the serving blend is a config change | write a new rule, relabel the data, retrain | change the blend weights, no retrain |
| Main strength | per-task metrics show conflicts early; weights can be tuned | simplest: one loss, one head, domain logic in the label | each signal is optimized on its own |
| Main cost | more complexity and more hyperparameters | three signals become one bit | the models train apart and miss the relationships between signals |

**What goes wrong with the composite label.** Three signals become one bit, so information is lost. Two impressions show it.

- Impression A: clicked, watched 45 seconds, no engagement. The rule gives a positive.
- Impression B: clicked, watched 10 minutes, and shared. The rule also gives a positive.

The model gets the same label for both. So it cannot learn that B was worth more. A third impression, clicked and watched for 5 seconds, is not a positive, so the label keeps no record of that click. The composite also hides the task-level metrics. With one output, the team cannot tell whether the model learns engagement, or whether it has stopped learning watch time. Changing the rule later means relabelling the data and retraining.

**What goes wrong with the ensemble.** The three models train apart, so they miss the relationships between the signals. In a shared model, one task can help train another, as click and watch time do (See 2.3.2). The ensemble also has no way to enforce a trade-off between the signals during training.

**The rule.** This system uses multi-task learning. Its three benefits outweigh its extra complexity. Each signal keeps its own metric. A conflict between signals shows early. The weights can be tuned per task. The three outputs are still blended at serving, with weights 0.5 / 0.3 / 0.2 (See 5.5.1). So approach 1 keeps the serving blend of approach 3 and adds the shared layers. The blend weights are a different set from the loss weights 2.0 / 3.3 / 50.0 (See 2.3.4). A fourth approach, learning-to-rank, trains on a ranking metric directly (See 5.2.2). The label side of the same choice is in section 3 (See 3.2.2).

> PITFALL: Writing the composite rule as `watch>30%`. Earlier versions of this knowledge base did. The threshold is 30 seconds of watching, the same as the watch head's label. A 30% threshold would be a completion rate, which this system tracks only as a monitoring metric (See 3.2.3).

> KEY: This system trains one model with shared layers and three heads, one per signal. Each head keeps its own metric, and the serving blend combines the three outputs later.

**Same pattern elsewhere.** An online store's ranker can keep one head each for click, add-to-cart and purchase on one shared model. At serving it blends the three by the value of each event (See 5.5.3). In general, when several signals measure different steps toward value, one head per signal keeps a metric for each step.

#### Check yourself

1. Follow one impression through the three approaches: the user clicked, watched 45 seconds, and did not engage. What labels does each approach store, how many outputs does it produce, and how many losses does it compute?
2. A job site has three signals: "applied", "shortlisted" and "hired". A teammate proposes one label: positive = hired OR (applied AND shortlisted). What does the site gain, and what can it no longer see?
3. Next quarter the business wants engagement to count more in the final ranking. What must change under each approach?

<details><summary>Answers</summary>

1. Multi-task stores three labels: click 1, watch>30s 1, engagement none. One model computes the shared layers once, three heads produce three outputs, and three weighted losses are added. The composite label stores one bit: (1 AND 1) OR 0 = 1, a positive. One head produces one output, with one loss. The ensemble stores three labels, and three separate models each produce one output with one loss.
2. The site gains simplicity: one head, one loss, and its idea of a good match is written into the label. It loses information, because a hire and a shortlisted application get the same label. It also loses the per-signal metrics, so it cannot tell which signal the model fails on. Changing the rule later needs relabelled data and a retrain.
3. Multi-task: raise the engagement weight in the serving blend. That is a config change with no retrain, and the loss weights stay as they are. Composite label: write a new rule, relabel the data and retrain. Ensemble: raise the engagement blend weight, which is also a config change.

</details>

*Source: core 1.4 (The Signal Combination Problem; Trade-off: MTL vs Composite Label); core 2.1 (Note on the label rates); core 2.4 (Multi-Task vs Composite Labels); core 4.1 (Approaches to Combining Signals); core 4.5 (Multi-Task Heads; Scoring at Serving Time); qa Q4, Q7, Q31; review R01 #8.*

### 2.3.2 Positive and negative transfer

**The question.** One model learns three tasks through shared layers. When does learning one task help another, and when do two tasks work against each other?

Tasks help each other when their labels agree on the same videos. They work against each other when their labels disagree. Both happen because every task changes the same shared numbers.

The shared layers are numbers that every head reads. Each task's gradient gives a change for those numbers, and the update adds the changes of all tasks (See 2.1.1). So the question is whether the changes point the same way.

> EXAMPLE: A shared layer with only two numbers. The table shows the change each task's gradient gives them on two kinds of batch. The numbers are an illustration.
>
> | Batch | Task | Change to number 1 | Change to number 2 |
> |---|---|---|---|
> | videos the users are interested in | click | +0.4 | +0.3 |
> | | watch | +0.3 | +0.4 |
> | | sum | +0.7 | +0.7 |
> | short promo videos | click | +0.4 | +0.3 |
> | | engagement | -0.4 | -0.2 |
> | | sum | 0.0 | +0.1 |

The two batches give two outcomes.

1. **Interest batch.** Users who are interested click more and watch longer. So the click loss and the watch loss both decrease when the shared numbers encode "this user likes this kind of video". Their changes point the same way, and the sum, +0.7 and +0.7, is larger than either change. Each task's update moves the shared numbers in a direction that also lowers the other task's loss. This is positive transfer: both losses improve together, and faster than either would alone.
2. **Promo batch.** A short promo video gets clicks from curiosity and little engagement, because users leave early. The click gradient changes the shared numbers so that videos like this score higher. The engagement gradient changes them so that videos like this score lower. On number 1 the two changes cancel, and on number 2 only +0.1 is left. This is negative transfer: the two tasks' gradients point in opposite directions.

The figure draws each change as an arrow.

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

The angle between two arrows shows whether two tasks agree. Its cosine puts that into one number: +1 when the arrows point the same way, 0 at a right angle, and -1 when they point in opposite directions. In the table, click and watch have a cosine of 0.96, and click and engagement have -0.98. Real shared layers hold far more numbers than two, and the cosine works the same way (See 2.3.3).

**Class imbalance makes the conflict worse.** The two tasks in the promo conflict are not equal in size. In the training set, 50% of rows are click positives and 2% are engagement positives. The 50% is the training-set rate after negative downsampling, and the product's rate is 8.5% (See 3.1.2).

One fact about the gradient is needed to count the effect. Take a head that outputs a probability p and is trained with BCE. For one row, the gradient of the loss with respect to the head's score is `p - y`, where y is the label. Call the size of this gradient the push. A positive row (y = 1) has a push of 1 - p, and the update raises its score. A negative row (y = 0) has a push of p, and the update lowers its score.

> EXAMPLE: One batch of 128 rows. Suppose both heads predict p = 0.5 for every row. Engagement is treated here as one yes or no label: any engagement, or none.
>
> | | Click head | Engagement head |
> |---|---|---|
> | Positive rows | 64 (50%) | 2.56 (2%), on average |
> | Negative rows | 64 | 125.44 |
> | Push up from the positives, 1 - p = 0.5 each | 32 | 1.28 |
> | Push down from the negatives, p = 0.5 each | 32 | 62.72 |
> | Total push | 64 | 64 |

Read the table in two steps.

1. The total push is 64 for both heads. So the total gradient does not shrink with the positive rate, because negatives push too.
2. The push toward predicting a positive is 32 for click and 1.28 for engagement. That is 25 times weaker, the same ratio as 64 positives against 2.56. Class imbalance shrinks this part.

Now combine the two facts. With equal loss weights, the click head's push toward its positives is 25 times stronger than the engagement head's push toward its own. So on promo videos, where the two tasks disagree, the update follows click. The model learns little about what an engagement positive looks like. Loss weights fix this (See 2.3.4).

**The rule.** Tasks whose labels agree on the same videos share a signal, so a shared model helps both. Click and watch time share the interest signal. Tasks whose labels disagree on the same videos have gradients in opposite directions. Click and engagement disagree on videos that people click from curiosity. The same pair can transfer positively in other data. Suppose the users who click a video are mostly the users who engage with it. Then click and engagement share the interest signal too. Class imbalance decides which task a conflict favours. Without weighting, the rare task's push toward its positives is about 25 times weaker.

**What goes wrong.** With equal weights, the model learns click and watch time and learns almost nothing about engagement. The click head's metrics improve, while the engagement head's stay flat or get worse. The next topic shows how to detect this (See 2.3.3).

> KEY: Two tasks help each other when their labels agree on the same videos, and work against each other when the labels disagree. With equal weights, the push toward engagement positives is 25 times weaker than toward click positives, so the update follows click in every conflict. The total gradient is not 25 times smaller.

#### Check yourself

1. Walk through what happens to the shared numbers on a batch of short promo videos. Then explain why class imbalance makes it worse, using the counts for a batch of 128.
2. An online store's model has a click head with 50% positives in its training set and a purchase head with 1%. In a batch of 200 rows, both heads predict 0.5 for every row. Compute each head's push up, push down and total push. Which push is weaker, and by how much?
3. A teammate says that negative transfer needs one common task and one rare task. What is wrong with the claim, and what does class imbalance add?

<details><summary>Answers</summary>

1. The click gradient changes the shared numbers so that promo videos score higher, because users clicked them. The engagement gradient changes them so that promo videos score lower, because users did not engage. In the example the changes are (+0.4, +0.3) and (-0.4, -0.2), and their sum is only (0.0, +0.1). A batch of 128 has 64 click positives and 2.56 engagement positives. So the click head's push toward its positives is 25 times stronger, and with equal weights the update mostly follows click.
2. Click: 100 positives push up 100 x 0.5 = 50, and 100 negatives push down 50, for a total of 100. Purchase: 2 positives push up 2 x 0.5 = 1, and 198 negatives push down 99, for a total of 100. The totals are equal. The push toward predicting a purchase is 1 against 50 for click, so it is 50 times weaker.
3. Negative transfer comes from labels that disagree on the same videos, such as clicks without engagement on promo videos. So two tasks with equal positive rates can still conflict. Class imbalance decides which side the conflict favours. The rare task's push toward its positives is smaller, so the update follows the common task.

</details>

*Source: core 1.4 (Task Relationships: Positive vs Negative Transfer; Detecting negative transfer without reading curves); core 2.1 (Two different click rates); core 7.1 (Multi-Task Learning: Why Equal Weights Fail); qa Q6, Q29.*

### 2.3.3 Detecting negative transfer

**The question.** A multi-task model has trained for 10 epochs. Which measurements show that two tasks conflict, and how do you name the conflict correctly?

Three measurements show it: the losses, recall per task, and the count of positives per head. Name the conflict by the pair of tasks whose labels disagree.

> EXAMPLE: A model trained with equal loss weights. After 10 epochs the training dashboard shows:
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

Read the signs one at a time.

1. **The losses diverge.** The training job logs each head's loss every epoch. Both losses start high. The click loss decreased by 0.20, which is 40% of its start. The engagement loss decreased by 0.05, about 6%. So the click task learns, and the engagement task has stalled.
2. **Recall per task diverges.** The evaluation job computes recall separately on each task's labels. Click reaches 0.85 and engagement 0.50. So the model ranks well for click and poorly for engagement.
3. **The gradients are imbalanced.** Count the positive rows per batch for each head: 64 for click and about 2.56 for engagement. The ratio is 25. So the push toward engagement positives is about 25 times weaker (See 2.3.2). The signal that shows the shared layers what an engagement positive looks like is too weak to change them much.

**Name the root cause precisely.** A third head makes the reading harder. Suppose the dashboard shows that click improves, watch time stays flat, and engagement gets worse. Watch time looks like a problem. But watch time shares the interest signal with click, so its labels agree with click's labels. Watch time does not conflict with click. Its flat loss is a symptom of click dominance. The cause is the conflict between click and engagement, made worse by the 25x imbalance. The correct diagnosis is "click and engagement conflict". "Watch time conflicts" names a symptom.

The fix follows from the diagnosis.

1. Raise the weight on engagement, the rare task in the conflict, and lower the weight on click.
2. Keep watch time at a medium weight, because it does not conflict with click.
3. Do not raise the watch weight. Watch time's changes point the same way as click's, so a larger watch weight adds to the side that already dominates. The conflict gets worse.

Then watch the engagement loss. Oscillation means the new weight is too high, and a stall means it is too low (See 2.3.5).

> WEAK: These two are easy to confuse: the head that shows a symptom, and the pair of tasks that conflict. A head whose loss is flat or worse is where a problem shows. The conflict is between the two tasks whose labels disagree on the same videos, here click and engagement. The test questions: which two tasks disagree on the same videos, and which head has the largest push? Raising the weight on the symptom head, here watch time, makes the conflict worse.

**Detecting it without reading curves.** Three loss curves can be read by eye, and a hundred cannot. Two checks then replace the curves (See 5.2.4).

1. Train a single-task model for each head once. Flag any head whose AUC in the multi-task model is below its own single-task AUC. AUC is the chance that a head scores a random positive above a random negative (See 7.4.2).
2. A cheaper check computes the cosine between two tasks' gradients at the shared layer, as in the figure of 2.3.2. A negative value means the two tasks change the shared layer in opposite directions.

#### Check yourself

1. Walk through the three signs with the numbers. What does each one measure, and what does it show here?
2. A job site trains three heads: "applied" (common), "shortlisted" (less common) and "hired" (rare). After training, applied improves, shortlisted stays flat, and hired gets worse. Which pair of tasks do you investigate first, and which weight do you raise?
3. A ranker's click loss improves, its watch loss stays flat, and its engagement loss gets worse. A teammate concludes that watch time conflicts with the other tasks, and raises the watch weight. What is wrong, and what should happen instead?

<details><summary>Answers</summary>

1. Sign 1 compares the losses over training. Click decreased from 0.50 to 0.30, which is 40%, while engagement decreased from 0.80 to 0.75, about 6%. So only click is learning. Sign 2 compares recall on each task's labels: 0.85 for click against 0.50 for engagement, so the model ranks for click. Sign 3 counts positive rows per batch of 128: 64 against about 2.56, a ratio of 25. So the push toward engagement positives is about 25 times weaker.
2. Applied and hired, the common task and the rare task. The pattern matches click and engagement: the common task improves, the rare task gets worse, and the middle task stays flat as a symptom. Raise the weight on hired, lower the weight on applied, and keep shortlisted at a medium weight. The gradient cosine between applied and hired at the shared layer confirms the conflict if it is negative.
3. Watch time shows the symptom. Its labels agree with click's, so it does not conflict with click. The conflict is between click and engagement, and click's push is 25 times stronger. Raising the watch weight adds to the click side and makes the conflict worse. Raise the engagement weight and lower the click weight instead.

</details>

*Source: core 1.4 (Detecting Negative Transfer; Resolving Conflicts and Tuning Weights; Detecting negative transfer without reading curves); qa Q30, Q33, Q46.*

### 2.3.4 Task weighting strategies

**The question.** The total loss adds the three head losses, each multiplied by a loss weight. How should the weights be set? And which part of the model should correct for the rare engagement positives?

Set the weights by inverse frequency, one over each head's positive rate: 2.0, 3.3 and 50.0. Correct the rare positives once, with these task weights or with pos_weight inside the heads, and never with both.

> EXAMPLE: One batch of 128 rows at the training-set positive rates.
>
> | Head | Positive rate | Positive rows per batch |
> |---|---|---|
> | Click | 50% | 64 |
> | Watch>30s | 30% | 38.4 |
> | Engagement | 2% | 2.56 |

**Strategy 1: equal weights.** The total loss is `L_total = L_click + L_watch + L_eng`. The batch has 64 + 38.4 + 2.56 = 104.96 positive rows. Engagement has 2.56 of them, which is 2.4%. Against click alone it is 2.56 of 66.56, or 3.8%. So with equal weights, engagement positives are only about 2-4% of the positive rows. The push toward each head's positives grows with these counts (See 2.3.2). So the model learns click and watch time, and learns almost nothing about engagement. Equal weights fail under class imbalance.

**Strategy 2: inverse frequency.** Each weight is one over the head's positive rate.

```
weight = 1 / positive_rate

click        1 / 0.50 = 2.0
watch        1 / 0.30 = 3.3
engagement   1 / 0.02 = 50.0

L_total = 2.0 x L_click + 3.3 x L_watch + 50.0 x L_eng
```

Follow the weights through the batch.

1. The trainer multiplies each head's loss by its weight. So every row of that head, positive or negative, counts weight times.
2. The click positives now count 2.0 x 64 = 128. The watch positives count 3.3 x 38.4 = 126.7. The engagement positives count 50.0 x 2.56 = 128.
3. So each head's positives count about as much as a whole batch of 128. Engagement's share rises from 2.4% to about 33%.

The figure shows both settings. The slider moves the engagement rate across its 2-5% range.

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

Inverse frequency needs only the positive rates. These are known from the data before training, so the weights correct the imbalance from the first step. Their cost: the weights are fixed, so they do not adapt as the tasks converge at different speeds.

The 50.0 comes from the 2% rate of any engagement. The engagement head predicts four classes, and the 2% counts every row whose class is not none: `P(any engagement) = 1 - P(none)`. At the 5% end of the engagement range, the weight would be 1 / 0.05 = 20.0 (See 2.3.5).

**Strategy 3: loss-weighted (dynamic).** Each weight is proportional to the head's current loss. A head whose loss is still high gets more weight, so the updates do more to bring that loss down.

| | Click loss | Watch loss | Engagement loss | Weights |
|---|---|---|---|---|
| Epoch 1 | 0.5 | 0.4 | 0.8 | 0.5 : 0.4 : 0.8 |
| Epoch 5 | 0.3 | 0.25 | 0.7 | 0.3 : 0.25 : 0.7 |

From epoch 1 to epoch 5, the click loss decreased the most, so the click weight decreased the most. Engagement still has the highest loss, so it keeps the highest weight. The weights adapt without manual tuning. Their cost: a weight that grows too large makes its task oscillate (See 2.3.5).

> PITFALL: Writing the loss-weighted rule as weight = 1 / loss. An earlier lesson in this knowledge base did. It is backwards: a head with a high loss would get a low weight, so the slowest task would get the smallest share of each update. The loss-weighted rule is weight = loss. A different method, uncertainty weighting, ends at 1 / loss on purpose (See 2.3.6).

**One correction for rare positives, not two.** A second tool also targets rare positives: pos_weight. It is one number passed to a head's BCE loss, and it counts every positive row of that head N times (See 5.4.3). The two tools act at different levels.

- A task weight multiplies a head's whole loss, positives and negatives alike. It works between heads.
- pos_weight multiplies only the positive rows inside one head. It works within that head.

Both tools exist to correct the same rare-positive problem. So using both corrects it twice. The usual pos_weight is negatives / positives, which is 98 / 2 = 49 at 2% positives. With the task weight of 50 on top, one engagement positive counts about 50 x 49 = 2,450 times.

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

So pick one configuration:

| Configuration | Task weights | pos_weight |
|---|---|---|
| Running example | 2.0 / 3.3 / 50.0, by inverse frequency | none, in any head |
| Alternative | set by priority only | inside each head |

pos_weight belongs to BCE, and the engagement head is a softmax. So in the alternative, the engagement head uses a per-class weight in its cross-entropy loss instead.

> FIXED: Earlier versions of this knowledge base taught inverse-frequency task weights and pos_weight as two separate fixes for rare positives, and never said which one to use. Used together, they count an engagement positive about 2,450 times instead of about 50. The running example now uses task weights only, and pos_weight belongs to the alternative.

**Loss weights are not serving weights.** The ranking model has a second set of weights. At serving, a blend turns the three predictions into one score, with weights 0.5 / 0.3 / 0.2 (See 5.5.1). The two sets do different jobs.

| | Loss weights (training) | Blend weights (serving) |
|---|---|---|
| Values | 2.0 / 3.3 / 50.0 | 0.5 / 0.3 / 0.2 |
| Decide | what the model learns | how the three outputs combine into one score |
| Set by | class balance, then retuned from the losses | business value, then picked by A/B test |
| Changing one | needs a retrain | is a config change |
| Needs first | nothing | calibrated head outputs (See 5.5.2) |

> PITFALL: Using 0.5 / 0.3 / 0.2 as the loss weights too. Earlier versions of this knowledge base did. As loss weights they give the rare engagement head the smallest weight, 0.2 against 0.5 for click. That makes the equal-weights failure worse.

**The rule.** Start from inverse frequency, so the rarest head gets the largest weight. Correct rare positives once: by task weights or by pos_weight, never both. Keep the loss weights separate from the serving blend weights.

> KEY: The loss weights 2.0 / 3.3 / 50.0 are 1 / positive rate. They already correct the rare positives, so no pos_weight is added on top. They are a different set from the serving blend 0.5 / 0.3 / 0.2.

#### Check yourself

1. Walk through why equal weights leave engagement almost unlearned, using the positive rows in a batch of 128. Then show what the weights 2.0 / 3.3 / 50.0 change.
2. An online store trains a click head and a purchase head. Purchases are 1% of its training rows. What inverse-frequency weight does the purchase head get? The team also sets the default pos_weight inside the purchase head. How many times does one purchase positive count?
3. A teammate copies the serving blend 0.5 / 0.3 / 0.2 into the training loss. How much weaker is the push toward engagement positives than toward click positives, compared with equal weights?

<details><summary>Answers</summary>

1. A batch of 128 has 64 click positives, 38.4 watch positives and 2.56 engagement positives. With equal weights, engagement has 2.56 of the 104.96 positives, which is 2.4%. So the update mostly follows click and watch time. With inverse-frequency weights, the counts become 2.0 x 64 = 128, 3.3 x 38.4 = 126.7 and 50.0 x 2.56 = 128. Each head's positives now count about the same, and engagement's share rises to about one third.
2. The task weight is 1 / 0.01 = 100. The default pos_weight is negatives / positives = 99 / 1 = 99. With both, one purchase positive counts 100 x 99 = 9,900 times. Pick one: the task weight of 100 with no pos_weight, or pos_weight 99 with a task weight set by priority only.
3. With the blend as loss weights, click positives count 0.5 x 64 = 32, and engagement positives count 0.2 x 2.56 = 0.512. That is 62.5 times weaker. With equal weights it was 64 against 2.56, which is 25 times weaker. So the blend weights make the imbalance worse, because the rarest head gets the smallest weight.

</details>

*Source: core 1.4 (Task Weighting Strategies; One correction for rare positives, not both); core 4.2 (Training); core 4.7 (Handling class imbalance inside a task: pos_weight); core 7.1 (Multi-Task Learning: Why Equal Weights Fail); qa Q32, Q34, Q37, Q49; review R01 #8, R02 #20.*

### 2.3.5 Over-weighting, and the order to try strategies

**The question.** What does a task weight that is too high look like in training? How do you tell it from a learning rate that is too high? And in which order should the three weighting strategies be tried?

A weight that is too high makes that one task's loss oscillate, while the other tasks stay smooth. A learning rate that is too high makes every task oscillate. Try inverse frequency first, and loss-weighting only when it fails.

> EXAMPLE: The engagement weight is raised to 100, twice its inverse-frequency value of 50. The training log shows:
>
> | Epoch | Engagement loss | Click loss |
> |---|---|---|
> | 18 | decreases fast, and the parameters pass the minimum | smooth |
> | 19 | increases, because the next step goes back past the minimum | smooth |
> | 20 | decreases again, and the cycle repeats | smooth |

The mechanism, step by step:

1. The optimizer moves each parameter by learning rate x gradient (See 2.1.1). The total loss multiplies the engagement head's loss by 100. So the engagement part of each step is `lr x 100 x dL_eng`, twice its size at a weight of 50.
2. A step that is too large passes the minimum. The parameters end up on the far side, where the engagement loss is higher again.
3. The next step points back and again goes too far. So the engagement loss increases and decreases from epoch to epoch: it oscillates.
4. The click part of each step is `lr x 2.0 x dL_click`, which did not change. So the click loss stays smooth.

This is the failure of a learning rate that is too high, for one task only. The figure shows it on a simple bowl-shaped loss. Start at weight 100, then lower the weight, then raise the learning rate.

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

**Telling the two causes apart.** The learning rate multiplies every task's step. A task weight multiplies one task's step. So the symptom points to the cause.

| What oscillates | Cause | Fix |
|---|---|---|
| one task's loss, while the others stay smooth | that task's weight is too high | lower that weight, for example 100 -> 50 -> 30 |
| every task's loss | the learning rate is too high | lower the learning rate |

With dynamic weights, cap the largest weight instead. Lowering the learning rate also stops a one-task oscillation, but it slows every task to fix one. The opposite error exists too. An engagement loss that still stalls after a change has a weight that is too low, so raise it, for example from 30 to 50.

> WEAK: These two are easy to confuse: a task weight that is too high and a learning rate that is too high. Both show up as "the loss oscillates". The test is how many tasks oscillate. In one recorded case, the engagement weight was 20.0 and only the engagement loss oscillated after epoch 15, and the first diagnosis blamed the learning rate. One task oscillating points to that task's weight. Every task oscillating points to the learning rate.

**The order to try strategies.** Loss-weighting cannot run at step 0, because before training starts there are no loss values. So the workflow starts with inverse frequency, in three steps.

1. **Before training: inverse frequency.** The positive rates are known from the data, and the losses are not known yet. The weights are static, easy to script, and correct the imbalance from the first step.
2. **During training: watch each task's loss.** Keep inverse frequency while the losses stay stable, and add nothing. Switch to loss-weighting when one task's loss gets worse while the others improve. Loss-weighting adapts every epoch.
3. **Weekly batch retrain: inverse frequency again.** It is simpler and reproducible, and it works when no tasks conflict.

> EXAMPLE: The team sets the engagement weight by inverse frequency at the 5% end of the range: 1 / 0.05 = 20.0. After training, the engagement loss oscillates. The first fix stays with inverse frequency and lowers the weight from 20.0 to 10.0. The team switches to loss-weighting only if engagement is still bad.

**The rule.** Escalate only when the simpler strategy has failed. Dynamic weighting adds a failure of its own, the oscillation above. So loss-weighting is held in reserve, and inverse frequency ships.

> KEY: The learning rate scales every task's step, and a task weight scales one task's step. So one oscillating task points to its weight, and all tasks oscillating point to the learning rate.

#### Check yourself

1. Walk through what the weight 100 does to the engagement head's steps between epochs 18 and 20. Why does the click loss stay smooth?
2. A store's ranker has a click head and a purchase head. After a change, the purchase loss oscillates while the click loss converges. A teammate proposes halving the learning rate. What do you do instead, and why?
3. A new ranking model is about to be trained for the first time. A teammate wants loss-weighting from the start. What is the problem, and what should the first run use?

<details><summary>Answers</summary>

1. The engagement part of each step is learning rate x 100 x the engagement gradient, twice its size at weight 50. At epoch 18 a step passes the minimum, so the loss decreases fast and the parameters end up on the far side. At epoch 19 the step points back and passes the minimum again, so the loss increases. At epoch 20 the same happens in the first direction, and the oscillation continues. The click part of each step is learning rate x 2.0 x the click gradient, which did not change. So the click loss stays smooth.
2. Only one task oscillates, so the cause is the purchase head's task weight. Lower that weight, for example by half, and retrain. Halving the learning rate would also stop the oscillation, but it would slow the click head too, and the click head was training fine.
3. At step 0 there are no loss values, so loss-weighting has nothing to compute the weights from. The first run uses inverse frequency, 1 / positive rate, because the positive rates are known from the data. Switch to loss-weighting only if the per-task losses diverge during training.

</details>

*Source: core 1.4 (Over-Weighting: the oscillation failure mode; Choosing Between Them; Resolving Conflicts and Tuning Weights); core 7.1 (Decision: fixed inverse-frequency loss weights); qa Q36, Q46, Q49.*

### 2.3.6 Weighting at scale: many heads

**The question.** The recipe so far sets three loss weights by hand. What changes when one model has about a hundred heads?

The three-task recipe stops working at about a hundred heads. Normalization, weight tiers, automatic methods and architecture take over from hand-set weights. The full treatment is in the ranking stage, where the heads live (See 5.2.4). This topic gives the reasons and a map.

The recipe breaks for three countable reasons.

1. A hundred weights cannot be set by hand or swept by A/B tests. A loss weight takes effect only in training, so every A/B arm would need its own trained model. A/B tests tune blend weights instead.
2. A hundred loss curves cannot be read by eye. So the monitoring step of 2.3.5 does not scale.
3. A hundred heads form 100 x 99 / 2 = 4,950 pairs. So about 5,000 pairs of tasks might conflict.

Each job that one weight used to do gets its own tool.

| Problem | Tool |
|---|---|
| Losses in different units | divide each loss by its own running mean, or use an automatic weighting method |
| Priority between heads | a few weight tiers, set by hand |
| Rare positives inside a head | pos_weight, or inverse-frequency task weights, not both (See 2.3.4) |
| Two heads with gradients in opposite directions | architecture: MMoE, PLE, or gradient surgery |
| Business trade-off | the serving blend, a config change with no retrain |

The table holds the main point. A weight can fix a difference in scale between losses. It cannot fix a conflict. A weight only decides which task's gradient is the larger part of each update to the shared layers. MMoE is a design with several expert networks and a gate for each task. The gates route conflicting tasks to different experts. So the two tasks no longer update the same parameters.

One number shows the units problem. Suppose the watch head predicted raw seconds with mean squared error (MSE), instead of the yes or no watch>30s label. The three losses would read 0.31, 156 and 0.49. So the watch head would be 99.5% of the total, only because of its units (See 5.2.4).

One automatic method connects back to 2.3.4. Uncertainty weighting learns one weight per head, and each weight ends at about 1 / loss. So a head whose loss stays high gets less weight. That is the opposite direction of the loss-weighted strategy, where weight = loss. The two methods treat a high loss in opposite ways. Under loss-weighting, a high loss marks a task that is behind, so it gets more weight. Under uncertainty weighting, a high loss marks a task that the model cannot predict, so it gets less weight.

#### Check yourself

1. Walk through why the three-task recipe breaks at a hundred heads. Count the pairs, and say why loss weights cannot be tuned by A/B test.
2. A store's ranker has 60 heads. The gradients of two heads have a negative cosine at the shared layer. A teammate proposes raising one of the two weights. What does that change, and which kind of tool removes the conflict?

<details><summary>Answers</summary>

1. A hundred weights are too many to set by hand. Each A/B arm for a loss weight needs its own trained model, because a loss weight acts only in training. A hundred loss curves are too many to read. And a hundred heads form 100 x 99 / 2 = 4,950 pairs that might conflict. So normalization, weight tiers, automatic methods and architecture replace hand-set weights.
2. A higher weight only makes that head's gradient the larger part of each update to the shared layers. One task gains at the other's cost, and the conflict stays. An architecture such as MMoE removes it, because the two heads can use different experts and stop updating the same parameters.

</details>

*Source: core 1.4 (Multi-Task Weighting at Scale (Many Heads)); review R02 #16, #17, #18.*

### 2.3.7 Temperature does not balance tasks

**The question.** Engagement is rare, and a lower temperature makes a softmax sharper. Can a lower temperature fix the imbalance between the engagement task and the click task?

No. Temperature works inside one task, and the imbalance is between tasks. Also, the ranking heads have no temperature parameter to turn.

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

Follow the tempting fix step by step.

1. **Where temperature lives.** In retrieval, InfoNCE divides each similarity score by T before one softmax (See 2.2.6). In the example of 2.2.6, lowering T from 1.0 to 0.07 raised the positive's share from 35% to 54%. That softmax belongs to one task.
2. **What the ranking heads compute.** The click and watch heads use a sigmoid with BCE. The engagement head uses a softmax over four classes: none, like, share and rewatch. Its four scores come straight from a trained dense layer, with no temperature parameter. So there is nothing to lower.
3. **Suppose a knob existed anyway.** Grant a change inside the engagement task that doubles its gradient. The total still adds this head as `w_eng x gradient_eng`. Use the batch of 2.3.2, with equal weights. Engagement's push toward its positives grows from 1.28 to 2.56, against 32 for click. Click is still 12.5 times stronger.
4. **What the task weight does.** The weights 2.0 and 50.0 multiply the same pushes: 2.0 x 32 = 64 for click and 50.0 x 1.28 = 64 for engagement. Now the two are equal. So the task weight is the multiplier that sets each task's share of the total.

**The rule.** Use temperature when one task's softmax is too flat to separate the positive from close negatives. Use task weights when one task dominates the others. Reaching for the wrong one wastes a tuning cycle: the team trains a new model, and the problem is still there.

> WEAK: These two are easy to confuse: temperature and task weight. Both change the size of a gradient, so both can look like a fix for a weak task. They act at different levels. Temperature changes how the scores inside one softmax compare with each other. A task weight changes how much one task's loss counts against the other tasks' losses. The test question: at which level is the problem? A softmax that cannot separate a positive from its negatives points to temperature. A loss that barely changes while another task's loss improves points to the task weights.

> KEY: Temperature acts inside one softmax, and only retrieval's InfoNCE has one. A task weight is the multiplier that one head's loss carries into the total. Task imbalance is between tasks, so only task weights fix it.

#### Check yourself

1. Walk through why lowering a temperature cannot give the engagement task a larger share of the total update. Use the pushes 32 and 1.28 from the batch in 2.3.2.
2. Name the knob for each problem. (a) A retrieval model's softmax gives the clicked video only 35%, because its score is barely above the negatives' scores. (b) In a store's ranker, the purchase head's loss barely changes while the click head's loss improves.
3. The engagement head ends in a softmax. A teammate proposes lowering its temperature to help the rare engagement classes. What is wrong with the proposal?

<details><summary>Answers</summary>

1. The total adds each task as task weight x gradient. With equal weights, engagement's push toward its positives is 1.28 against 32 for click. A change inside the engagement task that doubled its gradient would give 2.56 against 32. So click would still be 12.5 times stronger. Only the multiplier between tasks changes the ratio: with weights 2.0 and 50.0, both pushes become 64.
2. (a) Temperature. The problem is inside one softmax, where the scores sit too close together. Lowering T, for example from 1.0 to 0.07, raises the clicked video's share, as in 2.2.6. (b) Task weights. The problem is between two tasks. Raise the purchase head's weight, for example by inverse frequency.
3. The head has no temperature to lower. Its four scores come straight from a trained dense layer, and its softmax has no temperature parameter. Even a change inside the head that doubled its gradient would leave click 12.5 times stronger, as in question 1. The knob that changes this head's share of the total is its task weight.

</details>

*Source: core 1.4 (Temperature Does NOT Balance Tasks); core 1.3 (Temperature Parameter); qa Q35.*

#### What to remember

- Three designs combine three signals: one model with shared layers and three heads (multi-task), one model on a composite label `positive = (click AND watch>30s) OR engagement`, or three separate models blended at serving. This system uses multi-task.
- Tasks whose labels agree on the same videos help each other, such as click and watch time. Tasks whose labels disagree, such as click and engagement on promo videos, change the shared layers in opposite directions.
- The training-set positive rates are 50% / 30% / 2%. With equal weights, the push toward engagement positives is about 25x weaker than toward click positives: 2.56 against 64 per batch of 128. The total gradient is not 25x smaller.
- Name a conflict by its pair of tasks: "click and engagement conflict". A flat or worse head, such as watch time, can be a symptom.
- The inverse-frequency loss weights are 2.0 / 3.3 / 50.0. They are not the serving blend weights 0.5 / 0.3 / 0.2.
- Correct rare positives once: task weights or pos_weight, never both. Both together would count an engagement positive about 2,450 times.
- One task oscillating means its weight is too high (100 -> 50 -> 30). Every task oscillating means the learning rate is too high. Start with inverse frequency, and switch to loss-weighting only when the losses diverge.
- Temperature acts inside one softmax and does not exist in the ranking heads, so it cannot balance tasks. At about 100 heads, normalization, tiers, automatic methods and architecture replace hand-set weights (See 5.2.4).
