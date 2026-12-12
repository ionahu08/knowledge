## A4.7 Multiple retrieval sources

Retrieval fills its 100 candidate slots from five sources. Modules A4.3 to A4.6 built one of them: the two-tower model (TTNN) and the index it searches. This module comes next, because TTNN's weak spots are now visible. Why does one retrieval model miss items, which sources fill the gaps, and how do five lists become one? First it shows where TTNN alone falls short, and what each source needs before it can return anything. Then it compares the two ways to combine sources: score fusion and quota merge. Next it shows what deduplication and a failed source do to the merged list. It ends with how the weights are chosen, and why one weight vector does not fit every user. Every recall figure in this module is end-to-end Recall@100, not the ANN recall of A4.6.2.

### A4.7.1 Why one source is not enough


**The question.** Where do retrieval's 100 candidates come from? TTNN is the strongest single source, so why does it leave recall low for some users? And where does the gain from four more sources come from?

- **One source is not enough.** The two-tower model (TTNN) learns from clicks. A new user or a new video has no clicks yet (cold start), so two-tower does badly on them.
- **So retrieval blends five sources:** two-tower, content-based, item-based CF, popularity and social. Each fills its own share of the 100 slots, and duplicates are removed before ranking (See A4.7.3, A4.7.4).
- **The blend helps where two-tower is weak:** new users and new videos. Average recall goes from about 50% with two-tower alone to about 65% with all five. The steps below show where the gain comes from.
- **CF is a principle, not a model:** learn from who interacted with what, as in "users who liked X also like Y". Two-tower, matrix factorization and item-based CF are three ways to do it (See A4.2.1).
- **Never say "two-tower vs CF".** That compares a model with a principle. Compare two-tower with matrix factorization or item-based CF instead.

<figure class="viz" id="viz-A4-7-1-blend">
<svg viewBox="0 0 720 300" role="img" aria-label="The 100 candidate slots by source, and Recall@100 by user segment for the two-tower model alone and for all five sources">
<text x="4" y="20" font-size="14" font-weight="700" fill="var(--ink)">Where the 100 candidates come from (slots per source)</text>
<rect x="4" y="30" width="245" height="36" fill="var(--c1)" fill-opacity="0.3" stroke="var(--c1)"/>
<rect x="249" y="30" width="175" height="36" fill="var(--c4)" fill-opacity="0.3" stroke="var(--c4)"/>
<rect x="424" y="30" width="105" height="36" fill="var(--c3)" fill-opacity="0.3" stroke="var(--c3)"/>
<rect x="529" y="30" width="105" height="36" fill="var(--hi)" fill-opacity="0.8" stroke="var(--mute)"/>
<rect x="634" y="30" width="70" height="36" fill="var(--mute)" fill-opacity="0.25" stroke="var(--mute)"/>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="126.5" y="53">two-tower 35</text><text x="336.5" y="53">content 25</text><text x="476.5" y="53">item-CF 15</text><text x="581.5" y="53">popularity 15</text><text x="669" y="53">social 10</text></g>
<text x="4" y="104" font-size="14" font-weight="700" fill="var(--ink)">Recall@100 by segment</text>
<rect x="420" y="93" width="14" height="12" fill="var(--mute)" fill-opacity="0.45"/><text x="440" y="104" font-size="13" fill="var(--ink)">two-tower alone</text>
<rect x="570" y="93" width="14" height="12" fill="var(--c2)" fill-opacity="0.75"/><text x="590" y="104" font-size="13" fill="var(--ink)">all five sources</text>
<g font-size="14" fill="var(--ink)"><text x="4" y="141">warm users</text><text x="4" y="187">new users</text><text x="4" y="233">new videos</text><text x="4" y="279">average</text></g>
<g fill="var(--mute)" fill-opacity="0.45"><rect x="150" y="118" width="308" height="15"/><rect x="150" y="164" width="66" height="15"/><rect x="150" y="210" width="132" height="15"/><rect x="150" y="256" width="220" height="15"/></g>
<rect x="282" y="210" width="44" height="15" fill="var(--mute)" fill-opacity="0.18"/>
<g fill="var(--c2)" fill-opacity="0.75"><rect x="150" y="137" width="330" height="15"/><rect x="150" y="183" width="198" height="15"/><rect x="150" y="229" width="176" height="15"/><rect x="150" y="275" width="286" height="15"/></g>
<rect x="326" y="229" width="44" height="15" fill="var(--c2)" fill-opacity="0.3"/>
<g font-size="13" fill="var(--ink)"><text x="464" y="130">70%</text><text x="486" y="149">75%</text><text x="222" y="176">15%</text><text x="354" y="195">45%</text><text x="332" y="222">30-40%</text><text x="376" y="241">40-50%</text><text x="376" y="268">about 50%</text><text x="442" y="287">about 65%</text></g>
</svg>
<figcaption>Top: how many of the 100 slots each source fills. Bottom: Recall@100 by segment, where the blend adds 5 points for warm users and 30 points for new users.</figcaption>
</figure>

Recall@100 is the share of the videos a user engaged with that appear among that user's 100 candidates. Ranking scores only those 100. So a video outside them cannot reach the user, whatever ranking does (See A9.1.2).

> EXAMPLE: Two users. Each engaged with 20 videos during the test period. Recall@100 counts how many of those 20 videos were among the 100 candidates.
>
> | User | Watch history | Found by TTNN alone | Found by all five sources |
> |---|---|---|---|
> | Warm user | 500 or more watched videos | 14 of 20 = 70% | 15 of 20 = 75% |
> | New user | 3 watched videos | 3 of 20 = 15% | 9 of 20 = 45% |
>
> The percentages are the system's figures for warm users and for new users. The 20 videos per user are an illustration.

Follow the two users through retrieval:

1. The user tower turns each user's features into a list of 64 numbers (See A4.3.2). Its strongest input is watch history (See A4.3.3).
2. The warm user's history is long, so the vector reflects this user's own tastes. The index returns the 100 videos nearest to it. Of the user's 20 videos, 14 are among them.
3. The new user has watched only 3 videos. That history is thin, so age, country and device decide much of the vector. Millions of users share those values. So TTNN gives this user nearly the same 100 videos as many other new users. Only 3 of the user's 20 videos are among them.
4. The other four sources find candidates in other ways. Item-based CF looks up the videos often watched together with the 3 watched videos. Content-based retrieval finds videos whose descriptions resemble them. Popularity adds what is trending. With these sources in the blend, the new user's count rises from 3 to 9 of 20.
5. For the warm user, the count rises from 14 to 15. TTNN is already strong for this user, so the other sources add little.

<figure class="viz" id="viz-A4-7-1-found">
<svg viewBox="0 0 720 250" role="img" aria-label="Twenty engaged videos for a warm user and for a new user, and how many of them TTNN alone and all five sources place among the 100 candidates"></svg>
<figcaption>Each dot is one of the user's 20 engaged videos, and a filled dot is among the 100 candidates. The blend adds 1 video for the warm user and 6 for the new user. The 20 videos are an illustration; the percentages are the segment figures.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-7-1-found'),svg=f.querySelector('svg');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const N=20,X0=158,DX=21,R=8;
const B=[{h:'Warm user: 500 or more watched videos. The blend adds 1 video.',y:24,rows:[['TTNN alone',14,'var(--c1)'],['All five sources',15,'var(--c2)']]},
{h:'New user: 3 watched videos. The blend adds 6 videos.',y:122,rows:[['TTNN alone',3,'var(--c1)'],['All five sources',9,'var(--c2)']]}];
let s='';
B.forEach(b=>{s+=T(8,b.y,b.h,{b:1,fs:14});
b.rows.forEach((r,j)=>{const y=b.y+30+j*32;s+=T(8,y+5,r[0]);
for(let i=0;i<N;i++){const cx=X0+i*DX;s+=i<r[1]?`<circle cx="${cx}" cy="${y}" r="${R}" fill="${r[2]}" fill-opacity="0.8"/>`:`<circle cx="${cx}" cy="${y}" r="${R}" fill="none" stroke="var(--mute)" stroke-width="1.5"/>`}
s+=T(X0+N*DX+6,y+5,r[1]+' of 20 = '+(r[1]*100/N)+'%',{b:1})})});
const L=[[14,'var(--c1)',"among TTNN's 100 candidates"],[252,'var(--c2)',"among the blend's 100 candidates"],[520,'',"not among them"]];
L.forEach(l=>{s+=l[1]?`<circle cx="${l[0]}" cy="232" r="7" fill="${l[1]}" fill-opacity="0.8"/>`:`<circle cx="${l[0]}" cy="232" r="7" fill="none" stroke="var(--mute)" stroke-width="1.5"/>`;s+=T(l[0]+14,237,l[2])});
svg.innerHTML=s})();
</script>
</figure>

The same pattern holds across segments. The table splits them by what is cold: the user, or the video. A gain of 5 points means 5 percentage points of recall.

| Segment | TTNN alone | All five sources | Gain | What carries the gain |
|---|---|---|---|---|
| Warm users | 70% | 75% | +5 points | little: TTNN is already strong |
| New users | 15% | 45% | +30 points | content and popularity, and item-CF from the first watched video |
| New videos | 30-40% | 40-50% | about +10 points | content and popularity |
| Average | about 50% | about 65% | about +15 points | |

The average row is weighted by traffic, so it is not the mean of the rows above it. A7.3 splits users by the length of their history instead, and adds a regular segment (See A7.3.3). It also shows how that weighted average is computed (See A7.3.2).

