# Sequence Feature Encoding: Transformer Approach

> **DRAFT - not yet reviewed.** Locked design, implementation deferred. Structure will stabilize once implementation details are finalized.

## Overview

When users interact with a platform sequentially (watch videos, click items, make purchases), those **sequence features** are valuable signals for prediction. This module covers how to encode variable-length sequences into fixed-length embeddings suitable for ranking models.

**Core problem:** User's last 50 videos is useful context, but:
- Different users have different history lengths (some 3, some 500+)
- Ranking model needs fixed-size inputs
- Simple approaches (mean-pooling, flattening) lose temporal order and interaction patterns

**Solution:** Transformer encoder that learns to compress sequence information into a single vector.

---

## Why Transformer for Sequences?

### **Simpler Baselines (and their gaps)**

**Approach 1: Mean/Max Pooling**
```
Input: [e1, e2, e3, ..., e10]  (variable length, embeddings from item tower)
Output: mean([e1, e2, ..., e10])  (128-dim fixed)

Pros: Simple, fast, no training
Cons: Loses temporal order; treats all videos equally
```

**Approach 2: Attention Pooling**
```
Learn weights: w = attention_network(e1, ..., e10)
Output: w1*e1 + w2*e2 + ... + w10*e10

Pros: Learns which videos matter most
Cons: Still doesn't capture video-to-video interactions
```

**Approach 3: Transformer Encoder**
```
Input: [e1, e2, e3, ..., e10]
Self-attention: each video attends to all others
  "After comedy, user watched romance" → pattern learned
Output: h_final = aggregate([h1, h2, ..., h10])

Pros: Captures interaction patterns (sequences matter)
Cons: More complex, needs tuning
```

### **When Transformer Wins**

Transformer is worth the complexity when:
1. **Interaction patterns matter** (video sequences are predictive, not just individual videos)
2. **Recency structure matters** (recent videos more important than old ones)
3. **You have enough data** (10M+ examples to train the encoder)

**In this system:** Yes to all three. User's last 5 videos are highly predictive of next video; recent history is more important than old history.

---

## Architecture: Locked Design

### **Data Flow**

```
User's recent videos (variable length, e.g., 7 videos):
  [video_1, video_2, ..., video_7]
          ↓
Item tower (frozen, from TTNN retrieval stage):
  Embed each video → [e1, e2, ..., e7] (each 128-dim)
          ↓
Transformer encoder:
  Input shape: [batch_size=1, seq_len=7, embedding_dim=128]
  Output shape: [batch_size=1, seq_len=7, embedding_dim=128]
    (one hidden state per position)
          ↓
Aggregation (use last hidden state):
  watch_history_embedding = h7 (final position hidden state)
  Shape: [128]
          ↓
Ranking model input:
  Concatenate: [watch_history_embedding, user_embedding, candidate_embedding, ...]
  Input to ranker MLP
```

### **Transformer Encoder Architecture**

**Hyperparameters (locked):**
- Number of layers: 3
- Attention heads: 3
- Hidden dimension: 128
- Max sequence length: 50 (pad/truncate to this)
- Positional encoding: Learnable embeddings (one per position)

**Architecture:**
```python
# Pseudocode
class SequenceEncoder:
  def forward(self, video_embeddings):  # [batch, seq_len, 128]
    # Add positional info
    x = video_embeddings + positional_embeddings  # [batch, seq_len, 128]
    
    # 3 transformer layers
    for layer in transformer_layers:
      x = self_attention(x)  # Each position attends to all
      x = feedforward(x)      # MLP per position
      x = layer_norm(x)       # Normalize
    
    # Return last hidden state as sequence encoding
    output = x[:, -1, :]  # [batch, 128]
    return output
```

---

## Training Strategy: Pretrain + Freeze

### **Why Pretrain + Freeze (chosen approach)**

| Approach | Pros | Cons |
|----------|------|------|
| **Pretrain + Freeze** (chosen) | Fast ranker training; stable gradients; reusable; simpler debugging | Limited to pretraining signal; can't adapt to ranking task |
| **End-to-end training** | Ranking-optimized; no domain gap | Slower; needs more data; gradient instability risk |

**Decision logic:** Learning goal takes priority. Pretrain + freeze is conceptually cleaner and avoids training complexity (gradient instability from multi-task losses).

### **Pretraining Phase**

**Objective:** Teach the transformer to compress watch sequences into meaningful representations.

**Task:** Predict next video embedding from previous 9 videos.

```
Training example:
  Input: [e1, e2, ..., e9]  (first 9 videos watched)
  Target: e10  (next video watched)
  
  Loss: MSE(transformer_output, e10_true)
  
Intuition: Model learns to extract patterns from sequences
  "If user watched [action, action, comedy], next likely is action"
```

