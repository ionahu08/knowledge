# A4 Modeling: retrieval

Retrieval cuts 3 billion videos down to about 100 candidates in about 50ms. This section explains the two-tower model, how it is trained, the index that searches its vectors, the other sources, cold start, and how to debug low recall.

**How this section fits.** A1 showed that no model can score 3 billion videos for every request (See A1.2.1). So a cheap first stage must cut the catalog to a short list (See A1.2.2). A2 defined the positives and negatives that retrieval trains on (See A2.2.4). A3 described the features, including the embedding tables that the towers look up (See A3.2) and the content encoders behind new videos (See A3.5). This section answers one question: how does retrieval find about 100 good candidates among 3 billion videos in about 50ms?

- Module A4.1 sets the budget, and A4.2 compares the ways to apply collaborative filtering.
- Modules A4.3 to A4.5 build the two-tower model, its loss and its negatives. Module A4.6 covers the index that searches the video vectors.
- Modules A4.7 and A4.8 add the other retrieval sources and handle cold start. Module A4.9 shows designs beyond the two-tower model, and A4.10 debugs low recall.
- Later use: ranking receives the 100 candidates and can only score what retrieval returns (See A5). So a good video that retrieval misses is lost for that request (See A9.1.2). A7 measures recall offline (See A7.3.2), and A8 serves and retrains retrieval inside the latency budget (See A8.1, A8.5.3).

## A4.1 Why retrieval exists and its budget

A1 showed that the full catalog cannot be scored for every request (See A1.2.1). This module makes that concrete for retrieval itself. Why can retrieval not score every video, and where does its time actually go? Retrieval holds one vector for the user and 3 billion vectors for the videos, and it has about 50ms. The first topic computes the cost of comparing the user with every video. It then shows the approximate search that replaces this comparison. The second topic splits the 50ms into its parts and finds the part that uses most of it. The third topic chooses how many candidates retrieval sends to ranking. The module comes first, because later choices in this section must fit this budget. Examples are the index type and its settings.

**Builds on:** the scale problem: why the full catalog cannot be scored per request (See A1.2).

### A4.1.1 Why exact search is impossible


**The question.** Retrieval must find the videos whose vectors best match one user's vector. Why can it not compare the user with every video in the catalog? And what does it do instead?

> EXAMPLE: One request reaches retrieval.
>
> | Quantity | Value |
> |---|---|
> | The user's vector | 64 numbers, computed for this request |
> | The video vectors | 3 billion, with 64 numbers each, computed in advance |
> | Retrieval budget | about 50ms |
> | Output | the 100 best-matching videos, sent to ranking |

The score of a video is the dot product of the user's vector with the video's vector (See A4.3.2). For two lists of 64 numbers, the dot product multiplies the numbers position by position and adds the 64 results. Call each multiplication with its addition one multiply-add.

**Exact search.** The simplest search scores every video and keeps the top 100. It is called exact search, or brute force. Its cost takes four steps to compute.

1. The search computes one dot product per video. All 3 billion videos cost 3B x 64 = 192 billion multiply-adds.
2. To multiply, the processor must first read each video's 64 numbers from memory. Each number takes 4 bytes. So one request reads 3B x 64 x 4 bytes = 768GB.
3. A CPU server reads memory at about 100GB per second. So reading 768GB takes about 7.7 seconds. Reading takes longer than the arithmetic, so the search is called memory-bandwidth bound.
4. On a CPU, exact search therefore takes about 1 to 10 seconds per request. The budget is 0.05 seconds. So exact search on a CPU is 20 to 200 times too slow.

A GPU with high-bandwidth memory (HBM) is much faster: well under a second. But it still reads all 3 billion vectors for every request. So retrieval does not use exact search. It uses a search that reads only a small part of the catalog for each request.

**Approximate search with an inverted file.** That search is approximate nearest neighbor (ANN) search. The nearest neighbors of the user are the videos whose vectors match the user's vector best. "Approximate" means the search may miss some of them. Retrieval runs it with FAISS, a library for vector search. FAISS uses an inverted file index (IVF). The figure shows the idea on 12 videos, drawn as points in 2 dimensions.

<figure class="viz" id="viz-A4-1-1-ivf">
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
2. At request time, the search finds the 10 nearest centroids and opens those 10 groups. The number of groups (1 million) is a setting called nlist. The number of groups opened per request (10) is called nprobe (See A4.6.2).
3. It scans about 10 x 3,000 = 30,000 videos. That is 1 video in every 100,000.
4. It sends the 100 best-scoring videos it scanned to ranking.

| | Exact search | IVF search |
|---|---|---|
| Videos compared per request | 3,000,000,000 | about 30,000 |
| Multiply-adds in the scan | 192 billion | 1.92 million |
| Time | about 1-10 s on a CPU | index compute under 1ms; the whole vector-search call is budgeted at about 40ms |
| Result | the true top 100 by dot product | 50-70% of the true top 100 |

Finding the 10 nearest of 1 million centroids is a cost of its own. Production puts a small second index over the centroids for that step: an HNSW graph (See A4.6.3). With it, the index compute is about 0.73M operations per query, which takes under 1ms. The about 40ms is the budget for the whole vector-search call, and A4.1.2 shows what that call contains. Production also compresses each stored vector to save memory. The compression costs about 20 points of ANN recall, from about 90% to about 70% (See A4.6.4).

**ANN recall.** The last row of the table has a name. ANN recall is the share of the exact-search top 100 that the index returns for the same user vector. Suppose exact search would return 100 videos, and the index returns 60 of them plus 40 others. Then ANN recall is 60%. In production it is 50-70%. It measures only what the index loses against exact search.

> PITFALL: ANN recall and retrieval Recall@100 are different numbers with similar values. ANN recall compares the index with exact search for the same user vector, so it measures only the index. Retrieval Recall@100 is the share of the videos a user actually engaged with that reach the 100 candidates. It includes the model's errors as well as the index's. The two-tower model alone has a Recall@100 of about 50% on average and 70% for warm users (See A7.3.2). Always say which recall a number is.

**Why 50-70% is acceptable.** Retrieval and ranking have different jobs. Retrieval's job is coverage: the relevant videos must be somewhere in the 100. Ranking's job is precision: it scores all 100 with a much heavier model and puts the best first (See A5.1.1). The index makes two kinds of error, and they have different costs.

1. The index returns some videos from outside the exact top 100, like video c in the figure. Compression can also let a video in wrongly. Ranking re-scores every candidate with its own model. A weak one gets a low score, so ranking drops it.
2. The index misses some videos of the exact top 100, like video b. Compression can also push a true neighbour out of the 100. Ranking never sees these videos, so no later stage can recover them (See A8.2.2).

> FIXED: Earlier versions said "ranking filters the edge cases" and "ranking filters the compression artifacts". That is true only of the first kind of error. Ranking re-scores the videos it receives, but it cannot recover a video that the index missed.

**The rule.** The second kind of error is the real price of the approximation. The system pays it because exact search does not fit the budget. So retrieval is approximate by design. Its job is coverage, and ranking decides the exact order.

**What goes wrong.** Every setting that opens fewer groups makes the second error more common. Opening fewer groups is faster, so it looks like a free saving on a latency dashboard. It is not free: the missed videos cannot come back in any later stage (See A4.6.2, A8.2.2).

> FIXED: Earlier versions gave about 40ms as the time of the IVF search itself. The index compute is about 0.73M operations per query, under 1ms. The about 40ms is the budget for the whole vector-search call, which also covers the request to the index servers, queueing and memory reads. How that time splits has not been measured.

> KEY: Exact search reads all 3 billion vectors, 768GB, for every request and takes about 1-10 seconds on a CPU. IVF compares the user with the centroids, opens the 10 nearest of 1 million groups and scans about 30,000 videos. Its compute is under 1ms, inside a vector-search call budgeted at about 40ms, and it returns 50-70% of the true top 100.

#### Check yourself

1. Walk through the cost of exact search for one request. Give the multiply-adds, the bytes read, and the time on a CPU at about 100GB per second. Then say what IVF changes, with its numbers.
2. An online store has 300 million products, each with a 64-number vector, and a 50ms retrieval budget. How many bytes does exact search read per request? How long does that take at 100GB per second, and how many times the budget is that?
3. A teammate reports "our retrieval recall is 60%" after measuring how many of the exact-search top 100 the index returns. Another teammate reads this as "60% of the videos users engage with reach ranking". What is wrong with the second reading?

<details><summary>Answers</summary>

1. Exact search computes 3 billion dot products of 64 numbers each: 192 billion multiply-adds. It reads 3B x 64 x 4 bytes = 768GB. At 100GB per second that takes about 7.7 seconds, inside the CPU range of about 1 to 10 seconds. That is 20 to 200 times the 50ms budget. IVF compares the user with the centroids and opens the 10 nearest of 1 million groups. It scans about 30,000 videos, 1 in 100,000, which is 1.92 million multiply-adds at full precision. With the second index over the centroids, the whole index compute is under 1ms. The vector-search call is budgeted at about 40ms.
2. 300M x 64 x 4 bytes = 76.8GB per request. At 100GB per second that takes about 0.77 seconds. The budget is 0.05 seconds, so exact search is about 15 times too slow. The store needs an approximate index too.
3. The first number is ANN recall. It compares the index with exact search for the same user vector, so it measures only the index. The second reading describes Recall@100, which counts the videos users actually engaged with. Recall@100 also includes the model's own errors. A video the model scores low is missed by exact search too, and ANN recall cannot see that. So Recall@100 must be measured separately.

</details>

*Source: core A4.1 (The Bottleneck: 3B Videos, 50ms Latency); core A4.6 (How It Works; Algorithm Selection; Index Sizing and Parameter Tuning); core A8.2 (Latency Optimization); qa Q50, Q59, Q60; review R02 #11.*

### A4.1.2 Where the latency goes


**The question.** Retrieval has a budget of about 50ms. Which part of retrieval uses most of it?

Vector search uses most of it: 30-40ms of the 45-70ms that retrieval takes. The example lists the measured parts.

