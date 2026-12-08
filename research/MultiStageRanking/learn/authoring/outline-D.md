# 6 Re-ranking stage
> Ranking has scored each candidate on its own; this section asks what is still wrong with the list as a whole, and how a final stage fixes it.

## 6.1 Why a re-ranking stage exists [core 5.1]
> Ranking already produces a good order, so why add another stage? Because some objectives are about the list, and ranking never sees the list.

### 6.1.1 Where the stage sits
> What does re-ranking receive, what does it return, and how much time does it get?
- The funnel is 3B videos -> retrieval (50ms) -> 100 -> ranking (100ms) -> 50 -> re-ranking (10ms) -> 10 served.
- Ranking scores 100 candidates and forwards its top 50, so re-ranking receives about 50 scored candidates.
- Re-ranking returns the 10 items actually served, chosen and ordered.
- Re-ranking has the smallest time budget (10ms) and the smallest input of all three stages.
- Re-ranking is the last stage before a user sees the list, so it is the only stage that can enforce anything about the list as a whole.
- Re-ranking uses a simple, hand-tuned algorithm (greedy MMR), while ranking uses a complex learned model (DCNv2).
- The goal changes at this stage: ranking maximizes the ranking score (the blend of the three heads), and re-ranking trades some ranking score for constraints.

### 6.1.2 Set-level objectives a pointwise scorer cannot express
> Which jobs does ranking structurally fail at, and why?
- Ranking scores each item independently, so its output for an item is a function of (user, item) and nothing else.
- Diversity is a fact about the list, because "9 of the 10 are from one creator" has no meaning for a single item.
  - "How diverse is Video_B?" is a malformed question, because diversity does not exist for one item.
- Business rules are counts over the list, for example "exactly 1 ad in the top 10".
- User-experience rules are facts about adjacent positions, for example "no two similar videos back to back".
- All three are constraints on the slate, not scores on items.
- A pointwise scorer cannot optimize them, because the objective is not a function of the input it takes.
- This is a limit of the function signature, not of model strength, so a stronger DCNv2 does not help.
- Re-ranking is therefore the first stage whose input is the list.
- Example: ranking's top of pool is Video_A 0.92 sports creator_1, Video_B 0.91 sports creator_1, Video_C 0.88 comedy, Video_D 0.87 sports, Video_E 0.85 music.
  - The raw list opens with two near-identical videos, and three of the top four are sports.
  - After re-ranking the slate opens A, C, E, and Video_B (second-highest score in the pool) is not in the top three, because it duplicates Video_A.

### 6.1.3 Why more capacity, better labels or a diversity feature do not fix it
> Can ranking be taught to handle diversity instead? Only by giving up what makes it pointwise.
- More layers do not help, because capacity changes how well a function is computed, not what it takes as input.
- Diversity depends on the other nine items, and ranking never sees them, so a deeper model still has nothing to compare against.
- Diversity labels do not help for the same reason, because the feature that would carry the answer is absent from the input.
- Rule: data fixes a model that computes the wrong thing from the right inputs; data cannot fix a model whose inputs are missing.
- Adding a "redundancy" feature requires looking at the other candidates, so the scorer stops being pointwise.
- Doing that moves re-ranking inside ranking, and it costs three things:
  - the set-level work runs on 100 candidates instead of 50
  - the logic cannot change without retraining, so the operational reason for a separate stage disappears
  - ranking can no longer be parallelized per item, because each score depends on the others
- Listwise ranking models take the candidate set as input on purpose, and they are a real architecture.
- Listwise models are slower, harder to train and harder to constrain with business rules, so production systems mostly keep a pointwise ranker plus a cheap set-level stage after it.
- The accurate answer to "why not add the feature" is "you can, that is listwise ranking, and this is what it costs."

## 6.2 What re-ranking does: selection, then ordering [core 5.1, 5.3]
> All three stages narrow the list, so what is different about re-ranking, and which part of its work moves which metric?

