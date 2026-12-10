# 4 Retrieval stage

Retrieval cuts 3 billion videos down to about 100 candidates in about 50ms. This section explains the two-tower model, the index that searches its vectors, the other sources, and how to measure and debug recall.

**Builds on:** the funnel: retrieval's job, budget and metric (See 1.3).

**How this section fits.** Section 1 showed that no model can score 3 billion videos for every request (See 1.1.1). So a cheap first stage must cut the catalog to a short list (See 1.3.1). Section 2 taught the loss that trains this stage: InfoNCE with in-batch negatives, the logQ correction and temperature (See 2.2). Section 3 described the labels, their delays and the features (See 3.2, 3.3). This section answers one question: how does retrieval find about 100 good candidates among 3 billion videos in about 50ms? Modules 4.1 to 4.4 cover the budget, the training data, the two-tower model and its training. Module 4.5 covers the index that searches the video vectors. Modules 4.6 to 4.8 add the other retrieval sources, the family of collaborative filtering methods, and cold start. Module 4.9 shows designs beyond the two-tower model. Module 4.10 measures retrieval, and 4.11 debugs low recall. Ranking receives the 100 candidates, and it can only score what retrieval returns (See 5). So a good video that retrieval misses is lost for that request. Section 7 measures recall offline (See 7.3.2), and section 8 serves retrieval inside the latency budget (See 8).

## 4.1 Why retrieval exists and its budget

Section 1 showed that the full catalog cannot be scored for every request. This module makes that concrete for retrieval itself. Retrieval holds one vector for the user and 3 billion vectors for the videos, and it has about 50ms. The first topic computes the cost of comparing the user with every video. It then shows the approximate search that replaces this comparison. The second topic splits the 50ms into its parts and finds the part that uses most of it. The module comes first, because later choices in this section are made to fit this budget. Examples are the index type and its settings.

**Builds on:** the scale problem: why the full catalog cannot be scored per request (See 1.1).

### 4.1.1 The scale problem

**The question.** Retrieval must find the videos whose vectors best match one user's vector. Why can it not compare the user with every video in the catalog? And what does it do instead?

> EXAMPLE: One request reaches retrieval.
>
> | Quantity | Value |
> |---|---|
> | The user's vector | 64 numbers, computed for this request |
> | The video vectors | 3 billion, with 64 numbers each, computed in advance |
> | Retrieval budget | about 50ms |
> | Output | the 100 best-matching videos, sent to ranking |

The score of a video is the dot product of the user's vector with the video's vector (See 1.3.3). For two lists of 64 numbers, the dot product multiplies the numbers position by position and adds the 64 results. Call each multiplication with its addition one multiply-add.

**Exact search.** The simplest search scores every video and keeps the top 100. It is called exact search, or brute force. Its cost takes four steps to compute.

1. The search computes one dot product per video. All 3 billion videos cost 3B x 64 = 192 billion multiply-adds.
2. To multiply, the processor must first read each video's 64 numbers from memory. Each number takes 4 bytes. So one request reads 3B x 64 x 4 bytes = 768GB.
3. A CPU server reads memory at about 100GB per second. So reading 768GB takes about 7.7 seconds. Reading takes longer than the arithmetic, so the search is called memory-bandwidth bound.
4. On a CPU, exact search therefore takes about 1 to 10 seconds per request. The budget is 0.05 seconds. So exact search on a CPU is 20 to 200 times too slow.

A GPU with high-bandwidth memory (HBM) is much faster: well under a second. But it still reads all 3 billion vectors for every request. So retrieval does not use exact search. It uses a search that reads only a small part of the catalog for each request.

**Approximate search with an inverted file.** That search is approximate nearest neighbor (ANN) search. The nearest neighbors of the user are the videos whose vectors match the user's vector best. "Approximate" means the search may miss some of them. Retrieval runs it with FAISS, a library for vector search. FAISS uses an inverted file index (IVF). The figure shows the idea on 12 videos, drawn as points in 2 dimensions.

<figure class="viz" id="viz-4-1-1-ivf">
<svg viewBox="0 0 700 300" role="img" aria-label="Twelve videos in three groups with a centroid each. The search compares the user with the three centroids, opens the nearest group and scans its four videos. Video b is the second nearest video but sits in a group that is not opened, so the search misses it">
<g stroke-width="1.5">
<ellipse cx="130" cy="150" rx="62" ry="66" fill="var(--soft)" stroke="var(--line)"/>
<ellipse cx="300" cy="95" rx="62" ry="50" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<ellipse cx="300" cy="215" rx="62" ry="50" fill="var(--soft)" stroke="var(--line)"/>
</g>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="130" y="76">group 1</text>
<text x="300" y="34">group 2 (opened)</text>
<text x="300" y="288">group 3</text>
</g>
<g stroke="var(--c2)" stroke-width="2"><line x1="318" y1="152" x2="330" y2="130"/><line x1="318" y1="152" x2="270" y2="130"/></g>
<line x1="318" y1="152" x2="330" y2="185" stroke="var(--c3)" stroke-width="2" stroke-dasharray="4 3"/>
<g fill="var(--mute)"><circle cx="95" cy="110" r="6"/><circle cx="165" cy="110" r="6"/><circle cx="100" cy="190" r="6"/><circle cx="160" cy="190" r="6"/><circle cx="270" cy="185" r="6"/><circle cx="265" cy="250" r="6"/><circle cx="335" cy="240" r="6"/></g>
<g fill="var(--panel)" stroke="var(--c2)" stroke-width="2"><circle cx="265" cy="60" r="6"/><circle cx="335" cy="60" r="6"/></g>
<g fill="var(--c2)"><circle cx="330" cy="130" r="6"/><circle cx="270" cy="130" r="6"/></g>
<circle cx="330" cy="185" r="6" fill="var(--c3)"/>
<g fill="var(--panel)" stroke="var(--ink)" stroke-width="1.5"><rect x="125" y="145" width="10" height="10"/><rect x="295" y="90" width="10" height="10"/><rect x="295" y="210" width="10" height="10"/></g>
<circle cx="318" cy="152" r="6" fill="var(--c1)"/>
<g font-size="14" fill="var(--ink)">
<text x="330" y="157">user</text>
<text x="330" y="119" text-anchor="middle">a</text>
<text x="330" y="207" text-anchor="middle">b</text>
<text x="270" y="119" text-anchor="middle">c</text>
</g>
<g font-size="14" fill="var(--ink)">
<text x="400" y="40">1. Offline, k-means makes 3 groups.</text>
<text x="420" y="60">Each has a centroid (square).</text>
<text x="400" y="90">2. The search compares the user</text>
<text x="420" y="110">with the 3 centroids only.</text>
<text x="400" y="140">3. It opens the nearest group</text>
<text x="420" y="160">(shaded) and scans its 4 videos.</text>
<text x="400" y="190">4. Work: 3 + 4 = 7 comparisons,</text>
<text x="420" y="210">instead of 12.</text>
<text x="400" y="240">5. Exact top 2: a and b.</text>
<text x="420" y="260">IVF returns a and c. It misses b.</text>
<text x="420" y="280">ANN recall: 1 of 2 = 50%.</text>
</g>
</svg>
<figcaption>Twelve videos in 3 groups, as an illustration in 2 dimensions; real vectors have 64 numbers. Video b is nearer to the user than video c, but b sits in group 3, which the search does not open.</figcaption>
</figure>

The figure follows five steps.

1. Offline, a clustering algorithm called k-means splits the 12 videos into 3 groups of similar videos. Each group gets a centroid: the average of its members' vectors. A group is the region closer to its own centroid than to any other centroid. Such a region is called a Voronoi cell.
2. At request time, the search compares the user's vector with the 3 centroids only.
3. It opens the group with the nearest centroid and compares the user with the 4 videos inside. Inside an opened group the comparisons are exact.
4. The work is 3 centroid comparisons and 4 video comparisons. That is 7 in all, instead of 12.
5. The price: video b is the second-nearest video, but it sits in a group the search did not open. So the search returns a and c, and it misses b.

The production index works the same way at a much larger size.

1. Offline, flat k-means splits the 3 billion videos into 1 million groups. Flat means one level of groups, with no groups inside groups. Each group holds about 3,000 videos.
2. At request time, the search finds the 10 nearest centroids and opens those 10 groups. The number of groups (1 million) is a setting called nlist. The number of groups opened per request (10) is called nprobe (See 4.5.2).
3. It scans about 10 x 3,000 = 30,000 videos. That is 1 video in every 100,000.
4. It sends the 100 best-scoring videos it scanned to ranking.

| | Exact search | IVF search |
|---|---|---|
| Videos compared per request | 3,000,000,000 | about 30,000 |
| Multiply-adds in the scan | 192 billion | 1.92 million |
| Time | about 1-10 s on a CPU | about 40ms at the production setting |
| Result | the true top 100 by dot product | 50-70% of the true top 100 |

Finding the 10 nearest of 1 million centroids is a cost of its own. Production puts a small second index over the centroids for that step (See 4.5.3). Production also compresses each stored vector to save memory. The compression costs about 20 points of ANN recall, from about 90% to about 70% (See 4.5.4).

**ANN recall.** The last row of the table has a name. ANN recall is the share of the exact-search top 100 that the index returns for the same user vector. Suppose exact search would return 100 videos, and the index returns 60 of them plus 40 others. Then ANN recall is 60%. In production it is 50-70%. It measures only what the index loses against exact search.

> PITFALL: ANN recall and retrieval Recall@100 are different numbers with similar values. ANN recall compares the index with exact search for the same user vector, so it measures only the index. Retrieval Recall@100 is the share of the videos a user actually engaged with that reach the 100 candidates. It includes the model's errors as well as the index's. The two-tower model alone has a Recall@100 of about 50% on average and 70% for warm users (See 4.10.1). Always say which recall a number is.

