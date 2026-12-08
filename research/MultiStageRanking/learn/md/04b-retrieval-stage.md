## 4.5 ANN index and serving

Modules 4.3 and 4.4 built and trained the two-tower model. Its video tower turns every video into a list of 64 numbers, computed in advance. Its user tower turns the user into 64 numbers at request time (See 4.3.1). Retrieval must now find the 100 videos whose numbers best match the user's. Exact search compares the user with all 3 billion videos. That costs 192 billion multiply-adds per request, far over the 50ms budget (See 4.1.1). This module explains the approximate nearest neighbor (ANN) index that replaces exact search. It covers four things. First, what "similar" means. Then how the IVF index chooses which videos to compare, and which index type fits in memory. Finally, why every retrain of the model forces a rebuild of the index.

### 4.5.1 Similarity metric and normalization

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

<figure class="viz" id="viz-4-5-1-scale">
<div class="ctl"><label for="s451">User_B = k x User_A, with k =</label><input type="range" id="s451" min="0" max="7" step="1" value="1"><output id="o451"></output></div>
<svg viewBox="0 0 700 266" role="img" aria-label="User_A and a scaled copy User_B on one line from the origin, with their L2 distance, cosine and dot product, before and after L2 normalization"></svg>
<figcaption>Each line shows a vector's length, measured from the origin, on the same scale. Top: User_A and User_B point in the same direction, so L2 distance grows with the length ratio while cosine stays at 1.000. Bottom: after normalization both have length 1, so they coincide, and the dot product equals the cosine.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-5-1-scale'),svg=f.querySelector('svg'),r=f.querySelector('#s451'),o=f.querySelector('#o451');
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

The cost moves out of the request path. The system pays about 1 hour once, offline, and saves the division on each of billions of lookups. Every rebuild of the index normalizes its new video vectors the same way (See 4.5.6).

**When L2 is the right choice.** L2 is wrong for retrieval, and right wherever the position in space has a meaning:

- **Clustering with k-means.** The distance to a centroid decides which cluster a point joins.
- **Anomaly detection.** The distance from the center is the anomaly score.
- **Physics and geometry.** The vectors are real coordinates, so the straight-line distance is the literal answer.

Recommendation ranks videos by how well the preferences align. So direction is the part to compare.

**What goes wrong.** Two things. First, an index built on L2 distance would treat users with the same taste as different. They would be 0.374 apart at 2x, and 1.50 apart at 5x. Second, the build step and the query step must apply the same normalization. A mismatch between them makes the index return wrong neighbors, and nothing raises an error. Right after a retrain, it is the most likely cause of a sudden CTR drop, and the fastest one to verify. In the debugging case of 4.11.1, CTR drops 5% after a rebuild, and normalization is the first check (See 4.11.1).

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

*Source: core 3.3 (Choosing a Similarity Metric; Why Direction, Not Magnitude; When L2 Distance IS the Right Choice; Troubleshooting); qa Q56, Q57, Q58, Q61.*

### 4.5.2 IVF: nlist and nprobe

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

Inside the opened groups the comparison is exact. So every video the index misses sits in a group it did not open. A compressed index adds a second loss (See 4.5.4).

The index's quality is measured as ANN recall: the share of the exact-search top 100 that the index returns for the same user vector. It measures only what the index loses against exact search. The figure applies the same steps to 48 videos in 6 groups, with the top 5 in place of the top 100. Each dot is a video, and dots close together stand for similar videos. The diamond is the user. The 5 ringed dots are the true top 5: the result of exact search over all 48 videos.

<figure class="viz" id="viz-4-5-2-ivf">
<div class="ctl"><label for="s452">nprobe</label><input type="range" id="s452" min="1" max="6" step="1" value="1"><output id="o452"></output></div>
<svg viewBox="0 0 720 402" role="img" aria-label="48 videos in 6 k-means groups around their centroids, the user between three groups, the groups opened at the chosen nprobe, the videos scanned and the true top 5 found"></svg>
<figcaption>The 48 points are a toy example, grouped by k-means in the script. Shaded groups are the ones the index opens, closest centroid first. Move nprobe up and compare the two columns of the table: the scan grows by about 8 videos per group, and the true neighbors found grow by 2, then 1, then 0.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-5-2-ivf'),svg=f.querySelector('svg'),r=f.querySelector('#s452'),o=f.querySelector('#o452');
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

