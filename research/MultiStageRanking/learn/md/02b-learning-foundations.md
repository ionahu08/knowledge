## 2.2 Contrastive learning for retrieval

Retrieval must score any of about 3 billion videos (See 1.1.1), and most of them never appear in training. So its loss must teach a rule that also holds for unseen videos. This module builds that loss, InfoNCE, then covers its negatives, the popularity correction, hard negatives, temperature and new videos.

**Used later by:** the retrieval stage, which trains its two-tower model with this loss (See 4.4), and cold start for new videos (See 4.8). Also the click label (See 3.2) and advanced topics (See 10).

### 2.2.1 Why contrastive loss and not cross-entropy

**The question.** Retrieval must score any video in a catalog of 3 billion. Why can't a classification loss train a model for that job, and why can a contrastive loss?

> EXAMPLE: A small training log holds clicks on three videos: 5-minute pasta, baking bread and a guitar lesson. Tomorrow a creator uploads a fourth video, a salad recipe. A cooking fan opens the app. Can each model score the salad video?

| | Classifier (cross-entropy) | Two-tower model (contrastive loss) |
|---|---|---|
| Outputs | one output per class, each with its own row of weights. Here: pasta, baking, guitar | no output per video. The item tower turns any video's features (title, category, creator) into 64 numbers |
| Score | the output for that class, through a softmax | the dot product of the user's 64 numbers and the video's 64 numbers |
| What training learns | a class identity: which users click each training video | one scoring rule for all videos: clicked videos score above random ones |
| The salad video | no row, so no score, however well it fits | goes through the item tower, gets 64 numbers and a score |
| At scale | trained on 1 million videos, K = 1 million outputs. 99.97% of the 3-billion catalog has no score | every video gets a score |

<figure class="viz" id="viz-2-2-1-classes">
<svg viewBox="0 0 720 292" role="img" aria-label="Left: a classifier has one output per training video, so a new salad video has no output and no score. Right: the two-tower model passes every video, the new one included, through one shared item tower, so every video gets a score">
<defs><marker id="arr-2-2-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="8" y="20" font-size="15" font-weight="700" fill="var(--ink)">Classifier (cross-entropy)</text>
<text x="8" y="40" font-size="13" fill="var(--mute)">one output per video in the training log</text>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="8" y="98" width="100" height="44" rx="8"/><rect x="128" y="98" width="90" height="44" rx="8"/>
<rect x="240" y="56" width="100" height="30" rx="6"/><rect x="240" y="98" width="100" height="30" rx="6"/><rect x="240" y="140" width="100" height="30" rx="6"/>
</g>
<rect x="240" y="196" width="100" height="30" rx="6" fill="none" stroke="var(--c2)" stroke-dasharray="5 4"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="58" y="125">user features</text><text x="173" y="125">classifier</text>
<text x="290" y="76">pasta score</text><text x="290" y="118">baking score</text><text x="290" y="160">guitar score</text>
<text x="290" y="216" fill="var(--c2)">salad (new)</text>
</g>
<g font-size="13" fill="var(--c2)"><text x="240" y="248">no output,</text><text x="240" y="266">so no score</text></g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-2-2-1)"><path d="M110 120 H124"/><path d="M220 120 L236 73"/><path d="M220 120 L236 113"/><path d="M220 120 L236 153"/></g>
<line x1="358" y1="8" x2="358" y2="284" stroke="var(--line)"/>
<text x="374" y="20" font-size="15" font-weight="700" fill="var(--ink)">Two-tower model (InfoNCE)</text>
<text x="374" y="40" font-size="13" fill="var(--mute)">one shared item tower for every video</text>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="374" y="56" width="100" height="44" rx="8"/><rect x="494" y="56" width="104" height="44" rx="8"/>
<rect x="374" y="130" width="100" height="44" rx="8"/><rect x="494" y="130" width="104" height="44" rx="8"/>
<rect x="622" y="93" width="92" height="44" rx="8"/>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="424" y="83">user features</text><text x="546" y="74">user tower</text><text x="546" y="92" fill="var(--mute)">64 numbers</text>
<text x="424" y="157">video features</text><text x="546" y="148">item tower</text><text x="546" y="166" fill="var(--mute)">64 numbers</text>
<text x="668" y="120">dot product</text><text x="668" y="182" font-weight="700">score</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-2-2-1)"><path d="M476 78 H490"/><path d="M476 152 H490"/><path d="M600 80 L618 106"/><path d="M600 150 L618 124"/><path d="M668 139 V164"/></g>
<text x="374" y="214" font-size="13" fill="var(--mute)">videos sent through the item tower:</text>
<g stroke="var(--line)" fill="var(--soft)"><rect x="374" y="224" width="62" height="28" rx="6"/><rect x="442" y="224" width="66" height="28" rx="6"/><rect x="514" y="224" width="62" height="28" rx="6"/></g>
<rect x="582" y="224" width="100" height="28" rx="6" fill="var(--c4)" fill-opacity="0.15" stroke="var(--c4)"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="405" y="243">pasta</text><text x="475" y="243">baking</text><text x="545" y="243">guitar</text><text x="632" y="243">salad (new)</text></g>
<text x="374" y="278" font-size="13" fill="var(--c4)">every video, old or new, gets a score</text>
</svg>
<figcaption>Left: the classifier has one output per video in the training log, so the salad video uploaded later has no output and no score. Right: one shared item tower turns any video's features into 64 numbers, so the new video gets a score like the others.</figcaption>
</figure>

- **Positives and negatives.** One training example is a user, the video they clicked (the positive), and some videos they didn't click (the negatives). The contrastive loss is small when the positive scores above every negative.
- **Both losses end in a softmax.** Both take -log of the right answer's probability. Cross-entropy's softmax runs over a fixed list of K classes. The contrastive softmax runs over the positive and this example's negatives, so the list changes every batch (See 4.4.1). The contrastive loss used here is InfoNCE (See 2.2.2).
- **Negatives are noise, not "unseen".** The negatives are real videos: usually the ones other users in the same batch clicked (See 2.2.3). So they are seen in training. The loss treats each one as noise, a random draw from the catalog, never as a class to remember. At serving, a random video is also noise for this user, so the rule learned in training is the rule needed at serving.
- **What goes wrong with a classifier.** It leaves 2,999 million of the 3 billion videos without a score, and every new upload too. So it could never retrieve a video that arrived after training.

**Same idea elsewhere.** CLIP matches images to captions with two towers, in-batch negatives and a temperature-scaled softmax (See 10.2.2). An online store gives a new product a vector from its title, category and brand, before any sales (See 4.8.2). A huge or growing set of answers needs shared towers, not one output per answer.

#### Check yourself

1. Why can't a classifier trained on 1 million videos score a video uploaded today, and how does the two-tower model score it?
2. A job site trains on applications to 50,000 job ads, and new ads are posted every hour. A teammate proposes one output per ad. What fails, and what do you propose?

<details><summary>Answers</summary>

1. The classifier has one output per training video, and the new video has none. The two-tower model's item tower turns the new video's title, category and creator into 64 numbers, and the dot product with the user gives a score. InfoNCE trained the rule "clicked above random", which applies to the new video too.
2. Ads posted after training have no output, so they can never be recommended. Use two towers with a contrastive loss: the ad tower turns any ad's title, company and location into a vector, so a new ad gets a score at once.

</details>

*Source: core 1.3 (Cross-Entropy vs Contrastive Loss; Precision on the Wording: "Noise," Not "Unseen"); core 3.2 (Architecture; Why Temperature Matters Here But Not in Classification); core 8.2 (CLIP-Text and CLIP-Image); qa Q21, Q28; review R01 #17.*

### 2.2.2 The InfoNCE loss

**The question.** What exactly does InfoNCE compute for one user? And why can't the model lower it by giving every video a high score?

