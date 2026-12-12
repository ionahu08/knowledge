## A5.3 Ranking architecture: DCNv2 and alternatives

Module A5.2 fixed what the ranker predicts: three heads for click, watch>30s and engagement, trained with one weighted loss. This module builds the network under those heads. It first compares the families of models that can rank, and Wide and Deep, which DCNv2 replaced. Topic A5.1.3 showed why the ranker cannot reuse the retrieval model. Its user and video features meet only in a dot product, and the ranker needs feature interactions. A feature interaction is a combination of features that predicts more than each feature alone. The ranker scores only about 100 candidates, so its latency budget allows a network that multiplies its inputs together. That network is DCNv2. Its cross path builds products of features explicitly, and its deep path learns combinations in ReLU units. The module also shows how the two paths are joined, which normalization keeps training stable, and when a simpler architecture is enough.

**Builds on:** the three heads and their shared layers (See A5.2.1), and why the two-tower model is not the ranker (See A5.1.3).

**Background:** activations, normalization and regularization (See B1.2, B1.3, B1.4).

### A5.3.1 Model families: LR, trees, random forest, GBDT and neural networks

**The question.** Any model that maps features to a probability can rank. Which families are common, how do bagging and boosting differ, and when does each family fit?

Five families are common: logistic regression (LR), one decision tree, random forest, gradient-boosted decision trees (GBDT) and neural networks. They differ in three things: how interactions arise, which inputs they accept, and how they are updated. This system must embed 500M user IDs and 3B video IDs and train continually. Only a neural network does both, so the ranker is a network, DCNv2.

> EXAMPLE: Suppose a click depends on user_age x video_length: young users click short videos. Each family handles this interaction in its own way.
>
> | Family | How it can use user_age x video_length |
> |---|---|
> | LR | only if an engineer adds the product as a hand-made cross feature, because LR's logit is a weighted sum of its inputs |
> | One decision tree | a root-to-leaf path such as "age < 25 AND length < 60 s" is a conjunction rule, and its leaf holds the click rate of those rows |
> | Random forest | many deep trees of this kind, each on a different sample of rows, averaged |
> | GBDT | shallow trees added one after another, each correcting the errors of the trees before it |
> | Neural network | learns it from embeddings and ReLU units, with no list; DCNv2's cross path builds the product explicitly (See A5.3.4) |
>
> The rule "age < 25 AND length < 60 s" is an illustration.

| Family | How interactions arise | Strengths | Weaknesses | Role here |
|---|---|---|---|---|
| Logistic regression (LR) | only through hand-made crosses (See A5.3.2) | fast; interpretable; convex; calibrated in the mean | no non-linearity; collinear features make the weights unstable | the baseline (See A1.5.1) |
| One decision tree | each root-to-leaf path is a conjunction rule | interpretable; needs no scaling or encoding; handles missing values | one tree overfits, and it changes with small changes in the data | not used alone |
| Random forest (bagging) | many deep trees, averaged | trees train in parallel; lower variance than one tree | keeps the bias of one tree; a large model | rare in ranking |
| GBDT or XGBoost (boosting) | shallow trees added in sequence | strong on dense tabular features | splits on raw values, so no embeddings for IDs, text or images; hard to update incrementally | feature transform (GBDT + LR, below); small or dense-feature tasks |
| Neural network | learned from embeddings | embeddings for 500M user IDs and 3B video IDs; sequences and content; continual training; several heads | needs much data; hard to inspect; more tuning | this system's ranker, DCNv2 |

**Bagging, step by step.** Random forest is the bagging family.

1. **The trainer** draws B bootstrap samples. A bootstrap sample draws rows from the training set with replacement, as many as the set holds.
2. **The trainer** fits one deep tree on each sample, independently, so the trees train in parallel. Random forest also samples a subset of features at each split.
3. **The forest** averages the outputs of its B trees at prediction time.
4. **The average** keeps the bias of one tree, because every tree has the same bias. The variance falls instead. Say one tree's prediction has variance sigma^2, and two trees' predictions have correlation rho. The average of B trees has variance `rho x sigma^2 + (1 - rho) x sigma^2 / B`.

With sigma^2 = 1 and rho = 0.5, the variance is 0.55 at 10 trees, 0.505 at 100 and 0.501 at 500. So it stops near rho x sigma^2 = 0.5, however many trees are added. Feature sampling makes the trees less alike, which lowers rho. At rho = 0.2, 100 trees give 0.208. The slider sets rho.

