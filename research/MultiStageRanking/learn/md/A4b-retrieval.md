## A4.3 The two-tower model

A4.2 ended with the two-tower model as the CF method that works at this scale. This module asks what model produces the user and video vectors that the index searches over. It has two towers, one for users and one for videos, and each outputs 64 numbers. The design has one strict rule: the video tower must not depend on the user. That rule lets all 3 billion video vectors be computed in advance and indexed. The first topic weighs what the two-tower model adds over matrix factorization, and what it costs. The next two cover the architecture and how a watch history enters the user tower. The fourth asks which user-video interactions the rule still allows. The last splits the video tower into content and social parts.

### A4.3.1 The two-tower model: what it adds and what it costs

**The question.** Matrix factorization (MF) gives each user and each video a stored row of numbers, learned from interactions alone (See A4.2.4). What does the two-tower model add over MF? What does it cost? And why does this system accept the cost?

The two-tower model adds inputs beyond the ID. Both towers read side features: any input besides the user ID and the video ID, such as content, context, time and location. So a video uploaded a minute ago gets a vector from its metadata alone. The costs are a more involved training, an embedding space that no later stage can repair, and vectors that nobody can read. The system accepts the costs, because side features make cold start tractable.

> EXAMPLE: Three requests that MF and the two-tower model handle differently.
>
> | Case | MF | Two-tower model |
> |---|---|---|
> | A cooking video uploaded 1 minute ago, with 0 interactions | no row, so no score | the video tower reads its title, category and creator, so the video gets 64 numbers and a score |
> | A user who switched to sports this morning | the user's row from the last factorization | the user tower reads today's watch history at the next request |
> | The same user at 11pm on a phone | the same row as at noon | the user tower can also read the device and the time of day |

**What the two-tower model adds, step by step.** Each addition comes from one component.

1. **The video tower reads content.** For a new upload it runs on the title embedding, the category and the creator, and the index adds the vector (See A4.6.6). The video's ID embedding is still untrained, so the vector is weak. The two-tower model alone reaches 30-40% recall on new videos (See A4.8.2). MF reaches none, because it has no row.
2. **The user tower reads real-time features.** It runs on every request, in about 5ms, on the newest watch history and the context (See A4.3.2). So the user's vector follows today's watching without any training.
3. **Training runs on GPUs.** Minibatch SGD on GPUs makes a retrain every 6-12 hours affordable (See A8.5.3). Each retrain learns how user preferences have changed since the last one. That change is called preference drift. The index rebuild after a retrain runs in the background, in about 1 hour, so serving is not affected.
4. **The index search is sub-linear.** FAISS scans about 30,000 of the 3 billion videos per query (See A4.1.1). So its cost grows much more slowly than the catalog, and the search fits the 50ms budget.

Steps 3 and 4 are compared with the training cost of MF in A4.2.4. Steps 1 and 2 are what MF cannot do at all.

**What the two-tower model costs.** There are three costs, and each has its failure.

1. **Training is more involved.** MF fits one table of numbers. The two-tower model trains with a contrastive loss, InfoNCE (See A4.4.2). That brings settings MF does not have: the negatives, the logQ correction and the temperature (See A4.4.3, A4.4.4, A4.4.6). Each one can be set wrong while training runs without an error. For example, a temperature that is too low stops recall at 0.77 while the loss keeps decreasing (See A4.4.7).
2. **The embedding space is the whole model.** Retrieval returns only the videos whose vectors are nearest to the user's vector. Suppose the space puts a relevant video far from the user. Then the index does not return it, and ranking never sees it. No later stage can put a video back into the candidate list (See A4.1.1, A9.1.2). So a bad space limits recall for the whole system, and nothing downstream can repair it.
3. **The vectors cannot be read.** Each vector is 64 dense numbers learned by training. Dense means that every position holds a learned value. No position has a meaning such as "cooking". The small examples on this page give a position a name only to show the arithmetic (See A4.3.4). So a bad recommendation cannot be explained by reading its vectors. The team measures instead: recall per user segment, and the steps of the recall ladder (See A4.10.2).

**Why the system accepts the costs.** One question decides the choice: what does each option require, and does the system have it? MF requires interactions for every video it scores, and a new video has none. The two-tower model requires metadata, and every video has metadata at upload.

| | MF | Two-tower model |
|---|---|---|
| What it needs to score a video | the video's interactions | the video's metadata, and its interactions once they exist |
| Does a new video have it? | no | yes, from upload |
| What it needs to follow a user's new taste | a new factorization | the next request |

So the two-tower model is the option whose prerequisites exist. This system made the same trade in its other design choices (See A9.2.1). The two-tower model with an ANN index is the standard design for retrieval at this scale.

**The rule.** Pick the model whose inputs exist for the cases that matter. The two-tower model reads side features, so it scores new videos and follows a user's newest history. Its price is a harder training and a space that no later stage can repair.

**What goes wrong.** Two mistakes undo the choice.

- **A two-tower model that reads only IDs.** It keeps the training costs and loses the reason for the choice. A new video's ID row is untrained, so the video has no useful vector, as with MF.
- **The two-tower model alone for cold start.** Its side features give new videos only 30-40% recall, and new users only 15% (See A7.3.3). So the other retrieval sources stay (See A4.7.1).

> KEY: The two-tower model adds side features on both towers. So a new video gets a vector at upload, and the user vector follows the newest history. It costs a more involved training, a space that no later stage can repair, and vectors that nobody can read. It was chosen because its inputs exist for new videos and MF's do not.

**Same pattern elsewhere.** A news app shows stories that expire within a day, so most of the stories it serves are new. An ID-only model has no trained row for most of them. A two-tower model whose story tower reads the headline and the topic scores each story at once. The general principle: when new items are the normal case, the model must read what every item has when it is created.

#### Check yourself

1. Walk through what MF and the two-tower model each have for a cooking video uploaded one minute ago. Which component computes what, and how strong is the result?
2. A podcast app adds new episodes every hour. A teammate prefers MF "because it is simpler to train". Answer with the question "what does each option require, and do I have it?". What does the two-tower model cost in return?
3. A teammate reads a user's vector and says: "Position 17 is high, so the model thinks she likes cooking." What is wrong, and what do you do instead to explain a bad recommendation?

<details><summary>Answers</summary>

1. MF has no row for the video, so it cannot score it. The two-tower model's video tower runs on the video's title embedding, category and creator, and outputs 64 numbers. The index adds the vector, so the video can be retrieved at once. The ID part is still untrained, so the vector is weak: the two-tower model alone reaches 30-40% recall on new videos.
2. MF requires interactions for every episode it scores. A new episode has none, so MF cannot recommend it before the next factorization. The two-tower model requires metadata, such as the title, the show and the description, and every episode has them when it is published. So the two-tower model is the option whose prerequisites exist. In return, training is more involved, because the negatives, the logQ correction and the temperature must be set. And a bad embedding space limits recall, because no later stage can add back a video the index did not return.
3. The 64 numbers are dense and learned, and no position has a meaning such as "cooking". So one position explains nothing. Measure instead: compare recall per user segment, and follow the recall ladder step by step (See A4.10.2).

</details>

*Source: core A4.3 (Type 4: TTNN (Neural CF); Retrieval Stage: Why TTNN Over Matrix Factorization?); core A4.2 (Type 3: Matrix Factorization); core A9.2 (Every design choice made the same trade); core A7.3 (Coverage by User Segment); core A1.1 (Items with a Limited Lifetime: A Candidate Set That Changes); core A8.5 (index rebuild cost); qa Q63, Q142; review R02 #46.*

### A4.3.2 Architecture


**The question.** How are the two towers built, and what does each one read? And why does scoring with a dot product make the index of A4.1.1 possible?

A4.1.1 defined the dot product: multiply the two lists position by position, then add the results. The example uses lists of 3 numbers.

> EXAMPLE: One user and two videos, with 3 numbers each.
>
> | Position | User | Cooking video | Sports video |
> |---|---|---|---|
> | 1 | 2 | 3 | 0 |
> | 2 | 0 | 0 | 3 |
> | 3 | 1 | 1 | 1 |
> | Dot product with the user | | 2x3 + 0x0 + 1x1 = 7 | 2x0 + 0x3 + 1x1 = 1 |

The two-tower neural network (TTNN) produces lists like these, with 64 numbers each. A user tower learns the user's preferences, and an item tower learns each video's content. This page calls the item tower the video tower.

| | User tower | Video tower |
|---|---|---|
| ID input | user_id | video_id |
| Feature inputs | demographics (age, country), watch history, device | text embedding, category, creator |
| Output | 64 numbers: the user vector | 64 numbers: the video vector |

Each tower has the same two parts.

1. **Embedding lookup.** An embedding table has one row of learned numbers for each ID, or for each value of a category. Looking up user_id 123 returns row 123. So the lookup turns IDs and categories into lists of numbers.
2. **MLP layers.** A multilayer perceptron (MLP) is a stack of fully connected layers (See B1.2.1). It mixes the looked-up lists and the other features into one output of 64 numbers.

The shapes, step by step:

| Step | Input | Output |
|---|---|---|
| User tower: embedding lookup | user_id, country, device, and the IDs of the last 5 watched videos | one list of numbers per ID or category; 64 per watched video |
| User tower: pool and join | the 5 history lists of 64, plus the other lists and features | the history averaged into 64 numbers (See A4.3.3), joined with the rest into one list |
| User tower: MLP layers | that one list | 64 numbers |
| Video tower: lookup, join, MLP layers | video_id, text embedding, category, creator | 64 numbers |
| Dot product | 64 numbers and 64 numbers | 1 score |

**Why the dot product makes the index possible.** The score has to work for 3 billion videos in about 50ms. Four facts make that possible.

1. The video tower reads only the video's own inputs: its ID and its content. Nothing in them depends on the user. In this system the video tower reads no view or like counts either; those reach retrieval through other sources (See A4.7.2).
2. So each video's 64 numbers are the same for every user. Offline, the video tower runs once per video, and the 3 billion vectors go into the index (See A4.6).
3. At request time, the user tower runs once, on the user's live features. That takes about 5ms (See A8.2.2). So the user vector reflects the user's newest watch history.
4. The index finds the stored vectors with the largest dot product with the user vector. This task is called maximum inner product search (MIPS); inner product is another name for dot product. The system first scales every vector to length 1, so the dot product equals cosine similarity (See A4.6.1).

**Why 64 numbers.** The vectors are compact: 64 numbers per user and per video. Compact vectors keep the index small enough to serve. Even at 64 numbers, the raw video vectors take 3B x 64 x 4 bytes = 768GB. Production compresses them into an index of about 36GB (See A4.6.5).

