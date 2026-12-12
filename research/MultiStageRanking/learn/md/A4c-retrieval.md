## A4.5 Negatives: in-batch, random and hard

A4.4 trained the towers with InfoNCE, using the other videos in the batch as negatives. This module asks which negatives the model should learn from. In-batch negatives are mostly random videos, so they teach broad preference but rarely a fine distinction. Mined hard negatives teach the fine distinction, but alone they lose broad recall. So the module asks when hard negatives are needed, how many to use, and how the kinds are mixed. The module first puts every kind of negative on one page. Then it asks when hard negatives are needed, why they fail alone, and how a small mined share is added to the loss. It ends with the full mix of in-batch, random and hard negatives, and with false negatives, temperature and what to watch. It comes after A4.4, because a negative is only a term in the InfoNCE denominator.

**Builds on:** retrieval's positives and negatives, and why "not clicked" usually means "not shown" (See A2.2.4); InfoNCE, in-batch negatives, the logQ correction and temperature (See A4.4).

### A4.5.1 Hard negatives: a small mixture, not all-in

**The question.** Which kinds of negative can the two-tower model learn from? What does each one cost and teach? And how much of the training signal should hard negatives be?

Hard negatives should be a small share. Retrieval mixes a small fraction of mined hard negatives into mostly in-batch negatives, and this mixture is the industry standard. A hard negative is a video close to what the user likes that the user did not click. For a clicked 5-minute pasta video, a 10-minute pasta video is one. Facebook's Embedding-based Retrieval paper (Huang et al. 2020) reports mined hard negatives blended with random negatives as one of its largest recall wins. DPR, ANCE and RocketQA report the same for dense retrieval.

The table puts every kind of negative on one page. Each row links to where it is taught.

| Kind | Where it comes from | Cost | What it teaches | Noise | Taught in |
|---|---|---|---|---|---|
| In-batch | the other rows' clicked videos: B - 1 = 255 per row at B = 256 | free: the videos are already embedded as positives of their own rows | broad preference: sports against cooking | small: "not clicked" usually means "not shown", but most random videos are of a different type. Popular videos are pushed away too often, and the logQ correction removes that bias | See A2.2.4, A4.4.3, A4.4.4 |
| Random | uniform draws from the whole catalog, shared by the batch (illustrative: 500) | one draw per batch, encoded once | the long tail and new videos, which never appear as another row's click | they are still easy negatives, so they do not replace hard ones | See A4.5.5 |
| Mined hard | the current model's ANN index: the user's top-scoring videos, minus the ones the user interacted with, sampled from a band below the top | a mining index rebuilt every N steps. Shared mining needs 612 tower passes per batch, against 26,112 with per-row mining (B = 256, M = 100). All-in costs about 2x training time | fine distinctions inside a category: 5-minute against 10-minute pasta | large: they are chosen for being close to what the user likes | See A4.5.3, A4.5.4, A4.10.3 |
| False negatives | any kind: a video the user would have liked, used as a negative because it was not shown | none extra | the wrong lesson: the loss lowers the score of a video the user wants | most likely at the top of the mined list | See A2.2.4, A4.5.4, A4.5.6 |

**How to read it.**
- **Down the rows, the negatives get harder.** Each kind teaches a finer distinction than the one above it. The mined kind also carries the most risk of false negatives.
- **The mixture keeps the in-batch rows.** They teach broad preference, which is retrieval's job. Hard negatives alone give retrieval the ranking objective. That costs about 2x training time for 5-10 points of recall on familiar categories (65% to 70-75%), and broad recall is lost (See A4.5.3).
- **A change in the mix changes the InfoNCE denominator.** So tune the temperature again (See A4.4.6). Mined negatives get no logQ correction (See A4.5.4).
- **A small mined share is also a fix for low recall,** applied after the measurement ladder (See A4.10.3).

**The rule.** Train on mostly in-batch negatives, plus a small mined share taken from a band below the top. Tune T again whenever the mix changes.

#### Check yourself

1. A teammate replaces all in-batch negatives with mined hard negatives, because "harder negatives teach more". Walk through what the model learns, what it costs, and what recall it loses.
2. A job site trains a two-tower model to retrieve postings for candidates. It mines hard negatives: the postings that score highest for a candidate who did not apply. Why should it not take the very top of that list?

<details><summary>Answers</summary>

1. Every negative becomes a near look-alike of something the user likes. So the model learns fine distinctions inside familiar categories, which is the ranking objective. It costs about 2x training time and gains 5-10 points of recall on familiar categories only. It loses broad recall, so the model starts to miss items such as a 7-minute salad video from a creator the user has never watched. The standard setup keeps mostly in-batch negatives and adds a small mined share.
2. "Did not apply" usually means "was not shown". The top-scoring postings are the ones the candidate would most likely have applied to. So they are the most likely false negatives, and the loss would lower the scores of postings the candidate wants. Sample from a band below the top, and drop postings the candidate applied to later in the log.

</details>

*Source: core A4.5 (Should you train retrieval on hard negatives alone; The Cost-Benefit of Going All-In; The defensible position, stated precisely; Adding Mined Hard Negatives: the Mechanics; Mixed Negatives: In-Batch, Random and Hard in One Setup); review R01 #19, R02 #14.*

### A4.5.2 When the model needs hard negatives

**The question.** Retrieval's recall is too low, and a teammate proposes hard negatives. When do they fix the problem, and when do they not?

Hard negatives teach fine boundaries: which of two similar videos the user prefers. So add them only when the failure is a fine-boundary failure. Other failures look the same on a recall dashboard and need other fixes. So the team first runs the measurement ladder, which finds where recall is lost (See A4.10.2).

> EXAMPLE: Two training rows at T = 0.1, each with one positive and three in-batch negatives.
>
> | Row | Positive's score | Negatives' scores | Positive's share | Loss | Total push on negatives |
> |---|---|---|---|---|---|
> | U1 (See A4.4.2) | 0.30 | 0.20, 0.10, -0.10 | 0.657 | 0.420 | 0.343 |
> | an easy row | 0.60 | 0.20, 0.10, -0.10 | 0.975 | 0.026 | 0.025 |
>
> In the easy row the positive already beats every negative by a wide gap. So the row pushes its negatives with 0.025 in total, about 14 times less than U1's row.

**Three symptoms that point to easy negatives.** Each one shows that the in-batch negatives have become too easy.

1. **The training loss is near 0 early.** The in-batch top-1 accuracy is near 100%. That accuracy is the share of rows in which the positive scores above every in-batch negative. Most rows then look like the easy row above, so the batch carries little gradient.
2. **Recall is fine by category and low by item.** Category-level recall counts a held-out positive as found when any of the top K videos shares its category. Item-level recall needs the video itself. Suppose 4 users each have one held-out cooking video. The top 100 of all 4 contain cooking videos, so category-level recall is 100%. Only 1 of the 4 lists contains the user's exact video, so item-level recall is 25%. The broad preference is learned, and the boundary inside the category is not.
3. **The ranker receives many near-miss candidates.** They have the right topic and a low predicted watch. Retrieval cannot separate near neighbours, so they fill the 100 ranking slots.

All three are fine-boundary failures. A small share of mined hard negatives is the fix (See A4.5.4).

**Failures that hard negatives do not fix.** Each has its own signal.

| Failure | Signal | Fix |
|---|---|---|
| Popularity skew | popular videos are under-scored against the log | the logQ correction (See A4.4.4) |
| Cold-start recall | recall is low only for new users or new videos | content features and more sources (See A4.7.1, A4.8.1) |
| Index loss | the exact-vs-ANN Recall@K gap on the same embeddings is larger than at the last good model | index settings, or a rebuild (See A4.6.6) |
| K too small | recall still rises steadily with K | raise K within the latency budget (See A4.1.3) |

The index row needs one more step. Exact search compares the user with every video. The index has an ANN recall of 50-70%, so exact search always finds more. A gap alone therefore proves nothing. The test compares today's gap with the gap at the last good model. In an illustrative case, the last good model had Recall@100 of 50% through the index and 56% exact, a gap of 6 points. After the retrain it has 40% and 55%, a gap of 15 points. The gap grew by 9 points, so the index is losing videos.

> FIXED: An earlier rule said "exact beats ANN, so blame the index". Exact search always beats an index with 50-70% ANN recall, so that rule blames the index every time. The corrected test asks whether the gap grew since the last good model.

**The rule.** Add hard negatives when recall is right by category and wrong by item: the broad preference is learned, and the boundary inside a category is not. Run the measurement ladder first, because four other failures lower recall too.

**Check the fix.** After mining starts, three signals decide.

1. Warm-user recall should rise. That is the gain the mined negatives are for.
2. Broad and cold-user recall should not fall.
3. A jump in training loss is expected, because the new negatives are harder. In U1's row, one mined video raises the loss from 0.420 to 0.850 (See A4.5.4).

Warm recall up with cold recall down is the all-in failure starting. So lower the hard share. A4.5.6 covers what else to watch.

**What goes wrong.** Hard negatives added for the wrong failure cost a mining index and fix nothing. For example, take a two-tower model whose recall is 15% for new users. Hard negatives teach boundaries inside categories the user already watches. A new user has no such categories yet. So the mining cost buys nothing for that segment. A hard share that is too large also lowers broad recall, which new users depend on most.

> KEY: Hard negatives fix fine-boundary failures: a loss near 0 early, recall right by category and wrong by item, and near-miss candidates. Popularity skew, cold start, index loss and a small K need other fixes. After mining starts, warm recall should rise while cold recall holds.

#### Check yourself

1. The easy row has scores 0.60 against 0.20, 0.10 and -0.10 at T = 0.1. Walk through why a loss of 0.026 means the batch teaches little. What would a mined negative change?
2. A music app's retriever returns the right genre and the wrong songs. Genre-level recall is 90%, and song-level recall is 20%. Are hard negatives the right fix? What do you check first?
3. After a retrain, Recall@100 is 40% through the index and 55% with exact search. A teammate says the gap proves the index is broken and proposes hard negatives instead. What do you check, and what decides it?

<details><summary>Answers</summary>

1. The positive's share is 0.975, so the loss is -log(0.975) = 0.026. The push on all three negatives together is 1 - 0.975 = 0.025, against 0.343 in U1's row. So each step changes the towers very little. A mined negative scores close to the positive, so it takes a large share of the denominator. The loss rises, and most of the push goes to that one look-alike.
2. Right genre and wrong song is a fine-boundary failure, so a small mined share fits. Run the measurement ladder first. Check that the exact-vs-index gap has not grown since the last good model, and read recall by user segment. If the low recall comes from new users only, the fix is content features and more sources.
3. Exact search always beats an index with 50-70% ANN recall, so a 15-point gap alone proves nothing. Compare it with the gap at the last good model. If that gap was about 6 points, the gap grew, and the index is losing videos: fix the index settings or rebuild. If the gap was about the same, the index is fine. Hard negatives help neither case unless the failure is a fine boundary.

</details>

*Source: core A4.5 (When the Model Needs Hard Negatives; Adding Mined Hard Negatives: the Mechanics); core A4.10 (Diagnosing Low Recall Before Fixing It); core A7.3 (Coverage by User Segment); review R02 #46, R02 #48.*

### A4.5.3 Why hard negatives alone fail


**The question.** In-batch negatives are random videos from other rows. Should retrieval also train on hard negatives: videos close to what the user likes that the user did not click? And how many should it use?

Yes, a small share. Retrieval should mix a small fraction of mined hard negatives into mostly in-batch negatives. This mixture is the industry standard. Training retrieval on hard negatives alone fails. "Mined" means found by a search. The system searches the current model's index for each user and takes high-scoring videos the user did not click (See A4.5.4).

> EXAMPLE: User A clicked a 5-minute pasta video. Two videos could serve as negatives.
>
> | Video | Kind of negative | Pushing it away teaches |
> |---|---|---|
> | football highlights, another row's click | in-batch, random | A does not want sports: a broad preference |
> | a 10-minute pasta video | hard, mined | A prefers the 5-minute pasta video: a fine distinction inside cooking |

**Two stages, two questions.** The kind of negative decides what the model learns. The two stages need different lessons.

| | Retrieval | Ranking |
|---|---|---|
| Question it answers | does this user like this type of content? | among content the user likes, which is best? |
| Negatives it needs | different types: sports against cooking | similar items: a 5-minute against a 10-minute pasta video |
| What provides them | in-batch negatives: free, and aligned with the objective | hard negatives: they teach distinctions inside a category |

So training retrieval on hard negatives alone gives retrieval the ranking objective. It goes wrong in four steps.

1. Every negative is now a near look-alike of something the user likes.
2. The model learns fine distinctions inside familiar categories, such as one pasta video against another.
3. It gets worse at the broad judgment: is this video roughly relevant?
4. It starts to miss relevant videos outside the familiar categories, such as "a 7-minute salad video from a creator the user has never watched".

That missed video is exactly the recall that retrieval exists to provide.

<figure class="viz" id="viz-A4-5-3-mix">
<div class="ctl"><button type="button" data-m="a">In-batch only</button><button type="button" data-m="b">Small mined share</button><button type="button" data-m="c">Hard negatives only</button></div>
<svg viewBox="0 0 700 200" role="img" aria-label="The negatives of one training row under the chosen mix, with what the mix teaches, what it costs and what it does to recall"></svg>
<figcaption>The negatives of one training row under three mixes. The tile counts are an illustration: no source fixes the mined share, only that it is small.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-5-3-mix'),svg=f.querySelector('svg');
const S={a:{name:'In-batch only',n:0,rows:['broad preference: does the user like this type?','free: the videos are already embedded','broad recall, weak on fine distinctions']},
b:{name:'Small mined share',n:2,rows:['broad preference, plus some fine distinctions','extra mining and encoding, much less than all-in','the standard: it lifts recall']},
c:{name:'Hard negatives only',n:12,rows:['only fine distinctions inside familiar categories','about 2x training time','+5-10 points on familiar categories; broad recall lost']}};
const lab=['Teaches','Cost','Recall'];
const draw=k=>{const s=S[k];let h=`<text x="20" y="20" fill="var(--ink)" font-size="14"><tspan font-weight="700">${s.name}:</tspan> the negatives of one row (illustration)</text>`;
for(let i=0;i<12;i++){const m=i>=12-s.n,x=20+i*54;h+=`<rect x="${x}" y="32" width="46" height="30" rx="4" fill="${m?'var(--c3)':'var(--c1)'}" fill-opacity="${m?0.75:0.35}" stroke="${m?'var(--c3)':'var(--c1)'}"/>`}
h+=`<rect x="20" y="76" width="14" height="14" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/><text x="40" y="88" fill="var(--mute)" font-size="13">random in-batch video</text><rect x="210" y="76" width="14" height="14" fill="var(--c3)" fill-opacity="0.75" stroke="var(--c3)"/><text x="230" y="88" fill="var(--mute)" font-size="13">mined hard negative</text>`;
s.rows.forEach((t,i)=>{const y=126+i*30;h+=`<text x="20" y="${y}" fill="var(--ink)" font-size="14" font-weight="700">${lab[i]}</text><text x="110" y="${y}" fill="var(--ink)" font-size="14">${t}</text>`});
svg.innerHTML=h;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===k)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(b.dataset.m)));draw('a')})();
</script>
</figure>

**The cost of going all-in.** These figures describe replacing the in-batch negatives with mined ones.

| | Value |
|---|---|
| Cost | about 2x training time, because mining is expensive |
| Benefit | 5-10 points of recall on familiar categories (65% -> 70-75%) |
| Loss | broad recall, which is the reason retrieval exists |

Going all-in fails because of the last row: it loses broad recall. A small mined share keeps the in-batch negatives that teach broad preference, so broad recall stays.

> PITFALL: The 65% -> 70-75% gain is measured on familiar categories only. It is not the overall Recall@100 of retrieval. That is about 65% on average and 75% for warm users, with all sources blended (See A7.3.2). Read as an overall gain, it hides the broad recall that going all-in loses.

