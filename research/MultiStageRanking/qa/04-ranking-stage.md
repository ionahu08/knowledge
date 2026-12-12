# Q&A: Part 4 - Ranking Stage

**Topics covered:** Ranking objectives, multi-task learning, weight tuning via A/B testing, loss functions, position bias

**Purpose:** Append-only record of questions from Part 4 modules.

---

## Q&A Entries (Chronological)

### 64. Module 4.1: Multi-Task Weight Tuning via A/B Testing

> **Q:** You mention "weights tuned via A/B testing quarterly". How does that actually work? What metrics matter? How do you decide which variant wins?

**User's question:** Deep dive into A/B testing methodology for multi-task learning weight tuning.

**Comprehensive answer:**

**A/B Test Structure:**

1. **Choose weight variations:**
   ```
   Control:      w_CTR=0.5, w_watch=0.3, w_eng=0.2
   Treatment A:  w_CTR=0.4, w_watch=0.4, w_eng=0.2  (hypothesis: boost watch time)
   Treatment B:  w_CTR=0.6, w_watch=0.2, w_eng=0.2  (hypothesis: boost CTR)
   Treatment C:  w_CTR=0.4, w_watch=0.3, w_eng=0.3  (hypothesis: boost engagement)
   ```
   
   Rules: Weights sum to 1.0; test 3-4 variants per experiment; base hypotheses on business insights.

2. **Deploy separate models:**
   - Train ranking model for each weight combination
   - Each model trained with its own loss: w_CTRxL_CTR + w_watchxL_watch + w_engxL_eng
   - Deploy each model to ~25% traffic (equal split)

3. **Run for 1-2 weeks:**
   - 1 week: Detects large effects (>10%); risk of novelty effects
   - 2 weeks: Detects medium effects (>5%); steady-state metrics stable
   - 4+ weeks: Only for major changes; too slow for weight tuning

4. **Measure metrics:**
   ```
   Primary (what we're optimizing):
     - CTR (click rate)
     - Watch time (average seconds watched)
     - Engagement % (like/share/rewatch rate)
   
   Secondary (guard against harmful tradeoffs):
     - DAU (daily active users - did we harm users?)
     - Session length (overall engagement time)
     - Retention day 7 (users come back?)
     - Churn (did users leave permanently?)
   
   Business:
     - Revenue (ads/subscriptions)
     - Creator satisfaction
   ```

5. **Interpret results:**

   **Example outcome:**
   ```
   Metric            Control    A (boost watch)   B (boost CTR)   C (boost eng)
   -------------------------------------------------------------------------
   CTR               8.5%       8.2% (-3.5%)      8.9% (+4.7%)    8.1% (-4.7%)
   Watch time        195s       210s (+7.7%)      185s (-5.1%)    192s (-1.5%)
   Engagement        3.2%       3.1% (-3.1%)      3.0% (-6.3%)    3.8% (+18.8%)
   -------------------------------------------------------------------------
   DAU               10M        10M (0%)          10M (0%)        9.95M (-0.5%)
   Retention D7      65%        65.2%             64.8%           65.5%
   ```

   **Decision framework:**
   
   Treatment A: [x] SHIP
     - Watch time up 7.7% (goal achieved)
     - CTR down 3.5% (acceptable tradeoff; watch time > clickthrough)
     - DAU/retention stable (no harm)
     - **Verdict:** Ship. Update production weights to A.
   
   Treatment B: [ ] DON'T SHIP
     - CTR up 4.7% (goal achieved)
     - Watch time down 5.1% (BAD - clickbait signal)
     - Engagement down 6.3% (WORSE)
     - Retention down 0.2% (churn)
     - **Verdict:** Reject. CTR boost is gaming the system.
   
   Treatment C: NOTE: INVESTIGATE
     - Engagement up 18.8% (huge!)
     - CTR/watch time down slightly (small tradeoffs)
     - DAU down 0.5%, session length down 1.8% (concerning)
     - **Verdict:** Need 2+ week experiment to confirm. Is DAU loss sustainable or will it recover?

6. **Iterate quarterly:**
   ```
   Q1: Ship weights based on quarterly A/B test
   Q2: Run new experiment with updated hypotheses
   Q3: Ship new weights if proven better
   Q4: Repeat
   ```
   
   **Why quarterly?** User behavior shifts with seasons, content trends, feature launches. Weights drift stale without refresh.

**Key insights:**

- **Novelty effects:** Day 1-2 metrics spike; real effects emerge by day 7-14. Always run 2+ weeks.
- **Metric gaming:** Watch engagement metric alone -> clickbait. Monitor retention/churn to detect harm.
- **Confounding:** Sync experiments; avoid other major changes during A/B test week.
- **Statistical power:** At 10M DAU, 1-week experiments are highly powered (detect 5% effects reliably).
- **Primary vs secondary:** Primary metric (CTR/watch) must improve; secondary (DAU/retention) must not degrade.

**Production decision:** Only ship if (1) primary metric positive, (2) secondary metrics stable/positive, (3) p<0.05 statistical significance, (4) business metrics positive.

**Status:** [x] Complete understanding; demonstrates production-level A/B testing discipline

**Interview importance:** [!] CRITICAL (will be asked "how do you tune weights in production?")

*Context: Module 4.1 - Ranking weight tuning via A/B testing methodology*

> **SUPERSEDED, 2026-09-16.** Two parts of this entry are revised in core.
>
> **Which weights are tuned.** The entry trains one model per weight set, using 0.5 / 0.3 / 0.2 as
> loss weights. Core 4.3 now tunes the serving blend weights instead: one trained model, four
> blend configs, no retraining. Loss weights are set by class balance (core 1.4, 4.2): 2.0 / 3.3 /
> 50.0, with the rare engagement head weighted highest. Using 0.5 / 0.3 / 0.2 as loss weights gave
> engagement the smallest weight, which is the equal-weights failure made worse.
>
> **Duration.** "1 week detects large effects (>10%), 2 weeks detects medium effects (>5%)" treats
> power as the constraint. At 10M DAU and 25% per arm, one day gives an MDE of about 0.64% on
> watch time. Two weeks are for novelty decay, weekday mix and D7 retention (core 4.8, 6.2).

> SUPERSEDED 2026-12-11: Treatment A does not ship as tested, because its CTR drop of 3.5% breaches the 3% CTR guardrail that core 4.8 sets for a watch-time test; see core 4.3.

---

### 65-72. Module 4.3: Ranking Architecture Overview (DCNv2) - Checkpoint Questions

**User's learning:** Checkpoint verification after reading Module 4.3 (Ranking Architecture Overview)

**Q65: Why doesn't TTNN (retrieval architecture) work for ranking?**

> **SUPERSEDED (2026-12-07):** "TTNN does not learn interactions between user and item features" is wrong. A dot product is a rank-64 cross; the limit is that the interaction must factorize into separately computable sides, which keeps the item vector precomputable. See core 4.5 and review R02 #7.

