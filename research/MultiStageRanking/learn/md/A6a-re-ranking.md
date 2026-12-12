# A6 Modeling: re-ranking

Ranking scores each candidate on its own, so it cannot see a problem that exists only in the whole list. This section explains the stage that selects and orders the 10 served videos, and how its effect is measured, tuned and debugged.

**How this section fits.** A1 set up the three-stage funnel and showed why ranking forwards 50 candidates and not 10 (See A1.3.3). A5 built the ranking model. It scores each (user, video) pair, blends three predictions into one ranking score, and forwards its top 50 (See A5.5.1). This section covers the stage that turns those 50 into the 10 served videos. Module A6.1 explains why a separate stage is needed at all. Module A6.2 describes what the stage does: it selects 10 of the 50, then orders them. Module A6.3 teaches the algorithm the stage runs, called MMR. Module A6.4 defines the three diversity metrics that report the stage's effect. Module A6.5 reads the A/B test and tunes MMR's one parameter, alpha. Module A6.6 separates rules that must hold in every slate from preferences that only shift averages. Module A6.7 debugs the stage when diversity does not change, or when a tuned setting stops working. Module A6.8 finds the same problem in search, jobs, e-commerce and RAG. Later sections use two results from here. A7 sorts metrics by whether they read the scores, the order or only the set (See A7.3.1). A8 fits the stage's 10ms into the 300ms request (See A8.1.2).

## A6.1 Why a re-ranking stage exists

Ranking already sorts the candidates by a score that predicts how the user will respond to each video (See A5.5.1). So why add another stage before the user sees the list? This module answers that question. It follows the ranking section, because the answer depends on how ranking computes a score: one video at a time. Topic A6.1.1 places the stage in the funnel, with its input, its output and its time budget. Topic A6.1.2 names the jobs that exist only for a whole list, such as diversity and ad counts. It shows why a scorer that reads one video at a time cannot do them. Topic A6.1.3 tests the three obvious fixes inside ranking: more layers, better labels and a diversity feature.

### A6.1.1 Where the stage sits


**The question.** What does re-ranking receive, what does it return, and how much time does it get?

Re-ranking receives ranking's top 50 candidates, each with its ranking score. It returns the 10 videos the user sees, chosen and put in order. It gets 10ms, the smallest time budget of the three stages.

> EXAMPLE: One request through the funnel.
>
> | Stage | Receives | Returns | Time budget |
> |---|---|---|---|
> | Retrieval | the catalog of 3 billion videos | about 100 candidates | 50ms |
> | Ranking | the 100 candidates | its top 50, in score order | 100ms |
> | Re-ranking | the 50, with their ranking scores | the 10 served, chosen and ordered | 10ms |
>
> The top five of the 50 are Video_A 0.92, Video_B 0.91, Video_C 0.88, Video_D 0.87 and Video_E 0.85.

Each time budget is the most time the stage may take (See A8.1.2). Re-ranking gets the least time and the smallest input. It also acts last: after re-ranking, the list goes to the user's screen. So re-ranking is the only stage that can enforce a rule about the list as a whole. A slate is the list of 10 videos served together. A rule about the whole slate is called a set-level constraint. One example is "exactly 1 ad in the 10 served".

The two stages run very different machinery. Ranking runs DCNv2, a large model learned from data (See A5.3.3). Re-ranking runs greedy MMR, a short loop with hand-tuned parameters. MMR stands for Maximal Marginal Relevance, a method from Carbonell and Goldstein (SIGIR 1998). Greedy means that it fills the slots one at a time and never goes back to change an earlier pick. For each slot, MMR prefers a candidate with a high ranking score and low similarity to the picks so far (See A6.3.1).

Similarity here means the cosine similarity of two video embeddings. An embedding is a list of 64 numbers that represents one video. Cosine similarity compares the directions of two such lists, and it is at most 1 (See A4.6.1). Video_A and Video_B share a creator and a category, and their similarity is 0.95.

The mechanism, step by step, for one request:

1. Retrieval returns about 100 candidates within its 50ms budget (See A4.1.2).
2. The ranking model scores each of the 100 candidates. Serving blends the model's three predictions into one ranking score per video (See A5.5.1).
3. Ranking sorts the 100 scores and forwards the top 50, with their scores, to re-ranking.
4. MMR fills slot 1 with the highest score, Video_A at 0.92. No video is picked yet, so similarity plays no part.
5. For slot 2, MMR compares every remaining candidate with Video_A. Video_B scores 0.91, but its similarity to Video_A is 0.95. So MMR picks Video_C, a comedy video at 0.88 (See A6.3.2).
6. For slot 3, MMR compares the remaining candidates with Video_A and Video_C. It picks Video_E, a music video at 0.85.
7. The same loop fills slots 4 to 10. Re-ranking returns the 10 in order, and the app shows them.

The figure shows the hand-off from ranking to re-ranking for this request.

<figure class="viz" id="viz-A6-1-1-handoff">
<svg viewBox="0 0 720 276" role="img" aria-label="Ranking hands its top 50 in score order to re-ranking, which reads all 50 at once and fills 10 slots in order. Slots 1 to 3 take ranks 1, 3 and 5, and ranks 2 and 4 stay out of them">
<defs><marker id="arr-6-1-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">Ranking's top 50, in score order</text>
<text x="480" y="20" font-size="14" font-weight="700" fill="var(--ink)">Served: 10 slots, in order</text>
<rect x="8" y="32" width="22" height="22" rx="3" fill="var(--c2)" fill-opacity="0.25" stroke="var(--c2)" stroke-width="1.5"/>
<text x="19" y="48" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">A</text>
<rect x="33" y="32" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--c3)" stroke-width="2"/>
<text x="44" y="48" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">B</text>
<rect x="58" y="32" width="22" height="22" rx="3" fill="var(--c2)" fill-opacity="0.25" stroke="var(--c2)" stroke-width="1.5"/>
<text x="69" y="48" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">C</text>
<rect x="83" y="32" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--c3)" stroke-width="2"/>
<text x="94" y="48" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">D</text>
<rect x="108" y="32" width="22" height="22" rx="3" fill="var(--c2)" fill-opacity="0.25" stroke="var(--c2)" stroke-width="1.5"/>
<text x="119" y="48" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">E</text>
<rect x="133" y="32" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="158" y="32" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="183" y="32" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="208" y="32" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="233" y="32" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="8" y="57" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="33" y="57" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="58" y="57" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="83" y="57" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="108" y="57" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="133" y="57" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="158" y="57" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="183" y="57" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="208" y="57" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="233" y="57" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="8" y="82" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="33" y="82" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="58" y="82" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="83" y="82" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="108" y="82" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="133" y="82" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="158" y="82" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="183" y="82" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="208" y="82" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="233" y="82" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="8" y="107" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="33" y="107" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="58" y="107" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="83" y="107" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="108" y="107" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="133" y="107" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="158" y="107" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="183" y="107" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="208" y="107" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="233" y="107" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="8" y="132" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="33" y="132" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="58" y="132" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="83" y="132" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="108" y="132" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="133" y="132" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="158" y="132" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="183" y="132" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="208" y="132" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<rect x="233" y="132" width="22" height="22" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<text x="8" y="172" font-size="13" fill="var(--mute)">rank 1 is top left, rank 50 bottom right</text>
<rect x="8" y="182" width="247" height="24" rx="3" fill="none" stroke="var(--mute)" stroke-dasharray="5 4"/>
<text x="131.5" y="199" text-anchor="middle" font-size="13" fill="var(--mute)">ranks 51 to 100: not forwarded</text>
<rect x="8" y="221" width="14" height="14" rx="2" fill="var(--c2)" fill-opacity="0.25" stroke="var(--c2)" stroke-width="1.5"/>
<text x="30" y="233" font-size="13" fill="var(--ink)">in slots 1 to 3</text>
<rect x="8" y="245" width="14" height="14" rx="2" fill="var(--soft)" stroke="var(--c3)" stroke-width="2"/>
<text x="30" y="257" font-size="13" fill="var(--ink)">out of slots 1 to 3: similar to Video_A</text>
<rect x="296" y="42" width="144" height="100" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="368" y="66" text-anchor="middle" font-size="14" font-weight="700" fill="var(--c1)">re-ranking</text>
<text x="368" y="88" text-anchor="middle" font-size="13" fill="var(--ink)">greedy MMR</text>
<text x="368" y="108" text-anchor="middle" font-size="13" fill="var(--ink)">reads all 50</text>
<text x="368" y="128" text-anchor="middle" font-size="13" fill="var(--ink)">about 10ms</text>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-6-1-1)"><path d="M262 92 H290"/><path d="M446 92 H474"/></g>
<rect x="480" y="32" width="232" height="20" rx="3" fill="var(--c2)" fill-opacity="0.25" stroke="var(--c2)" stroke-width="1.5"/>
<text x="490" y="47" font-size="13" fill="var(--ink)">slot 1: Video_A (rank 1, 0.92)</text>
<rect x="480" y="56" width="232" height="20" rx="3" fill="var(--c2)" fill-opacity="0.25" stroke="var(--c2)" stroke-width="1.5"/>
<text x="490" y="71" font-size="13" fill="var(--ink)">slot 2: Video_C (rank 3, 0.88)</text>
<rect x="480" y="80" width="232" height="20" rx="3" fill="var(--c2)" fill-opacity="0.25" stroke="var(--c2)" stroke-width="1.5"/>
<text x="490" y="95" font-size="13" fill="var(--ink)">slot 3: Video_E (rank 5, 0.85)</text>
<rect x="480" y="104" width="232" height="20" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<text x="490" y="119" font-size="13" fill="var(--mute)">slot 4</text>
<rect x="480" y="128" width="232" height="20" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<text x="490" y="143" font-size="13" fill="var(--mute)">slot 5</text>
<rect x="480" y="152" width="232" height="20" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<text x="490" y="167" font-size="13" fill="var(--mute)">slot 6</text>
<rect x="480" y="176" width="232" height="20" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<text x="490" y="191" font-size="13" fill="var(--mute)">slot 7</text>
<rect x="480" y="200" width="232" height="20" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<text x="490" y="215" font-size="13" fill="var(--mute)">slot 8</text>
<rect x="480" y="224" width="232" height="20" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<text x="490" y="239" font-size="13" fill="var(--mute)">slot 9</text>
<rect x="480" y="248" width="232" height="20" rx="3" fill="var(--soft)" stroke="var(--line)"/>
<text x="490" y="263" font-size="13" fill="var(--mute)">slot 10</text>
</svg>
<figcaption>Ranking forwards its top 50 in score order, and ranks 51 to 100 stay behind. Re-ranking reads all 50 and fills the slots in turn. Slots 1 to 3 take ranks 1, 3 and 5. Ranks 2 and 4 are similar to Video_A, so they are not in slots 1 to 3.</figcaption>
</figure>

