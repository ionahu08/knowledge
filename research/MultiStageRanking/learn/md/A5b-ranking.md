## A5.2 Multi-task structure and task conflict

Module A5.1 gave the ranker three signals to predict. This module decides how one training run learns them, and what happens when two of them pull against each other. The signals could become one label, three separate models, or one model with three heads. This system uses the third. The module comes after A5.1, because the choice depends on what each signal measures and how rare it is. Topic A5.2.1 follows one training row through the three heads. Topic A5.2.2 compares the alternatives, including learning-to-rank. Topics A5.2.4 and A5.2.5 show when two tasks help each other, when they conflict, and how to measure a conflict. How much each head counts in the training loss is set later, in module A5.4 (See A5.4.4).

**Builds on:** the three signals and why each fails alone (See A5.1.2), and the label of each signal (See A2.2).

### A5.2.1 One model, three heads


**The question.** Why train click, watch time and engagement in one model with three heads, instead of three separate models? How does that model learn all three signals and still keep them separate? And what does it cost?

One network computes a shared representation of each user-video pair. Three small heads read it, one per signal. Each head has its own label and its own loss, and the trainer adds the three losses with loss weights. So one update trains the shared layers on all three signals, and each head can still be measured on its own. Three separate models would each learn only from their own labels.

<figure class="viz" id="viz-A5-2-1-shared">
<svg viewBox="0 0 700 240" role="img" aria-label="Three separate models, each with its own layers and one output, beside one model whose shared layers feed three small heads">
<defs><marker id="arr-1-2-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<line x1="350" y1="8" x2="350" y2="232" stroke="var(--line)"/>
<text x="20" y="24" font-size="14" font-weight="700" fill="var(--ink)">Three separate models</text>
<text x="370" y="24" font-size="14" font-weight="700" fill="var(--ink)">One model, three heads</text>
<g fill="var(--soft)" stroke="var(--mute)"><rect x="20" y="40" width="90" height="64" rx="4"/><rect x="130" y="40" width="90" height="64" rx="4"/><rect x="240" y="40" width="90" height="64" rx="4"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="65" y="77">own layers</text><text x="175" y="77">own layers</text><text x="285" y="77">own layers</text></g>
<rect x="370" y="40" width="310" height="64" rx="4" fill="var(--c1)" fill-opacity="0.15" stroke="var(--c1)"/>
<text x="525" y="68" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">shared layers</text>
<text x="525" y="88" font-size="13" fill="var(--mute)" text-anchor="middle">trained by all three labels</text>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-1-2-3)"><line x1="65" y1="104" x2="65" y2="124"/><line x1="175" y1="104" x2="175" y2="124"/><line x1="285" y1="104" x2="285" y2="124"/><line x1="425" y1="104" x2="425" y2="124"/><line x1="525" y1="104" x2="525" y2="124"/><line x1="625" y1="104" x2="625" y2="124"/></g>
<g fill="var(--panel)" stroke="var(--c1)"><rect x="20" y="126" width="90" height="28" rx="4"/><rect x="130" y="126" width="90" height="28" rx="4"/><rect x="240" y="126" width="90" height="28" rx="4"/><rect x="380" y="126" width="90" height="28" rx="4"/><rect x="480" y="126" width="90" height="28" rx="4"/><rect x="580" y="126" width="90" height="28" rx="4"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="65" y="145">click</text><text x="175" y="145">watch&gt;30s</text><text x="285" y="145">engagement</text><text x="425" y="145">click</text><text x="525" y="145">watch&gt;30s</text><text x="625" y="145">engagement</text></g>
<text x="20" y="184" font-size="13" fill="var(--ink)">3 full forward passes per candidate</text>
<text x="20" y="204" font-size="13" fill="var(--mute)">each model learns only from</text>
<text x="20" y="222" font-size="13" fill="var(--mute)">its own labels</text>
<text x="370" y="184" font-size="13" fill="var(--ink)">1 shared forward pass, then 3 small heads</text>
<text x="370" y="204" font-size="13" fill="var(--mute)">every label trains the layers</text>
<text x="370" y="222" font-size="13" fill="var(--mute)">that the engagement head reads</text>
</svg>
<figcaption>Left: three models, each with its own layers. Right: one model whose shared layers feed three small heads. Each candidate needs three forward passes on the left and one on the right.</figcaption>
</figure>
> EXAMPLE: Row A, one training row. The user clicked, watched 240 seconds and liked the video. So its labels are click 1, watch>30s 1 and engagement like. Suppose the ranker predicts P(click) = 0.7, P(watch>30s) = 0.6, and 0.6, 0.2, 0.15 and 0.05 for none, like, share and rewatch.

**The shapes.** The shared layers are DCNv2, a network with two paths that model feature interactions (See A5.3.3). Here only the shapes matter.

| Step | Input | Output |
|---|---|---|
| Features | one user-video pair | 300 numbers, a simplifying width (See A5.3.3) |
| Shared layers (DCNv2's two paths) | 300 numbers | 428 numbers |
| Click head, sigmoid | the 428 shared numbers | 1 number: P(click) |
| Watch head, sigmoid | the 428 shared numbers | 1 number: P(watch>30s) |
| Engagement head, softmax | the 428 shared numbers | 4 numbers that add up to 1: P(none), P(like), P(share), P(rewatch) |
| Training loss | 3 predictions and 3 labels | 1 number: `2.0 x L_click + 3.3 x L_watch + 50.0 x L_eng` |

- **Sigmoid and softmax.** A sigmoid turns one score into a probability between 0 and 1. A softmax turns several scores into probabilities that add up to 1 (See B1.2.1). So `P(any engagement) = 1 - P(none)` (See A5.5.1).
- **Heads are cheap.** The three heads have 428 + 428 + 428 x 4 = 2,568 parameters in total. A separate 428 -> 1024 -> 128 tower per task would need about 569,000 parameters each.
- **Unlike two-tower.** The retrieval model has two towers that meet only in a dot product (See A4.3.2). The ranker has one shared body and three small heads.

One training step for row A has six steps.

1. **The shared layers** read the row's 300 numbers: its user, video and context features. They output 428 numbers, and all three heads read these same 428.
2. **The click head** turns them into P(click) = 0.7 with a sigmoid. Its loss is binary cross-entropy (BCE): -log of the probability that the head gave to the true label. The label is 1, so `L_click = -log(0.7) = 0.3567`.
3. **The watch head** outputs P(watch>30s) = 0.6. The row watched 240 seconds, so the label is 1 and `L_watch = -log(0.6) = 0.5108`. For a label of 0 the loss would be -log(1 - 0.6) = 0.9163.
4. **The engagement head** outputs four probabilities with a softmax. Its loss is softmax cross-entropy: -log of the true class's probability. The class is like, so `L_eng = -log(0.2) = 1.6094`.
5. **The trainer** multiplies each loss by its loss weight and adds the results. The total is 2.0 x 0.3567 + 3.3 x 0.5108 + 50.0 x 1.6094 = 0.713 + 1.686 + 80.470 = 82.87. Module A5.4 sets these weights (See A5.4.4).
6. **Backpropagation** sends each head's gradient back through that head into the shared layers (See B1.1.1). The shared layers receive the sum of the three gradients. So one update changes the shared layers to serve all three signals.

Most of row A's loss comes from the engagement term. Row A is an engagement positive, and those rows carry weight 50. Only about 2 rows in 100 are engagement positives, so over a whole batch each head's positives count about the same (See A5.4.4). The weight multiplies the engagement loss of every row, including the rows labelled none.

The figure runs the same step for five rows, A to E. Topic A5.2.2 uses the same five rows (See A5.2.2).

<figure class="viz" id="viz-A5-2-1-step">
<div class="ctl"><button type="button" data-r="0" aria-pressed="true">Row A</button><button type="button" data-r="1" aria-pressed="false">Row B</button><button type="button" data-r="2" aria-pressed="false">Row C</button><button type="button" data-r="3" aria-pressed="false">Row D</button><button type="button" data-r="4" aria-pressed="false">Row E</button></div>
<svg viewBox="0 0 720 330" role="img" aria-label="One training row through the shared layers and the three heads, with each head's prediction, label, loss and weighted loss, and the weighted total"></svg>
<figcaption>Illustration: the predictions stay at 0.7, 0.6 and [0.6, 0.2, 0.15, 0.05], so only the labels change between rows. Each head computes its own loss from its own label. Losses are rounded to four decimals, weighted losses to three, and the total to two.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-2-1-step'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const R=[['A','clicked, watched 240 s, liked',1,1,1],['B','clicked, watched 6 s',1,0,0],['C','did not click',0,0,0],['D','clicked, watched 45 s',1,1,0],['E','clicked, watched 20 s, shared',1,0,2]];
const CL=['none','like','share','rewatch'],PE=[0.6,0.2,0.15,0.05],PC=0.7,PW=0.6,WT=[2.0,3.3,50.0],YC=[62,150,238];
const r4=v=>Math.round(v*1e4)/1e4,r2=v=>Math.round(v*100)/100,f2=v=>v.toFixed(2),f4=v=>v.toFixed(4);
const tx=(x,y,s,a)=>{a=a||{};return `<text x="${x}" y="${y}" font-size="${a.fs||13}" fill="${a.c||'var(--ink)'}"${a.b?' font-weight="700"':''}${a.m?' text-anchor="'+a.m+'"':''}>${s}</text>`;};
const box=(x,y,w,h,l1,l2,l3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="var(--soft)" stroke="var(--ink)"/>`+tx(x+w/2,y+(l3?24:20),l1,{b:1,m:'middle'})+tx(x+w/2,y+(l3?42:38),l2,{c:'var(--mute)',m:'middle'})+(l3?tx(x+w/2,y+60,l3,{c:'var(--mute)',m:'middle'}):'');
const ar=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-2-1)"/>`;
function draw(i){const[n,d,c,w,e]=R[i];
bs.forEach((b,j)=>b.setAttribute('aria-pressed',j===i?'true':'false'));
const L=[r4(-Math.log(c?PC:1-PC)),r4(-Math.log(w?PW:1-PW)),r4(-Math.log(PE[e]))],T=L.map((l,j)=>WT[j]*l),tot=r2(T[0]+T[1]+T[2]);
let s='<defs><marker id="arr-5-2-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>';
s+=tx(8,22,`Row ${n}: ${d}`,{b:1,fs:14});
s+=box(8,128,92,44,'Features','300 numbers')+ar(100,150,122,150);
s+=box(124,110,104,80,'Shared layers','DCNv2','428 numbers');
const HN=[['Click','sigmoid'],['Watch','sigmoid'],['Engagement','softmax']];
YC.forEach((y,j)=>{s+=ar(228,150,262,y)+box(264,y-24,104,48,HN[j][0],HN[j][1]);});
const P=[`P(click) = 0.70, label ${c}`,`P(watch&gt;30s) = 0.60, label ${w}`,`P = [0.60, 0.20, 0.15, 0.05], label ${CL[e]}`];
const LF=[c?'-log(0.70)':'-log(1 - 0.70)',w?'-log(0.60)':'-log(1 - 0.60)',`-log(${PE[e].toFixed(2)})`];
YC.forEach((y,j)=>{s+=tx(382,y-14,P[j])+tx(382,y+4,`loss = ${LF[j]} = ${f4(L[j])}`)+tx(382,y+22,`weighted: ${WT[j].toFixed(1)} x ${f4(L[j])} = ${T[j].toFixed(3)}`,{c:j===2?'var(--c2)':'var(--ink)'});});
s+=tx(8,300,`Weighted total for row ${n}: ${T[0].toFixed(3)} + ${T[1].toFixed(3)} + ${T[2].toFixed(3)} = ${f2(tot)}`,{b:1,fs:14});
s+=tx(8,322,'Backward, the three heads\' gradients add up in the shared layers.',{c:'var(--mute)'});
svg.innerHTML=s;}
bs.forEach((b,j)=>b.addEventListener('click',()=>draw(j)));draw(0);})();
</script>
</figure>
**What one model with three heads gives.** Six advantages follow from the shared layers and the separate heads.