**Why the mixture is standard.** Facebook's Embedding-based Retrieval paper (Huang et al. 2020) reports mined hard negatives blended with random negatives as one of its largest recall wins. DPR, ANCE and RocketQA report the same for dense retrieval. The pattern is mostly in-batch or random negatives, plus a small mined share. Hard negatives as the main signal belong to ranking, where separating similar good items is the objective (See A5).

> WEAK: These two are easy to confuse: training retrieval on hard negatives alone, and mixing a small share of them into the in-batch negatives. The two arguments against hard negatives are ranker-like behaviour and the extra mining cost. Both apply to the first case. The second case is standard practice and lifts recall. A test that separates them: what share of each row's negatives are still random in-batch videos? A row whose negatives are mostly in-batch still teaches broad preference.

**False negatives.** A mined hard negative is a video that the model scores high and the user did not click. "Not clicked" usually means "not shown" (See A2.2.4). So the closest mined videos are the most likely to be videos the user would have liked. Such a video is a false negative: a good video labelled as a negative. Pushing it away teaches the model to reject good videos.

> WEAK: These two are easy to confuse: a hard negative and a false negative. Both look the same in the log: a high score and no click. A hard negative is a video the user would not choose. A false negative is a video the user would have liked but never saw. The nearer a mined video is to the top of the list, the more likely it is a false negative. So take hard negatives from below the top of the mined list. Example: a team mines each user's top 5 unclicked results from the index. Recall drops after retraining, because the model learned to reject good videos.

**The rule.** Retrieval mixes a small share of mined hard negatives into mostly in-batch negatives. It takes them from below the top of the mined list. Hard negatives as the main signal belong to ranking.

**What goes wrong.** Each of the two errors has a cost. All-in costs about 2x training time and loses broad recall. Mining from the very top of the list fills the negatives with false negatives, and recall drops.

**Same pattern elsewhere.** A question-answering retriever has the same choice. Suppose it confuses passages about version 2 and version 3 of a product. A small share of mined hard negatives, the other version's passages, teaches that distinction. A passage that also answers the question must not be used as a negative. The general principle: a first stage learns broad relevance from random negatives, and hard negatives are a small, filtered addition.

#### Check yourself

1. Walk through why a retriever trained on hard negatives alone starts to miss the 7-minute salad video.
2. A store's retriever is trained with in-batch negatives. For a search like "phone case for model X", it returns cases for other phone models among the results. What would you add, and what must you guard against?
3. A team mines hard negatives from each user's top 5 unclicked index results. After retraining, recall drops. Why, and what should the team change?

<details><summary>Answers</summary>

1. With hard negatives only, every negative is a near look-alike, such as another pasta video. The model learns fine distinctions inside the categories the user already watches. It loses the broad judgment of what is roughly relevant. The salad video is relevant but outside that tight distribution, from an unfamiliar creator. So the model now scores it low, and retrieval misses it.
2. Add a small share of mined hard negatives, such as cases for other models, to the in-batch negatives. Keep most negatives in-batch, so the retriever still learns broad relevance. Guard against false negatives: a case that also fits model X must not be used as a negative.
3. The top unclicked results are the most likely false negatives: videos the user would have liked but never saw. Training pushed those good videos away. The team should sample from a band below the top of the mined list and remove known positives. Most negatives should stay in-batch (See A4.5.4).

</details>

*Source: core A4.5 (Hard Negatives in Retrieval; Why Not: Retrieval and Ranking Need Different Negatives; The Cost-Benefit of Going All-In; What to Do Instead When Recall Is Too Low); core A4.4 (In-Batch Negatives); qa Q62; review R01 #19; weakness 03.*

### A4.5.4 Hard negative mechanics


**The question.** In-batch negatives are mostly random videos. A small share of mined hard negatives helps retrieval (See A4.5.3). How are they added to InfoNCE in practice? Where do they enter the loss, how are they mined, which ones are taken, and what else must change?

- **A hard negative** is a video close to what the user likes, which they did not click. For a 5-minute pasta click, a 10-minute pasta video is one.
- **Mining** finds them with the current model's ANN (approximate nearest neighbor) index: take the user's top-scoring videos, drop the ones they interacted with, and sample from a band below the top. The very top is most likely to hold videos the user would have liked (See A4.5.3).

> EXAMPLE: U1's batch of 4 from A4.4.3 (B = 4), plus M = 2 mined videos that all rows share. The mined videos are a 10-minute pasta video and a bread recipe. U1's softmax now has 1 positive, 3 in-batch negatives and 2 mined negatives: 6 classes instead of 4.

**Step 1: where they go.** Mined hard negatives are extra terms in the softmax denominator, next to the in-batch negatives. Nothing else in the loss changes.

```
without mining   exp(s+/T) + sum over (B-1) in-batch negatives
with mining      exp(s+/T) + sum over (B-1) in-batch negatives + sum over M mined negatives
```

s+ is the positive's score, B the batch size, M the number of mined negatives.

> EXAMPLE: Take U1's row of A4.4.2, still at T = 0.1, and add only the first mined video: the 10-minute pasta video, with score 0.28, just below the positive's 0.30. As in A4.4.2, no logQ correction.
>
> | Video | Role | Score | exp(score / T) | Share before | Share after |
> |---|---|---|---|---|---|
> | 5-minute pasta | positive | 0.30 | 20.09 | 0.657 | 0.427 |
> | 10-minute pasta | mined negative | 0.28 | 16.44 | not in the row | 0.350 |
> | baking bread | in-batch negative | 0.20 | 7.39 | 0.242 | 0.157 |
> | guitar lesson | in-batch negative | 0.10 | 2.72 | 0.089 | 0.058 |
> | football highlights | in-batch negative | -0.10 | 0.37 | 0.012 | 0.008 |

- **The denominator grows** from 30.56 to 47.0, so the positive's share drops from 0.657 to 0.427 and the loss rises from 0.420 to 0.850. A jump in training loss when mining starts is expected.
- **The mined negative takes most of the push:** 0.350, which is 61% of the 0.573 on all four negatives, because it scores closest to the positive (See A4.4.3).
- **So the row now mostly learns to separate 5-minute from 10-minute pasta,** a distinction random negatives rarely carry.

<figure class="viz" id="viz-A4-5-4-denominator">
<svg viewBox="0 0 720 252" role="img" aria-label="U1's softmax before and after one mined negative joins the denominator: the positive's share drops from 0.657 to 0.427, and the mined negative takes 0.350">
<rect x="110" y="12" width="12" height="12" fill="var(--c2)" fill-opacity="0.85"/><text x="128" y="23" font-size="13" fill="var(--ink)">positive</text>
<rect x="210" y="12" width="12" height="12" fill="var(--c3)" fill-opacity="0.75"/><text x="228" y="23" font-size="13" fill="var(--ink)">mined negative</text>
<rect x="350" y="12" width="12" height="12" fill="var(--c1)" fill-opacity="0.45"/><text x="368" y="23" font-size="13" fill="var(--ink)">in-batch negatives</text>
<g font-size="14" fill="var(--ink)"><text x="8" y="68" font-weight="700">before</text><text x="8" y="162" font-weight="700">after</text></g>
<g font-size="13" fill="var(--mute)"><text x="8" y="86">in-batch only</text><text x="8" y="180">+1 mined</text></g>
<rect x="110" y="56" width="394.3" height="36" fill="var(--c2)" fill-opacity="0.85"/>
<rect x="504.3" y="56" width="145.1" height="36" fill="var(--c1)" fill-opacity="0.45"/>
<rect x="649.4" y="56" width="53.4" height="36" fill="var(--c1)" fill-opacity="0.3"/>
<rect x="702.8" y="56" width="7.2" height="36" fill="var(--c1)" fill-opacity="0.15"/>
<rect x="110" y="150" width="256.4" height="36" fill="var(--c2)" fill-opacity="0.85"/>
<rect x="366.4" y="150" width="209.9" height="36" fill="var(--c3)" fill-opacity="0.75"/>
<rect x="576.3" y="150" width="94.3" height="36" fill="var(--c1)" fill-opacity="0.45"/>
<rect x="670.6" y="150" width="34.7" height="36" fill="var(--c1)" fill-opacity="0.3"/>
<rect x="705.3" y="150" width="4.7" height="36" fill="var(--c1)" fill-opacity="0.15"/>
<g stroke="var(--line)" fill="none"><rect x="110" y="56" width="600" height="36"/><rect x="110" y="150" width="600" height="36"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="307" y="79">positive 0.657</text><text x="577" y="79">baking 0.242</text><text x="676" y="79">0.089</text>
<text x="238" y="173">positive 0.427</text><text x="471" y="173">10-minute pasta 0.350</text><text x="623" y="173">0.157</text>
</g>
<text x="110" y="112" font-size="13" fill="var(--mute)">denominator 30.56</text>
<text x="110" y="206" font-size="13" fill="var(--mute)">denominator 30.56 + 16.44 = 47.0</text>
<text x="8" y="240" font-size="14" fill="var(--ink)">The positive's share drops from 0.657 to 0.427, and the mined negative takes 61% of the push on negatives.</text>
</svg>
<figcaption>U1's softmax at T = 0.1, before and after one mined negative joins the denominator. Bar widths are the shares. The small segments at the right end are guitar and football.</figcaption>
</figure>

**Step 2: share the mined videos across the batch.** There are two designs, and their costs differ a lot.

- **Per-row.** Each row gets its own M mined videos. The batch encodes B users, B positives and B x M mined videos.
- **Shared.** The system mines M videos once and encodes them once, and every row uses all of them. The batch encodes B users, B positives and M mined videos.

At B = 256 and M = 100:

| Design | Encodings per batch |
|---|---|
| Per-row | 256 + 256 + 256 x 100 = 26,112 |
| Shared | 256 + 256 + 100 = 612 |

That is about 43x. The mined encodings alone differ by 256x: 25,600 against 100. So use shared mining unless there is a reason not to.

<figure class="viz" id="viz-A4-5-4-encodings">
<div class="ctl"><label for="b443">Batch size B</label><input type="range" id="b443" min="0" max="3" step="1" value="2"><output id="ob443"></output></div>
<div class="ctl"><label for="m443">Mined negatives M</label><input type="range" id="m443" min="0" max="4" step="1" value="3"><output id="om443"></output></div>
<svg viewBox="0 0 700 176" role="img" aria-label="Encodings per batch for per-row and shared mining at the chosen batch size and number of mined negatives"></svg>
<figcaption>Encodings per batch: per-row is 2B + B x M, and shared is 2B + M. The per-row bar always fills the width, and the shared bar uses the same scale. At B = 256 and M = 100 the shared bar is about 2% of the per-row bar.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-5-4-encodings'),svg=f.querySelector('svg'),rb=f.querySelector('#b443'),rm=f.querySelector('#m443'),ob=f.querySelector('#ob443'),om=f.querySelector('#om443');
const Bs=[64,128,256,512],Ms=[0,10,50,100,200],fmt=v=>v.toLocaleString('en-US');
const draw=()=>{const B=Bs[+rb.value],M=Ms[+rm.value],pr=2*B+B*M,sh=2*B+M,W=470,ws=Math.max(3,W*sh/pr);ob.textContent=B;om.textContent=M;
const last=M?`Per-row needs ${(pr/sh).toFixed(1)} times as many encodings. Classes per row: ${B} + ${M} = ${fmt(B+M)}.`:'With M = 0 the two designs are the same, because nothing is mined.';
svg.innerHTML=`<text x="10" y="40" fill="var(--ink)" font-size="14">per-row</text><rect x="100" y="20" width="${W}" height="30" rx="4" fill="var(--c3)" fill-opacity="0.5" stroke="var(--c3)"/><text x="${100+W+8}" y="40" fill="var(--ink)" font-size="14">${fmt(pr)}</text>
<text x="10" y="90" fill="var(--ink)" font-size="14">shared</text><rect x="100" y="70" width="${ws}" height="30" rx="4" fill="var(--c4)" fill-opacity="0.6" stroke="var(--c4)"/><text x="${100+ws+8}" y="90" fill="var(--ink)" font-size="14">${fmt(sh)}</text>
<text x="10" y="134" fill="var(--ink)" font-size="14">per-row: ${B} + ${B} + ${B} x ${M} = ${fmt(pr)}. shared: ${B} + ${B} + ${M} = ${fmt(sh)}.</text>
<text x="10" y="160" fill="var(--ink)" font-size="14">${last}</text>`};
rb.addEventListener('input',draw);rm.addEventListener('input',draw);draw()})();
</script>
</figure>

**Step 3: mining.** The current model's ANN index does the mining, in three steps.

1. For each user, the index retrieves the top K videos.
2. The mining job removes the user's known positives.
3. The training job samples negatives from the rest.

**Step 4: refresh.** Mining cannot run at every training step. So a mining index is rebuilt every N steps, and training draws from that pool. Negatives mined with an old checkpoint stop being hard as the model improves. So the refresh cadence matters. This refresh is the point of ANCE (Xiong et al. 2020).

**Step 5: take a band below the top.** The top of the mined list holds the most likely false negatives (See A4.5.3). So the training job samples from a band below the top. It also drops any video the user interacted with later in the log. Facebook's EBR paper samples from such a band and reports that the hardest negatives hurt.

<figure class="viz" id="viz-A4-5-4-band">
<svg viewBox="0 0 700 180" role="img" aria-label="One user's mined list, ranks 1 to 12. The top ranks are skipped as likely false negatives, a known positive and a video the user interacted with later are removed, and hard negatives are sampled from a band below the top">
<g font-size="13" fill="var(--ink)">
<text x="20" y="20">skip the top:</text>
<text x="20" y="36">likely false negatives</text>
</g>
<path d="M20 48 V42 H174 V48" fill="none" stroke="var(--mute)" stroke-width="1.5"/>
<g stroke-width="1.5">
<rect x="20" y="54" width="46" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="74" y="54" width="46" height="40" rx="4" fill="none" stroke="var(--mute)" stroke-dasharray="4 3"/>
<rect x="128" y="54" width="46" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="182" y="54" width="46" height="40" rx="4" fill="var(--c2)" fill-opacity="0.2" stroke="var(--c2)"/>
<rect x="236" y="54" width="46" height="40" rx="4" fill="var(--c2)" fill-opacity="0.2" stroke="var(--c2)"/>
<rect x="290" y="54" width="46" height="40" rx="4" fill="var(--c2)" fill-opacity="0.2" stroke="var(--c2)"/>
<rect x="344" y="54" width="46" height="40" rx="4" fill="var(--c2)" fill-opacity="0.2" stroke="var(--c2)"/>
<rect x="398" y="54" width="46" height="40" rx="4" fill="none" stroke="var(--mute)" stroke-dasharray="4 3"/>
<rect x="452" y="54" width="46" height="40" rx="4" fill="var(--c2)" fill-opacity="0.2" stroke="var(--c2)"/>
<rect x="506" y="54" width="46" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="560" y="54" width="46" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<rect x="614" y="54" width="46" height="40" rx="4" fill="var(--soft)" stroke="var(--line)"/>
</g>
<g font-size="15" text-anchor="middle">
<text x="43" y="79" fill="var(--mute)">1</text><text x="97" y="79" fill="var(--mute)">2</text><text x="151" y="79" fill="var(--mute)">3</text>
<text x="205" y="79" fill="var(--ink)">4</text><text x="259" y="79" fill="var(--ink)">5</text><text x="313" y="79" fill="var(--ink)">6</text><text x="367" y="79" fill="var(--ink)">7</text>
<text x="421" y="79" fill="var(--mute)">8</text><text x="475" y="79" fill="var(--ink)">9</text>
<text x="529" y="79" fill="var(--mute)">10</text><text x="583" y="79" fill="var(--mute)">11</text><text x="637" y="79" fill="var(--mute)">12</text>
</g>
<path d="M182 100 V106 H498 V100" fill="none" stroke="var(--c2)" stroke-width="1.5"/>
<text x="340" y="124" font-size="13" fill="var(--ink)" text-anchor="middle">sample hard negatives from this band</text>
<g font-size="13" fill="var(--mute)">
<text x="20" y="152">dashed = removed: rank 2 is a known positive,</text>
<text x="20" y="170">and the user interacted with rank 8 later in the log.</text>
</g>
</svg>
<figcaption>One user's mined list from the current index, ranks 1 to 12. The positions of the band are an illustration: the band's place below the top is a tuning choice that no source fixes.</figcaption>
</figure>

