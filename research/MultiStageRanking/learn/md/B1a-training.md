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

Backpropagation through many layers is taught in B1.3 (See B1.3.1). The optimizers that run the update are taught in B1.5 (See B1.5.2). A head that predicts a number, such as seconds watched, uses a regression loss instead: MSE, MAE or Huber (See B1.1.3).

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

**The question.** Some heads predict a number, such as seconds watched, a price or a rating. Which loss should train such a head? MSE, MAE and Huber treat a large error very differently. This topic shows how hard each loss lets one bad row pull the model, which number each loss makes the head predict, and when to use each one.

Each row has a **residual**, its error: `e = y_hat - y`, the prediction minus the true value. An **outlier** is a row whose residual is far larger than the others, for example a video left playing for hours. The three losses turn each residual into a per-row loss:

```
MSE:    e^2                                         gradient 2e, which grows with the error
MAE:    abs(e)                                      gradient +1 or -1: size 1 on every row
Huber:  0.5 x e^2                  if abs(e) <= delta
        delta x (abs(e) - 0.5 x delta)   otherwise    gradient e, capped at -delta and +delta
```

MSE, the mean squared error, averages `e^2` over the rows. MAE, the mean absolute error, averages `abs(e)`. Huber has one setting, delta: the error size where it switches from the squared shape to the straight one.

> EXAMPLE: Five rows with residuals 1, 1, 1, 1 and 20 (an illustration). Row 5 is the outlier.
>
> | Loss | Rows 1-4: loss each | Row 5: loss | Row 5's share of the loss | Rows 1-4: gradient each | Row 5: gradient |
> |---|---|---|---|---|---|
> | MSE | 1 | 400 | 400 / 404 = 99% | 2 | 40 |
> | MAE | 1 | 20 | 20 / 24 = 83% | 1 | 1 |
> | Huber, delta = 1 | 0.5 | 19.5 | 19.5 / 21.5 = 91% | 1 | 1 |

The mechanism has five steps.

1. The head predicts y_hat for each row. The loss function computes each residual: 1, 1, 1, 1 and 20.
2. The loss function turns each residual into a per-row loss. MSE squares it. MAE takes its size. Huber squares it up to delta and grows in a straight line beyond delta.
3. Backpropagation computes each row's gradient with respect to its prediction (See B1.1.1). Under MSE that is 2e: 2 for the normal rows and 40 for row 5. Under MAE it is 1 on every row. Under Huber it is e capped at delta = 1, so also 1 on every row.
4. The update moves the weights against the sum of the rows' gradients. So a row's gradient says how hard that row pulls the predictions.
5. Under MSE, row 5 pulls 20 times as hard as each normal row. It is 40 of the total 48, which is 83% of the pull. Under MAE and Huber, row 5 pulls exactly as hard as each normal row: 1 of 5, which is 20%.

Move the slider to change row 5's residual, and switch between the losses.

