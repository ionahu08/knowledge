## A4.9 Retrieval architectures beyond two-tower

The two-tower model crosses user and item features only through a dot product of two vectors of 64 numbers (See A4.3.4). The limit exists because each video's vector must be computable without the user. Only then can all 3 billion vectors be precomputed and indexed. Some user-item interactions need more than one dot product. When crossing inside the two-tower model is not enough, what replaces it or follows it? The module comes after the two-tower model, its index and its sources, because each design is judged against that baseline. It compares five designs that relax the limit. They differ in how much of the retrieval stage they replace. Two keep the index, two replace it, and one adds a stage after retrieval. The module ends with the question for this system: does it need any of them?

### A4.9.1 Alternatives and the pre-ranking stage


**The question.** Which designs remove or work around the dot-product limit of two-tower retrieval? And does this system need any of them?

> EXAMPLE: A user likes cooking videos and football videos, and rarely watches videos that mix the two. Use 2 numbers per vector instead of 64, so the arithmetic is visible.
>
> | Video | Vector | Score with one user vector (0.7, 0.7) | Best score with two user vectors (1, 0) and (0, 1) |
> |---|---|---|---|
> | pure cooking | (1, 0) | 0.7 | 1.0 |
> | pure football | (0, 1) | 0.7 | 1.0 |
> | cooking-football mix | (0.7, 0.7) | 0.98 | 0.7 |

With one user vector, the dot product ranks the mixed video first. No single user vector can put both pure videos above the mixed one, as long as both score above zero. The mixed vector is 0.7 times the cooking vector plus 0.7 times the football vector. So its score is 0.7 times the cooking score plus 0.7 times the football score. That sum is at least 1.4 times the smaller of the two scores, so the mixed video beats the weaker pure video. With two user vectors and the best of the two dot products, both pure videos score 1.0 and the mixed video scores 0.7. The best of K dot products is not a single dot product. So it can express a ranking that one vector cannot.

That is one kind of interaction that one dot product cannot represent. The five designs below handle such cases. They are grouped by how much of retrieval they change.

**Designs that keep the index.**

1. **Multi-interest** (MIND, Li et al., CIKM 2019; ComiRec, Cen et al., KDD 2020). The user tower outputs K vectors, one per interest. Each vector runs its own ANN query, and the K result lists are merged. A video's score is the largest of its K dot products. The video index does not change.
2. **Late interaction** (ColBERT, Khattab and Zaharia, SIGIR 2020). The item side keeps several vectors instead of one. In ColBERT, the query and each item keep one vector per token. A token is a word or a piece of a word. For each query vector, the scorer takes its best dot product among the item's vectors. The score is the sum of those best matches. The item vectors are still computed without the user, so they can still be precomputed.

A small late-interaction case: the query has 2 vectors, and the item has 3.

| | item vector a | item vector b | item vector c | best match |
|---|---|---|---|---|
| query vector 1 | 0.9 | 0.2 | 0.4 | 0.9 |
| query vector 2 | 0.1 | 0.3 | 0.8 | 0.8 |

The score is 0.9 + 0.8 = 1.7. Each query vector is matched to a different item vector. With one vector per item, both query vectors would be compared with the same vector.

**Designs that replace the index.**

3. **Tree-based index** (TDM, Zhu et al., KDD 2018; Deep Retrieval, Gao et al.). A learned tree over the items replaces the flat vector index. A query runs a beam search over it. Beam search keeps the best few nodes at each level and expands only their children. At each node, the system scores the (user, node) pair with any model, including a full cross model. This is affordable because beam search touches O(log N) nodes per query, against all N items. For example, a binary tree over 3 billion items has about 32 levels, because 2^32 is about 4.3 billion. The dot-product limit came from the number of items to score, so it disappears.
4. **Generative retrieval** (TIGER, Rajput et al., NeurIPS 2023). Each item gets a short discrete code: a short sequence of tokens. A transformer reads the user's history and generates the code of the next item. The user-item interaction happens inside the transformer's attention, which has no factorization limit. There is no vector index and no ANN search at all.

**A design that adds a stage.**

5. **Pre-ranking** (COLD, Wang et al., 2020). Retrieval stays a dot product, and it returns 1,000 to 10,000 candidates. A small cross model cuts them to a few hundred. The full ranker scores those. One example funnel: 3B -> 5,000 (dot product + ANN) -> 300 (light cross) -> 50 (DCNv2) -> 10.

The table gives the shapes of the two designs that keep the index, next to the two-tower model.

| Step | Two-tower (this system) | Multi-interest | Late interaction (ColBERT) |
|---|---|---|---|
| User side outputs | 1 vector of 64 numbers | K vectors of 64 numbers | 1 vector per query token |
| Item side stores | 1 vector of 64 numbers per video: 3B vectors | the same 3B vectors | 1 vector per token of each item |
| ANN search per request | 1 query | K queries, results merged | not covered here |
| Score of one item | 1 dot product | the largest of K dot products | the sum, over query vectors, of each one's best dot product |

