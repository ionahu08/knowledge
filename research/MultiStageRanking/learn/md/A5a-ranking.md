# A5 Modeling: ranking

Ranking scores the 100 candidates from retrieval and forwards the best 50 to re-ranking, within about 100ms. This section covers what the ranker predicts, how one network learns three signals, how it is built and trained, and how its three outputs become one score.

**How this section fits.** A1 split the work into three stages and gave ranking the job of precision (See A1.3.2). It also named the three signals the system learns from: click, watch time and engagement (See A1.2.1). A2 defined the ranker's three labels and when each one is final (See A2.2). A3 described the features that the ranker reads (See A3.1). A4 produced the 100 candidates (See A4). This section answers one question: how does the ranker order those 100 well enough to pick the best 50?

- Module A5.1 states the ranker's job and what it predicts. Module A5.2 decides how one model learns three signals, and what happens when two of them conflict.
- Module A5.3 builds the network, DCNv2. Module A5.4 follows one training step, sets the task loss weights, and chooses the training settings.
- Module A5.5 turns the three predictions into one score. Module A5.6 debugs the ranker. Module A5.7, a draft, reads the Wukong paper on scaling a ranker with compute.
- Later use: re-ranking selects 10 of the 50 (See A6). A7 measures the ranker offline and online (See A7), and A8 serves it within its 100ms budget (See A8.1.3). The general training mechanics behind A5.4 are in B1 (See B1).

## A5.1 The ranking problem

Retrieval hands the ranker about 100 candidates. Retrieval chose them for recall, so they should contain the good videos, but their order means little. This module asks what the ranker does with them that retrieval could not do. It also asks what exactly the ranker predicts for each candidate. The module comes first in this section, because every later module serves this job. Topic A5.1.1 shows why a second, heavier model runs after retrieval, and why that model is judged on precision. Topic A5.1.2 shows why the ranker predicts three signals per candidate instead of one click label. Topic A5.1.3 shows why the ranker cannot reuse the retrieval model. The network that makes the predictions comes in module A5.3 (See A5.3).

### A5.1.1 The job: from recall to precision


**The question.** Retrieval already searched 3 billion videos and kept 100. Why does a second model score those 100 again, and what is that model judged on?

The ranker scores all 100 candidates again with a much heavier model. Then it sorts them and forwards the top 50 to re-ranking. It is judged on precision: how many of the top places hold good videos. Retrieval cannot do this job, because its model must be cheap enough to search 3 billion videos.

> EXAMPLE: One request, as an illustration. Of all 3 billion videos, this user would engage with 8.
>
> | Quantity | Value |
> |---|---|
> | Good videos among retrieval's 100 candidates | 6 of the 8 |
> | Recall@100 | 6 / 8 = 75% |
> | Good videos in the first 10 places of the merged list | 1 |
> | Good videos in the ranker's top 10, in the best case | 6 |

Precision@10 is the share of the top 10 that the user engages with (See A1.3.2). In the example it rises from 1 / 10 = 10% before ranking to 6 / 10 = 60% after it. Six steps produce that change.

1. **Candidate generation merges five lists.** Each retrieval source fills its own quota of the 100 places (See A4.7.3). The two-tower model fills 35, content-based 25, item-CF 15, popularity 15 and social 10.
2. **The merged list has no shared score.** A two-tower dot product, a view count and a follow flag measure different things. So their scores cannot be compared, and nothing yet orders the 100. In the example, only 1 of the first 10 places holds a good video.
3. **The ranker loads features for every candidate.** For each user-video pair it reads about 300 features: 55 about the user, 235 about the video and 10 about the context (See A3.1.2). Context means time of day, device and position in the feed.
4. **DCNv2 scores all 100 in one forward pass.** The model reads the 100 rows of features as one batch (See A5.3.3). For each candidate it outputs three predictions: click, watch>30s and engagement (See A5.1.2).
5. **A blend turns the three predictions into one score** (See A5.5.1). The ranker sorts the 100 candidates by that score.
6. **The ranker forwards places 1 to 50 to re-ranking,** which selects the 10 that are served (See A1.3.3). Places 51 to 100 are dropped.