<figure class="viz" id="viz-B1-1-3-pull">
<div class="ctl"><button type="button" data-m="mse">MSE</button><button type="button" data-m="mae">MAE</button><button type="button" data-m="hub">Huber, delta = 1</button><label for="B113r">Row 5 residual</label><input type="range" id="B113r" min="1" max="40" step="1" value="20"><output id="B113o"></output></div>
<svg viewBox="0 0 700 300" role="img" aria-label="Loss and gradient of five rows with residuals 1, 1, 1, 1 and the chosen residual for row 5, under MSE, MAE or Huber"></svg>
<figcaption>Rows 1 to 4 have residual 1, and row 5 has the residual set by the slider. Left: each row's loss. Right: each row's gradient, which sets how hard the row pulls. Each panel has its own scale. Under MSE row 5's gradient grows with its residual; under MAE and Huber it stays at 1.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-1-3-pull'),svg=f.querySelector('svg'),r=f.querySelector('#B113r'),o=f.querySelector('#B113o'),bs=[...f.querySelectorAll('button')];
const L={mse:{n:'MSE',l:e=>e*e,g:e=>2*e},mae:{n:'MAE',l:e=>Math.abs(e),g:e=>Math.sign(e)},hub:{n:'Huber (delta = 1)',l:e=>Math.abs(e)<=1?0.5*e*e:Math.abs(e)-0.5,g:e=>Math.max(-1,Math.min(1,e))}};
let m='mse';
const fm=v=>String(+v.toFixed(2)),pc=v=>(100*v).toFixed(1)+'%';
const draw=()=>{const R=+r.value,res=[1,1,1,1,R],k=L[m],ls=res.map(k.l),gs=res.map(k.g),sl=ls.reduce((a,b)=>a+b,0),sg=gs.reduce((a,b)=>a+b,0),ml=Math.max(...ls),mg=Math.max(...gs),ratio=gs[4]/gs[0];
o.textContent=R;
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">${k.n}: row 5 is ${pc(ls[4]/sl)} of the loss and ${pc(gs[4]/sg)} of the total gradient.</text>
<text x="8" y="44" font-size="15" fill="var(--c2)">${ratio===1?'Its gradient, '+fm(gs[4])+', is the same as each other row\'s, so it pulls no harder.':'Its gradient, '+fm(gs[4])+', is '+fm(ratio)+' times each other row\'s gradient of '+fm(gs[0])+'.'}</text>
<text x="110" y="74" font-size="13" fill="var(--mute)">loss per row</text><text x="430" y="74" font-size="13" fill="var(--mute)">gradient per row</text>`;
res.forEach((e,i)=>{const y=86+i*34,wl=Math.max(2,ls[i]/ml*190),wg=Math.max(2,gs[i]/mg*180),c=i===4?'var(--c2)':'var(--c1)';
g+=`<text x="8" y="${y+16}" font-size="13" fill="var(--ink)">row ${i+1}, e = ${e}</text>
<rect x="110" y="${y}" width="${wl.toFixed(1)}" height="22" rx="3" fill="${c}" fill-opacity="0.6"/><text x="${(116+wl).toFixed(1)}" y="${y+16}" font-size="13" fill="var(--ink)">${fm(ls[i])}</text>
<rect x="430" y="${y}" width="${wg.toFixed(1)}" height="22" rx="3" fill="${c}" fill-opacity="0.6"/><text x="${(436+wg).toFixed(1)}" y="${y+16}" font-size="13" fill="var(--ink)">${fm(gs[i])}</text>`});
g+=`<line x1="405" y1="64" x2="405" y2="256" stroke="var(--line)"/><text x="8" y="286" font-size="13" fill="var(--mute)">Total loss ${fm(sl)}. Total gradient ${fm(sg)}. The update moves the weights against the total gradient.</text>`;
svg.innerHTML=g;bs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===m)))};
bs.forEach(b=>b.addEventListener('click',()=>{m=b.dataset.m;draw()}));r.addEventListener('input',draw);draw()})();
</script>
</figure>

> PITFALL: Judging an outlier by its share of the loss. Under MAE, row 5 is still 83% of the loss. But its gradient is 1, the same as every other row's, so it supplies only 20% of the total gradient. The update uses the gradient, not the loss value.

**The loss decides which number the head predicts.** Take five rows with the same features. Their watch times are 10, 20, 30, 40 and 900 seconds. The head gives all five the same prediction, c. The update keeps moving c until the five gradients add up to 0.

| Loss | When the five gradients add up to 0 | Prediction c |
|---|---|---|
| MSE | each gradient is 2 x (c - y), so they add up to 0 when c is the average | (10 + 20 + 30 + 40 + 900) / 5 = 200 s, the mean |
| MAE | each gradient is +1 when c is above the row and -1 when it is below, so they add up to 0 with as many rows above c as below | 30 s, the median, which is the middle value |
| Huber, delta = 50 s | each gradient is c - y, capped at -50 and +50 | 37.5 s: the four normal rows give 27.5 + 17.5 + 7.5 - 2.5 = 50, and the 900 s row gives -50 |

A real head sees rows with many different features. So it predicts this number separately for each combination of features. Under MSE that is the **conditional mean**, and under MAE the **conditional median**. "Conditional" means "among the rows with the same inputs". Huber gives a value between the two.

Watch time in this system has mean 195 s and standard deviation 500 s (See B2.2). The standard deviation is the typical distance from the mean. Watch time cannot go below 0, so a spread this much larger than the mean comes from a few very long watches. This is a long right tail. The tail raises the mean. So an MSE head on seconds predicts well above the median, which is what an MAE head predicts.

**MAE near the optimum.** MAE's gradient keeps size 1 even when the error is tiny. So at a fixed learning rate the prediction steps back and forth across the optimum. MSE's gradient, 2e, shrinks with the error, so MSE settles.

> EXAMPLE: One row with true value 30 s. The prediction starts at 30.5 s, and both losses use the learning rate 0.4.
>
> | Update | MAE: prediction | MSE: prediction |
> |---|---|---|
> | start | 30.5 | 30.5 |
> | 1 | 30.1 | 30.1 |
> | 2 | 29.7 | 30.02 |
> | 3 | 30.1 | 30.004 |
> | 4 | 29.7 | 30.0008 |

Each MAE step moves the prediction by 0.4 x 1 = 0.4, whatever the error. Each MSE step moves it by 0.4 x 2e, so the error shrinks to a fifth at every update. A learning rate that decays during training fixes MAE's back-and-forth, because its steps shrink with the rate (See B1.6.1).

**When to use each.**

| Loss | Use it when |
|---|---|
| MSE | errors are roughly symmetric, and a large error is truly costly. This is the default |
| MAE | large residuals are noise, such as a logging fault or a video left playing for hours, or the median is the number wanted |
| Huber | normal errors should count as under MSE, and an outlier should pull no harder than delta. Set delta near the error size beyond which a row counts as an outlier |

**In this system.** The ranker's watch head avoids this choice. It predicts the binary label watch>30s with BCE (See A5.4.2). A head that predicted seconds would use MSE or Huber on a scaled target: log(1 + seconds), standardized (See A5.4.3).

> KEY: MSE's gradient grows with the error, so one outlier can supply most of the update, and the head predicts the mean. MAE's gradient has size 1 on every row, so the head predicts the median, but at a fixed rate it steps back and forth near the optimum. Huber behaves like MSE inside delta and like MAE outside it.

**Same pattern elsewhere.** A store that predicts a product's price, or an app that predicts a star rating, makes the same choice. A model can also regress a list of numbers, such as a video's 64-number embedding. Then MSE averages the squared differences over the list (See A3.4.6). The general principle: the loss's gradient sets how hard each row pulls, and so it sets which summary of the targets the model learns.

#### Check yourself

1. Take the residuals 1, 1, 1, 1 and 20. Walk through each row's loss and gradient under MSE and under Huber with delta = 1. What share of the total gradient does row 5 supply under each?
2. A delivery app predicts minutes to arrival. Most deliveries take 20 to 40 minutes, but about 1% are logged at 600 minutes because a driver forgot to close the order. Which loss do you pick, and what would MSE do to the predictions?
3. A head trained with MAE at a fixed learning rate reaches a validation loss and then moves up and down in a narrow band. Why does it not settle, and what fixes it?

<details><summary>Answers</summary>

1. Under MSE the losses are 1, 1, 1, 1 and 400, and the gradients are 2e: 2, 2, 2, 2 and 40. The total gradient is 48, so row 5 supplies 40 / 48 = 83%. Under Huber with delta = 1, the normal rows have loss 0.5 and gradient 1. Row 5 has loss 1 x (20 - 0.5) = 19.5, and its gradient is capped at 1. The total gradient is 5, so row 5 supplies 1 / 5 = 20%.
2. The 600-minute rows are logging faults, so they are noise. Use MAE, or Huber with delta near the normal error size of a few minutes. Under MSE each 600-minute row would have a gradient hundreds of times larger than a normal row's. So the faults would supply much of the update, and the predictions would move toward the mean, which those rows raise. MAE predicts the median, which the 1% of faults barely changes.
3. MAE's gradient has size 1 however small the error is. So at a fixed learning rate each step has the same length, and the prediction keeps jumping across the optimum, as in 30.1, 29.7, 30.1. A decaying learning rate shrinks the steps, so the prediction settles. Huber would also settle, because its gradient is e near the optimum.

</details>

*Source: core B1.1 (Regression Losses: MSE, MAE and Huber); core A5.4 (Watch Time as a Regression Head); review R02 #46.*

#### What to remember

- One update has three steps: Step 1 defines the loss (L1 and L2 belong here), Step 2 backpropagation computes the gradient, Step 3 the optimizer changes the weights.
- In the one-weight example the three steps give 16.1, then -15.8, then w = 1.158. Only Step 3 changes a weight.
- With BCE the gradient at the output is p - y, because the log cancels the sigmoid's slope. At p = 0.0067 and y = 1, BCE gives -0.99 and MSE only -0.013. Cross-entropy over K classes has the same form, p_k - y_k.
- The learning rate sets the step length. In the example, 0.01 covers only 57% of the way in 10 updates, and 0.26 diverges.
- The heads output logits, and the loss owns the activation: BCEWithLogitsLoss for click and watch, CrossEntropyLoss for engagement. A float32 sigmoid is exactly 1.0 above z = 17.33, so a loss computed by hand becomes inf or NaN.
- Sigmoid and softmax are applied outside the loss only at serving, where the blend needs probabilities.
- For a number target, MSE's gradient 2e grows with the error, so an outlier of 20 among errors of 1 pulls 20 times as hard, and the head predicts the mean. MAE's gradient has size 1, so it predicts the median. Huber caps the gradient at delta.

## B1.2 Activation functions

Why do layers need non-linear activations, and when is a ReLU that outputs zero a problem? B1.1 used a model with one weight and no hidden layer. A real network stacks layers, and each hidden unit passes its weighted sum through an activation function. This module explains why that function must bend, which function goes in the hidden layers, and which goes after the output. It comes after B1.1 because the activation's slope enters the gradient: Step 2 multiplies the gradient by that slope at every unit. Then it covers ReLU zeros. About half of a layer's ReLU outputs are 0 on a batch, and that is normal. A unit that is 0 on every example is dead, and it cannot recover. It ends with two more functions, tanh and GELU, and a table of all five.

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

**The question.** ReLU and sigmoid are not the only activation functions. What do tanh and GELU compute? How do the five common functions compare, and which one belongs where?

> EXAMPLE: sigmoid and tanh at seven inputs. The slope is the factor that backpropagation multiplies by at this unit (See B1.3.1).
>
> | x | sigmoid(x) | slope of sigmoid | tanh(x) | slope of tanh |
> |---|---|---|---|---|
> | -3 | 0.047 | 0.045 | -0.995 | 0.0099 |
> | -2 | 0.119 | 0.105 | -0.964 | 0.071 |
> | -1 | 0.269 | 0.197 | -0.762 | 0.420 |
> | 0 | 0.500 | 0.250 | 0 | 1 |
> | 1 | 0.731 | 0.197 | 0.762 | 0.420 |
> | 2 | 0.881 | 0.105 | 0.964 | 0.071 |
> | 3 | 0.953 | 0.045 | 0.995 | 0.0099 |

**tanh.** The formula is `tanh(x) = (e^x - e^(-x)) / (e^x + e^(-x))`, which equals `2 x sigmoid(2x) - 1`. So tanh is a sigmoid stretched to the range -1 to 1 and centred on 0. Check it at x = 1: sigmoid(2) = 0.881, and 2 x 0.881 - 1 = 0.762, which is tanh(1) in the table.

A tanh unit works in four steps.

1. The unit computes its weighted sum z, like any unit (See B1.2.1).
2. It outputs tanh(z), a number between -1 and 1. tanh(0) = 0, and the outputs take both signs, so tanh is called zero-centred. Sigmoid's outputs are all positive. So a sigmoid layer passes the next layer inputs that all have the same sign.
3. Backpropagation multiplies the gradient at this unit by tanh's slope, `1 - tanh(z)^2`. At z = 0 the slope is 1, four times sigmoid's largest slope of 0.25.
4. Away from 0 the slope falls toward 0 on both sides: 0.07 at z = 2 and 0.0099 at z = 3. So tanh saturates like sigmoid. A unit whose input is far from 0 passes almost no gradient back.

Move the slider to compare the two functions at one input.

<figure class="viz" id="viz-B1-2-3-tanh">
<div class="ctl"><label for="B123x">x</label><input type="range" id="B123x" min="0" max="16" step="1" value="12"><output id="B123o"></output></div>
<svg viewBox="0 0 700 290" role="img" aria-label="tanh and sigmoid with their slopes, the values at the chosen input, and what ten layers at that slope do to the gradient"></svg>
<figcaption>Blue: tanh. Orange: sigmoid. Solid lines are the functions, dashed lines their slopes. tanh's slope peaks at 1 and sigmoid's at 0.25, and both fall toward 0 away from x = 0.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-2-3-tanh'),svg=f.querySelector('svg'),r=f.querySelector('#B123x'),o=f.querySelector('#B123o');
const sg=x=>1/(1+Math.exp(-x)),th=x=>Math.tanh(x),dsg=x=>sg(x)*(1-sg(x)),dth=x=>1-Math.tanh(x)**2;
const X0=50,X1=400,Y0=262,Y1=62,px=x=>X0+(x+4)*(X1-X0)/8,py=v=>Y0-(v+1.1)*(Y0-Y1)/2.2;
const pw=v=>v>=0.001?String(+v.toPrecision(3)):v.toExponential(1);
const path=fn=>{let p='';for(let i=0;i<=160;i++){const x=-4+i/20;p+=(i?' L':'M')+px(x).toFixed(1)+' '+py(fn(x)).toFixed(1)}return p};
const draw=()=>{const x=(+r.value-8)/2;o.textContent=x;
let g=`<line x1="58" y1="20" x2="88" y2="20" stroke="var(--c1)" stroke-width="2.5"/><text x="94" y="25" font-size="13" fill="var(--ink)">tanh</text>
<line x1="150" y1="20" x2="180" y2="20" stroke="var(--c3)" stroke-width="2.5"/><text x="186" y="25" font-size="13" fill="var(--ink)">sigmoid</text>
<line x1="262" y1="20" x2="292" y2="20" stroke="var(--mute)" stroke-width="2" stroke-dasharray="6 4"/><text x="298" y="25" font-size="13" fill="var(--ink)">dashed: slope</text>`;
[-1,0,1].forEach(v=>{g+=`<line x1="${X0}" y1="${py(v).toFixed(1)}" x2="${X1}" y2="${py(v).toFixed(1)}" stroke="${v?'var(--line)':'var(--mute)'}"/><text x="${X0-8}" y="${(py(v)+4).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--mute)">${v}</text>`});
[-4,-2,0,2,4].forEach(t=>{g+=`<line x1="${px(t)}" y1="${Y0}" x2="${px(t)}" y2="${Y0+5}" stroke="var(--mute)"/><text x="${px(t)}" y="${Y0+21}" text-anchor="middle" font-size="13" fill="var(--mute)">${t}</text>`});
g+=`<line x1="${px(x)}" y1="${Y1-14}" x2="${px(x)}" y2="${Y0}" stroke="var(--hi)" stroke-width="6" stroke-opacity="0.7"/>
<path d="${path(th)}" stroke="var(--c1)" stroke-width="2.5" fill="none"/><path d="${path(sg)}" stroke="var(--c3)" stroke-width="2.5" fill="none"/>
<path d="${path(dth)}" stroke="var(--c1)" stroke-width="2" stroke-dasharray="6 4" fill="none"/><path d="${path(dsg)}" stroke="var(--c3)" stroke-width="2" stroke-dasharray="6 4" fill="none"/>
<circle cx="${px(x)}" cy="${py(th(x)).toFixed(1)}" r="5" fill="var(--c1)"/><circle cx="${px(x)}" cy="${py(sg(x)).toFixed(1)}" r="5" fill="var(--c3)"/>
<text x="430" y="72" font-size="15" fill="var(--ink)">x = ${x}</text>
<text x="430" y="98" font-size="14" fill="var(--c1)">tanh(x) = ${th(x).toFixed(3)}, slope ${dth(x).toFixed(4)}</text>
<text x="430" y="122" font-size="14" fill="var(--c3)">sigmoid(x) = ${sg(x).toFixed(3)}, slope ${dsg(x).toFixed(4)}</text>
<text x="430" y="160" font-size="14" fill="var(--ink)">Ten layers, each at this slope,</text>
<text x="430" y="182" font-size="14" fill="var(--ink)">multiply the gradient by:</text>
<text x="430" y="206" font-size="14" fill="var(--c1)">tanh: ${pw(Math.pow(dth(x),10))}</text>
<text x="430" y="230" font-size="14" fill="var(--c3)">sigmoid: ${pw(Math.pow(dsg(x),10))}</text>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Where tanh goes.** tanh is used inside recurrent cells, and as the output layer when the target is scaled to (-1, 1). A recurrent network reads a sequence one element at a time and carries a state from each step to the next. An LSTM is a common recurrent cell. Its gates are numbers between 0 and 1 that set how much of the state to keep and how much to add, so the gates use sigmoid. Its candidate cell state, and the squashing of its cell output, use tanh. This ranker uses no tanh. Its hidden layers use ReLU, and its watch-history encoder is a Transformer (See A3.4.5).

**GELU.** The formula is `GELU(x) = x * Phi(x)`. Phi(x) is the standard normal CDF: the share of a standard bell curve that lies below x. The standard bell curve is the normal distribution with mean 0 and standard deviation 1.

| x | -2 | -1 | 0 | 1 | 2 |
|---|---|---|---|---|---|
| Phi(x) | 0.023 | 0.159 | 0.500 | 0.841 | 0.977 |
| GELU(x) = x * Phi(x) | -0.046 | -0.159 | 0 | 0.841 | 1.954 |
| ReLU(x) | 0 | 0 | 0 | 1 | 2 |

- **For large x**, Phi(x) is close to 1, so GELU(x) is close to x: 1.954 at x = 2, where ReLU gives 2.
- **For very negative x**, Phi(x) is close to 0, so GELU(x) is close to 0: -0.004 at x = -3.
- **Just below 0**, GELU is slightly negative. Its smallest value is about -0.17, near x = -0.75.
- **A close approximation** is `x * sigmoid(1.702 * x)`. At x = 1 it gives 0.846, against the exact 0.841.
- **Its slope changes smoothly.** It has no sharp corner at 0, and its slope is not exactly 0 for negative inputs, so no unit is stuck at 0. GELU takes about 2 times as long as ReLU to compute. Transformers such as GPT and BERT use it in their hidden layers. For a ranking MLP, a stack of dense layers such as the ranker's deep path, it brings no benefit, so this ranker keeps ReLU (See A5.3.7). The figure in B1.2.1 draws GELU next to ReLU.

**The five functions side by side.**

| Function | Formula | Range | Slope far from 0 | Where it is used |
|---|---|---|---|---|
| ReLU | max(0, x) | [0, inf) | 1 for x > 0, 0 for x < 0 (dead units, See B1.2.2) | hidden layers; this ranker |
| LeakyReLU | max(0.01x, x) | (-inf, inf) | 1 for x > 0, 0.01 for x < 0 | hidden layers, when dead units appear |
| sigmoid | 1 / (1 + e^(-x)) | (0, 1) | near 0 on both sides | binary outputs; LSTM gates |
| tanh | 2 x sigmoid(2x) - 1 | (-1, 1) | near 0 on both sides | recurrent cell states; outputs scaled to (-1, 1) |
| GELU | x * Phi(x) | about [-0.17, inf) | 1 for large x, near 0 for very negative x | Transformer hidden layers (GPT, BERT) |

**The rule.** Saturating functions, sigmoid and tanh, go where a bounded value is the purpose: outputs and gates. The hidden layers of a deep stack use ReLU-type functions: ReLU, LeakyReLU or GELU. Their slope is about 1 for positive inputs, so the gradient passes back through many layers.

**What goes wrong.** Put sigmoid in every hidden layer, and each layer multiplies the gradient by at most 0.25. After 10 layers the factor is at most 0.25^10, about 0.000001 (See B1.3.1). tanh is better only near 0. Its slope is 1 at an input of exactly 0, but 0.0707 at an input of 2. Ten tanh layers with inputs near 2 multiply the gradient by 0.0707^10, about 3.1 x 10^-12.

> KEY: tanh is a sigmoid rescaled to the range -1 to 1 and centred on 0, with slope 1 at 0. Both functions saturate: their slope falls toward 0 away from 0. So they belong at outputs and gates, and deep hidden layers use ReLU-type functions. GELU is a smooth ReLU used in Transformers, with smallest value about -0.17.

**Same pattern elsewhere.** The placement rule holds in any network. An LSTM in a text model uses sigmoid where it needs a share between 0 and 1, and tanh where it needs a bounded value of either sign. A Transformer for text uses GELU in its deep stack. The general principle: a bounded function where the value must be bounded, and a function with slope about 1 wherever the gradient must pass through many layers.

#### Check yourself

1. One tanh unit receives z = 1, and another receives z = 3. Compute each output with tanh(z) = 2 x sigmoid(2z) - 1, and each slope. What would ten layers at the second slope do to the gradient?
2. A fraud team builds a 12-layer MLP with tanh in every hidden layer, because tanh is zero-centred. The first layers barely learn. Why? What do they change, and what do they keep?
3. Pick a function for each place: a click-probability output, an LSTM gate, an LSTM cell state, the hidden layers of a Transformer, and the ranker's deep path.

<details><summary>Answers</summary>

1. For z = 1, sigmoid(2) = 0.881, so tanh(1) = 2 x 0.881 - 1 = 0.762. Its slope is 1 - 0.762^2 = 0.420. For z = 3, sigmoid(6) = 0.9975, so tanh(3) = 2 x 0.9975 - 1 = 0.995. Its slope is 1 - 0.995^2 = 0.0099. Ten layers at 0.0099 multiply the gradient by 0.0099^10, about 9 x 10^-21, so the first layers get practically no gradient.
2. tanh saturates. Its slope is 1 only at an input of 0, and it falls to 0.07 at 2 and 0.0099 at 3. Twelve layers multiply the gradient by twelve such slopes, so it vanishes before it reaches the first layers. Zero-centred outputs do not prevent this. They switch the hidden layers to ReLU, whose slope is 1 for positive inputs. They keep sigmoid after the output layer, where a probability is needed.
3. Click probability: sigmoid. LSTM gate: sigmoid, because a gate is a share between 0 and 1. LSTM cell state: tanh. Transformer hidden layers: GELU. The ranker's deep path: ReLU.

</details>

*Source: core B1.2 (tanh, and the Activation Functions Side by Side; Activation Functions: GELU, Sigmoid); core A5.3 (Activation Functions: ReLU Choice); review R02 #40, #46.*

#### What to remember

- Without an activation, stacked linear layers equal one layer: 3 x (2 x input) = 6 x input. ReLU, max(0, x), lets the network bend, and it is the default in hidden layers.
- The output layer is Dense only and outputs logits. Sigmoid gives a binary probability, and softmax gives shares that sum to 1. ReLU before the sigmoid would give every negative logit 0.5.
- Sigmoid's slope is at most 0.25, and about 0.007 at x = 5, so little gradient passes back through it. LeakyReLU and GELU are slower than ReLU, so this ranker keeps ReLU.
- A ReLU zero on one example is normal. A unit is dead only when it is 0 on every example. Expect about 50% zeros, and keep dead units under about 5%.
- A higher learning rate cannot revive a dead unit, because w - lr x 0 = w. A high rate is the usual cause. The fixes are L2 or weight decay, a lower learning rate, better initialization and LeakyReLU.
- tanh = 2 x sigmoid(2x) - 1: range -1 to 1, centred on 0, slope 1 at 0 and 0.0099 at 3. It saturates like sigmoid, so it belongs in recurrent cells and bounded outputs. GELU = x * Phi(x) is a smooth ReLU used in Transformers.

## B1.3 Vanishing and exploding gradients, and normalization

Why do gradients in deep networks vanish or explode, how do you see it, and how does normalization stop it? B1.1 computed the gradient of one weight with the chain rule. B1.2 showed that every unit multiplies the gradient by its activation slope on the way back. This module follows the gradient through many layers. Each layer multiplies it by one more factor, so the earliest layers get the longest product. The module shows when that product shrinks toward 0 or grows to Inf. Then it shows how per-layer gradient norms reveal the problem in training, and which fixes keep each factor near 1. The first topic ends with the ranker's own backward pass, from its three heads back through the cross and deep paths. The last two topics teach the checks and fixes in detail, including the update-to-weight ratio, and the three normalization layers, including RMSNorm.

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

**The question.** During training, how do you see that the gradient vanishes or explodes in some layer? And which fix acts on which part of the problem?

Backpropagation passes the gradient back one layer at a time. At each layer it multiplies the gradient by one factor: a weight times an activation slope. So the earliest layers get the product of the most factors. Factors below 1 make that product vanish toward 0, and factors above 1 make it explode toward Inf (See B1.3.1). The training job therefore measures the gradient of every layer, and it watches how each one changes over time.

The measure is the layer's **gradient norm**: one number for the size of the layer's whole gradient. Square each entry, add the squares, and take the square root.

| Entries of a layer's gradient | Squares | Sum | Norm |
|---|---|---|---|
| 0.03 and -0.04 | 0.0009 and 0.0016 | 0.0025 | 0.05 |

> EXAMPLE: The gradient norms of a 4-layer deep path at three checks, next to the last good run of the same model (an illustration).
>
> | Layer | Last good run | Epoch 1 | Epoch 2 | Epoch 3 |
> |---|---|---|---|---|
> | Layer 1, the first | 0.05 | 0.05 | 0.004 | 0.0003 |
> | Layer 4, the last | 0.05 | 0.05 | 0.05 | 0.05 |

Detection has five steps.

1. After each backward pass, the training job computes every layer's gradient norm. It logs one number per layer at each check, for example once per epoch.
2. It compares each layer's number with the same layer in the last good run of the same model.
3. It reads the pattern. Early layers trending toward 0 while the late layers keep their level means vanishing. In the example, layer 1 falls more than ten times per epoch, while layer 4 stays at 0.05.
4. A norm that jumps by several powers of ten between two checks, for example from 0.1 to 1,000, means exploding.
5. The job also logs each layer's update-to-weight ratio as a second check, explained below. A ratio that falls toward 0 means the layer has stopped learning.

The figure shows the four patterns that the job can find.

<figure class="viz" id="viz-B1-3-2-norms">
<div class="ctl"><button type="button" data-k="ok">Healthy run</button><button type="button" data-k="van">Vanishing</button><button type="button" data-k="exp">Exploding</button><button type="button" data-k="other">Another model</button></div>
<svg viewBox="0 0 700 322" role="img" aria-label="Per-layer gradient norms of four layers at the last good run and at four epochs, on a logarithmic scale, for the chosen pattern"></svg>
<figcaption>An illustration, not measured data. The vertical scale is logarithmic: each grid line is 100 times the one below. Hollow dots are each layer's value in the last good run. The green band is the range observed in this ranker; another model can be healthy far outside it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-3-2-norms'),svg=f.querySelector('svg'),bs=[...f.querySelectorAll('button')];
const S={ok:{b:[0.05,0.03,0.02,0.05],v:[[0.05,0.045,0.05,0.048],[0.03,0.032,0.028,0.03],[0.02,0.021,0.019,0.02],[0.05,0.052,0.049,0.05]],t:['Healthy run: every layer stays near its value in the last good run.','No action is needed.']},
van:{b:[0.05,0.03,0.02,0.05],v:[[0.05,0.004,0.0003,0.00003],[0.03,0.008,0.002,0.0006],[0.02,0.015,0.012,0.01],[0.05,0.05,0.05,0.05]],t:['Vanishing: layer 1 falls from 0.05 to 0.00003, while layer 4 stays at 0.05.','The earliest layers get almost no gradient, so they stop learning.']},
exp:{b:[0.05,0.03,0.02,0.05],v:[[0.05,0.06,0.1,1000],[0.03,0.03,0.05,300],[0.02,0.02,0.03,100],[0.05,0.05,0.06,50]],t:['Exploding: at epoch 4, layer 1 jumps from 0.1 to 1,000 between two checks.','That is four powers of ten. The next updates can make the weights Inf or NaN.']},
other:{b:[2,1.5,1,3],v:[[2,1.9,2.1,2],[1.5,1.6,1.4,1.5],[1,1.05,0.95,1],[3,2.9,3.1,3]],t:['Another model: its norms are 1 to 3, far above this ranker\'s range.','Each layer matches its own last good run, so no action is needed.']}};
const C=['var(--c1)','var(--c2)','var(--c3)','var(--c4)'],XS=[120,220,320,420,520],Y0=290,Y1=88,py=v=>Y0-(Math.log10(v)+6)*(Y0-Y1)/10;
let k='ok';
const draw=()=>{const s=S[k];
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">${s.t[0]}</text><text x="8" y="44" font-size="15" fill="var(--c2)">${s.t[1]}</text>`;
g+=['layer 1 (first)','layer 2','layer 3','layer 4 (last)'].map((n,i)=>`<line x1="${70+i*150}" y1="66" x2="${96+i*150}" y2="66" stroke="${C[i]}" stroke-width="2.5"/><text x="${102+i*150}" y="71" font-size="13" fill="var(--ink)">${n}</text>`).join('');
g+=`<rect x="100" y="${py(0.1).toFixed(1)}" width="440" height="${(py(0.01)-py(0.1)).toFixed(1)}" fill="var(--c4)" fill-opacity="0.12"/>
<text x="550" y="${(py(0.03)-3).toFixed(1)}" font-size="13" fill="var(--c4)">this ranker's</text><text x="550" y="${(py(0.03)+13).toFixed(1)}" font-size="13" fill="var(--c4)">observed range</text>`;
[-6,-4,-2,0,2,4].forEach(e=>{const y=py(Math.pow(10,e)).toFixed(1),lab=e===0?'1':e===-2?'0.01':e===2?'100':e===4?'10,000':'1e'+e;g+=`<line x1="100" y1="${y}" x2="540" y2="${y}" stroke="var(--line)"/><text x="92" y="${(+y+4).toFixed(1)}" text-anchor="end" font-size="13" fill="var(--mute)">${lab}</text>`});
XS.forEach((x,i)=>{g+=`<text x="${x}" y="312" text-anchor="middle" font-size="13" fill="var(--mute)">${i?'epoch '+i:'last good run'}</text>`});
s.v.forEach((row,j)=>{const pts=row.map((v,i)=>[XS[i+1],py(v)]);
g+=`<path d="M${XS[0]} ${py(s.b[j]).toFixed(1)} L${pts[0][0]} ${pts[0][1].toFixed(1)}" stroke="${C[j]}" stroke-width="1.5" stroke-dasharray="4 4" fill="none"/>`;
g+=`<path d="${pts.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1].toFixed(1)).join(' ')}" stroke="${C[j]}" stroke-width="2.5" fill="none"/>`;
g+=`<circle cx="${XS[0]}" cy="${py(s.b[j]).toFixed(1)}" r="5" fill="var(--panel)" stroke="${C[j]}" stroke-width="2"/>`+pts.map(p=>`<circle cx="${p[0]}" cy="${p[1].toFixed(1)}" r="4" fill="${C[j]}"/>`).join('')});
svg.innerHTML=g;bs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===k)))};
bs.forEach(b=>b.addEventListener('click',()=>{k=b.dataset.k;draw()}));draw()})();
</script>
</figure>