<figure class="viz" id="viz-A4-9-1-funnels">
<svg viewBox="0 0 720 284" role="img" aria-label="Two funnels: this system without a pre-ranking stage, and the same system with a pre-ranking stage">
<defs><marker id="arr-4-9-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">This system: no pre-ranking stage</text>
<g stroke="var(--line)" fill="var(--soft)"><rect x="8" y="56" width="70" height="40" rx="6"/><rect x="158" y="56" width="70" height="40" rx="6"/><rect x="458" y="56" width="70" height="40" rx="6"/><rect x="608" y="56" width="70" height="40" rx="6"/></g>
<g font-size="15" font-weight="700" fill="var(--ink)" text-anchor="middle"><text x="43" y="81">3B</text><text x="193" y="81">100</text><text x="493" y="81">50</text><text x="643" y="81">10</text></g>
<g stroke="var(--mute)" stroke-width="2" marker-end="url(#arr-4-9-1)"><path d="M80 76 H154"/><path d="M230 76 H454"/><path d="M530 76 H604"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="118" y="50">dot product</text><text x="118" y="66">+ ANN</text><text x="343" y="66">DCNv2</text><text x="567" y="66">re-rank</text></g>
<text x="8" y="122" font-size="13" fill="var(--ink)">Cross-model scoring per request: DCNv2 scores all 100 candidates.</text>
<text x="8" y="152" font-size="14" font-weight="700" fill="var(--ink)">With a pre-ranking stage (COLD, Wang et al., 2020)</text>
<g stroke="var(--line)" fill="var(--soft)"><rect x="8" y="188" width="70" height="40" rx="6"/><rect x="158" y="188" width="70" height="40" rx="6"/><rect x="458" y="188" width="70" height="40" rx="6"/><rect x="608" y="188" width="70" height="40" rx="6"/></g>
<rect x="308" y="188" width="70" height="40" rx="6" fill="var(--soft)" stroke="var(--c2)" stroke-width="2.5"/>
<g font-size="15" font-weight="700" fill="var(--ink)" text-anchor="middle"><text x="43" y="213">3B</text><text x="193" y="213">5,000</text><text x="343" y="213">300</text><text x="493" y="213">50</text><text x="643" y="213">10</text></g>
<g stroke="var(--mute)" stroke-width="2" marker-end="url(#arr-4-9-1)"><path d="M80 208 H154"/><path d="M380 208 H454"/><path d="M530 208 H604"/></g>
<path d="M230 208 H304" stroke="var(--c2)" stroke-width="2.5" marker-end="url(#arr-4-9-1)"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="118" y="182">dot product</text><text x="118" y="198">+ ANN</text><text x="268" y="198">light cross</text><text x="418" y="198">DCNv2</text><text x="567" y="198">re-rank</text></g>
<text x="8" y="254" font-size="13" fill="var(--ink)">Cross-model scoring per request: a light cross model scores 5,000, then DCNv2 scores 300.</text>
<text x="8" y="274" font-size="13" fill="var(--ink)">Pre-ranking is needed only when retrieval returns thousands of candidates.</text>
</svg>
<figcaption>Top: this system's funnel, where DCNv2 crosses all 100 retrieved candidates. Bottom: the funnel with a pre-ranking stage (magenta), where retrieval returns thousands and a light cross model cuts them first.</figcaption>
</figure>

**This system.** It has no pre-ranking stage. Retrieval returns 100 candidates. DCNv2 scores all 100 with its cross network inside its 100ms budget. So the user-item crosses happen in ranking. This is a valid design at this funnel width. Pre-ranking is needed when retrieval returns thousands of candidates and the ranker cannot afford to score all of them. This system also uses one user vector and an IVF_PQ vector index (See A4.6.4). So it uses none of the five designs.

> FIXED: Earlier versions of these notes had no material on designs beyond two-tower. They presented 3B -> 100 -> 50 -> 10 as the only shape of the funnel. That funnel is one valid design. A system whose retrieval returns thousands of candidates adds a pre-ranking stage, and other systems replace the index itself.

**Choosing among them.** The choice follows from what the system needs.

| Need | Design |
|---|---|
| Richer crosses without touching retrieval | Pre-ranking, if retrieval returns thousands. Otherwise let the ranker cross, as this system does |
| More than one dot product per item, with the same index | Multi-interest |
| No dot-product limit at retrieval itself | A tree-based index or generative retrieval. Both replace the index |

**The rule.** Pre-ranking changes the least. It leaves retrieval alone, and its cost is bounded by the candidate count chosen for it. Tree-based and generative retrieval remove the dot-product limit entirely. Their cost is replacing the index.

**What goes wrong.** Two moves solve a problem this system does not have. The first is adding pre-ranking to a funnel that retrieves 100. There are no thousands of candidates to cut. The stage would also add a model call to a request with about 10ms unallocated (See A1.2.3). The second is replacing the index only to get richer crosses. The ranker already crosses all 100 candidates, and the cost of a tree or a generative model is a new index.

**Same pattern elsewhere.** ColBERT keeps one vector per token on both sides, so it suits text: a search query scored against text documents. The rule that limits the two-tower model holds there too. Each document's vectors must be computable without the query, or they cannot be precomputed and indexed. In every domain, these designs trade how much of retrieval they replace against how rich an interaction they allow.

