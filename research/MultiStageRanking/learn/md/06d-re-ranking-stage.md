## 6.6 Tuning alpha and reading the A/B test

Module 6.5 defined the numbers that show what MMR changed in a slate. This module uses them for two decisions. The first decision is whether to ship re-ranking at all. An A/B test at alpha = 0.6 shows fewer clicks, more watch time and a more varied slate. This module shows how to read that mix. The second decision is the value of alpha. A sweep over four values shows diversity rising as alpha falls, while watch time rises and then falls. The module ends with what to check when a tuned alpha stops working months later. It comes after 6.5, because every decision here reads the diversity metrics defined there.

### 6.6.1 The A/B result: report both halves

**The question.** Re-ranking at alpha = 0.6 was tested against serving ranking's top 10 directly. What did it buy, and what did it cost? And why must a report of the test show both?

It bought a more varied slate and 3.6% more watch time. It cost 2.4% of CTR. A report must show both halves, because the CTR drop alone reads as a failure.

The test is an A/B test. Users are split at random into two groups, and each group sees one version of the system. Section 7 covers how such a test is designed and sized (See 7.8). The control group gets ranking's top 10 directly, with no re-ranking. The treatment group gets MMR at alpha = 0.6. MMR selects 10 videos from ranking's top 50, one slot at a time. It gives each candidate c the score `alpha x s(c) - (1 - alpha) x max_j sim(c, j)` (See 6.3.1). Here s(c) is ranking's score for c. The term max_j sim(c, j) is the highest similarity between c and any video j already selected. So a lower alpha gives more weight to variety. The two groups therefore see different sets of videos. Only a change in the set can change the diversity metrics (See 6.5.1).

> EXAMPLE: The A/B result. Control serves ranking's top 10, and treatment runs MMR at alpha = 0.6.
>
> | Block | Metric | Control | Treatment | Change |
> |---|---|---|---|---|
> | User metrics | CTR | 8.5% | 8.3% | -2.4% |
> | User metrics | Watch time | 195 s | 202 s | +3.6% |
> | User metrics | Engagement rate | 3.2% | 3.1% | -0.1pp (-3.1% relative) |
> | User metrics | DAU | 10M | 10.05M | +0.5% |
> | Diversity metrics | Category entropy | 0.64 | 0.95 | +48% |
> | Diversity metrics | Creator diversity | 40% | 60% | +20pp |
> | Diversity metrics | Intra-list similarity | 0.72 | 0.45 | -38% |

The user metrics record what users did:

- **CTR** is the fraction of impressions that users click.
- **Watch time** is the average watch time per session, in seconds.
- **Engagement rate** is how often a view gets a like, a share or a rewatch.
- **DAU**, daily active users, counts the users who open the app on a day. In the A/B table below, each arm's DAU is scaled to the whole platform. A 50/50 test has about 5M users per arm.

The diversity metrics describe the served slates (See 6.5):

- **Category entropy** is higher when a slate spreads more evenly over categories. With 4 categories, its ceiling is log(4) = 1.386.
- **Creator diversity** is the number of distinct creators in a slate, divided by 10.
- **Intra-list similarity** is the average embedding similarity over all pairs of videos in a slate. Lower means more varied.

Two rows give their change in percentage points, written pp. A percentage point is the plain difference between two percentages. The engagement rate fell from 3.2% to 3.1%, a drop of 0.1pp. Against its starting value, that drop is 0.1 / 3.2, or 3.1% relative. Creator diversity rose from 40% to 60%: 20pp, or 50% relative. The other changes in the table are relative. For example, CTR's -2.4% is relative, and in points CTR fell 0.2pp.

The result is read in four steps.

1. **Find what changed in the slates.** MMR swapped some of ranking's highest-scored videos for lower-scored ones that differ more from the videos already chosen. Every diversity gain comes from such a swap (See 6.2.2).
2. **Read the diversity block.** All three metrics moved in the intended direction. Entropy rose from 0.64 to 0.95. Creator diversity rose from 40% to 60%. Intra-list similarity fell from 0.72 to 0.45.
3. **Read the user block.** CTR fell from 8.5% to 8.3%. The swapped-in videos had lower ranking scores than the ones they replaced. So this drop is the price of the swaps. Watch time rose 3.6%, and DAU rose 0.5%. The engagement rate fell 0.1pp.
4. **Decide.** The decision is to ship. Watch time is the primary goal, and it rose 3.6%. DAU did not fall, so the test shows no harm to retention. All three diversity metrics moved in the intended direction.

The figure shows the same result as two blocks of bars. Each block has its own scale, because the diversity changes are about ten times larger.

<figure class="viz" id="viz-6-6-1-halves">
<div class="ctl"><button type="button" id="b661b">Both halves</button><button type="button" id="b661u">User metrics only</button><button type="button" id="b661c">CTR only</button></div>
<svg viewBox="0 0 720 334" role="img" aria-label="The A/B result at alpha 0.6 as changes against control: four user metrics on one scale and three diversity metrics on a scale ten times larger"></svg>
<figcaption>Each bar is the relative change against control, and each block has its own scale. Orange marks the proxy metric, blue the business metrics and green the diversity metrics. Press "CTR only" and "User metrics only" to see how a partial report reads.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-6-1-halves'),svg=f.querySelector('svg');
const Z=330,pc=(a,b)=>100*(b/a-1);
const U=[['CTR',8.5,8.3,'8.5% -> 8.3%','-2.4%','var(--c3)'],['Watch time',195,202,'195 s -> 202 s','+3.6%','var(--c1)'],['Engagement rate',3.2,3.1,'3.2% -> 3.1%','-0.1pp (-3.1% relative)','var(--c1)'],['DAU',10,10.05,'10M -> 10.05M','+0.5%','var(--c1)']];
const D=[['Category entropy',0.64,0.95,'0.64 -> 0.95','+48%'],['Creator diversity',40,60,'40% -> 60%','+20pp (+50%)'],['Intra-list similarity',0.72,0.45,'0.72 -> 0.45','-38%, lower is more varied']];
const bar=(m,y,s,col)=>{const p=pc(m[1],m[2]),w=Math.abs(p)*s,x=p<0?Z-w:Z,tx=p<0?Z+8:Z+w+8;
return `<text x="8" y="${y+14}" fill="var(--ink)" font-size="14">${m[0]}</text><rect x="${x}" y="${y}" width="${w}" height="18" rx="3" fill="${col}" fill-opacity="0.45" stroke="${col}"/><text x="${tx}" y="${y+14}" fill="var(--ink)" font-size="13" stroke="var(--panel)" stroke-width="4" paint-order="stroke">${m[4]}: ${m[3]}</text>`};
const grid=(ts,s,y0,y1)=>ts.map(t=>`<line x1="${Z+t*s}" y1="${y0}" x2="${Z+t*s}" y2="${y1}" stroke="${t?'var(--line)':'var(--mute)'}"/><text x="${Z+t*s}" y="${y1+16}" text-anchor="middle" fill="var(--mute)" font-size="13">${t>0?'+':''}${t}%</text>`).join('');
const hidden=(y,h,txt)=>`<rect x="150" y="${y}" width="560" height="${h}" rx="6" fill="var(--panel)" stroke="var(--mute)" stroke-dasharray="5 4"/><text x="430" y="${y+h/2+5}" text-anchor="middle" fill="var(--mute)" font-size="13">${txt}</text>`;
const msg={b:['Both halves: the CTR drop is the price of the videos swapped out.','The diversity block shows what it bought. Watch time and DAU rose. Decision: ship.'],
u:['User metrics only: CTR -2.4% next to watch time +3.6% and DAU +0.5%.','Users clicked less and watched more. Nothing here shows what the clicks bought.'],
c:['CTR only: -2.4%. Read alone, this looks like a failure.','This view shows neither watch time nor what the CTR bought.']};
const ids=[['b661b','b'],['b661u','u'],['b661c','c']];
const draw=st=>{let s=`<text x="8" y="16" fill="var(--ink)" font-size="14" font-weight="700">User metrics: change against control</text>`;
s+=grid([-3,-2,-1,0,1,2,3],36,24,130);
s+=bar(U[0],28,36,U[0][5]);
if(st==='c')s+=hidden(52,74,'not shown: watch time, engagement rate, DAU');else U.slice(1).forEach((m,i)=>{s+=bar(m,54+26*i,36,m[5])});
s+=`<text x="8" y="176" fill="var(--ink)" font-size="14" font-weight="700">Diversity metrics: change against control</text>`;
if(st==='b'){s+=grid([-50,-25,0,25,50],3,182,262);D.forEach((m,i)=>{s+=bar(m,186+26*i,3,'var(--c4)')})}
else s+=hidden(184,78,'not shown: the diversity block, what the CTR bought');
s+=`<text x="8" y="306" fill="var(--ink)" font-size="14">${msg[st][0]}</text><text x="8" y="326" fill="var(--ink)" font-size="14">${msg[st][1]}</text>`;
svg.innerHTML=s;ids.forEach(([id,k])=>f.querySelector('#'+id).setAttribute('aria-pressed',String(k===st)))};
ids.forEach(([id,k])=>f.querySelector('#'+id).addEventListener('click',()=>draw(k)));draw('b')})();
</script>
</figure>

**The rule.** Report both halves of a re-ranking test. The user block shows the price and what users did. The diversity block shows what the price bought. Neither half alone lets anyone judge the trade.

**What goes wrong.** A report with only the user block shows CTR down 2.4%. Read alone, that looks like a failure, and the report does not show what the swaps produced. A report with only the diversity block leaves out the price, so nobody can say whether the trade was worth it. The diversity block is also a check on the test itself. A stage that only reordered a fixed top 10 would leave all three diversity metrics at their control values (See 6.2.2). So a diversity block stuck at the control values is a reason to check the stage before reading anything else (See 6.4.1).

> KEY: Report both halves of a re-ranking test. Here the price is a 2.4% CTR drop. The diversity block shows what it bought: entropy 0.64 to 0.95, creator diversity 40% to 60%, and intra-list similarity 0.72 to 0.45.

> NOTE: The clickbait example also uses 195 s, but as Monday's watch time per click (See 1.2.1 and 3.2.6). This table's 195 s is per session. The two examples are separate, so do not compare numbers across them.

#### Check yourself

1. Walk through the A/B table. Which numbers are the price, which show what the price bought, and on what grounds does the decision say ship?
2. An online store adds a re-ranking stage that varies the brands on its search page. Clicks fall 2%. What else must the report show, and which store signal plays the role of watch time?
3. A teammate writes "CTR fell 0.2%". What is wrong, and what are the two correct ways to state the change?

<details><summary>Answers</summary>

1. The price is in the user block. CTR fell from 8.5% to 8.3%, a 2.4% drop, because MMR swapped in videos with lower ranking scores. The engagement rate also fell, by 0.1pp. What the price bought is in the diversity block. Entropy rose from 0.64 to 0.95, creator diversity rose from 40% to 60%, and intra-list similarity fell from 0.72 to 0.45. The decision says ship because watch time, the primary goal, rose 3.6%, and DAU did not fall.
2. It must show both halves. The diversity half is brand diversity, the store's version of creator diversity, plus intra-list similarity on product embeddings (See 6.8.3). The role of watch time goes to the store's slower and more reliable signal: purchases that are not returned (See 1.2.1). The report must show whether that signal rose.
3. The change from 8.5% to 8.3% is a drop of 0.2 percentage points. Relative to 8.5%, it is a drop of 2.4%. "0.2%" mixes the two: it takes the point difference and gives it a percent sign. Write "0.2pp" or "2.4% relative".

</details>