> EXAMPLE: The four parts of one retrieval request, as measured in production.
>
> | Part | What it does | Time |
> |---|---|---|
> | Vector search (FAISS) | the IVF search of A4.1.1, for the two-tower user vector | 30-40ms |
> | Item-CF lookup | reads the videos often watched together with the user's recent videos (See A4.2.3) | 5-10ms |
> | Content-based source | finds videos whose content is similar to a seed video (See A4.7.2) | 5-10ms |
> | Intra-retrieval RPC | network calls between the services inside retrieval | 5-10ms |
> | Total | | 45-70ms |

RPC stands for remote procedure call. One service asks another service, over the network, to run a function and return the result. The four parts add up in four steps.

1. Add the low ends: 30 + 5 + 5 + 5 = 45ms.
2. Add the high ends: 40 + 10 + 10 + 10 = 70ms.
3. Vector search is 30 of 45ms at the low end, which is 67%. It is 40 of 70ms at the high end, which is 57%. So it is more than half of retrieval time at either end.
4. No other part takes more than 10ms.

<figure class="viz" id="viz-A4-1-2-breakdown">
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

**What the 30-40ms is.** Comparing one user vector with 3 billion video vectors is the cost that forces an approximate index: 192 billion multiply-adds per request (See A4.1.1). After ANN, the index compute is under 1ms (See A4.6.3). So the 30-40ms is the budget for the whole vector-search call. It covers the request to the index servers, queueing at peak load and memory reads, as well as the compute. How the call's time splits has not been measured. So the team measures that split on serving hardware at peak load before it tunes nprobe for latency.

> FIXED: Earlier versions explained the 30-40ms by the scan of about 30,000 videos. The scan cannot take that long, because the whole index compute is about 0.73M operations, under 1ms. The 30-40ms is the budget for the whole call to the index.

**Inference is not the bottleneck.** Model inference is small by comparison. The user tower computes the user vector in about 5ms per request (See A8.2.2). That is about 10% of the 50ms budget. Feature fetching is not the expensive part either. So a team that speeds up the tower first is working on about 10% of the time. Meanwhile vector search holds 30-40ms.

**The budget and the slow requests.** The 50ms is a budget: the most time retrieval may take. A request whose parts all run near their low ends takes 45ms, so it fits. A request whose parts all run near their high ends takes 70ms, which is 20ms over. So the 70ms end is not spare time inside the budget. It is a slow tail, and production manages it with two tools.

1. Caching. The index is loaded into memory at startup, so the search never reads it from disk. That saves 10ms and takes retrieval from 50ms to 40ms (See A8.2.2, A8.3.2).
2. A lower nprobe. Opening fewer groups scans fewer videos, so each query uses less CPU. That makes nprobe the load-shedding setting at peak load. The price is a lower ANN recall (See A4.6.2).

**The rule.** Vector search is the bottleneck of retrieval. Comparing one user vector with 3 billion item vectors forces an approximate index, and the call to that index takes 30-40ms of the budget. Model inference and feature fetching are small next to it. So retrieval latency work starts with the vector-search call, and it first measures where the call's time goes.

**What goes wrong.** Retrieval's budget is part of the 300ms end-to-end budget. The five stage budgets add up to 290ms (See A8.1.2). Suppose retrieval takes 60ms and every other stage uses its full budget. Then the total is exactly 300ms, with no margin. Two wrong moves come from misreading where the time goes.

- Optimizing the user tower first. It holds about 5ms, so it can save at most about 5ms.
- Returning fewer candidates. Cutting the output from 100 to 50 videos saves at most about 4% of the index compute, which is itself under 1ms. K enters the search only through the list of the best K that the scan keeps. And every video dropped is lost for the rest of the request (See A8.2.2).

> FIXED: An earlier version said that cutting K to 50 saves about 1.6% of the search cost. That counted the scan at 64 multiply-adds per video. This system scans 8-byte PQ codes with 8 table lookups per video, so the saving is at most about 4% of an index compute that is under 1ms.

The settings that change the index work are nprobe and nlist, because they set how many videos are scanned (See A4.6.2). The call's latency follows only as far as that compute is a share of the call.

> KEY: Vector search takes 30-40ms of the 45-70ms of retrieval, more than half at either end. That is the budget for the whole call to the index; the index compute is under 1ms. The user tower takes about 5ms, about 10% of the 50ms budget. So retrieval latency work starts with the vector-search call: measure how its time splits, then use nprobe, nlist and keeping the index in memory.

#### Check yourself

1. Walk through the breakdown. Give the totals at the low and the high ends, and the share of vector search at each end. Then explain why speeding up the tower comes second.
2. A product-search service has a 50ms retrieval budget. Its profile shows a query encoder at 4ms, ANN search at 35ms, a filter service at 6ms and network calls at 8ms. A teammate proposes making the encoder twice as fast. How much can that save, and where would you look first?
3. A teammate says: "Retrieval's slow requests take 70ms, so we have 20ms of headroom over the 50ms budget." What is wrong with this?

<details><summary>Answers</summary>

1. The low ends add up to 30 + 5 + 5 + 5 = 45ms. The high ends add up to 40 + 10 + 10 + 10 = 70ms. Vector search is 30/45 = 67% and 40/70 = 57%, so more than half at both ends. The user tower takes about 5ms, about 10% of the 50ms. So speeding it up can save only a few milliseconds, while the search holds six to eight times as much.
2. The total is 4 + 35 + 6 + 8 = 53ms, so the service is 3ms over budget. A twice-as-fast encoder saves 2ms, which does not close the gap. The ANN search is 35 of 53ms, about 66%, so look there first. Measure how the call's time splits between compute, network and queueing. Then check how many groups each query opens, and whether the index is held in memory.
3. 70ms is 20ms over the budget. The budget is the most time retrieval may take. The five stage budgets already use 290 of the 300ms. So even 60ms in retrieval leaves no margin when the other stages use their budgets. The slow requests are a tail to manage, with caching and a lower nprobe.

</details>

*Source: core A4.1 (Latency Breakdown (Production Reality)); core A8.1 (Latency Budget and Breakdown); core A8.2 (Latency Optimization); core A4.6 (Index Sizing and Parameter Tuning); qa Q50, Q87.*

### A4.1.3 Choosing K: why 100, not 50 or 300

**The question.** K is the number of candidates that retrieval sends to ranking. This system uses K = 100. How is that number chosen, and why not 50 or 300?

No formula gives K. The team chooses it by measurement. Changing K barely changes retrieval time, and it changes ranking time almost in proportion. So K is set by the recall it buys against the ranker time it costs.

> EXAMPLE: Three values of K, with numbers this system already has.
>
> | K | Retrieval: index compute per query | Ranking: forward pass | Ranking forwards to re-ranking |
> |---|---|---|---|
> | 50 | 701,156 operations, 4.1% less | about 25ms | all 50, so it filters nothing |
> | 100 | 731,156 operations | 50ms, as measured | its top 50 of the 100 |
> | 300 | 778,705 operations, 6.5% more | about 150ms | its top 50 of the 300 |
>
> The forward-pass times for 50 and 300 assume that the time grows in proportion to the number of candidates. That is an approximation, because batching on the hardware changes it.

**What K changes, step by step.** Four parts of the system see K.

1. **The IVF index** scans about 30,000 videos per query at any K, because nprobe = 10 sets how many groups it opens (See A4.1.1). While it scans, it keeps a list of the best K videos found so far, called a heap. Only this list depends on K. Each scanned video costs at most log2(K) steps in it. At K = 100 that is 30,000 x log2(100) = 199,316 of the 731,156 operations per query. At K = 50 it is 169,316.
2. **The ranker** scores every candidate. Its forward pass takes 50ms for 100 candidates. Its whole plan is 90ms of a 100ms budget: 10ms to load features, 5ms to preprocess, 50ms for the forward pass, 20ms to score and sort, and 5ms to return (See A8.1.3). So only 10ms is spare.
3. **The ranker's output** is its top 50, which go to re-ranking (See A6.2.3). At K = 100, ranking drops its 50 lowest-scored candidates. At K = 50 it has nothing to drop.
4. **Recall@K** counts the videos a user engaged with, and gives the share of them among the K candidates (See A7.3.2). It always rises with K, because the top 200 contain the top 100. So the recall curve has no peak.

