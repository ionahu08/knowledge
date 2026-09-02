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
                    if "SUPERSEDED" in window:          # annotated original, allowed
                        continue
                    print(f"FAIL: {what}\n       {f}:{i+1}: {ln.strip()}")
                    fail = True
print("cross-file constants:", "FAIL" if fail else "OK")
sys.exit(1 if fail else 0)
