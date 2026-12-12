## A6.4 Measuring diversity

Module A6.3 showed how MMR picks a slate. This module explains the three numbers that report what MMR changed in the served slate. Topic A6.2.2 introduced them (See A6.2.2). Category entropy reads the category labels of the 10 videos. Creator diversity reads their creators. Intra-list similarity reads their embeddings. Each metric reads a different input, so each one misses something that another one detects. The module comes after A6.3, because each number is read against the algorithm that changed the slate. It first sets up the experiment that produces these numbers. Then it teaches each metric: how to compute it, how to read it, and what it cannot detect. Finally it explains why MMR does not optimize entropy, although lowering alpha usually raises it.

### A6.4.1 What a re-ranking experiment measures


**The question.** An experiment must show what MMR changed in the served slates. What do its two arms serve, and why can the diversity metrics differ between them at all?

The two arms serve different sets of videos. Control serves ranking's top 10 directly. Treatment lets MMR select 10 of ranking's top 50. All three diversity metrics read only the set of videos. The arms serve different sets, so the metrics can differ between them.

> EXAMPLE: The top five of ranking's 50 candidates (See A6.1.1), and the first slots that each arm serves.
>
> | Slot | Control: ranking's top 10, by score | Treatment: MMR selects 10 of the 50 |
> |---|---|---|
> | 1 | Video_A, 0.92, sports, creator_1 | Video_A, 0.92, sports, creator_1 |
> | 2 | Video_B, 0.91, sports, creator_1 | Video_C, 0.88, comedy, creator_4 |
> | 3 | Video_C, 0.88, comedy, creator_4 | Video_E, 0.85, music, creator_7 |
> | 4 | Video_D, 0.87, sports, creator_9 | chosen by MMR from the rest of the pool |
> | 5 | Video_E, 0.85, music, creator_7 | chosen by MMR from the rest of the pool |

Video_B has the second-highest score in the pool, so control serves it in slot 2. Treatment leaves it out of the first three, because it nearly duplicates Video_A. The MMR arithmetic for these picks is worked out step by step elsewhere (See A6.3.2). So the two arms serve different sets of videos.

The experiment runs in five steps.

1. The A/B framework splits users at random into two arms (See A7.8).
2. In control, serving shows ranking's top 10 by score.
3. In treatment, MMR selects 10 of ranking's top 50 and orders them. Serving shows them.
4. An offline analytics job computes the three diversity metrics on every served slate.
5. The same job computes the user metrics for the users of each arm: CTR, watch time, engagement rate and daily active users (DAU).

Step 4 reads the served slate, because the user saw the served slate. Step 5 reads the same users, so the diversity numbers and the user numbers describe one experiment.

<figure class="viz" id="viz-A6-4-1-arms">
<svg viewBox="0 0 720 320" role="img" aria-label="Control serves ranking's top 10 by score. Treatment serves MMR's selection of 10 from the top 50. A stage that only shuffled control's 10 would serve the same set. Diversity metrics are computed on each served slate, and user metrics on the users of each arm">
<defs><marker id="arr-6-5-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="4" y="52">Control</text><text x="4" y="132">Treatment</text><text x="4" y="212">Shuffle</text></g>
<g font-size="13" fill="var(--mute)"><text x="4" y="70">ranking only</text><text x="4" y="150">MMR</text><text x="4" y="230">hypothetical</text></g>
<g fill="var(--soft)" stroke="var(--line)">
<rect x="92" y="32" width="130" height="48" rx="8"/><rect x="244" y="32" width="130" height="48" rx="8"/>
<rect x="92" y="112" width="130" height="48" rx="8"/><rect x="244" y="112" width="130" height="48" rx="8"/>
</g>
<g fill="none" stroke="var(--mute)" stroke-dasharray="5 4"><rect x="92" y="192" width="130" height="48" rx="8"/><rect x="244" y="192" width="130" height="48" rx="8"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="157" y="52">ranking's top 50,</text><text x="157" y="69">sorted by score</text>
<text x="309" y="52">serve the top 10</text><text x="309" y="69">by score</text>
<text x="157" y="132">ranking's top 50,</text><text x="157" y="149">sorted by score</text>
<text x="309" y="132">MMR selects</text><text x="309" y="149">10 of the 50</text>
<text x="157" y="212">ranking's top 50,</text><text x="157" y="229">sorted by score</text>
<text x="309" y="212">take the top 10,</text><text x="309" y="229">then shuffle them</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-6-5-1)">
<path d="M224 56 H240"/><path d="M376 56 H390"/><path d="M224 136 H240"/><path d="M376 136 H390"/><path d="M224 216 H240"/><path d="M376 216 H390"/>
</g>
<g stroke-width="1.5">
<rect x="394" y="34" width="58" height="44" rx="6" fill="var(--c1)" fill-opacity="0.22" stroke="var(--c1)"/><rect x="456" y="34" width="58" height="44" rx="6" fill="var(--c1)" fill-opacity="0.22" stroke="var(--c1)"/><rect x="518" y="34" width="58" height="44" rx="6" fill="var(--c3)" fill-opacity="0.22" stroke="var(--c3)"/><rect x="580" y="34" width="58" height="44" rx="6" fill="var(--c1)" fill-opacity="0.22" stroke="var(--c1)"/><rect x="642" y="34" width="58" height="44" rx="6" fill="var(--c4)" fill-opacity="0.22" stroke="var(--c4)"/>
<rect x="394" y="114" width="58" height="44" rx="6" fill="var(--c1)" fill-opacity="0.22" stroke="var(--c1)"/><rect x="456" y="114" width="58" height="44" rx="6" fill="var(--c3)" fill-opacity="0.22" stroke="var(--c3)"/><rect x="518" y="114" width="58" height="44" rx="6" fill="var(--c4)" fill-opacity="0.22" stroke="var(--c4)"/>
</g>
<g stroke-width="1.5" stroke-dasharray="4 3">
<rect x="394" y="194" width="58" height="44" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><rect x="456" y="194" width="58" height="44" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/><rect x="518" y="194" width="58" height="44" rx="6" fill="var(--c4)" fill-opacity="0.12" stroke="var(--c4)"/><rect x="580" y="194" width="58" height="44" rx="6" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/><rect x="642" y="194" width="58" height="44" rx="6" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/>
</g>
<g font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">
<text x="423" y="52">A</text><text x="485" y="52">B</text><text x="547" y="52">C</text><text x="609" y="52">D</text><text x="671" y="52">E</text>
<text x="423" y="132">A</text><text x="485" y="132">C</text><text x="547" y="132">E</text>
<text x="423" y="212">D</text><text x="485" y="212">A</text><text x="547" y="212">E</text><text x="609" y="212">C</text><text x="671" y="212">B</text>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="423" y="69">sports</text><text x="485" y="69">sports</text><text x="547" y="69">comedy</text><text x="609" y="69">sports</text><text x="671" y="69">music</text>
<text x="423" y="149">sports</text><text x="485" y="149">comedy</text><text x="547" y="149">music</text>
<text x="423" y="229">sports</text><text x="485" y="229">sports</text><text x="547" y="229">music</text><text x="609" y="229">comedy</text><text x="671" y="229">sports</text>
</g>
<g font-size="13" fill="var(--mute)"><text x="394" y="96">+ 5 more videos</text><text x="586" y="132">+ 7 more,</text><text x="586" y="149">chosen by MMR</text></g>
<text x="92" y="258" font-size="13" fill="var(--c2)">Same 10 videos as control, so all three diversity metrics equal control's values.</text>
<line x1="4" y1="272" x2="716" y2="272" stroke="var(--line)"/>
<g font-size="13" fill="var(--ink)"><text x="4" y="292">Computed on each served slate: category entropy, creator diversity, intra-list similarity.</text><text x="4" y="312">Computed on the users of each arm: CTR, watch time, engagement rate, DAU.</text></g>
</svg>
<figcaption>Three ways to fill the 10 slots, with the first slots shown. Control and treatment serve different sets, so the diversity metrics can differ. A stage that only shuffles control's 10 serves the same set, so all three metrics stay at the control value.</figcaption>
</figure>

**Why the diversity metrics can differ.** The three metrics read only the set of videos (See A6.2.2). Category entropy reads the category counts. Creator diversity reads which creators are present. Intra-list similarity averages a similarity over all pairs of videos, and a pair has no order. Now suppose treatment only shuffled control's 10 videos. Then each user would see the same 10 videos that control would show, in a new order. So all three metrics would stay at the control value, and the test could show no diversity gain at all.

