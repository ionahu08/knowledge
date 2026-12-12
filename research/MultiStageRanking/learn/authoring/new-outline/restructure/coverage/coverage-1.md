# Coverage check 1: the reference framework (R02 #44 and #45)

Source: the user's reference framework, quoted verbatim in M/review/R02-review-2026-09-21.md entry 44
(the full text is there, so the transcript was not needed), plus the entry 45 request on data collection
and the collection window. Checked 2026-12-11 against M/core/ and M/learn/md/ as they are now.
Each core cell was confirmed by reading the section, not by a word match.

Notes status: taught = the topic has notes; stub = the home topic is "Not in the notes yet"; absent = no topic.

## Table

| # | Point | core | notes |
|---|---|---|---|
| 1 | Nearby places (location-based) recommendation as a domain | missing: no location domain anywhere; A6.8 cross-domain covers search, jobs, news, e-commerce, dating only | absent |
| 2 | Recommendation system for ads | partly: A1.2 (pCTR x pCVR x bid, eCPM), A6.6 (reserved ad slot), A5.3 (GBDT+LR), A7.2 (one auction row) | stub (A1.2.3); ad slot taught in A6.6.2 |
| 3 | Ranking model for value optimization (expected value per impression) | covered: A1.2 CTR vs CVR, and Optimizing for Value | stub (A1.2.3) |
| 4 | Get a working baseline first | covered: A1.4 | stub (A1.4.1) |
| 5 | Clarifying questions as the first step | covered: A1.1 Clarifying Questions Before Any Design | stub (A1.1.1) |
| 6 | Clarify ads functionality | partly: A1.1 names ad slots only as a reason for re-ranking; no question about ads | stub (A1.1.1) |
| 7 | Clarify baseline functionality (what exists today) | covered: A1.1 question 7 | stub (A1.1.1) |
| 8 | Clarify the users (who, which surface, segments) | covered: A1.1 question 1; User Segments, Markets and Surfaces | stub (A1.1.1, A1.1.2) |
| 9 | DAU and MAU | covered: A1.1 question 2 (what each decides) | stub (A1.1.1) |
| 10 | Objective and metrics as a clarifying question | covered: A1.1 question 4; A1.2 Business Objectives & Metrics | taught (A1.2.1, A1.2.2) |
| 11 | Catalog size (number of places / items) | covered: A1.1 question 3; A1.3 The Scale Problem | taught (A1.3.1) |
| 12 | Candidate set size per stage | covered: A1.3; A4.1 Choosing K | taught (A1.3.2, A1.3.3); A4.1.3 stub |
| 13 | Scale (traffic, data volume) | covered: A1.1 question 6; A1.3 Back-of-Envelope Sizing | taught (A1.3.1); A1.3.6 stub |
| 14 | Latency budget | covered: A1.1 question 5; A1.3; A8.1 | taught (A1.3.2, A8.1.3) |
| 15 | Which stages are needed, and when | covered: A1.1 Deciding the stages; A4.9 pre-ranking | taught (A1.3.2); the decision rule is in stub A1.1.1 |
| 16 | Labels that measure the objective | covered: A1.2; A2.2 Why Different Labels Per Stage | taught (A1.2.2, A2.2.1) |
| 17 | Ground truth vs proxy labels | covered: A1.2 Signals and goals; A2.2 Human Labels; A7.10 (primary metric is a proxy) | taught (A1.2.2); A2.2.7 stub |
| 18 | Feedback loop | covered: A2.4 The Feedback Loop Trap | taught (A2.4.2) |
| 19 | Imbalanced data | covered: A2.3 | taught (A2.3.1, A2.3.3) |
| 20 | Delayed labels | covered: A2.1 Feedback Delay; A1.2 delayed conversions; A8.5 | taught (A2.1.4) |
| 21 | Data leakage | covered: A2.6 | taught (A2.6.3, A2.6.4) |
| 22 | CTR vs CVR trade-off | covered: A1.2 (CTCVR, selection bias, ESMM, delayed conversions) | stub (A1.2.3) |
| 23 | Objective function (loss) matched to the label | covered: A5.4; A4.4; A5.2 LTR losses | taught (A5.4.2, A4.4.2); A5.2.3 stub |
| 24 | Data collection: what to log, how labels are joined | covered: A2.1 Data Collection; Feature logging at serving | stub (A2.1.3) |
| 25 | Identify key data needs before modeling | covered: A2.1 Data Collection item 1; A1.1 question 7 | stub (A2.1.3) |
| 26 | Collection window (R02 #45) | covered: A2.1 The collection window (six rules) | taught (A2.1.4) |
| 27 | Calibration of predictions | covered: A7.5; A5.5; A2.3 What pos_weight costs | taught (A5.5.2); A7.5 stub |
| 28 | Interpretation of predictions | covered: A7.5 (score as probability); A5.2 (pairwise scores are not probabilities); A3.1 Measuring Feature Importance | absent: A3.1.2 teaches the tiers, not the measurement methods |
| 29 | User features | covered: A3.1 Three Feature Categories | taught (A3.1.2) |
| 30 | Item features | covered: A3.1 | taught (A3.1.2) |
| 31 | Place features (location, distance, opening hours) | missing | absent |
| 32 | Behaviour / interaction features | covered: A3.1 user x item and real-time counters; A3.4 watch history | taught (A3.4); A3.1.3, A3.1.5 stub |
| 33 | Positive and negative label strategy | covered: A2.2 Defining Positives and Explicit Negatives; A2.3 ranking negatives; A4.5 retrieval negatives | taught (A2.2.4, A4.5); A2.2.3 and A2.3.2 stub |
| 34 | Embedding techniques | covered: A3.2; A4.3 | taught (A3.2.2, A3.2.3, A4.3.2) |
| 35 | One-hot encoding (vs embeddings) | covered: A3.2 One-Hot Encoding vs Embeddings | stub (A3.2.1) |
| 36 | Pre-trained encoders for text, image, video | covered: A3.5 | taught (A3.5.1-A3.5.6); A3.5.7 video stub |
| 37 | Concrete features | covered: A3.1 feature lists and tiers | taught (A3.1.2) |
| 38 | Freshness features | covered: A3.1 Freshness Features | stub (A3.1.4) |
| 39 | Missing data | covered: A3.3 Missing Feature Values | stub (A3.3.4) |
| 40 | Cold start | covered: A4.8 | taught (A4.8.1-A4.8.4) |
| 41 | Training-serving consistency | covered: A2.6 Preventing Training-Serving Skew | taught (A2.6.5) |
| 42 | Baseline, then added model complexity | covered: A1.4; A5.3 Model Families; Strategy 4 | stub (A1.4.1, A5.3.1); A5.3.10 taught |
| 43 | Ranking architecture | covered: A5.3 | taught (A5.3.3-A5.3.10) |
| 44 | Multi-stage design | covered: A1.3; A9.1 | taught (A1.3); A9.1 stub |
| 45 | Justifying trade-offs | covered: A5.3 DCNv2 vs Alternatives; A9.2 | taught (A5.3.10); A9.2 stub |
| 46 | Wide and Deep | covered: A5.3 Wide and Deep, and How DCNv2 Differs | stub (A5.3.2) |
| 47 | Retrieval models | covered: A4.2-A4.9 | taught (A4.2-A4.9) |
| 48 | Offline metrics | covered: A7.3-A7.6 | taught (A7.3.2, A7.3.3, A6.4); A7.3.4-A7.6 stub |
| 49 | Online metrics (CTR, CVR, engagement) vs offline | covered: A7.1; A7.8 Metrics Strategy; A7.11 | taught (A7.1.2, A7.1.3, A7.11.2) |
| 50 | Staged rollout | covered: A8.4 Rollout Strategy; Shadow Mode | stub (A8.4.3) |
| 51 | Guardrail metrics | covered: A7.8; A1.2 | taught (A1.2.2, A5.5.4); A7.8.3 stub |
| 52 | Rollback | covered: A8.4 | taught (A8.4.1 rollback plan); A8.4.3 stub |
| 53 | A/B test | covered: A7.8-A7.10; B2 | taught (A5.5.4, A6.5.1); A7.8-A7.10 and B2 stub |

Out of scope: "Use AI to draw diagram" (presentation advice); "No need to do ML infra" (a scope note, not a point).

## Partly covered or missing in core

- #1 Nearby places: missing. No location-based recommendation anywhere in core: no geo-filtered retrieval, no distance in the score, no check-in or visit labels. A6.8 lists other domains and leaves this one out.
- #31 Place features: missing. No distance to user, location, opening hours, rating or price level as features.
- #2 Ads recommendation system: partly. Core has the ranking formula (pCTR x pCVR x bid, eCPM), the reserved ad slot and GBDT+LR. Missing: the auction (how the bid and pCTR set the winner and the price), budget pacing, advertiser-side objectives, and the trade-off between ad load and organic engagement.
- #6 Ads functionality as a clarifying question: partly. A1.1 has no question on whether and how ads appear; ad slots appear only as a reason re-ranking is needed.

## Counts

- Points: 53 (2 out of scope, not counted)
- Core: covered 49, partly 2, missing 2
- Notes: taught 33, stub 17, absent 3
- Covered in core but not taught in the notes: 15 stub only (#3, 4, 5, 7, 8, 9, 22, 24, 25, 35, 38, 39, 42, 46, 50), 1 absent (#28)
