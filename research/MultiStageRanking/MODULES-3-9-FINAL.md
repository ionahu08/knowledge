# Module 3.9: Multiple Retrieval Sources (Final Corrected Version)

You now understand single-source retrieval. Now: **why production systems use multiple retrieval sources and how to blend them**.

---

## 🔴 The Problem: Single Source Has Blind Spots

Production retrieval models (hybrid TTNN):

```
Strong at: Users with rich history + content signals
  "User watched 500 videos, model has content features → learned preferences well"
  
Weak at: Cold-start
  1. New users (no history, limited demographics) → weak embeddings
  2. New videos (no interactions, but has content) → relies on content features only
  3. Niche categories (few interactions) → weak collaborative signal
  
Result: ~65-70% recall on warm data, 30-50% on cold-start items/users
```

**Without multiple sources, you miss entire user/item segments.**

---

## 🟡 Background: What is TTNN, Really?

**TTNN = Architecture (not inherently CF)**

```
Definition: Two separate neural towers producing user and item embeddings,
            scored by dot product or cosine similarity

TTNN is architecture-agnostic:
  - Can implement collaborative filtering (if trained on interactions only)
  - Can implement content-based filtering (if trained on content similarity)
  - Can implement hybrid (both) (if trained on interactions + with side features)
  - Depends on: what you feed it + what you train it on + training objective
```

---

## 🔴 THE PRECISE HIERARCHY: MF → Neural CF → Industrial TTNN

**This is the clean mental model for interviews.**

### **Level 1: Matrix Factorization (MF) — Simplest Two-Tower**

```
Definition: Two-tower with NO hidden layers, ID-only inputs

Architecture:
  User tower: user_id → embedding lookup → output (no MLP)
  Item tower: item_id → embedding lookup → output (no MLP)
  Scoring: dot(user_embedding, item_embedding)
  
Equivalence: This IS matrix decomposition
  Embedding tables = U matrix (users) and V matrix (items)
  Lookup = selecting one row from U or V
  Training objective: pointwise regression (ALS, squared loss)

Information source: ONLY from user-item co-occurrence matrix (pure CF)

Training differences vs modern TTNN:
  - MF: pointwise regression (predict individual interaction scores)
  - Modern TTNN: in-batch sampled softmax (ranking objective: put positives before negatives)

Scaling:
  Complexity: O(users × items × factors)
  Convergence: Slow (ALS or SVD expensive)
  Retraining: Can't do hourly (too slow)
  Result: Doesn't scale to billions

Interview answer: "MF is the simplest two-tower—just embedding lookup, no nonlinearity. 
Equivalent to matrix decomposition. Doesn't scale because O(users×items) training is prohibitive."
```

### **Level 2: Neural Collaborative Filtering (Neural CF) — Two-Tower with MLP**

```
Definition: Two-tower with hidden layers (MLP), but still ID-only inputs

Architecture:
  User tower: user_id → embedding lookup → MLP layers → output
  Item tower: item_id → embedding lookup → MLP layers → output
  Scoring: dot(user_embedding, item_embedding) or learned similarity
  
Key difference from MF: MLP layers after embeddings enable non-linear learning

Information source: ONLY from user-item co-occurrence matrix (still pure CF)
  But can learn non-linear interaction patterns that MF can't capture

Training objective: in-batch sampled softmax (ranking: put positives before negatives)
  More expressive than MF's pointwise regression

Scaling: Better than MF (MLP compresses information) but still O(users × items) training

This is an intermediate step: still pure CF (no content features), 
but neural networks enable expressiveness MF couldn't achieve.
```

### **Level 3: Industrial TTNN / Hybrid — Two-Tower with Features**

