## A3.5 Text, image and video: pre-trained encoders

How are a video's title and thumbnail turned into model inputs, and which pre-trained encoder gives a new video a useful embedding? A3.4 encoded the user side: the watch history. This module turns to the item side, and to a video with no history at all. A new video's embedding is weak, because its ID part has had no training (See A4.8.2). On its first day, the system has only what the video shows: its title and its thumbnail. A pre-trained encoder turns them into numbers. This module compares three encoders: BERT, ResNet-50 and CLIP. Then it explains why this system chose CLIP for cold start, and when another product should choose differently. Then it shows how the encoder's output enters the item tower without slowing serving, and what the choice costs. The last topic adds the video itself: frames sampled over time, pooled and stored at upload.

### A3.5.1 Why content encoders matter here


**The question.** A video went up an hour ago, and nobody has watched it. What does the system know about it? And why does the choice of encoder decide how well retrieval finds its audience?

The system has only the video's own content. The ID part of its embedding has learned nothing yet. The title and the thumbnail are the only inputs that describe this video and no other. So the encoder that turns them into numbers sets what information about the video reaches the item tower. That sets cold-start recall.

> EXAMPLE: The "5-minute vegan pasta" video, which A4.8.1 also uses, an hour after upload, beside an old cooking video with 1M views. The table shows five of the inputs that the item tower reads for each.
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
2. The item tower builds the video's 64-number embedding from its inputs (See A4.3.2). The ID part has had no training, so it carries nothing about this video (See A4.8.2).
3. The category input is the same for every cooking video. The creator input is the same for all of the creator's videos. So neither one says what this particular video is.
4. The title and the thumbnail describe this video and no other. A frozen encoder turned each one into a list of numbers at upload (See A3.5.5).
5. Those lists are the main inputs that can tell the vegan pasta apart from a "2-hour BBQ tutorial" in the same category, uploaded the same morning. The encoder decides how much of that difference reaches the tower.
6. FAISS returns the new video to the users whose vectors lie near its embedding (See A4.6). So the encoder's output decides which users the new video reaches.

The figure shows the five inputs for each video. Switch between the old video and the new one.

<figure class="viz" id="viz-A3-5-1-inputs">
<div class="ctl"><button type="button" data-v="0">Old cooking video, 1M views</button><button type="button" data-v="1">New video, uploaded an hour ago</button></div>
<svg viewBox="0 0 720 346" role="img" aria-label="Five inputs of the item tower for an old video and for a new video: which inputs are trained, shared or content, and which describe only this video"></svg>
<figcaption>Each row is one input of the item tower. The right column says whether the input describes this video and no other. For the new video, only the two encoder rows do.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-5-1-inputs'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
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

**How long the content inputs matter most.** The ID part learns only at a retrain, after the video has collected clicks. The two-tower model starts to learn a new video after about 100 clicks (See A4.8.3). Until then, the title and the thumbnail are the main inputs that place the video. Then the ID part encodes the video's real audience, and the encoder matters less for it. For warm videos with long histories, the learned embedding dominates, and the choice of encoder matters much less (See A3.5.3).

**The rule.** On day one, a video's only specific signal is its content: the title and the thumbnail. The encoder turns that content into the numbers the item tower reads. So the encoder choice sets cold-start recall.

**What goes wrong.** The failure is the weak embedding of A4.8.2. A content signal that carries little leaves the new video near the average of its category. FAISS then returns it to broad cooking fans, and quick-meal vegans often do not get it. Two-tower recall for new videos is about 30-40%, against about 70% for warm users. Better content features improve that estimate from the first day.

> WEAK: These two are easy to confuse: "CLIP is the better encoder" and "CLIP fits this system's problem". The first is a preference. It names no mechanism, so nobody can check it. The second is a mechanism. BERT and ResNet-50 put the title and the thumbnail in two unrelated spaces. So any link between them must be learned from clicks. CLIP's pretraining linked text and images before any click (See A3.5.3). The test: ask what the encoder gives a video with zero interactions. Two limits belong to the same answer. For warm videos the learned embedding matters more than the encoder. On specialized domain text, a fine-tuned BERT does better.

**Same pattern elsewhere.** An online store adds a product with a title and a photo, and nobody has bought it. A news app publishes an article with a headline and a picture, and nobody has read it. In both, the item's own text and image are the only signal specific to it on day one. The generic principle: a new item has only its content as a signal until interactions arrive. So in a catalog that grows every day, the content encoder decides how well new items are retrieved.

#### Check yourself

1. Walk through what information the item tower has about "5-minute vegan pasta" one hour after upload. Which of its inputs describe this video and no other, and why does the encoder decide which users it reaches?
2. A news app publishes thousands of articles a day, each with a headline and a photo. Readers want most articles on the day they appear. Which inputs describe a new article, and what does that say about the app's choice of text and image encoders?
3. A teammate says: "We chose CLIP because it is the better encoder." What is missing from that reason?

<details><summary>Answers</summary>

1. Its ID part is untrained, so it carries nothing. The category is shared by every cooking video, and the creator by all the creator's videos. Only the title and the thumbnail describe this video. A frozen encoder turned them into numbers at upload, and the item tower builds the embedding from those numbers. FAISS returns the video to users whose vectors lie near that embedding. So the encoder's output decides which users the video reaches.
2. A new article has no reads, so its ID part is untrained. Its headline and its photo are the only inputs specific to it. Readers want most articles while they are new, so most retrieval happens while the content inputs are all there is. So the text and image encoders decide retrieval quality for most of what the app shows, and the choice deserves care.
3. It names no mechanism and no scope. The mechanism: BERT and ResNet-50 output two unrelated spaces. So the item tower must learn the link between title and thumbnail from clicks. CLIP's pretraining already linked them, so a new video's title and thumbnail are comparable from upload (See A3.5.3). The scope: the gain is for cold start. For warm videos the learned embedding dominates, and on specialized domain text a fine-tuned BERT is stronger.

