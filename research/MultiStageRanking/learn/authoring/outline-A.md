# 1 The problem and the system shape
> What problem does a recommender solve, and why does the answer have to be a funnel of stages?

## 1.1 The scale problem [core 1.1]
> Why can the system not simply score every video for every user?

### 1.1.1 Why naive scoring is impossible
> How far is brute-force scoring from the latency budget?
- The catalog has 3 billion videos and the response budget is 200-300ms, so scoring every user-video pair is impossible.
- At 1ms per pair, scoring the whole catalog for one user takes 3 million seconds, about 35 days.
- Even at an extremely optimized 1M pairs per second it takes 3,000 seconds, about 50 minutes per user.
- The required speed is about 10,000x faster than that optimized case.
- This is the candidate generation problem: the system must cut the catalog down before any expensive model sees it.
- The solution is a multi-stage architecture that reduces the candidate count geometrically at each stage.
- A single end-to-end complex model is ruled out, because scoring 3B items with it takes days, not milliseconds.

## 1.2 What the system optimizes [core 1.1]
> Once the scale is fixed, what counts as a good recommendation?

### 1.2.1 Three signals, not one
> Which user signals define a good recommendation, and why is one signal not enough?
- Click-through rate (CTR) is the immediate interest signal: fast feedback and abundant data, but open to clickbait and false positives.
- Watch time is the satisfaction signal: harder to game and correlated with quality, but delayed (5-30 minutes) and noisy.
- Strong engagement (likes, shares, rewatches) is the intent and quality signal: high value, but sparse (2-5% of views) and delayed.
- CTR alone fails, because the model becomes a clickbait optimizer and users leave.
- Watch time alone fails, because it misses early interest and gives slow feedback.
- Engagement alone fails, because at 2-5% it is too sparse to train on.
- The three together capture interest (CTR), satisfaction (watch time) and quality (engagement).
- If only one signal can ship today, ship click, because it is fast, dense and has the shortest feedback delay (collected within about 5 minutes).
  - The known costs of click-only are clickbait risk and a weak quality signal.
  - Add watch time next as the guardrail that catches the clickbait drift that click alone invites.
- How the three signals are combined in one model is covered in 2.3; how they are blended at serving is in 5.5.3 (core 4.3).