**The rule.** Blending does not change TTNN. The model, its vector for each user and its scores stay the same with or without the other sources. The other sources add candidates that they find in other ways. So the gain is largest where TTNN is weakest: 5 points for warm users and 30 points for new users. This is why adding sources beats tuning one model when cold start is a large share of traffic. Tuning changes how TTNN uses its inputs. A new user's main input, watch history, is nearly empty, and no tuning adds history that does not exist.

**Low recall, and no candidates at all.** Cold start is more than a low recall number. A low number suggests a weak model, which a better model could fix. But in cold start some sources return nothing at all:

- A weak source returns candidates, but few relevant ones. TTNN is weak for a new user.
- A dead source returns nothing. Item-CF is dead for a user with no watched video, because it has no video to look up. Social is dead for a user who follows nobody.

A better model inside a dead source changes nothing, because the source has no input to work on. For a user with zero interactions, two of the five sources are dead (See A4.8.1).

This also explains why popularity stays in the blend. It is not the most accurate source. It needs nothing about the user, so it always returns something.

**What goes wrong.** With TTNN alone, new users stay at 15% recall. Then 17 of the new user's 20 videos never reach ranking, and no later stage can add them back. Tuning TTNN harder does not lift this segment, because its main input is nearly empty. Removing popularity fails in the same place. A user with zero interactions is then left with thin content results and a TTNN guess.

> KEY: Blending does not improve TTNN. It adds sources that find candidates in other ways. So the gain is largest where TTNN has the least history to read: +5 points for warm users, +30 points for new users.

> PITFALL: Treating cold start as a low-recall problem inside TTNN, and tuning the model to fix it. For a user with zero interactions, item-CF and social return nothing at all, and TTNN's main input is empty. No model change alters either fact. Sources that need other evidence do.

**Same pattern elsewhere.** An online store has the same split. A new product has a title, a category and a brand, but no sales. So its two-tower embedding is weak: it sits near similar products, and not near its real buyers. Content-based retrieval and new-arrival or popularity lists carry the product until a retrain learns its ID from real purchases. The general principle: a model that learns from interactions needs other sources for the users and items that have none.

#### Check yourself

1. Why can't two-tower alone serve a brand-new user well, and what does the blend add?
2. A colleague says: "We use two-tower, not collaborative filtering." What is wrong?
3. Walk through why TTNN finds 14 of a warm user's 20 videos but only 3 of a new user's 20. Then say where the new user's extra 6 videos in the blend come from.
4. A music app's two-tower model reaches 70% recall for long-time listeners and 15% for listeners in their first week. First-week listeners are half of the app's traffic. The team plans a quarter of model tuning. What would you ask them to try first? And what is it worth if the result matches the video numbers?
5. A teammate removes popularity from the blend because "its videos are not personalized". Which users lose the most, and why?

<details><summary>Answers</summary>

1. Two-tower learns from clicks, and a new user has none. The other sources need less: popularity needs nothing about the user, and content-based uses the videos' own descriptions. So the blend still returns useful candidates.
2. A two-tower model trained on clicks is CF. CF is the principle of learning from interactions, and two-tower is one way to do it.
3. The user tower's strongest input is watch history. The warm user's long history makes the vector reflect this user's own tastes. So the index returns 14 of the user's 20 videos. The new user has 3 watched videos, so age, country and device decide much of the vector. Millions of users share those values, so TTNN returns a near-generic list that holds 3 of the 20. In the blend, item-CF and content-based retrieval start from the 3 watched videos, and popularity adds trending videos. Together they raise the count from 3 to 9, so recall rises from 15% to 45%.
4. Ask them to add sources that need other evidence before they tune the model. First-week listeners have a thin listening history, and that history is the model's strongest input. Tuning cannot add history that does not exist. A popular-now list, genre matching from signup and a co-listening lookup from the first songs can all return candidates for these listeners. Suppose the blend lifts this segment from 15% to 45%, as it does for new video users. Then this segment alone adds 0.5 x 30 = 15 points to overall recall.
5. Users with zero interactions lose the most. Item-CF and social return nothing for them. Content has only signup context, so its results are thin. TTNN's vector for them is shared by millions of similar new users. Popularity needs nothing about the user, so it was the one source that worked fully for them. New videos also lose a path, because popularity returns a new video once it starts trending.

</details>

*Source: core A4.7 (Multiple Retrieval Sources and Ensemble Blending; Terminology: Collaborative Filtering vs Two-Tower Architecture; Multiple Retrieval Sources: Where the gain comes from; Why Multiple Sources Matter); core A4.2 (First: TTNN Is an Architecture, Not a Paradigm; The Objection That Always Comes Up; Type 2: Item-Based CF; Type 3: Matrix Factorization; Type 4: TTNN; Production mix); core A7.3 (Core Metrics; Coverage by User Segment); qa Q1, Q2, Q3, Q63, Q134, Q144; review R02 #13, R01 #17, R01 #18.*

### A4.7.2 The five sources and what each needs


**The question.** What must exist before each of the five sources can return anything?

One question sorts all five sources: before this source can return a candidate, what must already exist? Each source works like a lookup. It takes a query from the user's side, and it searches a store built from videos. So a source can need something from the user, something from the videos, or both.

> EXAMPLE: User_D on an ordinary evening. User_D watched "5-min pasta" an hour ago and follows creator_X. Each source answers User_D's request in its own way.
>
> | Source (slots) | Query from User_D | Store it searches | What it returns |
> |---|---|---|---|
> | TTNN (35) | User_D's features, with watch history | the index of video vectors | the 35 videos nearest to User_D's vector |
> | Item-based CF (15) | "5-min pasta", a watched video | the co-watch table, one row per video | the top of the "5-min pasta" row: recipe channel, cooking tips |
> | Content-based (25) | "5-min pasta" as a seed | video descriptions: title, category, creator, hashtags | cooking videos with similar descriptions |
> | Popularity (15) | nothing | the trending list: the top 1M videos by recent views and likes, recomputed hourly | the most-watched videos right now |
> | Social (10) | the follow of creator_X | new uploads by followed creators | creator_X's new video |

Now ask each source what it needs:

1. **TTNN needs nothing strictly.** Every user has some features, and every video gets a vector from its metadata at upload. So TTNN is never dead. But it is weak when the user or the video is new. Its collaborative part, learned from clicks, has no history to read for them. So its score becomes a guess from metadata: 15% recall on new users, and 30-40% on new videos.
2. **Item-based CF needs two things.** The video must appear in the co-watch table. And the user must have watched at least one video, to use as the lookup key. One watched video is enough. So item-CF is the first source to start working as a new user begins to watch. That makes it the bridge out of cold start. It is not a cold-start source, because it returns nothing before the first watch (See A4.2.3).
3. **Content-based retrieval also needs two things.** The first is the video's own description: title, category, creator, thumbnail, duration and hashtags. All of it exists the moment the video is uploaded. The second is a query. Content is used in two ways. Item to item means "you watched a cooking video, here are others". Profile to item means "your profile says cooking". For a user with no watched video, the only query is signup context: country, language, device and a stated interest. That query is thin, so the results are close to popularity.
4. **Popularity needs nothing about the user.** It reads counts such as views and likes, for example 1M views in 24 hours, and the list is recomputed every hour. So it is never dead. It fails on niche interests, because videos with few views never reach the trending list.
5. **Social needs an explicit follow.** It returns new uploads by creators the user follows. A user who follows nobody gets nothing from it. It also adds little novelty, because it shows only creators the user already follows.

Content-based retrieval has one more limit. It compares only the axes that somebody wrote down, such as category, creator and hashtags. So it will never find that woodworking viewers also watch bread-making. Only behaviour shows that, through co-watching (See A4.2.1).

The figure puts the two sides of each source next to each other. A source is dead when a need on either side is missing.

<figure class="viz" id="viz-A4-7-2-needs">
<svg viewBox="0 0 720 342" role="img" aria-label="For each of the five sources, what it needs from the user, what it needs from the videos, and when it returns nothing"></svg>
<figcaption>Green: present for every request. Orange: can be missing, and then the source returns nothing. Item-CF is the only source with a need on both sides that can be missing.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-7-2-needs'),svg=f.querySelector('svg');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const K={a:['var(--c4)','0.14',''],m:['var(--c3)','0.18',''],n:['var(--mute)','0','4 4']};
const R=[['TTNN','35 slots',['features, always present;','history makes them strong'],'a',['a vector from metadata,','made at upload'],'a',['never; weak when the','user or video is new']],
['Item-based CF','15 slots',['at least one watched','video: the lookup key'],'m',["the video's row in the",'co-watch table'],'m',['no watched video, or','the video is new']],
['Content-based','25 slots',['a query: a seed video,','or signup context (thin)'],'a',['its title, category,','creator and hashtags'],'a',['never; thin with','signup context only']],
['Popularity','15 slots',['nothing about','the user'],'n',['recent views, such as','1M in 24 hours'],'a',['never; misses','niche interests']],
['Social','10 slots',['an explicit follow'],'m',['new uploads by','followed creators'],'a',['the user follows','nobody']]];
let s=T(8,20,'Source',{b:1})+T(122,20,'From the user (the query)',{b:1})+T(352,20,'From the videos (the store)',{b:1})+T(574,20,'Dead when',{b:1});
R.forEach((r,i)=>{const y=32+i*56;
s+=T(8,y+19,r[0],{b:1})+T(8,y+37,r[1],{c:'var(--mute)'});
const box=(x,lines,k)=>{const c=K[k];let t=`<rect x="${x}" y="${y}" width="200" height="46" rx="6" fill="${k==='n'?'none':c[0]}" fill-opacity="${c[1]}" stroke="${c[0]}"${c[2]?` stroke-dasharray="${c[2]}"`:''}/>`;
lines.forEach((l,j)=>{t+=T(x+9,y+(lines.length===1?28:19+j*18),l)});return t};
s+=box(122,r[2],r[3])+T(337,y+28,'and',{c:'var(--mute)',a:'middle'})+box(352,r[4],r[5]);
r[6].forEach((l,j)=>{s+=T(574,y+19+j*18,l)})});
const L=[[8,'a','present for every request'],[224,'m','can be missing: the source returns nothing'],[562,'n','not needed']];
L.forEach(l=>{const c=K[l[1]];s+=`<rect x="${l[0]}" y="319" width="14" height="14" rx="3" fill="${l[1]==='n'?'none':c[0]}" fill-opacity="${c[1]}" stroke="${c[0]}"${c[2]?` stroke-dasharray="3 3"`:''}/>`+T(l[0]+20,331,l[2])});
svg.innerHTML=s})();
</script>
</figure>