<figure class="viz" id="viz-A5-3-1-bagging">
<div class="ctl"><label for="r531">Correlation between trees, rho</label><input type="range" id="r531" min="0" max="5" step="1" value="4"><output id="o531"></output></div>
<svg viewBox="0 0 700 330" role="img" aria-label="Variance of an average of B trees against B on a logarithmic axis, for a chosen correlation rho; the curve falls toward the floor rho x sigma squared"></svg>
<figcaption>Variance of the forest's average, with one tree's variance sigma^2 = 1 (an illustration). More trees move the curve down to the dashed floor rho x sigma^2 and no further. Only a lower rho moves the floor.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-3-1-bagging'),svg=f.querySelector('svg'),r=f.querySelector('#r531'),o=f.querySelector('#o531');
const RH=[0,0.1,0.2,0.3,0.5,0.8],V=(p,B)=>p+(1-p)/B,X=B=>70+Math.log10(B)/Math.log10(500)*590,Y=v=>250-210*v,T=(x,y,t,a)=>`<text x="${x}" y="${y}" ${a}>${t}</text>`,f3=v=>String(+v.toFixed(4));
const draw=()=>{const p=RH[+r.value];o.textContent=p;
let s=T(8,22,`One tree: variance sigma^2 = 1. Correlation between two trees: rho = ${p}.`,'font-size="14" fill="var(--ink)"');
[0,0.25,0.5,0.75,1].forEach(v=>{s+=`<line x1="70" y1="${Y(v)}" x2="660" y2="${Y(v)}" stroke="var(--line)"/>`+T(62,Y(v)+5,v,'text-anchor="end" font-size="13" fill="var(--mute)"')});
[1,10,100,500].forEach(B=>{s+=`<line x1="${X(B)}" y1="250" x2="${X(B)}" y2="256" stroke="var(--mute)"/>`+T(X(B),272,B,'text-anchor="middle" font-size="13" fill="var(--mute)"')});
s+=T(365,292,'number of trees B (logarithmic axis)','text-anchor="middle" font-size="13" fill="var(--mute)"');
s+=`<line x1="70" y1="${Y(p)}" x2="660" y2="${Y(p)}" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 4"/>`;
let d='';for(let i=0;i<=120;i++){const B=Math.pow(500,i/120);d+=(i?'L':'M')+X(B).toFixed(1)+' '+Y(V(p,B)).toFixed(1)}
s+=`<path d="${d}" fill="none" stroke="var(--c1)" stroke-width="3"/>`;
[10,100,500].forEach(B=>{const v=V(p,B);s+=`<circle cx="${X(B)}" cy="${Y(v)}" r="5" fill="var(--c1)"/>`+T(B===500?X(B)-8:X(B)+8,Y(v)-10,f3(v),`${B===500?'text-anchor="end" ':''}font-size="13" fill="var(--ink)"`)});
s+=T(8,318,`Floor rho x sigma^2 = ${p}. 10 trees: ${f3(V(p,10))}. 100 trees: ${f3(V(p,100))}. 500 trees: ${f3(V(p,500))}.`,'font-size="14" fill="var(--c2)"');
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Boosting, step by step.** GBDT is the boosting family.

1. **The trainer** starts every row at one constant prediction, such as the mean target.
2. **The trainer** fits a new shallow tree to the negative gradient of the loss at the current predictions. For MSE that is the residual, target minus prediction.
3. **The trainer** adds the new tree's output, scaled by a shrinkage factor eta, to every row's prediction.
4. **The trainer** repeats steps 2 and 3. Each tree corrects what the trees before it got wrong.

> EXAMPLE: Three rows with targets 3, 5 and 10, MSE, eta = 0.5. The trees here are illustrations.
>
> | Round | Predictions | Residuals | Tree's leaf values | Training MSE |
> |---|---|---|---|---|
> | start | 6, 6, 6 | -3, -1, 4 | - | 8.67 |
> | tree 1: rows 1-2 against row 3 | 5, 5, 8 | -2, 0, 2 | -2, -2, 4 | 2.67 |
> | tree 2: row 1 against rows 2-3 | 4, 5.5, 8.5 | -1, -0.5, 1.5 | -2, 1, 1 | 1.17 |

Each round lowers the training error, so boosting mainly reduces bias. Each round also fits more of the noise in the training rows. So too many rounds overfit and raise the variance. Shrinkage, shallow trees, row and column subsampling, and early stopping on a validation set limit this. Early stopping ends training when the validation metric stops improving.

**Why GBDT is hard to update.** In the example, tree 2 was fit to the residuals that tree 1 left. New data that changes tree 1 also changes tree 2's targets. So a change to an early tree makes every later tree wrong, and new data means a refit or more trees appended. A neural network takes one more gradient step from its current weights.

**XGBoost and GBDT.** GBDT is the method. XGBoost (Chen and Guestrin 2016) is an implementation of it that adds four things.

1. Second-order steps: the split gain and the leaf weights use the first and second derivatives of the loss at each row.
2. A regularized objective: a penalty gamma per leaf plus 0.5 x lambda x the sum of squared leaf weights. A split is kept only if its gain exceeds gamma.
3. Sparsity-aware split finding: each split learns a default direction for rows with a missing value (See A3.3.4).
4. Shrinkage and column subsampling, against overfitting.

**Calibration by family.** A head is calibrated when its predicted probability matches the observed rate.

- LR trained on log loss with an intercept is calibrated in the mean on its training data. At the optimum, the intercept's gradient sum(p - y) is 0. So on 1,000 rows with 85 clicks, the predictions sum to 85, and their mean is 0.085.
- GBDT trained on log loss is usually close.
- Random forests average tree votes, which pulls their scores away from 0 and 1.
- Boosted trees trained on exponential loss (AdaBoost) show an S-shaped distortion. Platt scaling fixes it: `sigmoid(a x z + b)`, fit on held-out data (Niculescu-Mizil and Caruana 2005, check against the paper).
- Large neural networks can be over-confident (Guo et al. 2017, check against the paper).

In this system a larger distortion comes from negative downsampling and pos_weight, and these affect every family. The training set keeps one non-click per click, so its click rate is 50%, against 8.5% in the product (See A2.1.5). An LR trained on it is calibrated in the mean at 50%. So measure the reliability diagram for any family, and calibrate before the blend (See A7.5.3). A reliability diagram buckets the predictions and plots each bucket's mean prediction against its observed rate (See A7.5.2).

**GBDT + LR** (He et al. 2014, Facebook ads) uses trees to build features for an LR.

1. **Boosted trees** are trained in batch on the dense features.
2. **Each tree** sends the row to one leaf. The leaf index becomes a one-hot feature: one slot per leaf, with a 1 in the slot of that leaf.
3. **The row** becomes a binary list with one 1 per tree.
4. **An LR** is trained on that list. Each leaf is a learned conjunction rule, so the trees do the crossing and binning that LR cannot.

| Step | Input | Output (illustration: 3 trees of 4 leaves) |
|---|---|---|
| boosted trees, trained in batch | the row's dense features | 3 leaf indices: leaf 2, leaf 4, leaf 1 |
| one-hot per tree | 3 leaf indices | 12 numbers: [0,1,0,0, 0,0,0,1, 1,0,0,0], three of them 1 |
| LR, trained online | 12 numbers | 1 logit -> sigmoid -> P(click) |

Compare this with DCNv2. In DCNv2 the cross path builds the crosses from x_0 inside one network, trained end to end. In GBDT + LR the trees build the crosses, and the LR only weights the leaves. The paper reports normalized entropy (NE): the model's log loss divided by the log loss of always predicting the base rate. Lower is better. Relative to trees alone, NE was 96.58% for LR + trees and 99.43% for LR alone. The trees were retrained daily or every couple of days, and the LR was trained online in near real time. So the LR added the freshness that the trees lack.

**The rule.** Choose by the inputs and the update rate.

- Small data, or dense numeric features with no IDs: GBDT is the strong default, and LR is the baseline.
- High-cardinality IDs, sequences or content embeddings: a neural network, because trees cannot learn an embedding per ID.
- Frequent updates: LR or a neural network, which continue from their current weights. GBDT needs a refit.
- A tight CPU latency per row: LR, or a small GBDT, which needs one root-to-leaf walk per tree.

**Is linearity enough?** LR's logit is linear in the features. So a click that depends on user_age x video_length needs a hand-made cross. That is enough for a baseline. It is also enough when the inputs are already crosses, such as GBDT leaves or the wide part of Wide and Deep. In this system the useful crosses are not known in advance, and they change with the catalog. So the ranker learns them. More depth helps only while the validation metric improves, and the ranker's deep path has 4 layers.

**What goes wrong.**

- A GBDT ranker cannot give each of 3B video IDs its own learned weights, because it splits on raw values. So it cannot learn per-video taste from IDs.
- Adding trees to a random forest stops helping at the floor: at rho = 0.5, 500 trees give 0.501 against 0.505 for 100.
- Boosting without early stopping keeps lowering the training error and starts to fit noise.
- A head trained on downsampled data and fed raw into the blend is off by the downsampling, whatever its family.

> KEY: Bagging averages independent trees. The bias stays. The variance falls to rho x sigma^2 + (1 - rho) x sigma^2 / B, so only a lower rho lowers the floor. Boosting fits each tree to the negative gradient, scaled by eta. So it mainly lowers bias, and it overfits after too many rounds. This ranker is a neural network, because it must embed 500M users and 3B videos and update continually.

> PITFALL: Saying that boosting reduces both bias and variance. It mainly reduces bias. Each extra round also fits noise, so too many rounds raise the variance.

**Same pattern elsewhere.** The same choice appears wherever a model scores rows. A credit or fraud model on a few hundred dense numeric features fits GBDT, with LR as the baseline. A store's search ranker with millions of product IDs needs embeddings, so it needs a neural network. GBDT + LR is the ads case: trees refit every day or two, with an LR on top that updates in near real time. The general principle: the inputs, the update rate and the latency per row narrow the choice of family first.

#### Check yourself

1. Walk through one more boosting round on the three-row example, after tree 2. The predictions are 4, 5.5 and 8.5. A third tree puts rows 1 and 2 in one leaf and row 3 in the other. What are the residuals, the leaf values, the new predictions and the training MSE?
2. A bank scores loan applications from 200 dense numeric features, with no IDs, and retrains every month. A video app scores 3B videos for 500M users and retrains continually. Which family fits each, and why?
3. A random forest of 100 trees has rho = 0.5. A teammate proposes 1,000 trees to cut the variance. What do you expect, and what would lower it instead?

<details><summary>Answers</summary>

1. The residuals are 3 - 4 = -1, 5 - 5.5 = -0.5 and 10 - 8.5 = 1.5. The tree's leaf for rows 1 and 2 holds their mean residual, -0.75, and the leaf for row 3 holds 1.5. With eta = 0.5 the predictions become 3.625, 5.125 and 9.25. The residuals are then -0.625, -0.125 and 0.75. The training MSE is (0.3906 + 0.0156 + 0.5625) / 3 = 0.32, down from 1.17. The training error keeps falling, so watch the validation metric and stop when it stops improving.
2. The bank fits GBDT: small dense tabular data with no IDs, and a monthly refit is cheap. LR is its baseline. The video app needs a neural network: trees cannot learn an embedding per ID, and the app updates continually from current weights.
3. The variance goes from 0.5 + 0.5 / 100 = 0.505 to 0.5 + 0.5 / 1,000 = 0.5005. The floor is rho x sigma^2 = 0.5, so more trees cannot help. Lower rho instead: sample fewer features at each split, so the trees are less alike.

</details>

*Source: core A5.3 (Model Families for Ranking: LR, Trees, Ensembles, Neural Networks); core A7.5 (log loss, NE, reliability diagram, Platt scaling); core A2.1 (Note on the label rates); review R02 #47.*

### A5.3.2 Wide and Deep

**The question.** Wide and Deep has a wide part and a deep part. What does each part contribute, how do they train together, and how does DCNv2 replace the wide part?

Wide and Deep (Cheng et al. 2016, check against the paper) is one model whose two outputs add into one logit. The wide part memorizes crosses that an engineer listed. The deep part generalizes through embeddings. DCNv2 keeps the deep part and replaces the hand-listed crosses with a cross network that learns them.

> EXAMPLE: Three (user, video) pairs and one listed cross, `AND(user_top_category = cooking, video_category = cooking)`. A cross-product feature is 1 only when every listed condition holds.
>
> | Pair | The cross | Wide part | Deep part |
> |---|---|---|---|
> | a cooking fan and a cooking video, seen in many logged rows | 1 | the cross has its own weight, learned from those rows: memorization | embeddings of the user and the video |
> | a cooking fan and a baking video, with no rows for that cross | nobody listed it | no weight, so no help | nearby embeddings for cooking and baking give a sensible score: generalization |
> | two values with no real relation, whose embeddings happen to be near | nobody listed it | no weight | can give a high score: over-generalization |
>
> The baking video is an illustration.

The forward pass has four steps.

1. **The wide part**, a linear model, reads the raw features x and the listed crosses phi(x). It outputs one number, `w_wide . [x, phi(x)]`. Each cross has its own weight, learned only from the rows where that cross is 1.
2. **The deep part** turns the sparse features into embeddings, concatenates them with the dense features, and passes them through ReLU layers. Its last hidden layer, a_final, gets one weight per number, so the deep part also outputs one number, `w_deep . a_final`.
3. **The sum** adds the two numbers and a bias b into one logit.
4. **A sigmoid** turns the logit into the prediction: `P(y = 1 | x) = sigmoid(w_wide . [x, phi(x)] + w_deep . a_final + b)`.

Say the wide part gives 0.6 and the deep part -1.0, with b = 0. The logit is -0.4, so P = sigmoid(-0.4) = 0.401. The numbers are an illustration.

**Joint training.** Both parts train on one loss. Say the user clicked. Then the gradient of the loss at the logit is p - y = 0.401 - 1 = -0.599. That one gradient updates the wide weights and the deep weights in the same step. An ensemble differs: each model trains alone, and only the predictions are combined. Under joint training, the wide part needs crosses only for the cases the deep part gets wrong, so it can be small. The paper trains the wide part with FTRL and L1 regularization and the deep part with AdaGrad (check against the paper).

**Shapes.** For comparison, the table gives Wide and Deep the input and the deep path of this system's DCNv2.

| Step | Input | Output |
|---|---|---|
| wide part | the raw features x and k listed crosses, each 0 or 1; k is however many an engineer listed | 1 number |
| deep part: embeddings, then 300 -> 1,024 -> 512 -> 256 -> 128 | x_0: 300 numbers | a_final: 128 numbers |
| deep output weights | 128 numbers | 1 number |
| add both numbers and b | 2 numbers | 1 logit |
| sigmoid | 1 logit | P(click) |
| DCNv2, for comparison | x_0: 300 numbers | cross path 300 and deep path 128, concatenated into 428, then three heads |

<figure class="viz" id="viz-A5-3-2-widedeep">
<svg viewBox="0 0 720 352" role="img" aria-label="Left: Wide and Deep, where a wide part with hand-listed crosses and a deep MLP each give one number, which are added into one logit. Right: DCNv2, where a cross path with learned crosses and a deep path are concatenated into 428 numbers that feed three heads">
<defs><marker id="arr-5-3-2-wd" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<line x1="360" y1="8" x2="360" y2="344" stroke="var(--line)"/>
<text x="180" y="22" font-size="15" font-weight="700" fill="var(--ink)" text-anchor="middle">Wide and Deep</text>
<text x="540" y="22" font-size="15" font-weight="700" fill="var(--ink)" text-anchor="middle">DCNv2</text>
<rect x="95" y="34" width="170" height="30" rx="6" fill="var(--panel)" stroke="var(--line)"/>
<text x="180" y="54" font-size="13" fill="var(--ink)" text-anchor="middle">input features x</text>
<rect x="455" y="34" width="170" height="30" rx="6" fill="var(--panel)" stroke="var(--line)"/>
<text x="540" y="54" font-size="13" fill="var(--ink)" text-anchor="middle">x_0: 300 numbers</text>
<rect x="10" y="96" width="160" height="80" rx="6" fill="var(--c3)" fill-opacity="0.15" stroke="var(--c3)"/>
<text x="90" y="116" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Wide part</text>
<text x="90" y="136" font-size="13" fill="var(--ink)" text-anchor="middle">x and listed crosses</text>
<text x="90" y="154" font-size="13" fill="var(--mute)" text-anchor="middle">AND(cooking, cooking)</text>
<text x="90" y="170" font-size="13" fill="var(--ink)" text-anchor="middle">-&gt; 1 number</text>
<rect x="190" y="96" width="160" height="80" rx="6" fill="var(--c4)" fill-opacity="0.15" stroke="var(--c4)"/>
<text x="270" y="116" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Deep part</text>
<text x="270" y="136" font-size="13" fill="var(--ink)" text-anchor="middle">embeddings, MLP</text>
<text x="270" y="154" font-size="13" fill="var(--mute)" text-anchor="middle">300 -&gt; ... -&gt; 128</text>
<text x="270" y="170" font-size="13" fill="var(--ink)" text-anchor="middle">-&gt; 1 number</text>
<rect x="370" y="96" width="160" height="80" rx="6" fill="var(--c1)" fill-opacity="0.15" stroke="var(--c1)"/>
<text x="450" y="116" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Cross path</text>
<text x="450" y="136" font-size="13" fill="var(--ink)" text-anchor="middle">6 layers</text>
<text x="450" y="154" font-size="13" fill="var(--mute)" text-anchor="middle">crosses learned by W_l</text>
<text x="450" y="170" font-size="13" fill="var(--ink)" text-anchor="middle">-&gt; 300 numbers</text>
<rect x="550" y="96" width="160" height="80" rx="6" fill="var(--c4)" fill-opacity="0.15" stroke="var(--c4)"/>
<text x="630" y="116" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Deep path</text>
<text x="630" y="136" font-size="13" fill="var(--ink)" text-anchor="middle">embeddings, MLP</text>
<text x="630" y="154" font-size="13" fill="var(--mute)" text-anchor="middle">300 -&gt; ... -&gt; 128</text>
<text x="630" y="170" font-size="13" fill="var(--ink)" text-anchor="middle">-&gt; 128 numbers</text>
<rect x="105" y="206" width="150" height="32" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<text x="180" y="227" font-size="13" fill="var(--ink)" text-anchor="middle">add, plus b: 1 logit</text>
<rect x="455" y="206" width="170" height="32" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<text x="540" y="227" font-size="13" fill="var(--ink)" text-anchor="middle">concatenate: 428</text>
<rect x="105" y="264" width="150" height="30" rx="6" fill="var(--panel)" stroke="var(--line)"/>
<text x="180" y="284" font-size="13" fill="var(--ink)" text-anchor="middle">sigmoid -&gt; P(click)</text>
<rect x="440" y="264" width="200" height="30" rx="6" fill="var(--panel)" stroke="var(--line)"/>
<text x="540" y="284" font-size="13" fill="var(--ink)" text-anchor="middle">3 heads: 1, 1 and 4 logits</text>
<g stroke="var(--mute)" stroke-width="1.5" fill="none" marker-end="url(#arr-5-3-2-wd)"><path d="M150 64 L100 94"/><path d="M210 64 L260 94"/><path d="M510 64 L460 94"/><path d="M570 64 L620 94"/><path d="M90 176 L160 204"/><path d="M270 176 L200 204"/><path d="M450 176 L520 204"/><path d="M630 176 L560 204"/><path d="M180 238 V262"/><path d="M540 238 V262"/></g>
<text x="180" y="322" font-size="13" fill="var(--c3)" text-anchor="middle">crosses chosen by an engineer, before training</text>
<text x="180" y="340" font-size="13" fill="var(--c3)" text-anchor="middle">highest order: the longest listed cross</text>
<text x="540" y="322" font-size="13" fill="var(--c1)" text-anchor="middle">crosses chosen by the weights, in training</text>
<text x="540" y="340" font-size="13" fill="var(--c1)" text-anchor="middle">highest order: 7 with 6 layers</text>
</svg>
<figcaption>The two models share the deep MLP. They differ in the other path and in the join. Wide and Deep adds two numbers into one logit. DCNv2 concatenates two lists into 428 numbers for three heads.</figcaption>
</figure>

| | Wide and Deep | DCNv2 |
|---|---|---|
| Explicit crosses | AND features on raw sparse values, listed by hand | `x_{l+1} = x_0 * (W_l x_l + b_l) + x_l`, over every entry of x_0 (See A5.3.4) |
| Who picks the crosses | an engineer, before training | the weights W_l, during training |
| Highest order | the longest listed cross | layer count + 1: 7 with 6 layers (See A5.3.5) |
| A useful cross nobody listed | never learned | learned if the data supports it |
| Deep part | MLP over embeddings | MLP over embeddings |
| How the parts combine | the two logits are added | the cross and deep outputs are concatenated before the heads (See A5.3.8) |
| Training | joint, one loss | joint, one loss |

Without the deep part, the wide part is logistic regression with hand-made crosses. That is the working baseline that comes before any deep model (See A1.5.1).

**DeepFM: a factorization machine in place of the wide part.** DeepFM (Guo et al. 2017, check against the paper) sits between the two models. Its two parts read the same field embeddings, and their outputs add before one sigmoid: `y = sigmoid(y_FM + y_DNN)`. A field is one input feature, such as the video's category.

1. **The FM part** (factorization machine) has a bias, one weight per feature, and one dot product per pair of features: `y_FM = w0 + sum_i w_i x_i + sum_{i<j} <v_i, v_j> x_i x_j`. Each field has one active value, so x_i = 1. The pair term is then the sum of the dot products between every two field embeddings.
2. **The deep part** concatenates the same field embeddings and passes them through an MLP to one number, y_DNN. It learns higher-order interactions implicitly, as DCNv2's deep path does (See A5.3.7).
3. **The sum** y_FM + y_DNN goes through one sigmoid.

A pair of values that never occurred together in training still gets a pair weight. Each value's embedding is trained on every row where that value appears, so their dot product exists. The wide part has no weight for such a pair.

**The O(kn) trick.** Summed pair by pair, n fields with k-number embeddings cost O(k n^2). At 300 fields that is 44,850 pairs. The same sum equals `0.5 x sum over dims f of [ (sum_i v_if x_i)^2 - sum_i v_if^2 x_i^2 ]`, which costs O(kn).

> EXAMPLE: Three fields with k = 2: v_1 = [1, 2], v_2 = [3, 0], v_3 = [0, 1].
>
> | Method | Arithmetic | Result |
> |---|---|---|
> | pair by pair | v_1 . v_2 + v_1 . v_3 + v_2 . v_3 = 3 + 2 + 0 | 5 |
> | the trick | sums per dimension [4, 3]; sums of squares [10, 5]; 0.5 x ((16 - 10) + (9 - 5)) | 5 |

**Shared embeddings are DeepFM's main design choice.** Wide and Deep's wide part takes separate hand-made crosses. FNN pre-trains an FM and starts from its embeddings. DeepFM trains one embedding table for both parts, end to end, so it needs no hand-made crosses and no pre-training. The cost: an FM dot product needs every field embedded at the same size k. This system embeds IDs at 64 numbers and small categorical features at 2 to 15 numbers. So DeepFM here would need one k for all fields, or a projection per field. DCNv2 accepts mixed embedding sizes (Wang et al. 2021).

DeepFM's explicit crosses are pairs only, order 2. Higher orders exist only implicitly, in its MLP. The paper predicts one CTR, so using DeepFM for this system's three heads is a design extension that the paper does not cover.

**The rule.** Wide and Deep adds a memorizing wide part, with crosses an engineer lists, to a generalizing deep part. One loss trains both. DCNv2 keeps the deep part and learns the crosses, up to order 7 with 6 layers. DeepFM learns every pair with no list, but only pairs.

**What goes wrong.** A useful cross that nobody listed is never learned by the wide part. A cross with no training rows has no trained weight, so the wide part does not generalize to new combinations. The useful crosses also change with the catalog, so a hand-written list limits how fast the model adapts. The deep part alone can score an unrelated pair high, because nearby embeddings give similar scores. The paper adds the wide part for this reason (check against the paper).

> FIXED: An older comparison said that Wide and Deep "can't learn interactions automatically". Its deep part does learn interactions, implicitly. What it cannot learn is an explicit cross that nobody listed. DCNv2 was chosen because it needs no list.

> KEY: Wide and Deep adds two logits: a linear wide part over hand-listed crosses, which memorizes, and an MLP over embeddings, which generalizes. One loss trains both. DCNv2 keeps the MLP and replaces the list with cross layers that reach order 7 with 6 layers.

**Same pattern elsewhere.** An app store could list the cross AND(installed app = X, shown app = Y) for pairs it sees often. A deep part would cover the rest. That is the wide part's job: an exact weight for a frequent pair. In this system, DCNv2's cross path does the same job with no list (See A5.3.10). The general principle: a memorizing part gives exact weights to frequent combinations, and a generalizing part covers the rare ones.

#### Check yourself

1. Walk one cooking fan through Wide and Deep, for a cooking video and then a baking video. Which part supplies each score, and what does the wide part give for the baking video?
2. A music service builds Wide and Deep with the listed cross AND(user_top_genre = jazz, song_genre = jazz). A new genre, lo-fi jazz, launches. What does the wide part give a jazz fan for a lo-fi jazz song, and how would DCNv2 differ?
3. Take v_1 = [2, 0], v_2 = [1, 1] and v_3 = [0, 3]. Compute the FM pair term pair by pair, and with the trick. Why does DeepFM here need one embedding size for all fields?

<details><summary>Answers</summary>

1. For the cooking video, the cross AND(cooking, cooking) is 1. The wide part adds that cross's weight, learned from many logged rows, which is memorization. The deep part adds its own number from the embeddings. For the baking video, nobody listed AND(cooking, baking), so the wide part adds nothing for that pair. The deep part can still score it sensibly, because the embeddings for cooking and baking are near. That is generalization.
2. The lo-fi jazz cross was never listed, and it has no training rows. So the wide part gives it no weight. Only the deep part, through the embeddings, can score it. DCNv2's cross layers multiply the entries of x_0 with learned weights. So the data can teach a cross between the user's genre and the song's genre, and nobody has to list it.
3. Pair by pair: v_1 . v_2 = 2, v_1 . v_3 = 0, v_2 . v_3 = 3, so the sum is 5. With the trick, the sums per dimension are [3, 4] and the sums of squares are [5, 10]. Then 0.5 x ((9 - 5) + (16 - 10)) = 5. A dot product needs two lists of the same length. This system embeds IDs at 64 numbers and small categories at 2 to 15. So DeepFM would need one k for every field, or a projection per field.

</details>

*Source: core A5.3 (Wide and Deep, and How DCNv2 Differs; DeepFM Internals: the FM Part and the Deep Part; Ranking Stage: Why DCNv2 Over Wide & Deep?; DCNv2 vs Alternatives); core A1.4 (A Working Baseline First); review R02 #44, R02 #47.*

### A5.3.3 DCNv2 overview


**The question.** What does the ranking network look like from its input to its three predictions? What is the shape of the data at each step?

The ranker is DCNv2, short for Deep & Cross Network v2 (Wang et al. 2021). It runs two paths side by side on the same input. The cross path builds explicit interactions, and the deep path learns implicit ones. The two outputs are joined, and three small heads read the joined result.

> EXAMPLE: Two interactions that matter for one candidate.
>
> | Interaction | Features | Kind | Learned by |
> |---|---|---|---|
> | a sports fan and a sports video | user_sports_interest 0.9, video_sports_content 0.8 | explicit: the product 0.9 x 0.8 = 0.72 is computed, and its weight can be read | the cross path |
> | a 45-year-old, a comedy video, 8am on a workday | user_age, category, time_of_day | implicit: spread over many ReLU units, with no single weight to read | the deep path |

An explicit interaction is one whose product the network computes as a number. Its weight can be inspected. An implicit interaction is spread over the units of an MLP, and no single weight shows it. The five steps below follow one candidate through the network.

1. The embedding layer turns each categorical feature, such as a video ID, into a short list of learned numbers (See A3.2.3). Together with the other features, the result is x_0: 300 numbers covering user, video and context.
2. The cross path reads x_0 and applies 6 cross layers. Each layer outputs 300 numbers, and its weights are stored at rank 32 (See A5.3.4 and A5.3.6).
3. The deep path reads the same x_0. It is an MLP with the shape 300 -> 1,024 -> 512 -> 256 -> 128. Each layer has ReLU, BatchNorm and dropout (See A5.3.7).
4. A concatenation joins the two outputs end to end: 300 + 128 = 428 numbers. An optional shared linear layer can follow (See A5.3.8).
5. Three heads read the 428 numbers. The click head and the watch head each compute one logit and apply a sigmoid. The engagement head computes four logits and applies a softmax over none, like, share and rewatch. A logit is a head's raw output before the sigmoid or softmax.

> NOTE: 300 is a simplifying figure. The system has 55 user, 235 video and 10 context features, so 300 features. A feature count is not an input width. After embedding, the three ID features alone take 64 numbers each, 192 in total. The notes use 300 as the width of x_0 for all shape and parameter arithmetic.

| Step | Input | Output |
|---|---|---|
| embedding layer | 300 raw features of one candidate | x_0: 300 numbers |
| cross path, 6 layers | x_0: 300 numbers | 300 numbers |
| deep path, 4 layers | x_0: 300 numbers | 128 numbers |
| concatenate | 300 + 128 numbers | 428 numbers |
| click head | 428 numbers | 1 logit -> sigmoid -> P(click) |
| watch head | 428 numbers | 1 logit -> sigmoid -> P(watch>30s) |
| engagement head | 428 numbers | 4 logits -> softmax -> P(none), P(like), P(share), P(rewatch) |
| one request | 100 candidates: a table of 100 x 300 | 100 sets of three predictions |

At serving, the three predictions of each candidate are blended into one score (See A5.5.1). The 50 candidates with the highest scores go to re-ranking. No head predicts watch time in seconds. Watch time is trained as the binary label watch>30s (See A5.4.2).

Compare DCNv2 with the two-tower model of A4. Both start with an embedding layer, and both use MLP layers. The two-tower model keeps user and video features in separate towers and outputs one score. DCNv2 puts all features into one input and outputs three predictions. DCNv2 is slower per candidate but more accurate, and the 100ms ranking budget allows it.

<figure class="viz" id="viz-A5-3-3-dcnv2">
<svg viewBox="0 0 720 430" role="img" aria-label="DCNv2 for one candidate: x_0 of 300 numbers feeds a cross path of 6 layers of 300 numbers and a deep path that narrows from 1,024 to 128; the two outputs are concatenated into 428 numbers that feed a click head, a watch head and an engagement head">
<defs><marker id="arr-5-3-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="160" y="8" width="400" height="42" rx="6" fill="var(--panel)" stroke="var(--line)"/>
<text x="360" y="34" text-anchor="middle" fill="var(--ink)" font-size="14">300 features -&gt; embedding layer -&gt; x_0: 300 numbers</text>
<rect x="60" y="80" width="220" height="40" rx="6" fill="var(--c1)" fill-opacity="0.15" stroke="var(--c1)"/>
<text x="170" y="97" text-anchor="middle" fill="var(--ink)" font-size="14">Cross path: 6 layers</text>
<text x="170" y="114" text-anchor="middle" fill="var(--mute)" font-size="13">rank 32, explicit products</text>
<rect x="60" y="128" width="220" height="18" rx="3" fill="var(--c1)" fill-opacity="0.08" stroke="var(--c1)"/><text x="170" y="141" text-anchor="middle" fill="var(--ink)" font-size="13">layer 1: 300 numbers</text>
<rect x="60" y="150" width="220" height="18" rx="3" fill="var(--c1)" fill-opacity="0.08" stroke="var(--c1)"/><text x="170" y="163" text-anchor="middle" fill="var(--ink)" font-size="13">layer 2: 300 numbers</text>
<rect x="60" y="172" width="220" height="18" rx="3" fill="var(--c1)" fill-opacity="0.08" stroke="var(--c1)"/><text x="170" y="185" text-anchor="middle" fill="var(--ink)" font-size="13">layer 3: 300 numbers</text>
<rect x="60" y="194" width="220" height="18" rx="3" fill="var(--c1)" fill-opacity="0.08" stroke="var(--c1)"/><text x="170" y="207" text-anchor="middle" fill="var(--ink)" font-size="13">layer 4: 300 numbers</text>
<rect x="60" y="216" width="220" height="18" rx="3" fill="var(--c1)" fill-opacity="0.08" stroke="var(--c1)"/><text x="170" y="229" text-anchor="middle" fill="var(--ink)" font-size="13">layer 5: 300 numbers</text>
<rect x="60" y="238" width="220" height="18" rx="3" fill="var(--c1)" fill-opacity="0.08" stroke="var(--c1)"/><text x="170" y="251" text-anchor="middle" fill="var(--ink)" font-size="13">layer 6: 300 numbers</text>
<rect x="430" y="80" width="240" height="40" rx="6" fill="var(--c4)" fill-opacity="0.15" stroke="var(--c4)"/>
<text x="550" y="97" text-anchor="middle" fill="var(--ink)" font-size="14">Deep path: 4 layers</text>
<text x="550" y="114" text-anchor="middle" fill="var(--mute)" font-size="13">ReLU, BatchNorm, dropout</text>
<rect x="430" y="128" width="240" height="22" rx="3" fill="var(--c4)" fill-opacity="0.08" stroke="var(--c4)"/><text x="420" y="144" text-anchor="end" fill="var(--ink)" font-size="13">layer 1: 1,024</text>
<rect x="490" y="156" width="120" height="22" rx="3" fill="var(--c4)" fill-opacity="0.08" stroke="var(--c4)"/><text x="420" y="172" text-anchor="end" fill="var(--ink)" font-size="13">layer 2: 512</text>
<rect x="520" y="184" width="60" height="22" rx="3" fill="var(--c4)" fill-opacity="0.08" stroke="var(--c4)"/><text x="420" y="200" text-anchor="end" fill="var(--ink)" font-size="13">layer 3: 256</text>
<rect x="535" y="212" width="30" height="22" rx="3" fill="var(--c4)" fill-opacity="0.08" stroke="var(--c4)"/><text x="420" y="228" text-anchor="end" fill="var(--ink)" font-size="13">layer 4: 128</text>
<rect x="210" y="294" width="300" height="36" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<text x="360" y="317" text-anchor="middle" fill="var(--ink)" font-size="13">concatenate: 300 + 128 = 428 numbers</text>
<rect x="30" y="364" width="200" height="56" rx="6" fill="var(--c3)" fill-opacity="0.15" stroke="var(--c3)"/>
<text x="130" y="386" text-anchor="middle" fill="var(--ink)" font-size="14">click head</text>
<text x="130" y="406" text-anchor="middle" fill="var(--mute)" font-size="13">428 -&gt; 1 -&gt; sigmoid</text>
<rect x="260" y="364" width="200" height="56" rx="6" fill="var(--c3)" fill-opacity="0.15" stroke="var(--c3)"/>
<text x="360" y="386" text-anchor="middle" fill="var(--ink)" font-size="14">watch&gt;30s head</text>
<text x="360" y="406" text-anchor="middle" fill="var(--mute)" font-size="13">428 -&gt; 1 -&gt; sigmoid</text>
<rect x="490" y="364" width="200" height="56" rx="6" fill="var(--c3)" fill-opacity="0.15" stroke="var(--c3)"/>
<text x="590" y="386" text-anchor="middle" fill="var(--ink)" font-size="14">engagement head</text>
<text x="590" y="406" text-anchor="middle" fill="var(--mute)" font-size="13">428 -&gt; 4 -&gt; softmax</text>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-5-3-2)"><path d="M250 50 L175 78"/><path d="M470 50 L545 78"/><path d="M170 258 L290 292"/><path d="M550 236 L430 292"/><path d="M360 330 L135 362"/><path d="M360 330 V362"/><path d="M360 330 L585 362"/></g>
</svg>
<figcaption>The DCNv2 ranker for one candidate. Blue: the cross path keeps 300 numbers in each of its 6 layers. Green: the deep path narrows from 1,024 to 128. Both read the same x_0, and all three heads read the same 428 numbers.</figcaption>
</figure>