<figure class="viz" id="viz-A4-3-2-towers">
<svg viewBox="0 0 700 320" role="img" aria-label="The two towers. The user tower reads the user ID, demographics, device and pooled watch history, and runs per request. The video tower reads the video ID, text embedding, category and creator, and runs offline once per video. Each tower does an embedding lookup and MLP layers and outputs 64 numbers. The two outputs meet only in the dot product">
<defs><marker id="arr-4-3-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g text-anchor="middle">
<text x="170" y="18" font-size="15" font-weight="700" fill="var(--ink)">User tower</text>
<text x="170" y="36" font-size="13" fill="var(--mute)">per request, about 5ms, newest history</text>
<text x="530" y="18" font-size="15" font-weight="700" fill="var(--ink)">Video tower</text>
<text x="530" y="36" font-size="13" fill="var(--mute)">offline, once per video: 3B vectors indexed</text>
</g>
<g stroke-width="1.5">
<rect x="30" y="48" width="280" height="52" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="390" y="48" width="280" height="52" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="30" y="118" width="280" height="30" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="390" y="118" width="280" height="30" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="30" y="166" width="280" height="30" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="390" y="166" width="280" height="30" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="30" y="214" width="280" height="30" rx="8" fill="var(--c1)" fill-opacity="0.15" stroke="var(--c1)"/>
<rect x="390" y="214" width="280" height="30" rx="8" fill="var(--c4)" fill-opacity="0.15" stroke="var(--c4)"/>
<rect x="260" y="272" width="180" height="34" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="170" y="69">user_id, age, country, device</text>
<text x="170" y="89">watch history: last 5 videos, pooled</text>
<text x="530" y="69">video_id, text embedding</text>
<text x="530" y="89">category, creator</text>
<text x="170" y="138">embedding lookup</text>
<text x="530" y="138">embedding lookup</text>
<text x="170" y="186">MLP layers</text>
<text x="530" y="186">MLP layers</text>
<text x="170" y="234">64 numbers: the user vector</text>
<text x="530" y="234">64 numbers: the video vector</text>
<text x="350" y="294" font-size="14">dot product: 1 score</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-4-3-1)">
<path d="M170 100 V114"/><path d="M170 148 V162"/><path d="M170 196 V210"/>
<path d="M530 100 V114"/><path d="M530 148 V162"/><path d="M530 196 V210"/>
<path d="M170 244 L292 270"/><path d="M530 244 L408 270"/>
</g>
</svg>
<figcaption>The two towers never exchange anything before the dot product. So the video side can run offline, once per video, while the user side runs on every request.</figcaption>
</figure>

**The rule.** The two towers meet only in the dot product. So the side that is computed in advance may read only its own inputs.

**What goes wrong.** Two mistakes break the design.

- **A video-tower input that depends on the user.** Suppose a teammate adds "how often this user watched this creator" to the video tower. The video vector would then differ for every user. The system would need a separate vector for every user-video pair, and the index could not be built in advance. A one-question test catches this mistake (See A4.3.4).
- **A user vector computed in advance.** Precomputing user vectors hourly would save about 4ms per request: a 1ms lookup instead of 5ms of compute. But the vector would miss everything the user did in the last hour. For a user in the middle of a session, that is the most informative hour. So this system computes the user vector on every request (See A8.2.2).

One more distinction. A video's content features never change after upload. Its vector still changes at every retrain, because the vector is the tower's output and the tower's weights change. So every retrain re-embeds all 3 billion videos and rebuilds the index, which adds about 1 hour (See A4.6.6).

> KEY: Each tower is an embedding lookup followed by MLP layers, and each outputs 64 numbers. The score is their dot product. The video tower never reads the user, so all 3 billion video vectors are computed offline and indexed. The user tower runs on every request, in about 5ms, on the newest history.

**Same pattern elsewhere.** An online store can use the same design, with a shopper tower and a product tower. Product inputs such as the title, category and price do not depend on the shopper. So every product vector can be computed in advance and indexed. The general principle: the side that is computed in advance may read only its own inputs.

#### Check yourself

1. Walk through what runs offline and what runs per request. Explain why the dot product lets the 3 billion video vectors be computed in advance.
2. A job site uses two towers: a job seeker tower and a job tower. A teammate wants the feature "distance from the seeker's home to the job" in the job tower. Can it go there? Why or why not?
3. Precomputing user vectors hourly would save about 4ms per request. Why does this system compute the user vector on every request instead?

<details><summary>Answers</summary>

1. Offline, the video tower runs once per video on its ID and content, and the 3 billion vectors are stored in the index. Per request, the user tower runs once on the live features, in about 5ms. The score is the dot product of the two vectors, and the video vector does not depend on the user. So one stored vector per video serves every user, and the index searches for the largest dot products.
2. No. The distance depends on both the seeker and the job. A job vector that used it would differ for every seeker, so it could not be computed once and indexed. The feature can be used in the ranking stage, which scores each seeker-job pair on its own (See A5).
3. An hourly vector misses everything the user did in the last hour. For a user in the middle of a session, that is the most informative hour. A saving of 4ms is small against that loss.

</details>

*Source: core A4.3 (Architecture); core A4.6 (Choosing a Similarity Metric; Index Sizing and Parameter Tuning); core A4.2 (Type 4: TTNN); core A8.2 (Latency Optimization); review R01 #4.*

### A4.3.3 Representing watch history in the user tower


**The question.** The user tower needs an input of fixed size. A watch history is a list of videos, and its length varies from user to user. How does the history become one fixed-size input?

Production averages the ID embeddings of the user's last 5 videos into one list of 64 numbers. This is called mean pooling. The example shows it with 3 of the 64 numbers.

> EXAMPLE: A user's last 5 videos. Each ID embedding has 64 numbers. The table shows 3 of them, as an illustration.
>
> | Video | Number 1 | Number 2 | Number 3 |
> |---|---|---|---|
> | video_123 | 0.9 | 0.1 | 0.0 |
> | video_456 | 0.8 | 0.0 | 0.2 |
> | video_789 | 0.0 | 0.9 | 0.1 |
> | video_234 | 0.7 | 0.2 | 0.1 |
> | video_567 | 0.6 | 0.1 | 0.3 |
> | Mean | 0.60 | 0.26 | 0.14 |

The user tower builds its history input in five steps.

1. The tower's input step reads the IDs of the user's last 5 videos.
2. It looks up each ID in the shared item embedding table. This is the table of learned video ID embeddings, with 64 numbers per video, that the video tower also reads for video_id. Each lookup returns 64 numbers.
3. It averages the 5 lists position by position. For number 1, that is (0.9 + 0.8 + 0.0 + 0.7 + 0.6) / 5 = 0.60. The result is one list of 64 numbers, whatever the length of the history.
4. It joins these 64 numbers with the other user features: age, country and device.
5. The tower's MLP layers turn the joined list into the 64-number user vector.

**Why the table, and not the video tower's output.** The video tower also produces a 64-number vector for every video: the one stored in the index. Step 2 does not use it. The two towers are trained together. Feeding one tower's output into the other tower creates a circular dependency during that joint training. Reading the shared table avoids that dependency.

**Why mean pooling.** Three properties make it the production standard.

1. Its cost is O(n): it grows in proportion to the number of videos n. Here the tower reads 5 lists of 64 numbers, 320 numbers in all, and adds them up position by position.
2. It reuses embeddings that already exist in the shared table.
3. It adds no serving latency worth measuring.

What it loses is order. The mean of the 5 lists is the same in any order. The figure shows this.

<figure class="viz" id="viz-A4-3-3-pool">
<div class="ctl"><button type="button" data-s="orig">Original order</button><button type="button" data-s="rev">Reversed order</button><button type="button" data-s="swap">One video replaced</button></div>
<svg viewBox="0 0 700 256" role="img" aria-label="Three of the 64 numbers for each of the last 5 watched videos, and their mean, for the chosen history"></svg>
<figcaption>Three of the 64 numbers for each of the 5 videos, and their mean (bottom row). Reversing the order leaves the mean unchanged. Replacing one video changes it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-3-3-pool'),svg=f.querySelector('svg');
const base=[['video_123',[0.9,0.1,0.0]],['video_456',[0.8,0.0,0.2]],['video_789',[0.0,0.9,0.1]],['video_234',[0.7,0.2,0.1]],['video_567',[0.6,0.1,0.3]]];
const S={orig:{rows:base,note:'The original history.'},
rev:{rows:base.slice().reverse(),note:'The same 5 videos, reversed. The mean does not change.'},
swap:{rows:base.slice(0,4).concat([['video_888',[0.1,0.8,0.1]]]),note:'video_567 replaced by video_888. The mean changes.'}};
const X=[150,335,520],W=120;
const bar=(x,y,v,c,o,b)=>{const w=Math.max(2,v*W);return `<rect x="${x}" y="${y}" width="${w}" height="18" rx="3" fill="${c}" fill-opacity="${o}"/><text x="${x+w+6}" y="${y+14}" fill="var(--ink)" font-size="13"${b?' font-weight="700"':''}>${v.toFixed(b?2:1)}</text>`};
const draw=k=>{const s=S[k],m=[0,1,2].map(j=>s.rows.reduce((a,r)=>a+r[1][j],0)/s.rows.length);
let h=`<text x="10" y="20" fill="var(--mute)" font-size="13">video</text>`+X.map((x,j)=>`<text x="${x}" y="20" fill="var(--mute)" font-size="13">number ${j+1}</text>`).join('');
s.rows.forEach((r,i)=>{const y=32+i*30;h+=`<text x="10" y="${y+14}" fill="var(--ink)" font-size="14">${r[0]}</text>`+r[1].map((v,j)=>bar(X[j],y,v,'var(--c1)',0.5,false)).join('')});
h+=`<line x1="10" y1="186" x2="690" y2="186" stroke="var(--line)"/><text x="10" y="210" fill="var(--ink)" font-size="14" font-weight="700">mean</text>`+m.map((v,j)=>bar(X[j],196,v,'var(--c2)',0.8,true)).join('');
h+=`<text x="10" y="244" fill="var(--ink)" font-size="14">${s.note} Mean: ${m.map(v=>v.toFixed(2)).join(', ')}.</text>`;
svg.innerHTML=h;
f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===k)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(b.dataset.s)));draw('orig')})();
</script>
</figure>

**The alternative: a sequence model.** A sequence model reads the list in order. Two common ones are the LSTM (long short-term memory network) and the Transformer. Run over the 5 embeddings, it outputs 64 numbers that depend on the order. So it can capture a pattern such as "watched educational videos, then switched to comedy". Mean pooling cannot, because the reversed history gives the same mean.

The sequence model costs meaningfully more latency. No number in this knowledge base measures its gain (See A3.4.1). The end-to-end budget is 200-300ms. So production does not spend extra latency on a gain that nobody has measured. A separate number compares mean pooling with attention pooling, a weighted average with learned weights: mean pooling is about 10 times simpler and comes within 1-2% of it (See A3.4.1).

**The rule.** Production mean-pools the history. It revisits that choice only with evidence that order matters for its content.

**What goes wrong.** Each choice has its own failure.

- **Mean pooling.** A user whose taste just changed looks like a mix of the old and the new taste. The pooled list cannot say which came last.
- **A sequence model without evidence.** It adds latency to every request, for a gain that may not appear in any metric.
- **The video tower's outputs as history.** Using the index vectors in step 2 creates the circular dependency in joint training. The shared ID table avoids it.

