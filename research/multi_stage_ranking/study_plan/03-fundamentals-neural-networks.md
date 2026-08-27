# Module 3: Neural Network Fundamentals

**Duration:** 3 hours  
**Prerequisite:** Modules 01-02  
**Next module:** 04-fundamentals-contrastive-learning.md  

---

## Learning Objectives

By the end of this module, you will:
- Explain what activation functions do and why ReLU (not sigmoid/tanh)
- Understand layer normalization vs batch normalization and trade-offs
- Know what dropout does and why 0.1 is chosen
- Understand learning rate, warmup, and gradient clipping conceptually

---

## Part 1: Activation Functions

### Problem They Solve

Without activation functions, neural networks are just linear transformations:
```
Output = W3 * (W2 * (W1 * Input))
       = W3 * W2 * W1 * Input
       = (W3 * W2 * W1) * Input  # Matrix multiplication is associative
       = Single matrix * Input
```

**With 10 layers of linear transformations, you have 1 matrix. No deep learning.**

**Solution:** Add non-linearity between layers so they can't collapse to a single matrix.

### Sigmoid Activation

```
sigmoid(x) = 1 / (1 + exp(-x))

Range: [0, 1]
Graph: S-shaped curve
Properties:
  - sigmoid(0) = 0.5
  - sigmoid(-∞) = 0
  - sigmoid(+∞) = 1
  - Differentiable everywhere
```

**Pros:**
- Bounded output [0, 1] (good for probabilities)
- Smooth gradients

**Cons:**
- **Vanishing gradient problem:** For large |x|, gradient ≈ 0
  - Sigmoid(5) ≈ 1.0, but gradient ≈ 0.007
  - Gradient flows backward: tiny signal → weights don't learn
  - Especially bad in deep networks (gradients multiply through many layers)
- Centered at 0.5, not 0 (causes zig-zagging optimization)

### Tanh Activation

```
tanh(x) = (exp(x) - exp(-x)) / (exp(x) + exp(-x))

Range: [-1, 1]  # Centered at 0 (better than sigmoid)
Graph: S-shaped, centered at origin
```

**Pros:** Centered at 0, better than sigmoid

**Cons:** Still has vanishing gradient problem

### ReLU Activation

```
ReLU(x) = max(0, x)

If x > 0: output = x
If x <= 0: output = 0

Graph: Flat at y=0 for x<0, then linear for x>0
```

**Pros:**
- Simple (fast to compute)
- Gradient = 1 for x > 0 (no vanishing gradients)
- Works well in deep networks
- Sparse activation (only ~50% of neurons active)

