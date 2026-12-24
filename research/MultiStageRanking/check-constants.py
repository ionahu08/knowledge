#!/usr/bin/env python3
"""Cross-file constant check for the MultiStageRanking knowledge base.

The citation script in CLAUDE.md proves every question has a home in core.
It CANNOT detect that two files describe the world differently. This does.

Both defects it was built from were invisible to the citation check:
  - "re-ranking reorders the top 10" survived in qa/ after four core files
    were corrected, because nothing compares files to each other
  - core 5.1 and 5.2 used the same five example videos and disagreed about
    a creator, the selected slate, and a similarity value

Add a rule here whenever a number becomes load-bearing in more than one file.
An original preserved under an append-only rule is allowed if a SUPERSEDED
note follows it within 25 lines.

SCOPE, deliberately: only core/, qa/ and review/ are scanned. CLAUDE.md, trajectory.md
and weakness/ exist partly to DISCUSS defects, so they quote the forbidden strings on
purpose and would false-positive constantly. core/, qa/ and review/ are the layers
where a claim being wrong is a claim being wrong. review/ was added 2026-09-16: a
review file quotes the user's wrong belief inside a > blockquote, which is skipped.

A correction note inside core/ or qa/ must therefore either carry an annotation
token (SUPERSEDED, TRAINING-SET) within its window, or avoid quoting the guarded
string literally. This bit once: a status line in core/00-INDEX.md described the
reorder defect by quoting it, and tripped its own rule.

Usage:  python3 check-constants.py     (from the MultiStageRanking directory)
"""
import html, re, sys, pathlib
# A claim is stale unless a SUPERSEDED note follows within 25 lines.
RULES = [
 ("re-ranking SELECTS 50->10; it never reorders a fixed 10", r"10 -> 10|100 -> 10 reorder"),
 ("re-ranking selects, it does not reorder",                 r"[Rr]eorders? (the |a )?(fixed )?top-?10(?![0-9])"),
 # widened 2026-09-16: "Ranking: 100 candidates -> 10 ordered items" passed the old
 # pattern, which required "100 -> 10" with nothing in between
 ("ranking forwards 50, not 10",                             r"Ranking.*100 (candidates )?-> 10(?![0-9])|[Rr]ank top-?10 by score"),
 # widened 2026-12-07: qa Q1 wrote the old blend as "40 videos from TTNN + 30 popularity"
 ("retrieval blend has five sources incl. item-CF",          r"TTNN \(40\)|Popularity \(30\)|40 videos from TTNN|\+ 30 popularity"),
 ("re-ranking input is the ~50 pool, not the served 10",     r"[Ii]nput:.*10 ranked items"),
 # watch-time distribution is load-bearing in 4.8 and 6.2; both power tables depend on it
 ("watch time sigma is 500s, not another value",            r"sigma\s*=\s*(?!500)[0-9]+\s*second|SD.*=\s*(?!500)[0-9]{3}\s*second"),
 ("watch-time mean is 195s in every power calculation",     r"mean\s+(?!195)[0-9]{3}s.*sigma|watch time.*mean\s+(?!195)[0-9]{3}"),
 ("A/B sample size at 80% power is ~165k (2.5%) / ~115k (3%)", r"~?50k users per variant|~?100k users per variant|~?39k users|~?67k users|~?83k users"),
 # two distinct CTR rates: 8.5% product rate, 50% post-downsampling training rate
 ("the 50% CTR positive rate must be labelled as the TRAINING-SET rate",
  r"CTR: 50% positive(?!.*TRAINING)|50% click, [0-9]+%|50% (of all impressions )?are clicked"),
 ("unsourced claims about what named companies run internally",
  r"[Pp]roven at (YouTube|Netflix|TikTok|Google|Meta|Amazon) scale|works across Netflix|[Pp]roven in production \("),
 # --- added 2026-09-16, each from a defect found in content marked complete ---
 # the engagement head is a softmax whose largest entry is usually P(none)
 ("serving uses 1 - P(none) for engagement, never the largest softmax entry",
  r"(?<!NOT )max\(P\(engagement\)\)|max\(p_eng\)"),
 # loss weights (1.4, 4.2, 4.5, 4.7, 7.1) and serving blend weights (4.3, 4.5, 6.1) are different
 ("loss weights up-weight the rare head; 0.5/0.3/0.2 is the serving blend only",
  r"L_total\s*=\s*0\.5|0\.5\s*[x*]\s*L_|[Nn]eeds smaller weight|[Ww]eight rare signals lower"),
 ("production nprobe is 10 (core 3.3, 6.3)",                 r"nprobe\s*=?\s*100\b"),
 ("the IVF_PQ index is ~36 GB, not 25 GB (core 3.3, 6.5, 8.2)", r"IVF_PQ:?\s*~?25 ?GB|down to ~25 GB"),
 ("offline retraining is weekly, not monthly (core 2.4, 3.2, 3.3, 6.6, 7.2)",
  r"[Oo]ffline.*(\(monthly\)|[Oo]nce per month)|FAISS rebuild: Monthly"),
 ("TTNN is weak, not dead, for new users and items (core 3.5, 3.6, 6.4)",
  r"TTNN\s+user history AND item history"),
 # at 10M DAU power binds within a day; duration is set by novelty, weekday mix, D7
 ("A/B duration is not set by power at 10M DAU (core 4.3, 4.8, 6.2)",
  r"[Dd]etects (10|5)%\+ effects|MDE ~ ?2\.5% \(with 80% power"),
 ("diversity metrics are not guaranteed monotonic in alpha (core 5.2, 5.3)",
  r"forced by the formula|must be monotonic in alpha"),
 # interaction order counts features; the weight is not a factor (core 4.5)
 ("cross-network order: weights do not count as interacting factors",
  r"\(weight\) x \(feature x|THREE things multiplied"),
]
# Rules added 2026-12-07 guard core/ only. Each fixed a conflict between two core files.
# qa/ and review/ legitimately quote the old values as history (review R02 lists the
# defects it found), so scanning them would flag the record of the fix itself.
CORE_RULES = [
 # added 2026-12-23: under AdamW a task weight cancels in a head's own layers and sets its share of the shared layers
 ("a task weight sets its task's share of the shared-layer updates; under AdamW it does not scale its step (core A5.4)",
  r"[Tt]ask weight scales (one|that|a|each) (task|head)('s step|,)|how fast that head learns"),
 # added 2026-12-23: no measurement supports "without overfitting" for the 3.4x widening or the narrowing
 ("the deep network's widening and narrowing do not by themselves prevent overfitting (core A5.3)",
  r"capacity without overfitting|narrowing (limits|prevents) overfitting|[Pp]revents overfitting, forces learning"),
 # added 2026-12-23: DHEN's numbers now appear in core A5.7, the A5 page and C1
 ("DHEN: 2, 4 and 8 layers gave 0.176%, 0.255% and 0.273% NE; 6 layers at 4.6 GFLOP gave 0.26% (core A5.7)",
  r"(8|eight) (DHEN )?layers (at|of|with|took|cost|used) ~?4\.6|6 (DHEN )?layers.{0,40}0\.273|4\.6 ?GFLOP[^.;]{0,40}0\.27"),
 ("InfoNCE batch limit is memory/false negatives/cost, not gradient dilution (core 1.3, R02 #4)",
  r"Bigger Batches Stop Helping|fewer, larger steps"),
 ("two-tower limit is factorization, not missing interactions (core 4.5, R02 #7)",
  r"[Oo]nly captures user-item similarity"),
 ("TTNN-alone recall is 70% warm / 15% new; blended warm is 75% (core 3.5, 6.4)",
  r"TTNN.{0,60}(65-70%|15-20%)|(65-70%|15-20%).{0,40}TTNN"),
 ("index rebuild takes about 1 hour (core 3.3)",
  r"[Rr]ebuild.{0,60}30-60 min|30-60 min.{0,60}rebuild"),
 ("split is train Aug 1-24, gap Aug 25, validate 26-28, test 29-31 (A2.6, A2.5)",
  r"[Pp]redict Aug 28-31|[Tt]est:?\s*Aug 26-31"),
 ("content-based retrieval needs a query, not nothing (core 3.6, 6.4, R02 #13)",
  r"[Nn]othing from the user"),
 ("p99 alert fires above the 300ms budget; 280ms is the baseline (core 6.3, 6.6)",
  r"p99.{0,40}[Aa]lert.{0,20}\b280 ?ms|[Aa]lert.{0,30}p99.{0,15}(>|at|above)\s*280"),
 ("cache hit-rate alert is below 85% (core 6.5, 6.6)",
  r"[Hh]it rate.{0,40}(below|<)\s*80%"),
 ("in-memory FAISS index saves 10ms, not 2ms (core 6.3, 6.5)",
  r"(in[- ]memory|into memory).{0,60}\bsaves? ~?2 ?ms|Savings: 2 ?ms\b"),
 # the 6.3 alert table wrote the threshold as a bare "p99 latency   280ms" row
 ("p99 alert table row must read > 300ms (core 6.3)",        r"^p99 latency\s+280 ?ms\s*$"),
 ("no caching savings percentage is claimed (core 6.5, 6.6, 7.2)",
  r"208 (CPU )?hours|75% savings"),
 ("alpha 0.8 watch time is +2.6% (core 5.3)",                r"200s \(\+2\.5%\)"),
 ("novelty peaks day 2-3, decays by day 5 (core 4.8, 6.2)",  r"stabili[sz]e by day 3-5"),
 ("the ranking optimizer is AdamW (core 4.7)",               r"\bAdam recommended"),
 ("sparsity check uses dead units <5% and ~50% normal (core 4.6, 4.7)", r"80% ReLU zeros"),
 # 2026-12-07 review of the R02 changes (corrected the same day; replayed against the old sentences)
 ("slow but improving recall is T too high or lr too low, not lr too high (core 1.3)",
  r"[Ss]till improving.{0,20}slowly.{0,10}->\s*[Ll]earning rate too high"),
 ("a 1-hour rebuild does not force a 6-hour retrain floor (core 3.3, R02 #10 corrected)",
  r"(can'?t|cannot) retrain faster than 6|sets the 6-hour floor"),
 ("nprobe: latency roughly proportional, ANN recall with diminishing returns (core 3.3)",
  r"roughly linearly in both"),
 ("two-tower: rank at most 64, not 'the best' rank-64 approximation (core 3.2, 4.5)",
  r'(?<!")\bthe best rank-64 approximation'),
 # 2026-12-07 review of the section 1 learning notes. A correction note may quote the old
 # wording only directly after a double quote (or a backtick for the label), which the
 # lookbehinds allow. Each rule was replayed against the sentence it replaced.
 ("blended Recall@100 is ~65% average and 75% warm, never one 65-75 range (core 1.1, 3.5, 3.7, 6.4)",
  r'(?<!")65-75%'),
 ("the composite label threshold is watch>30s, not 30% (core 1.4, 2.4)",
  r"(?<!`)watch\s*>\s*30\s*%"),
 ("item-CF needs one watched video, so it does not work at zero interactions (core 1.1, 3.4)",
  r'(?<!")works for cold users'),
 ("the six watch-time failure modes have no frequency order (core 1.1)",
  r"ordered by how often"),
 ("the system's three diversity metrics read the set; not a claim about every metric (core 1.1, 5.1)",
  r"[Ee]very diversity metric (is|depends)"),
 # added 2026-12-07 after the wave-1 writer reports (pages 2-4); each replayed against git HEAD
 ("the rebuild adds ~1h to a ~3h cycle; it does not set the retrain limit (core 3.3)",
  r'(?<!")(This|[Tt]he) rebuild, not the training|(?<!")(can ?not|can\'t) retrain (much )?faster than every 6 hours'),
 ("the composite negative is every other row, not 'not clicked' (core 2.4, 4.4)",
  r'(?i)(?<!")negative\s*=\s*not clicked'),
 ("engagement's ~2-4% is a share of positive rows, not of the total gradient (core 1.4)",
  r'(?<!")contributes ~?2-4% of|2-4% of (the )?total gradient'),
 ("lowering a task weight fixes oscillation; a degrading task needs more weight (core 1.4)",
  r'(?<!")engagement degrades\s*(->|,)\s*conflict detected'),
 ("T = 0.07 softmax of 0.10/0.05/0.03 is [0.538, 0.264, 0.198] (core 1.3)",
  r"\[0\.539, 0\.262"),
 ("no 'sweet spot' idiom (CLAUDE.md style rules)",
  r"[Ss]weet spot"),
 ("a normalization mismatch changes results; it does not 'invalidate the entire index' (core 3.3)",
  r'(?<!")(invalidates|breaks) (the )?(whole|entire) index'),
 ("ranking drops wrong candidates but cannot recover missed ones (core 3.1, 3.3)",
  r'(?<!")([Rr]anking filters (the )?(compression artifacts|rest|edge cases)|compression artifacts get filtered|clean up the compression artifacts)'),
 ("production ANN latency is ~40ms within the 50ms budget (core 3.1, 3.3)",
  r"Result: 50ms latency"),
 ("clicks have the shortest feedback delay (~5 min), not none (core 1.1, 2.5)",
  r'(?<!")(has|with) no feedback delay'),
 ("the clickbait alarm reads watch time per click (core 2.4, R02 #6)",
  r"(CTR|[Cc]licks?) (up|rising|rise)[^.\n]{0,40}watch[ _]time (down|falls|drops|falling|went down)|[Aa]larm if watch[ _]time drops|(?<!\")roll back / down-weight"),
 ("engagement is likes, shares, rewatches (core 1.1, 2.4, 4.1)",
  r'(?<!")[Ll]ikes, comments,? (and )?gifts'),
 ("a watch>30s 1 is known at 30 s; only a 0 waits for watching to stop (core 2.5)",
  r'(?<!")[Ww]atch\s*>\s*30\s*s(econds)? (label )?is known only when watching stops'),
 ("Adam eps inside the root floors at 1e-4; it is not inert (core 1.2)",
  r'(?<!")numerically inert'),
 ("uncorrected Adam steps are 3.16x at t=1 and up to ~6.6x, not 'roughly 3x' (core 1.2)",
  r"roughly \*\*3x too large|about 3x too large"),
 ("the 0.1-10 range is for activations; gradient norms have their own range (core 1.2, 4.6)",
  r'(?<!")activations \(and therefore gradients\)'),
 ("no [[Q2]] pronunciation citation (core 1.2)",
  r"\[\[Q2\]\] \(pronunciation\)"),
 # added 2026-12-07 after the 04a and 04d writer reports; each replayed against the
 # unfixed core 3.1, 3.5, 3.6, 3.7 and outline-B before the fix
 ("retrieval's 50ms is a budget, the most the stage may take, not a p50 target (core 3.1, 6.3)",
  r'(?<!")(p50 target|p50 fits the 50ms|the p50 fits)'),
 ("the 20-200x applies to the CPU time only (core 3.1)",
  r'(?<!")Either way: 20-200x'),
 ("cold-start cell: two sources return candidates, content is thin, none knows the user (core 6.4)",
  r'(?<!")two sources (work(ing)? (at full strength|properly))'),
 ("'exploratory users' is undefined; say the exploration slice (core 3.6)",
  r'exploratory users'),
 ("a higher nprobe searches the same stored vectors, so it is no stand-in for exact search (core 3.7)",
  r'exact search,? or (with )?(nprobe raised )?(about |~)?10x|reruns? [^.\n]{0,40}with about 10x nprobe'),
 ("blend weights are per source; a new video's TTNN score improves through retrains (core 3.6)",
  r'(?<!")Gradually increase TTNN weight'),
 ("item-CF carries new users only from their first watch (core 3.5, 3.6)",
  r'\(item-CF \+ content \+ popularity carry these\)'),
 ("core 4.7 example: 9% positive, pushes 0.90 vs 0.0985, positives ~47% of the gradient",
  r'(?<!")~10 units of gradient|23 positives x 10 = 230|\(230 vs 233 units\)|pulled equally by 10%'),
 ("no unsourced 'standard' / 'most models' claims (core 1.2, 4.6; notes 02a)",
  r'(?<!")L2 for most models|Used: standard practice|Used: rare in modern systems|Used: traditional production systems|\(standard choice\)|(?<!")Proven:\*\* Standard across|(?<!")routinely used together|\(Common Misconception\)|(?<!")[Mm]ost models use L2|(?<!")standard production choice'),
 ("a schedule exists because one constant rate cannot suit the whole run (core 1.2, 4.7)",
  r'(?<!")Too low late: slow convergence'),
 ("scaling law: the same proportion per multiple, so the line is close to straight (core 8.3)",
  r'(?<!")quality against log\((resources|compute)\) is a straight line|buys a fixed quality gain|line predicts 7\.3%'),
 ("hashing into as many rows as IDs still collides (core 8.3)",
  r'each ID gets its own row|collisions disappear'),
 ("no unsourced frequency claims about practice (core 3.2, 5.1, 5.2; notes 04a, 06b)",
  r'(?<!")usually does not show up in production|(?<!")standard practice across|(?<!")The common proposal|(?<!")most often gotten wrong|(?<!")production systems run|all use it this way'),
 ("mechanisms stated literally, no metaphor or personification (core 8.2; notes 06d, 10a-10c)",
  r'(?<!")hides the effect|out of MMR.s hands|(BERT|ResNet-50) knows|ResNet-50 sees|what the item tower knows|what the encoder expects|(?<!")before (it )?know(s|ing) what|(system|tower|model|encoder|re-ranker) (already |still )?knows\b|must know which|content carries the video|can hide a shared job'),
 ("A/B watch time is per session; the argument rests on watch time and DAU (core 5.3)",
  r'does not say whether its 195 s|(?<!")the business metrics mov(ed|ing) the right way'),
 ("a similarity is not a distance (core 5.2)", r'A similarity is a distance'),
 ("the CLIP pipeline has three steps, and the content encoder ships (core 2.3, 8.2)",
  r'There are four: a frozen encoder|Only the inputs of the towers differ|three designs that go beyond|extensions go beyond the shipped system: richer user history, content'),
 ("the set-level failure is for systems that score items one at a time (core 5.1)",
  r'every system that serves a slate'),
 ("BatchNorm follows ReLU, so the example input is [0, 100, 200] (core 4.6)",
  r'(?<!")\[-50, 100, 200\]|mean 83\.3|std 102\.7|from -50 to 200|\[-1\.30, 0\.16, 1\.14\]'),
 ("CTR, watch time and engagement rate are primary user metrics; the checklist has six groups (core 4.3, 4.7)",
  r'(?<!")Monitor business metrics|\| Business metrics \| CTR|Five groups of checks|does not name calibration'),
 ("sample-size timing names the split: 48 min at 50/50, 95 min at 25% (core 4.8)",
  r'about 48 minutes, so'),
 ("page 5 review: units, NaN reach, A/B control arm, quota merge, BN per request (core 4.6, 4.7, 4.8, 6.4)",
  r'10 units per positive|2,300 units|units of gradient|every weight becomes NaN in one update|compares arms of 6, 8 and 10|with arms of 6, 8 and 10 layers|Retrieval meets the same problem when it merges scores|blend weights stop meaning the same thing|slow and can get stuck'),
 ("page 5 review: no personification or decoded words (core 4.5, 4.7; notes 05)",
  r'rewards? (videos|candidates|the video)|carried the signal|divisor (fixed at step 0 )?goes stale'),
 ("temperature: T sets where the push goes; the gradient is (p - y) / T, and a soft softmax does not shrink p - y (core 1.3, 1.4)",
  r'(?<!")-> tiny gradient|(?<!")gradient is tiny|(?<!")gradient magnitude is proportional|(?<!")much larger gradient|(?<!")the gradient is much larger|(?<!")[Gg]entle gradients|(?<!")gradients are gentle|(?<!")uniform and gradients vanish|(?<!")Prevents gradient vanishing|(?<!")large gradients for learning|(?<!")gradient sharpness|(?<!")[Ww]eak gradients inside|volume on a quiet'),
 ("temperature: the epoch counts had no source, and the low-T plateau is a near-0 loss, not overconfidence (core 1.3)",
  r'(?<!")100\+ epochs|(?<!")loss plateaus at epoch 3|(?<!")Plateau at epoch 3, no further|(?<!")it plateaus at epoch 3|[Oo]verconfident early|has become overconfident|stopped learning the hard cases'),
 ("completion rate favours short videos, so it is not length-neutral (core 2.4)",
  r'(?<!")independent of (video )?length|(?<!")is the better (satisfaction )?signal in principle'),
 ("Treatment C: engagement +18.8% and DAU -0.5% (core 4.3)",
  r'Treatment C\b[^\n]{0,80}?engagement[^0-9\n]{0,25}(?!18\.8%)\d+(?:\.\d+)?%|Treatment C\b[^\n]{0,160}?DAU[^0-9\n]{0,25}(?!0\.5%)\d+(?:\.\d+)?%'),
 ("completion example: 15 s is 50% of a 30 s video and 2.5% of a 600 s video (core 2.4)",
  r'15 ?/ ?30 ?= ?(?!50%)\d|15 ?/ ?600 ?= ?(?!2\.5%)\d'),
 ("BatchNorm follows ReLU here, so it folds into the NEXT linear layer (core 4.5, 4.6)",
  r'(?<!")(folded|foldable|merged|fold) into the (preceding|previous) (linear )?layer'),
 ("the 25x is the push toward positives, not the total gradient (core 1.4, 7.1, 7.2)",
  r'(?<!")CTR.s gradient is (about |~)?25x larger|(?<!")Ratio: 25x imbalance|2% positive rate -> tiny gradient'),
 ("no unsourced frequency or authority claims (core 4.4, 4.5, 4.6, 5.1, 5.3)",
  r'(?<!")production systems overwhelmingly|(?<!")Production-proven|(?<!")is the one people miss|(?<!")exponentially more parameters|\| Production Use \|'),
 ("engagement is one head's signal; ranking maximizes the ranking score (core 1.1, 5.1)",
  r'(?<!")maximize predicted engagement|(?<!")trade (some )?engagement for constraints|(?<!")a like, a comment,? or a gift|(?<!")Three engagement signals'),
 ("the clickbait alarm reads watch time PER CLICK, in any phrasing (core 2.4)",
  r'(CTR|[Cc]licks?) (going |goes )?(up|rising|rises)[^.\n]{0,40}watch[ _]time (goes |going )?(down|falls|drops|falling|went down)'),
 ("a watch>30s 1 is final at 30 s; P(watch>30s) <= P(click) (core 2.1, 2.5)",
  r'(?<!")[Ww]atch (label )?is known only (once|when) watching stops|(?<!")0\.10 / 0\.30 / 0\.05|0\.10 click, 0\.30 watch|0\.332 vs 0\.250|overtakes Y at 0\.250'),
 ("4 facts from 10 chunks needs each duplicate to repeat one of the other 4 (core 5.2); cross 300 vs deep 128 is a length gap (core 4.5)",
  r'(?<!")6 of 10 retrieved chunks are near-duplicates, the model gets four|(?<!")Mixes scales \(cross 300'),
 ("core 8.1: flattening keeps order; 1-2%/10x compare attention pooling; inputs 9-19; rows are pairs; 31ms is illustrative",
  r'(?<!")(mean-pooling, flattening\) lose|[Mm]ean-pooling and flattening lose|[Ff]lattening (also )?loses? temporal order)|(?<!")from previous 9 videos|Batch size: 32 ranking requests|(?<!")judges all three conditions true|(?<!")fits in latency budget|(?<!")simpler than attention(?! pooling)|(?<!")lands within 1-2% of attention(?! pooling)'),
 ("MMR: compute growth depends on implementation; greedy's gap and 'common mistake' are unsourced (core 5.2)",
  r'(?<!")also grows as the slate fills|(?<!")gap to (the )?optimal (slate )?is small|(?<!")is the common mistake'),
 ("Fig. 5 compares all-three doubling only with nF alone; 180,000 FLOP is the full-rank cross layer (core 8.3)",
  r'(?<!")beats doubling any one alone|(?<!")quality improves by a fixed amount|(?<!full-rank )(?<!full rank )DCNv2 cross layer (\(Part 4\.5\) )?is about 180,000 FLOP'),
 ("MMR uses cosine similarity; entropy in bits is a lower bound on questions (core 5.2, 5.3)",
  r'(?<!")Cosine distance in embedding space|(?<!")reads as "1\.57 yes/no questions'),
 ("shared projections apply to a new video; BERT+ResNet does not fail for lack of its own clicks (core 8.2)",
  r'(?<!")fails exactly when (you need it|it is needed)|(?<!")(from )?interaction data,? (which )?a (cold-start item|new video) (lacks|does not have)'),
 ("no source shows the embedding constants were A/B tested across systems (core 2.3)",
  r'(?<!")(survived|held up in) A/B test(s|ing) across'),
 ("item-CF table: 300M x 100 x 4 B = 120 GB, all 3B = 1.2 TB (core 3.4, 6.5)",
  r'(?<!")lands around 1-2 ?TB|about 1-2 ?TB, or about 50 ?GB'),
 ("MF trains at O(nnz x factors); it was superseded, not unscalable (core 3.4, 7.1)",
  r'(?<!")Matrix Factorization - Does Not Scale|\| Matrix factorization \| No \| Slow training'),
 ("candidate generation merges by quota, not by a combined score (core 1.1, 6.4)",
  r'(?<!")Rank by combined score or random interleaving'),
 ("engagement does not bring revenue in this system's definition (core 1.1)",
  r'(?<!")[Ee]ngagement[^.\n]{0,60}(brings|drives|direct) revenue'),
 ("no established direction for T as negatives grow (core 3.2)",
  r'(?<!")[Mm]ore negatives -> sharper softmax needed'),
 # added 2026-12-11 (R02 entry 48): the 2% engagement rate is a TRAINING-SET rate (4% of plays);
 # 2-5% is per play (a view). The old core 1.4 table put the 2-5% in the training-rate column.
 ("engagement: 2% of training rows, 2-5% of plays; not one undefined 2-5% rate (core 1.1, 1.4, 2.1)",
  r"\|\s*Engagement\s*\|\s*2-5%\s*\|"),
 # added 2026-12-11 (R02 entry 48, Phase 4 of REORG-PLAN.md): the corrections core made that day.
 # Each rule was replayed against the pre-fix notes, where it fires, and against the current
 # files, where it must not.
 ("ranker loss has no L2 term: batch total 539.874, watch term 95% (A5.4)",
  r"544\.874|94\.5%"),
 ("per-layer gradient norms: 0.01-0.1 is one model's observed range, not a rule (A5.6, B1.3)",
  r"0\.01 ?(-|to) ?0\.1 band|(healthy|should be|should sit)[^.\n]{0,40}0\.01 ?(-|to) ?0\.1"),
 ("ranker schedule runs in steps over one pass, not epochs 0-10 then decay to epoch 100 (A5.4)",
  r"epochs 0-10 +lr|[Ww]arms? up from 0 to 0\.001[^.\n]{0,40}epochs? 0 to 10|cosine to 0\.00001 by epoch 100"),
 ("ranker optimizer: AdamW on dense layers, row-wise Adagrad on embedding tables (A5.4, B1.5)",
  r"AdamW everywhere|AdamW for (the )?(whole|entire) (ranker|model)"),
 ("ranker regularization is AdamW weight decay, not an L2 term in the loss (A5.4, B1.4)",
  r"L2 ?= ?0\.001|[Ii]ncrease L2 to|[Dd]ecrease L2|batch 256 and lambda 0\.001"),
 ("a smaller deep network cuts about 30% of ranking time, not 63% (A8.2)",
  r"63% (latency|lower|faster|reduction|cut)|(latency|cut)[^.\n]{0,30}by 63%"),
 ("cutting K to 50 saves at most ~4% of a sub-1ms index compute, not 1.6% (A4.1, A8.2)",
  r"(save|saves|saving)[^.\n]{0,30}1\.6%|1\.6% of (the )?search"),
 ("about 40ms is the vector-search call budget; the index compute is under 1ms (A4.1, A4.6)",
  r"(FAISS|IVF)( search)? (searches|takes)[^.\n]{0,70}about 40 ?ms|[Tt]he search takes about 40 ?ms|search already takes about 40"),
 ("retrieval retrains every 6-12 hours, not every 6 hours (A8.5)",
  r"^(?!.*(6-12|6 to 12|news app)).*((retrieval|FAISS|index|[Oo]nline retrain|batch)[^.\n]{0,40}[Ee]very 6 hours|[Ee]very 6 hours[^.\n]{0,40}(retrain|rebuild))"),
 ("diversity A/B: DAU +0.5% alone shows no significance; the ship needs watch time at p < 0.05 (A6.5)",
  r"shows no harm to retention|DAU did not fall, so"),
 ("clickbait positives are not filtered out by the ranking stage (A2.2)",
  r"filters out (low-quality|clickbait)"),
 ("watch label rate is 30% of training rows, not of impressions (A5.2)",
  r"30% of impressions"),
 ("position click rates are relative (1.0 / 0.6 / 0.2), not 50% and 10% (A2.4)",
  r"position 1 rate, 50%|50% against 10%"),
 ("blend A/B: Treatment A does not ship as tested, CTR -3.5% breaches the 3% guardrail (A5.5)",
  r"\bA ships\b|this trade is accepted because"),
 ("this system uses no pos_weight; inverse-frequency task weights (A5.4)",
  r"trains with BCE and pos_weight"),
 ("position bias is in the offline labels, not left out of them; two fixes (A2.4, A7.11, R02 entry 36)",
  r"offline leaves position out"),
 ("no LTR loss optimizes nDCG itself; LTR was not rejected for needing one metric (A5.2, found in Phase 5)",
  r"[Dd]irectly optimi[sz]es? (the )?ranking (metric|objective)|optimi[sz]es? the ranking objective[^.\n]{0,40}directly|LTR assumes single ranking metric"),
]
# learn/md callouts that quote an old or wrong claim on purpose. Other callouts (KEY,
# EXAMPLE, WHY, NOTE) teach, so their lines are checked like prose.
SKIP_KINDS = ("FIXED", "PITFALL", "WEAK")


