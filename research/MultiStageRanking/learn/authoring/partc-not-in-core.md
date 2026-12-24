# Section C: claims that core does not hold yet

The Section C pages (C1 to C3) are interview designs. Most of what they teach comes from core, and each
topic's Source line names the core module. Some claims are general practice that core does not hold
yet. Each one is marked "general practice, not yet in core" in its topic's Source line, and it is listed
here. A number in these claims is an assumption of the page's scene or an illustration, and the page
says so. No claim names what a company runs internally.

When core gains one of these claims, cite core in that topic's Source line and delete the row here.
Listed 2026-12-11.

## C1 Interview design: ads recommendation (125)

C1 was renumbered on 2026-12-12, when its Baseline branch was removed, and its Problem navigation was
reorganized the same day. On 2026-12-13 its data branch was split into Training data and labels
(C1.3) and Features (C1.4). Later that day C4 (ranking for value) was merged into C1: three topics were
added and C1.3.3 was split in two, so the topics after them moved up by one. C4's 16 rows moved here
with C1's topic numbers; a C4 row that C1 already held was kept once. On 2026-12-15 C1.5.3 and C1.5.4
were folded into C1.5.2, so the two topics after them moved up by two. On 2026-12-16 Auction and pacing
moved before Evaluation and deployment, and the six topics after the labels became the six parts of one
topic, Typical challenges and their fixes. On 2026-12-17 those six parts, Cold start and Training-serving
consistency moved into a new branch after the features, C1.5 Data challenges and their fixes, with a new
part on drift; Modeling and the branches after it moved down by one (C1.6 to C1.9). On 2026-12-22 Modeling became Rules
and models, with a new first topic, C1.6.1 Eligibility rules, so C1.6.1 to C1.6.4 moved down by one
(C1.6.2 to C1.6.5). Later that day the evaluation parts of the three models moved into C1.8 Evaluation, as
C1.8.2 Evaluating each model, and a new branch C1.9 Deployment took the old C1.8.3, in three topics;
Connections and summary became C1.10.
On 2026-12-22 and 2026-12-23 value optimization, the paced bid and the total value were added, with no
new topic or part: C1.7.2 was retitled Value optimization and the value multiplier, the seven heads
are in the four parts of C1.6.3, and the total value tree is in C1.7.1. `tree-moves.md` maps the old
numbers to the new ones.