> KEY: The user tower turns the last 5 watched videos into one input. It looks up their ID embeddings in the shared item table and averages them into 64 numbers. The average ignores order. Production keeps mean pooling and adopts a sequence model only with evidence that order matters.

#### Check yourself

1. Walk through the five steps for the example history. What is the pooled value for number 2? What happens to it if the order of the 5 videos is reversed?
2. A music app represents "last 5 songs played" in its user tower by mean pooling. User X played 4 calm songs and then 1 dance song. User Y played the same dance song first and then the same 4 calm songs. How do their pooled inputs compare, and what would a sequence model see?
3. A teammate proposes to fill the history with the video vectors stored in the index, which are the video tower's outputs. What does the design use instead, and why?

<details><summary>Answers</summary>

1. The tower reads the 5 IDs and looks each one up in the shared item embedding table. It averages the lists position by position, joins the result with age, country and device, and runs the MLP layers. Number 2 is (0.1 + 0.0 + 0.9 + 0.2 + 0.1) / 5 = 0.26. Reversing the order gives the same 0.26, because a sum does not depend on order.
2. Their pooled inputs are identical, because each mean uses the same 5 songs. A sequence model reads the songs in order. So it can tell that X switched to dance last, and that Y switched away from it. Whether that difference improves recommendations has to be shown by a test before the sequence model is adopted.
3. It uses the ID embeddings from the shared item embedding table. The towers are trained together, and feeding the video tower's output into the user tower creates a circular dependency during joint training. The shared table avoids it.

</details>

*Source: core A4.3 (Representing Sequence Features in the User Tower); core A3.4 (Deployment status); qa Q54.*

### A4.3.4 Feature crossing inside a two-tower model


**The question.** A feature cross combines a user feature with a video feature. An example is "this user likes cooking" combined with "this video is about cooking". The two towers meet only in the dot product. So which user-video crosses can a two-tower model still learn?

A two-tower model does cross user and video features: the dot product itself is a cross. The design limits two things. It limits where the crossing happens, and it limits how many independent patterns the crosses between the towers can express. That number is at most 64. The steps below show both limits.

**Step 1: the dot product is a cross.** Take the user and the cooking video from A4.3.2. Their dot product is 2x3 + 0x0 + 1x1 = 7. Suppose position 1 measures cooking. Then the term 2x3 multiplies the user's cooking interest by the video's cooking content, and that product is a feature cross. A real dot product has 64 such terms:

```
u . v = u_1*v_1 + u_2*v_2 + ... + u_64*v_64      # each term: one user number times one video number
```

So the two-tower model crosses user and video features 64 times in every score.

**Step 2: what rank means.** The limit shows up in a table of scores, with one row per user and one column per video. The rank of a table is the number of truly different patterns in its rows. A row that can be built from other rows is not a new pattern. Here is a table of rank 1:

| | Video 1 | Video 2 | Video 3 |
|---|---|---|---|
| User A | 1 | 2 | 3 |
| User B | 2 | 4 | 6 |
| User C | 3 | 6 | 9 |

Every row is the row (1, 2, 3) times a number: 1, 2 or 3. There is one pattern, so the rank is 1. Here is a table of rank 2:

| | Video 1 | Video 2 | Video 3 |
|---|---|---|---|
| User A | 1 | 0 | 1 |
| User B | 0 | 1 | 1 |
| User C | 1 | 1 | 2 |

Row C is row A plus row B, so it adds nothing new. There are two patterns, so the rank is 2.

**Step 3: the length of the vectors caps the rank.** These two tables are exactly the score tables of two tiny two-tower models.

1. With 1 number per vector, users A, B and C have 1, 2 and 3. Videos 1, 2 and 3 also have 1, 2 and 3. Each score is one product, so each row is the video row times the user's number. That gives the first table. Every user ranks video 3 first.
2. With 2 numbers per vector, users A = (1, 0), B = (0, 1) and C = (1, 1). The three videos have the same three vectors. The scores give the second table. Now user A scores video 1 above video 2, and user B does the reverse. The second pattern lets users A and B order the videos differently.
3. With 64 numbers per vector, each user's row of scores is a mix of the same 64 patterns. Pattern k lists the k-th number of every video, and the user's 64 numbers say how much of each pattern to use. So the table of all user-video scores has at most 64 patterns, whatever the numbers of users and videos.

<figure class="viz" id="viz-A4-3-4-rank">
<div class="ctl"><button type="button" data-n="1">1 number per vector</button><button type="button" data-n="2">2 numbers per vector</button></div>
<svg viewBox="0 0 700 240" role="img" aria-label="The table of scores between three users and three videos, when each vector has the chosen number of numbers, and how many patterns the table has"></svg>
<figcaption>Each cell is the dot product of a user's vector and a video's vector. A stronger colour means a higher score. The number of patterns in the table can never exceed the length of the vectors.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-3-4-rank'),svg=f.querySelector('svg');
const S={1:{u:[[1],[2],[3]],v:[[1],[2],[3]],t:[['Each row is row A','times 1, 2 or 3.'],['1 pattern: rank 1.'],['Every user ranks','video 3 first.']]},
2:{u:[[1,0],[0,1],[1,1]],v:[[1,0],[0,1],[1,1]],t:[['Row C = row A + row B.'],['2 patterns: rank 2.'],['User A prefers video 1','to video 2. User B','prefers video 2 to video 1.']]}};
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),fmt=a=>'('+a.join(', ')+')';
const draw=k=>{const s=S[k],sc=s.u.map(a=>s.v.map(b=>dot(a,b))),mx=Math.max(...sc.flat());let h='';
s.v.forEach((b,j)=>{const x=200+j*90;h+=`<text x="${x+40}" y="22" text-anchor="middle" fill="var(--ink)" font-size="14">video ${j+1}</text><text x="${x+40}" y="40" text-anchor="middle" fill="var(--mute)" font-size="13">${fmt(b)}</text>`});
s.u.forEach((a,i)=>{const y=52+i*48;h+=`<text x="188" y="${y+26}" text-anchor="end" fill="var(--ink)" font-size="14">user ${'ABC'[i]} ${fmt(a)}</text>`;
sc[i].forEach((v,j)=>{const x=200+j*90;h+=`<rect x="${x}" y="${y}" width="80" height="40" rx="4" fill="var(--c1)" fill-opacity="${(0.08+0.6*v/mx).toFixed(2)}" stroke="var(--line)"/><text x="${x+40}" y="${y+26}" text-anchor="middle" fill="var(--ink)" font-size="15">${v}</text>`})});
let y=70;s.t.forEach(g=>{g.forEach(t=>{h+=`<text x="490" y="${y}" fill="var(--ink)" font-size="14">${t}</text>`;y+=20});y+=12});
h+=`<text x="10" y="226" fill="var(--mute)" font-size="14">With 64 numbers per vector, the table of all user-video scores has at most 64 patterns.</text>`;
svg.innerHTML=h;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.n===String(k))))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.n)));draw(1)})();
</script>
</figure>

Training fits one such table to the clicks. It finds a table of rank at most 64 that matches the clicks as well as it can. It is not guaranteed to find the best possible one. And the towers can only produce vectors that their input features allow. Ranking's cross network uses the same low-rank idea on a different table (See A5.3.6).

**Step 4: what cannot be represented.** Some crosses cannot be written as a user part times a video part. Such a cross needs both sides inside the same nonlinearity, such as one MLP layer that reads both. The dot product has no such layer. So a two-tower model cannot represent those crosses at all.

**The test for any proposed change.** Ask one question: can the video vector still be computed without knowing the user? A yes means the 3 billion video vectors can still be computed in advance and indexed. So the change is allowed. Formally, the score must stay a maximum inner product search (See A4.3.2). These options pass the test:

| Option | How it works | Note |
|---|---|---|
| Cross freely inside each tower | a DCN cross network (See A5.3.4), an FM layer that multiplies pairs of feature embeddings (See A5.7.4), or self-attention (See A3.4.2), inside the user tower or the video tower | a user feature must not meet a video feature before the dot product |
| Context features in the user tower | time of day, device, feed position | the video tower runs offline, before any request, so it cannot read context. So time_of_day x category never gets an explicit cross |
| More vectors per user | K user vectors, K index searches, results merged; MIND and ComiRec (See A4.9.1) | the score is the max over K dot products, which one dot product cannot express, so this adds real expressiveness |
| Precompute a cross onto the user side | "this user's click rate on cooking videos"; the video supplies the matching indicator | coarse attributes only; a per-video version would need 3 billion values per user |
| Distillation | train a full cross model as the teacher, then train the two-tower student to match its scores | the student stays a dot product |

**A user-side cross, with numbers.** Suppose the user side stores the user's click rate per category: cooking 0.30, sports 0.05, music 0.10. The video side stores a category indicator, so a cooking video has (1, 0, 0). The dot product over these three positions is 0.30 x 1 + 0.05 x 0 + 0.10 x 0 = 0.30. That is the user's click rate on cooking, picked out by the video's category. The video's numbers still do not depend on the user, so the index still works. The same trick per video would need one click rate for every video: 3 billion values per user.

**The trap: a bilinear scorer.** A learned bilinear scorer puts a table of weights W between the two vectors: `score = u^T W v`. It adds nothing, and a small example shows why.

> EXAMPLE: Vectors of 2 numbers. The user vector u is (1, 2), and the video vector v is (3, 1). W is a table of learned weights with 2 rows and 2 columns.
>
> | W | Column 1 | Column 2 |
> |---|---|---|
> | Row 1 | 2 | 0 |
> | Row 2 | 1 | 1 |

The bilinear score adds u_i x W_ij x v_j over every row i and column j. Here that is 1x2x3 + 1x0x1 + 2x1x3 + 2x1x1 = 6 + 0 + 6 + 2 = 14.

Now fold W into the user side first. Column 1 gives 1x2 + 2x1 = 4, and column 2 gives 1x0 + 2x1 = 2. So the new user vector is (4, 2). Its plain dot product with v is 4x3 + 2x1 = 14, the same score. The user tower already ends in a linear layer, and that layer can learn the fold. So `u^T W v` is a plain dot product with different weights. In general W splits into two tables, `W = A^T B`, and each tower's last linear layer absorbs one of them.

**What does break the design.** Any nonlinearity after the two sides meet breaks it. One example is `MLP(concat(u, v))`, an MLP over the two vectors joined end to end. Another is `MLP(u * v)`, an MLP over their position-by-position products. Both need a separate MLP run for every user-video pair. So the video side can no longer be computed in advance, and the index cannot be used. Scoring 3 billion pairs per request is the naive scoring again (See A1.2.1).

**The rule.** A two-tower model does learn user-video interactions. It limits where they happen. Crossing inside a tower is unrestricted, and crossing between the towers is limited to rank 64. A design beyond two-tower replaces or extends retrieval when that is not enough (See A4.9.1). In this system the full user-video crosses happen in ranking, which scores only 100 candidates (See A5.1.3).

