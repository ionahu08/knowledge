# Module 4.3: Ranking Architecture Overview

---

## Learning Objectives

By the end of this module, you'll understand:

1. **Why ranking architecture differs from retrieval**
   - Retrieval: 3B items, 50ms latency, prioritize recall
   - Ranking: 100 items, 100ms latency, prioritize precision + multiple signals

2. **Why DCNv2 (Deep & Cross Network v2) is chosen**
   - Explicit feature interactions (cross network)
   - Implicit feature interactions (deep network)
   - Low-rank factorization for efficiency

3. **Explicit vs Implicit interactions**
   - What each captures
   - Why you need both
   - Tradeoffs

4. **How DCNv2 scores the top-100 candidates**
   - Architecture flow (user features → embeddings → interactions → task heads)
   - Multi-task output (CTR, watch time, engagement)
   - Composite scoring (blend three signals)

5. **When to use DCNv2 vs alternatives** (DeepFM, AutoInt, Wide&Deep)

---

## The Ranking Problem (Recap from 4.1)

**Input:** 100 candidates from retrieval stage (already relevant)
**Task:** Score each on three signals: CTR, watch time, engagement quality
**Constraints:** ~100ms latency, must handle multiple signals simultaneously
**Output:** Ranking order + confidence scores

**Key insight:** Ranking is NOT just "predict one number per item." It's "understand complex feature interactions that predict three different user behaviors."

---

## Part 1: Why Retrieval Architecture Doesn't Work for Ranking

### Retrieval Architecture (Two-Tower TTNN)

```
User Tower:                    Item Tower:
  user_id                        video_id
  watch_history           →        title (text)
  device                           category
         ↓                                ↓
  Embeddings                    Embeddings
         ↓                                ↓
    MLP [1024→512]              MLP [1024→512]
         ↓                                ↓
  64-dim vector      ←→ dot product ←→  64-dim vector
                            ↓
                        Similarity
                        (0 to 1)
```

**Why TTNN works for retrieval:**
- Scalable: Precompute item tower offline
- Fast: Single dot product per candidate
- Effective: Learns user-item matching

**Why TTNN FAILS for ranking:**

1. **Only captures user-item similarity, not feature interactions**
   - Example: Two videos both have high similarity to user
   - TTNN can't distinguish "user clicks this, but watches that one longer"
   - Missing interaction: user interest × video length × time of day

2. **Can't handle multiple outputs simultaneously**
   - TTNN outputs single score (similarity)
   - Ranking needs: P(click), E[watch time], P(engagement)
   - These three signals interact (clickbait vs genuine interest)

3. **No feature interaction modeling**
   - User tower: learns user representation (dim-reduced)
   - Item tower: learns item representation (dim-reduced)
   - But: user interest × video category interaction lost in dim reduction
   - Example: "sports fans + sports video" vs "casual user + sports video" → different behaviors

**Concrete example:**
```
Two videos, both high TTNN similarity to user (0.85):
  Video A: 10-sec sports clip, user is sports fan, at 8pm (binge time)
  Video B: 120-sec educational video, user is casual, at 8am (hurry time)

TTNN ranking:
  Both score 0.85 (identical!)
  Can't distinguish despite different expected behaviors

DCNv2 ranking:
  Video A: P(click)=0.9, E[watch]=250s, P(like)=0.6
  Video B: P(click)=0.3, E[watch]=80s, P(like)=0.1
  
  Why? DCNv2 models:
    - user_sport_affinity × video_sport_content interaction
    - user_context (time of day) × video_length interaction
    - engagement_type × video_educational_value interaction
```

---

## Part 2: Feature Interaction Problem

### The Core Challenge