*Source: core 5.3 (Measuring Re-Ranking Impact; Engagement Metrics: A/B Test; Decision: SHIP); core 5.2 (MMR Algorithm); core 5.1 (Selection, Not Sorting); qa Q100; review R01 #15.*

### 6.6.2 Metric hierarchy: defending a CTR drop

**The question.** The A/B test shows CTR down 2.4% and watch time up 3.6%. Why is that an improvement and not a regression? And what do you show a VP who sees only the CTR line and says "kill it"?

CTR down with watch time up is an improvement, because CTR is a proxy and watch time is what the platform sells. Users who click less and watch more are clicking on things they actually wanted. The case to the VP places each metric in a hierarchy, and then follows the hierarchy.

> EXAMPLE: The four user metrics of the test, by tier.
>
> | Metric | Tier | Why it sits in that tier | Change in the test |
> |---|---|---|---|
> | CTR | proxy | cheap and fast, and easy to raise with clickbait | -2.4% |
> | Watch time | business | what the platform sells | +3.6% |
> | Engagement rate | business | sparse, but high value | -0.1pp |
> | DAU | business | the retention check | +0.5% |

A proxy metric is a measurable signal used in place of what the platform cares about. A business metric is the thing the platform cares about, or the closest measure of it. A proxy is useful because it is fast. Its risk is that a system can raise it without raising the real goal.

> NOTE: Section 7 sorts the same metrics a second way, by their role in a test (See 7.8.2). There, watch time and CTR are primary metrics, DAU is a guardrail, and "business metrics" means revenue. The tiers in this topic answer a different question: is the metric a fast stand-in, or close to what the platform sells?

The CTR drop is not a loss here. The reason comes in four steps:

1. CTR counts clicks per impression. A click comes seconds after the impression, so CTR is the fastest signal the platform has.
2. A click can come without satisfying anyone. A shocking thumbnail gets the click, and the viewer leaves after 6 seconds. A model trained on clicks alone becomes a clickbait optimizer (See 1.2.1).
3. Watch time measures what happens after the click. The platform sells watching, so watch time sits above CTR in the hierarchy.
4. In the test, users clicked less and watched more. So the clicks that remained went to videos they wanted to watch. The metric the platform sells improved, while its proxy got worse.

**The argument, in order.** The VP sees one line: CTR -2.4%. Show the VP four facts, in this order:

1. CTR is a proxy for satisfaction. It is not satisfaction itself.
2. Watch time, the thing the platform sells, is up 3.6%.
3. DAU is up 0.5%, so retention is not being harmed.
4. Here is what the CTR bought: the diversity block. Entropy rose from 0.64 to 0.95, creator diversity from 40% to 60%, and intra-list similarity fell from 0.72 to 0.45.

The order matters. Step 1 changes how the CTR line is read. Steps 2 and 3 then show watch time and DAU moving the right way. Step 4 comes last, so the VP sees what the CTR bought after the price has been explained.

DAU has a special role in step 3. A ranking change rarely moves DAU measurably in a two-week test, because most users return out of habit. So the test only checks that DAU did not fall. A metric used this way is called a guardrail (See 7.8.2).

**What goes wrong.** The argument holds only because watch time and DAU moved the right way. Suppose watch time had fallen together with CTR. Then users clicked less and also watched less, and steps 2 and 3 would fail. So the hierarchy does not justify ignoring every CTR drop. It justifies this one, because the metric the platform sells went up.

> NOTE: The engagement rate is a business metric too, and it fell 0.1pp (3.1% relative). The ship decision rests on watch time, the primary goal, and on DAU, the retention check. It does not weigh the engagement drop.

> PITFALL: Answering the VP with "we should look at all the metrics". That is the right instinct, and it is not yet an argument. The argument names the tier of each metric, shows watch time and DAU moving the right way, and then shows what the CTR bought.

> KEY: CTR is a proxy, and watch time is what the platform sells. CTR down 2.4% with watch time up 3.6% means users click less and watch more. The case for shipping holds only because watch time and DAU moved the right way.

**Same pattern elsewhere.** An online store has the same hierarchy. Add-to-cart is fast and plentiful, so it is the store's proxy. A purchase that is not returned is the business result, and it is final only 37 days after the impression (See 1.2.1). A change that lowers add-to-cart and raises kept purchases reads like this test: the proxy fell, and the business result rose. In both systems the fastest signal is the proxy, and the slowest, most reliable signal is closest to the goal.

#### Check yourself

1. Walk through the four-step argument for the VP. What does each step add, and why does the order matter?
2. A job site's new re-ranking stage lowers the rate of "applied", which is fast and plentiful. It raises "shortlisted by the employer", which arrives days later and is closer to real value. A director wants to roll the stage back because applications fell. What do you say?
3. Suppose the test had shown CTR -2.4% and watch time -1.0%, with the same diversity block. Does the argument still hold?

<details><summary>Answers</summary>

1. Step 1 says that CTR is a proxy for satisfaction, so a CTR drop is not yet a loss. Step 2 shows that watch time, the thing the platform sells, rose 3.6%. Step 3 shows that DAU rose 0.5%, so retention was not harmed. Step 4 shows what the CTR bought: entropy 0.64 to 0.95, creator diversity 40% to 60%, and intra-list similarity 0.72 to 0.45. The order matters because the CTR line must be reframed first. Otherwise the business metrics read as an excuse for a loss.
2. "Applied" plays the role of CTR: it is the fast proxy. "Shortlisted" plays the role of watch time, because it is closer to what the site sells. Fewer applications with more shortlists means candidates now apply to openings that suit them. Then check a guardrail on returning users, and show what the drop bought, such as more variety across employers.
3. No. Watch time fell together with CTR, so users clicked less and also watched less. The business metric moved the wrong way, so step 2 fails. The diversity was bought with a real loss, and this result does not support shipping.

</details>

*Source: core 5.3 (Engagement Metrics: the metric hierarchy and the argument to a skeptical stakeholder; Decision: SHIP); core 1.1 (Business Objectives and Metrics); qa Q100; review R01 #20, R01 #15.*

### 6.6.3 The alpha sweep

**The question.** Which value of alpha should ship? And how do you read the table that compares the candidates?

Alpha = 0.6 should ship, because watch time peaks there. The table is read in a fixed order: the control row first, then the diversity columns, then watch time.

A sweep runs the same re-ranking stage at several values of alpha and records the same metrics at each. Alpha weights the relevance term in MMR, so alpha = 1.0 means pure ranking with no diversity (See 6.3.1).

> EXAMPLE: The alpha sweep.
>
> | alpha | Category entropy | Creator diversity | Intra-list similarity | Watch time | Verdict |
> |---|---|---|---|---|---|
> | 1.0 | 0.64 | 40% | 0.72 | 195 s | control: no diversity |
> | 0.8 | 0.70 | 45% | 0.63 | 200 s (+2.6%) | too little diversity |
> | 0.6 | 0.95 | 60% | 0.45 | 202 s (+3.6%) | best watch time |
> | 0.3 | 1.15 | 75% | 0.31 | 198 s (+1.5%) | too much diversity |

The table is read in four steps.

1. **Read the control row first.** At alpha = 1.0, the similarity term has zero weight, so MMR serves ranking's order. The row matches the control of the A/B test: entropy 0.64, creators 40%, similarity 0.72 and watch time 195 s. Every other row is read against it. Without it, "entropy 0.95" has nothing to compare against.
2. **Read the diversity columns.** Entropy rises as alpha falls: 0.64, 0.70, 0.95, 1.15. Creator diversity rises: 40%, 45%, 60%, 75%. Intra-list similarity falls: 0.72, 0.63, 0.45, 0.31. Every entropy value stays under the ceiling for 4 categories, log(4) = 1.386. So none of them points to a bug (See 6.5.3).
3. **Read the watch-time column.** Watch time rises from 195 s to 200 s and 202 s, then falls back to 198 s. So watch time is not monotonic. A column is monotonic when it moves in one direction only as alpha falls. From alpha 0.6 to 0.3, watch time falls 2.0%, because 198 / 202 = 0.980.
4. **Choose the peak of watch time.** Alpha 0.6 gives the most watch time, 202 s. Alpha 0.3 gives the most diversity on all three metrics, and it still loses (See 6.6.4).

Move the slider through the four settings.

