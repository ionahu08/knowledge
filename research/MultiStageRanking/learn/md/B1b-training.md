## B1.4 Regularization and overfitting

How do you see overfitting, and which tools fight it? Modules B1.1 to B1.3 made training work: the loss decreases, and the gradient reaches every layer. But a loss that decreases on the training data is not enough. The model can memorize that data, noise included, and then score badly on new data. This module shows the signature of overfitting in the training and validation curves. Then it covers the three tools that fight it: an L2 or L1 penalty in the loss, dropout in the forward pass, and early stopping outside the loss. It also separates overfitting from concept drift, because both raise the validation loss and they need different fixes. It ends with bias and variance, and with counting parameters: where they sit in a recommender, and why there is no rule of fewer parameters than rows.

### B1.4.1 The overfitting signature


**The question.** How do you see that a model memorizes its training data instead of learning a general pattern? And which tools prevent it?

A model **overfits** when it memorizes its training data, noise included. It scores well on the data it trained on and badly on new data. **Validation data** shows this: it is held out, so the model never trains on it. An **epoch** is one full pass over the training data.

> EXAMPLE: One training run. After each epoch, the loss is measured on the training data and on the validation data.
>
> | Epoch | Training loss | Validation loss |
> |---|---|---|
> | 1 | 0.50 | 0.52 |
> | 2 | 0.40 | 0.48 |
> | 3 | 0.30 | 0.47 |
> | 4 | 0.20 | 0.51 |
> | 5 | 0.10 | 0.55 |

<figure class="viz" id="viz-B1-4-1-curve">
<svg viewBox="0 0 700 285" role="img" aria-label="Training and validation loss over five epochs: training loss decreases throughout, validation loss is lowest at epoch 3 and then rises"></svg>
<figcaption>Blue: training loss. Magenta: validation loss. Validation loss is lowest at epoch 3, so early stopping keeps that checkpoint. In the shaded epochs the model memorizes.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-4-1-curve'),svg=f.querySelector('svg');
const TR=[0.50,0.40,0.30,0.20,0.10],VA=[0.52,0.48,0.47,0.51,0.55];
const px=e=>110+(e-1)*120,py=v=>250-v*200/0.6;
const best=VA.indexOf(Math.min(...VA))+1;
const line=(a,c)=>`<path d="${a.map((v,i)=>(i?'L':'M')+px(i+1)+' '+py(v).toFixed(1)).join(' ')}" stroke="${c}" stroke-width="2.5" fill="none"/>`+a.map((v,i)=>`<circle cx="${px(i+1)}" cy="${py(v).toFixed(1)}" r="4.5" fill="${c}"/>`).join('');
const yt=[0,0.2,0.4,0.6].map(v=>`<line x1="80" y1="${py(v).toFixed(1)}" x2="650" y2="${py(v).toFixed(1)}" stroke="var(--line)"/><text x="72" y="${(py(v)+4).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--mute)">${v.toFixed(1)}</text>`).join('');
const xt=[1,2,3,4,5].map(e=>`<text x="${px(e)}" y="272" text-anchor="middle" font-size="13" fill="var(--mute)">epoch ${e}</text>`).join('');
svg.innerHTML=`<rect x="${px(best)+60}" y="50" width="${650-px(best)-60}" height="200" fill="var(--c3)" fill-opacity="0.08"/>
<text x="${(px(best)+60+650)/2}" y="38" text-anchor="middle" font-size="13" fill="var(--c3)">validation rises: the model memorizes</text>
<line x1="118" y1="20" x2="148" y2="20" stroke="var(--c1)" stroke-width="2.5"/><text x="154" y="25" font-size="13" fill="var(--ink)">training loss</text>
<line x1="262" y1="20" x2="292" y2="20" stroke="var(--c2)" stroke-width="2.5"/><text x="298" y="25" font-size="13" fill="var(--ink)">validation loss</text>
${yt}${xt}${line(TR,'var(--c1)')}${line(VA,'var(--c2)')}
${VA.map((v,i)=>`<text x="${px(i+1)}" y="${(py(v)-(i===best-1?17:11)).toFixed(1)}" text-anchor="middle" font-size="13" fill="var(--c2)">${v.toFixed(2)}</text>`).join('')}
${TR.map((v,i)=>`<text x="${px(i+1)}" y="${(py(v)+21).toFixed(1)}" text-anchor="middle" font-size="13" fill="var(--c1)">${v.toFixed(2)}</text>`).join('')}
<circle cx="${px(best)}" cy="${py(VA[best-1]).toFixed(1)}" r="10" fill="none" stroke="var(--ink)" stroke-width="2"/>
<text x="${px(best)+14}" y="${(py(VA[best-1])+28).toFixed(1)}" font-size="13" fill="var(--ink)">lowest validation loss:</text>
<text x="${px(best)+14}" y="${(py(VA[best-1])+45).toFixed(1)}" font-size="13" fill="var(--ink)">keep this checkpoint</text>`})();
</script>
</figure>

| Epochs | What happens |
|---|---|
| 1-2 | both losses decrease: the model learns structure that also holds on new data |
| 3 | training keeps decreasing, validation is almost flat (0.48 -> 0.47): the limit of what generalizes |
| 4-5 | validation rises to 0.51, then 0.55: the model memorizes noise |

- **Keep the epoch 3 checkpoint** (a checkpoint is a saved copy of the weights). The plateau at epoch 3 is the signal. The rise at epoch 4 only confirms training went too far.
- **The signature of overfitting:** training loss keeps decreasing while validation loss stops decreasing, then rises.

**Three tools, each acting in a different place**

| Tool | Where it acts | What it does |
|---|---|---|
| L2 | a term in the loss (Step 1, See B1.1.1) | keeps the weights small and smooth. The ranker gets the same push from weight decay 0.001, which AdamW applies in the update (See B1.5.3) |
| Dropout | the forward pass, in training only | forces redundant representations. Ranking models typically use p = 0.3 |
| Early stopping | a decision outside the loss | saves the checkpoint with the best validation loss and stops when it plateaus. Here it keeps epoch 3 |

Because they act in different places, they stack and are used together (See A5.4.8).

**Dropout.** In training, it sets a random fraction p of a layer's units to 0 at each step, a different set each time. So no unit can rely on a particular other unit. At test time every unit is used, unchanged. With p = 0.3, about 307 of 1,024 units are set to 0 in training, and the rest are divided by 0.7.

**Why divide by 0.7.** Take 4 units that each output 1.0, with p = 0.5:

| | Training, plain dropout | Training, inverted dropout | Test |
|---|---|---|---|
| Units kept | 2 of 4 | 2 of 4 | 4 of 4 |
| Each kept unit outputs | 1.0 | 1.0 / (1 - 0.5) = 2.0 | 1.0 |
| Sum passed to the next layer | 2.0 | 4.0 | 4.0 |

- **Plain dropout has a mismatch.** The next layer trains on sums near 2.0, but at test time it gets 4.0, twice as much. The fix would be to multiply test activations by (1 - p) = 0.5.
- **Inverted dropout fixes it in training instead**: divide each kept unit by (1 - p). Then the test code needs no correction, so a deployment can't forget it. Use inverted dropout. PyTorch and TensorFlow do this by default, and `model.eval()` turns dropout off.

<figure class="viz" id="viz-B1-4-1-dropout">
<div class="ctl"><button type="button" id="b214p">Plain dropout</button><button type="button" id="b214i">Inverted dropout</button><button type="button" id="b214t">Test time</button><button type="button" id="b214n">New training step</button></div>
<svg viewBox="0 0 700 226" role="img" aria-label="Ten units that each output 1.0, with dropout p = 0.5: the units kept on this step, the sum the next layer receives, and the average over the steps drawn so far"></svg>
<figcaption>Ten units, each with output 1.0, and p = 0.5. Press "New training step" several times. With plain dropout the average sum approaches 5.0, while test time sends 10.0. With inverted dropout the training average approaches 10.0 as well.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-4-1-dropout'),svg=f.querySelector('svg');
let s=20261207;const rnd=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
const P=0.5,K=10,B={plain:f.querySelector('#b214p'),inv:f.querySelector('#b214i'),test:f.querySelector('#b214t')};
let mode='inv',mask=[],n=0,tot=0;
const scale=()=>mode==='inv'?1/(1-P):1;
const sumNow=()=>mode==='test'?K:mask.filter(Boolean).length*scale();
const step=()=>{if(mode==='test')return;mask=[];for(let i=0;i<K;i++)mask.push(rnd()>=P);n++;tot+=sumNow()};
const head={plain:'Training, plain dropout: each kept unit sends 1.0.',inv:'Training, inverted dropout: each kept unit sends 1.0 / (1 - 0.5) = 2.0.',test:'Test time: all 10 units are on, with no scaling.'};
const tail={plain:'The next layer trains on about 5.0, then receives 10.0 at test time.',inv:'Training and test time now send the same amount on average.',test:'Plain dropout trained the next layer on about 5.0, and inverted dropout on about 10.0.'};
const draw=()=>{const on=mode==='test'?Array(K).fill(true):mask,kept=on.filter(Boolean).length,sum=sumNow(),val=(mode==='test'?1:scale()).toFixed(1);
const units=on.map((k,i)=>{const x=36+i*50;return k?`<circle cx="${x}" cy="86" r="19" fill="var(--c4)" fill-opacity="0.35" stroke="var(--c4)" stroke-width="2"/><text x="${x}" y="91" text-anchor="middle" font-size="14" fill="var(--ink)">${val}</text>`:`<circle cx="${x}" cy="86" r="19" fill="none" stroke="var(--mute)" stroke-dasharray="4 3"/><text x="${x}" y="91" text-anchor="middle" font-size="14" fill="var(--mute)">0</text>`}).join('');
const avg=mode==='test'?'Test time: the next layer receives 10.0 on every request.':`Average over ${n} training step${n>1?'s':''}: ${(tot/n).toFixed(2)}. Test time sends 10.0.`;
svg.innerHTML=`<text x="8" y="24" font-size="15" fill="var(--ink)">${head[mode]}</text>
<defs><marker id="arr-2-1-4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
${units}<path d="M520 86 H566" stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-2-1-4)"/>
<rect x="572" y="58" width="122" height="56" rx="8" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<text x="633" y="80" text-anchor="middle" font-size="14" fill="var(--ink)">next layer</text><text x="633" y="102" text-anchor="middle" font-size="14" fill="var(--ink)">sum ${sum.toFixed(1)}</text>
<text x="8" y="146" font-size="15" fill="var(--ink)">${mode==='test'?'No unit is dropped':`This step: ${kept} of 10 units kept`}, so the next layer receives ${sum.toFixed(1)}.</text>
<text x="8" y="174" font-size="15" fill="var(--c2)">${avg}</text>
<text x="8" y="202" font-size="15" fill="var(--mute)">${tail[mode]}</text>`;
Object.keys(B).forEach(k=>B[k].setAttribute('aria-pressed',String(k===mode)))};
const setMode=m=>{mode=m;n=0;tot=0;step();draw()};
Object.keys(B).forEach(k=>B[k].addEventListener('click',()=>setMode(k)));
f.querySelector('#b214n').addEventListener('click',()=>{if(mode==='test')setMode('inv');else{step();draw()}});
setMode('inv')})();
</script>
</figure>

> FIXED: An older note divided test activations by (1 - p). That turns 4.0 into 8.0; plain dropout needs a multiply.

**L2 vs L1.** Both add a penalty on the weights to the loss.

```
L2:  Loss = MSE + lambda * sum(weights^2)
L1:  Loss = MSE + lambda * sum(|weights|)
```

| Weight | Slope of the L2 penalty: 2 x lambda x weight | Slope of the L1 penalty: lambda, with the weight's sign |
|---|---|---|
| 3.0 | 6 x lambda | lambda |
| 0.1 | 0.2 x lambda | lambda |
| 0.01 | 0.02 x lambda | lambda |

- **L2's push shrinks with the weight**, so small weights stay above 0. Result: a smooth model with small weights.
- **L1 pushes every non-zero weight by the same lambda**, so a weight whose data gradient is smaller than lambda ends at exactly 0. A weight at 0 removes its input, so L1 also selects features.

> PITFALL: Adding regularization every time validation loss rises. The same curves can come from concept drift: the model learned its training period, then users changed. Regularization doesn't fix drift; retraining on recent data does. To tell them apart, also score a held-out slice from the training period. An overfit model is bad there too; a drifted model is not (See A2.5.4).

#### Check yourself

1. In the five epochs above, which checkpoint do you keep, and why epoch 3 and not epoch 4?
2. A fraud model trained on January has training loss 0.20, held-out January loss 0.21, and February loss 0.40. A colleague proposes doubling L2. What do you answer?

<details><summary>Answers</summary>

1. Epoch 3: its validation loss, 0.47, is the lowest, and it is where validation stops improving while training keeps improving. Epoch 4's rise to 0.51 only confirms that training already went too far.
2. It looks like drift, not overfitting: held-out January (0.21) is close to training (0.20), so the model learned January. More L2 only fits January less closely, and the training data still has nothing from February. Retrain on recent data, more often (See A2.5.4).

</details>

*Source: core B1.4 (Regularization: Dropout; L1/L2 Regularization; Detecting Overfitting; Early Stopping; How They Combine); core B1.4 (Production Regularization); core A5.4 (Multi-task loss, and the raw-seconds batch example); core A2.5 (Concept Drift); qa Q15, Q16; review R01 #16.*

### B1.4.2 Dropout

**The question.** What does dropout do to a layer during training? Why are the units that stay on scaled up, and what changes at serving?

**Dropout** sets a random share p of a layer's outputs to 0 at each training step. p is the dropout rate. The ranker's deep layers use p = 0.2 to 0.3, and ranking models typically use 0.3. Each deep layer applies ReLU, then BatchNorm, then dropout (See A5.3.7).

> EXAMPLE: A layer with 10 units, each with output 1.0, and p = 0.3. On this training step dropout drops 3 units, the average number (an illustration).
>
> | | One training step | Serving |
> |---|---|---|
> | Units set to 0 | 3, chosen at random | none |
> | Each remaining unit outputs | 1.0 / (1 - 0.3) = 1.43 | 1.0 |
> | Sum passed to the next layer | 7 x 1.43 = 10.0 | 10 x 1.0 = 10.0 |

The mechanism has five steps.

1. The layer computes its outputs for the batch, as usual. Here each of the 10 units outputs 1.0.
2. The dropout layer draws a random mask. Each unit is kept with probability 1 - p = 0.7 and set to 0 with probability p = 0.3. The number dropped varies from step to step. On average it is 3 of 10, or about 307 of 1,024.
3. The dropout layer divides each kept output by 1 - p = 0.7. So the next layer receives 10.0 on average, the same sum it will receive at serving. This form is called **inverted dropout**.
4. At the next step, the dropout layer draws a new mask. So a different set of units is missing at each step.
5. At serving, `model.eval()` in PyTorch turns dropout off. Every unit is used, with no scaling.

**Why it fights overfitting.** Units can **co-adapt**: a unit becomes useful only in a fixed combination with particular other units. Under dropout any unit can be missing at any step. So no unit can rely on a particular other unit, and each unit must be useful with many different subsets of the others. The layer learns redundant representations: several units carry the same information. So the model generalizes better to new data.

**Why divide in training.** Take 4 units that each output 1.0, with p = 0.5.

| | Training, plain dropout | Training, inverted dropout | Serving |
|---|---|---|---|
| Units kept | 2 of 4 | 2 of 4 | 4 of 4 |
| Each kept unit outputs | 1.0 | 1.0 / (1 - 0.5) = 2.0 | 1.0 |
| Sum passed to the next layer | 2.0 | 4.0 | 4.0 |

Plain dropout only sets units to 0. So the next layer trains on sums near 2.0 and then receives 4.0 at serving, twice as much. One fix multiplies the serving outputs by (1 - p) = 0.5. Inverted dropout fixes the mismatch in training instead. Then the serving code needs no correction, so a deployment cannot forget it. PyTorch and TensorFlow use inverted dropout by default. The figure in B1.4.1 draws one random mask per step and averages the sums.

The rate sets the size of the mismatch that inverted dropout removes. Move the slider to change p.

