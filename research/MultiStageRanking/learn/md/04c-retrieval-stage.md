## 4.6 Multiple retrieval sources

Section 1 showed that retrieval fills its 100 candidate slots from five sources (See 1.3.3). Modules 4.3 to 4.5 built one of them: the two-tower model (TTNN) and the index it searches. This module asks why TTNN needs the other four, and how five lists become one. First it shows where TTNN alone falls short, and what each source needs before it can return anything. Then it compares the two ways to combine sources: score fusion and quota merge. Next it shows what deduplication and a failed source do to the merged list. It ends with how the weights are chosen, and why one weight vector does not fit every user. Every recall figure in this module is end-to-end Recall@100, not the ANN recall of 4.5.2.

### 4.6.1 Why one source is not enough

**The question.** TTNN is the strongest single source. Why does it leave recall low for some users? And where does the gain from four more sources come from?

Recall@100 is the share of the videos a user engaged with that appear among that user's 100 candidates. Ranking scores only those 100. So a video outside them cannot reach the user, whatever ranking does (See 9.3.2).

> EXAMPLE: Two users. Each engaged with 20 videos during the test period. Recall@100 counts how many of those 20 videos were among the 100 candidates.
>
> | User | Watch history | Found by TTNN alone | Found by all five sources |
> |---|---|---|---|
> | Warm user | 500 or more watched videos | 14 of 20 = 70% | 15 of 20 = 75% |
> | New user | 3 watched videos | 3 of 20 = 15% | 9 of 20 = 45% |
>
> The percentages are the system's figures for warm users and for new users. The 20 videos per user are an illustration.

Follow the two users through retrieval:

1. The user tower turns each user's features into a list of 64 numbers (See 4.3.1). Its strongest input is watch history (See 4.3.2).
2. The warm user's history is long, so the vector reflects this user's own tastes. The index returns the 100 videos nearest to it. Of the user's 20 videos, 14 are among them.
3. The new user has watched only 3 videos. That history is thin, so age, country and device decide much of the vector. Millions of users share those values. So TTNN gives this user nearly the same 100 videos as many other new users. Only 3 of the user's 20 videos are among them.
4. The other four sources find candidates in other ways. Item-based CF looks up the videos often watched together with the 3 watched videos. Content-based retrieval finds videos whose descriptions resemble them. Popularity adds what is trending. With these sources in the blend, the new user's count rises from 3 to 9 of 20.
5. For the warm user, the count rises from 14 to 15. TTNN is already strong for this user, so the other sources add little.

<figure class="viz" id="viz-4-6-1-found">
<svg viewBox="0 0 720 250" role="img" aria-label="Twenty engaged videos for a warm user and for a new user, and how many of them TTNN alone and all five sources place among the 100 candidates"></svg>
<figcaption>Each dot is one of the user's 20 engaged videos, and a filled dot is among the 100 candidates. The blend adds 1 video for the warm user and 6 for the new user. The 20 videos are an illustration; the percentages are the segment figures.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-6-1-found'),svg=f.querySelector('svg');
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

The average row is weighted by traffic, so it is not the mean of the rows above it. Section 4.10 splits users by the length of their history instead, and adds a regular segment (See 4.10.2). It also shows how that weighted average is computed (See 4.10.1).

**The rule.** Blending does not change TTNN. The model, its vector for each user and its scores stay the same with or without the other sources. The other sources add candidates that they find in other ways. So the gain is largest where TTNN is weakest: 5 points for warm users and 30 points for new users. This is why adding sources beats tuning one model when cold start is a large share of traffic. Tuning changes how TTNN uses its inputs. A new user's main input, watch history, is nearly empty, and no tuning adds history that does not exist.

**Low recall, and no candidates at all.** Cold start is more than a low recall number. A low number suggests a weak model, which a better model could fix. But in cold start some sources return nothing at all:

- A weak source returns candidates, but few relevant ones. TTNN is weak for a new user.
- A dead source returns nothing. Item-CF is dead for a user with no watched video, because it has no video to look up. Social is dead for a user who follows nobody.

A better model inside a dead source changes nothing, because the source has no input to work on. For a user with zero interactions, two of the five sources are dead (See 4.8.1).

This also explains why popularity stays in the blend. It is not the most accurate source. It needs nothing about the user, so it always returns something.

**What goes wrong.** With TTNN alone, new users stay at 15% recall. Then 17 of the new user's 20 videos never reach ranking, and no later stage can add them back. Tuning TTNN harder does not lift this segment, because its main input is nearly empty. Removing popularity fails in the same place. A user with zero interactions is then left with thin content results and a TTNN guess.

> KEY: Blending does not improve TTNN. It adds sources that find candidates in other ways. So the gain is largest where TTNN has the least history to read: +5 points for warm users, +30 points for new users.

> PITFALL: Treating cold start as a low-recall problem inside TTNN, and tuning the model to fix it. For a user with zero interactions, item-CF and social return nothing at all, and TTNN's main input is empty. No model change alters either fact. Sources that need other evidence do.

**Same pattern elsewhere.** An online store has the same split. A new product has a title, a category and a brand, but no sales. So its two-tower embedding is weak: it sits near similar products, and not near its real buyers. Content-based retrieval and new-arrival or popularity lists carry the product until a retrain learns its ID from real purchases. The general principle: a model that learns from interactions needs other sources for the users and items that have none.

#### Check yourself

1. Walk through why TTNN finds 14 of a warm user's 20 videos but only 3 of a new user's 20. Then say where the new user's extra 6 videos in the blend come from.
2. A music app's two-tower model reaches 70% recall for long-time listeners and 15% for listeners in their first week. First-week listeners are half of the app's traffic. The team plans a quarter of model tuning. What would you ask them to try first? And what is it worth if the result matches the video numbers?
3. A teammate removes popularity from the blend because "its videos are not personalized". Which users lose the most, and why?

<details><summary>Answers</summary>

1. The user tower's strongest input is watch history. The warm user's long history makes the vector reflect this user's own tastes. So the index returns 14 of the user's 20 videos. The new user has 3 watched videos, so age, country and device decide much of the vector. Millions of users share those values, so TTNN returns a near-generic list that holds 3 of the 20. In the blend, item-CF and content-based retrieval start from the 3 watched videos, and popularity adds trending videos. Together they raise the count from 3 to 9, so recall rises from 15% to 45%.
2. Ask them to add sources that need other evidence before they tune the model. First-week listeners have a thin listening history, and that history is the model's strongest input. Tuning cannot add history that does not exist. A popular-now list, genre matching from signup and a co-listening lookup from the first songs can all return candidates for these listeners. Suppose the blend lifts this segment from 15% to 45%, as it does for new video users. Then this segment alone adds 0.5 x 30 = 15 points to overall recall.
3. Users with zero interactions lose the most. Item-CF and social return nothing for them. Content has only signup context, so its results are thin. TTNN's vector for them is shared by millions of similar new users. Popularity needs nothing about the user, so it was the one source that worked fully for them. New videos also lose a path, because popularity returns a new video once it starts trending.

</details>

*Source: core 3.5 (Multiple Retrieval Sources: Where the gain comes from); core 6.4 (Why Multiple Sources Matter; Coverage by User Segment); core 6.1 (Core Metrics: Recall@K); qa Q1, Q63, Q134; review R01 #17, R01 #18.*

### 4.6.2 The five sources and what each needs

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
2. **Item-based CF needs two things.** The video must appear in the co-watch table. And the user must have watched at least one video, to use as the lookup key. One watched video is enough. So item-CF is the first source to start working as a new user begins to watch. That makes it the bridge out of cold start. It is not a cold-start source, because it returns nothing before the first watch (See 4.7.3).
3. **Content-based retrieval also needs two things.** The first is the video's own description: title, category, creator, thumbnail, duration and hashtags. All of it exists the moment the video is uploaded. The second is a query. Content is used in two ways. Item to item means "you watched a cooking video, here are others". Profile to item means "your profile says cooking". For a user with no watched video, the only query is signup context: country, language, device and a stated interest. That query is thin, so the results are close to popularity.
4. **Popularity needs nothing about the user.** It reads counts such as views and likes, for example 1M views in 24 hours, and the list is recomputed every hour. So it is never dead. It fails on niche interests, because videos with few views never reach the trending list.
5. **Social needs an explicit follow.** It returns new uploads by creators the user follows. A user who follows nobody gets nothing from it. It also adds little novelty, because it shows only creators the user already follows.

Content-based retrieval has one more limit. It compares only the axes that somebody wrote down, such as category, creator and hashtags. So it will never find that woodworking viewers also watch bread-making. Only behaviour shows that, through co-watching (See 4.7.1).

The figure puts the two sides of each source next to each other. A source is dead when a need on either side is missing.

<figure class="viz" id="viz-4-6-2-needs">
<svg viewBox="0 0 720 342" role="img" aria-label="For each of the five sources, what it needs from the user, what it needs from the videos, and when it returns nothing"></svg>
<figcaption>Green: present for every request. Orange: can be missing, and then the source returns nothing. Item-CF is the only source with a need on both sides that can be missing.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-6-2-needs'),svg=f.querySelector('svg');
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