**Pretraining data:** Collect user watch sequences from production logs (millions of examples).

**Training loop:**
1. Sample user's watch sequence (e.g., last 20 videos)
2. For each position i=10 to 20:
   - Input: [e1, ..., e(i-1)]
   - Target: e_i
   - Compute loss
3. Backprop, update transformer weights
4. Repeat until convergence (~100K iterations, ~1-2 hours on GPU)

**Convergence:** MSE loss drops from ~0.5 to ~0.1 (model learns to predict next video).

### **Ranking Phase**

Once pretrained, **freeze the transformer** (don't update weights).

```
For each ranking request:
  1. User has 7 recent videos: [v1, ..., v7]
  2. Get embeddings: [e1, ..., e7] from frozen TTNN item tower
  3. Encode: watch_embedding = frozen_transformer([e1, ..., e7])
  4. Concatenate with other features → feed to ranker
  5. Ranker scores candidates (only ranker weights update)
```

**Benefits:**
- Transformer is stable (no gradient conflicts from ranking loss)
- Ranker training is faster (fewer parameters to optimize)
- Interpretable (watch encoding is separate from ranking scoring)

---

## Technical Details (Deferred Implementation)

These are locked in design but deferred for next session's implementation:

### **Positional Encoding**

**Problem:** Transformer needs to know "video 1 was oldest, video 7 is most recent."

**Solution:** Add learnable position embeddings.

```
x_pos = video_embedding + positional_embedding[position]

Example:
  pos_emb[0] = random vector (position 0, oldest)
  pos_emb[1] = different vector (position 1)
  ...
  pos_emb[6] = different vector (position 6, most recent)

Learned during pretraining: model learns "position 6 is most predictive"
```

**Details to implement:**
- Initialize: random normal, shape [max_len=50, hidden_dim=128]
- Gradient: learned (updated during pretraining)
- Scale: normalize to match embedding scale

### **Padding & Masking**

**Problem:** Users have different history lengths.

**Solution:** Pad to fixed length, mask padded positions.

```
User A (3 videos):
  Videos: [v1, v2, v3]
  Embeddings: [e1, e2, e3]
  Padded: [e1, e2, e3, PAD, PAD, ..., PAD]  (50 total)
  Mask: [1, 1, 1, 0, 0, ..., 0]  (1=real, 0=padding)

Transformer attention: ignores all positions with mask=0
  (doesn't learn spurious patterns from padding)
```

**Implementation:** Apply mask in self-attention layer before softmax.

### **Pretraining Loss**

Two options (choose during implementation):

**Option A: MSE Loss (Simplest)**
```
loss = mean_squared_error(predicted_embedding, target_embedding)

Pros: Simple, fast
Cons: Assumes embeddings are normally distributed (may not be)
```

**Option B: Contrastive Loss (Robust)**
```
loss = negative_log_likelihood(
  similarity(predicted, target) / temperature,
  logits over all videos in batch
)

Pros: More robust, standard for embeddings
Cons: Requires constructing negative examples
```

---

## Integration with Ranking Model

### **Input Shape Walkthrough**

For a batch of ranking requests:

```
Batch size: 32 ranking requests
Per request:
  - watch_history_embedding: [128]  ← from transformer
  - user_embedding: [64]            ← user features
  - candidate_embedding: [128]      ← item tower, for candidate
  - other_features: [256]           ← context (time, device, etc.)

Concatenated input: [128 + 64 + 128 + 256] = [576]
          ↓
Ranker MLP: [576] → [512] → [256] → [128] → [3 outputs]
  (CTR, watch_time, engagement)
```

### **Serving Architecture**

```
Online ranking request:
  1. Retrieve user's recent videos (from Redis, ~10ms)
  2. Get video embeddings from precomputed store (~5ms)
  3. Run frozen transformer encoder (~5ms)
  4. Concatenate features (~1ms)
  5. Run ranker MLP (~10ms)
  
  Total: ~31ms (fits in latency budget)
```

---

## Current Status & Next Steps

**Locked:** Architecture, hyperparameters, training strategy  
**Deferred to implementation phase:** Positional encoding details, padding logic, loss function choice, pretraining loop

**When to implement:**
- After Module 5 (Re-Ranking) complete
- Before Module 6.3 (Latency optimization)
- Can be parallelized with re-ranking implementation

**Complexity level:** Medium (transformer architecture familiar, but integration with ranking model requires careful engineering)

---

*Consolidates: [[Q85-sequence-features]]*  
*Status: Design locked, implementation deferred*  
*Last updated: 2026-09-01*
