# Q&A: Part 3 - Retrieval Stage

**Topics covered:** Purpose, architecture, training, inference, evaluation

**Purpose:** Append-only record of questions from Part 3 modules.

---

## Q&A Entries (Chronological)

### 50. Module 3.1: Vector Search Latency Bottleneck

> **Q:** What are the main sources of latency in retrieval? Where does time get spent going from user request to 100 candidates?

**User's first answer:** Ranking/scoring individual pairs is slowest; fetching features also takes time; network latency.

**Clarified answer:** User was thinking about inference costs, but missed the critical bottleneck-**vector search**.

**The real problem:**
```
You have: user embedding (1 vector), 3B video embeddings (3B vectors)
Naive search: compare user to all 3B videos
Cost: 3B x 64 multiplications = 192B operations
Time: ~192 seconds at typical hardware speeds (way over 50ms budget)

Solution: Use approximate nearest neighbor (FAISS) to search without checking all 3B
Cost: ~10-50ms to find top 100 candidates
Tradeoff: Might miss 5% of relevant videos, catch 95% (acceptable for retrieval)
```

**Latency breakdown (revised):**
1. Vector search (30-40ms): FAISS finds 100 candidates
2. Feature fetch (5-10ms): Load full features for those 100
3. Model inference (optional, 5-10ms): Score if needed
4. Network (5-10ms): RPC calls

> **SUPERSEDED (2026-12-07):** core 3.1's numbers: exact search takes about 1-10 seconds on a CPU (streaming 768GB at about 100GB/s), not ~192 seconds. ANN recall at the production setting is 50-70% of the exact top-100, not 95%. The breakdown is vector search 30-40ms, item-CF 5-10ms, content-based 5-10ms and RPC 5-10ms, 45-70ms in total. It has no feature-fetch or model-inference line.

**Key insight:** Vector search is the architectural bottleneck, not inference or features.

**Status:** [x] Clarified; user now understands scale constraint

*Context: Module 3.1 - Candidate Generation Problem*

> SUPERSEDED 2026-12-11: exact search is the bottleneck that forces ANN; after ANN the index compute is about 0.73M operations, under 1ms, so the 30-40ms vector-search line is the budget for the whole call (RPC, queueing, memory reads), not scan compute; see core 3.1, 3.3.

---

### 51. Module 3.1: FAISS Rebuild Frequency

> **SUPERSEDED (2026-12-07):** the rebuild costs about 1 hour (re-embed the catalog and rebuild the index), not 30-60 min, see core 3.3 and review R02 #10.

> **Q:** If features update continuously in production, how often should you rebuild the FAISS index? What's the tradeoff?

**User's first answer:** Every several hours. Tradeoff between freshness and rebuild cost.

**Critical clarification:** FAISS rebuild frequency is **not independent**-it's **locked to model retraining**.

**Why they're coupled:**
```
FAISS index is built from video embeddings (64-dim vectors)
When you retrain your TTNN model, embeddings change (user tower and video tower both update)
Old FAISS index + new embeddings = mismatch (embeddings don't align with index clusters)
Result: FAISS returns garbage

Therefore: Must rebuild FAISS every time you retrain the model
```

**Retraining cadence (from Section 2):**
- Offline: Once per month (complete labels)
- Online: Every 6-12 hours (fresh clicks)

**FAISS rebuild cadence:**
- Tied to online retraining: Every 6-12 hours
- Cost: 30-60 min of offline computation per cycle
- Constraint: Can't retrain faster than every 6 hours (FAISS becomes bottleneck)