InfoNCE is -log of the positive's share in one softmax over the positive and the negatives:

```
L = -log( exp(sim(u, i+)/T) / [ exp(sim(u, i+)/T) + sum_j exp(sim(u, i-_j)/T) ] )
```

- `u`: the user's embedding, 64 numbers from the user tower.
- `i+`: the positive, the video the user interacted with. `i-_j`: the negatives, j = 1 to N.
- `sim(u, i)`: cosine similarity, between -1 and 1. Both lists are L2-normalized to length 1, so it equals the dot product (See 2.1.3).
- `T`: the temperature, a fixed number that divides every score (See 2.2.6).

> EXAMPLE: User U1 clicked "5-minute pasta". Three negatives: baking bread, a guitar lesson and football highlights. T = 0.1, the top of the usual range, so dividing by T multiplies by 10.
>
> | Video | Role | Score | Score / T | exp | Share |
> |---|---|---|---|---|---|
> | 5-minute pasta | positive | 0.30 | 3 | 20.09 | 0.657 |
> | baking bread | negative | 0.20 | 2 | 7.39 | 0.242 |
> | guitar lesson | negative | 0.10 | 1 | 2.72 | 0.089 |
> | football highlights | negative | -0.10 | -1 | 0.37 | 0.012 |
> | Sum | | | | 30.56 | 1.000 |

- **Compute it.** Divide each score by T to get the logits (3, 2, 1, -1). Take exp of each. The positive's share is 20.09 / 30.56 = 0.657, so the loss is -log(0.657) = 0.420. A share of 1 would give 0.
- **Numerator: raises the positive.** Raise pasta from 0.30 to 0.40, and its share rises to 0.839, so the loss drops to 0.176.
- **Denominator: the positive competes with every negative.** A higher score for any negative shrinks the positive's share. So the loss is low only when the positive beats all of them.
- **The push on each negative equals its share** (the gradient on its logit, See 2.1.1): 0.242 on baking, 0.089 on guitar, 0.012 on football. Every step pushes every negative down and pulls the positive up. The pushes are uneven: baking, the highest-scoring negative, gets 20 times the push on football. They add up to 0.343 = 1 - 0.657.

**Why the model doesn't collapse** (give every video a high score, so scores separate nothing):

- **Every negative is pushed down at every step.** In-batch negatives are random videos (See 2.2.3), so the model learns to score random videos low. A loss with only the positive, like "make the clicked score high", has no such term.
- **Raising all scores together changes nothing.** Add 0.20 to all four scores: every logit rises by 2, every exp is multiplied by e^2 = 7.39, and the shares and the loss (0.420) stay the same. A softmax ignores a shift that is the same for every logit. With one common score for all four videos, the loss is log(4) = 1.386, whatever that score is.

<figure class="viz" id="viz-2-2-2-row">
<div class="ctl"><span><label for="p222">Positive's score</label> <input type="range" id="p222" min="0" max="6" step="1" value="3"> <output id="po222"></output></span><span><label for="s222">Added to every score</label> <input type="range" id="s222" min="0" max="6" step="1" value="2"> <output id="so222"></output></span></div>
<svg viewBox="0 0 700 236" role="img" aria-label="Scores, softmax shares and loss for user U1's row of four videos at T = 0.1"></svg>
<figcaption>User U1's row at T = 0.1. The first slider moves only the positive's score, and the loss changes. The second adds the same amount to all four scores, and the shares and the loss stay where they are.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-2-2-row'),svg=f.querySelector('svg'),rp=f.querySelector('#p222'),rs=f.querySelector('#s222'),op=f.querySelector('#po222'),os=f.querySelector('#so222');
const P=[0.0,0.1,0.2,0.3,0.4,0.5,0.6],S=[-0.2,-0.1,0,0.1,0.2,0.3,0.4],T=0.1;
const names=['5-minute pasta (positive)','baking bread','guitar lesson','football highlights'];
const sg=v=>(v>0?'+':'')+v.toFixed(2);
const draw=()=>{const sp=P[+rp.value],sh=S[+rs.value];op.textContent=sp.toFixed(2);os.textContent=sg(sh);
const s=[sp,0.20,0.10,-0.10].map(x=>x+sh),e=s.map(x=>Math.exp(x/T)),z=e.reduce((a,b)=>a+b,0),p=e.map(x=>x/z),L=-Math.log(p[0]);
let h=`<text x="8" y="18" fill="var(--mute)" font-size="13">video</text><text x="240" y="18" fill="var(--mute)" font-size="13">score</text><text x="330" y="18" fill="var(--mute)" font-size="13">share of the softmax</text>`;
s.forEach((v,i)=>{const y=28+i*40,w=Math.max(2,p[i]*300);
h+=`<text x="8" y="${y+21}" fill="var(--ink)" font-size="14">${names[i]}</text><text x="240" y="${y+21}" fill="var(--ink)" font-size="14">${v.toFixed(2)}</text>`+
`<rect x="330" y="${y+4}" width="${w}" height="24" rx="4" fill="${i?'var(--c1)':'var(--c2)'}" fill-opacity="${i?0.5:0.85}"/><text x="${338+w}" y="${y+21}" fill="var(--ink)" font-size="14">${p[i].toFixed(3)}</text>`});
h+=`<text x="8" y="200" fill="var(--ink)" font-size="14">Positive's share ${p[0].toFixed(3)}, so the loss is -log(${p[0].toFixed(3)}) = ${L.toFixed(3)}.</text>`+
`<text x="8" y="224" fill="var(--mute)" font-size="14">Push on the three negatives together: ${(1-p[0]).toFixed(3)}, which is 1 - ${p[0].toFixed(3)}.</text>`;
svg.innerHTML=h};
rp.addEventListener('input',draw);rs.addEventListener('input',draw);draw()})();
</script>
</figure>

#### Check yourself

1. Use U1's row: scores 0.30, 0.20, 0.10 and -0.10 at T = 0.1. Walk through the positive's share and the loss. Which negative gets the largest push, and why?
2. A search engine trains a query tower and a document tower with InfoNCE. A bug adds 0.5 to every score in every row. What happens to the loss and to training?

<details><summary>Answers</summary>

1. Logits 3, 2, 1, -1; exps 20.09, 7.39, 2.72, 0.37; sum 30.56. Share 20.09 / 30.56 = 0.657, loss -log(0.657) = 0.420. Baking gets the largest push, 0.242, because each push equals the negative's share and baking scores highest among them.
2. Nothing changes. Every logit in the row rises by 0.5 / T, so every exp is multiplied by the same factor. The shares, the loss and the gradients all stay the same.

</details>

*Source: core 1.3 (InfoNCE Loss Deep Dive; Batch Size for InfoNCE: Why the gradient is not diluted; Popularity Bias from In-Batch Negatives: Scale does not matter); qa Q24; review R02 #4.*

### 2.2.3 In-batch negatives and batch size

**The question.** Where do the negatives come from without extra cost? And what limits how large the training batch can be?

> EXAMPLE: One batch of 4 rows, each a user and the video they clicked: (U1, 5-minute pasta), (U2, baking bread), (U3, guitar lesson), (U4, football highlights). For U1, the other three videos are the negatives of 2.2.2.

