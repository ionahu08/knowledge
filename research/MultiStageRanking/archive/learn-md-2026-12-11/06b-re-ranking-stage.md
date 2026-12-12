## 6.3 The MMR algorithm

Module 6.2 showed that re-ranking must select 10 videos from a pool of 50. The slate is the list of 10 videos served together, and the pool is the 50 candidates that ranking forwards. Only a change of the set changes the diversity metrics (See 6.2.2). This module shows how the selection is made. The method is MMR, short for maximal marginal relevance (Carbonell and Goldstein, SIGIR 1998). MMR fills the slate one slot at a time. For each slot, it scores every remaining candidate on two things: its relevance, and how much it repeats a video already selected. One number, alpha, sets the balance between the two. The module gives the formula and runs it on the five example videos (See 1.3.2). Then it shows why candidates get harder to admit, why the penalty uses the largest similarity, and what the one-slot-at-a-time method costs.

### 6.3.1 The trade-off and the formula

**The question.** What goes wrong when a slate follows relevance alone, or variety alone? And what single number moves the slate between the two?

Relevance alone repeats one kind of video, and variety alone serves weak matches. MMR moves between them with one number, alpha. alpha is the weight on relevance.

> EXAMPLE: Two ways to fill a slate from the same pool. Each entry is a ranking score and a category. These rows are a separate illustration from the five videos used later.
>
> | Rule | Top of the slate | What the user gets |
> |---|---|---|
> | Pure relevance | 0.92 sports, 0.91 sports, 0.90 sports, ... | the same kind of video again and again |
> | Pure diversity | 0.92 sports, 0.50 music, 0.48 news, 0.45 documentary, ... | every category, mostly weak matches |

Each extreme fails for its own reason:

1. Pure relevance takes ranking's scores in order. Ranking scores each video on its own, so nothing stops its top scores from sharing one topic (See 6.1.2). Here the user sees three sports videos in a row. Users who see the same content again and again come back less, so retention drops. Retention is the share of users who return on later days.
2. Pure diversity forces a new category into every slot. To do that, it reaches down to scores of 0.50 and below. These videos match the user poorly, so the user clicks less and watches less.

MMR keeps the high scores and subtracts a penalty for redundancy. A candidate is redundant when it repeats a video that is already in the slate. MMR gives each candidate c this score:

```
MMR(c) = alpha x s(c) - (1 - alpha) x max_j sim(c, j)     # j runs over the selected videos
```

- c is a candidate: a video from the pool that is not in the slate yet.
- s(c) is the ranking score of c, the number that ranking gave it.
- sim(c, j) is the cosine similarity between the embeddings of c and of a selected video j. An embedding is the list of 64 numbers that represents a video. Cosine similarity compares the directions of two such lists, and it is 1 when they point the same way (See 4.5.1).
- max_j takes the largest of these similarities. There is one similarity for each selected video.
- alpha is a number between 0 and 1. It is a config value, so it changes without retraining (See 6.2.5).

The first term is the relevance term, and the second term is the penalty. Among the five videos A to E used below, videos of different categories have similarities between 0.05 and 0.35. Video_A and Video_D are both sports videos from different creators, and their similarity is 0.80. Video_A and Video_B share a creator and a category, and their similarity is 0.95.

Here is the formula at work for slot 2 of the five videos. Video_A took slot 1, because it has the top score and nothing was selected yet (See 6.3.2). Take Video_B at alpha = 0.5:

1. The re-ranker multiplies Video_B's ranking score by alpha: 0.5 x 0.91 = 0.455. This is the relevance term.
2. The re-ranker looks up Video_B's similarity to each selected video. Only Video_A is selected, so the largest similarity is 0.95.
3. The re-ranker multiplies that similarity by 1 - alpha: 0.5 x 0.95 = 0.475. This is the penalty.
4. The re-ranker subtracts the penalty from the relevance term: 0.455 - 0.475 = -0.020.

Video_C gets 0.440 - 0.150 = +0.290 by the same steps. So Video_C beats Video_B, although Video_B has the higher ranking score.

The same four candidates at three values of alpha:

| Candidate | Score | Similarity to Video_A | alpha = 1.0 | alpha = 0.5 | alpha = 0.0 |
|---|---|---|---|---|---|
| Video_B | 0.91 | 0.95 | 0.910 | -0.020 | -0.950 |
| Video_C | 0.88 | 0.30 | 0.880 | +0.290 | -0.300 |
| Video_D | 0.87 | 0.80 | 0.870 | +0.035 | -0.800 |
| Video_E | 0.85 | 0.30 | 0.850 | +0.275 | -0.300 |
| Wins slot 2 | | | Video_B | Video_C | Video_C and Video_E tie |

- At alpha = 1.0 the penalty has weight 0. MMR picks by ranking score alone, so Video_B, the near-copy of Video_A, takes slot 2. This is pure ranking.
- At alpha = 0.5 relevance and redundancy have equal weight. Video_C wins, and Video_B falls to last.
- At alpha = 0.0 the ranking score has weight 0. Video_C and Video_E tie at -0.300, because both have similarity 0.30 to Video_A. So pure diversity cannot prefer the 0.88 video over the 0.85 video.

Values of alpha from 0.5 to 0.7 are typical. This system runs alpha = 0.6 in production, the value with the most watch time in its sweep (See 6.6.3).