<figure class="viz" id="viz-B1-4-2-rate">
<div class="ctl"><label for="B142p">Dropout rate p</label><input type="range" id="B142p" min="0" max="9" step="1" value="3"><output id="B142o"></output></div>
<svg viewBox="0 0 700 270" role="img" aria-label="Ten units with output 1.0 under the chosen dropout rate: the units kept on an average step, the scale factor, and the sum the next layer receives under plain dropout, inverted dropout and at serving"></svg>
<figcaption>Ten units, each with output 1.0. The drawing shows a step where dropout drops the average number of units. Under plain dropout the next layer trains on 10 x (1 - p) and serves on 10. Under inverted dropout both sums are 10.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-4-2-rate'),svg=f.querySelector('svg'),r=f.querySelector('#B142p'),o=f.querySelector('#B142o');
const fm=v=>String(+v.toFixed(2));
const draw=()=>{const p=+r.value/10,kept=Math.round(10*(1-p)),sc=1/(1-p),plain=10*(1-p);o.textContent=p.toFixed(1);
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">p = ${p.toFixed(1)}: on average ${kept} of 10 units are kept, and each kept unit is divided by ${fm(1-p)}, so it sends ${fm(sc)}.</text>`;
for(let i=0;i<10;i++){const x=40+i*52,k=i<kept;g+=k?`<circle cx="${x}" cy="68" r="19" fill="var(--c4)" fill-opacity="0.35" stroke="var(--c4)" stroke-width="2"/><text x="${x}" y="73" text-anchor="middle" font-size="13" fill="var(--ink)">${fm(sc)}</text>`:`<circle cx="${x}" cy="68" r="19" fill="none" stroke="var(--mute)" stroke-dasharray="4 3"/><text x="${x}" y="73" text-anchor="middle" font-size="13" fill="var(--mute)">0</text>`}
const rows=[['plain dropout, training',plain,'var(--c3)'],['inverted dropout, training',10,'var(--c1)'],['serving, all units on',10,'var(--c4)']];
rows.forEach((d,i)=>{const y=112+i*36,w=d[1]/10*360;g+=`<text x="8" y="${y+17}" font-size="13" fill="var(--ink)">${d[0]}</text><rect x="196" y="${y}" width="${Math.max(2,w).toFixed(1)}" height="24" rx="3" fill="${d[2]}" fill-opacity="0.6"/><text x="${(202+w).toFixed(1)}" y="${y+17}" font-size="13" fill="var(--ink)">sum ${fm(d[1])}</text>`});
g+=`<text x="8" y="242" font-size="15" fill="var(--c2)">${p===0?'With p = 0 nothing is dropped, so the three sums agree.':'Plain dropout trains the next layer on '+fm(plain)+' and serves it '+fm(10)+': '+fm(10/plain)+' times as much.'}</text>
<text x="8" y="264" font-size="13" fill="var(--mute)">Inverted dropout divides each kept unit by 1 - p, so training and serving send the same sum on average.</text>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The rule.** Apply dropout in training only, at p = 0.2 to 0.3 in a ranker's deep layers, and use the inverted form. Turn it off at serving with `model.eval()`.

**What goes wrong.**

- **Plain dropout with no correction.** At p = 0.3 the next layer trains on sums near 7.0 and receives 10.0 at serving, 1.43 times as much. Every later layer then works on inputs larger than any it saw in training.
- **The wrong correction.** Plain dropout needs the serving outputs multiplied by (1 - p).

> FIXED: An older note divided test activations by (1 - p). With p = 0.5 that turns 4.0 into 8.0, four times the training sum of 2.0. Plain dropout needs a multiply.

- **Too much regularization.** Dropout adds to weight decay. A ranker with dropout 0.3 and weight decay 0.01 can underfit. Then reduce both, and keep both (See B1.4.4).

> KEY: Dropout sets a random share p of a layer's units to 0 at each training step, a new set each time. So no unit can rely on a particular other unit. Inverted dropout divides the kept units by 1 - p in training, so the sum matches serving and the serving code needs no correction. The ranker uses p = 0.2 to 0.3, and `model.eval()` turns dropout off at serving.

**Same pattern elsewhere.** An image classifier or a text model applies dropout in the same place, after a hidden layer, in training only. Dropout is off in a model exported for serving, so the served model is the plain network with every unit on. The general principle: a change made only in training must leave the next layer the same input size that it will receive at serving.

#### Check yourself

1. A layer has 1,024 units and dropout p = 0.3. Walk through one training step and one serving request: how many units are set to 0 on average, what is each kept output divided by, and what does serving do?
2. A speech team writes dropout by hand with p = 0.5. Their code sets units to 0 in training and does nothing else, and serving uses every unit. What sum does the next layer see in training and at serving, for 4 units with output 1.0? Give two fixes, and say which one is safer.

<details><summary>Answers</summary>

1. On average 0.3 x 1,024 = about 307 units are set to 0, and about 717 are kept. Each kept output is divided by 1 - 0.3 = 0.7, so it is multiplied by about 1.43. At the next step a new random set is dropped. At serving, `model.eval()` turns dropout off, and all 1,024 units send their outputs unchanged.
2. In training, 2 of 4 units are kept, so the next layer sees about 2.0. At serving it sees 4.0, twice as much. Fix 1: multiply the serving outputs by 1 - p = 0.5. Fix 2: divide each kept output by 0.5 in training, which is inverted dropout. Fix 2 is safer, because the serving code needs no correction and so cannot forget it.

</details>

*Source: core B1.4 (Dropout; Production Regularization & Hyperparameter Tuning); core A5.3 (Implicit Interactions (Deep Network)); core A5.4 (Tuning strategy: overfitting and underfitting); qa Q15.*

### B1.4.3 L2 and L1 penalties

**The question.** L2 and L1 both add a penalty on the weights to the loss. How does each one change the weights? Why does only L1 set weights to exactly 0? And how does the ranker apply L2?

A **penalty** is an extra term in the loss that grows with the size of the weights. lambda sets its strength.

```
L2:  Loss = data loss + lambda * sum(weights^2)
L1:  Loss = data loss + lambda * sum(abs(weights))
```

Typical L2 values are lambda = 0.001 to 0.01. The slope of each penalty is what the update feels (See B1.1.1).

| Weight | Slope of the L2 penalty: 2 x lambda x weight | Slope of the L1 penalty: lambda, with the weight's sign |
|---|---|---|
| 3.0 | 6 x lambda | lambda |
| 0.1 | 0.2 x lambda | lambda |
| 0.01 | 0.02 x lambda | lambda |

So L2 pushes a large weight hard and a small weight gently. L1 pushes every non-zero weight by the same lambda.

> EXAMPLE: Two weights, each with its own data loss (w - c)^2 (an illustration). Without a penalty the best value is c. The strong weight has c = 1.0, and the weak weight has c = 0.05. lambda = 0.2, far above the typical range, so that the effect is easy to see.
>
> | | No penalty | With L2 | With L1 |
> |---|---|---|---|
> | Strong weight, c = 1.0 | 1.0 | 1.0 / 1.2 = 0.833 | 1.0 - 0.1 = 0.9 |
> | Weak weight, c = 0.05 | 0.05 | 0.05 / 1.2 = 0.0417 | 0, exactly |

The mechanism has five steps.

1. The loss function adds the penalty to the data loss.
2. Backpropagation computes the total slope at each weight: the data slope 2 x (w - c), plus the penalty's slope.
3. The update moves each weight against its total slope. The weight stops changing where the total slope is 0.
4. Under L2, the total slope is 2 x (w - c) + 2 x lambda x w. It is 0 at w = c / (1 + lambda). So every weight shrinks by the same factor, 1 / 1.2 = 0.833 here, and no weight reaches 0.
5. Under L1, the total slope is 2 x (w - c) + lambda for a positive weight. It is 0 at w = c - lambda / 2. So every weight moves down by the same amount, 0.1 here. The weak weight would pass 0. Just above 0, its total slope is 2 x (0 - 0.05) + 0.2 = +0.1, so the update pushes it down. Just below 0, the L1 slope flips sign, and the total is -0.1 - 0.2 = -0.3, so the update pushes it up. So the weak weight stays at exactly 0.

In words: L1 sets a weight to 0 when the weight's data slope at 0 is smaller than lambda. Here the weak weight's data slope at 0 is 2 x 0.05 = 0.1, below lambda = 0.2. A weight at 0 removes its input from the model, so L1 also selects features. Move the slider to change lambda.

<figure class="viz" id="viz-B1-4-3-l1l2">
<div class="ctl"><label for="B143l">lambda</label><input type="range" id="B143l" min="0" max="20" step="1" value="10"><output id="B143o"></output></div>
<svg viewBox="0 0 700 250" role="img" aria-label="A strong weight and a weak weight under L2 and under L1 at the chosen lambda, each as a share of its value without a penalty"></svg>
<figcaption>Each bar is a weight's final value as a share of its value without a penalty (the outline, 100%). The strong weight has c = 1.0 and the weak weight c = 0.05, with data loss (w - c)^2. An illustration: lambda runs far above the typical 0.001 to 0.01 so that the effect is visible.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-4-3-l1l2'),svg=f.querySelector('svg'),r=f.querySelector('#B143l'),o=f.querySelector('#B143o');
const C=[['strong weight, c = 1.0',1.0],['weak weight, c = 0.05',0.05]],X0=250,W=340;
const fm=v=>String(+v.toFixed(4));
const draw=()=>{const lam=+r.value*0.02;o.textContent=lam.toFixed(2);
const l2=C.map(c=>c[1]/(1+lam)),l1=C.map(c=>Math.max(0,Math.round((c[1]-lam/2)*1e9)/1e9));
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">L2 multiplies every weight by 1 / (1 + ${lam.toFixed(2)}) = ${(1/(1+lam)).toFixed(3)}. L1 subtracts ${fm(lam/2)} from every weight.</text>
<text x="8" y="44" font-size="15" fill="var(--c2)">${lam===0?'With lambda = 0 neither penalty changes a weight.':l1[1]===0?'L1 has set the weak weight to exactly 0, because its data slope at 0, 0.1, is not above lambda.':'L1 sets the weak weight to 0 once lambda reaches 0.10, its data slope at 0.'}</text>`;
const rows=[['L2',0],['L2',1],['L1',0],['L1',1]];
rows.forEach((d,i)=>{const y=62+i*40+(i>1?12:0),c=C[d[1]],v=d[0]==='L2'?l2[d[1]]:l1[d[1]],sh=v/c[1],col=d[0]==='L2'?'var(--c1)':'var(--c3)';
g+=`<text x="8" y="${y+19}" font-size="13" fill="var(--ink)">${d[0]}, ${c[0]}</text><rect x="${X0}" y="${y+2}" width="${W}" height="24" rx="3" fill="none" stroke="var(--line)" stroke-width="1.5"/>
<rect x="${X0}" y="${y+2}" width="${Math.max(sh>0?2:0,sh*W).toFixed(1)}" height="24" rx="3" fill="${col}" fill-opacity="0.6"/><text x="${X0+W+8}" y="${y+19}" font-size="13" fill="var(--ink)">${fm(v)} (${(100*sh).toFixed(0)}%)</text>`});
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The ranker applies L2 as weight decay.** The ranker trains its dense layers with AdamW, at weight_decay 0.001, and adds no L2 term to its loss (See A5.4.8). Weight decay shrinks every weight a little toward 0 at each update: `W = W - lr x weight_decay x W`. Under plain gradient descent the two shrink the weights in the same way. An L2 term shrinks each weight by lr x 2 x lambda x w per step, and weight decay by lr x weight_decay x w. So weight_decay = 2 x lambda gives the same shrink: lambda = 0.001 matches weight_decay = 0.002 (See A5.4.8). Under Adam they differ. Adam divides each weight's gradient by the size of that weight's recent gradients, and an L2 term in the loss is part of the gradient. So the L2 shrink becomes uneven across weights. AdamW applies the decay after that division, so the shrink is even (See B1.5.3).

> FIXED: An earlier note said the ranking model uses L2 = 0.001. The ranker adds no L2 term to its loss. AdamW applies weight decay 0.001 to the dense layers, inside the update.

**One name, two operations.** "L2 normalization" divides an embedding by its length, so [3, 4] becomes [0.6, 0.8] (See B1.3.3). It shares only the name with the L2 penalty.

**The rule.** Use L2 to keep all weights small, for a smooth model. Use L1 when many inputs are noise and the model should drop them: it sets their weights to exactly 0. With Adam-type optimizers, apply L2 as decoupled weight decay through AdamW, not as a term in the loss.

**What goes wrong.**

- **L2 in the loss under Adam.** Two weights of 1.0, one with gradients of size about 1 and one with gradients of size about 0.01, get decay steps of 0.002 lr and 0.2 lr. The second one is shrunk 100 times harder (See B1.5.3).
- **A lambda that is too large.** Regularization adds bias, so a lambda that is too large makes the model underfit (See B1.4.4).
- **L2 to fix drift.** Regularization does not fix concept drift. Retraining on recent data fixes it (See B1.4.1).

> KEY: L2 adds lambda x sum(w^2), whose slope 2 x lambda x w shrinks with the weight, so weights become small and none reaches 0. L1 adds lambda x sum(abs(w)), whose slope is lambda for every non-zero weight, so a weight whose data slope at 0 is below lambda ends at exactly 0. The ranker applies L2 as AdamW weight decay 0.001, with no L2 term in the loss.

**Same pattern elsewhere.** A click model with millions of sparse features, most of them noise, uses L1 to keep only the useful ones. FTRL, an optimizer built for online logistic regression, uses L1 to give exact zeros (See A8.5.4). A model with large ID embedding tables can apply stronger L2 to the rows of rarely seen IDs (See B1.4.5). The general principle: the shape of the penalty's slope decides whether weights shrink in proportion or reach 0.

#### Check yourself

1. Take the weak weight with c = 0.05 and lambda = 0.2. Walk through where L2 and L1 each make it stop. Why does L1 hold it at exactly 0?
2. An ad-click model has 1 million sparse features, and the team needs a small model for serving. Most features are noise. L1 or L2, and why?
3. A team copies "L2 with lambda = 0.001" into the loss of a model trained with Adam. What happens to weights with small recent gradients, and what should they use instead?

<details><summary>Answers</summary>

1. L2: the total slope 2 x (w - 0.05) + 2 x 0.2 x w is 0 at w = 0.05 / 1.2 = 0.0417, so the weight shrinks and stays above 0. L1: the weight would stop at 0.05 - 0.1 = -0.05, which is past 0. Just above 0 the total slope is -0.1 + 0.2 = +0.1, so the update pushes the weight down. Just below 0 it is -0.1 - 0.2 = -0.3, so the update pushes it up. So the weight stays at exactly 0, because its data slope at 0, 0.1, is below lambda = 0.2.
2. L1. It sets the weights of features whose data slope at 0 is below lambda to exactly 0. Those features can then be removed, so the served model is smaller. L2 would keep every weight small but non-zero.
3. Adam divides the L2 gradient by the size of each weight's recent gradients. A weight with recent gradients of size 0.01 is shrunk 100 times harder than one with gradients of size 1. They should use AdamW with weight_decay, which applies the shrink after the division, evenly to every weight.

</details>

*Source: core B1.4 (L1/L2 Regularization; Production Regularization & Hyperparameter Tuning); core A5.4 (AdamW vs SGD with momentum); core B1.5 (AdamW); core A4.6 (L2 Normalization); review R01 #12, R02 #48.*

### B1.4.4 Early stopping, and combining the tools

**The question.** When should training stop? How do early stopping, dropout and L2 work together? And when is more regularization the wrong fix?

**Early stopping** ends training when the validation loss stops decreasing, and it keeps the weights from the best epoch. A **checkpoint** is a saved copy of the weights.

> EXAMPLE: The run from B1.4.1. After each epoch, the job measures both losses.
>
> | Epoch | Training loss | Validation loss | Change in validation loss | Early stopping |
> |---|---|---|---|---|
> | 1 | 0.50 | 0.52 | | lowest so far: save a checkpoint |
> | 2 | 0.40 | 0.48 | -0.04 | lowest so far: save a checkpoint |
> | 3 | 0.30 | 0.47 | -0.01 | lowest so far: save a checkpoint. Validation has almost stopped decreasing |
> | 4 | 0.20 | 0.51 | +0.04 | the rise confirms that training went too far |
> | 5 | 0.10 | 0.55 | +0.04 | a run that continues only memorizes more |

The mechanism has four steps.

1. After each epoch, the training job computes the loss on the validation data.
2. The job saves a checkpoint each time that loss is the lowest so far. Here it saves at epochs 1, 2 and 3.
3. The job stops training once the validation loss stops decreasing. The plateau at epoch 3, a change of only -0.01, is the signal. The rise at epoch 4 only confirms it.
4. The job keeps the best checkpoint, epoch 3 at 0.47, and not the last weights. The weights after epoch 5 score 0.55.

**In the ranker, the same rule sets the number of passes.** The ranker retrains weekly and makes one pass over its training window. The team measures the validation loss after each pass. Models with large ID embedding tables tend to overfit from the second pass on, because each row sees the same few examples again. This is called the one-epoch phenomenon (Zhang et al. 2022). A rise after pass 1 sets the number of passes at 1 (See A5.4.8).

**Three tools, three places.** The three tools are not three terms of one equation. Each acts at a different place in the training loop, as the figure shows.

<figure class="viz" id="viz-B1-4-4-places">
<svg viewBox="0 0 700 262" role="img" aria-label="The training loop of batch, forward pass, loss, backward pass and update, with dropout in the forward pass, an L2 term in the loss, weight decay in the update, and early stopping after each epoch on the validation loss">
<defs><marker id="arr-B1-4-4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="8" y="22" font-size="15" fill="var(--ink)">One training step, repeated for every batch</text>
<g fill="var(--panel)" stroke="var(--line)" stroke-width="1.5"><rect x="10" y="40" width="110" height="46" rx="6"/><rect x="150" y="40" width="110" height="46" rx="6"/><rect x="290" y="40" width="110" height="46" rx="6"/><rect x="430" y="40" width="110" height="46" rx="6"/><rect x="570" y="40" width="120" height="46" rx="6"/></g>
<g font-size="14" fill="var(--ink)" text-anchor="middle"><text x="65" y="68">batch of rows</text><text x="205" y="68">forward pass</text><text x="345" y="68">loss</text><text x="485" y="68">backward pass</text><text x="630" y="68">update</text></g>
<g stroke="var(--mute)" stroke-width="1.5" fill="none" marker-end="url(#arr-B1-4-4)"><path d="M120 63 H148"/><path d="M260 63 H288"/><path d="M400 63 H428"/><path d="M540 63 H568"/><path d="M630 86 V104 H65 V88"/></g>
<text x="540" y="120" text-anchor="middle" font-size="13" fill="var(--mute)">next batch</text>
<g font-size="13"><rect x="150" y="134" width="110" height="46" rx="6" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/><text x="205" y="153" text-anchor="middle" fill="var(--ink)">dropout</text><text x="205" y="171" text-anchor="middle" fill="var(--mute)">training only</text>
<rect x="290" y="134" width="110" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="345" y="153" text-anchor="middle" fill="var(--ink)">L2 term</text><text x="345" y="171" text-anchor="middle" fill="var(--mute)">added to the loss</text>
<rect x="570" y="134" width="120" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="630" y="153" text-anchor="middle" fill="var(--ink)">weight decay</text><text x="630" y="171" text-anchor="middle" fill="var(--mute)">in AdamW</text></g>
<g stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="4 3"><path d="M205 134 V86"/><path d="M345 134 V86"/><path d="M630 134 V86"/></g>
<rect x="10" y="200" width="680" height="50" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/>
<text x="22" y="221" font-size="14" fill="var(--ink)">After each epoch: early stopping, outside the loss. Measure the validation loss, save a checkpoint</text>
<text x="22" y="240" font-size="14" fill="var(--ink)">at each new lowest value, stop when it stops decreasing, and keep the best checkpoint.</text>
</svg>
<figcaption>Where each tool acts. Dropout changes the forward pass in training. An L2 term changes the loss; the ranker uses weight decay in the update instead. Early stopping is a decision made between epochs, from the validation loss.</figcaption>
</figure>

| Tool | Where it acts | The job only it does |
|---|---|---|
| L2, or weight decay | a term in the loss, or a shrink in the update (AdamW) | keeps the weights small, for a smooth model |
| Dropout | the forward pass, in training only | makes units redundant, so none relies on a particular other unit |
| Early stopping | a decision outside the loss | cuts training off before the memorizing phase |

They act at different places, so they stack, and the ranker uses all three. Dropout and L2 are complementary. Reduce the strength of each tool when the combination regularizes too strongly, instead of removing one. Removing one also removes the job that only it does.

> EXAMPLE: A teammate's ranker uses weight decay 0.01 and dropout 0.3, and it underfits. The teammate proposes to remove dropout. Instead, lower the weight decay back toward 0.001 and the dropout toward 0.2 (See A5.4.8).

**When regularization is the wrong fix: bias and variance.** Two kinds of error have names. **Bias** is the error that remains even with unlimited training data, because the model cannot represent the true pattern. **Variance** is how much the fitted model changes when it trains on another sample of the same data.

| | High bias, which is underfitting | High variance, which is overfitting |
|---|---|---|
| Training loss | high | low, still decreasing |
| Validation loss | high, close to the training loss | well above the training loss, and rising |
| Cause | the model is too small, features are missing, or regularization is too strong | the model fits noise in the training rows: too large for the data, or too little regularization |
| Fix | a larger model, better features (such as crosses), less L2 or dropout, longer training | more data, more L2 or dropout, early stopping, a smaller model |

More capacity usually lowers bias and raises variance, and regularization does the reverse. So a fix for one can cause the other. Read both curves after each change. "High" also needs a reference. Click labels are noisy, so even a perfect model's log loss is above 0. Compare with the previous model, or with a larger model on the same data. A training loss that a larger model lowers shows bias.

**The rule.** Save a checkpoint at each new lowest validation loss, stop when the validation loss stops decreasing, and keep the best checkpoint. Use early stopping, dropout and L2 together. If they regularize too strongly, reduce each one. Before adding regularization, read the gap: regularize a large gap, and add capacity when both losses are high and close.

**What goes wrong.**

- **Keeping the last weights.** In the example, the weights after epoch 5 score 0.55 on validation, against 0.47 for the epoch 3 checkpoint.
- **Regularizing a high-bias model.** Regularization adds bias, so the model gets worse.
- **Removing a tool instead of reducing it.** No other tool does its job, so that job is lost.
- **Reading drift as overfitting.** A gap that appears only on recent days can be concept drift, which needs retraining on recent data (See A2.5.4).

> KEY: Early stopping saves a checkpoint at each new lowest validation loss, stops at the plateau, and keeps the best checkpoint: epoch 3 at 0.47. L2 or weight decay, dropout and early stopping act at three different places, so they stack. When they regularize too strongly, reduce each one. High bias needs more capacity, and more regularization makes it worse.

**Same pattern elsewhere.** An image classifier trained for many epochs uses the same checkpoint rule. The ranker's tuning recipe follows the bias and variance split: both losses high means a wider or deeper network, and training loss far below validation loss means more weight decay, dropout or a smaller network (See A5.4.8). The general principle: read the training and validation curves first, then pick the tool that matches what they show.

#### Check yourself

1. A run gives validation losses 0.60, 0.52, 0.50, 0.49 and 0.53 over five epochs. Walk through early stopping: at which epochs does it save a checkpoint, where is the plateau, and which checkpoint does it keep?
2. An image classifier has training loss 0.90 and validation loss 0.92. A larger model on the same data reaches a training loss of 0.50. The team adds dropout 0.5. What happens, and what should they do?
3. Why does the ranker make one pass over its weekly window instead of several?

<details><summary>Answers</summary>

1. Each of epochs 1 to 4 sets a new lowest value, so the job saves a checkpoint at each one. The decreases are 0.08, 0.02 and 0.01, so validation has almost stopped decreasing by epoch 4. At epoch 5 it rises to 0.53, which confirms the plateau. The job keeps the epoch 4 checkpoint, at 0.49.
2. Both losses are high and close together, and a larger model lowers the training loss. That shows high bias. Dropout adds bias, so the model gets worse. They should use a larger model or better features, and less regularization.
3. Models with large ID embedding tables tend to overfit from the second pass on, because each row sees the same few examples again. The team measured validation after each pass, and it rose after pass 1. So early stopping, applied to passes, sets the number at 1.

</details>

*Source: core B1.4 (Detecting Overfitting; Early Stopping; How They Combine; Dropout; Bias and Variance: Underfitting and Overfitting by Name); core A5.4 (Warm-up and cosine decay in steps over one pass; Tuning strategy: overfitting and underfitting); qa Q16; review R02 #47.*

### B1.4.5 Counting parameters, and model size vs data size

**The question.** How many parameters does a model have, and where do they sit in a recommender? Must a model have fewer parameters than training rows?

A **parameter** is one number that training updates: a weight or a bias. A layer **Linear(a, b)** takes a inputs and gives b outputs. Each output has one weight per input, plus one bias.

> EXAMPLE: Linear(3, 2), a layer with 3 inputs and 2 outputs.
>
> | Part | Count |
> |---|---|
> | Weights: one per input-output pair | 3 x 2 = 6 |
> | Biases: one per output | 2 |
> | Parameters | 6 + 2 = 8 |

So Linear(a, b) has a x b + b parameters. Counting a whole model takes four steps.

1. For each Linear layer, multiply the inputs by the outputs, and add the outputs.
2. Add up the layers. The ranker's deep path, 300 -> 1,024 -> 512 -> 256 -> 128, gives the table below.
3. For each embedding table, multiply the rows by the dimension. An embedding table has no bias.
4. Compare the totals to see where the parameters sit.

| Layer | a x b + b | Parameters |
|---|---|---|
| 300 -> 1,024 | 300 x 1,024 + 1,024 | 308,224 |
| 1,024 -> 512 | 1,024 x 512 + 512 | 524,800 |
| 512 -> 256 | 512 x 256 + 256 | 131,328 |
| 256 -> 128 | 256 x 128 + 128 | 32,896 |
| Deep path total | | 997,248, about 1M |

The cross path stores 6 layers of two 300 x 32 tables: 115,200 weights (See A5.3.6). So the deep and cross networks together hold 1,112,448, about 1.1M. The three heads add only 2,574: 428 + 1 for each binary head, and 428 x 4 + 4 for the 4-class head.

**Most parameters are embeddings.** The creator_id table has 50M rows of 64 numbers: 50M x 64 = 3.2B parameters (See A3.2.3). That is 3.2B / 1.1M, about 2,900 times the deep and cross networks together.

**Most compute is in the dense layers.** A dense layer multiplies every input by its weight for every example. So the deep path does 995,328 multiplications per example, one per weight. A lookup copies one 64-number row from the table and multiplies nothing (See A5.7.2). The figure compares the two.

<figure class="viz" id="viz-B1-4-5-params">
<div class="ctl"><button type="button" data-k="p">Parameters</button><button type="button" data-k="m">Multiplications per example</button></div>
<svg viewBox="0 0 700 220" role="img" aria-label="The creator_id embedding table and the ranker's deep path compared on a logarithmic scale, by parameters or by multiplications per example"></svg>
<figcaption>Logarithmic scale: each grid line is 10 times the one before. The creator_id table holds about 3,200 times as many parameters as the deep path, and it does no multiplication. The deep path does about one multiplication per weight for every example.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-4-5-params'),svg=f.querySelector('svg'),bs=[...f.querySelectorAll('button')];
const D={p:{t:'Parameters: the table holds most of them.',v:[3.2e9,997248],l:['3,200,000,000','997,248']},m:{t:'Multiplications per example: the dense layers do all of them.',v:[0,995328],l:['0: a lookup copies one row of 64 numbers','995,328']}};
const N=['creator_id table, 50M x 64','deep path, 4 layers'],X0=230,PX=36;let k='p';
const draw=()=>{const d=D[k];
let g=`<text x="8" y="22" font-size="15" fill="var(--c2)">${d.t}</text>`;
for(let e=0;e<=10;e+=2){const x=X0+e*PX;g+=`<line x1="${x}" y1="40" x2="${x}" y2="176" stroke="var(--line)"/><text x="${x}" y="194" text-anchor="middle" font-size="13" fill="var(--mute)">${e===0?'1':'1e'+e}</text>`}
d.v.forEach((v,i)=>{const y=58+i*62,w=v>0?Math.log10(v)*PX:0,c=i?'var(--c1)':'var(--c3)';
g+=`<text x="8" y="${y+22}" font-size="13" fill="var(--ink)">${N[i]}</text>`;
if(w>0)g+=`<rect x="${X0}" y="${y}" width="${w.toFixed(1)}" height="34" rx="3" fill="${c}" fill-opacity="0.6"/>`;
g+=`<text x="${(X0+(w>0?w+8:8)).toFixed(1)}" y="${y+22}" font-size="13" fill="var(--ink)">${d.l[i]}</text>`});
g+=`<text x="8" y="214" font-size="13" fill="var(--mute)">The cross path (115,200 weights) and the heads (2,574) are left out; they would not change the picture.</text>`;
svg.innerHTML=g;bs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k)))};
bs.forEach(b=>b.addEventListener('click',()=>{k=b.dataset.k;draw()}));draw()})();
</script>
</figure>