**Step 6: no logQ correction on mined negatives.** The logQ correction subtracts log(p_j) from a negative's logit. Here p_j is the probability that video j was sampled as a negative (See A4.4.4). In-batch negatives are sampled in proportion to popularity, and p_j estimates that. Mined negatives are selected by their ANN score, so there is no popularity bias to remove.

```
in-batch negative:   logit = s/T - log(p_j)      # removes the popularity bias of in-batch sampling
mined negative:      logit = s/T                 # selected by ANN score: nothing to remove
```

Applying the correction anyway would raise the logits of rare mined videos for no reason. Take a mined video with p_j = 0.01. Then -log(0.01) = 4.61 is added to its logit. That multiplies its term in the denominator by 100, because exp(4.61) = 100. So the loss would push that video down much harder than its score warrants.

**Step 7: tune T again.** Hard negatives score high, so the softmax share concentrates on them. At a low T, almost all of a row's share can go to one negative. That makes the updates spiky (See A4.4.5).

**Step 8: what to watch.** Three signals show whether mining works.

1. Warm-user recall should rise. This is the gain that the mined negatives are for.
2. A drop in cold-user recall means broad recall is being lost.
3. A jump in the training loss is expected, because the new negatives are harder.


**The rule.** Mined negatives change only the denominator. The other steps keep their cost low and their labels right. Keep the mined share small, because in-batch negatives teach broad preference, which is retrieval's job (See A4.5.3). Share the mined videos, refresh them, and take them from below the top. Leave them out of the logQ correction, and tune T again.

**What goes wrong.** Each step guards against one failure. Per-row mining costs about 43 times the encodings. A stale mining index yields negatives that are no longer hard. The top of the list yields false negatives. The logQ correction on mined videos pushes rare videos down for no reason. An old T can make the updates spiky.

> FIXED: An earlier answer said retrieval should use no hard negatives, and the material gave no mechanics for adding them. Reviews R01 #19 and R02 #14 changed both. A small mined share is the standard (See A4.5.3), and the steps above show how it is added. The cost comparison in R02 #14 was also corrected. All encodings differ by about 43x (26,112 against 612), and the 256x figure counts only the mined encodings.

> KEY: Mined negatives are extra terms in the denominator. They are shared across the batch: 612 encodings instead of 26,112 at B = 256 and M = 100. They come from the current model's index, refreshed every N steps, and are taken from a band below the top. They get no logQ correction, and T is tuned again. Warm-user recall should rise while cold-user recall holds.


#### Check yourself

1. The 10-minute pasta video (score 0.28) joins U1's row at T = 0.1. Walk through the denominator, the positive's share, the loss and the push.
2. A teammate applies the logQ correction to every negative, mined ones included, "to be consistent". What happens to a rare mined video?
3. Walk through the encodings per batch for per-row and shared mining at B = 256 and M = 100. How many classes does each row's softmax have in the shared design?
4. A question-answering retriever adds mined passages from its own index to its in-batch negatives, and applies the logQ correction to every negative. Which negatives should get the correction? What does the wrong version do to a rare mined passage with p_j = 0.01?
5. Mining starts. Then the training loss jumps, warm-user recall rises 4 points, and cold-user recall drops 3 points. Which of these are expected, and which is a warning?

<details><summary>Answers</summary>

1. Its exp is e^2.8 = 16.44, so the denominator grows from 30.56 to 47.0. The positive's share drops from 0.657 to 0.427, the loss rises from 0.420 to 0.850, and the mined video takes 0.350 of the push, 61% of the 0.573 on all negatives.
2. The correction adds -log(p_j), which is large for a rare video. But the mined video was selected by score, not sampled by popularity, so there is no bias to remove. Its logit rises for no reason, and it takes a much larger share of the push.
3. Per-row: 256 users + 256 positives + 256 x 100 mined videos = 26,112 encodings. Shared: 256 + 256 + 100 = 612. That is about 43x. The mined encodings alone are 25,600 against 100, which is 256x. Each row's softmax has 1 positive, 255 in-batch negatives and 100 mined negatives: 356 classes.
4. Only the in-batch negatives, because only they were sampled in proportion to popularity. The mined passages were selected by ANN score. A rare mined passage with p_j = 0.01 gets 4.61 added to its logit. That multiplies its term in the denominator by 100, so the loss pushes it down far harder than its score warrants.
5. The loss jump is expected, because the new negatives are harder. The rise in warm-user recall is the intended gain. The drop in cold-user recall is the warning: broad recall is being lost. Broad recall comes from the in-batch negatives, so check first that the mined share is still small.

</details>

*Source: core A4.5 (Adding Mined Hard Negatives: the Mechanics; In-Batch Negatives: Limitation; Popularity Bias from In-Batch Negatives: logQ Correction; Why Not: Retrieval and Ranking Need Different Negatives); core A4.10 (What to Do Instead When Recall Is Too Low); review R02 #14, R01 #19.*

### A4.5.5 Mixed negatives: in-batch, random and hard in one setup

**The question.** One row can take negatives from three places: the other rows of the batch, the whole catalog, and mining. How does one setup combine them? What must be set so that the three groups work together?

The setup keeps all three groups, because each teaches something different. It uses many easy negatives and a few hard ones. Three settings make the groups work together: a logQ correction for each sampler, a ratio of easy to hard, and a mask for accidental hits. Then the team chooses how the hard negatives enter the loss.

> EXAMPLE: One row at B = 256. The counts are illustrative.
>
> | Group | Source | Count per positive | Teaches | logQ correction |
> |---|---|---|---|---|
> | In-batch | the other rows' positives | B - 1 = 255 | broad preference | yes |
> | Random | uniform draws from the whole catalog, shared by the batch | 500 | the long tail and new videos | yes, one constant |
> | Hard | mined, or chosen by a rule | 8 | fine boundaries | none |
>
> The row's softmax has 1 + 255 + 500 + 8 = 764 classes. Uniform means that every video in the catalog has the same chance to be drawn.

<figure class="viz" id="viz-A4-5-5-row">
<svg viewBox="0 0 700 268" role="img" aria-label="One row's softmax at B = 256: 1 positive, 255 in-batch, 500 random and 8 hard negatives, drawn in proportion, with the logit each group uses">
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">One row's softmax at B = 256: 764 classes, widths in proportion (counts illustrative)</text>
<g stroke-width="1.5">
<rect x="110" y="34" width="4" height="34" fill="var(--c2)" fill-opacity="0.85" stroke="var(--c2)"/>
<rect x="114" y="34" width="190" height="34" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/>
<rect x="304" y="34" width="373" height="34" fill="var(--c4)" fill-opacity="0.3" stroke="var(--c4)"/>
<rect x="677" y="34" width="6" height="34" fill="var(--c3)" fill-opacity="0.85" stroke="var(--c3)"/>
</g>
<text x="100" y="56" font-size="13" fill="var(--ink)" text-anchor="end">1 positive</text>
<g stroke="var(--mute)" stroke-width="1"><path d="M209 68 V84"/><path d="M490 68 V84"/><path d="M680 68 V84"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="209" y="100" font-weight="700">255 in-batch</text>
<text x="209" y="118">s/T - log(B x p_j)</text>
<text x="209" y="136" fill="var(--mute)">broad preference</text>
<text x="470" y="100" font-weight="700">500 random</text>
<text x="470" y="118">s/T - log(M / N) = s/T + 15.6</text>
<text x="470" y="136" fill="var(--mute)">the long tail, new uploads</text>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="end">
<text x="690" y="100" font-weight="700">8 hard</text>
<text x="690" y="118">s/T, no correction</text>
<text x="690" y="136" fill="var(--mute)">fine boundaries</text>
</g>
<g font-size="14" fill="var(--ink)">
<text x="8" y="182">Easy to hard: 755 to 8, about 94 to 1.</text>
<text x="8" y="206">Accidental hit: the row's own positive among its negatives. Its logit is set to -inf, so its exp is 0.</text>
<text x="8" y="230">Each sampled group is corrected by its own expected count. The mined group was chosen by score,</text>
<text x="8" y="250">so it gets no correction.</text>
</g>
</svg>
<figcaption>The 755 easy negatives fill almost the whole row, and the 8 hard ones are the thin orange slice at the right end. Under each group is the logit it uses: s is the score, and the two sampled groups each get their own correction.</figcaption>
</figure>

**Setting up the mix, step by step.**

1. **Random negatives cover what the batch never shows.** An in-batch negative is some row's positive. A video that nobody engaged with in the training window never appears as one. So the model is never trained to score it low. The long tail and the about 100k videos added each day are such videos. ANN search scores all 3 billion videos at serving. So a video that was never pushed down can score high by accident. Uniform draws from the whole catalog cover these videos. This is called mixed negative sampling (Yang et al., WWW 2020; check against the paper). Random negatives are still easy, so they do not replace hard ones.
2. **Each sampler gets its own logQ correction.** The correction subtracts the log of each video's expected count among the row's negatives (See A4.4.4). The two samplers give different counts.
   - In-batch: a video with stream frequency p_j is expected B x p_j times. At p_j = 1e-6 and B = 256 that is 0.000256. So the correction adds -log(0.000256) = 8.27 to its logit.
   - Random: every video has the same expected count, M / N, with M = 500 draws and N = 3 billion videos. So the correction adds -log(M / N) = 15.6 to every random video's logit.
   - Exactly, a video can arrive by either route, so its expected count is B x p_j + M / N.
3. **Both sampled groups must be corrected.** A4.4.4 showed that multiplying every p by one constant changes nothing. That holds within one group only. Suppose only the in-batch group is corrected. At equal scores, each in-batch video's term is then exp(8.27) = 3,906 times larger than a random video's. The 500 random videos get about 0.05% of the row's share, so they teach almost nothing. Correct only the random group, and the in-batch group gets less than one millionth. The hard group gets no correction, because it was selected by score (See A4.5.4).
4. **Accidental hits are masked.** Two rows can share a popular positive. The random sampler can also draw a row's own positive. Then the positive also sits in its own denominator, and the loss pushes it down. For example, U1 and U5 both clicked the 5-minute pasta video in one batch. U1's row then holds pasta twice, at the same logit 3. The positive's share falls from 0.657 to 0.397, and the copy pushes pasta down by 0.397. The mask sets the copy's logit to -inf, so its exp is 0, and the row is as before.
5. **Easy negatives far outnumber hard ones.** Facebook's EBR paper reports about 100:1 easy to hard as its best blend (check against the paper). The row above has 255 + 500 = 755 easy against 8 hard, about 94:1. The ratio is a hyperparameter. The team tunes it on Recall@K by user segment, because too many hard negatives bring back the all-in failure (See A4.5.3).
6. **The hard negatives enter the loss in one of two ways.**
   - In the same softmax row, as in A4.5.4. This is simple. Hard negatives score high, so at a low T most of the row's push goes to them, and T must be tuned again (See A4.5.6).
   - As a separate term: L = L_InfoNCE + lambda x L_triplet. L_triplet is the mean over the row's hard negatives of max(0, margin - s_pos + s_hard) (See A4.4.8). The softmax keeps only the in-batch and random negatives, so T does not concentrate the push on the hard ones. Each hard negative gets a fixed push until the positive leads it by the margin, and then none. The cost is two more settings: lambda, the weight of the triplet term, and the margin.
7. **Hard negatives come after the model ranks sensibly.** Training starts with in-batch and random negatives only. An untrained model's top-scored videos are close to random. So its "hard" negatives are random too, and the mining cost buys nothing. This order is called a curriculum.

**Where hard negatives come from.** Four sources differ in hardness and cost.

| Source | Hardness | Cost | Problem |
|---|---|---|---|
| ANN mining (See A4.5.4) | high | a mining index rebuilt every N steps | the top of the list holds false negatives, so use a band below the top |
| The highest-scoring in-batch videos | medium | none: they are already scored | limited to the videos in the batch |
| Impressions shown but not clicked | high: the old ranker chose them | none: they are in the log | noisy, because a skip is not a dislike. They reflect the old system's choices (See A7.2.2). EBR reports worse recall with them than with random negatives (check against the paper) |
| A rule: same category or creator, no engagement | medium | a lookup | catches only the confusions the rule names |

**The rule.** Keep the three groups in one setup. Correct each sampled group by its own expected count, and leave the mined group uncorrected. Mask accidental hits. Keep easy negatives far more numerous than hard ones, and add the hard ones after the model ranks sensibly.

**What goes wrong.** Each setting has its failure.

- **The random group left uncorrected.** The 500 random videos get about 0.05% of the share. So the long tail is still almost never pushed down, although that is the job of the group.
- **No mask.** A popular video is a positive in many rows. In each row that holds a copy, the loss pushes the video down as well as up.
- **Too many hard negatives.** Broad recall falls, as in the all-in case.
- **Mining from the first step.** The mined videos are random, and the mining index costs time for nothing.

> KEY: A mixed setup has in-batch, random and hard negatives, about 94 easy to 1 hard in the illustrative row. Random negatives cover videos never seen as a click. Each sampled group gets its own logQ correction, and mined negatives get none. Mask accidental hits. Add hard negatives in the same row with T retuned, or as a separate triplet term, after the model ranks sensibly.

#### Check yourself

1. Walk through the logQ correction for one random video and for one in-batch video with p_j = 1e-6, at B = 256, M = 500 and N = 3 billion. What happens if only the in-batch group is corrected?
2. A store trains its product retriever with in-batch negatives only. Products that nobody bought in the training window sometimes appear near the top for unrelated shoppers. Why? Which group of negatives fixes it, and what correction does that group need?
3. U1 and U5 both clicked the 5-minute pasta video in the same batch. What happens to U1's row without a mask? What does the mask do?

<details><summary>Answers</summary>

1. The random video's expected count is M / N = 500 / 3 billion, so its correction is -log(M / N) = 15.6. The in-batch video's expected count is B x p_j = 256 x 1e-6 = 0.000256, so its correction is 8.27. If only the in-batch group is corrected, each in-batch term is 3,906 times larger than a random term at equal scores. The 500 random videos then get about 0.05% of the row's share, and they teach almost nothing.
2. An in-batch negative is another row's purchase. A product nobody bought never appears as one, so the model is never trained to score it low. At serving, the index scores every product, so such a product can score high by accident. Random negatives drawn uniformly from the catalog fix it. They need their own logQ correction, one constant for every random product: -log(M / N).
3. Pasta is U1's positive, and it also appears among U1's negatives as U5's positive. Both copies have logit 3. So the positive's share falls from 0.657 to 0.397, and the copy pushes pasta down by 0.397. The loss now pushes the same video up and down in one row. The mask sets the copy's logit to -inf. Its exp is 0, so the row returns to a share of 0.657.

</details>

*Source: core A4.5 (Mixed Negatives: In-Batch, Random and Hard in One Setup; Adding Mined Hard Negatives: the Mechanics); core A4.4 (Popularity Bias from In-Batch Negatives: logQ Correction; InfoNCE, Sampled Softmax, BCE and Triplet Loss Compared); review R02 #46.*

### A4.5.6 False negatives, temperature, and what to watch

**The question.** Mined hard negatives bring two risks. Some of them are false negatives: videos the user would have liked, used as negatives because they were not shown. And the temperature T sets how much of the push each negative gets. How do the two risks interact? What must the team watch once mining runs?

The largest push in a row goes to the highest-scoring negative. False negatives are most likely at the top of the mined list, where scores are highest. A lower T sends even more of the push to that one video. So three defences work together: a band below the top, a retuned T, and a set of signals to watch.

