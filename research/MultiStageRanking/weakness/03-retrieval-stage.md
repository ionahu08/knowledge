# Learning Gaps: Part 3 - Retrieval Stage

**Purpose:** Track concepts that are hard to grasp or need clarification. Updated as gaps are identified and resolved.

---

## Tracked Gaps

### CLIP vs BERT vs ResNet: When to Use Each

**The confusion:** Resume mentions CLIP usage, but unclear on:
- Why CLIP over BERT/ResNet?
- What's the semantic alignment advantage?
- Tradeoffs: latency vs accuracy at scale?
- When is each encoder appropriate?

**Why this matters:** Interview question likely: "Tell me about CLIP. Why did you choose it?" Need confident, detailed answer grounded in understanding.

**What helped:** the shared-embedding-space argument, stated as a mechanism rather than a preference. BERT and ResNet output into unrelated spaces, so the model must LEARN the text-image relationship from interaction data - which a cold-start item does not have. CLIP inherits that alignment from 400M pairs of contrastive pre-training. Framing it as "the mechanism you rely on fails exactly when you need it" made the choice defensible rather than memorized.

Also useful: noticing CLIP is trained with the same contrastive setup as the TTNN (two towers, in-batch negatives, temperature-scaled softmax) - just text/image towers instead of user/item.

**Status:** [resolved 2026-09-01] Written up in core 8.2 and reviewed - covers pre-training data and objectives, the cold-start argument, selection framework, 512->64 projection, precompute-at-upload, and a ~45s interview answer with three likely follow-ups.

**Still worth rehearsing:** the honest caveats, since they are what survive follow-up. CLIP's advantage is concentrated on cold-start and cross-modal similarity; a fine-tuned BERT still wins on specialized domain vocabulary, and for warm items the learned embedding dominates regardless.

---

## Section 3 Complete

All 7 modules (3.1-3.7) completed with strong understanding:
- [x] Vector search bottleneck & FAISS (Q50, Q51)
- [x] TTNN architecture & training (Q52-Q54)
- [x] Multiple retrieval sources & stability dynamics (Q63, Module 3.9)
- [x] Hard negatives reasoning (Q62)
- [x] Cold-start handling (all modules)

**Nothing pending from Section 3.** The CLIP deep-dive (Q55) is resolved above.

---

*Last updated: 2026-09-01*
*Related: core 8.2 (the deep-dive), Q55 (source question)*
