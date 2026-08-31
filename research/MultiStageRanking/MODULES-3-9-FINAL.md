# Module 3.9: Multiple Retrieval Sources (Interview Importance Marked)

You now understand single-source retrieval. Now: why production systems use multiple retrieval sources and how to blend them.

---

## 🔴 The Problem: Single Source Has Blind Spots

Production retrieval models (hybrid TTNN):

**Strong at:** Users with rich history + content signals
  "User watched 500 videos, model has content features → learned preferences well"

**Weak at:** Cold-start
  1. New users (no history, limited demographics) → weak embeddings
  2. New videos (no interactions, but has content) → relies on content features only
  3. Niche categories (few interactions) → weak collaborative signal

**Result:** ~65-70% recall on warm data, 30-50% on cold-start items/users

**Without multiple sources, you miss entire user/item segments.**

---

## 🟡 Background: What is TTNN, Really?

**TTNN = Architecture (not inherently CF)**

Definition: Two separate neural towers producing user and item embeddings,
            scored by dot product or cosine similarity

TTNN is architecture-agnostic:
  - Can implement collaborative filtering
  - Can implement content-based filtering
  - Can implement hybrid (both)
  - Depends on: what you feed it + what you train it on

### When TTNN becomes CF (Collaborative Filtering):

```
Inputs: user_id (embedding lookup) + video_id (embedding lookup)
Training: interaction data (clicks, watches)
Objective: dot(user_emb, video_emb) high for clicked, low for others

Result: Learned embeddings encode collaborative signal
  "Users with similar click history end up near each other"
  "Videos clicked by same users end up near each other"

This is neural matrix factorization (generalization of classic CF)
```

### When TTNN becomes Hybrid (CF + Content-Based):

```
Inputs:
  User: user_id + age + country + device + watch_history
  Video: video_id + text_embedding + category + creator_id

Training: interaction data (clicks, watches)
Objective: same

Result: Two signals baked in:
  - Collaborative: learned from interaction patterns (users similar taste)
  - Content-based: from input features (category, text embedding)

This is HYBRID (what production systems actually deploy)
```

**Key insight:** Training objective makes it collaborative. Architecture is neutral.

---

## 🟡 Background: Collaborative Filtering (Paradigm)

CF is a recommendation principle:

**"Predict preferences from user-item interaction patterns"**
**"Users with similar click history have similar taste"**

Four implementations of CF (with scaling reality):

---

### Type 1: User-Based CF — ❌ Doesn't scale (Stability Problem)

**🟡 Interview likelihood:** Moderate (context for why item-based better)

**Approach:** Precompute top-K similar users, serve at query time

**Example:**
```
User_A and User_B both watched: [cooking, DIY, music]
User_B also watched: [sports]
→ Recommend sports to User_A

Implementation: Precompute user-user similarity matrix
  Offline: For each user, find top-K similar users
  Storage: 500M users × K similar users (K=1000) = 500B entries (~500GB)
  Serving: Lookup user_X's top-K similar users → get their videos
```

**Sounds practical (precompute daily, serve fast), BUT:**

### The Stability Problem (why precomputation doesn't work):

**User dynamics are UNSTABLE:**
```
Day 1: User_A watched [cooking, DIY]
       → Similar to user [B, C, D]
       → Precompute: User_A similar to [B, C, D]

Day 2: User_A watched new content [sports, music]
       → Similar to users [E, F, G] (different preference shift)
       → But precomputed similarity still says [B, C, D]
       → STALE (using yesterday's preferences)
```

**User_item interactions constantly changing:**
  - New users: millions per day (500M user base growing)
  - User preferences: change hourly (watch new content, follow new creators)
  - Similar users for any given user: become stale within hours

**To keep recommendations fresh:**
  Would need to recompute user similarities hourly
  → Cost equivalent to retraining TTNN
  → Defeats purpose of precomputation

**New user cold-start:**
  New user joins with no history
  → No similar users exist (need other methods)
  → System breaks for new users

**Scaling challenge:**
  - Offline: O(500M²) = huge computation
  - Online: Constant recomputation (hourly) → defeats precomputation advantage
  - Updates: Every new user joins, many existing users' similarities shift

**Production status:** ❌ Rarely used at billion-scale
  Not because storage is impossible, but because precomputation stales too fast