| Topic | Claim |
|---|---|
| C1.1 | the 45-minute time plan for the session: 0-5 clarify; 5-20 one pass, end to end, through the topics marked "In every answer"; 20-38 deep dives; 38-45 evaluation, rollout and rollback |
| C1.2.1, C1.8.1 | revenue per user per day as the primary metric (core A7.8 names revenue as a business metric, not per user per day) |
| C1.2.1 | revenue per 1,000 ad impressions as a second unit of revenue |
| C1.2.1, C1.8.1 | advertisers who pay more per conversion than their bid per conversion (target CPA), or cannot spend their budget, spend less later: they lower their bids per conversion or stop their campaigns |
| C1.2.1, C1.8.1 | advertiser cost per conversion as a goal metric and as a launch metric |
| C1.2.1 | keeping the advertiser's goal (conversions, clicks, reach) apart from the billed event |
| C1.2.1 | why conversion advertisers are billed per impression: a conversion happens off the platform and is known only from the advertiser's report, and it must be attributed to one of the ads the user saw (core A1.2 has the delay of days, and A2.1 the attribution window) |
| C1.2.1 | the names CPC, target CPA, CPM and target ROAS, given once in a names note; the page itself says bid per click, bid per conversion and bid per 1,000 impressions, and writes a goal for the return on ad spend in words (core says "per click", "target CPA" and "per impression") |
| C1.2.1 | who loses money on a wrong prediction under each billed event (core A1.2 has the platform bid per impression for target CPA) |
| C1.2.1 | a click advertiser could also be billed per impression, as some platforms offer; billing per click puts the cost of a wrong pCTR on the platform |
| C1.2.1, C1.7.1, C1.7.2 | value optimization against conversion optimization (the two names): a value advertiser states the return on ad spend it asks for, the platform derives its bid per conversion as its average order value over that return, and the value per impression is that bid x pCTR x pCVR x a value multiplier (core A1.2 has pCTR x pCVR x value per conversion) |
| C1.2.2, C1.6.3.1, C1.7.2 | the value multiplier, order value / the advertiser's average order value, as the prediction target in place of the order value in dollars, so every advertiser is on one scale with an average of 1 |
| C1.2.2, C1.7.1, C1.7.4 | a quality value in the total value: the value per impression plus exchange rates in dollars times predicted user events, a credit for a long dwell and a cost for a hide; an ad whose total value is below 0 leaves the slot to an organic item |
| C1.2.2, C1.7.4 | a hide-probability term in the ad score, its exchange rate in dollars set by the platform, and its effect on the price |
| C1.2.2, C1.6.3.2, C1.7.4 | a long dwell (more than 10 seconds on the ad, assumed) as a binary target with its own head, and a credit of $0.01 per long dwell in the quality value (illustrative; core A5.4 has a binary watch label at a threshold) |
| C1.2.4, C1.2.6 | ad formats (image and short-video ads with a headline) and a spacing rule for several ad slots |
| C1.2.5 | the ad path runs in parallel with the organic feed, with its own budget of about 160ms (50 / 100 / 10ms, assumed) |
| C1.2.6, C1.4.2 | a frequency cap on every ad, applied as an eligibility rule that reads a per-user count of the ad's impressions today (core A1.2 has a cap only for reach campaigns priced per impression) |
| C1.2.6 | ads for housing, jobs and credit may not be targeted by protected attributes such as age or gender, with the rules set by each market |
| C1.2.6 | conversions reported by the advertiser when they happen off the app |
| C1.3.1, C1.7.1 | logging the auction fields (bid, bid type, eCPM, price) for auction replay, and with them every other number of the total value: the pacing ratio, each prediction, the quality value and the subsidy |
| C1.3.1 (the share also in C1.5.1.3 and C1.9.1) | the 7-day attribution window and the 60% one-day share, both assumptions of the page |
| C1.3.2 | attribution rules such as the last click, and the window length as a business choice, with a 1-day window as a campaign setting |
| C1.3.2 | the conversion label only for an ad whose conversions the platform can see (in the app, or through the advertiser's conversion tracking), whatever the ad's goal: a click advertiser with conversion tracking has conversion labels, and an ad without it has none, clicked or not |
| C1.3.2 | the value label: the order value logged with each attributed conversion, from any advertiser that reports order values, whatever it pays for, divided by the advertiser's 28-day average order value as it stood on the row's day; the rows dropped from this label (an advertiser with fewer than 50 orders, an advertiser that sends a placeholder value, a missing, zero or negative value, an unknown currency); the ratio clipped to 0.05-20 (the 28 days, the 50 orders and the range are assumed) |
| C1.3.2, C1.5.1.3 | the delay stored with each conversion, and the conversion label split by delay into a day-1 leg and a days 2-7 leg, each with its own head; a campaign with a 1-day attribution window reads the day-1 leg alone (the split point follows the assumed 60% one-day share) |
| C1.4.1 | campaign and advertiser feature groups (advertiser ID, account age, past CVR) |
| C1.4.1 | the ads version of the six feature groups: the landing page's load time and the user's past conversions with this advertiser as features; social counts; ad-quality and comment-sentiment scores of an ad; age or gender as features for housing, jobs and credit ads, which can show those ads unevenly (core A3.1 has the groups for videos) |
| C1.4.1 | a count per category fed as one number per category, or as a weighted mean of category embeddings from the table the ad's category reads (core A3.1 has the lookup of the candidate's category, and A3.4 the mean of a history) |
| C1.4.1 | social features in use: counts stored only when nonzero, keyed by user and advertiser; the advertiser's graph embedding as an advertiser feature that the ad tower reads; the dot product of the user's and the advertiser's graph embeddings in the ranker; the follow graph as an input for a new user before the first click (core A3.1 has the counts, the graph embeddings and the version rule) |
| C1.4.1 | how a graph embedding is learned: node2vec trains on random walks over the follow graph as word2vec trains on sentences; a GNN combines each account's vector with the mean of its neighbours' vectors and is trained so that real follow pairs score above random pairs (core A3.1 names node2vec and GNN; A4.3 has the frozen inductive GNN that gives new inputs a vector without a retrain) |
| C1.4.1, C1.4.2 | frequency features: times the user saw this ad in 7 days, time since the user last saw it |
| C1.4.2 | a 24-hour count kept as a list of view times per (user, ad), or as hourly buckets for large counts (core A2.1 has the pipeline and windows by event time) |
| C1.4.2 | a feature computed by a daily batch job and loaded from the offline store into the online store for serving (core A2.6 has one streaming or batch computation written to both stores) |
| C1.4.2 | the app sending events to the event log in small groups, one source of delay before the stream processor (core A2.1 has the processors' latency and late events from offline devices) |
| C1.4.2 | a recompute cut strictly before the impression time has no leak but still counts events written to the online store after the impression, so it differs from the value the ranker read (core A2.6 has point-in-time correctness; A2.1 has recomputing with other code and the retention limit) |
| C1.4.2 | an archive of raw events, a long-term copy of the event log, with its own retention limit (core A2.1 has the retention limit on raw logs and replaying the log) |
| C1.3.1 | the experiment arm logged in the impression record |
| C1.3.1 | the model artifact also holding the negative downsampling rate, the calibration map and a version per feature definition; logging raw feature values before scaling, so a retrain can compute new constants (core A2.6 has the constants and vocabularies as one versioned artifact; A8.4 the model registry) |
| C1.3.1 | the calibration map has its own version, because a refit between retrains changes it and keeps the model; the record logs the raw head outputs before calibration, so the calibrators can be refit without running the model again |
| C1.4.3.3 | a video ad sampled at 30 frames per second down to 1 per second; the temporal model trained on the ranker's labels, learning which frames matter, with a CLS token in front of the 15 frame vectors, no mask and the CLS output, run once per ad after each retrain because its output depends only on the ad and the weights (nothing per request), and kept only if it beats the mean offline and in an A/B test (core A3.5 has sampling, the mean against a temporal transformer, the storage cost and "start with the mean") |
| C1.4.3.3 | CLIP's contrastive loss run in both directions: each image over the batch's captions, and each caption over the batch's images (core A3.5 has the 400M pairs, the contrastive objective against the batch and the shared 512-number space) |
| C1.4.3.3 | a transcript for audio because CLIP has no audio encoder; music and tone lost; an audio encoder as the upgrade, kept only if it wins a test; music-only sound: an empty transcript read as a missing value, speech detection before the transcript so lyrics do not enter it, and three upgrades if a test shows the music matters (the track ID from the platform's library, genre, mood and tempo tags, an audio encoder over the spectrogram such as CLAP) |
| C1.4.3.3 | inside CLIP's two encoders: a text transformer (BPE tokens, start and EOS tokens, at most 77, causal mask, the EOS output) and a vision transformer ViT-B/32 (224 x 224 image, 49 patches of 32 x 32, position rows, a CLS token, no mask, the CLS output), each with a linear projection to 512, then scaled to length 1; each input read as one matrix, one row per token, with widths 512 for the text transformer and 768 for the ViT, and a position row in the text transformer too; a text of n tokens padded to 77 rows, kept out of the EOS row by the causal mask; 77 is the number of position rows CLIP learned, the same in every OpenAI CLIP version, and a longer limit needs new training or the position rows stretched and fine-tuned; each of the 12 blocks: self-attention (8 heads for text, 12 for the ViT) then an FFN widening each row 4 times (512 -> 2,048 -> 512; 768 -> 3,072 -> 768), a LayerNorm first and the input added back; the text block is a GPT decoder block with no cross-attention; a LayerNorm before the EOS or CLS row; no output layer over words (from the CLIP paper and its released code); tokens turned into vectors by a token table and a learned position table of 77 x 512 before the first block; in the ViT, patches turned into vectors by a linear layer (3,072 -> 768), a learned CLS row, a learned position table of 50 x 768 and a LayerNorm before the first block; each sublayer computed as x + sublayer(LayerNorm(x)); CLIP's own output projection kept at 512 x 512 for two reasons: the shared space has its own size per version (RN50: 512 -> 1,024), and a full matrix trained only for the match with images, which the elementwise LayerNorm cannot provide; ViT-B/32 named for its Base size and 32-pixel patches; ResNet as a CNN with residual connections; CLIP's larger ViT-B/16 (196 patches) and ViT-L/14 (24 blocks, 1,024 wide, 256 patches, an output of 768), also at 336 x 336 pixels (576 patches), and about 16 times the attention pairs per layer for 196 patches against 49; five ResNets from RN50 to RN50x64; 64 numbers per head (512 / 8, 768 / 12), and the text encoder kept narrower because CLIP was less sensitive to its size; the CLS row a learned row, the same for every input; CLS for "classification", from BERT and kept by ViT; the CLS row against one patch row (mostly its own patch) or the mean of the 49 rows (every patch the same weight), with the ViT paper finding CLS about as good as the mean; a CLS row in front sees only itself under a causal mask, so the text encoder takes EOS; the paper also trained ResNet image encoders (from the CLIP paper; core A3.5 has ViT-B/32, 512 per tower and the 63M text tower) |
| C1.4.3.3 | follow-ups: a changed image encoded again while older rows keep the logged vector; switching to a new encoder version (re-encode all ads, store the encoder version, recompute the training rows' content features, A/B test); content features tested on new ads; the original CLIP trained mostly on English captions, so a multilingual text encoder or translation; a description longer than 77 tokens: cut by the tokenizer, CLIP's effective length about 20 tokens (Long-CLIP), and three ways (the first part, pieces of 77 averaged, Long-CLIP with 248 position rows) |
| C1.4.3.4 | an action token joins the item's row with rows for the action type and the time since the action, end to end (64 + 4 + 4 = 72 numbers by the row-size rule of C1.4.3.1, 8 time buckets assumed); organic actions in an ad ranker's list because they show the same interests (matched through the item's CLIP vector), ad clicks are rare, and they are fresher, with the ranker's training on ad labels setting how much each counts; a learned empty vector and a 0/1 flag for a user with no actions |
| C1.4.3.4 | causal attention for a pretrained user vector (every position predicts later actions; the last position summarizes) against bidirectional attention for an encoder trained with the ranker (a pretrained vector usually causal, not always); attention pooling as one scoring network shared by every user and candidate, the same idea as the ViT's CLS row, and target attention as attention pooling with the candidate setting the weights; PinnerFormer trained on the user's positive actions over the following days (from the paper) |
| C1.4.3.4 | SIM (Alibaba, 2020): search a long history for the actions related to the candidate, then target attention over them (from the paper) |
| C1.4.3.4 | the list kept fresh by the streaming pipeline, appended in the online store within seconds and read in the ranker's batched lookup; the per-request cost of a transformer that reads the candidate (100 runs, pairs per layer growing with the square of the length; 2,500 pairs per layer once per request for 50 actions without the candidate, 250,000 with it); where an encoder can run, set by what it reads (only the ad: once per ad; only the user: at most once per request; the user and the candidate: once per candidate); the four encoders applied to a video's frames with the sides swapped (the user in place of the candidate): attention pooling once per ad after each retrain, fixing dilution and not order, with fewer parameters; target attention over frames per request in the ranker, 1,500 weights but 768,000 numbers looked up per request against 51,200 |
| C1.4.3.4 | follow-ups: the list length set by a test below the latency limit; repeats merged into one token with a count; the OOV row and the CLIP vector in a token for a new ad; clicks and hides in one list with the action-type row, keeping the order across types; frequent (and organic) actions push rare ones out of a fixed-length list, fixed by merged repeats and a separate short list or reserved positions for rare actions, kept only if it wins a test |
| C1.4.3.4 | the time row lets the encoder weight a recent action above an old one; the long history is encoded once a day because one day changes a year of actions little, so per-request encoding repeats the same work |
| C1.4.3.3, C1.4.3.4 | the projection's two reasons (it adapts the frozen 512 numbers to the ranker's labels; it keeps the input at 64 numbers); SIM's search justified by target attention cost (10,000 actions assumed x 100 candidates = 1,000,000 weights per request, 200 times a 50-action list) |
| C1.4.2, C1.5.2.1 | smoothing a new ad's rate toward the advertiser's rate (core A3.1 already allows a per-category prior) |
| C1.5.1.1 | serving passes the reserved ad slot's real position as the position feature |
| C1.5.1.1 | a count feature such as total clicks raises an ad's score through a real-time counter, so the popularity loop runs with no retrain; a rate such as CTR does not grow with exposure alone (core A2.4 says popularity features add to popularity bias) |
| C1.5.1.2 | the names of the two selection biases: sample selection bias (SSB) for conversions after a click (ESMM, Ma et al. 2018); SSB also for shown items against all candidates (ESAM, Z. Chen et al. 2020); exposure bias, and selection bias for self-chosen ratings, in the survey of J. Chen, Dong et al. (2020); missing not at random (MNAR). Core A2.2 names exposure bias |
| C1.5.1.2 | IPW for CVR assumes that unclicked impressions with the same features would convert like the clicked ones, so each clicked row can stand for 1 / pCTR impressions like it (core A1.2 has the weight and its costs) |
| C1.5.1.2 | the clip M of the IPW weight is chosen on held-out data at the real rates, by log loss (core A7.2 says to clip the weights) |
| C1.5.2.1, C1.6.2 | social-graph retrieval for ads (the advertisers the user follows, and ads clicked by the accounts the user follows) and geo-based retrieval for ads with a location (a store, a restaurant), queried with the request's city or consented precise location; core A4.7 lists graph 2-hop and geo channels for videos and calls geo useless there |
| C1.5.3.2, C1.5.4.2 | the ads example of each kind of drift, and a holiday sale as base-rate drift in the conversion rate, fixed by a refit of the calibrators (core A2.5 has the kinds, the checks and the responses) |
| C1.5.3.1 | checks that find a leak: one feature too strong (retraining without it costs far more than without any other), and training values against the values serving logged |
| C1.5.3.1 | telling leakage from overfitting: overfitting makes only the training score too good, so the gap shows offline; leakage makes the training and offline test scores agree and both too good, so the gap shows only online; with drift, the three show offline, at launch, and over the weeks after launch |
| C1.5.3.2 | choosing the retrain interval: score one fixed model on each later day; the day its loss rises clearly above the day-to-day noise is the longest safe interval, and a drift alert starts a retrain early |
| C1.5.3.2 | reading the drift checks in two steps (our own system first, then the world): input drift with stable accuracy needs no retrain; a broken label pipeline (impressions flat, label count down) looks like base-rate drift and must not be used for a refit |
| C1.5.4.1 | a conversion head trained on impressions: downsampling the non-clicks multiplies its odds by a factor that depends on the ad's CTR (51 times at 1%, 21 times at 4%, with 5% conversions per click), so no single r corrects it and it is calibrated on held-out data |
| C1.5.4.2 | which days to fit a calibrator on: validation days after the training days with the same gap as the test, only rows whose label window has closed, and never the test days |
| C1.5.4.2 | two calibrators in a row for the click head: the downsampling formula, then a Platt scaling that alone is refit when the whole level drifts |
| C1.5.4.2 | one calibrator per segment when the segments' ratios differ (new ads 1.3, old ads 0.9), Platt scaling for the segment with few rows, and AUC read on that segment alone |
| C1.6.1 | the eligibility rules for ads beyond targeting, campaign status and budget (core A1.2): ad schedules, stock, ad categories limited by the user's age or market, hiding an advertiser's ads; the two speeds of the rules; an ad shown beyond its budget when the budget is checked late |
| C1.6.1 | the frequency cap read from a count of the user's impressions of the ad today, updated as each impression is logged; a late count lets the user see the ad once more than the cap |
| C1.6.1, C1.6.2 | the targeting rules run inside the search, or in one index per large partition, because about 1% of ads are eligible and a filter applied only after the search would need a top 10,000 (core A1.3 has the three placements and their costs) |
| C1.6.2 | a value-based second retrieval source for ads, merged with the two-tower list by quota |
| C1.6.2 | positive weights for ad clicks by the time on the advertiser's page: 0.5 for a return in under 5 seconds, 1.0 for any other click (illustrative; core A2.2 has the rule, with watch time) |
| C1.6.2 | exact dot-product scores over the eligible set as a fourth placement of the targeting rules: 50,000 x 64 = 3.2 million multiply-adds, about 3ms at the illustrative 1 billion operations per second of core A4.6 |
| C1.6.2 | the names online mining (hard negatives found inside the batch) and offline mining (found by searching an index); core A4.5 has both sources without these names |
| C1.4.3.4, C1.6.2 | PinnerFormer encodes up to 256 actions from the last year, daily, and TransAct encodes the 100 most recent actions with the candidate's embedding joined to each, so TransAct cannot run in a user tower (from the papers, read 2026-12-16; core A3.4 names both, marked "check against the paper"); the trade-offs of the four encoders on the mean's three gaps (different weights for actions, a vector per candidate, the order), the four encoders as weights times the list (the mean and attention pooling 1 x 5, target attention 1 x 5 per candidate, a transformer 5 x 5 per layer), three questions for choosing one, and published examples: YouTube's retrieval model averages the watched videos (Covington et al., 2016), DLRM combines an ID list's rows by a sum (Facebook, 2019), ComiRec-SA weights the list with parameters shared by every user, in the matching stage (Alibaba and Tsinghua, KDD 2020; core A4.9 names ComiRec), BST runs a transformer over 20 behaviors including the target item, in Taobao's ranker (Alibaba, 2019) (papers read 2026-12-19) |
| C1.6.2 | a daily long-history vector read as a feature by the two-tower user tower (core A3.4 has it as a ranker feature); the session list of the user tower holds only ads because it reads the ad ID table, and organic actions can join through their CLIP vectors, kept only if they raise Recall@100 |
| C1.6.2 | a click that led to a conversion weighted 2.0 as a retrieval positive once its attribution window closes (illustrative; core A2.2 has the pattern with a like or share, and a purchase as a strong positive) |
| C1.6.2 | ads shown and not clicked, if used as negatives, kept only when the ad stayed on screen for a while, or given a lower weight (core A4.5 has them as a noisy source) |
| C1.6.2 | after hard negatives are added, T is often re-tuned slightly higher (core A4.4 and A4.5 say only that T must be re-tuned) |
| C1.6.2 | a retrain with the user tower frozen and only the ad tower updated: the ad vectors move to fit the fixed user tower, so the ads are re-embedded and the index rebuilt, and it is rarely worth it (core A8.5 has the reverse: the item tower frozen, the rebuild skipped) |
| C1.6.2 | the ad tower reads only features that change slowly (content, IDs, the ad's 7-day impressions and clicks), refreshed at each re-embedding, with minute-level counts left to the ranker; each training row reads the ad features the served vector was computed from, not their newest values (core A4.6 has recompute against retrain; C1.6.3.4 applies the same age rule to the user embedding) |
| C1.6.2 | efSearch, the number of candidates an HNSW query keeps, as HNSW's runtime setting beside IVF's nprobe; one entry ad on the top layer for every search, each ad's random top layer (about 1 in M on each next layer), the upper layers walked one ad at a time, and the bottom layer searched with a list of efSearch ads, of which the best 100 are returned, so efSearch is at least 100; M, efConstruction, m and nbits as the build settings of HNSW and PQ (core A4.6 has nlist and nprobe, and HNSW's 16 links); FAISS as the library that builds the indexes (IndexIVFFlat, IndexIVFPQ, IndexHNSWFlat), and IVF_FLAT and IVF_PQ as the names vector databases such as Milvus use (core A4.6 names FAISS and the three index types, not these) |
| C1.6.2 | the score shapes: [B, B] in-batch and [B, R] random scores from one matrix product each, [B, H] hard-negative scores from one dot product per row |
| C1.6.2 | the easy:hard ratio, tuned offline on Recall@100, then confirmed in an A/B test (core A4.5 has the offline tuning by segment) |
| C1.6.2 | the popularity source ranked within each request's eligible ads, because at about 1% eligible a global list filtered afterwards keeps about 1 ad in 100 (core A4.7 has popularity by region or category, and the hard filter on the merged pool) |
| C1.6.2 | the two-tower list filling the slots that deduplication frees: the ANN search returns 100, and the ads after its first 60 fill them (core A4.7 says a larger quota fixes the count, not the mix) |
| C1.6.2 | the popularity source ranked by a smoothed CTR instead, because an ad's clicks follow its spend (core A4.7 ranks popularity by engagement counts) |
| C1.6.2 | quotas that follow what the request has: for a user with clicks, two-tower 60, item-based 15, popularity 5, highest value 10, content-based 5, geo-based 5; for a new user's first request, two-tower 10, popularity 25, highest value 10, content-based 15, geo-based 15, the sign-up categories 25 (illustrative; core A4.7 and A4.8 have the rule, to vary the weights by what evidence exists) |
| C1.6.3.1, C1.6.3.2 | seven heads on one body: CTR, two CVR heads and two value multiplier heads (one per leg), a long-dwell head and a hide head, 3,003 of the 1,090,851 dense parameters (illustrative); a design answer names these seven, and a production ranker has more |
| C1.6.3.1 | production systems often run separate models per prediction, where the design presents one body with seven heads (core A5.2 now has when a head moves to its own model) |
| C1.6.3.1 | DHEN (Zhang et al. 2022, Meta): each layer runs several kinds of interaction module on one list of embeddings (a DCN-style cross, self-attention, convolution, linear, a DLRM dot-product module), joins their outputs, adds a shortcut and normalizes, and the layers stack; motivated by interaction models ranking differently across datasets and by deeper stacks of one module sometimes losing quality (DHEN paper Sec. 1-2); DCNv2's first gap stated as one kind of interaction |
| C1.6.3.1 | DHEN's reported results: self-attention + linear the best mix at 5 layers, DCN + linear worse than linear alone; 2, 4 and 8 layers of DLRM + linear lowered NE by 0.176%, 0.255% and 0.273% after 25B examples; 6 layers at 4.6 GFLOP lowered NE by 0.26% against 0.10% for a 16-expert MoE at 6 GFLOP, and 4.6 is about 77x the 0.06 GFLOP baseline; plain data parallel failed past 16 layers, HSDP up to 1.2x over FSDP (DHEN paper Sec. 3-4) |
| C1.6.3.1 | Wukong's layer, LN(concat(FMB, LCB) + X), has DHEN's layer shape with two fixed modules, and the two papers share authors; the Wukong paper does not test DHEN (Wukong Sec. 3.3, the author lists) |
| C1.6.3.1 | the InterFormer paper groups DCNv2, DHEN and Wukong as non-sequential models that do not capture the order of user behavior (InterFormer Sec. 2.1) |
| C1.6.3.3 | the value multiplier's log target: m is right-skewed, the model needs symmetric residuals given the features and not a normal m; order values are often close to log-normal, so MSE on log(m) is the maximum-likelihood fit, Huber limits heavier tails, and the log-normal mean is the geometric mean x exp(sigma^2 / 2) |
| C1.6.3.3 | a loss mask per head, by label, by row age and by whether the platform can see the ad's conversions, never by the ad's goal: CVR day 1 on rows at least 1 day old, CVR days 2-7 on rows at least 7 days old, both only on ads whose conversions the platform can see, clicked or not; each value multiplier head only on rows with a conversion in its leg and a value label that passed the filters; each loss averaged over its own rows |
| C1.6.3.2 | many implementations put BatchNorm before the ReLU, as the BatchNorm paper did (Ioffe and Szegedy 2015); this design keeps it after, as core A5.3 does |
| C1.6.3.2 | residual learning: a layer with a residual learns only the change to its input, f(x) = H(x) - x, and an unhelpful layer can learn f close to 0 and become the identity, so extra depth does not hurt in principle (He et al. 2016); core B1.3 holds only the gradient path |
| C1.6.3.2, C1.6.3.3, C1.6.3.4 | the value multiplier head: a clipped log target, a Huber loss, an exp output and a correction to the mean (multipliers 0.2 and 1.8 have a geometric mean of 0.6, so the correction is 1 / 0.6 = 1.67; illustrative); the task weights 67 and 100 of the two CVR heads, from the assumed 60% share of day-1 conversions, and the weight 1 of the value multiplier losses, which is assumed (core A5.4 has the log target and the Huber loss, for watch time) |
| C1.6.3.4 | the long-dwell and hide heads calibrated on held-out data at the real rate, because downsampling by click changes their rates on the kept rows; a second option weights each kept non-click by 1 / w = 99 in their losses |
| C1.6.4 | the upgrade of the ranker split into two towers, after InterFormer (Zeng et al. 2024): a user tower that reads the user's sequence features, four lists of 100 events, steered by the user's other features, once per request into one user embedding of 128 numbers, and a mixed tower that crosses the embedding with each ad's item and interaction features in a DCNv2 (core A3.4 has InterFormer only as a fusion design, marked "check against the paper"); it replaced Wukong as C1's upgrade on 2026-12-19 |
| C1.6.4 | the request's context read by both towers: by the user tower, to steer how the lists are read, and again in the mixed tower's x_0 |
| C1.6.4 | linear compression of the 32 user rows into 8, and the personalized FFN, whose 128 x 128 matrix is built from the 8 rows by one learned layer (InterFormer's appendix) or by an MLP (its main text) |
| C1.6.4 | attention pooling of the 400 events with 32 learned seeds (PMA, Lee et al. 2019), padding masked; the comparison with InterFormer and its reported gains (0.15% normalized entropy at similar compute; 0.6% topline from 2024 pilots) |
| C1.6.4 | a user DCNv2 of 2 cross layers at rank 256 over the 64 x 128 = 8,192 joined numbers, then a linear layer to 128 (illustrative) |
| C1.6.4 | the mixed tower's x_0 of 300 numbers: the user embedding in place of the user's own features, beside the ad's item and interaction features and the context (illustrative); its cross network deepened from 2 to 8 layers, so 1,362,651 parameters and 1,358,324 multiply-adds per ad, with the seven heads of C1.6.3 (illustrative); DHEN (Zhang et al. 2022) in place of DCNv2 in either tower |
| C1.6.4 | the two towers trained end to end with the ranker's loss; each row's lists logged as event IDs, about 10 bytes per event, 4,000 bytes per row; the user tower as about 93% of the work per training row |
| C1.6.4 | the user tower run once per request, beside retrieval; the work per request (about 19 million multiply-adds for the user tower, about 136 million for the mixed tower's 100 passes); the time of 8 cross layers scaled from core's profile |
| C1.6.4, C1.8.2 | the ablations of each tower (in the user tower: the tower against the mean, the PFFN against a plain FFN, 32 seeds against 1 and 8, 0 transformer layers against 1; in the mixed tower: 8 cross layers against 2, a DHEN layer against more cross layers), and the check that the served user embedding equals the one computed offline from the logged lists |
| C1.7.1 | the total value of an ad as its value per impression plus a quality value and a subsidy, computed as a tree from the paced bid and the heads; the value per impression as the sum of the two legs; one branch per advertiser goal (clicks, conversions, sales, reach) |
| C1.7.1 | a subsidy: an amount in dollars that the platform adds to an ad's total value for a goal of its own, such as a new ad's first impressions; it can change the winner, the price subtracts it, and it differs from exploration traffic, whose rows carry P(shown). This is the page's reading of the term: no public source was found for it on 2026-12-22, so confirm it with the collaborator |
| C1.7.1, C1.7.4 | the price with a quality value and a subsidy: the winner pays the runner-up's total value minus its own quality value and its own subsidy |
| C1.7.2 | a goal for the return on ad spend (target ROAS; target CPA itself is in core A1.2); why the return holds under the second price while the predictions are right; one value multiplier per leg in the value per impression; the log bias of the multiplier lowers every value advertiser's bid |
| C1.7.2, C1.8.1 | each advertiser's return on ad spend read against the return it asked for, as an advertiser metric and a launch metric, with no single return over all advertisers |
| C1.7.3 | the names pacing ratio and paced bid for bid scaling (paced bid = bid x pacing ratio); the update of the ratio by plan / spend, limited to 10% per update; the four-auction example of throttling against bid scaling; the figure's day ($1,000 budget, $2,500 of full-bid spend, hourly traffic shares, a start ratio of 0.5, spend taken as proportional to the ratio); the 8% hourly traffic share (all illustrative; core A1.2 has throttling and bid scaling) |
| C1.8.1, C1.8.2.2 | an offline check of the value multiplier: the mean predicted multiplier / the mean observed one, per advertiser segment and per decile of the prediction |
| C1.8.2.2 | each head scored on the rows that its mask keeps; the value multiplier heads also judged by the Huber loss on the log; the two legs adding up to the observed 7-day conversion rate |
| C1.8.3 | split each campaign's budget between the A/B arms by traffic share, and the $80 spend under the old model (an assumption); the direction of the bias is cited to core A7.9 |
| C1.8.3 | each arm paces its own share of the budget |
| C1.9.1 | spend-rate monitoring |
| C1.9.1 | the 1-day early pCVR alarm: an expected ratio of 1.67 from the assumed 60% one-day share |
| C1.9.1 | monitors in four groups (model, system, user negative feedback, business), with low ratings among the negative feedback where the app collects them; the share of impressions to new ads and new advertisers, and the revenue per impression of exploration slots against ordinary slots at the same position, as monitors (core A8.7 has system, model-health and latency monitors, not these two) |
| C1.9.3 | a bid multiplier entered as 10 instead of 1.0 (illustrative) |
| C1.9.3 | prices computed in shadow mode |

## C2 Interview design: short-video recommendation (4)

C2 was renumbered on 2026-12-12, when its Baseline branch was removed, and again on 2026-12-13, when it
took C1's frame; `tree-moves.md` maps the old numbers to the new ones.

| Topic | Claim |
|---|---|
| C2.1 | the 45-minute time plan for the session: 0-5 clarify; 5-20 one pass, end to end, through the topics marked "In every answer"; 20-38 deep dives; 38-45 evaluation, rollout and rollback |
| C2.2.2 | a full-screen autoplay feed has no click, so the first label becomes a skip or a short-watch threshold chosen by the product team |
| C2.4.5 | a pretrained audio encoder gives one vector per clip for music and sound (core A3.5 covers text, images and video frames) |
| C2.6.2 | the A/B engagement rate (3.2%, core A7.8) and the label rate (0.34% of impressions, core A1.2 and A5.4) are different metrics, so 3.2% is compared across arms only |

## C3 Interview design: nearby places (29)

C3 was renumbered on 2026-12-12, when its Baseline branch was removed, and again on 2026-12-13, when it
took C1's frame; `tree-moves.md` maps the old numbers to the new ones.

Core A6.8 (location-based recommendation) holds the base of this page: geohash and S2 cells, the radius,
distance in the score, place features, visit labels with consent, and coarse location. Core A7.9 holds
randomizing by geography and switchback tests. The claims below are the ones core lacks.

| Topic | Claim |
|---|---|
| C3.1 | the 45-minute time plan for the session: the clarifying questions to minute 5, one pass through the topics marked "In every answer" to minute 20, then deep dives, then evaluation and the launch; in the pass, one sentence each on closed places and location privacy |
| C3.2.1, C3.3.4 | "Going now, or planning a later visit?" as a clarifying question; planning mode uses a chosen area and time in place of the live location and "open now" |
| C3.3.1 | a cell size near the radius keeps both costs small: few cell reads, and few places read and then dropped; S2 offers cells of several sizes |
| C3.3.2 | the radius starts from a value set by the travel mode, doubles until enough eligible places pass the filters, and stops at a cap (1 km and 8 km starts, a target of 50, caps of 4 km and 32 km, assumed) |
| C3.3.2 | a place's rank within its own area, and distance divided by the start radius, as features that work in dense and sparse areas |
| C3.3.3 | travel time from a routing service is closer to what the user experiences than straight-line distance; it costs more, so it is computed only for the top few dozen places |
| C3.3.3 | the decay curve 1 / (1 + distance / 1 km) (an assumed example) |
| C3.3.4 | "open at arrival": in "now" mode a place must be open at now plus the travel time |
| C3.3.4 | hour and day features use the place's local time zone; a server-time hour shifts every hour feature |
| C3.3.4 | opening hours are a weekly schedule plus dated exceptions; unknown hours are not treated as open |
| C3.4.3 | visit detection: the phone stays within some distance of the place for a minimum time; both thresholds are tuned on visits that users confirm |
| C3.4.3 | a visit is credited to an impression of that place within a window before it (24 hours, assumed) |
| C3.4.3 | noise in visit labels: location error among tall buildings, places that share a building, people who wait next to a place |
| C3.4.3 | users who allow background location may differ from the others, so the visit head's calibration is checked per segment |
| C3.4.4 | place-table leaks: ratings, review counts or "closed" flags read from today's table |
| C3.4.4, C3.7.1 | before a launch in new markets, test on whole cities left out of training |
| C3.4.7 | three consent levels (none; precise while the app is open; background) and what each allows |
| C3.4.7 | home and work areas are sensitive: stored as coarse cells, and only for users who consent |
| C3.4.7 | one model with a "precise location off" flag, or a separate model on coarse inputs, and when each fits |
| C3.5.1 | weather as a context feature where available, with a missing flag elsewhere |
| C3.5.4 | photo vectors and review vectors are averaged per place, separately |
| C3.5.5 | signals that a place changed: owner updates, user reports, activity that falls to zero against its usual level; confirm before removing a place |
| C3.5.5 | a place that moves keeps its ID vector and history; its cell, coordinates and area features change |
| C3.5.7 | place examples of training-serving skew: km in training and miles at serving, server hour against local hour, travel time recomputed on a new road map |
| C3.6.1 | negatives from the same area: batches built from one region, or random places from the user's area |
| C3.6.2 | rows without background consent have no visit label, so they add no visit loss |
| C3.7.2 | crowding at places as a source of interference between the arms of an A/B test |
| C3.7.3 | the canary and the ramp go region by region, starting with regions that differ in density, time zone and language |
| C3.7.3 | catalog data such as opening hours needs its own rollback; a model rollback does not undo it |
