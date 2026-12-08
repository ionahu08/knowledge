# 4 Retrieval stage
> How do we cut 3B videos down to about 100 candidates in about 50ms, using the learning foundations of section 2 and the data of section 3?

## 4.1 Why retrieval exists and its budget [core 3.1]
> Why can we not score every video, and where does the retrieval time actually go?

### 4.1.1 The scale problem
> Why is exact search over the whole catalog impossible, so that an approximate search is needed?
- Exact search compares one user vector against all 3B video vectors, so it costs 3B x 64 = 192 billion multiply-adds per request.
- Exact search takes about 1-10 seconds on CPU, because it streams 768GB of vectors at about 100GB/s; on GPU HBM it is well under a second.
- Either way exact search is 20-200x over the 50ms retrieval budget, so exact search is impossible at this scale.
- Retrieval therefore uses approximate nearest neighbor (ANN) search with FAISS instead of exact search.
- FAISS partitions the 3B videos into 1M clusters (an inverted file, IVF) with flat k-means, then searches exactly only inside the nearest clusters.
- The result is about 40ms latency at the production setting, within the 50ms budget, at 50-70% ANN recall. Ranking drops wrongly included candidates but cannot recover missed ones.
- Retrieval returns the top-100 candidates to ranking.
- Retrieval's job is coverage and ranking's job is precision, so retrieval can afford to be approximate.

### 4.1.2 Where the latency goes
> Given ANN search, which part of the retrieval budget dominates?
- Vector search (FAISS) takes 30-40ms of the retrieval time.
- Item-CF lookup takes 5-10ms, content-based takes 5-10ms, and intra-retrieval RPC takes 5-10ms.
- The total is 45-70ms: the low end fits the 50ms budget, and the high end goes over it.
- 50ms is retrieval's budget: the most time the stage may take. The 70ms upper end is a tail to manage with caching and by tuning nprobe down, not headroom.
- Vector search is the bottleneck, because the cost is comparing one user vector against 3B item vectors, not model inference or feature fetching.
- So optimizing tower inference before fixing search optimizes the wrong 10% of the time.
- The overall funnel and the end-to-end budget: See 1.
- Serving latency for the whole system: See 8.

## 4.2 Training data for retrieval [core 3.2, 3.3, 3.7]
> What counts as a positive and a negative for the two-tower model, before we look at the model itself?

### 4.2.1 Positives, negatives and label timing
> What examples does the two-tower model learn from, and when do their labels arrive?
- A positive is an observed user-video interaction, such as a click, which the loss pulls close to the user.
- Negatives are by default the other rows' positives in the same batch (in-batch negatives), which the loss pushes away.
- In-batch negatives are free, because those items are already embedded in the batch.
- In-batch negatives teach broad preference ("does this user like this type of content"), which is the retrieval objective.
- "Not clicked" usually means "not shown", not "disliked", so an unclicked item is a noisy negative.
- Noisy or accidental clicks in the positives lower recall, so cleaning positives is one of the fixes for low recall.
- Labels arrive at different speeds: click in about 5 minutes, watch>30s in 5 to 30 minutes, engagement in an hour or more.
- So the online retrain (every 6-12 hours) trains on clicks only, and the offline retrain (weekly) waits about 24h for complete labels (click, watch>30s, engagement).
- Click-only training drifts toward clickbait, so the weekly run on complete labels is the only correction for that drift.
- Labeling strategy and feedback delay in full: See 3.

## 4.3 The two-tower model [core 3.2, 3.4]
> What model produces the user and item vectors that the index searches over?

### 4.3.1 Architecture
> How are the two towers built, and why does the dot product make an index possible?
- The two-tower neural network (TTNN) has a user tower that learns preferences and an item tower that learns content.
- The user tower reads user_id plus features: demographics, watch history and device.
- The item tower reads video_id plus content: text embedding, category and creator.
- Each tower is an embedding lookup followed by MLP layers that output a 64-dim vector.
- The score is the dot product of the two 64-dim vectors: score = u . v.
- The item vector does not depend on the user, so all 3B item vectors can be precomputed offline and indexed.
- The user vector is computed per request from live features, so it always reflects the newest history.
- Embeddings are compact (64 dims per user and item), which keeps the index small enough to serve.

### 4.3.2 Representing watch history in the user tower
> How does a variable-length watch history become one fixed-size input to the user tower?
- Watch history is a list, but the tower needs a fixed-size vector, so the list must be aggregated.
- Production standard: look up each watched video's ID embedding (64-dim) and mean-pool them into one 64-dim vector.
- Look up the embedding from the shared item embedding table, not the item tower's output, because feeding one tower's output into the other creates a circular dependency in joint training.
- The pooled vector is concatenated with the other user features (age, country, device) and fed to the tower.
- Mean-pooling is O(n), reuses existing embeddings, and adds no serving latency worth measuring.
- A sequence model (LSTM or Transformer) over the history captures order, such as "watched educational, then switched to comedy".
- The sequence model costs meaningfully more latency, for a gain that no number here measures (core 8.1).
- So production uses mean-pooling, and revisits only with evidence that order matters for the content.

