## A7.5 Calibration and log loss

Every metric in A7.3 and A7.4 reads only the order of the scores. The serving blend reads the scores as numbers: it multiplies each head's probability by a weight and adds the results (See A5.5.1). So a head can rank videos well and still hand the blend wrong numbers. This module asks how to measure the score values, and how to correct them. It comes after the rank metrics, because it starts from what they cannot see. Topic A7.5.1 shows that a rescale of every score leaves every rank metric unchanged, and what the same rescale does to the blend. Topic A7.5.2 teaches log loss, the metric that reads the values. It adds RIG to compare log loss across datasets, and the reliability diagram to locate an error. Topic A7.5.3 shows how a calibration step after each head corrects the values without changing the model.

**Builds on:** the serving blend and calibration before it (See A5.5.1 and A5.5.2), negative downsampling (See A2.1.5), and pos_weight (See A2.3.1).

### A7.5.1 Why rank metrics cannot see calibration

**The question.** Recall@K, nDCG@K, ROC-AUC and PR-AUC all score a model. Why can none of them tell whether its probabilities are right? And where in the system does a wrong probability cause a problem?

A probability is **calibrated** when it matches the rate that is actually observed. Of all impressions where a calibrated click head says 0.10, about 10% get a click.

> EXAMPLE: Five videos shown to one user. A and C were clicked. Model 1 scores the five videos. Model 2 is Model 1 with every score halved.
>
> | Video | Clicked | Model 1 | Model 2 (halved) |
> |---|---|---|---|
> | A | 1 | 0.90 | 0.45 |
> | B | 0 | 0.70 | 0.35 |
> | C | 1 | 0.60 | 0.30 |
> | D | 0 | 0.30 | 0.15 |
> | E | 0 | 0.10 | 0.05 |

Four steps score the two models.

1. **Each model sorts the five videos by score.** Both give A, B, C, D, E. Halving keeps every comparison: 0.70 is above 0.60, and 0.35 is above 0.30.
2. **ROC-AUC counts pairs.** It takes every pair of one clicked and one unclicked video, and counts the pairs where the clicked video scores higher. There are 2 x 3 = 6 pairs. A is above B, D and E. C is above D and E, and below B. So 5 of 6 pairs are in order, and ROC-AUC is 0.833 for both models (See A7.4.2).
3. **The other rank metrics read the same order.** Recall@K, Precision@K, nDCG@K, PR-AUC and AP depend only on which videos come first. So each one gives the same value for both models.
4. **Log loss reads the values.** Log loss averages -log of the probability that a model gave to what actually happened (See A7.5.2). Model 1 scores 0.456 and Model 2 scores 0.529. The order is the same, and the values are not, so only log loss differs.

The slider applies other multipliers to Model 1's scores.

