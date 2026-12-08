## 10.2 Text and image encoders for cold start

Module 10.1 encoded a user's watch history for the ranker. This module turns to the item side, and to a video with no history at all. A new video's embedding is weak, because its ID part has had no training (See 4.8.2). On its first day, the system has only what the video shows: its title and its thumbnail. Section 3 showed how a frozen encoder turns them into numbers for the item tower (See 3.3.5). This module asks which encoder to use, and why. It compares three pretrained encoders: BERT, ResNet-50 and CLIP. Then it explains why this system chose CLIP for cold start, and when another product should choose differently. Finally it shows how CLIP fits the item tower without slowing serving, and what the choice costs.

### 10.2.1 Why content encoders matter here

**The question.** A video went up an hour ago, and nobody has watched it. What does the system know about it? And why does the choice of encoder decide how well retrieval finds its audience?

The system has only the video's own content. The ID part of its embedding has learned nothing yet. The title and the thumbnail are the only inputs that describe this video and no other. So the encoder that turns them into numbers sets what information about the video reaches the item tower. That sets cold-start recall.

> EXAMPLE: The "5-minute vegan pasta" video from 4.8.1, an hour after upload, beside an old cooking video with 1M views. The table shows five of the inputs that the item tower reads for each.
>
> | Item tower input | Old cooking video, 1M views | "5-minute vegan pasta", 0 views |
> |---|---|---|
> | video ID embedding | trained on 1M views | untrained: no clicks yet |
> | category: cooking | shared by every cooking video | shared by every cooking video |
> | creator | shared by all the creator's videos | shared by all the creator's videos |
> | title, through an encoder | its own title | "5-minute vegan pasta" |
> | thumbnail, through an encoder | its own thumbnail | a photo of the dish |

The mechanism takes six steps:

1. The upload pipeline receives the video: its title, category, creator and thumbnail. The video has no views and no clicks.
2. The item tower builds the video's 64-number embedding from its inputs (See 4.3.1). The ID part has had no training, so it carries nothing about this video (See 4.8.2).
3. The category input is the same for every cooking video. The creator input is the same for all of the creator's videos. So neither one says what this particular video is.
4. The title and the thumbnail describe this video and no other. A frozen encoder turned each one into a list of numbers at upload (See 3.3.5).
5. Those lists are the main inputs that can tell the vegan pasta apart from a "2-hour BBQ tutorial" in the same category, uploaded the same morning. The encoder decides how much of that difference reaches the tower.
6. FAISS returns the new video to the users whose vectors lie near its embedding (See 4.5). So the encoder's output decides which users the new video reaches.

The figure shows the five inputs for each video. Switch between the old video and the new one.

<figure class="viz" id="viz-10-2-1-inputs">
<div class="ctl"><button type="button" data-v="0">Old cooking video, 1M views</button><button type="button" data-v="1">New video, uploaded an hour ago</button></div>
<svg viewBox="0 0 720 346" role="img" aria-label="Five inputs of the item tower for an old video and for a new video: which inputs are trained, shared or content, and which describe only this video"></svg>
<figcaption>Each row is one input of the item tower. The right column says whether the input describes this video and no other. For the new video, only the two encoder rows do.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-10-2-1-inputs'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const C={TRAINED:'var(--c4)',UNTRAINED:'var(--mute)',SHARED:'var(--c1)',CONTENT:'var(--c2)'};
const R=[
['video ID embedding',[['TRAINED','learned from 1M views: who watches it',1],['UNTRAINED','no clicks yet, so it carries nothing',0]]],
['category: cooking',[['SHARED','the same for every cooking video',0],['SHARED','the same for every cooking video',0]]],
['creator',[['SHARED',"the same for all of the creator's videos",0],['SHARED',"the same for all of the creator's videos",0]]],
['title, via encoder',[['CONTENT','its own title, encoded at upload',1],['CONTENT','"5-minute vegan pasta", encoded at upload',1]]],
['thumbnail, via encoder',[['CONTENT','its own thumbnail, encoded at upload',1],['CONTENT','a photo of the dish, encoded at upload',1]]]];
const Y0=62,H=46;
const draw=k=>{bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===k)));
let s=`<text x="8" y="22" font-size="15" fill="var(--ink)">${k?'New video: "5-minute vegan pasta", uploaded an hour ago, 0 views':'Old cooking video: 1M views'}</text>`;
s+=`<text x="12" y="50" font-size="13" fill="var(--mute)">input</text><text x="242" y="50" text-anchor="middle" font-size="13" fill="var(--mute)">status</text><text x="304" y="50" font-size="13" fill="var(--mute)">what it carries</text><text x="664" y="50" text-anchor="middle" font-size="13" fill="var(--mute)">only this video?</text>`;
let n=0;
R.forEach((r,i)=>{const st=r[1][k][0],why=r[1][k][1],own=r[1][k][2],y=Y0+i*H,cl=C[st];if(own)n++;
s+=`<rect x="4" y="${y}" width="712" height="${H-6}" rx="6" fill="var(--soft)" stroke="var(--line)"/>`;
s+=`<text x="12" y="${y+25}" font-size="14" fill="var(--ink)">${r[0]}</text>`;
s+=`<rect x="192" y="${y+9}" width="100" height="22" rx="4" fill="${cl}" fill-opacity="0.2" stroke="${cl}"/><text x="242" y="${y+25}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">${st}</text>`;
s+=`<text x="304" y="${y+25}" font-size="13" fill="${st==='UNTRAINED'?'var(--mute)':'var(--ink)'}">${why}</text>`;
s+=`<text x="664" y="${y+25}" text-anchor="middle" font-size="14" font-weight="700" fill="${own?'var(--c2)':'var(--mute)'}">${own?'yes':'no'}</text>`});
if(k)s+=`<rect x="1" y="${Y0+3*H-3}" width="718" height="${2*H}" rx="8" fill="none" stroke="var(--c2)" stroke-width="3"/>`;
s+=`<text x="8" y="${Y0+5*H+24}" font-size="14" fill="var(--ink)">Inputs that describe only this video: ${n} of 5.</text>`;
s+=`<text x="8" y="${Y0+5*H+46}" font-size="14" fill="var(--ink)">${k?'Everything specific about the new video passes through the two encoders.':'The trained ID part carries the real audience, so the encoders matter less here.'}</text>`;
svg.innerHTML=s};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.v)));draw(1)})();
</script>
</figure>

For the old video, three inputs describe only that video, and one of them is the trained ID part. Training on 1M views placed the old video near the users who watch it. For the new video, only the title and the thumbnail remain. Everything specific about it passes through the encoders.

**How long the content inputs matter most.** The ID part learns only at a retrain, after the video has collected clicks. The two-tower model starts to learn a new video after about 100 clicks (See 4.8.3). Until then, the title and the thumbnail are the main inputs that place the video. Then the ID part encodes the video's real audience, and the encoder matters less for it. For warm videos with long histories, the learned embedding dominates, and the choice of encoder matters much less (See 10.2.3).

**The rule.** On day one, a video's only specific signal is its content: the title and the thumbnail. The encoder turns that content into the numbers the item tower reads. So the encoder choice sets cold-start recall.

**What goes wrong.** The failure is the weak embedding of 4.8.2. A content signal that carries little leaves the new video near the average of its category. FAISS then returns it to broad cooking fans, and quick-meal vegans often do not get it. Two-tower recall for new videos is about 30-40%, against about 70% for warm users. Better content features improve that estimate from the first day.

> WEAK: These two are easy to confuse: "CLIP is the better encoder" and "CLIP fits this system's problem". The first is a preference. It names no mechanism, so nobody can check it. The second is a mechanism. BERT and ResNet-50 put the title and the thumbnail in two unrelated spaces. So any link between them must be learned from clicks. CLIP's pretraining linked text and images before any click (See 10.2.3). The test: ask what the encoder gives a video with zero interactions. Two limits belong to the same answer. For warm videos the learned embedding matters more than the encoder. On specialized domain text, a fine-tuned BERT does better.

