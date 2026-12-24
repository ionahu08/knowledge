# Q&A: Part 1 - Foundation & Theory

**Topics covered:**
- 1.1 Problem Definition & Business Objectives
- 1.2 Neural Network Fundamentals
- 1.3 Contrastive Learning Theory
- 1.4 Multi-Task Learning Theory

**Purpose:** Append-only record of questions asked and settled answers from Part 1 modules.

---

## Q&A Entries (Chronological)

### 1. Multiple Retrieval Sources & Ensembling

> **Q:** Beyond TTNN collaborative filtering, what other retrieval sources can be considered? How do you blend results from different sources?

**Summary:** Real systems use ensemble retrieval-multiple sources combined to improve coverage and diversity:
- Neural Collaborative Filtering (TTNN)
- Content-Based (similarity to past items)
- Popularity-Based (trending, helps new creators)
- Graph-Based (social, creator connections)
- Keyword/Search-Based

Blending example: 40 videos from TTNN + 30 popularity + 20 content-based + 10 graph = 100 candidates for ranking.

> **SUPERSEDED (2026-12-07):** the production blend has five sources, including item-based CF: TTNN 35, content-based 25, item-based CF 15, popularity 15, social 10, see core 1.1 and 3.4.

**Why it matters:** Solves the diversity problem naturally; new creators can surface through multiple sources rather than only collaborative filtering.

**Deep dive needed:** Duplicate handling across sources, weighting strategies, cold-start handling per source.

*Context: Part 1.1 discussion on scale problem and three-stage architecture*

---

### 2. Terminology: Collaborative Filtering vs Two-Tower Architecture

> **Q:** Is TTNN the same as Collaborative Filtering? I thought CF was independent from TTNN.

**Clarification:**
- **Two-Tower Neural Network (TTNN)** = *Architecture* (how you implement)
  - User tower + item tower + similarity computation
- **Collaborative Filtering (CF)** = *Principle* (what you optimize)
  - Learn from user-item interactions ("users who liked X also liked Y")

CF can be implemented multiple ways (matrix factorization, TTNN, graph-based, etc.). TTNN is one implementation of CF, not synonymous with it.

**Better terminology:** "Neural Collaborative Filtering using TTNN" vs "Traditional CF using Matrix Factorization"

**Deep dive needed:** When to use each CF implementation; trade-offs between them; hybrid approaches mixing CF with content.

*Context: Part 1.1 discussion on retrieval sources*

---

### 3. Cold-Start Problem for New Creators

> **Q:** All metrics (CTR, watch time, engagement) require interaction history. How do you handle new creators with no history?

**Summary:** New creators have zero signals, making them invisible to engagement-based recommendation. This is the cold-start problem.

**Open solutions to explore:**
- Popularity-based retrieval source (surface new content)
- Content-based matching (similarity to existing high-quality content)
- Creator reputation bootstrapping (verified creators get initial boost)
- Explore/exploit trade-off (allocate some traffic to low-confidence recommendations)

**Deep dive needed:** Which approach works best; trade-offs between fairness and accuracy.

**Covered in:** Module 6.4 (Multiple Retrieval Sources), Module 6.6 (Production deployment with cold-start strategies)

*Context: Subsection 1.1.2 - Business Objectives discussion*

---

### 4. How to Combine Multiple Signals (CTR + Watch Time + Engagement)

> **Q:** How do you combine these three signals? Is it multi-task learning with weighted combination? Are there other approaches?

**Summary:** Need to turn three different signals (click, duration, engagement) into a single ranking score.

**Potential approaches:**
- Multi-task learning with separate heads, combine outputs with weights
- Feature engineering: derive composite label from signals (e.g., "positive = click AND watch>30%")
- Weighted ensemble at inference time (score = w1*p_click + w2*p_watch + w3*p_engagement)
- Learning-to-rank approach (learn combination function)

**Trade-offs to explore:**
- Separate heads vs single label
- Fixed weights vs learned weights
- Task weighting strategy (how to balance rare signals like engagement vs common signals like click)

**Deep dive needed:** Which approach generalizes best; when to use each; how to set weights.

**Covered in:** Module 1.4 (Multi-Task Learning Theory), Module 2.4 (Labeling Strategy), Module 4.7-4.8 (Ranking: Multi-Task Loss, Class Imbalance)

*Context: Subsection 1.1.2 - Business Objectives discussion*

---

### 5. Watch Time Bias Toward Long Videos

> **Q:** Watch time metric may favor long videos. Is completion rate (%) better than raw duration?

**Summary:** Raw watch_duration biases toward long-form content. Completion rate normalizes by video length.

**Trade-offs:**
- Raw duration: captures how much time user spent (engagement signal)
- Completion rate: captures satisfaction independent of video length (quality signal)
- May need both: "User watched 80% of a 30-second video" is different from "User watched 80% of a 10-minute video"

> **SUPERSEDED in part (2026-12-08):** completion rate is not independent of video length. It favours short videos: a user who leaves after 15 seconds gives a 30-second video 50% and a 10-minute video 2.5%. Raw duration favours long videos and completion rate favours short ones. See core 2.4 (Raw Duration vs Completion Rate) and review R02 entry 24.

**Deep dive needed:** How to normalize; whether to use both; feature engineering best practices.

**Covered in:** Module 2.3 (Feature Engineering Techniques), Module 2.4 (Labeling Strategy - label definition and normalization)

*Context: Subsection 1.1.2 - Business Objectives discussion*

---

### 6. Multi-Task Learning Conflicts Between Labels

> **Q:** When different labels (click, watch>30%, engagement) are framed as multi-task heads, can they conflict? How to handle?

**Summary:** Multi-task learning assumes tasks help each other, but engagement signals can conflict:
- High CTR (easy click) vs high watch time (harder to achieve)
- Strong engagement (rare, high value) vs weak signals (common, noisy)
- Model must balance optimizing all tasks simultaneously

**Potential conflicts:**
- Optimizing for rare engagement signal pulls model away from common CTR signal
- Different tasks may have different precision/recall trade-offs
- Label imbalance (90% no-click, 2-5% engagement) creates gradient imbalance

**Deep dive needed:** When tasks conflict; how to detect and handle; task weighting strategies to resolve.

**Covered in:** Module 1.4 (Multi-Task Learning Theory - when does MTL help?), Module 4.8 (Class Imbalance in ranking)

*Context: Subsection 1.1.2 - Business Objectives discussion*

---

### 7. Alternative Label Engineering: Composite Binary Label

> **Q:** Instead of multi-task with separate heads, what if we derive a single composite label? E.g., positive = (click AND watch>30%) OR engagement, otherwise negative.

**Summary:** Engineer a new label that combines signals upfront, then solve as binary classification instead of multi-task.

**Approach:**
```
Positive label = (is_click AND watch_duration > 30s) OR is_engagement
Negative label = otherwise
```
Then train single model to predict this composite label.

**Pros:**
- Simplifies to binary classification (cleaner problem)
- Avoids multi-task weight tuning
- Explicit domain knowledge about what "good recommendation" means

