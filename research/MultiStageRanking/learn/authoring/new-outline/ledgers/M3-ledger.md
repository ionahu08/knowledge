OLD 2.3.2: The 50% click rate is the training-set rate after negative downsampling; the product rate is 8.5%. See 3.1.2.
NEW A5.2.1: The 50% click rate is the training-set positive rate after one-negative-per-positive downsampling; the product's real click-through rate is 8.5%. See 3.1.2.

OLD 9.2.3: Two different CTR rates appear: 8.5% is the product's real click-through rate, and 50% is the training-set positive rate after one-negative-per-positive downsampling.
NEW A5.2.1: The 50% click rate is the training-set positive rate after one-negative-per-positive downsampling; the product's real click-through rate is 8.5%. See 3.1.2.

OLD 5.2.1: Training loss: L = w_CTR x L_CTR + w_watch x L_watch + w_eng x L_eng.
NEW A5.2.1: Training loss: L = w_CTR x L_CTR + w_watch x L_watch + w_eng x L_eng, so the separate heads have explicit loss weights that can change.

OLD 2.3.1: Approach 1, multi-task learning: separate heads with explicit loss weights.
NEW A5.2.1: Training loss: L = w_CTR x L_CTR + w_watch x L_watch + w_eng x L_eng, so the separate heads have explicit loss weights that can change.

OLD 3.2.2: Multi-task: L = w_ctr x L_ctr + w_watch x L_watch + w_eng x L_eng, with per-task metrics and weights that can change.
NEW A5.2.1: Training loss: L = w_CTR x L_CTR + w_watch x L_watch + w_eng x L_eng, so the separate heads have explicit loss weights that can change.

OLD 1.2.3: Gains: the plentiful click and watch labels train the shared layers that the rare engagement head reads; related tasks share what they learn; less overfitting (regularization); one model to train, deploy and serve (core 4.1, 4.2).
NEW A5.2.1: Gains: the shared layers learn from all three signals, so the plentiful click and watch labels train the layers that the rare engagement head reads (transfer); related tasks share what they learn; less overfitting (regularization); one model to train, deploy and serve (core 4.1, 4.2).

OLD 5.2.1: Advantage 3, transfer: the shared layers learn from all three signals, so the rare engagement head benefits from the CTR and watch signals.
NEW A5.2.1: Gains: the shared layers learn from all three signals, so the plentiful click and watch labels train the layers that the rare engagement head reads (transfer); related tasks share what they learn; less overfitting (regularization); one model to train, deploy and serve (core 4.1, 4.2).

OLD 5.2.1: Advantage 1, per-signal visibility: each head is monitored separately, so a conflict shows early (CTR up and watch time per click down is the clickbait signal).
NEW A5.2.1: Advantage 1, per-signal visibility: each head is monitored separately with its own per-task metrics, so a conflict shows early (CTR up while watch time per click down is the clickbait signal).

OLD 3.2.2: Multi-task shows conflicts early, for example CTR up while watch down signals clickbait.
NEW A5.2.1: Advantage 1, per-signal visibility: each head is monitored separately with its own per-task metrics, so a conflict shows early (CTR up while watch time per click down is the clickbait signal).

OLD 3.2.2: Multi-task: L = w_ctr x L_ctr + w_watch x L_watch + w_eng x L_eng, with per-task metrics and weights that can change.
NEW A5.2.1: Advantage 1, per-signal visibility: each head is monitored separately with its own per-task metrics, so a conflict shows early (CTR up while watch time per click down is the clickbait signal).

OLD 2.3.1: Multi-task shows per-task metrics, so conflicts are visible early, and its weights can be tuned; its cost is more complexity and more hyperparameters.
NEW A5.2.1: Advantage 1, per-signal visibility: each head is monitored separately with its own per-task metrics, so a conflict shows early (CTR up while watch time per click down is the clickbait signal). (split: per-task metrics/conflicts early -> Advantage 1; weights can be tuned -> Advantage 2; more complexity and hyperparameters -> Further costs)