<figure class="viz" id="viz-A7-5-1-rescale">
<div class="ctl"><label for="s751">Every score multiplied by</label><input type="range" id="s751" min="0" max="7" step="1" value="1"><output id="o751"></output></div>
<svg viewBox="0 0 700 272" role="img" aria-label="Five scores on a 0 to 1 axis for Model 1 and for the same scores times a multiplier, with lines joining each video, and the ROC-AUC, log loss and mean prediction of both rows"></svg>
<figcaption>Top row: Model 1. Bottom row: the same scores times the chosen number. Magenta dots were clicked, blue dots were not. The joining lines never cross, so the order and ROC-AUC never change. Log loss changes with the multiplier.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-5-1-rescale'),svg=f.querySelector('svg'),r=f.querySelector('#s751'),o=f.querySelector('#o751');
const C=[0.4,0.5,0.6,0.7,0.8,0.9,1.0,1.1],s=[0.90,0.70,0.60,0.30,0.10],y=[1,0,1,0,0],n=['A','B','C','D','E'];
const X=v=>110+560*v,f3=v=>v.toFixed(3);
const auc=t=>{let a=0,m=0;t.forEach((p,i)=>{if(!y[i])return;t.forEach((q,j)=>{if(y[j])return;m++;a+=p>q?1:p===q?0.5:0})});return a/m};
const ll=t=>t.reduce((a,p,i)=>a-(y[i]?Math.log(p):Math.log(1-p)),0)/t.length;
const mean=t=>t.reduce((a,b)=>a+b,0)/t.length;
const draw=()=>{const c=C[+r.value],t=s.map(v=>v*c);o.textContent=c.toFixed(1)+(c===0.5?' (Model 2)':c===1?' (Model 1 itself)':'');
let h=`<text x="8" y="20" font-size="14" fill="var(--ink)">Model 1 against every score x ${c.toFixed(1)}</text>`;
h+=`<text x="8" y="74" font-size="14" fill="var(--ink)">Model 1</text><text x="8" y="154" font-size="14" fill="var(--ink)">x ${c.toFixed(1)}</text>`;
h+=`<line x1="110" y1="70" x2="670" y2="70" stroke="var(--line)"/><line x1="110" y1="150" x2="670" y2="150" stroke="var(--line)"/>`;
[0,0.5,1].forEach(v=>{h+=`<line x1="${X(v)}" y1="145" x2="${X(v)}" y2="155" stroke="var(--mute)"/><text x="${X(v)}" y="194" font-size="13" text-anchor="middle" fill="var(--mute)">${v.toFixed(1)}</text>`});
s.forEach((v,i)=>{const a=X(v),b=X(t[i]),col=y[i]?'var(--c2)':'var(--c1)';
h+=`<line x1="${a}" y1="77" x2="${b}" y2="143" stroke="var(--mute)" stroke-dasharray="3 3"/>`;
h+=`<circle cx="${a}" cy="70" r="7" fill="${col}"/><circle cx="${b}" cy="150" r="7" fill="${col}"/>`;
h+=`<text x="${a}" y="54" font-size="13" text-anchor="middle" fill="var(--ink)">${n[i]}</text><text x="${b}" y="176" font-size="13" text-anchor="middle" fill="var(--ink)">${n[i]}</text>`});
h+=`<text x="8" y="222" font-size="14" fill="var(--ink)">ROC-AUC: ${f3(auc(s))} and ${f3(auc(t))}. Log loss: ${f3(ll(s))} and ${f3(ll(t))}.</text>`;
h+=`<text x="8" y="246" font-size="14" fill="var(--ink)">Mean prediction: ${mean(s).toFixed(2)} and ${mean(t).toFixed(2)}. The observed click rate is 0.40.</text>`;
h+=`<text x="8" y="266" font-size="13" fill="var(--mute)">Each pair of numbers is (Model 1, bottom row).</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

Move the slider from 0.4 to 1.1. ROC-AUC stays at 0.833 at every position, because the lines never cross. Log loss is 0.589 at 0.4 and 0.446 at 0.9. So log loss tells the eight positions apart, and ROC-AUC reads the same value at all of them.

**The general rule.** Any strictly increasing change of the scores keeps every order. Halving, adding a constant, multiplying by 3 and adding 0.2, taking a log or applying a sigmoid are all strictly increasing. So none of them changes Recall@K, Precision@K, nDCG@K, ROC-AUC, PR-AUC or AP. These six metrics are blind to the values.

**Where the values matter.** Two parts of the system read a score as a number.

1. **The serving blend.** It computes `score = 0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x P(any engagement)` for each candidate (See A5.5.1). Take two videos with true probabilities. X has 0.20 / 0.10 / 0.01 and scores 0.132. Y has 0.17 / 0.16 / 0.05 and scores 0.143, so Y ranks first. Now let the click head output 3 times the true click chance. X scores 0.332 and Y scores 0.313, so X ranks first. Nothing about the videos changed. The click head's own AUC is the same in both cases (See A5.5.2).
2. **A threshold rule,** such as "suppress a video if P(report) > 0.05". If the report head's outputs run 3 times too high, a video with a real 2% chance reads 0.06 and is suppressed. A threshold on an uncalibrated score has no fixed meaning.

**Where inflated outputs come from.** Two training choices inflate a head's probabilities on purpose.

- **Negative downsampling** keeps all clicked rows and only some unclicked rows. This system keeps one unclicked row per click, so the training set is about 50% clicks, while real traffic clicks 8.5% of the time. The click head learns the training rate. It says 0.50 for an average video whose real click chance is 0.085 (See A2.1.5).
- **pos_weight** is a setting of the binary cross-entropy loss that counts each positive row N times (See A2.3.1). It raises the head's predicted probabilities. This system uses no pos_weight. A head trained with it would need the same correction.

In both cases the order of the head's outputs can still be right. So every rank metric reads well, and none of them warns that the values are wrong.

**What goes wrong.** A launch gated on AUC alone cannot see a calibration error. Suppose a retrain changes the downsampling share, or a release skips the calibration step. AUC reads the same. The blend then gives the click head more weight than its 0.5 says, and the served order changes. A 3x inflation acts like a click weight of 1.5 (See A5.5.2).

> KEY: The six rank metrics read only the order, so a strictly increasing rescale of every score changes none of them. The blend and every threshold read the values. So a head that feeds the blend needs a metric that reads the values (log loss) and a step that corrects them (calibration).

> PITFALL: Concluding that a calibration step did nothing because AUC did not change. Calibration keeps the order, so AUC cannot change. The step changes the values, and only a value metric such as log loss shows it.

**Same pattern elsewhere.** A fraud model trained with pos_weight 20 blocks transactions that score above 0.90. A transaction with a real fraud chance of 31% scores about 0.90, so many legitimate transactions are blocked (See A5.5.2). Its AUC looks the same with or without the inflation. In general, any step that uses a score as a number needs calibrated scores. A step that uses only the order does not.

#### Check yourself

1. Walk through why Model 1 and Model 2 in the example have the same ROC-AUC and different log loss.
2. A moderation team trains a harm head on a set with equal numbers of harmful and safe posts. Live, 1% of posts are harmful. The team removes every post that scores above 0.5, and it reports AUC 0.95. What is wrong, and why does the AUC not show it?
3. Which of these changes ROC-AUC: multiplying every score by 3 and adding 0.2, the calibration map of A5.5.2, or replacing every score s by 1 - s?

<details><summary>Answers</summary>

1. Both models sort the videos A, B, C, D, E, because halving keeps every comparison. ROC-AUC counts the clicked-above-unclicked pairs. A is above B, D and E, and C is above D and E, so 5 of 6 pairs are in order for both models: 0.833. Log loss uses the probability given to what happened. A at 0.90 costs -log(0.90), and A at 0.45 costs -log(0.45), which is larger. Summed over the five rows, Model 1 scores 0.456 and Model 2 scores 0.529.
2. The training set is 50% harmful, so the head learned that rate. An average post scores about 0.5, while its real chance of harm is about 1%. A threshold of 0.5 therefore removes a large share of safe posts. AUC reads only the order of the scores, and the order can be right while every value is too high. A calibration step fitted on held-out posts at the real 1% rate fixes the values (See A7.5.3).
3. Only 1 - s changes it. It reverses every comparison, so the 5 of 6 pairs in order become 1 of 6, and ROC-AUC falls from 0.833 to 0.167. The other two changes are strictly increasing, so they keep the order and ROC-AUC.

</details>

*Source: core A7.5 (What These Metrics Do Not Measure: Calibration; Connection to pos_weight); core A7.3 (What Each Metric Reads); core A5.5 (Choosing the Blend Weights); core A2.1 (Note on the label rates); qa Q121, Q123; review R01 #9, R02 #19, R02 #20.*

### A7.5.2 Log loss, RIG and the calibration diagnostics

**The question.** Which number reads the score values, how is it read, and how is it compared across datasets with different positive rates?

Log loss is that number. It is read beside AUC, and RIG rescales it against the base rate so that two datasets can be compared.

```
log loss = -(1/N) x sum_i [ y_i x log(p_i) + (1 - y_i) x log(1 - p_i) ]
```

Here y_i is 1 if row i was clicked and 0 if not, p_i is the predicted click probability, and log is the natural log. For a clicked row only the first term counts, so the row costs -log(p_i). For an unclicked row it costs -log(1 - p_i). So each row pays -log of the probability the model gave to what actually happened.

> EXAMPLE: One clicked row, scored by four different predictions.
>
> | Predicted P(click) | Cost of the row, -log(p) | Brier cost, (1 - p)^2 |
> |---|---|---|
> | 0.90 | 0.105 | 0.010 |
> | 0.50 | 0.693 | 0.250 |
> | 0.10 | 2.303 | 0.810 |
> | 0.01 | 4.605 | 0.980 |
>
> The confident wrong prediction, 0.01, costs about 44 times as much as the confident right one, 0.90.

**Why the lowest log loss needs the true probability.** Take a group of rows that are clicked 60% of the time, and let a model predict the same p for every row in the group.

1. **The clicked rows,** 60% of the group, each cost -log(p).
2. **The unclicked rows,** the other 40%, each cost -log(1 - p).
3. **So the group's average cost** is -(0.6 x log(p) + 0.4 x log(1 - p)). At p = 0.6 it is 0.673. At p = 0.5 it is 0.693, at p = 0.7 it is 0.696, and at p = 0.9 it is 0.984.
4. **The minimum is at p = 0.6,** the true rate. Predicting 0.9 for an event that happens 60% of the time raises log loss by 0.311.

A metric with this property is called a **proper scoring rule**: its expected value is lowest only when the prediction equals the true probability. So a model cannot improve its log loss by reporting a probability other than the true one. AUC computed on the group does not change, because every row in it gets the same score.

<figure class="viz" id="viz-A7-5-2-proper">
<div class="ctl"><span><label for="q752">True rate of the group</label> <input type="range" id="q752" min="1" max="9" step="1" value="6"> <output id="oq752"></output></span><span><label for="p752">Predicted p</label> <input type="range" id="p752" min="1" max="19" step="1" value="18"> <output id="op752"></output></span></div>
<svg viewBox="0 0 700 316" role="img" aria-label="Expected log loss and expected Brier score of a group of rows, as the predicted probability changes, with the minimum of both curves at the true rate"></svg>
<figcaption>Expected cost per row for a group with the chosen true rate, when every row is predicted p. Magenta: log loss. Blue: Brier score. Both curves have their lowest point at the true rate, marked by the dashed line. Log loss above 2.0 is cut off.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-5-2-proper'),svg=f.querySelector('svg'),rq=f.querySelector('#q752'),rp=f.querySelector('#p752'),oq=f.querySelector('#oq752'),op=f.querySelector('#op752');
const X=p=>70+600*p,Y=v=>256-100*v;
const L=(q,p)=>-(q*Math.log(p)+(1-q)*Math.log(1-p)),B=(q,p)=>q*(1-p)*(1-p)+(1-q)*p*p;
const path=g=>{let d='',on=false;for(let i=1;i<100;i++){const p=i/100,v=g(p);if(v<=2){d+=(on?'L':'M')+X(p).toFixed(1)+' '+Y(v).toFixed(1)+' ';on=true}else on=false}return d};
const draw=()=>{const q=+rq.value/10,p=+rp.value/20;oq.textContent=q.toFixed(1);op.textContent=p.toFixed(2);
let h=`<text x="8" y="20" font-size="14" fill="var(--ink)">Predict ${p.toFixed(2)} for rows clicked ${Math.round(q*100)}% of the time: log loss ${L(q,p).toFixed(3)}, Brier ${B(q,p).toFixed(3)}.</text>`;
h+=`<text x="8" y="40" font-size="14" fill="var(--ink)">Predict the true rate ${q.toFixed(1)}: log loss ${L(q,q).toFixed(3)}, Brier ${B(q,q).toFixed(3)}. AUC of the group does not change.</text>`;
[0,0.5,1,1.5,2].forEach(v=>{h+=`<line x1="70" y1="${Y(v)}" x2="670" y2="${Y(v)}" stroke="var(--line)"/><text x="62" y="${Y(v)+4}" font-size="13" text-anchor="end" fill="var(--mute)">${v.toFixed(1)}</text>`});
[0,0.25,0.5,0.75,1].forEach(v=>{h+=`<text x="${X(v)}" y="274" font-size="13" text-anchor="middle" fill="var(--mute)">${v}</text>`});
h+=`<line x1="${X(q)}" y1="56" x2="${X(q)}" y2="256" stroke="var(--mute)" stroke-dasharray="5 4"/>`;
h+=`<path d="${path(x=>B(q,x))}" fill="none" stroke="var(--c1)" stroke-width="2.5"/><path d="${path(x=>L(q,x))}" fill="none" stroke="var(--c2)" stroke-width="2.5"/>`;
const lp=L(q,p);if(lp<=2)h+=`<circle cx="${X(p)}" cy="${Y(lp)}" r="6" fill="var(--c2)"/>`;
h+=`<circle cx="${X(p)}" cy="${Y(B(q,p))}" r="6" fill="var(--c1)"/>`;
h+=`<text x="370" y="292" font-size="13" text-anchor="middle" fill="var(--mute)">predicted p, the same for every row of the group</text>`;
h+=`<text x="8" y="310" font-size="13" fill="var(--c2)">magenta: expected log loss</text><text x="220" y="310" font-size="13" fill="var(--c1)">blue: expected Brier score</text>`;
svg.innerHTML=h};
rq.addEventListener('input',draw);rp.addEventListener('input',draw);draw()})();
</script>
</figure>

**Read log loss with AUC beside it.** Log loss decreases for two different reasons. Better **refinement** means the model separates clicked rows from unclicked rows better, and AUC sees that too. Better **calibration** means the values match the observed rates, and AUC does not see that. So one log-loss number mixes the two, and AUC separates them.

| AUC | Log loss | What happened |
|---|---|---|
| flat | improved | calibration fixed, ranking unchanged. No rank metric shows this |
| improved | flat | ranking improved, and calibration got worse by about as much |
| improved | improved | a real improvement |
| flat | worse | something rescaled the scores. Look for a missing calibration step |

The two models of A7.5.1 show the last row. AUC stays at 0.833, and log loss rises from 0.456 to 0.529, because Model 2 halved every score.

**Why raw log loss cannot be compared across datasets.** The simplest model predicts the positive rate p for every row. It is called the **base-rate predictor**. Its log loss is

```
H(p) = -[ p x log(p) + (1 - p) x log(1 - p) ]        p = the positive rate
```

H(p) is 0.0980 at p = 0.02, 0.2908 at p = 0.085 (the product click rate) and 0.6931 at p = 0.50, its maximum. So a rare label gives a small log loss even to a model that learned nothing. Take a log loss of 0.12. At p = 0.02 it is worse than the base-rate predictor. At p = 0.50 it is far better.

**NE and RIG.** Dividing by H(p) removes the dependence on the positive rate.

```
NE  = (model log loss) / H(p)        normalized entropy
RIG = 1 - NE                         relative information gain
```

At p = 0.02, where H(p) = 0.0980:

| Model log loss | NE | RIG | Reading |
|---|---|---|---|
| 0.0980 | 1.000 | 0.000 | no better than the base rate |
| 0.0850 | 0.867 | +0.133 | better than the base rate |
| 0.0500 | 0.510 | +0.490 | much better |
| 0.0000 | 0.000 | +1.000 | perfect |
| 0.1200 | 1.224 | -0.224 | worse than the base rate |

RIG runs from minus infinity up to 1, and higher is better. 0 is the meaningful zero: the model learned nothing beyond the average rate. It plays the role that 0.5 plays for ROC-AUC and the prevalence plays for PR-AUC. Production CTR models often have RIG in the single-digit percent, which is normal. RIG is a ratio of two log losses, so the base of the logarithm cancels.

H(p) is the Shannon entropy of the label, the formula of A6.4.2 with two categories: clicked and not clicked (See A6.4.2). That is where the name normalized entropy comes from. He et al. (2014), a paper on predicting ad clicks at Facebook, uses NE under that name.

> WEAK: These two are easy to confuse: the base-rate log loss over the clicked rows only, p x log(1/p), and over all rows. The base-rate predictor says p for every row, including the unclicked ones, and each of those costs -log(1 - p). At p = 0.02 the clicked rows give 0.02 x log(50) = 0.0782 and the unclicked rows give 0.0198. Only the sum, 0.0980, is H(p). Check yourself question 2 uses it.

**Three more diagnostics.** Each one is a view of the same values that log loss reads. They explain less of the system's behaviour than log loss itself.

- **Brier score:** the mean of (p - y)^2 over the rows. It is also a proper scoring rule, and its value is easier to read. It is gentler on confident errors: a clicked row predicted 0.01 costs 0.980 in Brier and 4.605 in log loss. Log loss is the more common choice for CTR.
- **Reliability diagram:** a chart that locates the error. Bucket the held-out predictions into ten bins by predicted probability. In each bin, plot the mean prediction against the observed rate. A calibrated model's points lie on the diagonal.
- **ECE** (expected calibration error): the gap between mean prediction and observed rate in each bin, averaged with each bin weighted by its number of rows. Take the uncalibrated click head of A5.5.2, with 1,000 held-out rows at each of three outputs. Its bins read 0.20 against 0.023, 0.50 against 0.085 and 0.80 against 0.271. The gaps are 0.177, 0.415 and 0.529, so ECE is 0.374.

Use the diagram to find where the model is miscalibrated. Use log loss, beside AUC, to pass or fail a model.

**What goes wrong.**

- Comparing raw log loss across datasets. A head at 0.12 can be worse than the base rate on one dataset and far better on another.
- Reading a log-loss gain as a ranking gain. If AUC is flat, the gain was calibration only.
- Using AUC as the only gate. A rescale that makes log loss worse, such as Model 2, passes an AUC gate unchanged.

> KEY: Log loss charges each row -log of the probability given to what happened, and it is lowest only at the true probability. Read it beside AUC, because it mixes ranking and calibration. Divide it by H(p) to compare datasets: RIG = 1 - log loss / H(p), and RIG 0 means no better than the base rate.

**Same pattern elsewhere.** Ad click prediction uses the same normalization, and the name NE comes from it. Any rare label meets the same problem. A fraud model at 1% fraud and a spam model at 10% spam cannot be compared on raw log loss, because the base-rate predictor already scores 0.056 on the first and 0.325 on the second. In general, a loss is read against the loss of the best constant guess on the same data.

#### Check yourself

1. Walk through why predicting 0.9 for a group of rows that are clicked 60% of the time raises log loss. Why does AUC not change?
2. A fraud model has log loss 0.05 on data with 1% fraud. A spam model has log loss 0.20 on data with 10% spam. Which model is better relative to its base rate? Compute RIG for both.
3. After a retrain, AUC rose by 0.01 and log loss stayed flat. What happened, and what do you check next?

<details><summary>Answers</summary>

1. The clicked 60% of rows each cost -log(0.9) = 0.105, and the unclicked 40% each cost -log(0.1) = 2.303. The average is 0.6 x 0.105 + 0.4 x 2.303 = 0.984. Predicting the true rate 0.6 gives 0.673, the lowest value any constant prediction can reach. AUC does not change, because every row in the group gets the same score, so no pair changes order.
2. For fraud, H(0.01) = -(0.01 x log(0.01) + 0.99 x log(0.99)) = 0.056. NE = 0.05 / 0.056 = 0.893, so RIG = 0.107. For spam, H(0.10) = 0.325. NE = 0.20 / 0.325 = 0.615, so RIG = 0.385. The spam model is better relative to its base rate, although its raw log loss is 4 times higher.
3. The ranking improved, and calibration got worse by about as much. The two changes cancelled in log loss. Check the reliability diagram and the mean predicted probability against the observed rate. Then refit the calibration step on the new model's outputs (See A7.5.3).

</details>

*Source: core A7.5 (The single number that measures it: log loss; Brier score; Reliability diagram); core A7.3 (What Each Metric Reads); core A7.1 (Peripheral: RIG, Brier, reliability diagram); core A7.6 (Random Baselines and Ceilings); qa Q121, Q122; review R02 #19; weakness 06 (Calibration reporting and correction).*

### A7.5.3 How to calibrate a head

**The question.** How is a head's output corrected to a real probability, and how is the correction checked? The model itself must stay unchanged.

A calibration step sits after each head. It maps the head's raw output to the rate actually observed at that output. It is fitted on held-out rows at the real positive rate, one fit per head. The model's weights do not change.

> EXAMPLE: The click head of this system, trained on downsampled data. Held-out impressions at the real click rate show what each raw output really means.
>
> | The click head says | Held-out impressions | Actually clicked | Calibrated value |
> |---|---|---|---|
> | 0.20 | 1,000 | 23 | 0.023 |
> | 0.50 | 1,000 | 85 | 0.085 |
> | 0.80 | 1,000 | 271 | 0.271 |

The calibration is built and used in five steps.

1. **The data step holds out rows the model did not train on.** They keep the real positive rate, so no downsampling is applied to them. Each head gets its own fit, because the heads are distorted for different reasons: the click head by negative downsampling, and any head trained with pos_weight by that weight.
2. **The team fits one of three methods** to those rows (below).
3. **The check** compares before and after. The reliability diagram should lie on the diagonal, log loss should decrease, and AUC should stay the same.
4. **The serving system applies the map after each head and before the blend.** The blend is the first step that reads the outputs as values, so the values must be right before it runs.
5. **The pipeline refits the map after every retrain,** and versions it with the model. A new model gives new raw outputs, so the old map no longer matches them.

**Method A: a formula, when the distortion is known.** The formula works on the **odds**, p / (1 - p). Keeping only a share w of the unclicked rows multiplies the odds the model learns by 1 / w. A pos_weight of k multiplies them by k. So the correction multiplies the odds by r = w / k:

```
corrected = r x p / (r x p + 1 - p)          r = w / k
```

This system keeps unclicked rows at w = 0.085 / 0.915 = 0.093 and uses no pos_weight, so k = 1. A raw 0.50 has odds 1.0. Multiplied by 0.093, the odds become 0.093, which is a probability of 0.093 / 1.093 = 0.085. In the same way, 0.20 maps to 0.023 and 0.80 maps to 0.271. These are the rows of the example. For a head trained with pos_weight 10 on data at the real rate, r = 1 / 10, so 0.50 maps to about 0.09.

**Method B: Platt scaling.** Platt scaling fits two numbers, a and b, on the held-out rows:

```
corrected = sigmoid(a x z + b)          z = the raw logit, the head's output before its sigmoid
```

- **The fit** is a logistic regression with one input, z. It uses every held-out row and minimizes log loss.
- **b shifts every output up or down,** so it fixes the base rate. **a stretches or squashes,** so it fixes over- or under-confidence. Downsampling is mostly a shift of the base rate, so b does most of the work. For this click head, a = 1 and b = log(0.093) = -2.38 reproduce method A exactly: 0.20, 0.50 and 0.80 map to 0.023, 0.085 and 0.271.
- **Two numbers need little data.** A few thousand rows are plenty. The method assumes the error has an S-shape.
- **The input is the raw logit, not the probability.** The sigmoid has already squeezed the probability into 0 to 1, which makes the fit behave worse.
- **The serving cost is effectively zero.** a x z + b is a linear function of the head's last layer, so it can be folded into that layer.

**Method C: isotonic regression.** Isotonic regression fits a step function that never goes down, to the observed rates. It follows any shape of error. It needs much more data: tens of thousands of rows with thousands of positives. With few positives its steps are noisy.

**Temperature scaling** is the one-number version: corrected = sigmoid(z / T), which is Platt scaling with b = 0. It is used for softmax heads with several classes.

**Binned charts are for seeing; the fit uses every row.** The reliability diagram buckets rows into bins so the error can be seen. Platt and isotonic fit on the individual rows, with no bucketing.

The figure shows the map for different downsampling shares. Each point is a bin of held-out rows. Its x is the head's raw output, and its y is the observed rate.

<figure class="viz" id="viz-A7-5-3-reliability">
<div class="ctl"><label for="w753">Share of unclicked rows kept in training, w</label><input type="range" id="w753" min="0" max="3" step="1" value="0"><output id="o753"></output></div>
<div class="ctl"><button type="button" data-m="0">Raw head output</button><button type="button" data-m="1">After calibration</button></div>
<svg viewBox="0 0 700 340" role="img" aria-label="Reliability diagram: observed click rate against the click head's output in ten bins, before and after calibration, for a chosen downsampling share"></svg>
<figcaption>A reliability diagram for the click head, computed with the method A formula. With w = 0.093, the raw points lie far below the dashed diagonal. The curve through them is the calibration map. After calibration every point lies on the diagonal, and the points keep their order.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-5-3-reliability'),svg=f.querySelector('svg'),r=f.querySelector('#w753'),o=f.querySelector('#o753'),bs=f.querySelectorAll('button');
const W=[0.085/0.915,0.2,0.5,1.0],X=v=>70+260*v,Y=v=>300-260*v;let m=0;
const cor=(p,w)=>w*p/(w*p+1-p);
const draw=()=>{const w=W[+r.value];o.textContent=w.toFixed(3)+(+r.value===0?' (this system)':w===1?' (no downsampling)':'');
bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.m===m)));
let h=`<rect x="70" y="40" width="260" height="260" fill="none" stroke="var(--line)"/>`;
[0,0.5,1].forEach(v=>{h+=`<text x="${X(v)}" y="318" font-size="13" text-anchor="middle" fill="var(--mute)">${v.toFixed(1)}</text><text x="62" y="${Y(v)+4}" font-size="13" text-anchor="end" fill="var(--mute)">${v.toFixed(1)}</text>`});
h+=`<text x="200" y="336" font-size="13" text-anchor="middle" fill="var(--mute)">${m?'calibrated value':'raw head output'}</text>`;
h+=`<text x="8" y="26" font-size="13" fill="var(--mute)">observed click rate</text>`;
h+=`<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" stroke="var(--mute)" stroke-dasharray="5 4"/>`;
const xs=[0.05,0.15,0.25,0.35,0.45,0.55,0.65,0.75,0.85,0.95];
let d='';for(let i=1;i<100;i++){const p=i/100;d+=(i>1?'L':'M')+X(p).toFixed(1)+' '+Y(cor(p,w)).toFixed(1)+' '}
if(!m)h+=`<path d="${d}" fill="none" stroke="var(--c2)" stroke-width="1.5" stroke-opacity="0.6"/>`;
xs.forEach(p=>{const y=cor(p,w),x=m?y:p;if(!m&&Math.abs(p-y)>0.004)h+=`<line x1="${X(p)}" y1="${Y(y)}" x2="${X(p)}" y2="${Y(p)}" stroke="var(--c3)" stroke-opacity="0.7"/>`;
h+=`<circle cx="${X(x)}" cy="${Y(y)}" r="5.5" fill="${m?'var(--c4)':'var(--c2)'}"/>`});
const T=(t,y,c)=>`<text x="370" y="${y}" font-size="14" fill="${c||'var(--ink)'}">${t}</text>`;
h+=T(`w = ${w.toFixed(3)}: odds multiplied by ${w.toFixed(3)}`,60);
h+=T('The map from raw output to real rate:',90);
[0.2,0.5,0.8].forEach((p,i)=>{h+=T(`${p.toFixed(2)} -> ${cor(p,w).toFixed(3)}`,116+i*24,'var(--c2)')});
if(!m&&w===1){h+=T('No gap: without downsampling, the raw',202);h+=T('outputs are already real rates.',226,'var(--mute)')}
else if(!m){h+=T(`Gap to the diagonal at 0.50: ${(0.5-cor(0.5,w)).toFixed(3)}`,202);h+=T('Orange lines: the gap in each bin.',226,'var(--mute)');h+=T('The blend would read the raw values.',250,'var(--mute)')}
else{h+=T('Every point is on the diagonal.',202);h+=T('The points keep their order, so AUC',226,'var(--mute)');h+=T('does not change. Only the values do.',250,'var(--mute)')}
svg.innerHTML=h};
bs.forEach(b=>b.addEventListener('click',()=>{m=+b.dataset.m;draw()}));r.addEventListener('input',draw);draw()})();
</script>
</figure>

At w = 1.0 no unclicked rows were dropped, so the raw points already lie on the diagonal. The smaller w is, the further below the diagonal they lie. So the downsampling share decides how large the correction must be.

**The general rule.** Calibration is a separate map after each head, fitted on held-out rows at the real positive rate. It changes the values and keeps the order. It runs before the blend, and it is refitted at every retrain.

**What goes wrong.**