<figure class="viz" id="viz-A4-1-3-k">
<div class="ctl"><label for="k413">K</label><input type="range" id="k413" min="0" max="5" step="1" value="1"><output id="o413"></output></div>
<svg viewBox="0 0 700 300" role="img" aria-label="Retrieval index compute and ranker time at the chosen K, against the 100ms ranking budget"></svg>
<figcaption>Move K. The index compute bar barely changes. The ranker bar grows with K: the forward pass grows in proportion (an approximation), and the other steps are drawn at their 40ms for K = 100, although feature loading grows with K too.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-1-3-k'),svg=f.querySelector('svg'),r=f.querySelector('#k413'),o=f.querySelector('#o413');
const Ks=[50,100,150,200,300,500],B0=731156,X=200,W=440,S=W/300;
const T=(x,y,s,c,b,a)=>`<text x="${x}" y="${y}" fill="${c||'var(--ink)'}" font-size="14"${b?' font-weight="700"':''}${a?` text-anchor="${a}"`:''}>${s}</text>`;
const draw=()=>{const K=Ks[+r.value];o.textContent=K;
const ops=128000+163840+240000+30000*Math.log2(K),d=100*(ops-B0)/B0,ms=ops/1e6,dm=Math.abs(ms-B0/1e6);
const fw=0.5*K,tot=fw+40;
let h=T(8,20,'Retrieval: index compute per query, at 1 billion operations per second','var(--ink)',1);
h+=T(8,50,'index compute','var(--mute)')+`<rect x="${X}" y="34" width="${(W*ms).toFixed(1)}" height="24" rx="3" fill="var(--c1)" fill-opacity="0.55"/>`+T(X+W*ms+8,51,ms.toFixed(2)+'ms');
h+=`<line x1="${X+W}" y1="30" x2="${X+W}" y2="62" stroke="var(--mute)" stroke-dasharray="4 3"/>`+T(X+W,78,'1ms','var(--mute)',0,'middle');
h+=T(8,112,'Ranking: time for K candidates','var(--ink)',1);
h+=T(8,138,'ranker','var(--mute)')+`<rect x="${X}" y="122" width="${(fw*S).toFixed(1)}" height="24" fill="var(--c2)" fill-opacity="0.7"/><rect x="${(X+fw*S).toFixed(1)}" y="122" width="${(40*S).toFixed(1)}" height="24" fill="var(--c1)" fill-opacity="0.3"/>`+T(Math.max(X+tot*S,X+100*S)+8,139,tot+'ms');
h+=`<line x1="${X+100*S}" y1="116" x2="${X+100*S}" y2="152" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/>`+T(X+100*S+6,112,'100ms budget');
h+=`<line x1="${X}" y1="156" x2="${X+W}" y2="156" stroke="var(--mute)"/>`;
[0,50,100,150,200,250,300].forEach(v=>{const x=X+v*S;h+=`<line x1="${x}" y1="156" x2="${x}" y2="161" stroke="var(--mute)"/>`+`<text x="${x}" y="176" fill="var(--mute)" font-size="13" text-anchor="middle">${v}</text>`});
h+=`<rect x="${X}" y="186" width="12" height="12" fill="var(--c2)" fill-opacity="0.7"/>`+T(X+18,197,'forward pass','var(--ink)')+`<rect x="${X+130}" y="186" width="12" height="12" fill="var(--c1)" fill-opacity="0.3"/>`+T(X+148,197,'other steps, as at K = 100','var(--ink)');
h+=T(8,226,`Forward pass ${fw}ms + other steps 40ms = ${tot}ms: ${tot<=100?'within':'over'} the 100ms ranking budget.`);
h+=T(8,250,K===100?'Index compute at K = 100: the setting of this system.':`Index compute against K = 100: ${d>0?'+':''}${d.toFixed(1)}%, about ${dm.toFixed(2)}ms, in a call budgeted at 30-40ms.`);
h+=T(8,274,K===50?'Ranking forwards all 50 candidates, so it filters nothing.':`Ranking forwards its top 50 and drops ${K-50} of the ${K} candidates.`);
h+=T(8,296,'Recall@K rises with K. Its values come from measurement, so none is drawn here.','var(--mute)');
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Why not 50.** The saving is the difference in the heap: 199,316 - 169,316 = 30,000 operations. That is about 4% of an index compute that is under 1ms, so about 0.03ms. The vector-search call is budgeted at 30-40ms (See A4.1.2), so the saving does not show in the latency. The cost is permanent. Ranking cannot score a video that retrieval did not return, and re-ranking cannot select it (See A8.2.2). And ranking now forwards all 50 candidates it receives, unfiltered.

**Why not 300.** At about 0.5ms per candidate, 200 candidates need about 100ms of forward pass. That is the whole ranking budget before any feature is loaded. 300 candidates need about 150ms, and feature loading per candidate grows too. The stage budgets sum to 290ms of the 300ms end-to-end budget. Ranking at 150ms instead of 100ms makes that sum 340ms (See A8.1.2). So K = 300 does not fit this ranker. A system with 300 or more candidates adds a pre-ranking stage. That stage is a small model that cuts the candidates before the full ranker runs (See A4.9.1).

**How the team chooses K.** The procedure has five steps.

1. The team measures Recall@K offline at several K, for example 50, 100, 200 and 500. The retrieval metric report already tracks Recall@100 and Recall@500 (See A7.6.1).
2. It measures the ranker's latency at the same values of K, on serving hardware.
3. It picks the K where the recall gained per extra candidate no longer pays for the ranker time. The curve has no peak, so the choice is the point where it flattens.
4. An A/B test confirms the choice. An A/B test splits live users between two versions of the system. It is needed because offline recall is measured on logged data, which has labels only for the videos the old system showed (See A7.2.2).
5. The team reads the curve per user segment. Cold users depend on breadth, so their curve can keep rising after the warm-user curve has flattened.

**K counts unique videos.** The five retrieval sources each return their quota, and a merge step removes copies. In one example, five sources asked for 20 videos each return 65 unique videos, not 100. Quotas of 31 each, 155 requested, give about 101 unique (See A4.7.4). So the team sets the quotas so that the merged pool reaches K.

**The rule.** Choose K from two measured curves: Recall@K, and ranker latency at each K. Retrieval time hardly depends on K, so it does not enter the choice.

**What goes wrong.** A team cuts K to save latency. That saves ranking time and almost no retrieval time, and the recall loss is permanent. It shows up as Recall@K falling offline and as a slow decline in click rate online, worst for cold users. It does not show up on a latency dashboard, so it is easy to approve. When the ranking budget is tight, the measured alternative is to quantize the ranker: store each weight in 1 byte instead of 4. Here that takes the ranker from 100ms to 75ms, for nDCG 0.72 -> 0.71 (See A8.2.3). nDCG is a ranking-quality score between 0 and 1 that gives more credit to good videos near the top (See A7.3.5).

> FIXED: An earlier version said that cutting K from 100 to 50 saves about 1.6% of the search cost. It also compared that saving with 3ms of a 50ms search. Both treated the vector-search call as index compute, and the 1.6% counted 64 multiply-adds per scanned video. This system scans PQ codes: each video's 64 numbers compressed to 8 bytes, read with 8 table lookups (See A4.6.4). So the saving is at most about 4% of an index compute under 1ms.

> KEY: K = 100 is a measured choice. Cutting K to 50 saves about 0.03ms of retrieval and loses recall for good. Raising it to 300 needs about 150ms of forward pass in a 100ms ranking budget, so it needs a pre-ranking stage. Choose K where Recall@K flattens, per segment, counted after deduplication.

#### Check yourself

1. Walk through what changes in retrieval and in ranking when K goes from 100 to 50. Give the index operations, the forward pass and what ranking forwards. What is saved, and what is lost?
2. An online store retrieves 200 products for a ranker whose forward pass takes 40ms for 200 products, inside an 80ms ranking budget. A teammate proposes K = 600 "for more recall". Under the same approximation, how long is the forward pass, and what would the store need? How should it choose K instead?
3. Each of five sources is asked for 20 videos, and the team reports K = 100. After the merge, 65 unique videos reach ranking. What is K really, and what do you change?

<details><summary>Answers</summary>

1. Retrieval scans the same 30,000 videos. Only the heap changes: 30,000 x log2(50) = 169,316 operations instead of 199,316. The saving is 30,000 of 731,156 operations, about 4%, so about 0.03ms. The forward pass falls from 50ms to about 25ms. Ranking then forwards all 50 candidates, so it filters nothing. The recall lost is permanent, because no later stage can score or select a video that retrieval did not return.
2. 600 is 3 times 200, so the forward pass becomes about 3 x 40 = 120ms. That alone is over the 80ms budget, before any feature is loaded. The store would need a pre-ranking stage: a small model that cuts the 600 to a number the ranker can score. To choose K, measure Recall@K at several K and the ranker's latency at each. Pick the point where the recall curve flattens, confirm it by an A/B test, and read the curve per segment.
3. K is 65, because K counts the unique candidates that reach ranking. Raise the quotas until the merged pool reaches 100. In the same example, quotas of 31 each give about 101 unique videos. Then count each source's share after deduplication.

</details>

*Source: core A4.1 (Choosing K: Why 100, Not 50 or 300); core A8.2 (Latency Optimization: Reduce candidates returned); core A8.1 (Latency Budget & Breakdown; Latency budget (100ms total)); core A4.6 (Index Sizing and Parameter Tuning); core A4.7 (Deduplication silently changes the allocation, and not evenly); review R02 #47, R02 #48.*

#### What to remember

- Exact search over 3 billion videos costs 192 billion multiply-adds and reads 768GB per request. That takes about 1-10 seconds on a CPU, 20-200 times the 50ms budget.
- IVF splits the catalog into 1 million groups of about 3,000 videos. A query opens the 10 nearest groups (nprobe 10) and scans about 30,000 videos, 1 in 100,000.
- The index compute is about 0.73M operations per query, under 1ms. The vector-search call is budgeted at about 40ms, within the 50ms budget. ANN recall is 50-70%: the share of the exact top 100 that the index returns.
- ANN recall measures the index only. Recall@100 measures the videos users engaged with, and it includes the model's errors.
- Ranking re-scores the candidates and drops the wrong ones, but no stage recovers a video the index missed.
- Vector search is 30-40ms of the 45-70ms of retrieval. That is the budget for the whole call to the index, not the scan. The user tower's 5ms is about 10% of the budget.
- The 50ms is a budget. Requests at 70ms exceed it, and production manages them with caching and a lower nprobe.
- K = 100 is a measured choice. K = 50 saves about 0.03ms of retrieval and loses recall for good. K = 300 needs about 150ms of forward pass in a 100ms ranking budget, so it needs a pre-ranking stage. K counts unique candidates after the merge.

## A4.2 Collaborative filtering

Retrieval needs a way to score videos for one user, and the oldest family of methods is collaborative filtering (CF): learning from who interacted with what. How does CF relate to the two-tower model? Why do some kinds of CF work at 500M users and 3B videos, while others do not? And why did the two-tower model replace matrix factorization? This module compares four ways to apply CF: user-based CF, item-based CF, matrix factorization and the two-tower model. One question explains which ones work: does the thing a method precomputes go stale faster than the method can afford to refresh it? The module comes right after the budget, because each method is judged by what it costs at this scale. It starts with an objection to CF itself. User and video IDs carry no information, so how can CF learn anything from them?

### A4.2.1 CF is a principle, IDs are addresses, and two-tower is one implementation


**The question.** Is the two-tower model collaborative filtering, content-based retrieval, or both? And a user ID or a video ID is an arbitrary label. It can be renamed freely, and nothing in the names "item5" and "item20" shows that both are skiing videos. How can CF learn anything from such labels?

Two terms first.

- **Collaborative filtering (CF)** learns from user-video interactions, as in "users who liked X also like Y". Users who clicked the same videos are treated as similar, whatever the videos are about. CF is a principle, not one model. The two-tower model, matrix factorization and item-based CF are three ways to apply it.
- **Content-based retrieval** finds videos whose content, such as the title or the category, resembles something the user liked.

The short answers come first. CF never reads the value of an ID. It uses each ID as an address: the row or the column where an interaction is recorded. The information is the pattern of which cells are filled. And the architecture alone does not decide whether a model is CF. The training objective decides that. The input features decide whether the model also uses content.

**IDs are addresses.**

> EXAMPLE: Four users and four videos. A 1 means that the user watched the video, a 0 means not, and ? is the cell to predict.
>
> | | item5 | item9 | item20 | item33 |
> |---|---|---|---|---|
> | u2 | 1 | 1 | ? | 0 |
> | u7 | 1 | 1 | 1 | 0 |
> | u19 | 1 | 0 | 1 | 0 |
> | u44 | 0 | 1 | 1 | 1 |

CF reads the table in five steps:

1. Read item5's column: u2, u7 and u19 watched it.
2. Read item20's column: u7, u19 and u44 watched it.
3. Compare the two sets. They share u7 and u19, so two of item5's three viewers also watched item20. So the two videos are related.
4. User u2 watched item5 and has not seen item20. So CF predicts that u2 will like item20.
5. Compare item33 with item5. Only u44 watched item33, and u44 did not watch item5. The two sets share nobody, so CF finds no relation.

No step used the value of any ID. Every step used only which cells hold a 1.

**Renaming changes nothing.** Now rename every ID: u2 becomes u81, item5 becomes item71, item20 becomes item8, and so on. Each 1 moves to a row and a column with new names. But the pattern of filled cells stays the same. The viewers of item71 and of item8 still share two users, so CF still predicts that u81 will like item8.

A model trained on the renamed table learns the same embeddings, attached to the new names. The embedding that belonged to item20 now belongs to item8. Every dot product between a user and a video keeps its value. This property is called equivariance: rename the inputs, and the outputs are renamed the same way. Invariance would mean that the outputs do not change at all. Equivariance is the correct behaviour for data whose names are arbitrary.

<figure class="viz" id="viz-A4-2-1-cells">
<div class="ctl"><button type="button" data-s="0">Original IDs</button><button type="button" data-s="1">IDs renamed</button><button type="button" data-s="2">item20 is new</button></div>
<svg viewBox="0 0 720 270" role="img" aria-label="A four by four table of users and videos, read by collaborative filtering with the original IDs, with renamed IDs, and with item20 as a new video"></svg>
<figcaption>Blue column header: the video the user watched. Magenta column header: the video to predict. A magenta frame marks a user who watched both. Renaming moves the cells but keeps the pattern; a new video has an empty column.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-2-1-cells'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const UN={u2:'u81',u7:'u3',u19:'u50',u44:'u12'},IN={item5:'item71',item9:'item40',item20:'item8',item33:'item66'};
const W={u2:{item5:1,item9:1,item20:'?',item33:0},u7:{item5:1,item9:1,item20:1,item33:0},u19:{item5:1,item9:0,item20:1,item33:0},u44:{item5:0,item9:1,item20:1,item33:1}};
const num=s=>+s.replace(/[a-z]/g,'');
const TXT=[['Who watched item5: u2, u7, u19','Who watched item20: u7, u19, u44','Shared viewers: u7 and u19,','so item5 and item20 are related.','u2 watched item5 and not item20,','so CF predicts that u2 likes item20.','No step read the value of an ID.'],
['Who watched item71: u3, u50, u81','Who watched item8: u3, u12, u50','Shared viewers: u3 and u50,','so item71 and item8 are related.','u81 watched item71 and not item8,','so CF predicts that u81 likes item8.','New names, same pattern, same prediction.'],
['Who watched item5: u2, u7, u19','Who watched item20: nobody yet','Shared viewers: none,','so CF cannot relate item20 to anything.','This is cold start, for new items only.','After about fifty interactions,','CF relates item5 and item20.']];
const draw=st=>{let s='';const ren=st===1;
let users=Object.keys(W),items=Object.keys(W.u2);
if(ren){users.sort((a,b)=>num(UN[a])-num(UN[b]));items.sort((a,b)=>num(IN[a])-num(IN[b]))}
const cell=(u,i)=>st===2&&i==='item20'&&u!=='u2'?0:W[u][i];
const X0=100,Y0=56,CW=62,CH=36;
items.forEach((it,c)=>{const nm=ren?IN[it]:it,col=it==='item5'?'var(--c1)':it==='item20'?'var(--c2)':'var(--ink)';s+=T(X0+c*CW+CW/2,Y0-10,nm,{a:'middle',b:it==='item5'||it==='item20',c:col})});
users.forEach((u,r)=>{const y=Y0+r*CH;s+=T(X0-10,y+CH/2+5,ren?UN[u]:u,{a:'end',b:1});
const both=cell(u,'item5')===1&&cell(u,'item20')===1;
items.forEach((it,c)=>{const v=cell(u,it),x=X0+c*CW,fr=both&&(it==='item5'||it==='item20');
s+=`<rect x="${x+2}" y="${y+2}" width="${CW-4}" height="${CH-4}" rx="4" fill="${v===1?'var(--c1)':v==='?'?'var(--hi)':'var(--soft)'}" fill-opacity="${v===1?0.25:1}" stroke="${fr?'var(--c2)':'var(--line)'}" stroke-width="${fr?3:1}"/>`;
s+=T(x+CW/2,y+CH/2+5,String(v),{a:'middle',b:v!==0,c:v===0?'var(--mute)':'var(--ink)'})})});
TXT[st].forEach((l,j)=>{s+=T(376,62+j*25,l,{b:j===6,c:j===6&&st===2?'var(--c2)':'var(--ink)'})});
s+=T(8,234,'1 = watched, 0 = not watched, ? = the cell to predict.',{c:'var(--mute)'});
s+=T(8,258,st===1?'Rows and columns are sorted by their new names, so every cell moved.':'Rows and columns are in their original order.',{c:'var(--mute)'});
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.s===st)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.s)));draw(0)})();
</script>
</figure>