> FIXED: Earlier versions said the two-tower model "only captures user-item similarity, not feature interactions". They also said a cross such as user_sport_affinity x video_sport_content is lost. That was wrong. Each of the 64 terms of the dot product multiplies a user number by a video number, so each term is a cross. Review R02 #7 corrected this, but it first said the model computes "the best rank-64 approximation" of all user-video interactions. "Best" overstated it. Training fits one rank-64 table to the clicks, with no guarantee that it is the best one.

**Same pattern elsewhere.** Ads ranking applies the same test in a different place. A decoupled sparse NN (DSNN) sorts its features by one question: does the feature belong to one side alone? User-side features are computed once per request, and ad-side features offline. Features that depend on both, such as this user's past click rate with this advertiser, are computed per ad. DSNN is a ranking design that cuts serving cost, and it has no index search. It can afford per-pair features, because ranking scores few candidates (See A5). The general principle: compute in advance everything that depends on one side only. Compute per pair only what depends on both sides.

#### Check yourself

1. Walk through why the dot product of two 64-number vectors is a feature cross. Why does the table of all user-video scores have at most 64 patterns?
2. A store's two-tower model wants the cross "this shopper's purchase rate in this product's category". How can it be added without breaking the index? Why can the same trick not be used per product?
3. One teammate proposes replacing the dot product with `MLP(concat(u, v))` to learn richer crosses. Another proposes `u^T W v` with a learned W. What happens with each?

<details><summary>Answers</summary>

1. The dot product adds 64 terms, and each term multiplies one user number by one video number. A product of a user quantity and a video quantity is a cross. In the score table, pattern k lists the k-th number of every video. Each user's row mixes the 64 patterns, with the user's 64 numbers as the amounts. So every row is built from the same 64 patterns, and the rank is at most 64.
2. Store the shopper's purchase rate for each category on the shopper side, and a category indicator on the product side. The dot product then picks out the rate for the product's category. The product side still does not depend on the shopper, so the index still works. Per product, the shopper side would need one value for every product in the catalog, which is far too many.
3. `MLP(concat(u, v))` puts both sides inside one nonlinearity, so every user-video pair needs its own MLP run. The video vectors can no longer be computed in advance, and the index cannot be used. `u^T W v` adds nothing. The user tower's last linear layer can absorb W. So the score is still a plain dot product with different weights.

</details>

*Source: core A4.3 (What Can Be Crossed Inside a Two-Tower Model); core A4.9 (Changes That Stay Inside the Index); core A5.7 (FM layers); review R02 #7, R02 #9, R01 #10.*

### A4.3.5 Content and social sub-towers in the item tower

**The question.** The video tower reads two kinds of input: what the video is, and who engages with it. One design gives each kind its own part of the tower. Why would a team split the tower this way? And can the two parts then be retrained on different schedules?

A sub-tower is a smaller MLP inside a tower that reads only some of the tower's inputs. In this design the video tower has two of them, and a fusion layer joins their outputs into the 64-number video vector. The split is allowed. Separate retrain schedules are not, because a weight change in either part moves every video vector.

Three inputs need a definition first. The follow graph records which users follow which accounts.

```
graph embedding      one list of numbers per account, learned offline from the follow graph
                     by a method such as node2vec or a GNN, a graph neural network (See A3.1.3)
co-follow counts     counts read from the follow graph: how many of the same people follow two creators
inductive GNN        a GNN whose fixed weights can be run on a changed graph to give new embeddings
```

**The design, step by step.**

1. **The content sub-tower** reads what the video is: the outputs of the text and image encoders, the category and the creator. The encoders are frozen models, such as CLIP, that run once at upload (See A3.5.5).
2. **The social sub-tower** reads graph signals: a graph embedding, or co-follow counts.
3. **The fusion layer** concatenates the two outputs and runs an MLP over them. It outputs the 64-number video vector v. In short, v = fuse(content(x), social(g)), where x is the content input and g is the graph input.
4. **The user tower** can mirror the split, with its own two sub-towers.

<figure class="viz" id="viz-A4-3-5-subtowers">
<svg viewBox="0 0 700 330" role="img" aria-label="The video tower split into a content sub-tower and a social sub-tower. Their outputs are concatenated and fused by an MLP into the 64-number video vector. Any weight change moves every video vector">
<defs><marker id="arr-4-3-5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g text-anchor="middle">
<text x="180" y="18" font-size="15" font-weight="700" fill="var(--ink)">Content sub-tower</text>
<text x="520" y="18" font-size="15" font-weight="700" fill="var(--ink)">Social sub-tower</text>
</g>
<g stroke-width="1.5">
<rect x="30" y="28" width="300" height="66" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="370" y="28" width="300" height="66" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="30" y="112" width="300" height="30" rx="8" fill="var(--c3)" fill-opacity="0.15" stroke="var(--c3)"/>
<rect x="370" y="112" width="300" height="30" rx="8" fill="var(--c3)" fill-opacity="0.15" stroke="var(--c3)"/>
<rect x="210" y="172" width="280" height="30" rx="8" fill="var(--c3)" fill-opacity="0.15" stroke="var(--c3)"/>
<rect x="210" y="226" width="280" height="30" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="180" y="48">text and image encoder outputs</text>
<text x="180" y="66">category, creator</text>
<text x="180" y="85" fill="var(--mute)">input fixed at upload</text>
<text x="520" y="48">graph embedding (node2vec or GNN)</text>
<text x="520" y="66">or co-follow counts</text>
<text x="520" y="85" fill="var(--mute)">input changes daily</text>
<text x="180" y="132">MLP: 32 numbers (size illustrative)</text>
<text x="520" y="132">MLP: 32 numbers (size illustrative)</text>
<text x="350" y="192">fusion: concatenate, then MLP</text>
<text x="350" y="246" font-size="14">64 numbers: the video vector v</text>
<text x="350" y="284">Weights are in the orange boxes. A change to any of them moves v for all 3B videos.</text>
<text x="350" y="306">So the team re-embeds every video, rebuilds the index,</text>
<text x="350" y="324">and deploys the user tower that was trained with this video tower.</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-4-3-5)">
<path d="M180 94 V108"/><path d="M520 94 V108"/>
<path d="M180 142 L300 169"/><path d="M520 142 L400 169"/>
<path d="M350 202 V222"/>
</g>
</svg>
<figcaption>Each sub-tower reads one kind of input. The inputs refresh at different rates, but the weights in the orange boxes all feed one vector.</figcaption>
</figure>

**Why split the tower.** Two reasons are given.

1. Each sub-tower learns its own similarity. The content sub-tower learns "looks and reads alike". The social sub-tower learns "followed by the same people". In one shared MLP the stronger signal can dominate the weaker one. No measured number supports the size of this effect.
2. The inputs refresh at different rates. The content input is fixed at upload, and the graph changes daily.

The second reason suggests a plan: retrain the content sub-tower weekly or monthly, and the social sub-tower daily. A small example shows why that plan fails.

> EXAMPLE: Video vectors of 2 numbers. Position 1 is the content sub-tower's output, and position 2 is the social sub-tower's output. The fusion here only places them side by side, to keep the arithmetic small. The user vector is u = (1.0, 0.5).
>
> | Video | v | Score u . v |
> |---|---|---|
> | A | (0.9, 0.8) | 0.9 + 0.40 = 1.30 |
> | B | (0.2, 0.9) | 0.2 + 0.45 = 0.65 |
> | C | (0.8, 0.1) | 0.8 + 0.05 = 0.85 |
>
> The order is A, C, B.

Now three things can happen overnight.

1. **B's co-follow count is recomputed.** The social sub-tower keeps its weights and now outputs 0.5 for B. So B = (0.2, 0.5), and its score is 0.2 + 0.25 = 0.45. The weights did not change, so position 2 keeps its meaning, and the old user vector still matches it. This is a recompute, and it is allowed.
2. **The social sub-tower is retrained, and the user tower is not.** A retrain can move the outputs in any direction. The simplest case flips their sign: A = (0.9, -0.8), B = (0.2, -0.9), C = (0.8, -0.1). The old user vector scores A 0.9 - 0.40 = 0.50, B 0.2 - 0.45 = -0.25 and C 0.8 - 0.05 = 0.75. The order becomes C, A, B. Nothing raises an error.
3. **Both towers are retrained together.** The new user tower learns u = (1.0, -0.5). The scores are 1.30, 0.65 and 0.85 again, in the order A, C, B.

**The rule.** The score is u . v, with v = fuse(content(x), social(g)). A change to the weights of either sub-tower or of the fusion layer changes v for every video. So every such change needs a re-embed of all 3B videos, an index rebuild, and a user tower trained against that video tower (See A4.6.6). Inputs may refresh on their own schedules. Weights may not.

| Refresh | Allowed without a retrain? | Why |
|---|---|---|
| Frozen encoder outputs, such as CLIP | yes | computed once at upload, and they never change |
| Co-follow counts, recomputed daily | yes | the input keeps its meaning; the video vector is recomputed with the current weights |
| Graph embeddings from a frozen inductive GNN, run on the new graph | yes | same weights, new inputs: a recompute |
| Graph embeddings from a retrained GNN or node2vec | no | a retrain moves them to a new space, which the social sub-tower was not trained on |
| Sub-tower or fusion weights | no | moves every video vector, as in case 2 |

**What goes wrong.** The daily social retrain moves all 3 billion video vectors. If the user tower is not retrained with it, every query is compared with video vectors from a space that the user tower was not trained on. Retrieval then returns wrong neighbours, and every component runs without an error.

**The alternative: two retrieval channels.** A content two-tower model and a social two-tower model each get their own user tower and index. A quota merge then combines their candidates (See A4.7.3). Each model keeps its own space, so each can retrain on its own schedule. The cost is two indexes, two user-tower runs per request, and no learned combination of the two signals before ranking.

> WEAK: The input of a tower and its output are easy to treat as one thing. Asked how often the video inputs refresh, one answer was "for content it will be updated every online training". The content input never changes after upload. The video vector, the tower's output, changes at every retrain, because the weights change. The same distinction decides the table above: a new input is a recompute, and new weights are a retrain.

> KEY: Splitting the video tower into content and social sub-towers is allowed. Their inputs may refresh at different rates. Their weights all feed one vector, so any weight change means re-embedding every video, rebuilding the index, and retraining the user tower with it.

**Same pattern elsewhere.** The ranker can read a graph embedding as a feature (See A3.1.3). A retrain of node2vec or the GNN moves those embeddings to a new space. So the ranker must read the version it was trained with. The general principle: a model that reads another model's output depends on that model's version.

#### Check yourself

1. Use the example above. Walk through what happens to the scores of A, B and C when only the social sub-tower is retrained, and then when the user tower is retrained with it. Why does case 1, the recomputed co-follow count, not cause the same problem?
2. A shop's product tower has a content sub-tower for the description and photos, and a social sub-tower for "bought by the same people" counts. The team plans to retrain the social sub-tower nightly and the content sub-tower monthly. What goes wrong, and what can refresh nightly instead?
3. Which of these needs the full retrain, with a re-embed, a rebuild and a matching user tower? (a) Co-follow counts recomputed for today's graph. (b) node2vec retrained on today's graph. (c) A frozen inductive GNN run on today's graph. (d) The CLIP output for a new upload.