**Why 50-70% is acceptable.** Retrieval and ranking have different jobs. Retrieval's job is coverage: the relevant videos must be somewhere in the 100. Ranking's job is precision: it scores all 100 with a much heavier model and puts the best first (See 5.1.1). The index makes two kinds of error, and they have different costs.

1. The index returns some videos from outside the exact top 100, like video c in the figure. Compression can also let a video in wrongly. Ranking re-scores every candidate with its own model. A weak one gets a low score, so ranking drops it.
2. The index misses some videos of the exact top 100, like video b. Compression can also push a true neighbour out of the 100. Ranking never sees these videos, so no later stage can recover them (See 8.2.2).

> FIXED: Earlier versions said "ranking filters the edge cases" and "ranking filters the compression artifacts". That is true only of the first kind of error. Ranking re-scores the videos it receives, but it cannot recover a video that the index missed.

**The rule.** The second kind of error is the real price of the approximation. The system pays it because exact search does not fit the budget. So retrieval is approximate by design. Its job is coverage, and ranking decides the exact order.

**What goes wrong.** Every setting that opens fewer groups makes the second error more common. Opening fewer groups is faster, so it looks like a free saving on a latency dashboard. It is not free: the missed videos cannot come back in any later stage (See 4.5.2, 8.2.2).

> KEY: Exact search reads all 3 billion vectors, 768GB, for every request and takes about 1-10 seconds on a CPU. IVF compares the user with the centroids, opens the 10 nearest of 1 million groups and scans about 30,000 videos. It takes about 40ms, within the 50ms budget, and returns 50-70% of the true top 100.

#### Check yourself

1. Walk through the cost of exact search for one request. Give the multiply-adds, the bytes read, and the time on a CPU at about 100GB per second. Then say what IVF changes, with its numbers.
2. An online store has 300 million products, each with a 64-number vector, and a 50ms retrieval budget. How many bytes does exact search read per request? How long does that take at 100GB per second, and how many times the budget is that?
3. A teammate reports "our retrieval recall is 60%" after measuring how many of the exact-search top 100 the index returns. Another teammate reads this as "60% of the videos users engage with reach ranking". What is wrong with the second reading?

<details><summary>Answers</summary>

1. Exact search computes 3 billion dot products of 64 numbers each: 192 billion multiply-adds. It reads 3B x 64 x 4 bytes = 768GB. At 100GB per second that takes about 7.7 seconds, inside the CPU range of about 1 to 10 seconds. That is 20 to 200 times the 50ms budget. IVF compares the user with the centroids and opens the 10 nearest of 1 million groups. It scans about 30,000 videos, 1 in 100,000, which is 1.92 million multiply-adds. It takes about 40ms at the production setting.
2. 300M x 64 x 4 bytes = 76.8GB per request. At 100GB per second that takes about 0.77 seconds. The budget is 0.05 seconds, so exact search is about 15 times too slow. The store needs an approximate index too.
3. The first number is ANN recall. It compares the index with exact search for the same user vector, so it measures only the index. The second reading describes Recall@100, which counts the videos users actually engaged with. Recall@100 also includes the model's own errors. A video the model scores low is missed by exact search too, and ANN recall cannot see that. So Recall@100 must be measured separately.

</details>

*Source: core 3.1 (The Bottleneck: 3B Videos, 50ms Latency); core 3.3 (How It Works; Algorithm Selection; Index Sizing and Parameter Tuning); core 6.3 (Latency Optimization); qa Q50, Q59, Q60; review R02 #11.*

### 4.1.2 Where the latency goes

**The question.** Retrieval has a budget of about 50ms. Which part of retrieval uses most of it?

Vector search uses most of it: 30-40ms of the 45-70ms that retrieval takes. The example lists the measured parts.

> EXAMPLE: The four parts of one retrieval request, as measured in production.
>
> | Part | What it does | Time |
> |---|---|---|
> | Vector search (FAISS) | the IVF search of 4.1.1, for the two-tower user vector | 30-40ms |
> | Item-CF lookup | reads the videos often watched together with the user's recent videos (See 4.7.3) | 5-10ms |
> | Content-based source | finds videos whose content is similar to a seed video (See 4.6.2) | 5-10ms |
> | Intra-retrieval RPC | network calls between the services inside retrieval | 5-10ms |
> | Total | | 45-70ms |

RPC stands for remote procedure call. One service asks another service, over the network, to run a function and return the result. The four parts add up in four steps.

1. Add the low ends: 30 + 5 + 5 + 5 = 45ms.
2. Add the high ends: 40 + 10 + 10 + 10 = 70ms.
3. Vector search is 30 of 45ms at the low end, which is 67%. It is 40 of 70ms at the high end, which is 57%. So it is more than half of retrieval time at either end.
4. No other part takes more than 10ms.

<figure class="viz" id="viz-4-1-2-breakdown">
<svg viewBox="0 0 700 196" role="img" aria-label="Retrieval time by part when every part runs at the low end of its range, 45ms, and at the high end, 70ms, against the 50ms budget">
<g font-size="13" fill="var(--ink)">
<rect x="150" y="10" width="14" height="14" fill="var(--c2)" fill-opacity="0.55" stroke="var(--c2)"/><text x="170" y="22">vector search</text>
<rect x="280" y="10" width="14" height="14" fill="var(--c1)" fill-opacity="0.55" stroke="var(--c1)"/><text x="300" y="22">item-CF</text>
<rect x="370" y="10" width="14" height="14" fill="var(--c3)" fill-opacity="0.55" stroke="var(--c3)"/><text x="390" y="22">content-based</text>
<rect x="500" y="10" width="14" height="14" fill="var(--c4)" fill-opacity="0.55" stroke="var(--c4)"/><text x="520" y="22">RPC</text>
</g>
<g stroke-width="1">
<rect x="150" y="58" width="210" height="34" fill="var(--c2)" fill-opacity="0.55" stroke="var(--c2)"/>
<rect x="360" y="58" width="35" height="34" fill="var(--c1)" fill-opacity="0.55" stroke="var(--c1)"/>
<rect x="395" y="58" width="35" height="34" fill="var(--c3)" fill-opacity="0.55" stroke="var(--c3)"/>
<rect x="430" y="58" width="35" height="34" fill="var(--c4)" fill-opacity="0.55" stroke="var(--c4)"/>
<rect x="150" y="112" width="280" height="34" fill="var(--c2)" fill-opacity="0.55" stroke="var(--c2)"/>
<rect x="430" y="112" width="70" height="34" fill="var(--c1)" fill-opacity="0.55" stroke="var(--c1)"/>
<rect x="500" y="112" width="70" height="34" fill="var(--c3)" fill-opacity="0.55" stroke="var(--c3)"/>
<rect x="570" y="112" width="70" height="34" fill="var(--c4)" fill-opacity="0.55" stroke="var(--c4)"/>
</g>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="255" y="80">30</text><text x="377" y="80">5</text><text x="412" y="80">5</text><text x="447" y="80">5</text>
<text x="290" y="134">40</text><text x="465" y="134">10</text><text x="535" y="134">10</text><text x="605" y="134">10</text>
</g>
<g font-size="14" fill="var(--ink)" text-anchor="end">
<text x="140" y="80">low ends: 45ms</text>
<text x="140" y="134">high ends: 70ms</text>
</g>
<line x1="500" y1="44" x2="500" y2="160" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/>
<text x="506" y="48" font-size="13" fill="var(--ink)">50ms budget</text>
<line x1="150" y1="166" x2="640" y2="166" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="150" y1="166" x2="150" y2="172"/><line x1="220" y1="166" x2="220" y2="172"/><line x1="290" y1="166" x2="290" y2="172"/><line x1="360" y1="166" x2="360" y2="172"/><line x1="430" y1="166" x2="430" y2="172"/><line x1="500" y1="166" x2="500" y2="172"/><line x1="570" y1="166" x2="570" y2="172"/><line x1="640" y1="166" x2="640" y2="172"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="150" y="188">0</text><text x="220" y="188">10</text><text x="290" y="188">20</text><text x="360" y="188">30</text><text x="430" y="188">40</text><text x="500" y="188">50</text><text x="570" y="188">60</text><text x="640" y="188">70 ms</text>
</g>
</svg>
<figcaption>Retrieval time by part, with every part at the low end of its range (top) and at the high end (bottom). Vector search is more than half of each bar. The dashed line is the 50ms budget.</figcaption>
</figure>

**Why the search uses most of the time.** The expensive part is comparing one user vector with a huge set of video vectors. Even IVF compares the user with the centroids and scans about 30,000 videos per request (See 4.1.1). Model inference is small by comparison. The user tower computes the user vector in about 5ms per request (See 8.2.2). That is about 10% of the 50ms budget. Feature fetching is not the expensive part either. So a team that speeds up the tower first is working on about 10% of the time. Meanwhile vector search holds 30-40ms.

**The budget and the slow requests.** The 50ms is a budget: the most time retrieval may take. A request whose parts all run near their low ends takes 45ms, so it fits. A request whose parts all run near their high ends takes 70ms, which is 20ms over. So the 70ms end is not spare time inside the budget. It is a slow tail, and production manages it with two tools.

1. Caching. The index is loaded into memory at startup, so the search never reads it from disk. That saves 10ms and takes retrieval from 50ms to 40ms (See 8.2.2, 8.3.2).
2. A lower nprobe. Opening fewer groups scans fewer videos, so the search is faster. The price is a lower ANN recall (See 4.5.2).

**The rule.** Vector search is the bottleneck of retrieval. Its cost comes from comparing one user vector with a catalog of 3 billion item vectors. Model inference and feature fetching are small next to it. So retrieval latency work starts with the index.

**What goes wrong.** Retrieval's budget is part of the 300ms end-to-end budget. The five stage budgets add up to 290ms (See 8.1.1). Suppose retrieval takes 60ms and every other stage uses its full budget. Then the total is exactly 300ms, with no margin. Two wrong moves come from misreading where the time goes.