**Where the gain comes from.** Every diversity gain comes from a substitution. A lower-scored but dissimilar candidate takes the place of a higher-scored redundant one. In the example, Video_E (0.85, music) enters the first three, and Video_B (0.91, a near-duplicate of Video_A) leaves them.

**What the CTR dip means.** Each substitution replaces a video that ranking scored higher. So treatment gives up some clicks, and its CTR dips a little. The dip is the cost of the swapped-out videos. In the A/B test at alpha = 0.6, CTR fell from 8.5% to 8.3%. Watch time rose from 195 s to 202 s (See A6.5.1).

**The rule.** A re-ranking experiment compares ranking's top 10 (control) with MMR's selection of 10 from 50 (treatment). The diversity metrics are computed on each served slate. The user metrics are computed on the users of each arm. The diversity metrics can differ only because the arms serve different sets.

**What goes wrong.** Three errors hide a real effect or misread it.

- **The treatment receives only 10 candidates.** MMR can then only permute them, so all three metrics stay at the control value for every alpha. Log the number of candidates that reaches re-ranking (See A6.7.1).
- **A metric is computed on the wrong slate,** such as the pool instead of the served 10. A flat result then says nothing about MMR. Check which slate each metric reads before trusting it (See A6.5.3).
- **Only the user metrics are reported.** A CTR drop shown alone looks like a regression. The diversity block shows the gain that came with the drop, so report both halves (See A6.5.1).

> KEY: Control serves ranking's top 10, and treatment serves MMR's 10 of 50. The arms serve different sets, so the three set-based diversity metrics can differ. A treatment that only shuffled the same 10 would leave all three at the control value.

#### Check yourself

1. Use the five videos of the example. Walk through what control and treatment serve in slots 1 to 3. Then explain why the three diversity metrics can differ between the arms.
2. A job site adds a final stage that picks 10 openings from a pool of 50. Its purpose is to stop one employer from filling the page. Design the test: what do control and treatment serve, and which numbers are computed on what?
3. A teammate runs the test. Category entropy, creator diversity and intra-list similarity come out exactly equal in both arms, for every alpha tried. What do you check first?

<details><summary>Answers</summary>

1. Control serves the top 10 by score, so slots 1 to 3 hold Video_A, Video_B and Video_C. Treatment serves Video_A, Video_C and Video_E, because MMR leaves out Video_B, a near-duplicate of Video_A. So the arms serve different sets. The three metrics read only the set: the category counts, the creators present, and the similarity of every pair. Different sets can give different values. A shuffled copy of the same set would give the same values.
2. Users are split at random into two arms. Control serves the ranker's top 10 openings by score. Treatment serves the final stage's 10 of 50. The diversity metrics, such as the number of distinct employers out of 10, are computed on each served page. The user metrics, such as the apply rate, are computed on the users of each arm. The employer metrics can differ only because treatment can select openings from other employers in the pool.
3. First log the number of candidates that reaches re-ranking. A count of 10 means MMR can only permute them, so no set metric can change at any alpha. A count of 50 means the pool size is not the cause. Next, push a fixed slate through, and check that the selection differs from the top 10 by score. Identical output means MMR is not running, or alpha is pinned at 1.0 (See A6.7.1). Finally, check that the metrics read the served slate.

</details>

*Source: core A6.4 (Measuring Re-Ranking Impact; Engagement Metrics: A/B Test; Tuning alpha for Optimal Trade-Off); core A6.1 (The Re-Ranking Problem); core A6.2 (Selection, Not Sorting); core A6.4 (Example Walkthrough; When Diversity Does Not Move: Debugging); qa Q86, Q89, Q100.*

### A6.4.2 Shannon entropy: what it measures


**The question.** A slate of 6 sports, 2 comedy, 1 music and 1 news video has a category entropy of 1.0889 (See A1.2.4). What does that number measure, and how is it computed correctly?

Entropy measures how evenly a slate's videos spread over the categories. Measured over categories, it is also called category coverage (See A1.2.2). It is 0 when one category holds every video. It is largest when every category has the same share. The number is built from one idea: surprise.

> EXAMPLE: Draw one video at random from a slate of 10, and look at its category. How surprised are you?
>
> | Slate | Can you guess the category before you look? | Surprise |
> |---|---|---|
> | all 10 videos are sports | yes: sports | none |
> | the 10 spread evenly over 4 categories | no | the largest possible |

Entropy is the average surprise of this draw. It takes two steps to build.

**Step 1: the surprise of one outcome.** An outcome with probability p has surprise log(1/p). Here log is the natural logarithm. log(x) answers one question: to what power must e = 2.718 be raised to give x? So log(1) = 0, because any number to the power 0 is 1.

| Probability p | Surprise log(1/p) |
|---|---|
| 1.0, certain | 0.0 |
| 0.5 | 0.6931 |
| 0.1, rare | 2.3026 |

A rare outcome gives a large surprise, and a certain one gives none. The log has one more useful property: the surprises of independent outcomes add up. Two independent outcomes with p = 0.5 each occur together with p = 0.25. And log(1/0.25) = 1.3863, which is 0.6931 + 0.6931.

**Step 2: average the surprises.** Weight each category's surprise by its share of the slate, and add the results:

```
H = sum_i p_i log(1/p_i) = -sum_i p_i log p_i     # i runs over the categories
```

Here p_i is the share of the slate in category i. Now compute H for this slate.

| Category | Videos | Share p_i | Surprise log(1/p_i) | Term p_i log(1/p_i) |
|---|---|---|---|---|
| sports | 6 | 0.6 | 0.5108 | 0.3065 |
| comedy | 2 | 0.2 | 1.6094 | 0.3219 |
| music | 1 | 0.1 | 2.3026 | 0.2303 |
| news | 1 | 0.1 | 2.3026 | 0.2303 |
| all four | 10 | 1.0 | | H = 1.0889 |

The terms are rounded to 4 decimals. The rounded terms add to 1.0890, and the exact sum is 1.0889.

The computation runs in four steps.

1. Count the videos in each category: 6, 2, 1 and 1.
2. Divide each count by 10. This gives the shares 0.6, 0.2, 0.1 and 0.1.
3. Multiply each share by its surprise. Sports is common, so its surprise is small: 0.5108. Music is rare, so its surprise is large, 2.3026, but its share is small.
4. Add the four terms. H = 1.0889.

The sum has 4 terms, one per category. Each video counts once, through its category's share. So the sum never runs over the 10 videos.

The figure lets you change the slate. Click a video to change its category, or use the buttons.