1. **Common signals help the rare one.** Click and watch labels are plentiful, but engagement is only 2-5% of views. The click label is positive on 50% of training rows and the watch label on 30%, against 2% for engagement. All three labels train the shared layers that the engagement head reads. So engagement learns from far more data than its own few positives.
2. **Related tasks share what they learn.** A user who likes cooking videos clicks them and watches them longer. The model learns "likes cooking" once, and every head uses it.
3. **Less overfitting.** Dense signals act as regularizers for sparse signals, reducing overfitting. Click labels every view and watch time every click, while engagement gives only 20 to 50 positives per 1,000 views.
4. **Per-signal visibility.** Each head is monitored on its own, so a conflict between signals shows early. CTR up with watch time per click down is the clickbait signal (See A2.2.6).
5. **Flexible weighting.** The training loss can up-weight the rare engagement head, so its few positives still count (See A5.4.4). A separate blend combines the heads at serving. It is configuration, so it changes without a retrain, and it is tuned by A/B test (See A5.5.4).
6. **Cheaper.** One model to train, deploy and monitor. At serving, one shared pass per candidate instead of three full models.

**Each head gets its own metrics.** Every head is scored with AUC and log loss. AUC is the chance that the head scores a random positive row above a random negative one (See A7.4.2). Log loss is the average of -log of the probability the head gave to the true label. It reads the probability values, so it also detects a head whose probabilities are off (See A7.5.2). The engagement head has four outputs, so it is scored as a binary head. Its label is "any engagement", and its score is P(any engagement) = 1 - P(none).

> EXAMPLE: The engagement head on four rows.
>
> | Row | Engagement | P(none) | Score: 1 - P(none) | Binary label |
> |---|---|---|---|---|
> | 1 | like | 0.60 | 0.40 | 1 |
> | 2 | none | 0.95 | 0.05 | 0 |
> | 3 | share | 0.92 | 0.08 | 1 |
> | 4 | none | 0.90 | 0.10 | 0 |
>
> The 2 positives and 2 negatives form 4 pairs. In 3 pairs the positive has the higher score. Only row 3 against row 4 is in the wrong order: 0.08 against 0.10. So AUC = 3 / 4 = 0.75.

Per-head metrics are not enough. Every head can improve while the blended order gets worse. So the blended output needs its own metric, nDCG@10 (See A7.6.1).

**What it costs.** One shared model has four costs.

- **Tasks can fight.** On a short promo video, curiosity brings clicks, but people leave without liking it. So click and engagement push the shared layers in opposite ways, and one or both get worse (See A5.2.4). To check, train each head alone once. If a head does worse in the shared model, sharing hurt it (See A5.2.5). To handle it, you need something like MMoE. Proper loss weighting alone is not enough (next point).
- **Loss weights don't fix a fight.** A weight only decides which task wins. The fix is a different model shape, MMoE or PLE, which give the tasks separate expert networks (See A5.4.6).
  - **Why weights can't fix it:** the shared layers have one set of parameters. Say click wants one parameter at 10 and engagement wants it at 0. A loss weight only moves it toward one side, so one task wins and the other loses.
  - **MMoE** (multi-gate mixture of experts) replaces the shared layers with several small networks, called experts. Each task has its own gate: a small network that decides how much of each expert's output that task uses. So click and engagement can lean on different experts, and stop pulling on the same parameters.
  - **PLE** (progressive layered extraction) goes one step further. Each task gets its own private experts, plus shared experts for what both tasks need. It was built because MMoE still lets tasks pull against each other when there are many tasks.
- **More knobs.** Each head needs a loss weight: 2.0, 3.3 and 50.0 here (See A5.4.4). The weights must be set and tuned, and a weight that is too high makes its head's loss oscillate (See A5.4.5). With many heads, setting them by hand stops working (See A5.4.6).
- **Iteration gets slower.** Even if you only want to improve one task, you still have to revalidate all of them before shipping, so releases end up coupled together.

**MMoE and PLE in one picture.** In MMoE (left), both gates use Expert C (user interest) at 50%. But the click gate leans on Expert A (thumbnail appeal), and the engagement gate leans on Expert B (content quality). So a promo video with a strong thumbnail and weak content can raise the click prediction without pulling the engagement prediction up with it. In PLE (right), each gate puts most of its weight on its own private expert, 70% and 75%, and uses the shared experts only for what both tasks need.