- Optimizing the user tower first. It holds about 5ms, so it can save at most about 5ms.
- Returning fewer candidates. Cutting the output from 100 to 50 videos saves only about 1.6% of the search cost. The scan of 30,000 videos dominates that cost. And every video dropped is lost for the rest of the request (See 8.2.2).

The settings that change search time are nprobe and nlist, because they set how many videos are scanned (See 4.5.2).

> KEY: Vector search takes 30-40ms of the 45-70ms of retrieval, more than half at either end. The user tower takes about 5ms, about 10% of the 50ms budget. So retrieval latency work starts with the index: nprobe, nlist, and keeping the index in memory.

#### Check yourself

1. Walk through the breakdown. Give the totals at the low and the high ends, and the share of vector search at each end. Then explain why speeding up the tower comes second.
2. A product-search service has a 50ms retrieval budget. Its profile shows a query encoder at 4ms, ANN search at 35ms, a filter service at 6ms and network calls at 8ms. A teammate proposes making the encoder twice as fast. How much can that save, and where would you look first?
3. A teammate says: "Retrieval's slow requests take 70ms, so we have 20ms of headroom over the 50ms budget." What is wrong with this?

<details><summary>Answers</summary>

1. The low ends add up to 30 + 5 + 5 + 5 = 45ms. The high ends add up to 40 + 10 + 10 + 10 = 70ms. Vector search is 30/45 = 67% and 40/70 = 57%, so more than half at both ends. The user tower takes about 5ms, about 10% of the 50ms. So speeding it up can save only a few milliseconds, while the search holds six to eight times as much.
2. The total is 4 + 35 + 6 + 8 = 53ms, so the service is 3ms over budget. A twice-as-fast encoder saves 2ms, which does not close the gap. The ANN search is 35 of 53ms, about 66%, so look there first. Check how many groups each query opens, and whether the index is held in memory.
3. 70ms is 20ms over the budget. The budget is the most time retrieval may take. The five stage budgets already use 290 of the 300ms. So even 60ms in retrieval leaves no margin when the other stages use their budgets. The slow requests are a tail to manage, with caching and a lower nprobe.

</details>

*Source: core 3.1 (Latency Breakdown (Production Reality)); core 6.3 (Latency Budget and Breakdown; Latency Optimization); qa Q50, Q87.*

#### What to remember

- Exact search over 3 billion videos costs 192 billion multiply-adds and reads 768GB per request. That takes about 1-10 seconds on a CPU, 20-200 times the 50ms budget.
- IVF splits the catalog into 1 million groups of about 3,000 videos. A query opens the 10 nearest groups (nprobe 10) and scans about 30,000 videos, 1 in 100,000.
- The search takes about 40ms at the production setting, within the 50ms budget. Its ANN recall is 50-70%: the share of the exact top 100 that the index returns.
- ANN recall measures the index only. Recall@100 measures the videos users engaged with, and it includes the model's errors.
- Ranking re-scores the candidates and drops the wrong ones, but no stage recovers a video the index missed.
- Vector search is 30-40ms of the 45-70ms of retrieval. The user tower's 5ms is about 10% of the budget.
- The 50ms is a budget. Requests at 70ms exceed it, and production manages them with caching and a lower nprobe.

## 4.2 Training data for retrieval

Module 4.1 fixed what retrieval can afford when it serves a request. This module asks what the model learns from. The two-tower model trains on pairs of one user and one video. Positive pairs are pulled together, and negative pairs are pushed apart. The choice of positives and negatives decides what the model learns. The labels also become final at different times after a video is shown, and that decides when the model can retrain. The module comes before the model, because both the training objective in 4.4 and the retraining schedule follow from these choices.

### 4.2.1 Positives, negatives and label timing

**The question.** Which user-video pairs does the two-tower model learn from? Which of them are positives, and which are negatives? And how soon after a video is shown is each label known?

> EXAMPLE: One training batch of four rows. Each row is one click from the log.
>
> | Row | User | Clicked video |
> |---|---|---|
> | 1 | A | 5-minute pasta recipe |
> | 2 | B | football highlights |
> | 3 | C | guitar lesson |
> | 4 | D | vegetable soup recipe |

A positive is an observed user-video interaction, here a click. The loss pulls the user and the positive video together. That means it raises their score. A negative is a video that the loss pushes away from the user. That means it lowers their score. Retrieval takes its negatives from the batch itself, in four steps.

1. The training job reads B rows. Here B = 4. Each row's clicked video is that row's positive.
2. The user tower embeds the 4 users, and the video tower embeds the 4 videos. That is 8 tower passes.
3. For user A, the loss uses A's own video, the pasta recipe, as the positive. The other 3 rows' videos are A's negatives. They are called in-batch negatives. Each row gets B - 1 = 3 of them.
4. The loss raises A's score with the pasta recipe and lowers A's scores with the other three (See 4.4.1). It does the same for every row.

<figure class="viz" id="viz-4-2-1-batch">
<svg viewBox="0 0 700 252" role="img" aria-label="A batch of four users and their four clicked videos. Each user's own clicked video is the positive, and the other three videos are in-batch negatives. The soup video is a possible false negative for user A">
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="215" y="30">pasta (A)</text><text x="330" y="30">football (B)</text><text x="445" y="30">guitar (C)</text><text x="560" y="30">soup (D)</text>
</g>
<g font-size="14" fill="var(--ink)" text-anchor="end">
<text x="150" y="69">user A</text><text x="150" y="117">user B</text><text x="150" y="165">user C</text><text x="150" y="213">user D</text>
</g>
<g stroke-width="1.5">
<rect x="160" y="44" width="110" height="40" rx="4" fill="var(--c2)" fill-opacity="0.22" stroke="var(--c2)"/>
<rect x="275" y="44" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="390" y="44" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="505" y="44" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--c3)" stroke-width="3"/>
<rect x="160" y="92" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="275" y="92" width="110" height="40" rx="4" fill="var(--c2)" fill-opacity="0.22" stroke="var(--c2)"/>
<rect x="390" y="92" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="505" y="92" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="160" y="140" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="275" y="140" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="390" y="140" width="110" height="40" rx="4" fill="var(--c2)" fill-opacity="0.22" stroke="var(--c2)"/>
<rect x="505" y="140" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="160" y="188" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="275" y="188" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="390" y="188" width="110" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="505" y="188" width="110" height="40" rx="4" fill="var(--c2)" fill-opacity="0.22" stroke="var(--c2)"/>
</g>
<g font-size="14" text-anchor="middle">
<text x="215" y="69" fill="var(--ink)">positive</text><text x="330" y="69" fill="var(--mute)">negative</text><text x="445" y="69" fill="var(--mute)">negative</text><text x="560" y="69" fill="var(--ink)">negative?</text>
<text x="215" y="117" fill="var(--mute)">negative</text><text x="330" y="117" fill="var(--ink)">positive</text><text x="445" y="117" fill="var(--mute)">negative</text><text x="560" y="117" fill="var(--mute)">negative</text>
<text x="215" y="165" fill="var(--mute)">negative</text><text x="330" y="165" fill="var(--mute)">negative</text><text x="445" y="165" fill="var(--ink)">positive</text><text x="560" y="165" fill="var(--mute)">negative</text>
<text x="215" y="213" fill="var(--mute)">negative</text><text x="330" y="213" fill="var(--mute)">negative</text><text x="445" y="213" fill="var(--mute)">negative</text><text x="560" y="213" fill="var(--ink)">positive</text>
</g>
<text x="388" y="248" font-size="13" fill="var(--mute)" text-anchor="middle">each row: 1 positive and B - 1 = 3 in-batch negatives</text>
</svg>
<figcaption>One batch of 4 clicks. The shaded diagonal holds each row's positive, and every other cell is an in-batch negative. The cell with the thick border is user A against the soup recipe: user A never saw that video, so this negative may be wrong.</figcaption>
</figure>

**Why in-batch negatives.** They are free. The 4 videos were already embedded as positives for their own rows, so using them as negatives adds no tower passes. They are also the right kind of negative for retrieval. A random video from another row is usually of a different type: football or guitar against a pasta recipe. So pushing it away teaches broad preference: "does this user like this type of content?" Retrieval must answer exactly that question (See 4.4.2).

In-batch negatives also carry a bias. A popular video is clicked often, so it appears in many batches and is pushed away many times. The logQ correction removes that bias (See 2.2.4).

**Noisy negatives.** Look at row 1 again. The soup recipe is a negative for user A only because user D clicked it. User A never saw it. In the log, "not clicked" usually means "not shown", and that is different from "disliked". So every in-batch negative is a noisy label. User A likes cooking and might well like the soup recipe. For a random in-batch video this risk is small, because most random videos are of a different type. For a mined hard negative the risk is large. A hard negative is chosen for being close to what the user likes (See 4.4.2).

**Noisy positives.** Positives can be wrong too. An accidental click, or a click on a misleading thumbnail, enters the batch as a positive. The loss then pulls the user toward a video the user did not want. Noisy positives lower recall. So cleaning them is one of the fixes for low retrieval recall (See 4.11.3).

**When the labels arrive.** Labels become final at different times: a click after about 5 minutes, watch>30s after 5 to 30 minutes, and engagement after an hour or more. A 1 is final when the action happens. A 0 is final only when the time to act has passed (See 3.2.4).

So retrieval retrains on two schedules (See 3.2.5).

1. The online retrain runs every 6-12 hours on fresh logs. Fresh logs have incomplete labels: the newest rows have no final watch>30s or engagement label yet. So this run uses clicks only. It is a batch job, so no request waits for it.
2. The offline retrain runs weekly. It waits about 24 hours, so that the watch>30s and engagement labels in its window are complete.

