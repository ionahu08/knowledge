## 5.5 Serving: from three heads to one order

The ranking model scores 100 candidates for each request. For every candidate it outputs three predictions. They are the chance of a click, the chance of a watch past 30 seconds, and four engagement probabilities. Re-ranking needs one ordered list, so the three predictions must become one number per candidate. This module follows that step at serving time. First it shows the blend formula, and the one term that is easy to get backwards. Then it explains why each head is calibrated before the blend. After that it shows where the blend weights come from, and how a quarterly A/B test keeps them current. Last, it shows how the ranker spends its 100ms budget.

**Builds on:** the three signals and the A/B test tiers (See 1.2), and why loss weights are not blend weights (See 2.3).

### 5.5.1 Score compositing

**The question.** At serving time, the ranking model gives three predictions for each of the 100 candidates. How do the three predictions become one score per candidate, and then one order?

> EXAMPLE: One candidate, as the ranking model scores it at serving.
>
> | Head | What it predicts | Output |
> |---|---|---|
> | Click head | P(click): the chance that the user clicks | 0.7 |
> | Watch head | P(watch>30s): the chance that the impression leads to a watch past 30 seconds | 0.6 |
> | Engagement head | the chance of each of four classes: none, like, share, rewatch | [0.6, 0.2, 0.15, 0.05] |
>
> The four engagement probabilities sum to 1. P(none) = 0.6 is the chance of no engagement at all.

Five steps turn these outputs into an order.

1. **The ranking model** runs one forward pass over all 100 candidates together. Each candidate enters as 300 numbers. The shared layers turn each candidate into 428 numbers (See 5.3.7).
2. **The three heads** each read those 428 numbers. They output raw scores, called logits: one for click, one for watch, and four for engagement (See 5.4.2).
3. **The activations** turn the logits into probabilities. A sigmoid turns the click logit into p_ctr and the watch logit into p_watch. A softmax turns the four engagement logits into four probabilities that sum to 1.
4. **The blend** computes one score per candidate with the serving blend weights 0.5 / 0.3 / 0.2. The engagement term uses 1 - P(none), which is the chance of any engagement.
5. **The ranker** sorts the 100 candidates by score and forwards the top 50 to re-ranking (See 1.3.2).

```
p_ctr   = sigmoid(ctr_logit)
p_watch = sigmoid(watch_logit)
p_eng   = softmax(eng_logits)                     # over [none, like, share, rewatch]

score   = 0.5 x p_ctr + 0.3 x p_watch + 0.2 x (1 - p_eng[none])
```

For the example candidate, `score = 0.5 x 0.7 + 0.3 x 0.6 + 0.2 x (1 - 0.6) = 0.35 + 0.18 + 0.08 = 0.61`. The table follows the shapes for the whole request.

| Step | Input | Output |
|---|---|---|
| Features for one request | 100 candidates | a 100 x 300 table |
| Shared layers (cross path and deep path) | a 100 x 300 table | a 100 x 428 table |
| Click head, watch head | 428 numbers per candidate | 1 logit each per candidate |
| Engagement head | 428 numbers per candidate | 4 logits per candidate |
| Sigmoid, sigmoid, softmax | 1 + 1 + 4 logits per candidate | 1 + 1 + 4 probabilities per candidate |
| Engagement reduced to 1 - P(none) | 4 probabilities per candidate | 1 number per candidate |
| Blend | 3 numbers per candidate | 1 score per candidate, 100 scores |
| Sort and cut | 100 scores | the top 50 candidates, in order |

The figure follows one candidate from the shared numbers to its score.

<figure class="viz" id="viz-5-5-1-composite">
<svg viewBox="0 0 720 312" role="img" aria-label="Flow for one candidate: 428 shared numbers feed three heads, sigmoid and softmax turn the logits into probabilities, a calibrator per head comes next, and the blend gives 0.35 plus 0.18 plus 0.08 equals 0.61, then the ranker sorts all 100 scores and keeps the top 50">
<defs><marker id="arr-5-5-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="464" y="16" font-size="13" fill="var(--mute)" text-anchor="middle">calibrator per head (5.5.2)</text>
<rect x="452" y="24" width="24" height="262" fill="none" stroke="var(--mute)" stroke-dasharray="4 4"/>
<rect x="8" y="125" width="104" height="60" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="60" y="150" font-size="13" fill="var(--ink)" text-anchor="middle">428 shared</text>
<text x="60" y="168" font-size="13" fill="var(--ink)" text-anchor="middle">numbers</text>
<rect x="134" y="35" width="122" height="50" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="195" y="56" font-size="13" fill="var(--ink)" text-anchor="middle">click head</text>
<text x="195" y="74" font-size="13" fill="var(--mute)" text-anchor="middle">428 -> 1 logit</text>
<line x1="112" y1="155" x2="132" y2="60" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<line x1="256" y1="60" x2="268" y2="60" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<line x1="444" y1="60" x2="486" y2="60" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<rect x="134" y="130" width="122" height="50" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="195" y="151" font-size="13" fill="var(--ink)" text-anchor="middle">watch head</text>
<text x="195" y="169" font-size="13" fill="var(--mute)" text-anchor="middle">428 -> 1 logit</text>
<line x1="112" y1="155" x2="132" y2="155" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<line x1="256" y1="155" x2="268" y2="155" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<line x1="444" y1="155" x2="486" y2="155" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<rect x="134" y="225" width="122" height="50" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="195" y="246" font-size="13" fill="var(--ink)" text-anchor="middle">engagement head</text>
<text x="195" y="264" font-size="13" fill="var(--mute)" text-anchor="middle">428 -> 4 logits</text>
<line x1="112" y1="155" x2="132" y2="250" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<line x1="256" y1="250" x2="268" y2="250" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<line x1="444" y1="250" x2="486" y2="250" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<rect x="270" y="35" width="174" height="50" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="357" y="56" font-size="13" fill="var(--mute)" text-anchor="middle">sigmoid</text>
<text x="357" y="74" font-size="13" fill="var(--ink)" text-anchor="middle">P(click) = 0.7</text>
<rect x="270" y="130" width="174" height="50" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="357" y="151" font-size="13" fill="var(--mute)" text-anchor="middle">sigmoid</text>
<text x="357" y="169" font-size="13" fill="var(--ink)" text-anchor="middle">P(watch&gt;30s) = 0.6</text>
<rect x="270" y="218" width="174" height="64" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="357" y="237" font-size="13" fill="var(--mute)" text-anchor="middle">softmax over 4 classes</text>
<text x="357" y="255" font-size="13" fill="var(--ink)" text-anchor="middle">none 0.6, like 0.2,</text>
<text x="357" y="273" font-size="13" fill="var(--ink)" text-anchor="middle">share 0.15, rewatch 0.05</text>
<text x="492" y="65" font-size="13" fill="var(--ink)">0.5 x 0.7 = 0.35</text>
<text x="492" y="160" font-size="13" fill="var(--ink)">0.3 x 0.6 = 0.18</text>
<text x="492" y="246" font-size="13" fill="var(--c2)" font-weight="700">1 - 0.6 = 0.4</text>
<text x="492" y="264" font-size="13" fill="var(--ink)">0.2 x 0.4 = 0.08</text>
<line x1="608" y1="62" x2="624" y2="138" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<line x1="608" y1="155" x2="624" y2="155" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<line x1="608" y1="252" x2="624" y2="172" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<rect x="626" y="125" width="86" height="60" rx="6" fill="var(--panel)" stroke="var(--c2)" stroke-width="2"/>
<text x="669" y="149" font-size="13" fill="var(--mute)" text-anchor="middle">score</text>
<text x="669" y="172" font-size="15" fill="var(--ink)" text-anchor="middle" font-weight="700">0.61</text>
<line x1="669" y1="185" x2="669" y2="199" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-5-1)"/>
<text x="669" y="216" font-size="13" fill="var(--ink)" text-anchor="middle">sort all 100</text>
<text x="669" y="234" font-size="13" fill="var(--ink)" text-anchor="middle">keep top 50</text>
<text x="669" y="252" font-size="13" fill="var(--ink)" text-anchor="middle">-&gt; re-ranking</text>
<text x="8" y="304" font-size="13" fill="var(--mute)">One candidate is shown. The model computes this for all 100 candidates in one pass.</text>
</svg>
<figcaption>One candidate through the serving step. The magenta term is the one that is easy to get wrong: engagement enters as 1 - P(none). The dashed band marks where each head's calibrator runs, before the blend.</figcaption>
</figure>

**The rule.** Each head outputs its own probability. One weighted sum at serving joins the three into one score, and the ranker sorts on that score alone. The engagement head enters as 1 - P(none), the chance of any engagement.

**Why 1 - P(none) and not the largest entry.** The engagement head outputs four numbers, and the blend needs one. The largest entry looks like a natural choice. But most impressions get no engagement, so the largest entry is usually P(none). Two candidates show the effect. They are equal on click and watch, and they differ only in engagement.

| Candidate | Engagement output | Score with 1 - P(none) | Score with the largest entry |
|---|---|---|---|
| V1 | [0.6, 0.2, 0.15, 0.05] | 0.35 + 0.18 + 0.2 x 0.4 = 0.61 | 0.35 + 0.18 + 0.2 x 0.6 = 0.65 |
| V2 | [0.9, 0.05, 0.03, 0.02] | 0.35 + 0.18 + 0.2 x 0.1 = 0.55 | 0.35 + 0.18 + 0.2 x 0.9 = 0.71 |

Both have P(click) 0.7 and P(watch>30s) 0.6. V2 is 90% likely to get no engagement at all. The correct score puts V1 first, 0.61 against 0.55. The largest-entry score puts V2 first, 0.71 against 0.65. So the wrong reading gives the highest score to the video that is least likely to be liked, shared or rewatched.