**Interview context:** "User-based CF sounds feasible (precompute + serve), but user preferences change hourly. Precomputed similarities become stale within hours. Would require hourly recomputation, which costs same as TTNN retraining. If paying that cost, TTNN learns better patterns."

---

### Type 2: Item-Based CF (with Top-K Ranking) — ✅ Scales (Stable Patterns)

**🔴 Interview likelihood:** HIGH (will be asked, especially vs TTNN)

**Approach:** Build item-item co-occurrence table, lookup and rank similar videos

### Example - Offline (Build co-occurrence table):

```
Dataset:
  User_A watched: [5-min pasta, recipe channel, cooking tips]
  User_B watched: [5-min pasta, 10-min risotto, recipe channel]
  User_C watched: [5-min pasta, cooking tips, diet recipes]

Co-occurrence analysis (for "5-min pasta"):
  "Recipe channel": watched with "5-min pasta" by User_A, User_B, User_C = count 3
  "Cooking tips": watched with "5-min pasta" by User_A, User_C = count 2
  "10-min risotto": watched with "5-min pasta" by User_B = count 1
  "Diet recipes": watched with "5-min pasta" by User_C = count 1

Stored co-occurrence table:
  "5-min pasta" → [(Recipe channel, count=3),
                   (Cooking tips, count=2),
                   (10-min risotto, count=1),
                   (Diet recipes, count=1)]
```

### Example - Online (Lookup and rank at serving):

```
User_D just watched: "5-min pasta"

Step 1: Lookup co-occurrence table
  Find all videos related to "5-min pasta"
  Get: [(Recipe channel, 3), (Cooking tips, 2), (10-min risotto, 1), (Diet recipes, 1)]

Step 2: Rank by co-occurrence count (strength of signal)
  Higher count = more users co-watched = stronger signal
  Ranked: [(Recipe channel, 3), (Cooking tips, 2), (10-min risotto, 1), (Diet recipes, 1)]

Step 3: Return top-K (e.g., K=2)
  Top-2 recommendations: [Recipe channel, Cooking tips]

  Why not 10-min risotto?
    count=1 (only User_B co-watched with 5-min pasta)
    → Weak signal, falls outside top-K
    → Would be included if K=3 or higher

Result:
  If K=2: Recommend [Recipe channel, Cooking tips]
  If K=4: Recommend [Recipe channel, Cooking tips, 10-min risotto, Diet recipes]
```

**Implementation:** Pre-computed lookup table + ranking by count
**Complexity:** O(items²) but SPARSE
  3B videos, but most pairs never co-occur
  Practical storage: ~50GB (compressible)
  Lookup & rank: O(K) where K typically 50-100

### Why Precomputation Works for Items (Stability):

**Item dynamics are STABLE:**
```
Day 1: "5-min pasta" co-watched with [recipe channel (3), cooking tips (2)]
       → Precompute table

Day 2: More users watch "5-min pasta" with same videos
       → Co-occurrence counts increase: [recipe channel (5), cooking tips (3)]
       → Pattern stable and growing
       → Precomputed table from Day 1 still mostly correct

Week later: Pattern still holds
       → Recommendation still good (recommendations improve, don't degrade)
```