<figure class="viz" id="viz-6-6-3-sweep">
<div class="ctl"><label for="s663">alpha</label><input type="range" id="s663" min="0" max="3" step="1" value="2"><output id="o663"></output></div>
<svg viewBox="0 0 720 334" role="img" aria-label="The alpha sweep: entropy, creator diversity, intra-list similarity and watch time at alpha 1.0, 0.8, 0.6 and 0.3, with the chosen setting highlighted"></svg>
<figcaption>Each row is one metric on its own scale, with alpha falling to the right. Only the four measured settings are drawn, joined by straight lines. The three diversity rows keep moving toward more variety, and watch time peaks at alpha 0.6.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-6-3-sweep'),svg=f.querySelector('svg'),r=f.querySelector('#s663'),o=f.querySelector('#o663');
const A=[1.0,0.8,0.6,0.3],V=['the control, with no diversity','too little diversity','best watch time','too much diversity'];
const M=[{n:'Category entropy (higher is more varied)',v:[0.64,0.70,0.95,1.15],lo:0.5,hi:1.5,t:x=>x.toFixed(2)},
{n:'Creator diversity (higher is more varied)',v:[40,45,60,75],lo:30,hi:80,t:x=>x+'%'},
{n:'Intra-list similarity (lower is more varied)',v:[0.72,0.63,0.45,0.31],lo:0.2,hi:0.8,t:x=>x.toFixed(2)},
{n:'Watch time',v:[195,200,202,198],lo:194,hi:204,t:x=>x+' s'}];
const X=a=>170+(1-a)*540;
const draw=()=>{const k=+r.value;o.textContent=A[k].toFixed(1);
const w=M[3].v[k],c=100*(w/195-1);
let s=`<rect x="${X(A[k])-14}" y="48" width="28" height="256" fill="var(--hi)" fill-opacity="0.6"/>`;
s+=`<text x="8" y="20" fill="var(--ink)" font-size="15">alpha ${A[k].toFixed(1)}: ${V[k]}. Watch time ${w} s${k?' ('+(c>0?'+':'')+c.toFixed(1)+'% against control)':''}.</text>`;
M.forEach((m,i)=>{const yt=52+i*70,h=40,Y=v=>yt+h-(v-m.lo)/(m.hi-m.lo)*h;
s+=`<text x="160" y="${yt-6}" fill="var(--ink)" font-size="14" font-weight="700">${m.n}</text>`;
s+=`<rect x="160" y="${yt}" width="400" height="${h}" fill="none" stroke="var(--line)"/>`;
s+=`<text x="152" y="${yt+11}" text-anchor="end" fill="var(--mute)" font-size="13">${m.t(m.hi)}</text><text x="152" y="${yt+h}" text-anchor="end" fill="var(--mute)" font-size="13">${m.t(m.lo)}</text>`;
if(i===0){const yc=Y(Math.log(4));s+=`<line x1="160" y1="${yc}" x2="560" y2="${yc}" stroke="var(--mute)" stroke-dasharray="4 3"/><text x="600" y="${yc+4}" fill="var(--mute)" font-size="13">log(4) = 1.386</text>`}
s+=`<polyline points="${m.v.map((v,j)=>X(A[j])+','+Y(v)).join(' ')}" fill="none" stroke="var(--c1)" stroke-width="2"/>`;
m.v.forEach((v,j)=>{s+=`<circle cx="${X(A[j])}" cy="${Y(v)}" r="${j===k?7:4}" fill="${j===k?'var(--c2)':'var(--c1)'}"/>`});
s+=`<text x="${X(A[k])+12}" y="${Y(m.v[k])+5}" fill="var(--ink)" font-size="13" font-weight="700" stroke="var(--panel)" stroke-width="4" paint-order="stroke">${m.t(m.v[k])}</text>`});
s+=A.map(a=>`<line x1="${X(a)}" y1="304" x2="${X(a)}" y2="310" stroke="var(--mute)"/><text x="${X(a)}" y="326" text-anchor="middle" fill="var(--mute)" font-size="13">${a.toFixed(1)}</text>`).join('');
s+=`<text x="600" y="326" fill="var(--mute)" font-size="13">alpha</text>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The rule.** Include the control row, and read every other row against it. Then choose alpha at the peak of the metric the platform sells. The diversity columns show what each alpha does to the slate. The watch-time column decides.

**Is the direction of the diversity columns guaranteed?** No. In this sweep, all three diversity metrics move one way as alpha falls. That direction is expected, because a lower alpha puts more weight on the similarity penalty. Two mechanisms can still reverse it:

1. **Greedy selection.** MMR fills the slots one at a time and never goes back. A small change in alpha can change an early pick. Every later pick depends on the earlier ones, so the final slate can end up more similar than before.
2. **Label metrics.** Entropy and creator diversity read category and creator labels. MMR never reads a label, because it works on embedding similarity. So a lower alpha can admit a video from a category already in the slate. The video only needs to be far away in embedding space. Then entropy does not rise.

So a diversity column that does not move in one direction is no proof of a bug. Check the pipeline first. Alpha may not reach the scorer, the pool may have changed between runs, or a metric may come from the wrong slate. With the pipeline confirmed, compare the metrics with each other. Suppose a label metric stays flat while intra-list similarity falls. Then MMR is diversifying within categories, along an axis the labels do not record (See 6.5.6).

> WEAK: These two are easy to confuse: a direction that is expected and a direction that is forced. An earlier version of the knowledge base said that diversity "must be monotonic in alpha", so any reversal meant a broken pipeline. A checkpoint answer repeated that claim and was graded correct, and the corrected version has not been tested since. The test that separates the two: name a mechanism that could reverse the column. Greedy selection and label metrics are two such mechanisms. So the direction is expected, and a reversal is a reason to check the pipeline.

**What goes wrong.** A team that treats the direction as forced calls a reversed column a bug. It then searches the pipeline for a fault that may not exist, while MMR works as designed. A team that drops the control row cannot read any row, because 0.95 entropy could then be a gain or a loss.

> KEY: In the sweep, diversity keeps rising as alpha falls, and watch time peaks at alpha 0.6 (202 s). So alpha 0.6 ships. The most diverse setting, alpha 0.3, gives 2.0% less watch time.

#### Check yourself

1. Walk through the sweep in reading order: the control row, the diversity columns, then watch time. Why does alpha 0.6 win?
2. A job site sweeps alpha for its re-ranking stage. Employer diversity rises at every step as alpha falls. Applications per user rise at first and then fall. How do you pick alpha, and which row must the table include?
3. A rerun of the sweep shows entropy at alpha 0.3 below its value at alpha 0.6, while intra-list similarity still falls. Is the pipeline broken?

<details><summary>Answers</summary>

1. The control row, alpha 1.0, gives the baseline: entropy 0.64, creators 40%, similarity 0.72 and watch time 195 s. Down the diversity columns, all three metrics move toward more variety as alpha falls, and every entropy stays under log(4) = 1.386. Watch time rises to 202 s at alpha 0.6 and falls to 198 s at 0.3, a 2.0% drop from the peak. So alpha 0.6 wins as the peak of watch time. Alpha 0.3 has more diversity and less watch time.
2. Pick the alpha where applications per user peak. Applications play the role of watch time, and employer diversity plays the role of the diversity columns. The most diverse setting gives fewer applications, so it loses, as alpha 0.3 does for video. The table must include alpha 1.0, the control row with no diversity term, so every other row has a baseline.
3. Not necessarily, because the direction is only expected. First check the pipeline. Alpha must reach the scorer, the pool must not change between runs, and the metric must come from the served slate. With the pipeline confirmed, entropy that falls while intra-list similarity also falls means MMR is diversifying within categories. It picks videos that share a category and are far apart in embedding space (See 6.5.6).

</details>

*Source: core 5.3 (Tuning alpha for Optimal Trade-Off); core 5.2 (MMR and Entropy Are Not Connected: The Diagnostic Signature; Where they actually meet); qa Q95, Q98; weakness 05 (taught wrong and graded correct: diversity monotonic in alpha).*

### 6.6.4 Diversity is an instrument, not a goal

**The question.** Alpha 0.3 wins all three diversity metrics in the sweep. Why does it lose to alpha 0.6?

Alpha 0.3 loses because watch time falls there. The platform is paid for watching, and diversity has value only through its effect on watching. At 0.3, diversity rises further and watch time falls, so the extra diversity no longer turns into watching.

> EXAMPLE: The last two rows of the sweep.
>
> | alpha | Category entropy | Creator diversity | Intra-list similarity | Watch time |
> |---|---|---|---|---|
> | 0.6 | 0.95 | 60% | 0.45 | 202 s |
> | 0.3 | 1.15 | 75% | 0.31 | 198 s |
>
> All three diversity numbers are better at 0.3. Watch time is 4 s lower, a drop of 2.0%.

Watch time is the net of two effects. Follow them as alpha falls.

1. A lower alpha moves weight from relevance to the similarity penalty. So MMR swaps more of ranking's high-scored, redundant videos for lower-scored, dissimilar ones.
2. Each swap brings a gain from variety: the user sees less repetition in the slate.
3. Each swap also has a loss. The swapped-in video has a lower ranking score than the one it replaced, so it matches this user less well. This is the loss of relevance.
4. Watch time changes by the gain minus the loss. From alpha 1.0 to 0.6, the gain is larger, and watch time rises 3.6%. From 0.6 to 0.3, the loss grows faster than the gain, and watch time falls 2.0%.
5. The diversity metrics read the slate directly, so they keep moving toward more variety as alpha falls, as expected (See 6.6.3). Watch time is the difference of two effects that both grow as alpha falls. A difference of two growing curves can peak.

The figure draws this mechanism as two curves and their difference. The shapes are an illustration, and the measured values are in the sweep.

<figure class="viz" id="viz-6-6-4-net">
<svg viewBox="0 0 720 270" role="img" aria-label="Illustration: a gain from variety and a loss of relevance both grow as alpha falls, and their difference rises, peaks at alpha 0.6 and then falls"></svg>
<figcaption>Illustration, not measured data. The shapes are chosen only to show how the difference of two growing effects can peak. The measured watch times are in the sweep in 6.6.3.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-6-4-net'),svg=f.querySelector('svg');
const G=d=>1-Math.exp(-4*d),L=d=>1.0095*d*d,N=d=>G(d)-L(d);
const X=d=>80+d/0.7*440,Y=v=>240-v*170;
const path=fn=>{let p='';for(let i=0;i<=70;i++){const d=i/100;p+=(i?' L':'M')+X(d).toFixed(1)+' '+Y(fn(d)).toFixed(1)}return p};
let pk=0;for(let i=0;i<=700;i++){if(N(i/1000)>N(pk))pk=i/1000}
let s=`<text x="8" y="20" fill="var(--ink)" font-size="14">Two effects grow as alpha falls. Watch time moves by their difference.</text>`;
s+=`<text x="8" y="40" fill="var(--mute)" font-size="13">Dashed line: the difference peaks at alpha ${(1-pk).toFixed(1)}, where the measured watch time also peaks.</text>`;
s+=`<line x1="80" y1="240" x2="520" y2="240" stroke="var(--mute)"/>`;
for(let i=0;i<=7;i++){const d=i/10;s+=`<line x1="${X(d)}" y1="240" x2="${X(d)}" y2="246" stroke="var(--mute)"/><text x="${X(d)}" y="262" text-anchor="middle" fill="var(--mute)" font-size="13">${(1-d).toFixed(1)}</text>`}
s+=`<text x="536" y="262" fill="var(--mute)" font-size="13">alpha</text>`;
s+=`<line x1="${X(pk)}" y1="240" x2="${X(pk)}" y2="${Y(N(pk))}" stroke="var(--c2)" stroke-dasharray="5 4"/>`;
s+=`<path d="${path(G)}" fill="none" stroke="var(--c4)" stroke-width="2.5"/><path d="${path(L)}" fill="none" stroke="var(--c3)" stroke-width="2.5"/><path d="${path(N)}" fill="none" stroke="var(--c2)" stroke-width="3.5"/>`;
s+=`<text x="528" y="${Y(G(0.7))+5}" fill="var(--c4)" font-size="13">gain from variety</text><text x="528" y="${Y(L(0.7))-4}" fill="var(--c3)" font-size="13">loss of relevance</text><text x="528" y="${Y(N(0.7))+16}" fill="var(--c2)" font-size="13">net = gain - loss</text>`;
svg.innerHTML=s})();
</script>
</figure>

**The plain version**, for a junior engineer: "We are not trying to make the list diverse. We are trying to make people watch. Diversity does that up to a point, and past that point it just removes things they wanted."

**The rule.** A terminal metric is one the platform values for itself, such as watch time. An instrumental metric has value only through its effect on a terminal one, such as diversity. Do not maximize an instrumental metric. Find the point where it stops turning into the terminal metric.

**What goes wrong.** A team that maximizes diversity ships alpha 0.3. Its slates get the highest entropy (1.15), the most creators (75%) and the lowest similarity (0.31). They also get 2.0% less watch time than alpha 0.6. Nobody is paid to maximize entropy.

> WEAK: These two are easy to confuse: the question "why ship despite the CTR drop?" and the question "why 0.6 and not 0.3?". Each needs its own argument. The first needs the metric hierarchy: CTR is a proxy, and watch time and DAU moved the right way (See 6.6.2). The second needs the instrument idea: diversity counts only while it raises watch time. "Look at all the metrics" answers neither, and in a past checkpoint both questions received that answer.

> KEY: Diversity is instrumental, and watch time is terminal. Lower alpha only while watch time rises. In the sweep, that stops at alpha 0.6.

**Same pattern elsewhere.** The same logic applies to recall in retrieval, to model capacity and to any guardrail metric. None of them is the goal, so none of them is pushed to its maximum. Each is worth raising only while it serves the terminal metric.

#### Check yourself

1. Walk through why watch time peaks while the diversity metrics keep moving one way. Name the two effects, and say which one is larger on each side of alpha 0.6.
2. An online store can raise brand diversity on its search page as far as it likes, by lowering alpha. Which number decides where to stop, and why?
3. Alpha 0.3 still beats the control on watch time: 198 s against 195 s. Why not ship it?

<details><summary>Answers</summary>

1. Lowering alpha makes MMR swap more high-scored, redundant videos for lower-scored, dissimilar ones. Each swap brings a gain from variety and a loss of relevance. The diversity metrics read the slate, so they improve with every swap. Watch time is the gain minus the loss. Between alpha 1.0 and 0.6 the gain is larger, and watch time rises to 202 s. Below 0.6 the loss grows faster, and watch time falls to 198 s at 0.3.
2. The store's terminal metric decides, such as purchases that are not returned. Brand diversity is instrumental. Lower alpha only while that purchase metric rises, and stop at its peak.
3. The choice is between settings of alpha, and 0.6 beats 0.3. At 0.3 watch time is 198 s, against 202 s at 0.6: 4 s, or 2.0%, less. Alpha 0.3 buys more diversity and gets less watching for it.

</details>

*Source: core 5.3 (Tuning alpha: the watch-time column; Diversity Is an Instrument, Not a Goal); core 5.2 (The Diversity-Relevance Trade-Off); qa Q95, Q100; review R01 #20; weakness 05 (one general frame applied to two questions).*

### 6.6.5 When a tuned constant stops working

**The question.** Six months after shipping alpha = 0.6, watch time has drifted down 4%. Nobody has touched the re-ranking config. Where do you look?

Look at the inputs of re-ranking: the candidate pool, the embeddings and the users. "Nobody changed the config" is a reason to suspect alpha. The data around alpha moved, and alpha stayed fixed.

A constant can stop working without anyone changing it. The steps:

1. Alpha = 0.6 was measured, not derived. The sweep found it as the peak of watch time (See 6.6.3).
2. That peak belongs to the data of that time: the videos in the pool, the embeddings, and the mix of users.
3. The data moves. The content mix changes, embeddings are retrained, and new users arrive. So the watch-time curve moves, and its peak can move with it.
4. The config still says 0.6. So a config that nobody touched can still be the cause.

So a tuned constant is a measurement with an expiry date. Five causes can produce the same drop:

> EXAMPLE: One symptom, five causes. Watch time is down 4%, and the config is unchanged.
>
> | # | Cause | What changed | What to measure |
> |---|---|---|---|
> | 1 | Catalog drift | the content mix, so the same alpha gives different diversity | the category mix of the 50-candidate pool, now against six months ago |
> | 2 | Embedding staleness | the item embeddings were retrained or drifted, so a similarity of 0.45 no longer means what it meant | the whole distribution of intra-list similarity, not only its mean |
> | 3 | Upstream change | retrieval or ranking, so the pool changed while re-ranking did not | the entropy of the pool before MMR runs |
> | 4 | User mix shift | more new users, or a season | the metric split by user segment, before any conclusion about the model |
> | 5 | The peak moved | the curve that 0.6 was measured on | a new alpha sweep |

**The discriminator: measure the inputs, not the output.** Every cause produces the same falling watch-time line. So the line cannot say which cause is at work. The causes separate only at the inputs. Causes 1 and 3 show in the pool, and cause 2 in the embeddings. Cause 4 shows in the user mix, and cause 5 in the curve itself.

<figure class="viz" id="viz-6-6-5-inputs">
<svg viewBox="0 0 720 290" role="img" aria-label="Five causes of a 4 percent watch-time drift, grouped by the input where each one shows: the pool, the embeddings, the user mix and the curve itself, all feeding one identical output">
<defs><marker id="arr-6-6-5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="4" y="6" width="420" height="64" rx="8"/><rect x="4" y="76" width="420" height="64" rx="8"/><rect x="4" y="146" width="420" height="64" rx="8"/><rect x="4" y="216" width="420" height="64" rx="8"/>
</g>
<rect x="490" y="96" width="226" height="94" rx="8" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<g font-size="14" font-weight="700" fill="var(--ink)">
<text x="16" y="26">The pool of 50 candidates</text><text x="16" y="96">The embeddings</text><text x="16" y="166">The user mix</text><text x="16" y="236">The curve itself</text>
<text x="603" y="118" text-anchor="middle">The output</text>
</g>
<g font-size="13" fill="var(--ink)">
<text x="16" y="44">1. catalog drift: category mix now vs six months ago</text><text x="16" y="61">3. upstream change: pool entropy before MMR runs</text>
<text x="16" y="114">2. embedding staleness: the whole distribution of</text><text x="16" y="131">intra-list similarity, not only its mean</text>
<text x="16" y="184">4. user mix shift: split the metric by user segment</text><text x="16" y="201">(more new users, or a season)</text>
<text x="16" y="254">5. the peak moved: rerun the alpha sweep</text><text x="16" y="271">(0.6 was measured on older data)</text>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="603" y="138">watch time down 4%</text><text x="603" y="156">over six months: the same</text><text x="603" y="174">line for all five causes</text></g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-6-6-5)"><path d="M426 38 L486 120"/><path d="M426 108 L486 134"/><path d="M426 178 L486 156"/><path d="M426 248 L486 170"/></g>
<g font-size="13" fill="var(--c2)"><text x="490" y="226">The output cannot tell the</text><text x="490" y="244">causes apart. Measure the</text><text x="490" y="262">inputs on the left.</text></g>
</svg>
<figcaption>Left: the four inputs, and the causes that show in each. Right: the one output that every cause produces. A measurement on the left separates the causes, and the output never can.</figcaption>
</figure>

Cause 5 follows from how 0.6 was chosen. Anything chosen by measurement needs re-tuning on a schedule, because the curve it sits on belongs to data that moves. This system re-tunes its re-ranking parameters once a quarter (See 8.5.1).

**What goes wrong.** A team that reads "config unchanged" as "re-ranking is fine" looks everywhere except at the tuned constant. A team that studies only the falling line can name causes, and it cannot choose between them.

> WEAK: These two are easy to confuse: naming a possible cause, and telling the causes apart. Any of the five causes is easy to name. The useful step is a measurement that separates them. The falling line cannot be that measurement, because it looks the same under all five. A second confusion comes from the report. "Nobody changed the config" reads as proof that re-ranking is fine. In fact it is the reason to suspect the tuned constant.

> KEY: A tuned constant is a measurement with an expiry date. Measure the inputs when a metric drifts with no config change: the pool, the embeddings and the user mix. Then rerun the sweep.

**Same pattern elsewhere.** The value 0.6 belongs to this platform. A product where users arrive with narrower intent, such as search instead of a feed, will have its peak elsewhere. Only the same sweep finds it. The discrimination rule also holds for drift in any model (See 9.4.1). Every kind of drift produces the same falling online number. The kinds separate only when inputs, scores and base rates are checked one at a time (See 9.4.2). Retrieval's low-recall diagnosis uses the same rule (See 4.11.2).

#### Check yourself

1. Walk through the five causes. For each, name the measurement that tests it. Why does the falling watch-time line not help you choose?
2. An online store tuned the alpha of its search re-ranking a year ago. Purchases per search have drifted down, and the config is unchanged. Which inputs do you measure first?
3. A teammate wants to lower alpha to 0.5 today, "to get the diversity back". What do you ask for first?

<details><summary>Answers</summary>

1. Catalog drift: compare the category mix of the 50-candidate pool with six months ago. Embedding staleness: look at the whole distribution of intra-list similarity, not only its mean. Upstream change: measure the pool's entropy before MMR runs. User mix shift: split the metric by user segment. The peak moved: rerun the alpha sweep. The watch-time line falls 4% under all five causes, so it cannot separate them. Only the inputs differ.
2. The same inputs, renamed for the store. Measure the product mix of the candidate pool against a year ago, and the distribution of product-embedding similarity. Measure the pool before re-ranking runs, and the shopper mix by segment and season. Then rerun the alpha sweep, judged on purchases. The unchanged config is the reason to suspect the tuned alpha.
3. Measurements of the inputs, before any change: the pool's category mix, the similarity distribution, the pool's entropy before MMR, and the segment split. With those in hand, a new sweep shows where the peak is now. A guess of 0.5 is a new constant with no measurement behind it.

</details>

*Source: core 5.3 (When a Tuned Constant Stops Working; Note the shape, not the number); core 5.2 (When Diversity Does Not Move: the discriminator); core 6.6 (Retraining Schedule); qa Q96; review R01 #11; weakness 05 (production debugging under time pressure).*

#### What to remember

- The A/B test compared alpha = 0.6 with ranking only. CTR went from 8.5% to 8.3% (-2.4%), watch time from 195 s to 202 s (+3.6%), and DAU rose 0.5%.
- Its diversity block: entropy 0.64 to 0.95, creator diversity 40% to 60%, and intra-list similarity 0.72 to 0.45. Report both halves, because a CTR drop alone reads as a failure.
- CTR is a proxy. Watch time, engagement rate and DAU are business metrics, and DAU is the retention check. The case for shipping holds only because watch time and DAU moved the right way.
- In the sweep, diversity rises as alpha falls. Watch time peaks at alpha 0.6 (202 s) and falls to 198 s at 0.3 (-2.0%), so alpha 0.6 ships.
- Diversity moving in one direction is expected, and it is not guaranteed. A reversed column is a reason to check the pipeline, and it is no proof of a bug.
- Diversity is instrumental, and watch time is terminal. Push diversity only while watch time rises.
- A tuned constant is a measurement with an expiry date. For a drift with no config change, first measure the pool, the embeddings and the user mix. Then rerun the sweep.

## 6.7 Business constraints: nudge or guarantee

Modules 6.3 to 6.6 used re-ranking for one job, diversity, controlled by one number, alpha. Re-ranking also enforces business rules. A slate must carry exactly one ad. Flagged videos must never appear. No creator may take more than two slots. New creators should get some exposure. These rules differ in kind. Some are guarantees: they must hold in every slate. Others are nudges: they only need to hold on average. This module shows that the two kinds need different mechanisms. A change to a score can deliver a nudge, and only a hard rule can deliver a guarantee. The module comes after 6.6, because alpha, the knob tuned there, is the clearest example of a nudge.

### 6.7.1 A score adjustment cannot deliver a guarantee

**The question.** A new rule arrives for the re-ranking stage. Should it be built as a score adjustment, such as a penalty or a boost, or as a hard rule? How do you decide?

Decide first whether the rule is a nudge or a guarantee. A score adjustment changes what is likely. Only a hard rule changes what is possible.

> EXAMPLE: Two requests reach the re-ranking team on the same day.
>
> | Request | Its key word | Kind |
> |---|---|---|
> | Legal: "exactly 1 ad in the top 10" | exactly | guarantee: it must hold in every slate |
> | Product: "more videos from new creators" | more | nudge: it must hold on average |

Follow a score adjustment through the selection loop:

1. MMR fills each slot with the candidate that has the highest score at that moment (See 6.3.2).
2. A penalty or a boost changes one candidate's score by a fixed amount.
3. Whether that candidate wins still depends on the scores of the other candidates in this request.
4. The other candidates change from request to request. So the adjusted candidate wins in some slates and loses in others. The rule holds on average, and only on average.

Now follow a hard rule:

1. A filter removes candidates from the pool before MMR runs. A removed candidate cannot be picked in any request.
2. A quota check runs inside the selection loop. It skips any candidate that would break a count, such as a third video from one creator.
3. A reserved slot removes one place from MMR's selection. That slot holds an ad in every slate.

None of the three depends on a score. So each holds in every request.

The words of a rule tell you its kind. "Exactly", "at most" and "never" describe a count or a filter, and no penalty weight delivers them. The full set for this system:

| Constraint | Mechanism | Guaranteed? |
|---|---|---|
| Exactly 1 ad in the top 10 | reserve the slot, or a quota check inside the loop | yes |
| At most 2 per creator | quota check: skip a candidate whose creator is full | yes |
| No flagged content | exclude from the pool before selection starts | yes |
| Promote new creators | score boost inside the MMR term | no, expectation only |
| More category variety | lower alpha | no, expectation only |

The figure places each rule where it acts in the stage.

<figure class="viz" id="viz-6-7-1-where">
<svg viewBox="0 0 720 412" role="img" aria-label="The re-ranking stage as a flow from the pool of 50 to the 10 served, with each business rule placed where it acts and marked as a guarantee or a nudge">
<defs><marker id="arr-6-7-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="4" y="158" width="332" height="144" rx="10" fill="none" stroke="var(--mute)" stroke-dasharray="6 4"/>
<text x="14" y="178" font-size="13" fill="var(--mute)">Selection loop</text>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="8" y="8" width="322" height="34" rx="6"/><rect x="8" y="60" width="322" height="34" rx="6"/><rect x="8" y="112" width="322" height="34" rx="6"/>
<rect x="14" y="186" width="310" height="48" rx="6"/><rect x="14" y="256" width="310" height="34" rx="6"/>
<rect x="8" y="320" width="322" height="34" rx="6"/>
</g>
<rect x="8" y="372" width="322" height="34" rx="6" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<g font-size="13" fill="var(--ink)">
<text x="20" y="30">50 scored candidates from ranking</text>
<text x="20" y="82">Filter: remove flagged videos</text>
<text x="20" y="134">Reserve slot k for an ad</text>
<text x="24" y="206">MMR score, for each of the other 9 slots:</text><text x="24" y="224">alpha x s(c) - (1 - alpha) x max_j sim(c, j)</text>
<text x="24" y="278">Quota check: skip if the creator is full</text>
<text x="20" y="342">Ordering step: place the chosen 10</text>
<text x="20" y="394">10 served</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-6-7-1)"><path d="M250 42 V56"/><path d="M250 94 V108"/><path d="M250 146 V182"/><path d="M250 234 V252"/><path d="M250 290 V316"/><path d="M250 354 V368"/></g>
<g font-size="13" text-anchor="middle" fill="var(--ink)">
<rect x="350" y="66" width="86" height="22" rx="4" fill="var(--c4)" fill-opacity="0.25" stroke="var(--c4)"/><text x="393" y="82">guarantee</text>
<rect x="350" y="118" width="86" height="22" rx="4" fill="var(--c4)" fill-opacity="0.25" stroke="var(--c4)"/><text x="393" y="134">guarantee</text>
<rect x="350" y="190" width="86" height="22" rx="4" fill="var(--c3)" fill-opacity="0.25" stroke="var(--c3)"/><text x="393" y="206">nudge</text>
<rect x="350" y="214" width="86" height="22" rx="4" fill="var(--c3)" fill-opacity="0.25" stroke="var(--c3)"/><text x="393" y="230">nudge</text>
<rect x="350" y="262" width="86" height="22" rx="4" fill="var(--c4)" fill-opacity="0.25" stroke="var(--c4)"/><text x="393" y="278">guarantee</text>
<rect x="350" y="326" width="86" height="22" rx="4" fill="var(--c4)" fill-opacity="0.25" stroke="var(--c4)"/><text x="393" y="342">guarantee</text>
</g>
<g font-size="13" fill="var(--ink)">
<text x="446" y="82">No flagged content</text>
<text x="446" y="134">Exactly 1 ad in the top 10</text>
<text x="446" y="206">More category variety: lower alpha</text>
<text x="446" y="230">Promote new creators: boost relevance</text>
<text x="446" y="278">At most 2 per creator</text>
<text x="446" y="342">The ad never in slot 1</text>
</g>
<g font-size="13" fill="var(--mute)"><text x="350" y="22">Green: a guarantee, holds in every slate.</text><text x="350" y="40">Orange: a nudge, holds on average.</text></g>
</svg>
<figcaption>Left: the stage from the pool of 50 to the 10 served. Right: each rule at the step where it acts. Every guarantee sits in a filter, a reserved slot, a quota check or the ordering step, and both nudges sit inside the MMR score.</figcaption>
</figure>

This is the same argument as the one about MMR and entropy: a count is not a distance (See 6.5.6). MMR works on embedding similarity, a measure of how close two videos are in embedding space. "At most 2 per creator" is a count over creator labels. So a hard label rule goes into an explicit quota check inside the selection loop. Tuning alpha cannot deliver it.

None of these rules needs retraining. Quotas, filters, reserved slots and alpha are all config. That is the operational reason re-ranking is a stage of its own (See 6.2.5).

**What goes wrong.** A guarantee built as a score adjustment holds in some slates and fails in others. No error is raised when it fails. Which slates fail depends on the scores in each request. A penalty fails where the penalized video scores high or its competition is weak. A boost fails where the boosted item scores low or its competition is strong. The moderation penalty shows the worst case in numbers (See 6.7.2).

> KEY: A score adjustment changes what is likely. Only a hard rule changes what is possible. So "exactly", "at most" and "never" go into filters, quota checks and reserved slots, and never into a penalty.

#### Check yourself

1. Walk through why a boost cannot guarantee "exactly 1 ad in the top 10". What does a reserved slot change?
2. A job site must show at most 2 openings per employer. It would also like more remote roles across its slates. Which is a guarantee and which is a nudge, and which mechanism fits each?
3. A news app's editor asks for "at least 2 local stories on every front page". The team proposes a relevance boost for local stories. Will that deliver it?

<details><summary>Answers</summary>

1. A boost raises the ad's score by a fixed amount. MMR still picks the highest score at each slot, and the other candidates differ in every request. So in some requests the boosted ad still loses every slot, and that slate has no ad. A reserved slot removes one place from MMR's selection and puts an ad there. MMR fills the other 9, so every slate has exactly one ad.
2. "At most 2 openings per employer" is a count, so it is a guarantee. A quota check skips any opening whose employer already has 2 in the slate. "More remote roles" holds only on average, so it is a nudge. A boost to the relevance of remote roles serves it, as a boost serves new creators. A floor such as "at least one remote role in every slate" would turn it into a quota too.
3. No. A relevance boost is a nudge. It raises the chance that a local story wins a slot, but the other stories differ in every request. So some front pages still get fewer than 2 local stories. "At least 2 on every page" is a count, so it needs a quota, for example two slots reserved for local stories.

</details>

*Source: core 5.3 (Business Constraints: What MMR Can and Cannot Guarantee); core 5.2 (MMR and Entropy Are Not Connected: When you do want counts inside the algorithm); core 5.1 (Re-Ranking vs Ranking: changed without retraining); qa Q85, Q93.*

### 6.7.2 Ads, moderation, new creators and ordering rules

**The question.** How is each business rule built in the re-ranking stage, and what breaks when the wrong mechanism is used?

Each guarantee gets a hard rule: a reserved slot for the ad, a filter for moderation, and a quota for counts. A nudge keeps its score adjustment. A guarantee built from a score adjustment fails in some slates. For moderation, those are the slates that the most people see.

Two kinds of rule here have common names (See 1.3.1). A cap per creator, such as at most 2 of the 10, is a **fairness** rule: it stops one creator from taking the slate. A share of recent videos, such as at least 1 of the 10 under a day old, is a **freshness** rule. Both are counts over the slate, so both are guarantees and get a quota. Ranking can still use a video's age as a feature, but only the slate can guarantee the share.

**Ads: a guarantee, so a hard rule.**

```
Wrong:       penalize slates with no ad, and hope one wins a slot
Right:       reserve slot k for an ad, and run MMR over the other 9 slots
Also right:  after selection, if no ad is present, swap the
             lowest-MMR item for the best-scoring eligible ad
Result:      exactly 1 ad, every time
```

With a reserved slot, the steps are:

1. The re-ranking service marks one slot, say slot 3, as the ad slot.
2. MMR fills the other 9 slots from the pool, as usual.
3. The ad slot receives an ad. So every slate carries exactly one ad, whatever the other candidates score.

The penalty version fails in some slates. The penalty makes a slate without an ad less likely. But an ad still has to win a slot against the other candidates, and in some requests no ad does.

**Moderation: a guarantee, and the worst case of a score adjustment.** Moderation rules decide which videos may be shown. Suppose a teammate builds moderation as a penalty: subtract 0.5 from the relevance of every flagged video before MMR runs. Follow one comparison:

1. A flagged video has relevance 0.98. The penalty brings its score to 0.48.
2. A clean video has relevance 0.45. It keeps 0.45.
3. Assume both are equally similar to the videos already chosen. Then MMR's similarity term is the same for both, and relevance decides.
4. The flagged video's 0.48 is larger than 0.45, so MMR picks the flagged video.

The flagged video won because its relevance was high. The penalty fails for every user who gives the video a score that high. A popular video gets high scores from many users. So unsafe content ships most when it is most popular, which is when the most people see it.

Move the slider to change the flagged video's relevance.

<figure class="viz" id="viz-6-7-2-moderation">
<div class="ctl"><button type="button" id="b672p">Penalty of 0.5</button><button type="button" id="b672f">Filter before MMR</button><label for="s672">Flagged video's relevance</label><input type="range" id="s672" min="50" max="100" step="1" value="98"><output id="o672"></output></div>
<svg viewBox="0 0 720 256" role="img" aria-label="A flagged video against a clean video at relevance 0.45: with a 0.5 penalty the flagged video wins whenever its relevance is above 0.95, and with a filter it never enters the pool"></svg>
<figcaption>The start is the worked case: relevance 0.98 becomes 0.48 and beats the clean video's 0.45. Under the penalty, the flagged video wins exactly when it is most popular. Press "Filter before MMR": then no relevance gets it into the slate.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-7-2-moderation'),svg=f.querySelector('svg'),r=f.querySelector('#s672'),o=f.querySelector('#o672'),bp=f.querySelector('#b672p'),bf=f.querySelector('#b672f');
let filt=false;const C=45,P=50,X=v=>170+v*5,h=v=>(v/100).toFixed(2);
const draw=()=>{const rel=+r.value,adj=rel-P;o.textContent=h(rel);
bp.setAttribute('aria-pressed',String(!filt));bf.setAttribute('aria-pressed',String(filt));
const fw=!filt&&adj>C,cw=filt||adj<C;
let s=`<text x="8" y="42" fill="var(--ink)" font-size="14" font-weight="700">Flagged video</text>`;
if(fw)s+=`<text x="8" y="60" fill="var(--c2)" font-size="13" font-weight="700">picked by MMR</text>`;
if(filt){s+=`<rect x="170" y="24" width="500" height="26" rx="4" fill="none" stroke="var(--mute)" stroke-dasharray="5 4"/><text x="420" y="42" text-anchor="middle" fill="var(--mute)" font-size="13">removed from the pool before MMR runs</text>`;
s+=`<text x="170" y="70" fill="var(--mute)" font-size="13">relevance ${h(rel)}, but the video is no longer a candidate</text>`}
else{s+=`<rect x="170" y="24" width="${rel*5}" height="26" rx="4" fill="none" stroke="var(--c3)" stroke-dasharray="4 3"/><rect x="170" y="24" width="${adj*5}" height="26" rx="4" fill="var(--c3)" fill-opacity="0.5" stroke="var(--c3)"/>`;
s+=`<text x="170" y="70" fill="var(--ink)" font-size="13">relevance ${h(rel)} minus the 0.50 penalty: score ${h(adj)}</text>`}
s+=`<text x="8" y="108" fill="var(--ink)" font-size="14" font-weight="700">Clean video</text>`;
if(cw)s+=`<text x="8" y="126" fill="var(--c2)" font-size="13" font-weight="700">picked by MMR</text>`;
s+=`<rect x="170" y="90" width="${C*5}" height="26" rx="4" fill="var(--c4)" fill-opacity="0.5" stroke="var(--c4)"/><text x="170" y="136" fill="var(--ink)" font-size="13">relevance 0.45, no penalty: score 0.45</text>`;
if(!filt)s+=`<line x1="${X(C)}" y1="20" x2="${X(C)}" y2="54" stroke="var(--c2)" stroke-dasharray="5 4"/>`;
s+=`<line x1="${X(C)}" y1="86" x2="${X(C)}" y2="120" stroke="var(--c2)" stroke-dasharray="5 4"/>`;
s+=`<line x1="170" y1="150" x2="670" y2="150" stroke="var(--mute)"/>`+[0,25,50,75,100].map(t=>`<line x1="${X(t)}" y1="150" x2="${X(t)}" y2="156" stroke="var(--mute)"/><text x="${X(t)}" y="172" text-anchor="middle" fill="var(--mute)" font-size="13">${h(t)}</text>`).join('');
let l1,l2;
if(filt){l1='MMR picks the clean video at every relevance: the flagged video is not in the pool.';l2='The filter makes the win impossible, and MMR never scores the removed video.'}
else if(adj>C){l1=`MMR picks the flagged video: ${h(adj)} beats 0.45. Unsafe content ships.`;l2='Above relevance 0.95 it always beats this clean video, so it wins when it is popular.'}
else if(adj===C){l1='Equal scores: 0.45 each. Any higher relevance makes the flagged video win.';l2='The penalty sets a popularity threshold. It does not make a win impossible.'}
else{l1=`MMR picks the clean video: 0.45 beats ${h(adj)}.`;l2='The flagged video loses here. Move it above relevance 0.95 and it wins.'}
s+=`<text x="8" y="204" fill="var(--ink)" font-size="14">${l1}</text><text x="8" y="226" fill="var(--ink)" font-size="14">${l2}</text>`;
if(!filt)s+=`<text x="8" y="248" fill="var(--mute)" font-size="13">Both videos are equally similar to the videos already chosen, so relevance decides.</text>`;
svg.innerHTML=s};
bp.addEventListener('click',()=>{filt=false;draw()});bf.addEventListener('click',()=>{filt=true;draw()});r.addEventListener('input',draw);draw()})();
</script>
</figure>

Raising the penalty does not fix this. A larger penalty raises the relevance a flagged video needs before it wins. It only moves the popularity threshold at which the penalty is overcome. The outcome still depends on the other candidates in each request. The fix is to filter flagged videos out of the 50-candidate pool before MMR runs. A filtered video cannot be picked at any relevance. Filtering is also cheaper, because MMR never scores those candidates at all.

> WEAK: These two are easy to confuse: a new question and a settled fact in new words. The moderation penalty looks like a new question. It is the same fact as the ad rule: a score adjustment cannot deliver a guarantee. In a past checkpoint, the ad version was answered correctly and completely. The moderation version, four questions later, was not attempted. The test that separates the two: ask which settled fact applies. Here "never appear" marks a filter, as "exactly 1" marks a reserved slot.

**New creators: a real nudge, and that is fine.** A new creator is one with little history on the platform. The re-ranking stage adds a boost to the relevance term of new-creator videos. The boost raises their chance of winning a slot. So the result is an expectation: "new creators appear in 1-2 slots on average". It is not "always". The product may need a floor, such as at least one new-creator video in every slate. Then the boost becomes a quota and stops being a boost. One way to build the quota follows the ad rule. It reserves a slot for a new-creator video, or it checks the slate after selection and swaps one in when none is present.

**Ordering rules: the ordering step.** "The ad must never be in slot 1" is a rule about arrangement. Choosing the right 10 videos cannot satisfy it. Only placing them can, so it belongs to the ordering step that follows selection (See 6.2.4).

None of these rules needs retraining. Each one is a config change, so the team can apply it the same afternoon (See 6.2.5).

| Rule | Wrong mechanism | What breaks | Right mechanism |
|---|---|---|---|
| Exactly 1 ad in the top 10 | penalize slates with no ad | some slates have no ad | reserve slot k, or swap in the best eligible ad after selection |
| No flagged content | subtract 0.5 from the relevance of flagged videos | a flagged video at 0.98 scores 0.48 and beats a clean video at 0.45 | filter flagged videos out of the pool before MMR |
| At least one new-creator video per slate | a relevance boost | 1-2 per slate on average, and some slates can have none | a quota, for example a reserved slot or a swap after selection |
| The ad never in slot 1 | choosing the right 10 | selection does not place videos | the ordering step |

**What goes wrong.** Each wrong mechanism in the table works in some slates and fails in others, and no error is raised. So a spot check of a few slates can miss the failure. For moderation, the failing slates carry the most popular flagged videos.

> KEY: Build each guarantee as a hard rule. The ad gets a reserved slot, moderation gets a filter before MMR, and counts get a quota. Keep score boosts for nudges, such as new-creator promotion, and report them as averages.

#### Check yourself

1. Walk through the moderation penalty with the numbers. Why does the flagged video at 0.98 win, and why does a larger penalty not fix it?
2. A marketplace must never show listings from banned sellers. A teammate proposes a score penalty of 0.8 for those listings. What do you answer, and which earlier rule is this the same as?
3. A product manager asks for "at least one new-creator video in every slate". The current boost gives 1-2 per slate on average. What changes?

<details><summary>Answers</summary>

1. The penalty turns 0.98 into 0.48, and the clean video keeps 0.45. With equal similarity terms, MMR compares 0.48 with 0.45 and picks the flagged video. Against this clean video, a flagged video wins whenever its relevance is above 0.95, so it ships when it is most popular. A larger penalty only raises that threshold. The outcome still depends on the other candidates in each request. So a penalty changes what is likely, and it cannot make a win impossible. Filtering the video out of the pool before MMR runs makes the win impossible.
2. Filter the listings out of the pool before selection. "Never" marks a filter, and no penalty weight delivers it. A listing with very high relevance can still beat a weak clean listing, even with a 0.8 penalty. This is the same fact as the ad rule and the moderation rule: a score adjustment cannot deliver a guarantee.
3. "At least one in every slate" is a floor, so the boost becomes a quota. Build it like the ad rule. Reserve a slot for a new-creator video, or check after selection and swap one in when none is present. Then every slate has at least one.

</details>

*Source: core 5.3 (Business Constraints: ad placement, moderation, new-creator promotion, ordering constraints); core 5.1 (So When Does the Ordering Matter?; Re-Ranking vs Ranking); qa Q93; weakness 05 (correct knowledge missed under a different framing).; core 5.1 (Why Re-Ranking Exists: fairness and freshness); review R02 #26*

#### What to remember

- Decide first whether a rule is a nudge or a guarantee. A score adjustment changes what is likely, and only a hard rule changes what is possible.
- "Exactly", "at most" and "never" mark counts or filters, and no penalty weight delivers them.
- Exactly 1 ad: reserve a slot and run MMR over the other 9, or swap in the best eligible ad after selection.
- At most 2 per creator: a quota check that skips a candidate whose creator is full.
- No flagged content: filter it out of the pool before MMR. A 0.5 penalty lets a flagged video at 0.98 (score 0.48) beat a clean video at 0.45.
- New-creator promotion is a nudge: a relevance boost that gives 1-2 slots on average. A floor turns it into a quota.
- Ordering rules, such as the ad never in slot 1, need the ordering step. All of these rules are config, so none needs retraining.

## 6.8 Cross-domain transfer

Modules 6.1 to 6.7 used one example: a video feed. This module asks which parts of re-ranking belong to video and which transfer to other systems. The answer has three parts. First, the failure transfers. Any system that scores items one at a time and serves a list can produce near-copies. Second, the algorithm transfers: MMR needs only a relevance score and a pairwise similarity, and each domain in this module has both. Third, the metrics transfer after renaming, because each domain has its own axes along which repetition hurts the user. The module comes last, because transfer needs the whole stage: the failure from 6.1, MMR from 6.3 and the metrics from 6.5.

### 6.8.1 The set-level failure in other domains

**The question.** Which other systems turn good individual scores into a bad list? And what stays the same across them?

The failure appears in every system that scores items one at a time and serves a slate, a list of items shown together, instead of a single answer. Its parts are the same in every domain. Only the axes along which items repeat change.

The cause is a pointwise scorer. A pointwise scorer gives each item a score that depends only on the user and that item. So it has no information about the other items in the list.

> EXAMPLE: The same failure in five domains.
>
> | Domain | What the list looks like | Why it fails |
> |---|---|---|
> | Search | ten results that all cover one reading of an ambiguous query | the user who meant the other reading gets nothing |
> | Job recommendations | ten good-fit openings at one employer | a candidate who does not want that company finds all ten useless |
> | News feed | ten stories about one event | the feed covers one story ten times |
> | E-commerce | ten near-identical black sneakers | the page shows one choice ten times |
> | Dating apps | the model has learned a type | the slate needs range |

Follow the job case through four parts:

1. **A per-item scorer.** The ranker scores each opening for this candidate on its own: right title, right skills, right seniority. Ten openings at one employer each score high, because each one fits.
2. **A failure that exists only in the list.** "Ten openings at one employer" is a fact about the ten together. No single opening's score can contain it (See 6.1.2). For a candidate who does not want that company, all ten fail at once.
3. **A pool bigger than the slate.** The ranker passes on more openings than the page shows. So a final stage has alternatives to choose from.
4. **A choice.** The final stage selects the page from the pool, under rules on the list, such as "at most 2 openings per employer".

Press each domain to see the four parts filled in.

<figure class="viz" id="viz-6-8-1-domains">
<div class="ctl"><button type="button" data-d="0">Video</button><button type="button" data-d="1">Search</button><button type="button" data-d="2">Jobs</button><button type="button" data-d="3">News</button><button type="button" data-d="4">E-commerce</button></div>
<svg viewBox="0 0 720 250" role="img" aria-label="The four parts of the set-level failure, filled in for the chosen domain, with the axes along which items repeat in that domain"></svg>
<figcaption>Press each domain. The four boxes keep their roles in every domain, and only their contents and the axes change. Box 2 is the failure that no per-item score can contain.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-8-1-domains'),svg=f.querySelector('svg');
const T=[['1. Scorer','judges one item'],['2. Failure','only in the list'],['3. Pool','bigger than the slate'],['4. Choice','a final stage selects']];
const D=[{n:'Video feed',b:[['ranking scores each','video for this user','on its own'],['the top 10 repeat','one creator and','one category'],['ranking forwards 50','videos for 10 slots'],['MMR picks 10, under','quotas and filters']],a:'category, creator, format, length'},
{n:'Search',b:[['a query-document','score for each','result'],['ten results cover','one reading of an','ambiguous query'],['more scored results','than the page shows'],['pick a page that','also serves the','other reading']],a:'query interpretation, source, recency'},
{n:'Job recommendations',b:[['predicted apply rate','for each opening'],['ten good-fit openings','at one employer'],['more scored openings','than the page shows'],['at most 2 per','employer, plus MMR','for variety']],a:'employer, seniority, location, function'},
{n:'News feed',b:[['each story scored','on its own'],['ten stories about','one event'],['more scored stories','than the feed shows'],['pick ten that span','several stories','and outlets']],a:'story, outlet'},
{n:'E-commerce',b:[['predicted purchase','probability for','each product'],['ten near-identical','black sneakers'],['more scored products','than the page shows'],['pick ten that vary','in brand and price']],a:'brand, price band, style'}];
const draw=k=>{const d=D[k];let s=`<defs><marker id="arr-6-8-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>`;
s+=`<text x="4" y="20" fill="var(--ink)" font-size="15" font-weight="700">${d.n}</text>`;
T.forEach((t,i)=>{const x=4+i*180;s+=`<rect x="${x}" y="34" width="160" height="150" rx="8" fill="${i===1?'var(--c2)':'var(--soft)'}" fill-opacity="${i===1?0.12:1}" stroke="${i===1?'var(--c2)':'var(--line)'}"/>`;
s+=`<text x="${x+10}" y="56" fill="var(--ink)" font-size="14" font-weight="700">${t[0]}</text><text x="${x+10}" y="74" fill="var(--mute)" font-size="13">${t[1]}</text>`;
d.b[i].forEach((ln,j)=>{s+=`<text x="${x+10}" y="${104+j*19}" fill="var(--ink)" font-size="13">${ln}</text>`});
if(i<3)s+=`<path d="M${x+162} 110 H${x+178}" stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-6-8-1)"/>`});
s+=`<text x="4" y="214" fill="var(--ink)" font-size="14">Axes along which items repeat in this domain:</text><text x="4" y="238" fill="var(--c2)" font-size="15" font-weight="700">${d.a}</text>`;
svg.innerHTML=s;f.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.d===k)))};
f.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.d)));draw(0)})();
</script>
</figure>

