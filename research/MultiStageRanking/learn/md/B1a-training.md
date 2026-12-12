# B1 Training a neural network

Every model in this system is a neural network, and every one is trained by the same loop. This section explains that loop: how a loss becomes weight updates, and which choices keep training stable and stop it from overfitting.

**How this section fits.** Part A built the system around two trained networks: the two-tower model in retrieval (See A4.3) and DCNv2 with three heads in ranking (See A5.3). Part A used the training mechanics without teaching them in general form. This section teaches each mechanic once, with the ranker as the running example. It answers one question: how does a network turn a loss into weight updates, and which choices keep that training stable?

- Module B1.1: one training update, and how the loss is computed from the heads' raw outputs (See B1.1).
- Modules B1.2 and B1.3: activations, and why gradients vanish or explode in deep networks (See B1.2, B1.3).
- Module B1.4: overfitting and the tools that fight it (See B1.4).
- Modules B1.5 and B1.6: the optimizers, and how the learning rate changes over training and with batch size (See B1.5, B1.6).
- Module B1.7: attention and the transformer block (See B1.7).
- Where Part A uses it: A4.4 trains retrieval with InfoNCE, which is the cross-entropy of B1.1 over one batch (See A4.4). A5.4 keeps the ranker's own settings and the reason for each one (See A5.4.8). This section explains the mechanics behind those settings.
- Section B2 covers the statistics of A/B tests and does not depend on this section. So this section can be read on its own, or one module at a time when a Part A page points here.

## B1.1 Loss, backpropagation and the update

What happens in one training update, and how is the loss computed from the model's raw outputs? Both the two-tower model and DCNv2 are neural networks. They are trained separately, each with its own data, loss and schedule. But both use the same kind of training loop. The loop shows the model a batch of logged examples, measures how wrong it is, changes the weights a little, and repeats. This module takes one pass of that loop apart. It comes first in this section because every later module changes one part of the loop. Activations and normalization change the forward and backward pass, regularization changes the loss, and optimizers and schedules change the update.

**Used by:** mostly the ranker: training it (See A5.4), its architecture (See A5.3) and debugging it (See A5.6). Also embedding sizes (See A3.2), overfitting vs concept drift (See A2.5.4), and the watch-history transformer and Wukong (See A3.4, A5.7).

**The module in four points.** Each point is taught in the topic named after it.

1. **One training step** (See B1.1.1). Compute the loss, then backpropagation computes the gradients, then the update changes the weights: `w = w - lr * gradient`. The loss says how wrong the model is, the gradient says which way to change, and only the update changes a weight.
2. **What a gradient is** (See B1.1.1). It is how much the loss changes when w changes a little. A gradient of -15.8 means a larger w gives a smaller loss, so the update raises w. The gradient points where the loss rises fastest, and the update takes a small step the other way.
3. **A sigmoid output takes BCE, not MSE** (See B1.1.1). The BCE gradient is p - y, because the log cancels the sigmoid's slope. The MSE gradient keeps that slope, so a confidently wrong prediction barely learns. At p = 0.0067 and y = 1, BCE gives -0.99 and MSE only -0.013.
4. **The loss function owns the activation** (See B1.1.2). The heads output logits, and the fused losses compute the loss from them. A sigmoid stored in float32 becomes exactly 1.0 above z = 17.33, and then a loss computed by hand is inf or NaN.

Backpropagation through many layers is taught in B1.3 (See B1.3.1). The optimizers that run the update are taught in B1.5 (See B1.5.2).

### B1.1.1 The three steps of one update


**The question.** What happens in one training update? It has three steps with three different jobs, and they are easy to mix up.

> EXAMPLE: A model with one weight, w. It predicts a number from one input: prediction = w x input.
>
> | Quantity | Value |
> |---|---|
> | Input | 2 |
> | Target, the correct answer | 6 |
> | Starting weight w | 1 |
> | L2 penalty strength, lambda | 0.1 (the ranker's weight decay is 0.001; 0.1 makes the penalty easy to see) |
> | Learning rate, lr | 0.01 |

First the forward pass computes the prediction: 1 x 2 = 2. The target is 6, so it is 4 too low. Then one update runs three steps:

| Step | Job | Formula | Changes a weight? |
|---|---|---|---|
| 1. Loss definition | says what "wrong" means | `L(w) = (y_hat - y)^2 + lambda * w^2`, where `y_hat = w * x` | no |
| 2. Backpropagation | computes the gradient: if w goes up a tiny bit, how much does the loss go up or down? For example, w from 1 to 1.001 moves the loss from 16.1 to about 16.0842, a change of -0.0158, which is -15.8 per unit of w. It uses the chain rule | `dL/dw = 2 * (y_hat - y) * x + 2 * lambda * w`. The first term is the chain rule: `dL/dy_hat = 2 * (y_hat - y)` times `dy_hat/dw = x`. The second term is the penalty's slope | no |
| 3. Gradient descent | updates the weight | `w_new = w - lr * dL/dw` | yes |

- **MSE** (mean squared error) is the average of the squared errors over many examples.
- **In the example the gradient is -15.8** (worked in the code below). It is negative, so a larger w gives a smaller loss.

> KEY: The gradient tells each weight which way makes the loss go up fastest, so the update moves each weight a small step the opposite way, so that the loss can decrease in the fastest way. "Fastest" holds only for a small step, because the slope is measured at the current w.

**The same three steps with binary cross-entropy (BCE).** The ranker's click and watch>30s heads use this loss, because their labels are 0 or 1 (See A5.4). Here `y` is 0 or 1, and `sigmoid(z) = 1 / (1 + e^(-z))` turns any number into a probability between 0 and 1.

| Step | Job | Formula | Changes a weight? |
|---|---|---|---|
| 1. Loss definition | says what "wrong" means | `L(w) = -[y * log(p) + (1 - y) * log(1 - p)] + lambda * w^2`, where `z = w * x` and `p = sigmoid(z)` | no |
| 2. Backpropagation | computes the gradient | `dL/dw = (p - y) * x + 2 * lambda * w`. The chain rule: `dL/dz = p - y`, times `dz/dw = x`. The second term is the penalty's slope | no |
| 3. Gradient descent | updates the weight | `w_new = w - lr * dL/dw` | yes |

- **Only Step 1 changed.** Step 2 runs the same chain rule on a different loss. Step 3 is identical.
- **The gradient has the same shape:** (the gradient at the output) times input. At the output it is `2 * (y_hat - y)` for MSE and `p - y` for BCE.
- **`p - y` is between -1 and 1.** A click (y = 1) predicted at p = 0.1 gives -0.9, so w goes up. A non-click (y = 0) predicted at 0.1 gives 0.1, so w goes down a little. Negatives also produce a gradient (See A5.2.4).

**Why BCE and not MSE on a sigmoid output.** This is the loss of logistic regression, and of the ranker's click and watch heads. Take one row with label y = 1, where the model is confidently wrong: z = -5, so p = sigmoid(-5) = 0.0067.

| Loss | dL/dz | Why |
|---|---|---|
| MSE, `(p - y)^2` | `2 * (p - y) * p * (1 - p)` = -0.0132 | the sigmoid's slope, 0.0066 here, multiplies `2 * (p - y)` |
| BCE | `p - y` = -0.9933 | the log cancels the sigmoid's slope |

1. **The gradient stays large when the model is confidently wrong, because the log cancels the sigmoid's slope.** The gradient dL/dz is two slopes multiplied: how fast the loss changes with p, times how fast p changes with z (the sigmoid's slope, p(1 - p)).
   - **With MSE**, the loss's slope is 2(p - y), at most 2 in size. The sigmoid's slope is near 0 when p is near 0 or 1. So the product is near 0, and the worst predictions learn the slowest: -0.0132 here.
   - **With BCE**, for y = 1 the loss is -log(p), and its slope is -1/p. It is large exactly where the sigmoid's slope is small. Multiplied: -1/p x p(1 - p) = -(1 - p) = p - y. The p cancels, so the gradient is just p - y: -0.9933 here. A big mistake gives a big update.
2. **BCE is the negative log-likelihood of a 0/1 label.** So minimizing it is maximum likelihood: the standard way to fit a predicted probability.
3. **For logistic regression, BCE is convex in the weights.** It has one minimum, which gradient descent finds. MSE through a sigmoid is not convex.

Calibration is not a reason: both log loss and MSE on probabilities (the Brier score) are minimized by the true probability (See A7.5).

**The same three steps with cross-entropy (CE), for K classes.** The ranker's engagement head uses this loss: one softmax over 4 classes, none / like / share / rewatch (See A5.2). Here the label y is one-hot: y_k = 1 for the true class and 0 for the others. The one-weight model now has one weight per class, w_k.

| Step | Job | Formula | Changes a weight? |
|---|---|---|---|
| 1. Loss definition | says what "wrong" means | `L = -sum_k y_k * log(p_k) + lambda * sum_k w_k^2`, where `z_k = w_k * x` and `p_k = exp(z_k) / sum_j exp(z_j)` (softmax). With a one-hot y, the first term is just `-log(p_c)` for the true class c | no |
| 2. Backpropagation | computes the gradient, one per class | `dL/dw_k = (p_k - y_k) * x + 2 * lambda * w_k`. The chain rule: `dL/dz_k = p_k - y_k`, times `dz_k/dw_k = x` | no |
| 3. Gradient descent | updates every class's weight | `w_k_new = w_k - lr * dL/dw_k`, for every k | yes |

- **Only Step 1 changed again.** The gradient keeps the same shape: (the gradient at the output) times input, now one per class: `p_k - y_k`.
- **Every class gets a gradient.** The true class gets `p_c - 1`, which is negative, so its score goes up. Every other class gets `p_k`, which is positive, so its score goes down, more for the classes the model wrongly favoured.
- **BCE is the 2-class case.** With classes "click" and "no click", the sum has two terms, `-[y log p + (1 - y) log(1 - p)]`, which is BCE.
- **InfoNCE is this loss too.** The classes are the candidate videos in the batch, and the scores are divided by a temperature, so the gradient becomes `(p - y) / tau` (See A4.4.2).