<figure class="viz" id="viz-2-2-3-batch">
<svg viewBox="0 0 720 256" role="img" aria-label="The score table for a batch of 4 users and their 4 clicked videos. The diagonal holds the 4 positives, and the 12 other cells are negatives. Row U1 shows its scores 0.30, 0.20, 0.10 and -0.10">
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">Score table for one batch of 4: rows are users, columns are videos</text>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="242" y="48">pasta</text><text x="326" y="48">baking</text><text x="410" y="48">guitar</text><text x="494" y="48">football</text></g>
<g font-size="14" fill="var(--ink)"><text x="8" y="81">U1 clicked pasta</text><text x="8" y="119">U2 clicked baking</text><text x="8" y="157">U3 clicked guitar</text><text x="8" y="195">U4 clicked football</text></g>
<g stroke="var(--line)">
<rect x="200" y="56" width="84" height="38" fill="var(--c2)" fill-opacity="0.2"/><rect x="284" y="56" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="368" y="56" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="452" y="56" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/>
<rect x="200" y="94" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="284" y="94" width="84" height="38" fill="var(--c2)" fill-opacity="0.2"/><rect x="368" y="94" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="452" y="94" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/>
<rect x="200" y="132" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="284" y="132" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="368" y="132" width="84" height="38" fill="var(--c2)" fill-opacity="0.2"/><rect x="452" y="132" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/>
<rect x="200" y="170" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="284" y="170" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="368" y="170" width="84" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="452" y="170" width="84" height="38" fill="var(--c2)" fill-opacity="0.2"/>
</g>
<g font-size="14" fill="var(--ink)" text-anchor="middle"><text x="242" y="80" font-weight="700">0.30</text><text x="326" y="80">0.20</text><text x="410" y="80">0.10</text><text x="494" y="80">-0.10</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="242" y="118">neg</text><text x="326" y="118" fill="var(--c2)">pos</text><text x="410" y="118">neg</text><text x="494" y="118">neg</text>
<text x="242" y="156">neg</text><text x="326" y="156">neg</text><text x="410" y="156" fill="var(--c2)">pos</text><text x="494" y="156">neg</text>
<text x="242" y="194">neg</text><text x="326" y="194">neg</text><text x="410" y="194">neg</text><text x="494" y="194" fill="var(--c2)">pos</text>
</g>
<rect x="197" y="53" width="342" height="44" rx="5" fill="none" stroke="var(--ink)" stroke-width="2"/>
<g font-size="13" fill="var(--ink)"><text x="556" y="72">row U1: one softmax</text><text x="556" y="90">over 4 videos (2.2.2)</text>
<text x="556" y="138" fill="var(--c2)">diagonal: 4 positives</text><text x="556" y="156">other cells: 12 negatives</text></g>
<text x="8" y="240" font-size="14" fill="var(--ink)">The item tower encodes the 4 videos once. Each one is a positive in 1 row and a negative in 3 rows.</text>
</svg>
<figcaption>The batch of 4 as a score table. Each row is one user's softmax: that user's clicked video on the diagonal, and the other users' clicked videos as negatives. Only row U1 shows its scores.</figcaption>
</figure>

| Step | Input | Output |
|---|---|---|
| Item tower | the 4 videos' features | 4 lists of 64 numbers |
| User tower | the 4 users' features | 4 lists of 64 numbers |
| Dot products | every user with every video | a 4 x 4 table: 4 positive scores on the diagonal, 12 negative scores |
| Softmax and loss | the 4 scores in one row | 1 loss per row (as in 2.2.2) |
| Batch loss | 4 row losses | their mean: 1 number, whose gradient drives the update (See 2.1.1) |

**What in-batch negatives save.** The batch's own videos are reused, so the negatives cost no extra encodings. At batch 32, against 100 sampled negatives per row:

| | In-batch negatives | 100 sampled negatives per row |
|---|---|---|
| Negatives per user | 31 | 100 |
| Negative scores | 32 x 31 = 992 | 32 x 100 = 3,200 |
| Extra video encodings | none: the 32 positives are reused | 3,200 |

The item tower runs 32 times instead of 3,232. Over an epoch of 1 million training pairs, 100 sampled negatives per pair would mean 100 million negatives to encode.

**A larger batch does not dilute the push.** An old argument said that at batch 256 each of 255 negatives gets only 1/255 of the push. It fails:

- **The total is fixed.** The pushes on the negatives add up to 1 - P(positive): 0.242 + 0.089 + 0.012 = 0.343 = 1 - 0.657. So the total is at most 1 for any N.
- **More negatives redistribute it.** A new negative adds a denominator term and takes its own share. The total doesn't shrink.
- **Most of it goes to the hard negatives.** The softmax gives most of the push to high-scoring negatives, the ones close to what the user likes. In U1's row, baking takes 0.242 of the 0.343, which is 71%.
- **1/N each is true only at initialization,** when every negative has the same score. After that, an easy negative gets almost no push at N = 31 and at N = 4,095 alike.

