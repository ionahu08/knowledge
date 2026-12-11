# 2 Learning foundations

Every stage of the funnel runs a trained model. This section covers how a network learns, how a contrastive loss trains retrieval, and how one model learns three signals at once.

**How this section fits.** Section 1 fixed the shape: a two-tower model in retrieval, DCNv2 with three heads in ranking, and the three signals they learn from (See 1.3.1, 1.2.1). This section answers one question: how are those models trained?

- Module 2.1: one training update, taken apart, and the parts that keep training stable (See 2.1).
- Module 2.2: InfoNCE, the contrastive loss that trains the two-tower model from clicks alone (See 2.2).
- Module 2.3: how one ranking model learns three signals, and how their losses are weighted (See 2.3).
- Later use: section 4 trains retrieval with InfoNCE (See 4). Section 5 trains the ranker with the loop of 2.1 and the multi-task loss of 2.3 (See 5).
- Why this section comes before the stages: retrieval and ranking share these ideas. 2.2 is used mainly by retrieval, and 2.1 and 2.3 mainly by ranking. So each idea is taught once, before the first page that needs it. The three modules are separate topics, so each can be read just before its page.

## 2.1 Neural network training basics

Both the two-tower model and DCNv2 are neural networks. They are trained separately, each with its own data, loss and schedule, but both use the same kind of training loop. The loop shows the model a batch of logged examples, measures how wrong it is, changes the weights a little, and repeats.

**Used later by:** mostly the ranker: training it (See 5.4), its architecture (See 5.3) and debugging it (See 5.6). Also embedding sizes (See 3.3), overfitting vs concept drift (See 3.4) and advanced topics (See 10).

**The module in six points.** Each point is taught in the topic named after it.

1. **One training step** (See 2.1.1). Compute the loss, then backpropagation computes the gradients, then the update changes the weights: `w = w - lr * gradient`. The loss says how wrong the model is, the gradient says which way to change, and only the update changes a weight.
2. **What a gradient is** (See 2.1.1). It is how much the loss changes when w changes a little. A gradient of -15.8 means a larger w gives a smaller loss, so the update raises w. The gradient points where the loss rises fastest, and the update takes a small step the other way.
3. **Backpropagation, the chain rule** (See 2.1.3). The gradient starts at the output and goes back one layer at a time. At each layer it is multiplied by a weight and an activation slope. A weight's gradient = the gradient at the unit it feeds x the input it multiplied, so an input of 0 means no update.
4. **Vanishing and exploding gradients** (See 2.1.3). Earlier layers get a product of more factors. Factors below 1 make it vanish, and factors above 1 make it explode. Sigmoid's slope is at most 0.25, and 0.25^10 is about one millionth. Fixes: ReLU, normalization, gradient clipping, a lower learning rate.
5. **Dead ReLU** (See 2.1.2). A unit that outputs 0 for every input gets a gradient of 0 forever, so it never updates. The usual cause is too high a learning rate. Fix it with a lower learning rate or LeakyReLU. A higher learning rate does not help, because 0 times anything is 0.
6. **A sigmoid output takes BCE, not MSE** (See 2.1.1). The BCE gradient is p - y, because the log cancels the sigmoid's slope. The MSE gradient keeps that slope, so a confidently wrong prediction barely learns. At p = 0.0067 and y = 1, BCE gives -0.99 and MSE only -0.013.

The other topics cover regularization (See 2.1.4), optimizers (See 2.1.5), and the learning rate and batch size (See 2.1.6).

### 2.1.1 Loss, backpropagation and the update

**The question.** What happens in one training update? It has three steps with three different jobs, and they are easy to mix up.

> EXAMPLE: A model with one weight, w. It predicts a number from one input: prediction = w x input.
>
> | Quantity | Value |
> |---|---|
> | Input | 2 |
> | Target, the correct answer | 6 |
> | Starting weight w | 1 |
> | L2 penalty strength, lambda | 0.1 (the ranking model uses 0.001; 0.1 makes the penalty easy to see) |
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

**The same three steps with binary cross-entropy (BCE).** The ranker's click and watch>30s heads use this loss, because their labels are 0 or 1 (See 5.4). Here `y` is 0 or 1, and `sigmoid(z) = 1 / (1 + e^(-z))` turns any number into a probability between 0 and 1.