OLD 5.2.1: Advantage 2, flexible weighting: the loss can up-weight the rare head, and a separate serving blend combines the heads without retraining.
NEW A5.2.1: Advantage 2, flexible weighting: the loss weights can be tuned, so the loss can up-weight the rare head, and a separate serving blend combines the heads without retraining.

OLD 2.3.1: Multi-task shows per-task metrics, so conflicts are visible early, and its weights can be tuned; its cost is more complexity and more hyperparameters.
NEW A5.2.1: Advantage 2, flexible weighting: the loss weights can be tuned, so the loss can up-weight the rare head, and a separate serving blend combines the heads without retraining. (split: per-task metrics/conflicts early -> Advantage 1; weights can be tuned -> Advantage 2; more complexity and hyperparameters -> Further costs)

OLD 5.2.1: Costs: loss weights must be tuned, and a badly set weight can make a head's loss oscillate.
NEW A5.2.1: Further costs: more complexity and more hyperparameters, because the loss weights must be tuned, and a badly set weight can make a head's loss oscillate.

OLD 2.3.1: Multi-task shows per-task metrics, so conflicts are visible early, and its weights can be tuned; its cost is more complexity and more hyperparameters.
NEW A5.2.1: Further costs: more complexity and more hyperparameters, because the loss weights must be tuned, and a badly set weight can make a head's loss oscillate. (split: per-task metrics/conflicts early -> Advantage 1; weights can be tuned -> Advantage 2; more complexity and hyperparameters -> Further costs)

OLD 5.2.2: Composite binary label: positive = (clicked AND watched>30s) OR engagement; negative = every other row, including a click watched under 30s with no engagement; train one BCE classifier.
NEW A5.2.2: Composite binary label: one binary label from domain logic, positive = (clicked AND watched>30s) OR engagement; negative = every other row, including a click watched under 30s with no engagement; train one BCE classifier (one BCE head).

OLD 2.3.1: Approach 2, composite label: one binary label from domain logic, positive = (click AND watch > 30s) OR engagement.
NEW A5.2.2: Composite binary label: one binary label from domain logic, positive = (clicked AND watched>30s) OR engagement; negative = every other row, including a click watched under 30s with no engagement; train one BCE classifier (one BCE head).

OLD 3.2.2: Composite: positive = (click AND watch > 30s) OR engagement, trained with one BCE head.
NEW A5.2.2: Composite binary label: one binary label from domain logic, positive = (clicked AND watched>30s) OR engagement; negative = every other row, including a click watched under 30s with no engagement; train one BCE classifier (one BCE head).

OLD 5.2.2: It is simple, with one loss, one head and a label fixed at data time.
NEW A5.2.2: It is simple and embeds domain logic, with one loss, one head and a label fixed at data time.

OLD 2.3.1: A composite label is simpler and embeds domain logic, but it hides task-level metrics, so conflicts cannot be seen, and changing it needs relabelling and retraining.
NEW A5.2.2: It is simple and embeds domain logic, with one loss, one head and a label fixed at data time. (split: 'simpler and embeds domain logic' -> simple bullet; hides metrics -> debug bullet; relabelling -> re-weight bullet)

OLD 5.2.2: It is hard to debug, because you cannot tell which signal is failing, and hard to re-weight after seeing results.
NEW A5.2.2: It is hard to debug, because it hides task-level (per-task) metrics, so you cannot tell which signal is failing and conflicts cannot be seen. (split across two sub-bullets: the debug part and the re-weight part)

OLD 2.3.1: A composite label is simpler and embeds domain logic, but it hides task-level metrics, so conflicts cannot be seen, and changing it needs relabelling and retraining.
NEW A5.2.2: It is hard to debug, because it hides task-level (per-task) metrics, so you cannot tell which signal is failing and conflicts cannot be seen. (split: 'simpler and embeds domain logic' -> simple bullet; hides metrics -> debug bullet; relabelling -> re-weight bullet)

OLD 3.2.2: The composite loses information, is locked at label time, and hides per-task performance.
NEW A5.2.2: It is hard to debug, because it hides task-level (per-task) metrics, so you cannot tell which signal is failing and conflicts cannot be seen. (split: loses information -> kept 'It loses information, because three signals become one bit.'; locked at label time -> re-weight bullet; hides per-task performance -> debug bullet)