**The rule.** Before relying on a source, ask what evidence it needs. Then check whether that evidence exists for this request. Two sources can be dead: item-CF, without a watched video or for a new video, and social, without a follow. Two are never dead: popularity, and content, which is thin with signup context only. TTNN is never dead, but it can be weak.

**What goes wrong.** Two errors recur, and each one misjudges a block of slots. First, item-CF gets listed as a cold-start source, because it needs no user embedding. It still needs a watched video as its key, so it returns nothing at zero interactions. Second, content-based retrieval gets counted at full strength for new users, because video metadata exists at upload. That describes the video side only. Without a seed video, its query is signup context, and its results are close to popularity. With the configured blend, a zero-interaction user gets nothing in 25 of the 100 slots: item-CF's 15 and social's 10 (See A4.7.5).

> FIXED: Earlier notes said that content-based retrieval needs nothing from the user, and counted it at full strength for a new user. That described only the video side: the metadata exists at upload. Content-based retrieval also needs a query. For a user with no watched video, the query is signup context only, so the results are thin and close to popularity.

> PITFALL: Expecting content-based retrieval to find what viewers combine across categories. It compares descriptions, so it finds only relations that the written-down axes contain. Woodworking and bread-making share no category, creator or hashtag, so content never links them. Co-watch data does.

**Same pattern elsewhere.** An online store can ask the same question of its sources. A "bought together" list needs a product in the shopper's history as its key, so it returns nothing on a first visit. A bestseller list needs nothing about the shopper. A "similar products" list needs product descriptions and a seed product. The same question also decides between whole designs: what does each option require, and does that requirement exist here (See A9.2.1)? The general principle: a source helps a request only when the evidence it needs exists for that request.

#### Check yourself

1. Walk through what item-CF needs before it can return a video. Say why each of the two needs can be missing.
2. A podcast app has the same five kinds of source. A listener signed up yesterday and ticked "history" as an interest. The listener has played one episode and follows no show. Which sources can return candidates, and which of them are thin or weak?
3. A teammate says: "Popularity and content are never dead, so they are our two best sources." What is wrong with this reasoning?

<details><summary>Answers</summary>

1. Item-CF returns the top of the co-watch row of a video the user watched. So first, the user must have watched at least one video, because that video is the lookup key. A user with zero interactions has no key. Second, the candidate must appear in the co-watch table. A video uploaded today has no co-watches yet, so it is in no row, and item-CF cannot return it.
2. Co-listening CF works, because the one played episode is a key for its lookup. Content-based retrieval works, with the played episode as its seed. Before that play, its only query was the "history" interest, which is thin. Popularity works, because it needs nothing about the listener. Social returns nothing, because the listener follows no show. The two-tower model returns candidates, but weak ones, because one episode is a very thin history.
3. "Never dead" means that a source always returns something. It does not measure how relevant the results are. Popularity is in the mix because it always returns something, and it fails on niche interests. Content compares only the written-down axes, and with signup context alone it is close to popularity. For a warm user, TTNN alone reaches 70% recall, and the other four sources together add only 5 points.

</details>

*Source: core A4.7 (Why Multiple Sources Matter; Five Retrieval Sources); core A4.2 (Type 2: Item-Based CF); core A8.3 (Popularity/Trending List; Refresh Cadence by Input); core A1.3 (What Is True Across All of Them); qa Q134, Q136; review R02 #13.*

### A4.7.3 Quota merge vs score fusion


**The question.** Five sources each produce candidates. Should the system combine their scores into one number per video, or merge their lists?

For candidate generation, merge the lists. The reason appears as soon as two candidates are scored by all five sources.

> EXAMPLE: Two candidate videos for User_D, with the score each source gives them. Video A comes from creator_X, whom User_D follows, and it is often watched together with "5-min pasta". Video B is a cooking video from a creator User_D does not follow. It is in no co-watch row of anything User_D watched.
>
> | Video | TTNN | Item-CF | Content | Popularity | Social |
> |---|---|---|---|---|---|
> | A | 0.80 | 0.60 | 0.70 | 0.40 | 0.95 |
> | B | 0.85 | blank | 0.90 | 0.60 | blank |
>
> The scores of B are an illustration. Item-CF and social did not return B, so they have no score for it.

There are two designs, and the word "weight" means something different in each.

**Score fusion** works in three steps:

1. Every source scores every candidate.
2. A weighted sum turns the five scores into one. Each weight is a coefficient: 0.35 for TTNN, 0.15 for item-CF, 0.25 for content, 0.15 for popularity and 0.10 for social.
3. The 100 videos with the highest fused scores become the candidates.

For video A every cell is filled, so the sum is direct:

```
A = 0.35 x 0.80 + 0.15 x 0.60 + 0.25 x 0.70 + 0.15 x 0.40 + 0.10 x 0.95
  = 0.28 + 0.09 + 0.175 + 0.06 + 0.095
  = 0.70
```

**Quota merge** also works in three steps:

1. Each source retrieves its own top videos, independently of the others. Each weight is a number of slots: TTNN 35, content 25, item-CF 15, popularity 15 and social 10.
2. The merge step takes the union of the five lists and removes duplicates.
3. Ranking scores the merged pool with one model.

Now return to video B. Fusion needs a number in each blank cell, and two fill rules are common. One fills the blank with zero. The other fills it with the source's mean score, here 0.50 for both sources:

```
blank = 0      B = 0.35 x 0.85 + 0.25 x 0.90 + 0.15 x 0.60 = 0.6125      # below A's 0.70
blank = 0.50   B = 0.6125 + 0.15 x 0.50 + 0.10 x 0.50       = 0.7375      # above A's 0.70
```

- With zero, B scores 0.61 and falls below A. The zero lowers B only because two sources did not return it. Social did not return B because User_D does not follow its creator. That is no evidence about User_D's interest in B.
- With the mean, B scores 0.74 and rises above A. No source measured that 0.50 for B.

So the order of A and B depends on a choice that has no correct value. Quota merge never asks the question, because each source returns only what it has. This is the strongest argument for quota merge.

Blank cells are the normal case. Popularity has no per-user score at all: its number for a video is the same for every user. Social produces nothing outside followed creators. Content-based retrieval finds videos that TTNN would never place among its top results. So the five sources do not share one set of candidates.

Fusion makes a second assumption: that the five scores are the same kind of number. They are not. A TTNN dot product, a normalized view count and a binary follow flag are unrelated quantities. A weighted sum treats them as one kind of number. So a source whose scores run higher dominates the sum, whatever its weight. Suppose one source's scores run from 0 to 10 and the others from 0 to 1. At weight 0.15, that source still adds up to 1.5. The other four sources together add at most 0.35 + 0.25 + 0.15 + 0.10 = 0.85. Lowering its weight to compensate does not fix this. The weight would then correct the scale, and it would no longer show how much the source matters. So a fused design must put the scores on one scale first. It can normalize within each source, or calibrate each score to a probability (See A7.5.3).

Quota merge needs neither assumption. Ranking scores the merged pool with one model, and that model produces one comparable score per video. So the merged pool does not need accurate scores. It needs to include the right videos. Retrieval's job is coverage, and ranking's job is precision.