**The rule.** Each extra group is one more list to scan, so latency grows roughly in proportion to nprobe. The nearest groups hold most of the true neighbors, so each extra group adds less recall than the one before. Changing nprobe needs no rebuild. So nprobe is the runtime dial between recall and latency. It is also the load-shedding knob: under heavy load, lowering nprobe keeps latency inside the budget at a cost in recall.

Raising nlist does the opposite trade. Each group gets smaller, so each opened group costs less to scan. But the true neighbors are then spread over more groups, so the same recall needs a higher nprobe. And nlist decides how the videos were grouped, so changing it means rebuilding the whole index.

FAISS has no default for nlist; it is a required argument. Its default nprobe is 1, which favours speed. At scale the settings give these results:

| Setting | ANN recall | Latency |
|---|---|---|
| nlist = 54k, nprobe = 1 (the default nprobe) | about 30-50% | about 10ms |
| nlist = 1M, nprobe = 10 (production) | 50-70% | about 40ms, inside the 50ms budget |

At nprobe = 1 the recall is far from 0, because the nearest group does hold many true neighbors. But it is well below target, for the reason the figure shows. A user vector rarely sits in the middle of its group. Near a boundary, many of its true neighbors are in the next group, and nprobe = 1 never opens it.

nlist and nprobe decide which videos the index looks at. Compression, if the index uses it, decides how precisely it compares them. Each loses recall separately:

```
nlist and nprobe   decide WHICH videos are compared     -> recall lost by not looking
PQ compression     decides HOW PRECISELY they compare   -> recall lost by approximating
```

**How to set them.** Measure offline first. On a sample of queries, the team measures ANN recall against exact search, and latency on the serving hardware. Then an A/B test confirms the chosen setting end to end. The number of results, 100, barely changes the search time: nprobe and nlist set how many vectors are scanned (See 8.2.2).

> FIXED: An earlier version said that latency and recall both grow roughly in a straight line with nprobe. It also said that the setting is tuned by A/B test. Latency does grow roughly in proportion. Recall grows more slowly with each step, because the nearest groups hold most of the true neighbors. And the setting is measured offline first; the A/B test only confirms it.

> PITFALL: Quoting 50-70% as the recall of retrieval. It is ANN recall, which compares the index with exact search for the same user vector. Retrieval Recall@100 is a different quantity: the share of the videos a user engaged with that reach the candidate list. It includes the model's errors. The two-tower model alone reaches about 50% on average and 70% for warm users (See 4.10.1). The ranges look alike, and one cannot stand in for the other.

**What goes wrong.** Suppose a deploy silently resets nprobe to the default of 1. The index then opens one group per query and misses true neighbors, so recall drops with no error (See 4.11.1). Raising nprobe about 10x on a sample of users tests this one cause: if recall jumps, too few groups were opened. It cannot test the other index faults, because it searches the same stored vectors. The full test reruns exact search over embeddings freshly computed by the current model (See 4.11.2).

> KEY: IVF cuts the catalog into nlist groups when the index is built, and each query opens nprobe of them. Here 1 million groups of about 3,000 videos, and 10 opened groups: 30,000 videos scanned, 1 in every 100,000.

**Same pattern elsewhere.** A RAG system searches passage vectors with the same kind of index. The same two settings apply, and so does the same test: compare exact search with ANN search on a sample of questions (See 4.11.2). Every ANN index trades the share of the catalog it looks at against the share of true neighbors it finds.

#### Check yourself

