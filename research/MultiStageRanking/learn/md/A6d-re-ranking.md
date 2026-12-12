## A6.5 Tuning alpha and reading the A/B test

Module A6.4 defined the numbers that show what MMR changed in a slate. This module uses them for two decisions. The first decision is whether to ship re-ranking at all. An A/B test at alpha = 0.6 shows fewer clicks, more watch time and a more varied slate. This module shows how to read that mix. The second decision is the value of alpha. A sweep over four values shows diversity rising as alpha falls, while watch time rises and then falls. The module comes after A6.4, because every decision here reads the diversity metrics defined there.

### A6.5.1 The A/B result: report both halves


**The question.** Re-ranking at alpha = 0.6 was tested against serving ranking's top 10 directly. What did it buy, and what did it cost? And why must a report of the test show both?

It bought a more varied slate and 3.6% more watch time. It cost 2.4% of CTR. A report must show both halves, because the CTR drop alone reads as a failure.

The test is an A/B test. Users are split at random into two groups, and each group sees one version of the system. Module A7.8 covers how such a test is designed and sized (See A7.8). The control group gets ranking's top 10 directly, with no re-ranking. The treatment group gets MMR at alpha = 0.6. MMR selects 10 videos from ranking's top 50, one slot at a time. It gives each candidate c the score `alpha x s(c) - (1 - alpha) x max_j sim(c, j)` (See A6.3.1). Here s(c) is ranking's score for c. The term max_j sim(c, j) is the highest similarity between c and any video j already selected. So a lower alpha gives more weight to variety. The two groups therefore see different sets of videos. Only a change in the set can change the diversity metrics (See A6.4.1).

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
- **DAU**, daily active users, counts the users who open the app on a day. In the A/B table above, each arm's DAU is scaled to the whole platform. A 50/50 test has about 5M users per arm.

The diversity metrics describe the served slates (See A6.4):

- **Category entropy** is higher when a slate spreads more evenly over categories. With 4 categories, its ceiling is log(4) = 1.386.
- **Creator diversity** is the number of distinct creators in a slate, divided by 10.
- **Intra-list similarity** is the average embedding similarity over all pairs of videos in a slate. Lower means more varied.

Two rows give their change in percentage points, written pp. A percentage point is the plain difference between two percentages. The engagement rate fell from 3.2% to 3.1%, a drop of 0.1pp. Against its starting value, that drop is 0.1 / 3.2, or 3.1% relative. Creator diversity rose from 40% to 60%: 20pp, or 50% relative. The other changes in the table are relative. For example, CTR's -2.4% is relative, and in points CTR fell 0.2pp.

The result is read in four steps.

1. **Find what changed in the slates.** MMR swapped some of ranking's highest-scored videos for lower-scored ones that differ more from the videos already chosen. Every diversity gain comes from such a swap (See A6.2.2).
2. **Read the diversity block.** All three metrics moved in the intended direction. Entropy rose from 0.64 to 0.95. Creator diversity rose from 40% to 60%. Intra-list similarity fell from 0.72 to 0.45.
3. **Read the user block.** CTR fell from 8.5% to 8.3%. The swapped-in videos had lower ranking scores than the ones they replaced. So this drop is the price of the swaps. Watch time rose 3.6%. DAU read +0.5%. The engagement rate fell 0.1pp.
4. **Decide.** The decision is to ship. Watch time is the primary goal, and it rose 3.6%. The ship needs that rise to be significant at p < 0.05 (See A5.5.4). DAU is a guardrail, so the check is that DAU shows no significant drop. The +0.5% alone does not show this, because each arm's DAU is about 5M users scaled up. All three diversity metrics moved in the intended direction.

> FIXED: An earlier version read "DAU up 0.5%, so no harm to retention" straight from this table. The table states no p-values or intervals, so its numbers are illustrative. DAU is a guardrail, so the test must show no significant drop. A +0.5% point estimate alone does not show that.

The figure shows the same result as two blocks of bars. Each block has its own scale, because the diversity changes are about ten times larger.

