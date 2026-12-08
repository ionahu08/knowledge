## 2.2 Contrastive learning for retrieval

Module 2.1 showed how any network learns: a loss, backpropagation and an update step. This module asks which loss trains the retrieval model. Retrieval must be able to score any of about 3 billion videos (See 1.1.1), and most of those videos never appear in training. So the loss must teach a rule that also holds for videos the model never saw. The module first shows why a classification loss cannot do this, and why a contrastive loss can. Then it builds that loss, called InfoNCE, from one user's numbers. Next it follows where the negatives come from, how to correct their bias toward popular videos, and how to add hard negatives. It ends with the temperature knob, how to diagnose a stalled training run, and what the model can do for a brand-new video.

### 2.2.1 Why contrastive loss and not cross-entropy

**The question.** Retrieval must give a score to any video in a catalog of 3 billion. Why can a classification loss not train a model for that job, and why can a contrastive loss?

A classification loss learns one output per class. So the trained model can score only the videos that were classes in training. A contrastive loss learns a rule instead: the clicked video scores above random videos. That rule works for any video the model can turn into a score.

> EXAMPLE: A small training log holds clicks on three videos: 5-minute pasta, baking bread and a guitar lesson. Tomorrow a creator uploads a fourth video, a salad recipe. A user who likes cooking opens the app. Can each kind of model score the salad video?

**The classifier.** Cross-entropy is the standard loss for classification. The model produces one output score per class. A softmax turns the scores into probabilities that add up to 1 (See 2.1.2). The loss is -log of the probability of the correct class. Here each class is one video, and the correct class is the video the user clicked.

1. The classifier reads the user's features and produces 3 outputs: one for pasta, one for baking and one for guitar. Each output has its own row of learned weights.
2. A training step on a pasta click raises the pasta output and lowers the other two.
3. So each row stores what training learned about one video: which users click it. This is a class identity: what training stored about one class.
4. The salad video has no row, so the classifier has no output for it. The classifier cannot score the salad video, however well the video fits the user.

At real scale the gap is huge. Say the training log covers 1 million videos, so the classifier has K = 1 million outputs. The catalog has 3 billion videos. So 99.97% of the catalog has no output and no score.

**The two-tower model.** The retrieval model of section 1 works differently (See 1.3.3).

1. It has no output per video. Its item tower turns any video's features, such as title, category and creator, into a list of 64 numbers. Its user tower turns the user's features into another list of 64 numbers.
2. The score of a user and a video is the dot product of their two lists.
3. One training example is a user, the video the user clicked, and some videos the user did not click. The clicked video is called the positive, and the others are the negatives.
4. The contrastive loss is small when the positive scores above every negative, and large when it does not. So training adjusts both towers until clicked videos score above random ones.
5. Every video goes through the same item tower. So training improves one scoring rule for all videos at once. It does not build a list of known videos.
6. The salad video also goes through the item tower. It gets 64 numbers and a score, and the learned rule applies to it.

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

**Both losses end in a softmax.** The two losses share one mechanism: a softmax, then -log of the right answer's probability. They differ in what the softmax runs over. In cross-entropy it runs over a fixed list of K classes. In the contrastive loss it runs over the positive and this example's negatives, so the list changes with every batch (See 4.4.1). The contrastive loss used for retrieval is called InfoNCE, and 2.2.2 builds it step by step.

**The negatives are noise.** The negatives are real videos. Usually they are the videos that other users in the same training batch clicked (See 2.2.3). For the pasta fan, a football clip that another user clicked is a negative. The loss does not learn the football clip as a class to remember. It treats every negative as noise: a random draw from the catalog. At serving time, a random video from the catalog is also noise for this user. So the rule learned against noise in training is the rule needed at serving.

**The rule.** Cross-entropy learns class identities, so a model trained with it scores only its training classes. Contrastive loss learns a ranking rule: the positive scores above random negatives. Shared towers apply that rule to any video, seen in training or not.

**What goes wrong.** A classifier used for retrieval leaves 2,999 million of the 3 billion videos without a score. Every new upload also has no output. So the system could never retrieve a video that arrived after training.

> PITFALL: A common wording says: "InfoNCE separates positives from unseen pairs, while cross-entropy separates positives from negatives." The intuition is right, and the wording is wrong. The negatives in InfoNCE are seen in training: they are other users' clicked videos in the same batch. The loss treats them as noise, samples of random videos, and never as classes. So the rule transfers: at serving, any random video is noise too.

**Same pattern elsewhere.** CLIP matches images to captions with the same setup: two towers, in-batch negatives and a temperature-scaled softmax (See 10.2.2). Its towers read an image and a caption instead of a user and a video. An online store's two-tower model gives a new product a vector from its title, category and brand. The product needs no sales for that (See 4.8.2). The generic principle: a huge or growing set of possible answers needs shared towers and a contrastive loss. One output per answer cannot cover the answers added after training.

#### Check yourself

1. Walk through why a classifier trained on a log of 1 million videos cannot score a video uploaded today. Then walk through how the two-tower model trained with InfoNCE scores it.
2. A job site trains on applications to 50,000 job ads, and new ads are posted every hour. A teammate proposes a classifier with one output per ad. What fails, and what do you propose instead?
3. A colleague says: "InfoNCE learns from unseen items, because its negatives are unseen." What is right in this sentence, and what is wrong?

<details><summary>Answers</summary>

1. The classifier has one output per training video, 1 million in all. Each output's weights learned only from clicks on that one video. A video uploaded today has no output, so the classifier has no score for it. The two-tower model has no output per video. Its item tower turns the new video's title, category and creator into 64 numbers. The dot product with the user's 64 numbers gives a score. InfoNCE trained the towers so that clicked videos score above random ones, and that rule applies to the new video too.
2. A classifier can score only the 50,000 ads that were classes in training. Every ad posted after training has no output, so it can never be recommended. Use two towers trained with a contrastive loss: one tower for the job seeker and one for the ad. The ad tower turns any ad's features, such as title, company and location, into a vector. So a new ad gets a score at once.
3. Right: the rule that InfoNCE learns transfers to items that were never in training. Wrong: the negatives are not unseen. They are real videos that other users in the same batch clicked. The loss treats them as noise, random draws from the catalog, and never as classes. So the rule also holds for random videos at serving.

</details>

*Source: core 1.3 (Cross-Entropy vs Contrastive Loss; Precision on the Wording: "Noise," Not "Unseen"); core 3.2 (Architecture; Why Temperature Matters Here But Not in Classification); core 8.2 (CLIP-Text and CLIP-Image); qa Q21, Q28; review R01 #17.*

### 2.2.2 The InfoNCE loss

