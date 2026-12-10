# 10 Advanced topics

This section covers three topics. Two are designs beyond the shipped system: a Transformer that reads the watch history in order, and Wukong, a ranker built to scale with compute. The third is the content encoder that the shipped system uses to describe new videos, CLIP, and the encoders it was chosen over.

**Builds on:** training basics: the update, activations and normalization (See 2.1), and InfoNCE with in-batch negatives (See 2.2).

**How this section fits.** Sections 4 to 6 built the funnel. Sections 7 to 9 measured it, served it and collected its design rules (See 4, 7 and 9). Each module here returns to one part of that system. First, the watch history enters the models as an average, so the order of the videos is lost (See 4.3.2). Module 10.1 covers a Transformer design that keeps the order. The design is locked, and it has not shipped, because an A/B test must first show a gain. Second, a new video has no watches, so its embedding must come from its title and thumbnail (See 4.8). Module 10.2 compares BERT, ResNet-50 and CLIP, and explains why CLIP was chosen for cold start. Third, each DCNv2 cross layer raises the interaction order by one (See 5.3.4). Module 10.3 reads the Wukong paper. Wukong stacks factorization machines, so each layer doubles the interaction order, and its quality keeps improving as compute grows. This is the last section, so no later section depends on it.

## 10.1 Sequence features with a transformer

The videos a user watched most recently help predict the next one, so they are useful inputs for the ranker. But histories differ in length, and a model layer needs the same number of inputs every time. Production solves this with mean pooling: it averages the videos' embeddings into one list of 64 numbers. The average loses the order of the videos and any pattern between them. This module covers a Transformer encoder designed to keep both. It comes after evaluation, because the encoder ships only if an A/B test against mean pooling shows a gain (See 7.8). The design is locked: its architecture, sizes and training plan are fixed. It is not implemented, and some details are open. Each open point is marked where it appears.

### 10.1.1 The problem, and what ships today

**The question.** A watch history holds 3 videos for one user and 500 for another. A ranking model needs an input of the same size for every request. How does a history become a fixed-size input, and what does production use today?

Production averages the embeddings of the recent videos, in both places where a model reads the history. The example first shows why a simpler method fails.

> EXAMPLE: Three users. Each watched video is a list of 64 numbers, its embedding.
>
> | User | Videos watched | Numbers if the lists are joined end to end | Numbers after averaging |
> |---|---|---|---|
> | A | 3 | 192 | 64 |
> | B | 10 | 640 | 64 |
> | C | 500 | 32,000 | 64 |

A model layer multiplies each input number by its own learned weight. So a layer built for 640 numbers has no weight for a 641st number. For user A, 448 of its 640 input positions would stay empty. The ranking model therefore needs the same count of numbers for every user.

Two simple methods turn the lists into one input.

1. **Join the lists end to end (flattening).** The pipeline places video 1 in numbers 1 to 64, video 2 in numbers 65 to 128, and so on. Each video keeps its own slot, so the order is still in the input. But the length grows with the history: 192 numbers for user A, 32,000 for user C. So joining alone does not give a fixed size. A fixed window fixes the size: keep the last N videos, and fill the empty slots of a shorter history with padding. Then every user gives N x 64 numbers.
2. **Average the lists (mean pooling).** The pipeline averages the lists position by position. Section 4 works this for 5 videos: number 1 is (0.9 + 0.8 + 0.0 + 0.7 + 0.6) / 5 = 0.60 (See 4.3.2). The result has 64 numbers for every user, whatever the history length. Max pooling is a variant: it keeps the largest value at each position instead of the mean.

Mean pooling fixes the size, and it pays for that in two ways.

- **It loses the order.** An average gives the same result in any order. A user who watched three comedies and then a romance gets the same input as a user who watched the romance first.
- **It loses patterns between videos.** Each video adds its own list with the same weight, whatever its neighbours were. So the average cannot represent a pattern such as "a romance right after comedies".

**What ships today.** Production mean-pools in both places where a model reads the history.

| Where | What is averaged | Where the 64 numbers go |
|---|---|---|
| Retrieval: the user tower | the last ~5 videos, looked up in the shared item embedding table (See 4.3.2) | the user tower's input, with age, country and device |
| Ranking: feature hydration | the last ~10 videos | the ranking model's input features |

Feature hydration is the step that loads a request's features before the ranking model scores its candidates.

**Why mean pooling ships.** Three facts decide it.

1. Mean pooling is about 10 times simpler than attention pooling. Attention pooling is a weighted average whose weights a small network learns (See 10.1.2).
2. In practice, mean pooling comes within 1-2% of attention pooling's performance.
3. The whole request must finish in 200-300ms. Averaging costs O(n), so the work grows in proportion to the number of videos. It needs no training.

So inside that budget, production keeps the simpler method.

> NOTE: The 1-2% compares mean pooling with attention pooling. No number compares mean pooling with the Transformer of this module, and no metric is named for the 1-2%. The Transformer's gain is unknown until an A/B test measures it.

**The upgrade path.** The Transformer encoder of this module is the planned upgrade for the ranking input. Its architecture and training plan are locked. It ships only if an A/B test shows a gain worth its cost. Until then, mean pooling stays as the baseline.

<figure class="viz" id="viz-10-1-1-where">
<svg viewBox="0 0 700 256" role="img" aria-label="The two places where production averages the watch history today, and where the Transformer design would replace the average">
<defs><marker id="arr-10-1-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g font-size="14" fill="var(--ink)">
<text x="10" y="20" font-weight="700">Retrieval: the user tower</text>
<rect x="10" y="32" width="150" height="48" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="85" y="52" text-anchor="middle">last ~5 video IDs</text><text x="85" y="71" text-anchor="middle" fill="var(--mute)" font-size="13">the user's history</text>
<rect x="186" y="32" width="150" height="48" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="261" y="52" text-anchor="middle">shared ID table</text><text x="261" y="71" text-anchor="middle" fill="var(--mute)" font-size="13">64 numbers per video</text>
<rect x="362" y="32" width="150" height="48" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<text x="437" y="52" text-anchor="middle">mean</text><text x="437" y="71" text-anchor="middle" fill="var(--mute)" font-size="13">64 numbers</text>
<rect x="538" y="32" width="150" height="48" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="613" y="52" text-anchor="middle">user tower input</text><text x="613" y="71" text-anchor="middle" fill="var(--mute)" font-size="13">plus user features</text>
<text x="10" y="122" font-weight="700">Ranking: feature hydration</text>
<rect x="10" y="134" width="150" height="48" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="85" y="154" text-anchor="middle">last ~10 videos</text><text x="85" y="173" text-anchor="middle" fill="var(--mute)" font-size="13">the user's history</text>
<rect x="186" y="134" width="150" height="48" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="261" y="154" text-anchor="middle">their embeddings</text><text x="261" y="173" text-anchor="middle" fill="var(--mute)" font-size="13">64 numbers per video</text>
<rect x="362" y="134" width="150" height="48" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<text x="437" y="154" text-anchor="middle">mean</text><text x="437" y="173" text-anchor="middle" fill="var(--mute)" font-size="13">ships today</text>
<rect x="538" y="134" width="150" height="48" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="613" y="154" text-anchor="middle">ranker input</text><text x="613" y="173" text-anchor="middle" fill="var(--mute)" font-size="13">plus other features</text>
<rect x="362" y="208" width="150" height="44" rx="8" fill="none" stroke="var(--c1)" stroke-dasharray="5 4"/>
<text x="437" y="226" text-anchor="middle">Transformer</text><text x="437" y="244" text-anchor="middle" fill="var(--mute)" font-size="13">locked, not shipped</text>
<text x="350" y="235" text-anchor="end" fill="var(--mute)" font-size="13">would replace the mean:</text>
</g>
<path d="M437 184 V206" stroke="var(--c1)" stroke-width="2" stroke-dasharray="4 3" fill="none"/>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-10-1-1)"><path d="M162 56 H182"/><path d="M338 56 H358"/><path d="M514 56 H534"/><path d="M162 158 H182"/><path d="M338 158 H358"/><path d="M514 158 H534"/></g>
</svg>
<figcaption>Today the history is averaged in both places (magenta). The Transformer of this module would replace the average in the ranking path (dashed). It has not shipped.</figcaption>
</figure>

**The rule.** A variable-length history must become a fixed-size input. Production averages it in retrieval and in ranking, because the average is cheap and comes within 1-2% of attention pooling. A richer encoder replaces the average only after an A/B test.