> **Q:** Why doesn't TTNN (the retrieval architecture) work for ranking? What's the core limitation?

**Answer (User provided):** TTNN only captures the relationship between item and users (similarity score) but it doesn't learn interactions between user and item features.

**Analysis:**
- [x] CORRECT. This is exactly the core insight.
- TTNN was designed for scalability (precompute item tower, one dot product at serving)
- But ranking needs feature interaction modeling (user_age x video_category, user_available_time x video_length, etc.)
- These interactions are lost in the dimension reduction from hundreds of features to 64-dim embeddings

**Key insight:** Retrieval optimizes for speed via precomputation; ranking optimizes for accuracy via feature interactions.

*Context: Module 4.3, Part 1-3*

---

**Q66: Explain the full DCNv2 architecture flow.**

> **Q:** Walk me through how 300 input features become task head predictions in DCNv2.

**Answer (User provided):**
The 300 input features are processed in two paths:
1. Cross network: Learns explicit feature interactions using formula x_{l+1} = x_0 (elementwise) (w_l^T x_l) + x_l across 4-6 layers, outputs 300 dims
2. Deep network: Learns implicit interactions via MLP [300->1024->512->256->128], contracts progressively

The output vectors are concatenated (300+128=428 dims), passed through a shared linear layer, then enters each task head for predictions.

**Analysis:**
- [x] EXCELLENT understanding of full flow
- Minor clarification: Cross network stays 300 dims (not expanding)
- Both paths use same 300-dim input
- Concatenation (not addition/averaging) preserves both types of information

**Key insight:** Explicit (cross) + Implicit (deep) = complementary, faster convergence

*Context: Module 4.3, Part 6-9*

---

**Q67: Give examples of explicit vs implicit interactions.**

> **Q:** Give an example of an explicit interaction captured by cross network and an implicit interaction captured by deep network.

**Answer (Claude provided):**

**Explicit (Cross Network):** user_sports_interest x video_sports_content
- Cross network weights have high values for these two features
- Interaction is structured, pairwise, interpretable
- Example: sports_fan (0.9) x sports_video (0.8) -> high watch probability

**Implicit (Deep Network):** user_age x video_category x time_of_day
- Deep network learns this 3-way interaction hidden in ReLU layers
- Can't easily inspect and say "these interact"
- Example: age_45 + comedy_video + 8am_worktime -> very_low_engagement (too busy to watch)

**Key insight:** Explicit = efficient pairwise; Implicit = powerful multi-way

*Context: Module 4.3, Part 6-7*

---

**Q68: Explain low-rank factorization in cross network.**

> **Q:** Why use low-rank factorization in cross network? What's the tradeoff?

**Answer (User provided):** Trade slightly less expressiveness for much fewer number of parameters, saving computational cost while keeping the model expressive enough.

**Analysis:**
- [x] CORRECT understanding
- Full cross network: 300 dims x 6 layers = 1,800 weight parameters
- Low-rank (rank-32): 2x300x32 per layer = ~115k parameters total
- Trade-off: Rank-32 is sufficient; diminishing returns beyond it
- Result: Faster training, less overfitting, inference still fast

**Key insight:** 10x parameter reduction, <5% expressiveness loss

*Context: Module 4.3, Part 7*

> **SUPERSEDED in part, 2026-09-16.** The parameter counts above are wrong: a full-rank cross layer
> is 300 x 300 = 90,000 parameters (540,000 over 6 layers), and rank 32 is 2 x 300 x 32 = 19,200
> per layer, so the reduction is about 4.7x, not 10x. "<5% expressiveness loss" has no source; the
> rank is chosen by measurement. Core 4.5 already had the counts; see review R01 entry 10 for why
> low rank works.

> SUPERSEDED 2026-12-11: rank 32 and 6 layers are design choices with no measurement; the DCN-V2 paper reports that rank = input size / 4 (75 at d = 300) kept full-rank accuracy and that gains plateau beyond 2 cross layers; see core 4.5.

---

**Q69: Why predict multiple signals instead of one composite score during training?**

> **Q:** Why predict three signals (CTR, watch time, engagement) separately during training instead of blending them into one composite loss?

**Answer (User provided):** Enables monitoring per-task level metrics and detecting early task conflict; easy to adjust when task priority shifts; easier to interpret.

**Analysis:**
- [x] EXCELLENT production-thinking
- Benefits:
  1. Monitor per-task metrics (CTR at 8.5%, watch at 195s, engagement at 3.2%)
  2. Detect task conflict early (CTR up but watch time down = clickbait signal)
  3. Adjust weights flexibly without retraining
  4. A/B test different blending strategies
- Alternative (blend in training): Single loss, less flexible, hard to debug

**Key insight:** Separate predictions -> flexible blending -> better tuning

*Context: Module 4.3, Part 8-9*

---

**Q70: How do you debug if ranking performance drops?**

> **Q:** Ranking performance drops 5%. How would you debug whether it's a cross network issue or deep network issue?

**Answer (User provided):** Ablation study - drop cross or deep network part and see how performance changes when only having the remaining parts.

**Analysis:**
- [x] CORRECT debugging methodology
- Ablation specifics:
  1. Model A (full DCNv2): Baseline performance
  2. Model B (cross only): If A>B significantly, deep network matters
  3. Model C (deep only): If A>C significantly, cross network matters
  4. Compare: which ablation hurts more?
- Result: Identifies which component is broken
- Follow-up: Inspect that component's weights/gradients

**Key insight:** Isolation testing reveals bottleneck

*Context: Module 4.3, Part 8-10*

---

**Q71: When would you choose DeepFM over DCNv2?**

> **Q:** When would you choose DeepFM instead of DCNv2?

**Answer (User provided):** When the task is relatively simple and doesn't need that high-order interaction; pairwise interaction is enough.

**Analysis:**
- [x] CORRECT understanding
- DeepFM:
  - Uses Factorization Machine (pairwise interactions only)
  - Simpler implementation
  - Sufficient for straightforward ranking
  - Lower latency (less computation)
- DCNv2:
  - Cross network captures multi-hop interactions (6 layers deep)
  - Better for complex multi-task ranking
  - Higher accuracy, slightly higher latency
- Decision: Complexity vs accuracy tradeoff

**Key insight:** Simpler task -> DeepFM; complex multi-task -> DCNv2

*Context: Module 4.3, Part 9-10*

---

**Q72: How do you composite score at serving time?**

> **Q:** At inference time, you have three predictions (CTR, watch>30s, engagement). How do you score and rank?

**Answer (User provided):** Assign different weights to each task and calculate a composite score; in serving, see which combination gets the best business metrics.

**Analysis:**
- [x] GOOD understanding
- Exact formula: Score = 0.5xP(click) + 0.3xP(watch>30s) + 0.2xmax(P(engagement))
- Weights [0.5, 0.3, 0.2] reflect business priorities
- Benefits:
  1. Can A/B test different weights without retraining
  2. Can change weights based on user segment (e.g., new users prefer discovery over engagement)
  3. Easy to monitor per-signal contribution to final ranking