**Same pattern elsewhere.** An online store adds a product with a title and a photo, and nobody has bought it. A news app publishes an article with a headline and a picture, and nobody has read it. In both, the item's own text and image are the only signal specific to it on day one. The generic principle: a new item has only its content as a signal until interactions arrive. So in a catalog that grows every day, the content encoder decides how well new items are retrieved.

#### Check yourself

1. Walk through what information the item tower has about "5-minute vegan pasta" one hour after upload. Which of its inputs describe this video and no other, and why does the encoder decide which users it reaches?
2. A news app publishes thousands of articles a day, each with a headline and a photo. Readers want most articles on the day they appear. Which inputs describe a new article, and what does that say about the app's choice of text and image encoders?
3. A teammate says: "We chose CLIP because it is the better encoder." What is missing from that reason?

<details><summary>Answers</summary>

1. Its ID part is untrained, so it carries nothing. The category is shared by every cooking video, and the creator by all the creator's videos. Only the title and the thumbnail describe this video. A frozen encoder turned them into numbers at upload, and the item tower builds the embedding from those numbers. FAISS returns the video to users whose vectors lie near that embedding. So the encoder's output decides which users the video reaches.
2. A new article has no reads, so its ID part is untrained. Its headline and its photo are the only inputs specific to it. Readers want most articles while they are new, so most retrieval happens while the content inputs are all there is. So the text and image encoders decide retrieval quality for most of what the app shows, and the choice deserves care.
3. It names no mechanism and no scope. The mechanism: BERT and ResNet-50 output two unrelated spaces. So the item tower must learn the link between title and thumbnail from clicks. CLIP's pretraining already linked them, so a new video's title and thumbnail are comparable from upload (See 10.2.3). The scope: the gain is for cold start. For warm videos the learned embedding dominates, and on specialized domain text a fine-tuned BERT is stronger.

</details>

*Source: core 8.2 (Why This Matters Here; When to Use Each: honest caveat); core 3.2 (Architecture; Why New Items Get Weak Embeddings); core 1.3 (Cold-Start Items and Embedding Quality); core 3.6 (Cold-Start Handling); qa Q53, Q55; review R01 #17; weakness 03 (CLIP vs BERT vs ResNet).*

### 10.2.2 BERT, ResNet-50 and CLIP compared

**The question.** What did each of the three encoders learn in pretraining? And what can each one not do for this system?

Each encoder learned what its pretraining task asked of it. For these three encoders, pretraining used public data from outside this system (See 10.1.4). BERT learned language from text alone. ResNet-50 learned to name the objects in photos. CLIP learned which caption goes with which image, so its text and image outputs share one space. The same task also sets what each encoder cannot do.

> EXAMPLE: This topic uses one sentence and one photo. The sentence is "a red sports car". The photo shows a red sports car. A person sees at once that the two describe the same thing.

**BERT** reads text.

1. Its pretraining data is BooksCorpus and Wikipedia: text only, with no images.
2. Its task is masked language modeling. The training job hides some words in a sentence, and BERT predicts each hidden word from the words around it. For example, it reads "a red sports [MASK] parked outside" and must output "car".
3. It outputs 768 numbers per text, in its base size.
4. It learns real language understanding. It handles syntax, negation and word sense, which a bag of words cannot. A bag of words only counts which words appear. Fine-tuning means training an encoder further on your own data, so its weights change. Fine-tuned on a platform's own text, BERT is very strong on domain vocabulary. For a new domain, fine-tuning is common and usually needed.
5. It cannot relate text to images. Its numbers for "a red sports car" have no relationship to any image encoder's numbers for the photograph. The sentence and the photo end up in two unrelated coordinate systems, and nothing connects them.

**ResNet-50** reads images.

1. Its pretraining data is ImageNet: 1.2 million photos, each labeled with one of 1000 object classes.
2. Its task is supervised classification: predict each photo's class.
3. It outputs 2048 numbers per image. They come from the penultimate pooling layer, the layer just before the one that picks the class.
4. It learns strong low- and mid-level visual features: textures, shapes and object identity. It is fast and very well optimized. Fine-tuning is optional, because its features transfer reasonably well.
5. It does not encode meaning beyond objects. Take two thumbnails of cozy home cooking tutorials. One shows a steaming pot, and the other shows a person holding a bowl. A viewer reads both as the same kind of video. ResNet-50's features describe two different objects, so the two can sit far apart. Its features describe objects, not genre or mood.

**CLIP** reads both, with two towers: CLIP-Text and CLIP-Image.

1. Its pretraining data is about 400 million image-text pairs collected from the web: each image with its caption.
2. Its task is contrastive: match each image to its own caption against the other captions in the batch.
3. Each tower outputs 512 numbers, in the ViT-B/32 version of CLIP. Both towers write into one shared space.
4. It learns which text goes with which image. Training placed each caption near its own image. So after encoding, text and images can be compared directly, and "a red sports car" sits near its photograph. Fine-tuning is usually unnecessary, because zero-shot transfer is strong. Zero-shot means the encoder works on new data as it is, with no training on that data.
5. It does less well on specialized domain text. Its supervision is noisy web captions, so a fine-tuned BERT beats it on specialized vocabulary.

<figure class="viz" id="viz-10-2-2-tasks">
<svg viewBox="0 0 720 318" role="img" aria-label="The pretraining task of each encoder: BERT predicts hidden words in text, ResNet-50 predicts the object class of a photo, and CLIP matches each image to its own caption">
<defs><marker id="arr-10-2-2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g font-size="13" fill="var(--mute)"><text x="8" y="18">pretraining data</text><text x="292" y="18" text-anchor="middle">encoder</text><text x="460" y="18" text-anchor="middle">trained to</text><text x="642" y="18" text-anchor="middle">so it learns</text></g>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="4" y="30" width="200" height="80" rx="8"/><rect x="232" y="30" width="120" height="80" rx="8"/><rect x="380" y="30" width="160" height="80" rx="8"/><rect x="568" y="30" width="148" height="80" rx="8"/>
<rect x="4" y="128" width="200" height="80" rx="8"/><rect x="232" y="128" width="120" height="80" rx="8"/><rect x="380" y="128" width="160" height="80" rx="8"/><rect x="568" y="128" width="148" height="80" rx="8"/>
</g>
<g stroke="var(--c2)" fill="var(--c2)" fill-opacity="0.12">
<rect x="4" y="226" width="200" height="80" rx="8"/><rect x="232" y="226" width="120" height="80" rx="8"/><rect x="380" y="226" width="160" height="80" rx="8"/><rect x="568" y="226" width="148" height="80" rx="8"/>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="104" y="56">BooksCorpus + Wikipedia,</text><text x="104" y="75">text only. Example:</text><text x="104" y="94">"a red sports [MASK]"</text>
<text x="292" y="64" font-size="14" font-weight="700">BERT</text><text x="292" y="84">768 numbers</text>
<text x="460" y="64">predict each</text><text x="460" y="84">hidden word: "car"</text>
<text x="642" y="64">language</text><text x="642" y="84" fill="var(--mute)">never sees an image</text>
<text x="104" y="154">ImageNet: 1.2M photos,</text><text x="104" y="173">each with 1 of 1000</text><text x="104" y="192">object classes</text>
<text x="292" y="162" font-size="14" font-weight="700">ResNet-50</text><text x="292" y="182">2048 numbers</text>
<text x="460" y="162">predict the photo's</text><text x="460" y="182">object class</text>
<text x="642" y="154">objects: textures,</text><text x="642" y="173">shapes, identity</text><text x="642" y="192" fill="var(--mute)">never reads text</text>
<text x="104" y="252">about 400M web images,</text><text x="104" y="271">each with its own</text><text x="104" y="290">caption</text>
<text x="292" y="252" font-size="14" font-weight="700">CLIP-Text +</text><text x="292" y="271" font-size="14" font-weight="700">CLIP-Image</text><text x="292" y="290">512 numbers each</text>
<text x="460" y="252">match each image to</text><text x="460" y="271">its own caption, against</text><text x="460" y="290">the batch's other captions</text>
<text x="642" y="252">which text goes</text><text x="642" y="271">with which image:</text><text x="642" y="290">one shared space</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-10-2-2)">
<path d="M206 70 H228"/><path d="M354 70 H376"/><path d="M542 70 H564"/>
<path d="M206 168 H228"/><path d="M354 168 H376"/><path d="M542 168 H564"/>
<path d="M206 266 H228"/><path d="M354 266 H376"/><path d="M542 266 H564"/>
</g>
</svg>
<figcaption>One row per encoder, left to right: the data, the encoder, the pretraining task and what the task teaches. The task decides what the numbers mean: words for BERT, objects for ResNet-50, and the match between text and image for CLIP.</figcaption>
</figure>