<figure class="viz" id="viz-A6-5-1-halves">
<div class="ctl"><button type="button" id="b661b">Both halves</button><button type="button" id="b661u">User metrics only</button><button type="button" id="b661c">CTR only</button></div>
<svg viewBox="0 0 720 334" role="img" aria-label="The A/B result at alpha 0.6 as changes against control: four user metrics on one scale and three diversity metrics on a scale ten times larger"></svg>
<figcaption>Each bar is the relative change against control, and each block has its own scale. Orange marks the proxy metric, blue the business metrics and green the diversity metrics. Press "CTR only" and "User metrics only" to see how a partial report reads.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-5-1-halves'),svg=f.querySelector('svg');
const Z=330,pc=(a,b)=>100*(b/a-1);
const U=[['CTR',8.5,8.3,'8.5% -> 8.3%','-2.4%','var(--c3)'],['Watch time',195,202,'195 s -> 202 s','+3.6%','var(--c1)'],['Engagement rate',3.2,3.1,'3.2% -> 3.1%','-0.1pp (-3.1% relative)','var(--c1)'],['DAU',10,10.05,'10M -> 10.05M','+0.5%','var(--c1)']];
const D=[['Category entropy',0.64,0.95,'0.64 -> 0.95','+48%'],['Creator diversity',40,60,'40% -> 60%','+20pp (+50%)'],['Intra-list similarity',0.72,0.45,'0.72 -> 0.45','-38%, lower is more varied']];
const bar=(m,y,s,col)=>{const p=pc(m[1],m[2]),w=Math.abs(p)*s,x=p<0?Z-w:Z,tx=p<0?Z+8:Z+w+8;
return `<text x="8" y="${y+14}" fill="var(--ink)" font-size="14">${m[0]}</text><rect x="${x}" y="${y}" width="${w}" height="18" rx="3" fill="${col}" fill-opacity="0.45" stroke="${col}"/><text x="${tx}" y="${y+14}" fill="var(--ink)" font-size="13" stroke="var(--panel)" stroke-width="4" paint-order="stroke">${m[4]}: ${m[3]}</text>`};
const grid=(ts,s,y0,y1)=>ts.map(t=>`<line x1="${Z+t*s}" y1="${y0}" x2="${Z+t*s}" y2="${y1}" stroke="${t?'var(--line)':'var(--mute)'}"/><text x="${Z+t*s}" y="${y1+16}" text-anchor="middle" fill="var(--mute)" font-size="13">${t>0?'+':''}${t}%</text>`).join('');
const hidden=(y,h,txt)=>`<rect x="150" y="${y}" width="560" height="${h}" rx="6" fill="var(--panel)" stroke="var(--mute)" stroke-dasharray="5 4"/><text x="430" y="${y+h/2+5}" text-anchor="middle" fill="var(--mute)" font-size="13">${txt}</text>`;
const msg={b:['Both halves: the CTR drop is the price of the videos swapped out.','The diversity block shows what it bought. Watch time rose, and DAU is the guardrail.'],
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

**What goes wrong.** A report with only the user block shows CTR down 2.4%. Read alone, that looks like a failure, and the report does not show what the swaps produced. A report with only the diversity block leaves out the price, so nobody can say whether the trade was worth it. The diversity block is also a check on the test itself. A stage that only reordered a fixed top 10 would leave all three diversity metrics at their control values (See A6.2.2). So a diversity block stuck at the control values is a reason to check the stage before reading anything else (See A6.7.1).

> KEY: Report both halves of a re-ranking test. Here the price is a 2.4% CTR drop. The diversity block shows what it bought: entropy 0.64 to 0.95, creator diversity 40% to 60%, and intra-list similarity 0.72 to 0.45.

> NOTE: The clickbait example also uses 195 s, but as Monday's watch time per click (See A1.3.2 and A2.2.6). This table's 195 s is per session. The two examples are separate, so do not compare numbers across them.

#### Check yourself

1. Walk through the A/B table. Which numbers are the price, which show what the price bought, and on what grounds does the decision say ship?
2. An online store adds a re-ranking stage that varies the brands on its search page. Clicks fall 2%. What else must the report show, and which store signal plays the role of watch time?
3. A teammate writes "CTR fell 0.2%". What is wrong, and what are the two correct ways to state the change?

<details><summary>Answers</summary>

1. The price is in the user block. CTR fell from 8.5% to 8.3%, a 2.4% drop, because MMR swapped in videos with lower ranking scores. The engagement rate also fell, by 0.1pp. What the price bought is in the diversity block. Entropy rose from 0.64 to 0.95, creator diversity rose from 40% to 60%, and intra-list similarity fell from 0.72 to 0.45. The decision says ship because watch time, the primary goal, rose 3.6%, and DAU showed no significant drop. Both checks need the test to show significance, at p < 0.05 for watch time.
2. It must show both halves. The diversity half is brand diversity, the store's version of creator diversity, plus intra-list similarity on product embeddings (See A6.8.3). The role of watch time goes to the store's slower and more reliable signal: purchases that are not returned (See A1.3.2). The report must show whether that signal rose.
3. The change from 8.5% to 8.3% is a drop of 0.2 percentage points. Relative to 8.5%, it is a drop of 2.4%. "0.2%" mixes the two: it takes the point difference and gives it a percent sign. Write "0.2pp" or "2.4% relative".

</details>

*Source: core A6.5 (Measuring Re-Ranking Impact; Engagement Metrics: A/B Test; Decision: SHIP); core A6.3 (MMR Algorithm); core A6.2 (Selection, Not Sorting); qa Q100; review R01 #15.*

### A6.5.2 Metric hierarchy: defending a CTR drop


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

> NOTE: A7 sorts the same metrics a second way, by their role in a test (See A7.8.3). There, watch time and CTR are primary metrics, DAU is a guardrail, and "business metrics" means revenue. The tiers in this topic answer a different question: is the metric a fast stand-in, or close to what the platform sells?

The CTR drop is not a loss here. The reason comes in four steps:

1. CTR counts clicks per impression. A click comes seconds after the impression, so CTR is the fastest signal the platform has.
2. A click can come without satisfying anyone. A shocking thumbnail gets the click, and the viewer leaves after 6 seconds. A model trained on clicks alone becomes a clickbait optimizer (See A1.3.2).
3. Watch time measures what happens after the click. The platform sells watching, so watch time sits above CTR in the hierarchy.
4. In the test, users clicked less and watched more. So the clicks that remained went to videos they wanted to watch. The metric the platform sells improved, while its proxy got worse.

**The argument, in order.** The VP sees one line: CTR -2.4%. Show the VP four facts, in this order:

1. CTR is a proxy for satisfaction. It is not satisfaction itself.
2. Watch time, the thing the platform sells, is up 3.6%.
3. DAU shows no significant drop, so the retention guardrail holds. The +0.5% point estimate alone does not show this. The test must show it.
4. Here is what the CTR bought: the diversity block. Entropy rose from 0.64 to 0.95, creator diversity from 40% to 60%, and intra-list similarity fell from 0.72 to 0.45.

The order matters. Step 1 changes how the CTR line is read. Steps 2 and 3 then show watch time rising and DAU holding. Step 4 comes last, so the VP sees what the CTR bought after the price has been explained.

DAU has a special role in step 3. A ranking change rarely moves DAU measurably in a two-week test, because most users return out of habit. So the test only checks that DAU shows no significant drop. A metric used this way is called a guardrail (See A7.8.3).

**What goes wrong.** The argument holds only because watch time rose significantly and DAU did not drop significantly. Suppose watch time had fallen together with CTR. Then users clicked less and also watched less, and steps 2 and 3 would fail. So the hierarchy does not justify ignoring every CTR drop. It justifies this one, because the metric the platform sells went up.

> NOTE: The engagement rate is a business metric too, and it fell 0.1pp (3.1% relative). The ship decision rests on watch time, the primary goal, and on DAU, the retention check. It does not weigh the engagement drop.

> PITFALL: Answering the VP with "we should look at all the metrics". That is the right instinct, and it is not yet an argument. The argument names the tier of each metric, shows watch time rising and DAU holding, and then shows what the CTR bought.

> KEY: CTR is a proxy, and watch time is what the platform sells. CTR down 2.4% with watch time up 3.6% means users click less and watch more. The case for shipping holds only because watch time rose and DAU did not drop.

**Same pattern elsewhere.** An online store has the same hierarchy. Add-to-cart is fast and plentiful, so it is the store's proxy. A purchase that is not returned is the business result, and it is final only 37 days after the impression (See A1.3.2). A change that lowers add-to-cart and raises kept purchases reads like this test: the proxy fell, and the business result rose. In both systems the fastest signal is the proxy, and the slowest, most reliable signal is closest to the goal.

#### Check yourself

1. Walk through the four-step argument for the VP. What does each step add, and why does the order matter?
2. A job site's new re-ranking stage lowers the rate of "applied", which is fast and plentiful. It raises "shortlisted by the employer", which arrives days later and is closer to real value. A director wants to roll the stage back because applications fell. What do you say?
3. Suppose the test had shown CTR -2.4% and watch time -1.0%, with the same diversity block. Does the argument still hold?

<details><summary>Answers</summary>

1. Step 1 says that CTR is a proxy for satisfaction, so a CTR drop is not yet a loss. Step 2 shows that watch time, the thing the platform sells, rose 3.6%. Step 3 shows that DAU had no significant drop, so the retention guardrail held. Step 4 shows what the CTR bought: entropy 0.64 to 0.95, creator diversity 40% to 60%, and intra-list similarity 0.72 to 0.45. The order matters because the CTR line must be reframed first. Otherwise the business metrics read as an excuse for a loss.
2. "Applied" plays the role of CTR: it is the fast proxy. "Shortlisted" plays the role of watch time, because it is closer to what the site sells. Fewer applications with more shortlists means candidates now apply to openings that suit them. Then check a guardrail on returning users, and show what the drop bought, such as more variety across employers.
3. No. Watch time fell together with CTR, so users clicked less and also watched less. The business metric moved the wrong way, so step 2 fails. The diversity was bought with a real loss, and this result does not support shipping.

</details>

*Source: core A6.5 (Engagement Metrics: the metric hierarchy and the argument to a skeptical stakeholder; Decision: SHIP); core A1.2 (Business Objectives and Metrics); qa Q100; review R01 #20, R01 #15.*

### A6.5.3 The alpha sweep


**The question.** Which value of alpha should ship? And how do you read the table that compares the candidates?

Alpha = 0.6 should ship, because watch time peaks there. The table is read in a fixed order: the control row first, then the diversity columns, then watch time.

A sweep runs the same re-ranking stage at several values of alpha and records the same metrics at each. Alpha weights the relevance term in MMR, so alpha = 1.0 means pure ranking with no diversity (See A6.3.1).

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
2. **Read the diversity columns.** Entropy rises as alpha falls: 0.64, 0.70, 0.95, 1.15. Creator diversity rises: 40%, 45%, 60%, 75%. Intra-list similarity falls: 0.72, 0.63, 0.45, 0.31. Every entropy value stays under the ceiling for 4 categories, log(4) = 1.386. So none of them points to a bug (See A6.4.3).
3. **Read the watch-time column.** Watch time rises from 195 s to 200 s and 202 s, then falls back to 198 s. So watch time is not monotonic. A column is monotonic when it moves in one direction only as alpha falls. From alpha 0.6 to 0.3, watch time falls 2.0%, because 198 / 202 = 0.980.
4. **Choose the peak of watch time.** Alpha 0.6 gives the most watch time, 202 s. Alpha 0.3 gives the most diversity on all three metrics, and it still loses (See A6.5.4).

Move the slider through the four settings.

<figure class="viz" id="viz-A6-5-3-sweep">
<div class="ctl"><label for="s663">alpha</label><input type="range" id="s663" min="0" max="3" step="1" value="2"><output id="o663"></output></div>
<svg viewBox="0 0 720 334" role="img" aria-label="The alpha sweep: entropy, creator diversity, intra-list similarity and watch time at alpha 1.0, 0.8, 0.6 and 0.3, with the chosen setting highlighted"></svg>
<figcaption>Each row is one metric on its own scale, with alpha falling to the right. Only the four measured settings are drawn, joined by straight lines. The three diversity rows keep moving toward more variety, and watch time peaks at alpha 0.6.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-5-3-sweep'),svg=f.querySelector('svg'),r=f.querySelector('#s663'),o=f.querySelector('#o663');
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

**The rule.** Include the control row, and read every other row against it. Then choose alpha at the peak of the metric the platform sells. The diversity columns show what each alpha does to the slate. The watch-time column decides. Alpha 0.6 is a measurement on the traffic of the sweep. When it stops working, see A6.7.3.

**Is the direction of the diversity columns guaranteed?** No. In this sweep, all three diversity metrics move one way as alpha falls. That direction is expected, because a lower alpha puts more weight on the similarity penalty. Two mechanisms can still reverse it:

1. **Greedy selection.** MMR fills the slots one at a time and never goes back. A small change in alpha can change an early pick. Every later pick depends on the earlier ones, so the final slate can end up more similar than before.
2. **Label metrics.** Entropy and creator diversity read category and creator labels. MMR never reads a label, because it works on embedding similarity. So a lower alpha can admit a video from a category already in the slate. The video only needs to be far away in embedding space. Then entropy does not rise.

So a diversity column that does not move in one direction is no proof of a bug. Check the pipeline first. Alpha may not reach the scorer, the pool may have changed between runs, or a metric may come from the wrong slate. With the pipeline confirmed, compare the metrics with each other. Suppose a label metric stays flat while intra-list similarity falls. Then MMR is diversifying within categories, along an axis the labels do not record (See A6.4.6).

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
3. Not necessarily, because the direction is only expected. First check the pipeline. Alpha must reach the scorer, the pool must not change between runs, and the metric must come from the served slate. With the pipeline confirmed, entropy that falls while intra-list similarity also falls means MMR is diversifying within categories. It picks videos that share a category and are far apart in embedding space (See A6.4.6).

</details>

*Source: core A6.5 (Tuning alpha for Optimal Trade-Off); core A6.4 (MMR and Entropy Are Not Connected: The Diagnostic Signature; Where they actually meet); qa Q95, Q98; weakness 05 (taught wrong and graded correct: diversity monotonic in alpha).*

### A6.5.4 Diversity is an instrument, not a goal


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
5. The diversity metrics read the slate directly, so they keep moving toward more variety as alpha falls, as expected (See A6.5.3). Watch time is the difference of two effects that both grow as alpha falls. A difference of two growing curves can peak.

The figure draws this mechanism as two curves and their difference. The shapes are an illustration, and the measured values are in the sweep.

<figure class="viz" id="viz-A6-5-4-net">
<svg viewBox="0 0 720 270" role="img" aria-label="Illustration: a gain from variety and a loss of relevance both grow as alpha falls, and their difference rises, peaks at alpha 0.6 and then falls"></svg>
<figcaption>Illustration, not measured data. The shapes are chosen only to show how the difference of two growing effects can peak. The measured watch times are in the sweep of A6.5.3.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-5-4-net'),svg=f.querySelector('svg');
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

> WEAK: These two are easy to confuse: the question "why ship despite the CTR drop?" and the question "why 0.6 and not 0.3?". Each needs its own argument. The first needs the metric hierarchy: CTR is a proxy, watch time rose, and DAU held (See A6.5.2). The second needs the instrument idea: diversity counts only while it raises watch time. "Look at all the metrics" answers neither, and in a past checkpoint both questions received that answer.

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

*Source: core A6.5 (Tuning alpha: the watch-time column; Diversity Is an Instrument, Not a Goal); core A6.3 (The Diversity-Relevance Trade-Off); qa Q95, Q100; review R01 #20; weakness 05 (one general frame applied to two questions).*

#### What to remember

- The A/B test compared alpha = 0.6 with ranking only. CTR went from 8.5% to 8.3% (-2.4%), watch time from 195 s to 202 s (+3.6%), and DAU read +0.5%.
- Its diversity block: entropy 0.64 to 0.95, creator diversity 40% to 60%, and intra-list similarity 0.72 to 0.45. Report both halves, because a CTR drop alone reads as a failure.
- CTR is a proxy. Watch time, engagement rate and DAU are business metrics, and DAU is the retention check. Shipping needs watch time up at p < 0.05 and DAU not significantly down.
- In the sweep, diversity rises as alpha falls. Watch time peaks at alpha 0.6 (202 s) and falls to 198 s at 0.3 (-2.0%), so alpha 0.6 ships.
- Diversity moving in one direction is expected, and it is not guaranteed. A reversed column is a reason to check the pipeline, and it is no proof of a bug.
- Diversity is instrumental, and watch time is terminal. Push diversity only while watch time rises.

## A6.6 Business constraints: nudge or guarantee

Modules A6.3 to A6.5 used re-ranking for one job, diversity, controlled by one number, alpha. Re-ranking also enforces business rules. A slate must carry exactly one ad. Flagged videos must never appear. No creator may take more than two slots. New creators should get some exposure. These rules differ in kind. Some are guarantees: they must hold in every slate. Others are nudges: they only need to hold on average. This module shows that the two kinds need different mechanisms. A change to a score can deliver a nudge, and only a hard rule can deliver a guarantee. The module comes after A6.5, because alpha, the knob tuned there, is the clearest example of a nudge.

### A6.6.1 A score adjustment cannot deliver a guarantee


**The question.** A new rule arrives for the re-ranking stage. Should it be built as a score adjustment, such as a penalty or a boost, or as a hard rule? How do you decide?

Decide first whether the rule is a nudge or a guarantee. A score adjustment changes what is likely. Only a hard rule changes what is possible.

> EXAMPLE: Two requests reach the re-ranking team on the same day.
>
> | Request | Its key word | Kind |
> |---|---|---|
> | Legal: "exactly 1 ad in the top 10" | exactly | guarantee: it must hold in every slate |
> | Product: "more videos from new creators" | more | nudge: it must hold on average |

Follow a score adjustment through the selection loop:

1. MMR fills each slot with the candidate that has the highest score at that moment (See A6.3.2).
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

<figure class="viz" id="viz-A6-6-1-where">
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

This is the same argument as the one about MMR and entropy: a count is not a distance (See A6.4.6). MMR works on embedding similarity, a measure of how close two videos are in embedding space. "At most 2 per creator" is a count over creator labels. So a hard label rule goes into an explicit quota check inside the selection loop. Tuning alpha cannot deliver it.

None of these rules needs retraining. Quotas, filters, reserved slots and alpha are all config. That is the operational reason re-ranking is a stage of its own (See A6.2.5).

**What goes wrong.** A guarantee built as a score adjustment holds in some slates and fails in others. No error is raised when it fails. Which slates fail depends on the scores in each request. A penalty fails where the penalized video scores high or its competition is weak. A boost fails where the boosted item scores low or its competition is strong. The moderation penalty shows the worst case in numbers (See A6.6.2).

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

*Source: core A6.6 (Business Constraints: What MMR Can and Cannot Guarantee); core A6.4 (MMR and Entropy Are Not Connected: When you do want counts inside the algorithm); core A6.2 (Re-Ranking vs Ranking: changed without retraining); qa Q85, Q93.*

### A6.6.2 Ads, moderation, new creators and ordering rules


**The question.** How is each business rule built in the re-ranking stage, and what breaks when the wrong mechanism is used?

Each guarantee gets a hard rule: a reserved slot for the ad, a filter for moderation, and a quota for counts. A nudge keeps its score adjustment. A guarantee built from a score adjustment fails in some slates. For moderation, those are the slates that the most people see.

Two kinds of rule here have common names (See A1.2.4). A cap per creator, such as at most 2 of the 10, is a **fairness** rule: it stops one creator from taking the slate. A share of recent videos, such as at least 1 of the 10 under a day old, is a **freshness** rule. Both are counts over the slate, so both are guarantees and get a quota. Ranking can still use a video's age as a feature, but only the slate can guarantee the share.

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

<figure class="viz" id="viz-A6-6-2-moderation">
<div class="ctl"><button type="button" id="b672p">Penalty of 0.5</button><button type="button" id="b672f">Filter before MMR</button><label for="s672">Flagged video's relevance</label><input type="range" id="s672" min="50" max="100" step="1" value="98"><output id="o672"></output></div>
<svg viewBox="0 0 720 256" role="img" aria-label="A flagged video against a clean video at relevance 0.45: with a 0.5 penalty the flagged video wins whenever its relevance is above 0.95, and with a filter it never enters the pool"></svg>
<figcaption>The start is the worked case: relevance 0.98 becomes 0.48 and beats the clean video's 0.45. Under the penalty, the flagged video wins exactly when it is most popular. Press "Filter before MMR": then no relevance gets it into the slate.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-6-2-moderation'),svg=f.querySelector('svg'),r=f.querySelector('#s672'),o=f.querySelector('#o672'),bp=f.querySelector('#b672p'),bf=f.querySelector('#b672f');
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

