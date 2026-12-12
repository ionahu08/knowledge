OLD 4.2.1: Labels arrive at different speeds: click in about 5 minutes, watch>30s in 5 to 30 minutes, engagement in an hour or more.
NEW A2.3.1: merged into the three speed bullets ("FIXED(R02 #10) A click happens seconds after the impression; the online pipeline waits about 5 minutes ...", "Watch time (the watch>30s label) is known in 5-30 minutes, when watching stops.", "Engagement takes 1+ hour, ..."). Moved from the retrieval-data topic to the label delay module.

OLD 4.2.1: So the online retrain (every 6-12 hours) trains on clicks only, and the offline retrain (weekly) waits about 24h for complete labels (click, watch>30s, engagement).
NEW A2.3.2: This is why the online retrain (every 6-12 hours) trains on clicks only, and the offline retrain (weekly) waits about 24h for complete labels (click, watch>30s, engagement).

OLD 4.2.1: Click-only training drifts toward clickbait, so the weekly run on complete labels is the only correction for that drift.
NEW A2.3.3: kept verbatim, moved to open the clickbait alarm topic (A2.3.3), because it states the drift the alarm detects.

OLD 4.2.1: Labeling strategy and feedback delay in full: See 3.
NEW A2.2 / A2.3: dropped as a self-reference. "See 3" pointed to old page 3 (labels, feedback delay), whose label content now sits in A2.2 and A2.3, next to this bullet's other content.

OLD 3.2.4: Watch time is known in 5-30 minutes, when watching stops.
NEW A2.3.1: Watch time (the watch>30s label) is known in 5-30 minutes, when watching stops.

OLD 3.2.4: This is why online training uses clicks only, and why evaluation leaves a gap between training end and test start. See 7.6.3 (core 6.1).
NEW A2.3.2: split in two. "This is why the online retrain (every 6-12 hours) trains on clicks only, and the offline retrain (weekly) waits about 24h for complete labels (click, watch>30s, engagement)." and "Label delay is also why evaluation leaves a gap between training end and test start. See 7.6.3 (core 6.1)."

OLD 1.4.3: Label delay: watch time takes 5-30 minutes, engagement an hour or more.
NEW A2.3.1: merged into "Watch time (the watch>30s label) is known in 5-30 minutes, when watching stops." and "Engagement takes 1+ hour, because likes, shares and rewatches can come after the video ends or hours later."

OLD 3.2.6: Click is useless as an alarm, because it is the training signal and clickbait drift makes it go up.
NEW A2.3.3: kept verbatim with its sub-bullet; the whole topic 3.2.6 moved from A2.2 to A2.3 (after label delay explains why the online retrain is click-only).

OLD 1.4.2: Position ignored: the same video gets about 50% clicks at position 1 and about 10% at position 10, a 5x spread; fixed with propensity weighting. See 3.4.1.
NEW A2.4.1: numbers and spread held by "Click rate depends on feed position: 50% at position 1, 30% at position 5, 10% at position 10, a 5x spread for the same video and user."; the fix by "The fix is propensity weighting. See 7.2.3 (core 6.1)."; "position ignored" by "Ignoring position makes the offline score misleading, because this spread is not a difference between videos." "See 3.4.1" dropped as a self-reference (3.4.1 is this topic).

OLD 3.4.2: The fix is exploration: show some items at random to collect unbiased data.
NEW A2.4.2: Three fixes: exploration traffic, which shows some items at random to collect unbiased data (for example 1% of slots to random videos), catalog coverage tracked across retrains, and retention as an A/B guardrail.

OLD 1.4.3: Three fixes: exploration traffic (for example 1% of slots to random videos), catalog coverage tracked across retrains, and retention as an A/B guardrail.
NEW A2.4.2: Three fixes: exploration traffic, which shows some items at random to collect unbiased data (for example 1% of slots to random videos), catalog coverage tracked across retrains, and retention as an A/B guardrail.