The three encoders as a shape table:

| Step | Input | Output |
|---|---|---|
| BERT, base size | a title, as text | 768 numbers |
| ResNet-50 | a thumbnail, as pixels | 2048 numbers, from the layer before the class layer |
| CLIP-Text | a title, as text | 512 numbers |
| CLIP-Image | a thumbnail, as pixels | 512 numbers, in the same space as CLIP-Text |

**CLIP is trained like the retrieval two-tower model.** The setup is the one from section 2: two towers, in-batch negatives and a temperature-scaled softmax (See 2.2.2). The training method is the same. The inputs, the output sizes and the batch sizes differ, as the table shows.

| | Retrieval two-tower model | CLIP |
|---|---|---|
| Tower 1 reads | a user's features | a caption |
| Tower 2 reads | a video's features | an image |
| Output per tower | 64 numbers | 512 numbers |
| Positive pair | a user and the video the user clicked | an image and its own caption |
| Negatives of a row | the videos of the other rows in the batch | the other captions in the batch |
| Loss | InfoNCE: a softmax at temperature T | contrastive, from the InfoNCE family |
| Batch size | 128-256, a budget decision | 32,768 |

The figure shows one CLIP batch of 4 pairs, laid out like the score table of 2.2.3.

<figure class="viz" id="viz-10-2-2-batch">
<svg viewBox="0 0 720 292" role="img" aria-label="The score table for one CLIP batch of 4 image-caption pairs. The diagonal holds the 4 positives, and the 12 other cells are negatives. Row 1 is one softmax over the 4 captions">
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">One CLIP batch of 4 pairs: rows are images, columns are captions</text>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="258" y="48">"pasta ..."</text><text x="354" y="48">"baking ..."</text><text x="450" y="48">"guitar ..."</text><text x="546" y="48">"football ..."</text></g>
<g font-size="14" fill="var(--ink)"><text x="8" y="81">photo of pasta</text><text x="8" y="119">photo of bread</text><text x="8" y="157">photo of a guitar</text><text x="8" y="195">photo of football</text></g>
<g stroke="var(--line)">
<rect x="210" y="56" width="96" height="38" fill="var(--c2)" fill-opacity="0.2"/><rect x="306" y="56" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="402" y="56" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="498" y="56" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/>
<rect x="210" y="94" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="306" y="94" width="96" height="38" fill="var(--c2)" fill-opacity="0.2"/><rect x="402" y="94" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="498" y="94" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/>
<rect x="210" y="132" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="306" y="132" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="402" y="132" width="96" height="38" fill="var(--c2)" fill-opacity="0.2"/><rect x="498" y="132" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/>
<rect x="210" y="170" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="306" y="170" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="402" y="170" width="96" height="38" fill="var(--c1)" fill-opacity="0.1"/><rect x="498" y="170" width="96" height="38" fill="var(--c2)" fill-opacity="0.2"/>
</g>
<g font-size="13" fill="var(--mute)" text-anchor="middle">
<text x="258" y="80" fill="var(--c2)" font-weight="700">pos</text><text x="354" y="80">neg</text><text x="450" y="80">neg</text><text x="546" y="80">neg</text>
<text x="258" y="118">neg</text><text x="354" y="118" fill="var(--c2)">pos</text><text x="450" y="118">neg</text><text x="546" y="118">neg</text>
<text x="258" y="156">neg</text><text x="354" y="156">neg</text><text x="450" y="156" fill="var(--c2)">pos</text><text x="546" y="156">neg</text>
<text x="258" y="194">neg</text><text x="354" y="194">neg</text><text x="450" y="194">neg</text><text x="546" y="194" fill="var(--c2)">pos</text>
</g>
<rect x="207" y="53" width="390" height="44" rx="5" fill="none" stroke="var(--ink)" stroke-width="2"/>
<g font-size="13" fill="var(--ink)"><text x="608" y="72">row 1: one</text><text x="608" y="90">softmax over</text><text x="608" y="108">4 captions</text>
<text x="608" y="150" fill="var(--c2)">diagonal:</text><text x="608" y="168" fill="var(--c2)">4 positives</text><text x="608" y="186">others: 12</text><text x="608" y="204">negatives</text></g>
<text x="8" y="240" font-size="14" fill="var(--ink)">Each caption is the positive in 1 row and a negative in 3 rows, as each video is in 2.2.3.</text>
<text x="8" y="264" font-size="14" fill="var(--ink)">At CLIP's batch of 32,768, each row is one softmax over 32,768 captions:</text>
<text x="8" y="284" font-size="14" fill="var(--ink)">1 positive and 32,767 negatives.</text>
</svg>
<figcaption>The same layout as the users-and-videos table of 2.2.3, with images in place of users and captions in place of videos. Row 1 is the pasta photo's softmax: its own caption on the diagonal, and the 3 other captions as negatives.</figcaption>
</figure>

Follow row 1 through one training step:

1. CLIP-Image encodes the 4 images, and CLIP-Text encodes the 4 captions.
2. The training job scores every image against every caption. That gives a table of 4 x 4 = 16 scores.
3. Row 1 is one softmax over the 4 captions. The pasta photo's own caption is the positive, and the other 3 captions are its negatives.
4. The loss raises the positive's share and pushes every negative's share down, as in 2.2.2.

CLIP trains with a batch of 32,768. So each row is one softmax over 32,768 captions: 1 positive and 32,767 negatives. Its class count per row equals its batch size, as in the two-tower model (See 4.4.1). This system's band is 128-256. CLIP shows that in-batch negatives keep working far above that band (See 2.2.3).

**What this gives a new video.** CLIP turns a new video's title and thumbnail into two lists of 512 numbers that are already comparable. That improves the content estimate from the first day, and it decides the choice for cold start (See 10.2.3).

The comparison in one table:

| | BERT | ResNet-50 | CLIP |
|---|---|---|---|
| Modality | text | image | text and image |
| Pretraining data | books and Wikipedia | ImageNet: 1.2M labeled photos | about 400M web image-text pairs |
| Objective | masked language modeling | supervised classification | contrastive (InfoNCE family) |
| Output | 768 numbers | 2048 numbers | 512 numbers per tower |
| Text-image alignment | none | none | yes: one shared space |
| Fine-tuning needed | usually | sometimes | usually not |
| Cold-start strength | text only, moderate | visual only, moderate | strong: both, aligned |
| Specialized domain text | best, when fine-tuned | does not apply | weaker |
| Supervision quality | clean corpus | clean labels | noisy web captions |

**The rule.** An encoder's pretraining task decides what its numbers mean. Text-only training gives language, with no link to images. Object labels give object features, with no genre or mood. Matching captions to images puts text and images in one space, at the cost of noisy supervision.

**What goes wrong.** Hoping that fine-tuning will connect BERT and ResNet-50. Each one is fine-tuned on its own data: BERT on text, ResNet-50 on images. No step trains the two together. So no amount of fine-tuning gives them a shared space. CLIP has one because its two towers were trained jointly.

> KEY: BERT encodes language and ResNet-50 encodes objects, each in its own space. CLIP learned which caption goes with which image, with the same contrastive setup as the retrieval two-tower model. So its 512-number text and image outputs share one space.