**The rule.** Re-ranking is the last stage before a person sees the list. So re-ranking alone can enforce anything about the list as a whole. Its goal also differs from ranking's goal. Ranking puts the highest ranking scores first. Re-ranking gives up some ranking score to meet constraints on the list.

The example shows the score given up, slot by slot. Score order would put Video_B (0.91) in slot 2 and Video_C (0.88) in slot 3. Re-ranking puts Video_C (0.88) in slot 2 and Video_E (0.85) in slot 3. So slots 2 and 3 each give up 0.03 of ranking score. In return, the first three videos come from 3 categories and 3 creators. Score order gives only 2 categories and 2 creators.

**What goes wrong without the stage.** An A/B test measured this trade on real users. An A/B test splits users at random into two groups. Each group gets a different version of the system (See A7.8). The control group got ranking's top 10 directly. The treatment group got MMR's selection of 10 from the 50. Category entropy is a diversity score that is higher when the videos spread more evenly over categories (See A6.4.2). Creator diversity is the number of distinct creators in the slate, divided by 10 (See A6.4.4). CTR, the click-through rate, is the share of shown videos that get clicked.

| Metric | Control: ranking's top 10 | Treatment: MMR selects 10 of 50 |
|---|---|---|
| Category entropy | 0.64 | 0.95 |
| Creator diversity | 40% | 60% |
| CTR | 8.5% | 8.3%, which is 2.4% lower |
| Watch time | 195s | 202s, which is 3.6% higher |

Without the stage, the slates stay at the control values: less varied by category and by creator. With the stage, users clicked a little less and watched longer (See A6.5.1). The CTR drop is the price of the videos that re-ranking swapped out.

> KEY: Re-ranking receives 50 scored candidates and returns 10 in order, within 10ms. It acts last, so only re-ranking can enforce a rule about the whole list. To meet such a rule, it gives up some ranking score.

**Same pattern elsewhere.** A job site's ranker scores each opening for a job seeker on its own. A product rule says "at most 2 openings per employer" on a page of 10. That rule is a count over the page, so only a final stage that reads the page can enforce it. A search engine has the same need. Ten results can all cover one reading of an ambiguous query, and each one still scores well. The general principle: a system that scores items one at a time needs a last stage that reads the whole list.

#### Check yourself

1. Walk one request from ranking's output to the user's screen. Say what re-ranking receives, how it fills slots 1 to 3 of the example, and what it returns.
2. A job site allows at most 2 openings per employer on each page of 10. Which stage of a three-stage funnel can enforce this rule? What must that stage receive as input?
3. How much ranking score does re-ranking give up in slots 2 and 3 of the example? What does the slate get in return? What price did the A/B test show for real users?

<details><summary>Answers</summary>

1. Ranking forwards its top 50 candidates with their ranking scores. MMR fills slot 1 with the highest score, Video_A at 0.92. For slot 2, it compares each remaining candidate with Video_A. Video_B scores 0.91 but has similarity 0.95 to Video_A, so MMR picks Video_C at 0.88. For slot 3, it also compares with Video_C and picks Video_E at 0.85. The loop fills slots 4 to 10, and re-ranking returns the 10 in order, within its 10ms budget.
2. Only the last stage, re-ranking, can enforce it. The rule is a count over the page, so the stage must read the whole list. It must also receive more than 10 openings. Otherwise it cannot replace a third opening from one employer with an opening from another employer.
3. Slot 2 holds Video_C (0.88) instead of Video_B (0.91), and slot 3 holds Video_E (0.85) instead of Video_C (0.88). So each slot gives up 0.03. In return, the first three videos cover 3 categories and 3 creators instead of 2 and 2. In the A/B test, CTR fell 2.4%, from 8.5% to 8.3%. Watch time rose 3.6%, from 195s to 202s.

</details>

*Source: core A6.1 (Where This Stage Sits; The Re-Ranking Problem; Re-Ranking vs Ranking; The Same Pattern in Other Domains); core A6.3 (MMR Algorithm; Example Walkthrough; Why MMR Works, and What It Costs); core A6.4 (Measuring Re-Ranking Impact); core A6.5 (Engagement Metrics); core A8.1 (Latency Budget and Breakdown).*

### A6.1.2 Set-level objectives a pointwise scorer cannot express


**The question.** Which jobs can ranking not do at all, and why?

Ranking cannot do any job that is defined on the whole list. The reason is its input. Ranking computes each video's score from the user and that one video, so no input ever contains the other videos. A scorer like this is called pointwise. The score of a video depends on the user and that video, and on nothing else.

> EXAMPLE: Three jobs that exist only for a list.
>
> | Job | Example rule | What the rule reads |
> |---|---|---|
> | Diversity | not 9 of the 10 from one creator | the creators of all 10 videos |
> | Business rule | exactly 1 ad in the 10 | a count over the 10 |
> | User experience | no two similar videos back to back | each pair of neighbouring slots |

Try to ask one of these questions about a single video. "How diverse is Video_B?" has no answer. Diversity is a property of a group of videos, so one video does not have it. "Does Video_B break the ad rule?" has no answer either, because the rule counts ads over the 10. Each rule reads several videos at once. So each one is a constraint on the slate. None of them is a score of one video.

The mechanism, step by step, shows where the other videos are missing:

1. The ranking model builds one input per candidate: the user's features, that video's features and the context features (See A5.4.1).
2. DCNv2 turns that input into three predictions, and serving blends them into one ranking score (See A5.5.1).
3. The model repeats this 100 times, once per candidate. Each run reads one input, and no input holds another candidate.
4. So Video_B's ranking score is 0.91 whatever else is in the pool.
5. A rule such as "at most 2 videos per creator" needs the creators of the other videos. No single input contains them, so no ranking score can follow the rule.
6. Re-ranking receives the list of 50 as one input. So re-ranking is the first stage that can compute a count or a similarity over the list.

The figure tests step 4. It shows Video_B in two pools. In the first pool, Video_A is present. In the second pool, Video_A has been removed.

<figure class="viz" id="viz-A6-1-2-pool">
<div class="ctl"><button type="button" id="b612a">Pool with Video_A</button><button type="button" id="b612b">Video_A removed</button></div>
<svg viewBox="0 0 720 262" role="img" aria-label="Ranking's scores for five videos and re-ranking's first three slots, for a pool with Video_A and for the same pool without it. Video_B's ranking score is 0.91 in both pools, and its place in the slate differs"></svg>
<figcaption>Switch pools. Ranking's score for Video_B stays 0.91, because ranking reads only the user and Video_B. Re-ranking's decision for Video_B changes, because re-ranking also reads the other videos.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-1-2-pool'),svg=f.querySelector('svg'),ba=f.querySelector('#b612a'),bb=f.querySelector('#b612b');
const V=[['Video_A','0.92','sports','creator_1'],['Video_B','0.91','sports','creator_1'],['Video_C','0.88','comedy','creator_4'],['Video_D','0.87','sports','creator_9'],['Video_E','0.85','music','creator_7']];
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}"${o.b?' font-weight="700"':''}${o.a?' text-anchor="'+o.a+'"':''} fill="${o.c||'var(--ink)'}">${s}</text>`;
const box=(x,y,w,h,hl,dash)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${hl?'var(--c2)':'var(--soft)'}" fill-opacity="${hl?0.15:1}" stroke="${hl?'var(--c2)':'var(--line)'}"${dash?' stroke-dasharray="4 3"':''}/>`;
let withA=true;
const draw=()=>{let s=T(8,20,'Ranking: one score per video',{b:1,fs:14});
s+=T(16,46,'video',{c:'var(--mute)'})+T(104,46,'score',{c:'var(--mute)'})+T(160,46,'category',{c:'var(--mute)'})+T(240,46,'creator',{c:'var(--mute)'});
V.forEach((v,i)=>{const y=56+i*30,gone=!withA&&i===0,hl=i===1;s+=box(8,y,320,24,hl,gone);
s+=gone?T(16,y+17,v[0],{c:'var(--mute)'})+T(104,y+17,'removed from the pool',{c:'var(--mute)'}):T(16,y+17,v[0],{b:hl})+T(104,y+17,v[1],{b:hl})+T(160,y+17,v[2])+T(240,y+17,v[3])});
s+=T(368,20,'Re-ranking: greedy MMR fills the slots',{b:1,fs:14});
const R=withA?[['Video_A, 0.92','top score',0],['Video_C, 0.88','similarity to A: 0.30',0],['Video_E, 0.85','max similarity: 0.35',0]]:[['Video_B, 0.91','top score in this pool',1],['next pick of the same loop','',0],['next pick of the same loop','',0]];
R.forEach((r,i)=>{const y=34+i*36;s+=box(368,y,344,28,r[2],false)+T(378,y+19,'slot '+(i+1),{c:'var(--mute)'})+T(430,y+19,r[0],{b:r[2],c:r[1]?'var(--ink)':'var(--mute)'})+T(704,y+19,r[1],{a:'end',c:'var(--mute)'})});
s+=T(368,166,'Video_B in this pool:',{b:1});
s+=withA?T(368,188,'not in slots 1 to 3, because its similarity')+T(368,206,'to Video_A in slot 1 is 0.95.'):T(368,188,'slot 1. Nothing is picked yet, so no similarity')+T(368,206,'enters, and 0.91 is the top score.');
s+=T(8,246,'Ranking gives Video_B 0.91 in both pools. Its right place in the slate differs.',{b:1,c:'var(--c2)'});
svg.innerHTML=s;ba.setAttribute('aria-pressed',String(withA));bb.setAttribute('aria-pressed',String(!withA))};
ba.addEventListener('click',()=>{withA=true;draw()});bb.addEventListener('click',()=>{withA=false;draw()});draw()})();
</script>
</figure>

