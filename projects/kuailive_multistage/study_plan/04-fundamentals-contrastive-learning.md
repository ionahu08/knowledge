# Module 4: Contrastive Learning Theory

**Duration:** 4 hours (most technical module)  
**Prerequisite:** Modules 01-03  
**Next module:** 05-retrieval-stage-architecture.md  

**NOTE:** This module is marked as "CRITICAL DEEP DIVE" in your system design. Read carefully, ask questions.

---

## Learning Objectives

By the end of this module, you will:
- Understand softmax function and its role in probability distributions
- Understand cross-entropy loss and why it's used for classification
- Explain InfoNCE loss formula from first principles
- Understand temperature parameter and how it affects learning
- Know the connection between these concepts

---

## Part 1: Probability, Softmax, & Cross-Entropy

### The Classification Problem

```
Input: user embedding (512 dims)
Task: predict which of 100 items will user click?

Output needed: probability distribution over 100 items
  P(user clicks item 1) = 0.05
  P(user clicks item 2) = 0.70  ← highest
  P(user clicks item 3) = 0.02
  ...
  P(user clicks item 100) = 0.01
  
Constraint: all probabilities sum to 1.0
```

**Naive approach:**
```
raw_scores = neural_network(user_embedding)  # 100 values, unbounded
# Problem: scores might be negative, sum to 5000, not interpretable as probability
```

**Solution: Softmax**

### Softmax Function

**Formula:**
```
softmax(x_i) = exp(x_i) / sum_j(exp(x_j))

For 3-item example:
raw_scores = [1.0, 2.0, 0.5]
exp(scores) = [exp(1.0), exp(2.0), exp(0.5)] = [2.718, 7.389, 1.649]
sum = 2.718 + 7.389 + 1.649 = 11.756
softmax = [2.718/11.756, 7.389/11.756, 1.649/11.756] = [0.231, 0.628, 0.140]

Check: 0.231 + 0.628 + 0.140 = 0.999 ≈ 1.0 ✓
```

**Properties:**
1. **Output is probability distribution:** All values in [0, 1], sum to 1
2. **Monotonic:** higher input → higher output probability
3. **Differentiable:** can use for gradient descent
4. **Preserves order:** item with highest score gets highest probability

**Geometric interpretation:**
```
exp() is exponential (small differences → large ratios)
Softmax amplifies differences between scores

If scores differ by 1:
  exp(1) / exp(0) = 2.718 / 1 = 2.718  (2.7x difference)
If scores differ by 10:
  exp(10) / exp(0) = 22026 / 1 ≈ 22000x (huge difference)
```

**Implication:** Softmax makes soft scores → hard probabilities (winner-take-most)

---

### Cross-Entropy Loss

**Setup:** You have true label (item 2 is the correct answer) and predicted probability

```
True label (one-hot): [0, 1, 0]  # Only item 2 is correct
Predicted probabilities: [0.231, 0.628, 0.140]
```

**Cross-entropy loss formula:**
```
CE = -sum_i (true_i * log(predicted_i))

For 3-item example:
CE = -(0*log(0.231) + 1*log(0.628) + 0*log(0.140))
   = -log(0.628)
   = 0.467

Perfect prediction [0, 1, 0] would give:
CE = -log(1.0) = 0
```

**Interpretation:**
- Loss = -log(probability of true item)
- If model assigns high probability to true item → -log(high prob) = small loss
- If model assigns low probability to true item → -log(low prob) = large loss
- Only the true item's probability matters

**Why -log?**
```
Mathematical properties:
log(1.0) = 0  (perfect prediction, no loss)
log(0.5) = -0.693  (loss for 50% confidence)
log(0.1) = -2.303  (loss for 10% confidence)

-log (negation) makes loss positive and increasing as probability decreases
```

**Why log?**
- Smooth penalty (not harsh cliff)
- Scales well (log is bounded, prevents numerical issues)
- Mathematically elegant (KL divergence interpretation)

---

## Part 2: From Classification to Contrastive Learning

### Classification vs Contrastive

**Standard classification:**
```
Input: user embedding
Network: MLP
Output: probabilities over 100 possible items
Loss: cross-entropy
```

**Problem:** Requires explicit labels for all 100 items (and there are millions of items)

**Contrastive learning:**
```
Input: user embedding, positive item embedding, negative items embeddings
Task: rank positive item above negatives
Loss: based on relative ordering (not absolute prediction)
```

**Key insight:** Don't need all items labeled. Just need to know which items user interacted with (positive) and which they didn't (negative)