The four parts never change. Only the axes change: the directions along which items can repeat.

| Domain | Diversity axes that matter |
|---|---|
| Video | category, creator, format, length |
| Jobs | employer, seniority, location, function |
| Search | query interpretation, source, recency |
| E-commerce | brand, price band, style |
| News | story, outlet |

Job recommendations show the case with several axes at once. "At most 2 openings per employer" is one constraint. "Mix stretch roles with safe matches" is a second, on a different axis. "Some remote, some local" is a third. A single similarity number cannot express all three. So the design runs MMR for soft diversity, and explicit quota rules for the hard constraints (See 6.7.1).

**The rule.** The argument depends only on the function signature. A function signature is the list of inputs a function takes. The ranker's signature is (user, item). Any system that scores (user, item) and then serves a list has this gap. Closing it always takes the same shape: a final stage with a pool larger than the slate.

**What goes wrong.** A team that treats this as a video problem ships a job page with ten openings at one employer. Every opening is a good fit. The page still fails as a whole, for every candidate who does not want that company.

> WEAK: These two are easy to confuse: the video example and the pattern it teaches. A past checkpoint asked for the set-level failure in job recommendations, and it was not attempted. The pattern has four parts: the scorer, the failure in the list, the pool and the choice. Each part exists in any domain that serves a slate. To transfer it, find the four parts in the new domain. Then find the axes with one question: what is the axis along which redundancy hurts this user (See 6.8.3)?

