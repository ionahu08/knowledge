# Writer assignments and known issues

Every writer reads `GUIDE.md` first. This file adds two things: who writes which file, so that
cross-references and boundaries are clear, and the known issues in each part of the sources. A known
issue is a place where a past version of `core/`, `qa/` or `review/` was wrong, or where two numbers
look alike and mean different things. Teach the correct version. Where it helps the reader, a short
`> FIXED:` callout says what the old version claimed.

## 1. Who writes what

Each page is one HTML file. A page built from several markdown files shows them in name order.
Only the first file of a page starts with the `# N Title` line, the lede and "How this section fits".

Re-split on 2026-12-07 so that each file holds about 8 topics, like the approved section 1 page.
The first split averaged 13 topics per file, up to 18, which is too much for one writer at the
approved depth.

| File | Topics | Outline | Main core sources |
|---|---|---|---|
| `01-problem-and-system-shape.md` | 1.1 - 1.4 (done, approved) | A | 1.1 |
| `02a-learning-foundations.md` | 2.1 | A | 1.2 |
| `02b-learning-foundations.md` | 2.2 (2.2.6 is already written) | A | 1.3 |
| `02c-learning-foundations.md` | 2.3 | A | 1.4 |
| `03a-data-and-features.md` | 3.1 - 3.2 | A | 2.1, 2.4, 2.5 |
| `03b-data-and-features.md` | 3.3 - 3.5 | A | 2.2, 2.3, 2.5, 2.6 |
| `04a-retrieval-stage.md` | 4.1 - 4.4 | B | 3.1, 3.2, 3.3, 3.4, 3.7 |
| `04b-retrieval-stage.md` | 4.5 | B | 3.3 |
| `04c-retrieval-stage.md` | 4.6 - 4.7 | B | 3.4, 3.5, 6.4 |
| `04d-retrieval-stage.md` | 4.8 - 4.11 | B | 3.2, 3.3, 3.5, 3.6, 3.7, 3.8, 6.4 |
| `05a-ranking-stage.md` | 5.1 - 5.2 | C | 4.1, 4.2, 4.4 |
| `05b-ranking-stage.md` | 5.3 | C | 4.4, 4.5, 4.6 |
| `05c-ranking-stage.md` | 5.4 | C | 4.6, 4.7 |
| `05d-ranking-stage.md` | 5.5 - 5.6 | C | 4.3, 4.5, 4.6, 4.7 |
| `06a-re-ranking-stage.md` | 6.1 - 6.2 | D | 5.1, 5.3 |
| `06b-re-ranking-stage.md` | 6.3 - 6.4 | D | 5.2 |
| `06c-re-ranking-stage.md` | 6.5 | D | 5.2, 5.3 |
| `06d-re-ranking-stage.md` | 6.6 - 6.8 | D | 5.1, 5.2, 5.3 |
| `07a-evaluation.md` | 7.1 - 7.3 | E | 6.1, 6.2, 4.8 |
| `07b-evaluation.md` | 7.4 - 7.5 | E | 6.1 |
| `07c-evaluation.md` | 7.6 - 7.7 | E | 6.1, 6.2, 4.8 |
| `07d-evaluation.md` | 7.8 - 7.9 | E | 6.2, 4.8 |
| `07e-evaluation.md` | 7.10 | E | 6.2, 4.8 |
| `08a-production-and-deployment.md` | 8.1 - 8.2 | F | 6.3 |
| `08b-production-and-deployment.md` | 8.3 - 8.4 | F | 6.5, 6.6 |
| `08c-production-and-deployment.md` | 8.5 - 8.8 | F | 6.3, 6.6, 7.2 |
| `09a-design-choices-and-lessons.md` | 9.1 - 9.2 | F | 7.1, 7.2 |
| `09b-design-choices-and-lessons.md` | 9.3 - 9.6 | F | 7.2 |
| `10a-advanced-topics.md` | 10.1 | F | 8.1 |
| `10b-advanced-topics.md` | 10.2 | F | 8.2 |
| `10c-advanced-topics.md` | 10.3 | F | 8.3 |

The outline gives each module its core modules in a `[core x.y]` tag. The qa and weakness files are
numbered like core sections: `qa/03-retrieval-stage.md` and `weakness/03-retrieval-stage.md` go with
core 3.x. The review files `review/R01-*.md` and `review/R02-*.md` start with a Contents table, and
every entry has a `**Core:**` line. Read every entry whose Core line names one of your core modules.

