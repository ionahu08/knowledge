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

## Key Takeaways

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

---

## Open Questions for Later Modules

These Q&As clarified foundations. Later modules address:
- **Module 1.3:** How to train retrieval (contrastive learning, InfoNCE loss)
- **Module 1.4:** How to handle multiple signals (multi-task learning, task weighting)
- **Module 2:** How to engineer features (normalization, embeddings, labels)
- **Module 4:** How to combine signals in ranking (DCNv2, multi-task loss)

---

*Last updated: 2026-08-29*
*Consolidates: [[Q1-Q20]] from Module 1.1-1.2*
*Status: Ready for review*