The figure shows both lists. The slider changes how many of the user's 8 good videos retrieval found.

<figure class="viz" id="viz-A5-1-1-cut">
<div class="ctl"><label for="s511">Good videos among the 100 (of the user's 8)</label><input type="range" id="s511" min="0" max="8" step="1" value="6"><output id="o511"></output></div>
<svg viewBox="0 0 720 296" role="img" aria-label="Retrieval's 100 candidates in merge order, and the same 100 sorted by the ranker, with the good videos, a clickbait video, the top 10 and the cut at place 50 marked"></svg>
<figcaption>Illustration: one request. Magenta: good videos among the 100. Orange: a clickbait video that retrieval let in. Yellow: the top 10. The ranker's best Precision@10 is the number of good videos among the 100, divided by 10.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A5-1-1-cut'),svg=f.querySelector('svg'),r=f.querySelector('#s511'),o=f.querySelector('#o511');
const G=[4,17,41,58,67,95,29,83],CB=9,LOW=81,B=[35,60,75,90,100],N=['two-tower','content','item-CF','popularity','social'],W=4.6;
const sg=p=>B.findIndex(b=>p<=b),xa=p=>100+(p-1)*5.6+sg(p)*3,xb=p=>100+(p-1)*5.72;
const tx=(x,y,s,a)=>{a=a||{};return `<text x="${x}" y="${y}" font-size="${a.fs||13}" fill="${a.c||'var(--ink)'}"${a.b?' font-weight="700"':''}${a.m?' text-anchor="'+a.m+'"':''}>${s}</text>`;};
const pc=v=>(Math.round(v*1000)/10)+'%',pl=(n,w)=>n+' '+w+(n===1?'':'s');
function draw(){const k=+r.value,F=G.slice(0,k);o.textContent=k;
let s=tx(8,20,"Merged list: retrieval's 100, in the order the five sources filled their quotas",{b:1,fs:14});
let lo=0;B.forEach((b,i)=>{s+=tx(((xa(lo+1)+xa(b)+W)/2).toFixed(1),42,N[i],{c:'var(--mute)',m:'middle'});lo=b;});
s+=`<rect x="97" y="47" width="${(xa(10)+W+3-97).toFixed(1)}" height="38" fill="var(--hi)"/>`;
for(let p=1;p<=100;p++){const g=F.includes(p),c=p===CB,t=g||c;s+=`<rect x="${xa(p).toFixed(1)}" y="${t?51:57}" width="${W}" height="${t?32:26}" fill="${g?'var(--c2)':c?'var(--c3)':'var(--line)'}"/>`;}
const m=F.filter(p=>p<=10).length;
s+=tx(100,106,`Top 10 of the merged list: ${pl(m,'good video')}, so Precision@10 = ${m} / 10 = ${m*10}%.`);
s+=tx(8,140,"Ranked list: the same 100, sorted by the ranker's blended score",{b:1,fs:14});
s+=`<rect x="97" y="147" width="${(xb(10)+W+3-97).toFixed(1)}" height="38" fill="var(--hi)"/>`;
for(let p=1;p<=100;p++){const g=p<=k,c=p===LOW,t=g||c;s+=`<rect x="${xb(p).toFixed(1)}" y="${t?151:157}" width="${W}" height="${t?32:26}" fill="${g?'var(--c2)':c?'var(--c3)':'var(--line)'}"${p>50?' opacity="0.45"':''}/>`;}
const cx=((xb(50)+W+xb(51))/2).toFixed(1);
s+=`<line x1="${cx}" y1="143" x2="${cx}" y2="191" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 3"/>`;
s+=tx(cx-8,207,'places 1-50 go to re-ranking',{m:'end'})+tx(+cx+8,207,'places 51-100 are dropped',{c:'var(--mute)'});
s+=tx(100,234,`Top 10 of the ranked list: ${pl(k,'good video')}, so Precision@10 = ${k} / 10 = ${k*10}%.`,{b:1});
s+=tx(100,258,'The clickbait video gets a low P(watch&gt;30s), so it is sorted to place 81 and dropped.');
s+=tx(100,282,k===8?'Retrieval found all 8 good videos: Recall@100 = 8 / 8 = 100%.':`Not retrieved: ${pl(8-k,'good video')}. Recall@100 = ${k} / 8 = ${pc(k/8)}. No order of the 100 can show ${8-k===1?'it':'them'}.`);
svg.innerHTML=s;}
r.addEventListener('input',draw);draw();})();
</script>
</figure>