**What goes wrong.** Two errors recur, and each one misjudges a block of slots. First, item-CF gets listed as a cold-start source, because it needs no user embedding. It still needs a watched video as its key, so it returns nothing at zero interactions. Second, content-based retrieval gets counted at full strength for new users, because video metadata exists at upload. That describes the video side only. Without a seed video, its query is signup context, and its results are close to popularity. With the configured blend, a zero-interaction user gets nothing in 25 of the 100 slots: item-CF's 15 and social's 10 (See 4.6.5).

> FIXED: Earlier notes said that content-based retrieval needs nothing from the user, and counted it at full strength for a new user. That described only the video side: the metadata exists at upload. Content-based retrieval also needs a query. For a user with no watched video, the query is signup context only, so the results are thin and close to popularity.

> PITFALL: Expecting content-based retrieval to find what viewers combine across categories. It compares descriptions, so it finds only relations that the written-down axes contain. Woodworking and bread-making share no category, creator or hashtag, so content never links them. Co-watch data does.

**Same pattern elsewhere.** An online store can ask the same question of its sources. A "bought together" list needs a product in the shopper's history as its key, so it returns nothing on a first visit. A bestseller list needs nothing about the shopper. A "similar products" list needs product descriptions and a seed product. The same question also decides between whole designs: what does each option require, and does that requirement exist here (See 9.1.2)? The general principle: a source helps a request only when the evidence it needs exists for that request.

#### Check yourself

1. Walk through what item-CF needs before it can return a video. Say why each of the two needs can be missing.
2. A podcast app has the same five kinds of source. A listener signed up yesterday and ticked "history" as an interest. The listener has played one episode and follows no show. Which sources can return candidates, and which of them are thin or weak?
3. A teammate says: "Popularity and content are never dead, so they are our two best sources." What is wrong with this reasoning?

<details><summary>Answers</summary>

1. Item-CF returns the top of the co-watch row of a video the user watched. So first, the user must have watched at least one video, because that video is the lookup key. A user with zero interactions has no key. Second, the candidate must appear in the co-watch table. A video uploaded today has no co-watches yet, so it is in no row, and item-CF cannot return it.
2. Co-listening CF works, because the one played episode is a key for its lookup. Content-based retrieval works, with the played episode as its seed. Before that play, its only query was the "history" interest, which is thin. Popularity works, because it needs nothing about the listener. Social returns nothing, because the listener follows no show. The two-tower model returns candidates, but weak ones, because one episode is a very thin history.
3. "Never dead" means that a source always returns something. It does not measure how relevant the results are. Popularity is in the mix because it always returns something, and it fails on niche interests. Content compares only the written-down axes, and with signup context alone it is close to popularity. For a warm user, TTNN alone reaches 70% recall, and the other four sources together add only 5 points.

</details>

*Source: core 6.4 (Why Multiple Sources Matter; Five Retrieval Sources); core 3.4 (Type 2: Item-Based CF); core 6.5 (Popularity/Trending List; Refresh Cadence by Input); core 7.1 (What Is True Across All of Them); qa Q134, Q136; review R02 #13.*

### 4.6.3 Quota merge vs score fusion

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

Fusion makes a second assumption: that the five scores are the same kind of number. They are not. A TTNN dot product, a normalized view count and a binary follow flag are unrelated quantities. A weighted sum treats them as one kind of number. So a source whose scores run higher dominates the sum, whatever its weight. Suppose one source's scores run from 0 to 10 and the others from 0 to 1. At weight 0.15, that source still adds up to 1.5. The other four sources together add at most 0.35 + 0.25 + 0.15 + 0.10 = 0.85. Lowering its weight to compensate does not fix this. The weight would then correct the scale, and it would no longer show how much the source matters. So a fused design must put the scores on one scale first. It can normalize within each source, or calibrate each score to a probability (See 7.5.3).

Quota merge needs neither assumption. Ranking scores the merged pool with one model, and that model produces one comparable score per video. So the merged pool does not need accurate scores. It needs to include the right videos. Retrieval's job is coverage, and ranking's job is precision.

<figure class="viz" id="viz-4-6-3-designs">
<div class="ctl"><button type="button" data-m="0">Fusion, blank = 0</button><button type="button" data-m="1">Fusion, blank = mean 0.50</button><button type="button" data-m="2">Quota merge</button></div>
<svg viewBox="0 0 720 296" role="img" aria-label="Score fusion with two fill rules for blank cells, and quota merge of five candidate lists, for videos A and B"></svg>
<figcaption>Switch the fill rule and watch the order of A and B flip. Under quota merge no blank cell exists, because a source that did not find B simply does not list it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-6-3-designs'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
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

> WEAK: These two are easy to confuse: the failure of quota merge and the failure of fusion. Deduplication belongs to quota merge. Two lists can return the same video, so the merged pool is smaller than the configured slots (See 4.6.4). It cannot happen in fusion, where each candidate has one fused score. The blank cell belongs to fusion. A source that did not return a video has no score for it. It cannot happen in quota merge, where each source lists only what it found. Before naming a failure, name the design it belongs to.

**The rule.** Use quota merge for candidate generation. The sources do not share one set of candidates. So fusion would need scores that do not exist, and no fill value is correct. A fused design must still put every source on one scale before the weighted sum.

**What goes wrong.** Under fusion, the order of A and B flips with the fill rule. With zero, B scores 0.61 against A's 0.70. With the mean, B scores 0.74. Neither fill value was measured. Without a common scale, one source sets the order whatever its weight, as in the case of 1.5 against 0.85.

> PITFALL: Lowering the weight of a source whose scores run high, to stop it dominating a fused score. The weight then corrects the scale and no longer shows how much the source matters. The scores also stay on unrelated scales. Normalize within each source, or calibrate to a probability, before any weighted sum.

**Same pattern elsewhere.** The ranking stage meets the same scale problem when it blends its three heads into one score. A head whose probabilities run too high dominates the blend, so each head is calibrated first (See 5.5.2). Calibration and the choice of weights are separate steps. Calibration puts the scores on one scale and produces no weight. The weights are chosen afterwards, from business value, and confirmed by A/B test (See 5.5.3). The general principle: a weighted sum means something only when its terms share one scale.

#### Check yourself

1. Walk through what score fusion does with video B. Compute B's fused score with each fill rule. Why does neither result settle whether B should rank above A?
2. A shopping site fuses three sources with weights 0.5, 0.3 and 0.2. The first is a two-tower score from 0 to 1. The second is a "bought together" count from 0 to 40. The third is a "brands you follow" flag of 0 or 1. Which source sets the order, and what would you change?
3. A reviewer says the main risk of a fused design is that duplicates shrink the candidate list. What is wrong with that? What are fusion's two real assumptions?

<details><summary>Answers</summary>

1. Fusion multiplies each source's score by its weight and adds the products. B has no score from item-CF or social, so the blank cells must be filled first. With zero, B = 0.35 x 0.85 + 0.25 x 0.90 + 0.15 x 0.60 = 0.6125. That is below A's 0.70. With 0.50 in both blank cells, B = 0.6125 + 0.075 + 0.05 = 0.7375, above A. Neither result settles it, because neither fill value was measured. Zero lowers B only because two sources did not return it, and the mean is an arbitrary number.
2. The "bought together" count sets the order. At weight 0.3 it adds up to 0.3 x 40 = 12. The other two sources together add at most 0.5 x 1 + 0.2 x 1 = 0.7. So a product's count sets its place, whatever the weights are. The flag adds a second problem. It is 0 for every brand the shopper does not follow. So it lowers those products only because they are not followed. Normalize each source to one scale before any sum. Better, use quota merge to build the candidate list, and let one ranking model score it.
3. Duplicates are a quota-merge problem. In fusion every candidate gets one fused score, so nothing needs deduplication. Fusion's first assumption is that every source can score every candidate. That is false. Social has nothing outside followed creators. Item-CF has nothing outside the rows of the user's watched videos. Popularity has no per-user score. The second assumption is that the scores share one scale. A dot product, a view count and a follow flag do not.

</details>

*Source: core 6.4 (Two Designs, and "Weight" Means Something Different in Each; Blending at Runtime); core 3.5 (Multiple Retrieval Sources: How the weights are used); core 4.5 (Scoring at Serving Time; Choosing the Blend Weights); qa Q135, Q137; review R01 #8, R01 #9; weakness 06 (failure modes of two designs get swapped); weakness 04 (calibration vs blend weights).*

### 4.6.4 Deduplication and source failure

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

<figure class="viz" id="viz-4-6-4-dedup">
<div class="ctl"><button type="button" data-s="0">20 slots each</button><button type="button" data-s="1">Raise each quota to 31</button><button type="button" data-s="2">Item-CF down</button></div>
<svg viewBox="0 0 720 322" role="img" aria-label="Five lists of candidate slots with copies removed by deduplication, the merged pool and its mix, for three cases"></svg>
<figcaption>Filled squares are kept; empty squares are copies of a video already kept. The lists are merged TTNN first. Illustration: the overlap pattern is invented, and raising the quota keeps the same overlap rates.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-6-4-dedup'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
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

Effective weights cannot be read off the config file. The configuration sets item-CF at 20%. With TTNN merged first, item-CF adds 4 of the 65 unique videos, which is 6.2%. So the team counts each source's videos before and after deduplication, and compares the result with the configured shares (See 4.11.2).

**When a source fails.** A source can also fail: its index is down, or it does not answer in time. The merge step then has two possible responses:

- **Degrade.** The merge step builds the pool from the sources that answered. The pool is smaller, ranking runs on it, and the user still gets a feed.
- **Fail the request.** The request waits for the missing source, then returns an error. The user gets nothing.

The first response is called graceful degradation. Without it, each added source is one more way for a request to fail. So the system would become less reliable by becoming more sophisticated. The team therefore decides the degraded response in advance. Without that decision, the degraded response is an error page (See 8.2.4). Retrieval has two fallbacks of this kind. The first is a timeout: retrieval gets 40ms, and after that the system serves the cache or popularity. The second covers a corrupted ANN index: the system switches to content-based retrieval. Recall then falls from 65% to 45%, but users still see reasonable recommendations (See 8.7.1).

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

*Source: core 6.4 (Two Designs, and "Weight" Means Something Different in Each: deduplication, source failure); core 6.3 (At the Tail, Degrade Rather Than Optimize); core 6.6 (Disaster Recovery); qa Q135, Q138; review R01 #7, R02 #15.*

### 4.6.5 Blend weights and segment-dependent weights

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

Under quota merge, the design recommended for candidate generation, the weights are slot shares (See 4.6.3). Under score fusion they are coefficients. Video A of 4.6.3 has the scores 0.80, 0.60, 0.70, 0.40 and 0.95. Its fused score is 0.28 + 0.09 + 0.175 + 0.06 + 0.095 = 0.70. The fusion reading applies only where every source scores every candidate on one scale.

**How the weights are tuned.** An A/B test chooses them, in three steps:

1. Start with equal weights: 0.2 for each source, so 20 slots each.
2. Test a variant with TTNN boosted to 0.35. Users are split at random between the two settings (See 7.8).
3. Measure recall on cold-start users as well as overall recall.

Step 3 is needed because the overall figure barely changes when new-user recall changes. New users are about 10% of traffic. So a 20-point change in their recall moves overall recall by only 0.10 x 20 = 2 points (See 4.10.1).

**One vector does not fit every user.** A single weight vector is tuned on average behaviour, and most traffic comes from users with history. So the tuned vector fits a warm user. Now apply the same vector to a brand-new user:

1. TTNN gets 35 of the 100 slots. Its vector for this user is built from age, country and device, which millions of users share. So a third of the slots hold a metadata guess (See 4.8.1).
2. Item-CF's 15 slots and social's 10 slots return nothing.
3. Content's 25 slots are thin, because the only query is signup context.
4. Only popularity's 15 slots work as designed.

<figure class="viz" id="viz-4-6-5-slots">
<div class="ctl"><button type="button" data-u="0">Warm user</button><button type="button" data-u="1">One watched video</button><button type="button" data-u="2">Zero interactions</button></div>
<svg viewBox="0 0 720 222" role="img" aria-label="The same 35, 25, 15, 15, 10 slot split applied to three users, with each block marked as working, weak, thin or empty"></svg>
<figcaption>The same fixed vector for three users. Green blocks work as designed, orange blocks return weak or thin candidates, and dashed blocks return nothing. The warm user follows creators; the other two follow nobody.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-6-5-slots'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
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

So the weights should follow the evidence. For each request, the source table of 4.6.2 shows which sources have evidence, and so which weights mean something. For users without history, slots move toward content and popularity. As the history builds, they move back toward TTNN (See 4.8.3). Moving slots away from a dead source is not fine-tuning. It routes the slots around sources that return nothing.

**Other splits are hypotheses.** Teams also try seasonal weights, such as more popularity during holidays. Geographic weights and content-type weights are tried as well. Each is plausible, and none is established here. Each adds a weight vector to maintain. Each also adds a way for the system to behave differently from what anyone remembers configuring. So each split ships only after an A/B test supports it.

> NOTE: These source weights are not the ranking stage's serving weights. The source weights split the retrieval slots among five sources. The serving weights set how ranking combines its click, watch-time and engagement predictions into one score (See 5.5.3). The two are set separately.

**The rule.** Tune the source weights by A/B test, and judge each change by segment as well as by the average. Then let the weights vary by segment, according to which sources have evidence for the request.

**What goes wrong.** With the fixed vector, a zero-interaction user gets 25 empty slots and 60 weak or thin ones. Only 15 of the 100 slots work as designed. The overall recall barely shows it, because new users are about 10% of traffic.

> PITFALL: Tuning one global vector and reading only the overall recall. The average user is warm, so the tuned vector serves warm users. For a zero-interaction user, the same vector leaves 25 slots empty and fills 35 with a guess that millions of users share.

**Same pattern elsewhere.** The weights also depend on the domain. On a job board, a resume and a job posting are both rich text about skills, titles and seniority. So content matching compares two detailed descriptions, and it is close to a primary source there. In video, metadata is thin, and content is a backup for cold start (See 4.8.1). The general principle: a source's weight should follow how much evidence it has, in this domain and for this request.

#### Check yourself

1. Walk through the A/B procedure for the source weights. Why does the test measure recall for cold-start users, and not only overall recall?
2. A music app uses one fixed blend for everybody: 40% two-tower, 30% co-listening, 20% genre match and 10% followed artists. A listener opens the app for the first time. The listener ticked "jazz" at signup, has played nothing and follows nobody. How many of the 100 slots return candidates, and how many of those use the listener's own listening?
3. A teammate proposes a holiday weight vector with more popularity. What do you require before it ships, and why?

<details><summary>Answers</summary>

1. The team starts from equal weights, 0.2 per source. It then tests a variant with TTNN boosted to 0.35, with users split at random between the two settings. It measures recall on cold-start users as well as overall. New users are about 10% of traffic. So a 20-point loss in their recall moves overall recall by only 0.10 x 20 = 2 points. A TTNN boost gives more slots to the source that is weakest for new users. So the overall figure can look flat while new users lose recall.
2. Co-listening needs a played song as its key, and the listener has none, so its 30 slots are empty. Followed artists needs a follow, so its 10 slots are empty. The two-tower model returns 40 candidates, but its vector comes from signup context that many listeners share. Genre match returns 20 thin candidates from the "jazz" interest. So 60 of the 100 slots return candidates, and none of them uses the listener's own listening. This blend also has no popularity source, so no source works fully for this listener.
3. An A/B test that supports it, with results read by segment. Seasonal shifts are plausible, but none is established. Each new vector is one more setting to maintain. It is also one more way for the system to behave differently from what anyone remembers configuring.

</details>

*Source: core 6.4 (Blending at Runtime; Production Tuning; Why Multiple Sources Matter); core 3.5 (Multiple Retrieval Sources: How the weights are used); core 3.6 (Which Sources Are Even Available?; New Users); core 6.1 (Core Metrics: Recall@K); core 4.5 (Choosing the Blend Weights); qa Q1, Q135, Q136, Q137; review R01 #18, R02 #13.*

#### What to remember

- TTNN alone reaches about 50% Recall@100: 70% for warm users, 15% for new users. All five sources reach about 65%: 75% for warm users, 45% for new users. The gain comes from covering cold segments, and TTNN itself does not change.
- Cold start means that some sources return nothing. Item-CF needs a watched video as its key, and social needs a follow. Popularity stays in the blend because it always returns something.
- Content-based retrieval needs the video's description and a query. With signup context as its only query, it is thin and close to popularity.
- For candidate generation, use quota merge: each weight is a number of slots (35 / 25 / 15 / 15 / 10). Fusion needs every source to score every candidate, and a silent source has no correct fill value.
- A fused design must normalize or calibrate each source first. A source with larger scores dominates, whatever its weight.
- Deduplication: 20 from each of five sources can give 65 unique videos. The copies concentrate where sources overlap, such as TTNN and item-CF. Measure the mix after deduplication; raising quotas fixes only the volume.
- A failed source should shrink the pool, never fail the request.
- One weight vector fits the average user, who is warm. Tune the weights by A/B test, check them by segment, and shift them by segment.

## 4.7 Collaborative filtering: four types

Item-based CF is one of the five sources. It is also one of four ways to apply collaborative filtering (CF), the principle of learning from who interacted with what (See 1.3.3). This module compares the four: user-based CF, item-based CF, matrix factorization and the two-tower model. Two of them work at 500M users and 3B videos, and two do not. One question explains which: does the thing a method precomputes go stale faster than the method can afford to refresh it? So each topic asks what the method precomputes, how fast that changes, and what a refresh costs. The module starts with an objection to CF itself. User and video IDs carry no information, so how can CF learn anything from them?

### 4.7.1 IDs are addresses, not information

**The question.** A user ID and a video ID are arbitrary labels. They can be renamed freely, and nothing in the names "item5" and "item20" shows that both are skiing videos. How can CF learn anything from them?

CF never reads the value of an ID. It uses each ID as an address: the row or the column where an interaction is recorded. The information is the pattern of which cells are filled.

> EXAMPLE: Four users and four videos. A 1 means that the user watched the video, a 0 means not, and ? is the cell to predict.
>
> | | item5 | item9 | item20 | item33 |
> |---|---|---|---|---|
> | u2 | 1 | 1 | ? | 0 |
> | u7 | 1 | 1 | 1 | 0 |
> | u19 | 1 | 0 | 1 | 0 |
> | u44 | 0 | 1 | 1 | 1 |

CF reads the table in five steps:

1. Read item5's column: u2, u7 and u19 watched it.
2. Read item20's column: u7, u19 and u44 watched it.
3. Compare the two sets. They share u7 and u19, so two of item5's three viewers also watched item20. So the two videos are related.
4. User u2 watched item5 and has not seen item20. So CF predicts that u2 will like item20.
5. Compare item33 with item5. Only u44 watched item33, and u44 did not watch item5. The two sets share nobody, so CF finds no relation.

No step used the value of any ID. Every step used only which cells hold a 1.

**Renaming changes nothing.** Now rename every ID: u2 becomes u81, item5 becomes item71, item20 becomes item8, and so on. Each 1 moves to a row and a column with new names. But the pattern of filled cells stays the same. The viewers of item71 and of item8 still share two users, so CF still predicts that u81 will like item8.

A model trained on the renamed table learns the same embeddings, attached to the new names. The embedding that belonged to item20 now belongs to item8. Every dot product between a user and a video keeps its value. This property is called equivariance: rename the inputs, and the outputs are renamed the same way. Invariance would mean that the outputs do not change at all. Equivariance is the correct behaviour for data whose names are arbitrary.

<figure class="viz" id="viz-4-7-1-cells">
<div class="ctl"><button type="button" data-s="0">Original IDs</button><button type="button" data-s="1">IDs renamed</button><button type="button" data-s="2">item20 is new</button></div>
<svg viewBox="0 0 720 270" role="img" aria-label="A four by four table of users and videos, read by collaborative filtering with the original IDs, with renamed IDs, and with item20 as a new video"></svg>
<figcaption>Blue column header: the video the user watched. Magenta column header: the video to predict. A magenta frame marks a user who watched both. Renaming moves the cells but keeps the pattern; a new video has an empty column.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-7-1-cells'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const UN={u2:'u81',u7:'u3',u19:'u50',u44:'u12'},IN={item5:'item71',item9:'item40',item20:'item8',item33:'item66'};
const W={u2:{item5:1,item9:1,item20:'?',item33:0},u7:{item5:1,item9:1,item20:1,item33:0},u19:{item5:1,item9:0,item20:1,item33:0},u44:{item5:0,item9:1,item20:1,item33:1}};
const num=s=>+s.replace(/[a-z]/g,'');
const TXT=[['Who watched item5: u2, u7, u19','Who watched item20: u7, u19, u44','Shared viewers: u7 and u19,','so item5 and item20 are related.','u2 watched item5 and not item20,','so CF predicts that u2 likes item20.','No step read the value of an ID.'],
['Who watched item71: u3, u50, u81','Who watched item8: u3, u12, u50','Shared viewers: u3 and u50,','so item71 and item8 are related.','u81 watched item71 and not item8,','so CF predicts that u81 likes item8.','New names, same pattern, same prediction.'],
['Who watched item5: u2, u7, u19','Who watched item20: nobody yet','Shared viewers: none,','so CF cannot relate item20 to anything.','This is cold start, for new items only.','After about fifty interactions,','CF relates item5 and item20.']];
const draw=st=>{let s='';const ren=st===1;
let users=Object.keys(W),items=Object.keys(W.u2);
if(ren){users.sort((a,b)=>num(UN[a])-num(UN[b]));items.sort((a,b)=>num(IN[a])-num(IN[b]))}
const cell=(u,i)=>st===2&&i==='item20'&&u!=='u2'?0:W[u][i];
const X0=100,Y0=56,CW=62,CH=36;
items.forEach((it,c)=>{const nm=ren?IN[it]:it,col=it==='item5'?'var(--c1)':it==='item20'?'var(--c2)':'var(--ink)';s+=T(X0+c*CW+CW/2,Y0-10,nm,{a:'middle',b:it==='item5'||it==='item20',c:col})});
users.forEach((u,r)=>{const y=Y0+r*CH;s+=T(X0-10,y+CH/2+5,ren?UN[u]:u,{a:'end',b:1});
const both=cell(u,'item5')===1&&cell(u,'item20')===1;
items.forEach((it,c)=>{const v=cell(u,it),x=X0+c*CW,fr=both&&(it==='item5'||it==='item20');
s+=`<rect x="${x+2}" y="${y+2}" width="${CW-4}" height="${CH-4}" rx="4" fill="${v===1?'var(--c1)':v==='?'?'var(--hi)':'var(--soft)'}" fill-opacity="${v===1?0.25:1}" stroke="${fr?'var(--c2)':'var(--line)'}" stroke-width="${fr?3:1}"/>`;
s+=T(x+CW/2,y+CH/2+5,String(v),{a:'middle',b:v!==0,c:v===0?'var(--mute)':'var(--ink)'})})});
TXT[st].forEach((l,j)=>{s+=T(376,62+j*25,l,{b:j===6,c:j===6&&st===2?'var(--c2)':'var(--ink)'})});
s+=T(8,234,'1 = watched, 0 = not watched, ? = the cell to predict.',{c:'var(--mute)'});
s+=T(8,258,st===1?'Rows and columns are sorted by their new names, so every cell moved.':'Rows and columns are in their original order.',{c:'var(--mute)'});
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.s===st)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.s)));draw(0)})();
</script>
</figure>

**The real limit: a new item.** Suppose item20 is a video uploaded today. Nobody has watched it, so its column holds no 1. Its set of viewers is empty, so it shares nobody with item5, and CF produces nothing for it. This is the cold-start limit of CF. It applies only to new items. After about fifty interactions, CF relates item5 and item20 without anyone ever labelling either one as skiing.

A two-tower model that reads only user_id and video_id has exactly the same limit. Its ID embedding table is a lookup table, and each row is learned from behaviour. A new ID's row has had no training, so it is as empty as the new column (See 4.3.3). So the deciding question is what the model reads. Using IDs, or being neural, does not decide it:

| What the model reads | A new item | Examples |
|---|---|---|
| only interaction data | cannot place it | matrix factorization, item-based CF, a two-tower model with ID embeddings only |
| interaction data plus content or context features | places it from its metadata | the production two-tower model |

So the limit of matrix factorization comes from reading only IDs (See 4.7.4).

**What CF finds that content cannot.** Content similarity compares only the axes that somebody chose to record: category, creator, hashtags. CF finds whatever axes exist in behaviour. One example is videos with no shared metadata that appeal to the same audience. Another is complementary items that are bought together while being nothing alike. A third is taste clusters that match no category anyone would create. "People who watched this also watched that" is a fact about viewers, and no video description contains it. So hybrid models keep both kinds of signal.

**The rule.** CF reads the pattern of filled cells, so arbitrary IDs cost it nothing. Its limit is cold start: a new item has an empty column. A model that reads only interactions cannot place a new item. A model that also reads content or context features can.

**What goes wrong.** There are two opposite mistakes. The first dismisses CF because IDs carry no information. Then the system loses the relations that only behaviour shows, such as woodworking viewers who also watch bread-making. The second trusts an interaction-only model for new videos, although it has nothing for them. Even the production two-tower model, which reads metadata, reaches only 30-40% recall on new videos. So content and popularity sources stay in the blend (See 4.6.1).

> KEY: CF uses IDs as addresses. The information is which user-video cells are filled. Renaming the IDs renames the learned embeddings the same way, and every score stays the same.

> PITFALL: Concluding from the renaming argument that CF cannot relate two videos. The argument shows only that ID values carry nothing. The shared viewers carry the relation. CF's real limit appears for a new video, whose column is empty.

**Same pattern elsewhere.** Suppose a store's shoppers often buy charcoal and burger buns in the same basket. The two products share no category or keyword, so content similarity never links them. CF links them through the shared baskets. The same store's content features still place a product listed today, which CF cannot do. The general principle: behaviour records relations that no description holds, and descriptions place items that have no behaviour yet.

#### Check yourself

1. Walk through how CF decides that u2 will like item20, using only the table. Which step uses the value of an ID?
2. A bookshop renames every book ID during a database migration. It then retrains its matrix factorization model on the renamed purchase table. What happens to its recommendations, and why?
3. A teammate says: "Our two-tower model is neural, so unlike matrix factorization it handles new items." When is that true, and when is it false?

<details><summary>Answers</summary>

1. CF reads item5's column: u2, u7 and u19 watched it. It reads item20's column: u7, u19 and u44 watched it. The two sets share u7 and u19, so the videos are related. User u2 watched item5 and has not seen item20, so CF predicts that u2 will like item20. No step uses the value of an ID. Each step uses only which cells hold a 1.
2. Nothing changes except the names. Every purchase moves to a row and a column with new names, and the pattern of filled cells stays the same. The retrained model learns the same embeddings, attached to the new IDs. So every score keeps its value, and every recommendation is the same book under its new ID. This property is equivariance.
3. It is true if the item tower also reads content features, such as the title and the category. Then a new item gets a vector from its metadata. It is false if the model reads only IDs. A new ID's embedding row has had no training, so the model has the same cold-start limit as matrix factorization. The model's inputs decide the answer. Being neural does not.

</details>

*Source: core 3.4 (First: TTNN Is an Architecture, Not a Paradigm; The Objection That Always Comes Up: "IDs Carry No Information"); core 7.1 (Retrieval Stage: Why TTNN Over Matrix Factorization?); qa Q2, Q144.*

### 4.7.2 User-based CF: does not scale

**The question.** User-based CF finds the users most similar to you and recommends what they watched. Computing each user's similar users overnight sounds cheap. Why does it fail at 500M users?

It does not fail on storage. It fails because a user's similar users change within hours, and recomputing them every hour costs far too much.

