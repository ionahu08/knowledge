OLD 5.4.5: ReLU passes gradient only where its input is positive, so a neuron's weights do not update for an example where it was inactive.
NEW B1.2.2: merged into "Within one example, a ReLU input below 0 gives output 0 and gradient 0, so that example does not update the neuron's weights: ReLU passes gradient only where its input is positive."

OLD 5.6.1: Within one example, a ReLU input below 0 gives output 0 and gradient 0, so that example does not update the neuron's weights.
NEW B1.2.2: Within one example, a ReLU input below 0 gives output 0 and gradient 0, so that example does not update the neuron's weights: ReLU passes gradient only where its input is positive.

OLD 2.1.2: Dying ReLU is ReLU's failure: neurons stuck at 0 when x < 0 stop learning; LeakyReLU fixes it with a 0.01 slope for x < 0.
NEW B1.2.2: split over two merged bullets. "Dying ReLU is ReLU's failure: a dead neuron is stuck at 0 (input x < 0) on every example, so its gradient is 0 everywhere, it stops learning and its weights never change." and the fixes bullet ending "LeakyReLU (a 0.01 slope for x < 0)."

OLD 5.6.1: A dead neuron is inactive on every example, so its gradient is 0 everywhere and its weights never change.
NEW B1.2.2: Dying ReLU is ReLU's failure: a dead neuron is stuck at 0 (input x < 0) on every example, so its gradient is 0 everywhere, it stops learning and its weights never change.

