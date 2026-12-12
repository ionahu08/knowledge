## B1.4 Regularization and overfitting

How do you see overfitting, and which tools fight it? Modules B1.1 to B1.3 made training work: the loss decreases, and the gradient reaches every layer. But a loss that decreases on the training data is not enough. The model can memorize that data, noise included, and then score badly on new data. This module shows the signature of overfitting in the training and validation curves. Then it covers the three tools that fight it: an L2 or L1 penalty in the loss, dropout in the forward pass, and early stopping outside the loss. It also separates overfitting from concept drift, because both raise the validation loss and they need different fixes.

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

> NOTE: Taught for now in B1.4.1, "Dropout" and "Why divide by 0.7" (See B1.4.1). Core B1.4 covers this topic.

### B1.4.3 L2 and L1 penalties

> NOTE: Taught for now in B1.4.1, "L2 vs L1" (See B1.4.1). Core B1.4 covers this topic.

### B1.4.4 Early stopping, and combining the tools

> NOTE: Taught for now in B1.4.1, the epoch table with "Keep the epoch 3 checkpoint", and "Three tools, each acting in a different place" (See B1.4.1). Core B1.4 covers this topic.

### B1.4.5 Counting parameters, and model size vs data size

> NOTE: Not in the notes yet. Core B1.4 and the outline cover this topic (overview.html).

#### What to remember

- The signature of overfitting: training loss keeps decreasing while validation loss stops decreasing, then rises. Keep the checkpoint with the lowest validation loss: epoch 3, at 0.47, in the example.
- L2 acts in the loss, dropout in the forward pass during training, and early stopping outside the loss. Because they act in different places, they stack.
- Dropout with p = 0.3 sets about 307 of 1,024 units to 0 at each step. Inverted dropout divides the kept units by 1 - p in training, so the test code needs no correction, and `model.eval()` turns dropout off.
- L2's push is 2 x lambda x weight, so it shrinks with the weight and small weights stay above 0. L1 pushes every non-zero weight by lambda, so a weight whose data gradient is smaller than lambda ends at exactly 0, and L1 selects features.
- A rising validation loss can also be concept drift. Score a held-out slice from the training period: an overfit model is bad there too, and a drifted model is not. Drift needs retraining on recent data, not more regularization.

## B1.5 Optimizers

How does each optimizer turn a gradient into a weight change? Backpropagation gives every weight a gradient (See B1.1.1), and B1.3 kept that gradient in a usable range. Step 3 still has to decide how far to move each weight. Plain gradient descent moves every weight by the learning rate times its gradient. Momentum and Adam keep running averages for each weight, so the same gradient can give a different step. This module feeds the same gradients to each optimizer and compares the steps. It comes after B1.4 because AdamW changes where the weight penalty of B1.4 is applied: in the update, instead of in the loss.

### B1.5.1 Gradient descent and momentum

> NOTE: Taught for now in B1.5.2, parts 1 and 2, "Plain gradient descent" and "SGD with momentum" (See B1.5.2). Core B1.5 covers this topic.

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

> NOTE: Not in the notes yet. Core B1.5 and the outline cover this topic (overview.html).

### B1.5.4 Adagrad, RMSProp, and which optimizer for which parameters

> NOTE: Not in the notes yet. Core B1.5 and the outline cover this topic (overview.html).

#### What to remember

- An optimizer is the rule of Step 3. Plain gradient descent steps lr x gradient, so a flipping gradient moves the weight back and forth by a full step each time.
- Momentum 0.9 adds up agreeing gradients, up to 10 times one step, and cancels flipping ones, to steps of about 0.53.
- Adam divides each weight's running mean gradient by its own recent gradient size. So gradients of 1 and of 0.1 both give a step of about 1 lr.
- Bias correction prevents a first step 3.16 times too large. eps goes outside the square root; inside it, the floor is 10,000 times larger.
- Adam stores 2 extra numbers per weight: about 256 GB for a 128 GB embedding table.
- The ranker uses AdamW for its dense layers. Its embedding tables use row-wise Adagrad with no weight decay, because dense AdamW shrinks and moves rows that are absent from the batch.

## B1.6 Learning rate schedule and batch size

How should the learning rate change over training and with batch size? B1.1 showed that the learning rate sets the step length: too small is slow, and too large overshoots or diverges. B1.5 showed how each optimizer turns a gradient into a step. This module changes the learning rate itself, in two ways. First, a schedule starts the rate high and ends it low, with a warmup ramp at the start. Second, a change of batch size changes the number of steps per epoch, so the rate must change with it. The rule differs for SGD with momentum and for Adam, and InfoNCE breaks both rules.

### B1.6.1 Changing the learning rate during training

> NOTE: Taught for now in B1.6.2, from "A fixed rate fails at one end of training" to "Warmup" and its figure (See B1.6.2). Core B1.6 covers this topic.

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

> NOTE: Not in the notes yet. Core B1.6 and the outline cover this topic (overview.html).

#### What to remember

- A fixed learning rate is slow if small and overshoots late if large. Cosine annealing goes from lr_max to lr_min: 0.001 at the start, 0.000505 halfway, and 0.00001 at the end.
- Warmup ramps the rate linearly from 0 over the first steps, because early gradients are large and inconsistent.
- The ranker runs its schedule in steps over one pass of its weekly training window, about 930,000 steps at batch 256, not over 100 epochs.
- A bigger batch gives fewer steps of the same length. So raise the rate by k for SGD with momentum and by sqrt(k) or less for Adam, and keep warmup. For the ranker, batch 256 -> 1024 gives lr 0.001 -> 0.002.
- InfoNCE is the exception: a bigger batch adds negatives and changes the loss itself. Re-tune the learning rate and the temperature together, and measure.

## B1.7 Attention and transformers

How does attention weight a sequence, and what does a transformer block add?

### B1.7.1 Attention and the transformer block

> NOTE: Not in the notes yet. Core B1.7 and the outline cover this topic (overview.html).