**Cons:**
- Non-differentiable at x=0 (doesn't matter in practice)
- **Dying ReLU problem:** If weight updates push activation to x<0, neuron dies (always outputs 0)

**Your system uses:** ReLU

### Why ReLU in Your System?

In retrieval and ranking stages:
```
MLP block:
Input (400 or 1200 dims)
  → Linear(400 → 1024)
  → ReLU
  → Dropout(0.1)
  → Linear(1024 → 512)
  → ReLU
  → Dropout(0.1)
  → Output (512 dims)
```

**Why ReLU here?**
1. Deep networks (2-3 MLP blocks): need non-linearity without vanishing gradients
2. Fast inference (just max(0, x), no exp needed)
3. Sparse activation (efficiency on modern hardware)

**Leaky ReLU as alternative:**
```
LeakyReLU(x, alpha=0.01) = max(alpha*x, x)

If x < 0: output = 0.01*x (small gradient, not zero)
If x > 0: output = x
```

**Pros:** Fixes dying ReLU problem

**Cons:** Slightly slower (branch operation)

**Your system:** Doesn't use leaky ReLU (not mentioned, using standard ReLU)

---

## Part 2: Normalization

### Batch Normalization (BatchNorm)

**Problem it solves:**
- Activation distributions shift during training (internal covariate shift)
- Weights receive inputs in different ranges → unstable learning
- Need smaller learning rates → slower convergence

**Solution:**
```
For each batch, normalize activations to mean=0, std=1:
x_normalized = (x - batch_mean) / batch_std

Then learn affine transformation:
output = gamma * x_normalized + beta
(gamma, beta are learned parameters)
```

**Effect:**
- Stabilizes activations
- Allows higher learning rates
- Acts as regularization (batch statistics are noisy)

**Problem with BatchNorm:**
- **Batch-size dependent:** Huge batch = stable estimates; tiny batch = noisy estimates
- **Training vs Inference different:**
  - Training: normalize using batch statistics
  - Inference: normalize using running average computed during training
  - Divergence if batch size or data distribution changes

**Your system:** Doesn't use BatchNorm (explicitly mentioned)

### Layer Normalization (LayerNorm)

**Alternative approach:**
```
For each sample in batch, normalize across features (not across batch):
x_normalized = (x - sample_mean) / sample_std

Then learn affine transformation:
output = gamma * x_normalized + beta
```

**Example:**
```
Batch of 2 samples, 4 features each:
Sample 1: [10, 20, 30, 40]  → mean=25, std=11.2
           Normalized: [-1.33, -0.45, 0.45, 1.33]

Sample 2: [2, 4, 6, 8]      → mean=5, std=2.23
           Normalized: [-1.33, -0.45, 0.45, 1.33]
```

**Pros:**
- **Batch-size independent:** Same computation regardless of batch size
- **No train-test divergence:** Same computation during training and inference
- Works well with small batches

**Cons:**
- Doesn't leverage batch information (independent per sample)
- Slightly slower than BatchNorm (batch operations faster on GPU)

**Your system uses:** LayerNorm in both retrieval and ranking stages

**Why LayerNorm instead of BatchNorm?**
1. Retrieval: large batch size (4096), but LayerNorm is safer for inference
2. Ranking: batch size 4096, but ranking input is dense (300+ dims), LayerNorm more stable
3. Production deployment: LayerNorm doesn't need running statistics (no drift)

---

## Part 3: Dropout

### Problem: Overfitting

Neural networks can memorize training data:
- Too many parameters relative to training data
- Network learns noise instead of true patterns
- Generalizes poorly to test data

### Solution: Dropout

```
During training:
- Randomly zero out activations with probability p
- Example: dropout(0.1) means each activation has 10% chance of being set to 0

During inference:
- Keep all activations
- Scale remaining activations by (1-p) to maintain expectation
```

**Effect:**
```
Example with dropout(0.1):
Training forward pass:
  [0.5, 0.3, 0.8, 0.1, 0.9] 
  → (randomly drop 10%)
  → [0.5, 0, 0.8, 0.1, 0]
  → (scale by 1/0.9)
  → [0.56, 0, 0.89, 0.11, 0]

Inference:
  [0.5, 0.3, 0.8, 0.1, 0.9]  # All kept, no scaling
```

**Why this helps:**
- Forces network to learn redundant representations (multiple paths)
- "Ensemble effect": training multiple sub-networks simultaneously
- Prevents co-adaptation (neurons relying on each other)

### Dropout Rate Selection

**Common choices:**
- Hidden layers: 0.2-0.5 (aggressive regularization)
- Input layer: 0.1 (gentle, preserve input information)
- Output layer: usually none (don't drop predictions)

**Your system uses:** 0.1 in all MLP blocks

**Why 0.1?**
- Light regularization (only 10% of activations dropped)
- Sufficient for your data scale (8.7M training examples)
- Too high (0.5) would lose too much information
- Too low (0.01) would barely regularize

**Rule of thumb:**
- Large dataset, simple model: low dropout (0.1)
- Small dataset, complex model: high dropout (0.5)
- Your case: medium-large dataset (8.7M), reasonably complex model → 0.1 makes sense

---

## Part 4: Optimization & Learning Rate

### Gradient Descent Intuition

```
Loss landscape is a landscape, weights are your position

Gradient: slope of landscape (which direction is downhill)
Learning rate: how big a step to take

Step = learning_rate * gradient

Too big step: overshoot, might diverge
Too small step: progress slowly, might get stuck in local minimum
```

### Learning Rate Schedules

**Constant learning rate:**
```
Learning rate = 0.001 throughout training
Simple, but might be suboptimal
- Early epochs: could learn faster with higher LR
- Late epochs: oscillates around minimum with fixed LR
```

**Learning rate with decay:**
```
LR decreases over time (slower learning as training progresses)

Step decay:
  Every N epochs, multiply LR by 0.1

Exponential decay:
  LR(t) = LR_0 * exp(-decay_rate * t)

Cosine annealing:
  LR(t) = LR_min + 0.5 * (LR_max - LR_min) * (1 + cos(pi * t/T))
  Starts high, smoothly decreases to LR_min
```

**Why decay?**
- Early epochs: steep gradients, big steps fine
- Late epochs: subtle gradients, need smaller steps
- Decay prevents oscillation near optimum

### Warmup Strategy

```
Issue: First batches have noisy gradient estimates
  Large embeddings (400 dims) * large gradients = explosion risk

Solution: Linear warmup
  LR starts at 0, linearly increases to 0.001 over first N steps
  Then follows decay schedule

Example (warmup_steps = 1000):
  Step 0: LR = 0.000
  Step 500: LR = 0.0005
  Step 1000: LR = 0.001 (warmup complete)
  Step 2000: LR = 0.0008 (then follows decay)
```

**Why warmup?**
- Embeddings are random at initialization
- Large gradients + large embeddings = numerical instability
- Gradual increase stabilizes training

**Your system's hyperparameters:**
- Base LR: 0.001
- Warmup: not explicitly mentioned (might be used, might not)
- Decay: not specified (likely constant or simple decay)

---

## Part 5: Gradient Clipping

### Problem: Exploding Gradients

```
Deep networks can amplify gradients through layers
If activation values are large, gradients multiply

Example:
Layer 1: output = 1000
Layer 2: dL/dW1 = gradient * 1000  (large)
Layer 3: dL/dW1 = gradient * 1000 * 1000  (huge!)

Result: weight update is enormous
  W1 = W1 - LR * 1,000,000
  Diverges / becomes NaN
```

### Solution: Gradient Clipping

```
Compute gradient normally, then clip to [-clip_value, +clip_value]

Pseudocode:
  gradient = compute_gradient()
  gradient = max(-1.0, min(1.0, gradient))  # Clip to [-1, 1]
  weights -= lr * gradient
```

**Effect:**
- Caps gradient magnitude
- Doesn't change direction, only magnitude
- Prevents divergence

**Your system uses:** gradient clip = 1.0

**Why 1.0?**
- Common default value
- Enough to prevent explosion, not so low it restricts learning
- After normalization, 1.0 is reasonable scale

---

## Part 6: Batch Size

### Effect on Training

```
Smaller batch size (32):
  - Noisier gradient estimates (based on 32 samples)
  - More frequent weight updates (per 32 samples)
  - Faster convergence to local minimum
  - Might overfit (noisy signals = regularization effect)

Larger batch size (4096):
  - Cleaner gradient estimates (based on 4096 samples)
  - Fewer weight updates per epoch
  - Slower convergence
  - Better generalization (average over many samples)
```

### Your System: Batch Size 4096

**Why so large?**
1. **In-batch negatives (retrieval stage):**
   - Larger batch = more negative samples
   - InfoNCE loss benefits from many negatives
   - 4096 batch size = 4095 negatives per positive

2. **Stability:**
   - Large batch = stable gradient estimates
   - Neural networks with embeddings need stability
   - Allows higher learning rate

3. **Modern GPUs:**
   - GPUs efficient with large batches
   - Memory abundant (can fit 4096 * 800 dims)

**Trade-off:** Slower convergence per epoch, but better per-update quality

---

## Part 7: Regularization

### L1 & L2 Regularization

**L2 Regularization (Weight Decay):**
```
Loss = Task_Loss + lambda * sum(weights^2)

Effect: Penalizes large weights, encourages small values
Prevents overfitting by keeping weights small (simpler model)
```

**L1 Regularization:**
```
Loss = Task_Loss + lambda * sum(|weights|)

Effect: Encourages sparsity (some weights exactly 0)
Useful for feature selection
```

**Your system:** No L1/L2 regularization used

**Why skip it?**
- Dropout sufficient for regularization
- Large dataset (8.7M examples) has natural regularization
- Complex model with embeddings might need explicit regularization (not used here)

---

## Checkpoint Questions

1. **Activation functions:**
   - Why does sigmoid have vanishing gradient problem?
   - Draw ReLU function. What's its gradient for x > 0? For x < 0?
   - Why is ReLU preferred in deep networks?

2. **Normalization:**
   - What's the key difference between batch normalization and layer normalization?
   - Why is layer normalization better for inference?
   - If batch size changes from 4096 to 32, what happens to batch norm statistics?

3. **Dropout:**
   - Explain dropout(0.1): what happens during training vs inference?
   - Why does dropout act as regularization?
   - If you increase dropout to 0.5, what's the trade-off?

4. **Learning rate & optimization:**
   - Why is warmup needed in your system?
   - What's the purpose of learning rate decay?
   - If LR is too high, what happens? Too low?

5. **Gradient clipping:**
   - Why are exploding gradients a problem in deep networks?
   - How does gradient clipping at 1.0 prevent divergence?
   - What does clipping preserve about the gradient (direction or magnitude)?

---

## Key Takeaways

1. **ReLU is standard:** No vanishing gradients, works in deep networks
2. **LayerNorm over BatchNorm:** For stability and inference consistency
3. **Dropout regularization:** Light (0.1) for large datasets
4. **Warmup + Decay:** Stabilize early training, prevent late oscillation
5. **Gradient clipping:** Prevent exploding gradients in complex networks

---

## Next Steps

Move to Module 04 (Contrastive Learning Theory). This is foundational for understanding the retrieval stage loss function (InfoNCE).