**Same pattern elsewhere.** The retrieval two-tower model and CLIP are one method applied to two kinds of pair. Users and videos give a space where a user sits near the videos the user clicks. Captions and images give a space where a caption sits near its image. The generic principle: contrastive training on pairs puts the two sides of each pair in one shared space.

#### Check yourself

1. Use "a red sports car" and its photograph. Walk through what each encoder was trained to predict, and say what that training leaves out.
2. An online store trains a model on pairs of a search query and the product photo bought after it. It uses two towers, in-batch negatives and a temperature. Which encoder's pretraining does this resemble, and what does the store get that two separately trained encoders cannot give?
3. A teammate proposes to fine-tune BERT on the platform's titles and ResNet-50 on its thumbnails, "so that both understand our content". What does this improve, and what does it not give?

<details><summary>Answers</summary>

1. BERT was trained to predict hidden words in text, such as "car" in "a red sports [MASK] parked outside". It learns language and never sees an image. So its numbers for the sentence have no link to any numbers for the photo. ResNet-50 was trained to name the object class of each of 1.2M photos. It learns objects and never reads text. CLIP was trained to match each image to its own caption against the other captions in its batch. So its numbers for the sentence and for the photo lie close together in one space. CLIP's training data is noisy web captions, so it is weaker on specialized domain text.
2. CLIP's: two towers trained on matching pairs, with in-batch negatives. The store gets one shared space, where a query sits near the photos bought after it. Two encoders trained separately, one on text and one on images, put queries and photos in unrelated spaces. Nothing links them.
3. Each encoder gets better at its own kind of content. BERT in particular becomes strong on the platform's vocabulary. But the two are still trained apart, so titles and thumbnails stay in two unrelated spaces. Only joint training, as in CLIP, gives them one space.

</details>

*Source: core 8.2 (The Four Encoders; Comparison); core 1.3 (Gradient Dilution: more negatives is better in theory); core 3.2 (Training); core 2.3 (Text and Image Encodings); qa Q21, Q55; review R02 #4.*

### 10.2.3 Why CLIP for cold start

**The question.** Why did this system reject BERT + ResNet-50 for cold start and choose CLIP? What exactly does CLIP give a new video that the other pair does not?

BERT and ResNet-50 put the title and the thumbnail in two unrelated spaces. Any link between the two must be learned by the item tower, and the item tower learns only from clicks. CLIP's pretraining already linked text and images, using about 400 million pairs. So a new video's title and thumbnail are comparable from the moment it is uploaded, with zero clicks and no training.

> EXAMPLE: The new "5-minute vegan pasta" video at upload, under the two designs.
>
> | Step | Design A: BERT + ResNet-50 (rejected) | Design B: CLIP (chosen) |
> |---|---|---|
> | title | BERT -> 768 numbers, in a language space | CLIP-Text -> 512 numbers |
> | thumbnail | ResNet-50 -> 2048 numbers, in an object space | CLIP-Image -> 512 numbers, in the same space |
> | the two together | concatenated: 768 + 2048 = 2816 numbers | two lists in one space |
> | link between title and thumbnail | learned by the item tower, from clicks | learned in pretraining, from about 400M pairs |

Design A, step by step:

1. BERT turns the title into 768 numbers. ResNet-50 turns the thumbnail into 2048 numbers.
2. The two encoders were never trained together. So the 768 numbers and the 2048 numbers lie in two unrelated spaces. The two lists do not even have the same length, so the title's list cannot be compared with the thumbnail's list.
3. The item tower receives both lists, 2816 numbers in total. Its projections reduce each part to 64 numbers (See 3.3.5). Any relation between the title part and the thumbnail part has to be learned inside the tower.
4. The tower trains on clicks. So clicks are the only source of that relation.
5. The pasta video has zero clicks. So in Design A, its title and thumbnail are linked only by what the tower learned from other videos' clicks.

Design B, step by step:

1. CLIP-Text turns the title into 512 numbers. CLIP-Image turns the thumbnail into 512 numbers.
2. Pretraining placed each caption near its own image, across about 400 million pairs. So the two lists lie in one space, aligned before any click on this platform.
3. The system can average the two lists into one content vector. It can compare the title with the thumbnail. It can also measure the similarity between the new video and an existing one. All three work from item number one, with zero interactions.
4. The pipeline keeps its three steps from 3.3.5: a frozen encoder at upload, a projection to 64 numbers and L2 normalization (See 10.2.5).

The figure shows the two designs for the pasta video. Switch between them.

<figure class="viz" id="viz-10-2-3-spaces">
<div class="ctl"><button type="button" data-d="0">Design A: BERT + ResNet-50</button><button type="button" data-d="1">Design B: CLIP</button></div>
<svg viewBox="0 0 720 316" role="img" aria-label="Illustration of where the new video's title and thumbnail lie: in two unrelated spaces with BERT and ResNet-50, and in one shared space near similar older videos with CLIP"></svg>
<figcaption>Illustration, not computed positions: each panel is a flat picture of a space of 512 to 2048 numbers. With BERT + ResNet-50 the title and the thumbnail lie in two unrelated spaces. With CLIP they lie in one space, near each other and near a similar older video.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-10-2-3-spaces'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const dot=(x,y,c,o)=>`<circle cx="${x}" cy="${y}" r="8" fill="${c}" fill-opacity="${o}"/>`;
const sq=(x,y,c,o)=>`<rect x="${x-7}" y="${y-7}" width="14" height="14" fill="${c}" fill-opacity="${o}"/>`;
const panel=(x,w,t,u)=>`<rect x="${x}" y="36" width="${w}" height="196" rx="8" fill="none" stroke="var(--line)"/><text x="${x+12}" y="58" font-size="14" font-weight="700" fill="var(--ink)">${t}</text><text x="${x+12}" y="77" font-size="13" fill="var(--mute)">${u}</text>`;
const draw=d=>{bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.d===d)));
let s=`<text x="8" y="22" font-size="15" fill="var(--ink)">${d?'Design B: CLIP-Text and CLIP-Image write into one space':'Design A: BERT and ResNet-50 write into two unrelated spaces'}</text>`;
if(!d){
s+=panel(8,316,'BERT space: 768 numbers','the numbers describe language');
s+=panel(396,316,'ResNet-50 space: 2048 numbers','the numbers describe objects');
s+=dot(166,150,'var(--c2)',0.9)+`<text x="166" y="182" text-anchor="middle" font-size="13" fill="var(--ink)">title: "5-minute vegan pasta"</text>`;
s+=sq(554,150,'var(--c2)',0.9)+`<text x="554" y="182" text-anchor="middle" font-size="13" fill="var(--ink)">thumbnail: a photo of the dish</text>`;
s+=`<line x1="330" y1="134" x2="390" y2="134" stroke="var(--mute)" stroke-width="2" stroke-dasharray="5 4"/><path d="M352 124 L368 144 M368 124 L352 144" stroke="var(--c3)" stroke-width="3"/>`;
s+=`<text x="360" y="166" text-anchor="middle" font-size="13" fill="var(--c3)">no link</text>`;
s+=`<text x="8" y="256" font-size="14" fill="var(--ink)">Item tower input: 768 + 2048 = 2816 numbers from two unrelated spaces.</text>`;
s+=`<text x="8" y="278" font-size="14" fill="var(--ink)">The title cannot be compared with the thumbnail. The lists differ even in length.</text>`;
s+=`<text x="8" y="300" font-size="14" fill="var(--ink)">Any link between them is learned by the item tower, from clicks.</text>`;
}else{
s+=panel(8,704,'CLIP space: 512 numbers per tower, one shared space','the numbers describe which text goes with which image');
s+=`<line x1="262" y1="150" x2="400" y2="118" stroke="var(--c2)" stroke-width="2" stroke-dasharray="5 4"/>`;
s+=`<text x="300" y="112" text-anchor="middle" font-size="13" fill="var(--c2)">comparable</text>`;
s+=dot(254,152,'var(--c2)',0.9)+sq(286,176,'var(--c2)',0.9);
s+=`<text x="240" y="148" text-anchor="end" font-size="13" fill="var(--ink)">new video: title</text><text x="272" y="200" text-anchor="end" font-size="13" fill="var(--ink)">new video: thumbnail</text>`;
s+=dot(408,116,'var(--c1)',0.6)+sq(432,138,'var(--c1)',0.6);
s+=`<text x="448" y="124" font-size="13" fill="var(--ink)">older video: vegan curry</text><text x="448" y="142" font-size="13" fill="var(--mute)">title and thumbnail</text>`;
s+=dot(604,196,'var(--c1)',0.6)+sq(632,176,'var(--c1)',0.6);
s+=`<text x="590" y="216" text-anchor="end" font-size="13" fill="var(--ink)">older video: football</text>`;
s+=`<text x="8" y="256" font-size="14" fill="var(--ink)">Item tower input: two lists of 512 numbers in one space, each projected to 64.</text>`;
s+=`<text x="8" y="278" font-size="14" fill="var(--ink)">The title, the thumbnail and older videos are comparable from the first upload.</text>`;
s+=`<text x="8" y="300" font-size="14" fill="var(--ink)">The two lists can also be averaged into one content vector, with zero clicks.</text>`;
}
svg.innerHTML=s};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.d)));draw(0)})();
</script>
</figure>