</details>

*Source: core A3.5 (Why This Matters Here; When to Use Each: honest caveat); core A4.3 (Architecture); core A4.8 (Why New Items Get Weak Embeddings); core A4.8 (Cold-Start Items and Embedding Quality); core A4.8 (Cold-Start Handling); qa Q53, Q55; review R01 #17; weakness 03 (CLIP vs BERT vs ResNet).*

### A3.5.2 BERT, ResNet-50 and CLIP compared


**The question.** What did each of the three encoders learn in pretraining? And what can each one not do for this system?

Each encoder learned what its pretraining task asked of it. For these three encoders, pretraining used public data from outside this system (See A3.4.6). BERT learned language from text alone. ResNet-50 learned to name the objects in photos. CLIP learned which caption goes with which image, so its text and image outputs share one space. The same task also sets what each encoder cannot do.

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

<figure class="viz" id="viz-A3-5-2-tasks">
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

**CLIP is trained like the retrieval two-tower model.** The setup is the one that trains the retrieval two-tower model: two towers, in-batch negatives and a temperature-scaled softmax (See A4.4.2). The training method is the same. The inputs, the output sizes and the batch sizes differ, as the table shows.

| | Retrieval two-tower model | CLIP |
|---|---|---|
| Tower 1 reads | a user's features | a caption |
| Tower 2 reads | a video's features | an image |
| Output per tower | 64 numbers | 512 numbers |
| Positive pair | a user and the video the user clicked | an image and its own caption |
| Negatives of a row | the videos of the other rows in the batch | the other captions in the batch |
| Loss | InfoNCE: a softmax at temperature T | contrastive, from the InfoNCE family |
| Batch size | 128-256, a budget decision | 32,768 |

The figure shows one CLIP batch of 4 pairs, laid out like the score table of A4.4.3.

<figure class="viz" id="viz-A3-5-2-batch">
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
<text x="8" y="240" font-size="14" fill="var(--ink)">Each caption is the positive in 1 row and a negative in 3 rows, as each video is in A4.4.3.</text>
<text x="8" y="264" font-size="14" fill="var(--ink)">At CLIP's batch of 32,768, each row is one softmax over 32,768 captions:</text>
<text x="8" y="284" font-size="14" fill="var(--ink)">1 positive and 32,767 negatives.</text>
</svg>
<figcaption>The same layout as the users-and-videos table of A4.4.3, with images in place of users and captions in place of videos. Row 1 is the pasta photo's softmax: its own caption on the diagonal, and the 3 other captions as negatives.</figcaption>
</figure>

Follow row 1 through one training step:

1. CLIP-Image encodes the 4 images, and CLIP-Text encodes the 4 captions.
2. The training job scores every image against every caption. That gives a table of 4 x 4 = 16 scores.
3. Row 1 is one softmax over the 4 captions. The pasta photo's own caption is the positive, and the other 3 captions are its negatives.
4. The loss raises the positive's share and pushes every negative's share down, as in A4.4.2.

CLIP trains with a batch of 32,768. So each row is one softmax over 32,768 captions: 1 positive and 32,767 negatives. Its class count per row equals its batch size, as in the two-tower model (See A4.4.6). This system's band is 128-256. CLIP shows that in-batch negatives keep working far above that band (See A4.4.3).

**What this gives a new video.** CLIP turns a new video's title and thumbnail into two lists of 512 numbers that are already comparable. That improves the content estimate from the first day, and it decides the choice for cold start (See A3.5.3).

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

*Source: core A3.5 (The Four Encoders; Comparison); core A4.4 (Gradient Dilution: more negatives is better in theory); core A4.4 (Training); core A3.5 (Text and Image Encodings); qa Q21, Q55; review R02 #4.*

### A3.5.3 Why CLIP for cold start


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
3. The item tower receives both lists, 2816 numbers in total. Its projections reduce each part to 64 numbers (See A3.5.5). Any relation between the title part and the thumbnail part has to be learned inside the tower.
4. The tower trains on clicks. So clicks are the only source of that relation.
5. The pasta video has zero clicks. So in Design A, its title and thumbnail are linked only by what the tower learned from other videos' clicks.

Design B, step by step:

1. CLIP-Text turns the title into 512 numbers. CLIP-Image turns the thumbnail into 512 numbers.
2. Pretraining placed each caption near its own image, across about 400 million pairs. So the two lists lie in one space, aligned before any click on this platform.
3. The system can average the two lists into one content vector. It can compare the title with the thumbnail. It can also measure the similarity between the new video and an existing one. All three work from item number one, with zero interactions.
4. The pipeline keeps its three steps from A3.5.5: a frozen encoder at upload, a projection to 64 numbers and L2 normalization (See A3.5.5).

The figure shows the two designs for the pasta video. Switch between them.