> KEY: A pointwise score cannot contain a failure that exists only in the list. So every system that scores items one at a time and serves a slate needs a final stage that chooses from a pool larger than the slate.

#### Check yourself

1. Walk through the four parts for job recommendations: the scorer, the failure, the pool and the choice.
2. A news app's ranker fills the top 10 with stories about one event. Name the four parts, and two axes along which the slate should vary.
3. A system answers each question with exactly one result. Does it need a set-level stage?

<details><summary>Answers</summary>

1. The scorer rates each opening for the candidate on its own: title, skills and seniority. The failure is ten good-fit openings at one employer. For a candidate who does not want that company, all ten fail at once. The pool is a list of scored openings longer than the page. The choice is a final stage that selects the page under rules such as "at most 2 openings per employer".
2. The scorer rates each story on its own. The failure is ten stories about one event. The pool is a longer list of scored stories. The choice is a final stage that selects ten with variety. Two axes: the story and the outlet.
3. No. The failure appears only where a system serves a slate. With one result there is no list, so no failure can exist in the list.

</details>

*Source: core 5.1 (Why Re-Ranking Exists; The Same Pattern in Other Domains); core 5.3 (The Metrics in Another Domain: the axis question); qa Q85; weakness 05 (cross-domain transfer).*

### 6.8.2 MMR in other domains, and the RAG case

