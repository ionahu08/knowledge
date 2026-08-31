# Core Knowledge: Section 4 - Ranking Stage (Modules 4.1-4.11)

> **DRAFT - not yet reviewed.** Module 4.1 consolidated 2026-08-31. Structure finalizing; banner removed when organization complete.

---

## Overview

Ranking is **precision and business metric optimization at scale**. Given 100 candidates from retrieval, rank them to maximize engagement while respecting user experience and platform health.

**Unlike retrieval:**
- Input: 100 candidates (not 3B)
- Model: Deep neural networks (not embeddings)
- Speed: 100ms budget (not 50ms)
- Optimization: Multi-task (CTR + watch time + engagement)

---

## Part 1: Ranking Problem Formulation

### The Job: Recall → Precision

```
Retrieval: 3B videos → 100 candidates (prioritize recall; catch relevant items)
Ranking:   100 candidates → 10 ordered items (prioritize precision; order best first)
```

**Why two stages?**
- Retrieval scales to billions; ranking scales to hundreds
- Retrieval uses simple embeddings; ranking uses deep features
- Each optimizes its own objective (recall vs precision)

### Three Engagement Signals

Ranking predicts three signals instead of binary click/no-click:

```
Signal 1: CTR (Click-Through Rate)
  - Binary: user clicked or not
  - Feedback: seconds (fast)
  - What: Does user find item interesting?
  - Problem if alone: Leads to clickbait (users click then leave)

Signal 2: Watch Time (seconds watched)
  - Continuous: how long user watched
  - Feedback: 5-30 minutes (delayed)
  - What: Is item satisfying?
  - Best primary metric: captures true satisfaction

Signal 3: Engagement (likes, shares, rewatches)
  - Multi-class: none / like / share / rewatch
  - Feedback: hours (very delayed)
  - What: Does item drive platform activity?
  - Challenge: Only 2-5% engagement rate (rare signal)
```