**No fixed rule says parameters must be fewer than training rows.** The system logs 100M+ interactions per day (See A2.1.1). So a month gives about 3B training rows, fewer than the creator table's 3.2B parameters. The table still trains. An embedding row is updated only by the training rows that contain its ID. So the table is 50M separate problems of 64 numbers each, and each problem has its own data.

**The useful check is training rows per ID.**

| | Value |
|---|---|
| Interactions per day | 100M |
| Creators, one row each | 50M |
| Training rows per creator per day, on average | 100M / 50M = 2 |
| Training rows per creator in a month, on average | about 60 |

The average hides a wide spread. A popular creator gets far more rows than an obscure one. A row trained by only a handful of rows stays close to its random start. Three fixes exist:

- **A minimum count.** IDs seen fewer times than the minimum share one row, or a hashed row (See A3.2.1).
- **A smaller dimension**, so each row has fewer numbers to learn (See A3.2.3).
- **Stronger L2 on the embeddings** (See B1.4.3).

**Dense layers do follow a size-data trade-off.** A larger dense model needs more data to reach its quality. Scaling laws measure that trade-off against compute, parameters and data (See A5.7.1).

**The rule.** Count Linear(a, b) as a x b + b, and an embedding table as rows x dimension. Expect the embedding tables to hold most parameters and the dense layers to do most compute. Check training rows per ID for each table. Read overfitting from the gap between training and validation loss, not from a parameter count (See B1.4.1).

**What goes wrong.**

- **Judging overfitting by the parameter count.** "3.2B parameters and only 3B rows, so the model must overfit" is wrong. The table trains, because each row has its own data. Only the training and validation curves show overfitting.
- **Ignoring rows per ID.** An obscure creator's row gets only a few updates, so it stays near its random start. That row then gives the model a near-random input for every video by that creator.
- **Sizing compute by parameters.** Growing the creator table to more rows adds parameters but almost no compute per example, because a lookup multiplies nothing (See A5.7.2).

> KEY: Linear(a, b) has a x b + b parameters, so the ranker's deep path has 997,248. The creator_id table has 50M x 64 = 3.2B, about 2,900 times the dense networks. So most parameters are embeddings, and most compute is dense. There is no rule of fewer parameters than rows. The useful check is rows per ID: 2 per creator per day on average.

**Same pattern elsewhere.** A music app with 10M songs and a 32-number embedding per song has 320M parameters in that table alone. The general principle: count where the parameters sit, then check how many training rows reach each part.

#### Check yourself

1. Count the parameters of Linear(256, 128), step by step, and of an embedding table with 1M rows of 32 numbers. Which of the two does more multiplications per example?
2. A music app has 10M songs, each with a 32-number embedding, and it logs 50M plays a day. A colleague says: "320M parameters and only 50M rows a day, so the model must overfit." What do you check instead, and what is the average for a song?
3. The creator_id table holds about 2,900 times the parameters of the dense networks. Why does it add almost no compute per example?

<details><summary>Answers</summary>

1. Linear(256, 128) has 256 x 128 = 32,768 weights and 128 biases, so 32,896 parameters. The table has 1M x 32 = 32M parameters and no bias. The Linear layer does more multiplications: 32,768 per example, one per weight. The table does none, because a lookup copies one row.
2. Check training rows per ID, and the gap between training and validation loss. Each song's row is trained only by the plays of that song. On average a song gets 50M / 10M = 5 rows a day. Popular songs get far more, and rare songs far fewer. For the rare ones, use a minimum count with a shared or hashed row, a smaller dimension, or stronger L2.
3. An embedding layer only looks up one 64-number row per ID and copies it. It does no multiplication. The dense layers multiply every input by a weight for every example, so they do the compute.

</details>

*Source: core B1.4 (Counting Parameters, and Model Size vs Data Size); core A5.3 (Efficiency: low-rank factorization, why low rank works, layer count and rank; Architecture Design: 300->1024->512->256->128); core A5.7 (Sparse Scaling vs Dense Scaling; Scaling Laws); review R02 #46.*

#### What to remember

- The signature of overfitting: training loss keeps decreasing while validation loss stops decreasing, then rises. Keep the checkpoint with the lowest validation loss: epoch 3, at 0.47, in the example.
- L2 acts in the loss, dropout in the forward pass during training, and early stopping outside the loss. Because they act in different places, they stack.
- Dropout with p = 0.3 sets about 307 of 1,024 units to 0 at each step. Inverted dropout divides the kept units by 1 - p in training, so the test code needs no correction, and `model.eval()` turns dropout off.
- L2's push is 2 x lambda x weight, so it shrinks with the weight and small weights stay above 0. L1 pushes every non-zero weight by lambda, so a weight whose data gradient is smaller than lambda ends at exactly 0, and L1 selects features.
- A rising validation loss can also be concept drift. Score a held-out slice from the training period: an overfit model is bad there too, and a drifted model is not. Drift needs retraining on recent data, not more regularization.
- High bias (both losses high and close) needs more capacity, and regularization makes it worse. High variance (a large gap) needs more regularization or data. Reduce each one when dropout and weight decay together regularize too strongly.
- Linear(a, b) has a x b + b parameters: the deep path has 997,248. The creator_id table has 50M x 64 = 3.2B, so most parameters are embeddings and most compute is dense. Check training rows per ID, 2 per creator per day on average, not parameters against rows.

## B1.5 Optimizers

How does each optimizer turn a gradient into a weight change? Backpropagation gives every weight a gradient (See B1.1.1), and B1.3 kept that gradient in a usable range. Step 3 still has to decide how far to move each weight. Plain gradient descent moves every weight by the learning rate times its gradient. Momentum and Adam keep running averages for each weight, so the same gradient can give a different step. This module feeds the same gradients to each optimizer and compares the steps. It comes after B1.4 because AdamW changes where the weight penalty of B1.4 is applied: in the update, instead of in the loss. It ends with Adagrad and RMSProp, and with the reason the ranker trains its embedding tables with a different optimizer from its dense layers.

### B1.5.1 Gradient descent and momentum

**The question.** Plain gradient descent moves each weight by the learning rate times its gradient. What does momentum add to that rule, and when does it help?

An **optimizer** is the rule of Step 3: it turns each weight's gradient into a step (See B1.1.1). **Plain gradient descent** is the simplest rule: `weights = weights - lr * gradient`. So the step is always lr x gradient. **SGD with momentum** keeps one extra number per weight, the **velocity**, which carries past gradients into the current step.

> EXAMPLE: One weight, a fixed learning rate lr, and momentum 0.9. Two gradient patterns over five steps. Each step is given in units of lr.
>
> | Step | 1 | 2 | 3 | 4 | 5 |
> |---|---|---|---|---|---|
> | Gradient, same direction | 1 | 1 | 1 | 1 | 1 |
> | Plain gradient descent: step | 1 | 1 | 1 | 1 | 1 |
> | Momentum: velocity, which is the step | 1 | 1.9 | 2.71 | 3.44 | 4.10 |
> | Gradient, direction flips | 1 | -1 | 1 | -1 | 1 |
> | Plain gradient descent: step | 1 | -1 | 1 | -1 | 1 |
> | Momentum: velocity, which is the step | 1 | -0.1 | 0.91 | -0.18 | 0.84 |

Momentum runs four steps for each weight at each update.

```
velocity = 0.9 * velocity + gradient     # momentum 0.9 is typical
weights  = weights - lr * velocity
```

1. Backpropagation gives this step's gradient.
2. The optimizer multiplies the stored velocity by the momentum coefficient, 0.9. So 90% of the old velocity stays, and each older gradient counts a little less at each step.
3. It adds the new gradient to the velocity, and moves the weight by lr x velocity.
4. It stores the velocity for the next step. That is one extra number per weight.

**Agreeing gradients add up.** With gradient 1 at every step, the velocity grows 1, 1.9, 2.71, 3.44 and approaches 10. It stops growing where 0.9 x v + 1 = v, which is v = 1 / (1 - 0.9) = 10. So momentum speeds up where the gradients agree, up to 10 times the plain step.

**Flipping gradients cancel.** With gradients 1, -1, 1, -1, each new gradient mostly cancels the stored velocity. The steps settle near +0.53 and -0.53, about half of plain gradient descent's full step. So momentum damps the back-and-forth movement. Move the slider to change the momentum coefficient.

