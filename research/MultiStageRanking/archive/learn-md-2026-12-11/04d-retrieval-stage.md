## 4.8 Cold start

Sections 4.6 and 4.7 introduced the five retrieval sources. Each source needs some evidence before it can return anything (See 4.6.2). This module asks what happens before that evidence exists. Three cases matter: a user who signed up a minute ago, a video uploaded an hour ago, and a creator with no audience yet. These are called cold-start cases. In cold start, several sources return nothing at all, and the two-tower model's score rests on metadata. So the module answers four questions in order. Which sources still work? What does a weak embedding mean? How does the system move weight to the two-tower model as clicks arrive? And how does a new creator get any traffic?

**Builds on:** embeddings for new items (See 2.2).

### 4.8.1 Which sources are alive

**The question.** A new user opens the app for the first time, and a video went up an hour ago. Which of the five retrieval sources can return anything for each of them? And what changes after the user watches a first video?

> EXAMPLE: Two cold-start cases on the same morning.
>
> | Case | What exists | What does not exist yet |
> |---|---|---|
> | A new user opens the app at 9:00 | signup context: country, language, device, one stated interest (cooking) | watched videos, follows |
> | A video, "5-minute vegan pasta", went up at 8:00 | its title, category, creator and thumbnail | views, clicks, co-watches |

One question decides the status of each source: what must exist before it can return anything? Section 4.6 answers it for each source in general (See 4.6.2). Here the answer is applied to the two cases. A source is dead for a request when it returns nothing at all. A source is weak when it returns candidates, but few of them are relevant.

For the new user, the five sources behave as follows:

1. Item-based CF looks up the co-watch row of each video the user watched. The new user watched nothing, so there is no row to look up. Item-CF returns nothing.
2. The social source returns new videos from creators the user follows. The new user follows nobody, so social returns nothing.
3. Content-based retrieval matches video descriptions against a query. Usually the query is a video the user watched. The new user has none, so the query is signup context only: country, language, device and the stated interest. So its results are thin, and barely different from popularity.
4. Popularity returns trending videos. It needs nothing about the user, so it works fully.
5. The two-tower model (TTNN) still turns the user's features into a vector and searches the index. But the user tower's strongest input, watch history, is empty. So age, country and device decide the vector. Millions of users share those values, so millions get the same vector and the same recommendations. TTNN recall for new users is about 15%.

For the new video, the same question gives a different pattern:

1. Item-CF never returns it. The video appears in no co-watch row, because nobody has watched it together with anything.
2. TTNN can return it. The item tower runs on the video's metadata, and the vector goes into the index. But the ID part of the embedding is untrained, so the vector is an estimate from metadata only. TTNN recall for new videos is about 30-40% (See 4.8.2).
3. Content-based retrieval works fully. The title, category and creator existed at upload. So content can match the video to any user whose seed video is similar.
4. Popularity returns the video if it starts trending.
5. Social returns it to the creator's followers. So it works only if the creator already has followers.

The figure crosses the two cases. Each column is a user state, and the buttons switch between an old video and a new one.

<figure class="viz" id="viz-4-8-1-alive">
<div class="ctl"><button type="button" data-item="0">Old video</button><button type="button" data-item="1">New video</button></div>
<svg viewBox="0 0 720 412" role="img" aria-label="Status of each of the five retrieval sources for three user states, for an old video or a new video"></svg>
<figcaption>Each cell says whether a source can return the video to a user in that state. Switch between an old video and a new one. The magenta frame marks the worst cell: a zero-interaction user and a new video.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-8-1-alive'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const cols=['zero interactions','1+ interactions','established user'],src=['TTNN','item-CF','content','popularity','social'];
const C={WORKS:'var(--c4)',THIN:'var(--c3)',WEAK:'var(--c1)',PARTIAL:'var(--c3)',DEAD:'var(--mute)'};
const D=[[
[['WEAK','shared vector: 15% recall'],['WEAK','little history yet'],['WORKS','learned from history']],
[['DEAD','no video to look up'],['WORKS','watched video is the key'],['WORKS','many watched videos']],
[['THIN','query: signup context only'],['WORKS','query: a watched video'],['WORKS','query: watched videos']],
[['WORKS','needs nothing about user'],['WORKS','needs nothing about user'],['WORKS','needs nothing about user']],
[['DEAD','follows nobody'],['DEAD','until a first follow'],['WORKS','followed creators']]],[
[['WEAK','both vectors from metadata'],['WEAK','video ID part untrained'],['WEAK','video ID part untrained']],
[['DEAD','video in no co-watch row'],['DEAD','video in no co-watch row'],['DEAD','video in no co-watch row']],
[['THIN','signup context vs metadata'],['WORKS','metadata exists at upload'],['WORKS','metadata exists at upload']],
[['WORKS','only if it starts trending'],['WORKS','only if it starts trending'],['WORKS','only if it starts trending']],
[['DEAD','follows nobody'],['DEAD','follows nobody yet'],['PARTIAL','if user follows creator']]]];
const X=[118,318,518],W=196,Y0=66,H=58;
const draw=k=>{bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.item===k)));
let s=`<text x="8" y="22" font-size="15" fill="var(--ink)">Item shown: ${k?'a new video (uploaded an hour ago, no views)':'an old video (already in the co-watch table)'}</text>`;
cols.forEach((c,j)=>{s+=`<text x="${X[j]+W/2}" y="54" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${c}</text>`});
src.forEach((n,i)=>{const y=Y0+i*H;s+=`<text x="8" y="${y+33}" font-size="14" fill="var(--ink)">${n}</text>`;
cols.forEach((c,j)=>{const st=D[k][i][j][0],why=D[k][i][j][1],x=X[j],cl=C[st];
s+=`<rect x="${x}" y="${y}" width="${W}" height="${H-6}" rx="6" fill="var(--soft)" stroke="var(--line)"/><rect x="${x+6}" y="${y+6}" width="76" height="20" rx="4" fill="${cl}" fill-opacity="0.2" stroke="${cl}"/><text x="${x+44}" y="${y+21}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">${st}</text><text x="${x+8}" y="${y+44}" font-size="13" fill="${st==='DEAD'?'var(--mute)':'var(--ink)'}">${why}</text>`})});
cols.forEach((c,j)=>{const n=D[k].filter(r=>r[j][0]!=='DEAD').length;s+=`<text x="${X[j]+W/2}" y="${Y0+5*H+14}" text-anchor="middle" font-size="13" fill="var(--mute)">returns something: ${n} of 5</text>`});
if(k)s+=`<rect x="${X[0]-5}" y="36" width="${W+10}" height="${5*H+52}" rx="8" fill="none" stroke="var(--c2)" stroke-width="3"/>`;
s+=`<text x="8" y="${Y0+5*H+46}" font-size="14" fill="var(--ink)">${k?"Magenta frame: the worst cell. No source has data about this user's taste.":"One watched video turns item-CF from DEAD to WORKS."}</text>`;
svg.innerHTML=s};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.item)));draw(0)})();
</script>
</figure>

**The worst cell.** The two cases can meet: a new user is shown new content. Item-CF and social are dead. Content and popularity return candidates, but content is thin, because its only query is signup context. TTNN's score comes from metadata and signup context on both sides. So no source has any data about this user's taste. This cell is the whole cold-start problem.

**The first watched video.** One watched video turns item-CF from dead to working. The watched video is a key, so item-CF can look up its co-watch row. Content also gets a real query: the watched video. Social stays dead until the user follows someone. So item-CF is the first personalized source to start working. For this reason, item-CF is described as the bridge out of cold start. It is not a cold-start source itself, because it returns nothing at zero interactions.

**The rule.** Cold start does not mean only that recall is low. It means that several sources return nothing at all. So before choosing a strategy, ask what evidence each source needs. Then check whether that evidence exists for this request. Popularity stays in the mix because it always returns something. It needs nothing about the user, and there are always trending videos to return.

**What goes wrong.** A fixed weight vector ignores which sources are dead. The configured blend gives TTNN 35 of the 100 candidate slots (See 4.6.5). For a new user, those 35 slots hold candidates from a vector that millions of users share. Item-CF and social return nothing, so their 15 + 10 = 25 slots stay unfilled. Content's 25 slots are thin. Only popularity's 15 slots work as designed. So the weights must shift by segment, toward content and popularity, for users without history.

> PITFALL: Saying that item-CF needs only the video's co-watch history. That is half of what it needs. It also needs the user to have watched at least one video, because that video is the lookup key. So a new user gets nothing from item-CF, even for old and popular videos.

**Same pattern elsewhere.** A job board has its own five sources. A new user uploads a resume, and a startup posts its first job. Co-application CF is dead on both counts. The user has applied to nothing, so there is no seed. The new job has no applicants, so it appears in nobody's co-application data. Skills and title matching works, and so does a list of the most-applied-to jobs. On a job board, content matching is much stronger than in video. A resume and a job posting are both rich text about skills, titles and seniority. So content matching compares two detailed descriptions, and it is close to a primary source. In video, the metadata is thin, and the user has no document to match against. So in video, content is a fallback for cold start. In every domain, list what each source reads, and check whether it exists for this request.

#### Check yourself

1. A user signs up and has zero interactions. Walk through the five sources and say what each one returns. Then say which source changes status after the user's first watched video, and why.
2. A music app has the same five kinds of source. A new listener ticks "jazz" at signup and follows nobody. A song is released today by an artist with no followers. Which sources can return this song to this listener?
3. A teammate says: "Item-CF is our cold-start source, because it needs no user embedding." What is right in that sentence, and what is wrong?

<details><summary>Answers</summary>

1. Item-CF returns nothing, because there is no watched video to look up. Social returns nothing, because the user follows nobody. Content-based returns thin results, because its only query is signup context. Popularity works fully, because it needs nothing about the user. TTNN returns candidates at about 15% recall, because age, country and device decide a vector that millions share. After the first watched video, item-CF starts working, because that video is a key for its lookup. Content also gets a real query.
2. Co-listen CF is dead on both counts: the listener has no history, and the song has no co-listens. Social is dead, because the listener follows nobody and the artist has no followers. Content matching can return the song, but thinly, because "jazz" is signup context only. Popularity returns it only if it starts trending. The two-tower model returns it weakly, because both the listener's vector and the song's vector come from metadata. This is the worst cell: a new user and a new item.
3. The first half is right: item-CF needs no user embedding. But it needs a watched video as the key for its lookup. So it returns nothing at zero interactions. It is the first source to work after one watched video, so it helps a user leave cold start. It does not serve the zero-interaction case.

</details>

*Source: core 3.6 (Which Sources Are Even Available?); core 6.4 (Why Multiple Sources Matter; Five Retrieval Sources; Production Tuning); core 3.4 (Type 2: Item-Based CF); qa Q63, Q134, Q136; review R02 #13.*

### 4.8.2 What a weak embedding for a new item means

**The question.** The two-tower model is called weak for a new video, not dead. What does "weak" mean for an embedding? And why is the error systematic instead of random?

> EXAMPLE: Two videos went up this morning, both in the cooking category.
>
> | Video | Clicks so far | Its real audience |
> |---|---|---|
> | "5-minute vegan pasta" | 0 | quick-meal vegans |
> | "2-hour BBQ tutorial" | 0 | weekend barbecue fans |

The item tower turns each video into a vector of 64 numbers. It reads two kinds of input: an ID embedding for the video, and content features such as title, category and creator (See 4.3.1). An old video and a new video get their positions in different ways:

1. Take an old cooking video with 1M views. Training adjusted its ID embedding on those views. So its vector encodes who watched it and what else those users watch. It sits near the users who watch it.
2. Now take the new pasta video. Its ID embedding has had no training, so it carries nothing useful. Only the title, category and creator decide where the vector goes.
3. The item tower maps those features the way it learned to on other videos. So the vector sits near the average of cooking videos with similar metadata.
4. The BBQ tutorial has the same category, so the tower also places it near the cooking average. Their titles differ, and how far a title moves its video depends on how informative the title encoding is (See 10.2.1). In this illustration, the two land close together, although their audiences differ.
5. At serving time, FAISS returns the videos nearest to each user's vector. A broad cooking fan's vector sits near the cooking average, so the pasta video is retrieved for broad cooking fans. Many of them will not care.
6. A quick-meal vegan's vector sits near old vegan videos with real histories. The pasta video is not near them yet, so its real audience often does not get it.

<figure class="viz" id="viz-4-8-2-weak">
<div class="ctl"><button type="button" data-t="0">At upload</button><button type="button" data-t="1">After a retrain on their clicks</button></div>
<svg viewBox="0 0 720 352" role="img" aria-label="Illustration of where two new cooking videos sit among groups of users, at upload and after a retrain on their first clicks"></svg>
<figcaption>Illustration, not computed positions: a flat picture of the 64-number space. Blue dots are users. At upload both new videos sit near the cooking average, so the pasta video is nearest to broad cooking fans. After a retrain on their clicks, each video sits next to its own audience.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-8-2-weak'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const G=[{n:'broad cooking fans',x:170,y:180,ly:222},{n:'quick-meal vegans',x:560,y:105,ly:72},{n:'weekend BBQ fans',x:560,y:245,ly:290}];
const off=[[-18,-8],[0,-15],[17,-6],[-10,11],[12,10]];
const PA={a:[290,150],b:[480,130]},PB={a:[318,168],b:[500,232]},avg=[300,195];
const dist=(g,p)=>Math.hypot(g.x-p[0],g.y-p[1]);
const near=p=>G.reduce((m,g)=>dist(g,p)<dist(m,p)?g:m);
const draw=t=>{bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.t===t)));
let s=`<text x="8" y="22" font-size="15" fill="var(--ink)">${t?'After a retrain on their first clicks: the ID parts are trained.':'At upload: 0 clicks, so the ID part of each new video is untrained.'}</text>`;
s+=`<rect x="8" y="34" width="704" height="270" rx="8" fill="none" stroke="var(--line)"/>`;
G.forEach(g=>{off.forEach(o=>{s+=`<circle cx="${g.x+o[0]}" cy="${g.y+o[1]}" r="5" fill="var(--c1)" fill-opacity="0.6"/>`});s+=`<text x="${g.x}" y="${g.ly}" text-anchor="middle" font-size="13" fill="var(--ink)">${g.n}</text>`});
s+=`<path d="M${avg[0]-7} ${avg[1]} H${avg[0]+7} M${avg[0]} ${avg[1]-7} V${avg[1]+7}" stroke="var(--mute)" stroke-width="2"/><text x="${avg[0]}" y="${avg[1]+24}" text-anchor="middle" font-size="13" fill="var(--mute)">cooking average</text>`;
const pa=t?PA.b:PA.a,pb=t?PB.b:PB.a,g=near(pa),d=dist(g,pa),q=(d-28)/d,ex=pa[0]+(g.x-pa[0])*q,ey=pa[1]+(g.y-pa[1])*q;
s+=`<line x1="${pa[0]}" y1="${pa[1]}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="var(--c2)" stroke-width="2" stroke-dasharray="5 4"/>`;
if(t)s+=`<text x="304" y="134" text-anchor="middle" font-size="13" fill="var(--mute)">positions at upload</text><circle cx="${PA.a[0]}" cy="${PA.a[1]}" r="7" fill="none" stroke="var(--c2)" stroke-opacity="0.5"/><rect x="${PB.a[0]-6}" y="${PB.a[1]-6}" width="12" height="12" fill="none" stroke="var(--c3)" stroke-opacity="0.6"/>`;
s+=`<circle cx="${pa[0]}" cy="${pa[1]}" r="8" fill="var(--c2)"/><rect x="${pb[0]-7}" y="${pb[1]-7}" width="14" height="14" fill="var(--c3)"/>`;
s+=t?`<text x="${pa[0]}" y="${pa[1]+24}" text-anchor="middle" font-size="13" fill="var(--ink)">new vegan pasta</text><text x="${pb[0]-14}" y="${pb[1]+5}" text-anchor="end" font-size="13" fill="var(--ink)">new BBQ tutorial</text>`:`<text x="${pa[0]}" y="${pa[1]-14}" text-anchor="middle" font-size="13" fill="var(--ink)">new vegan pasta</text><text x="${pb[0]+12}" y="${pb[1]+5}" font-size="13" fill="var(--ink)">new BBQ tutorial</text>`;
s+=`<text x="8" y="324" font-size="14" fill="var(--ink)">Nearest users to the vegan pasta video: ${g.n}.${t?'':' Quick-meal vegans are far away.'}</text>`;
s+=`<text x="8" y="344" font-size="14" fill="var(--ink)">${t?'Each video now sits next to its own audience.':'The two new videos sit side by side, so their audiences cannot be told apart yet.'}</text>`;
svg.innerHTML=s};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.t)));draw(0)})();
</script>
</figure>

**What "weak" means.** A weak embedding exists, and retrieval can find it. But it carries little reliable information about who will like the video. Its position is an estimate from metadata, not a position learned from real viewers. The effect shows in recall. For new videos, TTNN recall is about 30-40%, against about 50% on average and 70% for warm users.

**Why the error is systematic.** The tower was trained on videos whose ID parts had learned from clicks. A new video has an untrained ID part, so it comes from outside the data the tower was trained on. This is called out-of-distribution. Every new video lacks the same input, so every new video is placed the same way, near the average of its look-alikes. So the error does not average out across many new videos.

**How weak depends on the inputs.** A new video from an established creator gets a better estimate. The creator input was trained on that creator's earlier videos, for example 100K interactions. But the video's own ID part is still untrained. A video from a brand-new creator gets a weak, generic embedding, because neither its ID nor its creator input was trained (See 2.2.8).

**The rule.** A weak embedding is present but low in information. It comes from metadata, sits near the category average, and is retrieved for the wrong users. So do not rely on embeddings alone for new items. Three mechanisms handle them, each with its own actor:

1. Content-based and popularity sources carry the new video, because neither relies on a learned ID (See 4.8.1).
2. After enough clicks, about 100 or more, a retrain teaches the video's ID part. Recomputing the embedding with the current tower does not help, because the ID part is still untrained (See 4.5.6).
3. Better content features, such as CLIP encodings of the title and thumbnail, improve the estimate from day one (See 10.2.3).

**What goes wrong.** Treating TTNN as enough for new videos. Measured on new videos alone, recall is about 30-40% with TTNN alone. With content and popularity blended in, it is about 40-50%. The other sources find part of the audience that TTNN misses.

> PITFALL: Reading "weak" as "missing". The vector exists, sits in the index, and is retrieved. The failure is where it sits. A second wrong move follows from the first: recomputing the embedding to fix it. Recomputing runs the same weights, and the ID part is still untrained, so the clicks do not enter the vector. Only a retrain on the video's clicks changes the ID part.

**Same pattern elsewhere.** An online store's two-tower model gets a new product with a title, a category and a brand, and no sales yet. Its embedding is weak, not missing. It sits near similar products. Content-based and new-arrival or popularity sources carry it. A retrain after enough interactions learns its ID. In any two-tower system, an item's ID part learns only from interactions. So new items depend on content features and other sources until a retrain has their first interactions.

#### Check yourself

1. Walk through why the new "5-minute vegan pasta" video sits near the average of cooking videos instead of near quick-meal vegans. Which input is missing, and which inputs decide the position?
2. A job board uses a two-tower model. A posting goes up at 9:00 with a title, a company and a skills list. Can it be retrieved at 9:05? How good is its embedding, and what will change it?
3. A new video comes from a creator with millions of followers. Is its embedding still weak? Which other source helps it?

<details><summary>Answers</summary>

1. The ID part of its embedding has had no training, so it carries nothing. Only the title, category and creator carry signal. The tower maps them the way it learned on similar-looking old videos. So the vector sits near the average of those videos, which is the cooking average. The quick-meal vegans are reached through a learned ID, and that needs clicks and a retrain.
2. Yes. The item tower runs on the posting's metadata, and its vector goes into the index without a retrain. The vector is weak: it sits near postings with a similar title and skills, not near the users who will apply. Content matching carries it well, because a posting and a resume are both rich text. A retrain after its first applications teaches its ID part.
3. It is less weak, but still weak. The creator input was trained on the creator's earlier videos, so the estimate is better. The video's own ID part stays untrained until a retrain. The social source also helps, because it returns the video to the creator's followers.

</details>

*Source: core 3.2 (Why New Items Get Weak Embeddings); core 1.3 (Cold-Start Items and Embedding Quality); core 3.3 (Recompute vs Retrain); core 3.5 (Multiple Retrieval Sources); qa Q25, Q53; review R01 #17, R01 #3, R02 #12.*

### 4.8.3 Ramping new videos and new users

**The question.** As interactions arrive, how does the system shift weight from content and popularity to TTNN? And why do a new video and a new user ramp up in different ways?

> EXAMPLE: The ramp for one new video and one new user.
>
> | Interactions so far | New video: what carries it | New user: what carries the requests |
> |---|---|---|
> | 0 | content-based retrieval, and a small share of traffic from popularity | content from signup context, popularity, TTNN at minimal weight |
> | about 10 | content and popularity, which collect the first clicks | TTNN weight increases, and personalization begins |
> | about 100 | TTNN starts learning the video | TTNN dominates; content and popularity become secondary |
> | about 1,000 | TTNN is the primary source; content and popularity stay for diversity | as at about 100 |

A new video moves through three steps. Each step has its own actor:

1. Content-based retrieval matches the new video to existing high-quality videos with a similar title, category and creator. Users who watched those videos can then get it. This needs no interaction history.
2. Popularity shows the video to a small slice of users set aside for exploration. Their clicks and watch time are the video's first signals.
3. After about 100 clicks, a retrain starts to learn the video's ID part. So TTNN's position for the video starts to come from real viewers. After about 1,000 clicks, TTNN is the primary source for the video. Content and popularity stay in the mix as diversity sources.

A new user moves through three stages:

1. At 0 interactions, content uses signup context, popularity supplies trending videos, and TTNN gets minimal weight.
2. After about 10 interactions, the user tower has real watch history to read. So TTNN's weight increases, and personalization begins.
3. After about 100 interactions, TTNN dominates. Content and popularity become secondary sources.

