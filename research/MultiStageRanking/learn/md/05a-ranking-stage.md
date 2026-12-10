# 5 Ranking stage

Ranking scores the 100 candidates from retrieval and forwards the best 50 to re-ranking, within about 100ms. This section covers what the ranker predicts, how one network learns three signals, how it is trained, and how its outputs become one score.

**Builds on:** the funnel: ranking's job, budget and metric (See 1.3).

**How this section fits.** Section 1 split the work into three stages and gave ranking the job of precision (See 1.3.1). It also named the three signals the system learns from: click, watch time and engagement (See 1.2.1). Section 2 taught how one model learns several signals at once (See 2.3). Section 3 defined the ranker's three labels and when each one is final (See 3.2). Section 4 produced the 100 candidates (See 4). This section answers one question: how does the ranker order those 100 well enough to pick the best 50? Module 5.1 states the ranker's job and what it predicts. Module 5.2 decides how one model learns three signals, and how much each one counts in training. Module 5.3 describes the network, DCNv2 (See 5.3). Module 5.4 follows one training step from the inputs to the update (See 5.4). Module 5.5 turns the three predictions into one score and fits the stage into its time budget (See 5.5). Module 5.6 debugs the ranker (See 5.6). Re-ranking then selects 10 of the 50 (See 6). Section 7 measures the ranker offline and online (See 7), and section 8 runs it in production (See 8).

## 5.1 The ranking problem

Retrieval hands the ranker about 100 candidates. Retrieval chose them for recall, so they should contain the good videos, but their order means little. This module asks what the ranker does with them that retrieval could not do. It also asks what exactly the ranker predicts for each candidate. The module comes first in this section, because every later module serves this job. Topic 5.1.1 shows why a second, heavier model runs after retrieval, and why that model is judged on precision. Topic 5.1.2 shows why the ranker predicts three signals per candidate instead of one click label. The network that makes the predictions comes in module 5.3 (See 5.3).

### 5.1.1 The job: from recall to precision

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

Precision@10 is the share of the top 10 that the user engages with (See 1.3.1). In the example it rises from 1 / 10 = 10% before ranking to 6 / 10 = 60% after it. Six steps produce that change.

1. **Candidate generation merges five lists.** Each retrieval source fills its own quota of the 100 places (See 4.6.3). The two-tower model fills 35, content-based 25, item-CF 15, popularity 15 and social 10.
2. **The merged list has no shared score.** A two-tower dot product, a view count and a follow flag measure different things. So their scores cannot be compared, and nothing yet orders the 100. In the example, only 1 of the first 10 places holds a good video.
3. **The ranker loads features for every candidate.** For each user-video pair it reads about 300 features: 55 about the user, 235 about the video and 10 about the context (See 3.3.1). Context means time of day, device and position in the feed.
4. **DCNv2 scores all 100 in one forward pass.** The model reads the 100 rows of features as one batch (See 5.3.2). For each candidate it outputs three predictions: click, watch>30s and engagement (See 5.1.2).
5. **A blend turns the three predictions into one score** (See 5.5.1). The ranker sorts the 100 candidates by that score.
6. **The ranker forwards places 1 to 50 to re-ranking,** which selects the 10 that are served (See 1.3.2). Places 51 to 100 are dropped.

The figure shows both lists. The slider changes how many of the user's 8 good videos retrieval found.

<figure class="viz" id="viz-5-1-1-cut">
<div class="ctl"><label for="s511">Good videos among the 100 (of the user's 8)</label><input type="range" id="s511" min="0" max="8" step="1" value="6"><output id="o511"></output></div>
<svg viewBox="0 0 720 296" role="img" aria-label="Retrieval's 100 candidates in merge order, and the same 100 sorted by the ranker, with the good videos, a clickbait video, the top 10 and the cut at place 50 marked"></svg>
<figcaption>Illustration: one request. Magenta: good videos among the 100. Orange: a clickbait video that retrieval let in. Yellow: the top 10. The ranker's best Precision@10 is the number of good videos among the 100, divided by 10.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-5-1-1-cut'),svg=f.querySelector('svg'),r=f.querySelector('#s511'),o=f.querySelector('#o511');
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

The heavy model is affordable only on a short list. At 1ms per candidate, 100 candidates take 100ms. The same model on 3 billion videos would take about 35 days (See 1.1.1). So retrieval uses a model whose video side is computed in advance, once per video. User and video then meet only in a dot product, and context can enter only the user side (See 4.3.4). So a cross such as time of day x video category never gets an explicit term. The ranker scores only 100 pairs. So it can feed user, video and context features into one network that crosses them freely (See 5.3.1).

**Retrieval's two mistakes cost different amounts.** Retrieval can let in a weak video, or it can miss a good one (See 1.3.1). The ranker repairs the first mistake and not the second.

1. A weak video among the 100 gets its own three predictions. For a clickbait video, the watch head predicts a low P(watch>30s), so its blended score is low (See 3.2.1). The ranker sorts it below place 50, and it is dropped.
2. A good video outside the 100 has no features loaded and no score. No later stage can add it back.

So retrieval is tuned to include, and the ranker is tuned to order. Each stage optimizes its own objective: recall for retrieval, and precision of the order for ranking.

**The rule.** Two stages exist because the heavy model can only run on a few items. Retrieval scales to billions with simple embeddings, and it optimizes recall. Ranking scales to hundreds with deep features and their interactions, and it optimizes precision. Its budget of about 100ms per request allows the heavier model (See 5.5.5). Re-ranking after it is covered in section 6 (See 6), and the funnel as a whole in section 1 (See 1.3).

**What goes wrong.** Each stage fails when it is built for the other stage's goal.

- **A better ranker cannot raise the upper bound that retrieval sets.** In the example only 6 good videos are among the 100. So Precision@10 can never exceed 6 / 10 = 60%, however good the ranker is. In general, at 60% retrieval recall the system finds at most 60% of the good videos (See 9.3.2). So invest in retrieval recall first, and in ranking precision second.
- **A retriever trained like a ranker loses recall.** The two stages answer different questions. Retrieval asks "does this user like this type of content?" Ranking asks "among content the user likes, which is best?" (See 4.4.2). A retriever trained only on fine distinctions, such as a 5-minute against a 10-minute pasta video, starts to miss relevant videos. One example is a 7-minute salad video from a creator the user has never watched.

> KEY: Retrieval finds about 100 candidates that contain the good videos. The ranker re-scores all 100 with a heavy model, sorts them, and forwards the top 50. It can drop a weak candidate, but it cannot add a missed one.

**Same pattern elsewhere.** A job site has the same two stages. Its first stage finds about 100 openings for each job seeker, from vectors computed in advance. A feature such as the distance from the seeker's home to the job depends on both the seeker and the job. So it cannot go into a job vector (See 4.3.1). The second stage scores only those 100 seeker-job pairs, so it can read that feature. In general, a cheap stage with vectors computed in advance finds the candidates, and an expensive stage that reads each pair orders them.

#### Check yourself

1. Walk through what happens to retrieval's 100 candidates inside the ranker, up to the hand-off to re-ranking. In the example, why does Precision@10 rise from 10% to 60%, and why can it not rise further?
2. An online store's first stage returns 100 products for a shopper. Of the 10 products this shopper would buy, 4 are among them. A teammate proposes a ranker three times larger. What is the best Precision@10 the store can reach, and where should the effort go first?
3. Retrieval lets in a clickbait video and misses a good cooking video. What does the ranker do with each of them?

<details><summary>Answers</summary>

1. Candidate generation merged five lists by quota, so the 100 have no shared score. The ranker loads about 300 features for each user-video pair. DCNv2 scores all 100 in one forward pass and outputs three predictions per candidate. A blend turns them into one score, the ranker sorts by it, and it forwards places 1 to 50. Precision@10 rises because the 6 good videos move into the top 10, where the merged list had only 1. It cannot rise further, because only 6 of the 8 good videos are among the 100. So at most 6 of the top 10 can be good.
2. At most 4 / 10 = 40%. The ranker only orders the 100 products it receives, and only 4 good products are among them. A larger ranker can move those 4 to the top, but it cannot add the other 6. So the effort should go to the first stage's recall first. Its Recall@100 here is only 4 / 10 = 40%.
3. The clickbait video gets three predictions. Its P(watch>30s) is low, so its blended score is low, and the ranker sorts it below place 50, where it is dropped. The cooking video never reaches the ranker. It has no features loaded and no score, and no later stage can add it.

</details>

