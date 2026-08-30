# Q&A: Part 3 - Retrieval Stage

**Topics covered:** Purpose, architecture, training, inference, evaluation

**Purpose:** Append-only record of questions from Part 3 modules.

---

## Q&A Entries (Chronological)

### 50. Module 3.1: Vector Search Latency Bottleneck

> **Q:** What are the main sources of latency in retrieval? Where does time get spent going from user request to 100 candidates?

**User's first answer:** Ranking/scoring individual pairs is slowest; fetching features also takes time; network latency.

**Clarified answer:** User was thinking about inference costs, but missed the critical bottleneck—**vector search**.

**The real problem:**
```
You have: user embedding (1 vector), 3B video embeddings (3B vectors)
Naive search: compare user to all 3B videos
Cost: 3B × 64 multiplications = 192B operations
Time: ~192 seconds at typical hardware speeds (way over 50ms budget)

Solution: Use approximate nearest neighbor (FAISS) to search without checking all 3B
Cost: ~10-50ms to find top 100 candidates
Tradeoff: Might miss 5% of relevant videos, catch 95% (acceptable for retrieval)
```

**Latency breakdown (revised):**
1. Vector search (30-40ms): FAISS finds 100 candidates
2. Feature fetch (5-10ms): Load full features for those 100
3. Model inference (optional, 5-10ms): Score if needed
4. Network (5-10ms): RPC calls

**Key insight:** Vector search is the architectural bottleneck, not inference or features.

**Status:** ✅ Clarified; user now understands scale constraint

*Context: Module 3.1 - Candidate Generation Problem*

---

### 51. Module 3.1: FAISS Rebuild Frequency

> **Q:** If features update continuously in production, how often should you rebuild the FAISS index? What's the tradeoff?

**User's first answer:** Every several hours. Tradeoff between freshness and rebuild cost.

**Critical clarification:** FAISS rebuild frequency is **not independent**—it's **locked to model retraining**.

**Why they're coupled:**
```
FAISS index is built from video embeddings (64-dim vectors)
When you retrain your TTNN model, embeddings change (user tower and video tower both update)
Old FAISS index + new embeddings = mismatch (embeddings don't align with index clusters)
Result: FAISS returns garbage

Therefore: Must rebuild FAISS every time you retrain the model
```

**Retraining cadence (from Section 2):**
- Offline: Once per month (complete labels)
- Online: Every 6-12 hours (fresh clicks)

**FAISS rebuild cadence:**
- Tied to online retraining: Every 6-12 hours
- Cost: 30-60 min of offline computation per cycle
- Constraint: Can't retrain faster than every 6 hours (FAISS becomes bottleneck)

**Why "several hours" is correct:** Not arbitrary; determined by model retraining necessity.

**Status:** ✅ Clarified; user understands architectural coupling

*Context: Module 3.1 - FAISS and retrieval pipeline integration*

---

### 52. Module 3.2: Temperature Parameter in InfoNCE vs Cross-Entropy

> **Q (User-initiated):** Why is temperature tuning only discussed for InfoNCE loss, but not for cross-entropy loss? Are they different?

**Answer: They're technically the same; temperature is more critical for InfoNCE.**

**Similarity:**
```
Cross-entropy (classification):
  softmax(logits) = exp(logits) / sum(exp(logits))

InfoNCE (contrastive):
  softmax(dot_products / T) = exp(dot / T) / sum(exp(dot / T))

Both use softmax. You can add temperature to cross-entropy too (called temperature scaling).
```

**Why temperature is essential for InfoNCE but optional for cross-entropy:**

Classification:
- Fixed set of classes (1000 image categories)
- Architecture is rigid; class set doesn't change
- Tune learning rate to control gradient sharpness
- Temperature tuning is uncommon (implicit T=1)

Contrastive learning:
- Variable number of negatives (batch size varies, hard negative mining changes it)
- Softmax sharpness directly impacts gradient distribution
- More negatives → sharper softmax needed (lower T) to focus on hard negatives
- Fewer negatives → softer softmax okay (higher T)
- **Temperature becomes essential knob** because task structure is fluid

**Practical impact:**
- Cross-entropy: "Tune learning rate for gradient flow"
- InfoNCE: "Tune temperature for batch-dependent gradient sharpness"

**Status:** ✅ Clarified; temperature is same mechanism, different importance

*Context: Module 3.2 - TTNN training with contrastive loss*

---

### 53. Module 3.2: Cold-Start Embeddings Weakness

> **Q:** You said "embeddings alone are weak for new videos." Given TTNN, why is a new video's embedding weak? What information is missing?