<figure class="viz" id="viz-A6-4-2-entropy">
<div class="ctl"><button type="button" data-p="0">All sports</button><button type="button" data-p="1">6 / 2 / 1 / 1</button><button type="button" data-p="2">4 / 2 / 1 / 3</button><button type="button" data-p="3">3 / 3 / 2 / 2</button></div>
<svg viewBox="0 0 720 352" role="img" aria-label="A slate of 10 videos by category, the entropy term of each category, and the entropy H as a stacked bar against the ceiling log(4)"></svg>
<figcaption>Click a video to change its category, or press a button. Each term is a category's share times its surprise, and the bar stacks the four terms against the ceiling log(4) = 1.3863. Two slates with the same 4 categories present can have very different entropy.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-4-2-entropy'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const cats=['sports','comedy','music','news'],C={sports:'var(--c1)',comedy:'var(--c3)',music:'var(--c4)',news:'var(--c2)'};
const P=[Array(10).fill('sports'),['sports','sports','comedy','sports','music','sports','news','sports','comedy','sports'],['sports','sports','comedy','sports','music','sports','news','news','comedy','news'],['sports','comedy','sports','news','music','comedy','news','sports','music','comedy']];
const key=s=>cats.map(c=>s.filter(x=>x===c).length).join(',');
const PK=P.map(key),L4=Math.log(4),d4=v=>v.toFixed(4);
let slate=P[1].slice();
const draw=focus=>{const rows=cats.map(c=>{const k=slate.filter(x=>x===c).length,p=k/10;return {c,k,p,s:p>0?Math.log(1/p):null,t:p>0?p*Math.log(1/p):0}});
const H=rows.reduce((a,r)=>a+r.t,0),pres=rows.filter(r=>r.k>0).length;
let o=`<text x="4" y="18" fill="var(--ink)" font-size="14" font-weight="700">A served slate of 10 videos. Click a video to change its category.</text>`;
o+=slate.map((c,i)=>`<g data-i="${i}" tabindex="0" role="button" aria-label="Video ${i+1}: ${c}. Press to change its category." style="cursor:pointer"><rect x="${4+i*71.5}" y="28" width="64" height="40" rx="6" fill="${C[c]}" fill-opacity="0.22" stroke="${C[c]}"/><text x="${36+i*71.5}" y="53" text-anchor="middle" fill="var(--ink)" font-size="13">${c}</text></g>`).join('');
o+=`<g font-size="13" fill="var(--mute)"><text x="28" y="100">Category</text><text x="200" y="100" text-anchor="end">Videos</text><text x="300" y="100" text-anchor="end">Share p</text><text x="480" y="100" text-anchor="end">Surprise log(1/p)</text><text x="660" y="100" text-anchor="end">Term p x log(1/p)</text></g><line x1="4" y1="108" x2="672" y2="108" stroke="var(--line)"/>`;
rows.forEach((r,i)=>{const y=128+i*22;o+=`<rect x="8" y="${y-11}" width="12" height="12" fill="${C[r.c]}" fill-opacity="0.6"/><g font-size="14" fill="var(--ink)"><text x="28" y="${y}">${r.c}</text><text x="200" y="${y}" text-anchor="end">${r.k}</text><text x="300" y="${y}" text-anchor="end">${r.p.toFixed(1)}</text><text x="480" y="${y}" text-anchor="end">${r.s===null?'no videos':d4(r.s)}</text><text x="660" y="${y}" text-anchor="end">${d4(r.t)}</text></g>`});
o+=`<line x1="4" y1="204" x2="672" y2="204" stroke="var(--line)"/><text x="28" y="224" fill="var(--ink)" font-size="14" font-weight="700">Sum over the 4 categories: H</text><text x="660" y="224" text-anchor="end" fill="var(--ink)" font-size="14" font-weight="700">${d4(H)}</text>`;
const x0=110,W=560;let x=x0;
o+=`<text x="4" y="273" fill="var(--ink)" font-size="14">H, by term</text>`;
rows.forEach(r=>{const w=W*r.t/L4;if(w>0.01){o+=`<rect x="${x.toFixed(1)}" y="256" width="${w.toFixed(1)}" height="24" fill="${C[r.c]}" fill-opacity="0.5" stroke="${C[r.c]}"/>`;x+=w}});
o+=`<rect x="${x0}" y="256" width="${W}" height="24" fill="none" stroke="var(--mute)" stroke-dasharray="4 3"/><line x1="${x0+W}" y1="248" x2="${x0+W}" y2="288" stroke="var(--c4)" stroke-width="3"/><text x="${x0+W}" y="243" text-anchor="end" fill="var(--c4)" font-size="13">ceiling log(4) = 1.3863</text><text x="${x0}" y="302" text-anchor="middle" fill="var(--mute)" font-size="13">0</text>`;
o+=`<text x="4" y="326" fill="var(--ink)" font-size="14">Categories present: ${pres}. H = ${d4(H)} nats, which is ${(H/Math.log(2)).toFixed(3)} bits and ${Math.round(100*H/L4)}% of the ceiling.</text>`;
o+=`<text x="4" y="346" fill="var(--mute)" font-size="13">Each term is rounded to 4 decimals. H is their sum before rounding.</text>`;
svg.innerHTML=o;
svg.querySelectorAll('g[data-i]').forEach(g=>{const i=+g.dataset.i,go=kb=>{slate[i]=cats[(cats.indexOf(slate[i])+1)%4];draw(kb?i:undefined)};g.addEventListener('click',()=>go(false));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go(true)}})});
const k=key(slate);bs.forEach(b=>b.setAttribute('aria-pressed',String(PK[+b.dataset.p]===k)));
if(focus!==undefined){const g=svg.querySelector(`g[data-i="${focus}"]`);if(g)g.focus()}};
bs.forEach(b=>b.addEventListener('click',()=>{slate=P[+b.dataset.p].slice();draw()}));
draw()})();
</script>
</figure>

The buttons give the four slates of this table:

| Slate: sports / comedy / music / news | H | Share of the ceiling log(4) |
|---|---|---|
| 10 / 0 / 0 / 0 | 0.0000 | 0% |
| 6 / 2 / 1 / 1 | 1.0889 | 79% |
| 4 / 2 / 1 / 3 | 1.2799 | 92% |
| 3 / 3 / 2 / 2 | 1.3662 | 99% |
| ceiling, log(4) | 1.3863 | 100% |

A category with no videos adds nothing to the sum. So the all-sports slate has H = 0, the floor. The ceiling log(4) = 1.3863 needs 2.5 videos in every category. Ten videos cannot split that way, so 3 / 3 / 2 / 2 is the most even slate of 10, at 1.3662.

**The rule.** For K categories, entropy runs from 0 to log(K). It measures evenness: how evenly the slots are spread over the categories. A count of the categories measures only presence. The slates 6 / 2 / 1 / 1 and 3 / 3 / 2 / 2 both contain 4 categories, so a count reports 4 for both. Entropy reports 1.09 for the first slate and 1.37 for the second. The first is lower because sports holds 6 of its 10 slots. A user who scrolls the list experiences diversity as evenness.

**Units.** The natural log gives entropy in nats. The base-2 log gives bits. To convert nats to bits, divide by log(2) = 0.6931, so 1.0889 nats is 1.571 bits. Either unit works, but never compare two values in different units. All entropy values in this module are in nats.

**The ceiling is also an error check.** No slate over K categories can score above log(K). So a computed value above log(K) means the computation is wrong. A slate over 2 categories cannot exceed log(2) = 0.6931, so a reported 2.83 is a bug.

**What goes wrong.** Three mistakes give a wrong answer.

- Summing over the videos instead of the categories. The first callout below shows the numbers.
- Comparing a value in bits with a value in nats. 1.0889 nats and 1.571 bits describe the same slate.
- Counting the categories instead of computing entropy. The count reports 4 for both 6 / 2 / 1 / 1 and 3 / 3 / 2 / 2.

> WEAK: These two are easy to confuse: a sum over the categories and a sum over the videos. Take a slate of 3 type-A videos and 7 type-B videos. The correct sum has one term per category: H = -(0.3 log 0.3 + 0.7 log 0.7) = 0.6109. One mistake multiplies each term by its count: -0.3 log(0.3) x 3 - 0.7 log(0.7) x 7 = 2.8313. That counts every video twice, once through p and once through the count. The ceiling check finds the error at once: 2.8313 is about four times log(2) = 0.6931.

> WEAK: These two are easy to confuse: writing the formula and computing the number. Take a slate of 5, 3 and 2 videos. "H = -sum_i p_i log p_i" only restates the definition. "H = 1.03 against a ceiling of 1.10" is a finding: the slate reaches 94% of the ceiling. So finish the arithmetic, and then compare the result with log(K).

**Same pattern elsewhere.** The formula needs only counts over a few classes, so it is not tied to video categories. Topic A6.4.4 points it at creators. An online store can point it at the product categories of its top 10 search results (See A6.8.3). In every case, entropy measures how evenly the items spread over the classes.

> KEY: Entropy is the average surprise of one random draw from the slate: H = -sum_i p_i log p_i, with one term per category. It runs from 0 to log(K), and a value above log(K) is a bug. It measures how evenly the videos spread over the categories.

#### Check yourself

1. Walk through H for the slate with 4 sports, 2 comedy, 1 music and 3 news videos, term by term. Then compare the result with the ceiling.
2. A music app builds a playlist of 10 songs: 6 pop, 2 rock and 2 jazz. Compute the genre entropy, and say how close the playlist is to an even spread.
3. A dashboard reports a category entropy of 2.94 for a slate with 6 sports, 2 comedy, 1 music and 1 news video. What went wrong?

<details><summary>Answers</summary>

1. The shares are 0.4, 0.2, 0.1 and 0.3. The surprises are 0.9163, 1.6094, 2.3026 and 1.2040. The terms are 0.3665, 0.3219, 0.2303 and 0.3612, and they add up to H = 1.2799. The ceiling for 4 categories is log(4) = 1.3863. So the slate reaches 92% of the ceiling, and it passes the error check.
2. The shares are 0.6, 0.2 and 0.2. The terms are 0.6 x 0.5108 = 0.3065 for pop, and 0.2 x 1.6094 = 0.3219 each for rock and jazz. H = 0.3065 + 0.3219 + 0.3219 = 0.9503. There are 3 genres, so the ceiling is log(3) = 1.0986. The playlist reaches 86% of the ceiling, and pop holds 6 of the 10 songs.
3. No slate over 4 categories can exceed log(4) = 1.3863, so 2.94 is a bug. It matches the double-counting mistake: multiplying each term by its count gives 0.3065 x 6 + 0.3219 x 2 + 0.2303 + 0.2303, which is about 2.94. The correct sum, with one term per category, is 1.0889.