**Ordering rules: the ordering step.** "The ad must never be in slot 1" is a rule about arrangement. Choosing the right 10 videos cannot satisfy it. Only placing them can, so it belongs to the ordering step that follows selection (See A6.2.4).

None of these rules needs retraining. Each one is a config change, so the team can apply it the same afternoon (See A6.2.5).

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

*Source: core A6.6 (Business Constraints: ad placement, moderation, new-creator promotion, ordering constraints); core A6.2 (So When Does the Ordering Matter?; Re-Ranking vs Ranking); qa Q93; core A6.1 (Why Re-Ranking Exists: fairness and freshness); weakness 05 (correct knowledge missed under a different framing); review R02 #26.*

#### What to remember

- Decide first whether a rule is a nudge or a guarantee. A score adjustment changes what is likely, and only a hard rule changes what is possible.
- "Exactly", "at most" and "never" mark counts or filters, and no penalty weight delivers them.
- Exactly 1 ad: reserve a slot and run MMR over the other 9, or swap in the best eligible ad after selection.
- At most 2 per creator: a quota check that skips a candidate whose creator is full.
- No flagged content: filter it out of the pool before MMR. A 0.5 penalty lets a flagged video at 0.98 (score 0.48) beat a clean video at 0.45.
- New-creator promotion is a nudge: a relevance boost that gives 1-2 slots on average. A floor turns it into a quota.
- Ordering rules, such as the ad never in slot 1, need the ordering step. All of these rules are config, so none needs retraining.

