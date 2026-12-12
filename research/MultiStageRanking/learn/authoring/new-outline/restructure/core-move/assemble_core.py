"""Phase 3: cut old core files by assign/*.txt and assemble one new core file per new module.
Usage: python3 assemble_core.py OUTDIR      (OUTDIR gets A1-problem/A1.1-....md etc., blockmap.json, MAPPING.md)
Checks: every line of every old file lands in exactly one block; targets exist in the outline;
DROP blocks hold only headings, rules and blank lines; non-heading lines before == after (multiset)."""
import pathlib, re, json, sys, collections, os
C = pathlib.Path(__file__).parent
M = pathlib.Path.home() / "knowledge/research/MultiStageRanking"
OL = M / "learn/authoring/new-outline"
OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
SECDIR = {"A1": "A1-problem", "A2": "A2-data-labels", "A3": "A3-features", "A4": "A4-retrieval", "A5": "A5-ranking",
          "A6": "A6-reranking", "A7": "A7-evaluation", "A8": "A8-deployment", "A9": "A9-system",
          "B1": "B1-training", "B2": "B2-statistics"}
ORDER = list(SECDIR)

# ---- outline: sections, modules, topics ----
secs, mods, topics = {}, {}, set()
for code in ORDER:
    text = (OL / f"{code}.md").read_text()
    m = re.search(r"^# (\S+) (.*)$", text, re.M); secs[code] = m.group(2).strip()
    for mm in re.finditer(r"^## (\S+) (.*?)\s*(?:\[[^\]]*\])?\s*\n(?:> (.*)\n)?", text, re.M):
        mods[mm.group(1)] = (mm.group(2).strip(), (mm.group(3) or "").strip())
    topics |= set(re.findall(r"^### (\S+) ", text, re.M))
def slug(t): return "-".join(re.sub(r"[^a-z0-9 ]", "", t.lower()).split()[:6])

# ---- read assignments ----
errors = []
oldfiles = {}
blocks = []   # dict(old, path, start, end, heading, target, cut)
for f in sorted(pathlib.Path(os.environ.get("ASSIGN", C / "assign")).glob("*.txt"), key=lambda p: [int(x) for x in p.stem.split(".")]):
    lines = open(f).read().rstrip("\n").split("\n")
    rel = lines[0][2:].split("  ")[0].strip()
    path = pathlib.Path(os.environ.get("CORESRC", M / "core")) / rel; src = path.read_text().split("\n")
    old = f.stem; oldfiles[old] = (rel, src)
    entries = []
    for l in lines[1:]:
        if not l.strip(): continue
        if "=>" not in l: errors.append((old, "no target", l)); continue
        left, tgt = l.rsplit("=>", 1); tgt = tgt.strip(); left = left.strip()
        m = re.match(r"^(\d+) CUT (.*)$", left)
        if m: entries.append((int(m.group(1)), m.group(2).strip(), tgt, True)); continue
        m = re.match(r"^(\d+) (\d+) (.*)$", left)
        if not m: errors.append((old, "bad line", l)); continue
        entries.append((int(m.group(1)), m.group(3).strip(), tgt, False))
    starts = [e[0] for e in entries]
    if starts != sorted(starts) or len(set(starts)) != len(starts): errors.append((old, "line numbers not increasing", starts))
    if starts[0] != 1: errors.append((old, "first block does not start at line 1", starts[0]))
    n = len(src)
    while n > 0 and not src[n - 1].strip(): n -= 1
    for k, (s, h, t, cut) in enumerate(entries):
        e = entries[k + 1][0] - 1 if k + 1 < len(entries) else n
        if t != "DROP" and t not in topics and t not in mods: errors.append((old, "unknown target", t, h))
        blocks.append(dict(old=old, rel=rel, start=s, end=e, heading=h, target=t, cut=cut))

HEAD = re.compile(r"^(#{1,6}) (.*)$")
def body_lines(b):
    return oldfiles[b["old"]][1][b["start"] - 1:b["end"]]
def is_heading_only(ls):
    fence = False
    for l in ls:
        if l.lstrip().startswith("```"): return False
        if l.strip() in ("", "---") or HEAD.match(l): continue
        return False
    return True
for b in blocks:
    if b["target"] == "DROP" and not is_heading_only(body_lines(b)): errors.append((b["old"], "DROP block has content", b["start"], b["heading"]))

if errors:
    for e in errors: print("ERROR", e)
    sys.exit(1)

# ---- block level per old file (same rule as blocks.py) ----
def file_level(src):
    fence = False; h2 = 0
    for l in src:
        if l.lstrip().startswith("```"): fence = not fence; continue
        if not fence and l.startswith("## "): h2 += 1
    return 2 if h2 >= 3 else 3
def clean_heading(t):
    t = t.strip().strip("*").strip()
    t = re.sub(r"^Part \d+:\s*", "", t)
    t = re.sub(r"^\d+(\.\d+)*\.?\s+", "", t)
    return t.strip("*").strip()