<figure class="viz" id="viz-2-2-3-mass">
<div class="ctl"><label for="b223">Batch size</label><input type="range" id="b223" min="0" max="4" step="1" value="2"><output id="o223"></output></div>
<svg viewBox="0 0 700 290" role="img" aria-label="How one row's softmax splits between the positive and the negatives at the chosen batch size, at initialization and after some training"></svg>
<figcaption>Illustration with chosen scores: the positive scores 0.5, the negatives are spread evenly from -0.3 to 0.3, and T = 0.07. Move the slider. The push on all negatives together grows toward 1 but never passes it, and most of it always goes to the highest-scoring negatives.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-2-3-mass'),svg=f.querySelector('svg'),r=f.querySelector('#b223'),o=f.querySelector('#o223');
const Bs=[32,128,256,1024,4096],T=0.07,sp=0.5,lo=-0.3,hi=0.3,X=8,W=684;
const fmt=v=>v.toLocaleString('en-US');
const tiny=v=>v>=0.001?v.toFixed(3):v.toFixed(Math.ceil(-Math.log10(v)));
const pct=v=>(100*v).toFixed(1)+'%';
const seg=(x,w,y,c,op)=>`<rect x="${x}" y="${y}" width="${Math.max(w,0.6)}" height="28" fill="${c}" fill-opacity="${op}"/>`;
const draw=()=>{const B=Bs[+r.value],N=B-1;o.textContent=fmt(B);
const neg=[];for(let k=0;k<N;k++)neg.push(lo+(hi-lo)*k/(N-1));
const ep=Math.exp(sp/T),en=neg.map(x=>Math.exp(x/T)),Z=ep+en.reduce((a,b)=>a+b,0),P=ep/Z;
const sh=en.map(x=>x/Z).sort((a,b)=>b-a),tot=sh.reduce((a,b)=>a+b,0);
const k10=Math.round(0.1*N),k30=Math.round(0.3*N),sum=a=>a.reduce((x,y)=>x+y,0);
const t10=sum(sh.slice(0,k10)),t20=sum(sh.slice(k10,k30)),t70=sum(sh.slice(k30));
let h=`<text x="${X}" y="20" fill="var(--ink)" font-size="15" font-weight="700">Batch ${fmt(B)}: each row has 1 positive and ${fmt(N)} negatives</text>`;
h+=`<text x="${X}" y="50" fill="var(--ink)" font-size="14">At initialization: all scores equal</text>`;
const wp0=W/B;h+=seg(X,wp0,58,'var(--c2)',0.85)+seg(X+wp0,W-wp0,58,'var(--c1)',0.3);
if(N<=40){for(let k=1;k<B;k++){const x=X+k*W/B;h+=`<line x1="${x}" y1="58" x2="${x}" y2="86" stroke="var(--panel)" stroke-width="1"/>`}}
h+=`<text x="${X}" y="106" fill="var(--mute)" font-size="13">every video in the row, the positive included, gets 1/${fmt(B)} = ${tiny(1/B)} of the softmax</text>`;
h+=`<text x="${X}" y="136" fill="var(--ink)" font-size="14">After some training: scores spread out (illustration)</text>`;
let x=X;const parts=[[P,'var(--c2)',0.85],[t10,'var(--c3)',0.75],[t20,'var(--c1)',0.55],[t70,'var(--c1)',0.2]];
parts.forEach(([v,c,op])=>{h+=seg(x,v*W,144,c,op);x+=v*W});
h+=`<rect x="${X}" y="144" width="${W}" height="28" fill="none" stroke="var(--line)"/>`;
const lg=[['positive','var(--c2)',0.85,X],['top 10% of negatives','var(--c3)',0.75,110],['next 20%','var(--c1)',0.55,290],['bottom 70%','var(--c1)',0.2,390]];
lg.forEach(([t,c,op,lx])=>{h+=`<rect x="${lx}" y="182" width="12" height="12" fill="${c}" fill-opacity="${op}"/><text x="${lx+18}" y="193" fill="var(--ink)" font-size="13">${t}</text>`});
h+=`<text x="${X}" y="226" fill="var(--ink)" font-size="14">Push on all ${fmt(N)} negatives together: ${tot.toFixed(2)}, which is 1 - P(positive). It cannot pass 1.</text>`;
h+=`<text x="${X}" y="250" fill="var(--ink)" font-size="14">Top 10% of negatives (${fmt(k10)}) get ${pct(t10/tot)} of that push. Bottom 70% (${fmt(N-k30)}) get ${pct(t70/tot)}.</text>`;
h+=`<text x="${X}" y="274" fill="var(--mute)" font-size="14">Largest push on one negative: ${tiny(sh[0])}. Smallest: ${tiny(sh[N-1])}, close to zero at every batch size.</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

Move the slider from batch 32 to 4,096. The total push on the negatives grows from 0.19 to 0.96 and never passes 1. The top 10% of negatives get about 58% of it, the bottom 70% less than 8%. The positive's share drops from 0.81 to 0.04, because it must beat 4,095 videos instead of 31. So a larger batch is a harder task with a larger loss.

**More negatives is better in principle.**

- **Closer to serving.** At serving the clicked video must rank high among all 3 billion. The batch softmax approximates a softmax over the whole catalog, and a larger N approximates it better.
- **A tighter bound.** InfoNCE is a lower bound on the mutual information between users and the videos they click (how much knowing the user tells you about the click). The bound improves with log(N).
- **Evidence.** SimCLR (batch 4,096 to 8,192) and CLIP (batch 32,768) keep improving far past 256.

**What does limit the batch size**

| Limit | Why it matters |
|---|---|
| GPU memory | the real constraint |
| False negatives | an in-batch video the user would have liked, labelled negative. "Not clicked" usually means "never shown" (See 4.2.1). A larger batch holds more of them, and the loss still pushes them down |
| Cost per unit gain | each retrain must finish inside a 6-12 hour window, over 3 billion videos (See 4.5.7) |
| Re-tuning | the learning rate and the temperature both need re-tuning when the batch changes (See 2.1.6) |

**This system's band: batch 128-256.** It is a budget decision, not a limit of InfoNCE.

```
Batch 32-128:    adding negatives clearly improves recall
Batch 128-256:   diminishing return per unit of cost
Batch 256+:      gain per unit of cost flattens for this system's budget
```

**Moving to batch 1,024: three costs grow.**

- More false negatives in every row.
- GPU memory and epoch time: roughly 2x the memory, for minimal gain past 512.
- Fewer updates per epoch. Doubling the batch halves the steps, and each step stays about the same size (the update averages the gradient). So re-tune the learning rate. The usual scaling rules don't transfer, because a larger batch also changes the loss itself (See 2.1.6).

> FIXED: Earlier versions explained the batch limit by "gradient dilution": each negative claims 1/N, 3.2% at batch 32 and 0.4% at batch 256. That predicts batch 4,096 trains worse than 256, and it does not. They also said a larger batch takes "fewer, larger steps"; at a fixed learning rate the steps keep about the same size.

**What in-batch negatives miss.** They are mostly random videos. At serving the hard cases are similar videos the user didn't pick, like a 10-minute pasta video for someone who clicked a 5-minute one. So retrieval adds a small share of mined hard negatives (See 2.2.5).

**Same idea elsewhere.** CLIP's negatives for each image are the other captions in its batch (See 10.2.2). In any two-tower model trained on pairs, the other pairs supply the negatives for free.

#### Check yourself

1. Walk through one batch of 4 users. What do the two towers compute, what does the 4 x 4 table hold, and how many extra video encodings do the negatives cost?
2. A teammate says: "At batch 4,096 each negative gets 1/4,095 of the gradient, so the signal is too weak." What actually happens to the push?

<details><summary>Answers</summary>

1. Each tower encodes 4 items: 4 lists of 64 numbers per side. Dot products of every user with every video fill a 4 x 4 table: 4 positives on the diagonal, 12 negatives. Each row is one softmax. No extra encodings, because the negatives are the same 4 videos, reused.
2. The pushes on the negatives add up to 1 - P(positive), at most 1 at any batch size. The 1/N split holds only at initialization. After that most of the push goes to the high-scoring negatives, so the signal still reaches the hard ones.

</details>

*Source: core 1.3 (In-Batch Negatives (Efficiency Trick); Batch Size for InfoNCE: What Actually Limits It); core 1.2 (Changing the Batch Size: Adjust the Learning Rate); core 8.2 (CLIP-Text and CLIP-Image); qa Q22, Q26 (both superseded on the mechanism); review R02 #4, R02 #1, R01 #19.*

### 2.2.4 Popularity bias and the logQ correction

**The question.** In-batch negatives are other users' clicked videos. What bias does that add, and how is it removed?

> EXAMPLE: A batch of 100 rows. Video A is a hit: the positive in 50 rows, so p = 0.50. Video C is niche: the positive in 1 row, so p = 0.01. For one user u, the model gives both the same logit, 1.0.
>
> | Video | Appears in the batch | Push per appearance, exp(1.0) | Total push |
> |---|---|---|---|
> | A (hit) | 50 times | 2.72 | about 136 |
> | C (niche) | 1 time | 2.72 | about 2.7 |

**The bias**

- **Popular videos appear as negatives more often.** Each row's negatives are the other rows' positives, so A appears 50 times and C once.
- **So A is pushed 50 times harder at the same score.** Within a row each push is proportional to exp(logit) (See 2.2.2), so both get 2.72 per appearance.
- **The model learns that A is a poor recommendation,** although A is only popular. The loss also stops approximating the full-catalog softmax, where each video appears once.

**The fix** (Yi et al., RecSys 2019): correct every logit in the row, the positive's included, at training only.

```
training:  logit_j = (u . v_j) / T - log(p_j)     every video in the row, positive included
serving:   score_j = u . v_j                      no correction
```

`u . v_j` is the dot product of the user and video j. p_j is the probability that video j is sampled as a negative, estimated as its frequency over the training stream.

| Video | p | -log(p) | Corrected logit | exp | Appears | Total push |
|---|---|---|---|---|---|---|
| A | 0.50 | +0.69 | 1.69 | 5.44 | 50 | about 272 |
| C | 0.01 | +4.61 | 5.61 | 272 | 1 | about 272 |

- **Why it works.** exp(-log p) = 1/p, so the correction multiplies each push by 1/p, while appearances grow in proportion to p. The two cancel, and only the score decides the total push. The figure shows this for any popularity of A.
- **The scale of p doesn't matter.** Multiply every p by 10, and every logit drops by the same log(10) = 2.30. A softmax ignores a common shift, so only the ratios between the p values matter.
- **Training only.** Serving scores the full index, and nothing is sampled, so there is no bias to remove.

<figure class="viz" id="viz-2-2-4-logq">
<div class="ctl"><label for="p224">Video A is the positive in</label><input type="range" id="p224" min="0" max="6" step="1" value="6"><output id="o224"></output></div>
<svg viewBox="0 0 700 244" role="img" aria-label="Total push on video A and video C in a batch of 100, without and with the logQ correction, at the chosen popularity of A"></svg>
<figcaption>Video C stays at p = 0.01, and both videos have logit 1.0. Move the slider to change how popular A is. Without the correction, A's total push grows with its popularity. With it, both totals stay at about 272, because each push is multiplied by 1/p.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-2-4-logq'),svg=f.querySelector('svg'),r=f.querySelector('#p224'),o=f.querySelector('#o224');
const Ps=[0.01,0.02,0.05,0.1,0.2,0.3,0.5],pc=0.01,B=100,X0=210,W=420,MAX=272;
const n2=v=>v>=100?v.toFixed(0):v>=10?v.toFixed(1):v.toFixed(2),pu=n=>Math.round(n)===1?'1 push':Math.round(n)+' pushes';
const bar=(y,v,c,op,lab)=>`<rect x="${X0}" y="${y}" width="${Math.max(2,W*v/MAX)}" height="22" rx="3" fill="${c}" fill-opacity="${op}"/><text x="${X0+Math.max(2,W*v/MAX)+8}" y="${y+16}" fill="var(--ink)" font-size="14">${lab}</text>`;
const draw=()=>{const pa=Ps[+r.value],na=B*pa,nc=B*pc;o.textContent=Math.round(na)+' of 100 rows (p = '+pa.toFixed(2)+')';
const e=Math.exp(1),ea=Math.exp(1-Math.log(pa)),ec=Math.exp(1-Math.log(pc));
const ua=na*e,uc=nc*e,ca=na*ea,cc=nc*ec;
let h=`<text x="8" y="20" fill="var(--ink)" font-size="14" font-weight="700">Without correction: each push is exp(1.0) = 2.72</text>`;
h+=`<text x="8" y="50" fill="var(--ink)" font-size="13">A: ${pu(na)} of 2.72</text>`+bar(36,ua,'var(--c3)',0.7,n2(ua));
h+=`<text x="8" y="80" fill="var(--ink)" font-size="13">C: 1 push of 2.72</text>`+bar(66,uc,'var(--c1)',0.6,n2(uc));
h+=`<text x="8" y="124" fill="var(--ink)" font-size="14" font-weight="700">With the logQ correction: each push is exp(1.0 - log p)</text>`;
h+=`<text x="8" y="154" fill="var(--ink)" font-size="13">A: ${pu(na)} of ${n2(ea)}</text>`+bar(140,ca,'var(--c3)',0.7,n2(ca));
h+=`<text x="8" y="184" fill="var(--ink)" font-size="13">C: 1 push of ${n2(ec)}</text>`+bar(170,cc,'var(--c1)',0.6,n2(cc));
h+=`<text x="8" y="226" fill="var(--c2)" font-size="14">Ratio of A's total push to C's: ${(ua/uc).toFixed(0)} without the correction, ${(ca/cc).toFixed(1)} with it.</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

> WEAK: Easy to confuse: p_j as the video's frequency over the whole training stream (correct), and p_j as its count in the current batch. A video with a true rate of 1 in 10,000 reads at least 1/100 whenever it appears in a batch of 100. So it gets a boost of 100 instead of 10,000, 100 times too small. Estimate p over a large window of the stream, or as 1 / the average number of batches between its appearances.

**What goes wrong**

| Mistake | Symptom |
|---|---|
| No correction | popular videos are under-scored. One of the training causes to check when recall is low even for warm users (See 4.11.2) |
| p counted inside the batch | rare videos are under-corrected, by 100 times for a 1-in-10,000 video |
| Correction applied at serving | rare videos are raised above popular ones: a new bias toward niche content |

Mined hard negatives get no correction, because nothing sampled them by popularity (See 2.2.5).

**Same idea elsewhere.** A RAG retriever trained on question-passage pairs: a few FAQ passages answer most questions, so they appear as negatives in most rows and get under-scored. Same fix, at training only.

#### Check yourself

1. Walk through the push on video A (p = 0.50) and video C (p = 0.01), both at logit 1.0 in a batch of 100, without and with the correction.
2. A teammate computes p_j as the video's count in the current batch divided by the batch size, "because it is easy". What goes wrong for a video with a true rate of 1 in 10,000?

<details><summary>Answers</summary>

1. Without: each push is exp(1.0) = 2.72. A appears 50 times, about 136 in total; C once, about 2.7. With: A's logit rises by 0.69 to 1.69, so 50 x 5.44 = about 272. C's rises by 4.61 to 5.61, so exp(5.61) = 272. The totals match.
2. Any batch that contains the video counts it at least once, so the estimate is at least 1/100 against a true 1/10,000. Its boost is 100 instead of 10,000, so it stays under-scored. Use the stream frequency.

</details>

*Source: core 1.3 (Popularity Bias from In-Batch Negatives: logQ Correction); core 3.7 (Diagnosing Low Recall Before Fixing It); review R01 #5, R02 #5; weakness 01 (logQ correction: stream frequency, not in-batch count).*

### 2.2.5 Hard negatives inside InfoNCE

**The question.** In-batch negatives are mostly random videos. How does a mined hard negative enter the InfoNCE loss?

- **A hard negative** is a video close to what the user likes, which they didn't click. For a 5-minute pasta click, a 10-minute pasta video is one.
- **Mining** finds them with the current model's ANN (approximate nearest neighbor) index: take the user's top-scoring videos, drop the ones they interacted with, and sample from a band below the top. The very top is most likely to hold videos the user would have liked (See 4.4.3).
- **It is one more term in the denominator,** next to the in-batch negatives. Nothing else in the loss changes.

```
without mining   exp(s+/T) + sum over (B-1) in-batch negatives
with mining      exp(s+/T) + sum over (B-1) in-batch negatives + sum over M mined negatives
```

s+ is the positive's score, B the batch size, M the number of mined negatives.

> EXAMPLE: U1's row from 2.2.2, still at T = 0.1. One mined negative joins it: a 10-minute pasta video with score 0.28, just below the positive's 0.30. As in 2.2.2, no logQ correction.
>
> | Video | Role | Score | exp(score / T) | Share before | Share after |
> |---|---|---|---|---|---|
> | 5-minute pasta | positive | 0.30 | 20.09 | 0.657 | 0.427 |
> | 10-minute pasta | mined negative | 0.28 | 16.44 | not in the row | 0.350 |
> | baking bread | in-batch negative | 0.20 | 7.39 | 0.242 | 0.157 |
> | guitar lesson | in-batch negative | 0.10 | 2.72 | 0.089 | 0.058 |
> | football highlights | in-batch negative | -0.10 | 0.37 | 0.012 | 0.008 |

- **The denominator grows** from 30.56 to 47.0, so the positive's share drops from 0.657 to 0.427 and the loss rises from 0.420 to 0.850. A jump in training loss when mining starts is expected.
- **The mined negative takes most of the push:** 0.350, which is 61% of the 0.573 on all four negatives, because it scores closest to the positive (See 2.2.3).
- **So the row now mostly learns to separate 5-minute from 10-minute pasta,** a distinction random negatives rarely carry.

<figure class="viz" id="viz-2-2-5-denominator">
<svg viewBox="0 0 720 252" role="img" aria-label="U1's softmax before and after one mined negative joins the denominator: the positive's share drops from 0.657 to 0.427, and the mined negative takes 0.350">
<rect x="110" y="12" width="12" height="12" fill="var(--c2)" fill-opacity="0.85"/><text x="128" y="23" font-size="13" fill="var(--ink)">positive</text>
<rect x="210" y="12" width="12" height="12" fill="var(--c3)" fill-opacity="0.75"/><text x="228" y="23" font-size="13" fill="var(--ink)">mined negative</text>
<rect x="350" y="12" width="12" height="12" fill="var(--c1)" fill-opacity="0.45"/><text x="368" y="23" font-size="13" fill="var(--ink)">in-batch negatives</text>
<g font-size="14" fill="var(--ink)"><text x="8" y="68" font-weight="700">before</text><text x="8" y="162" font-weight="700">after</text></g>
<g font-size="13" fill="var(--mute)"><text x="8" y="86">in-batch only</text><text x="8" y="180">+1 mined</text></g>
<rect x="110" y="56" width="394.3" height="36" fill="var(--c2)" fill-opacity="0.85"/>
<rect x="504.3" y="56" width="145.1" height="36" fill="var(--c1)" fill-opacity="0.45"/>
<rect x="649.4" y="56" width="53.4" height="36" fill="var(--c1)" fill-opacity="0.3"/>
<rect x="702.8" y="56" width="7.2" height="36" fill="var(--c1)" fill-opacity="0.15"/>
<rect x="110" y="150" width="256.4" height="36" fill="var(--c2)" fill-opacity="0.85"/>
<rect x="366.4" y="150" width="209.9" height="36" fill="var(--c3)" fill-opacity="0.75"/>
<rect x="576.3" y="150" width="94.3" height="36" fill="var(--c1)" fill-opacity="0.45"/>
<rect x="670.6" y="150" width="34.7" height="36" fill="var(--c1)" fill-opacity="0.3"/>
<rect x="705.3" y="150" width="4.7" height="36" fill="var(--c1)" fill-opacity="0.15"/>
<g stroke="var(--line)" fill="none"><rect x="110" y="56" width="600" height="36"/><rect x="110" y="150" width="600" height="36"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="307" y="79">positive 0.657</text><text x="577" y="79">baking 0.242</text><text x="676" y="79">0.089</text>
<text x="238" y="173">positive 0.427</text><text x="471" y="173">10-minute pasta 0.350</text><text x="623" y="173">0.157</text>
</g>
<text x="110" y="112" font-size="13" fill="var(--mute)">denominator 30.56</text>
<text x="110" y="206" font-size="13" fill="var(--mute)">denominator 30.56 + 16.44 = 47.0</text>
<text x="8" y="240" font-size="14" fill="var(--ink)">The positive's share drops from 0.657 to 0.427, and the mined negative takes 61% of the push on negatives.</text>
</svg>
<figcaption>U1's softmax at T = 0.1, before and after one mined negative joins the denominator. Bar widths are the shares. The small segments at the right end are guitar and football.</figcaption>
</figure>

**Other mechanics**

- **No logQ correction on mined negatives.** The correction removes popularity sampling bias (See 2.2.4). Mined negatives are selected by ANN score, so they have no such bias, and the correction would raise a rare mined video for no reason. In-batch: logit = s/T - log(p_j). Mined: logit = s/T.
- **Share one mined set across the batch.** Shared mining needs 612 encodings per batch, against 26,112 for per-row mining at B = 256 and M = 100 (See 4.4.3).
- **Keep the mined share small.** In-batch negatives teach broad preference, which is retrieval's job. Hard negatives alone lose that broad recall (See 4.4.2).
- **Re-tune T.** At a low T, one hard negative per row can take almost all of the push, so updates become spiky (See 2.2.6).

#### Check yourself

1. The 10-minute pasta video (score 0.28) joins U1's row at T = 0.1. Walk through the denominator, the positive's share, the loss and the push.
2. A teammate applies the logQ correction to every negative, mined ones included, "to be consistent". What happens to a rare mined video?

<details><summary>Answers</summary>

1. Its exp is e^2.8 = 16.44, so the denominator grows from 30.56 to 47.0. The positive's share drops from 0.657 to 0.427, the loss rises from 0.420 to 0.850, and the mined video takes 0.350 of the push, 61% of the 0.573 on all negatives.
2. The correction adds -log(p_j), which is large for a rare video. But the mined video was selected by score, not sampled by popularity, so there is no bias to remove. Its logit rises for no reason, and it takes a much larger share of the push.

</details>

*Source: core 1.3 (Adding Mined Hard Negatives: the Mechanics; In-Batch Negatives: Limitation); core 3.7 (Why Not: Retrieval and Ranking Need Different Negatives; What to Do Instead When Recall Is Too Low); review R02 #14, R01 #19.*

### 2.2.6 Temperature

**The question.** Temperature, written T, divides every score before the softmax. What does it do to the numbers, why is the default small, and what goes wrong at each end?

> EXAMPLE: One user clicked video A (the positive). B and C are negatives.
>
> | Video | Role | Score |
> |---|---|---|
> | A | positive | 0.10 |
> | B | negative | 0.05 |
> | C | negative | 0.03 |

The loss: divide every score by T, take exp, divide each by the sum to get the shares, then take -log P(A).

<figure class="viz" id="viz-2-2-6-steps">
<svg viewBox="0 0 720 120" role="img" aria-label="The four steps from similarity scores to the InfoNCE loss">
<g font-size="14" fill="var(--ink)">
<rect x="4" y="30" width="120" height="56" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="64" y="54" text-anchor="middle">scores</text><text x="64" y="74" text-anchor="middle" fill="var(--mute)">0.10 0.05 0.03</text>
<rect x="152" y="30" width="110" height="56" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="207" y="54" text-anchor="middle">1. divide</text><text x="207" y="74" text-anchor="middle" fill="var(--mute)">by T</text>
<rect x="290" y="30" width="110" height="56" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="345" y="54" text-anchor="middle">2. exp</text><text x="345" y="74" text-anchor="middle" fill="var(--mute)">each one</text>
<rect x="428" y="30" width="120" height="56" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="488" y="54" text-anchor="middle">3. divide</text><text x="488" y="74" text-anchor="middle" fill="var(--mute)">by the sum</text>
<rect x="576" y="30" width="140" height="56" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<text x="646" y="54" text-anchor="middle">4. loss</text><text x="646" y="74" text-anchor="middle" fill="var(--mute)">-log P(A)</text>
</g>
<defs><marker id="arr-2-2-6" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-2-2-6)"><path d="M126 58 H148"/><path d="M264 58 H286"/><path d="M402 58 H424"/><path d="M550 58 H572"/></g>
</svg>
<figcaption>The loss computation, left to right. Temperature acts only in step 1, but step 2 turns its effect into large differences.</figcaption>
</figure>