<figure class="viz" id="viz-6-3-1-terms">
<div class="ctl"><label for="a631">alpha</label><input type="range" id="a631" min="0" max="10" step="1" value="5"><output id="o631" for="a631">0.5</output></div>
<svg viewBox="0 0 720 352" role="img" aria-label="Relevance term, penalty and MMR score of Video_B to Video_E for slot 2, with Video_A selected, as alpha changes"></svg>
<figcaption>Move alpha from 0 to 1. Green is the relevance term, orange is the penalty, and magenta is the MMR score: relevance minus penalty. The highlighted row wins slot 2.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-3-1-terms'),svg=f.querySelector('svg'),r=f.querySelector('#a631'),o=f.querySelector('#o631');
const C=[['Video_B',0.91,0.95],['Video_C',0.88,0.30],['Video_D',0.87,0.80],['Video_E',0.85,0.30]];
const X0=430,K=180,T=(x,y,t,a)=>`<text x="${x}" y="${y}" ${a}>${t}</text>`;
const sg=v=>(v<0?'-':'+')+Math.abs(v).toFixed(3);
const draw=()=>{const a=r.value/10,b=1-a;o.textContent=a.toFixed(1);
const R=C.map(([n,s,m])=>({n,s,m,rel:a*s,pen:b*m,net:a*s-b*m}));
const best=Math.max(...R.map(x=>x.net)),W=R.filter(x=>x.net>best-1e-9);
const h1=a===1?'alpha = 1.0: pure ranking. The penalty has weight 0.':a===0?'alpha = 0.0: pure diversity. The ranking score has weight 0.':'Weight on relevance: alpha = '+a.toFixed(1)+'. Weight on the penalty: 1 - alpha = '+b.toFixed(1)+'.';
const h2=W.length>1?W.map(x=>x.n).join(' and ')+' tie at '+sg(best)+' for slot 2':W[0].n+' wins slot 2 with '+sg(best);
let s=T(8,20,'Slot 2: Video_A is selected, so each candidate is compared with Video_A','fill="var(--ink)" font-size="14" font-weight="700"')+T(8,42,h1,'fill="var(--ink)" font-size="14"')+T(8,64,h2,'fill="var(--c2)" font-size="14" font-weight="700"');
R.forEach((x,i)=>{const y=82+i*54;if(W.includes(x))s+=`<rect x="2" y="${y-6}" width="716" height="52" rx="4" fill="var(--hi)" opacity="0.5"/>`});
[-1,-0.5,0,0.5,1].forEach(v=>{const x=X0+v*K;s+=`<line x1="${x}" y1="74" x2="${x}" y2="298" stroke="var(--line)"${v===0?' stroke-width="2"':''}/>`+T(x,316,v===0?'0':(v<0?'-':'+')+Math.abs(v).toFixed(1),'text-anchor="middle" fill="var(--mute)" font-size="13"')});
R.forEach((x,i)=>{const y=82+i*54;
s+=T(8,y+12,x.n,'fill="var(--ink)" font-size="14" font-weight="700"')+T(8,y+29,'score '+x.s.toFixed(2)+', sim to A '+x.m.toFixed(2),'fill="var(--mute)" font-size="13"')+T(8,y+46,x.rel.toFixed(3)+' - '+x.pen.toFixed(3)+' = '+sg(x.net),'fill="var(--c2)" font-size="13"');
s+=`<rect x="${X0}" y="${y}" width="${x.rel*K}" height="11" fill="var(--c4)"/><rect x="${X0-x.pen*K}" y="${y+15}" width="${x.pen*K}" height="11" fill="var(--c3)"/><rect x="${x.net<0?X0+x.net*K:X0}" y="${y+30}" width="${Math.abs(x.net)*K}" height="11" fill="var(--c2)"/>`});
const L=(x,c,t)=>`<rect x="${x}" y="331" width="12" height="12" fill="${c}"/>`+T(x+18,342,t,'fill="var(--ink)" font-size="13"');
s+=L(8,'var(--c4)','relevance: alpha x s(c)')+L(222,'var(--c3)','penalty: (1 - alpha) x sim(c, A)')+L(484,'var(--c2)','MMR(c) = relevance - penalty');
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

At alpha = 0.9, Video_B scores 0.724 and Video_C scores 0.762, so Video_C still wins. On this slider, Video_B wins slot 2 only at alpha = 1.0.

**The rule.** alpha multiplies the relevance term, and 1 - alpha multiplies the penalty. So a higher alpha gives more relevance and less diversity. A lower alpha gives more diversity. The penalty uses the largest similarity, because the most similar selected video matters most (See 6.3.4).

MMR runs at re-ranking, never at ranking. Ranking scores each video on its own, so it has no selected set to compare a candidate with. A short rule to remember: DCNv2 belongs to ranking, and MMR belongs to re-ranking (See 6.2.1).

**What goes wrong.** Near alpha = 1.0, near-copies get into the slate, as Video_B does in the table. Near alpha = 0.0, weak matches get in, because the ranking score stops counting. The cost appears well before 0.0. In this system's sweep, alpha = 0.3 gave the most diversity, and less watch time than alpha = 0.6 (See 6.6.3).

> PITFALL: Raising alpha to get more diversity. alpha is the weight on relevance, so a higher alpha moves the slate toward pure ranking. To get more variety, lower alpha.

> KEY: MMR(c) = alpha x s(c) - (1 - alpha) x max_j sim(c, j). Here s(c) is the ranking score, and j runs over the selected videos. alpha = 1.0 is pure ranking, and alpha = 0.0 is pure diversity. Typical values are 0.5 to 0.7, and this system runs 0.6.

**Same pattern elsewhere.** The formula needs only two inputs: a relevance score for each item, and a similarity for each pair of items. So it works for any small set picked from a scored pool. The same formula applies to search results, summaries, RAG context, product listings and job recommendations (See 6.8.2).

#### Check yourself

1. Walk through Video_D's score for slot 2, with Video_A selected, at alpha = 0.5 and at alpha = 0.6. Does Video_D win at either value?
2. An online bookshop uses MMR for its list of recommended books, at alpha = 0.6. The list shows five books from one series. A product manager asks to raise alpha to 0.8 to fix it. What happens, and what should the team do?
3. At alpha = 0.0, Video_C and Video_E tie for slot 2. Why do they tie, and what does the tie show about pure diversity?

<details><summary>Answers</summary>

1. At alpha = 0.5, the relevance term is 0.5 x 0.87 = 0.435, and the penalty is 0.5 x 0.80 = 0.400. So Video_D scores +0.035, and Video_C wins with +0.290. At alpha = 0.6, the relevance term is 0.6 x 0.87 = 0.522, and the penalty is 0.4 x 0.80 = 0.320. So Video_D scores 0.202, and Video_C wins with 0.528 - 0.120 = 0.408. Video_D loses both times, because its similarity to Video_A is 0.80, against 0.30 for Video_C.
2. Raising alpha puts more weight on relevance, so the list becomes less varied. The request is backwards: the team should lower alpha instead. A hard limit, such as at most two books per series, needs a quota check. No value of alpha guarantees a count (See 6.7.1).
3. At alpha = 0.0 the relevance term has weight 0, so each score is minus the largest similarity. Both videos have similarity 0.30 to Video_A, so both score -0.300. The ranking scores 0.88 and 0.85 play no part. So pure diversity cannot prefer the better match.

</details>

*Source: core 5.2 (The Diversity-Relevance Trade-Off; MMR Algorithm; Example Walkthrough; The Same Algorithm in Other Domains); core 5.1 (Which Stage Does What; Re-Ranking vs Ranking); core 5.3 (Tuning alpha for Optimal Trade-Off; Business Constraints: What MMR Can and Cannot Guarantee); qa Q86, Q91; qa Module 5.2 checkpoint (Q1, Q10).*

### 6.3.2 The greedy procedure, worked

**The question.** What does MMR do at each slot, in numbers? Which slate does it pick from the five videos at alpha = 0.5?

MMR fills one slot at a time, and each slot goes to the candidate with the highest MMR score. On the five videos at alpha = 0.5, it picks Video_A, then Video_C, then Video_E.

> EXAMPLE: The top five of the 50-video pool, with the similarities used below. alpha = 0.5 keeps the arithmetic short; production runs 0.6.
>
> | Video | Score | Category | Creator | Similarity to Video_A | Similarity to Video_C |
> |---|---|---|---|---|---|
> | Video_A | 0.92 | sports | creator_1 | - | 0.30 |
> | Video_B | 0.91 | sports | creator_1 | 0.95 | 0.25 |
> | Video_C | 0.88 | comedy | creator_4 | 0.30 | - |
> | Video_D | 0.87 | sports | creator_9 | 0.80 | 0.30 |
> | Video_E | 0.85 | music | creator_7 | 0.30 | 0.35 |

MMR is a greedy procedure. A greedy procedure makes the best choice for the current step, keeps it, and never goes back to change it. The re-ranker runs these steps:

1. The re-ranker puts the top-scored candidate in slot 1. Nothing is selected yet, so no penalty applies.
2. For slot 2, the re-ranker computes the MMR score of every candidate that is not selected. That is all 49 remaining candidates. The tables below show only four of them.
3. The re-ranker adds the highest scorer to the slate.
4. The re-ranker repeats steps 2 and 3 for slots 3 to 10. Each repeat needs each candidate's largest similarity to the videos selected so far.

**Slot 1.** Video_A has the top score, 0.92, so it takes slot 1.

**Slot 2.** Only Video_A is selected. So each candidate's largest similarity is its similarity to Video_A. These are the alpha = 0.5 numbers of 6.3.1.

| Candidate | Similarity to Video_A | Relevance - penalty | MMR |
|---|---|---|---|
| Video_B | 0.95 | 0.455 - 0.475 | -0.020 |
| Video_C | 0.30 | 0.440 - 0.150 | +0.290 |
| Video_D | 0.80 | 0.435 - 0.400 | +0.035 |
| Video_E | 0.30 | 0.425 - 0.150 | +0.275 |

Video_C wins slot 2. Video_C and Video_E are equally unlike Video_A, so they get the same penalty. The relevance term decides between them: 0.440 against 0.425.

**Slot 3.** Now Video_A and Video_C are selected. Each candidate has two similarities, and the penalty uses the larger one.

| Candidate | Similarity to Video_A | Similarity to Video_C | Larger | Relevance - penalty | MMR |
|---|---|---|---|---|---|
| Video_B | 0.95 | 0.25 | 0.95 | 0.455 - 0.475 | -0.020 |
| Video_D | 0.80 | 0.30 | 0.80 | 0.435 - 0.400 | +0.035 |
| Video_E | 0.30 | 0.35 | 0.35 | 0.425 - 0.175 | +0.250 |

Video_E wins slot 3, so the slate opens Video_A, Video_C, Video_E. This is the served slate of 1.3.2 (See 1.3.2).

Read Video_B's row. Video_B is unlike Video_C, with similarity 0.25. That does not help it, because its largest similarity is 0.95, to Video_A. So one number decides Video_B's score at every later slot. Video_E's row shows a second effect. Its score fell from +0.275 to +0.250, because its similarity to Video_C, 0.35, is larger than 0.30. The next topic follows this effect (See 6.3.3).

<figure class="viz" id="viz-6-3-2-greedy">
<div class="ctl"><button type="button" id="b632s1" aria-pressed="true">Slot 1</button><button type="button" id="b632s2" aria-pressed="false">Slot 2</button><button type="button" id="b632s3" aria-pressed="false">Slot 3</button><label for="a632">alpha</label><input type="range" id="a632" min="0" max="10" step="1" value="4"><output id="o632" for="a632">0.5</output></div>
<svg viewBox="0 0 720 318" role="img" aria-label="Greedy MMR on the five videos, slot by slot, with the MMR arithmetic for each candidate"></svg>
<figcaption>Press Slot 1, Slot 2 and Slot 3 in turn, then move alpha. The bold magenta similarity is the one that sets the penalty, and the highlighted row wins the slot.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-3-2-greedy'),svg=f.querySelector('svg'),r=f.querySelector('#a632'),o=f.querySelector('#o632');
const AL=[0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,0.95,1.0];
const V={A:[0.92,'sports','creator_1'],B:[0.91,'sports','creator_1'],C:[0.88,'comedy','creator_4'],D:[0.87,'sports','creator_9'],E:[0.85,'music','creator_7']};
const SIM={AB:0.95,AC:0.30,AD:0.80,AE:0.30,BC:0.25,CD:0.30,CE:0.35,BE:0.05};
const sim=(x,y)=>SIM[[x,y].sort().join('')];
const btn=[1,2,3].map(k=>f.querySelector('#b632s'+k));let slot=1;
const T=(x,y,t,a)=>`<text x="${x}" y="${y}" ${a}>${t}</text>`;
const INK='fill="var(--ink)" font-size="14"',MU='fill="var(--mute)" font-size="13"',HL='fill="var(--c2)" font-size="14" font-weight="700"';
const score=(a,sel,cands)=>cands.map(c=>{const ss=a<1?sel.map(j=>sim(c,j)):sel.map(()=>null);const mx=a<1?Math.max(...ss):0;const rel=a*V[c][0],pen=(1-a)*mx;return {c,ss,mx,rel,pen,net:rel-pen}});
const best=rs=>rs.reduce((p,x)=>x.net>p.net+1e-9?x:p);
const draw=()=>{const a=AL[r.value],d=a===0.95?4:3,al=a===0.95?'0.95':a.toFixed(1);o.textContent=al;
btn.forEach((e,k)=>e.setAttribute('aria-pressed',String(k+1===slot)));
const fx=v=>v.toFixed(d),sg=v=>(v<0?'-':'+')+Math.abs(v).toFixed(d);
const r2=score(a,['A'],['B','C','D','E']),w2=best(r2).c,r3=score(a,['A',w2],['B','C','D','E'].filter(c=>c!==w2)),w3=best(r3).c,P=['A',w2,w3];
const head=slot===1?'Slot 1: nothing is selected yet, so no penalty applies. The top score wins.':slot===2?'Slot 2, alpha = '+al+'. Selected: Video_A.'+(a<1?' Each candidate is compared with it.':''):'Slot 3, alpha = '+al+'. Selected: Video_A and Video_'+w2+'.'+(a<1?' The larger similarity counts.':'');
let s=T(12,22,head,INK);
for(let k=0;k<3;k++){const x=12+k*180,on=k<slot,cur=k===slot-1;
s+=`<rect x="${x}" y="34" width="170" height="42" rx="6" fill="${on?'var(--soft)':'none'}" stroke="${cur?'var(--c2)':'var(--line)'}" stroke-width="${cur?2:1}"${on?'':' stroke-dasharray="4 3"'}/>`+T(x+85,60,'slot '+(k+1)+': '+(on?'Video_'+P[k]:'?'),'text-anchor="middle" '+(on?INK:MU))}
s+=T(560,60,'slots 4 to 10 follow',MU);
if(slot===1){[[12,'Video'],[150,'Score'],[240,'Category'],[360,'Creator']].forEach(([x,t])=>{s+=T(x,104,t,MU)});
['A','B','C','D','E'].forEach((c,i)=>{const y=128+i*26;if(c==='A')s+=`<rect x="4" y="${y-18}" width="712" height="24" rx="3" fill="var(--hi)" opacity="0.5"/>`;
s+=T(12,y,'Video_'+c,INK)+T(150,y,V[c][0].toFixed(2),INK)+T(240,y,V[c][1],INK)+T(360,y,V[c][2],INK)});
s+=T(12,272,'Video_A has the top score, 0.92, so it takes slot 1 at every alpha.',HL)+T(12,296,'The other 45 candidates in the pool have lower scores.',MU)}
else{const rs=slot===2?r2:r3,w=slot===2?w2:w3,sel=slot===2?['A']:['A',w2],n=sel.length;
const cx=slot===2?[12,140,210,300,400]:[12,140,210,300,390,480];
['Candidate','Score'].concat(sel.map(j=>'Sim to '+j),['Largest','relevance - penalty = MMR']).forEach((t,k)=>{s+=T(cx[k],104,t,MU)});
rs.forEach((x,i)=>{const y=128+i*26;if(x.c===w)s+=`<rect x="4" y="${y-18}" width="712" height="24" rx="3" fill="var(--hi)" opacity="0.5"/>`;
s+=T(cx[0],y,'Video_'+x.c,INK)+T(cx[1],y,V[x.c][0].toFixed(2),INK);
x.ss.forEach((v,k)=>{const big=v!==null&&n>1&&v===x.mx;s+=T(cx[2+k],y,v===null?'-':v.toFixed(2),big?HL:INK)});
s+=T(cx[2+n],y,a<1?x.mx.toFixed(2):'-',INK)+T(cx[3+n],y,fx(x.rel)+' - '+fx(x.pen)+' = '+sg(x.net),INK)});
const bx=rs.find(x=>x.c===w);
const note=a===1?'alpha = 1.0: the penalty has weight 0, so MMR follows the ranking scores.':slot===3&&w2==='C'?'Video_B is unlike Video_C (0.25), but its largest similarity is 0.95, to Video_A.':'Video_C and Video_E have the same similarity to Video_A, so relevance decides.';
s+=T(12,248,'Video_'+w+' wins slot '+slot+' with '+sg(bx.net)+'.',HL)+T(12,272,note,INK)+T(12,296,'The other 45 candidates are scored the same way at every slot.',MU)}
svg.innerHTML=s};
btn.forEach((e,k)=>e.addEventListener('click',()=>{slot=k+1;draw()}));
r.addEventListener('input',draw);draw()})();
</script>
</figure>

