# A8 Deployment and operations

A trained model must still answer every request in time, reach users safely, and stay fresh. This section explains how the system meets its 300ms latency budget, releases and rolls back a model, retrains each stage, and stays healthy in production.

**How this section fits.** A1 set the 300ms budget and split it across the three stages (See A1.2.3). A4 to A6 built the stages: retrieval with its ANN index, the DCNv2 ranker, and MMR re-ranking (See A4, A5 and A6). A7 showed how a new model is judged, offline and in an A/B test (See A7). This section answers one question: how does that system run in production? Modules A8.1 to A8.3 cover time: where the 300ms go, which savings are worth taking, and what can be cached. Modules A8.4 to A8.6 cover change: releasing a model, retraining each stage, and the training infrastructure. Modules A8.7 to A8.9 cover health: monitoring, fallbacks when a component fails, and cost. A9 then looks at the system as a whole, including how one stage limits another (See A9).

## A8.1 The request path and the latency budget

A1 split the 300ms request across the three stages (See A1.2.3). This module follows one request through the services it touches, and shows where each millisecond goes. It opens the section, because every later module trades against this budget: a faster model, a cache, a release check. Topic A8.1.1 traces the request path. Topic A8.1.2 divides the 300ms end-to-end budget. Topic A8.1.3 opens the ranker's 100ms and finds the step worth cutting. Topic A8.1.4 explains why the tail, and not the median, is the number to watch. Topic A8.1.5 asks whether every user gets the same budget.

### A8.1.1 The request path

**The question.** A request arrives holding only a user ID. Which services does it pass through, in which order, and where can it get stuck?

It passes through an API gateway, a ranking service that calls everything else, two kinds of store and three model stages. The example follows one request.

> EXAMPLE: Anna opens the app. Her phone sends one request. It holds her user ID and some context, such as the time and the device.
>
> | Step | Service | What it does | Time |
> |---|---|---|---|
> | 0 | API gateway | checks who Anna is and sends the request to a free server | part of the 50ms network budget |
> | 1 | user store (Redis) | returns Anna's features, looked up by her user ID | about 5ms |
> | 2 | retrieval service | returns about 100 candidate video IDs | 50ms |
> | 3 | filter | drops videos Anna watched, hid or blocked | no separate budget |
> | 4 | item store | returns the features of each candidate | 10ms, inside ranking's 100ms |
> | 5 | ranking model | scores the candidates and keeps the top 50 | the rest of ranking's 100ms |
> | 6 | re-ranking service | selects the 10 videos to serve | 10ms |

The request goes through these steps in order.

1. **The phone sends the request to the API gateway.** The gateway is the entry point for every request. It checks the user's identity (authentication) and sends the request to a free server (load balancing). Its time counts in the 50ms network budget (See A8.1.2).
2. **The ranking service receives the request.** It is a server program, such as a Flask or gRPC server. It calls each other service in turn and builds the answer. A call to another service over the network is an RPC, a remote procedure call.
3. **The user store returns Anna's features.** It is a key-value store (Redis here): it returns the value stored under a key, here her user ID. The value holds her profile, her recent watches and her click rate per category. This takes about 5ms. It comes first, because retrieval needs these features.
4. **The retrieval service returns candidate IDs.** The user tower turns Anna's features into 64 numbers, her embedding. The vector index (FAISS here; Milvus and Vespa are other choices) returns the IDs of videos whose embeddings are near hers. It is an approximate nearest-neighbour (ANN) index over 3 billion video embeddings, held in memory in about 36 GB (See A4.6.5). The other retrieval sources add their IDs, and duplicates are removed (See A4.7.4).
5. **A filter drops videos that must not be shown:** already watched, hidden and blocked. It runs before ranking, so ranking spends no time on them (See A8.3.7).
6. **The item store fills in each candidate's features.** Retrieval returned only IDs. So the ranking service looks up each ID in the item store, a second key-value store. User-video features come with them, such as Anna's click rate on this creator. This is the ranker's 10ms "load features" step (See A8.1.3).
7. **The ranking service builds one batch.** It makes one row per candidate, 100 rows of 300 numbers, with Anna's features repeated on every row. The ranking model scores all rows in one forward pass and keeps the top 50.
8. **The re-ranking service selects the 10 served videos** from the 50 (See A6.2.2).
9. **The ranking service sends the response:** the 10 video IDs plus metadata, such as titles and thumbnails. The phone draws them.

<figure class="viz" id="viz-A8-1-1-path">
<svg viewBox="0 0 720 236" role="img" aria-label="One request: the phone calls the API gateway, which passes it to the ranking service. The ranking service calls six steps in order: user store, retrieval, filter, item store, ranking model and re-ranking, then returns 10 videos to the phone">
<defs><marker id="arr-A8-1-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="6" y="12" width="96" height="50" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="54" y="34" font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700">phone</text>
<text x="54" y="52" font-size="13" fill="var(--mute)" text-anchor="middle">user ID only</text>
<rect x="132" y="12" width="132" height="50" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="198" y="34" font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700">API gateway</text>
<text x="198" y="52" font-size="13" fill="var(--mute)" text-anchor="middle">identity, free server</text>
<rect x="294" y="12" width="420" height="50" rx="8" fill="var(--panel)" stroke="var(--ink)"/>
<text x="504" y="34" font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700">ranking service (Flask or gRPC server)</text>
<text x="504" y="52" font-size="13" fill="var(--mute)" text-anchor="middle">calls steps 1 to 6 in order, then answers</text>
<g stroke="var(--mute)" stroke-width="2" fill="none"><path d="M104 37 H128" marker-end="url(#arr-A8-1-1)"/><path d="M266 37 H290" marker-end="url(#arr-A8-1-1)"/>
<path d="M304 62 V84 H54 V66" marker-end="url(#arr-A8-1-1)"/>
<path d="M504 62 V116"/><path d="M62 116 H652"/></g>
<text x="180" y="78" font-size="13" fill="var(--ink)" text-anchor="middle">10 videos + metadata</text>
<g stroke="var(--mute)" stroke-width="2" fill="none"><path d="M62 116 V146" marker-end="url(#arr-A8-1-1)"/><path d="M180 116 V146" marker-end="url(#arr-A8-1-1)"/><path d="M298 116 V146" marker-end="url(#arr-A8-1-1)"/><path d="M416 116 V146" marker-end="url(#arr-A8-1-1)"/><path d="M534 116 V146" marker-end="url(#arr-A8-1-1)"/><path d="M652 116 V146" marker-end="url(#arr-A8-1-1)"/></g>
<rect x="6" y="150" width="112" height="50" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<rect x="124" y="150" width="112" height="50" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="242" y="150" width="112" height="50" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="360" y="150" width="112" height="50" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<rect x="478" y="150" width="112" height="50" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<rect x="596" y="150" width="112" height="50" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="62" y="171">1 user store</text><text x="180" y="171">2 retrieval</text><text x="298" y="171">3 filter</text><text x="416" y="171">4 item store</text><text x="534" y="171">5 ranking</text><text x="652" y="171">6 re-ranking</text>
</g>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="62" y="190">Redis, 5ms</text><text x="180" y="190">ANN, 50ms</text><text x="298" y="190">no budget</text><text x="416" y="190">sharded, 10ms</text><text x="534" y="190">100 -> 50</text><text x="652" y="190">50 -> 10, 10ms</text>
</g>
<rect x="6" y="216" width="14" height="14" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<text x="28" y="228" font-size="13" fill="var(--ink)">feature hydration: a lookup of features by ID, once for the user and once for the candidates</text>
</svg>
<figcaption>One request. The ranking service calls the six steps from left to right and then answers the phone. The two magenta steps are lookups by ID; every model step waits on one of them.</figcaption>
</figure>

**Feature hydration.** Steps 3 and 6 have a name. A request holds only IDs, and every model needs features. Looking up the features of an ID is called feature hydration. The lookup goes to a feature store: a key-value store that serves the latest feature values online. Hydration happens twice in one request. The user is hydrated before retrieval, in about 5ms. The candidates are hydrated before ranking, in 10ms.

**Why two kinds of store.** The vector index answers "which IDs are near this vector". That is a similarity search. The item store answers "what are the features of this ID". That is an exact lookup by key. Neither can do the other's job, so the request uses both, one after the other.

**Why the item store is split into shards.** Suppose each video has 1 KB of features (an illustrative size). 3 billion videos then need 3 TB, more than one machine's memory. So the store is split into shards, each on its own machine. A hash function turns each video ID into a number that looks random, and that number picks the shard. So the keys spread evenly across the shards.

**The rule.** Every model step in the funnel waits on a feature lookup first. So the lookups belong in the latency plan, with their own budget, and their failures need their own controls.

**What goes wrong.** Each failure of the item store has a control.

| Failure | Why it happens | Control |
|---|---|---|
| the lookups use up ranking's time | 100 lookups one after another, at 1ms each (illustrative), take 100ms. The step's budget is 10ms | one batched request per shard, with all shards asked at the same time |
| the slowest shard sets the time | the shards answer in parallel, and the batch waits for the last answer (See A8.1.4) | hedged requests; a timeout that fills in default values (See A8.2.4) |
| one shard is overloaded | a viral video is a candidate in many requests, and all its reads go to one shard | a local cache of hot videos on each ranking server (See A8.3.4); copies of hot keys |
| a missing feature raises no error | a key that is not found returns a default value, and the model scores it as usual | watch feature coverage per feature (See A8.7.2) |

> KEY: One request reads two kinds of store in series. The vector index finds candidate IDs by similarity. The key-value feature store fills in features by exact ID, once for the user and once for the candidates. Every model step waits on such a lookup.

**Same pattern elsewhere.** An e-commerce search request arrives with a query string and a user ID. Hydration happens twice, as here: the user's features before retrieval, then each retrieved product's features before ranking. The query string is context, like the time and the device. In general, a request carries IDs and every model needs features, so each model step starts with a lookup.

#### Check yourself

1. Walk through the lookups in one request, in order. Why must the user lookup come first?
2. A job site's ranker reads 200 postings per request from a sharded feature store. It reads them one at a time, at 1ms each, and its budget for loading features is 20ms. What happens, and what is the fix? What becomes the next risk?
3. A candidate's key is missing from the item store. What does the ranker see, and how is the problem caught?

<details><summary>Answers</summary>

1. The user store returns the user's features first. It comes first, because the user tower needs them to compute the embedding that the vector index searches with. The vector index then returns candidate IDs, and the filter removes watched, hidden and blocked videos. Then the item store returns each candidate's features, because the ranker needs them. So two lookups by ID happen: about 5ms for the user and 10ms for the candidates.
2. One at a time, 200 lookups take 200 x 1ms = 200ms, ten times the 20ms budget. The fix groups the 200 IDs by shard and sends one batched request to each shard, all at the same time. The step then takes about as long as the slowest shard's answer. So the next risk is one slow shard, which hedged requests or a timeout with default values control.
3. The store returns a default value. The ranker scores the candidate with that default and raises no error, so the error rate does not change. Feature coverage catches it: the share of requests where a feature is present and not the default, tracked per feature (See A8.7.2).

</details>

*Source: core A8.1 (Candidate Preparation: Vector Index, Sharded KV Store and Feature Hydration; Serving Architecture; Feature hydration; Latency budget (100ms total)); core A8.7 (Model Health: feature coverage); review R02 #28, R02 #47.*

### A8.1.2 The 300ms end-to-end budget

**The question.** The user waits at most 300ms. How is that time divided among the steps of a request, and how much is left over?

Nothing computes the 300ms. It is set by user tolerance: the wait users accept before the app feels slow. The system then gives each step a budget, and the budgets must add up to less than 300ms.

> EXAMPLE: The budget of one request.
>
> | Step | Who does it | Job | Budget |
> |---|---|---|---|
> | Retrieval | retrieval service | find 100 candidates | 50ms |
> | Ranking | ranking model | score the 100, forward the top 50 | 100ms |
> | Re-ranking | re-ranking service | select the 10 served from the 50 | 10ms |
> | Network and RPC | the gateway and the links between services | send the request to a free server, carry data between services | 50ms |
> | Rendering | the phone | load the thumbnails and draw the screen | 80ms |
> | Total | | | 290ms of 300ms |

The budget adds up in three steps.

1. The three model stages take 50 + 100 + 10 = 160ms.
2. Network and rendering add 50 + 80 = 130ms. So the planned total is 290ms.
3. 300 - 290 = 10ms is left unallocated. That 10ms is the only margin.

**A budget is a maximum.** Each number is the most time its step may take. It is not the time a typical request takes. The median request takes about 120ms end to end (See A8.1.4). Read as typical times, network and rendering alone would take 130ms, more than that median. Most requests finish every step well under its budget. The slowest requests come close to using every budget at once. So the budgets are written for the slow requests.

**One step over its budget.** The margin is only 10ms, so one slow step can use all of it. Press the buttons to see each case.

<figure class="viz" id="viz-A8-1-2-over">
<div class="ctl"><button type="button" id="b812a">Every step at budget</button><button type="button" id="b812b">Retrieval at 60ms</button><button type="button" id="b812c">Ranking at 150ms</button><button type="button" id="b812d">Network at 100ms</button></div>
<svg viewBox="0 0 720 176" role="img" aria-label="The five step budgets as one stacked bar against the 300ms line. One button at a time pushes one step over its budget and shows the new total"></svg>
<figcaption>The five budgets of one request, end to end. Magenta marks the step that runs over. A step 10ms over its budget uses the whole margin; a step 50ms over pushes the total to 340ms.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A8-1-2-over'),svg=f.querySelector('svg');
const names=['retrieval','ranking','re-ranking','network','rendering'],base=[50,100,10,50,80];
const col=['var(--c1)','var(--c1)','var(--c1)','var(--c3)','var(--c4)'],op=[0.3,0.45,0.2,0.35,0.35];
const S=[{k:-1,v:0,m:'Every step at its budget: 290ms, so 10ms of margin is left.'},
{k:0,v:60,m:'Retrieval at 60ms: the total is 300ms, with no margin left.'},
{k:1,v:150,m:'Ranking at 150ms: the total is 340ms, 40ms past the budget. The alert triggers.'},
{k:3,v:100,m:'Network at 100ms: the total is 340ms, 40ms past the budget. The alert triggers.'}];
const X=v=>20+v*1.9;
const draw=i=>{const s=S[i],t=base.slice();if(s.k>=0)t[s.k]=s.v;const tot=t.reduce((a,b)=>a+b,0);
let x=0,h=`<text x="20" y="22" font-size="15" fill="var(--ink)" font-weight="700">Total: ${tot}ms of the 300ms budget</text>`;
t.forEach((v,j)=>{const x0=X(x),w=v*1.9,o=j===s.k,c=o?'var(--c2)':col[j];
h+=`<rect x="${x0}" y="58" width="${w}" height="40" fill="${c}" fill-opacity="${o?0.4:op[j]}" stroke="${c}"/>`;
let cx=x0+w/2;if(Math.abs(cx-X(300))<35&&x0<X(300))cx=(x0+X(300))/2;
if(w>=70){h+=`<text x="${cx}" y="74" font-size="13" fill="var(--ink)" text-anchor="middle">${names[j]}</text><text x="${cx}" y="91" font-size="13" fill="var(--ink)" text-anchor="middle">${v}</text>`}
else{h+=`<text x="${x0+w/2}" y="51" font-size="13" fill="var(--ink)" text-anchor="middle">${names[j]} ${v}</text>`}
x+=v});
if(tot<300){h+=`<rect x="${X(tot)}" y="58" width="${(300-tot)*1.9}" height="40" fill="none" stroke="var(--mute)" stroke-dasharray="4 3"/><text x="${X(tot)-4}" y="114" font-size="13" fill="var(--mute)" text-anchor="end">${300-tot} spare</text>`}
h+=`<line x1="${X(300)}" y1="40" x2="${X(300)}" y2="104" stroke="var(--ink)" stroke-width="2"/><text x="${X(300)}" y="34" font-size="13" fill="var(--ink)" text-anchor="middle">300ms budget</text>`;
let ax=`<line x1="20" y1="124" x2="${X(350)}" y2="124" stroke="var(--mute)"/>`;
for(let v=0;v<=350;v+=50){ax+=`<line x1="${X(v)}" y1="120" x2="${X(v)}" y2="128" stroke="var(--mute)"/><text x="${X(v)}" y="143" font-size="13" fill="var(--mute)" text-anchor="middle">${v===350?'350 ms':v}</text>`}
svg.innerHTML=h+ax+`<text x="20" y="168" font-size="14" fill="${s.k>=0&&tot>300?'var(--c2)':'var(--ink)'}">${s.m}</text>`};
['b812a','b812b','b812c','b812d'].forEach((id,i)=>f.querySelector('#'+id).addEventListener('click',()=>draw(i)));draw(0)})();
</script>
</figure>