## A6.7 Debugging re-ranking

Modules A6.3 to A6.6 showed how the stage works when every part works. This module starts after launch, when something does not. The team ships alpha = 0.6, and a week later the slates still look repetitive. Nothing has raised an error. Four different causes give exactly this symptom, and changing alpha fixes none of them. So A6.7.1 gives the measurement that separates the four causes. Then A6.7.2 follows one cause to its extreme: a pool in which every candidate is a near-copy of the others. MMR selects from the pool, and it cannot add variety that the pool does not hold. Finally, A6.7.3 covers a tuned alpha that stops working months later, with no change to the config. The module comes after A6.6, because debugging needs the whole stage: the algorithm, its metrics, its tuning and its rules.

### A6.7.1 Diversity does not move: four causes


**The question.** MMR ships at alpha = 0.6, and the slates stay repetitive with no error. Four causes give this same symptom. Which measurement separates them?

Each cause has its own measurement, and all four measurements look at the inputs of the stage. The served slate cannot separate the causes, because it looks the same under all four.

First, the symptom in numbers. Intra-list similarity is the average similarity over all pairs of videos in one slate (See A6.4.5). In this system's A/B test, MMR at alpha = 0.6 lowered it from 0.72 to 0.45 (See A6.5.1). Here, a week after launch, it has barely moved from the control value.