**What goes wrong.** Each choice has its own failure.

- **Joining the lists without a window.** The size changes with the history, so a fixed layer cannot read it. A user with 500 videos gives 32,000 numbers. A fixed window with padding gives every user the same size.
- **Mean pooling.** A user whose taste just changed looks like a mix of the old and the new taste. Three comedies and then a romance give the same input as a romance and then three comedies.
- **Shipping the Transformer without the A/B test.** It adds an encoder to every ranking request, for a gain that nobody has measured.

> KEY: Production mean-pools the watch history in two places: the last ~5 videos in the retrieval user tower, and the last ~10 in ranking. Mean pooling is about 10 times simpler than attention pooling and comes within 1-2% of it. The Transformer is a locked design that ships only after an A/B test.

**Same pattern elsewhere.** Any system that logs actions in order meets this problem. A store logs clicked items and purchases. One shopper has 2 purchases, and another has 2,000. The click model still needs a fixed-size input, and an average is the cheapest one. The generic principle: a variable-length list must become a fixed-size input, and averaging does this at the cost of the order.

#### Check yourself

1. User C has watched 500 videos, and each embedding has 64 numbers. Walk through what joining and averaging each produce for C. Why does only one of them fit a layer built for 64 inputs?
2. A music app describes a listener by recent songs, each a list of 32 numbers. The team proposes joining the last 20 songs end to end. How many numbers is that, what happens for a listener with 7 songs, and what would averaging keep and lose?
3. A teammate reads "mean pooling comes within 1-2% of attention" as "the Transformer can add at most 2%". What is wrong with this reading?

<details><summary>Answers</summary>

1. Joining places the 500 lists one after another, so it gives 500 x 64 = 32,000 numbers. A layer built for 64 inputs has 64 weights per output, so it cannot read them. Averaging adds the 500 lists position by position and divides by 500. The result has 64 numbers, so it fits. It no longer records which video came last.
2. Joining 20 songs gives 20 x 32 = 640 numbers. A listener with 7 songs gives only 7 x 32 = 224 numbers, so the window needs padding: 13 empty slots fill it to 640. Then every listener gives 640 numbers, in order. Averaging gives 32 numbers for every listener. It keeps the overall mix of tastes and loses the order of the songs.
3. The 1-2% compares mean pooling with attention pooling, which is a different encoder. Attention pooling weights the videos, and it does not model patterns between them. The Transformer does, and no number exists for its gain. Only an A/B test against mean pooling can measure it.

</details>

*Source: core 8.1 (Overview; Deployment status); core 3.2; qa Q54, Q82.*

### 10.1.2 Pooling, attention pooling and transformer compared

**The question.** Three encoders can turn a history into one list of 64 numbers. What does each one capture, what does it miss, and when is the Transformer worth its cost?

The three differ in what their output can represent. Mean pooling represents the average content of the videos. Attention pooling also represents which videos matter most. A Transformer also represents how each video relates to the others. The example makes the difference visible.

> EXAMPLE: Two histories of four videos, oldest first. The table shows 3 of the 64 numbers per video. In this illustration, number 1 is high for comedy, number 2 for romance and number 3 for sports.
>
> | Position | History A | Its numbers | History B | Its numbers |
> |---|---|---|---|---|
> | 1 | comedy | 1.0, 0.0, 0.0 | sports | 0.0, 0.0, 1.0 |
> | 2 | comedy | 0.8, 0.2, 0.0 | sports | 0.0, 0.1, 0.9 |
> | 3 | comedy | 0.9, 0.1, 0.0 | sports | 0.1, 0.0, 0.9 |
> | 4, newest | romance | 0.1, 0.9, 0.0 | romance | 0.1, 0.9, 0.0 |

Both histories end with the same romance video. A useful encoder should be able to tell "romance after comedy" from "romance after sports".

**1. Mean or max pooling.** The pooling step works position by position, with no learned weights.

- Mean pooling gives each of the 4 videos the weight 1/4. History A gives (0.70, 0.30, 0.00), and history B gives (0.05, 0.25, 0.70).
- Max pooling keeps the largest value at each position. On the five videos of 4.3.2 it gives (0.9, 0.9, 0.3), where the mean gave (0.60, 0.26, 0.14).
- Both are simple and fast, and neither needs training. Both give the same output for any order of the same videos, and both treat all videos equally.

**2. Attention pooling.** A small learned network, the attention network, gives each video a weight. The output is the weighted sum `w1 x e1 + w2 x e2 + w3 x e3 + w4 x e4`, where e1 to e4 are the four lists.

- Suppose the attention network gives the weights 0.1, 0.1, 0.2 and 0.6 (illustration). History A then gives (0.42, 0.58, 0.00). The romance video now counts most.
- The romance video adds 0.6 x (0.1, 0.9, 0.0) = (0.06, 0.54, 0.00) to the output. With the same weights, it adds the same amount in history B.
- In a trained model the weights can differ between histories. But each video still enters the output as its own list, scaled by one weight. So the output cannot show that romance after comedy differs from romance after sports.

**3. Transformer encoder.** Its main step is self-attention. Self-attention gives every video a new list of 64 numbers. The new list is a weighted mix of all the videos' lists, its own included. The layer computes these mixing weights from the input itself, separately for each video, using its own learned weights (See 10.1.3).

- Suppose romance mixes the four videos with the weights 0.2, 0.2, 0.2 and 0.4 (illustration).
- After three comedies, romance's new list is (0.58, 0.42, 0.00). After three sports videos, it is (0.06, 0.38, 0.56).
- The same romance video now has a different list in each history, because its list depends on the other videos.
- A small feed-forward network then processes each new list, and the encoder repeats both steps in 3 layers. So a pattern such as "after comedy, the user watched romance" can be learned.

The figure lets you compare the three encoders on both histories.