| Step | Job | Formula | Changes a weight? |
|---|---|---|---|
| 1. Loss definition | says what "wrong" means | `L(w) = -[y * log(p) + (1 - y) * log(1 - p)] + lambda * w^2`, where `z = w * x` and `p = sigmoid(z)` | no |
| 2. Backpropagation | computes the gradient | `dL/dw = (p - y) * x + 2 * lambda * w`. The chain rule: `dL/dz = p - y`, times `dz/dw = x`. The second term is the penalty's slope | no |
| 3. Gradient descent | updates the weight | `w_new = w - lr * dL/dw` | yes |

- **Only Step 1 changed.** Step 2 runs the same chain rule on a different loss. Step 3 is identical.
- **The gradient has the same shape:** (the gradient at the output) times input. At the output it is `2 * (y_hat - y)` for MSE and `p - y` for BCE.
- **`p - y` is between -1 and 1.** A click (y = 1) predicted at p = 0.1 gives -0.9, so w goes up. A non-click (y = 0) predicted at 0.1 gives 0.1, so w goes down a little. Negatives also produce a gradient (See 2.3.2).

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

Calibration is not a reason: both log loss and MSE on probabilities (the Brier score) are minimized by the true probability (See 7.5).

**The same three steps with cross-entropy (CE), for K classes.** The ranker's engagement head uses this loss: one softmax over 4 classes, none / like / share / rewatch (See 5.2). Here the label y is one-hot: y_k = 1 for the true class and 0 for the others. The one-weight model now has one weight per class, w_k.

| Step | Job | Formula | Changes a weight? |
|---|---|---|---|
| 1. Loss definition | says what "wrong" means | `L = -sum_k y_k * log(p_k) + lambda * sum_k w_k^2`, where `z_k = w_k * x` and `p_k = exp(z_k) / sum_j exp(z_j)` (softmax). With a one-hot y, the first term is just `-log(p_c)` for the true class c | no |
| 2. Backpropagation | computes the gradient, one per class | `dL/dw_k = (p_k - y_k) * x + 2 * lambda * w_k`. The chain rule: `dL/dz_k = p_k - y_k`, times `dz_k/dw_k = x` | no |
| 3. Gradient descent | updates every class's weight | `w_k_new = w_k - lr * dL/dw_k`, for every k | yes |

- **Only Step 1 changed again.** The gradient keeps the same shape: (the gradient at the output) times input, now one per class: `p_k - y_k`.
- **Every class gets a gradient.** The true class gets `p_c - 1`, which is negative, so its score goes up. Every other class gets `p_k`, which is positive, so its score goes down, more for the classes the model wrongly favoured.
- **BCE is the 2-class case.** With classes "click" and "no click", the sum has two terms, `-[y log p + (1 - y) log(1 - p)]`, which is BCE.
- **InfoNCE is this loss too.** The classes are the candidate videos in the batch, and the scores are divided by a temperature, so the gradient becomes `(p - y) / tau` (See 2.2.2).

<figure class="viz" id="viz-2-1-1-steps">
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
- **In a real model** the loss is the average over the batch, so the gradient is the mean gradient over the batch (See 2.1.6).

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

<figure class="viz" id="viz-2-1-1-lr">
<div class="ctl"><label for="s211">Learning rate</label><input type="range" id="s211" min="0" max="9" step="1" value="1"><output id="o211"></output></div>
<svg viewBox="0 0 700 330" role="img" aria-label="Ten updates of the one-weight example at the chosen learning rate: the path of the weight on the loss curve, and the weight after each update"></svg>
<figcaption>Left: the loss for each value of w, with the path of 10 updates from w = 1. Right: the weight after each update, with the best weight 2.93 dashed. Move the slider through slow, smooth, overshooting and diverging.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-1-1-lr'),svg=f.querySelector('svg'),r=f.querySelector('#s211'),o=f.querySelector('#o211');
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

- **In a real model**, a rate too high shows as a loss curve that bounces up and down, and past a limit the loss becomes Inf or NaN (not a number). A rate too low shows as a smooth but slow decrease. Under InfoNCE that curve can also mean the temperature is too high (See 2.2.7).

> WEAK: L1 and L2 are terms in the loss (Step 1), not part of backpropagation (Step 2) or of the update (Step 3). Test: remove the L2 term. Step 1 gives 16 instead of 16.1, Step 2 gives -16 instead of -15.8, and Step 3 is unchanged.

**Same pattern elsewhere.** The retrieval model's Step 1 is the InfoNCE loss (See 2.2.2). The ranker's Step 1 is a weighted sum of three task losses plus an L2 term (See 5.4.4). So a new training objective means a new Step 1, and a new optimizer means a new Step 3 (See 2.1.5).

#### Check yourself