**Why retrieval cannot do the ranker's job.** The two stages spend their time on very different numbers of videos.

| | Retrieval | Ranking |
|---|---|---|
| Videos per request | 3 billion, searched through an index | 100 |
| Time budget | about 50ms | about 100ms, so about 1ms per candidate |
| Where user and video meet | only in a dot product of two lists of 64 numbers | inside one network that crosses their features |
| Context features | enter the user tower only | crossed with user and video features |
| Output per video | 1 similarity score | 3 predictions |
| Judged on | Recall@100 | Precision@10, nDCG@10 |

The heavy model is affordable only on a short list. At 1ms per candidate, 100 candidates take 100ms. The same model on 3 billion videos would take about 35 days (See A1.3.1). So retrieval uses a model whose video side is computed in advance, once per video. User and video then meet only in a dot product, and context can enter only the user side (See A4.3.4). So a cross such as time of day x video category never gets an explicit term. The ranker scores only 100 pairs. So it can feed user, video and context features into one network that crosses them freely (See A5.1.3).

**Retrieval's two mistakes cost different amounts.** Retrieval can let in a weak video, or it can miss a good one (See A1.3.2). The ranker repairs the first mistake and not the second.

1. A weak video among the 100 gets its own three predictions. For a clickbait video, the watch head predicts a low P(watch>30s), so its blended score is low (See A2.2.1). The ranker sorts it below place 50, and it is dropped.
2. A good video outside the 100 has no features loaded and no score. No later stage can add it back.

So retrieval is tuned to include, and the ranker is tuned to order. Each stage optimizes its own objective: recall for retrieval, and precision of the order for ranking.

**The rule.** Two stages exist because the heavy model can only run on a few items. Retrieval scales to billions with simple embeddings, and it optimizes recall. Ranking scales to hundreds with deep features and their interactions, and it optimizes precision. Its budget of about 100ms per request allows the heavier model (See A8.1.3). Re-ranking after it is covered in A6 (See A6), and the funnel as a whole in A1 (See A1.3).

**What goes wrong.** Each stage fails when it is built for the other stage's goal.

- **A better ranker cannot raise the upper bound that retrieval sets.** In the example only 6 good videos are among the 100. So Precision@10 can never exceed 6 / 10 = 60%, however good the ranker is. In general, at 60% retrieval recall the system finds at most 60% of the good videos (See A9.1.2). So invest in retrieval recall first, and in ranking precision second.
- **A retriever trained like a ranker loses recall.** The two stages answer different questions. Retrieval asks "does this user like this type of content?" Ranking asks "among content the user likes, which is best?" (See A4.5.3). A retriever trained only on fine distinctions, such as a 5-minute against a 10-minute pasta video, starts to miss relevant videos. One example is a 7-minute salad video from a creator the user has never watched.

> KEY: Retrieval finds about 100 candidates that contain the good videos. The ranker re-scores all 100 with a heavy model, sorts them, and forwards the top 50. It can drop a weak candidate, but it cannot add a missed one.

**Same pattern elsewhere.** A job site has the same two stages. Its first stage finds about 100 openings for each job seeker, from vectors computed in advance. A feature such as the distance from the seeker's home to the job depends on both the seeker and the job. So it cannot go into a job vector (See A4.3.2). The second stage scores only those 100 seeker-job pairs, so it can read that feature. In general, a cheap stage with vectors computed in advance finds the candidates, and an expensive stage that reads each pair orders them.

#### Check yourself

1. Walk through what happens to retrieval's 100 candidates inside the ranker, up to the hand-off to re-ranking. In the example, why does Precision@10 rise from 10% to 60%, and why can it not rise further?
2. An online store's first stage returns 100 products for a shopper. Of the 10 products this shopper would buy, 4 are among them. A teammate proposes a ranker three times larger. What is the best Precision@10 the store can reach, and where should the effort go first?
3. Retrieval lets in a clickbait video and misses a good cooking video. What does the ranker do with each of them?