**Boundaries.** Teach only your own topics. When a topic needs a fact that another file teaches,
state the fact in one or two sentences and add "See N.M.K". Do not teach it a second time.

**Status of each file.** Updated as files finish. "Written" means the writer's checks pass;
"reviewed" means the main session has built it, looked at every figure, read the prose against
core, and fixed the core defects the writer reported.

| Files | Status |
|---|---|
| 01 | written, reviewed, approved by the user on 2026-12-07; topics 1.2.2 (training labels and business goals) and 1.2.3 (one model for three signals) added 2026-12-08 at the user's request, after a matching core change (core 1.1, 2.4, 4.1, 4.2; review R02 #24, #25). The new topics await the user's review |
| 02a, 02b, 02c | written 2026-12-07; page 2 read in full and corrected the same day; small prose fixes on 2026-12-08 from the batch 2 reviews (02a, 02b); temperature mechanism corrected 2026-12-08 in 2.2.6, 2.2.7 and 2.3.7 (core 1.3, 1.4) |
| 03a, 03b, 04a, 04b, 04c, 04d | written 2026-12-07, all writer checks pass; the core defects they reported are fixed; pages 3 and 4 read and corrected the same day; small prose fixes on 2026-12-08 from the batch 2 reviews (03b, 04a, 04d); 3.2.3 corrected 2026-12-08: completion rate favours short videos (core 2.4, review R02 #24) |
| 05a-05d, 06a-06d, 10a-10c | written 2026-12-07/08 (batch 2), all writer checks pass; the core defects they reported are fixed (WRITERS round 3); whole-page review of pages 5, 6 and 10 done 2026-12-08, one reviewer per page. Every finding was checked against core, then fixed in core first and in the notes after, with new guards replayed on a pre-fix copy. All 79 figures render with no JS errors in light and dark mode; the 3 figures the fixes changed were looked at in both modes. Ready for the user's review; 5.2.2 gained one sentence on the serving cost of separate models, 2026-12-08 (core 4.1) |
| 07a-07e, 08a-08c, 09a-09b | not started; batch 3 is on hold at the user's request (2026-12-08) until batch 2 is finished |

## 2. Numbers that look alike and mean different things

These caused real defects in the past. Name the meaning every time you use one of these numbers.

**Retrieval recall.** Two different quantities, and several segment splits.

| Quantity | Meaning | Values |
|---|---|---|
| ANN recall (core 3.3) | share of the exact-search top-100 that the index returns for the same query vector. Measures only the index | IVF_FLAT ~90%, IVF_PQ up to ~70%, production setting 50-70% |
| Retrieval Recall@100 (core 3.5, 6.1, 6.4) | share of the items the user engaged with that reach the candidate list. Includes the model's errors | see below |

| Recall@100 by segment | TTNN alone | All sources blended |
|---|---|---|
| warm users | 70% | 75% |
| regular users | - | 65% |
| new users | 15% | 45% |
| new videos | 30-40% | 40-50% |
| overall | 50% (average) | ~65% (population-weighted, not the mean of the rows) |

Core 3.5 splits by what is cold (new users, new videos). Core 6.4 splits users by history depth
(warm, regular, new). Core 6.4 is the authoritative source for segment numbers.

**Weights.** Two different sets, used at different times. Core once used one set for both jobs.

| Set | Values | Used where | Set how |
|---|---|---|---|
| Loss weights (training) | click 2.0, watch 3.3, engagement 50.0 | inside the training loss | inverse frequency of the training-set positive rates 50% / 30% / 2% |
| Serving blend weights | 0.5 / 0.3 / 0.2 | combining the three head outputs into one score at serving | A/B test, quarterly; config only, no retrain |

**Latency.** The stage numbers of the 300ms budget (retrieval 50, ranking 100, re-ranking 10,
network 50, rendering 80; sum 290, so 10ms unallocated) are budgets: the most time each stage may
take. The measured percentiles are p50 120ms, p95 180ms, p99 280ms (the baseline), p99.9 290ms. The
alert fires when p99 exceeds 300ms. Model time alone is 160ms.

## 3. Known issues by section

### All sections (found while reviewing the section 1 page, 2026-12-07)
- `check-constants.py` now checks the callouts in `learn/md` too. Only `> FIXED:`, `> PITFALL:`
  and `> WEAK:` callouts are skipped, because they quote an old or wrong claim on purpose. An
  EXAMPLE table, a KEY line or a NOTE with a stale number now fails the check. Quote an old claim
  only inside one of the three skipped kinds.
- Name core only in the source line. Prose and figure text say what is true, not "core says".
- "Every diversity metric ignores order" is false in general (position-aware diversity metrics
  exist). Say "the system's three diversity metrics": category entropy, creator diversity and
  intra-list similarity. Core 1.1 and 7.2 had the general version; both are fixed.
- Blended Recall@100 is about 65% on average and 75% for warm users. Never write "65-75%" as one
  range: it mixed the two. Core 1.1 and 3.7 had it; both are fixed.
- The composite label is `positive = (click AND watch>30s) OR engagement`: 30 seconds, not 30%.
  Core 1.4 had "30%"; it is fixed.
- R02 #2 (the feedback loop): a slot is one of the 1,000 places in the day's feed. Each slot is
  shown to many users, so one slot can collect several clicks. R02 #2 now says so.

### All sections (found by the page 2-4 writers, fixed in core on 2026-12-07)
Each fix has a dated note in core and a guard in `check-constants.py`. Teach the corrected
version; quote the old one only in a FIXED, PITFALL or WEAK callout.
- **Composite label negative** = every row that is not positive, including a click watched under
  30 seconds with no engagement (core 2.4, 4.4). Core 4.4 said "not clicked".
- **The clickbait alarm reads watch time per click.** In R02 #6, total watch per 100 impressions
  rises (8 x 195 s = 1,560 s, then 11 x 150 s = 1,650 s) while watch per click falls (195 s to
  150 s). Write "CTR up, watch time per click down", never "watch time down" alone. The action is
  manual review or roll back (core 2.4, 4.2, 4.3).
- **Which model retrains online:** the clicks-only retrain every 6-12 hours is the retrieval
  model's; the ranker retrains weekly on complete labels (core 2.4, 6.6, 7.2).
- **Engagement** means likes, shares and rewatches (the head's classes are none / like / share /
  rewatch). Core 1.1 said "likes, comments, gifts" and "direct revenue".
- **Clicks** have the shortest feedback delay (collected within about 5 minutes), not "no delay".
  A watch>30s label of 1 is known at 30 seconds; only a 0 waits for watching to stop (core 2.5).
- **The 25x in multi-task weighting** is the push toward the positive class, not the total
  gradient. Engagement positives are about 2.4% of the positive rows (core 1.4). Lowering a task
  weight fixes oscillation; a task that stalls or degrades needs a higher weight (core 1.4, 4.5).
- **Ranking and ANN errors:** ranking re-scores the candidates, so it drops the ones compression
  wrongly let in; it cannot recover a neighbour that compression pushed out. Production ANN latency
  is about 40ms within the 50ms budget (core 3.1, 3.3).
- **The index rebuild** ships with every retrain and adds about 1 hour; one cycle takes about 3
  hours; the 6-12 hour cadence is a choice above that minimum (core 3.3). A normalization mismatch
  changes every query's results with no error; it is total only on the build side (core 3.3).
- **Numbers:** at T = 0.07 the softmax of 0.10 / 0.05 / 0.03 is [0.538, 0.264, 0.198]. Adam's
  uncorrected steps are 3.16x too large at t = 1 and up to about 6.6x near t = 12. Adam's eps goes
  outside the root; inside, it floors the denominator at 1e-4. The 0.1 to 10 range is for
  activations; per-layer gradient norms have their own range, 0.01 to 0.1 (core 1.2, 1.3, 4.6).
- **Style:** no "sweet spot" (core now says "working range", "production range", "best").

### All sections (found by the page 3-4 writers, fixed in core on 2026-12-07, round 2)
- **"Engagement" means the head's signal only:** likes, shares and rewatches. For the general idea,
  name the signals ("clicks and watch time") or say "relevance" or "ranking score". Core still uses the
  general sense in many places; do not copy it. Engagement does not "bring revenue" in this system.
- **Retrieval's 50ms is a budget:** the most time the stage may take (core 6.3). It is not a p50
  target. The 45-70ms breakdown's high end goes over it and is managed with caching and a lower nprobe.
- **Exact search is 20-200x over budget on a CPU only** (1-10 s). No GPU ratio is established.
- **Candidate generation merges by quota** (core 6.4): each source fills its own share. Never "rank
  by combined score or random interleaving".
- **Item-CF table size:** 4 bytes per neighbor ID; 300M rows x 100 = 120 GB; all 3B items = 1.2 TB,
  or 120 GB with top-10 lists (core 3.4, 6.5).
- **Matrix factorization was superseded, not unscalable:** it trains at O(nnz x factors) and ALS
  parallelizes. It lost on frozen user factors, awkward updates, linear capacity and no side features.
- **Low recall, step 2:** rerun with exact search over embeddings freshly computed by the current
  model. A higher nprobe searches the same stored vectors, so it is no stand-in. "Stays low" means
  "not the index", and step 3 finds where (core 3.7).
- **Cold start:** say "a small slice of users set aside for exploration", never "exploratory users".
  Blend weights are per source; a new video's TTNN score improves through retrains after about 100
  clicks. In the worst cell, two sources return candidates, content is thin (signup context only), and
  none knows the user (core 6.4). Item-CF helps a new user only from the first watch.
- **Text and image encoders:** the chosen design is CLIP (512 numbers each, projected to 64); BERT
  (768) and ResNet-50 (2048) are the rejected first design (core 2.3, 8.2).
- **Split dates** for all of section 2: train Aug 1-25, validate Aug 26-28, test Aug 29-31. AUC 0.92
  vs 0.65 is measured for one case only: a random split with whole-month features (core 2.6).
- **Which model retrains every 6-12 hours:** the retrieval model. The ranker retrains weekly (core 2.5).
- **Not grounded in core, so do not teach:** the "fallback ladder" (weakness/06 audit note only).
- **Low-recall step 2 is never "exact search or ~10x nprobe".** Raising nprobe tests only the
  too-few-groups cause; it searches the same stored vectors (core 3.7).
- **Recall@100's relevant items** are "the videos a user engaged with" (core 6.1's wording). Keep
  that verb phrase. Do not use the noun "engagement" for views, reactions or popularity.