1. In the one-weight model, which step produces 16.1, which produces -15.8, and which produces 1.158?
2. A team adds L1 regularization, and a teammate says "backprop now uses L1". Which step changes?

<details><summary>Answers</summary>

1. Step 1, the loss: 16 + 0.1 = 16.1. Step 2, backpropagation: -8 x 2 = -16, plus 0.2 from the penalty, gives -15.8. Step 3, the update: 1 - 0.01 x (-15.8) = 1.158.
2. Only Step 1: the loss gains lambda x sum(|w|). Backpropagation runs the same way, and its gradient now includes the new term's slope. The update rule is unchanged.

</details>

*Source: core 1.2 (Layering the Concepts; L1/L2 Regularization; Learning Rate Scheduling; Changing the Batch Size: Check); core 1.3 (Temperature vs Learning Rate); qa Q17; review R02 #32, #33, #34, #39, #41.*

### 2.1.2 Activation functions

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
- **In the ranker**, one ReLU unit responds to one combination of inputs, for example ReLU(0.3 x user_age + 0.8 x video_sports + ...). It outputs a positive number only when that sum is positive, as for sports content and older users (See 5.3.6).

**What a unit is.** A unit is a neuron: one output number of a layer. A hidden layer with 256 units outputs 256 numbers for each input, one number per unit. Each unit does two steps:

1. **Weighted sum.** It multiplies the layer's inputs by its own weights, adds them up, and adds a bias. The result is one number.
2. **Activation.** It passes that number through the activation, here ReLU: a negative number becomes 0, and a positive number stays as it is.

**The functions, and where each goes**

| Function | Formula | Where | Key fact |
|---|---|---|---|
| ReLU | `max(0, x)` | hidden layers (the default) | fast (one comparison) and sparse (many units output exactly 0). Slope 1 for x > 0, 0 for x < 0 |
| LeakyReLU | `max(0.01*x, x)` | hidden layers, when units die | slope 0.01 for x < 0 instead of 0. Slightly slower, so ReLU stays the default (See 5.3.6) |
| GELU | `x * Phi(x)`, about `x * sigmoid(1.702 * x)`; Phi is the standard normal CDF | hidden layers of Transformers | a smooth ReLU: near x for large x, near 0 for very negative x, slightly negative just below 0 (lowest about -0.17). About 2x slower than ReLU, so this ranker keeps ReLU (See 5.3.6) |
| Sigmoid | `1 / (1 + e^(-x))` | after the output layer, for a binary output such as click | output between 0 and 1. Slope at most 0.25 (at x = 0), and only about 0.007 at x = 5 or -5, so little gradient passes back (See 2.1.3) |
| Softmax | `e^(x_i) / sum_j e^(x_j)` | after the output layer, for a multi-class output | turns several scores into shares that sum to 1 |

The slope matters, because backpropagation multiplies the gradient by it at every unit (See 2.1.3).

<figure class="viz" id="viz-2-1-2-act">
<div class="ctl"><button type="button" id="b212r">ReLU</button><button type="button" id="b212l">LeakyReLU</button><button type="button" id="b212g">GELU</button><button type="button" id="b212s">sigmoid</button><label for="s212">x</label><input type="range" id="s212" min="0" max="13" step="1" value="4"><output id="o212"></output></div>
<svg viewBox="0 0 700 285" role="img" aria-label="The chosen activation function (ReLU, LeakyReLU, GELU or sigmoid) and its slope, with the value and the slope at the chosen input x"></svg>
<figcaption>Solid: the function. Dashed: its slope, the factor that backpropagation multiplies by at this unit. The sigmoid slope peaks at 0.25 at x = 0. The LeakyReLU slope of 0.01 for x below 0 is too small to see, so read it on the right. GELU is smooth: it dips slightly below 0 just left of 0 (lowest about -0.17), and has no sharp corner at 0.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-1-2-act'),svg=f.querySelector('svg'),r=f.querySelector('#s212'),o=f.querySelector('#o212');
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

- **Detect:** count the units that output 0 on every example in a batch. A healthy run has under 5% dead units (See 5.4.5).
- **Fix:**
  - **Do not raise the learning rate.** The gradient is 0, and lr x 0 = 0 for any lr. A high learning rate is also the usual cause.
  - **Prevent it** with a lower learning rate or a better initialization.
  - **L2 regularization** still shrinks a dead unit's weights, because its gradient does not depend on the input.
  - **LeakyReLU** keeps a slope of 0.01 for negative inputs, so a small gradient still passes and the unit can recover.

> WEAK: Outputting 0 on some examples is normal; dead means 0 on every example. A higher learning rate does not revive a dead unit (See 5.6.1).