Ranking has ~300 input features (user, item, context):
```
User: 55 features
  - user_id, age, gender, region
  - watch_history (aggregated: total, last 7 days, trending)
  - device, connection_type
  - time_of_day, day_of_week, season
  - interests (sports, music, comedy...)

Item: 250 features
  - video_id, title (text), category
  - creator info (follower count, upload frequency)
  - content features (duration, language, quality)
  - temporal (upload_time, trend_score)
  - engagement (likes, shares, click rate)

Context: 30 features
  - user_video_history (how many similar videos watched)
  - position_in_feed (1st, 2nd, ...)
  - previous_actions (clicked, liked, shared)
```

### Why Raw Features Don't Work

```
Raw features: [f_1, f_2, ..., f_300]
              
Linear model: y = w_0 + sum(w_i * f_i)

Problem: No interactions!
  Example: "user_sport_interest × video_sport_content" is ignored
           Model treats each feature independently
           
Result: CTR prediction doesn't capture that sports fans click sports videos more
        Watch time prediction ignores user_available_time × video_duration match
        Engagement prediction misses "trending topic × user_interest" effect
```

### Types of Interactions

**Pairwise interactions:** f_i × f_j
```
Example: user_sport_interest × video_sport_content
         user_age × video_category (different ages prefer different content)
         user_time_available × video_length
```

**Higher-order interactions:** f_i × f_j × f_k
```
Example: user_age × video_category × time_of_day
         user_region × creator_region × trending_score
```

**Problem:** 300 features → ~45,000 pairwise interactions
            → ~13.5M three-way interactions
            
Can't model all of them (too many parameters, overfitting risk)

---

## Part 3: DCNv2 Architecture (Deep & Cross Network v2)

### High-Level Design

```
Input Features (300 dims)
    ↓
Embedding Layer (convert categorical to dense)
    ↓
    ├─→ Cross Network (4-6 layers)      [Explicit interactions]
    │        ↓
    │    Structured feature interactions
    │    (x_l = x_0 ⊙ (w_l^T x_{l-1}) + x_{l-1})
    │        ↓
    └─→ Deep Network (MLP)              [Implicit interactions]
         ↓
    [1024 → 512 → 256 → 128]
         ↓
    Dense feature interactions
         ↓
    Concatenate cross + deep outputs
         ↓
Task Heads (one per signal)
    ├─→ Click head (sigmoid) → P(click)
    ├─→ Watch>30s head (sigmoid) → P(watch>30s)
    ├─→ Engagement head (softmax) → P(like/share/rewatch)
    └─→ Watch duration head (regression) → E[watch time]
         ↓
Composite Score = 0.5*P(click) + 0.3*E[watch]/600 + 0.2*P(engagement)
```

### Why This Design?

**Explicit Interactions (Cross Network):**
- Captures structured, interpretable feature interactions
- Example: user_sport_interest crosses with video_sport_content
- Efficient: 4-6 layers vs 10+ MLP layers
- Interpretable: Can inspect learned interaction patterns

**Implicit Interactions (Deep Network):**
- Captures complex, hard-to-interpret interactions
- Example: combination of [user_age, video_length, time_of_day, category] → watch time
- Flexible: MLP can model any non-linear pattern
- Powerful: Deep learning strength

**Why not just one?**
- Cross-only: Misses complex interactions (deep patterns)
- Deep-only: Redundant computation, harder to optimize (need many layers)
- Both: Complements each other, faster convergence

---

## Part 4: Explicit Interactions (Cross Network)

### How It Works

**Cross network formula (simplified):**
```
x_{l+1} = x_0 ⊙ (w_l^T x_l) + x_l

Where:
  x_0 = original input features
  x_l = output at layer l
  w_l = learnable weight vector at layer l
  ⊙ = element-wise multiplication
```

**In English:**
```
At each layer:
  1. Compute interaction: w_l^T x_l (dot product, outputs scalar)
  2. Scale input: x_0 ⊙ scalar (each input feature scaled by same scalar)
  3. Residual: add previous layer output x_l
  4. Result: x_{l+1} combines scaled inputs + residual
```

### Example (2-layer cross network)