<figure class="viz" id="viz-A3-5-3-spaces">
<div class="ctl"><button type="button" data-d="0">Design A: BERT + ResNet-50</button><button type="button" data-d="1">Design B: CLIP</button></div>
<svg viewBox="0 0 720 316" role="img" aria-label="Illustration of where the new video's title and thumbnail lie: in two unrelated spaces with BERT and ResNet-50, and in one shared space near similar older videos with CLIP"></svg>
<figcaption>Illustration, not computed positions: each panel is a flat picture of a space of 512 to 2048 numbers. With BERT + ResNet-50 the title and the thumbnail lie in two unrelated spaces. With CLIP they lie in one space, near each other and near a similar older video.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-5-3-spaces'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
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
2. Expecting CLIP to lift every video. For warm videos the learned embedding dominates. A team that reads aggregate recall after the switch sees little change. That is because warm videos make up most of the aggregate (See A3.5.6).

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

*Source: core A3.5 (The Core Argument: Why CLIP for Cold-Start; Comparison; When to Use Each: honest caveat; Decision Record); core A3.1 (Feature Taxonomy: text and image embeddings); core A3.5 (Text and Image Encodings); qa Q55; review R01 #17; weakness 03 (CLIP vs BERT vs ResNet).*

### A3.5.4 When to use each encoder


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
2. **Does cold start matter?** The video app gets new videos every day. It needs meaningful similarity before any interactions exist. CLIP gives that, because its space is aligned before any click (See A3.5.3).
3. **Meaning or object detail?** The video app wants semantic similarity, such as "both are cozy cooking tutorials". That is CLIP's strength. The duplicate detector asks whether two images show the same thing. That is object and visual detail, so ResNet-50 fits. Thumbnail-quality scoring is the same kind of task.
4. **Is the text specialized, with labeled data?** Legal language is specialized vocabulary, where pretraining on web captions is weak. The legal recommender has labeled in-domain data to fine-tune on. So a fine-tuned BERT fits. It also keeps fine-grained distinctions between texts that CLIP's noisy supervision blurs.

**Combining two encoders.** The fourth product shows the combined design. CLIP stays the general-purpose base for every video. A fine-tuned BERT branch is added only for the text-heavy sub-domain, here the programming tutorials. The condition is a measurement: CLIP has been measured to do worse on that sub-domain. So pay for the second encoder only after the gap is measured. A second encoder brings its own ingest latency, backfill and storage (See A3.5.6).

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

*Source: core A3.5 (When to Use Each; Decision Record: Limit; Three questions the decision has to answer; What to Measure); qa Q55.*

### A3.5.5 Integration: projection and offline precompute


**The question.** A title is a string of words, and a thumbnail is a grid of pixels. How does each one become a short list of numbers that the item tower can read? And how does the system keep an encoder that takes 10-50ms per item out of the serving path?

The item tower is the half of the two-tower retrieval model that turns a video's features into the video's embedding (See A4.3.2). It reads every input as a list of numbers.

> EXAMPLE: One video, as it arrives at upload.
>
> | Input | Raw form |
> |---|---|
> | title | "Best cooking hacks for busy parents" |
> | description | a few sentences of text |
> | thumbnail | thumbnail.jpg, a grid of pixels |

This topic first walks through the system's first design, which used BERT for text and ResNet-50 for images. Then it shows the design that shipped, which uses CLIP for both with the same three steps.

The text path has three steps:

1. **Encode.** BERT, a text encoder, reads the title and the description and outputs 768 numbers. An encoder is a large neural network trained in advance on other data. BERT was trained on books and Wikipedia (See A3.5.2).
2. **Project.** A projection turns the 768 numbers into 64. Each of the 64 outputs is a weighted sum of all 768 inputs, and the weights are learned.
3. **Normalize.** L2 normalization divides the 64 numbers by the length of the list, so the new length is 1.

The image path uses the same steps with a different encoder. ResNet-50, an image encoder trained on the ImageNet photo collection, outputs 2048 numbers per thumbnail. A projection turns them into 64 numbers, and normalization sets their length to 1.

**A projection, with tiny numbers.** Take the list [1, 2, 0, 1] and project it to 2 numbers. Each output has its own row of 4 weights:

| Output | Weights | Weighted sum | Result |
|---|---|---|---|
| 1st | 0.5, 0.5, 0.3, 0.0 | 1 x 0.5 + 2 x 0.5 + 0 x 0.3 + 1 x 0.0 | 1.5 |
| 2nd | 1.0, 0.0, 0.4, 1.0 | 1 x 1.0 + 2 x 0.0 + 0 x 0.4 + 1 x 1.0 | 2.0 |

This projection has 2 x 4 = 8 learned weights. The text projection has 64 x 768 = 49,152, and the image projection 64 x 2048 = 131,072. Training sets the weights, so the 64 outputs keep the parts of the encoder output that matter for recommending.

**L2 normalization, with the same numbers.** The length of [1.5, 2.0] is sqrt(1.5^2 + 2.0^2) = sqrt(6.25) = 2.5. Dividing each number by 2.5 gives [0.6, 0.8]. Its length is sqrt(0.36 + 0.64) = 1. Every number of the normalized vector lies between -1 and 1. That is the range A3.3.3 asks of every feature. Unit length also makes the dot product of two vectors equal to their cosine similarity (See A4.6.1).

The whole path, with its shapes:

| Step | Input | Output | Runs |
|---|---|---|---|
| BERT, frozen | title + description | 768 numbers | once, at upload; output stored |
| text projection | 768 numbers | 64 numbers | in the item tower |
| L2 normalize | 64 numbers | 64 numbers, length 1 | in the item tower |
| ResNet-50, frozen | thumbnail | 2048 numbers | once, at upload; output stored |
| image projection | 2048 numbers | 64 numbers | in the item tower |
| L2 normalize | 64 numbers | 64 numbers, length 1 | in the item tower |
| concatenate | both 64s and the other item features | one input list | in the item tower |
| item tower MLP | that list | the video's embedding | in the item tower |