- Why not blend in training? Inflexible, hard to optimize

**Key insight:** Serving-time blending = operational flexibility

*Context: Module 4.3, Part 9*

> **SUPERSEDED, 2026-09-16.** The exact formula above takes the largest engagement softmax entry. That entry is
> usually P(none), so the score would reward items predicted to get no engagement. The correct term
> is 1 - P(none), as core 4.5 and 4.7 state (4.7 corrected 2026-09-16).

---

**Checkpoint Summary:**
- [x] 7/8 correct (Q3 was taught directly)
- User demonstrates:
  - [x] Strong conceptual understanding (Q1)
  - [x] Full architecture knowledge (Q2)
  - [x] Design decision reasoning (Q4-Q8)
  - [x] Production-level thinking (Q5, Q8, Q9)
- Ready for Module 4.4 (Cross Network Deep-Dive)

**Interview Readiness:** [ok] HIGH - Can explain DCNv2 architecture, tradeoffs, and design decisions clearly

### 73. Module 4.4: Why Layer 0 Captures Two-Way, Layer 1 Captures Three-Way Interactions

> **Q:** How does layering enable higher-order interactions? Why is Layer 0 two-way and Layer 1 three-way?

**Answer:**

The key is that each layer operates on DIFFERENT input data:

**Layer 0 (Two-Way):**

Input: x_0 = [0.6, 0.9, 0.4] (ONLY original features)

Operation:
```
W_0^T x_0 = [weight_1, weight_2, weight_3] - [feature_1, feature_2, feature_3]
          = weight_1xfeature_1 + weight_2xfeature_2 + weight_3xfeature_3
```

This is TWO-way because:
- Each term is: (weight) x (one feature)
- Weights learn which TWO features pair together
- weight_high on feature_2 means "feature_2 is important in this interaction"

Result: x_1 = x_0 (elementwise) (W_0^T x_0) + x_0
- x_1[0] = (feature_0 x Layer0_pattern_0) + feature_0
- x_1[1] = (feature_1 x Layer0_pattern_1) + feature_1  <- Encodes Layer 0 learning
- x_1[2] = (feature_2 x Layer0_pattern_2) + feature_2

**Layer 1 (Three-Way):**

Input: x_1 = [0.738, 1.503, 0.544] (NOT original features!)

x_1 contains ENCODED Layer 0 patterns, NOT raw features.

Operation:
```
W_1^T x_1 = [weight_1, weight_2, weight_3] - [x_1[0], x_1[1], x_1[2]]
          = weight_1x(feature_1xLayer0_pattern_1) 
            + weight_2x(feature_2xLayer0_pattern_2) 
            + weight_3x(feature_3xLayer0_pattern_3)
```

This is THREE-way because:
- Each term now is: (weight) x (feature x Layer0_pattern)
- = Three things multiplied together
- Weights learn which Layer-0-PATTERNS co-occur
- If all three Layer 0 patterns activate together -> W_1 learns this

> **SUPERSEDED, 2026-09-16 - the conclusion of this entry holds, the mechanism is wrong.**
>
> Interaction order counts input features multiplied together. Weights do not count. This entry
> counts the weight as one of the "three things", and it treats W_0 x_0 as two-way. W_0 x_0 is a
> weighted sum, so it has order 1. The element-wise multiply by x_0 is what raises the order, by one
> per layer: x_1 has order up to 2, x_2 up to 3, and after 6 layers x_6 has order up to 7. The
> conclusion (7-way after 6 layers) matched only because the two counting errors cancel.
>
> Also: a weighted sum such as 0.35 x_1[0] + 0.6 x_1[1] + 0.2 x_1[2] does not ask whether three
> patterns "all activate together". A sum is additive. The conjunction comes from the element-wise
> multiply. Authoritative: core 4.5, How Layers Build Higher-Order Interactions.

Example interpretation:
```
x_1[1] = 1.503  (sports interaction pattern from Layer 0)

W_1[1] has weight 0.6 on this

W_1^T x_1 includes: 0.6 x 1.503 = "sports pattern is strong"

When combined with other patterns:
  0.35x(x_1[0]) + 0.6x(x_1[1]) + 0.2x(x_1[2])
  = "Do these THREE Layer-0-patterns all activate together?"
  = THREE-way interaction!
```

**Key Insight: Accumulation Through Layers**

| Layer | Input Contains | Operation | Captures |
|-------|---|---|---|
| **0** | x_0: original features | W_0^T x_0 | Two-way (feature x feature) |
| **1** | x_1: original + Layer0 patterns | W_1^T x_1 | Three-way (feature x feature x feature) |
| **2** | x_2: original + Layer0 + Layer1 patterns | W_2^T x_2 | Four-way |
| **L** | x_L: accumulated L layers of patterns | W_L^T x_L | (L+1)-way |

**Why Element-Wise Multiply Enables This:**

```
x_{l+1} = x_0 (elementwise) (W_l^T x_l) + x_l
          `- This element-wise multiply ENCODES the pattern
             so next layer can see it
```

Each layer's element-wise multiply creates a "memory" of what that layer learned. The next layer sees this memory and learns how these patterns interact. By stacking, you naturally build higher-order interactions without exponential parameters.

**Production Insight:**

- 6 layers can capture up to 7-way interactions
- Parameter count: 115k (with low-rank rank-32)
- Naive 7-way terms: millions of parameters
- Efficiency: Stacking is key to avoiding combinatorial explosion

**Status:** [x] Deep understanding of layer-by-layer interaction building

*Context: Module 4.4 - Cross Network Deep-Dive, explaining why DCNv2 can model high-order interactions efficiently*

---

### Checkpoint Summary: Modules 4.2-4.4

**Results:** 5/8 strong, 2/8 gaps identified

**Strong answers:** Q3 (blending at serving), Q4 (low-rank factorization), Q5 (architecture flow), Q6 (multi-task learning), Q7 (ablation debugging)

**Gaps identified:**
- **Q2 (Layer accumulation):** Can describe Layer 0 vs Layer 1, but not yet articulate the "three things multiplied" mechanism clearly
- **Q8 (Element-wise multiply):** Understands the benefit (linear vs exponential parameters), but mechanism not fully internalized

**Decision:** Marked as learning gaps in weakness/004-Ranking-Stage.md. Moving forward to Module 4.5 (Deep Network Details); will circle back to deepen mechanism understanding.

**Interview Readiness:**  MEDIUM - Strong on practical understanding (architecture, A/B testing, ablation debugging), gaps on deep mathematical mechanism

*Context: Checkpoint verification after Modules 4.2 (Formula Reference), 4.3 (Architecture Overview), 4.4 (Cross Network Deep-Dive)*

> **SUPERSEDED, 2026-09-16.** The mechanism this summary names as the gap to articulate is itself
> wrong. See the note under Q73 and core 4.5.

---

### 74. Module 4.5: Why BatchNorm Stabilizes Training

> **Q:** Why does batch normalization stabilize training and enable higher learning rates?

**Answer (User's understanding):**

Batch normalization normalizes layer outputs to mean=0, std=1 (across the batch). This keeps activation magnitudes in a reasonable range, so gradients stay consistent throughout the network. Without it, layer outputs can explode or vanish, causing gradient instability.

With stable gradients, we can use higher learning rates without the loss exploding, which makes training converge faster.

**Key mechanism:**
```
Without BN: Layer 1 -> [-50, 100, 200] (wild range)
            -> Layer 2 gets extreme inputs
            -> Gradient magnitude varies wildly
            