### 6.2.1 Stage attribution: which stage does what
> Which stage is the first whose decision about one item depends on the other items?
- WEAK Retrieval outputs about 100 candidates as a set, because its scores come from five sources on different scales and the order is not trusted.
- WEAK Ranking outputs the top 50 as an ordering by score, cut at 50, and it decides each item independently.
- WEAK Re-ranking outputs the 10 served as a chosen subset in a chosen order, and it decides each item in light of what it has already chosen.
- All three stages change which items reach the user (3B -> 100 -> 50 -> 10), so narrowing does not distinguish them.
- WEAK Re-ranking is the only stage whose choice for slot 4 depends on what went into slots 1 to 3.
- WEAK Selection vs ordering is a split inside the re-ranking stage, not a contrast between ranking and re-ranking.
  - A past confusion stated "ranking only does selection, not ordering", which is backwards on both halves.
- WEAK Memory hook: DCNv2 belongs to ranking, MMR belongs to re-ranking.
  - A past confusion placed MMR at ranking; a set-level method has nothing to attach to in a pointwise stage.

### 6.2.2 Selection, not sorting
> Why must re-ranking choose from a larger pool rather than reorder a fixed top 10?
- Re-ranking is subset selection under constraints, not reordering.
- Reordering a fixed set of 10 cannot change any diversity metric, because all three metrics read the set, not the order.
- Example: a slate of sports 6, comedy 2, music 1, news 1 has category entropy 1.0889 nats in every possible order.
- Swapping 2 sports videos for 2 news videos from the 50-item pool gives sports 4, comedy 2, music 1, news 3, and entropy rises to 1.2799 nats (+17.5%).
- Category entropy reads counts, creator diversity reads the set of creators, and intra-list similarity averages over all symmetric pairs, so none changes under permutation.
- A stage that received exactly 10 and returned the same 10 could not move the metrics it exists to move.
- In the example, a reorder-only stage would have been forced to keep Video_B; a selecting stage can drop it.
- Every diversity gain from re-ranking comes from substitution: a lower-scored dissimilar candidate displaces a higher-scored redundant one.

### 6.2.3 How big the pool should be
> Why 50 candidates, and not 10 or 100?
- The floor is set by needing alternatives: with a pool of 10, only permutation is possible, so the stage cannot move any diversity metric.
- The ceiling is set by not re-admitting items ranking already rejected: items 51-100 have low ranking scores.
- Admitting items 51-100 lets MMR trade away ranking score for diversity nobody asked for.
- A deeper pool also makes alpha harder to tune, because pool quality becomes uneven and the same alpha behaves differently depending on how deep MMR reaches.
- Greedy MMR costs about pool x slots comparisons: 50 x 10 = 500, and 100 x 10 = 1000.
- The extra cost of a pool of 100 is small but buys nothing, so 50 sits between the floor and the ceiling.

### 6.2.4 When the ordering matters
> Selection wins diversity, so what is left for ordering to do?
- A selected set can score well on every set metric (4 categories, 8 unique creators, low intra-list similarity) and still serve badly.
- Example: serving that set as sports, sports, comedy, music, news puts a repeat in slots 1 and 2, and the user scrolls in order and sees it immediately.
- No choice of which 10 items fixes adjacency; only the arrangement does.
- Diversity, quotas and moderation are won at selection.
- "No two similar items in a row" is won at ordering.
- Position-specific rules ("ad in slot 3, never slot 1") are won at ordering.
- Selection comes first, because a clumped but diverse slate can be fixed by rearranging, while a homogeneous slate cannot be fixed at all.

### 6.2.5 Why re-ranking is a separate box
> Why does the business want this as its own stage rather than more ranking logic?
- Re-ranking parameters (alpha, penalties, quotas, filters, reserved slots) are config, so they change without retraining.
- Ranking cannot change without retraining.
- Example: when legal requires at most one ad in the top 10, a re-ranking rule changes this afternoon instead of waiting for the next training cycle.
- Selecting 10 from 50 with greedy MMR is about 500 similarity comparisons on 64-dim vectors, which is microseconds of arithmetic.
- The 10ms budget is dominated by RPC overhead, not by the algorithm, so enlarging the pool from 10 to 50 costs almost nothing.
- Re-ranking does not replace ranking; it turns ranking's opinion about single items into a decision about a set.

## 6.3 The MMR algorithm [core 5.2]
> How does re-ranking actually pick the set? Maximal Marginal Relevance trades relevance against redundancy one slot at a time.

