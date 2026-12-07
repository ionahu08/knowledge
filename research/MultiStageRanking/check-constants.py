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
import re, sys, pathlib
# A claim is stale unless a SUPERSEDED note follows within 25 lines.
RULES = [
 ("re-ranking SELECTS 50->10; it never reorders a fixed 10", r"10 -> 10|100 -> 10 reorder"),
 ("re-ranking selects, it does not reorder",                 r"[Rr]eorders? (the |a )?(fixed )?top-?10(?![0-9])"),
 # widened 2026-09-16: "Ranking: 100 candidates -> 10 ordered items" passed the old
 # pattern, which required "100 -> 10" with nothing in between
 ("ranking forwards 50, not 10",                             r"Ranking.*100 (candidates )?-> 10(?![0-9])|[Rr]ank top-?10 by score"),
 ("retrieval blend has five sources incl. item-CF",          r"TTNN \(40\)|Popularity \(30\)"),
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
 ("InfoNCE batch limit is memory/false negatives/cost, not gradient dilution (core 1.3, R02 #4)",
  r"Bigger Batches Stop Helping|fewer, larger steps"),
 ("two-tower limit is factorization, not missing interactions (core 4.5, R02 #7)",
  r"[Oo]nly captures user-item similarity"),
 ("TTNN-alone recall is 70% warm / 15% new; blended warm is 75% (core 3.5, 6.4)",
  r"TTNN.{0,60}(65-70%|15-20%)|(65-70%|15-20%).{0,40}TTNN"),
 ("index rebuild takes about 1 hour (core 3.3)",
  r"[Rr]ebuild.{0,60}30-60 min|30-60 min.{0,60}rebuild"),
 ("split is train Aug 1-25, validate 26-28, test 29-31 (core 2.5, 2.6)",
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
]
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
for d in ("core", "qa", "review", "learn/md"):   # learn/md is derived from core, so it gets CORE_RULES too
    for f in sorted(pathlib.Path(d).rglob("*.md")):
        lines = f.read_text().splitlines()
        for i, ln in enumerate(lines):
            if ln.lstrip().startswith(">"):            # inside a correction note
                continue
            for what, pat in RULES + (CORE_RULES if d in ("core", "learn/md") else []):
                if re.search(pat, ln):
                    window = "\n".join(lines[i:i+25])
                    # an annotated original is allowed: a correction note, or a
                    # nearby label that disambiguates the flagged term
                    if any(tok in window for tok in ("SUPERSEDED", "TRAINING-SET")):
                        continue
                    print(f"FAIL: {what}\n       {f}:{i+1}: {ln.strip()}")
                    fail = True
        for what, anchor, claim in CONTEXT_RULES:
            for i, ln in enumerate(lines):
                if ln.lstrip().startswith(">") or not re.search(anchor, ln):
                    continue
                lo, hi = max(0, i - 3), i + 8
                window = "\n".join(lines[lo:hi])
                if any(tok in window for tok in ("SUPERSEDED", "TRAINING-SET")):
                    continue
                for j in range(lo, hi):
                    if j < len(lines) and re.search(claim, lines[j]) and not lines[j].lstrip().startswith(">"):
                        print(f"FAIL: {what}\n       {f}:{j+1}: {lines[j].strip()}")
                        fail = True
                        break
print("cross-file constants:", "FAIL" if fail else "OK")
sys.exit(1 if fail else 0)