<figure class="viz" id="viz-B1-1-1-steps">
<svg viewBox="0 0 720 150" role="img" aria-label="One update of the one-weight model: the forward pass, then Step 1 the loss, Step 2 backpropagation and Step 3 the update, then the next batch">
<defs><marker id="arr-2-1-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="337" y="20">says what wrong means</text><text x="503" y="20">changes nothing yet</text><text x="658" y="20">changes the weight</text></g>
<g stroke="var(--line)" fill="var(--soft)"><rect x="4" y="30" width="90" height="60" rx="8"/><rect x="122" y="30" width="118" height="60" rx="8"/><rect x="268" y="30" width="138" height="60" rx="8"/><rect x="434" y="30" width="138" height="60" rx="8"/></g>
<rect x="600" y="30" width="116" height="60" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="49" y="54">weight</text><text x="49" y="76" fill="var(--mute)">w = 1</text>
<text x="181" y="54">forward pass</text><text x="181" y="76" fill="var(--mute)">prediction 2</text>
<text x="337" y="54">Step 1: loss</text><text x="337" y="76" fill="var(--mute)">16 + 0.1 = 16.1</text>
<text x="503" y="54">Step 2: backprop</text><text x="503" y="76" fill="var(--mute)">gradient -15.8</text>
<text x="658" y="54">Step 3: update</text><text x="658" y="76" fill="var(--mute)">w = 1.158</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-2-1-1)"><path d="M96 60 H118"/><path d="M242 60 H264"/><path d="M408 60 H430"/><path d="M574 60 H596"/><path d="M658 92 V116 H49 V96"/></g>
<text x="356" y="138" text-anchor="middle" font-size="13" fill="var(--mute)">next batch: the three steps repeat from w = 1.158</text>
</svg>
<figcaption>One update, left to right. Only Step 3 changes the weight. Steps 1 and 2 compute the numbers that Step 3 uses.</figcaption>
</figure>

- **The loop repeats** the three steps on the next batch, from w = 1.158.
- **Step 1 decides which weight is best.** Without the penalty the best weight is 3, because 3 x 2 = 6. The penalty pulls it toward 0, so the best weight is 2.93. Steps 2 and 3 only move toward it.
- **In a real model** the loss is the average over the batch, so the gradient is the mean gradient over the batch (See B1.6.2).

**The same update in PyTorch.** Each step of the table is one call. This code runs the example above:

```python
import torch

w = torch.tensor(1.0, requires_grad=True)
x, y, lam, lr = 2.0, 6.0, 0.1, 0.01

loss = (w * x - y) ** 2 + lam * w ** 2   # Step 1, the loss: 16 + 0.1 = 16.1
loss.backward()                          # Step 2, backpropagation: w.grad = -16 + 0.2 = -15.8
with torch.no_grad():
    w -= lr * w.grad                     # Step 3, the update: 1 - 0.01 x (-15.8) = 1.158
w.grad.zero_()                           # clear w.grad before the next step
```

With a real model, an optimizer does Step 3 and the clearing. The loop over batches is:

```python
for x, y in dataloader:
    optimizer.zero_grad()      # clear old gradients
    y_hat = model(x)           # forward pass
    loss = loss_fn(y_hat, y)   # Step 1
    loss.backward()            # Step 2
    optimizer.step()           # Step 3: w = w - lr * gradient
```

- **Why `zero_grad()`:** PyTorch adds each new gradient onto the stored one. Without clearing, every step also uses the gradients of earlier batches. It can run at the start or the end of the loop, as long as it runs before the next `backward()`.
- **The update uses the gradient, not the input.** The rule is `w - lr * gradient`. The input 2 enters only through the chain rule: -8 per unit of prediction, times 2 per unit of w, gives -16.
- **`torch.no_grad()`:** PyTorch records every calculation that uses w, so that `backward()` can compute the gradient. The update is not part of the model, so it must not be recorded; without `no_grad()`, PyTorch raises an error. `optimizer.step()` does this for you.

**The learning rate sets the step length.** The figure repeats the update 10 times on the same example. Move the slider.

<figure class="viz" id="viz-B1-1-1-lr">
<div class="ctl"><label for="s211">Learning rate</label><input type="range" id="s211" min="0" max="9" step="1" value="1"><output id="o211"></output></div>
<svg viewBox="0 0 700 330" role="img" aria-label="Ten updates of the one-weight example at the chosen learning rate: the path of the weight on the loss curve, and the weight after each update"></svg>
<figcaption>Left: the loss for each value of w, with the path of 10 updates from w = 1. Right: the weight after each update, with the best weight 2.93 dashed. Move the slider through slow, smooth, overshooting and diverging.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-1-1-lr'),svg=f.querySelector('svg'),r=f.querySelector('#s211'),o=f.querySelector('#o211');
const LR=[0.005,0.01,0.03,0.06,0.1,0.12,0.16,0.2,0.23,0.26],X=2,Y=6,LAM=0.1,N=10;
const loss=w=>(w*X-Y)**2+LAM*w*w,grad=w=>2*(w*X-Y)*X+2*LAM*w,best=X*Y/(X*X+LAM);
const lx=w=>50+(w+1.5)*30,ly=L=>300-L*212/60;
const rx=k=>410+k*27,ry=w=>300-(w+4)*212/14;
const draw=()=>{const lr=LR[+r.value];o.textContent=lr;
const ws=[1];for(let k=0;k<N;k++){const w=ws[k];ws.push(w-lr*grad(w))}
const wN=ws[N],rr=1-lr*2*(X*X+LAM),d=Math.abs(wN-best);
const msg=rr<=-1?'Diverges: every update ends further from 2.93, and the loss grows.':rr<0?(d>0.05?'Overshoot: every update jumps past 2.93, and w is still jumping.':'Overshoot: every update jumps past 2.93, but the jumps shrink and w settles.'):(d>0.05?'Slow: every update moves toward 2.93, but the steps are small.':'Smooth: w reaches 2.93 without overshooting.');
let par='';for(let i=0;i<=180;i++){const w=-1.5+i*0.05,L=loss(w);if(L<=60)par+=(par?' L':'M')+lx(w).toFixed(1)+' '+ly(L).toFixed(1)}
let pth='',dots='',out=false;for(let k=0;k<=N;k++){const w=ws[k],L=loss(w);if(w<-1.5||w>7.5||L>60){out=true;break}const a=lx(w).toFixed(1),b=ly(L).toFixed(1);pth+=(k?' L':'M')+a+' '+b;dots+=`<circle cx="${a}" cy="${b}" r="${k?3.5:5.5}" fill="var(--c2)"/>`}
let rp='',rd='';for(let k=0;k<=N;k++){const a=rx(k).toFixed(1),b=ry(ws[k]).toFixed(1);rp+=(k?' L':'M')+a+' '+b;rd+=`<circle cx="${a}" cy="${b}" r="3.5" fill="var(--c2)"/>`}
const lt=[-1,1,3,5,7].map(w=>`<line x1="${lx(w)}" y1="300" x2="${lx(w)}" y2="306" stroke="var(--mute)"/><text x="${lx(w)}" y="321" text-anchor="middle" font-size="13" fill="var(--mute)">${w}</text>`).join('');
const rt=[0,2,4,6,8,10].map(k=>`<line x1="${rx(k)}" y1="300" x2="${rx(k)}" y2="306" stroke="var(--mute)"/><text x="${rx(k)}" y="321" text-anchor="middle" font-size="13" fill="var(--mute)">${k}</text>`).join('');
const ryt=[-4,0,4,8].map(w=>`<text x="${rx(0)-8}" y="${ry(w)+4}" text-anchor="end" font-size="13" fill="var(--mute)">${w}</text>`).join('');
const lyt=[0,20,40,60].map(L=>`<text x="${lx(-1.5)-8}" y="${ly(L)+4}" text-anchor="end" font-size="13" fill="var(--mute)">${L}</text>`).join('');
svg.innerHTML=`<text x="8" y="22" fill="var(--ink)" font-size="15">Learning rate ${lr}: after 10 updates w = ${wN.toFixed(2)}, and the loss is ${loss(wN).toFixed(2)}.</text>
<text x="8" y="44" fill="var(--c2)" font-size="15">${msg}</text>
<text x="50" y="64" fill="var(--mute)" font-size="13">loss for each w, and the path of the updates</text>
<text x="410" y="64" fill="var(--mute)" font-size="13">w after each update</text>
<line x1="50" y1="300" x2="320" y2="300" stroke="var(--mute)"/><line x1="50" y1="84" x2="50" y2="300" stroke="var(--line)"/>${lt}${lyt}
<path d="${par}" stroke="var(--c1)" stroke-width="2.5" fill="none"/>
<line x1="${lx(best)}" y1="84" x2="${lx(best)}" y2="300" stroke="var(--c4)" stroke-dasharray="5 4"/>
<path d="${pth}" stroke="var(--c2)" stroke-width="1.5" fill="none"/>${dots}
${out?`<text x="185" y="108" text-anchor="middle" font-size="13" fill="var(--c2)">the next updates leave the chart</text>`:''}
<line x1="410" y1="300" x2="680" y2="300" stroke="var(--mute)"/><line x1="410" y1="84" x2="410" y2="300" stroke="var(--line)"/>${rt}${ryt}
<line x1="410" y1="${ry(best).toFixed(1)}" x2="680" y2="${ry(best).toFixed(1)}" stroke="var(--c4)" stroke-dasharray="5 4"/>
<text x="676" y="${(ry(best)-6).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--c4)">best w = 2.93</text>
<path d="${rp}" stroke="var(--c2)" stroke-width="1.5" fill="none"/>${rd}`};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

| Learning rate | What happens in 10 updates |
|---|---|
| 0.01 | every step moves toward 2.93, but slowly: w reaches only 2.11, about 57% of the way |
| 0.06 to 0.12 | w gets within 0.01 of 2.93, with no overshoot |
| 0.16 to 0.23 | every step overshoots past 2.93 and back. At 0.16 and 0.2 it settles; at 0.23 it is still jumping |
| 0.26 | every jump ends further away: w = -3.73, loss 182.6 |