**The real limit: a new item.** Suppose item20 is a video uploaded today. Nobody has watched it, so its column holds no 1. Its set of viewers is empty, so it shares nobody with item5, and CF produces nothing for it. This is the cold-start limit of CF. It applies only to new items. After about fifty interactions, CF relates item5 and item20 without anyone ever labelling either one as skiing.

A two-tower model that reads only user_id and video_id has exactly the same limit. Its ID embedding table is a lookup table, and each row is learned from behaviour. A new ID's row has had no training, so it is as empty as the new column. So the deciding question is what the model reads. Using IDs, or being neural, does not decide it:

| What the model reads | A new item | Examples |
|---|---|---|
| only interaction data | cannot place it | matrix factorization, item-based CF, a two-tower model with ID embeddings only |
| interaction data plus content or context features | places it from its metadata | the production two-tower model |

So the limit of matrix factorization comes from reading only IDs (See A4.2.4).

**What CF finds that content cannot.** Content similarity compares only the axes that somebody chose to record: category, creator, hashtags. CF finds whatever axes exist in behaviour. One example is videos with no shared metadata that appeal to the same audience. Another is complementary items that are bought together while being nothing alike. A third is taste clusters that match no category anyone would create. "People who watched this also watched that" is a fact about viewers, and no video description contains it. So hybrid models keep both kinds of signal.

**One architecture, three versions.** The second answer concerns the two-tower model. What makes it CF?

> EXAMPLE: The same architecture, two towers and a dot product, in three versions.
>
> | Version | Inputs | Trained on | What it is |
> |---|---|---|---|
> | 1 | user_id; video_id | interactions (clicks) | neural CF |
> | 2 | user_id, age, country, history; video_id, text embedding, category, creator | interactions (clicks) | a hybrid of CF and content: what production deploys |
> | 3 | content features only | content similarity | content-based retrieval, not CF |

Each version learns something different, for these reasons.

1. **Version 1** reads only IDs. An ID carries no information about the video, as the table above showed. So the only signal is which users clicked which videos. Training raises the scores of clicked pairs, so users with similar click histories end up with similar vectors. That is CF.
2. Matrix factorization (MF) also gives each user and each video one learned list of numbers, and scores a pair by their dot product. MF is linear (See A4.2.4). Version 1 adds MLP layers on top, so it is a neural generalization of MF. It is called neural CF.
3. **Version 2** is still trained on clicks, so it still learns the collaborative signal. Its feature inputs add the content signal: the text, category and creator of each video. Both signals go into the same 64 numbers. This hybrid is what production deploys.
4. **Version 3** has the same towers but is trained on content similarity instead of clicks. No interaction enters its training. So it is content-based retrieval, and not CF at all.

**Why it matters.** The hybrid keeps a partial ability to handle cold start. A new video has an untrained video_id embedding, because nobody has interacted with it yet. Version 1 would have nothing else to go on. Version 2 still reads the new video's text, category and creator, so the video gets a usable, if weak, position (See A4.8.2). The two-tower model's Recall@100 on new videos is about 30-40%, against about 50% on average and 70% for warm users.

So calling the production model "our CF model" understates what it does. Its content inputs give new videos a position. An ID-only model gives them none.

**The rule.** CF reads the pattern of filled cells, so arbitrary IDs cost it nothing. The training objective makes a model collaborative, and the architecture is neutral. The inputs decide what a model can do for a new item. A model that reads only interactions cannot place a new item. A model that also reads content or context features can.

**What goes wrong.** There are three mistakes, in two opposite directions.

- Dismissing CF because IDs carry no information. Then the system loses the relations that only behaviour shows, such as woodworking viewers who also watch bread-making.
- Treating the production model as pure CF. That predicts that the model has nothing for new videos. In fact it has a weak guess from content.
- Trusting that guess, or an interaction-only model, too much for new videos. Even the production two-tower model, which reads metadata, reaches only 30-40% recall on new videos. So content and popularity sources stay in the blend until interactions accumulate (See A4.7.1, A4.8).

> KEY: CF uses IDs as addresses. The information is which user-video cells are filled, and renaming the IDs renames the learned embeddings the same way. The training objective makes a model collaborative, and the inputs add content. The production two-tower model is a hybrid, so its content inputs give new videos a weak but usable position.

> PITFALL: Concluding from the renaming argument that CF cannot relate two videos. The argument shows only that ID values carry nothing. The shared viewers carry the relation. CF's real limit appears for a new video, whose column is empty.