<figure class="viz" id="viz-A3-5-5-pipeline">
<svg viewBox="0 0 720 262" role="img" aria-label="Text and image paths: the encoders run once at upload and their outputs are stored; projection, normalization, concatenation and the item tower MLP retrain every 6 to 12 hours">
<defs><marker id="arr-3-3-5" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<rect x="2" y="26" width="280" height="160" rx="10" fill="none" stroke="var(--mute)" stroke-dasharray="6 4"/>
<rect x="328" y="26" width="390" height="232" rx="10" fill="none" stroke="var(--c1)" stroke-dasharray="6 4"/>
<text x="6" y="18" font-size="14" fill="var(--ink)">once per video, at upload</text>
<text x="716" y="18" font-size="14" text-anchor="end" fill="var(--c1)">item tower: retrained every 6-12 hours</text>
<g stroke="var(--line)" fill="var(--soft)">
<rect x="10" y="40" width="104" height="56" rx="8"/><rect x="148" y="40" width="126" height="56" rx="8"/><rect x="340" y="40" width="96" height="56" rx="8"/><rect x="468" y="40" width="100" height="56" rx="8"/>
<rect x="10" y="116" width="104" height="56" rx="8"/><rect x="148" y="116" width="126" height="56" rx="8"/><rect x="340" y="116" width="96" height="56" rx="8"/><rect x="468" y="116" width="100" height="56" rx="8"/>
<rect x="600" y="40" width="110" height="132" rx="8"/><rect x="468" y="198" width="242" height="48" rx="8"/>
</g>
<g font-size="14" fill="var(--ink)" text-anchor="middle">
<text x="62" y="64">title +</text><text x="62" y="82">description</text><text x="211" y="64">BERT</text><text x="211" y="82" fill="var(--mute)">frozen</text>
<text x="388" y="64">projection</text><text x="388" y="82" fill="var(--mute)">learned</text><text x="518" y="64">L2</text><text x="518" y="82">normalize</text>
<text x="62" y="149">thumbnail</text><text x="211" y="140">ResNet-50</text><text x="211" y="158" fill="var(--mute)">frozen</text>
<text x="388" y="140">projection</text><text x="388" y="158" fill="var(--mute)">learned</text><text x="518" y="140">L2</text><text x="518" y="158">normalize</text>
<text x="655" y="94">concatenate</text><text x="655" y="112">with other</text><text x="655" y="130">item features</text>
<text x="589" y="218">item tower MLP</text><text x="589" y="236" fill="var(--mute)">-> the video's embedding</text>
</g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="305" y="60">768</text><text x="305" y="88" fill="var(--mute)">stored</text><text x="305" y="136">2048</text><text x="305" y="164" fill="var(--mute)">stored</text>
<text x="452" y="60">64</text><text x="452" y="136">64</text><text x="584" y="60">64</text><text x="584" y="136">64</text>
</g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-3-3-5)">
<path d="M116 68 H144"/><path d="M276 68 H336"/><path d="M438 68 H464"/><path d="M570 68 H596"/>
<path d="M116 144 H144"/><path d="M276 144 H336"/><path d="M438 144 H464"/><path d="M570 144 H596"/>
<path d="M655 174 V194"/>
</g>
</svg>
<figcaption>The encoders run once per video, at upload, and their outputs are stored. Everything inside the blue dashed frame belongs to the item tower and is retrained every 6-12 hours.</figcaption>
</figure>

**The design that shipped.** A3.5.3 rejects BERT and ResNet-50 for cold start, because their outputs lie in two unrelated spaces. It chooses CLIP, whose text and image encoders output 512 numbers each, in one shared space (See A3.5.3). The pipeline keeps every step and changes only the encoder. Its shapes:

| Step | Input | Output | Runs |
|---|---|---|---|
| CLIP-Text, frozen | the title | 512 numbers | once, at upload; output stored |
| CLIP-Image, frozen | the thumbnail | 512 numbers | once, at upload; output stored |
| projection, learned | a 512-number output | 64 numbers | in the item tower |
| L2 normalize | 64 numbers | 64 numbers, length 1 | in the item tower |
| concatenate | the projected lists and the other item features | one input list | in the item tower |
| item tower MLP | that list | the video's embedding: 64 numbers | in the item tower |

**The projection trains with the tower.** The encoder is frozen: training never changes its weights. The training job updates the projection and the item tower together, in one run, on the same clicks. So the projection's weights change at every retrain, every 6-12 hours, and the projection learns which parts of CLIP's 512 numbers matter for recommending. CLIP's output for a given video never changes.

> EXAMPLE: One video, "5-minute vegan pasta", through its first day. It is uploaded at 8:00. A retrain cycle starts at 12:00, and its new index goes live at 15:00. A user opens the app at 15:30.

The mechanism follows the video through three moments:

1. **At upload, 8:00, once.** The upload pipeline runs CLIP-Text on the title and CLIP-Image on the thumbnail, at about 10-50ms per item. It stores the two 512-number outputs with the video's other content features. Then the current item tower, with its current projection, computes the video's embedding. The video joins the index (See A4.6.6).
2. **At each retrain, every 6-12 hours.** The cycle that starts at 12:00 trains on the clicks from 6:00 to 12:00 (See A8.5.3). The training job updates both towers, the projection included. New weights move every embedding into a new space. So the rebuild job re-embeds all 3 billion videos and rebuilds the index, in about 1 hour (See A4.6.6). Re-embedding means running the new projection and tower over each video's stored outputs. CLIP does not run. The new index goes live at 15:00.
3. **At each request.** At 15:30 a user opens the app. The user tower computes the user's embedding, in about 5ms. FAISS searches the index for the nearest video embeddings. The vector-search call has a budget of 30-40ms. The call includes the request to the index servers, queueing and memory reads. The index compute itself is under 1ms (See A4.1.2). The serving path never calls CLIP. It reads the item embeddings like any other precomputed item value.

