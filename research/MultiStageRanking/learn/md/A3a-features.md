# A3 Feature engineering

Each training row describes the user, the video and the moment of the impression with about 300 features. This section lists those features, ranks them by signal, and shows how each kind becomes numbers a model can read: IDs, counts, a watch history, and a title and thumbnail.

**How this section fits.** A2 produced the training rows and their labels (See A2). It also showed that a feature computed after its row's time leaks the future (See A2.6.3). This section fills in the other half of each row: the features. It answers one question: how does each input become numbers that a model can use? Module A3.1 lists the feature groups and which carry the most signal. Module A3.2 turns categorical values, such as IDs, into sparse lists or learned embeddings. Module A3.3 scales numeric features into a common range. Module A3.4 encodes the watch history, and module A3.5 encodes a video's title and thumbnail with a pre-trained encoder. Later sections build on all five modules. The two-tower model looks up the embedding tables of A3.2, and it uses the content encodings of A3.5 for new videos (See A4). The ranker reads the 300 features of each row (See A5).

## A3.1 Feature categories

Which kinds of features does a recommender use, and which matter most? A2 built the training rows and their labels. The labels record what the user did after an impression. The features record the user, the video and the moment, as they were before it. A feature is one input value of a row, such as a user's age group or a video's view count. This module lists the features of this system in three groups: user, video and context. Then it ranks them by how much signal they carry. The ranking explains a problem that comes back in retrieval: the strongest features are the ones that new users and new videos do not have yet. The later modules of this section show how each kind of feature becomes numbers.

### A3.1.1 Three layers of personalization

> NOTE: Not in the notes yet. Core A3.1 and the outline cover this topic (overview.html).

### A3.1.2 Feature categories and importance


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

The feature job builds a row like this in four steps (See A2.1.1 for its place in the pipeline):

1. The logging pipeline records the impression: the user, the video, the time, the device and the feed position.
2. The feature job looks up 55 user features. They describe who the user is and what the user did before.
3. The feature job looks up 235 video features. They describe the video's metadata, its content and its popularity.
4. The logged request supplies 10 context features, such as the time of day. The job joins the three groups with the labels of A2.2.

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

The video features change at different speeds. Static metadata and the content encodings are fixed at upload. Dynamic signals such as views are refreshed every hour. So a view count has a different value on every day. A training row must read the value of its own time (See A2.6.3).

**Which features matter most.** The features fall into four tiers:

| Tier | Importance | Features | Reason |
|---|---|---|---|
| 1 | critical | user ID, video ID | identity |
| 2 | high | user history, video popularity (views, trending), user-video affinity (creator match) | past behaviour predicts future behaviour |
| 3 | medium | time of day, device type, category | context |
| 4 | low | upload time, language | weak signal |

**Why the IDs are tier 1.** A video ID is an arbitrary number, and by itself it carries no information. But the model gives each video ID its own row of learned numbers, called an embedding (See A3.2.3). Training adjusts that row each time the video appears in a training batch. Thousands of such updates make the row encode the video's actual audience: who watched it, and what else those viewers watch. No metadata feature holds that. The category records "comedy". The ID row records which comedy viewers watch this video. A user ID works the same way (See A4.2.1).

**Tier 2** holds this user's history and this video's popularity. Both record what happened before, and past behaviour predicts future behaviour. Creator match is the user-video affinity: whether this user already watches this video's creator.

**Tiers 3 and 4** describe the situation. The hour and the device adjust a prediction. Upload time and language carry only a weak signal.

**The rule.** The most useful features record what this user and this video did in the past. Context adjusts the prediction, and weak metadata adds little.

**What goes wrong.** The strongest features are the ones that new users and new videos do not have yet.

- A new video has an untrained ID row and no views yet. A new creator adds one more gap: no user watches that creator yet, so creator match is empty too. On the video side, the model then has only the category, the content encodings, the upload time and the language. So the video's embedding is a rough guess from metadata, called a weak embedding (See A4.8.2).
- A new user has no watch history. The user tower reads a default value in its strongest input. So the user's vector depends on age, country and device, which millions of users share. Millions of new users get the same vector and the same recommendations (See A4.8.1).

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

