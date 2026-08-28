# Module 1: Problem Definition & Business Objectives

**Duration:** 2-3 hours  
**Prerequisite:** None (this is the entry point)  
**Next module:** 02-data-pipeline.md  

---

## Learning Objectives

By the end of this module, you will:
- Articulate why a 3-stage recommendation system is needed (not just a single model)
- Explain each business objective (primary/secondary/guardrail) and why it matters
- Understand the latency budget (200-300ms) and why it drives architectural choices
- Know the candidate generation problem at scale and why naive approaches fail

---

## Part 1: The Scale Problem

### User-Item Pairs at Scale

In a typical short-video platform (YouTube Shorts, TikTok, etc.):
- Users: 500 million
- Creators: 50 million
- Available videos: 3 billion (and growing daily)
- Interactions sampled: 100M+ interactions for training

**Simple question: Why can't we just score every user-video pair?**

Consider the problem: rank all 3 billion videos for a single user.
- Assume scoring takes 1ms per user-video pair (neural network forward pass)
- Time needed: 3B * 1ms = 3,000,000 seconds ≈ 35 days
- This is per user, per request

Even if we could score 1,000,000 pairs/second (extremely optimized GPU), we'd need ~3,000 seconds ≈ 50 minutes per user. But real latency requirements are 200-300ms (10,000× faster).

**This is the candidate generation problem:** Too many items, not enough time to score all. Need a fast first-pass filter.

### Why This Matters for the System Design

The latency constraint forces us to think in stages:
1. **Quick filter** (retrieval): narrow 3B down to 100 (goal: find relevant items fast)
2. **Careful ranking** (ranking): score the 100 precisely (goal: rank them well)
3. **Polish** (re-ranking): adjust for diversity or other signals (goal: final tweaks)

Each stage gets more expensive (slower, more expressive), because each stage has fewer items to process.

---

## Part 2: Business Objectives

### Primary Objective: User Engagement

What does "good recommendation" mean? For short-video recommendations, three signals matter:

1. **Click-Through Rate (CTR)**
   - Did the user click on a video recommendation?
   - Immediate signal, available within seconds of impression
   - Easy to measure, captures interest
   - Limitation: users might click then leave (false positive signal)