*Source: core 4.1 (The Job: Recall -> Precision); core 1.1 (1.3 Why Three Stages); core 3.2 (What Can Be Crossed Inside a Two-Tower Model); core 3.7 (Why Not: Retrieval and Ranking Need Different Negatives); core 6.4 (Two Designs, and "Weight" Means Something Different in Each); core 4.7 (Serving: Predictions to Rankings); core 6.3 (Latency Budget and Breakdown); core 7.2 (Key Dependency: Retrieval Quality Sets Ceiling); qa Q41; review R02 #7.*

### 5.1.2 Click, watch time and engagement

**The question.** What does the ranker predict for each candidate? And why three signals instead of one click label?

For each candidate the ranker predicts three things: P(click), P(watch>30s), and a probability for each engagement type. It predicts three because each signal alone optimizes the wrong thing.

> EXAMPLE: The ranker's predictions for one candidate. The numbers are the serving example of 5.5.1.
>
> | Head | Label it learned | Prediction | What the signal measures |
> |---|---|---|---|
> | Click | clicked or not | P(click) = 0.7 | interest: does the video look interesting? |
> | Watch | watched more than 30 seconds or not | P(watch>30s) = 0.6 | satisfaction: did the video deliver? |
> | Engagement | none, like, share or rewatch | 0.6, 0.2, 0.15 and 0.05 | platform activity and quality: does it lead to likes, shares and rewatches? |

The click and watch labels are binary. Watch time is measured in seconds, and it is trained as a yes or no label at 30 seconds (See 3.2.3). The engagement label has four classes, so its head outputs four probabilities that add up to 1. When one engagement number is needed, the blend reads P(any engagement) = 1 - P(none) = 0.4 (See 3.2.1).

Now train the ranker on each signal alone, and follow what rises to the top of its list.

1. **Click alone.** The model learns which videos get clicked. A shocking thumbnail gets clicks, and then the user leaves after a few seconds. So clickbait rises to the top. In the example of 1.2.1, the clickbait video gets 20 clicks per 100 views against 5 for the honest video. It gets one tenth of the honest video's watch time (See 1.2.1).
2. **Watch time alone.** Watch time is the best single primary metric. A misleading thumbnail can produce a click, but it does not produce 4 minutes of watching. So watch time measures satisfaction, and a click measures only curiosity. The failure of watch time is discovery. Users keep watching videos close to what they already watch, and they do not explore. So a model trained only on watch time keeps showing more of the same, and new kinds of videos do not reach the top. Its labels also arrive later: 5 to 30 minutes after the impression, against about 5 minutes for a click label.
3. **Engagement alone.** Likes, shares and rewatches are the strongest sign of value. But they occur on only 2-5% of views, and on 2% of training rows. So a batch of 256 training rows, the ranker's batch size, holds only about 5.12 engagement positives. That is too few to learn from alone. The labels also arrive an hour or more after the impression.

| Signal | Label | Measures | Label is collected after | Alone, it fails because |
|---|---|---|---|---|
| Click | binary | interest | about 5 minutes; the tap itself takes seconds | clickbait: users click, then leave |
| Watch time | binary: watch>30s | satisfaction | 5-30 minutes | it misses discovery: users do not explore |
| Engagement | 4 classes: none, like, share, rewatch | platform activity and quality | an hour or more | it is too rare: 2-5% of views |

> FIXED: Older notes gave the click label two delays: "seconds" in one file and "5 minutes" in another. Both describe the same label at different moments. The tap comes seconds after the impression, and the online pipeline treats click labels as collected after about 5 minutes (See 3.2.4).

**Together, the three cover each other's failures.** The watch head scores clickbait low, so clickbait cannot rise on clicks alone. The click label arrives first, so it gives the earliest sign of interest. The engagement head adds the rare, high-value actions. So the three together balance interest, satisfaction and platform health. Module 5.2 shows how one model learns all three.

**The rule.** The ranker predicts three signals per candidate, because each signal alone optimizes the wrong thing. Click measures interest, watch>30s measures satisfaction, and engagement measures platform activity and quality. Their labels arrive at different speeds: click first, watch time within 30 minutes, and engagement after an hour or more.

**What goes wrong.** Training on clicks alone drifts toward clickbait, and the click rate cannot show it. In one example, 100 impressions gave 8 clicks with 195 seconds of watch per click on a Monday. Two weeks later they gave 11 clicks with 150 seconds per click. CTR went up and watch time per click went down. So the alarm for clickbait reads watch time per click (See 3.2.6).

> KEY: For each candidate the ranker predicts P(click), P(watch>30s) and four engagement probabilities. Click alone promotes clickbait, watch time alone misses discovery, and engagement alone is too rare. So the ranker learns all three.

**Same pattern elsewhere.** An online store's ranker can predict click, add-to-cart and purchase (See 2.3.1). Click alone has the clickbait failure: products that get clicked and not bought rise to the top. Purchase is the most valuable signal and the rarest. In both examples, the fastest signal is the weakest sign of value, and the most valuable signal is the rarest. So a ranker predicts several signals and combines them.

#### Check yourself

1. Walk through what a ranker trained on each single signal puts at the top of its list. Then say how the other two signals cover that failure.
2. A news app can train on three signals: "opened the article", "read for more than 30 seconds" and "shared the article". Which signal plays the role of click, of watch time and of engagement? What does each one alone get wrong?
3. In a batch of 256 training rows, how many engagement positives does the ranker see? Why does that make engagement a poor signal to train on alone?

<details><summary>Answers</summary>

1. Click alone puts clickbait on top: a shocking thumbnail gets clicks, and the user leaves after a few seconds. The watch head scores those videos low, so with all three heads they do not rise. Watch time alone keeps showing videos close to what the user already watches, so new kinds of videos do not reach the top. Its labels also arrive 5 to 30 minutes late. The click label arrives first, about 5 minutes after the impression. Engagement alone has too few positives. With all three heads, the shared layers also learn from the click and watch labels of every row (See 5.2.1).
2. "Opened" plays the role of click. It is fast and common, and alone it promotes headlines that get opened but not read. "Read for more than 30 seconds" plays the role of watch>30s. It shows that the article delivered, but alone it keeps the reader on familiar topics, and it arrives later. "Shared" plays the role of engagement. It is the strongest sign of value, but it is too rare to train on alone.
3. Engagement is positive on 2% of training rows, so a batch of 256 holds about 256 x 0.02 = 5.12 positives. Each update sees too few positive examples to learn the pattern. The labels also arrive an hour or more after the impression.

</details>

*Source: core 4.1 (Three Engagement Signals); core 1.1 (1.2 Business Objectives and Metrics); core 2.1 (Note on the label rates); core 2.4 (Which Metric Is the Clickbait Canary); core 2.5 (Feedback Delay); qa Q4, Q5, Q42; review R02 #6, R02 #10.*

#### What to remember

- Retrieval returns about 100 candidates chosen for recall. Each source fills its own quota, so the merged list has no shared score.
- The ranker re-scores all 100 with DCNv2 in one forward pass, sorts them by one blended score, and forwards the top 50 to re-ranking.
- The ranker has about 100ms for 100 candidates, about 1ms each. The same model on 3 billion videos would take about 35 days.
- The ranker can drop a weak candidate that retrieval let in, and it cannot add one that retrieval missed. With 6 of 8 good videos retrieved, Precision@10 is at most 60%.
- For each candidate the ranker predicts P(click), P(watch>30s) and four engagement probabilities: none, like, share and rewatch.
- Click alone promotes clickbait, watch time alone misses discovery, and engagement alone is too rare (2-5% of views). Together they cover interest, satisfaction and platform health.
- The labels arrive at different speeds: click within about 5 minutes (the tap takes seconds), watch>30s in 5-30 minutes, engagement after an hour or more.

## 5.2 Objectives: how to combine the signals

Module 5.1 gave the ranker three signals to learn. This module decides how one training run learns them. The signals could become one label, three separate models, or one model with three heads. This system uses the third. The module comes after 5.1, because the choice depends on what each signal measures and how rare it is. Topic 5.2.1 follows one training row through the three heads. Topic 5.2.2 compares the alternatives, including learning-to-rank. Topic 5.2.3 sets how much each head counts in the training loss. Topic 5.2.4 shows what changes when a ranker has about a hundred heads. Section 2 taught the general mechanism of multi-task learning (See 2.3). This module applies it to the ranker.

**Builds on:** the three signals (See 1.2) and multi-task learning: designs, transfer and loss weights (See 2.3).

### 5.2.1 Multi-task learning: one model, three heads

**The question.** How does one model learn all three signals while keeping them separate?

One network computes a shared representation of each user-video pair. Three small heads read it, one per signal. Each head has its own label and its own loss, and the trainer adds the three losses with loss weights. So one update trains the shared layers on all three signals, and each head can still be measured on its own.

