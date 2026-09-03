# Learning Gaps: Part 04 - Ranking Stage

**Purpose:** Track concepts and skills that are hard to grasp or need repeated explanation.

---

## Tracked Gaps

### Layer-by-Layer Interaction Building (Q2)

**The confusion:** Why Layer 0 captures two-way interactions but Layer 1 captures three-way. Struggled to articulate what makes Layer 1 three-way: the difference between operating on x_0 (raw features) vs x_1 (encoded patterns).

**What helped:** Concrete numerical example showing:
- Layer 0: W_0^T x_0 = weighted sum of features (2-way)
- Layer 1: W_1^T x_1 = weight x feature x Layer0_pattern (3-way)
- Key insight: x_1 contains encoded Layer 0 patterns, so Layer 1 sees "three things multiplied"

**Status:** in-progress (understand conceptually, need to articulate clearly)
**Update 2026-09-01:** core 4.5 now unpacks the mechanism explicitly - Layer 1 is three-way because each term is (weight) x (feature x Layer0_pattern), i.e. three things multiplied. Re-check whether that lands; mark resolved if it does.

---

### Element-Wise Multiply & Exponential Parameters (Q8)

**The confusion:** How does element-wise multiply ( (*) ) prevent exponential parameters when capturing high-order interactions? Why does stacking enable 7-way interactions efficiently?

**What helped:** Comparison:
- Pure DNN: needs 300k+ params in hidden layer to learn 3-way combinations
- Cross Network: stacks 6 layers x ~300 params each = ~115k total (with low-rank)
- Element-wise multiply encodes "memory" so next layer builds on it

**Status:** in-progress (understand the benefit, still need to fully grasp the mechanism)
**Update 2026-09-01:** core 4.5 frames the element-wise multiply as writing each layer's finding INTO the vector so the next layer can treat it as input - order accumulates by composition, never by enumeration. Still the thinnest of the three; worth a rehearsal.

---

### Strategic Sparsity vs Dead Neurons (Q4 - Module 4.5)

**The confusion:** Why ReLU intentionally zeros out neurons is different from "dead neurons" being a problem. The distinction between:
- Strategic sparsity: neuron can reactivate later (healthy)
- Dead neurons: neuron permanently broken (pathology)

**What helped so far:** Visual examples showing:
- Strategic: neuron outputs 0 now, but gradient flows through other paths -> weights can change -> neuron can activate later
- Dead: neuron always outputs 0 AND gradient is 0 -> weights never change -> permanently stuck
- How higher learning rate and L2 regularization can pull neurons out of dead state

**Status:** in-progress (understand conceptually at surface level, need deeper intuition on gradient flow paths and why gradient=0 is different from forward-pass=0)
**Update 2026-09-01:** core 4.6 resolves this at the batch level - within ONE example x<0 does give gradient 0 (your instinct was right); the distinction is whether the neuron is inactive on EVERY example in the batch. Also corrected there: a higher learning rate cannot revive a dead neuron, since scaling zero is still zero.

---

*Last updated: 2026-09-01*