**The rule.** CLIP's contrastive pretraining on about 400 million pairs already solved the text-image alignment. So the system uses that link as it is, instead of learning it from clicks. The link holds from item number one, with zero interactions. In Design A, the link is only as good as the clicks collected so far. So CLIP encodings of the title and the thumbnail improve a new video's estimate from day one.

**Where the advantage holds.** CLIP's advantage is concentrated on cold start and on cross-modal similarity, which means comparing text with images. Warm videos are different. Their ID parts were trained on many clicks and already encode the real audience. So for warm videos, the learned two-tower embedding dominates, and the choice of encoder matters much less. So the claim for CLIP is specific. CLIP is better for the problem this system had: new videos with no clicks.

**What goes wrong.** There are two wrong moves, one in each direction.

1. Choosing Design A for a cold-start problem. Its cold-start strength is moderate, text only from BERT and visual only from ResNet-50. CLIP's is strong, because it has both and they are aligned. In Design A, only click training joins a new video's title to its thumbnail.
2. Expecting CLIP to lift every video. For warm videos the learned embedding dominates. A team that reads aggregate recall after the switch sees little change. That is because warm videos make up most of the aggregate (See 10.2.6).

> FIXED: Older notes gave the text embedding as 768 numbers, BERT's size. They also presented BERT + ResNet-50 as the system's encoders, and did not say that the decision record rejects that design. The chosen encoder is CLIP: 512 numbers for the title and 512 for the thumbnail, each projected to 64.

**Same pattern elsewhere.** An online store adds new products every day, each with a title and a photo. Suppose the store encodes both into one shared text-image space. Then a new product's photo can be compared with its title before any sale. It can also be compared with the titles and photos of existing products. A separate text encoder and image encoder give no such comparison. Their link must be learned by a model, from interactions. The generic principle: a link learned in pretraining is available for every item from the start. A link learned from interactions is only as good as the interactions collected so far.

#### Check yourself

1. Walk through Design A and Design B for the new pasta video. In each design, where does the link between its title and its thumbnail come from, and when is it available?
2. A furniture store launches with 50,000 products and no purchase history at all. On day one it wants to suggest products that look alike and mean the same thing to a shopper. Which design fits, and why?
3. A video has been on the platform for a year and has 2 million views. A teammate expects the switch from BERT + ResNet-50 to CLIP to improve its retrieval a lot. What do you expect, and why?

<details><summary>Answers</summary>

1. In Design A, BERT gives 768 numbers and ResNet-50 gives 2048, in two unrelated spaces. The link between them is learned inside the item tower, and the tower trains only on clicks. So the link is only as good as the clicks collected so far. The pasta video adds none of its own. In Design B, CLIP-Text and CLIP-Image give 512 numbers each, in one space aligned by pretraining on about 400 million pairs. That link exists before any click. So the title and the thumbnail can be averaged or compared from the moment of upload.
2. Design B, CLIP. The store has no purchases at all, so no link learned from interactions exists yet. CLIP's link comes from pretraining, so it works from item number one. Products that "mean the same thing" also call for semantic similarity. CLIP's space is organized by meaning rather than by objects.
3. Little change. The video's ID part was trained on 2 million views, so it already encodes the real audience. For warm videos the learned embedding dominates, and the choice of encoder matters much less. CLIP's advantage is concentrated on cold start and on comparing text with images.

</details>

*Source: core 8.2 (The Core Argument: Why CLIP for Cold-Start; Comparison; When to Use Each: honest caveat; Decision Record); core 2.2 (Feature Taxonomy: text and image embeddings); core 2.3 (Text and Image Encodings); qa Q55; review R01 #17; weakness 03 (CLIP vs BERT vs ResNet).*

### 10.2.4 When to use each encoder

**The question.** A different product needs a content encoder. How do you choose between CLIP, a fine-tuned BERT and ResNet-50?

Choose by four facts about the product. First, which content carries the signal: text, images or both. Second, whether cold start matters. Third, whether the product needs meaning or object detail. Fourth, whether labeled in-domain data exists. CLIP fits multimodal items with cold start. A fine-tuned BERT fits specialized text with labeled data. ResNet-50 fits purely visual tasks that need object detail.

> EXAMPLE: Four products, each needing a content encoder.
>
> | Product | Content that carries the signal | The comparison it must make | Labeled in-domain data |
> |---|---|---|---|
> | this video app, with new videos every day | title and thumbnail, both | by meaning: "both are cozy cooking tutorials", also for new videos | none |
> | a recommender of court decisions for lawyers | the text, full of legal terms | fine distinctions between similar texts | yes |
> | a duplicate-upload detector for the video app | the image | are these two the same picture: visual detail | not needed |
> | this video app, after a measurement shows CLIP doing worse on programming tutorials | titles full of code terms | fine distinctions between technical titles | yes, for that sub-domain |

The choice goes through four questions, one for each fact:

1. **Which content carries the signal?** In the video app, both the title and the thumbnail do. Both need encoding, and they should be comparable, so CLIP is the candidate. In the legal recommender, text dominates and images add little, so a text encoder is the candidate.
2. **Does cold start matter?** The video app gets new videos every day. It needs meaningful similarity before any interactions exist. CLIP gives that, because its space is aligned before any click (See 10.2.3).
3. **Meaning or object detail?** The video app wants semantic similarity, such as "both are cozy cooking tutorials". That is CLIP's strength. The duplicate detector asks whether two images show the same thing. That is object and visual detail, so ResNet-50 fits. Thumbnail-quality scoring is the same kind of task.
4. **Is the text specialized, with labeled data?** Legal language is specialized vocabulary, where pretraining on web captions is weak. The legal recommender has labeled in-domain data to fine-tune on. So a fine-tuned BERT fits. It also keeps fine-grained distinctions between texts that CLIP's noisy supervision blurs.

**Combining two encoders.** The fourth product shows the combined design. CLIP stays the general-purpose base for every video. A fine-tuned BERT branch is added only for the text-heavy sub-domain, here the programming tutorials. The condition is a measurement: CLIP has been measured to do worse on that sub-domain. So pay for the second encoder only after the gap is measured. A second encoder brings its own ingest latency, backfill and storage (See 10.2.6).

| Encoder | Choose it when | Example product | What goes wrong elsewhere |
|---|---|---|---|
| CLIP | items are multimodal; cold start matters; you want semantic similarity; you have no labeled domain data | this video app; a store's new products | on specialized domain text, its noisy web-caption supervision blurs fine distinctions |
| fine-tuned BERT | text dominates; the vocabulary is specialized (medical, legal, technical); you have labeled in-domain data | a recommender of court decisions | it reads text only, so a thumbnail has no place in its space |
| ResNet-50 | the signal is purely visual, and you need object or visual detail | duplicate detection; thumbnail-quality scoring | its features are object-centric, so two cozy cooking thumbnails with different objects sit far apart |
| CLIP plus a fine-tuned BERT branch | a text-heavy sub-domain where CLIP was measured to do worse | the video app's programming tutorials | added before a measurement, it costs ingest time, backfill and storage with no proven gain |

