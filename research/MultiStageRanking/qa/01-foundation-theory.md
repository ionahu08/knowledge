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

**Summary:** Real systems use ensemble retrieval—multiple sources combined to improve coverage and diversity:
- Neural Collaborative Filtering (TTNN)
- Content-Based (similarity to past items)
- Popularity-Based (trending, helps new creators)
- Graph-Based (social, creator connections)
- Keyword/Search-Based

Blending example: 40 videos from TTNN + 30 popularity + 20 content-based + 10 graph = 100 candidates for ranking.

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

### 8. Checkpoint Q1: Offline AUC ≠ Online CTR Guarantee

> **Q:** If offline model achieves 0.93 AUC on test set, are you guaranteed it will improve CTR in production?

**Answer:** No. Multiple reasons for offline/online inconsistency:

1. **Position bias:** Offline has none; online has strong bias (top items get clicks)
2. **Selection bias:** Training data filtered by old system; model optimized for what was already shown
3. **Concept drift:** User preferences evolve; seasonal trends, new creators, freshness matter
4. **Feedback loops:** Recommendations influence future behavior, create self-reinforcing cycles

**Real risk:** Model learns "action videos high engagement" → deploy → recommend more action → users click more → data shifts → model doubles down → niche creators disappear → long-term retention drops despite short-term CTR gain.

**Key insight:** Offline ≠ Online. AUC is necessary but not sufficient. Need online A/B testing to validate.

*Context: Subsection 1.1.4 - Problem Formulation, Checkpoint Q1*

---

### 9. Checkpoint Q2: Why Watch Time Prediction Fails Online

> **Q:** Why might a model great at predicting watch time offline fail online?

**Answer:** Multiple failure modes:

1. **User behavior drift:** Preferences change seasonally (summer = short-form, winter = binges)
2. **Feature drift:** New creators shift feature distributions; avg creator age, verification rates change
3. **Data leakage:** Training accidentally used future information (e.g., "trending score" computed from future clicks)
4. **Sample vs population mismatch:** Test set (20-30 urban users) ≠ production (50+ rural users)

**Most dangerous for watch time:**
- **Survivorship bias:** Trained on videos that survived moderation; online you serve new unvetted videos
- **Label delay:** Watch time takes time to observe; by the time you know "watched 30s," user already left

**Key insight:** Watch time is a delayed label. Model optimizes for 30-second watch, but real user satisfaction happens over time (retention, repeat views).

*Context: Subsection 1.1.4 - Problem Formulation, Checkpoint Q2*

---

### 10. Module 1.2: Subsection 1.2.1 - Dying ReLU Problem Clarification

> **Q:** Dying ReLU problem—why is it bad if value is 0.01? Doesn't 0.01 work fine?

**Answer:** You're intuitively right, and that's exactly why LeakyReLU exists!

**The real problem:** Gradient = 0 for x < 0
- When x < 0, ReLU outputs 0 AND gradient = 0
- Model can't learn for those data points
- Neuron can get stuck (never activates again)

**Your insight:** Small value like 0.01 helps
- LeakyReLU(x) = max(0.01*x, x) does exactly this
- Gradient = 0.01 even when x < 0 (not 0)
- Neurons can still learn

**Status:** ✅ Clarified | Understanding: LeakyReLU is the fix

*Context: Module 1.2, Subsection 1.2.1*

---

### 11. Module 1.2: Subsection 1.2.1 - Output Layer Activation

> **Q:** Why use ReLU in hidden layers but NOT in output layer?

**Answer:** Output layer needs to preserve raw scores for sigmoid/softmax conversion

**Correct architecture:**
```
Hidden: Dense + ReLU     (learn features, inject non-linearity)
Output: Dense only       (raw scores, no activation)
  ↓
Then apply sigmoid/softmax (convert scores to probabilities)
```