**The output layer has no activation.** It is a Dense layer only: each output is a weighted sum of all inputs plus a bias. Its outputs are raw scores, called logits, and they can be negative. Sigmoid or softmax then turns them into probabilities. ReLU on the output layer would turn every negative logit into 0:

| Video | Logit | sigmoid(logit) | ReLU first, then sigmoid |
|---|---|---|---|
| A | -3 | 0.047 | 0.5 |
| B | -1 | 0.269 | 0.5 |
| C | 2 | 0.881 | 0.881 |

- **ReLU erases the difference.** A and B both get 0.5, though B is almost 6 times as likely to be clicked as A. And no video can go below 0.5.
- **In training**, the loss function applies sigmoid or softmax to the logits itself, because that is more stable numerically (See 5.4.2).

- **Softmax does the same for several logits.** The engagement head's logits 2.0, 0.9, 0.6 and -0.5 (none, like, share, rewatch) become shares 0.60, 0.20, 0.15 and 0.05, which sum to 1 (See 5.5.1).

#### Check yourself

1. Two layers compute h = 2 x input and output = 3 x h. Why do they equal one layer? With ReLU after layer 1, what are the outputs for input -1 and input 2?
2. A unit outputs 0 on 40% of the examples in a batch. Is it dead, and would a higher learning rate help a dead unit?

<details><summary>Answers</summary>

1. They compute 3 x (2 x input) = 6 x input, which one layer with weight 6 also does. With ReLU, input -1 gives h = -2 -> 0, so the output is 0. Input 2 gives h = 4, so the output is 12.
2. Not dead: it is active on 60% of the examples, and those update it. It would be dead only if its input were negative on every example. A higher learning rate can't help a dead unit, because lr x 0 = 0.

</details>

*Source: core 1.2 (Activation Functions; Output Layer Rule); core 4.5 (Task Heads; Scoring at Serving Time); core 4.6 (Activation Functions: ReLU Choice; How Implicit Interactions Emerge; Strategic Sparsity vs Dead Neurons); core 4.7 (Forward Pass; Loss Computation; dead-unit check); qa Q10, Q11; review R02 #40.*

### 2.1.3 Vanishing and exploding gradients, and normalization

**The question.** Why does the gradient in a deep network shrink to almost 0, or grow to a huge value? And how does normalization stop it?

The logic in one line: the gradient is multiplied back one layer at a time, so earlier layers get a product of more factors. Factors below 1 make it vanish and factors above 1 make it explode, so every fix keeps the factors near 1.

**Step 1. How the gradient gets back.** There are two kinds of gradient:

- **The gradient at a unit:** how much the loss changes when that unit's weighted sum z changes a little (dL/dz).
- **The gradient of a weight:** how much the loss changes when that weight changes a little (dL/dw). The update uses this one.

Three rules connect them:

1. **Start:** the gradient at the output unit is p - y, for BCE (See 2.1.1).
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
> If A's z were negative, A's slope would be 0. Then the gradient at A and the gradient of w1 would both be 0, so w1 would not update (See 2.1.2).

The same rules run on a real network. The figure uses an example network, not the ranker: 300 inputs -> 1,024 -> 512 -> 256 ReLU units -> 1 sigmoid output.

- **Each weight gets its own gradient:** 964,609 numbers here, one per parameter, in the same shape as the weights.
- **The gradient at a unit is shared** by every weight that feeds that unit. Two such weights still get different gradients, because their inputs differ.

<figure class="viz" id="viz-2-1-3-net">
<div class="ctl"><button type="button" data-k="0">All layers</button><button type="button" data-k="4">W4</button><button type="button" data-k="3">W3</button><button type="button" data-k="2">W2</button><button type="button" data-k="1">W1</button></div>
<svg viewBox="0 0 700 500" role="img" aria-label="An example network with layers of 300, 1,024, 512, 256 and 1 units. Activations flow forward, the gradient flows backward, and each weight block gets its own gradient"></svg>
<figcaption>An example network, not the ranker: 300 inputs, three ReLU hidden layers of 1,024, 512 and 256 units, and one sigmoid output. W1 to W4 are the weight blocks between layers, each with its bias. One loss and one backward pass give one gradient number for each of the 964,609 parameters. The formulas use a batch of B rows; with the loss averaged over the batch, each gradient is also divided by B.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-1-3-net'),svg=f.querySelector('svg');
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