OLD 5.6.1: Fixes: L2 / weight decay (its gradient does not depend on the data, so it still shrinks a dead unit's weights), lower learning rate, better initialization, LeakyReLU.
NEW B1.2.2: Fixes: L2 / weight decay (its gradient does not depend on the data, so it still shrinks a dead unit's weights), lower learning rate, better initialization, LeakyReLU (a 0.01 slope for x < 0).

OLD 2.1.3: Backprop multiplies one gradient term per layer, and repeated multiplication is unstable in both directions.
NEW B1.3.1: Backprop multiplies one gradient term per layer, and repeated multiplication is unstable in both directions: many factors below 1 make the gradient vanish, many above 1 make it explode.

OLD 5.4.5: The gradient is a product of many per-layer factors: many factors below 1 make it vanish, many above 1 make it explode.
NEW B1.3.1: Backprop multiplies one gradient term per layer, and repeated multiplication is unstable in both directions: many factors below 1 make the gradient vanish, many above 1 make it explode.

OLD 2.1.3: Detect it by logging the gradient norm per layer: early-layer norms trending to 0 means vanishing; a norm jumping orders of magnitude between steps means exploding.
NEW B1.3.2: Detect vanishing or exploding gradients by logging the gradient norm per layer: early-layer norms trending to 0 means vanishing; a norm jumping orders of magnitude between steps means exploding.

OLD 2.1.3: BatchNorm normalizes each feature across the samples in the batch, then rescales with learned gamma and beta.
NEW B1.3.3: BatchNorm normalizes each feature (unit) across the samples in the batch to mean 0 and std 1, then rescales with learned gamma and beta. See 5.3.8 for why the ranker uses it.

OLD 5.3.8: BatchNorm normalizes each unit across the batch to mean 0 and std 1; LayerNorm normalizes each sample across its features.
NEW B1.3.3: BatchNorm half merged into "BatchNorm normalizes each feature (unit) across the samples in the batch to mean 0 and std 1, then rescales with learned gamma and beta. See 5.3.8 for why the ranker uses it."; LayerNorm half is already stated by the kept bullet "LayerNorm normalizes each sample across its features; it has no train/test mismatch and works with any batch size, which is why Transformers use it." SLOT-BN points back with "See 2.1.3".

OLD 2.1.3: The ranking model uses BatchNorm, because it trains with large batches (100-1000), so batch statistics are reliable. See 5.3.8 (core 4.6).
NEW SLOT-BN: The ranking model uses BatchNorm, because it trains with large batches (256, within the 100-1000 band), so batch statistics are reliable and BatchNorm's requirement is met (core 4.6). See 2.1.3 for what BatchNorm and LayerNorm each normalize. ("See 5.3.8" now sits on the B1.3.3 BatchNorm bullet, because here it would point to its own topic.)

OLD 5.3.8: Ranking trains with large batches (256, within the 100-1000 band), so batch statistics are reliable and BatchNorm's requirement is met.
NEW SLOT-BN: The ranking model uses BatchNorm, because it trains with large batches (256, within the 100-1000 band), so batch statistics are reliable and BatchNorm's requirement is met (core 4.6). See 2.1.3 for what BatchNorm and LayerNorm each normalize.

OLD 2.1.3: BatchNorm keeps how each user compares with other users on the same feature; LayerNorm removes each user's overall level and spread (review R02 entry 3).
NEW SLOT-BN: merged, and moved from sub-bullet to bullet: "WEAK BatchNorm keeps the differences between users, while LayerNorm can remove them: BatchNorm keeps how each user compares with other users on the same feature; LayerNorm removes each user's overall level and spread (review R02 entry 3)."

OLD 5.3.8: WEAK BatchNorm keeps the differences between users, while LayerNorm can remove them.
NEW SLOT-BN: WEAK BatchNorm keeps the differences between users, while LayerNorm can remove them: BatchNorm keeps how each user compares with other users on the same feature; LayerNorm removes each user's overall level and spread (review R02 entry 3).

OLD 2.1.3: At serving BatchNorm must use the statistics saved in training, because the ~100 candidates of one request are not a random sample.
NEW SLOT-BN: merged into the kept 5.3.8 bullet (sub-bullet -> bullet) "Serving trap: BatchNorm must run with the saved statistics, because the ~100 candidates of one request are not a random sample, and normalizing over them shifts every score."

OLD 2.1.4: Dropout randomly zeroes a fraction p of neurons during training only; ranking models typically use p = 0.3.
NEW B1.4.2 + SLOT-SETTINGS: split by D1. Mechanism -> B1.4.2 "Dropout randomly zeroes a fraction p of neurons during training only, which prevents co-adaptation."; ranker value -> SLOT-SETTINGS "Ranking models typically use dropout p = 0.3 (20-30% of neurons zeroed during training)."

OLD 5.4.8: Dropout zeroes 20-30% of neurons during training, which prevents co-adaptation.
NEW B1.4.2 + SLOT-SETTINGS: "which prevents co-adaptation" -> B1.4.2 "Dropout randomly zeroes a fraction p of neurons during training only, which prevents co-adaptation."; the 20-30% range -> SLOT-SETTINGS "Ranking models typically use dropout p = 0.3 (20-30% of neurons zeroed during training)."

OLD 2.1.4: L2 regularization adds lambda x sum(weights^2) to the loss and gives smooth weights; the ranking model uses L2 = 0.001.
NEW B1.4.3 + SLOT-SETTINGS: split by D1. Mechanism -> B1.4.3 "L2 regularization penalizes large weights: it adds lambda x sum(weights^2) to the loss and gives smooth weights; typical lambda is 0.001-0.01."; ranker value -> SLOT-SETTINGS baseline bullet "... L2 lambda = 0.001."

OLD 5.4.8: L2 penalizes large weights: loss + lambda x sum(w^2), typical lambda 0.001-0.01.
NEW B1.4.3: L2 regularization penalizes large weights: it adds lambda x sum(weights^2) to the loss and gives smooth weights; typical lambda is 0.001-0.01.

OLD 5.4.8: Baseline: 300 -> 1024 -> 512 -> 256 -> 128, ReLU, L2 = 0.001.
NEW SLOT-SETTINGS: Baseline: 300 -> 1024 -> 512 -> 256 -> 128, ReLU; hyperparameters lr = 0.001, batch = 256, L2 lambda = 0.001.

OLD 5.4.7: Baseline hyperparameters: lr = 0.001, batch = 256, lambda = 0.001.
NEW SLOT-SETTINGS: Baseline: 300 -> 1024 -> 512 -> 256 -> 128, ReLU; hyperparameters lr = 0.001, batch = 256, L2 lambda = 0.001.

OLD 2.1.5: SGD with momentum keeps a velocity (momentum typically 0.9), which speeds up consistent directions and damps oscillation.
NEW B1.5.1: SGD with momentum keeps a velocity: velocity = 0.9 x velocity + lr x gradient, W = W - velocity (momentum typically 0.9); this speeds up consistent directions and damps oscillation, with one learning rate for all weights.

OLD 5.4.6: SGD with momentum keeps a velocity: velocity = 0.9 x velocity + lr x gradient, W = W - velocity; one learning rate for all weights.
NEW B1.5.1: SGD with momentum keeps a velocity: velocity = 0.9 x velocity + lr x gradient, W = W - velocity (momentum typically 0.9); this speeds up consistent directions and damps oscillation, with one learning rate for all weights.

OLD 2.1.5: Adam keeps a running mean of the gradient (m, beta1 = 0.9) and of its square (v, beta2 = 0.999), and divides each step by sqrt(v_hat) + eps, which gives per-parameter step sizes.
NEW B1.5.2: Adam keeps two running averages per weight, the mean of the gradient (m, beta1 = 0.9) and of its square (v, beta2 = 0.999), with bias correction, and divides each step by sqrt(v_hat) + eps, so every weight gets its own step size.

OLD 5.4.6: Adam keeps two running averages per weight (gradient, beta 0.9; squared gradient, beta 0.999) with bias correction, and divides each step by sqrt(v_hat) + epsilon, so every weight gets its own step size.
NEW B1.5.2: Adam keeps two running averages per weight, the mean of the gradient (m, beta1 = 0.9) and of its square (v, beta2 = 0.999), with bias correction, and divides each step by sqrt(v_hat) + eps, so every weight gets its own step size.

OLD 2.1.5: The ranking model uses Adam, in its AdamW form, because it works well with little tuning; its cost is extra memory for m and v.
NEW SLOT-SETTINGS: split over two merged bullets. "The ranking model uses Adam, in its AdamW form, because it works well with little tuning: AdamW defaults (lr 1e-3, betas 0.9 / 0.999) usually work, while SGD needs a careful search over learning rate and schedule." and "The cost of AdamW is memory: m and v are 2 extra values per weight against 1 for SGD with momentum, so a 128 GB embedding table needs about 256 GB of optimizer state."

OLD 5.4.6: AdamW defaults (lr 1e-3, betas 0.9 / 0.999) usually work, while SGD needs a careful search over learning rate and schedule.
NEW SLOT-SETTINGS: The ranking model uses Adam, in its AdamW form, because it works well with little tuning: AdamW defaults (lr 1e-3, betas 0.9 / 0.999) usually work, while SGD needs a careful search over learning rate and schedule.

OLD 5.4.6: The cost is memory: 2 extra values per weight against 1 for SGD with momentum, so a 128 GB embedding table needs about 256 GB of optimizer state.
NEW SLOT-SETTINGS: The cost of AdamW is memory: m and v are 2 extra values per weight against 1 for SGD with momentum, so a 128 GB embedding table needs about 256 GB of optimizer state.

OLD 2.1.6: Cosine annealing is the default: lr(t) = lr_min + 0.5 x (lr_max - lr_min) x (1 + cos(pi x t / T)), starting high and ending low; the ranking model uses it.
NEW B1.6.1 + SLOT-SETTINGS: split by D1. Mechanism -> B1.6.1 "Cosine annealing is the default: lr(t) = lr_min + 0.5 x (lr_max - lr_min) x (1 + cos(pi x t / T)), starting high and ending low."; "the ranking model uses it" -> SLOT-SETTINGS "The ranking model uses cosine annealing in the recommended schedule, warm-up then cosine decay: ..."

OLD 5.4.7: The recommended schedule is warm-up then cosine decay: linear rise from 0 to max_lr over epochs 0-10, cosine decay to min_lr over epochs 10-100, then constant min_lr.
NEW SLOT-SETTINGS: The ranking model uses cosine annealing in the recommended schedule, warm-up then cosine decay: linear rise from 0 to max_lr over epochs 0-10, cosine decay to min_lr over epochs 10-100, then constant min_lr.

OLD 5.4.7: How to change the learning rate when the batch size changes belongs to section 2 (R02 #1).
NEW SLOT-SETTINGS: How to change the learning rate when the batch size changes is covered with the generic batch-size rules (R02 #1). See 2.1.6.

OLD 5.4.5: DCNv2 avoids it: the deep path has only 4 layers with BatchNorm on each, and the cross path's + x_l residual carries gradient through.
NEW SLOT-SETTINGS: DCNv2 avoids vanishing gradients: the deep path has only 4 layers with BatchNorm on each, and the cross path's + x_l residual carries gradient through.