> **SUPERSEDED (2026-12-07):** the rebuild (about 1 hour) ships with every retrain, so one cycle takes about 3 hours. It does not by itself stop retraining faster than every 6 hours; the 6-12 hour cadence is a choice above that minimum (core 3.3, review R02 #10 and #12).

**Why "several hours" is correct:** Not arbitrary; determined by model retraining necessity.

**Status:** [x] Clarified; user understands architectural coupling

*Context: Module 3.1 - FAISS and retrieval pipeline integration*

> **SUPERSEDED, 2026-09-16.** The offline retraining cadence above (once per month) contradicted
> Section 2, which it cites: core 2.4 retrains offline weekly on complete labels, as do core 1.4,
> 6.6 and 7.2. Core 3.2 and 3.3 now say weekly. The coupling argument is unchanged.

---

### 52. Module 3.2: Temperature Parameter in InfoNCE vs Cross-Entropy

> **Q (User-initiated):** Why is temperature tuning only discussed for InfoNCE loss, but not for cross-entropy loss? Are they different?

**Answer: They're technically the same; temperature is more critical for InfoNCE.**

**Similarity:**
```
Cross-entropy (classification):
  softmax(logits) = exp(logits) / sum(exp(logits))

InfoNCE (contrastive):
  softmax(dot_products / T) = exp(dot / T) / sum(exp(dot / T))

Both use softmax. You can add temperature to cross-entropy too (called temperature scaling).
```

**Why temperature is essential for InfoNCE but optional for cross-entropy:**

Classification:
- Fixed set of classes (1000 image categories)
- Architecture is rigid; class set doesn't change
- Tune learning rate to control gradient sharpness
- Temperature tuning is uncommon (implicit T=1)

Contrastive learning:
- Variable number of negatives (batch size varies, hard negative mining changes it)
- Softmax sharpness directly impacts gradient distribution
- More negatives -> sharper softmax needed (lower T) to focus on hard negatives
- Fewer negatives -> softer softmax okay (higher T)
- **Temperature becomes essential knob** because task structure is fluid

> **SUPERSEDED (2026-12-07):** no direction is established. As negatives grow they include more false negatives, and practitioners often raise T to avoid over-penalizing them. The settled point is only that T must be re-tuned when the negatives change (core 3.2).

**Practical impact:**
- Cross-entropy: "Tune learning rate for gradient flow"
- InfoNCE: "Tune temperature for batch-dependent gradient sharpness"

> **SUPERSEDED in part (2026-12-08):** "gradient sharpness" here should read softmax sharpness. T decides how the push is split among the negatives (core 1.3). The learning rate sets the step size; it does not change how sharp the softmax is.

**Status:** [x] Clarified; temperature is same mechanism, different importance

*Context: Module 3.2 - TTNN training with contrastive loss*

---

### 53. Module 3.2: Cold-Start Embeddings Weakness

> **Q:** You said "embeddings alone are weak for new videos." Given TTNN, why is a new video's embedding weak? What information is missing?

**User's answer:** New video embeddings only contain content-related, static metadata features (title, category, duration). Social signals are unavailable (views, engagement, creator reputation), so embeddings have mediocre quality.

**Clarified understanding: Out-of-distribution problem**

User's answer identifies the symptom correctly. Deeper reason: **New videos are out-of-distribution for the trained model.**

The video tower learns from old videos' interaction patterns:
```
Old video (1M views, 50k likes):
  Embedding learned: "Users love this; similar videos also perform well"
  Rich interaction signal embedded in weights

New video (0 views, 0 engagement):
  Embedding is pure metadata guess: "Based on title/category, this looks like..."
  No learned experience from actual user behavior
```

**Why this matters:** The embedding is learned from *interactions*, not just features. Without interactions, it's untrained territory.

**Solution (preview):** Hybrid approach (content-based initially) + fast retraining loop to update embeddings as interactions arrive (Module 3.8-3.9).

**Status:** [x] Correct; deepened with out-of-distribution insight

*Context: Module 3.2 - TTNN architecture and cold-start problem*

---

### 54. Module 3.2: Representing Sequential Features (Watch History)

> **Q:** How do you represent sequential features like "last 5 videos watched" as input to the user tower?

**Answer: Two approaches**

**Approach 1: Embedding + Aggregation (Production)**
```
Step 1: Look up embedding for each video in history
  Last 5 videos: [video_123, video_456, video_789, video_234, video_567]
  Each video already has learned embedding (64-dim) from video tower

Step 2: Aggregate (e.g., average)
  user_sequence_embed = mean([emb1, emb2, emb3, emb4, emb5])
  Result: 64-dim vector summarizing user's recent watching

Step 3: Concatenate with other user features and feed to user tower
  user_features = [age, country, device, user_sequence_embed, ...]
```

> **SUPERSEDED (2026-12-07):** look the history videos up in the shared item embedding table, not in the item tower's output. Feeding one tower's output into the other tower creates a circular dependency during joint training (core 3.2).

**Why this works:**
- Fast (averaging is O(n))
- Works well at scale (pre-computed video embeddings)
- Production-proven (low latency)

**Approach 2: Sequence Model (Research)**
```
Use LSTM or Transformer on sequence of video embeddings
  Input: [video_emb1, video_emb2, video_emb3, video_emb4, video_emb5]
  LSTM processes order: captures "user watched educational then comedy"
  Output: 64-dim embedding aware of sequence

Benefit: Captures order-dependent patterns
Cost: Higher latency, marginal gain in most cases
Decision: Usually not worth it for production
```

**Interview answer:** "For production, we average the embeddings of recent videos-it's fast and captures user preference without sequence complexity. In research, we tested LSTM-based approaches for order awareness, but the latency-to-accuracy tradeoff wasn't worth it at 200-300ms budget."

**Status:** [x] Explained; practical guidance provided

*Context: Module 3.2 - User tower feature representation*

### 56. Module 3.4: Vector Similarity Metrics & L2 Normalization

> **Q:** You have 500M user + 3B video embeddings. How do you compute similarity in FAISS? Use raw dot product, L2-normalize first, or cosine similarity in FAISS?

**User's answer:** B (L2-normalize all embeddings first).

**Why:** Same semantic effect as cosine similarity (direction focus), but dot product on normalized vectors is fast at query time. Pay once in preprocessing (1 hour), save billions of times at query (microseconds per lookup).

**Complete understanding:**

Three similarity approaches:
```
1. Dot product: sum(u*v) - fastest, unbounded, magnitude-dependent
2. Cosine similarity: dot(u,v) / (||u|| * ||v||) - medium cost, bounded [-1,1], direction-focused
3. L2 distance: sqrt(sum((u-v)^2)) - slowest, rare in retrieval, magnitude-dependent
```

**L2 Normalization Trick:**
```
If ||u|| = 1 and ||v|| = 1, then:
  cosine_similarity = dot(u, v)

Strategy: Pre-normalize all embeddings offline
  Preprocessing: emb = emb / ||emb|| (one-time, parallel)
  Query time: dot product acts as cosine similarity (fast)
```

**Why normalize (not use raw L2 distance)?**

Direction vs magnitude distinction:
```
User embedding direction: "what this user likes" (preference vector)
User embedding magnitude: "random artifact from training" (noise)

L2 distance measures magnitude differences (wrong for retrieval)
Cosine/dot product measure direction similarity (correct)

Example: User_A and User_B have same preferences but embeddings scaled 2x
  L2 distance: large (wrong; same preferences, different magnitude)
  Cosine: 1.0 (correct; identical direction)
```

**Why direction matters, not magnitude:**
- Preferences are directional (which types of content)
- Magnitude is training artifact (how large gradients were)
- Normalization removes noise; focuses on semantic meaning

**Production implementation:**
1. Train TTNN normally (embeddings have varying magnitudes)
2. Offline: L2-normalize all 500M + 3B embeddings
3. Build FAISS index on normalized embeddings
4. Query: dot(normalized_user, normalized_videos) = cosine similarity
5. Result: Semantically correct ranking, computational efficiency

> **SUPERSEDED (2026-12-07):** only the 3B video embeddings are normalized offline. The user vector is computed from live features and normalized per request at serving time (core 3.3).

**Status:** [x] Explained; user understands tradeoff and semantic reasoning

*Context: Module 3.4 - Vector similarity metrics and FAISS implementation*

---

### 57. Module 3.4: When is L2 Distance Actually Used?

> **Q:** You said L2 distance is rarely used in retrieval. When do you actually use it?

**Answer: L2 distance is used in clustering and anomaly detection, not recommendation retrieval.**

**When L2 distance IS appropriate:**
```
Clustering (k-means):
  - Find clusters of similar vectors
  - L2 distance to cluster centroid determines membership
  - Magnitude matters: farther away = different cluster

Anomaly detection:
  - Find outliers far from center
  - L2 distance from centroid = anomaly score
  - Actual distance in space meaningful

Physics/geometry:
  - Actual Euclidean distance in real space
  - Vectors represent physical coordinates
  - Magnitude is meaningful
```

**When L2 distance is WRONG for retrieval:**
```
Recommendation/ranking:
  - You rank by preference, not spatial distance
  - User A and User B: same preferences, different "engagement magnitude"
  - L2 distance: incorrectly penalizes magnitude difference
  - Cosine/dot: correctly identifies preference alignment

Collaborative filtering:
  - Users with same taste (different magnitudes) should match
  - L2 distance would separate them
  - Cosine keeps them aligned
```

**Interview answer:** "L2 distance applies when spatial proximity matters (clustering, anomaly detection). For retrieval, we use cosine similarity or normalized dot product-we care about preference direction, not Euclidean distance in embedding space."

**Status:** [x] Clarified; L2 distance context understood

*Context: Module 3.4 - Follow-up on similarity metrics*

---

### 58. Module 3.4: Why Direction Matters More Than Magnitude

> **Q:** Why do we only care about direction (cosine), not magnitude, when computing embedding similarity?

**Answer: Magnitude is a training artifact; direction encodes semantic meaning.**

**What embeddings represent:**

```
Direction: "What this user/video represents in preference space"
  User embedding direction: cooking, educational, entertainment
  Video embedding direction: cooking content, short-form

Magnitude: "How large the vectors happened to grow during training"
  Not meaningful; random artifact of:
    - Optimizer dynamics
    - Initialization
    - Batch normalization effects
```

**Example: Same preferences, different magnitudes**

```
User_A: [0.1, -0.2, 0.3] (magnitude = 0.374)
User_B: [0.2, -0.4, 0.6] (magnitude = 0.748, exactly 2x User_A)

Semantically: User_B has identical preferences to User_A
  Both like cooking (positive 1st dim)
  Both dislike sports (negative 2nd dim)
  Both like music (positive 3rd dim)

L2 distance: 0.535 (says they're far apart - WRONG)
Cosine similarity: 1.0 (says they're identical - CORRECT)

Why different? L2 penalizes magnitude; cosine normalizes it away
```

> **SUPERSEDED (2026-12-07):** the L2 distance between User_A and User_B = 2 x User_A is 0.374, the length of User_A (sqrt(0.14)), not 0.535 (core 3.3).

**Why normalize:**

```
Training produces embeddings with random magnitudes
  By chance, some end up large, some small
  This noise corrupts similarity comparisons

L2-normalize: emb = emb / ||emb||
  Removes magnitude; keeps direction
  Now all vectors have ||v|| = 1
  Dot product = cosine similarity (pure directional measure)
```

**Production benefit:**
```
Result: Focus on what matters (preferences), ignore noise (magnitude)
Semantic correctness: Same preferences recognized, even if magnitudes differ
Computational: Dot product faster than computing cosine normalization at query time
```

**Status:** [x] Clarified; user understands direction = semantic meaning, magnitude = noise

*Context: Module 3.4 - Deep understanding of why similarity metrics work*

---

### 59. Module 3.5: FAISS Index Storage & Defaults

> **SUPERSEDED (2026-12-07):** the 50-70% here is ANN recall against exact search, not end-to-end retrieval recall; and nlist = 1M sits above the sqrt(N) guidance (4x-16x sqrt(N), about 220k-880k), so a flat coarse quantizer costs 64M operations against 1.92M for the scan and needs a second index over the centroids, see core 3.3 and review R02 #11.

> **Q1:** How much memory does a FAISS index need for 3B videos?

**Storage calculation (K=1M clusters):**
```
Centroids: 1M x 64 floats x 4 bytes = 256 MB
Video lists: 3B video IDs x 4 bytes = 12 GB
Total: ~12.3 GB (fits on single machine, ~$50/month)
```

> **SUPERSEDED (2026-12-07):** the IVF_PQ index is about 36 GB (24 GB of codes plus 12 GB of ID lists), and a 48-64 GB instance costs roughly $200-400 a month, not $50 (core 3.3).

User correctly calculated: 256 MB for centroids.

**Why this matters:** Index fits in memory or fast SSD. FAISS can serve from single server per datacenter.

---

> **Q2:** What are FAISS default values for nlist and nprobe?

**FAISS defaults (IVF_FLAT index):**
```
nlist (number of clusters): sqrt(N)
  - For 3B items: sqrt(3B) ~ 54k clusters
  - Alternative heuristic: N / 1000 ~ 3M clusters

nprobe (clusters to search): 1 (default)
  - Search only closest cluster
  - Result: 50% latency, <5% recall (too aggressive)
```

> **SUPERSEDED (2026-12-07):** FAISS has no default nlist; it is a required argument. sqrt(N) and N / 1000 are rules of thumb, and the guidance is 4 to 16 x sqrt(N). At nlist = 54k with nprobe = 1, ANN recall is about 30-50%, not under 5% (core 3.3).

**Why defaults are insufficient:**

```
Default configuration:
  nlist=54k, nprobe=1
  Search only closest 54k-video cluster
  Recall: ~2% (unacceptable; misses 98% of relevant videos)
  Latency: ~10ms (fast, but useless)

Production tuning:
  nlist=1M, nprobe=10
  Search top-10 clusters (total ~100k videos)
  Recall: 50-70% (acceptable; ranking filters edge cases)
  Latency: ~50ms (meets budget)
```

> **SUPERSEDED (2026-12-07):** core 3.3's numbers for this block: at nlist = 54k with nprobe = 1, ANN recall is about 30-50%, not 2%. At nlist = 1M each cell holds about 3,000 videos, so nprobe = 10 scans about 30k videos, not 100k, and it serves in about 40ms, within the 50ms budget. Ranking does not filter the index's errors: it drops wrongly included candidates, but it cannot recover a neighbour the index missed (core 3.1, 3.3).

**Interview answer:** "FAISS has defaults tuned for speed (sqrt(N) clusters, nprobe=1), but we override for production. We tune nlist and nprobe via A/B testing to hit our latency budget (50ms) while maintaining recall (50-70%) that ranking can work with."

> **SUPERSEDED (2026-12-07):** sqrt(N) is not a FAISS default. nlist and nprobe are measured offline (ANN recall against exact search, latency on the serving hardware), then confirmed in an A/B test (core 3.3).

**Status:** [x] Clarified; user understands memory efficiency and parameter tuning necessity

*Context: Module 3.5 - FAISS implementation details*

> SUPERSEDED 2026-12-11: this system's coarse quantizer is HNSW over the 1M centroids, so the scan, not the centroid step, is most of the index work; that work is about 0.73M operations per query, under 1ms, so the ~10ms and ~40ms figures are not index compute and were never measured; see core 3.3.

---

### 60. Module 3.6: Vector Search Algorithms (IVF_FLAT, IVF_PQ, HNSW)

> **Q:** What are the main ANN (approximate nearest neighbor) algorithms? When do you use each?

**Answer: Three main algorithms, each with different memory/speed/accuracy tradeoffs.**

---

**[CRITICAL] INTERVIEW-CRITICAL: Quick Comparison**

| Algorithm | Use Case | Memory | Speed | Accuracy |
|-----------|----------|--------|-------|----------|
| **IVF_FLAT** | Small data (100M items), need exact results | High (768GB for 3B) | Medium (50ms) | Exact |
| **IVF_PQ** | Large data (1B+), memory-constrained | Low (25GB) | Fast (50ms) | 70-80% recall |
| **HNSW** | Medium data, ultra-low latency requirement | High (800GB) | Very fast (20ms) | 90-95% recall |

**Interview answer:** "For 3B videos at 50ms latency with 25GB budget, we chose IVF_PQ. We trade 20% recall (compression) for 32x memory savings. Ranking filters the compression artifacts, so it works."

> **SUPERSEDED (2026-12-07):** core 3.3's numbers: IVF_FLAT gives about 90% ANN recall (only a brute-force IndexFlat is exact); IVF_PQ uses about 36 GB, serves in about 40ms and reaches up to about 70% ANN recall; HNSW needs about 1.15 TB; and the memory ceiling is about 40 GB, not 25 GB. Ranking does not filter the compression artifacts: it drops wrongly included candidates, but it cannot recover a neighbour that compression pushed out (core 3.1, 3.3).

---

**[INFO] USEFUL BACKGROUND: Algorithm Details**

**IVF_FLAT: Hierarchical Clustering**
- Partition 3B videos into K clusters (e.g., 1M)
- Query: Find nearest clusters to user (fast), then exact search within clusters
- No compression, so results are exact
- Memory-heavy but accurate

**IVF_PQ: Product Quantization**
```
Principle: Compress embeddings 32x without losing too much accuracy

Mechanism:
  1. Split 64-dim embedding into 8 chunks (8-dim each)
  2. Quantize each chunk separately (256 centers per chunk)
  3. Store as 1 byte per chunk = 8 bytes total (vs 256 bytes original)

Result: 32x memory reduction (768GB -> 24GB)
Cost: ~20% recall loss (compression noise), but ranking handles it
```

**HNSW: Hierarchical Small-World Graph**
```
Principle: Navigate embeddings using graph structure

Mechanism:
  1. Build graph with multiple levels
  2. Each node connects to ~16 nearest neighbors
  3. Query: Greedy traversal from top to bottom
  4. Find nearest neighbors by following edges

Result: Very fast (~20ms), no compression, high recall
Cost: Huge memory (graph edges on top of embeddings = 960GB for 3B items)
```

> **SUPERSEDED (2026-12-07):** HNSW for 3B items needs about 1.15 TB, not 960 GB (core 3.3).

---

**o REFERENCE (Optional, Skip if Rushed)**
- LSH (Locality-Sensitive Hashing): Hash-based bucketing, rarely used now
- PQ + HNSW hybrid: Compress + use HNSW on compressed vectors (bleeding edge)
- Detailed traversal algorithms for HNSW (graph-specific optimizations)

---

**Production Decision Framework**

Ask yourself:
1. **Data size?** (100M: FLAT | 1B: PQ | 100M-1B: any)
2. **Memory budget?** (small: PQ | large: FLAT or HNSW)
3. **Latency target?** (<20ms: HNSW | 50ms: PQ or FLAT | 100ms: FLAT)
4. **Accuracy needed?** (exact: FLAT | 70%+ recall: PQ | 90%+ recall: HNSW)

**Status:** [x] Full understanding; priority-marked for interview prep

*Context: Module 3.6 - ANN algorithm selection strategy*

> SUPERSEDED 2026-12-11: the 40ms / 50ms / 20ms speeds of the three index types were never measured; the index compute of each is a few milliseconds or less, so measure the call on serving hardware before comparing types by latency; see core 3.3.

---

### 61. Module 3.7: Diagnosing CTR Drop After Index Rebuild

> **Q:** You rebuild FAISS index after model retrain. CTR drops 5%. What do you check first?
> Options: A) Hyperparameters wrong | B) Embeddings not normalized | C) New model worse | D) Index corrupted/stale

