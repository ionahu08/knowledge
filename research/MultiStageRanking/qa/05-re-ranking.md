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

> **SUPERSEDED in part, 2026-09-16.** The arithmetic above uses nprobe 100. Core 3.3 sets the
> production value at nprobe 10, and core 6.3 now uses it: 30,000 vectors scanned, 1,920,000
> distance ops, a heap difference of 30,000. The share is still about 1.6%, because the scan and
> the heap work both grow with the number of vectors scanned. The conclusion is unchanged.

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

> SUPERSEDED 2026-12-11: the scan was counted at 64 multiply-adds per vector (IVF_FLAT's cost); this system scans 8-byte PQ codes behind an HNSW coarse quantizer, so K = 100 -> 50 saves at most about 4% of an index compute that is under 1ms (about 0.03ms); the conclusion stands; see core 6.3, 3.3.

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

### 88. Module 5.2: Why Candidates Get Harder to Admit As the Slate Fills

> **Q:** (checkpoint Q5b) Explain to a junior engineer why candidates get progressively harder to admit as the slate fills up.

**First answer:** "we have to compare the remaining items with every already selected item, so the comparison matrix becomes # remaining x # selected, and the product grows quickly."

**That is computational cost, not admission difficulty.** It describes the work the CPU does, not what happens to the scores. Different axis.

**Answer: the max is monotonically non-decreasing.**

Each new selection can only raise a candidate's max similarity, never lower it. `max(S)` over a growing set S cannot shrink. So the penalty term `(1-alpha) * max_sim` only grows, and the MMR score only falls.

Candidate Z, relevance 0.80, alpha 0.6:

```
after selecting X (sim to Z = 0.30):   max = 0.30   MMR = 0.360
after selecting Y (sim to Z = 0.55):   max = 0.55   MMR = 0.260
after selecting W (sim to Z = 0.20):   max = 0.55   MMR = 0.260   unchanged
after selecting V (sim to Z = 0.80):   max = 0.80   MMR = 0.160
```

Never rises. W changed nothing because 0.20 lost to the standing max of 0.55. V hurt because 0.80 beat it.

**The fact needed for this was already stated correctly in the same checkpoint**, in the Q2 answer: "the MMR value is only impacted by the max similarity to the already selected items, regardless of other items with smaller similarity." That plus "the max can only go up" is the entire argument. See `weakness/05` - this is the second occurrence of correct knowledge failing to surface under a different framing.

*Context: Module 5.2 checkpoint Q5b*

---

### 89. Module 5.2: Diversity Did Not Move After Shipping Alpha - How to Diagnose

> **Q:** (checkpoint Q6) You ship alpha = 0.6. A week later the slates are still visibly repetitive and intra-list similarity has barely moved from the control. Nothing errored. Give three hypotheses and how you would tell them apart.

**First answer:** one hypothesis - the ranked list arriving from the ranking stage is already repetitive, so re-ranking cannot improve much.

That is real and it is the right first guess. But the interview skill is the discrimination step, because **all of these produce the same symptom downstream.**

```
1. Pool is homogeneous       -> measure intra-pool similarity across the 50,
                                not just the served 10. If the pool sits at 0.9,
                                MMR has nothing to pick from

2. Pool is too small         -> log the actual candidate count reaching
                                re-ranking. If it is 10, you are permuting, not
                                selecting, and no alpha can help (Part 5.1).
                                This was a real defect in this knowledge base

3. Embeddings miss the axis  -> hand-check sim() on two known near-duplicates.
                                If it returns 0.3, the embedding does not encode
                                what a user perceives as redundant

4. Implementation bug        -> push a fixed slate through and assert the selected
                                set differs from the top-10 by score. If identical,
                                MMR is not running or alpha is pinned at 1.0
```

**The discriminator: measure the pool, not the output.** The served slate looks the same under every one of these causes. The pool is where they separate.

*Context: Module 5.2 checkpoint Q6*

---

### 90. Module 5.2: What MMR Does When the Whole Pool Is Near-Duplicates

> **Q:** (checkpoint Q9) Retrieval has a bad day and all 50 candidates are near-duplicates of one another. What does MMR do, is that correct, and where is the fault?

**First answer:** "MMR will be low no matter how it selected. The real fault lies in the retrieval stage."

Fault attribution correct. The mechanism needs sharpening, because "scores are low" is not what determines the output - **ordering** is.

**What actually happens:** if every candidate is alike, then after slot 1 the penalty term is approximately **the same constant for every remaining candidate**. Subtracting a constant from everything does not change their order. So:

> **MMR degenerates to pure relevance ranking.** It returns approximately the top 10 by score.

**Is that correct behaviour? Yes.** MMR selects; it does not generate. It cannot produce diversity that is not present in the pool. Nothing is broken in the algorithm.

**Why this matters operationally:** it fails as a **no-op, not as an error**. No exception, no alert, and the served slate looks like a normal ranking result. This is exactly why the diagnosis in Q89 requires measuring the pool - the output gives no signal.

**Where the fault lies:** upstream. Either retrieval returned a homogeneous candidate set, or ranking forwarded too few, or both. Consistent with the rule in Part 6.3: retrieval errors are unrecoverable, because no later stage can score or select an item that was never returned.

*Context: Module 5.2 checkpoint Q9*

---

### 91. Module 5.2: MMR for RAG Chunk Selection

> **Q:** (checkpoint Q7) You retrieve 10 chunks per query in a RAG pipeline. How does MMR apply - what are the two inputs, and what goes wrong without it?

**First answer:** described the algorithm's state (already-selected chunks plus the request, and the remaining chunks), and gave token cost as the failure.

**The two inputs are the two terms of the formula**, not the algorithm's state:

```
relevance   = retrieval score of the chunk against the query
similarity  = chunk-to-chunk embedding similarity
```

That is the whole adaptation. MMR needs nothing else, which is why it ports across domains without modification.

**The failure that matters is not cost, it is answer quality.**

Token spend is real but secondary. The primary failure is that **duplicates occupy slots**. Ten chunks with six near-duplicates hands the model four distinct facts, not ten. The chunk holding the missing piece of the answer was at rank 11 and never made it into the context.

> **SUPERSEDED in part (2026-12-08):** six near-duplicates leave four distinct facts only if each of the 6 repeats one of the other 4. Six that repeat only one another leave at least 5. Core 5.2 states the condition.

You do not get a worse-value version of the right answer. You get a confidently incomplete one, because the model cannot cite what it was never shown.

**This is the same argument as the video case at a different scale:** a per-item scorer ranks each chunk against the query independently, so redundancy between chunks is invisible to it. Set-level problem, pointwise scorer, same fix.

*Context: Module 5.2 checkpoint Q7*

---

### Checkpoint Questions: Module 5.2 (10 asked, 4 re-asks unanswered)

**Correct (5):** Q1 (alpha direction - identified the raise as backwards and cited the formula), Q2 (computed 0.12, recomputed for the added item, and explained why it was unchanged), Q4 (greedy gives no optimality guarantee, accepted for speed and interpretability), Q8 (entropy after selection, MMR on embeddings vs entropy on labels, plus a correct divergence case), Q10 (alpha cannot deliver a hard per-creator cap because similarity blends many dimensions; needs explicit rules).

**Partial (4):** Q3 (max-vs-mean principle correct, the requested worked case not given), Q6 (one valid hypothesis of the three asked, no discrimination step - see Q89), Q7 (described algorithm state rather than the two formula terms; gave cost rather than the answer-quality failure - see Q91), Q9 (fault correctly attributed to retrieval, mechanism imprecise - see Q90).

**Wrong (1):** Q5b - answered about computational cost growing rather than about admission difficulty. See Q88.

**Notable positive:** the arithmetic habit logged in `weakness/05` after the 5.1 checkpoint did not recur. It was named explicitly before this checkpoint rather than re-taught, and Q2 came back with complete arithmetic unprompted.

**Notable negative:** Q2 and Q5b test the same fact. It was stated correctly in Q2 and missed in Q5b. Second occurrence of this shape across two modules.

**Re-asks R1-R4 were issued and not answered.** Skipped by the user's decision, on the judgment that 5.2 is unlikely to be a main interview focus. **They are open by choice, not resolved.** Untested: monotonicity articulation, the max-vs-mean demonstration, degenerate-pool mechanism, RAG two-inputs.

*Context: Module 5.2 checkpoint, 2026-09-02*

---

### 92. Module 5.3: Creator Diversity Is Blind to Concentration - Point Entropy at Creators

> **Q:** (checkpoint Q2) Two slates: A = [c1,c1,c1,c1,c2,c2,c3,c3,c4,c5], B = [c1,c1,c2,c2,c3,c3,c4,c4,c5,c5]. Compute creator diversity for each. What is the metric failing to see, and what would you compute instead?

**Computation, both correct:** 5 unique creators out of 10 in each, so 50% and 50%.

**First answer on the diagnosis:** "it didn't consider intra-list similarity and category-entropy."

Those point at the wrong things. Category entropy reads *categories*; intra-list similarity reads *embeddings*. Neither sees creator concentration.

**What the metric misses is the distribution.** Slate A has c1 owning 4 of 10 slots. Slate B is perfectly even. Identical unique count, very different experience for the viewer.

**What catches it: the same entropy formula, pointed at creators instead of categories.**

```
Slate A   counts [4,2,2,1,1]    creator-entropy = 1.4708
Slate B   counts [2,2,2,2,2]    creator-entropy = 1.6094  = log(5), the maximum
```

**The generalization is the transferable part: entropy is a tool, not a category metric.** Point it at any categorical attribute - category, creator, language, format, price band, publisher. Wherever you have counts over discrete classes, entropy measures evenness.

**Why unique-count is used anyway** despite being blind: it is trivially explainable to a business stakeholder, and the creator constraint people actually enforce is a cap ("no more than N per creator"), which is a count rather than a distribution.

*Context: Module 5.3 checkpoint Q2*

---

### 93. Module 5.3: Why a Moderation Penalty Fails, With Numbers

> **Q:** (checkpoint Q7) A teammate implements content moderation by subtracting 0.5 from the relevance score of flagged videos before MMR runs. What is wrong, and what is the worst case?

**Not attempted at checkpoint.** Recorded because the same fact was answered correctly four questions earlier (Q3 of the same checkpoint), which makes it a retrieval failure rather than a knowledge gap - see `weakness/05`.

**What is wrong:** a score adjustment is a nudge. Moderation is a guarantee. Subtracting a constant changes what is *likely*, not what is *possible*.

**The worst case, in numbers:**

```
flagged video, relevance 0.98, penalty -0.5   ->  0.48
clean video,   relevance 0.45, no penalty     ->  0.45

the flagged video wins
```

**Unsafe content ships precisely when it is most popular** - which is when the largest number of people will see it. The penalty protects you in every case except the one that matters. A bigger penalty does not fix this; it only moves the threshold at which popularity overcomes it.

**The fix: exclusion, not penalty.** Filter flagged items out of the 50-candidate pool before MMR runs. It is also cheaper, because MMR then never scores them at all.

**The general rule (same as Q3, and as Part 5.2):** if the requirement contains the words *exactly*, *at most*, or *never*, it is a count or a filter. No penalty weight delivers it.

*Context: Module 5.3 checkpoint Q7*

---

### 94. Module 5.3: An Entropy Number Is Unreadable Without Its Ceiling

> **Q:** (checkpoint Q10) A colleague reports "our category entropy is 1.09." What do you need to know before you can say whether that is good?

**First answer:** the control - a baseline where the top-k from ranking is served without re-ranking.

Correct, and it is one of two things. The other is the one that was missed, and it is the more decisive half.

**You need the ceiling, `log(K)`, where K is the number of categories available.** Without it the number cannot be read at all:

```
 3 categories: ceiling log(3)  = 1.0986   ->  1.09 is 99% of maximum   excellent
 4 categories: ceiling log(4)  = 1.3863   ->  1.09 is 79% of maximum   decent
 8 categories: ceiling log(8)  = 2.0794   ->  1.09 is 52% of maximum   mediocre
20 categories: ceiling log(20) = 2.9957   ->  1.09 is 36% of maximum   poor
```

> **SUPERSEDED in part (2026-12-07):** a slate of 10 shows at most 10 categories, so its entropy is at most log(10) = 2.3026 whatever K is. For 20 categories, 1.09 is 36% of log(20) but 47% of what a 10-item slate can reach. The reading procedure below stands; core 5.3 now states the reachable ceiling.

**Same number, four different verdicts.** "1.09" alone carries no information.

**So the reading procedure is:**
1. **Ceiling** - 1.09 out of what? `log(K)` sets the scale
2. **Control** - what did the same slate score before re-ranking? That sets the gain
3. Only then is the number interpretable

**And a third check, from Q85:** if a reported entropy *exceeds* `log(K)`, it is not a diverse slate, it is a bug.

*Context: Module 5.3 checkpoint Q10*

---

### 95. Module 5.3: Why alpha = 0.6 Beats alpha = 0.3, Which Wins Every Diversity Metric

> **Q:** (checkpoint Q6, teach-back) A junior engineer asks why you recommend alpha = 0.6 when alpha = 0.3 scores better on every diversity metric.

**First answer:** "we should consider metrics like watch time and CTR as well as entropy and intra-list similarity - a comprehensive picture."

True, and it is not the reason. It also repeats the answer given to a different question in the same checkpoint, which is a sign the two were not distinguished.

**The reason: diversity is not the goal. It is an instrument.**

Nobody is paid to maximise entropy. Diversity exists to keep users engaged. At alpha = 0.3 you buy more diversity and the user watches *less* - the extra diversity is not converting into value. It has stopped doing the job it was hired for.

```
alpha 1.0 -> 0.6    watch time +3.6%    diversity is paying off
alpha 0.6 -> 0.3    watch time -2.0%    diversity now costs more than it returns
```

This is why the diversity columns are monotonic in alpha and the watch-time column is not. Diversity metrics respond directly to the knob. Watch time is the **net of two competing effects** - gain from variety minus loss from relevance - and a difference of two monotonic curves can peak.

**Junior-engineer phrasing:** "We are not trying to make the list diverse. We are trying to make people watch. Diversity does that up to a point, and past that point it just removes things they wanted."

**The general form, worth carrying beyond re-ranking:** when a metric is instrumental rather than terminal, maximising it is a mistake. Find the point where it stops converting into the terminal metric.

*Context: Module 5.3 checkpoint Q6*

---

### 96. Module 5.3: Watch Time Drifted Down and Nobody Changed the Config

> **Q:** (checkpoint Q9) Six months after shipping alpha = 0.6, watch time has drifted down 4%. Nobody has touched the re-ranking config. Where do you look?

**Not attempted at checkpoint.** Third occasion across this project where production debugging under time pressure came back weak (Module 4.7, Module 5.2 Q6, here).

**The key that unlocks it: config unchanged means the data moved around it.** "Nobody changed the config" is the reason to suspect a tuned constant, not the reason to rule it out.

```
1. Catalog drift        the content mix changed, so the same alpha now produces
                        different diversity. Check category distribution of the
                        50-candidate pool, this month vs six months ago

2. Embedding staleness  item embeddings were retrained or drifted, so a cosine
                        similarity of 0.45 no longer means what it meant. Check
                        the intra-list similarity distribution, not just its mean

3. Upstream change      retrieval or ranking changed, so the composition of the
                        pool changed even though re-ranking did not. Check pool
                        entropy before MMR runs

4. User mix shift       more new users, or seasonality. Segment the metric before
                        concluding anything about the model

5. The peak moved       alpha = 0.6 was MEASURED, not derived. Re-run the sweep
```

**Number 5 is the one people miss, and it is the module's own point.** A tuned constant is a measurement with an expiry date. Anything chosen empirically needs re-tuning on a schedule, because the curve it sat on top of belongs to a data distribution that moves.

**The discriminator, as in Q89: measure the inputs, not the output.** Every cause above produces the same falling watch-time line. They separate only when you look at the pool, the embeddings and the user mix.

*Context: Module 5.3 checkpoint Q9*

---

### 97. Module 5.3: Diversity Metrics Transferred to E-Commerce Search

> **Q:** (checkpoint Q8) Applying diversity re-ranking to an e-commerce search page: which of the three metrics transfers unchanged, which needs redefining, and what would you add?

**First answer:** unchanged = intra-list similarity; redefine = category entropy; not needed = creator diversity.

The first two are right. The third is wrong, and the "what would you add" half was not attempted.

```
Intra-list similarity   transfers unchanged     product embeddings instead of
                                                video embeddings, same formula

Category entropy        transfers directly      product taxonomy instead of
                                                content categories. Watch the
                                                ceiling: retail taxonomies have
                                                far more classes, so log(K) is
                                                much larger (see Q94)

Creator diversity       RENAMED, not removed    becomes brand or seller diversity.
                                                Ten results from one seller is
                                                exactly the same failure as ten
                                                videos from one creator

ADD: price-band         no video analogue       ten results all at $500 when the
     diversity                                  shopper's budget is unknown is a
                                                set-level failure specific to
                                                commerce
```

**The pattern, from Part 5.1:** the diversity axes are always domain-specific; the structure never changes. Do not ask "does this metric transfer?" Ask **"what is the axis along which redundancy hurts this user?"** In video it is creator and category. In commerce it is brand and price. In job search it is employer and seniority.

*Context: Module 5.3 checkpoint Q8*

---

### Checkpoint Questions: Module 5.3 (10 asked, 2 not attempted)

**Correct (3 plus one computation):** Q1 (diversity metrics must be monotonic in alpha because lowering alpha strengthens the diversity term; non-monotonic means the pipeline is wrong, not the theory), Q3 (a penalty raises probability and cannot deliver a legal guarantee; needs programmatic enforcement), Q5 (the watch-time peak is a balance point between relevance and diversity), and the numeric half of Q2.

**Partial (4):** Q2 (computation right, diagnosis pointed at the wrong metrics - see Q92), Q4 (right instinct to show the whole picture, missing the metric hierarchy that CTR is a proxy while watch time and DAU are the business), Q8 (two of three classifications, creator diversity wrongly dropped rather than renamed - see Q97), Q10 (named the control, missed the ceiling - see Q94).

**Weak (1):** Q6, a teach-back, answered with the same generic "look at more metrics" given to Q4. The actual reason - diversity is instrumental, not terminal - was not reached. See Q95.

**Not attempted (2):** Q7 (see Q93) and Q9 (see Q96). Logged to `weakness/05` as open at the user's direction rather than re-asked.

**The finding this checkpoint was designed to test.** Q3 and Q7 are the same fact in different costumes, placed four apart deliberately, because `weakness/05` already recorded two occurrences of correct knowledge failing to surface under a reframing. Q3 was answered correctly and completely. Q7 was not attempted. **Third occurrence, third module.**

**Second observation:** Q4 and Q6 received the same generic answer. Where the reframing pattern is a failure to retrieve a specific fact, this is the inverse - one general frame applied to two questions that needed different specific answers.

*Context: Module 5.3 checkpoint, 2026-09-02. Completes Section 5.*

> **SUPERSEDED, 2026-09-16 - Q1 was graded correct on a claim core should not have made.**
> The claim that diversity metrics must be monotonic in alpha, so a non-monotonic result means the
> pipeline is wrong, came from core 5.3 and is false. Nothing forces it. Entropy and creator
> diversity read labels MMR never sees (core 5.2 says so directly), and greedy selection can change
> an early pick when alpha moves, which changes every later pick. The direction is expected, not
> guaranteed, and a non-monotonic column is not proof of a bug. Corrected in core 5.3.

---

### 98. Module 5.1: Intra-List Similarity Moved But Category Entropy Did Not

> **Q:** (checkpoint Q5) You are running an alpha experiment. Intra-list similarity dropped from 0.72 to 0.51 as expected, but category entropy is flat at the control value. Nothing errored. What is your first hypothesis and how would you confirm it?

**Answer, given correctly at checkpoint and preserved here because core did not carry it:**

> "the re-ranking chose lots of items from the same category but with very different embedding. I will do a segment analysis category by category, and within each category, I will calculate the similarity"

That is the right diagnosis and the right confirmation, in one pass.

**Why it happens:** MMR reads embeddings; entropy reads labels (Q85). MMR is free to pick two sports videos that sit far apart in embedding space - a 10-second goal clip and a 2-hour tactical breakdown. That satisfies the similarity term and leaves the category counts untouched.

```
intra-list similarity   0.72 -> 0.51    moved
category entropy        flat            unchanged
                        -> MMR is diversifying WITHIN categories
```

**Confirmation:** split the served slates by category, compute intra-list similarity inside each. If it fell within categories while the category distribution held, that is the cause.

**Is it a bug? Not necessarily.** MMR is doing exactly what it was asked, and it has no idea the taxonomy exists. Whether it is a problem depends on which diversity the product wants. If category spread is a real requirement, similarity alone will not deliver it and you need a category quota alongside MMR.

**The general form:** when a lever and a gauge read different spaces, they can disagree without either being broken. Check what each one reads before concluding something failed.

*Context: Module 5.1 checkpoint Q5, the strongest answer of that checkpoint. Logged 2026-09-02 on discovering core never recorded it.*

---

### 99. Module 5.1: "Then Just Add a Diversity Feature to the Ranking Model's Input"

> **Q:** (checkpoint Q4 follow-up) A junior engineer accepts that ranking cannot see the other items, then asks: so why not add a diversity feature to the DCNv2 input?

**This is the sharpest form of the objection**, and answering it is what separates understanding the argument from reciting it. It was posed at checkpoint and not attempted.

**It cannot be done without destroying what makes ranking cheap.** To compute "how redundant is this item?" as a feature, you must look at the other candidates. The moment you do, the scorer is no longer pointwise - each score depends on the whole batch.

You have not added a feature. **You have moved re-ranking inside ranking**, and you pay for it three ways:

```
1. You pay it on 100 candidates instead of 50
2. You cannot change it without retraining - the entire operational
   argument for a separate stage disappears
3. Ranking can no longer be parallelized per item, because each score
   now depends on the others
```

**The exception worth knowing, because a good interviewer may raise it:** listwise ranking models do exactly this deliberately, taking the candidate set as input. They are a real architecture, not a mistake. They are also slower, harder to train, and harder to constrain with business rules - which is why production systems overwhelmingly keep a pointwise ranker with a cheap set-level stage after it.

**So the honest answer is not "you cannot."** It is: "you can, that is listwise ranking, and here is what it costs."

*Context: Module 5.1 checkpoint Q4 follow-up, unanswered at the time. Logged 2026-09-02.*

---

### 100. Module 5.3: Defending a CTR Drop - the Metric Hierarchy

> **Q:** (checkpoint Q4) Your A/B comes back CTR -2.4%, watch time +3.6%. Your VP sees the CTR line and says "kill it." What do you put in front of them?

**First answer:** "we shouldn't make the decision just based on a single metric, we should see the whole picture including CTR, watch time and diversity score."

Right instinct, and it is not yet an argument. The specific content:

**1. The four engagement metrics do not carry equal weight.**

```
CTR                proxy      cheap, fast, and gameable
Watch time         business   what the platform is actually selling
Engagement rate    business   sparse but high-value
DAU                business   the retention check
```

**2. CTR down with watch time up is the signal improving, not degrading.** Users click less and watch more, which means they are clicking on things they actually wanted. Core 1.1 makes the same point from the other side: optimizing CTR alone produces a clickbait optimizer.

**3. Show the diversity block**, so the CTR loss has a visible purchase rather than looking like a pure regression.

**4. DAU +0.5%** is the no-harm check on retention.

**The order matters:** reframe CTR as a proxy first, then show the business metrics moving the right way, then show what was bought.

**The honest boundary:** if watch time had fallen alongside CTR, none of this applies. The argument works because the business metrics moved the right way. It is not a general licence to dismiss a CTR drop.

*Context: Module 5.3 checkpoint Q4*

> SUPERSEDED 2026-12-11: DAU is a guardrail, so the no-harm check is "DAU not significantly down"; a +0.5% point estimate with no significance stated does not show it, and the watch-time gain must be significant at p < 0.05; see core 5.3-reranking-results.md.

---

*Last updated: 2026-09-02*