<figure class="viz" id="viz-10-1-2-mix">
<div class="ctl"><button type="button" data-m="mean">Mean pooling</button><button type="button" data-m="att">Attention pooling</button><button type="button" data-m="self">Self-attention</button><button type="button" data-h="A">History A: comedy</button><button type="button" data-h="B">History B: sports</button></div>
<svg viewBox="0 0 700 290" role="img" aria-label="Four videos of a watch history with three of their 64 numbers, the weights the chosen encoder uses, and its output"></svg>
<figcaption>Three of each video's 64 numbers, as an illustration: number 1 is high for comedy, number 2 for romance, number 3 for sports. The weights are illustrations too. Switch the history and compare what happens to the romance video under each encoder.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-10-1-2-mix'),svg=f.querySelector('svg');
const H={A:{name:'History A',rows:[['comedy 1',[1.0,0.0,0.0]],['comedy 2',[0.8,0.2,0.0]],['comedy 3',[0.9,0.1,0.0]],['romance (newest)',[0.1,0.9,0.0]]]},
B:{name:'History B',rows:[['sports 1',[0.0,0.0,1.0]],['sports 2',[0.0,0.1,0.9]],['sports 3',[0.1,0.0,0.9]],['romance (newest)',[0.1,0.9,0.0]]]}};
const M={mean:{name:'mean pooling',w:[0.25,0.25,0.25,0.25],head:'weight',out:'output'},
att:{name:'attention pooling',w:[0.1,0.1,0.2,0.6],head:'weight',out:'output'},
self:{name:'self-attention',w:[0.2,0.2,0.2,0.4],head:'weight in mix',out:'romance, new list'}};
let m='mean',h='A';
const X=[270,410,550],W=90,f2=v=>v.toFixed(2);
const mix=(k,w)=>[0,1,2].map(j=>H[k].rows.reduce((a,r,i)=>a+w[i]*r[1][j],0));
const tri=v=>'('+v.map(f2).join(', ')+')';
const bar=(x,y,v,c,o,b)=>{const w=Math.max(2,v*W);return `<rect x="${x}" y="${y}" width="${w}" height="18" rx="3" fill="${c}" fill-opacity="${o}"/><text x="${x+w+6}" y="${y+14}" fill="var(--ink)" font-size="13"${b?' font-weight="700"':''}>${b?f2(v):v.toFixed(1)}</text>`};
const draw=()=>{const s=H[h],e=M[m],out=mix(h,e.w);
const own=s.rows[3][1].map(v=>v*e.w[3]);
const notes={mean:['Mean pooling: every video gets the weight 1/4, and any order gives the same output.','Output for history A: '+tri(mix('A',e.w))+'. For history B: '+tri(mix('B',e.w))+'.','Romance counts as 1/4 of its own list in both histories.'],
att:['Attention pooling: one learned weight per video. Here romance gets 0.6.','Romance adds 0.6 x its list = '+tri(own)+', after comedy and after sports alike.','Each video enters as its own list times one weight, so no video changes another.'],
self:['Self-attention: romance gets a new list, mixed from all four videos.','Romance\'s new list: '+tri(mix('A',e.w))+' after comedy, '+tri(mix('B',e.w))+' after sports.','The other three videos get new lists the same way. The figure shows romance\'s.']}[m];
let g=`<text x="10" y="20" fill="var(--ink)" font-size="15" font-weight="700">${s.name}, oldest first: ${e.name}</text>
<text x="10" y="46" fill="var(--mute)" font-size="13">video</text><text x="160" y="46" fill="var(--mute)" font-size="13">${e.head}</text>`+X.map((x,j)=>`<text x="${x}" y="46" fill="var(--mute)" font-size="13">number ${j+1}</text>`).join('');
s.rows.forEach((r,i)=>{const y=58+i*30;g+=`<text x="10" y="${y+14}" fill="var(--ink)" font-size="14">${r[0]}</text><text x="160" y="${y+14}" fill="var(--ink)" font-size="14">${f2(e.w[i])}</text>`+r[1].map((v,j)=>bar(X[j],y,v,'var(--c1)',0.5,false)).join('')});
g+=`<line x1="10" y1="180" x2="690" y2="180" stroke="var(--line)"/><text x="10" y="204" fill="var(--ink)" font-size="14" font-weight="700">${e.out}</text>`+out.map((v,j)=>bar(X[j],190,v,'var(--c2)',0.8,true)).join('');
g+=notes.map((t,i)=>`<text x="10" y="${236+i*22}" fill="${i===1?'var(--c2)':'var(--ink)'}" font-size="13">${t}</text>`).join('');
svg.innerHTML=g;
f.querySelectorAll('button[data-m]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===m)));
f.querySelectorAll('button[data-h]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.h===h)))};
f.querySelectorAll('button[data-m]').forEach(b=>b.addEventListener('click',()=>{m=b.dataset.m;draw()}));
f.querySelectorAll('button[data-h]').forEach(b=>b.addEventListener('click',()=>{h=b.dataset.h;draw()}));draw()})();
</script>
</figure>

The table sums up the three encoders.

| Encoder | Learned weights | Which videos matter | Patterns between videos | Cost |
|---|---|---|---|---|
| Mean or max pooling | none | not represented: all videos count alike | no | lowest: no training, O(n) |
| Attention pooling | a small attention network | yes, through one weight per video | no | an extra network to train and run |
| Transformer encoder | 3 layers, pretrained | yes | yes: each video's list mixes in the others | highest: pretraining, tuning, and about 5ms per request (See 10.1.6) |

The Transformer also receives each video's position, through position embeddings (See 10.1.3).

**When the Transformer is worth it.** Three conditions must hold.

1. **Interaction patterns matter.** The sequence predicts the next video, beyond what the individual videos predict.
2. **Recency matters.** Recent videos are more important than old ones.
3. **There is enough data.** Training the encoder needs 10M+ examples.

In this system, the conditions make the Transformer a candidate, not the shipped choice. Recent history predicts the next video, and recent videos matter more than old ones. But mean pooling comes within 1-2% of attention pooling, and it is what ships. So the Transformer is adopted only if an A/B test shows a gain worth its cost.

**The rule.** Pooling captures the content of a history. Attention pooling adds which videos matter. Self-attention adds how the videos relate to each other. Adopt the Transformer only when all three conditions hold, and confirm its gain with an A/B test.

**What goes wrong.**

- **Pooling where order matters.** Three comedies and then a romance give the same mean as a romance and then three comedies. The ranker cannot tell which taste is current.
- **Attention pooling where patterns matter.** Romance adds (0.06, 0.54, 0.00) after comedy and after sports alike. A pattern that depends on the earlier videos cannot appear in the output.
- **A Transformer without the conditions.** The encoder adds pretraining and serving cost. It is not worth its cost when the sequence predicts no more than the single videos do, or when there are fewer than 10M examples to train it.

> FIXED: Earlier versions said this system meets all three conditions ("yes to all three"), because the last 5 videos predict the next one well. That read as a decision to ship the Transformer. The corrected version: the conditions make it a candidate, mean pooling ships, and an A/B test decides.

**Same pattern elsewhere.** A store's click model faces the same choice for a shopper's recent items. Mean pooling describes what the shopper browsed. Attention pooling also picks out the items that matter most. Self-attention can also learn that a camping stove means something different after a tent than after a laptop. The generic principle: each step up adds one kind of information about the sequence, and each costs more training and serving work.

#### Check yourself

1. Use history A. Attention pooling uses the weights 0.1, 0.1, 0.2 and 0.6, and romance's self-attention weights are 0.2, 0.2, 0.2 and 0.4. Walk through what each of the three encoders produces. Which one gives the romance video a list that depends on the comedies?
2. A store sees two sessions: "tent, sleeping bag, camping stove" and "laptop, laptop bag, camping stove". Which encoder can represent the stove differently in the two sessions, and why can attention pooling not?
3. A team has 2 million training examples and good evidence that order matters. Which condition fails, and what should ship until it holds?

<details><summary>Answers</summary>

1. Mean pooling weights each video 1/4 and gives (0.70, 0.30, 0.00). Attention pooling gives 0.1 x (1.0, 0.0, 0.0) + 0.1 x (0.8, 0.2, 0.0) + 0.2 x (0.9, 0.1, 0.0) + 0.6 x (0.1, 0.9, 0.0) = (0.42, 0.58, 0.00). Romance's part of that is (0.06, 0.54, 0.00), the same as after sports. Self-attention gives romance the new list 0.2 x (1.0, 0.0, 0.0) + 0.2 x (0.8, 0.2, 0.0) + 0.2 x (0.9, 0.1, 0.0) + 0.4 x (0.1, 0.9, 0.0) = (0.58, 0.42, 0.00). After sports, the same weights give (0.06, 0.38, 0.56). Only self-attention makes romance's list depend on the comedies.
2. A Transformer encoder. Self-attention mixes the tent and the sleeping bag into the stove's list in one session, and the laptop items in the other. So the stove gets two different lists. Attention pooling adds the stove's own list times one weight. That list is the same in both sessions, so only its weight can differ.
3. Condition 3 fails, because it asks for 10M+ examples. Mean pooling should keep shipping. Even with enough data, the Transformer replaces it only after an A/B test shows a gain worth its cost.

</details>

*Source: core 8.1 (Why Transformer for Sequences?; When Transformer Wins; Deployment status); qa Q82, Q158.*

### 10.1.3 The locked transformer design

**The question.** What exactly is the locked design: its sizes, its layers, and the shape of the data after each step?

> EXAMPLE: A batch of two users. One has watched 3 videos, and the other has watched 7. Each video's embedding is a list of 64 numbers. In the shapes below, B is the number of users in the batch, here 2.

**The settings.** Five settings are locked.

| Setting | Value | Why |
|---|---|---|
| Layers | 3 | locked in the design |
| Attention heads | 4, of 16 numbers each | the head count must divide the hidden size: 64 / 4 = 16 |
| Hidden size | 64 | matches the 64-number item embeddings (See 4.3.1) |
| Maximum length | 50 videos | shorter histories are padded to 50, and longer ones keep the last 50 |
| Position information | one learned list of 64 numbers per position | the input must show which video is oldest and which is newest |

**The steps.** The encoder runs seven steps.

1. **Look up and pad.** The encoder's input table returns 64 numbers for each video (10.1.5 explains which table). The 3-video user fills slots 0 to 2, oldest first. Slots 3 to 49 hold padding, called PAD. The PAD slots come after the real ones, which is called right-padding. A mask marks each slot: 1 for a real video, 0 for PAD. The 7-video user fills slots 0 to 6, and 43 slots hold PAD.
2. **Add positions.** A position table holds one learned list of 64 numbers for each of the 50 slots, 3,200 numbers in all. The encoder adds slot k's list to the video in slot k. So the same video gives a different sum in slot 0 than in slot 2, and the order becomes part of the input.
3. **Self-attention.** Each real slot gets a new list, mixed from the real slots' lists, as in 10.1.2. The layer turns match scores into mixing weights with a softmax (See 2.1.2). It computes the scores from the input with learned weights. The mask removes the PAD slots before the softmax, so PAD gets no weight. The work is split into 4 heads. Each head computes its own mixing weights over 16 numbers, and the 4 results are joined back into 64.
4. **Add, then normalize.** The layer adds the step's input back to its output. This is a residual connection, the same idea as the `+ x_l` of a DCNv2 cross layer (See 5.3.3). Then LayerNorm rescales each slot's 64 numbers by their own mean and spread (See 2.1.3). Adding first and normalizing after is called post-norm.
5. **Feed-forward.** A small MLP processes each slot's list on its own. Then the layer adds the input back and applies LayerNorm again.
6. **Repeat.** Layers 2 and 3 repeat steps 3 to 5, each with its own weights. The shape stays B x 50 x 64.
7. **Gather.** The encoder reads the list at slot lengths - 1, the newest real video. That is slot 2 for the 3-video user and slot 6 for the 7-video user. This list of 64 numbers is the watch-history encoding.

The same steps as pseudocode:

```
x = video_embeddings + position_embeddings     # B x 50 x 64
for each of the 3 layers:
    x = norm1(x + self_attention(x, mask))     # steps 3 and 4
    x = norm2(x + feedforward(x))              # step 5
output = x[arange(B), lengths - 1]             # step 7: B x 64
```

| Step | Performed by | Input | Output |
|---|---|---|---|
| 1. Look up and pad | the input table and the padding step | up to 50 videos per user | B x 50 x 64 numbers, and a B x 50 mask |
| 2. Add positions | the position table, 50 x 64 = 3,200 learned numbers | B x 50 x 64 | B x 50 x 64 |
| 3 to 5. Layer 1 | self-attention, feed-forward, 2 residual adds, 2 LayerNorms | B x 50 x 64 | B x 50 x 64 |
| 6. Layers 2 and 3 | the same sub-blocks, with their own weights | B x 50 x 64 | B x 50 x 64 |
| 7. Gather | the index lengths - 1 | B x 50 x 64 | B x 64 |

For the batch of two users, step 1 gives 2 x 50 x 64 = 6,400 numbers, and step 7 gives 2 x 64 = 128.

<figure class="viz" id="viz-10-1-3-arch">
<svg viewBox="0 0 700 386" role="img" aria-label="The locked encoder design from top to bottom, with the shape of the data after each step">
<defs><marker id="arr-10-1-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g font-size="14" fill="var(--ink)">
<rect x="10" y="10" width="440" height="48" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="24" y="30">1. Look up the videos and pad to 50 slots</text><text x="24" y="49" fill="var(--mute)" font-size="13">input table; mask: 1 = real video, 0 = PAD</text>
<text x="470" y="30">B x 50 x 64 numbers</text><text x="470" y="49" fill="var(--mute)" font-size="13">mask: B x 50</text>
<rect x="10" y="76" width="440" height="48" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="24" y="96">2. Add the position embeddings</text><text x="24" y="115" fill="var(--mute)" font-size="13">one learned list per slot: 50 x 64 = 3,200 numbers</text>
<text x="470" y="96">B x 50 x 64</text>
<rect x="10" y="142" width="440" height="168" rx="10" fill="none" stroke="var(--c2)" stroke-dasharray="6 4"/>
<text x="24" y="162" font-weight="700">3. One layer, repeated 3 times</text>
<rect x="24" y="172" width="412" height="58" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<text x="36" y="194">self-attention: 4 heads of 16, PAD masked</text><text x="36" y="216" fill="var(--mute)" font-size="13">then x = LayerNorm(x + self_attention(x))</text>
<rect x="24" y="240" width="412" height="58" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<text x="36" y="262">feed-forward MLP, on each slot separately</text><text x="36" y="284" fill="var(--mute)" font-size="13">then x = LayerNorm(x + feedforward(x))</text>
<text x="470" y="222">B x 50 x 64 in</text><text x="470" y="244">B x 50 x 64 out</text><text x="470" y="268" fill="var(--mute)" font-size="13">the shape does not change</text>
<rect x="10" y="328" width="440" height="48" rx="8" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<text x="24" y="348">4. Gather slot lengths - 1, the newest real video</text><text x="24" y="367" fill="var(--mute)" font-size="13">x[arange(B), lengths - 1], never index -1</text>
<text x="470" y="348">B x 64 numbers</text><text x="470" y="367" fill="var(--mute)" font-size="13">joined into the ranker input</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-10-1-3)"><path d="M230 58 V72"/><path d="M230 124 V138"/><path d="M230 310 V324"/></g>
</svg>
<figcaption>The locked design, top to bottom, with the shape after each step for a batch of B users. Every layer keeps the shape B x 50 x 64. Only the gather reduces it, to 64 numbers per user.</figcaption>
</figure>