OLD 3.4.2: Repeated across retrains, selection bias becomes the feedback loop of 1.4.2.
NEW A2.4.2: A feedback loop is selection bias repeated across many retrains, with each log more lopsided than the last. (kept verbatim from 1.4.3; the old reference "1.4.2" was dropped: it pointed to the feedback loop, which is now this same topic, and the feedback loop was in 1.4.3, not 1.4.2)

OLD 9.4.1: Drift means the served data moves away from the training data, so accuracy falls with no error.
NEW A2.5.1: Drift means the served data moves away from the training data as user interests, item popularity and the data change over time, so accuracy falls with no error.

OLD 1.4.3: Temporal drift: user interests, item popularity and the data change over time. Detect by kind (concept drift: recent accuracy drops, inputs stable; feature drift: feature histograms, PSI, no labels needed; base-rate drift: actual vs mean predicted rate). Handle it with time-aware features, freshness and trending scores, recency-weighted training, sequence models, frequent retraining or online learning, and recalibration when only the base rate moved.
NEW A2.5.1 / A2.5.2 / A2.5.3: split in three. Definition -> A2.5.1 "Drift means the served data moves away from the training data as user interests, item popularity and the data change over time, so accuracy falls with no error." Detection -> A2.5.2: feature drift by "Fast checks need no labels: feature histograms against the training window (a distance score such as PSI), ..."; concept drift by "Inputs stable and accuracy down: concept drift." and the slow-check bullet (AUC on recent days); base-rate drift by "Slow checks need labels ...: ..., and actual rate against mean predicted rate." The name "feature drift" by A2.5.1 "Input drift (also called feature drift): ...". Handling -> A2.5.3 "Handle drift with time-aware features, freshness and trending scores, recency-weighted training, sequence models, frequent retraining (online every 6-12h) or online learning, and recalibration when only the base rate moved."

OLD 9.4.1: Input drift: feature distributions, traffic or content mix change. Response: retrain on recent data.
NEW A2.5.1: Input drift (also called feature drift): feature distributions, traffic or content mix change. Response: retrain on recent data.

OLD 3.4.3: Handle drift by watching validation loss as an early warning, retraining online every 6-12h, and treating the A/B test as ground truth.
NEW A2.5.3: split in two. "Handle drift with time-aware features, ..., frequent retraining (online every 6-12h) or online learning, and recalibration when only the base rate moved." and "Watch validation loss as an early warning, and treat the A/B test as ground truth."

OLD 7.6.3: Splitting the rows is not enough, because features can be computed across the boundary.
NEW A2.6.2: merged into "A correct time split of the rows is necessary but not sufficient, because features and upstream models can still use data after the cutoff." (kept verbatim from 3.5.2)

OLD 7.6.3: Random split example: a test row is a user's Aug 2 click while training holds the same user's Aug 10-30 sessions (see 3, core 2.6, for split and leakage basics).
NEW A2.6.2: merged into "Case 1, random split: a test row is a user's Aug 2 click, but training holds the same user's Aug 10-30 sessions, so training has already seen what they liked later." (kept verbatim from 3.5.2). The pointer "(see 3, core 2.6, for split and leakage basics)" was dropped as a self-reference: the basics from 3.5 and core 2.6 are now this module.

OLD 3.5.2: Case 2, features computed after the cutoff: "total views" computed once on Sept 1 shows 5 million views on an Aug 3 row for a video that had 2,000, so the feature reveals future popularity.
NEW A2.6.2: Case 2, features computed after the cutoff: "total views" computed once on Sept 1 shows 5 million views on an Aug 3 row for a video that had 2,000, so the feature contains test-period clicks and reveals future popularity.

OLD 7.6.3: A video's total view count computed after the boundary contains test-period clicks (an Aug 3 row shows 5 million views instead of 2,000).
NEW A2.6.2: merged into the Case 2 bullet above ("... so the feature contains test-period clicks and reveals future popularity."). Was a sub-bullet.