**Why this order:**
- ReLU at output would clip negatives to 0
- Loses information (can't represent negative scores)
- Raw scores can be negative; sigmoid/softmax handles interpretation

**Status:** ✅ Answered correctly

*Context: Module 1.2, Subsection 1.2.1*

---

### 12. Module 1.2: Subsection 1.2.2 - Batch Norm Checkpoint

> **Q:** Batch norm normalizes across which dimension: samples or features?

**Answer:** Normalizes **per-feature across samples** (axis=0)

**Mechanism:**
```
32 samples × 300 features
For each feature (1 to 300):
  - Compute mean across 32 samples
  - Compute std across 32 samples
  - Normalize that feature
```

**Train/test issue:**
- Training: batch_size=32, compute batch stats
- Test: batch_size=1, stats unreliable
- Solution: use running average from training

**Status:** ✅ Answered correctly

*Context: Module 1.2, Subsection 1.2.2*

---

### 13. Module 1.2: Subsection 1.2.2 - Vanishing/Exploding Gradients

> **Q:** What are vanishing and exploding gradients? Why do they happen?

**Vanishing gradient:**
- Sigmoid derivative at extremes: ≈0.007
- Chain rule: gradient *= 0.007 * 0.25 * 0.001...
- After 10 layers: gradient ≈ 0
- Early layers don't learn

**Exploding gradient:**
- Large weights: gradient *= 10 * 20 * 30...
- After 10 layers: gradient = 10^100
- Weights become NaN/Inf

**Root cause:** Chain rule in backprop multiplies gradients
- Small values → vanishing
- Large values → exploding

**Solution:** Normalization keeps gradients in reasonable range (0.1 to 10)

**Status:** ✅ Explained

*Context: Module 1.2, Subsection 1.2.2*

---

### 14. Module 1.2: Subsection 1.2.2 - L2 Normalization for Embeddings

> **Q:** Why L2 norm embeddings? Is it just for similarity=dot product and stability?

**Your understanding:** ✅ Correct, but incomplete. Full picture:

1. **Similarity = dot product (cosine similarity)**
   - If ||a||=1 and ||b||=1, then dot(a,b) = cos(θ)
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

**Status:** ✅ Answered, expanded understanding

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

**Status:** ✅ Explained with minimal examples

*Context: Module 1.2, Subsection 1.2.3*

---

### 16. Module 1.2: Subsection 1.2.3 - Overfitting Detection Checkpoint

**Scenario:**
```
Epoch 1: train_loss=0.50, val_loss=0.52
Epoch 2: train_loss=0.40, val_loss=0.48
Epoch 3: train_loss=0.30, val_loss=0.47 ← plateau
Epoch 4: train_loss=0.20, val_loss=0.51 ← worse
Epoch 5: train_loss=0.10, val_loss=0.55
```

**Q1: When to stop training?**
- **Answer:** Epoch 3 (or checkpoint at epoch 3, not 4)
- **Reasoning:** Validation loss plateaued at epoch 3; epoch 4 proves overfitting started
- **Status:** ✅ Correct

**Q2: Is this overfitting?**
- **Answer:** Yes, clear overfitting
- **Reasoning:** Training loss continues improving but validation worsens → memorizing noise
- **Status:** ✅ Correct

**Q3: Which regularization techniques help?**
- **Answer:** Dropout + L2 regularization + early stopping
- **Reasoning:** 
  - Dropout: internal redundancy
  - L2: weight constraints
  - Early stopping: stop at epoch 3
- **Status:** ✅ Correct (all three work together)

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

**Status:** ✅ Clarified as three distinct layers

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

**Why:** Adaptive per-parameter learning rates; combines momentum + variance scaling

**Comparison:**
- Simple GD: slow, oscillates
- SGD+momentum: faster, smooth
- Adam: fastest, adaptive per-parameter, standard in practice

**Status:** ✅ All three formulas explained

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

**Status:** ✅ Clarified

*Context: Module 1.2, Subsection 1.2.5*

---

### 20. Module 1.2: Subsection 1.2.5 - Cosine Annealing Plot & Formula

> **Q:** Plot shows low→high→low but description says "start high, gradually decrease." They don't match!

**You're RIGHT. My plot was WRONG. I apologize.**

**Correct formula:**
```
lr(t) = lr_min + 0.5 * (lr_max - lr_min) * (1 + cos(π * t / T))

t = 0:   cos(0) = 1,     lr = lr_max (START HIGH)
t = T/2: cos(π/2) = 0,   lr = middle
t = T:   cos(π) = -1,    lr = lr_min (END LOW)
```

**Correct plot:**
```
lr
lr_max |●________________
       | \
       |  \
middle |   ●
       |    \
       |     \
lr_min |      ●___
      +-----●----- time
      0    T/2    T
```

**Correct description:** "Starts high, gradually decreases to low"

**Correct intuition:**
- Early: lr=0.001 (big steps, far from optimum)
- Middle: lr=0.0005 (medium steps)
- Late: lr=0.00001 (tiny steps, fine-tuning)

**Status:** ✅ Corrected

*Context: Module 1.2, Subsection 1.2.5*

---

*Last updated: 2026-08-29*
