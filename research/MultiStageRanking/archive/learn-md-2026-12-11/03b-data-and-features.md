## 3.3 Features

A training row has two halves. The labels record what the user did after the impression (See 3.2). The features record the user, the video and the moment, as they were before the impression. This module covers the features. A feature is one input value of a row, such as a user's age group or a video's view count. Topic 3.3.1 lists the features of this system and ranks them by how much signal they carry. Topics 3.3.2 to 3.3.5 show how each kind of feature becomes numbers that a model can read. An ID out of 50 million, a view count of 100 million and a video title each need a different method. The labels come first, because they define what the features must predict.

**Builds on:** regularization and overfitting, for choosing embedding sizes (See 2.1).

### 3.3.1 Feature categories and importance

**The question.** Which inputs describe a user, a video and the moment of a request? And which of them carry the most signal?

> EXAMPLE: One impression, and a few of the features attached to it. The values are an illustration.
>
> | Group | Feature | Value |
> |---|---|---|
> | User | age group | group 2 of 4 |
> | User | watch history length | 42 videos |
> | User | favorite categories | music, comedy, sports |
> | Video | video ID | video_77 |
> | Video | creator | creator_123 |
> | Video | total views | 1,000,000 |
> | Context | time of day | evening |
> | Context | device type | phone |
> | Context | feed position | 3 |

The feature job builds a row like this in four steps (See 3.1.1 for its place in the pipeline):

1. The logging pipeline records the impression: the user, the video, the time, the device and the feed position.
2. The feature job looks up 55 user features. They describe who the user is and what the user did before.
3. The feature job looks up 235 video features. They describe the video's metadata, its content and its popularity.
4. The logged request supplies 10 context features, such as the time of day. The job joins the three groups with the labels of 3.2.

So each row holds 55 + 235 + 10 = 300 features. The three groups hold these kinds of features:

| Group | Count | Kind | Features |
|---|---|---|---|
| User | 55 | demographic | age, country, device |
| | | history | watch history length, average watch duration, engagement rate, favorite categories, creator affinity |
| | | temporal | last active time, activity pattern, seasonality |
| Video | 235 | static metadata | video ID, creator, duration, category, upload time |
| | | content | text, image and speech encodings |
| | | dynamic signals | total views, views in the last 24 hours and 7 days, trending rank, creator reputation |
| Context | 10 | the interaction itself | time of day, day of week, feed position, session length, device type |

Two of these names need a definition. Creator affinity is the list of creators that this user watches. Session length is how long the user has been scrolling in this visit.

The video features change at different speeds. Static metadata and the content encodings are fixed at upload. Dynamic signals such as views are refreshed every hour. So a view count has a different value on every day. A training row must read the value of its own time (See 3.5.2).

**Which features matter most.** The features fall into four tiers:

| Tier | Importance | Features | Reason |
|---|---|---|---|
| 1 | critical | user ID, video ID | identity |
| 2 | high | user history, video popularity (views, trending), user-video affinity (creator match) | past behaviour predicts future behaviour |
| 3 | medium | time of day, device type, category | context |
| 4 | low | upload time, language | weak signal |

**Why the IDs are tier 1.** A video ID is an arbitrary number, and by itself it carries no information. But the model gives each video ID its own row of learned numbers, called an embedding (See 3.3.3). Training adjusts that row each time the video appears in a training batch. Thousands of such updates make the row encode the video's actual audience: who watched it, and what else those viewers watch. No metadata feature holds that. The category records "comedy". The ID row records which comedy viewers watch this video. A user ID works the same way (See 4.7.1).

**Tier 2** holds this user's history and this video's popularity. Both record what happened before, and past behaviour predicts future behaviour. Creator match is the user-video affinity: whether this user already watches this video's creator.

**Tiers 3 and 4** describe the situation. The hour and the device adjust a prediction. Upload time and language carry only a weak signal.

**The rule.** The most useful features record what this user and this video did in the past. Context adjusts the prediction, and weak metadata adds little.

**What goes wrong.** The strongest features are the ones that new users and new videos do not have yet.

- A new video has an untrained ID row and no views yet. A new creator adds one more gap: no user watches that creator yet, so creator match is empty too. On the video side, the model then has only the category, the content encodings, the upload time and the language. So the video's embedding is a rough guess from metadata, called a weak embedding (See 4.8.2).
- A new user has no watch history. The user tower reads a default value in its strongest input. So the user's vector depends on age, country and device, which millions of users share. Millions of new users get the same vector and the same recommendations (See 4.8.1).

> KEY: Each row holds 300 features: 55 about the user, 235 about the video and 10 about the moment. The IDs and the history carry the most signal, because they record what this user and this video did before. New users and new videos lack exactly those features.

#### Check yourself

1. Walk through why the video ID is the strongest single feature. What happens to the video's ID row during training, and what does the row hold after thousands of clicks?
2. A music app recommends songs. It has five features: song ID, the user's play history, the request hour, the song's plays in the last 7 days, and its language. Put each into the user, item or context group. Then give it the tier of its counterpart in this system.
3. A teammate wants to drop the video ID feature "because an ID is an arbitrary number". Which videos lose the most, and which lose almost nothing?

<details><summary>Answers</summary>

1. The model gives the video ID its own row of learned numbers. Training adjusts that row each time the video appears in a batch. Thousands of such updates make the row encode who watched the video and what else those viewers watch. No metadata feature holds that, so the ID is tier 1.
2. Song ID is an item feature in tier 1, like the video ID. The play history is a user feature in tier 2, like watch history. The hour is a context feature in tier 3, like time of day. Plays in the last 7 days is an item feature in tier 2, like video popularity. Language is an item feature in tier 4, as it is for videos.
3. Old videos lose the most. Their ID rows were trained on thousands of clicks, so they encode the real audience. New videos lose almost nothing, because their ID rows are still untrained. The ID carries no information by itself. It is the address of a row that training fills with what the clicks showed.

</details>

*Source: core 2.2 (Three Feature Categories; Feature Importance Hierarchy); core 3.2 (Why New Items Get Weak Embeddings); core 3.4 (The Objection That Always Comes Up: "IDs Carry No Information"); core 6.5 (Refresh Cadence by Input); qa Q39; review R01 #17, R02 #13.*

### 3.3.2 Sparse vs dense

**The question.** Some features have a value in almost every position of their list. Others are almost all zeros. Which features are which, and why does the storage format matter?

A feature is stored as a list of numbers. Dense storage writes every position of the list, zeros included. Sparse storage writes only the positions that are not zero.

> EXAMPLE: Two features of one user, stored both ways.
>
> | Feature | Full list | Dense storage writes | Sparse storage writes |
> |---|---|---|---|
> | age group | 4 positions: [0, 1, 0, 0] | 4 numbers | 1 entry: position 2 |
> | favorite categories | 1,000 positions, 3 of them set to 1 | 1,000 numbers | 3 entries: music, comedy, sports |

The age group is a one-hot list: one position per group, with a 1 at the user's group. It has zeros too, but the list has only 4 positions. Sparse storage would save at most 3 numbers, so the age group is stored dense. The favorite categories list has 1,000 positions and only 3 ones. Dense storage would write 997 zeros that carry no information. So this feature is stored sparse.

The same test sorts every feature of the row:

| Feature | Kind | Values per row |
|---|---|---|
| age group | dense: one-hot | 4 |
| user history length | dense: one number | 1, for example 42 |
| total views | dense: one number | 1, for example 1,000,000 |
| text embedding | dense: learned numbers | 512, essentially all non-zero |
| favorite categories | sparse: ID-like | 3 of 1,000 categories |
| creator affinity | sparse: ID-like | 100 of 50 million creators |
| hashed title n-grams | sparse: bag of tokens | a few hundred of 2^20 = 1,048,576 buckets |

Two of these kinds need a definition.

- An ID-like feature lists items out of a huge set, by their IDs. Creator affinity names 100 creators out of 50 million.
- A bag of tokens records which words or word groups occur in a text, without their order. An n-gram is a run of n words from the title, such as "cooking hacks". Hashing maps each n-gram to one of 1,048,576 numbered buckets. A title fills only a few hundred of them.

<figure class="viz" id="viz-3-3-2-sizes">
<svg viewBox="0 0 720 330" role="img" aria-label="Numbers written per row for five features: the length of the full list against the number of non-zero entries, on a log scale"></svg>
<figcaption>Numbers written per row, on a log scale where each grid line is 10 times the one before. Sparse storage writes only the magenta entries, so it saves the most for creator affinity and nothing for the text embedding.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-3-2-sizes'),svg=f.querySelector('svg');
const R=[{n:'age group (one-hot)',k:'dense',full:4,nz:1},{n:'text embedding',k:'dense',full:512,nz:512,lab:'512 (all of them)'},
{n:'favorite categories',k:'sparse',full:1000,nz:3},{n:'hashed title n-grams',k:'sparse',full:1048576,lo:100,hi:999,lab:'a few hundred'},
{n:'creator affinity',k:'sparse',full:50000000,nz:100}];
const x0=200,dx=55,W=v=>Math.log10(v)*dx,fmt=v=>v.toLocaleString('en-US');
const ticks=['1','10','100','1K','10K','100K','1M','10M','100M'];
let s=`<rect x="0" y="6" width="14" height="14" fill="var(--c1)" fill-opacity="0.6"/><text x="22" y="18" font-size="14" fill="var(--ink)">positions in the full list: dense storage writes all of them</text>
<rect x="0" y="28" width="14" height="14" fill="var(--c2)" fill-opacity="0.85"/><text x="22" y="40" font-size="14" fill="var(--ink)">non-zero entries: sparse storage writes only these</text>`;
for(let d=0;d<=8;d++){const x=x0+d*dx;s+=`<line x1="${x}" y1="56" x2="${x}" y2="304" stroke="var(--line)"/><text x="${x}" y="322" font-size="13" text-anchor="middle" fill="var(--mute)">${ticks[d]}</text>`}
R.forEach((r,i)=>{const y=60+i*50,wf=W(r.full);
s+=`<text x="0" y="${y+16}" font-size="14" fill="var(--ink)">${r.n}</text><text x="0" y="${y+34}" font-size="13" fill="var(--mute)">${r.k}</text>`;
s+=`<rect x="${x0}" y="${y+2}" width="${wf}" height="17" fill="var(--c1)" fill-opacity="0.6"/><text x="${x0+wf+6}" y="${y+15}" font-size="13" fill="var(--ink)">${fmt(r.full)}</text>`;
if(r.lo){const w1=W(r.lo),w2=W(r.hi);s+=`<rect x="${x0}" y="${y+22}" width="${w1}" height="17" fill="var(--c2)" fill-opacity="0.85"/><rect x="${x0+w1}" y="${y+22}" width="${w2-w1}" height="17" fill="var(--c2)" fill-opacity="0.35"/><text x="${x0+w2+6}" y="${y+35}" font-size="13" fill="var(--ink)">${r.lab}</text>`}
else{const w=Math.max(3,W(r.nz));s+=`<rect x="${x0}" y="${y+22}" width="${w}" height="17" fill="var(--c2)" fill-opacity="0.85"/><text x="${x0+w+6}" y="${y+35}" font-size="13" fill="var(--ink)">${r.lab||fmt(r.nz)}</text>`}});
svg.innerHTML=s})();
</script>
</figure>