**Why blend at serving.** The model predicts each signal with its own head, and the blend runs only at serving. The alternative would fold one fixed blend into the training loss. Blending at serving has two benefits. First, a blend weight can change without a retrain, because it is a config value. Second, different user segments can get different blends, and each blend can be tested.

**Two sets of weights.** The blend weights are the ranker's second set of weights. The first set is the loss weights, 2.0 / 3.3 / 50.0, which act in training (See 5.2.3). Loss weights decide what the model learns, so changing one needs a retrain. Blend weights decide how the trained outputs combine into one score, so changing one is a config change. The two sets have different values because they do different jobs (See 5.5.3).

**What goes wrong.**

- Scoring on the largest engagement entry turns the engagement term upside down. V2 above scores 0.71, and it is the video least likely to get any engagement.
- Reusing 0.5 / 0.3 / 0.2 as loss weights gives the rare engagement head the smallest weight, 0.2 against 0.5 for click. The rare head needs the largest weight, so its loss weight is 50.0 (See 5.2.3).
- Blending raw head outputs adds numbers that are on different scales. 5.5.2 shows what that does to the order.

> FIXED: An earlier answer in this knowledge base wrote the engagement term as "0.2 x max(P(engagement))". For the example candidate that term is 0.2 x 0.6 = 0.12, and 0.6 is P(none). The term is now 0.2 x (1 - P(none)) = 0.08.

> KEY: score = 0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x (1 - P(none)). The ranker sorts the 100 candidates on this one number and forwards the top 50.

**Same pattern elsewhere.** An online store's ranker can keep one head each for click, add-to-cart and purchase, and blend them at serving (See 2.3.1). A system with a hundred heads uses the same step, with only 5 to 10 primary heads in the serving score. The other heads exist to help train the shared layers (See 2.3.6). In general, a model with one head per event needs one more step at serving. A weighted sum turns the heads into one number to sort on.

#### Check yourself

1. Walk through the serving step for one candidate with P(click) 0.5, P(watch>30s) 0.4 and engagement output [0.7, 0.15, 0.1, 0.05]. What is its score, and what happens to it next?
2. A news app scores articles with 0.6 x P(click) + 0.4 x P(any reaction). Its reaction head is a softmax over [none, comment, share]. Articles A and B both have P(click) 0.5. A's reaction output is [0.7, 0.2, 0.1], and B's is [0.95, 0.03, 0.02]. Score both articles the correct way and with the largest entry. Which article does each method put first?
3. A product manager wants engagement to count more for one month. Does the model need a retrain? Say what changes and what stays the same.

<details><summary>Answers</summary>

1. The click term is 0.5 x 0.5 = 0.25. The watch term is 0.3 x 0.4 = 0.12. The engagement term uses 1 - 0.7 = 0.3, so it is 0.2 x 0.3 = 0.06. The score is 0.25 + 0.12 + 0.06 = 0.43. The ranker then sorts all 100 candidates by score. If 0.43 is among the top 50 scores, the candidate goes to re-ranking.
2. The correct way uses 1 - P(none). A scores 0.6 x 0.5 + 0.4 x 0.3 = 0.30 + 0.12 = 0.42, and B scores 0.30 + 0.4 x 0.05 = 0.32. So A is first. With the largest entry, A scores 0.30 + 0.4 x 0.7 = 0.58, and B scores 0.30 + 0.4 x 0.95 = 0.68. So B is first, although B is 95% likely to get no reaction.
3. No retrain is needed. The engagement weight is a blend weight, so it is a config change. For example, the blend could move to 0.4 / 0.3 / 0.3. The trained model and its loss weights 2.0 / 3.3 / 50.0 stay the same. The new blend still goes through an A/B test before it ships (See 5.5.4).

</details>

*Source: core 4.5 (Multi-Task Heads; Scoring at Serving Time); core 4.7 (Serving: Predictions to Rankings); core 4.3 (A/B Test Structure); qa Q72; review R01 #8, R02 #16.*

### 5.5.2 Calibration before the blend

**The question.** The blend adds the head outputs as numbers. Why must each head's outputs be corrected to real probabilities before the blend?

The blend reads each output as a value. So a head whose outputs run too high counts for more than its weight says.

> EXAMPLE: Two videos with their true probabilities, scored with the blend weights 0.5 / 0.3 / 0.2.
>
> | Video | P(click) | P(watch>30s) | P(any engagement) | Score |
> |---|---|---|---|---|
> | X | 0.20 | 0.10 | 0.01 | 0.100 + 0.030 + 0.002 = 0.132 |
> | Y | 0.17 | 0.16 | 0.05 | 0.085 + 0.048 + 0.010 = 0.143 |
>
> X gets more clicks, but half of its clicks end before 30 seconds. Y gets slightly fewer clicks, and almost every click becomes a long watch. With true probabilities, Y ranks first.

Four steps show how an inflated head changes this order.

1. **Training** used negative downsampling: it kept only a share of the non-clicked rows. So the training set is about 50% clicks, while real traffic clicks about 8.5% of the time (See 3.1.2).
2. **The click head** learned the training-set rate, so its outputs run too high. For an average video it outputs 0.50, and the true click chance is 0.085.
3. **The blend** multiplies each output by its weight and adds. It cannot tell an inflated 0.50 from a real 0.50.
4. **So the inflated head counts more.** If the click outputs are 3 times too high, the click term is 3 times too large. That has the same effect as a click weight of 1.5 instead of 0.5.

With click outputs 3 times too high, X scores 0.300 + 0.030 + 0.002 = 0.332. Y scores 0.255 + 0.048 + 0.010 = 0.313. So X now ranks first, although nothing about the two videos changed. The slider shows the inflation step by step.