The ranking model has only the weekly schedule, because it needs complete labels (See 3.2.5).

**The rule.** The two-tower model learns from clicked pairs, against the other rows' videos as negatives. Its retrain schedule follows the label delays: fast runs use clicks, and the slow run waits for complete labels.

**What goes wrong.** Training on clicks alone drifts toward clickbait. A misleading thumbnail earns clicks, and a click-only label cannot record that the user left after a few seconds. Between the weekly runs, watch time per click is the alarm. Clickbait drift makes the click rate rise and watch time per click fall (See 3.2.6). The weekly run on complete labels is the only correction for this drift. Running the online retrain more often makes the drift faster, because each run trains on the same click-only labels (See 4.5.7).

> KEY: A positive is a clicked pair. The negatives are the other rows' videos, B - 1 per row, free because they are already embedded. "Not clicked" usually means "not shown", so every negative is noisy. Fresh logs have incomplete labels, so the 6-12 hour retrain uses clicks only. The weekly retrain waits about 24 hours for complete labels.

#### Check yourself

1. Walk through a batch of 4 rows. For user A, which video is the positive and which are negatives? How many tower passes does the batch need, and why do the negatives cost nothing extra?
2. A news app trains a two-tower model on article clicks with in-batch negatives. It also wants to learn from shares, which can arrive a day after the click. It retrains every 6 hours. Which label can the 6-hour run use, and what does the app need in order to learn from shares?
3. In one batch, user A clicked a pasta recipe and user D clicked a soup recipe. Why is the soup video a poor negative for user A? Why does the same problem matter much more for mined hard negatives?

<details><summary>Answers</summary>

1. The pasta recipe is user A's positive. Football, guitar and soup, the other rows' clicks, are A's 3 in-batch negatives. The batch needs 8 tower passes: 4 users and 4 videos. The negatives cost nothing extra, because each one was already embedded as the positive of its own row.
2. The 6-hour run can use clicks only. A share can take a day, so a row from 6 hours ago with no share yet is not a true 0. The app needs a slower run that waits until the share labels are final, as the weekly offline retrain does here. Without it, the model learns only what gets clicked.
3. User A never saw the soup video, so "not clicked" does not mean "disliked". User A likes cooking and might like it, so pushing it away teaches the wrong thing. Random in-batch videos are usually of another type, so this case is rare. Mined hard negatives are chosen for being close to the user's taste, so many of them are videos like this one (See 4.4.2).

</details>

*Source: core 2.4 (Why Different Labels Per Stage); core 2.5 (Feedback Delay); core 3.2 (Training; Training Cadence); core 3.7 (Why Not: Retrieval and Ranking Need Different Negatives; What to Do Instead When Recall Is Too Low); core 1.3 (In-Batch Negatives; logQ Correction); review R01 #2, R01 #15, R02 #10.*

#### What to remember

- A positive is a clicked user-video pair. The loss raises its score.
- In-batch negatives are the other rows' clicked videos: B - 1 per row, free because they are already embedded.
- A random in-batch video is usually of a different type, so in-batch negatives teach broad preference, which is retrieval's question.
- "Not clicked" usually means "not shown", so every negative is noisy. The risk grows the closer a negative is to the user's taste.
- Noisy or accidental clicks in the positives lower recall. Cleaning them is one fix for low recall.
- Click labels are final after about 5 minutes, and the other labels much later. So the 6-12 hour retrain uses clicks only, and the weekly retrain waits about 24 hours for complete labels (See 3.2.4, 3.2.5).

## 4.3 The two-tower model

Module 4.2 described the pairs the model learns from. This module describes the model that produces the user and video vectors. It has two towers, one for users and one for videos, and each outputs 64 numbers. The design has one strict rule: the video tower must not depend on the user. That rule lets all 3 billion video vectors be computed in advance and indexed. The four topics cover the architecture and how a watch history enters the user tower. They then ask whether the model is collaborative filtering or content-based, and which user-video interactions the rule still allows.

### 4.3.1 Architecture

**The question.** How are the two towers built, and what does each one read? And why does scoring with a dot product make the index of 4.1.1 possible?

Section 1 showed the dot product on lists of 3 numbers (See 1.3.3).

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
2. **MLP layers.** A multilayer perceptron (MLP) is a stack of fully connected layers (See 2.1). It mixes the looked-up lists and the other features into one output of 64 numbers.

The shapes, step by step:

| Step | Input | Output |
|---|---|---|
| User tower: embedding lookup | user_id, country, device, and the IDs of the last 5 watched videos | one list of numbers per ID or category; 64 per watched video |
| User tower: pool and join | the 5 history lists of 64, plus the other lists and features | the history averaged into 64 numbers (See 4.3.2), joined with the rest into one list |
| User tower: MLP layers | that one list | 64 numbers |
| Video tower: lookup, join, MLP layers | video_id, text embedding, category, creator | 64 numbers |
| Dot product | 64 numbers and 64 numbers | 1 score |

**Why the dot product makes the index possible.** The score has to work for 3 billion videos in about 50ms. Four facts make that possible.

1. The video tower reads only the video's own inputs: its ID and its content. Nothing in them depends on the user. In this system the video tower reads no view or like counts either; those reach retrieval through other sources (See 4.6.2).
2. So each video's 64 numbers are the same for every user. Offline, the video tower runs once per video, and the 3 billion vectors go into the index (See 4.5).
3. At request time, the user tower runs once, on the user's live features. That takes about 5ms (See 8.2.2). So the user vector reflects the user's newest watch history.
4. The index finds the stored vectors with the largest dot product with the user vector. This task is called maximum inner product search (MIPS); inner product is another name for dot product. The system first scales every vector to length 1, so the dot product equals cosine similarity (See 4.5.1).

**Why 64 numbers.** The vectors are compact: 64 numbers per user and per video. Compact vectors keep the index small enough to serve. Even at 64 numbers, the raw video vectors take 3B x 64 x 4 bytes = 768GB. Production compresses them into an index of about 36GB (See 4.5.5).

<figure class="viz" id="viz-4-3-1-towers">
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

- **A video-tower input that depends on the user.** Suppose a teammate adds "how often this user watched this creator" to the video tower. The video vector would then differ for every user. The system would need a separate vector for every user-video pair, and the index could not be built in advance. A one-question test catches this mistake (See 4.3.4).
- **A user vector computed in advance.** Precomputing user vectors hourly would save about 4ms per request: a 1ms lookup instead of 5ms of compute. But the vector would miss everything the user did in the last hour. For a user in the middle of a session, that is the most informative hour. So this system computes the user vector on every request (See 8.2.2).

One more distinction. A video's content features never change after upload. Its vector still changes at every retrain, because the vector is the tower's output and the tower's weights change. So every retrain re-embeds all 3 billion videos and rebuilds the index, which adds about 1 hour (See 4.5.6).

> KEY: Each tower is an embedding lookup followed by MLP layers, and each outputs 64 numbers. The score is their dot product. The video tower never reads the user, so all 3 billion video vectors are computed offline and indexed. The user tower runs on every request, in about 5ms, on the newest history.

**Same pattern elsewhere.** An online store can use the same design, with a shopper tower and a product tower. Product inputs such as the title, category and price do not depend on the shopper. So every product vector can be computed in advance and indexed. The general principle: the side that is computed in advance may read only its own inputs.

#### Check yourself

1. Walk through what runs offline and what runs per request. Explain why the dot product lets the 3 billion video vectors be computed in advance.
2. A job site uses two towers: a job seeker tower and a job tower. A teammate wants the feature "distance from the seeker's home to the job" in the job tower. Can it go there? Why or why not?
3. Precomputing user vectors hourly would save about 4ms per request. Why does this system compute the user vector on every request instead?

<details><summary>Answers</summary>

1. Offline, the video tower runs once per video on its ID and content, and the 3 billion vectors are stored in the index. Per request, the user tower runs once on the live features, in about 5ms. The score is the dot product of the two vectors, and the video vector does not depend on the user. So one stored vector per video serves every user, and the index searches for the largest dot products.
2. No. The distance depends on both the seeker and the job. A job vector that used it would differ for every seeker, so it could not be computed once and indexed. The feature can be used in the ranking stage, which scores each seeker-job pair on its own (See 5).
3. An hourly vector misses everything the user did in the last hour. For a user in the middle of a session, that is the most informative hour. A saving of 4ms is small against that loss.

</details>

*Source: core 3.2 (Architecture); core 3.3 (Choosing a Similarity Metric; Index Sizing and Parameter Tuning); core 3.4 (Type 4: TTNN); core 6.3 (Latency Optimization); review R01 #4.*

### 4.3.2 Representing watch history in the user tower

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

<figure class="viz" id="viz-4-3-2-pool">
<div class="ctl"><button type="button" data-s="orig">Original order</button><button type="button" data-s="rev">Reversed order</button><button type="button" data-s="swap">One video replaced</button></div>
<svg viewBox="0 0 700 256" role="img" aria-label="Three of the 64 numbers for each of the last 5 watched videos, and their mean, for the chosen history"></svg>
<figcaption>Three of the 64 numbers for each of the 5 videos, and their mean (bottom row). Reversing the order leaves the mean unchanged. Replacing one video changes it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-3-2-pool'),svg=f.querySelector('svg');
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

The sequence model costs meaningfully more latency. No number in this knowledge base measures its gain (See 10.1.1). The end-to-end budget is 200-300ms. So production does not spend extra latency on a gain that nobody has measured. A separate number compares mean pooling with attention pooling, a weighted average with learned weights: mean pooling is about 10 times simpler and comes within 1-2% of it (See 10.1.1).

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

*Source: core 3.2 (Representing Sequence Features in the User Tower); core 8.1 (Deployment status); qa Q54.*

### 4.3.3 TTNN is an architecture, not a paradigm