**User's diagnostic order: B -> A -> D -> C**

**Why this order is correct:**

**B (Normalization mismatch) - First check [x]**
- Most likely culprit after model retrain
- High impact: breaks entire index if mismatched
- Fast to verify: check if embeddings normalized before training and before querying
- Symptom match: sudden CTR drop indicates systematic error, not model quality
- If wrong: cluster structure doesn't align with queries -> bad recall

> **SUPERSEDED (2026-12-07):** a mismatch changes the results of every query, and no error is raised. If the items were not normalized when the index was built, every distance is wrong. If only the query is not normalized, an L2 index probes different cells. So check normalization when the index is built and when it is queried, not before training (core 3.3).

**A (Hyperparameters) - Second check [x]**
- If normalization is correct, maybe tuning issue
- nprobe too low (e.g., 1) = misses candidates = low recall
- nlist changed inadvertently = different cluster structure
- Fast to check/adjust
- Symptom match: if nprobe=1, you'd see low recall + CTR drop

**D (Corruption/staleness) - Third check [x]**
- Lower probability but catastrophic if true
- Verify: Was index actually rebuilt? Did rebuild complete? Is right version serving?
- Staleness: old index still being used (deployment issue)
- Corruption: rebuild was interrupted (hardware, process failure)
- Less likely in modern systems but worth verifying