> EXAMPLE: U1's row from A4.4.2 at T = 0.1, plus one mined video, in two cases.
>
> | Case | Mined video's score | Positive's share | Mined video's share | Its part of the push on all negatives |
> |---|---|---|---|---|
> | From the band: the 10-minute pasta video | 0.28, below the positive | 0.427 | 0.350 | 61% |
> | From the top: a video U1 would have liked but never saw | 0.33, above the positive | 0.348 | 0.470 | 72% |

**How the two risks combine, step by step.**

1. **The mining index returns the videos the model scores highest.** "Not clicked" usually means "not shown" (See A2.2.4). So the top of the list holds the videos the user would most likely have liked.
2. **The softmax gives the largest push to the highest-scoring negative.** Each negative's push equals its share (See A4.4.2). In the second case the false negative gets 0.470, more than the positive's own share of 0.348. So the row mostly teaches the model to score a liked video lower.
3. **A lower T concentrates the push further.** Dividing by a smaller T widens the gaps between the logits. So the top negative's part of the push grows.

| T | From the band (0.28): its part of the push | From the top (0.33): its part of the push |
|---|---|---|
| 1.0 | 29% | 30% |
| 0.1 | 61% | 72% |
| 0.07 | 71% | 84% |
| 0.05 | 81% | 92% |
| 0.03 | 93% | 99% |
| 0.02 | 98% | 99.8% |

At T = 0.02, almost all of each row's push goes to one video. Such updates are called spiky: each row's step depends on a single negative. If that negative is a false one, the whole step pushes a liked video down.

<figure class="viz" id="viz-A4-5-6-temp">
<div class="ctl"><button type="button" id="b4506a">From the band: 0.28</button><button type="button" id="b4506b">From the top: 0.33</button><label for="t4506">T</label><input type="range" id="t4506" min="0" max="7" step="1" value="4"><output id="o4506"></output></div>
<svg viewBox="0 0 700 290" role="img" aria-label="Softmax shares in U1's row with one mined video, at the chosen temperature, for a mined video from the band or from the top of the list"></svg>
<figcaption>Pick a case, then lower T. The mined video's part of the push grows toward 100%. From the top, that push goes to a video the user would have liked.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-5-6-temp'),svg=f.querySelector('svg'),r=f.querySelector('#t4506'),o=f.querySelector('#o4506'),ba=f.querySelector('#b4506a'),bb=f.querySelector('#b4506b');
const Ts=[0.02,0.03,0.05,0.07,0.1,0.2,0.5,1.0];let mode='a';
const draw=()=>{const T=Ts[+r.value],fn=mode==='b';o.textContent=T;
const names=['5-minute pasta (positive)',fn?'liked, never shown (mined)':'10-minute pasta (mined)','baking bread','guitar lesson','football highlights'];
const s=[0.30,fn?0.33:0.28,0.20,0.10,-0.10],e=s.map(x=>Math.exp(x/T)),z=e.reduce((a,b)=>a+b,0),p=e.map(x=>x/z),neg=1-p[0],part=100*p[1]/neg,L=-Math.log(p[0]);
const col=['var(--c2)','var(--c3)','var(--c1)','var(--c1)','var(--c1)'];
let h=`<text x="8" y="18" fill="var(--mute)" font-size="13">video</text><text x="215" y="18" fill="var(--mute)" font-size="13">score</text><text x="270" y="18" fill="var(--mute)" font-size="13">share of the softmax at T = ${T}</text>`;
s.forEach((v,i)=>{const y=28+i*34,w=Math.max(2,p[i]*330);
h+=`<text x="8" y="${y+19}" fill="var(--ink)" font-size="14">${names[i]}</text><text x="215" y="${y+19}" fill="var(--ink)" font-size="14">${v.toFixed(2)}</text>`+
`<rect x="270" y="${y+3}" width="${w.toFixed(1)}" height="22" rx="4" fill="${col[i]}" fill-opacity="${i===0?0.85:(i===1?0.75:0.45)}"/><text x="${(278+w).toFixed(1)}" y="${y+19}" fill="var(--ink)" font-size="14">${p[i].toFixed(3)}</text>`});
h+=`<text x="8" y="222" fill="var(--ink)" font-size="14">The mined video takes ${part<99.5?part.toFixed(0):part.toFixed(1)}% of the push on the four negatives.</text>`;
h+=`<text x="8" y="246" fill="var(--ink)" font-size="14">Positive's share ${p[0].toFixed(3)}, loss ${L.toFixed(3)}.</text>`;
h+=`<text x="8" y="270" fill="var(--c2)" font-size="14">${fn?'A false negative: the largest push goes to a video the user would have liked.':'A real hard negative: the push teaches 5-minute against 10-minute pasta.'}</text>`;
svg.innerHTML=h;ba.setAttribute('aria-pressed',String(!fn));bb.setAttribute('aria-pressed',String(fn))};
ba.addEventListener('click',()=>{mode='a';draw()});bb.addEventListener('click',()=>{mode='b';draw()});r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Why the score alone cannot separate them.** A hard negative and a false negative look the same in the log: a high score and no click (See A4.5.3). Both become more likely toward the top of the list. So the defences use the rank and the later log, and they do not rely on the score alone.

**The three defences.** Each one works at a different point.

1. **Before the loss: a band below the top.** The training job samples from a band below the top of the mined list. It also drops any video the user interacted with later in the log (See A4.5.4). This keeps the likeliest false negatives out of the row.
2. **In the loss: retune T.** A change in the mix changes the denominator, so the old T no longer fits. No direction is established, because the batch size, the mined share and T interact. So the team reads the training curves (See A4.4.6, A4.4.7).
3. **Or move the hard negatives out of the softmax.** As a separate triplet term (See A4.5.5), they no longer share the softmax, so T cannot concentrate the push on them. The margin also stops the push on a false negative once the positive leads it.

**What to watch.** Five signals tell the team whether mining works.

| Signal | Expected or warning | What it means | Action |
|---|---|---|---|
| The training loss jumps when mining starts | expected | the new negatives are harder: 0.420 -> 0.850 in U1's row | none |
| Warm-user recall rises | expected | the gain the mined negatives are for | keep the setup |
| Cold-user or broad recall falls | warning | broad recall is being lost: the all-in failure starting | lower the hard share |
| Overall recall falls after mining from the very top | warning | false negatives: liked videos are pushed down | move the band lower, and drop later interactions |
| Recall stays flat while the loss keeps decreasing | warning | T is too low | retune T (See A4.4.7) |

**The rule.** Keep false negatives out with a band below the top and the later log. Retune T whenever the mix changes, or move the hard negatives to a separate term. Then read warm and cold recall separately.

**What goes wrong.** A team mines each user's top 5 unclicked videos and lowers T to 0.03 "to focus on the hard negatives". At T = 0.03 a top mined video takes about 99% of its row's push. Many of those videos are ones the users would have liked. So the model learns to reject good videos, and recall drops after the retrain.

> KEY: False negatives are most likely at the top of the mined list, and the softmax gives the top negative the largest push. A lower T concentrates it further: one mined video takes 61% of the push at T = 0.1 and 98% at T = 0.02. Sample from a band below the top, retune T from the curves, and watch warm and cold recall separately.

#### Check yourself

1. Walk through the band case at T = 0.1 and at T = 0.02. What part of the push goes to the 10-minute pasta video, and what does "spiky" mean here?
2. A job site mines hard negatives for its posting retriever. At the top of one candidate's mined list is a posting the candidate would have applied to but never saw. It scores above the posting the candidate applied to. What does the loss do with it at a low T, and what should the team change?
3. After mining is added, the team lowers T from 0.07 to 0.03. Recall stays flat while the training loss keeps decreasing. What do you read from this, and what do you do?

<details><summary>Answers</summary>

1. At T = 0.1, the mined video's share is 0.350 of the 0.573 on all negatives, which is 61%. At T = 0.02, the gaps between logits are 5 times wider. The mined video then takes 0.268 of the 0.273 on all negatives, which is 98%. Spiky means that each row's step depends almost entirely on that one video. If it were a false negative, the whole step would push a liked video down.
2. The softmax gives the largest push to the highest-scoring negative, and a lower T concentrates it further. So most of that row's push lowers a posting the candidate wanted. The team should sample from a band below the top, drop postings the candidate applied to later in the log, and retune T. Moving the hard negatives to a separate triplet term would also limit the push.
3. Recall flat while the loss keeps decreasing is the sign of a T that is too low. At T = 0.03 one mined video can take over 90% of its row's push, so the steps are spiky. Retune T by reading the curves. No direction is established, because the batch size, the mined share and T interact.

</details>

*Source: core A4.5 (Adding Mined Hard Negatives: the Mechanics; Mixed Negatives: In-Batch, Random and Hard in One Setup; When the Model Needs Hard Negatives); core A4.4 (Temperature Parameter; Why Temperature Matters Here But Not in Classification; Temperature vs Learning Rate); review R02 #14, R01 #19; weakness 03.*

#### What to remember

- Mix a small share of mined hard negatives into mostly in-batch negatives. Hard negatives alone give retrieval the ranking objective: about 2x training time for 5-10 points on familiar categories, and broad recall lost.
- Add hard negatives only for a fine-boundary failure: a loss near 0 early, recall right by category and wrong by item, near-miss candidates. Popularity skew, cold start, index loss and a small K need other fixes.
- The closest unclicked videos are the most likely false negatives, so take mined negatives from a band below the top.
- Mined negatives are extra denominator terms. Share them across the batch: 612 against 26,112 encodings at B = 256 and M = 100, about 43x.
- Mine from the current model's index, rebuilt every N steps (ANCE). Do not apply the logQ correction to mined negatives, and tune T again.
- After mining starts, warm-user recall should rise, and a jump in training loss is expected. A drop in cold-user recall is the warning.
- Random negatives from the whole catalog cover videos that never appear as a click. Each sampled group gets its own logQ correction, mined negatives get none, and accidental hits are masked. Easy negatives far outnumber hard ones: about 94 to 1 in the illustrative row.
- False negatives sit at the top of the mined list, where the push is largest, and a lower T concentrates it: one mined video takes 61% of the push at T = 0.1 and 98% at T = 0.02. Use the band, retune T, and read warm and cold recall separately.

## A4.6 ANN index and serving

Given 3 billion video vectors, how does retrieval search them fast enough, and how does the index stay in step with the model? Modules A4.3 to A4.5 built and trained the two-tower model. Its video tower turns every video into a list of 64 numbers, computed in advance. Its user tower turns the user into 64 numbers at request time (See A4.3.2). Retrieval must now find the 100 videos whose numbers best match the user's. Exact search compares the user with all 3 billion videos. That costs 192 billion multiply-adds per request, far over the 50ms budget (See A4.1.1). This module explains the approximate nearest neighbor (ANN) index that replaces exact search. It covers four things. First, what "similar" means. Then how the IVF index chooses which videos to compare, and which index type fits in memory. Finally, why every retrain of the model forces a rebuild of the index.

### A4.6.1 Similarity metric and normalization


**The question.** The index must find the videos most similar to the user. "Similar" can be measured in three standard ways. Which one does retrieval use, and why does it rescale every vector to length 1 first?

A vector here is a list of numbers, such as the 64 numbers of an embedding. Three standard measures compare two vectors u and v:

```
dot product         sum(u*v)                      fastest, no fixed range, changes with length
cosine similarity   dot(u,v) / (||u|| * ||v||)    between -1 and 1, depends only on direction
L2 distance         sqrt(sum((u-v)^2))            straight-line distance, changes with length
```

A dot product multiplies the two lists position by position and adds the results. `||u||` is the length of u: square each number, add the squares, and take the square root. Cosine divides the dot product by both lengths, so only the direction is left. L2 distance is how far apart the two points are.

> EXAMPLE: Two users with the same taste. Real embeddings have 64 numbers; these have 3.
>
> | User | 1: cooking | 2: sports | 3: music | Length |
> |---|---|---|---|---|
> | User_A | 0.1 | -0.2 | 0.3 | 0.374 |
> | User_B | 0.2 | -0.4 | 0.6 | 0.748 |
>
> Both like cooking and music, and both dislike sports. Each of User_B's numbers is exactly 2 x User_A's.

Compare the two users with each measure.

1. **L2 distance.** The differences are 0.1, -0.2 and 0.3. Their squares add up to 0.01 + 0.04 + 0.09 = 0.14, and sqrt(0.14) = 0.374. So L2 reports that the two users differ by 0.374.
2. **Cosine.** The dot product is 0.1x0.2 + 0.2x0.4 + 0.3x0.6 = 0.28, because the two negative numbers multiply to a positive one. The lengths multiply to 0.374 x 0.748 = 0.28. So cosine = 0.28 / 0.28 = 1.000: the same direction.

The two users have the same taste, so cosine gives the right answer. L2 gives the wrong one for this purpose. The reason is what each part of a vector means. The direction says what kind of content the user likes. The length is a side effect of training: the optimizer's dynamics, the starting values, and how large the gradients happened to be. It says nothing about taste. So two users with the same taste can end up with vectors of different lengths, for example when one is more active. L2 separates them, and cosine keeps them together. The gap grows with the length ratio. At 5x, L2 reports 1.50, and cosine still reports 1.0.

<figure class="viz" id="viz-A4-6-1-scale">
<div class="ctl"><label for="s451">User_B = k x User_A, with k =</label><input type="range" id="s451" min="0" max="7" step="1" value="1"><output id="o451"></output></div>
<svg viewBox="0 0 700 266" role="img" aria-label="User_A and a scaled copy User_B on one line from the origin, with their L2 distance, cosine and dot product, before and after L2 normalization"></svg>
<figcaption>Each line shows a vector's length, measured from the origin, on the same scale. Top: User_A and User_B point in the same direction, so L2 distance grows with the length ratio while cosine stays at 1.000. Bottom: after normalization both have length 1, so they coincide, and the dot product equals the cosine.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-6-1-scale'),svg=f.querySelector('svg'),r=f.querySelector('#s451'),o=f.querySelector('#o451');
const A=[0.1,-0.2,0.3],ks=[1.5,2,2.5,3,3.5,4,4.5,5],L=[0,0.5,1,1.5,2];
const len=v=>Math.sqrt(v.reduce((s,x)=>s+x*x,0)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),dist=(a,b)=>Math.sqrt(a.reduce((s,x,i)=>s+(x-b[i])*(x-b[i]),0));
const X=l=>60+l*300,vec=v=>'['+v.map(x=>String(+x.toFixed(2))).join(', ')+']';
const axis=y=>`<line x1="60" y1="${y}" x2="660" y2="${y}" stroke="var(--mute)"/>`+L.map(l=>`<line x1="${X(l)}" y1="${y-6}" x2="${X(l)}" y2="${y+6}" stroke="var(--mute)"/>`).join('')+`<circle cx="60" cy="${y}" r="3" fill="var(--mute)"/><text x="50" y="${y+5}" text-anchor="end" fill="var(--mute)" font-size="13">origin</text>`;
const draw=()=>{const k=ks[+r.value],B=A.map(x=>k*x),la=len(A),lb=len(B),An=A.map(x=>x/la),Bn=B.map(x=>x/lb);
const xa=X(la),xb=X(lb),xm=Math.min(Math.max((xa+xb)/2,130),590);
o.textContent=String(k);
svg.innerHTML=`<text x="8" y="20" fill="var(--ink)" font-size="14" font-weight="700">Raw vectors</text>
<text x="104" y="20" fill="var(--mute)" font-size="14">User_A = ${vec(A)}, User_B = ${vec(B)}</text>${axis(70)}
<text x="${xa-8}" y="54" text-anchor="end" fill="var(--c1)" font-size="14">User_A</text><text x="${xb+8}" y="54" fill="var(--c2)" font-size="14">User_B</text>
<circle cx="${xa}" cy="70" r="6" fill="var(--c1)"/><circle cx="${xb}" cy="70" r="6" fill="var(--c2)"/>
<path d="M${xa} 82 V90 H${xb} V82" fill="none" stroke="var(--c3)" stroke-width="2"/>
<text x="${xm}" y="110" text-anchor="middle" fill="var(--c3)" font-size="14">L2 distance ${dist(A,B).toFixed(3)}</text>
<text x="8" y="140" fill="var(--ink)" font-size="14">L2 distance ${dist(A,B).toFixed(3)}</text><text x="220" y="140" fill="var(--ink)" font-size="14">cosine ${(dot(A,B)/(la*lb)).toFixed(3)}</text><text x="400" y="140" fill="var(--ink)" font-size="14">dot product ${dot(A,B).toFixed(3)}</text>
<line x1="0" y1="156" x2="700" y2="156" stroke="var(--line)"/>
<text x="8" y="180" fill="var(--ink)" font-size="14" font-weight="700">After L2 normalization: each vector divided by its own length</text>
<text x="${X(1)}" y="198" text-anchor="middle" fill="var(--ink)" font-size="14">User_A and User_B, both length 1</text>${axis(214)}
<circle cx="${X(1)}" cy="214" r="10" fill="none" stroke="var(--c2)" stroke-width="2.5"/><circle cx="${X(1)}" cy="214" r="5" fill="var(--c1)"/>
${L.map(l=>`<text x="${X(l)}" y="236" text-anchor="middle" fill="var(--mute)" font-size="13">${l.toFixed(1)}</text>`).join('')}
<text x="8" y="260" fill="var(--ink)" font-size="14">L2 distance ${dist(An,Bn).toFixed(3)}</text><text x="220" y="260" fill="var(--ink)" font-size="14">cosine ${(dot(An,Bn)/(len(An)*len(Bn))).toFixed(3)}</text><text x="400" y="260" fill="var(--ink)" font-size="14">dot product ${dot(An,Bn).toFixed(3)}, equal to the cosine</text>`};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

