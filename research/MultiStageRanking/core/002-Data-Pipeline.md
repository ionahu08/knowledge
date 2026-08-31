# Core Knowledge: Section 2 - Data Pipeline & Features

> **DRAFT - not yet reviewed.** Consolidated from Module 2 teaching. Reshape freely until structure matches your understanding; the banner comes off when satisfied.

## Overview

Data Pipeline & Features answers: "How do we go from raw user interactions to clean features ready for training?"

This section is prerequisite to Modules 3-4 (retrieval, ranking). You can't build models without understanding data quality, labeling, and scale challenges.

---

## Part 1: Data Pipeline at Scale

### 1.1 Raw Data Sources

**What arrives in production:**

```
Raw event: User clicks video at timestamp
  - 500M users
  - 50M creators
  - 3B videos (cumulative library)
  - 100M+ daily interactions (sampled for training)
```

**Pipeline stages:**

```
Raw Events → Filter & Clean → Feature Engineering → Labeling → Train/Val/Test Split → Training
    ↓             ↓                    ↓                ↓              ↓
  clicks      remove invalid    embeddings        multi-task       temporal split
  watches     (bots, errors)    normalization      labels          no future data
  engages                       text encoding                       leakage
```

**Key challenge: Scale**

You have 100M interactions per day. Can't store/process all of them in training. Solution: **stratified sampling** (keep distribution, reduce size).

```
Full dataset: 100M interactions/day
Sampled dataset: 10M interactions (10% sample)
  - Maintain distribution: 50% click, 70% watch, 2% engagement (same as full)
  - Random sample per creator to preserve diversity
  - Important: Sample consistently (same random seed) for reproducibility
```

*Consolidates: [[Q38]] (online training strategy)*

---

## Part 2: Feature Taxonomy

### 2.1 Three Feature Categories

**User Features (55 total)**

Demographic + historical + temporal:
- Age, country, device type
- Watch history length, avg watch duration, engagement rate
- Favorite categories, creator affinity
- Last active time, activity pattern, seasonality

**Video Features (250 total)**

Static metadata + content + dynamic signals:
- Video ID, creator, duration, category, upload time
- Text/image/speech encodings
- Total views, views in windows (24h, 7d), trending rank, creator reputation

**Context Features**

Interaction-specific:
- Time of day, day of week, feed position
- Session length (how long scrolling), device type

### 2.2 Feature Importance Hierarchy

```
Tier 1 (CRITICAL):
  - User/video IDs (identity)
  - Engagement label (target)

Tier 2 (HIGH - major signal):
  - User history features (past predicts future)
  - Video popularity (views, trending)
  - User-video affinity (creator match)

Tier 3 (MEDIUM - context):
  - Time of day, device type, category

Tier 4 (LOW - nice-to-have):
  - Upload time, language (weak signal)
```

### 2.3 Sparse vs Dense Representation

**Dense features (store all values):**
- Age group: [0, 1, 0, 0] (4 one-hot values)
- User history length: 42 (1 numeric value)
- Total views: 1,000,000 (1 numeric value)

**Sparse features (store only non-zero):**
- Favorite categories: [music, comedy, sports] (3 out of 1000 categories)
- Creator affinity: [creator_123, creator_456, ...] (100 out of 50M creators)
- Text embeddings: [0.2, 0, 0.5, 0, -0.1, ...] (10% non-zero out of 768 dims)

**At scale:** 10M interactions × 292 features = 3B feature values. Sparse representation saves memory and computation.

*Consolidates: [[Q39]] (feature engineering at scale)*

---

## Part 3: Feature Engineering Techniques

### 3.1 Embedding Dimensions for Categorical Features

**Formula:**
```
dim = min(64, max(4, cardinality // 2))
```

**Reasoning:**