#### Check yourself

1. Walk through why a tree-based index allows a full cross model at retrieval, while two-tower retrieval does not.
2. An online store's retrieval returns 8,000 products per request, and its ranker can afford to score about 400. Which design fits, and what does the funnel look like?
3. A teammate proposes adding pre-ranking to this system "to get richer crosses". What does the system gain, and what does it cost?

<details><summary>Answers</summary>

1. Two-tower retrieval must be able to score all 3 billion items. So each item's vector must be precomputed without the user, and the score is limited to a dot product. A tree-based index scores only the nodes that beam search visits, O(log N) of them. A binary tree over 3 billion items has about 32 levels. So the system can afford any model at each node, including a full cross model on (user, node). The limit came from the number of items to score, and the tree removes that number.
2. Pre-ranking. Retrieval keeps its dot product and returns 8,000 products. A small cross model cuts them to about 400, and the full ranker scores those 400. The funnel is 8,000 -> about 400 -> the ranker's output. Pre-ranking changes the least, because retrieval stays as it is. The light model's cost is bounded by the 8,000 candidates it is given.
3. It gains almost nothing. Retrieval returns 100 candidates, and DCNv2 already crosses all 100 inside its 100ms budget. Pre-ranking exists to cut thousands to hundreds, and there are no thousands here. It would add a model call to a request with only about 10ms unallocated. Pre-ranking makes sense only if retrieval is changed to return thousands.

</details>

*Source: core A4.9 (all sections); core A4.3 (What Can Be Crossed Inside a Two-Tower Model); core A4.6 (Algorithm Selection); core A8.1 (Latency Budget and Breakdown); review R02 #8, R02 #7.*

#### What to remember

- Two-tower retrieval crosses user and item only through a dot product of 64 numbers. This is because each video's vector must be computable without the user.
- Multi-interest (K user vectors; the score is the largest of K dot products) and late interaction (several vectors per item) keep the index.
- A tree-based index and generative retrieval replace the index, so they remove the dot-product limit. A tree visits O(log N) nodes per query, and a transformer generates the next item's code.
- Pre-ranking changes the least: 3B -> 5,000 (dot product + ANN) -> 300 (light cross) -> 50 (DCNv2) -> 10.
- This system has no pre-ranking stage. Retrieval returns 100, and DCNv2 crosses all 100 inside its budget.
- The funnel 3B -> 100 -> 50 -> 10 is one valid design. Pre-ranking is needed only when retrieval returns thousands.

## A4.10 Debugging low recall

Many different faults produce the same symptom: Recall@100 falls, or CTR falls right after a retrain. A broken index, a reset parameter, a changed eval set, a dead source and a worse model all look alike on a dashboard. When recall or CTR drops, which single measurements tell the causes apart? The module comes last in this section, because each cause it separates belongs to an earlier module: the index (See A4.6), the sources (See A4.7), cold start (See A4.8) and training (See A4.4, A4.5). The first topic is the most common case, a CTR drop right after an index rebuild. The second gives a general ladder of four measurements, each of which rules out a group of causes. The third lists the fixes for a recall shortfall that is real.

**Builds on:** Recall@100 and the TTNN-alone vs blended numbers (See A4.7.1). The rules for measuring recall are taught later, in A7.3. The ladder needs three of them, listed here.

| What the ladder needs | The numbers | Used by | Taught in |
|---|---|---|---|
| Evaluate the model plus the ANN index, not exact search | illustratively, exact search gives Recall@100 = 65% and the shipped index 61%. A team that evaluates with exact search looks for a bug that does not exist | ladder steps 1 and 2 | See A7.3.2 |
| Report recall per segment, weighted by traffic | warm / regular / new = 75 / 65 / 45% at 20 / 70 / 10% of traffic gives 65% overall. 90 / 66 / 10 also gives about 65%, with a broken cold-start path | ladder step 4 | See A7.3.2 |
| TTNN alone vs all sources blended | warm users go from 70% to 75% (+5 points), new users from 15% to 45% (+30 points) | ladder step 3, fix 4 | See A4.7.1, A7.3.3 |

### A4.10.1 CTR drop after an index rebuild


**The question.** The team retrains the two-tower model and rebuilds the FAISS index. Right after the deploy, CTR drops 5%. In what order should the causes be checked?

> EXAMPLE: A retrain on a normal day.
>
> | Time | Event |
> |---|---|
> | 13:00 | the two-tower model retrains on the clicks since the last retrain |
> | 14:00 | the FAISS index is rebuilt from the new video embeddings |
> | 15:00 | the new user tower and the new index go live |
> | 15:30 | CTR is down 5% |

Four causes fit this symptom. Check them in this order:

1. **L2 normalization mismatch on the item side.** Check this first. The index must be built from normalized video vectors, and each user vector must be normalized at query time (See A4.6.1). If the videos were indexed without the normalization used in training, every score is wrong. So the results of every query change, and no error is raised. A query-only mismatch keeps the order in this inner-product index, because a query scaled by c > 0 multiplies every score by c. Only the score values change. The item side is the most likely cause right after a retrain. It is also the fastest to verify. Check the norms of a sample of indexed video vectors: each should be 1.0. Then check a few query vectors at serving. A sudden drop points to a systematic error like this one, because model degradation is gradual.