**Why each layer is compared with its own baseline.** The size of a gradient norm depends on the number of parameters, the scale of the loss and the layer. Two small computations show it.

- **Parameter count.** 4 weights with gradient 0.01 each give a norm of sqrt(4 x 0.0001) = 0.02. 400 weights with the same gradient each give sqrt(400 x 0.0001) = 0.2, ten times larger.
- **Loss scale.** A loss multiplied by 50 gives gradients 50 times larger. The ranker multiplies its engagement loss by 50.0 (See A5.4.2).

So a fixed band from one model says nothing about another. In this ranker the norms were observed between 0.01 and 0.1 (See A5.6.1). That range describes this model only.

> FIXED: Earlier notes called 0.01 to 0.1 the healthy band for per-layer gradient norms. That band is only the range observed in this ranker. A norm scales with the parameter count, the loss scale and the layer. The check is the change from the same model's last good run.

**The update-to-weight ratio.** This second check divides the size of one update by the size of the weights it changes, layer by layer. Both sizes use the same norm as above.

> EXAMPLE: A layer with two weights, 0.6 and 0.8. One update changes them by 0.0006 and -0.0008.
>
> | | Entries | Norm |
> |---|---|---|
> | The layer's weights | 0.6 and 0.8 | sqrt(0.36 + 0.64) = 1.0 |
> | This update's change | 0.0006 and -0.0008 | 0.001 |
> | Update-to-weight ratio | | 0.001 / 1.0 = 0.001 |