*Source: core A3.1 (Three Feature Categories; Feature Importance Hierarchy); core A4.8 (Why New Items Get Weak Embeddings); core A4.2 (The Objection That Always Comes Up: "IDs Carry No Information"); core A8.3 (Refresh Cadence by Input); qa Q39; review R01 #17, R02 #13.*

### A3.1.3 Account, user x item, tag, social and model-output features

> NOTE: Not in the notes yet. Core A3.1 and the outline cover this topic (overview.html).

### A3.1.4 Freshness features

> NOTE: Not in the notes yet. Core A3.1 and the outline cover this topic (overview.html).

### A3.1.5 Real-time counters and trend features

> NOTE: Not in the notes yet. Core A3.1 and the outline cover this topic (overview.html).

#### What to remember

- Each row holds 300 features: 55 about the user, 235 about the video and 10 about the moment.
- Static metadata and content encodings are fixed at upload. Dynamic signals such as views are refreshed every hour, so a training row must read the value of its own time.
- The tiers: the user and video IDs are critical, history and popularity high, context medium, and upload time and language low.
- An ID carries no information by itself. It is the address of an embedding row that training fills with what the clicks showed.
- New users and new videos lack the strongest features, so their embeddings are weak guesses from metadata.

## A3.2 Categorical features: one-hot, sparse and dense, embeddings

How is a categorical feature turned into numbers a model can use? A3.1 listed the features of a row. Many of them are categorical: they take one value out of a fixed set, such as one of 4 age groups or one of 50 million creators. A model reads only numbers, so each value needs a list of numbers. This module first sorts features into sparse and dense. The split matters because an ID-like feature in dense form would need 50 million numbers per row. Then the module sets the size of a categorical feature's learned embedding. It shows that the constants of the usual formula are measured, not derived. Choosing the size uses overfitting, which B1.4 covers in general (See B1.4.1).

**Builds on:** the 300 features of a row and their tiers (See A3.1.2).

### A3.2.1 One-hot encoding vs embeddings

> NOTE: Not in the notes yet. Core A3.2 and the outline cover this topic (overview.html).

### A3.2.2 Sparse vs dense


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

<figure class="viz" id="viz-A3-2-2-sizes">
<svg viewBox="0 0 720 330" role="img" aria-label="Numbers written per row for five features: the length of the full list against the number of non-zero entries, on a log scale"></svg>
<figcaption>Numbers written per row, on a log scale where each grid line is 10 times the one before. Sparse storage writes only the magenta entries, so it saves the most for creator affinity and nothing for the text embedding.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-2-2-sizes'),svg=f.querySelector('svg');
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

**Embeddings are dense by construction.** An encoder such as BERT, CLIP or ResNet turns a title or an image into a list of learned numbers (See A3.5.5). Each number can take any value. So the list has no structural zeros, meaning zeros that the format forces, like the 997 empty categories. The 512-number text embedding from CLIP has essentially no zeros. Sparse storage would still write all 512 values, and their positions as well. It saves nothing.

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

*Source: core A3.2 (Sparse vs Dense Representation); qa Q39.*

### A3.2.3 Embedding size for categorical features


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

<figure class="viz" id="viz-A3-2-3-dim">
<div class="ctl"><label for="c333">cardinality</label><input type="range" id="c333" min="0" max="12" step="1" value="5"><output id="o333"></output></div>
<svg viewBox="0 0 720 320" role="img" aria-label="The embedding size formula applied step by step to the chosen cardinality, with dim plotted against cardinality on a log scale"></svg>
<figcaption>Move the slider to apply the formula step by step. The plot marks the floor below cardinality 8, the halving from 8 to 127 and the cap from 128 up, with the four features of the table.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-2-3-dim'),svg=f.querySelector('svg'),r=f.querySelector('#c333'),o=f.querySelector('#o333');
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

For the creator table, 4x the memory means 12.8 billion learned numbers in place of 3.2 billion. The halving has the same kind of evidence. Dividing by 3 gave too few numbers per row and lost information. Dividing by 1 gave too many and overfit: the extra numbers learned noise in the training rows (See B1.4.1). Dividing by 2 held up in practice. The floor of 4 keeps a minimum of expressive power for small features.