<figure class="viz" id="viz-2-1-3-chain">
<div class="ctl"><label for="f213">Factor per layer</label><input type="range" id="f213" min="0" max="8" step="1" value="2"><output id="of213"></output><label for="l213">Layers</label><input type="range" id="l213" min="1" max="20" step="1" value="10"><output id="ol213"></output></div>
<svg viewBox="0 0 700 300" role="img" aria-label="Gradient size after passing back through each layer, on a logarithmic scale where each grid line is 1,000 times the one below"></svg>
<figcaption>Each dot is the gradient after passing back through one more layer, starting from 1 at the output. The vertical scale is logarithmic: each grid line is 1,000 times the one below it. The dashed line marks 1, the size at the output.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-1-3-chain'),svg=f.querySelector('svg'),rf=f.querySelector('#f213'),rl=f.querySelector('#l213'),of=f.querySelector('#of213'),ol=f.querySelector('#ol213');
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

Healthy per-layer gradient norms are about 0.01 to 0.1 (See 5.4.5).

**Step 5. How to fix it: keep each factor near 1.** Each fix controls one part of the product.

| Fix | What it controls | How |
|---|---|---|
| ReLU in hidden layers | the activation's slope | slope 1 for positive inputs, instead of sigmoid's 0.25 at most (See 2.1.2) |
| Normalization (BatchNorm, LayerNorm) | the size of each layer's values | rescales them to mean 0 and standard deviation 1 at every layer (below) |
| Few layers | the number of factors | the ranker's deep path has 4 layers (See 5.3.6) |
| Residual connection | a path that skips the product | the cross network's `+ x_l` term (See 5.3.3) |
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

<figure class="viz" id="viz-2-1-3-norm">
<div class="ctl"><button type="button" id="b213b">BatchNorm: each column</button><button type="button" id="b213l">LayerNorm: each row</button></div>
<svg viewBox="0 0 700 272" role="img" aria-label="Three users with age and watch hours, normalized by BatchNorm down each column or by LayerNorm across each row"></svg>
<figcaption>The same three users, normalized two ways. The coloured outlines mark the groups of numbers that are averaged together. BatchNorm keeps the users apart. LayerNorm turns every user into [+1, -1].</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-1-3-norm'),svg=f.querySelector('svg'),bb=f.querySelector('#b213b'),bl=f.querySelector('#b213l');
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

**The ranker uses BatchNorm.** It trains at batch 256, inside the range of 100 to 1,000 where batch statistics are reliable. LayerNorm solves a problem the ranker doesn't have: working at any batch size (See 5.3.8).

**BatchNorm's trap: train/test mismatch.** At serving, a batch can be one example, and the mean of one number is that number. So training keeps a running average of the batch statistics, and serving uses the saved values. The ranker's ~100 candidates per request are one user's shortlist, not a random sample, so normalizing over them would shift every score (See 5.3.8).

**A different normalization: L2 on embeddings.** This one is not a fix for gradients; it only shares the name. It divides a vector by its length: `x / ||x||_2`, where `||x||_2 = sqrt(sum(x^2))`. [3, 4] has length 5, so it becomes [0.6, 0.8], with length 1. Then only direction carries information, and the dot product of two length-1 vectors equals their cosine similarity: [0.6, 0.8] and [0.8, 0.6] give 0.48 + 0.48 = 0.96. Retrieval L2-normalizes the two-tower embeddings for four reasons (See 4.5.1):

- the dot product becomes cosine similarity
- values stay bounded, so training stays stable
- the FAISS index is efficient on normalized vectors
- only direction carries meaning, so the embeddings are easier to analyse

**Same pattern elsewhere.** The watch-history encoder of section 10 is a Transformer, so it uses LayerNorm (See 10.1).

#### Check yourself

1. Why does the first layer of a 10-layer sigmoid network barely learn? Use 0.25 as every layer's factor.
2. A translation model trains on batches of 8 sentences and translates one sentence at a time in production. BatchNorm or LayerNorm?

<details><summary>Answers</summary>

1. Backpropagation multiplies one factor per layer: 0.25^10 = 0.00000095, about one millionth. So layer 1's weights barely change. At inputs near 5 or -5 the slope is about 0.007, so the product is far smaller still.
2. LayerNorm. It normalizes each sentence across its own features, so one sentence works as well as a batch. BatchNorm's statistics are noisy at batch 8, and for one sentence the batch mean is the sentence itself.

</details>

*Source: core 1.2 (Normalization: Why Gradients Vanish or Explode; The Normalization Layers; L2 Normalization); core 4.6 (Gradient Flow; BatchNorm or LayerNorm for ranking); core 4.7 (Backward Pass: Where Gradients Vanish/Explode); qa Q12, Q13, Q14; review R02 #3, R01 #14; review R02 #42, #43.*