**User's answer:** New video embeddings only contain content-related, static metadata features (title, category, duration). Social signals are unavailable (views, engagement, creator reputation), so embeddings have mediocre quality.

**Clarified understanding: Out-of-distribution problem**

User's answer identifies the symptom correctly. Deeper reason: **New videos are out-of-distribution for the trained model.**

The video tower learns from old videos' interaction patterns:
```
Old video (1M views, 50k likes):
  Embedding learned: "Users love this; similar videos also perform well"
  Rich interaction signal embedded in weights

New video (0 views, 0 engagement):
  Embedding is pure metadata guess: "Based on title/category, this looks like..."
  No learned experience from actual user behavior
```

**Why this matters:** The embedding is learned from *interactions*, not just features. Without interactions, it's untrained territory.

**Solution (preview):** Hybrid approach (content-based initially) + fast retraining loop to update embeddings as interactions arrive (Module 3.8-3.9).

**Status:** ✅ Correct; deepened with out-of-distribution insight

*Context: Module 3.2 - TTNN architecture and cold-start problem*

---

### 54. Module 3.2: Representing Sequential Features (Watch History)

> **Q:** How do you represent sequential features like "last 5 videos watched" as input to the user tower?

**Answer: Two approaches**

**Approach 1: Embedding + Aggregation (Production)**
```
Step 1: Look up embedding for each video in history
  Last 5 videos: [video_123, video_456, video_789, video_234, video_567]
  Each video already has learned embedding (64-dim) from video tower
  
Step 2: Aggregate (e.g., average)
  user_sequence_embed = mean([emb1, emb2, emb3, emb4, emb5])
  Result: 64-dim vector summarizing user's recent watching
  
Step 3: Concatenate with other user features and feed to user tower
  user_features = [age, country, device, user_sequence_embed, ...]
```

**Why this works:**
- Fast (averaging is O(n))
- Works well at scale (pre-computed video embeddings)
- Production-proven (low latency)

**Approach 2: Sequence Model (Research)**
```
Use LSTM or Transformer on sequence of video embeddings
  Input: [video_emb1, video_emb2, video_emb3, video_emb4, video_emb5]
  LSTM processes order: captures "user watched educational then comedy"
  Output: 64-dim embedding aware of sequence
  
Benefit: Captures order-dependent patterns
Cost: Higher latency, marginal gain in most cases
Decision: Usually not worth it for production
```

**Interview answer:** "For production, we average the embeddings of recent videos—it's fast and captures user preference without sequence complexity. In research, we tested LSTM-based approaches for order awareness, but the latency-to-accuracy tradeoff wasn't worth it at 200-300ms budget."

**Status:** ✅ Explained; practical guidance provided

*Context: Module 3.2 - User tower feature representation*

### 55. Module 3.3: Text/Image Encoders Deep-Dive (Pending)

> **Q:** How do BERT, ResNet, CLIP-Text, and CLIP-Image compare? Which should I use when? What are the tradeoffs?

**Status:** 🚧 **PENDING DEEP-DIVE** (User needs this for interview prep)

**Why this matters:**
- User has CLIP mentioned on resume
- Interview will likely ask: "Tell me about CLIP. Why did you choose it over BERT/ResNet?"
- Need to understand tradeoffs and when each encoder is appropriate

**Topics to cover when consolidating:**
1. **BERT:** Text encoder, pre-trained on language, fine-tuning common
2. **ResNet:** Image encoder, pre-trained on ImageNet, good for visual features
3. **CLIP-Text:** Text encoder aligned with images semantically, no fine-tuning usually needed
4. **CLIP-Image:** Image encoder aligned with text semantically, understands semantic meaning not just pixels
5. **Comparison:** Pre-training data, semantic alignment, latency, accuracy, cold-start performance
6. **When to use each:** CLIP for content-rich cold-start? BERT for fine-tuned domains? ResNet for visual-only?
7. **Integration:** Project 512/2048 → 64-dim, latency implications at scale

**Resume context:** You used CLIP → be ready to explain:
- Why you chose CLIP over BERT/ResNet
- How you integrated it into your system
- Tradeoffs you discovered (accuracy vs latency)
- A/B test results if you have them

**Plan:** After Section 3 complete (Modules 3.1-3.9), consolidate a dedicated deep-dive comparing these encoders.

**Related:** Q54 (feature representation, touch on encodings)

*Context: Module 3.3 - Feature embeddings; Resume interview prep*

---

*Last updated: 2026-08-30*