- **In a real model**, a rate too high shows as a loss curve that bounces up and down, and past a limit the loss becomes Inf or NaN (not a number). A rate too low shows as a smooth but slow decrease. Under InfoNCE that curve can also mean the temperature is too high (See A4.4.7).

> WEAK: L1 and L2 are terms in the loss (Step 1), not part of backpropagation (Step 2) or of the update (Step 3). Test: remove the L2 term. Step 1 gives 16 instead of 16.1, Step 2 gives -16 instead of -15.8, and Step 3 is unchanged.

**Same pattern elsewhere.** The retrieval model's Step 1 is the InfoNCE loss (See A4.4.2). The ranker's Step 1 is a weighted sum of three task losses (See A5.4.2). The ranker's regularization is not in Step 1. AdamW applies weight decay inside Step 3 (See B1.5.3). So a new training objective means a new Step 1, and a new optimizer means a new Step 3 (See B1.5.2).

> FIXED: Earlier notes added an L2 term to the ranker's loss. The ranker trains its dense layers with AdamW, which applies weight decay in the update. Under Adam, an L2 term in the loss is divided by each weight's gradient history, so the penalty becomes uneven across weights. AdamW exists to avoid that (See B1.5.3).

#### Check yourself

1. In the one-weight model, which step produces 16.1, which produces -15.8, and which produces 1.158?
2. A team adds L1 regularization, and a teammate says "backprop now uses L1". Which step changes?

<details><summary>Answers</summary>

1. Step 1, the loss: 16 + 0.1 = 16.1. Step 2, backpropagation: -8 x 2 = -16, plus 0.2 from the penalty, gives -15.8. Step 3, the update: 1 - 0.01 x (-15.8) = 1.158.
2. Only Step 1: the loss gains lambda x sum(|w|). Backpropagation runs the same way, and its gradient now includes the new term's slope. The update rule is unchanged.

</details>

*Source: core B1.1 (Layering the Concepts; L1/L2 Regularization; Learning Rate Scheduling; Changing the Batch Size: Check); core A4.4 (Temperature vs Learning Rate); qa Q17; review R02 #32, #33, #34, #39, #41.*

### B1.1.2 Losses on logits, for numerical stability


**The question.** Why do the heads output logits instead of probabilities? And what computes each loss from the logits?

Each loss needs a probability. The sigmoid turns a logit z into the probability `p = 1 / (1 + exp(-z))`, and the softmax does the same for a list of logits (See B1.2.1). Binary cross-entropy (BCE) is the loss of one yes-or-no row: `-(y log p + (1 - y) log(1 - p))`, where the label y is 1 or 0. Two arrangements compute it. A by-hand version applies the sigmoid first and then the BCE formula. A fused loss takes the logit and computes the loss directly. On paper both give the same number. In float32, the 32-bit number format that holds the model's numbers, they do not.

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

<figure class="viz" id="viz-B1-1-2-float32">
<div class="ctl"><label for="s542">Logit z</label><input type="range" id="s542" min="0" max="240" step="1" value="174"><output id="o542"></output></div>
<div class="ctl"><button type="button" id="b542n">Label y = 0</button><button type="button" id="b542p">Label y = 1</button></div>
<svg viewBox="0 0 700 340" role="img" aria-label="Loss of one row against its logit z, computed by hand from a float32 probability and by the fused loss; the by-hand loss becomes infinite or NaN once the probability rounds to exactly 1.0"></svg>
<figcaption>The sigmoid output is rounded to float32. Above z = 17.33 it is exactly 1.0, and the loss by hand becomes inf for label 0 and NaN for label 1, while the fused loss works from z and stays finite (for label 1 the loss axis is logarithmic).</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-1-2-float32'),svg=f.querySelector('svg'),r=f.querySelector('#s542'),o=f.querySelector('#o542'),bn=f.querySelector('#b542n'),bp=f.querySelector('#b542p');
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

> EXAMPLE: Engagement logits [2.0, 0.9, 0.6, -0.5] for [none, like, share, rewatch] (See B1.2.1). The true class is like. The second column adds 100 to every logit.
>
> | | Logits as given | Every logit + 100 |
> |---|---|---|
> | exp of each logit, by hand | 7.389, 2.460, 1.822, 0.607 | exp(102) = 2.0e44, above the float32 maximum 3.4e38, so inf |
> | Softmax by hand | 0.60, 0.20, 0.15, 0.05 | inf / inf = NaN |
> | exp after subtracting the largest logit | 1, 0.333, 0.247, 0.082, sum 1.662 | the same |
> | logsumexp = largest + log(sum) | 2.0 + 0.508 = 2.508 | 102.0 + 0.508 = 102.508 |
> | Loss = logsumexp - logit of like | 2.508 - 0.9 = 1.608 | 102.508 - 100.9 = 1.608 |

The softmax depends only on the differences between logits. So adding 100 to every logit changes neither the probabilities nor the loss: 1.608 in both columns. The softmax prints P(like) as 0.20, but its exact value is 0.2003. So this loss is 1.608, while the rounded 0.20 used in A5.2.1 gives 1.6094. The by-hand softmax fails on the second column, and the fused loss does not.

**Sigmoid and softmax return at serving.** At serving, the blend adds real probabilities: `score = 0.5 x p_ctr + 0.3 x p_watch + 0.2 x (1 - p_eng[none])` (See A5.5.1). So the serving code applies sigmoid and softmax after the heads. Training applies them only inside the loss.

**Why BCE at all, rather than MSE on the probability:** with BCE the gradient is p - y, so a confidently wrong row still gets a large update (See B1.1.1).

**The rule.** The heads output raw logits, and the loss function owns the activation. The click and watch heads use BCEWithLogitsLoss, and the engagement head uses CrossEntropyLoss. Sigmoid and softmax appear outside the loss only at serving, where the blend needs a probability.

**What goes wrong.** One saturated row is enough to stop training. Its NaN gradient enters the batch gradient, which is an average over the rows. Any average that contains NaN is NaN. So the saturated head and the shared layers become NaN in one update, and from the next step every output is NaN.

> PITFALL: Applying sigmoid inside the head because serving needs a probability. Training then computes BCE from a float32 p, and one confident row gives inf or NaN. Keep the head linear, and let the serving code apply sigmoid after it.

> KEY: The loss function owns the activation. BCEWithLogitsLoss and CrossEntropyLoss compute the loss from logits and never form a probability, so no value rounds to exactly 0 or 1. Sigmoid and softmax are applied outside the loss only at serving.

**Same pattern elsewhere.** The retrieval model's InfoNCE loss is also minus the log of a softmax, over one batch's similarity scores divided by the temperature T (See A4.4.2). So it equals `logsumexp(s_j / T) - s_pos / T`, and the same trick can evaluate it without overflow. In general, a log-probability is computed from logits, never from a probability stored in float32.

#### Check yourself

1. Walk through what happens to one row with logit z = 18 and label y = 0. First compute the loss by hand in float32, and then with BCEWithLogitsLoss. Where exactly does the by-hand version fail, and what happens to the weights after the update?
2. A spam filter outputs one logit per email and trains in float32. Its engineer computes `p = sigmoid(z)` and then the BCE formula from p. After a day of training the model is very confident on many emails, and every loss becomes NaN. What happened, and what one change fixes it?
3. The engagement logits of one row are [52, 50.9, 50.6, 49.5], and the true class is like. What is the loss? Why does a by-hand softmax still work here, when it failed at logits near 100?

<details><summary>Answers</summary>

1. By hand, sigmoid(18) = 0.999999985, and float32 stores it as exactly 1.0. The loss is -log(1 - 1.0) = -log(0) = inf. Backpropagation multiplies the infinite gradient by the sigmoid's slope, which is 0 at p = 1.0, and gets NaN. The update writes NaN into every weight, and every later loss is NaN. BCEWithLogitsLoss computes max(18, 0) - 18 x 0 + log(1 + exp(-18)) = 18.000000015 directly from z. The loss and its gradient are finite.
2. As the model became confident, some logits grew large enough that the float32 sigmoid rounded to exactly 1.0 or 0.0. Then the log of 0 gave minus infinity. A wrong row gave inf, and a correct row gave 0 x (-infinity) = NaN. One NaN in the batch makes the whole gradient NaN, and the update writes NaN into the weights. The fix is to pass the logits to BCEWithLogitsLoss, which never forms p.
3. Subtract the largest logit, 52. The differences are [0, -1.1, -1.4, -2.5], the same as for [2.0, 0.9, 0.6, -0.5]. So the softmax and the loss are the same as before: 1.608. By hand, exp(52) = 3.8e22, which float32 can still hold, because its maximum is 3.4e38. At 102, exp(102) = 2.0e44 is above that maximum and becomes inf. The fused loss works at both.

</details>

*Source: core B1.1 (Loss Computation: Predictions -> Loss Values); core A5.5 (Scoring at Serving Time); core B1.1 (Sigmoid; Softmax (multi-class); Output Layer Rule); core A4.4 (InfoNCE); qa Q78; review R02 #41.*

### B1.1.3 Regression losses: MSE, MAE and Huber

> NOTE: Not in the notes yet. Core B1.1 and the outline cover this topic (overview.html).

#### What to remember

- One update has three steps: Step 1 defines the loss (L1 and L2 belong here), Step 2 backpropagation computes the gradient, Step 3 the optimizer changes the weights.
- In the one-weight example the three steps give 16.1, then -15.8, then w = 1.158. Only Step 3 changes a weight.
- With BCE the gradient at the output is p - y, because the log cancels the sigmoid's slope. At p = 0.0067 and y = 1, BCE gives -0.99 and MSE only -0.013. Cross-entropy over K classes has the same form, p_k - y_k.
- The learning rate sets the step length. In the example, 0.01 covers only 57% of the way in 10 updates, and 0.26 diverges.
- The heads output logits, and the loss owns the activation: BCEWithLogitsLoss for click and watch, CrossEntropyLoss for engagement. A float32 sigmoid is exactly 1.0 above z = 17.33, so a loss computed by hand becomes inf or NaN.
- Sigmoid and softmax are applied outside the loss only at serving, where the blend needs probabilities.

