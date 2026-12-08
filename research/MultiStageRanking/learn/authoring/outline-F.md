# 8 Production and deployment
> How does the three-stage system from sections 4-6 serve real traffic fast, stay fresh, survive failures and stay affordable?
## 8.1 The latency budget [core 6.3]
> How much time does one request get, and how is that time measured?
### 8.1.1 The 300ms end-to-end budget
> Where does the time go across the stages?
- The total budget is 300ms, set by user tolerance.
- Retrieval gets 50ms to generate 100 candidates.
- Ranking gets 100ms to score 100 candidates and forward the top 50.
- Re-ranking gets 10ms to select the served 10 from the 50.
- Network and RPC get 50ms, for load balancing and RPC overhead.
- Client-side rendering gets 80ms.
- The planned total is 290ms, so only 10ms of the budget is unallocated.
- These numbers are budgets, the most each stage may take, not typical times (see 8.1.2).
- Retrieval at 60ms brings the total to 300ms, so there is no margin left.
- Ranking at 150ms or network at 100ms brings the total to 340ms, so the alert fires and users notice.
- FIXED(R02 #8) This funnel has no pre-ranking stage, because retrieval returns only 100 and DCNv2 can score all 100 inside its budget.
  - A pre-ranking stage (3B -> 5,000 -> 300 -> 50 -> 10) is the common production answer when retrieval returns thousands. See section 4 (retrieval architectures beyond two-tower).
### 8.1.2 Percentiles and the tail
> Why is the median the wrong number to watch?
- Measured in production: p50 120ms, p95 180ms, p99 280ms (the baseline), p99.9 290ms.
- Targets: p50 < 150ms, p95 < 200ms, p99 <= 300ms (the budget); the p99 baseline leaves about 20ms of headroom.
- The median is far below the 290ms of stage budgets, because most requests finish every stage well under its budget. The slowest 1% come close to using every budget at once, so p99 is 280ms.
- p50 is the median user's experience, p95 is where slow users suffer, and p99 is the usual SLA target.
- A median says almost nothing at scale, because the slowest 1% is millions of requests a day.
- A request finishes only when every service it touched finishes, so request reliability is the product of component reliabilities.
  - 6 services, each fast 99% of the time, give a request that is fast about 94% of the time.
- Every component can improve its own p99 while the whole request gets worse.
- Splitting a service into more services makes the tail worse by default, because more p99s compound.
- Splitting also adds a fixed cost to every request, because each new boundary is a network hop plus serialization.
- Latency is a property of the system under load, not of the code, because near saturation requests wait for resources.
  - A system comfortable at 60% utilization can fail at 85%, so latency problems appear suddenly and track traffic rather than deploys.
### 8.1.3 Latency by user segment
> Does every user get the same budget?
- Mobile on 4G has about 100ms network latency with higher variance, and a 400ms total budget.
- Desktop on wifi has about 20ms network latency and a 300ms total budget.
- Developing markets on 2G have 300ms+ network latency and a 1000ms total budget.
- Serve lightweight models (for example lower embedding dims) to slow users and full models to fast users, because a fast adequate answer beats a slow good one once the network has spent the budget.
## 8.2 Making the system faster [core 6.3]
> Given the budget, which latency savings are worth taking, and which are traps?
### 8.2.1 The four ways to make anything faster
> What are the only kinds of latency fix, and what does each cost?
- Every latency fix is one of four, and each has one characteristic limit.
- Do it earlier: precompute outside the request path. The limit is staleness.
  - Ask two questions: can you refresh faster than the value changes, and is a stale view good enough for this decision?
- Do it once for many: cache across requests, or batch to share fixed cost. The limit is hit rate and waiting.
  - The first request in a batch waits for the batch to fill, so batching trades latency for throughput.
- Do less work: approximate with ANN over exact search, quantization, smaller embeddings, fewer candidates. The limit is accuracy, and that trade is explicit and priced.
- Do it in parallel: shard and fan out. The limit is the tail.
  - Median latency falls because each machine does less, and tail latency rises because the request waits for the slowest of N.
  - This buys median latency with tail latency, which is a different trade from batching.
### 8.2.2 Retrieval optimisations, and why cutting K is the wrong lever
> Which retrieval savings are real, and why are retrieval savings the most expensive kind?
- Precomputing user embeddings hourly would save 4ms (1ms lookup instead of 5ms compute), and this system does not take it.
  - The reason: an hourly embedding misses the user's last hour, which is the most informative hour for a user mid-session. So the user embedding is computed per request.
- Loading the FAISS index into memory at startup instead of disk saves 10ms, which takes retrieval from 50ms to 40ms.
- Do not cut retrieval from top-100 to top-50, because it saves almost nothing and its cost is permanent.
- K is not what IVF search spends time on, because the scan of the nprobe selected cells dominates and only the top-K heap depends on K.
  - At 3B vectors, nlist 1M, nprobe 10: 30,000 vectors scanned and 1,920,000 distance ops per query.
  - Heap ops are 199,316 at K=100 and 169,316 at K=50, a difference of about 1.6% of search cost.
  - The 1.6% does not depend on nprobe, because both scan and heap work grow with vectors scanned.
- The levers that move IVF latency are nprobe and nlist, because they set how many vectors get scanned. See section 4 (index tuning).
- The cost of a smaller K is permanent, because ranking cannot score an item retrieval never returned and re-ranking cannot select it.
  - Pool quality also drops: ranking used to forward the best 50 of 100, and now forwards 50 of 50 unfiltered.
  - It shows up as Recall@K falling offline and a slow CTR decline online, worst for cold users, and never on the latency dashboard.
- Latency savings taken at retrieval are the most expensive kind, because retrieval errors are unrecoverable.
- WEAK The cheapest saving to approve is often the most expensive one to take.
  - Reducing nprobe shows its benefit on the latency dashboard at once, and its cost only as a recall drop on an unread report plus a slow CTR decline blamed on seasonality.
  - A hypothetical approval example: "saves 20ms for 1% of nDCG" is a cost someone signs off on; the measured v2 numbers are in 8.2.3.
  - So a review process that weighs stated costs favours changes whose costs are unstated, and the retrieval asymmetry must be written into the proposal.
### 8.2.3 Ranking optimisations: quantization, smaller embeddings, GPU batching
> How is the 100ms ranking step made cheaper, and what does each option cost?
- Quantizing weights from float32 to int8 makes the model 4x smaller and saves 25ms (100ms -> 75ms) for nDCG 0.72 -> 0.71, about 1.4% relative.
- Reducing embedding dimensions from 300 to 200 is listed as saving 5ms at about 1% accuracy loss.
- GPU batching of 10 requests per forward pass raises throughput far more than it cuts latency.
  - CPU: 100ms per request, so 10 requests per second per core.
  - GPU: 50ms per batch of 10, so 200 requests per second per GPU.
  - Per-request latency is the 50ms pass plus the wait for the batch to fill, so at best about 100ms -> 50ms+.
  - "5ms per request" is GPU time divided by batch size. It is a cost per request, not a time any request waits.
- Version trade-off table: v1 baseline 100ms nDCG 0.72, v2 quantized 75ms nDCG 0.71, v3 smaller 60ms nDCG 0.68.
- v2 is the recommendation, because it meets the latency target at an acceptable accuracy loss, while v3 loses too much accuracy.
### 8.2.4 Degrading at the tail
> What do you do with requests that cannot be made fast?
- Past a point slow requests cannot be made fast, so they are made to complete with a worse answer.
- Timeout with fallback: if retrieval is not back in 40ms, serve the cache or popularity, because a worse answer beats no answer.
- Hedged requests: send to two replicas and take the first, at the cost of extra capacity.
- Load shedding: under overload, drop the expensive path on purpose rather than letting every request slow down.
- Decide the degraded response in advance, because otherwise the degraded response is an error page.
## 8.3 Caching and pre-computation [core 6.5]
> Which parts of the system can be computed once and reused, and how does caching fail?
### 8.3.1 Why cache, and the rule that sorts everything
> What does caching buy, and how do you decide what to cache?
- At 10M DAU and 2 requests per user per day there are 20M requests a day.
- At about 150ms per request (5ms user embedding, 40ms FAISS search, 100ms ranking), that is 833 hours of CPU a day without caching.
- No caching savings percentage is given, because the earlier figure was assumed, not measured. The saving depends on hit rates and on which steps a cache can serve. See 8.8.1.
- Caching reduces both latency and infrastructure cost.
- The sorting question: does this value go stale faster than you can refresh it?
- Cache what is shared and slow-moving: item embeddings, metadata, indexes, candidate lists, popularity tables.
- Compute what is personal and fast-moving: the user's current intent and the final ranked list.
- Caching works best where personalization matters least, so the main rule is: cache the inputs, compute the ordering.
- A cached object is only as cacheable as its most volatile field.
  - Example: the restaurants serving a postcode change rarely, but whether each is open changes constantly. An hour-long cache shows restaurants that closed twenty minutes ago.
  - So split the object: cache the slow-moving set and check the volatile field live.
### 8.3.2 What is cached
> Which concrete objects sit in cache, how big are they, and how often do they change?
- User embeddings are not cached; the slow-moving user features the tower reads are cached instead.
  - The rejected hourly table would be 500M users x 64 dims x 4 bytes = 128 GB, save about 4ms, and miss the user's last hour.
- The FAISS index is held in memory and rebuilt every 6-12 hours with each two-tower retrain.
  - Uncompressed it would be 3B x 64 x 4 bytes = 768 GB, so IVF_PQ is used at about 36 GB (24 GB codes + 12 GB ID lists).
  - Load the compressed index at startup, keep it in GPU memory if available, and swap in the rebuilt index together with the new embeddings.
  - Keeping the index in memory saves 10ms per request (see 8.2.2).
- Item-based CF scores are recomputed daily and stored in a distributed cache (Cassandra).
  - 3B x top-100 neighbours x 4 bytes = 1.2 TB, so only the top-10 are kept, at 120 GB, saving 20ms per request.
- The popularity and trending list is recomputed hourly: the top-1M videos by engagement, about 1 GB in memory, saving 5ms per request.
  - The top-100 of it is returned for cold users.
### 8.3.3 TTLs, invalidation and refresh cadence by input
> How fresh must each input be, separately from how often the model retrains?
- Training cadence and input freshness are separate schedules: a retrain changes the weights, and a refresh changes an input the model reads.
- TTL per cache type: user features 1 hour, FAISS index 6-12h, item-CF scores 24h, popularity 1 hour.
- The FAISS index must be rebuilt whenever embeddings change, because otherwise it returns wrong neighbours. See section 4 (recompute vs retrain).
- Invalidation on update: when new popularity scores land at 2pm, delete the old cache and load the new one; serve the stale cache until 2:01pm.
- Refresh cadence by input:
  - User recent behaviour (watch history, session): every request, read by the user tower and ranking.
  - User embedding: every request (~5ms), read by ANN search.
  - User static features (demographics): cached, TTL ~1 hour.
  - Item content features (title, category, encoder output): once, at upload.
  - Item embeddings and ANN index: every retrain (6-12h); a new item gets its embedding at upload.
  - Item social signals (views, likes, trending): hourly, for ranking features and the popularity source.
  - Item-CF co-watch table: daily.
- WEAK Item content features never change after upload, but the item embedding changes at every retrain, because the item tower's weights change.
- Here the retrieval item tower reads only ID and content, so view and like counts reach retrieval through the hourly popularity source.
- Putting counts into the item tower is a valid alternative, but counts then reach the index only when an item is re-embedded.
  - Re-embedding only the items whose counts moved works, but it must use the weights that built the current index, or those vectors land in a different space.
### 8.3.4 Tiered caching
> How is cache organised across memory, network and disk?
- Tier 1, local on-server cache: 1 GB, <1ms, the most recent 100k videos and top 1M users, 5-10% miss rate, LRU eviction.
- Tier 2, distributed cache (Redis or Memcached): 256 GB, 5-10ms because of the network hop, 1-2% miss rate, consistent hashing over 10 nodes.
- Tier 3, database: 1 TB, 50-100ms disk I/O, holds all videos and users, 0% miss rate, the backup when Tier 2 fails.
- A request checks Tier 1, then Tier 2, then Tier 3, and fills each faster tier it missed on the way back.
- A new user needs no cached embedding, because the user tower runs per request (~5ms) on signup context, device and country and returns a weak near-generic vector.
  - Content and popularity sources carry the request until interactions build up. See section 4 (cold start).
  - A design with hourly precomputed user embeddings has a gap here: a new user has no row for up to an hour.
### 8.3.5 How caching fails
> What breaks when the cache is cold, expires at once, or caches the wrong thing?
- A miss changes what the system can handle: 95% hit rate sends 5% of requests to the slow path, and 0% after a deploy sends 100%.
  - That is 20x the slow-path load on hardware sized for the normal case, so CPU saturates, queues grow, latency rises non-linearly and retries make it worse.
- Capacity planning must assume the cache is empty, or the first cold start is an outage.
- Options, cheapest first: roll out gradually, warm the cache before serving, use a shared cache that survives restarts, provision for the cold case, serve degraded results while warming.
- Stampede: a popular key expires, a thousand requests miss at once and all recompute the same value.
  - Fix: let one request recompute while the others wait or serve the stale value.
- Caching a user's final ranked feed for 15 minutes is a correctness failure, because the user watches three cooking videos and nothing changes.
- No monitor catches it: latency improves, cost improves, error rate is unchanged.
  - The damage appears as engagement falling over weeks and is blamed on the model, the content mix or seasonality. See 9.5.2.
### 8.3.6 Cache health monitoring
> Which numbers show the cache is working?
- Target hit rate 90%+, miss rate < 10%, size within budget, update latency < 1 second, eviction rate < 1% per day.
- Hit rate below 85% (typical is 92%) means the cache is too small or corrupted.
- Update latency above 10 seconds means an infrastructure issue.
- Size above budget means Tier 2 capacity must grow.
## 8.4 Serving path and release [core 6.6]
> How does a request flow through services, and how does a new model reach production safely?
### 8.4.1 The request path
> Which services does one request touch?
- The user's app calls the API gateway, which handles load balancing and authentication.
- The ranking service (Flask or gRPC) loads features from Redis in about 5ms.
- It calls the retrieval service (50ms), runs the ranking model (100ms), and calls the re-ranking service (10ms).
- The response returns recommendations plus metadata to the client.
### 8.4.2 Canary, gradual rollout and rollback
> How is a new model shipped, and what does each step actually check?
- Step 1, offline validation: nDCG and recall on the test set. See section 7.
- Step 2, canary: 1% of traffic for 1 hour. 1% of 10M DAU is 100k users per day, and one hour sees only a fraction of them.
- WEAK A canary is a safety check (crashes, latency, malformed output), not a quality check, because an hour of data measures the novelty response. See section 7 (online evaluation).
- Step 3, monitor CTR, latency and errors.
- Step 4, gradual rollout: 1% -> 10% -> 50% -> 100% over 3 days.
- Step 5, A/B test against the previous model. See section 7.
- Rollback plan: if metrics drop >2%, alert on-call and roll back to the previous model in about 2 minutes, keeping the bad model's metrics for the post-mortem.
- WEAK Rollback is fast only if the change is rollback-safe, which is a design property.
  - Schema changes, shared-state writes, data migrations and logging changes are not trivially reversible.
### 8.4.3 Release checklist
> What must be true before, during and after release day?
- Pre-release (1 day before): code review with 2 approvals, offline metrics meet threshold, load test at 10x peak traffic, documentation updated, rollback procedure tested.
- Release day: deploy to staging, run smoke tests, create a 1% canary for 1 hour, monitor it.
- If the canary is fine, roll out gradually; if not, roll back and investigate.
- Post-release: check metrics every 5 minutes in the first hour, every 30 minutes in the first day, daily in the first week, then document learnings.
## 8.5 Retraining schedule [core 6.6, 7.2]
> How often does each stage retrain, and what does a retrain actually involve?
### 8.5.1 Retrain cadence per stage
> Why does each stage retrain at a different rate?
- Retrieval retrains every 6-12 hours, because fresh clicks give a quick signal and capture trends. The risk is overfitting to noise.
- Ranking retrains weekly, because it needs complete labels (watch time, engagement) and is more stable.
- Re-ranking parameters (diversity weights) change quarterly, and this is config only, with no retraining.
  - They follow platform strategy, and user diversity preference is stable month to month.
- The three schedules are not synchronized and do not need to be.
- Anything that shares a representation must ship together, such as a retrieval retrain and its ANN index rebuild. See 9.3.3.
### 8.5.2 Online vs offline retraining
> Why run two training schedules at all?
- One fact drives the split: labels arrive at different speeds. Click in about 5 minutes, watch>30s in 5 to 30 minutes, engagement in an hour or more.
- So you either train on fresh data with incomplete labels, or on complete labels for older data, and this system does both.
- Online retrain: every 6-12 hours, latest batch of logs, clicks only. It buys freshness (viral videos, new trends) and costs drift toward clickbait.
- Offline retrain: weekly, a full window after waiting about 24h for labels, with click, watch>30s and engagement. It buys quality and costs missing everything between runs.
- The online run fixes staleness and the offline run fixes incompleteness, and neither fixes the other's problem.
- Online alone drifts toward clickbait, and running it more often makes this worse, because the cause is click-only labels, not staleness.
- Offline alone cannot see a video that went viral on Tuesday.
- Watch time is the alarm between runs: clicks rising while watch time per click falls is the drift signature.
- "Online training" here means a frequent batch retrain. No request waits on it, and the model is not updated per event.
  - This differs from online evaluation and online feature computation, which do sit in the live request path.
### 8.5.3 What a retrieval retrain actually involves
> What does one retrieval retrain involve, and what sets its cycle time?
- WEAK "Retrieval model: every 6-12 hours" hides four operations at four costs: retrain weights, recompute all item embeddings, rebuild the ANN index, refresh a user representation.
- They are coupled, because new weights move every item embedding into a new space and force an index rebuild.
- Re-embedding the catalog and rebuilding the index (about 1 hour) ship with every retrain, so one cycle takes about 3 hours (collect, train, rebuild, deploy); the 6-12 hour cadence is a choice above that minimum.
- New items are the exception and are added incrementally with the current tower.
- Recompute vs retrain (inputs changed -> recompute; what inputs predict changed -> retrain) is owned by section 4. See section 4 (recompute vs retrain).
- Ranking and task weights retrain with the ranker. See section 5.
## 8.6 Monitoring and alerting [core 6.3, 6.6]
> How do you know in minutes that production is broken, without drowning in false alarms?
### 8.6.1 Dashboards and thresholds
> Which metrics are watched, and where are the alert lines?
- The critical dashboard refreshes every 5 minutes.
- CTR baseline 8.5%, alert below 8.0% (down 5.9%).
- Watch time baseline 195s, alert below 190s (down 2.6%).
- Engagement baseline 3.2%, alert below 3.0% (down 6.3%).
- DAU baseline 10M, alert below 9.95M (down 0.5%).
- P99 latency baseline 280ms, alert above 300ms (the budget).
- Error rate baseline 0.01%, alert above 0.05%.
- Model staleness baseline < 24h, alert above 48h.
- Cache hit rate baseline 92%, alert below 85%.
- 6.3's latency dashboard also watches GPU memory (> 80%) and request queue depth (> 100).
### 8.6.2 Alert severity and alert fatigue
> Which alerts wake someone up, and what does too many alerts cost?
- CRITICAL pages on-call at once: error rate > 0.1%, P99 latency > 500ms, CTR down > 10%, DAU down > 2%.
- WARNING alerts without paging: error rate 0.05-0.1%, P99 latency 300-500ms, CTR down 5-10%.
- INFO is logged for review: normal variance < 5%.
- WEAK 8 metrics x 288 refreshes a day = 2,304 checks, so a 0.1% false-alarm rate per check gives more than 2 false pages a day.
  - This is the multiple-comparisons problem from section 7 at much larger scale, and the real cost is that people stop reading alerts.
- WEAK Alerting on "numbers got worse" misses the serious failures in this system, because each one makes the dashboard look better. See 9.5.2.
- Drift detection is owned by 9.4.
### 8.6.3 Triage when latency spikes
> What do you check first when latency jumps?
- First, the model version: was a new model deployed?
- Then traffic: did DAU spike? Latency tracks load near saturation (8.1.2).
- Then infrastructure: is a GPU down?
- Then data freshness: is the retrieval index stale?
## 8.7 Disaster recovery [core 6.6]
> When a component fails, what does the user see instead of an error?
### 8.7.1 Fallback scenarios
> What is the fallback and recovery for each major failure?
- Model serving crashes: serve precomputed results from cache, such as yesterday's top-10 per user, which is stale but better than an error page.
  - Recovery: restart the model service (5 min), warm caches (10 min), resume.
- FAISS index corrupted: switch to content-based retrieval, which drops recall from 65% to 45% but works and is fast.
  - Recovery: rebuild the index (~1 hour), test on canary (10 min), roll out gradually (30 min).
- FIXED(R02 #13) Content-based retrieval still needs a query: a seed item, or signup context for a zero-interaction user. It does not run on "nothing from the user".
- Feature service down: use cached features from 1 hour ago, so recommendations are slightly less personalized.
  - Recovery: restart the feature service, repopulate the cache, resume.
### 8.7.2 Principles for fallbacks
> What makes a fallback actually work when it is needed?
- WEAK An untested degraded path does not work when needed, so fallbacks must be exercised before the incident.
- WEAK Choosing the degraded response is a product decision made before the incident, the same rule as 8.2.4.
- NOT IN CORE (weakness/06 audit note only; teach it only after core gains it): WEAK The fallback ladder is the retrieval source table read as a reliability ordering: the sources needing the least evidence survive the most failures. See section 4 (retrieval sources).
## 8.8 Cost [core 6.6]
> What does the system cost to run, and where should optimisation effort go?
### 8.8.1 The bill for 10M DAU, and where it goes
> Which component dominates cost, and which numbers should be tracked?
- Ranking servers: 50 A100 GPU instances, $250k a month.
- Retrieval servers: 30 16-core CPU instances, $30k a month.
- Redis cache: 10 memory-optimized instances, $20k a month.
- Model storage: 2 high-capacity instances, $10k a month.
- Database: 5 replicated instances, $50k a month.
- Total $360k a month, which is $0.036 per user per month and $0.0006 per request (600M requests a month).
- Ranking servers are about 70% of the bill, because ranking is the only stage running a deep model over many candidates per request.
- So cost optimisation is almost entirely a ranking question.
- Better caching, quantization and batching all act on the same ranking line: fewer model calls, a smaller GPU class per call, more requests per GPU-second.
- Do not multiply their savings, because they overlap in mechanism and act on the same $250k line.
  - Earlier figures of 25%, 40% and 15% composed to a 62% saving ($360k -> about $138k) against a stated $300k target that needed only 17%, so they were removed.
- No savings percentages are given, because none were measured. Any figure must come from a measurement on the real hardware and workload.
- Track cost per user and cost per request, because absolute spend rises with traffic and says nothing about efficiency.

# 9 Design choices and lessons
> Looking back at the whole built system: why was each option chosen, how do the stages depend on each other, and what failed silently?
## 9.1 The rule behind every design choice [core 7.1]
> Is there one principle that explains the architecture and every choice inside it?
### 9.1.1 The architecture follows from item counts
> Why is the system shaped as three stages with these models?
- The architecture is arithmetic, not a choice: 3,000,000,000 items and about 300 milliseconds.
- Retrieval over 3B items permits a dot product and nothing else, because it is the only operation an index can search.
- So the two-tower shape is forced: the two towers must be computable separately.
- FIXED(R02 #7) The dot product is still a cross (a rank-64 bilinear one); the real limit is that the interaction must factorize into separately computable sides, which is what makes the item vector precomputable. See section 5.
- Ranking over 100 items permits any model that fits the latency budget.
- Re-ranking over 50 items permits anything.
- Complexity is inverted: retrieval has the simplest model and the most complicated infrastructure (index, sharding, rebuilds), and ranking the reverse.
- The item count at each stage causes the inversion.
### 9.1.2 Choose the option whose prerequisites exist
> What did every design choice in this system have in common?
- Every choice went to the option that needs less information that does not exist.
- Two-tower over matrix factorization, because MF needs interaction history a new item lacks.
- DCNv2 over Wide and Deep, because Wide and Deep needs feature crosses a human must specify in advance.
- MMR over learned re-ranking, because learned re-ranking needs diversity labels, and nobody can define one.
- Fixed loss weights over dynamic, because loss-weighting needs loss values, and at step 0 there are none.
- Log scaling over min-max, because min-max needs bounds you may not know.
- The winner is neither the most powerful nor the most principled option, but the one whose prerequisites actually exist.
- For a new choice, ask "what does each option require, and do I have it?". This is the same question as the retrieval-source table. See section 4.
- WEAK The 7.1 checkpoint was skipped by the user, so understanding of this pattern is untested.
## 9.2 Design choice comparisons [core 7.1, 7.2]
> For each stage, which option was chosen over which, and why?
### 9.2.1 Retrieval: two-tower vs matrix factorization
> Why a two-tower network rather than SVD or ALS?
- Two-tower accepts side features on both towers (content, context, time, location), so a brand-new item can be embedded from metadata alone.
- Two-tower trains on GPUs, and the item tower can embed new items incrementally.
- Its costs: more involved training (contrastive loss, temperature tuning), and the embedding space is the whole model, so a bad space cannot be repaired downstream.
- Its embeddings are dense learned vectors with no per-dimension meaning, so they are not interpretable.
- Matrix factorization is simple, well understood, and a strong baseline on dense interaction data.
- MF uses only the interaction matrix, so a new item with no interactions has no representation at all. This is the decisive objection.
- MF also needs refactorizing to add new items or users.
- "MF cannot be parallelized" is false, because ALS parallelizes well and GPU implementations exist. The objection is what MF can represent, not training speed.
- Decision: two-tower, because side features make cold start tractable.
### 9.2.2 Ranking: DCNv2 vs Wide and Deep vs learning-to-rank
> Why DCNv2 as the ranker?
- DCNv2's cross network costs O(d^2) at full rank, reduced to O(d*r) with a rank-32 factorization. See section 5.
- DCNv2 captures high-order interactions (6+ layers) and was published with results on production-scale data (Wang et al., DCN V2, 2021).
- DCNv2's costs: it is harder to implement correctly and needs hyperparameter tuning.
- Wide and Deep is simpler: the wide side memorizes and the deep side generalizes.
- Wide and Deep's wide side needs manual feature engineering, which is error-prone, so it cannot learn crosses automatically.
- Learning-to-rank optimizes the ranking metric (nDCG) directly, but listwise loss is complex and harder to interpret.
- LTR assumes a single ranking metric, while the business has multiple signals (CTR, watch, engagement), so it was rejected.
- Decision: DCNv2, because feature interactions matter in ranking and efficiency matters inside the 100ms budget.
### 9.2.3 Multi-task weighting: training weights vs serving weights
> How are the three heads weighted, and why are there two separate sets of weights?
- Two different CTR rates appear: 8.5% is the product's real click-through rate, and 50% is the training-set positive rate after one-negative-per-positive downsampling.
- A model trained at 50% positives outputs probabilities calibrated to 50%, not 8.5%, so the CTR head is miscalibrated by construction.
  - The blend uses these probabilities as numbers, so recalibrate on held-out data at the true prevalence before blending. See section 7 (calibration).
- Equal weights fail: at 50% training-set CTR positives against 2% engagement positives, the push toward CTR's positives is about 25x stronger (the total gradient is not 25x larger), so the model ignores engagement.
- Inverse-frequency weights fix the imbalance: 1/0.50 = 2.0 for CTR, 1/0.02 = 50.0 for engagement.
  - Their limit: fixed weights do not adapt as training progresses, and may over-compensate early and under-compensate late.
- Dynamic loss-weighting (weight = current loss) adapts, but can oscillate, and is unavailable at step 0 because there are no losses yet.
- Decision: fixed inverse-frequency loss weights 2.0 / 3.3 / 50.0, retuned down if the engagement loss oscillates, with loss-weighting held in reserve for when per-task losses diverge.
- Training weights decide what the model learns: L_total = 2.0*L_ctr + 3.3*L_watch + 50.0*L_eng, set by class balance.
- Serving weights decide how outputs combine: score = 0.5*p_ctr + 0.3*p_watch + 0.2*(1 - p_eng_none), set by business priority. See section 5.
- A blend weight is a config change you can A/B test the same day; a loss weight needs a retrain per arm.
- Earlier core versions reused 0.5 / 0.3 / 0.2 as loss weights, which gave the rarest head the smallest weight. This was corrected on 2026-09-16.
- FIXED(R02 #20) Inverse-frequency task weights and pos_weight both address the rare-positive problem, so using both corrects it twice.
  - Use one, never both. The running example uses inverse-frequency task weights with no pos_weight; the alternative is pos_weight inside each head with priority-only task weights. See 5.2.3.
### 9.2.4 Re-ranking: MMR vs learned re-ranking
> Why a fixed rule rather than a model for diversity?
- MMR is fast (greedy, the 10ms budget is easy), interpretable (alpha is explicit), needs no training, and alpha can be changed per experiment.
- MMR's limits: greedy may not be globally optimal, and it does not learn a user's diversity preference.
- Learned re-ranking could learn diversity preference, but needs diversity labels that are hard to define.
- It also adds inference latency at re-rank time, for little benefit over a top-10 list.
- Business rules (ads, promotions) dominate the diversity objective, so MMR plus business rules is simpler and faster.
- When an objective has no ground truth, an explicit rule with a tunable parameter beats a model, because the model has nothing to learn from.
- No comparison of learned re-ranking against MMR was run; the argument is about available labels, not a benchmark.
### 9.2.5 Feature scaling: log vs min-max
> How should numeric features be scaled?
- Log scaling suits power-law features such as views and engagement counts.
  - log10(x+1) maps [10, 100, 1000, 1M] to [1.0, 2.0, 3.0, 6.0].
  - It handles outliers and unknown distributions, but a 10x raw gap collapses to a 1-unit gap.
- Min-max suits bounded features such as age (0-100) or completion rate (0-1).
  - With min=18, max=100, ages [18, 35, 50, 100] map to [0, 0.21, 0.39, 1.0].
  - It is interpretable and keeps magnitude differences, but needs known bounds and breaks when new values exceed them.
- Decision: log for unknown distributions, min-max for known bounds. See section 3.
### 9.2.6 Scaling by platform size
> Which choices change as traffic grows?
- At 1M DAU, a single model server is enough, caching is not critical, and manual retraining is fine.
- At 10M DAU, you need multiple model servers with load balancing, caching becomes critical, retraining is automated, and A/B testing infrastructure is required.
  - No caching savings percentage is given, because the earlier figures did not survive checking (8.8.1).
- At 100M DAU, retrieval and ranking are distributed, caching is multi-level (memory, Redis, DB), features are served in real time, and the experiment framework is sophisticated.
- As scale grows, earlier problems grow too: the offline-online gap widens, class imbalance needs more care, cold start gets worse, and diversity and business constraints get more complex.
- FIXED(R02 #8) When retrieval returns thousands rather than 100, a pre-ranking stage (a light cross model down to a few hundred) is the usual addition. See section 4.
## 9.3 How the stages work together [core 7.2]
> How does information pass between stages, and how does one stage limit the others?
### 9.3.1 Information flow through the pipeline
> What does each stage hand to the next?
- Retrieval scores 3B videos with the two-tower model and returns the top-100 with relevance scores.
- Ranking scores those 100 with DCNv2 (user, item, context) and forwards the top ~50 with CTR, watch and engagement predictions.
- Re-ranking runs MMR with diversity and business rules and selects the served 10 from the ~50.
- Re-ranking does not reorder a fixed 10, because the system's three diversity metrics are permutation-invariant, so reordering cannot change any of them. See section 6.
- Serving returns the top 10 plus metadata, and the client renders them.
- Clicks, watches and engagement are logged and fed into the next retrieval and ranking retrains.
### 9.3.2 Retrieval sets the ceiling
> Why does retrieval quality bound the whole system?
- Ranking cannot recover an item retrieval missed, because it is not among the candidates.
- At 60% retrieval recall, the best the system can reach is 60% recall.
- At 75% retrieval recall, ranking optimizes precision within those, and final recall is 65-72% depending on ranking quality.
- So invest in retrieval recall first and ranking precision second.
- This is also why latency savings taken at retrieval are the most expensive kind (8.2.2).
### 9.3.3 Coupling through data: feedback loop and shared representations
> How are the stages coupled outside the request path?
- Each model is trained on data its predecessor produced, so it learns to agree with its predecessor.
- Over many retraining cycles the system narrows toward what it already does, and exposure diversity falls with nobody changing anything.
- This is the missing-label problem from offline evaluation acting on training, and exploration traffic is the countermeasure. See section 1 (feedback loop) and section 7.
- Retraining the retrieval model puts every item embedding in a new vector space, so the ANN index must be rebuilt to match.
- Stages that share a representation must be updated together, or two components disagree about what a vector means.
### 9.3.4 Cross-stage consistency and retraining schedules
> How do you keep models matched to users whose behaviour moves?
- A model trained on Aug 1-25 features and deployed to September users is optimized for old behaviour.
- The fix is a retraining schedule per stage matched to how fast its inputs change.
  - Retrieval every 6-12 hours, ranking weekly, re-ranking quarterly. See 8.5.1.
## 9.4 Drift: kinds and detection [core 7.2]
> Why does a model get worse with no error, and how do you tell the causes apart?
### 9.4.1 Kinds of drift
> What can move between training data and serving data?
- Drift means the served data moves away from the training data, so accuracy falls with no error.
- "Nobody changed anything" is the typical report, because the code stayed the same while the data moved.
- The damage shows slowly as online metrics fall over weeks, and is often blamed on seasonality.
- Input drift: feature distributions, traffic or content mix change. Response: retrain on recent data.
- Concept drift: what the same inputs predict changes, for example August users wanted action and September users with the same features want education. Response: retrain more often. See section 3.
- Base-rate drift: the positive rate changes, for example click rate 8.5% -> 6%. Probabilities become miscalibrated and PR-AUC moves with the model unchanged. Response: recalibrate.
- Prediction drift: the score distribution changes. It is a symptom of one of the causes above, or of a bug.
- Look-alike 1, training-serving skew: the same feature is computed differently at serving. Response: fix the pipeline, do not retrain. See section 5.
- Look-alike 2, feedback loop: the model shapes its own training data. Response: exploration traffic (9.3.3).
### 9.4.2 Detecting and telling the kinds apart
> Which checks find drift, and how do you read them together?
- Fast checks need no labels: feature histograms against the training window (a distance score such as PSI), score histograms, and user-segment and device shares.
- Slow checks need labels and wait for label delay: AUC and log loss on recent days, and actual rate against mean predicted rate.
- Feature histograms can never find concept drift, because in concept drift the inputs look the same.
- Inputs shifted and accuracy down: input drift.
- Inputs stable and accuracy down: concept drift.
- Scores shifted with inputs stable: a bug or training-serving skew.
- Inputs and accuracy stable but calibration off: base-rate drift.
- Catalog coverage and exposure diversity shrinking across retrains: feedback loop.
- Every kind of drift produces the same falling online number, so they separate only when features, scores and base rates are checked one at a time.
- WEAK Telling causes apart (the discrimination step) has never been answered correctly at a checkpoint; the rule is to measure the inputs, not the output.
## 9.5 Monitoring the full pipeline [core 7.2]
> Which metrics together show whether the whole system is healthy?
### 9.5.1 Three views of system health
> Why is no single metric enough?
- Retrieval view: Recall@100, cold-start recall, and diversity of candidates.
- Ranking view: nDCG@10, AUC and log loss per head, and fairness across creators and categories.
- System view: end-to-end CTR, watch and engagement, DAU, retention and churn, latency, and cost per request.
- If the primary metric is down while pipeline metrics are up, the problem is outside the models (UI, app crash, network).
- Full metric definitions are in section 7.
### 9.5.2 Silent failures: damage that improves the dashboard
> Why do the worst failures in this system not trigger alerts?
- Every serious failure in this project makes the dashboard look better or leaves it unchanged.
  - Retrieval quality cut for latency: latency improves (8.2.2).
  - Final feed cached: latency and cost improve (8.3.5).
  - Uncalibrated blend: every ranking metric is unchanged.
  - Downsampled negatives: PR-AUC improves.
  - Interference between A/B arms: the effect looks small, not broken.
- So a monitoring strategy built on "alert when numbers get worse" catches none of them.
- The defence is to place the metric that would show the damage next to the one that improves.
  - Recall next to latency, coverage next to nDCG, calibration next to AUC, per-segment next to aggregate.
## 9.6 Lessons [core 7.2]
> What did building this system teach that transfers to other systems?
### 9.6.1 Four lessons
> Which lessons came out of the project?
- Lesson 1: offline metrics do not guarantee online success, so always A/B test.
  - Illustrative case, not a measurement: Model A nDCG 0.75 offline and -2% CTR online, Model B nDCG 0.68 offline and +3% CTR online.
  - Mechanism: offline labels come from what the old model showed, so a model that copies the old ordering scores high and a model that shows new items is scored against missing labels. See section 7.
- Lesson 2: class imbalance matters more than model complexity, so check task weighting before changing the architecture.
  - Adding capacity does not fix equal weights, because the model optimizes what it was asked to optimize.
- Lesson 3: cold start needs hybrid strategies, because a single model cannot handle it.
  - Two-tower alone gives 15% recall on new users; two-tower plus content plus popularity gives 45%.
- Lesson 4: diversity is a business decision, not a model decision, because "how diverse should this feed be" has no ground truth to train on.
### 9.6.2 Continuous improvement cycle
> How do you pick and test the next improvement?
- Weeks 1-2, find the bottleneck: retrieval recall 65%, ranking nDCG 0.70, end-to-end CTR 8.5%.
  - Retrieval is weak on cold start (recall 45% against 75% for warm users, blended); ranking has only 5% margin to ideal; CTR is within target.
- Weeks 3-4, hypothesize and test: A/B test alpha_content = 0.30 against a 0.25 baseline to boost cold-start recall.
- Weeks 5-6, read the result per segment, not in aggregate.
  - Cold users are about 10% of traffic, so a 5-point gain in their recall moves aggregate recall by about 0.5 points, inside week-to-week variation.
  - No end-to-end CTR figure is given for this test, because none was measured.
- Weeks 7-8, next bottleneck: ranking nDCG stalled at 0.70, so test adding an attention layer to the ranker.
- The cycle repeats with incremental improvements.

# 10 Advanced topics
> Which two designs go beyond the shipped system, richer user history and scaling the ranker? And which content encoder does the shipped system use for cold start?
## 10.1 Sequence features with a transformer [core 8.1]
> DRAFT (not reviewed): how could a user's watch sequence become one fixed-size input that keeps order and interactions?
### 10.1.1 The problem, and what ships today
> DRAFT: why encode sequences at all, and what runs in production now?
- Users have different history lengths (some 3, some 500+), but the ranking model needs fixed-size inputs.
- Mean-pooling loses temporal order and interaction patterns. Flattening keeps the order (one slot per video), but its size grows with the history, so it needs a fixed window and padding.
- What ships today is mean-pooling, in both places sequences are used.
  - Retrieval user tower: the last ~5 videos. See section 4.
  - Ranking feature hydration: the last ~10 videos.
- Mean-pooling is about 10x simpler than attention pooling and lands within 1-2% of it, so it wins under a 200-300ms budget. No metric is named, and no number compares it with the transformer.
- The transformer design is a locked future design and the upgrade path, to be justified with an A/B test.
### 10.1.2 Pooling, attention pooling and transformer compared
> What does each encoder capture, and when is the transformer worth it?
- Mean or max pooling: output = mean(e1, ..., e10). Simple and fast, but loses order and treats all videos equally.
- Attention pooling: output = w1*e1 + ... + w10*e10 with learned weights. Learns which videos matter, but not video-to-video interactions.
- Transformer encoder: each video attends to all others, so patterns such as "after comedy, the user watched romance" can be learned.
- The transformer is worth its cost when interaction patterns matter, recency matters, and there is enough data (10M+ examples).
- In this system the conditions make the transformer a candidate, not the shipped choice: mean-pooling lands within 1-2% of attention pooling and is what ships.
### 10.1.3 The locked transformer design
> What is the architecture, and what are its shapes?
- Each recent video is embedded with the 64-dim item tower, giving [batch, seq_len, 64].
- Hyperparameters: 3 layers, 4 heads (64 / 4 = 16 dims per head), hidden dim 64 to match the item tower, max sequence length 50.
- Positional encoding is a learned embedding per position, shape [50, 64], so the input shows which video is oldest and newest.
- Each layer has two residual sub-blocks with post-norm: x = norm1(x + self_attention(x, mask)), then x = norm2(x + feedforward(x)).
- Histories are right-padded to 50, and a mask (1 = real, 0 = padding) is applied in self-attention before the softmax, so padding creates no false patterns.
- The output is the hidden state at the last real position, gathered as x[arange(B), lengths - 1].
  - Index -1 is wrong, because under right-padding it is a PAD slot, not the newest video.
### 10.1.4 Training: pretrain, then freeze
> How is the encoder trained, and why is it frozen?
- Pretraining task: predict the next video embedding from the previous 9, using sequences from production logs.
- Loop: for positions i = 10 to 20 of a sampled 20-video sequence, input e1..e(i-1) and target e_i.
- Convergence: about 100K iterations, about 1-2 hours on a GPU, with MSE dropping from about 0.5 to about 0.1.
- Loss options: MSE is simple; a contrastive loss with in-batch negatives and temperature is more robust but needs negatives. The choice is deferred.
- Then the transformer is frozen and only the ranker's weights update.
- Pretrain-and-freeze was chosen for fast ranker training, stable gradients, reuse and easier debugging.
  - Its cost: it is limited to the pretraining signal and cannot adapt to the ranking task.
- End-to-end training would be ranking-optimized, but is slower, needs more data and risks gradient instability from the multi-task losses.
### 10.1.5 The frozen encoder and the retrained item tower
> What breaks when the encoder is frozen but its inputs keep changing?
- The encoder's inputs come from the item tower, which retrains every 6-12 hours and moves every item embedding to a new space.
- A frozen encoder reading embeddings from a newer tower reads a space it was never trained on, so the watch-history embedding gets worse with no alert.
- Option A, snapshot: keep the item-embedding table the encoder was pretrained on as its own input table, refreshed only when the encoder is re-pretrained.
  - Items newer than the snapshot need a fallback input, for example the mean snapshot embedding.
- Option B, couple: re-pretrain the encoder on every item-tower release (about 1-2 hours) and ship the two together.
- This is the shared-representation rule from 9.3.3.
### 10.1.6 Integration and serving cost
> How does the encoding enter the ranker, and does it fit the budget?
- Illustrative ranker input: watch history 64 + user 64 + candidate 64 + other context 256 = 448 dims, into an MLP [448] -> [512] -> [256] -> [128] -> 3 heads.
  - This MLP is illustrative only; the shipped ranker is the 428-dim DCNv2. See section 5.
- Serving path: fetch recent videos from Redis (~10ms), get embeddings (~5ms), run the frozen encoder (~5ms), concatenate (~1ms), run the ranker MLP (~10ms).
- The total is about 31ms, which core judges to fit the latency budget.
## 10.2 Text and image encoders for cold start [core 8.2]
> How does a new video with no interactions get a useful embedding from its title and thumbnail?
### 10.2.1 Why content encoders matter here
> What problem do these encoders solve?
- A brand-new video has no interactions, so the item tower has nothing behavioural to embed. See section 4 (cold start).
- The only day-one signal is content: the title text and the thumbnail image.
- Encoders turn that content into vectors, so the encoder choice sets cold-start recall.
- WEAK The choice between CLIP, BERT and ResNet is a tracked weak point.
### 10.2.2 BERT, ResNet-50 and CLIP compared
> What does each encoder learn, and what can it not do?
- BERT: pretrained on BooksCorpus + Wikipedia with masked language modeling, 768-dim (base), usually fine-tuned for the domain.
  - It understands syntax, negation and word sense, and fine-tuned it is strongest on domain vocabulary.
  - Its space has no relationship to images, so "a red sports car" and a photo of one land in unrelated coordinate systems.
- ResNet-50: pretrained on ImageNet (1.2M images, 1000 classes, supervised), 2048-dim from the penultimate pooling layer.
  - It has strong texture, shape and object features and is fast.
  - Its features are object-centric, so two thumbnails a viewer reads as the same genre or mood can sit far apart.
- CLIP: pretrained on ~400M web image-text pairs with a contrastive objective, 512-dim per tower (ViT-B/32), with both towers in one shared space.
  - CLIP uses the same contrastive setup as the retrieval two-tower model (in-batch negatives, temperature softmax), with text and image as the two towers. See section 2 (InfoNCE).
  - Fine-tuning is usually unnecessary, because zero-shot transfer is strong.
  - Its supervision is noisy web captions, so it is weaker on specialized domain text.
### 10.2.3 Why CLIP for cold start
> What is the mechanism that makes CLIP better for new items?
- With BERT + ResNet, the 768-dim and 2048-dim outputs are concatenated to 2816-dim, and the model must learn how the two spaces relate.
- That relation is learned inside the click-trained tower, from other videos' clicks. A new video gets it through the shared weights, but it is only as good as those clicks.
- With CLIP, title and thumbnail arrive in one space aligned during pretraining, so they can be averaged or compared with zero interactions.
- CLIP's advantage is concentrated on cold start and cross-modal similarity.
- For warm items with rich history, the learned two-tower embedding dominates and encoder choice matters much less.
### 10.2.4 When to use each encoder
> How do you choose for a different product?
- Choose CLIP when items are multimodal, cold start matters, you want semantic similarity, and you lack labeled domain data.
- Choose fine-tuned BERT when text dominates, vocabulary is specialized (medical, legal, technical), and you have labeled in-domain data.
- Choose ResNet when the signal is purely visual and you need object detail, such as thumbnail-quality scoring or duplicate detection.
- Combine CLIP as the base with a fine-tuned BERT branch only for a sub-domain where CLIP has been measured to underperform.
### 10.2.5 Integration: projection and offline precompute
> How do encoder outputs enter the item tower without slowing serving?
- Each encoder output is projected by a learned linear layer to 64 dims, L2-normalized, concatenated with other item features, and fed to the item tower MLP.
- The projection is trained jointly with the tower, while the encoder stays frozen.
- The encoder must run offline at upload, because at ~10-50ms per item, running it at serving over 3B items is impossible.
- Store the 512-dim encoder output, not the projected 64-dim vector.
  - The projection is part of the item tower and changes every 6-12 hour retrain, so a stored 64-dim vector goes stale.
  - The frozen encoder's output never changes, so each retrain re-runs only the cheap projection and tower.
- The serving path never calls the encoder; it reads the item embedding from the last retrain.
### 10.2.6 Costs and what to measure
> What does the encoder choice cost, and how do you prove it worked?
- Encoder outputs: 3B x 512 x 4 bytes = ~6.1 TB (~3.1 TB at float16), the largest item, paid to avoid re-encoding on every retrain.
- Item embeddings: 3B x 64 x 4 bytes = 768 GB. ANN index (IVF_PQ): ~36 GB.
- Switching encoders is a migration: re-encode all 3B items and rebuild the index, so budget days, not hours.
- New items are encoded on ingest, and the existing catalog needs a one-time batch backfill.
- Do not fine-tune CLIP on the smaller interaction data, because it risks destroying the cross-modal alignment and forces a full catalog re-encode on every retrain.
- Measure cold-start recall@100 segmented by item age (0-24h, 1-7d, 7d+), because aggregate recall is dominated by warm items, so a cold-start gain changes it very little.
- Also measure time-to-first-impression for new uploads, catalog coverage, and encoder latency at ingest plus backfill cost.
- The decision changes only with measured evidence that the loss is concentrated on domain text, which would justify a fine-tuned text branch.
## 10.3 Wukong: a scaling law for ranking [core 8.3]
> DRAFT (not reviewed): can a ranking model keep improving predictably as compute grows, and what architecture allows it?
### 10.3.1 Scaling laws
> DRAFT: what is a scaling law, and why measure it in compute?
- A scaling law is a predictable rule linking resources (compute, parameters, data) to quality.
- The usual form: each fixed multiple of resources cuts the error by about the same proportion, so error against log(resources) lies close to a straight line.
  - Example: a scaling model goes 10.0% -> 9.0% -> 8.1% -> 7.3% error at 1x, 4x, 16x, 64x compute; a non-scaling one flattens at 8.9%.
- It lets you fit the line on cheap small models and estimate a large one before paying for it.
- A straight line justifies more compute; a flat line says spend elsewhere.
- The better architecture at scale is the one whose line stays straight longest.
- The result is empirical, not proven; Kaplan et al. (2020) established it for language models.
- Compute is measured in GFLOP/example: billions of floating-point operations to process one training example. FLOP is a count; FLOPS is a rate.
  - A 64-dim dot product is about 128 FLOP; one full-rank DCNv2 cross layer is about 180,000 FLOP (the shipped rank-32 layer, about 38,400).
- Compute is used instead of parameters, because recommendation parameters are dominated by embedding tables, and lookups use almost no compute.
  - Wukong's tables are fixed at 627B parameters in every run, while compute changes about 200x.
### 10.3.2 Sparse vs dense scaling
> DRAFT: why is growing the embedding tables not enough?
- Sparse scaling grows embedding tables (more rows, larger dims) at almost unchanged compute, and buys fewer hash collisions.
  - Collision example: 1B IDs hashed into 100M rows puts about 10 IDs per row, and they share one embedding.
- Dense scaling grows interaction layers and MLPs, so compute grows, and buys more ways to combine features.
- Industry scaled sparse, because lookups are cheap and dense scaling of existing architectures stopped paying off.
- A bigger table stores each feature better but does not combine features.
- Foundation models take many input sources, so the feature count grows: Criteo has 39 features (741 pairs) and the internal dataset 720 (258,840 pairs, about 350x more).
- So combination capacity becomes the binding constraint, which needs dense scaling.
### 10.3.3 Why existing interaction architectures stop scaling
> DRAFT: what goes wrong when DLRM or DCNv2 is made bigger?
- DLRM computes order-2 interactions once (an FM of pairwise dot products), so every interaction of 3+ features must come from the top MLP.
- A ReLU MLP is piecewise flat and a product is curved, so it only approximates products.
  - Approximating a x a on [0, 1]: max error 0.25 with 1 piece, 0.016 with 4, 0.0025 with 10.
- The MLP learns pieces per combination, and most combinations are rare, while an FM shares each feature's embedding across all its pairs.
- Evidence that MLPs learn products poorly: Beutel et al. 2018 (Latent Cross) and Rendle et al. 2020.
- Measured (Table 5, relative LogLoss vs basic DLRM, negative is better):
  - DLRM with a wider top MLP: -0.37 at 31 GFLOP, -0.36 at 71, so flat.
  - DCNv2 with a wider MLP: -0.43, then loss explodes. DCNv2 with a larger cross network: no gain.
  - AutoInt+ explodes at the largest size; MaskNet runs out of memory.
  - Wukong: -0.35 at 0.53 GFLOP to -0.76 at 108 GFLOP, about 0.1% per 4x.
### 10.3.4 Architecture: the interaction layer
> DRAFT: how is one Wukong layer built?
- Input X_0 is n x d (one row per feature embedding), not a flattened vector, so interactions are embedding-wise: one score per pair of features.
  - At n = 100, d = 160, element-wise crossing (as in DCN) costs about 256M multiplies per layer; all-pairs row dot products cost about 1.6M.
  - The cost of this choice: no direct crosses between individual numbers.
- Multi-hot categorical features look up one row per hot slot and pool them, usually by sum, the same operation as mean-pooled watch history.
- Layer: X_{i+1} = LN(concat(FMB_i(X_i), LCB_i(X_i)) + X_i).
- The Factorization Machine Block computes pair dot products, flattens, applies LN and an MLP, and reshapes to nF x d new embeddings.
  - The FM creates the interactions; the MLP only turns pair scores into new embeddings; the reshape lets the next FM dot them, which makes stacking possible.
- The Linear Compression Block is one linear layer with no activation: LCB(X) = W_L X, giving nL x d.
  - It keeps lower orders alive, compresses the embedding count (cutting the next FM's quadratic cost), and supplies low-order inputs for in-between orders.
- Layer output is (nF + nL) x d; the embedding length d never changes, only the count.
- Example: n = 100, d = 160, nF = nL = 32 gives a 64 x 160 output; every later layer is 64 x 160 in and out.
### 10.3.5 Optimized FM and the attentive projection
> DRAFT: how is the n x n pair table kept affordable?
- The full pair table grows with n squared, so it is projected to n x k: FM_opt(X) = X (X^T Y) with Y of shape n x k.
- X^T Y gives k summary embeddings, each a weighted mix of all n rows, and every feature is dotted with every summary.
- Each output number holds several pair interactions: with s = 0.5u + 0.5v, t.s = 0.5(t.u) + 0.5(t.v).
- Attentive Y is computed per example (compress to m x d, flatten, MLP, reshape to n x k), so the mix adapts to the input.
  - Example: n=100, d=160, m=32, k=24; the MLP reads 5,120 numbers instead of 16,000.
- The quality gain of attentive Y is claimed but not ablated; the optimized FM is the default in all experiments.
### 10.3.6 Why the order doubles
> DRAFT: how does stacking reach high-order interactions cheaply?
- Binary exponentiation computes x^64 in 6 squarings instead of 63 multiplications.
- In Wukong the FM is the squaring step, because it multiplies the layer's own outputs, so orders o1 and o2 give o1 + o2.
- The LCB and the residual carry lower orders forward, so layer i holds every order from 1 to 2^i.
- Order 8 needs 3 Wukong layers against 7 DCNv2 layers (+1 per layer); order 64 needs 6 against 63. DLRM never reaches it.
- Reachable is not exhaustive: each layer keeps only nF + nL embeddings, so the model learns which high-order combinations to keep.
- Ablation (Fig. 4, relative LogLoss, higher is worse): zero the FMB +0.8%, zero the LCB +0.03%, remove the residual +0.08%, remove both +1.84%.
  - So LCB and residual do one job and cover for each other, and the FMB is the only source of new interactions.
### 10.3.7 Why it works, and scaling up and down
> DRAFT: what are the paper's arguments, and why do small versions matter?
- The paper labels its three arguments "intuition", so they are argued, not proven.
- Argument 1: order doubling is cheaper than computing each order directly (HOFM, cost about 8 / 64 for order 8 / 64) or keeping outer products (160x the memory per pair at d = 160).
  - xDeepFM ran out of memory on the internal dataset even in minimal setups.
- Argument 2: the FM creates every interaction, so the MLP only transforms results, which is what MLPs do well.
- Argument 3: embedding-wise interaction is cheap: about 1.6M versus 256M multiplies per layer at n = 100, d = 160.
- Hyperparameters: layers l, nF, nL, k and the FMB MLP size; "3x2048" means 3 fully connected layers of width 2048.
  - A 2048 -> 2048 layer costs about 4.2M multiplies per example, so the largest FC width h enters cost as h^2.
- Doubling nF alone helps; doubling nF, nL and k together helps more (Fig. 5).
- Internal range: nF = nL = 8 at 0.53 GFLOP up to nF = nL = 192 at 108 GFLOP; the Criteo grid uses 8 or 16.
- Downscaling matters as much as upscaling, for four reasons.
  - Products differ in data size and a huge model overfits small data.
  - The served model must fit the latency budget (8.1).
  - A scaling law is fitted on small models, so small versions must behave well.
  - Large models are proposed to be served by distillation into small ones, which is simpler within one family.
- The paper reports best AUC on six public datasets at about 1-100 MFLOP and the scaling line on a 146B-example internal dataset up to 108 GFLOP.