```
Input: x_0 = [user_age=0.6, video_category_sports=0.9, video_length=0.4]

Layer 0:
  w_0 = [0.2, 0.3, 0.1]  (learned)
  
  Interaction: w_0^T x_0 = 0.2*0.6 + 0.3*0.9 + 0.1*0.4 = 0.39 (scalar)
  
  Scale inputs: x_0 ⊙ 0.39 = [0.6*0.39, 0.9*0.39, 0.4*0.39] 
                            = [0.23, 0.35, 0.16]
  
  Residual: add x_0 = [0.23+0.6, 0.35+0.9, 0.16+0.4] = [0.83, 1.25, 0.56]
  
  x_1 = [0.83, 1.25, 0.56]

Layer 1:
  w_1 = [0.1, 0.5, 0.2]  (learned)
  
  Interaction: w_1^T x_1 = 0.1*0.83 + 0.5*1.25 + 0.2*0.56 = 0.797 (scalar)
  
  Scale inputs: x_0 ⊙ 0.797 = [0.6*0.797, 0.9*0.797, 0.4*0.797]
                             = [0.48, 0.72, 0.32]
  
  Residual: add x_1 = [0.48+0.83, 0.72+1.25, 0.32+0.56] = [1.31, 1.97, 0.88]
  
  x_2 = [1.31, 1.97, 0.88]  ← Cross network output
```

### What's Being Learned?

**Layer 0 (w_0 = [0.2, 0.3, 0.1]):**
- High weight on video_category_sports (0.3)
- Medium weight on user_age (0.2)
- Low weight on video_length (0.1)

**Interpretation:** "Interaction strength varies by feature importance"
- Sports content is most important for feature interactions
- User age matters moderately
- Video length matters least

**Layer 1 (w_1 = [0.1, 0.5, 0.2]):**
- Weights shift based on Layer 0 output x_1
- Allows multi-hop interactions (feature A interacts with B, then with C)

### Why Low-Rank Factorization?

**Full cross network would have:**
- Each w_l is full vector (300 dims)
- 6 layers × 300 weights = 1,800 parameters

**With low-rank factorization (rank=32):**
```
Instead of w_l (300-dim):
  w_l = W_l1 × W_l2^T
  Where W_l1 is 300×32, W_l2 is 300×32
  
Total: 6 layers × 2 × 300 × 32 ≈ 115,200 parameters

Trade-off:
  Pro: Fewer parameters → faster training, less overfitting
  Con: Slightly less expressive (rank-32 limit)
  
In practice: Rank-32 is sufficient, diminishing returns beyond that
```

---

## Part 5: Implicit Interactions (Deep Network)

### Architecture

```
Input: 300 dims (original features + embeddings)
  ↓
MLP Layer 1: 300 → 1024 dims
  ReLU activation
  Batch norm (optional)
  Dropout (0.1)
  ↓
MLP Layer 2: 1024 → 512 dims
  ReLU activation
  Batch norm
  Dropout (0.1)
  ↓
MLP Layer 3: 512 → 256 dims
  ReLU activation
  Batch norm
  Dropout (0.1)
  ↓
MLP Layer 4: 256 → 128 dims
  (No activation, pass to task heads)
  ↓
Deep Network Output: 128 dims
```

### Why MLP Works for Implicit Interactions

**ReLU activation:**
```
ReLU(x) = max(0, x)

Why ReLU?
  - Introduces non-linearity (can model f(x) ≠ w*x)
  - Computationally cheap (just max operation)
  - Empirically works great (AlexNet breakthrough)
  
Example: 
  Two MLP layers can model:
    y = ReLU(w_1*x + b_1)  [outputs 0 or (w_1*x + b_1)]
    y = ReLU(w_2*y + b_2)  [outputs 0 or (w_2*[0 or ...] + b_2)]
  
  Result: Piecewise linear function, can approximate any continuous function
  (with enough layers + widths)
```

**Depth progression (300 → 1024 → 512 → 256 → 128):**
- Layer 1: EXPAND from 300 to 1024 (capture all possible interactions initially)
- Layers 2-4: CONTRACT (learn which interactions matter)
- Final: 128 dims (compressed, most important interactions only)