**Why the mask, with numbers.** Suppose self-attention gives the 3-video user's real slots the match scores 1.0, 0.5 and 2.0. Suppose each of the 47 PAD slots scores 0 (illustration). The softmax divides each exp(score) by the sum of all of them.

- **Without the mask.** The real exps are 2.72, 1.65 and 7.39. The 47 PAD slots add 47 x exp(0) = 47. The total is 58.76. So the three videos get 4.6%, 2.8% and 12.6% of the mix, and PAD gets 80.0%.
- **With the mask.** The softmax runs over the 3 real slots only. The total is 11.76, so the weights are 23.1%, 14.0% and 62.9%. They sum to 100%.

Without the mask, 80% of each new list would come from padding. Padding carries no information, so the encoder would learn false patterns from it. The shorter the history, the larger the PAD share. The figure shows this with equal scores, where PAD takes (50 - L) / 50 of the weight for a user with L videos.

<figure class="viz" id="viz-10-1-3-mask">
<div class="ctl"><label for="s1013">Real videos L</label><input type="range" id="s1013" min="1" max="50" step="1" value="3"><output id="o1013"></output></div>
<svg viewBox="0 0 700 250" role="img" aria-label="Fifty slots of a right-padded history, the slot the gather reads, the slot index -1 reads, and the share of attention that padding would take without a mask"></svg>
<figcaption>Drag the slider to change the history length. The magenta line marks the slot the gather reads. The orange line marks index -1, which is a PAD slot for every user with fewer than 50 videos. The shares assume equal scores, as an illustration.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-10-1-3-mask'),svg=f.querySelector('svg'),r=f.querySelector('#s1013'),o=f.querySelector('#o1013');
const X=k=>10+13*k,pct=v=>Math.round(v*100)+'%';
const draw=()=>{const L=+r.value;o.textContent=L;
let g=`<text x="10" y="18" fill="var(--ink)" font-size="15" font-weight="700">${L} real ${L===1?'video':'videos'}, right-padded to 50 slots</text>
<text x="10" y="38" fill="var(--mute)" font-size="13">slot 0, oldest</text><text x="659" y="38" text-anchor="end" fill="var(--mute)" font-size="13">slot 49</text>`;
for(let k=0;k<50;k++){const real=k<L,last=k===L-1,neg=k===49&&L<50;
g+=`<rect x="${X(k)}" y="46" width="12" height="24" rx="2" fill="${real?'var(--c1)':'var(--soft)'}" fill-opacity="${real?0.55:1}" stroke="${last?'var(--c2)':neg?'var(--c3)':'var(--line)'}" stroke-width="${last||neg?2:1}"/>`}
const gx=X(L-1)+6,ix=X(49)+6,left=gx<400;
g+=`<line x1="${gx}" y1="72" x2="${gx}" y2="100" stroke="var(--c2)" stroke-width="2"/>
<text x="${left?gx+8:gx-8}" y="104" text-anchor="${left?'start':'end'}" fill="var(--c2)" font-size="13">gather (lengths - 1): slot ${L-1}</text>
<line x1="${ix}" y1="72" x2="${ix}" y2="122" stroke="var(--c3)" stroke-width="2" stroke-dasharray="${L===50?'4 3':'none'}"/>
<text x="${ix-8}" y="136" text-anchor="end" fill="var(--c3)" font-size="13">index -1: slot 49, ${L<50?'a PAD slot':'the newest video, because L = 50'}</text>
<text x="10" y="166" fill="var(--ink)" font-size="14">Mask: ${L===1?'1 for slot 0':'1 for slots 0 to '+(L-1)}${L<50?', 0 for '+(L===49?'slot 49':'slots '+L+' to 49'):', no PAD'}.</text>
<rect x="10" y="180" width="${640*L/50}" height="20" fill="var(--c1)" fill-opacity="0.55"/>`;
if(L<50)g+=`<rect x="${10+640*L/50}" y="180" width="${640*(50-L)/50}" height="20" fill="var(--c3)" fill-opacity="0.45"/>`;
g+=`<text x="10" y="224" fill="var(--ink)" font-size="14">Without the mask, equal scores: real videos ${pct(L/50)}, PAD ${pct((50-L)/50)} of each mix.</text>
<text x="10" y="246" fill="var(--ink)" font-size="14">With the mask: PAD 0%, real videos 100%.</text>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

> PITFALL: Reading the output at index -1, `x[:, -1, :]`, looks natural, because the newest video comes last. Under right-padding, slot 49 is PAD for every user with fewer than 50 videos. So the encoding would come from a PAD slot, and nothing errors. Gather `x[torch.arange(B), lengths - 1]` instead. For lengths 3, 7 and 50, it reads slots 2, 6 and 49.

**Position embeddings in more detail.** The position table starts as random normal numbers, in a 50 x 64 table. Pretraining updates it like any other weight. So the encoder can learn, for example, that the newest position predicts the next video best. One detail stays open: how to scale the position lists to match the scale of the video embeddings.

**Why LayerNorm.** The ranker, DCNv2, uses BatchNorm, which normalizes each feature across the batch (See 5.3.8). The encoder uses LayerNorm instead. LayerNorm works on each slot's own numbers, so it behaves the same for any batch size and any sequence length, and training and serving compute it the same way (See 2.1.3). Transformers such as GPT and BERT use it.

> NOTE: Locked: the architecture, the five settings above and the training strategy (See 10.1.4). Open until implementation: the details of the position embeddings, such as their scale; the padding logic; the pretraining loss; and the pretraining loop.

**The rule.** The encoder pads every history to 50 slots and masks the PAD slots before the softmax. It adds learned position lists and runs 3 post-norm layers of self-attention and feed-forward. It reads the output at slot lengths - 1.

**What goes wrong.**

- **No mask.** With equal scores, PAD takes (50 - L) / 50 of the weight: 94% for a 3-video user. The new lists are then mostly padding.
- **Index -1.** Every user with fewer than 50 videos gets an encoding read from a PAD slot. Users with 50 or more videos fill every slot, so a test on heavy users alone shows no problem.
- **A head count that does not divide 64.** With 3 heads, each head would need 64 / 3 = 21.3 numbers, which is not a whole number.
- **No position lists.** The encoder cannot tell the oldest video from the newest.

> FIXED: Earlier versions of the pseudocode had no residual connections and no mask: `x = self_attention(x)`, then `x = feedforward(x)`, then `x = layer_norm(x)`. Without the residual adds, each sub-block replaces its input instead of adding to it. The corrected design has two residual sub-blocks per layer, post-norm, with the mask passed to self-attention.

**Anchors to known architectures.**

- **The two-tower user tower (See 4.3.2).** Both turn a history into 64 numbers. The user tower averages ID embeddings. The encoder mixes item embeddings with self-attention and keeps the order.
- **DCNv2 (See 5.3.3).** Both stack layers with a residual add. A cross layer multiplies features, which raises the interaction order by one per layer (See 5.3.4). A self-attention layer mixes the lists of different positions.

**Same pattern elsewhere.** BERT, a text encoder covered in 10.2, is a Transformer (See 2.1.3). It reads the words of a title the way this encoder reads videos. Wukong's attentive projection uses the main idea of attention: weights computed from the current example (See 10.3.5). The generic principle: attention computes its mixing weights from the input, and a mask keeps padding out of the mix.

#### Check yourself

1. Follow the 7-video user through the encoder. Give the shape after each step for a batch of B users, the mask, and the slot the gather reads.
2. A search engine encodes each user's last queries with the same design, right-padded to 50. An engineer reads the output at index -1. A test on the most active users, who all have 50 or more queries, passes. Which users get a wrong encoding, and why did the test pass?
3. A user has 1 real video, and the mask is missing. With equal scores, what share of each new list comes from PAD? With the mask, what does self-attention produce for the one real slot?

<details><summary>Answers</summary>

1. The input table returns 7 lists of 64 numbers, and padding adds 43 PAD slots: B x 50 x 64. The mask has seven 1s and 43 0s. The position table adds one list per slot, so the shape stays B x 50 x 64. Each of the 3 layers mixes the 7 real slots, adds and normalizes, then runs the feed-forward MLP, adds and normalizes. The shape is still B x 50 x 64. The gather reads slot 7 - 1 = 6 and returns B x 64.
2. Every user with fewer than 50 queries gets an encoding read from slot 49, which is PAD for them. The most active users fill all 50 slots, so their slot 49 holds the newest query. For them, index -1 and lengths - 1 read the same slot, so the test could not show the bug.
3. PAD takes 49 / 50 = 98% of the weight. With the mask, the softmax runs over one slot, so that slot gets the weight 1. Its new list is a mix of only its own list.

</details>

*Source: core 8.1 (Architecture: Locked Design; Positional Encoding; Padding & Masking); core 1.2 (Layer Normalization); core 4.5; qa Q158; review R01 #14, R02 #3.*

### 10.1.4 Training: pretrain, then freeze

**The question.** How is the encoder trained before the ranker uses it, and why are its weights frozen afterwards?

The encoder is trained in two phases. First it is pretrained. Pretraining trains a model on a separate task before it is used for its main job. Here the task is to predict the next video. Then its weights are frozen, and only the ranker trains.

> EXAMPLE: One user's last 20 videos, e1 to e20, oldest first. Each e is that video's 64-number embedding.

| Phase | What trains | What is frozen | Data | Loss |
|---|---|---|---|---|
| 1. Pretraining | the encoder | nothing | user watch sequences from production logs, millions of examples | next-video prediction: MSE, or a contrastive loss (open) |
| 2. Ranking | the ranker | the encoder | ranking requests | the ranker's own losses for CTR, watch time and engagement |

**Pretraining, step by step.**

1. The training loop samples one user's watch sequence, for example the last 20 videos.
2. For each position i from 10 to 20, the loop builds one example. The input is e1 to e(i-1), and the target is e_i. The first example reads 9 videos and predicts the 10th. The last reads 19 and predicts the 20th. So one sequence gives 11 examples.
3. The encoder reads each input, padded to 50 slots and masked as in 10.1.3. It outputs 64 numbers, its guess of the next video's embedding.
4. The loss compares the guess with the true e_i. With MSE, the loss is the average squared difference over the 64 numbers (See 2.1.1).
5. Backpropagation updates the encoder's weights, including the position table. The loop repeats until convergence.

The figure steps through the 11 examples of one sequence.

<figure class="viz" id="viz-10-1-4-loop">
<div class="ctl"><label for="s1014">Target position i</label><input type="range" id="s1014" min="10" max="20" step="1" value="10"><output id="o1014"></output></div>
<svg viewBox="0 0 700 186" role="img" aria-label="A 20-video watch sequence, with the input videos and the target video of the chosen pretraining example"></svg>
<figcaption>Slide i from 10 to 20. Each position gives one training example: the videos before it are the input (blue), and the video at i is the target (magenta).</figcaption>
<script>
(()=>{const f=document.getElementById('viz-10-1-4-loop'),svg=f.querySelector('svg'),r=f.querySelector('#s1014'),o=f.querySelector('#o1014');
const draw=()=>{const i=+r.value;o.textContent=i;
let g=`<text x="10" y="20" fill="var(--ink)" font-size="15" font-weight="700">Example ${i-9} of 11 from one 20-video sequence</text>`;
for(let k=1;k<=20;k++){const x=10+33*(k-1),inp=k<i,tg=k===i;
g+=`<rect x="${x}" y="34" width="30" height="30" rx="4" fill="${tg?'var(--c2)':inp?'var(--c1)':'var(--soft)'}" fill-opacity="${tg?0.6:inp?0.45:1}" stroke="${tg?'var(--c2)':'var(--line)'}"/><text x="${x+15}" y="54" text-anchor="middle" fill="var(--ink)" font-size="13">e${k}</text>`}
const rest=i===20?'none':i===19?'e20':'e'+(i+1)+' to e20';
g+=`<text x="10" y="92" fill="var(--ink)" font-size="14">Input (blue): e1 to e${i-1}, ${i-1} videos, padded to 50 slots and masked.</text>
<text x="10" y="116" fill="var(--ink)" font-size="14">Target (magenta): e${i}. The loss compares the encoder's 64-number output with e${i}.</text>
<text x="10" y="140" fill="var(--mute)" font-size="14">Not used in this example: ${rest}.</text>
<text x="10" y="172" fill="var(--ink)" font-size="14">One sequence gives 11 examples, with inputs of 9 to 19 videos: 154 input videos in all.</text>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

A small MSE case, with 3 of the 64 numbers: the guess is (0.5, 0.2, 0.1), and the true next video is (0.6, 0.0, 0.1). The differences are 0.1, 0.2 and 0.0. Their squares are 0.01, 0.04 and 0. The mean is 0.05 / 3 = 0.0167.

The pretraining task has a simple intuition. A user who watched action, action, comedy is likely to watch action next. The encoder learns such patterns from millions of examples.

**Convergence.** Pretraining runs about 100K iterations, which takes about 1-2 hours on a GPU. MSE drops from about 0.5 to about 0.1, five times lower.

> NOTE: Only the first example of each sequence reads exactly 9 videos. The later examples read longer inputs, up to 19 videos.

**Two loss options.** The choice is open until implementation.

| Option | Gain | Cost |
|---|---|---|
| A: MSE | simple and fast | assumes the embeddings are normally distributed, which may not hold |
| B: contrastive | more robust, and the standard loss for embeddings | needs negative examples |

```
MSE:          L = (1/64) sum_k (g_k - t_k)^2                            # g = guess, t = true next video
contrastive:  L = -log( exp(sim(g, t)/T) / sum_j exp(sim(g, v_j)/T) )   # v_j = each video in the batch
```

Option B has the form of InfoNCE, the loss that trains retrieval. It uses in-batch negatives and a temperature T (See 2.2.2, 2.2.3 and 2.2.6).

**Then freeze.** After pretraining, the encoder's weights are frozen. Each ranking request then runs five steps.

1. The request's user has, for example, 7 recent videos.
2. The encoder's input table returns their 7 embeddings.
3. The frozen encoder turns them into the 64-number watch-history encoding.
4. The feature pipeline joins the encoding with the other features.
5. The ranker scores the candidates. Ranker training updates only the ranker's weights.

**Why freeze.** The two training strategies trade stability against fit to the ranking task.

| Strategy | Gains | Costs |
|---|---|---|
| Pretrain, then freeze (chosen) | faster ranker training, with fewer weights to update; stable gradients, with no conflicts from the ranking loss; a reusable encoder; simpler debugging, because the history encoding is separate from scoring | limited to what pretraining taught; cannot adapt to the ranking task |
| End-to-end training | the encoding is optimized for ranking; no gap between the pretraining task and the ranking task | slower; needs more data; risk of unstable gradients from the ranker's multi-task losses |

The design chose pretrain-and-freeze, for two stated reasons. First, the learning goal takes priority, and pretrain-and-freeze is conceptually cleaner. Second, it avoids the training complexity of end-to-end training, in particular gradient instability from the multi-task losses.

**The rule.** Pretrain the encoder on next-video prediction, freeze it, and train only the ranker on top. Accept that the frozen encoding cannot adapt to the ranking task.

**What goes wrong.**

- **The two tasks differ.** Predicting the next video is not the ranking task. The frozen encoding keeps only what next-video prediction needed, and ranker training cannot change it.
- **MSE's assumption fails.** MSE assumes normally distributed embeddings. Option B is the more robust choice when they are not.
- **End-to-end training instead.** Gradients from the ranker's three losses reach the encoder. Training becomes slower, needs more data and risks instability.
- **Frozen while the inputs change.** The encoder's inputs come from the item tower, which keeps retraining. 10.1.5 covers this.

> KEY: The encoder is pretrained to predict each video's embedding from the videos before it. One 20-video sequence gives 11 examples. Pretraining takes about 100K iterations and 1-2 hours on a GPU, and MSE drops from about 0.5 to 0.1. Then the encoder is frozen, and only the ranker's weights update.

**Same pattern elsewhere.** The text and image encoders of 10.2 follow the same plan. CLIP is pretrained on image-caption pairs and frozen. A small projection, trained with the item tower, maps its 512 numbers to 64 (See 3.3.5 and 10.2.5). The generic principle: pretrain a large component on plentiful data, freeze it, and train only the small task-specific part on top.

#### Check yourself

1. Walk through the pretraining loop for one 20-video sequence. How many examples does it give, how long are the shortest and the longest inputs, and what does the loss compare?
2. A store pretrains a Transformer to predict a shopper's next purchase from earlier purchases. It then freezes the encoder and feeds its output to a click model. Name one gain and one cost of freezing.
3. The team switches the pretraining loss from MSE to the contrastive option. What must each training batch now supply that MSE did not need?

<details><summary>Answers</summary>

1. Positions i = 10 to 20 give 11 examples. The shortest input is e1 to e9, 9 videos, with the target e10. The longest is e1 to e19, 19 videos, with the target e20. The loss compares the encoder's 64-number output with the true embedding of the next video, e_i.
2. A gain: the click model trains faster and its gradients stay stable, because the encoder's weights do not change. The encoder can also be reused by other models. A cost: the encoding stays limited to what next-purchase prediction taught, so it cannot adapt to the click task.
3. Negatives. The contrastive loss compares the guess with the true next video and with the other videos in the batch. So the batch must hold those videos. The loss also needs a temperature T.

</details>

*Source: core 8.1 (Training Strategy: Pretrain + Freeze; Pretraining Phase; Ranking Phase; Pretraining Loss); core 1.3; core 8.2.*

### 10.1.5 The frozen encoder and the retrained item tower

**The question.** The encoder is frozen, but its inputs are item embeddings, and the item tower retrains every 6-12 hours. What breaks, and how does the design prevent it?

The item tower is the half of the two-tower model that turns a video into 64 numbers. Section 4 calls it the video tower (See 4.3.1).

> EXAMPLE: A timeline of item-tower releases. Each release retrains the tower.
>
> | Time | Item tower | Encoder |
> |---|---|---|
> | Day 1, 00:00 | release R1 | pretrained on R1's embeddings, then frozen |
> | 6-12 hours later | release R2 | unchanged |
> | 6-12 hours after that | release R3 | unchanged |

**What breaks, step by step.**

1. Pretraining fits the encoder's weights to R1's embeddings. Suppose that in R1, number 1 is high for comedy videos (illustration).
2. The item tower retrains. Its weights change, so every item embedding moves to a new space (See 4.5.6). In R2, number 1 may be high for sports videos instead.
3. At serving, the encoder looks up the user's videos in the newest table, R2. A comedy video now arrives with different numbers.
4. The frozen encoder applies weights fitted to R1. Its output still has 64 numbers, so no check fails and nothing errors.
5. The watch-history encoding gets worse, with no alert. The ranker receives a wrong summary of the user.

> WEAK: These two are easy to confuse: a frozen encoder that reads content features, and a frozen encoder that reads item embeddings. CLIP's encoder reads a video's title and thumbnail. They never change after upload, so its stored output stays valid (See 3.3.5). This encoder reads item embeddings, the item tower's outputs. They change at every retrain. The test: does the encoder's input depend on weights that training updates? A yes means the frozen encoder goes out of date at every update.

**Two designs prevent it.** Both keep the encoder and its input table in the same space. The choice is open until implementation.

| | Option A: snapshot | Option B: couple |
|---|---|---|
| What the encoder reads | its own copy of the item-embedding table from pretraining time | the newest item-tower table |
| When it changes | the copy is refreshed only when the encoder is re-pretrained | the encoder is re-pretrained on every item-tower release and ships with it |
| Cost | videos newer than the snapshot have no row, so they need a fallback input, for example the mean snapshot embedding | one pretraining run of about 1-2 hours per release |

Option B's cost, in numbers: a release comes every 6-12 hours, so Option B needs 2 to 4 pretraining runs a day.

<figure class="viz" id="viz-10-1-5-versions">
<div class="ctl"><button type="button" data-s="day1">Pretraining day</button><button type="button" data-s="nofix">Two releases later, no fix</button><button type="button" data-s="a">Option A: snapshot</button><button type="button" data-s="b">Option B: couple</button></div>
<svg viewBox="0 0 700 262" role="img" aria-label="Three item-tower releases, the frozen encoder, and the table the encoder reads in the chosen situation"></svg>
<figcaption>Each button shows which item-embedding table the frozen encoder reads. The item tower releases every 6-12 hours. The arrow is green when the encoder reads the space it was trained on, and orange when it does not.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-10-1-5-versions'),svg=f.querySelector('svg');
const S={day1:{now:0,enc:0,reads:'r',ok:true,t:'Pretraining day: the encoder is trained on release R1 and reads R1.',c:'Spaces match. The encoder reads the space it was trained on.',d:'Each later release will move every item embedding to a new space.'},
nofix:{now:2,enc:0,reads:'r',ok:false,t:'Two releases later, no fix: the R1 encoder reads the R3 table.',c:'Spaces do not match. Nothing errors, and the encoding gets worse with no alert.',d:'The encoder\'s weights fit R1\'s numbers, and R2 and R3 each moved every embedding.'},
a:{now:2,enc:0,reads:'snap',ok:true,t:'Option A: the R1 encoder reads its own snapshot of the R1 table.',c:'Spaces match. A video uploaded after R1 has no row, so it needs a fallback input.',d:'The snapshot is refreshed only when the encoder is re-pretrained.'},
b:{now:2,enc:2,reads:'r',ok:true,t:'Option B: the encoder is re-pretrained on R3 and ships with it.',c:'Spaces match. Cost: about 1-2 hours of pretraining per release.',d:'At one release every 6-12 hours, that is 2 to 4 pretraining runs a day.'}};
const RX=k=>130+190*k,BW=160;
const draw=k=>{const s=S[k],col=s.ok?'var(--c4)':'var(--c3)',mk=s.ok?'arr-10-1-5g':'arr-10-1-5o';
let g=`<defs><marker id="arr-10-1-5g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c4)"/></marker><marker id="arr-10-1-5o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c3)"/></marker></defs>
<text x="10" y="20" fill="var(--ink)" font-size="15" font-weight="700">${s.t}</text>
<text x="10" y="72" fill="var(--mute)" font-size="14">item tower</text><text x="10" y="174" fill="var(--mute)" font-size="14">encoder</text>`;
for(let j=0;j<3;j++){const later=j>s.now,cur=j===s.now;
g+=`<g opacity="${later?0.35:1}"><rect x="${RX(j)}" y="44" width="${BW}" height="46" rx="8" fill="var(--soft)" stroke="${cur?'var(--ink)':'var(--line)'}" stroke-width="${cur?2:1}"/>
<text x="${RX(j)+BW/2}" y="64" text-anchor="middle" fill="var(--ink)" font-size="14">release R${j+1}</text><text x="${RX(j)+BW/2}" y="82" text-anchor="middle" fill="var(--mute)" font-size="13">${cur?'now':later?'later':'earlier'}</text></g>`}
const ex=RX(s.enc);
g+=`<rect x="${ex}" y="148" width="${BW}" height="46" rx="8" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<text x="${ex+BW/2}" y="168" text-anchor="middle" fill="var(--ink)" font-size="14">encoder, frozen</text><text x="${ex+BW/2}" y="186" text-anchor="middle" fill="var(--mute)" font-size="13">trained on R${s.enc+1}</text>`;
if(s.reads==='snap'){const sx=RX(1);
g+=`<rect x="${sx}" y="148" width="${BW}" height="46" rx="8" fill="var(--soft)" stroke="var(--c4)"/>
<text x="${sx+BW/2}" y="168" text-anchor="middle" fill="var(--ink)" font-size="14">R1 snapshot</text><text x="${sx+BW/2}" y="186" text-anchor="middle" fill="var(--mute)" font-size="13">the encoder's own table</text>
<path d="M${ex+BW+2} 171 H${sx-4}" stroke="${col}" stroke-width="2" fill="none" marker-end="url(#${mk})"/>`}
else{const tx=RX(s.now)+BW/2,cx=ex+BW/2;
g+=tx===cx?`<path d="M${cx} 146 V94" stroke="${col}" stroke-width="2" fill="none" marker-end="url(#${mk})"/>`:
`<path d="M${cx} 146 V120 H${tx} V94" stroke="${col}" stroke-width="2" fill="none" marker-end="url(#${mk})"/><text x="${(cx+tx)/2}" y="114" text-anchor="middle" fill="${col}" font-size="13">reads the R${s.now+1} table</text>`}
g+=`<text x="10" y="226" fill="${col}" font-size="14" font-weight="700">${s.c}</text><text x="10" y="250" fill="var(--ink)" font-size="14">${s.d}</text>`;
svg.innerHTML=g;
f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===k)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(b.dataset.s)));draw('day1')})();
</script>
</figure>