</details>

*Source: core A6.4 (Shannon Entropy: What It Measures; Diversity Metrics: Category Coverage); core A6.2 (Selection, Not Sorting); qa Q85; weakness 05 (Shannon entropy: the sum runs over categories, not items; Stopping one step before the number); review R02 #26.*

### A6.4.3 Reading an entropy number: ceiling first, then control


**The question.** A colleague reports "our category entropy is 1.09". Is that good?

It cannot be judged yet. Two more numbers are needed. The ceiling log(K) sets the scale, and the control value sets the gain. The number 1.09 alone carries no information.

> EXAMPLE: The same reported value, 1.09, with four different numbers of categories K.
>
> | K | Ceiling log(K) | 1.09 as a share of the ceiling | Verdict |
> |---|---|---|---|
> | 3 | 1.0986 | 99% | excellent |
> | 4 | 1.3863 | 79% | decent |
> | 8 | 2.0794 | 52% | mediocre |
> | 20 | 2.9957 | 36% | poor |

The same number gets four verdicts. With 3 categories, 1.09 is close to the most even spread possible. With 20, it reaches about a third of the ceiling. So the number alone cannot be judged. In the figure, the slider changes K while the reported value stays at 1.09.

<figure class="viz" id="viz-A6-4-3-ceiling">
<div class="ctl"><label for="k6-5-3">Number of categories K</label><input type="range" id="k6-5-3" min="0" max="4" step="1" value="2"><output id="o6-5-3"></output></div>
<svg viewBox="0 0 720 196" role="img" aria-label="A reported entropy of 1.09 drawn against the range from 0 to the ceiling log(K), for the chosen number of categories K"></svg>
<figcaption>The reported value stays at 1.09, and only K changes. The green line is the ceiling log(K), and the dot is 1.09. The verdicts come from the table above, for K = 3, 4, 8 and 20. At K = 2 the dot lies above the ceiling, so the value must be a bug.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-4-3-ceiling'),svg=f.querySelector('svg'),r=f.querySelector('#k6-5-3'),o=f.querySelector('#o6-5-3');
const Ks=[2,3,4,8,20],V={3:'excellent',4:'decent',8:'mediocre',20:'poor'},h=1.09,X=v=>90+v*187.5;
const draw=()=>{const K=Ks[+r.value],c=Math.log(K),over=h>c,col=over?'var(--c3)':'var(--c2)',xc=X(c).toFixed(1),xh=X(h).toFixed(1);
o.textContent='K = '+K;
let s=`<text x="4" y="22" fill="var(--ink)" font-size="15">Reported entropy: 1.09. Ceiling for ${K} categories: log(${K}) = ${c.toFixed(4)}.</text>`;
s+=over?`<text x="4" y="46" fill="var(--c3)" font-size="15">1.09 is above the ceiling. No slate can score that, so the computation has a bug.</text>`:`<text x="4" y="46" fill="var(--ink)" font-size="15">1.09 is ${Math.round(100*h/c)}% of the ceiling: ${V[K]}.</text>`;
s+=`<text x="4" y="107" fill="var(--mute)" font-size="13">0 to log(K)</text><rect x="${X(0)}" y="88" width="${(X(c)-X(0)).toFixed(1)}" height="28" rx="4" fill="var(--soft)" stroke="var(--line)"/><rect x="${X(0)}" y="88" width="${(X(Math.min(h,c))-X(0)).toFixed(1)}" height="28" rx="4" fill="var(--c2)" fill-opacity="0.22"/>`;
s+=`<line x1="${xc}" y1="76" x2="${xc}" y2="128" stroke="var(--c4)" stroke-width="3"/><text x="${xc}" y="70" text-anchor="middle" fill="var(--c4)" font-size="13">ceiling ${c.toFixed(4)}</text>`;
if(over)s+=`<line x1="${xc}" y1="102" x2="${xh}" y2="102" stroke="var(--c3)" stroke-width="2" stroke-dasharray="5 4"/>`;
s+=`<circle cx="${xh}" cy="102" r="7" fill="${col}"/><text x="${xh}" y="146" text-anchor="middle" fill="${col}" font-size="13">1.09</text>`;
s+=`<line x1="${X(0)}" y1="164" x2="${X(3.2)}" y2="164" stroke="var(--mute)"/>`;
for(let v=0;v<=3;v+=0.5)s+=`<line x1="${X(v)}" y1="160" x2="${X(v)}" y2="168" stroke="var(--mute)"/><text x="${X(v)}" y="186" text-anchor="middle" fill="var(--mute)" font-size="13">${v.toFixed(1)}</text>`;
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The reading procedure.** Read an entropy number in three steps.

1. **Ceiling.** Find K, the number of categories available, and compute log(K). Divide the reported value by it. A value above log(K) is a bug (See A6.4.2), so stop and check the computation first.
2. **Control.** Find the control value: the entropy of ranking's top 10 served directly, before re-ranking. The difference between the two values is the gain from re-ranking.
3. **Interpret.** Only now can the number be judged.

The ceiling comes first, because it sets the scale. Without K, the number cannot be placed on any scale. Without the control, it can still be placed on a scale, and only the gain stays unknown. So the ceiling is the decisive half.

Now apply the procedure to the A/B test, which used 4 categories (See A6.5.1).

| Arm | Category entropy | Share of log(4) = 1.3863 |
|---|---|---|
| control: ranking only | 0.64 | 46% |
| treatment: MMR at alpha = 0.6 | 0.95 | 69% |

1. Both values are below 1.3863, so neither one is a bug.
2. The gain is 0.95 / 0.64 = 1.48, so re-ranking raised entropy by 48%.
3. Treatment's slates reach 69% of the ceiling, against 46% for control.

The 6 / 2 / 1 / 1 slate, at 1.0889, is an illustration of the scale. The served slates in the A/B test score lower: 0.64 for control and 0.95 for treatment.

> NOTE: log(K) is the ceiling of the formula. One slate of 10 videos cannot always reach it. Ten videos cannot split evenly over 4 categories, so their highest entropy is 1.3662 (See A6.4.2). And 10 videos can show at most 10 categories. So for K = 20, one slate cannot score above log(10) = 2.3026.

**The rule.** A bounded metric means nothing without its bound. So read entropy against log(K) first, and then against its control value.

**What goes wrong.** Each missing half gives its own wrong reading. A reader without K can call 1.09 decent. Over 20 categories, it is only 36% of the ceiling. A reader without the control sees only the place of 0.95 on the scale: 69%. That reader cannot see that re-ranking raised entropy by 48%. A team that moves to a new domain also has a new K, so it must compute the ceiling again (See A6.8.3).

> WEAK: One past answer named the control as the context needed to judge "entropy 1.09", and stopped there. The control is one half. The ceiling is the decisive half, because the same 1.09 is 99% of the ceiling with 3 categories and 36% with 20. So ask for K first.

**Same pattern elsewhere.** The habit applies to every bounded metric: recall@K, nDCG and any normalized score. Find the bound before judging a value. Creator entropy has its own ceiling: log(5) = 1.6094 for 5 creators (See A6.4.4).

> KEY: An entropy figure alone carries no information. Read it against its ceiling log(K) first, because the ceiling sets the scale. Then read it against its control, because the control sets the gain.

#### Check yourself

1. The A/B test reports a treatment entropy of 0.95 over 4 categories. Walk through the reading procedure, with the arithmetic.
2. A news app reports a topic entropy of 1.09 for its feed, over 6 topics. Read the number, and say what else you need.
3. Team A reports a category entropy of 1.2 over 4 categories. Team B reports 1.5 over 20 categories. Whose slates spread more evenly?

<details><summary>Answers</summary>

1. First the ceiling: log(4) = 1.3863. 0.95 is below it, so it is not a bug, and it is 69% of the ceiling. Then the control: ranking alone scored 0.64, which is 46% of the ceiling. So re-ranking raised entropy by 0.95 / 0.64 = 1.48, a 48% gain. Then interpret: treatment's slates spread over the categories more evenly than ranking's slates, and they stay below the ceiling.
2. The ceiling is log(6) = 1.7918, so 1.09 is 61% of it. The value is below the ceiling, so it is not a bug. You still need the control: the feed's topic entropy before re-ranking. Only with the control can you say whether re-ranking helped.
3. Team A's 1.2 is 87% of log(4) = 1.3863. Team B's 1.5 is 50% of log(20) = 2.9957. One slate of 10 can reach at most log(10) = 2.3026. Even against that limit, 1.5 is only 65%. So Team A's slates spread more evenly, although its number is smaller.

</details>

*Source: core A6.4 (Diversity Metrics: Category Coverage; Engagement Metrics: A/B Test; The Metrics in Another Domain); qa Q94; weakness 05 (Reading a metric without its scale).*

### A6.4.4 Creator diversity, and what it is blind to


**The question.** Creator diversity reports how many different creators a slate contains. Does it show when one creator holds many of the slots?

No. Creator diversity counts which creators are present. It does not count how many slots each one holds. So two slates with very different concentration can get the same value. "Blind to concentration" means exactly this: the metric does not change when one creator takes slots from the others.

> EXAMPLE: One served slate of 10 videos, by creator.
>
> | Slot | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
> |---|---|---|---|---|---|---|---|---|---|---|
> | Creator | c1 | c1 | c3 | c2 | c1 | c4 | c2 | c5 | c1 | c3 |
>
> c1 holds 4 slots, c2 and c3 hold 2 each, and c4 and c5 hold 1 each: 4 + 2 + 2 + 1 + 1 = 10.

The metric takes three steps.

1. List the distinct creators: c1, c2, c3, c4 and c5. That is 5.
2. Divide by the number of slots: 5 / 10 = 50%.
3. Compare the result with the target range of 60-80%. This slate is below it.

```
creator diversity = unique_creators / num_items = 5 / 10 = 50%
```

**What the count cannot show.** Now compare two slates with 5 creators each.

| Slate | Videos by creator | Slots per creator | Creator diversity |
|---|---|---|---|
| A | c1, c1, c1, c1, c2, c2, c3, c3, c4, c5 | 4, 2, 2, 1, 1 | 5 / 10 = 50% |
| B | c1, c1, c2, c2, c3, c3, c4, c4, c5, c5 | 2, 2, 2, 2, 2 | 5 / 10 = 50% |

In slate A, one creator holds 4 of the 10 slots. Slate B is perfectly even. A user who scrolls slate A sees c1 in 4 of the 10 slots, so the two slates give very different experiences. The metric gives both 50%, because step 1 only lists who is present.

**What separates them: entropy over creators.** The entropy formula of A6.4.2 works on any counts over a few classes. Point it at the creators instead of the categories.

| Slate | Shares | Creator entropy |
|---|---|---|
| A | 0.4, 0.2, 0.2, 0.1, 0.1 | 1.4708 |
| B | 0.2, 0.2, 0.2, 0.2, 0.2 | 1.6094 = log(5) |

Slate B reaches log(5) = 1.6094, the maximum for 5 creators. Slate A stays below it, because c1 holds 0.4 of the slate. So entropy separates the two slates, and the unique count does not.

<figure class="viz" id="viz-A6-4-4-creators">
<svg viewBox="0 0 720 252" role="img" aria-label="Slate A with 4, 2, 2, 1 and 1 slots per creator and slate B with 2 slots each: creator diversity is 50% for both, and creator entropy is 1.4708 for A and 1.6094 for B"></svg>
<figcaption>Both slates contain the same 5 creators, so both bars for creator diversity stop at 50%. Only the entropy over creators shows that c1 holds 4 of slate A's 10 slots.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-4-4-creators'),svg=f.querySelector('svg');
const C={c1:'var(--c1)',c2:'var(--c2)',c3:'var(--c3)',c4:'var(--c4)',c5:'var(--mute)'},cr=['c1','c2','c3','c4','c5'],L5=Math.log(5);
const S=[['A',['c1','c1','c1','c1','c2','c2','c3','c3','c4','c5']],['B',['c1','c1','c2','c2','c3','c3','c4','c4','c5','c5']]];
let o='';
S.forEach(([nm,s],k)=>{const y0=k*132,n=cr.map(c=>s.filter(x=>x===c).length),u=n.filter(v=>v>0).length,H=n.reduce((a,v)=>v?a+(v/10)*Math.log(10/v):a,0);
o+=`<text x="4" y="${y0+18}" font-size="14" font-weight="700" fill="var(--ink)">Slate ${nm}</text><text x="80" y="${y0+18}" font-size="13" fill="var(--mute)">slots per creator: ${cr.map((c,i)=>c+' '+n[i]).join(', ')}</text>`;
o+=s.map((c,i)=>`<rect x="${4+i*71.5}" y="${y0+28}" width="64" height="38" rx="6" fill="${C[c]}" fill-opacity="0.22" stroke="${C[c]}"/><text x="${36+i*71.5}" y="${y0+52}" text-anchor="middle" font-size="14" fill="var(--ink)">${c}</text>`).join('');
o+=`<text x="4" y="${y0+90}" font-size="14" fill="var(--ink)">Creator diversity: ${u} / 10 = ${u*10}%</text><text x="304" y="${y0+90}" text-anchor="end" font-size="13" fill="var(--mute)">max 100%</text>`;
o+=`<rect x="4" y="${y0+98}" width="300" height="16" fill="none" stroke="var(--mute)"/><rect x="4" y="${y0+98}" width="${300*u/10}" height="16" fill="var(--c1)" fill-opacity="0.45"/>`;
o+=`<text x="380" y="${y0+90}" font-size="14" fill="var(--ink)">Creator entropy: ${H.toFixed(4)}</text><text x="700" y="${y0+90}" text-anchor="end" font-size="13" fill="var(--mute)">max log(5) = ${L5.toFixed(4)}</text>`;
o+=`<rect x="380" y="${y0+98}" width="320" height="16" fill="none" stroke="var(--mute)"/><rect x="380" y="${y0+98}" width="${(320*H/L5).toFixed(1)}" height="16" fill="var(--c2)" fill-opacity="0.45"/>`});
svg.innerHTML=o})();
</script>
</figure>

