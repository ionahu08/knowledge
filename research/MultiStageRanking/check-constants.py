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

Usage:  python3 check-constants.py     (from the MultiStageRanking directory)
"""
import re, sys, pathlib
# A claim is stale unless a SUPERSEDED note follows within 25 lines.
RULES = [
 ("re-ranking SELECTS 50->10; it never reorders a fixed 10", r"10 -> 10|100 -> 10 reorder"),
 ("ranking forwards 50, not 10",                             r"Ranking.*100 -> 10(?![0-9])"),
 ("retrieval blend has five sources incl. item-CF",          r"TTNN \(40\)|Popularity \(30\)"),
 ("re-ranking input is the ~50 pool, not the served 10",     r"[Ii]nput:.*10 ranked items"),
 # watch-time distribution is load-bearing in 4.8 and 6.2; both power tables depend on it
 ("watch time sigma is 500s, not another value",            r"sigma\s*=\s*(?!500)[0-9]+\s*second|SD.*=\s*(?!500)[0-9]{3}\s*second"),
 ("watch-time mean is 195s in every power calculation",     r"mean\s+(?!195)[0-9]{3}s.*sigma|watch time.*mean\s+(?!195)[0-9]{3}"),
 ("A/B sample size at 80% power is ~165k (2.5%) / ~115k (3%)", r"~?50k users per variant|~?100k users per variant|~?39k users|~?67k users|~?83k users"),
 # two distinct CTR rates: 8.5% product rate, 50% post-downsampling training rate
 ("the 50% CTR positive rate must be labelled as the TRAINING-SET rate",
  r"CTR: 50% positive(?!.*TRAINING)"),
 ("unsourced claims about what named companies run internally",
  r"[Pp]roven at (YouTube|Netflix|TikTok|Google|Meta|Amazon) scale|works across Netflix"),
]
fail = False
for d in ("core", "qa"):
    for f in sorted(pathlib.Path(d).rglob("*.md")):
        lines = f.read_text().splitlines()
        for i, ln in enumerate(lines):
            if ln.lstrip().startswith(">"):            # inside a correction note
                continue
            for what, pat in RULES:
                if re.search(pat, ln):
                    window = "\n".join(lines[i:i+25])
                    # an annotated original is allowed: a correction note, or a
                    # nearby label that disambiguates the flagged term
                    if any(tok in window for tok in ("SUPERSEDED", "TRAINING-SET")):
                        continue
                    print(f"FAIL: {what}\n       {f}:{i+1}: {ln.strip()}")
                    fail = True
print("cross-file constants:", "FAIL" if fail else "OK")
sys.exit(1 if fail else 0)
