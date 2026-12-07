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

**Update 2026-09-16: the explanation under "What helped" and in the 09-01 update is wrong.** Interaction order counts input features multiplied together, and weights do not count. W_0 x_0 is a weighted sum, order 1, not 2-way. The element-wise multiply by x_0 raises the order by one per layer, so x_1 has order up to 2 and x_2 up to 3. The old count reached the right answer because counting the weight and skipping the element-wise multiply cancel out. Core 4.5 was rewritten with the correct bookkeeping and a two-feature example; qa Q73 carries a SUPERSEDED note.

**For the next session:** do not rehearse "three things multiplied". Teach the corrected version from core 4.5 and test it. Whether this entry is resolved is your call once that is done.

---

### Element-Wise Multiply & Exponential Parameters (Q8)

**The confusion:** How does element-wise multiply ( (*) ) prevent exponential parameters when capturing high-order interactions? Why does stacking enable 7-way interactions efficiently?

**What helped:** Comparison:
- Pure DNN: needs 300k+ params in hidden layer to learn 3-way combinations
- Cross Network: stacks 6 layers x ~300 params each = ~115k total (with low-rank)
- Element-wise multiply encodes "memory" so next layer builds on it

**Status:** in-progress (understand the benefit, still need to fully grasp the mechanism)
**Update 2026-09-01:** core 4.5 frames the element-wise multiply as writing each layer's finding INTO the vector so the next layer can treat it as input - order accumulates by composition, never by enumeration. Still the thinnest of the three; worth a rehearsal.

**Update 2026-09-16:** core 4.5 now states the mechanism more precisely. Each layer multiplies by x_0 exactly once, which adds exactly one order, and the weighted sum W_l x_l only recombines products already built. The "memory" framing above is compatible with this, but the precise statement is the one to teach. Same rewrite as the entry above.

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

### Calibration vs blend weights (review R01 #8)

**The confusion:** "At serving, we need calibrate the weights based on business needs." Calibration and weight choice are two different steps. Calibration corrects each head's probabilities to real rates and produces no weights. Blend weights are chosen from business value and selected by A/B test. After calibration, the user expected a new weight to be computed from it; nothing computes it.

**What helped:** a two-video blend where inflating p_click 3x flips the order, then a separate answer to "how are weights computed": value per event in click units, then A/B test.

**What did not help:** explaining calibration methods when the question was about the weights, and describing a correction ("change the guess 0.30 into 0.10") without saying which component performs it. Both produced strong frustration.

**Status:** in-progress, 1 occurrence (2026-09-16). Core 4.5 "Choosing the Blend Weights" and core 6.1 "How to calibrate a head" now separate the two.

---

### Matrix rank (prerequisite for low-rank factorization, review R01 #10)

**The confusion:** asked why low rank works in the DCNv2 cross network, then: "I am not having heavy math background ... what does rank mean, I don't have a good understanding." The first answer used rank, U V^T and a factorized 3 x 3 matrix without defining rank. Low-rank factorization cannot be understood without it.

**What helped:** rank as "the number of truly different patterns in a table": a 3 x 3 table whose rows are all multiples of [1, 2, 3] (rank 1), and one whose third row is the sum of the first two (rank 2). Then the cross-layer table as 300 rows built from 32 shared patterns, counted as 19,200 numbers instead of 90,000.

**Status:** in-progress, 1 occurrence (2026-09-16). Core 4.5 "Why low rank works" now defines rank before using it.

---

*Last updated: 2026-09-16*