**C (Model is worse) - Last check [x]**
- Valid diagnosis, but only after ruling out infrastructure
- If recall is good, then model quality drop is answer
- If recall is bad, model quality is irrelevant (fix index first)
- Shows disciplined debugging: systematic -> infrastructure -> model

**Production insight:** This order reflects real debugging priority. Engineers often jump to "model is bad" without checking systematic errors first (most expensive investigation). Normalization -> parameters -> infrastructure -> model is the right sequence.

**Status:** [x] Correct reasoning; good production debugging discipline demonstrated

*Context: Module 3.7 - FAISS integration troubleshooting*

> SUPERSEDED 2026-12-11: only an item-side mismatch changes the results of this inner-product index; a query-only mismatch multiplies every score by the same factor and keeps the top-K (with an L2 index it can only change which cells are opened), so check the indexed item norms first; see core 3.3.

---

### 62. Module 3.8: Hard Negatives in Retrieval Training

> **Q:** Retrieval recall is 65%. Team suggests adding hard negatives to improve. Should you?

**User's answer: No, for two reasons**

1. **Engineering cost:** Hard negative mining takes 2x training time. Recall gain (65% -> 70-75%) doesn't justify cost.

2. **Architectural conflict:** Hard negatives push model toward ranking objectives (precision on similar items). But retrieval needs broad recall. Trade-off: gain 5-10% recall, but lose broad-categorization ability. Model becomes ranking-like (picky), misses relevant items.

