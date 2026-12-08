# 5 Ranking stage
> Retrieval hands over about 100 candidates chosen for recall; how does the ranker score them precisely enough to pick the best 50, and how are its several predictions turned into one order?

## 5.1 The ranking problem [core 4.1]
> What job does ranking do that retrieval cannot, and what exactly does it predict?

### 5.1.1 The job: from recall to precision
> Why is there a second, heavier stage after retrieval, and what does it optimize?
- Retrieval cuts 3B videos to 100 candidates and optimizes recall, so the relevant items are somewhere in the set.
- Ranking scores the 100 candidates and forwards the top 50 to re-ranking, so it optimizes precision and puts the best first.
- Two stages exist because the expensive model can only run on a few items: retrieval scales to billions, ranking scales to hundreds.
- Retrieval uses simple embeddings; ranking uses deep features and feature interactions, because it has a per-candidate budget to spend.
- Each stage optimizes its own objective: recall for retrieval, precision of the order for ranking.
- The ranker gets about a 100ms budget per request, which is what allows a heavier model than retrieval (see 5.5.5).
- Re-ranking after this stage is covered in section 6; the funnel shape as a whole is in section 1.

### 5.1.2 Click, watch time and engagement
> What does the ranker predict, and why three signals instead of one click label?
- The ranker predicts three signals instead of one click/no-click label, because each one alone optimizes the wrong thing.
- CTR (click-through rate) is binary: did the user click; it tells whether the item looks interesting.
  - CTR alone leads to clickbait, because users click and then leave.
- Watch time is trained as a binary label, watched more than 30 seconds, not as seconds; it tells whether the item satisfied the user.
  - Watch time is the best single primary metric, because it captures satisfaction rather than curiosity.
  - Watch time alone misses discovery, because users keep engaging with what they already like and do not explore.
- Engagement is multi-class: none / like / share / rewatch; it tells whether the item drives platform activity.
  - Engagement alone is too rare to learn from: only 2-5% of views get engagement.
