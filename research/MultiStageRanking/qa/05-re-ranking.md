# Q&A: Part 05 - Re-Ranking Stage

**Topics covered:** Why re-ranking is a separate stage, selection vs sorting, MMR, diversity metrics

**Purpose:** Append-only record of questions from Part 5 modules.

---

## Q&A Entries (Chronological)

### 85. Module 5.1: What Is Shannon Entropy, and How Does It Relate to MMR?

> **Q:** what is Shannon entropy? What's its relationship with MMR?

**Answer:**

Two separate things. The second half matters more than it looks, because the honest answer is "less related than you would expect."

**Part 1: entropy is average surprise.**

Draw one item at random from a slate of 10 and reveal its category. How surprised are you?

- All 10 are sports: you knew before I spoke. No surprise.
- The 10 spread evenly over 4 categories: no idea. Maximum surprise.

Start with the surprise of a single outcome, `log(1/p)`:

```
p = 1.0   ->  log(1/1.0)  = 0.0      certain, no surprise
p = 0.5   ->  log(1/0.5)  = 0.6931
p = 0.1   ->  log(1/0.1)  = 2.3026   rare, big surprise
```

Entropy is the average of that, weighted by how often each category occurs:

```
H = sum over categories of  p_i * log(1/p_i)
  = -sum(p_i * log(p_i))
```

The sum runs over CATEGORIES, not over items. Worked values for a 10-item slate:

```
all 10 sports       H = 0.0000     floor
6 / 2 / 1 / 1       H = 1.0889
4 / 2 / 1 / 3       H = 1.2799
3 / 3 / 2 / 2       H = 1.3662     most even 10 items allow over 4 categories
ceiling, log(4)     H = 1.3863
```

Range is 0 to log(K) for K categories. Units: nats with natural log, bits with log base 2.

**Why entropy rather than just counting categories:** counting says "4 categories" for both `6/2/1/1` and `3/3/2/2`. Entropy says 1.09 and 1.37. It sees domination, not just presence.

**Part 2: MMR does not compute entropy. Ever.**

```
MMR:      score = alpha * relevance - (1 - alpha) * max_similarity_to_already_selected
Entropy:  H = -sum(p_i * log(p_i))   over category counts
```

No shared term. MMR works on cosine similarity between embeddings, which is continuous.
Entropy works on discrete category labels. Different inputs entirely.

The relationship is a division of labor: **MMR is the lever, entropy is the gauge.**
Turn alpha down, MMR prefers dissimilar items, entropy usually rises as a side effect.
Nothing guarantees it, because MMR is not aiming at entropy.

They can disagree in both directions:

- Two videos both labeled `sports`, one a 10-second goal clip, one a 2-hour tactical
  breakdown, cosine similarity 0.35. MMR takes both happily. Entropy records no gain.
- One `comedy` and one `music`, both the same 15-second viral dance trend, similarity
  0.91. Entropy counts two categories. MMR refuses the second.

MMR is right in both cases. The label is a coarse summary; the embedding carries more.

**The practical consequence:** MMR needs embeddings and no labels; entropy needs labels
and no embeddings. So MMR diversifies along axes nobody labeled - pacing, production
quality, tone, format.

**When you want counts inside the algorithm instead:** hard constraints stated in labels
("at most 2 per creator") are counts, not distances. Enforce those with an explicit quota
check in the selection loop, not by tuning alpha and hoping.

*Context: Module 5.1, asked while reading the invariance argument in 5.1.2*

---

### 86. Module 5.1: Is MMR Used at Ranking? Do We Check Both MMR and Entropy?

> **Q:** so can I understand this this way, we usually use MMR at ranking  Shannon entropy is not often? Or we usually check them both?

**Answer:**

**First, a correction on the stage.** MMR is not at ranking. It is at re-ranking.

```
retrieval  ->  ranking  ->  re-ranking  ->  user
3B to 100     100 to 50    50 to 10
              DCNv2         MMR
```

Ranking is stage 2 and runs DCNv2, scoring items one at a time. MMR never appears there.
Putting MMR at ranking would undo the argument of 5.1: ranking cannot reason about a set,
so a set-level method has nothing to attach to. Pair them as **DCNv2 belongs to ranking,
MMR belongs to re-ranking.**

**Second, the real question.** It is not "MMR often, entropy rarely." Both are used
constantly. They run at different times for different jobs.