> FIXED: An earlier version said that a query-only mismatch changes which clusters an L2 index searches, and so changes every query's results. Only the item side changes the results of this inner-product index. With a query-only mismatch the top-K stays the same, and only the score values change. That matters only for thresholds and score fusion (See A4.7.3).
2. **Hyperparameter drift.** If normalization is right, check nprobe and nlist (See A4.6.2). nprobe is the number of clusters a query searches, and its FAISS default is 1. With nlist = 1M clusters, each cluster holds about 3,000 videos. So nprobe = 10 scans about 30,000 videos, and a silent reset to 1 scans about 3,000. The query then misses candidates, and recall falls. A changed nlist gives a cluster structure different from the one the index was built for. Both are fast to check and cheap to fix.
3. **Index corruption or staleness.** This is less likely, but catastrophic if true. Did the rebuild finish? Does the serving layer point at the new index? A stale index is a deployment bug. The new user tower then queries an index built from old embeddings. Those embeddings live in the old space, so the index returns wrong neighbours with no error (See A4.6.6). A corrupt index comes from an interrupted rebuild.
4. **Model quality.** Check this last. If recall is healthy and CTR still dropped, the new model really is worse. If recall is bad, model quality does not matter yet, so fix the index first.

<figure class="viz" id="viz-A4-10-1-order">
<svg viewBox="0 0 720 342" role="img" aria-label="The four checks after a CTR drop that follows an index rebuild, in order from systematic error to model">
<g fill="var(--soft)" stroke="var(--line)"><rect x="8" y="86" width="704" height="70" rx="8"/><rect x="8" y="164" width="704" height="70" rx="8"/><rect x="8" y="242" width="704" height="70" rx="8"/></g>
<rect x="8" y="8" width="704" height="70" rx="8" fill="var(--soft)" stroke="var(--c2)" stroke-width="2.5"/>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="22" y="31">1. Item-side L2 normalization mismatch (systematic error)</text><text x="22" y="109">2. nprobe or nlist changed (parameters)</text><text x="22" y="187">3. Index stale or corrupt (infrastructure)</text><text x="22" y="265">4. The new model is worse (model)</text></g>
<g font-size="13" fill="var(--ink)">
<text x="22" y="51">Most likely right after a retrain. Unnormalized videos change every query's results, with no error.</text>
<text x="22" y="69">Verify: sampled indexed video vectors have norm 1.0; then check a few query vectors.</text>
<text x="22" y="129">A reset to the FAISS default nprobe of 1 scans about 3,000 videos, against about 30,000 at 10.</text>
<text x="22" y="147">Verify: nprobe and nlist match the tuned values, 10 and 1M.</text>
<text x="22" y="207">Less likely, but catastrophic: serving may still query an index built from old embeddings.</text>
<text x="22" y="225">Verify: the rebuild finished, and serving points at the new index.</text>
<text x="22" y="285">Only if recall is healthy and CTR still dropped.</text>
<text x="22" y="303">The most expensive investigation, and meaningless while the index is broken.</text>
</g>
<text x="8" y="334" font-size="14" fill="var(--ink)">Order: systematic error -> parameters -> infrastructure -> model.</text>
</svg>
<figcaption>The checks after a CTR drop that follows an index rebuild, top to bottom. The cheap and likely checks come first, and the model comes last.</figcaption>
</figure>

**The rule.** Check in the order systematic error -> parameters -> infrastructure -> model. The order puts the cheapest and most likely checks first. Investigating model quality is the most expensive check, and its result means nothing while the index is broken.

**What goes wrong.** Engineers commonly start with "the new model is worse". That is the most expensive investigation, and usually the wrong one. A team can compare model versions at length while the real cause is a skipped normalization step, the fastest check on the list.

> PITFALL: Concluding "the new model is worse" from the CTR drop alone. A broken index lowers CTR for any model, so a model comparison means nothing until checks 1-3 pass. If recall is bad, fix the index first.

**Same pattern elsewhere.** A RAG system re-embeds its documents with a new embedding model and rebuilds its vector index. Answers get worse the same day. The same order applies. First, check that the documents and the questions are normalized the same way. Second, check the index parameters. Third, check that the rebuild finished and that the service queries the new index. A question embedded by the new model and searched in the old index returns wrong passages with no error. Only then compare the embedding models. When a metric drops right after a deploy, check what the deploy changed before blaming the model.

#### Check yourself

1. Walk through the four checks in order. For each one, say why it sits at that position.
2. A RAG team switches to a new embedding model, re-embeds all documents and rebuilds the index. The next day, the share of correctly answered questions falls sharply. Which check comes first, and why is a sudden fall a clue?
3. All four checks pass: normalization matches, nprobe and nlist are as tuned, the new index is live, and Recall@100 is healthy. CTR is still down 5%. What do you conclude?

<details><summary>Answers</summary>

