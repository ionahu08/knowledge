# Q&A — TransAct

The **learning record**: every question asked during the learning trajectory, with its answer, in the order asked within each topic. **Append-only** — entries are never rewritten or deleted, even when a later entry supersedes them. Old rungs are what make the later ones intelligible.

Consolidated, cleaned-up explanations live in [`core.md`](core.md) — this file is the provenance layer.

**Entry format:**

```markdown
### <short title of the aspect>

> **Q:** <the question, preserved verbatim as the trigger>

<answer — intuition first, formula second>

*Source: <paper / book / derivation / reasoning>*
```

**Goal of this base:** understand each concept from *intuition*, not memorized formulas — and understand how the concepts connect.

---

## Sequential Modeling & Ranking

### What does "next action prediction" mean in TransAct?

> **Q:** Sequential models that encode user activity for next action prediction have become a popular design choice for building web-scale personalized recommendation systems. I want to confirm what does it mean by next action prediction here, basically can I assume this to be the user is browsing a social network app material, clicking on some interesting topic, all these information could be used to create recommendation for what to show to user next right? as a problem to predict what user gonna click and what use is interested in in next round?

**Short answer:** Yes, roughly — but TransAct's actual problem is slightly different from the textbook version.

**Textbook version** (academic sequential recommendation):
*"Given user's past K actions, predict their (K+1)-th action."* You're literally guessing: "Based on their last 100 clicks, what will they click on next?"

Example: User clicked Sports → Fitness → Running. Predict: Marathon training article?

**TransAct's actual problem** (ranking, not pure prediction):
- Scenario: User just clicked 3 home office design pins, 2 desk lamp pins, 1 ergonomic chair pin
- System has already filtered down to ~1000 candidate pins (retrieval stage)
- TransAct's job: **Score each of these 1000 pins** based on "does this fit their recent interests?"
- Result: Home office pins score high, random recipe pin scores low
- Final step: Sort by score and show top-ranked pins first

**The key insight:** Both use the same **signal** (recent actions reveal current interests), but they solve different **problems**:
- Textbook: "Search through millions to find the one item they want" (generation problem)
- TransAct: "Rank these 1000 candidates by relevance to their recent mood" (ranking problem)

**In one sentence:** You're using *"what did they just click?"* to infer *"what will they engage with next?"* — but you're scoring **specific candidates**, not searching from scratch.

*Source: paper section 1 (Introduction), section 3.1 (problem formulation as pointwise multi-task prediction)*

### What open datasets can I use to replicate TransAct?

> **Q:** Could you help search an open dataset for me to replicate transact? Also, I want to focus on social media, and need very minimal data processing to adapt to transact. Which dataset is good?

**Answer:**

Five solid open datasets exist for sequential recommendation:

| Dataset | Scale | Actions | Best For | Access |
|---------|-------|---------|----------|--------|
| **KuaiRand** | 322M interactions, 27K users | 12 types (click, like, follow, comment, share) | Rich action taxonomy, video (social media) | Fully open (CC BY-SA 4.0) |
| **Tmall Multi-Behavior v3** | 3.9M users, 1.3B interactions | 4 types (click, cart, favorite, purchase) | Direct TransAct baseline, minimal preprocessing | Restricted, but accessible |
| **Last.fm-2B** | 120K users, 2.014B events | Plays (15+ years) | Long sequences, temporal patterns | Fully free |
| **TAOBAO-MM** | 8.79M users, 99M interactions | Multi-behavior + embeddings | Large scale, embeddings included | Apache 2.0 |
| **MovieLens-25M** | 25M ratings, 138K users | Ratings + tags + genome | Benchmark reproducibility | Non-commercial research |

**Recommendation for minimal processing:**

**Use Tmall Multi-Behavior v3** because:
- Already has exactly 4 action types (perfect for multi-task heads: click/cart/favorite/purchase)
- Directly used as baseline in TransAct research papers
- Pre-structured for recommendation — minimal preprocessing needed
- Scale is reasonable (not too large, not too small)

**Tmall access status:**
- Official source: Aliyun Tianchi (requires registration)
- Mirror: Figshare has pre-processed version (no login required)
- Alternative: RecBole framework (automatic download + preprocessing)

**Fallback if Tmall unavailable:**
- Use KuaiRand (most similar to Pinterest for social media, but requires selecting top 4 actions from 12)

*Source: Agent search for sequential recommendation datasets (Dec 2024); Tmall access investigation*

---