**The question.** Is the two-tower model collaborative filtering, content-based retrieval, or both?

The architecture alone does not decide. The training objective decides whether the model is collaborative filtering. The input features decide whether it also uses content. Two terms first.

- **Collaborative filtering (CF)** learns from user-video interactions. Users who clicked the same videos are treated as similar, whatever the videos are about (See 1.3.3).
- **Content-based retrieval** finds videos whose content, such as the title or the category, resembles something the user liked.

> EXAMPLE: The same architecture, two towers and a dot product, in three versions.
>
> | Version | Inputs | Trained on | What it is |
> |---|---|---|---|
> | 1 | user_id; video_id | interactions (clicks) | neural CF |
> | 2 | user_id, age, country, history; video_id, text embedding, category, creator | interactions (clicks) | a hybrid of CF and content: what production deploys |
> | 3 | content features only | content similarity | content-based retrieval, not CF |

Each version learns something different, for these reasons.

1. **Version 1** reads only IDs. An ID carries no information about the video (See 4.7.1). So the only signal is which users clicked which videos. Training raises the scores of clicked pairs, so users with similar click histories end up with similar vectors. That is CF.
2. Matrix factorization (MF) also gives each user and each video one learned list of numbers, and scores a pair by their dot product. MF is linear (See 4.7.4). Version 1 adds MLP layers on top, so it is a neural generalization of MF. It is called neural CF.
3. **Version 2** is still trained on clicks, so it still learns the collaborative signal. Its feature inputs add the content signal: the text, category and creator of each video. Both signals go into the same 64 numbers. This hybrid is what production deploys.
4. **Version 3** has the same towers but is trained on content similarity instead of clicks. No interaction enters its training. So it is content-based retrieval, and not CF at all.

**The rule.** The training objective makes a model collaborative. The architecture is neutral.

**Why it matters.** The hybrid keeps a partial ability to handle cold start. A new video has an untrained video_id embedding, because nobody has interacted with it yet. Version 1 would have nothing else to go on. Version 2 still reads the new video's text, category and creator, so the video gets a usable, if weak, position (See 4.8.2). The two-tower model's Recall@100 on new videos is about 30-40%, against about 50% on average and 70% for warm users.

So calling the production model "our CF model" understates what it does. Its content inputs give new videos a position. An ID-only model gives them none.

**What goes wrong.** Treating the production model as pure CF predicts the wrong failure. It predicts that the model has nothing for new videos. In fact the model has a weak guess from content. The opposite error is to trust that guess too much. At 30-40% recall on new videos, the system still blends in other sources until interactions accumulate (See 4.8).

> KEY: The training objective makes a model collaborative, and the inputs add content. The production two-tower model is a hybrid. Its click objective gives it the collaborative signal, and the video's text, category and creator give it the content signal. The content inputs give new videos a weak but usable position.

**Same pattern elsewhere.** A store's two-tower model trained on purchases, with only shopper and product IDs, is neural CF. Adding the product title and category as inputs makes it a hybrid. So a product listed today still gets a position. Training the same towers to match product descriptions makes it content-based search. The general principle: the objective decides which signal a model learns. The inputs decide what it can use when that signal is missing.

#### Check yourself

1. Walk through why the ID-only version learns collaborative filtering. What changes when content features are added to the inputs?
2. A job site trains two towers on (job seeker, job) pairs where the seeker applied. The job tower reads the job ID, title and required skills. Is the model CF, content-based or a hybrid? What happens for a job posted five minutes ago?
3. A team trains two towers to predict whether two videos share a category, and then uses them to retrieve videos for users. Is this CF? What can it not learn?

<details><summary>Answers</summary>

1. With only IDs, the inputs say nothing about the videos, so the only signal is which users clicked which videos. Training raises the scores of clicked pairs, so users with similar clicks get similar vectors. That is CF, a neural generalization of MF. Adding content features keeps the click objective, so the collaborative signal stays. The features add a content signal into the same 64 numbers.
2. A hybrid: the objective (applications) is collaborative, and the title and skills are content. The new job's ID embedding is untrained, so its position comes from its title and skills alone. It is retrieved, weakly, for seekers whose vectors match its title and skills. This lasts until applications accumulate and a retrain learns its ID.
3. No. It is trained on content similarity, with no user interactions, so it is content-based retrieval. It cannot learn patterns that exist only in behaviour, such as the viewers of one category also watching an unrelated category.

</details>

*Source: core 3.4 (First: TTNN Is an Architecture, Not a Paradigm; Type 3: Matrix Factorization); core 3.2 (Why New Items Get Weak Embeddings); qa Q2, Q63.*

### 4.3.4 Feature crossing inside a two-tower model

**The question.** A feature cross combines a user feature with a video feature. An example is "this user likes cooking" combined with "this video is about cooking". The two towers meet only in the dot product. So which user-video crosses can a two-tower model still learn?

A two-tower model does cross user and video features: the dot product itself is a cross. The design limits two things. It limits where the crossing happens, and it limits how many independent patterns the crosses between the towers can express. That number is at most 64. The steps below show both limits.

**Step 1: the dot product is a cross.** Take the user and the cooking video from 4.3.1. Their dot product is 2x3 + 0x0 + 1x1 = 7. Suppose position 1 measures cooking. Then the term 2x3 multiplies the user's cooking interest by the video's cooking content, and that product is a feature cross. A real dot product has 64 such terms:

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

<figure class="viz" id="viz-4-3-4-rank">
<div class="ctl"><button type="button" data-n="1">1 number per vector</button><button type="button" data-n="2">2 numbers per vector</button></div>
<svg viewBox="0 0 700 240" role="img" aria-label="The table of scores between three users and three videos, when each vector has the chosen number of numbers, and how many patterns the table has"></svg>
<figcaption>Each cell is the dot product of a user's vector and a video's vector. A stronger colour means a higher score. The number of patterns in the table can never exceed the length of the vectors.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-3-4-rank'),svg=f.querySelector('svg');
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

Training fits one such table to the clicks. It finds a table of rank at most 64 that matches the clicks as well as it can. It is not guaranteed to find the best possible one. And the towers can only produce vectors that their input features allow. Ranking's cross network uses the same low-rank idea on a different table (See 5.3.5).

**Step 4: what cannot be represented.** Some crosses cannot be written as a user part times a video part. Such a cross needs both sides inside the same nonlinearity, such as one MLP layer that reads both. The dot product has no such layer. So a two-tower model cannot represent those crosses at all.

**The test for any proposed change.** Ask one question: can the video vector still be computed without knowing the user? A yes means the 3 billion video vectors can still be computed in advance and indexed. So the change is allowed. Formally, the score must stay a maximum inner product search (See 4.3.1). These options pass the test:

| Option | How it works | Note |
|---|---|---|
| Cross freely inside each tower | a DCN cross network (See 5.3.3), an FM layer that multiplies pairs of feature embeddings (See 10.3.4), or self-attention (See 10.1.2), inside the user tower or the video tower | a user feature must not meet a video feature before the dot product |
| Context features in the user tower | time of day, device, feed position | the video tower runs offline, before any request, so it cannot read context. So time_of_day x category never gets an explicit cross |
| More vectors per user | K user vectors, K index searches, results merged; MIND and ComiRec (See 4.9.1) | the score is the max over K dot products, which one dot product cannot express, so this adds real expressiveness |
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

**What does break the design.** Any nonlinearity after the two sides meet breaks it. One example is `MLP(concat(u, v))`, an MLP over the two vectors joined end to end. Another is `MLP(u * v)`, an MLP over their position-by-position products. Both need a separate MLP run for every user-video pair. So the video side can no longer be computed in advance, and the index cannot be used. Scoring 3 billion pairs per request is the naive scoring of section 1 again (See 1.1.1).

**The rule.** A two-tower model does learn user-video interactions. It limits where they happen. Crossing inside a tower is unrestricted, and crossing between the towers is limited to rank 64. A design beyond two-tower replaces or extends retrieval when that is not enough (See 4.9.1). In this system the full user-video crosses happen in ranking, which scores only 100 candidates (See 5.3.1).

> FIXED: Earlier versions said the two-tower model "only captures user-item similarity, not feature interactions". They also said a cross such as user_sport_affinity x video_sport_content is lost. That was wrong. Each of the 64 terms of the dot product multiplies a user number by a video number, so each term is a cross. Review R02 #7 corrected this, but it first said the model computes "the best rank-64 approximation" of all user-video interactions. "Best" overstated it. Training fits one rank-64 table to the clicks, with no guarantee that it is the best one.

**Same pattern elsewhere.** Ads ranking applies the same test in a different place. A decoupled sparse NN (DSNN) sorts its features by one question: does the feature belong to one side alone? User-side features are computed once per request, and ad-side features offline. Features that depend on both, such as this user's past click rate with this advertiser, are computed per ad. DSNN is a ranking design that cuts serving cost, and it has no index search. It can afford per-pair features, because ranking scores few candidates (See 5). The general principle: compute in advance everything that depends on one side only. Compute per pair only what depends on both sides.

#### Check yourself

1. Walk through why the dot product of two 64-number vectors is a feature cross. Why does the table of all user-video scores have at most 64 patterns?
2. A store's two-tower model wants the cross "this shopper's purchase rate in this product's category". How can it be added without breaking the index? Why can the same trick not be used per product?
3. One teammate proposes replacing the dot product with `MLP(concat(u, v))` to learn richer crosses. Another proposes `u^T W v` with a learned W. What happens with each?

<details><summary>Answers</summary>

