# Q&A: Part 2 - Data Pipeline & Features

**Topics covered:** Feature taxonomy, engineering, labeling, data split

**Purpose:** Append-only record of questions from Part 2 modules.

---

## Q&A Entries (Chronological)

### 38. Module 2.4: Feedback Delay in Online Training

> **Q:** How do you handle feedback delay when doing online training (continuous retraining in production)? Should you wait for complete labels or retrain fast on incomplete labels?

**Answer: Accept incomplete labels (clicks only) and retrain fast.**

**Reasoning:**

For short-video platform, trends change hourly. Waiting 24 hours for complete labels (watch time, engagement) means the model is stale-it doesn't reflect current viral videos or trending topics.

**Strategy: Accept the tradeoff**

```
Offline training:
  - Collect: all interactions from past month
  - Wait: 24 hours for complete labels (clicks + watch + engagement)
  - Train: model learns all three signals together
  - Deploy: Version 1 (high quality, but from old data)

Online training:
  - Collect: 6-hour batches of interactions
  - Wait: 1 hour for click labels only
  - Train: every 6 hours on clicks
  - Deploy: Version 2, 3, 4... (frequent updates, incomplete labels)

Validation:
  - Monitor watch time + engagement metrics separately
  - If metrics drop -> model is drifting (over-optimizing clicks)
  - Weekly full retrain with complete labels to correct drift
```