**The rule.** The ranker runs two paths on the same 300-number input. The cross path keeps 300 numbers in every layer and builds products of features explicitly. The deep path narrows to 128 numbers and learns combinations implicitly. Three heads read the joined 428 numbers.

**What goes wrong.** The architecture has to fit a fixed budget. The ranking stage plans about 90ms of its 100ms budget, 50ms of it for the forward pass, so about 10ms is left (See A8.1.3). Extra or wider layers that add more than 10ms push the stage over its budget. Most of the forward pass is the deep path: about 45ms, against about 2ms for the cross path (See A8.1.3 and A8.2.3).

> KEY: For one candidate, DCNv2 reads x_0 of 300 numbers. The cross path keeps 300 numbers through 6 layers, and the deep path goes 300 -> 1,024 -> 512 -> 256 -> 128. The outputs are concatenated into 428 numbers, and three heads output 1, 1 and 4 logits.

**Same pattern elsewhere.** An online store's ranker can use the same body with different heads, for click, add-to-cart and purchase. Each head is one more linear layer on the shared representation, and the heads are blended at serving (See A5.5.3). The general principle: one shared body learns the features, and one thin head per signal reads them.

#### Check yourself

1. Walk one candidate through DCNv2. Give the number of values after each step, from x_0 to the three predictions.
2. A news app runs the same architecture and wants a fourth head for P(share). How many weights does the new head add, and what else must change?
3. A teammate says x_0 has 300 numbers because the model has 300 features. What is wrong with that statement?

<details><summary>Answers</summary>

1. The embedding layer builds x_0, 300 numbers. The cross path keeps 300 numbers through its 6 layers. The deep path turns the same 300 into 1,024, then 512, 256 and 128. The concatenation joins 300 and 128 into 428 numbers. The click and watch heads each map 428 numbers to 1 logit and apply a sigmoid. The engagement head maps 428 numbers to 4 logits and applies a softmax.
2. The head is one linear layer from 428 numbers to 1 logit, so it adds 428 weights and 1 bias, plus a sigmoid. The training loss also needs a new term with its own loss weight. A change to the loss needs a retrain (See A5.4.4).
3. The system does have 300 features: 55 user, 235 video and 10 context. But a feature count is not an input width. After embedding, the three ID features alone take 192 of the 300 numbers. The other 297 features need at least one number each. So the real input is wider than 300, and 300 is a simplifying figure.

</details>

*Source: core A5.3 (DCNv2 Architecture Overview; Explicit Interactions (Cross Network); Implicit Interactions (Deep Network); Multi-Task Heads (Shared Representations)); core A5.4 (Data Pipeline: Raw Features to Tensors; Serving: Predictions to Rankings); core A5.6 (Debugging Deep Network Issues); qa Q66, Q67; review R01 #8.*