**The question.** What exactly does InfoNCE compute for one user? And why can the model not lower it by giving every video a high score?

InfoNCE is -log of the positive's share in one softmax over the positive and the negatives. Written out:

```
L = -log( exp(sim(u, i+)/T) / [ exp(sim(u, i+)/T) + sum_j exp(sim(u, i-_j)/T) ] )
```

- `u` is the user's embedding: 64 numbers from the user tower.
- `i+` is the positive: the video the user interacted with.
- `i-_j` are the negatives, for j = 1 to N: videos the user did not interact with.
- `sim(u, i)` is the cosine similarity of two lists, a number between -1 and 1. Both lists are L2-normalized to length 1, so the cosine equals the plain dot product (See 2.1.3).
- `T` is the temperature, a fixed number that divides every score (See 2.2.6).

> EXAMPLE: User U1 clicked "5-minute pasta". Three negatives: baking bread, a guitar lesson and football highlights. This example uses T = 0.1, the top of the usual range, so dividing by T multiplies by 10.
>
> | Video | Role | Score | Score / T | exp | Share |
> |---|---|---|---|---|---|
> | 5-minute pasta | positive | 0.30 | 3 | 20.09 | 0.657 |
> | baking bread | negative | 0.20 | 2 | 7.39 | 0.242 |
> | guitar lesson | negative | 0.10 | 1 | 2.72 | 0.089 |
> | football highlights | negative | -0.10 | -1 | 0.37 | 0.012 |
> | Sum | | | | 30.56 | 1.000 |

The loss takes five steps:

1. The towers produce U1's 64 numbers and each video's 64 numbers. A dot product gives each video's score: 0.30, 0.20, 0.10 and -0.10.
2. The loss divides every score by T. The results, 3, 2, 1 and -1, are called logits: the numbers that go into the softmax.
3. The loss takes exp of each logit. The sum of all four, 30.56, is the denominator.
4. The numerator is the positive's exp, 20.09. So the positive's share is 20.09 / 30.56 = 0.657.
5. The loss is -log(0.657) = 0.420. A share of 1 would give a loss of 0.

**What each part does.** The numerator holds the positive's score. Raise pasta from 0.30 to 0.40, and its share rises to 0.839. The loss then decreases to 0.176. The denominator holds every score. A higher score for any negative makes the denominator larger and the positive's share smaller. So the positive competes with every negative at once, and the loss is low only when the positive beats all of them.

**The push on each negative.** Training lowers the loss by following the gradient (See 2.1.1). The gradient on each negative's logit equals that negative's share. Call it the push on that negative. In the example the pushes are 0.242 on baking, 0.089 on guitar and 0.012 on football. Every push is positive, so every training step pushes every negative's score down. In the same step the positive's score is pulled up.

The pushes are uneven. Baking has the highest score among the negatives, and its push is 20 times the push on football. The three pushes add up to 0.343, which is 1 - 0.657. 2.2.3 builds on both facts.

**Why the model does not collapse.** Collapse means the model gives every video a high score. Random videos would then score as high as clicked ones, and the scores would separate nothing. Two facts prevent it.

1. Every step pushes every negative down. In-batch negatives are random videos (See 2.2.3), so the model learns to score random videos low.
2. Raising all scores together does not lower the loss. Add 0.20 to all four scores. Every logit rises by 2, so every exp is multiplied by the same factor, e^2 = 7.39. The shares stay 0.657, 0.242, 0.089 and 0.012, and the loss stays 0.420. A softmax ignores a shift that is the same for every logit.

So the loss decreases only when the positive moves above the negatives. With the same score for all four videos, every share is 1/4. The loss is then log(4) = 1.386, whatever that common score is.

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

**The rule.** InfoNCE puts the positive and its negatives into one softmax and takes -log of the positive's share. The numerator raises the positive. The denominator makes the positive compete with every negative. The push on each negative equals its share, so every step pushes every negative down. A shift of all scores changes nothing, so the loss rewards only the gap between the positive and the negatives.

**What goes wrong without the denominator.** A loss built only on the positive, such as "make the clicked video's score high", has no term that lowers any other video. A model could then raise every score together and still lower that loss. The scores would no longer separate good videos from random ones. The InfoNCE denominator prevents this, because it pushes every negative down at every step.

> KEY: InfoNCE is -log of the positive's softmax share among the positive and its negatives. The push on each negative equals its share. Adding the same amount to every score changes nothing, so the loss decreases only when the positive moves above the negatives.

#### Check yourself

1. Use U1's row: scores 0.30, 0.20, 0.10 and -0.10 at T = 0.1. Walk through the positive's share and the loss. Which negative gets the largest push, and why?
2. A search engine trains a query tower and a document tower with InfoNCE. A bug adds 0.5 to every score in every row. What happens to the loss and to training?
3. The model gives all four videos in U1's row the same score, 0.8. What is the loss? Can the model lower it by raising all four scores to 0.9?

<details><summary>Answers</summary>

1. Dividing by T = 0.1 gives the logits 3, 2, 1 and -1. Their exps are 20.09, 7.39, 2.72 and 0.37, and the sum is 30.56. The positive's share is 20.09 / 30.56 = 0.657, so the loss is -log(0.657) = 0.420. Baking gets the largest push, 0.242. Each push equals the negative's share, and baking has the highest score among the negatives.
2. Nothing changes. Adding 0.5 to every score adds 0.5 / T to every logit in the row. Every exp is multiplied by the same factor, so every share stays the same, and so does the loss. The gradients depend only on the shares, so training goes on exactly as before.
3. Each share is 1/4, so the loss is log(4) = 1.386. Raising all four scores to 0.9 shifts every logit by the same amount. The shares stay 1/4, and the loss stays 1.386. The loss decreases only when the positive's score moves above the negatives' scores.

</details>

*Source: core 1.3 (InfoNCE Loss Deep Dive; Batch Size for InfoNCE: Why the gradient is not diluted; Popularity Bias from In-Batch Negatives: Scale does not matter); qa Q24; review R02 #4.*

### 2.2.3 In-batch negatives and batch size

**The question.** Where do the negatives come from without extra cost? And what limits how large the training batch can be?

The negatives come from the batch itself: each user's negatives are the videos that the other users in the batch clicked. A larger batch gives every row more negatives, and the push on them does not get diluted. GPU memory, false negatives and cost limit the batch size.

> EXAMPLE: One training batch of 4 rows. Each row is a user and the video that user clicked: (U1, 5-minute pasta), (U2, baking bread), (U3, guitar lesson) and (U4, football highlights). For U1, the other three videos are negatives. They are the three negatives of U1's row in 2.2.2.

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

The batch is processed in five steps:

1. The item tower encodes the 4 videos once.
2. The user tower encodes the 4 users.
3. Dot products of every user with every video fill a 4 x 4 table of scores. The 4 diagonal cells are the positives. The other 12 cells are negatives.
4. Each row is one softmax and gives one loss, as in 2.2.2.
5. The batch loss is the mean of the 4 row losses. The update uses its gradient (See 2.1.1).

| Step | Input | Output |
|---|---|---|
| Item tower | the 4 videos' features | 4 lists of 64 numbers |
| User tower | the 4 users' features | 4 lists of 64 numbers |
| Dot products | every user with every video | a 4 x 4 table: 4 positive scores and 12 negative scores |
| Softmax and loss | the 4 scores in one row | 1 loss per row |
| Batch loss | 4 row losses | their mean: 1 number |

**What in-batch negatives save.** The negatives cost no extra encodings, because the batch's own videos are reused. Count it at batch 32, against 100 randomly sampled negatives per row:

| | In-batch negatives | 100 sampled negatives per row |
|---|---|---|
| Negatives per user | 31 | 100 |
| Negative scores | 32 x 31 = 992 | 32 x 100 = 3,200 |
| Extra video encodings | none: the 32 positives are reused | 3,200 |

The score count drops about 3 times. The larger saving is the encodings: the item tower runs 32 times instead of 3,232 times. Over an epoch of 1 million training pairs, 100 sampled negatives per pair would mean 100 million negatives to encode.

**A larger batch does not dilute the push.** Batch 256 gives each row 255 negatives. An old argument said each negative then gets only 1/255 of the push, so the signal per negative becomes weak. U1's row from 2.2.2 shows why that argument fails.

1. The pushes on the negatives add up to 1 - P(positive). In the row, 0.242 + 0.089 + 0.012 = 0.343, and 1 - 0.657 = 0.343. So the total push on all negatives is at most 1, for any number of negatives N.
2. A new negative adds one term to the denominator. Every existing share shrinks a little, and the new negative takes its own share. So more negatives redistribute the push. They do not shrink its total.
3. The split is uneven. The softmax gives most of the push to the negatives with high scores. In the row, baking alone takes 0.242 of the 0.343, which is 71%. High-scoring negatives are the hard ones: videos close to what the user likes.
4. "Each negative gets 1/N" is true only when every negative has the same score. That is the state at initialization, before the model can tell videos apart. After that, an easy negative gets almost no push at N = 31, and almost no push at N = 4,095. A larger batch took nothing from it.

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

Move the slider from batch 32 to batch 4,096. The push on all negatives together grows from 0.19 to 0.96, and it never passes 1. At every batch size the top 10% of negatives get about 58% of that push, and the bottom 70% get less than 8%. The positive's share drops from 0.81 to 0.04, because the positive must now beat 4,095 videos instead of 31. So a larger batch makes the task harder, and its loss is larger.

**More negatives is better in principle.** There are two reasons.

1. At serving, the clicked video must rank high among all 3 billion videos. A softmax over the whole catalog would train exactly that, but it needs every video's score in every row. The batch softmax approximates it with N sampled videos. A larger N gives a closer approximation.
2. InfoNCE is also a lower bound on the mutual information between users and the videos they click. Mutual information measures how much knowing the user tells you about the clicked video. This bound improves with log(N).

The evidence agrees. Training at batch 4,096 works. Two published contrastive models, SimCLR (batch 4,096 to 8,192) and CLIP (batch 32,768), keep improving far past 256.

**What does limit the batch size.**

| Limit | Why it matters |
|---|---|
| GPU memory | The real constraint on batch size |
| False negatives | A false negative is an in-batch video the user would have liked, labelled negative. A larger batch holds more of them |
| Cost per unit gain | Each retrain must finish inside a 6-12 hour window, over a catalog of 3 billion videos (See 4.5.7) |
| Re-tuning | The learning rate and the temperature both need re-tuning when the batch changes (See 2.1.6) |

False negatives come from how negatives are labelled. A video the user did not click was usually never shown to the user, so "not clicked" does not mean "disliked" (See 4.2.1). In a batch of 256, U1's negatives may include another user's cooking video that U1 would enjoy. The loss still pushes it down.

**This system's band.** Retrieval here trains at batch 128-256.

```
Batch 32-128:    adding negatives clearly improves recall
Batch 128-256:   diminishing return per unit of cost
Batch 256+:      gain per unit of cost flattens for this system's budget
```

This band is a budget decision for this system. InfoNCE itself keeps improving at larger batches, as SimCLR and CLIP show.

**What changes at batch 1,024.** Suppose the hardware allows batch 1,024. Training will work, and three costs grow.

1. Every row holds more false negatives.
2. GPU memory and epoch time grow: roughly 2x the memory, for minimal gain past 512.
3. Each epoch has fewer updates. At a fixed dataset size, doubling the batch halves the number of steps. Each step stays about the same size, because the update uses the mean gradient over the batch. So the model covers less ground per epoch, and the learning rate must be re-tuned. The usual scaling rules do not transfer to InfoNCE, because a larger batch adds negatives and so changes the loss itself (See 2.1.6).

> FIXED: Earlier versions explained the batch limit by "gradient dilution". They described the InfoNCE gradient as a sum in which each negative claims 1/N: 3.2% at batch 32 and 0.4% at batch 256. That mechanism predicts that batch 4,096 trains worse than batch 256, and it does not. The 1/N split holds only at initialization. The total push on negatives stays at most 1, and it goes mostly to the high-scoring negatives.

> FIXED: Earlier versions also said that a larger batch takes "fewer, larger steps" through an epoch. At a fixed learning rate the steps keep about the same size, because the update averages the gradient over the batch. So a larger batch covers less ground per epoch, unless the learning rate is raised (See 2.1.6).

**What in-batch negatives miss.** In-batch negatives are mostly random videos. At serving, the harder cases are similar videos the user did not pick. An example is a 10-minute pasta video for a user who clicked a 5-minute one. Random negatives rarely look like that. So retrieval adds a small share of mined hard negatives (See 2.2.5).

> KEY: In-batch negatives reuse the batch's own videos, so they cost no extra encodings. The push on all negatives together is at most 1 for any batch size, and most of it goes to the high-scoring negatives. So GPU memory, false negatives and cost limit the batch size, and this system's band of 128-256 is a budget decision.

**Same pattern elsewhere.** CLIP trains on image-caption pairs with the same trick: each image's negatives are the other captions in its batch (See 10.2.2). Its batch of 32,768 shows that the trick keeps working far above this system's band. The generic principle: in a two-tower model trained on pairs, the other pairs in the batch supply the negatives for free.

#### Check yourself