<details><summary>Answers</summary>

1. Candidate generation merged five lists by quota, so the 100 have no shared score. The ranker loads about 300 features for each user-video pair. DCNv2 scores all 100 in one forward pass and outputs three predictions per candidate. A blend turns them into one score, the ranker sorts by it, and it forwards places 1 to 50. Precision@10 rises because the 6 good videos move into the top 10, where the merged list had only 1. It cannot rise further, because only 6 of the 8 good videos are among the 100. So at most 6 of the top 10 can be good.
2. At most 4 / 10 = 40%. The ranker only orders the 100 products it receives, and only 4 good products are among them. A larger ranker can move those 4 to the top, but it cannot add the other 6. So the effort should go to the first stage's recall first. Its Recall@100 here is only 4 / 10 = 40%.
3. The clickbait video gets three predictions. Its P(watch>30s) is low, so its blended score is low, and the ranker sorts it below place 50, where it is dropped. The cooking video never reaches the ranker. It has no features loaded and no score, and no later stage can add it.

</details>

*Source: core A5.1 (The Job: Recall -> Precision); core A1.3 (1.3 Why Three Stages); core A4.3 (What Can Be Crossed Inside a Two-Tower Model); core A4.5 (Why Not: Retrieval and Ranking Need Different Negatives); core A4.7 (Two Designs, and "Weight" Means Something Different in Each); core A5.5 (Serving: Predictions to Rankings); core A8.1 (Latency Budget and Breakdown); core A9.1 (Key Dependency: Retrieval Quality Sets Ceiling); qa Q41; review R02 #7.*

### A5.1.2 Click, watch time and engagement


**The question.** What does the ranker predict for each candidate? And why three signals instead of one click label?

For each candidate the ranker predicts three things: P(click), P(watch>30s), and a probability for each engagement type. It predicts three because each signal alone optimizes the wrong thing.

> EXAMPLE: The ranker's predictions for one candidate. The numbers are the serving example of A5.5.1.
>
> | Head | Label it learned | Prediction | What the signal measures |
> |---|---|---|---|
> | Click | clicked or not | P(click) = 0.7 | interest: does the video look interesting? |
> | Watch | watched more than 30 seconds or not | P(watch>30s) = 0.6 | satisfaction: did the video deliver? |
> | Engagement | none, like, share or rewatch | 0.6, 0.2, 0.15 and 0.05 | platform activity and quality: does it lead to likes, shares and rewatches? |

The click and watch labels are binary. Watch time is measured in seconds, and it is trained as a yes or no label at 30 seconds (See A2.2.5). The engagement label has four classes, so its head outputs four probabilities that add up to 1. When one engagement number is needed, the blend reads P(any engagement) = 1 - P(none) = 0.4 (See A2.2.1).

Now train the ranker on each signal alone, and follow what rises to the top of its list.

1. **Click alone.** The model learns which videos get clicked. A shocking thumbnail gets clicks, and then the user leaves after a few seconds. So clickbait rises to the top. In the example of A1.2.1, the clickbait video gets 20 clicks per 100 views against 5 for the honest video. It gets one tenth of the honest video's watch time (See A1.2.1).
2. **Watch time alone.** Watch time is the best single primary metric. A misleading thumbnail can produce a click, but it does not produce 4 minutes of watching. So watch time measures satisfaction, and a click measures only curiosity. The failure of watch time is discovery. Users keep watching videos close to what they already watch, and they do not explore. So a model trained only on watch time keeps showing more of the same, and new kinds of videos do not reach the top. Its labels also arrive later: 5 to 30 minutes after the impression, against about 5 minutes for a click label.
3. **Engagement alone.** Likes, shares and rewatches are the strongest sign of value. But they occur on only 2-5% of views, and on 2% of training rows. So a batch of 256 training rows, the ranker's batch size, holds only about 5.12 engagement positives. That is too few to learn from alone. The labels also arrive an hour or more after the impression.