Video_B's right place changes with the pool. Next to Video_A, Video_B is a near copy: same creator, same category, similarity 0.95. Without Video_A, Video_B has the highest score in the pool. Ranking cannot tell these two cases apart. Its input for Video_B is the same in both: the user and Video_B.

**The rule.** An objective defined on the list is not a function of one (user, video) pair. A pointwise scorer can compute only functions of that pair. So no pointwise scorer can optimize a list objective, however good it is. The limit comes from the scorer's input. A stronger DCNv2 still reads one pair (See A6.1.3). Re-ranking is therefore the first stage whose input is the list.

**What goes wrong.** Serving ranking's order directly shows the failure. The list opens with Video_A and Video_B: same creator, same category. Three of the top four videos are sports. The A/B test measured the same effect across all users (See A6.1.1). Intra-list similarity is the average similarity over all pairs of videos in the slate (See A6.4.5). A higher value means a more repetitive slate. Control slates had an intra-list similarity of 0.72. Treatment slates, selected by MMR, had 0.45 (See A6.5.1).

> KEY: Ranking computes a function of one (user, video) pair. Diversity, ad counts and neighbour rules are functions of the whole list. So no ranking score can express them, and re-ranking is the first stage whose input is the list.

> PITFALL: Asking ranking for a diversity score per video. Diversity does not exist for one video, so the request has no answer. The nearest per-video number is a video's similarity to the other candidates. Computing it needs the list, and that changes what ranking is (See A6.1.3).

**Same pattern elsewhere.** A search query such as "jaguar" can mean the animal or the car. Each result about the car can score well against the query on its own. A page of ten car results still fails the user who meant the animal. The fact "all ten cover one meaning" exists only on the page. A news feed shows the same failure with ten stories about one event. The general principle: a failure that exists only in the list needs a stage whose input is the list.

#### Check yourself

1. Walk through why ranking cannot keep Video_B out of the top three. Say what the ranking model reads for Video_B, where the similarity 0.95 lives, and which stage can read it.
2. A search engine returns ten results for "jaguar", all about the car, and each has a high relevance score. Why can the scorer not fix this page by itself? What kind of stage can?
3. A product manager asks the ranking team for a diversity score on each video. What do you answer?

<details><summary>Answers</summary>

1. The ranking model reads one input for Video_B: the user's features and Video_B's features. It outputs 0.91 from that input alone. The similarity 0.95 is a relation between Video_B and Video_A, so it is in no single video's input. Re-ranking receives the whole pool. So it can compare Video_B with Video_A in slot 1 and leave Video_B out of the top three.
2. The scorer scores each result against the query on its own, so each car result keeps its high score. "All ten cover one meaning" is a fact about the page, and no single result's input contains it. A final stage can fix it. It must receive a pool larger than 10 and choose the page, so that it can include results about the animal.
3. The request has no answer as stated, because diversity does not exist for one video. A per-video number about redundancy would compare the video with the other candidates. That makes the ranker read the list, which is a listwise model with three costs (See A6.1.3). This system keeps ranking pointwise and enforces diversity in re-ranking.

</details>

*Source: core A6.1 (Why Re-Ranking Exists; The Re-Ranking Problem; The Same Pattern in Other Domains); core A6.3 (MMR Algorithm; Example Walkthrough); core A6.4 (Diversity Metrics); core A6.5 (Engagement Metrics); qa Q85, Q99.*

### A6.1.3 Why more capacity, better labels or a diversity feature do not fix it


**The question.** Can ranking learn to handle diversity, with a bigger model, better labels or a new feature?

A bigger model and better labels cannot work. A diversity feature can work, but it turns ranking into a different kind of model with three costs. Both answers follow from one fact: ranking's input is one (user, video) pair.

> EXAMPLE: One input, two right answers. These are the two pools of A6.1.2.
>
> | Pool | Ranking model's input | Right decision for Video_B |
> |---|---|---|
> | Pool 1: Video_A present | the user and Video_B | out of the top three: similarity 0.95 to Video_A |
> | Pool 2: Video_A removed | the user and Video_B | slot 1: the highest score in the pool |

The mechanism, step by step, for the three proposed fixes:

1. Fix 1 is more capacity. The team adds layers to DCNv2. Capacity changes how well the model computes a function of its input. The input is still the user and Video_B. So the model still returns one number for that input, and it cannot give two different answers.
2. Fix 2 is better labels. A perfect labeller marks Video_B "redundant" in pool 1 and "fine" in pool 2. Training then sees two examples with the same input and opposite labels. No setting of the weights gives two outputs for one input. The information that separates the two cases, whether Video_A is present, is absent from the input.
3. Fix 3 is a redundancy feature. The team adds a feature: Video_B's highest similarity to the other candidates. Now part of the input depends on the pool, so the two pools can give two different inputs. But computing the feature means reading the other candidates. So the scorer is no longer pointwise.

Fixes 1 and 2 fail for the same reason, and the reason is worth keeping as a rule.

> KEY: You can fix a model with data when it computes the wrong thing from the right inputs. You cannot fix it with data when the inputs are missing.

<figure class="viz" id="viz-A6-1-3-fixes">
<svg viewBox="0 0 720 274" role="img" aria-label="Two pools give Video_B two different right answers, but both feed the same input, the user and Video_B, into the ranking model, which returns one score. More layers change the model box, labels change the target, and only a feature read from the other candidates changes the input">
<defs><marker id="arr-6-1-3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker><marker id="arr-6-1-3m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>
<rect x="8" y="24" width="250" height="64" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="18" y="48" font-size="13" font-weight="700" fill="var(--ink)">Pool 1: Video_A present</text>
<text x="18" y="72" font-size="13" fill="var(--ink)">right: Video_B out of the top 3</text>
<rect x="8" y="150" width="250" height="64" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="18" y="174" font-size="13" font-weight="700" fill="var(--ink)">Pool 2: Video_A removed</text>
<text x="18" y="198" font-size="13" fill="var(--ink)">right: Video_B in slot 1</text>
<rect x="292" y="92" width="128" height="56" rx="8" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<text x="356" y="114" text-anchor="middle" font-size="13" fill="var(--mute)">input</text>
<text x="356" y="134" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">user, Video_B</text>
<rect x="452" y="92" width="140" height="56" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="522" y="114" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">ranking model</text>
<text x="522" y="134" text-anchor="middle" font-size="13" fill="var(--ink)">DCNv2, any depth</text>
<rect x="620" y="92" width="92" height="56" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="666" y="114" text-anchor="middle" font-size="13" fill="var(--ink)">one score</text>
<text x="666" y="134" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">0.91</text>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-6-1-3)"><path d="M258 56 C276 56, 272 112, 286 112"/><path d="M258 182 C276 182, 272 128, 286 128"/><path d="M420 120 H446"/><path d="M592 120 H614"/></g>
<text x="522" y="80" text-anchor="middle" font-size="13" fill="var(--c3)">fix 1, more layers: changes this box</text>
<text x="712" y="172" text-anchor="end" font-size="13" fill="var(--c3)">fix 2, labels: change the target for this score</text>
<path d="M330 186 V154" stroke="var(--c2)" stroke-width="2" fill="none" marker-end="url(#arr-6-1-3m)"/>
<text x="292" y="202" font-size="13" fill="var(--c2)">fix 3, a feature read from the other candidates:</text>
<text x="292" y="220" font-size="13" fill="var(--c2)">the input now holds the list, so the model is listwise</text>
<text x="8" y="262" font-size="14" font-weight="700" fill="var(--ink)">Fixes 1 and 2 keep the input (user, Video_B): one input still needs two answers.</text>
</svg>
<figcaption>Both pools feed the same input to the ranking model. Fixes 1 and 2 change the model and the training target, so one input still needs two answers. Fix 3 changes the input itself, and that makes the model listwise.</figcaption>
</figure>

Fix 3 works, and it has a name. A model whose input is the whole candidate set is a listwise model. Listwise ranking models are a real architecture, built that way on purpose. Adding the feature moves re-ranking's work inside ranking, and that has three costs:

1. The set-level work runs on 100 candidates instead of 50.
2. The logic changes only when the model is retrained. The ranking model retrains weekly (See A8.5.1). A re-ranking rule is config, a setting that the team edits without retraining any model (See A6.2.5). So the main operational reason for a separate stage disappears.
3. Ranking can no longer score each candidate in parallel with the others, because each score now depends on the other candidates.

Listwise models are also slower, harder to train and harder to constrain with business rules. These costs explain the design this system uses: a pointwise ranker, then a cheap set-level stage after it. So the accurate answer to "why not add the feature?" is: "You can. That is listwise ranking, and these are its costs."

**What goes wrong.** Fixes 1 and 2 each cost a training cycle. Neither can give Video_B different scores in the two pools, so the served slates stay as repetitive as before. Fix 3 can work. But it pays the three costs inside ranking, which already uses 100ms of the budget.

> WEAK: These two questions test the same fact: "does ranking look at the other videos when it scores one?" and "why do more layers not fix diversity?". In a past checkpoint, the first was answered correctly, and the answer to the second restated the symptom instead. More layers change the model, and the input stays one (user, video) pair. So the first answer already answers the second question: a deeper model still has no other video to compare against.

**Same pattern elsewhere.** A job-matching model scores each (job seeker, opening) pair. A larger model still cannot see that the other nine openings on the page share an employer. A news ranker could add a feature such as "number of other candidates about the same event". That feature reads the other candidates. So the news ranker becomes listwise and pays the same three costs. The general principle: data and capacity improve what a model computes from its input. They cannot add information that the input does not hold.