> EXAMPLE: Row A of 3.2.2. The user clicked, watched 240 seconds and liked the video. So its labels are click 1, watch>30s 1 and engagement like. Suppose the ranker predicts P(click) = 0.7, P(watch>30s) = 0.6, and 0.6, 0.2, 0.15 and 0.05 for none, like, share and rewatch.

The shapes are the same as in 2.3.1.

| Step | Input | Output |
|---|---|---|
| Features | one user-video pair | 300 numbers, a simplifying width (See 5.3.2) |
| Shared layers (DCNv2) | 300 numbers | 428 numbers |
| Click head, sigmoid | the 428 shared numbers | 1 number: P(click) |
| Watch head, sigmoid | the 428 shared numbers | 1 number: P(watch>30s) |
| Engagement head, softmax | the 428 shared numbers | 4 numbers that add up to 1 |
| Training loss | 3 predictions and 3 labels | 1 number |

One training step for row A has six steps.

1. **The shared layers** read the row's 300 numbers: its user, video and context features. They output 428 numbers, and all three heads read these same 428.
2. **The click head** turns them into P(click) = 0.7 with a sigmoid. Its loss is binary cross-entropy (BCE): -log of the probability that the head gave to the true label. The label is 1, so `L_click = -log(0.7) = 0.3567`.
3. **The watch head** outputs P(watch>30s) = 0.6. The row watched 240 seconds, so the label is 1 and `L_watch = -log(0.6) = 0.5108`. For a label of 0 the loss would be -log(1 - 0.6) = 0.9163.
4. **The engagement head** outputs four probabilities with a softmax. Its loss is softmax cross-entropy: -log of the true class's probability. The class is like, so `L_eng = -log(0.2) = 1.6094`.
5. **The trainer** multiplies each loss by its loss weight and adds the results. The total is 2.0 x 0.3567 + 3.3 x 0.5108 + 50.0 x 1.6094 = 0.713 + 1.686 + 80.470 = 82.87. The weights come from 5.2.3.
6. **Backpropagation** sends each head's gradient back through that head into the shared layers (See 2.1.1). The shared layers receive the sum of the three gradients. So one update changes the shared layers to serve all three signals.

Most of row A's loss comes from the engagement term. Row A is an engagement positive, and those rows carry weight 50. Only about 2 rows in 100 are engagement positives, so over a whole batch each head's positives count about the same (See 2.3.4). The weight multiplies the engagement loss of every row, including the rows labelled none.

The figure runs the same step for the five rows of 3.2.2.

<figure class="viz" id="viz-5-2-1-step">
<div class="ctl"><button type="button" data-r="0" aria-pressed="true">Row A</button><button type="button" data-r="1" aria-pressed="false">Row B</button><button type="button" data-r="2" aria-pressed="false">Row C</button><button type="button" data-r="3" aria-pressed="false">Row D</button><button type="button" data-r="4" aria-pressed="false">Row E</button></div>
<svg viewBox="0 0 720 330" role="img" aria-label="One training row through the shared layers and the three heads, with each head's prediction, label, loss and weighted loss, and the weighted total"></svg>
<figcaption>Illustration: the predictions stay at 0.7, 0.6 and [0.6, 0.2, 0.15, 0.05], so only the labels change between rows. Each head computes its own loss from its own label. Losses are rounded to four decimals, weighted losses to three, and the total to two.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-5-2-1-step'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const R=[['A','clicked, watched 240 s, liked',1,1,1],['B','clicked, watched 6 s',1,0,0],['C','did not click',0,0,0],['D','clicked, watched 45 s',1,1,0],['E','clicked, watched 20 s, shared',1,0,2]];
const CL=['none','like','share','rewatch'],PE=[0.6,0.2,0.15,0.05],PC=0.7,PW=0.6,WT=[2.0,3.3,50.0],YC=[62,150,238];
const r4=v=>Math.round(v*1e4)/1e4,r2=v=>Math.round(v*100)/100,f2=v=>v.toFixed(2),f4=v=>v.toFixed(4);
const tx=(x,y,s,a)=>{a=a||{};return `<text x="${x}" y="${y}" font-size="${a.fs||13}" fill="${a.c||'var(--ink)'}"${a.b?' font-weight="700"':''}${a.m?' text-anchor="'+a.m+'"':''}>${s}</text>`;};
const box=(x,y,w,h,l1,l2,l3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="var(--soft)" stroke="var(--ink)"/>`+tx(x+w/2,y+(l3?24:20),l1,{b:1,m:'middle'})+tx(x+w/2,y+(l3?42:38),l2,{c:'var(--mute)',m:'middle'})+(l3?tx(x+w/2,y+60,l3,{c:'var(--mute)',m:'middle'}):'');
const ar=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--mute)" stroke-width="1.5" marker-end="url(#arr-5-2-1)"/>`;
function draw(i){const[n,d,c,w,e]=R[i];
bs.forEach((b,j)=>b.setAttribute('aria-pressed',j===i?'true':'false'));
const L=[r4(-Math.log(c?PC:1-PC)),r4(-Math.log(w?PW:1-PW)),r4(-Math.log(PE[e]))],T=L.map((l,j)=>WT[j]*l),tot=r2(T[0]+T[1]+T[2]);
let s='<defs><marker id="arr-5-2-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>';
s+=tx(8,22,`Row ${n}: ${d}`,{b:1,fs:14});
s+=box(8,128,92,44,'Features','300 numbers')+ar(100,150,122,150);
s+=box(124,110,104,80,'Shared layers','DCNv2','428 numbers');
const HN=[['Click','sigmoid'],['Watch','sigmoid'],['Engagement','softmax']];
YC.forEach((y,j)=>{s+=ar(228,150,262,y)+box(264,y-24,104,48,HN[j][0],HN[j][1]);});
const P=[`P(click) = 0.70, label ${c}`,`P(watch&gt;30s) = 0.60, label ${w}`,`P = [0.60, 0.20, 0.15, 0.05], label ${CL[e]}`];
const LF=[c?'-log(0.70)':'-log(1 - 0.70)',w?'-log(0.60)':'-log(1 - 0.60)',`-log(${PE[e].toFixed(2)})`];
YC.forEach((y,j)=>{s+=tx(382,y-14,P[j])+tx(382,y+4,`loss = ${LF[j]} = ${f4(L[j])}`)+tx(382,y+22,`weighted: ${WT[j].toFixed(1)} x ${f4(L[j])} = ${T[j].toFixed(3)}`,{c:j===2?'var(--c2)':'var(--ink)'});});
s+=tx(8,300,`Weighted total for row ${n}: ${T[0].toFixed(3)} + ${T[1].toFixed(3)} + ${T[2].toFixed(3)} = ${f2(tot)}`,{b:1,fs:14});
s+=tx(8,322,'Backward, the three heads\' gradients add up in the shared layers.',{c:'var(--mute)'});
svg.innerHTML=s;}
bs.forEach((b,j)=>b.addEventListener('click',()=>draw(j)));draw(0);})();
</script>
</figure>

**What one model with three heads gives.** Three advantages follow from the shared layers and the separate heads.

1. **Per-signal visibility.** Each head is monitored on its own, so a conflict between signals shows early. CTR up with watch time per click down is the clickbait signal (See 3.2.6). The serving blend can also change without a retrain.
2. **Flexible weighting.** The training loss can up-weight the rare engagement head, so its few positives still count (See 5.2.3). A separate blend combines the heads at serving. It is configuration, so it changes without a retrain, and it is tuned by A/B test (See 5.5.4).
3. **Transfer.** The shared layers learn from all three labels of every row, and the engagement head reads those layers. The click label is positive on 50% of training rows and the watch label on 30%, against 2% for engagement. So the rare engagement head benefits from the click and watch signals.

**Each head gets its own metrics.** Every head is scored with AUC and log loss. AUC is the chance that the head scores a random positive row above a random negative one (See 7.4.2). Log loss is the average of -log of the probability the head gave to the true label. It reads the probability values, so it also detects a head whose probabilities are off (See 7.5.2). The engagement head has four outputs, so it is scored as a binary head. Its label is "any engagement", and its score is P(any engagement) = 1 - P(none).

> EXAMPLE: The engagement head on four rows.
>
> | Row | Engagement | P(none) | Score: 1 - P(none) | Binary label |
> |---|---|---|---|---|
> | 1 | like | 0.60 | 0.40 | 1 |
> | 2 | none | 0.95 | 0.05 | 0 |
> | 3 | share | 0.92 | 0.08 | 1 |
> | 4 | none | 0.90 | 0.10 | 0 |
>
> The 2 positives and 2 negatives form 4 pairs. In 3 pairs the positive has the higher score. Only row 3 against row 4 is in the wrong order: 0.08 against 0.10. So AUC = 3 / 4 = 0.75.