---

### From Ranking to Probability

**Ranking setup:**
```
User embedding: u = [0.1, 0.5, -0.2, ..., 0.8]  (512 dims)
Positive item: i+ = [0.2, 0.4, 0.1, ..., 0.9]  (512 dims)
Negatives: i1, i2, ..., iN

Similarity scores (dot product):
score(u, i+) = u · i+ = 0.1*0.2 + 0.5*0.4 + ... = 0.45
score(u, i1) = u · i1 = 0.15
score(u, i2) = u · i2 = 0.10
...
score(u, iN) = u · iN = 0.05
```

**Goal:** Make score(u, i+) >> scores(u, i_negatives)

**Idea:** Convert scores to probabilities using softmax, then use cross-entropy loss

**This is InfoNCE loss**

---

## Part 3: InfoNCE Loss (Deep Dive)

### Formula

```
InfoNCE = -log(exp(sim(u, i+) / tau) / sum_j(exp(sim(u, i_j) / tau)))

Where:
  u = user (query) embedding
  i+ = positive item (relevant)
  i_j = all items in set (positive + negatives)
  sim() = similarity function (dot product)
  tau = temperature (hyperparameter)
```

### Breaking Down the Formula

**Step 1: Similarity scores**
```
sim(u, i+) = 0.45  (high, positive is similar)
sim(u, i1) = 0.15  (low, negative is different)
sim(u, i2) = 0.10
sim(u, i3) = 0.05
```

**Step 2: Scale by temperature**
```
tau = 0.07 (your system's value)

sim / tau:
0.45 / 0.07 = 6.43 (positive, scaled up)
0.15 / 0.07 = 2.14 (negative, scaled up)
0.10 / 0.07 = 1.43
0.05 / 0.07 = 0.71
```

**Step 3: Exponential**
```
exp(sim / tau):
exp(6.43) = 617  (positive, huge)
exp(2.14) = 8.5  (negative, medium)
exp(1.43) = 4.2
exp(0.71) = 2.0
```

**Step 4: Softmax (normalize)**
```
sum_exp = 617 + 8.5 + 4.2 + 2.0 = 631.7

softmax:
p(i+) = 617 / 631.7 = 0.976  (positive gets high prob)
p(i1) = 8.5 / 631.7 = 0.013
p(i2) = 4.2 / 631.7 = 0.007
p(i3) = 2.0 / 631.7 = 0.003
```

**Step 5: Cross-entropy loss**
```
InfoNCE = -log(p(i+))
        = -log(0.976)
        = 0.024  (low loss, good!)
```

### Intuition

**InfoNCE directly corresponds to:**
```
Softmax over positive + negatives
Cross-entropy loss on this distribution
```

**This means:**
- Maximizing probability of positive item
- Minimizing probabilities of negative items
- Using exponential to amplify differences
- Using log to create smooth loss landscape

---

## Part 4: Temperature Parameter (Deep Dive)

### What Temperature Does

Temperature controls how "sharp" or "soft" the softmax distribution is.

```
tau = 0.07 (low temperature, sharp):
  exp(6.43) = 617  (huge)
  exp(2.14) = 8.5  (small)
  Ratio: 617/8.5 = 73x difference

tau = 1.0 (neutral):
  exp(6.43) = 617
  exp(2.14) = 8.5
  Ratio: same 73x difference

Wait, that doesn't match...
```

**Correction: Temperature changes the input magnitude**
```
With tau = 0.07:
  input to exp = sim / 0.07 = 0.45 / 0.07 = 6.43 (large)
  
With tau = 1.0:
  input to exp = sim / 1.0 = 0.45 (small)

exp(6.43) = 617 vs exp(0.45) = 1.57  (vastly different)
```

### Effect on Distribution

```
Same similarities, different temperatures:

tau = 0.01 (very low, very sharp):
  p(i+) = 0.999  (almost all probability to positive)
  p(i1) = 0.001
  p(i2) = 0.0001
  → Hard classification (win/lose)

tau = 0.07 (low, sharp):
  p(i+) = 0.976  (high probability to positive)
  p(i1) = 0.013
  p(i2) = 0.007
  → Soft classification (positive dominant, but negatives not ignored)

tau = 1.0 (neutral):
  p(i+) = 0.48   (barely above uniform)
  p(i1) = 0.22
  p(i2) = 0.15
  → Soft distribution (close to uniform)

tau = 10.0 (high, very soft):
  p(i+) = 0.27   (close to uniform over 4 items)
  p(i1) = 0.26
  p(i2) = 0.25
  → Nearly uniform (almost no preference)
```