<figure class="viz" id="viz-A5-2-1-experts">
<div class="pair">
<div>
<h4>MMoE: all experts shared</h4>
<svg viewBox="0 0 480 418" role="img" aria-label="MMoE: three shared experts. The click gate and the engagement gate each mix all three with their own weights">
<defs><marker id="arr-1-2-3-mmoe" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="40" y="8" width="150" height="32" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/><text x="115" y="29" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Click tower</text>
<rect x="290" y="8" width="150" height="32" rx="6" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/><text x="365" y="29" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Engagement tower</text>
<rect x="40" y="74" width="150" height="32" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/><text x="115" y="95" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Click gate</text>
<rect x="290" y="74" width="150" height="32" rx="6" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/><text x="365" y="95" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Engagement gate</text>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-1-2-3-mmoe)"><line x1="115" y1="74" x2="115" y2="43"/><line x1="365" y1="74" x2="365" y2="43"/></g>
<line x1="95" y1="106" x2="85" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="3.33" stroke-linecap="round"/>
<line x1="115" y1="106" x2="240" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="2.22" stroke-linecap="round"/>
<line x1="135" y1="106" x2="395" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="5.56" stroke-linecap="round"/>
<line x1="345" y1="106" x2="85" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="1.11" stroke-linecap="round"/>
<line x1="365" y1="106" x2="240" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="4.44" stroke-linecap="round"/>
<line x1="385" y1="106" x2="395" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="5.56" stroke-linecap="round"/>
<rect x="20" y="170" width="130" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="85" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Expert A</text><text x="85" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">thumbnail appeal</text>
<rect x="175" y="170" width="130" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="240" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Expert B</text><text x="240" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">content quality</text>
<rect x="330" y="170" width="130" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="395" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Expert C</text><text x="395" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">user interest</text>
<rect x="160" y="272" width="160" height="32" rx="6" fill="var(--mute)" fill-opacity="0.10" stroke="var(--mute)"/><text x="240" y="293" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Input (video + user)</text>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-1-2-3-mmoe)"><line x1="200" y1="272" x2="85" y2="219"/><line x1="240" y1="272" x2="240" y2="219"/><line x1="280" y1="272" x2="395" y2="219"/></g>
<g fill="none" stroke="var(--mute)" stroke-dasharray="4 4" stroke-width="1.2" marker-end="url(#arr-1-2-3-mmoe)"><polyline points="160,288 6,288 6,90 36,90"/><polyline points="320,288 474,288 474,90 444,90"/></g>
<rect x="6" y="318" width="468" height="44" rx="6" fill="var(--soft)"/><text x="18" y="335" font-size="12" fill="var(--mute)">Click gate weights</text><text x="18" y="354" font-size="14" font-weight="700" fill="var(--ink)">A 30% / B 20% / C 50%</text>
<rect x="6" y="368" width="468" height="44" rx="6" fill="var(--soft)"/><text x="18" y="385" font-size="12" fill="var(--mute)">Engagement gate weights</text><text x="18" y="404" font-size="14" font-weight="700" fill="var(--ink)">A 10% / B 40% / C 50%</text>
</svg>
</div>
<div>
<h4>PLE: private + shared experts</h4>
<svg viewBox="0 0 480 418" role="img" aria-label="PLE: a click-only expert, two shared experts and an engagement-only expert. Each gate reads its own private expert and the shared ones, never the other task's private expert">
<defs><marker id="arr-1-2-3-ple" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="40" y="8" width="150" height="32" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/><text x="115" y="29" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Click tower</text>
<rect x="290" y="8" width="150" height="32" rx="6" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/><text x="365" y="29" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Engagement tower</text>
<rect x="40" y="74" width="150" height="32" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/><text x="115" y="95" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Click gate</text>
<rect x="290" y="74" width="150" height="32" rx="6" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/><text x="365" y="95" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Engagement gate</text>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-1-2-3-ple)"><line x1="115" y1="74" x2="115" y2="43"/><line x1="365" y1="74" x2="365" y2="43"/></g>
<line x1="95" y1="106" x2="63" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="7.78" stroke-linecap="round"/>
<line x1="115" y1="106" x2="181" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="2.22" stroke-linecap="round"/>
<line x1="135" y1="106" x2="299" y2="170" stroke="var(--c3)" stroke-opacity="0.75" stroke-width="1.11" stroke-linecap="round"/>
<line x1="345" y1="106" x2="181" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="1.11" stroke-linecap="round"/>
<line x1="365" y1="106" x2="299" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="1.67" stroke-linecap="round"/>
<line x1="385" y1="106" x2="417" y2="170" stroke="var(--c4)" stroke-opacity="0.75" stroke-width="8.33" stroke-linecap="round"/>
<rect x="10" y="170" width="106" height="46" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/><text x="63" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Click-only</text><text x="63" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">private expert</text>
<rect x="128" y="170" width="106" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="181" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Shared 1</text><text x="181" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">both tasks</text>
<rect x="246" y="170" width="106" height="46" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><text x="299" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Shared 2</text><text x="299" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">both tasks</text>
<rect x="364" y="170" width="106" height="46" rx="6" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/><text x="417" y="190" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Engage-only</text><text x="417" y="207" font-size="12" fill="var(--mute)" text-anchor="middle">private expert</text>
<rect x="160" y="272" width="160" height="32" rx="6" fill="var(--mute)" fill-opacity="0.10" stroke="var(--mute)"/><text x="240" y="293" font-size="13" font-weight="700" fill="var(--ink)" text-anchor="middle">Input (video + user)</text>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-1-2-3-ple)"><line x1="200" y1="272" x2="63" y2="219"/><line x1="226.667" y1="272" x2="181" y2="219"/><line x1="253.333" y1="272" x2="299" y2="219"/><line x1="280" y1="272" x2="417" y2="219"/></g>
<g fill="none" stroke="var(--mute)" stroke-dasharray="4 4" stroke-width="1.2" marker-end="url(#arr-1-2-3-ple)"><polyline points="160,288 6,288 6,90 36,90"/><polyline points="320,288 474,288 474,90 444,90"/></g>
<rect x="6" y="318" width="468" height="44" rx="6" fill="var(--soft)"/><text x="18" y="335" font-size="12" fill="var(--mute)">Click gate weights</text><text x="18" y="354" font-size="14" font-weight="700" fill="var(--ink)">Own 70% / Shared 1 20% / Shared 2 10%</text>
<rect x="6" y="368" width="468" height="44" rx="6" fill="var(--soft)"/><text x="18" y="385" font-size="12" fill="var(--mute)">Engagement gate weights</text><text x="18" y="404" font-size="14" font-weight="700" fill="var(--ink)">Shared 1 10% / Shared 2 15% / Own 75%</text>
</svg>
</div>
</div>
<figcaption>Line thickness = gate weight. Dashed lines: each gate also reads the input, so its weights change per video. Left, MMoE: every expert is shared, and each gate mixes all three. Right, PLE: each task also has a private expert, and no line goes from a gate to the other task's private expert. Expert labels and weights are made up for illustration; a real model learns them in training.</figcaption>
</figure>
**At a glance**

| | Three separate models | One model, three heads |
|---|---|---|
| What trains the engagement prediction | its own labels only: 2-5% positive | all three labels, through the shared layers |
| Related tasks | each model learns "likes cooking" on its own | learned once, used by every head |
| Overfitting on rare engagement | high: 20 to 50 positives per 1,000 views | lower: the dense signals act as regularizers |
| Cost to run | three models to train, deploy and monitor; three full passes per candidate | one model; one shared pass, then three small heads |
| Tasks fighting | can't happen | can happen (See A5.2.4) |
| Loss weights | none: one loss per model | one per head: 2.0, 3.3 and 50.0 here (See A5.4.4) |
| Releases | each model ships on its own | a retrain for one head changes the shared layers, so all heads are checked again and ship together |

**The rule.** The ranker is one shared network with three heads. The click head (sigmoid) predicts P(click). The watch head (sigmoid) predicts P(watch>30s). The engagement head (softmax) predicts P(none), P(like), P(share) and P(rewatch). The loss is `L = w_CTR x L_CTR + w_watch x L_watch + w_eng x L_eng`, with BCE, BCE and softmax cross-entropy. This system ships multi-task learning, because per-task metrics, flexible weights and early conflict detection outweigh the extra complexity.

**What goes wrong.** A team that tracks only one combined number cannot tell which signal failed. In the clickbait example of A5.1.2, CTR rose from 8% to 11% while watch time per click fell from 195 to 150 seconds. Only separate signals show that one number rose while the other fell.

> KEY: One shared network learns from all three labels, and three heads keep the signals separate. Each head has its own label, loss and metrics. The engagement head is scored on 1 - P(none).

**Same pattern elsewhere.** An online store has common clicks and rare purchases. Its ranker can keep one head each for click, add-to-cart and purchase on one shared network (See A5.2.2). The rare purchase head then reads shared layers trained by the clicks and carts of every row. YouTube's published ranker uses MMoE for its conflicting tasks (Zhao et al., RecSys 2019). In general, a shared network with one head per step lets the rare step learn from the common steps. This works when the signals are steps toward one goal.

#### Check yourself

