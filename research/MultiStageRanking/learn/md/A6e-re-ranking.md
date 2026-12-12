## A6.8 Cross-domain transfer

Modules A6.1 to A6.7 used one example: a video feed. This module asks which parts of re-ranking belong to video and which transfer to other systems. The answer has three parts. First, the failure transfers. Any system that scores items one at a time and serves a list can produce near-copies. Second, the algorithm transfers: MMR needs only a relevance score and a pairwise similarity, and each domain in this module has both. Third, the metrics transfer after renaming, because each domain has its own axes along which repetition hurts the user. The module comes last, because transfer needs the whole stage: the failure from A6.1, MMR from A6.3 and the metrics from A6.4.

### A6.8.1 The set-level failure in other domains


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
2. **A failure that exists only in the list.** "Ten openings at one employer" is a fact about the ten together. No single opening's score can contain it (See A6.1.2). For a candidate who does not want that company, all ten fail at once.
3. **A pool bigger than the slate.** The ranker passes on more openings than the page shows. So a final stage has alternatives to choose from.
4. **A choice.** The final stage selects the page from the pool, under rules on the list, such as "at most 2 openings per employer".

Press each domain to see the four parts filled in.

<figure class="viz" id="viz-A6-8-1-domains">
<div class="ctl"><button type="button" data-d="0">Video</button><button type="button" data-d="1">Search</button><button type="button" data-d="2">Jobs</button><button type="button" data-d="3">News</button><button type="button" data-d="4">E-commerce</button></div>
<svg viewBox="0 0 720 250" role="img" aria-label="The four parts of the set-level failure, filled in for the chosen domain, with the axes along which items repeat in that domain"></svg>
<figcaption>Press each domain. The four boxes keep their roles in every domain, and only their contents and the axes change. Box 2 is the failure that no per-item score can contain.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-8-1-domains'),svg=f.querySelector('svg');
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

Job recommendations show the case with several axes at once. "At most 2 openings per employer" is one constraint. "Mix stretch roles with safe matches" is a second, on a different axis. "Some remote, some local" is a third. A single similarity number cannot express all three. So the design runs MMR for soft diversity, and explicit quota rules for the hard constraints (See A6.6.1).

**The rule.** The argument depends only on the function signature. A function signature is the list of inputs a function takes. The ranker's signature is (user, item). Any system that scores (user, item) and then serves a list has this gap. Closing it always takes the same shape: a final stage with a pool larger than the slate.

**What goes wrong.** A team that treats this as a video problem ships a job page with ten openings at one employer. Every opening is a good fit. The page still fails as a whole, for every candidate who does not want that company.

> WEAK: These two are easy to confuse: the video example and the pattern it teaches. A past checkpoint asked for the set-level failure in job recommendations, and it was not attempted. The pattern has four parts: the scorer, the failure in the list, the pool and the choice. Each part exists in any domain that serves a slate. To transfer it, find the four parts in the new domain. Then find the axes with one question: what is the axis along which redundancy hurts this user (See A6.8.3)?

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

*Source: core A6.8 (Why Re-Ranking Exists; The Same Pattern in Other Domains); core A6.8 (The Metrics in Another Domain: the axis question); qa Q85; weakness 05 (cross-domain transfer).*

### A6.8.2 MMR in other domains, and the RAG case


**The question.** Outside video, what are MMR's two inputs? And what goes wrong in a RAG system that skips MMR?

MMR needs only two inputs: a relevance score for each item, and a similarity between pairs of items. A RAG system that skips it lets repeated chunks fill the context, so the model gives a confidently incomplete answer.

MMR fills a small slate one slot at a time. At each slot it gives every remaining candidate c the score `alpha x s(c) - (1 - alpha) x max_j sim(c, j)` (See A6.3.1). In video, s(c) is ranking's score and sim(c, j) is the similarity to a selected video j. In another domain, s(c) can be any relevance score, and sim(c, j) any similarity between two items. MMR comes from Carbonell and Goldstein, SIGIR 1998, where it was used for document retrieval and summarization. So MMR is about two decades older than modern recommenders. That age is a clue that the problem was never specific to feeds. Only the two inputs change from domain to domain:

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