<details><summary>Answers</summary>

1. With the flipped social outputs, the old user vector (1.0, 0.5) scores A 0.50, B -0.25 and C 0.75. So C moves above A. With the retrained user vector (1.0, -0.5), the scores return to 1.30, 0.65 and 0.85. In case 1 the weights did not change, so position 2 still means "followed by the same people". Only B's input changed, so only B's score changed, to 0.45.
2. A nightly retrain of the social sub-tower changes its weights, so every product vector moves. Unless the user tower is retrained with it and the index is rebuilt, queries meet product vectors from a space they were not trained on. They get wrong neighbours with no error. Nightly, the team can recompute the counts and recompute the product vectors with the current weights. Or it can retrain the whole model, both towers together, and rebuild the index. Or it can run two separate channels with their own indexes.
3. Only (b). A retrained node2vec moves the graph embeddings to a new space, which the social sub-tower was not trained on. (a) and (c) are new inputs read by unchanged weights, so they are recomputes. (d) is computed once at upload and never changes.

</details>

*Source: core A4.3 (Splitting the Item Tower into Content and Social Sub-Towers); core A4.6 (Recompute vs Retrain); core A3.1 (Account, User x Item, Tag, Social and Model-Output Features); review R01 #4, R02 #47; weakness 03 (Item content features vs item embedding).*

#### What to remember

- The two-tower model adds side features on both towers, so a new video gets a vector at upload. It costs a more involved training, a space that no later stage can repair, and vectors nobody can read.
- Each tower is an embedding lookup followed by MLP layers and outputs 64 numbers. The score is the dot product of the two outputs.
- The video tower never reads the user, so all 3 billion video vectors are computed offline and indexed. The user tower runs on every request, in about 5ms, on the newest history.
- The watch history is the last 5 video IDs, looked up in the shared item embedding table and mean-pooled into 64 numbers. Mean pooling loses order, and production keeps it.
- The dot product is a cross of 64 user-video products. The table of all scores has rank at most 64, and training fits one such table to the clicks.
- The test for any change: can the video vector still be computed without the user? `u^T W v` adds nothing, and `MLP(concat(u, v))` breaks the index.
- Content and social sub-towers may refresh their inputs on different schedules. Any weight change moves every video vector, so it needs a re-embed, an index rebuild and a matching user tower.

## A4.4 Training the two-tower model: InfoNCE

A4.3 built the two towers. This module trains them. How is the two-tower model trained so that it can score 3 billion videos that it never saw as classes? Retrieval must score any of those videos (See A1.2.1), and most of them never appear in training. So its loss must teach a rule that also holds for unseen videos. The module builds that loss, InfoNCE. Then it covers where the negatives come from, the correction for popular videos, and the temperature: what it does, why retrieval must tune it, and how to tell it apart from the learning rate. It ends by comparing InfoNCE with the other losses. Hard negatives get their own module next (See A4.5).

**Builds on:** the two towers (See A4.3), and the positives and negatives that retrieval trains on (See A2.2.4).

### A4.4.1 Why contrastive loss and not cross-entropy


**The question.** Retrieval must score any video in a catalog of 3 billion. Why can't a classification loss train a model for that job, and why can a contrastive loss?

> EXAMPLE: A small training log holds clicks on three videos: 5-minute pasta, baking bread and a guitar lesson. Tomorrow a creator uploads a fourth video, a salad recipe. A cooking fan opens the app. Can each model score the salad video?

| | Classifier (cross-entropy) | Two-tower model (contrastive loss) |
|---|---|---|
| Outputs | one output per class, each with its own row of weights. Here: pasta, baking, guitar | no output per video. The item tower turns any video's features (title, category, creator) into 64 numbers |
| Score | the output for that class, through a softmax | the dot product of the user's 64 numbers and the video's 64 numbers |
| What training learns | a class identity: which users click each training video | one scoring rule for all videos: clicked videos score above random ones |
| The salad video | no row, so no score, however well it fits | goes through the item tower, gets 64 numbers and a score |
| At scale | trained on 1 million videos, K = 1 million outputs. 99.97% of the 3-billion catalog has no score | every video gets a score |

<figure class="viz" id="viz-A4-4-1-classes">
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
- **Both losses end in a softmax.** Both take -log of the right answer's probability. Cross-entropy's softmax runs over a fixed list of K classes. The contrastive softmax runs over the positive and this example's negatives, so the list changes every batch (See A4.4.6). The contrastive loss used here is InfoNCE (See A4.4.2).
- **Negatives are noise, not "unseen".** The negatives are real videos: usually the ones other users in the same batch clicked (See A4.4.3). So they are seen in training. The loss treats each one as noise, a random draw from the catalog, never as a class to remember. At serving, a random video is also noise for this user, so the rule learned in training is the rule needed at serving.
- **What goes wrong with a classifier.** It leaves 2,999 million of the 3 billion videos without a score, and every new upload too. So it could never retrieve a video that arrived after training.

**Same idea elsewhere.** CLIP matches images to captions with two towers, in-batch negatives and a temperature-scaled softmax (See A3.5.2). An online store gives a new product a vector from its title, category and brand, before any sales (See A4.8.2). A huge or growing set of answers needs shared towers, not one output per answer.

#### Check yourself

1. Why can't a classifier trained on 1 million videos score a video uploaded today, and how does the two-tower model score it?
2. A job site trains on applications to 50,000 job ads, and new ads are posted every hour. A teammate proposes one output per ad. What fails, and what do you propose?

<details><summary>Answers</summary>

1. The classifier has one output per training video, and the new video has none. The two-tower model's item tower turns the new video's title, category and creator into 64 numbers, and the dot product with the user gives a score. InfoNCE trained the rule "clicked above random", which applies to the new video too.
2. Ads posted after training have no output, so they can never be recommended. Use two towers with a contrastive loss: the ad tower turns any ad's title, company and location into a vector, so a new ad gets a score at once.

</details>

*Source: core A4.4 (Cross-Entropy vs Contrastive Loss; Precision on the Wording: "Noise," Not "Unseen"); core A4.4 (Architecture; Why Temperature Matters Here But Not in Classification); core A3.5 (CLIP-Text and CLIP-Image); qa Q21, Q28; review R01 #17.*

### A4.4.2 The InfoNCE loss


**The question.** What exactly does InfoNCE compute for one user? And why can't the model lower it by giving every video a high score?

InfoNCE is -log of the positive's share in one softmax over the positive and the negatives:

```
L = -log( exp(sim(u, i+)/T) / [ exp(sim(u, i+)/T) + sum_j exp(sim(u, i-_j)/T) ] )
```

- `u`: the user's embedding, 64 numbers from the user tower.
- `i+`: the positive, the video the user interacted with. `i-_j`: the negatives, j = 1 to N.
- `sim(u, i)`: cosine similarity, between -1 and 1. Both lists are L2-normalized to length 1, so it equals the dot product (See B1.3.1).
- `T`: the temperature, a fixed number that divides every score (See A4.4.5).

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
- **The push on each negative equals its share** (the gradient on its logit, See B1.1.1): 0.242 on baking, 0.089 on guitar, 0.012 on football. Every step pushes every negative down and pulls the positive up. The pushes are uneven: baking, the highest-scoring negative, gets 20 times the push on football. They add up to 0.343 = 1 - 0.657.

**Why the model doesn't collapse** (give every video a high score, so scores separate nothing):

- **Every negative is pushed down at every step.** In-batch negatives are random videos (See A4.4.3), so the model learns to score random videos low. A loss with only the positive, like "make the clicked score high", has no such term.
- **Raising all scores together changes nothing.** Add 0.20 to all four scores: every logit rises by 2, every exp is multiplied by e^2 = 7.39, and the shares and the loss (0.420) stay the same. A softmax ignores a shift that is the same for every logit. With one common score for all four videos, the loss is log(4) = 1.386, whatever that score is.

<figure class="viz" id="viz-A4-4-2-row">
<div class="ctl"><span><label for="p222">Positive's score</label> <input type="range" id="p222" min="0" max="6" step="1" value="3"> <output id="po222"></output></span><span><label for="s222">Added to every score</label> <input type="range" id="s222" min="0" max="6" step="1" value="2"> <output id="so222"></output></span></div>
<svg viewBox="0 0 700 236" role="img" aria-label="Scores, softmax shares and loss for user U1's row of four videos at T = 0.1"></svg>
<figcaption>User U1's row at T = 0.1. The first slider moves only the positive's score, and the loss changes. The second adds the same amount to all four scores, and the shares and the loss stay where they are.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-4-2-row'),svg=f.querySelector('svg'),rp=f.querySelector('#p222'),rs=f.querySelector('#s222'),op=f.querySelector('#po222'),os=f.querySelector('#so222');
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

*Source: core A4.4 (InfoNCE Loss Deep Dive; Batch Size for InfoNCE: Why the gradient is not diluted; Popularity Bias from In-Batch Negatives: Scale does not matter); qa Q24; review R02 #4.*

### A4.4.3 In-batch negatives and batch size


**The question.** Where do the negatives come from without extra cost? And what limits how large the training batch can be?

> EXAMPLE: One batch of 4 rows, each a user and the video they clicked: (U1, 5-minute pasta), (U2, baking bread), (U3, guitar lesson), (U4, football highlights). For U1, the other three videos are the negatives of A4.4.2.

<figure class="viz" id="viz-A4-4-3-batch">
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
<g font-size="13" fill="var(--ink)"><text x="556" y="72">row U1: one softmax</text><text x="556" y="90">over 4 videos (A4.4.2)</text>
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
| Softmax and loss | the 4 scores in one row | 1 loss per row (as in A4.4.2) |
| Batch loss | 4 row losses | their mean: 1 number, whose gradient drives the update (See B1.1.1) |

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

<figure class="viz" id="viz-A4-4-3-mass">
<div class="ctl"><label for="b223">Batch size</label><input type="range" id="b223" min="0" max="4" step="1" value="2"><output id="o223"></output></div>
<svg viewBox="0 0 700 290" role="img" aria-label="How one row's softmax splits between the positive and the negatives at the chosen batch size, at initialization and after some training"></svg>
<figcaption>Illustration with chosen scores: the positive scores 0.5, the negatives are spread evenly from -0.3 to 0.3, and T = 0.07. Move the slider. The push on all negatives together grows toward 1 but never passes it, and most of it always goes to the highest-scoring negatives.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-4-3-mass'),svg=f.querySelector('svg'),r=f.querySelector('#b223'),o=f.querySelector('#o223');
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
| False negatives | an in-batch video the user would have liked, labelled negative. "Not clicked" usually means "never shown" (See A2.2.4). A larger batch holds more of them, and the loss still pushes them down |
| Cost per unit gain | each retrain must finish inside a 6-12 hour window, over 3 billion videos (See A8.5.3) |
| Re-tuning | the learning rate and the temperature both need re-tuning when the batch changes (See B1.6.2) |