```
Definition: Two-tower with hidden layers AND side features (content + context)

Architecture:
  User tower: user_id + features (watch_history, demographics, device) 
              → embedding → MLP → output
  Item tower: item_id + features (content_emb, category, creator_id, text) 
              → embedding → MLP → output
  Scoring: dot(user_embedding, item_embedding) [L2-normalized for cosine]
  
Information sources: 
  1. User-item co-occurrence (collaborative signal)
  2. User/item features (content and context signals)
  → This is HYBRID, not pure CF

Training objective: in-batch sampled softmax (ranking objective, InfoNCE-like)
  Loss: -log(exp(dot(pos)/T) / sum_j(exp(dot(j)/T)))
  Temperature: controls gradient sharpness

Key advantages:
  - Non-linear learning (like Neural CF)
  - Side features enable cold-start (new items have metadata)
  - Parallelizes on GPUs (unlike MF's ALS)
  - FAISS handles 3B items in 50ms (with ANN indexing)
  - Can retrain every 6-12 hours affordably

Scaling: Excellent
  Training: O(interactions × embedding_dim) = parallelizable
  Inference: O(log N) with FAISS ANN
  Retraining: 6-12 hours affordable

This is production-standard (YouTube, TikTok, Meta, etc.)
```

---

## 🔴 Summary: The Generalization Chain

```
MF (Linear, ID-only, pointwise regression)
  ↓ Add MLP (non-linear, still ID-only, ranking loss)
Neural CF (Non-linear, ID-only, pure CF)
  ↓ Add side features (non-linear, hybrid, ranking loss)
Industrial TTNN (Non-linear, hybrid, production-ready)

Each step:
- Adds expressiveness (linear → non-linear)
- Broadens information (ID-only → + features)
- Improves training objective (pointwise → ranking)
- Better handles scale and cold-start
```

---

## 🔴 Why User-Based CF Doesn't Scale (Stability Problem)

```
Approach: Precompute top-K similar users, serve at query time

Problem: USER DYNAMICS ARE UNSTABLE

User preferences change hourly:
  Day 1: User_A watched [cooking, DIY]
         → Precompute: User_A similar to users [B, C, D]
  
  Day 2: User_A watched [sports, music] (preferences shifted)
         → User_A should be similar to users [E, F, G]
         → But precomputed says [B, C, D] — STALE

To keep fresh: Would need hourly recomputation
  Cost = cost of hourly TTNN retraining
  If paying that cost anyway, TTNN better (learns non-linear patterns)

New user problem: New users have no similar users → breaks cold-start

Result: Precomputation fails for users (unlike items)
```

---

## ✅ Why Item-Based CF Scales (Stability Solution)

```
Approach: Precompute item-item co-occurrence table, lookup at serving

Advantage: ITEM DYNAMICS ARE STABLE

Video patterns stable across days:
  Day 1: "5-min pasta" often co-watched with "recipe channel" (3 users)
  Day 2: Same pattern holds (maybe increased to 5 users)
  → Precomputed table from Day 1 still mostly correct

Video catalog changes slowly:
  - New videos: ~100k/day (but 3B catalog total)
  - Videos rarely removed or change metadata
  - Co-occurrence patterns accumulate and stabilize

Recomputation infrequent: Daily/weekly refresh sufficient
  Not hourly (unlike user-based)

Cold-start for new users: Just lookup their recent video → instant recommendation
  (vs user-based CF which breaks for new users)

Result: Precomputation works for items
```

---

## 🔴 Interview Hierarchy Answer

**Clean answer when asked "How does TTNN relate to matrix factorization?"**

> "Two-tower is a family of architectures with three main levels:
> 
> First, matrix factorization—the simplest form. Just user_id → embedding lookup and item_id → embedding lookup, then dot product. No hidden layers. Equivalent to decomposing the user-item matrix. Doesn't scale—O(users × items) training is prohibitive.
> 
> Second, neural collaborative filtering. Same inputs (ID-only), but add MLP layers after embeddings. Now it can learn non-linear patterns, but still pure CF (only from co-occurrence). Trains faster than MF but still faces scaling issues.
> 
> Third, production TTNN. Add side features—user demographics, watch history, item content embeddings, category, creator. Now it's hybrid (CF + content-based). Use in-batch sampled softmax (ranking loss, not pointwise regression). Train on GPUs (parallelizable, unlike MF's ALS). Use FAISS-based indexing for 3B items in 50ms. Retrain every 6-12 hours (affordable). Handles cold-start via content features.
> 
> So MF is TTNN with the most constraints removed one by one to handle scale and cold-start."