| Step over budget | End-to-end total | Result |
|---|---|---|
| none | 290ms | 10ms margin |
| retrieval at 60ms | 300ms | no margin left |
| ranking at 150ms | 340ms | the alert triggers, and users notice |
| network at 100ms | 340ms | the alert triggers |

**Why no pre-ranking stage.** Some funnels put a small, fast model between retrieval and ranking, called pre-ranking. It is added when retrieval returns thousands of candidates: 3B -> 5,000 -> 300 -> 50 -> 10. This funnel has none. Retrieval returns only 100, and the DCNv2 ranker scores all 100 inside its 100ms. So the budget has three model stages (See A4.9.1).

> FIXED: Older notes showed 3B -> 100 -> 50 -> 10 as the only funnel. It fits this system because retrieval returns about 100 candidates. When retrieval returns thousands, a pre-ranking stage is added: 3B -> 5,000 -> 300 -> 50 -> 10.

**The rule.** Give every step a budget, and add the budgets up against the 300ms. Here they add up to 290ms. So a step that runs 10ms over its budget uses the whole margin.

**What goes wrong.**

- Reading the model stages alone. They use 160ms, so 140ms looks free. Network and rendering take 130ms of it, so only 10ms is free (See A1.2.3).
- Reading the budgets as typical times. The median request takes 120ms, less than the 130ms budgeted for network and rendering alone. The budgets are maxima for the slow requests.
- Spending the margin in one stage. A ranker at 110ms makes the plan 300ms. Then any other step that runs over its budget pushes the request past 300ms (See A8.1.3).

> KEY: The five budgets add up to 290ms, so only 10ms of the 300ms is spare. Each budget is the most time its step may take. The median request takes far less, about 120ms. The budgets protect the slowest requests, which use close to every budget at once.

#### Check yourself

1. Walk through the budget: the five steps, their sum and the margin. What does the total become when retrieval takes 60ms, and when ranking takes 150ms?
2. An online store's search page has a 200ms budget: retrieval 40ms, ranking 70ms, re-ranking 10ms, network 30ms and rendering 40ms. How much is spare? A new ranker needs 90ms. What happens?
3. A teammate says: "The median request takes 120ms, so the ranker can take 180ms more." What is wrong?

<details><summary>Answers</summary>

1. Retrieval 50ms, ranking 100ms and re-ranking 10ms make 160ms. Network 50ms and rendering 80ms add 130ms, so the total is 290ms and 10ms is spare. Retrieval at 60ms uses those 10ms: the total is 300ms, with no margin. Ranking at 150ms is 50ms over its budget: the total is 340ms, and the alert triggers.
2. 40 + 70 + 10 + 30 + 40 = 190ms, so 10ms is spare. A 90ms ranker is 20ms over its budget. The total becomes 210ms, 10ms past the 200ms budget. So the new ranker must get faster, or another step must give up time.
3. The median describes a typical request. The budgets are set for the slow requests, which use close to every budget at once. The budgets already add up to 290ms. A ranker 180ms longer would push the slow requests to about 290 + 180 = 470ms. Only 10ms is spare.

</details>

*Source: core A8.1 (Latency Budget and Breakdown; Measuring Latency); core A1.3 (Latency Budget and Breakdown); core A4.9 (Adding a Stage: Pre-Ranking); review R02 #8.*

### A8.1.3 The ranker's 100ms budget


**The question.** The ranker has 100ms for each request. Where do those milliseconds go, and which part is worth cutting?

> EXAMPLE: The ranker's plan for one request with 100 candidates. The ranker here means the whole ranking stage, from loading features to returning the order.
>
> | Step | Planned time |
> |---|---|
> | Load features | 10ms |
> | Preprocess | 5ms |
> | Forward pass | 50ms |
> | Score and rank | 20ms |
> | Return | 5ms |
> | Total | 90ms, inside the 100ms budget |

The five steps run in order, because each one needs the output of the one before.

1. **The ranker loads features** for the user and the 100 candidates: 10ms.
2. **Preprocessing** prepares the 100 x 300 input table: 5ms.
3. **The forward pass** runs both paths and the three heads on all 100 candidates: 50ms. Inside it, the cross path takes about 2ms and the deep path about 45ms.
4. **Score and rank** computes the blend score of A5.5.1 for every candidate and sorts the 100: 20ms.
5. **Return** sends the top 50 to re-ranking: 5ms.

<figure class="viz" id="viz-A8-1-3-budget">
<svg viewBox="0 0 720 245" role="img" aria-label="The ranker's planned 90ms as five segments against its 100ms budget and the 120ms alert, and a zoom into the 50ms forward pass split into the cross path at 2ms, the deep path at 45ms and the rest at 3ms">
<text x="8" y="18" font-size="14" fill="var(--ink)" font-weight="700">The ranker's plan inside its 100ms budget</text>
<rect x="110" y="58" width="44" height="34" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/>
<text x="132" y="80" font-size="13" fill="var(--ink)" text-anchor="middle">10</text>
<text x="132" y="52" font-size="13" fill="var(--ink)" text-anchor="middle">load</text>
<rect x="154" y="58" width="22" height="34" fill="var(--c1)" fill-opacity="0.5" stroke="var(--c1)"/>
<text x="165" y="80" font-size="13" fill="var(--ink)" text-anchor="middle">5</text>
<text x="165" y="108" font-size="13" fill="var(--mute)" text-anchor="middle">preprocess</text>
<rect x="176" y="58" width="220" height="34" fill="var(--c2)" fill-opacity="0.35" stroke="var(--c2)"/>
<text x="286" y="80" font-size="13" fill="var(--ink)" text-anchor="middle">50</text>
<text x="286" y="52" font-size="13" fill="var(--ink)" text-anchor="middle">forward pass</text>
<rect x="396" y="58" width="88" height="34" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/>
<text x="440" y="80" font-size="13" fill="var(--ink)" text-anchor="middle">20</text>
<text x="440" y="108" font-size="13" fill="var(--mute)" text-anchor="middle">score and rank</text>
<rect x="484" y="58" width="22" height="34" fill="var(--c1)" fill-opacity="0.5" stroke="var(--c1)"/>
<text x="495" y="80" font-size="13" fill="var(--ink)" text-anchor="middle">5</text>
<text x="495" y="52" font-size="13" fill="var(--ink)" text-anchor="middle">return</text>
<rect x="506" y="58" width="44" height="34" fill="none" stroke="var(--mute)" stroke-dasharray="5 4"/>
<text x="528" y="80" font-size="13" fill="var(--mute)" text-anchor="middle">10</text>
<text x="528" y="108" font-size="13" fill="var(--mute)" text-anchor="middle">spare</text>
<line x1="550" y1="40" x2="550" y2="126" stroke="var(--ink)" stroke-width="2"/>
<text x="550" y="36" font-size="13" fill="var(--ink)" text-anchor="middle">budget 100</text>
<line x1="638" y1="40" x2="638" y2="126" stroke="var(--c2)" stroke-width="2" stroke-dasharray="6 4"/>
<text x="638" y="36" font-size="13" fill="var(--c2)" text-anchor="middle">alert 120</text>
<text x="8" y="80" font-size="14" fill="var(--ink)" font-weight="700">ranker</text>
<line x1="110" y1="122" x2="660" y2="122" stroke="var(--mute)"/>
<line x1="110" y1="118" x2="110" y2="126" stroke="var(--mute)"/>
<text x="110" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">0</text>
<line x1="220" y1="118" x2="220" y2="126" stroke="var(--mute)"/>
<text x="220" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">25</text>
<line x1="330" y1="118" x2="330" y2="126" stroke="var(--mute)"/>
<text x="330" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">50</text>
<line x1="440" y1="118" x2="440" y2="126" stroke="var(--mute)"/>
<text x="440" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">75</text>
<line x1="550" y1="118" x2="550" y2="126" stroke="var(--mute)"/>
<text x="550" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">100</text>
<line x1="660" y1="118" x2="660" y2="126" stroke="var(--mute)"/>
<text x="660" y="140" font-size="13" fill="var(--mute)" text-anchor="middle">125 ms</text>
<text x="8" y="190" font-size="14" fill="var(--ink)" font-weight="700">forward pass</text>
<text x="8" y="207" font-size="13" fill="var(--mute)">zoomed</text>
<rect x="110" y="172" width="22.4" height="34" fill="var(--c1)" fill-opacity="0.6" stroke="var(--c1)"/>
<rect x="132.4" y="172" width="504" height="34" fill="var(--c2)" fill-opacity="0.35" stroke="var(--c2)"/>
<rect x="636.4" y="172" width="33.6" height="34" fill="var(--mute)" fill-opacity="0.25" stroke="var(--mute)"/>
<text x="110" y="166" font-size="13" fill="var(--ink)">cross path 2</text>
<text x="384.4" y="194" font-size="13" fill="var(--ink)" text-anchor="middle">deep path 45</text>
<text x="670" y="166" font-size="13" fill="var(--ink)" text-anchor="end">rest 3</text>
<line x1="110" y1="216" x2="670" y2="216" stroke="var(--mute)"/>
<line x1="110" y1="212" x2="110" y2="220" stroke="var(--mute)"/>
<text x="110" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">0</text>
<line x1="222" y1="212" x2="222" y2="220" stroke="var(--mute)"/>
<text x="222" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">10</text>
<line x1="334" y1="212" x2="334" y2="220" stroke="var(--mute)"/>
<text x="334" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">20</text>
<line x1="446" y1="212" x2="446" y2="220" stroke="var(--mute)"/>
<text x="446" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">30</text>
<line x1="558" y1="212" x2="558" y2="220" stroke="var(--mute)"/>
<text x="558" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">40</text>
<line x1="670" y1="212" x2="670" y2="220" stroke="var(--mute)"/>
<text x="670" y="234" font-size="13" fill="var(--mute)" text-anchor="middle">50 ms</text>
</svg>
<figcaption>Top: the ranking block of the 300ms request (See A1.2.3), split into the ranker's plan: 90ms of its 100ms budget, with the alert at 120ms. Bottom: the 50ms forward pass on a wider scale. The deep path is most of it.</figcaption>
</figure>

The plan leaves 10ms of the budget unused. The deep path alone takes 45ms, half of the plan. The cross path takes about 2ms, so halving it would save about 1ms. So the deep path is the place to cut when the ranker is slow (See A8.2.3).

After loading features (10ms) and the forward pass (50ms), 100 - 10 - 50 = 40ms remain. Preprocessing, scoring and returning use 30ms of them. So the spare time is 10ms, not 40ms.

**The alert.** In production, an alert triggers when the ranker's latency goes above 120ms, which is 20ms past its budget. The ranker is one block of the 300ms request, and A1.2.3 showed the whole request (See A1.2.3). If ranking takes 150ms, the end-to-end total becomes 340ms, past the 300ms budget.

> NOTE: The ranker's 120ms alert and the 120ms end-to-end median are two different numbers. The whole request has a measured p50 of 120ms and a p99 of 280ms. Its alert triggers when p99 goes above 300ms (See A8.1.4).

**The rule.** Plan every step of the ranker inside its 100ms budget, and keep some time spare. The forward pass is half of the budget, and the deep path is most of the forward pass. So latency work starts with the deep path.

**What goes wrong.**

- Letting the ranker grow past its budget. At 150ms, the request takes 340ms end to end (See A1.2.3).
- Reading 100 - 50 - 10 = 40ms as free time. Preprocessing, scoring and returning still need 30ms of it.
- Optimizing the cross path first. It takes about 2ms, so it cannot pay for any real overrun.

#### Check yourself

1. Walk through the ranker's plan. How much of the 100ms is planned, which step is largest, and how much of that step is the deep path?
2. A teammate says: "Loading features takes 10ms and the forward pass 50ms, so scoring can take 40ms." What is wrong?
3. One day the ranker takes 110ms. Has the alert triggered? What does the extra 10ms do to the 290ms plan of the whole request?

<details><summary>Answers</summary>

1. The plan is 10 + 5 + 50 + 20 + 5 = 90ms, so 10ms of the budget is unused. The forward pass is the largest step, at 50ms. Inside it, the deep path takes about 45ms, which is 90% of the forward pass and half of the whole plan. The cross path takes about 2ms.
2. The 40ms is all the time left after those two steps. Preprocessing (5ms), score and rank (20ms) and return (5ms) also come out of it, which is 30ms. So only 10ms is spare.
3. No. The alert triggers above 120ms. But the ranker is 10ms over its 100ms budget. The whole request's plan of 290ms becomes 300ms, so no margin is left under the 300ms budget.

</details>

*Source: core A5.5 (Serving: Predictions to Rankings); core A5.6 (Debugging Deep Network Issues: High Inference Latency); core A8.4 (Production Checklist); core A8.1 (Latency Budget and Breakdown; Measuring Latency); qa Module 4.6 checkpoint (Q7).*

### A8.1.4 Percentiles and the tail

**The question.** The median request takes 120ms, far inside the 300ms budget. Why is the median the wrong number to watch?

The median describes a typical request, and the budget is broken by the slowest ones. So production watches the slow end of the latency distribution, called the tail. It reads the tail through percentiles.

> EXAMPLE: Sort the latencies of 100 requests from fastest to slowest. The 50th is the p50, the median: half of the requests are faster. The 95th is the p95. The 99th is the p99: only 1 request in 100 is slower. Measured in production:
>
> | Percentile | Measured | Goal | What it describes |
> |---|---|---|---|
> | p50 | 120ms | under 150ms | the typical request |
> | p95 | 180ms | under 200ms | the experience of the slower users |
> | p99 | 280ms | at most 300ms, the budget | the usual service level agreement (SLA), a promised limit |
> | p99.9 | 290ms | | the slowest 1 in 1,000, still inside 300ms |

**Why the median is so far below the budgets.** The five step budgets add up to 290ms (See A8.1.2). The median is less than half of that.

1. Each stage usually finishes well under its budget. So the typical request takes 120ms.
2. Now and then a stage runs slow, for example when one shard answers late or a queue forms at peak load. One slow stage makes the whole request slow.
3. The slowest 1% of requests come close to using every budget at once. So p99 is 280ms, close to the 290ms sum.
4. The alert compares p99 with the budget: it triggers when p99 goes above 300ms. At 280ms, 20ms of headroom is left.

**Why the median says little at scale.** About 10M daily users make about 2 requests each, so the system serves about 20M requests a day (See A8.3.1). The slowest 1% is then 200,000 requests a day. The median does not change when those requests get slower. So a chart of p50 shows nothing while 200,000 requests a day get worse.

**Why tails grow with every service.** A request finishes only when every service it touched has finished. So the request is fast only if every service was fast.

> EXAMPLE: A request calls 6 services. Each one is fast on 99% of requests, independently of the others. The chance that all 6 are fast is 0.99 x 0.99 x 0.99 x 0.99 x 0.99 x 0.99 = 0.941. So the request is fast about 94% of the time, and slow about 6% of the time. Each service alone is slow on only 1% of requests. The request is slow almost 6 times as often.