With BN:    Layer 1 -> [-50, 100, 200]
            -> BN normalizes -> [-0.8, 1.2, 1.9]
            -> Layer 2 gets stable range
            -> Gradient magnitude consistent
            -> Higher LR safe
```

**Side benefit:** Acts as regularization (forces smaller weights).

> **SUPERSEDED in part (2026-12-08):** BatchNorm's regularizing effect comes from the noise in each batch's mean and variance (core 4.6), not from smaller weights.

*Context: Module 4.5 Part 5 - Gradient flow and stabilization*

> **SUPERSEDED, 2026-09-16.** The normalized values above do not compute. BatchNorm normalizes one
> unit across the batch, so [-50, 100, 200] as three examples has mean 83.3 and standard deviation
> 102.7, and normalizes to [-1.30, 0.16, 1.14]. The values in the entry add up to 2.3, and
> normalized values must have mean 0. Corrected in core 4.6.

> **SUPERSEDED in part (2026-12-08):** in this ranker BatchNorm follows ReLU (core 4.5, 4.6), so a unit's outputs are never negative, and [-50, 100, 200] cannot occur. Core 4.6 now uses [0, 100, 200]: mean 100, standard deviation 81.6, normalized to [-1.22, 0, 1.22].

---

### 75. Module 4.5: LayerNorm vs BatchNorm in Ranking

> **Q:** Can I use LayerNorm instead of BatchNorm in ranking models? Is BatchNorm outdated?

**Answer:**

LayerNorm normalizes per sample (across features), while BatchNorm normalizes across the batch.

For ranking:
- BatchNorm is standard because ranking uses large batches (100-1000 samples), so batch statistics are reliable
- LayerNorm is newer (used in Transformers like GPT/BERT) but no significant benefit for ranking MLPs
- BatchNorm is not outdated for traditional MLPs; it's proven and faster

**Recommendation:** Stick with BatchNorm for ranking. LayerNorm is overkill here.

*Context: Module 4.5 Part 6 - Production hyperparameter tuning*

---

### 76. Module 4.5: GELU vs ReLU - Which to Use?

> **Q:** Can I use GELU instead of ReLU? Is GELU more popular nowadays?

**Answer:**

GELU is smoother than ReLU (smooth S-curve vs sharp cutoff at 0).

Popularity by domain:
- Transformers (GPT, BERT): GELU
- CNNs (ResNet, EfficientNet): ReLU
- Ranking models: ReLU (standard)

> **SUPERSEDED in part (2026-12-08):** EfficientNet uses Swish (also called SiLU), not ReLU. ResNet uses ReLU.

For ranking, stick with ReLU because:
1. ReLU is ~2x faster (simple max operation)
2. ReLU + BatchNorm already stabilizes training (no need for GELU smoothness)
3. GELU adds computational cost with minimal benefit
4. Proven to work well

**When to use GELU:** Only if building Transformer-based rankers or observing gradient instability.

*Context: Module 4.5 Part 3 - Activation functions*

---

### 77. Module 4.5: Strategic Sparsity vs Dead Neurons

> **Q:** Why care about dead neurons if ReLU intentionally zeros out activations?

**Answer:**

**Strategic Sparsity (Good):**
- ReLU outputs 0 when x < 0 (forward pass)
- BUT gradient still flows back through other paths
- Neuron can reactivate in next iteration
- Healthy: some neurons are inactive now, but can come back

**Dead Neurons (Pathology - Bad):**
- Neuron ALWAYS outputs 0 (because weights cause x < 0 consistently)
- AND gradient is 0 (no one uses this neuron downstream)
- Weights never change: w_new = w_old - lr x 0 = w_old
- Permanently broken: neuron will never activate again

**The Key Difference:**
- Strategic sparsity: Forward output = 0, but gradient != 0 (neuron can recover)
- Dead neuron: Forward output = 0 AND gradient = 0 (neuron is permanently stuck)

**How to fix dead neurons:**
- Increase learning rate: larger updates might push weights into positive region
- Add L2 regularization: penalizes large weights, forcing them smaller, making activation more likely

> **SUPERSEDED in part (2026-12-08):** three lines in this entry are wrong (core 4.6). (1) An example whose output is 0 sends gradient 0 to the unit; a sparse unit learns only from its other examples, so "gradient != 0" holds for the batch, not for that example. (2) A dead unit's gradient is 0 because its input is negative on every example, not because nothing downstream uses it. (3) A higher learning rate cannot revive it, because w - lr x 0 = w for any rate; a high rate is what usually kills units.

**Core insight:** We want strategic sparsity (healthy), not dead neurons (pathological).

**Status:** Marked as in-progress gap; needs deeper intuition on gradient flow paths.

*Context: Module 4.5 Part 4-7 - Hidden layers, gradient flow, debugging*

---

### Checkpoint Questions: Module 4.5 (8 Questions)

**User's checkpoint answers:**

**Q1: Why Deep Network (Design Decision)**
- **Answer:** Cross network learns explicit interactions but cannot handle complex implicit features no matter how many layers stacked. DNN adds model capacity to learn complex hidden non-linear patterns. Cross network enables DNN to learn explicit multi-way interactions without being too deep, making convergence faster.
- **Verdict:** [x] Excellent - understands labor division and convergence benefit

**Q2: Architecture Expansion & Contraction**
- **Answer:** Expansion (300->1024) makes model more capable of learning complex representations. Contraction (1024->512->256->128) learns more general patterns. Without expansion, model may underfit and lose ability to learn complex relationships.
- **Verdict:** [x] Strong - correct reasoning on capacity and generalization

**Q3: ReLU vs GELU**
- **Answer:** GELU is unnecessary. While GELU has advantages (smooth everywhere, calculable gradient), it adds large operational cost with minimal benefits. GELU is common in Transformers, but typical neural networks still rely on ReLU.
- **Verdict:** [x] Excellent - cost-benefit analysis, contextual understanding

**Q4: Gradient Flow**
- **Answer:** Started but incomplete. Provided: loss -> gradient -> ReLU -> when network too deep. (See Q4 below for complete answer)
- **Verdict:** NOTE: Incomplete but on right track

**Q5: BatchNorm Purpose**
- **Answer:** Without batch norm, layer outputs can have extreme values (large or small), leading to gradient explosion or vanishing. Batch norm normalizes values, making training stable, gradients stable, enables higher learning rates, accelerates convergence. Also has regularization effect by adding noise per batch. Works best when batch size is large.
- **Verdict:** [x] Very strong - explains mechanism, stability, learning rate benefit, regularization effect, batch size requirement

**Q6: Dead Neurons vs Sparsity**
- **Answer (Original):** "I don't know; give me answer directly"
- **Clarification:** User questioned: "How can gradient of ReLU be non-zero when output is 0? Shouldn't gradient be 0?"
- **Resolution:** Key distinction is BATCH-LEVEL sparsity, not single-example:
  - Within one example: if x < 0, gradient = 0 (user correct)
  - Across batch: neuron active on SOME examples (x > 0) -> gradient flows -> learns
  - Dead neuron: neuron inactive on ALL examples (x < 0 always) -> no gradient ever -> stuck
  - Strategic sparsity: neuron sometimes active, sometimes inactive -> learns from active examples
- **Verdict:** [x] User identified logical gap; clarification solidifies understanding

**Q7: Debugging Scenario**
- **Answer (Original):** "I don't know"
- **Strategy provided:**
  1. Ablation: train cross-network-only (identify if deep network culprit)
  2. Check gradient norms (should be 0.01-0.1)
  3. Check activation stats (ReLU neurons outputting 0; >80% = dead neuron)
  4. Compare training curves (loss plateau = learning rate or regularization issue)
  5. Most likely: L2 regularization too high or initialization unlucky

> SUPERSEDED 2026-12-11: 0.01-0.1 was this model's observed range, not a rule; compare per-layer gradient norms with the model's own last good run; see core 4.6.

> **SUPERSEDED in part (2026-12-08):** "> 80% = dead neuron" mixes two measures. About 50% zeros per batch is normal for ReLU. A unit is dead only when it is 0 on every example, and the dead-unit rate should stay under about 5% (core 4.6).
- **Verdict:** Production-level thinking; key debugging approach to learn

**Q8: Regularization Choice**
- **Answer (Original):** "Not sure"
- **Recommendation:** Add L2 regularization (0.01-0.05) first because:
  1. Directly targets overfitting (penalizes large weights)
  2. Quick to try (one hyperparameter, one loss function edit)
  3. No model retraining needed

> **SUPERSEDED in part (2026-12-08):** L2 is a term in the training loss, so adding it needs a retrain. It needs no architecture change.
- **If L2 insufficient:** then add dropout (0.2), last resort: reduce layer dims
- **Verdict:** Production judgment call; L2 before dropout is standard practice

**Checkpoint Summary:**
- [x] 5/8 strong (Q1-3, Q5, Q6 with clarification)
- NOTE: 1/8 incomplete (Q4 gradient flow)
- [ ] 2/8 teacher-provided (Q7, Q8)
- **Key insight:** User has solid conceptual understanding but needs practice on low-level details (gradient flow paths) and production debugging strategies

**Interview Readiness:**  MEDIUM-HIGH - Strong on architecture, regularization, activation functions; needs practice articulating gradient flow and debugging strategies

*Context: Module 4.5 checkpoint verification and important clarification on batch-level sparsity*

---

### Checkpoint Questions: Module 4.6 (8 Questions)

**User's checkpoint answers:**

**Q1: Data Pipeline - Feature Normalization**
- **Answer:** Normalize continuous features to same mean/std so features with large magnitude don't dominate training and smaller features don't get underrepresented.
- **Verdict:** [x] Correct - understands feature dominance problem and gradient magnitude equalization

**Q2: Forward Pass Architecture Flow**
- **Answer:** 300 input -> cross network (6 layers, stays 300-dim) -> deep network (300->1024->512->256->128) -> concatenate (428-dim) -> task heads (1-dim outputs). Concatenate preserves info from both paths without information loss/compression.
- **Verdict:** [x] Very strong - correct shapes and concatenation reasoning (vs addition/averaging)

**Q3: Loss Computation & Multi-Task**
- **Answer:** BCE with logit loss for CTR, RMSE for watch time, CE for engagement. (Explanation trailed off)
- **Verdict:** NOTE: Correct loss choices but incomplete explanation - didn't explain why not CE for watch time (unbounded regression issue)

**Q4: Gradient Flow & Backprop**
- **Answer:** Loss -> output gradients -> ReLU gradient (0 if output==0, else 1) -> Layer 4 params (weight x gradient) -> repeat layers 1-3. Vanishing/explosion can occur at: (1) ReLU, (2) deep network multiplication. Mitigate with batch norm or residual connections.
- **Verdict:** [x] Excellent - correct backward pass walkthrough, identifies both vanishing points, knows solutions

**Q5: Optimizer Choice**
- **Answer:** Adam better than SGD+momentum because: (1) momentum alone isn't enough, (2) Adam considers per-parameter adaptive learning rate, (3) different params have different gradient scales needing different update steps -> more stable + faster. AdamW improves Adam by untangling weight decay from adaptive learning rate.
- **Verdict:** [x] Outstanding - deep understanding of per-parameter adaptation, AdamW benefit

**Q6: Learning Rate Scheduling**
- **Answer:** Constant LR bad (too high early causes instability with random init, too low late causes slow convergence). (Did not propose specific strategy)
- **Verdict:** NOTE: Incomplete - identified problem but no specific solution (warm-up, decay schedule, etc.)

**Q7: Serving Latency Constraint**
- **Answer:** 40ms left for scoring/ranking. Would check what causes latency spike.
- **Verdict:** NOTE: Incomplete - correct math (100-50-10=40), but vague on debugging methodology (which component? profiling?)

**Q8: Debugging Production Drop**
- **Answer:** (1) Ablation study (drop cross or deep), (2) adjust regularization lambda, (3) adjust dropout, (4) adjust architecture
- **Verdict:** NOTE: Incomplete - good ablation approach, but missed key insight: validation fine during training but prod failed -> suggests data distribution mismatch or serving issue, not training bug

**Checkpoint Summary:**
- [x] 4/8 strong (Q1, Q2, Q4, Q5)
- NOTE: 4/8 incomplete (Q3, Q6, Q7, Q8)
- User demonstrates: strong conceptual understanding (architecture, gradients, optimizers), needs production debugging practice

**Interview Readiness:**  HIGH - Excellent on theory (forward/backward pass, optimizer details), needs practice on production specifics (latency profiling, data drift debugging)

*Context: Module 4.6 checkpoint verification - end-to-end training loop*

---

### 78. Module 4.6: BCE/CE with Logits vs Manual Sigmoid/Softmax

> **Q:** Should you apply sigmoid/softmax to logits before computing BCE/CE loss? Why use BCEWithLogitsLoss instead?

**Answer:**

**Bad approach (numerically unstable):**
```
logits = model(x)
probs = sigmoid(logits) or softmax(logits)
loss = BCE(probs, labels) or CE(probs, labels)