**Embeddings are dense by construction.** An encoder such as BERT, CLIP or ResNet turns a title or an image into a list of learned numbers (See 3.3.5). Each number can take any value. So the list has no structural zeros, meaning zeros that the format forces, like the 997 empty categories. The 512-number text embedding from CLIP has essentially no zeros. Sparse storage would still write all 512 values, and their positions as well. It saves nothing.

> PITFALL: Expecting a sparse input to give a sparse embedding. A title's n-grams fill a few hundred of 1,048,576 buckets, so the n-gram feature is sparse. The 512 numbers that CLIP computes from the same title are dense.

**Why the format matters: scale.** 10 million interactions x 300 features = 3 billion feature values. The ID-like features would make this far larger in dense form. Suppose creator affinity were stored densely. Each row would then need 50 million numbers for that one feature, and 10 million rows would need 500 trillion. Sparse storage writes 100 entries per row, so 1 billion in total. Sparse storage saves computation as well as memory.

**The rule.** A feature is sparse when it is a very long list with almost all zeros: ID-like features and bags of tokens. Store only its non-zero entries. Everything else is dense, including every embedding.

**What goes wrong.** Dense storage of creator affinity takes 50 million numbers per row in place of 100 entries. Sparse storage of an embedding gains nothing, because almost every value is non-zero.

#### Check yourself

1. Creator affinity lists the 100 creators a user watches, out of 50 million. Walk through what dense storage and sparse storage each write for one row. Then multiply by 10 million rows.
2. An online store builds four features for each visit. Two are the IDs of the 12 products viewed, out of 40 million, and the shopper's age group, one of 5. The other two are the cart total and a 64-number embedding of the search query. Which are sparse, and which are dense?
3. A teammate proposes to store the 512-number text embeddings in sparse format "to save memory". What does it save?

<details><summary>Answers</summary>

1. Dense storage writes all 50 million positions, and all but 100 of them are zero. Sparse storage writes only the 100 creators. Over 10 million rows, dense storage needs 500 trillion numbers (10 million x 50 million). Sparse storage needs 1 billion entries (10 million x 100).
2. The viewed products are sparse: 12 entries out of 40 million, an ID-like feature. The age group is dense: a one-hot list of 5 positions. The cart total is dense: one number. The query embedding is dense: an embedding has no structural zeros, even for a short query.
3. Nothing. The embedding's 512 numbers are essentially all non-zero. So sparse storage still writes every value, and it also writes each value's position. Sparse storage only helps when almost all positions are zero.

</details>

*Source: core 2.2 (Sparse vs Dense Representation); qa Q39.*

### 3.3.3 Embedding size for categorical features

**The question.** A categorical feature becomes a list of learned numbers, called its embedding. How many numbers should that list have? And where do the constants of the usual formula come from?

A categorical feature takes one value out of a fixed set: one of 4 age groups, one of 30 video categories, one of 50 million creators. The cardinality is the number of values in the set.

> EXAMPLE: The age group has cardinality 4. Its embedding table has one row per group, and each row holds 4 learned numbers. The values are an illustration; training sets them.
>
> | Age group | Embedding: 4 learned numbers |
> |---|---|
> | group 1 | 0.12, -0.40, 0.05, 0.31 |
> | group 2 | -0.22, 0.18, 0.47, -0.09 |
> | group 3 | 0.08, 0.36, -0.15, 0.27 |
> | group 4 | -0.30, -0.11, 0.20, 0.44 |

The table works in three steps:

1. The model's embedding layer reads the user's group, say group 2.
2. The layer looks up row 2 and passes its 4 numbers to the next layer.
3. During training, the gradient adjusts the row that was used. So each table row learns from the training rows of the users in that group.

The table holds cardinality x dim learned numbers. Here that is 4 x 4 = 16. The embedding size, dim, is the number of columns. This formula sets it:

```
dim = min(64, max(4, cardinality // 2))
```

Read it from the inside out:

1. `cardinality // 2` halves the cardinality and drops any remainder.
2. `max(4, ...)` raises the result to at least 4. This is the floor.
3. `min(64, ...)` lowers the result to at most 64. This is the cap.

| Feature | Cardinality | cardinality // 2 | dim | Which step decides | Table size |
|---|---|---|---|---|---|
| age_group | 4 | 2 | 4 | the floor | 4 x 4 = 16 |
| video_category | 30 | 15 | 15 | the halving | 30 x 15 = 450 |
| creator_id | 50 million | 25 million | 64 | the cap | 50 million x 64 = 3.2 billion |
| user_id | 500 million | 250 million | 64 | the cap | 500 million x 64 = 32 billion |

The floor decides below cardinality 8, because 7 // 2 = 3 is less than 4. The halving decides from 8 to 127, and gives 4 to 63. The cap decides from 128 up, because 128 // 2 = 64. The slider shows every case.

