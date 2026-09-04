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

SCOPE, deliberately: only core/ and qa/ are scanned. CLAUDE.md, trajectory.md and
weakness/ exist partly to DISCUSS defects, so they quote the forbidden strings on
purpose and would false-positive constantly. core/ and qa/ are the layers where a
claim being wrong is a claim being wrong.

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