#### Check yourself

1. A team fine-tunes the ranker on slates that annotators labelled "diverse" or "repetitive". Walk through why this cannot keep Video_B out of the top three, using the two pools.
2. A news app adds a feature to its ranker: the number of other candidates in the request about the same event. What kind of model is the ranker now, and what three costs follow?
3. Is a model whose input is the whole candidate set ever a reasonable design? What is it called, and why does this system use a different design?

<details><summary>Answers</summary>

1. The ranker's input for Video_B is the user and Video_B in both pools. In pool 1 the right label is "redundant", and in pool 2 it is "fine". So training sees one input with two opposite labels, and no setting of the weights outputs both. The fact that separates the pools, whether Video_A is present, is not in the input. So labels cannot teach it, however accurate they are.
2. The feature reads the other candidates, so the ranker is no longer pointwise. It is now a listwise model. The first cost: the set-level work runs on every candidate the ranker scores. A final stage would read a smaller pool. The second cost: the logic changes only with a retrain. The third cost: the candidates can no longer be scored in parallel, because each score depends on the others.
3. Yes. A listwise model takes the candidate set as input on purpose, and it is a real architecture. It is also slower, harder to train and harder to constrain with business rules. This system keeps a pointwise ranker and adds a cheap set-level stage after it. That stage reads 50 candidates instead of 100, changes as config without retraining, and leaves ranking parallel.

</details>

*Source: core A6.1 (Why More Capacity and Better Labels Do Not Fix This; Re-Ranking vs Ranking); core A8.5 (Retraining Schedule); qa Q99 and the Module 5.1 checkpoint summary; weakness 05 (same fact, different framing).*

#### What to remember

- Re-ranking receives ranking's top 50 with their scores. It returns the 10 served videos, chosen and ordered, within 10ms.
- Re-ranking acts last. So no other stage can enforce a rule about the whole list.
- Ranking is pointwise: each score is a function of one (user, video) pair. Video_B scores 0.91 whatever else is in the pool.
- Diversity, ad counts and neighbour rules are constraints on the slate. No per-video score can express them.
- More layers and better labels cannot fix this. Data fixes a model that computes the wrong thing from the right inputs. It cannot fix a model whose inputs are missing.
- A redundancy feature makes the ranker listwise. It costs 100 candidates instead of 50, a retrain for every change, and no per-candidate parallelism.
- Re-ranking gives up some ranking score to meet list constraints. In the A/B test, CTR fell 2.4% and watch time rose 3.6%.

## A6.2 What re-ranking does: selection, then ordering

Module A6.1 showed that a stage after ranking must read the whole list. This module says what the stage does with it. All three stages narrow the list, so narrowing cannot be what makes re-ranking different. Topic A6.2.1 finds the real difference: re-ranking's choice for one slot depends on the videos it already picked. Topic A6.2.2 shows why re-ranking must select. Reordering a fixed 10 cannot change any of the three diversity metrics. Topic A6.2.3 explains why the pool holds 50 candidates. Topic A6.2.4 shows what the order still decides after the set is chosen. Topic A6.2.5 explains why the business keeps this logic in its own stage.

### A6.2.1 Stage attribution: which stage does what


**The question.** All three stages cut the list down. Which stage is the first whose decision about one video depends on the other videos it has already picked?

Re-ranking, and only re-ranking. Retrieval and ranking decide each video on its own, and then they merge or sort. Re-ranking's choice for slot 4 depends on what went into slots 1 to 3.

> EXAMPLE: What each stage outputs, and what one decision reads.
>
> | Stage | Output | Set or order | Decides by looking at |
> |---|---|---|---|
> | Retrieval | about 100 candidates | a set: the scores come from five sources on different scales, so their order is not trusted | each video, per source, then merged |
> | Ranking | the top 50 | both: an order by score, cut at 50 | each video, independently |
> | Re-ranking | the 10 served | both: a chosen subset, in a chosen order | each video, in light of what it already chose |

Read the table one column at a time. The Output column shows that all three stages narrow the list: 3 billion -> 100 -> 50 -> 10. So narrowing does not tell the stages apart. The Set or order column shows that ranking and re-ranking both select and order. So that column does not tell them apart either. Only the last column separates re-ranking from the other two.

The mechanism, step by step, follows how each stage decides about one video:

1. Retrieval runs five sources, such as the two-tower model and a popularity list (See A4.7.2). Each source scores videos on its own scale. A quota merge gives each source a fixed number of slots, joins the lists and removes duplicates (See A4.7.3). The result is a set of about 100.
2. Ranking computes one score per candidate from the user and that candidate (See A6.1.2). It then sorts the 100 scores and cuts at 50. Each score was computed once, without looking at any other candidate.
3. Re-ranking computes a new value for every remaining candidate at every slot. The value includes the candidate's similarity to the videos already picked. So Video_B's value for slot 2 depends on Video_A in slot 1.

<figure class="viz" id="viz-A6-2-1-reads">
<svg viewBox="0 0 720 324" role="img" aria-label="What one decision reads in each stage. Retrieval merges five sources by quota into a set. Ranking scores each video from the user and that video alone, then sorts and cuts at 50. Re-ranking chooses slot 4 by reading slots 1 to 3 and the candidates left">
<defs><marker id="arr-6-2-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker><marker id="arr-6-2-1m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>
<g stroke="var(--line)"><line x1="8" y1="102" x2="712" y2="102"/><line x1="8" y1="214" x2="712" y2="214"/></g>
<text x="8" y="34" font-size="14" font-weight="700" fill="var(--c1)">Retrieval</text>
<text x="8" y="54" font-size="13" fill="var(--mute)">outputs a set</text>
<text x="8" y="74" font-size="13" fill="var(--mute)">sources score</text>
<text x="8" y="92" font-size="13" fill="var(--mute)">on five scales</text>
<rect x="136" y="16" width="82" height="28" rx="5" fill="var(--soft)" stroke="var(--line)"/>
<text x="177" y="35" text-anchor="middle" font-size="13" fill="var(--ink)">two-tower</text>
<line x1="177" y1="44" x2="177" y2="58" stroke="var(--mute)" stroke-width="1.5"/>
<rect x="224" y="16" width="82" height="28" rx="5" fill="var(--soft)" stroke="var(--line)"/>
<text x="265" y="35" text-anchor="middle" font-size="13" fill="var(--ink)">content</text>
<line x1="265" y1="44" x2="265" y2="58" stroke="var(--mute)" stroke-width="1.5"/>
<rect x="312" y="16" width="82" height="28" rx="5" fill="var(--soft)" stroke="var(--line)"/>
<text x="353" y="35" text-anchor="middle" font-size="13" fill="var(--ink)">item-CF</text>
<line x1="353" y1="44" x2="353" y2="58" stroke="var(--mute)" stroke-width="1.5"/>
<rect x="400" y="16" width="82" height="28" rx="5" fill="var(--soft)" stroke="var(--line)"/>
<text x="441" y="35" text-anchor="middle" font-size="13" fill="var(--ink)">popularity</text>
<line x1="441" y1="44" x2="441" y2="58" stroke="var(--mute)" stroke-width="1.5"/>
<rect x="488" y="16" width="82" height="28" rx="5" fill="var(--soft)" stroke="var(--line)"/>
<text x="529" y="35" text-anchor="middle" font-size="13" fill="var(--ink)">social</text>
<line x1="529" y1="44" x2="529" y2="58" stroke="var(--mute)" stroke-width="1.5"/>
<rect x="136" y="58" width="434" height="26" rx="5" fill="var(--soft)" stroke="var(--line)"/>
<text x="353" y="76" text-anchor="middle" font-size="13" fill="var(--ink)">quota merge: slots per source, duplicates removed</text>
<rect x="604" y="22" width="108" height="66" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="658" y="42" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">about 100</text>
<text x="658" y="60" text-anchor="middle" font-size="13" fill="var(--ink)">a set, no</text>
<text x="658" y="78" text-anchor="middle" font-size="13" fill="var(--ink)">trusted order</text>
<text x="8" y="130" font-size="14" font-weight="700" fill="var(--c1)">Ranking</text>
<text x="8" y="150" font-size="13" fill="var(--mute)">outputs an order</text>
<text x="8" y="176" font-size="13" fill="var(--mute)">each score</text>
<text x="8" y="194" font-size="13" fill="var(--mute)">reads 1 video</text>
<rect x="136" y="112" width="136" height="22" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<text x="204" y="128" text-anchor="middle" font-size="13" fill="var(--ink)">user + video 1</text>
<rect x="300" y="112" width="76" height="22" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<text x="338" y="128" text-anchor="middle" font-size="13" fill="var(--ink)">score 1</text>
<rect x="136" y="140" width="136" height="22" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<text x="204" y="156" text-anchor="middle" font-size="13" fill="var(--ink)">user + video 2</text>
<rect x="300" y="140" width="76" height="22" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<text x="338" y="156" text-anchor="middle" font-size="13" fill="var(--ink)">score 2</text>
<rect x="136" y="176" width="136" height="22" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<text x="204" y="192" text-anchor="middle" font-size="13" fill="var(--ink)">user + video 100</text>
<rect x="300" y="176" width="76" height="22" rx="4" fill="var(--soft)" stroke="var(--line)"/>
<text x="338" y="192" text-anchor="middle" font-size="13" fill="var(--ink)">score 100</text>
<text x="204" y="171" text-anchor="middle" font-size="13" fill="var(--ink)">...</text>
<rect x="408" y="130" width="128" height="50" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="472" y="151" text-anchor="middle" font-size="13" fill="var(--ink)">sort by score</text>
<text x="472" y="169" text-anchor="middle" font-size="13" fill="var(--ink)">cut at 50</text>
<rect x="604" y="128" width="108" height="54" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="658" y="150" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">top 50, in</text>
<text x="658" y="168" text-anchor="middle" font-size="13" fill="var(--ink)">score order</text>
<text x="8" y="240" font-size="14" font-weight="700" fill="var(--c1)">Re-ranking</text>
<text x="8" y="260" font-size="13" fill="var(--mute)">outputs both</text>
<text x="8" y="286" font-size="13" fill="var(--mute)">each pick reads</text>
<text x="8" y="304" font-size="13" fill="var(--mute)">earlier picks</text>
<rect x="136" y="228" width="90" height="50" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="181" y="249" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">pool of 50</text>
<text x="181" y="267" text-anchor="middle" font-size="13" fill="var(--ink)">47 left</text>
<rect x="244" y="236" width="62" height="34" rx="5" fill="var(--soft)" stroke="var(--line)"/>
<text x="275" y="258" text-anchor="middle" font-size="13" fill="var(--ink)">slot 1</text>
<rect x="314" y="236" width="62" height="34" rx="5" fill="var(--soft)" stroke="var(--line)"/>
<text x="345" y="258" text-anchor="middle" font-size="13" fill="var(--ink)">slot 2</text>
<rect x="384" y="236" width="62" height="34" rx="5" fill="var(--soft)" stroke="var(--line)"/>
<text x="415" y="258" text-anchor="middle" font-size="13" fill="var(--ink)">slot 3</text>
<rect x="454" y="236" width="62" height="34" rx="5" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)" stroke-width="2"/>
<text x="485" y="258" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">slot 4</text>
<text x="536" y="258" text-anchor="middle" font-size="14" fill="var(--ink)">...</text>
<rect x="604" y="226" width="108" height="60" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="658" y="246" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">10 served,</text>
<text x="658" y="264" text-anchor="middle" font-size="13" fill="var(--ink)">chosen and</text>
<text x="658" y="280" text-anchor="middle" font-size="13" fill="var(--ink)">in order</text>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-6-2-1)"><path d="M570 71 H598"/><path d="M272 123 H294"/><path d="M272 151 H294"/><path d="M272 187 H294"/><path d="M376 123 L402 148"/><path d="M376 151 H402"/><path d="M376 187 L402 162"/><path d="M536 155 H598"/><path d="M226 253 H238"/><path d="M552 253 H598"/></g>
<g stroke="var(--c2)" stroke-width="2" fill="none"><path d="M275 270 V290"/><path d="M345 270 V290"/><path d="M415 270 V290"/><path d="M275 290 H485"/></g>
<path d="M485 290 V277" stroke="var(--c2)" stroke-width="2" fill="none" marker-end="url(#arr-6-2-1m)"/>
<text x="244" y="312" font-size="13" fill="var(--c2)">slot 4's choice reads slots 1 to 3 and the 47 candidates left</text>
</svg>
<figcaption>Each row is one stage, with its output on the right. In the ranking row, every score reads one video. Only in the re-ranking row do earlier picks, slots 1 to 3, feed the next decision, slot 4.</figcaption>
</figure>

