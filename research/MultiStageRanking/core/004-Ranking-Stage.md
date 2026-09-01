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

---

## Part 5: Ranking Architecture (DCNv2 - Deep & Cross Network v2)

### Why Ranking Architecture Differs from Retrieval

**Retrieval architecture (TTNN):**
```
User tower: [user_id, watch_history, device] → embedding → MLP → 64-dim
Item tower: [video_id, title, category] → embedding → MLP → 64-dim
            ↓
         dot product (similarity)
```

**Why TTNN fails for ranking:**
1. **Only captures user-item similarity, not feature interactions**
   - Example: Two videos both have high TTNN similarity (0.85)
   - But: Video A is sports (user is sports fan), Video B is educational
   - TTNN can't distinguish → ranks them equally
   - Reality: User will watch A longer, engage more with A

2. **Can't handle multiple outputs simultaneously**
   - TTNN outputs single score (similarity)
   - Ranking needs: P(click), E[watch time], P(engagement)
   - These three interact (clickbait: high click, low watch)

3. **Dimension reduction loses interaction information**
   - TTNN compresses 300 features → 64 dims
   - user_sport_affinity × video_sport_content interaction lost
   - user_age × video_length interaction lost

**Ranking architecture (DCNv2):**
- ✅ Models explicit feature interactions (cross network)
- ✅ Models implicit multi-way interactions (deep network)
- ✅ Outputs three predictions (CTR, watch, engagement)
- ✅ Slower but more accurate (100ms budget allows it)

### DCNv2 Architecture Overview

```
300-dim Input Features (user + item + context)
         ↓
Embedding Layer (categorical → dense)
         ↓
    ┌────────────────────────────────────┐
    │                                    │
    ↓                                    ↓
CROSS NETWORK                      DEEP NETWORK
(Explicit Interactions)         (Implicit Interactions)
                                 
4-6 layers                      MLP layers
x_{l+1} = x_0 ⊙ (w_l^T x_l)    300 → 1024 → 512
+ x_l                           → 256 → 128
                                
Low-rank factorization          ReLU activations
(rank-32)                       Batch norm
                                Dropout
300-dim output                  128-dim output
    │                                    │
    └────────────────────────────────────┘
                    ↓
            Concatenate (428 dims)
                    ↓
        Shared Linear Layer (optional)
                    ↓
    ┌────────────────────────────────────┐
    │          Task Heads (Split)         │
    ├────────────────────────────────────┤
    │ CTR Head         → sigmoid → P(click)
    │ Watch Head       → sigmoid → P(watch>30s)
    │ Engagement Head  → softmax → [P(none), P(like), P(share), P(rewatch)]
    └────────────────────────────────────┘
```

### Explicit Interactions (Cross Network)

**Formula:**
```
x_{l+1} = x_0 ⊙ (w_l^T x_l) + x_l

Where:
  x_0 = original 300-dim features (constant)
  x_l = output at layer l
  w_l = learnable weight vector (300 dims)
  ⊙ = element-wise multiplication
```

**What it captures:**
- Pairwise feature interactions
- Example: user_sports_interest (0.9) × video_sports_content (0.8)
- If w_l has high weight on both features, their dot product is large
- Then x_0 is scaled by this large value, propagating the interaction

**Why interpretable?**
- Can inspect w_l weights
- High weights = important feature pairs
- Can visualize interaction patterns

**Efficiency:**
- Low-rank factorization (rank-32):
  - Full: 300 dims × 6 layers = 1,800 params
  - Low-rank: 2 × 300 × 32 per layer = 115k params total
  - Trade: Rank-32 suffices; diminishing returns beyond
  - Result: 10× fewer params, <5% expressiveness loss

### Implicit Interactions (Deep Network)

**Architecture:**
```
Input: 300 dims
  ↓ [MLP: 300 → 1024, ReLU, Batch Norm, Dropout]
Layer 1: 1024 dims
  ↓ [MLP: 1024 → 512, ReLU, Batch Norm, Dropout]
Layer 2: 512 dims
  ↓ [MLP: 512 → 256, ReLU, Batch Norm, Dropout]
Layer 3: 256 dims
  ↓ [MLP: 256 → 128, ReLU, Batch Norm, Dropout]
Output: 128 dims
```