- **Lower bound (max(4, ...)):** Minimum 4 dimensions for expressive power
- **Upper bound (min(64, ...)):** 64 dims empirically captures semantic info; above this, diminishing returns
- **Heuristic (cardinality // 2):** Balances between information loss and overfitting

**Examples:**

```
creator_id (cardinality 50M): dim = min(64, max(4, 25M)) = 64
user_id (cardinality 500M): dim = min(64, max(4, 250M)) = 64
video_category (cardinality 30): dim = min(64, max(4, 15)) = 15
age_group (cardinality 4): dim = min(64, max(4, 2)) = 4
```

### 3.2 Normalization Strategies for Continuous Features

**Log Scaling (for power-law distributions)**

```
Formula: log(x + 1)  (add 1 to handle x=0)

Examples: views, engagement counts, latency metrics
Why: Handles outliers; spreads values evenly across range
When: Unknown distribution or highly skewed (many small, few huge)

Example:
  Raw: [100, 1000, 10_000, 100M]
  Log: [4.6, 6.9, 9.2, 18.4]  (evenly spread)
```

**Min-Max Scaling (for bounded features)**

```
Formula: (x - min) / (max - min)
Result: All values in [0, 1]

Examples: age (0-100), completion rate (0-1), percentiles
Why: Preserves relationships; fits in known range
When: Feature has natural bounds

Example:
  Raw: [18, 35, 50, 75]
  Min-Max: [0, 0.27, 0.54, 1.0]
```

**Decision tree:**
- Unknown distribution? → Log scaling (safer)
- Known bounds? → Min-max
- Highly skewed? → Log scaling

### 3.3 Text and Image Encodings

**Text (title + description):**
```
Raw: "Best cooking hacks for busy parents"
  → BERT encoder → 768-dim vector
  → Project to 64-dim (reduce dimensionality)
  → L2 normalize (unit vector)
```

**Image (thumbnail):**
```
Raw: thumbnail.jpg
  → ResNet-50 feature extraction → 2048-dim vector
  → Project to 64-dim
  → Normalize
```

**Key principle:** All features in comparable ranges (roughly [-1, 1] or [0, 1]) so gradients flow evenly.

*Consolidates: [[Q39]] (embedding dimension formula, scaling strategy)*

---

## Part 4: Labeling Strategy

### 4.1 Why Different Labels Per Stage

**Retrieval Stage: Binary Click**

```
Label = 1 if user clicked, 0 otherwise

Why: 
  - Goal: find relevant candidates fast (high recall)
  - Click is fastest feedback (immediate)
  - Binary keeps training simple
  
Trade-off: Noisy (clickbait gets clicks but users leave)
  - Accept this; ranking stage filters out low-quality clicks
```

**Ranking Stage: Multi-Task (Three Heads)**

```
Head 1: is_click (binary)
  - Interest signal (immediate)

Head 2: watch_duration > 30s (binary)
  - Satisfaction signal (user stays)
  
Head 3: has_engagement (binary)
  - High-value signal (likes, comments, shares)
```

**Why multi-task instead of composite?**

Composite label: `positive = (click AND watch>30s) OR has_engagement`
- Loses information (AND/OR logic masks nuance)
- Hard to adjust importance later
- Can't monitor task-level performance

Multi-task:
- See all three signals
- Monitor and adjust per-task weights
- Understand task conflicts

### 4.2 Feedback Delay & Online Training

**Offline training (can wait):**
```
Collect interaction → Wait 24 hours for all labels → Train
Result: Model learns clicks + watch time + engagement together
```

**Online training (must be fast):**
```
Collect 6-hour batch → Wait 1 hour for clicks → Retrain every 6 hours
Result: Model learns fast on clicks, monitors watch time separately
```

**Strategy:** Accept incomplete labels online, validate on complete labels offline

```
Online: Retrain every 6-12 hours on clicks only
  - Catches trends quickly (viral videos, creator momentum)
  - Clicks and early watch time correlate closely

Validation:
  - Monitor watch time + engagement metrics separately
  - If metrics drop → model is drifting
  
Correction:
  - Weekly full retrain with complete labels
  - Prevents permanent bias toward clicks
```

*Consolidates: [[Q38]] (feedback delay strategy)*

---

## Part 5: Data Quality Issues

### 5.1 Feedback Delay

**Problem:** Labels arrive at different speeds
- Clicks: 5 minutes
- Watch time: 5-30 minutes
- Engagement: 1+ hour

**Solution:** Offline training waits for complete labels; online training accepts incomplete labels and monitors drift.

### 5.2 Position Bias

**Problem:** User behavior depends on position in feed

```
Position 1: shown to 100% of users → 50% click
Position 5: shown to 100% of users → 30% click
Position 10: shown to 100% of users → 10% click

Same video, same user, but position changes click rate by 5×
```

**Solution:** Debias using propensity weighting (addressed in Module 6).

### 5.3 Selection Bias

**Problem:** Training data biased toward old system's preferences

```
Old model recommended action movies
  → action lovers click more
  → training data has action bias
  → new model learns "action is good"
  → ignores other genres
```

**Solution:** Explore/exploit (randomly show items to collect unbiased data).

---

## Part 6: Data Split & Leakage Prevention

### 6.1 Temporal Split (Correct)

```
Data from Aug 1-31
  Training: Aug 1-25 (80%)
  Validation: Aug 26-27 (10%)
  Test: Aug 28-31 (10%)

Key: Keep time order. Train on past, test on future.
No leakage: Model can't learn from tomorrow's data
```

### 6.2 Random Split (Wrong for Recommendation)

```
Shuffle all Aug 1-31 data randomly
  Training: 80% (mix of Aug 1, 15, 30)
  Test: 20% (mix of Aug 2, 16, 31)

Problem: Training sees Aug 30 data, tests on Aug 2
  Model learns: "users who watched 100 videos click more"
  But Aug 2 user only watched 2 videos
  Leakage: future data predicts past
  
Result: AUC=0.92 offline, AUC=0.65 in production
```

### 6.3 Why This Matters for Recommendations

User behavior changes over time. Without temporal split, model learns outdated patterns.

**Correct approach:**
- Training: learn what mattered Aug 1-25
- Testing: predict what will happen Aug 28-31
- Result: generalizes to production (which is always predicting future)

*Consolidates: [[Q40]] (temporal split and data leakage)*

---

## Key Takeaways

1. **Scale requires sampling:** 100M interactions/day → 10M sampled for training (maintain distribution)
2. **292 features organized in three tiers:** Critical, high-signal, medium-signal, low-signal
3. **Embedding dimensions:** min(64, max(4, cardinality//2)) balances expressiveness and overfitting
4. **Scaling strategy:** Log for power-law, min-max for bounded, log if unsure
5. **Multi-task labels > composite:** See all signals, monitor drift, adjust weights
6. **Offline waits 24h, online retrains 6-12h:** Accept tradeoff between data quality and freshness
7. **Position bias and selection bias:** Affect training data; solution is debiasing (Module 6)
8. **Temporal split mandatory:** Random split causes leakage; offline AUC meaningless without it
9. **User behavior is temporal:** Yesterday's pattern ≠ today's; split enforces this reality

---

> **DRAFT - not yet reviewed.** Structure may change; banner comes off when satisfied.

*Last updated: 2026-08-30*
*Consolidates: [[Q38-Q40]] from Module 2*
*Status: Ready for review*