- **AUC drops after Platt scaling,** for example from 0.78 to 0.74. Platt with a positive slope a is strictly increasing, so it cannot change the order or AUC. The drop means a bug, such as the map applied to the wrong head, or scores and labels out of line.
- **The map is fitted on downsampled rows.** The rows then have the training rate, so the fit learns 0.50 -> 0.50 and corrects nothing.
- **An old map is kept after a retrain.** The new model's raw outputs differ, so the old map gives wrong values, and AUC still reads the same.
- **Calibration and new blend weights ship in one change.** The old blend weights were partly offsetting the inflated outputs. So calibration ships first, and the blend weights are re-tested afterwards in a separate A/B test (See A5.5.3).

**Monitoring.** Each day, compare each head's mean predicted probability with the observed rate. No rank metric shows a calibration regression, so this check is the one that does (See A8.7.2).

> FIXED: An earlier answer in this knowledge base said that Platt scaling and isotonic regression both leave AUC unchanged. Platt scaling with a positive slope is strictly increasing, so it does. Isotonic regression is only non-decreasing. Its flat steps give different scores the same value, and those ties can move AUC slightly, never by much. Both remain valid methods.

> KEY: Calibration maps each head's raw output to the observed rate, after the head and before the blend. With w = 0.093 the formula maps 0.20, 0.50 and 0.80 to 0.023, 0.085 and 0.271. Platt scaling needs two numbers and keeps AUC. Isotonic follows any shape and needs much more data. Refit at every retrain.

**Same pattern elsewhere.** A fraud log has 1% fraud. A team keeps every fraud case and an equal number of normal transactions, so it keeps a share 0.01 / 0.99 of the normal ones. The model then outputs 0.50 for an average transaction. Method A with r = 0.01 / 0.99 maps 0.50 back to 0.01 (See A2.1.5). In general, any model trained on a reweighted or resampled dataset predicts the training rate. A map fitted at the real rate turns its outputs back into real probabilities.

#### Check yourself

1. Walk through method A for a raw click output of 0.80, with w = 0.093 and no pos_weight. Show the odds at each step.
2. A loan-default head is trained with pos_weight 20 on data at the real default rate. It outputs 0.90 for one loan. What is the calibrated probability?
3. After a Platt scaling step is added, the click head's AUC falls from 0.78 to 0.74. What does that tell you?

<details><summary>Answers</summary>

1. The odds of 0.80 are 0.80 / 0.20 = 4.0. Downsampling multiplied the true odds by 1 / 0.093, so the correction multiplies by 0.093: 4.0 x 0.093 = 0.372. Odds of 0.372 are a probability of 0.372 / 1.372 = 0.271. So the head's 0.80 means a real click chance of 27.1%.
2. pos_weight 20 multiplied the odds by 20, so here r = 1 / 20. The raw odds are 0.90 / 0.10 = 9.0. Divided by 20 they are 0.45, which is a probability of 0.45 / 1.45 = 0.31. So the loan has a 31% default chance, not 90%.
3. A bug. Platt scaling with a positive slope is strictly increasing, so it keeps every pair of scores in the same order, and AUC cannot change. Look for the map applied to the wrong head, or for scores and labels that are out of line.

</details>

*Source: core A7.5 (Connection to pos_weight; How to calibrate a head); core A7.3 (What Each Metric Reads); core A4.4 (temperature scaling); core A2.1 (Two different CTR rates); qa Q123; review R01 #9, R02 #19, R02 #20.*

#### What to remember

- Recall@K, Precision@K, nDCG@K, ROC-AUC, PR-AUC and AP read only the order. Multiply every score by 3 and add 0.2, and none of them changes.
- The blend and every threshold read the values. With the click head 3x too high, X beats Y 0.332 to 0.313. With true values Y wins, 0.143 to 0.132.
- Log loss charges each row -log of the probability given to what happened. It is a proper scoring rule: lowest only at the true probability. Read it beside AUC.
- The base-rate log loss H(p) is 0.0980 at p = 0.02, 0.2908 at 0.085 and 0.6931 at 0.50. RIG = 1 - log loss / H(p). RIG 0 means no better than the base rate.
- Calibration is a separate map after each head, fitted on held-out rows at the real rate. With w = 0.093 it maps 0.20, 0.50 and 0.80 to 0.023, 0.085 and 0.271.
- Platt scaling (two numbers, a few thousand rows, AUC unchanged) or isotonic (any shape, tens of thousands of rows, ties can move AUC slightly). Refit at every retrain. Ship calibration before re-tuning the blend weights.

## A7.6 The metric menu per stage, with baselines

Modules A7.3 to A7.5 defined the metrics one at a time. This module puts them on each stage's dashboard. It answers two questions. Which numbers does each stage report? And what would a model with no skill score on each one? It comes after the definitions because it chooses among them. Topic A7.6.1 gives the menu: Recall@K for retrieval, AUC and log loss for each ranking head, nDCG for the blended order, and diversity beside relevance for re-ranking. Topic A7.6.2 gives each metric's no-skill value and its ceiling, the best value possible. A number can be read only next to those two values, measured on the same eval set.

### A7.6.1 Which metrics each stage reports

**The question.** Each stage of the funnel has a different job. Which numbers does each stage put on its dashboard, and why those numbers?

Each stage reports the metric that measures its own job. Retrieval must not lose relevant videos. Each ranking head must order and estimate one probability. The blend must order the candidates. Re-ranking must pick a varied slate that is still relevant.

> EXAMPLE: One request through the funnel, with the numbers each stage reports.
>
> | Stage | Job | Headline numbers | Reported beside them |
> |---|---|---|---|
> | Retrieval | 3 billion videos -> 100 candidates | Recall@100, Recall@500 | catalog coverage |
> | Ranking, each head | one probability per candidate | AUC and log loss | the positive rate |
> | Ranking, the blend | 100 candidates -> top 50 in order | nDCG@10, nDCG@20 | the popularity baseline |
> | Re-ranking | 50 -> the 10 served | category entropy, creator diversity ratio, intra-list similarity | a relevance number, such as nDCG@10 |

<figure class="viz" id="viz-A7-6-1-menu">
<svg viewBox="0 0 720 250" role="img" aria-label="The three stages of the funnel, each with the metrics it reports: Recall at K and coverage for retrieval, AUC and log loss per head and nDCG for the blend at ranking, and three diversity metrics beside nDCG at re-ranking">
<defs><marker id="arr-A7-6-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--line)" fill="var(--soft)"><rect x="8" y="10" width="216" height="56" rx="8"/><rect x="252" y="10" width="216" height="56" rx="8"/><rect x="496" y="10" width="216" height="56" rx="8"/></g>
<g font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700"><text x="116" y="34">Retrieval</text><text x="360" y="34">Ranking</text><text x="604" y="34">Re-ranking</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="116" y="54">3 billion -&gt; 100</text><text x="360" y="54">100 -&gt; 50</text><text x="604" y="54">50 -&gt; 10</text></g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A7-6-1)"><path d="M226 38 H248"/><path d="M470 38 H492"/></g>
<g stroke="var(--line)" fill="var(--panel)"><rect x="8" y="80" width="216" height="160" rx="8"/><rect x="252" y="80" width="216" height="160" rx="8"/><rect x="496" y="80" width="216" height="160" rx="8"/></g>
<g font-size="13" fill="var(--ink)">
<text x="20" y="104" font-weight="700" fill="var(--c2)">Recall@100, Recall@500</text>
<text x="20" y="128">catalog coverage: the same</text>
<text x="20" y="146">items for everybody?</text>
<text x="20" y="176" fill="var(--mute)">AUC over sampled negatives:</text>
<text x="20" y="194" fill="var(--mute)">a training check only</text>
<text x="264" y="104" font-weight="700" fill="var(--c2)">per head: AUC + log loss</text>
<text x="264" y="122">click, watch&gt;30s, engagement</text>
<text x="264" y="146">rare policy head: PR-AUC</text>
<text x="264" y="176" font-weight="700" fill="var(--c2)">blend: nDCG@10, nDCG@20</text>
<text x="264" y="194">heads can improve while</text>
<text x="264" y="212">the blend gets worse</text>
<text x="508" y="104" font-weight="700" fill="var(--c2)">entropy, against log(K)</text>
<text x="508" y="122" font-weight="700" fill="var(--c2)">creator diversity ratio</text>
<text x="508" y="140" font-weight="700" fill="var(--c2)">intra-list similarity</text>
<text x="508" y="170">each beside a relevance</text>
<text x="508" y="188">number, such as nDCG@10:</text>
<text x="508" y="206">random videos score high</text>
<text x="508" y="224">on diversity</text>
</g>
</svg>
<figcaption>The metric menu, stage by stage. Magenta lines are the headline numbers. Grey text is a number that is computed but never used as the headline.</figcaption>
</figure>

**Retrieval.** Retrieval cuts 3 billion videos to 100 candidates. A video it misses can never reach the user, because ranking only sorts what retrieval returns (See A7.3.2). So its headline is Recall@K: the share of the user's relevant videos that appear among the top K candidates, at K = 100 and K = 500. Beside it goes **catalog coverage**, the share of the catalog that appears in anyone's top K over the eval period. Low coverage means the model returns the same videos to everybody (See A7.7.1).

Retrieval also has an AUC, and it is a training check only. During training, each clicked video is compared with negatives that the trainer samples. That AUC reads those sampled pairs. No meaningful ROC curve exists over 3 billion videos, and the negatives were drawn by the trainer, not observed. So the AUC does not measure retrieval's job.

**Ranking, each head.** Each head outputs one probability per candidate: the click head, the watch>30s head and the engagement head. The blend reads those probabilities as values (See A5.5.1). So each head needs two numbers:

1. **AUC** measures the order: the chance that the head scores a random positive row above a random negative one (See A7.4.2).
2. **Log loss** measures the values: whether the probabilities match the observed rates (See A7.5.2).

The watch head here is binary, watch past 30 seconds or not, so it gets AUC and log loss too. A head that predicted the number of seconds watched would be a regression head. It would use **MAE** (mean absolute error) or **RMSE** (root mean squared error, which weights large misses more). If only the order mattered, it would use **Spearman correlation**, which compares the rank order of predictions and actual values. Take three videos predicted at 30, 60 and 120 seconds that were watched 40, 50 and 150 seconds. MAE is 16.7 s and RMSE is 19.1 s. Spearman is 1.0, because the order is exactly right.

A **policy or abuse head**, which flags harmful videos, has about 0.05% positives. At that rate, precision at the operating threshold decides whether the head is usable, so its headline is PR-AUC. This is the place where PR-AUC belongs.

**Ranking, the blend.** The blended score sets the order of the 100 candidates, and the top 50 go on. So the blend gets its own metric: nDCG@10 and nDCG@20, which reward relevant videos near the top (See A7.3.5). Per-head metrics are not enough, because every head can improve while the blend gets worse. A7.5.1 showed one way. A retrain can raise the click head's AUC while its outputs become inflated. The blend then puts video X above video Y, 0.332 against 0.313, and the true order is the reverse.

**Re-ranking.** Re-ranking picks the 10 served videos from 50, partly for variety. It reports the three diversity metrics of A6.4 (See A6.4.1):

- **Category entropy,** read against its ceiling log(K) for K categories. For 4 categories the ceiling is log(4) = 1.3863 (See A6.4.3).
- **Creator diversity ratio,** the share of distinct creators in the slate (See A6.4.4).
- **Intra-list similarity,** the average similarity between pairs of videos in the slate (See A6.4.5).

Each one goes beside a relevance number. A slate of random videos already scores high on all three, so a diversity gain alone can mean the slate lost relevance.

**How standard each metric is.**

| Metric | Where it is really used |
|---|---|
| AUC + log loss | the default pair for any binary head |
| Recall@K | the retrieval metric |
| nDCG@K | the final ordering |
| PR-AUC / AP | rare positives where precision at the operating point decides: abuse, fraud, moderation. Standard in information retrieval and object detection (mAP). Not a CTR metric |
| MRR, Hit Rate@K | research, and search for one known item |
| Catalog coverage | underreported; it catches a model that collapsed onto popular items |

**The general rule.** Each stage reports the metric that measures its own job. Retrieval reports recall, because a miss cannot be recovered. Each ranking head reports AUC and log loss, because the blend reads both its order and its values. The blend reports nDCG. Re-ranking reports diversity beside relevance.

**What goes wrong.**

- **Retrieval judged by its training AUC.** That AUC reads sampled pairs. It says nothing about the 100 candidates out of 3 billion.
- **Ranking judged per head only.** Every head can improve while the blended order gets worse.
- **A ranking head judged by AUC only.** A calibration error is invisible to it.
- **Re-ranking judged by diversity only.** Random videos maximize it.
- **PR-AUC used as the CTR head's headline.** At an 8.5% click rate, AUC and log loss are the standard pair.

> KEY: Retrieval: Recall@100 and Recall@500, plus coverage. Ranking: AUC and log loss per head, and nDCG@10 for the blend. Re-ranking: entropy, creator diversity ratio and intra-list similarity, each beside nDCG. PR-AUC is for a rare policy head only.

**Same pattern elsewhere.** A fraud or moderation system has one rare binary head, so PR-AUC is its headline, as for the policy head here. A document search engine is ranked by nDCG@K, the same metric as the blend, and object detection reports mAP, a mean of AP over classes. In general, a stage's metric follows its job: a cut that must not lose items reports recall, a probability reports AUC and log loss, and a final order reports nDCG.

#### Check yourself

1. Walk through why each ranking head reports two numbers, and why the blend needs a third.
2. A job site retrieves 500 openings out of 2 million, ranks them with an apply head and a shortlist head, and re-ranks the page so that it shows several employers. Which metric does each stage report?
3. A team presents retrieval AUC 0.95, computed over sampled negatives, as proof that retrieval works. What is missing?

<details><summary>Answers</summary>

1. The blend reads each head's probability as a value. AUC checks the order, the chance that a positive row scores above a negative one. Log loss checks the values. A head can have a good AUC with inflated values, and then the blend gives it too much weight. The blend needs nDCG@10, because every head can improve while the blended order gets worse. For example, an inflated click head puts X above Y, 0.332 against 0.313.
2. Retrieval reports Recall@500 and catalog coverage, because an opening it misses is lost. The apply head and the shortlist head each report AUC and log loss. The final page reports nDCG@K. The employer re-ranking reports an employer diversity number beside nDCG, because a page of random openings would also show many employers.
3. The AUC compares clicked videos with negatives that the trainer drew. It does not measure whether the relevant videos are among the 100 candidates out of 3 billion. The missing numbers are Recall@100 and Recall@500 on the eval set, by user segment, and catalog coverage.

</details>

*Source: core A7.6 (Which Metrics You Would Actually Report); core A7.3 (Core Metrics: Recall@K); core A7.5 (What These Metrics Do Not Measure: Calibration); core A6.4 (diversity metrics); review R02 #46.*

### A7.6.2 Random baselines and ceilings for each metric

**The question.** What does a model with no skill score on each metric? What is the best score possible? And which number must be reported next to each value?

A metric value can be read only beside two other numbers: the value of a model with no skill, and the best value possible on this eval set. Both depend on the eval set, not on the model. So they are computed on the same set and reported in the same row.

> EXAMPLE: One user at the ranking stage. Ranking scores 100 candidates. 4 of them are relevant to this user. The model puts 2 of the 4 in its top 10.
>
> | Metric | The model | No skill (random order) | Ceiling (perfect order) |
> |---|---|---|---|
> | Precision@10 | 2 / 10 = 0.20 | 4 / 100 = 0.04 | min(4, 10) / 10 = 0.40 |
> | Recall@10 | 2 / 4 = 0.50 | 10 / 100 = 0.10 | min(4, 10) / 4 = 1.00 |
>
> Precision@10 = 0.20 is 5 times the no-skill value and half the ceiling. Alone, 0.20 says neither.

The analyst reads a value in four steps.

1. **The analyst computes the metric** for the model on the eval set.
2. **The analyst computes the no-skill value on the same set.** For a rank metric that is a random order. For log loss it is the constant base-rate prediction.
3. **The analyst computes the ceiling on the same set:** the value of a perfect model.
4. **The report shows all three in one row,** plus the number each metric needs beside it.