Per-head metrics are not enough. Every head can improve while the blended order gets worse. So the blended output needs its own metric, nDCG@10 (See 7.3.5).

**What it costs.** Multi-task learning adds two costs. The loss weights must be set and tuned (See 5.2.3). And a weight that is too high makes its head's loss oscillate (See 2.3.5).

**The rule.** The ranker is one shared network with three heads. The click head (sigmoid) predicts P(click). The watch head (sigmoid) predicts P(watch>30s). The engagement head (softmax) predicts P(none), P(like), P(share) and P(rewatch). The loss is `L = w_CTR x L_CTR + w_watch x L_watch + w_eng x L_eng`, with BCE, BCE and softmax cross-entropy. This system ships multi-task learning, because per-task metrics, flexible weights and early conflict detection outweigh the extra complexity.

**What goes wrong.** A team that tracks only one combined number cannot tell which signal failed. In the clickbait example of 5.1.2, CTR rose from 8% to 11% while watch time per click fell from 195 to 150 seconds. Only separate signals show that one number rose while the other fell.

> KEY: One shared network learns from all three labels, and three heads keep the signals separate. Each head has its own label, loss and metrics. The engagement head is scored on 1 - P(none).

**Same pattern elsewhere.** An online store's ranker can keep one head each for click, add-to-cart and purchase on one shared network (See 2.3.1). The rare purchase head then reads shared layers trained by the clicks and carts of every row. In general, a shared network with one head per step lets the rare step learn from the common steps. This works when the signals are steps toward one goal.

#### Check yourself

1. Walk through one training step for row B of 3.2.2: clicked, watched 6 seconds, no engagement. Use the predictions 0.7, 0.6 and [0.6, 0.2, 0.15, 0.05]. Give each head's loss and the weighted total. Which parts of the network does each loss update?
2. A store's ranker has heads for click, add-to-cart and purchase, and purchases are rare. How does the shared network help the purchase head? How would you score the purchase head offline?
3. After a retrain, the AUC of all three heads went up. Can the order the user sees still be worse? What would you check?

<details><summary>Answers</summary>

1. The click label is 1, so L_click = -log(0.7) = 0.3567. The watch label is 0, because 6 seconds is under 30, so L_watch = -log(1 - 0.6) = 0.9163. The engagement class is none, so L_eng = -log(0.6) = 0.5108. The weighted total is 2.0 x 0.3567 + 3.3 x 0.9163 + 50.0 x 0.5108 = 0.713 + 3.024 + 25.540 = 29.28. Each loss updates its own head. Through backpropagation all three gradients also reach the shared layers, where they add up.
2. The shared layers are trained by the click and add-to-cart labels of every row. The purchase head reads those layers, so it benefits from many more labelled rows than its own few purchases. Offline, it is scored like any binary head: AUC and log loss on its own purchase label.
3. Yes. The user sees the order of the blended score, and every head can improve while the blend gets worse. So check the blended output with its own metric, nDCG@10, next to each head's AUC and log loss.

</details>

*Source: core 4.2 (Architecture; Training; Per-signal metrics; Why Multi-Task?); core 4.1 (Approach 1: Multi-Task Learning; Production choice); core 4.7 (Serving: Predictions to Rankings); core 6.1 (Which Metrics You Would Actually Report; log loss); qa Q4, Q69; review R02 #6.*

### 5.2.2 Alternatives to multi-task heads

**The question.** What are the other ways to combine the three signals, and why are they not the default?

There are three alternatives: a composite label, separate models with a serving ensemble, and learning-to-rank. Each one gives up something that multi-task heads keep. Multi-task heads keep the ensemble's serving blend and add shared layers, so they are the default.

> EXAMPLE: The business decides that engagement should count more. Here is what each design must do.
>
> | Design | Where the three signals become one number | To give engagement more weight |
> |---|---|---|
> | Composite label | in the label pipeline, before training | write a new rule, relabel every row, retrain |
> | Learning-to-rank | before training, in one relevance value per video | redefine that value, relabel, retrain |
> | Separate models + ensemble | in the serving blend | raise the engagement blend weight, a config change |
> | Multi-task heads | in the serving blend | raise the engagement blend weight, a config change |

**1. Composite label.** The label pipeline turns the three signals into one bit before training (See 3.2.2).

```
positive = (click AND watch>30s) OR engagement
negative = every other row      # includes a click watched under 30 seconds with no engagement
```

One head with one BCE loss trains on that bit. The design has real advantages. It has one loss and one head, so it has fewer hyperparameters. And the label is fixed when the data is written. It also has three costs.

- It loses information. Three signals become one bit. So a click followed by an exit and a row with no click share the label 0.
- It is hard to debug. With one output, nobody can tell which signal is failing.
- It is hard to re-weight. Changing the balance after seeing results means a new rule, new labels and a retrain.

> FIXED: An older version of this rule defined the negative as "not clicked". That left one kind of row with no label: a click watched under 30 seconds with no engagement. The negative is every row that is not positive, so that row is a negative.

**2. Separate models with a serving ensemble.** Three independent binary classifiers train on click, watch>30s and engagement. At serving, a weighted sum combines their outputs.

```
score = 0.5 x P(click) + 0.3 x P(watch>30s) + 0.2 x (1 - P(no engagement))
```

Its advantages come from the blend. The blend weights can be A/B tested without retraining. Each signal is optimized on its own. And the weights can differ per user segment. Its costs come from the separate training. The three models share no representation. So they miss the relationships between the signals (See 2.3.2). They also have no way to enforce a trade-off between the signals during training. And serving costs more: each candidate needs three full forward passes, where multi-task heads need one pass through the shared layers, then three small heads.

**3. Learning-to-rank.** Learning-to-rank (LTR) trains the model on a ranking metric of the whole list, instead of on each video's labels. Two such metrics are nDCG and MRR (See 7.3.4). nDCG@10 is a score between 0 and 1. It is higher when the relevant videos are near the top of the 10. MRR is the average over users of 1 / (position of the first relevant video). A user whose first relevant video is in position 2 adds 1 / 2 = 0.5. LTR trains with one of two kinds of loss. A pairwise loss compares two videos for the same user, and it is lower when the better one scores higher. A listwise loss scores the whole ordered list at once.

Compare LTR with the ranker of 5.2.1. That ranker is pointwise: it scores each video on its own (See 1.3.2). LTR's advantage is that it optimizes the ranking objective directly. It has three costs.

- It is complex to implement, because a listwise loss is complex.
- It is hard to combine with several business signals. nDCG and MRR read one relevance value per video. So the three signals must become one value before training, as in the composite label.
- It is less interpretable. The model outputs one ranking score per video, with no P(click) or P(watch>30s) to read.

The figure puts the four designs side by side. Each magenta dot marks where the three signals become one number.