> WEAK: These two are easy to confuse: a constant that is derived and a constant that is measured. 64 and // 2 are measured. So the correct answer to "why 64?" is "the measured gain above 64 was small", and no formula produces it. The test: a derived constant comes with an argument that fixes its value. A measured constant comes with a table of results, like the one above.

> NOTE: A feature count is not an input width. A row has 300 features (See A3.1.2). The user, video and creator IDs alone take 192 numbers after embedding: 64 each. Later sections still use a 300-number input as a simplifying figure for shape arithmetic (See A5.4.1).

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

*Source: core A3.2 (Embedding Dimensions for Categorical Features); core A5.4 (Data Pipeline: Raw Features to Tensors); qa Q39, Q45; trajectory (measured vs derived constants).*

#### What to remember

- A sparse feature is a very long list that is almost all zeros, such as creator affinity: 100 of 50 million creators. Store only its non-zero entries. Embeddings are dense, so sparse storage saves nothing on them.
- An embedding table has one row of learned numbers per category. Its size is dim = min(64, max(4, cardinality // 2)): 64 for creator and user IDs, 15 for 30 categories, 4 for 4 age groups.
- 64 and // 2 are measured, not derived: dim 128 gave about +5%, and dim 256 gave about no gain at 4x the memory.
- A feature count is not an input width: the user, video and creator IDs alone take 192 numbers after embedding.

## A3.3 Numeric features: scaling and missing values

How are continuous features brought to a common range, and what is done when a value is missing? A3.2 turned categorical values into lists of numbers. Numeric features are numbers already, but their ranges differ widely. A view count can be 100 or 100 million, while an age lies between 18 and 75. Raw values that large dominate the gradients, so no single learning rate suits every feature. This module shows log scaling for skewed counts and min-max scaling for bounded features. Its written topic chooses between them, and it makes every feature end in a common range. The last topic covers what to do when a value is missing.

### A3.3.1 Log scaling for power-law features

> NOTE: Not in the notes yet. Core A3.3 and the outline cover this topic (overview.html).

### A3.3.2 Min-max scaling for bounded features

> NOTE: Not in the notes yet. Core A3.3 and the outline cover this topic (overview.html).

### A3.3.3 Choosing a scaling, and ending in a common range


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

<figure class="viz" id="viz-A3-3-3-scale">
<div class="ctl"><button type="button" data-m="0">Raw</button><button type="button" data-m="1">Min-max on raw</button><button type="button" data-m="2">ln(x + 1)</button><button type="button" data-m="3">ln, then min-max</button></div>
<svg viewBox="0 0 720 256" role="img" aria-label="The four view counts of the example after the chosen scaling, one row per video"></svg>
<figcaption>The four view counts of the example after each scaling, one row per video. Only ln(x + 1) followed by min-max keeps the videos apart and puts every value in [0, 1].</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-3-3-scale'),svg=f.querySelector('svg');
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
4. Log scaling loses exact magnitudes. A 10x gap in views becomes a gap of 2.3, whatever the starting value (See A3.3.1).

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

*Source: core A3.3 (Normalization Strategies for Continuous Features; Text and Image Encodings, key principle); core A5.4 (Normalization); core A3.3 (Feature Engineering: Log Scaling vs Min-Max); qa Q39.*

### A3.3.4 Missing feature values

> NOTE: Not in the notes yet. Core A3.3 and the outline cover this topic (overview.html).

#### What to remember

- Raw counts such as views run from 100 to 100 million. Values that large dominate the gradients next to features near 1.
- ln(x + 1) suits skewed counts: each 10x step adds 2.3, so 100, 1,000 and 10,000 become 4.62, 6.91 and 9.21. A min-max step or a z-score must follow.
- Min-max on raw views turns 100, 1,000 and 10,000 into 0, 0.000009 and 0.000099, almost the same number.
- Min-max suits bounded features such as age, and it breaks when a value exceeds the bounds: a 90-year-old gets 1.26.
- Every feature should end in a comparable range, about [-1, 1] or [0, 1], so one learning rate suits every feature.