| Metric | No-skill value | Ceiling | Report it next to |
|---|---|---|---|
| Precision@K | p, the share of relevant items in the scored pool | min(R, K) / K, for R relevant items | the positive rate and the cap (See A7.3.4) |
| Recall@K | about K / N, for N items scored | min(R, K) / R, so 1 when R <= K | K, N and the segment split (See A7.3.2) |
| nDCG@K | no fixed value: it depends on R and N, so score a random order on the same set | 1, because DCG is divided by the ideal DCG | the popularity baseline (See A7.7.1) |
| ROC-AUC | 0.5, at any prevalence | 1 | PR-AUC and the prevalence |
| PR-AUC (AP) | about the prevalence p | 1 | the prevalence (See A7.4.2) |
| Log loss | H(p), from predicting the base rate p on every row: 0.0980 at p = 0.02, 0.2908 at p = 0.085, 0.6931 at p = 0.50 | 0 | AUC; or report NE |
| NE = log loss / H(p) | 1 (RIG 0) | 0 (RIG 1) | AUC |
| Calibration ratio = mean(predicted) / mean(observed) | the base-rate predictor scores exactly 1.0 | 1.0 means calibrated on average | AUC or NE, and the ratio per segment |

The **prevalence** is the share of positive rows in the eval set. The slider changes it.

<figure class="viz" id="viz-A7-6-2-baselines">
<div class="ctl"><label for="p762">Prevalence p</label><input type="range" id="p762" min="0" max="9" step="1" value="2"><output id="o762"></output></div>
<svg viewBox="0 0 720 316" role="img" aria-label="Two panels against prevalence: the no-skill PR-AUC, equal to the prevalence, next to a reported PR-AUC of 0.26; and the base-rate log loss H of p"></svg>
<figcaption>Left: the no-skill PR-AUC equals the prevalence, so a reported 0.26 is read against it. Right: the log loss of the base-rate predictor, H(p), which a head must beat. ROC-AUC's no-skill value stays 0.5 at every prevalence.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-6-2-baselines'),svg=f.querySelector('svg'),r=f.querySelector('#p762'),o=f.querySelector('#o762');
const P=[0.005,0.01,0.02,0.05,0.085,0.10,0.20,0.26,0.40,0.50],PL=['0.5','1','2','5','8.5','10','20','26','40','50'],H=p=>-(p*Math.log(p)+(1-p)*Math.log(1-p));
const XL=p=>60+540*p,YL=v=>250-300*v,XR=p=>420+540*p,YR=v=>250-257*v;
const draw=()=>{const p=P[+r.value],pct=PL[+r.value];o.textContent=pct+'%';
const ratio=0.26/p;const verdict=ratio>1.05?`a reported PR-AUC of 0.26 is ${ratio>=10?ratio.toFixed(0):ratio.toFixed(1)} times the no-skill value`:ratio>0.95?'a reported PR-AUC of 0.26 is no better than random':'a reported PR-AUC of 0.26 is below random';
let h=`<text x="8" y="20" font-size="14" fill="var(--ink)">At p = ${pct}%: no-skill PR-AUC is about ${p.toFixed(3)}, so ${verdict}.</text>`;
h+=`<text x="8" y="42" font-size="14" fill="var(--ink)">The base-rate predictor's log loss is H(p) = ${H(p).toFixed(4)}. A random score in (0, 1) gives 1.0.</text>`;
h+=`<line x1="60" y1="250" x2="330" y2="250" stroke="var(--mute)"/><line x1="60" y1="70" x2="60" y2="250" stroke="var(--mute)"/>`;
h+=`<line x1="420" y1="250" x2="690" y2="250" stroke="var(--mute)"/><line x1="420" y1="70" x2="420" y2="250" stroke="var(--mute)"/>`;
[0,0.25,0.5].forEach(v=>{h+=`<text x="${XL(v)}" y="268" font-size="13" text-anchor="middle" fill="var(--mute)">${v}</text><text x="${XR(v)}" y="268" font-size="13" text-anchor="middle" fill="var(--mute)">${v}</text>`});
[0,0.2,0.4,0.6].forEach(v=>{h+=`<text x="54" y="${YL(v)+4}" font-size="13" text-anchor="end" fill="var(--mute)">${v.toFixed(1)}</text>`});
[0,0.35,0.7].forEach(v=>{h+=`<text x="414" y="${YR(v)+4}" font-size="13" text-anchor="end" fill="var(--mute)">${v.toFixed(2)}</text>`});
h+=`<line x1="${XL(0)}" y1="${YL(0)}" x2="${XL(0.5)}" y2="${YL(0.5)}" stroke="var(--c1)" stroke-width="2.5"/>`;
h+=`<line x1="60" y1="${YL(0.26)}" x2="330" y2="${YL(0.26)}" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 4"/><text x="66" y="${YL(0.26)-6}" font-size="13" fill="var(--c2)">reported 0.26</text>`;
h+=`<text x="190" y="${YL(0.5)+8}" font-size="13" fill="var(--c1)">no skill = p</text>`;
h+=`<circle cx="${XL(p)}" cy="${YL(p)}" r="6" fill="var(--c1)"/>`;
let d='';for(let i=1;i<=100;i++){const q=i/200;d+=(i>1?'L':'M')+XR(q).toFixed(1)+' '+YR(H(q)).toFixed(1)+' '}
h+=`<path d="${d}" fill="none" stroke="var(--c4)" stroke-width="2.5"/><circle cx="${XR(p)}" cy="${YR(H(p))}" r="6" fill="var(--c4)"/>`;
h+=`<text x="600" y="222" font-size="13" text-anchor="middle" fill="var(--c4)">H(p), base-rate log loss</text>`;
h+=`<text x="195" y="290" font-size="13" text-anchor="middle" fill="var(--mute)">prevalence p</text><text x="555" y="290" font-size="13" text-anchor="middle" fill="var(--mute)">prevalence p</text>`;
h+=`<text x="195" y="310" font-size="13" text-anchor="middle" fill="var(--ink)">PR-AUC: no-skill value</text><text x="555" y="310" font-size="13" text-anchor="middle" fill="var(--ink)">log loss: no-skill value</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

At p = 2%, a PR-AUC of 0.26 is 13 times the no-skill value. At p = 40%, the same 0.26 is below random. Skipping this step can kill a working model or ship a model that is worse than random (See A7.4.2).

**Three readings the table forces.**

1. **The log-loss baseline is the constant base rate.** A random score is a much weaker baseline. A score drawn uniformly from 0 to 1 has an expected log loss of 1.0 on every row. That is worse than H(p) at any prevalence, because H(p) is at most 0.6931. A head must beat H(p), which is why NE divides by it (See A7.5.2).
2. **A calibration ratio of 1.0 says nothing about ranking.** The base-rate predictor scores exactly 1.0 with AUC 0.5. The ratio is also a mean, so errors in two segments can cancel. Take two segments of equal size. In one, the head predicts 0.12 where the observed rate is 0.08. In the other, it predicts 0.05 where the observed rate is 0.09. Both means are 0.085, so the overall ratio is 1.0, while the segment ratios are 1.5 and 0.56. So report the ratio per segment and beside AUC.
3. **At retrieval scale the random baseline is no test.** Random Recall@100 over 3 billion videos is 100 / 3 billion, about 3 x 10^-8. Every trained model beats it. The floor that means something is the popularity baseline (See A7.7.1). At ranking, with 100 candidates, random Recall@10 is 10 / 100 = 10%, so there the random baseline is a real check.

**The general rule.** Read every metric value against its no-skill value and its ceiling, both computed on the same eval set. Report them in the same row as the value, together with the number the metric depends on: the prevalence, K and N, or the segment.

**What goes wrong.**

- **A useful model is killed.** PR-AUC 0.26 looks low, and at 2% prevalence it is 13 times random.
- **A useless model ships.** The same 0.26 at 40% prevalence is below random.
- **A precision number is misread.** Precision@10 = 0.20 looks poor. For a user with 4 relevant videos the ceiling is 0.40, so it is half the best possible.
- **Calibration is declared fine from one ratio of 1.0.** The base-rate predictor also scores 1.0, and two miscalibrated segments can average to 1.0.

> KEY: A number is read against its no-skill value and its ceiling on the same eval set. ROC-AUC: 0.5. PR-AUC: the prevalence. Log loss: H(p), 0.2908 at the 8.5% click rate. Precision@K: p, with ceiling min(R, K) / K. At retrieval scale, use the popularity baseline as the floor.

**Same pattern elsewhere.** Re-ranking already reads entropy this way. An entropy of 1.09 means little until it is set against the ceiling log(K) and the control slate's value (See A6.4.3). In general, a bounded number is read against its floor and its ceiling in the situation where it was measured.

#### Check yourself

1. Walk through the example user: compute the no-skill value and the ceiling of Precision@10 and of Recall@10, and say what 0.20 precision means.
2. A fraud head reports PR-AUC 0.30 on data with 0.5% fraud. A spam head reports PR-AUC 0.30 on data with 30% spam. Which head is useful?
3. A click head at the 8.5% click rate reports a calibration ratio of 1.00 and log loss 0.2908. What do you conclude?

<details><summary>Answers</summary>

1. A random order puts relevant items in the top 10 at the pool's rate, 4 / 100, so no-skill Precision@10 is 0.04. A perfect order puts all 4 relevant items in the top 10, so the ceiling is 4 / 10 = 0.40. For Recall@10, a random top 10 catches 10 / 100 = 10% of the relevant items, and a perfect one catches all of them, 1.00. The model's 0.20 precision is 5 times random and half the ceiling. Its 0.50 recall is 5 times random and half the ceiling too.
2. The fraud head. Its no-skill PR-AUC is about 0.005, so 0.30 is 60 times random. The spam head's no-skill PR-AUC is about 0.30, so 0.30 is no better than random.
3. H(0.085) = 0.2908, so NE = 0.2908 / 0.2908 = 1.0 and RIG = 0. The head is no better than predicting 8.5% for every row. A ratio of 1.00 is what the base-rate predictor also scores, so it does not contradict this. Check AUC: if it is near 0.5, the head learned nothing.

</details>

*Source: core A7.6 (Random Baselines and Ceilings for Each Metric); core A7.3 (Precision@K); core A7.4 (PR-AUC against the prevalence); core A7.5 (log loss, RIG); review R02 #46, R01 #6.*

#### What to remember

- Retrieval reports Recall@100 and Recall@500, plus catalog coverage. Its AUC over sampled negatives is a training check only.
- Each ranking head reports AUC and log loss. The blend reports nDCG@10 and nDCG@20, because every head can improve while the blend gets worse. PR-AUC is for a rare policy head, at about 0.05% positives.
- Re-ranking reports entropy (ceiling log(K)), creator diversity ratio and intra-list similarity, each beside a relevance number.
- Read each value against its no-skill value and ceiling on the same set. ROC-AUC 0.5, PR-AUC about the prevalence, Precision@K p with ceiling min(R, K) / K.
- The log-loss floor is the base rate, H(p) = 0.2908 at 8.5%. A uniformly random score has log loss 1.0, worse than H(p) at any p.
- Random Recall@100 over 3 billion videos is about 3 x 10^-8, so the popularity baseline is retrieval's real floor. Random Recall@10 over 100 candidates is 10%.

## A7.7 Making offline numbers trustworthy

A7.6 gave each metric its floor and its ceiling. This module asks what else must surround an offline number before anyone trusts it. Three things can make a correctly computed number mislead. The model may barely beat a model that ignores the user. A difference between two models may be noise. Or the number may change while nobody changed the model. Topic A7.7.1 compares every model with a popularity baseline and reports catalog coverage. Topic A7.7.2 puts a confidence interval on a difference, and shows why a significant offline result still does not justify a ship. Topic A7.7.3 finds the cause of a metric that changed with no model change, one measurement at a time. All three topics meet the missing-label problem of A7.2.2.

**Builds on:** the missing-label problem (See A7.2.2), and drift (See A2.5.1).

### A7.7.1 Popularity baseline and catalog coverage

**The question.** A trained model scores nDCG@10 = 0.66. A model that shows everyone the most popular videos scores 0.64. Is the trained model barely better than doing nothing?

No. The comparison cannot say. The popularity model scores well because popular videos are the ones with labels in the log.

The **popularity baseline** returns the K most popular items, the same list for every user, with no training. It differs from the popularity retrieval source, which fills 15 of retrieval's 100 slots in production (See A4.7.5). The baseline is an evaluation tool only.

> EXAMPLE: A catalog of 10 videos: two popular videos P1 and P2, and eight niche videos N1 to N8. The old model showed every user P1, P2 and one niche video. The log holds these labels (1 = clicked, 0 = shown and not clicked). A video not listed was never shown to that user, so it has no label.
>
> | User | P1 | P2 | Niche video shown |
> |---|---|---|---|
> | U1 | 1 | 0 | N1: 1 |
> | U2 | 1 | 1 | N2: 0 |
> | U3 | 0 | 1 | N3: 1 |
>
> Two models each recommend 2 videos per user, scored with Precision@2.
>
> | User | Popularity baseline | Precision@2 | Personalized model | Precision@2 |
> |---|---|---|---|---|
> | U1 | P1, P2 | 1 / 2 | N1, N4 | 1 / 2 |
> | U2 | P1, P2 | 2 / 2 | P1, N5 | 1 / 2 |
> | U3 | P1, P2 | 1 / 2 | N3, N6 | 1 / 2 |
> | Mean | | 0.67 | | 0.50 |

The baseline wins 0.67 to 0.50, in five steps.

1. **The old model showed P1 and P2 to every user,** and each niche video to only one user.
2. **So the log holds a label for P1 and P2 for every user,** and for only one niche video per user.
3. **The popularity baseline recommends P1 and P2.** Every one of its picks has a label, and popular videos are often clicked.
4. **The personalized model recommends N4, N5 and N6,** which the old model never showed these users. They have no label, so they count as misses, even if the users would have liked them.
5. **So the baseline scores higher.** Its score measures how well it agrees with the log. It says nothing about how well it recommends.

<figure class="viz" id="viz-A7-7-1-popularity">
<div class="ctl"><button type="button" data-k="0">Popularity baseline</button><button type="button" data-k="1">Personalized model</button></div>
<svg viewBox="0 0 720 280" role="img" aria-label="Grid of three users by eight videos with the logged labels, the two videos each model recommends to each user, the Precision at 2 per user, and catalog coverage"></svg>
<figcaption>Each cell is one user and one video. 1 = clicked, 0 = shown and not clicked, ? = never shown, so no label. The outlined cells are the model's two picks. A pick on a ? cell counts as a miss.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-7-1-popularity'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const V=['P1','P2','N1','N2','N3','N4','N5','N6'],U=['U1','U2','U3'];
const lab=[{P1:1,P2:0,N1:1},{P1:1,P2:1,N2:0},{P1:0,P2:1,N3:1}];
const picks=[[['P1','P2'],['P1','P2'],['P1','P2']],[['N1','N4'],['P1','N5'],['N3','N6']]];
const name=['Popularity baseline','Personalized model'];let k=0;
const draw=()=>{bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.k===k)));
const pk=picks[k],prec=pk.map((p,i)=>p.filter(v=>lab[i][v]===1).length/2),mean=prec.reduce((a,b)=>a+b,0)/3;
const cov=new Set(pk.flat()).size;
let h=`<text x="8" y="20" font-size="14" fill="var(--ink)">${name[k]}: mean Precision@2 = ${mean.toFixed(2)}.</text>`;
h+=`<text x="8" y="42" font-size="14" fill="var(--ink)">Catalog coverage: ${cov} of the 10 videos appear in anyone's list = ${cov*10}%.</text>`;
V.forEach((v,j)=>{h+=`<text x="${118+j*56}" y="76" font-size="13" text-anchor="middle" fill="var(--mute)">${v}</text>`});
h+=`<text x="640" y="76" font-size="13" text-anchor="middle" fill="var(--mute)">Precision@2</text>`;
U.forEach((u,i)=>{const y=86+i*44;h+=`<text x="8" y="${y+24}" font-size="14" fill="var(--ink)">${u}</text>`;
V.forEach((v,j)=>{const x=92+j*56,l=lab[i][v],has=l!==undefined,pick=pk[i].includes(v);
h+=`<rect x="${x}" y="${y}" width="52" height="36" rx="4" fill="${has?'var(--soft)':'var(--panel)'}" stroke="var(--line)"/>`;
h+=`<text x="${x+26}" y="${y+24}" font-size="14" text-anchor="middle" fill="${has?(l?'var(--c4)':'var(--ink)'):'var(--mute)'}" font-weight="${has&&l?700:400}">${has?l:'?'}</text>`;
if(pick)h+=`<rect x="${x+2}" y="${y+2}" width="48" height="32" rx="4" fill="none" stroke="var(--c2)" stroke-width="3"/>`});
h+=`<text x="640" y="${y+24}" font-size="14" text-anchor="middle" fill="var(--ink)">${prec[i]*2} / 2</text>`});
h+=`<text x="8" y="240" font-size="13" fill="var(--mute)">N7 and N8 complete the catalog of 10. Neither model recommends them, and the log has no label for them.</text>`;
h+=`<text x="8" y="264" font-size="13" fill="var(--mute)">${k?'Three of six picks (N4, N5, N6) have no label, so they count as misses.':'Every pick has a label, because the old model showed P1 and P2 to everyone.'}</text>`;
svg.innerHTML=h};
bs.forEach(b=>b.addEventListener('click',()=>{k=+b.dataset.k;draw()}));draw()})();
</script>
</figure>