def render(b):
    src = oldfiles[b["old"]][1]; lvl = file_level(src)
    ls = list(body_lines(b)); out = []; fence = False; first = True
    for i, l in enumerate(ls):
        if l.lstrip().startswith("```"): fence = not fence; out.append(l); first = False; continue
        m = HEAD.match(l) if not fence else None
        if m and first and not b["cut"] and b["heading"] != "(preamble)":
            out.append("## " + clean_heading(m.group(2))); first = False; continue
        if m and first and b["cut"]:
            out.append("## " + clean_heading(b["heading"])); first = False; continue
        if first and b["cut"]:
            out.append("## " + clean_heading(b["heading"])); out.append("")
        first = False if l.strip() else first
        if m:
            if b["heading"] == "(preamble)" and len(m.group(1)) <= lvl: continue   # old file title
            newlvl = max(3, len(m.group(1)) - (lvl - 2))
            out.append("#" * newlvl + " " + m.group(2)); continue
        out.append(l)
    while out and not out[-1].strip(): out.pop()
    while out and not out[0].strip(): out.pop(0)
    return out

# ---- shared footnotes: a section cut into pieces in different modules keeps its citations in every piece ----
skel = {}
for f in (C / "skel").glob("*.txt"):
    skel[f.stem] = [int(l.split()[0]) for l in open(f).read().split("\n")[1:] if l.strip()]
sections = collections.defaultdict(list)
for b in blocks:
    if b["target"] == "DROP": continue
    b["orig"] = max(x for x in skel[b["old"]] if x <= b["start"])
    sections[(b["old"], b["orig"])].append(b)
shared = {}
for (old, orig), bs in sections.items():
    if len({".".join(x["target"].split(".")[:2]) for x in bs}) < 2: continue
    notes = [l for x in bs for l in body_lines(x) if l.startswith("*Consolidates")]
    if not notes: continue
    cites = "; ".join(re.sub(r"^\*Consolidates:?\s*", "", n).rstrip("*").strip() for n in notes)
    oldhead = next((x["heading"] for x in bs if x["start"] == orig), bs[0]["heading"])
    for x in bs:
        if not any(l.startswith("*Consolidates") for l in body_lines(x)):
            shared[id(x)] = f'*Consolidates (shared by all parts of the old core {old} section "{clean_heading(oldhead)}"): {cites}*'

# ---- group into new modules ----
def tkey(t):
    parts = t.split(".")
    return int(parts[2]) if len(parts) == 3 else -1
modorder = {old: i for i, old in enumerate(oldfiles)}
bymod = collections.defaultdict(list)
for b in blocks:
    if b["target"] == "DROP": continue
    mod = ".".join(b["target"].split(".")[:2])
    bymod[mod].append(b)
blockmap, files = [], {}
for mod in sorted(bymod, key=lambda x: (ORDER.index(x.split(".")[0]), int(x.split(".")[1]))):
    bl = sorted(bymod[mod], key=lambda b: (tkey(b["target"]), modorder[b["old"]], b["start"]))
    title, q = mods[mod]
    sec = mod.split(".")[0]
    rel = f"{SECDIR[sec]}/{mod}-{slug(title)}.md"
    olds = []
    for b in bl:
        if b["old"] not in olds: olds.append(b["old"])
    out = [f"# {mod} {title}", ""] + ([f"> {q}", ""] if q else [])
    out += [f"*Moved 2026-12-11 from old core {', '.join(olds)} (REORG-PLAN.md Phase 3). MAPPING.md lists where every old block went.*", ""]
    for b in bl:
        r = render(b)
        if not r: continue
        if id(b) in shared: r = r + ["", shared[id(b)]]
        newhead = r[0][3:] if r[0].startswith("## ") else "(module introduction)"
        out += r + [""]
        blockmap.append(dict(old=b["old"], start=b["start"], end=b["end"], old_heading=b["heading"], target=b["target"], new_module=mod, new_file=rel, new_heading=newhead))
    files[rel] = "\n".join(out).rstrip("\n") + "\n"
for b in blocks:
    if b["target"] == "DROP": blockmap.append(dict(old=b["old"], start=b["start"], end=b["end"], old_heading=b["heading"], target="DROP", new_module=None, new_file=None, new_heading=None))

for rel, txt in files.items():
    p = OUT / rel; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(txt)
json.dump(blockmap, open(OUT / "blockmap.json", "w"), indent=1)

# ---- no-loss check: non-heading, non-blank lines as a multiset ----
def content(lines):
    fence = False; c = collections.Counter()
    for l in lines:
        if l.lstrip().startswith("```"): fence = not fence; c[l] += 1; continue
        if not fence and HEAD.match(l): continue
        if l.strip() in ("", "---"): continue
        c[l] += 1
    return c
before = collections.Counter()
for rel, src in oldfiles.values(): before += content(src)
after = collections.Counter()
for txt in files.values(): after += content(txt.split("\n"))
moved_note = sum(1 for _ in files)   # one "Moved ..." line per file, and one "> question" line
extra = after - before; missing = before - after
extra = {k: v for k, v in extra.items() if not k.startswith("*Moved 2026-12-11") and not k.startswith("> ") and not k.startswith("*Consolidates (shared by")}
print("shared footnotes added:", len(shared))
print("old files:", len(oldfiles), " blocks:", len(blocks), " cuts:", sum(b["cut"] for b in blocks), " drops:", sum(b["target"] == "DROP" for b in blocks))
print("new files:", len(files), " modules in outline:", len(mods), " modules with no core:", [m for m in mods if m not in bymod])
print("content lines before:", sum(before.values()), " missing after:", sum(missing.values()), " extra after:", sum(extra.values()))
for k in list(missing)[:10]: print("  MISSING", repr(k[:100]))
for k in list(extra)[:10]: print("  EXTRA", repr(k[:100]))