<figure class="viz" id="viz-4-8-3-ramp">
<svg viewBox="0 20 720 220" role="img" aria-label="Which sources carry a new video and a new user as interactions accumulate, with thresholds at about 10, 100 and 1,000 interactions">
<text x="8" y="44" font-size="14" font-weight="700" fill="var(--ink)">New video</text>
<text x="396" y="44" font-size="13" fill="var(--mute)">a retrain starts to learn its ID part</text>
<rect x="8" y="52" width="384" height="44" fill="var(--c3)" fill-opacity="0.18" stroke="var(--c3)"/>
<rect x="392" y="52" width="168" height="44" fill="var(--hi)" fill-opacity="0.7" stroke="var(--mute)"/>
<rect x="560" y="52" width="152" height="44" fill="var(--c1)" fill-opacity="0.18" stroke="var(--c1)"/>
<g font-size="13" fill="var(--ink)"><text x="18" y="70">content + popularity carry it;</text><text x="18" y="88">TTNN reads metadata only</text>
<text x="402" y="70">TTNN starts</text><text x="402" y="88">learning the video</text>
<text x="570" y="70">TTNN primary;</text><text x="570" y="88">others for diversity</text></g>
<text x="8" y="120" font-size="14" font-weight="700" fill="var(--ink)">New user</text>
<text x="204" y="120" font-size="13" fill="var(--mute)">the user tower reads each watch at the next request</text>
<rect x="8" y="128" width="192" height="44" fill="var(--c3)" fill-opacity="0.18" stroke="var(--c3)"/>
<rect x="200" y="128" width="192" height="44" fill="var(--hi)" fill-opacity="0.7" stroke="var(--mute)"/>
<rect x="392" y="128" width="320" height="44" fill="var(--c1)" fill-opacity="0.18" stroke="var(--c1)"/>
<g font-size="13" fill="var(--ink)"><text x="18" y="146">content (signup) and</text><text x="18" y="164">popularity; TTNN low</text>
<text x="210" y="146">TTNN weight rises;</text><text x="210" y="164">personalization starts</text>
<text x="402" y="146">TTNN dominates; content and</text><text x="402" y="164">popularity are secondary</text></g>
<line x1="8" y1="194" x2="712" y2="194" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="8" y1="188" x2="8" y2="200"/><line x1="200" y1="188" x2="200" y2="200"/><line x1="392" y1="188" x2="392" y2="200"/><line x1="560" y1="188" x2="560" y2="200"/></g>
<g font-size="13" fill="var(--ink)"><text x="8" y="216">0</text><text x="200" y="216" text-anchor="middle">about 10</text><text x="392" y="216" text-anchor="middle">about 100</text><text x="560" y="216" text-anchor="middle">about 1,000</text></g>
<text x="8" y="234" font-size="13" fill="var(--mute)">interactions so far (approximate thresholds; the axis is not to scale)</text>
</svg>
<figcaption>Top lane: what carries a new video as its clicks grow. Bottom lane: what carries a new user's requests as their watches grow. Orange: content and popularity carry it. Blue: TTNN carries it.</figcaption>
</figure>

**Why the two ramps work differently.** The user tower reads watch history as an input, and it runs on every request (See 4.5.6). So each new watch changes the user's vector at the next request, with no training. A video's clicks change its vector only through its ID part, and the ID part changes only at a retrain. Retrieval retrains every 6-12 hours (See 4.5.7). So the video's clicks reach TTNN only through the next retrain after them.

**The rule.** Move weight from content and popularity to TTNN as each side's evidence grows. For a user, the evidence is watch history, and it counts at the next request. For a video, the evidence is clicks, and they count only after a retrain.

**What goes wrong.** Each end of the ramp has its own failure. Giving TTNN its full 0.35 weight from the start fills 35 of 100 slots. Those slots come from a vector that millions of new users share (See 4.8.1). Holding a video on content after its clicks arrive also fails. Content-based retrieval uses only metadata, so it cannot match user taste. Only the clicks, through TTNN, place the video near its real audience.

> NOTE: The thresholds of about 10, 100 and 1,000 interactions are approximate. No source in these notes derives them. The first user threshold, about 10, is also the boundary of the new-user segment in recall reports (See 4.10.1). New users there have fewer than 10 interactions.

#### Check yourself

1. Walk through the first 1,000 clicks of a new video. Which source carries it at each stage, and which component changes the video's embedding?
2. An online store's user tower reads each shopper's purchase history. A new shopper makes a first purchase. Does the shopper's next request already use it? Does a new product's first sale reach its embedding as fast?
3. A video has 40 clicks. A teammate recomputes its embedding with the current tower "to include the clicks". What changes in the vector, and what would change it?

<details><summary>Answers</summary>

1. At upload, content-based retrieval matches it to similar high-quality videos by title, category and creator. Popularity shows it to a small slice of users set aside for exploration, and their clicks and watch time are the first signals. After about 100 clicks, a retrain starts to learn the video's ID part. So TTNN's position for the video starts to come from real viewers. After about 1,000 clicks, TTNN is the primary source, and content and popularity stay as diversity sources. The component that changes the embedding is the retrain, through the ID part.
2. Yes for the shopper. Purchase history is an input to the user tower, which runs on every request. So the purchase counts at the next request, with no retrain. No for the product. Its sale changes the product's ID part only at the next retrain, and a single sale carries little signal.
3. Nothing useful changes. Recomputing runs the same weights, so the video's ID part is still untrained, and the 40 clicks are not in it. Only a retrain on those clicks changes the ID part. The ID part starts to learn after about 100 clicks.

</details>

*Source: core 3.6 (New Videos; New Users); core 3.3 (Recompute vs Retrain; FAISS Rebuild Frequency and Model Retraining Coupling); core 6.4 (Five Retrieval Sources; Coverage by User Segment; Production Tuning); review R01 #3, R02 #12.*

### 4.8.4 New creators

**The question.** A creator posts a first video. The creator has no followers, no views and no history. How does the content get any traffic at all?

> EXAMPLE: A new cooking channel posts its first video.
>
> | Signal | Value |
> |---|---|
> | Followers | 0 |
> | Earlier videos | 0 |
> | Views, clicks, watch time | 0 |
> | Title, category, thumbnail | exist at upload |

CTR, watch time and engagement all count reactions to a video. This video has no reactions yet, so all three are empty for it. A recommender that ranks only by these reactions therefore never shows it. Four mechanisms give it traffic without any history:

1. **Popularity.** The popularity source shows new content to a small slice of users set aside for exploration. Their first reactions are the video's first measurements. So first impressions decide later visibility.
2. **Content-based matching.** The content source matches the video to existing high-quality content in the same category. This uses the video's own description, so it needs no history.
3. **Explore/exploit.** Exploiting means showing items with proven results. Exploring means showing items with little evidence, in order to learn about them. An explore/exploit policy gives a small fraction of traffic to these low-confidence items, and increases it as signals accumulate.
4. **Creator reputation.** A scoring rule gives verified creators an initial boost. Community signals, such as followers and verification status, and compliance with platform guidelines feed into it.

**The trade-off.** Each slate has 10 slots. So every slot given to an unproven video is taken from a proven one. Fairness means that all creators get some visibility. Accuracy means that proven content dominates. The system chooses a point between the two.

**A typical allocation.** For new-creator content, a typical traffic allocation is popularity 30%, content-based 40%, explore/exploit 20% and verified boost 10%. These four numbers answer a different question from the retrieval blend. The blend splits every request's 100 candidate slots among five sources (See 4.6.5). The 30 / 40 / 20 / 10 split describes how traffic for new-creator content is divided among four mechanisms. Two of the four are not retrieval sources. Explore/exploit is an allocation rule, and the verified boost is a score adjustment.

<figure class="viz" id="viz-4-8-4-two-splits">
<svg viewBox="0 0 720 240" role="img" aria-label="Two different splits: the retrieval blend of one request's 100 candidate slots, and the traffic policy for new-creator content">
<text x="10" y="20" font-size="14" font-weight="700" fill="var(--ink)">Retrieval blend: one request's 100 candidate slots, by source</text>
<rect x="10" y="30" width="245" height="44" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/>
<rect x="255" y="30" width="175" height="44" fill="var(--c4)" fill-opacity="0.3" stroke="var(--c4)"/>
<rect x="430" y="30" width="105" height="44" fill="var(--c3)" fill-opacity="0.3" stroke="var(--c3)"/>
<rect x="535" y="30" width="105" height="44" fill="var(--hi)" fill-opacity="0.8" stroke="var(--mute)"/>
<rect x="640" y="30" width="70" height="44" fill="var(--mute)" fill-opacity="0.25" stroke="var(--mute)"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="132.5" y="57">TTNN 35</text><text x="342.5" y="57">content 25</text><text x="482.5" y="57">item-CF 15</text><text x="587.5" y="57">popularity 15</text><text x="675" y="57">social 10</text></g>
<text x="10" y="114" font-size="14" font-weight="700" fill="var(--ink)">New-creator traffic policy: how traffic for a new creator's content is split</text>
<rect x="10" y="124" width="210" height="56" fill="var(--hi)" fill-opacity="0.8" stroke="var(--mute)"/>
<rect x="220" y="124" width="280" height="56" fill="var(--c4)" fill-opacity="0.3" stroke="var(--c4)"/>
<rect x="500" y="124" width="140" height="56" fill="var(--soft)" stroke="var(--ink)" stroke-dasharray="5 4"/>
<rect x="640" y="124" width="70" height="56" fill="var(--soft)" stroke="var(--ink)" stroke-dasharray="5 4"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="115" y="157">popularity 30%</text><text x="360" y="157">content-based 40%</text><text x="570" y="149">explore/exploit</text><text x="570" y="167">20%</text><text x="675" y="141">verified</text><text x="675" y="157">boost</text><text x="675" y="173">10%</text></g>
<text x="10" y="208" font-size="13" fill="var(--ink)">Dashed: not a retrieval source. Explore/exploit is an allocation rule, and the verified boost</text>
<text x="10" y="226" font-size="13" fill="var(--ink)">is a score adjustment. So the two bars split different things, and they need not agree.</text>
</svg>
<figcaption>Top: how the blend divides each request's candidate slots among five sources. Bottom: how traffic for new-creator content is divided among four mechanisms. The two splits answer different questions.</figcaption>
</figure>

**The rule.** Content with no history needs a path to traffic that does not depend on history. Popularity, content matching, explore/exploit and the reputation boost each give one. The allocation among them is a traffic policy, separate from the retrieval blend.

**What goes wrong.** Without these mechanisms, a new creator gets no impressions. Then the videos never collect the clicks that would teach the model about them. Section 1 shows where this ends: niche creators get no impressions and disappear from the catalog (See 1.4.3). A second failure sits in re-ranking. Re-ranking has its own new-creator boost, added to the relevance term. Its effect is an average, such as 1-2 slots per slate. So it cannot guarantee any slot. A rule such as "at least one new creator in every slate" needs a quota (See 6.7.2).

> PITFALL: Trying to reconcile 30 / 40 / 20 / 10 with the blend's 35 / 25 / 15 / 15 / 10. The first is a traffic policy for new-creator content, and two of its four parts are not retrieval sources. The second splits each request's candidate slots among five sources. They describe different things, so they need not agree.

**Same pattern elsewhere.** A startup posts its first job on a job board. It has no applicants, so co-application CF never returns it. In the same way, item-CF never returns a new creator's first video. Skills and title matching carries the job, because the posting is rich text. Any system that ranks by measured reactions needs a separate path for items with no measurements. Otherwise those items are never shown, so they are never measured.

#### Check yourself

1. Walk through how a new channel's first video gets its first impressions. Which mechanisms act before any view exists, and why do first impressions matter?
2. An online marketplace gets a new seller with no sales and no reviews. Name the four mechanisms in that setting. Which of them are retrieval sources?
3. A product manager asks for "at least one new-creator video in every slate". The team proposes a larger re-ranking boost. Will that work?