**The general rule.** The popularity baseline scores well because it agrees with the log. Popular items were shown most by the previous model, so they are the items with labels, so they are the items a log-based metric can reward. So the gap between a model and the baseline is distorted by an unknown amount. A small gap, such as 0.66 against 0.64, does not show that the model is barely better. A large gap would not show the reverse. Offline evaluation cannot settle it, and the A/B test can.

The baseline still sets an order of checks. A model that only beats "no model" is not validated. It must beat the popularity baseline, then the current production model, and then pass the A/B test.

**Catalog coverage** is the share of the catalog that appears in anyone's top K over the eval period. In the example, the baseline covers 2 of 10 videos, 20%, and the personalized model covers 6 of 10, 60%. Coverage separates the two models where Precision@2 could not. At full scale, a model can score nDCG 0.72 with coverage 0.3%. Then 99.7% of the catalog never appears in anyone's list, and every rank metric still calls the model excellent. Coverage is the number that shows a model collapsed onto popular items.

> WEAK: These two are easy to confuse: what to measure next, and what the small gap means. Coverage is the right measurement, and the model's coverage should be far above the baseline's. But a colleague who reads 0.66 against 0.64 as "barely better than nothing" also needs an answer about the inference. The inference is wrong, because the baseline's score comes from agreeing with the log. Check yourself question 2 asks for both parts.

**What goes wrong.**

- **A working project is cancelled.** The team reads 0.66 against 0.64 as "barely better", although the gap is distorted by an unknown amount.
- **A model that beats only "no model" is shipped.** Beating a random model is easy. The popularity baseline and the incumbent are the real bars.
- **A collapsed model looks excellent.** nDCG 0.72 with coverage 0.3% serves a small corner of the catalog to everybody.

> KEY: The popularity baseline returns the same top K to everyone. It scores well offline because popular items have the most labels in the log, so its gap to a model cannot be read as a quality gap. Beat popularity, then the incumbent, then run the A/B test, and report catalog coverage beside every rank metric.

**Same pattern elsewhere.** A web search log has clicks only for results on page 1. A ranker that returns last month's page 1 agrees with that log and scores well offline. A ranker that promotes good results from page 2 meets no labels for them, so they count as misses (See A7.2.2). In general, wherever an earlier decision picked what was observed, the items it picked most look best in the log.

#### Check yourself

1. Walk through why the popularity baseline scores 0.67 and the personalized model 0.50 in the example.
2. An online store's "top sellers" list scores Recall@20 = 0.31 offline, and a new recommender scores 0.33. A colleague wants to cancel the recommender. What do you tell the colleague? What do you measure next?
3. A model reports nDCG@10 = 0.72 and catalog coverage 0.3%. What does the pair tell you?

<details><summary>Answers</summary>

1. The old model showed P1 and P2 to every user, so every user has a label for both. The baseline picks P1 and P2, so all 6 of its picks have labels. 4 of them are clicks, which gives 1/2, 2/2 and 1/2, a mean of 0.67. The personalized model picks N4, N5 and N6, which the old model never showed. They have no labels, so they count as misses, and each user scores 1/2. The model loses because of missing labels. The data does not show that it recommends worse.
2. To the colleague: the 0.02 gap does not mean "barely better than nothing". Top sellers were shown most by the old system, so they have the most labels, and the offline metric rewards agreeing with the log. The gap is distorted by an unknown amount, so only the A/B test can tell. To measure: catalog coverage of both lists. The top-sellers list shows the same items to everyone, so its coverage is far lower.
3. The model ranks the labelled items well. 99.7% of the catalog never appears in anyone's top 10. So it likely serves popular items to everybody, and nDCG cannot show that. Compare it with the popularity baseline, and check coverage by user segment.

</details>

*Source: core A7.7 (Compare Against a Popularity Baseline); core A7.2 (The Missing-Label Problem); core A4.7 (source weights); qa Q126; weakness 06 (The second half of a two-part question gets dropped).*

### A7.7.2 Offline significance: small variance, large bias

**The question.** Model B's mean nDCG@10 is 0.004 higher than model A's, on 100,000 users, and the team reports p < 0.001. Is the difference real? Is it a reason to ship B?

The difference is real: it is not random noise. It is still no reason to ship B. A p-value only rules out noise, and the offline risk is bias.

Two terms first. A **confidence interval** is a range that contains the true value 95% of the time, if the data were drawn again. Its **half-width** is the distance from the estimate to either end. A difference larger than the half-width is called **significant**. The **p-value** is the chance of seeing a difference this large if there were no real difference (See B2.1.1).

**Step 1: every metric here is an average over users.** nDCG@10 is computed per user and then averaged. Users differ a lot, so the average has a spread, and a number without a spread is not yet a result. The **bootstrap** gives the spread without a formula. It resamples the users with replacement, recomputes the mean, repeats this 1,000 times, and takes the 2.5th and 97.5th percentiles as the 95% interval.

**Step 2: the half-width depends on the spread and the number of users.** With a per-user standard deviation of 0.3 and 100,000 users:

```
one model's mean               1.96 x 0.3 / sqrt(100000)              = 0.0019
difference of two, unpaired    1.96 x 0.3 x sqrt(2 / 100000)          = 0.0026
difference of two, paired      1.96 x 0.3 x sqrt(2 x (1 - rho) / 100000)
```

Comparing two models needs the half-width of the difference, 0.0026. The half-width of one mean, 0.0019, is the wrong yardstick.

**Step 3: a paired comparison is narrower.** Both models score the same users, so the analyst can compute the difference per user first.

> EXAMPLE: Four users, scored by both models.
>
> | User | Model A nDCG@10 | Model B nDCG@10 | B - A |
> |---|---|---|---|
> | U1 | 0.80 | 0.82 | +0.02 |
> | U2 | 0.40 | 0.41 | +0.01 |
> | U3 | 0.60 | 0.61 | +0.01 |
> | U4 | 0.20 | 0.22 | +0.02 |
>
> The per-user values run from 0.20 to 0.82, so each model's mean has a wide spread. The per-user differences all lie between 0.01 and 0.02. The spread between users is in both models, so it cancels in the difference.

**rho** is the correlation between the two models' per-user scores: how closely they rise and fall together. The higher rho is, the more user-to-user spread cancels, and the narrower the paired interval.

**Step 4: the numbers.**

- Unpaired, a difference of 0.01 is about 3.8 half-widths, so it is significant.
- Unpaired, 0.002 is below the half-width of 0.0026, so it is not significant.
- Paired, 0.002 becomes significant once rho is above about 0.42.
- The 0.004 in the question is 1.5 times the unpaired half-width, so it is significant even unpaired.