1. First, item-side normalization. It is the most likely cause right after a retrain, and it is the fastest to verify: sample indexed video vectors and check that each norm is 1.0. Unnormalized videos change the results of every query with no error. Second, nprobe and nlist. A silent reset of nprobe to 1 scans about 3,000 videos instead of about 30,000. Both settings are fast to check. Third, a stale or corrupt index. It is less likely, but catastrophic. Confirm that the rebuild finished and that serving points at the new index. Last, the model: the most expensive investigation, and meaningless while the index is broken.
2. Normalization comes first: the documents and the questions must be normalized the same way. A sudden fall right after the deploy points to a systematic error, such as this one or a stale index. Model degradation is gradual. So compare the two embedding models only after those checks pass.
3. The new model really is worse. The index delivers healthy recall, so the cause is the model itself. Only at this point is model quality the right diagnosis.

</details>

*Source: core A4.10 (Troubleshooting (CTR drops after rebuild); Index Sizing and Parameter Tuning; FAISS Rebuild Frequency and Model Retraining Coupling; Recompute vs Retrain); qa Q61; review R02 #12.*

### A4.10.2 Diagnosing low recall: the measurement ladder


**The question.** Recall@100 is low, or it just dropped. Which measurements separate the possible causes?

> EXAMPLE: After a retrain, Recall@100 falls from 65% to 52%. Candidate causes include a changed eval set, a broken index, a dead source, wrong cold-start weights and a worse model. Every one of them can produce the same 52%.

Naming the causes is the easy part. The skill is to find, for each pair of causes, a measurement that comes out differently. So measure the inputs to the number. The number itself looks the same under every cause. Four measurements do this, cheapest first. Steps 1 and 2 test the two-tower model with its index. Step 3 brings in the other sources, and step 4 splits the users into segments.

1. **Measurement or model?** Score the old model on the new eval set. This is one command. If the old model's recall also dropped, no model change is involved. The data moved: the eval window, the label definition, the user filter, the label join, or K. Also confirm that the eval runs the model plus the ANN index (See A7.3.2). If the old model is unchanged, go to step 2.
2. **Index or model?** On a sample of a few hundred users, compute the TTNN source's Recall@100 twice: through the index, and with exact search over embeddings freshly computed by the current model. Compare that exact-versus-index gap with the same gap at the last good model. Exact search always beats an index whose ANN recall is 50-70% (See A4.6.2), so a gap alone proves nothing. If the gap grew, the index is losing items. Then check the index causes: item-side normalization, nprobe and nlist, an index built from old embeddings, and an unfinished rebuild (See A4.10.1). If the gap is unchanged and exact recall fell too, the index is not the cause, and steps 3 and 4 find where the shortfall sits. A higher nprobe is no stand-in for this rerun. It searches the same stored vectors, so it cannot show an index built from unnormalized or old embeddings, and with IVF_PQ it keeps the compression loss.
3. **Which source?** Break recall down by source, before and after deduplication. If TTNN alone is fine and the blend dropped, a source is down, the weights changed, or deduplication shifted the mix (See A4.7.4).
4. **Which segment?** Break recall down by user segment, and check the segment mix.
   - Per-segment recall is flat and the average is down: nothing is broken. The traffic mix moved.
   - Only cold segments are down: look at the cold-start sources or the segment weights.
   - Warm users are down too: look at TTNN training. The causes are a temperature or learning-rate plateau (See A4.4.7), a missing logQ correction (See A4.4.4), label noise, or no mined hard negatives (See A4.5.3).

In the example, step 2 decides. The numbers are illustrative. At the last good model, the TTNN source had Recall@100 of 50% through the index and 56% with exact search, a gap of 6 points. After the retrain it has 40% through the index and 55% exact, a gap of 15 points. The gap grew by 9 points, so the index is losing items. Had exact recall fallen to about 46% with the gap still about 6 points, the model would be the cause.

Two recalls appear here. ANN recall is the share of the exact top-K that the index returns for the same query vector (See A4.6.2). Recall@K is the share of held-out videos the user engaged with that reach the candidate list (See A7.3.2). Step 2 compares Recall@K under two search methods. It does not measure ANN recall.

> FIXED: An earlier version read step 2 as "if recall jumps under exact search, the index is the cause". Every healthy index shows that jump, because exact search beats ANN by design. The test is whether the exact-versus-index gap grew since the last good model.

The traffic-mix case needs numbers. Each segment keeps its recall of 75 / 65 / 45. But new users grow from 10% to 20% of traffic, and warm users fall to 15% and regular users to 65%. The average becomes 0.15 x 75 + 0.65 x 65 + 0.20 x 45 = 11.25 + 42.25 + 9.0 = 62.5. Before, it was 65.0. In this case step 1 also shows a drop for the old model, because the user population is part of the eval data. The step 1 list shows no change, so step 4 finds which part of the data moved.