> EXAMPLE: User_A and User_B both watched cooking, DIY and music videos. User_B also watched sports videos. So user-based CF recommends sports videos to User_A.

The method runs in three steps:

1. Offline, a batch job compares users. For each user, it stores the top-K most similar users, called the user's neighbours. With K = 1,000, each user has a list of 1,000 neighbour IDs.
2. At request time, the service reads User_A's neighbour list.
3. It returns videos that the neighbours watched and User_A has not.

**Storage is not the problem.** The table needs 500M users x 1,000 neighbours x 4 bytes per ID = about 2TB. Storing a similarity score next to each ID doubles that to about 4TB. That is large, but it can be bought.

**Freshness is the problem.** Preferences change within hours:

| Day | User_A watched | Truly similar users | What the stored list holds |
|---|---|---|---|
| Day 1 | cooking, DIY | B, C, D | B, C, D (computed on Day 1) |
| Day 2 | sports, music | E, F, G | B, C, D |

On Day 2 the stored list still reflects User_A's Day 1 taste. So User_A gets the cooking and DIY videos that B, C and D watched. Preferences change within hours, and millions of new users arrive every day. So any user's neighbour list goes stale within hours.

<figure class="viz" id="viz-4-7-2-stale">
<div class="ctl"><button type="button" data-d="1">Day 1</button><button type="button" data-d="2">Day 2</button></div>
<svg viewBox="0 0 720 300" role="img" aria-label="User_A's watches, true neighbours, stored neighbour list and served videos on Day 1 and Day 2, with the storage and freshness costs of user-based CF"></svg>
<figcaption>Switch to Day 2. User_A's taste changed, but the stored neighbour list did not, so the served videos follow the old taste. The box below gives the two costs: storage is affordable, an hourly rerun is not.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-7-2-stale'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const chips=(x,y,a,c)=>{let s='';a.forEach(t=>{const w=16+t.length*7.4;s+=`<rect x="${x}" y="${y-17}" width="${w}" height="24" rx="12" fill="${c}" fill-opacity="0.18" stroke="${c}"/>`+T(x+w/2,y,t,{a:'middle'});x+=w+8});return [s,x]};
const D={1:{w:['cooking','DIY'],n:['B','C','D']},2:{w:['sports','music'],n:['E','F','G']}};
const draw=d=>{const k=D[d],stale=d===2;let s='',r;
s+=T(8,32,'User_A watched today',{b:1});r=chips(250,32,k.w,stale?'var(--c1)':'var(--c3)');s+=r[0];
s+=T(8,74,'Truly similar users today',{b:1});r=chips(250,74,k.n,stale?'var(--c1)':'var(--c3)');s+=r[0];
s+=T(8,110,'Stored neighbour list',{b:1})+T(8,128,'(computed on Day 1)',{c:'var(--mute)'});r=chips(250,118,['B','C','D'],'var(--c3)');s+=r[0];
s+=T(r[1]+8,118,stale?'stale: still the Day 1 neighbours':'matches today',{b:1,c:stale?'var(--c2)':'var(--c4)'});
s+=T(8,164,'Served to User_A',{b:1});
s+=T(250,164,'cooking and DIY videos from B, C and D',{c:stale?'var(--c2)':'var(--ink)'});
if(stale)s+=T(250,184,'while User_A now watches sports and music',{c:'var(--c2)'});
s+=`<rect x="8" y="200" width="704" height="92" rx="8" fill="var(--soft)" stroke="var(--line)"/>`;
s+=T(22,224,'Storage: 500M users x 1,000 neighbours x 4 bytes = about 2TB. Large, but it can be bought.');
s+=T(22,250,'Freshness: rerun every hour over 500M x 500M = 2.5e17 pairs, about 1.6e19 operations per run.',{c:'var(--c2)'});
s+=T(22,276,'One hourly run costs two to three orders of magnitude more than a TTNN retrain.',{c:'var(--c2)'});
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.d===d)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.d)));draw(1)})();
</script>
</figure>

The job would have to rerun every hour to stay fresh. Comparing every pair of 500M users means 500M x 500M = 2.5e17 pairs, that is 2.5 x 10^17. Each hourly run costs roughly 1.6e19 operations. That is two to three orders of magnitude more than a TTNN retrain: 100 to 1,000 times as much. So a fresh user-based table costs far more than TTNN, for a method that learns less.

User-based CF also returns nothing for a new user, because a user with no history has no similar users. For these reasons it is rarely used at billion scale.

**The same logic, turned around.** User-based CF says: users who share your history liked this video. Turn the same logic around, from users to videos: this video is often watched together with the one you just watched. That is item-based CF (See 4.7.3). Only the item version can be precomputed, because a user's taste changes within hours while co-watch patterns hold for days.

**The rule.** A precomputed list is useful only while it is fresh. User neighbourhoods go stale within hours, and an hourly all-pairs rerun costs about 1.6e19 operations. So user-based CF cannot stay fresh at this scale.

**What goes wrong.** With a nightly table, every user whose taste changed today is served yesterday's neighbours. With an hourly table, the job costs about 1.6e19 operations every hour, 100 to 1,000 times a TTNN retrain. And a new user gets nothing either way.

> FIXED: Earlier notes said that recomputing user-based CF every hour would cost about the same as retraining TTNN. Each hourly run is about 1.6e19 operations, two to three orders of magnitude more than a TTNN retrain. So the comparison is far worse for user-based CF than the old note said.

> KEY: User-based CF does not fail on storage, which is about 2TB. It fails on freshness. A user's neighbours change within hours, and recomputing all pairs every hour costs about 1.6e19 operations.

#### Check yourself

1. Walk through why a neighbour list computed on Day 1 serves User_A badly on Day 2. Then say what it would cost to keep the list fresh, compared with a TTNN retrain.
2. A dating app computes, every night, each member's 1,000 most similar members, and recommends the people those members liked. Suppose members' interests change over weeks. Does the argument against user-based CF hold as strongly? What would you compare?
3. A user signs up and watches nothing. What does user-based CF return, and why?

<details><summary>Answers</summary>

1. On Day 1 User_A watched cooking and DIY videos, and the job stored B, C and D as neighbours. On Day 2 User_A watches sports and music, so E, F and G are now the similar users. The stored list still holds B, C and D, so the service returns their cooking and DIY videos. A fresh list needs an hourly rerun over 500M x 500M = 2.5e17 pairs, about 1.6e19 operations per run. That is two to three orders of magnitude more than a TTNN retrain.
2. The freshness argument is much weaker there. The deciding question is whether the precomputed list goes stale faster than the refresh cycle. A nightly list stays mostly fresh when interests change over weeks. So compare how fast interests change with how often the list is rebuilt. Also compare the cost of one all-pairs run with the budget. Two problems remain. The all-pairs cost grows with the square of the number of members. And a new member has no similar members.
3. Nothing. User-based CF needs a history to find similar users, and the new user has none. So there are no neighbours to read.

</details>

*Source: core 3.4 (Type 1: User-Based CF; Key Insight: Stability Dynamics); qa Q63, Q144.*

### 4.7.3 Item-based CF: scales

**The question.** Item-based CF also precomputes a table, but keyed by video instead of by user. Why does its table stay valid when the user table did not?

Its table stays valid because co-watch patterns between videos change slowly, over days. Each day's counts confirm the day before.

> EXAMPLE: Three users' watch lists. A nightly job builds the table from lists like these.
>
> | User | Watched |
> |---|---|
> | User_A | 5-min pasta, recipe channel, cooking tips |
> | User_B | 5-min pasta, 10-min risotto, recipe channel |
> | User_C | 5-min pasta, recipe channel, cooking tips, diet recipes |

The table is built offline and read online:

1. A batch job reads the watch lists. For each pair of videos, it counts the users who watched both.
2. For "5-min pasta", the counts are: recipe channel 3 (A, B, C), cooking tips 2 (A, C), 10-min risotto 1 (B) and diet recipes 1 (C).
3. The job stores one row per video, sorted by count. The "5-min pasta" row reads: recipe channel (3), cooking tips (2), 10-min risotto (1), diet recipes (1).
4. Online, User_D has just watched "5-min pasta". The item-CF source reads that row and returns the top K videos. With K = 2 it returns recipe channel and cooking tips. With K = 4 it also returns 10-min risotto and diet recipes.

**The count is the confidence.** A count of 3 means that three independent users watched both videos. A count of 1 means that one user did, which may be coincidence. So cutting the row at K drops the weakest pairs first. In production K is typically 50-100.

