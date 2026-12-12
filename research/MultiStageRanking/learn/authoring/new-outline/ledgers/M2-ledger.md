OLD 3.3.4: Log scaling, ln(x + 1), is for power-law features such as views: [100, 1000, 10,000, 100M] -> [4.6, 6.9, 9.2, 18.4].
NEW A3.3.1: moved to a sub-bullet of "Log scaling suits power-law features such as views and engagement counts." and reworded: "ln(x + 1) maps views [100, 1000, 10,000, 100M] to [4.6, 6.9, 9.2, 18.4]."

OLD 9.2.5: Log scaling suits power-law features such as views and engagement counts.
NEW A3.3.1: kept verbatim; listed because it now also heads the ln(x + 1) example from 3.3.4.

OLD 3.3.4: Min-max scaling, (x - min) / (max - min), is for bounded features: ages [18, 35, 50, 75] -> [0, 0.30, 0.56, 1.0].
NEW A3.3.2: merged with 9.2.5 into "Min-max scaling, (x - min) / (max - min), suits bounded features such as age (0-100) or completion rate (0-1)." plus the sub-bullet "Ages [18, 35, 50, 75] map to [0, 0.30, 0.56, 1.0]."

OLD 9.2.5: Min-max suits bounded features such as age (0-100) or completion rate (0-1).
NEW A3.3.2: Min-max scaling, (x - min) / (max - min), suits bounded features such as age (0-100) or completion rate (0-1).

OLD 3.3.4: Use log for unknown or highly skewed distributions and min-max for known bounds.
NEW A3.3.3: Decision: log for unknown or highly skewed distributions, min-max for known bounds. See section 3.

OLD 9.2.5: Decision: log for unknown distributions, min-max for known bounds. See section 3.
NEW A3.3.3: Decision: log for unknown or highly skewed distributions, min-max for known bounds. See section 3.

OLD 3.3.5: Text (title + description): BERT -> 768-dim -> project to 64-dim -> L2 normalize.
NEW A3.5.5: kept verbatim, moved to a sub-bullet (an example) under "Each encoder output is projected by a learned linear layer to 64 dims, ..."

OLD 3.3.5: Image (thumbnail): ResNet-50 -> 2048-dim -> project to 64-dim -> normalize.
NEW A3.5.5: kept verbatim, moved to a sub-bullet (an example) under "Each encoder output is projected by a learned linear layer to 64 dims, ..."

OLD 1.4.5: Only skew and leakage are training-serving consistency problems. The others need an A/B test, exploration, drift monitoring or retraining.
NEW A3.6.1: Only skew and leakage are training-serving consistency problems. The other reasons a model does well offline and worse online need an A/B test, exploration, drift monitoring or retraining.

OLD 4.4.1: The two-tower model trains with the InfoNCE contrastive loss: L = -log(exp(u . v+ / T) / sum_j exp(u . v_j / T)).
NEW A4.3.2: The two-tower model trains with this InfoNCE contrastive loss; in dot-product form, with T for tau and the sum over j covering the positive and the negatives, it is L = -log(exp(u . v+ / T) / sum_j exp(u . v_j / T)).

OLD 4.4.1: The loss pushes the positive video close to the user and the in-batch negatives far away.
NEW A4.3.2: The numerator pushes the positive score up, so the positive video moves close to the user; the denominator makes the positive compete with the negatives, so the in-batch negatives move far away.

OLD 2.2.2: The numerator pushes the positive score up; the denominator makes the positive compete with the negatives.
NEW A4.3.2: The numerator pushes the positive score up, so the positive video moves close to the user; the denominator makes the positive compete with the negatives, so the in-batch negatives move far away.

OLD 4.4.1: Temperature T = 0.07 controls how sharp the softmax is.
NEW A4.3.5: merged; held by the 2.2.6 bullets kept verbatim: "Temperature tau divides the similarity scores before the softmax and controls how sharp the softmax is." and "... tau = 0.07 is the default." (T and tau are the same parameter; A4.3.2 states T for tau.)

OLD 4.4.1: The model learns an ordering principle (positive above negative), which generalizes to unseen items.
NEW A4.3.1: merged; held by the 2.2.1 bullet kept verbatim: "Contrastive loss (InfoNCE) learns a ranking rule, "the positive scores above random negatives", and that rule transfers to any item."