<figure class="viz" id="viz-A4-10-2-ladder">
<div class="ctl"><button type="button" data-s="0">Labels changed</button><button type="button" data-s="1">Index broken</button><button type="button" data-s="2">Source down</button><button type="button" data-s="3">Cold weights wrong</button><button type="button" data-s="4">TTNN training</button><button type="button" data-s="5">Traffic mix moved</button></div>
<svg viewBox="0 0 720 360" role="img" aria-label="The four measurements of the debugging ladder and what each one reads in the chosen scenario"></svg>
<figcaption>Pick a scenario. Each row is one measurement, cheapest first. The magenta row is the measurement that identifies the cause, and grey rows are not needed. Only the index and traffic-mix scenarios carry numbers from the text.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-10-2-ladder'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const R=['1. Score the old model on the new eval set','2. Exact search vs the index on a user sample: the gap','3. Recall by source, before and after dedup','4. Recall by segment, and the segment mix'];
const SK='Not needed: an earlier step found the cause.',NM='Not needed: no model or index change is involved.';
const S=[
{t:'Scenario: the label definition in the eval set changed',r:[['hit','Old model also dropped -> no model is involved; the data moved.'],['skip',SK],['skip',SK],['skip',SK]],c:'check the eval window, label definition, user filter, label join and K.'},
{t:'Scenario: the video vectors were indexed without normalization after the retrain',r:[['pass','Old model unchanged -> a model or index change is involved; go on.'],['hit','TTNN source gap was 6 points (56 vs 50), now 15 (55 vs 40) -> the index loses items.'],['skip',SK],['skip',SK]],c:'check item-side normalization, nprobe and nlist, old embeddings, and the rebuild.'},
{t:'Scenario: the content source stopped returning candidates',r:[['pass','Old model unchanged -> go on.'],['pass','Exact-vs-index gap unchanged -> the index is fine; go on.'],['hit','TTNN alone fine, blend down -> a source is down, weights changed, or dedup shifted the mix.'],['skip',SK]],c:"check each source's output, the weights, and the post-dedup mix."},
{t:'Scenario: new users are served with the warm-user weights',r:[['pass','Old model unchanged -> go on.'],['pass','Exact-vs-index gap unchanged -> the index is fine; go on.'],['pass','TTNN alone fine, blend down -> a source, the weights or dedup; go on.'],['hit','Only new users dropped -> cold-start sources or segment weights.']],c:"check each segment's weights against the sources that work for it."},
{t:'Scenario: the retrain stalled on a learning-rate plateau',r:[['pass','Old model unchanged -> the new model is involved; go on.'],['pass','Gap unchanged, exact recall fell too -> not the index; go on.'],['pass','TTNN alone dropped too -> no single source explains it; go on.'],['hit','Warm users dropped too -> TTNN training.']],c:'check temperature or learning rate, logQ, label noise, mined negatives.'},
{t:'Scenario: new users grew from 10% to 20% of traffic',r:[['pass','Old model also dropped -> the data moved, but the step 1 list shows no change; go on.'],['skip',NM],['skip',NM],['hit','Each segment 75 / 65 / 45 as before; average 65.0 -> 62.5 -> the mix moved.']],c:'nothing is broken; report recall per segment.'}];
const draw=k=>{bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.s===k)));const sc=S[k];
let s=`<text x="8" y="22" font-size="15" fill="var(--ink)">${sc.t}</text>`;
R.forEach((n,i)=>{const y=36+i*72,st=sc.r[i][0],hit=st==='hit',sk=st==='skip',cl=sk?'var(--mute)':'var(--ink)';
s+=`<rect x="8" y="${y}" width="704" height="62" rx="8" fill="var(--soft)" stroke="${hit?'var(--c2)':'var(--line)'}" stroke-width="${hit?3:1}"/>`;
s+=`<text x="22" y="${y+24}" font-size="14" font-weight="700" fill="${cl}">${n}</text><text x="22" y="${y+46}" font-size="13" fill="${cl}">${sc.r[i][1]}</text>`});
s+=`<text x="8" y="346" font-size="14" font-weight="700" fill="var(--ink)">Next: ${sc.c}</text>`;
svg.innerHTML=s};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.s)));draw(1)})();
</script>
</figure>

> WEAK: These two are easy to confuse: naming a cause, and finding the measurement that separates it from the others. A list of eight plausible causes does not move the investigation forward, because every cause gives the same low recall. Each step of the ladder measures one input to the number, and each one rules out a group of causes. For each cause on a list, ask which single measurement would come out differently if it were true.

> WEAK: These two are easy to confuse: "nobody changed anything" as a sign that all is well, and as a reason to suspect the pipeline. The second reading is correct. A number that moves with no code change means that something upstream moved on its own. It can be the data, the labels or the user population. A tuned constant, such as nprobe, nlist or the blend weights, was measured on the data of its time. When the data moves, the tuned value can stop being the right one.

**The rule.** Measure the inputs to the number, cheapest first. Each measurement splits the causes into two groups. "The new model is worse" is the last hypothesis, because it is the most expensive to investigate. Its result also means nothing while the index or the eval data is wrong.

**What goes wrong.** Reading the average alone. In the traffic-mix case, every segment is healthy, and the average still falls 2.5 points. A team that reads only the average starts investigating the model, and the model was never the cause.