OLD 5.2.2: It is hard to debug, because you cannot tell which signal is failing, and hard to re-weight after seeing results.
NEW A5.2.2: It is hard to re-weight after seeing results, because the label is locked at label time and changing it needs relabelling and retraining. (split across two sub-bullets: the debug part and the re-weight part)

OLD 2.3.1: A composite label is simpler and embeds domain logic, but it hides task-level metrics, so conflicts cannot be seen, and changing it needs relabelling and retraining.
NEW A5.2.2: It is hard to re-weight after seeing results, because the label is locked at label time and changing it needs relabelling and retraining. (split: 'simpler and embeds domain logic' -> simple bullet; hides metrics -> debug bullet; relabelling -> re-weight bullet)

OLD 3.2.2: The composite loses information, is locked at label time, and hides per-task performance.
NEW A5.2.2: It is hard to re-weight after seeing results, because the label is locked at label time and changing it needs relabelling and retraining. (split: loses information -> kept 'It loses information, because three signals become one bit.'; locked at label time -> re-weight bullet; hides per-task performance -> debug bullet)

OLD 5.2.2: Separate models plus a serving ensemble: train three independent binary classifiers, then blend at serving, e.g. 0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x (1 - P(no engagement)).
NEW A5.2.2: Separate models plus a serving ensemble (ensemble at inference): train three independent binary classifiers, then blend the separately predicted probabilities at serving with a weighted combination, e.g. 0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x (1 - P(no engagement)).

OLD 2.3.1: Approach 3, ensemble at inference: a weighted combination of separately predicted probabilities.
NEW A5.2.2: Separate models plus a serving ensemble (ensemble at inference): train three independent binary classifiers, then blend the separately predicted probabilities at serving with a weighted combination, e.g. 0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x (1 - P(no engagement)).

OLD 5.2.2: It optimizes the ranking objective directly.
NEW A5.2.2: It optimizes the ranking objective (the ranking metric, e.g. nDCG) directly.

OLD 9.2.2: Learning-to-rank optimizes the ranking metric (nDCG) directly, but listwise loss is complex and harder to interpret.
NEW A5.2.2: It optimizes the ranking objective (the ranking metric, e.g. nDCG) directly. (split across the two LTR sub-bullets in A5.2.2)

OLD 5.2.2: It is complex to implement, hard to combine with several business signals, and less interpretable than multi-task heads.
NEW A5.2.2: It is complex to implement (a listwise loss is complex), hard to combine with several business signals, and less interpretable (harder to interpret) than multi-task heads.

OLD 9.2.2: Learning-to-rank optimizes the ranking metric (nDCG) directly, but listwise loss is complex and harder to interpret.
NEW A5.2.2: It is complex to implement (a listwise loss is complex), hard to combine with several business signals, and less interpretable (harder to interpret) than multi-task heads. (split across the two LTR sub-bullets in A5.2.2)

OLD 9.2.2: LTR assumes a single ranking metric, while the business has multiple signals (CTR, watch, engagement), so it was rejected.
NEW A5.2.2: kept verbatim, moved from indent 0 to indent 2 (sub-bullet of the Learning-to-rank bullet)

OLD 5.2.1: The production choice is multi-task, because per-task metrics, flexible weights and early conflict detection outweigh the extra complexity.
NEW A5.2.2: The production choice is multi-task, because per-task metrics, flexible weights and early conflict detection keep flexibility and monitoring, and outweigh the extra complexity.

OLD 2.3.1: The production choice is multi-task. See 3.2.2 for the label side.
NEW A5.2.2: The production choice is multi-task, because per-task metrics, flexible weights and early conflict detection keep flexibility and monitoring, and outweigh the extra complexity. (pointer 'See 3.2.2 for the label side.' dropped: 3.2.2 is merged into this same topic)

OLD 3.2.2: The production choice is multi-task, because it keeps flexibility and monitoring. See 2.3.1.
NEW A5.2.2: The production choice is multi-task, because per-task metrics, flexible weights and early conflict detection keep flexibility and monitoring, and outweigh the extra complexity. (pointer 'See 2.3.1.' dropped: the 2.3.1 production-choice bullet is merged into this same bullet)