1. Walk through one query at nlist = 1M and nprobe = 10. How many videos are in each group, how many does the query scan, and what share of the catalog is that? Then say what happens to latency and to ANN recall when nprobe goes to 20.
2. A document search system indexes 50 million passage vectors with nlist = 10,000 and nprobe = 4. How many passages does one query scan? ANN recall is too low, and latency has room. Which setting do you change first, and why that one?
3. The closest group is, by definition, the closest. Why does nprobe = 1 still lose so much recall?

<details><summary>Answers</summary>

1. Each group holds 3 billion / 1 million = 3,000 videos. The query scans 10 x 3,000 = 30,000 videos, which is 1 in every 100,000. At nprobe = 20 it scans 60,000 videos, so the scan takes roughly twice as long. ANN recall rises. But the second 10 groups add less than the first 10, because the nearest groups hold most of the true neighbors. No rebuild is needed.
2. Each group holds 50 million / 10,000 = 5,000 passages, so one query scans 4 x 5,000 = 20,000. Change nprobe first. It needs no rebuild, and it buys recall at a latency cost that grows roughly in proportion: nprobe = 8 scans 40,000 passages. Changing nlist would mean rebuilding the whole index. Measure ANN recall against exact search on a sample of questions, then confirm the choice with an A/B test.
3. A user vector rarely sits in the middle of its group. Near a boundary, many of its true neighbors are in the next group, and nprobe = 1 never opens it. In the figure, the closest group holds only 2 of the 5 true neighbors.

</details>

*Source: core 3.3 (How It Works; IVF_FLAT; What "recall" means in this part; Index Sizing and Parameter Tuning); core 3.1 (Note on the budget); core 3.7 (Diagnosing Low Recall Before Fixing It); core 6.3 (Reduce candidates returned); qa Q59, Q87; review R02 #11, R01 #7.*

### 4.5.3 nlist above the sqrt(N) guidance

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

The centroid step costs about 33x the scan. The scan is counted here at all 64 numbers per video. With compressed PQ codes the scan is cheaper still, so the real gap is larger (See 4.5.4).

<figure class="viz" id="viz-4-5-3-cost">
<div class="ctl"><label for="s453">nlist</label><input type="range" id="s453" min="0" max="10" step="1" value="7"><output id="o453"></output></div>
<svg viewBox="0 0 720 326" role="img" aria-label="Operations per query against nlist on log scales: the centroid step with a flat list rises, the scan at nprobe 1 and at nprobe 10 falls, with the sqrt(N) point and the FAISS guidance band marked"></svg>
<figcaption>Both axes are log scales: each grid step is ten times the one before. The blue line is the centroid step with a flat list of centroids, and the orange lines are the scan. The readouts on the right name each line. Move nlist to 54,772 to see the balance at nprobe 1, and to 1,000,000 for the production setting.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-5-3-cost'),svg=f.querySelector('svg'),r=f.querySelector('#s453'),o=f.querySelector('#o453');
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

**The fix.** Indexes with a large nlist put a second index over the centroids, typically HNSW. HNSW is a graph index: each point links to about 16 near neighbors, and a search follows the links toward the query (See 4.5.4). Over the 1 million centroids it finds the 10 nearest in sub-linear time. Sub-linear means the work grows more slowly than the number of centroids. So the search does not compare the user with all 1 million.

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

*Source: core 3.3 (Index Sizing and Parameter Tuning); qa Q59, Q87; review R02 #11.*

### 4.5.4 Choosing the index type

**The question.** Three ANN index types are standard: IVF_FLAT, IVF_PQ and HNSW. Which one fits 3 billion videos inside a 50ms budget and a memory ceiling of about 40 GB?

IVF_PQ is the only one of the three that fits the memory. It needs about 36 GB, answers in about 40ms, and keeps up to ~70% ANN recall.

> EXAMPLE: The three candidates for 3 billion videos. ANN recall is measured against exact search for the same user vector (See 4.5.2).
>
> | Index | Memory | Latency | ANN recall | Used here |
> |---|---|---|---|---|
> | IVF_FLAT | 768 GB | 50ms | ~90% (exact within the opened groups) | no, too big |
> | IVF_PQ | ~36 GB (24 GB codes + 12 GB ID lists) | 40ms | up to ~70% (50-70% at nlist = 1M, nprobe = 10) | yes |
> | HNSW | ~1.15 TB | 20ms | 90-95% | only if the budget allows |