### 2.1.4 Regularization and overfitting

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

<figure class="viz" id="viz-2-1-4-curve">
<svg viewBox="0 0 700 285" role="img" aria-label="Training and validation loss over five epochs: training loss decreases throughout, validation loss is lowest at epoch 3 and then rises"></svg>
<figcaption>Blue: training loss. Magenta: validation loss. Validation loss is lowest at epoch 3, so early stopping keeps that checkpoint. In the shaded epochs the model memorizes.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-1-4-curve'),svg=f.querySelector('svg');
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
| L2 | a term in the loss (Step 1, See 2.1.1) | keeps the weights small and smooth. The ranker uses lambda = 0.001 |
| Dropout | the forward pass, in training only | forces redundant representations. Ranking models typically use p = 0.3 |
| Early stopping | a decision outside the loss | saves the checkpoint with the best validation loss and stops when it plateaus. Here it keeps epoch 3 |

Because they act in different places, they stack and are used together (See 5.4.8).

**Dropout.** In training, it sets a random fraction p of a layer's units to 0 at each step, a different set each time. So no unit can rely on a particular other unit. At test time every unit is used, unchanged. With p = 0.3, about 307 of 1,024 units are set to 0 in training, and the rest are divided by 0.7.

**Why divide by 0.7.** Take 4 units that each output 1.0, with p = 0.5:

| | Training, plain dropout | Training, inverted dropout | Test |
|---|---|---|---|
| Units kept | 2 of 4 | 2 of 4 | 4 of 4 |
| Each kept unit outputs | 1.0 | 1.0 / (1 - 0.5) = 2.0 | 1.0 |
| Sum passed to the next layer | 2.0 | 4.0 | 4.0 |

- **Plain dropout has a mismatch.** The next layer trains on sums near 2.0, but at test time it gets 4.0, twice as much. The fix would be to multiply test activations by (1 - p) = 0.5.
- **Inverted dropout fixes it in training instead**: divide each kept unit by (1 - p). Then the test code needs no correction, so a deployment can't forget it. Use inverted dropout. PyTorch and TensorFlow do this by default, and `model.eval()` turns dropout off.

<figure class="viz" id="viz-2-1-4-dropout">
<div class="ctl"><button type="button" id="b214p">Plain dropout</button><button type="button" id="b214i">Inverted dropout</button><button type="button" id="b214t">Test time</button><button type="button" id="b214n">New training step</button></div>
<svg viewBox="0 0 700 226" role="img" aria-label="Ten units that each output 1.0, with dropout p = 0.5: the units kept on this step, the sum the next layer receives, and the average over the steps drawn so far"></svg>
<figcaption>Ten units, each with output 1.0, and p = 0.5. Press "New training step" several times. With plain dropout the average sum approaches 5.0, while test time sends 10.0. With inverted dropout the training average approaches 10.0 as well.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-1-4-dropout'),svg=f.querySelector('svg');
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

> PITFALL: Adding regularization every time validation loss rises. The same curves can come from concept drift: the model learned its training period, then users changed. Regularization doesn't fix drift; retraining on recent data does. To tell them apart, also score a held-out slice from the training period. An overfit model is bad there too; a drifted model is not (See 3.4.3).

#### Check yourself

1. In the five epochs above, which checkpoint do you keep, and why epoch 3 and not epoch 4?
2. A fraud model trained on January has training loss 0.20, held-out January loss 0.21, and February loss 0.40. A colleague proposes doubling L2. What do you answer?

<details><summary>Answers</summary>

1. Epoch 3: its validation loss, 0.47, is the lowest, and it is where validation stops improving while training keeps improving. Epoch 4's rise to 0.51 only confirms that training already went too far.
2. It looks like drift, not overfitting: held-out January (0.21) is close to training (0.20), so the model learned January. More L2 only fits January less closely, and the training data still has nothing from February. Retrain on recent data, more often (See 3.4.3).

</details>

*Source: core 1.2 (Regularization: Dropout; L1/L2 Regularization; Detecting Overfitting; Early Stopping; How They Combine); core 4.6 (Production Regularization); core 2.5 (Concept Drift); qa Q15, Q16; review R01 #16.*

### 2.1.5 Optimizers

**The question.** Backpropagation gives every weight a gradient. How does each optimizer turn that gradient into an actual step?

An optimizer is the rule of Step 3 (See 2.1.1). The figure feeds the same gradients to three optimizers so their steps can be compared.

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