1. Walk through one batch of 4 users. What do the two towers compute, what does the 4 x 4 table hold, and how many extra video encodings do the negatives cost?
2. A teammate says: "At batch 4,096 each negative gets 1/4,095 of the gradient, so the signal is too weak to learn from." Walk through what actually happens to the push on the negatives.
3. A RAG retriever is trained on question-passage pairs with in-batch negatives. The team wants to grow the batch from 256 to 8,192. Which costs grow, and which worry is not real?

<details><summary>Answers</summary>

1. The item tower encodes the 4 clicked videos, and the user tower encodes the 4 users: 4 lists of 64 numbers on each side. Dot products of every user with every video give a 4 x 4 table. The diagonal holds the 4 positives, and the other 12 cells are negatives. Each row is one softmax over 1 positive and 3 negatives. The negatives cost no extra encodings, because they are the same 4 videos, reused.
2. The pushes on the negatives add up to 1 - P(positive), so their total is at most 1 at any batch size. The split is 1/N each only at initialization, when every negative has the same score. After that, most of the push goes to the high-scoring negatives, and the low-scoring ones get almost none at any N. So the signal still reaches the hard negatives. A larger batch also makes it more likely that hard negatives are present, and it approximates a softmax over the whole catalog more closely.
3. GPU memory grows. False negatives grow too: passages that also answer the question but sit in another row as its positive. There are fewer steps per epoch, so the learning rate and the temperature need re-tuning. The worry that each negative's push becomes too small is not real. The total push stays at most 1, and it goes mostly to the high-scoring passages.

</details>

*Source: core 1.3 (In-Batch Negatives (Efficiency Trick); Batch Size for InfoNCE: What Actually Limits It); core 1.2 (Changing the Batch Size: Adjust the Learning Rate); core 8.2 (CLIP-Text and CLIP-Image); qa Q22, Q26 (both superseded on the mechanism); review R02 #4, R02 #1, R01 #19.*

### 2.2.4 Popularity bias and the logQ correction

**The question.** In-batch negatives are other users' clicked videos. What bias does that add to training, and how is it removed?

Popular videos are clicked by many users, so they appear as in-batch negatives far more often. So training pushes them down more often, and the model learns to under-score them. The logQ correction removes this bias. It subtracts log(p_j), the log of each video's sampling probability, from every logit during training.

> EXAMPLE: A batch of 100 rows. Video A is a hit: it is the positive in 50 of the 100 rows, so its p is 0.50. Video C is niche: it is the positive in 1 row, so its p is 0.01. For one user u, the model gives A and C the same logit, 1.0.
>
> | Video | Appears in the batch | Push per appearance, exp(1.0) | Total push |
> |---|---|---|---|
> | A (hit) | 50 times | 2.72 | about 136 |
> | C (niche) | 1 time | 2.72 | about 2.7 |

**The bias, step by step.**

1. Each row's negatives are the other rows' positives. So video A appears 50 times in the batch, and video C appears once.
2. Within one row, every term shares the same denominator. So the push on each appearance is proportional to its exp(logit) (See 2.2.2). Both videos have logit 1.0, so each push is proportional to e^1.0 = 2.72.
3. A's total push is 50 x 2.72, about 136. C's total is 2.72. So A is pushed 50 times harder at the same score.
4. Training follows the pushes, so A's score keeps going down. The model learns that A is a poor recommendation, although A is only popular.
5. The loss also stops approximating the full softmax over the catalog. In that softmax each video appears once, whatever its popularity.

**The fix.** Yi et al. (RecSys 2019) correct every logit in the row, the positive's included, at training time:

```
training:  logit_j = (u . v_j) / T - log(p_j)     every video in the row, positive included
serving:   score_j = u . v_j                      no correction
```

Here `u . v_j` is the dot product of the user and video j. p_j is the probability that video j is sampled as a negative. Negatives are other rows' positives, so p_j is estimated as video j's frequency over the training stream.

1. For any p below 1, log(p) is negative, so -log(p) is positive. So the correction raises every logit.
2. A small p gives a large -log(p). So rare videos are raised most: A gets +0.69, and C gets +4.61.
3. Now recompute the pushes with the corrected logits:

| Video | p | -log(p) | Corrected logit | exp | Appears | Total push |
|---|---|---|---|---|---|---|
| A | 0.50 | +0.69 | 1.69 | 5.44 | 50 | about 272 |
| C | 0.01 | +4.61 | 5.61 | 272 | 1 | about 272 |

4. A is now pushed 50 times, and each push is 50 times smaller than C's single push. The totals match: 272 and 272.

The reason is one identity: exp(-log p) = 1/p. So the correction multiplies each push by 1/p, while the number of appearances grows in proportion to p. The two cancel, and the total push depends only on the score. The figure shows this for any popularity of A.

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

> WEAK: These two are easy to confuse: p_j as the video's frequency over the whole training stream, and p_j as its count in the current batch. The stream frequency is correct. The test is a rare video. A video with a true rate of 1 in 10,000 reads at least 1/100 whenever it appears in a batch of 100. So the in-batch count gives it a boost of 1/p = 100 instead of 10,000, which is 100 times too small. Estimate p over a large window of the training stream, or as 1 / the average number of batches between the video's appearances.

**The scale of p does not matter.** Multiply every p by 10. Then every -log(p) drops by log(10) = 2.30, the same amount for every logit in the row. A softmax ignores a shift that is the same for every logit (See 2.2.2). So the shares and the pushes do not change, and only the ratios between the p values matter.

**Training only.** Serving scores the full index with the plain dot product. Nothing is sampled at serving, so no video is over-represented, and there is no bias to remove. Subtracting log(p) at serving would raise rare videos above popular ones for no reason. That adds a new bias, toward niche videos.

**The rule.** In-batch sampling picks videos in proportion to their popularity, so the loss must divide that popularity back out. Subtracting log(p_j) from each logit multiplies each push by 1/p_j, so popularity cancels and only the score decides. p_j is the stream frequency, and the correction applies at training only. Mined hard negatives get no correction, because nothing sampled them by popularity (See 2.2.5).

**What goes wrong.** Each mistake has its own symptom.

- No correction: popular videos are under-scored. A missing logQ correction is one of the training causes to check when recall is low even for warm users (See 4.11.2).
- p counted inside the batch: rare videos are under-corrected, by 100 times for a 1-in-10,000 video.
- The correction applied at serving: rare videos are raised above popular ones, a bias toward niche content.

> KEY: In-batch negatives are sampled in proportion to popularity, so popular videos are pushed down more often. Subtracting log(p_j) multiplies each push by 1/p_j, so popularity cancels and only the score decides. p_j is the stream frequency, and the correction is applied at training only.