### 1.2.2 Training labels and business goals
> Retention, DAU and revenue are the real goals. Why are they not training labels, and how is each kind of metric evaluated?
- Retention, DAU and revenue are the real goals, but they cannot be training labels. So the system checks them in a different place: the A/B test that decides whether a model ships.
- 1. A label must belong to one impression, because the ranker scores one (user, video) pair at a time (example: Monday's 200 rows with click, watch>30s and engagement labels).
- 2. ML metrics (the labels; AUC and log loss of their predictions) belong to one impression and are known within an hour. Business goals (retention, DAU, revenue, ROI) belong to the user, the platform or a campaign and take days to weeks. The labels are proxies.
- 3. Offline evaluation scores the ML metrics on a held-out log (AUC, log loss per head; Precision@10, nDCG@10). The A/B test measures the goals on real users, and re-measures the labels live (core 1.1, 6.1).
- 4. One by one: retention is one answer per user per day, so copying it into 200 rows labels a skipped video like a liked one; DAU is one count per day for the platform (10M); revenue comes from a reserved ad slot (core 5.3) and from subscriptions that belong to the user; ROI is a ratio of totals over a campaign.
- 5. The A/B test reads three tiers (core 4.3): primary (CTR, watch time, engagement rate), guardrail (DAU, session length, D7 retention, churn), business (revenue, creator satisfaction). DAU is a guardrail because one change rarely moves it in two weeks; Treatment C raised engagement by 18.8% while DAU fell by 0.5%, and went to investigation.
- 6. The wider metric set (core 1.1): completion rate favours short videos and is a monitoring metric; watch time is dwell time for video; conversion is closest to revenue but sparse and delayed; ROI is not tracked here; ratings are not collected, and the like is the explicit signal.

### 1.2.3 Why one model for three signals
> Why one model with three heads instead of three separate models, and what does it cost?
- Gains: the plentiful click and watch labels train the shared layers that the rare engagement head reads; related tasks share what they learn; less overfitting (regularization); one model to train, deploy and serve (core 4.1, 4.2).
- Costs: tasks can fight (negative transfer), and loss weights do not fix that, MMoE or PLE does (core 1.4); a loss weight per head, 2.0 / 3.3 / 50.0 here; slower releases, because a retrain for one head changes the shared layers and every head is checked again (core 4.2).

## 1.3 The funnel: three stages [core 1.1]
> Given the scale and the objectives, how is the work split into stages?

### 1.3.1 Jobs, candidate counts and latency per stage
> What does each stage do, on how many candidates, in how much time?
- Retrieval finds relevant candidates: 3B -> 100 in about 50ms, with a simple two-tower model, measured by Recall@100.
- Ranking scores precisely: 100 -> 50 in about 100ms, with a complex model (DCNv2, multi-task), measured by Precision@10 and nDCG@10.
- Re-ranking selects the final slate: 50 -> 10 in about 10ms, with a simple algorithm (MMR), measured by diversity plus nDCG.
- The three model stages total 160ms, and that is model time only.
- End to end, the budgets for network (about 50ms) and client rendering (about 80ms) bring the planned total to about 290ms against a 300ms budget, so only about 10ms is unallocated, not 140ms. These are budgets, the most each stage may take; measured requests are faster (median 120ms). See 8.1.1 (core 6.3).
- Retrieval optimizes recall, because a good item it misses can never be rescued by a later stage, while a marginal item it includes is filtered later.
- Ranking optimizes precision, because the user sees only the top 10 and ranking has the time budget for a complex model.
- The funnel counts here are this system's design, not a fixed rule: a pre-ranking stage can sit between retrieval and ranking when retrieval returns thousands. See 4.9.1 (review R02 entry 8).

### 1.3.2 Why ranking forwards 50 and not 10
> Why does ranking hand re-ranking more items than the user will see?
- Ranking scores 100 videos but sends 50 to re-ranking, so re-ranking has spare videos to pick from.
- Re-ranking applies rules on the whole list: diversity, ad slots, and moderation.
- With only 10 videos, re-ranking can only reorder them. Reordering doesn't change diversity, because the three diversity metrics here (category entropy, creator diversity, intra-list similarity) only look at which videos are in the list, not their order. Picking 10 out of 50 is what lets re-ranking make a real change (See 6.2.2).
- Moderation also needs spares: if a flagged video is removed, re-ranking needs a backup to fill its slot. An ad slot does not: the ad comes from the ad system, and MMR fills the other 9 slots from the pool (See 6.7.2).

### 1.3.3 Retrieval uses several sources, and CF is a principle, not a model
> Where do retrieval candidates come from, and how does CF relate to two-tower?
- One retrieval source (two-tower alone) is not enough, because it misses new items that have no interaction history.
- Example blend for 100 candidates: two-tower 35, content-based 25, item-based CF 15, popularity 15, social 10.
- The blend weights each source by its reliability on the user segment, deduplicates across sources, and keeps coverage across creators and categories.
- Two-tower alone reaches about 50% recall on average; all sources blended reach about 65% on average and 75% for warm users.
- Collaborative filtering (CF) is the principle of learning from user-item interactions ("users who liked X also like Y").
- The two-tower neural network (TTNN) is one architecture that implements CF; matrix factorization and item-based CF are others.
  - Matrix factorization is simple and proven, but cannot use side features and needs a full retrain to embed new users or items.
  - TTNN is more complex, trains in parallel on GPUs, and handles real-time features.
  - Item-based CF is stable, and it needs no user embedding: it works from a user's first watched video, but returns nothing at zero interactions.
- Full treatment of sources and cold start: See 4.6 and 4.8 (core 3.x, 6.4).

## 1.4 The offline problem is not the online problem [core 1.1]
> Why can a model that scores well in training still fail in production?

### 1.4.1 Two different problems
> How do the training problem and the production problem differ?
- The offline problem: given 100M+ historical interactions, predict engagement on a held-out set, measured by AUC, Precision@10 and nDCG@10.
- The online problem: given a real user and a live request, serve the top 10 in 200-300ms, measured by real CTR, watch time and retention.
- The previous model chose every impression in the offline log; in production the new model chooses, and its choices become the next log.
- The gaps fall into three groups: the offline test measures the wrong thing (1.4.2), the world changes after shipping (1.4.3), the training data was not like serving (1.4.4).
- So 0.93 AUC offline does not guarantee a CTR gain online, and an A/B test is required. See 7.7.

### 1.4.2 Group A: the offline test measures the wrong thing
> Which reasons make the offline score itself misleading?
- Missing labels (selection bias): the log only has labels for what the old model showed, so a new model's different picks count as misses.
  - Model A copies the old ordering: nDCG 0.75 offline, -2% CTR online. Model B: 0.68 offline, +3% online.
  - More rows do not help, because the error is a bias, not noise. See 7.7.1.
  - The same pattern: web search (page 2), ads (auction losers), credit scoring (rejected applicants).
- Position ignored: the same video gets about 50% clicks at position 1 and about 10% at position 10, a 5x spread; fixed with propensity weighting. See 3.4.1.
- Label is not the goal: Treatment C raised engagement by 18.8% while DAU fell by 0.5%; the A/B guardrails catch it.
- Each reason is taught with what it is, an example, how to detect it, how to fix it, and what to watch out for.

### 1.4.3 Group B: the world changes after the model ships
> How can offline AUC rise while the platform gets worse, and what else changes once the model is live?
- A feedback loop means the model chooses what to show, and what users click becomes the next training set.
- Example: day 1 gives action 500 slots (1,000 clicks) and cooking 500 slots (900 clicks); day 2 gives action 550 slots (1,150 clicks) and cooking 450 (800 clicks).
  - Action now looks much better, but it also got 100 more slots.
  - By day 10 the split is 800 / 200, and by day 30 it is 950 / 50, so cooking creators get almost no views and stop uploading.
- Offline AUC rises at every retrain, because the test log is made of what the model chose to show. Short-term CTR can rise while long-term retention falls.
- A feedback loop is selection bias repeated across many retrains, with each log more lopsided than the last.
- Three fixes: exploration traffic (for example 1% of slots to random videos), catalog coverage tracked across retrains, and retention as an A/B guardrail.
- Temporal drift: user interests, item popularity and the data change over time. Detect by kind (concept drift: recent accuracy drops, inputs stable; feature drift: feature histograms, PSI, no labels needed; base-rate drift: actual vs mean predicted rate). Handle it with time-aware features, freshness and trending scores, recency-weighted training, sequence models, frequent retraining or online learning, and recalibration when only the base rate moved.
- Label delay: watch time takes 5-30 minutes, engagement an hour or more.

### 1.4.4 Group C: the training data was not like serving
> Which reasons come from training data that does not match serving?
- Feature leakage: a training feature uses data from after the row's timestamp (AUC 0.92 offline, 0.65 in production). Fix with a temporal split and point-in-time features. See 3.5.
  - The same pattern: a fraud model's "chargebacks per merchant" read on the export day counts chargebacks filed later.
- Sample vs population: the test set is dominated by 20-30 year old urban users, while production also serves 50+ rural users. Report metrics by segment.
- Training-serving skew: the same feature computed differently at serving. Detect by logging serving features and comparing with training values; fix the pipeline, do not retrain.

### 1.4.5 Putting it together: the checklist
> A model improves offline and not online: how do you find and fix the reason?
- One table of all 11 reasons: group, how to detect, how to fix.
- Only skew and leakage are training-serving consistency problems. The others need an A/B test, exploration, drift monitoring or retraining.
- Worked case: a watch-time model trained on August logs and deployed in September hits five reasons at once.
  - Label delay, user behavior drift (seasonal), feature drift (creator age, verification rate, upload cadence), feature leakage (a "trending score" from future clicks), sample vs population.
- Every gap gives the same symptom: good offline, worse online. Leakage is large and immediate; drift is slow and often blamed on seasonality.

# 2 Learning foundations
> The funnel needs trained models; what training machinery do retrieval and ranking both rely on?

## 2.1 Neural network training basics [core 1.2]
> What are the parts of a training loop, and what goes wrong in each?

### 2.1.1 Loss, backpropagation and the update
> What are the three steps of one training update?
- Training composes three separate steps that should not be mixed up.
- Step 1 defines the loss, for example Total_Loss = MSE + L2_penalty.
- Step 2, backpropagation, computes dTotal_Loss/dweights with the chain rule.
- Step 3, gradient descent, updates the weights: weights -= lr x gradient.

### 2.1.2 Activation functions
> Why do layers need non-linear activations, and which one goes where?
- Stacked linear layers are still linear, so activation functions are needed to learn non-linear relationships.
- ReLU(x) = max(0, x) is simple, fast and sparse, and is used in hidden layers.
- Dying ReLU is ReLU's failure: neurons stuck at 0 when x < 0 stop learning; LeakyReLU fixes it with a 0.01 slope for x < 0.
- sigmoid(x) = 1 / (1 + e^(-x)) outputs in (0, 1) and is used for binary outputs, but its gradient vanishes at the extremes.
- softmax(x_i) = e^(x_i) / sum_j e^(x_j) sums to 1 and is used for multi-class outputs.
- Hidden layers use Dense + ReLU; the output layer is Dense only, with sigmoid or softmax applied afterwards, because raw (possibly negative) scores must be preserved.

### 2.1.3 Vanishing and exploding gradients, and normalization
> Why do deep gradients vanish or explode, and how does normalization stop it?
- Each weight gets its own gradient: (gradient at the unit it feeds) x (the input it multiplied). The gradient at a unit is passed back as (gradient at the next unit) x weight x activation slope (review R02 entry 42).
- Backprop multiplies one gradient term per layer, and repeated multiplication is unstable in both directions.
- Vanishing: sigmoid's derivative at its extremes is about 0.007, so after 10 layers the gradient is about 0 and early layers stop learning.
- Exploding: large weights multiply up (to about 3.6e16 after 10 layers in the example), so weights become NaN or Inf and training dies in one step.
- Detect it by logging the gradient norm per layer: early-layer norms trending to 0 means vanishing; a norm jumping orders of magnitude between steps means exploding.
- Fixes, each aimed at one factor: ReLU (slope), normalization (value size), few layers (number of factors), residual connections (a path that skips the product), good initialization and a lower learning rate (weight size), gradient clipping (caps exploding gradients only) (review R02 entry 43).
- Normalization keeps activations, and so gradients, in a workable range of roughly 0.1 to 10.
- BatchNorm normalizes each feature across the samples in the batch, then rescales with learned gamma and beta.
- LayerNorm normalizes each sample across its features; it has no train/test mismatch and works with any batch size, which is why Transformers use it.
- The ranking model uses BatchNorm, because it trains with large batches (100-1000), so batch statistics are reliable. See 5.3.8 (core 4.6).
  - BatchNorm keeps how each user compares with other users on the same feature; LayerNorm removes each user's overall level and spread (review R02 entry 3).
  - At serving BatchNorm must use the statistics saved in training, because the ~100 candidates of one request are not a random sample.
- L2 normalization (x / ||x||_2) scales embeddings to unit length, so dot product equals cosine similarity; retrieval embeddings use it.

### 2.1.4 Regularization and overfitting
> How do you see overfitting, and which tools fight it?
- Overfitting has one signature: training loss keeps falling while validation loss stops falling, then rises.
  - Example: validation goes 0.52, 0.48, 0.47, 0.51, 0.55; keep the epoch-3 checkpoint (0.47), because the plateau is the signal and the rise confirms you went too far.
- Dropout randomly zeroes a fraction p of neurons during training only; ranking models typically use p = 0.3.
- Use inverted dropout (scale by 1 / (1 - p) during training), because test-time code then needs no correction; PyTorch and TensorFlow do this by default.
- L2 regularization adds lambda x sum(weights^2) to the loss and gives smooth weights; the ranking model uses L2 = 0.001.
- L1 regularization adds lambda x sum(|weights|) and drives some weights to 0, which selects features.
- Early stopping saves the checkpoint at the best validation loss and stops when it plateaus.
- The three stack, because they act in different places: L2 is a term in the loss, dropout acts in the forward pass, and early stopping is a decision outside the loss.
- Train loss falling with validation loss rising can also be concept drift, which needs a different fix. See 3.4.3.

### 2.1.5 Optimizers
> How does each optimizer turn a gradient into a weight change?
- Plain gradient descent (w -= lr x gradient) is simple but slow, oscillates and gets stuck.
- SGD with momentum keeps a velocity (momentum typically 0.9), which speeds up consistent directions and damps oscillation.
- Adam keeps a running mean of the gradient (m, beta1 = 0.9) and of its square (v, beta2 = 0.999), and divides each step by sqrt(v_hat) + eps, which gives per-parameter step sizes.
- Adam's bias correction is needed because m and v start at 0; without it the early steps are too large, not too small: 3.16x at t = 1, about 6.6x near t = 12, and still above 3x until about t = 115 (constant gradient).
- Epsilon goes outside the square root, sqrt(v_hat) + eps, which floors the denominator at 1e-8; inside the root the same 1e-8 floors it at 1e-4, 10,000 times higher, so the two placements are different formulas.
- The ranking model uses Adam, in its AdamW form, because it works well with little tuning; its cost is extra memory for m and v.

### 2.1.6 Learning rate schedule and batch size
> How should the learning rate change over training and with batch size?
- A fixed learning rate is too slow early or overshoots late, so the rate is changed during training.
- Cosine annealing is the default: lr(t) = lr_min + 0.5 x (lr_max - lr_min) x (1 + cos(pi x t / T)), starting high and ending low; the ranking model uses it.
- FIXED(R02 #1) A bigger batch gives fewer steps of the same length, because the update uses the mean gradient over the batch.
  - 10M rows at batch 32 is 312,500 steps per epoch; at batch 256 it is 39,062, 8x fewer steps of the same size.
- FIXED(R02 #1) So when the batch grows by k, raise the learning rate to keep the distance covered per epoch.
  - SGD with momentum: lr x k (linear scaling, Goyal et al. 2017).
  - Adam or AdamW: lr x sqrt(k) or less, because Adam already divides each step by recent gradient size.
- FIXED(R02 #1) Warmup (a linear ramp over the first epochs, then cosine decay) is required once the rate is scaled up, because without it the loss spikes or goes NaN in the first few hundred steps.
- FIXED(R02 #1) Raising the batch without raising the rate makes the model underfit in the same epoch budget, which explains most of the old "large batches generalize worse" finding.
- FIXED(R02 #1) Linear scaling breaks past a problem-dependent critical batch size (about 8k for ImageNet), where LARS or LAMB is needed.
- FIXED(R02 #1) InfoNCE is the exception: a bigger batch adds negatives and changes the loss itself, so neither rule applies; re-tune learning rate and temperature together.
- FIXED(R02 #1) Example: ranking at batch 256, lr 0.001 with AdamW, moving to 1024, gives lr 0.002 by the square-root rule, with warmup kept.

## 2.2 Contrastive learning for retrieval [core 1.3]
> How is the retrieval model trained so that it can score 3B items it never saw as classes?

### 2.2.1 Why contrastive loss and not cross-entropy
> Why must retrieval learn a ranking rule instead of class identities?
- Cross-entropy over K classes learns class identities, so it cannot score the 3B items that were never classes in training.
- Contrastive loss (InfoNCE) learns a ranking rule, "the positive scores above random negatives", and that rule transfers to any item.
- The negatives are not unseen items: they are real items, usually from other users in the same batch.
- The negatives are treated as noise, samples from a random-item distribution, and at inference any random item is also noise, so the rule transfers.

### 2.2.2 The InfoNCE loss
> What exactly does the InfoNCE loss compute?
- L = -log( exp(sim(u, i+)/tau) / [ exp(sim(u, i+)/tau) + sum_j exp(sim(u, i-_j)/tau) ] ).
- u is the user embedding, i+ the item the user interacted with, i-_j the negatives, tau the temperature.
- sim is cosine similarity, which L2 normalization turns into a dot product.
- The numerator pushes the positive score up; the denominator makes the positive compete with the negatives.
- The model does not collapse, because the loss always pushes negatives down, so it learns to score random items low.

### 2.2.3 In-batch negatives and batch size
> Where do negatives come from cheaply, and what really limits batch size?
- In a batch of 32 (user, positive) pairs, each user's negatives are the other 31 users' positives, so negatives cost no extra sampling.
  - 32 x 31 = 992 score computations instead of 32 x 100 = 3,200, and the bigger saving is that 32 item encodings are reused instead of encoding 3,200 items.
- FIXED(R02 #4) The gradient on each negative is its softmax probability, and these sum to about 1 across all negatives whatever N is.
- FIXED(R02 #4) So adding negatives does not shrink the total push-down; it redistributes it, and it concentrates on the high-scoring (hard) negatives.
- FIXED(R02 #4) The "each negative gets 1/N" picture holds only at initialization, when all negatives score the same.
- FIXED(R02 #4) More negatives is better in principle, because the InfoNCE bound on mutual information improves with log(N) and a large N approximates a softmax over the whole catalog.
  - Evidence: training at batch 4096 works; SimCLR (4096-8192) and CLIP (32768) keep improving at large batches.
- FIXED(R02 #4) What limits batch size is GPU memory, false negatives (more in-batch items the user would have liked, labelled negative), cost per unit gain within a 6-12h retrain window, and re-tuning of learning rate and temperature.
- The production band for this system stays at batch 128-256, as a budget decision, not a property of InfoNCE.
- FIXED(R02 #1) At a fixed learning rate a bigger batch takes fewer steps of the same size, not fewer larger steps, so it covers less ground per epoch and the learning rate must be raised. See 2.1.6.
- In-batch negatives are mostly random, while inference faces hard negatives (similar items the user did not pick). See 2.2.5.

### 2.2.4 Popularity bias and the logQ correction
> What bias do in-batch negatives add, and how is it removed?
- In-batch negatives are other rows' positives, so popular items are sampled as negatives in proportion to their popularity.
- At equal scores in a batch of 100, an item in 50% of rows is pushed down about 50x harder than an item in 1% of rows, so the model under-scores popular items.
- The fix (Yi et al., RecSys 2019) changes every logit in the row, positive included, at training: logit_j = (u . v_j)/tau - log(p_j).
- log(p_j) is negative, so the correction raises every logit and raises rare items most.
- Example at score 1.0: item A (p = 0.50) gets +0.69, exp = 5.44, x 50 appearances = about 272; item C (p = 0.01) gets +4.61, exp = 272, x 1 appearance = 272.
- The total push then depends only on the score, because appearances grow with p_j and each push shrinks with p_j.
- WEAK p_j is the item's frequency over the training stream, not its count in the current batch.
  - A 1-in-10,000 item reads at least 1/100 whenever it appears in a batch of 100, so an in-batch count would under-correct it by 100x.
  - Estimate p from a large window, or as 1 / average number of batches between the item's appearances.
- Multiplying every p by a constant changes nothing, because it adds the same term to every logit and softmax ignores a constant shift.
- Apply the correction at training only, because serving scores the full index and there is no sampling to correct.

### 2.2.5 Hard negatives inside InfoNCE
> How are mined hard negatives added to InfoNCE? Answered where they are used, in retrieval training.
- Mined hard negatives are extra terms in the InfoNCE denominator, next to the in-batch negatives. The full mechanics (shared mining, rank band, no logQ, temperature) are in 4.4.3.

### 2.2.6 Temperature
> What does temperature do to the softmax and its gradient?
- Temperature tau divides the similarity scores before the softmax and controls how sharp the softmax is.
- Temperature decides how the push is split among the negatives, not how many negatives the model learns from.
- Example scores [0.10, 0.05, 0.03]: at tau = 1.0 the softmax is [0.347, 0.330, 0.323], nearly uniform, so the two negatives get almost the same push (1.02 to 1).
- At tau = 0.07 the same scores give [0.538, 0.264, 0.198], so the positive carries 54% instead of 35%, and the closer negative gets 1.33 times the push of the farther one.
- The gradient on each score is (share - label) / tau. The sharper softmax has the smaller error (0.462 against 0.653 on the positive); the gradient at tau = 0.07 is about 10x larger only through the 1/tau factor, which Adam mostly cancels.
- A low tau is needed because embedding similarities sit in a narrow band, and without rescaling the softmax is nearly uniform, so the close negatives get almost no extra push.
- tau = 0.02 is too sharp: a row's loss is near 0 once its positive leads by a small margin, so the loss goes flat early; tau = 0.5 is too soft: every negative gets about the same push, so convergence is slow; tau = 0.07 is the default.
- The practical range is tau = 0.05-0.10, found empirically across retrieval tasks.
- Loss plateauing early means tau is too low (raise it); slow convergence means tau is too high (lower it).

### 2.2.7 Temperature or learning rate: which to adjust
> When training stalls, is it the temperature or the learning rate?
- A loss curve that oscillates means the learning rate is too high.
- A loss curve that is smooth and then flat means the temperature is too low.
- Validation recall plateauing before the loss stops means the temperature is too low.
- Validation recall still improving, but slowly, means the temperature is too high or the learning rate is too low; both give smooth, slow convergence. An oscillating curve, not slow progress, is the sign of a learning rate that is too high.
- If unsure, halve the learning rate and retrain 5 epochs: if oscillation stops and loss improves it was the learning rate; if it still plateaus it was the temperature.
- Tune temperature first, because its search space is smaller, then the learning rate.

### 2.2.8 Embeddings for new items
> How good is the embedding of an item with little or no history?
- The model can embed a new item, but quality depends on how much training data its inputs had.
- A new video from a popular creator (100K interactions) gets a better guess, because the creator input is well trained, though the video's own ID part is still untrained.
- A video from a new creator (0 videos in training) gets a weak, generic embedding, because there was nothing to learn from.
- So new items need content features (duration, category, hashtags) and other retrieval sources (popularity, content-based). See 4.8 (core 3.6, 6.4).

## 2.3 Multi-task learning and signal combination [core 1.4]
> How does one model learn from the three signals of 1.2 at once?

### 2.3.1 The combination problem and three approaches
> What are the ways to turn three signals into one model?
- Training-set rates: CTR 50%+, watch 30% of impressions (60% of clicks), engagement 2-5%.
- Approach 1, multi-task learning: separate heads with explicit loss weights.
- Approach 2, composite label: one binary label from domain logic, positive = (click AND watch > 30s) OR engagement.
- Approach 3, ensemble at inference: a weighted combination of separately predicted probabilities.
- Multi-task shows per-task metrics, so conflicts are visible early, and its weights can be tuned; its cost is more complexity and more hyperparameters.
- A composite label is simpler and embeds domain logic, but it hides task-level metrics, so conflicts cannot be seen, and changing it needs relabelling and retraining.
- The production choice is multi-task. See 3.2.2 for the label side.

### 2.3.2 Positive and negative transfer
> When do tasks help each other, and when do they fight?
- Positive transfer: CTR and watch time share an "interest" signal, so learning one helps the other.
- Negative transfer: CTR and engagement conflict, because a short promo video gets high CTR from curiosity and low engagement, so their gradients pull in opposite directions.
- Class imbalance amplifies the conflict: CTR is 50% positive in the training set and engagement 2%, so the push toward the engagement positive class is about 25x weaker.
- The 50% click rate is the training-set rate after negative downsampling; the product rate is 8.5%. See 3.1.2.
- The total gradient is not proportional to the positive rate, because negatives also contribute (for BCE the per-example term is p - y); only the push toward the rare positive class is about 25x weaker.

### 2.3.3 Detecting negative transfer
> What measurements show that tasks are conflicting?
- Sign 1: losses diverge, for example CTR loss falls 0.50 -> 0.30 while engagement loss stays 0.80 -> 0.75.
- Sign 2: per-task recall diverges, for example 0.85 for CTR vs 0.50 for engagement.
- Sign 3: gradient imbalance: about 64 click positives vs about 2.6 engagement positives per batch of 128, a ratio of about 25x.
- Name the root cause precisely: "CTR and engagement conflict", not "watch time conflicts", which is a symptom of CTR dominance.

### 2.3.4 Task weighting strategies
> How are task loss weights set, and which layer owns rare positives?
- Equal weighting fails under imbalance: the push toward click positives is about 25x the push toward engagement positives (64 vs 2.56 positive rows per batch of 128), so engagement positives are about 2.4% of the positive rows and are effectively ignored. The total gradient is not that small, because negatives contribute too.
- Inverse-frequency weighting sets weight = 1 / positive_rate: CTR 2.0, watch 3.3, engagement 50.0.
  - Total_Loss = 2.0 x L_ctr + 3.3 x L_watch + 50.0 x L_engagement.
  - It handles imbalance from step 1, but the weights are fixed and do not adapt.
- Loss-weighted (dynamic) weighting sets weight proportional to the current loss, so a struggling task gets more weight; it adapts but can oscillate.
- FIXED(R02 #20) Inverse-frequency task weights and pos_weight both target rare positives, so using both corrects the same imbalance twice.
- FIXED(R02 #20) Use one correction, never both. The running example uses inverse-frequency task weights 2.0 / 3.3 / 50.0 with no pos_weight. The alternative is pos_weight inside each head plus task weights that state priority only. See 5.4.3 (core 4.7).
- Training loss weights are not the serving blend weights; blend weights are config tuned online. See 5.5.3 (core 4.3).

### 2.3.5 Over-weighting, and the order to try strategies
> What does a too-high task weight look like, and which strategy comes first?
- A task weight set too high (for example 100) makes that one task overshoot and oscillate, while the others converge smoothly.
- One task oscillating means that task's weight is wrong; all tasks oscillating means the learning rate is wrong.
- Fix by reducing the weight (100 -> 50 -> 30) or capping dynamic weights; lowering the learning rate also works but slows every task.
- Before training, use inverse frequency, because positive rates are known and losses are not yet.
- During training, monitor per-task losses: keep inverse frequency if stable, switch to loss-weighted if they diverge.
- For the weekly batch retrain, return to inverse frequency, because it is simpler and reproducible.
- Example: engagement weight 20.0 (the 5% end of the band) degrades engagement, so first retune to 10.0, and switch to loss-weighted only if that fails.
- Escalate only when the simpler strategy fails, because dynamic weighting adds an oscillation failure.

### 2.3.6 Weighting at scale: many heads
> How does task weighting change with a hundred heads? Answered in the ranking stage, where the heads live.
- At about 100 heads, loss normalization, tiers, uncertainty weighting / DWA and MMoE / PLE replace hand-set weights. The full treatment is in 5.2.4.

### 2.3.7 Temperature does not balance tasks
> Why is temperature the wrong knob for task imbalance?
- Temperature works within one task (softmax sharpness); task weights work between tasks (share of the total gradient).
- Temperature belongs to the InfoNCE softmax in retrieval; the ranking heads have no temperature knob.
- Even a sharper within-task gradient still enters the total as weight_engagement x gradient, so CTR would still dominate.
- Use temperature when one task's softmax is too flat to separate the positive from close negatives, and task weights when one task drowns out another, because using the wrong one wastes a tuning cycle.

# 3 Data and features
> The models of section 2 need training data; how are raw logs turned into features, labels and splits without bias or leakage?

## 3.1 Raw data and sampling [core 2.1]
> What arrives from production, and how is it reduced to a trainable dataset?

### 3.1.1 Sources and pipeline
> What raw data arrives, and what stages turn it into training data?
- Scale: 500M users, 50M creators, 3B videos, 100M+ interactions per day.
- Pipeline: raw events -> filter and clean (remove bots, errors) -> feature engineering -> labeling (multi-task labels) -> temporal split -> training.
- 100M interactions per day cannot all be trained on, so the pipeline takes a stratified sample.

### 3.1.2 Stratified sampling and two click rates
> How is the daily log reduced, and why are there two click rates?
- The sample is 10M interactions (10%), drawn with a fixed random seed so it is reproducible.
- Stratify by label, so the sample keeps the full log's label rates and downsampling starts from the true class ratio.
- Stratify by creator inside each label stratum, so the sample does not collapse onto head creators.
- After sampling, negatives are downsampled to one negative per positive. See 9.2 (core 7.1).
- The product click rate is 8.5%; the training-set click rate after downsampling is 50%; both are correct and describe different datasets.
- Training-set rates: 50% click, 30% clicked and watched > 30s, 2% engagement.
- Watch and engagement are conditional on a click, so their rates cannot exceed the click rate.

## 3.2 Labels [core 2.4, 2.5]
> What does each stage learn to predict, and when is each label known?

### 3.2.1 Different labels per stage
> What label does each stage train on, and why?
- Retrieval uses a binary click label, because click is the fastest feedback and keeps training simple for a high-recall goal.
- Click labels are noisy (clickbait gets clicks), and retrieval accepts that, because ranking filters low-quality clicks.
- Ranking uses three heads: is_click (binary), watch_duration > 30s (binary), and engagement type (4-class softmax: none / like / share / rewatch).
- P(any engagement) = 1 - P(none), not the largest softmax entry. See 5.5.1 (core 4.5).

### 3.2.2 Multi-task heads vs composite label
> Why keep separate task heads instead of one combined label?
- Multi-task: L = w_ctr x L_ctr + w_watch x L_watch + w_eng x L_eng, with per-task metrics and weights that can change.
- Multi-task shows conflicts early, for example CTR up while watch down signals clickbait.
- Composite: positive = (click AND watch > 30s) OR engagement, trained with one BCE head.
- The composite loses information, is locked at label time, and hides per-task performance.
- The production choice is multi-task, because it keeps flexibility and monitoring. See 2.3.1.

### 3.2.3 Watch time: raw duration vs completion rate
> How should watch time be measured so long videos do not win by default?
- Raw duration favors long videos: 25s of a 30s video and 500s of a 10-minute video are both 83% completion, but raw duration says the second wins by 20x.
- FIXED(R02 #24) Completion rate measures satisfaction relative to length, but it favours short videos: a viewer who leaves after 15 seconds gives a 30-second video 50% and a 10-minute video 2.5%. Neither raw seconds nor completion rate is length-neutral.
- This system trains the watch_duration > 30s head and tracks completion rate as a monitoring metric, because the fixed threshold is simpler and is what shipped.

### 3.2.4 Feedback delay
> Why do labels arrive at different speeds, and what does that break?
- FIXED(R02 #10) A click happens seconds after the impression; the online pipeline waits about 5 minutes to collect click labels for a batch.
- Watch time is known in 5-30 minutes, when watching stops.
- Engagement takes 1+ hour, because likes, shares and rewatches can come after the video ends or hours later.
- A positive label is final when the action happens, but a negative is final only after the action window closes.
- So training on recent impressions records late positives as 0, which makes engagement look rarer than it is (false negatives).
- This is why online training uses clicks only, and why evaluation leaves a gap between training end and test start. See 7.6.3 (core 6.1).

### 3.2.5 Online and offline retraining
> Why run two retraining schedules, and what does each buy?
- Online training here means batch retraining every 6-12 hours on the latest logs; the model is not updated per event and no request waits on it.
- Online runs use clicks only (about 5 minutes of label wait), because they buy freshness: viral videos and creator momentum.
- Offline runs are weekly, wait about 24 hours for complete labels, and train on click, watch time and engagement.
- Online alone drifts toward clickbait, because nothing in click labels penalizes people leaving; the weekly offline run corrects it.
- Offline alone misses trends, because a video viral on Tuesday is invisible to a model last trained on Sunday.

### 3.2.6 Watch time is the clickbait alarm
> Which metric detects clickbait drift between retrains?
- Click is useless as an alarm, because it is the training signal and clickbait drift makes it go up.
  - Example: an honest video gets 5 clicks x 240s = 1,200s watched; a clickbait video gets 20 clicks x 6s = 120s; a click-only model prefers the clickbait.
- Watch time is the alarm, because it moves opposite to clickbait.
- Engagement confirms but is too sparse (2-5% of views) to alarm quickly.
- Alarm on the divergence: clicks up and watch down is clickbait drift; both up is a better model; both down is something else broken.
- After each online retrain, measure watch time on a held-out set and alarm if it drops more than 2%, then review or roll back.
- The weekly offline retrain on all three signals resets the baseline; the A/B test remains ground truth.

## 3.3 Features [core 2.2, 2.3]
> What inputs describe users, videos and context, and how are they encoded?

### 3.3.1 Feature categories and importance
> What features describe users, videos and context, and which matter most?
- User features (55): demographics, history (watch history length, average duration, engagement rate, favorite categories, creator affinity), and temporal patterns.
- Video features (235): ID, creator, duration, category, upload time, text/image/speech encodings, views in windows (24h, 7d), trending rank, creator reputation.
- Context features (10): time of day, day of week, feed position, session length, device type.
- Tier 1 (critical): user and video IDs.
- Tier 2 (high): user history, video popularity, user-video affinity.
- Tier 3 (medium): time of day, device type, category; Tier 4 (low): upload time, language.

### 3.3.2 Sparse vs dense
> Which features are sparse, which are dense, and why does it matter?
- Dense features store every value: one-hot age group, numeric counts, and text or image embeddings (768 dims, essentially all non-zero).
- Sparse features store only non-zero entries: favorite categories (3 of 1000), creator affinity (100 of 50M creators), hashed title n-grams (a few hundred of 2^20 buckets).
- Neural embeddings (BERT, CLIP, ResNet) are dense by construction; only ID-like and bag-of-token features are truly sparse.
- 10M interactions x 300 features = 3B feature values, so sparse storage of ID-like features saves memory and compute.

### 3.3.3 Embedding size for categorical features
> How large should a categorical embedding be, and where do the constants come from?
- dim = min(64, max(4, cardinality // 2)).
- Examples: creator_id (50M) -> 64, user_id (500M) -> 64, video_category (30) -> 15, age_group (4) -> 4.
- The constants are measured, not derived: 32 is good, 64 is the best trade-off, 128 gives about +5%, 256 gives about no gain at 4x memory.
- // 3 loses information and // 1 overfits, so // 2 is the ratio that held up in practice.

### 3.3.4 Scaling continuous features
> How are numeric features scaled into a common range?
- Log scaling, ln(x + 1), is for power-law features such as views: [100, 1000, 10,000, 100M] -> [4.6, 6.9, 9.2, 18.4].
- Min-max scaling, (x - min) / (max - min), is for bounded features: ages [18, 35, 50, 75] -> [0, 0.30, 0.56, 1.0].
- Use log for unknown or highly skewed distributions and min-max for known bounds.
- Log scaling alone is not normalization, because its outputs are still far from [0, 1]; follow it with z-score or min-max.
- All features should end in comparable ranges (about [-1, 1] or [0, 1]), so gradients flow evenly.

### 3.3.5 Text and image encodings
> How are text and images turned into model inputs?
- Text (title + description): BERT -> 768-dim -> project to 64-dim -> L2 normalize.
- Image (thumbnail): ResNet-50 -> 2048-dim -> project to 64-dim -> normalize.
- Encoder choice (CLIP vs BERT vs ResNet) is in 10.2 (core 8.2).

## 3.4 Bias and drift in the data [core 2.5]
> Even with correct labels and features, how does the data misrepresent what users want?

### 3.4.1 Position bias
> How does feed position distort click labels?
- Click rate depends on feed position: 50% at position 1, 30% at position 5, 10% at position 10, a 5x spread for the same video and user.
- The fix is propensity weighting. See 7.2.3 (core 6.1).

### 3.4.2 Selection bias
> How does the old system shape the new system's training data?
- Training data reflects the old system's choices: it recommended action, action got clicks, and the new model learns "action is good".
- The fix is exploration: show some items at random to collect unbiased data.
- Repeated across retrains, selection bias becomes the feedback loop of 1.4.2.

### 3.4.3 Concept drift vs overfitting
> How do you tell concept drift from overfitting when the curves look the same?
- Both show train loss falling and validation loss rising, but they have opposite fixes.
- Overfitting memorizes training-set noise, so regularize (dropout, L2, early stopping).
- Drift memorizes the training period, so retrain more often, because stronger regularization does not make August data describe September.
  - Example: train Aug 1-25 (action), later period Aug 26-31 (back-to-school, educational), split into validation 26-28 and test 29-31.
- Suspect drift when the validation period differs structurally: season, holiday, launch, new creator cohort.
- Direct test: also score a held-out slice from the training period.
  - Overfitting is bad on both: train 0.20, same-period 0.45, later 0.47.
  - Drift is fine on the same period and bad later: train 0.30, same-period 0.31, later 0.45.
- Handle drift by watching validation loss as an early warning, retraining online every 6-12h, and treating the A/B test as ground truth.

## 3.5 Splitting without leakage [core 2.6]
> How is the data split so that offline scores predict production?

### 3.5.1 Temporal split
> How is the data split so evaluation imitates production?
- Split by time: train Aug 1-25 (about 81%), validate Aug 26-28 (about 10%), test Aug 29-31 (about 10%).
- Production always predicts the future from the past, so evaluation must do the same.

### 3.5.2 Three typical leakage cases
> How does future information get into training, and how is each case fixed?
- Leakage means the model sees, in training or offline testing, information it will not have at serving time.
- Case 1, random split: a test row is a user's Aug 2 click, but training holds the same user's Aug 10-30 sessions, so training has already seen what they liked later.
- Case 2, features computed after the cutoff: "total views" computed once on Sept 1 shows 5 million views on an Aug 3 row for a video that had 2,000, so the feature reveals future popularity.
  - Fix: compute every feature as of the row's own timestamp (point-in-time correctness); a nightly job joined by date is safe, one later run backfilled to every date leaks.
- Case 3, an upstream model trained on all data: item embeddings from a two-tower model trained on the whole month already learned the test-period clicks.
  - Fix: train any model that produces a feature only on data before the cutoff.
- A correct time split of the rows is necessary but not sufficient, because features and upstream models can still use data after the cutoff.
- The symptom of all three is offline far better than online: AUC 0.92 offline vs 0.65 in production.
- Every input to a row must be computable from data that existed before that row's timestamp.