**Why user's reasoning is correct:**

Retrieval and ranking have different objectives:

```
Retrieval training objective: Learn broad preferences
  - Question: "Does this user like this type of content?"
  - Negatives needed: Different types (sports != cooking)
  - In-batch negatives work (free, natural, correct objective)

Ranking training objective: Learn precise ordering
  - Question: "Among liked content, what's best?"
  - Negatives needed: Similar items (5-min pasta != 10-min pasta)
  - Hard negatives work (distinguish within category)

Conflating them:
  - Hard negatives in retrieval = ranking-level training
  - Result: Model becomes picky, loses broad recall
  - Symptom: Misses "7-min salad by unfamiliar creator" (outside training distribution)
```

**What to do instead if recall needs improvement:**

1. Improve training data quality (reduce noisy clicks)
2. Improve TTNN architecture (stronger embeddings)
3. Accept 65% and rely on ranking stage (its job is precision)
4. Add multiple retrieval sources (Module 3.9 - hybrid retrieval for higher effective recall)

**Hard negatives:** Not the right optimization lever for retrieval. Save them for ranking stage.

**Status:** [x] Correct; demonstrates production thinking (cost-benefit + architectural awareness)

*Context: Module 3.8 - Why retrieval training uses easy negatives, not hard negatives*

> **SUPERSEDED, 2026-09-16 - too absolute.** The two reasons above are real, but they argue against
> training retrieval on hard negatives alone. Mixing a small mined share into in-batch negatives is
> standard practice and lifts recall (Huang et al. 2020, Embedding-based Retrieval in Facebook
> Search; DPR, ANCE). A third risk the entry omits: mined hard negatives are often false negatives,
> items the user would like but never saw. Core 3.7 was corrected earlier; see review R01 entry 19.