<figure class="viz" id="viz-5-2-2-merge">
<svg viewBox="0 0 720 360" role="img" aria-label="Four designs on one timeline of labels, training and serving, showing where the click, watch and engagement signals merge into one number in each design">
<defs><marker id="arr-5-2-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--ink)"/></marker></defs>
<g font-size="14" font-weight="700" fill="var(--mute)" text-anchor="middle"><text x="250" y="22">Labels</text><text x="410" y="22">Training</text><text x="570" y="22">Serving</text></g>
<g stroke-width="3"><line x1="150" y1="42" x2="170" y2="42" stroke="var(--c1)"/><line x1="232" y1="42" x2="252" y2="42" stroke="var(--c4)"/><line x1="338" y1="42" x2="358" y2="42" stroke="var(--c3)"/></g>
<circle cx="468" cy="42" r="6" fill="var(--c2)"/>
<g font-size="13" fill="var(--ink)"><text x="176" y="47">click</text><text x="258" y="47">watch&gt;30s</text><text x="364" y="47">engagement</text><text x="480" y="47">the signals become one number</text></g>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="8" y="89">Composite label</text><text x="8" y="165">Learning-to-rank</text><text x="8" y="241">Separate models</text><text x="8" y="317">Multi-task heads</text></g>
<rect x="380" y="294" width="60" height="36" rx="5" fill="var(--soft)" stroke="var(--ink)"/>
<g fill="none" stroke-width="2.5">
<path d="M150 74 H214 L250 84" stroke="var(--c1)"/><path d="M150 84 H250" stroke="var(--c4)"/><path d="M150 94 H214 L250 84" stroke="var(--c3)"/>
<path d="M150 150 H214 L250 160" stroke="var(--c1)"/><path d="M150 160 H250" stroke="var(--c4)"/><path d="M150 170 H214 L250 160" stroke="var(--c3)"/>
<path d="M150 224 H534 L570 236" stroke="var(--c1)"/><path d="M150 236 H570" stroke="var(--c4)"/><path d="M150 248 H534 L570 236" stroke="var(--c3)"/>
<path d="M150 300 H534 L570 312" stroke="var(--c1)"/><path d="M150 312 H570" stroke="var(--c4)"/><path d="M150 324 H534 L570 312" stroke="var(--c3)"/>
</g>
<g stroke="var(--ink)" stroke-width="3" marker-end="url(#arr-5-2-2)"><line x1="250" y1="84" x2="684" y2="84"/><line x1="250" y1="160" x2="684" y2="160"/><line x1="570" y1="236" x2="684" y2="236"/><line x1="570" y1="312" x2="684" y2="312"/></g>
<g fill="var(--panel)" stroke="var(--ink)"><rect x="380" y="72" width="60" height="24" rx="5"/><rect x="380" y="148" width="60" height="24" rx="5"/><rect x="380" y="219.5" width="60" height="9" rx="2"/><rect x="380" y="231.5" width="60" height="9" rx="2"/><rect x="380" y="243.5" width="60" height="9" rx="2"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="410" y="89">BCE</text><text x="410" y="165">nDCG</text></g>
<g fill="var(--c2)"><circle cx="250" cy="84" r="6"/><circle cx="250" cy="160" r="6"/><circle cx="570" cy="236" r="6"/><circle cx="570" cy="312" r="6"/></g>
<g font-size="13" fill="var(--mute)"><text x="8" y="118">Three signals become one bit in the label pipeline. To rebalance: new rule, relabel, retrain.</text><text x="8" y="194">Three signals become one relevance value per video. To rebalance: relabel, retrain.</text><text x="8" y="270">Three models that share nothing. To rebalance: edit the blend weights, with no retrain.</text><text x="8" y="348">One model with shared layers and three heads. To rebalance: edit the blend, with no retrain.</text></g>
</svg>
<figcaption>Each row is one design. In the composite label and learning-to-rank, the signals merge before training, so the balance is fixed in the labels. In the two lower rows they stay separate until the serving blend. The grey box in the last row is the shared layers that all three signals train.</figcaption>
</figure>

**Why multi-task heads are the default.** Multi-task heads keep the strength of the ensemble. Their three outputs are blended at serving, so the balance is configuration. They add the shared layers, so the signals help each other in training (See 5.2.1). The composite label and LTR fix the balance before training. The ensemble keeps the balance in configuration, but its models train apart. A simpler network, DeepFM, is also an alternative to DCNv2. That choice concerns the architecture, so it is covered with the network (See 5.3.9).

**The rule.** Multi-task heads are the default. They keep the ensemble's serving blend, which changes without a retrain, and they add the shared layers that the ensemble lacks. The composite label and learning-to-rank fix the balance between the signals before training, so changing it needs relabelling and a retrain.

**What goes wrong.** With a composite label, a clickbait drift has no metric of its own. In the example of 5.1.2, CTR rose from 8% to 11% while watch time per click fell from 195 to 150 seconds. A composite model reports one number, so it cannot show which signal changed. With separate models, the engagement model trains alone on its 2% positives. It gets no help from the click and watch labels of the same rows.

> KEY: Multi-task heads keep three labels, three metrics and a serving blend that changes without a retrain. The composite label and learning-to-rank fix the balance of the signals before training. The ensemble keeps the blend, but its three models share nothing.

**Same pattern elsewhere.** A job site has three signals: "applied", "shortlisted" and "hired". The site must first decide how much a shortlist counts against a hire. Only then can it write one relevance value per job and train LTR on nDCG. A multi-task ranker keeps one head per signal and sets the balance in its serving blend. In general, a design that merges the signals before training must retrain to change their balance.

#### Check yourself

1. For each of the four designs, say where the three signals become one number. Then walk through what the team must do when the business wants engagement to count more.
2. A music app ranks songs by "played", "played to the end" and "saved". A teammate proposes learning-to-rank on nDCG. What must the team decide before training? What can it no longer see on its dashboard?
3. The ensemble and the multi-task ranker blend the same three outputs at serving. Why does the multi-task engagement head learn better from the same data?

<details><summary>Answers</summary>

1. Composite label: in the label pipeline, where a rule makes one bit. The team writes a new rule, relabels every row and retrains. Learning-to-rank: before training, where the signals become one relevance value per video. The team redefines that value, relabels and retrains. Ensemble: in the serving blend. The team raises the engagement blend weight, which is a config change with no retrain. Multi-task heads: also in the serving blend, so the same config change works.
2. nDCG reads one relevance value per song. So the team must decide before training how much a save counts against a full play and a play. That decision is written into the labels. Changing it later means relabelling and retraining. The model outputs one ranking score per song, so the dashboard has no separate prediction for plays, full plays or saves.
3. The separate engagement model trains only on its own labels, which are positive on 2% of rows. The multi-task engagement head reads shared layers that the click and watch labels of every row also train. Those labels are positive on 50% and 30% of rows. The separate model never sees them.

</details>

*Source: core 4.1 (Approaches to Combining Signals; Production choice); core 4.4 (Strategy 1: Multi-Task; Strategy 2: Composite Label; Strategy 3: Learning-to-Rank; Strategy 4: A Simpler Architecture); core 2.4 (Multi-Task vs Composite Labels); core 7.1 (Learning-to-Rank); core 6.1 (nDCG; MRR); qa Q4, Q7, Q31, Q69; review R02 #6, R02 #25.*

### 5.2.3 Loss weights for three heads

**The question.** With three heads, how much should each head count in the training loss?

Each head's loss weight is one over its positive rate in the training set: 2.0 for click, 3.3 for watch>30s and 50.0 for engagement. So the rarest head gets the largest weight. The weights act only in training, so changing one needs a retrain.

> EXAMPLE: The three heads in one batch of 256 training rows, the ranker's batch size.
>
> | Head | Positive rate in the training set | Loss weight: 1 / rate | Positive rows per batch | Positives x weight |
> |---|---|---|---|---|
> | Click | 50% | 1 / 0.50 = 2.0 | 128 | 256 |
> | Watch>30s | 30% | 1 / 0.30 = 3.3 | 76.8 | 253.4 |
> | Engagement | 2% | 1 / 0.02 = 50.0 | 5.12 | 256 |
>
> The 50% is the click rate after negative downsampling. The product's real click rate is 8.5% (See 3.1.2).

The mechanism has three steps. Section 2 works them through in full (See 2.3.4).

1. **Equal weights leave engagement almost unlearned.** The batch has 128 click positives and 5.12 engagement positives. So the push toward click positives is 25 times the push toward engagement positives (See 2.3.2). Engagement positives are only about 2.4% of the positive rows.
2. **Inverse frequency evens out the push.** The trainer multiplies each head's loss by 1 / rate. So each head's positives count about 256 per batch, the size of the whole batch.
3. **A smaller engagement weight makes it worse.** Suppose the serving blend 0.5 / 0.3 / 0.2 were reused as loss weights. Click positives would count 0.5 x 128 = 64, and engagement positives 0.2 x 5.12 = 1.024. That is 62.5 times weaker, against 25 times with equal weights.

The 25x measures only the push toward the positive class. Each head's negatives add gradient too, so the total gradients of the heads do not differ by 25x.

**Where the weights act.** The loss weights are part of the training configuration of the weekly retrain. They decide what the model learns. So changing one needs a new training run. The new model then needs new calibrators, one per head, before its outputs can be blended (See 5.5.2).

**Retuning from the per-head losses.** Inverse frequency is the starting point. During training, the team watches each head's loss (See 2.3.5).

| What the per-head losses show | Cause | Action |
|---|---|---|
| one head's loss oscillates, the others are smooth | that head's weight is too high | lower it, for example 100 -> 50 -> 30 |
| every head's loss oscillates | the learning rate is too high | lower the learning rate |
| one head gets worse while the others improve | a conflict between the tasks (See 2.3.3) | switch to loss-weighting, where weight = current loss (See 2.3.4) |
| one head's loss stalls | its weight is too low | raise it, for example 30 -> 50 |

**Loss weights are not A/B tested.** A blend weight is a config value on one trained model. So a blend test with four arms needs one model, its three calibrators and four configs (See 5.5.4). A loss weight takes effect only in training. So a loss-weight test with four arms needs four trained models. Each model needs its own three calibrators, 12 in all. Because of that cost, loss weights are set from class balance, and the A/B test tunes the blend.

> FIXED: Older notes taught inverse-frequency task weights and pos_weight as two fixes for rare positives, without saying which one to use. Used together, they count an engagement positive about 50 x 49 = 2,450 times instead of about 50 (See 2.3.4). The running example uses the task weights 2.0 / 3.3 / 50.0 with no pos_weight. The alternative puts pos_weight inside each head (See 5.4.3) and keeps task weights that state priority only.