| Signal | Label | Measures | Label is collected after | Alone, it fails because |
|---|---|---|---|---|
| Click | binary | interest | about 5 minutes; the tap itself takes seconds | clickbait: users click, then leave |
| Watch time | binary: watch>30s | satisfaction | 5-30 minutes | it misses discovery: users do not explore |
| Engagement | 4 classes: none, like, share, rewatch | platform activity and quality | an hour or more | it is too rare: 2-5% of views |

> FIXED: Older notes gave the click label two delays: "seconds" in one file and "5 minutes" in another. Both describe the same label at different moments. The tap comes seconds after the impression, and the online pipeline treats click labels as collected after about 5 minutes (See A2.1.4).

**Together, the three cover each other's failures.** The watch head scores clickbait low, so clickbait cannot rise on clicks alone. The click label arrives first, so it gives the earliest sign of interest. The engagement head adds the rare, high-value actions. So the three together balance interest, satisfaction and platform health. Module A5.2 shows how one model learns all three.

**The rule.** The ranker predicts three signals per candidate, because each signal alone optimizes the wrong thing. Click measures interest, watch>30s measures satisfaction, and engagement measures platform activity and quality. Their labels arrive at different speeds: click first, watch time within 30 minutes, and engagement after an hour or more.

**What goes wrong.** Training on clicks alone drifts toward clickbait, and the click rate cannot show it. In one example, 100 impressions gave 8 clicks with 195 seconds of watch per click on a Monday. Two weeks later they gave 11 clicks with 150 seconds per click. CTR went up and watch time per click went down. So the alarm for clickbait reads watch time per click (See A2.2.6).

> KEY: For each candidate the ranker predicts P(click), P(watch>30s) and four engagement probabilities. Click alone promotes clickbait, watch time alone misses discovery, and engagement alone is too rare. So the ranker learns all three.

**Same pattern elsewhere.** An online store's ranker can predict click, add-to-cart and purchase (See A5.2.2). Click alone has the clickbait failure: products that get clicked and not bought rise to the top. Purchase is the most valuable signal and the rarest. In both examples, the fastest signal is the weakest sign of value, and the most valuable signal is the rarest. So a ranker predicts several signals and combines them.

#### Check yourself

1. Walk through what a ranker trained on each single signal puts at the top of its list. Then say how the other two signals cover that failure.
2. A news app can train on three signals: "opened the article", "read for more than 30 seconds" and "shared the article". Which signal plays the role of click, of watch time and of engagement? What does each one alone get wrong?
3. In a batch of 256 training rows, how many engagement positives does the ranker see? Why does that make engagement a poor signal to train on alone?

<details><summary>Answers</summary>

1. Click alone puts clickbait on top: a shocking thumbnail gets clicks, and the user leaves after a few seconds. The watch head scores those videos low, so with all three heads they do not rise. Watch time alone keeps showing videos close to what the user already watches, so new kinds of videos do not reach the top. Its labels also arrive 5 to 30 minutes late. The click label arrives first, about 5 minutes after the impression. Engagement alone has too few positives. With all three heads, the shared layers also learn from the click and watch labels of every row (See A5.2.1).
2. "Opened" plays the role of click. It is fast and common, and alone it promotes headlines that get opened but not read. "Read for more than 30 seconds" plays the role of watch>30s. It shows that the article delivered, but alone it keeps the reader on familiar topics, and it arrives later. "Shared" plays the role of engagement. It is the strongest sign of value, but it is too rare to train on alone.
3. Engagement is positive on 2% of training rows, so a batch of 256 holds about 256 x 0.02 = 5.12 positives. Each update sees too few positive examples to learn the pattern. The labels also arrive an hour or more after the impression.

</details>

*Source: core A5.1 (Three Engagement Signals); core A1.2 (1.2 Business Objectives and Metrics); core A2.1 (Note on the label rates); core A2.2 (Which Metric Is the Clickbait Canary); core A2.1 (Feedback Delay); qa Q4, Q5, Q42; review R02 #6, R02 #10.*

### A5.1.3 Why the two-tower model is not the ranker


**The question.** Retrieval already has a model that scores a user against a video. Why can the ranker not reuse it?

The two-tower model has three limits that matter for ranking. First, its user and video features meet only in the 64 products of one dot product. Second, context features such as the time of day can enter only the user side. Third, it outputs one score, and the ranker needs three predictions. The ranker scores only about 100 candidates, so it can remove all three limits.