> EXAMPLE: The four causes, and the reading that confirms each one.
>
> | Cause | What is wrong | What to measure | Reading that confirms it |
> |---|---|---|---|
> | 1. Pool is homogeneous | the 50 candidates are alike | intra-pool similarity: the average similarity over all pairs of the 50 | about 0.9 |
> | 2. Pool is too small | re-ranking receives too few candidates | the logged candidate count at the input of re-ranking | 10 instead of 50 |
> | 3. Embeddings miss the axis | the embeddings do not encode what users see as repetition | sim() on two videos that a person judges to be near-duplicates | 0.3 |
> | 4. Implementation bug | MMR is not running, or alpha is stuck at 1.0 | the output for a fixed test input | the selected set equals the top 10 by score |

The team checks the four causes like this:

1. Pool is homogeneous. An engineer computes the average similarity over all pairs of the 50 candidates, not only the served 10. A reading near 0.9 means that every candidate resembles every other. MMR then has nothing different to pick (See A6.7.2).
2. Pool is too small. An engineer reads the logged candidate count at the input of re-ranking. A count of 10 means that the stage can only reorder those 10 videos. Then no alpha can change the set (See A6.2.2). This cause was a real defect in earlier versions of this knowledge base (See A6.2.2 and A1.2.4).
3. Embeddings miss the axis. An engineer picks two videos that a person judges to be near-duplicates, and computes sim() on them by hand. A result of 0.3 means that the embedding does not encode the repetition that users see. MMR then finds no redundancy to penalize.
4. Implementation bug. An engineer pushes a fixed test input through the stage. Then the engineer checks that the selected set differs from the top 10 by score. For example, the five videos at alpha = 0.6 must give Video_A, Video_C, Video_E. The top three by score are Video_A, Video_B, Video_C. An identical output means that MMR is not running, or that alpha is stuck at 1.0.

<figure class="viz" id="viz-A6-7-1-causes">
<svg viewBox="0 0 720 300" role="img" aria-label="The path from the pool through MMR to the served slate, with the four places where the four causes are measured">
<defs><marker id="arr-6-4-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--ink)"/></marker></defs>
<rect x="270" y="14" width="180" height="44" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<text x="360" y="32" text-anchor="middle" fill="var(--ink)" font-size="14">Video embeddings</text>
<text x="360" y="50" text-anchor="middle" fill="var(--mute)" font-size="13">64 numbers each</text>
<line x1="360" y1="58" x2="360" y2="105" stroke="var(--ink)" stroke-width="1.5" marker-end="url(#arr-6-4-1)"/>
<rect x="8" y="108" width="180" height="60" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<text x="98" y="134" text-anchor="middle" fill="var(--ink)" font-size="14">Pool of 50 candidates</text>
<text x="98" y="154" text-anchor="middle" fill="var(--mute)" font-size="13">from ranking</text>
<line x1="188" y1="138" x2="267" y2="138" stroke="var(--ink)" stroke-width="1.5" marker-end="url(#arr-6-4-1)"/>
<rect x="270" y="108" width="180" height="60" rx="6" fill="var(--soft)" stroke="var(--c2)" stroke-width="2"/>
<text x="360" y="134" text-anchor="middle" fill="var(--ink)" font-size="14" font-weight="700">MMR</text>
<text x="360" y="154" text-anchor="middle" fill="var(--mute)" font-size="13">alpha = 0.6</text>
<line x1="450" y1="138" x2="529" y2="138" stroke="var(--ink)" stroke-width="1.5" marker-end="url(#arr-6-4-1)"/>
<rect x="532" y="108" width="180" height="60" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<text x="622" y="134" text-anchor="middle" fill="var(--ink)" font-size="14">Served slate</text>
<text x="622" y="154" text-anchor="middle" fill="var(--mute)" font-size="13">repetitive, no error</text>
<line x1="30" y1="168" x2="30" y2="187" stroke="var(--c2)" stroke-width="1.5"/>
<circle cx="30" cy="198" r="11" fill="none" stroke="var(--c2)" stroke-width="2"/>
<text x="30" y="203" text-anchor="middle" fill="var(--c2)" font-size="14" font-weight="700">1</text>
<text x="48" y="196" fill="var(--ink)" font-size="13" font-weight="700">Pool similarity:</text>
<text x="48" y="214" fill="var(--mute)" font-size="13">average over all pairs</text>
<text x="48" y="232" fill="var(--mute)" font-size="13">of the 50. About 0.9?</text>
<line x1="228" y1="142" x2="228" y2="187" stroke="var(--c2)" stroke-width="1.5"/>
<circle cx="228" cy="198" r="11" fill="none" stroke="var(--c2)" stroke-width="2"/>
<text x="228" y="203" text-anchor="middle" fill="var(--c2)" font-size="14" font-weight="700">2</text>
<text x="246" y="196" fill="var(--ink)" font-size="13" font-weight="700">Candidate count</text>
<text x="246" y="214" fill="var(--mute)" font-size="13">at the input of</text>
<text x="246" y="232" fill="var(--mute)" font-size="13">re-ranking. 10, not 50?</text>
<line x1="408" y1="168" x2="408" y2="187" stroke="var(--c2)" stroke-width="1.5"/>
<circle cx="408" cy="198" r="11" fill="none" stroke="var(--c2)" stroke-width="2"/>
<text x="408" y="203" text-anchor="middle" fill="var(--c2)" font-size="14" font-weight="700">4</text>
<text x="426" y="196" fill="var(--ink)" font-size="13" font-weight="700">Fixed test input:</text>
<text x="426" y="214" fill="var(--mute)" font-size="13">output equals the</text>
<text x="426" y="232" fill="var(--mute)" font-size="13">top 10 by score?</text>
<line x1="450" y1="36" x2="463" y2="36" stroke="var(--c2)" stroke-width="1.5"/>
<circle cx="474" cy="36" r="11" fill="none" stroke="var(--c2)" stroke-width="2"/>
<text x="474" y="41" text-anchor="middle" fill="var(--c2)" font-size="14" font-weight="700">3</text>
<text x="492" y="32" fill="var(--ink)" font-size="13" font-weight="700">sim() on two known</text>
<text x="492" y="50" fill="var(--mute)" font-size="13">near-duplicates. 0.3?</text>
<text x="560" y="196" fill="var(--mute)" font-size="13">Looks the same under</text>
<text x="560" y="214" fill="var(--mute)" font-size="13">all four causes, so it</text>
<text x="560" y="232" fill="var(--mute)" font-size="13">separates none of them</text>
<text x="8" y="280" fill="var(--c2)" font-size="14" font-weight="700">Measure at points 1 to 4. The served slate looks the same under every cause.</text>
</svg>
<figcaption>Each numbered circle marks where one cause is measured, with the reading that confirms it. None of the four measurements reads the served slate.</figcaption>
</figure>