> WEAK: These three are easy to confuse: loss weights, calibration and blend weights. Loss weights (2.0 / 3.3 / 50.0) act in training and decide what the model learns. Calibration is a lookup after each head that maps its raw outputs to observed rates. It changes probability values and produces no weights. Blend weights (0.5 / 0.3 / 0.2) combine the calibrated outputs into one score. They come from business value and are picked by A/B test. The test is to ask what each step outputs: a trained model, corrected probabilities, or one score per video. Nothing computes the blend weights from the calibration.

The figure shows the three steps in the order a prediction passes through them.

<figure class="viz" id="viz-5-2-3-steps">
<svg viewBox="0 0 720 258" role="img" aria-label="Three separate steps: loss weights in training, calibration after each head, and blend weights at serving, with what each is set from, how it changes, and what it outputs">
<defs><marker id="arr-5-2-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g fill="var(--soft)" stroke="var(--ink)"><rect x="4" y="34" width="226" height="94" rx="8"/><rect x="247" y="34" width="226" height="94" rx="8"/><rect x="490" y="34" width="226" height="94" rx="8"/></g>
<g stroke="var(--mute)" stroke-width="2" marker-end="url(#arr-5-2-3)"><line x1="231" y1="81" x2="245" y2="81"/><line x1="474" y1="81" x2="488" y2="81"/></g>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="14" y="56">1. Loss weights</text><text x="257" y="56">2. Calibration</text><text x="500" y="56">3. Blend weights</text></g>
<g font-size="13" fill="var(--mute)"><text x="14" y="76">in training</text><text x="257" y="76">after each head</text><text x="500" y="76">at serving</text></g>
<g font-size="13" fill="var(--ink)"><text x="14" y="98">2.0 x L_click + 3.3 x L_watch</text><text x="14" y="117">+ 50.0 x L_eng</text><text x="257" y="98">maps raw outputs to real rates</text><text x="257" y="117">click head: 0.50 -&gt; 0.085</text><text x="500" y="98">0.5 x p_click + 0.3 x p_watch</text><text x="500" y="117">+ 0.2 x (1 - p_none)</text></g>
<g font-size="13" fill="var(--ink)"><text x="14" y="154">Set from: 1 / positive rate</text><text x="257" y="154">Fit on: held-out data</text><text x="500" y="154">Set from: business value</text>
<text x="14" y="176">Changed by: a retrain</text><text x="257" y="176">Refit: at every retrain</text><text x="500" y="176">Chosen by: A/B test, config</text>
<text x="14" y="198">Output: a trained model</text><text x="257" y="198">Output: probabilities</text><text x="500" y="198">Output: one score per video</text></g>
<g font-size="13" fill="var(--c2)"><text x="14" y="228">Calibration outputs no weights.</text><text x="14" y="248">The blend weights are chosen from business value and picked by A/B test.</text></g>
</svg>
<figcaption>The three steps act at three different times. Only the first one changes what the model learns. The calibration example is the click head, which outputs about 0.50 where the real click rate is about 0.085 (See 5.5.2).</figcaption>
</figure>

**The rule.** Set loss weights by inverse frequency at the training-set rates: 2.0, 3.3 and 50.0. Correct rare positives once, by these task weights or by pos_weight. Retune from the per-head losses, and retrain after every change. Keep the loss weights separate from the serving blend 0.5 / 0.3 / 0.2, which is chosen and tested on its own (See 5.5.3).

**What goes wrong.** Each broken rule has a number.

- Equal weights: the push toward engagement positives is 25 times weaker than toward click positives.
- The serving blend reused as loss weights: 62.5 times weaker.
- Task weights and pos_weight together: an engagement positive counts about 2,450 times.
- An engagement weight of 100: the engagement loss oscillates while the others stay smooth (See 2.3.5).
- A loss weight tested in four A/B arms: four trained models and 12 calibrators, where a blend test needs one model.

> KEY: Loss weights are one over the training-set positive rate: 2.0, 3.3 and 50.0. They decide what the model learns, act only in training, and need a retrain to change. The serving blend 0.5 / 0.3 / 0.2 is a different set with a different job.

#### Check yourself

1. A teammate changes the engagement loss weight from 50.0 to 30.0. Walk through every step that must run before users see the effect. What happens to the blend config?
2. A job site's ranker has an "applied" head, positive on 40% of training rows, and a "hired" head, positive on 0.5%. What inverse-frequency weights do they get? The team wants to compare three settings of the hired weight in an A/B test this week. What does that cost, compared with a blend test?
3. A teammate keeps the watch weight 3.3 and also sets the watch head's pos_weight to its default, negatives / positives. How many times does one watch positive count? What are the two correct configurations?

<details><summary>Answers</summary>

1. The weight is part of the training configuration, so a new training run is needed. After it, the team refits the three calibrators for the new model, one per head. Then it checks each head's AUC and log loss offline, and tests the new model online before rollout. The blend config does not change: 0.5 / 0.3 / 0.2 stays as it is. The loss weight changed what the model learns, and the blend only combines the model's outputs.
2. The weights are 1 / 0.40 = 2.5 for "applied" and 1 / 0.005 = 200 for "hired". Three arms with three loss weights need three trained models, each with its own two calibrators: 6 calibrators. A blend test with three arms runs on one trained model with its two calibrators. Only the config differs between its arms.
3. At 30% positives the default pos_weight is 70 / 30 = 2.33. With both, a watch positive counts 3.3 x 2.33 = 7.7 times instead of 3.3. The first correct configuration is the running example: task weights 2.0 / 3.3 / 50.0 and no pos_weight. The second puts pos_weight inside each head and uses task weights that state priority only.

</details>

*Source: core 4.2 (Training); core 1.4 (4.4 Task Weighting Strategies; Over-Weighting: the oscillation failure mode; 4.5 Resolving Conflicts and Tuning Weights; 4.7 Never A/B test loss weights); core 4.3 (Multi-Task Blend Weight Tuning); core 4.5 (Choosing the Blend Weights); core 4.7 (pos_weight); core 7.1 (Multi-Task Learning: Why Equal Weights Fail); qa Q32, Q36, Q37, Q46, Q49; review R01 #8, R02 #20; weakness 04 (Calibration vs blend weights).*

### 5.2.4 Multi-task weighting at many heads

**The question.** How does weighting change when a ranker has about a hundred heads instead of three?

Hand-set weights stop working at about a hundred heads. Four tools take over their jobs. Normalization makes the losses comparable, a few tiers set the priority, an automatic method can set per-head detail, and architecture handles conflict. Two cheap checks replace reading the loss curves.

The recipe of 5.2.3 breaks for three reasons (See 2.3.6).

1. A hundred weights cannot be set by hand or swept by A/B tests. A loss weight takes effect only in training, so every arm would need its own trained model.
2. A hundred loss curves cannot be read by eye.
3. A hundred heads form 100 x 99 / 2 = 4,950 pairs. So about 5,000 pairs of heads might conflict.

> FIXED: Earlier notes answered the weighting question only for three heads: set each weight by hand, then retune it by reading each head's loss curve. That recipe does not work at a hundred heads, for the three reasons above. Loss normalization, weight tiers, automatic methods and architecture take over instead.

**Step 1: make the losses comparable.** Heads in different units produce losses of very different size.

> EXAMPLE: Three heads, with the watch head predicting raw seconds with mean squared error (MSE). This system's watch head uses the watch>30s label instead.
>
> | Head | Loss | Value | Share of the total |
> |---|---|---|---|
> | Click | BCE | 0.31 | 0.2% |
> | Watch | MSE on raw seconds | 156 | 99.5% |
> | Engagement | CE | 0.49 | 0.3% |
> | Total | | 156.8 | 100% |

The watch head also gets almost all the gradient, because its gradient per row, 2 x (prediction - target), is in seconds, while a BCE push is at most 1 (See 5.4.4). That share comes from the units alone, and nobody chose it. The cheapest fix is loss normalization by running mean. It takes three steps.

1. The trainer keeps a running mean of each head's loss: its average over the last N batches. Here the running means are 0.30, 150 and 0.50.
2. At each step, the trainer divides each loss by its own running mean. That gives 0.31 / 0.30 = 1.03, 156 / 150 = 1.04 and 0.49 / 0.50 = 0.98.
3. So every head reads about 1, written O(1), and each gets about a third of the total.

Three details make it work.