Problem: sigmoid/softmax can produce 0 or 1 (extreme values)
         log(0) = -inf (explodes, NaN)
```

**Good approach (numerically stable):**
```
logits = model(x)
loss = BCEWithLogitsLoss(logits, labels)  OR  CrossEntropyLoss(logits, labels)

Internal: Uses log-sum-exp trick
  BCEWithLogitsLoss: directly computes loss = log(1 + exp(-y*logits))
  CrossEntropyLoss: directly computes loss = -log(exp(logits_correct)/sum(exp(logits)))
  
  Avoids sigmoid/softmax computation -> no numerical overflow
```

> **SUPERSEDED in part (2026-12-08):** log(1 + exp(-y*logits)) is the logistic loss for labels in {-1, +1}. BCEWithLogitsLoss takes labels in {0, 1} and computes max(z, 0) - z*y + log(1 + exp(-|z|)) (core 4.7). The CrossEntropyLoss line is the definition; the stable computation is logsumexp(logits) - logit_correct. The "(3) faster" in the summary below has no source.

**For ranking model:**
```
# CTR head (binary)
ctr_logits = Dense_ctr(shared_repr)  # raw output, unbounded
ctr_loss = BCEWithLogitsLoss(ctr_logits, ctr_labels)

# Watch time head (regression)
watch_pred = Dense_watch(shared_repr)
watch_loss = MSELoss(watch_pred, watch_labels)