<figure class="viz" id="viz-A8-1-4-compose">
<div class="ctl"><label for="n814">Services per request</label><input type="range" id="n814" min="1" max="12" step="1" value="6"><output id="o814"></output></div>
<svg viewBox="0 0 680 210" role="img" aria-label="The share of slow requests when a request must wait for every one of N services, each fast on 99% of requests"></svg>
<figcaption>Each service is fast on 99% of requests. The request waits for all of them, so its share of slow requests grows with every service added. Compare the magenta bar with the blue bar of one service.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A8-1-4-compose'),svg=f.querySelector('svg'),r=f.querySelector('#n814'),o=f.querySelector('#o814');
const X=v=>150+v*40;
const fmt=v=>v>=1e6?'about '+(v/1e6).toFixed(2)+' million':'about '+(Math.round(v/1000)*1000).toLocaleString('en-US');
const draw=()=>{const n=+r.value,p=Math.pow(0.99,n),s=1-p;o.textContent=n;
let h=`<text x="10" y="20" font-size="14" fill="var(--ink)">A request through ${n} service${n>1?'s':''}, each fast on 99% of requests</text>`;
for(let i=0;i<n;i++){const x=10+i*54;h+=`<rect x="${x}" y="32" width="46" height="30" rx="5" fill="var(--c1)" fill-opacity="0.25" stroke="var(--c1)"/><text x="${x+23}" y="52" font-size="13" fill="var(--ink)" text-anchor="middle">99%</text>`}
h+=`<text x="10" y="103" font-size="14" fill="var(--ink)">slow requests</text><rect x="150" y="86" width="${s*100*40}" height="24" fill="var(--c2)" fill-opacity="0.5" stroke="var(--c2)"/><text x="${X(s*100)+8}" y="103" font-size="14" fill="var(--ink)">${(s*100).toFixed(1)}%</text>`;
h+=`<text x="10" y="139" font-size="14" fill="var(--mute)">one service</text><rect x="150" y="122" width="40" height="24" fill="var(--c1)" fill-opacity="0.4" stroke="var(--c1)"/><text x="198" y="139" font-size="14" fill="var(--ink)">1.0%</text>`;
h+=`<line x1="150" y1="158" x2="${X(12)}" y2="158" stroke="var(--mute)"/>`;
for(let v=0;v<=12;v+=2){h+=`<line x1="${X(v)}" y1="154" x2="${X(v)}" y2="162" stroke="var(--mute)"/><text x="${X(v)}" y="177" font-size="13" fill="var(--mute)" text-anchor="middle">${v}%</text>`}
h+=`<text x="10" y="202" font-size="14" fill="var(--ink)">Request fast ${(p*100).toFixed(1)}% of the time. Of 20M requests a day, ${fmt(s*20e6)} are slow.</text>`;
svg.innerHTML=h};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

So every service can improve its own p99 while the request gets worse. Splitting one service into several shows this. Each new service can be faster than the part it replaced. But the request now waits for all of them.

**Splitting a service has two costs.** Serialization means turning data into bytes to send over the network, and back.

| Effect | Cause | Result |
|---|---|---|
| tail effect | more p99s multiply together | slow requests become more common |
| median effect | each new boundary adds a network hop plus serialization | every request gets slower by a fixed amount |

Six services in a chain have five boundaries. Every request pays all five, fast or slow. So six fast services with five hops can be slower than one slower service with none.

**Latency depends on load.** Latency is a property of the system under load, and the code alone does not set it. Near saturation, requests wait for resources instead of using them, so latency rises faster than load. A system comfortable at 60% utilization can fail at 85%. Here is an example with a GPU ranking server that handles 200 requests per second (See A8.2.1).

1. 300 requests per second arrive (an illustrative spike).
2. The server finishes 200 per second, so its queue grows by 100 requests every second.
3. After 1 second, a new request waits 100 / 200 = 0.5 seconds before its forward pass starts.
4. 0.5 seconds is longer than the whole 300ms budget. So nearly every request now misses the budget.

So latency problems appear suddenly. They follow traffic, and they do not follow deploys.

**The rule.** Watch p99 against the budget, with p50 and p95 beside it. Count the services a request touches, because each one multiplies the tail. Read latency at peak traffic, because near saturation latency rises faster than load.

**What goes wrong.**

- Watching the median. p50 can stay at 120ms while p99 goes past 300ms. Then at least 1% of requests, 200,000 a day, break the budget, and the p50 chart does not change.
- Judging each service by its own p99. Six services at 99% each give a request that is fast only 94% of the time.
- Splitting a service to make it faster. Each part can be faster while the request gets slower.
- Measuring latency on a quiet system. A system fine at 60% utilization can fail at 85%.

> KEY: A request is fast only when every service it touches is fast. So tails multiply: six services, each fast 99% of the time, give a request that is fast about 94% of the time. Watch p99 against the 300ms budget. Here p99 is 280ms, so 20ms of headroom is left.

#### Check yourself

1. Walk through why the median is 120ms while p99 is 280ms, when the step budgets add up to 290ms. Then walk through why six services at 99% give a request that is fast about 94% of the time.
2. An online store's product page waits for 8 services: price, stock, reviews and five others. Each is fast on 99% of requests. On what share of page loads is at least one service slow? The team then splits the reviews service into three services. What changes?
3. After a change, p50 falls from 120ms to 110ms and p99 rises from 280ms to 310ms. Is the system faster?

<details><summary>Answers</summary>

1. Most requests finish every stage well under its budget, so the median is 120ms. Now and then a stage runs slow, and the slowest 1% come close to using every budget at once. So p99 is 280ms, near the 290ms sum. For six services: the request is fast only if all six are fast, so its chance is 0.99 multiplied six times, 0.941. That is about 94% fast and 6% slow.
2. All 8 are fast with chance 0.99^8 = 0.923, so 7.7% of page loads wait on at least one slow service. After the split the page waits for 10 services: 0.99^10 = 0.904, so 9.6% are slow. The new boundaries also add a network hop and serialization to every request that passes them, fast or slow.
3. Typical requests are faster, and the slow ones are slower. p99 is now above the 300ms budget, so the alert triggers. At least 1% of requests, about 200,000 a day, now break the budget. So the change fails on latency, although the median improved.

</details>

*Source: core A8.1 (Optimizing the Tail, Not the Average; Measuring Latency); core A8.7 (Monitoring Latency); core A8.8 (Traffic Spikes: Backpressure and Load Shedding); core A8.3 (Why Caching Matters: 10M DAU at 2 requests per user); qa Q132.*

### A8.1.5 Latency by user segment

**The question.** Does every user get the same 300ms budget?

No. The budget depends on the user's connection. A slow connection spends more time in the network, and its users accept a longer wait. So the system groups users by connection and sets a budget per group.

> EXAMPLE: Three user segments. A segment is a group of users who share a property, here the kind of connection. Network latency is the time the request and the response spend on that connection.
>
> | Segment | Network latency | Total budget | Network share of the budget |
> |---|---|---|---|
> | Desktop on wifi | about 20ms | 300ms | about 7% |
> | Mobile on 4G | about 100ms, with higher variance | 400ms | 25% |
> | Developing markets on 2G | 300ms or more | 1000ms | 30% or more |

The shares come from one division each: 20 / 300 = 7%, 100 / 400 = 25%, and 300 / 1000 = 30%. The 2G figure has no stated upper end, so its share can be much larger.

<figure class="viz" id="viz-A8-1-5-segments">
<svg viewBox="0 0 720 176" role="img" aria-label="Three bars for wifi, 4G and 2G users, each showing the total budget with the network's share filled: 20 of 300ms, 100 of 400ms, and 300ms or more of 1000ms">
<g font-size="14" fill="var(--ink)" font-weight="700"><text x="8" y="40">wifi</text><text x="8" y="84">4G</text><text x="8" y="128">2G</text></g>
<g fill="none" stroke="var(--mute)" stroke-dasharray="5 4"><rect x="100" y="20" width="180" height="30"/><rect x="100" y="64" width="240" height="30"/><rect x="100" y="108" width="600" height="30"/></g>
<g fill="var(--c3)" fill-opacity="0.45" stroke="var(--c3)"><rect x="100" y="20" width="12" height="30"/><rect x="100" y="64" width="60" height="30"/><rect x="100" y="108" width="180" height="30"/></g>
<path d="M280 123 H330" stroke="var(--c3)" stroke-width="3" stroke-dasharray="6 4"/>
<g font-size="13" fill="var(--ink)">
<text x="120" y="40">network 20 of 300ms</text>
<text x="168" y="84">network 100 of 400ms</text>
<text x="340" y="128">network 300ms or more, of 1000ms</text>
</g>
<line x1="100" y1="150" x2="700" y2="150" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="100" y1="146" x2="100" y2="154"/><line x1="250" y1="146" x2="250" y2="154"/><line x1="400" y1="146" x2="400" y2="154"/><line x1="550" y1="146" x2="550" y2="154"/><line x1="700" y1="146" x2="700" y2="154"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="100" y="170">0</text><text x="250" y="170">250</text><text x="400" y="170">500</text><text x="550" y="170">750</text><text x="680" y="170">1000 ms</text></g>
</svg>
<figcaption>Each dashed outline is one segment's total budget, on one scale. Orange is the time spent on the user's connection. The 2G network has no stated upper end, shown by the dashed extension.</figcaption>
</figure>

The system handles the three segments in three steps.

1. **The serving system assigns each request to a segment** by its connection: desktop on wifi, mobile on 4G, or 2G.
2. **It applies that segment's budget:** 300ms, 400ms or 1000ms.
3. **It picks the models for the segment.** Fast users get the full models. Slow users get lightweight models, for example with fewer embedding dimensions.

**Why the lighter model goes to slow users.** On a slow connection the network can spend most of the budget before any model runs. On 2G it alone takes 300ms or more, the whole desktop budget. When the network has already spent the budget, a fast adequate answer is better than a slow good one (See A8.2.4). A lighter model costs quality, and the cost must be measured. A smaller version of this ranker reached 60ms, but its nDCG fell from 0.72 to 0.68 (See A8.2.3). So fast users, whose network leaves time, keep the full model.

These are planning figures for the whole request. No per-step budget is given for each segment.

**The rule.** Set the latency budget per connection segment, from the users' tolerance and the network's share. Serve lighter models where the network takes most of the budget, and full models where it does not.

**What goes wrong.**

- One 300ms budget for everyone. On 2G the network alone takes 300ms or more, so every 2G request breaks that budget before any model runs. If 2G requests are more than 1% of traffic, p99 stays above 300ms, and the p99 alert never clears.
- One light model for everyone. Desktop users lose quality, although their network leaves time for the full model.
- Ignoring the spread on 4G. Its network latency varies more, so a single average of 100ms understates its slow requests.

> KEY: The budget is set per connection segment: wifi 300ms, 4G 400ms, 2G 1000ms. The network takes about 7%, 25% and 30% or more of it. Slow segments get lightweight models, because a fast adequate answer is better than a slow good one once the network has spent the budget.

#### Check yourself

1. Walk through the three segments: the network latency, the budget, the network's share and the model each one gets. Why does each get that model?
2. A map app serves search results to drivers on 2G in rural areas and to office users on wifi. Which segment gets the smaller model? What does each choice cost?
3. A team uses one 300ms budget for every user and alerts when p99 goes above 300ms. 3% of requests come from 2G users. What happens?

<details><summary>Answers</summary>

1. Wifi: about 20ms of network in a 300ms budget, about 7%. 4G: about 100ms in 400ms, 25%, with a larger spread. 2G: 300ms or more in 1000ms, 30% or more. Wifi users get the full models, because the network leaves time for them. 2G users, and slow mobile users, get lighter models, because the network can spend most of their budget and a fast adequate answer is better than a slow good one.
2. The 2G drivers get the smaller model. It costs some quality, which must be measured offline, as the smaller ranker's nDCG fell from 0.72 to 0.68. The wifi users keep the full model, which costs time they have. One model for both would cost either quality for the office users or the budget for the drivers.
3. On 2G the network alone takes 300ms or more, so nearly all of those 3% of requests exceed 300ms. More than 1% of all requests are then over 300ms, so p99 stays above 300ms all the time. The alert never clears, so a new slowdown in another segment adds no new signal.

</details>

*Source: core A8.1 (Latency for Different User Segments); core A8.2 (At the Tail, Degrade Rather Than Optimize; Trade-off: Speed vs Accuracy).*

#### What to remember

- One request: API gateway, then the ranking service calls the user store (about 5ms), retrieval (50ms), a filter, the item store (10ms), the ranking model and re-ranking (10ms). Feature hydration looks up features by ID twice: for the user before retrieval, for the candidates before ranking.
- The budgets: retrieval 50ms, ranking 100ms, re-ranking 10ms, network 50ms, rendering 80ms. They add up to 290ms, so only 10ms of the 300ms is spare. Each budget is a maximum, not a typical time.
- The ranker's plan for 100 candidates: load features 10ms, preprocess 5ms, forward pass 50ms, score and rank 20ms, return 5ms. The total is 90ms, inside the 100ms budget.
- The forward pass is half of the plan. Inside it, the deep path takes about 45ms and the cross path about 2ms. So latency work starts with the deep path.
- After features and the forward pass, 40ms remain. Preprocessing, scoring and returning need 30ms of it, so only 10ms is spare.
- The ranker's alert triggers above 120ms, and a ranker at 150ms makes the request 340ms. The ranker's 120ms alert and the request's 120ms median are different numbers.
- Measured: p50 120ms, p95 180ms, p99 280ms; the request's alert triggers when p99 goes above 300ms. Six services, each fast 99% of the time, give a request that is fast only about 94% of the time.
- Budgets differ by connection: wifi 300ms, 4G 400ms, 2G 1000ms. Slow connections get lighter models.

## A8.2 Making the system faster

A8.1 showed where the 300ms go. This module asks which savings are worth taking when a stage runs over its budget, and which savings are traps. It comes after A8.1, because a cut is worth something only where the time actually is. Topic A8.2.1 gives the four ways to make any system faster. Topic A8.2.2 covers retrieval. Cutting K there saves almost no time, and it costs recall that no later stage can recover. Topic A8.2.3 covers the ranker: profile first, then shrink or quantize the deep path, and measure quality after every cut. Topic A8.2.4 covers what to drop when a request runs late.

### A8.2.1 The four ways to make anything faster

**The question.** A stage is over its budget. What kinds of fix exist, and what does each kind cost?

Every latency fix is one of four kinds, and each kind has one typical limit. So naming the kind of a proposed fix tells you which cost to measure.

> EXAMPLE: Ranking is 40ms over its budget. Four proposals arrive.
>
> | Proposal | What it does |
> |---|---|
> | (a) quantize the ranker | stores the weights as 8-bit integers instead of 32-bit floats (See A8.2.3) |
> | (b) precompute user embeddings hourly | looks up a stored embedding instead of computing it per request |
> | (c) split ranking across four machines | each machine scores a quarter of the candidates |
> | (d) batch requests on a GPU | scores 10 requests in one forward pass |

The four kinds, each with its limit:

| Kind | How | Limit |
|---|---|---|
| 1. Do it earlier | precompute outside the request path | staleness |
| 2. Do it once for many | cache across requests; batch requests to share a fixed cost | hit rate, and waiting |
| 3. Do less work | approximate: ANN instead of exact search, quantization, smaller embeddings, fewer candidates | accuracy; the trade is explicit and has a price |
| 4. Do it in parallel | split the work into shards and send them out at once | the tail |

<figure class="viz" id="viz-A8-2-1-four">
<svg viewBox="0 0 720 210" role="img" aria-label="Four small diagrams: compute before the request arrives; compute once and serve many requests; replace exact search with a smaller approximate job; split one request across four machines and wait for the slowest">
<defs><marker id="arr-A8-2-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--line)"><line x1="180" y1="8" x2="180" y2="204"/><line x1="360" y1="8" x2="360" y2="204"/><line x1="540" y1="8" x2="540" y2="204"/></g>
<g font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle"><text x="90" y="22">1. Do it earlier</text><text x="270" y="22">2. Once for many</text><text x="450" y="22">3. Do less work</text><text x="630" y="22">4. In parallel</text></g>
<line x1="12" y1="132" x2="168" y2="132" stroke="var(--mute)" stroke-width="2" marker-end="url(#arr-A8-2-1)"/>
<text x="168" y="148" font-size="13" fill="var(--mute)" text-anchor="end">time</text>
<line x1="104" y1="52" x2="104" y2="136" stroke="var(--c2)" stroke-width="2" stroke-dasharray="5 4"/>
<text x="104" y="46" font-size="13" fill="var(--c2)" text-anchor="middle">request</text>
<rect x="12" y="88" width="78" height="28" rx="5" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/><text x="51" y="107" font-size="13" fill="var(--ink)" text-anchor="middle">compute</text>
<rect x="112" y="88" width="56" height="28" rx="5" fill="var(--c4)" fill-opacity="0.3" stroke="var(--c4)"/><text x="140" y="107" font-size="13" fill="var(--ink)" text-anchor="middle">lookup</text>
<rect x="220" y="44" width="100" height="28" rx="5" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/><text x="270" y="63" font-size="13" fill="var(--ink)" text-anchor="middle">compute once</text>
<g stroke="var(--mute)" stroke-width="2" fill="none"><path d="M270 72 L215 110" marker-end="url(#arr-A8-2-1)"/><path d="M270 72 V110" marker-end="url(#arr-A8-2-1)"/><path d="M270 72 L325 110" marker-end="url(#arr-A8-2-1)"/></g>
<g fill="var(--c4)" fill-opacity="0.3" stroke="var(--c4)"><rect x="192" y="114" width="46" height="26" rx="5"/><rect x="247" y="114" width="46" height="26" rx="5"/><rect x="302" y="114" width="46" height="26" rx="5"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="215" y="132">req 1</text><text x="270" y="132">req 2</text><text x="325" y="132">req 3</text></g>
<rect x="374" y="48" width="152" height="30" rx="5" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/><text x="450" y="68" font-size="13" fill="var(--ink)" text-anchor="middle">exact search</text>
<rect x="374" y="100" width="92" height="30" rx="5" fill="var(--c4)" fill-opacity="0.3" stroke="var(--c4)"/><text x="420" y="120" font-size="13" fill="var(--ink)" text-anchor="middle">approximate</text>
<rect x="548" y="78" width="58" height="28" rx="5" fill="var(--soft)" stroke="var(--line)"/><text x="577" y="97" font-size="13" fill="var(--ink)" text-anchor="middle">request</text>
<g stroke="var(--mute)" fill="none"><path d="M606 92 L620 54"/><path d="M606 92 L620 78"/><path d="M606 92 L620 102"/><path d="M606 92 L620 126"/></g>
<g fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"><rect x="620" y="46" width="36" height="16"/><rect x="620" y="70" width="40" height="16"/><rect x="620" y="94" width="34" height="16"/></g>
<rect x="620" y="118" width="84" height="16" fill="var(--c2)" fill-opacity="0.4" stroke="var(--c2)"/>
<line x1="704" y1="40" x2="704" y2="142" stroke="var(--c2)" stroke-width="2" stroke-dasharray="4 3"/>
<text x="630" y="158" font-size="13" fill="var(--mute)" text-anchor="middle">waits for the slowest</text>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="90" y="180">limit</text><text x="270" y="180">limit</text><text x="450" y="180">limit</text><text x="630" y="180">limit</text></g>
<g font-size="14" fill="var(--ink)" text-anchor="middle"><text x="90" y="199">staleness</text><text x="270" y="199">hit rate, and waiting</text><text x="450" y="199">accuracy</text><text x="630" y="199">the tail</text></g>
</svg>
<figcaption>The four kinds of latency fix, each with its limit. In panel 4 one of the four machines is slow (magenta), and the request waits for it.</figcaption>
</figure>