<figure class="viz" id="viz-2-1-5-steps">
<div class="ctl"><button type="button" id="b215a">Same direction, gradient 1</button><button type="button" id="b215b">Same direction, gradient 0.1</button><button type="button" id="b215c">Direction flips, gradient 1</button></div>
<svg viewBox="0 0 700 340" role="img" aria-label="The step that each optimizer takes at each of 8 steps for the chosen gradient pattern, in units of the learning rate"></svg>
<figcaption>Each bar is one step, in units of the learning rate lr. Bars above the line move the weight one way, and bars below move it back. All three rows use the same vertical scale.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-1-5-steps'),svg=f.querySelector('svg');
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

- **Why this suits a recommender.** A popular video's embedding row gets a gradient in almost every batch; a rare video's row only now and then. One learning rate can't suit both. Adam scales each row's step by its own gradients, so both keep learning (See 5.4.6).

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

- **The ranker uses Adam, in its AdamW form**: Adam with weight decay applied outside the division by sqrt(v_hat) (See 5.4.6). Adam works with little tuning and converges fast.
- **Its cost is memory.** Two extra numbers per weight: for a 128 GB embedding table, about 256 GB.

#### Check yourself

1. Walk through Adam's first step for a weight with gradient 0.5: m, v, the uncorrected step and the corrected step.
2. A common word's embedding gets gradient 10 at every step, a rare word's gets 0.01. Compare their steps under SGD at one learning rate, and under Adam.

<details><summary>Answers</summary>

1. m = 0.1 x 0.5 = 0.05, v = 0.001 x 0.25 = 0.00025. Uncorrected: 0.05 / 0.0158 = 3.16 lr. Corrected: m_hat = 0.5, v_hat = 0.25, sqrt 0.5, so 0.5 / 0.5 = 1.00 lr. The 3.16 doesn't depend on the gradient's size.
2. SGD: 10 lr and 0.01 lr, 1,000 times apart. Adam: m_hat / sqrt(v_hat) is 1 for both, so both step about 1 lr.

</details>

*Source: core 1.2 (Optimization Algorithms: Simple Gradient Descent; SGD with Momentum; Adam; Note on epsilon placement); core 4.7 (Optimization: Gradient Descent Variants; AdamW vs SGD with momentum); qa Q18; review R01 #12.*

### 2.1.6 Learning rate schedule and batch size

**The question.** Should the learning rate stay the same for the whole run? And when the batch size changes, how should the learning rate change?

**A fixed rate fails at one end of training** (See 2.1.1). A small rate is stable but slow. A large rate helps early, when the weights are far from good, but overshoots late. So the rate should start high and end low. A rule that changes it during training is a **schedule**.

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

**Warmup** adds a ramp before the decay: the rate rises linearly from 0 to lr_max over the first epochs. Early gradients are large and inconsistent, so a full-size rate on the first steps is unstable. In the ranker, the ramp covers epochs 0 to 10, the decay runs to epoch 100, and the rate then stays at lr_min (See 5.4.7).

<figure class="viz" id="viz-2-1-6-schedule">
<div class="ctl"><button type="button" id="b216c">Cosine only</button><button type="button" id="b216w">Warmup, then cosine</button><label for="e216">Epoch</label><input type="range" id="e216" min="0" max="120" step="1" value="50"><output id="o216"></output></div>
<svg viewBox="0 0 700 290" role="img" aria-label="Learning rate against epoch for the chosen schedule, with the computation at the chosen epoch"></svg>
<figcaption>Learning rate against epoch, with lr_max = 0.001 and lr_min = 0.00001. With warmup, the rate ramps up over epochs 0 to 10, and the cosine decay runs from epoch 10 to 100. After epoch 100 the rate stays at lr_min, which is too small to see at this scale.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-1-6-schedule'),svg=f.querySelector('svg'),r=f.querySelector('#e216'),o=f.querySelector('#o216'),bc=f.querySelector('#b216c'),bw=f.querySelector('#b216w');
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

**Changing the batch size.** The update uses the mean gradient over the batch (See 2.1.1).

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
| Adam or AdamW | lr x sqrt(k), or less | Adam already divides each step by the weight's recent gradient size (See 2.1.5) |

- **Treat either rule as a starting point, then measure.** They differ by sqrt(k), 2.8 at k = 8. Example: the ranker trains at batch 256 with AdamW at lr 0.001. Batch 1024 is k = 4, so the square-root rule gives 0.001 x sqrt(4) = 0.002. Keep the warmup.
- **Warmup is required once the rate is scaled up.** A scaled-up rate multiplies the large early gradients, so without warmup the loss spikes or becomes NaN in the first few hundred steps.