<figure class="viz" id="viz-3-3-3-dim">
<div class="ctl"><label for="c333">cardinality</label><input type="range" id="c333" min="0" max="12" step="1" value="5"><output id="o333"></output></div>
<svg viewBox="0 0 720 320" role="img" aria-label="The embedding size formula applied step by step to the chosen cardinality, with dim plotted against cardinality on a log scale"></svg>
<figcaption>Move the slider to apply the formula step by step. The plot marks the floor below cardinality 8, the halving from 8 to 127 and the cap from 128 up, with the four features of the table.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-3-3-dim'),svg=f.querySelector('svg'),r=f.querySelector('#c333'),o=f.querySelector('#o333');
const C=[2,4,7,8,10,30,100,127,128,1000,1000000,50000000,500000000];
const N={4:'age_group',30:'video_category',50000000:'creator_id',500000000:'user_id'};
const dimOf=c=>Math.min(64,Math.max(4,Math.floor(c/2)));
const fmt=v=>v>=1e9?(v/1e9)+' billion':v>=1e6?(v/1e6)+' million':v.toLocaleString('en-US');
const x0=60,dx=70,X=c=>x0+Math.log10(c)*dx,Y=d=>272-d*1.875,xEnd=X(1e9);
let curve=[];for(let c=1;c<=200;c++)curve.push(X(c).toFixed(1)+','+Y(dimOf(c)).toFixed(1));curve.push(xEnd+','+Y(64));
const ticks=['1','10','100','1K','10K','100K','1M','10M','100M','1B'];
const draw=()=>{const c=C[+r.value],h=Math.floor(c/2),m=Math.max(4,h),d=Math.min(64,m);o.textContent=fmt(c);
const who=h<4?'the floor decides':h>64?'the cap decides':h===64?'the halving gives exactly the cap':h===4?'the halving gives exactly the floor':'the halving decides';
let s=`<text x="0" y="20" font-size="15" font-weight="700" fill="var(--ink)">cardinality = ${fmt(c)}${N[c]?' ('+N[c]+')':''}</text>
<text x="0" y="46" font-size="14" fill="var(--ink)">1. cardinality // 2 = ${fmt(h)}</text>
<text x="0" y="68" font-size="14" fill="var(--ink)">2. max(4, ${fmt(h)}) = ${fmt(m)}</text>
<text x="0" y="90" font-size="14" fill="var(--ink)">3. min(64, ${fmt(m)}) = ${d}</text>
<text x="0" y="116" font-size="14" fill="var(--c2)">dim = ${d}: ${who}</text>
<text x="380" y="46" font-size="14" fill="var(--ink)">table: ${fmt(c)} rows x ${d} numbers</text>
<text x="380" y="68" font-size="14" fill="var(--ink)">= ${fmt(c*d)} learned numbers</text>`;
s+=`<rect x="${x0}" y="146" width="${X(8)-x0}" height="126" fill="var(--soft)"/><rect x="${X(128)}" y="146" width="${xEnd-X(128)}" height="126" fill="var(--soft)"/>`;
s+=`<text x="${(x0+X(8))/2}" y="140" text-anchor="middle" font-size="13" fill="var(--mute)">floor: 4</text><text x="${(X(8)+X(128))/2}" y="140" text-anchor="middle" font-size="13" fill="var(--mute)">halving</text><text x="${(X(128)+xEnd)/2}" y="140" text-anchor="middle" font-size="13" fill="var(--mute)">cap: 64</text>`;
for(let k=0;k<=9;k++){const x=x0+k*dx;s+=`<line x1="${x}" y1="272" x2="${x}" y2="277" stroke="var(--mute)"/><text x="${x}" y="292" text-anchor="middle" font-size="13" fill="var(--mute)">${ticks[k]}</text>`}
s+=`<line x1="${x0}" y1="272" x2="${xEnd}" y2="272" stroke="var(--mute)"/><text x="52" y="${Y(64)+5}" text-anchor="end" font-size="13" fill="var(--mute)">64</text><text x="52" y="${Y(4)+5}" text-anchor="end" font-size="13" fill="var(--mute)">4</text><text x="4" y="${Y(34)}" font-size="13" fill="var(--mute)">dim</text>
<text x="${(x0+xEnd)/2}" y="312" text-anchor="middle" font-size="13" fill="var(--mute)">cardinality (log scale)</text>`;
s+=`<polyline points="${curve.join(' ')}" fill="none" stroke="var(--c1)" stroke-width="2.5"/>`;
const lab={4:[0,-12,'middle'],30:[-8,-12,'end'],50000000:[0,-12,'middle'],500000000:[0,-12,'middle']};
for(const k in N){const cc=+k,x=X(cc),y=Y(dimOf(cc)),L=lab[k];s+=`<circle cx="${x}" cy="${y}" r="4" fill="var(--mute)"/><text x="${x+L[0]}" y="${y+L[1]}" text-anchor="${L[2]}" font-size="13" fill="var(--ink)">${N[k]}</text>`}
const xc=X(c),yc=Y(d);s+=`<line x1="${xc}" y1="${yc}" x2="${xc}" y2="272" stroke="var(--c2)" stroke-dasharray="4 3"/><circle cx="${xc}" cy="${yc}" r="6" fill="var(--c2)"/>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Where the constants come from.** No theory produces 64 or // 2. Both are empirical rules of thumb. The cap comes from these measured results:

| dim | Result |
|---|---|
| 32 | good: captures basic patterns |
| 64 | excellent: captures nuanced patterns |
| 128 | about +5% (the metric is not given), a marginal gain |
| 256 | about no gain, at 4x the memory |

For the creator table, 4x the memory means 12.8 billion learned numbers in place of 3.2 billion. The halving has the same kind of evidence. Dividing by 3 gave too few numbers per row and lost information. Dividing by 1 gave too many and overfit: the extra numbers learned noise in the training rows (See 2.1.4). Dividing by 2 held up in practice. The floor of 4 keeps a minimum of expressive power for small features.

> WEAK: These two are easy to confuse: a constant that is derived and a constant that is measured. 64 and // 2 are measured. So the correct answer to "why 64?" is "the measured gain above 64 was small", and no formula produces it. The test: a derived constant comes with an argument that fixes its value. A measured constant comes with a table of results, like the one above.

> NOTE: A feature count is not an input width. A row has 300 features (See 3.3.1). The user, video and creator IDs alone take 192 numbers after embedding: 64 each. Later sections still use a 300-number input as a simplifying figure for shape arithmetic (See 5.4.1).

**The rule.** Each categorical feature gets a table with one row per value and dim learned numbers per row, with dim = min(64, max(4, cardinality // 2)). The constants are measured.

**What goes wrong.** A dim that is too large costs memory: dim 256 for creators uses 4x the memory of dim 64, for about no gain. A dim that is too small loses information, as with cardinality // 3. A dim as large as the cardinality, cardinality // 1, overfits. The formula avoids both within the range that was measured.

#### Check yourself

1. Work three features through the formula step by step: video_category (30), age_group (4) and creator_id (50 million). For each, say which step decides the result.
2. An online store has 2,000 brands and 12 clothing sizes. What embedding size does the formula give each, and how many learned numbers does each table hold?
3. A teammate asks why the cap is 64 and not 128, since 128 is "more expressive". What is the honest answer, and what would 128 cost for the creator table?

<details><summary>Answers</summary>

1. video_category: 30 // 2 = 15, max(4, 15) = 15, min(64, 15) = 15. The halving decides. age_group: 4 // 2 = 2, max(4, 2) = 4, min(64, 4) = 4. The floor decides. creator_id: 50 million // 2 = 25 million, max(4, 25 million) = 25 million, min(64, 25 million) = 64. The cap decides.
2. Brands: 2,000 // 2 = 1,000, which the cap lowers to 64. The table holds 2,000 x 64 = 128,000 numbers. Sizes: 12 // 2 = 6, which lies between 4 and 64, so dim = 6. The table holds 12 x 6 = 72 numbers.
3. 64 is a measured value, not a derived one. Going from 64 to 128 gave about +5%, a marginal gain. At 128 the creator table doubles from 3.2 billion to 6.4 billion learned numbers. At 256 it reaches 12.8 billion, 4x the memory, for about no gain.

</details>

*Source: core 2.3 (Embedding Dimensions for Categorical Features); core 4.7 (Data Pipeline: Raw Features to Tensors); qa Q39, Q45; trajectory (measured vs derived constants).*

### 3.3.4 Scaling continuous features

**The question.** A view count can be 100 or 100 million. An age lies between 18 and 75. How are such numbers brought into one common range before the model reads them?

A continuous feature is a number, such as a view count, an age or a completion rate.

> EXAMPLE: Four videos and their view counts.
>
> | Video | Views |
> |---|---|
> | A | 100 |
> | B | 1,000 |
> | C | 10,000 |
> | D | 100,000,000 |

**Why raw values fail.** The model reads these counts next to ages below 100 and rates below 1. Raw values this large dominate the gradients. So no single learning rate suits every feature.

**Step 1: log scaling.** The scaling step computes ln(x + 1) for each value. ln is the natural logarithm. The +1 handles a count of 0, because ln(0) is undefined.

| Video | Views | ln(views + 1) |
|---|---|---|
| A | 100 | 4.62 |
| B | 1,000 | 6.91 |
| C | 10,000 | 9.21 |
| D | 100,000,000 | 18.42 |

Each 10x step adds about 2.3, because ln 10 = 2.30. So A, B and C are evenly spaced, and D sits 4 steps of 2.3 above C. The order of the videos stays the same.

**Step 2: a second scaling.** Log values from 4.6 to 18.4 are still far from the range of the other features. So a second step follows, and either of two methods works:

- Min-max: (x - min) / (max - min). The four values become 0, 0.17, 0.33 and 1.0.
- z-score: subtract the mean, then divide by the standard deviation. The standard deviation is the typical distance of a value from the mean. Here the mean is 9.79 and the standard deviation is 5.24. So the values become -0.99, -0.55, -0.11 and 1.65.

<figure class="viz" id="viz-3-3-4-scale">
<div class="ctl"><button type="button" data-m="0">Raw</button><button type="button" data-m="1">Min-max on raw</button><button type="button" data-m="2">ln(x + 1)</button><button type="button" data-m="3">ln, then min-max</button></div>
<svg viewBox="0 0 720 256" role="img" aria-label="The four view counts of the example after the chosen scaling, one row per video"></svg>
<figcaption>The four view counts of the example after each scaling, one row per video. Only ln(x + 1) followed by min-max keeps the videos apart and puts every value in [0, 1].</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-3-4-scale'),svg=f.querySelector('svg');
const V=[100,1000,10000,100000000],L=V.map(v=>Math.log(v+1)),n=['A','B','C','D'];
const mm=a=>{const lo=Math.min(...a),hi=Math.max(...a);return a.map(v=>(v-lo)/(hi-lo))};
const mean=L.reduce((a,b)=>a+b)/4,sd=Math.sqrt(L.reduce((a,b)=>a+(b-mean)**2,0)/4),z=L.map(v=>((v-mean)/sd).toFixed(2));
const f01=v=>v===0?'0':v===1?'1':v<0.001?v.toFixed(6):v.toFixed(2),mr=mm(V);
const M=[{v:V,hi:1e8,t:[0,0.25,0.5,0.75,1],tl:['0','25M','50M','75M','100M'],fv:v=>v.toLocaleString('en-US'),
note:[`Video D has ${(V[3]/V[0]).toLocaleString('en-US')} times the views of video A.`,'Raw values this large dominate the gradients next to features near 1.']},
{v:mr,hi:1,t:[0,0.25,0.5,0.75,1],tl:['0','0.25','0.5','0.75','1'],fv:f01,
note:[`A, B and C become ${f01(mr[0])}, ${f01(mr[1])} and ${f01(mr[2])}.`,'Their views differ 100x, and the model receives almost the same number.']},
{v:L,hi:20,t:[0,0.25,0.5,0.75,1],tl:['0','5','10','15','20'],fv:v=>v.toFixed(2),band:1,
note:[`Each 10x step adds ${Math.log(10).toFixed(1)}, so A, B and C are evenly spaced.`,`But the values run from ${L[0].toFixed(1)} to ${L[3].toFixed(1)}, far outside [0, 1] (the green band).`]},
{v:mm(L),hi:1,t:[0,0.25,0.5,0.75,1],tl:['0','0.25','0.5','0.75','1'],fv:f01,
note:['The even spacing stays, and every value is now in [0, 1].',`A z-score in place of min-max gives ${z.join(', ').replace(/, ([^,]*)$/,' and $1')}.`]}];
const x0=190,W=500;
const draw=m=>{const S=M[m];let s='';
if(S.band){const w=W/S.hi;s+=`<rect x="${x0}" y="22" width="${w}" height="156" fill="var(--c4)" fill-opacity="0.2"/><text x="${x0+w/2}" y="16" text-anchor="middle" font-size="13" fill="var(--ink)">[0, 1]</text>`}
S.v.forEach((v,i)=>{const y=44+i*40,x=x0+v/S.hi*W,right=x<560;
s+=`<text x="0" y="${y+5}" font-size="14" fill="var(--ink)">${n[i]}: ${V[i].toLocaleString('en-US')} views</text><line x1="${x0}" y1="${y}" x2="${x0+W}" y2="${y}" stroke="var(--line)"/>
<circle cx="${x}" cy="${y}" r="6" fill="var(--c2)"/><text x="${right?x+12:x-12}" y="${y-8}" text-anchor="${right?'start':'end'}" font-size="14" fill="var(--ink)">${S.fv(v)}</text>`});
s+=`<line x1="${x0}" y1="186" x2="${x0+W}" y2="186" stroke="var(--mute)"/>`;
S.t.forEach((t,k)=>{const x=x0+t*W;s+=`<line x1="${x}" y1="186" x2="${x}" y2="191" stroke="var(--mute)"/><text x="${x}" y="205" text-anchor="middle" font-size="13" fill="var(--mute)">${S.tl[k]}</text>`});
s+=`<text x="0" y="232" font-size="14" fill="var(--ink)">${S.note[0]}</text><text x="0" y="252" font-size="14" fill="var(--mute)">${S.note[1]}</text>`;
svg.innerHTML=s;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.m===m)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.m)));draw(0)})();
</script>
</figure>

**Min-max alone, for bounded features.** An age has natural bounds. With min 18 and max 75, the range is 57. Ages 18, 35, 50 and 75 become 0, 0.30, 0.56 and 1.0. For example, (35 - 18) / 57 = 0.30. Min-max keeps the relative distances, and every value fits in [0, 1].

**Choosing between them.**

| The data | Scaling | Examples |
|---|---|---|
| power-law or highly skewed: many small values, a few huge ones | ln(x + 1), then min-max or z-score | views, engagement counts, latency |
| distribution unknown | ln(x + 1), then min-max or z-score; the safer choice | |
| natural, known bounds | min-max | age, completion rate, percentiles |

**The rule.** Log-scale skewed counts and unknown distributions, and then apply min-max or a z-score. Scale bounded features with min-max directly. Every feature should end in a comparable range, about [-1, 1] or [0, 1]. Then no feature dominates the gradients, and one learning rate suits every feature.

**What goes wrong.** Each wrong choice has a number:

1. Min-max on raw views turns A, B and C into 0, 0.000009 and 0.000099. Their views differ 100x, and the model receives almost the same number for all three.
2. Log alone leaves values from 4.6 to 18.4. They are far outside [0, 1], next to features that are inside it.
3. Min-max with a value above the max breaks the range. A 90-year-old user gets (90 - 18) / 57 = 1.26, and no training row had a value above 1.
4. Log scaling loses exact magnitudes. A 10x gap in views becomes a gap of 2.3, whatever the starting value (See 9.2.5).

> PITFALL: Treating ln(x + 1) as the whole normalization. Its outputs in the example run from 4.6 to 18.4. A min-max step or a z-score must follow.

**Same pattern elsewhere.** The choice depends on the shape of the data, so it carries over to any numeric feature. Latency measurements are skewed, so they get log scaling. Completion rates and percentiles have natural bounds, so they get min-max.

#### Check yourself

1. Walk through ln(x + 1) for 100, 1,000 and 10,000. What does each 10x step add, and what does that do to the spacing?
2. An online store has two numeric features. Review counts per product run from 0 to several hundred thousand, and most products have fewer than 50. The discount always lies between 0% and 70%. Which scaling suits each, and what must follow the first one?
3. The age feature was min-max scaled with min 18 and max 75. A 90-year-old user signs up. What value does the model receive, and why is that a problem?

<details><summary>Answers</summary>

1. ln(101) = 4.62, ln(1,001) = 6.91 and ln(10,001) = 9.21. Each 10x step adds about 2.3, which is ln 10. So counts with the same ratio between them end the same distance apart, and the three counts are evenly spaced.
2. Review counts are highly skewed, so they get ln(x + 1). A min-max step or a z-score must follow, because log values lie far outside [0, 1]. The discount has known bounds, so min-max with min 0% and max 70% maps it to [0, 1] directly.
3. (90 - 18) / 57 = 1.26. That is outside [0, 1], and no training row had a value above 1. Min-max needs bounds that hold for new values, so it breaks when a value exceeds them.

</details>

*Source: core 2.3 (Normalization Strategies for Continuous Features; Text and Image Encodings, key principle); core 4.7 (Normalization); core 7.1 (Feature Engineering: Log Scaling vs Min-Max); qa Q39.*

### 3.3.5 Text and image encodings

**The question.** A title is a string of words, and a thumbnail is a grid of pixels. How does each one become a short list of numbers that the item tower can read?

The item tower is the half of the two-tower retrieval model that turns a video's features into the video's embedding (See 4.3.1). It reads every input as a list of numbers.

> EXAMPLE: One video, as it arrives at upload.
>
> | Input | Raw form |
> |---|---|
> | title | "Best cooking hacks for busy parents" |
> | description | a few sentences of text |
> | thumbnail | thumbnail.jpg, a grid of pixels |

This topic walks through the system's first design, which used BERT for text and ResNet-50 for images. The design that shipped uses CLIP for both, with the same three steps (See 10.2.3).

The text path has three steps:

1. **Encode.** BERT, a text encoder, reads the title and the description and outputs 768 numbers. An encoder is a large neural network trained in advance on other data. BERT was trained on books and Wikipedia (See 10.2.2).
2. **Project.** A projection turns the 768 numbers into 64. Each of the 64 outputs is a weighted sum of all 768 inputs, and the weights are learned.
3. **Normalize.** L2 normalization divides the 64 numbers by the length of the list, so the new length is 1.

The image path uses the same steps with a different encoder. ResNet-50, an image encoder trained on the ImageNet photo collection, outputs 2048 numbers per thumbnail. A projection turns them into 64 numbers, and normalization sets their length to 1.

**A projection, with tiny numbers.** Take the list [1, 2, 0, 1] and project it to 2 numbers. Each output has its own row of 4 weights:

| Output | Weights | Weighted sum | Result |
|---|---|---|---|
| 1st | 0.5, 0.5, 0.3, 0.0 | 1 x 0.5 + 2 x 0.5 + 0 x 0.3 + 1 x 0.0 | 1.5 |
| 2nd | 1.0, 0.0, 0.4, 1.0 | 1 x 1.0 + 2 x 0.0 + 0 x 0.4 + 1 x 1.0 | 2.0 |

This projection has 2 x 4 = 8 learned weights. The text projection has 64 x 768 = 49,152, and the image projection 64 x 2048 = 131,072. Training sets the weights, so the 64 outputs keep the parts of the encoder output that matter for recommending.

**L2 normalization, with the same numbers.** The length of [1.5, 2.0] is sqrt(1.5^2 + 2.0^2) = sqrt(6.25) = 2.5. Dividing each number by 2.5 gives [0.6, 0.8]. Its length is sqrt(0.36 + 0.64) = 1. Every number of the normalized vector lies between -1 and 1. That is the range 3.3.4 asks of every feature. Unit length also makes the dot product of two vectors equal to their cosine similarity (See 4.5.1).

The whole path, with its shapes:

| Step | Input | Output | Runs |
|---|---|---|---|
| BERT, frozen | title + description | 768 numbers | once, at upload; output stored |
| text projection | 768 numbers | 64 numbers | in the item tower |
| L2 normalize | 64 numbers | 64 numbers, length 1 | in the item tower |
| ResNet-50, frozen | thumbnail | 2048 numbers | once, at upload; output stored |
| image projection | 2048 numbers | 64 numbers | in the item tower |
| L2 normalize | 64 numbers | 64 numbers, length 1 | in the item tower |
| concatenate | both 64s and the other item features | one input list | in the item tower |
| item tower MLP | that list | the video's embedding | in the item tower |

<figure class="viz" id="viz-3-3-5-pipeline">
<svg viewBox="0 0 720 262" role="img" aria-label="Text and image paths: the encoders run once at upload and their outputs are stored; projection, normalization, concatenation and the item tower MLP retrain every 6 to 12 hours">
<defs><marker id="arr-3-3-5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="2" y="26" width="280" height="160" rx="10" fill="none" stroke="var(--mute)" stroke-dasharray="6 4"/>
<rect x="328" y="26" width="390" height="232" rx="10" fill="none" stroke="var(--c1)" stroke-dasharray="6 4"/>
<text x="6" y="18" font-size="14" fill="var(--ink)">once per video, at upload</text>
<text x="716" y="18" font-size="14" text-anchor="end" fill="var(--c1)">item tower: retrained every 6-12 hours</text>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="10" y="40" width="104" height="56" rx="8"/><rect x="148" y="40" width="126" height="56" rx="8"/><rect x="340" y="40" width="96" height="56" rx="8"/><rect x="468" y="40" width="100" height="56" rx="8"/>
<rect x="10" y="116" width="104" height="56" rx="8"/><rect x="148" y="116" width="126" height="56" rx="8"/><rect x="340" y="116" width="96" height="56" rx="8"/><rect x="468" y="116" width="100" height="56" rx="8"/>
<rect x="600" y="40" width="110" height="132" rx="8"/><rect x="468" y="198" width="242" height="48" rx="8"/>
</g>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="62" y="64">title +</text><text x="62" y="82">description</text><text x="211" y="64">BERT</text><text x="211" y="82" fill="var(--mute)">frozen</text>
<text x="388" y="64">projection</text><text x="388" y="82" fill="var(--mute)">learned</text><text x="518" y="64">L2</text><text x="518" y="82">normalize</text>
<text x="62" y="149">thumbnail</text><text x="211" y="140">ResNet-50</text><text x="211" y="158" fill="var(--mute)">frozen</text>
<text x="388" y="140">projection</text><text x="388" y="158" fill="var(--mute)">learned</text><text x="518" y="140">L2</text><text x="518" y="158">normalize</text>
<text x="655" y="94">concatenate</text><text x="655" y="112">with other</text><text x="655" y="130">item features</text>
<text x="589" y="218">item tower MLP</text><text x="589" y="236" fill="var(--mute)">-> the video's embedding</text>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="305" y="60">768</text><text x="305" y="88" fill="var(--mute)">stored</text><text x="305" y="136">2048</text><text x="305" y="164" fill="var(--mute)">stored</text>
<text x="452" y="60">64</text><text x="452" y="136">64</text><text x="584" y="60">64</text><text x="584" y="136">64</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-3-3-5)">
<path d="M116 68 H144"/><path d="M276 68 H336"/><path d="M438 68 H464"/><path d="M570 68 H596"/>
<path d="M116 144 H144"/><path d="M276 144 H336"/><path d="M438 144 H464"/><path d="M570 144 H596"/>
<path d="M655 174 V194"/>
</g>
</svg>
<figcaption>The encoders run once per video, at upload, and their outputs are stored. Everything inside the blue dashed frame belongs to the item tower and is retrained every 6-12 hours.</figcaption>
</figure>

**Why the encoder runs at upload.** An encoder takes about 10-50ms per item. Encoding 3 billion videos at 10ms each takes 30 million seconds, about 347 days, for one request. So the encoder runs once per video, at upload, and its output is stored. The serving path never calls the encoder.

**A frozen encoder and a learned projection.** The encoder is frozen: training never changes its weights. The projection is trained jointly with the item tower. So the projection's weights change at every retrain, every 6-12 hours. The encoder's output for a given video never changes.

**What to store.** Store the encoder output, not the projected 64 numbers. A 64-number vector stored at upload comes from the projection as it was on upload day. The next retrain changes the projection, so the stored vector no longer matches it. The encoder output stays valid, because the encoder is frozen. Each retrain then re-runs only the cheap projection and the tower over the stored outputs.

> WEAK: These two are easy to confuse: an item's content features and its item embedding. The encoder output is a content feature. It is computed once at upload and never changes. The item embedding is the item tower's output. It changes at every retrain, because the tower's weights change. The test: ask whether the value depends on weights that training updates.

> NOTE: BERT and ResNet-50 are the encoders of the first design. The decision record in 10.2 rejects them for cold start, because their outputs lie in two unrelated spaces. It chooses CLIP, whose text and image encoders output 512 numbers each, in one shared space (See 10.2.3). The pipeline keeps its shape: a frozen encoder at upload, a projection to 64 numbers and L2 normalization.

**The rule.** Text and images enter the model through three steps: a frozen encoder run once at upload, a learned projection to 64 numbers, and L2 normalization. Store the encoder output, and let each retrain recompute the projection.

**What goes wrong.** Running the encoder at serving costs 10-50ms per video, which is impossible across 3 billion videos. Storing only the projected 64 numbers breaks at the next retrain, 6-12 hours later.

#### Check yourself

1. Walk the title "Best cooking hacks for busy parents" through the text path. Give the count of numbers after each step, and say which steps run at upload and which run in every retrain.
2. An online store wants to use product photos in its item tower, and runs ResNet-50 on each photo. How many numbers come out, how many weights does a projection to 64 need, and when should the encoder run?
3. To save storage, a teammate keeps only the projected 64 numbers of each video and deletes the 768 encoder numbers. What breaks at the next retrain?

<details><summary>Answers</summary>

1. BERT reads the title and the description and outputs 768 numbers. It runs once, at upload, and its output is stored. The projection turns the 768 numbers into 64, with 49,152 learned weights. L2 normalization then divides by the length, so the 64 numbers have length 1. The projection and the normalization are part of the item tower, so they run in every retrain, every 6-12 hours.
2. ResNet-50 outputs 2048 numbers. A projection to 64 numbers needs 2048 x 64 = 131,072 weights. The encoder should run once per product, when the product is added, and its 2048 numbers should be stored. At 10-50ms per photo, running it at serving is impossible. At 10ms, a catalog of 300 million products would take 3 million seconds per request.
3. The projection is part of the item tower, which retrains every 6-12 hours. The stored 64 numbers come from the old projection, so they no longer match the new one. Recomputing them needs the encoder output, which was deleted. So every video would have to go through BERT again. Keeping the frozen encoder's output lets each retrain re-run only the cheap projection and tower.

</details>

*Source: core 2.3 (Text and Image Encodings); core 1.2 (L2 Normalization (for embeddings)); core 8.2 (The Four Encoders; Projection to the tower dimension; The non-negotiable rule: precompute the encoder offline; Decision Record); core 6.5 (Refresh Cadence by Input); weakness 03 (item content features vs item embedding).*

#### What to remember

- Each row holds 300 features: 55 about the user, 235 about the video and 10 about the moment. IDs are tier 1 and history and popularity tier 2, so new users and new videos lack the strongest features.
- A sparse feature is a very long list that is almost all zeros, such as creator affinity: 100 of 50 million creators. Store only its non-zero entries. Embeddings are dense, so sparse storage saves nothing on them.
- An embedding table has one row of learned numbers per category. Its size is dim = min(64, max(4, cardinality // 2)): 64 for creator and user IDs, 15 for 30 categories, 4 for 4 age groups.
- 64 and // 2 are measured, not derived: dim 128 gave about +5%, and dim 256 gave about no gain at 4x the memory.
- ln(x + 1) suits skewed counts, and each 10x step adds 2.3. A min-max step or a z-score must follow. Min-max suits bounded features, and it breaks when a value exceeds the bounds.
- Text and images go through a frozen encoder at upload, a learned projection to 64 and L2 normalization. The first design used BERT (768 numbers) and ResNet-50 (2048); the chosen design uses CLIP (512 each). Store the encoder output, because the projection retrains every 6-12 hours.

## 3.4 Bias and drift in the data

Modules 3.2 and 3.3 built correct labels and correct features. The data can still misrepresent what users want. This module shows three ways it does, each with its mechanism and its fix. Position bias: the slot where a video was shown changes its click rate, whatever the video. Selection bias: the log holds labels only for what the old system chose to show. Concept drift: users change, so a pattern learned in one period stops holding in the next. Section 1 named all three as gaps between offline and online results (See 1.4.2; see also 1.4.3). This module shows how each one enters the training data, and why the three fixes differ.

**Builds on:** why offline gains fail online: position bias, selection bias, the feedback loop and drift (See 1.4), and overfitting, which concept drift is easy to confuse with (See 2.1).

### 3.4.1 Position bias

**The question.** How does the position of a video in the feed change its click label? And what does a model trained on those labels learn?

> EXAMPLE: Click rate by feed position, for the same video and the same user.
>
> | Feed position | Click rate |
> |---|---|
> | 1 | 50% |
> | 5 | 30% |
> | 10 | 10% |
>
> The other positions are not given. Position 1 gets 5 times the click rate of position 10: 50% against 10%.

Nothing about the video or the user changed between the rows of the table. Only the position changed. Now take two videos, X and Y, that are equally good for a group of similar users. The log records them in five steps:

1. The old ranker orders the feed. It puts X at position 1 and Y at position 10 for all of these users.
2. The users click X at the position 1 rate, 50%, and Y at the position 10 rate, 10%.
3. The logging pipeline writes one row per impression, with its click label. Half of X's rows are clicks, and one in ten of Y's rows.
4. The training pipeline trains the next model on these rows. The model learns that X is 5 times as clickable as Y for these users.
5. The evaluation job scores models on a held-out part of the same log. A model that ranks X above Y matches the labels, so it scores high.

<figure class="viz" id="viz-3-4-1-position">
<div class="ctl"><button type="button" data-s="0">X at position 1</button><button type="button" data-s="1">Y at position 1</button></div>
<svg viewBox="0 0 720 246" role="img" aria-label="Click rate by feed position, and what the log written by this feed says about two equally good videos"></svg>
<figcaption>Click rates by position from the example; the other positions are not given. Swap the two videos, and the log and what a model learns from it follow the position.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-4-1-position'),svg=f.querySelector('svg');
const P=[[1,50],[5,30],[10,10]];
const draw=s=>{const top=s?'Y':'X',bot=s?'X':'Y',rt=P[0][1],rb=P[2][1];
let g=`<text x="0" y="20" font-size="15" font-weight="700" fill="var(--ink)">Click rate by feed position</text><text x="0" y="40" font-size="13" fill="var(--mute)">same video, same user</text>`;
P.forEach(([p,v],i)=>{const x=30+i*90,h=v*2.4;g+=`<rect x="${x}" y="${190-h}" width="56" height="${h}" fill="var(--c1)" fill-opacity="0.55"/><text x="${x+28}" y="${184-h}" text-anchor="middle" font-size="14" fill="var(--ink)">${v}%</text><text x="${x+28}" y="208" text-anchor="middle" font-size="13" fill="var(--ink)">position ${p}</text>`});
g+=`<line x1="20" y1="190" x2="290" y2="190" stroke="var(--mute)"/><text x="58" y="232" text-anchor="middle" font-size="14" font-weight="700" fill="var(--c2)">video ${top}</text><text x="238" y="232" text-anchor="middle" font-size="14" font-weight="700" fill="var(--c2)">video ${bot}</text>`;
g+=`<text x="340" y="40" font-size="15" font-weight="700" fill="var(--ink)">The log written by this feed</text>
<text x="340" y="66" font-size="14" fill="var(--ink)">video ${top}: ${rt}% of its impressions clicked</text>
<text x="340" y="90" font-size="14" fill="var(--ink)">video ${bot}: ${rb}% of its impressions clicked</text>
<text x="340" y="130" font-size="15" font-weight="700" fill="var(--ink)">A model trained on this log learns</text>
<text x="340" y="156" font-size="14" fill="var(--c2)">${top} is ${rt/rb}x as clickable as ${bot}</text>
<text x="340" y="198" font-size="14" fill="var(--mute)">In this illustration, X and Y are</text>
<text x="340" y="220" font-size="14" fill="var(--mute)">equally good for these users.</text>`;
svg.innerHTML=g;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.s===s)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.s)));draw(0)})();
</script>
</figure>

**The rule.** A click label mixes two causes: the video, and the position where it was shown. So raw clicks record part of the old ranker's ordering. A model trained on them learns to agree with the old ranker. An offline test on them gives that agreement a high score.

**What goes wrong.** Position bias is the largest single distortion in click logs. It causes two problems.

1. Each retrain learns the old ordering as if it were user preference. So every new model is trained to agree with the model before it.
2. An offline test cannot show that a different ordering is better. A model that ranks Y first disagrees with the labels of this log, so it scores lower, whatever its real quality (See 7.2.2).

**The fixes.** There are two.

1. **Inverse propensity weighting (IPW).** Each click is weighted by 1 / the chance it was seen. It needs probabilities that the serving system records at decision time, and some randomness in serving. So it is taught with the other remedies for missing labels (See 7.2.3).
2. **Position as a training feature, fixed at serving.** Step by step:
   1. **Log the slot.** The logging pipeline writes the slot of every impression next to its click label.
   2. **Train with it.** The slot is one more input feature. Suppose X and Y each appear at slot 1 for some users and at slot 10 for others. The model sees 50% clicks at slot 1 and 10% at slot 10 for both videos. So it learns that the slot causes the gap, and that X and Y are equally good.
   3. **Serve with a fixed value.** At serving the slot is not known yet, because the ranker is deciding it. So every candidate gets the same value, for example slot 1. Both X and Y are then predicted at 50%, and the slot no longer decides their order.

| Watch out | Why |
|---|---|
| The same video must appear at different slots | in the five-step log above, X is always at slot 1, so the model cannot tell X's quality from slot 1's effect |
| Keep the slot out of interactions | if the slot mixes with user and video features, the fixed value can change the order. The usual design gives the slot a small separate part of the model whose output is added to the score |
| The scores are "click rate at slot 1" | they are higher than real click rates, so recalibrate before the probabilities are used |
| It fixes position only | a video the old model never showed still has no label (See 3.4.2) |

This fix needs no logged probabilities and no randomness in serving, so it is the simpler of the two.

> NOTE: The 50% at position 1 is a click rate for one position. It is unrelated to two other click rates in this section. The training set's click rate is 50% after negative downsampling, and the product's real click rate is 8.5% (See 3.1.2).

> KEY: Position changes the click rate 5x for the same video and user: 50% at position 1 and 10% at position 10. So a raw click label records where the old ranker put a video, as well as how good the video is.

#### Check yourself

1. X and Y are equally good for a group of users. The old ranker puts X at position 1 and Y at position 10. Walk through what the log records and what the next model learns. Then swap the two positions.
2. An online store shows 10 products per search. Brand A's product usually appears at position 1, and brand B's at position 10. Brand A gets 5 times the clicks. What data would you need before concluding that shoppers prefer brand A?
3. A new model ranks Y above X. On the old log, it scores worse than a model that ranks X first. Does that show the new model is worse?

<details><summary>Answers</summary>

1. The users click X at the position 1 rate, 50%, and Y at the position 10 rate, 10%. The log records these labels, and the next model learns that X is 5 times as clickable as Y. With the positions swapped, the log shows Y at 50% and X at 10%, and the model learns the reverse. The labels follow the position, while the two videos stay equally good.
2. You need clicks from impressions where the ranker did not choose the position, such as a small random slice of traffic (See 7.2.3). In this section the position effect is 5x. A store with an effect that large could get the whole gap from position alone.
3. No. On the old log, X has 50% clicks and Y has 10%, because X held position 1. A model that copies the old order matches those labels, so it scores high whatever its real quality. Propensity weighting, exploration data or an A/B test can compare the two models (See 7.2.3).

</details>

*Source: core 2.5 (Position Bias); core 6.1 (What Is Central and What Is Peripheral; Why Offline Numbers Do Not Transfer: The Missing-Label Problem); core 7.2 (The Stages Are Coupled Through Data, Not Only Through Requests); review R02 #36.*

### 3.4.2 Selection bias

**The question.** The log holds labels only for the videos that the old system chose to show. What does a new model learn from such a log, and what fixes it?

> EXAMPLE: One day's log for four users, as an illustration. The old model showed them only action videos, A1 to A4. Two documentaries, D1 and D2, were never shown.
>
> | User | A1 | A2 | A3 | A4 | D1 | D2 |
> |---|---|---|---|---|---|---|
> | U1 | 1 | 0 | 1 | no row | no row | no row |
> | U2 | 1 | 1 | no row | 0 | no row | no row |
> | U3 | 0 | no row | 1 | 1 | no row | no row |
> | U4 | no row | 1 | 0 | 0 | no row | no row |
>
> A 1 means the user clicked. A 0 means the video was shown and not clicked. "No row" means the video was never shown to that user.

The log reaches the next model in four steps:

1. The old ranking model scores action highest for these users. So the serving system shows them only action videos.
2. The users click 7 of the 12 action impressions. The logging pipeline writes 12 rows.
3. The documentaries were never shown, so the log has no row for them. "No row" means "never shown". It does not mean "disliked".
4. The training pipeline trains the new model on the 12 rows. The model learns that action is good for these users. It has no evidence at all about documentaries, so it keeps showing action and ignores them.

<figure class="viz" id="viz-3-4-2-log">
<div class="ctl"><button type="button" data-e="0">The old model's log</button><button type="button" data-e="1">Plus exploration</button></div>
<svg viewBox="0 0 720 252" role="img" aria-label="A log grid of four users and six videos, showing which user and video pairs have a row"></svg>
<figcaption>One day's log for four users, as an illustration. A dashed cell has no row: the old model never showed that video to that user, which says nothing about whether the user likes it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-4-2-log'),svg=f.querySelector('svg');
const U=['U1','U2','U3','U4'],Vd=['A1','A2','A3','A4','D1','D2'];
const base=[[1,0,1,null,null,null],[1,1,null,0,null,null],[0,null,1,1,null,null],[null,1,0,0,null,null]];
const extra=[[1,4,1],[3,5,0]];
const draw=e=>{const G=base.map(r=>r.slice());if(e)extra.forEach(([i,j,v])=>{G[i][j]=v});
let ar=0,ac=0,dr=0,dc=0;G.forEach(r=>r.forEach((v,j)=>{if(v===null)return;if(j<4){ar++;ac+=v}else{dr++;dc+=v}}));
const x0=56,cw=54,y0=50,ch=36,isX=(i,j)=>e&&extra.some(([a,b])=>a===i&&b===j);
let s=`<text x="${x0+2*cw}" y="16" text-anchor="middle" font-size="14" fill="var(--ink)">action</text><text x="${x0+5*cw}" y="16" text-anchor="middle" font-size="14" fill="var(--ink)">documentary</text><line x1="${x0+4*cw}" y1="4" x2="${x0+4*cw}" y2="${y0+4*ch}" stroke="var(--mute)"/>`;
Vd.forEach((v,j)=>{s+=`<text x="${x0+j*cw+cw/2}" y="40" text-anchor="middle" font-size="14" fill="var(--ink)">${v}</text>`});
U.forEach((u,i)=>{const y=y0+i*ch;s+=`<text x="${x0-10}" y="${y+23}" text-anchor="end" font-size="14" fill="var(--ink)">${u}</text>`;
G[i].forEach((v,j)=>{const x=x0+j*cw;
if(v===null)s+=`<rect x="${x+3}" y="${y+3}" width="${cw-6}" height="${ch-6}" fill="none" stroke="var(--mute)" stroke-dasharray="3 3"/>`;
else s+=`<rect x="${x+3}" y="${y+3}" width="${cw-6}" height="${ch-6}" rx="3" fill="${v?'var(--c4)':'var(--c3)'}" fill-opacity="${v?0.45:0.25}" stroke="${isX(i,j)?'var(--c2)':'none'}" stroke-width="3"/><text x="${x+cw/2}" y="${y+23}" text-anchor="middle" font-size="14" fill="var(--ink)">${v}</text>`})});
s+=`<text x="0" y="222" font-size="13" fill="var(--mute)">1 = clicked; 0 = shown, not clicked; dashed = no row, never shown</text>`;
if(e)s+=`<text x="0" y="244" font-size="13" fill="var(--c2)">magenta border = a row from exploration traffic</text>`;
s+=`<text x="420" y="40" font-size="15" font-weight="700" fill="var(--ink)">What the log holds</text>
<text x="420" y="66" font-size="14" fill="var(--ink)">action: ${ar} rows, ${ac} clicked (${Math.round(100*ac/ar)}%)</text>
<text x="420" y="90" font-size="14" fill="var(--ink)">documentary: ${dr?dr+' rows, '+dc+' clicked':'no rows'}</text>
<text x="420" y="130" font-size="15" font-weight="700" fill="var(--ink)">What a new model can learn</text>
<text x="420" y="156" font-size="14" fill="var(--c2)">${e?'U2 clicked a documentary.':'Action is good for these users.'}</text>
<text x="420" y="180" font-size="14" fill="var(--c2)">${e?'The old model never produced this row.':'About documentaries: no evidence.'}</text>`;
svg.innerHTML=s;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.e===e)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.e)));draw(0)})();
</script>
</figure>

**The fix: exploration.** The serving system fills a small random slice of impressions with videos that the model did not choose. The figure adds two such impressions. U2 saw D1 and clicked it. U4 saw D2 and did not click. These rows show how users react to videos the old model would never pick. So the next model has evidence about documentaries for the first time. Exploration has a real cost. Some random videos are a poor match for the user who sees them, so those impressions get fewer clicks and less watch time.

**The rule.** Training data records the old system's choices as well as the users' preferences. "Users like action" and "the old model showed action" produce the same log. Only rows that the model did not choose can tell the two apart.

**What goes wrong.** The new model learns "action is good" and ignores other genres. Then it shows even more action, and the next log is more lopsided. Each retrain repeats this selection bias, and the repeated bias is the feedback loop of 1.4.3. In that example, cooking's share of the feed decreased from 500 of 1,000 slots to 50 by day 30 (See 1.4.3).

> PITFALL: Treating a missing row as a 0. A 0 says the user saw the video and did not click. A missing row says only that the old model did not show the video. Counting it as a 0 records the old model's choice as the user's dislike.

**Same pattern elsewhere.** The useful question in any domain is "what decision produced this data?". Two more cases have the same structure as the log above:

| Domain | The decision that produced the data | Has labels for | Has no labels for |
|---|---|---|---|
| Hiring | who was hired | performance of the people hired | performance of the people screened out |
| Spam filtering | which messages were blocked | messages that were delivered | whether the blocked messages were wanted |

In every such system, an earlier decision chose what gets observed. A model trained on the result learns that decision along with the users' preferences.

#### Check yourself

1. Walk through how the four users' log teaches the new model that "action is good". Then say what the two exploration rows add.
2. A hospital trains a model on patient outcomes under the treatments that doctors chose. What decision produced the data, what has no label, and what can the model not learn?
3. In the log, U1 has a row for A2 with click = 0, and no row for D1. What does each one tell the model about U1?

<details><summary>Answers</summary>

1. The old model showed only action, so all 12 rows are action rows, and 7 of them are clicks. The documentaries have no rows. The new model learns from these rows that action gets clicks. It has no evidence about documentaries, so it keeps showing action. The exploration rows show D1 to U2 and D2 to U4. U2 clicked D1, so the log now holds evidence that the old model could never produce.
2. The doctors' choice of treatment produced the data. The outcome of the treatment that was not tried has no label. So the model learns outcomes only for the treatments that doctors already chose for each kind of patient. It cannot learn whether the other treatment would have done better.
3. The A2 row is a real negative label: U1 saw A2 and did not click. The missing D1 row tells the model nothing about U1's taste. It records only that the old model never showed D1 to U1. Counting it as a 0 would turn the old model's choice into U1's dislike.

</details>

*Source: core 2.5 (Selection Bias); core 6.1 (Why Offline Numbers Do Not Transfer: The Missing-Label Problem); core 1.1 (The Feedback Loop Trap); core 7.2 (The Stages Are Coupled Through Data, Not Only Through Requests); weakness 06 (cross-domain transfer).*

### 3.4.3 Concept drift vs overfitting

**The question.** Training loss decreases while validation loss rises. That curve can mean overfitting or concept drift. How do you tell them apart, and why does it matter?

Two definitions come first. Overfitting means the model learned the noise in its training rows in place of the general pattern (See 2.1.4). Concept drift means the model learned a true pattern of its training period, and then the world changed. The same inputs now predict a different outcome.

> EXAMPLE: The split of 3.5.1, with a change of season inside it.
>
> | Period | Dates | What users prefer |
> |---|---|---|
> | Training | Aug 1-25 | action videos |
> | Later period | Aug 26-31: validation Aug 26-28, test Aug 29-31 | educational videos, because school starts |

A model trained on Aug 1-25 learned that these users want action. That was true. In the later period, the same users with the same features want educational videos. So validation loss rises, and the curve looks like overfitting.

The two causes give the same curve, and their fixes are opposite:

| | Overfitting | Concept drift |
|---|---|---|
| What the model memorized | noise in the training rows | the training period |
| Symptom | training loss decreases, validation loss rises | training loss decreases, validation loss rises |
| Fix | regularization: dropout, L2, early stopping | retrain more often, on recent data |
| Why the other fix fails | - | regularizing harder does not make August data describe September |

Here L2 means L2 regularization: a penalty on the sum of the squared weights, added to the loss (See 2.1.4). It is unrelated to the L2 normalization of 3.3.5.

**The direct test.** The evaluation scores one more set: held-out rows from the training period itself.

1. The split job sets aside a random slice of the Aug 1-25 rows before training. The model never trains on them.
2. The evaluation job scores three sets after training: the training rows, the held-out slice and the later period.
3. An overfit model is bad on both unseen sets. It never learned the general pattern, so new rows from its own period fail too.
4. A drifted model is fine on the held-out slice and bad only on the later period. Its knowledge is correct for its own period and out of date after it.

| | Training loss | Held-out, same period | Later period |
|---|---|---|---|
| Overfitting | 0.20 | 0.45 | 0.47 |
| Drift | 0.30 | 0.31 | 0.45 |

The held-out column separates the two cases. The overfit model's loss rises from 0.20 to 0.45 on rows from its own period. The drifted model's loss rises only from 0.30 to 0.31 there.

<figure class="viz" id="viz-3-4-3-diagnose">
<svg viewBox="0 0 720 282" role="img" aria-label="Timeline of the training and later periods, and loss bars for the overfitting and drift cases on training rows, same-period held-out rows and the later period"></svg>
<figcaption>The held-out rows from the training period separate the two cases. The overfit model is already bad on them (0.45); the drifted model is fine on them (0.31) and bad only on the later period (0.45).</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-4-3-diagnose'),svg=f.querySelector('svg');
const X=d=>40+(d-1)*20;
let s=`<rect x="${X(1)}" y="20" width="${X(26)-X(1)}" height="28" fill="var(--c1)" fill-opacity="0.3"/><text x="${(X(1)+X(26))/2}" y="39" text-anchor="middle" font-size="14" fill="var(--ink)">training rows: Aug 1-25, users prefer action</text>
<rect x="${X(26)}" y="20" width="${X(29)-X(26)}" height="28" fill="var(--c3)" fill-opacity="0.35"/><text x="${(X(26)+X(29))/2}" y="39" text-anchor="middle" font-size="13" fill="var(--ink)">26-28</text>
<rect x="${X(29)}" y="20" width="${X(32)-X(29)}" height="28" fill="var(--c2)" fill-opacity="0.3"/><text x="${(X(29)+X(32))/2}" y="39" text-anchor="middle" font-size="13" fill="var(--ink)">29-31</text>
<text x="${X(1)}" y="68" font-size="13" fill="var(--mute)">held-out slice: rows from Aug 1-25, kept out of training</text>
<text x="${X(32)}" y="88" text-anchor="end" font-size="13" fill="var(--mute)">later period: back-to-school, users prefer educational videos</text>`;
const K=[['training rows','var(--c1)'],['held-out, same period','var(--c4)'],['later period','var(--c3)']];
K.forEach(([n,c],i)=>{const x=40+i*200;s+=`<rect x="${x}" y="112" width="14" height="14" fill="${c}" fill-opacity="0.7"/><text x="${x+22}" y="124" font-size="14" fill="var(--ink)">${n}</text>`});
const G=[['Overfitting',[0.20,0.45,0.47],120],['Drift',[0.30,0.31,0.45],420]];
G.forEach(([name,v,gx])=>{v.forEach((val,i)=>{const h=val*200,x=gx+i*62;s+=`<rect x="${x}" y="${250-h}" width="50" height="${h}" fill="${K[i][1]}" fill-opacity="0.7"/><text x="${x+25}" y="${244-h}" text-anchor="middle" font-size="14" fill="var(--ink)">${val.toFixed(2)}</text>`});
s+=`<text x="${gx+87}" y="272" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${name}</text>`});
s+=`<line x1="100" y1="250" x2="660" y2="250" stroke="var(--mute)"/>`;
svg.innerHTML=s})();
</script>
</figure>

> PITFALL: Reading the same-period score as an estimate of production performance. The slice comes from the training period, and production always predicts a later period. The slice only tells overfitting and drift apart.

**A second check.** Ask whether the later period differs in structure from the training period: a season change, a holiday, a product launch or a new cohort of creators. A gap only across such a boundary points to drift. A gap at every time split points to overfitting.

**How to handle drift.**

1. Watch validation loss as an early warning. The test set shows the problem too late.
2. Retrain often, on recent data. In this system the retrieval model retrains online every 6-12 hours, and the ranker retrains weekly on complete labels (See 3.2.5). Do not reach for stronger regularization.
3. Do not wait 30 days between retrains on a platform where trends change every hour.
4. Treat the online A/B test as the ground truth. Offline metrics are proxies computed on a period that has already passed.

**Concept drift is one kind of drift.** Input drift changes the distributions of the features. Concept drift changes what the same inputs predict, while the inputs stay the same. So feature histograms cannot detect concept drift. Accuracy on recent labeled data decreases instead (See 9.4.1).

> NOTE: The drift toward clickbait in 3.2.5 and 3.2.6 is a different problem. There the users stay the same. The click-only retrains change the model, so each run ranks clicked-and-left videos a little higher. In concept drift the users change, as when school starts on Aug 26. A model that stays the same then makes out-of-date predictions. The fixes differ too: complete labels for clickbait drift, and recent data for concept drift.

**The rule.** Overfitting fails on new rows from its own period. Drift fails only on a later period. Score a same-period held-out slice to tell them apart. Then regularize for overfitting, or retrain more often for drift.

**What goes wrong.** The wrong fix leaves the problem in place. Stronger regularization makes a drifted model fit August less closely, and the training data still holds nothing from September.

> KEY: The same curve, training loss down and validation loss up, has two causes with opposite fixes. A held-out slice from the training period separates them: an overfit model is already bad there (0.45), and a drifted model is not (0.31).

**Same pattern elsewhere.** A fraud model's precision decreases after a new scam pattern appears. On a held-out slice from its training period, it still scores well. So the cause is drift, and the fix is to retrain on recent labeled data more often.

#### Check yourself

1. Walk through the diagnosis with the two rows of the table. Which number separates the two cases, and what does each fix change?
2. An online store trains on Nov 1-20 and validates on Nov 21-30, which holds a holiday sale. Validation loss is far above training loss. The same-period held-out slice scores close to the training loss. Overfitting or drift, and what do you do?
3. Training loss is 0.20, the same-period held-out slice 0.44 and the later period 0.52. What is going on?

<details><summary>Answers</summary>

1. The same-period held-out slice separates them. The overfit model goes from 0.20 on its training rows to 0.45 on unseen rows from the same period. So it never learned the general pattern. The drifted model goes from 0.30 to only 0.31 there, and fails only on the later period, at 0.45. Regularization makes an overfit model memorize less noise. Frequent retraining gives a drifted model data from the new period.
2. Drift. The model is fine on unseen rows from its own period and fails only after a structural change, the holiday sale. Retrain on recent data more often. Stronger regularization would not teach the model what shoppers do during the sale.
3. Mostly overfitting, because the model is already bad on its own period: 0.20 against 0.44. The further rise to 0.52 on the later period suggests some drift on top. Fix the overfitting first, then check whether a retrain on recent data closes the rest of the gap.

</details>

*Source: core 2.5 (Concept Drift (Temporal Overfitting)); core 1.2 (L1/L2 Regularization); core 7.2 (Drift: Kinds and Detection); qa Q43 (data pipeline file); review R01 #11, R01 #16.*

#### What to remember

- Position changes the click rate 5x for the same video and user: 50% at position 1, 30% at position 5 and 10% at position 10. So raw clicks partly record where the old ranker put each video.
- The 50% at position 1 is unrelated to the training set's 50% click rate after downsampling, and to the product's 8.5%.
- The fix for position bias is propensity weighting, which needs probabilities logged at serving time (See 7.2.3).
- The log has rows only for what the old model showed. "No row" means "never shown", so a new model learns the old model's choices, such as "action is good".
- Exploration fills a small random slice of impressions with videos the model did not choose. Those impressions get fewer clicks and less watch time. Selection bias repeated across retrains is the feedback loop of 1.4.3.
- Overfitting and concept drift give the same curve and need opposite fixes: regularize, or retrain more often.
- A held-out slice from the training period separates them. Overfitting: 0.20, 0.45, 0.47. Drift: 0.30, 0.31, 0.45.

## 3.5 Splitting without leakage

Module 3.4 showed how the data can misrepresent what users want. This module asks how to split the data, so that an offline score predicts production. Production always predicts the future from the past. So the evaluation must do the same, in two ways. First, 3.5.1 splits the rows by date. Second, 3.5.2 shows that a correct split of the rows is not enough. Features and upstream models can still carry information from after the split date. This is called leakage. Its cost has been measured: one leaking setup scored AUC 0.92 offline and 0.65 in production.

**Builds on:** feature leakage as a reason offline scores fail online (See 1.4).

### 3.5.1 Temporal split

**The question.** How should a month of logs be divided into training, validation and test sets, so that evaluation imitates production?

Each set has one job. The training set is what the model learns from. The validation set tunes settings, such as when to stop training. The test set scores the finished model once.

> EXAMPLE: Logs from Aug 1-31, split by date.
>
> | Set | Dates | Days | Share of the month |
> |---|---|---|---|
> | Training | Aug 1-25 | 25 | about 81% |
> | Validation | Aug 26-28 | 3 | about 10% |
> | Test | Aug 29-31 | 3 | about 10% |
>
> The shares count days: 25 of 31 is 80.6%, and 3 of 31 is 9.7%.

The split works in four steps:

1. The split job reads each row's date and assigns the row to a set by its date alone.
2. The trainer learns from the Aug 1-25 rows only.
3. The tuning step chooses settings on the Aug 26-28 rows, which the model never trained on.
4. The evaluation job scores the finished model once, on the Aug 29-31 rows.

So every evaluated row is later than every training row. Production works the same way: a model trained on the past serves requests from the future.

<figure class="viz" id="viz-3-5-1-split">
<svg viewBox="0 0 720 246" role="img" aria-label="Two timelines of August: a temporal split into training, validation and test days, and a random split that mixes rows from every day"></svg>
<figcaption>Top: every evaluated row is later than every training row, as in production. Bottom: a random split puts rows from every day into training, so user U's later sessions train the model that is then tested on U's Aug 2 click.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-5-1-split'),svg=f.querySelector('svg');
const X=d=>40+(d-1)*20;
let s=`<defs><marker id="arr-3-5-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>`;
s+=`<text x="0" y="18" font-size="15" font-weight="700" fill="var(--ink)">Temporal split</text>`;
for(let d=1;d<=31;d++){const c=d<=25?'var(--c1)':d<=28?'var(--c3)':'var(--c2)';s+=`<rect x="${X(d)}" y="28" width="19" height="26" fill="${c}" fill-opacity="0.5"/>`}
s+=`<text x="${X(1)+10}" y="70" text-anchor="middle" font-size="13" fill="var(--mute)">Aug 1</text><text x="${X(25)+10}" y="70" text-anchor="middle" font-size="13" fill="var(--mute)">Aug 25</text><text x="${X(31)+10}" y="70" text-anchor="middle" font-size="13" fill="var(--mute)">Aug 31</text>
<text x="${(X(1)+X(26))/2}" y="90" text-anchor="middle" font-size="14" fill="var(--ink)">train Aug 1-25, about 81%</text>
<text x="716" y="90" text-anchor="end" font-size="14" fill="var(--ink)">validate Aug 26-28, about 10%</text>
<text x="716" y="110" text-anchor="end" font-size="14" fill="var(--ink)">test Aug 29-31, about 10%</text>`;
s+=`<text x="0" y="132" font-size="15" font-weight="700" fill="var(--ink)">Random split</text>`;
for(let d=1;d<=31;d++){s+=`<rect x="${X(d)}" y="164" width="19" height="21" fill="var(--c1)" fill-opacity="0.5"/><rect x="${X(d)}" y="185" width="19" height="5" fill="var(--c2)" fill-opacity="0.8"/>`}
s+=`<path d="M${X(10)} 160 V154 H${X(30)+19} V160" fill="none" stroke="var(--c1)" stroke-width="2"/><text x="${(X(10)+X(30)+19)/2}" y="146" text-anchor="middle" font-size="14" fill="var(--ink)">user U's sessions from Aug 10-30: in training</text>`;
s+=`<path d="M${X(10)-4} 158 C ${X(7)} 150, ${X(3)} 150, ${X(2)+10} 161" fill="none" stroke="var(--c2)" stroke-width="2" marker-end="url(#arr-3-5-1)"/>`;
s+=`<circle cx="${X(2)+9.5}" cy="198" r="5" fill="var(--c2)"/><text x="${X(1)}" y="218" font-size="14" fill="var(--ink)">test row: user U, video V, Aug 2</text>
<text x="${X(1)}" y="238" font-size="13" fill="var(--mute)">each day: 80% of its rows train the model (blue), 20% test it (magenta)</text>`;
svg.innerHTML=s})();
</script>
</figure>