### A5.3.4 The cross network


**The question.** How does one cross layer multiply features together? And what changed from DCN v1 to DCNv2?

One cross layer does three things in order. It mixes its input with a table of weights. It multiplies the mix by the original features, position by position. Then it adds its own input back. The formula:

```
x_{l+1} = x_0 * (W_l x_l + b_l) + x_l     # one cross layer; * is position by position
```

- x_0 is the original input of 300 numbers. Every layer reuses it.
- x_l is the input to layer l. The first layer has l = 0, so its input is x_0.
- W_l is a table of weights with 300 rows and 300 columns. b_l is a list of 300 biases.
- W_l x_l is a list of 300 weighted sums. Position i uses row i of the table as its weights.
- `*` multiplies two lists position by position. This is the Hadamard product: [2, 3] `*` [4, 5] = [8, 15].

> EXAMPLE: Two features, so every list has 2 numbers. a = user_sports_interest = 0.9, and b = video_sports_content = 0.8. So x_0 = [0.9, 0.8]. The bias is 0, to keep the arithmetic short. W_0 has 2 rows and 2 columns.
>
> | W_0 | weight on a | weight on b |
> |---|---|---|
> | row 0 (position 0) | 0.2 | 0.5 |
> | row 1 (position 1) | 0.5 | 0.1 |

1. **Mix.** The layer computes W_0 x_0. Position 0 is 0.2 x 0.9 + 0.5 x 0.8 = 0.58. Position 1 is 0.5 x 0.9 + 0.1 x 0.8 = 0.53. Each position has its own mix, because each row has its own weights.
2. **Multiply by x_0.** Position 0 is multiplied by a: 0.9 x 0.58 = 0.522. Position 1 is multiplied by b: 0.8 x 0.53 = 0.424. Written out, position 0 is 0.2 x a x a + 0.5 x a x b = 0.162 + 0.360. The term 0.5 x a x b is the sports interaction: 0.5 x 0.72 = 0.360. Position 1 holds it too, as 0.5 x b x a = 0.360, plus 0.1 x b x b = 0.064.
3. **Add x_0 back.** x_1 = [0.522 + 0.9, 0.424 + 0.8] = [1.422, 1.224]. The added x_0 keeps the single features a and b. This step is the residual connection.

So x_1 holds two kinds of terms. The single features a and b came through the residual. The products of two features, a x a, a x b and b x b, came from the multiply. The weight 0.5 in W_0 sets how strongly a x b enters. The figure shows the three steps on the same numbers.

<figure class="viz" id="viz-A5-3-4-layer">
<div class="ctl"><button type="button" data-s="0">Start</button><button type="button" data-s="1">1. Mix</button><button type="button" data-s="2">2. Multiply by x_0</button><button type="button" data-s="3">3. Add x_0 back</button></div>
<svg viewBox="0 0 700 266" role="img" aria-label="One cross layer on two features, a = 0.9 and b = 0.8, shown step by step: the mix, the multiply by x_0 and the residual, with every term of both output positions"></svg>
<figcaption>Each row is one position of the layer's output, written as a sum of terms. Blue terms hold one feature (order 1), orange terms hold two (order 2), and magenta marks a x b, the sports interaction.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-3-4-layer'),svg=f.querySelector('svg');
const a=0.9,b=0.8,x=[a,b],nm=['a','b'],W=[[0.2,0.5],[0.5,0.1]];
const mix=i=>W[i].reduce((s,w,j)=>s+w*x[j],0),ab=a*b;
const x1=[0,1].map(i=>(x[i]*mix(i)+x[i]).toFixed(3));
const head=['Start: x_0 = [a, b] = ['+a+', '+b+']','Step 1, mix: W_0 x_0','Step 2, multiply by x_0: x_0 * (W_0 x_0)','Step 3, add x_0 back: x_1 = x_0 * (W_0 x_0) + x_0'];
const msg=[['a = user_sports_interest and b = video_sports_content.','Each term holds one feature, so every term has order 1.'],
['Each position takes its own weighted sum of a and b, from its own row of W_0.','A sum only adds terms, so every term still has order 1.'],
['Position 0 is multiplied by a, and position 1 by b. Each term now holds two features.','Magenta: '+W[0][1]+' x a x b = '+W[0][1]+' x '+ab.toFixed(2)+' = '+(W[0][1]*ab).toFixed(3)+', the sports interaction.'],
['Adding x_0 back keeps a and b next to the new products.','x_1 = ['+x1[0]+', '+x1[1]+']: order 1 and order 2 terms together.']];
const terms=(i,s)=>{const T=[];
if(s===0)T.push({t:nm[i]+' = '+x[i],o:1});
if(s===1)W[i].forEach((w,j)=>T.push({t:w+' x '+nm[j]+' = '+(w*x[j]).toFixed(2),o:1}));
if(s>=2)W[i].forEach((w,j)=>T.push({t:w+' x '+nm[i]+' x '+nm[j]+' = '+(x[i]*w*x[j]).toFixed(3),o:2,ab:i!==j}));
if(s===3)T.push({t:nm[i]+' = '+x[i],o:1,w:100});
return T};
const total=(i,s)=>s===0?String(x[i]):s===1?mix(i).toFixed(2):s===2?(x[i]*mix(i)).toFixed(3):(x[i]*mix(i)+x[i]).toFixed(3);
const draw=s=>{let h=`<text x="20" y="22" fill="var(--mute)" font-size="13">x_0 = [${a}, ${b}];  W_0 row 0 = [${W[0].join(', ')}] and row 1 = [${W[1].join(', ')}];  bias = 0</text>
<text x="20" y="56" fill="var(--ink)" font-size="15">${head[s]}</text>`;
[0,1].forEach(i=>{const y=80+i*70;let px=130;
h+=`<text x="20" y="${y+21}" fill="var(--ink)" font-size="14">position ${i}</text>`;
terms(i,s).forEach((c,k)=>{const w=c.w||160,col=c.ab?'var(--c2)':c.o===2?'var(--c3)':'var(--c1)';
if(k>0)h+=`<text x="${px-10}" y="${y+21}" text-anchor="middle" fill="var(--ink)" font-size="15">+</text>`;
h+=`<rect x="${px}" y="${y}" width="${w}" height="32" rx="5" fill="${col}" fill-opacity="0.15" stroke="${col}" stroke-width="${c.ab?2.5:1.2}"/><text x="${px+w/2}" y="${y+21}" text-anchor="middle" fill="var(--ink)" font-size="13">${c.t}</text>`;px+=w+20});
h+=`<text x="${px}" y="${y+21}" fill="var(--ink)" font-size="15">= ${total(i,s)}</text>`});
msg[s].forEach((t,k)=>{h+=`<text x="20" y="${232+k*22}" fill="var(--ink)" font-size="14">${t}</text>`});
svg.innerHTML=h;f.querySelectorAll('button').forEach(q=>q.setAttribute('aria-pressed',String(+q.dataset.s===s)))};
f.querySelectorAll('button').forEach(q=>q.addEventListener('click',()=>draw(+q.dataset.s)));draw(0)})();
</script>
</figure>

**Why a table and not a list: DCN v1 against DCNv2.** DCN v1 (Wang et al. 2017) used a list of weights instead of a table:

```
x_{l+1} = x_0 * (x_l^T w_l) + b_l + x_l      # DCN v1; x_l^T w_l is one number
```

Here w_l is a list of 300 weights, and x_l^T w_l is the dot product of x_l with that list. The result is one number. So every position of x_0 is multiplied by the same number. Take three features a, b and c in the first layer, with the bias and the residual left out:

| Version | Position 0 | Position 1 | Position 2 |
|---|---|---|---|
| v1, weight list [w1, w2, w3] | a x s | b x s | c x s |
| v2, table rows [0, 1, 0], [0, 0, 1], [1, 0, 0] | a x b | b x c | c x a |

In v1, s = w1 x a + w2 x b + w3 x c, the same number at every position. So the layer only rescales x_0. In v2, each position has its own row. So position 0 can hold a x b while position 1 holds b x c. DCN v1 stores 300 weights per layer, and DCNv2 stores 300 x 300 = 90,000. A table can be split into two thinner tables, and a list cannot. So the change from v1 to v2 is also what makes the low-rank saving of A5.3.6 possible.

**The residual.** The + x_l term adds the layer's input to its output. It does two jobs. It keeps every lower-order term, so x_1 still holds a and b. And it gives gradients a direct path back through the cross path in training (See B1.3.1).

**Reading the weights.** The cross path is relatively easy to inspect. In the first layer, the weight in row i, column j of W_0 multiplies the product of feature i and feature j. In the example, the weight on a x b at position 0 is 0.5. Large weights point to important feature pairs.

**The rule.** A cross layer mixes its input with a table of weights. It multiplies the mix by x_0 position by position, and then adds its input back. The multiply creates the products of features. The table gives each position its own mix, so different positions can hold different products.

**What goes wrong.** With a weight list, as in DCN v1, every position of x_0 is multiplied by the same number s. So the layer only rescales x_0. It cannot put a x b at one position and b x c at another. A list also cannot be factorized, so v1 has nothing for the low-rank saving to act on.

> KEY: `x_{l+1} = x_0 * (W_l x_l + b_l) + x_l`. The table W_l gives each of the 300 positions its own mix. The multiply by x_0 creates the products, and + x_l keeps the lower-order terms. A weight list, as in DCN v1, only rescales x_0.

**Same pattern elsewhere.** A cross network can also sit inside one tower of a two-tower model. There it crosses user features with user features, or video features with video features. The video vector can still be computed without the user, so the index still works (See A4.3.4). The general principle: a cross layer can run wherever all of its inputs are available together.

#### Check yourself

1. Walk through one cross layer on x_0 = [0.9, 0.8], with W_0 rows [0.2, 0.5] and [0.5, 0.1] and bias 0. Which term of x_1 is the sports interaction, and which step created it?
2. A job site crosses three features: a = seeker_experience, b = job_seniority and c = job_salary. In the first layer, what can DCN v1 put at each of the three positions? What can DCNv2 put there with table rows [0, 1, 0], [0, 0, 1] and [1, 0, 0]?
3. Why can DCN v1 not use the low-rank trick of A5.3.6?

<details><summary>Answers</summary>

1. Mix: position 0 is 0.2 x 0.9 + 0.5 x 0.8 = 0.58. Position 1 is 0.5 x 0.9 + 0.1 x 0.8 = 0.53. Multiply by x_0: 0.9 x 0.58 = 0.522, and 0.8 x 0.53 = 0.424. Add x_0: x_1 = [1.422, 1.224]. The sports interaction is 0.5 x a x b = 0.360, and it sits inside both positions. The multiply by x_0 created it. The mix only added single features with weights.
2. With v1, each position holds its own feature times the same number s = w1 x a + w2 x b + w3 x c. So the three positions are a x s, b x s and c x s, and the layer only rescales x_0. With v2 and those rows, the mix is [b, c, a]. Multiplying by x_0 = [a, b, c] gives a x b, b x c and c x a: a different pair at each position.
3. Low rank stores a table as two thinner tables. DCN v1 has no table: its weights are one list of 300 numbers. A list cannot be split into smaller parts that save anything. The v2 table of 90,000 weights can be stored as two tables of 300 x 32.

</details>

*Source: core A5.3 (Explicit Interactions (Cross Network)); core B1.3 (Gradient Flow & Vanishing Gradient Problem); qa Q66, Q67; review R02 #7.*

### A5.3.5 How layers build higher-order interactions


**The question.** Why do 6 cross layers give interactions of up to 7 features? Which part of a layer raises that count?

Each cross layer multiplies by x_0 exactly once, and that multiply adds exactly one feature to the longest product. x_0 starts with one feature per term. So after 6 layers, the longest product has 1 + 6 = 7 features.

The order of a term is the number of input features multiplied together in it. Weights do not count. So 0.5 x a x b has order 2. A feature that appears twice counts twice, so 0.3 x a x a x b has order 3.

> EXAMPLE: Two features, x_0 = [a, b], with the bias left out. The w's are the weights of W_0, and the v's are the weights of W_1. The lines below follow position 0 through two layers.

```
W_0 x_0      = [w11 a + w12 b,  w21 a + w22 b]     # weighted sums: order 1
x_1[0]       = a (w11 a + w12 b) + a               # multiply by a, then add a
             = w11 a^2 + w12 ab + a                # order 2: contains ab
(W_1 x_1)[0] = v11 x_1[0] + v12 x_1[1]             # weighted sum: still order 2
x_2[0]       = a (W_1 x_1)[0] + x_1[0]             # contains a x ab = a^2 b: order 3
```

Each layer has two operations, plus the residual and the bias. Only one of them raises the order.

1. The weighted sum W_l x_l adds up terms that are already there, each times a weight. A sum never multiplies two features together. So W_l x_l has the same order as x_l.
2. The multiply by x_0 takes every term at position i and multiplies it by the raw feature at position i. Each term gains one feature. So the order rises by exactly one.
3. The residual + x_l adds the layer's input back. So every lower-order term stays in the output.
4. The bias b_l is multiplied by x_0 too. That adds x_0 * b_l, a term of order 1.

| Layer l | x_l has order up to | W_l x_l has order up to | x_{l+1} has order up to |
|---|---|---|---|
| 0 | 1 | 1 | 2 |
| 1 | 2 | 2 | 3 |
| 2 | 3 | 3 | 4 |
| 3 | 4 | 4 | 5 |
| 4 | 5 | 5 | 6 |
| 5 | 6 | 6 | 7 |
| l | l + 1 | l + 1 | l + 2 |

So 6 layers, l = 0 to 5, give x_6 with order up to 7: interactions of up to 7 features.

**Where the "and" comes from.** An interaction should be large only when its features are large together. A sum cannot do that, and a product can.

| a | b | 0.5 x a + 0.5 x b | a x b |
|---|---|---|---|
| 0.9 | 0.8 | 0.85 | 0.72 |
| 0.9 | 0.1 | 0.50 | 0.09 |
| 0.1 | 0.1 | 0.10 | 0.01 |

With one high feature and one low, the sum still gives 0.50, and the product gives 0.09. So the multiply by x_0 builds the "and". The weighted sum only recombines products that are already built. The weights decide which of the reachable products are kept, and how strongly. So order up to 7 means a 7-feature product can appear. It does not give every 7-feature product its own weight.