> **SUPERSEDED (2026-12-07):** click labels are collected after about 5 minutes (the attribution window), not 1 hour (core 2.4, 2.5; review R02 #10).

**Why this works:**

1. **Speed:** Retrain every 6-12 hours catches trends (viral videos, creator momentum)
2. **Sufficiency:** Clicks and early watch time correlate closely (users who click tend to watch)
3. **Safety:** Monitor watch time as separate metric to detect drift
4. **Correctness:** Weekly full retrains with complete labels prevent permanent bias toward clicks

**Interview explanation (clear and smooth):**

> "In production, we face a feedback delay problem. When a user clicks a video, we get that signal immediately. But to know if they actually watched or engaged, we need to wait 5-30 minutes.
>
> For offline training, we can afford to wait 24 hours for complete labels-clicks, watch time, and engagement-so the model learns all three signals together.
>
> For online retraining, we have a choice: retrain frequently on incomplete data (clicks only) or wait for complete labels and retrain slowly. We choose **fast + incomplete**.
>
> Why? On a short-video platform, trends change hourly. A viral video needs to be caught quickly. Retraining every 6 hours on clicks is good enough-clicks and early watch time correlate closely anyway. We monitor watch time separately to catch if the model drifts, and we do a full retrain weekly with complete labels to correct any drift.
>
> So the strategy is: train fast on clicks to stay fresh, validate on watch time to catch problems, and do weekly deep retraining on complete data."

**Status:** [x] Explained; interview answer polished

*Context: Module 2.4 discussion on labeling strategy and online training*

> SUPERSEDED 2026-12-11: the online retrain runs every 6-12 hours on the latest 6-12 hours of logs; "every 6 hours" is one point in that range, used in the example timeline of core 3.3; see core 2.4 (Feedback Delay & Online Training).

---

### 39. Module 2.2-2.3: Feature Engineering at Scale

> **Q:** Why use embedding dimension formula `min(64, max(4, cardinality // 2))`? How do you choose between log scaling and min-max normalization?

**Answer: Dimensionality formula balances expressiveness and overfitting; scaling depends on distribution shape.**

**Embedding dimension formula:**

```
dim = min(64, max(4, cardinality // 2))

Examples:
  creator_id (50M creators): dim = min(64, max(4, 25M)) = 64
  user_id (500M users): dim = min(64, max(4, 250M)) = 64
  video_category (30 categories): dim = min(64, max(4, 15)) = 15
  age_group (4 groups): dim = min(64, max(4, 2)) = 4

Why min(64)?
  - Empirically, 64 dims captures most semantic info
  - Above 64, diminishing returns; risk of overfitting

Why max(4)?
  - Minimum expressive power (at least 4 dimensions)
  - Can encode differences between rare categories

Why cardinality // 2?
  - Heuristic that works across domains
  - Not too sparse (which would lose info)
  - Not too dense (which would overfit)
```

**Scaling strategy (when to use which):**

```
Log scaling: for power-law distributions
  Examples: views (100, 1000, 10M), engagement (1 like, 100 likes)
  Formula: log(x + 1)
  Why: handles outliers; spreads values evenly

Min-max scaling: for bounded features
  Examples: age (0-100), percentiles (0-1), completion rate (0-1)
  Formula: (x - min) / (max - min)
  Why: preserves relationships; fits in [0,1]

Rule of thumb:
  - Unknown distribution? Use log scaling (safer)
  - Known bounds? Use min-max
  - Highly skewed (many small, few huge)? Use log
```

**Status:** [x] Explained; formula and strategy clarified

*Context: Module 2.3 discussion on feature engineering*

---

### 40. Module 2.5: Temporal Split & Data Leakage

> **SUPERSEDED (2026-12-07):** the split dates are now train Aug 1-25, validate Aug 26-28, test Aug 29-31 across Section 2 (not val Aug 26-27, test Aug 28-31), see core 2.6 and 2.5.

> **SUPERSEDED (2026-12-11):** the training period now ends Aug 24, and Aug 25 is left out as a one-day gap, because the engagement label arrives late. Validate Aug 26-28 and test Aug 29-31 are unchanged. See core 2.6 Part 6.1.

> **Q:** Why does temporal split matter for recommendation? What goes wrong with random split?

**Answer: Temporal split prevents information leakage from future to past; random split makes offline AUC meaningless.**

**The problem:**

```
Random split (WRONG):
  - Shuffle all Aug 1-31 data randomly
  - Training: 80% (mix of Aug 1, 15, 30)
  - Test: 20% (mix of Aug 2, 16, 31)

  Model during training sees: "On Aug 30, user watched 100 videos"
  Model during test predicts: "On Aug 2, will user click?" (user has watched only 2)

  Leakage: Model learned patterns from future (Aug 30) but tests on past (Aug 2)
  Result: AUC = 0.92 offline, AUC = 0.65 in production (huge gap!)

Temporal split (CORRECT):
  - Keep time order: Aug 1-25 train, Aug 26-27 val, Aug 28-31 test
  - Model trained on: Aug 1-25 data
  - Model tested on: Aug 28-31 data (actual future)

  No leakage: Model trained on past, tested on future
  Result: AUC in validation ~ AUC in production (trust offline metrics)
```

**Why this matters specifically for recommendation:**

User behavior changes over time. Without temporal split:
- Model thinks "users who watched 100 videos click more" (true for Aug 30)
- But user on Aug 2 only watched 2 videos
- Model predicts high, but reality is unknown (leakage!)

With temporal split:
- Model learns "users watching more tend to click more" from Aug 1-25
- Tests on Aug 28-31 where user has only watched recent videos
- Generalizes correctly

**Status:** [x] Explained; leakage mechanism clear

*Context: Module 2.5 discussion on data split*

---

### 45. Interview Q: Embedding Dimension Formula Intuition

> **Q (Interview):** user_id (500M) and video_category (30). Using `min(64, max(4, cardinality // 2))`, what dimensions? Why these specific numbers?

**User's first answer (PARTIAL):** Correctly calculated 64 and 15. Understood bounds prevent overfitting/info loss.

**What user didn't understand:** Why 64 specifically (not 128 or 32)? Why cardinality // 2 (not // 3 or // 1)?

**Complete answer:**

**Why 64 as upper bound (empirical):**
```
Embedding dimension shows diminishing returns above 64:
  dim=32: good (captures basic patterns)
  dim=64: excellent (captures nuanced patterns)
  dim=128: slightly better (+5% gain)
  dim=256: minimal gain, 4x memory waste

Result: 64 is empirical sweet spot across recommendation systems
Not theoretical, learned from practice
```

**Why cardinality // 2 (heuristic):**
```
Balances information vs overfitting:
  cardinality=100 -> dim=50 (not too sparse, not too dense)
  cardinality=10M -> dim=5M (capped at 64)
  cardinality=10 -> dim=5 (bounded at 4)

Why not // 3 (too sparse, info loss)?
Why not // 1 (too dense, overfitting)?
// 2 is empirical rule that works, not theoretical
```

> **SUPERSEDED (2026-12-07):** cardinality 10 gives dim = max(4, 10 // 2) = 5, so the floor of 4 does not bind. The floor binds only below cardinality 8 (core 2.3).

**Key insight:** Empirical rules beat theory in practice. Engineers learn these through A/B testing, not derivation.

**Status:** [INFO] Gap identified; user understood *what* but not *why*; provided answer

*Context: Interview simulation, Module 2.3 - Feature Engineering*

---

### 48. Interview Q: Temporal Split & Data Leakage Mechanism

> **Q (Interview):** Random shuffle Aug 1-31 data into 80/10/10 train/val/test. Why wrong? Trace concrete example.

**User's first answer (CORRECT):** Chronological events + random split = leakage. Model sees future to predict past.

**Follow-up:** Specific example - user watched 100 videos in August, clicked video_X on Aug 15. What data in train vs test?

**User's answer (EXCELLENT):** Aug 30 data in training, Aug 1 data in test. Model uses future to predict past. Ignores temporal shifts in user preference and content patterns.

**Why strong:**
- Traced specific leakage (Aug 30 -> Aug 1)
- Identified consequence (ignores temporal drift)
- Showed understanding of changing user behavior over time

**Status:** [x] Strong; understands mechanism, not just the rule

*Context: Interview simulation, Module 2.5 - Data Leakage*

---

### 43. Temporal Split & Overfitting (Concept Drift)

> **Q (Prior interview):** Can temporal split lead to overfitting? How to solve?

**Answer: Yes, but it's CONCEPT DRIFT, not traditional overfitting**

**The mechanism:**

```
Temporal split: Aug 1-15 (train), Aug 26-31 (test)

Traditional overfitting:
  Model memorizes training noise
  Solution: regularization (dropout, L2)

Concept drift (temporal overfitting):
  Aug 1-15: Users prefer action videos
  Aug 26-31: Back-to-school season -> users prefer educational videos

  Model trained on Aug 1-15 performs poorly on Aug 26-31
  Looks like overfitting but it's distribution shift
```

> **SUPERSEDED (2026-12-07):** core 2.6 uses one three-way split across Section 2: train Aug 1-25, validate Aug 26-28, test Aug 29-31.

> **SUPERSEDED (2026-12-11):** the training period now ends Aug 24, and Aug 25 is left out as a one-day gap, because the engagement label arrives late. Validate Aug 26-28 and test Aug 29-31 are unchanged. See core 2.6 Part 6.1.

**How to solve (different from traditional overfitting):**

```
1. Monitor validation loss
   If validation plateaus/increases while training decreases -> drift detected

2. Retrain frequently (not just regularization)
   Online training every 6-12 hours catches trend shifts
   Don't wait 30 days between retrains

3. Validation set is early warning
   Test set detects drift too late; validation catches it first

4. Online A/B test is ground truth
   Offline metrics are proxies; production results matter
```

**Key distinction:**
- Traditional overfitting: model memorizes noise (fixed by regularization)
- Temporal overfitting: model memorizes training *period* (fixed by frequent retraining)

**Status:** [x] Clarified; concept drift != traditional overfitting

*Context: Interview follow-up, Module 2.5 - Data Quality*

> **NOTE (2026-12-07):** qa/01-foundation-theory.md also has an entry numbered 43 (Online Training & Retrain Scheduling). They are two different entries.

---

*Last updated: 2026-08-30*
