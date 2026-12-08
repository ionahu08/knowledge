# 2 Learning foundations

Every stage of the funnel runs a trained model. This section covers how a network learns, how a contrastive loss trains retrieval, and how one model learns three signals at once.

**How this section fits.** Section 1 fixed the shape of the system. Retrieval cuts 3 billion videos to 100 with a two-tower model. Ranking scores those 100 with DCNv2, a model with three output heads. Re-ranking selects the 10 videos that are served (See 1.3.1). Section 1 also named the three signals that the models learn from: clicks, watch time and engagement (See 1.2.1). This section answers one question: how are those models trained? Module 2.1 takes one training update apart. It covers the loss, backpropagation and the update, and the parts that keep training stable (See 2.1). Module 2.2 explains InfoNCE, the contrastive loss that trains the two-tower model from clicks alone (See 2.2). Module 2.3 explains how one ranking model learns the three signals at once, and how their losses are weighted (See 2.3). Later sections use all three modules. Section 4 trains the retrieval model with InfoNCE (See 4). Section 5 trains the ranker with the training loop of 2.1 and the multi-task loss of 2.3 (See 5).

## 2.1 Neural network training basics

Section 1 put a trained model in two of the three stages: a two-tower model in retrieval and DCNv2 in ranking. Both are neural networks, and the same training loop trains both. The loop shows the model a batch of logged examples. It measures how wrong the predictions are, and it changes the weights a little. Then it repeats with the next batch. This module takes that loop apart, one part per topic. Topic 2.1.1 separates the three steps of one update. Topic 2.1.2 covers what each layer computes. Topic 2.1.3 explains why gradients vanish or explode in a deep network, and how normalization prevents it. Topic 2.1.4 shows how to detect and prevent memorizing. Topics 2.1.5 and 2.1.6 cover how the optimizer takes a step, and how long that step should be. Module 2.2 and the ranker's training in section 5 reuse every part (See 2.2 and 5.4).

### 2.1.1 Loss, backpropagation and the update

**The question.** What happens in one training update? It has three steps, and each step has a different job. This topic separates them, because they are easy to mix up.

> EXAMPLE: A model with one weight, w. It predicts a number from one input: prediction = w x input.
>
> | Quantity | Value |
> |---|---|
> | Input | 2 |
> | Target, the correct answer | 6 |
> | Starting weight w | 1 |
> | L2 penalty strength, lambda | 0.1 (the ranking model uses 0.001; 0.1 makes the penalty easy to see) |
> | Learning rate, lr | 0.01 |

First the model runs a forward pass: it computes its prediction from the input. Here the prediction is 1 x 2 = 2. The target is 6, so the prediction is 4 too low. One update then runs three steps.

1. **Step 1, the loss definition, says what "wrong" means.** Here the loss is the squared error plus an L2 penalty: `Total_Loss = (2*w - 6)^2 + 0.1 * w^2`. The squared error is (2 - 6)^2 = 16. With many examples, the loss is the average of the squared errors. That average is called MSE, the mean squared error. The penalty is 0.1 x 1^2 = 0.1. So the total loss is 16.1. This step defines a number. It changes no weight.
2. **Step 2, backpropagation, computes the gradient.** The gradient, written dTotal_Loss/dw, is how much the loss changes per small increase in w. Backpropagation computes it with the chain rule. The loss depends on w only through the prediction, so the chain rule multiplies two local slopes. The loss changes by 2 x (2 - 6) = -8 per unit of prediction. The prediction changes by 2, the input, per unit of w. So the squared error contributes -8 x 2 = -16. The penalty contributes 2 x 0.1 x 1 = 0.2. The gradient is -16 + 0.2 = -15.8. It is negative, so a larger w would give a smaller loss. This step also changes no weight.
3. **Step 3, gradient descent, updates the weight.** The update rule is `w = w - lr * gradient`. So w becomes 1 - 0.01 x (-15.8) = 1.158. The new prediction is 2.316, closer to the target. The total loss decreases from 16.1 to 13.71.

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

The training loop then repeats the three steps on the next batch, from w = 1.158. Each repetition moves w closer to its best value. Without the penalty, the best weight would be 3, because 3 x 2 = 6. The penalty pulls it toward 0, so the best weight is 2.93. So Step 1 decides which weight is best. Steps 2 and 3 only move toward it.

A real model has millions of weights instead of one. The forward pass, the three steps and the loop stay the same. The gradient then holds one number per weight. The loss is the average over the examples in the batch, so the gradient is the mean gradient over the batch (See 2.1.6).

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

Four behaviours appear as the learning rate grows.

- At 0.01 every update moves toward 2.93, but the steps are small. After 10 updates w is 2.11. Progress is slow.
- From 0.06 to 0.12, w gets within 0.01 of 2.93 in 10 updates, with no overshoot.
- From 0.16 to 0.23, every update overshoots: w jumps past 2.93 and back. At 0.16 and 0.2 the jumps shrink, and w settles. At 0.23 w is still jumping after 10 updates.
- At 0.26 every jump ends further from 2.93. After 10 updates w is -3.73, and the loss is 182.6.

**The rule.** One training update has three steps with three jobs. The loss definition says what to minimize. Backpropagation computes the gradient of that loss for every weight, with the chain rule. The optimizer uses the gradient to change the weights. Gradient descent is the simplest optimizer, and 2.1.5 covers the others. Each step can change while the others stay the same. Adding an L2 penalty changes only Step 1, and backpropagation then differentiates the new loss. Switching from gradient descent to Adam changes only Step 3 (See 2.1.5).

**What goes wrong.** A wrong learning rate breaks Step 3, even when the loss and the gradient are right. A rate that is too low makes training slow: at 0.01, 10 updates cover only about 57% of the distance to 2.93. A rate that is too high overshoots. Past a limit, every update makes the loss larger, until the numbers become Inf or NaN (not a number). In a real model, an overshooting rate shows as a loss curve that bounces up and down. A rate that is too low shows as a smooth but slow decrease (See 2.2.7).

> WEAK: These three are easy to confuse: L1 or L2 regularization, backpropagation, and gradient descent. They belong to three different steps. L1 and L2 are terms added to the loss, so they belong to Step 1. Backpropagation computes the gradient of whatever loss Step 1 defines. That is Step 2. Gradient descent uses the gradient to change the weights. That is Step 3. The test: remove the L2 term from the example and see what changes. Step 1 now gives 16 instead of 16.1. Step 2 runs the same way and gives -16 instead of -15.8. Step 3 applies the same rule to the new gradient.

> KEY: One update is three steps. Step 1 defines the loss. Step 2, backpropagation, computes its gradient with the chain rule. Step 3, the optimizer, changes the weights, for example by lr x gradient. The learning rate sets how far Step 3 moves: too low is slow, and too high overshoots.