One objection deserves an answer. Ranking's cut at 50 also depends on the other candidates, because a rank is relative. That is true of the sort. But the sort only compares scores that were each computed alone. Removing Video_A changes Video_B's rank from 2 to 1. It does not change Video_B's score of 0.91. In re-ranking, removing Video_A from slot 1 changes Video_B's value for slot 2 itself.

**The rule.** Re-ranking is the only stage whose decision about one video depends on the videos it already picked. Re-ranking also does two jobs. First it selects which 10 videos to serve, and then it orders them. So selection versus ordering is a split inside re-ranking. It is not the difference between ranking and re-ranking.

**What goes wrong.** Two wrong placements follow from mixing the stages up. The first puts MMR at ranking. MMR's value for a candidate needs the videos already picked. Ranking's input is one (user, video) pair, so MMR has nothing to compare against there. The second says that ranking only selects and re-ranking only orders. Both halves are wrong. Ranking also produces an order: it sorts 100 scores and cuts at 50. Re-ranking does both: it selects 10 of 50 and orders them.

> WEAK: These two are easy to confuse: which stage selects, and which stage orders. One past answer said "Ranking model only takes care of the selection not ordering". Another placed MMR at ranking. The question "which stage selects?" invites the mix-up, because all three stages narrow the list. Ask instead: which stage's decision about one video depends on the videos it already picked? Only re-ranking. A short rule to remember: DCNv2 belongs to ranking, and MMR belongs to re-ranking.

**Same pattern elsewhere.** RAG (retrieval-augmented generation) is a system that retrieves text chunks for a question and passes some of them to a language model. The retriever scores each chunk against the question on its own. So its decisions are independent, like ranking's. MMR then selects 10 chunks from a larger pool. Its choice for each place depends on the chunks already chosen, so it plays re-ranking's role (See A6.8.2). The general principle: a stage whose decision depends on its own earlier picks is a set-level stage. Every other stage judges one item at a time.

#### Check yourself

1. Walk through what decides Video_B's fate in ranking and in re-ranking. What does each stage read, and what changes for Video_B if Video_A is not in slot 1?
2. In a RAG system, a retriever scores chunks against the question. Then MMR picks 10 chunks from a larger pool for the language model. Which component's decision depends on earlier picks? Which stage of the video funnel does each component match?
3. A colleague says: "We usually run MMR at ranking." Use the "decides by looking at" column to explain what is wrong.

<details><summary>Answers</summary>

1. Ranking reads the user and Video_B and computes 0.91, once. The sort then compares that fixed number with the other scores, so Video_B is rank 2 and stays in the top 50. Re-ranking computes Video_B's value again for each slot, from its score and its largest similarity to the picked videos. With Video_A in slot 1, that similarity is 0.95, so Video_B loses slot 2 to Video_C. Without Video_A in slot 1, the 0.95 never enters Video_B's value.
2. The MMR step's decision depends on earlier picks, because each chunk's value includes its similarity to the chunks already chosen. So MMR matches re-ranking. The retriever scores each chunk on its own and sorts, so it matches the per-item stages, retrieval and ranking.
3. MMR's value for a candidate includes its similarity to the videos already picked. Ranking decides each video independently, from one (user, video) input that holds no other video. So MMR would have nothing to compare against at ranking. MMR runs at re-ranking, the only stage that decides in light of what it already chose. DCNv2 belongs to ranking, and MMR belongs to re-ranking.

</details>

*Source: core A6.2 (Which Stage Does What; So When Does the Ordering Matter?); core A6.3 (MMR Algorithm; Example Walkthrough); core A6.8 (The Same Algorithm in Other Domains); core A4.7 (Two Designs, and "Weight" Means Something Different in Each); qa Q86, Q91 and the Module 5.1 checkpoint summary; weakness 05 (stage attribution).*

### A6.2.2 Selection, not sorting


**The question.** Why must re-ranking choose 10 videos from a larger pool? Why can it not just reorder ranking's top 10?

Reordering cannot change the three diversity metrics that this system reports. Each metric reads only which videos are in the slate, never their order. So a stage that keeps the same 10 videos keeps the same three numbers. Re-ranking must therefore select: it is subset selection under constraints.

Topic A1.3.3 showed this for category entropy on a slate of 10. That slate held 6 sports, 2 comedy, 1 music and 1 news video, and its entropy was 1.0889 in every order. Swapping 2 sports videos for 2 news videos from the pool raised it to 1.2799, which is 17.5% higher (See A1.3.3). This topic checks all three metrics, on slots 1 to 3 of the running example.

> EXAMPLE: Two possible sets for slots 1 to 3.
>
> | Set | Videos | Categories | Creators |
> |---|---|---|---|
> | Ranking's top 3 | Video_A, Video_B, Video_C | sports, sports, comedy | creator_1, creator_1, creator_4 |
> | MMR's picks | Video_A, Video_C, Video_E | sports, comedy, music | creator_1, creator_4, creator_7 |
>
> Similarity of each pair: A and B 0.95, A and C 0.30, B and C 0.25, A and E 0.30, C and E 0.35.

Here are the three metrics. Category entropy is `H = -sum_i p_i log p_i`. In it, p_i is the share of the slate in category i, and the sum runs over categories (See A6.4.2). Creator diversity is the number of distinct creators divided by the number of slots (See A6.4.4). Intra-list similarity (ILS) is the average similarity over all pairs of videos in the slate (See A6.4.5).

The mechanism, step by step, computes each metric and checks where the order could enter:

1. Entropy first counts each category and turns the counts into shares. Ranking's top 3 has shares 2/3 sports and 1/3 comedy, so H = 0.6365. MMR's picks have 1/3 in each of three categories, so H = log(3) = 1.0986.
2. Creator diversity counts the distinct creators. Ranking's top 3 has creator_1 and creator_4, so it scores 2 of 3, which is 0.67. MMR's picks have three creators, so they score 3 of 3, which is 1.00.
3. ILS lists every pair once and averages the similarities. Ranking's top 3 gives (0.95 + 0.30 + 0.25) / 3 = 0.50. MMR's picks give (0.30 + 0.30 + 0.35) / 3 = 0.32.
4. Now reorder a set. The counts stay the same, and so do the creators. The three pairs stay the same three pairs, because the similarity of A and B equals the similarity of B and A. So all three numbers stay the same in all 6 orders of three videos.
5. Now replace Video_B with Video_E. The counts, the creators and the pairs all change, so all three numbers change.