<figure class="viz" id="viz-5-5-2-inflate">
<div class="ctl"><label for="s552">Click outputs multiplied by</label><input type="range" id="s552" min="0" max="7" step="1" value="0"><output id="o552"></output></div>
<svg viewBox="0 0 720 220" role="img" aria-label="Blend scores of videos X and Y as stacked bars, while the click outputs are multiplied by a factor from 1 to 3 and the blend weights stay 0.5, 0.3 and 0.2"></svg>
<figcaption>The blend weights stay 0.5 / 0.3 / 0.2 at every position. Magenta is the click term, blue the watch term and green the engagement term. Only the click outputs grow.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-5-5-2-inflate'),svg=f.querySelector('svg'),r=f.querySelector('#s552'),o=f.querySelector('#o552');
const F=[1,1.2,1.4,1.6,1.8,2,2.4,3],V=[{n:'Video X',c:0.20,w:0.10,e:0.01},{n:'Video Y',c:0.17,w:0.16,e:0.05}];
const S=1400,X0=110,col=['var(--c2)','var(--c1)','var(--c4)'],fmt=v=>v.toFixed(3);
const draw=()=>{const k=+r.value,m=F[k];
const s=V.map(v=>[0.5*v.c*m,0.3*v.w,0.2*v.e]),t=s.map(a=>a[0]+a[1]+a[2]),win=t[0]>t[1]?0:1;
o.textContent=k===0?'x 1 (true values)':'x '+m;
const l1=k===0?'Click outputs are true probabilities, so the click weight acts as its set value, 0.5.':`Click outputs x ${m}: the click weight acts like ${(0.5*m).toFixed(1)} instead of 0.5.`;
let h=`<text x="8" y="22" font-size="14" fill="var(--ink)">${l1}</text>`;
h+=`<text x="8" y="44" font-size="14" fill="var(--ink)">${V[win].n} ranks first: ${fmt(t[win])} against ${fmt(t[1-win])}.</text>`;
V.forEach((v,i)=>{const y=66+i*50;let x=X0;const b=i===win?' font-weight="700"':'';
h+=`<text x="8" y="${y+19}" font-size="14" fill="var(--ink)"${b}>${v.n}</text>`;
s[i].forEach((a,j)=>{const w=a*S;h+=`<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="28" fill="${col[j]}" fill-opacity="0.6"/>`;x+=w});
h+=`<text x="${(x+8).toFixed(1)}" y="${y+19}" font-size="14" fill="var(--ink)"${b}>${fmt(t[i])}${i===win?' (first)':''}</text>`});
const lg=[['click term',110],['watch term',250],['engagement term',390]];
lg.forEach(([n,x],j)=>{h+=`<rect x="${x}" y="180" width="14" height="12" fill="${col[j]}" fill-opacity="0.6"/><text x="${x+20}" y="191" font-size="13" fill="var(--ink)">${n}</text>`});
h+=`<text x="8" y="214" font-size="13" fill="var(--mute)">X: click 0.20, watch 0.10, engagement 0.01. Y: click 0.17, watch 0.16, engagement 0.05.</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

Move the slider from x 1 to x 3. Y stays first up to x 1.6, and X is first from x 1.8 on. The two scores are equal near x 1.73. The weights never change, so the order flips only because the click values grew.

**The fix: a calibration step.** Calibration is a separate step that sits between each head and the blend. It maps each raw output to the rate actually observed for that output. The mapping is built offline, on held-out impressions. These are impressions the model did not train on, kept at the real click rate. The table shows the idea for the click head, with 1,000 held-out impressions at each output.

| The click head says | Held-out impressions with that output | Actually clicked | Calibrated value |
|---|---|---|---|
| 0.20 | 1,000 | 23 | 0.023 |
| 0.50 | 1,000 | 85 | 0.085 |
| 0.80 | 1,000 | 271 | 0.271 |

At serving, the click head outputs 0.50. The calibration step turns it into 0.085, and the blend uses 0.085. The model's weights do not change. A higher raw output still gives a higher calibrated value, so the head keeps its own order. With a strictly increasing mapping like this one, AUC and every other rank metric stay the same. Only the values become real rates (See 7.5.1). For a head distorted only by downsampling, a formula gives these numbers. Section 7 shows how the mapping is fitted (See 7.5.3).

Four rules place calibration in the serving path.

1. **One calibrator per head.** The heads are distorted for different reasons. The click head is distorted by negative downsampling. Any head trained with pos_weight is distorted by that weight (See 5.4.3). One shared mapping cannot undo two different distortions.
2. **After each head, before the blend.** The blend is the first step that uses the outputs as values. So the values must be correct before it runs.
3. **Refit at every retrain, and version the calibrator with the model.** A new model produces new raw outputs, so the old mapping no longer matches them.
4. **Monitor each head daily.** Compare the head's mean predicted probability with the observed rate. AUC, nDCG and the other rank metrics read only the order, so none of them shows a calibration regression.

**The rule.** The blend treats every head output as a probability. So each head that feeds the blend needs its own calibration step, and that step runs before the blend.

**What goes wrong.**

- Without calibration, the click head says 0.50 for an average video whose real click chance is 0.085. The click term then counts for more than its weight of 0.5 says. In the example, a 3x inflation acts like a click weight of 1.5, and it puts X above Y.
- No rank metric warns about it. Multiply every score by 3 and add 0.2, and recall, nDCG and AUC do not change (See 7.5.1).
- A calibrator kept from the previous model maps new raw outputs with an old table. The values become wrong, and again no rank metric shows it.

> WEAK: These two are easy to confuse: calibration and choosing the blend weights. Calibration corrects each head's probabilities to observed rates, and it produces no weights. The blend weights are chosen separately, from business value, and then picked by A/B test (See 5.5.3). The test question: does this step change a probability, or a weight? Calibration changes probabilities only.

> FIXED: An earlier version of this example used video Y with P(click) 0.10 and P(watch>30s) 0.30. That pair cannot occur. A watch past 30 seconds requires a click, so P(watch>30s) can never be above P(click) (See 3.1.2). This page uses Y = 0.17 / 0.16 / 0.05 instead. The lesson is the same. Y ranks first with true values, 0.143 against 0.132. X ranks first with clicks inflated 3x, 0.332 against 0.313.

**Same pattern elsewhere.** A fraud model trained with pos_weight 20 blocks a transaction when its score is above 0.90. pos_weight 20 multiplies the model's fraud odds by 20. So a transaction with a real fraud chance of 31% scores about 0.90, and many legitimate transactions get blocked. A threshold reads the score as a value, like the blend does, so the head must be calibrated first. A retrieval design that fuses the scores of several sources meets the same problem. This system merges its sources by quota instead (See 4.6.3). A weighted sum means something only when its terms share one scale (See 4.6.3). In general, any step that uses a score as a number needs calibrated scores. A step that uses only the order does not.

#### Check yourself

1. Walk through why a click head trained on downsampled data changes the order of X and Y in the blend. Name the component that fixes it, and say what that component changes and what it leaves alone.
2. A fraud model trained with pos_weight 20 blocks every transaction that scores above 0.90. A transaction with a real fraud chance of 31% arrives. What happens, and what is the fix?
3. A retrain ships on Monday, and the team keeps last week's calibrator to save a step. AUC is unchanged. What can be wrong, and which check finds it?

<details><summary>Answers</summary>

1. Downsampling made the training set about 50% clicks, against 8.5% in real traffic. So the click head's outputs run too high: 0.50 for an average video whose true chance is 0.085. The blend multiplies each output by its weight, and it cannot tell an inflated value from a real one. With click outputs 3x too high, X scores 0.332 and Y scores 0.313, so X is first. With true values, Y is first, 0.143 against 0.132. The fix is a calibration step after the click head. It maps each raw output to the observed rate, so it changes the values. It leaves the model's weights, the blend weights and the head's own order unchanged.
2. pos_weight 20 multiplies the fraud odds by 20. The real odds are 0.31 / 0.69 = 0.45, and 0.45 x 20 = 9.0. Odds of 9.0 are a score of 9.0 / 10.0 = 0.90. So the transaction is blocked, although it is probably legitimate. The fix is to calibrate the head first. One way divides the odds by 20, and another fits a mapping on held-out data. The threshold then reads a real probability.
3. The calibrator was fitted to the old model's raw outputs. The new model gives different raw outputs for the same videos, so the old mapping can turn them into wrong values. AUC reads only the order, and calibration keeps the order, so AUC cannot show the problem. The daily per-head check finds it: the head's mean predicted probability against the observed rate. The rule is to refit the calibrator at every retrain and version it with the model.

</details>

*Source: core 4.5 (Choosing the Blend Weights); core 6.1 (What These Metrics Do Not Measure: Calibration; How to calibrate a head); core 2.1 (Note on the label rates); core 4.7 (pos_weight: what it costs); review R01 #9, R02 #19, R02 #20; weakness 04 (Calibration vs blend weights).*

### 5.5.3 Choosing the blend weights

**The question.** Where do the blend weights 0.5 / 0.3 / 0.2 come from?

Nothing computes them, and calibration does not produce them either. People choose a starting point from what each event is worth to the business. Then an A/B test picks the final values.

> EXAMPLE: The team decides that a 30-second watch is worth 3 clicks and that an engagement is worth 10 clicks. That gives a starting blend in click units:
>
> `score = 1 x P(click) + 3 x P(watch>30s) + 10 x P(any engagement)`

The method has four steps.

1. **The team writes each event's value in units of one event.** Here the unit is one click. A click is worth 1, a 30-second watch 3, and an engagement 10. Only the ratios matter. Dividing all three by their sum, 14, gives about 0.07 / 0.21 / 0.71. Every candidate keeps its place in the order.
2. **With calibrated outputs, the score is an expected value.** Each term is a probability times a value. So the sum is the expected value of showing the video, counted in clicks. With an inflated P(click), this reading fails: the weight of 1 on clicks acts like a larger weight (See 5.5.2).
3. **An A/B test picks the final values.** The arms try weights around the starting point, for example 1 / 3 / 10, 1 / 4 / 10 and 1 / 3 / 7. Every arm serves the same trained model, so nothing is retrained (See 5.5.4).
4. **After any recalibration, the team tunes the weights again.** Weights tuned on inflated outputs were partly offsetting the inflation. Once the outputs are corrected, those weights no longer fit. So the team starts again from step 1.

The two videos of 5.5.2, with calibrated outputs, show steps 1 and 2.

| Video | Calibrated outputs (click / watch / engagement) | Score with 1 / 3 / 10 | The same weights divided by 14 |
|---|---|---|---|
| X | 0.20 / 0.10 / 0.01 | 0.20 + 0.30 + 0.10 = 0.60 | 0.0429 |
| Y | 0.17 / 0.16 / 0.05 | 0.17 + 0.48 + 0.50 = 1.15 | 0.0821 |

Showing Y is worth 1.15 clicks per impression, and showing X is worth 0.60. Dividing every weight by 14 shrinks both scores by the same factor, so Y stays first. The production blend 0.5 / 0.3 / 0.2 also puts Y first, 0.143 against 0.132.

> NOTE: 1 / 3 / 10 illustrates step 1 only. The blend in production is 0.5 / 0.3 / 0.2, and the quarterly A/B test keeps it current (See 5.5.4). Read as values per event, the production weights value one click at 2.5 engagements, the reverse of the order in the example. The A/B tests picked them by their effect on user metrics, and no value estimate behind them is recorded.

**Calibration and re-tuning are two separate changes.** The current weights were tuned against the outputs the heads had then. If those outputs were inflated, the weights were partly compensating for it. So the team first ships the calibration. Then it runs a new A/B test of the weights on the calibrated outputs. This order is a rule: do not calibrate and re-tune the blend weights in the same change.

The two sets of weights in the ranker compare as follows.

| | Loss weights | Blend weights |
|---|---|---|
| Values here | 2.0 / 3.3 / 50.0 | 0.5 / 0.3 / 0.2 |
| Decide | what the model learns | how the head outputs combine into one score |
| Set by | class balance, then retuned from the loss behaviour | business value, then picked by A/B test |
| Changing one | needs a retrain | is a config change |
| Needs first | nothing | calibrated head outputs |

The last row sets the order of work. The loss weights act inside training, so nothing must come before them. The blend weights act on the outputs as values, so the outputs must be calibrated first.

**The rule.** Blend weights are values per event. People choose them, and an A/B test picks the final numbers. Write the value of each event in one unit. Use those values as starting weights on calibrated outputs. Then let the A/B test decide.

**What goes wrong.**

- Expecting calibration to output the weights. It outputs corrected probabilities only, so no weights appear.
- Using value weights on uncalibrated outputs. The score stops being an expected value. With X's click output inflated 3x, X's score reads 0.60 + 0.30 + 0.10 = 1.00 instead of 0.60.
- Keeping the old weights after a recalibration. They were tuned against the inflation, so they no longer fit.

> KEY: Nothing computes the blend weights. People choose a starting point from the value of each event. Then an A/B test on one trained model picks the final values.

**Same pattern elsewhere.** An e-commerce ranker with click, add-to-cart and purchase heads starts the same way. It writes each event's value in one unit, for example dollars of margin. A purchase is worth its margin. An add-to-cart is worth its chance of becoming a purchase times that margin. A click is worth a small amount. These values become the starting weights on calibrated probabilities, and an A/B test tunes around them. In general, blend weights turn each predicted event into one unit of value, so the blended score is an expected value.

#### Check yourself

1. Walk through why `1 x P(click) + 3 x P(watch>30s) + 10 x P(any engagement)` is an expected value only when the heads are calibrated. Use video X, first with its true outputs and then with its click output inflated 3x.
2. An online store ranks products with click, add-to-cart and purchase heads. How should it set the starting blend weights, and what comes next?
3. A team recalibrates the click head on Monday. It keeps the blend weights 0.5 / 0.3 / 0.2, because nothing about the business changed. What is wrong with that, and what should come next?

<details><summary>Answers</summary>

1. An expected value is the sum of probability x value over the events. With true outputs, X scores 1 x 0.20 + 3 x 0.10 + 10 x 0.01 = 0.60 clicks of value per impression. If the click head says 0.60 instead of 0.20, the score reads 0.60 + 0.30 + 0.10 = 1.00. The click term is then 3 times its real expected value, so the weight of 1 acts like 3. Only real probabilities make the sum an expected value.
2. The store writes each event's value in one unit, such as dollars of margin. A purchase is worth its margin, an add-to-cart its chance of becoming a purchase times that margin, and a click a small amount. It calibrates each head and uses the values as starting weights. Then it A/B tests weights around that start, with one trained model and no retraining.
3. The weights 0.5 / 0.3 / 0.2 were picked by A/B tests on the old click outputs. Those outputs were inflated, so the weights were partly offsetting the inflation. After the recalibration the click values are smaller, and the old weights no longer give the balance the test chose. The next step is a new A/B test of the blend weights on the calibrated outputs. It runs as its own change, after the calibration ships.

</details>

*Source: core 4.5 (Choosing the Blend Weights; Multi-Task Heads); core 7.1 (Multi-Task Learning: Why Equal Weights Fail); review R01 #8, R02 #19; weakness 04 (Calibration vs blend weights).*

### 5.5.4 Tuning blend weights by A/B test

**The question.** How are blend weights compared in production, and how are they kept current?

A quarterly A/B test serves one trained model with several blend configs. It runs two whole weeks. Then it ships the arm whose primary metric improves without harm to a guardrail.

> EXAMPLE: The quarterly blend test. Every arm serves the same trained ranking model, and only the blend config differs.
>
> | Arm | Click / watch / engagement weights | Hypothesis | Traffic |
> |---|---|---|---|
> | Control | 0.5 / 0.3 / 0.2 | the current blend | about 25% |
> | A | 0.4 / 0.4 / 0.2 | more watch time | about 25% |
> | B | 0.6 / 0.2 / 0.2 | more clicks | about 25% |
> | C | 0.4 / 0.3 / 0.3 | more engagement | about 25% |

The test runs in five steps.

1. **The team chooses the arms.** Each arm states one hypothesis, as in the table.
2. **The serving system sends each user to one arm.** All four arms call the same model, so nothing is retrained. Only the blend weights in the config differ.
3. **The test runs two whole weeks.** The reasons are below.
4. **The analysis reads three tiers of metrics.** Primary metrics decide. Guardrails and business metrics block.
5. **The team decides by fixed rules,** and repeats the test next quarter.

**Why the blend and not the loss weights.** A loss weight acts in training. So an arm with different loss weights needs its own trained model, and its own calibration. A blend weight is a config value on one model, so one model serves all four arms. This cost difference is the reason loss weights are set from class balance and the quarterly test tunes the blend.

**Why two weeks.** The sample size does not set the duration. At 10M DAU (daily active users) and 25% per arm, each arm gets 2.5M users a day. The minimum detectable effect (MDE) is the smallest true change that the test detects 80% of the time, at p < 0.05. After one day, the watch-time MDE is already about 0.64%. A 2.5% MDE needs about 165,000 users per arm, and they arrive in about 95 minutes (See 7.8.3). So three other reasons set the two weeks (See 7.8.4):

- **Novelty.** Users react to any change at first, and the reaction fades over about 5 days.
- **Weekday mix.** Weekdays and weekends behave differently, so the test covers whole weeks.
- **D7 retention.** This is the share of users who are still active 7 days later. It needs 7 days to exist.

**The metric tiers.**

| Tier | Metrics | Role |
|---|---|---|
| Primary | CTR, watch time, engagement rate | what the change targets, and what can move within the test |
| Guardrail | DAU, session length, D7 retention, churn | what the change does not target but must not damage; checked for harm only |
| Business | revenue, creator satisfaction | the goals left over, after DAU and retention became guardrails (See 1.2.2); must not drop |

DAU is a guardrail for a ranking change, for three reasons. First, it catches damage the primary metrics miss: watch time per user can rise while fewer users come back. Second, one ranking change rarely moves DAU measurably in two weeks, because most users return out of habit. As a primary metric, almost every test would read "no effect". Third, DAU moves slowly, like D7 retention. The tier belongs to the experiment, not to the metric. For a change meant to bring users back, DAU or retention is the primary metric.

**The decision rules.** An arm ships only when four conditions hold.

- A primary metric improves.
- The guardrails are stable or up.
- The result is significant at p < 0.05.
- The business metrics are stable or up.

The p-value is the chance of seeing a difference this large if the change had no effect. Significant at p < 0.05 means that chance is below 5%. An arm does not ship if a primary metric improves while a guardrail gets worse, or if the trade-off is unclear. A large gain on the rare engagement signal that comes with a guardrail loss is investigated further.

**Primary up, business metric down.** For example, watch time rises but revenue falls. The arm does not ship automatically. Check three things in order:

1. **Is the drop significant** at p < 0.05? A small move without significance is noise.
2. **Did the test run its full two weeks,** past the novelty response?
3. **Which segment drops:** new or returning users, large or small creators?

If the drop is real, the arm does not ship. The primary metric is a proxy, and the business metric is closer to the goal. So the team changes the blend weights and tests again.

| Metric | Control | A | B | C |
|---|---|---|---|---|
| CTR | 8.5% | 8.2% (-3.5%) | 8.9% (+4.7%) | 8.1% (-4.7%) |
| Watch time | 195s | 210s (+7.7%) | 185s (-5.1%) | 192s (-1.5%) |
| Engagement | 3.2% | 3.1% (-3.1%) | 3.0% (-6.3%) | 3.8% (+18.8%) |
| DAU | 10M | 10M (0%) | 10M (0%) | 9.95M (-0.5%) |
| D7 retention | 65% | 65.2% | 64.8% | 65.5% |

> NOTE: Watch time is average seconds per session. DAU is each arm scaled to the whole platform, so every arm reads about 10M, while each arm really gets 2.5M users a day. The clickbait example of 5.1.2 also uses 195 s, but as watch time per click, so do not compare numbers across the two. The table has no business rows, so A's verdict below assumes that revenue and creator satisfaction did not fall.

<figure class="viz" id="viz-5-5-4-results">
<svg viewBox="0 0 720 240" role="img" aria-label="Three panels for treatments A, B and C, each with bars for the change in CTR, watch time, engagement and DAU against control, the D7 retention change in percentage points, and the decision">
<text x="8" y="78" font-size="14" fill="var(--ink)">CTR</text>
<text x="8" y="106" font-size="14" fill="var(--ink)">watch time</text>
<text x="8" y="134" font-size="14" fill="var(--ink)">engagement</text>
<text x="8" y="162" font-size="14" fill="var(--ink)">DAU</text>
<text x="8" y="196" font-size="14" fill="var(--ink)">D7 retention</text>
<text x="8" y="228" font-size="14" fill="var(--ink)">decision</text>
<text x="210" y="22" font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700">A: 0.4 / 0.4 / 0.2</text>
<text x="210" y="42" font-size="13" fill="var(--mute)" text-anchor="middle">aim: more watch time</text>
<line x1="184" y1="58" x2="184" y2="172" stroke="var(--mute)"/>
<rect x="167.2" y="66" width="16.8" height="16" fill="var(--c1)" fill-opacity="0.6"/>
<text x="188" y="78" font-size="13" fill="var(--ink)">-3.5%</text>
<rect x="184" y="94" width="37.0" height="16" fill="var(--c2)" fill-opacity="0.6"/>
<text x="225" y="106" font-size="13" fill="var(--ink)" font-weight="700">+7.7%</text>
<rect x="169.1" y="122" width="14.9" height="16" fill="var(--c1)" fill-opacity="0.6"/>
<text x="188" y="134" font-size="13" fill="var(--ink)">-3.1%</text>
<text x="188" y="162" font-size="13" fill="var(--ink)">0%</text>
<text x="210" y="196" font-size="13" fill="var(--ink)" text-anchor="middle">+0.2 pp</text>
<text x="210" y="228" font-size="13" fill="var(--c4)" text-anchor="middle" font-weight="700">ship</text>
<text x="400" y="22" font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700">B: 0.6 / 0.2 / 0.2</text>
<text x="400" y="42" font-size="13" fill="var(--mute)" text-anchor="middle">aim: more clicks</text>
<line x1="374" y1="58" x2="374" y2="172" stroke="var(--mute)"/>
<rect x="374" y="66" width="22.6" height="16" fill="var(--c1)" fill-opacity="0.6"/>
<text x="400.6" y="78" font-size="13" fill="var(--ink)">+4.7%</text>
<rect x="349.5" y="94" width="24.5" height="16" fill="var(--c2)" fill-opacity="0.6"/>
<text x="378" y="106" font-size="13" fill="var(--ink)" font-weight="700">-5.1%</text>
<rect x="343.8" y="122" width="30.2" height="16" fill="var(--c2)" fill-opacity="0.6"/>
<text x="378" y="134" font-size="13" fill="var(--ink)" font-weight="700">-6.3%</text>
<text x="378" y="162" font-size="13" fill="var(--ink)">0%</text>
<text x="400" y="196" font-size="13" fill="var(--ink)" text-anchor="middle">-0.2 pp</text>
<text x="400" y="228" font-size="13" fill="var(--c3)" text-anchor="middle" font-weight="700">reject: clickbait</text>
<text x="590" y="22" font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700">C: 0.4 / 0.3 / 0.3</text>
<text x="590" y="42" font-size="13" fill="var(--mute)" text-anchor="middle">aim: more engagement</text>
<line x1="564" y1="58" x2="564" y2="172" stroke="var(--mute)"/>
<rect x="541.4" y="66" width="22.6" height="16" fill="var(--c1)" fill-opacity="0.6"/>
<text x="568" y="78" font-size="13" fill="var(--ink)">-4.7%</text>
<rect x="556.8" y="94" width="7.2" height="16" fill="var(--c1)" fill-opacity="0.6"/>
<text x="568" y="106" font-size="13" fill="var(--ink)">-1.5%</text>
<rect x="564" y="122" width="90.2" height="16" fill="var(--c2)" fill-opacity="0.6"/>
<text x="658.2" y="134" font-size="13" fill="var(--ink)" font-weight="700">+18.8%</text>
<rect x="561.6" y="150" width="2.4" height="16" fill="var(--c2)" fill-opacity="0.6"/>
<text x="568" y="162" font-size="13" fill="var(--ink)" font-weight="700">-0.5%</text>
<text x="590" y="196" font-size="13" fill="var(--ink)" text-anchor="middle">+0.5 pp</text>
<text x="590" y="228" font-size="13" fill="var(--c2)" text-anchor="middle" font-weight="700">investigate</text>
</svg>
<figcaption>Each bar is an arm's change against control, in percent. Magenta bars and bold labels mark the metrics that decided each arm. Retention is shown in percentage points (pp).</figcaption>
</figure>

The three treatments end differently.

- **A ships.** Watch time, its target, rose 7.7%. CTR fell 3.5%, and this trade is accepted because the system values watch time above clicks. DAU did not move. Retention rose 0.2pp (percentage points), which is within noise.
- **B is rejected.** CTR rose 4.7%, while watch time fell 5.1% and engagement fell 6.3%. So each click led to less watching. Watch time per click fell, which is the clickbait pattern (See 3.2.6). B's retention fell 0.2pp. That is the same size as A's rise, so both are treated as noise unless a significance test says otherwise. The case against B rests on watch time and engagement.
- **C is investigated.** Engagement, its target, rose 18.8%. But DAU fell 0.5%, which is a guardrail loss. Two weeks cannot show whether either change lasts. So C runs for 2 or more further weeks before a decision.

**Why every quarter.** Seasons, content trends and features change. So the weights that won one quarter go stale by the next, and the test runs again.

**The rule.** Tune the blend with one trained model and several blend configs. Run whole weeks, decide on the primary metrics, block on the guardrails, and repeat every quarter. Section 7 teaches the test design in full (See 7.8.2, 7.10.3).

**What goes wrong.**

- Testing loss weights this way. Each arm then needs its own trained model and its own calibration.
- Ending the test when the sample size is reached. 165,000 users per arm arrive in about 95 minutes, so the test would measure the novelty response instead of the effect.
- Shipping on a primary metric alone. B raised CTR by 4.7%, and it would have shipped a clickbait blend.
- Making DAU the primary metric of a ranking test. Almost every test would read "no effect".

> FIXED: An earlier answer in this knowledge base gave each arm its own trained model, with 0.5 / 0.3 / 0.2 as loss weights. It also let the required sample size set the duration. The test tunes serving blend weights on one model. At 10M DAU the sample size is reached within hours. The two weeks are for novelty, the weekday mix and D7 retention.

**Same pattern elsewhere.** A push-notification test uses the same tiers with the roles swapped. Its goal is to bring users back, so DAU or retention is the primary metric. Watch time per session becomes a guardrail, so that notifications do not pull in users who leave at once. In general, the goal of the experiment decides each metric's tier. The same metric can be primary in one test and a guardrail in another.

#### Check yourself

1. Walk through why the quarterly blend test still runs two weeks at 10M DAU. Give the users per arm per day, the time for 165,000 users to arrive, and the three reasons for the duration.
2. A team tests a new push-notification schedule. Which metric is primary, and which ones are guardrails? Compare with the blend test.
3. A ranking change shows watch time +3% (significant), revenue +2% and DAU -0.4% (significant). Does it ship?

<details><summary>Answers</summary>

1. With 4 arms at 25% each, every arm gets 10M x 0.25 = 2.5M users a day, about 104,000 an hour. So 165,000 users arrive in about 95 minutes, and one day gives a watch-time MDE of about 0.64%. The sample size is reached on the first day. The two weeks cover the novelty response, which fades over about 5 days. They also give whole weeks for the weekday mix, and the 7 days that D7 retention needs to exist.
2. DAU or retention is primary, because bringing users back is the goal. Watch time per session is a guardrail, so the notifications do not pull in users who leave at once. Signs of annoyance, such as notification opt-outs, are guardrails too. In the blend test the tiers are reversed: watch time is primary, and DAU is a guardrail. The tier belongs to the experiment.
3. Not yet. A guardrail is breached: fewer users come back, even though the users who stay watch and spend more. The revenue gain does not override a guardrail by default. The next steps are to break DAU down by user segment to find who is leaving, and to run the test longer.

</details>

*Source: core 4.3 (A/B Test Structure; Example Outcome Analysis; Quarterly Iteration); core 4.8 (Statistical Concepts: Minimum Detectable Effect); core 6.2 (Experiment Phases; Decision Framework); qa Q64; review R01 #8, R01 #20; review R02 #35.*

### 5.5.5 Latency budget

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
4. **Score and rank** computes the blend score of 5.5.1 for every candidate and sorts the 100: 20ms.
5. **Return** sends the top 50 to re-ranking: 5ms.

<figure class="viz" id="viz-5-5-5-budget">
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
<figcaption>Top: the ranking block of the 300ms request (See 1.3.1), split into the ranker's plan: 90ms of its 100ms budget, with the alert at 120ms. Bottom: the 50ms forward pass on a wider scale. The deep path is most of it.</figcaption>
</figure>

The plan leaves 10ms of the budget unused. The deep path alone takes 45ms, half of the plan. The cross path takes about 2ms, so halving it would save about 1ms. So the deep path is the place to cut when the ranker is slow (See 5.6.3).

After loading features (10ms) and the forward pass (50ms), 100 - 10 - 50 = 40ms remain. Preprocessing, scoring and returning use 30ms of them. So the spare time is 10ms, not 40ms.

**The alert.** In production, an alert triggers when the ranker's latency goes above 120ms, which is 20ms past its budget. The ranker is one block of the 300ms request, and section 1 showed the whole request (See 1.3.1). If ranking takes 150ms, the end-to-end total becomes 340ms, past the 300ms budget.

> NOTE: The ranker's 120ms alert and the 120ms end-to-end median are two different numbers. The whole request has a measured p50 of 120ms and a p99 of 280ms. Its alert triggers when p99 goes above 300ms (See 8.1.2).

**The rule.** Plan every step of the ranker inside its 100ms budget, and keep some time spare. The forward pass is half of the budget, and the deep path is most of the forward pass. So latency work starts with the deep path.

**What goes wrong.**

- Letting the ranker grow past its budget. At 150ms, the request takes 340ms end to end (See 1.3.1).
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

*Source: core 4.7 (Serving: Predictions to Rankings); core 4.6 (Debugging Deep Network Issues: High Inference Latency); core 4.7 (Production Checklist); core 6.3 (Latency Budget and Breakdown; Measuring Latency); qa Module 4.6 checkpoint (Q7).*

#### What to remember

- The serving score is 0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x (1 - P(none)). The example scores 0.35 + 0.18 + 0.08 = 0.61, and the ranker forwards the top 50 of 100.
- Engagement enters as 1 - P(none). The largest softmax entry is usually P(none), so scoring on it raises the score of videos that get no engagement.
- Loss weights 2.0 / 3.3 / 50.0 decide what the model learns and need a retrain. Blend weights 0.5 / 0.3 / 0.2 combine the outputs and are a config change.
- Each head is calibrated before the blend. The downsampled click head says 0.50 where the truth is 0.085, and a 3x inflation acts like a click weight of 1.5.
- Calibration produces no weights. Blend weights start from the value of each event, such as 1 / 3 / 10 in click units. An A/B test picks the final values.
- The quarterly blend test serves one model to four arms of 25% for two whole weeks. One day already gives a 0.64% MDE, so novelty, the weekday mix and D7 retention set the duration.
- Primary metrics are CTR, watch time and engagement. Guardrails are DAU, session length, D7 retention and churn. A shipped (+7.7% watch time), B was clickbait, and C needed more weeks.
- The ranker plans 90 of its 100ms. The forward pass is 50ms, with the deep path about 45ms and the cross path about 2ms. The alert is at 120ms.

## 5.6 Debugging the ranker

A ranker can fail in two ways: its quality drops, or it becomes slow. Either way, the symptom is one number for the whole model, and many different causes produce the same number. This module gives a measurement for each suspect, so the cause is found before anything is fixed. It starts with ReLU zeros, because the dead-unit rate is one of the first checks after a bad retrain. Then it shows how ablation finds which of the two paths broke, and how profiling finds the slow part. It ends with the checklist that catches most of these problems before a release.

**Builds on:** training basics: gradients, normalization and overfitting (See 2.1).

### 5.6.1 ReLU sparsity vs dead neurons

**The question.** A ReLU unit outputs 0 on many examples. When is that normal, and when is the unit broken?

Zeros on some examples are normal. A unit is broken, or dead, only when it outputs 0 on every example. A unit, or neuron, is one output of a layer. ReLU passes a positive input through and turns a negative input into 0: `ReLU(x) = max(0, x)` (See 2.1.2).

> EXAMPLE: One unit of the deep path, seen on three examples of a batch.
>
> | Example | Input x to the unit | Output | Gradient for the unit's weights |
> |---|---|---|---|
> | 1 | 0.5 | 0.5 | 0.02 |
> | 2 | -0.3 | 0 | 0 |
> | 3 | 0.2 | 0.2 | 0.01 |
>
> Example 2 sends no gradient. Examples 1 and 3 do, so the unit's weights still change in this batch.

The mechanism has four steps.

1. **For one example,** a negative input gives output 0 and slope 0. So that example sends no gradient through the unit, and it does not update the unit's weights.
2. **For a batch,** the update combines the gradients of all its examples. A healthy unit is inactive on some examples and active on others. So it learns from the active ones, as examples 1 and 3 show.
3. **A dead unit** has a negative input on every example. Every example sends a gradient of 0, so the batch update is 0, and the weights never change. The unit outputs 0 from then on.
4. **Two numbers describe a layer.** The share of zeros counts every zero output in the batch, and about 50% is normal. The dead-unit rate counts the units that are 0 on every example, and it should be under about 5%.

The figure shows one layer of 20 units on a batch of 12 examples, in three states.

<figure class="viz" id="viz-5-6-1-grid">
<div class="ctl"><button type="button" data-s="0">Healthy batch</button><button type="button" data-s="1">After one oversized update</button><button type="button" data-s="2">Then raise the learning rate</button></div>
<svg viewBox="0 0 720 336" role="img" aria-label="A grid of 20 units by 12 examples showing which outputs are zero, with the share of zeros and the dead-unit rate for the chosen state"></svg>
<figcaption>An illustration, not measured data. Blue cells are outputs above 0, pale cells are zeros, and magenta columns are dead units. Compare the two numbers under the grid in each state.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-5-6-1-grid'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const U=20,E=12,DEAD=[3,8,12,17],act=(u,e)=>((7*u+3*e)%10)<5;
const note=['Every unit is active on 5 to 7 of the 12 examples, so every unit still learns.','One oversized update pushed 4 units below 0 on every example. They get no gradient.','Update for a dead unit: w - lr x 0 = w for any learning rate. Nothing changes.'];
const draw=s=>{const dead=s>0?DEAD:[];let h=`<text x="160" y="22" font-size="14" fill="var(--ink)">20 units of one layer (columns), 12 examples of one batch (rows)</text>`;
h+=`<text x="8" y="130" font-size="13" fill="var(--mute)">12 examples</text><text x="8" y="148" font-size="13" fill="var(--mute)">in one batch</text>`;
let on=0;
for(let u=0;u<U;u++){const d=dead.includes(u);
for(let e=0;e<E;e++){const a=!d&&act(u,e);if(a)on++;
h+=`<rect x="${160+u*24}" y="${46+e*16}" width="20" height="12" fill="${a?'var(--c1)':'var(--soft)'}" fill-opacity="${a?0.7:1}" stroke="var(--line)" stroke-width="0.5"/>`}
if(d)h+=`<rect x="${158+u*24}" y="42" width="24" height="196" fill="none" stroke="var(--c2)" stroke-width="2"/><text x="${170+u*24}" y="38" font-size="13" fill="var(--c2)" text-anchor="middle">dead</text>`}
const z=U*E-on,zp=Math.round(100*z/(U*E)),dp=Math.round(100*dead.length/U);
h+=`<rect x="160" y="250" width="14" height="12" fill="var(--c1)" fill-opacity="0.7"/><text x="180" y="261" font-size="13" fill="var(--ink)">output above 0</text>`;
h+=`<rect x="310" y="250" width="14" height="12" fill="var(--soft)" stroke="var(--line)" stroke-width="0.5"/><text x="330" y="261" font-size="13" fill="var(--ink)">output 0</text>`;
h+=`<rect x="420" y="250" width="14" height="12" fill="none" stroke="var(--c2)" stroke-width="2"/><text x="440" y="261" font-size="13" fill="var(--ink)">dead: 0 on every example</text>`;
h+=`<text x="8" y="290" font-size="14" fill="var(--ink)">Share of zeros: ${z} of ${U*E} outputs = ${zp}%. About 50% is normal ReLU sparsity.</text>`;
h+=`<text x="8" y="311" font-size="14" fill="${dp>5?'var(--c2)':'var(--ink)'}"${dp>5?' font-weight="700"':''}>Dead units: ${dead.length} of ${U} = ${dp}%. Healthy is under about 5%.</text>`;
h+=`<text x="8" y="332" font-size="14" fill="var(--mute)">${note[s]}</text>`;
svg.innerHTML=h;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.s===s)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.s)));draw(0)})();
</script>
</figure>

In the healthy batch, every unit is active on 5 to 7 of the 12 examples. Half of all outputs are 0. After the oversized update, 4 of the 20 units are 0 on every example. The share of zeros only rises from 50% to 60%, while the dead-unit rate jumps from 0% to 20%. So the dead-unit rate is the number to check. The third button changes nothing, and the next paragraph explains why.

**Why a higher learning rate cannot help.** The update for a weight is w - lr x gradient. For a dead unit the gradient is exactly 0. So the update is w - lr x 0 = w, for any learning rate. A high learning rate is also the usual cause of dead units. One oversized update can push a unit's input below 0 on every example.

The fixes act in other ways.

- **L2 or weight decay.** Its gradient does not depend on the data, so it still shrinks a dead unit's weights.
- **A lower learning rate.** It prevents the oversized update that kills units.
- **Better weight initialization.**
- **LeakyReLU.** It gives negative inputs a small slope, so some gradient still flows when x < 0 (See 2.1.2).

**The rule.** Judge ReLU zeros over a batch. A unit that is 0 on some examples shows normal sparsity. A unit that is 0 on every example is dead. Expect about 50% zeros, and keep the dead-unit rate under about 5%.

**What goes wrong.**

- Using the share of zeros as the alarm. About 50% zeros is normal, and in the figure 20% dead units moved the share only to 60%.
- Raising the learning rate to revive dead units. The step is lr x 0 = 0, so nothing changes. The higher rate can also kill more units.

> WEAK: These two numbers are easy to confuse: the share of zeros and the dead-unit rate. The share of zeros counts every zero output in the batch, and about 50% is normal. The dead-unit rate counts only the units that are 0 on every example, and it should be under about 5%. The test question for one unit: does it have any example with a positive input?

> FIXED: Older notes in this knowledge base gave two wrong rules here. A checklist line read "Check activation sparsity (< 80% ReLU zeros)", which mixes the share of zeros with the dead-unit rate. An earlier answer also said that a higher learning rate "might push weights into positive region". A dead unit's gradient is 0, so no learning rate moves its weights. The checks are now: dead units under about 5%, and about 50% zeros as normal.

#### Check yourself

1. Take two units and one batch of 12 examples. One unit is active on 6 of the examples, and the other on none. Walk through what the batch does to each unit's weights. Then say what a higher learning rate does in each case.
2. A layer of 1,000 units shows 52% zeros in a batch, and 120 of its units are 0 on every example. Is the layer healthy? Which number tells you?
3. After a retrain with the learning rate raised from 0.001 to 0.01, 15% of the deep path's units are dead. A teammate proposes raising it again to revive them. What do you do instead?

<details><summary>Answers</summary>

1. Active on 6 of 12: those 6 examples send a gradient, and the other 6 send 0. The batch update combines the 6 nonzero gradients, so the weights change and the unit learns. Active on none: all 12 examples send 0, so the update is 0 and the weights stay the same. A higher learning rate makes the first unit's steps larger. For the dead unit, w - lr x 0 = w for any learning rate, so nothing changes. A higher rate can also create more dead units.
2. No. 52% zeros is normal sparsity. But 120 / 1,000 = 12% of the units are dead, more than twice the 5% limit. The dead-unit rate tells you. The share of zeros looks normal.
3. Raising the rate cannot revive a dead unit, because its gradient is 0. The higher rate is the likely cause. So lower the learning rate back, add or raise L2 (weight decay), consider better initialization or LeakyReLU, and retrain. Then check that the dead-unit rate is under about 5%.

</details>

*Source: core 4.6 (Strategic Sparsity vs Dead Neurons; Debugging Deep Network Issues); core 4.7 (Production Checklist); qa Q77; qa Module 4.5 checkpoint (Q6, Q7); weakness 04 (Strategic Sparsity vs Dead Neurons).*

### 5.6.2 Performance drop after a retrain: ablation

**The question.** After a retrain, ranking quality dropped by 5%. Which part of the model broke?

First check whether offline validation dropped too. If only production dropped, the cause is probably in serving. If validation dropped, check the gradients and the dead units. Then ablate the two paths to find which one carries the problem.

> EXAMPLE: A retrain ships, and ranking quality drops 5%. DCNv2 has two paths that both feed the heads, the cross path and the deep path (See 5.3.2). The combined metric cannot say which path broke, and several causes outside the model produce the same drop.

The procedure has six steps, in this order.

1. **Compare offline and production.** If offline validation looked fine and only production dropped, the model itself is probably fine. This pattern points at serving, and ablation is the wrong first step. Three serving causes fit it. A distribution shift means production data now differs from the training data. A training-serving skew means a feature is computed one way in training and another way at serving. A stale feature pipeline means the served features stopped updating.
2. **Check the training signals.** The gradient norms should be in the 0.01-0.1 band (See 5.4.5). The dead-unit rate should be under about 5% (See 5.6.1).
3. **Ablate.** Ablation means removing one part of the model and measuring what changes. Train three models and compare their offline metric. Model A is the full DCNv2, model B keeps only the cross path, and model C keeps only the deep path.
4. **Read the results.** If A is much better than B, removing the deep path hurt most, so most of the quality comes from the deep path. If A is much better than C, most of it comes from the cross path. If A, B and C score about the same, neither path contributes much. Then the problem is upstream, in the features, the labels or the data pipeline.
5. **Narrow inside that path.** Inspect its gradient norms and its activations. In the deep path, that means the share of units that are always 0. Compare its training curves against the last good run.
6. **Fix.** Add L2 if the model overfits. Lower the learning rate if training is unstable.

The table shows step 4 with illustrative numbers.

| Model | What it keeps | nDCG (illustration) | Loss against A |
|---|---|---|---|
| A | both paths | 0.72 | - |
| B | cross path only | 0.64 | 0.08 |
| C | deep path only | 0.71 | 0.01 |

Removing the deep path costs 0.08, and removing the cross path costs 0.01. So most of the quality comes from the deep path, and step 5 continues inside the deep path.

<figure class="viz" id="viz-5-6-2-flow">
<svg viewBox="0 0 720 380" role="img" aria-label="Flowchart: if offline validation did not drop, check serving causes; if it did, check gradient norms and the dead-unit rate, ablate the paths, read A against B and C, narrow inside the path, then fix">
<defs><marker id="arr-5-6-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="200" y="8" width="320" height="50" rx="6" fill="var(--panel)" stroke="var(--c2)" stroke-width="2"/>
<text x="360" y="28" font-size="13" fill="var(--ink)" text-anchor="middle">Ranking quality dropped after a retrain.</text>
<text x="360" y="47" font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700">Did offline validation drop too?</text>
<line x1="240" y1="58" x2="160" y2="86" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-6-2)"/>
<text x="222" y="78" font-size="13" fill="var(--mute)">no</text>
<line x1="480" y1="58" x2="540" y2="86" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-6-2)"/>
<text x="476" y="80" font-size="13" fill="var(--mute)" text-anchor="end">yes</text>
<rect x="8" y="88" width="252" height="104" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="18" y="108" font-size="13" fill="var(--ink)" font-weight="700">No: only production dropped.</text>
<text x="18" y="127" font-size="13" fill="var(--ink)">So look at serving, not the model:</text>
<text x="18" y="146" font-size="13" fill="var(--ink)">- distribution shift</text>
<text x="18" y="165" font-size="13" fill="var(--ink)">- training-serving feature skew</text>
<text x="18" y="184" font-size="13" fill="var(--ink)">- a stale feature pipeline</text>
<rect x="300" y="88" width="412" height="46" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="312" y="107" font-size="13" fill="var(--ink)">1. Check gradient norms (band 0.01-0.1)</text>
<text x="312" y="125" font-size="13" fill="var(--ink)">and the dead-unit rate (under 5%).</text>
<line x1="506" y1="134" x2="506" y2="148" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-6-2)"/>
<rect x="300" y="150" width="412" height="46" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="312" y="169" font-size="13" fill="var(--ink)">2. Ablate: A = full DCNv2, B = cross path only,</text>
<text x="312" y="187" font-size="13" fill="var(--ink)">C = deep path only. Compare their offline metric.</text>
<line x1="440" y1="196" x2="122" y2="224" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-6-2)"/>
<rect x="8" y="226" width="228" height="62" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="122" y="246" font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700">A &gt;&gt; B</text>
<text x="122" y="264" font-size="13" fill="var(--ink)" text-anchor="middle">the deep path</text>
<text x="122" y="281" font-size="13" fill="var(--ink)" text-anchor="middle">gives most of the quality</text>
<line x1="490" y1="196" x2="360" y2="224" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-6-2)"/>
<rect x="246" y="226" width="228" height="62" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="360" y="246" font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700">A &gt;&gt; C</text>
<text x="360" y="264" font-size="13" fill="var(--ink)" text-anchor="middle">the cross path</text>
<text x="360" y="281" font-size="13" fill="var(--ink)" text-anchor="middle">gives most of the quality</text>
<line x1="560" y1="196" x2="598" y2="224" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-6-2)"/>
<rect x="484" y="226" width="228" height="62" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="598" y="246" font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700">A ~ B ~ C</text>
<text x="598" y="264" font-size="13" fill="var(--ink)" text-anchor="middle">neither path: look upstream</text>
<text x="598" y="281" font-size="13" fill="var(--ink)" text-anchor="middle">at features, labels, pipeline</text>
<line x1="122" y1="288" x2="122" y2="308" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-6-2)"/>
<line x1="360" y1="288" x2="360" y2="308" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-6-2)"/>
<rect x="8" y="310" width="466" height="62" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="18" y="330" font-size="13" fill="var(--ink)">3. Narrow inside that path:</text>
<text x="18" y="348" font-size="13" fill="var(--ink)">its gradient norms, its activations,</text>
<text x="18" y="366" font-size="13" fill="var(--ink)">its training curves against the last good run.</text>
<line x1="474" y1="341" x2="482" y2="341" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-6-2)"/>
<rect x="484" y="310" width="228" height="62" rx="6" fill="var(--panel)" stroke="var(--line)" stroke-width="1"/>
<text x="494" y="330" font-size="13" fill="var(--ink)">4. Fix: add L2 if it overfits;</text>
<text x="494" y="348" font-size="13" fill="var(--ink)">lower the learning rate</text>
<text x="494" y="366" font-size="13" fill="var(--ink)">if training is unstable.</text>
</svg>
<figcaption>The first question splits serving problems from model problems. Only the model branch uses ablation, and the outcome A ~ B ~ C sends the search upstream of the model.</figcaption>
</figure>

**The rule.** Measure the inputs to the number. The 5% drop looks the same under every cause. Each step above is a measurement that comes out differently for different causes, so each step removes some suspects.

**What goes wrong.**

- Ablating when only production dropped. All three models can look fine offline, because the fault is in serving.
- Reading A ~ B ~ C as "both paths broke". Removing either path changes nothing, so neither path is the cause. The search moves upstream, to the features, the labels and the pipeline.
- Changing regularization, dropout or the architecture before any measurement. These are fixes, and step 6 comes last.

> WEAK: These two are easy to confuse: a drop that shows in offline validation, and a drop that shows only in production. Both appear as "quality fell after the retrain". The test question: did the validation metric drop too? If yes, debug the model with ablation. If no, debug serving: distribution shift, feature skew, a stale pipeline. A checkpoint answer once proposed ablation and regularization changes for this case and missed the split. Naming a plausible cause is the easy part. The skill is choosing the measurement that separates the causes.

**Same pattern elsewhere.** Retrieval uses the same method when recall drops after a retrain. Each step of its measurement ladder separates two causes that produce the same recall number (See 4.11.2). In general, when one number has fallen, list the causes, and for each pair find a measurement that comes out differently.

#### Check yourself

1. Walk through the ablation with these results: A scores 0.72, B (cross path only) 0.71 and C (deep path only) 0.62. Which path gives most of the quality, and what do you inspect next?
2. An online store's search ranker also has two paths. After a retrain, its offline nDCG is unchanged, but clicks in production fell. Do you ablate? What do you check first?
3. After a retrain, A, B and C all score about 0.65, against 0.72 for the last good model. What does that tell you, and where do you look?

<details><summary>Answers</summary>

1. Removing the cross path (model C) cost 0.72 - 0.62 = 0.10. Removing the deep path (model B) cost only 0.01. So A is much better than C, and most of the quality comes from the cross path. Next, inspect the cross path: its gradient norms against the 0.01-0.1 band, and its training curves against the last good run.
2. No. Offline quality is unchanged and only production fell. That pattern points at serving, and ablation measures offline, so it would show nothing. Check the serving causes first: a distribution shift, a training-serving feature skew, or a stale feature pipeline.
3. Removing either path changes nothing, so neither path carries the problem. The cause is upstream of the model: the features, the labels or the data pipeline. Compare those inputs with the inputs of the last good run.

</details>

*Source: core 4.6 (Debugging Deep Network Issues; Isolating Cross vs Deep: the ablation protocol); qa Q70; qa Module 4.6 checkpoint (Q8); weakness 05 (Production debugging under time pressure).*

### 5.6.3 High inference latency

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

The deep path today is 300 -> 1024 -> 512 -> 256 -> 128 (See 5.3.6). The table applies the two width cuts of step 2, counting each layer's weights plus its biases.

| Layer | Before: input -> output | Parameters | After: input -> output | Parameters |
|---|---|---|---|---|
| 1 | 300 -> 1024 | 300 x 1024 + 1024 = 308,224 | 300 -> 512 | 300 x 512 + 512 = 154,112 |
| 2 | 1024 -> 512 | 1024 x 512 + 512 = 524,800 | 512 -> 256 | 512 x 256 + 256 = 131,328 |
| 3 | 512 -> 256 | 512 x 256 + 256 = 131,328 | 256 -> 256 | 256 x 256 + 256 = 65,792 |
| 4 | 256 -> 128 | 256 x 128 + 128 = 32,896 | 256 -> 128 | 256 x 128 + 128 = 32,896 |
| Total | | 997,248, about 1M | | 384,128, about 384k |

The output stays 128 numbers. So the concatenation with the cross path still gives 428 numbers, and the heads do not change. The worked example for this ranker cut the deep path from about 1M to 400k parameters. Latency fell by 63%, with under 0.5% loss in performance.

> NOTE: The 63% cannot describe the whole ranker. The deep path takes 45 of the 90ms plan. So even removing the deep path entirely would save at most half of the ranker's time.

**What int8 gave on this ranker.** Measured on this ranker, int8 weights cut latency from 100ms to 75ms. Quality changed little: nDCG went from 0.72 to 0.71 (See 8.2.3). int8 makes the matrix multiplications faster. Loading features, sorting and returning do not change. So the whole ranker gains less than the quoted 2-4x: 100ms to 75ms is 1.33x.

**The rule.** Profile before cutting. Cut the part that holds the time, here the deep path, and measure quality after every cut.

**What goes wrong.**

- Cutting without a profile. Work on the cross path saves at most about 2ms.
- Cutting too far. In the version table of section 8, a smaller model reached 60ms. But its nDCG fell from 0.72 to 0.68, a loss judged too high. The quantized version kept 0.71 at 75ms (See 8.2.3).
- Reading the 63% as a cut to the whole ranker. The ranker would then be planned at 90 x 0.37 = 33ms, which no cut to the deep path alone can give.

**Same pattern elsewhere.** Quantization is one case of a general way to make a system faster. The system does less work, and it pays with a small, measured loss of accuracy. Retrieval's approximate nearest-neighbour search is another case of the same trade (See 8.2.1). In general, profile first, then cut where the time is, and price every cut in quality.

#### Check yourself

1. Walk through the latency fix for this ranker: the profile, the cuts, and the check after each cut. Use the numbers of this topic.
2. A product-search ranker spends 8ms in a feature-crossing layer and 70ms in a large MLP per request. It must save 30ms. Where do you look first, and why?
3. A teammate reads "63% latency reduction" and plans the ranker at 90 x 0.37 = 33ms. What is wrong? What would the plan be if the 63% applied to the deep path's own time?

<details><summary>Answers</summary>

1. The profile shows the cross path at about 2ms and the deep path at about 45ms of the 50ms forward pass. So the deep path is cut. Cutting the widths 1024 -> 512 and 512 -> 256 takes it from about 997k to about 384k parameters. Quantizing to int8 makes the weights 4x smaller, with a quoted speedup of 2-4x. Measured on this ranker, int8 gave 100ms -> 75ms with nDCG 0.72 -> 0.71. After each cut, quality is measured on the same offline metric. A smaller model that fell to nDCG 0.68 was judged too costly.
2. Look at the MLP first, because it holds 70ms of the time. Even removing the crossing layer entirely saves only 8ms, less than the 30ms needed. So shrink the MLP's widths or layers, or quantize it, and measure quality after each change.
3. The deep path takes 45 of the 90ms. Even removing it entirely leaves 45ms, so a 63% cut of the whole ranker is impossible by cutting the deep path. If the 63% applied to the deep path's own time, it would save 0.63 x 45 = about 28ms. The plan would then be about 90 - 28 = 62ms.

</details>

*Source: core 4.6 (Architecture Design: 300->1024->512->256->128; Debugging Deep Network Issues: High Inference Latency); core 4.7 (Serving: latency budget); core 6.3 (Latency Optimization: For Ranking; Trade-off: Speed vs Accuracy; The Four Ways to Make Anything Faster); qa Module 4.6 checkpoint (Q7).*

### 5.6.4 Production checklist

**The question.** What must be checked before, during and after shipping a ranker?

Six groups of checks: before training, during training, after training, calibration, at serving, and in production. Most of them are taught elsewhere in these notes, and each row points to its topic.

> EXAMPLE: The checklist for one ranker release. The model is saved as ranking_v2_2026-09-01.

**Before training.**

| Check | Value | Taught in |
|---|---|---|
| Data pipeline tested | features extracted and normalized, no NaN | See 5.4.1 |
| Train, validation and test split created | split by time | See 3.5.1 |
| Hyperparameters set | lr 0.001, batch 256, lambda 0.001 | See 5.4.7 |
| Optimizer chosen | AdamW | See 5.4.6 |
| Loss weights set | 2.0 / 3.3 / 50.0, with no pos_weight on top | See 5.2.3 |

**During training.**

| Check | Value | Taught in |
|---|---|---|
| Loss curves | decrease smoothly | - |
| Per-head metrics | AUC and log loss for each head | See 5.2.1 |
| Gradient norms | in the 0.01-0.1 band | See 5.4.5 |
| Dead units | under about 5%; about 50% zeros is normal | See 5.6.1 |
| Overfitting | train loss much lower than validation loss is the sign | See 5.4.8 |

**After training.**

| Check | Value | Taught in |
|---|---|---|
| Test set | evaluate on the held-back test period | See 3.5.1 |
| Saved model | versioned, for example ranking_v2_2026-09-01 | - |
| Results | a written performance summary | - |

**Calibration.**

| Check | Value | Taught in |
|---|---|---|
| Calibrators refit | after every retrain, on fresh held-out data at the real positive rate | See 5.5.2 |
| Calibrators versioned | each with its model | See 5.5.2 |
| Daily check per head | mean predicted probability against the observed rate | See 5.5.2 |
| One change at a time | recalibrate first, then re-tune the blend weights in a separate change | See 5.5.3 |

**Serving.**

| Check | Value | Taught in |
|---|---|---|
| Model latency | under 100ms | See 5.5.5 |
| Numerical stability | no NaN or inf in the outputs | See 5.4.2 |
| A/B test infrastructure | ready before the release | See 5.5.4 |
| Monitoring dashboards | up before the release | See 8.6.1 |

**Production.**

| Check | Value | Taught in |
|---|---|---|
| Latency | alert above 120ms | See 5.5.5 |
| User metrics | CTR, watch time and engagement rate | See 8.6.1 |
| Retraining | the ranker retrains weekly | See 8.5.1 |
| Rollback plan | roll back to the previous model if metrics drop | See 8.4.2 |

Three rows carry numbers that were wrong in earlier notes or that are easy to get wrong.

1. **Loss weights with no pos_weight on top.** The task weights and pos_weight both correct the rarity of engagement. Used together, they count an engagement positive about 2,450 times instead of about 50 (See 2.3.4).
2. **Dead units under about 5%.** This check replaced a line about "ReLU zeros", which mixed the share of zeros with the dead-unit rate (See 5.6.1).
3. **The rollback plan.** If metrics drop more than 2%, on-call is alerted and the previous model is restored in about 2 minutes (See 8.4.2).

**The rule.** Each phase has its own checks, and each check has a number to compare against. Run the checks of one phase before moving to the next phase.

**What goes wrong.**

- Stacking pos_weight on the loss weights counts each engagement positive about 2,450 times instead of about 50.
- Checking the share of zeros instead of the dead-unit rate misses dead units. In 5.6.1, 20% dead units raised the share of zeros only from 50% to 60%.
- Shipping without a rollback plan leaves no fast way back when metrics drop more than 2%. The plan restores the previous model in about 2 minutes.
- Reusing an old calibrator after the retrain leaves the blend reading wrong values, and no rank metric shows it.

#### Check yourself

1. Walk through the during-training checks for a new ranker. For each one, say what failure it would catch.
2. A fraud team copies this checklist for its model, which blocks transactions above a score threshold. Which item must they add, and why?
3. Two days after a release, DAU is 2.5% below its level before the release, and latency is normal. What does the checklist tell you to do first?

<details><summary>Answers</summary>

1. Smooth loss curves catch unstable training. Per-head AUC and log loss catch a head whose ranking got worse (AUC) or whose values drifted (log loss). Gradient norms outside the 0.01-0.1 band catch vanishing or exploding gradients. A dead-unit rate above about 5% catches dead ReLUs. A train loss much lower than the validation loss catches overfitting.
2. Calibration. The threshold reads the score as a probability, so the score must be calibrated. The team should refit a calibrator at every retrain and version it with the model. It should also compare the mean predicted probability with the observed rate daily. A model trained with pos_weight 20 scores a transaction with a real 31% fraud chance at about 0.90. So an uncalibrated threshold blocks many legitimate transactions.
3. The rollback plan. DAU fell more than 2%, which is both the rollback condition and a critical alert. So on-call is paged, and the previous model is restored in about 2 minutes. The bad model's metrics are kept for the post-mortem. Debugging comes after the rollback, starting with the question of 5.6.2: did offline validation drop too?

</details>

*Source: core 4.7 (Production Checklist); core 4.6 (Debugging Deep Network Issues); core 1.4 (Task Weighting Strategies); core 6.1 (How to calibrate a head); core 6.6 (Retraining Schedule; Model Deployment; Deployment Workflow); review R02 #19, R02 #20.*

#### What to remember

- A ReLU zero on one example is normal. A unit is dead only when it is 0 on every example. Expect about 50% zeros, and keep dead units under about 5%.
- A higher learning rate cannot revive a dead unit, because w - lr x 0 = w. A high rate is the usual cause. The fixes are L2 or weight decay, a lower learning rate, better initialization and LeakyReLU.
- After a quality drop, first ask whether offline validation dropped too. If it did not, look at serving: distribution shift, training-serving feature skew, stale features.
- If it did, check gradient norms (0.01-0.1) and the dead-unit rate, then ablate: A full, B cross only, C deep only. A >> B means the deep path, A >> C the cross path, and A ~ B ~ C a problem upstream.
- Profile before cutting latency. The deep path is about 45ms and the cross path about 2ms of the 50ms forward pass. Shrink the deep path (1024 -> 512, 512 -> 256), or quantize. int8 weights are 4x smaller, and they measured 100ms -> 75ms with nDCG 0.72 -> 0.71.
- The checklist sets lr 0.001, batch 256, lambda 0.001 and loss weights 2.0 / 3.3 / 50.0 with no pos_weight. In production it alerts above 120ms, retrains weekly, and keeps a rollback plan.