The served slate cannot separate the causes. Under each cause, the slate is repetitive, and nothing raises an error. So looking at more served slates cannot tell the causes apart. The causes differ only at the inputs: the pool, the candidate count, the embeddings and the code path. So the measurements go there.

**The rule.** Measure the pool, not the output. The output is the same under all four causes, and the pool is where they separate.

**What goes wrong.** Lowering alpha first is a mistake, because it fixes none of the four causes:

- Cause 1: a lower alpha gives the penalty more weight. Every candidate carries about the same penalty, so the order barely changes (See A6.7.2).
- Cause 2: with 10 candidates for 10 slots, the set is fixed, so no alpha changes it.
- Cause 3: the near-duplicates read 0.3, like unrelated videos. So a larger weight on the penalty still does not single them out.
- Cause 4: MMR is not running, or alpha is stuck in the code. So a new alpha value in config has no effect.

> WEAK: These two are easy to confuse: naming a plausible cause, and saying which measurement separates it from the others. The first part is easy. The second part has been the missing step. The test: for each cause, name the one reading that would confirm it. The same step appears in the diagnosis of low recall (See A4.10.2).

> KEY: Four causes give the same repetitive slate: a homogeneous pool, a small pool, embeddings that miss the axis, or an implementation bug. They separate only at the inputs, so measure the pool, the count, the embeddings and the code path. Changing alpha first fixes none of them.

**Same pattern elsewhere.** The same discrimination step appears in two other places. Low retrieval recall is diagnosed with one measurement per input (See A4.10.2). The inputs there are the eval data, the index, each source and each user segment. A slow fall in watch time with no config change is diagnosed in the same way (See A6.7.3). There the inputs are the pool, the embeddings and the user mix. In all three cases, the output looks the same under every cause. So the measurement goes to the inputs.

#### Check yourself

1. Take causes 2 and 3. For each one, say what you measure, which reading confirms it, and why lowering alpha does not help.
2. A RAG system uses MMR to pick 5 chunks out of 20 retrieved chunks. Users report answers that repeat one passage. Translate the four checks to this system.
3. An engineer pushes the five videos through the stage at alpha = 0.6, and the stage returns Video_A, Video_C, Video_E. Which causes does this rule out, and which remain?

<details><summary>Answers</summary>

1. Cause 2: read the logged candidate count at the input of re-ranking. A reading of 10 confirms it. With 10 candidates for 10 slots the stage can only reorder them, so no alpha changes the set. Cause 3: compute sim() on two videos that a person judges to be near-duplicates. A reading of 0.3 confirms it. The near-duplicates then look as different as unrelated videos. So a larger weight on the penalty still does not single them out.
2. (1) Measure the similarity across all 20 retrieved chunks. Near-copies of one passage leave MMR nothing different to pick. (2) Log how many chunks reach the MMR step. With only 5 chunks, the step can only reorder them. (3) Compute the embedding similarity of two chunks that a person judges to be duplicates. A low value means that the embedding misses the repetition. (4) Push a fixed set of chunks through the step, and check that its picks differ from the top 5 by retrieval score.
3. It rules out cause 4, because the output differs from the top three by score, Video_A, Video_B and Video_C. So MMR runs, with alpha below 1.0. Causes 1 to 3 remain. The test brings its own pool, count and similarities. So it says nothing about the production pool, count or embeddings. The engineer still has to measure those three.

</details>

*Source: core A6.7 (When Diversity Does Not Move: Debugging; Example Walkthrough); core A6.2 (Selection, Not Sorting); core A6.7 (Diversity Metrics; Engagement Metrics; When a Tuned Constant Stops Working); core A4.10 (Diagnosing Low Recall Before Fixing It); qa Q89; review R01 #7; weakness 05 (production debugging under time pressure).*

### A6.7.2 The degenerate case: a pool of near-duplicates


**The question.** What does MMR do when all 50 candidates are near-copies of each other? Is that a bug, and where is the fault?

MMR returns about the top 10 by ranking score, the same slate that ranking alone would give. That is correct behaviour, and the fault is upstream of re-ranking.

> EXAMPLE: An illustration. On one day, retrieval returns 50 candidates that are all clips of one viral goal. Every pair of clips has similarity 0.90. The top five clips have the same scores as the five videos, and alpha = 0.6. Clip_1 has the top score, 0.92, so it takes slot 1. Here is slot 2:
>
> | Candidate | Score | Largest similarity | Relevance - penalty | MMR | Rank by MMR |
> |---|---|---|---|---|---|
> | Clip_2 | 0.91 | 0.90 | 0.546 - 0.360 | 0.186 | 1 |
> | Clip_3 | 0.88 | 0.90 | 0.528 - 0.360 | 0.168 | 2 |
> | Clip_4 | 0.87 | 0.90 | 0.522 - 0.360 | 0.162 | 3 |
> | Clip_5 | 0.85 | 0.90 | 0.510 - 0.360 | 0.150 | 4 |

