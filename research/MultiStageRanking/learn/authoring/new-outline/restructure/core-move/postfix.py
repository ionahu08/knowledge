"""Fix references the reference matcher could not see (old section-2 subsection numbers, 'above'/'below').
Each replacement must match exactly once in its file. Run on NEW/ after assembly."""
import pathlib, sys
NEW = pathlib.Path(__file__).parent / "NEW"
FIX = [
 ("A2-data-labels/A2.2-*.md", "as 4.5 item 1 and core 1.1 (now A1.3) state", "as item 1 of Defining Positives and Explicit Negatives (below) and core 1.1 (now A1.3) state"),
 ("A3-features/A3.3-*.md", "(Key principle, in 3.3 above)", "(Key principle, above)"),
 ("A2-data-labels/A2.4-*.md", "is estimated: 5.7.", "is estimated: Estimating Position Propensities, below."),
 ("A2-data-labels/A2.4-*.md", "At the illustrative rates of 5.2 (1.0", "At the illustrative rates of Position Bias, above (1.0"),
 ("A3-features/A3.2-*.md", 'reserved "unknown" row (3.4, above) or hashing (below)', 'reserved "unknown" row (Missing Feature Values, A3.3) or hashing (below)'),
 ("A3-features/A3.2-*.md", "Missing Feature Values (3.4, above) says", "Missing Feature Values (A3.3) says"),
 ("A3-features/A3.2-*.md", "| Hashing (3.5, above) |", "| Hashing (above) |"),
 ("A3-features/A3.1-*.md", "per-user real-time counters (2.5, above)", "per-user real-time counters (Real-Time Counters, below)"),
 ("A3-features/A3.1-*.md", 'has the user watched this creator" (2.6, above)', 'has the user watched this creator" (User x Item Features, below)'),
 ("A3-features/A3.1-*.md", "Account features are among the few inputs a new user has (2.6, above)", "Account features are among the few inputs a new user has (Account Features, below)"),
 ("A7-evaluation/A7.5-*.md", "## Connection to `pos_weight` (Part 4.7)", "## Connection to `pos_weight` (A2.3)"),
 ("A8-deployment/A8.5-*.md", "while the strategy below and Parts 2.5, 3.3 and 7.2 give 6-12 hours", "while the strategy below and the other places that state the cadence (A8.5, A9.1) give 6-12 hours"),
 ("B1-training/B1.2-*.md", "0 for x < 0 (dead units, 2.1) |", "0 for x < 0 (dead units, above) |"),
 ("B1-training/B1.5-*.md", "256, 2.5), an unseen row", "256, B1.6), an unseen row"),
]
rf = pathlib.Path(__file__).parent / "relfix.txt"
if rf.exists():
    for l in open(rf):
        l = l.rstrip("\n")
        if not l.strip() or l.startswith("#"): continue
        f, old, new = l.split("\t")
        FIX.append((f, old, new))
bad = 0
for pat, old, new in FIX:
    fs = list(NEW.glob(pat)); assert len(fs) == 1, pat
    t = fs[0].read_text()
    if t.count(old) != 1: print("NOT FOUND ONCE:", pat, old[:60], t.count(old)); bad += 1; continue
    fs[0].write_text(t.replace(old, new))
print("postfix applied:", len(FIX) - bad, "of", len(FIX))
if bad: sys.exit(1)