- **Retrieval's weekly run "on complete labels"** is in core 3.2 and 3.3, but core never says how a
  click-trained model uses watch time or engagement. State the schedule; do not explain the mechanism.
- **Log scaling is ln(x + 1)** on page 3. Core 7.1 writes log10; the base only rescales the values.
  Use ln, or say that the base does not change the order.
- **CLIP vs BERT + ResNet (core 8.2, corrected 2026-12-07):** the first design does not "fail" for a new
  video. Its projections and tower are shared and trained on other videos' clicks, so they apply to a new
  video. CLIP's advantage: its text-image link exists before any click, from ~400M pre-training pairs.
  CLIP storage: 6.1 TB counts one 512-number vector per video; title and thumbnail stored separately
  would be ~12.3 TB.
- **Item-CF and MF numbers:** see the item-CF table size and the MF line above. Popularity reads
  views and likes (core 6.4, 6.5).
- **No unsourced generalizations:** "the most common bug", "survived A/B testing across systems".

### All sections (found by the batch 2 writers, fixed in core on 2026-12-07 and 2026-12-08, round 3)

- **No unsourced claims about frequency or authority.** Do not write "the common mistake", "the one
  people miss", "production systems overwhelmingly", "production-proven", "most teams", or star ratings
  of how widely something is used. Core 4.4, 5.1, 5.2 and 5.3 had such claims; they are removed. A paper
  that describes a named company's system is a source (Zhao et al., RecSys 2019, on YouTube's ranker).