**Same pattern elsewhere.** Every neural model in these notes uses the same three steps. The retrieval model's Step 1 is the InfoNCE loss (See 2.2.2). The ranker's Step 1 is a weighted sum of three task losses plus an L2 term (See 5.4.4). Backpropagation and the update are the same machinery in both. So a new training objective means a new Step 1, and Steps 2 and 3 stay as they are.

#### Check yourself

1. Use the one-weight model: w = 1, input 2, target 6, lambda = 0.1 and lr = 0.01. Walk through the three steps. Which step produces 16.1, which produces -15.8, and which produces 1.158?
2. A search team adds L1 regularization to its ranking model. A teammate says "backprop now uses L1". Which of the three steps changes, and what do the other two steps do differently?
3. In the figure, the learning rate 0.26 sends the weight further from 2.93 at every update. What would you see in a real training run with a rate that is too high, and which step would you change?

<details><summary>Answers</summary>

1. Step 1, the loss definition, produces 16.1: the squared error (2 - 6)^2 = 16 plus the penalty 0.1 x 1^2 = 0.1. Step 2, backpropagation, produces -15.8. The chain rule multiplies -8, the slope of the loss per unit of prediction, by 2, the slope of the prediction per unit of w. That gives -16, and the penalty adds 0.2. Step 3, the update, produces 1.158: 1 - 0.01 x (-15.8).
2. Only Step 1 changes: the loss gains the term lambda x sum(|w|). Backpropagation runs the same way, and the gradient it returns now includes the slope of the new term. The update rule is unchanged. So "backprop uses L1" mixes Step 1 with Step 2.
3. A loss curve that bounces up and down instead of decreasing, and in the worst case a loss of Inf or NaN. The fix is in Step 3: lower the learning rate. The loss definition and backpropagation are not the cause.

</details>

*Source: core 1.2 (Layering the Concepts; L1/L2 Regularization; Learning Rate Scheduling; Changing the Batch Size: Check); core 1.3 (Temperature vs Learning Rate); qa Q17.*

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

Without an activation, the two layers compute output = 6 x input. One layer with weight 6 computes exactly the same thing. More linear layers only multiply more weights together, so the result stays a straight line. A linear layer can only scale its inputs and add a constant. So any stack of linear layers equals one linear layer, and it cannot learn a relationship that bends.

ReLU changes that. `ReLU(x) = max(0, x)` keeps a positive number and replaces a negative number by 0. With ReLU after layer 1, the output is 0 for every negative input, and 6 x input for every positive input. So the output bends at 0. A network with many ReLU units can bend in many places, so it can fit relationships that are not straight lines. This is the job of an activation function: it makes the network non-linear.

In the ranker, one ReLU unit responds to one combination of inputs. For example, a unit computes ReLU(0.3 x user_age + 0.8 x video_sports + ...). It outputs a positive number only when that weighted sum is positive, as it is for sports content and older users (See 5.3.6).

**The functions, and where each one goes.**

1. **ReLU**, `ReLU(x) = max(0, x)`, goes in the hidden layers. It is fast, because it is a single comparison. It is sparse: for any one input, many units output exactly 0. Its slope is 1 for x > 0 and 0 for x < 0.
2. **LeakyReLU**, `LeakyReLU(x) = max(0.01*x, x)`, fixes ReLU's failure, the dying ReLU described below. For x < 0 its slope is 0.01 instead of 0. It is slightly slower than ReLU, so ReLU stays the default (See 5.3.6).
3. **Sigmoid**, `sigmoid(x) = 1 / (1 + e^(-x))`, gives an output between 0 and 1, which reads as a probability. It goes after the output layer for a binary output, such as click or no click. Its slope is 0.25 at x = 0, the largest it gets. At x = 5 or -5 the slope is only 0.0066, about 0.007. So at large inputs almost no gradient passes back (See 2.1.3).
4. **Softmax**, `softmax(x_i) = e^(x_i) / sum_j e^(x_j)`, turns a list of scores into shares that sum to 1. It goes after the output layer for a multi-class output, where exactly one of several classes happens.

The figure plots the first three functions with their slopes. The slope matters, because backpropagation multiplies the gradient by it at every unit (See 2.1.1).