<details><summary>Answers</summary>

1. Popularity shows the video to a small slice of users set aside for exploration. Content-based matching places it next to existing high-quality videos in its category. Explore/exploit reserves a small share of traffic for low-confidence items like this one. A verified creator also gets an initial boost. All four act before any view exists. First impressions matter because they decide later visibility. The first reactions are the only measurements that the reaction-based parts of the system can read.
2. Popularity shows the new listings to exploratory shoppers. Content matching uses each listing's title, category and description. Explore/exploit gives a small share of traffic to low-confidence listings. A reputation boost goes to verified sellers. Only popularity and content matching are retrieval sources. Explore/exploit is an allocation rule, and the boost is a score adjustment.
3. No. A boost adds to the relevance term, so its effect is an average, such as 1-2 slots. Some slates will still have no new-creator video. A guarantee needs a quota: a slot reserved for a new-creator video, as with ads (See 6.7.2).

</details>

*Source: core 3.6 (New Creators); core 1.3 (Cold-Start Items and Embedding Quality); core 1.1 (The Feedback Loop Trap); core 5.3 (Business Constraints: What MMR Can and Cannot Guarantee); qa Q3, Q25, Q136.*

#### What to remember

- For a new user, item-CF and social return nothing. Content is thin, because it has only signup context. TTNN is weak at about 15% recall, and popularity works fully.
- For a new video, item-CF returns nothing, and TTNN is weak at about 30-40% recall. Content works fully. Popularity works if the video trends, and social only if the creator has followers.
- Item-CF needs two things: the video in the co-watch table, and one watched video as the lookup key. So it starts working after the first watch.
- A weak embedding exists, but it sits near its category average, because its ID part is untrained. A retrain on its clicks (about 100 or more) fixes that. Recomputing does not.
- A video moves to TTNN after about 100 clicks and relies on it after about 1,000. A user gets more TTNN weight from about 10 interactions, and TTNN dominates by about 100.
- A fixed 0.35 TTNN weight gives a new user 35 slots from a vector that millions share. So shift the weights by segment.
- New-creator traffic splits 30 / 40 / 20 / 10 among popularity, content, explore/exploit and a verified boost. This is a traffic policy, separate from the retrieval blend.

## 4.9 Retrieval architectures beyond two-tower

The two-tower model crosses user and item features only through a dot product of two vectors of 64 numbers (See 4.3.4). The limit exists because each video's vector must be computable without the user. Only then can all 3 billion vectors be precomputed and indexed. Some user-item interactions need more than one dot product. This module compares five designs that relax the limit. They differ in how much of the retrieval stage they replace. Two keep the index, two replace it, and one adds a stage after retrieval. The module ends with the question for this system: does it need any of them?

### 4.9.1 Alternatives and the pre-ranking stage

**The question.** Which designs remove or work around the dot-product limit of two-tower retrieval? And does this system need any of them?

> EXAMPLE: A user likes cooking videos and football videos, and rarely watches videos that mix the two. Use 2 numbers per vector instead of 64, so the arithmetic is visible.
>
> | Video | Vector | Score with one user vector (0.7, 0.7) | Best score with two user vectors (1, 0) and (0, 1) |
> |---|---|---|---|
> | pure cooking | (1, 0) | 0.7 | 1.0 |
> | pure football | (0, 1) | 0.7 | 1.0 |
> | cooking-football mix | (0.7, 0.7) | 0.98 | 0.7 |

With one user vector, the dot product ranks the mixed video first. No single user vector can put both pure videos above the mixed one, as long as both score above zero. The mixed vector is 0.7 times the cooking vector plus 0.7 times the football vector. So its score is 0.7 times the cooking score plus 0.7 times the football score. That sum is at least 1.4 times the smaller of the two scores, so the mixed video beats the weaker pure video. With two user vectors and the best of the two dot products, both pure videos score 1.0 and the mixed video scores 0.7. The best of K dot products is not a single dot product. So it can express a ranking that one vector cannot.

That is one kind of interaction that one dot product cannot represent. The five designs below handle such cases. They are grouped by how much of retrieval they change.

**Designs that keep the index.**

1. **Multi-interest** (MIND, Li et al., CIKM 2019; ComiRec, Cen et al., KDD 2020). The user tower outputs K vectors, one per interest. Each vector runs its own ANN query, and the K result lists are merged. A video's score is the largest of its K dot products. The video index does not change.
2. **Late interaction** (ColBERT, Khattab and Zaharia, SIGIR 2020). The item side keeps several vectors instead of one. In ColBERT, the query and each item keep one vector per token. A token is a word or a piece of a word. For each query vector, the scorer takes its best dot product among the item's vectors. The score is the sum of those best matches. The item vectors are still computed without the user, so they can still be precomputed.

A small late-interaction case: the query has 2 vectors, and the item has 3.

| | item vector a | item vector b | item vector c | best match |
|---|---|---|---|---|
| query vector 1 | 0.9 | 0.2 | 0.4 | 0.9 |
| query vector 2 | 0.1 | 0.3 | 0.8 | 0.8 |

The score is 0.9 + 0.8 = 1.7. Each query vector is matched to a different item vector. With one vector per item, both query vectors would be compared with the same vector.

**Designs that replace the index.**

3. **Tree-based index** (TDM, Zhu et al., KDD 2018; Deep Retrieval, Gao et al.). A learned tree over the items replaces the flat vector index. A query runs a beam search over it. Beam search keeps the best few nodes at each level and expands only their children. At each node, the system scores the (user, node) pair with any model, including a full cross model. This is affordable because beam search touches O(log N) nodes per query, against all N items. For example, a binary tree over 3 billion items has about 32 levels, because 2^32 is about 4.3 billion. The dot-product limit came from the number of items to score, so it disappears.
4. **Generative retrieval** (TIGER, Rajput et al., NeurIPS 2023). Each item gets a short discrete code: a short sequence of tokens. A transformer reads the user's history and generates the code of the next item. The user-item interaction happens inside the transformer's attention, which has no factorization limit. There is no vector index and no ANN search at all.

**A design that adds a stage.**

5. **Pre-ranking** (COLD, Wang et al., 2020). Retrieval stays a dot product, and it returns 1,000 to 10,000 candidates. A small cross model cuts them to a few hundred. The full ranker scores those. One example funnel: 3B -> 5,000 (dot product + ANN) -> 300 (light cross) -> 50 (DCNv2) -> 10.

The table gives the shapes of the two designs that keep the index, next to the two-tower model.

| Step | Two-tower (this system) | Multi-interest | Late interaction (ColBERT) |
|---|---|---|---|
| User side outputs | 1 vector of 64 numbers | K vectors of 64 numbers | 1 vector per query token |
| Item side stores | 1 vector of 64 numbers per video: 3B vectors | the same 3B vectors | 1 vector per token of each item |
| ANN search per request | 1 query | K queries, results merged | not covered here |
| Score of one item | 1 dot product | the largest of K dot products | the sum, over query vectors, of each one's best dot product |

<figure class="viz" id="viz-4-9-1-funnels">
<svg viewBox="0 0 720 284" role="img" aria-label="Two funnels: this system without a pre-ranking stage, and the same system with a pre-ranking stage">
<defs><marker id="arr-4-9-1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">This system: no pre-ranking stage</text>
<g stroke="var(--line)" fill="var(--soft)"><rect x="8" y="56" width="70" height="40" rx="6"/><rect x="158" y="56" width="70" height="40" rx="6"/><rect x="458" y="56" width="70" height="40" rx="6"/><rect x="608" y="56" width="70" height="40" rx="6"/></g>
<g font-size="15" font-weight="700" fill="var(--ink)" text-anchor="middle"><text x="43" y="81">3B</text><text x="193" y="81">100</text><text x="493" y="81">50</text><text x="643" y="81">10</text></g>
<g stroke="var(--mute)" stroke-width="2" marker-end="url(#arr-4-9-1)"><path d="M80 76 H154"/><path d="M230 76 H454"/><path d="M530 76 H604"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="118" y="50">dot product</text><text x="118" y="66">+ ANN</text><text x="343" y="66">DCNv2</text><text x="567" y="66">re-rank</text></g>
<text x="8" y="122" font-size="13" fill="var(--ink)">Cross-model scoring per request: DCNv2 scores all 100 candidates.</text>
<text x="8" y="152" font-size="14" font-weight="700" fill="var(--ink)">With a pre-ranking stage (COLD, Wang et al., 2020)</text>
<g stroke="var(--line)" fill="var(--soft)"><rect x="8" y="188" width="70" height="40" rx="6"/><rect x="158" y="188" width="70" height="40" rx="6"/><rect x="458" y="188" width="70" height="40" rx="6"/><rect x="608" y="188" width="70" height="40" rx="6"/></g>
<rect x="308" y="188" width="70" height="40" rx="6" fill="var(--soft)" stroke="var(--c2)" stroke-width="2.5"/>
<g font-size="15" font-weight="700" fill="var(--ink)" text-anchor="middle"><text x="43" y="213">3B</text><text x="193" y="213">5,000</text><text x="343" y="213">300</text><text x="493" y="213">50</text><text x="643" y="213">10</text></g>
<g stroke="var(--mute)" stroke-width="2" marker-end="url(#arr-4-9-1)"><path d="M80 208 H154"/><path d="M380 208 H454"/><path d="M530 208 H604"/></g>
<path d="M230 208 H304" stroke="var(--c2)" stroke-width="2.5" marker-end="url(#arr-4-9-1)"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="118" y="182">dot product</text><text x="118" y="198">+ ANN</text><text x="268" y="198">light cross</text><text x="418" y="198">DCNv2</text><text x="567" y="198">re-rank</text></g>
<text x="8" y="254" font-size="13" fill="var(--ink)">Cross-model scoring per request: a light cross model scores 5,000, then DCNv2 scores 300.</text>
<text x="8" y="274" font-size="13" fill="var(--ink)">Pre-ranking is needed only when retrieval returns thousands of candidates.</text>
</svg>
<figcaption>Top: this system's funnel, where DCNv2 crosses all 100 retrieved candidates. Bottom: the funnel with a pre-ranking stage (magenta), where retrieval returns thousands and a light cross model cuts them first.</figcaption>
</figure>

**This system.** It has no pre-ranking stage. Retrieval returns 100 candidates. DCNv2 scores all 100 with its cross network inside its 100ms budget. So the user-item crosses happen in ranking. This is a valid design at this funnel width. Pre-ranking is needed when retrieval returns thousands of candidates and the ranker cannot afford to score all of them. This system also uses one user vector and an IVF_PQ vector index (See 4.5.4). So it uses none of the five designs.

> FIXED: Earlier versions of these notes had no material on designs beyond two-tower. They presented 3B -> 100 -> 50 -> 10 as the only shape of the funnel. That funnel is one valid design. A system whose retrieval returns thousands of candidates adds a pre-ranking stage, and other systems replace the index itself.

**Choosing among them.** The choice follows from what the system needs.

| Need | Design |
|---|---|
| Richer crosses without touching retrieval | Pre-ranking, if retrieval returns thousands. Otherwise let the ranker cross, as this system does |
| More than one dot product per item, with the same index | Multi-interest |
| No dot-product limit at retrieval itself | A tree-based index or generative retrieval. Both replace the index |