**The rule.** Match the encoder to where the signal is and to the data you have. Use CLIP for multimodal items with cold start and no labels. Use a fine-tuned BERT for specialized text with labeled data. Use ResNet-50 for object detail. Add a second encoder only after a measured gap.

**What goes wrong.** Each mismatch has its own failure. CLIP on legal text blurs fine distinctions, because its supervision is noisy web captions. BERT alone on this video app reads the title and leaves the thumbnail unused. ResNet-50 used for semantic retrieval places videos by their objects. Two cozy cooking tutorials with different objects in frame then sit far apart.

> PITFALL: Choosing a fine-tuned BERT for specialized text without labeled in-domain data. BERT's strength on domain vocabulary comes from fine-tuning on the platform's own data. The case for a fine-tuned BERT assumes labeled in-domain data to fine-tune on. Without that data, the fine-tuned model cannot be built. CLIP does not fill the gap either, because its web-caption pretraining is weak on specialized vocabulary.

**Same pattern elsewhere.** The four questions apply to any catalog. An online store has product photos and titles, and new products every day, so CLIP fits. A job board matches resumes to postings, which are rich text about skills and seniority, often in technical terms. With labeled past applications, a fine-tuned BERT fits. A photo-sharing app that blocks re-uploads of the same picture needs visual detail, so ResNet-50 fits. The generic principle: pick the encoder whose pretraining task matches the comparison your product must make.

#### Check yourself

1. Walk through the four questions for this video app. Which answers point to CLIP, and which facts would have to change for a fine-tuned BERT to win?
2. A hospital wants to recommend research articles to its doctors. The articles are full of medical terms and have few images. The hospital also has a set of articles labeled by doctors. Which encoder fits, and why not CLIP?
3. The video app finds that CLIP does worse on its programming tutorials, whose titles are full of code terms. What do you add, and what must you show before adding it?

<details><summary>Answers</summary>

1. Both the title and the thumbnail carry signal, so the content is multimodal. New videos arrive every day, so cold start matters. The app wants semantic similarity, such as "both are cozy cooking tutorials". It has no labeled domain data. All four answers point to CLIP. A fine-tuned BERT would win if text dominated, the vocabulary were specialized, and labeled in-domain data existed.
2. A fine-tuned BERT. Text dominates, the vocabulary is specialized, and labeled in-domain data exists to fine-tune on. CLIP's supervision is noisy web captions, so it is weaker on specialized medical text. Its main strength, one shared space for text and images, matters little for articles with few images.
3. Add a fine-tuned BERT branch for the programming tutorials only, and keep CLIP as the base for every video. First show by measurement that CLIP does worse on that sub-domain. The second encoder has its own costs in ingest latency, backfill and storage. So the gap must be measured before paying them.

</details>

*Source: core 8.2 (When to Use Each; Decision Record: Limit; Three questions the decision has to answer; What to Measure); qa Q55.*

### 10.2.5 Integration: projection and offline precompute

**The question.** How do CLIP's outputs enter the item tower? And how does the system keep an encoder that takes 10-50ms per item out of the serving path?

CLIP runs once per video, at upload, and its 512-number outputs are stored. Inside the item tower, a learned projection turns each output into 64 numbers, and L2 normalization follows. The projection retrains with the tower every 6-12 hours. Serving only reads item embeddings that an upload or the last retrain produced.

Topic 3.3.5 walked through these steps with the first design's encoders (See 3.3.5). There are three: a frozen encoder at upload, a learned projection to 64 numbers, and L2 normalization. Their output enters the item tower. The design that shipped keeps every step and changes only the encoder. Its shapes:

| Step | Input | Output | Runs |
|---|---|---|---|
| CLIP-Text, frozen | the title | 512 numbers | once, at upload; output stored |
| CLIP-Image, frozen | the thumbnail | 512 numbers | once, at upload; output stored |
| projection, learned | a 512-number output | 64 numbers | in the item tower |
| L2 normalize | 64 numbers | 64 numbers, length 1 | in the item tower |
| concatenate | the projected lists and the other item features | one input list | in the item tower |
| item tower MLP | that list | the video's embedding: 64 numbers | in the item tower |

**The projection trains with the tower.** The training job updates the projection and the item tower together, in one run, on the same clicks. CLIP stays frozen, so training never changes its weights. So the projection learns which parts of CLIP's 512 numbers matter for recommending.

> EXAMPLE: One video, "5-minute vegan pasta", through its first day. It is uploaded at 8:00. A retrain cycle starts at 12:00, and its new index goes live at 15:00. A user opens the app at 15:30.

The mechanism follows the video through three moments:

1. **At upload, 8:00, once.** The upload pipeline runs CLIP-Text on the title and CLIP-Image on the thumbnail, at about 10-50ms per item. It stores the two 512-number outputs with the video's other content features. Then the current item tower, with its current projection, computes the video's embedding. The video joins the index (See 4.5.6).
2. **At each retrain, every 6-12 hours.** The cycle that starts at 12:00 trains on the clicks from 6:00 to 12:00 (See 4.5.7). The training job updates both towers, the projection included. New weights move every embedding into a new space. So the rebuild job re-embeds all 3 billion videos and rebuilds the index, in about 1 hour (See 4.5.6). Re-embedding means running the new projection and tower over each video's stored outputs. CLIP does not run. The new index goes live at 15:00.
3. **At each request.** At 15:30 a user opens the app. The user tower computes the user's embedding, in about 5ms. FAISS searches the index for the nearest video embeddings, in about 40ms (See 4.5.4). The serving path never calls CLIP. It reads the item embeddings like any other precomputed item value.