## B1.2 Activation functions

Why do layers need non-linear activations, and when is a ReLU that outputs zero a problem? B1.1 used a model with one weight and no hidden layer. A real network stacks layers, and each hidden unit passes its weighted sum through an activation function. This module explains why that function must bend, which function goes in the hidden layers, and which goes after the output. It comes after B1.1 because the activation's slope enters the gradient: Step 2 multiplies the gradient by that slope at every unit. It ends with ReLU zeros. About half of a layer's ReLU outputs are 0 on a batch, and that is normal. A unit that is 0 on every example is dead, and it cannot recover.

**Builds on:** the three steps of one update, and the gradient p - y at the output (See B1.1.1).

### B1.2.1 Why non-linear activations, and which one goes where


**The question.** Why does a network need non-linear activation functions between its layers? And which function goes where: in the hidden layers, and at the output?

> EXAMPLE: Two layers with one unit each, and no activation. Layer 1 computes h = 2 x input. Layer 2 computes output = 3 x h.
>
> | Input | h = 2 x input | Output = 3 x h | Output with ReLU after layer 1 |
> |---|---|---|---|
> | -1 | -2 | -6 | 0 |
> | 0 | 0 | 0 | 0 |
> | 1 | 2 | 6 | 6 |
> | 2 | 4 | 12 | 12 |

- **Without an activation, layers collapse.** The two layers compute output = 6 x input, exactly what one layer with weight 6 does. A linear layer only scales and adds a constant, so any stack of linear layers equals one linear layer. It can't learn a relationship that bends.
- **ReLU makes it bend.** `ReLU(x) = max(0, x)` keeps positive numbers and turns negative ones into 0. Now the output is 0 for negative inputs and 6 x input for positive ones, so it bends at 0. Many ReLU units can bend in many places. That is the job of an activation: make the network non-linear.
- **In the ranker**, one ReLU unit responds to one combination of inputs, for example ReLU(0.3 x user_age + 0.8 x video_sports + ...). It outputs a positive number only when that sum is positive, as for sports content and older users (See A5.3.7).

**What a unit is.** A unit is a neuron: one output number of a layer. A hidden layer with 256 units outputs 256 numbers for each input, one number per unit. Each unit does two steps:

1. **Weighted sum.** It multiplies the layer's inputs by its own weights, adds them up, and adds a bias. The result is one number.
2. **Activation.** It passes that number through the activation, here ReLU: a negative number becomes 0, and a positive number stays as it is.

**The functions, and where each goes**

| Function | Formula | Where | Key fact |
|---|---|---|---|
| ReLU | `max(0, x)` | hidden layers (the default) | fast (one comparison) and sparse (many units output exactly 0). Slope 1 for x > 0, 0 for x < 0 |
| LeakyReLU | `max(0.01*x, x)` | hidden layers, when units die | slope 0.01 for x < 0 instead of 0. Slightly slower, so ReLU stays the default (See A5.3.7) |
| GELU | `x * Phi(x)`, about `x * sigmoid(1.702 * x)`; Phi is the standard normal CDF | hidden layers of Transformers | a smooth ReLU: near x for large x, near 0 for very negative x, slightly negative just below 0 (lowest about -0.17). About 2x slower than ReLU, so this ranker keeps ReLU (See A5.3.7) |
| Sigmoid | `1 / (1 + e^(-x))` | after the output layer, for a binary output such as click | output between 0 and 1. Slope at most 0.25 (at x = 0), and only about 0.007 at x = 5 or -5, so little gradient passes back (See B1.3.1) |
| Softmax | `e^(x_i) / sum_j e^(x_j)` | after the output layer, for a multi-class output | turns several scores into shares that sum to 1 |

The slope matters, because backpropagation multiplies the gradient by it at every unit (See B1.3.1).

<figure class="viz" id="viz-B1-2-1-act">
<div class="ctl"><button type="button" id="b212r">ReLU</button><button type="button" id="b212l">LeakyReLU</button><button type="button" id="b212g">GELU</button><button type="button" id="b212s">sigmoid</button><label for="s212">x</label><input type="range" id="s212" min="0" max="13" step="1" value="4"><output id="o212"></output></div>
<svg viewBox="0 0 700 285" role="img" aria-label="The chosen activation function (ReLU, LeakyReLU, GELU or sigmoid) and its slope, with the value and the slope at the chosen input x"></svg>
<figcaption>Solid: the function. Dashed: its slope, the factor that backpropagation multiplies by at this unit. The sigmoid slope peaks at 0.25 at x = 0. The LeakyReLU slope of 0.01 for x below 0 is too small to see, so read it on the right. GELU is smooth: it dips slightly below 0 just left of 0 (lowest about -0.17), and has no sharp corner at 0.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-2-1-act'),svg=f.querySelector('svg'),r=f.querySelector('#s212'),o=f.querySelector('#o212');
const XS=[-6,-5,-4,-3,-2,-1,-0.5,0.5,1,2,3,4,5,6],sg=x=>1/(1+Math.exp(-x)),ge=x=>0.5*x*(1+Math.tanh(0.7978845608*(x+0.044715*x*x*x)));
const F={relu:{n:'ReLU',f:x=>Math.max(0,x),d:x=>x>0?1:0,lo:-1,hi:6,ty:[0,2,4,6]},
leaky:{n:'LeakyReLU',f:x=>x>0?x:0.01*x,d:x=>x>0?1:0.01,lo:-1,hi:6,ty:[0,2,4,6]},
gelu:{n:'GELU',f:ge,d:x=>(ge(x+1e-4)-ge(x-1e-4))/2e-4,lo:-1,hi:6,ty:[0,2,4,6],sm:1},
sig:{n:'sigmoid',f:sg,d:x=>sg(x)*(1-sg(x)),lo:-0.1,hi:1.1,ty:[0,0.25,0.5,1],sm:1}};
const B={relu:f.querySelector('#b212r'),leaky:f.querySelector('#b212l'),gelu:f.querySelector('#b212g'),sig:f.querySelector('#b212s')};
let cur='relu';
const X0=50,X1=410,Y0=255,Y1=50,px=x=>X0+(x+6)*(X1-X0)/12;
const draw=()=>{const g=F[cur],x=XS[+r.value],py=v=>Y0-(v-g.lo)*(Y0-Y1)/(g.hi-g.lo);o.textContent=x;
let fp='',dp='',side=null;
for(let i=0;i<=240;i++){const t=(i-120)/20;fp+=(i?' L':'M')+px(t).toFixed(1)+' '+py(g.f(t)).toFixed(1);
if(!g.sm&&t===0)continue;const s=t<0?-1:1;dp+=(s===side?' L':'M')+px(t).toFixed(1)+' '+py(g.d(t)).toFixed(1);side=s}
const val=cur==='sig'?g.f(x).toFixed(4):cur==='gelu'?g.f(x).toFixed(3):g.f(x).toFixed(2),sl=cur==='sig'?g.d(x).toFixed(4):cur==='gelu'?g.d(x).toFixed(3):String(g.d(x));
let m;if(cur==='sig')m=g.d(x)<0.02?['Slope below 0.02: almost no gradient','passes back through this unit.']:['The sigmoid slope is never above 0.25,','so each sigmoid unit multiplies the','gradient by 0.25 or less.'];
else if(cur==='gelu')m=x>=1?['Close to x, with a slope near 1: the','gradient passes back almost unchanged.']:x>0?['Below x but rising: a smooth bend','instead of the sharp corner of ReLU.']:x>=-3?['A small negative output and a small','slope, so a little gradient still','passes back. No unit is stuck at 0.']:['Output and slope are both almost 0,','as with ReLU.'];
else if(x>0)m=['Slope 1: the gradient passes back','unchanged.'];
else if(cur==='relu')m=['Output 0 and slope 0. This example','sends no gradient back, so it does','not update the weights of this unit.'];
else m=['Slope 0.01: a small gradient still','passes back, so the weights of this','unit can still change.'];
const ticks=[-6,-4,-2,0,2,4,6].map(t=>`<line x1="${px(t)}" y1="${Y0}" x2="${px(t)}" y2="${Y0+5}" stroke="var(--mute)"/><text x="${px(t)}" y="${Y0+21}" text-anchor="middle" font-size="13" fill="var(--mute)">${t}</text>`).join('');
const yt=g.ty.map(v=>`<line x1="${X0}" y1="${py(v).toFixed(1)}" x2="${X1}" y2="${py(v).toFixed(1)}" stroke="var(--line)"/><text x="${X0-6}" y="${(py(v)+4).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--mute)">${v}</text>`).join('');
svg.innerHTML=`<line x1="58" y1="20" x2="88" y2="20" stroke="var(--c1)" stroke-width="2.5"/><text x="94" y="25" font-size="13" fill="var(--ink)">${g.n}(x)</text>
<line x1="210" y1="20" x2="240" y2="20" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 4"/><text x="246" y="25" font-size="13" fill="var(--ink)">its slope</text>
${yt}<line x1="${X0}" y1="${py(0).toFixed(1)}" x2="${X1}" y2="${py(0).toFixed(1)}" stroke="var(--mute)"/><line x1="${px(0)}" y1="${Y1}" x2="${px(0)}" y2="${Y0}" stroke="var(--mute)"/>${ticks}
<line x1="${px(x)}" y1="${Y1}" x2="${px(x)}" y2="${Y0}" stroke="var(--hi)" stroke-width="6" stroke-opacity="0.7"/>
<path d="${fp}" stroke="var(--c1)" stroke-width="2.5" fill="none"/><path d="${dp}" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 4" fill="none"/>
<circle cx="${px(x)}" cy="${py(g.f(x)).toFixed(1)}" r="5.5" fill="var(--c1)"/><circle cx="${px(x)}" cy="${py(g.d(x)).toFixed(1)}" r="5.5" fill="var(--c2)"/>
<text x="440" y="70" font-size="15" fill="var(--ink)">x = ${x}</text>
<text x="440" y="96" font-size="15" fill="var(--c1)">${g.n}(x) = ${val}</text>
<text x="440" y="122" font-size="15" fill="var(--c2)">slope = ${sl}</text>
${m.map((s,i)=>`<text x="440" y="${158+i*21}" font-size="14" fill="var(--ink)">${s}</text>`).join('')}`;
Object.keys(B).forEach(k=>B[k].setAttribute('aria-pressed',String(k===cur)))};
Object.keys(B).forEach(k=>B[k].addEventListener('click',()=>{cur=k;draw()}));r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The dying ReLU.** A unit dies when it outputs 0 for every input, and it can never recover.

