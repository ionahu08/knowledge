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

(Corrected 2026-12-07: that framing overstates the mechanism, and core 8.2 no longer uses it. The projections and the tower are shared and train on every video's clicks, so a new video does get the learned text-image link. The accurate version: with BERT + ResNet the link exists only inside the click-trained tower and is only as good as those clicks; CLIP's link exists from upload, from ~400M pre-training pairs, with zero interactions and no training. The status line is the user's call.)

Also useful: noticing CLIP is trained with the same contrastive setup as the TTNN (two towers, in-batch negatives, temperature-scaled softmax) - just text/image towers instead of user/item.

**Status:** [resolved 2026-09-01] Written up in core 8.2 and reviewed - covers pre-training data and objectives, the cold-start argument, selection framework, 512->64 projection, precompute-at-upload, and a ~45s interview answer with three likely follow-ups.

**Still worth rehearsing:** the honest caveats, since they are what survive follow-up. CLIP's advantage is concentrated on cold-start and cross-modal similarity; a fine-tuned BERT still wins on specialized domain vocabulary, and for warm items the learned embedding dominates regardless.

---

### Item content features vs item embedding (refresh cadence)

**The confusion:** asked how often item inputs refresh, the proposed model was "for content it will be updated every online training". Content features (title, category, thumbnail encoding) never change after upload. What changes at every online training run is the item embedding, the item tower's output, because the weights change. The tower's input and the tower's output were treated as one thing.

**Level confusion again.** This is the input-vs-output form of the "which level?" shape in `trajectory.md`, and it sits next to review R01 entry 3 (weights are a function, an embedding is its output).

**What helped:** splitting the item row into two rows with different cadences: content features once at upload, embeddings every retrain.

**Status:** in-progress, 1 occurrence (review R01 entry 4, 2026-09-16). Core 6.5 Refresh Cadence by Input now separates them.

---

### Hard negatives in retrieval: a small mixed-in share vs hard negatives alone

**The confusion:** asked "why not add some hard negative to retrieval", with two reasons against: the model would behave like a ranker, and mining costs extra. Both reasons are real, but they apply to training on hard negatives alone. A small mined share mixed into in-batch negatives is standard and helps. The belief most likely came from qa Q62, which answered a flat "no" and carried no correction note until 2026-09-16.

**What helped:** a three-row table: in-batch only, in-batch plus a small hard share, hard only. Plus the third risk, false negatives: the closest unclicked items are often ones the user would like but never saw.

**Status:** in-progress, 1 occurrence (review R01 entry 19, 2026-09-16). Core 3.7 states the mixture and now the false-negative risk.

---

## Section 3 Complete

All 7 modules (3.1-3.7) completed with strong understanding:
- [x] Vector search bottleneck & FAISS (Q50, Q51)
- [x] TTNN architecture & training (Q52-Q54)
- [x] Multiple retrieval sources & stability dynamics (Q63, Module 3.9)
- [x] Hard negatives reasoning (Q62)
- [x] Cold-start handling (all modules)

**Status as of 2026-09-16:** the checklist above records the original learning loop. Review R01 opened two in-progress entries in this file (refresh cadence, hard negatives mixture), so Section 3 is not free of open items. The CLIP deep-dive (Q55) remains resolved.

---

*Last updated: 2026-09-16*
*Related: core 8.2 (the deep-dive), Q55 (source question)*