**The rule.** Creator diversity, unique creators divided by 10, measures presence. Entropy over the creators measures evenness. Entropy is a tool for any discrete attribute: category, creator, language, format, price band or publisher. Any attribute with a few classes gives counts, and entropy measures how evenly the items spread over those classes.

**Why the unique count is still used.** It has two advantages. First, a business stakeholder understands it at once: "6 different creators out of 10". Second, the creator rule that the system enforces is also a count: "no more than N videos per creator". A quota check inside the selection loop enforces that rule (See A6.6.1). So a count metric matches a count rule.

**What goes wrong.** A report with only the unique ratio hides concentration. Slate A passes as "5 creators, 50%", while c1 holds 4 of its 10 slots. The ratio changes only when a creator enters or leaves the slate. Moving a slot between creators who are already present leaves it unchanged. In the A/B test, creator diversity rose from 40% to 60%, a gain of 20 percentage points (See A6.5.1). On average, a slate went from 4 distinct creators to 6. The number does not say how the 10 slots spread over them.

> PITFALL: Reaching for category entropy or intra-list similarity to detect creator concentration. Category entropy reads categories, and intra-list similarity reads embeddings. Neither one reads creators. Point the entropy formula at the creators instead.

**Same pattern elsewhere.** An online store has the same failure with sellers. Ten results from one seller is the same failure as ten videos from one creator. So the metric becomes seller or brand diversity (See A6.8.3). A news feed has it with outlets. In each case, a count of distinct values measures presence, and entropy over the same attribute measures evenness.

> KEY: Creator diversity is unique creators / 10, so it measures presence. Slates with 4, 2, 2, 1, 1 and 2, 2, 2, 2, 2 slots per creator both score 50%. Entropy over the creators separates them: 1.4708 and 1.6094.

#### Check yourself

1. Walk through creator diversity and creator entropy for slates A and B. Why does one metric separate the slates and the other does not?
2. A news app's top 10 stories come from 5 outlets. Feed X has 6, 1, 1, 1 and 1 stories per outlet. Feed Y has 2 stories from each outlet. Compute the outlet diversity and the outlet entropy of both feeds.
3. A teammate swaps one c1 video in slate A for a c2 video. What happens to creator diversity and to creator entropy? Which kind of swap would change creator diversity?

<details><summary>Answers</summary>

