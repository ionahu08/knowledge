import glob, re, sys
M = "/Users/ionahu/knowledge/research/MultiStageRanking/core"
def line(mod, n):
    f = glob.glob(f"{M}/section-*/{mod}-*.md")[0]
    return open(f).read().split("\n")[n-1]
edits = {
 ("3.7",49): [("(Parts 3.6, 6.4)", "(A4.8 and A4.7)"), ("(Part 1.3)", "(A4.4 and A4.5)")],
 ("3.7",64): [("(Parts 3.5, 6.4)", "(A4.7 and A7.3)")],
 ("3.7",127): [("(Parts 3.5, 3.6)", "(A4.7 and A4.8)")],
 ("4.4",85): [("(Parts 4.5, 4.6)", "(A5.3)")],
 ("4.5",292): [("**Part 7.1's objection, stated precisely.** Part 7.1 says", "**The objection in A5.3 (Ranking Stage: Why DCNv2 Over Wide & Deep?), stated precisely.** That section says")],
 ("4.6",302): [("rate per head (Part 6.1)", "rate per head (A7.5 and A7.6)"), ("loss weight (Part 1.4)", "loss weight (A5.4)"), ("(Parts 4.5, 4.7)", "(A5.5 and A2.3)")],
 ("4.7",268): [("(Part 1.2, 2.11)", "(B1.5)")],
 ("4.7",276): [("(Part 1.2, 2.11)", "(B1.5)")],
 ("4.7",282): [("contradicts Part 1.2, 2.11.", "contradicts B1.5.")],
}
out = []
for (mod, n), subs in edits.items():
    l = line(mod, n)
    for a, b in subs:
        assert l.count(a) == 1, (mod, n, a)
        l = l.replace(a, b)
    assert not re.search(r"Parts? \d\.\d", l), (mod, n, l)
    out.append(f"EDITLINE {mod}:{n} => {l}")
print("\n".join(out))