### 6.3.1 The trade-off and the formula
> What are the two extremes, and what single knob moves between them?
- Pure relevance gives homogeneous slates (0.92 sports, 0.91 sports, 0.90 sports, ...), so the user sees the same content and retention drops.
- Pure diversity gives every category but low-relevance items (0.92 sports, 0.50 music, 0.48 news, ...), so the user does not engage.
- MMR keeps high-relevance items while penalizing redundancy.
- Formula: score = alpha x ranking_score - (1 - alpha) x max_similarity_to_selected.
- Similarity is cosine similarity between item embeddings.
- alpha multiplies the relevance term, so higher alpha means more relevance and less diversity.
  - alpha = 1.0 is pure ranking with no diversity.
  - alpha = 0.5 weights relevance and diversity equally.
  - alpha = 0.0 is pure diversity with no engagement.
- Typical alpha is 0.5-0.7, and this system runs alpha = 0.6 in production.
- The penalty uses the maximum similarity to the already-selected items, because the most similar item matters most.
- MMR runs at re-ranking, never at ranking, because ranking scores items one at a time and has no set to compare against.

### 6.3.2 The greedy procedure, worked
> What does one slot of MMR look like in numbers?
- Step 1: take the highest-scored item for slot 1, because nothing is selected yet and there is no similarity term.
- Step 2: for each remaining slot (2 to 10), score every unselected candidate with the MMR formula, pick the best, and add it.
- All ~50 candidates are rescored at every step, not only the top five shown.
- Example at alpha = 0.5, slot 1 = Video_A.
- Slot 2 scores: Video_B (0.91, sim to A 0.95) gets -0.020; Video_C (0.88, sim 0.30) gets +0.290; Video_D (0.87, sim 0.80) gets +0.035; Video_E (0.85, sim 0.30) gets +0.275.
  - Video_C wins; C and E are equally unlike A, so the relevance term decides between them.
- Slot 3 uses the larger of each candidate's two similarities: Video_B max 0.95 -> -0.020, Video_D max 0.80 -> +0.035, Video_E max 0.35 -> +0.250.
  - Video_E wins, so the slate opens A, C, E.
- Video_B is unlike Video_C (0.25), but the max takes 0.95 (its similarity to A), so that one number decides its fate.
- One redundancy is enough to disqualify a candidate, and being different from everything else does not earn it back.

### 6.3.3 Candidates get harder to admit as the slate fills
> Why can a candidate's MMR score only fall as more items are selected?
- The max over a growing set cannot shrink, so each new selection can only raise a candidate's penalty.
- So a candidate's MMR score never rises during the selection.
- Trace for candidate Z (relevance 0.80, alpha 0.6): after X (sim 0.30) the score is 0.360; after Y (sim 0.55) it is 0.260; after W (sim 0.20) it stays 0.260; after V (sim 0.80) it is 0.160.
- W changed nothing, because its similarity 0.20 is below the standing max of 0.55.
- A new selection affects a candidate only if it is more similar to that candidate than everything already selected.
- This is a fact about the score, not about compute. Whether compute grows depends on the implementation (running max: about 405 comparisons for 10 of 50; full recompute: 1,965); it is not why candidates become harder to admit.

### 6.3.4 Why max and not mean
> Would averaging the similarities work as well? No, because the mean dilutes a near-duplicate.
- Setup: selected = [A sports, C comedy, E music], alpha = 0.5.
- Video_B (0.91) is a near-duplicate of A with similarities [0.95, 0.25, 0.05]; Video_F (0.88) is generic with [0.45, 0.45, 0.45].
- Under max, B scores -0.0200 and F scores +0.2150, so max rejects the near-duplicate.
- Under mean, B's similarity is 0.4167 and it scores +0.2467 against F's +0.2150, so mean admits the near-duplicate.
- The mean penalty for a duplicate weakens as the slate grows, because each new dissimilar selection pulls the average down.
- The max does not dilute: 0.95 stays 0.95 however many items are added.
- Redundancy is pairwise: a user notices the two near-identical videos and does not average the experience across the slate.