<figure class="viz" id="viz-10-2-5-clocks">
<div class="ctl"><button type="button" data-e="0">At upload</button><button type="button" data-e="1">At each retrain</button><button type="button" data-e="2">At each request</button></div>
<svg viewBox="0 0 720 334" role="img" aria-label="Which parts of the content pipeline run at upload, at each retrain and at each request: CLIP runs only at upload, the item tower runs at upload and at each retrain, and a request runs only the user tower and the FAISS search"></svg>
<figcaption>Magenta boxes are active at this moment, blue boxes are data that is read or written, and grey boxes are idle. CLIP runs only at upload, and no request calls it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-10-2-5-clocks'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const B=[['in',8,40,104,84,['title','thumbnail']],['enc',134,40,124,84,['CLIP-Text','CLIP-Image','frozen']],
['store',280,40,116,84,['stored outputs','512 + 512','per video']],['tower',418,40,140,84,['item tower','projection to 64,','L2 + MLP']],
['index',580,40,132,84,['ANN index','64 numbers','per video']],['req',8,198,104,56,['a request']],
['user',134,198,124,56,['user tower']],['faiss',580,198,132,56,['FAISS search']]];
const E=[
{t:'At upload: once per video',s:{in:['io','read once'],enc:['on','runs once'],store:['io','written'],tower:['on','embeds this video'],index:['io','adds this video'],req:['off','idle'],user:['off','idle'],faiss:['off','idle']},
n:['The upload pipeline runs CLIP on the title and the thumbnail, about 10-50ms per item,','and stores the outputs. The current item tower embeds this one video, and it joins the index.']},
{t:'At each retrain: every 6-12 hours',s:{in:['off','not read'],enc:['off','does not run'],store:['io','read for all 3B'],tower:['on','retrained, runs on all 3B'],index:['on','rebuilt, about 1 hour'],req:['off','idle'],user:['on','retrained'],faiss:['off','idle']},
n:['The training job updates both towers, the projection included. The rebuild re-embeds all','3 billion videos from the stored outputs and rebuilds the index. CLIP does not run.']},
{t:'At each request',s:{in:['off','not read'],enc:['off','never runs'],store:['off','not read'],tower:['off','does not run'],index:['io','read'],req:['on','arrives'],user:['on','runs, about 5ms'],faiss:['on','searches, about 40ms']},
n:['The user tower and the FAISS search run. No encoder, projection or item tower runs.','Serving reads the item embeddings that an upload or the last retrain produced.']}];
const K={on:['var(--c2)','0.18','var(--c2)'],io:['var(--c1)','0.15','var(--c1)'],off:['var(--soft)','1','var(--mute)']};
const draw=e=>{bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.e===e)));const ev=E[e];
let s=`<defs><marker id="arr-10-2-5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>`;
s+=`<text x="8" y="22" font-size="15" font-weight="700" fill="var(--ink)">${ev.t}</text>`;
B.forEach(b=>{const id=b[0],x=b[1],y=b[2],w=b[3],h=b[4],L=b[5],st=ev.s[id],k=K[st[0]],tc=st[0]==='off'?'var(--mute)':'var(--ink)';
s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${k[0]}" fill-opacity="${k[1]}" stroke="${st[0]==='off'?'var(--line)':k[2]}" stroke-width="${st[0]==='off'?1:2}"/>`;
const y0=y+h/2-(L.length-1)*9+5;L.forEach((t,i)=>{s+=`<text x="${x+w/2}" y="${y0+i*18}" text-anchor="middle" font-size="13" fill="${tc}"${i===0?' font-weight="700"':''}>${t}</text>`});
s+=`<text x="${x+w/2}" y="${y+h+17}" text-anchor="middle" font-size="12" fill="${k[2]}">${st[1]}</text>`});
s+=`<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-10-2-5)"><path d="M112 82 H130"/><path d="M258 82 H276"/><path d="M396 82 H414"/><path d="M558 82 H576"/><path d="M112 226 H130"/><path d="M258 226 H576"/><path d="M646 148 V194"/></g>`;
s+=`<text x="417" y="218" text-anchor="middle" font-size="12" fill="var(--mute)">the user's embedding: 64 numbers</text>`;
s+=`<text x="8" y="300" font-size="14" fill="var(--ink)">${ev.n[0]}</text><text x="8" y="322" font-size="14" fill="var(--ink)">${ev.n[1]}</text>`;
svg.innerHTML=s};
bs.forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.e)));draw(0)})();
</script>
</figure>

**Why the encoder cannot run at serving.** At 10ms per item, encoding 3 billion videos takes 30 million seconds. That is about 347 days, for one request (See 3.3.5). No setting or code speed-up turns 347 days into a few milliseconds. So running the encoder at serving is a design error, and the encoder runs at upload instead.

**Why store the 512 numbers.** A 64-number vector stored at upload comes from the projection of upload day. The next retrain changes the projection, so that vector no longer matches the new tower. The 512 numbers never change, because CLIP is frozen. So each retrain re-runs only the cheap projection and tower over them (See 3.3.5). That pass adds no extra work. The index rebuild must re-embed every video anyway, and the stored outputs are what it reads.

**The rule.** Compute each value as often as its inputs change (See 8.3.3). CLIP's output depends only on the video, so it is computed once, at upload. The projection and the item embedding depend on trained weights, so they are recomputed at every retrain. The user embedding depends on the request, so it is computed per request. The same question decides every caching choice: does the value go stale faster than you can refresh it (See 8.3.1)?

**What goes wrong.** Each wrong placement has a cost with a number. Running CLIP at serving would take about 347 days per request at 10ms per item. Storing only the projected 64 numbers breaks at the next retrain, 6-12 hours later. Then every video would have to go through CLIP again, because its 512 numbers were deleted.

**Same pattern elsewhere.** An online store that encodes product photos with a frozen model has the same three moments. It encodes each photo once, when the product is added, and stores the output. Its item tower retrains on the stored outputs. Each shopper's request is computed when it arrives. The generic principle is the one from 10.1.6: cache what is shared and slow-moving, and compute what is personal and fast-moving (See 10.1.6 and 8.3.1).

#### Check yourself

1. Follow "5-minute vegan pasta" through its upload at 8:00, the retrain cycle that starts at 12:00, and a request at 15:30. Which components run at each moment, and on how many videos?
2. An online store encodes every product photo with a frozen image encoder, at about 20ms per photo. The store has 300 million products, and its item tower retrains every day. Where should the encoder run, and what should the store keep?
3. Which of these change at a retrain: the stored 512 numbers from CLIP-Text, the projection's weights, the video's embedding, and its title? Say why for each.

<details><summary>Answers</summary>

1. At 8:00 the upload pipeline runs CLIP-Text and CLIP-Image on this one video, at about 10-50ms per item. It stores the two 512-number outputs. The current item tower turns them into the video's embedding, and the video joins the index. In the 12:00 cycle, the training job updates both towers. The rebuild job then re-runs the projection and the tower over the stored outputs of all 3 billion videos. CLIP does not run. At 15:30 the user tower computes one user embedding in about 5ms, and FAISS searches the index. No encoder runs.
2. At ingest, once per product. 300 million x 20ms is 6 million seconds, about 69 days of encoder time, so it cannot run per request. The store should keep the encoder outputs, not projected vectors. Each daily retrain changes the projection, so it must re-run the projection and the tower over the stored outputs.
3. The stored 512 numbers do not change, because CLIP is frozen. The title does not change: it is a content feature, fixed at upload. The projection's weights change, because the training job updates them with the tower. The 64-number embedding changes, because it is the tower's output, and the tower's weights changed.

</details>

*Source: core 8.2 (Integration at Scale: Projection to the tower dimension; The non-negotiable rule: precompute the encoder offline; Decision Record); core 3.3 (Algorithm Selection; FAISS Rebuild Frequency and Model Retraining Coupling; Recompute vs Retrain); core 6.5 (The Question That Sorts Everything; Refresh Cadence by Input); review R01 #4; weakness 03 (item content features vs item embedding).*

### 10.2.6 Costs and what to measure

**The question.** What does the encoder choice cost the system? And which measurements show that the choice worked?

The main costs are storage and switching. The stored CLIP outputs are the largest item, about 6.1 TB. Switching encoders means re-encoding all 3 billion videos, which takes days. The proof is cold-start Recall@100 split by item age. Aggregate recall is dominated by warm videos, so a cold-start gain changes it very little.

> EXAMPLE: The storage for 3 billion videos.
>
> | Store | Arithmetic | Size |
> |---|---|---|
> | CLIP outputs, float32 | 3B x 512 numbers x 4 bytes | about 6.1 TB |
> | CLIP outputs, float16 | 3B x 512 numbers x 2 bytes | about 3.1 TB |
> | item embeddings | 3B x 64 numbers x 4 bytes | 768 GB |
> | ANN index, IVF_PQ | 24 GB of codes + 12 GB of ID lists | about 36 GB |