1. Both slates contain c1 to c5, so both have 5 unique creators: 5 / 10 = 50%. The unique count only lists who is present, so it cannot show that c1 holds 4 slots in slate A. Entropy uses the shares. Slate A's shares 0.4, 0.2, 0.2, 0.1 and 0.1 give 1.4708. Slate B's five shares of 0.2 give 1.6094 = log(5), the maximum for 5 creators.
2. Both feeds have 5 distinct outlets, so both score 5 / 10 = 50%. Feed X: -(0.6 log 0.6 + 4 x 0.1 log 0.1) = 0.3065 + 0.9210 = 1.2275. Feed Y: five shares of 0.2 give log(5) = 1.6094. So only entropy shows that one outlet fills 6 of feed X's 10 slots.
3. The slots per creator become 3, 3, 2, 1 and 1. Creator diversity stays 5 / 10 = 50%, because c2 was already present. Creator entropy rises from 1.4708 to 1.5048, because the slots spread more evenly. Creator diversity changes only when a creator enters or leaves the slate. For example, a swap of a c1 video for a video by a new creator, c6, gives 6 / 10 = 60%.

</details>

*Source: core A6.4 (Diversity Metrics: Creator Diversity; Business Constraints; The Metrics in Another Domain); qa Q92, Q97.*

### A6.4.5 Intra-list similarity


**The question.** How redundant is a slate in embedding space?

Intra-list similarity (ILS) measures it. ILS is the average similarity over all pairs of videos in the slate. A value near 0.9 means redundant videos. A value near 0.3 means varied videos.

> EXAMPLE: Four videos from the top of ranking's pool, with the pairwise similarities of the MMR walkthrough (See A6.3.2).
>
> | Pair | Cosine similarity |
> |---|---|
> | Video_A and Video_B: same creator, same category | 0.95 |
> | Video_A and Video_C | 0.30 |
> | Video_B and Video_C | 0.25 |
> | Video_A and Video_E | 0.30 |
> | Video_C and Video_E | 0.35 |

Compute ILS for two slates of three videos. The first holds the top 3 by score: Video_A, Video_B and Video_C. The second holds MMR's first three picks: Video_A, Video_C and Video_E.

| Slate | Its 3 pairs | ILS |
|---|---|---|
| A, B, C: the top 3 by score | 0.95, 0.30, 0.25 | (0.95 + 0.30 + 0.25) / 3 = 0.50 |
| A, C, E: MMR's first 3 picks | 0.30, 0.30, 0.35 | (0.30 + 0.30 + 0.35) / 3 = 0.32 |

The computation runs in three steps.

1. A similarity function computes the cosine similarity of each pair of embeddings. Each embedding is a list of numbers that describes one video. Cosine compares the directions of two such lists (See A4.6.1).
2. The metric lists every pair (i, j) with i < j, so each pair appears once. Three videos give 3 pairs. Ten videos give 10 x 9 / 2 = 45 pairs.
3. The metric averages the similarities of all the pairs.

The near-duplicate pair A and B, at 0.95, raises the first slate to 0.50. MMR's three picks contain no such pair, so their ILS is 0.32. A lower ILS means a more varied slate.

```
ILS = mean( sim(item_i, item_j) )     # over all pairs i < j in the top 10
```

<figure class="viz" id="viz-A6-4-5-ils">
<div class="ctl"><button type="button" data-s="0">Top 3 by score: A, B, C</button><button type="button" data-s="1">MMR's first 3 picks: A, C, E</button></div>
<svg viewBox="0 0 720 256" role="img" aria-label="Three videos as a triangle whose sides carry their pairwise similarity, the average of the three similarities, and that average on a scale from 0 to 1"></svg>
<figcaption>Each side of the triangle is one pair, drawn thicker when the two videos are more similar. ILS is the mean of the three similarities. The near-duplicate pair A and B raises the top 3 by score to 0.50, and MMR's three picks reach only 0.32.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-4-5-ils'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const V={A:['sports',0.92],B:['sports',0.91],C:['comedy',0.88],E:['music',0.85]},S={AB:0.95,AC:0.30,BC:0.25,AE:0.30,CE:0.35};
const SL=[['A','B','C'],['A','C','E']],T=['The top 3 by score','MMR\'s first 3 picks'],PR=[[0,1],[0,2],[1,2]];
const C={sports:'var(--c1)',comedy:'var(--c3)',music:'var(--c4)'},P=[[170,44],[76,192],[264,192]],LP=[[104,114,'end'],[236,114,'start'],[170,232,'middle']];
const X=v=>390+v*310;
const draw=k=>{const v=SL[k],pr=PR.map(([i,j])=>({i,j,s:S[v[i]+v[j]]})),ils=pr.reduce((a,p)=>a+p.s,0)/3,xi=X(ils).toFixed(1);
let o='';
pr.forEach(p=>{const [x1,y1]=P[p.i],[x2,y2]=P[p.j],hot=p.s>=0.8;o+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${hot?'var(--c2)':'var(--mute)'}" stroke-width="${(1+8*p.s).toFixed(1)}" stroke-opacity="0.75"/>`});
pr.forEach((p,q)=>{const [x,y,a]=LP[q];o+=`<text x="${x}" y="${y}" text-anchor="${a}" font-size="14" fill="${p.s>=0.8?'var(--c2)':'var(--ink)'}">${p.s.toFixed(2)}</text>`});
v.forEach((id,i)=>{const [x,y]=P[i],c=V[id][0];o+=`<rect x="${x-50}" y="${y-22}" width="100" height="44" rx="8" fill="var(--panel)" stroke="${C[c]}" stroke-width="2"/><rect x="${x-50}" y="${y-22}" width="100" height="44" rx="8" fill="${C[c]}" fill-opacity="0.18"/><text x="${x}" y="${y-3}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">Video_${id}</text><text x="${x}" y="${y+15}" text-anchor="middle" font-size="13" fill="var(--ink)">${c}, ${V[id][1].toFixed(2)}</text>`});
o+=`<text x="380" y="22" font-size="14" font-weight="700" fill="var(--ink)">${T[k]}: ${v.join(', ')}</text><text x="380" y="48" font-size="13" fill="var(--mute)">Pairs i &lt; j and their cosine similarity</text>`;
pr.forEach((p,q)=>{o+=`<text x="380" y="${72+q*22}" font-size="14" fill="var(--ink)">${v[p.i]} and ${v[p.j]}: ${p.s.toFixed(2)}</text>`});
o+=`<text x="380" y="146" font-size="14" font-weight="700" fill="var(--c2)">ILS = (${pr.map(p=>p.s.toFixed(2)).join(' + ')}) / 3 = ${ils.toFixed(2)}</text>`;
o+=`<line x1="${X(0)}" y1="196" x2="${X(1)}" y2="196" stroke="var(--mute)"/>`;
[0,0.5,1].forEach(t=>{o+=`<line x1="${X(t)}" y1="191" x2="${X(t)}" y2="201" stroke="var(--mute)"/><text x="${X(t)}" y="218" text-anchor="middle" font-size="13" fill="var(--mute)">${t}</text>`});
o+=`<line x1="${X(0.3)}" y1="186" x2="${X(0.3)}" y2="206" stroke="var(--c4)" stroke-width="2"/><text x="${X(0.3)}" y="240" text-anchor="middle" font-size="13" fill="var(--c4)">about 0.3: varied</text>`;
o+=`<line x1="${X(0.9)}" y1="186" x2="${X(0.9)}" y2="206" stroke="var(--c3)" stroke-width="2"/><text x="${X(1)+12}" y="240" text-anchor="end" font-size="13" fill="var(--c3)">about 0.9: redundant</text>`;
o+=`<circle cx="${xi}" cy="196" r="7" fill="var(--c2)"/><text x="${xi}" y="176" text-anchor="middle" font-size="13" fill="var(--c2)">ILS ${ils.toFixed(2)}</text>`;
svg.innerHTML=o;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.s===k)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.s)));draw(0)})();
</script>
</figure>

Each pair has the same similarity in both directions: sim(i, j) = sim(j, i). The average runs over all pairs. So the order of the slate does not change ILS (See A6.2.2).

**The A/B result.** In the A/B test at alpha = 0.6, ILS fell from 0.72 for control to 0.45 for treatment. That is a fall of 38% (See A6.5.1). On this scale, 0.72 lies nearer the redundant end, and 0.45 lies nearer the varied end.