**The rule.** Two components that share a representation must be updated together (See 9.3.3). The encoder reads the item tower's space. So it must read the table it was trained on: its own snapshot (Option A), or the newest table after a fresh pretraining (Option B).

**What goes wrong.**

- **Neither option.** The encoder reads a newer space than the one it learned. Nothing errors, and the encoding gets worse with no alert.
- **Option A without a fallback.** A video uploaded after the snapshot has no row in the encoder's table, so the encoder has no input for it.
- **Option B shipped out of step.** The new encoder and the new table must go live together. Otherwise the mismatch returns until both are live.

> FIXED: Earlier versions said the encoder reads its inputs from a "frozen" TTNN item tower. The item tower is not frozen. It retrains every 6-12 hours, and each retrain moves every embedding. The constraint and the two options above were added to correct this.

> KEY: The encoder is frozen, and the item tower retrains every 6-12 hours. A frozen encoder that reads a newer tower's embeddings gets worse with no error and no alert. Option A keeps a snapshot table, with a fallback for new videos. Option B re-pretrains the encoder, about 1-2 hours, on every release. The choice is open.

**Same pattern elsewhere.** The ANN index follows the same rule. A query from the new space against an index built in the old space returns wrong neighbours, with no error. So every retrain rebuilds the index (See 4.5.6). The generic principle: when one model reads another model's embeddings, the two must be updated together.