**The rule.** Pre-ranking changes the least. It leaves retrieval alone, and its cost is bounded by the candidate count chosen for it. Tree-based and generative retrieval remove the dot-product limit entirely. Their cost is replacing the index.

**What goes wrong.** Two moves solve a problem this system does not have. The first is adding pre-ranking to a funnel that retrieves 100. There are no thousands of candidates to cut. The stage would also add a model call to a request with about 10ms unallocated (See 1.3.1). The second is replacing the index only to get richer crosses. The ranker already crosses all 100 candidates, and the cost of a tree or a generative model is a new index.

**Same pattern elsewhere.** ColBERT keeps one vector per token on both sides, so it suits text: a search query scored against text documents. The rule that limits the two-tower model holds there too. Each document's vectors must be computable without the query, or they cannot be precomputed and indexed. In every domain, these designs trade how much of retrieval they replace against how rich an interaction they allow.

#### Check yourself

1. Walk through why a tree-based index allows a full cross model at retrieval, while two-tower retrieval does not.
2. An online store's retrieval returns 8,000 products per request, and its ranker can afford to score about 400. Which design fits, and what does the funnel look like?
3. A teammate proposes adding pre-ranking to this system "to get richer crosses". What does the system gain, and what does it cost?

<details><summary>Answers</summary>

1. Two-tower retrieval must be able to score all 3 billion items. So each item's vector must be precomputed without the user, and the score is limited to a dot product. A tree-based index scores only the nodes that beam search visits, O(log N) of them. A binary tree over 3 billion items has about 32 levels. So the system can afford any model at each node, including a full cross model on (user, node). The limit came from the number of items to score, and the tree removes that number.
2. Pre-ranking. Retrieval keeps its dot product and returns 8,000 products. A small cross model cuts them to about 400, and the full ranker scores those 400. The funnel is 8,000 -> about 400 -> the ranker's output. Pre-ranking changes the least, because retrieval stays as it is. The light model's cost is bounded by the 8,000 candidates it is given.
3. It gains almost nothing. Retrieval returns 100 candidates, and DCNv2 already crosses all 100 inside its 100ms budget. Pre-ranking exists to cut thousands to hundreds, and there are no thousands here. It would add a model call to a request with only about 10ms unallocated. Pre-ranking makes sense only if retrieval is changed to return thousands.

</details>

*Source: core 3.8 (all sections); core 3.2 (What Can Be Crossed Inside a Two-Tower Model); core 3.3 (Algorithm Selection); core 6.3 (Latency Budget and Breakdown); review R02 #8, R02 #7.*

#### What to remember

- Two-tower retrieval crosses user and item only through a dot product of 64 numbers. This is because each video's vector must be computable without the user.
- Multi-interest (K user vectors; the score is the largest of K dot products) and late interaction (several vectors per item) keep the index.
- A tree-based index and generative retrieval replace the index, so they remove the dot-product limit. A tree visits O(log N) nodes per query, and a transformer generates the next item's code.
- Pre-ranking changes the least: 3B -> 5,000 (dot product + ANN) -> 300 (light cross) -> 50 (DCNv2) -> 10.
- This system has no pre-ranking stage. Retrieval returns 100, and DCNv2 crosses all 100 inside its budget.
- The funnel 3B -> 100 -> 50 -> 10 is one valid design. Pre-ranking is needed only when retrieval returns thousands.

## 4.10 Evaluating retrieval

Retrieval's job is coverage. It must put the videos the user would engage with into the 100 candidates. This matters because no later stage can recover a video that retrieval missed (See 9.3.2). This module explains how that job is measured. The metric is Recall@K. A recall number only means something with two details attached: which system was evaluated, and which users the number describes. The first topic covers both details. The second compares the two-tower model alone with all five sources blended, one user segment at a time.

### 4.10.1 Recall@K and segment reporting

**The question.** Which metric measures retrieval? And why is one overall recall number not enough?

> EXAMPLE: One user in the eval set engaged with 4 videos in the test window. Those 4 are the relevant items for this user. Retrieval returns its 100 candidates for the user, and 3 of the 4 are among them. So Recall@100 for this user is 3 / 4 = 75%.

The metric follows from that example:

```
Recall@K = relevant items in the top K / all relevant items      K = 100 here
```

The eval set fixes what counts as relevant, such as a click or a watch of more than 30 seconds. A stricter label gives fewer relevant items per user (See 7.2.1).

**Evaluate the system that ships.** Production retrieval is the model plus the ANN index, and the index is approximate. Exact search scores every video and returns the model's true top 100. The index skips most of the catalog to stay inside its latency budget, so it misses some of those videos. Two numbers illustrate the gap: exact search gives Recall@100 = 65%, and the shipped index gives 61%. A team that evaluates with exact search expects 65%. Then it ships, sees 61%, and looks for a bug that does not exist. Exact search is also usually infeasible. 3 billion videos times a 100,000-user eval set is 3e14 scores.

**Two numbers called recall.** ANN recall is the share of the exact-search top 100 that the index returns for the same query vector. It measures only what the index loses (See 4.5.2). Recall@100 is the share of the user's relevant items among the 100 candidates. It measures the whole retrieval system against the videos users actually engaged with, so it includes the model's errors as well as the index's. The two can have similar values, but one cannot replace the other. So name which one every time.

**Segments.** Users are split into three segments by history depth: how many interactions they have.

| Segment | History | Share of traffic | Recall@100, all sources blended |
|---|---|---|---|
| Warm | 500+ interactions | about 20% | about 75% |
| Regular | 10-499 | about 70% | about 65% |
| New | fewer than 10 | about 10% | about 45% |
| Overall | | | about 65% |

The overall figure is weighted by traffic. 0.2 x 75 + 0.7 x 65 + 0.1 x 45 = 15 + 45.5 + 4.5 = 65.0. The plain mean of the three rows is 61.7, and it is wrong, because regular users carry 70% of the traffic. An overall figure can also never exceed its best segment. Two reasons follow for reporting every segment.

1. **An overall number can hide a broken segment.** A second system has 90% / 66% / 10%. Its overall recall is 0.2 x 90 + 0.7 x 66 + 0.1 x 10 = 18 + 46.2 + 1 = 65.2. Its new users get 10% recall, so its cold-start path is broken. The overall number cannot show it, because new users are a tenth of the traffic.
2. **A real gain in a small segment looks like noise.** A cold-start fix lifts new-user recall from 45% to 65%, a 20-point gain. The overall number changes by 0.10 x 20 = 2 points, from 65% to 67%. Week-to-week variation in recall is often 1-2 points. So the overall figure cannot tell the win apart from noise.

<figure class="viz" id="viz-4-10-1-mix">
<div class="ctl"><button type="button" data-p="0">Typical: 75 / 65 / 45</button><button type="button" data-p="1">Broken cold path: 90 / 66 / 10</button><button type="button" data-p="2">New users improved: 75 / 65 / 65</button></div>
<div class="ctl"><span><label for="s4101w">Warm</label> <input type="range" id="s4101w" min="0" max="100" step="1" value="75"> <output id="o4101w"></output></span><span><label for="s4101r">Regular</label> <input type="range" id="s4101r" min="0" max="100" step="1" value="65"> <output id="o4101r"></output></span><span><label for="s4101n">New</label> <input type="range" id="s4101n" min="0" max="100" step="1" value="45"> <output id="o4101n"></output></span></div>
<svg viewBox="0 0 720 322" role="img" aria-label="Recall at 100 per user segment, drawn with width equal to the segment's share of traffic, and the traffic-weighted overall recall"></svg>
<figcaption>Bar width is the segment's share of traffic, and bar height is its Recall@100. The magenta line is the traffic-weighted overall recall. The broken cold-start path still reads 65.2% overall, and a 20-point gain for new users moves the line by 2 points.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-10-1-mix'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const sl=['w','r','n'].map(k=>f.querySelector('#s4101'+k)),out=['w','r','n'].map(k=>f.querySelector('#o4101'+k));
const share=[0.2,0.7,0.1],name=['warm','regular','new'],P=[[75,65,45],[90,66,10],[75,65,65]];
const X0=70,WD=560,Y0=262,SC=2;
const draw=()=>{const v=sl.map(s=>+s.value);out.forEach((o,i)=>{o.textContent=v[i]+'%'});
bs.forEach(b=>{b.setAttribute('aria-pressed',String(P[+b.dataset.p].every((x,i)=>x===v[i])))});
const ov=v.reduce((a,x,i)=>a+x*share[i],0),mean=(v[0]+v[1]+v[2])/3;
let s=`<text x="8" y="20" font-size="14" fill="var(--ink)">Overall = 0.2 x ${v[0]} + 0.7 x ${v[1]} + 0.1 x ${v[2]} = ${ov.toFixed(1)}%</text>`;
s+=`<text x="8" y="40" font-size="14" fill="var(--mute)">Plain mean of the three rows: ${mean.toFixed(1)}% (wrong: it ignores the traffic shares)</text>`;
[0,25,50,75,100].forEach(t=>{const y=Y0-t*SC;s+=`<line x1="${X0}" y1="${y}" x2="${X0+WD}" y2="${y}" stroke="var(--line)"/><text x="${X0-6}" y="${y+4}" text-anchor="end" font-size="13" fill="var(--mute)">${t}%</text>`});
let x=X0;v.forEach((r,i)=>{const w=WD*share[i],h=r*SC;
s+=`<rect x="${x+1}" y="${Y0-h}" width="${w-2}" height="${h}" fill="var(--c1)" fill-opacity="0.35" stroke="var(--c1)"/>`;
s+=`<text x="${x+w/2}" y="${Y0+18}" text-anchor="middle" font-size="13" fill="var(--ink)">${name[i]}: ${r}%</text><text x="${x+w/2}" y="${Y0+34}" text-anchor="middle" font-size="13" fill="var(--mute)">${Math.round(share[i]*100)}% of traffic</text>`;x+=w});
const yo=Y0-ov*SC;
s+=`<line x1="${X0}" y1="${yo}" x2="${X0+WD}" y2="${yo}" stroke="var(--c2)" stroke-width="3"/><text x="${X0+WD+6}" y="${yo-3}" font-size="13" fill="var(--c2)">overall</text><text x="${X0+WD+6}" y="${yo+13}" font-size="13" fill="var(--c2)">${ov.toFixed(1)}%</text>`;
s+=`<text x="${X0}" y="${Y0+54}" font-size="13" fill="var(--mute)">Bar width = share of traffic. Bar height = Recall@100.</text>`;
svg.innerHTML=s};
bs.forEach(b=>b.addEventListener('click',()=>{P[+b.dataset.p].forEach((x,i)=>{sl[i].value=x});draw()}));
sl.forEach(s=>s.addEventListener('input',draw));draw()})();
</script>
</figure>

> WEAK: These two are easy to confuse: an overall number that hides a broken segment, and an overall number that hides a real gain. Both are reasons to report by segment, but they fit different situations. A team that shipped a cold-start fix and saw no change in the overall number has the second situation. The answer needs the arithmetic. New users are 10% of traffic, so a 20-point gain adds only 0.10 x 20 = 2 points overall. A conclusion that stops before that number is not yet supported.

**The rule.** Report "65% overall; 75 / 65 / 45 for warm / regular / new". Do not report a bare "recall is 65%". A bare number is ambiguous, and a warm-user 75% can be quoted as if it were the overall figure. Also say which split a number comes from. The split above is by history depth. Section 1 used a split by what is cold: warm users, new users and new videos (See 1.3.3). In that split, new videos reach 30-40% with TTNN alone and 40-50% with all sources. The history-depth split is the one to quote per user segment. The full treatment of offline metrics is in section 7 (See 7.3.2).

