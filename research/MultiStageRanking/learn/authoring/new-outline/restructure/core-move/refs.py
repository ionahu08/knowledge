"""Phase 3 pass 2: find cross-references in old core, resolve the certain ones, list the rest.
Needs blockmap.json from a test assembly (python3 assemble_core.py T; pass T as argv[1]).
  python3 refs.py T scan      -> refs/auto.json, refs/flagged.txt (with context and candidates)
  python3 refs.py T apply OUT -> copy of old core with every reference rewritten, in OUT/core/...
Flagged refs are resolved in refs/resolved/*.txt, lines: <id> => <replacement text>"""
import pathlib, re, json, sys, collections, shutil
C = pathlib.Path(__file__).parent
M = pathlib.Path.home() / "knowledge/research/MultiStageRanking"
T = pathlib.Path(sys.argv[1]); mode = sys.argv[2]
bm = json.load(open(T / "blockmap.json"))
files = {p.name.split("-")[0]: p for p in (M / "core").glob("section-*/*.md")}

# old file -> list of (start, end, new_module, heading)
spans = collections.defaultdict(list)
for b in bm: spans[b["old"]].append((b["start"], b["end"], b["new_module"], b["old_heading"]))
def where(old, line):
    for s, e, m, h in spans[old]:
        if s <= line <= e: return m, h
    return None, None
def module_dest(old):
    c = collections.Counter()
    for s, e, m, h in spans[old]:
        if m: c[m] += e - s + 1
    return c

# internal subsection numbering: file N.p has '### p.k Title' headings
internal = {}
for old, p in files.items():
    internal[old] = {}
    for i, l in enumerate(p.read_text().split("\n"), 1):
        m = re.match(r"^#{2,4} \**(\d+\.\d+)\.?\**\s+(.*)$", l)
        if m: internal[old][m.group(1)] = (i, m.group(2).strip("* "))

PAT = re.compile(r"\b(?P<kw>Parts|Part|core|Section)\s+(?P<a>\d\.\d+|\d\b)(?:\s*(?:-|to|and)\s*(?P<b>\d\.\d+))?"
                 r"|\((?P<bare>\d\.\d+)(?P<item> item \d+)?\)|(?P<see>[Ss]ee) (?P<sa>\d\.\d+)\b")
refs = []
for old, p in sorted(files.items(), key=lambda kv: [int(x) for x in kv[0].split(".")]):
    fence = False
    for i, l in enumerate(p.read_text().split("\n"), 1):
        if l.lstrip().startswith("```"): fence = not fence
        for m in PAT.finditer(l):
            own_mod, own_head = where(old, i)
            nums = [x for x in (m.group("a"), m.group("b"), m.group("bare"), m.group("sa")) if x]
            kw = m.group("kw") or ("bare" if m.group("bare") else "see")
            r = dict(id=f"{old}:{i}:{m.start()}", old=old, line=i, col=m.start(), text=m.group(0), kw=kw, nums=nums,
                     own=own_mod, ctx=l.strip()[:260])
            # decide
            reasons, dests = [], []
            for n in nums:
                if kw == "Section" or "." not in n: reasons.append("section-level"); continue
                if n in internal.get(old, {}) and kw in ("Part", "Parts", "bare", "see"):
                    reasons.append(f"internal subsection {n} of {old} exists ({internal[old][n][1][:40]})")
                if n not in files: reasons.append(f"no old module {n}"); continue
                d = module_dest(n)
                if len(d) == 0: reasons.append(f"{n} has no destination"); continue
                if len(d) > 1: reasons.append(f"{n} split: " + ", ".join(f"{k} ({v} lines)" for k, v in d.most_common()))
                dests.append(d.most_common(1)[0][0])
            if kw == "bare" or kw == "see": reasons.append("bare number")
            r["reasons"] = reasons; r["auto"] = None if reasons else dests
            if own_mod is None or re.match(r"^#+ \**Part \d+:", l): r["reasons"] = []; r["auto"] = "KEEP"
            refs.append(r)

def render(r, dests):
    uniq = []
    for d in dests:
        if d not in uniq: uniq.append(d)
    t = " and ".join(uniq)
    if r["kw"] == "bare": return "(" + t + (re.search(r" item \d+", r["text"]).group(0) if " item " in r["text"] else "") + ")"
    if r["kw"] == "see": return r["text"].split(" ")[0] + " " + t
    return t

if mode == "scan":
    (C / "refs").mkdir(exist_ok=True)
    auto = {r["id"]: ("KEEP" if r["auto"] == "KEEP" else render(r, r["auto"])) for r in refs if r["auto"] is not None}
    json.dump(auto, open(C / "refs/auto.json", "w"), indent=1)
    flagged = [r for r in refs if r["auto"] is None]
    byfile = collections.defaultdict(list)
    for r in flagged: byfile[r["old"]].append(r)
    with open(C / "refs/flagged.txt", "w") as f:
        for old in byfile:
            f.write(f"\n## old core {old}  ({files[old].relative_to(M)})\n")
            for r in byfile[old]:
                f.write(f"{r['id']} | \"{r['text']}\" | in new {r['own']} | {'; '.join(r['reasons'])}\n    {r['ctx']}\n")
    print("refs:", len(refs), " auto:", len(auto), " flagged:", len(flagged))
    print("flagged per old file:", {k: len(v) for k, v in byfile.items()})

if mode == "apply":
    OUT = pathlib.Path(sys.argv[3])
    auto = json.load(open(C / "refs/auto.json"))
    res, editlines = {}, {}
    for f in (C / "refs/resolved").glob("*.txt"):
        for l in open(f):
            l = l.rstrip("\n")
            if "=>" not in l or l.startswith("#"): continue
            k, v = l.split("=>", 1)
            if k.startswith("EDITLINE "):
                o, n = k[9:].strip().split(":"); editlines[(o, int(n))] = v[1:] if v.startswith(" ") else v; continue
            res[k.strip()] = v.strip()
    for r in refs:
        if (r["old"], r["line"]) in editlines: res.setdefault(r["id"], "KEEP")
    missing = [r["id"] for r in refs if r["id"] not in auto and r["id"] not in res]
    if missing: print("UNRESOLVED:", len(missing), missing[:10]); sys.exit(1)
    byline = collections.defaultdict(list)
    for r in refs: byline[(r["old"], r["line"])].append(r)
    n = 0
    for old, p in files.items():
        lines = p.read_text().split("\n")
        for (o, i), rs in byline.items():
            if o != old: continue
            l = lines[i - 1]
            for r in sorted(rs, key=lambda r: -r["col"]):
                new = res.get(r["id"], auto.get(r["id"]))
                if new == "KEEP": continue
                assert l[r["col"]:r["col"] + len(r["text"])] == r["text"], r["id"]
                l = l[:r["col"]] + new + l[r["col"] + len(r["text"]):]; n += 1
            lines[i - 1] = l
        for (o, i), v in editlines.items():
            if o == old: lines[i - 1] = v; n += 1
        q = OUT / "core" / p.relative_to(M / "core"); q.parent.mkdir(parents=True, exist_ok=True)
        q.write_text("\n".join(lines))
    print("references rewritten:", n)