**Why expand then contract?**
- Layer 1 (300→1024): Create all possible interaction candidates
  - 1024 neurons, each learns different feature combination
- Layers 2-4: Compress to most important patterns
  - Progressive filtering (1024→512→256→128)
  - Learns which interactions matter

**What it captures:**
- Complex multi-way interactions (3+ features)
- Example: user_age × video_length × time_of_day
- Hidden in ReLU activations; not directly interpretable

### Concatenation: Why Cross + Deep?

```
Cross Network Output: 300 dims
  - Efficient pairwise interactions
  - Interpretable
  
Deep Network Output: 128 dims
  - Complex multi-way interactions
  - Learned representations

Concatenate: 428 dims
  - Both information preserved
  - Cross captures what Deep might miss (explicit patterns)
  - Deep captures what Cross might miss (high-order combinations)
```

**Why not add/average?**
- Add: Loses information (can't separate contributions)
- Average: Mixes scales (cross 300, deep 128)
- Concatenate: Each path independent; combined at task heads

### Multi-Task Heads (Shared Representations)

**Architecture:**
```
Shared 428-dim features
  ├─→ Click Head (Linear 428→1, Sigmoid) → P(click)
  ├─→ Watch Head (Linear 428→1, Sigmoid) → P(watch>30s)
  ├─→ Engagement Head (Linear 428→4, Softmax) → P(class)
  └─→ Duration Head (Linear 428→1, Regression) → E[watch time]
```

**Why shared?**
1. **Parameter efficiency:** 428×1 × 4 heads = ~1.7k params (vs separate networks with 428×[1024→128] = 650k each)
2. **Transfer learning:** All tasks driven by similar factors
   - User interests predict CTR, watch time, AND engagement
   - Shared representations regularize each other
   - Rare engagement signal learns from CTR+watch stability

**Loss function:**
```
L_total = w_CTR × L_BCE(CTR) + w_watch × L_BCE(watch>30s) + w_eng × L_CE(engagement)

Where:
  w_CTR = 0.5 (frequent signal)
  w_watch = 0.3 (common signal)
  w_eng = 0.2 (rare signal)
```

### Scoring at Serving Time

```
Predictions:
  P(click) = 0.7
  P(watch>30s) = 0.6
  P(engagement) = [0.6, 0.2, 0.15, 0.05]

Composite Score = 0.5 × P(click) + 0.3 × P(watch>30s) + 0.2 × max(P(engagement))
                = 0.5×0.7 + 0.3×0.6 + 0.2×0.6
                = 0.65
```

**Why blend at serving, not training?**
- Training: Blend in loss (inflexible, hard to change)
- Serving: Predict separately, blend with configurable weights (flexible A/B testing)
- Benefits: Change weights without retraining; test different blends for user segments

### DCNv2 vs Alternatives

| Architecture | Cross | Deep | Efficiency | Interpretability | Production Use |
|---|---|---|---|---|---|
| **DCNv2** | ✅ Explicit | ✅ Implicit | ✅ High | ✅ Medium | ⭐⭐⭐⭐⭐ |
| **DeepFM** | ⚠️ Factorization Machine (2nd order only) | ✅ | ⚠️ Medium | ⚠️ Low | ⭐⭐⭐ |
| **Wide & Deep** | ✅ Hand-crafted | ✅ | ✅ High | ⚠️ Low (requires manual feature selection) | ⭐⭐⭐ |
| **AutoInt** | ⚠️ Multi-head Attention (O(d²)) | ✅ | ⚠️ Low | ⚠️ Low | ⭐⭐ |

**Why DCNv2 wins:**
- Cross network efficient (O(d), not O(d²) like attention)
- Captures multi-hop interactions (6 layers)
- Proven in production (Google, YouTube)
- Good interpretability (inspect cross weights)
- Fast convergence (structured + flexible)

### Interview Checklist (Module 4.3)

#### 🔴 CRITICAL
- [ ] Walk through full DCNv2 flow (input → cross → deep → concat → task heads)
- [ ] Why TTNN doesn't work for ranking (missing feature interactions)
- [ ] Multi-task heads and shared representations (why beneficial)
- [ ] Cross network formula and low-rank factorization (efficiency tradeoff)

#### 🟡 HIGH
- [ ] Explicit vs implicit interactions (examples: sports×sports vs age×category×time)
- [ ] Why concatenate (not add/average) cross + deep outputs
- [ ] Ablation debugging (how to isolate which component is failing)
- [ ] When to use DeepFM vs DCNv2

#### 🟡 MODERATE
- [ ] ReLU activation in deep network (why non-linearity needed)
- [ ] Dropout and batch norm (regularization)
- [ ] Serving-time blending (why flexible weights better than training blend)

---

### How Layers Build Higher-Order Interactions

**Layer 0 (Captures Two-Way):**
- Input: x_0 = original 300 features
- Operation: W_0^T x_0 (matrix-vector multiply)
- Each weight learns which two features should interact
- Output encodes pairwise patterns

**Layer 1 (Captures Three-Way):**
- Input: x_1 = original features + Layer 0 pairwise patterns
- Operation: W_1^T x_1 (matrix-vector multiply on accumulated patterns)
- Now learning which Layer-0-PATTERNS co-occur
- This implicitly captures three-way: feature × feature × feature

**Layering Pattern:**
```
Layer L operates on x_L (which accumulated L layers)
→ Captures up to (L+1)-way interactions

6 layers → can capture 7-way interactions
Without exponential parameter explosion!
```

**Why Element-Wise Multiply Enables This:**

```
x_{l+1} = x_0 ⊙ (W_l^T x_l) + x_l

The ⊙ multiply ENCODES layer L's learned patterns
Next layer sees these encoded patterns
Learns how patterns INTERACT with each other
Stacking naturally builds high-order interactions
```

**Efficiency vs Naive Approach:**

Naive: Model all 7-way terms explicitly
- C(300,7) = billions of parameters
- Impractical

DCNv2: Stack 6 layers with low-rank factorization
- 115k parameters total
- 98% reduction
- Sufficient expressiveness

Key insight: **Reuse learned patterns across layers, don't enumerate all combinations.**

---

## Part 6: Deep Network Details - Implicit Interaction Learning

### Why Deep Network Complements Cross Network

**Labor Division:**

Cross Network (Explicit):
- Learns structured, interpretable pairwise patterns via stacking
- Example: user_sports_interest × video_sports_content = high watch
- Limited to ~7-way interactions (6 layers)
- 115k parameters (with low-rank factorization)

Deep Network (Implicit):
- Learns hidden, non-linear patterns in ReLU hidden layers
- Example: user_age_cohort + video_category + time_of_day → engagement (buried in layer weights)
- Can learn arbitrary complex relationships
- ~1M parameters

**Why Both?**
- Cross alone: limited to 7-way, may miss rare complex patterns
- DNN alone: needs exponentially more parameters for pairwise interactions, slow to converge
- Together: fast convergence, fewer total parameters, better accuracy

### Architecture Design: 300→1024→512→256→128

**Expansion Phase (300→1024):**
- Input has 300 features (limited diversity)
- Expand to 1024 neurons to learn diverse hidden patterns
- Ratio: 3.4× (increases capacity without overfitting)
- ReLU activation enables non-linear combinations

**Contraction Phase (1024→512→256→128):**
- Progressively squeeze down to 128 dimensions
- Each layer learns compressed representation of previous layer's patterns
- Prevents overfitting, forces learning of essential features
- 128 chosen to concatenate with cross network: 300 + 128 = 428 shared representation

**Parameter Count:**
- Layer 1: 300×1024 ≈ 308k params
- Layer 2: 1024×512 ≈ 525k params
- Layer 3: 512×256 ≈ 131k params
- Layer 4: 256×128 ≈ 33k params
- **Total:** ~1M params (8.7× larger than cross network's 115k, justified by handling complex implicit patterns)

### Activation Functions: ReLU Choice

**ReLU (Rectified Linear Unit):** f(x) = max(0, x)

Why ReLU for ranking:
1. **Fast:** Simple max operation (no slow computation like sigmoid)
2. **Sparse:** Many neurons output 0, reducing parameters effectively during backprop
3. **Non-zero gradient for x > 0:** Enables deep networks (avoids vanishing gradient)
4. **Proven:** Standard across ranking systems

Alternatives considered:
- **Sigmoid:** Smooth but slow convergence (vanishing gradients)
- **Tanh:** Similar issues to sigmoid
- **LeakyReLU:** Fixes dead neuron problem but slower than standard ReLU
- **GELU:** Smoother, popular in Transformers, but 2× slower and no benefit for ranking MLPs

**Production choice:** ReLU in hidden layers (speed + sparsity), Sigmoid in task head outputs (probabilities).

### How Implicit Interactions Emerge

**Layer 1 Learning (Hidden Patterns):**

Each neuron learns one hidden pattern:
```
neuron_42 = ReLU(0.3×user_age + 0.8×video_sports + ...)
          = ReLU(0.3×0.7 + 0.8×0.9 + ...)
          = activated (> 0)
          
→ Learns "sports content for older users"
```

**Layer 2 Learning (Pattern Interactions):**

Each neuron learns to combine Layer 1 patterns:
```
neuron_L2_5 = ReLU(0.4×neuron_42 + 0.7×neuron_103 + ...)
            = ReLU(0.4×0.8 + 0.7×0.6 + ...)
            = activated
            
→ Learns "sports+weekend interaction"
```

**Key difference from Cross Network:**
- Cross: Weights directly visible, pairwise stacking transparent
- Deep: Patterns hidden in layers, learned implicitly through ReLU activations

### Gradient Flow & Vanishing Gradient Problem

**Forward Pass:** Input → Dense → ReLU → Dense → ReLU → ... → Output (straightforward)

**Backward Pass:** How gradients flow back

```
Loss gradient (0.1)
  ↓
Task head gradient (128-dim) ← How much each output caused loss
  ↓
Dense 256×128 gradient: Updates weights for Layer 4
  ↓
ReLU gradient: Passes gradient only if x > 0 (else 0)
  ↓
Dense 512×256 gradient: Updates weights for Layer 3
  ↓ (repeat for each layer)
```

**Vanishing Problem:**
- Shallow (3 layers): Gradient ≈ 0.1 × w1 × w2 × w3 (manageable, ~0.001)
- Deep (10+ layers): Gradient ≈ 0.1 × w1 × ... × w10 (can become 0.00000001, learning stops)

**Solution for DCNv2:** Only 4-layer deep network, so vanishing is not critical. (Deeper networks would need batch normalization or residual connections.)

### Production Regularization & Hyperparameter Tuning

**L2 Regularization:** Penalizes large weights
```
Loss = MSE + λ × sum(w²)
Typical λ: 0.001-0.01
Effect: Prevents overfitting, forces smaller weights
```

**Dropout:** Randomly zero out neurons during training
```
Typical rate: 0.2-0.3 (drop 20-30% of neurons)
Effect: Prevents co-adaptation, improves generalization
Warning: Don't combine with L2 (double regularization)
```

**Batch Normalization:** Normalize layer outputs to mean=0, std=1
```
Effect: Stabilizes training, allows higher learning rates
Keeps activations in reasonable range across batch
Mitigates vanishing gradients
```

**Tuning Strategy:**

Start baseline: 300→1024→512→256→128, ReLU, L2=0.001

If overfitting (train loss << val loss):
1. Increase L2 to 0.01-0.05
2. Add dropout (0.2)
3. Reduce hidden dims (1024→512)

If underfitting (both losses high):
1. Increase hidden dims (1024→2048)
2. Add layers (300→1024→512→256→128→64)
3. Decrease L2 regularization

### Debugging Deep Network Issues

**Performance Drop After Retrain:**
- Check gradient norms (should be 0.01-0.1)
- Check activation sparsity (< 50% ReLU neurons always 0 is healthy)
- Ablation: train without deep network (is deep network the culprit?)
- Fix: add L2 regularization (overfitting) or reduce learning rate (instability)

**High Inference Latency (>100ms):**
- Profile which component: cross (~2ms) or deep (~98ms)?
- If deep: reduce layer dimensions (1024→512, 512→256) or remove layers
- Quantize weights (float32→int8, 2-4× speedup)
- Example: 1M→400k params, 63% latency reduction, <0.5% performance loss

### Strategic Sparsity vs Dead Neurons (Common Misconception)

**Within a Single Example (Important Clarification):**

If x < 0:
```
ReLU(x) = 0           (output is 0)
dReLU/dx = 0          (gradient is 0 for that example)
dL/dw = 0             (weights don't update for that example)
```

This is correct—gradient IS zero for that one training example.

**But the Distinction is BATCH-LEVEL (Across 100+ Examples):**

**Strategic Sparsity (Healthy):**
- Neuron inactive on SOME examples (x < 0)
- BUT active on OTHER examples (x > 0)
- Example 1: x=0.5 (activated) → gradient=0.02 → weight updates by +0.02
- Example 2: x=-0.3 (inactive) → gradient=0 → no weight change
- Example 3: x=0.2 (activated) → gradient=0.01 → weight updates by +0.01
- Batch average: weight learns because activated examples provide gradient
- Result: Neuron learns from examples where it's active

**Dead Neurons (Pathology - Bad):**
- Neuron ALWAYS x < 0 (across ALL training examples)
- No example causes x > 0
- Gradient = 0 on EVERY example
- Across entire batch: no updates, weights never change
- Permanently broken: never activates on any training example

**Recovery Strategies:**
- Higher learning rate: larger updates might eventually push weights into positive region
- L2 regularization: penalizes large weights, smaller weights → more likely positive inputs
- LeakyReLU: allows negative gradient flow when x < 0

**Core insight:** Strategic sparsity is healthy (neuron sometimes active, sometimes inactive, learns from active examples). Dead neurons are pathological (always inactive, never learn). The distinction is batch-level: does the neuron get ANY examples where x > 0?

---

*Consolidates: Q65-Q72 (Module 4.3), Q73 (Module 4.4), Q74-Q77 (Module 4.5)*

---

## Part 7: Full Training Loop - End-to-End

### Data Pipeline: Raw Features to Tensors

**Feature Engineering (300 features total):**

User features (~80-dim):
- Categorical: user_id (64-dim embedding), age_cohort (3-dim one-hot), premium_status (2-dim)
- Continuous: watch_history_days, engagement_rate, avg_watch_time (all normalized)

Item features (~220-dim):
- Categorical: video_id (128-dim embedding), category (10-dim), creator_id (64-dim)
- Continuous: video_length, video_age, total_watch_hours, engagement_rate (normalized)

Context features (~4-dim):
- time_of_day (4-dim), device (3-dim)

**Normalization (Critical):**
- Continuous features: standardize to mean=0, std=1
- Prevents large-magnitude features from dominating gradients
- Enables consistent learning rates across all parameters

**Batching:** [256, 300] tensor (256 examples, 300 features each)

### Forward Pass: Data → Predictions

**Cross Network (6 layers):**
```
x_0 = input [256, 300]
For layer l in 0-5:
  score_l = W_l^T x_l → [256, 300]
  x_{l+1} = x_0 ⊙ score_l + x_l → [256, 300]
Output: x_6 [256, 300]
```

**Deep Network (4 layers MLP):**
```
y_1 = ReLU(Dense(300→1024)) → [256, 1024]
y_2 = ReLU(Dense(1024→512)) → [256, 512]
y_3 = ReLU(Dense(512→256)) → [256, 256]
y_4 = ReLU(Dense(256→128)) → [256, 128]
```

**Shared Representation:**
```
shared = concat(x_6, y_4) → [256, 428]
(300 from cross + 128 from deep)
```

**Task Heads (No Sigmoid/Softmax in Head!):**
```
ctr_logits = Dense(428→1) → [256, 1]  (raw, unbounded)
watch_pred = Dense(428→1) → [256, 1]  (raw, unbounded)
eng_logits = Dense(428→4) → [256, 4]  (raw, unbounded)
```

### Loss Computation: Predictions → Loss Values

**Task-Specific Losses:**

```
L_ctr = BCEWithLogitsLoss(ctr_logits, ctr_labels)
        (combines sigmoid + BCE internally, numerically stable)

L_watch = MSELoss(watch_pred, watch_labels)
          (regression loss, unbounded)

L_eng = CrossEntropyLoss(eng_logits, eng_labels)
        (combines softmax + CE internally, numerically stable)
```

**Why NOT cross-entropy for watch time?**
- Cross-entropy expects probability (0-1) or distributions
- Watch time is unbounded (0-600+ seconds)
- MSE/regression loss is appropriate for continuous unbounded values

**Multi-Task Loss:**
```
L_total = 0.5 × L_ctr + 0.3 × L_watch + 0.2 × L_eng + λ × sum(W²)
(weights sum to 1.0; L2 regularization added)
```

**Batch example:**
```
L_ctr = 0.312 (average BCE over 256 examples)
L_watch = 156 (average MSE over 256 examples)
L_eng = 0.489 (average CE over 256 examples)
L_total = 0.5×0.312 + 0.3×156 + 0.2×0.489 + 5.0 = 52.054
```

### Backward Pass: Loss → Weight Updates

**Gradient Computation (For Every Parameter):**

```
For each weight W in model:
  dL/dW = gradient computed via chain rule

Example: CTR task head
  dL/d(ctr_logits) = d(BCEWithLogits)/d(logits)
  dL/dW_ctr = dL/d(ctr_logits) × d(ctr_logits)/dW_ctr

Backprop through shared representation:
  dL/d(shared) = sum of gradients from all 3 tasks
                (weighted by task loss magnitudes)

Backprop through deep network:
  dL/d(y_4) = dL/d(shared) × W_dense4^T × ReLU_gradient
  dL/d(y_3) = ... (repeat for layers 3, 2, 1)

Backprop through cross network:
  dL/d(W_l) = computed via element-wise multiply chain rule
```

**Where Gradients Vanish/Explode:**

1. **ReLU gradient:** If input < 0, gradient = 0 (that neuron's weights don't update for that example)
2. **Chain multiplication:** Gradient = upstream × w1 × w2 × w3 × ... × w_n
   - If many weights < 1: gradient → 0 (vanishing)
   - If many weights > 1: gradient → ∞ (explosion)
3. **Deep networks (10+ layers):** Multiplication of many (< 1) weights shrinks gradient exponentially

**For DCNv2 (4 layers deep):** Vanishing is rare. Batch norm helps if needed.

### Optimization: Gradient Descent Variants

**SGD with Momentum:**
```
velocity = momentum_coef × velocity + lr × gradient
W = W - velocity

Intuition: Accumulate gradients in consistent direction
           → accelerates in that direction
Momentum coef = 0.9 (typical)
```

**Adam (Standard for Ranking):**
```
m = 0.9 × m + 0.1 × gradient    (first moment: direction)
v = 0.999 × v + 0.001 × gradient²  (second moment: scale)

m_hat = m / (1 - 0.9^t)
v_hat = v / (1 - 0.999^t)

W = W - lr × m_hat / (sqrt(v_hat) + ε)

Why: Per-parameter adaptive learning rate
     Different params have different gradient scales
     Auto-adjust learning rate per param
     Faster convergence, robust to learning rate choice
```

**AdamW (Modern Improvement):**
```
Same as Adam, but weight decay applied separately:

W = W - lr × m_hat / (sqrt(v_hat) + ε) - weight_decay × W

Benefit: Decouples weight decay from adaptive learning rate
         More predictable regularization
         Consistent across parameters
```

### Learning Rate Scheduling

**Why not constant learning rate?**
- Too high early: random init → unstable
- Too low late: slow convergence, stuck in local minima

**Strategies:**

Warm-up + Cosine Decay (modern, recommended):
```
Phase 1 (epochs 0-10): Linearly increase from 0 → max_lr
Phase 2 (epochs 10-100): Cosine decay from max_lr → min_lr
Phase 3 (epochs 100+): Constant min_lr (plateau)
```

### Serving: Predictions to Rankings

**Input:** 100 candidates for a user

**Forward pass:** [100, 300] → predictions {ctr, watch, eng}

**Score compositing:**
```
For each candidate:
  score = 0.5 × p_ctr
        + 0.3 × (p_watch / 600)  (normalize to 0-1)
        + 0.2 × max(p_eng)

Rank top-10 by score
```

**Latency budget (100ms total):**
```
Load features: 10ms
Preprocess: 5ms
Forward pass: 50ms
Score + rank: 20ms
Return: 5ms
─────────
Total: 90ms ✓
```

### Production Checklist

**Before training:**
- [ ] Data pipeline tested (features extracted, normalized, no NaN)
- [ ] Train/val/test split created
- [ ] Hyperparameters configured (lr=0.001, batch=256, λ=0.001)
- [ ] Optimizer chosen (Adam recommended)
- [ ] Loss weights set (0.5 / 0.3 / 0.2)

**During training:**
- [ ] Monitor loss curves (should decrease smoothly)
- [ ] Monitor per-task metrics (CTR AUC, watch corr, eng precision)
- [ ] Check gradient norms (0.01-0.1 range)
- [ ] Check activation sparsity (< 80% ReLU zeros)
- [ ] Watch for overfitting (train loss << val loss)

**After training:**
- [ ] Evaluate on test set
- [ ] Save model with version (ranking_v2_2026-09-01)
- [ ] Document performance summary

**Serving:**
- [ ] Model latency < 100ms
- [ ] Numerical stability (no NaN/∞)
- [ ] A/B test infrastructure ready
- [ ] Monitoring dashboards up

**Production:**
- [ ] Monitor latency (alert if > 120ms)
- [ ] Monitor business metrics (CTR, watch, engagement)
- [ ] Periodic retraining (weekly/monthly)
- [ ] Rollback plan if metrics drop

---

*Consolidates: Q65-Q72 (Module 4.3), Q73 (Module 4.4), Q74-Q77 (Module 4.5), Q78 (Module 4.6 - logits learning)*

---

## Part 8: A/B Testing & Production Experimentation

### Why A/B Testing (Offline ≠ Online)

**Problem:**
```
Offline (training): Test AUC = 0.82 (looks good!)
Online (production): Metrics flat or down

Why the gap?
  - Data distribution changed (user behavior drifted)
  - Ranking change alters user behavior (feedback loops)
  - Missing effects in offline metrics (collaborative signals)
  - Canary deployment catches bugs, but not effectiveness
```

**Solution:** A/B test to validate hypothesis on real users

### Experiment Design

**Hypothesis (Specific, Testable):**
```
"Adding explicit feature interactions via cross network 
 will improve watch time by 3-5% compared to deep network alone"

Success metric: Watch time (seconds watched)
Guard rails: CTR drop < 2%, DAU stable
```

**Variant Design:**
```
Control:       Old model (baseline)
Treatment A:   New model (DCNv2: cross + deep)

OR (multiple variants):
Control:       Model A
Treatment A:   Model B (6-layer cross)
Treatment B:   Model C (8-layer cross)
Treatment C:   Model D (10-layer cross)

Traffic split: 25% each (equal split for simplicity)
```

**Sample Size & Duration:**

At 10M DAU:
```
Effect size: 2-5% typical improvement
Power: 80% (standard industry)
Significance: α = 0.05 (p < 0.05)

Sample needed: ~100k users per variant

Duration:
  1 week:  Detects 10%+ effects (risk: novelty effects)
  2 weeks: Detects 5%+ effects (RECOMMENDED, steady-state by day 7)
  4 weeks: Detects 2.5%+ effects (for small, high-value changes)
```

### Metrics Strategy

**Primary Metrics (Optimize These):**
- Watch Time: Average seconds per session (scale: 195s, can detect 2.5% change)
- CTR: Click rate (scale: 8.5%, can detect 1.5% change)
- Engagement: Likes/shares/rewatches (scale: 3.2%, high variance)

**Secondary Metrics (Guard Rails - Never Harm):**
- DAU: Daily active users (alert if drop > 0.5%)
- Retention D7: % users back day 7 (alert if drop > 1%)
- Session Length: Minutes per session (alert if drop > 5%)
- Churn Rate: Monthly churn (alert if rise > 0.5pp)

**Business Metrics:**
- Revenue (ads + subscriptions)
- Creator satisfaction

### Running the Experiment

**Phase 1 (Day 0): Deployment**
- Train model, validate offline (no NaN, latency < 100ms)
- Gradually roll out: 1% → 10% → 25%
- Monitor for crashes, errors

**Phase 2 (Days 1-3): Ramp-up**
- Watch metrics closely
- Check for novelty effects (should stabilize by day 3-5)
- Verify predictions reasonable

**Phase 3 (Days 4-14): Steady State**
- Full experiment running
- Monitor daily metrics
- Accumulate data for statistical power

**Phase 4 (Day 14+): Analysis & Decision**
- Compute statistics
- Segment analysis (new users, geography, device)
- Make go/no-go decision

### Statistical Concepts

**Power = 1 - β (Probability of Detecting Real Effects)**
```
80% power means:
  If true improvement exists (3% watch time)
  80% chance you detect it (p < 0.05) ✓
  20% chance you miss it by random bad luck ✗

Why 80%? Balances cost (sample size) vs risk
  At 10M DAU, 2 weeks: can detect 2.5% improvements reliably
```

**Minimum Detectable Effect (MDE):**
```
Watch time MDE ≈ 2.5% (with 80% power, 2-week test)
CTR MDE ≈ 1.5%
Engagement MDE ≈ 5% (high variance)

If hypothesis is "3% watch boost":
  3% > 2.5% → can detect ✓
  
If hypothesis is "0.5% watch boost":
  0.5% < 2.5% → cannot detect reliably ✗
  (need 4+ weeks or 50% traffic)
```

### Common Pitfalls & Solutions

**Pitfall 1: Peeking (Checking Results Early)**
```
Problem: Day 7 shows +4% watch (p < 0.05), you ship
Risk: High variance on day 7 (small sample), might be false positive

Solution: Pre-commit to 2-week duration before starting
          Only analyze at day 14
```

**Pitfall 2: Multiple Comparisons**
```
Problem: Testing 10 metrics, expect ~0.5 false positives by chance
Solution: Define 1-2 primary metrics
          Use rest as guards (must not degrade)
          Bonferroni correction: α = 0.05 / 10 = 0.005
```

**Pitfall 3: Confounding Variables**
```
Problem: Ranking test + marketing campaign at same time
         Can't tell which caused watch time increase

Solution: Coordinate experiments (no major changes during test)
          Randomize by user_id (not by time/geography)
```

**Pitfall 4: Data Quality**
```
Problem: Training data has bugs (click labels wrong, watch time off 10%)
         Model learns from bad data, offline looks good, online crashes

Solution: Validate data before training
          Spot check labels by hand
          Sanity check online (old model still works?)
```

**Pitfall 5: Ignoring Segments**
```
Problem: Overall +3% watch time
         But new users -5% (harmed), returning users +4%

Solution: Pre-specify segment analysis
          If critical segment harmed, investigate
          Don't ship if harm > gain
```

### Analyzing Results

**Example Outcome:**
```
                    Control    DCNv2      Diff       p-value
Watch Time          195.2s     200.1s     +2.5%      < 0.01 ✓
CTR                 8.51%      8.31%      -2.4%      < 0.05 ✓
Engagement          3.21%      3.18%      -0.9%      > 0.05 (ns)
DAU                 10.0M      10.0M      +0.1%      > 0.05 (ns)
Retention D7        65.2%      65.3%      +0.1%      > 0.05 (ns)
Revenue             $2.1M      $2.15M     +2.4%      < 0.05 ✓

Segment: New Users
  Watch time: -1.5% ⚠️ (slight harm, small population)
```

**Decision Framework:**

✅ SHIP if:
- Primary metric improves (p < 0.05)
- Secondary metrics stable/improve
- No critical segment harmed
- Business case positive

❌ DON'T SHIP if:
- Primary improves but secondary degrades significantly
- Critical segment harmed (>2%)

⚠️ INVESTIGATE if:
- Mixed results (need more data or deeper analysis)

### Rollout Strategy

**Gradual Rollout (Recommended):**
```
Day 0: 1% canary (1 hour monitoring)
Day 1: 10% rollout (24h monitoring)
Day 2: 50% rollout (24h monitoring)
Day 3+: 100% if all healthy

Pros: Catch bugs early, limited blast radius
Cons: Takes 3-4 days to full launch
```

### Post-Launch Monitoring

**Week 1:** Verify metrics match experiment results
**Month 1:** Check long-term metrics stable, churn not rising
**Ongoing:** Monthly/quarterly retraining, watch for data drift

---

*Consolidates: Q79 (Module 4.7 - statistical power)*

*Last updated: 2026-09-01*