OLD 2.3.4: Equal weighting fails under imbalance: the push toward click positives is about 25x the push toward engagement positives (64 vs 2.56 positive rows per batch of 128), so engagement positives are about 2.4% of the positive rows and are effectively ignored. The total gradient is not that small, because negatives contribute too.
NEW A5.2.5: Equal weights fail under imbalance: at 50% training-set CTR positives against 2% engagement positives, the push toward click positives is about 25x the push toward engagement positives (64 vs 2.56 positive rows per batch of 128), so engagement positives are about 2.4% of the positive rows and the model effectively ignores engagement. The total gradient is not 25x larger, because negatives contribute too.

OLD 9.2.3: Equal weights fail: at 50% training-set CTR positives against 2% engagement positives, the push toward CTR's positives is about 25x stronger (the total gradient is not 25x larger), so the model ignores engagement.
NEW A5.2.5: Equal weights fail under imbalance: at 50% training-set CTR positives against 2% engagement positives, the push toward click positives is about 25x the push toward engagement positives (64 vs 2.56 positive rows per batch of 128), so engagement positives are about 2.4% of the positive rows and the model effectively ignores engagement. The total gradient is not 25x larger, because negatives contribute too.

OLD 2.3.4: Inverse-frequency weighting sets weight = 1 / positive_rate: CTR 2.0, watch 3.3, engagement 50.0.
NEW A5.2.5: Inverse-frequency weighting fixes the imbalance by setting weight = 1 / positive_rate at the training-set positive rates 50% / 30% / 2%: w_CTR = 1/0.50 = 2.0, w_watch = 3.3, w_eng = 1/0.02 = 50.0; core sets the loss weights this way.

OLD 5.2.3: Core sets loss weights by inverse frequency at the training-set positive rates 50% / 30% / 2%: w_CTR = 2.0, w_watch = 3.3, w_eng = 50.0.
NEW A5.2.5: Inverse-frequency weighting fixes the imbalance by setting weight = 1 / positive_rate at the training-set positive rates 50% / 30% / 2%: w_CTR = 1/0.50 = 2.0, w_watch = 3.3, w_eng = 1/0.02 = 50.0; core sets the loss weights this way.

OLD 9.2.3: Inverse-frequency weights fix the imbalance: 1/0.50 = 2.0 for CTR, 1/0.02 = 50.0 for engagement.
NEW A5.2.5: Inverse-frequency weighting fixes the imbalance by setting weight = 1 / positive_rate at the training-set positive rates 50% / 30% / 2%: w_CTR = 1/0.50 = 2.0, w_watch = 3.3, w_eng = 1/0.02 = 50.0; core sets the loss weights this way.

OLD 2.3.4: It handles imbalance from step 1, but the weights are fixed and do not adapt.
NEW A5.2.5: It handles imbalance from step 1, but the weights are fixed and do not adapt as training progresses, so they may over-compensate early and under-compensate late.

OLD 9.2.3: Their limit: fixed weights do not adapt as training progresses, and may over-compensate early and under-compensate late.
NEW A5.2.5: It handles imbalance from step 1, but the weights are fixed and do not adapt as training progresses, so they may over-compensate early and under-compensate late.

OLD 2.3.4: Loss-weighted (dynamic) weighting sets weight proportional to the current loss, so a struggling task gets more weight; it adapts but can oscillate.
NEW A5.2.5: Loss-weighted (dynamic) weighting sets weight proportional to the current loss, so a struggling task gets more weight; it adapts but can oscillate, and it is unavailable at step 0 because there are no losses yet.

OLD 9.2.3: Dynamic loss-weighting (weight = current loss) adapts, but can oscillate, and is unavailable at step 0 because there are no losses yet.
NEW A5.2.5: Loss-weighted (dynamic) weighting sets weight proportional to the current loss, so a struggling task gets more weight; it adapts but can oscillate, and it is unavailable at step 0 because there are no losses yet.