**IVF_FLAT** is the IVF index of 4.5.2, with every video's 64 numbers stored uncompressed. Each number takes 4 bytes, so a video takes 64 x 4 = 256 bytes, and 3 billion videos take 768 GB. Inside the opened groups the comparisons are exact. So the only loss comes from the groups it does not open, and ANN recall is about 90%.

**IVF_PQ** uses the same groups, and it compresses every vector with product quantization (PQ). PQ takes four steps:

1. PQ splits the 64 numbers into 8 chunks of 8 numbers.
2. For each chunk position, PQ has 256 learned centers: 256 typical patterns of 8 numbers.
3. PQ replaces each chunk with the number of its closest center, a number from 0 to 255. One byte holds 256 different values, so each chunk takes 1 byte.
4. The index stores 8 bytes per video instead of 256, which is 32x smaller. For 3 billion videos that is 24 GB of codes instead of 768 GB.

<figure class="viz" id="viz-4-5-4-pq">
<svg viewBox="0 0 720 242" role="img" aria-label="Product quantization of one vector: 64 numbers in 8 chunks of 8, each chunk replaced by the number of its closest learned center, so 256 bytes become 8 bytes"></svg>
<figcaption>Product quantization of one video vector. The eight code values are made-up examples. Each one is the number of the closest of 256 learned centers for its chunk.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-5-4-pq'),svg=f.querySelector('svg');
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

The system accepts that cost because ranking re-scores the candidates with its own, much richer model (See 5.1.1). A video that the noise lets in by mistake gets a low ranking score and is dropped. The true neighbors that the noise pushes out do not come back. No later stage can add a video that retrieval missed (See 1.3.1). Those are the ~20 points of ANN recall that the system gives up.

**HNSW** is a graph index, a hierarchical small-world graph. It works in two steps:

1. Offline, the build job makes a graph with several levels. Each video is a node, linked to about 16 near neighbors.
2. At query time, the search starts at the top level. At each step it moves to the linked node closest to the query, and it works down the levels to the bottom one.

HNSW is very fast (~20ms) with high recall (90-95%), and it does not compress anything. But the links are stored on top of the uncompressed vectors. FAISS gives each node 2 x 16 = 32 links at the bottom level, at 4 bytes each. So the links take about 384 GB. With the 768 GB of vectors, the total is about 1.15 TB.

<figure class="viz" id="viz-4-5-4-types">
<svg viewBox="0 0 720 212" role="img" aria-label="Memory of IVF_FLAT, IVF_PQ and HNSW for 3 billion videos on a log scale, against a 40 GB ceiling, with latency and ANN recall for each"></svg>
<figcaption>Memory for 3 billion videos on a log scale, where each axis step is ten times the one before. Only IVF_PQ is left of the ~40 GB ceiling. Latency and ANN recall are on the right.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-5-4-types'),svg=f.querySelector('svg');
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

*Source: core 3.3 (Algorithm Selection; How Each Algorithm Works; Selection Framework; What "recall" means in this part); qa Q60; review R02 #11.*

### 4.5.5 Index sizing and memory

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
3. The PQ codes take 8 bytes per video, so 3B x 8 = 24 GB (See 4.5.4).
4. The total is about 36 GB. Per video that is 12 bytes, 8 for the code and 4 for the ID, plus the 256 MB of centroids shared by all.

<figure class="viz" id="viz-4-5-5-bytes">
<svg viewBox="0 0 720 222" role="img" aria-label="The 36 GB IVF_PQ index as a stacked bar of centroids, ID lists and PQ codes against a 40 GB ceiling, and bytes per video for the index and for the uncompressed vector"></svg>
<figcaption>Top: where the 36 GB goes. The PQ codes are two thirds of it, and the centroids are too thin to see. Bottom: bytes per video on one scale, 12 bytes against 256.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-5-5-bytes'),svg=f.querySelector('svg');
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