**Same pattern elsewhere.** A store's shoppers often buy charcoal and burger buns in the same basket. The two products share no category or keyword, so content similarity never links them. CF links them through the shared baskets. A store's two-tower model trained on purchases, with only shopper and product IDs, is neural CF. Adding the product title and category as inputs makes it a hybrid. So a product listed today still gets a position, which CF alone cannot give it. Training the same towers to match product descriptions makes it content-based search. The general principle: behaviour records relations that no description holds, and descriptions place items that have no behaviour yet. The objective decides which signal a model learns, and the inputs decide what it can use when that signal is missing.

#### Check yourself

1. Walk through how CF decides that u2 will like item20, using only the table. Which step uses the value of an ID?
2. A bookshop renames every book ID during a database migration. It then retrains its matrix factorization model on the renamed purchase table. What happens to its recommendations, and why?
3. A teammate says: "Our two-tower model is neural, so unlike matrix factorization it handles new items." When is that true, and when is it false?
4. Walk through why the ID-only version learns collaborative filtering. What changes when content features are added to the inputs?
5. A job site trains two towers on (job seeker, job) pairs where the seeker applied. The job tower reads the job ID, title and required skills. Is the model CF, content-based or a hybrid? What happens for a job posted five minutes ago?
6. A team trains two towers to predict whether two videos share a category, and then uses them to retrieve videos for users. Is this CF? What can it not learn?

<details><summary>Answers</summary>

1. CF reads item5's column: u2, u7 and u19 watched it. It reads item20's column: u7, u19 and u44 watched it. The two sets share u7 and u19, so the videos are related. User u2 watched item5 and has not seen item20, so CF predicts that u2 will like item20. No step uses the value of an ID. Each step uses only which cells hold a 1.
2. Nothing changes except the names. Every purchase moves to a row and a column with new names, and the pattern of filled cells stays the same. The retrained model learns the same embeddings, attached to the new IDs. So every score keeps its value, and every recommendation is the same book under its new ID. This property is equivariance.
3. It is true if the item tower also reads content features, such as the title and the category. Then a new item gets a vector from its metadata. It is false if the model reads only IDs. A new ID's embedding row has had no training, so the model has the same cold-start limit as matrix factorization. The model's inputs decide the answer. Being neural does not.
4. With only IDs, the inputs say nothing about the videos, so the only signal is which users clicked which videos. Training raises the scores of clicked pairs, so users with similar clicks get similar vectors. That is CF, a neural generalization of MF. Adding content features keeps the click objective, so the collaborative signal stays. The features add a content signal into the same 64 numbers.
5. A hybrid: the objective (applications) is collaborative, and the title and skills are content. The new job's ID embedding is untrained, so its position comes from its title and skills alone. It is retrieved, weakly, for seekers whose vectors match its title and skills. This lasts until applications accumulate and a retrain learns its ID.
6. No. It is trained on content similarity, with no user interactions, so it is content-based retrieval. It cannot learn patterns that exist only in behaviour, such as the viewers of one category also watching an unrelated category.

</details>

*Source: core A4.2 (First: TTNN Is an Architecture, Not a Paradigm; The Objection That Always Comes Up: "IDs Carry No Information"; Type 3: Matrix Factorization); core A4.3 (Retrieval Stage: Why TTNN Over Matrix Factorization?); core A4.8 (Why New Items Get Weak Embeddings); qa Q2, Q63, Q144.*

### A4.2.2 User-based CF: does not scale


**The question.** User-based CF finds the users most similar to you and recommends what they watched. Computing each user's similar users overnight sounds cheap. Why does it fail at 500M users?

It does not fail on storage. It fails because a user's similar users change within hours, and recomputing them every hour costs far too much.

> EXAMPLE: User_A and User_B both watched cooking, DIY and music videos. User_B also watched sports videos. So user-based CF recommends sports videos to User_A.

The method runs in three steps:

1. Offline, a batch job compares users. For each user, it stores the top-K most similar users, called the user's neighbours. With K = 1,000, each user has a list of 1,000 neighbour IDs.
2. At request time, the service reads User_A's neighbour list.
3. It returns videos that the neighbours watched and User_A has not.

**Storage is not the problem.** The table needs 500M users x 1,000 neighbours x 4 bytes per ID = about 2TB. Storing a similarity score next to each ID doubles that to about 4TB. That is large, but it can be bought.

**Freshness is the problem.** Preferences change within hours:

| Day | User_A watched | Truly similar users | What the stored list holds |
|---|---|---|---|
| Day 1 | cooking, DIY | B, C, D | B, C, D (computed on Day 1) |
| Day 2 | sports, music | E, F, G | B, C, D |

On Day 2 the stored list still reflects User_A's Day 1 taste. So User_A gets the cooking and DIY videos that B, C and D watched. Preferences change within hours, and millions of new users arrive every day. So any user's neighbour list goes stale within hours.

<figure class="viz" id="viz-A4-2-2-stale">
<div class="ctl"><button type="button" data-d="1">Day 1</button><button type="button" data-d="2">Day 2</button></div>
<svg viewBox="0 0 720 300" role="img" aria-label="User_A's watches, true neighbours, stored neighbour list and served videos on Day 1 and Day 2, with the storage and freshness costs of user-based CF"></svg>
<figcaption>Switch to Day 2. User_A's taste changed, but the stored neighbour list did not, so the served videos follow the old taste. The box below gives the two costs: storage is affordable, an hourly rerun is not.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-2-2-stale'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const chips=(x,y,a,c)=>{let s='';a.forEach(t=>{const w=16+t.length*7.4;s+=`<rect x="${x}" y="${y-17}" width="${w}" height="24" rx="12" fill="${c}" fill-opacity="0.18" stroke="${c}"/>`+T(x+w/2,y,t,{a:'middle'});x+=w+8});return [s,x]};
const D={1:{w:['cooking','DIY'],n:['B','C','D']},2:{w:['sports','music'],n:['E','F','G']}};
const draw=d=>{const k=D[d],stale=d===2;let s='',r;
s+=T(8,32,'User_A watched today',{b:1});r=chips(250,32,k.w,stale?'var(--c1)':'var(--c3)');s+=r[0];
s+=T(8,74,'Truly similar users today',{b:1});r=chips(250,74,k.n,stale?'var(--c1)':'var(--c3)');s+=r[0];
s+=T(8,110,'Stored neighbour list',{b:1})+T(8,128,'(computed on Day 1)',{c:'var(--mute)'});r=chips(250,118,['B','C','D'],'var(--c3)');s+=r[0];
s+=T(r[1]+8,118,stale?'stale: still the Day 1 neighbours':'matches today',{b:1,c:stale?'var(--c2)':'var(--c4)'});
s+=T(8,164,'Served to User_A',{b:1});
s+=T(250,164,'cooking and DIY videos from B, C and D',{c:stale?'var(--c2)':'var(--ink)'});
if(stale)s+=T(250,184,'while User_A now watches sports and music',{c:'var(--c2)'});
s+=`<rect x="8" y="200" width="704" height="92" rx="8" fill="var(--soft)" stroke="var(--line)"/>`;
s+=T(22,224,'Storage: 500M users x 1,000 neighbours x 4 bytes = about 2TB. Large, but it can be bought.');
s+=T(22,250,'Freshness: rerun every hour over 500M x 500M = 2.5e17 pairs, about 1.6e19 operations per run.',{c:'var(--c2)'});
s+=T(22,276,'One hourly run costs two to three orders of magnitude more than a TTNN retrain.',{c:'var(--c2)'});
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.d===d)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.d)));draw(1)})();
</script>
</figure>

The job would have to rerun every hour to stay fresh. Comparing every pair of 500M users means 500M x 500M = 2.5e17 pairs, that is 2.5 x 10^17. Each hourly run costs roughly 1.6e19 operations. That is two to three orders of magnitude more than a TTNN retrain: 100 to 1,000 times as much. So a fresh user-based table costs far more than TTNN, for a method that learns less.

User-based CF also returns nothing for a new user, because a user with no history has no similar users. For these reasons it is rarely used at billion scale.

**The same logic, turned around.** User-based CF says: users who share your history liked this video. Turn the same logic around, from users to videos: this video is often watched together with the one you just watched. That is item-based CF (See A4.2.3). Only the item version can be precomputed, because a user's taste changes within hours while co-watch patterns hold for days.

**The rule.** A precomputed list is useful only while it is fresh. User neighbourhoods go stale within hours, and an hourly all-pairs rerun costs about 1.6e19 operations. So user-based CF cannot stay fresh at this scale.

**What goes wrong.** With a nightly table, every user whose taste changed today is served yesterday's neighbours. With an hourly table, the job costs about 1.6e19 operations every hour, 100 to 1,000 times a TTNN retrain. And a new user gets nothing either way.

> FIXED: Earlier notes said that recomputing user-based CF every hour would cost about the same as retraining TTNN. Each hourly run is about 1.6e19 operations, two to three orders of magnitude more than a TTNN retrain. So the comparison is far worse for user-based CF than the old note said.

> KEY: User-based CF does not fail on storage, which is about 2TB. It fails on freshness. A user's neighbours change within hours, and recomputing all pairs every hour costs about 1.6e19 operations.

#### Check yourself

1. Walk through why a neighbour list computed on Day 1 serves User_A badly on Day 2. Then say what it would cost to keep the list fresh, compared with a TTNN retrain.
2. A dating app computes, every night, each member's 1,000 most similar members, and recommends the people those members liked. Suppose members' interests change over weeks. Does the argument against user-based CF hold as strongly? What would you compare?
3. A user signs up and watches nothing. What does user-based CF return, and why?

<details><summary>Answers</summary>

1. On Day 1 User_A watched cooking and DIY videos, and the job stored B, C and D as neighbours. On Day 2 User_A watches sports and music, so E, F and G are now the similar users. The stored list still holds B, C and D, so the service returns their cooking and DIY videos. A fresh list needs an hourly rerun over 500M x 500M = 2.5e17 pairs, about 1.6e19 operations per run. That is two to three orders of magnitude more than a TTNN retrain.
2. The freshness argument is much weaker there. The deciding question is whether the precomputed list goes stale faster than the refresh cycle. A nightly list stays mostly fresh when interests change over weeks. So compare how fast interests change with how often the list is rebuilt. Also compare the cost of one all-pairs run with the budget. Two problems remain. The all-pairs cost grows with the square of the number of members. And a new member has no similar members.
3. Nothing. User-based CF needs a history to find similar users, and the new user has none. So there are no neighbours to read.