For every alpha from 0.1 to 0.9, the slate opens Video_A, Video_C, Video_E. At alpha = 0.95, Video_B takes slot 3, with 0.8170 against 0.7900 for Video_E. At alpha = 1.0 the penalty has weight 0, and MMR returns ranking's order: Video_A, Video_B, Video_C.

**The rule.** MMR's choice for slot 3 depends on what it put in slots 1 and 2. Ranking's score for a video never depends on the other videos (See 6.2.1). The procedure also never revisits a slot. Video_A stays in slot 1, and every later choice is made around it (See 6.3.5).

**What goes wrong.** A stage that scored each video once and kept the top scores would serve Video_B in slot 2. Video_B has the second-highest score in the pool. Only the comparison with the selected Video_A shows that it repeats Video_A. Every diversity gain comes from this kind of swap. A lower-scored candidate that differs from the slate replaces a higher-scored one that repeats it. So the re-ranker scores all remaining candidates at every slot, including the 45 below the five shown here.

> KEY: One redundancy is enough to disqualify a candidate. Being different from everything else does not earn it back.

**Same pattern elsewhere.** A search engine can fill a page of results with the same loop. The relevance term is the query-document score, and the similarity compares document embeddings (See 6.8.2). A second copy of a page that is already shown carries a large penalty, so a different page takes its place. The loop is the same in every domain: score the remaining items, add the best, and repeat.