The figure lets you change the number of layers.

<figure class="viz" id="viz-A5-3-5-order">
<div class="ctl"><label for="s534">Cross layers</label><input type="range" id="s534" min="1" max="10" step="1" value="6"><output id="o534"></output></div>
<svg viewBox="0 0 700 340" role="img" aria-label="For the chosen number of cross layers, the highest interaction order after each layer, and the parameter count of the rank-32 cross path against one weight per combination of features, on a scale where each grid step is ten times the one before"></svg>
<figcaption>Top: the highest order after each layer, which rises by one per layer. Bottom: the parameters of the rank-32 cross path against one weight for every combination of L + 1 of the 300 features, on a scale where each grid step is 10 times the one before.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-3-5-order'),svg=f.querySelector('svg'),r=f.querySelector('#s534'),o=f.querySelector('#o534');
const C=(n,k)=>{let v=1;for(let i=1;i<=k;i++)v=v*(n-k+i)/i;return v};
const fmt=v=>{if(v<1e6)return Math.round(v).toLocaleString('en-US');const e=Math.floor(Math.log10(v));return (v/Math.pow(10,e)).toFixed(1)+' x 10^'+e};
const X=v=>200+Math.log10(v)/20*480;
const draw=()=>{const L=+r.value,cross=19200*L,comb=C(300,L+1),s=L>1?'s':'';
o.textContent=L+' layer'+s;
let h=`<text x="10" y="22" fill="var(--ink)" font-size="15">${L} cross layer${s}: x_${L} has order up to ${L+1}.</text>
<text x="10" y="44" fill="var(--mute)" font-size="14">Each layer multiplies by x_0 once, so it adds one order and 19,200 parameters.</text>
<text x="10" y="140" fill="var(--mute)" font-size="13">order</text>`;
for(let k=0;k<=L;k++){const x=70+k*52,ht=(k+1)*10,col=k===L?'var(--c2)':'var(--c1)';
h+=`<rect x="${x}" y="${186-ht}" width="36" height="${ht}" fill="${col}" fill-opacity="${k===L?0.55:0.3}" stroke="${col}"/><text x="${x+18}" y="${180-ht}" text-anchor="middle" fill="var(--ink)" font-size="13">${k+1}</text><text x="${x+18}" y="204" text-anchor="middle" fill="var(--mute)" font-size="13">x_${k}</text>`}
h+=`<line x1="64" y1="186" x2="640" y2="186" stroke="var(--mute)"/>
<text x="10" y="228" fill="var(--mute)" font-size="13">Parameters, on a scale where each grid step is 10 times the one before:</text>`;
[[cross,'cross path','19,200 x '+L+' = '+fmt(cross),'var(--c1)',238],[comb,'C(300, '+(L+1)+')',fmt(comb),'var(--c2)',266]].forEach(([v,lab,val,col,y])=>{const xe=X(v);
h+=`<text x="190" y="${y+15}" text-anchor="end" fill="var(--ink)" font-size="13">${lab}</text><rect x="200" y="${y}" width="${xe-200}" height="20" fill="${col}" fill-opacity="0.35" stroke="${col}"/>`;
h+=xe>560?`<text x="${xe-6}" y="${y+15}" text-anchor="end" fill="var(--ink)" font-size="13">${val}</text>`:`<text x="${xe+6}" y="${y+15}" fill="var(--ink)" font-size="13">${val}</text>`});
h+=`<line x1="200" y1="292" x2="680" y2="292" stroke="var(--mute)"/>`;
[0,5,10,15,20].forEach(e=>{const x=200+e*24;h+=`<line x1="${x}" y1="288" x2="${x}" y2="296" stroke="var(--mute)"/><text x="${x}" y="310" text-anchor="middle" fill="var(--mute)" font-size="13">${e===0?'1':'10^'+e}</text>`});
h+=`<text x="10" y="332" fill="var(--mute)" font-size="13">C(300, ${L+1}): one weight for every combination of ${L+1} of the 300 features.</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Why stacking is cheap.** Each layer reuses the products that earlier layers built and multiplies them by x_0 once more. So the parameter count grows with the number of layers: 19,200 per layer at rank 32 (See A5.3.6). It does not grow with the number of feature combinations. C(300, 7) is the number of ways to choose 7 features out of 300, about 4.0 x 10^13. One weight per combination would need that many. The 6-layer cross path uses 115,200. The number of layers is a tuning choice. One A/B design compares a control arm with the current model against arms of 6, 8 and 10 cross layers, with 25% of traffic each (See A7.8.2).

**The rule.** Order counts the input features in a term, and weights do not count. W_l x_l is a weighted sum, so it keeps the order. The multiply by x_0 adds one. So x_{l+1} has order up to l + 2, and 6 layers reach order 7.

**What goes wrong.** An argument that counts the weight as a factor makes W_0 x_0 look two-way. If it also skips the multiply by x_0, it still gets order 7 after 6 layers, because the two errors cancel. But the mechanism it teaches is wrong. It credits the weighted sum with the "and", and the table above shows that a sum cannot test for two features at once.

> WEAK: These two are easy to confuse: counting the weight as a factor, and counting only the input features. An earlier explanation of this topic counted each first-layer term as weight x feature x feature, so three-way. It also treated W_0 x_0 as two-way and skipped the multiply by x_0. The two errors cancelled, so it still reached 7 after 6 layers. The test: list the input features in one term and ignore every weight. 0.5 x a x b has two features, so its order is 2.

> WEAK: These two are easy to confuse: building products by composition, and listing every product. The cross path never lists the 7-feature products. Each layer multiplies what the previous layer built by x_0 once more. So a layer costs 19,200 parameters at rank 32, whatever the order. Listing one weight per combination of 7 features would need about 4.0 x 10^13. The test: ask what grows when you add a layer. The answer is 19,200 parameters and one order.

> KEY: Order counts the input features in a term, and weights do not count. The weighted sum W_l x_l keeps the order, the multiply by x_0 adds one, and + x_l keeps the lower orders. So 6 layers reach order 7, at 19,200 parameters per layer.

**Same pattern elsewhere.** Other interaction architectures grow the order at different speeds (See A5.7.6).

| Model | Order growth per layer | Layers for order 8 | Layers for order 64 |
|---|---|---|---|
| DLRM, DeepFM | none: one FM, order 2 | not reachable | not reachable |
| DCNv2 | +1: multiplies by x_0 | 7 | 63 |
| Wukong | x2: multiplies its outputs by its outputs | 3 | 6 |

The general principle: the order grows by one when a layer multiplies by the raw input. It doubles when a layer multiplies its own outputs together.

#### Check yourself

1. Walk through the order of x_l, W_l x_l and x_{l+1} for l = 0, 1 and 2. Which operation raises the order each time?
2. A two-tower model puts a 3-layer cross network inside its user tower. What is the highest order among the user features after it? How many DCNv2 layers would reach order 8, and what would the extra layer cost at rank 32?
3. A teammate says: "Layer 0 is already three-way: weight x feature x feature." What is wrong, and why did a similar argument still reach 7 after 6 layers?

<details><summary>Answers</summary>

1. At l = 0, x_0 has order 1. W_0 x_0 is a weighted sum, so it stays at order 1. The multiply by x_0 raises it to 2, so x_1 has order up to 2. At l = 1, W_1 x_1 has order up to 2, and x_2 up to 3. At l = 2, W_2 x_2 has order up to 3, and x_3 up to 4. Each time, the multiply by x_0 raises the order. The residual keeps the lower orders.
2. Each layer adds one order, so 3 layers give order up to 1 + 3 = 4 among the user features. DCNv2 reaches order 8 after 7 layers, because x_7 has order up to 7 + 1 = 8. The 7th layer adds 19,200 parameters, so the cross path grows from 115,200 to 134,400. The cost grows with the number of layers. It does not grow with the number of 8-feature combinations.
3. Weights do not count toward the order. W_0 x_0 is a weighted sum of single features, so it has order 1. The multiply by x_0 makes layer 0's output order 2. The old argument counted the weight, one too many, and skipped the multiply, one too few. The two errors cancel, so the final count of 7 was right for the wrong reason.

</details>

*Source: core A5.3 (How Layers Build Higher-Order Interactions); core A5.7 (Why the Order Doubles: Binary Exponentiation); core A7.8 (Experiment Design); qa Q73; weakness 04 (Layer-by-Layer Interaction Building; Element-Wise Multiply & Exponential Parameters).*

### A5.3.6 Low-rank factorization of the cross weights


**The question.** A full cross layer stores a table of 300 x 300 = 90,000 weights. How does the cross path stay cheap enough to stack 6 layers?

Each layer stores its table as two thin tables, U_l and V_l, each with 300 rows and 32 columns. That is 19,200 numbers instead of 90,000. The bet is that the 300 rows of the full table can be built from 32 shared patterns. The number of patterns is called the rank.

> EXAMPLE: Rank is the number of truly different row patterns in a table. A row that can be built from the other rows adds no new pattern.
>
> | Table A | column 1 | column 2 | column 3 |
> |---|---|---|---|
> | row 1 | 1 | 2 | 3 |
> | row 2 | 2 | 4 | 6 |
> | row 3 | 3 | 6 | 9 |
>
> Every row is [1, 2, 3] times 1, 2 or 3. So table A has one pattern, and its rank is 1. A table whose third row is the sum of its first two rows has rank 2 (See A4.3.4).

Table A stores 9 numbers. It can also be stored as one pattern, [1, 2, 3], plus one amount per row, [1, 2, 3]. That is 6 numbers. Apply both versions to the input x = [1, 0, 1] to see that they do the same job.

1. The full table computes one weighted sum per row. Row 1 gives 1 x 1 + 2 x 0 + 3 x 1 = 4. Rows 2 and 3 give 8 and 12. The result is [4, 8, 12].
2. The two-part version first projects x onto the pattern. The dot product of [1, 2, 3] with [1, 0, 1] is 4. A projection turns a long input into one number per pattern.
3. Then it multiplies the amounts [1, 2, 3] by that number 4. The result is [4, 8, 12], the same as the full table.

A rank-32 cross layer does the same with 32 patterns instead of 1. V_l holds the 32 patterns, each 300 numbers long. U_l holds 32 amounts for each of the 300 rows.

```
W_l x_l  ->  U_l (V_l^T x_l)      # V_l^T x_l: 32 numbers; U_l maps them back to 300
```

| Step | Performed by | Input | Output |
|---|---|---|---|
| project onto 32 patterns | V_l, 32 patterns of 300 numbers: 9,600 weights | x_l: 300 numbers | 32 numbers |
| map back to 300 positions | U_l, 300 rows of 32 amounts: 9,600 weights | 32 numbers | 300 numbers |
| add the bias, multiply by x_0, add x_l | the rest of the layer, as in A5.3.4 | 300 numbers | x_{l+1}: 300 numbers |

| Rank r | Weights per layer | For 6 layers | Against the full table |
|---|---|---|---|
| full table | 300 x 300 = 90,000 | 540,000 | the reference |
| 32 | 2 x 300 x 32 = 19,200 | 115,200 | about 4.7x fewer, 79% fewer |
| 150 | 2 x 300 x 150 = 90,000 | 540,000 | no saving |
| 300 | 2 x 300 x 300 = 180,000 | 1,080,000 | twice the full table |

**Why the bet holds.** There are three reasons.

1. The inputs are redundant. The 64 numbers of one ID embedding move together, and a video's views and likes move together. Rows that read them repeat the same patterns.
2. Few interaction factors matter. What a user does with a video depends on a limited number of factors, such as topic match or video length x device. Each factor is one pattern.
3. Most feature pairs are rare. A full table learns each pair's weight alone, from little data. Shared patterns let a rare pair reuse what common pairs learned. This is the factorization machine idea (See A5.7.4).

**Choosing r.** Nothing computes r = 32. The rank was chosen by measurement: raise r until the validation metric stops improving. A rank that is too low merges interactions that should stay distinct, so accuracy drops. The factorization stores 2 x 300 x r numbers, which equals the full 90,000 at r = 150. So at r = 150 or above it saves nothing.

**Low rank does not change the order.** Rank limits the number of patterns in each layer. Each layer still multiplies by x_0 once. So 6 layers still reach order 7.

The figure lets you change r.

<figure class="viz" id="viz-A5-3-6-rank">
<div class="ctl"><label for="s535">Rank r</label><input type="range" id="s535" min="0" max="10" step="1" value="5"><output id="o535"></output></div>
<svg viewBox="0 0 700 250" role="img" aria-label="Weights per cross layer for the chosen rank, stored as two tables of 300 x r, against the 90,000 weights of the full table"></svg>
<figcaption>Magenta: the weights of one cross layer stored at rank r, which is 2 x 300 x r. Grey: the full 300 x 300 table. The dashed line marks 90,000, where the factorization stops saving anything.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-3-6-rank'),svg=f.querySelector('svg'),s=f.querySelector('#s535'),o=f.querySelector('#o535');
const R=[1,2,4,8,16,32,64,100,150,200,300],d=300,full=d*d,L=6;
const X=v=>160+v/180000*500,n=v=>v.toLocaleString('en-US');
const draw=()=>{const r=R[+s.value],p=2*d*r,xe=X(p),xf=X(full);
o.textContent='r = '+r;
let cmp;
if(p<full){const k=full/p;cmp=`That is about ${k>=10?Math.round(k):k.toFixed(1)}x fewer than the full table (${Math.round(100*(1-p/full))}% fewer).`}
else if(p===full)cmp='That is exactly the size of the full table: no saving.';
else cmp=`That is ${+(p/full).toFixed(2)}x the full table: more than no factorization.`;
const msg=r<32?'Fewer patterns per layer. Too low a rank merges interactions that should stay distinct.':r===32?'This system uses r = 32, chosen by measurement: raise r until validation stops improving.':r<150?'More patterns per layer, still a saving. Worth it only if validation improves.':r===150?'Breakeven: 2 x 300 x 150 = 90,000, the size of the full table.':'No saving: the two thin tables store more than the full table.';
let h=`<text x="10" y="22" fill="var(--ink)" font-size="15">Rank r = ${r}: ${n(p)} weights per layer, ${n(L*p)} for ${L} layers.</text>
<text x="10" y="44" fill="var(--ink)" font-size="14">${cmp}</text>
<text x="150" y="82" text-anchor="end" fill="var(--ink)" font-size="13">full table</text><rect x="160" y="64" width="${xf-160}" height="26" fill="var(--mute)" fill-opacity="0.25" stroke="var(--mute)"/><text x="${xf+6}" y="82" fill="var(--ink)" font-size="13">${n(full)}</text>
<text x="150" y="122" text-anchor="end" fill="var(--ink)" font-size="13">rank ${r}</text><rect x="160" y="104" width="${xe-160}" height="26" fill="var(--c2)" fill-opacity="0.35" stroke="var(--c2)"/>`;
h+=xe>590?`<text x="${xe-6}" y="122" text-anchor="end" fill="var(--ink)" font-size="13">${n(p)}</text>`:`<text x="${xe+6}" y="122" fill="var(--ink)" font-size="13">${n(p)}</text>`;
h+=`<line x1="${xf}" y1="58" x2="${xf}" y2="138" stroke="var(--c4)" stroke-width="2" stroke-dasharray="5 4"/>
<line x1="160" y1="146" x2="660" y2="146" stroke="var(--mute)"/>`;
[0,45000,90000,135000,180000].forEach(v=>{const x=X(v);h+=`<line x1="${x}" y1="142" x2="${x}" y2="150" stroke="var(--mute)"/><text x="${x}" y="166" text-anchor="middle" fill="var(--mute)" font-size="13">${n(v)}</text>`});
h+=`<text x="10" y="194" fill="var(--ink)" font-size="14">Order after ${L} layers: ${L+1} at every rank. Rank limits patterns per layer, not the order.</text>
<text x="10" y="216" fill="var(--ink)" font-size="14">${msg}</text>
<text x="10" y="238" fill="var(--mute)" font-size="13">Per layer: 2 x 300 x ${r} = ${n(p)} weights, in two tables of 300 x ${r}.</text>`;
svg.innerHTML=h};
s.addEventListener('input',draw);draw()})();
</script>
</figure>

**The rule.** Store each cross table as two tables of 300 x r. At r = 32 that is 19,200 weights per layer instead of 90,000, and 115,200 instead of 540,000 for 6 layers. Choose r by measurement, and keep it below 150.

**What goes wrong.** A rank set too low, such as 2, forces combinations that behave differently into the same pattern, and accuracy drops. A rank of 300, chosen "to be safe", stores 180,000 numbers per layer, twice the full table. So a high rank costs more than no factorization at all.

> WEAK: These two are easy to confuse: the size of a table and its rank. A table of 300 rows and 300 columns can still have rank 1, if every row is a multiple of one row. Size counts the numbers stored. Rank counts the truly different patterns. The test: can a row be built from the other rows? If it can, it adds no pattern.

> FIXED: An earlier answer made three claims. The full cross network has 1,800 weights, rank 32 gives a 10x reduction, and it loses under 5% of expressiveness. All three were wrong. A full layer stores 300 x 300 = 90,000 weights, 540,000 for 6 layers. Rank 32 stores 19,200 per layer, so the reduction is about 4.7x. The under-5% figure had no source, and the rank is chosen by measurement.

> KEY: Rank 32 stores each 300 x 300 cross table as two 300 x 32 tables. That is 19,200 weights per layer instead of 90,000, and 115,200 instead of 540,000 for 6 layers. The rank is chosen by measurement. It limits the patterns per layer, and it leaves the order at 7.

**Same pattern elsewhere.** Matrix factorization in collaborative filtering makes the same bet about the table of users x videos (See A4.2.4). It bets that every user's row can be built from a small number of shared taste patterns. Each user's embedding says how much of each pattern the user has. The two-tower dot product is the same bet at rank 64 (See A4.3.4). The general principle: when a large table is built from a few patterns, store the patterns and the amounts instead of the table.

#### Check yourself

1. What is the rank of the table with rows [1, 1, 0], [0, 1, 1] and [1, 2, 1]? Then walk through how a rank-32 cross layer stores and applies its weights, with the number of weights in each part.
2. A music app stores user-song preferences with matrix factorization, using 64 numbers per user and per song. What does it bet about the table of users x songs? Where else in this system does the same bet appear?
3. One teammate sets r = 2 to save memory. Another sets r = 300 to be safe. What happens in each case?

<details><summary>Answers</summary>

1. Rank 2. Row 3 is row 1 plus row 2, so it adds no pattern, and rows 1 and 2 are not multiples of each other. A rank-32 layer stores V_l, 32 patterns of 300 numbers (9,600 weights), and U_l, 32 amounts for each of 300 rows (9,600 weights). It projects x_l onto the 32 patterns, which gives 32 numbers. Then U_l maps those 32 numbers back to 300 positions. The total is 19,200 weights instead of 90,000.
2. It bets that every user's row of preferences can be built from a small number of shared taste patterns, here 64. Each user's 64 numbers say how much of each pattern the user has. The same bet appears in the two-tower dot product, at rank 64, and in each cross layer, at rank 32.
3. With r = 2, each layer has only 2 patterns. So combinations that behave differently are forced into the same pattern, and accuracy drops. With r = 300, each layer stores 2 x 300 x 300 = 180,000 weights, twice the 90,000 of the full table. So nothing is saved: low rank pays only below 150. In both cases 6 layers still reach order 7.

</details>

*Source: core A5.3 (Explicit Interactions (Cross Network): Efficiency; Why low rank works); review R01 #10; qa Q68; weakness 04 (Matrix rank).*

### A5.3.7 The deep network


**The question.** What does the deep path learn that the cross path does not? And why does it widen to 1,024 units before it narrows to 128?

The deep path learns combinations that no single weight shows, such as user_age x video_length x time_of_day. It widens to 1,024 units so that many units can each learn a different combination. Then it narrows to 128 numbers and keeps the combinations that matter. Its basic part is one ReLU unit, so the example starts there (See B1.2.1).

> EXAMPLE: One unit in the first layer of the deep path. The weights 0.3 and 0.8 are the system's example. The bias -0.8 is an illustration, and the unit's other inputs are left out.
>
> `neuron_42 = ReLU(0.3 x user_age + 0.8 x video_sports - 0.8)`
>
> | user_age (scaled) | video_sports | Weighted sum | Output |
> |---|---|---|---|
> | 0.7, older | 0.9, sports | 0.21 + 0.72 - 0.8 = 0.13 | 0.13 |
> | 0.2, younger | 0.9, sports | 0.06 + 0.72 - 0.8 = -0.02 | 0 |
> | 0.7, older | 0.1, not sports | 0.21 + 0.08 - 0.8 = -0.51 | 0 |
> | 0.2, younger | 0.1, not sports | 0.06 + 0.08 - 0.8 = -0.66 | 0 |

The unit outputs a positive number only for the older user with the sports video. So it responds to the combination "sports content for older users". No weight in the unit says "older and sports". The combination comes from two facts. The weighted sum is above zero only when both inputs are high, and ReLU replaces everything below zero by 0.

1. **Layer 1, 300 -> 1,024.** Each of the 1,024 units computes a weighted sum of all 300 inputs plus a bias, then applies ReLU. Each unit can learn a different combination, like neuron_42.
2. **BatchNorm and dropout.** BatchNorm rescales each unit's outputs across the batch (See A5.3.9). Dropout sets a random 20-30% of the units to 0 in each training step, so units cannot rely on each other (See A5.4.8).
3. **Layer 2, 1,024 -> 512.** Each unit combines layer-1 outputs, for example ReLU(0.4 x neuron_42 + 0.7 x neuron_103 + ...). This is a pattern of patterns. In the system's example it is a sports and weekend combination.
4. **Layers 3 and 4, 512 -> 256 -> 128.** Each layer is narrower than the one before. The last 128 numbers go to the concatenation (See A5.3.8).

| Layer | Input | Output | Weights + biases |
|---|---|---|---|
| 1 | 300 numbers | 1,024 numbers | 307,200 + 1,024 = 308,224 |
| 2 | 1,024 numbers | 512 numbers | 524,288 + 512 = 524,800 |
| 3 | 512 numbers | 256 numbers | 131,072 + 256 = 131,328 |
| 4 | 256 numbers | 128 numbers | 32,768 + 128 = 32,896 |
| total | | | 997,248, about 1.0M |

**Why widen, then narrow.** The input has only 300 numbers. The first layer widens it 3.4x, to 1,024 units, so that many units can each learn a different combination. Then 1,024 -> 512 -> 256 -> 128 narrows step by step. Each narrower layer keeps the combinations that help the predictions, and the narrowing limits overfitting. The last width, 128, was chosen so that the concatenation with the cross path's 300 gives 428. In total the deep path has about 1.0M parameters, 8.7x the cross path's 115,200.

**Implicit means not readable.** The cross path's weights can be read pair by pair (See A5.3.4). The deep path's combinations are spread across units and layers. So no single weight shows that user_age, video_length and time_of_day interact.

The figure draws neuron_42's output for every user_age and video_sports between 0 and 1.

<figure class="viz" id="viz-A5-3-7-unit">
<svg viewBox="0 0 700 305" role="img" aria-label="The output of one deep-path unit, ReLU of 0.3 times user_age plus 0.8 times video_sports minus 0.8, for every user_age and video_sports between 0 and 1, with the line where the weighted sum is zero"></svg>
<figcaption>Output of one first-layer unit over user_age and video_sports. Magenta cells are above 0, and darker means larger. The dashed line is where the weighted sum is 0. The bias -0.8 is an illustration.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-3-7-unit'),svg=f.querySelector('svg');
const w1=0.3,w2=0.8,bias=-0.8,top=w1+w2+bias;
const X=v=>80+v*300,Y=v=>260-v*220,sum=(p,q)=>w1*p+w2*q+bias;
let h='';
for(let i=0;i<10;i++)for(let j=0;j<10;j++){const v=Math.max(0,sum((i+0.5)/10,(j+0.5)/10));
h+=v>0?`<rect x="${X(i/10)}" y="${Y((j+1)/10)}" width="30" height="22" fill="var(--c2)" fill-opacity="${(0.12+0.7*v/top).toFixed(2)}" stroke="var(--line)"/>`:`<rect x="${X(i/10)}" y="${Y((j+1)/10)}" width="30" height="22" fill="none" stroke="var(--line)"/>`}
h+=`<line x1="${X(0)}" y1="${Y(-bias/w2)}" x2="${X(1)}" y2="${Y(-(w1+bias)/w2)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 4"/>`;
[[0.7,0.9],[0.2,0.9],[0.7,0.1],[0.2,0.1]].forEach(([p,q])=>{const v=sum(p,q);h+=`<circle cx="${X(p)}" cy="${Y(q)}" r="5" fill="var(--ink)"/><text x="${X(p)+9}" y="${Y(q)+(q>0.5?18:5)}" fill="var(--ink)" font-size="13">${v>0?v.toFixed(2):'0'}</text>`});
h+=`<line x1="80" y1="260" x2="380" y2="260" stroke="var(--mute)"/><line x1="80" y1="40" x2="80" y2="260" stroke="var(--mute)"/>
<text x="80" y="278" text-anchor="middle" fill="var(--mute)" font-size="13">0</text><text x="380" y="278" text-anchor="middle" fill="var(--mute)" font-size="13">1</text>
<text x="230" y="296" text-anchor="middle" fill="var(--ink)" font-size="13">user_age (scaled)</text>
<text x="70" y="264" text-anchor="end" fill="var(--mute)" font-size="13">0</text><text x="70" y="45" text-anchor="end" fill="var(--mute)" font-size="13">1</text>
<text x="44" y="150" text-anchor="middle" fill="var(--ink)" font-size="13" transform="rotate(-90 44 150)">video_sports</text>
<text x="410" y="56" fill="var(--ink)" font-size="14">neuron_42 = ReLU(${w1} x user_age</text>
<text x="410" y="78" fill="var(--ink)" font-size="14">+ ${w2} x video_sports - ${-bias})</text>
<text x="410" y="118" fill="var(--ink)" font-size="13">Magenta: output above 0.</text>
<text x="410" y="140" fill="var(--ink)" font-size="13">Darker means larger.</text>
<text x="410" y="174" fill="var(--ink)" font-size="13">Dashed line: weighted sum = 0.</text>
<text x="410" y="208" fill="var(--ink)" font-size="13">Positive only for older users</text>
<text x="410" y="230" fill="var(--ink)" font-size="13">with sports content.</text>
<text x="410" y="264" fill="var(--ink)" font-size="13">Largest output: ${top.toFixed(1)}, at (1, 1).</text>
<text x="410" y="286" fill="var(--mute)" font-size="13">Bias ${bias}: an illustration.</text>`;
svg.innerHTML=h})();
</script>
</figure>

The output is 0 on one side of the dashed line, and it rises along a straight slope on the other side. So a ReLU network builds a combination out of flat pieces. It approximates a product such as a x b, and it does not compute one exactly (See A5.7.3).

**Choosing the activation.**

| Activation | Formula | Used where | Why |
|---|---|---|---|
| ReLU | max(0, x) | every hidden layer | fast, a single comparison; slope 1 for x > 0, so gradients do not vanish; sparse, since many units output exactly 0 |
| sigmoid, tanh | S-shaped curves | not in hidden layers; a sigmoid ends the click and watch heads | slopes near 0 at large inputs, so gradients vanish and training converges slowly |
| LeakyReLU | max(0.01 x, x) | not used | fixes dead units, but slower than ReLU |
| GELU | a smooth version of ReLU | not used | about 2x slower; its popularity comes from Transformers |

GELU is the activation of Transformers such as GPT and BERT, which makes it popular. Its popularity comes from Transformers. ReLU is about 2x faster, and ReLU with BatchNorm already gives the stable training that GELU's smoothness offers. So use GELU only in a Transformer-based ranker, or when gradients stay unstable after BatchNorm.

**The rule.** The deep path is an MLP 300 -> 1,024 -> 512 -> 256 -> 128 with ReLU, BatchNorm and dropout. Each unit learns one combination through a weighted sum and a cut at 0. Later layers combine those combinations. No single weight shows them, so they are implicit.

**What goes wrong.** The deep path is the expensive part of the forward pass. It takes about 45ms of the 50ms forward-pass budget, against about 2ms for the cross path. So when latency rises, cut the deep path first. In one example, the deep path shrinks from 1M to 400k parameters, 60% fewer. If its time scales with its parameters, its 45ms falls at most to about 18ms. The 90ms ranking step then takes about 63ms, a 30% cut. The accuracy cost must be measured: a smaller ranker in A8.2 lost nDCG 0.72 -> 0.68 (See A8.2.3). Units can also die. A unit whose weighted sum is negative on every example outputs 0 and gets no gradient, so it stops learning. A dead-unit rate under about 5% is healthy (See B1.2.2).

> FIXED: Older notes said this shrink "cut latency by 63% for under 0.5% loss in performance". The deep path is about 45ms of the 90ms ranking step, so even removing it saves at most 50% of the step. The "under 0.5%" had no source, and a measured smaller ranker lost nDCG 0.72 -> 0.68.

> PITFALL: Switching the deep path to GELU because Transformers use it. GELU is about 2x slower, and ReLU with BatchNorm already trains stably. Switch only for a Transformer-based ranker, or when BatchNorm does not fix unstable gradients.

> KEY: The deep path is an MLP 300 -> 1,024 -> 512 -> 256 -> 128 with ReLU, BatchNorm and dropout. It has about 1.0M parameters, 8.7x the cross path. Each unit learns a combination by a weighted sum and a cut at 0, so the combinations are implicit. It takes about 45ms of the 50ms forward pass.

**Same pattern elsewhere.** Each architecture family has its usual activation. GELU is popular in Transformers, and this ranker's MLP uses ReLU. The general principle: keep the activation that the architecture family already uses, and change it only when you measure a problem, such as unstable gradients.

#### Check yourself

1. Take neuron_42 = ReLU(0.3 x user_age + 0.8 x video_sports - 0.8). Walk through it for an older user (0.7) and a younger user (0.2), each with a sports video (0.9). Why is the unit active for only one of them?
2. A job site's ranker also has a deep path. Design one first-layer unit that responds to senior jobs for experienced seekers. Its inputs are job_seniority and seeker_experience, both scaled from 0 to 1. What signs must the weights and the bias have?
3. A teammate wants to replace ReLU with GELU because GELU is more popular now. What do you answer?

<details><summary>Answers</summary>

1. Older user: 0.3 x 0.7 + 0.8 x 0.9 - 0.8 = 0.21 + 0.72 - 0.8 = 0.13, and ReLU keeps 0.13. Younger user: 0.06 + 0.72 - 0.8 = -0.02, and ReLU turns it into 0. The bias sets a threshold that a high video_sports alone does not pass. The sum is positive only when user_age is also high enough.
2. Both weights must be positive, so that each input pushes the sum up. The bias must be negative and large enough that one high input alone keeps the sum below 0. For example, take weights 0.5 and 0.5 with bias -0.7. Both inputs at 0.9 give 0.9 - 0.7 = 0.2, so the unit is active. One input at 0.9 and the other at 0.1 give 0.5 - 0.7 = -0.2, so the output is 0.
3. GELU's popularity comes from Transformers such as GPT and BERT. For a ranking MLP, ReLU is about 2x faster, and ReLU with BatchNorm already trains stably. So keep ReLU. Switch only for a Transformer-based ranker, or if gradients stay unstable after BatchNorm.

</details>

*Source: core A5.3 (Why Deep Network Complements Cross Network; Architecture Design: 300->1024->512->256->128; Activation Functions: ReLU Choice; How Implicit Interactions Emerge; Production Regularization & Hyperparameter Tuning; Debugging Deep Network Issues); core A5.3 (Implicit Interactions (Deep Network)); core A5.7 (Why Existing Interaction Architectures Stop Scaling); qa Q67, Q76.*

### A5.3.8 Combining the paths and sharing the heads


**The question.** Why does DCNv2 need both paths? Why are their outputs concatenated instead of added? And why do the three heads share one representation?

Each path learns well what the other learns badly. Concatenation keeps the two outputs side by side, so the heads can weight each path separately. The heads share the result, because the same user interests drive click, watch and engagement.

| Design | What it does | Result |
|---|---|---|
| cross path alone | computes products exactly, up to order 7, with about 115k parameters | misses interactions above order 7, and rare complex patterns |
| deep path alone | approximates any combination with ReLU units | needs many more parameters for pair products, and converges slowly |
| both | products from the cross path, other combinations from the deep path | converges faster, with fewer total parameters and better accuracy |

**Why the deep path alone struggles with a product.** A ReLU unit computes a weighted sum and cuts at 0. So a ReLU network is made of flat pieces, as the figure in A5.3.7 shows. A product such as a x b is curved, and flat pieces can only approximate it. A close fit needs many pieces. Take a x a between 0 and 1. The largest error is 0.25 with 1 piece, 0.016 with 4 pieces and 0.0025 with 10 (See A5.7.3). The cross path computes the product exactly, with one weight.

> EXAMPLE: Two candidates, with each path's output shortened to one number. This is an illustration.
>
> | Candidate | cross output | deep output | added | concatenated |
> |---|---|---|---|---|
> | P | 0.9 | 0.1 | 1.0 | [0.9, 0.1] |
> | Q | 0.1 | 0.9 | 1.0 | [0.1, 0.9] |

Added, P and Q both read 1.0. So the heads cannot tell which path produced the value. Concatenated, P and Q stay different, so each head can learn its own weight for each path. The real outputs also have different lengths, 300 and 128, so a position-by-position sum is not defined. An average has the same problem. It also mixes values from two different computations, whose scales can differ.

The steps after the two paths:

1. The concatenation step joins the cross output (300 numbers) and the deep output (128 numbers) end to end: 428 numbers.
2. An optional shared linear layer reads the 428 numbers.
3. Each head is one linear layer on the shared numbers. The click head maps 428 numbers to 1, the watch head 428 to 1, and the engagement head 428 to 4.
4. The heads' weights add up to 428 + 428 + 428 x 4 = 2,568, about 2.6k.

A separate tower per task, 428 -> 1,024 -> 128, would cost about 569k weights per task. For three tasks that is about 1.7M, against 2.6k for three heads.

**Why sharing helps.** The same user interests drive click, watch and engagement. So training any head also trains the shared layers that the other heads read. This is positive transfer (See A5.2.4). It matters most for the engagement head. Engagement positives are only 2% of training rows, so that head alone sees few positives. Through the shared 428 numbers, it uses what the click and watch heads learned from their more frequent labels.

**Keeping the paths apart also helps debugging.** When ranking quality drops, an ablation trains the model without one path and compares the results. The comparison shows how much of the quality comes from each path (See A5.6.1).

**The rule.** DCNv2 joins two paths that fail in different places. The cross path computes products exactly, up to order 7. The deep path approximates other combinations with flat pieces. Concatenation keeps both outputs intact, as 300 + 128 = 428 numbers. Three thin heads share those numbers for 2,568 weights, and the rare engagement head learns from the frequent signals.

**What goes wrong.** Drop the cross path, and the deep path must approximate every pair product with flat pieces. That takes many more parameters and slower training. Drop the deep path, and the model has nothing beyond order 7, so it misses rare complex patterns. Give each task its own tower, and the heads cost about 1.7M weights instead of 2,568. The engagement tower would then train on its 2% of positives alone.

> PITFALL: Adding the two path outputs to save a layer. Candidates P and Q above both become 1.0, so the heads can no longer tell which path produced the value. The outputs also have 300 and 128 numbers, so a position-by-position sum does not exist.

> KEY: The cross path computes products exactly up to order 7, and the deep path approximates other combinations. Concatenation keeps them apart as 428 numbers. Three heads read those 428 numbers with 2,568 weights, against about 569k per separate tower. Sharing lets the rare engagement head learn from the click and watch signals.

**Same pattern elsewhere.** Other rankers also join two paths of different kinds. Wide & Deep joins a wide part for memorization with a deep part for generalization. DeepFM joins an FM, which models pairs, with an MLP (See A5.3.10). The general principle: join a path that computes a known form exactly with a path that can approximate any form. Then let the heads weight the two.

#### Check yourself

1. Walk through candidates P (cross 0.9, deep 0.1) and Q (cross 0.1, deep 0.9) under adding and under concatenation. What can a head learn in each case?
2. An online store's ranker shares a 428-number representation across three heads: click, add-to-cart and purchase. Each head is one linear layer with one output. Clicks are 10% of training rows, add-to-cart 3% and purchases 0.5%. How many weights do the heads add, and which head gains most from sharing?
3. A teammate removes the cross path to save latency. What do you expect, and what would you check?

<details><summary>Answers</summary>

1. Added, P gives 0.9 + 0.1 = 1.0 and Q gives 0.1 + 0.9 = 1.0. So the head sees the same number for both, and it cannot learn to trust one path more than the other. Concatenated, P is [0.9, 0.1] and Q is [0.1, 0.9]. The head has one weight per position, so it can learn how much each path predicts its signal.
2. 3 x 428 = 1,284 weights, plus 3 biases. The purchase head gains most, because purchases are the rarest positives at 0.5%. Alone it would see few positives. Through the shared layers it uses what the click and add-to-cart heads learned.
3. The cross path takes only about 2ms of the 50ms forward pass, and the deep path about 45ms. So removing it saves little time. The deep path must then approximate every pair product with flat pieces, which needs more parameters and converges more slowly. Check with an ablation before shipping: compare the full model with the deep-only model offline (See A5.6.1).

</details>

*Source: core A5.3 (Why Deep Network Complements Cross Network; Debugging Deep Network Issues); core A5.3 (Concatenation: Why Cross + Deep?; Multi-Task Heads (Shared Representations); DCNv2 vs Alternatives); core A5.7 (Why Existing Interaction Architectures Stop Scaling); core A5.2 (4.2 Task Relationships: Positive vs Negative Transfer); core A5.3 (Ranking Stage: Why DCNv2 Over Wide & Deep?); qa Q66, Q70; review R01 #8.*

### A5.3.9 Normalization: BatchNorm, not LayerNorm


**The question.** Which normalization keeps the deep path stable, and why that one?

The deep path uses BatchNorm. The ranker trains with large batches, so batch statistics are reliable, and BatchNorm costs nothing at serving. LayerNorm solves a different problem, small or variable batches, and the ranker does not have that problem.

B1 introduces both layers (See B1.3.3). They differ in which numbers they average together.

| | BatchNorm | LayerNorm |
|---|---|---|
| Averages over | one unit, across the samples of a batch | one sample, across its units |
| Needs | a large batch, for reliable statistics | nothing: works at any batch size |
| Usual home | MLPs and CNNs | Transformers, such as GPT and BERT |
| At serving | uses the statistics saved in training | computes statistics for each example |

> EXAMPLE: One unit in layer 1 of the deep path, across a batch of three examples. Its outputs are [0, 100, 200]. The unit follows ReLU, so no output is negative.

1. BatchNorm computes this unit's mean over the batch: (0 + 100 + 200) / 3 = 100.
2. It computes the standard deviation over the batch: 81.6.
3. It subtracts the mean and divides by the standard deviation: [-1.22, 0, 1.22]. These three values have mean 0, which is a quick check on the arithmetic.
4. It multiplies by gamma and adds beta, two learned weights for this unit (See B1.3.1).

**Why this allows a higher learning rate.** Without BatchNorm, layer 2 receives inputs that range from 0 to 200. Gradient sizes then differ a lot between layers. A learning rate that is safe for one layer makes another layer's update far too large, and training diverges. With BatchNorm, layer 2 receives values between about -1.3 and 1.1 at every step. So gradient sizes stay consistent between layers, a higher learning rate is safe, and training converges faster.

**Why it also regularizes.** The batch mean and standard deviation change a little from batch to batch. That adds a small amount of noise to each unit's output in training. The noise acts as mild regularization.

**Why BatchNorm fits the ranker.** The ranker trains at batch 256, inside the band of 100 to 1,000 samples where batch statistics are reliable. So BatchNorm's requirement is met. LayerNorm works at any batch size and any sequence length. Transformers process sequences of many lengths, so they use LayerNorm. That does not make BatchNorm outdated. BatchNorm was displaced in Transformers, and in MLPs it was not. For a ranking MLP it remains the proven, faster choice.

**At serving.** BatchNorm computes no statistics at serving. It uses the mean and variance saved in training. So for each unit it is a fixed multiply and add. It can be merged into a neighbouring linear layer at no extra cost. LayerNorm computes a mean and a standard deviation for every example, at every request.

**The serving trap.** The ranker scores about 100 candidates per request, as one batch. Those 100 are one user's shortlist, and they are not a random sample of the training data. Suppose BatchNorm normalized over them. Then every user's candidates would be pushed to mean 0 and standard deviation 1, whatever their real level. A user whose candidates are all strong would see them pulled toward average. So every score would shift. The figure shows two users with three candidates each, at one unit.

<figure class="viz" id="viz-A5-3-9-trap">
<div class="ctl"><button type="button" data-m="0">Saved statistics (serving mode)</button><button type="button" data-m="1">This request's statistics (the trap)</button></div>
<svg viewBox="0 0 700 296" role="img" aria-label="One unit's raw outputs for two users with three candidates each, and the same outputs after BatchNorm, using either the statistics saved in training or each request's own statistics"></svg>
<figcaption>Top line: one unit's raw output for user A's three candidates (magenta) and user B's (blue). Bottom line: the same outputs after BatchNorm. The saved mean 100 and standard deviation 50 are an illustration.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-3-9-trap'),svg=f.querySelector('svg');
const A=[150,175,200],B=[25,50,75],mu=100,sd=50;
const mean=v=>v.reduce((s,t)=>s+t,0)/v.length,std=v=>{const m=mean(v);return Math.sqrt(v.reduce((s,t)=>s+(t-m)*(t-m),0)/v.length)};
const RX=v=>110+v/250*540,NX=z=>110+(z+2.5)/5*540,f2=z=>(Math.abs(z)<0.005?0:z).toFixed(2);
const draw=m=>{const nA=A.map(t=>m?(t-mean(A))/std(A):(t-mu)/sd),nB=B.map(t=>m?(t-mean(B))/std(B):(t-mu)/sd);
let h=`<text x="10" y="24" fill="var(--ink)" font-size="15">${m?`The trap: A uses mean ${mean(A)} and std ${std(A).toFixed(1)}; B uses mean ${mean(B)} and std ${std(B).toFixed(1)}.`:`Serving mode: every request uses the saved mean ${mu} and std ${sd}.`}</text>
<text x="10" y="94" fill="var(--mute)" font-size="13">raw output</text><line x1="110" y1="90" x2="650" y2="90" stroke="var(--mute)"/>`;
[0,50,100,150,200,250].forEach(v=>{h+=`<line x1="${RX(v)}" y1="86" x2="${RX(v)}" y2="94" stroke="var(--mute)"/><text x="${RX(v)}" y="128" text-anchor="middle" fill="var(--mute)" font-size="13">${v}</text>`});
const ref=m?[[mean(A),'var(--c2)','A mean '+mean(A)],[mean(B),'var(--c1)','B mean '+mean(B)]]:[[mu,'var(--c4)','saved mean '+mu]];
ref.forEach(([v,c,t])=>{h+=`<line x1="${RX(v)}" y1="62" x2="${RX(v)}" y2="112" stroke="${c}" stroke-width="2" stroke-dasharray="5 4"/><text x="${RX(v)}" y="54" text-anchor="middle" fill="${c}" font-size="13">${t}</text>`});
A.forEach(v=>{h+=`<circle cx="${RX(v)}" cy="78" r="6" fill="var(--c2)"/>`});B.forEach(v=>{h+=`<circle cx="${RX(v)}" cy="102" r="6" fill="var(--c1)"/>`});
h+=`<text x="${RX(A[2])+12}" y="83" fill="var(--c2)" font-size="13">user A</text><text x="${RX(B[0])-12}" y="107" text-anchor="end" fill="var(--c1)" font-size="13">user B</text>`;
h+=`<text x="10" y="204" fill="var(--mute)" font-size="13">normalized</text><line x1="110" y1="200" x2="650" y2="200" stroke="var(--mute)"/>`;
[-2,-1,0,1,2].forEach(z=>{h+=`<line x1="${NX(z)}" y1="196" x2="${NX(z)}" y2="204" stroke="var(--mute)"/><text x="${NX(z)}" y="238" text-anchor="middle" fill="var(--mute)" font-size="13">${z}</text>`});
nA.forEach(z=>{h+=`<circle cx="${NX(z)}" cy="188" r="6" fill="var(--c2)"/>`});nB.forEach(z=>{h+=`<circle cx="${NX(z)}" cy="212" r="6" fill="var(--c1)"/>`});
h+=`<text x="${NX(Math.max(...nA))+12}" y="193" fill="var(--c2)" font-size="13">user A</text><text x="${NX(Math.min(...nB))-12}" y="217" text-anchor="end" fill="var(--c1)" font-size="13">user B</text>`;
const l1=`User A gets [${nA.map(f2).join(', ')}], and user B gets [${nB.map(f2).join(', ')}].`;
const l2=m?'Both users get the same values, so every score shifts.':"A's candidates stay above B's, as they were in training.";
h+=`<text x="10" y="264" fill="var(--ink)" font-size="14">${l1}</text><text x="10" y="286" fill="var(--ink)" font-size="14">${l2}</text>`;
svg.innerHTML=h;f.querySelectorAll('button').forEach(q=>q.setAttribute('aria-pressed',String(+q.dataset.m===m)))};
f.querySelectorAll('button').forEach(q=>q.addEventListener('click',()=>draw(+q.dataset.m)));draw(0)})();
</script>
</figure>

**The rule.** The ranker's deep path uses BatchNorm. It trains at batch 256, so the batch statistics are reliable. BatchNorm allows a higher learning rate and adds mild regularization. At serving it uses the saved statistics, which costs nothing. LayerNorm is the choice for small or variable batches and for Transformers.

**What goes wrong.** Serving BatchNorm with each request's own statistics shifts every score. In the figure, user A's strong candidates and user B's weak candidates both become [-1.22, 0, 1.22]. So a candidate's score depends on the other candidates in its request.

> FIXED: An earlier answer normalized [-50, 100, 200] to [-0.8, 1.2, 1.9]. Those values add up to 2.3, and values after BatchNorm must have mean 0. The correct result was [-1.30, 0.16, 1.14]. That example also fed BatchNorm a negative value, which cannot occur after ReLU, so the example above uses [0, 100, 200].

> WEAK: These two are easy to confuse: "LayerNorm removes the differences between users" and "LayerNorm removes two things per user". Take three users with ages 20, 40 and 60 and watch hours 1, 3 and 5. BatchNorm turns each column into [-1.22, 0, 1.22], so the users stay apart. LayerNorm turns every user into [1, -1], so they become identical. That total collapse happens only because each row has 2 numbers. With 300 numbers per row, 298 stay free. LayerNorm then removes each user's overall level and spread. That is a small but real loss, because "all numbers large" can mean a heavy user. The test: count the numbers per row.

> PITFALL: Serving BatchNorm in training mode, so that each request's ~100 candidates set the statistics. A user whose candidates are all strong gets them pushed toward average. So scores shift from user to user, and a candidate's score depends on the other candidates in its request. Serve with the saved statistics, which is evaluation mode.

> KEY: The ranker uses BatchNorm at batch 256, inside the 100-1,000 band where batch statistics are reliable. BatchNorm allows a higher learning rate and adds mild regularization. At serving it uses the saved statistics, a fixed rescale at no cost. LayerNorm is for small or variable batches and for Transformers.

**Same pattern elsewhere.** A Transformer encoder for text or for a watch history sees sequences of many lengths. It may also serve one sequence at a time. So it uses LayerNorm (See A3.4). The general principle: choose the normalization by the batches you have, in training and at serving.

#### Check yourself

1. Walk through BatchNorm on one unit whose outputs across a batch of three are [0, 100, 200]. Why does this make a higher learning rate safe?
2. A Transformer encoder for search queries trains on batches of anywhere from 1 to 512 queries. BatchNorm or LayerNorm, and why? What does LayerNorm remove from each example, and does it matter more with 2 features or with 300?
3. After a deploy, the ranker's BatchNorm runs in training mode at serving. What happens to the scores of a user whose 100 candidates are all strong?

<details><summary>Answers</summary>

1. The mean is (0 + 100 + 200) / 3 = 100, and the standard deviation is 81.6. Subtracting the mean and dividing by the standard deviation gives [-1.22, 0, 1.22], with mean 0. Then gamma and beta rescale it. Layer 2 now receives values near -1.3 to 1.1 at every step, instead of -50 to 200. So gradient sizes stay consistent between layers, and one higher learning rate is safe for all of them.
2. LayerNorm. Batches as small as 1 give unreliable batch statistics, and a batch of 1 has a mean equal to its only value. LayerNorm computes statistics for each example across its features, so it works the same at any batch size. It removes each example's overall level and spread. With 2 features only the sign survives, so all examples can collapse to the same values. With 300 features, 298 numbers stay free, so the loss is small but real.
3. BatchNorm normalizes over that request's 100 candidates, so they are pushed to mean 0 and standard deviation 1. The user's strong candidates are pulled toward average, and their scores shift. Another user's weak candidates are pushed up in the same way. So a candidate's score depends on the other candidates in its request. The fix is to serve with the saved statistics, in evaluation mode.

</details>

*Source: core B1.4 (Production Regularization & Hyperparameter Tuning: Batch Normalization; BatchNorm or LayerNorm for ranking?; At serving); core B1.3 (2.2 Normalization (Stabilize Training)); core A5.4 (Data Pipeline: Raw Features to Tensors); qa Q74, Q75; review R01 #14, R02 #3.*

### A5.3.10 Choosing an architecture: DCNv2 vs alternatives


**The question.** When is DCNv2 worth its cost, compared with a simpler ranker?

The interaction order the task needs decides it. If pairs of features carry the signal, DeepFM is enough, and it is simpler with lower latency. If interactions of three or more features carry real signal, DCNv2 is worth its cost. Nobody can tell in advance which case holds. So the decision comes from an A/B test against a DeepFM baseline.

A factorization machine (FM) gives each feature an embedding, a short list of learned numbers. It scores each pair of features by the dot product of their two embeddings. So it models pairs, order 2, and nothing higher (See A5.7.4). DeepFM runs an FM and an MLP side by side.

> EXAMPLE: Two interactions from this system, and which architectures model them explicitly.
>
> | Interaction | Order | DeepFM's FM | DCNv2's cross path |
> |---|---|---|---|
> | user_sports_interest x video_sports_content | 2 | yes | yes, after 1 layer |
> | user_age x video_length x time_of_day | 3 | no; only its MLP can approximate it | yes, after 2 layers |

| Architecture | Explicit interactions | Cost | Interpretability | Main drawback |
|---|---|---|---|---|
| DCNv2 | learned cross layers, up to order 7 with 6 layers | 19,200 weights per cross layer at rank 32; latency slightly above DeepFM | medium: the cross weights can be inspected | more hyperparameters, more complex to implement |
| DeepFM | FM, pairs only | lower latency than DCNv2 | low | nothing explicit above order 2 |
| Wide & Deep | crosses chosen by hand | high efficiency | low | a human must specify the crosses in advance |
| AutoInt | multi-head attention, O(d^2) | low efficiency | low | the attention cost |

The decision takes four steps.

1. The team ships DeepFM first, as the fast, low-risk baseline.
2. The team trains DCNv2 on the same data and A/B tests it against DeepFM.
3. If DCNv2 wins by a measurable margin within the latency budget, the higher orders carry signal. Then DCNv2 is worth its cost.
4. If the two arms tie, the higher orders carry no signal in this data. Then DCNv2 buys complexity and latency for nothing, and DeepFM stays.

The number of cross layers can be tested the same way, with a control arm and arms of 6, 8 and 10 layers, 25% of traffic each (See A7.8.2).

**When to choose each.**

- Choose DeepFM when the task is relatively simple and pairs capture the signal. Choose it when latency is tight and the accuracy gain does not justify the cost. And use it as a fast, low-risk first baseline.
- Choose DCNv2 for multi-task ranking with complex interactions, as in this system. Choose it when gains from high-order interactions show up in A/B tests, and when the 100ms budget allows it.

**DCNv2's case in this system.** Three facts support DCNv2 here. First, its cross layer costs O(d x r) weights: 2 x 300 x 32 = 19,200 per layer, against 90,000 at full rank. Second, stacking layers captures multi-hop interactions: 6 layers reach order 7. Third, it was published with production-scale results (Wang et al. 2021). Its cross weights can also be inspected. Wide & Deep lost for a different reason. Its wide part needs crosses that a human must specify in advance, and DCNv2 learns them from data (See A5.3.2).

**The rule.** Ask which interaction order the task needs. DeepFM covers pairs, with lower latency and fewer hyperparameters. DCNv2 reaches order 7 with 6 layers, at 19,200 weights per layer. Ship the simpler model as a baseline, and let an A/B test decide.

**What goes wrong.** A team that ships DCNv2 with no baseline cannot know whether the higher orders help. If they carry no signal, DCNv2 adds complexity and latency for nothing. A bigger DCNv2 also stops paying at very large scale: a larger cross network gave no quality gain (See A5.7.3).

> PITFALL: Shipping DCNv2 without a simpler baseline. If high-order interactions carry no signal in your data, DCNv2 buys complexity and latency for nothing. Only an A/B test against DeepFM shows which case you are in.

> KEY: The interaction order the task needs decides the architecture. DeepFM models pairs and has lower latency. DCNv2 reaches order 7 with 6 layers, at 19,200 weights per layer. Decide with an A/B test against a DeepFM baseline.

**Same pattern elsewhere.** The same rule chose other parts of this system. TTNN won over matrix factorization, because MF needs interaction history that a new item lacks. MMR won over learned re-ranking, because learned re-ranking needs diversity labels that nobody can define. DCNv2 won over Wide & Deep, because Wide & Deep needs crosses chosen in advance (See A9.2.1). The general principle: before asking which option is better, ask what each option requires and whether you have it.

#### Check yourself

1. Take two interactions: sports interest x sports content, and age x video length x time of day. Walk through which of them DeepFM and DCNv2 each model explicitly. What happens to the second one in DeepFM?
2. A small job site ranks 30 candidate jobs per request, with a 20ms budget for its model. Its strongest signals look like pairs, such as seeker skill x job skill. Which architecture do you start with, and how do you decide whether to move?
3. Your A/B test of DCNv2 against DeepFM ends in a tie, and DCNv2 is slower. What do you conclude, and what do you ship?

<details><summary>Answers</summary>

1. The sports pair has order 2. DeepFM's FM models it, and DCNv2's cross path builds it after 1 layer. The age x length x time interaction has order 3. DCNv2's cross path can build it after 2 layers. DeepFM's FM stops at pairs, so only its MLP can approximate the three-way interaction, with flat pieces and no explicit weight.
2. Start with DeepFM. The signals look like pairs, the latency budget is tight, and DeepFM is the fast, low-risk baseline. Then A/B test DCNv2 against it. Move only if DCNv2 wins by a measurable margin and still fits the 20ms budget.
3. The higher-order interactions carry no signal in this data. So DCNv2 buys complexity and latency for nothing. Ship DeepFM, the simpler and faster model.

</details>

*Source: core A5.3 (Strategy 4: A Simpler Architecture (DeepFM instead of DCNv2)); core A5.3 (DCNv2 vs Alternatives); core A1.3 (What Is True Across All of Them; Ranking Stage: Why DCNv2 Over Wide & Deep?); core A7.8 (Experiment Design); core A5.7 (Why Existing Interaction Architectures Stop Scaling); qa Q71.*

#### What to remember

- Bagging keeps one tree's bias and cuts the variance to rho x sigma^2 + (1 - rho) x sigma^2 / B. Boosting fits each tree to the negative gradient and mainly cuts bias. The ranker is a neural network, because it must embed 500M users and 3B videos and train continually. Wide and Deep adds hand-listed crosses to an MLP; DCNv2 learns the crosses instead.
- DCNv2 reads x_0 of 300 numbers. The cross path has 6 layers of 300 numbers at rank 32, and the deep path goes 300 -> 1,024 -> 512 -> 256 -> 128. The concatenation has 428 numbers, and the heads have 1, 1 and 4 outputs.
- One cross layer is `x_{l+1} = x_0 * (W_l x_l + b_l) + x_l`. The table gives each position its own mix, the multiply by x_0 creates the products, and + x_l keeps the lower orders. A weight list (DCN v1) only rescales x_0.
- Order counts input features, and weights do not count. Each layer adds one order, so 6 layers reach order 7. That costs 115,200 parameters, against about 4.0 x 10^13 for one weight per combination.
- Rank 32 stores each cross table as two 300 x 32 tables. That is 19,200 weights instead of 90,000 per layer, and 115,200 instead of 540,000 for 6 layers: about 4.7x fewer. At r = 150 or above it saves nothing.
- The deep path has about 1.0M parameters, 8.7x the cross path, and takes about 45ms of the 50ms forward pass. It uses ReLU, because GELU is about 2x slower and its popularity comes from Transformers.
- The paths are concatenated into 428 numbers, and the three heads add 2,568 weights against about 569k per separate tower. BatchNorm trains at batch 256 and serves with the saved statistics.
- DeepFM models pairs with lower latency, and DCNv2 reaches order 7. An A/B test against a DeepFM baseline decides between them.