**The cost.** About 36 GB fits on one machine. But a machine with 48-64 GB of RAM costs roughly $200-400 a month on demand, not $50. The index is held in memory and rebuilt with every retrain (See 8.3.2).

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

*Source: core 3.3 (Index Sizing and Parameter Tuning; Algorithm Selection); core 6.5 (What to Cache: FAISS Index); qa Q59, Q60.*

### 4.5.6 Recompute vs retrain, and the index rebuild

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

A new upload works the same way. The video tower runs on the video's text, category and creator, and the index adds the new vector. The vector is weak, because the video's ID input has not been trained yet (See 4.8.2). But it can be retrieved at once.

Recomputing is not enough in four cases:

1. **A trend links unrelated categories.** Last month cooking viewers did not watch gardening, and now they do. The weights were learned when the two were unrelated. So the same tower gives the same answer, and only training can learn the new link.
2. **A new video collects its first 100 or more interactions.** They show who liked it. That information enters the video's ID embedding only through training. Recomputing reuses the untrained ID part.
3. **Seasonal drift.** Users who preferred action videos in early August prefer educational videos at the end of August, when school starts. The inputs look the same, and what they predict has changed.
4. **Click-only drift toward clickbait.** The fix is a retrain on complete labels (See 4.5.7).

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

<figure class="viz" id="viz-4-5-6-space">
<div class="ctl"><button type="button" id="b456a">Before the retrain</button><button type="button" id="b456b">Retrain, keep the old index</button><button type="button" id="b456c">Retrain and rebuild the index</button></div>
<svg viewBox="0 0 720 230" role="img" aria-label="A cooking fan's query position and the video positions stored in the index, before a retrain, after a retrain with the old index kept, and after a retrain with the index rebuilt"></svg>
<figcaption>Positions on one line stand in for the 64 numbers, and the values are an illustration. Press the middle button: the query moves to the new space, the index does not, and the search returns sports.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-5-6-space'),svg=f.querySelector('svg');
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

**The same rule for partial updates.** A design may re-embed a few videos every hour, for example the ones whose view counts or prices changed. That job must use the weights that built the current index. Otherwise the replaced vectors sit in a different space from the rest of the index. Those videos then get wrong neighbors, with no error. In this system the video tower reads only the video ID and content. So hourly counts reach retrieval through the popularity source instead (See 8.3.3).

> WEAK: These two are easy to confuse: a tower's input and its output. A video's content features, such as its title, category and thumbnail encoding, are inputs. They are set once, at upload, and never change. The video's embedding is the output. It changes at every retrain, every 6-12 hours, because the weights change. The test: does this thing change when the weights change? The embedding does, and the title does not.

> KEY: Recompute when the inputs changed. Retrain when what they predict changed. A retrain moves all 3 billion vectors, so the new weights, the re-embedded videos and the rebuilt index always ship together.

**What goes wrong.** A team retrains and keeps last week's index to save time. The new user vectors are in the new space, and the stored video vectors are in the old one. The nearest neighbors are the wrong videos, recall collapses, and nothing raises an error. After a rebuild, checking that serving points at the new index is part of the debugging order (See 4.11.1).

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

*Source: core 3.3 (Recompute vs Retrain; FAISS Rebuild Frequency and Model Retraining Coupling; Troubleshooting); core 3.2 (Why New Items Get Weak Embeddings); core 6.5 (Refresh Cadence by Input); core 7.2 (The Stages Are Coupled Through Data); review R01 #3, R01 #4, R02 #12; weakness 03 (item content features vs item embedding).*

### 4.5.7 Retraining cadence for retrieval

**The question.** How often does retrieval retrain, and what limits how often it can?

Retrieval retrains online every 6-12 hours on fresh clicks, and offline every week on complete labels. Every retrain ships with a re-embed of the catalog and an index rebuild, which take about 1 hour. One cycle, from data cutoff to serving, takes about 3 hours. The 6-12 hour cadence is a choice above that minimum.