So this update changes the layer by 0.1% of its size. Suppose the ratio reads 0.0001 at the next check and 0.00001 at the one after (an illustration). Then the updates are shrinking toward nothing next to the weights, so the layer has stopped learning.

The two checks measure different things. The gradient norm measures the gradient. The ratio measures the change that the update actually makes in Step 3 (See B1.1.1). Plain gradient descent changes a weight by lr x gradient. Adam scales each weight's step by that weight's own gradient history (See B1.5.2). So the ratio reads the result of the update directly, as a share of the weights.

**The fixes, each aimed at one factor.** Each fix controls one part of the product of factors.

| Fix | What it controls | How |
|---|---|---|
| ReLU in hidden layers | the activation's slope | slope 1 for positive inputs, against sigmoid's 0.25 at most (See B1.2.3) |
| Normalization, such as BatchNorm and LayerNorm | the size of each layer's values | rescales them to mean 0 and standard deviation 1 at every layer (See B1.3.3) |
| Few layers | the number of factors | the ranker's deep path has 4 layers (See A5.3.7) |
| Residual connection | a path that skips the product | the cross network's `+ x_l` passes the gradient back multiplied by 1 (See A5.3.4) |
| Good initialization, lower learning rate | the size of the weights | the weights start small and do not jump |
| Gradient clipping | caps a gradient that is too large | scales the gradient down to a limit c before the update (below) |