- The three labels arrive at different speeds: clicks fast, watch time after 5-30 minutes, engagement after hours.
  - FIXED(R02 #10) The click itself happens seconds after the impression; the online pipeline waits about 5 minutes to collect click labels. See 3.2.4.
- Together the three signals balance interest, satisfaction and platform health.
- Why watch time, not CTR, is the alarm for clickbait is covered in section 3 (core 2.4).

## 5.2 Objectives: how to combine the signals [core 4.1, 4.2, 4.4]
> Given three signals, should the model learn one label or three heads, and how much should each head count during training?

### 5.2.1 Multi-task learning: one model, three heads
> How does one model learn all three signals while keeping them separate?
- The chosen design is one shared network with three task heads: CTR head (sigmoid) -> P(click), watch head (sigmoid) -> P(watch>30s), engagement head (softmax) -> P(none / like / share / rewatch).
- User, item and context features feed one shared representation, and all three heads read from it.
- Training loss: L = w_CTR x L_CTR + w_watch x L_watch + w_eng x L_eng.
  - L_CTR and L_watch are binary cross-entropy; L_eng is softmax cross-entropy over the 4 classes.
- Advantage 1, per-signal visibility: each head is monitored separately, so a conflict shows early (CTR up and watch time per click down is the clickbait signal).
- Advantage 2, flexible weighting: the loss can up-weight the rare head, and a separate serving blend combines the heads without retraining.
- Advantage 3, transfer: the shared layers learn from all three signals, so the rare engagement head benefits from the CTR and watch signals.
- Per-head offline metrics: AUC and log loss for each head; the engagement head is scored on P(any engagement) = 1 - P(none). See section 7 for the metrics themselves.
- Costs: loss weights must be tuned, and a badly set weight can make a head's loss oscillate.
- The production choice is multi-task, because per-task metrics, flexible weights and early conflict detection outweigh the extra complexity.

### 5.2.2 Alternatives to multi-task heads
> What are the other ways to combine the signals, and why are they not the default?
- Composite binary label: positive = (clicked AND watched>30s) OR engagement; negative = every other row, including a click watched under 30s with no engagement; train one BCE classifier.
  - It is simple, with one loss, one head and a label fixed at data time.
  - It loses information, because three signals become one bit.
  - It is hard to debug, because you cannot tell which signal is failing, and hard to re-weight after seeing results.
- Separate models plus a serving ensemble: train three independent binary classifiers, then blend at serving, e.g. 0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x (1 - P(no engagement)).
  - Serving costs more: three full forward passes per candidate, where multi-task heads need one pass through the shared layers (core 4.1).
  - Blend weights can be A/B tested without retraining and personalized per user segment.
  - The models do not share a representation, so they miss relationships between the signals and cannot enforce trade-offs during training.
- Learning-to-rank: train directly on a ranking metric such as nDCG or MRR with a pairwise or listwise loss.
  - It optimizes the ranking objective directly.
  - It is complex to implement, hard to combine with several business signals, and less interpretable than multi-task heads.
- Multi-task heads keep the strengths of the ensemble (serving-time blend) and add a shared representation, which is why they are the default.

### 5.2.3 Loss weights for three heads
> With three heads, how much should each head count in the training loss?
- Core sets loss weights by inverse frequency at the training-set positive rates 50% / 30% / 2%: w_CTR = 2.0, w_watch = 3.3, w_eng = 50.0.
- The rare head gets the largest loss weight, because with equal weights the CTR head supplies about 25x the positive-class signal of the engagement head and engagement learns almost nothing.
- A smaller weight on engagement makes that worse, so the 0.5 / 0.3 / 0.2 serving weights must never be reused as loss weights.
- Retune by watching per-task losses: if only one head oscillates, lower its weight; if all oscillate, the learning rate is too high; if one worsens while others improve, switch to loss-based weighting (see section 2, core 1.4).
- Loss weights decide what the model learns, and changing one needs a retrain.
- Loss weights are not the serving blend weights (0.5 / 0.3 / 0.2); the blend is a config change made after training (see 5.5.3).
- Never A/B test loss weights the way blend weights are tested, because each arm needs its own trained model and its own calibration.
- FIXED(R02 #20) Inverse-frequency task weights and pos_weight both correct for rare positives, so using both on the same head corrects the rarity twice; use one.
  - The running example uses the 2.0 / 3.3 / 50.0 inverse-frequency task weights with no pos_weight.
  - The alternative is pos_weight inside each head (see 5.4.3), with task weights that state priority only (R02 #17, #20).
- WEAK Loss weights vs blend weights vs calibration: three separate steps that have been confused before (weakness 04, "Calibration vs blend weights").

### 5.2.4 Multi-task weighting at many heads
> How does weighting change when there are a hundred heads instead of three?
- FIXED(R02 #16-18) At about a hundred heads the three-task recipe breaks, because nobody can hand-set, A/B sweep or watch a hundred weights, and a hundred tasks give about 5,000 task pairs that might conflict.
- FIXED(R02 #16-18) Step 1 is to make the losses comparable automatically, because heads in different units give wildly different loss sizes.
  - Example: BCE 0.31, MSE on raw seconds 156, CE 0.49; the MSE head is 99.5% of the total only because of its units.
  - Cheapest fix: divide each loss by its own running mean over recent batches, so every head reads about 1 (O(1)).
  - Use a running mean, not the step-0 value, because losses shrink during training and a fixed divisor stops matching the losses after a 10x drop.
  - Treat the running mean as a constant in the gradient, or gradients flow through the normalizer.
- FIXED(R02 #16-18) Normalization does not remove weights; it makes them mean something, because a weight is then only intent (priority, holding down auxiliary heads, damping conflict).
- FIXED(R02 #16-18) Normalization does not fix class imbalance inside one head (pos_weight's job) and does not fix two heads pulling in opposite directions.
- FIXED(R02 #16-18) Step 2 is to set weights by tier, not per head: primary (feeds the serving score) 1.0, secondary 0.3, auxiliary 0.1, probation 0.05; typically 5 to 10 heads are primary.
- FIXED(R02 #16-18) Uncertainty weighting (Kendall et al., 2018) learns a weight per head that settles at about 1 / L_i, so a head whose loss stays high is turned down; a "+ s_i" guard term stops all weights going to zero.
- FIXED(R02 #16-18) DWA (Liu et al., 2019) sets weights from the ratio L_now / L_before, so a head that is not improving is turned up; it needs only two stored numbers per head, which makes it the cheapest at 100 heads.
- FIXED(R02 #16-18) The two make opposite calls on a head whose labels are noise: uncertainty weighting turns it down (correct), DWA turns it up (wrong).
- FIXED(R02 #16-18) GradNorm (Chen et al., 2018) balances per-head gradient norms, and PCGrad projects away conflicting gradient components; both are expensive at 100 heads.
- FIXED(R02 #16-18) Conflict needs architecture, not weights: MMoE gives each task a gate over shared experts so conflicting tasks use different experts; PLE separates shared and task-specific experts.
- FIXED(R02 #16-18) Detect negative transfer by training a single-task baseline per head once and flagging any head whose multi-task AUC is worse; a cheaper proxy is gradient cosine similarity between heads at the shared layer.
- FIXED(R02 #16-18) Random loss weighting is a strong baseline, so benchmark any automatic method against it before trusting a gain.

## 5.3 Ranking architecture [core 4.5, 4.6, 4.4]
> Why can the ranker not reuse the retrieval model, and how does DCNv2 model feature interactions within the latency budget?

### 5.3.1 Why the two-tower model is not the ranker
> Retrieval already has a user-item model; why can the ranker not reuse it?
- FIXED(R02 #7) A two-tower dot product is a feature cross: u . v = u1*v1 + ... + u64*v64, and each term multiplies a user quantity by an item quantity, so it is a rank-64 cross between user and item.
- FIXED(R02 #7) The real limit is that every user-item interaction must factorize into two sides computed separately, because the item vector must be computable without the user so 3B item vectors can be precomputed and indexed.
- FIXED(R02 #7) Interactions that need both sides inside the same nonlinearity cannot be represented, e.g. MLP(concat(u, v)) or MLP(u * v).
- FIXED(R02 #7) Crossing inside one tower is unrestricted, e.g. a cross network or FM layer inside the user tower; only crossing across towers is limited to rank 64.
- FIXED(R02 #7) Context features (time of day, device, feed position) can only enter the user tower, because the item tower is precomputed before the request exists; so time_of_day x category never gets an explicit cross.
- FIXED(R02 #7) A learned bilinear score u^T W v adds nothing, because W factors into A^T B and both towers already end in a linear layer that absorbs A and B.
- Two-tower outputs one similarity score, while ranking needs three predictions (click, watch>30s, engagement) that interact, e.g. high click with low watch is clickbait.
- Two-tower compresses about 300 features into 64 dims per side before they meet, so a cross such as user_age x video_length must survive that compression on each side separately.
- The ranker scores only 100 candidates, so it can afford to feed user, item and context features into one network that crosses them freely.
- Ways to add crosses while staying a two-tower model (multi-vector, precomputed user-side crosses, distillation) belong to retrieval: see section 4.

### 5.3.2 DCNv2 overview
> What does the ranking network look like end to end?
- DCNv2 (Deep & Cross Network v2, Wang et al. 2021) runs two paths in parallel on the same input: a cross network for explicit interactions and a deep network for implicit ones.
- Input: 300-dim feature vector x_0 (user + item + context), after an embedding layer turns categorical features into dense vectors.
  - 300 is a simplifying figure: the feature count is 55 user + 235 video + 10 context = 300, but after embedding the three ID features alone take 192 dims (64 each).
- Cross network: 6 layers, low-rank (rank 32), output 300 dims.
- Deep network: MLP 300 -> 1024 -> 512 -> 256 -> 128 with ReLU, BatchNorm and dropout, output 128 dims.
- The two outputs are concatenated into 428 dims, optionally passed through a shared linear layer, then split into the three task heads.
- Heads: click (428 -> 1, sigmoid), watch>30s (428 -> 1, sigmoid), engagement (428 -> 4, softmax).
- There is no watch-duration regression head, because watch time is trained as the binary watch>30s label.
- DCNv2 is slower than two-tower but more accurate, and the 100ms budget allows it.

### 5.3.3 The cross network
> How does the cross path multiply features together explicitly?
- Formula: x_{l+1} = x_0 (elementwise) (W_l x_l + b_l) + x_l, where x_0 is the original 300-dim input, W_l is a 300 x 300 matrix and b_l a 300-dim bias.
- The weight matrix is what makes it v2: DCN v1 (Wang et al. 2017) used a weight vector, x_{l+1} = x_0 * (x_l^T w_l) + b_l + x_l, where x_l^T w_l is a scalar, so each layer only rescaled x_0.
- With a matrix, W_l x_l is a full vector, so each output position gets its own mix of features; the Hadamard product with x_0 then multiplies that mix against the raw features, which creates the interaction.
- Example cross: user_sports_interest (0.9) x video_sports_content (0.8).
- The "+ x_l" term is a residual connection, so lower-order terms are kept and gradients pass through the cross path.
- The cross network is relatively interpretable, because large entries in W_l point to important feature pairs.
- Only a matrix can be low-rank factorized, so the v1 -> v2 change is also what makes 5.3.5 possible.

### 5.3.4 How layers build higher-order interactions
> Why do 6 cross layers give up to 7-way interactions?
- WEAK Interaction order counts input features multiplied together (the polynomial degree in x_0); weights do not count toward the order.
- WEAK Each layer has two operations, and only one raises the order: W_l x_l is a weighted sum, so it keeps the order of x_l; the elementwise multiply by x_0 raises the order by exactly one.
- The residual + x_l keeps every lower-order term.
- Two-feature example, x_0 = [a, b]: x_1[0] = w11 a^2 + w12 ab + a, which is order 2 and contains ab; the next layer multiplies by a again and produces a^2 b, order 3.
- Layer l: W_l x_l has order up to l + 1, and x_{l+1} has order up to l + 2.
- So 6 layers (l = 0 to 5) give x_6 with order up to 7, i.e. up to 7-way interactions.
- WEAK The conjunction comes from the elementwise multiply; the weighted sum only recombines products already built (weakness 04: an earlier explanation counted the weight and skipped the multiply, and reached the right answer through two cancelling errors).
- Stacking is cheap, because each layer reuses the products already built and multiplies by x_0 once more; parameters grow with the number of layers, not the number of feature combinations.
- Enumerating all 7-way terms would need C(300,7), about 4.0 x 10^13 parameters; the low-rank cross network uses 115k.

### 5.3.5 Low-rank factorization of the cross weights
> How does the cross network stay cheap enough to stack 6 layers?
- WEAK Rank is the number of truly different row patterns in a table; a row that is a combination of other rows adds no new pattern (e.g. rows [1,2,3], [2,4,6], [3,6,9] have rank 1).
- Low rank replaces each W_l with U_l V_l^T, where U_l and V_l are 300 x 32, betting the 300 rows can be built from 32 shared patterns.
- Parameters: full rank 90,000 per layer x 6 = 540,000; rank 32 is 19,200 per layer x 6 = 115,200, about 4.7x fewer (about 79% fewer).
- The bet holds for three reasons.
  - Inputs are redundant: the dims of one ID embedding move together, and views and likes move together.
  - Engagement depends on a limited number of interaction factors (topic match, video length x device), each one pattern.
  - Most feature pairs are rare, so shared patterns let rare pairs reuse what common pairs learned; this is the Factorization Machine idea.
- The rank is chosen by measurement: raise r until the validation metric stops improving; 32 here.
- Too low a rank merges interactions that should stay distinct, so accuracy drops.
- At r >= d/2 = 150 the factorization saves nothing, because 2rd >= d^2 (rank 300 would store 180,000 numbers, more than the full 90,000).
- Low rank limits the number of patterns per layer, not the interaction order: 6 layers still reach order 7.
- The same low-rank bet underlies matrix factorization in collaborative filtering and the rank-64 two-tower dot product (5.3.1).

### 5.3.6 The deep network
> What does the deep path learn that the cross path cannot?
- The deep path is an MLP 300 -> 1024 -> 512 -> 256 -> 128, each layer with ReLU, BatchNorm and dropout.
- It first expands 300 -> 1024 (3.4x) so many neurons can each learn a different combination, then contracts 1024 -> 512 -> 256 -> 128 to keep the patterns that matter.
- 128 was chosen so the concatenation with the 300-dim cross output gives 428 dims.
- Parameters: about 308k + 525k + 131k + 33k, about 1M in total, 8.7x the cross network's 115k.
- It learns implicit multi-way interactions, e.g. user_age x video_length x time_of_day, hidden in the ReLU activations and not directly interpretable.
  - Layer 1 neurons learn one pattern each, e.g. "sports content for older users"; layer 2 neurons combine layer-1 patterns.
- ReLU, f(x) = max(0, x), is used in hidden layers because it is fast, gives a non-zero gradient for x > 0 (avoiding vanishing gradients), and makes activations sparse.
- Sigmoid and tanh converge slowly because their gradients vanish; LeakyReLU fixes dead neurons but is slower.
- Do not switch to GELU just because it is popular: its popularity is driven by Transformers, it is about 2x slower, and ReLU + BatchNorm already gives the training stability GELU's smoothness offers.
  - Use GELU only for a Transformer-based ranker, or when BatchNorm does not fix gradient instability.

### 5.3.7 Combining the paths and sharing the heads
> How are the two paths joined, and why do the three heads share them?
- Cross alone is limited to order-7 interactions and may miss rare complex patterns.
- A deep network alone needs many more parameters to learn pairwise interactions and converges slowly.
- Together they converge faster, with fewer total parameters and better accuracy.
- The two outputs are concatenated (300 + 128 = 428), not added or averaged, because adding loses which path contributed and averaging mixes different scales.
- The three heads share the 428-dim representation and add about 2.6k parameters (428 + 428 + 428 x 4), against about 569k each for a separate 428 x 1024 x 128 tower per task.
- Sharing also regularizes: user interests drive click, watch and engagement alike, so the rare engagement head learns from the stability of the other two.

### 5.3.8 Normalization: BatchNorm, not LayerNorm
> Which normalization keeps the deep path stable, and why that one?
- BatchNorm normalizes each unit across the batch to mean 0 and std 1; LayerNorm normalizes each sample across its features.
- BatchNorm allows a higher learning rate, because it keeps every layer's input in a stable range so gradient sizes stay consistent between layers.
  - Example: one unit's outputs [0, 100, 200] across three examples have mean 100 and std 81.6, and become [-1.22, 0, 1.22]. The unit follows ReLU, so its outputs are never negative.
- The per-batch statistics also add a little noise, which acts as mild regularization.
- WEAK BatchNorm keeps the differences between users, while LayerNorm can remove them.
  - Raw example: ages 20 / 40 / 60 and watch hours 1 / 3 / 5 become [-1.22, 0, 1.22] per column under BatchNorm, but every user becomes [1, -1] under LayerNorm.
  - The collapse is total only with 2 features; with 300 features LayerNorm removes two things per user, the overall level and the spread, which is a small but real loss (e.g. "all numbers large" means a heavy user).
- Ranking trains with large batches (256, within the 100-1000 band), so batch statistics are reliable and BatchNorm's requirement is met.
- LayerNorm solves small or variable batch sizes and sequence models, which is why Transformers use it; ranking MLPs do not have that problem.
- BatchNorm is displaced in Transformers, not in MLPs, so it is not outdated for rankers.
- At serving, BatchNorm uses the mean and variance saved in training, so it is a fixed rescale that can be folded into the next linear layer at no cost (BatchNorm follows ReLU here); LayerNorm computes statistics on every request.
- Serving trap: BatchNorm must run with the saved statistics, because the ~100 candidates of one request are not a random sample, and normalizing over them shifts every score.

### 5.3.9 Choosing an architecture: DCNv2 vs alternatives
> When is DCNv2 worth its cost compared with simpler rankers?
- The deciding question is which interaction order the task needs.
- DeepFM models only pairwise (2nd-order) interactions with a factorization machine; it is simpler and has lower latency.
- DCNv2's 6-layer cross reaches 7-way interactions, with more hyperparameters and slightly higher latency.
- Choose DeepFM when pairwise interactions are enough, when latency is tight, or as a fast low-risk first baseline.
- Choose DCNv2 for multi-task ranking with complex interactions, when the gain from high-order interactions shows up in A/B tests, and when the 100ms budget allows.
- Decide empirically: ship DeepFM as a baseline and A/B test DCNv2 against it, because otherwise you cannot know whether high-order interactions carry signal in your data.
- Wide & Deep needs hand-crafted crosses; AutoInt uses multi-head attention, O(d^2), and is less efficient.
- DCNv2's case: low-rank cross costs O(d x r) = 19.2k params per layer, captures multi-hop interactions, and was published with production-scale results (Wang et al. 2021).

## 5.4 Training the ranker [core 4.7, 4.6]
> With the architecture fixed, how does one batch go from raw features to updated weights, and which choices keep it stable?

### 5.4.1 Inputs and the forward pass
> What goes into one training batch, and what shapes come out of each path?
- User features: user_id (64-dim embedding), age_group (4-dim), premium_status (2-dim one-hot), plus normalized watch_history_days, engagement_rate, avg_watch_time.
- Item features: video_id and creator_id (64-dim embeddings each), category (15-dim, cardinality 30), plus normalized video_length, video_age, total_watch_hours, engagement_rate.
- Context features: time_of_day (4-dim), device (3-dim), feed_position (3-dim).
- Continuous features are standardized to mean 0 and std 1, because otherwise large-magnitude features dominate the gradients.
- A batch is a [256, 300] tensor.
- Cross path: for l in 0-5, x_{l+1} = x_0 (*) (W_l x_l) + x_l, each [256, 300]; output x_6 [256, 300].
- Deep path: four ReLU dense layers to y_4 [256, 128].
- shared = concat(x_6, y_4) -> [256, 428].
- Heads output raw logits: ctr [256, 1], watch [256, 1], engagement [256, 4].

### 5.4.2 Losses on logits, for numerical stability
> Why do the heads output logits, and what computes the loss from them?
- Task heads output raw unbounded logits, and the loss function owns the activation.
- L_ctr and L_watch use BCEWithLogitsLoss; L_eng uses CrossEntropyLoss.
- Applying sigmoid first and then BCE is unstable, because in float32 the sigmoid can saturate to exactly 0 or 1, log(0) = -inf, and training dies with NaN.
- The fused losses use the log-sum-exp trick and never form a probability: BCEWithLogits computes max(z,0) - z*y + log(1 + exp(-|z|)); CrossEntropy computes logsumexp(logits) - logit_correct.
- Sigmoid and softmax are applied only at serving, where an actual probability is needed for the blend.

### 5.4.3 Class imbalance inside one head: pos_weight
> Inside one rare head, how do you make the positives count more?
- pos_weight is one number passed to the loss that counts every positive example N times: a positive costs -N x log(p), a negative still costs -log(1-p).
- It exists because with rare positives a model can score well by predicting "no" for everything, which is accurate and useless.
- The usual default is negatives / positives, which is 49 at 2% positives.
- Loss share is not gradient share: in a batch of 23 positives and 233 negatives, positives give 52.97 of loss (68.7%), but each positive's push is about 9 times a negative's.
  - So positives already supply about half the gradient (pushes 0.90 vs 0.0985 per row, 20.70 vs 22.95 in total) while being 9% of the data.
- With pos_weight = 10, positives give 207.0 of push against 22.95, so they drive about 90% of the gradient.
- Read pos_weight as a statement of priority, not a correction toward 50/50: finding the rare positive is what you care about.
- pos_weight works inside one head (positives vs negatives); task weights work between heads.
- pos_weight is a BCE parameter; the 4-class softmax engagement head uses a per-class weight in the cross-entropy loss instead.
- FIXED(R02 #20) Do not stack inverse-frequency task weights and pos_weight for the same rare head, because both correct the same rarity and together they correct it twice (see 5.2.3).
- pos_weight makes the head over-predict, so calibration is broken on purpose and must be fixed before the blend (see 5.5.2); no rank metric will show it, because AUC and nDCG ignore a monotone rescale.

### 5.4.4 The total loss, and why watch time is not regressed in seconds
> How do the three losses add up, and what breaks if one head is in different units?
- L_total = 2.0 x L_ctr + 3.3 x L_watch + 50.0 x L_eng + lambda x sum(W^2), using the core loss weights and L2 regularization.
- The gradient into the shared layer is weighted by the fixed loss weights, not by the loss magnitudes.
- If watch time were predicted in seconds, the head would need a regression loss (MSE or Huber), because seconds are unbounded (0-600+).
- MSE on raw seconds reads in the hundreds while BCE and CE are O(1), so that head swamps the others.
  - Example: L_watch = 156 makes 3.3 x 156 = 514.8 out of a total 544.874, which is 94% of the loss.
- So either scale the target (e.g. divide by 600) or use the binary watch>30s head, which keeps all three losses O(1).

### 5.4.5 Backward pass and gradient flow
> How do gradients reach every layer, and why do they not vanish here?
- Gradients flow from each head back through the shared 428-dim layer, then into the deep path and the cross path.
- ReLU passes gradient only where its input is positive, so a neuron's weights do not update for an example where it was inactive.
- The gradient is a product of many per-layer factors: many factors below 1 make it vanish, many above 1 make it explode.
- Deep stacks of 10+ layers are where vanishing becomes serious (e.g. a gradient shrinking to 0.00000001 and learning stopping).
- DCNv2 avoids it: the deep path has only 4 layers with BatchNorm on each, and the cross path's + x_l residual carries gradient through.
- Healthy gradient norms are in the 0.01-0.1 band.

### 5.4.6 Optimizer: AdamW over SGD with momentum
> Which optimizer updates the weights, and why AdamW for a recommender?
- SGD with momentum keeps a velocity: velocity = 0.9 x velocity + lr x gradient, W = W - velocity; one learning rate for all weights.
- Adam keeps two running averages per weight (gradient, beta 0.9; squared gradient, beta 0.999) with bias correction, and divides each step by sqrt(v_hat) + epsilon, so every weight gets its own step size.
- AdamW applies weight decay outside that division: W = W - lr x m_hat / (sqrt(v_hat) + eps) - lr x weight_decay x W.
- Plain Adam with L2 is wrong for this, because the L2 gradient is divided by sqrt(v_hat): weights with large gradients get almost no regularization and weights with small gradients get too much.
- AdamW suits recommenders because rare ID embedding rows get gradients rarely; with SGD a rate tuned for frequent rows makes rare rows learn slowly.
  - Example: a rare creator's embedding updated once every 1,000 batches keeps up under AdamW.
- AdamW handles the mixed gradient scales of embeddings, deep layers and task heads per weight, so SGD would need per-part tuning.
- AdamW defaults (lr 1e-3, betas 0.9 / 0.999) usually work, while SGD needs a careful search over learning rate and schedule.
- The cost is memory: 2 extra values per weight against 1 for SGD with momentum, so a 128 GB embedding table needs about 256 GB of optimizer state.

### 5.4.7 Learning rate schedule
> How should the learning rate change over training?
- A constant learning rate fails at both ends: too high early is unstable from random initialization, too low late converges slowly.
- The recommended schedule is warm-up then cosine decay: linear rise from 0 to max_lr over epochs 0-10, cosine decay to min_lr over epochs 10-100, then constant min_lr.
- Baseline hyperparameters: lr = 0.001, batch = 256, lambda = 0.001.
- How to change the learning rate when the batch size changes belongs to section 2 (R02 #1).

### 5.4.8 Regularization and capacity tuning
> How do you tell overfitting from underfitting and adjust capacity?
- L2 penalizes large weights: loss + lambda x sum(w^2), typical lambda 0.001-0.01.
- Dropout zeroes 20-30% of neurons during training, which prevents co-adaptation.
- Dropout and L2 are complementary and are used together; if both are on, reduce the strength of each rather than dropping one.
- Baseline: 300 -> 1024 -> 512 -> 256 -> 128, ReLU, L2 = 0.001.
- If overfitting (train loss much lower than val loss): raise L2 to 0.01-0.05, add dropout 0.2, reduce hidden dims (1024 -> 512).
- If underfitting (both losses high): widen (1024 -> 2048), add a layer (... -> 128 -> 64), lower L2.

## 5.5 Serving: from three heads to one order [core 4.5, 4.7, 4.3]
> The model outputs three probabilities per candidate; how do they become one score, and how are the blend weights chosen and kept current?

### 5.5.1 Score compositing
> At serving, how do three probabilities become one score per candidate?
- For each of the 100 candidates: p_ctr = sigmoid(ctr_logit), p_watch = sigmoid(watch_logit), p_eng = softmax(eng_logits) over [none, like, share, rewatch].
- score = 0.5 x p_ctr + 0.3 x p_watch + 0.2 x (1 - p_eng[none]), with the serving blend weights 0.5 / 0.3 / 0.2.
- Example: P(click) 0.7, P(watch>30s) 0.6, P(engagement) [0.6, 0.2, 0.15, 0.05] gives 0.35 + 0.18 + 0.08 = 0.61.
- Use 1 - P(none) for engagement. The largest softmax entry is usually P(none) (0.6 here), so scoring on the largest entry raises the score of videos predicted to get no engagement.
- Sort the 100 by score and forward the top 50 to re-ranking (section 6).
- The blend is applied at serving, not baked into training, so weights can change without retraining and different blends can be tested per user segment.
- Loss weights (2.0 / 3.3 / 50.0) and blend weights (0.5 / 0.3 / 0.2) are two separate sets with two jobs: the first decides what the model learns and needs a retrain; the second decides how outputs combine and is a config change.

### 5.5.2 Calibration before the blend
> Why must each head's probabilities be corrected before they are added?
- The blend adds the head outputs as values, so each head must output real probabilities, not only a correct order.
- The CTR head is inflated because negatives were downsampled to about 50% clicks in training while real CTR is about 8.5%, so it says 0.50 where the truth is 0.085.
- An inflated head acts as if its weight were larger: with weights 0.5 / 0.3 / 0.2, video Y (0.17 / 0.16 / 0.05) scores 0.143 above X (0.20 / 0.10 / 0.01) at 0.132, but with clicks inflated 3x X scores 0.332 and overtakes Y at 0.313.
- Calibration is a separate step after each head that maps raw outputs to observed rates; it does not change the model's weights or the head's order.
- Use one calibrator per head, because heads are distorted for different reasons: CTR by negative downsampling, and any head trained with pos_weight by that weight.
- Apply it right after each head and before the blend, and refit it every retrain, versioned with the model.
- Monitor per head daily: mean predicted probability vs actual observed rate, because no rank metric shows a calibration regression.
- WEAK Calibration produces no weights; blend weights are chosen separately (5.5.3).
- Calibration methods (prior-correction formula, Platt, isotonic) are in section 7 (core 6.1, How to calibrate a head).

### 5.5.3 Choosing the blend weights
> Where do the blend weights come from?
- Calibration does not compute blend weights; they are chosen from business value and then selected by A/B test.
- Step 1: write each event's value in units of one event, e.g. a 30-second watch worth 3 clicks and an engagement worth 10: score = 1 x p_click + 3 x p_watch + 10 x P(any engagement).
- Only the ratios matter: 1 / 3 / 10 ranks the same as 0.07 / 0.21 / 0.71.
- Step 2: with calibrated head outputs, that score is the expected value of an impression in click units; uncalibrated, an inflated p_click makes a weight of 1 act larger.
- Step 3: A/B test around the starting point with one trained model and several blend configs, no retraining (5.5.4).
- Step 4: re-tune after any recalibration, because weights tuned on uncalibrated scores were partly offsetting the inflation and no longer fit.
- Do not calibrate and re-tune blend weights in the same change.
- Cross-domain example: an e-commerce ranker with click, add-to-cart and purchase heads starts from margin per event, e.g. add-to-cart at its chance of purchase times margin.

- Loss weights decide what the model learns; blend weights decide how head outputs combine into one score.
- Loss weights are set by class balance and retuned by loss behaviour; blend weights are set by business value and picked by A/B test.
- Changing a loss weight needs a retrain; changing a blend weight is a config change.
- Blend weights need calibrated head outputs first; loss weights need nothing first.

### 5.5.4 Tuning blend weights by A/B test
> How are blend weights compared and kept current in production?
- The quarterly A/B test tunes the serving blend weights, not the loss weights, because every arm can then share one trained model.
- Example arms: control 0.5 / 0.3 / 0.2; A 0.4 / 0.4 / 0.2 (boost watch time); B 0.6 / 0.2 / 0.2 (boost clicks); C 0.4 / 0.3 / 0.3 (boost engagement); about 25% of traffic each.
- Run two whole weeks; sample size does not set the duration, because at 10M DAU and 25% per arm one day already gives 2.5M users per arm and a watch-time MDE of about 0.64%.
  - The two weeks are for novelty decay, a whole-week weekday mix, and D7 retention, which needs 7 days to exist.
- Primary metrics: CTR, watch time, engagement rate; guardrails: DAU, session length, D7 retention, churn; business: revenue, creator satisfaction.
- DAU is a guardrail for a ranking change, because it catches harm the primary metrics miss but rarely moves measurably from one ranking change in two weeks.
  - The tier belongs to the experiment, not the metric: for a re-engagement change, DAU or retention is primary.
- Ship if a primary metric improves, guardrails are stable or up, p < 0.05, and business metrics are positive; do not ship if a primary improves while a guardrail degrades.
- Example results: A watch time 195s -> 210s (+7.7%), CTR -3.5%, ship; B CTR +4.7% but watch time -5.1%, reject as clickbait; C engagement +18.8% but DAU -0.5%, investigate for 2+ more weeks.
  - A's retention +0.2pp and B's -0.2pp are the same size, so treat both as noise unless significance-tested; B is rejected on watch time and engagement.
- Re-run quarterly, because seasonality, content trends and features change and weights go stale.
- A/B testing methodology (MDE, pitfalls, multiple comparisons) is in section 7 (core 4.8, 6.2).

### 5.5.5 Latency budget
> Where do the 100 milliseconds go?
- The ranker has 100ms per request: load features 10ms, preprocess 5ms, forward pass 50ms, score and rank 20ms, return 5ms, total 90ms.
- Inside the forward pass the cross network takes about 2ms and the deep network about 45ms, so the deep path is where to cut.
- Alert if latency exceeds 120ms in production.
- Full production latency treatment is in section 8.

## 5.6 Debugging the ranker [core 4.6, 4.7]
> When ranking quality or latency degrades, how do you find which part is responsible?

### 5.6.1 ReLU sparsity vs dead neurons
> Is a ReLU that outputs zero a problem?
- Within one example, a ReLU input below 0 gives output 0 and gradient 0, so that example does not update the neuron's weights.
- WEAK The distinction is batch-level: a healthy neuron is inactive on some examples and active on others, so it learns from the active ones.
- A dead neuron is inactive on every example, so its gradient is 0 everywhere and its weights never change.
- Per-batch activation sparsity of about 50% is normal; the dead-neuron rate (units 0 on every example) should be under about 5%.
- A higher learning rate cannot revive a dead neuron, because w - lr x 0 = w for any lr; a high learning rate is also the usual cause of dead ReLUs.
- Fixes: L2 / weight decay (its gradient does not depend on the data, so it still shrinks a dead unit's weights), lower learning rate, better initialization, LeakyReLU.

### 5.6.2 Performance drop after a retrain: ablation
> Ranking quality dropped after a retrain: which part broke?
- First check gradient norms (should be 0.01-0.1) and the dead-neuron rate.
- If offline metrics dropped and you do not know which path broke, ablate: A = full DCNv2, B = cross only, C = deep only.
- A much better than B means most of the quality comes from the deep path; A much better than C means it comes from the cross path; whichever ablation hurts more identifies the component that matters most.
- A ~ B ~ C means neither path contributes much, so the problem is upstream in features, labels or the data pipeline.
- Then narrow inside that component: its gradient norms, its activations, and its training curves against the last good run.
- If validation looked fine but production dropped, ablation is the wrong first step, because that pattern points at serving: distribution shift, training-serving feature skew, or a stale feature pipeline.
- Fix by adding L2 for overfitting or lowering the learning rate for instability.

### 5.6.3 High inference latency
> The ranker is too slow: what do you cut?
- Profile which path is slow: cross (~2ms) or deep (~45ms).
- If deep, shrink layer dimensions (1024 -> 512, 512 -> 256) or remove layers.
- Quantize weights from float32 to int8 for a 2-4x speedup.
- Example: cutting the deep network from 1M to 400k parameters gave a 63% latency reduction with under 0.5% performance loss.

### 5.6.4 Production checklist
> What must be checked before, during and after shipping a ranker?
- Before training: data pipeline tested with no NaN, train/val/test split made, hyperparameters set (lr 0.001, batch 256, lambda 0.001), loss weights set.
- During training: loss curves decrease smoothly, per-head AUC and log loss monitored, gradient norms in 0.01-0.1, overfitting watched.
- After training: evaluate on the test set, save a versioned model (e.g. ranking_v2_2026-09-01), document results.
- Serving: latency under 100ms, no NaN or inf, A/B infrastructure and dashboards ready.
- Production: alert above 120ms, monitor CTR, watch time and engagement, retrain the ranker weekly (section 8), keep a rollback plan.