<figure class="viz" id="viz-A4-7-3-designs">
<div class="ctl"><button type="button" data-m="0">Fusion, blank = 0</button><button type="button" data-m="1">Fusion, blank = mean 0.50</button><button type="button" data-m="2">Quota merge</button></div>
<svg viewBox="0 0 720 296" role="img" aria-label="Score fusion with two fill rules for blank cells, and quota merge of five candidate lists, for videos A and B"></svg>
<figcaption>Switch the fill rule and watch the order of A and B flip. Under quota merge no blank cell exists, because a source that did not find B simply does not list it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-7-3-designs'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const W=[0.35,0.15,0.25,0.15,0.10],SRC=['TTNN','item-CF','content','popularity','social'],CX=[150,250,350,450,550];
const A=[0.80,0.60,0.70,0.40,0.95],B=[0.85,null,0.90,0.60,null],VC={A:'var(--c1)',B:'var(--c2)'};
const fuse=(v,fill)=>v.reduce((t,x,i)=>t+W[i]*(x===null?fill:x),0);
const fusion=m=>{const fill=m?0.5:0;let s=T(8,22,'Score fusion: every source must score every candidate',{b:1,fs:14});
SRC.forEach((n,i)=>{s+=T(CX[i],52,n,{a:'middle',b:1})+T(CX[i],70,'x '+W[i].toFixed(2),{a:'middle',c:'var(--mute)'})});
s+=T(650,52,'fused',{a:'middle',b:1})+T(650,70,'score',{a:'middle',c:'var(--mute)'});
const sc={};
[['A',A,104],['B',B,146]].forEach(r=>{const y=r[2];s+=T(40,y+5,'video '+r[0],{a:'middle',b:1,c:VC[r[0]]});
r[1].forEach((x,i)=>{if(x===null){s+=`<rect x="${CX[i]-40}" y="${y-18}" width="80" height="28" rx="5" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)" stroke-dasharray="4 3"/>`+T(CX[i],y+1,m?'0.50':'0',{a:'middle',b:1,c:'var(--c3)'})}
else{s+=`<rect x="${CX[i]-40}" y="${y-18}" width="80" height="28" rx="5" fill="var(--soft)" stroke="var(--line)"/>`+T(CX[i],y+1,x.toFixed(2),{a:'middle'})}});
const v=fuse(r[1],fill);sc[r[0]]=v;s+=`<rect x="610" y="${y-18}" width="80" height="28" rx="5" fill="${VC[r[0]]}" fill-opacity="0.15" stroke="${VC[r[0]]}"/>`+T(650,y+1,v.toFixed(2),{a:'middle',b:1})});
s+=`<rect x="8" y="170" width="26" height="16" rx="4" fill="var(--c3)" fill-opacity="0.12" stroke="var(--c3)" stroke-dasharray="4 3"/>`+T(42,183,'blank cell: the source did not return B, so the fill rule supplies '+(m?'0.50':'0'),{c:'var(--mute)'});
const hi=sc.A>=sc.B?['A','B']:['B','A'];
s+=T(8,214,'Order: video '+hi[0]+' ('+sc[hi[0]].toFixed(2)+') above video '+hi[1]+' ('+sc[hi[1]].toFixed(2)+')',{b:1});
const n=m?["0.50 is a number that no source measured for video B.","The order changed with a fill choice that has no correct value."]:["Zero lowers B only because item-CF and social did not return it.","Not being returned is no evidence about User_D's interest in B."];
s+=T(8,238,n[0])+T(8,260,n[1]);
s+=T(8,286,'Fusion also needs one scale: normalize or calibrate each source before the sum.',{c:'var(--mute)'});return s};
const quota=()=>{let s=T(8,22,'Quota merge: each source returns only its own top videos',{b:1,fs:14});
const Q=[['TTNN: 35',['B','A','33 more']],['content: 25',['B','A','23 more']],['item-CF: 15',['A','14 more']],['popularity: 15',['15 trending']],['social: 10',['A','9 more']]];
Q.forEach((q,i)=>{const x=8+i*142;s+=T(x,50,q[0],{b:1});
q[1].forEach((it,j)=>{const y=60+j*28,v=VC[it];s+=`<rect x="${x}" y="${y}" width="128" height="22" rx="5" fill="${v||'var(--soft)'}" fill-opacity="${v?0.18:1}" stroke="${v||'var(--line)'}"/>`+T(x+64,y+16,v?'video '+it:it,{a:'middle',c:v?'var(--ink)':'var(--mute)'})})});
s+=`<rect x="8" y="160" width="704" height="34" rx="6" fill="var(--soft)" stroke="var(--line)"/>`+T(360,182,'Merged pool: the union of the five lists, each video once: A, B and the other unique videos',{a:'middle'});
s+=T(8,226,'Ranking then scores every video in the pool with one model.',{b:1});
s+=T(8,250,'No blank cells: item-CF and social did not find B, so they simply do not list it.');
s+=T(8,274,'Each weight is a number of slots, so the sources never need a common scale.',{c:'var(--mute)'});return s};
const draw=m=>{svg.innerHTML=m===2?quota():fusion(m);bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.m===m)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.m)));draw(0)})();
</script>
</figure>

> WEAK: These two are easy to confuse: the failure of quota merge and the failure of fusion. Deduplication belongs to quota merge. Two lists can return the same video, so the merged pool is smaller than the configured slots (See A4.7.4). It cannot happen in fusion, where each candidate has one fused score. The blank cell belongs to fusion. A source that did not return a video has no score for it. It cannot happen in quota merge, where each source lists only what it found. Before naming a failure, name the design it belongs to.

**The rule.** Use quota merge for candidate generation. The sources do not share one set of candidates. So fusion would need scores that do not exist, and no fill value is correct. A fused design must still put every source on one scale before the weighted sum.

**What goes wrong.** Under fusion, the order of A and B flips with the fill rule. With zero, B scores 0.61 against A's 0.70. With the mean, B scores 0.74. Neither fill value was measured. Without a common scale, one source sets the order whatever its weight, as in the case of 1.5 against 0.85.

> PITFALL: Lowering the weight of a source whose scores run high, to stop it dominating a fused score. The weight then corrects the scale and no longer shows how much the source matters. The scores also stay on unrelated scales. Normalize within each source, or calibrate to a probability, before any weighted sum.

**Same pattern elsewhere.** The ranking stage meets the same scale problem when it blends its three heads into one score. A head whose probabilities run too high dominates the blend, so each head is calibrated first (See A5.5.2). Calibration and the choice of weights are separate steps. Calibration puts the scores on one scale and produces no weight. The weights are chosen afterwards, from business value, and confirmed by A/B test (See A5.5.3). The general principle: a weighted sum means something only when its terms share one scale.

#### Check yourself

1. Walk through what score fusion does with video B. Compute B's fused score with each fill rule. Why does neither result settle whether B should rank above A?
2. A shopping site fuses three sources with weights 0.5, 0.3 and 0.2. The first is a two-tower score from 0 to 1. The second is a "bought together" count from 0 to 40. The third is a "brands you follow" flag of 0 or 1. Which source sets the order, and what would you change?
3. A reviewer says the main risk of a fused design is that duplicates shrink the candidate list. What is wrong with that? What are fusion's two real assumptions?

<details><summary>Answers</summary>

1. Fusion multiplies each source's score by its weight and adds the products. B has no score from item-CF or social, so the blank cells must be filled first. With zero, B = 0.35 x 0.85 + 0.25 x 0.90 + 0.15 x 0.60 = 0.6125. That is below A's 0.70. With 0.50 in both blank cells, B = 0.6125 + 0.075 + 0.05 = 0.7375, above A. Neither result settles it, because neither fill value was measured. Zero lowers B only because two sources did not return it, and the mean is an arbitrary number.
2. The "bought together" count sets the order. At weight 0.3 it adds up to 0.3 x 40 = 12. The other two sources together add at most 0.5 x 1 + 0.2 x 1 = 0.7. So a product's count sets its place, whatever the weights are. The flag adds a second problem. It is 0 for every brand the shopper does not follow. So it lowers those products only because they are not followed. Normalize each source to one scale before any sum. Better, use quota merge to build the candidate list, and let one ranking model score it.
3. Duplicates are a quota-merge problem. In fusion every candidate gets one fused score, so nothing needs deduplication. Fusion's first assumption is that every source can score every candidate. That is false. Social has nothing outside followed creators. Item-CF has nothing outside the rows of the user's watched videos. Popularity has no per-user score. The second assumption is that the scores share one scale. A dot product, a view count and a follow flag do not.

</details>

*Source: core A4.7 (Two Designs, and "Weight" Means Something Different in Each; Blending at Runtime); core A4.7 (Multiple Retrieval Sources: How the weights are used); core A5.5 (Scoring at Serving Time; Choosing the Blend Weights); qa Q135, Q137; review R01 #8, R01 #9; weakness 06 (failure modes of two designs get swapped); weakness 04 (calibration vs blend weights).*

### A4.7.4 Deduplication and source failure


**The question.** Under quota merge, the five lists are merged and their duplicates removed. What does that do to the configured mix? And what should the merge do when one source fails?

Deduplication shrinks the pool and changes its mix, and the change is uneven. A failed source should also shrink the pool. It should never fail the request.

> EXAMPLE: Each of the five sources is asked for 20 videos, 100 in all. The merged pool holds 65 unique videos. So 35 of the 100 slots held copies of videos that another source had already returned.

The merge step works like this:

1. Each source returns its 20 videos.
2. The merge step takes the union of the five lists. A video that two sources returned appears once.
3. So the pool holds 65 unique videos, not 100.
4. The 35 copies are not spread evenly. They concentrate between sources that do similar work. TTNN and item-CF both learn from co-watch behaviour, so they return many of the same videos. Content, popularity and social find videos in other ways, so their lists overlap less.

So the pool is not the configured mix at a smaller size. It shifts away from the overlapping sources, toward the sources that stand alone.

The figure shows one request as an illustration. The merge step reads the lists in a fixed order, TTNN first, and drops any video it has already kept. Item-CF's list repeats 16 of TTNN's 20 videos, so 16 of the 35 copies are in item-CF's list. Which of two overlapping lists keeps a shared video depends only on that order. The pair as a whole is the stable fact. TTNN and item-CF gave 24 unique videos from 40 slots. Content, popularity and social gave 41 from 60.