<figure class="viz" id="viz-4-7-3-table">
<div class="ctl"><button type="button" data-k="2">K = 2</button><button type="button" data-k="4">K = 4</button></div>
<svg viewBox="0 0 720 308" role="img" aria-label="Three watch lists, the co-watch counts with 5-min pasta built from them, and the top K videos returned to User_D"></svg>
<figcaption>Top: the watch lists the nightly job reads. Bottom: the stored row for "5-min pasta", sorted by count. The magenta bars are what User_D gets for the chosen K; the count-1 videos enter only at K = 4.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-7-3-table'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const C={'5-min pasta':'var(--c2)','recipe channel':'var(--c1)','cooking tips':'var(--c4)','10-min risotto':'var(--c3)','diet recipes':'var(--mute)'};
const U=[['User_A',['5-min pasta','recipe channel','cooking tips']],['User_B',['5-min pasta','10-min risotto','recipe channel']],['User_C',['5-min pasta','recipe channel','cooking tips','diet recipes']]];
const ROW=[['recipe channel',3,'A, B, C'],['cooking tips',2,'A, C'],['10-min risotto',1,'B'],['diet recipes',1,'C']];
const draw=k=>{let s=T(8,20,'Build: the nightly job reads every watch list',{b:1,fs:14});
U.forEach((u,i)=>{const y=48+i*30;s+=T(8,y,u[0],{b:1});let x=80;
u[1].forEach(v=>{const w=14+v.length*7.2;s+=`<rect x="${x}" y="${y-16}" width="${w}" height="22" rx="11" fill="${C[v]}" fill-opacity="0.2" stroke="${C[v]}"/>`+T(x+w/2,y,v,{a:'middle'});x+=w+8})});
s+=T(8,152,'Stored row for "5-min pasta", sorted by count of users who watched both',{b:1,fs:14});
ROW.forEach((r,i)=>{const y=166+i*27,on=i<k;s+=T(8,y+15,r[0]);
s+=`<rect x="130" y="${y}" width="${r[1]*90}" height="20" rx="3" fill="${on?'var(--c2)':'var(--mute)'}" fill-opacity="${on?0.55:0.18}" stroke="${on?'var(--c2)':'var(--mute)'}"/>`;
s+=T(130+r[1]*90+10,y+15,r[1]+' ('+r[2]+')',{b:on})+(on?T(560,y+15,'returned',{b:1,c:'var(--c2)'}):'')});
s+=T(8,298,k===2?'User_D just watched "5-min pasta". K = 2 returns recipe channel and cooking tips.':'K = 4 adds the two count-1 videos. One user each, so they may be coincidence.',{c:k===2?'var(--ink)':'var(--c2)'});
svg.innerHTML=s;bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.k===k)))};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.k)));draw(2)})();
</script>
</figure>

**Why the table stays valid.** Look at the same row a day later:

```
Day 1        "5-min pasta" -> recipe channel (3), cooking tips (2)
Day 2        "5-min pasta" -> recipe channel (5), cooking tips (3)
week later   the same order
```

The counts grew, and the order held. So the table does not go stale. It accumulates counts, and its order becomes more certain. A video's duration, category and creator are fixed after upload. The set of videos it is watched together with changes slowly from day to day. About 100k new videos arrive per day, against a catalog of 3B. That is about 0.003% of the catalog per day, so the overall pattern barely changes. So a daily or weekly refresh is enough.

**What it costs.** In principle the table has an entry for every pair of videos. In practice it is extremely sparse, because most pairs of videos are never watched together. So rows are kept only for the head of the catalog: the videos that actually get co-watched. Each row keeps its top 100 neighbours. Each neighbour ID takes 4 bytes. So even a row for each of the 3B videos would take 3B x 100 x 4 bytes = 1.2TB. Keeping only the top 10 neighbours per row brings that down to 120GB. The table is refreshed daily and kept in a distributed cache (See 8.3.2). A lookup reads one row and K entries, so its cost is O(K). That means the cost grows with K, and not with the 3B catalog.

**Strengths and limits.** Item-CF needs no user embedding. It needs only one watched video as the lookup key. So it returns nothing for a user with zero interactions, and it works from the first watched video onward (See 4.6.2). It also needs no training, and it is simple and stable. Its limits come from the same table. It is frozen between refreshes, so co-watch patterns that appear during the day reach it only at the next refresh. And a new video is absent until it collects co-watches and the next refresh runs. So item-CF is used in production as a complement to TTNN.

**The rule.** Precompute where the signal is stable. Co-watch counts between videos change over days, so a daily table stays valid. A lookup reads K entries, whatever the size of the catalog.

**What goes wrong.** A video uploaded this morning is in no row until users watch it together with other videos and the next refresh runs. So item-CF cannot return it all day. Its first viewers come from content-based retrieval and popularity (See 4.8.3).

> KEY: The item table accumulates: day 2's counts confirm day 1's order. So a table refreshed daily or weekly stays valid, and each lookup reads only K entries.

> PITFALL: Expecting item-CF to return a video uploaded this morning. The video has no co-watches yet, so it has no row and appears in no other video's row. It enters the table only after users watch it together with other videos, at the next refresh.

**Same pattern elsewhere.** An online store's "bought together" list is the same table, with baskets in place of watch lists. It keeps one row per product, sorted by how many baskets held both products. The general principle: precompute relations between items when they change more slowly than the refresh cycle.

#### Check yourself

1. Walk through how the "5-min pasta" row is built from User_A, User_B and User_C, and what K = 2 returns for User_D. Why rank by count?
2. A grocery app builds a "bought together" table every night. A new brand of oat milk launched this morning. Can the table suggest it today? Can it suggest cereal to a shopper who just bought an old brand of oat milk?
3. A teammate proposes to refresh the item-CF table every hour "to keep it fresh". What would that buy, and what would it cost?

<details><summary>Answers</summary>

1. A batch job counts, for each video watched with "5-min pasta", the users who watched both. User_A, User_B and User_C all watched recipe channel with it, so its count is 3. User_A and User_C watched cooking tips with it, so its count is 2. 10-min risotto and diet recipes have 1 each. The row stores the four in order of count. User_D just watched "5-min pasta", so the source reads that row, and K = 2 returns recipe channel and cooking tips. The count is the confidence: 3 means three independent users, while 1 may be coincidence.
2. No for the new oat milk. It has no baskets yet, so it is in no row. It enters only after shoppers buy it with other items and the next nightly build runs. Yes for the cereal, if baskets often held the old oat milk and cereal together. Then the old oat milk's row lists cereal, and the shopper's purchase is the lookup key.
3. Very little. Co-watch patterns hold for days. New videos are about 0.003% of the catalog per day. So an hourly table differs little from a daily one. New videos would enter the table a few hours sooner, once they collect co-watches. The cost is 24 runs of the batch job per day instead of one.

</details>

*Source: core 3.4 (Type 2: Item-Based CF; Key Insight: Stability Dynamics); core 6.5 (What to Cache?: Item-Based CF Scores; Refresh Cadence by Input); qa Q63, Q144; review R02 #13.*

### 4.7.4 Matrix factorization and TTNN

**The question.** Matrix factorization (MF) learns from the same user-video table as the other CF methods. Why did the two-tower model replace it?

MF did not lose on training cost. It lost on what it can represent and on how it updates. It reads only IDs, so a new video has no representation. Its user rows are fixed at training time. And it is linear.

> EXAMPLE: Three users and four kinds of video. A 1 means that the user watches that kind, a 0 means not, and ? is the cell to predict. This table is an illustration, chosen so that the numbers come out exactly.
>
> | | Cooking | DIY | Sports | Music |
> |---|---|---|---|---|
> | User_A | 1 | 1 | 0 | 0 |
> | User_B | 1 | 1 | 1 | 1 |
> | User_C | 0 | 0 | 1 | ? |

MF works in three steps:

1. MF gives each user a short list of numbers, and each kind of video a list of the same length. The numbers are called factors. Here each list has 2 factors.
2. Training chooses the lists so that each filled cell equals a dot product: the user's list times the video's list.
3. The same lists then fill the empty cells. Each prediction is one more dot product.

For this table, one set of lists fits every filled cell exactly:

```
users    User_A [1, 0]    User_B [1, 1]    User_C [0, 1]
videos   Cooking [1, 0]   DIY [1, 0]       Sports [0, 1]    Music [0, 1]

User_A, Cooking   1 x 1 + 0 x 0 = 1      # matches the table
User_A, Sports    1 x 0 + 0 x 1 = 0      # matches the table
User_B, Music     1 x 0 + 1 x 1 = 1      # matches the table
User_C, Music     0 x 0 + 1 x 1 = 1      # the empty cell: a prediction
```

So MF predicts that User_C will watch music.

Two factors are enough because the table holds only two different patterns. Cooking and DIY are watched by the same users, and so are sports and music. User_B simply has both patterns. So the first factor measures the kitchen pattern, and the second factor measures the sports-and-music pattern. Nobody named these patterns. Training found them in the filled cells.

**Training cost is not the problem.** The real table has 500M users x 3B videos = 1.5e18 cells, and almost all of them are empty. MF never builds that full table. Its training methods, ALS (alternating least squares) and SGD, visit only the observed interactions. So one pass costs about the number of observed interactions times the number of factors. ALS also runs well in parallel, and libraries such as Spark MLlib and cuML implement it.

**What MF can represent.** MF is linear. Each score is one dot product of two stored lists, and nothing transforms the lists before the product. The two-tower model computes each list with layers of a neural network (See 4.3.1). So it can learn non-linear patterns that a plain dot product of stored lists cannot.

The two models have the same final step and different first steps:

| Step | Matrix factorization | Two-tower model |
|---|---|---|
| User input | the user ID | user ID, watch history, age, country |
| User side | look up the user's stored row | layers turn the inputs into 64 numbers |
| Video input | the video ID | video ID, title, category, creator |
| Video side | look up the video's stored row | layers turn the inputs into 64 numbers |
| Score | dot product | dot product |
| When the user's numbers are made | at training time | at every request |