**Same pattern elsewhere.** A RAG retriever trained with in-batch negatives on question-passage pairs has the same bias. A few FAQ passages answer most questions, so they appear as negatives in most rows. The retriever learns to under-score them, even for the questions they answer. The fix is the same: subtract the log of each passage's frequency among training positives from its logit, at training only. The generic principle: when negatives are drawn from other examples' positives, popular items are over-sampled, and the loss must correct for it.

#### Check yourself

1. Walk through the push on video A (p = 0.50) and video C (p = 0.01), both at logit 1.0 in a batch of 100. Do it without the correction, then with it.
2. A music app trains a two-tower model on song plays, with in-batch negatives and batch 200. A hit song is the positive in 20% of rows, and a niche song in 0.1%. Both score the same for one listener. How many times harder is the hit pushed down without the correction, and with it?
3. A teammate computes p_j as the video's count in the current batch divided by the batch size, "because it is easy". What goes wrong for a video with a true rate of 1 in 10,000?

<details><summary>Answers</summary>

1. Without the correction, each push is exp(1.0) = 2.72 for both videos. A appears 50 times, so its total push is about 136. C appears once, so its total is about 2.7. So A is pushed 50 times harder at the same score. With the correction, A's logit rises by -log(0.50) = 0.69 to 1.69, and C's rises by -log(0.01) = 4.61 to 5.61. Each push on A is exp(1.69) = 5.44, so 50 pushes give about 272. The single push on C is exp(5.61) = 272. The totals match, so popularity no longer changes the push.
2. The hit appears about 0.20 x 200 = 40 times per batch, and the niche song about 0.001 x 200 = 0.2 times. At the same score, the hit is pushed 40 / 0.2 = 200 times harder. With the correction, each push is multiplied by 1/p, so the two totals are equal: 1 time as hard.
3. Any batch that contains the video counts it at least once. So in a batch of 100, the in-batch estimate is at least 1/100. The true rate is 1/10,000. So its boost, 1/p, is 100 instead of 10,000: 100 times too small. The video stays under-corrected and keeps being under-scored. Estimate p over a large window of the training stream instead, or as 1 / the average number of batches between its appearances.

</details>

*Source: core 1.3 (Popularity Bias from In-Batch Negatives: logQ Correction); core 3.7 (Diagnosing Low Recall Before Fixing It); review R01 #5, R02 #5; weakness 01 (logQ correction: stream frequency, not in-batch count).*

### 2.2.5 Hard negatives inside InfoNCE

**The question.** In-batch negatives are mostly random videos. How does a mined hard negative enter the InfoNCE loss?

A mined hard negative is one more term in the denominator, next to the in-batch negatives. Nothing else in the loss changes.

A hard negative is a video close to what the user likes, which the user did not click. For a user who clicked a 5-minute pasta video, a 10-minute pasta video is a hard negative. Mining means finding such videos with the current model's ANN (approximate nearest neighbor) index. The mining job retrieves the top-scoring videos for the user, removes the ones the user interacted with, and samples from the rest. It samples from a band below the top, because the top videos are the ones the user would most likely have liked (See 4.4.3).

```
without mining   exp(s+/T) + sum over (B-1) in-batch negatives
with mining      exp(s+/T) + sum over (B-1) in-batch negatives + sum over M mined negatives
```

Here s+ is the positive's score, B is the batch size, and M is the number of mined negatives.

> EXAMPLE: U1's row from 2.2.2, still at T = 0.1. One mined negative joins it: a 10-minute pasta video with score 0.28, just below the positive's 0.30. As in 2.2.2, the example leaves out the logQ correction.
>
> | Video | Role | Score | exp(score / T) | Share before | Share after |
> |---|---|---|---|---|---|
> | 5-minute pasta | positive | 0.30 | 20.09 | 0.657 | 0.427 |
> | 10-minute pasta | mined negative | 0.28 | 16.44 | not in the row | 0.350 |
> | baking bread | in-batch negative | 0.20 | 7.39 | 0.242 | 0.157 |
> | guitar lesson | in-batch negative | 0.10 | 2.72 | 0.089 | 0.058 |
> | football highlights | in-batch negative | -0.10 | 0.37 | 0.012 | 0.008 |

Step by step:

1. The mined video's exp, 16.44, joins the denominator. The sum grows from 30.56 to 47.0.
2. The positive's share drops from 0.657 to 0.427. So the loss rises from 0.420 to 0.850. A jump in training loss when mining starts is expected.
3. The mined negative gets a push of 0.350. That is 61% of the push on all four negatives, 0.573. It scores closest to the positive, so the softmax gives it the largest share (See 2.2.3).
4. So most of this row's push now goes to separating 5-minute pasta from 10-minute pasta. Random in-batch negatives rarely carry that distinction.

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

**No logQ correction on mined negatives.** The logQ correction removes the bias of one sampling process: sampling in proportion to popularity (See 2.2.4). In-batch negatives come from that process, so they get the correction. Mined negatives are selected by their ANN score, so they carry no popularity bias. The correction would raise the logit of a rare mined video for no reason.

```
in-batch negative   logit = s/T - log(p_j)
mined negative      logit = s/T
```

**Shared or per-row mining.** Each row can get its own M mined videos, or one mined set of M videos can serve every row. The cost gap is large.

| Design | Encodings per batch | At B = 256, M = 100 |
|---|---|---|
| Per-row | B users + B positives + B x M mined | 26,112 |
| Shared | B users + B positives + M mined | 612 |

Shared mining needs about 43 times fewer encodings in total. Counting only the mined videos, the gap is 25,600 against 100, which is 256 times. So use shared mining unless there is a reason not to (See 4.4.3).

**How many.** Most negatives stay in-batch, and a small share is mined. In-batch negatives teach broad preference, which is retrieval's job. Training on hard negatives alone loses that broad recall (See 4.4.2).

**Temperature.** A hard negative scores close to the positive. At a low T, one such negative per row can take almost all of the push, so the updates become spiky. So re-tune T after mining starts (See 2.2.6).

**The rule.** A mined hard negative is one extra term in the denominator, with the plain logit s/T. It scores close to the positive, so it takes a large share of the push. Sharing one mined set across the batch keeps the cost low.

> KEY: A mined hard negative is one extra term in the InfoNCE denominator. It gets no logQ correction, because it was selected by score and not sampled by popularity. Shared mining costs 612 encodings per batch against 26,112 for per-row mining at B = 256 and M = 100.

#### Check yourself

1. The 10-minute pasta video (score 0.28) joins U1's row as a mined negative, at T = 0.1. Walk through what happens to the denominator, the positive's share, the loss and the push.
2. A RAG retriever trained with in-batch negatives keeps confusing passages about version 2 and version 3 of a product. What would you add to its loss, how does it enter, and what risk must you manage?
3. A teammate applies the logQ correction to every negative in the row, mined ones included, "to be consistent". What happens to a rare mined video?

