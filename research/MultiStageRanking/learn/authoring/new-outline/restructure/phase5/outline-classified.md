# outline: classification of the 199 unmatched old outline lines

Input: OUT/outline-missing.json. Old = learn/authoring/outline-A..F.md at 6172e76. New = learn/authoring/new-outline/A1.md..B2.md (working tree). Line numbers are file:line in those files.

## Counts

- FIXED: 28
- KEPT: 59
- REWRITTEN-BY-DESIGN: 112
- LOST: 0

## LOST

None. Every fact, number, example and question in the 199 lines is in the new outline, or was replaced by a dated correction.

## Side findings (not losses)

1. Core still holds the claim that the outline replaced in item 184. core/A5-ranking/A5.2-multitask-structure-and-task-conflict.md:312 says 'Why not: Business has multiple signals (CTR, watch, engagement); LTR assumes single ranking metric', with no Fixed note. The outline (A5.md:77) tags the replacement FIXED(R02 #48), and core's own new section (A5.2 line 337-339, added 2026-12-11) gives the real reason. Core holds both reasons.
2. The new outline contradicts itself on LTR. A5.md:75 'It optimizes the ranking objective (the ranking metric, e.g. nDCG) directly' (kept from old 2.3.1/9.2.2) vs A5.md:85 'None optimizes nDCG directly'. Core has the same pair: A5.2 lines 296/305 vs line 320.
3. Items 56, 63 and 197 carry FIXED(R02 #48) tags in the outline, but the core notes behind them are dated 2026-12-07 (Clarified/Corrected), not 2026-12-11.
4. Ledger numbers are Phase 2 (intermediate) numbers; MAP-restructure.json maps them to the final ones. Ledger claims SLOT-BN and SLOT-SETTINGS resolve to A5.3.9 and A5.4.8. Every ledger claim used below was checked against the new outline.

## All lines

Format: N. [old file:line] CLASS - where / why. Then the old text.

1. [outline-A.md:5] REWRITTEN-BY-DESIGN - old section-1 module 1.1 question; A1.3 module question (A1.md:112) and A1.3.1 body (A1.md:114-122) teach it
   OLD: > Why can the system not simply score every video for every user?
2. [outline-A.md:44] REWRITTEN-BY-DESIGN - topic heading renamed: A5.2.1 'One model, three heads' (A5.md:48); body kept A5.md:56,60
   OLD: ### 1.2.3 Why one model for three signals
3. [outline-A.md:50] REWRITTEN-BY-DESIGN - old module 1.3 question; A1.3 module question (A1.md:112); A1.3.2 body
   OLD: > Given the scale and the objectives, how is the work split into stages?
4. [outline-A.md:70] REWRITTEN-BY-DESIGN - topic heading; 1.3.3 split: CF principle -> A4.2.1 (A4.md:49-50), sources -> A4.7.1 (A4.md:421-425)
   OLD: ### 1.3.3 Retrieval uses several sources, and CF is a principle, not a model
5. [outline-A.md:71] REWRITTEN-BY-DESIGN - topic question; same split as item 4; A4.2.1 question A4.md:48 covers 'how does CF relate to two-tower'
   OLD: > Where do retrieval candidates come from, and how does CF relate to two-tower?
6. [outline-A.md:75] KEPT - A4.md:424-425 (split in two, M2 ledger)
   OLD: - Two-tower alone reaches about 50% recall on average; all sources blended reach about 65% on average and 75% for warm users.
7. [outline-A.md:78] KEPT - A4.md:98 (simple, proven) and A4.md:100 (full retrain/refactorizing, no side features)
   OLD: - Matrix factorization is simple and proven, but cannot use side features and needs a full retrain to embed new users or items.
8. [outline-A.md:79] KEPT - A4.md:121 (more complex), A4.md:118 (parallel on GPUs), A4.md:117 (real-time features)
   OLD: - TTNN is more complex, trains in parallel on GPUs, and handles real-time features.
9. [outline-A.md:81] REWRITTEN-BY-DESIGN - pointer dropped as self-reference (FINAL-LEDGER [A4]); sources and cold start are A4.7 and A4.8 of the same section
   OLD: - Full treatment of sources and cold start: See 4.6 and 4.8 (core 3.x, 6.4).
10. [outline-A.md:94] REWRITTEN-BY-DESIGN - 'Group A' topic heading dissolved; the three groups are named in A7.1.3 (A7.md:31), group A body in A7.2.2
   OLD: ### 1.4.2 Group A: the offline test measures the wrong thing
11. [outline-A.md:95] REWRITTEN-BY-DESIGN - topic question; see item 10
   OLD: > Which reasons make the offline score itself misleading?
12. [outline-A.md:99] KEPT - A7.md:85 (widened list)
   OLD: - The same pattern: web search (page 2), ads (auction losers), credit scoring (rejected applicants).
13. [outline-A.md:100] FIXED - core A2.4 'Fixed 2026-12-11: gave absolute rates of 50% / 30% / 10%' (R02 #48); new A2.md:224 relative 1.0/0.6/0.2, 5x kept; 'position ignored' kept A2.md:226; fix kept as IPW by position A2.md:227
   OLD: - Position ignored: the same video gets about 50% clicks at position 1 and about 10% at position 10, a 5x spread; fixed with propensity weighting. See 3.4.1.
14. [outline-A.md:104] REWRITTEN-BY-DESIGN - 'Group B' topic heading dissolved; feedback loop body in A2.4.2 (A2.md:241), named in A7.md:31
   OLD: ### 1.4.3 Group B: the world changes after the model ships
15. [outline-A.md:105] REWRITTEN-BY-DESIGN - topic question; 'offline AUC rises' kept A2.md:249; drift and label delay in A2.5 / A2.1.4
   OLD: > How can offline AUC rise while the platform gets worse, and what else changes once the model is live?
16. [outline-A.md:113] KEPT - split over A2.5.1-A2.5.3: A2.md:295 (definition), A2.md:298 + 316 + slow/fast checks (detection), A2.md:325 (handling)
   OLD: - Temporal drift: user interests, item popularity and the data change over time. Detect by kind (concept drift: recent accuracy drops, inputs stable; feature drift: feature histograms, PSI, no labels needed; base-rate drift: actual vs mean predicted rate). Handle it with time-aware features, freshness and trending scores, recency-weighted training, sequence models, frequent retraining or online learning, and recalibration when only the base rate moved.
17. [outline-A.md:116] REWRITTEN-BY-DESIGN - 'Group C' topic heading dissolved; body in A2.6.3/A2.6.5/A2.6.6, named in A7.md:31
   OLD: ### 1.4.4 Group C: the training data was not like serving
18. [outline-A.md:117] REWRITTEN-BY-DESIGN - topic question; see item 17
   OLD: > Which reasons come from training data that does not match serving?
19. [outline-A.md:118] KEPT - A2.md:377 (AUC 0.92 vs 0.65), A2.md:346 (temporal split), A2.6.4 point-in-time (A2.md:379-383)
   OLD: - Feature leakage: a training feature uses data from after the row's timestamp (AUC 0.92 offline, 0.65 in production). Fix with a temporal split and point-in-time features. See 3.5.
20. [outline-A.md:131] REWRITTEN-BY-DESIGN - old section 2 heading; section dissolved into B1, A4.3-A4.5, A5.2 by design (REORG-PLAN 0/2a)
   OLD: # 2 Learning foundations
21. [outline-A.md:132] REWRITTEN-BY-DESIGN - old section 2 question; see item 20; B1 question B1.md:2
   OLD: > The funnel needs trained models; what training machinery do retrieval and ranking both rely on?
22. [outline-A.md:134] REWRITTEN-BY-DESIGN - old module 2.1 heading; now B1.1-B1.6 (B1.md:4)
   OLD: ## 2.1 Neural network training basics [core 1.2]
23. [outline-A.md:135] REWRITTEN-BY-DESIGN - old module 2.1 question; B1 section question B1.md:2 and B1.1 question B1.md:5
   OLD: > What are the parts of a training loop, and what goes wrong in each?
24. [outline-A.md:148] KEPT - B1.md:52 (dead neuron) and B1.md:55 (LeakyReLU 0.01 slope)
   OLD: - Dying ReLU is ReLU's failure: neurons stuck at 0 when x < 0 stop learning; LeakyReLU fixes it with a 0.01 slope for x < 0.
25. [outline-A.md:205] REWRITTEN-BY-DESIGN - old module 2.2 heading; now A4.4 'Training the two-tower model: InfoNCE' (A4.md:176)
   OLD: ## 2.2 Contrastive learning for retrieval [core 1.3]
26. [outline-A.md:251] REWRITTEN-BY-DESIGN - topic heading; now A4.5.4 'Hard negative mechanics' (A4.md:301)
   OLD: ### 2.2.5 Hard negatives inside InfoNCE
27. [outline-A.md:252] REWRITTEN-BY-DESIGN - topic question; A4.5.4 question A4.md:302 lists the mechanics
   OLD: > How are mined hard negatives added to InfoNCE? Answered where they are used, in retrieval training.
28. [outline-A.md:253] KEPT - A4.md:304 FIXED(R02 #14) bullet holds the same claim; mechanics follow in A4.5.4-A4.5.6
   OLD: - Mined hard negatives are extra terms in the InfoNCE denominator, next to the in-batch negatives. The full mechanics (shared mining, rank band, no logQ, temperature) are in 4.4.3.
29. [outline-A.md:276] REWRITTEN-BY-DESIGN - topic heading; now A4.8.2 'What a weak embedding for a new item means' (A4.md:497)
   OLD: ### 2.2.8 Embeddings for new items
30. [outline-A.md:277] REWRITTEN-BY-DESIGN - topic question; A4.8.2 question; body A4.md:499-514 keeps the content
   OLD: > How good is the embedding of an item with little or no history?
31. [outline-A.md:283] REWRITTEN-BY-DESIGN - old module 2.3 heading; now A5.2 (A5.md:45)
   OLD: ## 2.3 Multi-task learning and signal combination [core 1.4]
32. [outline-A.md:284] REWRITTEN-BY-DESIGN - old module 2.3 question; A5.2 question A5.md:46
   OLD: > How does one model learn from the three signals of 1.2 at once?
33. [outline-A.md:286] REWRITTEN-BY-DESIGN - topic heading; merged into A5.2.2 'Alternatives to multi-task heads' (A5.md:63)
   OLD: ### 2.3.1 The combination problem and three approaches
34. [outline-A.md:287] REWRITTEN-BY-DESIGN - topic question; A5.2.2 question A5.md:64
   OLD: > What are the ways to turn three signals into one model?
35. [outline-A.md:288] FIXED - core A5.2 'Fixed 2026-12-11: the table gave CTR "50%+", watch "30% of impressions" and engagement "2-5%"' (R02 #48); new A5.md:50
   OLD: - Training-set rates: CTR 50%+, watch 30% of impressions (60% of clicks), engagement 2-5%.
36. [outline-A.md:289] KEPT - A5.md:54
   OLD: - Approach 1, multi-task learning: separate heads with explicit loss weights.
37. [outline-A.md:290] KEPT - A5.md:65
   OLD: - Approach 2, composite label: one binary label from domain logic, positive = (click AND watch > 30s) OR engagement.
38. [outline-A.md:291] KEPT - A5.md:70
   OLD: - Approach 3, ensemble at inference: a weighted combination of separately predicted probabilities.
39. [outline-A.md:292] KEPT - A5.md:57 (per-task metrics, conflicts early), A5.md:58 (weights tuned), A5.md:61 (complexity, hyperparameters)
   OLD: - Multi-task shows per-task metrics, so conflicts are visible early, and its weights can be tuned; its cost is more complexity and more hyperparameters.
40. [outline-A.md:293] KEPT - A5.md:66 (simple, domain logic), A5.md:68 (hides per-task metrics), A5.md:69 (relabel and retrain)
   OLD: - A composite label is simpler and embeds domain logic, but it hides task-level metrics, so conflicts cannot be seen, and changing it needs relabelling and retraining.
41. [outline-A.md:294] KEPT - A5.md:79 (pointer to 3.2.2 dropped: merged into this topic)
   OLD: - The production choice is multi-task. See 3.2.2 for the label side.
42. [outline-A.md:312] REWRITTEN-BY-DESIGN - topic question; now A5.4.4 question A5.md:322; 'which layer owns rare positives' answered by A5.md:331-333 and A2.3.1
   OLD: > How are task loss weights set, and which layer owns rare positives?
43. [outline-A.md:314] KEPT - A5.md:327
   OLD: - Inverse-frequency weighting sets weight = 1 / positive_rate: CTR 2.0, watch 3.3, engagement 50.0.
44. [outline-A.md:319] KEPT - A5.md:331-333 (pointer renumbered to A2.3.1)
   OLD: - FIXED(R02 #20) Use one correction, never both. The running example uses inverse-frequency task weights 2.0 / 3.3 / 50.0 with no pos_weight. The alternative is pos_weight inside each head plus task weights that state priority only. See 5.4.3 (core 4.7).
45. [outline-A.md:325] KEPT - A5.md:338
   OLD: - One task oscillating means that task's weight is wrong; all tasks oscillating means the learning rate is wrong.
46. [outline-A.md:344] REWRITTEN-BY-DESIGN - old section 3 heading; now A2 (training data) and A3 (features)
   OLD: # 3 Data and features
47. [outline-A.md:345] REWRITTEN-BY-DESIGN - old section 3 question; A2 question A2.md:2
   OLD: > The models of section 2 need training data; how are raw logs turned into features, labels and splits without bias or leakage?
48. [outline-A.md:372] FIXED - core A2.2 'Fixed 2026-12-11: said "accept this; ranking stage filters out low-quality clicks"' (R02 #48); new A2.md:90
   OLD: - Click labels are noisy (clickbait gets clicks), and retrieval accepts that, because ranking filters low-quality clicks.
49. [outline-A.md:376] REWRITTEN-BY-DESIGN - topic heading; 3.2.2 merged into A5.2.1/A5.2.2 (M3 ledger)
   OLD: ### 3.2.2 Multi-task heads vs composite label
50. [outline-A.md:377] REWRITTEN-BY-DESIGN - topic question; answered by A5.2.1 advantages and A5.2.2 composite-label bullets
   OLD: > Why keep separate task heads instead of one combined label?
51. [outline-A.md:379] KEPT - A5.md:57
   OLD: - Multi-task shows conflicts early, for example CTR up while watch down signals clickbait.
52. [outline-A.md:380] KEPT - A5.md:65 (one BCE head)
   OLD: - Composite: positive = (click AND watch > 30s) OR engagement, trained with one BCE head.
53. [outline-A.md:381] KEPT - A5.md:67 (loses information), A5.md:69 (locked at label time), A5.md:68 (hides per-task)
   OLD: - The composite loses information, is locked at label time, and hides per-task performance.
54. [outline-A.md:390] REWRITTEN-BY-DESIGN - topic heading; now A2.1.4 'Label delay and the collection window' (A2.md:49)
   OLD: ### 3.2.4 Feedback delay
55. [outline-A.md:391] REWRITTEN-BY-DESIGN - topic question; body A2.md:52 ('Labels arrive at different speeds') and A2.md:53-69
   OLD: > Why do labels arrive at different speeds, and what does that break?
56. [outline-A.md:393] FIXED - core A2.1 'Clarified 2026-12-07: said watch>30s "is known only when watching stops"', applied to the outline as FIXED(R02 #48); new A2.md:64
   OLD: - Watch time is known in 5-30 minutes, when watching stops.
57. [outline-A.md:400] KEPT - A8.5.2 question A8.md:288 ('Why run two training schedules at all, and what does each buy?')
   OLD: > Why run two retraining schedules, and what does each buy?
58. [outline-A.md:403] KEPT - A8.md:294
   OLD: - Offline runs are weekly, wait about 24 hours for complete labels, and train on click, watch time and engagement.
59. [outline-A.md:417] REWRITTEN-BY-DESIGN - old module 3.3 heading; now section A3 modules A3.1-A3.3
   OLD: ## 3.3 Features [core 2.2, 2.3]
60. [outline-A.md:444] REWRITTEN-BY-DESIGN - topic question of 3.3.4; split into A3.3.1-A3.3.3 with their own questions; A3.3 module question A3.md:118
   OLD: > How are numeric features scaled into a common range?
61. [outline-A.md:451] REWRITTEN-BY-DESIGN - topic heading; now A3.5.5 'Integration: projection and offline precompute' (A3.md:281)
   OLD: ### 3.3.5 Text and image encodings
62. [outline-A.md:452] REWRITTEN-BY-DESIGN - topic question; A3.5 module question A3.md:240
   OLD: > How are text and images turned into model inputs?
63. [outline-A.md:454] FIXED - correction 'This system uses CLIP, not BERT + ResNet-50' (core A3.5 Decision Record; core A3.2 'Corrected 2026-12-07: said 768 dims, BERT's size'), applied as FIXED(R02 #48) A3.md:284; ResNet-50 -> 2048 -> 64 kept as the alternative A3.md:285, 2048-dim A3.md:254
   OLD: - Image (thumbnail): ResNet-50 -> 2048-dim -> project to 64-dim -> normalize.
64. [outline-A.md:455] REWRITTEN-BY-DESIGN - pointer dropped as self-reference (FINAL-LEDGER [A3]); encoder choice now A3.5.2-A3.5.4 in the same module
   OLD: - Encoder choice (CLIP vs BERT vs ResNet) is in 10.2 (core 8.2).
65. [outline-A.md:463] KEPT - A2.md:227 (IPW by position) and A7.2.3
   OLD: - The fix is propensity weighting. See 7.2.3 (core 6.1).
66. [outline-A.md:468] KEPT - A2.md:250
   OLD: - The fix is exploration: show some items at random to collect unbiased data.
67. [outline-A.md:483] REWRITTEN-BY-DESIGN - old module 3.5 heading; now A2.6 (A2.md:340)
   OLD: ## 3.5 Splitting without leakage [core 2.6]
68. [outline-A.md:496] KEPT - A2.md:379-383 (A2.6.4)
   OLD: - Fix: compute every feature as of the row's own timestamp (point-in-time correctness); a nightly job joined by date is safe, one later run backfilled to every date leaks.
69. [outline-B.md:2] REWRITTEN-BY-DESIGN - old section 4 question; A4 question A4.md:2
   OLD: > How do we cut 3B videos down to about 100 candidates in about 50ms, using the learning foundations of section 2 and the data of section 3?
70. [outline-B.md:29] REWRITTEN-BY-DESIGN - old module 4.2 heading; content moved to A2.2.4 and A2.1.4 (M1 ledger)
   OLD: ## 4.2 Training data for retrieval [core 3.2, 3.3, 3.7]
71. [outline-B.md:30] REWRITTEN-BY-DESIGN - old module 4.2 question; A2.2.4 question A2.md:127
   OLD: > What counts as a positive and a negative for the two-tower model, before we look at the model itself?
72. [outline-B.md:32] REWRITTEN-BY-DESIGN - topic heading; now A2.2.4 'Retrieval positives and negatives' (A2.md:126); label timing in A2.1.4
   OLD: ### 4.2.1 Positives, negatives and label timing
73. [outline-B.md:43] REWRITTEN-BY-DESIGN - pointer dropped as self-reference (M1 ledger); labels and delay now in A2.1.4, A2.2
   OLD: - Labeling strategy and feedback delay in full: See 3.
74. [outline-B.md:70] REWRITTEN-BY-DESIGN - topic heading; 4.3.3 merged into A4.2.1 (A4.md:47); body kept A4.md:59-65
   OLD: ### 4.3.3 TTNN is an architecture, not a paradigm
75. [outline-B.md:71] REWRITTEN-BY-DESIGN - topic question; answered by A4.md:59-65
   OLD: > Is the two-tower model collaborative filtering, content-based, or both?
76. [outline-B.md:97] REWRITTEN-BY-DESIGN - old module 4.4 question; now A4.4 question (A4.md:177) and A4.5 question (A4.md:269)
   OLD: > How is the two-tower model trained, and which negatives should it learn from?
77. [outline-B.md:100] REWRITTEN-BY-DESIGN - topic question; loss in A4.4.2, temperature tuning in A4.4.6 (A4.md:236)
   OLD: > What loss trains the towers, and why does temperature need tuning here?
78. [outline-B.md:104] KEPT - A4.md:182 ('learns a ranking rule ... transfers to any item')
   OLD: - The model learns an ordering principle (positive above negative), which generalizes to unseen items.
79. [outline-B.md:109] REWRITTEN-BY-DESIGN - pointer dropped as self-reference (FINAL-LEDGER [A4]); InfoNCE is A4.4 of the same section
   OLD: - InfoNCE, in-batch negatives, logQ correction and batch size in full: See 2.
80. [outline-B.md:112] REWRITTEN-BY-DESIGN - topic question; A4.5.1 question A4.md:272
   OLD: > Beyond in-batch negatives, should retrieval also learn from hard negatives?
81. [outline-B.md:164] FIXED - core A4.6 'Fixed 2026-12-11: core named no coarse quantizer, so this part's flat-centroid cost, the "~40ms" latency ...' (R02 #48); new A4.md:364
   OLD: - nprobe = 1 gives about 30-50% recall at about 10ms, because a query near a group boundary has many true neighbors in the adjacent group, which is never opened.
82. [outline-B.md:165] FIXED - same core A4.6 correction; new A4.md:365 (50-70% ANN recall; 40ms is a budget, never measured)
   OLD: - Production nlist = 1M, nprobe = 10 gives 50-70% recall at about 40ms, which meets the 50ms budget.
83. [outline-B.md:222] KEPT - A8.md:281-282 (A8.5.1 ranking weekly, re-ranking config only)
   OLD: - Ranking retrains weekly and re-ranking changes config only: See 5 and 6.
84. [outline-B.md:225] REWRITTEN-BY-DESIGN - old module 4.6 question; A4.7 question A4.md:419
   OLD: > One two-tower model leaves whole user segments uncovered, so which other sources fill the gaps and how are they combined?
85. [outline-B.md:271] KEPT - A4.md:477
   OLD: - The configured blend is 0.35 TTNN + 0.15 item-CF + 0.25 content + 0.15 popularity + 0.10 social.
86. [outline-B.md:281] REWRITTEN-BY-DESIGN - old module 4.7 question; A4.2 question A4.md:45
   OLD: > Item-CF is one of the sources; why do some CF types scale and others do not?
87. [outline-B.md:316] REWRITTEN-BY-DESIGN - topic question; A4.2.4 question A4.md:96
   OLD: > Why did the two-tower model replace matrix factorization?
88. [outline-B.md:318] KEPT - A4.md:101
   OLD: - MF did not lose for lack of parallelism: ALS is parallel and ships in Spark MLlib and cuML.
89. [outline-B.md:334] REWRITTEN-BY-DESIGN - old module 4.8 heading; now A4.8 (A4.md:486)
   OLD: ## 4.8 Cold start [core 3.2, 3.6, 6.4]
90. [outline-B.md:344] KEPT - A4.md:439
   OLD: - With one interaction, item-CF comes alive, which is why it is the bridge out of cold start.
91. [outline-B.md:345] KEPT - A4.md:481-482
   OLD: - So blend weights must shift by segment, because a static 0.35 TTNN weight is wasted on a near-meaningless score.
92. [outline-B.md:395] REWRITTEN-BY-DESIGN - old module 4.10 heading; Recall@K moved to A7.3 (D5, M4 ledger)
   OLD: ## 4.10 Evaluating retrieval [core 3.5, 6.4]
93. [outline-B.md:399] REWRITTEN-BY-DESIGN - topic question; A7.3.2 question A7.md:107 (same question, reworded)
   OLD: > Which metric measures retrieval, and why is an overall number not enough?
94. [outline-B.md:400] KEPT - A7.md:108
   OLD: - Retrieval is measured by recall@K: the share of relevant items that appear in the top-K candidates (K = 100 here).
95. [outline-B.md:403] KEPT - A7.md:114
   OLD: - Blended recall by segment is about 75% warm, 65% regular, 45% new, and about 65% overall.
96. [outline-B.md:404] KEPT - A7.md:112 and A7.md:115
   OLD: - Overall recall is a traffic-weighted average, so a broken small segment can hide: 90% / 66% / 10% also gives 65% overall.
97. [outline-B.md:409] REWRITTEN-BY-DESIGN - pointer dropped as self-reference (FINAL-LEDGER [A7]); metrics now A7.3
   OLD: - Full offline metric treatment: See 7.
98. [outline-B.md:438] FIXED - core A4.10 'Fixed 2026-12-11: step 2 read "Recall jumps -> index", which every healthy index also shows' (R02 #48); new example A4.md:575
   OLD: - Example: Recall@100 falls from 65% to 52% after a retrain, and exact search on 1,000 users gives 64%, so the index is losing items.
99. [outline-C.md:1] REWRITTEN-BY-DESIGN - old section 5 heading; now A5 'Modeling: ranking'
   OLD: # 5 Ranking stage
100. [outline-C.md:2] REWRITTEN-BY-DESIGN - old section 5 question; A5 question A5.md:2
   OLD: > Retrieval hands over about 100 candidates chosen for recall; how does the ranker score them precisely enough to pick the best 50, and how are its several predictions turned into one order?
101. [outline-C.md:32] REWRITTEN-BY-DESIGN - old module 5.2 heading; now A5.2 and A5.4.4
   OLD: ## 5.2 Objectives: how to combine the signals [core 4.1, 4.2, 4.4]
102. [outline-C.md:33] REWRITTEN-BY-DESIGN - old module 5.2 question; A5.2 question A5.md:46; weights in A5.4.4
   OLD: > Given three signals, should the model learn one label or three heads, and how much should each head count during training?
103. [outline-C.md:36] REWRITTEN-BY-DESIGN - topic question; A5.2.1 question A5.md:49
   OLD: > How does one model learn all three signals while keeping them separate?
104. [outline-C.md:43] KEPT - A5.md:56 ('... rare engagement head reads (transfer)')
   OLD: - Advantage 3, transfer: the shared layers learn from all three signals, so the rare engagement head benefits from the CTR and watch signals.
105. [outline-C.md:64] REWRITTEN-BY-DESIGN - topic question; A5.4.4 question A5.md:322
   OLD: > With three heads, how much should each head count in the training loss?
106. [outline-C.md:65] KEPT - A5.md:327
   OLD: - Core sets loss weights by inverse frequency at the training-set positive rates 50% / 30% / 2%: w_CTR = 2.0, w_watch = 3.3, w_eng = 50.0.
107. [outline-C.md:117] KEPT - A5.md:176 (same line, with a FIXED(R02 #48) clause appended: counts are design choices)
   OLD: - Cross network: 6 layers, low-rank (rank 32), output 300 dims.
108. [outline-C.md:155] FIXED - core A5.3 'Fixed 2026-12-11: said "rank chosen by measurement ... 32 here", but no measurement exists' (R02 #48); new A5.md:218
   OLD: - The rank is chosen by measurement: raise r until the validation metric stops improving; 32 here.
109. [outline-C.md:189] KEPT - A5.md:254 (extended with review R02 entry 3)
   OLD: - WEAK BatchNorm keeps the differences between users, while LayerNorm can remove them.
110. [outline-C.md:202] KEPT - A5.md:268 (7-way, with FIXED(R02 #48) qualification) and A5.md:270 (hyperparameters, latency)
   OLD: - DCNv2's 6-layer cross reaches 7-way interactions, with more hyperparameters and slightly higher latency.
111. [outline-C.md:207] KEPT - A5.md:269 (O(d x r), 19.2k), A5.md:271 (production-scale, Wang et al.); multi-hop in A5.3.5
   OLD: - DCNv2's case: low-rank cross costs O(d x r) = 19.2k params per layer, captures multi-hop interactions, and was published with production-scale results (Wang et al. 2021).
112. [outline-C.md:209] REWRITTEN-BY-DESIGN - old module 5.4 heading; now A5.4 (A5.md:278), generic mechanics in B1 (D1)
   OLD: ## 5.4 Training the ranker [core 4.7, 4.6]
113. [outline-C.md:210] REWRITTEN-BY-DESIGN - old module 5.4 question; A5.4 question A5.md:279
   OLD: > With the architecture fixed, how does one batch go from raw features to updated weights, and which choices keep it stable?
114. [outline-C.md:218] KEPT - A5.md:287 (same claim, FIXED(R02 #48) clause appended)
   OLD: - A batch is a [256, 300] tensor.
115. [outline-C.md:232] REWRITTEN-BY-DESIGN - topic heading; topic moved to A2.3.1 'Imbalanced labels: pos_weight' (A2.md:173), same question and bullets
   OLD: ### 5.4.3 Class imbalance inside one head: pos_weight
116. [outline-C.md:248] FIXED - core A5.4 'Fixed 2026-12-11: the loss added "lambda x sum(W^2)"' (L2 term removed; AdamW weight decay); new A5.md:295
   OLD: - L_total = 2.0 x L_ctr + 3.3 x L_watch + 50.0 x L_eng + lambda x sum(W^2), using the core loss weights and L2 regularization.
117. [outline-C.md:255] REWRITTEN-BY-DESIGN - topic heading; 5.4.5 split: B1.2.2 (ReLU), B1.3 (vanishing), A5.4.8 (DCNv2 gradient flow)
   OLD: ### 5.4.5 Backward pass and gradient flow
118. [outline-C.md:256] REWRITTEN-BY-DESIGN - topic question; answered by A5.md:376-377 (gradient flow, DCNv2 avoids vanishing) and B1.3.1
   OLD: > How do gradients reach every layer, and why do they not vanish here?
119. [outline-C.md:258] KEPT - B1.md:50
   OLD: - ReLU passes gradient only where its input is positive, so a neuron's weights do not update for an example where it was inactive.
120. [outline-C.md:262] FIXED - core B1.3 and A5.6 'Fixed 2026-12-11: the range read as a universal healthy band' (R02 #48); new B1.md:86
   OLD: - Healthy gradient norms are in the 0.01-0.1 band.
121. [outline-C.md:264] REWRITTEN-BY-DESIGN - topic heading; optimizer choice now in A5.4.8 'The ranker's training settings' (D1), mechanics in B1.5
   OLD: ### 5.4.6 Optimizer: AdamW over SGD with momentum
122. [outline-C.md:265] REWRITTEN-BY-DESIGN - topic question; A5.4.8 question A5.md:374 and B1.5 question B1.md:141
   OLD: > Which optimizer updates the weights, and why AdamW for a recommender?
123. [outline-C.md:270] FIXED - core A5.4 'Fixed 2026-12-11: the table said a rare row "keeps up" under AdamW, and the ranker used AdamW everywhere' (R02 #48); new A5.md:379-381 (SGD half kept)
   OLD: - AdamW suits recommenders because rare ID embedding rows get gradients rarely; with SGD a rate tuned for frequent rows makes rare rows learn slowly.
124. [outline-C.md:271] FIXED - same core A5.4 correction (rare row keeps up); replaced by A5.md:380-381 (dense AdamW shrinks rare rows; row-wise Adagrad for embeddings)
   OLD: - Example: a rare creator's embedding updated once every 1,000 batches keeps up under AdamW.
125. [outline-C.md:279] FIXED - core A5.4 'Fixed 2026-12-11: the phases read epochs 0-10 for warm-up, 10-100 for decay' (R02 #48); new A5.md:384
   OLD: - The recommended schedule is warm-up then cosine decay: linear rise from 0 to max_lr over epochs 0-10, cosine decay to min_lr over epochs 10-100, then constant min_lr.
126. [outline-C.md:280] FIXED - core A5.4 'Fixed 2026-12-11: this recipe said "L2=0.001"' and B1.4 'said "ranking model uses L2=0.001"'; new A5.md:375 (AdamW weight_decay 0.001)
   OLD: - Baseline hyperparameters: lr = 0.001, batch = 256, lambda = 0.001.
127. [outline-C.md:284] REWRITTEN-BY-DESIGN - topic question; overfit/underfit bullets in A5.4.8 (A5.md:389-390), signature in B1.4.1 (B1.md:103)
   OLD: > How do you tell overfitting from underfitting and adjust capacity?
128. [outline-C.md:288] FIXED - same L2 -> AdamW weight decay correction as item 126; new A5.md:375
   OLD: - Baseline: 300 -> 1024 -> 512 -> 256 -> 128, ReLU, L2 = 0.001.
129. [outline-C.md:353] REWRITTEN-BY-DESIGN - pointer dropped as self-reference (FINAL-LEDGER [A8]); the 100ms budget moved into A8.1.3 (A8.md:33-37)
   OLD: - Full production latency treatment is in section 8.
130. [outline-C.md:356] REWRITTEN-BY-DESIGN - old module 5.6 question; A5.6 question A5.md:458 (latency moved to A8.2.3)
   OLD: > When ranking quality or latency degrades, how do you find which part is responsible?
131. [outline-C.md:369] FIXED - core A5.6 'Fixed 2026-12-11: said "should be 0.01-0.1"' (R02 #48); new A5.md:462
   OLD: - First check gradient norms (should be 0.01-0.1) and the dead-neuron rate.
132. [outline-C.md:378] KEPT - A8.md:97 (A8.2.3 question, extended)
   OLD: > The ranker is too slow: what do you cut?
133. [outline-C.md:382] FIXED - core A8.2 'Fixed 2026-12-11: said "63% latency reduction, <0.5% performance loss"' (R02 #48); new A8.md:100
   OLD: - Example: cutting the deep network from 1M to 400k parameters gave a 63% latency reduction with under 0.5% performance loss.
134. [outline-C.md:384] REWRITTEN-BY-DESIGN - topic heading; merged into A8.4.1 'Release checklist' (A8.md:222) and A8.4.4
   OLD: ### 5.6.4 Production checklist
135. [outline-C.md:385] REWRITTEN-BY-DESIGN - topic question; A8.4.1 question A8.md:223
   OLD: > What must be checked before, during and after shipping a ranker?
136. [outline-C.md:390] KEPT - A8.md:273
   OLD: - Production: alert above 120ms, monitor CTR, watch time and engagement, retrain the ranker weekly (section 8), keep a rollback plan.
137. [outline-D.md:2] REWRITTEN-BY-DESIGN - old section 6 question; A6 question A6.md:2
   OLD: > Ranking has scored each candidate on its own; this section asks what is still wrong with the list as a whole, and how a final stage fixes it.
138. [outline-D.md:163] REWRITTEN-BY-DESIGN - old module 6.4 question; A6.7 question A6.md:333; symptom kept A6.md:337
   OLD: > MMR is shipped but the slates still look repetitive: how do you find out why?
139. [outline-E.md:2] REWRITTEN-BY-DESIGN - old section 7 question; A7 question
   OLD: > How do we know a retrieval, ranking or re-ranking model is better, now that sections 4-6 have built all three stages?
140. [outline-E.md:4] REWRITTEN-BY-DESIGN - old module 7.1 heading; now A7.1 'Why offline good does not mean online good'; terms topic A7.1.1 kept
   OLD: ## 7.1 What evaluation is for [core 6.1, 6.2, 4.8]
141. [outline-E.md:5] REWRITTEN-BY-DESIGN - old module 7.1 question; A7.1.1 'Offline, online, production: the terms' (A7.md:7) covers it
   OLD: > Before any metric: what do "offline" and "online" mean, and which question can each one answer?
142. [outline-E.md:29] REWRITTEN-BY-DESIGN - old module 7.2 heading; now A7.2 'The offline eval set and missing labels' (A7.md:46)
   OLD: ## 7.2 Building the offline eval set and the missing-label problem [core 6.1]
143. [outline-E.md:284] REWRITTEN-BY-DESIGN - topic question of 7.6.3; topic merged into A2.6 (M1 ledger); A2.6.1 question A2.md:344
   OLD: > Production predicts the future, so the eval set must too, in its rows and in its features.
144. [outline-E.md:287] KEPT - A2.md:372
   OLD: - Splitting the rows is not enough, because features can be computed across the boundary.
145. [outline-E.md:288] KEPT - A2.md:373
   OLD: - A video's total view count computed after the boundary contains test-period clicks (an Aug 3 row shows 5 million views instead of 2,000).
146. [outline-E.md:290] KEPT - A2.md:376
   OLD: - An item embedding retrained on the full range has seen the test interactions.
147. [outline-E.md:296] FIXED - core A2.6 'Fixed 2026-12-11: justified the gap with a "watched to completion" label'; new A2.md:348
   OLD: - Leave a gap where labels are delayed, because a "watched to completion" label takes 24 hours to finalize, so a test period starting the instant training ends reads labels still settling.
148. [outline-E.md:323] REWRITTEN-BY-DESIGN - old module 7.7 heading; now part of A7.8 (A7.md:359)
   OLD: ## 7.7 Why online testing is required [core 6.2, 4.8]
149. [outline-E.md:324] REWRITTEN-BY-DESIGN - old module 7.7 question; A7.8 question A7.md:360
   OLD: > Offline evaluation cannot remove its bias, so the model must be shown to real users; what does that change?
150. [outline-E.md:346] KEPT - A7.md:34
   OLD: - The answer is an A/B test with real users over 1-2 weeks.
151. [outline-E.md:410] FIXED - core A8.4 'Clarified 2026-12-11: the schedule was given for every launch' and 'Fixed 2026-12-11: the list ran canary -> gradual rollout to 100% -> A/B test' (R02 #48); replaced by A7.md:420 and A8.md:244-257
   OLD: - Core 4.8 now uses the same experiment schedule; its 1% -> 10% -> 50% -> 100% sequence is the launch rollout after a ship decision, a separate thing (see 7.10.4).
152. [outline-E.md:511] REWRITTEN-BY-DESIGN - topic question; A8.4.4 question A8.md:269
   OLD: > After a ship decision, how the change reaches everyone and how it is watched.
153. [outline-E.md:512] FIXED - core A8.4 'Clarified 2026-12-11: the schedule was given for every launch'; new A8.md:257 (only when the shipped build differs)
   OLD: - Gradual rollout: day 0 1% canary (1 hour monitoring), day 1 10% (24h), day 2 50% (24h), day 3+ 100% if healthy.
154. [outline-F.md:1] REWRITTEN-BY-DESIGN - old section 8 heading; now A8 'Deployment and operations'
   OLD: # 8 Production and deployment
155. [outline-F.md:2] REWRITTEN-BY-DESIGN - old section 8 question; A8 question
   OLD: > How does the three-stage system from sections 4-6 serve real traffic fast, stay fresh, survive failures and stay affordable?
156. [outline-F.md:4] REWRITTEN-BY-DESIGN - old module 8.1 question; A8.1 question A8.md:5
   OLD: > How much time does one request get, and how is that time measured?
157. [outline-F.md:59] FIXED - core A4.1 'Fixed 2026-12-11: said 1.6%, which counted the scan at 64 multiply-adds per vector' and core A8.2 fix (R02 #48); new A8.md:83
   OLD: - At 3B vectors, nlist 1M, nprobe 10: 30,000 vectors scanned and 1,920,000 distance ops per query.
158. [outline-F.md:61] FIXED - same correction (1.6%); new A8.md:85
   OLD: - The 1.6% does not depend on nprobe, because both scan and heap work grow with vectors scanned.
159. [outline-F.md:160] REWRITTEN-BY-DESIGN - old module 8.4 heading; split into A8.1.1 (request path) and A8.4 (release)
   OLD: ## 8.4 Serving path and release [core 6.6]
160. [outline-F.md:161] REWRITTEN-BY-DESIGN - old module 8.4 question; A8.1 and A8.4 questions
   OLD: > How does a request flow through services, and how does a new model reach production safely?
161. [outline-F.md:173] FIXED - core A8.4 'Fixed 2026-12-11: the list ran canary -> gradual rollout to 100% -> A/B test'; new sequence A8.md:244-253 (canary watches crashes, errors, latency A8.md:250)
   OLD: - Step 3, monitor CTR, latency and errors.
162. [outline-F.md:174] FIXED - same A8.4 correction; rollout now after the A/B test (A8.md:253) and 1->10->50->100 only for a changed build (A8.md:257)
   OLD: - Step 4, gradual rollout: 1% -> 10% -> 50% -> 100% over 3 days.
163. [outline-F.md:175] FIXED - same A8.4 correction; A/B test now step 5 before the ship decision (A8.md:251)
   OLD: - Step 5, A/B test against the previous model. See section 7.
164. [outline-F.md:180] REWRITTEN-BY-DESIGN - topic question; merged into A8.4.1 question A8.md:223
   OLD: > What must be true before, during and after release day?
165. [outline-F.md:182] KEPT - A8.md:250 (step 4 canary: staging, smoke tests, 1% for 1 hour)
   OLD: - Release day: deploy to staging, run smoke tests, create a 1% canary for 1 hour, monitor it.
166. [outline-F.md:202] KEPT - A8.md:296-297
   OLD: - Online alone drifts toward clickbait, and running it more often makes this worse, because the cause is click-only labels, not staleness.
167. [outline-F.md:203] KEPT - A8.md:298
   OLD: - Offline alone cannot see a video that went viral on Tuesday.
168. [outline-F.md:278] REWRITTEN-BY-DESIGN - old section 9 heading; now A9 'The system as a whole'
   OLD: # 9 Design choices and lessons
169. [outline-F.md:279] REWRITTEN-BY-DESIGN - old section 9 question; A9 question A9.md:2
   OLD: > Looking back at the whole built system: why was each option chosen, how do the stages depend on each other, and what failed silently?
170. [outline-F.md:280] REWRITTEN-BY-DESIGN - old module 9.1 heading; now A9.2.1
   OLD: ## 9.1 The rule behind every design choice [core 7.1]
171. [outline-F.md:281] REWRITTEN-BY-DESIGN - old module 9.1 question; A9.2.1 question
   OLD: > Is there one principle that explains the architecture and every choice inside it?
172. [outline-F.md:282] REWRITTEN-BY-DESIGN - topic heading; 9.1.1 body moved to A1.3.2 (A1.md:134-141)
   OLD: ### 9.1.1 The architecture follows from item counts
173. [outline-F.md:283] REWRITTEN-BY-DESIGN - topic question; A1.3 question A1.md:112
   OLD: > Why is the system shaped as three stages with these models?
174. [outline-F.md:303] REWRITTEN-BY-DESIGN - old module 9.2 heading; comparisons merged into the stage modules (A4.2.4, A4.3.1, A5.3.10, A5.4.4, A5.5.3, A6.3.5, A3.3)
   OLD: ## 9.2 Design choice comparisons [core 7.1, 7.2]
175. [outline-F.md:304] REWRITTEN-BY-DESIGN - old module 9.2 question; see item 174
   OLD: > For each stage, which option was chosen over which, and why?
176. [outline-F.md:305] REWRITTEN-BY-DESIGN - topic heading; 9.2.1 merged into A4.2.4 and A4.3.1
   OLD: ### 9.2.1 Retrieval: two-tower vs matrix factorization
177. [outline-F.md:306] REWRITTEN-BY-DESIGN - topic question; A4.2.4 question A4.md:96
   OLD: > Why a two-tower network rather than SVD or ALS?
178. [outline-F.md:313] KEPT - A4.md:100
   OLD: - MF also needs refactorizing to add new items or users.
179. [outline-F.md:316] REWRITTEN-BY-DESIGN - topic heading; 9.2.2 merged into A5.3.10 (A5.md:262)
   OLD: ### 9.2.2 Ranking: DCNv2 vs Wide and Deep vs learning-to-rank
180. [outline-F.md:317] REWRITTEN-BY-DESIGN - topic question; A5.3.10 question A5.md:263
   OLD: > Why DCNv2 as the ranker?
181. [outline-F.md:320] KEPT - A5.md:270
   OLD: - DCNv2's costs: it is harder to implement correctly and needs hyperparameter tuning.
182. [outline-F.md:321] KEPT - A5.md:266 (simpler) with memorize A5.md:154 and generalize A5.md:157 (FINAL-LEDGER [A5])
   OLD: - Wide and Deep is simpler: the wide side memorizes and the deep side generalizes.
183. [outline-F.md:323] KEPT - A5.md:75 (optimizes nDCG directly) and A5.md:76 (listwise complex, harder to interpret); see side finding 2
   OLD: - Learning-to-rank optimizes the ranking metric (nDCG) directly, but listwise loss is complex and harder to interpret.
184. [outline-F.md:324] FIXED - review R-A4-A5 #36 (R02 entry 48 gap): 'LTR assumes a single ranking metric' replaced by A5.md:77 FIXED(R02 #48) and A5.2.3 A5.md:93-96; see side finding 1
   OLD: - LTR assumes a single ranking metric, while the business has multiple signals (CTR, watch, engagement), so it was rejected.
185. [outline-F.md:326] REWRITTEN-BY-DESIGN - topic heading; 9.2.3 merged into A5.4.4 and A5.5.3 (A5.md:418)
   OLD: ### 9.2.3 Multi-task weighting: training weights vs serving weights
186. [outline-F.md:327] REWRITTEN-BY-DESIGN - topic question; A5.5.3 question A5.md:419 and A5.md:404
   OLD: > How are the three heads weighted, and why are there two separate sets of weights?
187. [outline-F.md:331] KEPT - A5.md:323
   OLD: - Equal weights fail: at 50% training-set CTR positives against 2% engagement positives, the push toward CTR's positives is about 25x stronger (the total gradient is not 25x larger), so the model ignores engagement.
188. [outline-F.md:332] KEPT - A5.md:327
   OLD: - Inverse-frequency weights fix the imbalance: 1/0.50 = 2.0 for CTR, 1/0.02 = 50.0 for engagement.
189. [outline-F.md:341] KEPT - A5.md:331-333
   OLD: - Use one, never both. The running example uses inverse-frequency task weights with no pos_weight; the alternative is pos_weight inside each head with priority-only task weights. See 5.2.3.
190. [outline-F.md:344] KEPT - A6.md:153-155
   OLD: - MMR is fast (greedy, the 10ms budget is easy), interpretable (alpha is explicit), needs no training, and alpha can be changed per experiment.
191. [outline-F.md:351] REWRITTEN-BY-DESIGN - topic heading; 9.2.5 merged into A3.3.1-A3.3.3
   OLD: ### 9.2.5 Feature scaling: log vs min-max
192. [outline-F.md:352] REWRITTEN-BY-DESIGN - topic question; A3.3 question A3.md:118
   OLD: > How should numeric features be scaled?
193. [outline-F.md:397] REWRITTEN-BY-DESIGN - old module 9.4 heading; now A2.5 'Drift'
   OLD: ## 9.4 Drift: kinds and detection [core 7.2]
194. [outline-F.md:423] REWRITTEN-BY-DESIGN - old module 9.5 question; A8.7 question A8.md:364; body A8.7.1 kept A8.md:366-372 (A8.7.1)
   OLD: > Which metrics together show whether the whole system is healthy?
195. [outline-F.md:465] REWRITTEN-BY-DESIGN - old section 10 heading; section dissolved into A3.4, A3.5, A5.7
   OLD: # 10 Advanced topics
196. [outline-F.md:466] REWRITTEN-BY-DESIGN - old section 10 question; see item 195
   OLD: > Which two designs go beyond the shipped system, richer user history and scaling the ranker? And which content encoder does the shipped system use for cold start?
197. [outline-F.md:517] FIXED - core A3.4 'Corrected 2026-12-07: said the total "fits in latency budget"', applied as FIXED(R02 #48) A3.md:237
   OLD: - The total is about 31ms, which core judges to fit the latency budget.
198. [outline-F.md:518] REWRITTEN-BY-DESIGN - old module 10.2 heading; now A3.5 (A3.md:239)
   OLD: ## 10.2 Text and image encoders for cold start [core 8.2]
199. [outline-F.md:519] REWRITTEN-BY-DESIGN - old module 10.2 question; A3.5 question A3.md:240
   OLD: > How does a new video with no interactions get a useful embedding from its title and thumbnail?