# Engagement head (multi-class)
eng_logits = Dense_eng(shared_repr)  # raw output
eng_loss = CrossEntropyLoss(eng_logits, eng_labels)

# Combined
total_loss = 0.5 x ctr_loss + 0.3 x watch_loss + 0.2 x eng_loss
```

**Key insight:** Task head outputs logits (raw, unbounded). Wrap logits directly in loss function (not sigmoid/softmax). Loss function handles sigmoid/softmax internally + numerically stable way.

**Interview answer:** "Use BCEWithLogitsLoss/CrossEntropyLoss, not manual sigmoid + BCE. Why: (1) numerical stability via log-sum-exp tricks, (2) simpler code, (3) faster. Sigmoid/softmax on logits can produce extreme values -> log(0) = -inf."

**Status:** [x] Important numerical stability detail for production code

*Context: Module 4.6 Part 3 - Loss computation best practices*

> **SUPERSEDED in part, 2026-09-16.** The point of this entry, logits into a fused loss, holds.
> The example around it is revised in core 4.7: the watch head is the binary watch>30s label with
> BCEWithLogitsLoss, not MSE on seconds, and the loss weights are 2.0 / 3.3 / 50.0 (core 1.4), not
> the 0.5 / 0.3 / 0.2 serving blend weights.

---

### 79. Module 4.7: Understanding Statistical Power (1 - beta = 80%)

> **Q:** What does "80% power" mean? Why not 90% or 95%?

**Answer:**

Power = 1 - beta = Probability of detecting a real effect when it actually exists

**80% power means:**
```
If there's a true 3% improvement in watch time
And we run experiment with proper sample size
We have 80% chance of detecting it (p < 0.05) [x]
We have 20% chance of missing it by random bad luck [ ]
```

**Why 80% (not 90% or 95%)?**

Cost-benefit tradeoff:
- 70% power: ~40k users per variant (cheap, risky)
- 80% power: ~50k users per variant (standard) [x]
- 90% power: ~60k users per variant (expensive)
- 95% power: ~70k users per variant (very expensive)

**Practical impact:**

At 10M DAU with 80% power:
```
1 week experiment (25% traffic split):
  Sample size per variant: 17.5M users
  Can detect watch time improvements >= 2.5%
  
If you want to detect 1% improvement:
  Need 4 weeks (4x sample size)
  
If you want to detect 0.5% improvement:
  Need 16 weeks (impractical)
```

> **SUPERSEDED, 2026-09-03.** The entry above is preserved as asked and answered. Two of its
> claims do not survive recomputation, and the corrected versions are in core 4.8 and core 6.2.
>
> **The power table numbers are too small.** With watch time at mean 195s and sigma 500s, an MDE
> of 2.5% (4.875s) at alpha 0.05 needs `n = 2 x (1.96 + z_beta)^2 x 500^2 / 4.875^2` per variant:
> ```
> 70% power  ~130k    80% power  ~165k    90% power  ~221k    95% power  ~273k
> ```
> The figures above (40k / 50k / 60k / 70k) imply sigma near 282s and are also spaced too evenly -
> cost grows as (z_alpha/2 + z_beta)^2, so 95% power costs about 2.1x what 70% does, not 1.75x.
>
> **The duration claims invert the actual constraint.** At 17.5M users per variant the MDE is
> 0.24%, not 2.5%. Detecting 1% needs ~1.03M per variant, which is a few hours of traffic at 10M
> DAU, not 4 weeks. Detecting 0.5% needs ~4.1M, under a day, not 16 weeks.
>
> **The correction that matters:** at consumer scale, sample size is never the binding constraint,
> so it does not set the duration. Novelty decay (about 5 days), day-of-week seasonality (run whole
> weeks) and delayed metrics (D7 retention needs 7 days) do. The power table remains correct as a
> statement of what a smaller product would need.

**Why industry standard?**

80% power balances two risks:
- Type I error (false positive, ship nothing when something works): alpha = 0.05
- Type II error (false negative, miss good improvements): beta = 0.20

With 80% power:
- 5% chance of shipping bad change (Type I)
- 20% chance of missing good change (Type II)
- Acceptable risk ratio for most business contexts

**Status:** [x] Core concept for experiment sizing

*Context: Module 4.7 - A/B Testing & Production Experimentation*

---

### Checkpoint Questions: Module 4.7 (8 Questions)

**User's checkpoint answers:**

**Q1: Experiment Design**
- **Answer:** Hypothesis: DCNv2 ranking improves watch time 3-5%. Variants: DCNv2 with 6/8/10 MLP layers. Sample size: based on MDE, power, significance. Duration: 2 weeks (1 week too short due to novelty, 3 weeks too long for cost).
- **Verdict:** [x] Correct - good reasoning on duration (2-week sweet spot), proper structure

**Q2: Metric Selection**
- **Answer:** Watch time reflects quality (vs CTR). DAU guards against user exodus/harm. Other guardrails: retention, churn, revenue, latency, throughput.
- **Verdict:** [x] Strong - understands watch time captures satisfaction, identified key guardrails, good production thinking (latency/throughput)

**Q3: Statistical Power Tradeoff**
- **Answer:** Disagree with 95% power. Higher power means lower detection threshold -> more Type I errors (false positives). Need to balance Type I and Type II errors, find sweet spot.
- **Verdict:** [x] Excellent - sophisticated understanding of power-significance tradeoff, knows 95% power increases false positive risk

**Q4: Multiple Comparisons**
- **Answer:** No, shouldn't ship based on one metric out of 15. Group metrics into primary/secondary/guardrails. Ship only if primary improves significantly AND no significant secondary/guardrail drops.
- **Verdict:** [x] Perfect - understands multiple comparisons problem, correct metric hierarchy, proper shipping decision rule

**Q5: Segment Analysis**
- **Answer:** Don't ship if important segments drop. Need to analyze reasons and make adjustments before final shipping.
- **Verdict:** [x] Strong - correct instinct that segment harm requires investigation, not immediate shipping

**Q6: Tradeoff Interpretation**
- **Answer:** No, don't ship because CTR is primary metric, want both to increase with no secondary drops.
- **Verdict:** NOTE: Incomplete - correct decision but imprecise reasoning. Watch time +3% with CTR -2.4% is often acceptable (quality over clickbait). Should evaluate tradeoff: if watch >> CTR importance, ship despite CTR drop.

**Q7: Avoiding Peeking**
- **Answer:** Not immediately. 7 days insufficient considering novelty effect; need 1-2 more weeks. Even if long enough, use staged rollout, not big bang.
- **Verdict:** [x] Correct - understands novelty effects, avoids peeking trap, knows staged rollout best practice

**Q8: Failed Detection**
- **Answer:** Do segment analysis to see metrics performance in each segment; make complement.
- **Verdict:** NOTE: Incomplete - right approach (segment analysis) but didn't complete reasoning. Should also consider: data quality issues, recalculate power, accept and iterate.

**Checkpoint Summary:**
- [x] 6/8 strong (Q1-5, Q7)
- NOTE: 2/8 incomplete (Q6 reasoning, Q8 alternatives)
- User demonstrates: excellent statistical thinking (power tradeoffs), strong metric strategy (hierarchy), good production awareness (novelty, rollout), some gaps in tradeoff reasoning and alternative analysis

**Interview Readiness:** [ok] HIGH - Strong statistical foundation, metric strategy, production practices; needs practice on segment analysis and tradeoff reasoning

*Context: Module 4.7 checkpoint verification - A/B testing design, statistical rigor, decision-making*

---

### 80. Module 4.8: pos_weight - Loss Value vs Gradient Contribution

> **Q:** If pos_weight=10 amplifies positive loss from 52.97 to 529.69, how is that "more evenly"? Positives dominate even MORE!

**Answer:**

Key insight: **Loss value != Gradient contribution**

**Unweighted batch (10% positive, 90% negative):**
```
Positive loss: 52.97  (23 examples)
Negative loss: 24.15  (233 examples)
Pos contribution to total: 52.97 / 77.12 = 68.7%