### 6.3.5 What greedy MMR buys and what it costs
> Why accept an algorithm that is not optimal?
- MMR is fast, because it is greedy and local, so it fits the 10ms budget with room to spare.
- MMR is interpretable, because one number, alpha, has a direction a product manager can follow.
- MMR is flexible, because diversity changes with a config value and no retraining.
- MMR comes from Carbonell and Goldstein, SIGIR 1998, originally for document retrieval and summarization.
- Choosing the best 10-item subset by joint diversity is combinatorial: picking 10 from 50 is about 10 billion subsets.
- The general maximum-dispersion form of the problem is NP-hard.
- Greedy gives no guarantee of the optimal slate, because it commits to slot 1 before knowing slot 7 and never backtracks.
- The approximation is accepted because latency and interpretability matter more here than the last few percent of diversity. The gap to the optimal slate is not measured here.

## 6.4 Debugging MMR [core 5.2]
> MMR is shipped but the slates still look repetitive: how do you find out why?

### 6.4.1 Diversity does not move: four causes
> Four different causes give the same symptom, so which measurement separates them?
- Symptom: alpha = 0.6 shipped, slates still repetitive, intra-list similarity barely moved, nothing errored.
- Cause 1, homogeneous pool: measure intra-pool similarity across the 50, because if the pool sits at 0.9 MMR has nothing to pick from.
- Cause 2, pool too small: log the candidate count reaching re-ranking, because at 10 the stage only permutes and no alpha helps.
- Cause 3, embeddings miss the axis: hand-check sim() on two known near-duplicates, because a result of 0.3 means the embedding does not encode what users see as redundant.
- Cause 4, implementation bug: push a fixed slate through and assert the selection differs from the top 10 by score, because identical output means MMR is not running or alpha is pinned at 1.0.
- WEAK The discriminator is to measure the pool, not the output, because the served slate looks the same under all four causes.
- WEAK Naming plausible causes is the easy part; the missing step has been saying which measurement separates them.
- Reaching for alpha first fixes none of the four causes.

### 6.4.2 The degenerate case: a pool of near-duplicates
> What does MMR do when every candidate is similar to every other?
- If all candidates are similar, the penalty after slot 1 is about the same constant for every remaining candidate.
- Subtracting a constant from every score does not change their order, so MMR degenerates to pure relevance ranking and returns about the top 10 by score.
- This is correct behaviour, because MMR selects and cannot generate diversity that is not in the pool.
- It fails as a no-op, not as an error: no exception, no alert, and the slate looks like an ordinary ranking result.
- So only a pool-level measurement (cause 1 above) can detect it.
- The fault is upstream: retrieval returned a homogeneous candidate set, or ranking forwarded too few.
- This follows the rule that retrieval errors are unrecoverable, because no later stage can score or select an item that was never returned. See 8 (core 6.3).

## 6.5 Measuring diversity [core 5.3, 5.2]
> MMR changes the slate; which numbers show what changed, and what is each number blind to?

### 6.5.1 What a re-ranking experiment measures
> Why are re-ranking effects measurable at all?
- Control serves ranking's top 10 directly; treatment lets MMR select 10 from the top 50.
- Control and treatment serve different sets, not one set in a different order, so set metrics can move.
- Diversity metrics are measured on the served slate, and engagement on the same users.
- If re-ranking only permuted a fixed top 10, all three diversity metrics would stay at the control value.
- The CTR dip in treatment is the price of the items swapped out.
- For the general A/B method, see 7.

### 6.5.2 Shannon entropy: what it measures
> What does an entropy number mean, and how is it computed correctly?
- Entropy is average surprise: draw one item from the slate, reveal its category, and ask how surprised you are.
- The surprise of an outcome with probability p is log(1/p): p = 1.0 gives 0.0, p = 0.5 gives 0.6931, p = 0.1 gives 2.3026.
- Entropy is that surprise averaged by how often each category occurs: H = -sum_i p_i log p_i.
- WEAK The sum runs over categories, not items: 10 items in 4 categories give a 4-term sum.
  - Multiplying each term by its item count counts every item twice, once through p and once through the multiplier.
  - Example: 3 type-A and 7 type-B gives H = 0.6109; the double-counted version gives 2.8313, which is wrong.