**This system's band: batch 128-256.** It is a budget decision, not a limit of InfoNCE.

```
Batch 32-128:    adding negatives clearly improves recall
Batch 128-256:   diminishing return per unit of cost
Batch 256+:      gain per unit of cost flattens for this system's budget
```

**Moving to batch 1,024: three costs grow.**

- More false negatives in every row.
- GPU memory and epoch time: roughly 2x the memory, for minimal gain past 512.
- Fewer updates per epoch. Doubling the batch halves the steps, and each step stays about the same size (the update averages the gradient). So re-tune the learning rate. The usual scaling rules don't transfer, because a larger batch also changes the loss itself (See B1.6.2).

> FIXED: Earlier versions explained the batch limit by "gradient dilution": each negative claims 1/N, 3.2% at batch 32 and 0.4% at batch 256. That predicts batch 4,096 trains worse than 256, and it does not. They also said a larger batch takes "fewer, larger steps"; at a fixed learning rate the steps keep about the same size.

**What in-batch negatives miss.** They are mostly random videos. At serving the hard cases are similar videos the user didn't pick, like a 10-minute pasta video for someone who clicked a 5-minute one. So retrieval adds a small share of mined hard negatives (See A4.5.4).

**Same idea elsewhere.** CLIP's negatives for each image are the other captions in its batch (See A3.5.2). In any two-tower model trained on pairs, the other pairs supply the negatives for free.

#### Check yourself

1. Walk through one batch of 4 users. What do the two towers compute, what does the 4 x 4 table hold, and how many extra video encodings do the negatives cost?
2. A teammate says: "At batch 4,096 each negative gets 1/4,095 of the gradient, so the signal is too weak." What actually happens to the push?

<details><summary>Answers</summary>

1. Each tower encodes 4 items: 4 lists of 64 numbers per side. Dot products of every user with every video fill a 4 x 4 table: 4 positives on the diagonal, 12 negatives. Each row is one softmax. No extra encodings, because the negatives are the same 4 videos, reused.
2. The pushes on the negatives add up to 1 - P(positive), at most 1 at any batch size. The 1/N split holds only at initialization. After that most of the push goes to the high-scoring negatives, so the signal still reaches the hard ones.

</details>

*Source: core A4.4 (In-Batch Negatives (Efficiency Trick); Batch Size for InfoNCE: What Actually Limits It); core B1.6 (Changing the Batch Size: Adjust the Learning Rate); core A3.5 (CLIP-Text and CLIP-Image); qa Q22, Q26 (both superseded on the mechanism); review R02 #4, R02 #1, R01 #19.*

### A4.4.4 Popularity bias and the logQ correction


**The question.** In-batch negatives are other users' clicked videos. What bias does that add, and how is it removed?

> EXAMPLE: A batch of 100 rows. Video A is a hit: the positive in 50 rows, so p = 0.50. Video C is niche: the positive in 1 row, so p = 0.01. For one user u, the model gives both the same logit, 1.0.
>
> | Video | Appears in the batch | Push per appearance, exp(1.0) | Total push |
> |---|---|---|---|
> | A (hit) | 50 times | 2.72 | about 136 |
> | C (niche) | 1 time | 2.72 | about 2.7 |

**The bias**

- **Popular videos appear as negatives more often.** Each row's negatives are the other rows' positives, so A appears 50 times and C once.
- **So A is pushed 50 times harder at the same score.** Within a row each push is proportional to exp(logit) (See A4.4.2), so both get 2.72 per appearance.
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

<figure class="viz" id="viz-A4-4-4-logq">
<div class="ctl"><label for="p224">Video A is the positive in</label><input type="range" id="p224" min="0" max="6" step="1" value="6"><output id="o224"></output></div>
<svg viewBox="0 0 700 244" role="img" aria-label="Total push on video A and video C in a batch of 100, without and with the logQ correction, at the chosen popularity of A"></svg>
<figcaption>Video C stays at p = 0.01, and both videos have logit 1.0. Move the slider to change how popular A is. Without the correction, A's total push grows with its popularity. With it, both totals stay at about 272, because each push is multiplied by 1/p.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-4-4-logq'),svg=f.querySelector('svg'),r=f.querySelector('#p224'),o=f.querySelector('#o224');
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
| No correction | popular videos are under-scored. One of the training causes to check when recall is low even for warm users (See A4.10.2) |
| p counted inside the batch | rare videos are under-corrected, by 100 times for a 1-in-10,000 video |
| Correction applied at serving | rare videos are raised above popular ones: a new bias toward niche content |

Mined hard negatives get no correction, because nothing sampled them by popularity (See A4.5.4).

**Same idea elsewhere.** A RAG retriever trained on question-passage pairs: a few FAQ passages answer most questions, so they appear as negatives in most rows and get under-scored. Same fix, at training only.

#### Check yourself

1. Walk through the push on video A (p = 0.50) and video C (p = 0.01), both at logit 1.0 in a batch of 100, without and with the correction.
2. A teammate computes p_j as the video's count in the current batch divided by the batch size, "because it is easy". What goes wrong for a video with a true rate of 1 in 10,000?

<details><summary>Answers</summary>

1. Without: each push is exp(1.0) = 2.72. A appears 50 times, about 136 in total; C once, about 2.7. With: A's logit rises by 0.69 to 1.69, so 50 x 5.44 = about 272. C's rises by 4.61 to 5.61, so exp(5.61) = 272. The totals match.
2. Any batch that contains the video counts it at least once, so the estimate is at least 1/100 against a true 1/10,000. Its boost is 100 instead of 10,000, so it stays under-scored. Use the stream frequency.

</details>

*Source: core A4.4 (Popularity Bias from In-Batch Negatives: logQ Correction); core A4.10 (Diagnosing Low Recall Before Fixing It); review R01 #5, R02 #5; weakness 01 (logQ correction: stream frequency, not in-batch count).*

### A4.4.5 Temperature


**The question.** Temperature, written T, divides every score before the softmax. What does it do to the numbers, why is the default small, and what goes wrong at each end?

> EXAMPLE: One user clicked video A (the positive). B and C are negatives.
>
> | Video | Role | Score |
> |---|---|---|
> | A | positive | 0.10 |
> | B | negative | 0.05 |
> | C | negative | 0.03 |

The loss: divide every score by T, take exp, divide each by the sum to get the shares, then take -log P(A).

<figure class="viz" id="viz-A4-4-5-steps">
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

<figure class="viz" id="viz-A4-4-5-slider">
<div class="ctl"><label for="t226">T</label><input type="range" id="t226" min="0" max="9" step="1" value="3"><output id="o226"></output><span id="r226"></span></div>
<svg viewBox="0 0 640 170" role="img" aria-label="Softmax shares of the three videos at the chosen temperature"></svg>
<figcaption>Softmax shares of the three videos in the example. The scores are fixed at 0.10, 0.05 and 0.03. Only T changes.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-4-5-slider'),svg=f.querySelector('svg'),r=f.querySelector('#t226'),o=f.querySelector('#o226'),reg=f.querySelector('#r226');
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
- **How big every push is.** At T = 0.07 every push is multiplied by about 14, so pushes are about 10 times larger than at T = 1.0, although the positive's error is smaller (0.462 against 0.653). Adam divides each step by the recent gradient size, so it mostly cancels this factor (See B1.5.2).

**Why the default is small.** Similarity scores sit in a narrow band of small numbers. At T = 1.0 the softmax is almost uniform, as in the example. A small T stretches the band so the positive can stand out.

| T | What happens | Problem |
|---|---|---|
| 0.02 | very sharp: a row's loss is near 0 once its positive leads by a small margin | the loss goes flat early, and learning stops |
| 0.07 | most of the push goes to negatives close to the positive | none: smooth convergence (the default) |
| 0.5 | soft: every negative gets about the same push | slow convergence |

The usual working range is T = 0.05 to 0.10, found by experiment, not derived. To tune it, read the loss curve (See A4.4.7). Re-tune it after hard-negative mining starts (See A4.5.4).

> PITFALL: "A higher T lets the model learn from more negatives." It doesn't. The batch holds the same negatives at every T. T only changes how unequal their shares are. At a high T all negatives are treated alike, and training stalls.

#### Check yourself

1. Use the scores 0.10, 0.05 and 0.03. Why is P(A) only about 35% at T = 1.0, and what does dividing by 0.07 change?
2. A teammate wants to raise T "so the model learns from more negatives". What happens to the number of negatives, and to training?

<details><summary>Answers</summary>

1. The scores differ by only 0.05 and 0.07, and exp of a number near 0 is close to 1. So the exps (1.105, 1.051, 1.030) are nearly equal, and A gets 0.347. Dividing by 0.07 multiplies every score by about 14, the exps become 4.17, 2.04 and 1.54, and A's share rises to 0.538.
2. The number doesn't change: the batch is the same. Their shares become more equal, so hard and easy negatives get the same push, and training slows, as in the T = 0.5 row.

</details>

*Source: core A4.4 (Temperature Parameter); core A4.5 (Adding Mined Hard Negatives: the Mechanics).*

### A4.4.6 Why temperature must be tuned in InfoNCE


**The question.** The two towers train with InfoNCE (See A4.4.2). Why must its temperature be tuned for retrieval? An ordinary classifier does not tune one during training.

> EXAMPLE: One row of a batch. The user clicked video A, so A is the positive. Videos B and C are other rows' clicks, so they are in-batch negatives. The towers give these scores:
>
> | Video | Role | Score s = u . v |
> |---|---|---|
> | A | positive | 0.10 |
> | B | negative | 0.05 |
> | C | negative | 0.03 |

InfoNCE was built in A4.4.2. For one row it reads:

```
L = -log( exp(s_pos/T) / sum_j exp(s_j/T) )      # j runs over the positive and every negative in the row
s_j = u . v_j                                     # the user vector times video j's vector
```

T is the temperature, 0.07 by default. For a batch of B rows, the loss works in five steps.

1. The towers embed the B users and the B clicked videos.
2. For each row, the loss computes B scores: the user's dot product with every video in the batch. One is the positive. The other B - 1 are in-batch negatives.
3. It divides every score by T, takes exp of each, and divides each exp by their sum. This is a softmax, and it gives each video's share. In the example at T = 0.07, the shares are 0.538, 0.264 and 0.198 (See A4.4.5).
4. The row's loss is -log of the positive's share: -log(0.538) = 0.62. The batch loss is the average over the B rows.
5. Backpropagation then raises the positive's score and lowers the negatives' scores. Most of the push goes to the negatives that score highest.

**What the model learns.** It learns an ordering principle: the positive must score above the negatives. That principle applies to any video, including videos never seen in training. A classifier trained with cross-entropy over a fixed set of classes learns the identities of those classes instead (See A4.4.1).

**Cross-entropy and InfoNCE are the same mechanism.** Both are a softmax followed by -log of the correct answer's share.

```
cross-entropy:   p_k = exp(z_k) / sum_j exp(z_j)          # z_j: the classifier's logits
InfoNCE:         p_k = exp(s_k/T) / sum_j exp(s_j/T)      # s_j: dot products
```