<figure class="viz" id="viz-B1-5-1-momentum">
<div class="ctl"><label for="B151b">Momentum coefficient</label><input type="range" id="B151b" min="0" max="3" step="1" value="2"><output id="B151o"></output></div>
<svg viewBox="0 0 700 300" role="img" aria-label="Momentum velocity over 30 steps for agreeing gradients and for flipping gradients, at the chosen momentum coefficient"></svg>
<figcaption>Each dot is the velocity at one step, which is the step size in units of lr. Left: the gradient is 1 at every step. Right: the gradient flips between 1 and -1. Dashed lines mark the values that the velocity approaches. Plain gradient descent is the coefficient 0.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-5-1-momentum'),svg=f.querySelector('svg'),r=f.querySelector('#B151b'),o=f.querySelector('#B151o');
const BS=[0,0.5,0.9,0.99],N=30,fm=v=>String(+v.toFixed(2));
const panel=(x0,w,vals,lo,hi,lims,c,title,ticks)=>{const y0=262,y1=78,px=i=>x0+i*w/(N-1),py=v=>y0-(v-lo)*(y0-y1)/(hi-lo);
let g=`<text x="${x0}" y="68" font-size="14" fill="var(--ink)">${title}</text>`;
ticks.forEach(t=>{g+=`<line x1="${x0}" y1="${py(t).toFixed(1)}" x2="${x0+w}" y2="${py(t).toFixed(1)}" stroke="${t===0?'var(--mute)':'var(--line)'}"/><text x="${x0-6}" y="${(py(t)+4).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--mute)">${t}</text>`});
lims.forEach(l=>{if(l<=hi&&l>=lo)g+=`<line x1="${x0}" y1="${py(l).toFixed(1)}" x2="${x0+w}" y2="${py(l).toFixed(1)}" stroke="var(--c2)" stroke-width="1.5" stroke-dasharray="6 4"/>`});
g+=`<path d="${vals.map((v,i)=>(i?'L':'M')+px(i).toFixed(1)+' '+py(v).toFixed(1)).join(' ')}" stroke="${c}" stroke-width="1.5" fill="none" stroke-opacity="0.6"/>`+vals.map((v,i)=>`<circle cx="${px(i).toFixed(1)}" cy="${py(v).toFixed(1)}" r="3" fill="${c}"/>`).join('');
g+=`<text x="${x0}" y="286" font-size="13" fill="var(--mute)">step 1</text><text x="${x0+w}" y="286" text-anchor="end" font-size="13" fill="var(--mute)">step ${N}</text>`;return g};
const draw=()=>{const b=BS[+r.value];o.textContent=b;
const ag=[],fl=[];let v=0,u=0;for(let i=0;i<N;i++){v=b*v+1;ag.push(v);u=b*u+(i%2?-1:1);fl.push(u)}
const la=1/(1-b),lf=1/(1+b);
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">Coefficient ${b}: agreeing gradients approach ${fm(la)} x the plain step${la>30?' ('+fm(ag[N-1])+' at step 30)':''}.</text>
<text x="8" y="44" font-size="15" fill="var(--c2)">Flipping gradients settle near +${fm(lf)} and -${fm(lf)}${b===0.99?'; at 0.99 that takes hundreds of steps':''}.</text>`;
g+=panel(60,270,ag,0,30,[la],'var(--c1)','gradient 1, 1, 1, ...',[0,10,20,30]);
g+=panel(410,270,fl,-1.1,1.1,[lf,-lf],'var(--c3)','gradient 1, -1, 1, ...',[-1,0,1]);
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

| Momentum coefficient | Agreeing gradients approach | Flipping gradients settle near |
|---|---|---|
| 0, plain gradient descent | 1 | +1 and -1 |
| 0.5 | 2 | +0.67 and -0.67 |
| 0.9, typical | 10 | +0.53 and -0.53 |
| 0.99 | 100 | +0.50 and -0.50 |

**A second form of the same rule.** Some texts write momentum with the learning rate inside the velocity:

```
velocity = 0.9 * velocity + lr * gradient
W        = W - velocity
```

Both forms give the same steps while the learning rate is constant. Under a schedule they differ. This form applies each step's lr as the gradient enters the velocity. Take gradient 1 at two steps, with lr 0.1 at step 1 and 0.01 at step 2. The first form gives a second step of 0.01 x 1.9 = 0.019. The second form gives 0.9 x 0.1 + 0.01 x 1 = 0.1, because the old velocity keeps its old lr.

**The rule.** Plain gradient descent stores nothing and uses one learning rate for every weight. Momentum 0.9 adds one number per weight. It speeds up steps where the gradients agree and damps them where the gradients flip. It still uses one learning rate for every weight.

**What goes wrong.**

- **Plain gradient descent is slow and oscillates.** With gradient 0.1 every step is only 0.1 lr. With a flipping gradient the weight moves back and forth by a full step each time, and it can stop making progress.
- **Momentum needs more tuning.** It adds a coefficient to tune, and the velocity can carry a weight past a change of direction. With gradient 1, 1, 1 and then -1, the fourth velocity is 0.9 x 2.71 - 1 = 1.44, so the weight keeps moving in the old direction after the gradient has flipped.
- **One learning rate for all weights.** A popular video's embedding row gets a gradient in almost every batch, and a rare video's row only now and then. At a learning rate tuned for the frequent rows, the rare rows learn slowly (See A5.4.8). Adam and Adagrad give each weight its own step size (See B1.5.2, B1.5.4).

> KEY: Plain gradient descent steps lr x gradient. Momentum keeps a velocity per weight: velocity = 0.9 x velocity + gradient. Agreeing gradients add up toward 10 times the plain step, and flipping gradients settle near 0.53 of it. Both use one learning rate for every weight.

**Same pattern elsewhere.** Adam keeps the same kind of running average, m, as an average instead of a sum (See B1.5.2). The linear scaling rule for large batches is stated for SGD with momentum (See B1.6.2). The general principle: an average of recent gradients keeps the directions they agree on and cancels the ones that flip.

#### Check yourself

1. Momentum 0.9, gradients 1, 1, 1 and then -1. Walk through the velocity at each of the four steps. In which direction does the weight move at step 4?
2. An optimizer for a physics simulation moves a parameter back and forth: the gradient flips sign at every step. By how much does momentum 0.9 shrink the steps, compared with plain gradient descent? And momentum 0.5?
3. A schedule drops the learning rate from 0.1 to 0.01 after step 1, and the gradient is 1 at both steps. What is the second step in each form of momentum?

<details><summary>Answers</summary>

1. Step 1: velocity 1. Step 2: 0.9 x 1 + 1 = 1.9. Step 3: 0.9 x 1.9 + 1 = 2.71. Step 4: 0.9 x 2.71 - 1 = 1.44. The velocity is still positive, so the weight keeps moving in the old direction, by 1.44 lr, although the gradient has flipped.
2. With momentum 0.9 the steps settle near 0.53 of the plain step, about half. With momentum 0.5 they settle near 0.67 of it. A larger coefficient keeps more of the old velocity, so it cancels more of each flip.
3. First form: velocity = 0.9 x 1 + 1 = 1.9, and the step is 0.01 x 1.9 = 0.019. Second form: velocity = 0.9 x 0.1 + 0.01 x 1 = 0.1, so the step is 0.1. The second form keeps the old step's lr inside the velocity.

</details>

*Source: core B1.5 (Optimization Algorithms: Simple Gradient Descent; SGD with Momentum; Optimization: Gradient Descent Variants; Adagrad, RMSProp, and Choosing an Optimizer); core A5.4 (AdamW vs SGD with momentum); qa Q18; review R01 #12.*

### B1.5.2 Adam


**The question.** Backpropagation gives every weight a gradient. How does each optimizer turn that gradient into an actual step?

An optimizer is the rule of Step 3 (See B1.1.1). The figure feeds the same gradients to three optimizers so their steps can be compared.

> EXAMPLE: Three gradient patterns for one weight, each over 8 steps.
>
> | Pattern | Gradient at steps 1, 2, 3, ... |
> |---|---|
> | Same direction | 1, 1, 1, ... |
> | Same direction, smaller | 0.1, 0.1, 0.1, ... |
> | Direction flips | 1, -1, 1, -1, ... |

**1. Plain gradient descent:** `weights = weights - lr * gradient`.

- The step is lr x gradient: 1 lr for gradient 1, 0.1 lr for gradient 0.1.
- A flipping gradient moves the weight back and forth by a full step each time.
- Simple, but slow, it oscillates, and it can stop making progress. Modern systems rarely use it.

**2. SGD with momentum:** keeps a velocity per weight, a running sum of past gradients.

```
velocity = 0.9 * velocity + gradient     # momentum 0.9 is typical
weights  = weights - lr * velocity
```

- **Agreeing gradients add up.** The velocity grows 1, 1.9, 2.71, 3.44, toward 10, because 1 / (1 - 0.9) = 10. So it speeds up where gradients agree.
- **Flipping gradients cancel.** The velocity goes 1, -0.1, 0.91, -0.18, and steps settle at about +0.53 and -0.53, about half of plain gradient descent's. So it damps oscillation.
- Faster and smoother than plain gradient descent, but needs more tuning. Traditional production systems used it.

**3. Adam:** keeps two running averages per weight.

```
Initialize: m = 0, v = 0, beta1 = 0.9, beta2 = 0.999
For each batch t = 1, 2, 3, ...:
  m     = 0.9 * m + 0.1 * gradient          # running mean of the gradient
  v     = 0.999 * v + 0.001 * gradient^2    # running mean of the squared gradient
  m_hat = m / (1 - 0.9^t)                   # bias correction
  v_hat = v / (1 - 0.999^t)                 # bias correction
  weights = weights - lr * m_hat / (sqrt(v_hat) + eps)
```

- m is like momentum's velocity, but an average instead of a sum. v measures how large this weight's gradients have been recently.
- **Each step is the weight's recent gradient divided by its own recent gradient size.** Gradient 1 gives a step of 1 lr. Gradient 0.1 also gives 1 lr, while plain gradient descent and momentum step 10 times less. A flipping gradient keeps m near 0, so steps become small.

<figure class="viz" id="viz-B1-5-2-steps">
<div class="ctl"><button type="button" id="b215a">Same direction, gradient 1</button><button type="button" id="b215b">Same direction, gradient 0.1</button><button type="button" id="b215c">Direction flips, gradient 1</button></div>
<svg viewBox="0 0 700 340" role="img" aria-label="The step that each optimizer takes at each of 8 steps for the chosen gradient pattern, in units of the learning rate"></svg>
<figcaption>Each bar is one step, in units of the learning rate lr. Bars above the line move the weight one way, and bars below move it back. All three rows use the same vertical scale.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-5-2-steps'),svg=f.querySelector('svg');
const PAT={a:{g:t=>1,n:'Same direction, gradient 1'},b:{g:t=>0.1,n:'Same direction, gradient 0.1'},c:{g:t=>t%2?1:-1,n:'Direction flips, gradient 1'}},T=8;
const B={a:f.querySelector('#b215a'),b:f.querySelector('#b215b'),c:f.querySelector('#b215c')};
const run=gf=>{const gd=[],mo=[],ad=[];let v=0,m=0,s=0;for(let t=1;t<=T;t++){const g=gf(t);gd.push(g);v=0.9*v+g;mo.push(v);m=0.9*m+0.1*g;s=0.999*s+0.001*g*g;ad.push((m/(1-Math.pow(0.9,t)))/(Math.sqrt(s/(1-Math.pow(0.999,t)))+1e-8))}return[gd,mo,ad]};
const ROWS=[['Plain gradient','descent','lr x gradient'],['SGD with','momentum','lr x velocity'],['Adam','','lr x m_hat / sqrt(v_hat)']],Z=[122,222,312],U=14;
const fm=v=>(Math.abs(v)<0.005?0:v).toFixed(2);
let cur='a';
const draw=()=>{const res=run(PAT[cur].g);
let body='';ROWS.forEach((rw,j)=>{const z=Z[j];
body+=`<text x="8" y="${z-14}" font-size="14" font-weight="700" fill="var(--ink)">${rw[0]}</text>${rw[1]?`<text x="8" y="${z+3}" font-size="14" font-weight="700" fill="var(--ink)">${rw[1]}</text>`:''}<text x="8" y="${rw[1]?z+22:z+3}" font-size="13" fill="var(--mute)">${rw[2]}</text>`;
body+=`<line x1="190" y1="${z}" x2="690" y2="${z}" stroke="var(--mute)"/>`;
res[j].forEach((v,i)=>{const x=206+i*62,h=Math.abs(v)*U,y=v>=0?z-h:z;
body+=`<rect x="${x}" y="${y.toFixed(1)}" width="34" height="${Math.max(h,0.8).toFixed(1)}" fill="${j===1?'var(--c1)':j===2?'var(--c2)':'var(--c3)'}" fill-opacity="0.7"/>`;
body+=`<text x="${x+17}" y="${(v>=0?z-h-5:z+h+15).toFixed(1)}" text-anchor="middle" font-size="13" fill="var(--ink)">${fm(v)}</text>`})});
const st=[...Array(T)].map((_,i)=>`<text x="${223+i*62}" y="66" text-anchor="middle" font-size="13" fill="var(--mute)">step ${i+1}</text>`).join('');
svg.innerHTML=`<text x="8" y="22" font-size="15" fill="var(--ink)">${PAT[cur].n}. Step 8, in units of lr:</text>
<text x="8" y="44" font-size="15" fill="var(--c2)">plain gradient descent ${fm(res[0][T-1])}, momentum ${fm(res[1][T-1])}, Adam ${fm(res[2][T-1])}</text>${st}${body}`;
Object.keys(B).forEach(k=>B[k].setAttribute('aria-pressed',String(k===cur)))};
Object.keys(B).forEach(k=>B[k].addEventListener('click',()=>{cur=k;draw()}));draw()})();
</script>
</figure>

- **Why this suits a recommender.** A popular video's embedding row gets a gradient in almost every batch; a rare video's row only now and then. One learning rate can't suit both. Adam scales each row's step by its own gradients, so a rare row gets a full-size step when it does get a gradient. But dense Adam also moves a row that is absent from the batch, because its m from earlier batches is not 0. And AdamW's decay shrinks every row at every step. So the ranker's embedding tables use row-wise Adagrad instead (See B1.5.4, A5.4.8).

**Bias correction.** m and v start at 0, so early on both are too small, by different amounts. At t = 1 with gradient g:

| | m | sqrt(v) | Step m / sqrt(v) |
|---|---|---|---|
| Without correction | 0.1 x g (0.1 of the true value) | 0.0316 x abs(g) (0.0316 of the true value) | 0.1 / 0.0316 = 3.16, too large |
| With correction (divide by 1 - beta^t) | g | abs(g) | 1.00 |

So the zero start makes the first step too large, not too small. The correction fades as t grows, because 0.9^t and 0.999^t approach 0.

**Epsilon.** eps is 1e-8 by default and goes outside the square root: sqrt(v_hat) + eps. It sets a floor, so a weight with v_hat = 0 doesn't divide by 0.

> PITFALL: Writing sqrt(v_hat + eps), with eps inside the root. The floor becomes sqrt(1e-8) = 1e-4, 10,000 times larger. For a weight whose gradients are about 0.000001, the step drops from about 1 lr to about 0.01 lr.

**Which one to use**

| Optimizer | Numbers stored per weight |
|---|---|
| Plain gradient descent | none |
| SGD with momentum | 1: the velocity |
| Adam | 2: m and v |

- **The ranker uses AdamW for its dense layers**: Adam with weight decay applied outside the division by sqrt(v_hat) (See A5.4.8). Adam works with little tuning and converges fast. The embedding tables use row-wise Adagrad with no weight decay (See B1.5.4).

> FIXED: Earlier notes said the ranker uses AdamW for the whole model, and that a rare embedding row keeps up under it. Dense AdamW multiplies every row by (1 - lr x weight_decay) at every step, gradient or not, and it moves absent rows on their old m. The rarest IDs are absent most often, so they shrink most. So the ranker splits: AdamW for the dense layers, row-wise Adagrad for the tables.
- **Its cost is memory.** Two extra numbers per weight: for a 128 GB embedding table, about 256 GB.

#### Check yourself

1. Walk through Adam's first step for a weight with gradient 0.5: m, v, the uncorrected step and the corrected step.
2. A common word's embedding gets gradient 10 at every step, a rare word's gets 0.01. Compare their steps under SGD at one learning rate, and under Adam.

<details><summary>Answers</summary>

1. m = 0.1 x 0.5 = 0.05, v = 0.001 x 0.25 = 0.00025. Uncorrected: 0.05 / 0.0158 = 3.16 lr. Corrected: m_hat = 0.5, v_hat = 0.25, sqrt 0.5, so 0.5 / 0.5 = 1.00 lr. The 3.16 doesn't depend on the gradient's size.
2. SGD: 10 lr and 0.01 lr, 1,000 times apart. Adam: m_hat / sqrt(v_hat) is 1 for both, so both step about 1 lr.

</details>

*Source: core B1.5 (Optimization Algorithms: Simple Gradient Descent; SGD with Momentum; Adam; Note on epsilon placement); core B1.5 (Optimization: Gradient Descent Variants; AdamW; Adagrad, RMSProp, and Choosing an Optimizer); core A5.4 (AdamW vs SGD with momentum; This ranker's optimizer split); qa Q18; review R01 #12.*

### B1.5.3 AdamW: weight decay outside the division

**The question.** Why does AdamW apply weight decay as a separate term, instead of adding an L2 penalty to the loss? What goes wrong when plain Adam gets an L2 term?

Adam divides each weight's step by sqrt(v_hat), the size of that weight's recent gradients (See B1.5.2). So a gradient of 1 and a gradient of 0.01 both give a step of about 1 lr. **Weight decay** shrinks every weight a little toward 0 at each update. An L2 term in the loss does the same through the gradient: its slope is 2 x lambda x w (See B1.4.3).

> EXAMPLE: Two weights, both equal to 1.0. Weight A gets gradients of size about 1, so its sqrt(v_hat) is about 1. Weight B gets gradients of size about 0.01, so its sqrt(v_hat) is about 0.01. The L2 term uses lambda = 0.001, so its gradient is 2 x 0.001 x 1.0 = 0.002 for both. AdamW uses weight_decay = 0.002, the value that matches lambda = 0.001 under plain gradient descent.
>
> | | Weight A | Weight B |
> |---|---|---|
> | sqrt(v_hat) | about 1 | about 0.01 |
> | Step from the data gradient | about 1 lr | about 1 lr |
> | Decay step, Adam + L2: 0.002 / sqrt(v_hat) | 0.002 lr | 0.2 lr |
> | Decay step, AdamW: weight_decay x W | 0.002 lr | 0.002 lr |

**Adam with L2, step by step.**

1. The loss contains lambda x sum(w^2). Backpropagation returns the data gradient plus the L2 gradient, 0.002 for both weights.
2. Adam updates m and v from this total gradient.
3. Adam divides by sqrt(v_hat) + eps, and the L2 part is divided too. Weight A's decay step stays 0.002 lr. Weight B's becomes 0.002 / 0.01 = 0.2 lr.
4. So weight B is shrunk 100 times harder than weight A. A's decay is 0.2% of its data step, and B's is 20%.

The rule behind the numbers: weights with large gradients get almost no regularization, and weights with small gradients get too much.

**AdamW, step by step.**

1. The loss has no L2 term. Backpropagation returns the data gradient only.
2. AdamW computes Adam's step from it: lr x m_hat / (sqrt(v_hat) + eps).
3. AdamW subtracts a separate decay, lr x weight_decay x W. This term is not divided by sqrt(v_hat).
4. So two weights of the same size shrink by the same amount, 0.002 lr for A and for B.

```
W = W - lr * m_hat / (sqrt(v_hat) + eps) - lr * weight_decay * W
```

"Decoupled" weight decay means this: the decay is kept apart from Adam's division. The regularization is then predictable and the same across weights. Move the slider to change the size of a weight's recent gradients.

<figure class="viz" id="viz-B1-5-3-decay">
<div class="ctl"><label for="B153s">Recent gradient size, sqrt(v_hat)</label><input type="range" id="B153s" min="0" max="4" step="1" value="1"><output id="B153o"></output></div>
<svg viewBox="0 0 700 250" role="img" aria-label="Decay step of one weight equal to 1.0 under Adam with L2 and under AdamW, against its data step, for the chosen recent gradient size, on a logarithmic scale"></svg>
<figcaption>One weight equal to 1.0, lambda = 0.001 (so the L2 gradient is 0.002), and AdamW weight_decay = 0.002. Logarithmic scale: each grid line is 10 times the one before. The data step is about 1 lr at any gradient size, because Adam divides it by sqrt(v_hat).</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-5-3-decay'),svg=f.querySelector('svg'),r=f.querySelector('#B153s'),o=f.querySelector('#B153o');
const S=[0.001,0.01,0.1,1,10],X0=250,PX=70,lx=v=>X0+(Math.log10(v)+4)*PX;
const fm=v=>v>=0.01?String(+v.toPrecision(3)):String(+v.toPrecision(2));
const draw=()=>{const s=S[+r.value],l2=0.002/s,wd=0.002;o.textContent=s;
const rows=[['data step, both',1,'var(--mute)'],['decay step, Adam + L2',l2,'var(--c2)'],['decay step, AdamW',wd,'var(--c1)']];
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">sqrt(v_hat) = ${s}: Adam + L2 shrinks this weight by 0.002 / ${s} = ${fm(l2)} lr per step.</text>
<text x="8" y="44" font-size="15" fill="var(--c2)">That is ${fm(100*l2)}% of its data step. AdamW shrinks it by 0.002 lr at every gradient size.</text>`;
for(let e=-4;e<=1;e++){const x=lx(Math.pow(10,e));g+=`<line x1="${x}" y1="62" x2="${x}" y2="190" stroke="var(--line)"/><text x="${x}" y="208" text-anchor="middle" font-size="13" fill="var(--mute)">${e===0?'1 lr':e===1?'10 lr':'1e'+e}</text>`}
rows.forEach((d,i)=>{const y=70+i*40,w=lx(d[1])-X0;g+=`<text x="8" y="${y+19}" font-size="13" fill="var(--ink)">${d[0]}</text><rect x="${X0}" y="${y}" width="${w.toFixed(1)}" height="26" rx="3" fill="${d[2]}" fill-opacity="0.6"/><text x="${(X0+w+8).toFixed(1)}" y="${y+18}" font-size="13" fill="var(--ink)">${fm(d[1])} lr</text>`});
g+=`<text x="8" y="236" font-size="13" fill="var(--mute)">Weight A in the example has sqrt(v_hat) about 1, and weight B about 0.01.</text>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Over many steps.** AdamW multiplies each weight by (1 - lr x weight_decay) at every step, whether the weight got a gradient or not. With no gradient at all, a weight keeps this share of its size after 100,000 steps at lr 0.001:

| weight_decay | Factor per step | After 100,000 steps |
|---|---|---|
| 0.001, the ranker | 1 - 0.000001 | 0.90 |
| 0.01, the PyTorch AdamW default | 1 - 0.00001 | 0.37 |

For a dense layer this does not matter, because every weight gets a gradient in every batch. For an embedding table it matters: a row that is absent from many batches still shrinks at every step (See B1.5.4).

**In the ranker.** The dense layers train with AdamW: lr 0.001, betas 0.9 and 0.999, weight_decay 0.001. The loss has no L2 term. The embedding tables use row-wise Adagrad with no weight decay (See A5.4.8).

> PITFALL: Raising the L2 lambda in the loss of an Adam-trained model to regularize more. The extra shrink is divided by each weight's sqrt(v_hat), so it falls hardest on the weights with small gradients. Raise AdamW's weight_decay instead.

**The rule.** With Adam, apply weight decay through AdamW, outside the division by sqrt(v_hat). Do not add an L2 term to the loss. Under plain gradient descent the two are the same push when weight_decay = 2 x lambda (See B1.4.3).

**What goes wrong.** Adam with L2 shrinks weight B 100 times harder than weight A in the example: 0.2 lr against 0.002 lr. At sqrt(v_hat) = 0.001, the decay step becomes 2 lr, twice the data step. So for the weights with the smallest gradients, the decay step is larger than the step from the data.

> KEY: Adam divides every part of the gradient by sqrt(v_hat), so an L2 term in the loss shrinks weights unevenly: weight B, with gradients of size 0.01, is shrunk 100 times harder than weight A. AdamW subtracts lr x weight_decay x W after the division, so equal weights shrink equally. The ranker uses AdamW with weight_decay 0.001 on its dense layers.

**Same pattern elsewhere.** Any adaptive optimizer, one that divides each weight's step by its own gradient size, rescales whatever is added to the gradient. RMSProp and Adagrad divide in the same way (See B1.5.4). In a text model trained with Adam and L2, rare words have small recent gradients, so their embeddings are shrunk hardest. The general principle: keep a regularizer out of any step that rescales the gradient, so its strength stays the same for every weight.

#### Check yourself

1. Weight B equals 1.0, and its sqrt(v_hat) is about 0.01. Walk through its decay step under Adam with lambda = 0.001, and under AdamW with weight_decay = 0.002.
2. A text model is trained with Adam and an L2 term in the loss. Which embeddings are shrunk hardest, those of frequent words or of rare words? Why?
3. A weight gets no gradient for 100,000 steps at lr 0.001. What share of its size is left under AdamW with weight_decay 0.001, and with 0.01?

<details><summary>Answers</summary>

1. Adam + L2: the L2 gradient is 2 x 0.001 x 1.0 = 0.002. Adam divides it by sqrt(v_hat) = 0.01, so the decay step is 0.2 lr, 20% of the data step. AdamW: the decay is lr x 0.002 x 1.0 = 0.002 lr, subtracted after the division, the same as for weight A.
2. Rare words. A rare word's embedding gets a gradient only now and then, so its recent gradient size, sqrt(v_hat), is small. Adam divides the L2 gradient by that small number, so the decay step becomes large.
3. Each step multiplies the weight by 1 - lr x weight_decay. At 0.001 that is 1 - 0.000001 per step, so 0.90 is left after 100,000 steps. At 0.01 it is 1 - 0.00001 per step, so 0.37 is left.

</details>

*Source: core B1.5 (AdamW; Why plain Adam needs the W; Adagrad, RMSProp, and Choosing an Optimizer); core A5.4 (AdamW vs SGD with momentum; This ranker's optimizer split); review R01 #12, R02 #48.*

### B1.5.4 Adagrad, RMSProp, and which optimizer for which parameters

**The question.** How do Adagrad and RMSProp set each weight's step? And why do sparse embedding tables often use a different optimizer from the dense layers?

Both optimizers store one number G per weight, built from that weight's past squared gradients. Both divide the step by sqrt(G). They differ in how G is built.

```
Adagrad:  G = G + g^2                     the sum of all past squared gradients
          w = w - lr * g / (sqrt(G) + eps)
RMSProp:  G = rho * G + (1 - rho) * g^2   a moving average instead of a sum; rho 0.9 to 0.99
          w = w - lr * g / (sqrt(G) + eps)
```

> EXAMPLE: Two embedding rows under Adagrad, each starting with G = 0 (an illustration). The frequent row gets gradient 1 at every step. The rare row gets gradient 1 at every 100th step, and 0 at the others.
>
> | After 10,000 steps | Frequent row | Rare row |
> |---|---|---|
> | Gradients received | 10,000 | 100 |
> | G, the sum of the squared gradients | 10,000 | 100 |
> | Next step: lr x 1 / sqrt(G) | 0.01 lr | 0.1 lr |

So the rare row keeps steps 10 times larger. Adagrad runs four steps per weight.

1. Adagrad stores G for each weight, starting at 0.
2. At each step, it adds the squared gradient to G.
3. It moves the weight by lr x g / (sqrt(G) + eps). A weight with many large gradients has a large G, so its steps are small. A rare ID's row keeps a small G, so each of its few updates is large.
4. A row that is absent from the batch has g = 0. So neither the weight nor G changes.

**Adagrad's failure: the step only shrinks.** G is a sum, so it never decreases. With a constant gradient of 1 the step is lr / sqrt(t).

| Step t | 1 | 4 | 100 | 10,000 |
|---|---|---|---|---|
| Adagrad step, with gradient 1 at every step | 1 lr | 0.5 lr | 0.1 lr | 0.01 lr |

So frequent rows stop learning, even after the data changes.

**RMSProp fixes the decay.** It replaces the sum with a moving average, so old squared gradients fade out. With rho = 0.99 and gradient 1 at every step, G reaches 0.95 after about 300 steps and then stays near 1. So the step stays near lr. RMSProp has no bias correction, so with G starting at 0 its first steps are larger: 10 lr at t = 1 and 1.26 lr at t = 100. **Adam** is RMSProp's denominator plus momentum and bias correction (See B1.5.2). The figure compares the three.

<figure class="viz" id="viz-B1-5-4-steps">
<div class="ctl"><button type="button" data-k="c">Gradient 1 at every step</button><button type="button" data-k="a">Row absent after step 1</button></div>
<svg viewBox="0 0 700 300" role="img" aria-label="Step size in units of lr for Adagrad, RMSProp and Adam, either with gradient 1 at every step on logarithmic axes, or for a row that gets gradient 1 at step 1 and no gradient afterwards"></svg>
<figcaption>Left button: one weight with gradient 1 at every step, on logarithmic axes, with G and Adam's averages starting at 0 and RMSProp at rho = 0.99. Right button: a row that gets gradient 1 at step 1 and is absent from every later batch.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-5-4-steps'),svg=f.querySelector('svg'),bs=[...f.querySelectorAll('button')];
let k='c';const fm=v=>v===0?'0':String(+v.toFixed(2));
const adamAbsent=()=>{let m=0,v=0;const o=[];for(let t=1;t<=10;t++){const g=t===1?1:0;m=0.9*m+0.1*g;v=0.999*v+0.001*g*g;o.push((m/(1-Math.pow(0.9,t)))/Math.sqrt(v/(1-Math.pow(0.999,t))))}return o};
const drawC=()=>{const X0=90,X1=560,Y0=250,Y1=70,px=t=>X0+Math.log10(t)/4*(X1-X0),py=s=>Y0-(Math.log10(s)+2)/3*(Y0-Y1);
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">Gradient 1 at every step: Adagrad's step falls as 1 / sqrt(t), to 0.01 lr at t = 10,000.</text><text x="8" y="44" font-size="15" fill="var(--c2)">RMSProp starts high, without bias correction, then stays near 1 lr. Adam stays at 1 lr.</text>`;
[0.01,0.1,1,10].forEach(s=>{g+=`<line x1="${X0}" y1="${py(s).toFixed(1)}" x2="${X1}" y2="${py(s).toFixed(1)}" stroke="var(--line)"/><text x="${X0-8}" y="${(py(s)+4).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--mute)">${s} lr</text>`});
[1,10,100,1000,10000].forEach(t=>{g+=`<text x="${px(t).toFixed(1)}" y="${Y0+20}" text-anchor="middle" font-size="13" fill="var(--mute)">${t===10000?'10,000':t===1000?'1,000':t}</text>`});
g+=`<text x="${(X0+X1)/2}" y="${Y0+40}" text-anchor="middle" font-size="13" fill="var(--mute)">step t</text>`;
const L=[['Adagrad',t=>1/Math.sqrt(t),'var(--c3)'],['RMSProp',t=>1/Math.sqrt(1-Math.pow(0.99,t)),'var(--c4)'],['Adam',t=>1,'var(--c1)']];
L.forEach((d,j)=>{let p='';for(let i=0;i<=80;i++){const t=Math.pow(10,i/20);p+=(i?' L':'M')+px(t).toFixed(1)+' '+py(d[1](t)).toFixed(1)}
g+=`<path d="${p}" stroke="${d[2]}" stroke-width="2.5" fill="none"/><line x1="580" y1="${100+j*30}" x2="606" y2="${100+j*30}" stroke="${d[2]}" stroke-width="2.5"/><text x="612" y="${105+j*30}" font-size="13" fill="var(--ink)">${d[0]}</text>`});
return g};
const drawA=()=>{const ad=adamAbsent(),ag=[1,0,0,0,0,0,0,0,0,0],X0=150,Z=[130,232];
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">A row with gradient 1 at step 1, then absent: under Adagrad it stops, because g = 0 changes nothing.</text><text x="8" y="44" font-size="15" fill="var(--c2)">Under dense Adam it keeps moving on its old m: 0.67, 0.52, 0.42 lr, ... with no gradient.</text>`;
[['Adagrad',ag,'var(--c3)'],['dense Adam',ad,'var(--c1)']].forEach((d,j)=>{const z=Z[j];g+=`<text x="8" y="${z-20}" font-size="14" fill="var(--ink)">${d[0]}</text><line x1="${X0-6}" y1="${z}" x2="${X0+10*52}" y2="${z}" stroke="var(--mute)"/>`;
d[1].forEach((v,i)=>{const x=X0+i*52,h=v*62;if(h>0)g+=`<rect x="${x}" y="${(z-h).toFixed(1)}" width="34" height="${h.toFixed(1)}" rx="3" fill="${d[2]}" fill-opacity="0.6"/>`;g+=`<text x="${x+17}" y="${(z-h-5).toFixed(1)}" text-anchor="middle" font-size="13" fill="var(--ink)">${fm(v)}</text>`})});
for(let i=0;i<10;i++)g+=`<text x="${150+i*52+17}" y="254" text-anchor="middle" font-size="13" fill="var(--mute)">${i+1}</text>`;
g+=`<text x="8" y="254" font-size="13" fill="var(--mute)">step</text><text x="8" y="284" font-size="13" fill="var(--mute)">Each bar is the step at that update, in units of lr. Only step 1 had a gradient.</text>`;return g};
const draw=()=>{svg.innerHTML=k==='c'?drawC():drawA();bs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k)))};
bs.forEach(b=>b.addEventListener('click',()=>{k=b.dataset.k;draw()}));draw()})();
</script>
</figure>