---

### 55. Module 3.3: Text/Image Encoders Deep-Dive (Pending)

> **Q:** How do BERT, ResNet, CLIP-Text, and CLIP-Image compare? Which should I use when? What are the tradeoffs?

**Status:** NOTE: **PENDING DEEP-DIVE** (User needs this for interview prep)

**Why this matters:**
- User has CLIP mentioned on resume
- Interview will likely ask: "Tell me about CLIP. Why did you choose it over BERT/ResNet?"
- Need to understand tradeoffs and when each encoder is appropriate

**Topics to cover when consolidating:**
1. **BERT:** Text encoder, pre-trained on language, fine-tuning common
2. **ResNet:** Image encoder, pre-trained on ImageNet, good for visual features
3. **CLIP-Text:** Text encoder aligned with images semantically, no fine-tuning usually needed
4. **CLIP-Image:** Image encoder aligned with text semantically, understands semantic meaning not just pixels
5. **Comparison:** Pre-training data, semantic alignment, latency, accuracy, cold-start performance
6. **When to use each:** CLIP for content-rich cold-start? BERT for fine-tuned domains? ResNet for visual-only?
7. **Integration:** Project 512/2048 -> 64-dim, latency implications at scale

**Resume context:** You used CLIP -> be ready to explain:
- Why you chose CLIP over BERT/ResNet
- How you integrated it into your system
- Tradeoffs you discovered (accuracy vs latency)
- A/B test results if you have them