| | Normal sparsity | A dead unit |
|---|---|---|
| Outputs 0 | on some inputs | on every input |
| Can it learn? | yes: it gets a gradient from the inputs where it is active | no: the gradient is 0 on every input |
| Normal? | yes: in a batch, about half of a layer's ReLU outputs are 0 | no: training went wrong |

How a unit dies, step by step:

1. **A healthy unit.** It computes z = 0.5 x x1 + 0.3 x x2 + b, with b = 0.1 and inputs x1, x2 between 0 and 1. z is sometimes positive, so the unit sometimes works.
2. **One update that is too large.** A high learning rate pushes b from 0.1 to -5 in one step.
3. **Now z is negative for every input.** Even at x1 = x2 = 1, z is at most 0.5 + 0.3 - 5 = -4.2. So ReLU outputs 0 for every input.
4. **Now the gradient is 0 for every input.** ReLU's slope is 0 for negative inputs, so w and b get no gradient.
5. **So it never recovers.** The update is w - lr x 0 = w, and b stays at -5. The unit holds parameters but does nothing.

- **Detect:** count the units that output 0 on every example in a batch. A healthy run has under 5% dead units (See B1.2.2).
- **Fix:**
  - **Do not raise the learning rate.** The gradient is 0, and lr x 0 = 0 for any lr. A high learning rate is also the usual cause.
  - **Prevent it** with a lower learning rate or a better initialization.
  - **L2 regularization** still shrinks a dead unit's weights, because its gradient does not depend on the input.
  - **LeakyReLU** keeps a slope of 0.01 for negative inputs, so a small gradient still passes and the unit can recover.

> WEAK: Outputting 0 on some examples is normal; dead means 0 on every example. A higher learning rate does not revive a dead unit (See B1.2.2).

**The output layer has no activation.** It is a Dense layer only: each output is a weighted sum of all inputs plus a bias. Its outputs are raw scores, called logits, and they can be negative. Sigmoid or softmax then turns them into probabilities. ReLU on the output layer would turn every negative logit into 0:

| Video | Logit | sigmoid(logit) | ReLU first, then sigmoid |
|---|---|---|---|
| A | -3 | 0.047 | 0.5 |
| B | -1 | 0.269 | 0.5 |
| C | 2 | 0.881 | 0.881 |

- **ReLU erases the difference.** A and B both get 0.5, though B is almost 6 times as likely to be clicked as A. And no video can go below 0.5.
- **In training**, the loss function applies sigmoid or softmax to the logits itself, because that is more stable numerically (See B1.1.2).

- **Softmax does the same for several logits.** The engagement head's logits 2.0, 0.9, 0.6 and -0.5 (none, like, share, rewatch) become shares 0.60, 0.20, 0.15 and 0.05, which sum to 1 (See A5.5.1).

#### Check yourself

1. Two layers compute h = 2 x input and output = 3 x h. Why do they equal one layer? With ReLU after layer 1, what are the outputs for input -1 and input 2?
2. A unit outputs 0 on 40% of the examples in a batch. Is it dead, and would a higher learning rate help a dead unit?

<details><summary>Answers</summary>

1. They compute 3 x (2 x input) = 6 x input, which one layer with weight 6 also does. With ReLU, input -1 gives h = -2 -> 0, so the output is 0. Input 2 gives h = 4, so the output is 12.
2. Not dead: it is active on 60% of the examples, and those update it. It would be dead only if its input were negative on every example. A higher learning rate can't help a dead unit, because lr x 0 = 0.

</details>

*Source: core B1.2 (Activation Functions; Output Layer Rule); core A5.3 (Multi-Task Heads); core A5.5 (Scoring at Serving Time); core A5.3 (Activation Functions: ReLU Choice; How Implicit Interactions Emerge); core B1.2 (Strategic Sparsity vs Dead Neurons); core A5.4 (Forward Pass); core B1.1 (Loss Computation); core A8.4 (Production Checklist: dead-unit check); qa Q10, Q11; review R02 #40.*

### B1.2.2 ReLU sparsity vs dead neurons


**The question.** A ReLU unit outputs 0 on many examples. When is that normal, and when is the unit broken?

Zeros on some examples are normal. A unit is broken, or dead, only when it outputs 0 on every example. A unit, or neuron, is one output of a layer. ReLU passes a positive input through and turns a negative input into 0: `ReLU(x) = max(0, x)` (See B1.2.1).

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

<figure class="viz" id="viz-B1-2-2-grid">
<div class="ctl"><button type="button" data-s="0">Healthy batch</button><button type="button" data-s="1">After one oversized update</button><button type="button" data-s="2">Then raise the learning rate</button></div>
<svg viewBox="0 0 720 336" role="img" aria-label="A grid of 20 units by 12 examples showing which outputs are zero, with the share of zeros and the dead-unit rate for the chosen state"></svg>
<figcaption>An illustration, not measured data. Blue cells are outputs above 0, pale cells are zeros, and magenta columns are dead units. Compare the two numbers under the grid in each state.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-2-2-grid'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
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
- **LeakyReLU.** It gives negative inputs a small slope, so some gradient still flows when x < 0 (See B1.2.1).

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

*Source: core B1.2 (Strategic Sparsity vs Dead Neurons; Debugging Deep Network Issues); core A8.4 (Production Checklist); qa Q77; qa Module 4.5 checkpoint (Q6, Q7); weakness 04 (Strategic Sparsity vs Dead Neurons).*

### B1.2.3 tanh and GELU

> NOTE: Not in the notes yet. Core B1.2 and the outline cover this topic (overview.html).

#### What to remember

- Without an activation, stacked linear layers equal one layer: 3 x (2 x input) = 6 x input. ReLU, max(0, x), lets the network bend, and it is the default in hidden layers.
- The output layer is Dense only and outputs logits. Sigmoid gives a binary probability, and softmax gives shares that sum to 1. ReLU before the sigmoid would give every negative logit 0.5.
- Sigmoid's slope is at most 0.25, and about 0.007 at x = 5, so little gradient passes back through it. LeakyReLU and GELU are slower than ReLU, so this ranker keeps ReLU.
- A ReLU zero on one example is normal. A unit is dead only when it is 0 on every example. Expect about 50% zeros, and keep dead units under about 5%.
- A higher learning rate cannot revive a dead unit, because w - lr x 0 = w. A high rate is the usual cause. The fixes are L2 or weight decay, a lower learning rate, better initialization and LeakyReLU.

## B1.3 Vanishing and exploding gradients, and normalization

Why do gradients in deep networks vanish or explode, how do you see it, and how does normalization stop it? B1.1 computed the gradient of one weight with the chain rule. B1.2 showed that every unit multiplies the gradient by its activation slope on the way back. This module follows the gradient through many layers. Each layer multiplies it by one more factor, so the earliest layers get the longest product. The module shows when that product shrinks toward 0 or grows to Inf. Then it shows how per-layer gradient norms reveal the problem in training, and which fixes keep each factor near 1. It ends with the ranker's own backward pass, from its three heads back through the cross and deep paths.

### B1.3.1 Why deep gradients vanish or explode


**The question.** Why does the gradient in a deep network shrink to almost 0, or grow to a huge value? How does normalization stop it? And in the ranker, how does the gradient get from the three heads back to every weight without vanishing?

The logic in one line: the gradient is multiplied back one layer at a time, so earlier layers get a product of more factors. Factors below 1 make it vanish and factors above 1 make it explode, so every fix keeps the factors near 1.

**Step 1. How the gradient gets back.** There are two kinds of gradient:

- **The gradient at a unit:** how much the loss changes when that unit's weighted sum z changes a little (dL/dz).
- **The gradient of a weight:** how much the loss changes when that weight changes a little (dL/dw). The update uses this one.

Three rules connect them:

1. **Start:** the gradient at the output unit is p - y, for BCE (See B1.1.1).
2. **Pass back:** the gradient at a unit = the gradient at the unit after it x the weight between them x this unit's activation slope.
3. **Weight gradient:** the gradient of a weight = the gradient at the unit it feeds x the input it multiplied.

> EXAMPLE: Input x = 1 -> weight w1 = 2 -> unit A (ReLU) -> weight w2 = 0.5 -> output (sigmoid), label y = 1.
>
> | Step | Calculation | Value |
> |---|---|---|
> | Forward | A's z = 2 x 1 = 2, so h_A = 2. The output's z = 0.5 x 2 = 1, so p = sigmoid(1) | p = 0.731 |
> | Gradient at the output (rule 1) | p - y = 0.731 - 1 | -0.269 |
> | Gradient of w2 (rule 3) | -0.269 x h_A, which is 2 | -0.538 |
> | Gradient at A (rule 2) | -0.269 x w2, which is 0.5, x A's slope, which is 1 because z = 2 > 0 | -0.1345 |
> | Gradient of w1 (rule 3) | -0.1345 x x, which is 1 | -0.1345 |
>
> If A's z were negative, A's slope would be 0. Then the gradient at A and the gradient of w1 would both be 0, so w1 would not update (See B1.2.1).

The same rules run on a real network. The figure uses an example network, not the ranker: 300 inputs -> 1,024 -> 512 -> 256 ReLU units -> 1 sigmoid output.

- **Each weight gets its own gradient:** 964,609 numbers here, one per parameter, in the same shape as the weights.
- **The gradient at a unit is shared** by every weight that feeds that unit. Two such weights still get different gradients, because their inputs differ.