<figure class="viz" id="viz-2-1-6-batch">
<div class="ctl"><label for="s216b">Batch size</label><input type="range" id="s216b" min="0" max="8" step="1" value="5"><output id="o216b"></output></div>
<svg viewBox="0 0 700 314" role="img" aria-label="Learning-rate multiplier against batch size for linear scaling and square-root scaling, relative to batch 256, on scales that double at each grid line"></svg>
<figcaption>Both axes double at each grid line. Orange: linear scaling for SGD with momentum. Blue: square-root scaling for Adam. Both rules give x 1 at the base batch of 256, where the ranker uses lr 0.001.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-1-6-batch'),svg=f.querySelector('svg'),r=f.querySelector('#s216b'),o=f.querySelector('#o216b');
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

**The InfoNCE exception.** Both rules assume a bigger batch measures the same loss with less noise. That holds for the ranker. It does not hold for InfoNCE, which uses the other examples in the batch as negatives: a bigger batch adds negatives, so the loss itself changes and gets harder. Re-tune the learning rate and the temperature together, and measure. Retrieval's batch band of 128-256 is set by GPU memory, false negatives, and the cost of each gain (See 2.2.3).

**What goes wrong.** A model **underfits** when it hasn't learned the training patterns yet, so both training and validation losses stay high.

| Mistake | Result |
|---|---|
| Raise the batch and leave the learning rate | the model underfits in the same epoch budget. This explains most of the old finding that "large batches generalize worse" |
| Linear scaling past the critical batch size | linear scaling stops working past a problem-dependent batch size, about 8k for ImageNet. Past it, LARS or LAMB is used |

> FIXED: Earlier notes said a bigger batch takes "fewer, larger steps". The steps are fewer but the same length, so the rate must rise with the batch.

**Same pattern elsewhere.** SimCLR, a contrastive image model, trained at batch 4096-8192 and needed LARS and warmup at that size (See 2.2.3). In every domain, a change of batch size is also a change of learning rate.

#### Check yourself

1. The batch goes from 32 to 256 at a fixed learning rate, over 10 million rows. What happens to the number of steps, their length, and the total distance? What should the rate become under each rule?
2. A team moves the two-tower model from batch 256 to 1024 and doubles the learning rate by the square-root rule. What is wrong?

<details><summary>Answers</summary>

1. Steps fall from 312,500 to 39,062, 8 times fewer, and keep about the same length, so the epoch moves the weights about 8 times less. SGD with momentum: rate x 8. Adam: x sqrt(8) = 2.83, or less. Add warmup in both.
2. The rule assumes the same loss with less noise. InfoNCE uses the batch as negatives, so batch 1024 gives each row 1,023 negatives instead of 255: the loss changed and got harder. Re-tune the rate and temperature together, and measure recall (See 2.2.3).

</details>

*Source: core 1.2 (Learning Rate Scheduling: Cosine Annealing; Changing the Batch Size: Adjust the Learning Rate); core 1.3 (Batch Size for InfoNCE: What Actually Limits It; Temperature vs Learning Rate); core 4.7 (Learning Rate Scheduling); qa Q19, Q20; review R02 #1, #4.*

#### What to remember

- One update has three steps: Step 1 defines the loss (L1 and L2 belong here), Step 2 backpropagation computes the gradient, Step 3 the optimizer changes the weights.
- Stacked linear layers equal one layer, so hidden layers use ReLU. The output layer is Dense only and outputs logits; sigmoid gives a binary probability, softmax gives shares.
- Backpropagation multiplies one factor per layer: ten factors of 0.25 give about one millionth (vanishing), 10 to 100 give 3.6e16 (exploding). Normalization keeps activations in about 0.1 to 10; the ranker uses BatchNorm at batch 256, with training statistics saved for serving.
- Overfitting: training loss keeps decreasing while validation loss stops, then rises. Keep the best checkpoint. L2 (lambda 0.001), inverted dropout (p = 0.3) and early stopping act in different places, so they stack.
- Momentum adds up agreeing gradients, up to 10 times, and cancels flipping ones. Adam gives every weight its own step size, and bias correction prevents a first step 3.16 times too large. The ranker uses AdamW with cosine annealing and warmup.
- A bigger batch gives fewer steps of the same length, so raise the rate by k (SGD with momentum) or sqrt(k) or less (Adam), with warmup. InfoNCE is the exception, because a bigger batch changes its loss.