**Cons:**
- Loses fine-grained information (lose signal of "just clicked but didn't watch")
- Hard to adjust weights later (need to retrain model)
- May throw away useful weak signals
- Information loss: model doesn't learn task relationships

**Trade-off vs multi-task:** Multi-task learns relationships between signals; composite label embeds them at label level.

**Deep dive needed:** When composite labels work; when multi-task is better; how to validate label definitions.

**Covered in:** Module 2.4 (Labeling Strategy - label definition and design), Module 4.7-4.8 (Multi-task loss vs single loss)

*Context: Subsection 1.1.2 - Business Objectives discussion*

---

### 8. Checkpoint Q1: Offline AUC != Online CTR Guarantee

> **Q:** If offline model achieves 0.93 AUC on test set, are you guaranteed it will improve CTR in production?

**Answer:** No. Multiple reasons for offline/online inconsistency:

1. **Position bias:** Offline has none; online has strong bias (top items get clicks)
2. **Selection bias:** Training data filtered by old system; model optimized for what was already shown
3. **Concept drift:** User preferences evolve; seasonal trends, new creators, freshness matter
4. **Feedback loops:** Recommendations influence future behavior, create self-reinforcing cycles

**Real risk:** Model learns "action videos high engagement" -> deploy -> recommend more action -> users click more -> data shifts -> model doubles down -> niche creators disappear -> long-term retention drops despite short-term CTR gain.

**Key insight:** Offline != Online. AUC is necessary but not sufficient. Need online A/B testing to validate.

*Context: Subsection 1.1.4 - Problem Formulation, Checkpoint Q1*

---

### 9. Checkpoint Q2: Why Watch Time Prediction Fails Online

> **Q:** Why might a model great at predicting watch time offline fail online?

**Answer:** Multiple failure modes:

1. **User behavior drift:** Preferences change seasonally (summer = short-form, winter = binges)
2. **Feature drift:** New creators shift feature distributions; avg creator age, verification rates change
3. **Data leakage:** Training accidentally used future information (e.g., "trending score" computed from future clicks)
4. **Sample vs population mismatch:** Test set (20-30 urban users) != production (50+ rural users)

**Most dangerous for watch time:**
- **Survivorship bias:** Trained on videos that survived moderation; online you serve new unvetted videos
- **Label delay:** Watch time takes time to observe; by the time you know "watched 30s," user already left

**Key insight:** Watch time is a delayed label. Model optimizes for 30-second watch, but real user satisfaction happens over time (retention, repeat views).

*Context: Subsection 1.1.4 - Problem Formulation, Checkpoint Q2*

---

### 10. Module 1.2: Subsection 1.2.1 - Dying ReLU Problem Clarification

> **Q:** Dying ReLU problem-why is it bad if value is 0.01? Doesn't 0.01 work fine?

**Answer:** You're intuitively right, and that's exactly why LeakyReLU exists!

**The real problem:** Gradient = 0 for x < 0
- When x < 0, ReLU outputs 0 AND gradient = 0
- Model can't learn for those data points
- Neuron can get stuck (never activates again)

**Your insight:** Small value like 0.01 helps
- LeakyReLU(x) = max(0.01*x, x) does exactly this
- Gradient = 0.01 even when x < 0 (not 0)
- Neurons can still learn

**Status:** [x] Clarified | Understanding: LeakyReLU is the fix

*Context: Module 1.2, Subsection 1.2.1*

---

### 11. Module 1.2: Subsection 1.2.1 - Output Layer Activation

> **Q:** Why use ReLU in hidden layers but NOT in output layer?

**Answer:** Output layer needs to preserve raw scores for sigmoid/softmax conversion

**Correct architecture:**
```
Hidden: Dense + ReLU     (learn features, inject non-linearity)
Output: Dense only       (raw scores, no activation)
   v
Then apply sigmoid/softmax (convert scores to probabilities)
```