**The rule.** Split by time and keep the time order: train on the past, test on the future. Production always predicts the future, so the evaluation must do the same.

**What goes wrong.** A random split shuffles the month and puts 80% of the rows in training. Then rows from Aug 30 train the model, and rows from Aug 2 test it. User behaviour changes over the month, so the model learns patterns that had not happened yet on the test day. The measured example combines a random split with features computed over the whole month. It scored AUC 0.92 offline and 0.65 in production (See 3.5.2).

A split by time is necessary, and it is not sufficient. Features and upstream models must also stop at the cutoff (See 3.5.2). Delayed labels need one more step: a gap between the end of training and the start of the test period (See 3.2.4).

> FIXED: Older notes used other dates for this split. One file had validation Aug 26-27 and test Aug 28-31. A drift example trained on Aug 1-15 and tested on Aug 26-31. All of this section now uses one set: train Aug 1-25, validate Aug 26-28, test Aug 29-31.

> KEY: Train Aug 1-25, validate Aug 26-28, test Aug 29-31. Every evaluated row is later than every training row, as in production.

#### Check yourself

1. Walk through why the temporal split imitates production. Which rows train the model, which tune it, and which score it once?
2. A hotel booking site logs searches and bookings for March 1-31. Propose a split. What goes wrong with a random 80/20 split?
3. A teammate splits the rows by time correctly, but computes "total views" once over Aug 1-31 and joins it onto every row. Is the evaluation now safe?