> EXAMPLE: One user and one candidate video, at one moment.
>
> | Feature | Side | Value |
> |---|---|---|
> | user_age | user | 45 |
> | category | video | comedy |
> | time_of_day | context | 8am on a workday |
>
> The engagement head should predict a very low value here, because at 8am on a workday this user is too busy to watch. The prediction depends on all three features together. Comedy alone, or 8am alone, does not decide it.

Follow this case through the two-tower model of A4 (See A4.3.2).

1. The user tower runs at request time. It reads the user features and the context features, so it sees age 45 and 8am.
2. The video tower runs offline, before any request exists. It reads the video features, so it sees comedy. It can never see 8am.
3. Each tower compresses its features into 64 numbers.
4. The dot product multiplies the two lists of 64 numbers position by position and adds the 64 products. This sum is the only place where the two sides meet.

So time_of_day and comedy never sit in one layer together. They can meet only through the 64 products, as a user number times a video number. A cross such as user_age x video_length has the same problem. Each tower must first keep its half of the cross in its 64 numbers. Only then can a product of the two halves appear in the score.

**What one dot product can express.** Each of the 64 terms multiplies a user number by a video number, so each term is a cross. The limits come from the shape of the score.

| Interaction | Possible in a two-tower model? | Why |
|---|---|---|
| a user number times a video number, summed over 64 positions | yes | this is the dot product |
| any cross inside one tower, such as a cross network or an FM layer | yes | a tower can be any network |
| more than 64 independent user-video patterns | no | the table of all scores has rank at most 64 |
| `MLP(concat(u, v))` or `MLP(u * v)` | no | both put user and video numbers inside one nonlinearity |
| `u^T W v`, with a learned table W | adds nothing | the towers' last linear layers absorb W |

The rank of a table is the number of truly different patterns in its rows (See A4.3.4). Each user's row of scores mixes the same 64 patterns. So the table of all user-video scores has rank at most 64. Small tables that show rank come later, in module A5.3 (See A5.3.6). In the last row of the table, W splits into two tables, and each tower's last linear layer absorbs one of them. So `u^T W v` is still a plain dot product.

All of these limits come from one requirement. The video vector must be computable without the user. That lets the system compute 3 billion video vectors offline and search them with an index. An MLP that reads both vectors must run once for every user-video pair. For 3 billion videos per request, that is the naive scoring of A1 (See A1.3.1).

**One score against three predictions.** The two-tower model outputs one similarity score. The ranker needs P(click), P(watch>30s) and P(engagement), and the three interact. A video with high P(click) and low P(watch>30s) is clickbait (See A5.1.2). One similarity score cannot show that split.

**What the ranker does instead.**

1. Retrieval hands the ranker about 100 candidates.
2. For each candidate, the ranker builds one input of 300 numbers from the user, video and context features together.
3. One network reads that input. So any feature can be multiplied with any other, including time_of_day with category.
4. Three heads output three predictions for each candidate.

The price is one network run per candidate, and no index. For 100 candidates that fits the 100ms ranking budget. For 3 billion videos it would be naive scoring again.

