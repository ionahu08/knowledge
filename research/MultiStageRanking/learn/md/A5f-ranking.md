## A5.7 Scaling the ranker: Wukong

> NOTE: This module is a draft and has not been reviewed.

Module A5.6 closed the work on the shipped ranker. This module asks about the size of the ranker. Can a ranking model keep improving in a predictable way as it gets more compute, and what architecture allows that? It comes last in the section, because it builds on DCNv2's cross path (See A5.3.5) and replaces it with a different way to raise the interaction order. The module follows one paper: Zhang et al., "Wukong: Towards a Scaling Law for Large-Scale Recommendation", ICML 2024. Its numbers are the paper's own measurements. The shipped ranker stays DCNv2 (See A5.3.3). Wukong builds the interaction part of a ranker differently: it stacks factorization machines. Topics A5.7.1 to A5.7.3 define a scaling law and show why bigger tables and bigger MLPs stop helping. Topics A5.7.4 to A5.7.6 build Wukong's layer and show why its interaction order doubles. Topic A5.7.7 covers the paper's arguments.

### A5.7.1 Scaling laws


**The question.** What is a scaling law, and how does it tell a team whether more compute is worth paying for? And why are ranking models sized by compute per example instead of by parameters?

A scaling law is a predictable rule that links the resources spent on a model to its quality. The resources are compute, parameters or training data. Predictable means that the team can draw the line before it pays for the next step.

> EXAMPLE: Two model families. Both start at 10% error, and each step gives them 4 times more compute.
>
> | Compute | Model A error | Model B error |
> |---|---|---|
> | 1x | 10.0% | 10.0% |
> | 4x | 9.0% | 9.0% |
> | 16x | 8.1% | 8.9% |
> | 64x | 7.3% | 8.9% |

Model A follows a scaling law. Each 4x cuts its error by 10% of what is left: by 1.0 point, then 0.9, then 0.8. Model B improves once and then stays flat at 8.9%.

A team uses such a table in four steps.

1. The team trains small versions at 1x, 4x, 16x and 64x compute. Small versions are cheap to train.
2. It plots error against compute, with compute on a log axis. On a log axis, every 4x step has the same width. Model A's steps are nearly equal, so its points lie close to a straight line.
3. It extends Model A's pattern to 256x. Each 4x removes 10% of what is left, so 256x should reach about 6.6%. The team has this estimate before it pays for the large model.
4. Model B's line is flat after 4x: 16x gives 8.9%, and 64x gives 8.9% again. So more compute is not expected to help Model B, and the money should go elsewhere.