**The question.** Outside video, what are MMR's two inputs? And what goes wrong in a RAG system that skips MMR?

MMR needs only two inputs: a relevance score for each item, and a similarity between pairs of items. A RAG system that skips it lets repeated chunks fill the context, so the model gives a confidently incomplete answer.

MMR fills a small slate one slot at a time. At each slot it gives every remaining candidate c the score `alpha x s(c) - (1 - alpha) x max_j sim(c, j)` (See 6.3.1). In video, s(c) is ranking's score and sim(c, j) is the similarity to a selected video j. In another domain, s(c) can be any relevance score, and sim(c, j) any similarity between two items. MMR comes from Carbonell and Goldstein, SIGIR 1998, where it was used for document retrieval and summarization. So MMR is about two decades older than modern recommenders. That age is a clue that the problem was never specific to feeds. Only the two inputs change from domain to domain:

| Domain | Relevance s(c) | Similarity sim(c, j) comes from |
|---|---|---|
| Search results | query-document score | document embeddings |
| Summarization | sentence importance | sentence embeddings, to avoid repeating a point |
| RAG context building | retrieval score | chunk embeddings, to avoid feeding the model copies of one passage |
| Product listings | predicted purchase probability | product embeddings |
| Job recommendations | predicted apply rate | role embeddings |