> EXAMPLE: One online run in the production timeline.
>
> | Time | Step |
> |---|---|
> | 12:00 | the batch of interactions from 6:00 to 12:00 is collected |
> | 13:00 | the trainer retrains the two-tower model (1 hour of training) |
> | 14:00 | the index job re-embeds the catalog and rebuilds the FAISS index (1 hour) |
> | 15:00 | the new weights, the new video vectors and the new index are deployed together |
> | 18:00 | the next run starts, 6 hours later |

Follow the run step by step:

1. At 12:00 the pipeline closes the 6-hour batch. The online run trains on click labels only, because watch time and engagement are not final yet (See 4.2.1).
2. At 13:00 the trainer retrains the two-tower model on the batch, which takes 1 hour.
3. At 14:00 the index job runs the new video tower on all 3 billion videos. It rebuilds the index from the new vectors, which takes about 1 hour.
4. At 15:00 the new weights, the re-embedded videos and the rebuilt index go live together. Until then, serving uses the previous set. The rebuild runs in the background, so no request waits on it.

From the data cutoff at 12:00 to serving at 15:00 takes about 3 hours. The next batch closes at 18:00. So in this timeline, 3 of every 6 hours pass between a deploy and the next data cutoff.

<figure class="viz" id="viz-4-5-7-cadence">
<div class="ctl"><label for="s457">Retrain every</label><input type="range" id="s457" min="3" max="12" step="1" value="6"><output id="o457"></output></div>
<svg viewBox="0 0 720 300" role="img" aria-label="The production timeline of one online run from 12:00 to 15:00, and the runs across one day at the chosen retraining cadence"></svg>
<figcaption>Top: one online run in the production timeline. Bottom: the runs across one day at the chosen cadence. Each blue block is one run, from data cutoff to serving. One run takes about 3 hours, which is the minimum cycle. The 6-12 hour cadence is a choice above it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-5-7-cadence'),svg=f.querySelector('svg'),r=f.querySelector('#s457'),o=f.querySelector('#o457');
const CY=3,T=h=>40+(h-6)*640/13,D=h=>40+h*640/24;
let top=`<text x="8" y="18" fill="var(--ink)" font-size="14" font-weight="700">One online run</text>
<path d="M${T(12)} 40 V34 H${T(15)} V40" fill="none" stroke="var(--c1)" stroke-width="2"/><text x="${T(13.5)}" y="28" text-anchor="middle" fill="var(--c1)" font-size="13">about 3 hours: data cutoff to serving</text>
<rect x="${T(6)}" y="44" width="${T(12)-T(6)}" height="18" rx="3" fill="var(--soft)" stroke="var(--line)"/><text x="${T(9)}" y="57" text-anchor="middle" fill="var(--ink)" font-size="13">6-hour batch of interactions, 6:00 to 12:00</text>
<rect x="${T(12)}" y="44" width="${T(15)-T(12)}" height="18" rx="3" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/>
<line x1="${T(6)}" y1="70" x2="${T(19)}" y2="70" stroke="var(--mute)"/>`;
[6,9,12,15,18].forEach(h=>{top+=`<line x1="${T(h)}" y1="66" x2="${T(h)}" y2="74" stroke="var(--mute)"/><text x="${T(h)}" y="88" text-anchor="middle" fill="var(--mute)" font-size="13">${h}:00</text>`});
[[12,'batch closes',106],[13,'retrain (1 h)',124],[14,'rebuild (1 h)',106],[15,'deploy',124],[18,'next run',106]].forEach(e=>{top+=`<circle cx="${T(e[0])}" cy="70" r="4" fill="var(--c2)"/><text x="${T(e[0])}" y="${e[2]}" text-anchor="middle" fill="var(--ink)" font-size="13">${e[1]}</text>`});
top+=`<path d="M${T(12)} 132 V138 H${T(18)} V132" fill="none" stroke="var(--mute)"/><text x="${T(15)}" y="154" text-anchor="middle" fill="var(--mute)" font-size="13">6 hours between runs in this timeline</text>
<line x1="0" y1="166" x2="720" y2="166" stroke="var(--line)"/>`;
const draw=()=>{const N=+r.value,per=24/N,ps=Number.isInteger(per)?String(per):per.toFixed(1),gap=N-CY;
o.textContent=N+' hours';
let h=top+`<text x="8" y="190" fill="var(--ink)" font-size="14" font-weight="700">Retrain every ${N} hours: ${ps} runs a day</text>
<line x1="40" y1="232" x2="680" y2="232" stroke="var(--mute)"/>`;
for(let t=0;t<24;t+=N){const e=Math.min(t+CY,24);h+=`<rect x="${D(t).toFixed(1)}" y="206" width="${(D(e)-D(t)-1).toFixed(1)}" height="22" rx="3" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/><line x1="${D(t).toFixed(1)}" y1="202" x2="${D(t).toFixed(1)}" y2="236" stroke="var(--c2)" stroke-width="2"/>`}
[0,6,12,18,24].forEach(t=>{h+=`<text x="${D(t)}" y="250" text-anchor="middle" fill="var(--mute)" font-size="13">${t}:00</text>`});
const l2=gap===0?'The next data cutoff comes as the previous run is deployed. This is the minimum.':`Then ${gap} hour${gap>1?'s pass':' passes'} before the next data cutoff. ${N>=6?'Inside':'Below'} the production range of 6-12 hours.`;
h+=`<text x="8" y="274" fill="var(--ink)" font-size="13">Each run takes about 3 hours from data cutoff to serving.</text><text x="8" y="294" fill="var(--ink)" font-size="13">${l2}</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

> FIXED: R02 #10 said that the index rebuild, not the training, "sets the 6-hour floor" for retrieval retraining. A 1-hour rebuild does not by itself force 6 hours. In the timeline above, training takes 1 hour and the rebuild takes 1 hour. One cycle takes about 3 hours from data cutoff to serving. The rebuild adds to every cycle, and the 6-12 hour cadence is a choice above that minimum.

So what sets 6-12 hours? It is a choice. Frequent runs keep the model fresh on new trends, such as a video that goes viral. Each run also costs a full training run, a re-embed of 3 billion videos, and a rebuild. And online runs on fresh clicks carry a risk of fitting noise (See 8.5.1).

**Online and offline runs fix different problems.** The online run fixes staleness: the world has moved since the last run. The offline run fixes incompleteness: the online run sees only one of the three signals.

| | Online retrain | Offline retrain |
|---|---|---|
| How often | every 6-12 hours | weekly |
| Labels | clicks only | click, watch>30s and engagement, after waiting about 24 hours |
| Fixes | staleness: viral videos, new trends | incompleteness: all three signals, and drift |
| Costs | drifts toward clickbait | misses everything between runs |
| Index | rebuilt with every run | rebuilt with every run |

Neither run fixes the other's problem, so both run. Online alone drifts toward clickbait, because nothing in click labels records that people left. Offline alone cannot see a video that went viral on Tuesday until the next weekly run.

> PITFALL: Running the online retrain more often to stop clickbait drift. The drift comes from training on click labels only, and staleness does not cause it. So more frequent runs on the same incomplete labels drift faster. The fix is the weekly run on complete labels. Between runs, watch time is the alarm: clicks rising while watch time per click falls (See 3.2.6).

"Online training" here means a frequent batch job. The model is not updated on every event, and no request waits on it (See 3.2.5). Ranking retrains weekly, and re-ranking changes only its configuration (See 8.5.1).

**What goes wrong.** Three failures, one for each part of the schedule:

- A retrain that ships without its rebuild serves new user vectors against an old index, and returns wrong neighbors with no error (See 4.5.6).
- Online runs alone drift toward clickbait. After each online run, the monitoring job measures watch time per click on a held-out set. It raises an alarm if watch time per click drops by more than 2% (See 3.2.6).
- Offline runs alone miss trends between the weekly runs.

**Same pattern elsewhere.** An online store sees clicks within seconds, but purchases and returns take 2 to 14 days to settle. It runs a frequent retrain on clicks for freshness, and an infrequent one on purchases net of returns once those labels settle. The alarm between runs is clicks rising while purchases fall or returns rise. The rule holds wherever labels arrive at different speeds. A fast run on the fast label buys freshness. A slow run on the complete label corrects its drift.

#### Check yourself

1. Walk through one online run from 12:00 to 15:00. What runs at each step? Why can the new user tower not go live at 14:00?
2. A news app's two-tower model sees clicks at once, while "read to the end" and "shared" arrive hours later. It retrains every 6 hours on clicks. What does that run fix, what does it not fix, and what would you add?
3. A teammate proposes retraining retrieval every hour to stop clickbait drift. Does that work? What is the shortest cycle this pipeline allows?

<details><summary>Answers</summary>

1. At 12:00 the 6-hour batch closes. From 13:00 the trainer retrains the model for 1 hour. From 14:00 the index job re-embeds all 3 billion videos with the new video tower. It rebuilds the index, for about 1 hour. At 15:00 the new weights, vectors and index go live together. At 14:00 the index still holds the old vectors. So a new user tower would search the old space and return wrong neighbors, with no error.
2. The 6-hour run fixes staleness: it picks up new stories and trends quickly. It does not fix incompleteness, because it trains on clicks only. So it can drift toward headlines that get clicks and are not read. Add an infrequent run on the complete labels, once "read to the end" and "shared" have settled. Between runs, alarm on clicks rising while reading to the end falls.
3. It does not work. The drift comes from click-only labels, so hourly runs on the same labels drift faster. The weekly run on complete labels corrects it. And one cycle takes about 3 hours from data cutoff to serving: training, then the re-embed and rebuild, then the deploy. That cycle is the minimum, and the 6-12 hour cadence is a choice above it.

</details>

*Source: core 3.3 (FAISS Rebuild Frequency and Model Retraining Coupling); core 2.4 (Feedback Delay and Online Training; Which Metric Is the Clickbait Canary?); core 3.4 (Type 4: TTNN); core 6.5 (What to Cache: FAISS Index); core 6.6 (Retraining Schedule); qa Q51; review R02 #10, R02 #12, R01 #2.*

#### What to remember

- Retrieval L2-normalizes every vector, the videos offline and the user per request, so a plain dot product equals cosine. Direction carries the preference. L2 puts two users with the same taste 0.374 apart at 2x and 1.50 apart at 5x, while cosine says 1.0.
- IVF cuts the catalog into nlist groups with k-means, and each query opens nprobe of them. Here nlist = 1M (about 3,000 videos per group) and nprobe = 10 (30,000 videos scanned, 1 in every 100,000).
- Raising nprobe costs latency roughly in proportion and buys ANN recall more slowly with each step, with no rebuild. Changing nlist needs a rebuild. Both are measured offline first, then confirmed by A/B test.
- nlist = 1M is above the FAISS guidance of 4-16 x sqrt(N), about 220k-880k. With a flat list of centroids, the centroid step (64M operations) costs about 33x the scan (1.92M). So the centroids get their own HNSW index.
- IVF_PQ is the production index: about 36 GB (24 GB of codes + 12 GB of ID lists), 40ms, up to ~70% ANN recall. IVF_FLAT needs 768 GB and HNSW about 1.15 TB.
- ANN recall is the share of the exact-search top 100 that the index returns, 50-70% here. Retrieval Recall@100 is a different quantity, because it includes the model's errors.
- Recompute when the inputs changed; retrain when what they predict changed. Every retrain moves all 3 billion vectors, so the re-embed and the index rebuild ship with it.
- Retrieval retrains online every 6-12 hours on clicks and offline weekly on complete labels. One cycle takes about 3 hours, and the 6-12 hour cadence is a choice above that minimum.
