# Core Knowledge: Section 3 - Retrieval Stage (Modules 3.1-3.9)

> **DRAFT - not yet reviewed.** All sections consolidated 2026-08-31. Structure finalizing; banner removed when organization complete.

---

## Overview

Retrieval is **candidate generation at scale**. Given 3B videos and a 50ms latency budget, the retrieval stage must return 100-200 relevant candidates. This stage prioritizes **recall** (catch relevant items) over precision (ranking filters).

**Architecture layers:**
1. Embedding generation (TTNN, content features)
2. Vector search (FAISS approximate nearest neighbor)
3. Multiple retrieval sources (ensemble for cold-start coverage)

---

## Part 1: The Scale Problem & Solution

### The Bottleneck: 3B Videos, 50ms Latency

**Naive approach:** Compare user embedding to all 3B video embeddings
- Cost: 3B × 64 multiply-adds = 192 billion operations
- Time: ~192 seconds (way over 50ms budget)
- **Conclusion:** Exact search is impossible at scale

**Solution:** Approximate Nearest Neighbor (ANN) search via FAISS
- Hierarchical clustering partitions 3B videos into 1M clusters
- Query: Find top-K nearest clusters to user (fast), then exact search within them
- Result: 50ms latency, 50-70% recall (ranking filters edge cases)

### Latency Breakdown (Production Reality)

```
Vector search (FAISS): 30-40ms
Item-to-Item: 5-10ms
Content-based: 5-10ms
Network/RPC: 5-10ms
Total: ~50-80ms (within budget)
```

**Key insight:** Vector search is the architectural bottleneck.

---

## Part 2: Two-Tower Neural Network (TTNN)

### Architecture

Two separate towers: user (learns preferences) + item (learns content).

```
User tower:                      Item tower:
  user_id + features        ×      video_id + content
  (demographics,                   (text embedding,
   watch history,                   category,
   device)                          creator)
         ↓                                ↓
  Embedding lookup           Embedding lookup
         ↓                                ↓
    MLP layers               MLP layers
         ↓                                ↓
  64-dim vector ←─────────────→ 64-dim vector
                   dot product
```

### Training

**Objective:** InfoNCE loss (contrastive)

```
Loss = -log(exp(dot(user, pos)/T) / sum_j(exp(dot(user, video_j)/T)))
```

- Positive interaction: push video embedding CLOSE to user
- Negative videos (in-batch): push FAR from user
- Temperature T=0.07: controls gradient sharpness

**Why this works:** Learns ranking principle (positive > negative), generalizes to unseen items.

### Training Cadence

- **Online (6-12h):** Fresh clicks, captures preference changes
- **Offline (monthly):** Complete labels (watch time, engagement)

---

## Part 3: Vector Search (FAISS)

### How It Works

1. Offline: Partition 3B videos into 1M clusters (IVF)
2. Online: Find nearest clusters, search within top clusters
3. Return top-100 candidates

### Algorithm Selection

| Algorithm | Memory | Speed | Accuracy | Production |
|-----------|--------|-------|----------|------------|
| IVF_FLAT | 768GB | 50ms | Exact | No (too big) |
| **IVF_PQ** | **25GB** | **50ms** | **70% recall** | **✅ Yes** |
| HNSW | 960GB | 20ms | 95% recall | Only if budget allows |

**Production:** IVF_PQ. Trade 20% recall for 32× memory savings. Ranking filters artifacts.

### Troubleshooting (CTR drops after rebuild)

1. **L2 normalization mismatch** (most likely)
2. **Hyperparameter drift** (nprobe, nlist)
3. **Index corruption/staleness**
4. **Model quality** (last, only if infrastructure ok)

---

## Part 4: Collaborative Filtering (Four Types)

### Type 1: User-Based CF — ❌ Doesn't Scale

User preferences change hourly → precomputation stales within hours. Fix costs same as TTNN retraining. If paying hourly cost, TTNN better.

### Type 2: Item-Based CF — ✅ Scales

Video patterns stable daily → daily precomputation works. Co-occurrence table, top-K ranking. Works for new users.

**Storage:** ~50GB sparse table. **Strength:** Simple, stable, complements TTNN.

### Type 3: Matrix Factorization — ❌ Doesn't Scale

SVD/ALS batch training, slow convergence, can't parallelize on GPUs, linear only. Superseded.

### Type 4: TTNN — ✅ Scales

SGD parallelizes on GPUs. 6-12h retraining affordable. Real-time features at serving handle preference changes immediately.

### Key Insight: Stability Dynamics

```
User preferences: UNSTABLE (hourly)
  → Solution: Real-time features at serving (TTNN)
  
Video patterns: STABLE (daily)
  → Solution: Daily precomputation (item-based CF)
```

**Production mix:**
- TTNN 0.35 (personalization)
- Item-based CF 0.15 (new users)
- Content-based 0.25 (new videos)
- Popularity 0.15 (discovery)
- Social 0.10 (subscriptions)

---

## Part 5: Multiple Retrieval Sources

**TTNN alone:** 50% average recall (65-70% warm, 15-20% cold)

**Multiple sources blended:** 65-75% average recall (all segments covered)

```
Score = 0.35×TTNN + 0.15×item_CF + 0.25×content + 0.15×popularity + 0.10×social
```

---

## Part 6: Cold-Start Handling

**New videos:** Use content (metadata) + popularity initially. TTNN learns as clicks arrive.

**New users:** Use content + popularity initially. Gradually increase TTNN weight as history builds (~10 interactions to dominate).

---

## Part 7: Hard Negatives in Retrieval

**Should you use hard negatives for retrieval?** No.

**Why:** Hard negatives push model toward ranking behavior (become picky). Lose broad recall. Cost (2× training) doesn't justify benefit (5-10% gain).

**Better:** Improve data quality, improve architecture, or accept 65% and rely on ranking stage.

---

## Interview Checklist

### 🔴 CRITICAL
- Vector search bottleneck + FAISS (why 50ms constraint)
- TTNN training with InfoNCE loss
- TTNN vs matrix factorization (scaling)
- Real-time features at serving (preference drift handling)
- Multiple sources + stability dynamics (why item-based scales)
- Cold-start (content + popularity)

### 🟡 HIGH
- In-batch negatives (why they work)
- Item-based CF (co-occurrence + ranking)
- Blending weights + A/B testing
- L2 normalization (normalized dot = cosine)
- FAISS algorithms (IVF_FLAT vs PQ vs HNSW)

### 🟡 MODERATE
- Temperature (gradient sharpness)
- FAISS hyperparameters (nlist, nprobe)
- Embedding dimensions formula
- FAISS troubleshooting

---

*Consolidates: Q50-Q63 (Modules 3.1-3.9)*

*Last updated: 2026-08-31*