Each proposal belongs to one kind, and the kind names the cost to measure.

1. **(a) is "do less work".** int8 weights make the matrix multiplications faster. Measured on this ranker, the whole ranking step went from 100ms to 75ms, and nDCG went from 0.72 to 0.71 (See A8.2.3). The limit is accuracy, and here it has a number.
2. **(b) is "do it earlier".** A lookup takes 1ms instead of 5ms of compute, so it saves 4ms. The limit is staleness, and it poses two questions. First, can the job refresh faster than the value changes? Second, is a stale value good enough for this decision? An hour-old user embedding misses the last hour. For a user in the middle of a session, that is the most informative hour (See A8.2.2).
3. **(c) is "do it in parallel".** Each machine does a quarter of the work, so the median falls. But the request waits for the slowest of the four machines. Suppose each machine is fast on 99% of requests. All four are then fast on 0.99^4 = 96.1% of them, so 3.9% of requests are slow instead of 1%. The limit is the tail (See A8.1.4).
4. **(d) is "do it once for many".** On a CPU, one request takes 100ms, so one core serves 10 requests per second. A GPU scores a batch of 10 requests in 50ms, so it serves 200 requests per second, 20 times as many. But the first request in a batch waits for the batch to fill. Its latency is the 50ms pass plus that wait, so about 50ms at best. The limit is waiting: batching trades latency for throughput.

The GPU figure "5ms per request" is the 50ms pass divided by the 10 requests. It is a cost per request, and no request waits only 5ms.

> PITFALL: A common reading is that splitting work across machines "trades latency for throughput". That is the batching trade, kind 2. Splitting makes the median faster, because each machine does less. It pays with the tail, because the request waits for the slowest machine. So it buys median latency with tail latency.

**The rule.** Name the kind of every proposed fix. Then measure that kind's limit before accepting the fix.

**What goes wrong.** Each kind fails at its own limit.

- Earlier: the stored value is too stale for the decision. An hourly user embedding misses the user's current session.
- Once for many: the hit rate falls, or requests wait. A cache that restarts empty sends every request to the slow path (See A8.3.5).
- Less work: accuracy drops. A smaller ranker reached 60ms, but its nDCG fell from 0.72 to 0.68, a loss judged too high (See A8.2.3).
- Parallel: the tail grows. Four machines at 99% each make 3.9% of requests slow.

**The same four kinds across this system.** Retrieval's ANN search and int8 weights both do less work. The caches of A8.3 compute earlier or once for many (See A8.3.1). The sharded item store works in parallel (See A8.1.1). So every speed-up in this section has one of the four limits, and that limit is the cost to measure.

#### Check yourself

1. Classify the four proposals (a) to (d). For each, name its limit and give its numbers.
2. A search engine team proposes two changes. (1) Keep the result pages of the 1,000 most common queries after the first request computes them. (2) Split the index across 20 machines that each search one part. Name the kind and the limit of each. With 20 machines that are each fast on 99% of queries, what share of queries waits on a slow machine?
3. A teammate reports: "GPU batching makes each request take 5ms." What is wrong?

<details><summary>Answers</summary>

1. (a) Do less work: 100ms -> 75ms for nDCG 0.72 -> 0.71, so the limit is accuracy. (b) Do it earlier: 4ms saved, a 1ms lookup instead of 5ms of compute. The limit is staleness, because the stored embedding misses the last hour. (c) Do it in parallel: the median falls, and with four machines at 99% each, 3.9% of requests are slow instead of 1%. The limit is the tail. (d) Do it once for many: 200 requests per second per GPU against 10 per CPU core. Each request still waits 50ms plus the time for the batch to fill. The limit is waiting.
2. (1) is "do it once for many", a cache across requests. Its limit is the hit rate: only the common queries hit, and a stored page also gets stale. (2) is "do it in parallel". Its limit is the tail: all 20 are fast with chance 0.99^20 = 0.818, so 18.2% of queries wait on at least one slow machine.
3. 5ms is the GPU time per request: one 50ms pass divided by the 10 requests in the batch. It is a cost, used to count GPUs. Each request waits for the whole 50ms pass, plus the time for its batch to fill.

</details>

*Source: core A8.2 (The Four Ways to Make Anything Faster; Latency Optimization; For Ranking; Trade-off: Speed vs Accuracy); core A8.1 (Optimizing the Tail); qa Q131.*

### A8.2.2 Retrieval optimisations, and why cutting K is the wrong lever

**The question.** Retrieval must get faster. Which savings are real? And why is cutting K, the number of candidates retrieval returns, the wrong one?

> EXAMPLE: Three proposals to make retrieval faster than its 50ms budget.
>
> | Proposal | Kind (See A8.2.1) | Saves | Costs | Decision |
> |---|---|---|---|---|
> | precompute user embeddings hourly | do it earlier | 4ms: a 1ms lookup instead of 5ms of compute | misses the user's last hour | not taken |
> | keep the FAISS index in memory | once for many: a cache | 10ms: no disk reads | the index must fit in memory, about 36 GB | taken: 50ms -> 40ms |
> | return the top 50 instead of the top 100 | do less work | about 0.03ms | recall, permanently | never |

The three proposals end in three different decisions.

1. **Precomputing hourly is not taken.** A stored embedding would save 4ms: a 1ms lookup instead of 5ms of compute. But it would miss the user's last hour, the most informative hour for a user mid-session. So the user tower computes the embedding on every request (See A8.3.2).
2. **Keeping the index in memory is taken.** The server loads the FAISS index into memory when it starts. A search then never reads the disk. That saves 10ms and takes retrieval from 50ms to 40ms. The compressed index takes about 36 GB, so it fits (See A8.3.2).
3. **Cutting K to 50 is never taken.** It saves almost nothing, and its cost is permanent. The rest of this topic shows both halves.

**Why a smaller K saves almost nothing.** The IVF index splits the 3 billion videos into 1 million cells of about 3,000 videos each (See A4.6.2). One query then runs four steps. The counts are this system's cost model at nprobe 10 (See A4.6.3).

1. **An HNSW graph finds the 10 nearest cells.** HNSW is a graph index that reaches near points without comparing against all of them. It visits about 2,000 of the 1 million cell centres, at 64 operations each: about 128,000 operations (an illustrative count).
2. **The index builds distance tables for those cells.** Each video is stored as an 8-byte product-quantization (PQ) code, and a code's distance is read from small tables (See A4.6.4). Building the tables takes at most 10 x 8 x 256 x 8 = 163,840 operations.
3. **The index scans the 30,000 videos in the 10 cells.** Each code needs 8 table lookups: 30,000 x 8 = 240,000 operations.
4. **A heap keeps the best K videos seen so far.** In the worst case each scanned video costs log2(K) steps. At K = 100 that is 30,000 x log2(100) = 199,316 operations.

The total is about 731,156 operations. At an illustrative 1 billion operations per second, that is about 0.73ms, under 1ms.

Only step 4 depends on K. At K = 50 it costs 30,000 x log2(50) = 169,316 operations. The difference is 30,000 operations: about 4% of the total, about 0.03ms. The real difference is smaller still. Most scanned videos fail one comparison against the heap's smallest entry, so they never enter the heap.

The settings that change the index work are nprobe and nlist, because they set how many videos are scanned at all. At nprobe 1 the total is about 0.19M operations, against 0.73M at nprobe 10. A lower nprobe also lowers ANN recall (See A4.6.2). Move both settings below.

<figure class="viz" id="viz-A8-2-2-k">
<div class="ctl"><label for="k822">K</label><input type="range" id="k822" min="0" max="5" step="1" value="2"><output id="ok822"></output><label for="n822">nprobe</label><input type="range" id="n822" min="0" max="4" step="1" value="3"><output id="on822"></output></div>
<svg viewBox="0 0 700 214" role="img" aria-label="The operations of one IVF_PQ query split into four steps, for the chosen K and nprobe, against the production setting of nprobe 10 and K 100"></svg>
<figcaption>The four steps of one query, in operations. K changes only the magenta heap. nprobe changes the tables, the scan and the heap together. The figure counts compute only: a lower nprobe also costs ANN recall, which it does not show.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A8-2-2-k'),svg=f.querySelector('svg'),rk=f.querySelector('#k822'),rn=f.querySelector('#n822'),ok=f.querySelector('#ok822'),on=f.querySelector('#on822');
const Ks=[10,20,50,100,200,300],Ns=[1,2,5,10,20];
const ops=(n,K)=>[128000,n*16384,n*3000*8,n*3000*Math.log2(K)];
const sum=v=>v.reduce((x,y)=>x+y,0),base=sum(ops(10,100)),S=0.00036,X=v=>10+v*S;
const col=['var(--c1)','var(--c3)','var(--c4)','var(--c2)'],lab=['find cells (HNSW)','PQ tables','scan the codes','top-K heap'];
const fmt=v=>Math.round(v).toLocaleString('en-US');
const draw=()=>{const K=Ks[+rk.value],n=Ns[+rn.value];ok.textContent=K;on.textContent=n;
const p=ops(n,K),t=sum(p),d=t-base,same=Math.abs(d)<1;
let h=`<text x="10" y="20" font-size="14" fill="var(--ink)">${fmt(n*3000)} videos scanned. Index compute: ${fmt(t)} operations, ${(t/1e6).toFixed(2)}ms at 1 billion per second.</text>`;
h+=`<text x="10" y="42" font-size="14" fill="${same?'var(--ink)':'var(--c2)'}">${same?'This is the production setting: nprobe 10, K 100.':'Against production (nprobe 10, K 100): '+(d>0?'+':'-')+fmt(Math.abs(d))+' operations, '+(d>0?'+':'-')+(100*Math.abs(d)/base).toFixed(1)+'%, about '+(Math.abs(d)/1e6).toFixed(2)+'ms.'}</text>`;
let x=10;p.forEach((v,i)=>{const w=v*S;h+=`<rect x="${x}" y="58" width="${w}" height="34" fill="${col[i]}" fill-opacity="0.45" stroke="${col[i]}"/>`;x+=w});
h+=`<line x1="${X(base)}" y1="52" x2="${X(base)}" y2="98" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/>`;
h+=`<line x1="10" y1="110" x2="${X(1.5e6)}" y2="110" stroke="var(--mute)"/>`;
[0,0.5e6,1e6,1.5e6].forEach(v=>{h+=`<line x1="${X(v)}" y1="106" x2="${X(v)}" y2="114" stroke="var(--mute)"/><text x="${X(v)}" y="130" font-size="13" fill="var(--mute)" text-anchor="middle">${v===0?'0':(v/1e6).toFixed(1)+'M'}</text>`});
p.forEach((v,i)=>{const cx=10+(i%2)*340,cy=152+Math.floor(i/2)*24;h+=`<rect x="${cx}" y="${cy-12}" width="14" height="14" fill="${col[i]}" fill-opacity="0.45" stroke="${col[i]}"/><text x="${cx+22}" y="${cy}" font-size="13" fill="var(--ink)">${lab[i]}: ${fmt(v)}</text>`});
h+=`<line x1="10" y1="196" x2="34" y2="196" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 4"/><text x="42" y="200" font-size="13" fill="var(--ink)">production total: ${fmt(base)} operations</text>`;
svg.innerHTML=h};
rk.addEventListener('input',draw);rn.addEventListener('input',draw);draw()})();
</script>
</figure>

**Where the 40ms goes.** Retrieval budgets about 30-40ms for the whole vector-search call. The index compute is under 1ms. The rest of the call is the request to the index servers, queueing at peak load and memory reads (See A4.1.2). So fewer operations show up as less latency only in proportion to the compute's share of the call, and that share must be measured on the serving hardware.

**Why the cost is permanent.** A smaller K lowers retrieval recall, and no later stage can recover it. Ranking cannot score a video that retrieval never returned. Re-ranking cannot select it. The pool also gets worse. Ranking used to forward the best 50 of 100 candidates. With K = 50 it forwards all 50, with nothing dropped. A smaller K does save ranking time, because ranking now scores 50 candidates instead of 100. That time falls about in proportion, and the recall loss is its price.

The loss shows up as Recall@K falling offline and as a slow CTR decline online. It is worst for cold users, who depend on a broad candidate list. It never shows up on the latency dashboard. So the change looks free.

> FIXED: An earlier version said that returning 50 instead of 100 saves about 1.6% of the search cost. That counted the scan at 64 multiply-adds per video, the cost of an uncompressed IVF_FLAT index. This index scans 8-byte PQ codes with 8 lookups each, so the share is about 4%, of a compute under 1ms. The earlier comparison "saving 3ms out of 50ms needs a 6% cut" also treated the whole 50ms as index compute.

**The general rule.** Latency savings taken at retrieval are the most expensive kind, because retrieval errors cannot be recovered.

**The cheapest saving to approve is the most expensive one to take.** Two hypothetical proposals, with round numbers, each save 20ms.

| Proposal | Real cost | How the cost appears |
|---|---|---|
| reduce nprobe in the ANN search | lower recall, which no later stage recovers | a recall drop on an offline report nobody reads daily, and a slow CTR decline blamed on seasonality. The saving appears on the latency dashboard at once |
| quantize the ranker, at 1% of nDCG | 1% of nDCG | a stated number in the proposal, which a named person signs off on |

The proposal with the larger real cost shows the smaller visible cost. So a review that weighs stated costs approves changes whose costs are unstated. The retrieval cost must therefore be written into the proposal. The measured quantization of this ranker saved 25ms for nDCG 0.72 -> 0.71 (See A8.2.3).

> WEAK: Two questions are easy to merge here: which saving to take, and which saving is easier to get approved. They have opposite answers. Take the quantization, because a retrieval loss cannot be recovered. The nprobe cut is easier to approve, because its cost is written nowhere. An answer must give both halves.

**What goes wrong.**

- Cutting K to save latency. It saves about 0.03ms of index compute and loses recall for good, most of all for cold users.
- Judging proposals by their stated costs. The nprobe cut wins approval because its cost appears on no dashboard.

**Same pattern elsewhere.** Any funnel has the same asymmetry. An item the cheap first stage drops never reaches a later stage, so the expensive stage cannot repair the miss. In e-commerce search, a product the first stage does not return cannot be ranked or bought. The generic principle: price a saving by the stage it is taken in, because the first stage's losses are permanent.

#### Check yourself