<details><summary>Answers</summary>

1. The model trains on Aug 1-25, the settings are tuned on Aug 26-28, and the finished model is scored once on Aug 29-31. Every scored row is later than every training row. Production also serves the future with a model trained on the past, so the test imitates production.
2. Train on March 1-25, validate on March 26-28 and test on March 29-31. A random split puts late-March rows into training. A test row from early March is then scored by a model that has seen the same traveller's later searches and bookings. That model was trained on rows from after the booking. At a real early-March request, the booking has not happened yet.
3. No. A time split of the rows is necessary but not sufficient. Each training row reads a view count that includes views from after its own date, up to Aug 31. Compute the feature as of each row's own timestamp (See 3.5.2).

</details>

*Source: core 2.6 (Temporal Split (Correct); Random Split (Wrong for Recommendation); Why This Matters for Recommendations); core 6.1 (Temporal Evaluation); qa Q40, Q48.*

### 3.5.2 Three typical leakage cases

**The question.** How does information from the future get into training or offline testing? And how is each case fixed?

Leakage means the model sees, in training or offline testing, information that it will not have at serving time. So leakage makes offline scores better than production can deliver.

> EXAMPLE: Three ways August logs can leak, with their fixes.
>
> | Case | What leaks | Fix |
> |---|---|---|
> | 1. Random split | the user's later sessions | split the rows by time |
> | 2. A feature computed after the cutoff | the video's later popularity | compute each feature as of the row's time |
> | 3. An upstream model trained on all data | the test-period clicks, inside the embeddings | train that model only on data before the cutoff |

