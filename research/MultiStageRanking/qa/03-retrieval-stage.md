# Q&A: Part 3 - Retrieval Stage

**Topics covered:** Purpose, architecture, training, inference, evaluation

**Purpose:** Append-only record of questions from Part 3 modules.

---

## Q&A Entries (Chronological)

### 50. Module 3.1: Vector Search Latency Bottleneck

> **Q:** What are the main sources of latency in retrieval? Where does time get spent going from user request to 100 candidates?

**User's first answer:** Ranking/scoring individual pairs is slowest; fetching features also takes time; network latency.

**Clarified answer:** User was thinking about inference costs, but missed the critical bottleneck—**vector search**.

**The real problem:**
```
You have: user embedding (1 vector), 3B video embeddings (3B vectors)
Naive search: compare user to all 3B videos
Cost: 3B × 64 multiplications = 192B operations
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

**Key insight:** Vector search is the architectural bottleneck, not inference or features.

**Status:** ✅ Clarified; user now understands scale constraint

*Context: Module 3.1 - Candidate Generation Problem*

---

### 51. Module 3.1: FAISS Rebuild Frequency

> **Q:** If features update continuously in production, how often should you rebuild the FAISS index? What's the tradeoff?

**User's first answer:** Every several hours. Tradeoff between freshness and rebuild cost.

**Critical clarification:** FAISS rebuild frequency is **not independent**—it's **locked to model retraining**.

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

**Why "several hours" is correct:** Not arbitrary; determined by model retraining necessity.

**Status:** ✅ Clarified; user understands architectural coupling

*Context: Module 3.1 - FAISS and retrieval pipeline integration*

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
- More negatives → sharper softmax needed (lower T) to focus on hard negatives
- Fewer negatives → softer softmax okay (higher T)
- **Temperature becomes essential knob** because task structure is fluid

**Practical impact:**
- Cross-entropy: "Tune learning rate for gradient flow"
- InfoNCE: "Tune temperature for batch-dependent gradient sharpness"

**Status:** ✅ Clarified; temperature is same mechanism, different importance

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

**Status:** ✅ Correct; deepened with out-of-distribution insight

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

**Interview answer:** "For production, we average the embeddings of recent videos—it's fast and captures user preference without sequence complexity. In research, we tested LSTM-based approaches for order awareness, but the latency-to-accuracy tradeoff wasn't worth it at 200-300ms budget."

**Status:** ✅ Explained; practical guidance provided

*Context: Module 3.2 - User tower feature representation*

### 56. Module 3.4: Vector Similarity Metrics & L2 Normalization

> **Q:** You have 500M user + 3B video embeddings. How do you compute similarity in FAISS? Use raw dot product, L2-normalize first, or cosine similarity in FAISS?

**User's answer:** B (L2-normalize all embeddings first).

**Why:** Same semantic effect as cosine similarity (direction focus), but dot product on normalized vectors is fast at query time. Pay once in preprocessing (1 hour), save billions of times at query (microseconds per lookup).

**Complete understanding:**

Three similarity approaches:
```
1. Dot product: sum(u*v) — fastest, unbounded, magnitude-dependent
2. Cosine similarity: dot(u,v) / (||u|| * ||v||) — medium cost, bounded [-1,1], direction-focused
3. L2 distance: sqrt(sum((u-v)^2)) — slowest, rare in retrieval, magnitude-dependent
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

Example: User_A and User_B have same preferences but embeddings scaled 2×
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

**Status:** ✅ Explained; user understands tradeoff and semantic reasoning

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

**Interview answer:** "L2 distance applies when spatial proximity matters (clustering, anomaly detection). For retrieval, we use cosine similarity or normalized dot product—we care about preference direction, not Euclidean distance in embedding space."

**Status:** ✅ Clarified; L2 distance context understood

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
User_B: [0.2, -0.4, 0.6] (magnitude = 0.748, exactly 2× User_A)

Semantically: User_B has identical preferences to User_A
  Both like cooking (positive 1st dim)
  Both dislike sports (negative 2nd dim)
  Both like music (positive 3rd dim)

L2 distance: 0.535 (says they're far apart — WRONG)
Cosine similarity: 1.0 (says they're identical — CORRECT)

Why different? L2 penalizes magnitude; cosine normalizes it away
```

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

**Status:** ✅ Clarified; user understands direction = semantic meaning, magnitude = noise

*Context: Module 3.4 - Deep understanding of why similarity metrics work*

---

### 55. Module 3.3: Text/Image Encoders Deep-Dive (Pending)

> **Q:** How do BERT, ResNet, CLIP-Text, and CLIP-Image compare? Which should I use when? What are the tradeoffs?

**Status:** 🚧 **PENDING DEEP-DIVE** (User needs this for interview prep)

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
7. **Integration:** Project 512/2048 → 64-dim, latency implications at scale

**Resume context:** You used CLIP → be ready to explain:
- Why you chose CLIP over BERT/ResNet
- How you integrated it into your system
- Tradeoffs you discovered (accuracy vs latency)
- A/B test results if you have them

**Plan:** After Section 3 complete (Modules 3.1-3.9), consolidate a dedicated deep-dive comparing these encoders.

**Related:** Q54 (feature representation, touch on encodings)

*Context: Module 3.3 - Feature embeddings; Resume interview prep*

---

*Last updated: 2026-08-30*