**Same pattern elsewhere.** A RAG system's retriever starts missing relevant passages. The same ladder applies. First, run the old retriever on the new eval questions, and check whether the questions or the relevance labels changed. Second, compare exact vector search with the ANN index on a sample, and compare that gap with the gap at the last good version. Third, break the misses down by query type, and by old against newly added documents. Misses only on new documents point at how they were embedded and indexed. Misses everywhere point at the retriever model. In any system that reports one number, find the measurement that separates two causes before acting on either.

#### Check yourself

1. Recall@100 falls from 65% to 52% after a retrain. On 1,000 users, the TTNN source now reaches 40% through the index and 55% with exact search. At the last good model it reached 50% and 56%. Walk through what this rules in and out, and what you check next.
2. An e-commerce search team sees Recall@50 fall from 70% to 66% in a month. Recall within every query category is flat. What happened, and which step of the ladder shows it?
3. Nobody has touched the retrieval config for three months. New-user recall falls from 45% to 35%, while warm and regular users are flat. Where do you look, and why is "nothing changed" not reassuring?

<details><summary>Answers</summary>

1. The exact-versus-index gap was 6 points at the last good model (56 - 50) and is 15 points now (55 - 40). It grew by 9 points, so the index loses items that the model still ranks well. Exact recall barely moved, from 56% to 55%, so the model is not the cause. A gap alone would prove nothing, because exact search always beats an index with 50-70% ANN recall. Next, check the index causes: item-side normalization, nprobe and nlist, an index built from old embeddings, and an unfinished rebuild (See A4.10.1).
2. The query mix moved. Every category is flat, so the average fell because more traffic now comes from categories with lower recall. Nothing is broken. Step 4 shows it: the breakdown by segment, together with the segment mix. Here a query category plays the role of a user segment.
3. Only the cold segment is down. So step 4 points at the cold-start path: the new-user sources and the new segment's weights. "Nothing changed" is not reassuring, because something upstream can move on its own, such as the data or the user population. The weights for new users were tuned on the new users of their time. If new users now behave differently, those weights can stop being right.

</details>

*Source: core A4.10 (Diagnosing Low Recall Before Fixing It); core A7.2 (Building the Offline Eval Set; Debugging: The Metric Moved and Nobody Changed the Model); core A4.7 (Two Designs, and "Weight" Means Something Different in Each); core A6.7 (When a Tuned Constant Stops Working); core A4.10 (Troubleshooting); review R01 #7, R02 #15; weakness 05 (production debugging under time pressure).*

### A4.10.3 Fixes when recall is genuinely too low


**The question.** The ladder has ruled out the eval set, the index and the traffic mix. Recall really is too low. Which fixes are available, and which one raises recall the most?

> EXAMPLE: A system runs the two-tower model alone. Its Recall@100 is about 70% for warm users, 50% for regular users and 15% for new users. That is about 50% overall.

Six fixes are available. Each one acts on a different part of the system:

1. **Clean the training positives.** Some clicks are accidental or noisy. The training job removes them from the positives, so the towers learn from real interest.
2. **Improve the two-tower architecture.** Stronger embeddings raise recall directly.
3. **Accept about 65% and rely on ranking.** Precision is ranking's job. But this option has a limit: recall is the ceiling on the whole pipeline. Ranking sorts what retrieval returns and cannot add to it. At Recall@100 = 65%, 35% of what users would engage with never reaches them, whatever ranking does (See A9.1.2). So this option accepts the ceiling, and it does not raise it.
4. **Add retrieval sources.** This is the highest-leverage fix. Blending lifts effective recall from about 50% with the two-tower model alone to about 65% on average, and to 75% for warm users. Most of the gain comes from covering new users and new videos (See A7.3.3).
5. **Mix a small mined share of hard negatives into the in-batch negatives.** A hard negative is a video close to what the user likes that the user did not click. A small mined share is the standard pattern, and it lifts recall (See A4.5.3). After adding it, warm-user recall should rise. A drop in cold-user recall means that broad recall is being lost (See A4.5.4).
6. **Raise nprobe, if the budget allows.** nprobe is set per query, so raising it needs no rebuild. The index compute grows in proportion, because each extra cluster is one more list to scan. The call's latency grows only as far as that compute is a share of the call (See A4.1.2). The ANN recall gained grows more slowly with each step, because the nearest clusters hold most of the true neighbours. The vector-search call is budgeted at about 40ms of retrieval's 50ms. So measure how that call's time splits on serving hardware at peak load before counting on room (See A4.6.2).

> FIXED: An earlier version said that latency grows roughly in proportion to nprobe, and that search already takes about 40ms. The index compute is under 1ms, and the 40ms is the budget for the whole call. So the latency cost of a higher nprobe depends on how much of the call is compute.

Step 2 of the ladder shows how much fix 6 can give. The gap between exact search and the shipped index is the recall the index loses. Raising nprobe recovers part of that loss: the part from clusters the query never opened. The loss from PQ compression stays (See A4.6.4).