**Why tables and dense layers get different optimizers.** An embedding table has one row per ID, and most rows are absent from most batches. Three effects follow.

1. **A row not in the batch has gradient 0.** Under Adagrad, g = 0 changes neither the weight nor G. Under dense Adam the row still moves, because its m from earlier batches is not 0. In the figure it moves 0.67 lr, then 0.52 lr, then 0.42 lr, with no gradient at all.
2. **Dense AdamW decays every row at every step.** It multiplies each weight by (1 - lr x weight_decay), gradient or not. At lr 0.001 and weight_decay 0.01, the PyTorch AdamW default, that is 1 - 0.00001 per step. After 100,000 steps an unseen row is at 0.37 of its size. 100,000 steps is about 2.6 epochs of 10M rows at batch 256, because one epoch is 10M / 256 = 39,062 steps. The rarest IDs are absent most often, so they shrink most.
3. **Memory.** AdamW keeps 2 numbers per weight: about 256 GB of state for a 128 GB table. Row-wise Adagrad keeps one G per row, the mean of g^2 over the row's 64 numbers. That table has 500M rows, so its G takes 500M x 4 bytes = 2 GB. TorchRec and FBGEMM offer row-wise Adagrad (check against the docs).

Three fixes exist for the first two effects: a sparse, or lazy, optimizer that updates only the rows in the batch, such as PyTorch SparseAdam; no weight decay on the embedding tables; or Adagrad.

> FIXED: An earlier version said the ranker trains every parameter with AdamW. The ranker uses AdamW for its dense layers, and row-wise Adagrad with no weight decay for its embedding tables (See A5.4.8). So effects 1 and 2 do not apply to its tables. They apply to any model that runs dense AdamW on its tables.

**Which optimizer for which parameters.**

| Optimizer | State per weight | Step size | Strength | Weakness |
|---|---|---|---|---|
| SGD | none | one lr for all weights | least memory | slow; sensitive to lr |
| SGD + momentum | 1, the velocity | one lr for all weights | damps oscillation; faster | rare rows learn slowly at an lr tuned for frequent ones (See B1.5.1) |
| Adagrad | 1, G; 1 per row in the row-wise form | per weight, from the sum of g^2 | rare features keep large steps; g = 0 changes nothing | the step decays toward 0 |
| RMSProp | 1, G | per weight, from a moving average of g^2 | the step does not decay to 0 | no momentum, no bias correction |
| Adam | 2, m and v | per weight, moving average plus momentum | fast; the defaults usually work | 2 times the weight memory; L2 inside the division is uneven (See B1.5.3) |
| AdamW | 2, m and v | as Adam | weight decay outside the division, even across weights | dense decay shrinks unseen embedding rows (effect 2) |
| FTRL | 2 | per weight, like Adagrad, plus L1 | sets many weights to exactly 0; built for online logistic regression (See A8.5.4) | used for linear models, not deep stacks |

The PyTorch default learning rates are 0.01 for Adagrad and RMSProp, and 0.001 for Adam and AdamW.

**The rule.** Train dense layers, where every weight gets a gradient in every batch, with Adam or AdamW. Train sparse embedding tables with an optimizer that leaves absent rows alone: row-wise Adagrad, FTRL, or a sparse optimizer with no weight decay.

**What goes wrong.**

- **Dense AdamW on the tables.** Absent rows move on stale m, and they shrink to 0.37 of their size after 100,000 steps at weight_decay 0.01. The rarest IDs suffer most.
- **Adagrad on a long run with changing data.** The steps of frequent rows fall to 0.01 lr by step 10,000, so those rows stop following the new data.
- **Adam state for huge tables.** 256 GB of extra memory for a 128 GB table, against 2 GB for row-wise Adagrad.

> KEY: Adagrad divides by the square root of the sum of past squared gradients, so rare rows keep large steps, absent rows stay still, and every step only shrinks. RMSProp uses a moving average, so its step stays near lr. Dense Adam and AdamW move and shrink absent rows and store 2 numbers per weight. So the ranker uses AdamW for its dense layers and row-wise Adagrad for its tables.

**Same pattern elsewhere.** Any model with large ID tables faces the same split: a news recommender with article IDs, or an ad model with advertiser IDs. Online learning for linear ad-click models uses FTRL, an Adagrad-like optimizer with L1 (See A8.5.4). The general principle: pick each part's optimizer from how often its weights receive a gradient.

#### Check yourself

1. A row gets gradient 1 at steps 1 and 4 only. Walk through Adagrad's G and step at each of steps 1 to 4. What does dense Adam do to the row at steps 2 and 3?
2. A news recommender trains its 200M-row article table with dense AdamW, lr 0.001, weight_decay 0.01. An article is absent from 100,000 straight steps. What share of its row is left? Name two fixes.
3. Why does RMSProp's step stay near lr while Adagrad's step falls to 0.01 lr?

<details><summary>Answers</summary>

1. Step 1: G = 1, and the step is 1 / sqrt(1) = 1 lr. Steps 2 and 3: g = 0, so G and the weight do not change. Step 4: G = 1 + 1 = 2, and the step is 1 / sqrt(2) = 0.71 lr. Dense Adam moves the row at steps 2 and 3 although it has no gradient: 0.67 lr and 0.52 lr, from its old m.
2. Each step multiplies the row by 1 - 0.001 x 0.01 = 1 - 0.00001. After 100,000 steps, 0.37 of its size is left. Fixes: no weight decay on the table, a sparse optimizer that updates only the rows in the batch, or row-wise Adagrad.
3. Adagrad's G is a sum, so with gradient 1 at every step it grows to 10,000 by t = 10,000, and the step is 1 / sqrt(10,000) = 0.01 lr. RMSProp's G is a moving average, so old squared gradients fade out. With rho = 0.99 it reaches 0.95 after about 300 steps and stays near 1, so the step stays near lr.

</details>