- Values for a 10-item slate over 4 categories: all sports 0.0000; 6/2/1/1 is 1.0889; 4/2/1/3 is 1.2799; 3/3/2/2 is 1.3662, the most even that 10 items allow.
- The range is 0 to log(K) for K categories; log(4) = 1.3863 is unreachable with 10 items in 4 categories.
- Natural log gives nats and log base 2 gives bits; 1.0889 nats is 1.571 bits, and values in different bases must never be compared.
- WEAK The ceiling is an error check: a result above log(K) is a bug, for example 2.83 with 2 categories where the maximum is log(2) = 0.6931.
- Entropy is preferred over counting categories, because counting reports 4 for both 6/2/1/1 and 3/3/2/2 while entropy reports 1.09 and 1.37.
- Entropy measures evenness, not presence, and evenness is what diversity means to a user scrolling the list.

### 6.5.3 Reading an entropy number: ceiling first, then control
> "Our category entropy is 1.09": is that good?
- WEAK An entropy figure alone carries no information, because its meaning depends on the number of categories K.
- WEAK Same 1.09, four verdicts:
  - 3 categories, ceiling 1.0986: 99% of maximum, excellent
  - 4 categories, ceiling 1.3863: 79% of maximum, decent
  - 8 categories, ceiling 2.0794: 52% of maximum, mediocre
  - 20 categories, ceiling 2.9957: 36% of maximum, poor; but a slate of 10 reaches at most log(10) = 2.3026, so 47% of what it can reach
- WEAK Reading procedure step 1: find the ceiling log(K), because it sets the scale.
- Reading procedure step 2: find the control value before re-ranking, because it sets the gain.
- Only after both steps is the number interpretable.
- WEAK The ceiling is the decisive half: without K the number cannot be read at all, while without the control it can at least be placed on a scale.
- The general habit: a bounded metric is meaningless without its bound, which also applies to recall@K, nDCG and any normalized score.
- The 1.09 slate is an illustration of the scale; the served slates in the A/B test score lower (0.64 control, 0.95 treated).

### 6.5.4 Creator diversity, and what it is blind to
> Does unique-creator ratio capture concentration? No.
- Creator diversity = unique_creators / num_items.
- Example: [c1, c1, c3, c2, c1, c4, c2, c5, c1, c3] has 5 unique creators, so 5/10 = 50%; the target is 60-80%.
- The metric is blind to concentration: slate A with counts [4, 2, 2, 1, 1] and slate B with counts [2, 2, 2, 2, 2] both score 50%.
- In slate A one creator owns 4 of 10 slots, while slate B is perfectly even, so the experience differs while the number does not.
- Entropy over creators separates them: slate A 1.4708, slate B 1.6094 = log(5), the maximum for 5 creators.
- Entropy is a tool, not a category metric: it measures evenness over any discrete attribute (category, creator, language, format, price band, publisher).
- Unique-count is still used, because it is easy to explain to stakeholders and because the enforced creator rule is a cap ("no more than N per creator"), which is a count.

### 6.5.5 Intra-list similarity
> How redundant is the slate in embedding space?
- Intra-list similarity = mean(sim(item_i, item_j)) over all pairs i < j in the top 10.
- High values (about 0.9) mean redundant items; low values (about 0.3) mean diverse items.
- In the A/B test it falls from 0.72 without re-ranking to 0.45 with re-ranking.
- It reads embeddings, not labels, so it is the metric closest to what MMR itself acts on.

### 6.5.6 MMR and entropy: the lever and the gauge
> Does MMR optimize entropy? No; they read different inputs and can disagree.
- MMR never computes entropy or any of the reported diversity metrics.
- MMR reads continuous cosine similarity between embeddings; entropy reads discrete category labels, so the two formulas share no term.
- MMR is the lever and entropy is the gauge: lowering alpha usually raises entropy as a side effect, with no guarantee.
- Disagreement 1: a 10-second goal clip and a 2-hour tactical breakdown, both "sports", have cosine similarity 0.35, so MMR takes both and entropy records no gain.
- Disagreement 2: a "comedy" and a "music" video of the same 15-second dance trend have cosine similarity 0.91, so entropy counts two categories and MMR refuses the second.
- MMR is right both times, because a category label is a coarse summary and the embedding carries more.
- Diagnostic signature: intra-list similarity falls 0.72 -> 0.51 while category entropy stays flat, which means MMR is diversifying within categories.
  - Confirm by computing intra-list similarity within each category; if it dropped inside categories while the category mix held, that is the cause.