**Gradient clipping, step by step.** Clipping is the only fix that acts on the gradient itself.

1. `backward()` computes the gradient. Take two entries, 3 and 4. The norm is sqrt(9 + 16) = 5.
2. The clipping call compares the norm with the limit, here c = 1. 5 is above 1.
3. It multiplies every entry by c / norm = 1 / 5. The gradient becomes 0.6 and 0.8, with norm 1. Every entry shrinks by the same factor, so the direction of the step stays the same.
4. `step()` updates the weights with the clipped gradient. In PyTorch the call is `torch.nn.utils.clip_grad_norm_(model.parameters(), c)`, placed between `backward()` and `step()`.

A gradient whose norm is below c passes unchanged.

**The rule.** Log every layer's gradient norm and update-to-weight ratio, and compare each one with the same layer in the model's last good run. Early layers trending toward 0 means vanishing: use ReLU, normalization, fewer layers or residual connections. A jump of several powers of ten means exploding: lower the learning rate, and clip the gradient.

**What goes wrong.**

- **Reading the norms against another model's band.** In the figure, the other model's norms of 1 to 3 are healthy for that model. Against the ranker's range they would raise a false alarm in every layer.
- **Clipping a vanishing gradient.** A norm of 0.0003 is below any limit, so clipping leaves it unchanged, and layer 1 still does not learn.
- **Missing an explosion.** Factors of 10 to 100 over 10 layers multiply to 3.6e16. One update with such a gradient makes the weights Inf or NaN, so training fails in one step (See B1.3.1).