<details><summary>Answers</summary>

1. The mined video's exp is e^2.8 = 16.44, so the denominator grows from 30.56 to 47.0. The positive's share drops from 0.657 to 0.427, and the loss rises from 0.420 to 0.850. The mined video takes a push of 0.350. That is 61% of the 0.573 push on all negatives, because it scores closest to the positive.
2. Add a small share of mined hard negatives: for each question, passages about the other version, found with the current model's index. Each one is an extra term in the denominator, next to the in-batch negatives. The risk is false negatives: a passage that also answers the question must not be used as a negative.
3. The correction adds -log(p_j), which is large for a rare video. A mined video was selected by its score, and nothing sampled it by popularity, so there is no popularity bias to remove. The correction raises the rare mined video's logit for no reason, so it takes a much larger share of the push. Mined negatives must keep the plain logit s/T.

</details>

*Source: core 1.3 (Adding Mined Hard Negatives: the Mechanics; In-Batch Negatives: Limitation); core 3.7 (Why Not: Retrieval and Ranking Need Different Negatives; What to Do Instead When Recall Is Too Low); review R02 #14, R01 #19.*

### 2.2.6 Temperature

**The question.** InfoNCE turns similarity scores into probabilities with a softmax. Temperature, written T, decides how strongly the softmax separates a high score from a low one. This topic shows what T does to the numbers, why the default is small, and what goes wrong at each end.

> EXAMPLE: One user and three videos. The user clicked video A, so A is the positive. B and C are negatives. The model gives these similarity scores:
>
> | Video | Role | Score |
> |---|---|---|
> | A | positive | 0.10 |
> | B | negative | 0.05 |
> | C | negative | 0.03 |

The loss turns these three scores into one number in four steps:

1. Divide every score by T.
2. Take exp of each result.
3. Divide each exp by the sum of all three. The share that goes to A is P(A).
4. The loss is -log P(A). It is small when P(A) is close to 1.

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

Now compare two temperatures on the same three scores.

- **T = 1.0.** The scores stay 0.10, 0.05 and 0.03. Their exps are 1.105, 1.051 and 1.030. These are almost equal, so the shares are almost equal: P(A) = 0.347, and B and C get 0.330 and 0.323. The positive barely stands out from the two negatives.
- **T = 0.07.** Dividing by 0.07 multiplies every score by about 14. The scores become 1.43, 0.71 and 0.43. Their exps are 4.17, 2.04 and 1.54, so the shares are 0.538, 0.264 and 0.198. The positive now takes 54% instead of 35%.

The scores did not change. Only T changed. Try the other values with the slider.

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

**What T does to the push.** 2.2.2 showed that the push on a negative's logit equals its share. With temperature, the logit is the score divided by T. So the push on the score itself is the share divided by T, and the positive is pulled up by 1 minus its share, divided by T. So T changes two things.

1. **Where the push goes.** At T = 1.0 the negatives B and C get pushes of 0.330 and 0.323, almost equal. At T = 0.07 their shares are 0.264 and 0.198, so B, the negative closer to the positive, gets 1.33 times the push of C. A low T sends more of the push to the negatives that score close to the positive.
2. **The size of every push.** At T = 0.07 every push is also multiplied by 1/T, about 14. So the pushes are about 10 times larger than at T = 1.0, although the positive's error is smaller: 1 - 0.538 = 0.462 against 1 - 0.347 = 0.653. Adam divides each step by the recent size of the gradient, so it mostly cancels this factor (See 2.1.5).

**Why the default is small.** Similarity scores between embeddings are small numbers in a narrow band. So at T = 1.0 the softmax is close to uniform, as in the example. Dividing by a small T stretches the band, so the softmax can tell the positive apart from the negatives.

**What goes wrong at each end.** Three settings show what happens:

| T | What happens | Problem |
|---|---|---|
| 0.02 | the softmax is very sharp: a row's loss is near 0 once its positive leads by a small margin | the loss goes flat early, and learning stops |
| 0.07 | most of the push goes to the negatives close to the positive | none: smooth convergence (the default) |
| 0.5 | the softmax is soft, so every negative gets about the same push | slow convergence |

The usual working range is T = 0.05 to 0.10. This range was found by experiment, not derived.

> PITFALL: A common misreading is "a higher T lets the model learn from more negatives." It does not. The batch holds the same negatives at every T. T only changes how unequal their shares are. At a high T every negative gets nearly the same share, so they are all treated the same, and training stalls.

**How to tune it.** Read the loss curve first.

1. The loss decreases smoothly: T is fine.
2. The loss plateaus early: T is too low, so raise it.
3. The loss converges slowly: T may be too high, so lower it first. A learning rate that is too low gives the same curve, so raise the learning rate only if lowering T does not help (See 2.2.7).

Mined hard negatives also change the right T, so re-tune it after mining starts (See 2.2.5).

> KEY: Temperature divides every score before the softmax. A small T makes small score differences count, which the narrow band of similarity scores requires. Too small, and training plateaus early. Too large, and the softmax treats all negatives alike.

#### Check yourself

1. Use the three scores 0.10, 0.05 and 0.03. Walk through why P(A) is only about 35% at T = 1.0, and what dividing by 0.07 changes.
2. A model that matches images to captions is trained with the same InfoNCE loss. Its loss decreases smoothly and then goes flat early, and recall stops improving before the loss does. Which setting do you change first, and in which direction?
3. A teammate wants to raise T "so the model learns from more negatives". What happens to the number of negatives, and what happens to training?

<details><summary>Answers</summary>

1. The three scores differ by only 0.05 and 0.07. The exp of a number near 0 is close to 1, so the exps are 1.105, 1.051 and 1.030, and the shares are nearly equal: 0.347 for A. Dividing by 0.07 multiplies every score by about 14. The exps become 4.17, 2.04 and 1.54, so A's share rises to 0.538.
2. Temperature, and raise it. A smooth curve that goes flat early, with recall flat before the loss, is the sign of a T that is too low. Tune temperature before the learning rate, because its range of useful values is smaller.
3. The number of negatives does not change, because the batch is the same. Each negative's share becomes more equal, so hard and easy negatives get the same push. Training slows, as in the T = 0.5 row of the table.

</details>

*Source: core 1.3, Temperature Parameter and Adding Mined Hard Negatives.*

### 2.2.7 Temperature or learning rate: which to adjust

**The question.** A retrieval training run stops improving. Is the temperature wrong, or the learning rate? The two need different fixes, so a wrong guess wastes a full training run.