**Video catalog changes slowly:**
  - New videos: ~100k per day (but 3B catalog total)
  - Videos rarely removed
  - Video characteristics stable (duration, category, creator don't change)
  - Co-occurrence patterns: stable and accumulate over time

**Recomputation needs are infrequent:**
  Daily/weekly refresh sufficient (captures new co-occurrence patterns)
  Not hourly (unlike users)

**Scaling advantage:**
  - Precompute offline (one-time, parallelizable)
  - Lookup and rank extremely fast (table lookup + sort)
  - No neural network training needed

**Why ranking by count?**
  - High count = strong co-visitation signal (confident recommendation)
  - Low count = weak signal (single user, might be noise)
  - Filtering by strength ensures quality candidates

**Cold-start handling:**
  - New user: just lookup their recent video → instant recommendation
  - New video: won't be in table immediately, but content-based + popularity handle it

**Strength:** Simple, scales well, stable patterns, complements TTNN
**Weakness:** Fixed offline (can't adapt mid-day), new videos not in table initially

**Production tuning:**
  - K=50-100 (typical retrieval candidate count)
  - Adjust K based on coverage needs
  - Recompute daily/weekly (sufficient for stable patterns)
  - Combine with other sources for better recall

**Production status:** ✅ Used in production (item-to-item retrieval)

**Interview context:** "Item-based CF scales because video co-occurrence patterns are stable. Users' preferences change hourly, but videos watched together remain similar day-to-day. Precomputation works for items but fails for users. Daily refresh sufficient for items; user-based would need hourly updates (equivalent to TTNN cost)."

---

### Type 3: Matrix Factorization CF — ❌ Doesn't scale

**🟡 Interview likelihood:** MODERATE (context for evolution to TTNN)

**Historical context:** Classic CF approach before neural methods

**Interpretation:** OLD VERSION OF TTNN
  MF: Simple linear decomposition of user-item matrix
  TTNN: Neural generalization of MF (learns non-linear patterns)

**Approach:** Factorize user-video matrix into latent factors

**Example:**
```
Dataset:
      Cooking  DIY  Sports  Music
User_A   1      1     0      1
User_B   1      1     1      0
User_C   0      0     1      1

Factorize into factors:
  User_A factor: [high_cooking, high_DIY, low_sports, high_music]
  User_B factor: [high_cooking, high_DIY, high_sports, low_music]
  Cooking video factor: [high_cooking, low_DIY, ...]

Predict missing (User_C, Cooking):
  dot(user_C_factor, cooking_factor) = low × high + ... = low score
  → Predict: won't click
```

**Implementation:** SVD, alternating least squares (ALS), gradient descent
**Complexity:** O(users × items × factors)
  500M users × 3B videos × 50 factors = 75 trillion operations

**Scaling challenges:**
  - Training: Slow convergence (SVD, ALS both slow)
  - Storage: 500M × 50 dims + 3B × 50 dims = huge
  - Updates: Hard to incrementally add new users/videos
  - Retraining: Can't retrain frequently (too slow)
  - Stale factors: User factors become outdated (like user-based CF)
  - Flexibility: Linear decomposition, can't learn non-linear patterns

**Why TTNN is better:**
  - Neural training parallelizes efficiently
  - Can learn non-linear relationships
  - FAISS indexing handles 3B items
  - 6-12h retraining is affordable
  - Handles user preference changes well

**Production status:** ❌ Superseded; rarely used at modern scale

**Interview likelihood & depth:**

🔴 Question: "Have you heard of matrix factorization?"
  Answer: "Yes, it's a classic CF approach. Decomposes user-item matrix into latent factors. Elegant but doesn't scale—O(users × items) is too slow for billions, convergence is slow, and you'd need hourly retraining. TTNN is the modern version—it uses neural networks to learn embeddings, which parallelizes better and can learn non-linear patterns."

⚪ Question: "Implement SVD algorithm"
  Answer: NOT ASKED. If it somehow comes up, just say "I'm familiar with the concept but would refer to libraries for implementation."

🟡 Question: "Why did you move to TTNN from matrix factorization?"
  Answer: "Scaling. MF doesn't scale to billions of users/items. TTNN with FAISS-based indexing scales efficiently. TTNN also learns non-linear patterns better than linear decomposition, and can be retrained every 6-12 hours affordably with modern hardware."

**Interview context:** "Classic approach (elegant, but old). Modern systems use TTNN instead. Know the conceptual difference; don't need implementation details."

---

### Type 4: TTNN (Neural CF) — ✅ Scales with FAISS (Modern Standard)

**🔴 Interview likelihood:** VERY HIGH (core to your retrieval system)

**Modern approach:** Neural generalization of matrix factorization

**Approach:** Learn user and video embeddings from interaction patterns

**Example:**
```
Training:
  (User_A, cooking) clicked → dot(user_A_emb, cooking_emb) push HIGH
  (User_A, sports) didn't click → dot(user_A_emb, sports_emb) push LOW

After training:
  user_A_emb ≈ [cooking-preference, DIY-preference, music-preference]
  cooking_emb ≈ [quick-cooking, popular-signal, ...]

At serving:
  User_D query → user_D_emb
  FAISS search: Find top-100 videos most similar to user_D_emb
  Return candidates to ranking
```

**Implementation:** Neural network + gradient descent + FAISS indexing
**Complexity:** O(interactions × embedding_dim) training
  100M interactions × 64-dim = manageable

**Scaling advantage:**
  - FAISS + ANN indexing: O(log N) with 50ms latency for 3B items
  - Embeddings compact: 64-dim per user/video
  - Retrainable: Every 6-12 hours online (affordable, unlike MF)
  - Scales to billions with modern indexing
  - Learns non-linear patterns (vs MF's linear)

**Why TTNN works despite needing frequent retraining:**
  - Neural training parallelizes efficiently (GPUs)
  - FAISS index updates are fast (rebuild in background)
  - Learning rate + regularization handle user preference shifts
  - Better at capturing complex patterns than simpler methods
  - 6-12h retraining is affordable with modern hardware

**Strength:** Learns complex patterns, scales huge, modern standard, handles preference changes
**Weakness:** Requires active training/retraining (but affordable)

**Production status:** ✅ Industry standard (YouTube, TikTok, Meta, etc.)

**Interview likelihood & depth:**

🔴 Question: "How do you train retrieval embeddings?"
  Answer: "We use a two-tower neural network trained with InfoNCE loss on interaction data. Users with similar click patterns learn similar embeddings; videos watched together end up nearby. We retrain every 6-12 hours to capture preference changes. Embeddings feed into FAISS for fast ANN search at serving time."

🔴 Question: "Why TTNN over matrix factorization?"
  Answer: "TTNN is a neural generalization of MF. MF learns linear latent factors via SVD/ALS, which is slow and doesn't parallelize. TTNN uses neural networks, which train efficiently on GPUs. FAISS-based indexing handles 3B items in 50ms. We retrain every 6-12 hours (affordable with GPUs), vs MF which would be prohibitively slow. TTNN also learns non-linear patterns better."

🟡 Question: "How do you handle user preference drift in TTNN?"
  Answer: "We retrain every 6-12 hours on fresh interaction data. InfoNCE loss ensures new preferences (new clicked videos) update user embeddings quickly. FAISS index rebuilds in parallel, so serving isn't impacted. Separate item-based CF handles new users without embeddings."

**Interview context:** "This IS your retrieval system. Know it deeply. Be ready to explain training, scaling, tradeoffs vs alternatives."

---

## 🔴 Summary: Which CF Types Scale and Why?

| Type | Scaling | Why | Stability | Precomp Works? | Interview Importance | Production Status |
|---|---|---|---|---|---|---|
| **User-Based** | ❌ O(users²) | Needs hourly retraining (unstable) | UNSTABLE (hours) | ❌ No | 🟡 Context | Rarely used |
| **Item-Based** | ✅ O(items²) sparse | Video patterns stable, daily updates sufficient | STABLE (days) | ✅ Yes | 🔴 HIGH | Used (backup) |
| **Matrix Factorization** | ❌ O(users×items) | Slow training, stale factors, can't learn non-linear | UNSTABLE (hours) | ❌ No | 🟡 Context | Superseded |
| **TTNN + FAISS** | ✅ O(log N) ANN | Fast neural training, affordable 6-12h retraining, learns non-linear | STABLE with updates | ✅ Every 6-12h | 🔴 VERY HIGH | Standard |

**Key insights:**
- ✅ Item-based: Precomputation works (stable patterns)
- ✅ TTNN: Frequent retraining works (fast + affordable)
- ❌ User-based & MF: Precomputation fails (need hourly updates, too expensive)

---

## 🔴 Three Retrieval Source Categories (Production)

### Category 1: Collaborative Filtering Sources (Production-Viable)

#### 1a. TTNN Neural CF (Hybrid) — 🔴 INTERVIEW-CRITICAL

```
Input: User/video IDs + content/context features
Training: interaction data (clicks, watches), retrained every 6-12 hours
Output: Personalized candidates via learned embeddings
Scaling: ✅ FAISS + ANN indexing handles billions
Stability: ✅ Frequent retraining keeps up with preference changes
Strength: Learned preferences + some cold-start (from content features)
Weakness: Weak on pure cold-start (new users, new videos)
Weight: 0.35
```

#### 1b. Item-to-Item CF (Co-Occurrence, Top-K Ranked) — 🟡 INTERVIEW-MODERATE

```
Input: User's recent videos
Method:
  1. Pre-compute co-occurrence table (daily/weekly)
  2. Lookup related videos
  3. Rank by co-occurrence count (strength)
  4. Return top-K

Output: Similar videos (built from stable co-visitation patterns)
Scaling: ✅ Sparse table, ~50GB, O(K) lookup + rank
Stability: ✅ Video patterns stable; precomputation daily/weekly sufficient
Strength: Works for new users (no embeddings needed), simple, stable
Weakness: Fixed offline (can't adapt mid-day), new videos not in table initially
Weight: 0.15
```

**Why both in production?**
  - TTNN: Best when users have history, handles preference changes (65-70% recall)
  - Item-to-Item: Best for new users, simpler + more stable (50-60% recall)
  - Combined: Broader coverage than either alone

**Why NOT user-based or matrix factorization?**
  - User-based: Precomputation fails (user preferences change hourly, would need hourly updates)
  - Matrix factorization: Too slow to train (old version of TTNN), would need hourly retraining like user-based
  - If paying cost of hourly updates, TTNN better (learns non-linear, parallelizes well)

---

### Category 2: Content-Based Sources

#### 2a. Content-Based Retrieval — 🟡 INTERVIEW-MODERATE

```
Input: Video metadata (title, category, text embedding, thumbnail)
Output: Videos similar by content
Scaling: ✅ Simple feature matching, scales well
Stability: ✅ Video metadata stable
Strength: Works for new videos (zero interactions, but has metadata)
Weakness: Can't learn user preferences (behavioral patterns invisible)
Weight: 0.25

Why needed?
  - New videos have metadata but no interactions (CF can't score)
  - Avoids cold-start trap for new content
```

---

### Category 3: Discovery/Exploration Sources

#### 3a. Popularity/Trending — 🟡 INTERVIEW-LOW

```
Input: View counts, trending rank (region-specific, time-specific)
Output: Popular/trending videos
Scaling: ✅ Simple aggregation, scales well
Stability: ✅ Trends update continuously
Strength: Discover what's hot
Weakness: Herd behavior (popular ≠ personalized)
Weight: 0.15
```

#### 3b. Social Graph — ⚪ INTERVIEW-LOW

```
Input: Videos from creators you follow
Output: Videos from subscribed channels
Scaling: ✅ Graph lookup, manageable
Stability: ✅ Social graphs change slowly
Strength: Social discovery
Weakness: Echo chamber (narrow your tastes)
Weight: 0.10
```

---

## 🔴 Why Multiple Sources Beat Single Source

**TTNN Hybrid (CF + content) alone:**
```
Warm users: 65-70% recall ✅
New users: 15-20% recall ❌ (weak embeddings from limited features)
New videos: 30-40% recall ❌ (relies only on content features)
Average: 50% recall ❌
```

**Multiple sources blended:**
```
Warm users: TTNN dominates (65-70%) ✅
New users: Item-to-item CF + content + popularity (50-60%) ✅
New videos: Content + popularity + social (40-50%) ✅
Average: 65-75% recall ✅
```

**Plus:** Diversity (discovery sources prevent filter bubble)

---

## 🔴 Blending: Weighted Ensemble

Combine sources with learned weights:

```
Candidate score = 0.35 × score_TTNN_hybrid
                + 0.15 × score_itemToItem_CF
                + 0.25 × score_content
                + 0.15 × score_popularity
                + 0.10 × score_social

Get top-100 candidates by blended score
Send to ranking stage
```

---

## 🟡 Solving Cold-Start

### New user (no history):

```
TTNN: Weak (no collaborative signal from history)
Item-to-Item CF: Can't use (no history to look up)
Content: ✅ Works (metadata drives recommendations)
Popularity: ✅ Works (trending videos)
Social: ❌ No social graph yet

Strategy: Content + popularity carry new user
  As user engages → history accumulates
  Gradually increase TTNN weight in blending
  Once enough history → TTNN dominates
```

### New video (no interactions):

```
TTNN: Can't compute collaborative signal (zero interactions)
Item-to-Item CF: Can't use (not in co-occurrence table)
Content: ✅ Works (title, category, text embedding ready)
Popularity: ✅ Works (if trending)
Social: Partial (if creator has followers)

Strategy: Content + popularity surface new video
  Ranking stage filters (quality modeling)
  As interactions arrive → TTNN can score it
  Eventually: TTNN + CF take over for this video
```

---

## 🔴 Key Distinction: Architecture vs Paradigm

```
TTNN = Architecture (two towers, dot product scoring)
  - NOT inherently collaborative filtering
  - Depends on training data + features

CF = Paradigm (use interaction patterns)
  - Can be implemented multiple ways
  - Item-to-item, matrix factorization, neural, etc.
  - But only item-to-item (stable) and neural (affordable retraining) scale to billions
```

**TTNN trained on interactions + IDs only**
  = Neural collaborative filtering ✅ (modern MF)

**TTNN trained on interactions + content/context features**
  = Hybrid (CF + content-based) ✅ ← Production reality

**TTNN trained on content similarity (not interactions)**
  = Content-based retrieval (NOT CF) ⚠️

---

## 🟢 Interview Framing

### 🔴 Q: "How do you train retrieval at scale?" (WILL BE ASKED)

**Answer:**

> We use a two-tower neural network trained with InfoNCE loss on interaction data. User tower learns from user history + features; video tower learns from video metadata. Dot product of their embeddings predicts interaction likelihood. We retrain every 6-12 hours to capture preference changes. Embeddings feed into FAISS (hierarchical ANN) for fast candidate retrieval in 50ms.

---

### 🔴 Q: "Why TTNN? What about matrix factorization or user-based CF?" (LIKELY)

**Answer:**

> Matrix factorization is elegant but doesn't scale—O(users × items) is prohibitive for 500M users and 3B videos. Training is slow and you'd need hourly retraining like user-based CF. TTNN is the neural generalization of MF. Neural training parallelizes on GPUs, FAISS handles billions efficiently, and 6-12h retraining is affordable. Item-based CF works well for cold-start (stable patterns), so we use both: TTNN for personalization, item-based for new users.

---

### 🟡 Q: "How do you handle new users and new videos?" (MODERATELY LIKELY)

**Answer:**

> New users: TTNN embeddings are weak without history, so we rely on content-based + popularity initially. As they interact, we gradually increase TTNN weight. New videos: no interactions, so no TTNN score. Content-based retrieval kicks in (uses metadata), combined with popularity. As videos get clicks, TTNN learns their embeddings and takes over. This hybrid approach maximizes coverage across all user/item segments.

---

### 🟡 Q: "How do you decide the weights in blending?" (MODERATELY LIKELY)

**Answer:**

> A/B testing. We measure impact on CTR, watch time, retention, and diversity. TTNN typically 0.35 because it's most predictive for users with history. Item-based CF 0.15 (handles new users). Content 0.25 (handles new videos). Popularity and social for discovery. Weights shift quarterly as user behavior and content distribution change.

---

### 🟡 Q: "What's matrix factorization?" (POSSIBLE CONTEXT QUESTION)

**Answer:**

> It's a classic collaborative filtering approach—decomposes the user-item matrix into latent user and item factors. Elegant mathematically, but doesn't scale. O(users × items) training is slow, convergence is hard, and it struggles with user preference drift. TTNN replaced it because neural networks parallelize better, FAISS can index billions, and we can afford 6-12h retraining.

---

## 🟢 Summary for Interview

| Topic | Importance | What to Know | Depth Expected |
|---|---|---|---|
| **CF paradigm** | 🔴 High | "Uses interaction patterns to find similar users/items" | Conceptual |
| **TTNN (Neural CF)** | 🔴 VERY HIGH | Architecture, training, FAISS integration, why 6-12h retraining works | Deep understanding |
| **Item-based CF** | 🔴 High | Stable patterns enable daily precomputation; complement TTNN for new users | Design-level |
| **Stability difference** | 🔴 High | Why user-based needs hourly updates (unstable); why item-based needs daily (stable) | Design-level |
| **Matrix factorization** | 🟡 Moderate | Old version of TTNN; doesn't scale; know why TTNN better | Conceptual + context |
| **User-based CF** | 🟡 Moderate | Know it doesn't work at scale (stale); context for alternatives | Conceptual |
| **Multiple sources** | 🔴 High | Why single source has blind spots; how blending improves recall | Deep understanding |
| **Cold-start** | 🔴 High | Content + popularity for new items; gradual TTNN ramp for new users | Design-level |
| **Weight tuning** | 🟡 Moderate | A/B testing; metrics to measure (CTR, watch time, retention, diversity) | Conceptual |

---

✅ **Section 3 (Retrieval, Modules 3.1-3.9) complete with interview precision.**