#### Check yourself

1. Walk through Video_D's score at slot 3, at alpha = 0.5. Which similarity counts, and why does Video_D lose?
2. A news app runs MMR at alpha = 0.6. Story 1, an election report, takes slot 1. Story 2 is a second report on the same election, with similarity 0.92 to story 1. The next five picks are on other topics, and story 2 has similarity about 0.10 to each. What penalty does story 2 carry at slot 7?
3. At alpha = 0.90, Video_E wins slot 3. At alpha = 0.95, Video_B wins it. Use the two terms of the formula to explain the switch.

<details><summary>Answers</summary>

1. Video_D's similarities are 0.80 to Video_A and 0.30 to Video_C. The larger one is 0.80, so the penalty is 0.5 x 0.80 = 0.400. The relevance term is 0.5 x 0.87 = 0.435, so the score is 0.435 - 0.400 = +0.035. Video_E scores +0.250, so Video_E wins. Video_D's low similarity to Video_C does not help, because only the largest similarity sets the penalty.
2. The penalty is 0.4 x 0.92 = 0.368, the same as at slot 2. Story 2's largest similarity stays 0.92, because each later pick adds only a similarity of about 0.10. Being unlike five other stories does not lower the penalty. One redundancy is enough.
3. Compare Video_B with Video_E. Video_B's ranking score is 0.06 higher, so it gains alpha x 0.06 in relevance. Its largest similarity is 0.60 higher, 0.95 against 0.35, so it pays (1 - alpha) x 0.60 more penalty. At alpha = 0.90 the gain is 0.054 and the extra penalty is 0.060, so Video_E wins. At alpha = 0.95 the gain is 0.057 and the extra penalty is 0.030, so Video_B wins. The switch happens near alpha = 0.91.

</details>

*Source: core 5.2 (MMR Algorithm; Example Walkthrough; The Same Algorithm in Other Domains); core 5.1 (The Re-Ranking Problem; Which Stage Does What; Selection, Not Sorting); qa Q86, Q91.*

### 6.3.3 Candidates get harder to admit as the slate fills

**The question.** As the slate fills, what happens to the MMR score of a candidate that is still waiting? Why can it never rise?

A waiting candidate's MMR score can only stay the same or fall. Its penalty uses the largest similarity to the selected videos, and the largest value of a growing set cannot shrink.

> EXAMPLE: One candidate, Z, waits while four videos are selected. Z has ranking score 0.80, and alpha = 0.6. So Z's relevance term is 0.6 x 0.80 = 0.480, and it never changes.
>
> | Selected next | Its similarity to Z | Largest so far | Penalty: 0.4 x largest | Z's MMR score |
> |---|---|---|---|---|
> | X | 0.30 | 0.30 | 0.120 | 0.360 |
> | Y | 0.55 | 0.55 | 0.220 | 0.260 |
> | W | 0.20 | 0.55 | 0.220 | 0.260 |
> | V | 0.80 | 0.80 | 0.320 | 0.160 |

The re-ranker updates Z's score in four steps:

1. The re-ranker computes Z's relevance term once: 0.480. It does not change, because Z's ranking score and alpha do not change.
2. Each new selection brings one new similarity to Z.
3. The re-ranker compares the new similarity with the largest so far. The new one replaces it only if it is larger.
4. So the largest similarity can only stay or rise. Then the penalty, 0.4 times the largest, can only stay or rise. So Z's score can only stay or fall.

<figure class="viz" id="viz-6-3-3-admit">
<div class="ctl"><button type="button" id="b633n">Select the next video</button><button type="button" id="b633r">Start again</button></div>
<svg viewBox="0 0 720 326" role="img" aria-label="Similarities of four selected videos to candidate Z, the largest of them, and Z's MMR score after each selection"></svg>
<figcaption>Press "Select the next video" four times. Watch the dashed magenta line: it is the largest similarity, and it never moves down. Z's score on the right changes only when that line moves up.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-3-3-admit'),svg=f.querySelector('svg'),bn=f.querySelector('#b633n'),br=f.querySelector('#b633r');
const S=[['X',0.30],['Y',0.55],['W',0.20],['V',0.80]];let k=0;
const T=(x,y,t,a)=>`<text x="${x}" y="${y}" ${a}>${t}</text>`;
const INK='fill="var(--ink)" font-size="14"',MU='fill="var(--mute)" font-size="13"';
const MSG=[["Nothing is selected yet. Z's relevance term is 0.6 x 0.80 = 0.480,",'and no penalty applies.'],
['X: similarity 0.30. The largest so far is 0.30, so the penalty is 0.4 x 0.30 = 0.120.','Z scores 0.480 - 0.120 = 0.360.'],
['Y: similarity 0.55 beats 0.30. The penalty rises to 0.4 x 0.55 = 0.220.','Z falls to 0.480 - 0.220 = 0.260.'],
['W: similarity 0.20 is below the standing 0.55, so the largest stays 0.55.','Nothing changes: Z stays at 0.260.'],
['V: similarity 0.80 beats 0.55. The penalty rises to 0.4 x 0.80 = 0.320.','Z falls to 0.480 - 0.320 = 0.160. All four are selected: press Start again.']];
const yl=v=>250-v*170,yr=v=>250-v*280;
const draw=()=>{let s=T(8,20,'Z: ranking score 0.80, alpha = 0.6, so its relevance term is 0.480.',INK);
s+=T(40,48,'Similarity of each selected video to Z',INK)+T(440,48,"Z's MMR score after each selection",INK);
[0,0.5,1].forEach(v=>{s+=`<line x1="44" y1="${yl(v)}" x2="282" y2="${yl(v)}" stroke="var(--line)"/>`+T(38,yl(v)+5,v.toFixed(1),'text-anchor="end" '+MU)});
let mx=0,mi=-1;for(let i=0;i<k;i++){if(S[i][1]>mx){mx=S[i][1];mi=i}}
S.forEach(([n,v],i)=>{const x=56+i*58;
if(i<k)s+=`<rect x="${x}" y="${yl(v)}" width="40" height="${v*170}" fill="${i===mi?'var(--c2)':'var(--c1)'}"/>`+T(x+20,yl(v)-6,v.toFixed(2),'text-anchor="middle" '+INK);
s+=T(x+20,270,n,'text-anchor="middle" '+(i<k?INK:MU))});
if(k>0)s+=`<line x1="48" y1="${yl(mx)}" x2="282" y2="${yl(mx)}" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 4"/>`+T(290,yl(mx)+5,'largest '+mx.toFixed(2),'fill="var(--c2)" font-size="13"');
s+=`<line x1="440" y1="250" x2="700" y2="250" stroke="var(--line)"/><line x1="440" y1="${yr(0.48)}" x2="700" y2="${yr(0.48)}" stroke="var(--c4)" stroke-width="2" stroke-dasharray="6 4"/>`+T(440,yr(0.48)-8,'0.480 = 0.6 x 0.80, before any penalty','fill="var(--c4)" font-size="13"');
let m=0;for(let i=0;i<k;i++){m=Math.max(m,S[i][1]);const v=0.48-0.4*m,x=460+i*60;
s+=`<rect x="${x}" y="${yr(v)}" width="40" height="${v*280}" fill="var(--c2)" fill-opacity="${i===k-1?1:0.45}"/>`+T(x+20,yr(v)-6,v.toFixed(3),'text-anchor="middle" '+INK)}
S.forEach(([n],i)=>{s+=T(480+i*60,270,'after '+n,'text-anchor="middle" '+(i<k?INK:MU))});
s+=T(8,298,MSG[k][0],INK)+T(8,318,MSG[k][1],INK);
svg.innerHTML=s;bn.disabled=k>=4};
bn.addEventListener('click',()=>{if(k<4){k++;draw()}});br.addEventListener('click',()=>{k=0;draw()});draw()})();
</script>
</figure>