Two curves decide it: the training loss and the validation recall. A loss that oscillates means the learning rate is too high. A smooth loss that goes flat means the temperature is too low. So does a recall that stops before the loss does.

Two terms first. The learning rate sets the size of each update step (See 2.1.1). Validation recall is Recall@100 measured on held-out data, the data the model does not train on. Recall@100 is the share of the videos users engaged with that appear in the model's top 100 (See 7.3.2).

> EXAMPLE: A retrieval model trains with InfoNCE. From epoch 5 on, validation recall stays at 0.77. The training loss keeps decreasing, and its curve is smooth. Should the team change the temperature or the learning rate?

The engineer diagnoses it in three steps:

1. The engineer reads the shape of the loss curve. A curve that bounces up and down points to the learning rate. This curve is smooth, so the learning rate is not too high.
2. The engineer compares the recall curve with the loss curve. Recall stopped at 0.77, while the loss still decreases. A recall that stops before the loss does is the sign of a temperature that is too low.
3. The engineer raises T, for example from 0.02 to 0.07, and retrains.

**Why each sign points where it does.** Each cause gives the two curves a different shape.

*Oscillation: the learning rate is too high.* The learning rate sets the step size. A step that is too large overshoots the low point of the loss. So the loss goes down, then up, then down again (See 2.1.6).

*Smooth, then flat: the temperature is too low.* A very low T makes the softmax very sharp. A row's loss is then close to 0 as soon as its positive leads by a small margin. In the example of 2.2.6, a lead of 0.05 gives the positive 90% at T = 0.02, a loss of 0.11. So most rows add almost nothing to the update, and the loss goes flat early. The curve stays smooth, so the learning rate is not the cause.

*Recall flat while the loss decreases: the temperature is too low.* The loss reads the score values. Recall@100 reads only which videos are in the top 100 (See 7.3.1). So the loss can keep decreasing while the top 100 stays the same. At a very low T, most of each row's push goes to its highest-scoring negatives, and some of those are false negatives: videos the user would have liked (See 4.4.1). Pushing them down lowers the loss without improving the top 100.

*Smooth but slow: the temperature is too high, or the learning rate is too low.* A high T makes the softmax nearly uniform. So every negative gets about the same push, and the negatives close to the positive get almost no extra push (See 2.2.6). A low learning rate makes every step small. Both give a smooth curve that improves slowly. So the curves alone cannot tell these two causes apart.

| What the curves show | Cause | Fix |
|---|---|---|
| The loss oscillates: it bounces up and down | learning rate too high | lower the learning rate, for example halve it |
| The loss is smooth, then flat | temperature too low | raise T |
| Recall stops before the loss stops decreasing | temperature too low | raise T |
| Loss and recall still improve, but slowly | temperature too high, or learning rate too low | lower T first, then raise the learning rate if needed |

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

**The quick test.** A curve can be hard to read. For that case there is one quick test: halve the learning rate and retrain for 5 epochs.

1. The oscillation stops and the loss improves: the learning rate was too high.
2. The loss still plateaus: the temperature was the problem.

**Tune T first.** Tune the temperature before the learning rate. T has the smaller search space: its useful values lie between 0.05 and 0.10 (See 2.2.6). The learning rate has a larger space to search. So the T search costs fewer runs, and it settles one of the two causes first.

A change of batch size also calls for both knobs. In InfoNCE a larger batch adds negatives, so it changes the loss itself. So after a batch change, re-tune T and the learning rate together (See 2.2.3).

> FIXED: An earlier version of this diagnosis read slow, steady improvement in validation recall as a learning rate that is too high. A learning rate that is too high shows up as oscillation. Slow, smooth progress means the temperature is too high or the learning rate is too low.

**The rule.** Read the shape of the loss first, then compare recall with the loss. Oscillation points to the learning rate. A smooth curve that stops early points to the temperature. Slow, smooth progress can be either one, so tune T first, because its search space is smaller.

**What goes wrong.** A wrong diagnosis costs a full training run and leaves the cause in place. Halving the learning rate on a run whose T is too low does not help: the loss still plateaus. Temperature also has a limit in multi-task training. It works inside one softmax, so it cannot balance one task against another; task weights do that (See 2.3.7).

> KEY: Oscillation means the learning rate is too high. A smooth loss that goes flat, or recall that stops before the loss, means T is too low. Smooth but slow progress means T is too high or the learning rate is too low. Tune T before the learning rate.

**Same pattern elsewhere.** A RAG retriever trained with InfoNCE on question-passage pairs has the same two knobs. Its curves read the same way. Oscillation points to its learning rate, and recall that stops early points to its temperature. The generic principle: temperature acts inside the loss, and the learning rate acts on the update step. So the two produce different curve shapes.

#### Check yourself

1. A run's loss decreases smoothly, then plateaus at epoch 5. Validation recall also plateaus at epoch 5. Walk through the diagnosis: which knob, in which direction, and why not the other one?
2. A music app trains a two-tower model with InfoNCE. Its loss bounces up and down from step to step. Which knob is wrong, and which quick test confirms it?
3. Loss and recall both still improve at epoch 20, but slowly. A teammate says: "The learning rate is too high." What is wrong with this diagnosis, and what do you try first?

<details><summary>Answers</summary>

1. A learning rate that is too high makes the loss oscillate. This curve is smooth, so the learning rate is not the cause. The loss goes flat early, and recall stops at the same time. Both are signs of a temperature that is too low. So raise T, for example from 0.02 to 0.07.
2. The learning rate is too high. Each step is too large, so it overshoots the low point of the loss, and the loss bounces. Halve the learning rate and retrain for 5 epochs. The diagnosis is confirmed when the oscillation stops and the loss improves.
3. A learning rate that is too high makes the loss oscillate. These curves are smooth and slow, which has two possible causes: T too high, or a learning rate too low. Try T first, because its search space is smaller: lower it into the range 0.05 to 0.10. Raise the learning rate only if that does not help.

</details>

*Source: core 1.3 (Temperature vs Learning Rate (Diagnostic Framework); Temperature Parameter); core 1.2 (Learning Rate Scheduling; Changing the Batch Size: Adjust the Learning Rate); core 6.1 (What Each Metric Reads); qa Q23, Q47.*

### 2.2.8 Embeddings for new items

**The question.** A video uploaded an hour ago has no clicks yet. Can the two-tower model give it an embedding? And how good is that embedding?

The item tower can embed any new video, because it reads the video's features. The embedding is only as good as the training data behind those features. So a new video from a well-known creator gets a better guess than a video from a brand-new creator.

The item tower reads three kinds of input:

1. **The video's own ID.** The tower looks up a learned list of numbers for each video ID. This ID part learns only from interactions with that one video.
2. **The creator.** The creator part learns from interactions with all of that creator's videos.
3. **Content features**, such as the title's text embedding, the category, the duration and the hashtags. They exist at upload, before any click.