OLD 2.3.4: FIXED(R02 #20) Inverse-frequency task weights and pos_weight both target rare positives, so using both corrects the same imbalance twice.
NEW A5.2.5: FIXED(R02 #20) Inverse-frequency task weights and pos_weight both target rare positives, so using both on the same head corrects the same imbalance twice; use one, never both.

OLD 5.2.3: FIXED(R02 #20) Inverse-frequency task weights and pos_weight both correct for rare positives, so using both on the same head corrects the rarity twice; use one.
NEW A5.2.5: FIXED(R02 #20) Inverse-frequency task weights and pos_weight both target rare positives, so using both on the same head corrects the same imbalance twice; use one, never both.

OLD 9.2.3: FIXED(R02 #20) Inverse-frequency task weights and pos_weight both address the rare-positive problem, so using both corrects it twice.
NEW A5.2.5: FIXED(R02 #20) Inverse-frequency task weights and pos_weight both target rare positives, so using both on the same head corrects the same imbalance twice; use one, never both.

OLD 2.3.4: FIXED(R02 #20) Use one correction, never both. The running example uses inverse-frequency task weights 2.0 / 3.3 / 50.0 with no pos_weight. The alternative is pos_weight inside each head plus task weights that state priority only. See 5.4.3 (core 4.7).
NEW A5.2.5: FIXED(R02 #20) Inverse-frequency task weights and pos_weight both target rare positives, so using both on the same head corrects the same imbalance twice; use one, never both.

OLD 9.2.3: Use one, never both. The running example uses inverse-frequency task weights with no pos_weight; the alternative is pos_weight inside each head with priority-only task weights. See 5.2.3.
NEW A5.2.5: FIXED(R02 #20) Inverse-frequency task weights and pos_weight both target rare positives, so using both on the same head corrects the same imbalance twice; use one, never both. (pointer 'See 5.2.3.' dropped: the 5.2.3 pos_weight bullets are merged into this same place)

OLD 5.2.3: The alternative is pos_weight inside each head (see 5.4.3), with task weights that state priority only (R02 #17, #20).
NEW A5.2.5: The alternative is pos_weight inside each head, with task weights that state priority only (R02 #17, #20). See 5.4.3 (core 4.7).

OLD 2.3.4: FIXED(R02 #20) Use one correction, never both. The running example uses inverse-frequency task weights 2.0 / 3.3 / 50.0 with no pos_weight. The alternative is pos_weight inside each head plus task weights that state priority only. See 5.4.3 (core 4.7).
NEW A5.2.5: The alternative is pos_weight inside each head, with task weights that state priority only (R02 #17, #20). See 5.4.3 (core 4.7).

OLD 9.2.3: Use one, never both. The running example uses inverse-frequency task weights with no pos_weight; the alternative is pos_weight inside each head with priority-only task weights. See 5.2.3.
NEW A5.2.5: The alternative is pos_weight inside each head, with task weights that state priority only (R02 #17, #20). See 5.4.3 (core 4.7). (pointer 'See 5.2.3.' dropped: the 5.2.3 pos_weight bullets are merged into this same place)

OLD 5.2.3: Retune by watching per-task losses: if only one head oscillates, lower its weight; if all oscillate, the learning rate is too high; if one worsens while others improve, switch to loss-based weighting (see section 2, core 1.4).
NEW A5.2.6: Retune by watching per-task losses: if only one head oscillates, that task's weight is wrong, so lower it; if all oscillate, the learning rate is wrong (too high); if one worsens while others improve, switch to loss-based weighting (see section 2, core 1.4).

OLD 2.3.5: One task oscillating means that task's weight is wrong; all tasks oscillating means the learning rate is wrong.
NEW A5.2.6: Retune by watching per-task losses: if only one head oscillates, that task's weight is wrong, so lower it; if all oscillate, the learning rate is wrong (too high); if one worsens while others improve, switch to loss-based weighting (see section 2, core 1.4).

OLD 2.3.6: At about 100 heads, loss normalization, tiers, uncertainty weighting / DWA and MMoE / PLE replace hand-set weights. The full treatment is in 5.2.4.
NEW A5.2.7: At about 100 heads, loss normalization, tiers, uncertainty weighting / DWA and MMoE / PLE replace hand-set weights. (pointer 'The full treatment is in 5.2.4.' dropped: 5.2.4 is merged into this same topic)

OLD 9.2.3: Training weights decide what the model learns: L_total = 2.0*L_ctr + 3.3*L_watch + 50.0*L_eng, set by class balance.
NEW A5.2.8: Training (loss) weights decide what the model learns: L_total = 2.0*L_ctr + 3.3*L_watch + 50.0*L_eng, set by class balance; changing one needs a retrain.

OLD 5.2.3: Loss weights decide what the model learns, and changing one needs a retrain.
NEW A5.2.8: Training (loss) weights decide what the model learns: L_total = 2.0*L_ctr + 3.3*L_watch + 50.0*L_eng, set by class balance; changing one needs a retrain.

OLD 2.3.4: Training loss weights are not the serving blend weights; blend weights are config tuned online. See 5.5.3 (core 4.3).
NEW A5.2.8: Training loss weights are not the serving blend weights (0.5 / 0.3 / 0.2); blend weights are config tuned online, changed after training. See 5.5.3 (core 4.3).

OLD 5.2.3: Loss weights are not the serving blend weights (0.5 / 0.3 / 0.2); the blend is a config change made after training (see 5.5.3).
NEW A5.2.8: Training loss weights are not the serving blend weights (0.5 / 0.3 / 0.2); blend weights are config tuned online, changed after training. See 5.5.3 (core 4.3).

OLD 9.2.3: A blend weight is a config change you can A/B test the same day; a loss weight needs a retrain per arm.
NEW A5.2.8: A blend weight is a config change you can A/B test the same day; never A/B test loss weights that way, because a loss weight needs a retrain per arm, and each arm needs its own trained model and its own calibration.

OLD 5.2.3: Never A/B test loss weights the way blend weights are tested, because each arm needs its own trained model and its own calibration.
NEW A5.2.8: A blend weight is a config change you can A/B test the same day; never A/B test loss weights that way, because a loss weight needs a retrain per arm, and each arm needs its own trained model and its own calibration.

OLD 9.2.2: Wide and Deep's wide side needs manual feature engineering, which is error-prone, so it cannot learn crosses automatically.
NEW A5.3.8: Wide and Deep's wide side needs manual feature engineering (hand-crafted crosses), which is error-prone, so it cannot learn crosses automatically.

OLD 5.3.9: Wide & Deep needs hand-crafted crosses; AutoInt uses multi-head attention, O(d^2), and is less efficient.
NEW A5.3.8: Wide and Deep's wide side needs manual feature engineering (hand-crafted crosses), which is error-prone, so it cannot learn crosses automatically. (split: Wide & Deep hand-crafted crosses -> Wide and Deep bullet; AutoInt -> AutoInt bullet)

OLD 5.3.9: Wide & Deep needs hand-crafted crosses; AutoInt uses multi-head attention, O(d^2), and is less efficient.
NEW A5.3.8: AutoInt uses multi-head attention, O(d^2), and is less efficient. (split: Wide & Deep hand-crafted crosses -> Wide and Deep bullet; AutoInt -> AutoInt bullet)

OLD 5.3.9: DCNv2's 6-layer cross reaches 7-way interactions, with more hyperparameters and slightly higher latency.
NEW A5.3.8: DCNv2's 6-layer cross reaches 7-way interactions, so it captures high-order, multi-hop interactions (6+ layers). (split: 7-way -> interactions bullet; more hyperparameters, slightly higher latency -> costs bullet)

OLD 9.2.2: DCNv2 captures high-order interactions (6+ layers) and was published with results on production-scale data (Wang et al., DCN V2, 2021).
NEW A5.3.8: DCNv2's 6-layer cross reaches 7-way interactions, so it captures high-order, multi-hop interactions (6+ layers). (split: high-order 6+ layers -> interactions bullet; production-scale results -> published bullet)

OLD 5.3.9: DCNv2's case: low-rank cross costs O(d x r) = 19.2k params per layer, captures multi-hop interactions, and was published with production-scale results (Wang et al. 2021).
NEW A5.3.8: DCNv2's 6-layer cross reaches 7-way interactions, so it captures high-order, multi-hop interactions (6+ layers). (split: O(d x r) = 19.2k -> cost bullet; multi-hop -> interactions bullet; production-scale results -> published bullet)

OLD 9.2.2: DCNv2's cross network costs O(d^2) at full rank, reduced to O(d*r) with a rank-32 factorization. See section 5.
NEW A5.3.8: DCNv2's cross network costs O(d^2) at full rank, reduced to O(d x r), 19.2k params per layer, with a rank-32 factorization. See section 5.

OLD 5.3.9: DCNv2's case: low-rank cross costs O(d x r) = 19.2k params per layer, captures multi-hop interactions, and was published with production-scale results (Wang et al. 2021).
NEW A5.3.8: DCNv2's cross network costs O(d^2) at full rank, reduced to O(d x r), 19.2k params per layer, with a rank-32 factorization. See section 5. (split: O(d x r) = 19.2k -> cost bullet; multi-hop -> interactions bullet; production-scale results -> published bullet)

OLD 5.3.9: DCNv2's 6-layer cross reaches 7-way interactions, with more hyperparameters and slightly higher latency.
NEW A5.3.8: DCNv2's costs: more hyperparameters (it needs hyperparameter tuning), slightly higher latency, and it is harder to implement correctly. (split: 7-way -> interactions bullet; more hyperparameters, slightly higher latency -> costs bullet)

OLD 9.2.2: DCNv2's costs: it is harder to implement correctly and needs hyperparameter tuning.
NEW A5.3.8: DCNv2's costs: more hyperparameters (it needs hyperparameter tuning), slightly higher latency, and it is harder to implement correctly.

OLD 9.2.2: DCNv2 captures high-order interactions (6+ layers) and was published with results on production-scale data (Wang et al., DCN V2, 2021).
NEW A5.3.8: DCNv2 was published with results on production-scale data (Wang et al., DCN V2, 2021). (split: high-order 6+ layers -> interactions bullet; production-scale results -> published bullet)

OLD 5.3.9: DCNv2's case: low-rank cross costs O(d x r) = 19.2k params per layer, captures multi-hop interactions, and was published with production-scale results (Wang et al. 2021).
NEW A5.3.8: DCNv2 was published with results on production-scale data (Wang et al., DCN V2, 2021). (split: O(d x r) = 19.2k -> cost bullet; multi-hop -> interactions bullet; production-scale results -> published bullet)

OLD 6.3.5: MMR is interpretable, because one number, alpha, has a direction a product manager can follow.
NEW A6.3.5: MMR is interpretable, because one number, alpha, is explicit and has a direction a product manager can follow.

OLD 9.2.4: MMR is fast (greedy, the 10ms budget is easy), interpretable (alpha is explicit), needs no training, and alpha can be changed per experiment.
NEW A6.3.5: MMR is interpretable, because one number, alpha, is explicit and has a direction a product manager can follow. (the fast part is held by 'MMR is fast, because it is greedy and local...' kept verbatim in A6.3.5)

OLD 6.3.5: MMR is flexible, because diversity changes with a config value and no retraining.
NEW A6.3.5: MMR is flexible, because it needs no training: diversity changes with a config value and no retraining, so alpha can be changed per experiment.

OLD 9.2.4: MMR is fast (greedy, the 10ms budget is easy), interpretable (alpha is explicit), needs no training, and alpha can be changed per experiment.
NEW A6.3.5: MMR is flexible, because it needs no training: diversity changes with a config value and no retraining, so alpha can be changed per experiment. (the fast part is held by 'MMR is fast, because it is greedy and local...' kept verbatim in A6.3.5)

OLD 9.2.4: MMR's limits: greedy may not be globally optimal, and it does not learn a user's diversity preference.
NEW A6.3.6: MMR does not learn a user's diversity preference. (the 'greedy may not be globally optimal' part is held by 'Greedy gives no guarantee of the optimal slate...' kept verbatim in A6.3.5)