OLD 7.6.3: "Sports videos watched this week" counts test-week watches.
NEW A2.6.2: kept verbatim as a sub-bullet, now under the Case 2 bullet (parent changed from "Splitting the rows is not enough ...").

OLD 1.4.4: The same pattern: a fraud model's "chargebacks per merchant" read on the export day counts chargebacks filed later.
NEW A2.6.2: kept verbatim as a sub-bullet, now under the Case 2 bullet (parent changed from the 1.4.4 "Feature leakage" bullet).

OLD 3.5.2: Fix: compute every feature as of the row's own timestamp (point-in-time correctness); a nightly job joined by date is safe, one later run backfilled to every date leaks.
NEW A2.6.3: moved from sub-bullet to the fix topic and merged into three top-level bullets: "Cut feature computation at the same timestamp as the rows: every input to a row must be computable from data that existed strictly before that row's timestamp (its event time).", "The standard term is point-in-time correctness, and feature stores exist to provide it.", and "Computation time decides whether a feature leaks, not feature type: a nightly follower count joined by request date is safe, while the same job run once after the boundary and backfilled to every date leaks."

OLD 3.5.2: Case 3, an upstream model trained on all data: item embeddings from a two-tower model trained on the whole month already learned the test-period clicks.
NEW A2.6.2: kept verbatim; its fix sub-bullet moved to A2.6.3 (see next entry).

OLD 3.5.2: Fix: train any model that produces a feature only on data before the cutoff.
NEW A2.6.3: For case 3, train any model that produces a feature only on data before the cutoff. (moved from sub-bullet to top-level bullet in the fix topic)

OLD 7.6.3: An item embedding retrained on the full range has seen the test interactions.
NEW A2.6.2: merged into "Case 3, an upstream model trained on all data: item embeddings from a two-tower model trained on the whole month already learned the test-period clicks." Was a sub-bullet.

OLD 3.5.2: Every input to a row must be computable from data that existed before that row's timestamp.
NEW A2.6.3: Cut feature computation at the same timestamp as the rows: every input to a row must be computable from data that existed strictly before that row's timestamp (its event time).

OLD 7.6.3: Cut feature computation at the same timestamp as the rows: every feature must be answerable from data strictly before its row's event time.
NEW A2.6.3: Cut feature computation at the same timestamp as the rows: every input to a row must be computable from data that existed strictly before that row's timestamp (its event time).

OLD 7.6.3: Computation time decides whether a feature leaks, not feature type: a nightly follower count joined by request date is safe, while the same job run once after the boundary and backfilled leaks.
NEW A2.6.3: Computation time decides whether a feature leaks, not feature type: a nightly follower count joined by request date is safe, while the same job run once after the boundary and backfilled to every date leaks.

OLD 3.5.2: The symptom of all three is offline far better than online: AUC 0.92 offline vs 0.65 in production.
NEW A2.6.2: The symptom of all three is offline far better than online: AUC 0.92 offline vs 0.65 in production (core 2.6).

OLD 7.6.3: Symptom of leakage: offline far better than online (AUC 0.92 vs 0.65, core 2.6).
NEW A2.6.2: The symptom of all three is offline far better than online: AUC 0.92 offline vs 0.65 in production (core 2.6).

OLD 1.4.4: Feature leakage: a training feature uses data from after the row's timestamp (AUC 0.92 offline, 0.65 in production). Fix with a temporal split and point-in-time features. See 3.5.
NEW A2.6.2 / A2.6.3: definition held by "Case 2, features computed after the cutoff: ..." and "Leakage means the model sees ... information it will not have at serving time."; numbers by "The symptom of all three is offline far better than online: AUC 0.92 offline vs 0.65 in production (core 2.6)."; fix by A2.6.1 "Use a temporal split, not a random one, ..." and A2.6.3 "The standard term is point-in-time correctness, ...". "See 3.5" dropped as a self-reference (old module 3.5 is this module).

OLD 3.5.1: Production always predicts the future from the past, so evaluation must do the same.
NEW A2.6.1: kept verbatim, moved before "Split by time: ..." so the reason comes before the split.