| | MMR | Shannon entropy |
|---|---|---|
| Job | decides what to serve | reports what was served |
| Runs | inside the user request | in offline analytics |
| Frequency | once per request | once per reporting window |
| Latency budget | must fit in 10ms | none, nobody is waiting |
| Sees | one slate being built | millions of slates, after the fact |
| If removed | slates get repetitive | slates unchanged, you go blind |

That last row is the cleanest test. Remove MMR and the product changes. Remove entropy
and the product is identical; you just cannot tell whether it works.

**So do you check both?** Yes, but the better phrasing is:

> **You tune one and watch the other.**

That is exactly what the alpha table in 5.3 is. Alpha is the only thing you set. Entropy
is an outcome you observe. You never set entropy, and MMR never reads it. Where they meet
is the tuning loop, not the formula.

*Context: Module 5.1, follow-up to Q85*

---

### 87. Module 5.1 checkpoint: Does Cutting Retrieval's K Actually Save Latency?

> **Q:** (raised as a challenge to core 6.3, not as a question) "since at serving, retrieval use ANN to retrieve items whose time-complexity is O(1), cutting that number won't help too much but will have a big drop on lost"

**Answer: you were right, and core 6.3 was wrong.**

Core 6.3 claimed that returning top-50 instead of top-100 from retrieval saves 3ms. It does not.

IVF search cost breaks into parts:

```
1. compare query to nlist centroids
2. scan every vector in the nprobe selected cells   <- dominates
3. keep a top-K heap while scanning                 <- only this depends on K
```

K enters only through step 3, and only as log(K). With 3B vectors, nlist 1M, nprobe 100:

```
vectors scanned per query   300,000
distance ops (the scan)     19,200,000

heap ops at K=100            1,993,157
heap ops at K=50             1,693,157
difference                     300,000   = about 1.6% of search cost
```

Saving 3ms out of 50ms needs a 6% cut. Changing K gets about 1.6%, in the cheapest part
of the loop. **The levers that actually move IVF latency are nprobe and nlist**, because
they set how many vectors get scanned at all.

**One refinement to the claim as stated:** it is not O(1). The scan is
`O(nprobe * N/nlist * d)`, which is large. The correct statement is that search cost is
**independent of K to first order**, which is the part that carries the argument.

**And the cost side was right too.** Retrieval recall drops and no later stage can recover
it: ranking cannot score an item retrieval never returned, and re-ranking cannot select
one. Pool quality also drops without pool size changing, since ranking used to forward the
best 50 out of 100 and now forwards 50 out of 50 unfiltered. None of this appears on the
latency dashboard, which is why the change gets approved.

**Core was corrected:** 6.3's optimization 3 now reads "do NOT do this" and carries the
arithmetic above.

*Context: Module 5.1 checkpoint Q9/R4. First core defect found by the user rather than by review.*

---

### Checkpoint Questions: Module 5.1 (10 + 5 re-ask + 2 close)

**Round 1 (10 questions).** Correct: Q5 (debugging - entropy flat while intra-list
similarity moved), Q8 (where MMR and entropy each live). Partial: Q2 (invariance concept
right, entropy formula wrong - multiplied each term by item count), Q3 (gave the lower
bound on pool size, not the upper), Q4 (mechanism stated cleanly, follow-up not attempted),
Q7 (evenness concept right, no arithmetic), Q9 (right instinct, wrong mechanism), Q10
(named relevance ordering, missed adjacency). Needed re-teach: Q1 (capacity vs input
signature), Q6 (cross-domain transfer, not attempted).

**Notable:** Q1 and Q4 test the same mechanism. It was answered correctly in Q4 and missed
in Q1, so the gap was retrieval under a different framing, not absence of knowledge.

**Round 2 (5 re-asks).** Correct: R3 (why not forward all 100), R4 (found the core defect,
logged as Q87), R5 (adjacency). Corrected and held: the entropy formula, restated correctly
as sum over categories. Still wrong: R1 attributed selection to ranking and ordering to
re-ranking, which is backwards.

**Round 3 (2 close-out).** F1 classification answered correctly (retrieval outputs a set;
ranking and re-ranking output both). The second half of F1 was badly worded by me - I asked
which stage first changes which items reach the user, but all three narrow the set. The
question meant: **which stage is the first whose decision about one item depends on the
other items it has already picked?** That is re-ranking, and only re-ranking. F2 was
delivered rather than earned, at the user's request.

**Untested at close:** Q6 (transfer to job recommendations) and F2's phrasing were both
answered by me.

*Context: Module 5.1 checkpoint, closed at user's direction 2026-09-02*

---

*Last updated: 2026-09-02*