1. Walk through one training step for row B: clicked, watched 6 seconds, no engagement. Use the predictions 0.7, 0.6 and [0.6, 0.2, 0.15, 0.05]. Give each head's loss and the weighted total. Which parts of the network does each loss update?
2. Why does the engagement head learn better in the shared model than in a model of its own?
3. A store's ranker has heads for click, add-to-cart and purchase, and purchases are rare. How does the shared network help the purchase head? How would you score the purchase head offline?
4. Click and engagement fight on promo videos. A teammate doubles engagement's loss weight. Does that fix it?
5. After a retrain, the AUC of all three heads went up. Can the order the user sees still be worse? What would you check?

<details><summary>Answers</summary>

1. The click label is 1, so L_click = -log(0.7) = 0.3567. The watch label is 0, because 6 seconds is under 30, so L_watch = -log(1 - 0.6) = 0.9163. The engagement class is none, so L_eng = -log(0.6) = 0.5108. The weighted total is 2.0 x 0.3567 + 3.3 x 0.9163 + 50.0 x 0.5108 = 0.713 + 3.024 + 25.540 = 29.28. Each loss updates its own head. Through backpropagation all three gradients also reach the shared layers, where they add up.
2. In the shared model, the click and watch labels also train the layers that the engagement head reads. So it learns from far more data than its own 20 to 50 positives per 1,000 views. A model of its own sees only those few.
3. The shared layers are trained by the click and add-to-cart labels of every row. The purchase head reads those layers, so it benefits from many more labelled rows than its own few purchases. Offline, it is scored like any binary head: AUC and log loss on its own purchase label.
4. No. The weight only decides which task wins, so engagement gets better and click gets worse (See A5.4.5). The fight stays. The fix is MMoE or PLE, which give the two tasks separate experts.
5. Yes. The user sees the order of the blended score, and every head can improve while the blend gets worse. So check the blended output with its own metric, nDCG@10, next to each head's AUC and log loss.

</details>

*Source: core A5.2 (Architecture; Training; Per-signal metrics; Why Multi-Task?: Advantage 3, Transfer learning; Cost: coupled releases); core A5.2 (Approach 1: Multi-Task Learning; Approach 3: Weighted Ensemble at Serving; Production choice); core A5.2 (Task Relationships: Positive vs Negative Transfer; Multi-Task Weighting at Scale; Conflict: architecture, not weights; Detecting negative transfer without reading curves); core A5.3 (Multi-Task Heads); core A5.5 (Serving: Predictions to Rankings); core A7.6 (Which Metrics You Would Actually Report; log loss); qa Q4, Q6, Q29, Q30, Q31, Q69; review R02 #6, R02 #25.*

### A5.2.2 Alternatives to multi-task heads


**The question.** What are the other ways to combine the three signals, and why are they not the default?

There are three alternatives: a composite label, separate models with a serving ensemble, and learning-to-rank. Each one gives up something that multi-task heads keep. Multi-task heads keep the ensemble's serving blend and add shared layers, so they are the default.

**The labels.** Each training row is one impression: one video shown to one user. Every design starts from the same three labels.

> EXAMPLE: The three labels of one impression, and how often each is positive in the training set.
>
> | Signal | Label | Positive rate in the training set |
> |---|---|---|
> | Click | clicked or not | 50% of rows |
> | Watch time | watched more than 30 seconds (watch>30s) or not | 30% of rows, which is 60% of clicks |
> | Engagement | none, like, share or rewatch | 2% of rows have any engagement, which is 4% of clicks |
>
> The 50% is after negative downsampling, which keeps one non-click per click. The product's real click rate is 8.5% (See A2.1.5). Downsampling drops only non-clicked rows, so a rate per click is the same in the training set and in the product. The product's engagement range is 2-5% of plays. Watch time and engagement need a click first, so their rates cannot exceed the click rate.

> FIXED: Older notes gave the watch rate as "30% of impressions" and engagement as "2-5%", in the same column as the training-set click rate of 50%. That mixed training-set rates with product rates. In the training set, watch>30s is 30% of rows and engagement is 2% of rows. In the product, per impression, they are 5.1% and 0.34% (See A2.1.5).

> EXAMPLE: Five impressions, used through this topic.
>
> | Row | What the user did | Click | Watch>30s | Engagement |
> |---|---|---|---|---|
> | A | clicked, watched 240 s, liked | 1 | 1 | like |
> | B | clicked, watched 6 s | 1 | 0 | none |
> | C | did not click | 0 | 0 | none |
> | D | clicked, watched 45 s | 1 | 1 | none |
> | E | clicked, watched 20 s, shared | 1 | 0 | share |

**Three designs, on row D.** Row D clicked, watched 45 seconds, and did not like, share or rewatch.