### 4.3.3 TTNN is an architecture, not a paradigm
> Is the two-tower model collaborative filtering, content-based, or both?
- The training objective decides whether a two-tower model is collaborative filtering; the architecture is neutral.
- TTNN on user_id and video_id only, trained on interactions, is neural collaborative filtering, a neural generalization of matrix factorization.
- TTNN on IDs plus features (age, country, history; text embedding, category, creator), trained on interactions, is a hybrid of collaborative and content-based.
- The hybrid is what production deploys: the collaborative signal comes from the objective, and the content signal comes from the input features.
- TTNN trained on content similarity instead of interactions is content-based retrieval, not CF.
- The hybrid keeps partial cold-start ability, because its content features still work when the collaborative signal is absent.
- So calling the production TTNN "our CF model" understates what it does.

### 4.3.4 Feature crossing inside a two-tower model
> Given the dot-product constraint, which user-item feature interactions can a two-tower model still learn?
- FIXED(R02 #7) A dot product is a feature cross: each of its 64 terms multiplies a user quantity by an item quantity.
- FIXED(R02 #7) So TTNN crosses user and item at rank 64; it cannot represent interactions that do not factorize into separate user and item sides.
- FIXED(R02 #7) The test for any proposed cross: can the item vector still be computed without knowing the user? If yes, the index still works.
- FIXED(R02 #7) Crossing freely inside one tower is allowed, for example a DCN cross network, an FM layer or self-attention in the user tower.
- FIXED(R02 #7) Context features (time of day, device, feed position) go in the user tower only, because the user tower runs per request and the item tower is precomputed.
  - So time_of_day x category never gets an explicit cross.
- FIXED(R02 #7) Several vectors per user (K user vectors, K ANN queries, merged) add real expressiveness, because a max over K dot products is not a single dot product (MIND, ComiRec).
- FIXED(R02 #7) A user-side precomputed cross ("this user's click rate on cooking videos") works with the item supplying the matching indicator, but only for coarse attributes.
- FIXED(R02 #7) Distillation trains a full cross model as teacher and the two-tower model as student; the student stays a dot product.
- FIXED(R02 #7) A learned bilinear scorer u^T W v adds nothing, because W factors as A^T B and each tower's last linear layer absorbs A or B.
- FIXED(R02 #7) Any nonlinearity after the two sides meet, such as MLP(concat(u, v)), breaks precomputation, because every pair must then be computed jointly.
- FIXED(R02 #7) So two-tower limits where interactions happen, not whether they happen; this corrects the claim that TTNN "only captures similarity, not feature interactions" (See 5 for the ranking side).
- The same boundary appears in ranking: a decoupled sparse NN (DSNN) precomputes the parts that factorize onto one side and pays per candidate only for true user-object cross features; it is a ranking serving-cost design, not retrieval.

## 4.4 Training the two-tower model [core 3.2, 3.7]
> How is the two-tower model trained, and which negatives should it learn from?

### 4.4.1 InfoNCE objective and temperature
> What loss trains the towers, and why does temperature need tuning here?
- The two-tower model trains with the InfoNCE contrastive loss: L = -log(exp(u . v+ / T) / sum_j exp(u . v_j / T)).
- The loss pushes the positive video close to the user and the in-batch negatives far away.
- Temperature T = 0.07 controls how sharp the softmax is.
- The model learns an ordering principle (positive above negative), which generalizes to unseen items.
- Cross-entropy and InfoNCE are the same softmax mechanism; cross-entropy uses an implicit T = 1.
- Temperature is a tuning knob in InfoNCE and not in classification, because the number of classes in InfoNCE is the negative count + 1 and it changes with batch size and mining.
- When the negative distribution changes, the softmax sharpness changes, so temperature must be retuned.
- No direction is established: larger batches do not reliably want a lower T, and practitioners often raise T to avoid over-penalizing false negatives.
- InfoNCE, in-batch negatives, logQ correction and batch size in full: See 2.

### 4.4.2 Hard negatives: a small mixture, not all-in
> Beyond in-batch negatives, should retrieval also learn from hard negatives?
- WEAK Retrieval should mix a small fraction of mined hard negatives into mostly in-batch negatives; this mixture is the industry standard.
- Facebook's Embedding-based Retrieval paper (Huang et al. 2020) reports mined hard negatives blended with random negatives as one of its largest recall wins; DPR, ANCE and RocketQA report the same.
- A hard negative is an item close to what the user likes that the user did not click, for example a 10-minute pasta video against a 5-minute one.
- WEAK Training retrieval on hard negatives alone fails, because it gives retrieval a ranking objective: fine distinctions inside a category instead of broad relevance.
- The failure symptom is missing relevant items outside the familiar distribution, such as "a 7-minute salad video from a creator the user has never watched".
- Going all-in costs about 2x training time, because mining is expensive.
- Going all-in buys 5-10 points of recall on familiar categories (65% -> 70-75%), but loses broad recall, which is the reason retrieval exists.
- A small mined share keeps the in-batch negatives that teach broad preference, so it does not pay that cost.
- Hard negatives as the primary signal belong to the ranking stage, where separating similar good items is the objective.
- WEAK False negatives: the closest mined items are the most likely to be items the user would like but never saw, so take hard negatives from below the top of the mined list.
  - Pushing top-5 unclicked ANN results away lowers recall, because it teaches the model to reject good items.

### 4.4.3 Hard negative mechanics
> Given that a small mined share helps, how is it put into InfoNCE in practice?
- FIXED(R02 #14) Mined negatives enter only the InfoNCE denominator: exp(s+/T) + sum over (B-1) in-batch + sum over M mined; nothing else changes.
- FIXED(R02 #14) Per-row mining gives each anchor its own M items, so it encodes B users + B positives + B x M mined items.
- FIXED(R02 #14) Shared mining encodes M items once and every row uses all of them, so it encodes B users + B positives + M mined items.
- FIXED(R02 #14) At B = 256 and M = 100, per-row needs 26,112 encodings and shared needs 612, which is 43x, so use shared unless there is a reason not to.
- FIXED(R02 #14) Mine with the current model's ANN index: retrieve top-K per user, remove known positives, sample from the rest.
- FIXED(R02 #14) Mining cannot run every step, so rebuild a mining index every N steps; negatives from an old checkpoint stop being hard as the model improves (the point of ANCE).
- FIXED(R02 #14) Take negatives from a band below the top of the list, and drop any item the user interacted with later in the log; Facebook's EBR paper finds the hardest negatives hurt.
- FIXED(R02 #14) Do not apply the logQ correction to mined negatives: logit = s/T for mined, against s/T - log(p_j) for in-batch.
  - logQ corrects for sampling in proportion to popularity; mined negatives are selected by ANN score, so applying it boosts rare items for no reason.
- FIXED(R02 #14) Retune temperature, because hard negatives score high and at a low T almost all of the softmax mass can go to one negative per row, which makes updates spiky.
- FIXED(R02 #14) After mining starts, warm-user recall should rise; a drop in cold-user recall is the broad-recall loss arriving; a jump in training loss is expected.

## 4.5 ANN index and serving [core 3.3]
> Given 3B item vectors, how do we search them fast enough, and how does the index stay in step with the model?

### 4.5.1 Similarity metric and normalization
> Before building the index, what does 'similar' mean between a user vector and an item vector?
- Three candidate similarities: dot product (fastest, unbounded, magnitude-dependent), cosine (bounded [-1, 1], direction only), L2 distance (magnitude-dependent, rare in retrieval).
- L2-normalize every vector once, and then the dot product equals cosine similarity.
- Normalizing all 3B video vectors is a one-time offline batch job (about 1 hour), and it saves the cost on billions of lookups.
- Direction encodes meaning (what kind of content); magnitude is a training artifact of optimizer dynamics and initialization.
- Example: User_A = [0.1, -0.2, 0.3] and User_B = 2 x User_A have the same preferences; L2 distance is 0.374, cosine is 1.000.
- At 5x scaling L2 reports 1.50 while cosine still returns 1.0, so L2 separates users with the same taste and different activity levels.
- L2 is correct where spatial position is meaningful: k-means clustering, anomaly detection, physics coordinates.
- Build the FAISS index on normalized item vectors, and normalize the user vector at request time, because user vectors are computed at serving time.
- A normalization mismatch between build and query changes every query's results with no error raised, so it is the first thing to check after a retrain.

### 4.5.2 IVF: nlist and nprobe
> How does the IVF index decide which items to compare, and which knobs control recall and latency?
- IVF groups the catalog offline with k-means; each group has a centroid, the average vector of the group.
- At query time IVF compares the user vector to the centroids, picks the closest groups, and searches exhaustively inside those groups only.
- nlist is how many groups the catalog is cut into, and it is fixed at build time.
- nprobe is how many groups a query opens, and it is set at query time.
- This system uses nlist = 1M, so each group holds about 3,000 videos; nprobe = 10 scans about 30k videos, 1 in every 100,000.
- Raising nprobe raises latency roughly in proportion, because each extra group is one more list to scan; it raises recall by less with each step, because the nearest groups hold most of the true neighbors. It needs no rebuild, so it is also the load-shedding knob.
- Raising nlist makes groups smaller but spreads true neighbors over more groups, so it needs a higher nprobe; changing nlist means rebuilding the whole index.
- nlist has no FAISS default (it is a required argument), and nprobe defaults to 1.
- nprobe = 1 gives about 30-50% recall at about 10ms, because a query near a group boundary has many true neighbors in the adjacent group, which is never opened.
- Production nlist = 1M, nprobe = 10 gives 50-70% recall at about 40ms, which meets the 50ms budget.
- nlist and nprobe decide which items are looked at; PQ compression decides how precisely they are compared; each loses recall separately.
- Set nlist and nprobe by measuring offline first (ANN recall against exact search on a sample of queries, latency on the serving hardware), then confirm the chosen setting end to end in an A/B test.

### 4.5.3 nlist above the sqrt(N) guidance
> Does this system's nlist = 1M fit the usual sizing rule, and what does it cost?
- FIXED(R02 #11) The rule of thumb is nlist near sqrt(N), because centroid comparisons grow with nlist and items scanned shrink with it; sqrt(3B) = 54,772.
- FIXED(R02 #11) FAISS guidance suggests 4x to 16x sqrt(N), roughly 220k to 880k, so this system's nlist = 1M is above the range.
- FIXED(R02 #11) With a flat list of centroids at nlist = 1M, the centroid step costs 1,000,000 x 64 = 64,000,000 operations against 30,000 x 64 = 1,920,000 for the scan.
- FIXED(R02 #11) So the centroid step is 33x more expensive than the scan it exists to avoid.
- FIXED(R02 #11) Large-nlist indexes put a second index over the centroids, typically HNSW, so finding the nearest 10 centroids is sub-linear.

### 4.5.4 Choosing the index type
> Which ANN index type fits 3B items in 50ms and about 40GB?
- IVF_FLAT stores uncompressed vectors: 768GB, 50ms, about 90% recall (exact within the probed lists); too big for production.
- IVF_PQ compresses each vector: about 36GB, 40ms, 70% recall; this is the production choice.
- HNSW is a multi-level graph with about 16 neighbor links per node: about 1.15TB, 20ms, 90-95% recall; only if budget allows.
- Product quantization splits the 64-dim vector into 8 chunks of 8 dims, quantizes each chunk against 256 learned centers, and stores 1 byte per chunk.
- So PQ stores 8 bytes per vector instead of 256 bytes, which is 32x smaller.
- PQ costs about 20 points of recall (90% -> 70%) to compression noise, which is acceptable because ranking re-scores the candidates.
- HNSW is large because the graph edges sit on top of the uncompressed vectors: about 384GB of edges plus 768GB of vectors.
- Selection order: data size (about 100M -> IVF_FLAT viable, 1B+ -> IVF_PQ), memory budget, latency target (<20ms -> HNSW), accuracy needed.
- Only a brute-force IndexFlat is truly exact; every IVF or graph index is approximate.
- This system (3B videos, 50ms, about 40GB memory ceiling) therefore uses IVF_PQ.

### 4.5.5 Index sizing and memory
> How much memory does the chosen IVF_PQ index need?
- Centroids cost 1M x 64 floats x 4 bytes = 256MB.
- Video ID lists cost 3B x 4 bytes = 12GB, assuming a 32-bit ID map; stock FAISS int64 IDs would make it 24GB.
- PQ codes cost 3B x 8 bytes = 24GB, so the full IVF_PQ index is about 36GB.
- The vectors dominate memory, not the coarse structure, which is why PQ compression matters.
- The index fits on one machine, but an instance with 48-64GB RAM costs roughly $200-400/month on-demand, not $50.

### 4.5.6 Recompute vs retrain, and the index rebuild
> When user or item data changes, is running the tower again enough, or must the model retrain?
- A tower's weights are a function; an embedding is that function's output for one user or one item.
- Recompute with the current tower when the inputs changed but what they predict did not.
  - A user's watch history changes: the user tower runs per request on the new history, with no training.
  - A new video is uploaded: the item tower runs on its metadata and its vector is added to the index; the vector is weak because its ID part is untrained.
- Retrain when what the inputs predict changed: a trend links unrelated categories, a new item's first 100+ interactions must enter its ID embedding, seasonal drift, or click-only drift toward clickbait.
- The test is: did the inputs change, or did what they predict change?
- A retrain moves every item embedding (all 3B) into a new space, so re-embed all items and rebuild the index before serving the new user tower.
- A new-space user query against an old-space index returns wrong neighbors with no error, for example a cooking fan gets sports videos.
- So the new weights, the re-embedded items and the rebuilt index always ship together.
- Item content features (title, category) are fixed at upload, but the item vector changes at every retrain, because the vector is the tower's output.
- WEAK Keep tower input and tower output apart: content features refresh once at upload, item embeddings and the index refresh every retrain (6-12h).
- An hourly partial re-embed (for example for changed counts or prices) must use the same weights that built the current index, or those items land in the wrong space.

### 4.5.7 Retraining cadence for retrieval
> How often does retrieval retrain, and what limits that frequency?
- Retrieval retrains online every 6-12 hours for fresh clicks, and offline weekly for complete labels.
- Each rebuild takes about 1 hour (re-embed the catalog, rebuild the index); the production timeline shows 1 hour of training and 1 hour of rebuild.
  - Example day: collect a 6h batch at 12:00, retrain at 13:00, rebuild at 14:00, deploy at 15:00, next run at 18:00.
- FIXED(R02 #10) The rebuild ships with every retrain, so one cycle (training, rebuild, deploy) takes about 3 hours in this timeline; the 6-12 hour cadence is a choice above that minimum. The rebuild does not by itself force 6 hours, as R02 #10 first said.
- Online retraining fixes staleness and offline retraining fixes incomplete labels; neither fixes the other's problem, so both run.
- Running the online retrain more often does not fix clickbait drift, because the drift comes from click-only labels, not from staleness.
- "Online training" here means a frequent batch job, not per-event updates, and no request waits on it.
- Ranking retrains weekly and re-ranking changes config only: See 5 and 6.

## 4.6 Multiple retrieval sources [core 3.5, 6.4]
> One two-tower model leaves whole user segments uncovered, so which other sources fill the gaps and how are they combined?

### 4.6.1 Why one source is not enough
> Why does TTNN alone leave recall low for some segments?
- TTNN alone gives about 50% average recall: 70% for warm users and 15% for new users.
- Several blended sources give about 65% average recall with all segments covered.
- The gain comes from segment coverage, not from a better average model: blending adds little for warm users and lifts new users from 15% to 45%.
- TTNN is not improved by blending; the other sources cover segments where TTNN has no interaction history to learn from.
- So adding sources beats tuning a single model when cold start is a large share of traffic.
- Cold start is not only low recall: several sources return nothing at all for new users or new items.
- Popularity is kept because it always returns something, not because it is good.

### 4.6.2 The five sources and what each needs
> What does each of the five sources need before it can return anything?
- Ask of each source: what must exist before it can produce anything?
- TTNN (weight 0.35, personalization): needs nothing strictly, so it never dies, but it is weak when the user or item is new, because its score becomes a metadata guess.
- Item-based CF (weight 0.15): needs the item in the co-watch table AND at least one user interaction to use as the lookup key.
  - Item-CF is the first source to come alive (one click is enough), so it is the bridge out of cold start rather than a cold-start source.
- FIXED(R02 #13) Content-based (weight 0.25): needs item metadata (title, category, creator, hashtags), which exists at upload, and a query: a seed item the user watched, or signup context for a zero-interaction user.
  - FIXED(R02 #13) For a user who gave nothing but signup context (country, language, device, a stated interest), content-based is thin and close to popularity.
  - Content-based only knows axes somebody wrote down, so it cannot find that woodworking viewers also watch bread-making.
- Popularity (weight 0.15): needs nothing about the user, and it fails on niche interests.
- Social/creator (weight 0.10): needs an explicit follow, and it gives little novelty because it only shows followed creators.

### 4.6.3 Quota merge vs score fusion
> Given five sources, should their scores be fused or their lists merged?
- Score fusion has every source score every candidate and combines the scores with weights as coefficients.
- Quota merge has each source retrieve its own top-N, then unions and deduplicates the lists; the weight is the number of slots per source.
- Quota is usually the right design for candidate generation, because the sources do not share a candidate universe.
- Score fusion assumes every source can score every candidate, which is usually false: popularity has no per-user score, and social produces nothing outside followed creators.
- When a source is silent, zero penalizes the item and the source mean is arbitrary; there is no correct value, which is the strongest argument for quota.
- If score fusion is used, normalize within each source or calibrate to a probability first, because a source with systematically higher scores dominates regardless of its weight.
- The merged pool only needs to be inclusive, because ranking then scores it with one model and produces one comparable score.
- WEAK The two designs fail differently: deduplication is a quota problem, and the missing-score gap is a fusion problem; do not carry one design's failure to the other.

### 4.6.4 Deduplication and source failure
> Once lists are merged, what does deduplication do to the configured mix?
- Asking for 20 from each of five sources can return only 65 unique items.
- The 35 lost items concentrate where overlap is highest, between sources doing similar work such as TTNN and item-CF.
- So the surviving pool shifts away from overlapping sources toward sources that stand alone; it is not the configured mix at a smaller size.
- Raising the quota fixes volume but not composition, because it buys more of whatever survived.
- So measure the post-dedup mix; effective weights cannot be read off the config file.
- If one source fails, return fewer candidates (graceful degradation), because a failed request makes the system less reliable for being more sophisticated (See 8).

### 4.6.5 Blend weights and segment-dependent weights
> How are the source weights chosen, and should they be the same for every user?
- The configured blend is 0.35 TTNN + 0.15 item-CF + 0.25 content + 0.15 popularity + 0.10 social.
- Worked fusion example: scores 0.80, 0.60, 0.70, 0.40, 0.95 give a final score of 0.70.
- Weights are tuned by A/B test: start equal (0.2 each), test with TTNN boosted to 0.35, and measure recall on cold-start users.
- A single weight vector is tuned on average behavior, and the average user is warm.
- So a fixed 0.35 TTNN weight for a brand-new user gives a third of the slots to a score that is only a metadata guess shared by millions of users.
- Shift the weights by segment, using which sources have evidence for this request.
- Seasonal, geographic and content-type weight splits are hypotheses to A/B test, not rules, because each adds a weight vector to maintain.
- Serving blend weights for ranking heads are a different thing: See 5.

## 4.7 Collaborative filtering: four types [core 3.4]
> Item-CF is one of the sources; why do some CF types scale and others do not?

### 4.7.1 IDs are addresses, not information
> How can CF learn anything from IDs that are arbitrary labels?
- CF uses IDs as addresses; the information is the pattern of which user-item cells are filled.
- Example: item5 is watched by {u2, u7, u19} and item20 by {u7, u19, u44}; the overlap {u7, u19} says the items are related without using any ID value.
- Relabeling IDs permutes the learned embeddings the same way, so the geometry is unchanged (equivariance, not invariance).
- A new item has an all-zero column, so CF produces nothing for it; this is the cold-start limit, and it applies to new items only.
- A two-tower model with only ID embeddings has the same limit, because an ID embedding table is learned from behavior too.
- So the dividing line is interaction-only models versus models with content or context features, not IDs versus neural.
- MF is limited because it uses only IDs, not because it uses IDs.
- CF finds axes that no metadata encodes, such as complementary items and taste clusters matching no category, so hybrids keep both CF and content.

### 4.7.2 User-based CF: does not scale
> Why does precomputing similar users fail at this scale?
- User-based CF precomputes each user's top-K similar users and serves their videos.
- Storage is not the problem: 500M users x top-1000 neighbors x 4-byte IDs = about 2TB (4TB with scores).
- It fails because preferences change hourly, so a user's neighbor set goes stale within hours.
- Staying fresh needs hourly recomputation over O(500M^2) pairs, about 1.6e19 operations, two to three orders of magnitude more than a TTNN retrain.
- It also returns nothing for a new user, who has no similar users.
- It is rarely used at billion scale.

### 4.7.3 Item-based CF: scales
> Why does precomputing similar items work where similar users did not?
- Item-based CF precomputes an item-item co-occurrence table offline and ranks neighbors by co-watch count at query time.
- Example: "5-min pasta" -> recipe channel (3), cooking tips (2), 10-min risotto (1), diet recipes (1).
- Count is the confidence measure: 3 means three independent users co-watched the pair, 1 may be coincidence, so cutting at K filters weak signal.
- Precomputation works because video co-watch patterns are stable: the table accumulates counts and does not go stale.
- New videos arrive at about 100k/day against a 3B catalog, so a daily or weekly refresh is enough.
- Each row stores the item's top-100 neighbor IDs at 4 bytes each: a few hundred million rows is about 120 GB, and rows for all 3B items would be 1.2 TB, or 120 GB with top-10 lists.
- Lookup is O(K), with K typically 50-100.
- It needs no training, but it is frozen between refreshes and new videos are absent until they collect co-watches.
- It is used in production as the complement to TTNN.

### 4.7.4 Matrix factorization and TTNN
> Why did the two-tower model replace matrix factorization?
- Matrix factorization (MF) is a linear decomposition of the user-item matrix, and TTNN is its neural generalization.
- MF did not lose for lack of parallelism: ALS is parallel and ships in Spark MLlib and cuML.
- ALS and SGD touch only observed interactions, so the cost is O(nnz x factors) per iteration, not the dense 500M x 3B matrix.
- MF lost because incremental updates are awkward, user factors freeze at training time, it is linear only, and it cannot use content or context features.
- TTNN trains with minibatch SGD on GPUs, so a 6-12h retrain is affordable.
- FAISS search is sub-linear, so TTNN serves 3B items within 50ms.
- Frequent retraining is how TTNN handles preference drift, and the index rebuilds in the background, so serving is unaffected.
- TTNN plus FAISS is the industry standard.

### 4.7.5 Stability dynamics: the rule behind all four
> What single rule explains which CF types survive?
- The deciding question: does the precomputed thing go stale faster than the refresh cycle?
- User preferences change hourly, so precomputing them fails; TTNN instead computes the user vector at serving time.
- Video co-occurrence holds for days, so a nightly batch table (item-CF) works.
- The two survivors (item-CF, TTNN + FAISS) have refresh costs that match how fast their signal changes.
- The two failures (user-based CF, MF) precompute something that decays faster than they can refresh it.

## 4.8 Cold start [core 3.2, 3.6, 6.4]
> Which sources still work for a new user or a new video, and how does the system hand over to TTNN as data arrives?

### 4.8.1 Which sources are alive
> For a new user or a new video, which of the five sources can produce anything?
- New user: item-CF is dead (no watched video), social is dead (no follows), TTNN is weak (about 15% recall).
- FIXED(R02 #13) New user: content works only from signup context, so it is thin; popularity works fully.
- New video: item-CF is dead (not in the co-watch table), TTNN is weak (30-40% recall), content works fully, popularity works if it trends, social works only if the creator has followers.
- TTNN is weak for a new user because the strongest input, watch history, is empty, so age, country and device drive a vector that millions of users share.
- The worst cell is a new user looking at new content: two sources return candidates, content-based is thin because its only query is signup context, and none of them knows anything about this user.
- With one interaction, item-CF comes alive, which is why it is the bridge out of cold start.
- So blend weights must shift by segment, because a static 0.35 TTNN weight is wasted on a near-meaningless score.

### 4.8.2 What a weak embedding for a new item means
> Why is TTNN weak rather than dead for a new item, and what does weak mean?
- A weak embedding exists and can be retrieved, but carries little reliable information about who will like the item.
- A new item is out-of-distribution for the trained tower, because its ID part is untrained and only metadata carries signal.
- So it lands near the average of similar-looking items: a new "5-minute vegan pasta" video sits among cooking videos generally, not near quick-meal vegans.
- It cannot yet be told apart from a "2-hour BBQ tutorial", although the audiences differ.
- So it is retrieved for broad category fans and missed by its specific audience.
- TTNN recall is about 30-40% for new videos, against about 50% on average and 70% for warm users.
- A new video from an established creator gets a better guess because the creator input is well trained, but its own ID part is still untrained.
- Only a retrain after enough clicks learns the ID part; recomputing reuses the untrained one.
- Better content features, such as CLIP encodings, improve the guess from day one (See 10).
- So do not rely on embeddings alone for cold items; blend with content and popularity until interactions accumulate.

### 4.8.3 Ramping new videos and new users
> As interactions arrive, how does the system shift weight from content and popularity to TTNN?
- New video step 1: retrieve by content (title, category, creator), matched to existing high-quality content.
- New video step 2: popularity shows the video to a small slice of users set aside for exploration, to collect first clicks and watch time.
- New video step 3: TTNN starts learning after about 100 clicks and becomes the primary source after about 1000 clicks; content and popularity stay as diversity sources.
- New user at 0 interactions: content from signup context, popularity for trending videos, TTNN at minimal weight.
- New user after about 10 interactions: TTNN weight increases and personalization begins.
- New user after about 100 interactions: TTNN dominates and content and popularity become secondary.

### 4.8.4 New creators
> How does content from a new creator get any traffic at all?
- New creators have zero interaction history, so engagement-based recommendation never surfaces them.
- Popularity shows new content to a small slice of users set aside for exploration, and first impressions decide later visibility.
- Content-based matching uses category and quality signals; verified creators get an initial boost.
- Explore/exploit gives a small traffic fraction to low-confidence items and increases it as signals accumulate.
- The trade-off is fairness (all creators get visibility) against accuracy (proven content dominates).
- Typical allocation for new-creator content: popularity 30%, content-based 40%, explore/exploit 20%, verified boost 10%.
- This allocation is a traffic policy, not retrieval-source weights, so do not reconcile it with the 0.35/0.15/0.25/0.15/0.10 blend.

## 4.9 Retrieval architectures beyond two-tower [core 3.8]
> When crossing inside two-tower is not enough, what replaces or follows it?

### 4.9.1 Alternatives and the pre-ranking stage
> Which designs remove or work around the dot-product constraint, and does this system need them?
- FIXED(R02 #8) Multi-interest models give each user several vectors and run several ANN queries (MIND, ComiRec); late interaction keeps several vectors per item instead of one (ColBERT keeps one vector per token on both sides, and sums each query vector's best match among the item's vectors).
- FIXED(R02 #8) A tree-based index replaces the vector index with a learned tree and beam-searches it (TDM, Deep Retrieval).
  - FIXED(R02 #8) Beam search touches O(log N) nodes instead of N items, so any cross model can score (user, node), and the dot-product constraint disappears.
- FIXED(R02 #8) Generative retrieval gives each item a short discrete code and a transformer generates the next item's code from history (TIGER); there is no ANN index at all.
- FIXED(R02 #8) Pre-ranking adds a cheap stage after retrieval: retrieve 1,000 to 10,000 by dot product, run a small cross model down to a few hundred, then the full ranker (COLD).
  - FIXED(R02 #8) Example funnel: 3B -> 5,000 (dot product + ANN) -> 300 (light cross) -> 50 (DCNv2) -> 10.
- FIXED(R02 #8) Pre-ranking changes least, because it leaves retrieval alone and bounds cost by the chosen candidate count.
- FIXED(R02 #8) Tree-based and generative retrieval remove the dot-product constraint, at the cost of replacing the index.
- FIXED(R02 #8) This system has no pre-ranking stage, because retrieval returns 100 and DCNv2 can score all 100 with a real cross network.
- FIXED(R02 #8) Pre-ranking earns its place when retrieval returns thousands, so the funnel in 1 is one valid design, not a fixed shape.

## 4.10 Evaluating retrieval [core 3.5, 6.4]
> How do we know retrieval is doing its job, and why must every recall number name its segment?

### 4.10.1 Recall@K and segment reporting
> Which metric measures retrieval, and why is an overall number not enough?
- Retrieval is measured by recall@K: the share of relevant items that appear in the top-K candidates (K = 100 here).
- Evaluate the retrieval that ships, model plus ANN index, not exact search.
- Segments are defined by history depth: warm 500+ interactions (about 20% of traffic), regular 10-499 (about 70%), new fewer than 10 (about 10%).
- Blended recall by segment is about 75% warm, 65% regular, 45% new, and about 65% overall.
- Overall recall is a traffic-weighted average, so a broken small segment can hide: 90% / 66% / 10% also gives 65% overall.
- A real gain in a small segment looks like noise: lifting new users from 45% to 65% moves overall recall by only 2 points.
- So report "65% overall; 75 / 65 / 45 for warm / regular / new", not "recall is 65%".
- An average can never exceed the best segment.
- Say which split a number comes from: core 3.5 splits by what is cold (new users, new videos), core 6.4 splits users by history depth; 6.4 is the authoritative per-segment source.
- Full offline metric treatment: See 7.

### 4.10.2 Coverage by segment, TTNN alone vs blended
> How much do multiple sources add in each user segment?
- Warm users (500+ history): TTNN alone 70%, blended 75%, +7%.
- Regular users (10-499): TTNN alone 50%, blended 65%, +30%.
- New users (<10): TTNN alone 15%, blended 45%, +200%.
- Average: TTNN alone 50%, blended 65%, +30%.
- So multiple sources help new users most.
- Daily dashboard targets: warm 75%+ (TTNN supplies most, blending the last 5 points), regular 65%+, cold 45%+.

## 4.11 Debugging low recall [core 3.3, 3.7]
> When recall or CTR drops, which single measurements tell the causes apart?

### 4.11.1 CTR drop after an index rebuild
> After an index rebuild CTR drops; in what order do we check the causes?
- Check in order from systematic errors to model quality, because model quality is the most expensive check and meaningless if the index is broken.
- First, L2 normalization mismatch between build and query: the most likely cause right after a retrain, it changes every query's results with no error raised, and it is fast to verify.
- A sudden CTR drop points to a systematic error, not gradual model degradation.
- Second, hyperparameter drift: nprobe silently reset to 1 misses candidates; nlist changed means a different cluster structure.
- Third, index corruption or staleness: did the rebuild finish, and does serving point at the new index?
- Last, model quality: only if recall is healthy and CTR still dropped is the new model really worse.
- The order is: systematic error -> parameters -> infrastructure -> model.

### 4.11.2 Diagnosing low recall: the measurement ladder
> Recall is low; which measurements separate the possible causes?
- WEAK Every cause gives the same low recall, so measure the inputs to the number, not the number; naming causes is easy, separating them is the skill.
- Step 1: score the old model on the new eval set; if it also dropped, no model is involved and the eval window, label definition, user filter, label join or K changed.
- Step 2: on a few hundred users, rerun with exact search over embeddings freshly computed by the current model (a higher nprobe is no stand-in: it searches the same stored vectors); a jump means the index (normalization, nprobe/nlist reset, index built from old embeddings, unfinished rebuild), no jump means the model.
  - Example: Recall@100 falls from 65% to 52% after a retrain, and exact search on 1,000 users gives 64%, so the index is losing items.
- Step 3: break recall down by source before and after dedup; TTNN fine but blended down means a source is down, weights changed, or dedup shifted the mix.
- Step 4: break recall down by segment and check the segment mix.
  - Per-segment recall flat but the average down means nothing broke; the traffic mix moved.
  - Only cold segments down means cold-start sources or segment weights.
  - Warm users down too means TTNN training: temperature or LR plateau, missing logQ correction, label noise, or no mined negatives.
- WEAK "Nobody changed anything" is a reason to suspect the pipeline, because a tuned constant (nprobe, nlist, blend weights) is a measurement with an expiry date.
- "The new model is worse" is the last hypothesis, because it is the most expensive investigation.

### 4.11.3 Fixes when recall is genuinely too low
> Once the cause is a real recall shortfall, which fixes are available?
- Improve training data quality by removing noisy or accidental clicks from the positives.
- Improve the TTNN architecture, because stronger embeddings raise recall directly.
- Accept about 65% and rely on ranking, because precision is ranking's job.
- Add retrieval sources, which lifts effective recall from about 50% (two-tower alone) to about 65% on average and 75% for warm users, and is the highest-leverage fix.
- Mix a small mined fraction into the in-batch negatives (4.4.2).
- Raise nprobe if latency allows, because it buys recall without a rebuild.