The re-ranker runs its usual steps, and they change nothing:

1. The re-ranker computes each clip's largest similarity to the selected clips. Every pair has similarity 0.90, so every largest similarity is 0.90.
2. The re-ranker multiplies by 1 - alpha = 0.4. So every clip gets the same penalty, 0.360.
3. The re-ranker subtracts the same 0.360 from every relevance term. Subtracting one constant from every score does not change their order. So Clip_2 wins slot 2, as it would under ranking.
4. At slot 3 and every later slot, the largest similarity is still 0.90 for every clip. So each slot again goes to the highest remaining ranking score.
5. So MMR degenerates to pure relevance ranking. It returns the top 10 by ranking score.

In a real pool the similarities are not all exactly 0.90, so MMR returns approximately the top 10. Suppose they ranged from 0.88 to 0.92. Then the penalties would range from 0.352 to 0.368, a spread of 0.016. The relevance terms of the 0.88 clip and the 0.87 clip differ by only 0.006. So neighbours with close scores can swap places, and the slate stays close to the top 10 by score.

<figure class="viz" id="viz-A6-7-2-constant">
<div class="ctl"><button type="button" id="b642d" aria-pressed="true">Near-duplicate pool</button><button type="button" id="b642v" aria-pressed="false">Varied pool: Video_B to Video_E</button></div>
<svg viewBox="0 0 720 300" role="img" aria-label="Slot 2 at alpha 0.6 for a near-duplicate pool and for the five videos, with each candidate's relevance term split into MMR score and penalty"></svg>
<figcaption>Start with the near-duplicate pool: every bar has the same orange penalty, so the MMR ranks stay 1, 2, 3, 4. Then press the second button: the penalties differ, and the order changes.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-7-2-constant'),svg=f.querySelector('svg'),bd=f.querySelector('#b642d'),bv=f.querySelector('#b642v');
const D={rows:[['Clip_2',0.91,0.90],['Clip_3',0.88,0.90],['Clip_4',0.87,0.90],['Clip_5',0.85,0.90]],sel:'Clip_1',h1:'Near-duplicate pool (an illustration): every pair has similarity 0.90.',h2:'Every penalty is 0.4 x 0.90 = 0.360, so MMR keeps the ranking order.'};
const Vp={rows:[['Video_B',0.91,0.95],['Video_C',0.88,0.30],['Video_D',0.87,0.80],['Video_E',0.85,0.30]],sel:'Video_A',h1:'The five videos: similarities to Video_A from 0.30 to 0.95.',h2:'Penalties run from 0.120 to 0.380, so Video_B falls from first to last.'};
let cur=D;const T=(x,y,t,a)=>`<text x="${x}" y="${y}" ${a}>${t}</text>`;
const INK='fill="var(--ink)" font-size="14"',MU='fill="var(--mute)" font-size="13"',X0=190,K=520;
const draw=()=>{bd.setAttribute('aria-pressed',String(cur===D));bv.setAttribute('aria-pressed',String(cur===Vp));
const R=cur.rows.map(([n,sc,m])=>({n,sc,m,rel:0.6*sc,pen:0.4*m,net:0.6*sc-0.4*m}));
const ord=R.slice().sort((p,q)=>q.net-p.net);R.forEach(x=>{x.rk=ord.indexOf(x)+1});
let s=T(8,20,cur.h1,INK)+T(8,40,'Slot 2 at alpha = 0.6, with '+cur.sel+' selected. Rows are in ranking-score order.',MU)+T(8,62,cur.h2,'fill="var(--c2)" font-size="14" font-weight="700"');
R.forEach((x,i)=>{const y=76+i*46;
s+=T(8,y+16,x.n+', score '+x.sc.toFixed(2),INK+' font-weight="700"')+T(8,y+34,'largest similarity '+x.m.toFixed(2),MU);
s+=`<rect x="${X0}" y="${y+4}" width="${x.net*K}" height="24" fill="var(--c2)"/><rect x="${X0+x.net*K}" y="${y+4}" width="${x.pen*K}" height="24" fill="var(--c3)"/><rect x="${X0}" y="${y+4}" width="${x.rel*K}" height="24" fill="none" stroke="var(--c4)" stroke-width="2"/>`;
s+=T(492,y+14,x.rel.toFixed(3)+' - '+x.pen.toFixed(3)+' = '+x.net.toFixed(3),INK)+T(492,y+32,'rank by MMR: '+x.rk,x.rk===i+1?MU:'fill="var(--c2)" font-size="13" font-weight="700"')});
const L=(x,a,t)=>`<rect x="${x}" y="268" width="14" height="12" ${a}/>`+T(x+20,279,t,'fill="var(--ink)" font-size="13"');
s+=L(8,'fill="none" stroke="var(--c4)" stroke-width="2"','relevance term: 0.6 x score')+L(236,'fill="var(--c2)"','MMR score')+L(360,'fill="var(--c3)"','penalty: 0.4 x largest similarity');
svg.innerHTML=s};
bd.addEventListener('click',()=>{cur=D;draw()});bv.addEventListener('click',()=>{cur=Vp;draw()});draw()})();
</script>
</figure>

Press the second button to compare. With the five videos, the penalties range from 0.120 to 0.380. So MMR changes the order: Video_B falls from first by score to last by MMR. In the near-duplicate pool every penalty is 0.360, so the order does not change.

**The rule.** MMR selects from the pool, and it does not generate. It cannot produce diversity that the pool does not hold. So a homogeneous pool gives a homogeneous slate, and MMR works correctly when it serves one.

**The failure is silent.** A no-op is a step that runs and changes nothing. Here MMR runs and changes nothing, with no exception and no alert. The served slate looks like an ordinary ranking result. So no check on the output can show the problem. Only a measurement of the pool finds it, and that is cause 1 in A6.7.1 (See A6.7.1).

> WEAK: These two are easy to confuse: low MMR scores, and a changed order. "The MMR scores will be low" is true here, and it does not decide the output. The slate depends on the order of the scores, and a constant penalty keeps the order. The test: subtract 0.360 from 0.546, 0.528, 0.522 and 0.510, and check whether their order changes.

**Where the fault is.** The fault is upstream of re-ranking. Either retrieval returned a homogeneous candidate set, or ranking forwarded too few candidates. This follows the rule that retrieval errors are unrecoverable. No later stage can score or select a video that retrieval never returned (See A1.2.2 and A8.2.2).

**What goes wrong.** Lowering alpha does not help. At alpha = 0.3, the penalty is 0.7 x 0.90 = 0.630 for every clip. The scores become -0.357, -0.366, -0.369 and -0.375, still in ranking order. A lower alpha makes every score smaller, and it keeps the order.