| | T = 1.0 | T = 0.07 |
|---|---|---|
| Scores after dividing by T | 0.10, 0.05, 0.03 | 1.43, 0.71, 0.43 (about 14x) |
| exp | 1.105, 1.051, 1.030 | 4.17, 2.04, 1.54 |
| Shares A, B, C | 0.347, 0.330, 0.323 | 0.538, 0.264, 0.198 |
| Result | the positive barely stands out | the positive takes 54% instead of 35% |

The scores didn't change. Only T did. Try other values with the slider.

<figure class="viz" id="viz-2-2-6-slider">
<div class="ctl"><label for="t226">T</label><input type="range" id="t226" min="0" max="9" step="1" value="3"><output id="o226"></output><span id="r226"></span></div>
<svg viewBox="0 0 640 170" role="img" aria-label="Softmax shares of the three videos at the chosen temperature"></svg>
<figcaption>Softmax shares of the three videos in the example. The scores are fixed at 0.10, 0.05 and 0.03. Only T changes.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-2-6-slider'),svg=f.querySelector('svg'),r=f.querySelector('#t226'),o=f.querySelector('#o226'),reg=f.querySelector('#r226');
const Ts=[0.02,0.03,0.05,0.07,0.1,0.2,0.3,0.5,0.7,1.0],s=[0.10,0.05,0.03],n=['A positive','B negative','C negative'];
const draw=()=>{const T=Ts[+r.value];o.textContent=T.toFixed(2);
reg.textContent=T<0.05?'sharper than the usual range (the loss goes flat early)':T<=0.1?'usual range 0.05 to 0.10 (default 0.07)':'softer than the usual range (slow convergence)';
const e=s.map(x=>Math.exp(x/T)),z=e.reduce((a,b)=>a+b),p=e.map(x=>x/z);
svg.innerHTML=p.map((v,i)=>{const y=12+i*52,w=Math.max(2,v*400);return `<text x="0" y="${y+24}" fill="var(--ink)" font-size="15">${n[i]}</text><rect x="110" y="${y}" width="${w}" height="34" rx="4" fill="${i?'var(--c1)':'var(--c2)'}" fill-opacity="${i?0.5:0.85}"/><text x="${118+w}" y="${y+24}" fill="var(--ink)" font-size="15">${(v*100).toFixed(1)}%</text>`}).join('')};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**What T does to the push.** The push on a negative's score is its share divided by T, and the positive is pulled up by (1 - its share) / T. So T changes two things:

- **Where the push goes.** At T = 1.0, B and C get almost equal pushes, 0.330 and 0.323. At T = 0.07, B gets 1.33 times the push of C. A low T sends more push to negatives close to the positive.
- **How big every push is.** At T = 0.07 every push is multiplied by about 14, so pushes are about 10 times larger than at T = 1.0, although the positive's error is smaller (0.462 against 0.653). Adam divides each step by the recent gradient size, so it mostly cancels this factor (See 2.1.5).

**Why the default is small.** Similarity scores sit in a narrow band of small numbers. At T = 1.0 the softmax is almost uniform, as in the example. A small T stretches the band so the positive can stand out.

| T | What happens | Problem |
|---|---|---|
| 0.02 | very sharp: a row's loss is near 0 once its positive leads by a small margin | the loss goes flat early, and learning stops |
| 0.07 | most of the push goes to negatives close to the positive | none: smooth convergence (the default) |
| 0.5 | soft: every negative gets about the same push | slow convergence |

The usual working range is T = 0.05 to 0.10, found by experiment, not derived. To tune it, read the loss curve (See 2.2.7). Re-tune it after hard-negative mining starts (See 2.2.5).

> PITFALL: "A higher T lets the model learn from more negatives." It doesn't. The batch holds the same negatives at every T. T only changes how unequal their shares are. At a high T all negatives are treated alike, and training stalls.