- This is not necessarily a bug; if category spread is a real requirement, add a category quota, because similarity alone will not deliver it.
- When a lever and a gauge read different spaces, they can disagree without either being broken, so check what each reads before concluding something failed.
- The advantage: MMR needs no labels, so it diversifies along unlabeled axes such as pacing, production quality, tone and format.
- The layers in this system: soft diversity by MMR and alpha (embeddings); hard constraints by quotas and filters (labels and counts); reporting by entropy, unique-creator ratio and intra-list similarity (labels and embeddings).
- They meet only in the tuning loop: set alpha, MMR produces a slate, observe entropy and watch time, adjust alpha; you never set entropy directly.

## 6.6 Tuning alpha and reading the A/B test [core 5.3]
> Diversity costs some engagement; how do you decide whether the trade is worth it, and how far to push it?

### 6.6.1 The A/B result: report both halves
> What did re-ranking at alpha = 0.6 buy, and what did it cost?
- Control is ranking only; treatment is alpha = 0.6.
- CTR fell 8.5% -> 8.3% (-2.4%).
- Watch time rose 195s -> 202s (+3.6%).
- Engagement rate fell 3.2% -> 3.1% (-0.1pp, -3.1% relative).
- DAU rose 10M -> 10.05M (+0.5%).
- Category entropy rose 0.64 -> 0.95 (+48%).
- Creator diversity rose 40% -> 60% (+20pp).
- Intra-list similarity fell 0.72 -> 0.45 (-38%).
- Report the engagement and diversity blocks together, because a CTR drop shown alone looks like a regression and the diversity block is what the CTR bought.
- Decision: ship, because watch time (the primary goal) is up 3.6%, DAU shows no retention harm, and all three diversity metrics moved in the intended direction.

### 6.6.2 Metric hierarchy: defending a CTR drop
> Why is CTR down with watch time up an improvement and not a regression?
- CTR is a proxy metric: cheap, fast and gameable.
- Watch time is a business metric, and it is what the platform sells.
- Engagement rate is a business metric: sparse but high-value.
- DAU is a business metric and acts as the retention check. See 7 for DAU as a guardrail.
- CTR down with watch time up means users click less but watch more, so they click on things they actually wanted.
- Optimizing CTR alone produces a clickbait optimizer. See 1.
- The argument to a skeptical stakeholder, in order: CTR is a proxy; watch time is up 3.6%; DAU is up 0.5%; here is what the CTR bought.
- The argument holds only because watch time and DAU moved the right way; if watch time had fallen with CTR, it would not apply.

### 6.6.3 The alpha sweep
> Which alpha, and how do you read the sweep table?
- Include alpha = 1.0 as the control row, because without it "entropy 0.95" has nothing to compare against.
- alpha 1.0: entropy 0.64, creators 40%, intra-list similarity 0.72, watch time 195s (control, no diversity).
- alpha 0.8: entropy 0.70, creators 45%, similarity 0.63, watch time 200s (+2.6%), too little diversity.
- alpha 0.6: entropy 0.95, creators 60%, similarity 0.45, watch time 202s (+3.6%), the chosen point.
- alpha 0.3: entropy 1.15, creators 75%, similarity 0.31, watch time 198s (+1.5%), too much diversity.
- Every entropy value sits under the log(4) = 1.386 ceiling.
- In this sweep all three diversity metrics move one way as alpha falls.
- WEAK The direction is expected, not guaranteed, so a non-monotonic diversity column is not proof of a bug.
  - Greedy selection: a small alpha change can change an early pick, every later pick depends on it, and the final slate can end up more similar.
  - Label metrics: entropy and creator diversity read labels MMR never sees, so a lower alpha can admit a same-category item that is far away in embedding space.
  - An earlier version of core stated the opposite (diversity "must" be monotonic) and a checkpoint answer repeating it was graded correct; the corrected understanding is untested.