#### Check yourself

1. The item tower ships release R2, and the frozen R1 encoder keeps serving. Walk through what happens to one comedy video in the user's history, step by step. Why is there no error and no alert?
2. CLIP's frozen encoder runs once at upload, and its stored output stays valid after that. This frozen encoder goes out of date within 6-12 hours. Use the test from the WEAK note to explain the difference.
3. Under Option A, a user just watched a video uploaded an hour after the snapshot. What does the encoder read for that video, and why?

<details><summary>Answers</summary>

1. In R1, the comedy video's numbers match what the encoder learned. R2 retrains the tower, so the video's embedding moves to a new space, with new numbers. The encoder looks the video up in the R2 table and applies weights fitted to R1. Its output still has 64 numbers, so every shape check passes. Nothing checks whether the new numbers still fit the weights the encoder learned on R1, so no error and no alert appear. The encoding simply gets worse.
2. The test asks whether the encoder's input depends on weights that training updates. CLIP reads the title and the thumbnail, which no training changes, so its output stays valid. This encoder reads item embeddings, which the item tower's weights produce. Each retrain changes those weights, so the inputs change, and the frozen weights no longer fit them.
3. The snapshot has no row for it, because the snapshot was copied before the video existed. The encoder reads the fallback input instead, for example the mean snapshot embedding. The video gets its own row only when the encoder is re-pretrained and the snapshot is refreshed.