> KEY: In a pool of near-duplicates, every candidate gets about the same penalty, so MMR returns about the top 10 by score. That is correct behaviour with no error and no alert. So only a pool measurement finds it, and the fix is upstream.

**Same pattern elsewhere.** A RAG system can retrieve 20 chunks that all repeat one passage. MMR then picks the chunks in retrieval-score order, and the language model still receives one fact several times. The fix is in retrieval, which must return different passages (See A6.8.2). The general rule: a selection step can only choose among the items it receives.

#### Check yourself

1. Walk through slot 2 for Clip_2 (score 0.91) and Clip_3 (score 0.88), at alpha = 0.6, with every similarity at 0.90. Which clip wins, and why does MMR change nothing?
2. An online store's MMR step receives 50 listings of nearly the same black sneaker. The list it serves shows ten near-identical sneakers. Is MMR broken, and where is the fix?
3. A teammate lowers alpha from 0.6 to 0.3 to fix the near-duplicate pool. What changes in the slate?

<details><summary>Answers</summary>

1. Clip_2: the relevance term is 0.6 x 0.91 = 0.546, and the penalty is 0.4 x 0.90 = 0.360. So its MMR score is 0.186. Clip_3: 0.528 - 0.360 = 0.168. Clip_2 wins, as it would by ranking score. Every clip carries the same 0.360 penalty, and subtracting one constant keeps the order. So MMR serves the ranking order.
2. MMR works as designed. Every listing has about the same similarity to the selected listings. So the penalty is about constant, and MMR keeps the relevance order. MMR cannot add variety that its input lacks. The fix is upstream: the retrieval step must return different products, or the earlier stage must forward more varied candidates.
3. Nothing changes in the slate. The penalty becomes 0.7 x 0.90 = 0.630 for every clip. The scores become -0.357, -0.366, -0.369 and -0.375, in the same order as before. So the slate is still the top 10 by score.

</details>

*Source: core A6.7 (The Degenerate Case: An Entire Pool of Near-Duplicates; When Diversity Does Not Move: Debugging; The Same Algorithm in Other Domains); core A8.2 (Latency Optimization); qa Q90; weakness 05 (open by choice: Module 5.2 re-asks R1-R4).*

### A6.7.3 When a tuned constant stops working


**The question.** Six months after shipping alpha = 0.6, watch time has drifted down 4%. Nobody has touched the re-ranking config. Where do you look?

Look at the inputs of re-ranking: the candidate pool, the embeddings and the users. "Nobody changed the config" is a reason to suspect alpha. The data around alpha moved, and alpha stayed fixed.

A constant can stop working without anyone changing it. The steps:

1. Alpha = 0.6 was measured, not derived. The sweep found it as the peak of watch time (See A6.5.3).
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

<figure class="viz" id="viz-A6-7-3-inputs">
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

Cause 5 follows from how 0.6 was chosen. Anything chosen by measurement needs re-tuning on a schedule, because the curve it sits on belongs to data that moves. This system re-tunes its re-ranking parameters once a quarter (See A8.5.1).

**What goes wrong.** A team that reads "config unchanged" as "re-ranking is fine" looks everywhere except at the tuned constant. A team that studies only the falling line can name causes, and it cannot choose between them.

> WEAK: These two are easy to confuse: naming a possible cause, and telling the causes apart. Any of the five causes is easy to name. The useful step is a measurement that separates them. The falling line cannot be that measurement, because it looks the same under all five. A second confusion comes from the report. "Nobody changed the config" reads as proof that re-ranking is fine. In fact it is the reason to suspect the tuned constant.

> KEY: A tuned constant is a measurement with an expiry date. Measure the inputs when a metric drifts with no config change: the pool, the embeddings and the user mix. Then rerun the sweep.

**Same pattern elsewhere.** The value 0.6 belongs to this platform. A product where users arrive with narrower intent, such as search instead of a feed, will have its peak elsewhere. Only the same sweep finds it. The discrimination rule also holds for drift in any model (See A2.5.1). Every kind of drift produces the same falling online number. The kinds separate only when inputs, scores and base rates are checked one at a time (See A2.5.2). Retrieval's low-recall diagnosis uses the same rule (See A4.10.2).

#### Check yourself

1. Walk through the five causes. For each, name the measurement that tests it. Why does the falling watch-time line not help you choose?
2. An online store tuned the alpha of its search re-ranking a year ago. Purchases per search have drifted down, and the config is unchanged. Which inputs do you measure first?
3. A teammate wants to lower alpha to 0.5 today, "to get the diversity back". What do you ask for first?

<details><summary>Answers</summary>

1. Catalog drift: compare the category mix of the 50-candidate pool with six months ago. Embedding staleness: look at the whole distribution of intra-list similarity, not only its mean. Upstream change: measure the pool's entropy before MMR runs. User mix shift: split the metric by user segment. The peak moved: rerun the alpha sweep. The watch-time line falls 4% under all five causes, so it cannot separate them. Only the inputs differ.
2. The same inputs, renamed for the store. Measure the product mix of the candidate pool against a year ago, and the distribution of product-embedding similarity. Measure the pool before re-ranking runs, and the shopper mix by segment and season. Then rerun the alpha sweep, judged on purchases. The unchanged config is the reason to suspect the tuned alpha.
3. Measurements of the inputs, before any change: the pool's category mix, the similarity distribution, the pool's entropy before MMR, and the segment split. With those in hand, a new sweep shows where the peak is now. A guess of 0.5 is a new constant with no measurement behind it.

</details>

*Source: core A6.7 (When a Tuned Constant Stops Working; Note the shape, not the number); core A6.7 (When Diversity Does Not Move: the discriminator); core A8.5 (Retraining Schedule); qa Q96; review R01 #11; weakness 05 (production debugging under time pressure).*

#### What to remember

- A repetitive slate with no error has four causes: a homogeneous pool, a small pool, embeddings that miss the axis, or an implementation bug.
- Each cause has one confirming reading. Intra-pool similarity is near 0.9, or the candidate count is 10. Or sim() reads 0.3 on known near-duplicates, or a test output equals the top 10 by score.
- Measure the pool, not the output. The served slate looks the same under all four causes, and lowering alpha fixes none of them.
- In a pool of near-duplicates, every candidate gets about the same penalty, so MMR returns about the top 10 by score.
- That is correct behaviour. It raises no error and no alert, so only a pool measurement finds it.
- The fault is upstream, in retrieval or in the number of candidates that ranking forwards. Retrieval errors are unrecoverable.
- A tuned constant is a measurement with an expiry date. For a drift with no config change, first measure the pool, the embeddings and the user mix. Then rerun the sweep.