> EXAMPLE: Two cooking videos are uploaded today. Video 1 comes from a creator whose videos had 100K interactions in training. Video 2 comes from a new creator with 0 videos in training.
>
> | Input to the item tower | Video 1: known creator | Video 2: new creator |
> |---|---|---|
> | The video's own ID part | untrained: no clicks yet | untrained: no clicks yet |
> | The creator part | well trained, from 100K interactions | untrained: the creator never appeared in training |
> | Content features | available at upload | available at upload |
> | Resulting embedding | a better guess | weak and generic |

The item tower handles the two videos in four steps:

1. The item tower runs on each video's inputs and produces 64 numbers. So both videos get an embedding, and retrieval can find both.
2. Each input part learned only from the interactions it appeared in during training. Neither video had any interactions, so both ID parts are untrained.
3. The creator part of video 1 learned from 100K interactions with the creator's earlier videos. So this input carries what training learned about the creator, and the embedding is a better guess.
4. The creator part of video 2 never appeared in training, so it is untrained too. Only the content features carry information. So the embedding is weak and generic.

The reason is one fact: embeddings are learned from interactions. No training data means nothing was learned, so the embedding is weak.

**What "weak" means.** A weak embedding exists and can be retrieved. It says little about who will like the video. The item tower places a new "5-minute vegan pasta" video near cooking videos in general. It does not place it near the users who like quick vegan meals. So the video is retrieved for broad cooking fans and missed by its specific audience. Two-tower recall is about 30-40% for new videos, against about 50% on average and 70% for warm users (See 4.8.2).

**When the ID part learns.** The ID part learns only at a retrain, after the video has collected clicks. The two-tower model starts learning a new video after about 100 clicks (See 4.8.3). Recomputing the embedding with the current tower reuses the untrained ID part, so recomputing does not help (See 4.8.2).

**What covers the gap.** The two-tower model alone is not enough for new videos. Two additions cover the gap (See 4.8):

1. Content features in the item tower, such as duration, category and hashtags, give a new video some signal from upload on. Better content encodings, such as CLIP, improve that guess from the first day (See 10.2.2).
2. Other retrieval sources, popularity and content-based retrieval, find new videos without any clicks. They show each new video to some users, so it collects its first clicks (See 4.8.3).

**The rule.** A new item's embedding is only as good as the training data behind its inputs. Its own ID part stays untrained until a retrain after its first clicks. A shared input with a long history, such as a well-known creator, gives a better guess.

**What goes wrong.** A system that retrieves new videos with the two-tower model alone treats a weak embedding as a reliable one. The new video reaches broad category fans and misses the users who would like it most. A brand-new creator's videos do worst, because neither the ID part nor the creator part was trained.

> KEY: The item tower can embed any new video, but the new video's ID part is untrained. A video from a creator with 100K interactions gets a better guess than one from a new creator. So new videos also need content features and other retrieval sources, such as popularity and content-based retrieval.

**Same pattern elsewhere.** A music app's two-tower model embeds a new song from its ID, its artist and its genre. A new song by an artist with a long play history gets a better guess than a debut song by an unknown artist. Both songs' own ID parts stay untrained until their first plays reach a retrain. The generic principle: inputs that a new item shares with older items bring their training with them. The item's own ID carries nothing until it has interactions.

#### Check yourself

1. Walk through what the item tower does with a new video from a creator with 100K interactions in training, input by input. Which part is untrained? Why is the result still a better guess than for a new creator's video?
2. A bookstore's two-tower model embeds books by ID, author and genre. A new book by a best-selling author and a debut novel arrive on the same day. Which gets the better embedding? What do both lack, and what changes that?
3. A teammate says: "The item tower can embed any new video, so new videos need no special handling." What is right in this claim, and what goes wrong in production?

<details><summary>Answers</summary>

1. The item tower reads three inputs. The video's own ID part is untrained, because the video has no clicks yet. The creator part learned from 100K interactions with the creator's earlier videos, so it is well trained. The content features, such as duration, category and hashtags, exist at upload. A new creator's video has an untrained creator part as well, so only its content features carry information. So the known creator's video gets the better guess.
2. The best-selling author's book gets the better embedding, because the author input learned from many interactions with the author's earlier books. Both books lack a trained ID part, because neither has interactions yet. A retrain after the books collect enough interactions trains their ID parts. Recomputing with the current tower does not, because it reuses the untrained ID parts.
3. Right: the item tower produces an embedding for any video, so retrieval can find a new video. Wrong: that embedding is weak. The tower places the video near similar-looking videos in general, so it reaches broad category fans and misses its specific audience. Two-tower recall for new videos is about 30-40%, against about 50% on average. So new videos also need content features and other sources, such as popularity and content-based retrieval.

</details>

*Source: core 1.3 (Cold-Start Items and Embedding Quality); core 3.2 (Architecture; Why New Items Get Weak Embeddings (Out-of-Distribution)); core 3.3 (Recompute vs Retrain); core 3.6 (Which Sources Are Even Available?; New Videos (New Content)); qa Q25; review R01 #17.*

#### What to remember

- Cross-entropy learns one output per class, so it can score only its training classes. InfoNCE trains shared towers on a ranking rule, so it can score any video, new ones included.
- InfoNCE is -log of the positive's softmax share. The push on each negative equals its share, and adding the same amount to every score changes nothing.
- In-batch negatives reuse the batch's own videos: at batch 32, 992 negative scores and no extra encodings.
- The push on all negatives together is at most 1 at any batch size, and most of it goes to the high-scoring negatives. GPU memory, false negatives and cost limit the batch, so the 128-256 band is a budget decision.
- logQ correction: subtract log(p_j) from every logit, at training only, with p_j the stream frequency. A video in 50% of rows and one in 1% then get the same total push at the same score, about 272 each.
- A mined hard negative is one extra denominator term with no logQ correction. Shared mining costs 612 encodings per batch, against 26,112 for per-row mining (B = 256, M = 100).
- T divides every score before the softmax. It does not change which negatives are in the batch.
- Similarity scores are small, so T must be small (default 0.07, working range 0.05 to 0.10).
- T too low: the loss plateaus early, so raise T. Slow convergence can mean T too high or a learning rate too low, so lower T first.
- Re-tune T after adding hard negatives, because at a low T one negative per row can take most of the share.
- Oscillation means the learning rate is too high. Smooth then flat, or recall flat while the loss decreases, means T is too low. Tune T before the learning rate.
- A new video gets an embedding, but its ID part is untrained. A known creator's video gets a better guess than a new creator's, so new videos also need content features and other sources.