But gradient per example:
  Positive: high (~2.3 loss -> ~10 gradient magnitude)
  Negative: low (~0.1 loss -> ~1 gradient magnitude)

Total gradient:
  From 23 positives: 23 x 10 = 230 units
  From 233 negatives: 233 x 1 = 233 units
  -> Positives contribute ~50% of gradient despite being 10% of data!
  -> OVERFITTING to rare positives
```

> **SUPERSEDED in part (2026-12-08):** 23 of 256 is 9.0%, not 10%. The losses 2.30 and 0.104 mean p = 0.10 for every row, so the pushes |p - y| are 0.90 and 0.0985, not 10 and 1. Positives supply 47% of the gradient unweighted and 90% at pos_weight 10. "OVERFITTING to rare positives" is wrong: unweighted, the two groups pull about equally (core 4.7).

**Weighted (pos_weight=10):**
```
Positive loss: 529.69  (amplified 10x)
Negative loss: 24.15   (unchanged)
Pos contribution to total: 529.69 / 553.84 = 95.6%

Gradient:
  From 23 positives x 10 weight: 23 x 10 x 10 = 2300 units
  From 233 negatives: 233 x 1 = 233 units
  -> Positives now dominate gradients ~90%
  -> Model INTENTIONALLY prioritizes positives
```

**Why this is correct:**
- Without pos_weight: Model learns equally from 10% and 90% (mismatch)
- With pos_weight: Model intensely focuses on rare positives
- Tradeoff: Worse negative prediction, better positive learning signals
- Result: Better discrimination BETWEEN negatives (learns what makes positives good)

**Clarification:**
- Positives are UNDERREPRESENTED in data (10%)
- But OVERREPRESENTED in gradient (50% without weighting)
- pos_weight amplifies them further to rebalance priorities

*Context: Module 4.8 Part 2 - Understanding weighted loss mechanics*

---

### 81. Module 4.8: PR-AUC vs ROC-AUC for Imbalanced Data

> **Q:** You say AUC is misleading for imbalanced data. But I thought PR-AUC is OK. Should you mean ROC-AUC specifically?

**Answer:**

[x] **Correct!** The module should specify ROC-AUC, not just "AUC".

**ROC-AUC for imbalanced data (PROBLEMATIC):**
```
ROC-AUC = TPR vs FPR tradeoff
FPR = FP / (FP + TN)

With 2% positive, 98% negative:
  TN is HUGE (98% of data)
  If you predict everything negative:
    TP=0, FP=0, TN=98%, FN=2%
    FPR = 0 / (0 + 98%) = 0  <- Looks good!
    ROC-AUC ~= 0.5 (misleading, model is useless)
```

**PR-AUC for imbalanced data (BETTER):**
```
PR-AUC = Precision vs Recall tradeoff
Precision = TP / (TP + FP)
Recall = TP / (TP + FN)

Same scenario (predict all negative):
  Precision = undefined (no positives predicted)
  Recall = 0 / 2% = 0  <- Correctly shows badness!
  PR-AUC = very low (~0.02) <- Correctly reflects poor model
```

**Why PR-AUC is better:**
- Focuses on minority class (numerator TP in both precision & recall)
- FPR denominator has TN (unaffected by imbalance)
- Pr denominators have TP (sensitive to imbalance)

**Recommendation:**
- Use ROC-AUC for balanced data
- Use PR-AUC for imbalanced data (engagement, CTR, rare events)
- Module 4.8 should specify this distinction

*Context: Module 4.8 Part 6 - Metric interpretation checklist, class imbalance considerations*

---

### 82. Module 4.8: Processing Sequence Features (User's Last 10 Videos)

> **Q:** How do you process and use sequence features like "User's last 10 videos (context)"?

**Answer:**

Sequence feature = list of items (videos) user interacted with recently. Three approaches:

**Option 1: Flatten (Simplest)**
```
Last 10 videos: [vid_1, vid_2, ..., vid_10]
Get embeddings: [emb_1, emb_2, ..., emb_10] (each 128-dim)
Flatten: concat all -> 1280-dim vector