> KEY: A gradient norm is the square root of the sum of the squared entries. Compare each layer with its own value in the model's last good run, because a norm scales with the parameter count, the loss scale and the layer. Early layers falling toward 0 means vanishing, and a jump of powers of ten means exploding. The update-to-weight ratio checks that each layer still changes. Clipping helps only an exploding gradient.

**Same pattern elsewhere.** The ranker's debugging steps after a bad retrain compare the per-layer norms with the last good run (See A5.6.1). The watch-history Transformer is checked the same way, layer by layer (See A3.4.5). The general principle: a training signal is read as a change from the same model's own baseline, never against a fixed number from another model.

#### Check yourself

1. Layer 1's gradient norm reads 0.05, 0.004 and 0.0003 over three epochs, while layer 4 stays at 0.05. Layer 1's update-to-weight ratio reads 0.001, 0.0001 and 0.00001. Walk through what is happening, and name two fixes. Would gradient clipping help?
2. A speech team copies this ranker's observed range, 0.01 to 0.1, as a rule for its own model. Their model's norms are 2 to 5 in every layer, steady, and equal to those of last month's good run. Should they act? Why might their norms be larger?
3. The clip limit is c = 1. What does clipping do to a gradient with entries 3 and 4, and to one with entries 0.3 and 0.4?

<details><summary>Answers</summary>

1. Layer 1's norm falls more than ten times per epoch, while layer 4 keeps its level. The update-to-weight ratio of layer 1 falls toward 0 as well, so layer 1 has stopped learning. This is a vanishing gradient. Fixes: normalization at every layer, residual connections, ReLU instead of a saturating activation, or fewer layers. Clipping would not help, because it only shrinks gradients above the limit.
2. No. The check is the change from the model's own last good run, and every layer matches it. Their norms can be larger for several reasons: a layer with 100 times as many weights, each with the same gradient, has a norm 10 times larger, and a loss with a larger scale gives proportionally larger gradients.
3. The first gradient has norm 5, above the limit. Clipping multiplies both entries by 1 / 5, so they become 0.6 and 0.8, with norm 1 and the same direction. The second has norm 0.5, below the limit, so it passes unchanged.

</details>

*Source: core B1.3 (Why Gradients Vanish or Explode: How to detect; The fixes, each aimed at one factor of the product); core A5.6 (Debugging Deep Network Issues); qa Q13; review R02 #43, #48.*

### B1.3.3 Normalization: BatchNorm and LayerNorm