Move the slider from 2 to 5. The L2 distance grows from 0.374 to 1.50, and the cosine stays at 1.000 throughout. The dot product also grows, from 0.28 to 0.70, because it depends on length too.

**The trick: normalize once.** Cosine needs two lengths for every comparison, and retrieval makes billions of comparisons. So the system rescales every vector to length 1 once. This is L2 normalization: divide each number by the vector's length. User_A becomes [0.267, -0.535, 0.802], and User_B becomes exactly the same list. For two vectors of length 1, the dot product equals the cosine. So a plain dot product, the fastest of the three measures, now computes cosine.

The system runs this in five steps:

1. The trainer trains the two-tower model as usual. Its vectors come out with different lengths.
2. An offline batch job divides each of the 3 billion video vectors by its length. The job runs in parallel and takes about 1 hour.
3. The index build step builds the FAISS index on the normalized video vectors. FAISS is the vector search library this system uses.
4. At request time, the user tower computes the user vector from live features. The serving code normalizes it there. The user vector is computed per request, so it is not part of the offline job.
5. The index computes plain dot products, which now equal cosine similarity.

The cost moves out of the request path. The system pays about 1 hour once, offline, and saves the division on each of billions of lookups. Every rebuild of the index normalizes its new video vectors the same way (See A4.6.6).

**When L2 is the right choice.** L2 is wrong for retrieval, and right wherever the position in space has a meaning:

- **Clustering with k-means.** The distance to a centroid decides which cluster a point joins.
- **Anomaly detection.** The distance from the center is the anomaly score.
- **Physics and geometry.** The vectors are real coordinates, so the straight-line distance is the literal answer.

Recommendation ranks videos by how well the preferences align. So direction is the part to compare.

**What goes wrong.** Two things. First, an index built on L2 distance would treat users with the same taste as different. They would be 0.374 apart at 2x, and 1.50 apart at 5x. Second, the build step and the query step must apply the same normalization. The two sides of a mismatch do different damage.

- **Item side.** If the video vectors are indexed without the normalization used in training, every score is wrong. So the results of every query change, and nothing raises an error. Right after a retrain, this is the most likely cause of a sudden CTR drop, and the fastest one to verify.
- **Query side only.** This index scores by inner product over unit-length videos. A query scaled by c > 0 multiplies every score by c, so the top-K stays the same. Only the score values change. That matters only where a score is compared with a threshold or fused with another source's scores (See A4.7.3). With an L2 index the scan order is also unchanged, because each distance becomes c^2 - 2c x (q . v) + 1. Only the coarse step can open different cells, because the centroids of unit vectors are shorter than 1.

In the debugging case of A4.10.1, CTR drops 5% after a rebuild, and item-side normalization is the first check.

> FIXED: An earlier version said that any mismatch between build and query makes the index return wrong neighbors. Only the item side changes the results of this inner-product index. A query-only mismatch keeps the order and changes only the score values.

> KEY: Direction carries the preference, and length does not. So retrieval normalizes every vector to length 1: the videos offline, and the user per request. Then a plain dot product equals cosine similarity.

> FIXED: An older note gave the L2 distance between User_A and User_B as 0.535. The arithmetic gives 0.374: the squared differences add up to 0.14, and sqrt(0.14) = 0.374.

**Same pattern elsewhere.** Collaborative filtering in general compares users by taste. Two users with the same taste and different activity levels must match. L2 separates them, and cosine keeps them together. The rule holds wherever a vector's direction carries the meaning and its length does not: compare directions.

#### Check yourself

1. Use User_A = [0.1, -0.2, 0.3] and User_B = [0.2, -0.4, 0.6]. Walk through the L2 distance and the cosine. Then normalize both vectors. What lists do you get, and what is their dot product?
2. A job site compares the skill vectors of two candidates: Candidate X = [0.2, 0.1, 0.0] and Candidate Y = [0.6, 0.3, 0.0]. What does each measure report? Which one should the site use to find candidates with the same skills?
3. A teammate wants to skip the offline normalization and compute cosine inside every query instead. Are the results different? What does the change cost?

<details><summary>Answers</summary>

1. The differences are 0.1, -0.2 and 0.3, their squares add up to 0.14, and the L2 distance is sqrt(0.14) = 0.374. The dot product is 0.28, and the lengths multiply to 0.374 x 0.748 = 0.28, so the cosine is 1.000. After normalization both vectors become [0.267, -0.535, 0.802]. Their dot product is 1.000, which equals the cosine.
2. Candidate Y is exactly 3 x Candidate X. The L2 distance is sqrt(0.4x0.4 + 0.2x0.2) = sqrt(0.2) = 0.447, so L2 reports a difference. The cosine is 1.0, so cosine reports the same direction. The site should normalize the vectors and use the dot product, which is cosine. L2 would separate candidates with the same skills in the same proportions.
3. The results are the same, because the similarity is the same. But the division by two lengths would then run on every one of billions of comparisons, inside the request. Normalizing offline costs about 1 hour once and takes that work out of the request path. The user vector is still normalized once per request.

</details>

*Source: core A4.6 (Choosing a Similarity Metric; Why Direction, Not Magnitude; When L2 Distance IS the Right Choice; Troubleshooting); qa Q56, Q57, Q58, Q61.*

### A4.6.2 IVF: nlist and nprobe


**The question.** Exact search compares the user with every video. An IVF index compares the user with only a few groups of videos. How does it choose the groups, and which two settings control its recall and its latency?

> EXAMPLE: 12 videos. Offline, k-means splits them into 3 groups of 4 similar videos. k-means is a clustering method: it splits points into k groups of nearby points. Each group gets a centroid, the average vector of its videos.
>
> | Step at query time | Comparisons |
> |---|---|
> | Compare the user vector with the 3 centroids | 3 |
> | Search every video in the closest group | 4 |
> | Total, against 12 for exact search | 7 |

IVF stands for inverted file. The index keeps one list per group, holding the videos of that group. Two settings decide how the index works:

```
nlist    how many groups the catalog is cut into    fixed when the index is built
nprobe   how many groups one query opens            chosen for each query
```

At this system's scale the mechanism takes five steps:

1. Offline, the index build job runs k-means on the 3 billion normalized video vectors, with nlist = 1,000,000. Each group holds about 3,000 videos, because 3 billion / 1 million = 3,000. There is one level of groups, and no hierarchy.
2. The build job stores the 1 million centroids and, for each group, the list of its videos.
3. At request time, the index compares the user vector with the centroids. It picks the nprobe = 10 closest groups.
4. The index scans every video in those 10 groups: 10 x 3,000 = 30,000 videos. That is 1 video in every 100,000. It keeps the best 100 by dot product.
5. Retrieval passes those 100 videos to ranking.

Inside the opened groups the comparison is exact. So every video the index misses sits in a group it did not open. A compressed index adds a second loss (See A4.6.4).

The index's quality is measured as ANN recall: the share of the exact-search top 100 that the index returns for the same user vector. It measures only what the index loses against exact search. The figure applies the same steps to 48 videos in 6 groups, with the top 5 in place of the top 100. Each dot is a video, and dots close together stand for similar videos. The diamond is the user. The 5 ringed dots are the true top 5: the result of exact search over all 48 videos.