Why?
```
Layer 1 (300→1024): Create all possible interaction candidates
  Example: 300 inputs, each ReLU neuron can learn different combination
           1024 neurons = 1024 different interaction patterns

Layers 2-4 (shrink): Select which interactions matter
  Example: 512 neurons select ~50% of most important patterns from 1024
           256 neurons select ~50% from 512
           128 neurons select ~50% from 256 (most critical patterns)
```

---

## Part 6: Combining Cross + Deep

### Concatenation

```
Cross Network Output: 300 dims
                       ↓
                  [cross_1, cross_2, ..., cross_300]

Deep Network Output: 128 dims
                      ↓
                [deep_1, deep_2, ..., deep_128]

Concatenated: 428 dims
              ↓
       [cross_1...300, deep_1...128]
```

### Why Concatenate?

**Complementary information:**
- Cross: Explicit feature pairs (user_interest × video_content)
- Deep: Implicit patterns (complex combinations)

**Example:**
```
Cross captures: user_sports_fan=1 × video_sports_tag=1 → strong signal
Deep captures: user_age=25 × video_length=120s × time_of_day=8pm → complex interaction

Together: User profile × content × context × time = rich prediction
```

### Before Task Heads

```
Concatenated (428 dims)
     ↓
Final Integration Layer (optional):
  428 → 256 dims (dense layer)
  ReLU
     ↓
Task Heads Split
```

---

## Part 7: Task Heads (Multi-Task Output)

### Why Multiple Heads?

Ranking needs three signals simultaneously:
1. **CTR**: P(user will click)
2. **Watch Time**: E[seconds watched | clicked]
3. **Engagement**: P(like | watched > 30s)

**Why not just one score?**
```
Single score doesn't capture:
  - Video A: P(click)=0.8, E[watch]=10s → clickbait
  - Video B: P(click)=0.6, E[watch]=300s → engaging

Single score would rank A higher (higher P(click))
But user satisfaction = watch time, not just clicks!

Solution: Predict all three, blend at serving time
```

### Architecture

```
Shared Features (428 dims after cross+deep)
     ↓
     ├─→ Click Head
     │    Linear: 428 → 1
     │    Sigmoid: → P(click) ∈ [0,1]
     │    Loss: BCE
     │
     ├─→ Watch>30s Head
     │    Linear: 428 → 1
     │    Sigmoid: → P(watch>30s) ∈ [0,1]
     │    Loss: BCE
     │
     ├─→ Engagement Head
     │    Linear: 428 → 4 (for 4 classes: none/like/share/rewatch)
     │    Softmax: → [P(none), P(like), P(share), P(rewatch)]
     │    Loss: Cross-Entropy
     │
     └─→ Watch Duration Head (optional)
          Linear: 428 → 1
          No activation: → E[watch_time]
          Loss: MSE
```

### Why Shared Features?

**All heads share the 428-dim cross+deep output:**

Benefit 1: **Parameter efficiency**
```
Separate networks:
  Cross (300 params) + Deep (300→1024→512→256) + Click head + Watch head + Engagement head
  = 300 + (300*1024 + 1024*512 + 512*256) + 428 + 428 + 428 + ...
  = ~700k parameters

Shared features:
  Cross + Deep shared (300 + 650k) + heads (428*1 + 428*1 + 428*4 + ...)
  = ~650k + 2k
  = ~100× fewer parameters in heads!
```

Benefit 2: **Positive transfer**
```
All three tasks (CTR, watch time, engagement) are driven by similar factors:
  - User interests predict all three
  - Video quality predicts all three
  - Shared representations are more robust

Multi-task learning: Each task helps the other learn better
```

---

## Part 8: Scoring at Serving Time

### Composite Score