1. Walk through one IVF query at nprobe 10: the four steps and their operation counts. What does K = 50 change, and what does it cost?
2. A job site's matching service must save 20ms. Option A lowers nprobe in the job-retrieval index. Option B quantizes the job ranker at a cost of 1% of nDCG. (1) Which do you take? (2) Which one is easier to get approved? (3) Why is that a problem?
3. A teammate cuts K from 100 to 50 and reports: "No latency change, no errors, so no harm." What changed that the dashboard does not show?

<details><summary>Answers</summary>

1. The HNSW graph finds the 10 nearest cells, about 128,000 operations. The distance tables take 163,840. The scan of 30,000 codes takes 240,000. The top-K heap takes up to 199,316 at K = 100. The total is about 731,156, under 1ms. K = 50 changes only the heap, to 169,316. That saves 30,000 operations, about 4%, about 0.03ms. Its cost is recall: no later stage can score or select a video retrieval did not return.
2. (1) Option B, the quantization. A recall loss at retrieval cannot be recovered later, and the ranker's cost is a measured 1% of nDCG. (2) Option A is easier to approve. Its benefit appears on the latency dashboard at once, and its cost appears only as a recall drop on an offline report and a slow decline in applications. (3) A review that weighs stated costs then approves the change with the larger real cost. So the recall cost must be written into the proposal.
3. Recall@K fell, and ranking now forwards 50 of 50 instead of the best 50 of 100. Online, CTR declines slowly, most for cold users. None of this appears on a latency or error dashboard. It shows up offline in Recall@K, and online as a slow decline that is easy to blame on something else.

</details>

*Source: core A8.2 (Latency Optimization: For Retrieval); core A4.6 (Index Sizing and Parameter Tuning: the cost model); core A4.1 (Latency Breakdown); qa Q87, Q133; weakness 06 (the second half of a two-part question gets dropped); review R02 #47, R02 #48.*

### A8.2.3 Ranking optimisations: profiling, smaller networks, quantization, GPU batching


**The question.** The ranker takes more than its 100ms. Which part do you cut?

Profile first. Profiling means timing each part of the model separately. The deep path takes about 45ms of the 50ms forward pass, and the cross path about 2ms. So the cuts go to the deep path: smaller or fewer layers, and 8-bit integer weights.

> EXAMPLE: A profile of one forward pass over 100 candidates.
>
> | Part | Time |
> |---|---|
> | Cross path | about 2ms |
> | Deep path | about 45ms |
> | The rest | about 3ms |
> | Forward pass | 50ms |

The procedure has four steps.

1. **Profile the two paths.** Here the deep path takes about 45ms and the cross path about 2ms. Halving the cross path would save about 1ms, so the work goes to the deep path.
2. **Shrink the deep path.** Reduce the layer widths, for example 1024 -> 512 and 512 -> 256, or remove a layer.
3. **Quantize.** Store the weights as int8, an 8-bit integer, instead of float32. Each weight then takes 1 byte instead of 4, so the model is 4x smaller. The quoted speedup is 2-4x.
4. **Measure quality after each cut,** on the same offline metric, and stop when the loss is too high.

The deep path today is 300 -> 1024 -> 512 -> 256 -> 128 (See A5.3.7). The table applies the two width cuts of step 2, counting each layer's weights plus its biases.

| Layer | Before: input -> output | Parameters | After: input -> output | Parameters |
|---|---|---|---|---|
| 1 | 300 -> 1024 | 300 x 1024 + 1024 = 308,224 | 300 -> 512 | 300 x 512 + 512 = 154,112 |
| 2 | 1024 -> 512 | 1024 x 512 + 512 = 524,800 | 512 -> 256 | 512 x 256 + 256 = 131,328 |
| 3 | 512 -> 256 | 512 x 256 + 256 = 131,328 | 256 -> 256 | 256 x 256 + 256 = 65,792 |
| 4 | 256 -> 128 | 256 x 128 + 128 = 32,896 | 256 -> 128 | 256 x 128 + 128 = 32,896 |
| Total | | 997,248, about 1M | | 384,128, about 384k |

The output stays 128 numbers. So the concatenation with the cross path still gives 428 numbers, and the heads do not change.

**What the cut can save, as illustrative arithmetic.** About 1M to about 400k parameters is 60% fewer. Suppose the deep path's time scales with its parameters. Then its 45ms falls by at most 60%, to about 18ms. The 90ms plan then takes about 63ms, a 30% cut, and the 50ms forward pass takes about 23ms. The quality cost must be measured. A smaller version of this ranker reached 60ms, and its nDCG fell from 0.72 to 0.68.

> FIXED: An earlier version said this cut gave "63% latency reduction, <0.5% performance loss". The deep path is about 45 of the 90ms plan, so even removing it saves at most half of the plan. The 0.5% had no source, and it conflicts with the measured fall to nDCG 0.68.

**What int8 gave on this ranker.** Measured on this ranker, int8 weights cut latency from 100ms to 75ms. Quality changed little: nDCG went from 0.72 to 0.71. int8 makes the matrix multiplications faster. Loading features, sorting and returning do not change. So the whole ranker gains less than the quoted 2-4x: 100ms to 75ms is 1.33x.

**The rule.** Profile before cutting. Cut the part that holds the time, here the deep path, and measure quality after every cut.

**What goes wrong.**

- Cutting without a profile. Work on the cross path saves at most about 2ms.
- Cutting too far. A smaller version of the ranker reached 60ms. But its nDCG fell from 0.72 to 0.68, a loss judged too high. The quantized version kept 0.71 at 75ms.
- Expecting more than the deep path holds. It is 45 of the 90ms plan, so even removing it entirely saves at most half of the ranker's time.

**Same pattern elsewhere.** Quantization is one case of a general way to make a system faster. The system does less work, and it pays with a small, measured loss of accuracy. Retrieval's approximate nearest-neighbour search is another case of the same trade (See A8.2.1). In general, profile first, then cut where the time is, and price every cut in quality.

#### Check yourself

1. Walk through the latency fix for this ranker: the profile, the cuts, and the check after each cut. Use the numbers of this topic.
2. A product-search ranker spends 8ms in a feature-crossing layer and 70ms in a large MLP per request. It must save 30ms. Where do you look first, and why?
3. A teammate cuts the deep path's parameters by 60% and plans the whole ranker 60% faster, at 90 x 0.4 = 36ms. What is wrong? What is the best plan this cut can give?

<details><summary>Answers</summary>

1. The profile shows the cross path at about 2ms and the deep path at about 45ms of the 50ms forward pass. So the deep path is cut. Cutting the widths 1024 -> 512 and 512 -> 256 takes it from about 997k to about 384k parameters. Quantizing to int8 makes the weights 4x smaller, with a quoted speedup of 2-4x. Measured on this ranker, int8 gave 100ms -> 75ms with nDCG 0.72 -> 0.71. After each cut, quality is measured on the same offline metric. A smaller model that fell to nDCG 0.68 was judged too costly.
2. Look at the MLP first, because it holds 70ms of the time. Even removing the crossing layer entirely saves only 8ms, less than the 30ms needed. So shrink the MLP's widths or layers, or quantize it, and measure quality after each change.
3. The 60% applies only to the deep path, which takes 45 of the 90ms. Even removing it entirely leaves 45ms, so 36ms is impossible from this cut. If the deep path's time scales with its parameters, it falls from 45ms to about 18ms, a saving of about 27ms. The plan becomes about 90 - 27 = 63ms, a 30% cut. Quality must then be measured.

</details>

*Source: core A5.3 (Architecture Design: 300->1024->512->256->128; Debugging Deep Network Issues: High Inference Latency); core A8.1 (the latency budget); core A8.2 (Latency Optimization: For Ranking; Trade-off: Speed vs Accuracy; The Four Ways to Make Anything Faster); qa Module 4.6 checkpoint (Q7).*

### A8.2.4 Degrading at the tail

**The question.** Some requests stay slow after every optimization. What does the system do with them?

It makes them complete with a worse answer, chosen in advance. Past a point a slow request cannot be made fast. It can still be made to return something in time.

> EXAMPLE: One request. Today one index server is slow, and retrieval has not answered at 40ms.
>
> | Time | Ranking service without a fallback | Ranking service with a timeout and a fallback |
> |---|---|---|
> | 0ms | calls retrieval | calls retrieval |
> | 40ms | keeps waiting | stops waiting and takes the cached or popularity list instead |
> | later | an answer far past the budget, or an error page | an answer inside the budget, from a worse list |

Three tools act on slow requests.

1. **Timeout with fallback.** The ranking service waits for retrieval at most 40ms. After that it serves a cached result or the popularity list. A worse answer is better than no answer.
2. **Hedged requests.** The caller sends the same request to two replicas, two copies of the same service, and uses the first answer. One slow replica then delays nothing. The cost is capacity, because each hedged request is done twice.
3. **Load shedding.** Under overload, the system drops the expensive path on purpose. Without it, every request slows down. The system first drops work no user is waiting for, such as background cache refreshes. Then it serves a share of requests from the cached or popularity list instead of the full pipeline.

<figure class="viz" id="viz-A8-2-4-timeout">
<svg viewBox="0 0 720 220" role="img" aria-label="Three timelines of a slow retrieval call: without a timeout the request keeps waiting; with a 40ms timeout the popularity list is served; with a hedged request the faster of two replicas answers">
<defs><marker id="arr-A8-2-4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c1)"/></marker></defs>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="8" y="44">no timeout</text><text x="8" y="104">40ms timeout</text><text x="8" y="164">hedged request</text></g>
<rect x="170" y="28" width="520" height="26" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/>
<path d="M690 41 H712" stroke="var(--c1)" stroke-width="3" marker-end="url(#arr-A8-2-4)"/>
<text x="180" y="46" font-size="13" fill="var(--ink)">retrieval still running; the answer comes late, or an error page</text>
<rect x="170" y="88" width="240" height="26" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/>
<text x="180" y="106" font-size="13" fill="var(--ink)">retrieval</text>
<line x1="410" y1="80" x2="410" y2="122" stroke="var(--c2)" stroke-width="2"/>
<text x="410" y="76" font-size="13" fill="var(--c2)" text-anchor="middle">timeout</text>
<rect x="410" y="88" width="78" height="26" fill="var(--c4)" fill-opacity="0.35" stroke="var(--c4)"/>
<text x="449" y="106" font-size="13" fill="var(--ink)" text-anchor="middle">fallback</text>
<text x="498" y="106" font-size="13" fill="var(--ink)">popularity list served</text>
<rect x="170" y="138" width="450" height="21" fill="none" stroke="var(--c1)" stroke-dasharray="5 4"/>
<text x="180" y="153" font-size="13" fill="var(--mute)">replica A: slow, answer not used</text>
<rect x="170" y="163" width="150" height="21" fill="var(--c4)" fill-opacity="0.35" stroke="var(--c4)"/>
<text x="180" y="178" font-size="13" fill="var(--ink)">replica B</text>
<text x="330" y="178" font-size="13" fill="var(--ink)">first answer, used</text>
<line x1="170" y1="196" x2="710" y2="196" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="170" y1="192" x2="170" y2="200"/><line x1="230" y1="192" x2="230" y2="200"/><line x1="290" y1="192" x2="290" y2="200"/><line x1="350" y1="192" x2="350" y2="200"/><line x1="410" y1="192" x2="410" y2="200"/><line x1="470" y1="192" x2="470" y2="200"/><line x1="530" y1="192" x2="530" y2="200"/><line x1="590" y1="192" x2="590" y2="200"/><line x1="650" y1="192" x2="650" y2="200"/><line x1="710" y1="192" x2="710" y2="200"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="170" y="214">0</text><text x="290" y="214">20</text><text x="410" y="214">40</text><text x="530" y="214">60</text><text x="690" y="214">90 ms</text></g>
</svg>
<figcaption>One slow retrieval call, three ways. The 40ms timeout comes from this system. The replica times in the bottom row are an illustration.</figcaption>
</figure>

**A load-shedding example.** A GPU ranking server handles 200 requests per second (See A8.2.1). Suppose 300 per second arrive (an illustrative spike). Without shedding, the queue grows by 100 requests every second. After 1 second a new request waits 100 / 200 = 0.5 seconds, longer than the whole 300ms budget. So almost no request finishes in time. With shedding, one third of the requests go to the popularity list. The other 200 per second then finish within budget.

**Decide the degraded response in advance.** If nobody decides it, the degraded response is an error page. The choice is a product decision, and it is made before the incident. The fallback for each component is listed in A8.8 (See A8.8.1). A fallback that has never run in a drill can fail when it is needed.

**A fallback list still needs the hard filters.** A cached or popular list was built before the user's latest hides and blocks. So the filter that removes them runs on fallback lists too (See A8.3.7).

**The rule.** Make slow requests complete. Set a timeout on each call, decide each fallback in advance, and shed the expensive path first under overload. The same reasoning gives users on slow connections a lighter model (See A8.1.5). When the network has already spent the budget, a fast adequate answer is better than a slow good one.

**What goes wrong.**

- No fallback decided in advance. The user sees an error page.
- No timeout. The request waits for the slowest call, and one slow index server breaks the budget for every request it touches.
- Hedging every request at peak load. Each hedged request doubles its work. Near saturation latency rises faster than load, so the extra work can make the tail worse (See A8.1.4).
- A fallback list served without the filter. The user sees videos they just hid.

> KEY: Slow requests are made to complete with a worse answer. A 40ms timeout swaps in the popularity list, a hedged request takes the faster of two replicas, and load shedding drops the expensive path under overload. Each degraded response is decided before the incident, or it is an error page.

#### Check yourself

1. Walk through a request where retrieval has not answered at 40ms, first without a fallback and then with one.
2. An online store's product page calls a reviews service that sometimes takes seconds. (1) Which of the three tools apply? (2) What degraded page would you decide on in advance?
3. At peak load, a team turns on hedged requests for every call to the ranker. What happens?

<details><summary>Answers</summary>

1. Without a fallback, the ranking service keeps waiting. The answer arrives far past the budget, or the user gets an error page. With one, the ranking service stops waiting at 40ms and takes the cached or popularity list. The answer comes from a worse list, but it arrives inside the budget, and the filter still removes hidden and blocked videos.
2. (1) A timeout with a fallback, so the page never waits seconds for reviews. Hedged requests, if the slowness comes from single replicas. Load shedding, to drop the reviews call first under overload. (2) A page without reviews, or with cached reviews, chosen before any incident. Otherwise the slow call ends in an error page.
3. Every hedged request is done twice, so the ranker's load roughly doubles on calls that were already near saturation. Near saturation latency rises faster than load. So hedging can make the tail worse, where it was meant to make it better. Hedging uses spare capacity, and at peak load there is none.

</details>

*Source: core A8.2 (At the Tail, Degrade Rather Than Optimize; For Ranking: GPU batching); core A8.8 (Traffic Spikes: Backpressure and Load Shedding; Production Failure Modes); core A8.1 (Optimizing the Tail); qa Q131, Q132; weakness 06 (Module 6.6: fallbacks).*

#### What to remember

- Every latency fix is one of four kinds, each with one limit: do it earlier (staleness), do it once for many (hit rate and waiting), do less work (accuracy), do it in parallel (the tail).
- Keeping the FAISS index in memory saves 10ms (retrieval 50ms -> 40ms). Cutting K from 100 to 50 saves about 4% of an index compute under 1ms, about 0.03ms, and loses recall for good. nprobe and nlist set the index work.
- Profile before cutting. In the ranker's 50ms forward pass, the deep path takes about 45ms and the cross path about 2ms.
- Cutting the deep path's widths (1024 -> 512, 512 -> 256) takes it from about 997k to about 384k parameters. The output stays 128 numbers, so the heads do not change.
- The deep path is 45 of the 90ms plan, so even removing it saves at most half. A 60% cut of its parameters saves about 27ms at best: the plan falls to about 63ms, a 30% cut.
- int8 weights are 4x smaller, with a quoted 2-4x speedup. Measured on this ranker: 100ms -> 75ms (1.33x), with nDCG 0.72 -> 0.71.
- Measure quality after every cut. A smaller version reached 60ms, but its nDCG fell from 0.72 to 0.68, a loss judged too high.
- Slow requests are made to complete with a worse answer: a 40ms timeout with a cached or popularity fallback, hedged requests, load shedding. Decide each degraded response in advance, or it is an error page.

## A8.3 Caching and pre-computation