1. The dot product adds 64 terms, and each term multiplies one user number by one video number. A product of a user quantity and a video quantity is a cross. In the score table, pattern k lists the k-th number of every video. Each user's row mixes the 64 patterns, with the user's 64 numbers as the amounts. So every row is built from the same 64 patterns, and the rank is at most 64.
2. Store the shopper's purchase rate for each category on the shopper side, and a category indicator on the product side. The dot product then picks out the rate for the product's category. The product side still does not depend on the shopper, so the index still works. Per product, the shopper side would need one value for every product in the catalog, which is far too many.
3. `MLP(concat(u, v))` puts both sides inside one nonlinearity, so every user-video pair needs its own MLP run. The video vectors can no longer be computed in advance, and the index cannot be used. `u^T W v` adds nothing. The user tower's last linear layer can absorb W. So the score is still a plain dot product with different weights.

</details>

*Source: core 3.2 (What Can Be Crossed Inside a Two-Tower Model); core 3.8 (Changes That Stay Inside the Index); core 8.3 (FM layers); review R02 #7, R02 #9, R01 #10.*

#### What to remember

- Each tower is an embedding lookup followed by MLP layers and outputs 64 numbers. The score is the dot product of the two outputs.
- The video tower never reads the user, so all 3 billion video vectors are computed offline and indexed. The user tower runs on every request, in about 5ms, on the newest history.
- The watch history is the last 5 video IDs, looked up in the shared item embedding table and mean-pooled into 64 numbers. Mean pooling loses order, and production keeps it.
- The training objective decides whether the model is CF. Production is a hybrid: CF from the click objective, content from the video's text, category and creator.
- The content inputs give a new video a weak position; TTNN recall on new videos is about 30-40%.
- The dot product is a cross of 64 user-video products. The table of all scores has rank at most 64, and training fits one such table to the clicks.
- The test for any change: can the video vector still be computed without the user? `u^T W v` adds nothing, and `MLP(concat(u, v))` breaks the index.

## 4.4 Training the two-tower model

Module 4.3 built the two towers. This module trains them. The loss is InfoNCE, from section 2 (See 2.2.2). For each training row, it raises the user's score with the clicked video and lowers it against the other videos in the batch. Two choices then need care. The temperature must be tuned again whenever the negatives change. And the negatives can be extended beyond the batch with mined hard negatives. The first topic explains the loss and its temperature in this setting. The second decides how many hard negatives retrieval should use, and the third shows how to add them.

**Builds on:** InfoNCE, in-batch negatives, the logQ correction and temperature (See 2.2).

### 4.4.1 InfoNCE objective and temperature

**The question.** What loss trains the two towers? And why must its temperature be tuned for retrieval? An ordinary classifier does not tune one during training.

> EXAMPLE: One row of a batch. The user clicked video A, so A is the positive. Videos B and C are other rows' clicks, so they are in-batch negatives. The towers give these scores:
>
> | Video | Role | Score s = u . v |
> |---|---|---|
> | A | positive | 0.10 |
> | B | negative | 0.05 |
> | C | negative | 0.03 |

The two-tower model trains with InfoNCE, the contrastive loss of section 2 (See 2.2.2). For one row:

```
L = -log( exp(s_pos/T) / sum_j exp(s_j/T) )      # j runs over the positive and every negative in the row
s_j = u . v_j                                     # the user vector times video j's vector
```

T is the temperature, 0.07 by default. For a batch of B rows, the loss works in five steps.

1. The towers embed the B users and the B clicked videos.
2. For each row, the loss computes B scores: the user's dot product with every video in the batch. One is the positive. The other B - 1 are in-batch negatives.
3. It divides every score by T, takes exp of each, and divides each exp by their sum. This is a softmax, and it gives each video's share. In the example at T = 0.07, the shares are 0.538, 0.264 and 0.198 (See 2.2.6).
4. The row's loss is -log of the positive's share: -log(0.538) = 0.62. The batch loss is the average over the B rows.
5. Backpropagation then raises the positive's score and lowers the negatives' scores. Most of the push goes to the negatives that score highest.

**What the model learns.** It learns an ordering principle: the positive must score above the negatives. That principle applies to any video, including videos never seen in training. A classifier trained with cross-entropy over a fixed set of classes learns the identities of those classes instead (See 2.2.1).

**Cross-entropy and InfoNCE are the same mechanism.** Both are a softmax followed by -log of the correct answer's share.

```
cross-entropy:   p_k = exp(z_k) / sum_j exp(z_j)          # z_j: the classifier's logits
InfoNCE:         p_k = exp(s_k/T) / sum_j exp(s_j/T)      # s_j: dot products
```

Cross-entropy uses an implicit T = 1. A temperature can be added to it too. That is called temperature scaling, and it is used for calibration (See 7.5.3).

**Why T is a knob here and not in classification.** The number of classes in the softmax behaves differently. A class is one of the possible answers that the softmax chooses between.

| | Classification | Contrastive retrieval |
|---|---|---|
| Classes in the softmax | fixed, for example 1,000 categories | the number of negatives + 1 (the positive) |
| Example | 1,000 in every run | 256 at batch size 256; 356 with 100 shared mined negatives added |
| Changes with | nothing, because the architecture is rigid | the batch size and hard-negative mining |
| Softmax sharpness | stable across runs | shifts whenever the negative count shifts |
| Knob to tune | the learning rate | the temperature |

The sharpness that worked before no longer fits once the negatives change. So T must be tuned again. Tune it by reading the loss curve. A plateau early means T is too low, and slow convergence means T is too high (See 2.2.6, 2.2.7). The working range is T = 0.05 to 0.10.

**The rule.** InfoNCE and cross-entropy share one softmax. In InfoNCE the class count moves with the batch and the mining, so T is retuned whenever the negatives change.

**What goes wrong.** A T that is not retuned can stop fitting the new negatives. Mined hard negatives are one example. They score high, so at a low T almost all of a row's share can go to one of them. Then the updates become spiky (See 4.4.3).

> PITFALL: Do not assume a direction, such as "a larger batch needs a lower T". No such rule is established. More negatives also include more false negatives: videos the user would have liked. Practitioners often raise T so that those are not pushed away too hard. The rule that holds: when the number or the kind of negatives changes, tune T again.

> KEY: InfoNCE scores each row's positive against the other B - 1 videos in the batch, with a softmax at temperature T (default 0.07). Cross-entropy is the same softmax with a fixed number of classes and an implicit T = 1. In InfoNCE the number of classes is the negatives + 1. So T is tuned again whenever the batch size or the mining changes.

**Same pattern elsewhere.** CLIP is an image-text model. It is trained with the same setup as this two-tower model: two towers, in-batch negatives and a temperature (See 10.2.2). Each image is matched to its own caption against the other captions in the batch. So its class count per row is also its batch size. The general principle: with in-batch negatives, the batch size sets the number of classes. So a change of batch size changes the softmax, and the temperature must be tuned with it.

#### Check yourself

1. Walk through one row of the loss at batch size 4. How many scores does the row have, and which one is the positive? What does T do, and what is the loss when the positive's share is 0.538?
2. One team trains an image-caption model with a contrastive loss and moves from batch size 512 to 2,048. Another team trains a 1,000-class image classifier and doubles its batch size. Which team should expect to retune temperature, and why?
3. A teammate adds 100 shared mined negatives and lowers T, "because more negatives need a sharper softmax". What is wrong with the reasoning, and what should the teammate do?

<details><summary>Answers</summary>

1. The row has 4 scores: the user's dot product with each of the 4 videos in the batch. The user's own clicked video is the positive, and the other 3 are in-batch negatives. T divides every score before the softmax, so a small T stretches small differences between scores. The loss is -log(0.538) = 0.62.
2. The image-caption team. Its class count per row is the batch size, so it grows from 512 to 2,048, and the softmax sharpness shifts. The classifier always has 1,000 classes, so its softmax does not change with the batch size. It tunes the learning rate instead.
3. No direction is established for "more negatives". More negatives also bring more false negatives, and practitioners often raise T for that reason. Mined negatives also score high. So at a low T, one of them can take most of a row's share and make the updates spiky. The teammate should retune T from the loss curve after adding the negatives, in whichever direction the curve indicates.

</details>