<figure class="viz" id="viz-A6-2-2-sets">
<div class="ctl"><button type="button" id="b622s">Ranking's top 3: A, B, C</button><button type="button" id="b622m">MMR's picks: A, C, E</button><button type="button" id="b622n">Next order</button></div>
<svg viewBox="0 0 720 292" role="img" aria-label="Three slots filled with one of two sets of videos, in any of their 6 orders, with the category entropy, creator diversity and intra-list similarity of the set, and the number of same-category neighbours in the order"></svg>
<figcaption>Press "Next order" to step through all 6 orders of the chosen set. The three diversity numbers never change, and only the count of same-category neighbours does. Switch sets, and all three numbers change.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-2-2-sets'),svg=f.querySelector('svg'),bs=f.querySelector('#b622s'),bm=f.querySelector('#b622m');
const D={A:['sports','creator_1','0.92'],B:['sports','creator_1','0.91'],C:['comedy','creator_4','0.88'],E:['music','creator_7','0.85']};
const SIM={AB:0.95,AC:0.30,BC:0.25,AE:0.30,CE:0.35},sim=(x,y)=>SIM[[x,y].sort().join('')];
const P=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]],SETS={s:['A','B','C'],m:['A','C','E']},NAME={s:'Ranking\'s top 3',m:'MMR\'s picks'};
const COL={sports:'var(--c1)',comedy:'var(--c3)',music:'var(--c4)'};
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}"${o.b?' font-weight="700"':''} fill="${o.c||'var(--ink)'}">${s}</text>`;
const H=v=>{const n={};v.forEach(x=>{n[D[x][0]]=(n[D[x][0]]||0)+1});let h=0;Object.keys(n).forEach(c=>{const p=n[c]/v.length;h-=p*Math.log(p)});return h};
const CR=v=>new Set(v.map(x=>D[x][1])).size,PR=v=>[[v[0],v[1]],[v[0],v[2]],[v[1],v[2]]],ILS=v=>PR(v).reduce((a,p)=>a+sim(p[0],p[1]),0)/3;
const line=(k,v)=>T(8,k==='s'?258:280,(k==='s'?'Ranking\'s top 3 (A, B, C): ':'MMR\'s picks (A, C, E): ')+'entropy '+H(v).toFixed(4)+', creator diversity '+(CR(v)/3).toFixed(2)+', ILS '+ILS(v).toFixed(2),{c:'var(--mute)'});
let set='s',k=0;
const draw=()=>{const v=P[k].map(i=>SETS[set][i]);let s=T(8,20,NAME[set]+', order '+(k+1)+' of 6',{b:1,fs:14});
v.forEach((x,i)=>{const X=8+i*236,c=D[x][0];s+=`<rect x="${X}" y="32" width="224" height="66" rx="6" fill="${COL[c]}" fill-opacity="0.18" stroke="${COL[c]}"/>`+T(X+10,52,'slot '+(i+1),{c:'var(--mute)'})+T(X+10,72,'Video_'+x+', score '+D[x][2],{b:1})+T(X+10,90,c+', '+D[x][1])});
const nb=[0,1].filter(i=>D[v[i]][0]===D[v[i+1]][0]).length;
s+=T(8,128,'Category entropy: '+H(v).toFixed(4));
s+=T(8,152,'Creator diversity: '+CR(v)+' distinct creators of 3 = '+(CR(v)/3).toFixed(2));
s+=T(8,176,'Intra-list similarity: ('+PR(v).map(p=>sim(p[0],p[1]).toFixed(2)).join(' + ')+') / 3 = '+ILS(v).toFixed(2));
s+=T(8,200,'These three numbers are the same in all 6 orders of this set.',{b:1,c:'var(--c4)'});
s+=T(8,228,'Changed by the order: same-category neighbours = '+nb+' of 2',{c:'var(--c2)'});
s+=line('s',SETS.s)+line('m',SETS.m);
svg.innerHTML=s;bs.setAttribute('aria-pressed',String(set==='s'));bm.setAttribute('aria-pressed',String(set==='m'))};
bs.addEventListener('click',()=>{set='s';k=0;draw()});bm.addEventListener('click',()=>{set='m';k=0;draw()});
f.querySelector('#b622n').addEventListener('click',()=>{k=(k+1)%6;draw()});draw()})();
</script>
</figure>

**The rule.** All three metrics read the set, and none reads the order.

| Metric | What it reads | Changes when the same videos are reordered? |
|---|---|---|
| Category entropy | the count in each category | no |
| Creator diversity | the set of distinct creators | no |
| Intra-list similarity | every pair once, with sim(i, j) = sim(j, i) | no |

A slate of 10 has 3,628,800 possible orders, and all of them give the same three numbers. So a stage that receives exactly 10 and returns the same 10 cannot change the metrics it exists to change. Choosing changes the set, and sorting never can. Every diversity gain from re-ranking therefore comes from substitution. A lower-scored, dissimilar candidate takes the place of a higher-scored, redundant one. In the example, Video_E (0.85) takes the place of Video_B (0.91). A stage that could only reorder would have had to keep Video_B.

**What goes wrong.** A stage that only permuted ranking's top 10 would serve the control set in a new order. All three metrics would stay at the A/B test's control values (See A6.4.1). These are entropy 0.64, creator diversity 40% and ILS 0.72. The experiment could then show no diversity gain at all.

> FIXED: Earlier versions of this knowledge base said that re-ranking "reorders the top 10", and the claim appeared in four files. A stage like that cannot change any of the three diversity metrics, so the claim contradicted the diversity results next to it. Re-ranking selects 10 of 50, and then it orders them.

> WEAK: These two are easy to confuse: stating that reordering cannot change the metrics, and showing it. The statement is easy to accept without the numbers. Compute one metric, reorder, compute it again, then swap one video and compute a third time. Two equal numbers and one different number are the evidence.

> KEY: Category entropy, creator diversity and intra-list similarity read only which videos are in the slate. So only selection can change them, and re-ranking must receive more candidates than it serves.

**Same pattern elsewhere.** An online store's search page shows ten near-identical black sneakers. Re-sorting those ten by price shows the same ten items, so the page has the same brands, styles and similarities between items. Its variety changes only when the page takes items from further down the results. The general principle: a metric that reads the set changes only when the set changes.

#### Check yourself

1. Compute category entropy and ILS for slots A, B, C. Then reorder them to C, A, B and compute again. Then compute both for A, C, E. Which numbers changed, and why?
2. A teammate re-sorts the ten black sneakers on a search page by price. Which diversity numbers of the page can this change? What must the page do instead?
3. A colleague argues: "The order matters to users, so reordering ranking's top 10 is enough." What part of this is true, and what part is wrong?

<details><summary>Answers</summary>

1. A, B, C has shares 2/3 sports and 1/3 comedy, so entropy is 0.6365. Its pairs are A-B 0.95, A-C 0.30 and B-C 0.25, so ILS is 0.50. C, A, B has the same counts and the same three pairs, so the numbers stay 0.6365 and 0.50. A, C, E has three categories with 1/3 each, so entropy rises to 1.0986. Its pairs are 0.30, 0.30 and 0.35, so ILS falls to 0.32. Only the change of set changed the numbers.
2. It can change none of them. The ten items, their brands and the similarities between them stay the same, so every number that reads the set stays the same. The page must select from a larger pool of results. Then it can replace some black sneakers with other brands or styles.
3. The true part: users scroll from slot 1, so the order decides which videos they see first and which videos are neighbours. The order also changes nDCG@10 (See A7.3.5). This ranking metric gives more credit to a relevant video in a higher slot. The wrong part: reordering cannot change entropy, creator diversity or ILS, because those read only the set. So re-ranking must select first and order second (See A6.2.4).

</details>

*Source: core A6.2 (The Re-Ranking Problem; Selection, Not Sorting); core A6.3 (Example Walkthrough); core A6.4 (Measuring Re-Ranking Impact; Diversity Metrics); core A6.8 (The Metrics in Another Domain: E-Commerce Search); core A7.3 (What Each Metric Reads); qa Q85 and the Module 5.1 checkpoint summary; weakness 05 (stopping one step before the number).*

### A6.2.3 How big the pool should be


**The question.** Re-ranking reads ranking's top 50. Why 50, and not 10 or all 100?

The pool size of 50 sits between a floor and a ceiling. The floor: the pool must hold alternatives, or re-ranking can only permute. The ceiling: the pool should not bring back videos that ranking already scored lowest.

> EXAMPLE: Three pool sizes for 10 slots.
>
> | Pool size | Alternatives beyond 10 | Deepest rank re-ranking can use | MMR comparisons, about pool x 10 |
> |---|---|---|---|
> | 10 | 0 | 10 | 100 |
> | 50 | 40 | 50 | 500 |
> | 100 | 90 | 100 | 1,000 |

The mechanism, step by step:

1. Ranking sorts its 100 candidates and forwards the top N to re-ranking.
2. MMR fills slot 1 with the top score. For each later slot, it compares each remaining candidate with the newest pick and keeps that candidate's largest similarity so far. That is fewer than N x 10 comparisons in total: about 405 at N = 50.
3. With N = 10, every candidate must fill a slot. MMR can change only the order, so the three diversity metrics cannot change (See A6.2.2).
4. With N = 50, MMR can replace a redundant video with any of 40 alternatives. All 40 are in ranking's top 50.
5. With N = 100, MMR can also pick ranks 51 to 100. These are the videos with the lowest ranking scores of the 100.