**Case 1: random split.**

1. The split job shuffles all August rows. It puts 80% in training and 20% in test.
2. One test row is user U's click on video V on Aug 2.
3. Training holds U's sessions from Aug 10-30. So the model has already seen how U behaves later in the month.
4. V's features, such as total views and trending rank, were computed over all of Aug 1-31. So they encode outcomes that had not happened on Aug 2.
5. The model scores the Aug 2 row far too easily. A real request on Aug 2 has only the history before Aug 2.

This is the measured example: AUC 0.92 offline and 0.65 in production. The fix is to split the rows by time (See 3.5.1).

**Case 2: a feature computed after the cutoff.** Here the time split is correct.

1. Video V had 2,000 views on Aug 3. It went viral on Aug 20.
2. The feature job computes "total views" once, on Sept 1, and gets 5,000,000.
3. The join writes 5,000,000 onto every row of V, including the row from Aug 3.
4. The model learns that a video with millions of views on Aug 3 gets clicks. Nobody could know on Aug 3 that V would reach millions. So the feature carries information about which videos will become popular.

The fix is to compute every feature as of the row's own timestamp. This is called point-in-time correctness. A feature store, the service that keeps feature values for training and serving, exists to provide it.

**The computation time decides whether a feature leaks. The feature's type does not.** A creator's follower count from a nightly job, joined to each row by date, is safe. The same job run once on Sept 1 and copied back to every date leaks, like the view count above. So the fix is never to drop the feature. The fix is to recompute it as of the correct moment.