**Why ILS is the metric closest to MMR.** ILS reads the embeddings, and so does MMR. Category entropy and creator diversity read labels that MMR never uses. So ILS is the metric closest to what MMR acts on. The two still aggregate differently. MMR's penalty takes the largest similarity between one candidate and the videos already selected (See A6.3.4). ILS takes the mean over every pair of the finished slate.

**The rule.** ILS is the mean cosine similarity over all pairs of the slate: 45 pairs for 10 videos. About 0.9 means redundant, and about 0.3 means varied. It reads embeddings, so it can change while the label-based metrics stay flat (See A6.4.6).

**ILS and ILD are the same measurement, turned around.** Intra-list diversity (ILD) is the average pairwise distance instead of the average similarity. With distance = 1 - similarity, ILD = 1 - ILS.

| | Control | Treatment (alpha = 0.6) | Better when |
|---|---|---|---|
| ILS | 0.72 | 0.45 | lower |
| ILD | 0.28 | 0.55 | higher |

Papers and dashboards report either one. So check which one a number is before comparing it with another.

**What goes wrong.** ILS reads the embeddings, so a problem in the embeddings becomes a problem in ILS.

- **The embedding misses what users see as redundant.** Two near-duplicates can then get a similarity of 0.3. That pair then enters the average as 0.3, the same as a varied pair. A hand check of sim() on two known near-duplicates detects this (See A6.7.1).
- **The embeddings were retrained or have drifted.** A similarity of 0.45 then no longer means what it meant. So check the distribution of ILS across slates as well as its mean (See A6.7.3).

> PITFALL: Reading "0.72 -> 0.51" and "0.72 -> 0.45" as one experiment, before and after. 0.45 is the A/B test at alpha = 0.6, where entropy rose from 0.64 to 0.95. 0.51 comes from the hypothetical alpha experiment of A6.4.6, where entropy stayed flat (See A6.4.6).

**Same pattern elsewhere.** ILS transfers to e-commerce unchanged. The formula stays the same, and product embeddings replace video embeddings (See A6.8.3). The mean pairwise similarity measures how redundant a list is in any domain whose items have embeddings.

> KEY: ILS is the average cosine similarity over all 45 pairs of a 10-video slate. It reads the same embeddings as MMR, so it is the diversity metric closest to what MMR acts on. In the A/B test it fell from 0.72 to 0.45.

#### Check yourself

1. Walk through ILS for the slate A, B, C and for the slate A, C, E. Which pair makes the first slate more redundant?
2. An online store's top 3 results for "black sneakers" have pairwise product similarities of 0.92, 0.88 and 0.90. Compute ILS and read it.
3. The item embeddings are retrained. A week later ILS reads 0.38 instead of 0.45, and nobody changed re-ranking. Did the slates become more varied?

<details><summary>Answers</summary>

1. A, B, C has 3 pairs: 0.95, 0.30 and 0.25. Their mean is 1.50 / 3 = 0.50. A, C, E has the pairs 0.30, 0.30 and 0.35, with mean 0.95 / 3 = 0.32. The pair A and B, at 0.95, makes the first slate more redundant. The two videos share a creator and a category.
2. ILS = (0.92 + 0.88 + 0.90) / 3 = 0.90. That is the redundant end of the scale: the three results are near-identical products. It is the store's version of a slate of near-identical videos.
3. Not necessarily. ILS reads the embeddings, and the retrain changed them. So a similarity value no longer means what it meant, and 0.38 and 0.45 come from two different embedding spaces. Compare the distributions of ILS as well as the means. Also hand-check sim() on two known near-duplicates (See A6.7.1 and A6.7.3).

</details>

*Source: core A6.4 (Diversity Metrics: Intra-List Similarity; Engagement Metrics: A/B Test; When a Tuned Constant Stops Working; The Metrics in Another Domain); core A6.4 (Example Walkthrough; Why Max and Not Mean; When Diversity Does Not Move: Debugging; The Diagnostic Signature You Will Actually See); core A6.2 (Selection, Not Sorting); qa Q98.; core A6.4 (Intra-List Similarity: ILD); review R02 #26*

### A6.4.6 MMR and entropy: the lever and the gauge


**The question.** MMR selects the slate, and entropy reports how diverse it is. Does MMR optimize entropy?

No. MMR never computes entropy, or any of the three reported metrics. MMR reads the cosine similarity between embeddings, and entropy reads category labels. So lowering alpha usually raises entropy, as a side effect, and nothing guarantees it.

Put the two formulas side by side:

```
MMR:      MMR(c) = alpha x s(c) - (1 - alpha) x max_j sim(c, j)   # j over the selected videos
Entropy:  H = -sum_i p_i log p_i     # over the category counts of the slate
```

The formulas share no term. MMR's input is a continuous number for each pair of videos. Entropy's input is a discrete label for each video.

**A lever and a gauge.** A lever is the control that you set. A gauge is the reading that you observe. MMR is the lever: the team sets alpha, and MMR builds each slate. Entropy is the gauge: an analytics job computes it after the slates are served. The two differ in every respect.

| | MMR | Category entropy |
|---|---|---|
| Job | decides what to serve | reports what was served |
| Runs | inside the user request | in offline analytics |
| How often | once per request | once per reporting window |
| Time budget | must fit in 10ms | none: it runs offline |
| Input | one slate being built | millions of served slates |
| If removed | slates become repetitive | slates stay the same, and the team cannot tell whether MMR works |

The last row is the clearest test. Remove MMR, and the product changes. Remove entropy, and the product stays identical, but the team can no longer measure the category spread.

**Two ways they disagree.** A category label and an embedding can describe the same pair of videos differently.

> EXAMPLE: Two pairs of videos.
>
> | Pair | Labels | Cosine similarity | Entropy | MMR |
> |---|---|---|---|---|
> | a 10-second goal clip and a 2-hour tactical breakdown | sports, sports | 0.35 | no gain: one category | selects both |
> | two videos of the same 15-second dance trend | comedy, music | 0.91 | a gain: two categories | does not select the second |

<figure class="viz" id="viz-A6-4-6-disagree">
<svg viewBox="0 0 720 206" role="img" aria-label="Left: two sports videos with cosine similarity 0.35; entropy shows no gain and MMR selects both. Right: a comedy video and a music video of the same dance trend with similarity 0.91; entropy shows a gain and MMR does not select the second">
<line x1="360" y1="4" x2="360" y2="202" stroke="var(--line)"/>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="4" y="18">Same label, far apart</text><text x="372" y="18">Different labels, near-duplicates</text></g>
<rect x="4" y="30" width="164" height="66" rx="8" fill="var(--c1)" fill-opacity="0.15" stroke="var(--c1)"/>
<rect x="184" y="30" width="164" height="66" rx="8" fill="var(--c1)" fill-opacity="0.15" stroke="var(--c1)"/>
<rect x="372" y="30" width="164" height="66" rx="8" fill="var(--c3)" fill-opacity="0.15" stroke="var(--c3)"/>
<rect x="552" y="30" width="164" height="66" rx="8" fill="var(--c4)" fill-opacity="0.15" stroke="var(--c4)"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="86" y="50">goal clip</text><text x="86" y="66">10 seconds</text><text x="86" y="86" font-weight="700">label: sports</text>
<text x="266" y="50">tactical breakdown</text><text x="266" y="66">2 hours</text><text x="266" y="86" font-weight="700">label: sports</text>
<text x="454" y="50">dance trend</text><text x="454" y="66">15 seconds</text><text x="454" y="86" font-weight="700">label: comedy</text>
<text x="634" y="50">the same dance trend</text><text x="634" y="66">15 seconds</text><text x="634" y="86" font-weight="700">label: music</text>
</g>
<g font-size="13" fill="var(--ink)"><text x="4" y="120">embedding cosine similarity: 0.35</text><text x="372" y="120">embedding cosine similarity: 0.91</text></g>
<rect x="4" y="128" width="344" height="14" fill="none" stroke="var(--mute)"/><rect x="4" y="128" width="120.4" height="14" fill="var(--c1)" fill-opacity="0.5"/>
<rect x="372" y="128" width="344" height="14" fill="none" stroke="var(--mute)"/><rect x="372" y="128" width="313" height="14" fill="var(--c2)" fill-opacity="0.5"/>
<g font-size="14" fill="var(--ink)"><text x="4" y="170">Entropy: sports and sports, no gain.</text><text x="4" y="194">MMR: selects both.</text><text x="372" y="170">Entropy: comedy and music, a gain.</text><text x="372" y="194">MMR: does not select the second.</text></g>
</svg>
<figcaption>MMR reads the similarity, drawn as the bar, and entropy reads the labels. On the left, two very different videos share one label. On the right, one trend carries two labels. The embedding carries more than the label, so MMR is right both times.</figcaption>
</figure>