Cross-entropy uses an implicit T = 1. A temperature can be added to it too. That is called temperature scaling, and it is used for calibration (See A7.5.3).

**Why T is a knob here and not in classification.** The number of classes in the softmax behaves differently. A class is one of the possible answers that the softmax chooses between.

| | Classification | Contrastive retrieval |
|---|---|---|
| Classes in the softmax | fixed, for example 1,000 categories | the number of negatives + 1 (the positive) |
| Example | 1,000 in every run | 256 at batch size 256; 356 with 100 shared mined negatives added |
| Changes with | nothing, because the architecture is rigid | the batch size and hard-negative mining |
| Softmax sharpness | stable across runs | shifts whenever the negative count shifts |
| Knob to tune | the learning rate | the temperature |

The sharpness that worked before no longer fits once the negatives change. So T must be tuned again. Tune it by reading the loss curve. A plateau early means T is too low, and slow convergence means T is too high (See A4.4.5, A4.4.7). The working range is T = 0.05 to 0.10.

**The rule.** InfoNCE and cross-entropy share one softmax. In InfoNCE the class count moves with the batch and the mining, so T is retuned whenever the negatives change.

**What goes wrong.** A T that is not retuned can stop fitting the new negatives. Mined hard negatives are one example. They score high, so at a low T almost all of a row's share can go to one of them. Then the updates become spiky (See A4.5.4).

> PITFALL: Do not assume a direction, such as "a larger batch needs a lower T". No such rule is established. More negatives also include more false negatives: videos the user would have liked. Practitioners often raise T so that those are not pushed away too hard. The rule that holds: when the number or the kind of negatives changes, tune T again.

> KEY: InfoNCE scores each row's positive against the other B - 1 videos in the batch, with a softmax at temperature T (default 0.07). Cross-entropy is the same softmax with a fixed number of classes and an implicit T = 1. In InfoNCE the number of classes is the negatives + 1. So T is tuned again whenever the batch size or the mining changes.

**Same pattern elsewhere.** CLIP is an image-text model. It is trained with the same setup as this two-tower model: two towers, in-batch negatives and a temperature (See A3.5.2). Each image is matched to its own caption against the other captions in the batch. So its class count per row is also its batch size. The general principle: with in-batch negatives, the batch size sets the number of classes. So a change of batch size changes the softmax, and the temperature must be tuned with it.

#### Check yourself

1. Walk through one row of the loss at batch size 4. How many scores does the row have, and which one is the positive? What does T do, and what is the loss when the positive's share is 0.538?
2. One team trains an image-caption model with a contrastive loss and moves from batch size 512 to 2,048. Another team trains a 1,000-class image classifier and doubles its batch size. Which team should expect to retune temperature, and why?
3. A teammate adds 100 shared mined negatives and lowers T, "because more negatives need a sharper softmax". What is wrong with the reasoning, and what should the teammate do?

<details><summary>Answers</summary>

1. The row has 4 scores: the user's dot product with each of the 4 videos in the batch. The user's own clicked video is the positive, and the other 3 are in-batch negatives. T divides every score before the softmax, so a small T stretches small differences between scores. The loss is -log(0.538) = 0.62.
2. The image-caption team. Its class count per row is the batch size, so it grows from 512 to 2,048, and the softmax sharpness shifts. The classifier always has 1,000 classes, so its softmax does not change with the batch size. It tunes the learning rate instead.
3. No direction is established for "more negatives". More negatives also bring more false negatives, and practitioners often raise T for that reason. Mined negatives also score high. So at a low T, one of them can take most of a row's share and make the updates spiky. The teammate should retune T from the loss curve after adding the negatives, in whichever direction the curve indicates.

</details>