#### Check yourself

1. Use the scores 0.10, 0.05 and 0.03. Why is P(A) only about 35% at T = 1.0, and what does dividing by 0.07 change?
2. A teammate wants to raise T "so the model learns from more negatives". What happens to the number of negatives, and to training?

<details><summary>Answers</summary>

1. The scores differ by only 0.05 and 0.07, and exp of a number near 0 is close to 1. So the exps (1.105, 1.051, 1.030) are nearly equal, and A gets 0.347. Dividing by 0.07 multiplies every score by about 14, the exps become 4.17, 2.04 and 1.54, and A's share rises to 0.538.
2. The number doesn't change: the batch is the same. Their shares become more equal, so hard and easy negatives get the same push, and training slows, as in the T = 0.5 row.

</details>

*Source: core 1.3, Temperature Parameter and Adding Mined Hard Negatives.*

### 2.2.7 Temperature or learning rate: which to adjust

**The question.** A retrieval training run stops improving. Is the temperature wrong, or the learning rate? The fixes differ, so a wrong guess wastes a full training run.

Two curves decide it: the training loss and the validation recall. The learning rate sets the size of each update step (See 2.1.1). Validation recall is Recall@100 on held-out data: the share of the videos users engaged with that appear in the model's top 100 (See 7.3.2).

> EXAMPLE: A retrieval model trains with InfoNCE. From epoch 5 on, validation recall stays at 0.77. The training loss keeps decreasing smoothly. Temperature or learning rate?

1. **Read the loss shape.** Bouncing up and down points to the learning rate. This curve is smooth, so the learning rate is not too high.
2. **Compare recall with the loss.** Recall stopped at 0.77 while the loss still decreases: the sign of a temperature that is too low.
3. **Fix.** Raise T, for example from 0.02 to 0.07, and retrain.

| What the curves show | Cause | Why | Fix |
|---|---|---|---|
| The loss oscillates | learning rate too high | each step overshoots the low point of the loss, so it goes down, up, down (See 2.1.6) | lower the learning rate, for example halve it |
| The loss is smooth, then flat | temperature too low | the softmax is so sharp that a row's loss is near 0 once the positive leads a little. In 2.2.6, a lead of 0.05 gives the positive 90% at T = 0.02, a loss of 0.11. Most rows stop contributing | raise T |
| Recall stops before the loss does | temperature too low | the loss reads score values, recall only which videos are in the top 100 (See 7.3.1). At a very low T most push goes to the top-scoring negatives, some of them false negatives (See 4.4.1). Pushing those down lowers the loss without changing the top 100 | raise T |
| Both improve, but slowly | temperature too high, or learning rate too low | a high T spreads the push evenly; a low learning rate makes every step small. Both give a smooth, slow curve | lower T first, then raise the learning rate if needed |

<figure class="viz" id="viz-2-2-7-curves">
<div class="ctl"><button type="button" data-case="1">Loss oscillates</button><button type="button" data-case="2">Loss smooth, then flat</button><button type="button" data-case="3">Recall flat, loss decreasing</button><button type="button" data-case="4">Both improve slowly</button></div>
<svg viewBox="0 0 720 306" role="img" aria-label="Illustration: training loss and validation recall over 20 epochs for the chosen case, with the diagnosis and the fix"></svg>
<figcaption>Illustration: the curves are drawn to show the shape of each case. They are not measured. Pick a case to see both curves and what they point to. Case 3 is the example in the text.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-2-7-curves'),svg=f.querySelector('svg');
const C={1:{t:'Case 1: the loss oscillates',L:e=>0.35+0.5*Math.exp(-e/4)+0.09*Math.sin(2.6*e),R:e=>0.62*(1-Math.exp(-e/4))+0.04*Math.sin(2.6*e+1.5),m:0,d:'Diagnosis: the learning rate is too high.',x:'Fix: lower the learning rate, for example halve it.',n:'Each step is too large, so it overshoots the low point of the loss.'},
2:{t:'Case 2: the loss is smooth, then flat',L:e=>0.45+0.45*Math.exp(-e/1.6),R:e=>0.6*(1-Math.exp(-e/1.6)),m:1,d:'Diagnosis: the temperature is too low.',x:'Fix: raise T, for example from 0.02 to 0.07.',n:'Both curves stop at epoch 5, and nothing bounces.'},
3:{t:'Case 3: recall flat, loss still decreasing',L:e=>0.2+0.7*Math.exp(-e/7),R:e=>0.77*(1-Math.exp(-e/1.2)),m:1,d:'Diagnosis: the temperature is too low.',x:'Fix: raise T, for example from 0.02 to 0.07.',n:'Recall stays at 0.77 from epoch 5, while the loss keeps decreasing.'},
4:{t:'Case 4: both curves improve, but slowly',L:e=>0.2+0.7*Math.exp(-e/25),R:e=>0.85*(1-Math.exp(-e/22)),m:0,d:'Diagnosis: the temperature is too high, or the learning rate is too low.',x:'Fix: lower T first. Raise the learning rate only if that does not help.',n:'The two causes give the same smooth, slow curves.'}};
const W=290,H=130,Y0=60,E=20;
const line=(fn,x0,c)=>{let p='';for(let i=0;i<=80;i++){const e=i*E/80,x=x0+W*e/E,y=Y0+H*(1-fn(e));p+=(i?' L':'M')+x.toFixed(1)+' '+y.toFixed(1)}return `<path d="${p}" fill="none" stroke="${c}" stroke-width="2.5"/>`};
const axes=(x0,title)=>{let h=`<text x="${x0}" y="${Y0-12}" fill="var(--ink)" font-size="14">${title}</text><path d="M${x0} ${Y0} V${Y0+H} H${x0+W}" fill="none" stroke="var(--mute)" stroke-width="1.5"/>`;
[0,5,10,15,20].forEach(e=>{const x=x0+W*e/E;h+=`<line x1="${x}" y1="${Y0+H}" x2="${x}" y2="${Y0+H+5}" stroke="var(--mute)"/><text x="${x}" y="${Y0+H+20}" text-anchor="middle" fill="var(--mute)" font-size="13">${e}</text>`});
return h+`<text x="${x0+W}" y="${Y0+H+36}" text-anchor="end" fill="var(--mute)" font-size="13">epoch</text>`};
const mark=x0=>{const x=x0+W*5/E;return `<line x1="${x}" y1="${Y0}" x2="${x}" y2="${Y0+H}" stroke="var(--mute)" stroke-dasharray="4 4"/><text x="${x+5}" y="${Y0+12}" fill="var(--mute)" font-size="13">epoch 5</text>`};
const draw=k=>{const c=C[k],xl=30,xr=400;
let h=`<text x="8" y="20" fill="var(--ink)" font-size="15" font-weight="700">${c.t}</text>`;
h+=axes(xl,'training loss (lower is better)')+axes(xr,'validation recall (higher is better)');
if(c.m){h+=mark(xl)+mark(xr)}
h+=line(c.L,xl,'var(--c1)')+line(c.R,xr,'var(--c2)');
if(k===3){h+=`<text x="${xr+W-4}" y="${(Y0+H*(1-0.77)-8).toFixed(0)}" text-anchor="end" fill="var(--c2)" font-size="13">0.77</text>`}
h+=`<text x="8" y="254" fill="var(--ink)" font-size="14" font-weight="700">${c.d}</text><text x="8" y="276" fill="var(--ink)" font-size="14">${c.x}</text><text x="8" y="298" fill="var(--mute)" font-size="14">${c.n}</text>`;
svg.innerHTML=h;
f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.case===k)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.case)));draw(3)})();
</script>
</figure>