<figure class="viz" id="viz-A3-5-5-clocks">
<div class="ctl"><button type="button" data-e="0">At upload</button><button type="button" data-e="1">At each retrain</button><button type="button" data-e="2">At each request</button></div>
<svg viewBox="0 0 720 334" role="img" aria-label="Which parts of the content pipeline run at upload, at each retrain and at each request: CLIP runs only at upload, the item tower runs at upload and at each retrain, and a request runs only the user tower and the FAISS search"></svg>
<figcaption>Magenta boxes are active at this moment, blue boxes are data that is read or written, and grey boxes are idle. CLIP runs only at upload, and no request calls it.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-5-5-clocks'),svg=f.querySelector('svg'),bs=f.querySelectorAll('button');
const B=[['in',8,40,104,84,['title','thumbnail']],['enc',134,40,124,84,['CLIP-Text','CLIP-Image','frozen']],
['store',280,40,116,84,['stored outputs','512 + 512','per video']],['tower',418,40,140,84,['item tower','projection to 64,','L2 + MLP']],
['index',580,40,132,84,['ANN index','64 numbers','per video']],['req',8,198,104,56,['a request']],
['user',134,198,124,56,['user tower']],['faiss',580,198,132,56,['FAISS search']]];
const E=[
{t:'At upload: once per video',s:{in:['io','read once'],enc:['on','runs once'],store:['io','written'],tower:['on','embeds this video'],index:['io','adds this video'],req:['off','idle'],user:['off','idle'],faiss:['off','idle']},
n:['The upload pipeline runs CLIP on the title and the thumbnail, about 10-50ms per item,','and stores the outputs. The current item tower embeds this one video, and it joins the index.']},
{t:'At each retrain: every 6-12 hours',s:{in:['off','not read'],enc:['off','does not run'],store:['io','read for all 3B'],tower:['on','retrained, runs on all 3B'],index:['on','rebuilt, about 1 hour'],req:['off','idle'],user:['on','retrained'],faiss:['off','idle']},
n:['The training job updates both towers, the projection included. The rebuild re-embeds all','3 billion videos from the stored outputs and rebuilds the index. CLIP does not run.']},
{t:'At each request',s:{in:['off','not read'],enc:['off','never runs'],store:['off','not read'],tower:['off','does not run'],index:['io','read'],req:['on','arrives'],user:['on','runs, about 5ms'],faiss:['on','call: 30-40ms']},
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

> FIXED: Earlier notes said that FAISS searches the index in about 40ms. The 30-40ms is the budget for the whole vector-search call. The index compute is under 1ms, and no measurement yet shows how the rest of the call's time splits (See A4.1.2).

**Why the encoder cannot run at serving.** An encoder takes about 10-50ms per item. At 10ms per item, encoding 3 billion videos takes 30 million seconds. That is about 347 days, for one request. No setting or code speed-up turns 347 days into a few milliseconds. So the encoder runs once per video, at upload, and its output is stored. The serving path never calls the encoder.

**What to store.** Store the encoder output, the 512 numbers, not the projected 64 numbers. A 64-number vector stored at upload comes from the projection of upload day. The next retrain changes the projection, so that vector no longer matches the new tower. The 512 numbers never change, because CLIP is frozen. So each retrain re-runs only the cheap projection and tower over them. That pass adds no extra work. The index rebuild must re-embed every video anyway, and the stored outputs are what it reads.

> WEAK: These two are easy to confuse: an item's content features and its item embedding. The encoder output is a content feature. It is computed once at upload and never changes. The item embedding is the item tower's output. It changes at every retrain, because the tower's weights change. The test: ask whether the value depends on weights that training updates.

**The rule.** Text and images enter the model through three steps: a frozen encoder run once at upload, a learned projection to 64 numbers, and L2 normalization. Compute each value as often as its inputs change (See A8.3.3). CLIP's output depends only on the video, so it is computed once, at upload, and stored. The projection and the item embedding depend on trained weights, so they are recomputed at every retrain. The user embedding depends on the request, so it is computed per request. The same question decides every caching choice: does the value go stale faster than you can refresh it (See A8.3.1)?

**What goes wrong.** Each wrong placement has a cost with a number. Running the encoder at serving would take about 347 days per request at 10ms per item. Storing only the projected 64 numbers breaks at the next retrain, 6-12 hours later. Then every video would have to go through the encoder again, because its encoder output was deleted.

**Same pattern elsewhere.** An online store that encodes product photos with a frozen model has the same three moments. It encodes each photo once, when the product is added, and stores the output. Its item tower retrains on the stored outputs. Each shopper's request is computed when it arrives. The generic principle is the one from A3.4.8: cache what is shared and slow-moving, and compute what is personal and fast-moving (See A3.4.8 and A8.3.1).

#### Check yourself

1. Walk the title "Best cooking hacks for busy parents" through the text path. Give the count of numbers after each step, and say which steps run at upload and which run in every retrain.
2. An online store wants to use product photos in its item tower, and runs ResNet-50 on each photo. How many numbers come out, how many weights does a projection to 64 need, and when should the encoder run?
3. To save storage, a teammate keeps only the projected 64 numbers of each video and deletes the 768 encoder numbers. What breaks at the next retrain?
4. Follow "5-minute vegan pasta" through its upload at 8:00, the retrain cycle that starts at 12:00, and a request at 15:30. Which components run at each moment, and on how many videos?
5. An online store encodes every product photo with a frozen image encoder, at about 20ms per photo. The store has 300 million products, and its item tower retrains every day. Where should the encoder run, and what should the store keep?
6. Which of these change at a retrain: the stored 512 numbers from CLIP-Text, the projection's weights, the video's embedding, and its title? Say why for each.

<details><summary>Answers</summary>

1. BERT reads the title and the description and outputs 768 numbers. It runs once, at upload, and its output is stored. The projection turns the 768 numbers into 64, with 49,152 learned weights. L2 normalization then divides by the length, so the 64 numbers have length 1. The projection and the normalization are part of the item tower, so they run in every retrain, every 6-12 hours.
2. ResNet-50 outputs 2048 numbers. A projection to 64 numbers needs 2048 x 64 = 131,072 weights. The encoder should run once per product, when the product is added, and its 2048 numbers should be stored. At 10-50ms per photo, running it at serving is impossible. At 10ms, a catalog of 300 million products would take 3 million seconds per request.
3. The projection is part of the item tower, which retrains every 6-12 hours. The stored 64 numbers come from the old projection, so they no longer match the new one. Recomputing them needs the encoder output, which was deleted. So every video would have to go through BERT again. Keeping the frozen encoder's output lets each retrain re-run only the cheap projection and tower.
4. At 8:00 the upload pipeline runs CLIP-Text and CLIP-Image on this one video, at about 10-50ms per item. It stores the two 512-number outputs. The current item tower turns them into the video's embedding, and the video joins the index. In the 12:00 cycle, the training job updates both towers. The rebuild job then re-runs the projection and the tower over the stored outputs of all 3 billion videos. CLIP does not run. At 15:30 the user tower computes one user embedding in about 5ms, and FAISS searches the index within its 30-40ms call budget. No encoder runs.
5. At ingest, once per product. 300 million x 20ms is 6 million seconds, about 69 days of encoder time, so it cannot run per request. The store should keep the encoder outputs, not projected vectors. Each daily retrain changes the projection, so it must re-run the projection and the tower over the stored outputs.
6. The stored 512 numbers do not change, because CLIP is frozen. The title does not change: it is a content feature, fixed at upload. The projection's weights change, because the training job updates them with the tower. The 64-number embedding changes, because it is the tower's output, and the tower's weights changed.

</details>

*Source: core A3.5 (Text and Image Encodings; The Four Encoders; Integration at Scale: Projection to the tower dimension; The non-negotiable rule: precompute the encoder offline; Decision Record); core A4.6 (L2 Normalization (for embeddings); Algorithm Selection; Recompute vs Retrain); core A8.5 (FAISS Rebuild Frequency and Model Retraining Coupling); core A4.1 (What the 30-40ms is); core A8.3 (The Question That Sorts Everything; Refresh Cadence by Input); review R01 #4; weakness 03 (item content features vs item embedding).*

### A3.5.6 Costs and what to measure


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

<figure class="viz" id="viz-A3-5-6-storage">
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

**Why split by item age.** Warm videos dominate aggregate recall, and they gain little from the encoder (See A3.5.3). So a real gain on new videos changes the aggregate very little. This is the same arithmetic as for new users (See A7.3.2). For illustration, suppose that videos under 24 hours old are 5% of the videos users engaged with in the eval set. A 10-point gain on them changes aggregate recall by 0.05 x 10 = 0.5 points. That is inside week-to-week variation, so the aggregate cannot show the gain. The 0-24h row can.

**What would change the decision.** Only measured evidence that the quality CLIP loses is concentrated on domain text. That evidence would justify a fine-tuned text branch (See A3.5.4). The decision record states the mechanism, and it gives no measured gain. So the four measurements above are what would show that the choice worked.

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

*Source: core A3.5 (Costs to plan for; Decision Record: three questions; What to Measure); core A4.6 (Index Sizing); core A7.3 (Core Metrics: Recall@K, report by segment); core A9.3 (Continuous Improvement Cycle); review R01 #18.*

### A3.5.7 Video content: frames over time

**The question.** The title and the thumbnail are two inputs. The video itself is a sequence of frames, an audio track and on-screen text. How do frames over time become one stored input, and what does each extra frame cost?

> EXAMPLE: A 45-second video. Its thumbnail, the one frame the creator chose, is a close-up of the creator's face. The video itself shows a pasta recipe: chopping, boiling, plating. The spoken words name the dish. These details are an illustration.

The thumbnail says "a person". The frames say "cooking". A thumbnail can differ from the content, so frames from the whole video add signal that the thumbnail lacks.

**The pipeline, run once at upload.**

1. **The upload job samples frames.** It uses a fixed rate, one frame per N seconds, or a fixed count spread over the video.
2. **The CLIP image tower encodes each frame into 512 numbers.** Using the same image tower as for the thumbnail puts the frames in the same space as the title and the thumbnail (See A3.5.3).
3. **A pooling step turns the frames into one vector over time.** The simple choice is a mean of the frame vectors. A small temporal transformer is the learned choice. A video model that reads several frames jointly is the more expensive option. An LSTM over frame features is an older design, now considered legacy.
4. **The audio and on-screen text go to the text encoder.** A speech-to-text step turns the audio into a transcript. OCR (optical character recognition) reads the text shown on screen. Both enter the text encoder, like the title.
5. **The upload job stores the pooled vector.** The item tower projects it to 64 numbers, like the other encoder outputs (See A3.5.5).

The shapes, with 16 frames per video as an illustration:

| Step | Shape per video |
|---|---|
| Sampled frames | 16 images |
| CLIP image tower, per frame | 512 numbers |
| All frames before pooling | 16 x 512 |
| After mean pooling, stored | 512 |
| After the projection in the item tower | 64 |

**The sampling rate sets the cost.** Three rates on the 45-second example:

| Sampling | Frames for the 45-second video | What it gives |
|---|---|---|
| one frame per 60 seconds | 1 | no more than the thumbnail: every video shorter than 60 seconds gets one frame |
| a fixed count of 16 | 16 | one frame every 2.8 seconds |
| about one frame per second | 45 | the densest of the three |

Short-video systems sample about one frame per second, or a fixed count per video. This practice is not confirmed, so check it before relying on it.

Frames per video multiply the encoder cost. The figures below are illustrations, with 16 frames per video and 10-50ms per frame, the per-item encoder time:

```
new uploads   100,000 per day x 16 = 1.6 million encodings per day
              = 16,000-80,000 GPU-seconds, about 4.4-22 GPU-hours per day
backfill      3 billion x 16 = 48 billion encodings, 16 times the single-image backfill
```

At 10ms per frame, the backfill is 480 million seconds of encoder time. That is about 5,556 days for a single encoder, 16 times the 347 days of A3.5.6.

<figure class="viz" id="viz-A3-5-7-frames">
<div class="ctl"><label for="f357">Frames per video</label><input type="range" id="f357" min="0" max="5" step="1" value="3"><output id="o357"></output></div>
<svg viewBox="0 0 700 316" role="img" aria-label="Frames sampled from a 45-second video for the chosen frame count, the daily encoding cost for new uploads, the backfill, and the storage of per-frame vectors against one pooled vector"></svg>
<figcaption>Frames sampled from the 45-second example, and what that count costs across 3 billion videos. The pooled vector costs the same storage at every frame count. Per-frame vectors grow with the count.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A3-5-7-frames'),svg=f.querySelector('svg'),r=f.querySelector('#f357'),o=f.querySelector('#o357');
const F=[1,4,8,16,32,45],x0=60,x1=640,T=45,TB=3e9*512*2/1e12,sx=460/140;
const h=v=>v<10?v.toFixed(1):String(Math.round(v)),tb=v=>v<10?v.toFixed(1):String(Math.round(v)),fm=v=>v.toLocaleString('en-US');
const draw=()=>{const n=F[+r.value];o.textContent=n;const gap=T/n,lo=1e5*n*0.01/3600,hi=1e5*n*0.05/3600,per=TB*n;
let s=`<text x="8" y="20" font-size="15" fill="var(--ink)">${n} frame${n>1?'s':''} per video: ${n>1?'one frame every '+gap.toFixed(1)+' s of the 45-second video':'no more than the thumbnail'}</text>`;
s+=`<rect x="${x0}" y="34" width="${x1-x0}" height="26" rx="4" fill="var(--soft)" stroke="var(--line)"/>`;
for(let i=0;i<n;i++){const x=x0+(i+0.5)*gap/T*(x1-x0);s+=`<rect x="${x-4}" y="38" width="8" height="18" rx="2" fill="var(--c1)"/>`}
s+=`<text x="${x0}" y="76" font-size="13" fill="var(--mute)">0 s</text><text x="${x1}" y="76" text-anchor="end" font-size="13" fill="var(--mute)">45 s</text>`;
s+=`<text x="8" y="106" font-size="14" fill="var(--ink)">New uploads: 100,000 x ${n} = ${fm(1e5*n)} encodings per day, ${lo.toFixed(1)}-${h(hi)} GPU-hours per day.</text>`;
s+=`<text x="8" y="130" font-size="14" fill="var(--ink)">Backfill: 3 billion x ${n} = ${3*n} billion encodings, ${n>1?n+' times':'the same as'} the single-image backfill.</text>`;
s+=`<text x="8" y="164" font-size="14" font-weight="700" fill="var(--ink)">Storage for 3 billion videos, float16</text>`;
const row=(y,lab,v,col)=>`<text x="8" y="${y+15}" font-size="13" fill="var(--ink)">${lab}</text><rect x="150" y="${y}" width="${Math.max(2,v*sx)}" height="20" rx="3" fill="${col}" fill-opacity="0.75"/><text x="${150+Math.max(2,v*sx)+6}" y="${y+15}" font-size="13" fill="var(--ink)">${tb(v)} TB</text>`;
s+=row(176,'one pooled vector',TB,'var(--c4)')+row(206,'per-frame vectors',per,'var(--c3)');
s+=`<text x="8" y="256" font-size="13" fill="var(--ink)">Per frame: 3 billion x ${n} x 512 numbers x 2 bytes. Pooled: 3 billion x 512 x 2 bytes.</text>`;
const L=n>1?['A mean is computed at upload, so only the pooled vector is stored.','A learned temporal model needs every frame stored.']:['With one frame there is nothing to pool.','The one frame adds little beyond the thumbnail.'];
s+=L.map((t,i)=>`<text x="8" y="${280+i*22}" font-size="13" fill="var(--c2)">${t}</text>`).join('');
svg.innerHTML=s};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**What to store: the mean, or every frame.** A3.5.5 set a rule: store only what does not change at a retrain. The two pooling choices meet that rule differently.

1. **The mean pooling step runs at upload.** The frozen CLIP outputs never change, so their mean never changes either. The store keeps one 512-number vector per video, about 3.1 TB at float16 for 3 billion videos (See A3.5.6).
2. **A temporal model trained with the item tower changes at every retrain,** like the projection. So its output cannot be stored. Each retrain must run it again over the per-frame vectors, so the store must keep every frame: 3 billion x 16 x 512 x 2 bytes, about 49 TB at float16.

So start with the mean. The learned temporal model costs 16 times the storage.

**The rule.** Encode frames once at upload with the same image tower as the thumbnail, and route speech and on-screen text to the text encoder. Choose the sampling rate as a cost decision, because each frame multiplies the upload cost, the backfill and, for a learned temporal model, the storage. Start with a mean stored at upload.

**What goes wrong.**

- **One frame per 60 seconds on short videos.** Every video under 60 seconds gets one frame, no more than the thumbnail.
- **Frames without a cost plan.** 16 frames per video turn a 347-day single-encoder backfill into about 5,556 days, and 100,000 daily uploads into 1.6 million encodings.
- **A temporal model with only the pooled vectors stored.** The model has no per-frame inputs to read at the next retrain. Keeping them costs about 49 TB in place of 3.1 TB.
- **Thumbnail only.** A thumbnail that differs from the content gives the video the wrong content signal, and no other frame corrects it.

> PITFALL: Encoding frames with a different image encoder from the thumbnail's. The frames then lie in a different space, and the item tower must learn the link from clicks. The CLIP image tower keeps frames, thumbnail and title in one space.

> KEY: Frames are sampled at upload, encoded by the CLIP image tower into 512 numbers each, pooled over time and stored. Frames per video multiply the cost: 16 frames give 1.6 million encodings per day and a 48-billion-encoding backfill. Store the mean (about 3.1 TB). Per-frame vectors for a learned temporal model take about 49 TB.

**Same pattern elsewhere.** The watch history of A3.4.2 is the same problem on the user side: a variable-length list becomes one vector. Mean pooling is the cheap default there too, and a learned sequence model is the upgrade that must earn its cost. The generic principle: pool a sequence with a mean first, and measure before paying for a learned model over it.

#### Check yourself

1. Walk the 45-second example through the pipeline at 16 frames. Give the shape after each step, say what is stored, and say what the item tower reads.
2. A news-video app gets 50,000 uploads a day, and most videos are 30 seconds long. It samples one frame per 60 seconds. What does each video get, and what would 16 frames per video cost per day at 10-50ms per frame?
3. A team wants a small temporal transformer, trained with the item tower, in place of the mean. What must the store keep, why, and what does it cost for 3 billion videos at 16 frames?

<details><summary>Answers</summary>

1. The upload job samples 16 frames, one every 2.8 seconds. The CLIP image tower encodes each into 512 numbers, so 16 x 512. The mean pools them into 512 numbers, and the store keeps that vector. The speech and any on-screen text go to the text encoder. At each retrain, the item tower projects the stored 512 numbers to 64.
2. One frame per 60 seconds gives each 30-second video one frame, no more than the thumbnail. 16 frames give 50,000 x 16 = 800,000 encodings per day. At 10-50ms each, that is 8,000-40,000 GPU-seconds, about 2.2-11.1 GPU-hours per day.
3. The store must keep every frame's 512 numbers. The temporal model retrains with the item tower, so its output changes at each retrain and must be computed again from the frames. At 16 frames and float16 that is 3 billion x 16 x 512 x 2 bytes, about 49 TB, against about 3.1 TB for the pooled mean.

</details>

*Source: core A3.5 (Video Content: Frames Over Time; Integration at Scale; Costs to plan for); review R02 #47.*

#### What to remember

- On day one a new video's ID part is untrained, so its title and thumbnail are its only specific signal. The encoder that reads them sets cold-start recall.
- BERT (768 numbers, from books and Wikipedia) and ResNet-50 (2048 numbers, from 1.2M ImageNet photos) each have their own space. CLIP learned to match about 400M web images to their captions, with the retrieval two-tower model's contrastive setup at batch 32,768. Its text and image towers output 512 numbers each, in one shared space.
- BERT + ResNet-50 give the item tower 2816 numbers from two unrelated spaces, and only click training links them. CLIP's link comes from pretraining, so it holds from item number one.
- CLIP's advantage is concentrated on cold start and on comparing text with images. For warm videos the learned embedding dominates, and on specialized domain text a fine-tuned BERT wins.
- CLIP runs once at upload, at about 10-50ms per item, and its 512-number outputs are stored. The projection to 64 and L2 normalization retrain with the item tower every 6-12 hours. Serving never calls the encoder.
- The CLIP store is about 6.1 TB (3.1 TB at float16), against 768 GB of item embeddings and a 36 GB index. Switching encoders re-encodes all 3 billion videos, so budget days. CLIP stays frozen.
- Prove the choice with cold-start Recall@100 by item age (0-24h, 1-7d, 7d+), time to first impression and catalog coverage. Aggregate recall is dominated by warm videos, so it changes very little.
- Video frames are sampled at upload and encoded by the CLIP image tower, 512 numbers each. 16 frames per video give 1.6 million encodings per day and a 48-billion-encoding backfill. Store the mean, about 3.1 TB; per-frame vectors for a learned temporal model take about 49 TB.