**The RAG case.** RAG stands for retrieval-augmented generation. A RAG system retrieves text chunks for a question and passes the top 10 to a language model. The model writes the answer from those chunks. The first MMR input is s(c), the retrieval score of chunk c against the question. The second is sim(c, j), the embedding similarity between chunk c and a selected chunk j.

> EXAMPLE: An illustration with made-up scores. A retriever returns 16 chunks for one question. They hold ten different passages, P1 to P10.
>
> | Ranks | Chunks |
> |---|---|
> | 1-10 | four passages, P1 to P4, plus 6 chunks that only repeat P1, P2 or P3 |
> | 11 | P5, the passage with the missing piece of the answer |
> | 12-16 | P6 to P10, one chunk each |
>
> Retrieval scores fall from 0.95 at rank 1 to 0.72 at rank 16. Two chunks of the same passage have similarity 0.95. Chunks of different passages have similarity 0.20.

Without MMR, the system passes on the top 10 by retrieval score:

1. The retriever scores each chunk against the question on its own. A repeat of P1 scores almost as high as P1 itself, so it ranks high too.
2. The top 10 hold four distinct passages. The other 6 chunks only repeat passages already among those 4.
3. So the model receives 4 distinct facts instead of 10.
4. The chunk with the missing piece, P5, sits at rank 11. It never enters the context.
5. The model cannot cite what it was never shown. So it gives a confidently incomplete answer.

With MMR at alpha = 0.6, the same pool gives a different context:

1. Slot 1 takes chunk 1, which holds P1 and has the top retrieval score, 0.95. No chunk is selected yet, so no penalty applies.
2. For slot 2, chunk 2 repeats P1. Its similarity to chunk 1 is 0.95, so it scores 0.6 x 0.94 - 0.4 x 0.95 = 0.184.
3. Chunk 3 holds P2. Its similarity to chunk 1 is 0.20, so it scores 0.6 x 0.93 - 0.4 x 0.20 = 0.478. Chunk 3 takes slot 2.
4. The same comparison repeats at every slot. The penalty is 0.4 x 0.95 = 0.38 for a repeat, and 0.4 x 0.20 = 0.08 for a new passage.
5. Chunk 11, P5, scores 0.6 x 0.83 - 0.08 = 0.418 and takes slot 5. No repeat ever scores above 0.184, and the lowest new passage, chunk 16, scores 0.352.
6. So all 10 slots go to distinct passages, P1 to P10.

Press the two buttons to compare the two contexts.

<figure class="viz" id="viz-6-8-2-rag">
<div class="ctl"><button type="button" id="b682t">Top 10 by score (alpha 1.0)</button><button type="button" id="b682m">MMR at alpha 0.6</button></div>
<svg viewBox="0 0 720 262" role="img" aria-label="Sixteen retrieved chunks and the ten that reach the language model, chosen by retrieval score alone or by MMR"></svg>
<figcaption>Illustration with made-up scores. Top: the 16 retrieved chunks by rank, with the chunks that reach the model drawn bold. Bottom: the context in selection order. Press "MMR at alpha 0.6" to see new passages replace the repeats, including P5 at rank 11.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-8-2-rag'),svg=f.querySelector('svg'),bt=f.querySelector('#b682t'),bm=f.querySelector('#b682m');
const P=[['P1',.95],['P1',.94],['P2',.93],['P1',.92],['P3',.90],['P2',.89],['P4',.88],['P3',.86],['P1',.85],['P2',.84],['P5',.83],['P6',.80],['P7',.78],['P8',.76],['P9',.74],['P10',.72]];
const rep=P.map((c,i)=>P.findIndex(d=>d[0]===c[0])<i);
const sim=(i,j)=>P[i][0]===P[j][0]?0.95:0.20;
const mmr=a=>{const sel=[],sc=[],rest=P.map((_,i)=>i);while(sel.length<10){let b=-1,bs=-1e9;for(const i of rest){const ms=sel.length?Math.max(...sel.map(j=>sim(i,j))):0,s=sel.length?a*P[i][1]-(1-a)*ms:P[i][1];if(s>bs+1e-12){bs=s;b=i}}sel.push(b);sc.push(bs);rest.splice(rest.indexOf(b),1)}
const left=rest.map(i=>({i,s:a*P[i][1]-(1-a)*Math.max(...sel.map(j=>sim(i,j)))}));return {sel,sc,left}};
const tile=(i,x,y,w,h,on,lab)=>{const c=P[i][0]==='P5'?'var(--c2)':rep[i]?'var(--mute)':'var(--c1)';
return `<g opacity="${on?1:0.35}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c}" fill-opacity="${rep[i]?0.12:0.22}" stroke="${c}" stroke-width="${on?2.5:1}"${rep[i]?' stroke-dasharray="4 3"':''}/>${lab}</g>`};
const draw=a=>{const R=mmr(a),inn=new Set(R.sel);
let s=`<text x="4" y="18" fill="var(--ink)" font-size="14" font-weight="700">Retrieved pool: 16 chunks, ranked by retrieval score</text>`;
P.forEach((c,i)=>{const x=4+i*44.5;s+=tile(i,x,28,40,48,inn.has(i),`<text x="${x+20}" y="45" text-anchor="middle" fill="var(--mute)" font-size="13">${i+1}</text><text x="${x+20}" y="66" text-anchor="middle" fill="var(--ink)" font-size="13" font-weight="700">${c[0]}</text>`)});
s+=`<text x="4" y="108" fill="var(--ink)" font-size="14" font-weight="700">Context sent to the model: 10 slots, in selection order</text>`;
R.sel.forEach((i,j)=>{const x=4+j*71.5;s+=tile(i,x,118,64,48,true,`<text x="${x+32}" y="138" text-anchor="middle" fill="var(--ink)" font-size="14" font-weight="700">${P[i][0]}</text><text x="${x+32}" y="157" text-anchor="middle" fill="var(--mute)" font-size="13">chunk ${i+1}</text>`)});
const nd=new Set(R.sel.map(i=>P[i][0])).size,k11=R.sel.indexOf(10);
let l1,l2;
if(k11<0){l1=`Distinct passages in the context: ${nd} of 10. The other ${10-nd} slots hold repeats.`;l2='Chunk 11 holds P5, the missing piece. It ranks 11th, so it never reaches the model.'}
else{const br=R.left.filter(o=>rep[o.i]).reduce((m,o)=>o.s>m.s?o:m,{i:-1,s:-9});l1=`Distinct passages in the context: ${nd} of 10, with no repeats.`;l2=`Chunk 11 (P5) took slot ${k11+1} with score ${R.sc[k11].toFixed(3)}. The best repeat scored ${br.s.toFixed(3)} (chunk ${br.i+1}).`}
s+=`<text x="4" y="196" fill="var(--ink)" font-size="14">${l1}</text><text x="4" y="218" fill="var(--ink)" font-size="14">${l2}</text>`;
s+=`<text x="4" y="246" fill="var(--mute)" font-size="13">Solid: first chunk of a passage. Dashed: a repeat of a passage ranked higher. Magenta: P5.</text>`;
svg.innerHTML=s;bt.setAttribute('aria-pressed',String(a===1));bm.setAttribute('aria-pressed',String(a!==1))};
bt.addEventListener('click',()=>draw(1));bm.addEventListener('click',()=>draw(0.6));draw(1)})();
</script>
</figure>