Pros: Simple, fast
Cons: Loses temporal order (doesn't know vid_1 is most recent)
```

**Option 2: Aggregate (Most Common in Production Ranking)**
```
Last 10 videos: [vid_1, vid_2, ..., vid_10]
Get embeddings: [emb_1, emb_2, ..., emb_10]

Mean pool: (emb_1 + emb_2 + ... + emb_10) / 10 -> 128-dim
OR Max pool: max(emb_1, emb_2, ..., emb_10) -> 128-dim

Pros: Fixed size, captures pattern, fast
Cons: Loses temporal order
```

**Option 3: Attention (Best, Most Complex)**
```
Learn which videos matter:
  weights = attention_network(emb_1, ..., emb_10)
  context = sum(weight_i x emb_i)  -> 128-dim

Example: Sports fan -> high weights on sports videos

Pros: Learns what matters (personalized)
Cons: Requires attention layer (slower, more complex)
```

**Production choice:** Mean pool (Option 2)
- Balance of simplicity and effectiveness
- ~10x simpler than attention
- Performance within 1-2% of attention in practice

> **SUPERSEDED in part (2026-12-07):** Option 1's con is wrong. Concatenation keeps each video in its own slot, so the model can tell vid_1 from vid_10 by position, and the order is kept. Flattening's cost is size: 128 numbers per video, 1,280 for 10, so a fixed size needs a fixed window with padding. Also, the 1-2% and "~10x simpler" compare mean pool with attention pooling (Option 3), not with a Transformer, and the 1-2% names no metric. Core 8.1 now states both.

*Context: Module 4.8 Part 5 - Feature hydration for real-time features*

---

### 83. Module 4.8: PR-AUC vs nDCG@k for Ranking

> **Q:** If PR-AUC can measure ranking quality, why still need nDCG@k? Don't they measure the same thing?

**Answer:**

No - they measure fundamentally different things:

**PR-AUC: Classification Quality**
```
Question: "Can the model distinguish positives from negatives?"
Measures: Score separation across all decision thresholds
Example:
  Model scores: [0.95, 0.85, 0.75, 0.15, 0.05]
  Labels:       [1,   0,   1,   0,   0]
  
  Positives: [0.95, 0.75] (high scores) [x]
  Negatives: [0.85, 0.15, 0.05] (mix of scores) ~
  PR-AUC: Good (0.80)
```

**nDCG@k: Ranking Quality**
```
Question: "Are the BEST items ranked at the TOP?"
Measures: In top-K results, how many are positive? With position weighting.
Example (same scores):
  Ranking: [0.95 (pos), 0.85 (neg), 0.75 (pos), 0.15 (neg), 0.05 (neg)]
  Top-3: [pos, neg, pos]
  
  Problem: Negative ranked 2nd (wastes prime real estate!)
  nDCG@3: Lower than max (penalty for position)
```

**Key Differences:**
| Aspect | PR-AUC | nDCG@k |
|--------|--------|--------|
| Measures | Score separation | Ranking order |
| Position-weighted | No | Yes (top items matter more) |
| User-facing | No (internal) | Yes (what users see) |
| Question | "Can I classify?" | "Will users see good items first?" |

**Why both?**
```
Model A: PR-AUC 0.92, nDCG@3 0.33
  - Good classification, poor ranking (positives low)
  
Model B: PR-AUC 0.92, nDCG@3 0.90
  - Same classification, excellent ranking (positives high)
  
Same PR-AUC, very different user experience!
```

**Use both:**
- PR-AUC: Verify model fundamentally discriminates
- nDCG@k: Verify top-K ranking serves users well

*Context: Module 4.8 Part 6 - Metric interpretation, understanding classification vs ranking metrics*

> **SUPERSEDED 2026-09-02 - the conclusion holds, the mechanism above is wrong.**
> PR-AUC and nDCG@K do measure different things. But the reason given here is not the
> reason, and two specifics are incorrect.
>
> **1. "Position-weighted: PR-AUC = No" is wrong.** Average precision IS rank-sensitive.
> It averages precision *at the positives*, so moving a positive earlier raises it. What
> PR-AUC lacks is an *explicit discount* like nDCG's `1/log2(rank+1)` - not sensitivity
> to position.
>
> **2. The Model A / Model B example is not achievable.** It claims PR-AUC 0.92 held
> constant while nDCG@3 swings from 0.33 to 0.90. Enumerating all ten arrangements of
> 2 positives in 5 items:
>
> ```
> AP=1.0000 nDCG@3=1.0000    AP=0.5833 nDCG@3=0.6934
> AP=0.8333 nDCG@3=0.9197    AP=0.5000 nDCG@3=0.3869
> AP=0.7500 nDCG@3=0.6131    AP=0.4500 nDCG@3=0.3869
> AP=0.7000 nDCG@3=0.6131    AP=0.4167 nDCG@3=0.3066
>                            AP=0.3667 nDCG@3=0.3066
>                            AP=0.3250 nDCG@3=0.0000
> ```
>
> AP = 0.92 never occurs, and the two metrics move together in every row. Both are
> rank-based, so reordering changes both. They cannot be decoupled this way.
>
> **3. What actually separates them: truncation at K.**
>
> ```
> model A, positives at ranks 1,3,11    AP = 0.6465    nDCG@10 = 0.7039
> model B, positives at ranks 1,3,50    AP = 0.5756    nDCG@10 = 0.7039   identical
> ```
>
> nDCG@10 cannot see past rank 10. AP reads the whole list. That is the distinction, and
> it is why you compute both.
>
> **4. Minor:** "PR-AUC: Good (0.80)" for those scores - average precision is 0.8333.
> Different PR-AUC conventions exist, so treat this as unconfirmed rather than wrong.
>
> Authoritative: core 6.1. This note exists because `qa/` is append-only and the
> Standing Obligation requires saying plainly when a settled conclusion is revised.

---

### 84. Module 4.8: ROC-AUC vs PR-AUC Interpretations

> **Q:** I understood ROC-AUC as "keeping FNR low when TPR goes up" and PR-AUC as "keeping precision/recall balanced". Am I right?

**Answer:**

Close, but let me refine:

**ROC-AUC (More Precise):**
```
Your version: "Keep FNR low when TPR goes up"
Better: "Across all thresholds, how well does the model separate positives from negatives?"

Or: "As I increase TPR, how much does FPR increase?"

Interpretation:
  High ROC-AUC: To get 80% TPR, I only need 10% FPR [x]
  Low ROC-AUC: To get 80% TPR, I need 80% FPR (random guessing) [ ]
```

**PR-AUC (More Precise):**
```
Your version: "Keep precision/recall balanced when increasing precision/recall"
Better: "As I increase recall (catch more positives), how much does precision drop?"

Or: "Across all thresholds, what's the precision-recall tradeoff?"

Interpretation:
  High PR-AUC: To catch 80% of positives (recall), I maintain 75% precision [x]
  Low PR-AUC: To catch 80% of positives, precision drops to 30% [ ]
```

**Your intuitions are correct**, just need refinement on exact wording.

**Summary:**
- ROC-AUC: "How well does the model rank positives above negatives?"
- PR-AUC: "How good are my positive predictions specifically?"
- For imbalanced data: PR-AUC is more informative

*Context: Module 4.8 Part 6 - Metric interpretation, understanding ROC and PR curves*

---

*Last updated: 2026-09-01*