<figure class="viz" id="viz-A5-1-3-where">
<svg viewBox="0 0 720 330" role="img" aria-label="Left: in the two-tower model, user and context features enter the user tower, video features enter the video tower, and the two sides meet only in a dot product of 64 products that gives one score. Right: in the ranker, user, video and context features form one input to one network that gives three predictions">
<defs><marker id="arr-5-3-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="180" y="24" text-anchor="middle" fill="var(--ink)" font-size="15">Two-tower model (retrieval)</text>
<text x="545" y="24" text-anchor="middle" fill="var(--ink)" font-size="15">Ranker (DCNv2)</text>
<line x1="362" y1="10" x2="362" y2="322" stroke="var(--line)"/>
<rect x="20" y="40" width="150" height="50" rx="6" fill="var(--panel)" stroke="var(--line)"/>
<text x="95" y="60" text-anchor="middle" fill="var(--ink)" font-size="13">user features</text>
<text x="95" y="80" text-anchor="middle" fill="var(--c3)" font-size="13">+ time_of_day</text>
<rect x="190" y="40" width="150" height="50" rx="6" fill="var(--panel)" stroke="var(--line)"/>
<text x="265" y="60" text-anchor="middle" fill="var(--ink)" font-size="13">video features</text>
<text x="265" y="80" text-anchor="middle" fill="var(--c3)" font-size="13">incl. category</text>
<rect x="20" y="118" width="150" height="50" rx="6" fill="var(--soft)" stroke="var(--c1)"/>
<text x="95" y="138" text-anchor="middle" fill="var(--ink)" font-size="13">user tower</text>
<text x="95" y="158" text-anchor="middle" fill="var(--mute)" font-size="13">runs per request</text>
<rect x="190" y="118" width="150" height="50" rx="6" fill="var(--soft)" stroke="var(--c1)"/>
<text x="265" y="138" text-anchor="middle" fill="var(--ink)" font-size="13">video tower</text>
<text x="265" y="158" text-anchor="middle" fill="var(--mute)" font-size="13">runs offline</text>
<rect x="20" y="196" width="150" height="30" rx="6" fill="var(--panel)" stroke="var(--line)"/>
<text x="95" y="216" text-anchor="middle" fill="var(--ink)" font-size="13">64 numbers</text>
<rect x="190" y="196" width="150" height="30" rx="6" fill="var(--panel)" stroke="var(--line)"/>
<text x="265" y="216" text-anchor="middle" fill="var(--ink)" font-size="13">64 numbers</text>
<rect x="70" y="254" width="220" height="34" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<text x="180" y="276" text-anchor="middle" fill="var(--ink)" font-size="13">dot product: 64 products</text>
<text x="180" y="314" text-anchor="middle" fill="var(--mute)" font-size="13">output: 1 similarity score</text>
<rect x="385" y="40" width="320" height="50" rx="6" fill="var(--panel)" stroke="var(--line)"/>
<text x="545" y="60" text-anchor="middle" fill="var(--ink)" font-size="13">user + video + context features</text>
<text x="545" y="80" text-anchor="middle" fill="var(--mute)" font-size="13">one input: 300 numbers</text>
<rect x="385" y="118" width="320" height="72" rx="6" fill="var(--soft)" stroke="var(--c1)"/>
<text x="545" y="140" text-anchor="middle" fill="var(--ink)" font-size="13">one network: cross path + deep path</text>
<text x="545" y="160" text-anchor="middle" fill="var(--c3)" font-size="13">time_of_day x category can be</text>
<text x="545" y="178" text-anchor="middle" fill="var(--c3)" font-size="13">multiplied directly</text>
<rect x="415" y="218" width="260" height="50" rx="6" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<text x="545" y="238" text-anchor="middle" fill="var(--ink)" font-size="13">3 predictions</text>
<text x="545" y="258" text-anchor="middle" fill="var(--ink)" font-size="13">click, watch&gt;30s, engagement</text>
<text x="545" y="294" text-anchor="middle" fill="var(--mute)" font-size="13">runs once per candidate: about 100</text>
<text x="545" y="314" text-anchor="middle" fill="var(--mute)" font-size="13">no index to build or search</text>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-5-3-1)"><path d="M95 90 V116"/><path d="M265 90 V116"/><path d="M95 168 V194"/><path d="M265 168 V194"/><path d="M95 226 L150 252"/><path d="M265 226 L210 252"/><path d="M545 90 V116"/><path d="M545 190 V216"/></g>
</svg>
<figcaption>Left: time_of_day (orange) enters only the user tower, and the category only the video tower, so the two meet only inside the 64 products of the dot product. Right: the ranker puts all features into one input, so one network can multiply any pair.</figcaption>
</figure>

**The rule.** A model that searches 3 billion videos needs each video vector to be computable without the user. So its user-video crosses are limited to the 64 products of a dot product, and context can enter only the user side. A model that scores 100 candidates has no index to protect. So it can feed user, video and context features into one network and cross them freely.