Read two rows of the trace. W changed nothing, because its similarity 0.20 is below the standing 0.55. V lowered Z's score from 0.260 to 0.160, because 0.80 beats 0.55. So a new selection affects a candidate only if it is more similar to that candidate than every video already selected.

**The rule.** The largest value of a growing set cannot shrink. So under MMR, a waiting candidate's score never rises.

A falling score can still win a slot. Video_E's score fell from +0.275 at slot 2 to +0.250 at slot 3. Video_E still won slot 3 (See 6.3.2). It won because Video_C, the stronger candidate, had left the pool when it was selected. A candidate wins a slot when its score is the highest among those left. Its own score still never rises.

This is a fact about the score. The amount of work the re-ranker does at each slot is a separate question, and it depends on the implementation. Keeping each candidate's running max needs one new comparison per candidate per slot: about 405 in all for 10 of 50. Recomputing every max from scratch needs 1,965. That work changes no score, so it cannot explain why a candidate becomes harder to admit.

**What goes wrong.** An explanation that rests on compute does not predict any score. It cannot say that W changes nothing, or that V costs Z exactly 0.100. The argument from the largest similarity predicts both.

> WEAK: These two are easy to confuse: the reason a waiting candidate's score falls, and the amount of work the computer does. The question "why do candidates get harder to admit?" is about scores. An answer about compute answers a different question. The test: does the answer use the largest similarity? The fact from 6.3.2, that only the largest similarity counts, is most of the argument. Add one more fact: the largest value of a growing set cannot shrink.

> KEY: Each new selection can only keep or raise a candidate's largest similarity. So a waiting candidate's MMR score can only stay the same or fall.

**Same pattern elsewhere.** A job site that picks openings with MMR shows the same effect. The relevance term is the predicted apply rate, and the similarity compares role embeddings (See 6.8.2). Suppose the list holds an opening for one role. Then every opening for a near-identical role carries a large penalty until the list is full. The general rule: a penalty built on the largest similarity can only grow as the selected set grows.

#### Check yourself

1. Walk through Z's trace. Then a fifth video is selected, with similarity 0.70 to Z. What is Z's score now, and why?
2. A job site runs MMR on 50 openings. A teammate explains: "Late openings score lower, because each one is compared with more selected openings." What is wrong with this explanation, and what is the correct reason?
3. At slot 3 in 6.3.2, Video_D scores +0.035 and loses. Can Video_D still be selected at a later slot? What can its score do?

<details><summary>Answers</summary>

1. The largest similarity before the fifth video is 0.80, from V. The new similarity 0.70 is smaller, so the largest stays 0.80. The penalty stays 0.4 x 0.80 = 0.320, and Z stays at 0.480 - 0.320 = 0.160.
2. The number of comparisons is the wrong reason. A comparison with a dissimilar opening changes nothing, as W showed in the trace. A score falls only when a new selection is more similar than every earlier one, because only the largest similarity counts. So the reason is that the largest value of a growing set can only stay or rise.
3. Yes, it can still be selected. Its largest similarity is already 0.80, so its score can stay at +0.035 or fall, and it can never rise. It wins a later slot only if every remaining candidate scores lower. That can happen, because the strongest candidates leave the pool as they are selected, as Video_C did at slot 2.

</details>

*Source: core 5.2 (Candidates Get Harder to Admit as the Slate Fills; Example Walkthrough; The Same Algorithm in Other Domains); qa Q88; qa Module 5.2 checkpoint (Q2, Q5b); weakness 05 (correct knowledge missed under a different framing).*

### 6.3.4 Why max and not mean

**The question.** The penalty could use the average similarity to the selected videos instead of the largest. Why does MMR use the largest?

The average lets a near-duplicate in, and the largest keeps it out. The average mixes one high similarity with the low ones, and this weakens the penalty more as the slate fills.

> EXAMPLE: Suppose the slate holds Video_A, Video_C and Video_E, and alpha = 0.5. Two candidates compete for the next slot. Video_F is a hypothetical video added for this example only.
>
> | Candidate | Score | Similarity to Video_A, Video_C, Video_E | Largest | Average |
> |---|---|---|---|---|
> | Video_B, a near-copy of Video_A | 0.91 | 0.95, 0.25, 0.05 | 0.95 | 0.4167 |
> | Video_F, mildly like everything | 0.88 | 0.45, 0.45, 0.45 | 0.45 | 0.45 |

The re-ranker scores both candidates under each rule:

1. Under the largest rule, Video_B's penalty is 0.5 x 0.95 = 0.475. Its score is 0.455 - 0.475 = -0.0200.
2. Under the largest rule, Video_F's penalty is 0.5 x 0.45 = 0.225. Its score is 0.440 - 0.225 = +0.2150. So the largest rule picks Video_F.
3. Under the average rule, Video_B's penalty is 0.5 x 0.4167 = 0.2083. Its score is 0.455 - 0.2083 = +0.2467.
4. Under the average rule, Video_F's penalty is again 0.225, so its score is again +0.2150. So the average rule picks Video_B, the near-copy.

| Rule | Video_B | Video_F | Picks |
|---|---|---|---|
| Largest similarity | -0.0200 | +0.2150 | Video_F |
| Average similarity | +0.2467 | +0.2150 | Video_B, the near-duplicate |

The average dilutes the one similarity that matters. Video_B nearly duplicates one selected video, with similarity 0.95. The average mixes that 0.95 with two small numbers, 0.25 and 0.05, and the result is 0.4167. The largest rule keeps the 0.95 as it is.

The dilution grows as the slate fills. Each new selection that is unlike Video_B adds a small number to the average. So the average falls, and the penalty for being a duplicate gets weaker. The largest stays 0.95, however many videos are added.

<figure class="viz" id="viz-6-3-4-maxmean">
<div class="ctl"><button type="button" id="b634a">Add a selected video unlike Video_B</button><button type="button" id="b634r">Start again</button></div>
<svg viewBox="0 0 720 344" role="img" aria-label="Video_B's similarities to the selected videos, with the largest and the average, and Video_B's score under each rule as more videos are selected"></svg>
<figcaption>Press the button up to six times. The average line drops, so Video_B's score under the average rule rises. The largest line stays at 0.95, so its score under the largest rule stays at -0.0200.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-3-4-maxmean'),svg=f.querySelector('svg'),ba=f.querySelector('#b634a'),br=f.querySelector('#b634r');
let n=3;const T=(x,y,t,a)=>`<text x="${x}" y="${y}" ${a}>${t}</text>`;
const INK='fill="var(--ink)" font-size="14"',MU='fill="var(--mute)" font-size="12"';
const sg=v=>(v<0?'-':'+')+Math.abs(v).toFixed(4),y=q=>230-q*180;
const draw=()=>{const v=[0.95,0.25,0.05];while(v.length<n)v.push(0.05);
const mx=Math.max(...v),mean=v.reduce((p,q)=>p+q,0)/n,sM=0.455-0.5*mx,sA=0.455-0.5*mean;
const lab=['A','C','E'];for(let i=3;i<n;i++)lab.push('new '+(i-2));
let s=T(8,20,'Video_B, score 0.91, alpha = 0.5, so its relevance term is 0.455',INK)+T(8,40,'Bars: similarity of Video_B to each of the '+n+' selected videos','fill="var(--mute)" font-size="13"');
s+=`<line x1="60" y1="230" x2="460" y2="230" stroke="var(--line)"/>`;
v.forEach((q,i)=>{const x=70+i*44;s+=`<rect x="${x}" y="${y(q)}" width="30" height="${q*180}" fill="${i===0?'var(--c2)':'var(--c1)'}"/>`+T(x+15,248,lab[i],'text-anchor="middle" '+MU)+T(x+15,264,q.toFixed(2),'text-anchor="middle" '+MU)});
s+=`<line x1="64" y1="${y(mx)}" x2="458" y2="${y(mx)}" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 4"/>`+T(466,y(mx)+5,'largest '+mx.toFixed(2),'fill="var(--c2)" font-size="14"');
s+=`<line x1="64" y1="${y(mean)}" x2="458" y2="${y(mean)}" stroke="var(--c3)" stroke-width="2" stroke-dasharray="6 4"/>`+T(466,y(mean)+5,'average '+mean.toFixed(4),'fill="var(--c3)" font-size="14"');
s+=T(8,292,'Largest rule: 0.455 - 0.5 x '+mx.toFixed(2)+' = '+sg(sM),'fill="var(--c2)" font-size="14" font-weight="700"');
s+=T(8,314,'Average rule: 0.455 - 0.5 x '+mean.toFixed(4)+' = '+sg(sA),'fill="var(--c3)" font-size="14" font-weight="700"');
s+=T(8,336,n===3?'Video_F scores +0.2150 under both rules. Largest picks Video_F; average picks Video_B.':'Each added video has similarity 0.05 to Video_B (an illustration). The average falls.',INK);
svg.innerHTML=s;ba.disabled=n>=9};
ba.addEventListener('click',()=>{if(n<9){n++;draw()}});br.addEventListener('click',()=>{n=3;draw()});draw()})();
</script>
</figure>