### Why Use Temperature?

**Problem: Raw dot products have varying magnitudes**
```
After training for 1 epoch:
  sim(u, i+) = 0.45
  All negatives ≈ 0.4 (no separation)
  softmax is nearly uniform, loss is high

After training for 100 epochs:
  sim(u, i+) = 5.0
  All negatives ≈ 0.1 (good separation)
  softmax concentrates on positive, loss is low
```

**Without temperature, early training has soft targets (hard to optimize).**

**With temperature:**
```
tau = 0.07 amplifies differences early:
  sim = 0.45 → sim/tau = 6.43 → clear positive preference even early
  → Training stabilizes from the start
```

### Why tau = 0.07?

**Common values:**
- tau = 0.01: Very aggressive (only best matters)
- tau = 0.07: Standard (from SimCLR paper, your system's value)
- tau = 0.2: More forgiving
- tau = 1.0: Gentle (let other negatives contribute)

**Your value (0.07):**
- Chosen empirically from contrastive learning literature
- Balances: clear positive signal but doesn't ignore negatives completely
- Works well for retrieval (learned to rank many items)

---

## Part 5: In-Batch Negatives

### Setup

**Standard approach (per sample):**
```
One user u, one positive i+, one negative i-

Loss = -log(exp(sim(u,i+)/tau) / (exp(sim(u,i+)/tau) + exp(sim(u,i-)/tau)))

Problem: Only 1 negative per sample (weak signal)
```

**Your system: In-batch negatives**
```
Batch of 64 user-item pairs:
├─ (user1, item+1)  [positive pair]
├─ (user1, item_2)  [might be negative to user1]
├─ (user2, item+2)  [positive pair]
├─ (user2, item_1)  [might be negative to user2]
└─ ...

For user1, positive is item+1
Negatives: item+2, item_2, item+3, item_3, ... (all other items in batch)
= 63 negatives per positive

Batch size 4096 = 4095 negatives per positive!
```

### In-Batch Negatives Loss

```
InfoNCE_batch = (1/B) * sum_b=1^B [-log(
  exp(sim(u_b, i+_b) / tau) / sum_j=1^B exp(sim(u_b, i_j) / tau)
)]

Where:
  B = batch size (4096)
  For each user b, denominator sums over ALL items in batch (all 4096)
  Only item i+_b is treated as positive for user b
```

**Effect:**
```
More negatives = more contrastive signal per positive
Gradient flows from 4095 negatives per positive
(vs 1 negative in standard approach)
```

### Pros and Cons

**Pros:**
- Many negatives per positive (stronger learning signal)
- Batch-level diversity (negatives come from different users/items)
- Efficient (compute similarity matrix once, reuse for all samples)
- Empirically works very well

**Cons:**
- Assumption: non-matched items in batch are negatives
  - Problem: user1 might actually want item_2 (unknown negative)
  - This is implicit negative sampling bias
  - But in practice doesn't hurt (rare for user to want random item from batch)
- Batch composition matters (must have good negative diversity)

---

## Part 6: Hard Negative Mining vs In-Batch Negatives

### Hard Negative Mining

**Idea:** Find hardest negatives (most similar to positive but not positive)

```
Hard negatives: items that almost look positive but are actually negative
Example:
  User: gaming enthusiast
  Positive: high-quality gaming stream
  Hard negative: low-quality gaming stream (looks similar but bad quality)
  Easy negative: cooking stream (obviously different)

Hard negatives are more informative for training
```

**Implementation:**
```
During training, retrieve hard negatives:
1. Compute similarity of positive to all negatives
2. Select top-K most similar negatives
3. Use these K as negatives in loss
```

**Pros:**
- Focuses learning on difficult cases
- Faster convergence
- Better final model quality

**Cons:**
- Expensive (retrieval step per batch)
- Requires infrastructure (nearest neighbor index)
- Training becomes dependent on retrieval quality

### In-Batch Negatives

**Simpler alternative:** Just use whatever negatives come in the batch

**Pros:**
- No extra computation
- Simple implementation
- Empirically works well with large batch size

**Cons:**
- Negatives might be easy (not informative)
- But large batch size (4096) provides enough negatives that some are hard

### Your System's Choice

**You use:** In-batch negatives only (no hard negative mining)

**Why this works:**
- Batch size 4096 is large (high probability of having hard negatives)
- Two-tower network learns efficiently with large batch
- Simpler deployment (no retrieval dependency)

---

## Part 7: L2 Normalization in Contrastive Learning

### Why Normalize Embeddings?

**Without normalization:**
```
User embedding: [0.5, 1.0, 2.0, ...]  (unbounded)
L2 norm = sqrt(0.5^2 + 1.0^2 + 2.0^2 + ...) = 10

Dot product with item: sim = 0.5*0.1 + 1.0*0.2 + 2.0*0.3 + ... = large
```

**With L2 normalization:**
```
User embedding normalized: [0.05, 0.1, 0.2, ...] / 10 = [0.005, 0.01, 0.02, ...]
L2 norm = 1.0 (unit length)

Dot product with normalized item: sim = 0.005*0.01 + 0.01*0.02 + ... = small, bounded
```

### Geometric Interpretation

**Normalized embeddings lie on unit sphere:**
```
In 2D:
Non-normalized: [0.5, 1.0] (length = sqrt(1.25) = 1.12)
Normalized: [0.447, 0.894] (length = 1.0)

Dot product = cos(angle) when both vectors unit length
→ Similarity = cosine similarity = angle between vectors
```

**Effect:**
- Dot product = cosine similarity
- Bounded in [-1, 1] (geometry constrained)
- More interpretable (angle between vectors)

### Why This Helps Contrastive Learning

**Without normalization:**
```
Easy to increase similarity by increasing magnitude
User embedding magnitude grows → all similarities increase (no learning)
```

**With normalization:**
```
Magnitude irrelevant (always 1.0)
Only direction matters (angle between vectors)
→ Learning focuses on finding right directions, not scaling
```

---

## Part 8: Connection to Cross-Entropy

### Why InfoNCE is Special

InfoNCE is literally cross-entropy applied to contrastive pairs:

```
Standard cross-entropy classification:
  Input: sample with known class
  Output: probability distribution over classes
  Loss: -log(p(true_class))

InfoNCE contrastive:
  Input: sample with positive example
  Task: classify positive among all samples in batch
  Output: probability distribution over batch items
  Loss: -log(p(positive))

Structure identical! Just applied to contrastive setup.
```

### Derivation From First Principles

```
Goal: Maximize sim(u, i+) - sim(u, i-) for all negatives

Idea: Convert to probability, use cross-entropy

Step 1: Treat batch as "classes" where true class is positive item
Step 2: Convert similarities to probabilities (softmax)
Step 3: Minimize cross-entropy -log(p(positive))
Step 4: This pulls positive sim up, pushes negatives sims down
```

This is InfoNCE!

---

## Checkpoint Questions

1. **Softmax:**
   - Why does softmax output sum to 1?
   - If raw scores are [1, 2, 0], what are softmax outputs?
   - What happens if you increase all raw scores by 10? (e.g., [11, 12, 10])

2. **Cross-Entropy:**
   - What does -log(0.8) represent? (a loss value for 80% confidence)
   - Why is -log used instead of just (1 - probability)?
   - What's the loss if model predicts true class with probability 0.5 vs 0.9?

3. **InfoNCE Loss:**
   - Write the InfoNCE formula in words (what does each part do?)
   - Why is the denominator sum over ALL items (including positive)?
   - How does InfoNCE ranking positive above negatives?

4. **Temperature:**
   - What happens to the probability distribution if tau decreases from 1.0 to 0.01?
   - Why is tau = 0.07 better than tau = 1.0 for your system?
   - If tau = 0, what happens? (edge case)

5. **In-Batch Negatives:**
   - Why is 4096 batch size equivalent to having 4095 negatives per positive?
   - What's the assumption that makes in-batch negatives work? (what could go wrong?)
   - Compare in-batch negatives (your system) vs hard negative mining (alternative)

---

## Key Takeaways

1. **Softmax normalizes scores to probability distribution**
2. **Cross-entropy loss is -log(probability of true class)**
3. **InfoNCE is cross-entropy applied to contrastive ranking**
4. **Temperature controls sharpness of the softmax distribution**
5. **In-batch negatives scale with batch size (4096 = 4095 negatives)**
6. **L2 normalization constrains embeddings to unit sphere (cosine similarity)**
7. **All connected:** softmax → cross-entropy → InfoNCE → contrastive learning**

---

## Next Steps

You're now ready for Module 05 (Retrieval Architecture). You understand the theory behind the loss function. Next, you'll learn the architecture (two-tower network, embedding layers, MLP blocks) that makes training possible.

**Before moving on:**
- Answer all 5 checkpoint questions
- If anything feels hand-wavy, push back now
- We'll log settled understanding to qa.md