MMR is right both times. A category label is a coarse summary of a video, and the embedding carries more. The goal clip and the breakdown share a label, but one lasts 10 seconds and the other 2 hours. The two dance videos carry different labels, but they show the same trend.

**The signature in production.** The disagreement produces a pattern that can be recognized. Suppose an alpha experiment reports this:

```
intra-list similarity   0.72 -> 0.51    changed as expected
category entropy        flat at the control value
```

This is a separate scenario from the A/B test. In the A/B test, ILS fell to 0.45 and entropy rose from 0.64 to 0.95 (See A6.5.1). Read the pattern in three steps.

1. ILS fell, so MMR did select videos that are less similar to each other.
2. Entropy stayed flat, so the category counts did not change.
3. So MMR is diversifying within categories. It picks sports videos that are far apart in embedding space, such as a goal clip and a tactical breakdown.

To confirm it, split the served slates by category, and compute ILS within each category. The cause is confirmed when ILS falls inside the categories and the category mix stays the same.

Is it a bug? Not necessarily. MMR computes its formula, and the formula contains no category labels. The answer depends on which diversity the product wants. Some products require a spread over categories. Similarity alone will not deliver that spread, so such a product adds a category quota alongside MMR (See A6.6.1).

**The rule.** A lever and a gauge that read different spaces can disagree, and neither one is broken. So check what each one reads before concluding that something failed.

**Why this is an advantage.** MMR needs embeddings and no labels. Entropy needs labels and no embeddings. So MMR diversifies along axes that nobody labeled. An axis here is a property along which two videos can differ, such as pacing, production quality, tone or format. None of these is in the category taxonomy, and MMR still spreads the slate along them.

**The layers of the system.** Each mechanism works on its own input.

| Layer | Mechanism | Works on |
|---|---|---|
| Soft diversity | MMR and alpha | embedding similarity |
| Hard constraints | explicit quotas and filters | labels and counts |
| Reporting | entropy, unique-creator ratio, ILS | labels and embeddings |

A hard rule stated in labels, such as "at most 2 videos per creator", is a count. MMR reads only similarities, and no similarity can express a count. So such a rule needs a quota check inside the selection loop, and tuning alpha cannot deliver it (See A6.6.1).

**Where MMR and entropy meet.** They meet in the tuning loop, outside both formulas.

1. The team sets alpha, the only knob.
2. MMR builds each slate from the embedding similarities.
3. The analytics job reports entropy and watch time.
4. The team adjusts alpha, and the loop runs again.

<figure class="viz" id="viz-A6-4-6-loop">
<svg viewBox="0 0 720 236" role="img" aria-label="The tuning loop: the team sets alpha, MMR builds each slate from embedding similarity, analytics reports entropy and watch time, and the team adjusts alpha">
<defs><marker id="arr-6-5-6" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="30" y="16" width="270" height="64" rx="8"/><rect x="420" y="16" width="270" height="64" rx="8"/><rect x="420" y="156" width="270" height="64" rx="8"/><rect x="30" y="156" width="270" height="64" rx="8"/>
</g>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="165" y="42">1. The team sets alpha,</text><text x="165" y="62">the only knob</text>
<text x="555" y="42">2. MMR builds each slate</text><text x="555" y="62">from embedding similarity</text>
<text x="555" y="182">3. Analytics reports</text><text x="555" y="202">entropy and watch time</text>
<text x="165" y="182">4. The team adjusts alpha,</text><text x="165" y="202">and the loop runs again</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-6-5-6)"><path d="M302 48 H416"/><path d="M555 82 V152"/><path d="M418 188 H304"/><path d="M165 154 V84"/></g>
<g font-size="14" text-anchor="middle" fill="var(--c2)"><text x="360" y="112">Entropy is never set.</text><text x="360" y="132">MMR never reads it.</text></g>
</svg>
<figcaption>The tuning loop is the only place where MMR and entropy meet. Alpha is the input, and entropy is an outcome observed after the slates are served.</figcaption>
</figure>

The team never sets entropy, and MMR never reads it. Entropy changes only through the slates that MMR builds. In the alpha sweep, entropy rose as alpha fell. That direction is expected, and nothing guarantees it (See A6.5.3).

> KEY: MMR is the lever and entropy is the gauge. MMR reads embedding similarity, and entropy reads category labels, so the two formulas share no term. Lowering alpha usually raises entropy, and only as a side effect.

> PITFALL: Setting an entropy target and tuning alpha until entropy reaches it. MMR never reads entropy, so a change in alpha does not move entropy by a predictable amount. An entropy target also holds only on average, so it promises nothing about any one slate. A rule about categories needs a category quota.

**Same pattern elsewhere.** A job site has the same layers. "At most 2 openings per employer", "mix stretch roles with safe matches" and "some remote, some local" are three constraints on three axes. One similarity number cannot express all three. So the site runs MMR for soft diversity and explicit quotas for the hard rules (See A6.8.1). Similarity controls the soft spread in any domain, and label counts enforce the hard rules.

#### Check yourself

1. Walk through why lowering alpha usually raises category entropy, and why nothing guarantees it. Use the goal clip and the dance trend.
2. An online store runs MMR on product embeddings and reports entropy over its product categories. The team lowers alpha. ILS then falls, but category entropy stays flat. What is your first hypothesis, and how do you confirm it?
3. The product team asks for at least 3 categories in every slate. A teammate proposes to lower alpha until entropy is high enough. What is wrong with the plan, and what do you use instead?

<details><summary>Answers</summary>

1. Lowering alpha raises the weight on the similarity penalty. So MMR prefers videos unlike the ones it already picked, and entropy usually rises as a side effect. But MMR never reads labels. It can select a goal clip and a tactical breakdown, both sports, at similarity 0.35, and entropy records no gain. It can also leave out a music video of a dance trend. Its similarity to a comedy video of the same trend is 0.91. But its music label would have raised entropy. So entropy changes only as a side effect, and its direction is not guaranteed.
2. MMR is diversifying within categories: it picks products from the same category that are far apart in embedding space. Confirm it by splitting the served result pages by category and computing ILS inside each category. The cause is confirmed when ILS falls inside the categories and the category mix stays the same. This is a problem only if the store requires a spread over categories. In that case it needs a category quota.
3. "At least 3 categories" is a count over labels, so it is a hard constraint. Alpha only changes what is likely. MMR never reads the labels, so some slates can still have fewer than 3 categories. Use a category quota inside the selection loop, which guarantees the rule (See A6.6.1).

</details>

*Source: core A6.4 (MMR and Entropy Are Not Connected; The two ways they disagree; The Diagnostic Signature You Will Actually See; Why this is an advantage, not a flaw; When you do want counts inside the algorithm; Where they actually meet); core A6.5 (Tuning alpha for Optimal Trade-Off; Business Constraints); core A6.8 (The Same Pattern in Other Domains); qa Q85, Q86, Q98.*

#### What to remember

- Control serves ranking's top 10, and treatment serves MMR's 10 of 50. The arms serve different sets, so the diversity metrics can differ. A treatment that only shuffled the same 10 would leave all three at the control value.
- Category entropy is H = -sum_i p_i log p_i, with one term per category. 6 / 2 / 1 / 1 gives 1.0889, 4 / 2 / 1 / 3 gives 1.2799, and 3 / 3 / 2 / 2 gives 1.3662. The ceiling is log(K), 1.3863 for 4 categories, and a value above it is a bug.
- Read an entropy number against its ceiling first and its control second. 1.09 is 99% of the ceiling with 3 categories and 36% with 20. The A/B test measured 0.64 for control and 0.95 for treatment.
- Creator diversity is unique creators / 10, so it measures presence only. Slots per creator of 4, 2, 2, 1, 1 and 2, 2, 2, 2, 2 both give 50%, while creator entropy gives 1.4708 and 1.6094.
- ILS is the mean cosine similarity over all 45 pairs of a slate of 10. About 0.9 is redundant, and about 0.3 is varied. In the A/B test it fell from 0.72 to 0.45.
- MMR is the lever and entropy is the gauge. MMR reads embeddings and entropy reads labels, so lowering alpha raises entropy usually, as a side effect.
- ILS falling from 0.72 to 0.51 while entropy stays flat means MMR diversifies within categories. Confirm it with ILS per category, and add a category quota if a spread over categories is required.