**Answer quality is the failure that matters.** Repeated chunks also cost tokens, and that cost is real but secondary. The main failure is that duplicates take slots. The repeats do not produce a more expensive copy of the right answer. They produce a confidently incomplete one, because the model cannot cite what it was never shown.

**The rule.** This is the video argument at a different scale. The retriever scores each chunk against the question independently, so its scores carry no information about redundancy between chunks. A set-level problem with a pointwise scorer needs the same fix: a choice from a larger pool, with a similarity term. MMR applies whenever a small set is picked from a scored pool and redundancy inside the set is a cost.

**What goes wrong.** A RAG system without the similarity term passes 6 repeats and 4 distinct facts to the model. The chunk that would complete the answer, at rank 11, is cut. No error is raised, and the answer reads as complete.

> FIXED: An earlier wording said: retrieve 10 chunks, "find 6 are near-duplicates", and the model receives four distinct facts. Six chunks that repeat only one another still carry at least one fact of their own, so that case gives at least five. The count of four needs each of the 6 to repeat one of the other 4 passages.

> KEY: MMR needs only a relevance score and a pairwise similarity. In RAG, those are the retrieval score and chunk-to-chunk similarity. Without the similarity term, 6 repeats in the top 10 leave the model 4 distinct facts. The missing piece at rank 11 never enters.

#### Check yourself

1. Walk through the RAG case. What does the retriever do, why does the model get only 4 facts, and how does MMR let chunk 11 in?
2. A summarizer picks 5 sentences from an article. What are MMR's two inputs, and what goes wrong without the similarity term?
3. A retriever's pool holds only 2 distinct passages, each repeated many times. What can MMR do for the context?

<details><summary>Answers</summary>

1. The retriever scores each chunk against the question on its own, so its scores carry no information about duplicates. The top 10 hold four distinct passages and six repeats of them, so the model receives 4 facts. The missing piece is in chunk 11, outside the top 10. MMR subtracts a similarity penalty. It is 0.4 x 0.95 = 0.38 for a repeat of a chosen passage, and 0.4 x 0.20 = 0.08 for a new one. So at alpha 0.6, chunk 11 scores 0.418 and every repeat scores at most 0.184. Chunk 11 takes slot 5.
2. Relevance is each sentence's importance. Similarity is sentence-to-sentence embedding similarity. Without the similarity term, the 5 most important sentences can all make one point, and the summary misses the others.
3. It can only choose among what is there. MMR selects, and it cannot produce a passage that the retriever never returned. So the context holds at most 2 distinct facts at any alpha. The fault is upstream, in retrieval (See 6.4.2).

</details>

*Source: core 5.2 (The Same Algorithm in Other Domains; The RAG case in detail; Why MMR Works, and What It Costs; The Degenerate Case); core 5.1 (The Same Pattern in Other Domains); qa Q91, Q90.*

### 6.8.3 The diversity metrics in e-commerce search

**The question.** A team moves diversity re-ranking to an e-commerce search page. Which of the three video metrics carry over unchanged, which need a new name or a new scale, and what must be added?

Start from one question: what is the axis along which redundancy hurts this shopper? Then intra-list similarity carries over unchanged, and category entropy carries over with a new ceiling. Creator diversity becomes brand or seller diversity, and price-band diversity is added.

> EXAMPLE: A shopper searches for sneakers, and the page shows ten results. The page can repeat itself in four ways.
>
> | The page shows | The axis it repeats on |
> |---|---|
> | ten near-identical black sneakers | the product itself |
> | ten results from one seller | seller or brand |
> | ten results from one product category | category |
> | ten results all at $500, when the shopper's budget is unknown | price band |

Take the three video metrics one at a time, then the missing one:

1. **Intra-list similarity transfers unchanged.** It averages the similarity over all pairs of the 10 results. Product embeddings replace video embeddings, and the formula stays the same.
2. **Category entropy transfers directly.** The product taxonomy replaces the video categories. Its ceiling changes, because a retail taxonomy has far more classes than the 4 video categories.
3. **Creator diversity is renamed, not removed.** It becomes brand or seller diversity. Ten results from one seller is the same failure as ten videos from one creator.
4. **Price-band diversity is added.** Ten results all at $500, when the shopper's budget is unknown, is a set-level failure with no video version.

**The new ceiling.** An entropy number means nothing without its ceiling (See 6.5.3). The ceiling is log(K) for K categories. A slate of 10 results can also hold at most 10 categories. Take the entropy value 1.09 in three settings:

1. A video slate over 4 categories has the ceiling log(4) = 1.386. So 1.09 is 79% of the maximum. Ten videos cannot split evenly over 4 categories, so a slate of 10 reaches at most 1.366 (See 6.5.2). Against that, 1.09 is 80%, almost the same reading.
2. A retail taxonomy with 200 leaf categories has the ceiling log(200) = 5.30. So 1.09 is 21% of it.
3. A page of 10 results can show at most 10 of those categories. So no 10-result page can exceed log(10) = 2.30, and 1.09 is 47% of that reachable maximum.

Either way, the same number is much weaker in retail than in video. So the ceiling must be derived again whenever the domain changes.

<figure class="viz" id="viz-6-8-3-transfer">
<svg viewBox="0 0 720 330" role="img" aria-label="How each video diversity metric carries over to an e-commerce search page, and the entropy value 1.09 measured against three ceilings"></svg>
<figcaption>Top: what happens to each metric on an e-commerce search page. Bottom: the same entropy, 1.09, as a share of three ceilings. The filled part has the same length in all three bars, and only the ceiling changes.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-8-3-transfer'),svg=f.querySelector('svg');
const R=[['Intra-list similarity','intra-list similarity','unchanged: product embeddings','var(--c4)'],['Category entropy','category entropy','directly: new taxonomy, new ceiling','var(--c1)'],['Creator diversity','brand or seller diversity','renamed, not removed','var(--c3)'],['(no video version)','price-band diversity','added','var(--c2)']];
let s=`<text x="8" y="18" fill="var(--ink)" font-size="14" font-weight="700">Video metric</text><text x="230" y="18" fill="var(--ink)" font-size="14" font-weight="700">On a search page</text><text x="466" y="18" fill="var(--ink)" font-size="14" font-weight="700">How it carries over</text>`;
R.forEach((r,i)=>{const y=44+i*26;s+=`<text x="8" y="${y}" fill="var(--ink)" font-size="14">${r[0]}</text><text x="196" y="${y}" fill="var(--mute)" font-size="14">-&gt;</text><text x="230" y="${y}" fill="var(--ink)" font-size="14">${r[1]}</text><rect x="452" y="${y-13}" width="6" height="16" fill="${r[3]}"/><text x="466" y="${y}" fill="var(--ink)" font-size="13">${r[2]}</text>`});
s+=`<text x="8" y="168" fill="var(--ink)" font-size="14" font-weight="700">The same entropy, 1.09, against three ceilings</text>`;
const H=1.09,u=100,C=[['A video slate over 4 categories',4,3],['A retail page of 10 results (at most 10 categories)',10,2],['A retail taxonomy of 200 leaf categories',200,2]];
C.forEach((c,i)=>{const y=194+i*46,m=Math.log(c[1]),p=Math.round(100*H/m);
s+=`<text x="8" y="${y}" fill="var(--ink)" font-size="13">${c[0]}: 1.09 is ${p}% of log(${c[1]}) = ${m.toFixed(c[2])}</text>`;
s+=`<rect x="8" y="${y+6}" width="${(m*u).toFixed(1)}" height="18" rx="3" fill="none" stroke="var(--mute)"/><rect x="8" y="${y+6}" width="${H*u}" height="18" rx="3" fill="var(--c2)" fill-opacity="0.5" stroke="var(--c2)"/>`});
svg.innerHTML=s})();
</script>
</figure>

**The rule.** Ask "what is the axis along which redundancy hurts this user?". The metrics follow from the axes. Video uses creator and category. Commerce uses brand and price band. Job search uses employer and seniority. News uses story and outlet.

**What goes wrong.** A team that asks "does this metric transfer?" drops creator diversity as a video metric. Then a page with ten results from one seller goes unmeasured. A team that keeps the video ceiling reads 1.09 as decent. On a 10-result retail page it is 47% of the reachable maximum, and 21% of the taxonomy's ceiling.

> WEAK: These two are easy to confuse: a video metric and the axis it measures. A past answer dropped creator diversity for e-commerce as "not needed". That answer treated a video instance as the concept. Creators are one case of a general axis: who made or sold the item. The question that separates the two: what is the axis along which redundancy hurts this user? For a shopper, one seller filling the page is such an axis, so the metric becomes seller diversity.

> WEAK: These two are easy to confuse: an entropy number and an entropy number with its scale. A past answer judged "entropy 1.09" by its control value alone, and never asked for the ceiling. The ceiling decides first: 1.09 is 79% of the maximum with 4 categories, and 21% of log(200). Derive the ceiling again in every new domain.

> KEY: Ask which axis of repetition hurts the user, and the metrics follow. In e-commerce, intra-list similarity stays and category entropy needs a new ceiling. Creator diversity becomes brand or seller diversity, and price-band diversity is added.

#### Check yourself

1. Walk through the four decisions for the e-commerce page, with the reason for each.
2. A job site wants diversity metrics for its top 10 openings. Which axes and which metrics would you report?
3. A teammate reports a category entropy of 1.09 on the retail page and calls it "decent, like video". What is wrong?

<details><summary>Answers</summary>

1. Intra-list similarity carries over unchanged: the same pairwise formula, on product embeddings. Category entropy carries over with the product taxonomy, but its ceiling must be derived again. Creator diversity becomes brand or seller diversity, because ten results from one seller is the same failure as ten videos from one creator. Price-band diversity is added, because ten results at one price fail a shopper whose budget is unknown.
2. Ask the axis question first. For jobs the axes are employer and seniority. So report employer diversity, the renamed creator diversity, and entropy over seniority levels. Intra-list similarity on role embeddings carries over unchanged.
3. The ceiling changed. In video, 1.09 is 79% of log(4) = 1.386. A 10-result retail page can show at most 10 categories. So its entropy can reach at most log(10) = 2.30, and 1.09 is 47% of that. Against the taxonomy's 200 categories, log(200) = 5.30, it is 21%. So the same number is much weaker in retail.

</details>

*Source: core 5.3 (The Metrics in Another Domain: E-Commerce Search; Shannon Entropy: What It Measures; Diversity Metrics: entropy as a general tool); core 5.1 (The Same Pattern in Other Domains); core 5.2 (The Same Algorithm in Other Domains); qa Q97, Q94, Q92; weakness 05 (cross-domain transfer; reading a metric without its scale).*

#### What to remember

- The set-level failure appears in every system that scores items one at a time and serves a slate: search, jobs, news, e-commerce and dating.
- It has the same four parts in every domain: a scorer, a failure in the list, a larger pool and a choice.
- MMR needs only a relevance score and a pairwise similarity, so it transfers to search, summarization, RAG, product listings and jobs.
- In RAG, 6 of the top 10 chunks that repeat the other 4 leave the model 4 distinct facts. The missing piece at rank 11 never enters, so the answer is confidently incomplete.
- Find the axes with one question: what is the axis along which redundancy hurts this user? Video: creator and category. Commerce: brand and price band. Jobs: employer and seniority. News: story and outlet.
- In e-commerce search, intra-list similarity stays and category entropy gets a new ceiling. Creator diversity becomes brand or seller diversity, and price-band diversity is added.
- Derive the entropy ceiling again in every domain: 1.09 is 79% of log(4), 47% of log(10) and 21% of log(200).