*Source: core A4.4 (Training; Why Temperature Matters Here But Not in Classification); core A4.4 (Cross-Entropy vs Contrastive Loss; InfoNCE Loss Deep Dive; Temperature Parameter); core A3.5 (CLIP's objective); qa Q52.*

### A4.4.7 Temperature or learning rate: which to adjust


**The question.** A retrieval training run stops improving. Is the temperature wrong, or the learning rate? The fixes differ, so a wrong guess wastes a full training run.

Two curves decide it: the training loss and the validation recall. The learning rate sets the size of each update step (See B1.1.1). Validation recall is Recall@100 on held-out data: the share of the videos users engaged with that appear in the model's top 100 (See A7.3.2).

> EXAMPLE: A retrieval model trains with InfoNCE. From epoch 5 on, validation recall stays at 0.77. The training loss keeps decreasing smoothly. Temperature or learning rate?

1. **Read the loss shape.** Bouncing up and down points to the learning rate. This curve is smooth, so the learning rate is not too high.
2. **Compare recall with the loss.** Recall stopped at 0.77 while the loss still decreases: the sign of a temperature that is too low.
3. **Fix.** Raise T, for example from 0.02 to 0.07, and retrain.

| What the curves show | Cause | Why | Fix |
|---|---|---|---|
| The loss oscillates | learning rate too high | each step overshoots the low point of the loss, so it goes down, up, down (See B1.6.2) | lower the learning rate, for example halve it |
| The loss is smooth, then flat | temperature too low | the softmax is so sharp that a row's loss is near 0 once the positive leads a little. In the example of A4.4.5, a lead of 0.05 gives the positive 90% at T = 0.02, a loss of 0.11. Most rows stop contributing | raise T |
| Recall stops before the loss does | temperature too low | the loss reads score values, recall only which videos are in the top 100 (See A7.3.1). At a very low T most push goes to the top-scoring negatives, some of them false negatives (See A4.4.6). Pushing those down lowers the loss without changing the top 100 | raise T |
| Both improve, but slowly | temperature too high, or learning rate too low | a high T spreads the push evenly; a low learning rate makes every step small. Both give a smooth, slow curve | lower T first, then raise the learning rate if needed |

<figure class="viz" id="viz-A4-4-7-curves">
<div class="ctl"><button type="button" data-case="1">Loss oscillates</button><button type="button" data-case="2">Loss smooth, then flat</button><button type="button" data-case="3">Recall flat, loss decreasing</button><button type="button" data-case="4">Both improve slowly</button></div>
<svg viewBox="0 0 720 306" role="img" aria-label="Illustration: training loss and validation recall over 20 epochs for the chosen case, with the diagnosis and the fix"></svg>
<figcaption>Illustration: the curves are drawn to show the shape of each case. They are not measured. Pick a case to see both curves and what they point to. Case 3 is the example in the text.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-4-7-curves'),svg=f.querySelector('svg');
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
- **Tune T first.** Its useful values lie between 0.05 and 0.10 (See A4.4.5), a smaller search than the learning rate, so it costs fewer runs.
- **After a batch-size change, re-tune both.** A larger batch adds negatives, so it changes the loss itself (See A4.4.3).
- **Temperature can't balance tasks.** It works inside one softmax, so in multi-task training task weights do that job (See A5.4.7).

> FIXED: An earlier version read slow, steady improvement in validation recall as a learning rate that is too high. Too high a learning rate shows up as oscillation. Slow, smooth progress means T is too high or the learning rate is too low.

**Same idea elsewhere.** A RAG retriever trained with InfoNCE on question-passage pairs has the same two knobs, and its curves read the same way. Temperature acts inside the loss, the learning rate on the update step, so they give different curve shapes.

#### Check yourself

1. A run's loss decreases smoothly, then plateaus at epoch 5, and validation recall plateaus at the same time. Which knob, in which direction, and why not the other one?
2. Loss and recall both still improve at epoch 20, but slowly. A teammate says: "The learning rate is too high." What is wrong, and what do you try first?

<details><summary>Answers</summary>

1. Temperature, raised (for example 0.02 to 0.07). Too high a learning rate makes the loss oscillate, and this curve is smooth. A smooth loss that goes flat early is the sign of a T that is too low.
2. Too high a learning rate makes the loss oscillate, and these curves are smooth and slow. That means T too high or a learning rate too low. Try T first, lowering it into 0.05 to 0.10, because its search space is smaller.

</details>

*Source: core A4.4 (Temperature vs Learning Rate (Diagnostic Framework); Temperature Parameter); core B1.6 (Learning Rate Scheduling; Changing the Batch Size: Adjust the Learning Rate); core A7.3 (What Each Metric Reads); qa Q23, Q47.*

### A4.4.8 InfoNCE, sampled softmax, BCE and triplet loss compared

**The question.** Retrieval trains with InfoNCE. Other common losses are the sampled softmax, BCE, triplet loss and BPR. What does each one compare? And why does retrieval use InfoNCE while the ranker's heads use BCE?

The losses differ in what one loss term compares. InfoNCE compares the positive against many negatives, and it is a sampled softmax. BCE compares one row against its 0 or 1 label. Triplet loss and BPR compare the positive against one negative. Retrieval needs many negatives per row, so it uses InfoNCE. The ranker's blend needs probabilities, so its heads use BCE.

> EXAMPLE: User U1's row from A4.4.2: 5-minute pasta 0.30 (the positive), baking bread 0.20, guitar lesson 0.10, football highlights -0.10. The margin of 0.15 is an illustrative value.
>
> | Loss | What one term compares | Value on U1's row |
> |---|---|---|
> | InfoNCE at T = 0.1 | pasta against all three negatives | -log(0.657) = 0.420 |
> | BPR | pasta against one negative, here baking | -log sigmoid(0.30 - 0.20) = 0.644 |
> | Triplet, margin 0.15 | pasta against one negative per term | baking: max(0, 0.15 - 0.10) = 0.05. Guitar and football: 0 |
> | BCE | one impression against its label | a head predicts 0.7 for a clicked impression: -log(0.7) = 0.357 |

**What each loss does, step by step.**

1. **InfoNCE is a sampled softmax.** A full softmax would compare the positive with all 3 billion videos, and that cannot be computed for every row. A sampled softmax is softmax cross-entropy over a sample: the positive plus some sampled negatives. InfoNCE is exactly that (See A4.4.2). With the logQ correction, the sampled softmax approximates the full softmax over the whole catalog (See A4.4.4). Without it, the estimate is biased against popular videos. In U1's row every negative is pushed down, by its share: 0.242, 0.089 and 0.012.
2. **BCE scores each row alone.** The model outputs p = sigmoid(s) for one impression, and the loss compares p with the label. A clicked impression at p = 0.7 costs -log(0.7) = 0.357. A skipped one at p = 0.7 costs -log(0.3) = 1.204. Trained at the true positive rate, p is a calibrated probability (See A7.5.3). The ranker needs this, because its serving blend adds the heads' probabilities: 0.5 x p_ctr + 0.3 x p_watch + 0.2 x (1 - P(none)) (See A5.5.1). BCE compares no candidates with each other, and it needs a labelled row for every impression.
3. **Triplet loss compares the positive with one negative, up to a margin.** One term is max(0, margin - s_pos + s_neg). The margin is the gap by which the positive must lead. While the gap is below the margin, each step pushes the negative down. Once the positive leads by the margin, the term is 0, and the negative gets no push. In U1's row only baking is inside the margin, so only baking is pushed.
4. **BPR is InfoNCE with one negative at T = 1.** With one negative, the softmax share of the positive is exp(s_pos) / (exp(s_pos) + exp(s_neg)) = 1 / (1 + exp(s_neg - s_pos)). That is sigmoid(s_pos - s_neg). So BPR's loss is -log sigmoid(s_pos - s_neg). For pasta against baking, both forms give 0.644. The push on the negative is sigmoid(s_neg - s_pos). It decreases as the gap grows, and it never reaches 0.

<figure class="viz" id="viz-A4-4-8-gap">
<div class="ctl"><label for="g448">Gap: positive's score - negative's score</label><input type="range" id="g448" min="0" max="24" step="1" value="10"><output id="og448"></output></div>
<svg viewBox="0 0 700 330" role="img" aria-label="The push on one negative against the gap between the positive's score and the negative's score, for triplet loss with a margin of 0.15 and for BPR"></svg>
<figcaption>Move the gap. Triplet loss pushes the negative with a constant amount until the positive leads by the margin, and then stops. BPR's push decreases with the gap and never reaches 0. The margin of 0.15 is illustrative.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-4-8-gap'),svg=f.querySelector('svg'),r=f.querySelector('#g448'),o=f.querySelector('#og448');
const M=0.15,X0=70,X1=670,Y0=210,H=170,X=g=>X0+(g+0.4)*500,Y=p=>Y0-p*H,sig=z=>1/(1+Math.exp(-z));
const T=(x,y,s,c,a)=>`<text x="${x}" y="${y}" fill="${c||'var(--ink)'}" font-size="14"${a?` text-anchor="${a}"`:''}>${s}</text>`;
const draw=()=>{const g=Math.round((-0.4+0.05*(+r.value))*100)/100;o.textContent=g.toFixed(2);
const bp=sig(-g),bl=-Math.log(sig(g)),tl=Math.max(0,M-g),tp=g<M?1:0;
let h=T(8,14,'push on the negative','var(--mute)');
h+=`<line x1="${X0}" y1="${Y0}" x2="${X1}" y2="${Y0}" stroke="var(--mute)"/><line x1="${X0}" y1="${Y(1)-6}" x2="${X0}" y2="${Y0}" stroke="var(--mute)"/>`;
[0,0.5,1].forEach(p=>{h+=`<line x1="${X0}" y1="${Y(p)}" x2="${X1}" y2="${Y(p)}" stroke="var(--line)" stroke-dasharray="2 4"/>`+`<text x="${X0-8}" y="${Y(p)+5}" fill="var(--mute)" font-size="13" text-anchor="end">${p}</text>`});
[-0.4,-0.2,0,0.2,0.4,0.6,0.8].forEach(v=>{h+=`<line x1="${X(v)}" y1="${Y0}" x2="${X(v)}" y2="${Y0+5}" stroke="var(--mute)"/>`+`<text x="${X(v)}" y="${Y0+20}" fill="var(--mute)" font-size="13" text-anchor="middle">${v.toFixed(1)}</text>`});
h+=T((X0+X1)/2,Y0+40,'gap = positive score - negative score','var(--mute)','middle');
h+=`<line x1="${X(M)}" y1="${Y(1)-6}" x2="${X(M)}" y2="${Y0}" stroke="var(--mute)" stroke-dasharray="5 4"/>`+T(X(M)+6,Y(0.85),'margin 0.15','var(--mute)');
h+=`<line x1="${X(g)}" y1="${Y(1)-6}" x2="${X(g)}" y2="${Y0}" stroke="var(--c2)" stroke-opacity="0.5"/>`;
h+=`<path d="M${X(-0.4)} ${Y(1)} H${X(M)} V${Y0} H${X(0.8)}" fill="none" stroke="var(--c3)" stroke-width="3"/>`;
let d='';for(let v=-0.4;v<=0.8001;v+=0.02){d+=(d?'L':'M')+X(v).toFixed(1)+' '+Y(sig(-v)).toFixed(1)}
h+=`<path d="${d}" fill="none" stroke="var(--c1)" stroke-width="3"/>`;
h+=T(X(-0.12),Y(1)-8,'triplet','var(--c3)')+T(X(0.6),Y(sig(-0.6))-12,'BPR','var(--c1)');
h+=`<circle cx="${X(g)}" cy="${Y(tp)}" r="6" fill="var(--c3)"/><circle cx="${X(g)}" cy="${Y(bp)}" r="6" fill="var(--c1)"/>`;
h+=T(8,280,`BPR: loss -log sigmoid(${g.toFixed(2)}) = ${bl.toFixed(3)}, push ${bp.toFixed(3)}`);
h+=T(8,302,`Triplet: loss max(0, 0.15 - ${g.toFixed(2)}) = ${tl.toFixed(2)}, push ${tp}`);
h+=T(8,324,g<M?'Inside the margin: triplet pushes the negative with the full amount.':`Past the margin: triplet stops pushing. BPR still pushes ${bp.toFixed(3)}.`,'var(--c2)');
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Why the push matters for false negatives.** A false negative is a video the user would have liked that is used as a negative. Triplet loss pushes it down only until the margin is met. InfoNCE pushes every negative by its share, which never reaches 0. For example, take a row with one negative at T = 0.1. A negative 0.4 below the positive still has a share of 0.018, and at 0.6 below it has 0.0025. So triplet loss limits the harm from false negatives.

Triplet loss also has a cost. It learns slowly alone, because most random negatives already trail the positive by more than the margin, so they give no push at all. So it needs mined negatives, the videos that score close to the positive. This system uses it as an add-on for mined hard negatives (See A4.5.5). BPR has one negative per term, so it also learns slowly, and this system does not use it.

| Loss | One term | Knobs | What its score means | Where used here |
|---|---|---|---|---|
| InfoNCE (sampled softmax) | the positive against N negatives | T, N, logQ, the mix of negatives | a share within the row, not a probability | retrieval's main loss |
| BPR | the positive against one negative | the negative sampler | only differences between scores | not used |
| Triplet | the positive against one negative, up to a margin | the margin, which negatives | only differences between scores | the add-on for mined hard negatives |
| BCE | one impression against its label | the task weight or pos_weight | a calibrated probability | the ranker's heads |

**The rule.** Pick the loss by how its scores will be used. If scores only need to order videos, a loss that compares videos works, and InfoNCE compares the most negatives per row. If scores are added in a blend, use a pointwise loss such as BCE, because only its output is a probability.

**What goes wrong.** A share depends on which other videos are in the row. Add the 10-minute pasta video, scored 0.28, to U1's row. Pasta's share falls from 0.657 to 0.427, and the loss rises from 0.420 to 0.850. Nothing about U1 or pasta changed. So an InfoNCE score used as P(click) changes with the batch. Adding a constant to every score also leaves the shares unchanged (See A4.4.2). So the score has no fixed level that a blend could read.

> PITFALL: Reading an InfoNCE share as a click probability. A share of 0.657 means that pasta holds 0.657 of the softmax in this row. In a row with one more similar video, the same pasta gets 0.427. A probability needs a pointwise loss trained at the true positive rate.

> KEY: InfoNCE is a sampled softmax: the positive against many negatives, approximating the full softmax with logQ. BPR is InfoNCE with one negative at T = 1. Triplet loss stops pushing once the margin is met, so it needs mined negatives and serves as an add-on. Of the four, only BCE gives a calibrated probability, so the ranker's heads use it.

**Same pattern elsewhere.** The ranking stage has the same choice (See A5.2.3). There the losses are called pointwise, such as BCE, pairwise, such as BPR, and listwise. Pairwise and listwise scores have no fixed level, so the ranker cannot add them in its blend. So the ranker keeps pointwise heads.

#### Check yourself

1. Walk U1's row through BPR against baking and through triplet loss with a margin of 0.15. Which negatives get a push under each loss? Compare with InfoNCE at T = 0.1.
2. A job site trains its retrieval model with InfoNCE. A product manager wants to show "your chance to apply: 66%", using a job's softmax share. What is wrong? What kind of loss gives that number?
3. A video the user would have liked is used as a negative, 0.05 below the positive. What happens to it under triplet loss with a margin of 0.15, and under InfoNCE, as training goes on?

<details><summary>Answers</summary>

1. BPR against baking: the gap is 0.10, so the loss is -log sigmoid(0.10) = 0.644, and baking's push is sigmoid(-0.10) = 0.475. Triplet: baking leads by only 0.10, inside the margin, so its term is 0.05 and it is pushed. Guitar and football already trail by 0.20 and 0.40, so their terms are 0 and they get no push. InfoNCE pushes all three by their shares, 0.242, 0.089 and 0.012, in one term.
2. A share depends on which other jobs are in the row. With one more similar job in the row, the same job's share falls, as pasta's share fell from 0.657 to 0.427. Adding a constant to every score also leaves the shares unchanged, so the score has no fixed level. A probability needs a pointwise loss such as BCE, trained at the true positive rate and calibrated. In this design that is the ranker's job.
3. Under triplet loss it is pushed down until it trails the positive by 0.15. Then its term is 0, and the push stops. Under InfoNCE its push equals its share, which shrinks as it falls but never reaches 0. So InfoNCE keeps pushing a liked video down for as long as it stays in the row as a negative.

</details>

*Source: core A4.4 (InfoNCE, Sampled Softmax, BCE and Triplet Loss Compared); core A5.2 (Learning-to-Rank Losses: Pointwise, Pairwise, Listwise); core A5.5 (Scoring at Serving Time); core A4.5 (Adding Mined Hard Negatives: the Mechanics); review R02 #46.*

#### What to remember

- Cross-entropy learns one output per class, so it scores only its training classes. InfoNCE trains shared towers on a ranking rule (clicked above random), so it scores any video, new ones included.
- InfoNCE is -log of the positive's softmax share. The push on each negative equals its share, and a shift of all scores changes nothing, so only the gap between the positive and the negatives counts.
- In-batch negatives cost no extra encodings. The total push on negatives is at most 1 at any batch size and goes mostly to the high-scoring ones. So GPU memory, false negatives and cost limit the batch; 128-256 here is a budget decision.
- logQ correction: subtract log(p_j) from every logit, at training only, with p_j the stream frequency, not the count in the batch.
- T divides every score before the softmax (default 0.07, range 0.05 to 0.10). A low T sends more push to the negatives close to the positive.
- Cross-entropy is the same softmax with a fixed number of classes and an implicit T = 1. In InfoNCE the number of classes is the negatives + 1. So T is tuned again whenever the batch size or the mining changes, and no direction is established.
- Oscillation means the learning rate is too high. Smooth then flat, or recall flat while the loss falls, means T is too low. Tune T first.
- InfoNCE is a sampled softmax; BPR is InfoNCE with one negative at T = 1. Triplet loss stops pushing at the margin, so it needs mined negatives. Only BCE gives a calibrated probability, so the ranker's heads use it, and an InfoNCE share is not P(click).