</details>

*Source: core 8.1 (Constraint: the frozen encoder and the retrained item tower; Ranking Phase); core 7.2 (Shared representations); core 3.3 (Recompute vs Retrain); core 6.5 (Refresh Cadence by Input); weakness 03 (Item content features vs item embedding).*

### 10.1.6 Integration and serving cost

**The question.** How does the 64-number encoding enter the ranker, and does the extra step fit the latency budget?

> EXAMPLE: One row of ranker input, as an illustration. Each row pairs one user with one candidate video.
>
> | Part | Numbers | Comes from |
> |---|---|---|
> | Watch-history encoding | 64 | the frozen encoder |
> | User embedding | 64 | the user features |
> | Candidate embedding | 64 | the item tower, for this candidate |
> | Other context | 256 | time, device and similar features |
> | Joined row | 448 | 64 + 64 + 64 + 256 |

The illustrative ranker turns each row into three scores.

| Step | Performed by | Input | Output |
|---|---|---|---|
| 1. Join | the feature pipeline | 4 parts: 64, 64, 64 and 256 numbers | 448 numbers per row |
| 2. Layer 1 | the ranker MLP | 448 | 512 |
| 3. Layer 2 | the ranker MLP | 512 | 256 |
| 4. Layer 3 | the ranker MLP | 256 | 128 |
| 5. Heads | three output heads | 128 | 3 scores: CTR, watch time and engagement |