- **Quick test when a curve is hard to read.** Halve the learning rate and retrain for 5 epochs. If the oscillation stops and the loss improves, the learning rate was too high. If the loss still plateaus, the temperature was the problem.
- **Tune T first.** Its useful values lie between 0.05 and 0.10 (See 2.2.6), a smaller search than the learning rate, so it costs fewer runs.
- **After a batch-size change, re-tune both.** A larger batch adds negatives, so it changes the loss itself (See 2.2.3).
- **Temperature can't balance tasks.** It works inside one softmax, so in multi-task training task weights do that job (See 2.3.7).

> FIXED: An earlier version read slow, steady improvement in validation recall as a learning rate that is too high. Too high a learning rate shows up as oscillation. Slow, smooth progress means T is too high or the learning rate is too low.

**Same idea elsewhere.** A RAG retriever trained with InfoNCE on question-passage pairs has the same two knobs, and its curves read the same way. Temperature acts inside the loss, the learning rate on the update step, so they give different curve shapes.

#### Check yourself

1. A run's loss decreases smoothly, then plateaus at epoch 5, and validation recall plateaus at the same time. Which knob, in which direction, and why not the other one?
2. Loss and recall both still improve at epoch 20, but slowly. A teammate says: "The learning rate is too high." What is wrong, and what do you try first?

<details><summary>Answers</summary>

1. Temperature, raised (for example 0.02 to 0.07). Too high a learning rate makes the loss oscillate, and this curve is smooth. A smooth loss that goes flat early is the sign of a T that is too low.
2. Too high a learning rate makes the loss oscillate, and these curves are smooth and slow. That means T too high or a learning rate too low. Try T first, lowering it into 0.05 to 0.10, because its search space is smaller.

</details>

*Source: core 1.3 (Temperature vs Learning Rate (Diagnostic Framework); Temperature Parameter); core 1.2 (Learning Rate Scheduling; Changing the Batch Size: Adjust the Learning Rate); core 6.1 (What Each Metric Reads); qa Q23, Q47.*

### 2.2.8 Embeddings for new items

**The question.** A video uploaded an hour ago has no clicks yet. Can the two-tower model give it an embedding, and how good is it?

The item tower reads three kinds of input:

- **The video's own ID.** A learned list of numbers per video ID. It learns only from interactions with that one video.
- **The creator.** Learns from interactions with all of that creator's videos.
- **Content features:** the title's text embedding, category, duration, hashtags. They exist at upload, before any click.

> EXAMPLE: Two cooking videos are uploaded today. Video 1's creator had 100K interactions in training. Video 2's creator is new, with 0 videos in training.
>
> | Input to the item tower | Video 1: known creator | Video 2: new creator |
> |---|---|---|
> | The video's own ID part | untrained: no clicks yet | untrained: no clicks yet |
> | The creator part | well trained, from 100K interactions | untrained: the creator never appeared in training |
> | Content features | available at upload | available at upload |
> | Resulting embedding | a better guess | weak and generic |

- **Both get an embedding,** so retrieval can find both. But embeddings are learned from interactions, so a part with no training data carries nothing. Video 1's creator part brings what training learned about the creator. Video 2 has only its content features.
- **"Weak" means it says little about who will like it.** A new "5-minute vegan pasta" video is placed near cooking videos in general, not near the users who like quick vegan meals. So broad cooking fans see it, and its specific audience misses it. Two-tower recall is about 30-40% for new videos, against about 50% on average and 70% for warm users (See 4.8.2).
- **The ID part learns only at a retrain,** after the video has clicks. The two-tower model starts learning a new video after about 100 clicks (See 4.8.3). Recomputing the embedding with the current tower reuses the untrained ID part, so it doesn't help (See 4.8.2).
- **Two additions cover the gap** (See 4.8). Content features give some signal from upload, and better content encodings such as CLIP improve it (See 10.2.2). Other sources, popularity and content-based retrieval, find new videos without clicks and show them to some users, so they collect their first clicks (See 4.8.3).

**Same idea elsewhere.** A music app embeds a new song from its ID, artist and genre. A new song by an artist with a long play history gets a better guess than a debut by an unknown artist. Inputs shared with older items bring their training with them; the item's own ID carries nothing until it has interactions.

#### Check yourself

1. Walk through what the item tower does with a new video from a creator with 100K interactions, input by input. Which part is untrained, and why is it still a better guess than a new creator's video?
2. A teammate says: "The item tower can embed any new video, so new videos need no special handling." What is right, and what goes wrong in production?

<details><summary>Answers</summary>

1. Its own ID part is untrained: no clicks yet. Its creator part learned from 100K interactions, so it is well trained. Its content features exist at upload. A new creator's video also has an untrained creator part, so only its content features carry information.
2. Right: every video gets an embedding, so retrieval can find it. Wrong: the embedding is weak. It reaches broad category fans and misses the specific audience, with recall of about 30-40% against about 50% on average. So new videos also need content features and other sources, such as popularity and content-based retrieval.

</details>

*Source: core 1.3 (Cold-Start Items and Embedding Quality); core 3.2 (Architecture; Why New Items Get Weak Embeddings (Out-of-Distribution)); core 3.3 (Recompute vs Retrain); core 3.6 (Which Sources Are Even Available?; New Videos (New Content)); qa Q25; review R01 #17.*

#### What to remember

- Cross-entropy learns one output per class, so it scores only its training classes. InfoNCE trains shared towers on a ranking rule (clicked above random), so it scores any video, new ones included.
- InfoNCE is -log of the positive's softmax share. The push on each negative equals its share, and a shift of all scores changes nothing, so only the gap between the positive and the negatives counts.
- In-batch negatives cost no extra encodings. The total push on negatives is at most 1 at any batch size and goes mostly to the high-scoring ones. So GPU memory, false negatives and cost limit the batch; 128-256 here is a budget decision.
- logQ correction: subtract log(p_j) from every logit, at training only, with p_j the stream frequency. A mined hard negative is one extra denominator term with no correction.
- T divides every score before the softmax (default 0.07, range 0.05 to 0.10). Oscillation means the learning rate is too high; smooth then flat, or recall flat while the loss falls, means T is too low. Tune T first.
- A new video gets an embedding, but its ID part is untrained, so it also needs content features and other retrieval sources.