With nine videos selected, Video_B's average similarity is 0.1722, and its score under the average rule is +0.3689. Under the largest rule its score stays at -0.0200. The added videos have similarity 0.05 to Video_B, a value chosen only to show the trend.

**The rule.** Redundancy is pairwise. A user who sees two near-identical videos notices those two. The user does not average the experience across the slate. So the penalty uses the largest similarity, because the largest similarity measures the pair that the user notices.

**What goes wrong.** Under the average rule, near-duplicates get into the slate. They get in more easily as the slate fills, because the average keeps falling. At slot 10, the near-copy's 0.95 is averaged with eight other similarities. The user then sees two near-identical videos in one slate.

> WEAK: These two are easy to confuse: stating why the largest beats the average, and showing it with a worked case. "The average dilutes, and redundancy is pairwise" is correct, and it is only the principle. A worked case takes two candidates and computes both rules, so that the rules pick different candidates. Here that is Video_B against Video_F, with the scores -0.0200, +0.2150 and +0.2467.

> KEY: The average similarity lets a near-duplicate in, because the low similarities dilute the one high value. The largest similarity keeps 0.95 at 0.95, however full the slate is.

**Same pattern elsewhere.** An online store can show the same black sneaker twice, in two listings. The relevance term is the predicted purchase probability, and the similarity compares product embeddings (See 6.8.2). Under the average rule, the second listing's high similarity to the first is diluted by every other product in the list. Under the largest rule, the second listing carries its full penalty. The general rule: when the cost is a repeated pair, the penalty must use the most similar pair.

#### Check yourself

1. Video_A, Video_C and Video_E are selected, and alpha = 0.5. Compute both rules for Video_B and for Video_F. Which candidate does each rule pick?
2. An online store has selected nine products, at alpha = 0.5. A candidate listing is a near-copy of one of them, with similarity 0.95. Its similarity to each of the other eight is 0.05, and its relevance score is 0.91. What is its MMR score under each rule?
3. When do the largest rule and the average rule give the same penalty?

<details><summary>Answers</summary>

1. Largest rule: Video_B scores 0.455 - 0.5 x 0.95 = -0.0200, and Video_F scores 0.440 - 0.5 x 0.45 = +0.2150. So the largest rule picks Video_F. Average rule: Video_B's average is (0.95 + 0.25 + 0.05) / 3 = 0.4167, so it scores 0.455 - 0.2083 = +0.2467. Video_F's average is 0.45, so it still scores +0.2150. So the average rule picks Video_B, the near-duplicate.
2. Largest rule: 0.455 - 0.5 x 0.95 = -0.020. Average rule: the average is (0.95 + 8 x 0.05) / 9 = 1.35 / 9 = 0.150. So the score is 0.455 - 0.075 = +0.380. Video_B had the same score and the same 0.95, and with three selected videos it got +0.2467. So under the average rule a near-copy gets easier to admit as the list fills. The largest rule gives -0.020 at any length.
3. They give the same penalty when all of a candidate's similarities to the selected videos are equal. Video_F has 0.45, 0.45 and 0.45, so its largest and its average are both 0.45. The rules differ when one similarity stands out from the others, and that is the near-duplicate case.

</details>

*Source: core 5.2 (Why Max and Not Mean; MMR Algorithm; The Same Algorithm in Other Domains); qa Module 5.2 checkpoint (Q3); weakness 05 (stopping one step before the number).*

### 6.3.5 What greedy MMR buys and what it costs

**The question.** Greedy MMR does not promise the best possible slate. Why does the system use it anyway, and what does it give up?

Greedy MMR gives up any guarantee of the best slate. In exchange, it is fast, it has one knob that a person can follow, and it changes without retraining.

> EXAMPLE: Count the possible slates. A slate here is a set of videos, so the order inside it does not count.
>
> | Choose | From a pool of | Possible sets |
> |---|---|---|
> | 2 | 4 (Video_A to Video_D) | 6: AB, AC, AD, BC, BD, CD |
> | 10 | 20 | 184,756 |
> | 10 | 50 | 10,272,278,170 |
> | 10 | 100 | 17,310,309,456,440 |

There are two ways to choose 10 videos out of 50:

1. Exhaustive search. A program scores every possible set of 10 by its combined relevance and diversity, and it keeps the best set. At a pool of 50, that is about 10 billion sets.
2. Greedy MMR. The re-ranker fills one slot at a time, as in 6.3.2. It needs about pool x slots comparisons: 50 x 10 = 500 (See 6.2.3).

Greedy MMR commits as it goes. Video_A takes slot 1, and every later pick is made around Video_A. The re-ranker fixes slot 1 before it computes slot 7, and it never goes back.

<figure class="viz" id="viz-6-3-5-search">
<svg viewBox="0 0 720 316" role="img" aria-label="Number of sets of 10 that exhaustive search must score, against the number of comparisons greedy MMR makes, for pools of 20 to 100, on a logarithmic axis"></svg>
<figcaption>The axis is logarithmic: each labelled step is 10,000 times the one to its left. At a pool of 50 (highlighted), exhaustive search must score about 10 billion sets, and greedy MMR makes about 500 comparisons.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-3-5-search'),svg=f.querySelector('svg');
const P=[20,30,40,50,100];
const C=n=>{let c=1;for(let i=1;i<=10;i++)c=c*(n-10+i)/i;return Math.round(c)};
const X=v=>90+Math.log10(v)*30,fm=v=>v.toLocaleString('en-US');
const T=(x,y,t,a)=>`<text x="${x}" y="${y}" ${a}>${t}</text>`;
let s=`<rect x="8" y="10" width="12" height="12" fill="var(--c3)"/>`+T(26,21,'sets of 10 that exhaustive search must score','fill="var(--ink)" font-size="13"')+`<rect x="360" y="10" width="12" height="12" fill="var(--c1)"/>`+T(378,21,'comparisons for greedy MMR: pool x 10','fill="var(--ink)" font-size="13"');
P.forEach((n,i)=>{const y=48+i*46,c=C(n),g=n*10;
if(n===50)s+=`<rect x="4" y="${y-6}" width="712" height="42" rx="4" fill="var(--hi)" opacity="0.5"/>`;
s+=T(8,y+20,'10 of '+n,'fill="var(--ink)" font-size="14" font-weight="700"');
s+=`<rect x="90" y="${y}" width="${Math.max(2,X(c)-90)}" height="14" fill="var(--c3)"/>`+T(X(c)+6,y+12,fm(c),'fill="var(--ink)" font-size="13"');
s+=`<rect x="90" y="${y+17}" width="${Math.max(2,X(g)-90)}" height="14" fill="var(--c1)"/>`+T(X(g)+6,y+29,fm(g),'fill="var(--ink)" font-size="13"')});
s+=`<line x1="90" y1="284" x2="520" y2="284" stroke="var(--mute)"/>`;
for(let k=0;k<=14;k+=2){const x=X(Math.pow(10,k));s+=`<line x1="${x}" y1="284" x2="${x}" y2="290" stroke="var(--mute)"/>`}
[[0,'1'],[4,'10,000'],[8,'100 million'],[12,'1 trillion']].forEach(([k,t])=>{s+=T(X(Math.pow(10,k)),306,t,'text-anchor="middle" fill="var(--mute)" font-size="13"')});
svg.innerHTML=s})();
</script>
</figure>