- **Use a running mean.** Losses shrink during training. A divisor fixed at step 0 stops matching the losses: after a 10x drop, the heads are out of balance again.
- **Treat the running mean as a constant in backpropagation.** Otherwise the gradients also flow through the normalizer.
- **Read the new number correctly.** A normalized loss says whether the head is improving relative to its recent level. It no longer says how big the loss is. So a converged head still reads about 1 and keeps a full share of the gradient.

The figure shows the three cases. The third one fixes the divisors at the start values, and then the watch loss drops 10x.

<figure class="viz" id="viz-5-2-4-norm">
<div class="ctl"><button type="button" data-s="0" aria-pressed="true">Raw losses</button><button type="button" data-s="1" aria-pressed="false">Divided by running mean</button><button type="button" data-s="2" aria-pressed="false">Fixed divisor, after a 10x drop</button></div>
<svg viewBox="0 0 720 256" role="img" aria-label="Each head's loss and its share of the total loss, raw, divided by its running mean, and divided by a fixed divisor after the watch loss drops tenfold"></svg>
<figcaption>Illustration with the losses 0.31, 156 and 0.49. The bars show each head's share of the total loss. In the third case, the click and engagement losses have not changed.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-5-2-4-norm'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const H=['Click (BCE)','Watch (MSE, seconds)','Engagement (CE)'],C=['var(--c1)','var(--c2)','var(--c3)'],Y=[72,112,152];
const S=[{L:[0.31,156,0.49],LS:['0.31','156','0.49'],D:null},{L:[0.31,156,0.49],LS:['0.31','156','0.49'],D:[0.30,150,0.50],DS:['0.30','150','0.50']},{L:[0.31,15.6,0.49],LS:['0.31','15.6','0.49'],D:[0.31,156,0.49],DS:['0.31','156','0.49']}];
const tx=(x,y,s,a)=>{a=a||{};return `<text x="${x}" y="${y}" font-size="${a.fs||13}" fill="${a.c||'var(--ink)'}"${a.b?' font-weight="700"':''}${a.m?' text-anchor="'+a.m+'"':''}>${s}</text>`;};
function draw(i){const st=S[i];bs.forEach((b,j)=>b.setAttribute('aria-pressed',j===i?'true':'false'));
const U=st.L.map((l,j)=>st.D?l/st.D[j]:l),tot=U.reduce((a,b)=>a+b,0),sh=U.map(u=>100*u/tot);
let s=tx(8,40,'Head',{c:'var(--mute)',b:1})+tx(190,40,'Loss used in the total',{c:'var(--mute)',b:1})+tx(392,40,'Share',{c:'var(--mute)',b:1,m:'end'});
Y.forEach((y,j)=>{const v=st.D?`${st.LS[j]} / ${st.DS[j]} = ${U[j].toFixed(2)}`:st.LS[j];
s+=tx(8,y,H[j])+tx(190,y,v)+tx(392,y,sh[j].toFixed(1)+'%',{m:'end',b:1});
s+=`<rect x="404" y="${y-15}" width="300" height="22" fill="var(--soft)"/><rect x="404" y="${y-15}" width="${(3*sh[j]).toFixed(1)}" height="22" fill="${C[j]}"/>`;});
s+=tx(190,190,'Total: '+(tot>10?tot.toFixed(1):tot.toFixed(2)),{b:1});
const N=[[`The watch loss is in seconds squared, so it reads 156.`,`So the watch head gets ${sh[1].toFixed(1)}% of the total from its units alone.`],
[`Each loss is divided by its own running mean over recent batches.`,`Every head now reads about 1, and each gets about a third of the total.`],
[`The divisors stayed at the start values while the watch loss dropped from 156 to 15.6.`,`So watch falls to ${sh[1].toFixed(1)}% of the total. A running mean would follow the loss down.`]][i];
s+=tx(8,222,N[0],{c:'var(--mute)'})+tx(8,244,N[1],{c:'var(--mute)'});
svg.innerHTML=s;}
bs.forEach((b,j)=>b.addEventListener('click',()=>draw(j)));draw(0);})();
</script>
</figure>

**Weights still do jobs after normalization.** Before normalization, one weight did several jobs at once.

| Job a weight did | After normalization |
|---|---|
| fix the units | normalization does it |
| express priority | still set by hand |
| hold down auxiliary heads | still set by hand |
| damp a conflict | still set by hand |
| correct rare positives inside a head | a separate tool: pos_weight, or inverse frequency (See 5.2.3) |

A hand-set weight of 0.3 on the watch head used to mix two things. Part of it compensated for the units, and part of it stated intent. Nobody could tell the two parts apart. After normalization, the same 0.3 means one thing: this head matters 30% as much. This 0.3 is an illustration, and it is unrelated to the 0.3 watch weight of the serving blend. Normalization also leaves two problems alone. It does not fix class imbalance inside a head, and it does not fix two heads that pull the shared layers in opposite directions.

**Step 2: set weights by tier.** After normalization, the choice is three or four tier values instead of a hundred weights. Each head gets a tier by its role.

| Tier | Role | Weight |
|---|---|---|
| Primary | feeds the serving score | 1.0 |
| Secondary | business-relevant, but not in the score | 0.3 |
| Auxiliary | exists only to help the shared layers | 0.1 |
| Probation | new, or suspected of conflicting | 0.05 |

The test for the tier is one question: does this head's output reach the user? Typically 5 to 10 heads are primary, and the rest are auxiliary. In this system all three heads feed the serving blend, so all three would be primary. An automatic method can then set per-head detail on top of the tier value. So a person sets the intent, and the method sets the detail. A second option clusters the heads into 5 to 10 groups, by label frequency, label correlation or business meaning. The team then tunes one weight per group.

**Step 3: an automatic method, chosen with care.** Two methods set the weights from the losses, and they read the losses in opposite ways.

*Uncertainty weighting* (Kendall et al., CVPR 2018) learns one number s_i per head.

```
L_total = sum_i [ exp(-s_i) * L_i + s_i ]
```

The weight is exp(-s_i). The `+ s_i` term is a guard: lowering a weight raises it, so the optimizer cannot set every weight to zero. At the optimum, each weight equals 1 / L_i, so every weighted loss ends at 1.

```
click        L = 0.30   ->  weight 3.33
watch        L = 0.50   ->  weight 2.00
engagement   L = 2.00   ->  weight 0.50     # hard to predict, so less weight
```

So uncertainty weighting lowers the weight of a head it cannot predict.

*DWA, Dynamic Weight Average* (Liu et al., CVPR 2019), reads the rate of change instead of the size.

```
r_i = L_i(now) / L_i(before)       # near 1.0: barely improving
w_i = K * softmax(r_i / T)         # K = number of heads
```

The softmax turns the ratios into shares that add up to 1 (See 2.1.2), and K scales the shares so the weights average 1.

```
K = 3, T = 2
click        0.50 -> 0.40   r = 0.80   weight 0.94    # improving fast
watch        0.60 -> 0.57   r = 0.95   weight 1.02    # slow
engagement   0.90 -> 0.89   r = 0.99   weight 1.04    # stuck
```

A large T pushes every weight toward 1, and a small T makes the differences larger. So DWA raises the weight of the heads that make the least progress. The figure applies both methods to the same three heads.