**What goes wrong.** Each reason has a cost. A team that reads only the overall number can run a system whose new users get 10% recall, while the dashboard shows 65.2%. Another team can ship a fix that lifts new users by 20 points. The overall line moves by 2 points, inside the weekly variation, so the team concludes that the fix did nothing.

**Same pattern elsewhere.** A job site ships a change aimed at new graduates, who are 5% of its users. The overall application rate rises by 1 point. If nobody else changed, graduates rose by about 1 / 0.05 = 20 points. So the per-segment numbers are needed, to confirm that the gain sits in that segment and nothing else moved. Any average over a mixed population weights each group by its size. So a small group needs its own line in the report.

#### Check yourself

1. Walk through how the overall 65.0% is computed from 75 / 65 / 45. Why is 61.7% wrong?
2. A music app's new listeners are 8% of its traffic. A cold-start change lifts their Recall@100 from 30% to 55%. By how much does the overall number change? Would a dashboard with 1-2 points of weekly variation show it?
3. A dashboard says "recall 75%". Last quarter's report said "recall 65%". What do you ask before calling it a 10-point improvement?

<details><summary>Answers</summary>

1. Multiply each segment's recall by its share of traffic, then add. 0.2 x 75 = 15, 0.7 x 65 = 45.5 and 0.1 x 45 = 4.5, so the total is 65.0. The plain mean (75 + 65 + 45) / 3 = 61.7 gives each segment the same weight. But regular users are 70% of traffic and new users only 10%. So the plain mean gives new users too much weight and regular users too little.
2. The segment gains 25 points, and 0.08 x 25 = 2.0 points overall. That is inside the weekly variation of 1-2 points, so the overall number cannot show the gain. The per-segment table shows it.
3. Ask which segment and which split each number describes. 75% matches the warm-user figure, and 65% matches the overall one, so the two may not be comparable at all. Also ask whether both were measured on the system that ships, the model plus the ANN index.

</details>

*Source: core 6.1 (Building the Offline Eval Set; Core Metrics: Recall@K); core 6.4 (Coverage by User Segment); core 3.5 (Multiple Retrieval Sources); core 3.3 (Algorithm Selection: what "recall" means in this part); qa Q108, Q109, Q112; review R01 #18; weakness 06 (reasoning stops one step before the deciding number).*

### 4.10.2 Coverage by segment, TTNN alone vs blended

**The question.** How much do the other four sources add on top of the two-tower model, in each user segment?

> EXAMPLE: Recall@100 by segment, measured twice: with TTNN alone, and with all five sources blended.
>
> | Segment | History | TTNN alone | All five sources | Gain in points | Relative gain |
> |---|---|---|---|---|---|
> | Warm | 500+ | 70% | 75% | +5 | +7% |
> | Regular | 10-499 | 50% | 65% | +15 | +30% |
> | New | fewer than 10 | 15% | 45% | +30 | +200% |
> | Average | | 50% | 65% | +15 | +30% |

The relative gain divides the gain by the TTNN-alone value. For warm users it is 5 / 70 = 7%, and for new users it is 30 / 15 = 200%. Each segment gains a different amount, for a reason tied to its history:

1. Warm users have long histories. TTNN has a lot to read, so it alone reaches 70%. Item-CF finds many of the same videos as TTNN, so it adds little that is new (See 4.6.4). The other sources add 5 points.
2. Regular users have 10-499 interactions. TTNN has less history to read and reaches 50%. The other sources cover part of what TTNN misses, and they add 15 points.
3. New users have fewer than 10 interactions. TTNN's vector is close to one that millions of users share, so it reaches 15% (See 4.8.1). Content and popularity need no history, and item-CF works from the first watch on. Together they add 30 points, which triples recall.

<figure class="viz" id="viz-4-10-2-segments">
<svg viewBox="0 0 720 252" role="img" aria-label="Recall at 100 by user segment, for the two-tower model alone and for all five sources blended">
<rect x="300" y="10" width="14" height="12" fill="var(--mute)" fill-opacity="0.45"/><text x="320" y="21" font-size="13" fill="var(--ink)">TTNN alone</text>
<rect x="420" y="10" width="14" height="12" fill="var(--c2)" fill-opacity="0.75"/><text x="440" y="21" font-size="13" fill="var(--ink)">all five sources</text>
<g font-size="14" fill="var(--ink)"><text x="8" y="62">warm (500+)</text><text x="8" y="116">regular (10-499)</text><text x="8" y="170">new (under 10)</text><text x="8" y="224">average</text></g>
<g fill="var(--mute)" fill-opacity="0.45"><rect x="150" y="40" width="280" height="16"/><rect x="150" y="94" width="200" height="16"/><rect x="150" y="148" width="60" height="16"/><rect x="150" y="202" width="200" height="16"/></g>
<g fill="var(--c2)" fill-opacity="0.75"><rect x="150" y="60" width="300" height="16"/><rect x="150" y="114" width="260" height="16"/><rect x="150" y="168" width="180" height="16"/><rect x="150" y="222" width="260" height="16"/></g>
<g font-size="13" fill="var(--ink)"><text x="436" y="53">70%</text><text x="456" y="73">75%</text><text x="356" y="107">50%</text><text x="416" y="127">65%</text><text x="216" y="161">15%</text><text x="336" y="181">45%</text><text x="356" y="215">50%</text><text x="416" y="235">65%</text></g>
<g font-size="13" fill="var(--ink)"><text x="560" y="63">+5 points (+7%)</text><text x="560" y="117">+15 points (+30%)</text><text x="560" y="171">+30 points (+200%)</text><text x="560" y="225">+15 points (+30%)</text></g>
</svg>
<figcaption>Recall@100 by user segment, for TTNN alone (grey) and all five sources blended (magenta). The blend adds 5 points for warm users and 30 points for new users.</figcaption>
</figure>

**The rule.** Multiple sources help new users most: +30 points, +200% relative. They add little for warm users. The blend does not improve TTNN itself. The other sources cover the users that TTNN has no history for. So adding sources beats tuning one model when cold users are a large share of traffic.

**Dashboard targets.** A daily dashboard tracks each segment against a target. Warm users: 75% or more. TTNN alone reaches 70%, so TTNN carries most of it, and blending supplies the last 5 points. Regular users: 65% or more, which needs multiple sources. Cold users: 45% or more, where multiple sources are critical.

**What goes wrong.** Reading only the average gain. The average rises from 50% to 65%, a 30% relative gain, and that looks like a moderate gain for everyone. In fact it is 5 points for warm users and a tripling for new users. A team that judges a new source on warm users alone sees at most 5 points, and so underrates it.

#### Check yourself

1. Walk through why new users gain 30 points from the blend, while warm users gain only 5.
2. A news app grows fast, so new readers are 30% of its traffic and warm readers 70%. TTNN alone reaches 60% for warm readers and 20% for new readers. With more sources, warm readers reach 65% and new readers 50%. How much does overall recall rise, and which segment supplies most of the rise?
3. In this system, average recall rises from about 50% to 65%. Which segment contributes most of that rise: the one with the largest gain per user, or another one? Show the arithmetic.

<details><summary>Answers</summary>

1. For warm users, TTNN has a long history to read and already reaches 70%. The other sources can add only what TTNN misses, and they add 5 points. For new users, TTNN's vector is close to one that millions share, so it reaches 15%. Content and popularity need no history, and item-CF works from the first watch. So they find videos that TTNN cannot, and recall rises from 15% to 45%.
2. Before: 0.7 x 60 + 0.3 x 20 = 42 + 6 = 48.0. After: 0.7 x 65 + 0.3 x 50 = 45.5 + 15 = 60.5. The rise is 12.5 points. Warm readers supply 0.7 x 5 = 3.5 points, and new readers supply 0.3 x 30 = 9.0 points. New readers supply most of it, because they gain the most and they are a large share of traffic.
3. TTNN alone, weighted by traffic: 0.2 x 70 + 0.7 x 50 + 0.1 x 15 = 14 + 35 + 1.5 = 50.5. Blended: 65.0. The rise is 14.5 points. Warm users supply 0.2 x 5 = 1.0, regular users 0.7 x 15 = 10.5, and new users 0.1 x 30 = 3.0. Regular users supply most of the rise, because they are 70% of traffic. New users gain the most per user but are only 10% of traffic. This is the same arithmetic that makes a new-user gain hard to see in the overall number (See 4.10.1).

</details>

*Source: core 6.4 (Why Multiple Sources Matter; Coverage by User Segment; Production Tuning; Two Designs); core 3.5 (Multiple Retrieval Sources); core 6.1 (Core Metrics: Recall@K); qa Q63, Q138; review R01 #18.*

#### What to remember

- Recall@100 = relevant items among the 100 candidates / all relevant items. It measures the whole retrieval system against the videos users actually engaged with.
- Evaluate the system that ships, the model plus the ANN index. Exact search overstates recall (illustratively 65% against 61% shipped) and would need 3e14 scores.
- ANN recall is a different number: the share of the exact-search top 100 that the index returns. It measures only the index.
- Segments by history: warm 500+ (about 20% of traffic), regular 10-499 (about 70%), new under 10 (about 10%). Blended recall is 75 / 65 / 45, and the traffic-weighted overall is 65.0.
- 90 / 66 / 10 also reads about 65% overall, and a 20-point new-user gain moves the overall number by 2 points. So report "65% overall; 75 / 65 / 45 for warm / regular / new".
- TTNN alone against all sources: warm 70% to 75%, regular 50% to 65%, new 15% to 45%, average 50% to 65%. New users gain the most.
- Name the split. By history depth as above, or by what is cold, where new videos reach 30-40% with TTNN alone and 40-50% blended.

## 4.11 Debugging low recall

Many different faults produce the same symptom: Recall@100 falls, or CTR falls right after a retrain. A broken index, a reset parameter, a changed eval set, a dead source and a worse model all look alike on a dashboard. This module shows how to tell them apart. The first topic is the most common case, a CTR drop right after an index rebuild. The second gives a general ladder of four measurements, each of which rules out a group of causes. The third lists the fixes for a recall shortfall that is real.

### 4.11.1 CTR drop after an index rebuild

**The question.** The team retrains the two-tower model and rebuilds the FAISS index. Right after the deploy, CTR drops 5%. In what order should the causes be checked?

> EXAMPLE: A retrain on a normal day.
>
> | Time | Event |
> |---|---|
> | 13:00 | the two-tower model retrains on the last 6 hours of clicks |
> | 14:00 | the FAISS index is rebuilt from the new video embeddings |
> | 15:00 | the new user tower and the new index go live |
> | 15:30 | CTR is down 5% |

Four causes fit this symptom. Check them in this order:

1. **L2 normalization mismatch.** Check this first. The index must be built from normalized video vectors, and each user vector must be normalized at query time (See 4.5.1). A mismatch changes the results of every query, and no error is raised. If the videos were not normalized at build time, every distance is wrong. If only the query skips the step, its length changes which clusters an L2 index searches. It is the most likely cause right after a retrain. It is also the fastest to verify: confirm that the vectors were normalized both at index build and at query time. A sudden drop points to a systematic error like this one, because model degradation is gradual.
2. **Hyperparameter drift.** If normalization is right, check nprobe and nlist (See 4.5.2). nprobe is the number of clusters a query searches, and its FAISS default is 1. With nlist = 1M clusters, each cluster holds about 3,000 videos. So nprobe = 10 scans about 30,000 videos, and a silent reset to 1 scans about 3,000. The query then misses candidates, and recall falls. A changed nlist gives a cluster structure different from the one the index was built for. Both are fast to check and cheap to fix.
3. **Index corruption or staleness.** This is less likely, but catastrophic if true. Did the rebuild finish? Does the serving layer point at the new index? A stale index is a deployment bug. The new user tower then queries an index built from old embeddings. Those embeddings live in the old space, so the index returns wrong neighbours with no error (See 4.5.6). A corrupt index comes from an interrupted rebuild.
4. **Model quality.** Check this last. If recall is healthy and CTR still dropped, the new model really is worse. If recall is bad, model quality does not matter yet, so fix the index first.

<figure class="viz" id="viz-4-11-1-order">
<svg viewBox="0 0 720 342" role="img" aria-label="The four checks after a CTR drop that follows an index rebuild, in order from systematic error to model">
<g fill="var(--soft)" stroke="var(--line)"><rect x="8" y="86" width="704" height="70" rx="8"/><rect x="8" y="164" width="704" height="70" rx="8"/><rect x="8" y="242" width="704" height="70" rx="8"/></g>
<rect x="8" y="8" width="704" height="70" rx="8" fill="var(--soft)" stroke="var(--c2)" stroke-width="2.5"/>
<g font-size="14" font-weight="700" fill="var(--ink)"><text x="22" y="31">1. L2 normalization mismatch (systematic error)</text><text x="22" y="109">2. nprobe or nlist changed (parameters)</text><text x="22" y="187">3. Index stale or corrupt (infrastructure)</text><text x="22" y="265">4. The new model is worse (model)</text></g>
<g font-size="13" fill="var(--ink)">
<text x="22" y="51">Most likely right after a retrain. It changes every query's results, and raises no error.</text>
<text x="22" y="69">Verify: vectors normalized at index build and at query time.</text>
<text x="22" y="129">A reset to the FAISS default nprobe of 1 scans about 3,000 videos, against about 30,000 at 10.</text>
<text x="22" y="147">Verify: nprobe and nlist match the tuned values, 10 and 1M.</text>
<text x="22" y="207">Less likely, but catastrophic: serving may still query an index built from old embeddings.</text>
<text x="22" y="225">Verify: the rebuild finished, and serving points at the new index.</text>
<text x="22" y="285">Only if recall is healthy and CTR still dropped.</text>
<text x="22" y="303">The most expensive investigation, and meaningless while the index is broken.</text>
</g>
<text x="8" y="334" font-size="14" fill="var(--ink)">Order: systematic error -> parameters -> infrastructure -> model.</text>
</svg>
<figcaption>The checks after a CTR drop that follows an index rebuild, top to bottom. The cheap and likely checks come first, and the model comes last.</figcaption>
</figure>

**The rule.** Check in the order systematic error -> parameters -> infrastructure -> model. The order puts the cheapest and most likely checks first. Investigating model quality is the most expensive check, and its result means nothing while the index is broken.

**What goes wrong.** Engineers commonly start with "the new model is worse". That is the most expensive investigation, and usually the wrong one. A team can compare model versions at length while the real cause is a skipped normalization step, the fastest check on the list.

> PITFALL: Concluding "the new model is worse" from the CTR drop alone. A broken index lowers CTR for any model, so a model comparison means nothing until checks 1-3 pass. If recall is bad, fix the index first.

**Same pattern elsewhere.** A RAG system re-embeds its documents with a new embedding model and rebuilds its vector index. Answers get worse the same day. The same order applies. First, check that the documents and the questions are normalized the same way. Second, check the index parameters. Third, check that the rebuild finished and that the service queries the new index. A question embedded by the new model and searched in the old index returns wrong passages with no error. Only then compare the embedding models. When a metric drops right after a deploy, check what the deploy changed before blaming the model.

#### Check yourself

1. Walk through the four checks in order. For each one, say why it sits at that position.
2. A RAG team switches to a new embedding model, re-embeds all documents and rebuilds the index. The next day, the share of correctly answered questions falls sharply. Which check comes first, and why is a sudden fall a clue?
3. All four checks pass: normalization matches, nprobe and nlist are as tuned, the new index is live, and Recall@100 is healthy. CTR is still down 5%. What do you conclude?

<details><summary>Answers</summary>

1. First, normalization. It is the most likely cause right after a retrain, and it is the fastest to verify. A mismatch changes the results of every query with no error. Second, nprobe and nlist. A silent reset of nprobe to 1 scans about 3,000 videos instead of about 30,000. Both settings are fast to check. Third, a stale or corrupt index. It is less likely, but catastrophic. Confirm that the rebuild finished and that serving points at the new index. Last, the model: the most expensive investigation, and meaningless while the index is broken.
2. Normalization comes first: the documents and the questions must be normalized the same way. A sudden fall right after the deploy points to a systematic error, such as this one or a stale index. Model degradation is gradual. So compare the two embedding models only after those checks pass.
3. The new model really is worse. The index delivers healthy recall, so the cause is the model itself. Only at this point is model quality the right diagnosis.

</details>

*Source: core 3.3 (Troubleshooting (CTR drops after rebuild); Index Sizing and Parameter Tuning; FAISS Rebuild Frequency and Model Retraining Coupling; Recompute vs Retrain); qa Q61; review R02 #12.*

### 4.11.2 Diagnosing low recall: the measurement ladder

**The question.** Recall@100 is low, or it just dropped. Which measurements separate the possible causes?

> EXAMPLE: After a retrain, Recall@100 falls from 65% to 52%. Candidate causes include a changed eval set, a broken index, a dead source, wrong cold-start weights and a worse model. Every one of them can produce the same 52%.

Naming the causes is the easy part. The skill is to find, for each pair of causes, a measurement that comes out differently. So measure the inputs to the number. The number itself looks the same under every cause. Four measurements do this, cheapest first. Steps 1 and 2 test the two-tower model with its index. Step 3 brings in the other sources, and step 4 splits the users into segments.

1. **Measurement or model?** Score the old model on the new eval set. This is one command. If the old model's recall also dropped, no model change is involved. The data moved: the eval window, the label definition, the user filter, the label join, or K. Also confirm that the eval runs the model plus the ANN index (See 4.10.1). If the old model is unchanged, go to step 2.
2. **Index or model?** On a sample of a few hundred users, rerun retrieval with exact search over embeddings freshly computed by the current model. If recall jumps, the model ranks the right videos and the index loses them. Then check the index causes: normalization, nprobe and nlist, an index built from old embeddings, and an unfinished rebuild (See 4.11.1). If recall stays low, the index is not the cause, and steps 3 and 4 find where the shortfall sits. A higher nprobe is no stand-in for this rerun. It searches the same stored vectors, so it cannot show an index built from unnormalized or old embeddings, and with IVF_PQ it keeps the compression loss.
3. **Which source?** Break recall down by source, before and after deduplication. If TTNN alone is fine and the blend dropped, a source is down, the weights changed, or deduplication shifted the mix (See 4.6.4).
4. **Which segment?** Break recall down by user segment, and check the segment mix.
   - Per-segment recall is flat and the average is down: nothing is broken. The traffic mix moved.
   - Only cold segments are down: look at the cold-start sources or the segment weights.
   - Warm users are down too: look at TTNN training. The causes are a temperature or learning-rate plateau (See 2.2.7), a missing logQ correction (See 2.2.4), label noise, or no mined hard negatives (See 4.4.2).

In the example, step 2 decides. Exact search on 1,000 users gives 64%, close to the old 65%. So the embeddings still rank the right videos, and the index is losing them.

The traffic-mix case needs numbers. Each segment keeps its recall of 75 / 65 / 45. But new users grow from 10% to 20% of traffic, and warm users fall to 15% and regular users to 65%. The average becomes 0.15 x 75 + 0.65 x 65 + 0.20 x 45 = 11.25 + 42.25 + 9.0 = 62.5. Before, it was 65.0. In this case step 1 also shows a drop for the old model, because the user population is part of the eval data. The step 1 list shows no change, so step 4 finds which part of the data moved.

<figure class="viz" id="viz-4-11-2-ladder">
<div class="ctl"><button type="button" data-s="0">Labels changed</button><button type="button" data-s="1">Index broken</button><button type="button" data-s="2">Source down</button><button type="button" data-s="3">Cold weights wrong</button><button type="button" data-s="4">TTNN training</button><button type="button" data-s="5">Traffic mix moved</button></div>
<svg viewBox="0 0 720 360" role="img" aria-label="The four measurements of the debugging ladder and what each one reads in the chosen scenario"></svg>
<figcaption>Pick a scenario. Each row is one measurement, cheapest first. The magenta row is the measurement that identifies the cause, and grey rows are not needed. Only the index and traffic-mix scenarios carry numbers from the text.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-11-2-ladder'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const R=['1. Score the old model on the new eval set','2. Rerun a user sample with exact search','3. Recall by source, before and after dedup','4. Recall by segment, and the segment mix'];
const SK='Not needed: an earlier step found the cause.',NM='Not needed: no model or index change is involved.';
const S=[
{t:'Scenario: the label definition in the eval set changed',r:[['hit','Old model also dropped -> no model is involved; the data moved.'],['skip',SK],['skip',SK],['skip',SK]],c:'check the eval window, label definition, user filter, label join and K.'},
{t:'Scenario: query vectors are not normalized after the retrain',r:[['pass','Old model unchanged -> a model or index change is involved; go on.'],['hit','Exact search 64%, shipped index 52% -> recall jumps, so the index loses items.'],['skip',SK],['skip',SK]],c:'check normalization, nprobe and nlist, old embeddings, and the rebuild.'},
{t:'Scenario: the content source stopped returning candidates',r:[['pass','Old model unchanged -> go on.'],['pass','Exact search gives no jump -> the index is fine; go on.'],['hit','TTNN alone fine, blend down -> a source is down, weights changed, or dedup shifted the mix.'],['skip',SK]],c:"check each source's output, the weights, and the post-dedup mix."},
{t:'Scenario: new users are served with the warm-user weights',r:[['pass','Old model unchanged -> go on.'],['pass','Exact search gives no jump -> the index is fine; go on.'],['pass','TTNN alone fine, blend down -> a source, the weights or dedup; go on.'],['hit','Only new users dropped -> cold-start sources or segment weights.']],c:"check each segment's weights against the sources that work for it."},
{t:'Scenario: the retrain stalled on a learning-rate plateau',r:[['pass','Old model unchanged -> the new model is involved; go on.'],['pass','Exact search gives no jump -> not the index; go on.'],['pass','TTNN alone dropped too -> no single source explains it; go on.'],['hit','Warm users dropped too -> TTNN training.']],c:'check temperature or learning rate, logQ, label noise, mined negatives.'},
{t:'Scenario: new users grew from 10% to 20% of traffic',r:[['pass','Old model also dropped -> the data moved, but the step 1 list shows no change; go on.'],['skip',NM],['skip',NM],['hit','Each segment 75 / 65 / 45 as before; average 65.0 -> 62.5 -> the mix moved.']],c:'nothing is broken; report recall per segment.'}];
const draw=k=>{bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.s===k)));const sc=S[k];
let s=`<text x="8" y="22" font-size="15" fill="var(--ink)">${sc.t}</text>`;
R.forEach((n,i)=>{const y=36+i*72,st=sc.r[i][0],hit=st==='hit',sk=st==='skip',cl=sk?'var(--mute)':'var(--ink)';
s+=`<rect x="8" y="${y}" width="704" height="62" rx="8" fill="var(--soft)" stroke="${hit?'var(--c2)':'var(--line)'}" stroke-width="${hit?3:1}"/>`;
s+=`<text x="22" y="${y+24}" font-size="14" font-weight="700" fill="${cl}">${n}</text><text x="22" y="${y+46}" font-size="13" fill="${cl}">${sc.r[i][1]}</text>`});
s+=`<text x="8" y="346" font-size="14" font-weight="700" fill="var(--ink)">Next: ${sc.c}</text>`;
svg.innerHTML=s};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.s)));draw(1)})();
</script>
</figure>