<figure class="viz" id="viz-A6-8-2-rag">
<div class="ctl"><button type="button" id="b682t">Top 10 by score (alpha 1.0)</button><button type="button" id="b682m">MMR at alpha 0.6</button></div>
<svg viewBox="0 0 720 262" role="img" aria-label="Sixteen retrieved chunks and the ten that reach the language model, chosen by retrieval score alone or by MMR"></svg>
<figcaption>Illustration with made-up scores. Top: the 16 retrieved chunks by rank, with the chunks that reach the model drawn bold. Bottom: the context in selection order. Press "MMR at alpha 0.6" to see new passages replace the repeats, including P5 at rank 11.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-8-2-rag'),svg=f.querySelector('svg'),bt=f.querySelector('#b682t'),bm=f.querySelector('#b682m');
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
3. It can only choose among what is there. MMR selects, and it cannot produce a passage that the retriever never returned. So the context holds at most 2 distinct facts at any alpha. The fault is upstream, in retrieval (See A6.7.2).

</details>

*Source: core A6.8 (The Same Algorithm in Other Domains; The RAG case in detail; Why MMR Works, and What It Costs; The Degenerate Case); core A6.8 (The Same Pattern in Other Domains); qa Q91, Q90.*

### A6.8.3 The diversity metrics in e-commerce search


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

**The new ceiling.** An entropy number means nothing without its ceiling (See A6.4.3). The ceiling is log(K) for K categories. A slate of 10 results can also hold at most 10 categories. Take the entropy value 1.09 in three settings:

1. A video slate over 4 categories has the ceiling log(4) = 1.386. So 1.09 is 79% of the maximum. Ten videos cannot split evenly over 4 categories, so a slate of 10 reaches at most 1.366 (See A6.4.2). Against that, 1.09 is 80%, almost the same reading.
2. A retail taxonomy with 200 leaf categories has the ceiling log(200) = 5.30. So 1.09 is 21% of it.
3. A page of 10 results can show at most 10 of those categories. So no 10-result page can exceed log(10) = 2.30, and 1.09 is 47% of that reachable maximum.

Either way, the same number is much weaker in retail than in video. So the ceiling must be derived again whenever the domain changes.

<figure class="viz" id="viz-A6-8-3-transfer">
<svg viewBox="0 0 720 330" role="img" aria-label="How each video diversity metric carries over to an e-commerce search page, and the entropy value 1.09 measured against three ceilings"></svg>
<figcaption>Top: what happens to each metric on an e-commerce search page. Bottom: the same entropy, 1.09, as a share of three ceilings. The filled part has the same length in all three bars, and only the ceiling changes.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A6-8-3-transfer'),svg=f.querySelector('svg');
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

*Source: core A6.8 (The Metrics in Another Domain: E-Commerce Search; Shannon Entropy: What It Measures; Diversity Metrics: entropy as a general tool); core A6.8 (The Same Pattern in Other Domains); core A6.8 (The Same Algorithm in Other Domains); qa Q97, Q94, Q92; weakness 05 (cross-domain transfer; reading a metric without its scale).*

#### What to remember

- The set-level failure appears in every system that scores items one at a time and serves a slate: search, jobs, news, e-commerce and dating.
- It has the same four parts in every domain: a scorer, a failure in the list, a larger pool and a choice.
- MMR needs only a relevance score and a pairwise similarity, so it transfers to search, summarization, RAG, product listings and jobs.
- In RAG, 6 of the top 10 chunks that repeat the other 4 leave the model 4 distinct facts. The missing piece at rank 11 never enters, so the answer is confidently incomplete.
- Find the axes with one question: what is the axis along which redundancy hurts this user? Video: creator and category. Commerce: brand and price band. Jobs: employer and seniority. News: story and outlet.
- In e-commerce search, intra-list similarity stays and category entropy gets a new ceiling. Creator diversity becomes brand or seller diversity, and price-band diversity is added.
- Derive the entropy ceiling again in every domain: 1.09 is 79% of log(4), 47% of log(10) and 21% of log(200).