- **Engagement.** It is one head's signal: like, share, rewatch. The A/B metrics CTR, watch time,
  engagement rate and DAU are "user metrics". Ranking maximizes the ranking score, the blend of the
  three heads, not "predicted engagement".
- **The 25x.** With equal loss weights, the push toward the positive class is about 25x weaker for
  engagement than for CTR. The total gradients do not differ 25x, because negatives add gradient too
  (core 1.4; core 7.1 and 7.2 corrected 2026-12-08).
- **Two metric schemes.** Core 5.3 calls watch time, engagement rate and DAU "business" metrics, against
  the CTR proxy. Core 6.2 calls watch time and CTR primary, DAU and retention guardrails, and revenue the
  business metric. Name the scheme you use.
- **Watch time 195 s** in the A/B examples (core 4.8, 5.3, 6.2) is average seconds per session. R02 #6
  uses 195 s per click in a separate example. Do not join the two. DAU in an A/B table is each arm
  scaled to the whole platform; a 50/50 test has about 5M users per arm.
- **Loss weights are not A/B tested** in this system, because each arm would need its own trained model
  (core 1.4, 4.3). The blend is what the A/B test tunes.
- **BatchNorm at serving** folds into the next linear layer, because it follows ReLU here (core 4.5, 4.6).
- **Entropy.** A slate of 10 reaches at most log(10) = 2.3026, whatever K is. Entropy in bits is a lower
  bound on the average number of yes/no questions, not that number.
