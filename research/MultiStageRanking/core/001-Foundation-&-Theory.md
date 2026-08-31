# Core Knowledge: Section 1 - Foundation & Theory

> **DRAFT - not yet reviewed.** Consolidated from Module 1.1-1.2 Q&A entries. Reshape freely until structure matches your understanding; the banner comes off when satisfied.

## Overview

Foundation & Theory provides the conceptual and technical bedrock for understanding multi-stage ranking systems. It answers two questions:
1. **Why do we need three stages?** (business constraints, scale problem, trade-offs)
2. **How do neural networks learn?** (activations, normalization, optimization, regularization)

This section is prerequisite to all later modules. Modules 1.3-1.4 will cover specific techniques (contrastive learning, multi-task learning).

---

## Part 1: Problem Definition & Business Objectives

### 1.1 The Scale Problem

**The fundamental constraint:** 3 billion videos × 200-300ms latency makes naive scoring impossible.

Scoring every user-video pair:
- At 1ms per pair: 3B × 1ms = 3 million seconds ≈ 35 days per user
- At 1M pairs/sec (extremely optimized): still 3,000 seconds ≈ 50 minutes per user
- Required speed: 200-300ms (10,000× faster)

**This is the candidate generation problem.** Solution: multi-stage architecture with geometric reduction.

*Consolidates: [[Q1]] (scale problem overview)*

---

### 1.2 Business Objectives & Metrics

**Good recommendations require three signals, not one:**

1. **Click-Through Rate (CTR)** - immediate signal of interest
   - Pros: fast feedback, abundant data
   - Cons: clickbait gaming, false positives

2. **Watch Time** - signal of actual satisfaction
   - Pros: harder to game, correlated with quality
   - Cons: delayed feedback, noisy

3. **Strong Engagement** (likes, comments, gifts) - signal of intent & quality
   - Pros: high-value signal (2-5% of views), direct revenue
   - Cons: sparse data, delayed feedback

**Why not optimize just one?**
- CTR alone → clickbait optimizer → users leave
- Watch time alone → misses early interest, slow feedback
- Engagement alone → too sparse to train on

**Why all three?** They capture different aspects: interest (CTR) + satisfaction (watch time) + quality (engagement).

*Consolidates: [[Q4]] (signal combination), [[Q5]] (watch time bias), [[Q7]] (composite vs multi-task)*

---

### 1.3 Why Three Stages

**Each stage has a different job, speed requirement, and model complexity:**

| Stage | Job | Scale | Speed | Model | Metric |
|-------|-----|-------|-------|-------|--------|
| **Retrieval** | Find relevant candidates | 3B → 100 | ~50ms | Simple (two-tower) | Recall@100 |
| **Ranking** | Score precisely | 100 → 10 | ~100ms | Complex (DCNv2, MTL) | Precision@10, nDCG@10 |
| **Re-ranking** | Adjust for diversity | 100 → 10 | ~10ms | Simple (MMR) | Diversity + nDCG |
| **Total** | | | 160ms | | ✅ Fits 300ms budget |