<figure class="viz" id="viz-B1-3-1-net">
<div class="ctl"><button type="button" data-k="0">All layers</button><button type="button" data-k="4">W4</button><button type="button" data-k="3">W3</button><button type="button" data-k="2">W2</button><button type="button" data-k="1">W1</button></div>
<svg viewBox="0 0 700 500" role="img" aria-label="An example network with layers of 300, 1,024, 512, 256 and 1 units. Activations flow forward, the gradient flows backward, and each weight block gets its own gradient"></svg>
<figcaption>An example network, not the ranker: 300 inputs, three ReLU hidden layers of 1,024, 512 and 256 units, and one sigmoid output. W1 to W4 are the weight blocks between layers, each with its bias. One loss and one backward pass give one gradient number for each of the 964,609 parameters. The formulas use a batch of B rows; with the loss averaged over the batch, each gradient is also divided by B.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-3-1-net'),svg=f.querySelector('svg');
const L=[{n:'input',u:'300',h:90,x:70},{n:'ReLU',u:'1,024',h:200,x:215},{n:'ReLU',u:'512',h:150,x:360},{n:'ReLU',u:'256',h:110,x:505},{n:'sigmoid',u:'1',h:30,x:640}];
const W=[null,{p:'300 x 1,024 + 1,024 = 308,224',e:'gradient at layer 1 = gradient at layer 2 x W2 x ReLU slope',b:3},{p:'1,024 x 512 + 512 = 524,800',e:'gradient at layer 2 = gradient at layer 3 x W3 x ReLU slope',b:2},{p:'512 x 256 + 256 = 131,328',e:'gradient at layer 3 = (p - y) x W4 x ReLU slope',b:1},{p:'256 x 1 + 1 = 257',e:'gradient at the output = p - y (BCE)',b:0}];
const CY=170;let k=0;
const draw=()=>{let g=`<defs><marker id="arr-2-1-3-net" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>`;
g+=`<line x1="60" y1="24" x2="660" y2="24" stroke="var(--c1)" stroke-width="2" marker-end="url(#arr-2-1-3-net)"/><text x="360" y="16" text-anchor="middle" font-size="13" fill="var(--c1)">Forward: each layer's outputs (activations) feed the next layer</text>`;
g+=`<line x1="660" y1="306" x2="60" y2="306" stroke="var(--c2)" stroke-width="2" marker-end="url(#arr-2-1-3-net)"/><text x="360" y="324" text-anchor="middle" font-size="13" fill="var(--c2)">Backward: the gradient starts at p - y at the output and is passed back one layer at a time</text>`;
for(let i=1;i<=4;i++){const a=L[i-1],b=L[i],on=k===0||k===i,x1=a.x+22,x2=b.x-22;
for(let j=0;j<7;j++){const y1=CY-a.h/2+8+j*(a.h-16)/6;for(let m=0;m<5;m++){const y2=CY-b.h/2+6+m*(b.h-12)/4;g+=`<line x1="${x1}" y1="${y1.toFixed(1)}" x2="${x2}" y2="${y2.toFixed(1)}" stroke="${k===i?'var(--c2)':'var(--mute)'}" stroke-opacity="${on?(k===i?0.55:0.22):0.07}"/>`}}
g+=`<text x="${(x1+x2)/2}" y="52" text-anchor="middle" font-size="14" font-weight="700" fill="${k===i?'var(--c2)':'var(--ink)'}">W${i}</text>`;
g+=`<text x="${(x1+x2)/2}" y="68" text-anchor="middle" font-size="12" fill="${k===i?'var(--c2)':'var(--mute)'}">${W[i].p.split('= ')[1]}</text>`}
L.forEach((l,i)=>{g+=`<rect x="${l.x-22}" y="${CY-l.h/2}" width="44" height="${l.h}" rx="8" fill="var(--soft)" stroke="var(--ink)"/>`;
g+=i===4?`<text x="${l.x}" y="${CY+5}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">${l.u}</text>`:`<text x="${l.x}" y="${CY+4}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)" transform="rotate(-90 ${l.x} ${CY})">${l.u}</text>`;
g+=`<text x="${l.x}" y="288" text-anchor="middle" font-size="12" fill="var(--mute)">${l.n}</text>`});
const D=[300,1024,512,256,1],F=n=>n.toLocaleString('en-US'),M=s=>`<tspan font-family="ui-monospace,Menlo,monospace" font-size="12">${s}</tspan>`;
let T;if(k===0){T=['Forward, for a batch of B rows (@ = matrix multiply, * = element by element):'];
for(let i=1;i<=4;i++){const o=i<4?'h'+i:'p',a=i<4?'ReLU':'sigmoid';T.push(M(`${o} = ${a}(h${i-1} @ W${i} + b${i})`.padEnd(32,' ')+`[B x ${F(D[i-1])}] @ [${F(D[i-1])} x ${F(D[i])}] -> [B x ${F(D[i])}]`))}
T.push('h0 is the input batch, and d_k is the gradient at layer k\'s units.');T.push('Click W4, then W3, W2 and W1 to follow the gradient back.');}
else{const a=D[k-1],b=D[k],o=k<4?'h'+k:'p',act=k<4?'ReLU':'sigmoid';
T=[`W${k}: ${F(a)} x ${F(b)} + ${F(b)} = ${F(a*b+b)} parameters, so ${F(a*b+b)} gradient numbers.`,
M(`Forward:  ${o} = ${act}(h${k-1} @ W${k} + b${k})`.padEnd(46,' ')+`[B x ${F(a)}] @ [${F(a)} x ${F(b)}] -> [B x ${F(b)}]`),
k===4?M('Units:    d4 = p - y'.padEnd(46,' ')+'[B x 1], from the BCE loss'):M(`Units:    d${k} = (d${k+1} @ W${k+1}^T) * ReLU'(z${k})`.padEnd(46,' ')+`[B x ${F(D[k+1])}] @ [${F(D[k+1])} x ${F(b)}] -> [B x ${F(b)}]`),
M(`Weights:  grad W${k} = h${k-1}^T @ d${k}`.padEnd(46,' ')+`[${F(a)} x B] @ [B x ${F(b)}] -> [${F(a)} x ${F(b)}]`),
M(`          grad b${k} = d${k} summed over the B rows`.padEnd(46,' ')+`-> [1 x ${F(b)}]`),
`grad W${k} has the same shape as W${k}: one number per weight.`,
k===4?'This gradient comes straight from the loss, so W4 gets its gradient first.':`d${k} passed back through ${4-k} layer${4-k>1?'s':''} of (W^T @, then * ReLU slope).`].concat(k===1?['That is the longest chain, so W1 is the most exposed to vanishing or exploding.']:[]);}
T.forEach((s,i)=>{g+=`<text x="16" y="${352+i*20}" font-size="13.5" fill="var(--ink)" xml:space="preserve">${s}</text>`});
svg.innerHTML=g;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.k===k)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{k=+b.dataset.k;draw()}));draw()})();
</script>
</figure>


**Step 2. So earlier layers get a product of more factors.** By rule 2, each layer back multiplies the gradient by one more factor: a weight times an activation slope. In the figure, the gradient at hidden layer 1 has been multiplied by W4, W3, W2 and three ReLU slopes.

> EXAMPLE: Two networks with 10 layers each:
>
> | Network | Factor at each layer, from the output back | Gradient that reaches layer 1 |
> |---|---|---|
> | Sigmoid layers | at most 0.25 each, and about 0.007 at large inputs | 0.25^10 = 0.00000095 in the best case |
> | Large weights | 10, 20, 30, ..., 100 | 10 x 20 x ... x 100 = 3.6e16 |

**Step 3. So the gradient vanishes or explodes.**

- **Factors below 1: vanishing.** Ten factors of 0.25 give about one millionth. With plain gradient descent, layer 1's weights change about a millionth as much as with factors of 1. The first layers stop learning.
- **Factors above 1: exploding.** The factors 10 to 100 give 3.6e16. One update moves the weights so far that they become Inf or NaN. Training fails in one step.
- **So the product is usable only while the factors stay close to 1.** The figure lets you set the factor and the number of layers.

<figure class="viz" id="viz-B1-3-1-chain">
<div class="ctl"><label for="f213">Factor per layer</label><input type="range" id="f213" min="0" max="8" step="1" value="2"><output id="of213"></output><label for="l213">Layers</label><input type="range" id="l213" min="1" max="20" step="1" value="10"><output id="ol213"></output></div>
<svg viewBox="0 0 700 300" role="img" aria-label="Gradient size after passing back through each layer, on a logarithmic scale where each grid line is 1,000 times the one below"></svg>
<figcaption>Each dot is the gradient after passing back through one more layer, starting from 1 at the output. The vertical scale is logarithmic: each grid line is 1,000 times the one below it. The dashed line marks 1, the size at the output.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-3-1-chain'),svg=f.querySelector('svg'),rf=f.querySelector('#f213'),rl=f.querySelector('#l213'),of=f.querySelector('#of213'),ol=f.querySelector('#ol213');
const FS=[0.007,0.1,0.25,0.5,0.9,1,1.1,2,10],X0=90,X1=670,Y0=272,Y1=74,LO=-12,HI=12;
const px=n=>X0+n*(X1-X0)/20,py=e=>Y1+(HI-Math.max(LO,Math.min(HI,e)))*(Y0-Y1)/(HI-LO);
const fmt=v=>v>=0.01&&v<1e4?v.toPrecision(3):v.toExponential(1).replace('e+','e');
const draw=()=>{const a=FS[+rf.value],L=+rl.value,p=Math.pow(a,L);of.textContent=a;ol.textContent=L;
const msg=a<1?`Each layer multiplies the gradient by ${a}, so every extra layer makes it smaller. This is vanishing.`:a>1?`Each layer multiplies the gradient by ${a}, so every extra layer makes it larger. This is exploding.`:'A factor of exactly 1 keeps the gradient the same at every layer.';
let grid='';for(let e=LO;e<=HI;e+=3){const y=py(e).toFixed(1);grid+=`<line x1="${X0}" y1="${y}" x2="${X1}" y2="${y}" stroke="var(--line)"/><text x="${X0-8}" y="${(+y+4).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--mute)">${e===0?'1':'1e'+e}</text>`}
let pts='',dots='',clip=false;for(let n=0;n<=L;n++){const e=n*Math.log10(a),c=e<LO||e>HI;if(c)clip=true;const x=px(n).toFixed(1),y=py(e).toFixed(1);pts+=(n?' L':'M')+x+' '+y;dots+=c?`<circle cx="${x}" cy="${y}" r="4.5" fill="var(--panel)" stroke="var(--c2)" stroke-width="2"/>`:`<circle cx="${x}" cy="${y}" r="4.5" fill="var(--c2)"/>`}
const xt=[0,5,10,15,20].map(n=>`<line x1="${px(n)}" y1="${Y0}" x2="${px(n)}" y2="${Y0+5}" stroke="var(--mute)"/><text x="${px(n)}" y="${Y0+20}" text-anchor="middle" font-size="13" fill="var(--mute)">${n}</text>`).join('');
svg.innerHTML=`<text x="8" y="22" font-size="15" fill="var(--ink)">Factor ${a} per layer, ${L} layer${L>1?'s':''}: the gradient reaching layer 1 is ${a}^${L} = ${fmt(p)}.</text>
<text x="8" y="44" font-size="15" fill="var(--c2)">${msg}</text>
${grid}<line x1="${X0}" y1="${py(0).toFixed(1)}" x2="${X1}" y2="${py(0).toFixed(1)}" stroke="var(--c4)" stroke-width="1.5" stroke-dasharray="6 4"/>
<text x="${X1}" y="${(py(0)-6).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--c4)">size at the output: 1</text>
<line x1="${X0}" y1="${Y0}" x2="${X1}" y2="${Y0}" stroke="var(--mute)"/>${xt}
<path d="${pts}" stroke="var(--c2)" stroke-width="1.5" fill="none"/>${dots}
<text x="${X0}" y="${Y1-10}" font-size="13" fill="var(--mute)">layers passed back from the output (0) toward layer 1 (${L})${clip?'; hollow dots are off the scale':''}</text>`};
rf.addEventListener('input',draw);rl.addEventListener('input',draw);draw()})();
</script>
</figure>