def static_pages():
    """Pages of the notes kept as HTML with no md source (A1 since 2026-12-11). They hold the
    taught text, so they are scanned like learn/md."""
    md = {f.name[:2] for f in pathlib.Path("learn/md").glob("[AB][0-9]*.md")}
    return [f for f in sorted(pathlib.Path("learn/html").glob("[ABC][0-9]-*.html")) if f.name[:2] not in md]


def html_lines(text):
    """The text of a static page, one block per line. The callouts that quote an old or wrong
    claim on purpose (SKIP_KINDS) are dropped, as in learn/md."""
    m = re.search(r'<main class="doc">(.*)</main>', text, flags=re.S)
    t = m.group(1) if m else text
    t = re.sub(r'<aside class="co co-(fixed|pitfall|weak)">.*?</aside>', "", t, flags=re.S)
    t = re.sub(r"</(p|li|h[1-4]|tr|div|figcaption|summary|pre|aside|text)>|<br\s*/?>", "\n", t)
    return html.unescape(re.sub(r"<[^>]+>", "", t)).splitlines()


def quoted(d, lines):
    """Indexes of lines no rule should judge. In core/, qa/ and review/ that is every '>'
    line: a correction note, or a wrong belief quoted from the user. In learn/md every
    callout starts with '>', and most of them teach, so only the kinds in SKIP_KINDS are
    skipped. Before 2026-12-07 every '>' line in learn/md was skipped, which hid all
    callouts and EXAMPLE tables (91 lines on the section 1 page) from every rule."""
    skip, kind = set(), None
    if d == "learn/html":      # html_lines() already dropped the quoting callouts
        return skip
    for i, ln in enumerate(lines):
        s = ln.lstrip()
        if not s.startswith(">"):
            kind = None
            continue
        m = re.match(r">\s*([A-Z]+):", s)
        if m:
            kind = m.group(1)
        if d != "learn/md" or kind in SKIP_KINDS:
            skip.add(i)
    return skip