- If a diversity column is non-monotonic, check the pipeline first: alpha not reaching the scorer, a pool that changed between runs, a metric computed on the wrong slate.
- If the pipeline is correct and a label metric is flat while intra-list similarity falls, MMR is diversifying along an unlabeled axis (see 6.5.6).
- Watch time is the non-monotonic column: alpha 1.0 -> 0.6 gives +3.6%, and alpha 0.6 -> 0.3 gives -2.0%.
- Recommendation: alpha = 0.6, because it is the peak of watch time, not because it maximizes diversity (alpha 0.3 does that).

### 6.6.4 Diversity is an instrument, not a goal
> Why does alpha 0.3 lose when it wins every diversity metric?
- Nobody is paid to maximize entropy; diversity exists to keep users engaged.
- At alpha = 0.3 diversity rises and watch time falls, so the extra diversity no longer converts into value.
- Diversity metrics respond directly to the knob, while watch time is the net of two effects: gain from variety minus loss of relevance.
- A difference of two monotonic curves can peak, which is why watch time peaks while diversity keeps rising.
- Plain version: we are trying to make people watch; diversity does that up to a point, and past it diversity just removes things they wanted.
- General rule: when a metric is instrumental rather than terminal, find the point where it stops converting into the terminal metric instead of maximizing it.
- The same logic applies to recall in retrieval, to model capacity and to any guardrail metric.

### 6.6.5 When a tuned constant stops working
> Six months later watch time drifts down 4% and nobody touched the config: where do you look?
- WEAK "Config unchanged" means the data moved around the config, so it is the reason to suspect a tuned constant, not to rule it out.
- Cause 1, catalog drift: the content mix changed, so the same alpha gives different diversity; compare the 50-candidate pool's category distribution now vs six months ago.
- Cause 2, embedding staleness: retrained or drifted embeddings change what similarity 0.45 means; check the intra-list similarity distribution, not only its mean.
- Cause 3, upstream change: retrieval or ranking changed the pool composition; check pool entropy before MMR runs.
- Cause 4, user mix shift: more new users or seasonality; segment before concluding anything about the model.
- Cause 5, the peak moved: alpha = 0.6 was measured, not derived, so re-run the sweep.
- A tuned constant is a measurement with an expiry date, so anything chosen empirically needs re-tuning on a schedule.
- WEAK The discriminator is to measure the inputs, not the output, because every cause gives the same falling watch-time line and they separate only at the pool, the embeddings and the user mix.
- The value 0.6 belongs to this platform; a product where users arrive with narrower intent (search rather than a feed) will peak elsewhere, and only the same sweep finds it.
- For kinds of drift in general, see 9 (core 7.2).

## 6.7 Business constraints: nudge or guarantee [core 5.3, 5.2]
> Re-ranking also enforces non-engagement rules; which mechanism delivers which kind of rule?

### 6.7.1 A score adjustment cannot deliver a guarantee
> How do you decide between a penalty and a hard rule?
- Decide first whether a constraint is a nudge or a guarantee, because they need different mechanisms.
- A score adjustment changes what is likely; only a hard rule changes what is possible.
- "Exactly one", "at most two" and "never" are counts or filters, and no penalty weight delivers them.
- This is the same argument as MMR vs entropy: a count is not a distance, so hard label constraints go into an explicit quota check inside the selection loop, not into alpha.
- Exactly 1 ad in the top 10: reserve the slot or run a quota check, guaranteed.
- At most 2 per creator: quota check that skips a candidate whose creator is full, guaranteed.
- No flagged content: exclude from the pool before selection, guaranteed.
- Promote new creators: score boost inside the MMR term, expectation only.
- More category variety: lower alpha, expectation only.
- None of these require retraining, because quotas, filters, reserved slots and alpha are all config.

### 6.7.2 Ads, moderation, new creators and ordering rules
> How is each constraint implemented, and what breaks if the wrong mechanism is used?
- Ads, wrong: penalize slates with no ad and hope one wins a slot.
- Ads, right: reserve slot k for an ad and run MMR over the other 9 slots, so there is exactly 1 ad every time.
  - Alternative: after selection, if no ad is present, swap the lowest-MMR item for the best-scoring eligible ad.