<figure class="viz" id="viz-A4-7-4-dedup">
<div class="ctl"><button type="button" data-s="0">20 slots each</button><button type="button" data-s="1">Raise each quota to 31</button><button type="button" data-s="2">Item-CF down</button></div>
<svg viewBox="0 0 720 322" role="img" aria-label="Five lists of candidate slots with copies removed by deduplication, the merged pool and its mix, for three cases"></svg>
<figcaption>Filled squares are kept; empty squares are copies of a video already kept. The lists are merged TTNN first. Illustration: the overlap pattern is invented, and raising the quota keeps the same overlap rates.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-7-4-dedup'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const S=[['TTNN','var(--c1)',20],['item-CF','var(--c3)',4],['content','var(--c4)',14],['popularity','var(--hi)',14],['social','var(--mute)',13]];
const X0=112,DX=13,Q=10;
const draw=st=>{const q=st===1?31:20;let s='',tot=0;
const kept=S.map((r,i)=>st===2&&i===1?0:(st===1?Math.round(r[2]*31/20):r[2]));
kept.forEach(k=>tot+=k);
s+=T(8,20,'Requested: '+(5*q)+' ('+q+' from each source)'+(st===2?'; item-CF does not answer':''),{b:1,fs:14});
S.forEach((r,i)=>{const y=36+i*34,down=st===2&&i===1;s+=T(8,y+15,r[0],{b:1});
if(down){s+=`<rect x="${X0}" y="${y+1}" width="${q*DX-2}" height="${Q+8}" rx="4" fill="none" stroke="var(--c2)" stroke-dasharray="5 4"/>`+T(X0+10,y+15,'no answer: the item-CF server is down',{c:'var(--c2)'});return}
for(let j=0;j<q;j++){const x=X0+j*DX;s+=j<kept[i]?`<rect x="${x}" y="${y+4}" width="${Q+1}" height="${Q+1}" fill="${r[1]}" fill-opacity="0.75" stroke="${r[1]}"/>`:`<rect x="${x}" y="${y+4}" width="${Q+1}" height="${Q+1}" fill="none" stroke="var(--mute)"/>`}
s+=T(X0+31*DX+8,y+15,kept[i]+' kept, '+(q-kept[i])+' copies')});
const py=222;s+=T(8,py+14,'Merged pool',{b:1});let x=X0;
S.forEach((r,i)=>{if(kept[i]){s+=`<rect x="${x}" y="${py}" width="${kept[i]*5}" height="20" fill="${r[1]}" fill-opacity="0.75" stroke="${r[1]}"/>`;x+=kept[i]*5}});
s+=T(x+8,py+15,tot+' unique',{b:1});
if(st<2){s+=T(8,268,'Mix of the pool: '+S.map((r,i)=>r[0]+' '+(100*kept[i]/tot).toFixed(1)+'%').join(', '));
s+=T(8,292,st?'155 requested, '+tot+' unique, '+(155-tot)+' copies. The volume is back; the mix is about the same as at 20.':'Configured: 20% each. 100 requested, 65 unique, 35 copies.',{c:'var(--mute)'});
s+=T(8,314,st?'More slots bought more of whatever survived: item-CF is still under 6%.':"Most copies are in item-CF's list: it repeats 16 of TTNN's 20 videos.",{c:st?'var(--c2)':'var(--ink)'})}
else{s+=T(8,268,"Degrade: the merge returns 61 candidates, and ranking runs on them.");
s+=T(8,292,"Fail the request: the merge waits for item-CF and returns an error, 0 candidates.",{c:'var(--c2)'});
s+=T(8,314,"Only item-CF's 4 unique videos are lost; its 16 copies were in TTNN's list anyway.",{c:'var(--mute)'})}
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.s===st)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.s)));draw(0)})();
</script>
</figure>

**Raising the quota fixes only the volume.** The obvious fix is to ask each source for more videos, until the pool reaches 100. That restores the count. But the overlapping sources still overlap at the same rate. So more slots buy more of whatever survived. In the figure, a quota of 31 per source gives about 101 unique videos, with about the same mix as at 20. So the two problems need two different actions:

```
volume problem        raise the quota
composition problem   measure the mix after deduplication
```

Effective weights cannot be read off the config file. The configuration sets item-CF at 20%. With TTNN merged first, item-CF adds 4 of the 65 unique videos, which is 6.2%. So the team counts each source's videos before and after deduplication, and compares the result with the configured shares (See A4.10.2).

**When a source fails.** A source can also fail: its index is down, or it does not answer in time. The merge step then has two possible responses:

- **Degrade.** The merge step builds the pool from the sources that answered. The pool is smaller, ranking runs on it, and the user still gets a feed.
- **Fail the request.** The request waits for the missing source, then returns an error. The user gets nothing.

The first response is called graceful degradation. Without it, each added source is one more way for a request to fail. So the system would become less reliable by becoming more sophisticated. The team therefore decides the degraded response in advance. Without that decision, the degraded response is an error page (See A8.2.4). Retrieval has two fallbacks of this kind. The first is a timeout: retrieval gets 40ms, and after that the system serves the cache or popularity. The second covers a corrupted ANN index: the system switches to content-based retrieval. Recall then falls from 65% to 45%, but users still see reasonable recommendations (See A8.8.1).

**The rule.** Measure the mix after deduplication, and do not read it off the configuration. Raise quotas only to fix the volume. Let a failed source shrink the pool, and never let it fail the request.

**What goes wrong.** A team that reads the config believes that item-CF fills 20% of the pool. With TTNN merged first, it fills 6.2%. Raising every quota to 31 gives about 101 videos, still with only 5.9% from item-CF. And a merge step that waits for every source turns one broken source into failed requests: 0 candidates instead of 61.

> KEY: Effective weights cannot be read off the config file. Deduplication removes copies where sources overlap, so the pool shifts toward the sources that stand alone. Measure the mix after deduplication, and raise quotas only to fix the volume.

> PITFALL: Raising every quota until the pool reaches 100, and treating the problem as solved. That restores the volume only. The overlapping sources still overlap, so the larger pool keeps the shifted mix.

#### Check yourself

1. Walk through what happens to 100 configured slots, 20 per source, when TTNN and item-CF return many of the same videos. Why does raising every quota to 31 not bring item-CF back to 20% of the pool?
2. An online store fills its home page from four sources of 25 products each: "bought together", "similar products", "bestsellers" and "brands you follow". The merged page has 70 unique products. Most duplicates are between "bought together" and "similar products". What does the shopper see less of than configured, and what would you measure?
3. In the figure's illustration, the social source stops answering. Describe the two possible responses of the merge step, and how many candidates the user gets with each.

<details><summary>Answers</summary>

1. The merge step keeps one copy of each video. TTNN is merged first, and 16 of item-CF's 20 videos are copies of TTNN's. So only 4 of item-CF's videos are new. Content, popularity and social lose fewer: 6, 6 and 7. The pool holds 65 unique videos, and item-CF supplies 4 of them, 6.2%. A quota of 31 asks every source for more, but item-CF's longer list repeats TTNN's at the same rate. So the pool grows to about 101 videos, and item-CF still supplies about 6 of them, 5.9%. The quota fixes the volume. Only a count after deduplication shows the composition.
2. The two lists repeat each other. So the page shows fewer distinct products from "bought together" and "similar products" than their 50 configured slots. Bestsellers and followed brands keep nearly all of their 25 each, so their share of the 70 rises above 25%. With 100 configured and 70 unique, 30 slots held copies. Measure each source's count before and after deduplication, and compare it with the configured 25%.
3. Degrade: the merge step builds the pool from the four sources that answered. Social's list added 13 videos that no other source returned. So the pool shrinks from 65 to 52, and ranking runs on 52 candidates. Fail: the request waits for social and returns an error, so the user gets 0 candidates. The first response is graceful degradation, and the team chooses it before any incident.

</details>

*Source: core A4.7 (Two Designs, and "Weight" Means Something Different in Each: deduplication, source failure); core A8.2 (At the Tail, Degrade Rather Than Optimize); core A8.8 (Disaster Recovery); qa Q135, Q138; review R01 #7, R02 #15.*

### A4.7.5 Blend weights and segment-dependent weights


**The question.** How are the five source weights chosen? And should every user get the same weights?

The weights are tuned by A/B test, and they should differ by segment. One vector fits the average user, and the average user has a history.

> EXAMPLE: The configured blend, read two ways.
>
> | Source | Weight | Quota merge: slots of 100 | Score fusion: term of the sum |
> |---|---|---|---|
> | TTNN | 0.35 | 35 | 0.35 x TTNN score |
> | Item-based CF | 0.15 | 15 | 0.15 x item-CF score |
> | Content-based | 0.25 | 25 | 0.25 x content score |
> | Popularity | 0.15 | 15 | 0.15 x popularity score |
> | Social | 0.10 | 10 | 0.10 x social score |

Under quota merge, the design recommended for candidate generation, the weights are slot shares (See A4.7.3). Under score fusion they are coefficients. Video A of A4.7.3 has the scores 0.80, 0.60, 0.70, 0.40 and 0.95. Its fused score is 0.28 + 0.09 + 0.175 + 0.06 + 0.095 = 0.70. The fusion reading applies only where every source scores every candidate on one scale.

**How the weights are tuned.** An A/B test chooses them, in three steps:

1. Start with equal weights: 0.2 for each source, so 20 slots each.
2. Test a variant with TTNN boosted to 0.35. Users are split at random between the two settings (See A7.8).
3. Measure recall on cold-start users as well as overall recall.

Step 3 is needed because the overall figure barely changes when new-user recall changes. New users are about 10% of traffic. So a 20-point change in their recall moves overall recall by only 0.10 x 20 = 2 points (See A7.3.2).

**One vector does not fit every user.** A single weight vector is tuned on average behaviour, and most traffic comes from users with history. So the tuned vector fits a warm user. Now apply the same vector to a brand-new user:

1. TTNN gets 35 of the 100 slots. Its vector for this user is built from age, country and device, which millions of users share. So a third of the slots hold a metadata guess (See A4.8.1).
2. Item-CF's 15 slots and social's 10 slots return nothing.
3. Content's 25 slots are thin, because the only query is signup context.
4. Only popularity's 15 slots work as designed.

<figure class="viz" id="viz-A4-7-5-slots">
<div class="ctl"><button type="button" data-u="0">Warm user</button><button type="button" data-u="1">One watched video</button><button type="button" data-u="2">Zero interactions</button></div>
<svg viewBox="0 0 720 222" role="img" aria-label="The same 35, 25, 15, 15, 10 slot split applied to three users, with each block marked as working, weak, thin or empty"></svg>
<figcaption>The same fixed vector for three users. Green blocks work as designed, orange blocks return weak or thin candidates, and dashed blocks return nothing. The warm user follows creators; the other two follow nobody.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-7-5-slots'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const SEG=[['TTNN',35],['content',25],['item-CF',15],['popularity',15],['social',10]];
const ST=[['works','works','works','works','works'],['weak','works','works','works','empty'],['weak','thin','empty','works','empty']];
const STY={works:['var(--c4)','0.3',''],weak:['var(--c3)','0.3',''],thin:['var(--c3)','0.12','6 4'],empty:['var(--mute)','0','6 4']};
const NOTE=[['Every source has evidence: a long history, seed videos, keys and follows.','The global vector was tuned on traffic like this user.'],
['One watched video gives item-CF a key and content a seed.','TTNN is still weak, and social stays empty until a first follow.'],
['35 slots hold a guess that millions of new users share.','25 slots stay empty. Only popularity\'s 15 slots work as designed.']];
const draw=u=>{let s=T(8,22,'One fixed vector, 35 / 25 / 15 / 15 / 10 slots, applied to this user',{b:1,fs:14}),x=10;const c={works:0,weak:0,thin:0,empty:0};
SEG.forEach((g,i)=>{const w=g[1]*7,st=ST[u][i],y=STY[st];c[st]+=g[1];
s+=`<rect x="${x}" y="36" width="${w}" height="44" fill="${st==='empty'?'none':y[0]}" fill-opacity="${y[1]}" stroke="${y[0]}" stroke-width="1.5"${y[2]?` stroke-dasharray="${y[2]}"`:''}/>`;
s+=T(x+w/2,63,g[0]+' '+g[1],{a:'middle'})+T(x+w/2,100,st,{a:'middle',b:1,c:st==='works'?'var(--c4)':st==='empty'?'var(--mute)':'var(--c3)'});x+=w});
s+=T(8,134,'Works as designed: '+c.works+' of 100 slots',{b:1})+T(330,134,'Weak or thin: '+(c.weak+c.thin),{b:1})+T(520,134,'Empty: '+c.empty,{b:1});
s+=T(8,170,NOTE[u][0])+T(8,194,NOTE[u][1],{c:u===2?'var(--c2)':'var(--ink)'});
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.u===u)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.u)));draw(0)})();
</script>
</figure>

So the weights should follow the evidence. For each request, the source table of A4.7.2 shows which sources have evidence, and so which weights mean something. For users without history, slots move toward content and popularity. As the history builds, they move back toward TTNN (See A4.8.3). Moving slots away from a dead source is not fine-tuning. It routes the slots around sources that return nothing.

**Other splits are hypotheses.** Teams also try seasonal weights, such as more popularity during holidays. Geographic weights and content-type weights are tried as well. Each is plausible, and none is established here. Each adds a weight vector to maintain. Each also adds a way for the system to behave differently from what anyone remembers configuring. So each split ships only after an A/B test supports it.

> NOTE: These source weights are not the ranking stage's serving weights. The source weights split the retrieval slots among five sources. The serving weights set how ranking combines its click, watch-time and engagement predictions into one score (See A5.5.3). The two are set separately.

**The rule.** Tune the source weights by A/B test, and judge each change by segment as well as by the average. Then let the weights vary by segment, according to which sources have evidence for the request.

**What goes wrong.** With the fixed vector, a zero-interaction user gets 25 empty slots and 60 weak or thin ones. Only 15 of the 100 slots work as designed. The overall recall barely shows it, because new users are about 10% of traffic.

> PITFALL: Tuning one global vector and reading only the overall recall. The average user is warm, so the tuned vector serves warm users. For a zero-interaction user, the same vector leaves 25 slots empty and fills 35 with a guess that millions of users share.

**Same pattern elsewhere.** The weights also depend on the domain. On a job board, a resume and a job posting are both rich text about skills, titles and seniority. So content matching compares two detailed descriptions, and it is close to a primary source there. In video, metadata is thin, and content is a backup for cold start (See A4.8.1). The general principle: a source's weight should follow how much evidence it has, in this domain and for this request.

#### Check yourself

1. Walk through the A/B procedure for the source weights. Why does the test measure recall for cold-start users, and not only overall recall?
2. A music app uses one fixed blend for everybody: 40% two-tower, 30% co-listening, 20% genre match and 10% followed artists. A listener opens the app for the first time. The listener ticked "jazz" at signup, has played nothing and follows nobody. How many of the 100 slots return candidates, and how many of those use the listener's own listening?
3. A teammate proposes a holiday weight vector with more popularity. What do you require before it ships, and why?

<details><summary>Answers</summary>

1. The team starts from equal weights, 0.2 per source. It then tests a variant with TTNN boosted to 0.35, with users split at random between the two settings. It measures recall on cold-start users as well as overall. New users are about 10% of traffic. So a 20-point loss in their recall moves overall recall by only 0.10 x 20 = 2 points. A TTNN boost gives more slots to the source that is weakest for new users. So the overall figure can look flat while new users lose recall.
2. Co-listening needs a played song as its key, and the listener has none, so its 30 slots are empty. Followed artists needs a follow, so its 10 slots are empty. The two-tower model returns 40 candidates, but its vector comes from signup context that many listeners share. Genre match returns 20 thin candidates from the "jazz" interest. So 60 of the 100 slots return candidates, and none of them uses the listener's own listening. This blend also has no popularity source, so no source works fully for this listener.
3. An A/B test that supports it, with results read by segment. Seasonal shifts are plausible, but none is established. Each new vector is one more setting to maintain. It is also one more way for the system to behave differently from what anyone remembers configuring.

</details>

*Source: core A4.7 (Blending at Runtime; Production Tuning; Why Multiple Sources Matter); core A4.7 (Multiple Retrieval Sources: How the weights are used); core A4.8 (Which Sources Are Even Available?; New Users); core A7.3 (Core Metrics); core A5.5 (Choosing the Blend Weights); qa Q1, Q135, Q136, Q137; review R01 #18, R02 #13.*

#### What to remember

- TTNN alone reaches about 50% Recall@100: 70% for warm users, 15% for new users. All five sources reach about 65%: 75% for warm users, 45% for new users. The gain comes from covering cold segments, and TTNN itself does not change.
- Cold start means that some sources return nothing. Item-CF needs a watched video as its key, and social needs a follow. Popularity stays in the blend because it always returns something.
- Content-based retrieval needs the video's description and a query. With signup context as its only query, it is thin and close to popularity.
- For candidate generation, use quota merge: each weight is a number of slots (35 / 25 / 15 / 15 / 10). Fusion needs every source to score every candidate, and a silent source has no correct fill value.
- A fused design must normalize or calibrate each source first. A source with larger scores dominates, whatever its weight.
- Deduplication: 20 from each of five sources can give 65 unique videos. The copies concentrate where sources overlap, such as TTNN and item-CF. Measure the mix after deduplication; raising quotas fixes only the volume.
- A failed source should shrink the pool, never fail the request.
- One weight vector fits the average user, who is warm. Tune the weights by A/B test, check them by segment, and shift them by segment.

## A4.8 Cold start: new users, videos and creators

Modules A4.2 and A4.7 introduced the five retrieval sources. Each source needs some evidence before it can return anything (See A4.7.2). This module asks what happens before that evidence exists. Three cases matter: a user who signed up a minute ago, a video uploaded an hour ago, and a creator with no audience yet. These are called cold-start cases. The module comes after A4.7, because each case is answered by which sources still work and how the blend weights shift. In cold start, several sources return nothing at all, and the two-tower model's score rests on metadata. So the module answers four questions in order. Which sources still work? What does a weak embedding mean? How does the system move weight to the two-tower model as clicks arrive? And how does a new creator get any traffic?

**Builds on:** the five sources and what each needs (See A4.7.2), and the two towers with their ID and content inputs (See A4.3.2).

### A4.8.1 Cold start: which sources are alive


**The question.** A new user opens the app for the first time, and a video went up an hour ago. Which of the five retrieval sources can return anything for each of them? And what changes after the user watches a first video?