<figure class="viz" id="viz-4-7-4-mf">
<svg viewBox="0 0 720 296" role="img" aria-label="Matrix factorization and the two-tower model side by side: their inputs, how each side gets its numbers, the shared dot product, and what each does for a new video and for a user whose taste changed today">
<defs><marker id="a474" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--mute)"/></marker></defs>
<text x="180" y="20" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Matrix factorization</text>
<text x="540" y="20" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">Two-tower model</text>
<line x1="360" y1="8" x2="360" y2="290" stroke="var(--line)"/>
<rect x="20" y="34" width="150" height="44" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<rect x="190" y="34" width="150" height="44" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<rect x="20" y="94" width="150" height="44" rx="6" fill="var(--c1)" fill-opacity="0.14" stroke="var(--c1)"/>
<rect x="190" y="94" width="150" height="44" rx="6" fill="var(--c3)" fill-opacity="0.14" stroke="var(--c3)"/>
<rect x="105" y="158" width="150" height="28" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<rect x="380" y="34" width="150" height="44" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<rect x="550" y="34" width="150" height="44" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<rect x="380" y="94" width="150" height="44" rx="6" fill="var(--c1)" fill-opacity="0.14" stroke="var(--c1)"/>
<rect x="550" y="94" width="150" height="44" rx="6" fill="var(--c3)" fill-opacity="0.14" stroke="var(--c3)"/>
<rect x="465" y="158" width="150" height="28" rx="6" fill="var(--soft)" stroke="var(--line)"/>
<g stroke="var(--mute)" stroke-width="1.5" marker-end="url(#a474)">
<line x1="95" y1="78" x2="95" y2="92"/><line x1="265" y1="78" x2="265" y2="92"/><line x1="95" y1="138" x2="150" y2="156"/><line x1="265" y1="138" x2="210" y2="156"/>
<line x1="455" y1="78" x2="455" y2="92"/><line x1="625" y1="78" x2="625" y2="92"/><line x1="455" y1="138" x2="510" y2="156"/><line x1="625" y1="138" x2="570" y2="156"/>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="95" y="61">user ID</text><text x="265" y="61">video ID</text>
<text x="95" y="112">the user's row:</text><text x="95" y="130">k numbers, stored</text>
<text x="265" y="112">the video's row:</text><text x="265" y="130">k numbers, stored</text>
<text x="180" y="177">dot product -> score</text>
<text x="455" y="52">user ID, history,</text><text x="455" y="70">age, country</text>
<text x="625" y="52">video ID, title,</text><text x="625" y="70">category, creator</text>
<text x="455" y="112">layers -> 64 numbers,</text><text x="455" y="130">at every request</text>
<text x="625" y="112">layers -> 64 numbers,</text><text x="625" y="130">at upload and retrain</text>
<text x="540" y="177">dot product -> score</text>
</g>
<g font-size="13">
<text x="16" y="214" font-weight="700" fill="var(--ink)">A video uploaded today:</text>
<text x="16" y="233" fill="var(--c2)">no row, so MF has no score for it.</text>
<text x="16" y="262" font-weight="700" fill="var(--ink)">A user who switched to sports today:</text>
<text x="16" y="281" fill="var(--c2)">the row from the last factorization.</text>
<text x="376" y="214" font-weight="700" fill="var(--ink)">A video uploaded today:</text>
<text x="376" y="233" fill="var(--c4)">a vector from its title, category, creator.</text>
<text x="376" y="262" font-weight="700" fill="var(--ink)">A user who switched to sports today:</text>
<text x="376" y="281" fill="var(--c4)">the user tower reads the new history.</text>
</g>
</svg>
<figcaption>Both models score a pair with one dot product. MF stores one row per user and per video, built from IDs only. The two-tower model computes the user's 64 numbers at every request, from inputs that include content. The bottom lines show the two cases that decided the choice.</figcaption>
</figure>

**Why MF lost.** Four reasons, and the last one decided the choice:

1. Updates are awkward. A new user or a new video has no row. Adding rows means factorizing again.
2. User rows are fixed at training time. A user who switches to sports this morning keeps the old row until the next factorization. This is the same staleness as user-based CF (See 4.7.2).
3. MF is linear, so it cannot learn non-linear patterns.
4. MF reads only the interaction table. It cannot take content or context features. So a new video with no interactions has no representation at all.

**Why the two-tower model works at this scale.** It trains with minibatch SGD on GPUs, so a retrain every 6-12 hours is affordable (See 4.5.7). FAISS search reads only a small part of the catalog. So its cost grows much more slowly than the catalog, and a search over 3B videos fits the 50ms budget (See 4.5.2). Each user and each video is 64 numbers. The layers learn non-linear patterns. Two mechanisms keep it fresh. The user tower runs at every request, so the user's vector follows today's watching. And each retrain brings changes in what the inputs predict into the weights. The index rebuild after a retrain runs in the background, so serving is not affected (See 4.5.6). This is the standard design for retrieval at this scale.

**The rule.** Judge a retrieval model by what it can represent and how fresh it stays. Training cost alone does not decide. MF trains in parallel at a reasonable cost, and it still lost. It reads no content, and its user rows are fixed at training time.

**What goes wrong.** An MF retriever returns nothing for any video uploaded since the last factorization. It also serves each user the taste recorded at that factorization. Even the production two-tower model reaches only 30-40% recall on new videos, through its content inputs. MF has no path to them at all.

> FIXED: Earlier notes made two claims about MF. It is slow because it trains on the full users x videos table. And it cannot be parallelized. Both claims are wrong. ALS and SGD visit only the observed interactions, and ALS parallelizes well. MF lost on what it can represent and on how it updates.

> KEY: MF lost on representation and updates. It reads only IDs, so a new video has no representation. Its user rows are fixed at training time, and it is linear. The two-tower model reads content, computes the user vector at every request and retrains every 6-12 hours.

**Same pattern elsewhere.** An online store that recommends with MF has no row for a product listed today. So the product cannot be recommended until the next factorization. A two-tower model that reads product titles and categories gives the product a weak position at once (See 4.3.3). The same reasoning chose the two-tower model for this system: pick the option whose prerequisites exist (See 9.2.1). The general principle: a model that reads only interactions has nothing for an item that has none.

#### Check yourself

1. Walk through how MF predicts the User_C, Music cell of the small table. What does each of the two factors measure?
2. A bookshop has 2M readers and 5M books. A teammate says MF is too slow for it, because the table has 1e13 cells. What is wrong with that argument? What would be the real objections to MF?
3. A new user signs up and watches three sports videos. What does MF have for this user? What does the two-tower model have?

<details><summary>Answers</summary>

1. MF gives each user and each kind of video a list of 2 numbers. Training chooses them so that every filled cell equals a dot product. User_C's list is [0, 1], and so is Music's. So the empty cell is 0 x 0 + 1 x 1 = 1, and MF predicts that User_C will watch music. The first factor measures the kitchen pattern: cooking and DIY, watched by the same users. The second measures the sports-and-music pattern. User_B has both patterns, so User_B's list is [1, 1].
2. MF never builds the full table. ALS and SGD visit only the observed purchases. So a pass costs about the number of purchases times the number of factors. ALS also runs in parallel. The real objections are about representation and updates. A book added today has no row, and MF cannot use its description to make one. Reader rows stay fixed until the next factorization. And the model is linear.
3. MF has no row for the user until the next factorization, so it cannot score any video for this user. The two-tower model's user tower reads the three sports videos at the next request. So the user's vector moves toward sports at once, with no retraining. Three videos are still a thin history, so the vector is weak.

</details>

*Source: core 3.4 (Type 3: Matrix Factorization; Type 4: TTNN); core 7.1 (Retrieval Stage: Why TTNN Over Matrix Factorization?; What Is True Across All of Them); core 6.5 (Refresh Cadence by Input); qa Q63, Q144; weakness 04 (matrix rank).*

### 4.7.5 Stability dynamics: the rule behind all four

**The question.** Two of the four CF methods work at this scale, and two do not. What one rule separates them?

One question separates them: does the thing a method precomputes go stale faster than the method can afford to refresh it? The two methods that work store only what stays valid between refreshes. They compute the rest at request time.

> EXAMPLE: Two signals over two days.
>
> | Signal | Day 1 | Day 2 |
> |---|---|---|
> | User_A's taste | cooking, DIY | sports, music |
> | The "5-min pasta" row of the co-watch table | recipe channel (3), cooking tips (2) | recipe channel (5), cooking tips (3) |
>
> A week later the pasta row still has the same order. User_A's taste can change again within hours.

Apply the question to each method:

1. **User-based CF** stores each user's neighbours. Neighbours follow taste, and taste changes within hours. A fresh table needs an hourly all-pairs run of about 1.6e19 operations. So the refresh it can afford, nightly, is far too slow. It fails.
2. **Item-based CF** stores each video's co-watch row. The counts grow, and the order holds for days. A daily or weekly refresh is affordable and fast enough. It works.
3. **Matrix factorization** stores each user's row of factors at training time. Those rows follow taste, and a new user or video needs a new factorization. So the user rows go stale between factorizations, like user-based CF's lists. It fails, and it also has nothing for a new video.
4. **TTNN** stores only the video side: the video vectors and the index, renewed with each retrain every 6-12 hours. It computes the user vector at every request from live features, in about 5ms. So the part that changes fastest is never stored. It works.