> FIXED: An older note said 10^100. The product is 3.6e16, which still explodes.

**Step 4. How to see it in training.** Log each layer's gradient norm every epoch: square each entry of the layer's gradient, add them, and take the square root. Entries 0.03 and -0.04 give sqrt(0.0009 + 0.0016) = 0.05.

| Pattern in the norms | Problem |
|---|---|
| early layers trend toward 0 while late layers stay healthy | vanishing |
| a norm jumps by several powers of ten in one step, e.g. 0.1 -> 1,000 | exploding |

Compare each layer's norm with the same layer in the last good run of the same model. A norm's size depends on the parameter count, the loss scale and the layer. So a fixed band from one model does not carry over to another. In this ranker, the layers' norms were observed at about 0.01 to 0.1 (See A5.6.1).

**Step 5. How to fix it: keep each factor near 1.** Each fix controls one part of the product.

| Fix | What it controls | How |
|---|---|---|
| ReLU in hidden layers | the activation's slope | slope 1 for positive inputs, instead of sigmoid's 0.25 at most (See B1.2.1) |
| Normalization (BatchNorm, LayerNorm) | the size of each layer's values | rescales them to mean 0 and standard deviation 1 at every layer (below) |
| Few layers | the number of factors | the ranker's deep path has 4 layers (See A5.3.7) |
| Residual connection | a path that skips the product | the cross network's `+ x_l` term (See A5.3.4) |
| Good initialization, lower learning rate | the size of the weights | weights start small and don't jump |
| Gradient clipping | caps a gradient that is too large, for exploding only | if the gradient's norm is above a limit c, scale it down to c before the update. In PyTorch, `torch.nn.utils.clip_grad_norm_(model.parameters(), c)` runs between `backward()` and `step()` |

Clipping does not help vanishing, because it only shrinks large gradients.

**Normalization keeps the values in range.** It rescales a group of numbers to mean 0 and standard deviation 1 (the typical distance from the mean). That keeps activations in a workable range of roughly 0.1 to 10.

| | BatchNorm | LayerNorm |
|---|---|---|
| Normalizes | each feature, across the samples in the batch: `(x - batch_mean) / sqrt(batch_var + eps)` | each sample, across its features: `(x - sample_mean) / sample_std` |
| Batch of 32 samples x 300 features | 300 means and 300 standard deviations | 32 means and 32 standard deviations |
| Needs large batches | yes, for reliable statistics | no, works at any batch size |
| At serving | uses the statistics saved in training | computes statistics for each example |
| Used in | MLPs, including this ranker | Transformers (GPT, BERT), and small or variable batches |

Both then multiply by a learned gamma and add a learned beta. eps is a tiny constant that prevents dividing by 0.

The figure shows the difference on three users with two raw features.

<figure class="viz" id="viz-B1-3-1-norm">
<div class="ctl"><button type="button" id="b213b">BatchNorm: each column</button><button type="button" id="b213l">LayerNorm: each row</button></div>
<svg viewBox="0 0 700 272" role="img" aria-label="Three users with age and watch hours, normalized by BatchNorm down each column or by LayerNorm across each row"></svg>
<figcaption>The same three users, normalized two ways. The coloured outlines mark the groups of numbers that are averaged together. BatchNorm keeps the users apart. LayerNorm turns every user into [+1, -1].</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-3-1-norm'),svg=f.querySelector('svg'),bb=f.querySelector('#b213b'),bl=f.querySelector('#b213l');
const U=[[20,1],[40,3],[60,5]];
const stat=a=>{const m=a.reduce((s,v)=>s+v,0)/a.length;return[m,Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/a.length)]};
const fx=v=>(v>0.005?'+':'')+v.toFixed(2),nm=v=>Number.isInteger(v)?String(v):String(+v.toFixed(2));
let mode='bn';
const RY=[58,92,126];
const draw=()=>{let out,notes,hl='';
if(mode==='bn'){const st=[0,1].map(j=>stat(U.map(u=>u[j])));out=U.map(u=>u.map((v,j)=>(v-st[j][0])/st[j][1]));
notes=[`age: mean ${nm(st[0][0])}, standard deviation ${st[0][1].toFixed(2)} -> ${out.map(o=>fx(o[0])).join(', ')}`,`watch_hours: mean ${nm(st[1][0])}, standard deviation ${st[1][1].toFixed(2)} -> ${out.map(o=>fx(o[1])).join(', ')}`,'Each user keeps its place among the users: light, average, heavy.'];
hl=`<rect x="104" y="40" width="84" height="110" rx="6" fill="none" stroke="var(--c1)" stroke-width="2.5"/><rect x="196" y="40" width="114" height="110" rx="6" fill="none" stroke="var(--c4)" stroke-width="2.5"/>`}
else{out=U.map(u=>{const[m,s]=stat(u);return u.map(v=>(v-m)/s)});
notes=U.map((u,i)=>{const[m,s]=stat(u);return`user ${i+1} [${u.join(', ')}]: mean ${nm(m)}, standard deviation ${nm(s)} -> ${out[i].map(fx).join(', ')}`});notes.push('All three users become the same row, so the next layer gets the same input for each.');
hl=RY.map(y=>`<rect x="104" y="${y-6}" width="206" height="30" rx="6" fill="none" stroke="var(--c3)" stroke-width="2.5"/>`).join('')}
const cells=(x0,vals,f2)=>vals.map((u,i)=>`<text x="${x0}" y="${RY[i]+15}" text-anchor="middle" font-size="15" fill="var(--ink)">${f2(u[0])}</text><text x="${x0+100}" y="${RY[i]+15}" text-anchor="middle" font-size="15" fill="var(--ink)">${f2(u[1])}</text>`).join('');
svg.innerHTML=`<text x="146" y="30" text-anchor="middle" font-size="14" fill="var(--mute)">age</text><text x="253" y="30" text-anchor="middle" font-size="14" fill="var(--mute)">watch_hours</text>
<text x="486" y="30" text-anchor="middle" font-size="14" fill="var(--mute)">age</text><text x="593" y="30" text-anchor="middle" font-size="14" fill="var(--mute)">watch_hours</text>
${RY.map((y,i)=>`<text x="12" y="${y+15}" font-size="14" fill="var(--ink)">user ${i+1}</text>`).join('')}
${hl}${cells(146,U,String)}${cells(486,out,fx)}
<defs><marker id="arr-2-1-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<path d="M330 95 H410" stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-2-1-3)"/><text x="370" y="85" text-anchor="middle" font-size="13" fill="var(--mute)">${mode==='bn'?'BatchNorm':'LayerNorm'}</text>
${notes.map((s,i)=>`<text x="12" y="${186+i*22}" font-size="14" fill="${i===notes.length-1?'var(--c2)':'var(--ink)'}">${s}</text>`).join('')}`;
bb.setAttribute('aria-pressed',String(mode==='bn'));bl.setAttribute('aria-pressed',String(mode==='ln'))};
bb.addEventListener('click',()=>{mode='bn';draw()});bl.addEventListener('click',()=>{mode='ln';draw()});draw()})();
</script>
</figure>

- **BatchNorm compares each user with the other users.** User 3 stays the older, heavier user: [+1.22, +1.22].
- **LayerNorm compares each user's age with the same user's watch hours.** Age is always larger, so every row becomes [+1, -1], and the next layer sees the same numbers for all three users.
- **The collapse is total here** only because each row has 2 numbers, and mean 0 plus standard deviation 1 leave only the sign. With 300 features, 298 stay free. LayerNorm still removes each user's overall level and spread, a small but real loss, because "all of this user's numbers are large" can mean a heavy user.

**The ranker uses BatchNorm.** It trains at batch 256, inside the range of 100 to 1,000 where batch statistics are reliable. LayerNorm solves a problem the ranker doesn't have: working at any batch size (See A5.3.9).

**BatchNorm's trap: train/test mismatch.** At serving, a batch can be one example, and the mean of one number is that number. So training keeps a running average of the batch statistics, and serving uses the saved values. The ranker's ~100 candidates per request are one user's shortlist, not a random sample, so normalizing over them would shift every score (See A5.3.9).