*Source: core 3.2 (Training; Why Temperature Matters Here But Not in Classification); core 1.3 (Cross-Entropy vs Contrastive Loss; InfoNCE Loss Deep Dive; Temperature Parameter); core 8.2 (CLIP's objective); qa Q52.*

### 4.4.2 Hard negatives: a small mixture, not all-in

**The question.** In-batch negatives are random videos from other rows. Should retrieval also train on hard negatives: videos close to what the user likes that the user did not click? And how many should it use?

Yes, a small share. Retrieval should mix a small fraction of mined hard negatives into mostly in-batch negatives. This mixture is the industry standard. Training retrieval on hard negatives alone fails. "Mined" means found by a search. The system searches the current model's index for each user and takes high-scoring videos the user did not click (See 4.4.3).

> EXAMPLE: User A clicked a 5-minute pasta video. Two videos could serve as negatives.
>
> | Video | Kind of negative | Pushing it away teaches |
> |---|---|---|
> | football highlights, another row's click | in-batch, random | A does not want sports: a broad preference |
> | a 10-minute pasta video | hard, mined | A prefers the 5-minute pasta video: a fine distinction inside cooking |

**Two stages, two questions.** The kind of negative decides what the model learns. The two stages need different lessons.

| | Retrieval | Ranking |
|---|---|---|
| Question it answers | does this user like this type of content? | among content the user likes, which is best? |
| Negatives it needs | different types: sports against cooking | similar items: a 5-minute against a 10-minute pasta video |
| What provides them | in-batch negatives: free, and aligned with the objective | hard negatives: they teach distinctions inside a category |

So training retrieval on hard negatives alone gives retrieval the ranking objective. It goes wrong in four steps.

1. Every negative is now a near look-alike of something the user likes.
2. The model learns fine distinctions inside familiar categories, such as one pasta video against another.
3. It gets worse at the broad judgment: is this video roughly relevant?
4. It starts to miss relevant videos outside the familiar categories, such as "a 7-minute salad video from a creator the user has never watched".

That missed video is exactly the recall that retrieval exists to provide.

<figure class="viz" id="viz-4-4-2-mix">
<div class="ctl"><button type="button" data-m="a">In-batch only</button><button type="button" data-m="b">Small mined share</button><button type="button" data-m="c">Hard negatives only</button></div>
<svg viewBox="0 0 700 200" role="img" aria-label="The negatives of one training row under the chosen mix, with what the mix teaches, what it costs and what it does to recall"></svg>
<figcaption>The negatives of one training row under three mixes. The tile counts are an illustration: no source fixes the mined share, only that it is small.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-4-2-mix'),svg=f.querySelector('svg');
const S={a:{name:'In-batch only',n:0,rows:['broad preference: does the user like this type?','free: the videos are already embedded','broad recall, weak on fine distinctions']},
b:{name:'Small mined share',n:2,rows:['broad preference, plus some fine distinctions','extra mining and encoding, much less than all-in','the standard: it lifts recall']},
c:{name:'Hard negatives only',n:12,rows:['only fine distinctions inside familiar categories','about 2x training time','+5-10 points on familiar categories; broad recall lost']}};
const lab=['Teaches','Cost','Recall'];
const draw=k=>{const s=S[k];let h=`<text x="20" y="20" fill="var(--ink)" font-size="14"><tspan font-weight="700">${s.name}:</tspan> the negatives of one row (illustration)</text>`;
for(let i=0;i<12;i++){const m=i>=12-s.n,x=20+i*54;h+=`<rect x="${x}" y="32" width="46" height="30" rx="4" fill="${m?'var(--c3)':'var(--c1)'}" fill-opacity="${m?0.75:0.35}" stroke="${m?'var(--c3)':'var(--c1)'}"/>`}
h+=`<rect x="20" y="76" width="14" height="14" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/><text x="40" y="88" fill="var(--mute)" font-size="13">random in-batch video</text><rect x="210" y="76" width="14" height="14" fill="var(--c3)" fill-opacity="0.75" stroke="var(--c3)"/><text x="230" y="88" fill="var(--mute)" font-size="13">mined hard negative</text>`;
s.rows.forEach((t,i)=>{const y=126+i*30;h+=`<text x="20" y="${y}" fill="var(--ink)" font-size="14" font-weight="700">${lab[i]}</text><text x="110" y="${y}" fill="var(--ink)" font-size="14">${t}</text>`});
svg.innerHTML=h;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===k)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(b.dataset.m)));draw('a')})();
</script>
</figure>

**The cost of going all-in.** These figures describe replacing the in-batch negatives with mined ones.

| | Value |
|---|---|
| Cost | about 2x training time, because mining is expensive |
| Benefit | 5-10 points of recall on familiar categories (65% -> 70-75%) |
| Loss | broad recall, which is the reason retrieval exists |

Going all-in fails because of the last row: it loses broad recall. A small mined share keeps the in-batch negatives that teach broad preference, so broad recall stays.

> PITFALL: The 65% -> 70-75% gain is measured on familiar categories only. It is not the overall Recall@100 of retrieval. That is about 65% on average and 75% for warm users, with all sources blended (See 4.10.1). Read as an overall gain, it hides the broad recall that going all-in loses.

**Why the mixture is standard.** Facebook's Embedding-based Retrieval paper (Huang et al. 2020) reports mined hard negatives blended with random negatives as one of its largest recall wins. DPR, ANCE and RocketQA report the same for dense retrieval. The pattern is mostly in-batch or random negatives, plus a small mined share. Hard negatives as the main signal belong to ranking, where separating similar good items is the objective (See 5).

> WEAK: These two are easy to confuse: training retrieval on hard negatives alone, and mixing a small share of them into the in-batch negatives. The two arguments against hard negatives are ranker-like behaviour and the extra mining cost. Both apply to the first case. The second case is standard practice and lifts recall. A test that separates them: what share of each row's negatives are still random in-batch videos? A row whose negatives are mostly in-batch still teaches broad preference.

**False negatives.** A mined hard negative is a video that the model scores high and the user did not click. "Not clicked" usually means "not shown" (See 4.2.1). So the closest mined videos are the most likely to be videos the user would have liked. Such a video is a false negative: a good video labelled as a negative. Pushing it away teaches the model to reject good videos.

> WEAK: These two are easy to confuse: a hard negative and a false negative. Both look the same in the log: a high score and no click. A hard negative is a video the user would not choose. A false negative is a video the user would have liked but never saw. The nearer a mined video is to the top of the list, the more likely it is a false negative. So take hard negatives from below the top of the mined list. Example: a team mines each user's top 5 unclicked results from the index. Recall drops after retraining, because the model learned to reject good videos.

**The rule.** Retrieval mixes a small share of mined hard negatives into mostly in-batch negatives. It takes them from below the top of the mined list. Hard negatives as the main signal belong to ranking.

**What goes wrong.** Each of the two errors has a cost. All-in costs about 2x training time and loses broad recall. Mining from the very top of the list fills the negatives with false negatives, and recall drops.

**Same pattern elsewhere.** A question-answering retriever has the same choice. Suppose it confuses passages about version 2 and version 3 of a product. A small share of mined hard negatives, the other version's passages, teaches that distinction. A passage that also answers the question must not be used as a negative. The general principle: a first stage learns broad relevance from random negatives, and hard negatives are a small, filtered addition.

#### Check yourself

1. Walk through why a retriever trained on hard negatives alone starts to miss the 7-minute salad video.
2. A store's retriever is trained with in-batch negatives. For a search like "phone case for model X", it returns cases for other phone models among the results. What would you add, and what must you guard against?
3. A team mines hard negatives from each user's top 5 unclicked index results. After retraining, recall drops. Why, and what should the team change?

<details><summary>Answers</summary>

1. With hard negatives only, every negative is a near look-alike, such as another pasta video. The model learns fine distinctions inside the categories the user already watches. It loses the broad judgment of what is roughly relevant. The salad video is relevant but outside that tight distribution, from an unfamiliar creator. So the model now scores it low, and retrieval misses it.
2. Add a small share of mined hard negatives, such as cases for other models, to the in-batch negatives. Keep most negatives in-batch, so the retriever still learns broad relevance. Guard against false negatives: a case that also fits model X must not be used as a negative.
3. The top unclicked results are the most likely false negatives: videos the user would have liked but never saw. Training pushed those good videos away. The team should sample from a band below the top of the mined list and remove known positives. Most negatives should stay in-batch (See 4.4.3).

</details>

*Source: core 3.7 (Hard Negatives in Retrieval; Why Not: Retrieval and Ranking Need Different Negatives; The Cost-Benefit of Going All-In; What to Do Instead When Recall Is Too Low); core 1.3 (In-Batch Negatives); qa Q62; review R01 #19; weakness 03.*

### 4.4.3 Hard negative mechanics

**The question.** A small share of mined hard negatives helps retrieval. How are they added to InfoNCE in practice? Where do they enter the loss, how are they mined, which ones are taken, and what else must change?

> EXAMPLE: The batch of 4.2.1 (B = 4), plus M = 2 mined videos that all rows share. The mined videos are a 10-minute pasta video and a bread recipe. User A's softmax now has 1 positive, 3 in-batch negatives and 2 mined negatives: 6 classes instead of 4.

**Step 1: where they go.** Mined hard negatives are extra terms in the softmax denominator. Nothing else in the loss changes.

```
without mining:   exp(s_pos/T) + sum over (B-1) in-batch negatives
with mining:      exp(s_pos/T) + sum over (B-1) in-batch + sum over M mined
```

**Step 2: share the mined videos across the batch.** There are two designs, and their costs differ a lot.

- **Per-row.** Each row gets its own M mined videos. The batch encodes B users, B positives and B x M mined videos.
- **Shared.** The system mines M videos once and encodes them once, and every row uses all of them. The batch encodes B users, B positives and M mined videos.

At B = 256 and M = 100:

| Design | Encodings per batch |
|---|---|
| Per-row | 256 + 256 + 256 x 100 = 26,112 |
| Shared | 256 + 256 + 100 = 612 |

That is about 43x. The mined encodings alone differ by 256x: 25,600 against 100. So use shared mining unless there is a reason not to.

<figure class="viz" id="viz-4-4-3-encodings">
<div class="ctl"><label for="b443">Batch size B</label><input type="range" id="b443" min="0" max="3" step="1" value="2"><output id="ob443"></output></div>
<div class="ctl"><label for="m443">Mined negatives M</label><input type="range" id="m443" min="0" max="4" step="1" value="3"><output id="om443"></output></div>
<svg viewBox="0 0 700 176" role="img" aria-label="Encodings per batch for per-row and shared mining at the chosen batch size and number of mined negatives"></svg>
<figcaption>Encodings per batch: per-row is 2B + B x M, and shared is 2B + M. The per-row bar always fills the width, and the shared bar uses the same scale. At B = 256 and M = 100 the shared bar is about 2% of the per-row bar.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-4-3-encodings'),svg=f.querySelector('svg'),rb=f.querySelector('#b443'),rm=f.querySelector('#m443'),ob=f.querySelector('#ob443'),om=f.querySelector('#om443');
const Bs=[64,128,256,512],Ms=[0,10,50,100,200],fmt=v=>v.toLocaleString('en-US');
const draw=()=>{const B=Bs[+rb.value],M=Ms[+rm.value],pr=2*B+B*M,sh=2*B+M,W=470,ws=Math.max(3,W*sh/pr);ob.textContent=B;om.textContent=M;
const last=M?`Per-row needs ${(pr/sh).toFixed(1)} times as many encodings. Classes per row: ${B} + ${M} = ${fmt(B+M)}.`:'With M = 0 the two designs are the same, because nothing is mined.';
svg.innerHTML=`<text x="10" y="40" fill="var(--ink)" font-size="14">per-row</text><rect x="100" y="20" width="${W}" height="30" rx="4" fill="var(--c3)" fill-opacity="0.5" stroke="var(--c3)"/><text x="${100+W+8}" y="40" fill="var(--ink)" font-size="14">${fmt(pr)}</text>
<text x="10" y="90" fill="var(--ink)" font-size="14">shared</text><rect x="100" y="70" width="${ws}" height="30" rx="4" fill="var(--c4)" fill-opacity="0.6" stroke="var(--c4)"/><text x="${100+ws+8}" y="90" fill="var(--ink)" font-size="14">${fmt(sh)}</text>
<text x="10" y="134" fill="var(--ink)" font-size="14">per-row: ${B} + ${B} + ${B} x ${M} = ${fmt(pr)}. shared: ${B} + ${B} + ${M} = ${fmt(sh)}.</text>
<text x="10" y="160" fill="var(--ink)" font-size="14">${last}</text>`};
rb.addEventListener('input',draw);rm.addEventListener('input',draw);draw()})();
</script>
</figure>