**Case 3: an upstream model trained on all data.**

1. The ranker uses item embeddings from the two-tower model as input features.
2. The two-tower model was retrained on the whole month, Aug 1-31.
3. The ranker's own split is correct. But the embeddings already learned the clicks of the validation and test days.
4. So the ranker's test rows read features that were trained on their own labels.

The fix is to train any model that produces a feature only on data before the cutoff.

<figure class="viz" id="viz-3-5-2-leak">
<div class="ctl"><button type="button" data-p="0">Leaking pipeline</button><button type="button" data-p="1">Point-in-time pipeline</button></div>
<svg viewBox="0 0 720 300" role="img" aria-label="Cases 2 and 3 on one timeline: where the view-count feature and the item embeddings get their values, in a leaking pipeline and in a point-in-time pipeline"></svg>
<figcaption>Cases 2 and 3 on one timeline. In the leaking pipeline, both features take information from after the row's time. In the point-in-time pipeline, neither does.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-3-5-2-leak'),svg=f.querySelector('svg');
const X=d=>40+(d-1)*20;
const draw=p=>{let s=`<defs><marker id="arr-3-5-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker><marker id="arr-3-5-2b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c4)"/></marker></defs>`;
s+=`<rect x="${X(1)}" y="8" width="${X(26)-X(1)}" height="24" fill="var(--c1)" fill-opacity="0.25"/><text x="${(X(1)+X(26))/2}" y="25" text-anchor="middle" font-size="13" fill="var(--ink)">training rows, Aug 1-25</text>
<rect x="${X(26)}" y="8" width="${X(32)-X(26)}" height="24" fill="var(--c2)" fill-opacity="0.25"/><text x="${(X(26)+X(32))/2}" y="25" text-anchor="middle" font-size="13" fill="var(--ink)">val + test</text>
<line x1="${X(1)}" y1="40" x2="${X(33)}" y2="40" stroke="var(--mute)"/>`;
[[3,'Aug 3'],[20,'Aug 20'],[26,'Aug 26'],[32,'Sept 1']].forEach(([d,t])=>{const x=X(d)+10;s+=`<line x1="${x}" y1="40" x2="${x}" y2="46" stroke="var(--mute)"/><text x="${x}" y="60" text-anchor="middle" font-size="13" fill="var(--mute)">${t}</text>`});
s+=`<text x="0" y="92" font-size="14" font-weight="700" fill="var(--ink)">Case 2: total views of video V, on its Aug 3 row</text>
<circle cx="${X(3)+10}" cy="126" r="6" fill="var(--c2)"/><text x="${X(3)+10}" y="148" text-anchor="middle" font-size="13" fill="var(--ink)">Aug 3 row</text>
<line x1="${X(20)+10}" y1="131" x2="${X(20)+10}" y2="142" stroke="var(--mute)" stroke-dasharray="3 3"/><text x="${X(20)+10}" y="156" text-anchor="middle" font-size="13" fill="var(--mute)">V goes viral</text>`;
if(p===0)s+=`<circle cx="${X(32)+10}" cy="126" r="6" fill="var(--mute)"/><text x="716" y="148" text-anchor="end" font-size="13" fill="var(--ink)">computed on Sept 1</text>
<path d="M${X(32)} 126 H${X(3)+20}" fill="none" stroke="var(--c2)" stroke-width="2" marker-end="url(#arr-3-5-2)"/><text x="${(X(3)+X(32))/2+10}" y="118" text-anchor="middle" font-size="14" fill="var(--c2)">5,000,000 views, counted up to Sept 1</text>`;
else s+=`<path d="M${X(1)} 126 H${X(3)}" fill="none" stroke="var(--c4)" stroke-width="2" marker-end="url(#arr-3-5-2b)"/><text x="${X(3)+24}" y="118" font-size="14" fill="var(--c4)">2,000 views, counted only up to Aug 3</text>`;
s+=`<text x="0" y="192" font-size="14" font-weight="700" fill="var(--ink)">Case 3: item embeddings from the two-tower model</text>`;
if(p===0)s+=`<rect x="${X(1)}" y="204" width="${X(26)-X(1)}" height="24" fill="var(--c1)" fill-opacity="0.35"/><rect x="${X(26)}" y="204" width="${X(32)-X(26)}" height="24" fill="var(--c2)" fill-opacity="0.55"/><text x="${X(1)+8}" y="221" font-size="13" fill="var(--ink)">two-tower model trained on Aug 1-31</text>
<text x="0" y="250" font-size="13" fill="var(--mute)">The embeddings already learned the clicks that the ranker is tested on.</text>`;
else s+=`<rect x="${X(1)}" y="204" width="${X(26)-X(1)}" height="24" fill="var(--c1)" fill-opacity="0.35"/><text x="${X(1)+8}" y="221" font-size="13" fill="var(--ink)">two-tower model trained on Aug 1-25 only</text>
<text x="0" y="250" font-size="13" fill="var(--mute)">The embeddings learned nothing from the validation or test days.</text>`;
s+=`<text x="0" y="284" font-size="14" fill="${p?'var(--c4)':'var(--c2)'}">${p?'Every input is computable from data before the row\'s time.':'Both features carry information from after the row\'s time.'}</text>`;
svg.innerHTML=s;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.p===p)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.p)));draw(0)})();
</script>
</figure>

