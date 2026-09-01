# Learning Gaps: Part 04 - Ranking Stage

**Purpose:** Track concepts and skills that are hard to grasp or need repeated explanation.

---

## Tracked Gaps

### Layer-by-Layer Interaction Building (Q2)

**The confusion:** Why Layer 0 captures two-way interactions but Layer 1 captures three-way. Struggled to articulate what makes Layer 1 three-way: the difference between operating on x_0 (raw features) vs x_1 (encoded patterns).

**What helped:** Concrete numerical example showing:
- Layer 0: W_0^T x_0 = weighted sum of features (2-way)
- Layer 1: W_1^T x_1 = weight × feature × Layer0_pattern (3-way)
- Key insight: x_1 contains encoded Layer 0 patterns, so Layer 1 sees "three things multiplied"

**Status:** in-progress (understand conceptually, need to articulate clearly)

---

### Element-Wise Multiply & Exponential Parameters (Q8)

**The confusion:** How does element-wise multiply (⊙) prevent exponential parameters when capturing high-order interactions? Why does stacking enable 7-way interactions efficiently?

**What helped:** Comparison:
- Pure DNN: needs 300k+ params in hidden layer to learn 3-way combinations
- Cross Network: stacks 6 layers × ~300 params each = ~115k total (with low-rank)
- Element-wise multiply encodes "memory" so next layer builds on it

**Status:** in-progress (understand the benefit, still need to fully grasp the mechanism)

---

*Last updated: 2026-08-31*