**What goes wrong.** Reusing the retrieval model as the ranker keeps all three limits. Crosses between the towers stay at rank 64, and time_of_day never meets category in a layer. The ranker also gets one score instead of three predictions. The reverse mistake breaks retrieval. A joint network such as `MLP(concat(u, v))` in retrieval makes every video vector depend on the user. Then the index cannot be built, and each request needs 3 billion network runs.

Some crosses can be added while keeping the two-tower shape. The options are more vectors per user, crosses precomputed on the user side, and distillation from a cross model. Those are retrieval techniques (See A4.3.4 and A4.9.1).

> FIXED: Earlier versions said the two-tower model "only captures user-item similarity, not feature interactions", and that this is why ranking needs DCNv2. That was wrong. Each of the 64 dot-product terms multiplies a user number by a video number, so each term is a cross. The real limits are rank 64, a score that must factorize into two separately computed sides, and context on the user side only.

> KEY: Each video vector must be computed without the user. So the two-tower model crosses user and video features only through the 64 products of its dot product. The ranker scores about 100 candidates and needs no index. So it crosses user, video and context features in one network and outputs three predictions.

**Same pattern elsewhere.** Some systems add a stage between retrieval and ranking, called pre-ranking. They need it when retrieval returns thousands of candidates. The funnel then reads 3B -> 5,000 -> 300 -> 50 -> 10. A light cross model cuts the 5,000 to 300, and DCNv2 scores the 300. This system needs no pre-ranking, because DCNv2 scores all 100 candidates within its budget (See A4.9.1). The general principle: a model that crosses every feature with every other runs only where the candidate count is small.

#### Check yourself

1. Walk through where time_of_day and the video's category meet in the two-tower model, and where they meet in the ranker.
2. An online store's retrieval has a shopper tower and a product tower. The store wants a cross between the shopper's device, a context feature, and the product's price. Where can this cross happen in retrieval, and where in the ranker?
3. A teammate proposes making the two-tower vectors 1,024 numbers long and using the two-tower model as the ranker. What does that fix, and what does it leave unfixed?

<details><summary>Answers</summary>

1. In the two-tower model, time_of_day enters the user tower at request time, and the category enters the video tower offline. Each tower compresses its features into 64 numbers. So the two meet only inside the 64 products of the dot product, never in one layer. In the ranker, both are part of the same 300-number input. So the cross path can multiply them directly.
2. In retrieval, the device can only enter the shopper tower, because the product tower runs before any request. So device and price meet only through the 64 products of the dot product. In the ranker, device and price are in one input, and the network can multiply them directly. The ranker can afford this because it scores only a short list.
3. The rank cap rises from 64 to 1,024, so more user-video patterns fit. Three limits stay. The score must still factorize into a user side and a video side. Context still enters only the user side. And the model still outputs one score instead of three predictions. The ranker has no index to protect, so it gains nothing from keeping these limits.

</details>

*Source: core A5.1 (Why Ranking Architecture Differs from Retrieval); core A4.3 (What Can Be Crossed Inside a Two-Tower Model); core A4.9 (Adding a Stage: Pre-Ranking); qa Q65, Q67; review R02 #7.*

#### What to remember

- Retrieval returns about 100 candidates chosen for recall. Each source fills its own quota, so the merged list has no shared score.
- The ranker re-scores all 100 with DCNv2 in one forward pass, sorts them by one blended score, and forwards the top 50 to re-ranking.
- The ranker has about 100ms for 100 candidates, about 1ms each. The same model on 3 billion videos would take about 35 days.
- The ranker can drop a weak candidate that retrieval let in, and it cannot add one that retrieval missed. With 6 of 8 good videos retrieved, Precision@10 is at most 60%.
- For each candidate the ranker predicts P(click), P(watch>30s) and four engagement probabilities: none, like, share and rewatch.
- Click alone promotes clickbait, watch time alone misses discovery, and engagement alone is too rare (2-5% of views). Together they cover interest, satisfaction and platform health.
- The labels arrive at different speeds: click within about 5 minutes (the tap takes seconds), watch>30s in 5-30 minutes, engagement after an hour or more.
- Each video vector must be computed without the user. So the two-tower model crosses user and video features only through the 64 products of its dot product, and context enters only the user side. The ranker scores about 100 candidates and needs no index, so it crosses everything in one network and outputs three predictions.