> EXAMPLE: Two cold-start cases on the same morning.
>
> | Case | What exists | What does not exist yet |
> |---|---|---|
> | A new user opens the app at 9:00 | signup context: country, language, device, one stated interest (cooking) | watched videos, follows |
> | A video, "5-minute vegan pasta", went up at 8:00 | its title, category, creator and thumbnail | views, clicks, co-watches |

One question decides the status of each source: what must exist before it can return anything? Module A4.7 answers it for each source in general (See A4.7.2). Here the answer is applied to the two cases. A source is dead for a request when it returns nothing at all. A source is weak when it returns candidates, but few of them are relevant.

For the new user, the five sources behave as follows:

1. Item-based CF looks up the co-watch row of each video the user watched. The new user watched nothing, so there is no row to look up. Item-CF returns nothing.
2. The social source returns new videos from creators the user follows. The new user follows nobody, so social returns nothing.
3. Content-based retrieval matches video descriptions against a query. Usually the query is a video the user watched. The new user has none, so the query is signup context only: country, language, device and the stated interest. So its results are thin, and barely different from popularity.
4. Popularity returns trending videos. It needs nothing about the user, so it works fully.
5. The two-tower model (TTNN) still turns the user's features into a vector and searches the index. But the user tower's strongest input, watch history, is empty. So age, country and device decide the vector. Millions of users share those values, so millions get the same vector and the same recommendations. TTNN recall for new users is about 15%.

For the new video, the same question gives a different pattern:

1. Item-CF never returns it. The video appears in no co-watch row, because nobody has watched it together with anything.
2. TTNN can return it. The item tower runs on the video's metadata, and the vector goes into the index. But the ID part of the embedding is untrained, so the vector is an estimate from metadata only. TTNN recall for new videos is about 30-40% (See A4.8.2).
3. Content-based retrieval works fully. The title, category and creator existed at upload. So content can match the video to any user whose seed video is similar.
4. Popularity returns the video if it starts trending.
5. Social returns it to the creator's followers. So it works only if the creator already has followers.

The figure crosses the two cases. Each column is a user state, and the buttons switch between an old video and a new one.

<figure class="viz" id="viz-A4-8-1-alive">
<div class="ctl"><button type="button" data-item="0">Old video</button><button type="button" data-item="1">New video</button></div>
<svg viewBox="0 0 720 412" role="img" aria-label="Status of each of the five retrieval sources for three user states, for an old video or a new video"></svg>
<figcaption>Each cell says whether a source can return the video to a user in that state. Switch between an old video and a new one. The magenta frame marks the worst cell: a zero-interaction user and a new video.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-8-1-alive'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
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

**What goes wrong.** A fixed weight vector ignores which sources are dead. The configured blend gives TTNN 35 of the 100 candidate slots (See A4.7.5). For a new user, those 35 slots hold candidates from a vector that millions of users share. Item-CF and social return nothing, so their 15 + 10 = 25 slots stay unfilled. Content's 25 slots are thin. Only popularity's 15 slots work as designed. So the weights must shift by segment, toward content and popularity, for users without history.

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

*Source: core A4.8 (Which Sources Are Even Available?); core A4.7 (Why Multiple Sources Matter; Five Retrieval Sources; Production Tuning); core A4.2 (Type 2: Item-Based CF); qa Q63, Q134, Q136; review R02 #13.*

### A4.8.2 What a weak embedding for a new item means

**The question.** A video uploaded an hour ago has no clicks yet. Can the two-tower model give it an embedding, and how good is it? The model is called weak for a new video, not dead. What does "weak" mean for an embedding? And why is the error systematic instead of random?

The item tower reads three kinds of input:

- **The video's own ID.** A learned list of numbers per video ID. It learns only from interactions with that one video.
- **The creator.** Learns from interactions with all of that creator's videos.
- **Content features:** the title's text embedding, category, duration, hashtags. They exist at upload, before any click.

> EXAMPLE: Two cooking videos are uploaded today. Video 1's creator had 100K interactions in training. Video 2's creator is new, with 0 videos in training.
>
> | Input to the item tower | Video 1: known creator | Video 2: new creator |
> |---|---|---|
> | The video's own ID part | untrained: no clicks yet | untrained: no clicks yet |
> | The creator part | well trained, from 100K interactions | untrained: the creator never appeared in training |
> | Content features | available at upload | available at upload |
> | Resulting embedding | a better guess | weak and generic |

- **Both get an embedding,** so retrieval can find both. But embeddings are learned from interactions, so a part with no training data carries nothing. Video 1's creator part brings what training learned about the creator. Video 2 has only its content features.
- **"Weak" means it says little about who will like it.** A new "5-minute vegan pasta" video is placed near cooking videos in general, not near the users who like quick vegan meals. So broad cooking fans see it, and its specific audience misses it. Two-tower recall is about 30-40% for new videos, against about 50% on average and 70% for warm users.
- **The ID part learns only at a retrain,** after the video has clicks. The two-tower model starts learning a new video after about 100 clicks (See A4.8.3). Recomputing the embedding with the current tower reuses the untrained ID part, so it does not help (See A4.6.6).
- **Two additions cover the gap.** Content features give some signal from upload, and better content encodings such as CLIP improve it (See A3.5.2). Other sources, popularity and content-based retrieval, find new videos without clicks and show them to some users, so they collect their first clicks (See A4.8.3).

The second example shows where such an embedding is placed, and which users it reaches.

> EXAMPLE: Two videos went up this morning, both in the cooking category.
>
> | Video | Clicks so far | Its real audience |
> |---|---|---|
> | "5-minute vegan pasta" | 0 | quick-meal vegans |
> | "2-hour BBQ tutorial" | 0 | weekend barbecue fans |

The item tower turns each video into a vector of 64 numbers. It reads two kinds of input: an ID embedding for the video, and content features such as title, category and creator (See A4.3.2). An old video and a new video get their positions in different ways:

1. Take an old cooking video with 1M views. Training adjusted its ID embedding on those views. So its vector encodes who watched it and what else those users watch. It sits near the users who watch it.
2. Now take the new pasta video. Its ID embedding has had no training, so it carries nothing useful. Only the title, category and creator decide where the vector goes.
3. The item tower maps those features the way it learned to on other videos. So the vector sits near the average of cooking videos with similar metadata.
4. The BBQ tutorial has the same category, so the tower also places it near the cooking average. Their titles differ, and how far a title moves its video depends on how informative the title encoding is (See A3.5.1). In this illustration, the two are placed close together, although their audiences differ.
5. At serving time, FAISS returns the videos nearest to each user's vector. A broad cooking fan's vector sits near the cooking average, so the pasta video is retrieved for broad cooking fans. Many of them will not care.
6. A quick-meal vegan's vector sits near old vegan videos with real histories. The pasta video is not near them yet, so its real audience often does not get it.

<figure class="viz" id="viz-A4-8-2-weak">
<div class="ctl"><button type="button" data-t="0">At upload</button><button type="button" data-t="1">After a retrain on their clicks</button></div>
<svg viewBox="0 0 720 352" role="img" aria-label="Illustration of where two new cooking videos sit among groups of users, at upload and after a retrain on their first clicks"></svg>
<figcaption>Illustration, not computed positions: a flat picture of the 64-number space. Blue dots are users. At upload both new videos sit near the cooking average, so the pasta video is nearest to broad cooking fans. After a retrain on their clicks, each video sits next to its own audience.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A4-8-2-weak'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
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

**How weak depends on the inputs.** A new video from an established creator gets a better estimate. The creator input was trained on that creator's earlier videos, for example 100K interactions. But the video's own ID part is still untrained. A video from a brand-new creator gets a weak, generic embedding, because neither its ID nor its creator input was trained. The first table above shows both cases.

**The rule.** A weak embedding is present but low in information. It comes from metadata, sits near the category average, and is retrieved for the wrong users. So do not rely on embeddings alone for new items. Three mechanisms handle them, each with its own actor:

1. Content-based and popularity sources carry the new video, because neither relies on a learned ID (See A4.8.1).
2. After enough clicks, about 100 or more, a retrain teaches the video's ID part. Recomputing the embedding with the current tower does not help, because the ID part is still untrained (See A4.6.6).
3. Better content features, such as CLIP encodings of the title and thumbnail, improve the estimate from day one (See A3.5.3).

**What goes wrong.** Treating TTNN as enough for new videos. Measured on new videos alone, recall is about 30-40% with TTNN alone. With content and popularity blended in, it is about 40-50%. The other sources find part of the audience that TTNN misses.

> PITFALL: Reading "weak" as "missing". The vector exists, sits in the index, and is retrieved. The failure is where it sits. A second wrong move follows from the first: recomputing the embedding to fix it. Recomputing runs the same weights, and the ID part is still untrained, so the clicks do not enter the vector. Only a retrain on the video's clicks changes the ID part.

**Same pattern elsewhere.** A music app embeds a new song from its ID, artist and genre. A new song by an artist with a long play history gets a better guess than a debut by an unknown artist. Inputs shared with older items carry what training learned from those items. The item's own ID carries nothing until it has interactions. An online store's two-tower model gets a new product with a title, a category and a brand, and no sales yet. Its embedding is weak, not missing. It sits near similar products. Content-based and new-arrival or popularity sources carry it. A retrain after enough interactions learns its ID. In any two-tower system, an item's ID part learns only from interactions. So new items depend on content features and other sources until a retrain has their first interactions.

#### Check yourself