| Design | What it stores and trains | Row D |
|---|---|---|
| 1. Multi-task | 3 labels. One model: shared layers, then 3 output heads (a head is a small final layer that makes one task's prediction). Each head has its own loss; the trainer adds them with loss weights | click 1, watch>30s 1, engagement none |
| 2. Composite label | 1 bit from a rule: `positive = (click AND watch>30s) OR engagement`. One head, one loss, binary cross-entropy (BCE) | (1 AND 1) OR 0 = 1, a positive |
| 3. Ensemble at inference | 3 labels, 3 separate models. At serving, a weighted sum such as `0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x P(any engagement)` | each model gets its own label |

<figure class="viz" id="viz-A5-2-2-approaches">
<svg viewBox="0 0 720 296" role="img" aria-label="Three ways to combine three signals: one model with shared layers and three heads, one model trained on a composite label, and three separate models blended at serving">
<defs><marker id="arr-2-3-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle"><text x="120" y="18">1. Multi-task</text><text x="360" y="18">2. Composite label</text><text x="600" y="18">3. Ensemble at inference</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="120" y="36">one model, three heads</text><text x="360" y="36">one model, one label</text><text x="600" y="36">three separate models</text></g>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="60" y="48" width="120" height="28" rx="6"/><rect x="300" y="48" width="120" height="28" rx="6"/><rect x="540" y="48" width="120" height="28" rx="6"/>
<rect x="280" y="94" width="160" height="34" rx="6"/>
<rect x="492" y="94" width="68" height="34" rx="6"/><rect x="566" y="94" width="68" height="34" rx="6"/><rect x="640" y="94" width="68" height="34" rx="6"/>
<rect x="310" y="146" width="100" height="28" rx="6"/>
<rect x="22" y="192" width="194" height="28" rx="6"/><rect x="300" y="192" width="120" height="28" rx="6"/><rect x="492" y="192" width="216" height="28" rx="6"/>
</g>
<rect x="20" y="94" width="200" height="34" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<g fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"><rect x="22" y="146" width="62" height="28" rx="6"/><rect x="88" y="146" width="62" height="28" rx="6"/><rect x="154" y="146" width="62" height="28" rx="6"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="120" y="67">features</text><text x="360" y="67">features</text><text x="600" y="67">features</text>
<text x="120" y="116">shared layers</text><text x="360" y="116">one model</text>
<text x="526" y="108">click</text><text x="526" y="123">model</text><text x="600" y="108">watch</text><text x="600" y="123">model</text><text x="674" y="108">eng.</text><text x="674" y="123">model</text>
<text x="53" y="165">click</text><text x="119" y="165">watch</text><text x="185" y="165">eng.</text><text x="360" y="165">one head</text>
<text x="526" y="165">P(click)</text><text x="600" y="165">P(watch)</text><text x="674" y="165">P(eng.)</text>
<text x="119" y="211">blend 0.5 / 0.3 / 0.2</text><text x="360" y="211">P(positive)</text><text x="600" y="211">blend 0.5 / 0.3 / 0.2</text>
<text x="120" y="244">train: 3 losses, weighted sum</text><text x="360" y="244">train: 1 loss on 1 label</text><text x="600" y="244">train: 3 models, separately</text>
</g>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="120" y="264">loss weights 2.0 / 3.3 / 50.0</text><text x="360" y="264">label = (click AND watch&gt;30s)</text><text x="360" y="282">OR engagement</text><text x="600" y="264">no shared layers</text>
</g>
<g stroke="var(--mute)" stroke-width="1.5" fill="none" marker-end="url(#arr-2-3-1)">
<path d="M120 76 V92"/><path d="M53 128 V144"/><path d="M119 128 V144"/><path d="M185 128 V144"/><path d="M53 174 V190"/><path d="M119 174 V190"/><path d="M185 174 V190"/>
<path d="M360 76 V92"/><path d="M360 128 V144"/><path d="M360 174 V190"/>
<path d="M600 76 L528 92"/><path d="M600 76 V92"/><path d="M600 76 L672 92"/><path d="M526 128 V150"/><path d="M600 128 V150"/><path d="M674 128 V150"/><path d="M526 172 V190"/><path d="M600 172 V190"/><path d="M674 172 V190"/>
</g>
</svg>
<figcaption>Approaches 1 and 3 both blend three predictions at serving. They differ in training: one model with shared layers, against three separate models. Approach 2 turns the three signals into one label before training.</figcaption>
</figure>
This system uses design 1. Its model and shapes are in A5.2.1 (See A5.2.1). The alternatives come next, one at a time, and then a fourth design, learning-to-rank.

**1. Composite label.** A composite label combines the signals into one bit before training. The rule puts domain knowledge into the label: the team's definition of a good recommendation.

```
positive = (click AND watch>30s) OR engagement
negative = every other row      # includes a click watched under 30 seconds with no engagement
```

One binary head then trains with one loss: `L = BCE(logits, label)`. Here is the rule applied to the five rows.

1. Row A clicked and watched 240 seconds, so the first part holds. Positive.
2. Row B clicked but watched only 6 seconds, and has no engagement. Negative.
3. Row C did not click. Negative.
4. Row D clicked and watched 45 seconds. Positive.
5. Row E watched only 20 seconds, but it shared the video, so the OR part holds. Positive.

Five different outcomes become two labels. A, D and E share the label 1, although only A has all three signals. B and C share the label 0, although B is a click and C is not. Row B is the clickbait pattern: a click followed by an exit. The composite label has no value for "clicked but did not watch".

<figure class="viz" id="viz-A5-2-2-labels">
<svg viewBox="0 0 720 252" role="img" aria-label="Rows A to E grouped by the composite label into two groups, and the same rows with their three head labels, five different label sets">
<text x="4" y="20" font-size="14" font-weight="700" fill="var(--ink)">Composite label: one bit per row</text>
<text x="372" y="20" font-size="14" font-weight="700" fill="var(--ink)">Three heads: three labels per row</text>
<line x1="352" y1="6" x2="352" y2="246" stroke="var(--line)"/>
<rect x="4" y="32" width="332" height="88" rx="8" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/>
<rect x="4" y="132" width="332" height="88" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<g font-size="13" fill="var(--ink)"><text x="14" y="52">label 1</text><text x="14" y="152">label 0</text></g>
<g stroke="var(--line)" fill="var(--panel)">
<rect x="70" y="58" width="80" height="50" rx="6"/><rect x="160" y="58" width="80" height="50" rx="6"/><rect x="250" y="58" width="80" height="50" rx="6"/>
<rect x="160" y="158" width="80" height="50" rx="6"/>
</g>
<rect x="70" y="158" width="80" height="50" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<g text-anchor="middle" fill="var(--ink)">
<text x="110" y="79" font-size="15" font-weight="700">A</text><text x="110" y="98" font-size="13">240 s, like</text>
<text x="200" y="79" font-size="15" font-weight="700">D</text><text x="200" y="98" font-size="13">45 s</text>
<text x="290" y="79" font-size="15" font-weight="700">E</text><text x="290" y="98" font-size="13">20 s, share</text>
<text x="110" y="179" font-size="15" font-weight="700">B</text><text x="110" y="198" font-size="13">6 s</text>
<text x="200" y="179" font-size="15" font-weight="700">C</text><text x="200" y="198" font-size="13">no click</text>
</g>
<text x="4" y="242" font-size="13" fill="var(--mute)">5 different outcomes, 2 labels</text>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="384" y="48">row</text><text x="470" y="48">click</text><text x="565" y="48">watch&gt;30s</text><text x="665" y="48">engagement</text></g>
<rect x="364" y="94" width="352" height="28" rx="5" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="384" y="84" font-weight="700">A</text><text x="470" y="84">1</text><text x="565" y="84">1</text><text x="665" y="84">like</text>
<text x="384" y="113" font-weight="700">B</text><text x="470" y="113">1</text><text x="565" y="113">0</text><text x="665" y="113">none</text>
<text x="384" y="142" font-weight="700">C</text><text x="470" y="142">0</text><text x="565" y="142">0</text><text x="665" y="142">none</text>
<text x="384" y="171" font-weight="700">D</text><text x="470" y="171">1</text><text x="565" y="171">1</text><text x="665" y="171">none</text>
<text x="384" y="200" font-weight="700">E</text><text x="470" y="200">1</text><text x="565" y="200">0</text><text x="665" y="200">share</text>
</g>
<text x="372" y="242" font-size="13" fill="var(--mute)">5 different outcomes, 5 different label sets</text>
</svg>
<figcaption>Left: the composite rule puts A, D and E in one group and B and C in the other. Right: the three heads give every row its own labels. Row B, a click followed by an exit after 6 seconds, ends up in the same group as row C, which has no click.</figcaption>
</figure>
The composite label has real advantages. It is simpler: one loss, one head and no loss weights to tune, so it has fewer hyperparameters. The label is fixed when the data is written. And its rule states the team's definition of a good recommendation explicitly. It also has four costs.

1. **Information.** Three signals become one bit, as rows A to E show. A click with 45 seconds and no engagement, and a click with 10 minutes and a share, get the same label. So the model cannot learn that the second was worth more. A click watched for 5 seconds leaves no record of the click: it gets the same 0 as a row with no click.
2. **Flexibility.** The rule is fixed when the labels are written. Suppose the team decides that engagement now matters more than watch time. The multi-task system changes a serving blend weight. That is a configuration change, and it can be A/B tested the same day (See A5.5.3). The composite system must write a new rule, relabel every row and retrain.
3. **Monitoring.** The composite model has one output, so it reports one number and has no per-signal metric. The multi-task model reports a metric per head, so a conflict between signals shows early. CTR going up while watch time per click goes down is the clickbait signal (See A2.2.6). The composite model cannot show which signal failed.
4. **Relationships between tasks.** The multi-task model learns how the signals relate. For example, click and watch time share an interest signal, so learning one helps the other (See A5.2.4). The composite model trains only on their combination.

> FIXED: Older notes wrote the composite rule as "click AND watch>30%". The threshold is 30 seconds of watching, the same threshold as the watch head's label. 30% would be a completion rate, which this system only monitors (See A2.2.5).

> FIXED: An older version of this rule defined the negative as "not clicked". That left one kind of row with no label: a click watched under 30 seconds with no engagement. The negative is every row that is not positive, so that row is a negative.

**2. Separate models with a serving ensemble.** Three independent binary classifiers train on click, watch>30s and engagement. At serving, a weighted sum combines their outputs.

```
score = 0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x (1 - P(no engagement))
```

Its advantages come from the blend. The blend weights can be A/B tested without retraining. Each signal is optimized on its own. And the weights can differ per user segment. Its costs come from the separate training. The three models share no representation. So they miss the relationships between the signals (See A5.2.4). They also have no way to enforce a trade-off between the signals during training. And serving costs more: each candidate needs three full forward passes, where multi-task heads need one pass through the shared layers, then three small heads.

**3. Learning-to-rank.** Learning-to-rank (LTR) trains the model on a ranking metric of the whole list, instead of on each video's labels. Two such metrics are nDCG and MRR (See A7.3.5). nDCG@10 is a score between 0 and 1. It is higher when the relevant videos are near the top of the 10. MRR is the average over users of 1 / (position of the first relevant video). A user whose first relevant video is in position 2 adds 1 / 2 = 0.5. LTR trains with one of two kinds of loss. A pairwise loss compares two videos for the same user, and it is lower when the better one scores higher. A listwise loss scores the whole ordered list at once. Topic A5.2.3 compares the loss families (See A5.2.3).

Compare LTR with the ranker of A5.2.1. That ranker is pointwise: it scores each video on its own (See A1.3.3). LTR's advantage is that its loss looks at the order of videos within one request, which is what nDCG measures. No loss optimizes nDCG itself. nDCG depends on a sort, so its gradient is 0 almost everywhere, and each LTR loss is a smooth stand-in for it. LTR has three costs.

- It is complex to implement, because a listwise loss is complex.
- It is hard to combine with several business signals. nDCG and MRR read one relevance value per video. So the three signals must become one value before training, as in the composite label.
- It is less interpretable. The model outputs one ranking score per video, with no P(click) or P(watch>30s) to read.

> FIXED: Earlier notes said that LTR optimizes the ranking objective directly. An LTR loss only stands in for nDCG, because nDCG itself gives no gradient to train on.

The figure puts the four designs side by side. Each magenta dot marks where the three signals become one number.

<figure class="viz" id="viz-A5-2-2-merge">
<svg viewBox="0 0 720 360" role="img" aria-label="Four designs on one timeline of labels, training and serving, showing where the click, watch and engagement signals merge into one number in each design">
<defs><marker id="arr-5-2-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--ink)"/></marker></defs>
<g font-size="14" font-weight="700" fill="var(--mute)" text-anchor="middle"><text x="250" y="22">Labels</text><text x="410" y="22">Training</text><text x="570" y="22">Serving</text></g>
<g stroke-width="3"><line x1="150" y1="42" x2="170" y2="42" stroke="var(--c1)"/><line x1="232" y1="42" x2="252" y2="42" stroke="var(--c4)"/><line x1="338" y1="42" x2="358" y2="42" stroke="var(--c3)"/></g>
<circle cx="468" cy="42" r="6" fill="var(--c2)"/>
<g font-size="13" fill="var(--ink)"><text x="176" y="47">click</text><text x="258" y="47">watch&gt;30s</text><text x="364" y="47">engagement</text><text x="480" y="47">the signals become one number</text></g>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="8" y="89">Composite label</text><text x="8" y="165">Learning-to-rank</text><text x="8" y="241">Separate models</text><text x="8" y="317">Multi-task heads</text></g>
<rect x="380" y="294" width="60" height="36" rx="5" fill="var(--soft)" stroke="var(--ink)"/>
<g fill="none" stroke-width="2.5">
<path d="M150 74 H214 L250 84" stroke="var(--c1)"/><path d="M150 84 H250" stroke="var(--c4)"/><path d="M150 94 H214 L250 84" stroke="var(--c3)"/>
<path d="M150 150 H214 L250 160" stroke="var(--c1)"/><path d="M150 160 H250" stroke="var(--c4)"/><path d="M150 170 H214 L250 160" stroke="var(--c3)"/>
<path d="M150 224 H534 L570 236" stroke="var(--c1)"/><path d="M150 236 H570" stroke="var(--c4)"/><path d="M150 248 H534 L570 236" stroke="var(--c3)"/>
<path d="M150 300 H534 L570 312" stroke="var(--c1)"/><path d="M150 312 H570" stroke="var(--c4)"/><path d="M150 324 H534 L570 312" stroke="var(--c3)"/>
</g>
<g stroke="var(--ink)" stroke-width="3" marker-end="url(#arr-5-2-2)"><line x1="250" y1="84" x2="684" y2="84"/><line x1="250" y1="160" x2="684" y2="160"/><line x1="570" y1="236" x2="684" y2="236"/><line x1="570" y1="312" x2="684" y2="312"/></g>
<g fill="var(--panel)" stroke="var(--ink)"><rect x="380" y="72" width="60" height="24" rx="5"/><rect x="380" y="148" width="60" height="24" rx="5"/><rect x="380" y="219.5" width="60" height="9" rx="2"/><rect x="380" y="231.5" width="60" height="9" rx="2"/><rect x="380" y="243.5" width="60" height="9" rx="2"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="410" y="89">BCE</text><text x="410" y="165">nDCG</text></g>
<g fill="var(--c2)"><circle cx="250" cy="84" r="6"/><circle cx="250" cy="160" r="6"/><circle cx="570" cy="236" r="6"/><circle cx="570" cy="312" r="6"/></g>
<g font-size="13" fill="var(--mute)"><text x="8" y="118">Three signals become one bit in the label pipeline. To rebalance: new rule, relabel, retrain.</text><text x="8" y="194">Three signals become one relevance value per video. To rebalance: relabel, retrain.</text><text x="8" y="270">Three models that share nothing. To rebalance: edit the blend weights, with no retrain.</text><text x="8" y="348">One model with shared layers and three heads. To rebalance: edit the blend, with no retrain.</text></g>
</svg>
<figcaption>Each row is one design. In the composite label and learning-to-rank, the signals merge before training, so the balance is fixed in the labels. In the two lower rows they stay separate until the serving blend. The grey box in the last row is the shared layers that all three signals train.</figcaption>
</figure>
**Why multi-task heads are the default.** Multi-task heads keep the strength of the ensemble. Their three outputs are blended at serving with 0.5 / 0.3 / 0.2, so the balance is configuration, with no retrain (See A5.5.1). They add the shared layers, so the signals help each other in training, as click and watch time do (See A5.2.4). Each head keeps its own metric, so a conflict between signals shows early, and each head has its own loss weight. The composite label and LTR fix the balance before training. The ensemble keeps the balance in configuration, but its models train apart. Multi-task's own cost is more complexity and more hyperparameters.

- The blend weights 0.5 / 0.3 / 0.2 are a different set from the loss weights 2.0 / 3.3 / 50.0 (See A5.4.4).
- A simpler network, DeepFM, is also an alternative to DCNv2. That choice concerns the architecture, so it is covered with the network (See A5.3.10).

**At a glance**

| | 1. Multi-task | 2. Composite label | 3. Ensemble at inference | 4. Learning-to-rank |
|---|---|---|---|---|
| Models | 1, with shared layers and 3 heads | 1, with 1 head | 3, trained separately | 1, with one ranking score per video |
| Labels | 3 | 1 bit, made by a rule | 3 | 1 relevance value per video |
| Where the signals become one number | in the serving blend | in the label pipeline, before training | in the serving blend | before training, in the relevance value |
| Metrics per task | yes | no: one number | yes | no: one ranking score |
| To give engagement more weight | raise the engagement blend weight, a config change; loss weights need a retrain | write a new rule, relabel every row, retrain | raise the engagement blend weight, a config change | redefine the relevance value, relabel, retrain |
| Complexity | three loss weights to tune | one loss, no weights | three models to train, deploy and monitor | a complex listwise loss |
| Main strength | per-task metrics show conflicts early; weights can be tuned | simplest: one loss, one head, domain logic in the label | each signal is optimized on its own | the loss looks at the order within a request |
| Main cost | more complexity and more hyperparameters | three signals become one bit | the models train apart and miss the relationships between signals | hard to combine several business signals; less interpretable |

**The rule.** Multi-task heads are the default. They keep three labels, a metric per head, and the ensemble's serving blend, which changes without a retrain. They also add the shared layers that the ensemble lacks. The composite label and learning-to-rank fix the balance between the signals before training, so changing it needs relabelling and a retrain. A composite label fits a simple binary decision, where one bit is the whole question.

**What goes wrong.**

- A composite model reports one number for all three signals. Suppose clicks rise while watching falls. The composite metric changes, but it does not show which signal changed. In the example of A5.1.2, CTR rose from 8% to 11% while watch time per click fell from 195 to 150 seconds. The multi-task model shows the click head's metric rising and the watch head's metric falling. That is the clickbait pattern.
- With separate models, the engagement model trains alone on its 2% positives. It gets no help from the click and watch labels of the same rows.

> KEY: Multi-task heads keep three labels, three metrics and a serving blend that changes without a retrain. The composite label and learning-to-rank fix the balance of the signals before training. The ensemble keeps the blend, but its three models share nothing.

**Same pattern elsewhere.** A store's ranker can keep one head each for click, add-to-cart and purchase, and blend them at serving by the value of each event (See A5.5.3). A job site has three signals: "applied", "shortlisted" and "hired". To train LTR, the site must first decide how much a shortlist counts against a hire. Only then can it write one relevance value per job and train on nDCG. A multi-task ranker keeps one head per signal and sets the balance in its serving blend. In general, a design that merges the signals before training must retrain to change their balance.

#### Check yourself

1. Follow row D (clicked, watched 45 seconds, no engagement) through the first three designs. What labels, outputs and losses does each have?
2. Apply the composite rule to rows A to E. Which rows share a label, and what does each shared label fail to record?
3. For each of the four designs, say where the three signals become one number. Then walk through what the team must do when the business wants engagement to count more, for example more than watch time.
4. A news app trains one label: positive = (opened AND read to the end) OR shared. Opens rise, and reading to the end falls. What can the team see with this label, and what would three heads show?
5. A music app ranks songs by "played", "played to the end" and "saved". A teammate proposes learning-to-rank on nDCG. What must the team decide before training? What can it no longer see on its dashboard?
6. The ensemble and the multi-task ranker blend the same three outputs at serving. Why does the multi-task engagement head learn better from the same data?

<details><summary>Answers</summary>

1. Multi-task: three labels (1, 1, none), one model, three outputs, three weighted losses added. Composite: one bit, (1 AND 1) OR 0 = 1, one output, one loss. Ensemble: three labels, three models, each with one output and one loss.
2. A, D and E get 1, and B and C get 0. The 1 does not record that only A has all three signals: D has no engagement, and E watched only 20 seconds. The 0 does not record that B clicked and left after 6 seconds, while C never clicked. So the clickbait pattern in B gets the same label as no interest at all.
3. Composite label: in the label pipeline, where a rule makes one bit. The team writes a new rule, relabels every row and retrains. Learning-to-rank: before training, where the signals become one relevance value per video. The team redefines that value, relabels and retrains. Ensemble: in the serving blend. The team raises the engagement blend weight, which is a config change with no retrain. Multi-task heads: also in the serving blend, so the same config change works, A/B tested without retraining. The loss weights stay as they are.
4. With one label, the team sees one rate change, and it cannot tell which part changed. With three heads, the open metric rises while the read-to-the-end metric falls. That is the clickbait pattern of A2.2.6, visible as soon as it starts.
5. nDCG reads one relevance value per song. So the team must decide before training how much a save counts against a full play and a play. That decision is written into the labels. Changing it later means relabelling and retraining. The model outputs one ranking score per song, so the dashboard has no separate prediction for plays, full plays or saves.
6. The separate engagement model trains only on its own labels, which are positive on 2% of rows. The multi-task engagement head reads shared layers that the click and watch labels of every row also train. Those labels are positive on 50% and 30% of rows. The separate model never sees them.

</details>

*Source: core A5.2 (The Signal Combination Problem; Trade-off: MTL vs Composite Label; Why multi-task instead of composite; Multi-Task vs Composite Labels); core A5.2 (Approaches to Combining Signals; Production choice); core A5.2 (Strategy 1: Multi-Task; Strategy 2: Composite Label; Strategy 3: Learning-to-Rank; Strategy 4: A Simpler Architecture; Learning-to-Rank); core A2.1 (Note on the label rates); core A5.3 (Multi-Task Heads); core A5.5 (Scoring at Serving Time); core A7.3 (nDCG; MRR); qa Q4, Q7, Q31, Q69; review R01 #8, R02 #6, R02 #25.*

### A5.2.3 Learning-to-rank losses: pointwise, pairwise, listwise

> NOTE: Not in the notes yet. Core A5.2 and the outline cover this topic (overview.html).

### A5.2.4 Positive and negative transfer


**The question.** When does learning one task help another, and when do two tasks work against each other?

**Every task changes the same shared numbers.** Each task's gradient gives a change for the shared layers, and the update adds the changes of all tasks (See B1.1.1). So the question is whether the changes point the same way.

> EXAMPLE: A shared layer with only two numbers. The change each task's gradient gives them on two kinds of batch. The numbers are an illustration.
>
> | Batch | Task | Change to number 1 | Change to number 2 |
> |---|---|---|---|
> | videos the users are interested in | click | +0.4 | +0.3 |
> | | watch | +0.3 | +0.4 |
> | | sum | +0.7 | +0.7 |
> | short promo videos | click | +0.4 | +0.3 |
> | | engagement | -0.4 | -0.2 |
> | | sum | 0.0 | +0.1 |

- **Positive transfer (interest batch).** Interested users click more and watch longer. So both losses decrease when the shared numbers encode "this user likes this kind of video". The changes add up to +0.7 and +0.7, larger than either alone, so both tasks learn faster together.
- **Negative transfer (promo batch).** A short promo gets clicks from curiosity, but users leave early and don't engage. Click pushes such videos up, engagement pushes them down. On number 1 the changes cancel; on number 2 only +0.1 is left.
- **The cosine measures it.** The angle between two tasks' change arrows shows whether they agree. Its cosine is +1 for the same direction, 0 at a right angle, -1 for opposite. Here click and watch have 0.96, click and engagement -0.98. It works the same with many numbers (See A5.2.5).

<figure class="viz" id="viz-A5-2-4-angle">
<div class="ctl"><label for="s232">Angle between the two tasks' steps</label><input type="range" id="s232" min="30" max="180" step="15" value="30"><output id="o232"></output></div>
<svg viewBox="0 0 720 292" role="img" aria-label="Two tasks' steps for two shared numbers drawn as arrows, with their sum and the cosine of the angle between them"></svg>
<figcaption>Illustration: each task's gradient gives a step for two shared numbers, drawn as an arrow, and the update is their sum. Past 90 degrees the cosine is negative, and part of each step points against the other. Past 120 degrees the sum is shorter than either step, and at 180 degrees the steps cancel.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-2-4-angle'),svg=f.querySelector('svg'),r=f.querySelector('#s232'),o=f.querySelector('#o232');
const O={x:230,y:236},L=130,a0=15*Math.PI/180,R=Math.PI/180;
const P=(a,l)=>({x:O.x+l*Math.cos(a),y:O.y-l*Math.sin(a)});
const mk=(id,c)=>`<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${c}"/></marker>`;
const lab=(p,a,txt,col)=>{const dx=Math.cos(a),dy=-Math.sin(a),an=dx>0.3?'start':dx<-0.3?'end':'middle';return `<text x="${(p.x+14*dx).toFixed(1)}" y="${(p.y+14*dy+5).toFixed(1)}" text-anchor="${an}" font-size="14" fill="${col}">${txt}</text>`};
const draw=()=>{const th=+r.value,t=th*R;o.textContent=th+' degrees';
const p1=P(a0,L),p2=P(a0+t,L),s={x:p1.x+p2.x-O.x,y:p1.y+p2.y-O.y},c=Math.cos(t),m=2*Math.cos(t/2);
const cs=(Math.abs(c)<0.005?0:c).toFixed(2);
const msg=th===180?'Opposite directions: the two steps cancel. Negative transfer.':th>90?'Negative cosine: part of each step points against the other. Negative transfer.':th===90?'Cosine 0: neither step adds to or takes away from the other.':'Positive cosine: the steps partly agree. Positive transfer.';
const sa=Math.atan2(O.y-s.y,s.x-O.x),q1=P(a0,34),q2=P(a0+t,34);
let g=`<defs>${mk('m232a','var(--c1)')}${mk('m232b','var(--c2)')}${mk('m232c','var(--ink)')}</defs>
<text x="8" y="22" font-size="15" fill="var(--ink)">Angle ${th} degrees. Cosine ${cs}. The sum is ${m.toFixed(2)} times one task's step.</text>
<text x="8" y="46" font-size="15" fill="var(--ink)">${msg}</text>
<path d="M${q1.x.toFixed(1)} ${q1.y.toFixed(1)} A34 34 0 0 0 ${q2.x.toFixed(1)} ${q2.y.toFixed(1)}" fill="none" stroke="var(--mute)"/>
<line x1="${O.x}" y1="${O.y}" x2="${p1.x.toFixed(1)}" y2="${p1.y.toFixed(1)}" stroke="var(--c1)" stroke-width="3" marker-end="url(#m232a)"/>
<line x1="${O.x}" y1="${O.y}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="var(--c2)" stroke-width="3" marker-end="url(#m232b)"/>`;
if(m>0.15)g+=`<line x1="${O.x}" y1="${O.y}" x2="${s.x.toFixed(1)}" y2="${s.y.toFixed(1)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 4" marker-end="url(#m232c)"/>`;
g+=lab(p1,a0-30*R,'click task','var(--c1)')+lab(p2,a0+t+30*R,'other task','var(--c2)');
if(m>0.5)g+=lab(s,sa,'sum: the update','var(--ink)');
g+=`<circle cx="${O.x}" cy="${O.y}" r="4" fill="var(--ink)"/>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Class imbalance decides who wins a conflict.** For a head with BCE, the gradient on one row's score is `p - y` (p the prediction, y the label). Call its size the push. A positive row pushes up by 1 - p. A negative row pushes down by p.

> EXAMPLE: One batch of 128 rows. Both heads predict p = 0.5 for every row. Engagement is treated as one yes or no label here.
>
> | | Click head | Engagement head |
> |---|---|---|
> | Positive rows | 64 (50%) | 2.56 (2%), on average |
> | Negative rows | 64 | 125.44 |
> | Push up from the positives, 1 - p = 0.5 each | 32 | 1.28 |
> | Push down from the negatives, p = 0.5 each | 32 | 62.72 |
> | Total push | 64 | 64 |

- **The total push is the same, 64.** The total gradient doesn't shrink with the positive rate, because negatives push too.
- **The push toward positives is 25 times weaker** for engagement: 1.28 against 32, the same ratio as 2.56 positives against 64.
- **So on promo videos the update follows click.** With equal weights, the model learns little about what an engagement positive looks like. Loss weights fix this (See A5.4.4).

**The pair is not fixed.** Click and engagement conflict on curiosity clicks. In data where the users who click are mostly the users who engage, the same pair shares the interest signal and helps each other.

**What goes wrong.** With equal weights, the click head's metrics improve while the engagement head's stay flat or get worse (See A5.2.5).

#### Check yourself

1. Walk through what a batch of promo videos does to the shared numbers, and why class imbalance makes it worse, using a batch of 128.
2. A teammate says negative transfer needs one common task and one rare task. What is wrong, and what does imbalance add?

<details><summary>Answers</summary>

1. Click pushes promo videos up (+0.4, +0.3), engagement pushes them down (-0.4, -0.2), so the sum is only (0.0, +0.1). The batch has 64 click positives and 2.56 engagement positives, so click's push toward its positives is 25 times stronger, and the update mostly follows click.
2. Negative transfer comes from labels that disagree on the same videos, so two tasks with equal rates can still conflict. Imbalance decides which side wins: the rare task's push toward its positives is smaller.

</details>

*Source: core A5.2 (Task Relationships: Positive vs Negative Transfer; Detecting negative transfer without reading curves); core A2.1 (Two different click rates); core A2.1 (Multi-Task Learning: Why Equal Weights Fail); qa Q6, Q29.*

### A5.2.5 Detecting negative transfer


**The question.** After 10 epochs, which measurements show that two tasks conflict, and how do you name the conflict?

> EXAMPLE: A model trained with equal loss weights. After 10 epochs the dashboard shows:
>
> | Sign | Click | Engagement |
> |---|---|---|
> | 1. Loss at epoch 1 -> epoch 10 | 0.50 -> 0.30 | 0.80 -> 0.75 |
> | 2. Recall on each task's own labels | 0.85 | 0.50 |
> | 3. Positive rows per batch of 128 | 64 | about 2.56 |

<figure class="viz" id="viz-A5-2-5-signs">
<svg viewBox="0 0 720 222" role="img" aria-label="Three warning signs after 10 epochs with equal weights: the losses, recall per task, and positives per batch, for click and engagement">
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="8" y="18">1. Loss per task</text><text x="252" y="18">2. Recall per task</text><text x="496" y="18">3. Positives per batch</text></g>
<g font-size="13" fill="var(--mute)"><text x="8" y="36">epoch 1 and epoch 10</text><text x="252" y="36">on each task's own labels</text><text x="496" y="36">batch of 128 rows</text></g>
<g stroke="var(--line)"><line x1="232" y1="10" x2="232" y2="214"/><line x1="476" y1="10" x2="476" y2="214"/></g>
<g stroke="var(--mute)"><line x1="50" y1="190" x2="190" y2="190"/><line x1="50" y1="186" x2="50" y2="194"/><line x1="190" y1="186" x2="190" y2="194"/><line x1="262" y1="190" x2="466" y2="190"/><line x1="506" y1="190" x2="710" y2="190"/></g>
<line x1="50" y1="130" x2="190" y2="170" stroke="var(--c1)" stroke-width="3"/><circle cx="50" cy="130" r="4" fill="var(--c1)"/><circle cx="190" cy="170" r="4" fill="var(--c1)"/>
<line x1="50" y1="70" x2="190" y2="80" stroke="var(--c2)" stroke-width="3"/><circle cx="50" cy="70" r="4" fill="var(--c2)"/><circle cx="190" cy="80" r="4" fill="var(--c2)"/>
<g font-size="13" fill="var(--ink)"><text x="42" y="134" text-anchor="end">0.50</text><text x="198" y="174">0.30</text><text x="42" y="74" text-anchor="end">0.80</text><text x="198" y="84">0.75</text></g>
<g font-size="13" text-anchor="middle"><text x="120" y="168" fill="var(--c1)">click</text><text x="120" y="64" fill="var(--c2)">engagement</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="50" y="208">epoch 1</text><text x="190" y="208">epoch 10</text></g>
<rect x="290" y="71" width="56" height="119" fill="var(--c1)" fill-opacity="0.45"/><rect x="390" y="120" width="56" height="70" fill="var(--c2)" fill-opacity="0.6"/>
<rect x="530" y="70" width="56" height="120" fill="var(--c1)" fill-opacity="0.45"/><rect x="630" y="185.2" width="56" height="4.8" fill="var(--c2)" fill-opacity="0.6"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="318" y="64">0.85</text><text x="418" y="113">0.50</text><text x="558" y="63">64</text><text x="658" y="178">2.56</text></g>
<text x="658" y="158" font-size="13" fill="var(--c2)" text-anchor="middle">25x fewer</text>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="318" y="208">click</text><text x="418" y="208">engagement</text><text x="558" y="208">click</text><text x="658" y="208">engagement</text></g>
</svg>
<figcaption>The three warning signs after 10 epochs with equal loss weights. Panel 1 draws only epochs 1 and 10, the two values the example gives.</figcaption>
</figure>

**Three signs**

- **The losses diverge.** Click decreased by 0.20, 40% of its start. Engagement decreased by 0.05, about 6%. So click learns and engagement has stalled.
- **Recall per task diverges.** 0.85 for click, 0.50 for engagement. So the model ranks well for click only.
- **The gradients are imbalanced.** 64 against about 2.56 positives per batch, a ratio of 25. So the push toward engagement positives is about 25 times weaker (See A5.2.4).

**Name the pair, not the symptom.** Suppose click improves, watch time stays flat, and engagement gets worse. Watch time agrees with click (both carry the interest signal), so it is not in conflict. Its flat loss is a symptom of click dominance. The diagnosis is "click and engagement conflict".

**The fix follows the diagnosis**

- Raise the engagement weight and lower the click weight.
- Keep watch time at a medium weight.
- Don't raise the watch weight: its changes point the same way as click's, so it adds to the side that already dominates.
- Then watch the engagement loss. Oscillation means the weight is too high; a stall means too low (See A5.4.5).

> WEAK: Easy to confuse: the head that shows a symptom, and the pair of tasks that conflict. A flat or worse head is where a problem shows. The conflict is between the two tasks whose labels disagree on the same videos. Ask: which two tasks disagree, and which head has the largest push? Raising the symptom head's weight, here watch time, makes it worse.

**Without reading curves.** Three curves can be read by eye; a hundred can't (See A5.4.6).

- **Single-task baseline:** train each head alone once, and flag any head whose multi-task AUC is below its single-task AUC. AUC is the chance a head scores a random positive above a random negative (See A7.4.2).
- **Gradient cosine:** cheaper. A negative cosine between two tasks' gradients at the shared layer means they change it in opposite directions.

#### Check yourself

1. Walk through the three signs with the numbers. What does each one show?
2. A job site trains "applied" (common), "shortlisted" (less common) and "hired" (rare). Applied improves, shortlisted stays flat, hired gets worse. Which pair do you investigate, and which weight do you raise?

<details><summary>Answers</summary>

1. Losses: click fell 40%, engagement about 6%, so only click learns. Recall: 0.85 against 0.50, so the model ranks for click. Positives per batch: 64 against 2.56, so engagement's push toward its positives is 25 times weaker.
2. Applied and hired. Shortlisted is the symptom, like watch time. Raise the hired weight, lower the applied weight, keep shortlisted medium. A negative gradient cosine between applied and hired confirms it.

</details>

*Source: core A5.2 (Detecting Negative Transfer; Resolving Conflicts and Tuning Weights; Detecting negative transfer without reading curves); qa Q30, Q33, Q46.*

### A5.2.6 MMoE and PLE: how they work

> NOTE: Not in the notes yet. Core A5.2 and the outline cover this topic (overview.html).

#### What to remember

- The ranker is one shared network with three heads: click (sigmoid), watch>30s (sigmoid) and engagement (softmax over none, like, share and rewatch). The losses are BCE, BCE and softmax cross-entropy.
- Each head is scored with AUC and log loss, and the engagement head on 1 - P(none). The blended output needs its own metric, nDCG@10.
- Multi-task heads keep the ensemble's serving blend and add shared layers, so the rare engagement head learns from every row's click and watch labels. The composite label and learning-to-rank fix the balance of the signals before training.
- Tasks whose labels agree help each other: click and watch share the interest signal. Tasks whose labels disagree, like click and engagement on promo videos, push the shared layers in opposite directions. In the example their gradient cosines are 0.96 and -0.98.
- With equal weights, a batch of 128 holds 64 click positives and about 2.56 engagement positives. So the push toward engagement positives is 25 times weaker, while the total push of each head is the same, 64.
- Name a conflict by its pair. A flat head, such as watch time, can be a symptom of click dominance. Without reading curves, a single-task baseline per head or a negative gradient cosine finds the conflict.
- A loss weight only decides which task wins a conflict. MMoE and PLE remove it by giving the tasks separate expert networks.