*Source: core B1.5 (Adagrad, RMSProp, and Choosing an Optimizer; Adam (Adaptive Moment Estimation)); core A5.4 (This ranker's optimizer split); core B1.6 (Changing the Batch Size: Adjust the Learning Rate); review R02 #47, #48.*

#### What to remember

- An optimizer is the rule of Step 3. Plain gradient descent steps lr x gradient, so a flipping gradient moves the weight back and forth by a full step each time.
- Momentum 0.9 adds up agreeing gradients, up to 10 times one step, and cancels flipping ones, to steps of about 0.53.
- Adam divides each weight's running mean gradient by its own recent gradient size. So gradients of 1 and of 0.1 both give a step of about 1 lr.
- Bias correction prevents a first step 3.16 times too large. eps goes outside the square root; inside it, the floor is 10,000 times larger.
- Adam stores 2 extra numbers per weight: about 256 GB for a 128 GB embedding table.
- The ranker uses AdamW for its dense layers. Its embedding tables use row-wise Adagrad with no weight decay, because dense AdamW shrinks and moves rows that are absent from the batch.
- Adam with an L2 term divides the decay by sqrt(v_hat): a weight with gradients of size 0.01 is shrunk 100 times harder than one with gradients of size 1. AdamW subtracts lr x weight_decay x W after the division, so equal weights shrink equally.
- Adagrad sums the squared gradients, so its step falls as lr / sqrt(t), to 0.01 lr at t = 10,000, and an absent row stays still. RMSProp uses a moving average, so its step stays near lr. Unseen rows under dense AdamW at weight_decay 0.01 keep 0.37 of their size after 100,000 steps.

## B1.6 Learning rate schedule and batch size

How should the learning rate change over training and with batch size? B1.1 showed that the learning rate sets the step length: too small is slow, and too large overshoots or diverges. B1.5 showed how each optimizer turns a gradient into a step. This module changes the learning rate itself, in two ways. First, a schedule starts the rate high and ends it low, with a warmup ramp at the start. Second, a change of batch size changes the number of steps per epoch, so the rate must change with it. The rule differs for SGD with momentum and for Adam, and InfoNCE breaks both rules. The module ends with hyperparameter tuning: which settings to tune first, and how to search.

### B1.6.1 Changing the learning rate during training

**The question.** Why is one fixed learning rate not enough for a whole training run? Which schedule replaces it, and why does it start with a warmup?

The learning rate sets the length of each step (See B1.1.1). One constant rate cannot suit the whole run. A small rate is stable but slow: in the one-weight example of B1.1.1, lr 0.01 covers only 57% of the way in 10 updates. A large rate makes progress early, while the weights are far from good, but it overshoots near the end.

> EXAMPLE: One prediction trained with MAE, true value 30, start 30.5 (the example of B1.1.3). Each MAE step has length lr, whatever the error.
>
> | Update | Fixed rate 0.4: prediction | Rate halved at each update (0.4, 0.2, 0.1): prediction |
> |---|---|---|
> | start | 30.5 | 30.5 |
> | 1 | 30.1 | 30.1 |
> | 2 | 29.7 | 29.9 |
> | 3 | 30.1 | 30.0 |

The fixed rate keeps jumping across 30. The decreasing rate takes the same large first step, then smaller ones, and it reaches 30. A rule that changes the rate during training is a **schedule**.

A schedule works in four steps.

1. Before training, the team sets the schedule's shape, its start value lr_max, its end value lr_min, and its length T.
2. At each step, the scheduler computes that step's rate from the formula.
3. The optimizer uses that rate in its update.
4. With a **warmup**, the scheduler first raises the rate linearly from 0 to lr_max over the first steps, and only then starts the decay.

**Three common shapes.** All three below start at 0.001 and end at 0.00001 after T = 100 epochs. The step and exponential settings are illustrations.

- **Step decay** keeps the rate constant and cuts it at fixed epochs. Here it divides by 10 at epochs 50 and 75.
- **Exponential decay** multiplies the rate by the same factor every epoch. Here the factor is 0.955, because 0.955^100 = 0.01.
- **Cosine annealing** follows half a cosine curve: `lr(t) = lr_min + 0.5 * (lr_max - lr_min) * (1 + cos(pi * t / T))`. It is the default, and the ranker uses it. Use the other two only when a paper specifies them.

| Epoch | Step decay | Exponential decay | Cosine annealing |
|---|---|---|---|
| 0 | 0.001 | 0.001 | 0.001 |
| 25 | 0.001 | 0.000316 | 0.000855 |
| 50 | 0.0001 | 0.0001 | 0.000505 |
| 75 | 0.00001 | 0.0000316 | 0.000155 |
| 100 | 0.00001 | 0.00001 | 0.00001 |

Cosine changes slowly at first, fastest in the middle, and slowly at the end. So it keeps large steps for the early part of training and gives small steps that fine-tune at the end. Move the slider to read the three rates at one epoch.

<figure class="viz" id="viz-B1-6-1-shapes">
<div class="ctl"><label for="B161e">Epoch</label><input type="range" id="B161e" min="0" max="100" step="1" value="25"><output id="B161o"></output></div>
<svg viewBox="0 0 700 290" role="img" aria-label="Learning rate against epoch for step decay, exponential decay and cosine annealing, with the three rates at the chosen epoch"></svg>
<figcaption>Learning rate against epoch, from 0.001 to 0.00001 over 100 epochs. An illustration: step decay divides by 10 at epochs 50 and 75, and exponential decay multiplies by 0.955 per epoch. Cosine stays high longest and changes fastest in the middle.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-6-1-shapes'),svg=f.querySelector('svg'),r=f.querySelector('#B161e'),o=f.querySelector('#B161o');
const LM=0.00001,LX=0.001,S=[['step decay',t=>t<50?LX:t<75?0.0001:LM,'var(--c3)'],['exponential decay',t=>LX*Math.pow(0.955,t),'var(--c4)'],['cosine annealing',t=>LM+0.5*(LX-LM)*(1+Math.cos(Math.PI*t/100)),'var(--c1)']];
const X0=80,X1=470,Y0=250,Y1=60,px=t=>X0+t*(X1-X0)/100,py=v=>Y0-v/LX*(Y0-Y1);
const fv=v=>v.toFixed(7).replace(/0+$/,'').replace(/\.$/,'');
const draw=()=>{const e=+r.value;o.textContent=e;
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">Epoch ${e}: the three schedules give three different learning rates.</text>`;
[0,0.00025,0.0005,0.00075,0.001].forEach(v=>{g+=`<line x1="${X0}" y1="${py(v).toFixed(1)}" x2="${X1}" y2="${py(v).toFixed(1)}" stroke="var(--line)"/><text x="${X0-6}" y="${(py(v)+4).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--mute)">${v}</text>`});
[0,25,50,75,100].forEach(t=>{g+=`<text x="${px(t)}" y="${Y0+20}" text-anchor="middle" font-size="13" fill="var(--mute)">${t}</text>`});
g+=`<text x="${(X0+X1)/2}" y="${Y0+38}" text-anchor="middle" font-size="13" fill="var(--mute)">epoch</text><line x1="${px(e)}" y1="${Y1-6}" x2="${px(e)}" y2="${Y0}" stroke="var(--hi)" stroke-width="6" stroke-opacity="0.7"/>`;
S.forEach((d,j)=>{let p='';for(let t=0;t<=100;t+=0.5){p+=(t?' L':'M')+px(t).toFixed(1)+' '+py(d[1](t)).toFixed(1)}
const v=d[1](e);g+=`<path d="${p}" stroke="${d[2]}" stroke-width="2.5" fill="none"/><circle cx="${px(e).toFixed(1)}" cy="${py(v).toFixed(1)}" r="5" fill="${d[2]}"/>
<line x1="495" y1="${86+j*50}" x2="521" y2="${86+j*50}" stroke="${d[2]}" stroke-width="2.5"/><text x="528" y="${91+j*50}" font-size="14" fill="var(--ink)">${d[0]}</text><text x="528" y="${111+j*50}" font-size="14" fill="${d[2]}">lr = ${fv(v)}</text>`});
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Warmup.** At the start the weights are random, so the early gradients are large and inconsistent. A full-size rate on the first steps is then unstable. So the rate rises linearly from 0 to lr_max over the first steps, and the decay starts after that. Warmup is required once the rate has been scaled up for a larger batch (See B1.6.2).

**In the ranker.** The ranker sets its schedule in steps, over one pass of its weekly training window. One pass is about 930,000 steps at batch 256. The warmup takes about 1,000 steps (an illustrative number). Then the cosine decay runs over the rest of the pass, down to 0.00001 (See A5.4.8). The figure in B1.6.2 draws warmup followed by cosine.

> FIXED: An older note said that a rate too low late in training gives slow convergence. The schedule lowers the rate late on purpose. The problem is that one constant rate cannot suit the whole run: a small one is slow, and a large one overshoots near the end.

**The rule.** Start high and end low. Use cosine annealing by default, with a linear warmup in front. Set T to the length of the actual run, in the same unit the scheduler counts: epochs, or steps.

**What goes wrong.**

- **A constant rate.** In the example, the fixed rate 0.4 is still jumping between 30.1 and 29.7 after three updates.
- **No warmup after scaling up the rate.** The loss spikes or becomes NaN in the first few hundred steps.
- **T longer than the run.** A one-pass retrain that copies a cosine schedule with T = 100 epochs stops after epoch 1. There the rate is 0.0009998, so the run never leaves the high part of the curve, and it never gets the small final steps.

> KEY: One constant rate is either slow or overshoots near the end, so a schedule starts the rate high and ends it low. Cosine annealing is the default: 0.001, then 0.000505 at the middle, then 0.00001 at the end. A linear warmup comes first, because early gradients from random weights are large and inconsistent. The ranker runs warmup and cosine in steps over one pass.

**Same pattern elsewhere.** A model trained for many epochs on a fixed dataset, such as an image classifier, uses the same cosine shape over its epochs. A large-batch run needs the warmup most (See B1.6.2). The general principle: large steps while the weights are far from good, small steps once they are close.

#### Check yourself

1. Cosine annealing with lr_max = 0.001, lr_min = 0.00001 and T = 100. Walk through the rate at t = 25 and at t = 75, using cos(pi / 4) = 0.7071.
2. A team makes one pass over a fixed dataset, but it copies a cosine schedule with T = 100 epochs from an image model. What rate does the model use at the end of its pass, and what should T be?
3. A team scales its batch from 256 to 4,096 and raises the rate by the linear rule. The loss becomes NaN within the first few hundred steps. What is missing, and why does it help?

<details><summary>Answers</summary>

1. t = 25: cos(pi x 25 / 100) = 0.7071, so lr = 0.00001 + 0.5 x 0.00099 x 1.7071 = 0.000855. t = 75: cos(pi x 75 / 100) = -0.7071, so lr = 0.00001 + 0.5 x 0.00099 x 0.2929 = 0.000155.
2. At t = 1 of T = 100, cos(pi / 100) = 0.9995, so the rate is 0.0009998, almost lr_max. The run ends before the rate decreases. T should be the length of the actual run: one pass, counted in steps.
3. A warmup. Early gradients are large and inconsistent, and the scaled-up rate multiplies them, so the first steps are too large. A linear ramp from 0 to the new rate keeps the first steps small.

</details>

*Source: core B1.6 (Learning Rate Scheduling (Adapt During Training); Cosine Annealing; Learning Rate Scheduling; Changing the Batch Size: Adjust the Learning Rate); core A5.4 (Warm-up and cosine decay in steps over one pass); core B1.1 (Regression Losses: MSE, MAE and Huber); qa Q19, Q20; review R02 #1.*

### B1.6.2 Batch size and the learning rate


**The question.** Should the learning rate stay the same for the whole run? And when the batch size changes, how should the learning rate change?

**A fixed rate fails at one end of training** (See B1.1.1). A small rate is stable but slow. A large rate helps early, when the weights are far from good, but overshoots late. So the rate should start high and end low. A rule that changes it during training is a **schedule**.

- **Three common schedules:** step decay (cut at fixed intervals), exponential decay (smooth curve), and cosine annealing (cosine curve).
- **Cosine annealing is the default**, and the ranker uses it. Use the other two only when a paper specifies them.

> EXAMPLE: Cosine annealing over T = 100 epochs, from lr_max = 0.001 down to lr_min = 0.00001.

`lr(t) = lr_min + 0.5 * (lr_max - lr_min) * (1 + cos(pi * t / T))`

| Epoch t | cos(pi * t / T) | Learning rate |
|---|---|---|
| 0 | 1 | lr_max = 0.001: big steps while the weights are far from good |
| 50 | 0 | 0.00001 + 0.5 x 0.00099 = 0.000505, the middle |
| 100 | -1 | lr_min = 0.00001: tiny steps that fine-tune |

The rate only moves down: slowly at first, fastest in the middle, slowly at the end.

**Warmup** adds a ramp before the decay: the rate rises linearly from 0 to lr_max over the first epochs. Early gradients are large and inconsistent, so a full-size rate on the first steps is unstable. The figure uses epochs to show the shape. The ranker sets the same shape in steps, over one pass of its training window. The warmup takes about 1,000 steps (an illustrative number). Then the cosine decay runs over the rest of the pass. One pass is about 930,000 steps at batch 256 (See A5.4.8).

> FIXED: Earlier notes gave the ranker a schedule of epochs 0 to 10 for warmup and 10 to 100 for decay. The ranker retrains weekly from logs and makes one pass over its window, and a second pass tends to overfit its ID embeddings. So its schedule runs in steps over one pass.

<figure class="viz" id="viz-B1-6-2-schedule">
<div class="ctl"><button type="button" id="b216c">Cosine only</button><button type="button" id="b216w">Warmup, then cosine</button><label for="e216">Epoch</label><input type="range" id="e216" min="0" max="120" step="1" value="50"><output id="o216"></output></div>
<svg viewBox="0 0 700 290" role="img" aria-label="Learning rate against epoch for the chosen schedule, with the computation at the chosen epoch"></svg>
<figcaption>Learning rate against epoch, with lr_max = 0.001 and lr_min = 0.00001. With warmup, the rate ramps up over epochs 0 to 10, and the cosine decay runs from epoch 10 to 100. After epoch 100 the rate stays at lr_min, which is too small to see at this scale.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-6-2-schedule'),svg=f.querySelector('svg'),r=f.querySelector('#e216'),o=f.querySelector('#o216'),bc=f.querySelector('#b216c'),bw=f.querySelector('#b216w');
const MX=0.001,MN=0.00001;let wu=false;
const cosAt=(t,T)=>MN+0.5*(MX-MN)*(1+Math.cos(Math.PI*t/T));
const lr=e=>wu?(e<10?MX*e/10:e<=100?cosAt(e-10,90):MN):(e<=100?cosAt(e,100):MN);
const X0=90,X1=670,Y0=252,Y1=92,px=e=>X0+e*(X1-X0)/120,py=v=>Y0-v*(Y0-Y1)/MX;
const draw=()=>{const e=+r.value,v=lr(e);o.textContent=e;
let pth='';for(let i=0;i<=480;i++){const t=i/4;pth+=(i?' L':'M')+px(t).toFixed(1)+' '+py(lr(t)).toFixed(1)}
let l1,l2;
if(wu&&e<10){l1=`Epoch ${e}: warmup ramp, lr = 0.001 x ${e}/10 = ${v.toFixed(6)}.`;l2='The rate rises linearly, so the first, inconsistent gradients get small steps.'}
else if(e>100){l1=`Epoch ${e}: the decay has ended, so lr stays at lr_min = 0.00001.`;l2=''}
else{const t=wu?e-10:e,T=wu?90:100,c=Math.cos(Math.PI*t/T),cs=c<0?`1 - ${(-c).toFixed(4)}`:`1 + ${c.toFixed(4)}`;
l1=`Epoch ${e}: t = ${t} of T = ${T}, and cos(pi x ${t} / ${T}) = ${c.toFixed(4)}.`;l2=`lr = 0.00001 + 0.5 x 0.00099 x (${cs}) = ${v.toFixed(6)}.`}
const xt=[0,20,40,60,80,100,120].map(t=>`<line x1="${px(t)}" y1="${Y0}" x2="${px(t)}" y2="${Y0+5}" stroke="var(--mute)"/><text x="${px(t)}" y="${Y0+21}" text-anchor="middle" font-size="13" fill="var(--mute)">${t}</text>`).join('');
const yt=[0,0.0005,0.001].map(u=>`<line x1="${X0}" y1="${py(u)}" x2="${X1}" y2="${py(u)}" stroke="var(--line)"/><text x="${X0-8}" y="${py(u)+4}" text-anchor="end" font-size="13" fill="var(--mute)">${u}</text>`).join('');
const ph=wu?[[0,10,'warmup'],[10,100,'cosine decay'],[100,120,'constant']]:[[0,100,'cosine decay'],[100,120,'constant']];
const phs=ph.map(([a,b,s],i)=>`<line x1="${px(a)}" y1="74" x2="${px(a)}" y2="${Y0}" stroke="var(--line)" stroke-dasharray="3 3"/><text x="${(px(a)+px(b))/2+(s==='warmup'?6:0)}" y="${s==='warmup'?70:84}" text-anchor="middle" font-size="13" fill="var(--mute)">${s}</text>`).join('');
svg.innerHTML=`<text x="8" y="22" font-size="15" fill="var(--ink)">${l1}</text><text x="8" y="44" font-size="15" fill="var(--c2)">${l2}</text>
${yt}${phs}<line x1="${X0}" y1="${Y0}" x2="${X1}" y2="${Y0}" stroke="var(--mute)"/>${xt}
<path d="${pth}" stroke="var(--c1)" stroke-width="2.5" fill="none"/>
<line x1="${px(e)}" y1="${Y1}" x2="${px(e)}" y2="${Y0}" stroke="var(--c2)" stroke-dasharray="4 3"/>
<circle cx="${px(e)}" cy="${py(v).toFixed(1)}" r="6" fill="var(--c2)"/>`;
bc.setAttribute('aria-pressed',String(!wu));bw.setAttribute('aria-pressed',String(wu))};
bc.addEventListener('click',()=>{wu=false;draw()});bw.addEventListener('click',()=>{wu=true;draw()});r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Changing the batch size.** The update uses the mean gradient over the batch (See B1.1.1).

> EXAMPLE: One epoch over 10 million training rows, at a fixed learning rate.
>
> | Batch size | Steps per epoch | Length of each step |
> |---|---|---|
> | 32 | 312,500 | about the same |
> | 256 | 39,062 | about the same |

- **A mean over 256 is about as large as a mean over 32**, only less noisy. So at a fixed rate, steps keep the same length.
- **Batch 256 takes 8 times fewer steps per epoch**, so it moves the weights about 8 times less far, and the model learns less in the same epochs.
- **So when the batch grows by k, the learning rate must grow too:**

| Optimizer | Rule when the batch grows by k | Why |
|---|---|---|
| SGD with momentum | lr x k, called linear scaling | Goyal et al. 2017 used it to train an ImageNet model at batch 8192 in one hour |
| Adam or AdamW | lr x sqrt(k), or less | Adam already divides each step by the weight's recent gradient size (See B1.5.2) |

- **Treat either rule as a starting point, then measure.** They differ by sqrt(k), 2.8 at k = 8. Example: the ranker trains at batch 256 with AdamW at lr 0.001. Batch 1024 is k = 4, so the square-root rule gives 0.001 x sqrt(4) = 0.002. Keep the warmup.
- **Warmup is required once the rate is scaled up.** A scaled-up rate multiplies the large early gradients, so without warmup the loss spikes or becomes NaN in the first few hundred steps.

<figure class="viz" id="viz-B1-6-2-batch">
<div class="ctl"><label for="s216b">Batch size</label><input type="range" id="s216b" min="0" max="8" step="1" value="5"><output id="o216b"></output></div>
<svg viewBox="0 0 700 314" role="img" aria-label="Learning-rate multiplier against batch size for linear scaling and square-root scaling, relative to batch 256, on scales that double at each grid line"></svg>
<figcaption>Both axes double at each grid line. Orange: linear scaling for SGD with momentum. Blue: square-root scaling for Adam. Both rules give x 1 at the base batch of 256, where the ranker uses lr 0.001.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-6-2-batch'),svg=f.querySelector('svg'),r=f.querySelector('#s216b'),o=f.querySelector('#o216b');
const BS=[32,64,128,256,512,1024,2048,4096,8192],B0=256,ROWS=1e7,X0=90,X1=560,Y0=284,Y1=104;
const px=b=>X0+Math.log2(b/32)*(X1-X0)/8,py=m=>Y0-(Math.log2(m)+3)*(Y0-Y1)/8;
const fm=v=>Number.isInteger(v)?String(v):v<1?v.toFixed(3):v.toFixed(2),lab=m=>m<1?'1/'+(1/m):String(m);
const draw=()=>{const B=BS[+r.value],k=B/B0,sq=Math.sqrt(k);o.textContent=B.toLocaleString('en-US');
const rel=k===1?'the base batch':k>1?`${k} times the base batch of 256`:`1/${B0/B} of the base batch of 256`;
const l3=B>=8192?'Near 8k, linear scaling stopped working for ImageNet. Past it, LARS or LAMB is used.':B>B0?'Keep warmup: the scaled-up rate needs it.':'';
const grid=BS.map(b=>`<line x1="${px(b).toFixed(1)}" y1="${Y1}" x2="${px(b).toFixed(1)}" y2="${Y0}" stroke="var(--line)"/><text x="${px(b).toFixed(1)}" y="${Y0+20}" text-anchor="middle" font-size="13" fill="var(--mute)">${b}</text>`).join('')+
[0.125,0.25,0.5,1,2,4,8,16,32].map(m=>`<line x1="${X0}" y1="${py(m).toFixed(1)}" x2="${X1}" y2="${py(m).toFixed(1)}" stroke="var(--line)"/><text x="${X0-8}" y="${(py(m)+4).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--mute)">${lab(m)}</text>`).join('');
const ln=fn=>BS.map((b,i)=>(i?'L':'M')+px(b).toFixed(1)+' '+py(fn(b/B0)).toFixed(1)).join(' ');
svg.innerHTML=`<text x="8" y="20" font-size="15" fill="var(--ink)">Batch ${B.toLocaleString('en-US')} is ${rel}. Steps per epoch on 10M rows: ${Math.floor(ROWS/B).toLocaleString('en-US')}.</text>
<text x="8" y="42" font-size="15" fill="var(--c2)">SGD with momentum: lr x ${fm(k)}. Adam: lr x ${fm(sq)}, so the ranker's 0.001 becomes ${+(0.001*sq).toPrecision(3)}.</text>
<text x="8" y="64" font-size="15" fill="var(--ink)">${l3}</text>
${grid}<text x="${X0-8}" y="${Y1-14}" text-anchor="end" font-size="13" fill="var(--mute)">lr x</text>
<path d="${ln(x=>x)}" stroke="var(--c3)" stroke-width="2.5" fill="none"/><path d="${ln(x=>Math.sqrt(x))}" stroke="var(--c1)" stroke-width="2.5" fill="none"/>
<text x="${X1+8}" y="${(py(32)+5).toFixed(1)}" font-size="13" fill="var(--c3)">x k: SGD</text><text x="${X1+8}" y="${(py(Math.sqrt(32))+5).toFixed(1)}" font-size="13" fill="var(--c1)">x sqrt(k): Adam</text>
<text x="${(px(256)+8).toFixed(1)}" y="${(py(1)+22).toFixed(1)}" font-size="13" fill="var(--mute)">base: lr 0.001</text>
<line x1="${px(B).toFixed(1)}" y1="${Y1}" x2="${px(B).toFixed(1)}" y2="${Y0}" stroke="var(--c2)" stroke-width="2" stroke-dasharray="5 4"/>
<circle cx="${px(B).toFixed(1)}" cy="${py(k).toFixed(1)}" r="6" fill="var(--c3)"/><circle cx="${px(B).toFixed(1)}" cy="${py(sq).toFixed(1)}" r="6" fill="var(--c1)"/>`};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The InfoNCE exception.** Both rules assume a bigger batch measures the same loss with less noise. That holds for the ranker. It does not hold for InfoNCE, which uses the other examples in the batch as negatives: a bigger batch adds negatives, so the loss itself changes and gets harder. Re-tune the learning rate and the temperature together, and measure. Retrieval's batch band of 128-256 is set by GPU memory, false negatives, and the cost of each gain (See A4.4.3).

**What goes wrong.** A model **underfits** when it hasn't learned the training patterns yet, so both training and validation losses stay high.

| Mistake | Result |
|---|---|
| Raise the batch and leave the learning rate | the model underfits in the same epoch budget. This explains most of the old finding that "large batches generalize worse" |
| Linear scaling past the critical batch size | linear scaling stops working past a problem-dependent batch size, about 8k for ImageNet. Past it, LARS or LAMB is used |

> FIXED: Earlier notes said a bigger batch takes "fewer, larger steps". The steps are fewer but the same length, so the rate must rise with the batch.

**Same pattern elsewhere.** SimCLR, a contrastive image model, trained at batch 4096-8192 and needed LARS and warmup at that size (See A4.4.3). In every domain, a change of batch size is also a change of learning rate.

#### Check yourself

1. The batch goes from 32 to 256 at a fixed learning rate, over 10 million rows. What happens to the number of steps, their length, and the total distance? What should the rate become under each rule?
2. A team moves the two-tower model from batch 256 to 1024 and doubles the learning rate by the square-root rule. What is wrong?

<details><summary>Answers</summary>

1. Steps fall from 312,500 to 39,062, 8 times fewer, and keep about the same length, so the epoch moves the weights about 8 times less. SGD with momentum: rate x 8. Adam: x sqrt(8) = 2.83, or less. Add warmup in both.
2. The rule assumes the same loss with less noise. InfoNCE uses the batch as negatives, so batch 1024 gives each row 1,023 negatives instead of 255: the loss changed and got harder. Re-tune the rate and temperature together, and measure recall (See A4.4.3).

</details>

*Source: core B1.6 (Learning Rate Scheduling: Cosine Annealing; Changing the Batch Size: Adjust the Learning Rate); core A4.4 (Batch Size for InfoNCE: What Actually Limits It; Temperature vs Learning Rate); core B1.6 (Learning Rate Scheduling); core A5.4 (Warm-up and cosine decay in steps over one pass); qa Q19, Q20; review R02 #1, #4.*

### B1.6.3 Hyperparameter tuning

**The question.** Which settings are tuned first? How is the search run? And on which data are the runs compared?

A **hyperparameter** is a setting chosen before training: the learning rate, the batch size, the weight decay or L2 lambda, the dropout rate, the layer widths. A weight is learned by training. Tuning means training several runs with different hyperparameters and keeping the best.

> EXAMPLE: A search draws 20 learning rates between 0.00001 and 0.1. Two ways to draw them give very different trials.
>
> | Range of the learning rate | Share when drawn uniformly on [0.00001, 0.1] | Share when log10(lr) is drawn uniformly in [-5, -1] |
> |---|---|---|
> | 0.00001 to 0.0001 | 0.09% | 25% |
> | 0.0001 to 0.001 | 0.9% | 25% |
> | 0.001 to 0.01 | 9.0% | 25% |
> | 0.01 to 0.1 | 90.0% | 25% |
>
> The ranker's rate, 0.001, sits at the edge of the range 0.0001 to 0.001. Uniform draws put 20 x 0.9% = 0.18 of the 20 trials there, so usually none. Log-scale draws put 5 there.

The uniform draw spends 90% of the trials above 0.01, because that range is 90% of the interval's length. Each power of ten is one equal-length part of the log scale. So the log-scale draw gives each power of ten the same share. Press the buttons to draw both ways.

<figure class="viz" id="viz-B1-6-3-logscale">
<div class="ctl"><button type="button" data-m="u">Uniform</button><button type="button" data-m="l">Log scale</button><button type="button" data-m="n">Draw 20 new trials</button></div>
<svg viewBox="0 0 700 250" role="img" aria-label="Twenty sampled learning rates on a logarithmic axis from 0.00001 to 0.1, drawn uniformly or on a log scale, with the count in each power of ten"></svg>
<figcaption>Each dot is one trial's learning rate, on a logarithmic axis. The bars count the trials in each power of ten. The shaded range, 0.0001 to 0.001, is the range around the ranker's 0.001.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-6-3-logscale'),svg=f.querySelector('svg'),bs=[...f.querySelectorAll('button')];
let s=20261211;const rnd=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
let m='u',U=[],J=[];const fresh=()=>{U=[];J=[];for(let i=0;i<20;i++){U.push(rnd());J.push(rnd())}};fresh();
const X0=90,X1=650,px=e=>X0+(e+5)*(X1-X0)/4;
const draw=()=>{const lr=U.map(u=>m==='u'?0.00001+u*(0.1-0.00001):Math.pow(10,-5+4*u)),cnt=[0,0,0,0];
lr.forEach(v=>{cnt[Math.min(3,Math.floor(Math.log10(v)+5))]++});
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">${m==='u'?'Uniform on [0.00001, 0.1]':'log10(lr) uniform in [-5, -1]'}: ${cnt[1]} of 20 trials fall between 0.0001 and 0.001.</text>
<text x="8" y="44" font-size="15" fill="var(--c2)">${m==='u'?'Expected share there: 0.9%. Expected share above 0.01: 90%.':'Expected share there: 25%, the same as in every power of ten.'}</text>
<rect x="${px(-4)}" y="58" width="${px(-3)-px(-4)}" height="150" fill="var(--c4)" fill-opacity="0.12"/>`;
[-5,-4,-3,-2,-1].forEach(e=>{g+=`<line x1="${px(e)}" y1="58" x2="${px(e)}" y2="208" stroke="var(--line)"/><text x="${px(e)}" y="226" text-anchor="middle" font-size="13" fill="var(--mute)">${Math.pow(10,e).toFixed(-e).replace(/0+$/,'')}</text>`});
lr.forEach((v,i)=>{g+=`<circle cx="${px(Math.log10(v)).toFixed(1)}" cy="${(80+J[i]*30).toFixed(1)}" r="5" fill="var(--c1)" fill-opacity="0.75"/>`});
cnt.forEach((c,i)=>{const x=px(-5+i)+20,w=px(-4)-px(-5)-40,h=c*3.5;g+=`<rect x="${x}" y="${(204-h).toFixed(1)}" width="${w}" height="${h}" rx="3" fill="var(--c3)" fill-opacity="0.6"/><text x="${x+w/2}" y="${(198-h).toFixed(1)}" text-anchor="middle" font-size="13" fill="var(--ink)">${c}</text>`});
g+=`<text x="8" y="246" font-size="13" fill="var(--mute)">learning rate, logarithmic axis</text>`;
svg.innerHTML=g;bs.forEach(b=>{if(b.dataset.m!=='n')b.setAttribute('aria-pressed',String(b.dataset.m===m))})};
bs.forEach(b=>b.addEventListener('click',()=>{if(b.dataset.m==='n')fresh();else m=b.dataset.m;draw()}));draw()})();
</script>
</figure>

**Tuning, step by step.** The team runs these steps in order.

1. **It splits the data** into training, validation and test sets. With a split by time, the validation period comes before the test period (See A2.6.1).
2. **It tunes the learning rate first**, on a log scale. The learning rate has the largest effect and interacts with every other choice. At a wrong rate the loss oscillates or stalls, so every other comparison is meaningless.
3. **It tunes the batch size, then regularization.** It retunes the learning rate with the batch size (See B1.6.2). Then it tunes the L2 lambda or weight decay, typically 0.001 to 0.01, and dropout, typically 0.2 to 0.3 (See B1.4.4).
4. **It tunes the architecture size:** widths, number of layers, embedding dimension. Then it checks the learning rate once more, because a larger model can need a different one.
5. **It goes coarse to fine.** It searches wide with short runs, such as one epoch or a sample of the data. Then it narrows the range around the best runs and trains longer.
6. **It stops bad runs early.** It compares the runs on the target metric after a fraction of training and stops the ones far behind. This is called successive halving.
7. **It explains the result with an ablation**: it changes one thing at a time.
8. **It scores the test set once**, at the end.

**Three search methods.**

| Method | How | When |
|---|---|---|
| Grid | every combination of listed values | 1 or 2 parameters. The cost multiplies: 4 parameters x 5 values = 625 runs |
| Random | each parameter drawn independently | the default for 3 or more parameters |
| Bayesian optimization | a model of the metric against the hyperparameters, fitted to the runs so far, picks the next run where improvement is likely | each run takes hours, so the runs are few |

**Why random search beats grid search.** Only a few parameters matter much. With 9 runs, a 3 x 3 grid tests only 3 values of the parameter that matters. Random search tests 9 (Bergstra and Bengio 2012, check against the paper).

<figure class="viz" id="viz-B1-6-3-grid">
<svg viewBox="0 0 700 290" role="img" aria-label="Nine runs as a 3 by 3 grid and nine random runs, over a parameter that matters and one that barely matters, with the distinct values of the parameter that matters marked below each panel"></svg>
<figcaption>Nine runs each. The horizontal parameter matters, and the vertical one barely matters. The marks under each panel are the distinct values of the horizontal parameter that the runs test: 3 for the grid, 9 for random search. The random points are an illustration.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-6-3-grid'),svg=f.querySelector('svg');
const G=[];[0.2,0.5,0.8].forEach(x=>[0.2,0.5,0.8].forEach(y=>G.push([x,y])));
const R=[[0.08,0.62],[0.17,0.25],[0.29,0.83],[0.38,0.44],[0.51,0.12],[0.6,0.7],[0.69,0.35],[0.81,0.9],[0.93,0.52]];
const panel=(x0,pts,title,c)=>{const W=280,H=170,y0=50,px=v=>x0+v*W,py=v=>y0+H-v*H,xs=[...new Set(pts.map(p=>p[0]))];
let g=`<text x="${x0}" y="36" font-size="14" fill="var(--ink)">${title}</text><rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="none" stroke="var(--line)" stroke-width="1.5"/>`;
pts.forEach(p=>{g+=`<line x1="${px(p[0])}" y1="${py(p[1])}" x2="${px(p[0])}" y2="${y0+H+14}" stroke="${c}" stroke-width="1" stroke-dasharray="3 3" stroke-opacity="0.6"/><circle cx="${px(p[0])}" cy="${py(p[1])}" r="6" fill="${c}"/>`});
xs.forEach(v=>{g+=`<line x1="${px(v)}" y1="${y0+H+8}" x2="${px(v)}" y2="${y0+H+22}" stroke="${c}" stroke-width="3"/>`});
g+=`<text x="${x0}" y="${y0+H+42}" font-size="13" fill="var(--ink)">${xs.length} distinct values of the parameter that matters</text>`;return g};
svg.innerHTML=panel(40,G,'Grid, 3 x 3 = 9 runs','var(--c3)')+panel(380,R,'Random, 9 runs','var(--c1)')+
`<text x="22" y="135" font-size="13" fill="var(--mute)" transform="rotate(-90 22 135)" text-anchor="middle">barely matters</text><text x="350" y="282" text-anchor="middle" font-size="13" fill="var(--mute)">horizontal: the parameter that matters, such as the learning rate</text>`})();
</script>
</figure>

**Why validation, never test.** Choosing the best of 50 runs by test score picks the configuration that scored high on those test rows partly by chance. The test number then overstates live performance, and no unbiased estimate is left. So the team tunes on validation and scores the test set once, at the end.

**The rule.** Tune on validation. Tune the learning rate first, on a log scale, then the batch size with the rate, then regularization, then the architecture. Use random search for 3 or more parameters, and Bayesian optimization when runs are expensive. Go coarse to fine, stop bad runs with a lenient first cut, and change one thing at a time to explain a gain.

**What goes wrong.**

- **Tuning on the test set.** The reported number is optimistic, and nothing unbiased is left to measure with.
- **A uniform draw of the learning rate.** 90% of the trials fall above 0.01, and under 1% fall near the ranker's 0.001.
- **A grid over many parameters.** 4 parameters with 5 values each cost 625 runs, and the parameter that matters still gets only 5 values.
- **A strict first cut.** A run with a low learning rate starts slowly. It can be stopped although it would finish best, so keep the first cut lenient.
- **Three changes at once.** A run that changed the learning rate, the depth and the dropout together, and improved, does not show which change helped. Re-run each change alone before keeping all three.

> KEY: Tune on validation and score the test set once. Order: learning rate, then batch size with the rate, then regularization, then architecture, then the learning rate again. Draw the learning rate on a log scale: uniform draws put 90% of trials above 0.01. Prefer random search to a grid, because 9 random runs test 9 values of the parameter that matters and a 3 x 3 grid tests 3.

**Same pattern elsewhere.** The ranker's tuning recipe applies the same order to its own settings: weight decay and dropout against overfitting, width and depth against underfitting (See A5.4.8). Any other model, such as an image classifier or a speech model, is tuned the same way. The general principle: spend the runs where the metric changes most, and keep the data that reports the final number out of every choice.

#### Check yourself

1. A search draws 20 learning rates uniformly on [0.00001, 0.1]. Walk through how many fall between 0.0001 and 0.001 on average, and how many fall there with log-scale draws. Why the difference?
2. A team tunes 4 hyperparameters of a speech model with a grid of 5 values each. Each run takes 3 hours. What do you suggest, and why?
3. A team trains 50 configurations, picks the one with the best test AUC, and reports that AUC as the expected live result. What is wrong, and what should they do?

<details><summary>Answers</summary>

1. Uniform draws: that range is 0.0009 of the interval's length 0.09999, about 0.9%, so 20 x 0.9% = 0.18 trials, usually none. Log-scale draws: log10(lr) is uniform in [-5, -1], and that range is one of four equal parts, so 25%, which is 5 trials. A uniform draw spends 90% of the trials on 0.01 to 0.1, because that range is 90% of the length.
2. The grid costs 5^4 = 625 runs, 1,875 hours, and tests only 5 values of the parameter that matters. Use random search, which tests a new value of every parameter in every run. Because each run takes hours, Bayesian optimization fits: it uses the finished runs to pick the next one. Go coarse to fine, and stop bad runs early with a lenient first cut.
3. Picking by test score selects a configuration that scored high on those test rows partly by chance, so the reported AUC overstates live performance, and no unbiased estimate is left. They should pick on the validation set and score the test set once, at the end.

</details>

*Source: core B1.6 (Hyperparameter Tuning); core A5.4 (Tuning strategy: overfitting and underfitting); review R02 #46.*

#### What to remember

- A fixed learning rate is slow if small and overshoots late if large. Cosine annealing goes from lr_max to lr_min: 0.001 at the start, 0.000505 halfway, and 0.00001 at the end.
- Warmup ramps the rate linearly from 0 over the first steps, because early gradients are large and inconsistent.
- The ranker runs its schedule in steps over one pass of its weekly training window, about 930,000 steps at batch 256, not over 100 epochs.
- A bigger batch gives fewer steps of the same length. So raise the rate by k for SGD with momentum and by sqrt(k) or less for Adam, and keep warmup. For the ranker, batch 256 -> 1024 gives lr 0.001 -> 0.002.
- InfoNCE is the exception: a bigger batch adds negatives and changes the loss itself. Re-tune the learning rate and the temperature together, and measure.
- Three schedule shapes: step decay, exponential decay and cosine annealing. Cosine is the default. Set T to the length of the actual run: a one-pass run with T = 100 epochs ends at 0.0009998, almost lr_max.
- Tune on validation and score the test set once. Tune the learning rate first, on a log scale: uniform draws on [0.00001, 0.1] put 90% of trials above 0.01. Random search beats a grid, because 9 random runs test 9 values of the parameter that matters and a 3 x 3 grid tests 3.

## B1.7 Attention and transformers

How does attention weight a sequence, and what does a transformer block add? A user's watch history is a sequence of videos, and each video is an embedding, a list of 64 numbers. Mean pooling averages the list with equal weights. Attention computes a weight for each video from the input itself, so the videos that match the current query count more. This module teaches the attention step and the four pieces around it: scaling, masking, heads and positions. Then it teaches the transformer block that wraps attention, and the cost, which grows with the square of the sequence length. It comes last in this section because the block reuses the residual connections of B1.3.2 and the LayerNorm of B1.3.3. Part A uses attention in the watch-history encoder (See A3.4.5) and in target attention (See A3.4.4).

### B1.7.1 Attention and the transformer block

**The question.** How does attention turn a sequence of vectors into a weighted average? What does a transformer block add around it? And what does attention cost?

A **vector** here is a list of numbers, such as a 64-number embedding. The **dot product** of two vectors, written a . b, multiplies them number by number and adds the products. A large dot product means the two lists are high in the same places.

| Vector a | Vector b | Products | Dot product |
|---|---|---|---|
| [1, 1, 1, 1] | [1, 1, 0, 0] | 1, 1, 0, 0 | 2 |
| [1, 1, 1, 1] | [1, -1, 0, 0] | 1, -1, 0, 0 | 0 |

**Attention** gives each position of a sequence three vectors, made by three learned tables of weights from the position's embedding. The **query** says what this position looks for. The **key** says what a position offers for matching. The **value** is what a position passes on. d_k is the number of numbers in each query and key.

> EXAMPLE: One query scores three history videos, with d_k = 4 (an illustration). Each value shows 2 of its numbers: number 1 is high for comedy and number 2 for romance, as in A3.4.2.
>
> | Video | Key | Query . key, with query [1, 1, 1, 1] | Divided by sqrt(4) = 2 | Weight after the softmax | Value |
> |---|---|---|---|---|---|
> | comedy | [1, 1, 1, 1] | 4 | 2 | 0.665 | (1.0, 0.0) |
> | comedy | [1, 1, 0, 0] | 2 | 1 | 0.245 | (0.8, 0.2) |
> | romance | [1, -1, 0, 0] | 0 | 0 | 0.090 | (0.1, 0.9) |
>
> The output is 0.665 x (1.0, 0.0) + 0.245 x (0.8, 0.2) + 0.090 x (0.1, 0.9) = (0.870, 0.130). Mean pooling gives each video the weight 1/3, and so gives (0.633, 0.367).

Attention for one position runs five steps.

1. Three learned tables turn every position's embedding into a query, a key and a value.
2. The attention layer scores this position's query against every key: the dot product, divided by sqrt(d_k). Here 4, 2 and 0 become 2, 1 and 0.
3. The mask sets the score of every padding slot to minus infinity (explained below).
4. The softmax turns the scores into weights that sum to 1. It takes exp of each score and divides by their sum: exp(2) = 7.39, exp(1) = 2.72 and exp(0) = 1 give 7.39 / 11.11 = 0.665, then 0.245 and 0.090 (See B1.1.2).
5. The output for this position is the weighted average of the values. So the output is mostly the first video's value. Mean pooling is the special case in which every weight is equal.

<figure class="viz" id="viz-B1-7-1-steps">
<svg viewBox="0 0 700 290" role="img" aria-label="One query scoring three history videos: dot products 4, 2 and 0, divided by 2 to give scores 2, 1 and 0, softmax weights 0.665, 0.245 and 0.090, and the weighted average of the values">
<text x="8" y="22" font-size="15" fill="var(--ink)">The query [1, 1, 1, 1] scores three history videos, with d_k = 4.</text>
<g font-size="13" fill="var(--mute)"><text x="10" y="58">video</text><text x="92" y="58">key</text><text x="212" y="58">query . key</text><text x="318" y="58">/ sqrt(4)</text><text x="400" y="58">softmax weight</text><text x="566" y="58">value</text></g>
<g font-size="14" fill="var(--ink)">
<text x="10" y="96">comedy</text><text x="92" y="96">[1, 1, 1, 1]</text><text x="240" y="96">4</text><text x="340" y="96">2</text><text x="566" y="96">(1.0, 0.0)</text>
<text x="10" y="136">comedy</text><text x="92" y="136">[1, 1, 0, 0]</text><text x="240" y="136">2</text><text x="340" y="136">1</text><text x="566" y="136">(0.8, 0.2)</text>
<text x="10" y="176">romance</text><text x="92" y="176">[1, -1, 0, 0]</text><text x="240" y="176">0</text><text x="340" y="176">0</text><text x="566" y="176">(0.1, 0.9)</text></g>
<g fill="var(--c1)" fill-opacity="0.6"><rect x="400" y="80" width="99.8" height="22" rx="3"/><rect x="400" y="120" width="36.8" height="22" rx="3"/><rect x="400" y="160" width="13.5" height="22" rx="3"/></g>
<g font-size="14" fill="var(--ink)"><text x="506" y="96">0.665</text><text x="443" y="136">0.245</text><text x="420" y="176">0.090</text></g>
<line x1="8" y1="200" x2="692" y2="200" stroke="var(--line)"/>
<text x="8" y="226" font-size="14" fill="var(--ink)">Output = 0.665 x (1.0, 0.0) + 0.245 x (0.8, 0.2) + 0.090 x (0.1, 0.9) = (0.870, 0.130)</text>
<text x="8" y="252" font-size="14" fill="var(--c2)">Mean pooling gives every video the weight 1/3, so it gives (0.633, 0.367).</text>
<text x="8" y="278" font-size="13" fill="var(--mute)">The weights come from the input, so a different query gives different weights over the same videos.</text>
</svg>
<figcaption>Attention for one query, step by step: dot products, division by sqrt(d_k), softmax, then the weighted average of the values. The bar lengths show the weights.</figcaption>
</figure>

**Four pieces around the attention step.**

| Piece | What it does | Without it |
|---|---|---|
| Scaling by sqrt(d_k) | keeps the scores near variance 1 | the softmax puts almost all weight on one key, and its gradients go near 0 |
| Masking | gives padding slots the score minus infinity, so their weight is exp(-infinity) = 0 | padding slots get weight and enter the average |
| Multi-head | h heads, each with its own three tables on d / h numbers; their outputs are joined and mixed by a fourth table, Wo | one set of weights per position, so one notion of relevance |
| Position information | adds a learned embedding per position to each input, or a fixed sinusoidal one | the output ignores order: shuffling the inputs shuffles the outputs the same way |

**Why divide by sqrt(d_k).** A dot product adds d_k products. Suppose each product has variance 1. Then the sum has variance d_k, so its typical size is sqrt(d_k): 2 at d_k = 4, 8 at d_k = 64. Dividing by sqrt(d_k) brings the scores back near variance 1. Without it, larger heads give larger scores, and the softmax gives almost all the weight to the top key. Its slope then goes near 0, so the gradient that trains the query and key tables goes near 0 too. Move the slider to see it.

<figure class="viz" id="viz-B1-7-1-scale">
<div class="ctl"><button type="button" data-m="y">Divide by sqrt(d_k)</button><button type="button" data-m="n">Do not divide</button><label for="B171d">d_k</label><input type="range" id="B171d" min="0" max="2" step="1" value="1"><output id="B171o"></output></div>
<svg viewBox="0 0 700 250" role="img" aria-label="Softmax weights of three keys with and without division by sqrt(d_k), for the chosen d_k, with the slope of the top weight"></svg>
<figcaption>An illustration: without the division, the raw scores are sqrt(d_k) x [2, 1, 0], because a dot product's typical size grows as sqrt(d_k). The slope of the top weight, p x (1 - p), is how much that weight changes when its score changes by 1.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-7-1-scale'),svg=f.querySelector('svg'),r=f.querySelector('#B171d'),o=f.querySelector('#B171o'),bs=[...f.querySelectorAll('button')];
const D=[4,16,64];let m='y';
const fw=v=>v>=0.999&&v<1?v.toFixed(4):v>=0.01?v.toFixed(3):String(+v.toPrecision(2));
const draw=()=>{const d=D[+r.value],q=Math.sqrt(d),sc=[2,1,0].map(s=>m==='y'?s:s*q),ex=sc.map(Math.exp),t=ex.reduce((a,b)=>a+b,0),w=ex.map(e=>e/t),sl=w[0]*(1-w[0]);o.textContent=d;
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">${m==='y'?'d_k = '+d+', divided by sqrt('+d+') = '+q+': the scores are [2, 1, 0] at every d_k.':'d_k = '+d+', not divided: the scores are '+q+' x [2, 1, 0] = ['+sc.join(', ')+'].'}</text>
<text x="8" y="44" font-size="15" fill="var(--c2)">The top weight is ${fw(w[0])}, and its slope is ${fw(sl)}${m==='n'&&d>4?', so its gradient is near 0.':'.'}</text>`;
['comedy','comedy','romance'].forEach((n,i)=>{const y=70+i*44,bw=w[i]*400;g+=`<text x="8" y="${y+19}" font-size="14" fill="var(--ink)">key ${i+1}, ${n}</text><text x="150" y="${y+19}" font-size="13" fill="var(--mute)">score ${sc[i]}</text><rect x="240" y="${y+2}" width="400" height="24" rx="3" fill="none" stroke="var(--line)"/><rect x="240" y="${y+2}" width="${Math.max(1,bw).toFixed(1)}" height="24" rx="3" fill="var(--c1)" fill-opacity="0.6"/><text x="${(246+Math.max(1,bw)).toFixed(1)}" y="${y+19}" font-size="13" fill="var(--ink)">${fw(w[i])}</text>`});
g+=`<text x="8" y="226" font-size="13" fill="var(--mute)">Slope of the top weight: 0.223 when divided; without division 0.115 at d_k = 4, 0.018 at 16 and 0.00034 at 64.</text>`;
svg.innerHTML=g;bs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===m)))};
bs.forEach(b=>b.addEventListener('click',()=>{m=b.dataset.m;draw()}));r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Masking, with numbers.** The history encoder pads every history to 50 slots (See A3.4.5). Take a history of 3 videos with scores 1.0, 0.5 and 2.0, and 47 padding slots with score 0. Without the mask, the padding slots add 47 x exp(0) = 47 to the softmax sum, so padding gets 80.0% of the weight. With the mask, padding gets exp(-infinity) = 0, and the three videos get 23.1%, 14.0% and 62.9%.

