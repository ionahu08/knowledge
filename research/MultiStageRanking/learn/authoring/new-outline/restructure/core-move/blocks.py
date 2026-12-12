"""Phase 3 helper: list the headed blocks of each old core file.
Block level per file: h2 if the file has 3+ h2 headings outside code fences, else h3.
Writes skel/<module>.txt: one line per block: <start line> <length> <heading or (preamble)>, for agents to annotate."""
import pathlib, re
M = pathlib.Path.home() / "knowledge/research/MultiStageRanking/core"
OUT = pathlib.Path(__file__).parent / "skel"; OUT.mkdir(exist_ok=True)

def headings(lines):
    fence = False; hs = []
    for i, l in enumerate(lines, 1):
        if l.lstrip().startswith("```"): fence = not fence; continue
        if fence: continue
        m = re.match(r"^(#{1,6}) (.*)$", l)
        if m: hs.append((i, len(m.group(1)), m.group(2).strip()))
    return hs

def blocks(path):
    lines = path.read_text().split("\n")
    hs = headings(lines)
    lvl = 2 if sum(1 for h in hs if h[1] == 2) >= 3 else 3
    first = hs[0][0] if hs and hs[0][0] <= 2 else None      # the file title line
    starts = [(1, "(preamble)")] + [(i, t) for i, l, t in hs if l <= lvl and i != first]
    if len(starts) > 1 and starts[1][0] == 1: starts = starts[1:]
    out = []
    for k, (s, t) in enumerate(starts):
        e = starts[k + 1][0] - 1 if k + 1 < len(starts) else len(lines)
        out.append((s, e, t))
    return lvl, out

if __name__ == "__main__":
    total = 0
    for p in sorted(M.glob("section-*/*.md")):
        mod = p.name.split("-")[0]
        lvl, bl = blocks(p)
        total += len(bl)
        with open(OUT / f"{mod}.txt", "w") as f:
            f.write(f"# {p.relative_to(M)}  (block level h{lvl})\n")
            for s, e, t in bl: f.write(f"{s} {e - s + 1} {t}\n")
    print("blocks:", total)