Engagement here means likes, shares and rewatches. A batch of 32 rows is a table of 32 x 448 = 14,336 numbers.

**This MLP is an illustration.** The shipped ranker is DCNv2. Its 300 input numbers feed a cross network and a deep network, whose outputs are joined into 428 numbers before the heads (See 5.3.2). The design shows the encoding entering the illustrative MLP. It does not show it entering DCNv2.

**The serving path.** Each ranking request runs five steps.

| Step | Performed by | Time |
|---|---|---|
| 1. Fetch the user's recent videos | Redis, the distributed cache (See 8.3.4) | ~10ms |
| 2. Get their embeddings | the precomputed embedding store | ~5ms |
| 3. Encode the history | the frozen encoder | ~5ms |
| 4. Join the features | the feature pipeline | ~1ms |
| 5. Score the candidates | the ranker MLP | ~10ms |
| Total | | ~31ms |

Steps 1 to 3 run once per request, because one user has one history. The 64-number encoding then goes into every candidate's row. The encoder itself takes about 5ms, which is 16% of the path.

**Why the encoder runs per request.** The watch history is refreshed at every request, because each new watch changes it (See 8.3.3). So the encoding must be computed at serving time. A CLIP encoder is different. A title and a thumbnail never change, so CLIP runs once per video, at upload (See 3.3.5).

<figure class="viz" id="viz-10-1-6-path">
<svg viewBox="0 0 700 300" role="img" aria-label="The serving path of the illustrative stack step by step, its total, and the shipped ranking stage before and after quantization, against the 100ms ranking budget"></svg>
<figcaption>Top five rows: the serving path of the illustrative stack, step by step, and its total of about 31ms. Bottom two rows: the shipped ranking stage before and after quantization, against the 100ms ranking budget.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-10-1-6-path'),svg=f.querySelector('svg');
const rows=[['fetch recent videos (Redis)',0,10,'var(--c1)'],['look up embeddings',10,5,'var(--c1)'],['frozen encoder',15,5,'var(--c2)'],['join features',20,1,'var(--c1)'],['ranker MLP (illustration)',21,10,'var(--c1)'],['total, illustrative stack',0,0,'var(--c4)'],['ranking stage, baseline',0,100,'var(--c3)'],['ranking stage, quantized',0,75,'var(--c3)']];
rows[5][2]=rows.slice(0,5).reduce((a,r)=>a+r[2],0);
const x0=250,s=4.2,X=v=>x0+s*v;
let g=`<line x1="${X(100)}" y1="24" x2="${X(100)}" y2="262" stroke="var(--ink)" stroke-dasharray="5 4"/><text x="${X(100)-4}" y="16" text-anchor="end" fill="var(--ink)" font-size="13">ranking budget: 100ms</text>`;
rows.forEach((r,i)=>{const y=30+28*i+(i>5?16:0),w=s*r[2],end=X(r[1])+w,inside=r[2]>=50,b=i===5;
g+=`<text x="10" y="${y+15}" fill="var(--ink)" font-size="14"${b?' font-weight="700"':''}>${r[0]}</text><rect x="${X(r[1])}" y="${y}" width="${Math.max(2,w)}" height="20" rx="3" fill="${r[3]}" fill-opacity="${b?0.5:0.6}"/>`+
`<text x="${inside?end-6:end+6}" y="${y+15}" text-anchor="${inside?'end':'start'}" fill="var(--ink)" font-size="13"${b?' font-weight="700"':''}>~${r[2]}ms</text>`});
g+=`<line x1="${x0}" y1="272" x2="${X(100)}" y2="272" stroke="var(--line)"/>`+[0,25,50,75,100].map(v=>`<line x1="${X(v)}" y1="268" x2="${X(v)}" y2="276" stroke="var(--line)"/><text x="${X(v)}" y="292" text-anchor="middle" fill="var(--mute)" font-size="13">${v}${v===100?' ms':''}</text>`).join('');
svg.innerHTML=g})();
</script>
</figure>

**Does it fit the budget?** The 31ms total includes the illustrative MLP's 10ms. The shipped ranking stage is slower. Its budget is 100ms, its baseline model uses all of it, and quantization brings it to 75ms (See 8.2.3). So "fits the budget" holds for the illustrative stack. With the shipped ranker, it depends on the headroom left: none at the 100ms baseline, and 25ms after quantization.

**The rule.** Join the 64-number encoding with the other features, and compute it once per request. Do not cache it across requests, because the history changes with every watch. Check the latency against the ranker that actually ships.

**What goes wrong.**

- **Caching the encoding.** The next watch changes the history, so a cached encoding misses the video the user watched most recently.
- **Reading the 31ms as the real cost.** The 10ms MLP is an illustration. The shipped ranking stage has no headroom at its 100ms baseline.

> KEY: In the illustration, the ranker reads 64 + 64 + 64 + 256 = 448 numbers per row. The encoder runs once per request and takes about 5ms of a 31ms path. The 31ms assumes a 10ms MLP. The shipped ranking stage takes 75-100ms of its 100ms budget.

**Same pattern elsewhere.** A store's click model can treat a "recent purchases" encoding the same way. It computes the encoding once per page view and joins it to every product's row. Product descriptions rarely change, so they are encoded once and stored. The generic principle: compute what is personal and fast-moving per request, and cache what is shared and slow-moving (See 8.3.1).

#### Check yourself

1. One request has 100 candidates. Walk through the serving path. Which steps run once, which numbers are shared by all 100 rows, and what is the total time?
2. A news app adds a "last 10 articles read" encoder with the same design. A teammate wants to cache the encoding for one hour to save 5ms. Use the sorting question of 8.3.1 to decide.
3. Your ranking stage runs the unquantized baseline model. Does "31ms, fits the budget" apply to you? Which numbers decide it?

<details><summary>Answers</summary>

1. Steps 1 to 3 run once: fetch the recent videos (~10ms), get their embeddings (~5ms) and encode them (~5ms). The resulting 64 numbers go into all 100 rows, next to each candidate's own 64-number embedding. Joining takes ~1ms and the illustrative MLP ~10ms, so the total is about 31ms.
2. The sorting question asks whether a value goes stale faster than it can be refreshed. The reading history changes with every article read, so a one-hour cache would miss every article read in that hour. So the app computes the encoding per request.
3. No. The 31ms assumes a 10ms MLP. The baseline ranking model uses the whole 100ms budget, so it has no headroom for the encoder's ~5ms. After quantization to 75ms, 25ms of headroom remains (See 8.2.3).

</details>

*Source: core 8.1 (Integration with Ranking Model; Serving Architecture; Ranking Phase); core 4.5; core 6.3 (Latency Optimization); core 6.5 (Refresh Cadence by Input; The Question That Sorts Everything).*

#### What to remember

- Production mean-pools the watch history in two places: the last ~5 videos in the retrieval user tower and the last ~10 in ranking. Mean pooling is about 10 times simpler than attention pooling and comes within 1-2% of it.
- Mean pooling loses the order and counts every video alike. Attention pooling learns one weight per video. Self-attention gives each video a new list mixed from the others, so it can learn patterns such as "romance after comedy".
- The Transformer is a candidate, not the shipped choice. It needs interaction patterns, recency and 10M+ examples, and it ships only after an A/B test shows a gain worth its cost.
- The locked design: 3 layers, 4 heads of 16, hidden size 64, at most 50 videos, and a learned 50 x 64 position table. Each layer has two post-norm residual sub-blocks with LayerNorm. The mask removes PAD before the softmax, and the output is read at slot lengths - 1, never at index -1.
- Training: pretrain on next-video prediction (about 100K iterations, 1-2 hours on a GPU, MSE from about 0.5 to 0.1), then freeze. Only the ranker's weights update.
- A frozen encoder that reads a retrained item tower's embeddings gets worse with no alert. Option A keeps a snapshot table, and Option B re-pretrains on every release. The choice is open.
- In the illustration, the ranker reads 448 numbers per row. The serving path takes about 31ms, and the encoder takes about 5ms of it. The shipped ranking stage takes 75-100ms of its 100ms budget.