**A different normalization: L2 on embeddings.** This one is not a fix for gradients; it only shares the name. It divides a vector by its length: `x / ||x||_2`, where `||x||_2 = sqrt(sum(x^2))`. [3, 4] has length 5, so it becomes [0.6, 0.8], with length 1. Then only direction carries information, and the dot product of two length-1 vectors equals their cosine similarity: [0.6, 0.8] and [0.8, 0.6] give 0.48 + 0.48 = 0.96. Retrieval L2-normalizes the two-tower embeddings for four reasons (See A4.6.1):

- the dot product becomes cosine similarity
- values stay bounded, so training stays stable
- the FAISS index is efficient on normalized vectors
- only direction carries meaning, so the embeddings are easier to analyse

**Step 6. The same rules in the ranker's backward pass.** The backward pass runs the forward pass in reverse. It starts at the loss and computes, layer by layer, how much each weight changed the loss (See B1.1.1). The forward pass has two paths and three heads. So the gradients merge where the heads meet and split where the paths were joined.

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

The route has six steps.

1. Each loss function gives the gradient at its head's logits. For a BCE head that is p - y per row, and its size is the push (See A2.3.1).
2. Each head passes its gradient back to the 428 shared numbers. The three gradients arrive at the same numbers. They are added, each multiplied by its fixed loss weight (See A5.4.2).
3. The concat step splits the 428 back into its parts. The first 300 go to the cross path's output x_6, and the last 128 go to the deep path's output y_4.
4. In the deep path, each layer multiplies the gradient by its weights and by the slope of its ReLU. The slope is 1 where the unit's input was positive and 0 where it was not. So a unit that output 0 for a row passes no gradient for that row, and its weights get no update from that row.
5. In the cross path, each layer has two routes back. One goes through the multiply, `x_0 * (W_l x_l + b_l)`. The other goes through the "+ x_l" term, a residual connection. The residual route passes the gradient straight back, multiplied by 1.
6. On the way, every layer computes the gradient of its own weights. The optimizer then uses these gradients to update the weights (See A5.4.8).

<figure class="viz" id="viz-B1-3-1-flow">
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

**Why the gradient survives here.** On the way back, each layer multiplies the gradient by one factor (Step 2 above). As an illustration, take a factor of 0.2 per layer and a gradient of 0.1 at the output.

| Layers passed | Gradient that reaches the first layer |
|---|---|
| 3 | 0.1 x 0.2^3 = 0.0008, about 0.001 |
| 4, the deep path here | 0.1 x 0.2^4 = 0.00016 |
| 10 | 0.1 x 0.2^10 = 0.00000001 |

At 10 or more layers the first layers stop learning. This network avoids that in both paths.

- The deep path has only 4 layers, and every layer has BatchNorm. BatchNorm keeps every layer's input in a stable range, so gradient sizes stay consistent between layers (See A5.3.9).
- The cross path has 6 layers, and each has the "+ x_l" residual. The residual route multiplies the gradient by 1 at every layer. So part of the gradient reaches the first cross layer without shrinking.

**Healthy gradient norms.** Log each layer's gradient norm during training (Step 4 above). In healthy runs of this ranker, the layers' norms were observed between 0.01 and 0.1. That range belongs to this model, so each new run is compared with the last good run. Two patterns are warnings. The first layers' norms trending toward 0 means vanishing. A norm that jumps by several powers of ten means exploding, and the fix is a lower learning rate.

**ReLU zeros are normal, up to a point.** In a batch, about half of a layer's ReLU outputs are 0. That is normal sparsity, and each of those units still learns from the rows where it was active. A unit that outputs 0 for every row in the batch gets no gradient at all, so its weights never change. That unit is dead. A healthy run has under 5% dead units (See B1.2.2).

**The rule.** Backpropagation multiplies the gradient by one factor per layer: a weight times an activation slope. So the gradient stays usable only while the factors stay near 1. ReLU, normalization, few layers, residual connections, small initial weights and clipping each control one part of that product. In the ranker, the gradient reaches the 428 shared numbers as the weighted sum of the three heads' gradients, and then splits into the two paths. It stays usable because the deep path is short and normalized, and each cross layer has a residual. Each layer's gradient norm is checked against the same layer in the model's last good run.

**What goes wrong.** A deeper plain stack loses the gradient. With 10 or more layers and no normalization or residual, factors below 1 multiply to about 0.00000001, and the first layers stop learning. Factors above 1 do the opposite: the norm grows by powers of ten, and the weights become NaN. A run whose norms trend toward 0, or jump by powers of ten from the model's own baseline, shows one of these two problems.

> FIXED: Earlier notes called 0.01 to 0.1 the healthy band for per-layer gradient norms. That band is the range observed for this ranker. A norm scales with the parameter count, the loss scale and the layer, so a fixed band says nothing about another model. The check is the change from the same model's last good run.

> KEY: The three head gradients meet at the 428 shared numbers, weighted by 2.0, 3.3 and 50.0. The deep path has only 4 layers with BatchNorm, and each cross layer's + x_l passes the gradient back multiplied by 1. So the gradient does not vanish in the ranker.

**Same pattern elsewhere.** The watch-history encoder is a Transformer, so it uses LayerNorm (See A3.4). It wraps each of its sub-blocks in the same kind of residual term, for example `x = norm1(x + self_attention(x, mask))` (See A3.4.5). In general, a term that adds a layer's input to its output gives the gradient a route with factor 1. A normalization layer keeps each layer's values in a workable range.

#### Check yourself

1. Why does the first layer of a 10-layer sigmoid network barely learn? Use 0.25 as every layer's factor.
2. A translation model trains on batches of 8 sentences and translates one sentence at a time in production. BatchNorm or LayerNorm?
3. Walk the gradient back from the three losses to the input. Where do the three head gradients meet, how are they combined, and where does the gradient split?
4. A team builds a 12-layer MLP ranker with no normalization and no residual connections. With a factor of 0.2 per layer and a gradient of 0.1 at the output, what reaches the first layer? Which features of DCNv2 would they copy to fix it?
5. During training, the gradient norm of deep layer 1 goes 0.05, 0.004, 0.0003 over three epochs, while deep layer 4 stays at 0.05. Separately, 3% of the units in deep layer 2 output 0 for every row of the batch. Which of the two is a problem?

<details><summary>Answers</summary>

1. Backpropagation multiplies one factor per layer: 0.25^10 = 0.00000095, about one millionth. So layer 1's weights barely change. At inputs near 5 or -5 the slope is about 0.007, so the product is far smaller still.
2. LayerNorm. It normalizes each sentence across its own features, so one sentence works as well as a batch. BatchNorm's statistics are noisy at batch 8, and for one sentence the batch mean is the sentence itself.
3. Each loss gives a gradient at its head's logits, p - y per row for the BCE heads. Each head passes its gradient back to the 428 shared numbers. There the three are added as 2.0 x the click gradient + 3.3 x the watch gradient + 50.0 x the engagement gradient. The concat then splits the 428: the first 300 go back into the cross path, and the last 128 into the deep path. The deep path passes the gradient through 4 layers of weights and ReLU slopes. The cross path passes it through 6 layers, each with a multiply route and a residual route.
4. 0.1 x 0.2^12 = 0.0000000004, so the first layer practically stops learning. They could add BatchNorm to every layer, which keeps each layer's input in a stable range. They could add residual terms like the cross path's + x_l, which pass the gradient back multiplied by 1. Fewer layers would also help: DCNv2's deep path has only 4.
5. The first one is a problem. Layer 1's norm falls more than ten times at each epoch and trends toward 0, while layer 4 stays at its own level. Measured against each layer's own earlier values, that pattern is a vanishing gradient. The second one is healthy, because 3% dead units is under the 5% limit.

</details>

*Source: core B1.3 (Normalization: Why Gradients Vanish or Explode; What backpropagation computes, per weight; The Normalization Layers; Gradient Flow & Vanishing Gradient Problem; Where gradients vanish or explode); core A5.3 (BatchNorm vs LayerNorm for ranking); core A4.6 (L2 Normalization); core A5.4 (Backward Pass: Loss -> Weight Updates; Solution for DCNv2: why its gradients do not vanish); core A5.6 (Debugging Deep Network Issues); core A8.4 (Production Checklist); core A3.4 (Transformer Encoder Architecture); qa Q12, Q13, Q14, Q77; qa Module 4.6 checkpoint (Q4); review R02 #3, #42, #43; review R01 #14.*

### B1.3.2 Detecting and fixing unstable gradients

> NOTE: Taught for now in B1.3.1, Step 4 (how to see it), Step 5 (how to fix it) and "Healthy gradient norms" (See B1.3.1). Core B1.3 covers this topic, including the update-to-weight ratio, which the notes do not teach yet.

### B1.3.3 Normalization: BatchNorm and LayerNorm

> NOTE: Taught for now in B1.3.1, from "Normalization keeps the values in range" to "BatchNorm's trap: train/test mismatch" (See B1.3.1). Core B1.3 covers this topic, including RMSNorm, which the notes do not teach yet.

#### What to remember

- Backpropagation multiplies one factor per layer, a weight times an activation slope. Ten factors of 0.25 give about one millionth (vanishing), and factors of 10 to 100 give 3.6e16 (exploding).
- Every fix keeps the factors near 1: ReLU, normalization, few layers, residual connections, small initial weights and a lower learning rate. Gradient clipping helps only an exploding gradient.
- Per-layer gradient norms show the problem: early layers trending toward 0 means vanishing, and a jump of several powers of ten means exploding. Compare each layer with the same model's last good run; 0.01 to 0.1 is this ranker's observed range, not a rule.
- Normalization keeps activations in about 0.1 to 10. BatchNorm normalizes each feature across the batch, and LayerNorm each sample across its features. The ranker uses BatchNorm at batch 256, with the training statistics saved for serving.
- L2 normalization of embeddings is a different operation: it divides a vector by its length, so the dot product becomes cosine similarity.
- In the ranker, the three head gradients meet at the 428 shared numbers, weighted by 2.0, 3.3 and 50.0. Then they split: 300 to the cross path and 128 to the deep path. The 4-layer deep path with BatchNorm and the cross layers' + x_l residuals keep the gradient from vanishing.