> WEAK: These two are easy to confuse: naming a cause, and finding the measurement that separates it from the others. A list of eight plausible causes does not move the investigation forward, because every cause gives the same low recall. Each step of the ladder measures one input to the number, and each one rules out a group of causes. For each cause on a list, ask which single measurement would come out differently if it were true.

> WEAK: These two are easy to confuse: "nobody changed anything" as a sign that all is well, and as a reason to suspect the pipeline. The second reading is correct. A number that moves with no code change means that something upstream moved on its own. It can be the data, the labels or the user population. A tuned constant, such as nprobe, nlist or the blend weights, was measured on the data of its time. When the data moves, the tuned value can stop being the right one.

**The rule.** Measure the inputs to the number, cheapest first. Each measurement splits the causes into two groups. "The new model is worse" is the last hypothesis, because it is the most expensive to investigate. Its result also means nothing while the index or the eval data is wrong.

**What goes wrong.** Reading the average alone. In the traffic-mix case, every segment is healthy, and the average still falls 2.5 points. A team that reads only the average starts investigating the model, and the model was never the cause.

**Same pattern elsewhere.** A RAG system's retriever starts missing relevant passages. The same ladder applies. First, run the old retriever on the new eval questions, and check whether the questions or the relevance labels changed. Second, compare exact vector search with the ANN index on a sample. Third, break the misses down by query type, and by old against newly added documents. Misses only on new documents point at how they were embedded and indexed. Misses everywhere point at the retriever model. In any system that reports one number, find the measurement that separates two causes before acting on either.

#### Check yourself

1. Recall@100 falls from 65% to 52% after a retrain. Exact search on 1,000 users gives 64%. Walk through what this rules in and out, and what you check next.
2. An e-commerce search team sees Recall@50 fall from 70% to 66% in a month. Recall within every query category is flat. What happened, and which step of the ladder shows it?
3. Nobody has touched the retrieval config for three months. New-user recall falls from 45% to 35%, while warm and regular users are flat. Where do you look, and why is "nothing changed" not reassuring?

<details><summary>Answers</summary>

1. The new model with exact search reaches 64%, close to the old 65%. So the embeddings still rank the right videos, and the index loses them. That rules out the model and points at the index. Next, check the index causes: normalization, nprobe and nlist, an index built from old embeddings, and an unfinished rebuild (See 4.11.1).
2. The query mix moved. Every category is flat, so the average fell because more traffic now comes from categories with lower recall. Nothing is broken. Step 4 shows it: the breakdown by segment, together with the segment mix. Here a query category plays the role of a user segment.
3. Only the cold segment is down. So step 4 points at the cold-start path: the new-user sources and the new segment's weights. "Nothing changed" is not reassuring, because something upstream can move on its own, such as the data or the user population. The weights for new users were tuned on the new users of their time. If new users now behave differently, those weights can stop being right.

</details>

*Source: core 3.7 (Diagnosing Low Recall Before Fixing It); core 6.1 (Building the Offline Eval Set; Debugging: The Metric Moved and Nobody Changed the Model); core 6.4 (Two Designs, and "Weight" Means Something Different in Each); core 5.3 (When a Tuned Constant Stops Working); core 3.3 (Troubleshooting); review R01 #7, R02 #15; weakness 05 (production debugging under time pressure).*

### 4.11.3 Fixes when recall is genuinely too low

**The question.** The ladder has ruled out the eval set, the index and the traffic mix. Recall really is too low. Which fixes are available, and which one raises recall the most?

> EXAMPLE: A system runs the two-tower model alone. Its Recall@100 is about 70% for warm users, 50% for regular users and 15% for new users. That is about 50% overall.

Six fixes are available. Each one acts on a different part of the system:

1. **Clean the training positives.** Some clicks are accidental or noisy. The training job removes them from the positives, so the towers learn from real interest.
2. **Improve the two-tower architecture.** Stronger embeddings raise recall directly.
3. **Accept about 65% and rely on ranking.** Precision is ranking's job. But this option has a limit: recall is the ceiling on the whole pipeline. Ranking sorts what retrieval returns and cannot add to it. At Recall@100 = 65%, 35% of what users would engage with never reaches them, whatever ranking does (See 9.3.2). So this option accepts the ceiling, and it does not raise it.
4. **Add retrieval sources.** This is the highest-leverage fix. Blending lifts effective recall from about 50% with the two-tower model alone to about 65% on average, and to 75% for warm users. Most of the gain comes from covering new users and new videos (See 4.10.2).
5. **Mix a small mined share of hard negatives into the in-batch negatives.** A hard negative is a video close to what the user likes that the user did not click. A small mined share is the standard pattern, and it lifts recall (See 4.4.2). After adding it, warm-user recall should rise. A drop in cold-user recall means that broad recall is being lost (See 4.4.3).
6. **Raise nprobe, if latency allows.** nprobe is set per query, so raising it needs no rebuild. Latency grows roughly in proportion, because each extra cluster is one more list to scan. The ANN recall gained grows more slowly with each step, because the nearest clusters hold most of the true neighbours. Search already takes about 40ms of retrieval's 50ms budget, so there is little room (See 4.5.2).

Step 2 of the ladder shows how much fix 6 can give. The gap between exact search and the shipped index is the recall the index loses. Raising nprobe recovers part of that loss: the part from clusters the query never opened. The loss from PQ compression stays (See 4.5.4).

| Fix | What it changes | Effect on recall |
|---|---|---|
| 1. Clean the positives | the training labels | better embeddings; no number given |
| 2. A stronger two-tower model | the towers | raises recall directly; no number given |
| 3. Accept about 65% | nothing in retrieval | none; recall stays the ceiling |
| 4. Add sources | the blend | about 50% to about 65% on average, 75% for warm users |
| 5. A small mined share of hard negatives | the training negatives | lifts recall; warm-user recall should rise |
| 6. Raise nprobe | the index search | more ANN recall, with diminishing gains, at a latency cost |

**In practice.** In this system, the source lever is the blend weights. One improvement cycle tests a content weight of 0.30 against the 0.25 baseline in an A/B test, to raise cold-start recall. Its result must be read per segment. Cold users are about 10% of traffic, so a 5-point gain in their recall moves the overall number by about 0.5 points.

**The rule.** Pick the fix that acts on the part of the system that loses the recall. When cold users lose it, add sources. When the index loses it, raise nprobe within the latency budget. When the model loses it for warm users too, fix the training. That means the positives, the negatives, the temperature or learning rate, or the architecture.

**What goes wrong.** Each fix has a failure when it is applied without the ladder. Going all-in on hard negatives, instead of a small share, costs about 2x training time. It gains 5-10 points of recall on familiar categories only, from 65% to 70-75%, and it loses broad recall. The model then misses items like "a 7-minute salad video from a creator the user has never watched". Raising nprobe costs latency in proportion, and the recall gains shrink with each step. Accepting 65% leaves 35% of what users would engage with out of reach of every later stage.

> FIXED: The fix list once said that adding sources lifts recall to "65-75%". That range mixed the average for all users (about 65%) with the warm-user figure (75%). The corrected statement is about 65% on average, and 75% for warm users.

**Same pattern elsewhere.** A RAG retriever trained with in-batch negatives keeps confusing passages about version 2 and version 3 of a product. The fix is the same small mined share: the other version's passages as negatives for each query, mixed with in-batch negatives. The risk is the same too. A passage that also answers the query must not be used as a negative. In any retrieval system, measure where recall is lost first, and then pick the fix that acts on that loss.

#### Check yourself

1. Walk through why adding sources is the highest-leverage fix. Which users gain, and by how much?
2. An online store runs only a two-tower model. Regular shoppers are 70% of traffic, with 70% recall. New shoppers are 30% of traffic, with 20% recall. What is the overall recall, and which fix do you try first?
3. A teammate reports that hard negatives "take recall from 65% to 70-75%", and proposes training on hard negatives only. What is missing from that number?

<details><summary>Answers</summary>

1. The two-tower model has little history for new users and new videos, so its recall there is low: 15% for new users. The other sources work without that history. Content and popularity need none, and item-CF works from the first watch. So new users rise from 15% to 45%, regular users from 50% to 65%, and warm users from 70% to 75%. On average, recall rises from about 50% to about 65%. Tuning the two-tower model does not give it history for these users.
2. Overall recall is 0.7 x 70 + 0.3 x 20 = 49 + 6 = 55%. New shoppers are 30% of traffic, and the two-tower model reaches only 20% for them. So add sources first, because content matching on product descriptions and popularity need no shopper history. Cold users are a large share of traffic here, which is when adding sources beats tuning one model. Read the result per segment, because the gain sits in the new-shopper segment.
3. The 70-75% applies to familiar categories only. Going all-in costs about 2x training time and loses broad recall. So the model starts to miss items such as a 7-minute salad video from a creator the user has never watched. The standard move is a small mined share mixed into the in-batch negatives. After adding it, warm-user recall should rise, and a drop in cold-user recall would show lost broad recall.

</details>

*Source: core 3.7 (What to Do Instead When Recall Is Too Low; The Cost-Benefit of Going All-In; Why Not: Retrieval and Ranking Need Different Negatives); core 3.3 (Index Sizing and Parameter Tuning; Algorithm Selection); core 1.3 (Adding Mined Hard Negatives: the Mechanics); core 6.1 (Core Metrics: Recall@K); core 7.2 (Key Dependency: Retrieval Quality Sets Ceiling; Continuous Improvement Cycle); qa Q62; review R01 #19.*

#### What to remember

- After an index rebuild, check normalization first, then nprobe and nlist, then a stale or corrupt index. Check the model last.
- A sudden drop right after a deploy points first to a systematic error, because model degradation is gradual.
- For low recall, measure the inputs to the number, cheapest first. Step 1 scores the old model on the new eval set. Step 2 reruns a user sample with exact search. Steps 3 and 4 break recall down by source and by segment.
- Recall 65% -> 52% after a retrain, with exact search at 64%, means that the index is losing items.
- Every segment flat and the average down means that the traffic mix moved, and nothing is broken. For example, 75 / 65 / 45 at a 15 / 65 / 20 traffic mix gives 62.5.
- "Nobody changed anything" is a reason to suspect the pipeline, because tuned constants were measured on older data.
- Adding sources is the largest fix: recall goes from about 50% to about 65%. The others are cleaner positives, a stronger model, a small mined share of hard negatives, and a higher nprobe. Accepting about 65% changes nothing in retrieval.