<figure class="viz" id="viz-2-1-2-act">
<div class="ctl"><button type="button" id="b212r">ReLU</button><button type="button" id="b212l">LeakyReLU</button><button type="button" id="b212s">sigmoid</button><label for="s212">x</label><input type="range" id="s212" min="0" max="13" step="1" value="4"><output id="o212"></output></div>
<svg viewBox="0 0 700 285" role="img" aria-label="The chosen activation function and its slope, with the value and the slope at the chosen input x"></svg>
<figcaption>Solid: the function. Dashed: its slope, the factor that backpropagation multiplies by at this unit. The sigmoid slope peaks at 0.25 at x = 0. The LeakyReLU slope of 0.01 for x below 0 is too small to see, so read it on the right.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-1-2-act'),svg=f.querySelector('svg'),r=f.querySelector('#s212'),o=f.querySelector('#o212');
const XS=[-6,-5,-4,-3,-2,-1,-0.5,0.5,1,2,3,4,5,6],sg=x=>1/(1+Math.exp(-x));
const F={relu:{n:'ReLU',f:x=>Math.max(0,x),d:x=>x>0?1:0,lo:-1,hi:6,ty:[0,2,4,6]},
leaky:{n:'LeakyReLU',f:x=>x>0?x:0.01*x,d:x=>x>0?1:0.01,lo:-1,hi:6,ty:[0,2,4,6]},
sig:{n:'sigmoid',f:sg,d:x=>sg(x)*(1-sg(x)),lo:-0.1,hi:1.1,ty:[0,0.25,0.5,1]}};
const B={relu:f.querySelector('#b212r'),leaky:f.querySelector('#b212l'),sig:f.querySelector('#b212s')};
let cur='relu';
const X0=50,X1=410,Y0=255,Y1=50,px=x=>X0+(x+6)*(X1-X0)/12;
const draw=()=>{const g=F[cur],x=XS[+r.value],py=v=>Y0-(v-g.lo)*(Y0-Y1)/(g.hi-g.lo);o.textContent=x;
let fp='',dp='',side=null;
for(let i=0;i<=240;i++){const t=(i-120)/20;fp+=(i?' L':'M')+px(t).toFixed(1)+' '+py(g.f(t)).toFixed(1);
if(cur!=='sig'&&t===0)continue;const s=t<0?-1:1;dp+=(s===side?' L':'M')+px(t).toFixed(1)+' '+py(g.d(t)).toFixed(1);side=s}
const val=cur==='sig'?g.f(x).toFixed(4):g.f(x).toFixed(2),sl=cur==='sig'?g.d(x).toFixed(4):String(g.d(x));
let m;if(cur==='sig')m=g.d(x)<0.02?['Slope below 0.02: almost no gradient','passes back through this unit.']:['The sigmoid slope is never above 0.25,','so each sigmoid unit multiplies the','gradient by 0.25 or less.'];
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

**The dying ReLU.** ReLU's zero slope has a cost. A unit whose input is negative outputs 0, and its slope there is 0. So that example sends no gradient through the unit, and it does not update the unit's weights. Now take a unit whose input is negative on every example. No example updates it, so its weights never change, and it outputs 0 from then on. This is a dead unit. LeakyReLU's slope of 0.01 keeps a small gradient for negative inputs, so the weights can still change.

> WEAK: These two are easy to confuse: a ReLU unit that outputs 0 on some examples, and a dead unit. For one example with a negative input, the output and the gradient are both 0, and that is normal. The unit still learns from the examples where its input is positive. A unit is dead only when its input is negative on every example. The test question: does the unit get any example with a positive input? A higher learning rate does not revive a dead unit, because lr x 0 = 0 for any lr (See 5.6.1).

**The output layer has no activation.** The output layer is a Dense layer only. A Dense layer computes each output as a weighted sum of all its inputs plus a bias. The output layer's results are raw scores, called logits. A logit can be any number, including a negative one. Sigmoid or softmax then turns the logits into probabilities. With ReLU on the output layer, every negative logit becomes 0. Three videos show what that does to the click head:

| Video | Logit | sigmoid(logit) | ReLU first, then sigmoid |
|---|---|---|---|
| A | -3 | 0.047 | 0.5 |
| B | -1 | 0.269 | 0.5 |
| C | 2 | 0.881 | 0.881 |

ReLU turns both negative logits into 0, and sigmoid(0) = 0.5. So video A and video B get the same click probability. But B is almost 6 times as likely to be clicked as A: 0.269 against 0.047. Also, no video can get a probability below 0.5. So the output layer keeps its raw scores, and sigmoid or softmax interprets them. In training, the loss function applies the sigmoid or softmax to the logits itself, because that is more stable numerically (See 5.4.2).

Softmax works the same way on several logits. The ranker's engagement head has 4 classes: none, like, share and rewatch. Its output layer gives 4 logits, and softmax turns them into 4 shares:

| Class | Logit | e^logit | Share = e^logit / 12.28 |
|---|---|---|---|
| none | 2.0 | 7.39 | 0.60 |
| like | 0.9 | 2.46 | 0.20 |
| share | 0.6 | 1.82 | 0.15 |
| rewatch | -0.5 | 0.61 | 0.05 |
| sum | | 12.28 | 1.00 |

The shares sum to 1. They match the engagement prediction in the serving example of 5.5.1 (See 5.5.1).

The ranker uses each function in one place:

| Step | Input | Output |
|---|---|---|
| First deep layer: Dense + ReLU | 300 numbers per example | 1,024 numbers, many of them 0 |
| Click head: Dense only | 428 numbers: 300 from the cross path and 128 from the deep path | 1 logit |
| sigmoid | 1 logit | P(click), between 0 and 1 |
| Engagement head: Dense only | the same 428 numbers | 4 logits |
| softmax | 4 logits | 4 shares that sum to 1 |

**The rule.** Hidden layers use Dense + ReLU. The ReLU makes the network non-linear, so a stack of layers can learn patterns that one linear layer cannot. The output layer is Dense only, so it keeps negative logits. Sigmoid follows it for a binary output, and softmax for a multi-class output.

**What goes wrong.** Each function has one known failure. A ReLU unit can die: a unit with a negative input on every example never updates again. Sigmoid passes back a slope of at most 0.25, and about 0.007 at inputs near 5 or -5. So a deep stack of sigmoid layers shrinks the gradient at every layer (See 2.1.3). And ReLU on the output layer erases every negative logit, as the click table shows.

> KEY: Without activations, any stack of layers is one linear layer. ReLU in the hidden layers makes the network non-linear. The output layer stays Dense only. Sigmoid turns its logit into a binary probability, and softmax turns several logits into shares that sum to 1.

**Same pattern elsewhere.** Every classifier picks its output function by the number of outcomes. A spam filter has two outcomes, so sigmoid follows its output layer. A model that picks one product category out of 20 uses softmax. The InfoNCE loss of module 2.2 is a softmax too. It turns the scores of one positive and many negatives into shares (See 2.2.2).

#### Check yourself

1. Two stacked layers have no activation: h = 2 x input, and output = 3 x h. Walk through why they equal one layer. Then add ReLU after the first layer, and compute the output for input -1 and for input 2.
2. A bank's model labels each transaction as legitimate, suspicious or fraud. A mail service's model labels each email as spam or not spam. Which output function goes on each, and what does the layer before it output?
3. A unit in a hidden layer outputs 0 on 40% of the examples in a batch. Is it dead? What would make it dead, and would a higher learning rate help?

<details><summary>Answers</summary>

1. The two layers compute 3 x (2 x input) = 6 x input. One layer with weight 6 gives the same output for every input, so the second layer adds nothing. With ReLU after layer 1, input -1 gives h = -2, ReLU makes it 0, and the output is 0. Input 2 gives h = 4, ReLU keeps 4, and the output is 12. The output is now 0 for negative inputs and 6 x input for positive ones, so it bends at 0.
2. The bank's model has three classes, and exactly one is true, so softmax follows its output layer. The mail model has two outcomes, so sigmoid follows its output layer. In both, the output layer is Dense only, and it outputs raw logits that can be negative.
3. It is not dead. It is active on 60% of the examples, and those examples update its weights. It would be dead only if its input were negative on every example, so that no example updates it. A higher learning rate would not help a dead unit, because the update is lr x 0 = 0 for any lr.

</details>

*Source: core 1.2 (Activation Functions; Output Layer Rule); core 4.5 (Task Heads; Scoring at Serving Time); core 4.6 (Activation Functions: ReLU Choice; How Implicit Interactions Emerge; Strategic Sparsity vs Dead Neurons); core 4.7 (Forward Pass; Loss Computation); qa Q10, Q11.*

### 2.1.3 Vanishing and exploding gradients, and normalization

**The question.** Why does the gradient in a deep network shrink to almost 0, or grow to a huge value? And how does normalization stop it?

> EXAMPLE: Backpropagation carries the gradient from the loss back through every layer to the first one. At each layer the chain rule multiplies it by one factor: the slope of the activation times a weight. Two networks with 10 layers each:
>
> | Network | Factor at each layer, from the output back | Gradient that reaches layer 1 |
> |---|---|---|
> | Sigmoid layers | at most 0.25 each, and about 0.007 at large inputs | 0.25^10 = 0.00000095 in the best case |
> | Large weights | 10, 20, 30, ..., 100 | 10 x 20 x ... x 100 = 3.6e16 |

The mechanism has five steps.

1. The loss gives a gradient at the output layer. This is Step 2 of 2.1.1.
2. Backpropagation passes the gradient back one layer at a time. At each layer, the chain rule multiplies it by that layer's factor.
3. After 10 layers, the gradient at layer 1 is the product of 10 factors.
4. Factors below 1 make the product shrink fast. Ten factors of 0.25 give 0.00000095, about one millionth. With plain gradient descent, layer 1's weights then change by about a millionth of what factors of 1 would give. The first layers stop learning. This is a vanishing gradient.
5. Factors above 1 make the product grow fast. The factors 10, 20, ..., 100 give 3.6e16. One update then moves the weights by a huge amount, and they become Inf or NaN. Training fails in a single step. This is an exploding gradient.

So repeated multiplication is unstable in both directions. The product stays usable only while the factors stay close to 1. The figure lets you set the factor and the number of layers.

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

> FIXED: An older note gave the large-weights product as 10^100. Ten factors from 10 to 100 multiply to 3.6e16. The conclusion does not change: the gradient explodes.

**How to see it in training.** Log the gradient norm of each layer every epoch. The gradient norm is one number per layer. Square each entry of the layer's gradient, add the squares, and take the square root. A layer with gradient entries 0.03 and -0.04 has norm sqrt(0.0009 + 0.0016) = 0.05. Two patterns are the warning signs:

- The early layers' norms trend toward 0 while the late layers stay healthy. This is vanishing.
- A norm jumps by several powers of ten between two steps, for example from 0.1 to 1,000. This is exploding.

**Normalization keeps the values in range.** Normalization rescales a group of numbers to mean 0 and standard deviation 1. The standard deviation is the typical distance of the numbers from their mean. Rescaling keeps the activations in a workable range of roughly 0.1 to 10. This is the standard fix for vanishing and exploding gradients, and it is why normalization layers exist. The range is for activations. Per-layer gradient norms have their own healthy range, 0.01 to 0.1 (See 5.4.5). Two kinds differ in which numbers they group together.

- **BatchNorm** normalizes each feature across the samples in the batch: `x_norm = (x - batch_mean) / sqrt(batch_var + eps)`. Then it multiplies by gamma and adds beta. Both are learned weights, one pair per feature.
- **LayerNorm** normalizes each sample across its features: `x_norm = (x - sample_mean) / sample_std`. Then it applies its own learned gamma and beta.

Here eps is a tiny constant that prevents a division by 0. For a batch of 32 samples with 300 features each, the two layers compute different statistics:

| Layer | Input | Averages over | Statistics it computes |
|---|---|---|---|
| BatchNorm | 32 samples x 300 features | the 32 samples, for each feature | 300 means and 300 standard deviations |
| LayerNorm | 32 samples x 300 features | the 300 features, for each sample | 32 means and 32 standard deviations |

The difference shows clearly on three users with two raw features.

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

BatchNorm compares each user's age with the other users' ages. So user 3 stays the older, heavier user: [+1.22, +1.22]. LayerNorm compares each user's age with the same user's watch hours. Age is always the larger number, so every row becomes [+1, -1]. So the next layer receives the same numbers for all three users.

The collapse is total here, because each row has only 2 numbers. LayerNorm forces two conditions on each row: mean 0 and standard deviation 1. With 2 numbers, those conditions leave only the sign. A real hidden layer has 300 features, so 298 of the 300 numbers stay free. Even then, LayerNorm removes two things per user: the overall level of the numbers, and their spread. That is a small but real loss, because "all of this user's numbers are large" can mean a heavy user.

**Which one the ranker uses.** The ranking model uses BatchNorm. It trains at batch 256, inside the range of 100 to 1,000 samples where batch statistics are reliable. So BatchNorm's requirement is met. LayerNorm solves a different problem: it works at any batch size. The ranker does not have that problem (See 5.3.8).

BatchNorm has one trap, the train/test mismatch. At serving, a batch can be a single example, and the mean of one number is that number. So during training BatchNorm keeps a running average of the batch statistics, and serving uses the saved values. The ranker scores about 100 candidates per request. They are one user's shortlist, not a random sample, so normalizing over them would shift every score (See 5.3.8).

| | BatchNorm | LayerNorm |
|---|---|---|
| Normalizes | each feature, across the samples in the batch | each sample, across its features |
| Needs large batches | yes, for reliable statistics | no, it works at any batch size |
| At serving | uses the statistics saved in training | computes statistics for each example |
| Used in | MLPs, including this ranker | Transformers (GPT, BERT), and small or variable batches |

**L2 normalization works on embeddings.** A third kind of normalization rescales a whole vector, such as a two-tower embedding. A vector is a list of numbers. L2 normalization divides it by its length: `x_normalized = x / ||x||_2`, where `||x||_2 = sqrt(sum(x^2))`. The vector [3, 4] has length sqrt(9 + 16) = 5, so it becomes [0.6, 0.8], with length 1. Every embedding then has length 1, and only its direction carries information. For two vectors of length 1, the dot product equals their cosine similarity, the cosine of the angle between them. For example, [0.6, 0.8] and [0.8, 0.6] have dot product 0.48 + 0.48 = 0.96.

Retrieval L2-normalizes the two-tower embeddings, for four reasons. The dot product becomes cosine similarity. The values stay bounded, so training stays stable. The FAISS search index is efficient on normalized vectors. And only direction carries meaning, which makes the embeddings easier to analyse (See 4.5.1).

**The rule.** Backpropagation multiplies one factor per layer, so a deep gradient shrinks or grows by the same factor at every layer. Normalization keeps each layer's activations in a workable range, and that is the standard fix for vanishing and exploding gradients. BatchNorm averages each feature over the batch, and LayerNorm averages each sample over its features. Use BatchNorm with large, fixed batches, as in the ranker. Use LayerNorm with small or variable batches, and in Transformers.

**What goes wrong.** Without normalization, activations explode or vanish even with ReLU, and the gradients become 0 or NaN. A vanishing gradient leaves the first layers untrained while the late layers look healthy. An exploding gradient turns the weights into NaN in one update. And BatchNorm served with the statistics of each request, instead of the saved ones, shifts every score.

> KEY: Backpropagation multiplies one factor per layer. Ten factors of 0.25 give about one millionth, and the factors 10 to 100 give 3.6e16. Normalization keeps activations in a workable range of about 0.1 to 10. The ranker uses BatchNorm, because it trains at batch 256.

**Same pattern elsewhere.** Transformers, such as GPT and BERT, use LayerNorm. LayerNorm works for any batch size and any sequence length, and text arrives in sequences of many lengths. The watch-history encoder of section 10 is a Transformer (See 10.1).

#### Check yourself

1. Walk through why the first layer of a 10-layer sigmoid network barely learns. Use 0.25, the largest sigmoid slope, as every layer's factor. What reaches layer 1?
2. A translation model trains on batches of 8 sentences and translates one sentence at a time in production. BatchNorm or LayerNorm, and why?
3. Training logs show two runs of a 10-layer model. In run A, layer 1's gradient norm goes 0.05, 0.004, 0.0003 over three epochs, while layer 10 stays at 0.05. In run B, one layer's norm jumps from 0.1 to 5,000 in one step, and the next loss is NaN. Name the problem in each run.

<details><summary>Answers</summary>

1. Backpropagation multiplies the gradient by one factor per layer on the way back. Ten factors of 0.25 give 0.25^10 = 0.00000095, about one millionth. So layer 1's weights change by about a millionth of what factors of 1 would give, and layer 1 practically stops learning. At inputs near 5 or -5 the sigmoid slope is about 0.007, and the product is far smaller still.
2. LayerNorm. It normalizes each sentence across its own features, so it works the same on one sentence as on a batch. BatchNorm needs a batch whose statistics are reliable. A batch of 8 gives noisy statistics, and for a single sentence the batch mean is the sentence itself.
3. Run A has a vanishing gradient: the early layer's norm trends toward 0 while the late layer stays healthy. Run B has an exploding gradient: a norm grew by a factor of 50,000 in one step, and the weights became NaN.

</details>

*Source: core 1.2 (Normalization: Why Gradients Vanish or Explode; The Normalization Layers; L2 Normalization); core 4.6 (Gradient Flow; BatchNorm or LayerNorm for ranking); core 4.7 (Backward Pass: Where Gradients Vanish/Explode); qa Q12, Q13, Q14; review R02 #3, R01 #14.*

### 2.1.4 Regularization and overfitting

**The question.** How do you see that a model memorizes its training data instead of learning a general pattern? And which tools prevent it?

A model overfits when it memorizes its training data, noise included, instead of the general pattern. It then scores well on the data it trained on, and badly on new data. Validation data shows the difference. Validation data is held out: the model never trains on it. An epoch is one full pass over the training data.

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

Read the run in three phases.

1. Epochs 1 and 2: both losses decrease. The model learns structure that also holds on new data.
2. Epoch 3: training loss keeps decreasing, but validation loss is almost flat, from 0.48 to 0.47. The model has reached the limit of what generalizes.
3. Epochs 4 and 5: training loss keeps decreasing, and validation loss rises to 0.51 and then 0.55. The model memorizes noise in the training data.

So stop at epoch 3, and keep the epoch 3 checkpoint. A checkpoint is a saved copy of the weights. The plateau at epoch 3 is the signal. The rise at epoch 4 only confirms that training already went too far.

So overfitting has one signature: training loss keeps decreasing while validation loss stops decreasing, then rises. Three tools reduce it, and each acts at a different place in the training loop.

**Dropout.** During training, dropout sets a random fraction p of a layer's units to 0 at each step. Each step drops a different random set. So no unit can rely on any particular other unit, and the network learns redundant ways to compute the same thing. At test time, every unit is used. Ranking models typically use p = 0.3.

| Step | Input | Output |
|---|---|---|
| Dropout in training, p = 0.3 | 1,024 numbers from a deep layer | 1,024 numbers: about 307 set to 0, the rest divided by 0.7 |
| Dropout at test time | 1,024 numbers | the same 1,024 numbers, unchanged |

The division by 0.7 fixes a scaling problem. Take 4 units that each output 1.0, and p = 0.5:

| | Training, plain dropout | Training, inverted dropout | Test |
|---|---|---|---|
| Units kept | 2 of 4 | 2 of 4 | 4 of 4 |
| Each kept unit outputs | 1.0 | 1.0 / (1 - 0.5) = 2.0 | 1.0 |
| Sum passed to the next layer | 2.0 | 4.0 | 4.0 |

With plain dropout, the next layer trains on sums near 2.0. At test time all 4 units are on, so it receives 4.0, twice what it trained on. Two fixes exist.

1. Scale at test time: multiply the test activations by (1 - p) = 0.5, so the test sum is 2.0 again.
2. Inverted dropout: during training, divide each kept unit by (1 - p). The training sum is then 4.0 on average, and the test code needs no correction.

Use inverted dropout. The test-time code stays clean, so a deployment cannot forget the correction. PyTorch and TensorFlow use inverted dropout by default. `model.eval()` turns dropout off, and no manual scaling is needed. The figure draws random masks. A mask is the random choice of which units to keep on one step.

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

> FIXED: An older note divided the test activations by (1 - p) and called it "scale back up". With plain dropout, that turns the test sum of 4.0 into 8.0, four times the 2.0 seen in training. The test-time correction for plain dropout multiplies by (1 - p).

**L2 and L1 regularization.** Both add a penalty on the weights to the loss, so both act in Step 1 (See 2.1.1).

```
L2:  Loss = MSE + lambda * sum(weights^2)
L1:  Loss = MSE + lambda * sum(|weights|)
```

L2 keeps the weights small, which gives a smooth model. The ranking model uses L2 with lambda = 0.001. L1 drives some weights to exactly 0. A weight at 0 removes its input from the model, so L1 also selects features. The slopes of the two penalties show why they differ:

| Weight | Slope of the L2 penalty: 2 x lambda x weight | Slope of the L1 penalty: lambda, with the weight's sign |
|---|---|---|
| 3.0 | 6 x lambda | lambda |
| 0.1 | 0.2 x lambda | lambda |
| 0.01 | 0.02 x lambda | lambda |

L2's push toward 0 shrinks as the weight shrinks. So a small weight gets a tiny push, and it stays above 0. L1 pushes every non-zero weight toward 0 by the same amount, lambda. So a weight whose gradient from the data is smaller than lambda ends at exactly 0.

**Early stopping.** Early stopping measures the validation loss after each epoch. It saves the checkpoint with the best validation loss, and it stops training when the validation loss plateaus. In the example it keeps epoch 3.

**How they combine.**

| Tool | Where it acts | What it does |
|---|---|---|
| L2 | a term in the loss | keeps the weights small and smooth |
| Dropout | the forward pass, in training only | forces redundant representations |
| Early stopping | a decision outside the loss | stops before the memorizing starts |

They are not three terms of one equation. They act at three different places, and each one reduces overfitting in a different way. So they stack, and they are used together (See 5.4.8).

**What goes wrong.** Keeping the last checkpoint instead of the best one keeps the memorized model: epoch 5 has validation loss 0.55, against 0.47 at epoch 3. Forgetting the dropout correction at p = 0.5 doubles the activations at serving. And not every rise in validation loss is overfitting.

> PITFALL: Adding regularization every time validation loss rises. The same curves can come from concept drift: the model learned its training period correctly, and then users changed. Regularization does not fix drift. It only makes the model fit the old data less closely, and the old data contains nothing from the new period. Retraining on recent data does fix it. To tell the two apart, also score a held-out slice from the training period. An overfit model is bad there too, and a drifted model is not (See 3.4.3).

> KEY: Overfitting shows as training loss decreasing while validation loss stops decreasing, then rises. Keep the checkpoint with the best validation loss. L2 acts in the loss, dropout in the forward pass, and early stopping outside the loss, so the three stack.

#### Check yourself

1. Use the five epochs above. Walk through which checkpoint you keep, and why epoch 3 and not epoch 4.
2. A credit-card fraud model trained on January data has training loss 0.20, loss 0.21 on held-out January data, and loss 0.40 on February data. A colleague proposes doubling the L2 strength. What do you answer?
3. A model is trained with plain dropout at p = 0.3, and the serving code applies no correction. What does the next layer receive at serving, compared with training?

<details><summary>Answers</summary>

1. Keep epoch 3, because its validation loss, 0.47, is the lowest. At epoch 3 the validation loss is already almost flat, while the training loss keeps decreasing. So the model has reached the limit of what generalizes. Epoch 4's rise to 0.51 only confirms that training already went too far.
2. This looks like drift. The model does well on held-out January data, 0.21 against 0.20 in training, so it learned January's pattern. It fails only on February. More L2 would only make it fit January less closely. Its training data would still contain nothing from February. Retrain on recent data, more often (See 3.4.3).
3. In training, each unit is kept with probability 0.7, so the next layer receives about 0.7 of the full sum. At serving all units are on, so it receives the full sum: about 1.43 times what it trained on, because 1 / 0.7 = 1.43. Fix it by multiplying by 0.7 at serving, or better, by switching to inverted dropout.

</details>

*Source: core 1.2 (Regularization: Dropout; L1/L2 Regularization; Detecting Overfitting; Early Stopping; How They Combine); core 4.6 (Production Regularization); core 2.5 (Concept Drift); qa Q15, Q16; review R01 #16.*

### 2.1.5 Optimizers

**The question.** Backpropagation gives every weight a gradient. How does each optimizer turn that gradient into an actual step?

An optimizer is the rule of Step 3 (See 2.1.1). Three optimizers matter here: plain gradient descent, SGD with momentum, and Adam. The figure below feeds the same gradients to all three, so their steps can be compared.

> EXAMPLE: Three gradient patterns for one weight, each over 8 steps.
>
> | Pattern | Gradient at steps 1, 2, 3, ... |
> |---|---|
> | Same direction | 1, 1, 1, ... |
> | Same direction, smaller | 0.1, 0.1, 0.1, ... |
> | Direction flips | 1, -1, 1, -1, ... |

**1. Plain gradient descent.** `weights = weights - lr * gradient`. The step is lr times the gradient. A gradient of 1 gives a step of 1 lr, and a gradient of 0.1 gives 0.1 lr. A flipping gradient moves the weight back and forth by a full step each time. Plain gradient descent is simple, but it is slow, it oscillates, and it can stop making progress. Modern systems rarely use it.

**2. SGD with momentum.** Momentum keeps a velocity for each weight.

```
velocity = 0.9 * velocity + gradient     # momentum 0.9 is typical
weights  = weights - lr * velocity
```

The velocity is a running sum of past gradients, and each step multiplies the older ones by 0.9. Two cases show what that does.

1. Same direction. The velocity grows: 1, 1.9, 2.71, 3.44. It approaches 10, because 1 / (1 - 0.9) = 10. So momentum speeds up along a direction where the gradients agree.
2. Direction flips. Each new gradient cancels most of the old velocity: 1, -0.1, 0.91, -0.18. The steps settle at about +0.53 and -0.53, about half the size of plain gradient descent's. So momentum damps oscillation.

Momentum is faster and smoother than plain gradient descent, and it needs more tuning. Traditional production systems used it.

**3. Adam.** Adam keeps two running averages per weight.

```
Initialize: m = 0, v = 0, beta1 = 0.9, beta2 = 0.999
For each batch t = 1, 2, 3, ...:
  m     = 0.9 * m + 0.1 * gradient          # running mean of the gradient
  v     = 0.999 * v + 0.001 * gradient^2    # running mean of the squared gradient
  m_hat = m / (1 - 0.9^t)                   # bias correction
  v_hat = v / (1 - 0.999^t)                 # bias correction
  weights = weights - lr * m_hat / (sqrt(v_hat) + eps)
```

m works like momentum's velocity, but it averages the gradients instead of adding them up. v measures how large this weight's gradients have been recently. Adam divides m_hat by sqrt(v_hat). So each step is the weight's recent gradient divided by its own recent gradient size.

1. Same direction, gradient 1: m_hat = 1 and sqrt(v_hat) = 1, so the step is 1 lr.
2. Same direction, gradient 0.1: m_hat = 0.1 and sqrt(v_hat) = 0.1, so the step is again 1 lr. Plain gradient descent and momentum take steps 10 times smaller here. Adam does not.
3. Direction flips: the running mean m stays close to 0, so the steps become small.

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

So Adam gives every weight its own step size. That suits a recommender. A popular video's embedding row gets a gradient in almost every batch. A rare video's row gets one only now and then. With one learning rate for all weights, a rate that suits one row is wrong for the other. Adam scales each row's step by that row's own gradients, so both rows keep learning (See 5.4.6).

**Bias correction.** m and v both start at 0, so in the first steps both are too small. The two errors do not cancel. Take the first step, t = 1, with a gradient g.

1. m = 0.1 x g. That is 0.1 of the true average, g.
2. v = 0.001 x g^2, so sqrt(v) = 0.0316 x |g|. That is only 0.0316 of the true size, |g|.
3. Without correction, the step is m / sqrt(v) = 0.1 / 0.0316 = 3.16, in the direction of g.
4. With correction, m_hat = m / 0.1 = g and v_hat = v / 0.001 = g^2. The step is g / |g| = 1.00, in the direction of g.

So without correction the first step is 3.16 times too large. Dividing by (1 - beta^t) rescales both averages to their unbiased values. The correction fades as t grows, because 0.9^t and 0.999^t approach 0.

> PITFALL: Assuming that averages which start at 0 make the first steps too small. m alone is too small, by a factor of 0.1. But sqrt(v) is smaller still, by a factor of 0.0316. So their ratio, the step, is too large.

**Epsilon.** eps is a tiny constant, 1e-8 by default, and it goes outside the square root: sqrt(v_hat) + eps. There it sets a floor on the denominator. A weight whose recent gradients are all 0 has v_hat = 0, and eps keeps its step from dividing by 0.

> PITFALL: Writing the denominator as sqrt(v_hat + eps), with eps inside the root. This is a different formula. Inside the root the floor becomes sqrt(1e-8) = 1e-4, which is 10,000 times larger. Take a weight whose gradients are about 0.000001. With eps outside, its step is about 1 lr. With eps inside, its step is about 0.01 lr. So an eps value works as intended only in the placement it was chosen for.

**Which one to use.** The ranking model uses Adam, in its AdamW form (See 5.4.6). Adam works well with little tuning, and it converges fast. Its cost is memory. Adam stores two extra numbers per weight, m and v, while SGD with momentum stores one, the velocity. For a 128 GB embedding table, Adam's two numbers per weight need about 256 GB. The ranker uses AdamW: Adam with the weight decay applied outside the division by sqrt(v_hat) (See 5.4.6).

| Optimizer | Step for one weight | Numbers stored per weight |
|---|---|---|
| Plain gradient descent | lr x gradient | none |
| SGD with momentum | lr x velocity | 1: the velocity |
| Adam | lr x m_hat / (sqrt(v_hat) + eps) | 2: m and v |

**The rule.** Plain gradient descent steps by lr x gradient. Momentum steps by a running sum of gradients, so agreeing gradients add up, to as much as 10 times, and flipping gradients cancel. Adam steps by a running mean of the gradient divided by the gradient's recent size, so each weight gets its own step size. Its bias correction removes the error of the zero start.

**What goes wrong.** Plain gradient descent oscillates where the gradient flips, and it moves slowly where the gradient is small. Adam without bias correction takes a first step 3.16 times too large. Adam with eps inside the root takes much smaller steps on weights with tiny gradients. And Adam needs twice the optimizer memory of momentum.

> KEY: Momentum adds up gradients that agree, up to 10 times, and cancels gradients that flip. Adam divides each weight's mean gradient by its recent gradient size. So a weight with gradients of 0.1 steps as far as one with gradients of 1. Bias correction fixes the first step, which would otherwise be 3.16 times too large.

#### Check yourself

1. Walk through Adam's first step for a weight whose gradient is 0.5. Compute m, v, the uncorrected step and the corrected step.
2. In a language model, a common word's embedding gets a gradient of 10 at every step. A rare word's embedding gets 0.01 at every step. With SGD at one learning rate, how do their steps compare? With Adam?
3. A weight's gradient flips sign at every step: +1, -1, +1, -1. What does plain gradient descent do with this weight, and what does momentum's velocity do over the first steps?

<details><summary>Answers</summary>

1. m = 0.1 x 0.5 = 0.05, and v = 0.001 x 0.25 = 0.00025. Without correction, the step is 0.05 / sqrt(0.00025) = 0.05 / 0.0158 = 3.16 lr. With correction, m_hat = 0.05 / 0.1 = 0.5, and v_hat = 0.00025 / 0.001 = 0.25, whose square root is 0.5. The step is 0.5 / 0.5 = 1.00 lr. The 3.16 does not depend on the size of the gradient.
2. With SGD the steps are 10 lr and 0.01 lr, 1,000 times apart. With Adam, m_hat / sqrt(v_hat) is 1 for both, so both weights step about 1 lr. Adam gives each weight its own step size, which suits embeddings with very different gradient sizes.
3. Plain gradient descent moves the weight +1 lr, -1 lr, +1 lr: it oscillates at full size. Momentum's velocity goes 1, -0.1, 0.91, -0.18, 0.84. Each new gradient cancels most of the old velocity, so the steps settle at about 0.53 lr in each direction. Momentum damps the oscillation.

</details>

*Source: core 1.2 (Optimization Algorithms: Simple Gradient Descent; SGD with Momentum; Adam; Note on epsilon placement); core 4.7 (Optimization: Gradient Descent Variants; AdamW vs SGD with momentum); qa Q18; review R01 #12.*

### 2.1.6 Learning rate schedule and batch size

**The question.** Should the learning rate stay the same for the whole training run? And when the batch size changes, how should the learning rate change with it?

A fixed learning rate fails at one end of training. The figure in 2.1.1 showed both failures (See 2.1.1). A small rate is stable but slow. A large rate makes fast progress early, while the weights are far from good values. Late in training, the same large rate overshoots. So the rate should start high and end low. A rule that changes the learning rate during training is called a schedule.

Three schedules are common. Step decay cuts the rate at fixed intervals. Exponential decay lowers it along a smooth curve. Cosine annealing follows a cosine curve. Cosine annealing is the default, and the ranking model uses it. Use the other two only when a paper specifies them.

> EXAMPLE: Cosine annealing over T = 100 epochs, from lr_max = 0.001 down to lr_min = 0.00001.

`lr(t) = lr_min + 0.5 * (lr_max - lr_min) * (1 + cos(pi * t / T))`

1. At t = 0, cos(0) = 1, so (1 + cos) = 2. The rate is lr_min + (lr_max - lr_min) = lr_max = 0.001. Training starts with big steps, while the weights are far from good values.
2. At t = 50, cos(pi / 2) = 0, so (1 + cos) = 1. The rate is 0.00001 + 0.5 x 0.00099 = 0.000505, the middle.
3. At t = 100, cos(pi) = -1, so (1 + cos) = 0. The rate is lr_min = 0.00001. Training ends with tiny steps that fine-tune the weights.

So the cosine only moves the rate down, from lr_max to lr_min. The rate decreases slowly at first, fastest in the middle, and slowly again at the end.

**Warmup.** Warmup adds a short ramp before the decay. The rate rises linearly from 0 to lr_max over the first epochs, and then the cosine decay starts. Early gradients are large and inconsistent, so a full-size rate on the first steps makes training unstable. In the ranker's schedule the ramp covers epochs 0 to 10, the decay runs to epoch 100, and the rate then stays at lr_min (See 5.4.7).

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

**Changing the batch size.** The second half of the question needs one fact from 2.1.1: the update uses the mean gradient over the batch.

> EXAMPLE: One epoch over 10 million training rows, at a fixed learning rate.
>
> | Batch size | Steps per epoch | Length of each step |
> |---|---|---|
> | 32 | 312,500 | about the same |
> | 256 | 39,062 | about the same |

The mechanism has five steps.

1. Each update uses the mean gradient over its batch. A mean over 256 examples has about the same size as a mean over 32. It only has less noise.
2. So at a fixed learning rate, a step has about the same length at batch 32 and at batch 256.
3. Batch 256 takes 8 times fewer steps per epoch: 39,062 against 312,500.
4. So one epoch moves the weights about 8 times less far in total. In the same number of epochs, the model learns less.
5. So when the batch grows by a factor k, the learning rate must grow too. That keeps the distance the weights move per epoch.

Two rules say how much:

| Optimizer | Rule when the batch grows by k | Why |
|---|---|---|
| SGD with momentum | lr x k, called linear scaling | Goyal et al. 2017 used it to train an ImageNet model at batch 8192 in one hour |
| Adam or AdamW | lr x sqrt(k), or less | Adam already divides each step by the weight's recent gradient size (See 2.1.5) |

The two rules differ by a factor of sqrt(k), which is 2.8 at k = 8. So treat either rule as a starting point, and then measure. For example, the ranker trains at batch 256 with AdamW at lr 0.001. Moving to batch 1024 is k = 4. The square-root rule gives 0.001 x sqrt(4) = 0.002. Keep the warmup.

**Warmup is required once the rate is scaled up.** A scaled-up rate multiplies the large, inconsistent early gradients. Without warmup, the loss spikes or becomes NaN in the first few hundred steps.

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

**The InfoNCE exception.** Both rules assume that a bigger batch measures the same loss with less noise. That holds for the ranker's loss. It does not hold for InfoNCE, the loss that trains the retrieval model. InfoNCE uses the other examples in the batch as negatives, so a bigger batch adds negatives. That changes the loss itself and makes the task harder. So neither rule transfers. Re-tune the learning rate and the temperature together, and measure (See 2.2.3). Retrieval's batch band of 128-256 is set by GPU memory, false negatives, and the cost of each gain (See 2.2.3).

**The rule.** A bigger batch gives fewer steps of the same length. So raise the learning rate with the batch: by k for SGD with momentum, and by sqrt(k) or less for Adam. Add warmup in both cases. Check the result on the loss curve. Oscillation means the rate is too high. For the ranker, a smooth but slow decrease means it is too low. Under InfoNCE, the same curve can also mean the temperature is too high (See 2.2.7).

**What goes wrong.** A model underfits when it has not yet learned the patterns in its training data, so both its training and validation losses stay high. Three mistakes recur:

| Mistake | Result |
|---|---|
| Raise the batch and leave the learning rate | The model underfits in the same epoch budget. This explains most of the old finding that "large batches generalize worse" |
| Linear scaling with no warmup | The loss spikes or becomes NaN in the first few hundred steps |
| Linear scaling past the critical batch size | Linear scaling stops working past a batch size that depends on the problem, about 8k for ImageNet. Past it, LARS or LAMB is used |

> FIXED: Earlier notes said a bigger batch takes "fewer, larger steps", and they gave no rule for the learning rate. The steps are fewer, but at a fixed learning rate they keep the same length, because the update uses the mean gradient. So the learning rate must rise with the batch. It rises by k for SGD with momentum, and by sqrt(k) or less for Adam, with warmup in both cases.

> KEY: A bigger batch gives fewer steps of the same length, so the learning rate rises with it. Use x k for SGD with momentum, and x sqrt(k) or less for Adam, with warmup. InfoNCE is the exception, because a bigger batch changes its loss.

**Same pattern elsewhere.** Image models follow the same rules. Goyal et al. 2017 used linear scaling to train an ImageNet model at batch 8192 in one hour. SimCLR, a contrastive image model, trained at batch 4096-8192, and it needed LARS and warmup at that size (See 2.2.3). In every domain, a change of batch size is also a change of learning rate.

#### Check yourself

1. Walk through one epoch over 10 million rows when the batch goes from 32 to 256 at a fixed learning rate. What happens to the number of steps, their length, and the total distance? What should the learning rate become under each rule?
2. An image classifier trained with SGD and momentum at batch 512 and learning rate 0.2 moves to batch 4096. What learning rate does linear scaling give, what must be added, and what happens if the batch keeps growing?
3. A team moves the two-tower retrieval model from batch 256 to 1024, and it doubles the learning rate by the square-root rule. What is wrong with this reasoning?

<details><summary>Answers</summary>

1. The steps fall from 312,500 to 39,062, 8 times fewer. Each update uses the mean gradient, so each step keeps about the same length. So the epoch moves the weights about 8 times less far. With SGD and momentum, multiply the learning rate by 8. With Adam, multiply it by sqrt(8) = 2.83, or less. Add warmup in both cases.
2. k = 4096 / 512 = 8, so linear scaling gives 0.2 x 8 = 1.6. Warmup must be added. Without it, the scaled-up rate multiplies the large early gradients, so the loss spikes or becomes NaN in the first few hundred steps. Past a critical batch size, about 8k for ImageNet, linear scaling stops working, and LARS or LAMB is used instead.
3. The square-root rule assumes that a bigger batch measures the same loss with less noise. InfoNCE uses the other rows of the batch as negatives, so batch 1024 gives each row 1,023 negatives instead of 255. The loss itself changed, and it became harder. The team should re-tune the learning rate and the temperature together, and measure recall (See 2.2.3).

</details>

*Source: core 1.2 (Learning Rate Scheduling: Cosine Annealing; Changing the Batch Size: Adjust the Learning Rate); core 1.3 (Batch Size for InfoNCE: What Actually Limits It; Temperature vs Learning Rate); core 4.7 (Learning Rate Scheduling); qa Q19, Q20; review R02 #1, #4.*

#### What to remember

- One update has three steps. Step 1 defines the loss, and L1 or L2 terms belong there. Step 2, backpropagation, computes the gradient with the chain rule. Step 3, the optimizer, changes the weights.
- Any stack of linear layers is one linear layer, so hidden layers use ReLU. The output layer is Dense only and outputs logits. Sigmoid turns a logit into a binary probability, and softmax turns several logits into shares.
- Backpropagation multiplies one factor per layer. Ten factors of 0.25 give about one millionth, which is vanishing. The factors 10 to 100 give 3.6e16, which is exploding.
- Normalization keeps activations in a workable range of about 0.1 to 10. BatchNorm normalizes each feature across the batch, and LayerNorm each sample across its features. The ranker uses BatchNorm at batch 256, with the training statistics saved for serving.
- Overfitting: training loss keeps decreasing while validation loss stops decreasing, then rises. Keep the best checkpoint, epoch 3 at 0.47 in the example. L2 (lambda 0.001 in the ranker), inverted dropout (p = 0.3) and early stopping act in different places, so they stack.
- Momentum adds up agreeing gradients, up to 10 times, and cancels flipping ones. Adam gives every weight its own step size, and its bias correction prevents a first step 3.16 times too large. The ranker uses AdamW.
- Cosine annealing moves the learning rate from lr_max down to lr_min. Warmup ramps the rate up first, and it is required once the rate is scaled up.
- A bigger batch gives fewer steps of the same length. Raise the learning rate by k for SGD with momentum, and by sqrt(k) or less for Adam. InfoNCE is the exception, because a bigger batch changes its loss.