Which parts of the system can be computed once and reused, and how does caching fail? A8.2 sorted every latency fix into four kinds. This module covers the first two in depth: computing a value before the request arrives, and computing it once for many requests. Both keep a value and reuse it, and a store that does this is a cache. A cache saves time and machines. It also brings two risks: a value that is out of date, and a system sized for a cache that can empty. Topic A8.3.1 gives the one question that decides what to cache. A8.3.2 lists what this system caches and how big each object is. A8.3.3 sets how fresh each input must be, apart from retraining. A8.3.4 arranges caches in three tiers. A8.3.5 and A8.3.6 cover how caching fails and how to watch it. A8.3.7 follows one hidden video through every layer.

### A8.3.1 Why cache, and the rule that sorts everything

**The question.** What does a cache buy, and how do you decide what to put in one?

A cache buys time and machines. One question decides what to cache: does this value go stale faster than you can refresh it?

> EXAMPLE: The compute bill with no cache at all. About 10M daily users make about 2 requests each, so 10M x 2 = 20M requests a day.
>
> | Step per request | Time |
> |---|---|
> | user embedding, computed by the user tower | 5ms |
> | vector-search call | 40ms |
> | ranking | 100ms |
> | total | 145ms, about 150ms |
>
> 20M requests x 150ms = 3 billion ms, about 833 hours of compute per day.

**How much a cache saves.** No savings percentage is given here. A saving depends on the hit rate, the share of reads the cache answers. It also depends on which steps a cache can serve at all. Two of the three steps above are computed per request in this system: the user embedding and the final ranking (See A8.3.2). So any savings figure must come from a measurement on the real hardware and workload (See A8.9.1).

**The sorting question.** Stale means out of date compared with the true value. Ask of each value: does it go stale faster than you can refresh it? Four values from this system show how the answer splits.

| Value | Shared or personal | How fast it changes | Decision |
|---|---|---|---|
| a video's embedding | shared by all users | at each retrain, every 6-12 hours | cache |
| the trending list | shared | every hour | cache |
| the user's current session | personal | at every request | compute per request |
| the final ranked list | personal | at every request | compute per request |

The answers fall into two groups.

1. **Cache what is shared and slow-moving:** item embeddings, metadata, indexes, candidate lists and popularity tables.
2. **Compute what is personal and fast-moving:** the user's current intent and the final ranked list.

So caching works best where personalization matters least. This gives the module's main rule: cache the inputs, compute the ordering. The ordering is what the user judges, so it is computed fresh for every request.

<figure class="viz" id="viz-A8-3-1-sort">
<svg viewBox="0 0 680 290" role="img" aria-label="Values of this system placed by who shares them and how fast they change: shared and slow values are cached, personal and fast values are computed per request">
<rect x="130" y="150" width="250" height="110" fill="var(--c4)" fill-opacity="0.12"/>
<rect x="380" y="40" width="290" height="110" fill="var(--c2)" fill-opacity="0.12"/>
<line x1="130" y1="260" x2="670" y2="260" stroke="var(--mute)"/><line x1="130" y1="40" x2="130" y2="260" stroke="var(--mute)"/>
<line x1="380" y1="40" x2="380" y2="260" stroke="var(--line)" stroke-dasharray="4 4"/><line x1="130" y1="150" x2="670" y2="150" stroke="var(--line)" stroke-dasharray="4 4"/>
<g font-size="13" fill="var(--mute)"><text x="140" y="280">shared by all users</text><text x="660" y="280" text-anchor="end">personal</text>
<text x="122" y="56" text-anchor="end">every</text><text x="122" y="72" text-anchor="end">request</text><text x="122" y="240" text-anchor="end">hours</text><text x="122" y="256" text-anchor="end">or longer</text></g>
<text x="8" y="20" font-size="14" fill="var(--ink)" font-weight="700">How fast the value changes (up) against who shares it (right)</text>
<g font-size="13" font-weight="700"><text x="140" y="172" fill="var(--c4)">cache</text><text x="660" y="62" fill="var(--c2)" text-anchor="end">compute per request</text></g>
<g fill="var(--c4)"><circle cx="150" cy="190" r="5"/><circle cx="150" cy="210" r="5"/><circle cx="150" cy="230" r="5"/><circle cx="150" cy="250" r="5"/></g>
<g font-size="13" fill="var(--ink)"><text x="162" y="195">trending list (hourly)</text><text x="162" y="215">video embeddings, index (6-12 h)</text><text x="162" y="235">item-CF lists (daily)</text><text x="162" y="255">metadata (at upload)</text></g>
<g fill="var(--c2)"><circle cx="420" cy="90" r="5"/><circle cx="420" cy="116" r="5"/></g>
<g font-size="13" fill="var(--ink)"><text x="432" y="95">watch history, current session</text><text x="432" y="121">final ranked list</text></g>
<circle cx="420" cy="222" r="5" fill="var(--c1)"/><text x="432" y="227" font-size="13" fill="var(--ink)">demographics: cached, TTL 1 hour</text>
<text x="255" y="95" font-size="13" fill="var(--mute)" text-anchor="middle">(nothing here)</text>
</svg>
<figcaption>Green: shared and slow-moving, so cached. Magenta: personal and fast-moving, so computed per request. A personal value that changes slowly, such as demographics, can still be cached for an hour.</figcaption>
</figure>

**One object, two speeds.** An object can look safe to cache and still hold one field that changes fast.

> EXAMPLE: A food delivery app caches the list of restaurants that serve one postcode.
>
> | Field | How fast it changes |
> |---|---|
> | which restaurants serve this postcode | rarely: a new one signs up now and then |
> | whether each one is open right now | constantly |
>
> Cached for an hour, the list shows restaurants that closed twenty minutes ago.

So a cached object is only as cacheable as its most volatile field. The fix splits the object: cache the slow-moving set, and check the volatile field live. This is "cache the inputs, compute the ordering" one level down.

**The rule.** For each value, compare how fast it goes stale with how fast it can be refreshed. Cache the shared, slow-moving inputs. Compute the personal, fast-moving ordering per request. Split any object whose fields change at different speeds.

**What goes wrong.**

- Caching the output. A cached final feed stops responding to the user within the session (See A8.3.5).
- Caching an object with one volatile field. The fast field is served stale, as the closed restaurants show.
- Claiming a saving without a measurement. The saving depends on hit rates and on which steps a cache can serve.

> KEY: One question sorts every caching decision: does the value go stale faster than you can refresh it? Shared, slow-moving values are cached. Personal, fast-moving values are computed. So the rule is: cache the inputs, compute the ordering.

**Same pattern elsewhere.** The same question decided which collaborative-filtering methods work at this scale. The methods that work precompute only what stays valid between refreshes, and they compute the rest per request (See A4.2.5). The same question also explains why a CLIP encoder runs once per video at upload while the user embedding runs per request (See A3.5.5). The generic principle: store what stays valid longer than its refresh cycle, and compute the rest when it is needed.

#### Check yourself

1. Walk through the sorting question for a video's embedding, the trending list and the final ranked list. Which are cached, and why?
2. A food delivery app has four values: a restaurant's menu, its current wait time, the list of restaurants that serve a postcode, and one user's personalized ordering of restaurants. (1) Rank them by how long each can safely be cached. (2) Which one bundles two very different speeds of change? (3) What do you do with it?
3. With no cache, how many hours of compute does the system need per day? Why can no fixed savings percentage be quoted for caching?

<details><summary>Answers</summary>

1. A video's embedding is shared by all users and changes only at a retrain, every 6-12 hours, so it is cached. The trending list is shared and changes hourly, and an hourly refresh keeps up with it, so it is cached. The final ranked list is personal and changes at every request, so it goes stale before any refresh. It is computed per request.
2. (1) Menu, then the postcode list, then the wait time, then the personalized ordering. The menu and the postcode list are close, so either order is defensible. The personalized ordering is not cached at all, because a cached one stops responding to the user. (2) The postcode list. It looks safe because it is shared and slow-moving, but whether each restaurant is open changes constantly. (3) Split it: cache which restaurants serve the postcode, and check whether each is open live.
3. 20M requests x about 150ms is 3 billion ms, about 833 hours a day. The saving depends on the hit rates, and on which steps a cache can serve. Here the user embedding and the final ranking are computed per request, so only measurement on the real workload can give a figure.

</details>

*Source: core A8.3 (Why Caching Matters; The Question That Sorts Everything; A Cached Object Is Only As Cacheable As Its Most Volatile Field); core A8.9 (cost figures come from measurement); qa Q139, Q141.*

### A8.3.2 What is cached

**The question.** Which objects does this system keep in a cache? How big is each one, how often is it rebuilt, and what does it save?

Three objects are cached: the FAISS index, the item-CF neighbour lists and the trending list. The user embedding is deliberately left out.

> EXAMPLE: The four candidates for a cache.
>
> | Object | Cached? | Rebuilt | Size | Saves per request |
> |---|---|---|---|---|
> | user embedding | no: computed per request in about 5ms | | 128 GB, if it were stored hourly | would save about 4ms |
> | FAISS index | yes, in memory | every 6-12 hours, with each two-tower retrain | about 36 GB (768 GB uncompressed) | 10ms |
> | item-CF neighbour lists | yes, in a distributed cache (Cassandra) | daily | 120 GB, top 10 per video | 20ms |
> | popularity and trending list | yes, in memory | hourly | about 1 GB | 5ms |

Each row follows from its own arithmetic.

1. **The user embedding is not cached.** The user tower computes it on every request in about 5ms. An hourly table would hold 500M users x 64 numbers x 4 bytes = 128 GB. It would save about 4ms per request, a 1ms lookup instead of 5ms of compute. And it would miss everything the user did in the last hour, which is the most informative hour for a user mid-session. So the system caches the tower's slow-moving inputs instead: demographics and long-term history aggregates. The embedding is then computed fresh from cached inputs. This is "cache the inputs, compute the ordering" applied to the user.
2. **The FAISS index is cached in memory.** Uncompressed, 3B videos x 64 numbers x 4 bytes = 768 GB, too large for memory. IVF_PQ compresses it to about 36 GB: 24 GB of codes at 8 bytes per video, and 12 GB of ID lists at 4 bytes per video (See A4.6.5). The retrieval server loads it at startup and keeps it in GPU memory if one is available. After each retrain the rebuilt index is swapped in together with the new embeddings. Keeping it in memory saves 10ms per request, which takes retrieval from 50ms to 40ms (See A8.2.2).
3. **The item-CF lists sit in a distributed cache.** Item-based CF stores, for each video, the videos most often watched together with it (See A4.2.3). A daily job recomputes these co-watch lists. 100 neighbours per video, at 4 bytes per ID, take 3B x 100 x 4 bytes = 1.2 TB. Keeping only the top 10 takes 120 GB. The lists live in Cassandra, a distributed database spread over many machines. A lookup reads the stored list of one video. This saves 20ms per request.
4. **The trending list sits in memory.** Every hour a job ranks videos by engagement and keeps the top 1M, about 1 GB with their metadata. This saves 5ms per request. Cold users, who have no history yet, get its top 100.

**The pattern.** Every cached object is shared by all users and rebuilt on a schedule. The one personal object, the user embedding, is computed per request from cached inputs.

**The rule.** Cache an object when it is shared, its rebuild schedule keeps up with how fast it changes, and it fits the memory it needs. Shrink it until it fits: compression for the index, a shorter neighbour list for item-CF.

**What goes wrong.**

- Swapping in new embeddings without the rebuilt index, or the reverse. A retrain moves every embedding to a new space, so the old index answers in the wrong space. It returns wrong neighbours, with no error (See A4.6.6).
- Caching the user embedding. It saves 4ms and misses the user's last hour.
- Caching the raw index. At 768 GB it does not fit in memory, so the search would read the disk and lose the 10ms saving.

> KEY: This system caches the FAISS index (about 36 GB, rebuilt every 6-12 hours, saves 10ms), the item-CF lists (120 GB, daily, saves 20ms) and the trending list (about 1 GB, hourly, saves 5ms). It does not cache the user embedding: it computes it per request in about 5ms from cached inputs.

#### Check yourself

1. Walk through why the index is cached and the user embedding is not. Use the sizes and the time saved.
2. An online store has 50M products and 100M users. It considers caching three things: product embeddings of 64 numbers at 4 bytes each, a top-sellers list refreshed hourly, and each user's shopping cart. Which go into a cache? How big are the product embeddings uncompressed?
3. A retrain finishes. The team swaps in the new video embeddings, but keeps the old index for one more hour to save work. What happens?

<details><summary>Answers</summary>

1. The index is shared by all users, changes only at a retrain every 6-12 hours, and fits in memory after compression: 768 GB down to about 36 GB. In memory it saves 10ms per request. The user embedding is personal and changes with every action. Stored hourly it would take 128 GB, save only about 4ms, and miss the user's last hour. So it is computed per request, from cached slow-moving inputs.
2. The product embeddings and the top-sellers list are shared and slow-moving, so they go into a cache. The cart is personal and changes within a session, so it is read live. The product embeddings take 50M x 64 x 4 bytes = 12.8 GB uncompressed.
3. The user tower and the new video embeddings are in the new space, while the old index holds the old vectors. Searches then return wrong neighbours for an hour, and no error appears. The rebuilt index must be swapped in together with the new embeddings.

</details>

*Source: core A8.3 (What to Cache?); core A8.2 (Latency Optimization: For Retrieval); core A4.6 (Index Sizing; Recompute vs Retrain); review R02 #28.*

### A8.3.3 TTLs, invalidation and refresh cadence by input

**The question.** How fresh must each input be? And how does that schedule differ from how often the model retrains?

The two are separate schedules. A retrain changes the model's weights. A refresh changes an input the model reads. So a user gets fresh recommendations from a model trained 6 hours ago, because the user tower reads the user's newest history on every request.

> EXAMPLE: The lifetime of each cache. A TTL (time to live) is how long a cached value is served before it is replaced.
>
> | Cache | TTL | Refreshed |
> |---|---|---|
> | user features | 1 hour | every hour; the user embedding itself is computed per request |
> | FAISS index | 6-12 hours | rebuilt with every two-tower retrain |
> | item-CF scores | 24 hours | every 24 hours |
> | popularity and trending | 1 hour | every hour |

The FAISS index has no free choice of TTL. It must be rebuilt whenever the video embeddings change. A retrain moves every embedding into a new space, so an index built before it returns wrong neighbours (See A4.6.6).

**Replacing a value.** Replacing a cached value with a new one is called invalidation. Here is the hourly popularity cache at 2pm.

1. The popularity job finishes computing new scores at 2pm.
2. The cache loads the new scores next to the old ones.
3. From 2:00pm to 2:01pm the servers keep serving the old scores. They are stale for a minute. Serving a slightly worse answer instead of none is called graceful degradation.
4. At 2:01pm the servers switch to the new scores, and the old ones are deleted.

**Refresh cadence by input.** Each input the models read has its own refresh schedule, set by how fast it changes.

| Input | Refreshed | Read by |
|---|---|---|
| user recent behaviour (watch history, session) | every request | user tower, ranker |
| user embedding | every request, about 5ms | ANN search |
| user static features (demographics) | cached, TTL about 1 hour | user tower, ranker |
| item content features (title, category, encoder output) | once, at upload | item tower |
| item embeddings and the ANN index | every retrain, 6-12 hours; a new video at upload | retrieval |
| item social signals (views, likes, trending) | hourly | ranker features; popularity source |
| item-CF co-watch table | daily | item-CF source |

<figure class="viz" id="viz-A8-3-3-cadence">
<svg viewBox="0 0 720 284" role="img" aria-label="Seven inputs and how often each is refreshed: every request, hourly, every retrain of 6 to 12 hours, daily, or once at upload">
<g stroke="var(--line)"><line x1="290" y1="58" x2="290" y2="246"/><line x1="380" y1="58" x2="380" y2="246"/><line x1="470" y1="58" x2="470" y2="246"/><line x1="560" y1="58" x2="560" y2="246"/><line x1="650" y1="58" x2="650" y2="246"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="290" y="30">every request</text><text x="380" y="30">hourly</text><text x="470" y="30">every retrain</text><text x="560" y="30">daily</text><text x="650" y="30">at upload</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="470" y="47">6-12 hours</text><text x="650" y="47">only once</text></g>
<rect x="4" y="151" width="712" height="52" rx="4" fill="var(--c2)" fill-opacity="0.08" stroke="var(--c2)" stroke-dasharray="4 3"/>
<g font-size="13" fill="var(--ink)"><text x="10" y="81">user recent behaviour</text><text x="10" y="107">user embedding</text><text x="10" y="133">user static features</text><text x="10" y="159" dy="6">item content features</text><text x="10" y="185" dy="6">item embeddings + index</text><text x="10" y="211" dy="6">item social signals</text><text x="10" y="237" dy="6">item-CF co-watch table</text></g>
<g fill="var(--c1)"><circle cx="290" cy="76" r="7"/><circle cx="290" cy="102" r="7"/><circle cx="380" cy="128" r="7"/></g>
<g fill="var(--c3)"><circle cx="650" cy="160" r="7"/><circle cx="470" cy="186" r="7"/><circle cx="380" cy="212" r="7"/><circle cx="560" cy="238" r="7"/></g>
<circle cx="650" cy="186" r="7" fill="none" stroke="var(--c3)" stroke-width="2"/>
<g font-size="13" fill="var(--ink)"><circle cx="16" cy="268" r="6" fill="var(--c1)"/><text x="28" y="273">user input</text><circle cx="126" cy="268" r="6" fill="var(--c3)"/><text x="138" y="273">item input</text><circle cx="238" cy="268" r="6" fill="none" stroke="var(--c3)" stroke-width="2"/><text x="250" y="273">a new video's first embedding</text></g>
</svg>
<figcaption>Each input moves on its own schedule, apart from the retrain. In the magenta band, a video's content features are set once at upload, while its embedding changes at every retrain.</figcaption>
</figure>