**What greedy MMR buys.**

1. Speed. About 500 similarity comparisons on 64-number embeddings take microseconds. The 10ms budget of re-ranking goes mostly to RPC overhead, the time spent on the call between services (See 6.2.5).
2. One knob that a person can follow. "Lower alpha, more variety" is a direction that a product manager can use without reading the code.
3. Flexibility. alpha is a config value, so diversity changes without retraining.
4. An established method. MMR comes from Carbonell and Goldstein, SIGIR 1998, who built it for document retrieval and summarization.

**What greedy MMR costs.** Greedy MMR gives no guarantee of the optimal slate. The optimal slate is the set of 10 with the best combined relevance and diversity. Its special case with no relevance term is maximum dispersion: choose k items that are as far apart from each other as possible. Maximum dispersion is NP-hard in general, so the general slate problem is too. NP-hard means that no known method always finds the exact best answer quickly. Known exact methods take time that grows very fast with the size of the pool.

The system accepts the approximation because latency and interpretability matter more here than the last few percent of diversity. How far the greedy slate falls short of the optimal one is not measured in these notes.

**What goes wrong.** Greedy MMR commits early, so a small change in alpha can change an early pick. In the five videos, moving alpha from 0.90 to 0.95 changed slot 3 from Video_E to Video_B (See 6.3.2). Every later pick depends on the earlier picks, so the rest of the slate can change too. So a diversity metric is not guaranteed to change in one direction as alpha falls (See 6.6.3).

> PITFALL: Calling the greedy slate "the optimal slate". Greedy MMR gives a good slate fast, and it does not show that no better set of 10 exists. Checking that would mean scoring about 10 billion sets at a pool of 50.

> KEY: Choosing 10 of 50 has about 10 billion possible sets, and the general problem is NP-hard. Greedy MMR makes about 500 comparisons and gives no optimality guarantee. The system accepts that for speed and for one knob that a person can follow.

**Same pattern elsewhere.** MMR is older than modern recommender systems by about two decades. That age is a clue that the problem is not specific to video feeds. A text summarizer uses MMR with sentence importance as the relevance term. Its similarity term compares sentence embeddings, so the summary does not repeat a point (See 6.8.2). The summarizer makes the same trade: it picks one sentence at a time, fast, with no guarantee of the best possible summary.

#### Check yourself

1. Why does the re-ranker not check every possible slate? Give both counts for a pool of 50.
2. A news summarizer picks 5 sentences out of 40 with MMR. A colleague says that the result is the best possible 5-sentence summary. What is wrong with the claim, and how many sets would an exhaustive check have to score?
3. Can greedy MMR serve a slate without Video_A at any alpha?

<details><summary>Answers</summary>

1. Choosing 10 of 50 gives 10,272,278,170 possible sets, about 10 billion. Greedy MMR needs about 50 x 10 = 500 comparisons. The general problem is NP-hard, and re-ranking has a 10ms budget. So the system takes the greedy slate: it is fast, and it has no optimality guarantee.
2. Greedy MMR gives no optimality guarantee. It fixes the first sentence before it computes the fifth, and it never goes back. An exhaustive check would have to score every set of 5 out of 40, which is 658,008 sets. Greedy looks at about 40 candidates at each of 5 steps.
3. No. Slot 1 always goes to the top-scored candidate, because nothing is selected yet and no penalty applies. Video_A has the top score, so it is in every greedy slate. A set without Video_A might score better on combined relevance and diversity, and greedy never considers such a set.

</details>

*Source: core 5.2 (Why MMR Works, and What It Costs; MMR Algorithm; The Same Algorithm in Other Domains); core 5.1 (How Big Should the Pool Be?; Re-Ranking vs Ranking); core 5.3 (Tuning alpha for Optimal Trade-Off); qa Module 5.2 checkpoint (Q4).*

#### What to remember

- MMR score: `alpha x s(c) - (1 - alpha) x max_j sim(c, j)`. It is relevance minus a penalty for the most similar selected video.
- alpha is the weight on relevance. alpha = 1.0 is pure ranking, and alpha = 0.0 is pure diversity. Typical values are 0.5 to 0.7, and this system runs 0.6. Raising alpha lowers diversity.
- Greedy MMR on the five videos at alpha = 0.5 picks Video_A, Video_C, Video_E. Video_B scores -0.020, because its similarity to Video_A is 0.95.
- One redundancy is enough to disqualify a candidate. Video_B's similarity of 0.25 to Video_C does not help it.
- A waiting candidate's score can only stay or fall: 0.360, 0.260, 0.260, 0.160 in the trace for Z.
- The average rule admits the near-duplicate Video_B (+0.2467 against +0.2150). The largest rule rejects it (-0.0200).
- Choosing 10 of 50 has about 10 billion possible sets, and the general problem is NP-hard. Greedy MMR makes about 500 comparisons, with no optimality guarantee.

## 6.4 Debugging MMR

Module 6.3 showed how MMR picks a slate when every part works. This module starts after launch. The team ships alpha = 0.6, and a week later the slates still look repetitive. Nothing has raised an error. Four different causes give exactly this symptom, and changing alpha fixes none of them. So 6.4.1 gives the measurement that separates the four causes. Then 6.4.2 follows one cause to its extreme: a pool in which every candidate is a near-copy of the others. That case shows the limit of the method. MMR selects from the pool, and it cannot add variety that the pool does not hold.

### 6.4.1 Diversity does not move: four causes

**The question.** MMR ships at alpha = 0.6, and the slates stay repetitive with no error. Four causes give this same symptom. Which measurement separates them?

Each cause has its own measurement, and all four measurements look at the inputs of the stage. The served slate cannot separate the causes, because it looks the same under all four.

First, the symptom in numbers. Intra-list similarity is the average similarity over all pairs of videos in one slate (See 6.5.5). In this system's A/B test, MMR at alpha = 0.6 lowered it from 0.72 to 0.45 (See 6.6.1). Here, a week after launch, it has barely moved from the control value.

> EXAMPLE: The four causes, and the reading that confirms each one.
>
> | Cause | What is wrong | What to measure | Reading that confirms it |
> |---|---|---|---|
> | 1. Pool is homogeneous | the 50 candidates are alike | intra-pool similarity: the average similarity over all pairs of the 50 | about 0.9 |
> | 2. Pool is too small | re-ranking receives too few candidates | the logged candidate count at the input of re-ranking | 10 instead of 50 |
> | 3. Embeddings miss the axis | the embeddings do not encode what users see as repetition | sim() on two videos that a person judges to be near-duplicates | 0.3 |
> | 4. Implementation bug | MMR is not running, or alpha is stuck at 1.0 | the output for a fixed test input | the selected set equals the top 10 by score |

The team checks the four causes like this:

1. Pool is homogeneous. An engineer computes the average similarity over all pairs of the 50 candidates, not only the served 10. A reading near 0.9 means that every candidate resembles every other. MMR then has nothing different to pick (See 6.4.2).
2. Pool is too small. An engineer reads the logged candidate count at the input of re-ranking. A count of 10 means that the stage can only reorder those 10 videos. Then no alpha can change the set (See 6.2.2). This cause was a real defect in earlier versions of this knowledge base (See 6.2.2 and 1.3.2).
3. Embeddings miss the axis. An engineer picks two videos that a person judges to be near-duplicates, and computes sim() on them by hand. A result of 0.3 means that the embedding does not encode the repetition that users see. MMR then finds no redundancy to penalize.
4. Implementation bug. An engineer pushes a fixed test input through the stage. Then the engineer checks that the selected set differs from the top 10 by score. For example, the five videos at alpha = 0.6 must give Video_A, Video_C, Video_E. The top three by score are Video_A, Video_B, Video_C. An identical output means that MMR is not running, or that alpha is stuck at 1.0.

<figure class="viz" id="viz-6-4-1-causes">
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