**Plan:** After Section 3 complete (Modules 3.1-3.9), consolidate a dedicated deep-dive comparing these encoders.

**Related:** Q54 (feature representation, touch on encodings)

*Context: Module 3.3 - Feature embeddings; Resume interview prep*

---

### 63. Module 3.9: Multiple Retrieval Sources (CF Types & Stability Dynamics)

> **SUPERSEDED (2026-12-07):** item-CF needs at least one watched video, so it is dead for a zero-interaction user and alive from the first watch (not "works for new users"); TTNN alone is 70% warm and 15% new users, and blended warm is 75%, see core 3.4, 3.5, 6.4 and review R02 #13. The table below also predates core 6.4: blended new users are 45%, not 50-60%, and the blended average is about 65%, not 65-75% (that range mixed the average with the warm-user figure).

> **Q:** Why does production use multiple retrieval sources instead of just TTNN? How do user-based CF, item-based CF, matrix factorization, and TTNN compare?

**User's consolidated understanding (after Modules 3.1-3.9):**

Four CF implementations with scaling reality:

**1. User-Based CF - [ ] Doesn't scale**
  - Approach: Precompute user-user similarity, lookup at serving
  - Problem: User preferences change hourly -> precomputation stales within hours
  - Cost to fix: Hourly recomputation = same cost as TTNN retraining
  - If paying hourly cost, TTNN better (learns non-linear patterns)
  - Production status: Rarely used at billion-scale

**2. Item-Based CF - [x] Scales**
  - Approach: Precompute item-item co-occurrence, lookup and rank by count
  - Advantage: Video patterns STABLE day-to-day (unlike user preferences)
  - Daily/weekly precomputation sufficient
  - Storage: ~50GB sparse table, O(K) lookup
  - Works for new users (no embeddings needed)
  - Production status: Used (handles new users, exploration)

**3. Matrix Factorization - [ ] Doesn't scale**
  - Approach: Factorize user-video matrix via SVD/ALS
  - Problems: O(users x items) training slow; can't parallelize; user vectors freeze at training time
  - Linear only; can't learn non-linear patterns
  - Production status: Superseded by TTNN

> **SUPERSEDED (2026-12-07):** three claims above were corrected in core 3.4 and 6.5. Hourly user-based CF recomputation is about 1.6e19 operations, two to three orders of magnitude more than a TTNN retrain, not the same cost. Matrix factorization trains at O(nnz x factors) and ALS parallelizes; it lost on frozen user factors, awkward updates, linear capacity and no side features. The item-CF table for all 3B items at top-100 neighbors is about 1.2 TB (120 GB at top-10), not ~50GB.

**4. TTNN (Neural CF) - [x] Scales with FAISS**
  - Approach: Two-tower neural network trained with InfoNCE loss
  - Advantages: SGD parallelizes on GPUs; 6-12h retraining affordable; real-time features at serving time; non-linear learning
  - User tower computes embeddings at serving time using current features (watch history, demographics)
  - Handles preference changes immediately without retraining
  - Production status: Industry standard

**The key stability insight:**
```
User preferences: UNSTABLE (change hourly)
  -> Precomputation fails (becomes stale within hours)
  -> Solution: Frequent retraining (TTNN) or real-time features (TTNN at serving)

Video patterns: STABLE (remain consistent day-to-day)
  -> Precomputation works (remains valid for days)
  -> Solution: Daily/weekly refresh (item-based CF)

This explains the production mix:
  - TTNN (0.35): Personalization, handles preference changes via real-time features
  - Item-based CF (0.15): New users, stable patterns
  - Content-based (0.25): New videos (metadata-driven)
  - Popularity (0.15): Discovery
  - Social (0.10): Community signals
```