OLD 2.2.5: Mined hard negatives are extra terms in the InfoNCE denominator, next to the in-batch negatives. The full mechanics (shared mining, rank band, no logQ, temperature) are in 4.4.3.
NEW A4.4.3: FIXED(R02 #14) Mined negatives enter only the InfoNCE denominator, as extra terms next to the in-batch negatives: exp(s+/T) + sum over (B-1) in-batch + sum over M mined; nothing else changes. The pointer to "the full mechanics (shared mining, rank band, no logQ, temperature) in 4.4.3" is dropped because those mechanics now follow in A4.4.3 and A4.4.4; the list is kept in the A4.4.3 and A4.4.4 questions.

OLD 4.4.3: FIXED(R02 #14) Mined negatives enter only the InfoNCE denominator: exp(s+/T) + sum over (B-1) in-batch + sum over M mined; nothing else changes.
NEW A4.4.3: FIXED(R02 #14) Mined negatives enter only the InfoNCE denominator, as extra terms next to the in-batch negatives: exp(s+/T) + sum over (B-1) in-batch + sum over M mined; nothing else changes.

OLD 2.1.3: L2 normalization (x / ||x||_2) scales embeddings to unit length, so dot product equals cosine similarity; retrieval embeddings use it.
NEW A4.5.1: L2-normalize every vector once (x / ||x||_2, which scales it to unit length), and then the dot product equals cosine similarity; retrieval embeddings use it.

OLD 4.5.1: L2-normalize every vector once, and then the dot product equals cosine similarity.
NEW A4.5.1: L2-normalize every vector once (x / ||x||_2, which scales it to unit length), and then the dot product equals cosine similarity; retrieval embeddings use it.

OLD 1.3.3: Two-tower alone reaches about 50% recall on average; all sources blended reach about 65% on average and 75% for warm users.
NEW A4.6.1: split into "TTNN (two-tower) alone gives about 50% average recall: 70% for warm users and 15% for new users." and "All sources blended give about 65% average recall with all segments covered, and about 75% for warm users."

OLD 4.6.1: TTNN alone gives about 50% average recall: 70% for warm users and 15% for new users.
NEW A4.6.1: TTNN (two-tower) alone gives about 50% average recall: 70% for warm users and 15% for new users.

OLD 4.6.1: Several blended sources give about 65% average recall with all segments covered.
NEW A4.6.1: All sources blended give about 65% average recall with all segments covered, and about 75% for warm users.

OLD 1.3.3: Example blend for 100 candidates: two-tower 35, content-based 25, item-based CF 15, popularity 15, social 10.
NEW A4.6.5: The configured blend is 0.35 TTNN + 0.15 item-CF + 0.25 content + 0.15 popularity + 0.10 social; as slots for 100 candidates, that is two-tower 35, content-based 25, item-based CF 15, popularity 15, social 10.

OLD 4.6.5: The configured blend is 0.35 TTNN + 0.15 item-CF + 0.25 content + 0.15 popularity + 0.10 social.
NEW A4.6.5: The configured blend is 0.35 TTNN + 0.15 item-CF + 0.25 content + 0.15 popularity + 0.10 social; as slots for 100 candidates, that is two-tower 35, content-based 25, item-based CF 15, popularity 15, social 10.

OLD 4.8.1: With one interaction, item-CF comes alive, which is why it is the bridge out of cold start.
NEW A4.6.2: merged; held by the 4.6.2 sub-bullet kept verbatim: "Item-CF is the first source to come alive (one click is enough), so it is the bridge out of cold start rather than a cold-start source."

OLD 4.8.1: So blend weights must shift by segment, because a static 0.35 TTNN weight is wasted on a near-meaningless score.
NEW A4.6.5: merged; held by the 4.6.5 bullets kept verbatim: "So a fixed 0.35 TTNN weight for a brand-new user gives a third of the slots to a score that is only a metadata guess shared by millions of users." and "Shift the weights by segment, using which sources have evidence for this request."

OLD 4.8.2: A new video from an established creator gets a better guess because the creator input is well trained, but its own ID part is still untrained.
NEW A4.6.7: merged; held by the 2.2.8 bullet kept verbatim: "A new video from a popular creator (100K interactions) gets a better guess, because the creator input is well trained, though the video's own ID part is still untrained."

OLD 4.8.2: So do not rely on embeddings alone for cold items; blend with content and popularity until interactions accumulate.
NEW A4.6.7: So do not rely on embeddings alone for cold items: new items need content features (duration, category, hashtags) and other retrieval sources (popularity, content-based), blended until interactions accumulate. See 4.8 (core 3.6, 6.4).

OLD 2.2.8: So new items need content features (duration, category, hashtags) and other retrieval sources (popularity, content-based). See 4.8 (core 3.6, 6.4).
NEW A4.6.7: So do not rely on embeddings alone for cold items: new items need content features (duration, category, hashtags) and other retrieval sources (popularity, content-based), blended until interactions accumulate. See 4.8 (core 3.6, 6.4).

OLD 1.3.3: The two-tower neural network (TTNN) is one architecture that implements CF; matrix factorization and item-based CF are others.
NEW A4.7.1: kept verbatim; listed because its three sub-bullets moved out (to A4.7.3, A4.7.4 and A4.7.5), so it is now a bullet with no sub-bullets.

OLD 1.3.3: Matrix factorization is simple and proven, but cannot use side features and needs a full retrain to embed new users or items.
NEW A4.7.4: sub-bullet merged into two bullets: "MF is simple, proven, well understood, and a strong baseline on dense interaction data." and "MF lost because incremental updates are awkward (it needs a full retrain, or refactorizing, to embed or add new users or items), user factors freeze at training time, it is linear only, and it cannot use side features (content or context features)."

OLD 1.3.3: TTNN is more complex, trains in parallel on GPUs, and handles real-time features.
NEW A4.7.5: sub-bullet merged into three bullets: "Its costs: TTNN is more complex, ..." ; "TTNN trains in parallel with minibatch SGD on GPUs, ..." ; "Two-tower accepts side features ... ; it also handles real-time features."

OLD 1.3.3: Item-based CF is stable, and it needs no user embedding: it works from a user's first watched video, but returns nothing at zero interactions.
NEW A4.7.3: kept verbatim, moved from a sub-bullet to a top-level bullet.

OLD 9.2.1: Matrix factorization is simple, well understood, and a strong baseline on dense interaction data.
NEW A4.7.4: MF is simple, proven, well understood, and a strong baseline on dense interaction data.

OLD 4.7.4: MF lost because incremental updates are awkward, user factors freeze at training time, it is linear only, and it cannot use content or context features.
NEW A4.7.4: MF lost because incremental updates are awkward (it needs a full retrain, or refactorizing, to embed or add new users or items), user factors freeze at training time, it is linear only, and it cannot use side features (content or context features).

OLD 9.2.1: MF also needs refactorizing to add new items or users.
NEW A4.7.4: MF lost because incremental updates are awkward (it needs a full retrain, or refactorizing, to embed or add new users or items), ...

OLD 4.7.4: MF did not lose for lack of parallelism: ALS is parallel and ships in Spark MLlib and cuML.
NEW A4.7.4: MF did not lose for lack of parallelism: "MF cannot be parallelized" is false, because ALS parallelizes well, ships in Spark MLlib and cuML, and has GPU implementations. The objection is what MF can represent, not training speed.

OLD 9.2.1: "MF cannot be parallelized" is false, because ALS parallelizes well and GPU implementations exist. The objection is what MF can represent, not training speed.
NEW A4.7.4: MF did not lose for lack of parallelism: "MF cannot be parallelized" is false, because ALS parallelizes well, ships in Spark MLlib and cuML, and has GPU implementations. The objection is what MF can represent, not training speed.

OLD 9.2.1: Two-tower accepts side features on both towers (content, context, time, location), so a brand-new item can be embedded from metadata alone.
NEW A4.7.5: Two-tower accepts side features on both towers (content, context, time, location), so a brand-new item can be embedded from metadata alone; it also handles real-time features.

OLD 4.7.4: TTNN trains with minibatch SGD on GPUs, so a 6-12h retrain is affordable.
NEW A4.7.5: TTNN trains in parallel with minibatch SGD on GPUs, so a 6-12h retrain is affordable, and the item tower can embed new items incrementally.

OLD 9.2.1: Two-tower trains on GPUs, and the item tower can embed new items incrementally.
NEW A4.7.5: TTNN trains in parallel with minibatch SGD on GPUs, so a 6-12h retrain is affordable, and the item tower can embed new items incrementally.

OLD 9.2.1: Its costs: more involved training (contrastive loss, temperature tuning), and the embedding space is the whole model, so a bad space cannot be repaired downstream.
NEW A4.7.5: Its costs: TTNN is more complex, with more involved training (contrastive loss, temperature tuning), and the embedding space is the whole model, so a bad space cannot be repaired downstream.