**The question.** A normalization layer rescales a group of numbers inside the network. BatchNorm and LayerNorm pick different groups. RMSNorm leaves out one of the two steps. What does each one compute, and which one fits a ranker, a Transformer, or a model that serves one example at a time?

Normalization rescales a group of numbers to mean 0 and standard deviation 1. The mean is the average. The variance is the average squared distance from the mean, and the standard deviation is its square root. This keeps the activations, the values each layer outputs, in a workable range of roughly 0.1 to 10. So the next layer gets inputs in a stable range, and the gradient sizes stay consistent between layers (See B1.3.2).

> EXAMPLE: Three users with two raw features (the figure in B1.3.1 draws this case).
>
> | User | age | watch_hours | BatchNorm, per column | LayerNorm, per row |
> |---|---|---|---|---|
> | 1 | 20 | 1 | [-1.22, -1.22] | [+1, -1] |
> | 2 | 40 | 3 | [0, 0] | [+1, -1] |
> | 3 | 60 | 5 | [+1.22, +1.22] | [+1, -1] |
>
> BatchNorm normalizes each column over the three users. The age column has mean 40 and standard deviation 16.33, so it becomes -1.22, 0 and +1.22. The watch_hours column has mean 3 and standard deviation 1.63, so it becomes the same. LayerNorm normalizes each row over its two numbers. User 1 has mean 10.5 and standard deviation 9.5, so [20, 1] becomes [+1, -1]. Users 2 and 3 also become [+1, -1].

So BatchNorm keeps the users apart, and LayerNorm compares each user's age with the same user's watch hours. With only 2 numbers per row, LayerNorm leaves only the sign. With 300 features, much more survives (See B1.3.1).

**BatchNorm in training, step by step.**

1. A hidden layer outputs one batch of activations. In the ranker that is 256 rows, one per example, with one column per unit.
2. The BatchNorm layer computes each column's mean and variance over the 256 rows.
3. It subtracts the mean from each value and divides by sqrt(variance + eps). eps is a tiny constant that prevents dividing by 0.
4. It multiplies each column by gamma and adds beta. gamma and beta are two learned numbers per column, and the optimizer updates them like any weight.
5. It updates a running average of each column's mean and variance. Training saves these averages with the model.
6. At serving, the BatchNorm layer uses the saved averages. It never computes statistics over the serving request.

**LayerNorm** runs steps 2 to 4 on each row instead, over that row's features. It keeps no running averages, because it computes fresh statistics for every example, at training and at serving alike.

**RMSNorm, step by step.** RMSNorm also works on one example's features, like LayerNorm.

1. The RMSNorm layer computes the **RMS**, the root mean square: it squares each value, averages the squares, and takes the square root.
2. It divides each value by the RMS, with eps added under the square root. It subtracts no mean.
3. It multiplies by gamma. It usually has no beta.

> EXAMPLE: One example with four features, x = [2, 4, 4, 6] (an illustration; gamma = 1, and eps is ignored).
>
> | | LayerNorm | RMSNorm |
> |---|---|---|
> | Statistic | mean 4; distances -2, 0, 0, 2; variance (4 + 0 + 0 + 4) / 4 = 2; standard deviation 1.414 | squares 4, 16, 16, 36; mean of squares 18; RMS 4.243 |
> | Output | [-1.414, 0, 0, 1.414] | [0.471, 0.943, 0.943, 1.414] |

Every RMSNorm output is positive, because RMSNorm subtracted no mean. So RMSNorm fixes the scale and keeps the offset. Move the sliders to shift or stretch the input.

<figure class="viz" id="viz-B1-3-3-rms">
<div class="ctl"><label for="B133s">Multiply by</label><input type="range" id="B133s" min="1" max="10" step="1" value="1"><output id="B133so"></output><label for="B133b">then add</label><input type="range" id="B133b" min="-8" max="10" step="1" value="0"><output id="B133bo"></output></div>
<svg viewBox="0 0 700 300" role="img" aria-label="An input of four values, made from 2, 4, 4 and 6 by the chosen multiplier and shift, and its LayerNorm and RMSNorm outputs"></svg>
<figcaption>The input is [2, 4, 4, 6] times the multiplier, plus the shift. gamma = 1, and eps is ignored. The LayerNorm output never changes, because LayerNorm removes both the mean and the scale. The RMSNorm output changes with the shift, because RMSNorm removes only the scale.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B1-3-3-rms'),svg=f.querySelector('svg'),rs=f.querySelector('#B133s'),rb=f.querySelector('#B133b'),os=f.querySelector('#B133so'),ob=f.querySelector('#B133bo');
const X=[2,4,4,6],BY=172,fm=v=>{const t=v.toFixed(2);return t==='-0.00'?'0.00':t};
const col=(x0,vals,sc,c,title)=>{let g=`<text x="${x0+96}" y="72" text-anchor="middle" font-size="14" fill="var(--ink)">${title}</text><line x1="${x0}" y1="${BY}" x2="${x0+192}" y2="${BY}" stroke="var(--mute)"/>`;
vals.forEach((v,i)=>{const h=Math.abs(v)*sc,x=x0+9+i*48,y=v>=0?BY-h:BY;g+=`<rect x="${x}" y="${y.toFixed(1)}" width="30" height="${Math.max(1,h).toFixed(1)}" rx="3" fill="${c}" fill-opacity="0.65"/><text x="${x+15}" y="${(v>=0?BY-h-6:BY+h+16).toFixed(1)}" text-anchor="middle" font-size="13" fill="var(--ink)">${fm(v)}</text>`});return g};
const draw=()=>{const s=+rs.value,b=+rb.value,x=X.map(v=>s*v+b),n=x.length,m=x.reduce((a,c)=>a+c,0)/n,sd=Math.sqrt(x.reduce((a,c)=>a+(c-m)**2,0)/n),rms=Math.sqrt(x.reduce((a,c)=>a+c*c,0)/n),ln=x.map(v=>(v-m)/sd),rn=x.map(v=>v/rms),mx=Math.max(...x.map(Math.abs));
os.textContent=s;ob.textContent=(b>0?'+':'')+b;
const msg=m===0?'The input has mean 0, so RMSNorm gives the same output as LayerNorm.':b===0?'With no shift, RMSNorm keeps the same output at every multiplier. All its outputs stay positive.':'The shift changed the RMSNorm output but not the LayerNorm output.';
let g=`<text x="8" y="22" font-size="15" fill="var(--ink)">Input [${x.join(', ')}]: mean ${fm(m)}, standard deviation ${fm(sd)}, RMS ${fm(rms)}</text>
<text x="8" y="44" font-size="15" fill="var(--c2)">${msg}</text>`;
g+=col(20,x,70/mx,'var(--mute)','input (scaled to fit)')+col(254,ln,50,'var(--c1)','LayerNorm: (x - mean) / sd')+col(488,rn,50,'var(--c3)','RMSNorm: x / RMS');
g+=`<line x1="237" y1="60" x2="237" y2="268" stroke="var(--line)"/><line x1="471" y1="60" x2="471" y2="268" stroke="var(--line)"/><text x="8" y="292" font-size="13" fill="var(--mute)">LayerNorm subtracts the mean, then divides by the standard deviation. RMSNorm only divides by the RMS.</text>`;
svg.innerHTML=g};
rs.addEventListener('input',draw);rb.addEventListener('input',draw);draw()})();
</script>
</figure>