**Heads and parameters in the history encoder.** The encoder has hidden size d = 64 and 4 heads, so each head works on 64 / 4 = 16 numbers. For a 50-slot history, each head computes 50 x 50 scores and a 50 x 16 output. The four outputs are joined into 50 x 64 and mixed by Wo. The four tables Wq, Wk, Wv and Wo are each 64 x 64, so one attention layer has 4 x 64 x 64 = 16,384 weights, with biases left out. Splitting into heads does not change the count: each head's query table is 64 x 16 = 1,024 weights, and 4 heads x 3 tables x 1,024 + 4,096 for Wo = 16,384.

**The transformer block.** The block wraps attention in two residual sub-blocks, each followed by LayerNorm. This order is called post-norm, and the history encoder uses it.

```
x = LayerNorm(x + Attention(x))
x = LayerNorm(x + FFN(x))
```

The FFN, a feed-forward network, is a small stack of dense layers applied to each position separately. Each `x + ...` is a residual connection: it gives the gradient a path that skips the product of layers (See B1.3.2). LayerNorm keeps each position's numbers in range (See B1.3.3). Vaswani et al. 2017 introduced this block and the sqrt(d_k) scaling (check against the paper).

**Self-attention and target attention.**

| | Query from | Keys and values from | Output | Runs |
|---|---|---|---|---|
| Self-attention | each history position | the same history | one vector per position | once per request, the same for every candidate |
| Target attention (DIN) | the candidate video | the user's history | one history vector per candidate | once per candidate, 100 times per request |