**Content features and the embedding change at different times.** A video's title, category and thumbnail encoding never change after upload. Its embedding is the item tower's output, and the tower's weights change at every retrain. So the same title gives a new vector every 6-12 hours, and the index is rebuilt with it.

> WEAK: These two are easy to confuse: an item's content features and its item embedding. The content features are the item tower's input, and they never change after upload. The embedding is the tower's output, and it changes at every retrain, because the weights change. Test: does the value depend on trained weights? If it does, it changes at every retrain.

**Where hourly view counts go.** Here the retrieval item tower reads only the video ID and content (See A4.3.5). So view and like counts reach retrieval through the popularity source, rebuilt hourly. The ranker reads them as features on every request.

Putting counts into the item tower is a valid alternative design. The counts then reach the index only when a video is re-embedded: at the next rebuild, 6-12 hours later. A job can make that sooner. It re-embeds only the videos whose counts changed and replaces their vectors in the index. That job must use the weights that built the current index. Otherwise the new vectors sit in a different space from the rest, and those videos get wrong neighbours, with no error.

**The rule.** Refresh each input as often as it changes, on its own schedule. Rebuild the index whenever the embeddings change. Retrain when what the inputs predict has changed.

**What goes wrong.**

- Keeping an index after the embeddings change. It returns wrong neighbours, with no error.
- Re-embedding a few videos with old weights. Their vectors sit in the old space, so they get wrong neighbours.
- Storing a fast-changing list with the user features. It inherits their 1-hour TTL (See A8.3.7).

> KEY: A retrain changes weights, and a refresh changes inputs. User behaviour and the user embedding refresh every request, social signals hourly, item-CF daily, content features once at upload. Item embeddings and the index change at every retrain, every 6-12 hours, because the weights change.

#### Check yourself

1. A video's title never changes, yet its vector in the ANN index changes every 6-12 hours. Why?
2. An online store's product price changes several times a day, and price is an input to its item tower. When does retrieval see a new price? How could it see it sooner?
3. A team re-embeds products every hour to pick up fresh view counts. A retrain and an index rebuild finished 20 minutes ago, but the hourly job still loads the previous weights. What goes wrong?

<details><summary>Answers</summary>

1. The vector is the item tower's output, and the title is one of its inputs. Each retrain changes the tower's weights, so the same title produces a new vector. The index is rebuilt with the new vectors at every retrain.
2. At the next rebuild after a retrain, because price only reaches the index through re-embedding. Sooner: a job re-embeds the products whose price changed, with the current weights, and replaces their vectors in the index. Or price becomes a ranking feature, which is read on every request.
3. The replaced vectors come from the old weights, so they sit in the old space. The rest of the index and the user tower are in the new space. Those products get wrong neighbours, and nothing reports an error. The hourly job must use the weights that built the current index.

</details>

*Source: core A8.3 (Cache Invalidation Strategy; Refresh Cadence by Input); core A4.6 (Recompute vs Retrain); review R01 #4; weakness 03 (item content features vs item embedding).*

### A8.3.4 Tiered caching

**The question.** A cache can sit in the server's own memory, on other machines across the network, or on disk. How are these combined?

They are combined in three tiers, from small and fast to large and slow. A request checks the fastest tier first and moves to the next tier only on a miss. A hit is a read the tier can answer. A miss is a read it cannot answer.

> EXAMPLE: The three tiers.
>
> | Tier | Where | Size | Latency | Holds | Miss rate | How it is managed |
> |---|---|---|---|---|---|---|
> | 1 | local cache in each server's memory | 1 GB | under 1ms | the most recent 100k videos, the top 1M users | 5-10% | LRU eviction |
> | 2 | distributed cache (Redis or Memcached) | 256 GB | 5-10ms, a network hop | all popular videos, frequent users | 1-2% | consistent hashing over 10 nodes, replicated |
> | 3 | database | 1 TB | 50-100ms, disk reads | all videos and users | 0% | the backup when Tier 2 fails |

Three terms first. LRU (least recently used) eviction means that a full cache removes the entry that was used longest ago. Consistent hashing is a rule that maps each key to one of the nodes, so every server knows where a key lives. Replicated means each entry is kept on more than one node.

A request for one key goes through the tiers in order.

1. **The ranking server checks Tier 1, its own memory.** On a hit it has the value in about 1ms.
2. **On a miss it asks Tier 2 over the network.** On a hit it has the value in about 10ms. It also copies the value into Tier 1.
3. **On a miss there too, it reads Tier 3, the database.** That takes about 100ms. The value is copied into Tier 2 and Tier 1 on the way back.

So the next request for the same key hits Tier 1.

<figure class="viz" id="viz-A8-3-4-tiers">
<svg viewBox="0 40 720 182" role="img" aria-label="A request checks Tier 1 local memory, then Tier 2 Redis, then Tier 3 the database, and a value found in a slower tier is copied into the faster tiers on the way back">
<defs><marker id="arr-A8-3-4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="8" y="72" width="92" height="46" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="54" y="92" font-size="14" fill="var(--ink)" text-anchor="middle" font-weight="700">request</text><text x="54" y="110" font-size="13" fill="var(--mute)" text-anchor="middle">for one key</text>
<rect x="130" y="50" width="160" height="94" rx="8" fill="var(--c4)" fill-opacity="0.15" stroke="var(--c4)"/>
<rect x="330" y="50" width="160" height="94" rx="8" fill="var(--c1)" fill-opacity="0.15" stroke="var(--c1)"/>
<rect x="530" y="50" width="160" height="94" rx="8" fill="var(--c3)" fill-opacity="0.15" stroke="var(--c3)"/>
<g font-size="14" fill="var(--ink)" font-weight="700" text-anchor="middle"><text x="210" y="72">Tier 1: local memory</text><text x="410" y="72">Tier 2: Redis</text><text x="610" y="72">Tier 3: database</text></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="210" y="93">1 GB, under 1ms</text><text x="410" y="93">256 GB, 5-10ms</text><text x="610" y="93">1 TB, 50-100ms</text>
<text x="210" y="112">LRU eviction</text><text x="410" y="112">10 nodes, replicated</text><text x="610" y="112">holds everything</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="210" y="132">misses 5-10%</text><text x="410" y="132">misses 1-2%</text><text x="610" y="132">misses 0%</text></g>
<g stroke="var(--mute)" stroke-width="2" fill="none"><path d="M100 95 H126" marker-end="url(#arr-A8-3-4)"/><path d="M290 95 H326" marker-end="url(#arr-A8-3-4)"/><path d="M490 95 H526" marker-end="url(#arr-A8-3-4)"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="310" y="86">miss</text><text x="510" y="86">miss</text></g>
<g stroke="var(--c2)" stroke-width="2" fill="none" stroke-dasharray="5 4"><path d="M590 144 V168 H430 V148" marker-end="url(#arr-A8-3-4)"/><path d="M390 144 V188 H230 V148" marker-end="url(#arr-A8-3-4)"/></g>
<g font-size="13" fill="var(--c2)" text-anchor="middle"><text x="510" y="162">copy back</text><text x="310" y="182">copy back</text></g>
<text x="8" y="214" font-size="13" fill="var(--ink)">A request stops at the first tier that holds the key: about 1ms, about 10ms or about 100ms.</text>
</svg>
<figcaption>Tiers from fast and small (left) to slow and complete (right). A value found in a slower tier is copied into each faster tier on the way back, so the next read of the same key is fast.</figcaption>
</figure>

**Why tiers.** Each tier trades size for speed. The 1 GB of local memory answers in under 1ms but holds only the hottest keys. The database holds everything but takes 50-100ms. Tier 1 misses only 5-10% of reads, so it answers 90-95% of them in under 1ms. A viral video shows why this matters. It is a candidate in many requests, and Tier 1 keeps a copy on every ranking server. So its reads no longer all go to one shard of the item store (See A8.1.1).

**A new user.** A new user has no cached embedding and needs none. The user tower runs per request, in about 5ms, on whatever exists: signup context, device and country. It returns a weak, near-generic vector. The content-based and popularity sources carry the request until the user has interactions (See A4.8.1). A design that precomputes user embeddings hourly has a gap here. A new user has no stored row for up to an hour, and computing one on a miss puts the tower on the slow path.

**The rule.** Put the hottest keys in the fastest, smallest tier, and keep a complete copy in the slowest tier. Fill each faster tier on the way back from a miss.

**What goes wrong.**

- Tier 2 fails. Every Tier 1 miss, 5-10% of reads, goes to the database at 50-100ms instead of 5-10ms. The ranker's whole budget for loading features is 10ms (See A8.1.3).
- A server restarts. Its Tier 1 is empty, so every read misses it until it fills again (See A8.3.5).
- No Tier 1 for hot keys. All reads of a viral video go to the one shard that holds it, and that shard is overloaded.

> KEY: Three tiers: local memory (1 GB, under 1ms), Redis (256 GB, 5-10ms), the database (1 TB, 50-100ms). A request stops at the first tier that holds the key, and copies the value into each faster tier on the way back.

#### Check yourself

1. Walk through a request that misses Tier 1 and Tier 2. What happens on the way back, and why?
2. A news site keeps article pages in each web server's memory, in a shared Redis cache, and in a database. Which tier serves the 10,000th read of a breaking story? Which serves the first read of a five-year-old article, and what happens after it?
3. A new user signs up and asks for a feed. What is read from a cache, and what is computed?

<details><summary>Answers</summary>

1. The ranking server misses its local memory, then misses Redis, then reads the database in about 100ms. On the way back the value is copied into Redis and into the local cache. So the next request for the same key hits Tier 1 in under 1ms, instead of paying the database read again.
2. The breaking story's earlier reads already copied it into every tier, so its 10,000th read hits the web server's own memory. The old article is in no cache, so its first read goes to the database. That read copies it into Redis and into local memory, so the next read is fast.
3. Nothing personal is read from a cache, because the user has no history. The user tower computes a weak, near-generic embedding per request, in about 5ms, from signup context, device and country. The content-based and popularity sources fill the request. The popularity list itself is read from memory, where it is cached hourly.

</details>

*Source: core A8.3 (Tiered Caching; Cold Start: New User); core A8.1 (Candidate Preparation: a hot key overloads one shard).*

### A8.3.5 How caching fails

**The question.** What breaks when a cache is empty, when a popular entry expires, or when the cache holds the wrong thing?

> EXAMPLE: A service runs at a 95% hit rate, with comfortable CPU. A new version is deployed, and every machine restarts with an empty cache.
>
> | | Hit rate | Requests on the slow path |
> |---|---|---|
> | normal | 95% | 5% |
> | after the deploy | 0% | 100% |

The deploy turns into an overload in five steps.

1. **The deploy restarts every machine,** so every local cache is empty.
2. **Every request misses,** so every request takes the slow path: the full computation, or the database.
3. **The slow path receives 100 / 5 = 20 times its normal load.** Its hardware was sized for the normal 5%.
4. **The CPU saturates and requests queue.** Near saturation latency rises faster than load (See A8.1.4).
5. **Callers retry the requests that timed out,** and the retries add more load.

So a cache changes what the system can handle, and the normal hit rate does not show it. Capacity planning has to assume the cache is empty. Otherwise the first cold start becomes an outage.

<figure class="viz" id="viz-A8-3-5-cold">
<div class="ctl"><label for="h835">Hit rate now</label><input type="range" id="h835" min="0" max="100" step="1" value="0"><output id="o835"></output><button type="button" id="b835a">95% normal</button><button type="button" id="b835b">92% normal</button></div>
<svg viewBox="0 0 700 206" role="img" aria-label="The share of requests on the slow path at the chosen hit rate, against the share at the normal hit rate, and how many times the normal load that is"></svg>
<figcaption>Drag the hit rate down to 0%. The slow path's load is the miss share divided by the normal miss share. The buttons set the normal hit rate: 95% as in the example, or 92%, typical for this system. The dashed line is the 85% hit-rate alert.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A8-3-5-cold'),svg=f.querySelector('svg'),r=f.querySelector('#h835'),o=f.querySelector('#o835');let N=95;
const X=v=>140+v*5;
const draw=()=>{const h=+r.value,s=100-h,ns=100-N,m=s/ns;o.textContent=h+'%';
let t=`<text x="10" y="22" font-size="15" fill="var(--ink)" font-weight="700">Slow path: ${s}% of requests, ${m.toFixed(1)} times the normal ${ns}%</text>`;
t+=`<text x="10" y="66" font-size="14" fill="var(--ink)">normal (${N}%)</text><rect x="140" y="48" width="${ns*5}" height="26" fill="var(--c1)" fill-opacity="0.45" stroke="var(--c1)"/><text x="${ns>=6&&ns<15?X(15)+8:X(ns)+8}" y="66" font-size="14" fill="var(--ink)">${ns}%</text>`;
t+=`<text x="10" y="110" font-size="14" fill="var(--ink)">now (${h}%)</text><rect x="140" y="92" width="${Math.max(s*5,1)}" height="26" fill="var(--c2)" fill-opacity="0.45" stroke="var(--c2)"/><text x="${s>=6&&s<15?X(15)+8:X(s)+8}" y="110" font-size="14" fill="var(--ink)">${s}%</text>`;
t+=`<line x1="${X(15)}" y1="32" x2="${X(15)}" y2="126" stroke="var(--c2)" stroke-width="2" stroke-dasharray="5 4"/><text x="${X(15)+6}" y="42" font-size="13" fill="var(--c2)">alert: hit rate below 85%</text>`;
t+=`<line x1="140" y1="136" x2="640" y2="136" stroke="var(--mute)"/>`;
[0,25,50,75,100].forEach(v=>{t+=`<line x1="${X(v)}" y1="132" x2="${X(v)}" y2="140" stroke="var(--mute)"/><text x="${X(v)}" y="156" font-size="13" fill="var(--mute)" text-anchor="middle">${v}%</text>`});
t+=`<text x="10" y="156" font-size="13" fill="var(--mute)">share of requests</text>`;
const msg=h<85?'Below 85%: the hit-rate alert triggers.':h<N?'Above the 85% alert line, but the slow path already carries more than normal.':'At or above the normal hit rate.';
t+=`<text x="10" y="186" font-size="14" fill="${h<85?'var(--c2)':'var(--ink)'}">${msg}</text>`;
svg.innerHTML=t};
r.addEventListener('input',draw);
f.querySelector('#b835a').addEventListener('click',()=>{N=95;draw()});f.querySelector('#b835b').addEventListener('click',()=>{N=92;draw()});draw()})();
</script>
</figure>

**What to do about it.** Five options exist, cheapest first.

| Option | What it costs |
|---|---|
| roll out gradually | a longer deploy window; usually the first choice |
| warm the cache before serving | deploy time and complexity |
| a shared cache that survives restarts | a network hop per read, plus one more dependency |
| provision for the cold case | money, permanently, for a rare event |
| serve degraded results while warming | quality, briefly; and the degraded response must be decided in advance (See A8.2.4) |

**The stampede.** A popular key expires. A thousand requests miss it at the same moment, and all thousand recompute the same value. The fix lets one request recompute while the others wait or serve the stale value.

**Caching the output.** Caching each user's final ranked feed for 15 minutes cuts latency and cost. It also breaks the product. Anna watches three cooking videos, and her feed does not change for 15 minutes.

No monitor catches it:

| Signal | Change | What the dashboard says |
|---|---|---|
| latency | improves | looks better |
| cost | improves | looks better |
| error rate | unchanged | nothing is failing |