2. **Watch Time**
   - How long did the user watch the video?
   - Better signal of satisfaction (you don't watch videos you hate)
   - Takes longer to observe (need to wait for user to stop watching)
   - More valuable than click alone

3. **Strong Engagement (Like, Gift, Comment)**
   - Did the user interact actively (not just watch)?
   - Rare but valuable signal (2-5% of views might become likes)
   - High intent: user is invested, creator is satisfied
   - Business value: likes/gifts = revenue

**Why multiple signals?** CTR alone can be gamed (click-bait). Watch time alone misses immediate interest. Strong engagement is rare but high-value. Using all three together gives a balanced view of recommendation quality.

### Secondary Objective: Latency & Cost

- **Latency:** 200-300ms per recommendation request
  - What's in this budget? Network travel, feature fetching, model inference, result serialization
  - Why so strict? Mobile apps, user experience, competitive necessity
  - Trade-off: slower models are more accurate, faster models are simpler
  
- **Cost:** Computational resources to serve millions of users
  - More complex models = higher compute cost
  - Need to balance accuracy vs compute efficiency
  - This drives choice of model architecture (DCNv2, not Transformer)

**Implication:** We can't afford to run heavy models on all 3B items. We need the staged approach—heavy model only runs on the few hundred final candidates.

### Tertiary Objective: Diversity & Guardrails

**The problem:** Engagement-only optimization creates rich-get-richer loops.
- Popular creators get more recommendations → more views → more likes → even more recommendations
- New creators and niche content get buried
- Bad for long-term platform health

**Why this matters:**
- User retention: diversity keeps the feed fresh (same creators get boring)
- Creator ecosystem: new creators need a chance to grow
- Content quality: not all popular content is good content
- Fairness: platform responsibility to support diverse creators

**Trade-off:** Adding diversity might hurt engagement slightly (users prefer popular content in the short term), but improves long-term retention and ecosystem health.

---

## Part 3: Why Three Stages?

### The Staged Approach (Candidate Generation → Ranking → Re-ranking)

**Stage 1: Retrieval (Candidate Generation)**
- **Job:** Find top-100 relevant items fast
- **Scale:** Process 3B items down to 100
- **Speed required:** ~50ms (must be very fast)
- **Model complexity:** Simple (two-tower network, ANN search)
- **Success metric:** Recall@100 (did we find the true positives?)
- **Why recall not precision:** Better to include marginal items (ranking will filter bad ones) than miss good ones (ranking can't rescue what we didn't retrieve)

**Stage 2: Ranking (Scoring & Re-ranking)
- **Job:** Score the 100 items precisely using multiple engagement signals
- **Scale:** Process 100 items to return 10
- **Speed required:** ~100ms (more time available, fewer items)
- **Model complexity:** Heavy (DCNv2, multi-task learning, feature-rich)
- **Success metric:** Precision@10, nDCG@10 (are top-10 good? Well-ordered?)
- **Why precision now:** Ranking needs to be accurate; end-user sees these top-10

**Stage 3: Re-ranking (Diversity Adjustment)
- **Job:** Adjust ranking for diversity without sacrificing engagement much
- **Scale:** Process 10 items, output 10
- **Speed required:** ~10ms (cheap operation, few items)
- **Model complexity:** Very simple (greedy MMR algorithm, no neural network)
- **Success metric:** Diversity (# unique creators) while maintaining nDCG

### Why Not Single-Tower End-to-End?

You might ask: Why not one model that scores all 3B items at once?

**Problems:**
1. **Latency:** Forward pass through complex model for 3B items takes days, not milliseconds
2. **Hardware:** Would need GPU cluster just for one user's request
3. **Opportunity cost:** Other users waiting, system becomes unresponsive

**The staged approach:**
- Stage 1 is fast enough (ANN search): sort millions in 50ms
- Stage 2 is accurate (complex model): only runs on 100 items
- Overall latency: 50 + 100 + 10 = 160ms (fits in 300ms budget)

---

## Part 4: Problem Formulation

### What Are We Solving?

**Given:**
- One user with features (age, gender, viewing history, device, location, etc.)
- 3B available videos with features (category, creator profile, popularity, multimodal content, etc.)
- Past interactions (this user's clicks, watches, likes on videos they've seen)

**Find:**
- Top-10 videos ranked by likelihood to engage (click, watch, like, gift, comment)

**Constraints:**
- Must complete in 200-300ms
- Must include diverse creators (not just popular ones)
- Must minimize false positives (recommend videos user won't engage with)
- Must maximize recall of truly relevant videos

### Offline vs Online Framing

**Offline problem (what we solve in study plan Modules 1-16):**
- Given historical data (100M+ interactions sampled from platform)
- Train models to predict future engagement
- Evaluate on hold-out test set
- Optimize for offline metrics (AUC, Precision, nDCG)

**Online problem (production, studied in Module 15):**
- Real users, real videos, real-time requests
- Models trained offline, deployed to production
- A/B test new models vs old
- Optimize for online metrics (real CTR, real watch time, retention)
- Handle feedback loops (recommendations influence future data)

**Why distinguish?** Offline metrics don't guarantee online success. A model might look great on holdout test data but perform worse in production due to user behavior changes, position bias, selection bias, etc.

---

## Part 5: System Diagram (Mental Model)

```
USER REQUEST
    ↓
RETRIEVAL STAGE
├─ Input: User features + 3B video items
├─ Model: Two-tower network + FAISS ANN search
├─ Output: Top-100 candidate videos
├─ Speed: ~50ms
└─ Goal: High recall (don't miss relevant items)
    ↓
RANKING STAGE
├─ Input: User + top-100 videos + rich features
├─ Model: DCNv2 multi-task network
├─ Output: Top-100 scored with probabilities (click, watch>30s, like, watch_duration)
├─ Speed: ~100ms
└─ Goal: High precision (score accurately)
    ↓
RE-RANKING STAGE
├─ Input: Top-100 scored videos
├─ Model: MMR algorithm (simple, no neural network)
├─ Output: Top-10 balanced for diversity
├─ Speed: ~10ms
└─ Goal: Diversity without sacrificing engagement much
    ↓
RETURN TOP-10 VIDEOS TO USER
├─ Show videos 1-10
├─ Track user interactions
└─ (This data feeds training data for next model version)
```

---

## Part 6: Why These Objectives Matter

### Primary: Engagement (Why User & Creator Both?)

**From user perspective:**
- Want recommendations relevant to interests (CTR, watch time)
- Want engaging content (likes, gifts, comments shows quality)

**From creator perspective:**
- Want visibility (clicks/views)
- Want engaged audience (likes, gifts = revenue + algorithmic boost)

**From platform perspective:**
- User engagement = retention = monetization
- Creator success = content supply = user retention
- Positive loop: good recs → creator success → better content → user retention

### Secondary: Latency (Why So Strict?)

- **Mobile app expectation:** Recommendations appear in <500ms (our budget is 1/2 that for one stage)
- **Competitive:** TikTok loads feed in ~100ms (sets industry expectation)
- **Retention:** Every 100ms delay = ~5% drop in engagement (industry studies)
- **Cost:** Slower inference = more servers needed = higher cost

### Tertiary: Diversity (Why Not Ignored?)

- **User retention:** Seeing same creators gets boring (churn risk)
- **Creator fairness:** Platform responsibility to support diverse creators (not just amplify popular ones)
- **Content quality:** Diversity of content types improves user experience
- **Algorithm resistance:** If only popular items recommended, algorithm creates its own feedback loop (unpredictability)

---

## Part 7: Constraints & Trade-offs

### Latency vs Accuracy

- **Faster:** Simpler models, less computation → lower latency, but lower accuracy
- **More accurate:** Complex models, expensive computation → higher latency
- **Solution:** Staged approach lets us be simple in retrieval (fast) and complex in ranking (small subset)

### Recall vs Precision

- **Retrieval:** Optimize for high recall (find all relevant items, even if include some junk)
- **Ranking:** Optimize for precision (filter the junk, score the good ones)
- **Why separate?** Different optimization targets need different architectures

### Engagement vs Diversity

- **Pure engagement optimization:** Recommends popular creators → short-term CTR ↑, but long-term retention ↓ (gets boring)
- **Diversity added:** Slightly lower CTR, but long-term health ↑ (users stay engaged longer)
- **Solution:** Optimize engagement in ranking, add diversity at re-ranking stage
- **Note:** In your project, diversity changes had minimal impact (suggests diversity wasn't a bottleneck, or re-ranking stage is too late)

---

## Checkpoint Questions

**Answer these before moving on. Be specific.**

1. **Candidate generation problem:**
   - If we had 10 seconds to score user-video pairs, how many videos could we handle? (Assume 1ms per pair)
   - Why is this still not enough for 3B videos?
   - What would the 3-stage system look like with 10 seconds budget?

2. **Business objectives:**
   - Why is watch time better than CTR as a signal?
   - Why does the system use multiple engagement signals (click, watch>30s, like, duration) instead of just one?
   - How might optimizing only for CTR hurt the platform?

3. **Stage roles:**
   - What should retrieval optimize for: precision or recall? Why?
   - What should ranking optimize for: precision or recall? Why?
   - Why can re-ranking afford to be simple (no neural network)?

4. **Trade-offs:**
   - If we increased the latency budget to 1 second, how would the 3-stage design change?
   - If we removed the diversity objective, what would happen to the system?
   - Why is offline evaluation insufficient for proving a recommender system works?

5. **System understanding:**
   - Draw (in your head or on paper) the full pipeline: user request → retrieval → ranking → re-ranking → response
   - At which stage would you add cold-start handling (for new users/videos)?
   - At which stage would you most likely bottleneck on latency?

---

## Key Takeaways

1. **Scale drives architecture:** 3B items + 200ms latency = must use stages
2. **Each stage has a job:** Retrieval (find), Ranking (score), Re-ranking (polish)
3. **Trade-offs everywhere:** Speed vs accuracy, recall vs precision, engagement vs diversity
4. **Multiple objectives:** Single engagement signal isn't enough; need CTR + watch + likes
5. **Offline ≠ Online:** Test-set performance doesn't guarantee production success

---

## Next Steps

When you're confident on all 5 checkpoint questions, move to Module 2 (Data Pipeline).

**If questions sparked confusion or follow-ups:**
- Write them down with context (e.g., "Why is recall the right metric for retrieval? What if precision was high but recall was 0.1?")
- I'll answer deeply, and we'll log settled understanding to qa.md

**Still have gaps after checkpoint questions?**
- Review Part 3 (3-stage approach) - this is the core mental model
- Re-read Part 7 (trade-offs) - explains *why* each stage exists