**Why multiple sources beat single source:**

TTNN alone:
  - Warm users: 65-70% recall [x]
  - New users: 15-20% recall [ ]
  - New videos: 30-40% recall [ ]
  - Average: 50% [ ]

Multiple sources:
  - Warm users: TTNN 65-70% [x]
  - New users: Item-CF + content + popularity 50-60% [x]
  - New videos: Content + popularity 40-50% [x]
  - Average: 65-75% [x]

**Interview answer (consolidated):**

"Four CF types exist, but only two scale to billions. Matrix factorization is elegant but batch-based (SVD/ALS) - too slow to train and you'd need hourly retraining for preference drift. User-based CF sounds like a fix (precompute + serve fast), but user preferences change hourly so precomputation stales within hours. If you retrain hourly to keep it fresh, you pay the same cost as TTNN but get worse results (linear vs non-linear).

> **SUPERSEDED (2026-12-07):** in this answer, "too slow to train" and the user-based "same cost" reasoning are corrected in the note above, and the blended average is about 65%, with 75% for warm users, not one 65-75% range (core 3.5, 6.4).

Item-based CF scales because video patterns are stable daily. Precompute co-occurrence, rank by count, serve in O(K). Works for new users.

TTNN scales because neural training parallelizes on GPUs. 6-12h retraining is affordable. Key insight: user embeddings are computed at serving time using real-time features (watch history, context). User preferences change -> watch history changes -> embedding recomputed at serving -> next request reflects change without retraining.

So production uses both: TTNN (0.35 weight) for personalization on warm users, item-based CF (0.15) for new users + exploration. Add content-based (0.25) for new videos, popularity (0.15) for discovery, social (0.10) for community. Blending gives 65-75% average recall vs 50% for TTNN alone."

**Status:** [x] Complete understanding; demonstrates deep knowledge of CF types, stability dynamics, architectural decisions

**Interview importance:** [CRITICAL] VERY HIGH (TTNN architecture), [CRITICAL] HIGH (item-based CF, stability dynamics), [INFO] MODERATE (matrix factorization context, user-based CF context)

*Context: Module 3.9 - Multiple Retrieval Sources; Section 3 capstone; Production system design*

---

*Last updated: 2026-08-31*
---

### 144. If IDs carry no information, how can collaborative filtering work?

> **Q:** I'm telling my teacher that it is just using user ID and Item ID to create a interaction matrix and do factorization to do retrieval. My teacher doubt about this because this didn't make sense at all, user ID almost carry no information, and you could also permute ID, and suddenly the remaining information is completely gone... if user ID 2 watched a ski video which is item ID 5, now a new item ID 20 is also skiing video, but only using ID number will not give us any relation between item ID 5 and Item ID 20.

Both halves of the objection are true and neither matters. CF does not use IDs as information; it
uses them as addresses. The information is the pattern of which cells are filled.

```
who watched item5:   { u2, u7, u19 }
who watched item20:  { u7, u19, u44 }
overlap:             { u7, u19 }   -> related, so predict u2 likes item20
```

No step uses the value of any ID.

Permutation destroys nothing. Relabelling is R -> P R Q, and if R ~ U V^T then
P R Q ~ (P U)(Q V)^T, so the embeddings permute the same way the rows did and the geometry is
identical. The property is equivariance, not invariance. Rename every city on a map and the map
still tells you which cities are close.

**The example given actually demonstrates cold start.** A NEW item 20 has an all-zero column, no
overlap, and CF produces nothing - correct, and a limitation for new items rather than all items.
After fifty interactions CF relates item 5 and item 20 without anyone labelling either as skiing.

**The sharpest form:** a neural two-tower model using only ID embeddings has exactly the same
problem, because an ID embedding is a lookup table learned from behaviour. The distinction is not
IDs versus neural but only-interaction-data versus interaction-data-plus-content-features. MF is
not limited because it uses IDs; it is limited because it uses only IDs.

**The positive case:** content similarity is limited to axes somebody encoded. CF finds whatever
axes exist in behaviour - items with no shared metadata appealing to the same audience,
complementary items that are nothing alike, taste clusters matching no category anyone would
create.

**Follow-up, user-based stated correctly:** if two users share many watched videos, a video one
watched and the other has not is a good recommendation for the second. That is user-based CF
exactly. The same logic transposed gives item-based CF, and item-based is what ships, because a
user's taste moves in hours while item co-watch patterns hold for days - so only the item version
can be precomputed.

*Source: core 3.4, The Objection That Always Comes Up*

---

*Last updated: 2026-09-03*