---

## 🔴 Multiple Retrieval Sources (Production Reality)

**Category 1: Collaborative Filtering Sources**

```
1a. TTNN Neural CF (Hybrid) — 🔴 CRITICAL
  Input: User/video IDs + content/context features
  Training: in-batch sampled softmax on interactions, 6-12h retraining
  Output: Personalized candidates via learned embeddings
  Scaling: ✅ FAISS + ANN, billions of items, 50ms latency
  Strength: Learns preferences, handles cold-start via features
  Weight: 0.35

1b. Item-to-Item CF (Stable Precomputation) — 🔴 CRITICAL
  Input: User's recent videos
  Method: Pre-compute co-occurrence table daily, lookup + rank by count
  Output: Similar videos from stable patterns
  Scaling: ✅ ~50GB sparse table, O(1) lookup
  Stability: ✅ Daily precomputation sufficient (patterns stable)
  Strength: Works for new users, simple, stable
  Weight: 0.15

Why both?
  - TTNN: Best for users with history, handles preference changes (65-70% recall)
  - Item-to-Item: Best for new users, requires no embeddings, stable (50-60% recall)
  - Combined: Covers all segments

Why NOT user-based or pure MF?
  - User-based: Needs hourly updates (unstable patterns) → same cost as TTNN, but worse results
  - Matrix factorization: Too slow to train, can't do hourly retraining affordably
```

**Category 2: Content-Based Sources**

```
2a. Content-Based Retrieval — 🟡 MODERATE
  Input: Video metadata (title, category, text embedding, thumbnail)
  Output: Videos similar by content (no interaction history needed)
  Scaling: ✅ Simple feature matching
  Strength: Handles new videos (zero interactions but has metadata)
  Weight: 0.25
```

**Category 3: Discovery Sources**

```
3a. Popularity/Trending — 🟡 LOW
  Weight: 0.15

3b. Social Graph — ⚪ LOW
  Weight: 0.10
```

---

## 🔴 Why Multiple Sources Beat Single Source

```
TTNN Hybrid alone:
  Warm users: 65-70% recall ✅
  New users: 15-20% recall ❌ (weak features)
  New videos: 30-40% recall ❌ (no interactions yet)
  Average: 50% ❌

Multiple sources:
  Warm users: TTNN (65-70%) ✅
  New users: Item-CF + content + popularity (50-60%) ✅
  New videos: Content + popularity (40-50%) ✅
  Average: 65-75% ✅
```

---

## 🔴 Blending: Weighted Ensemble

```
Score = 0.35×TTNN + 0.15×item_CF + 0.25×content + 0.15×popularity + 0.10×social

Tune via A/B testing on: CTR, watch time, retention, diversity
```

---

## Summary for Interview

| Topic | Importance | Know | Depth |
|---|---|---|---|
| **Two-tower hierarchy** | 🔴 CRITICAL | MF = simplest; Neural CF = + MLP; Industrial = + features | How they differ |
| **MF vs TTNN** | 🔴 CRITICAL | MF: O(users×items), slow; TTNN: O(interactions), fast, FAISS | Why TTNN won |
| **Training objectives** | 🟡 MODERATE | MF: pointwise regression; TTNN: ranking (in-batch softmax) | Conceptual |
| **Stability dynamics** | 🔴 CRITICAL | Users unstable (hourly); items stable (daily) → explains source choice | Design reasoning |
| **Item-based CF** | 🔴 HIGH | Precomputation works (stable patterns), complements TTNN | How it works |
| **Multiple sources** | 🔴 CRITICAL | Why single source insufficient; cold-start handling | System design |
| **Cold-start** | 🔴 CRITICAL | Content + popularity for new; TTNN weight increases with history | Practical |

---

**Section 3 (Retrieval, Modules 3.1-3.9) is now complete with the correct hierarchy.**