<figure class="viz" id="viz-A6-2-3-pool">
<div class="ctl"><label for="n623">Pool size N</label><input type="range" id="n623" min="10" max="100" step="10" value="50"><output id="o623"></output></div>
<svg viewBox="0 0 720 264" role="img" aria-label="Ranking's 100 candidates by rank, with the top N in the pool that re-ranking reads, and the alternatives, comparisons and verdict for that pool size"></svg>
<figcaption>Move the slider from 10 to 100. Blue cells are in the pool. Orange cells are also in the pool, but below ranking's cut at 50. Read the alternatives, the cost and the verdict at each size.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-2-3-pool'),svg=f.querySelector('svg'),r=f.querySelector('#n623'),out=f.querySelector('#o623');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}"${o.b?' font-weight="700"':''} fill="${o.c||'var(--ink)'}">${s}</text>`;
const sq=(x,y,c)=>`<rect x="${x}" y="${y}" width="14" height="14" rx="2" fill="${c||'var(--soft)'}" fill-opacity="${c?0.45:1}" stroke="${c||'var(--line)'}"/>`;
const draw=()=>{const N=+r.value;out.textContent=String(N);
let s=T(8,20,"Ranking's 100 candidates, by rank. Re-ranking reads the top "+N+'.',{b:1,fs:14});
for(let w=0;w<4;w++)s+=T(8,48+w*26,(w*25+1)+'-'+(w*25+25),{c:'var(--mute)'});
for(let i=1;i<=100;i++){const x=60+((i-1)%25)*26,y=33+Math.floor((i-1)/25)*26,c=i>N?'':(i>50?'var(--c3)':'var(--c1)');
s+=`<rect x="${x}" y="${y}" width="22" height="20" rx="3" fill="${c||'var(--soft)'}" fill-opacity="${c?0.45:1}" stroke="${c||'var(--line)'}"/>`}
s+=sq(8,144,'var(--c1)')+T(28,156,'in the pool, ranks 1 to 50')+sq(248,144,'var(--c3)')+T(268,156,'in the pool, below rank 50')+sq(488,144,'')+T(508,156,'not sent to re-ranking');
s+=T(8,186,'Alternatives beyond the 10 slots: '+(N-10));
s+=T(8,208,'MMR comparisons, about N x 10: '+(N*10).toLocaleString('en-US'));
s+=T(8,230,'Deepest rank re-ranking can use: '+N);
const v=N===10?['No alternatives: re-ranking can only permute, so the diversity metrics cannot change.','var(--c3)']:N<50?[(N-10)+' alternatives, all from ranking\'s top 50.','var(--ink)']:N===50?['This system: 40 alternatives, and nothing below ranking\'s cut at 50.','var(--c4)']:['Admits ranks 51 to '+N+', scored lowest by ranking. Alpha gets harder to tune.','var(--c3)'];
s+=T(8,256,v[0],{b:1,c:v[1]});svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The rule.** The floor is set by needing alternatives at all. The ceiling is set by not re-admitting videos that ranking already rejected. 50 sits between them.

Three things go wrong above 50:

1. Ranks 51 to 100 have low ranking scores. Ranking scored them and discarded them. Admitting them lets MMR trade away relevance for diversity that nobody asked for.
2. A deeper pool makes alpha harder to tune. Alpha is MMR's one weight between ranking score and similarity (See A6.3.1). Pool quality becomes uneven, so the same alpha behaves differently depending on how deep MMR reaches.
3. The cost grows and buys nothing. A pool of 100 needs about 1,000 comparisons instead of 500. That is still cheap, but it adds work with no return.

**What goes wrong below the floor.** A pool of 10 fails without any error. Re-ranking runs, MMR runs, and the served slate is ranking's top 10 in some order. The three diversity metrics then equal the control values: entropy 0.64, creator diversity 40% and ILS 0.72. No value of alpha can help, because there is nothing to select. The check is to log the number of candidates that reach re-ranking (See A6.7.1). This knowledge base once described exactly this design (See A6.2.2).

> KEY: The pool must be larger than the slate, or re-ranking can only permute. It should stop at ranking's cut of 50, so that MMR does not bring back the videos ranking scored lowest.

> PITFALL: Tuning alpha when the slates stay repetitive, before checking the pool size. With 10 candidates for 10 slots, no alpha can change the set.

**Same pattern elsewhere.** A RAG system that retrieves exactly 10 chunks and passes 10 to the model has a pool of 10. MMR can then only reorder the chunks. Suppose 6 of the 10 only repeat passages among the other 4. All 6 still reach the model, and the chunk at rank 11 with the missing fact never does (See A6.8.2). Retrieving more chunks than the model receives gives MMR something to select. The general principle: the pool must be larger than the output, or there is nothing to select. It should not reach into items that the first scorer already rejected.

#### Check yourself

1. Compare pools of 10, 50 and 100 for 10 slots. For each, give the number of alternatives and the number of MMR comparisons, and say what goes wrong, if anything.
2. A RAG system retrieves exactly 10 chunks, and MMR chooses the 10 chunks the language model sees. What can MMR change? What must change in the design?
3. A release ships, and the slates look as repetitive as before. The three diversity metrics read 0.64, 40% and 0.72, the control values, and nothing errored. What do you check first, and why can tuning alpha not help?

<details><summary>Answers</summary>

1. A pool of 10 has no alternatives and needs about 100 comparisons. MMR can only permute, so the three diversity metrics cannot change. A pool of 50 has 40 alternatives and needs about 500 comparisons, all within ranking's top 50. This is the system's choice. A pool of 100 has 90 alternatives and needs about 1,000 comparisons. It admits ranks 51 to 100, the lowest-scored videos. So MMR can trade relevance for diversity nobody asked for, and alpha becomes harder to tune.
2. MMR receives exactly 10 chunks for 10 places, so it can only change their order. Any duplicate chunks still reach the model, and the chunk at rank 11 still does not. The design must retrieve more chunks than the model receives. Then MMR can drop duplicates and admit the chunk at rank 11.
3. First check the number of candidates that reach re-ranking, because it is the cheapest check. Exact control values mean that the served set is exactly ranking's top 10. Two causes give that set: a pool of 10, and MMR not running or alpha stuck at 1.0. A count of 10 confirms the pool: the stage permutes and does not select, so no alpha can change the set. A count of 50 points to the second cause, and tuning alpha cannot help there either, because MMR does not apply it (See A6.7.1).

</details>

*Source: core A6.2 (How Big Should the Pool Be?; Selection, Not Sorting); core A6.3 (MMR Algorithm); core A6.7 (When Diversity Does Not Move: Debugging); core A6.8 (The Same Algorithm in Other Domains); core A6.5 (Engagement Metrics; Tuning alpha for Optimal Trade-Off); qa Q89, Q91 and the Module 5.1 checkpoint summary.*

### A6.2.4 When the ordering matters


**The question.** Selection decides the diversity metrics. What is left for the order to decide?

The order decides what the user meets in sequence. Two kinds of rule depend on it. One is "no two similar videos in a row". The other is a position rule, such as "an ad in slot 3, never slot 1". No choice of which 10 videos can satisfy these rules. Only the arrangement can.

> EXAMPLE: A well-selected set, served in a poor order.
>
> Selection did its job. The chosen 10 videos cover 4 categories and 8 creators, and their intra-list similarity is low. Every set metric looks strong. The stage serves them in this order: sports, sports, comedy, music, news, and so on. Slots 1 and 2 are both sports. The user scrolls from slot 1, so the repeat is the first thing the user sees. The set is diverse, and the experience is not.

The mechanism, step by step:

1. Selection fixes which 10 videos are in the slate. That fixes the three diversity metrics. It also fixes the counts that the order has to work with.
2. Ordering assigns the 10 videos to slots 1 to 10. It cannot change any count, so it cannot change entropy.
3. Ordering decides which videos are neighbours. A slate of 10 has 9 neighbouring pairs, from slots 1 and 2 up to slots 9 and 10.
4. Ordering also applies position rules, such as an ad in slot 3 and never in slot 1 (See A6.6.2).

The counts limit what ordering can achieve. Take three slates of 10, and count the neighbouring pairs that share a category.

- All 10 videos are sports. Every order has 9 sports-sports pairs out of 9, and the entropy is 0.
- The slate has 6 sports, 2 comedy, 1 music and 1 news video. Grouped by category, it has 6 same-category pairs. The best order has 1. The 4 other videos can split the 6 sports videos into at most 5 groups. So at least one group holds two sports videos side by side.
- The slate has 4 sports, 2 comedy, 1 music and 3 news videos. Grouped, it also has 6 same-category pairs. The best order has 0.

<figure class="viz" id="viz-A6-2-4-arrange">
<div class="ctl"><button type="button" data-s="0">All sports</button><button type="button" data-s="1">6 sports, 2 comedy, 1 music, 1 news</button><button type="button" data-s="2">4 sports, 2 comedy, 1 music, 3 news</button><button type="button" data-o="0">Grouped</button><button type="button" data-o="1">Spread</button></div>
<svg viewBox="0 0 720 232" role="img" aria-label="Ten slots coloured by category for one of three sets, in a grouped or a spread order, with the category entropy of the set and the number of neighbouring pairs that share a category"></svg>
<figcaption>Pick a set, then switch between grouped and spread. The entropy depends only on the set. The count of same-category neighbours depends on the order, and the set limits how low that count can go.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-2-4-arrange'),svg=f.querySelector('svg');
const C={sports:'var(--c1)',comedy:'var(--c3)',music:'var(--c4)',news:'var(--c2)'},K=['sports','comedy','music','news'];
const a='sports',b='comedy',m='music',n='news';
const O=[[[a,a,a,a,a,a,a,a,a,a],[a,a,a,a,a,a,a,a,a,a]],[[a,a,a,a,a,a,b,b,m,n],[a,b,a,b,a,m,a,n,a,a]],[[a,a,a,a,b,b,m,n,n,n],[a,b,a,n,a,m,a,n,b,n]]];
const MSG=[['A homogeneous set: every order has 9 same-category neighbours.','A homogeneous set: every order has 9 same-category neighbours.'],['Press Spread: the best order of this set still has 1 sports pair.','With 6 sports videos and 4 others, at least one sports pair remains.'],['Press Spread: this set can reach 0 same-category neighbours.','The spread order has no same-category neighbours.']];
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}"${o.b?' font-weight="700"':''}${o.a?' text-anchor="'+o.a+'"':''} fill="${o.c||'var(--ink)'}">${s}</text>`;
let si=1,oi=0;
const draw=()=>{const v=O[si][oi],cnt={};K.forEach(c=>{cnt[c]=v.filter(x=>x===c).length});
let h=0;K.forEach(c=>{const p=cnt[c]/10;if(p>0)h-=p*Math.log(p)});
const same=v.slice(1).filter((x,i)=>x===v[i]).length,mx=Math.max(...K.map(c=>cnt[c])),best=Math.max(0,2*mx-v.length-1);
let s=T(8,20,'Served slate: 10 slots, '+(oi?'spread':'grouped')+' order',{b:1,fs:14});
v.forEach((c,i)=>{const x=8+i*71;s+=`<rect x="${x}" y="30" width="64" height="40" rx="6" fill="${C[c]}" fill-opacity="0.22" stroke="${C[c]}"/>`+T(x+32,55,c,{a:'middle'})});
v.forEach((c,i)=>{if(i>0&&c===v[i-1]){s+=`<line x1="${8+(i-1)*71+40}" y1="80" x2="${8+i*71+24}" y2="80" stroke="var(--ink)" stroke-width="4"/>`}});
s+=T(8,110,'Counts: '+K.filter(c=>cnt[c]>0).map(c=>c+' '+cnt[c]).join(', '));
s+=T(8,134,'Category entropy: '+h.toFixed(4)+', the same in every order of this set');
s+=T(8,158,'Neighbouring pairs with the same category (bars under the slots): '+same+' of 9',{b:1});
s+=T(8,182,'Fewest possible for this set, in its best order: '+best);
s+=T(8,214,MSG[si][oi],{c:'var(--mute)'});
svg.innerHTML=s;
f.querySelectorAll('button[data-s]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.s===si)));
f.querySelectorAll('button[data-o]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.o===oi)))};
f.querySelectorAll('button[data-s]').forEach(x=>x.addEventListener('click',()=>{si=+x.dataset.s;draw()}));
f.querySelectorAll('button[data-o]').forEach(x=>x.addEventListener('click',()=>{oi=+x.dataset.o;draw()}));
draw()})();
</script>
</figure>

**The rule.** Each concern is decided at one of the two steps.

| Concern | Decided at |
|---|---|
| Diversity, quotas, moderation | selection |
| No two similar videos in a row | ordering |
| Position rules, such as "ad in slot 3, never slot 1" | ordering |

A quota is a cap on a count in the slate, such as at most 2 videos per creator. Moderation rules decide which videos may be shown at all. Selection comes first. A diverse slate with clumps can be fixed by rearranging it. A homogeneous slate cannot be fixed at all, because every order puts the same category next to itself. So ordering can do its job only after selection has done its job.

This system reports two kinds of metric for re-ranking: diversity and nDCG (See A7.6.1). Each diversity number needs a relevance number beside it, because a slate of random videos already scores high on diversity. The two kinds also read different things. The diversity metrics read only the set that selection chose. nDCG@10 also reads the order, so it reflects the ordering step too.

**What goes wrong.** A team that checks only the three set metrics can ship the slate in the example. Every set metric reads well, and the first thing the user sees is a repeat. The opposite mistake is to meet a position rule through selection. Selecting the right 10 videos can put an ad among them. It cannot keep that ad out of slot 1.

> PITFALL: Trying to meet "the ad must not be in slot 1" by changing which videos are selected. That rule is about arrangement, so only the ordering step can satisfy it.

**Same pattern elsewhere.** A job page can show 2 openings from one employer in slots 1 and 2, or in slots 1 and 6. The quota "at most 2 openings per employer" holds in both orders, because it is a count. A rule like "never two openings from one employer in a row" holds only in the second order. A search page has the same split. Which results appear is selection, and which result comes first is ordering. The general principle: selection decides counts, and ordering decides neighbours and positions.

#### Check yourself

1. Take two slates: 6 sports, 2 comedy, 1 music and 1 news, and 4 sports, 2 comedy, 1 music and 3 news. Walk through why only the second can avoid every sports-sports neighbour. What happens to each slate's entropy when you reorder it?
2. A job site shows 10 openings and allows at most 2 per employer. Two openings from one employer sit in slots 1 and 2. Which step caused this? Which step fixes it? Does the quota detect it?
3. The ad team requires an ad in slot 3, never in slot 1. Can selection meet this rule alone? Which step meets it, and why?

<details><summary>Answers</summary>

1. The first slate has 6 sports videos and only 4 others. The 4 others can split the sports videos into at most 5 groups. So at least one group holds two sports videos side by side. Its best order has 1 sports-sports pair. The second slate has 4 sports videos and 6 others, which is enough to separate them. For example, the order sports, comedy, sports, news, sports, music, sports, news, comedy, news has no same-category neighbours. Reordering never changes entropy: it stays 1.0889 for the first slate and 1.2799 for the second.
2. The ordering step caused it, because it placed two openings from one employer side by side. The quota does not detect it, because the quota counts openings per employer, and 2 is allowed. The ordering step fixes it by moving one of the two openings to a later slot.
3. No. Selection decides whether an ad is among the 10, but not where the ad sits. "Slot 3, never slot 1" is a fact about position, so only the ordering step can satisfy it. Selection must still make sure that the 10 contain the ad, for example by reserving a place for it (See A6.6.2).

</details>

*Source: core A6.2 (So When Does the Ordering Matter?); core A6.6 (Business Constraints: What MMR Can and Cannot Guarantee); core A1.3 (Why Three Stages); core A7.3 (What Each Metric Reads); qa Module 5.1 checkpoint summary (Q10, R5).*

### A6.2.5 Why re-ranking is a separate box


**The question.** Why does the business keep this logic as its own stage, and not as more logic inside ranking?

Re-ranking's rules are config, so they change without retraining any model. The ranking model changes only when it is retrained. The algorithm also costs almost nothing to run: most of the stage's 10ms goes to a network call.

> EXAMPLE: Legal requires at most one ad among the 10 served videos, starting today. The rule is a count over the slate, so it belongs in re-ranking (See A6.1.2).

The mechanism, step by step, for the ad rule:

1. Legal sets the rule: at most one ad among the 10 served videos.
2. The team edits re-ranking's config. A count check inside the selection loop now skips any second ad.
3. The change takes effect this afternoon. No model is retrained.
4. The ranking model is unchanged. It still scores each video on its own, as before.

The table shows which parts of the system can change without a retrain.

| Part | Examples | How it changes | How often in this system |
|---|---|---|---|
| Ranking model | the learned weights of DCNv2 | a retrain on new data | weekly |
| Ranking blend weights | 0.5, 0.3 and 0.2 for click, watch and engagement | config | tuned in a quarterly A/B test |
| Re-ranking parameters | alpha, penalties, quotas, filters, reserved slots | config | diversity weights revisited quarterly; a new rule the same day |

Ranking also has config. Its blend weights change without retraining (See A5.5.1). But each blended score is still one number for one (user, video) pair. So no blend weight can count ads, creators or neighbours over the list. A rule about the list still needs the stage that reads the list.

The stage is also cheap to run. Greedy MMR on a pool of 50 makes about 50 x 10 = 500 similarity comparisons. Each comparison combines two lists of 64 numbers, so the total is about 32,000 multiplications. That is microseconds of arithmetic. Most of the 10ms budget goes to the RPC. An RPC (remote procedure call) is a network call. One service asks another service to run a function, then waits for the answer. Here the ranking service calls the re-ranking service (See A8.1.1). So growing the pool from 10 to 50 costs almost nothing. The larger pool lets the stage select at all.

**The rule.** Re-ranking's parameters are config: alpha, penalties, quotas, filters and reserved slots. They change without retraining. That is the operational reason the business wants a separate stage. Re-ranking does not replace ranking. It takes ranking's scores for single videos and turns them into a decision about a set.

**What goes wrong.** Putting the list logic inside the ranking model ties every rule change to a retrain. The ad rule would take effect only after the next weekly retrain, instead of this afternoon. The ranking model would also become listwise and pay its three costs (See A6.1.3).

> KEY: Re-ranking's rules are config and can change the same day. The ranking model changes only by retraining, weekly. MMR's 500 comparisons take microseconds, so most of the 10ms goes to the RPC.

**Same pattern elsewhere.** A job site can change "at most 2 openings per employer" to "at most 3". It edits one config value in its final stage. The job-matching model does not retrain, and its scores do not change. The general principle: put list rules and often-changed rules in a stage that reads the list and runs on config.

#### Check yourself

1. Legal requires at most one ad among the 10 served videos. Walk through the change when the rule lives in re-ranking. What would have to happen if the ranking model had to learn the rule?
2. A job site changes its rule from "at most 2 openings per employer" to "at most 3". What changes in the system, and what does not?
3. A teammate says: "Ranking's blend weights are config too, so ranking can take over re-ranking's rules." What is right in this, and what is wrong?

<details><summary>Answers</summary>

1. In re-ranking, the team edits one config value: a count check that skips a second ad. The change takes effect this afternoon, and no model retrains. A learned version would need new training data or a new loss, and then a retrain. So it would take effect only after the next weekly training cycle. It would also fail, because the ranking model scores each video alone and cannot count the ads in a list.
2. One config value in the final stage changes from 2 to 3. The job-matching model does not change and does not retrain, so the score of each (job seeker, opening) pair stays the same. Only the count check over the page changes.
3. Right: the blend weights do change without retraining (See A5.5.1). Wrong: each blended score is still one number for one (user, video) pair. A weight cannot count ads, creators or neighbours over the list. So list rules still need re-ranking.

</details>

*Source: core A6.1 (Re-Ranking vs Ranking); core A6.6 (Business Constraints: What MMR Can and Cannot Guarantee); core A5.5 (A/B Test Structure; Quarterly Iteration); core A5.5 (Scoring at Serving Time); core A8.1 (Latency Budget and Breakdown; Serving Architecture); core A8.5 (Retraining Schedule).*

#### What to remember

- Retrieval outputs a set of about 100, ranking an order cut at 50, and re-ranking a chosen 10 in a chosen order.
- Re-ranking is the only stage whose decision for one slot depends on the videos it already picked. DCNv2 belongs to ranking, and MMR belongs to re-ranking.
- Category entropy, creator diversity and ILS read only the set. Reordering a fixed 10 cannot change them, so every diversity gain comes from substitution.
- The pool is 50. A pool of 10 leaves nothing to select. A pool of 100 re-admits ranks 51 to 100 and makes alpha harder to tune. MMR needs about 500 comparisons at 50 and 1,000 at 100.
- Selection decides diversity, quotas and moderation. Ordering decides neighbours and position rules. Selection comes first.
- Re-ranking rules are config and change the same day. The ranking model changes only by retraining, weekly. Most of the 10ms goes to the RPC.