The damage appears as engagement declining over weeks. It is then blamed on the model, the content mix or seasonality. So this is a correctness failure that looks like a quality failure. Cutting retrieval's K has the same shape: the benefit is measured and the cost is not (See A8.2.2, A8.7.6).

A cached feed still has one legitimate use. When the ranking service crashes, serving yesterday's top 10 per user is better than an error page (See A8.8.1). There it replaces an error page for minutes. As normal serving it replaces a fresh ranking on every request.

**The rule.** Size the system for an empty cache. Let one request recompute an expired hot key. Cache the inputs, and compute the final ordering per request.

**What goes wrong.**

- Sizing the slow path for the normal hit rate. A restart sends 20 times that load to it, and the first cold start becomes an outage.
- Letting every request recompute an expired hot key. A thousand requests do the same work at the same moment.
- Caching the output. The feed stops responding to the user, and every dashboard says the change worked.

> KEY: A cache changes how much load the system can carry. At a 95% hit rate a restart sends 20 times the normal load to the slow path, so capacity planning assumes an empty cache. Caching the final feed improves latency and cost, raises no error, and stops the feed from responding to the user.

#### Check yourself

1. A service at a 95% hit rate deploys a new version and restarts every machine. Walk through what happens, step by step.
2. A search engine keeps result pages in a cache with a 90% hit rate. A configuration push empties it. (1) How many times its normal load does the search backend receive? (2) Name the two cheapest protections and what each costs.
3. A team caches each user's final feed for 15 minutes. (1) What breaks? (2) Why does no monitor catch it? (3) What should be cached instead?

<details><summary>Answers</summary>

1. Every cache starts empty, so every request misses and takes the slow path. The slow path then gets 100% of requests instead of 5%, which is 20 times its normal load on hardware sized for 5%. The CPU saturates and requests queue. Near saturation latency rises faster than load, and retries of timed-out requests add more load.
2. (1) Normally 10% of searches reach the backend. After the push all of them do, so the backend gets 100 / 10 = 10 times its normal load. (2) Roll out gradually, which costs a longer deploy window. Warm the cache before serving, which costs deploy time and complexity.
3. (1) The feed stops responding within a session: the user watches three cooking videos and nothing changes for 15 minutes. (2) Latency and cost improve, and the error rate does not change. Every watched signal says the change worked, and the damage appears weeks later as lower engagement, blamed on something else. (3) The inputs: video embeddings and metadata, the index, the candidate lists and the popularity table. The final ordering is computed per request.

</details>

*Source: core A8.3 (The Cost of a Miss Is Not the Cost of a Request; Caching the Output Is a Correctness Failure That Looks Like a Quality Failure); core A8.8 (Disaster Recovery, Scenario 1); qa Q140, Q141; weakness 06 (the second half of a two-part question gets dropped).*

### A8.3.6 Cache health monitoring

**The question.** Which numbers show that a cache is working, and at what values should someone be alerted?

Five numbers describe a cache, and three of them have alert thresholds. The hit rate is the main one: here it is typically 92%, and the alert triggers below 85%.

> EXAMPLE: The cache dashboard.
>
> | Metric | Goal | What it answers |
> |---|---|---|
> | hit rate | 90% or more; typically 92% | how often the cache answers a read |
> | miss rate | under 10% | how often the slow path runs |
> | size | within budget | does the cache still fit its memory |
> | update latency | under 1 second | how fast a value can be refreshed |
> | eviction rate | under 1% per day | is the cache thrashing |

Two terms first. Eviction is the removal of an entry to make room for a new one. Thrashing is a cache that keeps evicting entries that are needed again soon. It then misses on them, loads them again, and evicts others. So its hit rate falls while it works hard.

| Alert | Threshold | Likely cause |
|---|---|---|
| hit rate | below 85% | the cache is too small, or it is corrupted |
| update latency | above 10 seconds | an infrastructure problem |
| size | above budget | Tier 2 needs more capacity |

**Reading a drop.** Here is what a drop from 92% to 84% means, step by step.

1. **The cache servers count hits and misses,** and the dashboard shows a hit rate of 92% on a normal day. So 8% of reads take the slow path.
2. **After a change, the hit rate reads 84%.** Now 16% of reads take the slow path.
3. **16 / 8 = 2,** so the slow path carries twice its normal load.
4. **84% is below 85%,** so the hit-rate alert triggers.
5. **The team checks the two named causes.** A rising eviction rate points to a cache that is too small, because entries are pushed out before they are reused. A sudden drop after a restart or a bad load points to an emptied or corrupted cache.

The alert sits 7 points under the typical rate. At 85% the slow path already carries 15 / 8 = 1.9 times its normal load. A stampede or an emptied cache shows up first as this same alert. The response is to warm the cache before serving and to let one request recompute a hot key (See A8.3.5).

The slider figure of the previous topic shows the same arithmetic when its "92% normal" button is pressed (See A8.3.5).

**What these numbers cannot show.** They measure whether the cache serves what it holds. They do not measure whether an object belongs in the cache at all. A cached final feed is the wrong object, and no number on this dashboard measures that. The sorting question decides it: does the value go stale faster than it can be refreshed (See A8.3.1)?

**The rule.** Watch the hit rate against its typical value, and alert below 85%. Read the eviction rate and update latency next to it, because they name the cause.

**What goes wrong.**

- Reading a few points of hit rate as a small change. A fall from 92% to 84% doubles the slow path's load.
- Ignoring update latency. Above 10 seconds, values stay stale longer than their refresh plan says.
- Trusting a healthy dashboard about what is cached. Every number can look fine while the cache holds an object that should be computed per request.

> KEY: The hit rate is typically 92%, and the alert triggers below 85%. Every point of hit rate lost is a point of extra slow-path traffic: 92% -> 84% doubles it. Eviction rate (under 1% a day) and update latency (under 1 second) say why the hit rate moved.

#### Check yourself

1. The hit rate falls from 92% to 84% after a deploy. Walk through the slow-path share, its multiple of normal, whether the alert triggers, and which causes to check.
2. A photo app keeps thumbnails in a cache. Its eviction rate rises from 0.5% to 6% per day, and its hit rate falls. What is likely happening, and which alert's remedy applies?
3. The hit rate is 93%, but the update latency reads 12 seconds. Is the cache healthy?

<details><summary>Answers</summary>

1. At 92% the slow path takes 8% of reads; at 84% it takes 16%. That is 16 / 8 = 2 times its normal load. 84% is below 85%, so the alert triggers. The two named causes are a cache that is too small, shown by a rising eviction rate, and a corrupted or emptied cache, shown by a sudden drop after a restart or a bad load.
2. The cache is thrashing: entries are evicted before they are read again, so they miss and are loaded again. The eviction rate is six times its 1% limit, which points to a cache that is too small. The size remedy applies: give Tier 2 more capacity.
3. The hit rate is fine, but refreshing is slow. An update latency above 10 seconds points to an infrastructure problem. Values are then served stale for longer than planned, although the cache still answers most reads.

</details>

*Source: core A8.3 (Monitoring Cache Health); core A8.7 (Dashboards: cache hit rate 92%, alert below 85%); core A8.8 (Production Failure Modes: cache emptied or stampede).*

### A8.3.7 What happens when a user hides or dislikes a video

**The question.** A user hides a video. What changes at once, at the next request and at the next retrain? And what does not change?

A hide acts at four time scales. Only the first works by design in every system, because it is a rule with no model. The others depend on what the models read and how they train. No embedding is regenerated because of the hide.

> EXAMPLE: In the evening, Anna's feed shows cooking videos. She taps "not interested in this creator" on one of them. A hide, a dislike and "not interested" all follow the same path.
>
> | When | Component | What changes | Condition |
> |---|---|---|---|
> | at once, the same session | the phone and a filter | the video, and here its creator, go on Anna's exclusion list | none: a rule, with no model |
> | the next request, seconds later | real-time user features, the user tower, the ranker | Anna's embedding and every score change, with no weight update | the models read recent negative actions as an input |
> | the next retrain, 6-12 hours or a week later | training labels | the row becomes an explicit negative with a large weight | the label join keeps hides apart from ordinary 0s |
> | minutes, in the weights | an online learner | the weights change | this system does not use one |

The four time scales work as follows.

1. **At once.** Anna's phone removes the video from the screen. The server adds the video's ID to Anna's exclusion list, a key-value entry under her user ID. For "not interested in this creator" it adds the creator's ID too. Every later request drops the listed videos before ranking. This is a rule, and no model is involved.
2. **At the next request.** The hide streams into Anna's recent-action features (See A2.1.2). The user tower and the ranker both run on every request. So Anna's embedding and every score change, and no weight changes. This works only if the models read recent negative actions as an input. A model that reads only positive history does not change.
3. **At the next retrain, 6-12 hours or a week later.** The impression row becomes an explicit negative label with a large weight, for example 10 times an ordinary negative (an illustrative weight). Or it becomes a label for a separate negative-feedback head (See A2.2.3). This works only if the label join keeps hides apart from ordinary 0s.
4. **Within minutes, in the weights.** Only an event-level online learner changes weights this fast (See A8.5.4). This system does not use one.

<figure class="viz" id="viz-A8-3-7-hide">
<svg viewBox="0 0 720 210" role="img" aria-label="Four time scales after a hide: at once the filter drops the video; seconds later the user tower and ranker recompute from new inputs; within minutes only an online learner would change the weights, which this system does not use; at the next retrain the hide becomes a weighted negative label">
<defs><marker id="arr-A8-3-7" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="8" y="20" font-size="14" fill="var(--ink)" font-weight="700">Anna hides a video at time 0</text>
<line x1="20" y1="54" x2="706" y2="54" stroke="var(--mute)" stroke-width="2" marker-end="url(#arr-A8-3-7)"/>
<g fill="var(--c2)"><circle cx="90" cy="54" r="6"/><circle cx="250" cy="54" r="6"/><circle cx="590" cy="54" r="6"/></g>
<circle cx="420" cy="54" r="6" fill="none" stroke="var(--mute)" stroke-width="2"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="90" y="42">at once</text><text x="250" y="42">seconds</text><text x="420" y="42">minutes</text><text x="590" y="42">6-12 hours or a week</text></g>
<g stroke="var(--line)"><line x1="90" y1="60" x2="90" y2="78"/><line x1="250" y1="60" x2="250" y2="78"/><line x1="420" y1="60" x2="420" y2="78"/><line x1="590" y1="60" x2="590" y2="78"/></g>
<rect x="15" y="80" width="150" height="86" rx="8" fill="var(--c2)" fill-opacity="0.12" stroke="var(--c2)"/>
<rect x="175" y="80" width="150" height="86" rx="8" fill="var(--c1)" fill-opacity="0.12" stroke="var(--c1)"/>
<rect x="345" y="80" width="150" height="86" rx="8" fill="none" stroke="var(--mute)" stroke-dasharray="5 4"/>
<rect x="515" y="80" width="150" height="86" rx="8" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)"/>
<g font-size="13" fill="var(--ink)" font-weight="700" text-anchor="middle"><text x="90" y="101">filter</text><text x="250" y="101">recompute</text><text x="420" y="101">online learner</text><text x="590" y="101">retrain</text></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="90" y="122">exclusion list,</text><text x="90" y="140">read live, drops</text><text x="90" y="158">the video</text>
<text x="250" y="122">user tower and</text><text x="250" y="140">ranker read the</text><text x="250" y="158">hide as input</text>
<text x="420" y="122" fill="var(--mute)">weights change</text><text x="420" y="140" fill="var(--mute)">within minutes</text><text x="420" y="158" fill="var(--mute)">(not used here)</text>
<text x="590" y="122">the hide becomes</text><text x="590" y="140">a weighted</text><text x="590" y="158">negative label</text>
</g>
<text x="8" y="196" font-size="13" fill="var(--mute)">No embedding is regenerated for the event. The video's embedding changes only at the next retrain.</text>
</svg>
<figcaption>One hide at four time scales, left to right. The filter needs no model. The recompute needs models that read recent negative actions. The dashed box is the step this system does not have.</figcaption>
</figure>

**No embedding is regenerated per event.** The hidden video's embedding is shared by all users. It changes only at a retrain, and one user's hide does not change it. Anna's user embedding changes at her next request, because its inputs changed. That is a recompute, and nothing is retrained (See A4.6.6).

> PITFALL: A natural guess is that a hide triggers a new embedding at once. No embedding is regenerated for one event. The filter acts at once. The user embedding changes at the next request, because the user tower runs again on inputs that now include the hide.

**What goes wrong.**

- **The exclusion list cached with the user features.** User features have a 1-hour TTL (See A8.3.3). A list cached with them shows the hidden video again within the hour. This is the most-volatile-field rule (See A8.3.1): split the list out and read it live.
- **The filter applied after re-ranking.** Re-ranking selects 10 videos from about 50 (See A6.2.2). Removing a hidden video after that leaves only 9 to serve. So the filter runs at retrieval or before ranking.
- **A hide treated as an ordinary 0 in training.** It then counts the same as a scroll-past, and the clearest signal of dislike is lost.
- **A fallback list served without the filter.** A cached or popular list was built before the latest hides. So the filter runs on fallback lists too (See A8.2.4).

**Watching hides across users.** Hides per 1,000 impressions are an early-warning monitor and an A/B guardrail (See A8.7.2). A hide arrives seconds after the impression, while D7 retention needs 7 days. So a rising hide rate is the first sign that the feed serves content users do not want.

**The rule.** Act on a hide at every time scale the system has. Filter at once from a list read live. Feed the hide to the models as an input. Keep it as a weighted negative label at the next retrain.

> KEY: A hide acts at four time scales. At once, a filter reads a live exclusion list. At the next request, the user embedding and the scores change because their inputs changed. At the next retrain, the hide becomes a weighted negative. No embedding is regenerated for the event itself.

#### Check yourself

1. Walk through what changes after Anna hides a video, at each time scale. Which step needs no model?
2. A job site lets a user mark a posting "not interested". (1) What happens at once? (2) What happens at the next request? (3) What happens at the next retrain? (4) What would have to be true for the weights to change within minutes?
3. A team stores the exclusion list inside the cached user features. What does the user see, and what is the fix?

<details><summary>Answers</summary>

1. At once, the server adds the video, and here its creator, to Anna's exclusion list, and every later request drops them before ranking. This step is a rule and needs no model. At the next request the hide is part of her recent-action features, so the user tower and the ranker give a new embedding and new scores, with no weight update. At the next retrain, 6-12 hours or a week later, the row becomes an explicit negative with a large weight. Weights change within minutes only with an online learner, which this system does not have.
2. (1) The posting goes on the user's exclusion list, and a filter drops it from every later request before ranking. (2) If the models read recent negative actions, the user's embedding and the scores change on the next request. (3) The impression row becomes a weighted explicit negative, or a label for a negative-feedback head. (4) The site would need an event-level online learner.
3. The user features have a 1-hour TTL, so the list inside them can be up to an hour old. The hidden video can then come back within the hour. The fix splits the list out of the cached features and reads it live on every request.

</details>

*Source: core A8.3 (What Happens When a User Hides a Video; Cache Invalidation Strategy); core A2.2 (Defining Positives and Explicit Negatives); core A8.7 (Model Health: negative feedback); core A8.8 (Production Failure Modes: a fallback still applies the hard filters); review R02 #47.*

#### What to remember

- One question sorts what to cache: does the value go stale faster than you can refresh it? Cache what is shared and slow-moving, and compute what is personal and fast-moving. Cache the inputs, compute the ordering.
- A cached object is only as cacheable as its most volatile field. Split the object, and read the volatile field live.
- Cached here: the FAISS index (about 36 GB, rebuilt every 6-12 hours, saves 10ms), the item-CF lists (120 GB, daily) and the trending list (about 1 GB, hourly). The user embedding is computed per request in about 5ms; an hourly table would take 128 GB and miss the last hour.
- A retrain changes weights, and a refresh changes inputs. Content features never change after upload, while the item embedding changes at every retrain.
- Three tiers: local memory under 1ms, Redis 5-10ms, the database 50-100ms. A miss copies the value into each faster tier on the way back.
- Size for an empty cache: at a 95% hit rate, a restart sends 20 times the normal load to the slow path. Let one request recompute an expired hot key.
- Caching the final feed improves latency and cost, raises no error, and stops the feed from responding. The hit rate is typically 92%, with an alert below 85%.
- A hide acts at once through a live exclusion list, at the next request through recomputed inputs, and at the next retrain as a weighted negative. No embedding is regenerated for the event.