</details>

*Source: core A4.2 (Type 1: User-Based CF; Key Insight: Stability Dynamics); qa Q63, Q144.*

### A4.2.3 Item-based CF: scales


**The question.** Item-based CF also precomputes a table, but keyed by video instead of by user. Why does its table stay valid when the user table did not?

Its table stays valid because co-watch patterns between videos change slowly, over days. Each day's counts confirm the day before.

> EXAMPLE: Three users' watch lists. A nightly job builds the table from lists like these.
>
> | User | Watched |
> |---|---|
> | User_A | 5-min pasta, recipe channel, cooking tips |
> | User_B | 5-min pasta, 10-min risotto, recipe channel |
> | User_C | 5-min pasta, recipe channel, cooking tips, diet recipes |

The table is built offline and read online:

1. A batch job reads the watch lists. For each pair of videos, it counts the users who watched both.
2. For "5-min pasta", the counts are: recipe channel 3 (A, B, C), cooking tips 2 (A, C), 10-min risotto 1 (B) and diet recipes 1 (C).
3. The job stores one row per video, sorted by count. The "5-min pasta" row reads: recipe channel (3), cooking tips (2), 10-min risotto (1), diet recipes (1).
4. Online, User_D has just watched "5-min pasta". The item-CF source reads that row and returns the top K videos. With K = 2 it returns recipe channel and cooking tips. With K = 4 it also returns 10-min risotto and diet recipes.

**The count is the confidence.** A count of 3 means that three independent users watched both videos. A count of 1 means that one user did, which may be coincidence. So cutting the row at K drops the weakest pairs first. In production K is typically 50-100.

<figure class="viz" id="viz-A4-2-3-table">
<div class="ctl"><button type="button" data-k="2">K = 2</button><button type="button" data-k="4">K = 4</button></div>
<svg viewBox="0 0 720 308" role="img" aria-label="Three watch lists, the co-watch counts with 5-min pasta built from them, and the top K videos returned to User_D"></svg>
<figcaption>Top: the watch lists the nightly job reads. Bottom: the stored row for "5-min pasta", sorted by count. The magenta bars are what User_D gets for the chosen K; the count-1 videos enter only at K = 4.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-2-3-table'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const C={'5-min pasta':'var(--c2)','recipe channel':'var(--c1)','cooking tips':'var(--c4)','10-min risotto':'var(--c3)','diet recipes':'var(--mute)'};
const U=[['User_A',['5-min pasta','recipe channel','cooking tips']],['User_B',['5-min pasta','10-min risotto','recipe channel']],['User_C',['5-min pasta','recipe channel','cooking tips','diet recipes']]];
const ROW=[['recipe channel',3,'A, B, C'],['cooking tips',2,'A, C'],['10-min risotto',1,'B'],['diet recipes',1,'C']];
const draw=k=>{let s=T(8,20,'Build: the nightly job reads every watch list',{b:1,fs:14});
U.forEach((u,i)=>{const y=48+i*30;s+=T(8,y,u[0],{b:1});let x=80;
u[1].forEach(v=>{const w=14+v.length*7.2;s+=`<rect x="${x}" y="${y-16}" width="${w}" height="22" rx="11" fill="${C[v]}" fill-opacity="0.2" stroke="${C[v]}"/>`+T(x+w/2,y,v,{a:'middle'});x+=w+8})});
s+=T(8,152,'Stored row for "5-min pasta", sorted by count of users who watched both',{b:1,fs:14});
ROW.forEach((r,i)=>{const y=166+i*27,on=i<k;s+=T(8,y+15,r[0]);
s+=`<rect x="130" y="${y}" width="${r[1]*90}" height="20" rx="3" fill="${on?'var(--c2)':'var(--mute)'}" fill-opacity="${on?0.55:0.18}" stroke="${on?'var(--c2)':'var(--mute)'}"/>`;
s+=T(130+r[1]*90+10,y+15,r[1]+' ('+r[2]+')',{b:on})+(on?T(560,y+15,'returned',{b:1,c:'var(--c2)'}):'')});
s+=T(8,298,k===2?'User_D just watched "5-min pasta". K = 2 returns recipe channel and cooking tips.':'K = 4 adds the two count-1 videos. One user each, so they may be coincidence.',{c:k===2?'var(--ink)':'var(--c2)'});
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.k===k)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.k)));draw(2)})();
</script>
</figure>

**Why the table stays valid.** Look at the same row a day later:

```
Day 1        "5-min pasta" -> recipe channel (3), cooking tips (2)
Day 2        "5-min pasta" -> recipe channel (5), cooking tips (3)
week later   the same order
```

The counts grew, and the order held. So the table does not go stale. It accumulates counts, and its order becomes more certain. A video's duration, category and creator are fixed after upload. The set of videos it is watched together with changes slowly from day to day. About 100k new videos arrive per day, against a catalog of 3B. That is about 0.003% of the catalog per day, so the overall pattern barely changes. So a daily or weekly refresh is enough.

**What it costs.** In principle the table has an entry for every pair of videos. In practice it is extremely sparse, because most pairs of videos are never watched together. So rows are kept only for the head of the catalog: the videos that actually get co-watched. Each row keeps its top 100 neighbours. Each neighbour ID takes 4 bytes. So even a row for each of the 3B videos would take 3B x 100 x 4 bytes = 1.2TB. Keeping only the top 10 neighbours per row brings that down to 120GB. The table is refreshed daily and kept in a distributed cache (See A8.3.2). A lookup reads one row and K entries, so its cost is O(K). That means the cost grows with K, and not with the 3B catalog.

**Strengths and limits.** Item-CF needs no user embedding. It needs only one watched video as the lookup key. So it returns nothing for a user with zero interactions, and it works from the first watched video onward (See A4.7.2). It also needs no training, and it is simple and stable. Its limits come from the same table. It is frozen between refreshes, so co-watch patterns that appear during the day reach it only at the next refresh. And a new video is absent until it collects co-watches and the next refresh runs. So item-CF is used in production as a complement to TTNN.

**The rule.** Precompute where the signal is stable. Co-watch counts between videos change over days, so a daily table stays valid. A lookup reads K entries, whatever the size of the catalog.

**What goes wrong.** A video uploaded this morning is in no row until users watch it together with other videos and the next refresh runs. So item-CF cannot return it all day. Its first viewers come from content-based retrieval and popularity (See A4.8.3).

> KEY: The item table accumulates: day 2's counts confirm day 1's order. So a table refreshed daily or weekly stays valid, and each lookup reads only K entries.

> PITFALL: Expecting item-CF to return a video uploaded this morning. The video has no co-watches yet, so it has no row and appears in no other video's row. It enters the table only after users watch it together with other videos, at the next refresh.

**Same pattern elsewhere.** An online store's "bought together" list is the same table, with baskets in place of watch lists. It keeps one row per product, sorted by how many baskets held both products. The general principle: precompute relations between items when they change more slowly than the refresh cycle.

#### Check yourself

1. Walk through how the "5-min pasta" row is built from User_A, User_B and User_C, and what K = 2 returns for User_D. Why rank by count?
2. A grocery app builds a "bought together" table every night. A new brand of oat milk launched this morning. Can the table suggest it today? Can it suggest cereal to a shopper who just bought an old brand of oat milk?
3. A teammate proposes to refresh the item-CF table every hour "to keep it fresh". What would that buy, and what would it cost?

<details><summary>Answers</summary>

1. A batch job counts, for each video watched with "5-min pasta", the users who watched both. User_A, User_B and User_C all watched recipe channel with it, so its count is 3. User_A and User_C watched cooking tips with it, so its count is 2. 10-min risotto and diet recipes have 1 each. The row stores the four in order of count. User_D just watched "5-min pasta", so the source reads that row, and K = 2 returns recipe channel and cooking tips. The count is the confidence: 3 means three independent users, while 1 may be coincidence.
2. No for the new oat milk. It has no baskets yet, so it is in no row. It enters only after shoppers buy it with other items and the next nightly build runs. Yes for the cereal, if baskets often held the old oat milk and cereal together. Then the old oat milk's row lists cereal, and the shopper's purchase is the lookup key.
3. Very little. Co-watch patterns hold for days. New videos are about 0.003% of the catalog per day. So an hourly table differs little from a daily one. New videos would enter the table a few hours sooner, once they collect co-watches. The cost is 24 runs of the batch job per day instead of one.

</details>

*Source: core A4.2 (Type 2: Item-Based CF; Key Insight: Stability Dynamics); core A8.3 (What to Cache?: Item-Based CF Scores; Refresh Cadence by Input); qa Q63, Q144; review R02 #13.*

### A4.2.4 Matrix factorization, and why it lost


**The question.** Matrix factorization (MF) learns from the same user-video table as the other CF methods. Why did the two-tower model replace it?

MF did not lose on training cost. It lost on what it can represent and on how it updates. It reads only IDs, so a new video has no representation. Its user rows are fixed at training time. And it is linear.

> EXAMPLE: Three users and four kinds of video. A 1 means that the user watches that kind, a 0 means not, and ? is the cell to predict. This table is an illustration, chosen so that the numbers come out exactly.
>
> | | Cooking | DIY | Sports | Music |
> |---|---|---|---|---|
> | User_A | 1 | 1 | 0 | 0 |
> | User_B | 1 | 1 | 1 | 1 |
> | User_C | 0 | 0 | 1 | ? |

MF works in three steps:

1. MF gives each user a short list of numbers, and each kind of video a list of the same length. The numbers are called factors. Here each list has 2 factors.
2. Training chooses the lists so that each filled cell equals a dot product: the user's list times the video's list.
3. The same lists then fill the empty cells. Each prediction is one more dot product.

For this table, one set of lists fits every filled cell exactly:

```
users    User_A [1, 0]    User_B [1, 1]    User_C [0, 1]
videos   Cooking [1, 0]   DIY [1, 0]       Sports [0, 1]    Music [0, 1]

User_A, Cooking   1 x 1 + 0 x 0 = 1      # matches the table
User_A, Sports    1 x 0 + 0 x 1 = 0      # matches the table
User_B, Music     1 x 0 + 1 x 1 = 1      # matches the table
User_C, Music     0 x 0 + 1 x 1 = 1      # the empty cell: a prediction
```

So MF predicts that User_C will watch music.

Two factors are enough because the table holds only two different patterns. Cooking and DIY are watched by the same users, and so are sports and music. User_B simply has both patterns. So the first factor measures the kitchen pattern, and the second factor measures the sports-and-music pattern. Nobody named these patterns. Training found them in the filled cells.

**Training cost is not the problem.** The real table has 500M users x 3B videos = 1.5e18 cells, and almost all of them are empty. MF never builds that full table. Its training methods, ALS (alternating least squares) and SGD, visit only the observed interactions. So one pass costs about the number of observed interactions times the number of factors. ALS also runs well in parallel, and libraries such as Spark MLlib and cuML implement it.

**What MF can represent.** MF is linear. Each score is one dot product of two stored lists, and nothing transforms the lists before the product. The two-tower model computes each list with layers of a neural network (See A4.3.2). So it can learn non-linear patterns that a plain dot product of stored lists cannot.

The two models have the same final step and different first steps:

| Step | Matrix factorization | Two-tower model |
|---|---|---|
| User input | the user ID | user ID, watch history, age, country |
| User side | look up the user's stored row | layers turn the inputs into 64 numbers |
| Video input | the video ID | video ID, title, category, creator |
| Video side | look up the video's stored row | layers turn the inputs into 64 numbers |
| Score | dot product | dot product |
| When the user's numbers are made | at training time | at every request |

<figure class="viz" id="viz-A4-2-4-mf">
<svg viewBox="0 0 720 296" role="img" aria-label="Matrix factorization and the two-tower model side by side: their inputs, how each side gets its numbers, the shared dot product, and what each does for a new video and for a user whose taste changed today">
<defs><marker id="a474" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--mute)"/></marker></defs>
<text x="180" y="20" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Matrix factorization</text>
<text x="540" y="20" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Two-tower model</text>
<line x1="360" y1="8" x2="360" y2="290" stroke="var(--line)"/>
<rect x="20" y="34" width="150" height="44" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<rect x="190" y="34" width="150" height="44" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<rect x="20" y="94" width="150" height="44" rx="6" fill="var(--c1)" fill-opacity="0.14" stroke="var(--c1)"/>
<rect x="190" y="94" width="150" height="44" rx="6" fill="var(--c3)" fill-opacity="0.14" stroke="var(--c3)"/>
<rect x="105" y="158" width="150" height="28" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<rect x="380" y="34" width="150" height="44" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<rect x="550" y="34" width="150" height="44" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<rect x="380" y="94" width="150" height="44" rx="6" fill="var(--c1)" fill-opacity="0.14" stroke="var(--c1)"/>
<rect x="550" y="94" width="150" height="44" rx="6" fill="var(--c3)" fill-opacity="0.14" stroke="var(--c3)"/>
<rect x="465" y="158" width="150" height="28" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#a474)">
<line x1="95" y1="78" x2="95" y2="92"/><line x1="265" y1="78" x2="265" y2="92"/><line x1="95" y1="138" x2="150" y2="156"/><line x1="265" y1="138" x2="210" y2="156"/>
<line x1="455" y1="78" x2="455" y2="92"/><line x1="625" y1="78" x2="625" y2="92"/><line x1="455" y1="138" x2="510" y2="156"/><line x1="625" y1="138" x2="570" y2="156"/>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="95" y="61">user ID</text><text x="265" y="61">video ID</text>
<text x="95" y="112">the user's row:</text><text x="95" y="130">k numbers, stored</text>
<text x="265" y="112">the video's row:</text><text x="265" y="130">k numbers, stored</text>
<text x="180" y="177">dot product -> score</text>
<text x="455" y="52">user ID, history,</text><text x="455" y="70">age, country</text>
<text x="625" y="52">video ID, title,</text><text x="625" y="70">category, creator</text>
<text x="455" y="112">layers -> 64 numbers,</text><text x="455" y="130">at every request</text>
<text x="625" y="112">layers -> 64 numbers,</text><text x="625" y="130">at upload and retrain</text>
<text x="540" y="177">dot product -> score</text>
</g>
<g font-size="13">
<text x="16" y="214" font-weight="700" fill="var(--ink)">A video uploaded today:</text>
<text x="16" y="233" fill="var(--c2)">no row, so MF has no score for it.</text>
<text x="16" y="262" font-weight="700" fill="var(--ink)">A user who switched to sports today:</text>
<text x="16" y="281" fill="var(--c2)">the row from the last factorization.</text>
<text x="376" y="214" font-weight="700" fill="var(--ink)">A video uploaded today:</text>
<text x="376" y="233" fill="var(--c4)">a vector from its title, category, creator.</text>
<text x="376" y="262" font-weight="700" fill="var(--ink)">A user who switched to sports today:</text>
<text x="376" y="281" fill="var(--c4)">the user tower reads the new history.</text>
</g>
</svg>
<figcaption>Both models score a pair with one dot product. MF stores one row per user and per video, built from IDs only. The two-tower model computes the user's 64 numbers at every request, from inputs that include content. The bottom lines show the two cases that decided the choice.</figcaption>
</figure>

**Why MF lost.** Four reasons, and the last one decided the choice:

1. Updates are awkward. A new user or a new video has no row. Adding rows means factorizing again.
2. User rows are fixed at training time. A user who switches to sports this morning keeps the old row until the next factorization. This is the same staleness as user-based CF (See A4.2.2).
3. MF is linear, so it cannot learn non-linear patterns.
4. MF reads only the interaction table. It cannot take content or context features. So a new video with no interactions has no representation at all.

**Why the two-tower model works at this scale.** It trains with minibatch SGD on GPUs, so a retrain every 6-12 hours is affordable (See A8.5.3). FAISS search reads only a small part of the catalog. So its cost grows much more slowly than the catalog, and a search over 3B videos fits the 50ms budget (See A4.6.2). Each user and each video is 64 numbers. The layers learn non-linear patterns. Two mechanisms keep it fresh. The user tower runs at every request, so the user's vector follows today's watching. And each retrain brings changes in what the inputs predict into the weights. The index rebuild after a retrain runs in the background, so serving is not affected (See A4.6.6). This is the standard design for retrieval at this scale.

**The rule.** Judge a retrieval model by what it can represent and how fresh it stays. Training cost alone does not decide. MF trains in parallel at a reasonable cost, and it still lost. It reads no content, and its user rows are fixed at training time.

**What goes wrong.** An MF retriever returns nothing for any video uploaded since the last factorization. It also serves each user the taste recorded at that factorization. Even the production two-tower model reaches only 30-40% recall on new videos, through its content inputs. MF has no path to them at all.

> FIXED: Earlier notes made two claims about MF. It is slow because it trains on the full users x videos table. And it cannot be parallelized. Both claims are wrong. ALS and SGD visit only the observed interactions, and ALS parallelizes well. MF lost on what it can represent and on how it updates.

> KEY: MF lost on representation and updates. It reads only IDs, so a new video has no representation. Its user rows are fixed at training time, and it is linear. The two-tower model reads content, computes the user vector at every request and retrains every 6-12 hours.

**Same pattern elsewhere.** An online store that recommends with MF has no row for a product listed today. So the product cannot be recommended until the next factorization. A two-tower model that reads product titles and categories gives the product a weak position at once (See A4.2.1). The same reasoning chose the two-tower model for this system: pick the option whose prerequisites exist (See A4.3.1). The general principle: a model that reads only interactions has nothing for an item that has none.

#### Check yourself

1. Walk through how MF predicts the User_C, Music cell of the small table. What does each of the two factors measure?
2. A bookshop has 2M readers and 5M books. A teammate says MF is too slow for it, because the table has 1e13 cells. What is wrong with that argument? What would be the real objections to MF?
3. A new user signs up and watches three sports videos. What does MF have for this user? What does the two-tower model have?

<details><summary>Answers</summary>

1. MF gives each user and each kind of video a list of 2 numbers. Training chooses them so that every filled cell equals a dot product. User_C's list is [0, 1], and so is Music's. So the empty cell is 0 x 0 + 1 x 1 = 1, and MF predicts that User_C will watch music. The first factor measures the kitchen pattern: cooking and DIY, watched by the same users. The second measures the sports-and-music pattern. User_B has both patterns, so User_B's list is [1, 1].
2. MF never builds the full table. ALS and SGD visit only the observed purchases. So a pass costs about the number of purchases times the number of factors. ALS also runs in parallel. The real objections are about representation and updates. A book added today has no row, and MF cannot use its description to make one. Reader rows stay fixed until the next factorization. And the model is linear.
3. MF has no row for the user until the next factorization, so it cannot score any video for this user. The two-tower model's user tower reads the three sports videos at the next request. So the user's vector moves toward sports at once, with no retraining. Three videos are still a thin history, so the vector is weak.

</details>

*Source: core A4.2 (Type 3: Matrix Factorization; Type 4: TTNN); core A4.3 (Retrieval Stage: Why TTNN Over Matrix Factorization?; What Is True Across All of Them); core A8.3 (Refresh Cadence by Input); qa Q63, Q144; weakness 04 (matrix rank).*

### A4.2.5 Stability dynamics: the rule behind all four


**The question.** Two of the four CF methods work at this scale, and two do not. What one rule separates them?

One question separates them: does the thing a method precomputes go stale faster than the method can afford to refresh it? The two methods that work store only what stays valid between refreshes. They compute the rest at request time.

> EXAMPLE: Two signals over two days.
>
> | Signal | Day 1 | Day 2 |
> |---|---|---|
> | User_A's taste | cooking, DIY | sports, music |
> | The "5-min pasta" row of the co-watch table | recipe channel (3), cooking tips (2) | recipe channel (5), cooking tips (3) |
>
> A week later the pasta row still has the same order. User_A's taste can change again within hours.