**The rule.** Every input to a row must be computable from data that existed before that row's timestamp. A correct time split of the rows is necessary, and it is not sufficient. Features and upstream models must stop at the same cutoff.

**What goes wrong.** All three cases give the same symptom: offline scores far better than production. In the random-split example, AUC was 0.92 offline and 0.65 in production. A common leakage bug is an aggregate such as total views. The pipeline computes it once over the whole month and joins it onto every row. Other features leak the same way: "sports videos watched this week" counts watches from the test week.

> PITFALL: Dropping a feature because it leaked. The view count leaked because it was computed on Sept 1. The same count, computed as of each row's time, is safe.

> KEY: Leakage enters in three ways: through the split, through features computed late and through upstream models trained late. One test covers all three. Every input must be computable from data before the row's timestamp.

**Same pattern elsewhere.** Section 1 showed the same mechanism in a fraud model. Its feature "chargebacks per merchant", read on the export day, counts chargebacks filed after each row's time (See 1.4.4). The test is the same in every domain.

#### Check yourself

1. Walk through case 2 for video V. What does its Aug 3 row show in the leaking pipeline and in the point-in-time pipeline, and what does the model learn from each?
2. A music app's next-song ranker uses song embeddings from a model trained on all of last year's plays. The ranker is tested on December plays. Which case is this, and what is the fix?
3. A creator's follower count comes from a nightly job and is joined to each row by date. Is that a leak? What changes if the same job runs once on Sept 1 and its output is copied to every date?

<details><summary>Answers</summary>

1. In the leaking pipeline, the row shows 5,000,000 views, the count from Sept 1. The model learns that videos with millions of views on Aug 3 get clicks, and nobody could know that count on Aug 3. In the point-in-time pipeline, the row shows 2,000 views, the count as of Aug 3. The model learns from the information that a real Aug 3 request would have.
2. Case 3: an upstream model trained on all data. The embedding model has already learned the December plays, so the ranker's test rows read features that were trained on their own labels. Train the embedding model only on plays from before the December cutoff.
3. The nightly job is safe, because each row gets the count from its own date. The single Sept 1 run copied to every date leaks, because each row then reads a count from after its own time. The feature is the same in both cases. Only the computation time differs.

</details>

*Source: core 2.6 (Temporal Split (Correct); Random Split (Wrong for Recommendation)); core 6.1 (Temporal Evaluation); qa Q40, Q48, Q124; review R01 #1.*

#### What to remember

- Split by time: train Aug 1-25 (about 81%), validate Aug 26-28 (about 10%) and test Aug 29-31 (about 10%). Production always predicts the future from the past.
- Leakage means the model sees, in training or offline testing, information it will not have at serving time.
- Case 1, random split: a user's Aug 10-30 sessions train the model that is tested on the user's Aug 2 click. Fix: split the rows by time.
- Case 2, a feature computed after the cutoff: an Aug 3 row shows 5,000,000 views in place of 2,000. Fix: point-in-time correctness.
- Case 3, an upstream model trained on all data: its embeddings already learned the test-period clicks. Fix: train it only on data before the cutoff.
- The computation time decides whether a feature leaks. A nightly job joined by date is safe, and one late run copied back to every date leaks.
- The symptom is offline far better than production: AUC 0.92 offline and 0.65 in production in the random-split example.