| Fix | What it changes | Effect on recall |
|---|---|---|
| 1. Clean the positives | the training labels | better embeddings; no number given |
| 2. A stronger two-tower model | the towers | raises recall directly; no number given |
| 3. Accept about 65% | nothing in retrieval | none; recall stays the ceiling |
| 4. Add sources | the blend | about 50% to about 65% on average, 75% for warm users |
| 5. A small mined share of hard negatives | the training negatives | lifts recall; warm-user recall should rise |
| 6. Raise nprobe | the index search | more ANN recall, with diminishing gains, at a cost in CPU per query |

**In practice.** In this system, the source lever is the blend weights. One improvement cycle tests a content weight of 0.30 against the 0.25 baseline in an A/B test, to raise cold-start recall. Its result must be read per segment. Cold users are about 10% of traffic, so a 5-point gain in their recall moves the overall number by about 0.5 points.

**The rule.** Pick the fix that acts on the part of the system that loses the recall. When cold users lose it, add sources. When the index loses it, raise nprobe within the latency budget. When the model loses it for warm users too, fix the training. That means the positives, the negatives, the temperature or learning rate, or the architecture.

**What goes wrong.** Each fix has a failure when it is applied without the ladder. Going all-in on hard negatives, instead of a small share, costs about 2x training time. It gains 5-10 points of recall on familiar categories only, from 65% to 70-75%, and it loses broad recall. The model then misses items like "a 7-minute salad video from a creator the user has never watched". Raising nprobe costs index compute in proportion, and the recall gains shrink with each step. At peak load that compute is CPU the system may not have. Accepting 65% leaves 35% of what users would engage with out of reach of every later stage.

> FIXED: The fix list once said that adding sources lifts recall to "65-75%". That range mixed the average for all users (about 65%) with the warm-user figure (75%). The corrected statement is about 65% on average, and 75% for warm users.

**Same pattern elsewhere.** A RAG retriever trained with in-batch negatives keeps confusing passages about version 2 and version 3 of a product. The fix is the same small mined share: the other version's passages as negatives for each query, mixed with in-batch negatives. The risk is the same too. A passage that also answers the query must not be used as a negative. In any retrieval system, measure where recall is lost first, and then pick the fix that acts on that loss.

#### Check yourself

1. Walk through why adding sources is the highest-leverage fix. Which users gain, and by how much?
2. An online store runs only a two-tower model. Regular shoppers are 70% of traffic, with 70% recall. New shoppers are 30% of traffic, with 20% recall. What is the overall recall, and which fix do you try first?
3. A teammate reports that hard negatives "take recall from 65% to 70-75%", and proposes training on hard negatives only. What is missing from that number?

<details><summary>Answers</summary>

1. The two-tower model has little history for new users and new videos, so its recall there is low: 15% for new users. The other sources work without that history. Content and popularity need none, and item-CF works from the first watch. So new users rise from 15% to 45%, regular users from 50% to 65%, and warm users from 70% to 75%. On average, recall rises from about 50% to about 65%. Tuning the two-tower model does not give it history for these users.
2. Overall recall is 0.7 x 70 + 0.3 x 20 = 49 + 6 = 55%. New shoppers are 30% of traffic, and the two-tower model reaches only 20% for them. So add sources first, because content matching on product descriptions and popularity need no shopper history. Cold users are a large share of traffic here, which is when adding sources beats tuning one model. Read the result per segment, because the gain sits in the new-shopper segment.
3. The 70-75% applies to familiar categories only. Going all-in costs about 2x training time and loses broad recall. So the model starts to miss items such as a 7-minute salad video from a creator the user has never watched. The standard move is a small mined share mixed into the in-batch negatives. After adding it, warm-user recall should rise, and a drop in cold-user recall would show lost broad recall.

</details>

*Source: core A4.10 (What to Do Instead When Recall Is Too Low; The Cost-Benefit of Going All-In; Why Not: Retrieval and Ranking Need Different Negatives); core A4.6 (Index Sizing and Parameter Tuning; Algorithm Selection); core A4.5 (Adding Mined Hard Negatives: the Mechanics); core A7.3 (Core Metrics); core A9.1 (Key Dependency: Retrieval Quality Sets Ceiling; Continuous Improvement Cycle); qa Q62; review R01 #19.*

#### What to remember

- After an index rebuild, check item-side normalization first, then nprobe and nlist, then a stale or corrupt index. Check the model last.
- A sudden drop right after a deploy points first to a systematic error, because model degradation is gradual.
- For low recall, measure the inputs to the number, cheapest first. Step 1 scores the old model on the new eval set. Step 2 reruns a user sample with exact search. Steps 3 and 4 break recall down by source and by segment.
- Step 2 compares the exact-versus-index gap with the gap at the last good model. A gap that grew, from 6 to 15 points, means the index is losing items. A gap alone proves nothing, because exact search always beats ANN.
- Every segment flat and the average down means that the traffic mix moved, and nothing is broken. For example, 75 / 65 / 45 at a 15 / 65 / 20 traffic mix gives 62.5.
- "Nobody changed anything" is a reason to suspect the pipeline, because tuned constants were measured on older data.
- Adding sources is the largest fix: recall goes from about 50% to about 65%. The others are cleaner positives, a stronger model, a small mined share of hard negatives, and a higher nprobe. Accepting about 65% changes nothing in retrieval.
