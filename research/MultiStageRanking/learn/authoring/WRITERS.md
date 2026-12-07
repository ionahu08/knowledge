# Writer assignments and known issues

Every writer reads `GUIDE.md` first. This file adds two things: who writes which file, so that
cross-references and boundaries are clear, and the known issues in each part of the sources. A known
issue is a place where a past version of `core/`, `qa/` or `review/` was wrong, or where two numbers
look alike and mean different things. Teach the correct version. Where it helps the reader, a short
`> FIXED:` callout says what the old version claimed.

## 1. Who writes what

Each page is one HTML file. A page built from several markdown files shows them in name order.
Only the first file of a page starts with the `# N Title` line, the lede and "How this section fits".

| File | Topics | Outline | Main core sources |
|---|---|---|---|
| `01-problem-and-system-shape.md` | 1.1 - 1.4 | A | 1.1 |
| `02a-learning-foundations.md` | 2.1 - 2.2 (2.2.6 is already written) | A | 1.2, 1.3 |
| `02b-learning-foundations.md` | 2.3 | A | 1.4 |
| `03-data-and-features.md` | 3.1 - 3.5 | A | 2.1 - 2.6 |
| `04a-retrieval-stage.md` | 4.1 - 4.4 | B | 3.1, 3.2, 3.3, 3.4, 3.7 |
| `04b-retrieval-stage.md` | 4.5 - 4.6 | B | 3.3, 3.5, 6.4 |
| `04c-retrieval-stage.md` | 4.7 - 4.11 | B | 3.2 - 3.8, 6.4 |
| `05a-ranking-stage.md` | 5.1 - 5.3 | C | 4.1, 4.2, 4.4, 4.5, 4.6 |
| `05b-ranking-stage.md` | 5.4 - 5.6 | C | 4.3, 4.5, 4.6, 4.7 |
| `06a-re-ranking-stage.md` | 6.1 - 6.4 | D | 5.1, 5.2, 5.3 |
| `06b-re-ranking-stage.md` | 6.5 - 6.8 | D | 5.1, 5.2, 5.3 |
| `07a-evaluation.md` | 7.1 - 7.4 | E | 6.1, 6.2, 4.8 |
| `07b-evaluation.md` | 7.5 - 7.7 | E | 6.1, 6.2, 4.8 |
| `07c-evaluation.md` | 7.8 - 7.10 | E | 6.2, 4.8 |
| `08a-production-and-deployment.md` | 8.1 - 8.3 | F | 6.3, 6.5 |
| `08b-production-and-deployment.md` | 8.4 - 8.8 | F | 6.3, 6.6, 7.2 |
| `09-design-choices-and-lessons.md` | 9.1 - 9.6 | F | 7.1, 7.2 |
| `10a-advanced-topics.md` | 10.1 - 10.2 | F | 8.1, 8.2 |
| `10b-advanced-topics.md` | 10.3 | F | 8.3 |

The outline gives each module its core modules in a `[core x.y]` tag. The qa and weakness files are
numbered like core sections: `qa/03-retrieval-stage.md` and `weakness/03-retrieval-stage.md` go with
core 3.x. The review files `review/R01-*.md` and `review/R02-*.md` start with a Contents table, and
every entry has a `**Core:**` line. Read every entry whose Core line names one of your core modules.

**Boundaries.** Teach only your own topics. When a topic needs a fact that another file teaches,
state the fact in one or two sentences and add "See N.M.K". Do not teach it a second time.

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

### Section 1 (core 1.1)
- Re-ranking selects 10 of 50. It never "reorders the top 10". That old claim was in four files.
- The diversity metrics this system uses depend only on which items are in the slate, so
  reordering a fixed 10 cannot change them.

### Section 2 (core 1.2, 1.3, 1.4)
- Topic 2.2.6 Temperature is written: it is `example.md` from `### 2.2.6 Temperature` up to its
  source line. Copy it into `02a` at its place unchanged. Its four "What to remember" bullets go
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
  10% of the batch and already give about 50% of the gradient). pos_weight inflates probabilities,
  so the head is recalibrated before the blend.
- Cross network: x_{l+1} = x_0 * (W_l x_l + b_l) + x_l. Six layers give interaction order up to 7.
  Rank 32: 115,200 parameters against 540,000 full rank.
- Composite label (core 4.4): positive = (click AND watch>30s) OR engagement. Core is unclear about
  clicks with watch under 30s. Do not invent a rule; report it.

### Section 6 (core 5.x)
- Re-ranking selects 10 of 50 (see section 1).
- MMR: Carbonell and Goldstein, SIGIR 1998. The redundancy term is the max similarity to the
  already-selected items; core 5.2 explains max vs mean. Greedy selection is an approximation.
- Intra-list similarity 0.51 and 0.45 come from different scenarios. Do not present them as one
  measurement before and after.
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

### Section 10 (core 8.x)
- Core 8.1 is a locked draft: the transformer design is settled, the implementation is deferred.
  Section 8 of core was never taught or checkpointed. Teach what core states, and mark open design
  points as open.