# Some claims span two lines and no single-line regex can see them. A CONTEXT rule
# fires only when BOTH patterns appear within the same window, in either direction.
# Added after two single-line attempts failed to catch "Ranking ... -> Returns top-10"
# written across a pipeline diagram in 7.2: a regex guards the sentences you have
# seen, not the claim.
CONTEXT_RULES = [
 ("ranking forwards ~50 to re-ranking, not 10",
  r"^\s*Ranking\b", r"[Rr]eturns? top-?10(?![0-9])"),
]

fail = False
# learn/authoring outlines guide the page writers, so a stale claim there reappears in a
# page. Their FIXED(...) markers quote the old claim on purpose, so those lines are skipped.
SCAN = (("core", "*.md"), ("qa", "*.md"), ("review", "*.md"), ("learn/md", "*.md"),
        ("learn/authoring/new-outline", "[AB][0-9].md"),   # the outline the notes follow since 2026-12-11
        ("learn/html", None))                              # pages kept as HTML with no md source
FIXNOTE = re.compile(r"\((Fixed|Clarified|Aligned|Revised) 20\d\d-\d\d-\d\d|^\s*\*(Fixed|Aligned|Clarified) 20\d\d-")
for d, glob in SCAN:   # learn/md and the outlines are derived from core, so they get CORE_RULES too
    files = static_pages() if d == "learn/html" else \
        pathlib.Path(d).glob(glob) if d.startswith("learn/authoring") else pathlib.Path(d).rglob(glob)
    for f in sorted(files):
        lines = html_lines(f.read_text()) if d == "learn/html" else f.read_text().splitlines()
        skip = quoted(d, lines)
        if d.startswith("learn/authoring"):
            skip |= {i for i, ln in enumerate(lines) if "FIXED(" in ln}
        # a dated correction note in core quotes the old claim on purpose (added 2026-12-11)
        # a hard-wrapped note continues on the next line, so that line is skipped too
        for i, ln in enumerate(lines):
            m = FIXNOTE.search(ln)
            if m:
                skip.add(i)
                if ")" not in ln[m.start():] and i + 1 < len(lines):
                    skip.add(i + 1)
        for i, ln in enumerate(lines):
            if i in skip:                              # a correction note or a quoted wrong claim
                continue
            for what, pat in RULES + (CORE_RULES if d in ("core", "learn/md", "learn/html") or d.startswith("learn/authoring") else []):
                if re.search(pat, ln):
                    window = "\n".join(lines[i:i+25])
                    # an annotated original is allowed: a correction note, or a
                    # nearby label that disambiguates the flagged term
                    if any(tok in window for tok in ("SUPERSEDED", "TRAINING-SET")):
                        continue
                    if "training-set" in ln.lower():           # labelled on the same line
                        continue
                    print(f"FAIL: {what}\n       {f}:{i+1}: {ln.strip()}")
                    fail = True
        for what, anchor, claim in CONTEXT_RULES:
            for i, ln in enumerate(lines):
                if i in skip or not re.search(anchor, ln):
                    continue
                lo, hi = max(0, i - 3), i + 8
                window = "\n".join(lines[lo:hi])
                if any(tok in window for tok in ("SUPERSEDED", "TRAINING-SET")):
                    continue
                for j in range(lo, hi):
                    if j < len(lines) and re.search(claim, lines[j]) and j not in skip:
                        print(f"FAIL: {what}\n       {f}:{j+1}: {lines[j].strip()}")
                        fail = True
                        break
print("cross-file constants:", "FAIL" if fail else "OK")
sys.exit(1 if fail else 0)