**Why this order:**
- ReLU at output would clip negatives to 0
- Loses information (can't represent negative scores)
- Raw scores can be negative; sigmoid/softmax handles interpretation

**Status:** [x] Answered correctly

*Context: Module 1.2, Subsection 1.2.1*

---

### 12. Module 1.2: Subsection 1.2.2 - Batch Norm Checkpoint

> **Q:** Batch norm normalizes across which dimension: samples or features?

**Answer:** Normalizes **per-feature across samples** (axis=0)

**Mechanism:**
```
32 samples x 300 features
For each feature (1 to 300):
  - Compute mean across 32 samples
  - Compute std across 32 samples
  - Normalize that feature
```

**Train/test issue:**
- Training: batch_size=32, compute batch stats
- Test: batch_size=1, stats unreliable
- Solution: use running average from training

**Status:** [x] Answered correctly

*Context: Module 1.2, Subsection 1.2.2*

---

### 13. Module 1.2: Subsection 1.2.2 - Vanishing/Exploding Gradients

> **Q:** What are vanishing and exploding gradients? Why do they happen?

**Vanishing gradient:**
- Sigmoid derivative at extremes: ~0.007
- Chain rule: gradient *= 0.007 * 0.25 * 0.001...
- After 10 layers: gradient ~ 0
- Early layers don't learn

**Exploding gradient:**
- Large weights: gradient *= 10 * 20 * 30...
- After 10 layers: gradient = 10^100
- Weights become NaN/Inf

> **SUPERSEDED (2026-12-07):** the product of the per-layer factors 10 x 20 x ... x 100 is 10^10 x 10! = about 3.6e16, not 10^100 (core 1.2).

**Root cause:** Chain rule in backprop multiplies gradients
- Small values -> vanishing
- Large values -> exploding

**Solution:** Normalization keeps gradients in reasonable range (0.1 to 10)

**Status:** [x] Explained

*Context: Module 1.2, Subsection 1.2.2*

---

### 14. Module 1.2: Subsection 1.2.2 - L2 Normalization for Embeddings

> **Q:** Why L2 norm embeddings? Is it just for similarity=dot product and stability?

**Your understanding:** [x] Correct, but incomplete. Full picture:

1. **Similarity = dot product (cosine similarity)**
   - If ||a||=1 and ||b||=1, then dot(a,b) = cos(theta)
   - More efficient similarity computation

2. **Training stability**
   - Bounds embedding values: all ||x||=1
   - Prevents unbounded growth
   - Gradients stay reasonable

3. **FAISS efficiency (retrieval-specific)**
   - FAISS ANN search optimized for normalized embeddings
   - Faster approximate nearest neighbor search
   - Critical for 3B item catalog

4. **Interpretability**
   - Magnitude always 1; only direction varies
   - Direction captures semantic meaning
   - Easier to analyze learned embeddings

**Why retrieval specifically:**
- Must search 3B embeddings fast (FAISS requirement)
- Only direction matters for semantics
- Normalization decouples magnitude from semantics

**Status:** [x] Answered, expanded understanding

*Context: Module 1.2, Subsection 1.2.2*

---

### 15. Module 1.2: Subsection 1.2.3 - Dropout Scaling

> **Q:** How to scale activations at test time vs use inverted dropout? Show minimal example.

**Answer: Two approaches (inverted dropout better)**

**Approach 1: Scale at test time**
```python
# Training
y = Dense(100)(x)
y = Dropout(0.5)(y)        # activations ~half

# Testing
y = Dense(100)(x)
y = y / (1 - 0.5)          # scale back up
```

> **SUPERSEDED (2026-12-07):** for plain dropout the test-time line multiplies, y = y * (1 - 0.5), as in core 1.2. Dividing by (1 - 0.5) at test time doubles the activations. Inverted dropout divides during training and does nothing at test time.

**Approach 2: Inverted Dropout (during training)**
```python
# Training
y = Dense(100)(x)
mask = bernoulli(0.5)      # 50% ones, 50% zeros
y = y * mask / (1 - 0.5)   # drop AND scale immediately

# Testing
y = Dense(100)(x)          # no adjustment needed
```

**Why inverted is better:** No adjustment at test time, cleaner deployment

**Real practice:** Modern frameworks (PyTorch, TensorFlow) use inverted dropout by default
```python
model.eval()  # automatically disables dropout
# No manual scaling needed
```

**Status:** [x] Explained with minimal examples

*Context: Module 1.2, Subsection 1.2.3*

---

### 16. Module 1.2: Subsection 1.2.3 - Overfitting Detection Checkpoint

**Scenario:**
```
Epoch 1: train_loss=0.50, val_loss=0.52
Epoch 2: train_loss=0.40, val_loss=0.48
Epoch 3: train_loss=0.30, val_loss=0.47 <- plateau
Epoch 4: train_loss=0.20, val_loss=0.51 <- worse
Epoch 5: train_loss=0.10, val_loss=0.55
```

**Q1: When to stop training?**
- **Answer:** Epoch 3 (or checkpoint at epoch 3, not 4)
- **Reasoning:** Validation loss plateaued at epoch 3; epoch 4 proves overfitting started
- **Status:** [x] Correct

**Q2: Is this overfitting?**
- **Answer:** Yes, clear overfitting
- **Reasoning:** Training loss continues improving but validation worsens -> memorizing noise
- **Status:** [x] Correct

**Q3: Which regularization techniques help?**
- **Answer:** Dropout + L2 regularization + early stopping
- **Reasoning:**
  - Dropout: internal redundancy
  - L2: weight constraints
  - Early stopping: stop at epoch 3
- **Status:** [x] Correct (all three work together)

*Context: Module 1.2, Subsection 1.2.3*

---

### 17. Module 1.2: Subsection 1.2.4-1.2.5 - Untangle Three Concepts

> **Q:** I mixed gradient descent, L1/L2 regularization, and backpropagation. How do they fit together?

**They are THREE SEPARATE LAYERS, not mixed:**

**Layer 1: Backpropagation** (compute gradients)
- Computes: dLoss/dweights via chain rule
- Used by: gradient descent algorithms

**Layer 2: Loss Function Definition** (L1/L2 regularization)
- Defines: Total_Loss = MSE + lambda * sum(weights^2)
- Affects: which gradients backprop computes

**Layer 3: Gradient Descent** (update weights)
- Uses: gradient to update weights
- Formula: weights -= lr * gradient

**How together:**
1. Define loss: `Total_Loss = MSE + L2_penalty`
2. Backprop: compute `gradient = dTotal_Loss/dweights`
3. Update: `weights -= lr * gradient`

**Status:** [x] Clarified as three distinct layers

*Context: Module 1.2, Subsections 1.2.4-1.2.5*

---

### 18. Module 1.2: Subsection 1.2.4 - Three Optimization Algorithms (Formulas)

> **Q:** Give me clear formulas for simple GD vs SGD+momentum vs Adam.

**Algorithm 1: Simple Gradient Descent**
```
For each batch:
  gradient = backprop(weights, batch)
  weights = weights - learning_rate * gradient
```

**Algorithm 2: SGD with Momentum**
```
Initialize: velocity = 0, momentum = 0.9

For each batch:
  gradient = backprop(weights, batch)
  velocity = momentum * velocity + gradient
  weights = weights - learning_rate * velocity
```

**Why:** Accumulates velocity in consistent direction; accelerates learning

**Algorithm 3: Adam**
```
Initialize: m = 0, v = 0, beta1 = 0.9, beta2 = 0.999

For each batch (t = 1, 2, 3, ...):
  gradient = backprop(weights, batch)
  m = beta1 * m + (1 - beta1) * gradient         (momentum)
  v = beta2 * v + (1 - beta2) * gradient^2      (variance)
  m_hat = m / (1 - beta1^t)                      (bias correct)
  v_hat = v / (1 - beta2^t)
  weights = weights - lr * m_hat / sqrt(v_hat + eps)
```

> **SUPERSEDED (2026-12-07):** the update is m_hat / (sqrt(v_hat) + eps), with eps outside the root, as in core 1.2. Inside the root the same eps floors the denominator at 1e-4 instead of 1e-8.

**Why:** Adaptive per-parameter learning rates; combines momentum + variance scaling

**Comparison:**
- Simple GD: slow, oscillates
- SGD+momentum: faster, smooth
- Adam: fastest, adaptive per-parameter, standard in practice

**Status:** [x] All three formulas explained

*Context: Module 1.2, Subsection 1.2.4*

---

### 19. Module 1.2: Subsection 1.2.5 - Use Cosine Annealing by Default?

> **Q:** Do we use cosine annealing by default? Skip the other two?

**Short answer:** Yes, cosine annealing is the safe default.

**Practical recommendation:**
- **Production:** Cosine annealing (works well, minimal tuning)
- **Research papers:** Whatever the paper uses
- **Quick experiments:** Skip scheduling entirely, use fixed lr

**Should you memorize all three?**
- **Know:** Yes (appears in papers, shows understanding)
- **Use:** No, just cosine annealing

**Your ranking model:** Uses cosine annealing by default

**Status:** [x] Clarified

*Context: Module 1.2, Subsection 1.2.5*

---

### 20. Module 1.2: Subsection 1.2.5 - Cosine Annealing Plot & Formula

> **Q:** Plot shows low->high->low but description says "start high, gradually decrease." They don't match!

**You're RIGHT. My plot was WRONG. I apologize.**

**Correct formula:**
```
lr(t) = lr_min + 0.5 * (lr_max - lr_min) * (1 + cos(pi * t / T))

t = 0:   cos(0) = 1,     lr = lr_max (START HIGH)
t = T/2: cos(pi/2) = 0,   lr = middle
t = T:   cos(pi) = -1,    lr = lr_min (END LOW)
```

**Correct plot:**
```
lr
lr_max |*________________
       | \
       |  \
middle |   *
       |    \
       |     \
lr_min |      *___
      +-----*----- time
      0    T/2    T
```

**Correct description:** "Starts high, gradually decreases to low"

**Correct intuition:**
- Early: lr=0.001 (big steps, far from optimum)
- Middle: lr=0.0005 (medium steps)
- Late: lr=0.00001 (tiny steps, fine-tuning)

**Status:** [x] Corrected

*Context: Module 1.2, Subsection 1.2.5*

---

### 21. Module 1.3: Subsection 1.3.1 - Why Contrastive Over Cross-Entropy

> **Q:** Why does contrastive learning (InfoNCE) handle retrieval better than cross-entropy loss?

**Answer: Two fundamentally different problems**

**Cross-entropy loss (classification):**
```
Loss = -log(P(correct_class | 1M training classes))
```
- Trains model to discriminate among K classes it saw during training
- At inference: Can only score those K classes (1M in this case)
- Problem: New items (from 3B catalog, not in training) have no learned representation

**Contrastive loss (InfoNCE):**
```
Loss = -log(P(positive | random negatives))
```
- Trains model on a *principle*: "positive scores high, random items score low"
- At inference: Principle generalizes to *any* items (seen or unseen)
- Reason: Loss doesn't learn specific class mappings; it learns a ranking rule

**Key insight:** Cross-entropy learns *class identities* (class A != class B). Contrastive learns *relative ranking* (positive > negative).

**Why it matters for retrieval:**
- Training: 1M user-video pairs
- Inference: Need to rank from 3B videos
- Only contrastive generalizes; cross-entropy fails

**Status:** [x] Answered; clarified vs teacher's "unseen pairs" phrasing

*Context: Module 1.3, Subsection 1.3.1*

---

### 22. Module 1.3: Subsection 1.3.2 - Batch Size and Gradient Dilution

> **SUPERSEDED (2026-12-07):** The gradient dilution mechanism below is wrong: the gradient mass on negatives is about 1 for any N and concentrates on hard negatives. The 128-256 band stands as a budget decision limited by memory, false negatives and cost per unit gain, see core 1.3 and review R02 #4.

> **Q:** Why does batch size above 128 show diminishing returns in recall improvement?

**User's answer (partial):** Hard negatives don't scale proportionally with batch size.

**Complete mechanism: Gradient dilution**

```
InfoNCE loss gradient flows per-negative:
  Total gradient = sum(gradient_per_negative_i)

Batch size 32 (31 negatives):
  Each negative contributes: 1/31 ~ 3.2% to total gradient
  Gradient signal per negative: STRONG

Batch size 256 (255 negatives):
  Each negative contributes: 1/255 ~ 0.4% to total gradient
  Gradient signal per negative: WEAK
```

**What happens:**
- Batch 32-128: Adding negatives meaningfully improves recall (more learning signal)
- Batch 128-256: Diminishing returns (gradient per-negative too small)
- Batch 256+: Plateau (gradient signals drown in noise)

**Practical sweet spot:** Batch = 128-256. Beyond 256, gains don't justify GPU memory cost.

**Status:** [x] Mechanism clarified (gradient dilution, not just "hard negatives")

*Context: Module 1.3, Subsection 1.3.3 - In-batch negatives*

---

### 23. Module 1.3: Subsection 1.3.4 - Temperature Tuning Diagnostics

> **Q (Checkpoint):** Loss decreases smoothly then plateaus at epoch 5. Recall plateau at epoch 5. Learning rate or temperature problem?

**User's answer:** [x] **Correct diagnosis: TEMPERATURE**

**Reasoning provided:**
1. Loss curve is smooth (no oscillation) -> not learning rate
2. Recall plateaus before loss stops improving -> model too-early confident on easy negatives

**Why this diagnosis is correct:**
- Smooth loss + recall plateau = classic temperature-too-low signature
- High temperature would show slow convergence (not plateau)
- High learning rate would show oscillation (not smooth)

**Action:** Increase temperature (e.g., 0.02 -> 0.07)

**Status:** [x] Diagnostic framework confirmed

*Context: Module 1.3, Subsection 1.3.4*

---

### 24. Module 1.3: Subsection 1.3.3 - Why Model Doesn't Collapse

> **Q:** Why doesn't model just assign high scores to random items (since it trained on in-batch negatives)?

**Answer: Loss explicitly prevents it**

```
Epoch 1 (random initialization):
  user_1 embedding: [0.1, 0.2, 0.3]
  video_1+ embedding: [0.15, 0.25, 0.35]  (random positive)
  video_2 embedding: [0.12, 0.22, 0.32]  (random negative from batch)

  sim(user_1, video_1+) ~ 0.1
  sim(user_1, video_2) ~ 0.08
  P(positive) = exp(0.1) / [exp(0.1) + exp(0.08)] ~ 0.51 (barely better)

Epoch 50 (trained):
  sim(user_1, video_1+) ~ 0.95  (high positive)
  sim(user_1, video_2) ~ 0.05  (low negative)
  P(positive) = exp(0.95) / [exp(0.95) + exp(0.05)] ~ 0.99 (strongly positive)
```

> **SUPERSEDED (2026-12-07):** the numbers in this example do not compute. The vectors [0.1, 0.2, 0.3] and [0.15, 0.25, 0.35] have a dot product of 0.17 and a cosine of 0.997, not 0.1. And exp(0.95) / [exp(0.95) + exp(0.05)] is 0.711 at T = 1; it reaches about 0.99 only at a temperature near 0.2 or below. The mechanism (the loss pushes negatives down, so the model cannot score random items high) is unchanged.

**Why training works:**
- InfoNCE loss has two parts: numerator (pull positive up) + denominator (push negatives down)
- Gradient on negative = -exp(score_neg) / sum(...) -> always negative
- So gradient always pushes negative scores DOWN
- In-batch negatives are pushed down; model learns not to give them high scores
- Principle generalizes to unseen negatives at inference

**Status:** [x] Loss mechanism prevents collapse

*Context: Module 1.3, Subsection 1.3.3*

---

### 25. Module 1.3: Subsection 1.3.5 - Embedding Quality for New Creators

> **Q:** Can model embed new items? Is embedding quality the same as popular items?

**Answer: Model CAN embed new items, but embedding quality is WEAK**

```
Popular creator (100K+ videos in training data):
  Model learned many interaction patterns
  New video embedding: high quality, discriminative
  At inference: Ranks well against other videos

New creator (0 videos in training):
  Model has NEVER seen this creator's content
  New video embedding: generic/weak (falls back to feature defaults)
  At inference: Ranks poorly (embedding doesn't capture creator nuances)
```

> **SUPERSEDED (2026-12-07):** core 1.3 (Part 3.6) and core 3.2 now say "100K interactions", not "100K+ videos". A new video's embedding is a better guess because the creator input is well trained, but the video's own ID part is still untrained, so it is not "high quality, discriminative".

**Why quality differs:**
- Embeddings learn from *interaction patterns* in training data
- Popular creators have rich training signals
- New creators have zero training signals -> embedding is uninformed

**Real solution:**
- Don't rely purely on embeddings for new items
- Combine with *content features* (duration, hashtags, category)
- This is Module 2 (Data Pipeline) and Module 6.6 (Production cold-start)

**Status:** [x] Limitation identified; cold-start requires hybrid approach

*Context: Module 1.3, Subsection 1.3.5*

---

### 26. Module 1.3: Subsection 1.3.3 - Batch Size 1024 Tradeoff

> **SUPERSEDED (2026-12-07):** Cost 1 below (gradient per negative shrinks) is withdrawn; the rising cost is false negatives. Larger batches give fewer steps of the same size at a fixed learning rate, see core 1.3, core 1.2 and review R02 #4 and #1.

> **Q:** Should you increase batch size to 1024 if hardware can handle it?

**User's answer (incomplete):** Yes, larger batch = more negatives = closer to real distribution.

**Complete answer: Yes, BUT with diminishing returns**

**What improves:**
- More negatives per example -> richer learning signal
- Better sampling of user distribution

**What gets worse:**
1. **Gradient per negative shrinks** (gradient dilution from Q22)
2. **GPU memory increases** -> latency per epoch increases
3. **Staleness:** By the time model sees 1024th example, weights have changed from 1st example

**Practical tradeoff:**
```
Batch 32: fast epochs, weak per-negative signal
Batch 128: good balance
Batch 256: diminishing returns kick in
Batch 512+: minimal gain for 2x memory cost
```

**Recommendation:** Batch = 128-256 for production retrieval training

**Status:** [x] Tradeoff clarified

*Context: Module 1.3, Subsection 1.3.3*

---

### 27. Module 1.3: Subsection 1.3.4 - Temperature and Embedding Sharpness

> **Q:** Why does temperature need to be small (0.07) instead of large (1.0)? Doesn't larger T give more negatives to learn from?

**Answer: Temperature controls GRADIENT SHARPNESS, not negative quantity**

```
Scenario: embeddings produce scores [0.1, 0.05, 0.03] (positive, neg1, neg2)

Temperature T=1.0:
  softmax([0.1, 0.05, 0.03]) = [0.43, 0.37, 0.30]
  All probabilities similar -> weak gradient signal
  Model learns slowly

Temperature T=0.07 (sharp):
  softmax([1.43, 0.71, 0.43]) = [0.78, 0.16, 0.06]
  Probabilities are polarized -> strong gradient signal
  Model learns quickly
```

> **SUPERSEDED (2026-12-07):** both softmax results are wrong: [0.43, 0.37, 0.30] sums to 1.10. The correct values are [0.347, 0.330, 0.323] at T = 1 and [0.538, 0.264, 0.198] at T = 0.07 (core 1.3).

**Why low T is better:**
- Low T makes softmax output sharp (high prob for positive, low for negatives)
- Sharp output -> large gradient -> fast learning
- Without temperature, embedding scores are naturally small -> softmax becomes nearly uniform -> vanishing gradients

**Why high T hurts:**
- Softmax becomes uniform (all negatives treated equally)
- Gradients too small (gradient  proportional to  probability difference)
- Training stalls

> **SUPERSEDED in part (2026-12-08):** the mechanism above is wrong. A nearly uniform softmax does not give a weak or vanishing gradient. The gradient on each score is (p - y) / T, and the error p - y is larger at T = 1 (0.653 on the positive) than at T = 0.07 (0.462). The gradient at T = 0.07 is about 10 times larger only through the factor 1/T, which Adam mostly cancels. What a low T changes is where the push goes: the closer negative gets 1.33 times the push of the farther one at T = 0.07, and 1.02 times at T = 1. Corrected in core 1.3.

**Practical sweet spot:** T = 0.05-0.10 (learned empirically across retrieval tasks)

**Status:** [x] Mechanism clarified (gradient sharpness, not negative count)

*Context: Module 1.3, Subsection 1.3.4*

---

### 28. Module 1.3: Subsection 1.3.1 - Teacher Verification: "Unseen Pairs"

> **Q (from teacher):** "InfoNCE loss is trained to identify positive from noises (unseen pairs), unlike Cross entropy loss which is trained to distinguish positives from negatives. Is this statement correct?"

**Answer: Intuition correct, terminology needs refinement**

**Your teacher's point (CORRECT):**
- InfoNCE learns a *general principle* (positive vs noise)
- Cross-entropy learns *specific class mappings*
- InfoNCE generalizes to unseen items; cross-entropy doesn't

**Terminology clarification (IMPORTANT):**
- The negatives in InfoNCE are NOT "unseen" - they're items from other users in the batch
- But they're *treated as noise/random negatives*, not as distinct classes
- So the principle generalizes: any random item = noise

**Better phrasing:**
> "InfoNCE trains on: positive (seen interaction) vs random items (representing noise distribution). Cross-entropy trains on: specific class identities. InfoNCE's principle generalizes; cross-entropy's mappings don't."

**Why your teacher's intuition is sound:**
- In practice, in-batch negatives *are* mostly unseen items at inference
- But mechanism is: they're treated as noise, not as unseen *classes*

**Status:** [x] Verified; terminology refined

*Context: Module 1.3, Post-checkpoint clarification*

---

### 29. Module 1.4: Subsection 1.4.1 - Task Relationships & Positive Transfer

> **Q (Checkpoint):** Two signals (CTR, engagement) are positively correlated. Will multi-task learning help? Explain what happens during training.

**User's answer (CORRECT):** Yes, MTL helps because signals share common understanding. Loss and validation metrics improve together.

**Complete explanation:**

When tasks are positively correlated (users who click are more likely to engage), they share an underlying signal: user interest. During MTL training:

1. **Shared representation learns better:** Both tasks reinforcing same pattern (interest)
2. **Gradients align:** Both gradient_ctr and gradient_engagement point in similar direction
3. **Faster convergence:** Model learns user interest signal from both angles
4. **Both losses improve together:** Not competing, cooperating

```
User interest -> shared representation
   <- CTR head (learns: this user clicks)
   -> Engagement head (learns: this user engages)
```

Contrast with negative transfer: CTR and engagement *anti-correlated* (users click without engaging -> gradients pull in opposite directions).

**Status:** [x] Correct; explained shared representation

*Context: Module 1.4, Subsection 1.4.2 - Task Relationships*

---

### 30. Module 1.4: Subsection 1.4.3 - Detecting Negative Transfer

> **Q (Checkpoint):** After 10 epochs: Loss_ctr improves, Loss_watch worsens, Loss_engagement improves. Recall@ctr=0.82, Recall@watch=0.65. Is there conflict? Which tasks?

**User's answer (INCORRECT DIAGNOSIS):** Watch time conflicts with the other 2 tasks.

**Correct diagnosis: CTR and Engagement conflict (not watch time)**

**Why user's answer was wrong:**
- Watch time loss worsens, but this is a *symptom*, not the root cause
- Watch time worsening because CTR gradient dominates, squeezing watch time learning

**Root cause analysis:**

```
Gradient flows during training:
  Gradient_ctr: 0.5 x batch_size = large (abundant 50% positive rate)
  Gradient_engagement: 0.025 x batch_size = tiny (rare 2-5% positive rate)
  Gradient_watch: 0.4 x batch_size = medium (abundant 70% positive rate)

What happens:
  CTR and Engagement compete (clicks != engagement) -> CONFLICT
  CTR dominates (large gradient) -> Engagement drowned out
  Watch time caught in middle -> optimizes for CTR, loses watch time learning
```

> **SUPERSEDED (2026-12-07):** the watch positive rate is 30%, not 70% (core 1.4, core 2.1), so its inverse-frequency weight is 3.3.

**Real issue:** CTR and engagement *conflict* (users click out of curiosity but don't engage). CTR's large gradient wins, pushing watch time aside.

**Detection signs:**
1. Loss_watch worsens (symptom of CTR dominance)
2. Recall@watch (0.65) much lower than Recall@ctr (0.82) -> model prioritizing CTR
3. If we measured Recall@engagement, likely very low (drowned out)

**Status:** [ ] Wrong task identified; correct approach (loss-weighted strategy) but wrong target

*Context: Module 1.4, Subsection 1.4.3 - Conflict Detection*

---

### 31. Module 1.4: Subsection 1.4.1 - MTL vs Composite vs Ensemble

> **Q (Checkpoint):** Business wants CTR optimization + early engagement capture. CTR 50%, engagement 2-5%. Which approach: MTL, composite, or ensemble?

**User's answer (CORRECT):** Multi-task learning, because per-task metrics enable monitoring.

**Why MTL is right:**

1. **Monitoring:** Separate metrics show if engagement is being ignored
2. **Explicit conflict handling:** Can detect and adjust task weights
3. **Business alignment:** Explicitly models both objectives

**Why not composite label:**
```
Label = (click AND watch>30%) OR engagement

Problem: Hides task-level metrics. Can't tell:
  - Is engagement being learned?
  - Is watch time being ignored?
  - Are signals aligned or conflicting?

Advantage: Simpler (single binary), but loses visibility into conflicts
```

**Why not ensemble at inference:**
```
Score = 0.6*p_ctr + 0.3*p_watch + 0.1*p_engagement

Problem: Weights are fixed business logic, not learned
- If CTR and engagement conflict, weights don't adapt
- Weights must be tuned manually
```

**Status:** [x] Correct choice and reasoning

*Context: Module 1.4, Subsection 1.4.1 - Approach Selection*

---

### 32. Module 1.4: Subsection 1.4.4 - Fixed vs Dynamic Weighting

> **Q (Checkpoint):** Using inverse frequency weighting (CTR=2.0, Watch=1.43, Eng=50.0) for 50 epochs. Is this stable? When switch to dynamic?

> **SUPERSEDED (2026-12-07):** Watch=1.43 is 1 / 0.70. The watch positive rate is 30%, so its inverse-frequency weight is 3.3 (core 1.4).

**User's answer (PARTIAL):** Weights don't adapt; "I am not sure" when to switch.

**Complete answer:**

**Stability concern:** Fixed weights can hide emerging conflicts.

```
Epoch 1: Equal gradient balance
  Gradient_ctr: 0.5, Gradient_eng: 0.025
  Weight 50.0 on eng makes it competitive

Epoch 25: Gradient landscapes change
  CTR task converged (loss=0.1) -> gradient shrinks
  Engagement task stuck (loss=0.6) -> gradient still large
  Fixed weights (50.0) now *over-amplify* engagement -> oscillation
```

**When to switch to dynamic (loss-weighted):**
- Monitor loss curves for each task
- If one task's loss *worsens* while others improve -> negative transfer detected
- Switch to: weight = loss (direct proportional weighting)
- Dynamic weights adapt as tasks converge at different rates

**Example (from Q2 scenario):**
```
Epoch 10:
  Loss_ctr = 0.30, Loss_watch = 0.45, Loss_engagement = 0.72

Dynamic weights = 0.30 : 0.45 : 0.72
  CTR gets lowest weight (converged, doing well)
  Watch gets medium weight (struggling)
  Engagement gets highest weight (struggling most)

This adapts automatically without manual tuning
```

**Status:** [x] Identified problem; added when to switch

*Context: Module 1.4, Subsection 1.4.4 - Weight Strategy Comparison*

---

### 33. Module 1.4: Subsection 1.4.3 - Conflict Resolution (Corrected from Q2)

> **Q (Checkpoint):** Detecting negative transfer (Q2). Increase weight on which task: watch time or engagement?

**User's initial answer:** Watch time (from Q2 misconception).

**Correct answer: Increase weight on ENGAGEMENT**

**Why:**

```
Conflict structure:
  CTR (50% positive) <-> Engagement (2-5% positive) = CONFLICT
  CTR gradient = large (50% positive rate)
  Engagement gradient = tiny (2-5% positive rate)

Result: CTR dominates; engagement drowned out

Solution: Amplify engagement weight to be heard
  weight_ctr = 1.0 (reduce, it's dominant)
  weight_watch = 1.5 (keep medium, no conflict)
  weight_engagement = 10.0 (high, rare + conflicting)
```

**Why not watch time:**
- Watch time is NOT the conflicting task
- Watch time worsens because CTR dominates, not because watch time itself conflicts
- Increasing watch time weight makes the CTR vs engagement conflict *worse*

**Status:** [ ] Initial answer wrong; corrected to engagement with reasoning

*Context: Module 1.4, Subsection 1.4.3 - Conflict Resolution Strategy*

---

### 34. Module 1.4: Subsection 1.4.4 - Loss-Weighted Strategy (Corrected Formula)

> **Q (User caught error):** "When loss large -> inverse loss small -> smaller weight. This logic doesn't feel right."

**User is CORRECT. My formula was WRONG.**

**Wrong formula (what I taught):**
```
weight = 1 / loss  <- BACKWARDS
Loss_eng = 0.8 -> weight = 1/0.8 = 1.25 (LOW weight for high loss!)
```

**Correct formula:**
```
weight = loss  <- DIRECT weighting
Loss_eng = 0.8 -> weight = 0.8 (HIGH weight for high loss)
```

**Why direct weighting is right:**

```
Intuition: High-loss task is struggling -> weight it MORE to pull it down

Epoch 1:
  Loss_ctr = 0.5, Loss_watch = 0.4, Loss_engagement = 0.8
  Weights: 0.5 : 0.4 : 0.8 (direct proportional)

Gradient effect:
  gradient_ctr = 0.5 * dLoss_ctr (smaller update)
  gradient_engagement = 0.8 * dLoss_engagement (larger update)

Engagement gets pushed harder -> catches up
```

**Why inverse (1/loss) is wrong:**
- High loss would get LOW weight
- Encourages ignoring struggling tasks
- Contradicts goal: "balance tasks"

**Correct intuition:** "High loss = struggling = needs help = weight more"

**Status:** [x] Error identified and corrected; user showed critical thinking

*Context: Module 1.4, Subsection 1.4.4 - Task Weighting Mechanisms*

---

### 35. Module 1.4: Subsection 1.4.5 - Temperature & Task Balancing

> **Q (Checkpoint):** Does temperature help balance tasks in MTL? Why or why not?

**User's answer:** "Don't know."

**Correct answer: NO, temperature does NOT balance tasks in MTL**

**Why they're different:**

```
Temperature (within-task):
  - Controls softmax sharpness for ONE task
  - Makes rare examples' gradients sharper *within* that task
  - Example: within CTR task, temperature helps rare clickers

Task weight (between-task):
  - Controls contribution of each task's gradient to total
  - Rebalances gradient *between* different tasks
  - Example: engagement's gradient vs CTR's gradient
```

**Example:**

```
Engagement task has 2% positive rate (imbalanced)
  -> Low temperature (T=0.07) within engagement makes gradients sharper
  -> But still contributes (engagement_weight * gradient) to total

Still need:
  -> High task weight on engagement to balance against CTR gradient

Temperature alone won't fix task imbalance
Analogy: Turning up volume (temperature) on quiet person doesn't help
         if loud person is speaking (dominant task)
         You need to amplify the quiet person's microphone (task weight)
```

> **SUPERSEDED in part (2026-12-08):** temperature is not a volume control on one task's gradient. It decides how the push is split among the classes of one softmax: a low T sends more of it to the negatives that score close to the positive. It also multiplies that softmax's gradient by 1/T, so in a multi-task model it changes the task's share as a side effect, together with the push split. The conclusion stands: the task weight is the knob for task balance. Corrected in core 1.3 and 1.4.

**Status:** [x] Clarified; no, different mechanisms

*Context: Module 1.4, Subsection 1.4.5 - Concepts Distinct from Weighting*

---

### 36. Module 1.4: Subsection 1.4.4 - Over-Weighting & Oscillation

> **Q (Checkpoint):** Increase engagement weight from 33 to 100. After epoch 20, engagement loss oscillates wildly while CTR stabilizes. What happened? Good or bad?

**User's answer:** "Don't know."

**Correct answer: Model is OVER-WEIGHTED and UNSTABLE. This is BAD.**

**What happened:**

```
Weight_engagement = 100 (too high)
Gradient_engagement = 100 * dLoss_engagement (HUGE)

Epoch 18:
  Engagement loss drops fast (big gradient step)
  Overshoots optimum

Epoch 19:
  Model jerks backward

Epoch 20:
  Bounces forward again -> oscillates

CTR loss stabilizes (moderate weight, reasonable gradients)
```

**This is similar to learning rate being too high:**
- High weight = huge gradient step = overshoots optimum = bounces
- CTR unaffected (moderate weight, good learning rate for it)
- Engagement affected (high weight amplifies its instability)

**How to fix:**
1. Reduce weight_engagement from 100 -> 50 or 30
2. Use adaptive weighting (caps maximum weight)
3. Could also reduce learning rate (helps all tasks)

**Status:** [x] Diagnosis: over-weighting causes instability

*Context: Module 1.4, Subsection 1.4.4 - Weight Tuning Pitfalls*

> **SUPERSEDED in part (2026-12-23):** the step-size mechanism ("high weight = huge gradient step") holds for plain SGD. The ranker trains its dense layers with AdamW, which divides each weight's gradient by its recent size, so the weight of 100 cancels in the engagement head's own layers. In the shared layers it makes engagement's gradient most of each update. See core A5.4 (Which losses go wrong, and what to change; Over-Weighting).

---

### 37. Module 1.4: Subsection 1.4.2 - Why Equal Weights Fail (With Numbers)

> **Q (Checkpoint):** Why can't we just use equal weights? Seems simpler. Explain with concrete example.

**User's answer (PARTIAL):** "When class imbalance: 50% CTR, 30% watch time, 2% engagement. Or when loss is imbalance."

**Feedback:**
- [x] Correct identification: class imbalance breaks equal weights
- [x] Correct numbers
- [ ] Needed numerical example of gradient drowning

**Complete answer with numbers:**

```
Setup:
  Batch size: 128
  Engagement rate: 2% (2.56 positive examples per batch)
  CTR rate: 50% (64 positive examples per batch)

Equal weights: Total_Loss = Loss_ctr + Loss_watch + Loss_engagement

During backprop (approximate gradient magnitude):
  Gradient_ctr  proportional to  64 x batch_size x positive_rate = large
  Gradient_engagement  proportional to  2.56 x batch_size x positive_rate = tiny

Ratio: Gradient_ctr / Gradient_engagement ~ 64 / 2.56 ~ 25x larger

Model update:
  weights -= lr * (gradient_ctr + gradient_watch + gradient_engagement)
           = lr * (large + medium + tiny)

Engagement contributes ~2-4% of total gradient
Result: Model learns CTR and watch time, IGNORES engagement
```

> **SUPERSEDED (2026-12-07):** the 25x and the 2-4% describe the push toward positives, not the total gradient. Engagement positives are about 2.4% of the positive rows (2.56 of 104.96 per batch of 128). The total gradient is not proportional to the positive rate, because negatives contribute too (core 1.4, 4.2 and 4.4).

**Why this fails:**
- Engagement produces tiny gradients (rare, only 2% positive)
- CTR produces huge gradients (abundant, 50% positive)
- Gradients don't scale -> equal weights meaningless

**To a junior engineer:**
> "Imagine two students: one raises hand 50 times per class (CTR), one raises hand once per month (engagement). If you give equal 'points' to each contribution, the first student drowns out the second. You need to boost the rare student's points so they're actually heard."

**Fix: Use inverse frequency or loss-weighted strategy**

**Status:** [x] Explained with concrete numbers

*Context: Module 1.4, Subsection 1.4.2 - Why Class Imbalance Breaks Equal Weighting*

---

### 41. Interview Q: Three-Stage Architecture Rationale

> **Q (Interview):** Walk me through why you'd use a three-stage architecture instead of single end-to-end model. What's the tradeoff you're making?

**User's answer (EXCELLENT):** Scale (3B items) + latency (200-300ms) makes single heavy model unrealistic. Lightweight model narrows billions to hundreds; heavier model ranks retrieved candidates.

**Why strong:** Identified scale, latency, and tradeoff explicitly. Understood that heavy model for all items is impossible.

**Status:** [x] Strong; shows core understanding

*Context: Interview simulation (Q1), Module 1.1*

---

### 42. Interview Q: Business Signal Selection

> **Q (Interview):** You can only optimize ONE signal (click, watch time, engagement) to ship today. Which would you pick? Explain tradeoff.

**User's answer (EXCELLENT):** Pick click (fast, dense, no delay). Tradeoff: clickbait risk, weak quality signal. Watch time better but slower. Engagement strongest but rare and delayed.

**Why strong:** Made business decision with full awareness. Understood speed vs quality, feedback delay, class imbalance. Showed pragmatic thinking.

**Status:** [x] Strong; business + technical understanding

*Context: Interview simulation (Q2), Modules 1.1-1.4*

---

### 43. Interview Q: Online Training & Retrain Scheduling

> **Q (Interview):** Trained model offline on 24h complete labels. Now deploy. Retrain weekly on clicks only or wait for complete labels? Walk through tradeoff.

**User's answer (EXCELLENT):** Combine both: 6-12h online retrain on clicks, weekly offline retrain on complete labels. Online: adapt to trends. Offline: capture full signals.

**Follow-up:** How monitor drift between retrains?

**User's answer:** Monitor clicks, watch time, engagement. Watch for abnormal drops after retrain.

**Why strong:** Understood hybrid strategy. Identified freshness vs quality tradeoff. Understood drift detection (watch time = validation metric).

**Status:** [x] Strong; production mindset

*Context: Interview simulation (Q3), Module 2.4*

> **NOTE (2026-12-07):** qa/02-data-pipeline.md also has an entry numbered 43 (Temporal Split & Overfitting). They are two different entries.

---

### 44. Interview Q: Systems Integration & Drift Monitoring

> **Q (Interview):** Redesign ranking pipeline: retrain online (6-12h, clicks only) + weekly offline (complete labels). How catch clickbait drift early? Strategy for training, validation, monitoring?

**User's answer (EXCELLENT):** Hybrid approach (online + offline). Monitor all 3 metrics on validation. A/B test is ground truth.

**Follow-up:** Which metric is the "canary" for clickbait drift?

**User's answer (PERFECT):** Watch time drops (warning signal), while click improves. Watch time is the alarm.

**Why strong:**
- Chose correct hybrid strategy
- Understood hierarchy of signals: click (training signal, not useful for drift), watch time (canary), engagement (secondary)
- Mentioned A/B testing as ground truth
- Showed production monitoring mindset

**Monitoring setup:**
```
Online retrain (6-12h):
  -> Monitor: watch_time on validation
  -> Alarm: if watch_time drops > 2%
  -> Action: manual review or reduce model weight

Weekly offline:
  -> Retrain on all 3 signals
  -> Corrects clickbait drift
  -> Resets baseline for next week
```

**Status:** [x] Excellent; holistic production thinking

*Context: Interview simulation (Q7), Module 2.4 + 1.4 - Systems integration*

---

### 47. Interview Q: Temperature Diagnostics Under Pressure

> **Q (Interview):** Retrieval model: after 5 epochs, recall plateaus at 0.77, loss keeps decreasing, curve is smooth. Learning rate or temperature problem? Diagnose and fix.

**User's answer (EXCELLENT):** Temperature problem.

**Reasoning:**
1. Recall plateaus before loss stops -> model stops learning while loss still drops (overconfidence signature)
2. Smooth loss curve (no oscillations) -> not learning rate problem
3. Root cause: model overconfident too early, stops learning hard cases

**Fix:** Increase temperature (T=0.02 -> T=0.07) to soften gradients, force continued learning.

**Why strong:**
- Nailed diagnostic framework from Module 1.3
- Two independent reasons pointing same direction
- Understood root cause (overconfidence) not just symptoms
- Prescribed correct fix

**Status:** [x] Strong; production-ready debugging mindset

*Context: Interview simulation, Module 1.3 - Contrastive Learning*

---

### 46. Interview Q: Multi-Task Signal Conflicts

> **Q (Interview):** MTL ranking with 3 heads (click, watch, engagement). After training: click improves, watch flat, engagement degrades. What's happening? Diagnose and fix.

**User's answer (PARTIAL):** Click-engagement conflict, caused by class imbalance.

**Complete answer:**

**What's happening:**

```
Class imbalance creates gradient imbalance:
  Click (50%): gradient = large
  Engagement (2-5%): gradient = tiny
  Watch (70%): gradient = medium

Conflict: Click dominates, engagement drowned out, watch squeezed
```

> **SUPERSEDED (2026-12-07):** the watch positive rate is 30%, not 70% (core 1.4). At 30% the push toward click positives is about 1.7x the push toward watch positives (64 vs 38.4 positive rows per batch of 128), so the "squeezed by click dominance" reasoning is weaker than this entry suggests.

**Why each behaves:**
- Click improves: your loss optimizes for this (dominant gradient)
- Watch flat: squeezed by click dominance, no meaningful learning
- Engagement degrades: gradient too small, pushed aside by click

**Diagnostic steps:**
1. Check gradient magnitudes (ratio > 10x = imbalance)
2. Monitor loss curves (engagement_loss worsening = negative transfer)
3. Check recall per-task (click high, engagement low = conflict)

**Fix:** Apply inverse frequency weighting
```
weight_click = 1.0 (reduce, it's dominant)
weight_watch = 1.5 (medium, no conflict)
weight_engagement = 20.0 (high, rare + conflicting)
```

> **SUPERSEDED (2026-12-07):** 1.0 / 1.5 / 20.0 is a hand-set weight set, not inverse frequency. Inverse frequency of 50% / 30% / 2% gives 2.0 / 3.3 / 50.0 (core 1.4).

**Follow-up test:** After applying weights, engagement loss oscillates wildly after epoch 15.

**User's answer (INCORRECT DIAGNOSIS):** Learning rate too high.

**Correct answer:** Task weight (20.0) too high, NOT global learning rate.
- Oscillation is engagement-specific, not global
- High learning rate -> ALL losses oscillate
- High engagement_weight -> ONLY engagement oscillates

**Fix:** Reduce engagement weight (20.0 -> 10.0 or 15.0), not global learning rate.

**Status:** [INFO] Identified conflict correctly, but confused weight tuning with learning rate; corrected

*Context: Interview simulation, Module 1.4 - Multi-Task Learning*

---

### 49. Task Weighting Strategy: Inverse Frequency vs Loss-Weighted

> **Q:** When to use inverse frequency weighting vs loss-weighted strategy?

**Answer: Different purposes, use sequentially**

**Inverse Frequency Weighting (START OF TRAINING):**
```
When: Before training starts (don't know loss values yet)
Formula: weight = 1 / positive_rate

Click (50%): weight = 2.0
Engagement (2%): weight = 50.0

Why: Handles class imbalance upfront, static weights
Usage: Every retrain, simple to script
```

**Loss-Weighted Strategy (DURING TRAINING):**
```
When: After training starts, monitor losses
Formula: weight = current_loss (direct, not inverse)

Epoch 1: weights = [0.5, 0.4, 0.8]
Epoch 5: weights = [0.3, 0.25, 0.7]  (adapted!)

Why: Catches task conflicts dynamically, adapts automatically
Usage: When divergence detected during training
```

**Practical workflow:**
```
BEFORE training -> Use inverse frequency (fixed, handles class imbalance)
DURING training -> Monitor losses
  If divergence detected -> Switch to loss-weighted (adaptive)
  If stable -> Keep inverse frequency

WEEKLY batch retrain -> Use inverse frequency again (simpler, works well)
```

**Example (from Q7 scenario):**
```
Applied inverse frequency (20.0 on engagement)
After training: conflict detected (engagement degrades)
Fix: Reduce weight 20.0 -> 10.0 (manual inverse frequency tuning)
If still broken: Switch to loss-weighted strategy
```

> **SUPERSEDED (2026-12-07):** lowering a weight is the fix for oscillation. A rare task that degrades needs a higher weight (core 1.4, 4.5). The trigger for 20.0 -> 10.0 is the engagement loss oscillating while the other losses converge.

**Status:** [x] Clarified strategy; inverse frequency is START, loss-weighted is ADAPTIVE

*Context: Interview follow-up, Module 1.4 - Task Weighting Strategies*

---

*Last updated: 2026-08-30*