```
At inference time, we have three predictions:
  P(click) = 0.7
  P(watch>30s) = 0.6
  P(engagement) = [0.6, 0.2, 0.15, 0.05]  (prob of each class)

Composite Score = 0.5 * P(click) + 0.3 * P(watch>30s) + 0.2 * max(P(engagement))

Example:
  Score = 0.5 * 0.7 + 0.3 * 0.6 + 0.2 * 0.6
        = 0.35 + 0.18 + 0.12
        = 0.65

Weights [0.5, 0.3, 0.2]:
  CTR weighted most (click is primary signal)
  Watch time weighted moderately (measure of engagement)
  Engagement weighted least (rare, but high quality signal)
```

**Why blend at serving, not in training?**
```
Option 1: Blend in loss during training
  Single loss = 0.5*L_CTR + 0.3*L_watch + 0.2*L_engagement
  
  Downside: Single blending, can't adapt per use case
            Hard to A/B test different weights
            
Option 2: Predict all three, blend at serving (✓ Used)
  L_CTR, L_watch, L_engagement trained separately
  
  Upside: Flexible blending, can A/B test weights
          Can use different blends for different user segments
          Can easily add new signals later
```

---

## Part 9: DCNv2 vs Alternatives

### Comparison Table

| Architecture | Explicit Interactions | Implicit Interactions | Efficiency | Interpretability | Interview Popularity |
|---|---|---|---|---|---|
| **DCNv2** | ✅ Cross Network | ✅ Deep MLP | ✅ High (low-rank) | ✅ Medium (inspect cross) | ⭐⭐⭐⭐⭐ |
| **DeepFM** | ⚠️ Factorization Machine | ✅ Deep MLP | ⚠️ Medium (factorization overhead) | ⚠️ Low | ⭐⭐⭐ |
| **Wide & Deep** | ✅ Wide layer (handcrafted) | ✅ Deep MLP | ✅ High | ⚠️ Low (wide requires manual feature selection) | ⭐⭐⭐ |
| **AutoInt** | ⚠️ Multi-head attention | ✅ Deep MLP | ⚠️ Medium (attention is O(d²)) | ⚠️ Low | ⭐⭐ |
| **xDeepFM** | ⚠️ Compressed Interaction Network | ✅ Deep MLP | ⚠️ Medium | ⚠️ Low | ⭐⭐ |

### Why DCNv2 Wins for Ranking

**Pros:**
1. **Efficient explicit interactions:** Cross network is O(d), not O(d²) like attention
2. **Interpretable:** Can inspect learned interactions
3. **Converges fast:** Structured interactions help optimization
4. **Proven:** Google, YouTube use it in production
5. **Flexible:** Works with any input features, any number of tasks