**Cost grows with the square of the sequence length.** Self-attention computes n x n scores per head per layer. 50 actions give 2,500 pairs, and 500 give 250,000, 100 times more. Target attention computes history length x candidates: 50 x 100 = 5,000 per request. So a long history is encoded offline, and request-time attention runs on a short one (See A3.4.3).

**The rule.** Use attention when the weight of each element should depend on the input. Divide the scores by sqrt(d_k), mask the padding, add position information, and wrap the layer in residual connections and LayerNorm. Keep request-time sequences short, because the cost grows as n x n.

**What goes wrong.**

- **No scaling.** At d_k = 64 without the division, the top weight is 0.9997 and its slope 0.00034, so the query and key tables barely learn.
- **No mask.** Padding takes 80.0% of the weight in the example, and the output is mostly padding.
- **No position information.** "Romance after comedy" and "comedy after romance" give the same outputs, only shuffled.
- **A long history at request time.** 500 actions cost 250,000 scores per head per layer, 100 times the cost of 50.

> KEY: Attention scores a query against every key, divides by sqrt(d_k), masks padding, and turns the scores into softmax weights over the values: scores [2, 1, 0] give weights [0.665, 0.245, 0.090]. Mean pooling is the case with equal weights. A transformer block wraps attention and an FFN in residual connections with LayerNorm. Self-attention costs n x n scores, so 500 actions cost 100 times as much as 50.

**Same pattern elsewhere.** In this system, attention runs in the watch-history encoder (See A3.4.5), in DIN as a ranking-side option (See A3.4.4), as self-attention inside one tower (See A4.3.4), in AutoInt among the ranker alternatives (See A5.3.10), and in the content encoders BERT and CLIP (See A3.5.2). A translation model or a language model uses the same block over the words of a sentence. The general principle: when an average should favour the elements that match a query, compute the weights from the input.

#### Check yourself

1. A query [1, 0, 1, 0] scores three keys: [1, 0, 1, 0], [0, 1, 0, 1] and [1, 1, 1, 1], with d_k = 4. Walk through the dot products, the scaled scores and the softmax weights. Use exp(1) = 2.72.
2. A music app wants self-attention over the last 1,000 songs at request time, instead of 50. How many scores does one head compute per layer, and how many times the current cost is that? What does this system do instead?
3. A team removes the division by sqrt(d_k) from a model with d_k = 64. Training stalls. Explain the mechanism.

<details><summary>Answers</summary>

1. Dot products: 1 + 0 + 1 + 0 = 2, then 0, then 1 + 0 + 1 + 0 = 2. Divided by sqrt(4) = 2, the scores are 1, 0 and 1. The softmax gives 2.72 / (2.72 + 1 + 2.72) = 0.422, then 1 / 6.44 = 0.155, then 0.422. The two keys that match the query share most of the weight.
2. 1,000 x 1,000 = 1,000,000 scores per head per layer, against 50 x 50 = 2,500, so 400 times as many. This system encodes a long history offline and runs request-time attention on a short one.
3. A dot product of 64 products has a typical size of sqrt(64) = 8. Without the division, scores such as [16, 8, 0] go into the softmax, which then puts 0.9997 of the weight on the top key. The softmax's slope is then near 0, 0.00034 for the top weight, so almost no gradient reaches the query and key tables, and they barely learn.

</details>

*Source: core B1.7 (Attention and the Transformer Block); core A3.4 (Architecture: Locked Design; Technical Details (Deferred Implementation); Why Transformer for Sequences?; Target Attention (DIN): History Weighted by the Candidate); review R02 #48.*

#### What to remember

- Attention gives each position a query, a key and a value from learned tables. A score is query . key / sqrt(d_k), the softmax turns scores into weights, and the output is the weighted average of the values: scores [2, 1, 0] give [0.665, 0.245, 0.090].
- Mean pooling is attention with equal weights. In the example it gives (0.633, 0.367), where attention gives (0.870, 0.130).
- Dividing by sqrt(d_k) keeps the scores near variance 1. Without it, at d_k = 64, the top weight is 0.9997 and the softmax's gradients go near 0.
- The mask gives padding the score minus infinity, so its weight is 0: unmasked, 47 padding slots take 80.0% of the weight. Position embeddings add the order that attention ignores.
- Multi-head splits d = 64 into 4 heads of 16. One attention layer has 4 x 64 x 64 = 16,384 weights, with or without heads.
- A post-norm transformer block is x = LayerNorm(x + Attention(x)), then x = LayerNorm(x + FFN(x)). The residuals give the gradient a path around the product of layers.
- Self-attention runs once per request and costs n x n: 2,500 scores at 50 actions, 250,000 at 500. Target attention (DIN) runs once per candidate: 50 x 100 = 5,000 per request.