<figure class="viz" id="viz-10-2-6-storage">
<svg viewBox="0 0 720 246" role="img" aria-label="Storage for 3 billion videos on one linear scale: CLIP outputs about 6.1 TB at float32 and 3.1 TB at float16, item embeddings 768 GB, and the IVF_PQ index about 36 GB">
<text x="8" y="20" font-size="14" font-weight="700" fill="var(--ink)">Storage for 3 billion videos, on one linear scale</text>
<g font-size="14" fill="var(--ink)"><text x="8" y="56">CLIP outputs, float32</text><text x="8" y="102">CLIP outputs, float16</text><text x="8" y="148">item embeddings</text><text x="8" y="194">ANN index, IVF_PQ</text></g>
<g font-size="12" fill="var(--mute)"><text x="8" y="73">3B x 512 x 4 bytes</text><text x="8" y="119">3B x 512 x 2 bytes</text><text x="8" y="165">3B x 64 x 4 bytes</text><text x="8" y="211">24 GB codes + 12 GB IDs</text></g>
<rect x="200" y="44" width="340" height="24" rx="3" fill="var(--c2)" fill-opacity="0.6"/>
<rect x="200" y="90" width="170" height="24" rx="3" fill="var(--c2)" fill-opacity="0.35"/>
<rect x="200" y="136" width="42.5" height="24" rx="3" fill="var(--c1)" fill-opacity="0.5"/>
<rect x="200" y="182" width="3" height="24" rx="1" fill="var(--c4)" fill-opacity="0.8"/>
<g font-size="13" fill="var(--ink)"><text x="548" y="61">6,144 GB = about 6.1 TB</text><text x="378" y="107">3,072 GB = about 3.1 TB</text><text x="250" y="153">768 GB</text><text x="211" y="199">about 36 GB</text></g>
<text x="8" y="238" font-size="14" fill="var(--ink)">At float32 the CLIP store is 8 times the item embeddings and about 170 times the index.</text>
</svg>
<figcaption>Bar length is storage size, on one linear scale. The stored CLIP outputs are the largest item. They are the cost of never running CLIP again at a retrain.</figcaption>
</figure>

The costs, one at a time:

1. **Storage.** The CLIP store is the largest item: 8 times the item embeddings and about 170 times the index. It is the cost of not re-encoding the catalog at every retrain. Float16 stores 2 bytes per number instead of 4, which halves it to about 3.1 TB.
2. **Switching encoders is a migration.** A new encoder must re-encode all 3 billion videos. Then the rebuild job must build the FAISS index on the new vectors. At 10ms per video, the encoding alone is 30 million seconds of encoder time, about 347 days for a single encoder. So the job must be spread over many machines. Even then, budget days for a switch, not hours. Treat the encoder choice as a decision with a real switching cost, not as a hyperparameter.
3. **Backfill and new uploads.** New videos are encoded on ingest, at upload. The videos already in the catalog need a one-time batch backfill job. Both must be planned.
4. **No fine-tuning of CLIP.** Fine-tuning CLIP on this system's click data has two costs. The click data is much smaller than CLIP's 400 million pairs. So fine-tuning risks destroying the text-image alignment that was the reason to choose CLIP. A fine-tuned encoder also changes its outputs. Then every retrain, every 6-12 hours, would need a full re-encode of the catalog, which is budgeted in days.

> NOTE: The storage figures count one 512-number vector per video. A video has two CLIP outputs, one for the title and one for the thumbnail. Kept separately, they take twice as much: about 12.3 TB at float32, or about 6.1 TB at float16.

**What to measure.** A claim that the encoder worked needs these numbers, measured rather than asserted:

| Measure | What it answers |
|---|---|
| cold-start Recall@100 by item age: 0-24h, 1-7d, 7d+ | the metric that should change; aggregate recall will not show it |
| time to first impression for new uploads | does content-based retrieval show new videos to users sooner? |
| catalog coverage: the share of the catalog with any impressions | does the dead tail shrink? The dead tail is the videos that nobody is shown |
| encoder latency at ingest, and total backfill cost | the cost side of the trade |

**Why split by item age.** Warm videos dominate aggregate recall, and they gain little from the encoder (See 10.2.3). So a real gain on new videos changes the aggregate very little. This is the same arithmetic as for new users (See 4.10.1). For illustration, suppose that videos under 24 hours old are 5% of the videos users engaged with in the eval set. A 10-point gain on them changes aggregate recall by 0.05 x 10 = 0.5 points. That is inside week-to-week variation, so the aggregate cannot show the gain. The 0-24h row can.

**What would change the decision.** Only measured evidence that the quality CLIP loses is concentrated on domain text. That evidence would justify a fine-tuned text branch (See 10.2.4). The decision record states the mechanism, and it gives no measured gain. So the four measurements above are what would show that the choice worked.

**The rule.** Treat the encoder as an expensive decision that is slow to change. Store its outputs, encode new uploads at ingest, backfill the catalog once, and keep the encoder frozen. Prove the choice with cold-start recall split by item age.

**What goes wrong.** Two failures, both with a number. A team reads aggregate recall after the switch to CLIP. It sees a change of about 0.5 points, as in the illustration, and calls the switch a failure. Another team fine-tunes CLIP on its click data. That puts at risk the alignment it chose CLIP for. It also forces a re-encode of all 3 billion videos at every retrain.

> KEY: The CLIP store, about 6.1 TB, is the largest item. It is the cost of never re-encoding at a retrain. Switching encoders re-encodes all 3 billion videos, so budget days. Prove the choice with cold-start Recall@100 split by item age. Aggregate recall is dominated by warm videos, so it changes very little.

**Same pattern elsewhere.** A text search system that switches its embedding model must re-embed every document. It must also rebuild its index before the new query encoder can serve. So the switch is a migration there too. The generic principle: once a catalog is stored in a model's space, changing the model means re-encoding the catalog.

#### Check yourself

1. Walk through why the CLIP store exists at all. What would each retrain have to do without it, and what does the store cost at float32 and at float16?
2. A music app encodes the cover art of 100 million songs with a frozen image encoder that outputs 512 numbers. How much storage do the outputs take at float32, and what must the app do to switch to a different encoder?
3. The team switches to CLIP. Aggregate Recall@100 then rises by 0.4 points, inside week-to-week variation. A teammate wants to roll back. What do you look at first?

<details><summary>Answers</summary>

1. The store keeps each video's 512 CLIP numbers, which never change because CLIP is frozen. Each retrain re-runs the projection and the tower over them, as part of the re-embed that the index rebuild needs anyway. A design without the store would run CLIP again on all 3 billion videos at every retrain. At 10ms each, that is 30 million seconds of encoder time. The store takes 3B x 512 x 4 bytes, about 6.1 TB, or about 3.1 TB at float16.
2. 100 million x 512 x 4 bytes = 204.8 GB, about 205 GB. A switch is a migration. The app must encode all 100 million covers with the new encoder and rebuild its index on the new vectors. It must plan both the backfill and the encoding of new songs at ingest.
3. Cold-start Recall@100 split by item age: 0-24h, 1-7d and 7d+. Warm videos dominate the aggregate and gain little from the encoder, so a real gain on new videos barely changes it. A clear rise in the 0-24h row means the switch worked where it was meant to. Then check time to first impression for new uploads, and catalog coverage.

</details>

*Source: core 8.2 (Costs to plan for; Decision Record: three questions; What to Measure); core 3.3 (Index Sizing); core 6.1 (Core Metrics: Recall@K, report by segment); core 7.2 (Continuous Improvement Cycle); review R01 #18.*

#### What to remember

- On day one a new video's ID part is untrained, so its title and thumbnail are its only specific signal. The encoder that reads them sets cold-start recall.
- BERT learned language from books and Wikipedia (768 numbers). ResNet-50 learned object classes from 1.2M ImageNet photos (2048 numbers). Each one has its own space.
- CLIP learned to match about 400M web images to their captions. It used the same contrastive setup as the retrieval two-tower model, at batch 32,768. Its text and image towers output 512 numbers each, in one shared space.
- BERT + ResNet-50 give the item tower 2816 numbers from two unrelated spaces, and only click training links them. CLIP's link comes from pretraining, so it holds from item number one.
- CLIP's advantage is concentrated on cold start and on comparing text with images. For warm videos the learned embedding dominates, and on specialized domain text a fine-tuned BERT wins.
- CLIP runs once at upload, at about 10-50ms per item, and its 512-number outputs are stored. The projection to 64 and L2 normalization retrain with the item tower every 6-12 hours. Serving never calls the encoder.
- The CLIP store is about 6.1 TB (3.1 TB at float16), against 768 GB of item embeddings and a 36 GB index. Switching encoders re-encodes all 3 billion videos, so budget days. CLIP stays frozen.
- Prove the choice with cold-start Recall@100 by item age (0-24h, 1-7d, 7d+), time to first impression and catalog coverage. Aggregate recall is dominated by warm videos, so it changes very little.