**Cons:**
1. **Cross network captures up to 6-layer depth interactions only** (rarely a limit)
2. **Simpler than attention** (but that's usually a pro)

---

## Part 10: When to Use Each Architecture

### Use DCNv2 if:
- ✅ Multi-task ranking (CTR, watch time, engagement)
- ✅ Many features (100+)
- ✅ Need interpretability
- ✅ Interview preparation (most common question)
- ✅ Production system with latency constraints

### Use DeepFM if:
- ✅ Simpler implementation needed
- ✅ Second-order interactions sufficient (pairwise only)
- ⚠️ Less flexible for multi-task

### Use Wide & Deep if:
- ✅ Have carefully handcrafted "wide" features (memorization patterns)
- ⚠️ More engineering work to maintain

### Use AutoInt if:
- ✅ Have unlimited latency budget
- ✅ Want to experiment with attention mechanisms
- ⚠️ Overkill for most ranking problems

---

## Interview Checklist

### 🔴 CRITICAL Questions (Expect These)

**Q1: "Walk me through your ranking architecture."**
> Answer should cover:
> - Input: 300 features from retrieval + context
> - Cross network: Structured explicit interactions (layers, low-rank)
> - Deep network: Implicit interactions (MLP with ReLU)
> - Task heads: Multi-task (CTR, watch time, engagement)
> - Output: Composite score from blending three signals

**Q2: "Why DCNv2 and not just a deep network?"**
> Answer:
> - Deep-only: Would need 10+ layers to capture explicit interactions inefficiently
> - Cross network: Captures pairwise interactions efficiently in 4-6 layers
> - Together: Cross handles structured patterns, Deep handles complex patterns
> - Result: Faster convergence, better performance

**Q3: "How do you handle multiple engagement signals?"**
> Answer:
> - Train three heads: P(click), P(watch>30s), P(engagement class)
> - Share intermediate representations (428-dim cross+deep)
> - Positive transfer: All three driven by similar user/item factors
> - Serve: Blend with weights [0.5, 0.3, 0.2] at inference
> - A/B test: Can change weights without retraining

### 🟡 HIGH Priority Questions

**Q4: "Explain cross network formula and low-rank factorization."**
> x_{l+1} = x_0 ⊙ (w_l^T x_l) + x_l
> Why low-rank: Trade slight expressiveness for 10× fewer parameters

**Q5: "Why concatenate cross and deep, not add or average?"**
> - Cross captures explicit patterns (interpretable)
> - Deep captures implicit patterns (learned)
> - Concatenate: Both information preserved
> - Add/average: Lose one or compress both

**Q6: "How do you prevent overfitting with 428 dims going into task heads?"**
> - Each head is linear only: 428 → 1 (simple, can't overfit)
> - Dropout in deep network (0.1)
> - L2 regularization on cross weights
> - Multi-task learning (shared features regularize each other)

### 🟡 MEDIUM Priority Questions

**Q7: "Why is ranking different from retrieval in terms of architecture?"**
> - Retrieval: TTNN (user tower + item tower) captures user-item matching
> - Ranking: DCNv2 (cross + deep) captures feature interactions
> - Retrieval optimizes for speed (one dot product)
> - Ranking optimizes for accuracy (can afford more compute)

**Q8: "How would you debug if ranking performance drops?"**
> - Check cross network weights (are explicit interactions still learning?)
> - Check deep network output (is it changing? gradient flow ok?)
> - A/B test: Try removing cross network (if drop is huge, cross matters)
> - Visualize: T-SNE on 428-dim cross+deep output

---

## Key Takeaways

1. **Retrieval ≠ Ranking Architecture**
   - Retrieval (TTNN): Scalability via precomputation
   - Ranking (DCNv2): Accuracy via feature interactions

2. **Explicit vs Implicit Interactions**
   - Cross Network: Interpretable pairwise interactions
   - Deep MLP: Complex, learned interactions
   - Both: Complement each other

3. **Multi-Task Learning**
   - Three signals (CTR, watch, engagement) share representations
   - Positive transfer: Each task helps the other
   - Serve: Blend predictions with configurable weights

4. **Why DCNv2 Wins**
   - Efficient (low-rank, sparse parameter updates)
   - Interpretable (can inspect cross weights)
   - Proven (production system validation)
   - Fast convergence (structured interactions)

---

## Checkpoint Questions

Answer these to verify understanding:

1. **Conceptual:** Why doesn't TTNN (retrieval architecture) work for ranking? What's missing?

2. **Architecture:** Draw the full flow from 300 input features to three task head outputs.

3. **Explicit vs Implicit:** Give an example of an explicit interaction captured by cross network and an implicit interaction captured by deep network.

4. **Trade-offs:** Why low-rank factorization in cross network? What's the tradeoff?

5. **Multi-task:** Why predict three signals instead of one composite signal during training?

6. **Design Decision:** If ranking performance drops 5%, how would you debug the cross network vs deep network?

7. **Alternatives:** When would you choose DeepFM over DCNv2?

8. **Production:** At inference time, you have three predictions. How do you score and rank?

---

**Last updated:** 2026-08-31  
**Status:** Complete - Ready for architecture deep-dive
**Next:** Module 4.4 (Cross Network Details), 4.5 (Deep Network Details), 4.6 (Task Heads)