<figure class="viz" id="viz-5-2-4-auto">
<div class="ctl"><label for="t524">DWA temperature T</label><input type="range" id="t524" min="0" max="5" step="1" value="3"><output id="ot524"></output></div>
<svg viewBox="0 0 720 286" role="img" aria-label="Weights that uncertainty weighting and DWA give to the click, watch and engagement heads, for losses 0.50 to 0.40, 0.60 to 0.57 and 0.90 to 0.89, at the chosen DWA temperature"></svg>
<figcaption>Both rules applied to the heads of the DWA example: losses 0.50 -> 0.40, 0.60 -> 0.57 and 0.90 -> 0.89. Uncertainty weighting gives the largest weight to the smallest loss (click). DWA gives it to the head that improved least (engagement). A small T spreads DWA's weights apart, and a large T brings them all close to 1.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-5-2-4-auto'),svg=f.querySelector('svg'),r=f.querySelector('#t524'),o=f.querySelector('#ot524');
const TS=[0.25,0.5,1,2,5,10],B4=[0.50,0.60,0.90],NW=[0.40,0.57,0.89],H=['click','watch','engagement'],C=['var(--c1)','var(--c4)','var(--c3)'],BY=236,SC=56;
const tx=(x,y,s,a)=>{a=a||{};return `<text x="${x}" y="${y}" font-size="${a.fs||13}" fill="${a.c||'var(--ink)'}"${a.b?' font-weight="700"':''}${a.m?' text-anchor="'+a.m+'"':''}>${s}</text>`;};
function panel(x0,w,sub){let s='';w.forEach((v,j)=>{const cx=x0+70+j*96,h=v*SC;
s+=`<rect x="${cx-24}" y="${(BY-h).toFixed(1)}" width="48" height="${h.toFixed(1)}" fill="${C[j]}"/>`+tx(cx,(BY-h-6).toFixed(1),v.toFixed(2),{m:'middle',b:1})+tx(cx,BY+18,H[j],{m:'middle'})+tx(cx,BY+38,sub[j],{m:'middle',c:'var(--mute)'});});
s+=`<line x1="${x0+10}" y1="${BY-SC}" x2="${x0+316}" y2="${BY-SC}" stroke="var(--mute)" stroke-dasharray="4 3"/>`+tx(x0+322,BY-SC+4,'1.0',{c:'var(--mute)'});
s+=`<line x1="${x0+10}" y1="${BY}" x2="${x0+330}" y2="${BY}" stroke="var(--ink)"/>`;return s;}
function draw(){const T=TS[+r.value];o.textContent=T;
const uw=NW.map(l=>1/l),rr=NW.map((l,j)=>l/B4[j]),e=rr.map(x=>Math.exp(x/T)),z=e.reduce((a,b)=>a+b,0),dw=e.map(x=>3*x/z);
let s=tx(8,20,'Uncertainty weighting',{b:1,fs:14})+tx(8,40,'settled weight = 1 / L_now',{c:'var(--mute)'});
s+=tx(372,20,`DWA at T = ${T}`,{b:1,fs:14})+tx(372,40,'w = 3 x softmax(r / T), r = L_now / L_before',{c:'var(--mute)'});
s+=`<line x1="360" y1="8" x2="360" y2="280" stroke="var(--line)"/>`;
s+=panel(0,uw,NW.map(l=>'L = '+l.toFixed(2)))+panel(364,dw,rr.map(x=>'r = '+x.toFixed(2)));
svg.innerHTML=s;}
r.addEventListener('input',draw);draw();})();
</script>
</figure>

**The two methods make opposite calls on a stuck head.**

| A head whose labels are mostly noise, so it never improves | Result |
|---|---|
| Uncertainty weighting | the loss stays high, so the weight goes down: correct |
| DWA | the ratio stays near 1.0, so the weight goes up: wrong |

Uncertainty weighting fails on the opposite case. A converged head has a small loss, so 1 / L keeps its weight high. DWA cannot tell a head that is stuck because the task is hard from one that is stuck because nothing is left to learn. At a hundred heads, some heads almost certainly have labels that are mostly noise. That favors uncertainty weighting.

Two more methods act on the gradients. GradNorm (Chen et al., ICML 2018) balances how fast the heads train, using each head's gradient norm at the shared layer. A gradient norm is the size of the gradient. PCGrad (Yu et al., 2020) removes the part of one head's gradient that conflicts with another head's gradient. Both need each head's gradient at the shared layer, so both are expensive at 100 heads. The costs compare as follows.

| Method | Extra cost at 100 heads |
|---|---|
| DWA | two stored loss values per head; no extra parameters and no extra backward passes, so the cheapest |
| Uncertainty weighting | 100 learned numbers |
| GradNorm | per-head gradient norms at the shared layer |
| PCGrad | per-head gradients, plus about 10,000 pairwise comparisons |

Random loss weighting (Lin et al., 2021) draws the weights at random at each step, and it is a strong baseline. So benchmark any method against it before trusting a gain. Note also the direction of uncertainty weighting. The loss-weighting strategy of section 2 sets weight = loss. Uncertainty weighting sets weight = 1 / loss, the opposite direction, with a learned guard (See 2.3.4, 2.3.6).

**Step 4: use architecture for conflict.** A weight only decides which task's gradient is the larger part of each update to the shared layers. So a weight can fix a difference in scale, and it cannot fix a conflict. Routing sends conflicting tasks to different parameters, so they no longer update the same ones.

- **MMoE** (Ma et al., KDD 2018) has several expert networks and one gate per task. A gate is a small layer that sets how much its task reads from each expert. Conflicting tasks are routed to different experts, so they stop updating the same parameters.
- **PLE** (Tang et al., RecSys 2020) separates shared experts from task-specific experts. It was built because MMoE still shows a seesaw with many tasks: one task improves while another gets worse.
- **PCGrad** is the gradient method above.

**Detecting negative transfer without reading curves.** Two checks replace the hundred curves.

1. Train a single-task baseline for each head once. Then flag any head whose multi-task AUC is below its own single-task baseline.
2. A cheaper proxy is the cosine similarity between two heads' gradients at the shared layer (See 2.3.3). A negative value means the two heads pull the shared layer in opposite directions.

The business trade-off between the heads stays in the serving blend. It is configuration and needs no retrain (See 5.5.3).

**The rule.** At about a hundred heads, give each job of the old weight its own tool. Normalize each loss by its running mean, and set priority by tier. Trust an automatic method only after it beats random weights. Use architecture for conflicts, because a weight fixes scale and does not fix conflict.

**What goes wrong.** Each skipped step has a visible failure.

- Raw losses in mixed units: one MSE head in seconds takes 99.5% of the total.
- A divisor fixed at step 0: after the watch loss drops 10x, watch falls to 4.8% of the total in the figure's illustration.
- DWA on a head with noise labels: the head that can never improve gets the largest weight.
- An automatic method that does not beat random loss weighting: its gain is not shown.

> KEY: At a hundred heads, normalization fixes the units, tiers set priority, an automatic method can set per-head detail, and architecture handles conflict. Two checks replace the curves: a single-task baseline per head, and the gradient cosine between heads.

#### Check yourself

1. Walk through loss normalization for the losses 0.31, 156 and 0.49, with running means 0.30, 150 and 0.50. Why must the divisor be a running mean, and why is it held constant in backpropagation?
2. A store's ranker has 60 heads. One head predicts a label that turns out to be mostly noise. The team uses DWA. What happens to that head's weight? What would uncertainty weighting do instead?
3. After normalization, a teammate removes all weights, because "every head now reads about 1". What jobs did the weights still do, and what should replace them?

<details><summary>Answers</summary>

1. The trainer divides each loss by its own running mean. That gives 0.31 / 0.30 = 1.03, 156 / 150 = 1.04 and 0.49 / 0.50 = 0.98. Before, the watch head was 99.5% of the total. Now each head is about a third. The divisor must follow the loss, because losses shrink during training. A divisor fixed at step 0 stops matching the losses after a 10x drop, and the heads are out of balance again. The running mean is held constant in backpropagation, so no gradient flows through the normalizer.
2. The noise head never improves, so its ratio L_now / L_before stays near 1.0. DWA gives the largest weights to the heads with the highest ratios, so it raises this head's weight. That is wrong, because the head has nothing to learn. Uncertainty weighting sets the weight to about 1 / L. The noise head's loss stays high, so its weight goes down, which is correct.
3. The weights still expressed priority, held down auxiliary heads and damped conflicts. Normalization only fixed the units. A few tiers replace the individual weights: primary 1.0 for the heads that feed the serving score, secondary 0.3, auxiliary 0.1 and probation 0.05. Conflicts between heads need architecture, such as MMoE or PLE.

</details>

*Source: core 1.4 (4.7 Multi-Task Weighting at Scale (Many Heads)); review R02 #16, #17, #18.*

#### What to remember

- The ranker is one shared network with three heads: click (sigmoid), watch>30s (sigmoid) and engagement (softmax over none, like, share and rewatch). The losses are BCE, BCE and softmax cross-entropy.
- Each head is scored with AUC and log loss, and the engagement head on 1 - P(none). The blended output needs its own metric, nDCG@10.
- Multi-task heads keep the ensemble's serving blend and add shared layers, so the rare engagement head learns from every row's click and watch labels. The composite label and learning-to-rank fix the balance of the signals before training.
- Loss weights are 1 / training-set positive rate: 2.0, 3.3 and 50.0. With equal weights the push toward engagement positives is 25 times weaker than toward click positives. With 0.5 / 0.3 / 0.2 it is 62.5 times weaker.
- Loss weights need a retrain, so they are not A/B tested. The serving blend 0.5 / 0.3 / 0.2 is config, and it is. Calibration produces no weights.
- Correct rare positives once, by task weights or by pos_weight. Both together count an engagement positive about 2,450 times.
- At about a hundred heads there are 4,950 pairs of heads. Normalize each loss by its running mean, and set weights by tier: 1.0 / 0.3 / 0.1 / 0.05. Use architecture such as MMoE or PLE for conflicts.
- Uncertainty weighting turns a noise head down, because its weight is about 1 / L. DWA turns it up, because its ratio stays near 1. Benchmark any method against random loss weighting.