<figure class="viz" id="viz-A7-7-2-paired">
<div class="ctl"><label for="r772">Correlation rho between the two models' per-user scores</label><input type="range" id="r772" min="0" max="9" step="1" value="0"><output id="o772"></output></div>
<svg viewBox="0 0 720 230" role="img" aria-label="Half-width of the 95 percent interval for the difference between two models, at the chosen correlation, against observed differences of 0.002, 0.004 and 0.010"></svg>
<figcaption>The shaded band is the 95% half-width of the difference between two models, at 100,000 users and a per-user standard deviation of 0.3. A difference outside the band is significant. At rho = 0, 0.002 is inside the band. Above rho = 0.42 it is outside.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-7-2-paired'),svg=f.querySelector('svg'),r=f.querySelector('#r772'),o=f.querySelector('#o772');
const X=v=>80+600*v/0.011;
const draw=()=>{const rho=+r.value/10,hw=1.96*0.3*Math.sqrt(2*(1-rho)/100000);o.textContent=rho.toFixed(1)+(rho===0?' (unpaired)':'');
let h=`<text x="8" y="20" font-size="14" fill="var(--ink)">rho = ${rho.toFixed(1)}: half-width = 1.96 x 0.3 x sqrt(2 x ${(1-rho).toFixed(1)} / 100,000) = ${hw.toFixed(4)}</text>`;
h+=`<rect x="80" y="92" width="${(X(hw)-80).toFixed(1)}" height="56" fill="var(--c1)" fill-opacity="0.25" stroke="var(--c1)"/>`;
const wide=X(hw)-80>50;h+=`<text x="${wide?86:(X(hw)+4).toFixed(1)}" y="140" font-size="13" fill="var(--c1)">${hw.toFixed(4)}</text>`;
h+=`<line x1="80" y1="148" x2="690" y2="148" stroke="var(--mute)"/>`;
[0,0.002,0.004,0.006,0.008,0.010].forEach(v=>{h+=`<line x1="${X(v)}" y1="148" x2="${X(v)}" y2="154" stroke="var(--mute)"/><text x="${X(v)}" y="170" font-size="13" text-anchor="middle" fill="var(--mute)">${v.toFixed(3)}</text>`});
[[0.002,'0.002'],[0.004,'0.004'],[0.010,'0.010']].forEach(([d,l])=>{const sig=d>hw,c=sig?'var(--c4)':'var(--c2)';
h+=`<line x1="${X(d)}" y1="76" x2="${X(d)}" y2="148" stroke="${c}" stroke-width="3"/>`;
h+=`<text x="${X(d)}" y="50" font-size="13" text-anchor="middle" fill="var(--ink)">diff ${l}</text><text x="${X(d)}" y="68" font-size="13" text-anchor="middle" fill="${c}" font-weight="700">${sig?'significant':'not significant'}</text>`});
h+=`<text x="370" y="190" font-size="13" text-anchor="middle" fill="var(--mute)">difference in mean nDCG@10 between the two models</text>`;
h+=`<text x="8" y="220" font-size="13" fill="var(--ink)">No interval measures the missing-label bias, which shifts both models by an unknown amount.</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Step 5: why a significant offline difference is still no reason to ship.** At 100,000 users, a paired comparison clears the bar for differences of a few thousandths. So essentially any real difference is significant. The p-value rules out random noise, and random noise was never the offline risk. The offline risk is the missing-label bias. The log holds labels only for what the old model showed, so both models are scored wrong in the same direction, by an unknown amount (See A7.2.2). Suppose B picks more videos the old model never showed. Those picks count as misses, so B's score is too low, by an amount no interval contains. An interval around a biased estimate is a precise measurement of the wrong quantity.

**The general rule.** Offline evaluation has very small variance and very large bias. Significance testing addresses the variance and leaves the bias untouched. So compute the interval anyway, to rule out noise, and do not mistake computing it for validating the model. Online the situation reverses: the bias is gone, and variance is the limit (See A7.8.1).

> FIXED: An earlier answer in this knowledge base used the half-width of one mean, 0.0019, to judge a difference between two models. With that yardstick, 0.002 looked significant. A difference needs the half-width of the difference: 0.0026 unpaired. So 0.002 is not significant unpaired, and it is significant paired once rho is above about 0.42. The conclusion did not change: significance addresses variance, and the offline risk is bias.

> WEAK: These two are easy to confuse: a significant difference and a correct difference. Significance says the difference is not noise. A biased metric gives the same wrong difference on every rerun, so the difference can be significant and still wrong. The test: would the error shrink with 10 times more users? Noise would. The missing-label bias would not, because every added user has labels only for what the old model showed.

**What goes wrong.**

- **A model ships on an offline p-value.** p < 0.001 for 0.004 nDCG says only that 0.004 is not noise. The A/B test is still the only check of whether B is better.
- **The wrong half-width is used.** The half-width of one mean, 0.0019, makes 0.002 look significant. The unpaired difference needs 0.0026.
- **A paired design is skipped.** At rho above 0.42, pairing turns 0.002 from not significant into significant, with the same users.

> KEY: Offline, a difference of a few thousandths is significant at 100,000 users, so significance is cheap. It rules out noise, and the offline risk is the missing-label bias, which no confidence interval measures. A significant offline difference is not an argument for shipping.

**Same pattern elsewhere.** A hospital evaluates a new triage model on 2 million past records. Tests were run only for patients the old protocol flagged. The evaluation is very precise and biased in the same way: a model that flags different patients cannot be judged on them, however many records exist. A randomized trial is the online version, and it removes the bias. In general, more data shrinks noise and leaves a selection bias unchanged.

#### Check yourself

1. Walk through the 0.004 case. Compute the unpaired half-width of the difference, say whether 0.004 is significant, and say why that is not a reason to ship.
2. The hospital above reports its new triage model's accuracy on 2 million records, with a very narrow interval. What does the interval measure, and what does it miss?
3. Two models are compared on the same 100,000 users, and their per-user scores have rho = 0.2. Is a difference of 0.002 significant?

<details><summary>Answers</summary>

1. The unpaired half-width of a difference is 1.96 x 0.3 x sqrt(2 / 100,000) = 0.0026. 0.004 is 1.5 times that, so it is significant. That only rules out noise. The labels come from the old model, so both models are scored wrong in the same direction, by an unknown amount. The interval cannot see that bias, so only the A/B test answers whether B is better.
2. The interval measures noise from the finite number of records, and 2 million records make that noise tiny. It misses the selection bias. Outcomes exist only for patients the old protocol flagged, so the model is never judged on the patients it would flag differently. A randomized trial is needed to remove that bias.
3. The paired half-width is 1.96 x 0.3 x sqrt(2 x 0.8 / 100,000) = 0.00235. 0.002 is below it, so it is not significant. It becomes significant once rho is above about 0.42.

</details>

*Source: core A7.7 (Is an Offline Difference Real?); core A7.8 (Why Online Testing is Required); core A7.1 (Peripheral: bootstrap and paired intervals); qa Q125; review R01 #21; weakness 06 (Offline significance is cheap, and it addresses the wrong risk).*

### A7.7.3 Debugging a metric that moved with no model change

**The question.** This week's offline metric changed, and nobody changed the model's code or settings. Which single measurement separates the possible causes?

Score the old model on the new eval set first. That one measurement splits all the causes into two groups. If the old model's score changes too, the data changed, and no model is involved.

The setting: the pipeline retrains the model on fresh data and rebuilds the eval set from the latest window, on its usual schedule. Nobody touched the code. Several things can still change on their own.

> EXAMPLE: The eval set reports mean Precision@10 over users. A user with R relevant items can score at most min(R, 10) / 10 (See A7.3.4). Four users:
>
> | User | Relevant items R | Ceiling | Precision@10 |
> |---|---|---|---|
> | A | 1 | 0.10 | 0.10 |
> | B | 2 | 0.20 | 0.20 |
> | C | 6 | 0.60 | 0.50 |
> | D | 8 | 0.80 | 0.60 |
>
> The mean is 0.35. A pipeline change starts dropping users with fewer than 3 positives. Only C and D remain, and the mean becomes 0.55. The model did not change, and A and B were already served as well as possible.

Each cause has one measurement that separates it from the others.

| Cause | The measurement that separates it | If this is the cause |
|---|---|---|
| The eval window moved (a weekend, a holiday, a season) | score the old model on the new eval set | the old model's score changes too |
| The label join changed, so delayed labels are now caught | positives per user, old set against new set | the ratio is not 1.0 |
| The candidate set shrank (an index rebuild, a new filter) | candidates per request | fewer items, so fewer ways to be wrong |
| Low-activity users were filtered out | the user count, and the distribution of positives per user | a mean over users rises when users with low ceilings leave |
| A feature started leaking | remove the feature and rescore | one feature causes a large drop |

The analyst works through them in three steps.

1. **The analyst scores the old model on the new eval set.** This is one command. If the old model's score changes by about the same amount, the data changed, and the new model is not the cause. If the old model's score stays the same, the change came with the new model.
2. **If the data changed, the analyst measures the inputs one at a time.** The window dates show a weekend or holiday. Positives per user show a changed label join. Candidates per request show a shrunken candidate set: with 60 candidates instead of 100, even a random order reaches Recall@10 = 10 / 60 = 17% instead of 10%. The user count and positives per user show a filter, as in the example.
3. **If the new model is the cause,** the analyst removes features one at a time and rescores. A feature that started reading future data causes one large drop when it is removed (See A2.6.3).

<figure class="viz" id="viz-A7-7-3-steps">
<svg viewBox="0 0 720 300" role="img" aria-label="Debugging flow: score the old model on the new eval set; if it changes too, measure the inputs; if not, remove features one at a time and rescore">
<defs><marker id="arr-A7-7-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="210" y="8" width="300" height="40" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="360" y="33" font-size="14" text-anchor="middle" fill="var(--ink)">The metric changed; no code change</text>
<rect x="160" y="70" width="400" height="48" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<text x="360" y="90" font-size="14" text-anchor="middle" fill="var(--ink)" font-weight="700">Step 1: score the OLD model</text>
<text x="360" y="108" font-size="14" text-anchor="middle" fill="var(--ink)">on the NEW eval set</text>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-A7-7-3)"><path d="M360 48 V66"/><path d="M250 118 L170 146"/><path d="M470 118 L550 146"/></g>
<text x="40" y="140" font-size="13" fill="var(--mute)">it changes too</text>
<text x="575" y="140" font-size="13" fill="var(--mute)">it stays the same</text>
<rect x="8" y="150" width="340" height="140" rx="8" fill="var(--panel)" stroke="var(--line)"/>
<text x="20" y="172" font-size="14" fill="var(--ink)" font-weight="700">The data changed. Step 2: measure inputs</text>
<g font-size="13" fill="var(--ink)">
<text x="20" y="196">window dates: weekend, holiday, season</text>
<text x="20" y="218">positives per user: is the ratio 1.0?</text>
<text x="20" y="240">candidates per request</text>
<text x="20" y="262">user count, positives-per-user spread</text>
</g>
<rect x="372" y="150" width="340" height="140" rx="8" fill="var(--panel)" stroke="var(--line)"/>
<text x="384" y="172" font-size="14" fill="var(--ink)" font-weight="700">The new model changed. Step 3: ablate</text>
<g font-size="13" fill="var(--ink)">
<text x="384" y="196">remove one feature at a time, rescore</text>
<text x="384" y="218">a leaking feature gives one large drop</text>
<text x="384" y="240">when it is removed</text>
</g>
</svg>
<figcaption>The order of the measurements. Step 1 is one command, and it decides which half of the causes to examine.</figcaption>
</figure>

**The general rule.** Measure the inputs to the metric before studying the metric itself. Every row of the table measures something that went into the metric. "Nobody changed anything" is a reason to suspect the pipeline. Data, labels and the user population change on their own upstream, and that is the more common cause (See A2.5.1).

**What goes wrong.**

- **A rise is celebrated.** The example's mean rose from 0.35 to 0.55 because two low-ceiling users left the eval set. Nothing about the model improved.
- **A model bug is hunted for days.** The eval window covered a holiday, and the old model would have shown the same change in one command.
- **The output is studied instead of the inputs.** Slicing the metric many ways shows where it changed. Positives per user or candidates per request show why.

> KEY: When an offline metric changes with no code change, score the old model on the new eval set first. If the old model changes too, the data changed: measure window dates, positives per user, candidates per request and the user count. If not, remove features one at a time to find a leak.

**Same pattern elsewhere.** An overall recall number changes when the traffic shares of the user segments change, even if every segment's recall stays the same (See A7.3.2). That is the same mechanism as the filtered users in the example: an average changes when its population changes. In general, when an average changes, check who is in it before checking the values.

#### Check yourself

1. Walk through what the first measurement tells you in each of its two outcomes.
2. A fraud team's weekly precision rises sharply after a holiday week, with no model change. Which measurement comes first, and which result confirms the holiday as the cause?
3. Positives per user rose by a ratio of 1.4 between the old and new eval sets. Which cause does that point to, and why does a mean metric over users change?

<details><summary>Answers</summary>

1. If the old model's score changes too, the data changed: the window, the labels, the candidates or the users. Then the inputs are measured one at a time. If the old model's score stays the same, the eval data did not move the metric, and the change came with the new model. Then features are removed one at a time and the model is rescored, to look for a leak.
2. Score last week's model on this week's data. If last week's model shows the same rise, the data changed, not the model. The holiday is then confirmed by the window dates and the mix of transactions in the window.
3. A changed label join, which now catches delayed positives. Each user has more relevant items, so each user's ceiling on precision rises, and recall and nDCG read different labels too. So the mean over users changes, although the model is the same.

</details>

*Source: core A7.7 (Debugging: The Metric Moved and Nobody Changed the Model); core A7.3 (Precision@K: ceilings); core A7.6 (Random Baselines and Ceilings); core A2.5 (Drift).*

#### What to remember

- The popularity baseline returns the same top K to everyone. It scores close to trained models because popular items have the most labels, so a small gap (0.66 against 0.64) does not mean "barely better".
- Beat popularity, then the incumbent, then run the A/B test. Report catalog coverage: nDCG 0.72 with coverage 0.3% can still be called excellent by every rank metric.
- Put an interval on every offline difference. At a per-user standard deviation of 0.3 and 100,000 users, the half-width is 0.0019 for one mean and 0.0026 for an unpaired difference.
- Paired comparisons cancel user-to-user spread: 0.002 is significant paired once rho is above about 0.42.
- Offline has small variance and large bias. A significant offline difference rules out noise only, and no interval measures the missing-label bias.
- When a metric changes with no code change, score the old model on the new eval set first. If it changes too, the data changed.

## A7.8 A/B experiment design

Modules A7.1 to A7.7 showed what offline evaluation can and cannot say. Its main limit is a bias: the log holds labels only for what the old model showed. This module asks why an online test removes that bias, and how the test is set up before it starts. It comes after the offline modules, because it answers the question they leave open: is the new model better for real users? Topic A7.8.1 sets offline and online side by side, as bias against variance. Topic A7.8.2 states the hypothesis and the arms. Topic A7.8.3 sorts the metrics into primary, guardrail and business tiers, and adds guardrails on latency, cost, freshness and diversity. Topic A7.8.4 explains why a test that has enough users within an hour still runs two weeks. Topic A7.8.5 gives the traffic schedule of those two weeks. A7.9 then checks that the test is valid, and A7.10 reads the result.

**Builds on:** the missing-label problem (See A7.2.2), offline significance (See A7.7.2), and the A/B tiers and the blend test (See A1.3.4 and A5.5.4).

### A7.8.1 Offline bias vs online variance

**The question.** Offline evaluation has millions of rows. Why is an online A/B test still required, and what does each kind of evaluation get wrong?

Offline evaluation has a large bias and almost no variance. An online test has no bias, and variance is its limit. The two fail in opposite ways, so both are needed.

**Bias** is an error in the same direction on every rerun. More data does not reduce it. **Variance** is random wobble that comes from a limited sample. More data reduces it.

> EXAMPLE: One new model, measured both ways.
>
> | | Offline | Online (A/B test) |
> |---|---|---|
> | Measurements | nDCG@10 on three fresh samples of 100,000 users: 0.712, 0.713, 0.711 | watch-time lift: +2.6% on day 1, +1.8% on day 3, +2.1% with a narrow range by week 2 |
> | How close the reruns are | almost identical | far apart at first, close by week 2 |
> | Who chose what was labelled | the old model | the new model |

The two columns behave differently in five steps.

1. **The offline evaluator scores the new model on logged users.** Three fresh samples give 0.712, 0.713 and 0.711. The reruns agree closely, so the variance is small.
2. **The log has labels only for what the old model showed.** When the new model picks a different video, that pick has no label and counts as a miss. So all three reruns score a model that picks differently too low, by a similar amount. That is a large bias, and more rows do not remove it, because every added row has the same gap.
3. **The A/B test lets the new model choose,** and real users react to its picks. Every pick gets a real label, so the bias is gone.
4. **The test has only the users in it and the days it runs.** So the lift estimate wobbles: +2.6% on day 1, +1.8% on day 3, and +2.1% with a narrow range by week 2.
5. **More users cost something.** The test cannot use more users than the daily active users (DAU), and every user exposed to a possibly worse model costs real clicks and watch time.

<figure class="viz" id="viz-A7-8-1-bias-variance">
<svg viewBox="0 0 720 250" role="img" aria-label="Left: three offline reruns clustered tightly but far from the true value. Right: three online estimates spread widely on day 1 and narrowing by week 2 around the true lift">
<text x="8" y="20" font-size="14" fill="var(--ink)" font-weight="700">Offline: three reruns of nDCG@10</text>
<text x="380" y="20" font-size="14" fill="var(--ink)" font-weight="700">Online: watch-time lift over time</text>
<line x1="20" y1="150" x2="340" y2="150" stroke="var(--mute)"/>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="40" y="170">0.70</text><text x="140" y="170">0.72</text><text x="240" y="170">0.74</text><text x="340" y="170">0.76</text></g>
<g stroke="var(--mute)"><line x1="40" y1="146" x2="40" y2="154"/><line x1="140" y1="146" x2="140" y2="154"/><line x1="240" y1="146" x2="240" y2="154"/><line x1="340" y1="146" x2="340" y2="154"/></g>
<g fill="var(--c2)"><circle cx="95" cy="110" r="6"/><circle cx="100" cy="122" r="6"/><circle cx="105" cy="134" r="6"/></g>
<line x1="240" y1="50" x2="240" y2="150" stroke="var(--c4)" stroke-width="2" stroke-dasharray="5 4"/>
<text x="246" y="62" font-size="13" fill="var(--c4)">true value</text><text x="246" y="78" font-size="13" fill="var(--c4)">(unknown)</text>
<path d="M108 96 H236" stroke="var(--c3)" stroke-width="2" fill="none"/><path d="M108 90 V102 M236 90 V102" stroke="var(--c3)" stroke-width="2"/>
<text x="172" y="88" font-size="13" text-anchor="middle" fill="var(--c3)">bias</text>
<text x="20" y="196" font-size="13" fill="var(--ink)">0.711, 0.712, 0.713: small variance.</text>
<text x="20" y="216" font-size="13" fill="var(--ink)">All too low by a similar amount: large bias.</text>
<line x1="380" y1="150" x2="700" y2="150" stroke="var(--mute)"/>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="400" y="170">0%</text><text x="470" y="170">1%</text><text x="540" y="170">2%</text><text x="610" y="170">3%</text><text x="680" y="170">4%</text></g>
<g stroke="var(--mute)"><line x1="400" y1="146" x2="400" y2="154"/><line x1="470" y1="146" x2="470" y2="154"/><line x1="540" y1="146" x2="540" y2="154"/><line x1="610" y1="146" x2="610" y2="154"/><line x1="680" y1="146" x2="680" y2="154"/></g>
<line x1="547" y1="40" x2="547" y2="150" stroke="var(--c4)" stroke-width="2" stroke-dasharray="5 4"/>
<g stroke="var(--c1)" stroke-width="3"><line x1="477" y1="64" x2="687" y2="64"/><line x1="456" y1="96" x2="596" y2="96"/><line x1="533" y1="128" x2="561" y2="128"/></g>
<g fill="var(--c1)"><circle cx="582" cy="64" r="6"/><circle cx="526" cy="96" r="6"/><circle cx="547" cy="128" r="6"/></g>
<g font-size="13" fill="var(--ink)"><text x="380" y="52">day 1: +2.6%</text><text x="380" y="88">day 3: +1.8%</text><text x="600" y="124">week 2: +2.1%</text></g>
<text x="380" y="196" font-size="13" fill="var(--ink)">Centred on the true lift: no bias.</text>
<text x="380" y="216" font-size="13" fill="var(--ink)">Wide at first, narrow by week 2: variance.</text>
</svg>
<figcaption>Left: offline reruns agree closely and are all off by a similar amount. Right: online estimates wobble and narrow around the true lift. The true values and the interval widths are an illustration; the five measurements are the numbers in the example.</figcaption>
</figure>

**The general rule.** Offline evaluation has an unlimited sample and labels chosen by a different model. Online evaluation has clean labels and a sample you must pay for. So the offline modules (A7.2 to A7.7) are mostly about bias, and the online modules (A7.8 to A7.10) are mostly about variance and validity.

| | Offline | Online (A/B test) |
|---|---|---|
| Labels come from | the old model's choices | the new model's choices |
| Bias | large: new picks have no labels | none |
| Variance | tiny: millions of rows, and reruns are free | the limit: users and days you pay for |
| More data fixes | only variance, which is already small | variance |
| Answers | is the model obviously broken? | is the model better? |

**What follows for the statistics.** Offline, a p-value rules out wobble, and wobble was never the offline problem (See A7.7.2). Online, wobble is the problem. So the statistical work happens online.

- **Power** is the chance that the test detects a real effect of a given size (See B2.1.2).
- **The minimum detectable effect (MDE)** is the smallest true change the test detects 80% of the time at p < 0.05 (See B2.2.2).
- **CUPED** reduces the wobble with data from before the experiment, so a smaller effect becomes detectable (See B2.3.1).
- **The sample ratio check (SRM)** tests whether the arms got the planned split of users (See A7.9.3).

How long the wobble lasts depends on the traffic. At 10M daily users it shrinks within a day. At 80,000 daily users it can take months (See A7.8.4).

> WEAK: These two are easy to confuse: why offline evaluation fails, and why both kinds of evaluation are needed. The first half is the missing-label bias. The second half is the trade: each method has exactly one of the two problems. Offline has a free sample and biased labels. Online has unbiased labels and a sample that costs real engagement. An answer that explains only the bias has not yet explained why the online test is not run alone.

**What goes wrong.**

- **The offline result is rerun on 10 times more logged rows to make it trustworthy.** The rows have the same missing labels, so the bias stays the same.
- **An online result is read on day 1.** +2.6% on day 1 became +1.8% on day 3. The wobble had not settled.
- **An offline p-value is trusted over an online one.** The offline p-value measures only noise around a biased number.

> KEY: Offline: bias large, variance tiny. Online: bias gone, variance the limit. Offline reruns give 0.712, 0.713 and 0.711, all too low by a similar amount. Online estimates move from +2.6% to +1.8% to +2.1% as users accumulate. Each method has one of the two problems, so both exist.

**Same pattern elsewhere.** Medicine has the same split. Records from an old treatment protocol are plentiful and biased, because outcomes exist only for patients that protocol selected. A randomized trial gives unbiased outcomes, and every patient enrolled costs time and money. In general, observational data is cheap and biased, and a randomized test is unbiased and costly.

#### Check yourself

1. Walk through why 10 times more logged rows fix the variance of an offline number and not its bias.
2. A startup with 80,000 daily users runs a two-week A/B test. Watch time rises 3%, but the confidence interval includes zero. Is this a bias problem or a variance problem? What are the options?
3. A new model is significant offline at p < 0.001. Online it is not significant after two weeks. A teammate wants to trust the offline result. What is wrong with that?

<details><summary>Answers</summary>

1. Variance comes from the limited sample, so more rows average it out. Bias comes from the labels: every logged row has labels only for what the old model showed. The new model's different picks still count as misses in every added row. So the error keeps its direction and its size.
2. Variance. The test had real labels, so there is no missing-label bias, but too few users for an effect of this size. The options are a bigger change, a more sensitive metric, variance reduction with CUPED, a longer run, or a decision made another way.
3. The offline p-value says only that the offline difference is not noise. The offline number itself is biased by the missing labels, by an unknown amount. The online test has no such bias, and it says the effect, if any, is too small to detect. So the online result is the one to trust.

</details>

*Source: core A7.8 (Why Online Testing is Required; The two terms); core A7.7 (Is an Offline Difference Real?); core B2.2, B2.3 (MDE, CUPED); qa Q128; review R01 #21.*

### A7.8.2 Hypothesis and variants

**The question.** What does an A/B test state before it starts, and what does each arm serve?

It states a specific hypothesis: the change, the metric, the direction and the size of the expected effect, plus the guardrails. It defines the arms: a control arm on the current model, and one or more treatment arms.

> EXAMPLE: A test of a new ranking model.
>
> | Part | Content |
> |---|---|
> | Hypothesis | the new ranking model will improve watch time by 3-5% compared with the current production model, without harming DAU or retention |
> | Control | the current production model |
> | Treatment A | the new ranking model v2.1 (DCNv2 with the cross network) |
> | Traffic | 50% control, 50% treatment |
> | Duration | 2 weeks |

A second, narrower version tests one part of the model: "Adding explicit feature interactions with the cross network will improve watch time by 3-5% compared with the deep network alone." Its success metric is watch time, in seconds watched. Its guardrails are a CTR drop under 3% and stable DAU.

The test is set up in five steps.

1. **The team writes the hypothesis.** It names the change, the metric, the direction and the size. "Better" alone cannot fail. "Watch time +3-5%" can, so the test can refute it.
2. **The team names the guardrails and their thresholds,** such as "CTR drop < 3%". This happens before the test. A threshold chosen after the results are seen can be moved to fit them.
3. **The team defines the arms.** Control serves the current model. Each treatment serves one new model. Everything else stays the same in every arm, so a difference between arms comes from the model.
4. **The serving system assigns each user to one arm at random,** and keeps the user there (See A7.9.2). Random assignment makes the arms alike in every other respect.
5. **The team fixes the traffic split and the duration** before the test starts. Two weeks is the usual length, for reasons that have nothing to do with sample size (See A7.8.4).

**Why the size matters.** The size in the hypothesis decides whether the test can see the effect. A test sees an effect only if it is above the minimum detectable effect, MDE (See B2.2.2). At 10M DAU with 50/50 arms, one day already gives a watch-time MDE of 0.45%, far below 3%. At a small product the same 3% may be out of reach.

**Several arms.** One test can compare several treatments against one control.

| Arm | Serves | Traffic |
|---|---|---|
| Control | model A, the current model | 25% |
| Treatment A | model B, 6 cross layers | 25% |
| Treatment B | model C, 8 cross layers | 25% |
| Treatment C | model D, 10 cross layers | 25% |

More arms means less traffic per arm, so a larger MDE. The MDE grows with 1 / sqrt(users per arm). With 25% per arm instead of 50%, each arm gets half the users, so the MDE grows by sqrt(2) = 1.41: from 0.45% to 0.64% after one day (See B2.2.1). At 10M DAU that is still small. At 80,000 DAU it can decide whether the test can see anything.

The quarterly blend test of A5.5.4 has the same shape with a different change. There, all four arms serve one trained model, and only the blend weights differ (See A5.5.4). Here, each arm serves a different trained model.

**The general rule.** Write the hypothesis with a metric, a direction and a size. Fix the guardrails, the arms, the split and the duration before the first user is assigned. Every treatment is compared with a control arm that serves the current model.

**What goes wrong.**

- **A vague hypothesis.** "The new model is better" names no metric, so any metric that rose can be declared the goal afterwards.
- **No control arm.** A team that ramps the new model to 100% and then starts the test has nothing to compare against (See A7.8.5).
- **A guardrail relaxed after the results.** Arm A of the blend test raised watch time 7.7% and cut CTR 3.5%. Calling the 3.5% drop acceptable after seeing it moves the threshold to fit the result. The guardrail was a drop under 3%, set before the test, so A does not ship as tested (See A5.5.4).
- **Too many arms on too little traffic.** Each arm's MDE grows, and every arm reads "no effect".

> KEY: A test fixes before it starts: a hypothesis with metric, direction and size (watch time +3-5%), the guardrails with thresholds (CTR drop < 3%, DAU stable), a control arm on the current model, the split (50/50) and the duration (2 weeks). More arms mean a larger MDE per arm.

**Same pattern elsewhere.** An e-commerce search team tests a new ranker. Its hypothesis names conversion as the metric, a direction and a size, and its guardrails include seller satisfaction. A clinical trial writes its endpoint and its safety limits before the first patient is enrolled. In general, the success measure and the limits are fixed before the data exists, so the data cannot choose them.

#### Check yourself

1. Walk through what each part of the cross-network hypothesis fixes before the test starts.
2. A team at 10M DAU wants to compare three new models against control in one test, at 25% each. What does each arm lose compared with a 50/50 test of one model, in numbers? Does it matter for a 3% effect?
3. A team writes the hypothesis "the new model improves engagement". After two weeks, engagement is flat and watch time is up 2%. The team reports a win. What went wrong?

<details><summary>Answers</summary>

1. "Adding explicit feature interactions with the cross network" names the change, with the deep network alone as the control. "Will improve watch time" names the metric and the direction. "By 3-5%" names the size, which must be above the test's MDE. The guardrails, CTR drop < 3% and DAU stable, fix what must not get worse, and by how much, before anyone sees a result.
2. Each arm gets 2.5M users a day instead of 5M. The MDE grows by sqrt(2), from 0.45% to 0.64% after one day. A 3% effect is far above either value, so at 10M DAU it does not matter. The duration is set by other reasons anyway (See A7.8.4).
3. The hypothesis named engagement, and engagement did not improve. Watch time was not the stated metric, so declaring it the goal afterwards turns the test into a search over metrics. Each extra metric is another chance of a false win (See B2.4.2). The honest result is "no effect on engagement", and a new test can state watch time as its metric.

</details>

*Source: core A7.8 (Experiment Design; Hypothesis; Variant Design); core B2.2 (MDE by traffic split); core A5.5 (A/B Test Structure); core B2.4 (Multiple Comparisons); review R02 #48.*

### A7.8.3 Metric tiers: primary, guardrail, business

**The question.** An A/B test reads many metrics. Which ones decide it, which ones can only block it, and why is DAU, the metric the platform cares about most, only a guardrail? What protects the serving system?

Primary metrics decide: they are what the change targets. Guardrail metrics and business metrics can only block a ship. DAU is a guardrail for a ranking change, because a ranking change rarely moves it within two weeks. Yet DAU is the metric the platform most needs to protect.

> EXAMPLE: The tiers of a ranking test, with each metric's scale or threshold.
>
> | Tier | Metric | Scale or threshold |
> |---|---|---|
> | Primary | watch time, seconds per session | 195 s |
> | Primary | CTR | 8.5% |
> | Primary | engagement rate (likes, shares, rewatches) | 3.2%, high variance |
> | Guardrail | DAU | alert if it drops more than 0.5% |
> | Guardrail | D7 retention, the share of users back on day 7 | alert if it drops more than 1% |
> | Guardrail | session length, minutes per session | alert if it drops more than 5% |
> | Guardrail | churn, the share of users who stop using the app | alert if it rises more than 0.5pp |
> | Business | revenue, from ads and subscriptions | must not drop significantly |
> | Business | creator revenue and creator satisfaction | must not drop significantly |

The analysis reads the tiers in four steps.

1. **Primary metrics** are what the change targets, and what can move within the test. The analysis looks for a significant improvement at p < 0.05.
2. **Guardrail metrics** are what the change does not target but must not damage. The analysis checks them for harm only. A drop beyond the threshold blocks the ship.
3. **Business metrics** are the goals left over: revenue and creator outcomes. A significant drop blocks the ship, as a guardrail breach does.
4. **The decision** ships an arm only when a primary metric improves significantly and no guardrail or business metric drops significantly (See A7.10.1).

**Why DAU is a guardrail.** Three reasons, each with its own consequence.

1. **It catches damage the primary metrics miss.** Watch time per user can rise 4% while DAU falls 0.5%. The users who stay watch more, and fewer users come back. Read alone, the primary says ship. The guardrail says stop and investigate.
2. **One ranking change rarely moves it.** Most users open the app out of habit. A ranking change alters what they see inside the app, and rarely whether they return tomorrow. As a primary metric, almost every test would read "no effect".
3. **It moves slowly.** Losing users shows over days and weeks, like D7 retention. So DAU works as an alarm beside fast metrics, and poorly as a way to pick a winner in two weeks.

Treatment C of the quarterly blend test shows reason 1. Its engagement rose 18.8%, and DAU fell 0.5%. It was sent to further investigation and did not ship (See A5.5.4).

**Each experiment assigns its own tiers.** The same metric can be primary in one test and a guardrail in another. For the cross-network hypothesis of A7.8.2, watch time is the success metric and CTR is a guardrail with a 3% threshold. For a push-notification change, bringing users back is the goal. So DAU or retention is primary, and watch time per session becomes a guardrail.

**"Business" means two things.** In A1.3, business goals are the company's goals as opposed to training labels: DAU, retention and revenue (See A1.3.3). In the A/B tiers, the business tier is what is left after the primary and guardrail tiers: revenue and creator satisfaction. DAU and retention are business goals, and a ranking test reads them in the guardrail tier, because the change does not target them.

**Guardrails on the system.** DAU, retention, session length and churn guard the user. Four more guardrails guard the serving system and the catalog. The primary metrics count what users did during the test. They do not count what the result cost to serve, and they do not see harm that arrives after the test ends. So without these four, a watch-time gain bought with latency, compute or catalog health reads as a pure gain.

| Guardrail | Measured per arm | Blocks the ship when | Why the primary metric misses it |
|---|---|---|---|
| p99 latency | the end-to-end p99 of the arm's requests | p99 exceeds the 300ms budget | a request past the timeout gets the fallback list, so the arm's metric partly measures the fallback |
| Serving cost | GPU and CPU time per request | the cost per request rises more than a limit set before the test | the test reads watch time and clicks, and the bill is outside it |
| Freshness | the share of impressions on recently uploaded videos | the share falls more than a set amount | a model that leans on accumulated engagement counts favours old videos, and the effect on uploads arrives after the test |
| Diversity and coverage | exposure Gini, top-1% creator share, catalog coverage, category diversity of the slate | concentration rises, or coverage falls, more than a set amount | narrowing to popular videos can raise CTR within two weeks, and the loss of supply comes months later |

The p99 latency is the time within which 99% of requests finish (See A8.1.2). The exposure Gini and the top-1% creator share measure how concentrated impressions are among creators (See A1.3.5).

- **Latency, worked.** The p99 baseline is about 280ms against the 300ms budget, so about 20ms of headroom remains. A model that adds 30ms at p99 takes it to about 310ms. The p99 alert would trigger after launch (See A8.7.3). The A/B watch-time number does not show this.
- **Cost, worked (illustrative).** The bill is $360k a month, $250k of it for ranking GPUs, and the cost per request is $0.0006 (See A8.9.1). A ranker that needs twice the GPU compute, if the GPU line scales with compute, takes the bill to $610k. The cost per request becomes about $0.0010. A 1% watch-time gain may or may not be worth that. The guardrail makes the team decide before the test.

Latency and cost are system measurements over millions of requests per arm. Their sampling error is small next to the threshold, so they are compared with the threshold directly. Freshness and diversity are read like DAU, with a confidence interval.

**What goes wrong.**

- **DAU made the primary metric of a ranking test.** Almost every test would read "no effect".
- **A guardrail drop dismissed because "DAU rarely moves".** That fact is why DAU is a guardrail. It is no reason to ignore a drop.
- **A model shipped on watch time alone.** A ranker that adds 30ms at p99 breaks the 300ms budget, and the A/B result does not show it.

> PITFALL: Treating a primary gain as permission to accept a guardrail loss. Treatment C's engagement rose 18.8%, the largest gain in its test, and it still did not ship, because DAU fell 0.5%. A guardrail breach blocks the ship until it is investigated.

> KEY: Primary metrics (watch time, CTR, engagement) decide. Guardrails (DAU, D7 retention, session length, churn, plus p99 latency, cost, freshness and diversity) and business metrics (revenue, creator satisfaction) can only block. DAU is a guardrail because a ranking change rarely moves it, and the platform most needs to protect it. Each experiment assigns its own tiers.

**Same pattern elsewhere.** An e-commerce search ranker raises conversion, its primary metric. Seller satisfaction falls significantly. Seller satisfaction is in the business tier, the equivalent of creator satisfaction here, so the ranker does not ship until the drop is explained. In general, one test reads the target for wins and everything it must not damage for harm, and the goal of the experiment decides which metric is which.

#### Check yourself

1. Walk through the three reasons DAU is a guardrail and not the primary metric of a ranking test.
2. An e-commerce search ranker raises conversion significantly, and seller satisfaction falls significantly. Which tier is seller satisfaction in? What is the decision?
3. A new ranker raises watch time by 1%, significant, and adds 30ms at p99. Does it ship?

<details><summary>Answers</summary>

1. First, DAU catches damage the primary misses: watch time per user +4% with DAU -0.5% means fewer users come back. Second, one ranking change rarely moves DAU in two weeks, because most users return out of habit, so as a primary almost every test would read "no effect". Third, DAU moves slowly, like D7 retention, so it is a good alarm and a poor way to pick a winner in two weeks.
2. The business tier, the equivalent of creator satisfaction here. A primary metric improved and a business metric dropped significantly, so it does not ship. First confirm that the drop is significant, that the test ran its full length, and which segment drops. If the drop is real, change the model and test again.
3. No, not as tested. The p99 baseline is about 280ms, so +30ms gives about 310ms, over the 300ms budget. Requests past the timeout would get the fallback list, and the p99 alert would trigger after launch. The latency guardrail blocks the ship, whatever the watch-time gain.

</details>

*Source: core A7.8 (Metrics Strategy; Guardrails on the System: Latency, Cost, Freshness, Diversity); core A5.5 (Why DAU and retention are guardrails, not primary; Treatment C); core A1.2 (Business Objectives and Metrics); core A8.1, A8.9 (latency budget, cost); review R01 #20, R02 #35, R02 #46.*

### A7.8.4 Why the test still runs two weeks

**The question.** At 10M DAU the test has enough users for a 3% effect within the first hour. Why does it still run two whole weeks?

Three things set the duration, and traffic cannot speed up any of them: the novelty response, the weekday mix and delayed metrics.

> EXAMPLE: The 50/50 test of A7.8.2. A 3% watch-time effect is 5.85 s on the 195 s mean. At 80% power and p < 0.05, it needs about 114,500 users per arm (See B2.2.1). Each arm gets 5M users a day, about 3,500 a minute. So 114,500 users arrive in about 33 minutes. After one full day the MDE is 0.45%.

**Power** is the chance that the test detects a real effect of the planned size. 80% is the usual choice (See B2.1.2). So power is reached before lunch on day one, and the test still runs 14 days, for three reasons.

1. **Novelty and primacy.** Users react to the change itself. With a **novelty** response, users try the new thing because it is new, which inflates the effect. With a **primacy** response, users' habits with the old behaviour depress it. The reaction peaks on days 2-3 and decays by about day 5. So days 1-4 measure the change being new, and the effect of the change itself shows from about day 5.
2. **Day-of-week seasonality.** Users behave differently on weekdays and weekends. A partial week is a biased sample of the week, so the test runs whole weeks.
3. **Delayed metrics.** D7 retention is the share of users who come back on day 7. It needs 7 days to exist, and no amount of traffic produces it faster.

**The failure if power is treated as the constraint.** The team computes 114,500, reaches it before lunch, ships on day one, and measures the novelty response instead of the effect.

**Why one week does not work.** The three reasons interact, and together they are worse than any one of them alone. Take a one-week test that starts on a Monday.

<figure class="viz" id="viz-A7-8-4-duration">
<div class="ctl"><button type="button" data-w="7">One-week test</button><button type="button" data-w="14">Two-week test</button></div>
<svg viewBox="0 0 720 250" role="img" aria-label="Day strip of a test that starts on a Monday, marking the novelty days, the clean days and the weekends, for a one-week and a two-week test"></svg>
<figcaption>A test that starts on a Monday. Orange: days of the novelty response, which decays by about day 5. Green: clean days. Grey: days outside the test. In one week, the only clean days are a Saturday and a Sunday.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-8-4-duration'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const WD=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],X0=110,CW=43;let L=7;
const draw=()=>{bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.w===L)));
const clean=L-5;
let h=`<text x="8" y="20" font-size="14" fill="var(--ink)">${L===7?'One week: 2 clean days, and both are a weekend. The clean data is not a whole week.':'Two weeks: 9 clean days, days 6 to 14, which include the whole second week.'}</text>`;
h+=`<text x="8" y="42" font-size="14" fill="var(--ink)">${L===7?'D7 retention exists only for the users who entered on the first day.':'D7 retention exists for the users who entered in the first week.'}</text>`;
h+=`<text x="8" y="80" font-size="13" fill="var(--mute)">day</text><text x="8" y="102" font-size="13" fill="var(--mute)">weekday</text><text x="8" y="132" font-size="13" fill="var(--mute)">novelty</text><text x="8" y="168" font-size="13" fill="var(--mute)">clean data</text>`;
for(let d=1;d<=14;d++){const x=X0+(d-1)*CW,inT=d<=L,we=(d%7===6||d%7===0);
h+=`<text x="${x+CW/2}" y="80" font-size="13" text-anchor="middle" fill="${inT?'var(--ink)':'var(--mute)'}">${d}</text>`;
h+=`<text x="${x+CW/2}" y="102" font-size="13" text-anchor="middle" fill="${inT?'var(--ink)':'var(--mute)'}" font-weight="${we?700:400}">${WD[(d-1)%7]}</text>`;
const fn=!inT?'var(--line)':d<=5?'var(--c3)':'none';
h+=`<rect x="${x+2}" y="114" width="${CW-4}" height="26" rx="3" fill="${fn}" fill-opacity="${inT?0.55:0.35}" stroke="var(--line)"/>`;
const fc=!inT?'var(--line)':d>5?'var(--c4)':'none';
h+=`<rect x="${x+2}" y="150" width="${CW-4}" height="26" rx="3" fill="${fc}" fill-opacity="${inT?0.55:0.35}" stroke="var(--line)"/>`}
h+=`<text x="8" y="206" font-size="13" fill="var(--ink)">Clean days in the test: ${clean}. Weekend days among them: ${L===7?2:4}.</text>`;
h+=`<text x="8" y="228" font-size="13" fill="var(--mute)">Bold weekday names are weekend days. Power was reached in about 33 minutes on day 1 in both cases.</text>`;
svg.innerHTML=h};
bs.forEach(b=>b.addEventListener('click',()=>{L=+b.dataset.w;draw()}));draw()})();
</script>
</figure>

| Reason | One week acceptable? | What is lost |
|---|---|---|
| Novelty | no | the response fades by about day 5, so only 2 clean days remain |
| Day of week | acceptable alone, because one week is a whole week; not after the novelty cut | the 2 remaining clean days are Saturday and Sunday, so the clean data is not a whole week |
| Delayed metrics | no | D7 exists only for the first day's users. Everyone who entered on the other six days has no D7 value. If retention is a guardrail, the guardrail is gone |

> WEAK: These two are easy to confuse: the three reasons one at a time, and the three together. Checked alone, the weekday reason passes for one week, because one week is a whole week. Checked after the novelty cut, it fails, because the usable days are a weekend. A complete answer also names delayed metrics: in one week, D7 retention exists only for the first day's users. Check yourself question 3 asks for each reason separately.

**At small scale the calculation is the whole planning problem.** The same formula gives opposite conclusions at 10M and at 80,000 DAU. Which one applies depends only on whether the sample needed is larger or smaller than the sample available. At 80,000 DAU, a 50/50 test gives each arm at most 40,000 users a day. A 0.5% effect needs about 4.1M users per arm (See B2.2.3). Even if every day brought 40,000 new users, two weeks would bring 560,000. So the right response is to change the experiment, because a longer run does not reach the sample. The options are a bigger change, a more sensitive metric, or a decision made another way.

**The general rule.** At large scale, power is reached within hours. The duration is set by the novelty response (about 5 days), whole weeks for the weekday mix, and the 7 days that D7 retention needs. At small scale, the sample size decides, and the answer is often that the test cannot see the effect at all.

**What goes wrong.**

- **The test ends when the sample size is reached.** 114,500 users per arm arrive in about 33 minutes. The test measures the novelty response, which peaks on days 2-3.
- **The test is cut to one week.** Only a weekend of clean data remains, and the retention guardrail has almost no data.
- **A small product copies the two-week rule.** At 80,000 DAU two weeks may be far too short, and waiting longer does not fix it.

> KEY: At 10M DAU the sample for a 3% effect arrives in about 33 minutes, and one day gives an MDE of 0.45%. The two weeks are for the novelty response (decays by about day 5), whole weeks for the weekday mix, and D7 retention (7 days to exist). One week fails all three together.

**Same pattern elsewhere.** A push-notification test has the same three constraints. Users open the first new notifications out of curiosity, weekends differ, and retention needs days to exist. So it also runs whole weeks, even with millions of users. In general, traffic buys sample size, and only calendar time removes effects that depend on time.

#### Check yourself

1. Walk through why the 50/50 model test at 10M DAU has its sample in about 33 minutes and still runs 14 days.
2. A startup with 80,000 daily users adopts the two-week rule and tests a change it expects to raise watch time by 0.5%. What does the rule mean there?
3. A product manager proposes a one-week test. For novelty, is one week acceptable? For the weekday mix? For delayed metrics?

<details><summary>Answers</summary>

1. Each arm gets 5M users a day, about 3,500 a minute. The 114,500 users per arm needed for a 3% effect arrive in about 33 minutes, and one day gives an MDE of 0.45%. So the sample is never the constraint. The test runs 14 days because the novelty response decays only by about day 5, the clean data must cover whole weeks, and D7 retention needs 7 days to exist.
2. There the sample is the constraint. Each arm gets at most 40,000 users a day, and a 0.5% effect needs about 4.1M per arm. Two weeks cannot reach that. The startup should change the experiment: test a bigger change, use a more sensitive metric, or decide another way.
3. Novelty: no. The response fades by about day 5, so only 2 clean days remain. Weekday mix: acceptable alone, because one week is a whole week, but not after the novelty cut, because the 2 clean days are Saturday and Sunday. Delayed metrics: no. D7 exists only for the first day's users, so a retention guardrail has almost no data.

</details>

*Source: core A7.8 (So the reason to run for two weeks is not statistical power; Why one week does not work); core B2.2 (Sample size and duration; MDE); core A7.11 (Novelty or primacy); qa Q127, Q129; weakness 06 (The second half of a two-part question gets dropped).*

### A7.8.5 Experiment phases

**The question.** How does traffic move to the treatment over the two weeks, and what does each phase watch?

Traffic rises in steps: 1% for the first hour, 10% for the first day, then 50% for two weeks. Each step watches for a different kind of failure.

> EXAMPLE: The schedule of the 50/50 model test.
>
> | Phase | When | Treatment traffic | What it watches |
> |---|---|---|---|
> | 1. Canary | hours 0-1 | 1% | crashes, errors, latency; basic CTR and watch time |
> | 2. Ramp | hours 1-24 | 10% | stability over 24 hours; whether metrics trend up or flat; early novelty |
> | 3. Novelty decay | days 1-7 | 50% | the novelty response, which peaks on days 2-3 and decays by day 5 |
> | 4. Second full week | days 7-14 | 50% | stable metrics after day 7, a whole number of weeks, D7 for week-1 entrants |
> | 5. Analysis and decision | day 14 on | 50% until the decision | statistics, segments (new users, geography, device), go or no-go |

Six steps run the experiment.

1. **The model was validated before the canary.** Offline checks showed no NaN outputs and latency under 100ms. The model was published to the model registry, and it ran in shadow mode, scoring copies of live requests without serving them (See A8.4.3).
2. **The serving system sends 1% of traffic to the treatment for one hour.** The on-call engineer watches crashes, errors and latency. 1% of 10M DAU is 100,000 users a day, and one hour sees a fraction of them. This phase is a safety check only. An hour of data measures the novelty response, so it cannot judge quality.
3. **The serving system raises the treatment to 10% for the rest of the first day.** The team checks stability over 24 hours and whether the metrics trend up or stay flat. Early novelty starts to show.
4. **The serving system holds the treatment at 50% from day 1 to day 7.** The novelty response peaks on days 2-3 and decays by day 5. Statistical power was already sufficient within the hour. The wait is for the novelty response to decay. The sample was already large enough.
5. **The serving system keeps 50% from day 7 to day 14.** The metrics are stable after day 7. The test now covers a whole number of weeks, so the weekday mix is unbiased. D7 retention exists for the users who entered in week 1.
6. **The team analyses the result on day 14.** It computes the statistics, checks segments such as new users, geography and device, and makes the go or no-go decision (See A7.10.1).

<figure class="viz" id="viz-A7-8-5-phases">
<svg viewBox="0 0 720 300" role="img" aria-label="Treatment traffic share over the experiment: 1 percent canary for one hour, 10 percent ramp for a day, 50 percent for two weeks, then the ship decision and the launch ramp from 50 to 100 percent">
<line x1="10" y1="220" x2="712" y2="220" stroke="var(--mute)"/>
<line x1="10" y1="140" x2="712" y2="140" stroke="var(--line)" stroke-dasharray="3 4"/><line x1="10" y1="60" x2="712" y2="60" stroke="var(--line)" stroke-dasharray="3 4"/>
<text x="14" y="134" font-size="13" fill="var(--mute)">50%</text><text x="14" y="54" font-size="13" fill="var(--mute)">100%</text>
<rect x="12" y="217" width="84" height="3" fill="var(--c2)"/>
<rect x="100" y="204" width="104" height="16" fill="var(--c2)" fill-opacity="0.6"/>
<rect x="208" y="140" width="150" height="80" fill="var(--c2)" fill-opacity="0.45"/>
<rect x="362" y="140" width="150" height="80" fill="var(--c2)" fill-opacity="0.65"/>
<line x1="522" y1="40" x2="522" y2="236" stroke="var(--ink)" stroke-width="2"/>
<text x="522" y="32" font-size="13" text-anchor="middle" fill="var(--ink)" font-weight="700">ship decision</text>
<path d="M528 220 V140 L708 60 V220 Z" fill="var(--soft)" stroke="var(--mute)" stroke-dasharray="5 4"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="54" y="208">1%</text><text x="152" y="196">10%</text><text x="283" y="132">50%</text><text x="437" y="132">50%</text>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle" font-weight="700">
<text x="54" y="240">1. canary</text><text x="152" y="240">2. ramp</text><text x="283" y="240">3. novelty decay</text><text x="437" y="240">4. second week</text><text x="618" y="240">launch ramp</text>
</g>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="54" y="258">hours 0-1</text><text x="152" y="258">hours 1-24</text><text x="283" y="258">days 1-7</text><text x="437" y="258">days 7-14</text><text x="618" y="258">50% -&gt; 100%</text>
<text x="54" y="276">safety only</text><text x="152" y="276">stability</text><text x="283" y="276">wait for decay</text><text x="437" y="276">clean week, D7</text><text x="618" y="276">after the test</text>
</g>
</svg>
<figcaption>Treatment traffic share in each phase. The time axis is not to scale: the canary lasts one hour, and the two 50% phases last a week each. The dashed area comes after the ship decision and is not part of the experiment.</figcaption>
</figure>

**Where the phases sit in the release.** The full release runs in eight steps: offline validation, the model registry, shadow mode, the canary, the A/B test, the ship decision, the launch ramp to 100%, and monitoring (See A8.4.3). Phase 1 is the canary step. Phases 2 to 4 are the A/B test step. The ship decision and the launch ramp come after Phase 4.

The launch ramp starts from the treatment's 50% test share and moves to 100%. It watches latency, errors and capacity, because the new model now serves twice the traffic it served in the test. If the build that ships differs from the tested build, for example a retrain on fresher data, the ramp restarts with a 1% canary: 1% -> 10% -> 50% -> 100% over 3 days (See A8.4.3).

**The general rule.** Raise the treatment's traffic in steps, so that a broken model reaches few users. Use the first hour for safety only. Judge quality only at 50/50, after the novelty response has decayed, over whole weeks. Ship and ramp to 100% only after the decision.

> FIXED: An earlier version of the release order ran canary -> gradual rollout to 100% -> A/B test. In that order every user already has the new model when the test starts, so the test has no control arm to compare against. The order is now canary -> A/B test -> ship decision -> launch ramp to 100%.

**What goes wrong.**

- **The canary hour is read as a result.** An hour of data measures the novelty response, so a gain in it says nothing about the effect.
- **The model is ramped to 100% before the test.** No control arm remains.
- **The test is stopped on day 3 because the result looks good.** Days 2-3 are the novelty peak, and every early look is another chance to cross p < 0.05 by luck (See B2.4.1).
- **A model that served 50% for two weeks restarts at 1% for launch.** The tested build only needs the ramp from 50% to 100%. The 1% restart is for a different build.

> KEY: Canary 1% for an hour (safety only), ramp 10% for a day, then 50% for days 1-7 (novelty decay) and days 7-14 (a clean whole week, D7 for week-1 entrants). Power is reached within the hour; the weeks are for novelty, the weekday mix and D7. The ship decision and the launch ramp to 100% come after the test.

#### Check yourself

1. Walk through the phases. What does each one watch, and why can the canary hour not judge quality?
2. A team ramps a new model to 100% after a clean canary, then starts the A/B test. What can the test no longer measure?
3. On day 3, the treatment shows +4% watch time at p < 0.05, and a teammate wants to stop the test and ship. What do you say?

<details><summary>Answers</summary>

1. The canary, 1% for an hour, watches crashes, errors and latency. The ramp, 10% for the first day, watches stability and whether the metrics trend up or flat. Days 1-7 at 50% wait for the novelty response, which peaks on days 2-3 and decays by day 5. Days 7-14 at 50% give a clean whole week and D7 values for week-1 entrants. The canary hour cannot judge quality, because its data measures the users' reaction to the change being new.
2. Every user has the new model, so there is no control arm. Nothing remains to compare the new model against. The A/B test must come before the ramp: canary, then A/B test, then the ship decision, then the ramp to 100%.
3. Day 3 is the peak of the novelty response, so +4% can be real and temporary. Checking daily and stopping at the first p < 0.05 also raises the false-positive rate well above 5%, because each look is another chance to cross the threshold. The test runs its full two weeks and is analysed on day 14.

</details>

*Source: core A7.8 (Running the Experiment; Experiment Phases); core A8.4 (Model Deployment: the release sequence; Rollout Strategy); core B2.4 (Peeking); review R02 #48.*

#### What to remember

- Offline evaluation has large bias and tiny variance (reruns 0.712, 0.713, 0.711). An A/B test has no bias, and variance is its limit (+2.6% on day 1, +2.1% by week 2). Both are needed.
- A hypothesis names the change, the metric, the direction and the size, with guardrails set before the test: watch time +3-5%, CTR drop < 3%, DAU stable. Every treatment runs against a control arm.
- More arms mean a larger MDE per arm: 0.45% after one day at 50/50, 0.64% at 25% each.
- Primary metrics decide. Guardrails (DAU alert at -0.5%, D7 at -1%, session length at -5%, churn at +0.5pp) and business metrics only block. DAU guards a ranking test because one ranking change rarely moves it.
- System guardrails: p99 latency (280ms baseline against a 300ms budget), cost per request, freshness and diversity. A ranker that adds 30ms at p99 does not ship.
- At 10M DAU, 114,500 users per arm arrive in about 33 minutes. The two weeks are for novelty (decays by about day 5), whole weeks and D7 retention. One week fails all three.
- Phases: canary 1% for an hour (safety only), 10% for a day, then 50% for two weeks. The ship decision and the launch ramp to 100% come after the test.