- Cause 1: a lower alpha gives the penalty more weight. Every candidate carries about the same penalty, so the order barely changes (See 6.4.2).
- Cause 2: with 10 candidates for 10 slots, the set is fixed, so no alpha changes it.
- Cause 3: the near-duplicates read 0.3, like unrelated videos. So a larger weight on the penalty still does not single them out.
- Cause 4: MMR is not running, or alpha is stuck in the code. So a new alpha value in config has no effect.

> WEAK: These two are easy to confuse: naming a plausible cause, and saying which measurement separates it from the others. The first part is easy. The second part has been the missing step. The test: for each cause, name the one reading that would confirm it. The same step appears in the diagnosis of low recall (See 4.11.2).

> KEY: Four causes give the same repetitive slate: a homogeneous pool, a small pool, embeddings that miss the axis, or an implementation bug. They separate only at the inputs, so measure the pool, the count, the embeddings and the code path. Changing alpha first fixes none of them.

**Same pattern elsewhere.** The same discrimination step appears in two other places. Low retrieval recall is diagnosed with one measurement per input (See 4.11.2). The inputs there are the eval data, the index, each source and each user segment. A slow fall in watch time with no config change is diagnosed in the same way (See 6.6.5). There the inputs are the pool, the embeddings and the user mix. In all three cases, the output looks the same under every cause. So the measurement goes to the inputs.

#### Check yourself

1. Take causes 2 and 3. For each one, say what you measure, which reading confirms it, and why lowering alpha does not help.
2. A RAG system uses MMR to pick 5 chunks out of 20 retrieved chunks. Users report answers that repeat one passage. Translate the four checks to this system.
3. An engineer pushes the five videos through the stage at alpha = 0.6, and the stage returns Video_A, Video_C, Video_E. Which causes does this rule out, and which remain?

<details><summary>Answers</summary>

1. Cause 2: read the logged candidate count at the input of re-ranking. A reading of 10 confirms it. With 10 candidates for 10 slots the stage can only reorder them, so no alpha changes the set. Cause 3: compute sim() on two videos that a person judges to be near-duplicates. A reading of 0.3 confirms it. The near-duplicates then look as different as unrelated videos. So a larger weight on the penalty still does not single them out.
2. (1) Measure the similarity across all 20 retrieved chunks. Near-copies of one passage leave MMR nothing different to pick. (2) Log how many chunks reach the MMR step. With only 5 chunks, the step can only reorder them. (3) Compute the embedding similarity of two chunks that a person judges to be duplicates. A low value means that the embedding misses the repetition. (4) Push a fixed set of chunks through the step, and check that its picks differ from the top 5 by retrieval score.
3. It rules out cause 4, because the output differs from the top three by score, Video_A, Video_B and Video_C. So MMR runs, with alpha below 1.0. Causes 1 to 3 remain. The test brings its own pool, count and similarities. So it says nothing about the production pool, count or embeddings. The engineer still has to measure those three.

</details>

*Source: core 5.2 (When Diversity Does Not Move: Debugging; Example Walkthrough); core 5.1 (Selection, Not Sorting); core 5.3 (Diversity Metrics; Engagement Metrics; When a Tuned Constant Stops Working); core 3.7 (Diagnosing Low Recall Before Fixing It); qa Q89; review R01 #7; weakness 05 (production debugging under time pressure).*

### 6.4.2 The degenerate case: a pool of near-duplicates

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

<figure class="viz" id="viz-6-4-2-constant">
<div class="ctl"><button type="button" id="b642d" aria-pressed="true">Near-duplicate pool</button><button type="button" id="b642v" aria-pressed="false">Varied pool: Video_B to Video_E</button></div>
<svg viewBox="0 0 720 300" role="img" aria-label="Slot 2 at alpha 0.6 for a near-duplicate pool and for the five videos, with each candidate's relevance term split into MMR score and penalty"></svg>
<figcaption>Start with the near-duplicate pool: every bar has the same orange penalty, so the MMR ranks stay 1, 2, 3, 4. Then press the second button: the penalties differ, and the order changes.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-6-4-2-constant'),svg=f.querySelector('svg'),bd=f.querySelector('#b642d'),bv=f.querySelector('#b642v');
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

**The failure is silent.** A no-op is a step that runs and changes nothing. Here MMR runs and changes nothing, with no exception and no alert. The served slate looks like an ordinary ranking result. So no check on the output can show the problem. Only a measurement of the pool finds it, and that is cause 1 in 6.4.1 (See 6.4.1).

> WEAK: These two are easy to confuse: low MMR scores, and a changed order. "The MMR scores will be low" is true here, and it does not decide the output. The slate depends on the order of the scores, and a constant penalty keeps the order. The test: subtract 0.360 from 0.546, 0.528, 0.522 and 0.510, and check whether their order changes.

**Where the fault is.** The fault is upstream of re-ranking. Either retrieval returned a homogeneous candidate set, or ranking forwarded too few candidates. This follows the rule that retrieval errors are unrecoverable. No later stage can score or select a video that retrieval never returned (See 1.3.1 and 8.2.2).

**What goes wrong.** Lowering alpha does not help. At alpha = 0.3, the penalty is 0.7 x 0.90 = 0.630 for every clip. The scores become -0.357, -0.366, -0.369 and -0.375, still in ranking order. A lower alpha makes every score smaller, and it keeps the order.

> KEY: In a pool of near-duplicates, every candidate gets about the same penalty, so MMR returns about the top 10 by score. That is correct behaviour with no error and no alert. So only a pool measurement finds it, and the fix is upstream.

**Same pattern elsewhere.** A RAG system can retrieve 20 chunks that all repeat one passage. MMR then picks the chunks in retrieval-score order, and the language model still receives one fact several times. The fix is in retrieval, which must return different passages (See 6.8.2). The general rule: a selection step can only choose among the items it receives.

#### Check yourself

1. Walk through slot 2 for Clip_2 (score 0.91) and Clip_3 (score 0.88), at alpha = 0.6, with every similarity at 0.90. Which clip wins, and why does MMR change nothing?
2. An online store's MMR step receives 50 listings of nearly the same black sneaker. The list it serves shows ten near-identical sneakers. Is MMR broken, and where is the fix?
3. A teammate lowers alpha from 0.6 to 0.3 to fix the near-duplicate pool. What changes in the slate?

<details><summary>Answers</summary>

1. Clip_2: the relevance term is 0.6 x 0.91 = 0.546, and the penalty is 0.4 x 0.90 = 0.360. So its MMR score is 0.186. Clip_3: 0.528 - 0.360 = 0.168. Clip_2 wins, as it would by ranking score. Every clip carries the same 0.360 penalty, and subtracting one constant keeps the order. So MMR serves the ranking order.
2. MMR works as designed. Every listing has about the same similarity to the selected listings. So the penalty is about constant, and MMR keeps the relevance order. MMR cannot add variety that its input lacks. The fix is upstream: the retrieval step must return different products, or the earlier stage must forward more varied candidates.
3. Nothing changes in the slate. The penalty becomes 0.7 x 0.90 = 0.630 for every clip. The scores become -0.357, -0.366, -0.369 and -0.375, in the same order as before. So the slate is still the top 10 by score.

</details>

*Source: core 5.2 (The Degenerate Case: An Entire Pool of Near-Duplicates; When Diversity Does Not Move: Debugging; The Same Algorithm in Other Domains); core 6.3 (Latency Optimization); qa Q90; weakness 05 (open by choice: Module 5.2 re-asks R1-R4).*

#### What to remember

- One symptom has four causes: a homogeneous pool, a small pool, embeddings that miss the axis, or an implementation bug.
- Causes 1 and 2 show as intra-pool similarity near 0.9, or a candidate count of 10.
- Causes 3 and 4 show as sim() of 0.3 on known near-duplicates, or a test output equal to the top 10 by score.
- Measure the pool, not the output. The served slate looks the same under all four causes.
- Lowering alpha fixes none of the four causes.
- In a pool of near-duplicates, every candidate gets about the same penalty, so MMR returns about the top 10 by score.
- That is correct behaviour. It raises no error and no alert, so only a pool measurement finds it.
- The fault is upstream, in retrieval or in the number of candidates that ranking forwards. Retrieval errors are unrecoverable.