1. Walk through what the item tower does with a new video from a creator with 100K interactions, input by input. Which part is untrained, and why is it still a better guess than a new creator's video?
2. A teammate says: "The item tower can embed any new video, so new videos need no special handling." What is right, and what goes wrong in production?
3. Walk through why the new "5-minute vegan pasta" video sits near the average of cooking videos instead of near quick-meal vegans. Which input is missing, and which inputs decide the position?
4. A job board uses a two-tower model. A posting goes up at 9:00 with a title, a company and a skills list. Can it be retrieved at 9:05? How good is its embedding, and what will change it?
5. A new video comes from a creator with millions of followers. Is its embedding still weak? Which other source helps it?

<details><summary>Answers</summary>

1. Its own ID part is untrained: no clicks yet. Its creator part learned from 100K interactions, so it is well trained. Its content features exist at upload. A new creator's video also has an untrained creator part, so only its content features carry information.
2. Right: every video gets an embedding, so retrieval can find it. Wrong: the embedding is weak. It reaches broad category fans and misses the specific audience, with recall of about 30-40% against about 50% on average. So new videos also need content features and other sources, such as popularity and content-based retrieval.
3. The ID part of its embedding has had no training, so it carries nothing. Only the title, category and creator carry signal. The tower maps them the way it learned on similar-looking old videos. So the vector sits near the average of those videos, which is the cooking average. The quick-meal vegans are reached through a learned ID, and that needs clicks and a retrain.
4. Yes. The item tower runs on the posting's metadata, and its vector goes into the index without a retrain. The vector is weak: it sits near postings with a similar title and skills, not near the users who will apply. Content matching carries it well, because a posting and a resume are both rich text. A retrain after its first applications teaches its ID part.
5. It is less weak, but still weak. The creator input was trained on the creator's earlier videos, so the estimate is better. The video's own ID part stays untrained until a retrain. The social source also helps, because it returns the video to the creator's followers.

</details>

*Source: core A4.8 (Cold-Start Items and Embedding Quality; Why New Items Get Weak Embeddings (Out-of-Distribution); Which Sources Are Even Available?; New Videos (New Content)); core A4.3 (Architecture); core A4.6 (Recompute vs Retrain); core A4.7 (Multiple Retrieval Sources); qa Q25, Q53; review R01 #17, R01 #3, R02 #12.*

### A4.8.3 Ramping new videos and new users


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

<figure class="viz" id="viz-A4-8-3-ramp">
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

**Why the two ramps work differently.** The user tower reads watch history as an input, and it runs on every request (See A4.6.6). So each new watch changes the user's vector at the next request, with no training. A video's clicks change its vector only through its ID part, and the ID part changes only at a retrain. Retrieval retrains every 6-12 hours (See A8.5.3). So the video's clicks reach TTNN only through the next retrain after them.

**The rule.** Move weight from content and popularity to TTNN as each side's evidence grows. For a user, the evidence is watch history, and it counts at the next request. For a video, the evidence is clicks, and they count only after a retrain.

**What goes wrong.** Each end of the ramp has its own failure. Giving TTNN its full 0.35 weight from the start fills 35 of 100 slots. Those slots come from a vector that millions of new users share (See A4.8.1). Holding a video on content after its clicks arrive also fails. Content-based retrieval uses only metadata, so it cannot match user taste. Only the clicks, through TTNN, place the video near its real audience.

> NOTE: The thresholds of about 10, 100 and 1,000 interactions are approximate. No source in these notes derives them. The first user threshold, about 10, is also the boundary of the new-user segment in recall reports (See A7.3.2). New users there have fewer than 10 interactions.

#### Check yourself

1. Walk through the first 1,000 clicks of a new video. Which source carries it at each stage, and which component changes the video's embedding?
2. An online store's user tower reads each shopper's purchase history. A new shopper makes a first purchase. Does the shopper's next request already use it? Does a new product's first sale reach its embedding as fast?
3. A video has 40 clicks. A teammate recomputes its embedding with the current tower "to include the clicks". What changes in the vector, and what would change it?

<details><summary>Answers</summary>

1. At upload, content-based retrieval matches it to similar high-quality videos by title, category and creator. Popularity shows it to a small slice of users set aside for exploration, and their clicks and watch time are the first signals. After about 100 clicks, a retrain starts to learn the video's ID part. So TTNN's position for the video starts to come from real viewers. After about 1,000 clicks, TTNN is the primary source, and content and popularity stay as diversity sources. The component that changes the embedding is the retrain, through the ID part.
2. Yes for the shopper. Purchase history is an input to the user tower, which runs on every request. So the purchase counts at the next request, with no retrain. No for the product. Its sale changes the product's ID part only at the next retrain, and a single sale carries little signal.
3. Nothing useful changes. Recomputing runs the same weights, so the video's ID part is still untrained, and the 40 clicks are not in it. Only a retrain on those clicks changes the ID part. The ID part starts to learn after about 100 clicks.

</details>

*Source: core A4.8 (New Videos; New Users); core A4.6 (Recompute vs Retrain); core A8.5 (FAISS Rebuild Frequency and Model Retraining Coupling); core A4.7 (Five Retrieval Sources); core A7.3 (Coverage by User Segment; Production Tuning); review R01 #3, R02 #12.*

### A4.8.4 New creators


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

**A typical allocation.** For new-creator content, a typical traffic allocation is popularity 30%, content-based 40%, explore/exploit 20% and verified boost 10%. These four numbers answer a different question from the retrieval blend. The blend splits every request's 100 candidate slots among five sources (See A4.7.5). The 30 / 40 / 20 / 10 split describes how traffic for new-creator content is divided among four mechanisms. Two of the four are not retrieval sources. Explore/exploit is an allocation rule, and the verified boost is a score adjustment.

<figure class="viz" id="viz-A4-8-4-two-splits">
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

**What goes wrong.** Without these mechanisms, a new creator gets no impressions. Then the videos never collect the clicks that would teach the model about them. A2.4.2 shows where this ends: niche creators get no impressions and disappear from the catalog (See A2.4.2). A second failure sits in re-ranking. Re-ranking has its own new-creator boost, added to the relevance term. Its effect is an average, such as 1-2 slots per slate. So it cannot guarantee any slot. A rule such as "at least one new creator in every slate" needs a quota (See A6.6.2).

> PITFALL: Trying to reconcile 30 / 40 / 20 / 10 with the blend's 35 / 25 / 15 / 15 / 10. The first is a traffic policy for new-creator content, and two of its four parts are not retrieval sources. The second splits each request's candidate slots among five sources. They describe different things, so they need not agree.

**Same pattern elsewhere.** A startup posts its first job on a job board. It has no applicants, so co-application CF never returns it. In the same way, item-CF never returns a new creator's first video. Skills and title matching carries the job, because the posting is rich text. Any system that ranks by measured reactions needs a separate path for items with no measurements. Otherwise those items are never shown, so they are never measured.

#### Check yourself

1. Walk through how a new channel's first video gets its first impressions. Which mechanisms act before any view exists, and why do first impressions matter?
2. An online marketplace gets a new seller with no sales and no reviews. Name the four mechanisms in that setting. Which of them are retrieval sources?
3. A product manager asks for "at least one new-creator video in every slate". The team proposes a larger re-ranking boost. Will that work?

<details><summary>Answers</summary>

1. Popularity shows the video to a small slice of users set aside for exploration. Content-based matching places it next to existing high-quality videos in its category. Explore/exploit reserves a small share of traffic for low-confidence items like this one. A verified creator also gets an initial boost. All four act before any view exists. First impressions matter because they decide later visibility. The first reactions are the only measurements that the reaction-based parts of the system can read.
2. Popularity shows the new listings to exploratory shoppers. Content matching uses each listing's title, category and description. Explore/exploit gives a small share of traffic to low-confidence listings. A reputation boost goes to verified sellers. Only popularity and content matching are retrieval sources. Explore/exploit is an allocation rule, and the boost is a score adjustment.
3. No. A boost adds to the relevance term, so its effect is an average, such as 1-2 slots. Some slates will still have no new-creator video. A guarantee needs a quota: a slot reserved for a new-creator video, as with ads (See A6.6.2).

</details>

*Source: core A4.8 (New Creators); core A4.8 (Cold-Start Items and Embedding Quality); core A2.4 (The Feedback Loop Trap); core A6.6 (Business Constraints: What MMR Can and Cannot Guarantee); qa Q3, Q25, Q136.*

#### What to remember

- For a new user, item-CF and social return nothing. Content is thin, because it has only signup context. TTNN is weak at about 15% recall, and popularity works fully.
- For a new video, item-CF returns nothing, and TTNN is weak at about 30-40% recall. Content works fully. Popularity works if the video trends, and social only if the creator has followers.
- Item-CF needs two things: the video in the co-watch table, and one watched video as the lookup key. So it starts working after the first watch.
- A weak embedding exists, but it sits near its category average, because its ID part is untrained. A retrain on its clicks (about 100 or more) fixes that. Recomputing does not.
- A video moves to TTNN after about 100 clicks and relies on it after about 1,000. A user gets more TTNN weight from about 10 interactions, and TTNN dominates by about 100.
- A fixed 0.35 TTNN weight gives a new user 35 slots from a vector that millions share. So shift the weights by segment.
- New-creator traffic splits 30 / 40 / 20 / 10 among popularity, content, explore/exploit and a verified boost. This is a traffic policy, separate from the retrieval blend.