- **MMR.** It uses cosine similarity. Whether its compute grows as the slate fills depends on the
  implementation: about 405 comparisons for 10 of 50 with a running max, 1,965 with a full recompute.
  Nothing measures greedy's gap to the optimal slate. Write the formula as
  alpha x s(c) - (1 - alpha) x max_j sim(c, j), never with words inside it.
- **Sequence encoders (core 8.1).** Flattening keeps the order; mean pooling loses it. The 1-2% and
  "10x simpler" compare mean pooling with attention pooling, not with a Transformer or other sequence
  model, and name no metric. The 31 ms serving path uses an illustrative ranker; the shipped ranking
  stage takes 100 ms at baseline and 75 ms quantized, so an encoder fits only next to the quantized one.
- **Scaling laws (core 8.3).** Each fixed multiple of compute cuts the error by about the same
  proportion. 180,000 FLOP is the full-rank cross layer; the shipped rank-32 layer is about 38,400.

### Section 1 (core 1.1)
- Re-ranking selects 10 of 50. It never "reorders the top 10". That old claim was in four files.
- The diversity metrics this system uses depend only on which items are in the slate, so
  reordering a fixed 10 cannot change them.
- The stage times 50 / 100 / 10ms are budgets (core 1.1's column is now headed "Budget").
  Measured requests are faster: median 120ms, p99 280ms (core 6.3).
- Item-based CF needs no user embedding but needs one watched video. Core 1.1 said "works for
  cold users"; it is fixed.

### Section 2 (core 1.2, 1.3, 1.4)
- Topic 2.2.6 Temperature is written: it is `example.md` from `### 2.2.6 Temperature` up to its
  source line. Copy it into `02b` at its place unchanged. Its four "What to remember" bullets go
  into the module 2.2 summary, together with bullets for the other 2.2 topics.
- Loss-curve diagnosis (core 1.3, corrected 2026-12-07): oscillation means the learning rate is too
  high. Smooth and flat early means T is too low. Smooth but slow means T too high or the learning
  rate too low. An old line said "learning rate too high" for slow progress.
- InfoNCE batch size: the old "each negative's gradient is diluted as 1/N" mechanism (qa Q22) is
  superseded. The gradient mass on all negatives together is at most 1 for any N, and it goes mostly
  to the high-scoring negatives. The real limits are GPU memory, false negatives and cost.
- Changing the batch size (core 1.2): linear learning-rate scaling for SGD, square root for Adam,
  warmup, and the InfoNCE exception.
- Mined hard negatives (core 1.3): extra denominator terms; shared vs per-row cost (612 vs 26,112
  encodings at B = 256 and M = 100); no logQ on mined negatives.
- Multi-task (core 1.4): one correction for rare positives (task weights or pos_weight, never both;
  both would count an engagement positive about 2,450 times). The engagement head is a 4-class
  softmax, and its 2% rate is P(any engagement). Temperature does not balance tasks. The many-heads
  section (normalization, weight tiers, uncertainty weighting vs DWA) is new on 2026-12-07.

### Section 3 (core 2.x)
- Split dates: train Aug 1-25, validate Aug 26-28, test Aug 29-31.
- Label timing: a click happens seconds after the impression, and the pipeline collects click
  labels after about 5 minutes. Watch>30s: 5 to 30 minutes. Engagement: 1 hour or more.
- Online retraining uses clicks only, because the other labels are not final yet.

### Section 4 (core 3.x, 6.4)
- Two-tower crossing (core 3.2, 4.5): the dot product is a sum of user x item products, so it does
  cross features, but the table of all user-item scores has rank at most 64. Training fits one such
  table to the clicks. R02 #7 said "the best rank-64 approximation"; "best" overstated it.
- nprobe: latency grows roughly in proportion; ANN recall grows more slowly with each step.
  nlist and nprobe are measured offline, then confirmed by A/B test.
- Index sizing: sqrt(3B) ~ 54,772; FAISS guidance 4 to 16 x sqrt(N) = 220k-880k; production
  nlist = 1M is above that, so the centroid step (64M operations) costs ~33x the scan (1.92M), and
  the centroids need their own index (HNSW).
- Retrain and rebuild (core 3.3, corrected 2026-12-07): every retrain moves all embeddings, so a
  re-embed and an index rebuild (about 1 hour) ship with it. One cycle takes about 3 hours in the
  core workflow. The 6-12 hour cadence is a choice above that minimum. R02 #10 said the rebuild
  "sets the 6-hour floor"; that is superseded.
- Source needs (core 3.4, 3.6, 6.4): item-CF needs at least one watched video; content-based needs a
  query (a seed video, or signup context only, which is thin); TTNN is never dead but weak for new
  users and new videos.
- Core 3.7's "65% -> 70-75% on familiar categories" from hard negatives: say it is the effect on
  familiar categories, not the overall blended recall.
- Pre-ranking (core 3.8): 3B -> 5,000 -> 300 -> 50 -> 10. This system has no pre-ranking stage.

### Section 5 (core 4.x)
- Loss weights vs serving blend: see the table in part 2. Never present 0.5 / 0.3 / 0.2 as loss
  weights.
- pos_weight: a BCE parameter. Default negatives / positives = 49 at 2%. The softmax engagement head
  uses a per-class weight instead. Loss share is not gradient share (core 4.7 example: positives are
  9% of the batch and already give about 47% of the gradient). pos_weight inflates probabilities,
  so the head is recalibrated before the blend.
- Cross network: x_{l+1} = x_0 * (W_l x_l + b_l) + x_l. Six layers give interaction order up to 7.
  Rank 32: 115,200 parameters against 540,000 full rank.
- Composite label (core 4.4): positive = (click AND watch>30s) OR engagement. Negative = every other
  row, including a click watched under 30 s with no engagement (core 4.4 and 2.4, corrected 2026-12-07).

### Section 6 (core 5.x)
- Re-ranking selects 10 of 50 (see section 1).
- MMR: Carbonell and Goldstein, SIGIR 1998. The redundancy term is the max similarity to the
  already-selected items; core 5.2 explains max vs mean. Greedy selection is an approximation.
- Intra-list similarity 0.51 and 0.45 come from different scenarios. Do not present them as one
  measurement before and after.
- The RAG case in core 5.2: 6 of the 10 chunks only repeat passages already among the other 4,
  so the model receives 4 distinct facts. Core said "6 are near-duplicates", which would leave 5.
- Never claim what named companies run. Core once said MMR "works across Netflix, YouTube, TikTok".

### Section 7 (core 6.1, 6.2, 4.8)
- Core 6.1 has had the most defects. Recompute every metric example before using it. Settled
  values include: AP 0.8333 in the precision example; one model with ROC-AUC 0.891 and PR-AUC 0.261.
- PR-AUC of a random model equals the prevalence (R01 #6).
- Multiple comparisons: 10 metrics at 5% each give P(at least one false positive) = 40%;
  Bonferroni alpha = 0.005.
- Confounding: a marketing campaign during a user-randomized test is not a confounder; splits by
  time or place create confounders.
- Novelty effect peaks on day 2-3; the test runs 2 weeks.
- Offline: small variance, large bias. Online: no bias, and variance is the limit (R01 #21).

### Section 8 (core 6.3, 6.5, 6.6)
- Latency: see part 2.
- Quantization: 25ms saved for nDCG 0.72 -> 0.71. In-memory FAISS: 10ms.
- Caching: core gives no savings percentage (an earlier figure was withdrawn because it was
  assumed). Hit rate: typical 92%, target 90%+, alert below 85%. The cold-cache example (95% hit
  rate, 20x slow-path load) and the Q133 approval case (20ms, 1%) are labelled examples, not
  measurements.
- Core 6.6 was audited before teaching, and six findings are recorded in `weakness/06`. Read them
  before writing 8.4 - 8.8.
- Retraining: retrieval every 6-12 hours with its rebuild (see section 4), ranking weekly,
  re-ranking config only.

### Section 9 (core 7.x)
- Recall numbers in 7.2 (45%, 65%, 75%) are blended Recall@100 by segment: new users 45%, overall
  65%, warm users 75%. Label each one.
- The 7.x checkpoints were skipped, so these modules were never tested against the reader.
- The back-to-school drift example: core 2.5 puts the shift on Aug 26-31 (the validation and test
  windows). R01 #11 and outline-F (9.3.4, 9.4.1) say September. Both describe the same season.
  When you give dates, use core 2.5's.

### Section 10 (core 8.x)
- Core 8.1 is a locked draft: the transformer design is settled, the implementation is deferred.
  Section 8 of core was never taught or checkpointed. Teach what core states, and mark open design
  points as open.
