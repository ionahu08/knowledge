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
   - Each model trained with its own loss: w_CTR×L_CTR + w_watch×L_watch + w_eng×L_eng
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
     - DAU (daily active users—did we harm users?)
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
   ─────────────────────────────────────────────────────────────────────────
   CTR               8.5%       8.2% (-3.5%)      8.9% (+4.7%)    8.1% (-4.7%)
   Watch time        195s       210s (+7.7%)      185s (-5.1%)    192s (-1.5%)
   Engagement        3.2%       3.1% (-3.1%)      3.0% (-6.3%)    3.8% (+18.8%)
   ─────────────────────────────────────────────────────────────────────────
   DAU               10M        10M (0%)          10M (0%)        9.95M (-0.5%)
   Retention D7      65%        65.2%             64.8%           65.5%
   ```

   **Decision framework:**
   
   Treatment A: ✅ SHIP
     - Watch time up 7.7% (goal achieved)
     - CTR down 3.5% (acceptable tradeoff; watch time > clickthrough)
     - DAU/retention stable (no harm)
     - **Verdict:** Ship. Update production weights to A.
   
   Treatment B: ❌ DON'T SHIP
     - CTR up 4.7% (goal achieved)
     - Watch time down 5.1% (BAD—clickbait signal)
     - Engagement down 6.3% (WORSE)
     - Retention down 0.2% (churn)
     - **Verdict:** Reject. CTR boost is gaming the system.
   
   Treatment C: ⚠️ INVESTIGATE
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
- **Metric gaming:** Watch engagement metric alone → clickbait. Monitor retention/churn to detect harm.
- **Confounding:** Sync experiments; avoid other major changes during A/B test week.
- **Statistical power:** At 10M DAU, 1-week experiments are highly powered (detect 5% effects reliably).
- **Primary vs secondary:** Primary metric (CTR/watch) must improve; secondary (DAU/retention) must not degrade.

**Production decision:** Only ship if (1) primary metric positive, (2) secondary metrics stable/positive, (3) p<0.05 statistical significance, (4) business metrics positive.

**Status:** ✅ Complete understanding; demonstrates production-level A/B testing discipline

**Interview importance:** 🔴 CRITICAL (will be asked "how do you tune weights in production?")

*Context: Module 4.1 - Ranking weight tuning via A/B testing methodology*

---

*Last updated: 2026-08-31*