<figure class="viz" id="viz-A5-7-1-line">
<div class="ctl"><label for="s1031">Compute</label><input type="range" id="s1031" min="0" max="4" step="1" value="3"><output id="o1031"></output></div>
<svg viewBox="0 0 700 300" role="img" aria-label="Error against compute on a log axis for Model A, which keeps improving, and Model B, which goes flat after 4x. At 256x the line of Model A predicts about 6.6 percent"></svg>
<figcaption>Each step to the right is 4x more compute. Model A's points lie close to a straight line, so the line can be extended to 256x before anyone trains that model. Model B's line goes flat after 4x.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-7-1-line'),svg=f.querySelector('svg'),r=f.querySelector('#s1031'),o=f.querySelector('#o1031');
const C=['1x','4x','16x','64x','256x'],A=[0,1,2,3,4].map(k=>10*Math.pow(0.9,k)),B=[10,9,8.9,8.9];
const X=k=>110+k*125,Y=e=>60+(10.5-e)*40,p1=v=>v.toFixed(1),HL=' paint-order="stroke" stroke="var(--panel)" stroke-width="4" stroke-linejoin="round"';
const M=['1x: both families start at 10.0% error.','4x: both reach 9.0%. One step cannot tell them apart.','16x: A reaches 8.1%. B reaches 8.9%, only 0.1 better for 4x the compute.','64x: A reaches 7.3%. B stays at 8.9%, so its line is flat.','256x is not trained. A\'s line predicts about 6.6%. B\'s flat line predicts no gain.'];
const sq=(x,y)=>`<rect x="${x-6}" y="${y-6}" width="12" height="12" fill="none" stroke="var(--c3)" stroke-width="2"/>`;
const dot=(x,y,fl)=>`<circle cx="${x}" cy="${y}" r="5" fill="${fl}" stroke="var(--c2)" stroke-width="2"/>`;
const pts=(V,n)=>V.slice(0,n+1).map((v,i)=>X(i)+','+Y(v).toFixed(1)).join(' ');
const draw=()=>{const k=+r.value,m=Math.min(k,3);o.textContent=C[k]+(k===4?' (predicted, not trained)':' (trained)');
let h=`<text x="8" y="22" fill="var(--ink)" font-size="15">${M[k]}</text>`;
h+=`<text x="8" y="46" fill="var(--mute)" font-size="13">error</text><circle cx="330" cy="41" r="5" fill="var(--c2)"/><text x="342" y="46" fill="var(--ink)" font-size="13">Model A</text>${sq(452,41)}<text x="466" y="46" fill="var(--ink)" font-size="13">Model B</text>`;
[7,8,9,10].forEach(e=>{h+=`<line x1="80" y1="${Y(e)}" x2="650" y2="${Y(e)}" stroke="var(--line)"/><text x="72" y="${Y(e)+5}" text-anchor="end" fill="var(--mute)" font-size="13">${e}%</text>`});
h+=`<line x1="80" y1="244" x2="650" y2="244" stroke="var(--mute)"/>`;
C.forEach((c,i)=>{h+=`<line x1="${X(i)}" y1="244" x2="${X(i)}" y2="250" stroke="var(--mute)"/><text x="${X(i)}" y="266" text-anchor="middle" fill="var(--mute)" font-size="13">${c}</text>`});
h+=`<text x="365" y="290" text-anchor="middle" fill="var(--mute)" font-size="13">compute on a log axis: each step is 4x the one before</text>`;
h+=`<polyline points="${pts(B,m)}" fill="none" stroke="var(--c3)" stroke-width="2"/><polyline points="${pts(A,m)}" fill="none" stroke="var(--c2)" stroke-width="2"/>`;
if(k===4)h+=`<line x1="${X(3)}" y1="${Y(A[3]).toFixed(1)}" x2="${X(4)}" y2="${Y(A[4]).toFixed(1)}" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 5"/>${dot(X(4),Y(A[4]).toFixed(1),'none')}<text x="622" y="212" fill="var(--c2)" font-size="13">about ${p1(A[4])}%</text><text x="622" y="228" fill="var(--c2)" font-size="13">predicted</text>`;
for(let i=0;i<=m;i++)h+=sq(X(i),Y(B[i]))+dot(X(i),Y(A[i]).toFixed(1),'var(--c2)');
if(m<=1)h+=`<text x="${X(m)+14}" y="${Y(A[m])-10}" fill="var(--ink)" font-size="13"${HL}>A and B: ${p1(A[m])}%</text>`;
else{h+=`<text x="${X(m)+14}" y="${Y(B[m])-8}" fill="var(--ink)" font-size="13"${HL}>B ${p1(B[m])}%</text>`;if(k<4)h+=`<text x="${X(m)+14}" y="${(Y(A[m])+5).toFixed(1)}" fill="var(--ink)" font-size="13"${HL}>A ${p1(A[m])}%</text>`}
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

Start at 64x and move the slider one step right. The 256x point is a prediction, made from the cheaper models on its left.

**The rule.** The usual form of a scaling law: each time resources are multiplied by a fixed factor, the error falls by about the same proportion. So error plotted against log(resources) lies close to a straight line. The line has three uses.

1. **Prediction.** Fit the line on cheap small models, then estimate a large one before paying for it.
2. **Investment.** A straight line justifies more compute. A flat line says that the money should go elsewhere.
3. **Architecture choice.** At scale, the better architecture is the one whose line stays straight longest.

A scaling law is empirical: it is measured, not proven.

**The unit: GFLOP per example.** One FLOP is one floating-point operation: one multiply or one add. A GFLOP is one billion FLOP. GFLOP per example is the compute needed to process one training example. FLOP is a count. FLOPS, with an S, is a rate: operations per second, used to rate hardware.

| Computation | Operations | FLOP |
|---|---|---|
| dot product of two lists of 64 numbers | 64 multiplies and 63 adds | about 128 |
| one DCNv2 cross layer with a full 300 x 300 table of weights (See A5.3.4) | 90,000 multiply-adds | about 180,000 |
| one rank-32 cross layer, the kind this system ships (See A5.3.6) | 19,200 multiply-adds | about 38,400 |
| one example at 100 GFLOP | | 100 billion |

So a model at 100 GFLOP per example spends more than 500,000 times the compute of the full-rank cross layer on each example. The paper says that its scaling law holds "across two orders of magnitude" of compute. One order of magnitude is a factor of 10, so two orders is a factor of 100. The measured range is 0.53 to 108 GFLOP per example, about 200 times.

**Why compute and not parameters.**

1. Most parameters of a recommendation model are in its embedding tables. An embedding table has one row of learned numbers for each ID (See A4.3.2).
2. A lookup copies one row, so it uses almost no compute.
3. In every Wukong run, the tables are fixed at 627B parameters. The compute changes about 200 times.
4. So a plot against parameters would put every run at nearly the same place. A plot against compute spreads them out.

Compute per example also does not depend on the hardware or the batch size.

**Wukong's measured line.** The paper measures quality as relative LogLoss. Log loss is the loss of a model that predicts a probability, such as the chance of a click. Lower is better (See A7.5.2). Relative LogLoss is the change in log loss against a basic DLRM model, in percent. Negative means better than that baseline. Wukong goes from -0.35 at 0.53 GFLOP to -0.76 at 108 GFLOP. That is about 0.1% better for each 4x of compute. DLRM reaches -0.37 at 31 GFLOP and -0.36 at 71 GFLOP, so its line has gone flat (See A5.7.3).

**What goes wrong.** Without a straight line, more compute is wasted. Model B's step from 16x to 64x costs 4 times the compute and buys nothing. DLRM's step from 31 to 71 GFLOP costs about 2.3 times the compute and makes relative LogLoss slightly worse (See A5.7.3). The line itself can also fail. A scaling law is a measurement, so nothing guarantees it beyond the sizes measured. And it is fitted on small models, so poor or unstable small versions make the prediction fail (See A5.7.7).

> PITFALL: Sizing a recommendation model by its parameter count. Wukong's tables hold 627B parameters in every run, so the count hardly changes while the compute changes about 200 times. For this reason the paper plots quality against compute per example.

**Same pattern elsewhere.** Language models came first. Kaplan et al. (2020) established scaling laws for them by measurement. The language-model work also plots quality against compute, and the Wukong paper uses the same unit. The paper's title claims that Wukong is a recommendation architecture that behaves like Model A. The generic principle: measure quality at several small sizes, and fund a large model only when the line through them is straight.

#### Check yourself

1. Use Model A and Model B. Walk through how a team uses the 1x, 4x, 16x and 64x results to decide whether to train larger models. What does each family's line predict?
2. A ranking team grows its embedding tables from 100B to 600B parameters by adding rows. Its compute stays at 2 GFLOP per example. A colleague calls it "a 6x bigger model". Where does it sit on a scaling-law plot, and what would you measure to test whether the architecture scales?
3. Model A's line was straight from 1x to 64x. Why might it still fail at 4,096x?

<details><summary>Answers</summary>

1. The team trains the cheap 1x, 4x, 16x and 64x versions and plots error against compute on a log axis. Model A drops 1.0, 0.9 and then 0.8 points per 4x, close to a straight line. Each 4x removes 10% of what is left, so 256x should reach about 6.6%, and a larger model is worth funding. Model B drops 1.0 point and then only 0.1. Its line is flat at 8.9%, so more compute is not expected to help, and the money should go elsewhere.
2. It has not moved on the compute axis: it is still at 2 GFLOP per example. The new rows are only looked up, and a lookup costs almost no compute. So this change says nothing about whether the architecture scales. To test that, train versions at several compute sizes, for example 4x apart, and check whether the quality line stays straight. The extra rows buy fewer hash collisions (See A5.7.2).
3. A scaling law is a measurement. Nothing guarantees that the line continues beyond the sizes measured, and 4,096x is 64 times beyond the largest measured point. DLRM shows a line that went flat: -0.37 at 31 GFLOP and -0.36 at 71 GFLOP.

</details>

*Source: core A5.7 (Scaling Laws; Why Existing Interaction Architectures Stop Scaling: measured result); qa Q145, Q146, Q148.*

### A5.7.2 Sparse vs dense scaling


**The question.** A recommendation model can grow in two places: its embedding tables, or its interaction layers and MLPs. Why did industry mostly grow the tables, and why is that not enough?

Growing the tables is cheap, but a table stores each feature on its own. No table row combines two features. So a model with many features must also grow its interaction layers, and that costs compute.

Start with what a bigger table buys. Hashing maps each ID to one row number of a table (See A3.2.2). With more IDs than rows, several IDs share a row.

> EXAMPLE: A platform has 1 billion user IDs, hashed into a table of user embeddings.
>
> | Table rows | User IDs per row, on average |
> |---|---|
> | 100 million | 10 |
> | 200 million | 5 |
> | 500 million | 2 |
> | 1 billion | 1 |

IDs that share a row get the same embedding, so the model cannot tell those users apart. This is a hash collision. With 100 million rows, about 10 users share each row. More rows means fewer users per row, and so fewer collisions.

The two ways to grow a model:

| | Sparse scaling | Dense scaling |
|---|---|---|
| What grows | embedding tables: more rows, or longer rows | interaction layers and MLPs: wider, or deeper |
| Compute per example | almost unchanged | grows with size |
| What it buys | fewer collisions, more expressive IDs | more ways to combine features |

The names follow the two parts of the model. The tables serve sparse features, which are stored as a few IDs out of a huge set (See A3.2.2). The interaction layers and MLPs are the dense part.

What each kind of growth changes for one example, step by step:

1. The embedding layer looks up one row for each feature. A lookup copies the row, so its compute is almost the same for any table size.
2. So sparse scaling adds parameters without slowing the model. Models reached trillions of parameters this way, most of them in tables.
3. The interaction layers then combine the looked-up rows, for example by multiplying pairs of them.
4. A bigger table gives each feature a better row. It adds no combination: no row holds "this user, in the evening, with this video".
5. So the ability to combine features grows only with dense scaling, and dense scaling costs compute.

Industry scaled the tables for two reasons. A lookup is cheap, so parameters grow without slowing the model. And dense scaling of existing architectures stopped paying off (See A5.7.3).

**Why combining features becomes the limit.** A foundation model is one large model trained once and reused for many products and tasks. In recommendation, it is one large ranking model shared by many products. Such a model takes many input sources at once.

| Input source | Form |
|---|---|
| behaviour sequences from several products, such as watch history and ad clicks | sequences of IDs |
| post text and thumbnails | text and image embeddings |
| follow graph | IDs of followed accounts |
| context: time, device, location | small dense features |

More sources means more features. The paper's internal dataset has 720 features. Criteo, one of the public datasets in the paper, has 39. With n features there are n x (n - 1) / 2 pairs of features:

- 39 features give 39 x 38 / 2 = 741 pairs.
- 720 features give 720 x 719 / 2 = 258,840 pairs.

The feature count grew about 18 times, and the pair count about 350 times. The pair count grows with the square of the feature count.

<figure class="viz" id="viz-A5-7-2-pairs">
<div class="ctl"><label for="s1032">Features</label><input type="range" id="s1032" min="39" max="720" step="1" value="39"><output id="o1032"></output></div>
<svg viewBox="0 0 700 220" role="img" aria-label="Number of features and number of feature pairs as two bars, each scaled to its value at 720 features. The pair count grows with the square of the feature count"></svg>
<figcaption>Move the slider from Criteo's 39 features to the internal dataset's 720. The feature bar grows about 18 times. The pair bar grows about 350 times, because the pair count grows with the square of the feature count.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-7-2-pairs'),svg=f.querySelector('svg'),r=f.querySelector('#s1032'),o=f.querySelector('#o1032');
const W=520,x0=120,P=n=>n*(n-1)/2,PM=P(720),P0=P(39),fmt=v=>v.toLocaleString('en-US');
const bar=(y,w,col,lab)=>{const ww=Math.max(w,1.5),inside=ww>430;return `<rect x="${x0}" y="${y}" width="${ww.toFixed(1)}" height="28" rx="3" fill="${col}" fill-opacity="0.35" stroke="${col}"/><text x="${(inside?x0+ww-8:x0+ww+8).toFixed(1)}" y="${y+19}" text-anchor="${inside?'end':'start'}" fill="var(--ink)" font-size="14">${lab}</text>`};
const draw=()=>{const n=+r.value,p=P(n);o.textContent=n+' features'+(n===39?' (Criteo)':n===720?' (internal dataset)':'');
svg.innerHTML=`<text x="8" y="22" fill="var(--ink)" font-size="15" font-weight="700">n features give n x (n - 1) / 2 pairs</text>
<text x="8" y="63" fill="var(--ink)" font-size="14">features</text>${bar(44,W*n/720,'var(--c1)',fmt(n))}
<text x="8" y="111" fill="var(--ink)" font-size="14">pairs</text>${bar(92,W*p/PM,'var(--c2)',fmt(p))}
<text x="8" y="156" fill="var(--ink)" font-size="14">${n} x ${n-1} / 2 = ${fmt(p)} pairs.</text>
<text x="8" y="180" fill="var(--ink)" font-size="14">Against Criteo's 39 features: ${(n/39).toFixed(1)}x the features, ${(p/P0).toFixed(1)}x the pairs.</text>
<text x="8" y="206" fill="var(--mute)" font-size="13">Each bar's full width is its value at 720 features: 720 features and 258,840 pairs.</text>`};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

A pattern can also span several sources. For example, a user watches cooking videos in the evening and clicked a kitchenware ad yesterday. So a cooking video with a product tag fits now. That pattern combines features from two products and from the context.

**The rule.** Sparse scaling stores each feature better. Dense scaling combines features. With hundreds of features from many sources, the possible combinations grow with the square of the feature count. So the interaction part of the model must grow, and that is dense scaling.

**What goes wrong.** A team that only grows its tables keeps adding parameters, while its model combines features exactly as before. At 720 features, the same interaction capacity faces 258,840 pairs instead of 741. The paper isolates dense scaling in its own experiments. Every Wukong run keeps the tables fixed at 627B parameters, so its scaling line comes from dense scaling alone.

> KEY: A bigger embedding table stores each feature better, at almost no compute. It never combines two features. With 720 features there are 258,840 pairs to combine, about 350 times Criteo's 741. So the interaction layers must grow.

#### Check yourself

1. Use the 1 billion user IDs and the table of 100 million rows. Walk through what growing the table to 1 billion rows buys, and what it leaves unchanged.
2. An online store's ranking model adds product text, product images and browsing on a second app. It grows from 40 features to 400. By what factor do the feature pairs grow, and which part of the model must grow?
3. If tables never combine features, why did industry grow them for years?

<details><summary>Answers</summary>

1. With 100 million rows, about 10 users share each row. They share one embedding, so the model cannot tell them apart. With 1 billion rows, each row holds 1 ID on average. Hashing still puts some IDs in the same row, but collisions become rarer. The compute per example hardly changes, because a lookup copies one row whatever the table size. The ability to combine features does not change, because the interaction layers are the same.
2. 40 features give 40 x 39 / 2 = 780 pairs, and 400 features give 400 x 399 / 2 = 79,800. That is about 102 times more pairs for 10 times more features. The interaction layers must grow, which is dense scaling, because no table row combines two features.
3. Two reasons. A lookup costs almost no compute, so parameters can grow without slowing the model. And dense scaling of existing architectures stopped paying off. DLRM's relative LogLoss was -0.37 at 31 GFLOP and -0.36 at 71 GFLOP (See A5.7.3).

</details>

*Source: core A5.7 (Sparse Scaling vs Dense Scaling; Why GFLOP/example rather than parameters); qa Q147, Q149.*

### A5.7.3 Why existing interaction architectures stop scaling


**The question.** Dense scaling means growing the interaction layers and MLPs. What goes wrong when DLRM or DCNv2 is made bigger?

DLRM multiplies features only once, in pairs. So every interaction of three or more features must come from an MLP. An MLP builds a product out of flat pieces. Growing that MLP gives smaller and smaller gains. Bigger versions of DCNv2 and of two other rankers became unstable or ran out of memory.

DLRM is the baseline of the paper's comparisons. It works in four steps.

1. Sparse features become embeddings by table lookup.
2. Dense features, such as counts, become one more embedding through a small MLP, called the bottom MLP.
3. The interaction layer takes the dot product of every pair of embeddings. A dot product multiplies two lists position by position and adds the results (See A5.1.3). Each pair score is one interaction of order 2: two features multiplied together.
4. The pair scores and the dense embedding go into the top MLP, which outputs the prediction.

Step 3 is a factorization machine (FM). An FM scores each pair of features by the dot product of their embeddings. Each feature has one embedding, which all of its pairs share. DeepFM, the simpler ranker of A5.3.10, also has a single FM. So its explicit interactions also stop at order 2 (See A5.3.10).

> EXAMPLE: Three features of one request: the user likes sports (u), the video is about sports (v), and it is evening (t).
>
> | DLRM computes | DLRM never computes |
> |---|---|
> | u.v, u.t and v.t | u x v x t |

No pair score is multiplied again. Suppose the triple matters: sports fans watch sports videos in the evening. Then the top MLP must rebuild u x v x t from the three pair scores. An MLP can only approximate a product.

**Why an MLP learns products poorly.**

1. One ReLU neuron computes ReLU(w1 a + w2 b + c): a weighted sum of its inputs, cut at 0 (See B1.2.1). So its output is made of flat pieces, and so is the output of a network of such neurons.
2. A product such as a x b is curved. Flat pieces can only approach a curve.
3. Take the simplest product, a x a, for a between 0 and 1. Straight pieces leave a gap. The largest gap is 0.25 with 1 piece, about 0.016 with 4 pieces and 0.0025 with 10. That is one product of one input. A dot product of two 64-number embeddings holds 64 products, and order 3 multiplies again. So the number of pieces needed grows fast.
4. The MLP finds its pieces by gradient descent, separately for each combination of features. Most combinations are rare, so they give few examples to learn from. An FM reuses each feature's embedding in all of that feature's pairs. So a rare pair still gets a sensible score.

<figure class="viz" id="viz-A5-7-3-pieces">
<div class="ctl"><label for="s1033">Straight pieces</label><input type="range" id="s1033" min="1" max="10" step="1" value="1"><output id="o1033"></output></div>
<svg viewBox="0 0 700 290" role="img" aria-label="The curve a times a on the interval from 0 to 1, approximated by straight pieces. The shaded gap between the curve and the pieces shrinks as pieces are added"></svg>
<figcaption>Magenta: the product a x a. Blue: straight pieces through equally spaced points of the curve, the kind of shape a ReLU network builds. The shaded area is the gap. More pieces need more neurons.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-7-3-pieces'),svg=f.querySelector('svg'),r=f.querySelector('#s1033'),o=f.querySelector('#o1033');
const X=a=>70+a*340,Y=v=>260-v*220;
const pts=s=>s.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ');
const draw=()=>{const p=+r.value,g=1/(4*p*p),am=1/(2*p);o.textContent=p+(p===1?' piece':' pieces');
const cur=[];for(let i=0;i<=100;i++){const a=i/100;cur.push([X(a),Y(a*a)])}
const ch=[];for(let i=0;i<=p;i++){const a=i/p;ch.push([X(a),Y(a*a)])}
let h=`<polygon points="${pts(ch)} ${pts(cur.slice().reverse())}" fill="var(--c3)" fill-opacity="0.3" stroke="none"/>`;
h+=`<line x1="70" y1="260" x2="420" y2="260" stroke="var(--mute)"/><line x1="70" y1="260" x2="70" y2="30" stroke="var(--mute)"/>`;
[0,0.5,1].forEach(v=>{h+=`<text x="${X(v)}" y="280" text-anchor="middle" fill="var(--mute)" font-size="13">${v}</text><text x="60" y="${Y(v)+5}" text-anchor="end" fill="var(--mute)" font-size="13">${v}</text>`});
h+=`<text x="430" y="265" fill="var(--mute)" font-size="13">a</text>`;
h+=`<polyline points="${pts(cur)}" fill="none" stroke="var(--c2)" stroke-width="2.5"/><polyline points="${pts(ch)}" fill="none" stroke="var(--c1)" stroke-width="2"/>`;
h+=`<line x1="${X(am).toFixed(1)}" y1="${Y(am*am).toFixed(1)}" x2="${X(am).toFixed(1)}" y2="${(Y(am*am)-g*220).toFixed(1)}" stroke="var(--ink)" stroke-width="1.5"/>`;
h+=`<text x="460" y="60" fill="var(--ink)" font-size="15" font-weight="700">${p} straight ${p===1?'piece':'pieces'}</text>
<text x="460" y="88" fill="var(--ink)" font-size="14">largest gap: ${g.toPrecision(2)}</text>
<text x="460" y="110" fill="var(--mute)" font-size="13">at the middle of each piece</text>
<line x1="460" y1="150" x2="490" y2="150" stroke="var(--c2)" stroke-width="2.5"/><text x="498" y="155" fill="var(--ink)" font-size="13">a x a, the product</text>
<line x1="460" y1="176" x2="490" y2="176" stroke="var(--c1)" stroke-width="2"/><text x="498" y="181" fill="var(--ink)" font-size="13">straight pieces</text>
<rect x="460" y="194" width="30" height="12" fill="var(--c3)" fill-opacity="0.3"/><text x="498" y="205" fill="var(--ink)" font-size="13">the gap</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

The black line marks the largest gap. Each extra piece makes the gap smaller, but only one product of one input is being imitated here.

One case is easy. With inputs that are only 0 or 1, "a AND b" is one neuron: ReLU(a + b - 1). It outputs 1 only when both inputs are 1. Embeddings hold continuous numbers, so this case does not apply to them.

Two papers measured the problem. Beutel et al. 2018 ("Latent Cross") showed that MLPs need far more capacity to learn multiplicative relations. Rendle et al. 2020 measured it in collaborative filtering, as the end of this topic shows.

**What the paper measured.** The paper grew each architecture and measured relative LogLoss against a basic DLRM, in its Table 5. Negative is better (See A5.7.1).

| Model | How it was grown | Outcome |
|---|---|---|
| DLRM | wider top MLP | -0.37 at 31 GFLOP, -0.36 at 71: flat |
| DCNv2 | wider MLP | -0.43, then the loss explodes |
| DCNv2 | larger cross network | no quality gain |
| AutoInt+ | larger attention and DNN | the loss explodes at the largest size |
| MaskNet | more blocks | out of memory |
| Wukong | its five size settings (See A5.7.7) | -0.35 at 0.53 GFLOP to -0.76 at 108: about 0.1% per 4x |

"The loss explodes" means that the training loss becomes very large and training fails. "Out of memory" means that the model no longer fits in memory. AutoInt+ combines attention layers with a DNN, a deep neural network (See A5.3.10). MaskNet is another ranker, grown here by adding blocks.

<figure class="viz" id="viz-A5-7-3-table5">
<svg viewBox="0 0 700 300" role="img" aria-label="Relative LogLoss against GFLOP per example on a log axis. Wukong improves from minus 0.35 at 0.53 GFLOP to minus 0.76 at 108 GFLOP. DLRM is minus 0.37 at 31 GFLOP and minus 0.36 at 71 GFLOP">
<text x="8" y="22" font-size="14" font-weight="700" fill="var(--ink)">Relative LogLoss against a basic DLRM: lower is better</text>
<g stroke="var(--line)"><line x1="100" y1="50" x2="640" y2="50"/><line x1="100" y1="100" x2="640" y2="100"/><line x1="100" y1="150" x2="640" y2="150"/><line x1="100" y1="200" x2="640" y2="200"/><line x1="100" y1="250" x2="640" y2="250"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="end"><text x="92" y="55">0</text><text x="92" y="105">-0.2</text><text x="92" y="155">-0.4</text><text x="92" y="205">-0.6</text><text x="92" y="255">-0.8</text></g>
<line x1="100" y1="262" x2="640" y2="262" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="100" y1="258" x2="100" y2="266"/><line x1="230" y1="258" x2="230" y2="266"/><line x1="360" y1="258" x2="360" y2="266"/><line x1="490" y1="258" x2="490" y2="266"/><line x1="620" y1="258" x2="620" y2="266"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="100" y="281">0.1</text><text x="230" y="281">1</text><text x="360" y="281">10</text><text x="490" y="281">100</text><text x="620" y="281">1000</text><text x="370" y="298">GFLOP per example, log axis</text></g>
<line x1="194.2" y1="137.5" x2="494.3" y2="240" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 5"/>
<line x1="423.9" y1="142.5" x2="470.7" y2="140" stroke="var(--c1)" stroke-width="2"/>
<circle cx="194.2" cy="137.5" r="5" fill="var(--c2)"/><circle cx="494.3" cy="240" r="5" fill="var(--c2)"/>
<circle cx="423.9" cy="142.5" r="5" fill="var(--c1)"/><circle cx="470.7" cy="140" r="5" fill="var(--c1)"/>
<g font-size="13">
<text x="200" y="124" fill="var(--c2)">Wukong, 0.53 GFLOP: -0.35</text>
<text x="506" y="222" fill="var(--c2)">Wukong, 108 GFLOP: -0.76</text>
<text x="506" y="238" fill="var(--c2)">about 0.1% better per 4x</text>
<text x="420" y="112" fill="var(--c1)">DLRM, flat:</text>
<text x="420" y="128" fill="var(--c1)">-0.37 at 31, -0.36 at 71 GFLOP</text>
</g>
</svg>
<figcaption>The dashed line joins Wukong's smallest and largest internal models; the sizes between them are not drawn. DLRM is flat from 31 to 71 GFLOP. The DCNv2, AutoInt+ and MaskNet outcomes are in the table above.</figcaption>
</figure>

**The rule.** DLRM computes order 2 once, and everything higher must come from its top MLP. The MLP builds products out of flat pieces, so each increase in its size buys less. The other rankers did not keep improving either. When grown, they went flat, became unstable, or ran out of memory. Only Wukong's line kept improving up to 108 GFLOP.

**How DCNv2 differs.** DCNv2 does build higher orders. Each cross layer multiplies by the input once, so 6 layers reach order 7 (See A5.3.5). Its results in Table 5 show a different problem. A wider MLP made its loss explode, and a larger cross network gave no gain.

**What goes wrong.** A team that grows DLRM's top MLP from 31 to 71 GFLOP pays about 2.3 times the compute. Its relative LogLoss changes from -0.37 to -0.36, so the extra compute buys nothing.

> PITFALL: Concluding that MLPs are useless in a ranker. Wukong uses MLPs too. Its FM does the multiplying, and its MLPs only turn the FM's results into new embeddings (See A5.7.4).

**Same pattern elsewhere.** The same result appears in collaborative filtering. Rendle et al. 2020, "Neural Collaborative Filtering vs. Matrix Factorization Revisited", showed that an MLP struggles to learn even a plain dot product. The generic principle: a model learns a product of features more easily when multiplication is one of its built-in operations.

#### Check yourself

1. Walk through why DLRM's top MLP needs many neurons to represent u x v x t. Use the gaps of the a x a approximation.
2. A job site's ranker takes the dot product of every pair of feature embeddings once, then runs a top MLP. The team finds that "senior candidate AND remote job AND same time zone" predicts applications. Where must that three-way interaction come from, and why is it learned inefficiently?
3. With inputs of only 0 and 1, one ReLU neuron computes AND exactly. Why does that not help DLRM's top MLP?

<details><summary>Answers</summary>

1. DLRM computes only u.v, u.t and v.t, and it never multiplies them again. So the top MLP must build u x v x t itself. Its ReLU neurons make flat pieces, and a product is curved. Even a x a on [0, 1] leaves a largest gap of 0.25 with 1 piece, about 0.016 with 4 and 0.0025 with 10. A product of three features needs more pieces still. The MLP must learn them for each combination, from few examples when the combination is rare.
2. From the top MLP, because the single FM layer gives only pairs. This is DLRM's design, so its explicit interactions stop at order 2. The MLP approximates the three-way product with flat ReLU pieces, so it needs many neurons. It must also learn them from the rows where all three conditions hold, and those rows are rare.
3. ReLU(a + b - 1) is exact only when a and b are 0 or 1. The top MLP reads dot products of embeddings, and those are continuous numbers. For continuous inputs a product is curved, and flat pieces can only approximate it.

</details>

*Source: core A5.7 (Why Existing Interaction Architectures Stop Scaling); core A5.3 (Strategy 4: A Simpler Architecture); qa Q149, Q150, Q151.*

### A5.7.4 Architecture: the interaction layer


**The question.** How is one Wukong layer built, and what does each step produce, in counted numbers? And why does Wukong keep its input as a table of feature embeddings instead of one long list?

One Wukong layer runs two blocks in parallel on a table of n feature embeddings. The Factorization Machine Block (FMB) multiplies every pair of embeddings and turns the results into nF new embeddings. The Linear Compression Block (LCB) makes nL weighted sums of the input embeddings. The layer joins the two outputs, adds its input back, and normalizes.

**The input: one embedding per feature.** A categorical feature is a list with one slot per possible value. A slot set to 1 is called hot. A one-hot feature has exactly one hot slot, so it holds one value. A multi-hot feature has several hot slots, so it holds a set of values.

> EXAMPLE: The vocabulary is [comedy, sports, news, music, cooking].
>
> | Feature | Kind | List |
> |---|---|---|
> | video category = sports | one-hot | [0, 1, 0, 0, 0] |
> | liked categories = sports and music | multi-hot | [0, 1, 0, 1, 0] |

The embedding layer turns a multi-hot feature into one embedding in three steps.

1. Each slot owns one row of an embedding table.
2. The embedding layer looks up the row of every hot slot: row(sports) = [0.2, 0.1, 0.0, 0.5] and row(music) = [0.0, 0.3, 0.4, 0.1].
3. It pools the rows into one embedding, usually by sum: [0.2, 0.4, 0.4, 0.6].

The system stores only the hot slots, here sports and music, because a full list can have billions of slots. That is why these are called sparse features (See A3.2.2). The watch-history input of the two-tower model is the same operation, with a mean instead of a sum (See A4.3.3).

**The input is a table, not a long list.** Call the input X_0. It has n rows, one embedding per feature, and d columns, the numbers inside each embedding. Wukong keeps this table. DCN flattens the same numbers into one list of n x d numbers.

> EXAMPLE: Three features, with d = 2.
>
> | Row | Number 1 | Number 2 |
> |---|---|---|
> | user | 0.2 | 0.5 |
> | video | 0.4 | 0.1 |
> | time | 0.3 | 0.3 |
>
> Wukong reads 3 rows of 2 numbers. DCN reads one list: [0.2, 0.5, 0.4, 0.1, 0.3, 0.3].

The shape decides what counts as one unit. Wukong's FM takes the dot product of every pair of rows, so one interaction is one pair of features. This is called embedding-wise interaction. DCN's cross layer works number by number, so its interactions are between single numbers. This is called element-wise interaction.

For the example, the FM's pair table holds the dot product of every pair of rows. For user and video, it is 0.2 x 0.4 + 0.5 x 0.1 = 0.13.

| | user | video | time |
|---|---|---|---|
| user | 0.29 | 0.13 | 0.21 |
| video | 0.13 | 0.17 | 0.15 |
| time | 0.21 | 0.15 | 0.18 |

The choice of unit sets the cost. At n = 100 and d = 160:

- A DCN-style layer multiplies its 16,000 numbers by a 16,000 x 16,000 table of weights. That is about 256 million multiplies per layer.
- Wukong's FM computes 100 x 100 dot products of 160 numbers each. That is about 1.6 million multiplies, 160 times fewer.

The cost of the choice: Wukong gives up direct crosses between individual numbers. In return, its interactions are cheap enough to stack many layers.

<figure class="viz" id="viz-A5-7-4-units">
<svg viewBox="0 0 700 290" role="img" aria-label="Left: Wukong treats each of the three rows user, video and time as one unit and computes a three by three table of pair dot products. Right: DCN flattens the same six numbers and multiplies them by a six by six table of weights. Bottom: the costs at n equal to 100 and d equal to 160">
<defs><marker id="arr-10-3-4u" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<line x1="356" y1="8" x2="356" y2="196" stroke="var(--line)"/>
<line x1="8" y1="204" x2="692" y2="204" stroke="var(--line)"/>
<text x="8" y="22" font-size="14" font-weight="700" fill="var(--ink)">Wukong: one row is one unit</text>
<text x="368" y="22" font-size="14" font-weight="700" fill="var(--ink)">DCN: one number is one unit</text>
<g font-size="13" fill="var(--ink)"><text x="8" y="65">user</text><text x="8" y="97">video</text><text x="8" y="129">time</text></g>
<g fill="var(--soft)" stroke="var(--line)">
<rect x="62" y="48" width="50" height="24" rx="3"/><rect x="116" y="48" width="50" height="24" rx="3"/>
<rect x="62" y="80" width="50" height="24" rx="3"/><rect x="116" y="80" width="50" height="24" rx="3"/>
<rect x="62" y="112" width="50" height="24" rx="3"/><rect x="116" y="112" width="50" height="24" rx="3"/>
<rect x="214" y="48" width="42" height="24" rx="3"/><rect x="260" y="48" width="42" height="24" rx="3"/><rect x="306" y="48" width="42" height="24" rx="3"/>
<rect x="214" y="80" width="42" height="24" rx="3"/><rect x="260" y="80" width="42" height="24" rx="3"/><rect x="306" y="80" width="42" height="24" rx="3"/>
<rect x="214" y="112" width="42" height="24" rx="3"/><rect x="260" y="112" width="42" height="24" rx="3"/><rect x="306" y="112" width="42" height="24" rx="3"/>
</g>
<g fill="none" stroke="var(--c2)" stroke-width="2"><rect x="58" y="45" width="112" height="30" rx="5"/><rect x="58" y="77" width="112" height="30" rx="5"/><rect x="58" y="109" width="112" height="30" rx="5"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="87" y="65">0.2</text><text x="141" y="65">0.5</text><text x="87" y="97">0.4</text><text x="141" y="97">0.1</text><text x="87" y="129">0.3</text><text x="141" y="129">0.3</text>
<text x="235" y="40">user</text><text x="281" y="40">video</text><text x="327" y="40">time</text>
<text x="235" y="65">0.29</text><text x="281" y="65">0.13</text><text x="327" y="65">0.21</text>
<text x="235" y="97">0.13</text><text x="281" y="97">0.17</text><text x="327" y="97">0.15</text>
<text x="235" y="129">0.21</text><text x="281" y="129">0.15</text><text x="327" y="129">0.18</text>
<text x="190" y="84">FM</text>
</g>
<path d="M176 92 H206" stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-10-3-4u)"/>
<text x="8" y="168" font-size="13" fill="var(--ink)">FM: 3 x 3 = 9 pair scores, 2 multiplies each:</text>
<text x="8" y="188" font-size="13" fill="var(--ink)">18 multiplies</text>
<g fill="var(--soft)" stroke="var(--c1)" stroke-width="1.5">
<rect x="368" y="48" width="48" height="24" rx="3"/><rect x="422" y="48" width="48" height="24" rx="3"/><rect x="476" y="48" width="48" height="24" rx="3"/><rect x="530" y="48" width="48" height="24" rx="3"/><rect x="584" y="48" width="48" height="24" rx="3"/><rect x="638" y="48" width="48" height="24" rx="3"/>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="392" y="65">0.2</text><text x="446" y="65">0.5</text><text x="500" y="65">0.4</text><text x="554" y="65">0.1</text><text x="608" y="65">0.3</text><text x="662" y="65">0.3</text></g>
<g fill="var(--soft)" stroke="var(--line)">
<rect x="368" y="86" width="13" height="13"/><rect x="384" y="86" width="13" height="13"/><rect x="400" y="86" width="13" height="13"/><rect x="416" y="86" width="13" height="13"/><rect x="432" y="86" width="13" height="13"/><rect x="448" y="86" width="13" height="13"/>
<rect x="368" y="102" width="13" height="13"/><rect x="384" y="102" width="13" height="13"/><rect x="400" y="102" width="13" height="13"/><rect x="416" y="102" width="13" height="13"/><rect x="432" y="102" width="13" height="13"/><rect x="448" y="102" width="13" height="13"/>
<rect x="368" y="118" width="13" height="13"/><rect x="384" y="118" width="13" height="13"/><rect x="400" y="118" width="13" height="13"/><rect x="416" y="118" width="13" height="13"/><rect x="432" y="118" width="13" height="13"/><rect x="448" y="118" width="13" height="13"/>
<rect x="368" y="134" width="13" height="13"/><rect x="384" y="134" width="13" height="13"/><rect x="400" y="134" width="13" height="13"/><rect x="416" y="134" width="13" height="13"/><rect x="432" y="134" width="13" height="13"/><rect x="448" y="134" width="13" height="13"/>
<rect x="368" y="150" width="13" height="13"/><rect x="384" y="150" width="13" height="13"/><rect x="400" y="150" width="13" height="13"/><rect x="416" y="150" width="13" height="13"/><rect x="432" y="150" width="13" height="13"/><rect x="448" y="150" width="13" height="13"/>
<rect x="368" y="166" width="13" height="13"/><rect x="384" y="166" width="13" height="13"/><rect x="400" y="166" width="13" height="13"/><rect x="416" y="166" width="13" height="13"/><rect x="432" y="166" width="13" height="13"/><rect x="448" y="166" width="13" height="13"/>
</g>
<g font-size="13" fill="var(--ink)"><text x="480" y="110">a 6 x 6 table of weights</text><text x="480" y="130">multiplies the 6 numbers:</text><text x="480" y="150">36 multiplies per layer</text></g>
<text x="8" y="228" font-size="13" font-weight="700" fill="var(--ink)">At n = 100 and d = 160, per layer:</text>
<text x="8" y="252" font-size="13" fill="var(--ink)">Wukong FM: 100 x 100 dot products of 160 numbers = about 1.6 million multiplies</text>
<text x="8" y="276" font-size="13" fill="var(--ink)">DCN style: 16,000 numbers times 16,000 x 16,000 weights = about 256 million, 160 times more</text>
</svg>
<figcaption>The same six numbers, read two ways. Wukong treats each magenta row as one unit, and the pair table's rows and columns are user, video and time. DCN treats each blue number as one unit, so its table of weights grows with the square of all the numbers.</figcaption>
</figure>

**The layer.** The paper writes one layer as:

```
X_{i+1} = LN( concat( FMB_i(X_i), LCB_i(X_i) ) + X_i )
```

1. The FMB and the LCB both read the same input X_i, in parallel.
2. concat stacks their output rows into one table.
3. "+ X_i" adds the layer's input back. This is a residual connection, as in DCNv2's cross layer (See A5.3.4).
4. LN is LayerNorm, which normalizes the numbers of each sample (See B1.3.3).

**The Factorization Machine Block.** The paper writes it as:

```
FMB(X_i) = reshape( MLP( LN( flatten( FM(X_i) ) ) ) )
```

| Step | Input | Output | Example: n = 3, d = 2, nF = 2 |
|---|---|---|---|
| FM: dot product of every pair of rows | n x d | n x n pair scores | 3 x 2 -> 3 x 3 |
| flatten | the n x n table | one list of n x n numbers | 9 numbers |
| LN | the list | the same list, normalized | 9 numbers |
| MLP | the list | nF x d numbers | 4 numbers |
| reshape | nF x d numbers | nF rows of d numbers | 2 x 2 |

The three parts have different jobs.

1. The FM creates the interactions. Each pair score multiplies two features.
2. The MLP turns the pair scores into nF new embeddings. Each new embedding can draw on all the pair scores. The MLP transforms interaction results, so it does not have to discover the interactions itself.
3. The reshape restores the table form: nF rows of d numbers. So the next layer's FM can take dot products of these rows again. So the layers can be stacked.

nF is the number of embeddings that the FMB outputs. It is a hyperparameter: a setting chosen before training. Each of the nF embeddings is one learned summary of interaction results. A larger nF keeps more interactions and costs more compute.

**The Linear Compression Block.** The paper writes it as:

```
LCB(X_i) = W_L X_i        # W_L: nL rows and n_i columns; output: nL x d
```

The LCB is one linear layer with no activation. Each output embedding is a weighted sum of whole input embeddings: one weight multiplies all d numbers of one input embedding.

> EXAMPLE: Three input embeddings, e1 = [1, 0], e2 = [0, 1] and e3 = [2, 2], and two LCB outputs.
>
> | Output | Weighted sum | Result |
> |---|---|---|
> | new1 | 0.5 e1 + 0.5 e2 | [0.5, 0.5] |
> | new2 | 1.0 e3 - 1.0 e1 | [1.0, 2.0] |

The LCB has three jobs.

1. It keeps the interaction order unchanged. A weighted sum of order-2 terms is still order 2, so lower orders survive into the next layer (See A5.7.6).
2. It compresses. Hundreds of input embeddings can become 32. The next FM's cost grows with the square of the number of embeddings, so every later layer gets cheaper. The paper calls the resulting shape a pyramid.
3. It gives the next FM low-order inputs. So that FM can produce in-between orders (See A5.7.6).

| | FMB | LCB |
|---|---|---|
| Operation | pair dot products, then an MLP | weighted sums |
| Activation | yes, inside the MLP | none |
| Interaction order | doubles | unchanged |
| Output | nF x d | nL x d |

> PITFALL: Calling the LCB a small DNN. A DNN, a deep neural network, has several layers with nonlinear activations. The LCB is one linear layer with no activation. It mixes whole embeddings and never multiplies them.

**Shapes through one layer.** Take n = 100 feature embeddings of d = 160 numbers each, and nF = nL = 32.

| Step | Input | Output |
|---|---|---|
| FM | 100 x 160 | 100 x 100 pair scores |
| flatten, LN | 100 x 100 | a list of 10,000 numbers |
| MLP | 10,000 numbers | 5,120 numbers |
| reshape | 5,120 numbers | 32 x 160 |
| LCB | 100 x 160 | 32 x 160 |
| concat | 32 x 160 and 32 x 160 | 64 x 160 |
| add the residual, LN | 64 x 160, plus the input compressed to 64 rows | 64 x 160 |

<figure class="viz" id="viz-A5-7-4-layer">
<svg viewBox="0 0 720 310" role="img" aria-label="One Wukong layer. The input of 100 by 160 feeds two blocks. The FMB computes 100 by 100 pair scores, flattens them to 10,000 numbers, maps them with an MLP to 5,120 numbers and reshapes them to 32 by 160. The LCB makes 32 weighted sums, 32 by 160. Concat gives 64 by 160, and the residual and LayerNorm give the output of 64 by 160">
<defs><marker id="arr-10-3-4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker><marker id="arr-10-3-4b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c3)"/></marker></defs>
<text x="128" y="22" font-size="14" font-weight="700" fill="var(--c2)">FMB: Factorization Machine Block</text>
<text x="128" y="206" font-size="14" font-weight="700" fill="var(--c4)">LCB: Linear Compression Block</text>
<rect x="8" y="118" width="92" height="64" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<g fill="var(--c2)" fill-opacity="0.1" stroke="var(--c2)"><rect x="128" y="32" width="110" height="56" rx="8"/><rect x="250" y="32" width="94" height="56" rx="8"/><rect x="356" y="32" width="96" height="56" rx="8"/><rect x="464" y="32" width="96" height="56" rx="8"/></g>
<rect x="128" y="214" width="432" height="56" rx="8" fill="var(--c4)" fill-opacity="0.1" stroke="var(--c4)"/>
<rect x="596" y="118" width="116" height="64" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="596" y="214" width="116" height="56" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="54" y="144">input X_i</text><text x="54" y="164">100 x 160</text>
<text x="183" y="52">FM: dot product</text><text x="183" y="68">of every pair</text><text x="183" y="84">-> 100 x 100</text>
<text x="297" y="52">flatten, LN</text><text x="297" y="68">-> 10,000</text><text x="297" y="84">numbers</text>
<text x="404" y="52">MLP</text><text x="404" y="68">-> 5,120</text><text x="404" y="84">numbers</text>
<text x="512" y="58">reshape</text><text x="512" y="76">-> 32 x 160</text>
<text x="344" y="238">32 weighted sums of the 100 input rows</text><text x="344" y="258">-> 32 x 160</text>
<text x="654" y="144">concat</text><text x="654" y="164">64 x 160</text>
<text x="654" y="238">+ residual, LN</text><text x="654" y="258">out: 64 x 160</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-10-3-4)">
<path d="M100 140 H114 V60 H125"/><path d="M100 160 H114 V242 H125"/>
<path d="M238 60 H247"/><path d="M344 60 H353"/><path d="M452 60 H461"/>
<path d="M560 60 H654 V115"/><path d="M560 242 H578 V150 H593"/><path d="M654 182 V211"/>
</g>
<path d="M54 182 V294 H654 V273" stroke="var(--c3)" stroke-width="2" fill="none" stroke-dasharray="6 4" marker-end="url(#arr-10-3-4b)"/>
<text x="140" y="288" font-size="13" fill="var(--c3)">residual: the input, compressed to 64 rows when n is not 64</text>
</svg>
<figcaption>One Wukong layer with the basic FM, at n = 100, d = 160 and nF = nL = 32. Only the FM multiplies features. The LCB and the dashed residual pass rows forward without multiplying them.</figcaption>
</figure>

The output has nF + nL = 64 rows, and 64 becomes the next layer's n. The embedding length d = 160 never changes. Only the number of embeddings changes. The residual needs its own compression only when n differs from nF + nL. That usually happens only at layer 1, so every later layer is 64 x 160 in and 64 x 160 out. The next topic replaces the 100 x 100 step with a cheaper one (See A5.7.5).

**The rule.** A Wukong layer reads n embeddings of d numbers and writes nF + nL embeddings of d numbers. The FMB is the only part that multiplies features. The LCB and the residual pass rows forward without multiplying them.

**What goes wrong.**

- Without the reshape, the FMB would output a flat list. The next FM would have no rows to dot, so the layers could not be stacked.
- Without compression, the next FM's pair table grows with the square of the row count. It has 10,000 entries for 100 rows, against 4,096 for 64 rows.
- The embedding-wise choice gives up direct crosses between individual numbers.

**How it relates to DLRM and DCNv2.** DLRM's interaction layer is one FM. Wukong is DLRM's FM, stacked: the FM's results become new embeddings, and the next FM dots those. DCNv2's cross layer also keeps a residual (See A5.3.4). But DCNv2 works on 300 single numbers, and Wukong works on whole embeddings.

**Same pattern elsewhere.** An FM layer can also run inside one tower of a two-tower retrieval model. It crosses only that tower's own features, so the video vectors can still be computed in advance (See A4.3.4).

#### Check yourself

1. Walk through one layer with n = 100, d = 160 and nF = nL = 32. Give the shape after each step, and name the step that creates new interactions.
2. A job site's model has three feature embeddings: candidate [1, 0], job [1, 1] and city [0, 2]. Compute the FM's pair table. Then compute the LCB output 0.5 candidate + 0.5 job.
3. A teammate removes the reshape step from the FMB. What can the next layer no longer do?

<details><summary>Answers</summary>

1. The FM takes the dot product of every pair of the 100 rows, which gives a 100 x 100 table of pair scores. Flatten and LN give a list of 10,000 numbers. The MLP maps it to 5,120 numbers, and the reshape makes them 32 x 160. In parallel, the LCB makes 32 weighted sums: 32 x 160. Concat gives 64 x 160, and the residual and LN keep it 64 x 160. Only the FM creates new interactions.
2. Each entry is a dot product. Candidate with job is 1 x 1 + 0 x 1 = 1. The pair table has three rows, with columns candidate, job and city. Candidate: 1, 1 and 0. Job: 1, 2 and 2. City: 0, 2 and 4. The LCB output is 0.5 x [1, 0] + 0.5 x [1, 1] = [1.0, 0.5].
3. Its FM. Without the reshape, the FMB outputs a flat list of nF x d numbers, with no rows. The next FM takes dot products of rows, so it has nothing to pair, and the layers cannot be stacked.

</details>

*Source: core A5.7 (Embedding layer and the input shape; The interaction layer; Shapes through one full layer); core A4.3 (What Can Be Crossed Inside a Two-Tower Model); qa Q150, Q153, Q154, Q155, Q156, Q157, Q161; review R02 #7.*

### A5.7.5 Optimized FM and the attentive projection


**The question.** The basic FM writes a table of n x n pair scores, so the table grows with the square of n. How does the optimized FM keep it affordable? And what does it mean to make the projection Y "attentive"?

The optimized FM first mixes the n rows into k summary rows. Then it takes the dot product of every row with every summary. So it outputs n x k numbers instead of n x n. An attentive Y computes the mixing weights from each example, instead of using one fixed set.

Start with the three rows of A5.7.4: user [0.2, 0.5], video [0.4, 0.1] and time [0.3, 0.3]. The basic FM gives 9 pair scores. Now use one summary, so k = 1. The mixing weights sit in a table Y with n rows and k columns. Here Y has 3 rows and 1 column: 0.5 for user, 0.0 for video and 0.5 for time.

> EXAMPLE: One summary from three rows.
>
> | Step | Computation | Result |
> |---|---|---|
> | summary s | 0.5 x user + 0.0 x video + 0.5 x time | [0.25, 0.40] |
> | user . s | 0.2 x 0.25 + 0.5 x 0.40 | 0.25 |
> | video . s | 0.4 x 0.25 + 0.1 x 0.40 | 0.14 |
> | time . s | 0.3 x 0.25 + 0.3 x 0.40 | 0.195 |

The paper writes the optimized FM as:

```
FM_opt(X) = X X^T Y = X (X^T Y)     # Y: n x k
X^T Y                                # d x k: k summary embeddings
X (X^T Y)                            # n x k: every row dotted with every summary
```

It works in two steps.

1. X^T Y builds k summary embeddings. Each summary is a weighted mix of all n rows, and column j of Y holds the weights of summary j. The result is k summaries of d numbers each.
2. X (X^T Y) takes the dot product of every row with every summary. The result is n x k numbers instead of n x n.

Each output number holds several pair scores. In the example, video . s = 0.5 x (video . user) + 0.5 x (video . time). With the pair table of A5.7.4, that is 0.5 x 0.13 + 0.5 x 0.15 = 0.14. So one number carries two pair scores.

The formula X X^T Y can also be read from the left. Read that way, the FM builds the whole pair table first and then mixes its columns with Y. Half of the user column [0.29, 0.13, 0.21] plus half of the time column [0.21, 0.15, 0.18] gives [0.25, 0.14, 0.195]: the same three numbers. The order X (X^T Y) gets them without ever building the n x n table. Y is called a projection, because it replaces the n columns of the pair table with k mixes of them.

At scale, with n = 100 and k = 24, the FMB's MLP reads 2,400 numbers instead of 10,000.

<figure class="viz" id="viz-A5-7-5-mix">
<div class="ctl"><label for="s1035">Weight on the user row</label><input type="range" id="s1035" min="0" max="10" step="1" value="5"><output id="o1035"></output></div>
<svg viewBox="0 0 700 270" role="img" aria-label="The three by three pair table of user, video and time, and the three numbers of the optimized FM with one summary that mixes the user row and the time row with the chosen weights"></svg>
<figcaption>One summary (k = 1) mixes the user row and the time row. Each output number is the same mix of two columns of the pair table, so 3 numbers replace 9. Here you set the weights by hand. A fixed Y uses one setting for every example, and an attentive Y computes it from each example.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-7-5-mix'),svg=f.querySelector('svg'),r=f.querySelector('#s1035'),o=f.querySelector('#o1035');
const N=['user','video','time'],E=[[0.2,0.5],[0.4,0.1],[0.3,0.3]],d=(a,b)=>a[0]*b[0]+a[1]*b[1];
const P=E.map(a=>E.map(b=>d(a,b)));
const draw=()=>{const w=+r.value/10,s=[w*E[0][0]+(1-w)*E[2][0],w*E[0][1]+(1-w)*E[2][1]],out=E.map(a=>d(a,s)),ws=w.toFixed(1),vs=(1-w).toFixed(1);
o.textContent='user '+ws+', time '+vs;
const op=[0.06+0.5*w,0,0.06+0.5*(1-w)];
let h=`<defs><marker id="arr-10-3-5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>`;
h+=`<text x="8" y="20" fill="var(--ink)" font-size="14" font-weight="700">Pair table: 9 numbers</text><text x="440" y="20" fill="var(--ink)" font-size="14" font-weight="700">Optimized FM: 3 numbers</text>`;
N.forEach((n,j)=>{h+=`<text x="${120+j*70}" y="44" text-anchor="middle" fill="var(--ink)" font-size="13">${n}</text>`});
N.forEach((n,i)=>{const y=54+i*36;h+=`<text x="76" y="${y+20}" text-anchor="end" fill="var(--ink)" font-size="13">${n}</text>`;
P[i].forEach((v,j)=>{h+=`<rect x="${88+j*70}" y="${y}" width="64" height="30" rx="4" fill="var(--c2)" fill-opacity="${op[j].toFixed(2)}" stroke="var(--line)"/><text x="${120+j*70}" y="${y+20}" text-anchor="middle" fill="var(--ink)" font-size="14">${v.toFixed(2)}</text>`});
h+=`<rect x="460" y="${y}" width="80" height="30" rx="4" fill="var(--c2)" fill-opacity="0.25" stroke="var(--c2)"/><text x="500" y="${y+20}" text-anchor="middle" fill="var(--ink)" font-size="14">${out[i].toFixed(3)}</text><text x="552" y="${y+20}" fill="var(--mute)" font-size="13">${n} . s</text>`});
h+=`<path d="M300 105 H452" stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-10-3-5)"/><text x="376" y="96" text-anchor="middle" fill="var(--mute)" font-size="13">mix 2 columns</text>`;
h+=`<text x="8" y="186" fill="var(--ink)" font-size="14">Summary s = ${ws} x user + ${vs} x time = [${s[0].toFixed(3)}, ${s[1].toFixed(3)}]</text>
<text x="8" y="210" fill="var(--ink)" font-size="14">video . s = ${ws} x (video . user) + ${vs} x (video . time)</text>
<text x="8" y="232" fill="var(--ink)" font-size="14">= ${ws} x ${P[1][0].toFixed(2)} + ${vs} x ${P[1][2].toFixed(2)} = ${out[1].toFixed(3)}</text>
<text x="8" y="258" fill="var(--mute)" font-size="13">${(w===0||w===1)?'At this end the summary is one row, so each output number is a single pair score.':'Each output number holds two pair scores. The shading shows how much of each column goes into the mix.'}</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Fixed Y and attentive Y.** In the basic version, Y is one learned table, the same for every example. The paper then makes Y "attentive to the input": Y is computed from the current example. So the way the pair scores are mixed adapts to each example. The name comes from attention in Transformers, where the mixing weights are computed from the input (See A3.4.2).

The paper describes the attentive Y in two sentences. The most direct reading has three steps. This reading is not a confirmed specification.

| Step | Operation | Output | Example: n = 100, d = 160, m = 32, k = 24 |
|---|---|---|---|
| input | X | n x d | 100 x 160 = 16,000 numbers |
| 1. compress | a learned table of m x n weights, times X | m x d | 32 x 160 = 5,120 numbers |
| 2. MLP | flatten, then an MLP | n x k numbers | 2,400 numbers |
| 3. reshape | arrange the numbers as a table | n x k: this is Y | 100 x 24 |

Step 1 exists for cost: the MLP reads 5,120 numbers instead of 16,000. The paper gives no value for m, so 32 is only an example. k = 24 is the setting used on Criteo.

**Shapes through one full layer.** The paper uses the optimized FM in all its experiments, so this is the layer it measures. Take n = 100, d = 160, k = 24 and nF = nL = 32. The FMB's MLP is 3 x 2048: three fully connected layers of width 2048 (See A5.7.7).

| Path | Step | Shape | Example |
|---|---|---|---|
| FMB | attentive Y | n x k | 100 x 24 |
| FMB | X^T Y | d x k | 160 x 24 |
| FMB | X (X^T Y) | n x k | 100 x 24 |
| FMB | flatten, LN | n x k numbers | 2,400 |
| FMB | MLP | nF x d numbers | 2,400 -> 2048 -> 2048 -> 2048 -> 5,120 |
| FMB | reshape | nF x d | 32 x 160 |
| LCB | weighted sums | nL x d | 32 x 160 |
| merge | concat | (nF + nL) x d | 64 x 160 |
| merge | add the residual, compressed to 64 rows if n differs | (nF + nL) x d | 64 x 160 |
| merge | LN | (nF + nL) x d | 64 x 160 |

The paper leaves two details open. It does not say whether "3 x 2048" includes the output layer. The table reads it as three hidden layers plus a final layer to 5,120. It also does not say which numbers LN normalizes together. Neither detail changes the layer's input or output shape.

**The rule.** The optimized FM mixes the rows before it multiplies. So the FMB passes n x k numbers to its MLP instead of n x n. Each number is a weighted sum of pair scores. A fixed Y mixes the same way for every example. An attentive Y computes the mix from each example.

**What goes wrong.**

- Without the projection, the pair table grows with the square of n. It holds 10,000 numbers at n = 100 and 40,000 at n = 200. The MLP's first layer must read all of them.
- The attentive Y adds an extra MLP to every layer. The paper claims a quality gain from it, but it reports no ablation that removes it. An ablation removes one part of a model and measures the change. So its benefit is an open question.

> PITFALL: Counting the attentive Y as a measured gain. The paper claims better quality, but it reports no ablation for the attentive Y. What is established is narrower: the optimized FM is the default in all the paper's experiments.

> KEY: The optimized FM computes X (X^T Y): k summaries first, then every row dotted with every summary. It outputs n x k numbers instead of n x n. At n = 100 and k = 24, that is 2,400 instead of 10,000. Each number is a weighted sum of one row's pair scores, weighted by one column of Y.

**Same pattern elsewhere.** Self-attention in a Transformer also computes its mixing weights from the input, so each sequence is mixed in its own way (See A3.4.2). MaskNet's "instance-guided mask" applies the same idea in a ranker. The generic principle: weights computed from the input adapt to each example, and they cost extra computation for every example.

#### Check yourself

1. Walk through X (X^T Y) on the three rows with Y = [0.5, 0.0, 0.5]: the summary and the three outputs. Then show that mixing the columns of the full pair table gives the same numbers.
2. An online store's model has n = 200 embeddings and uses k = 24. How many numbers does the full pair table hold, and how many does the optimized FM pass to the MLP?
3. Suppose Y has 3 columns: [1, 0, 0], [0, 1, 0] and [0, 0, 1]. Each column picks exactly one of the 3 rows. What does the optimized FM output, and what has it saved?

<details><summary>Answers</summary>

1. The summary is 0.5 x [0.2, 0.5] + 0.5 x [0.3, 0.3] = [0.25, 0.40]. Dotting each row with it gives 0.25 for user, 0.14 for video and 0.195 for time. The pair table's user column is [0.29, 0.13, 0.21] and its time column is [0.21, 0.15, 0.18]. Half of each, added, gives [0.25, 0.14, 0.195]: the same numbers. The order X (X^T Y) only avoids building the 3 x 3 table.
2. The full pair table holds 200 x 200 = 40,000 numbers. The optimized FM passes 200 x 24 = 4,800, about 8 times fewer.
3. Each summary is then one row itself, so the output is every row dotted with every row: the full 3 x 3 pair table. It saves nothing. The saving exists only when k is smaller than n.

</details>

*Source: core A5.7 (Optimized FM and the attentive projection; Shapes through one full layer); qa Q158, Q161.*

### A5.7.6 Why the order doubles


**The question.** How does stacking Wukong layers reach high-order interactions with only a few layers? And how does that compare with DCNv2, which adds one order per layer?

Each Wukong layer multiplies the previous layer's outputs with each other, so the highest order doubles at every layer. DCNv2 multiplies by the raw input at each layer, so its order rises by one.

The order of an interaction is the number of input features multiplied together. Weights do not count toward the order (See A5.3.5). So u x v has order 2, and u x v x t has order 3.

> EXAMPLE: Two ways to compute x^8.
>
> | Method | Steps | Multiplications |
> |---|---|---|
> | one factor at a time | x^2 = x * x, x^3 = x^2 * x, and so on up to x^8 = x^7 * x | 7 |
> | squaring | x^2 = x * x, x^4 = x^2 * x^2, x^8 = x^4 * x^4 | 3 |

The second method is binary exponentiation. Each step multiplies the result by itself, so each step doubles the power. x^64 takes 63 multiplications the first way and 6 the second way. Other powers combine the squares. 13 = 8 + 4 + 1, which is 1101 in binary. So `x^13 = x^8 * x^4 * x`: 3 squarings and 2 more multiplications, 5 in all, against 12.

**In Wukong, the power becomes the interaction order.** The FM is the squaring step, because it multiplies pairs of the layer's own inputs. A row of order o1 dotted with a row of order o2 gives order o1 + o2.

| Layer | Input orders | Orders the FM produces | Orders kept after the layer |
|---|---|---|---|
| 1 | 1 | 2 | 1 to 2 |
| 2 | 1 to 2 | 2 to 4 | 1 to 4 |
| 3 | 1 to 4 | 2 to 8 | 1 to 8 |
| L | 1 to 2^(L-1) | 2 to 2^L | 1 to 2^L |

The mechanism, step by step:

1. Layer 1 reads the raw feature embeddings. Each row has order 1.
2. Layer 1's FM dots pairs of rows, so its new rows have order 2.
3. The LCB and the residual carry order-1 rows forward without multiplying them. So layer 1's output holds orders 1 and 2.
4. Layer 2's FM pairs those rows. 2 with 2 gives 4, 2 with 1 gives 3, and 1 with 1 gives 2. So the in-between orders appear as well, the way the squares combine to give x^13.
5. Each layer repeats this. The paper proves, layer by layer (by induction), that layer i holds every order from 1 to 2^i.

<figure class="viz" id="viz-A5-7-6-orders">
<div class="ctl"><label for="s1036">Layers</label><input type="range" id="s1036" min="1" max="6" step="1" value="3"><output id="o1036"></output></div>
<svg viewBox="0 0 700 256" role="img" aria-label="Interaction orders 1 to 64 as cells. After the chosen number of layers, Wukong holds orders up to 2 to the power L, DCNv2 up to L plus 1, and DLRM or DeepFM up to 2"></svg>
<figcaption>Each cell is one interaction order, from 1 to 64. Wukong's filled range doubles with every layer. DCNv2's grows by one per layer, and the single FM of DLRM and DeepFM stops at 2.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-7-6-orders'),svg=f.querySelector('svg'),r=f.querySelector('#s1036'),o=f.querySelector('#o1036');
const x0=124,st=8.9,cw=8,X=k=>x0+(k-1)*st;
const strip=(y,mx,col)=>{let h='';for(let k=1;k<=64;k++)h+=`<rect x="${X(k).toFixed(1)}" y="${y}" width="${cw}" height="24" fill="${k<=mx?col:'var(--soft)'}" fill-opacity="${k<=mx?0.75:1}" stroke="var(--line)" stroke-width="0.5"/>`;return h};
const draw=()=>{const L=+r.value,w=Math.pow(2,L),dc=L+1,lw=L===1?'layer':'layers';o.textContent=L+' '+lw;
let h=`<text x="8" y="20" fill="var(--ink)" font-size="15">After ${L} ${lw}: Wukong reaches order ${w}, and DCNv2 reaches order ${dc}.</text>`;
h+=`<text x="${x0}" y="50" fill="var(--ink)" font-size="13">orders 1 to ${w}</text><text x="8" y="73" fill="var(--c2)" font-size="14" font-weight="700">Wukong</text>`+strip(56,w,'var(--c2)');
h+=`<text x="${x0}" y="110" fill="var(--ink)" font-size="13">orders 1 to ${dc}</text><text x="8" y="133" fill="var(--c1)" font-size="14" font-weight="700">DCNv2</text>`+strip(116,dc,'var(--c1)');
h+=`<text x="${x0}" y="170" fill="var(--ink)" font-size="13">one FM, never stacked: orders 1 to 2 at any depth</text><text x="8" y="193" fill="var(--c3)" font-size="14" font-weight="700">DLRM, DeepFM</text>`+strip(176,2,'var(--c3)');
[1,8,16,32,64].forEach(k=>{const x=(X(k)+cw/2).toFixed(1);h+=`<line x1="${x}" y1="204" x2="${x}" y2="210" stroke="var(--mute)"/><text x="${x}" y="225" text-anchor="middle" fill="var(--mute)" font-size="13">${k}</text>`});
h+=`<text x="8" y="248" fill="var(--mute)" font-size="13">Order 8 takes 3 Wukong layers or 7 DCNv2 layers. Order 64 takes 6 or 63.</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Compared with DCNv2 and DLRM.** DCNv2's cross layer multiplies by the raw input x_0 once per layer. So it adds one order per layer, and 6 layers reach order 7 (See A5.3.5). DLRM and DeepFM have one FM and never stack it, so their explicit order stays at 2.

| Model | Order growth per layer | Layers for order 8 | Layers for order 64 |
|---|---|---|---|
| DLRM, DeepFM | none: one FM | not reachable | not reachable |
| DCNv2 | +1: multiplies by x_0 | 7 | 63 |
| Wukong | x2: multiplies outputs by outputs | 3 | 6 |

> WEAK: These two are easy to confuse: a step that mixes and a step that multiplies. Only multiplying two things that both depend on the features raises the order. In DCNv2, the weighted sum W_l x_l keeps the order, and the element-wise multiply by x_0 adds one (See A5.3.5). In Wukong, the LCB's weighted sums keep the order, and the FM's dot product adds the orders of its two rows. The test question: does this step multiply two feature-dependent quantities? A weight never counts.

**Reachable is not exhaustive.** "Layer 6 reaches order 64" means that order-64 terms are possible. It does not mean that every order-64 combination is computed. Each layer keeps only nF + nL embeddings, for example 64. So the model learns which high-order combinations to keep. Weights play the same "which products to keep" role in DCNv2 (See A5.3.5).

**What the ablation shows.** An ablation removes one part of a model and measures the change. The paper removed parts of Wukong one at a time and measured the change in LogLoss (its Fig. 4). Higher is worse.

| Removed | LogLoss change |
|---|---|
| the FMB (zeroed) | +0.8% |
| the LCB (zeroed) | +0.03% |
| the residual | +0.08% |
| both the LCB and the residual | +1.84% |

<figure class="viz" id="viz-A5-7-6-ablation">
<svg viewBox="0 0 700 200" role="img" aria-label="LogLoss increase when parts are removed. FMB zeroed, plus 0.8 percent. LCB zeroed, plus 0.03 percent. Residual removed, plus 0.08 percent. Both the LCB and the residual removed, plus 1.84 percent">
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">LogLoss change when a part is removed (higher is worse)</text>
<g font-size="14" fill="var(--ink)"><text x="8" y="53">FMB zeroed</text><text x="8" y="89">LCB zeroed</text><text x="8" y="125">residual removed</text><text x="8" y="161">LCB and residual removed</text></g>
<line x1="250" y1="30" x2="250" y2="172" stroke="var(--mute)"/>
<rect x="250" y="36" width="173.9" height="24" rx="3" fill="var(--c2)" fill-opacity="0.45" stroke="var(--c2)"/>
<rect x="250" y="72" width="6.5" height="24" rx="1" fill="var(--c4)" fill-opacity="0.6" stroke="var(--c4)"/>
<rect x="250" y="108" width="17.4" height="24" rx="2" fill="var(--c4)" fill-opacity="0.6" stroke="var(--c4)"/>
<rect x="250" y="144" width="400" height="24" rx="3" fill="var(--c3)" fill-opacity="0.45" stroke="var(--c3)"/>
<g font-size="14" fill="var(--ink)"><text x="431.9" y="53">+0.8%</text><text x="264.5" y="89">+0.03%</text><text x="275.4" y="125">+0.08%</text><text x="642" y="161" text-anchor="end">+1.84%</text></g>
<g stroke="var(--ink)" stroke-width="1.5"><line x1="250" y1="182" x2="273.9" y2="182"/><line x1="250" y1="177" x2="250" y2="187"/><line x1="273.9" y1="177" x2="273.9" y2="187"/></g>
<text x="284" y="187" font-size="13" fill="var(--ink)">0.03% + 0.08% = 0.11%, the sum of the two alone</text>
</svg>
<figcaption>Removing the LCB or the residual alone costs little, because the other still carries the lower orders. Removing both costs 1.84%, about 17 times the sum of the two alone.</figcaption>
</figure>

Read the four rows in order.

1. Zeroing the FMB costs 0.8%. The FMB is the only source of new interactions, so without it no layer creates any.
2. Zeroing the LCB alone costs only 0.03%, and removing the residual alone only 0.08%.
3. Removing both costs 1.84%, far more than 0.03% + 0.08% = 0.11%.
4. So the LCB and the residual do one job: they carry the lower orders forward. When one of them is removed, the other still does that job.

**What goes wrong.**

- Without both the LCB and the residual, the lower orders are lost, and LogLoss rises 1.84%.
- Removing one part at a time does not show a job that two parts share. Removing the LCB alone gives +0.03%, which suggests that it is almost useless. Only removing both shows the job: +1.84%.
- A design that adds one order per layer needs many layers for high orders: DCNv2 needs 63 layers for order 64.

> PITFALL: Reading "Wukong reaches order 64" as "Wukong computes every order-64 combination". Each layer keeps only nF + nL embeddings, so the model learns which combinations to keep.

**Same pattern elsewhere.** Binary exponentiation is a standard method for computing a large power with few multiplications. Wukong applies the same squaring idea to interaction order. The generic principle: multiplying results by results doubles the order at each step. Multiplying by the raw input adds only one order per step.

#### Check yourself

1. Walk through layers 1 to 3. Which orders does each layer hold, which block creates each new order, and which blocks carry the old ones?
2. A fraud model needs interactions among up to 16 signals. How many cross layers would DCNv2 need, and how many Wukong layers?
3. A teammate zeroes the LCB to save compute and sees LogLoss rise only 0.03%. They conclude that the residual is also unneeded, and they remove it too. What happens, and why did the first test mislead them?

<details><summary>Answers</summary>

1. Layer 1 reads order-1 rows. Its FM dots pairs of them and makes order 2. The LCB and the residual carry order 1 forward, so layer 1 holds orders 1 and 2. Layer 2's FM pairs those rows and makes orders 2, 3 and 4. The LCB and the residual carry the old orders, so layer 2 holds 1 to 4. Layer 3's FM pairs rows of orders 1 to 4 and makes orders up to 8, so layer 3 holds 1 to 8.
2. DCNv2 reaches order L + 1 with L layers, so order 16 needs 15 layers. Wukong reaches order 2^L, so 4 layers reach order 16.
3. LogLoss rises 1.84%, because the LCB and the residual do the same job: they carry the lower orders forward. With the LCB zeroed, the residual still did that job, so the first test measured almost nothing. Removing both removes the job.

</details>

*Source: core A5.7 (Why the Order Doubles: Binary Exponentiation); core A5.3 (How Layers Build Higher-Order Interactions); qa Q150, Q152, Q153; weakness 04 (Layer-by-Layer Interaction Building).*

### A5.7.7 Why it works, and scaling up and down


**The question.** Why does the paper expect stacked FMs to keep improving where other designs stop? And why does it care about small versions as much as large ones?

The paper gives three arguments, and it labels them "intuition": they are argued, not proven. It also tests Wukong at both ends of the size range. A model family must work when small, because small models are what gets served and what the scaling line is fitted on.

**Argument 1: order doubling is cheaper than other high-order methods.** There are two older ways to reach a high order.

- HOFM, the higher-order factorization machine (Blondel et al. 2016), computes each order directly. Its cost grows linearly with the highest order: about 8 units for order 8, and about 64 for order 64. Wukong needs 3 and 6 layers.
- Outer-product designs keep more numbers per pair. A dot product multiplies two embeddings number by number and adds the d products into one number. An outer-product design keeps all d products. The paper names xDeepInt as an example, and its experiments tested xDeepFM.

> EXAMPLE: Numbers stored per layer for one example, at n = 100 and d = 160.
>
> | Design | Numbers per pair | Pairs | Numbers stored |
> |---|---|---|---|
> | Wukong's FM: one dot product per pair | 1 | 100 x 100 | 10,000 |
> | outer product: every element-wise product | 160 | 100 x 100 | 1.6 million |

So an outer product keeps 160 times more numbers per pair. xDeepFM ran out of memory on the internal dataset even in minimal setups. So the paper excluded it from its internal-dataset experiments.

**Argument 2: the MLP does what MLPs are good at.** MLPs learn multiplication poorly (See A5.7.3).

| Job | DLRM | Wukong |
|---|---|---|
| create interactions | one FM, then the MLP must build every order above 2 | the FM, in every layer |
| turn results into new embeddings | not done | the MLP |

The paper adds a hypothesis in its Appendix F. Heterogeneous features are features of different kinds, such as IDs, counts, and text or image embeddings. Their embeddings mean different things. The FMB's MLP reads the flattened embeddings, so each heterogeneous feature can get its own transformation. The paper states this reason as a hypothesis.

**Argument 3: embedding-wise interaction is cheap.** One number per pair of whole embeddings costs about 1.6 million multiplies per layer at n = 100 and d = 160. Crossing single numbers costs about 256 million (See A5.7.4).

**The size settings.** The paper scales Wukong with five hyperparameters: the number of layers l, nF, nL, k, and the size of the FMB's MLP. The MLP size is written as the number of layers x the FC size. FC means fully connected: a layer that connects every input to every output through its own weight, computing W x + b. It is also called a dense layer or a linear layer. The FC size is its width, the number of outputs. For example, an FC layer with inputs a, b and c and FC size 2 computes:

```
out1 = w11 a + w12 b + w13 c + b1
out2 = w21 a + w22 b + w23 c + b2       # 3 x 2 = 6 weights
```

- "3x2048" means 3 FC layers, each 2048 wide. The deep network of DCNv2, 300 -> 1024 -> 512 -> 256 -> 128, is also a stack of FC layers (See A5.3.7).
- One 2048 -> 2048 layer costs about 4.2 million multiplies per example, because 2048 x 2048 = 4,194,304. So the largest FC size h enters the cost as h^2.
- nF + nL sets the next layer's number of embeddings, so nF is a main size knob.
- Doubling nF alone helps. Doubling nF, nL and k together helps more (the paper's Fig. 5).

| Setting | nF = nL | GFLOP per example |
|---|---|---|
| Criteo grid search | 8 or 16 | not given |
| smallest internal model | 8 | 0.53 |
| largest internal model | 192 | 108 |

**Why downscaling matters as much as upscaling.** A company runs many models, at many sizes. So the paper wants one architecture that works when small as well as when huge. There are four reasons.

1. Products differ in data size. A huge model trained on a million examples overfits.
2. Serving has a latency budget. Ranking gets about 100ms for 100 candidates, so the served model must be small (See A8.1.3).
3. A scaling law is fitted on small models. If small versions are poor or unstable, the line is not straight, and the prediction fails (See A5.7.1).
4. The paper proposes to serve large models through distillation into small ones. Distillation trains a small student model to match a large teacher's scores (See A4.3.4). The transfer is simpler when teacher and student come from one architecture family.

Some architectures work at only one end. At large scale, DCNv2's loss exploded and MaskNet ran out of memory (See A5.7.3). So the paper tests both ends.

- **Small:** the best AUC on six public datasets, with models of about 1 to 100 MFLOP per example. An MFLOP is one million FLOP. The smallest dataset, Frappe, has 0.29 million examples. AUC is the chance that a model scores a random positive above a random negative (See A7.1.2).
- **Large:** the scaling line on the internal dataset of 146 billion examples, up to 108 GFLOP per example.

From 1 MFLOP to 108 GFLOP is more than 100,000 times. The paper's conclusion states the goal as "a backbone from small vertical models to large foundational models".

<figure class="viz" id="viz-A5-7-7-range">
<svg viewBox="0 0 700 230" role="img" aria-label="Model sizes on a log axis of FLOP per example. The six public datasets use about 1 to 100 MFLOP. The internal dataset runs from 0.53 GFLOP with nF and nL equal to 8 up to 108 GFLOP with nF and nL equal to 192">
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">Sizes the paper tests, in FLOP per example</text>
<text x="130" y="48" font-size="13" fill="var(--ink)">six public datasets: about 1 to 100 MFLOP</text>
<rect x="130" y="56" width="180" height="20" rx="3" fill="var(--c4)" fill-opacity="0.35" stroke="var(--c4)"/>
<text x="375.2" y="100" font-size="13" fill="var(--ink)">internal dataset: 146 billion examples</text>
<rect x="375.2" y="108" width="207.8" height="20" rx="3" fill="var(--c2)" fill-opacity="0.35" stroke="var(--c2)"/>
<text x="375.2" y="146" font-size="13" fill="var(--ink)">0.53 GFLOP: nF = nL = 8</text>
<text x="583" y="164" font-size="13" fill="var(--ink)" text-anchor="end">108 GFLOP: nF = nL = 192</text>
<line x1="40" y1="184" x2="670" y2="184" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="40" y1="180" x2="40" y2="188"/><line x1="130" y1="180" x2="130" y2="188"/><line x1="220" y1="180" x2="220" y2="188"/><line x1="310" y1="180" x2="310" y2="188"/><line x1="400" y1="180" x2="400" y2="188"/><line x1="490" y1="180" x2="490" y2="188"/><line x1="580" y1="180" x2="580" y2="188"/><line x1="670" y1="180" x2="670" y2="188"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="40" y="204">0.1M</text><text x="130" y="204">1M</text><text x="220" y="204">10M</text><text x="310" y="204">100M</text><text x="400" y="204">1G</text><text x="490" y="204">10G</text><text x="580" y="204">100G</text><text x="670" y="204">1000G</text></g>
<text x="355" y="224" font-size="13" fill="var(--mute)" text-anchor="middle">log axis: M = million and G = billion FLOP per example</text>
</svg>
<figcaption>The paper tests both ends: small models on six public datasets, and large ones on its internal dataset. From 1 MFLOP to 108 GFLOP is more than 100,000 times.</figcaption>
</figure>

**The rule.** The paper's case for stacked FMs rests on three arguments. Doubling reaches high orders cheaply. The FM frees the MLP from building products. And embedding-wise interaction is cheap. All three are labelled intuition. The measured evidence is the scaling line, the results at both ends of the size range, and the ablation (See A5.7.6).

**What goes wrong.** An architecture that works only when large cannot be served within the latency budget, and it overfits the data of small products. An architecture that works only when small does not scale: DLRM goes flat at 31 GFLOP. And widening the FMB's MLP is expensive, because its cost grows with the square of the width.

> PITFALL: Treating the three arguments as proofs. The paper labels them "intuition". What it measured is the scaling line, the results on the public datasets, and the ablation.

#### Check yourself

1. Walk through the paper's three arguments, with one number for each.
2. A company runs a small shopping app with 2 million training examples and a large ads product with 100 billion. Why would it want one architecture family that works at both sizes?
3. A teammate doubles the width of the FMB's MLP from 2048 to 4096. How does the cost of one 4096 -> 4096 layer compare with one 2048 -> 2048 layer?

<details><summary>Answers</summary>

1. First, doubling reaches high orders cheaply. Order 64 takes 6 Wukong layers against about 64 units for HOFM, and an outer product stores 1.6 million numbers per layer against 10,000. Second, the FM creates every interaction, so the MLP only turns results into new embeddings. In DLRM the MLP must build every order above 2, and MLPs learn products poorly. Third, embedding-wise interaction costs about 1.6 million multiplies per layer at n = 100 and d = 160, against 256 million for crossing single numbers. All three are labelled intuition.
2. A huge model would overfit the shopping app's 2 million examples, so that product needs a small version. Both products serve under a latency budget, so their served models must be small anyway. The scaling line for the large product is fitted on small versions, so those must behave well. And a large model can be distilled into a small one for serving, which is simpler within one family.
3. The cost grows with the square of the width. 2048 x 2048 is about 4.2 million multiplies per example, and 4096 x 4096 is about 16.8 million. So twice the width costs 4 times as much.

</details>

*Source: core A5.7 (Why It Works: The Paper's Three Arguments; Scaling Up and Down); qa Q146, Q147, Q148, Q157, Q159, Q160.*

#### What to remember

- A scaling law: each fixed multiple of compute cuts the error by about the same proportion, so error against log(compute) lies close to a straight line. It is measured, not proven, and it lets a team predict a large model from small ones.
- Ranking models are sized in GFLOP per example, because embedding tables hold most parameters and a lookup costs almost no compute. Wukong's tables stay at 627B parameters while its compute changes about 200 times.
- Sparse scaling grows the tables and cuts hash collisions. Dense scaling grows the interaction layers and adds combinations. 720 features give 258,840 pairs, about 350 times Criteo's 741.
- DLRM multiplies features once, in pairs, so its top MLP must build higher orders from flat pieces. DLRM is flat from 31 to 71 GFLOP (-0.37, then -0.36). Wukong improves from -0.35 at 0.53 GFLOP to -0.76 at 108, about 0.1% per 4x.
- One Wukong layer runs two blocks on the same input. The FMB dots every pair of rows, runs an MLP and reshapes to nF rows. The LCB makes nL weighted sums. Concat, the residual and LayerNorm follow. At nF = nL = 32, 100 x 160 in gives 64 x 160 out.
- The optimized FM computes k summaries first, so it outputs n x k numbers instead of n x n. At n = 100 and k = 24, that is 2,400 instead of 10,000. An attentive Y is computed per example, and its gain is claimed but not ablated.
- The FM adds the orders of the rows it multiplies, so layer i holds orders 1 to 2^i. Order 64 takes 6 Wukong layers against 63 for DCNv2. The LCB and the residual both carry lower orders: +0.03% and +0.08% alone, +1.84% together.
- Small versions matter as much as large ones, for four reasons. Data sizes differ, and serving has a latency budget. The scaling line is fitted on small models. And the paper proposes serving large models through distillation into small ones.