**Step 3: mining.** The current model's ANN index does the mining, in three steps.

1. For each user, the index retrieves the top K videos.
2. The mining job removes the user's known positives.
3. The training job samples negatives from the rest.

**Step 4: refresh.** Mining cannot run at every training step. So a mining index is rebuilt every N steps, and training draws from that pool. Negatives mined with an old checkpoint stop being hard as the model improves. So the refresh cadence matters. This refresh is the point of ANCE (Xiong et al. 2020).

**Step 5: take a band below the top.** The top of the mined list holds the most likely false negatives (See 4.4.2). So the training job samples from a band below the top. It also drops any video the user interacted with later in the log. Facebook's EBR paper samples from such a band and reports that the hardest negatives hurt.

<figure class="viz" id="viz-4-4-3-band">
<svg viewBox="0 0 700 180" role="img" aria-label="One user's mined list, ranks 1 to 12. The top ranks are skipped as likely false negatives, a known positive and a video the user interacted with later are removed, and hard negatives are sampled from a band below the top">
<g font-size="13" fill="var(--ink)">
<text x="20" y="20">skip the top:</text>
<text x="20" y="36">likely false negatives</text>
</g>
<path d="M20 48 V42 H174 V48" fill="none" stroke="var(--mute)" stroke-width="1.5"/>
<g stroke-width="1.5">
<rect x="20" y="54" width="46" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="74" y="54" width="46" height="40" rx="4" fill="none" stroke="var(--mute)" stroke-dasharray="4 3"/>
<rect x="128" y="54" width="46" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="182" y="54" width="46" height="40" rx="4" fill="var(--c2)" fill-opacity="0.2" stroke="var(--c2)"/>
<rect x="236" y="54" width="46" height="40" rx="4" fill="var(--c2)" fill-opacity="0.2" stroke="var(--c2)"/>
<rect x="290" y="54" width="46" height="40" rx="4" fill="var(--c2)" fill-opacity="0.2" stroke="var(--c2)"/>
<rect x="344" y="54" width="46" height="40" rx="4" fill="var(--c2)" fill-opacity="0.2" stroke="var(--c2)"/>
<rect x="398" y="54" width="46" height="40" rx="4" fill="none" stroke="var(--mute)" stroke-dasharray="4 3"/>
<rect x="452" y="54" width="46" height="40" rx="4" fill="var(--c2)" fill-opacity="0.2" stroke="var(--c2)"/>
<rect x="506" y="54" width="46" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="560" y="54" width="46" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="614" y="54" width="46" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
</g>
<g font-size="15" text-anchor="middle">
<text x="43" y="79" fill="var(--mute)">1</text><text x="97" y="79" fill="var(--mute)">2</text><text x="151" y="79" fill="var(--mute)">3</text>
<text x="205" y="79" fill="var(--ink)">4</text><text x="259" y="79" fill="var(--ink)">5</text><text x="313" y="79" fill="var(--ink)">6</text><text x="367" y="79" fill="var(--ink)">7</text>
<text x="421" y="79" fill="var(--mute)">8</text><text x="475" y="79" fill="var(--ink)">9</text>
<text x="529" y="79" fill="var(--mute)">10</text><text x="583" y="79" fill="var(--mute)">11</text><text x="637" y="79" fill="var(--mute)">12</text>
</g>
<path d="M182 100 V106 H498 V100" fill="none" stroke="var(--c2)" stroke-width="1.5"/>
<text x="340" y="124" font-size="13" fill="var(--ink)" text-anchor="middle">sample hard negatives from this band</text>
<g font-size="13" fill="var(--mute)">
<text x="20" y="152">dashed = removed: rank 2 is a known positive,</text>
<text x="20" y="170">and the user interacted with rank 8 later in the log.</text>
</g>
</svg>
<figcaption>One user's mined list from the current index, ranks 1 to 12. The positions of the band are an illustration: the band's place below the top is a tuning choice that no source fixes.</figcaption>
</figure>

**Step 6: no logQ correction on mined negatives.** The logQ correction subtracts log(p_j) from a negative's logit. Here p_j is the probability that video j was sampled as a negative (See 2.2.4). In-batch negatives are sampled in proportion to popularity, and p_j estimates that. Mined negatives are selected by their ANN score, so there is no popularity bias to remove.

```
in-batch negative:   logit = s/T - log(p_j)      # removes the popularity bias of in-batch sampling
mined negative:      logit = s/T                 # selected by ANN score: nothing to remove
```

Applying the correction anyway would raise the logits of rare mined videos for no reason. Take a mined video with p_j = 0.01. Then -log(0.01) = 4.61 is added to its logit. That multiplies its term in the denominator by 100, because exp(4.61) = 100. So the loss would push that video down much harder than its score warrants.

**Step 7: tune T again.** Hard negatives score high, so the softmax share concentrates on them. At a low T, almost all of a row's share can go to one negative. That makes the updates spiky (See 2.2.6).

**Step 8: what to watch.** Three signals show whether mining works.

1. Warm-user recall should rise. This is the gain that the mined negatives are for.
2. A drop in cold-user recall means broad recall is being lost.
3. A jump in the training loss is expected, because the new negatives are harder.

**The rule.** Mined negatives change only the denominator. The other steps keep their cost low and their labels right. Share them, refresh them, and take them from below the top. Leave them out of the logQ correction, and tune T again.

**What goes wrong.** Each step guards against one failure. Per-row mining costs about 43 times the encodings. A stale mining index yields negatives that are no longer hard. The top of the list yields false negatives. The logQ correction on mined videos pushes rare videos down for no reason. An old T can make the updates spiky.

> FIXED: An earlier answer said retrieval should use no hard negatives, and the material gave no mechanics for adding them. Reviews R01 #19 and R02 #14 changed both. A small mined share is the standard (See 4.4.2), and the steps above show how it is added. The cost comparison in R02 #14 was also corrected. All encodings differ by about 43x (26,112 against 612), and the 256x figure counts only the mined encodings.

> KEY: Mined negatives are extra terms in the denominator. They are shared across the batch: 612 encodings instead of 26,112 at B = 256 and M = 100. They come from the current model's index, refreshed every N steps, and are taken from a band below the top. They get no logQ correction, and T is tuned again. Warm-user recall should rise while cold-user recall holds.

#### Check yourself

1. Walk through the encodings per batch for per-row and shared mining at B = 256 and M = 100. How many classes does each row's softmax have in the shared design?
2. A question-answering retriever adds mined passages from its own index to its in-batch negatives, and applies the logQ correction to every negative. Which negatives should get the correction? What does the wrong version do to a rare mined passage with p_j = 0.01?
3. Mining starts. Then the training loss jumps, warm-user recall rises 4 points, and cold-user recall drops 3 points. Which of these are expected, and which is a warning?

<details><summary>Answers</summary>

1. Per-row: 256 users + 256 positives + 256 x 100 mined videos = 26,112 encodings. Shared: 256 + 256 + 100 = 612. That is about 43x. The mined encodings alone are 25,600 against 100, which is 256x. Each row's softmax has 1 positive, 255 in-batch negatives and 100 mined negatives: 356 classes.
2. Only the in-batch negatives, because only they were sampled in proportion to popularity. The mined passages were selected by ANN score. A rare mined passage with p_j = 0.01 gets 4.61 added to its logit. That multiplies its term in the denominator by 100, so the loss pushes it down far harder than its score warrants.
3. The loss jump is expected, because the new negatives are harder. The rise in warm-user recall is the intended gain. The drop in cold-user recall is the warning: broad recall is being lost. Broad recall comes from the in-batch negatives, so check first that the mined share is still small.

</details>

*Source: core 1.3 (Adding Mined Hard Negatives: the Mechanics; Popularity Bias from In-Batch Negatives: logQ Correction); core 3.7 (What to Do Instead When Recall Is Too Low); review R02 #14, R01 #19.*

#### What to remember

- InfoNCE scores each row's positive against the other B - 1 videos in the batch, with a softmax at temperature T (default 0.07).
- Cross-entropy is the same softmax with a fixed number of classes and an implicit T = 1. In InfoNCE the number of classes is the negatives + 1. So T is tuned again whenever the batch size or the mining changes, and no direction is established.
- Mix a small share of mined hard negatives into mostly in-batch negatives. Hard negatives alone give retrieval the ranking objective: about 2x training time for 5-10 points on familiar categories, and broad recall lost.
- The closest unclicked videos are the most likely false negatives, so take mined negatives from a band below the top.
- Mined negatives are extra denominator terms. Share them across the batch: 612 against 26,112 encodings at B = 256 and M = 100, about 43x.
- Mine from the current model's index, rebuilt every N steps (ANCE). Do not apply the logQ correction to mined negatives, and tune T again.
- After mining starts, warm-user recall should rise, and a jump in training loss is expected. A drop in cold-user recall is the warning.