**Why recall in retrieval, precision in ranking:**
- Retrieval: better to include marginal items (ranking filters) than miss good items (ranking can't rescue)
- Ranking: user sees top-10, so accuracy matters; we have time to be complex

**Why not single-tower end-to-end?** Scoring 3B items with complex model takes days, not milliseconds.

*Consolidates: [[Q3]] (cold-start leads to multiple sources), [[Q1, Q2]] (ensemble retrieval clarification)*

---

### 1.4 Offline Problem ≠ Online Problem

**Two distinct problems that diverge due to feedback loops, position bias, and delayed labels:**

**Offline problem** (what training solves):
- Given: 100M+ historical interactions
- Find: Models predicting engagement on held-out test set
- Optimize: AUC, Precision@10, nDCG@10
- Assumption: User preferences stable during period

**Online problem** (what production faces):
- Given: Real user, real-time request
- Find: Serve top-10 in 200-300ms
- Optimize: Real CTR, watch time, retention
- Reality: Position bias (top items get clicks), selection bias (data biased toward old system), feedback loops (recommendations influence future behavior), concept drift (users change), delayed labels (watch time takes time)

**Why they diverge:**
- Training assumes frozen data; production has active loops
- Training has no position bias; production strongly does
- Training known labels; production has delayed labels

**Key insight:** 0.93 AUC offline ≠ guaranteed CTR improvement online. Need A/B testing.

*Consolidates: [[Q8]] (AUC ≠ guarantee), [[Q9]] (watch time failures)*

---

## Part 2: Neural Network Fundamentals

### 2.1 Activation Functions (Inject Non-Linearity)

**Problem:** Stacking linear layers = still linear. Can't learn non-linear relationships.

**Solution:** Activation functions inject non-linearity.

#### ReLU (Rectified Linear Unit)
```
ReLU(x) = max(0, x)
```
- Pros: simple, fast, sparse (regularization effect)
- Cons: dying ReLU (neurons get stuck at 0 when x < 0)
- Fix: LeakyReLU with 0.01 gradient when x < 0
- Used: hidden layers

#### Sigmoid
```
sigmoid(x) = 1 / (1 + e^(-x))  → outputs in (0, 1)
```
- Pros: probability-like output
- Cons: vanishing gradient (derivative ≈ 0 at extremes)
- Used: binary classification output layer

#### Softmax (multi-class)
```
softmax(x_i) = e^(x_i) / sum(e^(x_j))  → sums to 1
```
- Used: multi-class output layer

#### Output Layer Rule
- Hidden layers: Dense + ReLU (learn features, inject non-linearity)
- Output layer: Dense only (preserve raw scores), then apply sigmoid/softmax

**Why output layer has no activation:** Need to preserve negative scores; sigmoid/softmax interprets them.

*Consolidates: [[Q10]] (dying ReLU), [[Q11]] (output layer activation)*

---

### 2.2 Normalization (Stabilize Training)

**Problem:** Activations explode/vanish even with ReLU. Gradients become 0 or NaN.

**Solution:** Normalize activations between layers.

#### Batch Normalization
```
x_norm = (x - batch_mean) / batch_std
x_scaled = gamma * x_norm + beta
```
- Normalizes: each feature across 32 samples (per-feature across batch)
- Pros: stabilizes training, allows higher learning rates, regularization effect
- Cons: train/test mismatch (batch stats vary)
- Used: hidden layers in older models

#### Layer Normalization
```
x_norm = (x - sample_mean) / sample_std
x_scaled = gamma * x_norm + beta
```
- Normalizes: each sample across features (per-sample across feature dimension)
- Pros: no train/test mismatch, works with any batch size
- Cons: slightly slower
- Used: modern ranking models (safer)

#### L2 Normalization (for embeddings)
```
x_normalized = x / ||x||_2  where ||x||_2 = sqrt(sum(x^2))
```
- Effect: scales all vectors to unit length (magnitude = 1)
- Why: cosine similarity = dot product; FAISS efficiency; interpretability
- Pros: efficient similarity search, bounded values
- Used: retrieval stage (two-tower embeddings)

*Consolidates: [[Q12]] (batch norm axis), [[Q13]] (vanishing/exploding gradients), [[Q14]] (L2 norm for embeddings), [[Q2]] (pronunciation)*

---

### 2.3 Regularization (Prevent Overfitting)

**Problem:** Models memorize training data perfectly, then fail on test data.

**Solution:** Make it harder to memorize.

#### Dropout
```
During training: randomly drop fraction p of neurons (set to 0)
During testing: use all neurons (no dropout)
```
- Effect: forces redundant representations, prevents co-adaptation
- Key: only during training, disabled at test
- Modern approach: inverted dropout (scale by 1/(1-p) during training, no adjustment at test)
- Used: ranking models typically use p=0.3

#### L1/L2 Regularization
```
L2: Loss = MSE + lambda * sum(weights^2)
L1: Loss = MSE + lambda * sum(|weights|)
```
- L2 effect: small weights → smooth model
- L1 effect: some weights → 0 (feature selection, sparsity)
- Typical: L2 for most models
- Used: ranking model uses L2=0.001

#### Early Stopping
```
Stop training when validation loss plateaus (before it increases)
```
- Prevents: memorization phase
- Practical: save checkpoint at best validation loss
- Used: standard practice

#### How Together
```
Loss = MSE + lambda*sum(weights^2) + dropout + early_stopping
```
Each fights overfitting differently: weights → smooth, dropout → robust, stopping → optimal.

*Consolidates: [[Q15]] (dropout scaling), [[Q16]] (overfitting detection)*

---

### 2.4 Optimization Algorithms (Update Weights)

**Three algorithms with increasing sophistication:**

#### Simple Gradient Descent
```
gradient = dLoss/dweights
new_weights = old_weights - learning_rate * gradient
```
- Pros: simple, interpretable
- Cons: slow, oscillates, gets stuck
- Used: rare in modern systems

#### SGD with Momentum
```
velocity = momentum * velocity + gradient  (typically momentum=0.9)
weights = weights - learning_rate * velocity
```
- Effect: accumulates velocity in consistent direction, accelerates learning, dampens oscillations
- Pros: faster, smoother than simple GD
- Cons: more tuning
- Used: traditional production systems

#### Adam (Adaptive Moment Estimation)
```
m = 0.9 * m + 0.1 * gradient                  (momentum)
v = 0.999 * v + 0.001 * gradient^2           (variance)
weights = weights - lr * m / sqrt(v)         (adaptive step)
```
- Effect: per-parameter adaptive learning rates; momentum + variance scaling
- Pros: works well out-of-box, fast convergence, minimal tuning
- Cons: slightly more memory (stores m and v)
- Used: modern systems (standard choice)

**When to use:**
- Production: Adam (almost always)
- Research: whatever paper does
- Quick experiments: skip optimization tuning

*Consolidates: [[Q18]] (three algorithms with formulas)*

---

### 2.5 Learning Rate Scheduling (Adapt During Training)

**Problem:** Fixed learning rate doesn't work well: too small = slow, too large = overshoot at end.

**Solution:** Adapt learning rate during training.

**Three schedules (increasing sophistication):**

1. **Step Decay:** Reduce at fixed intervals
2. **Exponential Decay:** Smooth curve down
3. **Cosine Annealing:** Learning rate follows cosine curve

#### Cosine Annealing (recommended default)
```
lr(t) = lr_min + 0.5 * (lr_max - lr_min) * (1 + cos(π * t / T))

At t=0:   lr = lr_max (START HIGH)
At t=T/2: lr = middle
At t=T:   lr = lr_min (END LOW)
```
- Starts high (big steps, far from optimum)
- Gradually decreases (fine-tuning)
- Why: matches how training should progress; theoretically motivated
- Used: ranking model (standard choice)

**Practical guidance:** Use cosine annealing by default. Skip the others unless paper specifies.

*Consolidates: [[Q19]] (use cosine by default), [[Q20]] (cosine formula & intuition), [[Q17]] (how to speed up training)*

---

### 2.6 Layering the Concepts

**Three concepts interact, not mix:**

1. **Backpropagation** (Layer 1): Computes dLoss/dweights via chain rule
2. **Loss Function Definition** (Layer 2): Defines Total_Loss = MSE + L2_penalty
3. **Gradient Descent** (Layer 3): Updates weights using gradient

**How they compose:**
1. Define loss: `Total_Loss = MSE + L2`
2. Backprop: compute `gradient = dTotal_Loss/dweights`
3. Update: `weights -= lr * gradient`

*Consolidates: [[Q17]] (untangle three concepts)*

---

## Part 3: Contrastive Learning for Retrieval

### 3.1 Cross-Entropy vs Contrastive Loss

**Cross-entropy loss (standard classification):**
```
Loss = -log(P(correct_class | K training classes))
```

Trains the model to classify among K classes. Problem: at inference, you have 3B items (not in training). The model only learned K class mappings.

**Contrastive loss (InfoNCE):**
```
Loss = -log(P(positive | random negatives))
```

Trains the model on a *principle*: "ranking positive higher than random negatives." This principle generalizes to *any* items (seen or unseen).

**Key distinction:**
- Cross-entropy learns *class identities* (class A ≠ class B)
- Contrastive learns *ranking rules* (positive > negative)

**Why contrastive works for retrieval:**
- Training: learn from 1M user-video interactions
- Inference: generalize to ranking 3B videos
- Only contrastive generalizes; cross-entropy is tied to training classes

*Consolidates: [[Q21]] (why contrastive over cross-entropy)*

---

### 3.2 InfoNCE Loss Deep Dive

**Formula:**
```
InfoNCE(u, i+, {i-_1, ..., i-_N}) = 
  -log( exp(sim(u, i+) / T) / [exp(sim(u, i+) / T) + sum_j exp(sim(u, i-_j) / T)] )
```

**Components:**
- **u** = user embedding
- **i+** = positive item (user interacted)
- **{i-_j}** = negative items (random samples, not interacted)
- **T** = temperature parameter (controls gradient sharpness)
- **sim(u, i)** = cosine similarity (enabled by L2 norm)

**What it optimizes:**
- Numerator: make positive score high
- Denominator: include positive + negatives → competitive ranking
- Overall: maximize probability of ranking positive highest among negatives

**Why it prevents model collapse:**
Loss has implicit gradient signal: push negatives DOWN. In-batch negatives are pushed down during training; this principle generalizes at inference. Model learns: "score random items low," preventing collapse.

*Consolidates: [[Q24]] (why model doesn't collapse)*

---

### 3.3 In-Batch Negatives (Efficiency Trick)

**Problem:** Training on 1M pairs requires 1M × 100 = 100M negatives per epoch. Expensive.

**Solution: Use other positives in batch as negatives**

During training, you have batch of 32 (user, positive_item) pairs:
```
Batch:
  (user_1, video_1+)
  (user_2, video_2+)  ← for user_2 it's positive, for user_1 it's negative
  ...
  (user_32, video_32+)
```

For user_1, video_2+ is a "negative" (they didn't interact). Same for all cross-user pairs.

**Efficiency:**
- Before: 32 pairs × 100 negatives = 3,200 computations
- After: 32 pairs × 31 in-batch negatives = 1,024 computations (3× faster)
- Gradient dilution: each negative contributes less (1/31 vs 1/100), but still works

**Limitation:** In-batch negatives are mostly *random* negatives, not *hard* negatives. Model faces harder negatives at inference (similar items user didn't interact with). Solution: hard negative mining (advanced, addressed in Module 3.8).

*Consolidates: [[Q22]] (batch size and gradient dilution), [[Q26]] (batch size 1024 tradeoff)*

---

### 3.4 Temperature Parameter (Controls Learning Sharpness)

**What temperature does:** Scales similarity scores before softmax to control how sharp the probability distribution is.

**Formula:**
```
P(positive) = exp(sim(positive) / T) / sum(exp(sim(negative_i) / T))

Low T (sharp):  exp(0.1/0.07) = exp(1.43)  → high probability for small score differences
High T (soft):  exp(0.1/1.0) = exp(0.1)    → uniform probability across scores
```

**Trade-off:**

| T | Effect | Problem |
|---|--------|---------|
| T=0.02 (very sharp) | Overconfident early | Plateau at epoch 3, no further learning |
| T=0.07 (default) | Sharp but learnable | Smooth convergence, balanced learning |
| T=0.5 (soft) | Gentle gradients | Slow convergence, 100+ epochs |

**Why default T=0.07:**
- Makes softmax output sharp → large gradients for learning
- Prevents gradient vanishing (which happens with small unnormalized scores)
- Empirically works across retrieval datasets

**How to tune:**
1. Observe loss curve: smooth decrease → good T; plateau early → lower T; slow → raise T
2. Recall plateaus before loss → temperature too low (increase)
3. Loss oscillates → learning rate too high (decrease)

*Consolidates: [[Q23]] (temperature tuning diagnostics), [[Q27]] (temperature and gradient sharpness)*

---

### 3.5 Temperature vs Learning Rate (Diagnostic Framework)

**When to adjust what:**

**Symptom:** Loss plateaus at epoch 5

**Is it learning rate or temperature?**

1. **Look at loss curve shape:**
   - Oscillates (bounces up/down) → Learning rate too high
   - Smooth, then flat → Temperature too low

2. **Look at validation recall:**
   - Plateaus before loss stops → Temperature too low
   - Still improving but slowly → Learning rate too high

3. **Quick test (if unsure):**
   - Reduce LR by half; retrain 5 epochs
   - If loss stops oscillating AND improves → was LR
   - If still plateaus → was temperature

**Default tuning order:** Temperature first (smaller adjustment space), then learning rate (larger space).

*Consolidates: [[Q23]] (temperature diagnostics vs learning rate)*

---

### 3.6 Cold-Start Items and Embedding Quality

**Can model embed new items?** Yes, but quality depends on training data.

```
Popular creator (100K videos in training):
  Model learned many interaction patterns
  New video embedding: high quality

New creator (0 videos in training):
  Model has never seen this creator
  New video embedding: weak/generic
```

**Why quality differs:**
Embeddings are learned from interaction patterns. No training data → no learning → weak embedding.

**Solution (addressed in later modules):**
- Don't rely purely on embeddings for cold-start items
- Combine with content features (duration, category, hashtags)
- Use multiple retrieval sources (popularity-based, content-based) for new items

*Consolidates: [[Q25]] (embedding quality for new creators)*

---

## Part 4: Multi-Task Learning for Signal Combination

### 4.1 The Signal Combination Problem

**Three signals, one ranking score:**

| Signal | Rate | Feedback | Issue |
|--------|------|----------|-------|
| CTR | 50%+ | Fast | Clickbait gaming, false positives |
| Watch Time | 70%+ | Delayed | Harder to game, but slow feedback |
| Engagement | 2-5% | Delayed | High-value signal, but sparse |

**Why not optimize one?**
- CTR alone → clickbait optimizer → users leave platform
- Watch time alone → misses early interest → slow feedback loop
- Engagement alone → too sparse to train on

**Three approaches to combine:**
1. **Multi-task learning:** Separate heads, explicit loss weights
2. **Composite label:** Single binary label from domain logic
3. **Ensemble at inference:** Weighted combination of probabilities

Each has trade-offs. Choice depends on task relationships.

*Consolidates: [[Q31]] (MTL vs composite vs ensemble)*

---

### 4.2 Task Relationships: Positive vs Negative Transfer

**Positive transfer:** One task helps train another.

```
CTR ↔ Watch time (both driven by interest signal):
  User interested → clicks more
  User interested → watches longer
  Shared understanding: "user interest" helps both
  Result: Both tasks improve faster
```

**Negative transfer:** Tasks conflict, gradients pull in opposite directions.

```
CTR ↔ Engagement (contradiction):
  Short promo video: high CTR (curiosity), low engagement (left early)
  Users click from curiosity, not genuine interest
  Optimizing CTR → recommend more clickbait
  Optimizing engagement → miss early interest signals
  Result: Gradients conflict; model torn between goals
```

**Class imbalance amplifies conflict:**
```
CTR: 50% positive → gradient ∝ 0.5 × batch_size = LARGE
Engagement: 2-5% positive → gradient ∝ 0.025 × batch_size = TINY
Conflict gradient ratio: 50% / 2.5% = 20× imbalance

Without weighting: CTR dominates, engagement drowned out
```

*Consolidates: [[Q29]] (positive transfer), [[Q30]] (detecting negative transfer)*

---

### 4.3 Detecting Negative Transfer (Warning Signs)

**Sign 1: Loss diverges**
```
Epoch 1: Loss_ctr=0.50, Loss_engagement=0.80 (both high)
Epoch 10: Loss_ctr=0.30 (improving), Loss_engagement=0.75 (stuck)
Problem: CTR learning while engagement plateaus → conflict
```

**Sign 2: Recall metrics diverge**
```
Recall@ctr: 0.85 (high, CTR optimized)
Recall@engagement: 0.50 (low, engagement ignored)
Problem: Model prioritizes CTR over engagement
```

**Sign 3: Gradient magnitude imbalance**
```
During backprop:
  |gradient_ctr| = 0.5 × batch_size (large)
  |gradient_engagement| = 0.02 × batch_size (tiny)
  Ratio: 25× difference
Problem: Engagement signal too weak to compete
```

*Consolidates: [[Q30]] (conflict detection)*

---

### 4.4 Task Weighting Strategies

**Strategy 1: Equal Weighting (FAILS with imbalance)**
```
Total_Loss = Loss_ctr + Loss_watch + Loss_engagement

Problem:
  Gradient_ctr ≈ 64 examples/batch (abundant)
  Gradient_engagement ≈ 2.56 examples/batch (rare)
  Engagement drowned out (contributes ~2-4% of total gradient)
```

**Strategy 2: Inverse Frequency Weighting (SIMPLE, handles class imbalance)**
```
weight = 1 / positive_rate

CTR (50%): weight = 1/0.50 = 2.0
Watch (70%): weight = 1/0.70 = 1.43
Engagement (2%): weight = 1/0.02 = 50.0

Total_Loss = 2.0*Loss_ctr + 1.43*Loss_watch + 50.0*Loss_engagement
```

**Advantage:** Handles class imbalance automatically
**Disadvantage:** Fixed weights; doesn't adapt as training progresses

**Strategy 3: Loss-Weighted (DYNAMIC, adapts per-epoch)**
```
weight = loss  (direct proportional, not inverse)

Epoch 1:
  Loss_ctr = 0.5, Loss_watch = 0.4, Loss_engagement = 0.8
  Weights: 0.5 : 0.4 : 0.8 (high loss → high weight)
  
Epoch 5:
  Loss_ctr = 0.3, Loss_watch = 0.25, Loss_engagement = 0.7
  Weights: 0.3 : 0.25 : 0.7 (engagement still highest, CTR lowest)
  Weights adapt automatically
```

**Intuition:** High-loss task is struggling → weight it more to pull it down

**Advantage:** Adapts automatically as tasks converge at different rates
**Disadvantage:** Can cause oscillation if weight too high

*Consolidates: [[Q32]] (fixed vs dynamic), [[Q33]] (weight selection), [[Q34]] (loss-weighted formula), [[Q36]] (over-weighting oscillation)*

---

### 4.5 Resolving Conflicts & Tuning Weights

**When negative transfer detected:**

1. **Identify which tasks conflict**
   - Not: "watch time conflicts" (symptom of CTR dominance)
   - Yes: "CTR and engagement conflict" (root cause)

2. **Increase weight on rare/conflicting task**
   - Engagement (2%) conflicts with CTR (50%)
   - Increase weight_engagement, decrease weight_ctr
   - Watch time can stay medium (no conflict, positive transfer)

3. **Monitor convergence**
   ```
   If engagement loss starts oscillating after increase:
     → Weight too high → reduce from 100 to 50
   If engagement loss still stalls:
     → Weight too low → increase from 30 to 50
   ```

**When to switch strategies:**
- Use fixed weights if tasks don't conflict
- Switch to dynamic (loss-weighted) if one task's loss worsens while others improve
- Dynamic weights adapt automatically; no manual tuning per epoch

**Trade-off: MTL vs Composite Label**
```
Multi-task learning (separate heads):
  ✅ Per-task metrics → see conflicts early
  ✅ Explicit weighting → tune task relationships
  ❌ More complexity, more tuning parameters
  
Composite label (single binary):
  ✅ Simpler, single clear definition
  ✅ Embed domain logic: positive = (click AND watch>30%) OR engagement
  ❌ Hide task-level metrics → can't see conflicts
  ❌ Hard to adjust weights later
```

*Consolidates: [[Q33]] (conflict resolution), [[Q35]] (temperature vs weighting), [[Q37]] (why equal weights fail)*

---

## Key Takeaways (Updated)

1. **Scale drives architecture:** 3B items × 200ms = must use stages
2. **Three stages, three jobs:** Retrieval (recall), Ranking (precision), Re-ranking (diversity)
3. **Three metrics matter:** CTR (interest) + watch time (satisfaction) + engagement (quality)
4. **Offline ≠ Online:** A/B testing required to validate production impact
5. **Non-linearity matters:** Activations make deep networks possible
6. **Normalization stabilizes:** Batch/layer norm prevent gradient collapse
7. **Overfitting is default:** Dropout + L2 + early stopping fight it together
8. **Adam is standard:** Adaptive per-parameter learning rates for production
9. **Cosine annealing is default:** Automatically balance fast training + fine-tuning
10. **Layers interact:** Backprop + loss definition + gradient descent are separate concepts
11. **Contrastive learning generalizes:** InfoNCE loss learns ranking principles (positive > negative), not class mappings → works on unseen items
12. **In-batch negatives scale training:** Efficient (3× faster) but with diminishing returns after batch=256
13. **Temperature controls gradient sharpness:** T=0.07 is empirical sweet spot; high T → soft gradients (slow), low T → sharp gradients (fast but overconfident)
14. **Diagnose by loss curve shape:** Oscillations → learning rate; smooth then plateau → temperature
15. **Cold-start requires hybrid:** Embeddings alone fail for new items; combine with content features
16. **Task relationships matter:** Positive transfer (interest helps both CTR and watch time) vs negative transfer (CTR vs engagement conflict)
17. **Class imbalance drives task imbalance:** 2% engagement rate → 20× smaller gradient than 50% CTR rate → engagement drowned out without weighting
18. **Equal weights fail with imbalance:** Simple approach collapses when task positive rates differ drastically
19. **Loss-weighted strategy adapts:** Direct weighting (weight = loss) not inverse; high-loss task gets high weight to be heard
20. **MTL requires careful tuning:** Over-weight → oscillation; detect by loss divergence → increase weight on struggling task (not symptom)

---

## Open Questions for Later Modules

These Q&As clarified foundations. Later modules address:
- **Module 2:** How to engineer features (normalization, embeddings, labels, handling watch-time bias)
- **Module 3:** How to build retrieval stage (TTNN architecture, FAISS, multiple sources, in-batch negative sampling)
- **Module 4:** How to apply MTL in ranking (DCNv2, multi-task loss design, class imbalance handling)
- **Module 5:** How to re-rank for diversity (MMR, deduplication, diversity metrics)
- **Module 6:** How to deploy and validate (A/B testing, cold-start handling, production A/B metrics)

---

> **DRAFT - not yet reviewed.** Consolidated from Module 1.1-1.4 Q&A entries. Reshape freely until structure matches your understanding; the banner comes off when satisfied.

*Last updated: 2026-08-29*
*Consolidates: [[Q1-Q37]] from Module 1.1-1.4*
*Status: Ready for review*