- Moderation: filter flagged items out of the 50-candidate pool before MMR runs.
- WEAK A moderation penalty fails in numbers: a flagged video at 0.98 minus a 0.5 penalty scores 0.48 and beats a clean video at 0.45.
- So unsafe content ships exactly when it is most popular, which is when the most people see it.
- Raising the penalty does not fix this, because it only moves the popularity threshold at which the penalty is overcome.
- Filtering before selection is also cheaper, because MMR never scores the removed candidates.
- WEAK This moderation case and the ad case are the same fact (a score adjustment cannot guarantee anything); in a past checkpoint the ad version was answered correctly and the moderation version was not attempted.
- New-creator promotion is a real nudge: add a boost to the relevance term and report it in expectation ("1-2 slots on average"); if the product needs a floor, it becomes a quota.
- Ordering constraints such as "the ad must not be in slot 1" need the ordering step, because selecting the right 10 items cannot satisfy them.

## 6.8 Cross-domain transfer [core 5.1, 5.2, 5.3]
> Is any of this specific to video? No: the structure transfers, and only the redundancy axes change.

### 6.8.1 The set-level failure in other domains
> Where else does a pointwise scorer produce a bad slate?
- WEAK The pattern appears wherever a system serves a slate rather than a single answer.
- Search: ten results all covering one reading of an ambiguous query, so the user who meant the other reading gets nothing.
- WEAK Job recommendations: ten good-fit openings at one employer, so if the candidate does not want that company, all ten fail at once.
- News feed: ten stories about one event.
- E-commerce: ten near-identical black sneakers.
- Dating apps: the model has learned a type, and the slate needs range.
- The structure never changes: per-item scorer -> set-level failure -> pool bigger than the slate -> choose.
- Diversity axes by domain: video (category, creator, format, length); jobs (employer, seniority, location, function); search (query interpretation, source, recency); e-commerce (brand, price band, style).
- Jobs show the multi-axis case: "at most 2 per employer", "mix stretch and safe roles" and "some remote, some local" are three constraints on three axes, so production runs MMR for soft diversity plus explicit quotas for hard rules.
- The transferable argument is about function signatures: any system that scores (user, item) and serves a list has this gap.

### 6.8.2 MMR in other domains, and the RAG case
> What are the two MMR inputs outside video?
- MMR needs only a relevance score and a pairwise similarity, so it applies whenever a small set is picked from a scored pool and redundancy inside the set is a cost.
- Search results: query-document score, and document embeddings.
- Summarization: sentence importance, and sentence embeddings to avoid repeating a point.
- RAG context building: retrieval score, and chunk embeddings to avoid feeding the model five copies of one passage.
- Product listings: predicted purchase probability, and product embeddings.
- Job recommendations: predicted apply rate, and role embeddings.
- In RAG, relevance = retrieval score of the chunk against the query, and similarity = chunk-to-chunk embedding similarity.
- The RAG failure that matters is answer quality, not token cost: if 6 of 10 retrieved chunks only repeat passages among the other 4, the model gets four distinct facts instead of ten.
- The chunk holding the missing piece may sit at rank 11 and never enter the context, so the answer is confidently incomplete.
- This is the video argument again: the retriever scores each chunk independently, so redundancy between chunks is invisible to it.

### 6.8.3 The diversity metrics in e-commerce search
> Which video metrics carry over, which are renamed, and what must be added?
- WEAK Ask "what is the axis along which redundancy hurts this user?", not "does this metric transfer?".
- Intra-list similarity transfers unchanged, using product embeddings and the same formula.
- Category entropy transfers directly with the product taxonomy, but the ceiling changes because retail taxonomies have far more classes.
- WEAK Creator diversity is renamed, not removed: it becomes brand or seller diversity, because ten results from one seller is the same failure as ten videos from one creator.
  - A past answer dropped creator diversity as "not needed", which treated a video instance as the concept.
- Price-band diversity is added, because ten results all at $500 when the shopper's budget is unknown is a commerce-specific set-level failure.
- Axes by domain: video (creator, category); commerce (brand, price band); jobs (employer, seniority); news (story, outlet).
- WEAK Re-derive the entropy ceiling when changing domains: 200 leaf categories give log(200) = 5.3, so an entropy of 1.09 that was decent for video is very poor in retail. A 10-result page reaches at most log(10) = 2.30, where 1.09 is 47%.