**Why combine all three?**
- CTR alone: clickbait trap (high clicks, low satisfaction)
- Watch time alone: misses discovery (users engage locally, don't explore)
- Engagement alone: too rare to learn from (noisy signal)
- **Together:** Balanced optimization (interest + satisfaction + platform health)

---

## Part 2: Ranking Objectives (Multi-Task Learning)

### Architecture

```
User features ──┐
Item features  │
Context        │──→ Shared embedding layer
               │
               ├──→ CTR head (binary) → P(click)
               ├──→ Watch time head (regression) → E[watch seconds]
               └──→ Engagement head (multi-class) → P(like/share/rewatch)
```

### Training

**Objective:** Optimize all three signals simultaneously

```
Loss = w_CTR × L_CTR + w_watch × L_watch + w_engagement × L_engagement

Where:
  L_CTR = binary cross-entropy (is user clicking?)
  L_watch = MSE or regression loss (how long watching?)
  L_engagement = softmax cross-entropy (type of engagement?)
  
  w_CTR = 0.5 (frequent signal; high confidence)
  w_watch = 0.3 (common signal)
  w_engagement = 0.2 (rare signal; needs smaller weight)
```

**Per-signal metrics:**
- CTR auc: ROC curve for click prediction
- Watch time correlation: how well do predictions match reality
- Engagement precision: when model predicts engagement, how often correct

### Why Multi-Task?

**Advantage 1: Per-signal visibility**
- Monitor CTR, watch time, engagement separately
- Detect conflicts early (CTR up, watch time down = clickbait signal)
- Adjust weights if needed without retraining

**Advantage 2: Flexible weighting**
- Weight rare signals lower (engagement 0.2 vs CTR 0.5)
- Adjust without changing model architecture
- A/B test different weights in production

**Advantage 3: Transfer learning**
- Shared embedding layer learns from all signals
- Rare engagement signal improves via CTR+watch time regularization
- Model learns richer representations

---

## Part 3: Multi-Task Weight Tuning (A/B Testing)

### A/B Test Structure

**Step 1: Choose hypotheses**
```
Control:      w_CTR=0.5, w_watch=0.3, w_engagement=0.2
Treatment A:  w_CTR=0.4, w_watch=0.4, w_engagement=0.2  (hypothesis: boost watch time satisfaction)
Treatment B:  w_CTR=0.6, w_watch=0.2, w_engagement=0.2  (hypothesis: prioritize clicks)
Treatment C:  w_CTR=0.4, w_watch=0.3, w_engagement=0.3  (hypothesis: boost platform engagement)
```

**Step 2: Train models**
- Separate ranking model for each weight combination
- Train with its own loss function
- Deploy to ~25% traffic each

**Step 3: Run 1-2 weeks**
- 1 week: Detects 10%+ effects (risk of novelty)
- 2 weeks: Detects 5%+ effects (stable, actionable)

**Step 4: Measure metrics**

Primary (what we're optimizing):
- CTR (%)
- Watch time (seconds)
- Engagement rate (%)

Secondary (guard rails; never degrade):
- DAU (daily active users)
- Session length (minutes)
- Retention day 7 (%)
- Churn rate (%)

Business:
- Revenue (ads, subscriptions)
- Creator satisfaction

**Step 5: Decision framework**

✅ **Ship if:**
- Primary metric improves (CTR or watch time up)
- Secondary metrics stable or positive (DAU/retention unchanged or up)
- p < 0.05 statistical significance
- Business metrics positive

❌ **Don't ship if:**
- Primary improves but secondary degrades (e.g., CTR up, DAU down)
- Tradeoff is unclear (need longer experiment)

⚠️ **Investigate if:**
- Large improvement on rare signal (engagement +18%)
- But DAU down 0.5% (need 2+ weeks to detect if sustainable)

### Example Outcome Analysis

```
Metric            Control    A (watch)   B (CTR)    C (engagement)
────────────────────────────────────────────────────────────────
CTR               8.5%       8.2% (-3.5%) 8.9% (+4.7%) 8.1% (-4.7%)
Watch time        195s       210s (+7.7%) 185s (-5.1%) 192s (-1.5%)
Engagement        3.2%       3.1% (-3.1%) 3.0% (-6.3%) 3.8% (+18.8%)
────────────────────────────────────────────────────────────────
DAU               10M        10M (0%)    10M (0%)    9.95M (-0.5%)
Retention D7      65%        65.2%      64.8%       65.5%
```

**Treatment A:** ✅ SHIP
- Watch time up 7.7% (goal achieved)
- CTR down 3.5% (acceptable; watch time > clicks)
- DAU/retention stable (no harm)

**Treatment B:** ❌ REJECT
- CTR up but watch time down → clickbait trap
- Retention down → churn risk

**Treatment C:** ⚠️ INVESTIGATE
- Engagement up 18.8% but DAU down 0.5%
- Need 2+ weeks to confirm sustainability

### Quarterly Iteration

```
Q1: Run A/B test; ship winning weights
Q2: User behavior shifts; test new hypotheses
Q3: Ship new weights; repeat Q1
Q4: Repeat
```

**Why quarterly?** Seasonality, content trends, features change. Weights drift stale.

---

## Part 4: Alternative Ranking Strategies

### Strategy 1: Multi-Task (Recommended)

**Pros:**
- Per-signal metrics and conflict detection
- Flexible weight tuning
- Transfer learning benefits
- Production-proven

**Cons:**
- Complex training
- Weight tuning adds overhead

### Strategy 2: Composite Label

```
Engineer single binary label from three signals:
  Positive = (clicked AND watched>30s) OR engagement
  Negative = not clicked

Train single binary classifier.
```

**Pros:** Simple; one loss function

**Cons:** Loses per-signal visibility; hard to adjust weights later

### Strategy 3: Learning-to-Rank

Train model to directly optimize ranking metric (nDCG, MRR).

**Pros:** Optimizes ranking directly

**Cons:** Complex; requires listwise loss functions

---

## Interview Checklist (Module 4.1)

### 🔴 CRITICAL
- [ ] Why ranking is separate from retrieval (scale + speed + objectives)
- [ ] Three engagement signals (CTR vs watch vs engagement tradeoffs)
- [ ] Multi-task learning architecture
- [ ] A/B testing weight tuning methodology (measurement, decision framework)
- [ ] When to ship vs when to reject a variant

### 🟡 HIGH
- [ ] Why watch time > CTR as primary metric (avoids clickbait)
- [ ] Per-signal metrics and conflict detection
- [ ] Novelty effects (1 week vs 2 week experiments)
- [ ] Secondary metrics as guard rails

### 🟡 MODERATE
- [ ] Statistical significance (p < 0.05)
- [ ] Alternative strategies (composite labels, learning-to-rank)
- [ ] Quarterly iteration rationale

---

*Consolidates: Q64 (Module 4.1)*

*Last updated: 2026-08-31*