Apply the question to each method:

1. **User-based CF** stores each user's neighbours. Neighbours follow taste, and taste changes within hours. A fresh table needs an hourly all-pairs run of about 1.6e19 operations. So the refresh it can afford, nightly, is far too slow. It fails.
2. **Item-based CF** stores each video's co-watch row. The counts grow, and the order holds for days. A daily or weekly refresh is affordable and fast enough. It works.
3. **Matrix factorization** stores each user's row of factors at training time. Those rows follow taste, and a new user or video needs a new factorization. So the user rows go stale between factorizations, like user-based CF's lists. It fails, and it also has nothing for a new video.
4. **TTNN** stores only the video side: the video vectors and the index, renewed with each retrain every 6-12 hours. It computes the user vector at every request from live features, in about 5ms. So the part that changes fastest is never stored. It works.

<figure class="viz" id="viz-A4-2-5-timeline">
<svg viewBox="0 0 720 366" role="img" aria-label="A two-day timeline in which User_A's taste changes at hour 30, showing which stored objects of the four methods stay valid and which go stale"></svg>
<figcaption>Illustration over two days: User_A's taste changes at hour 30, and the two failed methods rebuild nightly. Green: the stored object still matches what it predicts. Magenta: it is stale. Thick ticks mark rebuilds; thin ticks stand for requests, where the user vector is computed.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-2-5-timeline'),svg=f.querySelector('svg');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const X=h=>220+h*10,ST={ok:['var(--c4)','0.18'],st:['var(--c2)','0.15'],ck:['var(--c3)','0.18'],sp:['var(--c1)','0.18']};
const L=[["User_A's taste",'what the user wants now',[[0,30,'ck','cooking, DIY'],[30,48,'sp','sports, music']],[]],
['User-based CF','neighbour lists, nightly',[[0,30,'ok','matches the taste'],[30,48,'st','stale: still cooking']],[0,24,48]],
['Matrix factorization','user rows, per factorization',[[0,30,'ok','matches the taste'],[30,48,'st','stale: still cooking']],[0,24,48]],
['Item-based CF','co-watch rows, daily',[[0,48,'ok','counts grow; the order holds']],[0,24,48]],
['TTNN user vector','computed per request',[[0,30,'ok','cooking'],[30,48,'ok','sports']],'req'],
['TTNN model + index','retrained every 6-12 h',[[0,48,'ok','a new model and index every 6-12 hours']],[0,6,12,18,24,30,36,42,48]]];
let s='';
L.forEach((l,i)=>{const y=36+i*44;s+=T(8,y+14,l[0],{b:1})+T(8,y+30,l[1],{c:'var(--mute)'});
l[2].forEach(g=>{const c=ST[g[2]];s+=`<rect x="${X(g[0])}" y="${y}" width="${X(g[1])-X(g[0])}" height="32" fill="${c[0]}" fill-opacity="${c[1]}" stroke="${c[0]}"/>`+T(g[0]===0&&g[1]===48?X(15):(X(g[0])+X(g[1]))/2,y+21,g[3],{a:'middle',b:g[2]==='st',c:g[2]==='st'?'var(--c2)':'var(--ink)'})});
if(l[3]==='req'){for(let h=1;h<48;h++)s+=`<line x1="${X(h)}" y1="${y+25}" x2="${X(h)}" y2="${y+32}" stroke="var(--ink)" stroke-opacity="0.5"/>`}
else l[3].forEach(h=>{s+=`<line x1="${X(h)}" y1="${y-3}" x2="${X(h)}" y2="${y+8}" stroke="var(--ink)" stroke-width="2.5"/><line x1="${X(h)}" y1="${y+24}" x2="${X(h)}" y2="${y+35}" stroke="var(--ink)" stroke-width="2.5"/>`})});
s+=`<line x1="${X(30)}" y1="30" x2="${X(30)}" y2="300" stroke="var(--c2)" stroke-width="1.5" stroke-dasharray="5 4"/>`+T(X(30)+5,26,'taste changes at hour 30',{c:'var(--c2)'});
s+=`<line x1="${X(0)}" y1="300" x2="${X(48)}" y2="300" stroke="var(--mute)"/>`;
[0,12,24,36,48].forEach(h=>{s+=`<line x1="${X(h)}" y1="300" x2="${X(h)}" y2="306" stroke="var(--mute)"/>`+T(X(h),320,h+' h',{a:'middle',c:'var(--mute)'})});
s+=T(X(12),338,'Day 1',{a:'middle',b:1})+T(X(36),338,'Day 2',{a:'middle',b:1});
s+=`<rect x="8" y="348" width="14" height="14" fill="var(--c4)" fill-opacity="0.18" stroke="var(--c4)"/>`+T(28,360,'still valid');
s+=`<rect x="118" y="348" width="14" height="14" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>`+T(138,360,'stale');
s+=`<line x1="200" y1="346" x2="200" y2="352" stroke="var(--ink)" stroke-width="2.5"/><line x1="200" y1="358" x2="200" y2="364" stroke="var(--ink)" stroke-width="2.5"/>`+T(210,360,'rebuild');
[284,290,296].forEach(x=>{s+=`<line x1="${x}" y1="357" x2="${x}" y2="364" stroke="var(--ink)" stroke-opacity="0.5"/>`});s+=T(304,360,'requests (user vector computed)');
svg.innerHTML=s})();
</script>
</figure>

The same comparison in one table:

| Method | What it precomputes | How fast that changes | Refresh it can afford | Status |
|---|---|---|---|---|
| User-based CF | each user's 1,000 neighbours | within hours | nightly; hourly costs about 1.6e19 operations per run | rarely used |
| Item-based CF | each video's co-watch row | over days | daily or weekly | used, beside TTNN |
| Matrix factorization | a row of factors per user and per video | user rows: within hours | a new factorization | superseded |
| TTNN with FAISS | the video vectors and the index | with each retrain | every 6-12 hours | standard |

TTNN precomputes nothing about the user. It computes the user vector at every request, which is why its row has no user entry.

**The rule.** Precompute only what stays valid longer than the refresh cycle you can afford. Compute the rest at request time.

**What goes wrong.** A table that goes stale faster than its refresh serves an old state. On Day 2, User_A gets the cooking videos of the Day 1 neighbours. Refreshing it fast enough costs about 1.6e19 operations every hour instead. The opposite mistake wastes work: refreshing a stable table much faster than it changes. An hourly item-CF table differs little from a daily one, and it costs 24 runs a day.

> KEY: Both survivors match their refresh cost to how fast their signal changes. Item-based CF stores what changes over days and refreshes it daily. TTNN stores only the video side, renewed every 6-12 hours, and computes the user vector at every request.

> PITFALL: Judging a CF method by its storage or its training cost alone. User-based CF's 2TB table is affordable, and its failure is the refresh. MF trains in parallel, and its failures are fixed user rows and no content. Ask how fast the stored thing goes stale.

**Same pattern elsewhere.** The same question decides what a serving system caches. Video vectors, metadata, the index and the trending list are shared and change slowly, so they are cached. The user's current intent and the final ranked list are personal and change fast, so they are computed per request (See A8.3.1). The general principle: store what stays valid longer than its refresh cycle, and compute the rest when it is needed.

#### Check yourself

1. Apply the rule to user-based CF and to item-based CF. For each, say what is precomputed, how fast it changes, and what refresh it can afford.
2. A food-delivery app considers two precomputed tables. Table (a) holds, for each dish, the dishes most often ordered together with it. Table (b) holds, for each customer, the kind of food they want tonight. Which one can be built once a day, and what should happen to the other?
3. A teammate proposes to precompute every user's TTNN vector nightly, to save the 5ms per request. What breaks?

<details><summary>Answers</summary>

1. User-based CF precomputes each user's neighbour list. The neighbours follow taste, which changes within hours. A nightly table serves yesterday's neighbours, and an hourly all-pairs run costs about 1.6e19 operations. So the affordable refresh is far slower than the change, and the method fails. Item-based CF precomputes each video's co-watch row. Its counts grow, and its order holds for days. A daily or weekly refresh keeps it valid, so the method works.
2. Table (a) can be built once a day. Dish pairs behave like the co-watch table: they change over days, so a daily table stays valid. Table (b) behaves like a user's taste. It is personal and changes within hours, so a daily table would serve yesterday's choice. Compute it per request from the customer's current context, as TTNN computes the user vector.
3. The stored vector would be up to a day old. A user who switched from cooking to sports this morning would get cooking candidates from TTNN until the next night. That is the user-based CF failure again. The 5ms is about 10% of the 50ms retrieval budget (See A4.1.2), and computing the vector per request is what keeps it fresh.

</details>

*Source: core A4.2 (Key Insight: Stability Dynamics; Type 1: User-Based CF; Type 2: Item-Based CF; Type 3: Matrix Factorization; Type 4: TTNN); core A8.3 (The Question That Sorts Everything; Refresh Cadence by Input); qa Q63, Q144.*

#### What to remember

- CF uses IDs as addresses. The information is which user-video cells are filled. Renaming the IDs renames the learned embeddings the same way, so every score stays the same (equivariance).
- A model that reads only interactions cannot place a new item: MF, item-based CF and an ID-only two-tower model. The production two-tower model also reads content, so it places a new video from its metadata, weakly (30-40% recall).
- User-based CF fails on freshness, not storage. The table is about 2TB. Staying fresh needs an hourly run of about 1.6e19 operations, 100 to 1,000 times a TTNN retrain.
- Item-based CF works. Its co-watch table accumulates counts, and the order holds for days, so a daily or weekly refresh is enough. A lookup is O(K). It needs one watched video as its key, and a new video is absent until it collects co-watches.
- MF lost on representation and updates, not training cost. ALS visits only the observed interactions and runs in parallel. But MF's user rows are fixed at training time, and it is linear. It reads no content, so a new video has no representation.
- TTNN works at this scale. GPU training allows a retrain every 6-12 hours. FAISS search fits 3B videos into the 50ms budget. The user vector is computed at every request.
- The rule behind all four: precompute only what stays valid longer than the refresh cycle you can afford. Compute the rest at request time.