**The three side by side.**

| | BatchNorm | LayerNorm | RMSNorm |
|---|---|---|---|
| Normalizes | each feature, across the examples in the batch | each example, across its features | each example, across its features |
| Removes | each feature's mean and scale in the batch | each example's mean and scale | each example's scale only |
| Learned numbers | gamma and beta | gamma and beta | gamma; usually no beta |
| Batch size | needs large batches for reliable statistics | any | any |
| At serving | uses the averages saved in training | computes statistics for each example | computes the RMS for each example |
| Gains | stabilizes training, allows higher learning rates, mild regularization | no train/test mismatch, any batch size | one statistic instead of two, and no beta, so cheaper |
| Used in | MLPs, including this ranker | Transformers (GPT, BERT), small or variable batches | T5 and LLaMA (check against the papers) |

Three entries need one more sentence each.

- **Higher learning rates.** Each layer's inputs stay in a stable range, so one learning rate suits every layer. Without BatchNorm, a rate that is safe for one layer can make another layer's gradient explode (See A5.3.9).
- **Mild regularization.** The mean and variance change a little from batch to batch. That adds a small amount of noise to each example's activations, which acts like a mild regularizer (See B1.4.1).
- **Cheaper.** A large Transformer runs a normalization in every layer, for every position of its input. So one statistic instead of two saves real compute there. Zhang and Sennrich (2019) proposed RMSNorm. They argue that the rescaling gives LayerNorm its benefit, and the subtraction of the mean adds little (check against the paper).

**The ranker uses BatchNorm.** It trains at batch 256, inside the range of 100 to 1,000 where batch statistics are reliable. LayerNorm and RMSNorm solve a problem the ranker does not have: unreliable statistics at small or variable batch sizes (See A5.3.9).

**The rule.** Pick the group whose statistics are the same at training and at serving. Use BatchNorm in an MLP that trains with large batches, and save its statistics for serving. Use LayerNorm or RMSNorm when batches are small or vary in size, or when the model sees one example at a time. Then the statistics come from the example itself.

**What goes wrong.**

- **BatchNorm on a batch of one.** The mean of one number is that number, and the variance is 0. So step 3 gives (x - x) / sqrt(0 + eps) = 0 for every feature, and every output equals beta, whatever the input.
- **BatchNorm on the serving request.** The ranker's ~100 candidates per request are one user's shortlist, not a random sample. Normalizing over them would shift every score. So serving uses the saved averages (See A5.3.9).
- **LayerNorm across a few unrelated features.** In the example, every user became [+1, -1], so the next layer got the same input for all three.

> FIXED: An earlier version said the range 0.1 to 10 held for activations and therefore for gradients. The range holds for activations only. Gradient norms are read against the same model's last good run (See B1.3.2).

> KEY: BatchNorm normalizes each feature across the batch, and serving uses statistics saved in training. LayerNorm normalizes each example across its features, so it works at any batch size. RMSNorm divides each example by its root mean square, with no mean subtracted and usually no beta. So it is cheaper, and it keeps the offset. The ranker uses BatchNorm at batch 256.

**Same pattern elsewhere.** The watch-history encoder is a Transformer, so it uses LayerNorm inside each block: `x = norm1(x + self_attention(x, mask))` (See A3.4.5). A text model that serves one sentence at a time faces the same choice as any model with batch size 1. The name "L2 normalization" means a different operation: it divides an embedding by its length, so [3, 4] becomes [0.6, 0.8] (See B1.3.1). The general principle: a normalization must compute the same statistics at training and at serving.

#### Check yourself

1. Walk LayerNorm and RMSNorm through x = [1, 2, 3], with gamma = 1 and eps ignored. Which output still shows that all three inputs are positive?
2. A team trains an image MLP with BatchNorm at batch 512. At serving they recompute the BatchNorm statistics from each request, and each request holds one image. What does every BatchNorm output become? What is the fix?
3. A language-model team replaces LayerNorm with RMSNorm in a 48-layer Transformer. What does each normalization now skip, and what does its output keep that LayerNorm's output removed?

<details><summary>Answers</summary>

1. LayerNorm: the mean is 2, the distances are -1, 0 and 1, the variance is 2 / 3 = 0.667, and the standard deviation is 0.816. The output is [-1.225, 0, 1.225]. RMSNorm: the squares are 1, 4 and 9, their mean is 4.667, and the RMS is 2.160. The output is [0.463, 0.926, 1.389]. The RMSNorm output keeps the offset, so every value stays positive.
2. With one image, each feature's batch mean is the value itself, and the variance is 0. So every normalized value is 0, and every BatchNorm output equals its beta, whatever the image shows. The fix: training keeps running averages of the mean and variance, and serving uses those saved values. If the model must normalize per example, LayerNorm is the alternative.
3. Each RMSNorm layer skips the mean: it computes one statistic, the RMS, instead of the mean and the standard deviation, and it has no beta. Its output keeps each example's offset, the part that the mean subtraction removed. Across 48 layers, and every position of every input, the saved statistic adds up.

</details>

*Source: core B1.3 (The Normalization Layers; RMSNorm; Normalization: Why Gradients Vanish or Explode); core A5.3 (Batch Normalization, and BatchNorm vs LayerNorm for ranking; Which one for the ranking model here? BatchNorm); review R02 #47, #48.*

#### What to remember

- Backpropagation multiplies one factor per layer, a weight times an activation slope. Ten factors of 0.25 give about one millionth (vanishing), and factors of 10 to 100 give 3.6e16 (exploding).
- Every fix keeps the factors near 1: ReLU, normalization, few layers, residual connections, small initial weights and a lower learning rate. Gradient clipping helps only an exploding gradient.
- Per-layer gradient norms show the problem: early layers trending toward 0 means vanishing, and a jump of several powers of ten means exploding. Compare each layer with the same model's last good run; 0.01 to 0.1 is this ranker's observed range, not a rule.
- Normalization keeps activations in about 0.1 to 10. BatchNorm normalizes each feature across the batch, and LayerNorm each sample across its features. The ranker uses BatchNorm at batch 256, with the training statistics saved for serving.
- The update-to-weight ratio divides the size of one update by the size of the layer's weights. A ratio that falls toward 0 means the layer has stopped learning. Clipping scales a gradient of norm 5 down to the limit, so [3, 4] becomes [0.6, 0.8].
- RMSNorm divides each example by its root mean square, with no mean subtracted and usually no beta. [2, 4, 4, 6] becomes [0.47, 0.94, 0.94, 1.41], where LayerNorm gives [-1.41, 0, 0, 1.41].
- L2 normalization of embeddings is a different operation: it divides a vector by its length, so the dot product becomes cosine similarity.
- In the ranker, the three head gradients meet at the 428 shared numbers, weighted by 2.0, 3.3 and 50.0. Then they split: 300 to the cross path and 128 to the deep path. The 4-layer deep path with BatchNorm and the cross layers' + x_l residuals keep the gradient from vanishing.