<figure class="viz" id="viz-4-7-5-timeline">
<svg viewBox="0 0 720 366" role="img" aria-label="A two-day timeline in which User_A's taste changes at hour 30, showing which stored objects of the four methods stay valid and which go stale"></svg>
<figcaption>Illustration over two days: User_A's taste changes at hour 30, and the two failed methods rebuild nightly. Green: the stored object still matches what it predicts. Magenta: it is stale. Thick ticks mark rebuilds; thin ticks stand for requests, where the user vector is computed.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-4-7-5-timeline'),svg=f.querySelector('svg');
const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" font-size="${o.fs||13}" fill="${o.c||'var(--ink)'}"${o.a?` text-anchor="${o.a}"`:''}${o.b?' font-weight="700"':''}>${s}</text>`;
const X=h=>220+h*10,ST={ok:['var(--c4)','0.18'],st:['var(--c2)','0.15'],ck:['var(--c3)','0.18'],sp:['var(--c1)','0.18']};
const L=[["User_A's taste",'what the user wants now',[[0,30,'ck','cooking, DIY'],[30,48,'sp','sports, music']],[]],
['User-based CF','neighbour lists, nightly',[[0,30,'ok','matches the taste'],[30,48,'st','stale: still cooking']],[0,24,48]],
['Matrix factorization','user rows, per factorization',[[0,30,'ok','matches the taste'],[30,48,'st','stale: still cooking']],[0,24,48]],
['Item-based CF','co-watch rows, daily',[[0,48,'ok','counts grow; the order holds']],[0,24,48]],
['TTNN user vector','computed per request',[[0,30,'ok','cooking'],[30,48,'ok','sports']],'req'],
['TTNN model + index','retrained every 6-12 h',[[0,48,'ok','a new model and index every 6 hours']],[0,6,12,18,24,30,36,42,48]]];
let s='';
L.forEach((l,i)=>{const y=36+i*44;s+=T(8,y+14,l[0],{b:1})+T(8,y+30,l[1],{c:'var(--mute)'});
l[2].forEach(g=>{const c=ST[g[2]];s+=`<rect x="${X(g[0])}" y="${y}" width="${X(g[1])-X(g[0])}" height="32" fill="${c[0]}" fill-opacity="${c[1]}" stroke="${c[0]}"/>`+T(g[0]===0&&g[1]===48?X(15):(X(g[0])+X(g[1]))/2,y+21,g[3],{a:'middle',b:g[2]==='st',c:g[2]==='st'?'var(--c2)':'var(--ink)'})});
if(l[3]==='req'){for(let h=1;h<48;h++)s+=`<line x1="${X(h)}" y1="${y+25}" x2="${X(h)}" y2="${y+32}" stroke="var(--ink)" stroke-opacity="0.5"/>`}
else l[3].forEach(h=>{s+=`<line x1="${X(h)}" y1="${y-3}" x2="${X(h)}" y2="${y+8}" stroke="var(--ink)" stroke-width="2.5"/><line x1="${X(h)}" y1="${y+24}" x2="${X(h)}" y2="${y+35}" stroke="var(--ink)" stroke-width="2.5"/>`})});
s+=`<line x1="${X(30)}" y1="30" x2="${X(30)}" y2="300" stroke="var(--c2)" stroke-width="1.5" stroke-dasharray="5 4"/>`+T(X(30)+5,26,'taste changes at hour 30',{c:'var(--c2)'});
s+=`<line x1="${X(0)}" y1="300" x2="${X(48)}" y2="300" stroke="var(--mute)"/>`;
[0,12,24,36,48].forEach(h=>{s+=`<line x1="${X(h)}" y1="300" x2="${X(h)}" y2="306" stroke="var(--mute)"/>`+T(X(h),320,h+' h',{a:'middle',c:'var(--mute)'})});
s+=T(X(12),338,'Day 1',{a:'middle',b:1})+T(X(36),338,'Day 2',{a:'middle',b:1});
s+=`<rect x="8" y="348" width="14" height="14" fill="var(--c4)" fill-opacity="0.18" stroke="var(--c4)"/>`+T(28,360,'still valid');
s+=`<rect x="118" y="348" width="14" height="14" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>`+T(138,360,'stale');
s+=`<line x1="200" y1="346" x2="200" y2="352" stroke="var(--ink)" stroke-width="2.5"/><line x1="200" y1="358" x2="200" y2="364" stroke="var(--ink)" stroke-width="2.5"/>`+T(210,360,'rebuild');
[284,290,296].forEach(x=>{s+=`<line x1="${x}" y1="357" x2="${x}" y2="364" stroke="var(--ink)" stroke-opacity="0.5"/>`});s+=T(304,360,'requests (user vector computed)');
svg.innerHTML=s})();
</script>
</figure>

The same comparison in one table:

| Method | What it precomputes | How fast that changes | Refresh it can afford | Status |
|---|---|---|---|---|
| User-based CF | each user's 1,000 neighbours | within hours | nightly; hourly costs about 1.6e19 operations per run | rarely used |
| Item-based CF | each video's co-watch row | over days | daily or weekly | used, beside TTNN |
| Matrix factorization | a row of factors per user and per video | user rows: within hours | a new factorization | superseded |
| TTNN with FAISS | the video vectors and the index | with each retrain | every 6-12 hours | standard |

TTNN precomputes nothing about the user. It computes the user vector at every request, which is why its row has no user entry.

**The rule.** Precompute only what stays valid longer than the refresh cycle you can afford. Compute the rest at request time.

**What goes wrong.** A table that goes stale faster than its refresh serves an old state. On Day 2, User_A gets the cooking videos of the Day 1 neighbours. Refreshing it fast enough costs about 1.6e19 operations every hour instead. The opposite mistake wastes work: refreshing a stable table much faster than it changes. An hourly item-CF table differs little from a daily one, and it costs 24 runs a day.

> KEY: Both survivors match their refresh cost to how fast their signal changes. Item-based CF stores what changes over days and refreshes it daily. TTNN stores only the video side, renewed every 6-12 hours, and computes the user vector at every request.

> PITFALL: Judging a CF method by its storage or its training cost alone. User-based CF's 2TB table is affordable, and its failure is the refresh. MF trains in parallel, and its failures are fixed user rows and no content. Ask how fast the stored thing goes stale.

**Same pattern elsewhere.** The same question decides what a serving system caches. Video vectors, metadata, the index and the trending list are shared and change slowly, so they are cached. The user's current intent and the final ranked list are personal and change fast, so they are computed per request (See 8.3.1). The general principle: store what stays valid longer than its refresh cycle, and compute the rest when it is needed.

#### Check yourself

1. Apply the rule to user-based CF and to item-based CF. For each, say what is precomputed, how fast it changes, and what refresh it can afford.
2. A food-delivery app considers two precomputed tables. Table (a) holds, for each dish, the dishes most often ordered together with it. Table (b) holds, for each customer, the kind of food they want tonight. Which one can be built once a day, and what should happen to the other?
3. A teammate proposes to precompute every user's TTNN vector nightly, to save the 5ms per request. What breaks?

<details><summary>Answers</summary>

1. User-based CF precomputes each user's neighbour list. The neighbours follow taste, which changes within hours. A nightly table serves yesterday's neighbours, and an hourly all-pairs run costs about 1.6e19 operations. So the affordable refresh is far slower than the change, and the method fails. Item-based CF precomputes each video's co-watch row. Its counts grow, and its order holds for days. A daily or weekly refresh keeps it valid, so the method works.
2. Table (a) can be built once a day. Dish pairs behave like the co-watch table: they change over days, so a daily table stays valid. Table (b) behaves like a user's taste. It is personal and changes within hours, so a daily table would serve yesterday's choice. Compute it per request from the customer's current context, as TTNN computes the user vector.
3. The stored vector would be up to a day old. A user who switched from cooking to sports this morning would get cooking candidates from TTNN until the next night. That is the user-based CF failure again. The 5ms is about 10% of the 50ms retrieval budget (See 4.1.2), and computing the vector per request is what keeps it fresh.

</details>

*Source: core 3.4 (Key Insight: Stability Dynamics; Type 1: User-Based CF; Type 2: Item-Based CF; Type 3: Matrix Factorization; Type 4: TTNN); core 6.5 (The Question That Sorts Everything; Refresh Cadence by Input); qa Q63, Q144.*

#### What to remember

- CF uses IDs as addresses. The information is which user-video cells are filled. Renaming the IDs renames the learned embeddings the same way, so every score stays the same (equivariance).
- A model that reads only interactions cannot place a new item: MF, item-based CF and an ID-only two-tower model. The production two-tower model also reads content, so it places a new video from its metadata, weakly (30-40% recall).
- User-based CF fails on freshness, not storage. The table is about 2TB. Staying fresh needs an hourly run of about 1.6e19 operations, 100 to 1,000 times a TTNN retrain.
- Item-based CF works. Its co-watch table accumulates counts, and the order holds for days, so a daily or weekly refresh is enough. A lookup is O(K). It needs one watched video as its key, and a new video is absent until it collects co-watches.
- MF lost on representation and updates, not training cost. ALS visits only the observed interactions and runs in parallel. But MF's user rows are fixed at training time, and it is linear. It reads no content, so a new video has no representation.
- TTNN works at this scale. GPU training allows a retrain every 6-12 hours. FAISS search fits 3B videos into the 50ms budget. The user vector is computed at every request.
- The rule behind all four: precompute only what stays valid longer than the refresh cycle you can afford. Compute the rest at request time.