<figure class="viz" id="viz-A4-6-2-ivf">
<div class="ctl"><label for="s452">nprobe</label><input type="range" id="s452" min="1" max="6" step="1" value="1"><output id="o452"></output></div>
<svg viewBox="0 0 720 402" role="img" aria-label="48 videos in 6 k-means groups around their centroids, the user between three groups, the groups opened at the chosen nprobe, the videos scanned and the true top 5 found"></svg>
<figcaption>The 48 points are a toy example, grouped by k-means in the script. Shaded groups are the ones the index opens, closest centroid first. Move nprobe up and compare the two columns of the table: the scan grows by about 8 videos per group, and the true neighbors found grow by 2, then 1, then 0.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-6-2-ivf'),svg=f.querySelector('svg'),r=f.querySelector('#s452'),o=f.querySelector('#o452');
const P=[[81,115],[82,91],[58,94],[128,113],[125,107],[103,106],[33,126],[107,115],[172,45],[200,66],[240,79],[248,61],[240,92],[208,132],[249,116],[209,58],[358,107],[391,117],[355,81],[352,147],[343,117],[385,65],[372,149],[302,100],[106,235],[127,258],[60,285],[133,288],[159,271],[114,221],[131,242],[95,222],[217,234],[294,189],[200,257],[299,267],[185,174],[262,228],[212,279],[287,255],[388,293],[425,299],[398,296],[327,318],[412,296],[313,261],[409,226],[374,311]];
const S=[[90,100],[230,80],[370,110],[110,260],[250,250],[380,280]],Q=[288,172],K=5,n=P.length,g=S.length;
const d2=(a,b)=>(a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1]);
const near=p=>{let b=0;for(let j=1;j<g;j++)if(d2(p,C[j])<d2(p,C[b]))b=j;return b};
let C=S.map(s=>s.slice()),as=[];
for(let it=0;it<50;it++){as=P.map(near);const nc=C.map((c,j)=>{const m=P.filter((p,i)=>as[i]===j);return [m.reduce((s,p)=>s+p[0],0)/m.length,m.reduce((s,p)=>s+p[1],0)/m.length]});
const same=nc.every((c,j)=>c[0]===C[j][0]&&c[1]===C[j][1]);C=nc;if(same)break}
as=P.map(near);
const clip=(poly,a,b,c)=>{const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],fp=a*p[0]+b*p[1]-c,fq=a*q[0]+b*q[1]-c;
if(fp<=0)out.push(p);if((fp<0&&fq>0)||(fp>0&&fq<0)){const t=fp/(fp-fq);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}}return out};
const cells=C.map((cj,j)=>{let poly=[[10,30],[440,30],[440,352],[10,352]];C.forEach((ck,k)=>{if(k!==j)poly=clip(poly,ck[0]-cj[0],ck[1]-cj[1],(ck[0]*ck[0]+ck[1]*ck[1]-cj[0]*cj[0]-cj[1]*cj[1])/2)});return poly});
const order=C.map((c,j)=>j).sort((a,b)=>d2(Q,C[a])-d2(Q,C[b]));
const byQ=ids=>ids.slice().sort((a,b)=>d2(Q,P[a])-d2(Q,P[b]));
const exact=byQ(P.map((p,i)=>i)).slice(0,K);
const rows=[1,2,3,4,5,6].map(m=>{const open=order.slice(0,m),sc=P.map((p,i)=>i).filter(i=>open.includes(as[i])),found=byQ(sc).slice(0,K);return {open,sc,hit:found.filter(i=>exact.includes(i)).length}});
const draw=()=>{const m=+r.value,R=rows[m-1];o.textContent=String(m);
let h=cells.map((poly,j)=>`<polygon points="${poly.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" fill="${R.open.includes(j)?'var(--c1)':'none'}" fill-opacity="0.13" stroke="var(--mute)" stroke-opacity="0.6" stroke-width="1.2"/>`).join('');
h+=C.map((c,j)=>`<line x1="${Q[0]}" y1="${Q[1]}" x2="${c[0].toFixed(1)}" y2="${c[1].toFixed(1)}" stroke="${R.open.includes(j)?'var(--c1)':'var(--mute)'}" stroke-opacity="${R.open.includes(j)?0.9:0.35}" stroke-dasharray="4 4"/>`).join('');
h+=P.map((p,i)=>{const s=R.sc.includes(i),t=exact.includes(i);return (t?`<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="none" stroke="var(--c2)" stroke-width="2"/>`:'')+`<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${s?(t?'var(--c2)':'var(--c1)'):'var(--mute)'}" fill-opacity="${s?0.95:0.4}"/>`}).join('');
h+=C.map(c=>`<path d="M${(c[0]-7).toFixed(1)} ${c[1].toFixed(1)} h14 M${c[0].toFixed(1)} ${(c[1]-7).toFixed(1)} v14" stroke="var(--ink)" stroke-width="2.2"/>`).join('');
h+=`<path d="M${Q[0]} ${Q[1]-9} L${Q[0]+9} ${Q[1]} L${Q[0]} ${Q[1]+9} L${Q[0]-9} ${Q[1]} Z" fill="var(--ink)" stroke="var(--panel)" stroke-width="1.5"/>`;
const T=(y,s,c,b)=>`<text x="470" y="${y}" fill="${c||'var(--ink)'}" font-size="14"${b?' font-weight="700"':''}>${s}</text>`;
h+=T(36,'nprobe = '+m,0,1)+T(60,'Groups opened: '+m+' of '+g)+T(82,'Centroids compared: '+g)+T(104,'Videos scanned: '+R.sc.length+' of '+n)+T(126,'Total comparisons: '+(g+R.sc.length))+T(148,'Exact search: '+n,'var(--mute)')+T(170,'True top-5 found: '+R.hit+' of '+K)+T(194,'ANN recall: '+Math.round(100*R.hit/K)+'%','var(--c2)',1);
h+=`<line x1="466" y1="216" x2="716" y2="216" stroke="var(--line)"/><g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="500" y="232">nprobe</text><text x="580" y="232">scanned</text><text x="668" y="232">top-5 found</text></g>`;
rows.forEach((w,i)=>{const y=254+i*20;if(i===m-1)h+=`<rect x="466" y="${y-15}" width="250" height="20" fill="var(--hi)" fill-opacity="0.8"/>`;
h+=`<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="500" y="${y}">${i+1}</text><text x="580" y="${y}">${w.sc.length}</text><text x="668" y="${y}">${w.hit}</text></g>`});
h+=`<g font-size="13" fill="var(--ink)"><path d="M20 378 L27 385 L20 392 L13 385 Z" fill="var(--ink)"/><text x="34" y="390">user</text>
<circle cx="88" cy="385" r="8" fill="none" stroke="var(--c2)" stroke-width="2"/><text x="102" y="390">true top 5 (exact search)</text>
<circle cx="292" cy="385" r="4.5" fill="var(--c1)"/><text x="302" y="390">scanned</text>
<circle cx="380" cy="385" r="4.5" fill="var(--mute)" fill-opacity="0.4"/><text x="390" y="390">not scanned</text>
<path d="M486 385 h14 M493 378 v14" stroke="var(--ink)" stroke-width="2.2"/><text x="508" y="390">centroid</text></g>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

The user sits between three groups. The closest group holds only 2 of the 5 true neighbors. The second-closest holds 2 more, and the third holds the last one. Move the slider and follow the numbers:

- **nprobe = 1.** The index opens 1 group, scans 9 videos and finds 2 of the 5. ANN recall is 40%.
- **nprobe = 2.** It scans 17 videos and finds 4 of the 5 (80%).
- **nprobe = 3.** It scans 25 videos and finds all 5 (100%).
- **nprobe = 4 to 6.** The scan grows to 32, 40 and 48 videos, and recall stays at 100%.

The centroid step costs 6 comparisons at every setting. At nprobe = 6 the index opens every group. It then does more work than exact search, 54 comparisons against 48, because it also compared the 6 centroids.

**The rule.** Each extra group is one more list to scan, so the index compute grows in proportion to nprobe. Latency follows only as far as that compute is a share of the whole vector-search call (See A4.1.2). The nearest groups hold most of the true neighbors, so each extra group adds less recall than the one before. Changing nprobe needs no rebuild. So nprobe is the runtime dial between recall and cost. It also sets the CPU each query uses, so it is the load-shedding knob: at peak load, lowering nprobe cuts CPU per query at a cost in recall.

Raising nlist does the opposite trade. Each group gets smaller, so each opened group costs less to scan. But the true neighbors are then spread over more groups, so the same recall needs a higher nprobe. And nlist decides how the videos were grouped, so changing it means rebuilding the whole index.

FAISS has no default for nlist; it is a required argument. Its default nprobe is 1, which favours speed. At scale the settings give these results:

| Setting | ANN recall | Index compute per query | Latency |
|---|---|---|---|
| nlist = 54k, nprobe = 1 (the default nprobe) | about 30-50% | about 4.3M operations, about 4ms | about 10ms as a rule of thumb, never measured here |
| nlist = 1M, nprobe = 10 (production) | 50-70% | about 0.73M operations, under 1ms | a vector-search call budgeted at about 40ms |

So by compute the rule-of-thumb setting costs more than production, not less. It searches 54k centroids with a flat list, while production uses a second index over its centroids (See A4.6.3). The latency column holds call budgets, not index compute.

At nprobe = 1 the recall is far from 0, because the nearest group does hold many true neighbors. But it is well below target, for the reason the figure shows. A user vector rarely sits in the middle of its group. Near a boundary, many of its true neighbors are in the next group, and nprobe = 1 never opens it.

nlist and nprobe decide which videos the index looks at. Compression, if the index uses it, decides how precisely it compares them. Each loses recall separately:

```
nlist and nprobe   decide WHICH videos are compared     -> recall lost by not looking
PQ compression     decides HOW PRECISELY they compare   -> recall lost by approximating
```

**How to set them.** Measure offline first. On a sample of queries, the team measures ANN recall against exact search, and latency on the serving hardware. Then an A/B test confirms the chosen setting end to end. The number of results, 100, barely changes the search time: nprobe and nlist set how many vectors are scanned (See A8.2.2).

> FIXED: An earlier version said that latency and recall both grow roughly in a straight line with nprobe. It also said that the setting is tuned by A/B test. The index compute grows in proportion, and latency follows only as far as that compute is a share of the call. Recall grows more slowly with each step, because the nearest groups hold most of the true neighbors. And the setting is measured offline first; the A/B test only confirms it.

> FIXED: An earlier version showed the rule-of-thumb setting as faster than production, about 10ms against 40ms. By compute it is about 4.3M operations against 0.73M, so it costs more. The 40ms is the budget for the whole call to the index.

> PITFALL: Quoting 50-70% as the recall of retrieval. It is ANN recall, which compares the index with exact search for the same user vector. Retrieval Recall@100 is a different quantity: the share of the videos a user engaged with that reach the candidate list. It includes the model's errors. The two-tower model alone reaches about 50% on average and 70% for warm users (See A7.3.2). The ranges look alike, and one cannot stand in for the other.

**What goes wrong.** Suppose a deploy silently resets nprobe to the default of 1. The index then opens one group per query and misses true neighbors, so recall drops with no error (See A4.10.1). Reading the deployed nprobe and nlist against the tuned values tests this one cause (See A4.10.1). A higher nprobe cannot test the other index faults, because it searches the same stored vectors. And any healthy index gains recall at a higher nprobe, so a jump alone proves nothing. The full test compares exact search with the index, against the same gap at the last good model (See A4.10.2).

> KEY: IVF cuts the catalog into nlist groups when the index is built, and each query opens nprobe of them. Here 1 million groups of about 3,000 videos, and 10 opened groups: 30,000 videos scanned, 1 in every 100,000.

**Same pattern elsewhere.** A RAG system searches passage vectors with the same kind of index. The same two settings apply, and so does the same test: compare exact search with ANN search on a sample of questions (See A4.10.2). Every ANN index trades the share of the catalog it looks at against the share of true neighbors it finds.

#### Check yourself

1. Walk through one query at nlist = 1M and nprobe = 10. How many videos are in each group, how many does the query scan, and what share of the catalog is that? Then say what happens to latency and to ANN recall when nprobe goes to 20.
2. A document search system indexes 50 million passage vectors with nlist = 10,000 and nprobe = 4. How many passages does one query scan? ANN recall is too low, and latency has room. Which setting do you change first, and why that one?
3. The closest group is, by definition, the closest. Why does nprobe = 1 still lose so much recall?

<details><summary>Answers</summary>

1. Each group holds 3 billion / 1 million = 3,000 videos. The query scans 10 x 3,000 = 30,000 videos, which is 1 in every 100,000. At nprobe = 20 it scans 60,000 videos, so the scan's compute roughly doubles. The call's latency grows only as far as that compute is a share of the call. ANN recall rises. But the second 10 groups add less than the first 10, because the nearest groups hold most of the true neighbors. No rebuild is needed.
2. Each group holds 50 million / 10,000 = 5,000 passages, so one query scans 4 x 5,000 = 20,000. Change nprobe first. It needs no rebuild, and it buys recall at a compute cost that grows in proportion: nprobe = 8 scans 40,000 passages. Changing nlist would mean rebuilding the whole index. Measure ANN recall against exact search on a sample of questions, then confirm the choice with an A/B test.
3. A user vector rarely sits in the middle of its group. Near a boundary, many of its true neighbors are in the next group, and nprobe = 1 never opens it. In the figure, the closest group holds only 2 of the 5 true neighbors.

</details>

*Source: core A4.6 (How It Works; IVF_FLAT; What "recall" means in this part; Index Sizing and Parameter Tuning); core A4.1 (Note on the budget); core A4.10 (Diagnosing Low Recall Before Fixing It); core A8.2 (Reduce candidates returned); qa Q59, Q87; review R02 #11, R01 #7.*

### A4.6.3 nlist above the sqrt(N) guidance


**The question.** Does this system's nlist = 1M fit the usual rule for sizing nlist? And what does it cost?

It does not fit. FAISS guidance puts nlist between about 220k and 880k for 3 billion videos, and 1M is above that range. With a flat list of centroids, the centroid step then costs about 33x the scan it exists to avoid. So an index with nlist this large needs a second index over its centroids.

Each query does two steps, and both are counted in multiply-adds:

1. **The centroid step.** The index compares the user vector with every centroid: nlist x 64 operations.
2. **The scan.** The index compares the user vector with every video in the opened groups: nprobe x (N / nlist) x 64 operations. N is the catalog size, 3 billion.

> EXAMPLE: The two steps at two settings of nlist, for N = 3 billion.
>
> | nlist | Videos per group | Centroid step | Scan |
> |---|---|---|---|
> | 54,772, which is sqrt(3 billion) | 54,772 | 3.5 million | 3.5 million at nprobe = 1 |
> | 1,000,000, the production setting | 3,000 | 64 million | 1.92 million at nprobe = 10 |

The rule of thumb comes from the balance of the two steps:

1. Raising nlist adds centroids, so the centroid step grows.
2. Raising nlist also makes each group smaller, so the scan shrinks.
3. For a query that opens one group, the two steps cost the same at nlist = sqrt(N). For 3 billion videos, sqrt(N) = 54,772, and each step costs about 3.5 million operations.
4. FAISS guidance suggests 4 to 16 times sqrt(N). For 3 billion videos that is roughly 220k to 880k.

Production uses nlist = 1M with nprobe = 10. With a flat list of centroids, every query compares the user with all of them:

```
centroid step   1,000,000 centroids x 64 numbers = 64,000,000 operations
the scan           30,000 videos    x 64 numbers =  1,920,000 operations
```

The centroid step costs about 33x the scan. The scan is counted here at all 64 numbers per video. With compressed PQ codes the scan is cheaper still, so the real gap is larger (See A4.6.4).

<figure class="viz" id="viz-A4-6-3-cost">
<div class="ctl"><label for="s453">nlist</label><input type="range" id="s453" min="0" max="10" step="1" value="7"><output id="o453"></output></div>
<svg viewBox="0 0 720 326" role="img" aria-label="Operations per query against nlist on log scales: the centroid step with a flat list rises, the scan at nprobe 1 and at nprobe 10 falls, with the sqrt(N) point and the FAISS guidance band marked"></svg>
<figcaption>Both axes are log scales: each grid step is ten times the one before. The blue line is the centroid step with a flat list of centroids, and the orange lines are the scan. The readouts on the right name each line. Move nlist to 54,772 to see the balance at nprobe 1, and to 1,000,000 for the production setting.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-6-3-cost'),svg=f.querySelector('svg'),r=f.querySelector('#s453'),o=f.querySelector('#o453');
const N=3e9,D=64,V=[1e4,25e3,Math.sqrt(N),1e5,4*Math.sqrt(N),5e5,16*Math.sqrt(N),1e6,2e6,4e6,1e7];
const X=v=>70+(Math.log10(v)-4)*133.33,Y=v=>260-(Math.log10(v)-4)*46;
const cen=v=>v*D,scan=(v,p)=>p*N/v*D,int=v=>Math.round(v).toLocaleString('en-US');
const big=v=>v>=1e6?(v/1e6).toPrecision(3)+' million':int(v);
const path=fn=>{let d='';for(let e=4;e<=7.0001;e+=0.05){const v=Math.pow(10,e);d+=(d?' L':'M')+X(v).toFixed(1)+' '+Y(fn(v)).toFixed(1)}return d};
const lo=X(4*Math.sqrt(N)),hi=X(16*Math.sqrt(N)),xs=X(Math.sqrt(N));
let base=`<rect x="${lo.toFixed(1)}" y="30" width="${(hi-lo).toFixed(1)}" height="230" fill="var(--hi)" fill-opacity="0.6"/>
<text x="${lo.toFixed(1)}" y="20" fill="var(--ink)" font-size="13">FAISS guidance: 4 to 16 x sqrt(N)</text>
<line x1="${xs.toFixed(1)}" y1="30" x2="${xs.toFixed(1)}" y2="260" stroke="var(--mute)" stroke-dasharray="5 4"/>
<text x="${(xs-5).toFixed(1)}" y="20" text-anchor="end" fill="var(--mute)" font-size="13">sqrt(N) = 54,772</text>`;
[4,5,6,7,8,9].forEach(e=>{base+=`<line x1="70" y1="${Y(Math.pow(10,e))}" x2="470" y2="${Y(Math.pow(10,e))}" stroke="var(--line)"/><text x="62" y="${Y(Math.pow(10,e))+5}" text-anchor="end" fill="var(--mute)" font-size="13">${['10k','100k','1M','10M','100M','1B'][e-4]}</text>`});
[4,5,6,7].forEach(e=>{base+=`<line x1="${X(Math.pow(10,e)).toFixed(1)}" y1="260" x2="${X(Math.pow(10,e)).toFixed(1)}" y2="266" stroke="var(--mute)"/><text x="${X(Math.pow(10,e)).toFixed(1)}" y="282" text-anchor="middle" fill="var(--mute)" font-size="13">${['10k','100k','1M','10M'][e-4]}</text>`});
base+=`<line x1="70" y1="260" x2="470" y2="260" stroke="var(--mute)"/><line x1="70" y1="30" x2="70" y2="260" stroke="var(--mute)"/>
<text x="270" y="304" text-anchor="middle" fill="var(--mute)" font-size="13">nlist, the number of groups</text>
<text x="18" y="145" text-anchor="middle" fill="var(--mute)" font-size="13" transform="rotate(-90 18 145)">operations per query</text>
<path d="${path(cen)}" fill="none" stroke="var(--c1)" stroke-width="2.5"/>
<path d="${path(v=>scan(v,10))}" fill="none" stroke="var(--c3)" stroke-width="2.5"/>
<path d="${path(v=>scan(v,1))}" fill="none" stroke="var(--c3)" stroke-width="2" stroke-dasharray="6 4"/>`;
const draw=()=>{const v=V[+r.value],x=X(v),c=cen(v),s10=scan(v,10),s1=scan(v,1),ra=c/s10;
o.textContent=int(v);
const where=Math.abs(v-1e6)<1?'the production setting, above the guidance':Math.abs(v-Math.sqrt(N))<1?'the sqrt(N) rule of thumb':v<4*Math.sqrt(N)-1?'below the guidance range':v>16*Math.sqrt(N)+1?'above the guidance range':'inside the guidance range';
const rt=ra>=1?'centroid step = '+(ra>=10?Math.round(ra):ra.toFixed(1))+'x the scan':'scan = '+(1/ra>=10?Math.round(1/ra):(1/ra).toFixed(1))+'x the centroid step';
svg.innerHTML=base+`<line x1="${x.toFixed(1)}" y1="30" x2="${x.toFixed(1)}" y2="260" stroke="var(--c2)" stroke-width="2"/>
<circle cx="${x.toFixed(1)}" cy="${Y(c).toFixed(1)}" r="5" fill="var(--c1)"/><circle cx="${x.toFixed(1)}" cy="${Y(s10).toFixed(1)}" r="5" fill="var(--c3)"/><circle cx="${x.toFixed(1)}" cy="${Y(s1).toFixed(1)}" r="4" fill="var(--panel)" stroke="var(--c3)" stroke-width="2"/>
<g font-size="14" fill="var(--ink)"><text x="492" y="44" font-weight="700">nlist = ${int(v)}</text><text x="492" y="66">${where.length>26?where.split(', ')[0]+',':where}</text><text x="492" y="86">${where.length>26?where.split(', ')[1]:''}</text>
<text x="492" y="112">${int(N/v)} videos per group</text>
<line x1="492" y1="135" x2="512" y2="135" stroke="var(--c1)" stroke-width="2.5"/><text x="518" y="140" fill="var(--c1)">Centroid step: ${big(c)}</text>
<text x="518" y="158" fill="var(--mute)" font-size="12">(a flat list of centroids)</text>
<line x1="492" y1="179" x2="512" y2="179" stroke="var(--c3)" stroke-width="2.5"/><text x="518" y="184" fill="var(--c3)">Scan, nprobe 10: ${big(s10)}</text>
<line x1="492" y1="201" x2="512" y2="201" stroke="var(--c3)" stroke-width="2" stroke-dasharray="6 4"/><text x="518" y="206" fill="var(--c3)">Scan, nprobe 1: ${big(s1)}</text>
<text x="492" y="236" font-weight="700">At nprobe 10:</text><text x="492" y="258">${rt}</text></g>`};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The fix.** Indexes with a large nlist put a second index over the centroids, typically HNSW. HNSW is a graph index: each point links to about 16 near neighbors, and a search follows the links toward the query (See A4.6.4). Over the 1 million centroids it finds the 10 nearest in sub-linear time. Sub-linear means the work grows more slowly than the number of centroids. So the search does not compare the user with all 1 million.

This system uses an HNSW graph over its 1M centroids. One query at nprobe = 10, with 8-byte PQ codes (See A4.6.4), then costs four steps:

```
step                          flat list of centroids    HNSW over the centroids (this system)
1 find the 10 nearest groups  1M x 64 = 64,000,000      ~2,000 visited x 64 = ~128,000 (illustrative)
2 PQ distance tables          10 groups x 8 chunks x 256 centers x 8 numbers = 163,840 (both)
3 scan 30,000 PQ codes        30,000 x 8 table lookups = 240,000 (both)
4 keep the best 100           30,000 x log2(100) = 199,316 (both)
total                         ~64.6M                    ~0.73M
```

- **With a flat list,** step 1 is 99% of the work. So raising nprobe from 1 to 10 changes the total by under 1%.
- **With HNSW,** steps 2 to 4 are most of the work, so nprobe sets the cost. nprobe = 1 gives about 0.19M operations, and nprobe = 10 about 0.73M.
- **At an illustrative 1 billion simple operations per second** on one CPU, 0.73M operations take under 1ms. So the about 40ms of the production setting is the budget for the whole vector-search call (See A4.1.2).

**What goes wrong.** Without the second index, the step that chooses where to look costs 64 million operations. The scan of the 30,000 chosen videos costs 1.92 million. So nearly all of the work goes to the step that exists to save work. Raising nlist further makes this worse, because the centroid step grows in proportion to nlist.

> FIXED: An older note called sqrt(N) the FAISS default for nlist. It also gave nlist = 1M with nprobe = 10 as a tuned setting, with no cost attached. FAISS has no default nlist; it is a required argument. And 1M is above the guidance range of about 220k to 880k. With a flat list of centroids, the centroid step then costs about 33x the scan. So the production setting needs a second index over the centroids.

#### Check yourself

1. Walk through both steps at nlist = 1M and nprobe = 10 with a flat list of centroids. Compute each one and their ratio. What is the usual fix?
2. A store indexes 100 million product vectors of 64 numbers each. What nlist does the sqrt(N) rule give, and what range does the FAISS guidance give? At the rule's nlist, with one group opened, compare the two steps.
3. A teammate raises nlist from 1M to 4M to make each group smaller. With a flat list of centroids and nprobe = 10, what happens to each step? What else changes?

<details><summary>Answers</summary>

1. The centroid step compares the user with 1,000,000 centroids of 64 numbers: 64,000,000 operations. The scan covers 10 groups of 3,000 videos, 30,000 videos of 64 numbers: 1,920,000 operations. The centroid step costs about 33x the scan. The usual fix is a second index over the centroids, typically HNSW, which finds the 10 nearest centroids in sub-linear time.
2. sqrt(100 million) = 10,000, so the rule gives nlist = 10,000. The guidance gives 4 x 10,000 to 16 x 10,000, which is 40,000 to 160,000. At nlist = 10,000 the centroid step is 10,000 x 64 = 640,000 operations. Each group holds 100 million / 10,000 = 10,000 products, so the scan of one group is also 10,000 x 64 = 640,000. The two steps are equal.
3. The centroid step grows to 4,000,000 x 64 = 256 million operations. Each group shrinks to 750 videos, so the scan falls to 10 x 750 x 64 = 480,000. The centroid step is now about 533x the scan. The true neighbors also spread over more groups, so the same ANN recall needs a higher nprobe. And changing nlist means rebuilding the whole index.

</details>

*Source: core A4.6 (Index Sizing and Parameter Tuning); qa Q59, Q87; review R02 #11.*

### A4.6.4 Choosing the index type


**The question.** Three ANN index types are standard: IVF_FLAT, IVF_PQ and HNSW. Which one fits 3 billion videos inside a 50ms budget and a memory ceiling of about 40 GB?

IVF_PQ is the only one of the three that fits the memory. It needs about 36 GB, answers in about 40ms, and keeps up to ~70% ANN recall.

> EXAMPLE: The three candidates for 3 billion videos. ANN recall is measured against exact search for the same user vector (See A4.6.2).
>
> | Index | Memory | Latency | ANN recall | Used here |
> |---|---|---|---|---|
> | IVF_FLAT | 768 GB | 50ms | ~90% (exact within the opened groups) | no, too big |
> | IVF_PQ | ~36 GB (24 GB codes + 12 GB ID lists) | 40ms | up to ~70% (50-70% at nlist = 1M, nprobe = 10) | yes |
> | HNSW | ~1.15 TB | 20ms | 90-95% | only if the budget allows |

The latency column holds illustrative budgets for the whole vector-search call, not measured index compute. IVF_PQ's index compute at the production setting is under 1ms (See A4.6.3).

**IVF_FLAT** is the IVF index of A4.6.2, with every video's 64 numbers stored uncompressed. Each number takes 4 bytes, so a video takes 64 x 4 = 256 bytes, and 3 billion videos take 768 GB. Inside the opened groups the comparisons are exact. So the only loss comes from the groups it does not open, and ANN recall is about 90%.

**IVF_PQ** uses the same groups, and it compresses every vector with product quantization (PQ). PQ takes four steps:

1. PQ splits the 64 numbers into 8 chunks of 8 numbers.
2. For each chunk position, PQ has 256 learned centers: 256 typical patterns of 8 numbers.
3. PQ replaces each chunk with the number of its closest center, a number from 0 to 255. One byte holds 256 different values, so each chunk takes 1 byte.
4. The index stores 8 bytes per video instead of 256, which is 32x smaller. For 3 billion videos that is 24 GB of codes instead of 768 GB.

<figure class="viz" id="viz-A4-6-4-pq">
<svg viewBox="0 0 720 242" role="img" aria-label="Product quantization of one vector: 64 numbers in 8 chunks of 8, each chunk replaced by the number of its closest learned center, so 256 bytes become 8 bytes"></svg>
<figcaption>Product quantization of one video vector. The eight code values are made-up examples. Each one is the number of the closest of 256 learned centers for its chunk.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-6-4-pq'),svg=f.querySelector('svg');
const codes=[41,7,199,88,3,250,16,120];
let h=`<defs><marker id="arr-4-5-4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="360" y="18" text-anchor="middle" fill="var(--ink)" font-size="14">One video vector: 64 numbers of 4 bytes each = 256 bytes</text>
<rect x="16" y="98" width="689" height="42" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<text x="360" y="115" text-anchor="middle" fill="var(--ink)" font-size="14">Each chunk is replaced by the number of its closest center,</text>
<text x="360" y="133" text-anchor="middle" fill="var(--ink)" font-size="14">one of 256 centers learned for that chunk position: a number from 0 to 255.</text>`;
codes.forEach((c,k)=>{const x0=16+k*87,cx=x0+40;
for(let i=0;i<8;i++)h+=`<rect x="${x0+i*10}" y="30" width="9" height="22" rx="1.5" fill="var(--c1)" fill-opacity="0.4"/>`;
h+=`<text x="${cx}" y="70" text-anchor="middle" fill="var(--mute)" font-size="13">chunk ${k+1}</text>
<path d="M${cx} 75 V94" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-4-5-4)"/><path d="M${cx} 142 V159" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-4-5-4)"/>
<rect x="${x0}" y="162" width="80" height="30" rx="5" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/><text x="${cx}" y="182" text-anchor="middle" fill="var(--ink)" font-size="14">${c}</text>`});
h+=`<text x="360" y="214" text-anchor="middle" fill="var(--ink)" font-size="14">8 codes of 1 byte = 8 bytes per video instead of 256, so 32x smaller</text>
<text x="360" y="234" text-anchor="middle" fill="var(--c2)" font-size="14">For 3 billion videos: 24 GB of codes instead of 768 GB</text>`;
svg.innerHTML=h})();
</script>
</figure>

The cost of PQ is precision. The stored code stands for a center, and the video's exact numbers are gone. So every dot product in the scan is approximate. This compression noise costs about 20 points of ANN recall: from about 90% with IVF_FLAT to about 70%.

The system accepts that cost because ranking re-scores the candidates with its own, much richer model (See A5.1.1). A video that the noise lets in by mistake gets a low ranking score and is dropped. The true neighbors that the noise pushes out do not come back. No later stage can add a video that retrieval missed (See A1.2.2). Those are the ~20 points of ANN recall that the system gives up.

**HNSW** is a graph index, a hierarchical small-world graph. It works in two steps:

1. Offline, the build job makes a graph with several levels. Each video is a node, linked to about 16 near neighbors.
2. At query time, the search starts at the top level. At each step it moves to the linked node closest to the query, and it works down the levels to the bottom one.

HNSW is very fast (~20ms) with high recall (90-95%), and it does not compress anything. But the links are stored on top of the uncompressed vectors. FAISS gives each node 2 x 16 = 32 links at the bottom level, at 4 bytes each. So the links take about 384 GB. With the 768 GB of vectors, the total is about 1.15 TB.

<figure class="viz" id="viz-A4-6-4-types">
<svg viewBox="0 0 720 212" role="img" aria-label="Memory of IVF_FLAT, IVF_PQ and HNSW for 3 billion videos on a log scale, against a 40 GB ceiling, with latency and ANN recall for each"></svg>
<figcaption>Memory for 3 billion videos on a log scale, where each axis step is ten times the one before. Only IVF_PQ is left of the ~40 GB ceiling. Latency and ANN recall are on the right.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-6-4-types'),svg=f.querySelector('svg');
const X=g=>110+(Math.log10(g)-1)*178.2,ceil=40;
const R=[['IVF_FLAT',768,'768 GB','50 ms, ~90%','var(--c3)'],['IVF_PQ',36.256,'~36 GB','40 ms, up to ~70%','var(--c4)'],['HNSW',1152,'~1.15 TB','20 ms, 90-95%','var(--c3)']];
let h=`<text x="8" y="16" fill="var(--ink)" font-size="14" font-weight="700">Memory for 3 billion videos</text><text x="560" y="34" fill="var(--mute)" font-size="13">latency, ANN recall</text>`;
[10,100,1000].forEach((g,i)=>{h+=`<line x1="${X(g).toFixed(1)}" y1="182" x2="${X(g).toFixed(1)}" y2="189" stroke="var(--mute)"/><text x="${X(g).toFixed(1)}" y="204" text-anchor="middle" fill="var(--mute)" font-size="13">${['10 GB','100 GB','1 TB'][i]}</text>`});
R.forEach((w,i)=>{const y=46+i*46,pq=w[0]==='IVF_PQ',lx=pq?X(ceil)+8:X(w[1])+8;
h+=`<text x="8" y="${y+18}" fill="var(--ink)" font-size="14"${pq?' font-weight="700"':''}>${w[0]}</text>
<rect x="110" y="${y}" width="${(X(w[1])-110).toFixed(1)}" height="26" rx="3" fill="${w[4]}" fill-opacity="0.45" stroke="${w[4]}"/>
<text x="${lx.toFixed(1)}" y="${y+18}" fill="var(--ink)" font-size="13">${w[2]}</text><text x="560" y="${y+18}" fill="var(--ink)" font-size="13">${w[3]}</text>`});
h+=`<line x1="110" y1="182" x2="530" y2="182" stroke="var(--mute)"/>
<line x1="${X(ceil).toFixed(1)}" y1="38" x2="${X(ceil).toFixed(1)}" y2="182" stroke="var(--c2)" stroke-width="2" stroke-dasharray="5 4"/>
<text x="${(X(ceil)+6).toFixed(1)}" y="34" fill="var(--c2)" font-size="13">~40 GB ceiling</text>`;
svg.innerHTML=h})();
</script>
</figure>

**The selection order.** Ask four questions, in this order:

1. **Data size.** About 100M videos: IVF_FLAT is viable. 1B or more: IVF_PQ.
2. **Memory budget.** Tight: IVF_PQ. Generous: IVF_FLAT or HNSW.
3. **Latency target.** Under 20ms: HNSW. About 50ms: IVF_PQ or IVF_FLAT.
4. **ANN recall needed.** About 90%: IVF_FLAT. Up to 70%: IVF_PQ. 90-95%: HNSW.

None of the three is exact. Only a brute-force IndexFlat, which compares the user with every vector, is truly exact. Every IVF or graph index is approximate.

Applied here: 3 billion videos, a 50ms budget, and a memory ceiling of about 40 GB. Question 1 already points to IVF_PQ. Question 2 rules out the other two, because IVF_FLAT needs 768 GB and HNSW about 1.15 TB.

**What goes wrong.** Choosing by recall alone picks HNSW, which needs about 1.15 TB here. Choosing IVF_FLAT for its exact scan needs 768 GB. Both are far above the ceiling of about 40 GB. The order of the questions prevents this: size and memory come before recall.

#### Check yourself

1. Walk through PQ for one video. How many bytes does the vector take before and after, and why do 256 centers per chunk fit in 1 byte? How much memory do the codes take for 3 billion videos?
2. A store has 100 million product vectors of 64 numbers each, a 50ms budget, and plenty of memory. Walk through the four questions. Which index do you choose, and how much memory do the uncompressed vectors need?
3. The product team wants the search to take under 20ms. Which index meets that, and what does it cost in this system?

<details><summary>Answers</summary>

1. Before: 64 numbers of 4 bytes, 256 bytes. PQ splits them into 8 chunks of 8 numbers and replaces each chunk with the number of its closest center. There are 256 centers per chunk, and one byte holds 256 different values, so each chunk takes 1 byte. After: 8 bytes, which is 32x smaller. For 3 billion videos the codes take 3 billion x 8 bytes = 24 GB.
2. Data size is about 100M, so IVF_FLAT is viable. The uncompressed vectors take 100 million x 256 bytes = 25.6 GB. Memory is generous, so IVF_FLAT or HNSW both pass question 2. At about 50ms, IVF_FLAT passes question 3, and it gives about 90% ANN recall. So IVF_FLAT fits this store.
3. HNSW, at about 20ms with 90-95% ANN recall. Here it needs about 1.15 TB: 768 GB of vectors plus about 384 GB of links. That is far above the ceiling of about 40 GB, so it is an option only if the budget allows.

</details>

*Source: core A4.6 (Algorithm Selection; How Each Algorithm Works; Selection Framework; What "recall" means in this part); qa Q60; review R02 #11.*

### A4.6.5 Index sizing and memory


**The question.** How much memory does the chosen IVF_PQ index need for 3 billion videos, and which part of it is large?

The index needs about 36 GB, and the PQ codes are two thirds of it.

> EXAMPLE: The parts of the IVF_PQ index at nlist = 1M.
>
> | Part | What it stores | Arithmetic | Size |
> |---|---|---|---|
> | Centroids | 64 numbers per group, 4 bytes each | 1M x 64 x 4 bytes | 256 MB |
> | Video ID lists | the ID of every video, in its group's list | 3B x 4 bytes | 12 GB |
> | Coarse structure | centroids + ID lists | | ~12.3 GB |
> | PQ codes | 8 bytes per video | 3B x 8 bytes | 24 GB |
> | Full IVF_PQ index | | | ~36 GB |

The sizes come from four steps:

1. The centroids are 1 million lists of 64 numbers. Each number is a 32-bit float, which takes 4 bytes. So 1M x 64 x 4 bytes = 256 MB.
2. The ID lists hold every video exactly once, in the list of its group, stored by its ID. With a 32-bit ID map each ID takes 4 bytes, so 3B x 4 = 12 GB. Stock FAISS stores IDs as 64-bit integers (int64), which makes the lists 24 GB.
3. The PQ codes take 8 bytes per video, so 3B x 8 = 24 GB (See A4.6.4).
4. The total is about 36 GB. Per video that is 12 bytes, 8 for the code and 4 for the ID, plus the 256 MB of centroids shared by all.

<figure class="viz" id="viz-A4-6-5-bytes">
<svg viewBox="0 0 720 222" role="img" aria-label="The 36 GB IVF_PQ index as a stacked bar of centroids, ID lists and PQ codes against a 40 GB ceiling, and bytes per video for the index and for the uncompressed vector"></svg>
<figcaption>Top: where the 36 GB goes. The PQ codes are two thirds of it, and the centroids are too thin to see. Bottom: bytes per video on one scale, 12 bytes against 256.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-6-5-bytes'),svg=f.querySelector('svg');
const G=11,x0=16,cen=0.256,ids=12,pq=24,tot=cen+ids+pq,B=2;
const a=x0+cen*G,b=a+ids*G,c=b+pq*G,lim=x0+40*G;
svg.innerHTML=`<path d="M${x0} 30 V24 H${c.toFixed(1)} V30" fill="none" stroke="var(--ink)"/>
<text x="${((x0+c)/2).toFixed(1)}" y="16" text-anchor="middle" fill="var(--ink)" font-size="14">full index: about ${Math.round(tot)} GB</text>
<rect x="${x0}" y="34" width="${(cen*G).toFixed(1)}" height="30" fill="var(--c4)"/>
<rect x="${a.toFixed(1)}" y="34" width="${(ids*G).toFixed(1)}" height="30" fill="var(--c3)" fill-opacity="0.45" stroke="var(--c3)"/>
<rect x="${b.toFixed(1)}" y="34" width="${(pq*G).toFixed(1)}" height="30" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/>
<line x1="${lim}" y1="20" x2="${lim}" y2="72" stroke="var(--c2)" stroke-width="2" stroke-dasharray="5 4"/>
<text x="${lim+6}" y="34" fill="var(--c2)" font-size="13">~40 GB</text><text x="${lim+6}" y="52" fill="var(--c2)" font-size="13">ceiling</text>
<text x="${((a+b)/2).toFixed(1)}" y="84" text-anchor="middle" fill="var(--ink)" font-size="13">ID lists ${ids} GB</text>
<text x="${((b+c)/2).toFixed(1)}" y="84" text-anchor="middle" fill="var(--ink)" font-size="13">PQ codes ${pq} GB</text>
<line x1="${(x0+cen*G/2).toFixed(1)}" y1="66" x2="${(x0+cen*G/2).toFixed(1)}" y2="94" stroke="var(--c4)"/>
<text x="${x0}" y="108" fill="var(--ink)" font-size="13">centroids ${cen} GB</text>
<line x1="0" y1="122" x2="720" y2="122" stroke="var(--line)"/>
<text x="${x0}" y="144" fill="var(--ink)" font-size="14">IVF_PQ: 12 bytes per video (8 for the code, 4 for the ID)</text>
<rect x="${x0}" y="152" width="${8*B}" height="18" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/><rect x="${x0+8*B}" y="152" width="${4*B}" height="18" fill="var(--c3)" fill-opacity="0.45" stroke="var(--c3)"/>
<text x="${x0}" y="194" fill="var(--ink)" font-size="14">The 64 numbers uncompressed: 256 bytes per video</text>
<rect x="${x0}" y="202" width="${256*B}" height="18" fill="var(--mute)" fill-opacity="0.35" stroke="var(--mute)"/>`})();
</script>
</figure>

**The rule.** The vectors dominate the memory, and the coarse structure does not. The coarse structure is about 12.3 GB. The vectors take 768 GB uncompressed, or 24 GB as PQ codes. So compression is what makes the index fit on one machine.

**The cost.** About 36 GB fits on one machine. But a machine with 48-64 GB of RAM costs roughly $200-400 a month on demand, not $50. The index is held in memory and rebuilt with every retrain (See A8.3.2).

**What goes wrong.** Two sizing mistakes are common. Counting only the coarse structure gives 12.3 GB, a third of the real size, because it leaves out the 24 GB of codes. Assuming 4-byte IDs with stock FAISS undercounts the ID lists by 12 GB, because stock IDs take 8 bytes.

> FIXED: An older note counted only the coarse structure, about 12.3 GB, and priced the machine at about $50 a month. It left out the 24 GB of PQ codes. Another note gave 25 GB for the compressed index. The full index is about 36 GB, on a machine of roughly $200-400 a month.

#### Check yourself

1. Walk through the memory of the IVF_PQ index for 3 billion videos, part by part. Which part dominates, and why does that make compression the lever?
2. An online store indexes 500 million product vectors with the same layout: nlist = 1M, 8-byte PQ codes and 4-byte IDs. How much memory does the index need?
3. A teammate builds the index with stock FAISS IDs. What changes, and does the index still fit under the ceiling of about 40 GB?

<details><summary>Answers</summary>

1. Centroids: 1M x 64 x 4 bytes = 256 MB. ID lists: 3B x 4 bytes = 12 GB. PQ codes: 3B x 8 bytes = 24 GB. The total is about 36 GB. The per-video data dominates: the codes alone are two thirds of the index, and uncompressed vectors would be 768 GB. So compressing the vectors is what decides whether the index fits.
2. Codes: 500 million x 8 bytes = 4 GB. IDs: 500 million x 4 bytes = 2 GB. Centroids: 256 MB. The total is about 6.3 GB.
3. Each ID takes 8 bytes, so the ID lists grow to 24 GB. The total becomes 0.256 + 24 + 24, about 48 GB. That is above the ceiling of about 40 GB.

</details>

*Source: core A4.6 (Index Sizing and Parameter Tuning; Algorithm Selection); core A8.3 (What to Cache: FAISS Index); qa Q59, Q60.*

### A4.6.6 Recompute vs retrain, and the index rebuild


**The question.** A user watches new videos, or a new video is uploaded. Is running the tower again enough, or must the model be retrained? And what does a retrain do to the index?

Running the tower again is enough when the inputs changed and what they predict did not. A retrain is needed when what the inputs predict has changed. Every retrain moves all 3 billion video vectors, so a re-embed of the catalog and an index rebuild ship with it.

Two words first:

```
the tower       a function: features go in, 64 numbers come out. Training sets its weights
the embedding   what the tower outputs for one particular user or video
```

Training changes the tower. Running the tower again on new inputs changes the output, and nothing is trained. Running it again is called recomputing.

> EXAMPLE: Anna's feed on one day. The weights do not change.
>
> | Time | Anna's watch history | User tower output |
> |---|---|---|
> | Morning | sports, sports, music | a vector pointing toward sports |
> | Evening | sports, sports, music, cooking, cooking, cooking | a vector pointing toward cooking |

The user tower runs on every request. So in the evening it reads the new history and produces a new vector. ANN search then finds the videos near that vector, which are now cooking videos. Nothing was trained.

A new upload works the same way. The video tower runs on the video's text, category and creator, and the index adds the new vector. The vector is weak, because the video's ID input has not been trained yet (See A4.8.2). But it can be retrieved at once.

Recomputing is not enough in four cases:

1. **A trend links unrelated categories.** Last month cooking viewers did not watch gardening, and now they do. The weights were learned when the two were unrelated. So the same tower gives the same answer, and only training can learn the new link.
2. **A new video collects its first 100 or more interactions.** They show who liked it. That information enters the video's ID embedding only through training. Recomputing reuses the untrained ID part.
3. **Seasonal drift.** Users who preferred action videos in early August prefer educational videos at the end of August, when school starts. The inputs look the same, and what they predict has changed.
4. **Click-only drift toward clickbait.** The fix is a retrain on complete labels (See A8.5.3).

| What changed | Action | Cases |
|---|---|---|
| The inputs, while what they predict still holds | Recompute with the current tower | new watch history (the user tower runs per request); new upload (the video tower runs, and the index adds the vector) |
| What the inputs predict | Retrain | a trend links unrelated categories; a new video's first 100+ interactions; seasonal drift; click-only drift toward clickbait |

The test: did the inputs change, or did what they predict change?

**What a retrain does to the index.** A retrain changes the video tower's weights. Every video vector is the video tower's output, so all 3 billion vectors change. They move to a new space, where each position has a new meaning. The old index still holds the old positions. Follow one cooking fan through a retrain, with positions on a single line standing in for the 64 numbers:

1. Before the retrain, the old tower places cooking videos around position 10 and the cooking fan at 10. Sports videos sit around 70.
2. The team retrains. The new user tower now places the cooking fan at 70, and the new video tower would place cooking videos around 70.
3. The team deploys the new user tower and keeps yesterday's index.
4. The index searches near 70. It still holds the old positions, and there the videos near 70 are sports videos.
5. The cooking fan gets sports videos. Nothing raises an error, because every component ran correctly on its own.

<figure class="viz" id="viz-A4-6-6-space">
<div class="ctl"><button type="button" id="b456a">Before the retrain</button><button type="button" id="b456b">Retrain, keep the old index</button><button type="button" id="b456c">Retrain and rebuild the index</button></div>
<svg viewBox="0 0 720 230" role="img" aria-label="A cooking fan's query position and the video positions stored in the index, before a retrain, after a retrain with the old index kept, and after a retrain with the index rebuilt"></svg>
<figcaption>Positions on one line stand in for the 64 numbers, and the values are an illustration. Press the middle button: the query moves to the new space, the index does not, and the search returns sports.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-6-6-space'),svg=f.querySelector('svg');
const OLD={cooking:[5,8,11,14],sports:[66,69,72,75]},NEW={cooking:[65,68,71,74],sports:[26,29,32,35]},W=9;
const S=[{t:'Before the retrain: old user tower, old index',u:10,idx:OLD,by:'old tower'},{t:'Retrain, old index kept: new user tower, old index',u:70,idx:OLD,by:'old tower'},{t:'Retrain and rebuild: new user tower, new index',u:70,idx:NEW,by:'new tower'}];
const X=p=>64+p*6.16,C={cooking:'var(--c4)',sports:'var(--c3)'};
const draw=k=>{const s=S[k],hits=[];
let h=`<text x="8" y="20" fill="var(--ink)" font-size="14" font-weight="700">${s.t}</text>
<rect x="${X(s.u-W)}" y="44" width="${X(s.u+W)-X(s.u-W)}" height="112" rx="6" fill="var(--hi)" fill-opacity="0.7"/>
<text x="8" y="75" fill="var(--mute)" font-size="13">query</text><line x1="64" y1="70" x2="680" y2="70" stroke="var(--mute)"/>
<text x="8" y="145" fill="var(--mute)" font-size="13">index</text><line x1="64" y1="140" x2="680" y2="140" stroke="var(--mute)"/>`;
for(let p=0;p<=100;p+=10)h+=`<line x1="${X(p)}" y1="136" x2="${X(p)}" y2="144" stroke="var(--mute)"/><text x="${X(p)}" y="174" text-anchor="middle" fill="var(--mute)" font-size="13">${p}</text>`;
h+=`<path d="M${X(s.u)} 60 L${X(s.u)+10} 70 L${X(s.u)} 80 L${X(s.u)-10} 70 Z" fill="var(--ink)"/><text x="${X(s.u)}" y="38" text-anchor="middle" fill="var(--ink)" font-size="13">cooking fan at ${s.u}</text>`;
Object.keys(s.idx).forEach(c=>{const ps=s.idx[c],m=ps.reduce((a,b)=>a+b,0)/ps.length;
ps.forEach(p=>{h+=`<circle cx="${X(p)}" cy="140" r="6" fill="${C[c]}"/>`;if(Math.abs(p-s.u)<=W)hits.push(c)});
h+=`<text x="${X(m)}" y="122" text-anchor="middle" fill="${C[c]}" font-size="13" font-weight="700">${c}</text>`});
const ok=hits.length&&hits.every(c=>c==='cooking'),kind=hits.every(c=>c===hits[0])?hits[0]:'mixed';
h+=`<text x="8" y="200" fill="var(--ink)" font-size="14">Index built by: ${s.by}. User vector made by: ${k?'new':'old'} tower.</text>
<text x="8" y="222" fill="${ok?'var(--c4)':'var(--c2)'}" font-size="14" font-weight="700">The search near ${s.u} returns ${hits.length} ${kind} videos. ${ok?'Correct.':'Wrong, and no error is raised.'}</text>`;
svg.innerHTML=h;f.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)))};
['#b456a','#b456b','#b456c'].forEach((id,i)=>f.querySelector(id).addEventListener('click',()=>draw(i)));draw(0)})();
</script>
</figure>

So three things always ship together: the new weights, every video re-embedded with the new tower, and the index rebuilt from those vectors.

**The same rule for partial updates.** A design may re-embed a few videos every hour, for example the ones whose view counts or prices changed. That job must use the weights that built the current index. Otherwise the replaced vectors sit in a different space from the rest of the index. Those videos then get wrong neighbors, with no error. In this system the video tower reads only the video ID and content. So hourly counts reach retrieval through the popularity source instead (See A8.3.3).

> WEAK: These two are easy to confuse: a tower's input and its output. A video's content features, such as its title, category and thumbnail encoding, are inputs. They are set once, at upload, and never change. The video's embedding is the output. It changes at every retrain, every 6-12 hours, because the weights change. The test: does this thing change when the weights change? The embedding does, and the title does not.

> KEY: Recompute when the inputs changed. Retrain when what they predict changed. A retrain moves all 3 billion vectors, so the new weights, the re-embedded videos and the rebuilt index always ship together.

**What goes wrong.** A team retrains and keeps last week's index to save time. The new user vectors are in the new space, and the stored video vectors are in the old one. The nearest neighbors are the wrong videos, recall collapses, and nothing raises an error. After a rebuild, checking that serving points at the new index is part of the debugging order (See A4.10.1).

**Same pattern elsewhere.** A job board runs a two-tower model. A new job posting needs only recomputing: the item tower runs on its text, and the index adds the vector. Suppose most applicants then start to prefer remote roles. What the inputs predict has changed, so the model must be retrained. The general rule: components that share a representation must be updated together. Otherwise the system serves two parts that disagree about what a vector means.

#### Check yourself

1. Anna binge-watches cooking videos this afternoon. Walk through what runs before her next feed changes. Does anything train?
2. An online store's item tower reads the product price, and prices change several times a day. When does retrieval see a new price, and how could it see it sooner?
3. A retrain and an index rebuild finished 20 minutes ago. An hourly job then re-embeds some videos, but it still loads the previous weights. What goes wrong?

<details><summary>Answers</summary>

1. Nothing trains. At her next request the user tower runs on her current history, which now ends in cooking videos, and produces a new vector. ANN search then finds the videos near that vector. The weights never changed.
2. At the next rebuild after a retrain, when every item is re-embedded. Sooner: re-embed only the items whose price changed, with the weights that built the current index, and replace their vectors in the index. Or use price as a ranking feature, which ranking reads on every request.
3. The replaced vectors come from the old weights, so they sit in the old space. The rest of the index and the user tower are in the new space. Those videos get wrong neighbors, and nothing raises an error. The hourly job must load the weights that built the current index.

</details>

*Source: core A4.6 (Recompute vs Retrain); core A8.5 (FAISS Rebuild Frequency and Model Retraining Coupling); core A4.10 (Troubleshooting); core A4.8 (Why New Items Get Weak Embeddings); core A8.3 (Refresh Cadence by Input); core A9.1 (The Stages Are Coupled Through Data); review R01 #3, R01 #4, R02 #12; weakness 03 (item content features vs item embedding).*

#### What to remember

- Retrieval L2-normalizes every vector, the videos offline and the user per request, so a plain dot product equals cosine. Direction carries the preference. L2 puts two users with the same taste 0.374 apart at 2x and 1.50 apart at 5x, while cosine says 1.0.
- IVF cuts the catalog into nlist groups with k-means, and each query opens nprobe of them. Here nlist = 1M (about 3,000 videos per group) and nprobe = 10 (30,000 videos scanned, 1 in every 100,000).
- Raising nprobe raises index compute in proportion and buys ANN recall more slowly with each step, with no rebuild. It is the load-shedding knob, because it sets CPU per query. Changing nlist needs a rebuild. Both are measured offline first, then confirmed by A/B test.
- nlist = 1M is above the FAISS guidance of 4-16 x sqrt(N), about 220k-880k. With a flat list of centroids, the centroid step (64M operations) costs about 33x the scan (1.92M). So the centroids get their own HNSW index, and the whole index compute drops to about 0.73M operations, under 1ms.
- IVF_PQ is the production index: about 36 GB (24 GB of codes + 12 GB of ID lists), a call budget of about 40ms, up to ~70% ANN recall. IVF_FLAT needs 768 GB and HNSW about 1.15 TB.
- ANN recall is the share of the exact-search top 100 that the index returns, 50-70% here. Retrieval Recall@100 is a different quantity, because it includes the model's errors.
- Recompute when the inputs changed; retrain when what they predict changed. Every retrain moves all 3 billion vectors, so the re-embed and the index rebuild ship with it.
