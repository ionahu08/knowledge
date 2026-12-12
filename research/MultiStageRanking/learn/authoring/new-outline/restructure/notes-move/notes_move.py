"""Phase 4a: move the learning notes (learn/md) into the new order, one page per section (A1-A9, B1, B2).
  python3 notes_move.py OUT      writes OUT/<An>[a-z]-<slug>.md, OUT/report.md, OUT/units.json
Markers left for the editorial pass (step 4b), each must be gone before the build:
  TODO-LEDE, TODO-FITS        page lede and "How this section fits" paragraph
  TODO-OPENING                module opening to write (the outline question is given)
  TODO-WTR                    "What to remember" to write or to redistribute
  TODO-MERGE                  a second old topic merged into this topic: join the two
  [[REF? old -> a|b]]         a link whose target is ambiguous
"""
import pathlib, re, json, sys, collections
M = pathlib.Path.home() / "knowledge/research/MultiStageRanking"
MD, OL = M / "learn/md", M / "learn/authoring/new-outline"
OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
for p in OUT.glob("*.md"): p.unlink()
ORDER = ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "B1", "B2"]
SLUG = {"A1": "problem", "A2": "data-and-labels", "A3": "features", "A4": "retrieval", "A5": "ranking",
        "A6": "re-ranking", "A7": "evaluation", "A8": "deployment", "A9": "the-system", "B1": "training", "B2": "statistics"}

m1 = json.load(open(OL / "MAP-old-to-new.json"))["topics"]
m2 = json.load(open(OL / "MAP-restructure.json"))["topics"]
def newnum(t):
    a = m1.get(t)
    if a == "SLOT-SETTINGS": a = "A5.4.3"
    return m2.get(a) if a else None

# ---------- outline ----------
secs, mods, tops = {}, collections.OrderedDict(), collections.OrderedDict()
for code in ORDER:
    text = (OL / f"{code}.md").read_text()
    h = re.search(r"^# (\S+) (.*)$", text, re.M); w = re.search(r"^# .*\n> (.*)$", text, re.M)
    secs[code] = (h.group(2).strip(), w.group(1) if w else "")
    for mm in re.finditer(r"^## (\S+) (.*?)\s*(?:\[[^\]]*\])?\s*\n(?:> (.*)\n)?", text, re.M):
        mods[mm.group(1)] = (mm.group(2).strip(), (mm.group(3) or "").strip())
    for mm in re.finditer(r"^### (\S+) (.*)$", text, re.M): tops[mm.group(1)] = mm.group(2).strip()
core_bm = json.load(open(M / "archive/core-2026-12-11/blockmap.json"))

# ---------- parse old notes ----------
pages = collections.OrderedDict()
for f in sorted(MD.glob("*.md")):
    pages.setdefault(f.name[:2], []).append(f)
units = []   # dict(kind, old, page, lines)
for key, files in pages.items():
    lines = []
    for f in files: lines += f.read_text().rstrip("\n").split("\n") + [""]
    cur = None; fence = False; raw = False; curmod = None
    def start(kind, old):
        global cur
        cur = dict(kind=kind, old=old, page=key, lines=[]); units.append(cur)
    for l in lines:
        if l.startswith("```"): fence = not fence
        if re.match(r"^<(figure|script|svg|style|details|div|table)\b", l): raw = True
        is_head = not fence and not raw
        if is_head and re.match(r"^# \d", l):
            start("pagehead", key); cur["lines"].append(l); continue
        m = re.match(r"^## (\d+\.\d+) ", l) if is_head else None
        if m: curmod = m.group(1); start("modintro", curmod); cur["lines"].append(l); continue
        m = re.match(r"^### (\d+\.\d+\.\d+) ", l) if is_head else None
        if m: start("topic", m.group(1)); cur["lines"].append(l); continue
        if is_head and re.match(r"^#### What to remember", l):
            start("wtr", curmod); cur["lines"].append(l); continue
        if cur is None: start("pagehead", key)
        cur["lines"].append(l)
        if re.match(r"^</(figure|script|svg|style|details|div|table)>", l): raw = False
for u in units:
    while u["lines"] and not u["lines"][-1].strip(): u["lines"].pop()

# ---------- old module -> new module (majority of its topics) ----------
votes = collections.defaultdict(collections.Counter)
for u in units:
    if u["kind"] == "topic":
        n = newnum(u["old"]); votes[".".join(u["old"].split(".")[:2])][".".join(n.split(".")[:2])] += 1
oldmod_new = {k: v.most_common(1)[0][0] for k, v in votes.items()}
oldpage_new = collections.defaultdict(collections.Counter)
for k, v in votes.items():
    for nm, c in v.items(): oldpage_new[k.split(".")[0]][nm.split(".")[0]] += c

# ---------- reference rewriting ----------
amb = []
def mod_of(t): return ".".join(t.split(".")[:2])
def map_num(num, here_mod):
    parts = num.split(".")
    if len(parts) == 3:
        n = newnum(num); return n if n else None
    if len(parts) == 2:
        v = votes.get(num)
        if not v: return None
        if len(v) == 1: return next(iter(v))
        if here_mod in v: return here_mod
        return "?" + "|".join(k for k, _ in v.most_common())
    if len(parts) == 1:
        v = oldpage_new.get(num)
        if not v: return None
        if len(v) == 1: return next(iter(v))
        return "?" + "|".join(k for k, _ in v.most_common())
SEE = re.compile(r"\b([Ss]ee (?:also )?(?:section )?)(\d+(?:\.\d+){0,2})(?![\w%.]\d)((?:(?:,\s*|\s+and\s+|\s+or\s+)\d+(?:\.\d+){0,2}(?![\w%]))*)")
def rewrite_refs(line, here_mod, where):
    def one(num):
        r = map_num(num, here_mod)
        if r is None: return num
        if r.startswith("?"):
            amb.append((where, num, r[1:], line.strip()[:200])); return f"[[REF? {num} -> {r[1:]}]]"
        return r
    def sub(m):
        rest = re.sub(r"\d+(?:\.\d+){0,2}", lambda k: one(k.group(0)), m.group(3))
        return m.group(1) + one(m.group(2)) + rest
    return SEE.sub(sub, line)
# core references in source lines and text: "core 3.3 (Index Sizing)"
core_by_old = collections.defaultdict(list)
for b in core_bm:
    if b["new_module"]: core_by_old[b["old"]].append(b)
CORE = re.compile(r"\bcore (\d\.\d+)(?: \(([^)]*)\))?")
def rewrite_core(line, here_mod, where):
    def sub(m):
        old, head = m.group(1), m.group(2)
        bl = core_by_old.get(old)
        if not bl: return m.group(0)
        dests = collections.Counter(b["new_module"] for b in bl)
        target = None
        if head:
            words = [w for w in re.findall(r"[a-z0-9]+", head.lower()) if len(w) > 2][:4]
            hits = [b for b in bl if words and all(w in b["old_heading"].lower() for w in words)]
            if hits: target = hits[0]["new_module"]
        if not target:
            if len(dests) == 1: target = next(iter(dests))
            elif here_mod in dests: target = here_mod
            else:
                amb.append((where, "core " + old, "|".join(dests), line.strip()[:200]))
                return f"[[REF? core {old} -> core {'|'.join(k for k, _ in dests.most_common())}]]" + (f" ({head})" if head else "")
        return f"core {target}" + (f" ({head})" if head else "")
    return CORE.sub(sub, line)

# figure ids
figmap = {}
for u in units:
    if u["kind"] != "topic": continue
    n = newnum(u["old"])
    for l in u["lines"]:
        for fid in re.findall(r'<figure class="viz" id="(viz-[0-9-]+[a-z][^"]*)"', l):
            m = re.match(r"viz-(\d+)-(\d+)-(\d+)-(.*)$", fid)
            if m:
                t = newnum(f"{m.group(1)}.{m.group(2)}.{m.group(3)}") or n
                figmap[fid] = "viz-" + t.replace(".", "-") + "-" + m.group(4)
FIGRE = re.compile("|".join(re.escape(k) for k in sorted(figmap, key=len, reverse=True))) if figmap else None

def process(lines, here_mod, where):
    out, fence = [], False
    for l in lines:
        if FIGRE: l = FIGRE.sub(lambda m: figmap[m.group(0)], l)
        if l.startswith("```"): fence = not fence
        if not fence:
            l = rewrite_refs(l, here_mod, where); l = rewrite_core(l, here_mod, where)
        out.append(l)
    return out

# ---------- assemble ----------
topic_units = collections.defaultdict(list)
for u in units:
    if u["kind"] == "topic": topic_units[newnum(u["old"])].append(u)
intro_for, wtr_for = collections.defaultdict(list), collections.defaultdict(list)
for u in units:
    if u["kind"] == "modintro": intro_for[oldmod_new.get(u["old"], "?")].append(u)
    if u["kind"] == "wtr": wtr_for[oldmod_new.get(u["old"], "?")].append(u)
heads = {u["old"]: u for u in units if u["kind"] == "pagehead"}

report = ["# Phase 4a report", ""]
stats = collections.Counter()
for code in ORDER:
    out = [f"# {code} {secs[code][0]}", "", "TODO-LEDE", "", "TODO-FITS", ""]
    for mod, (mt, mq) in mods.items():
        if not mod.startswith(code + "."): continue
        mtops = [t for t in tops if mod_of(t) == mod]
        written = [t for t in mtops if topic_units.get(t)]
        out += [f"## {mod} {mt}", ""]
        intros = intro_for.get(mod, [])
        if intros and written:
            body = process(intros[0]["lines"][1:], mod, f"intro {intros[0]['old']}")
            out += ["TODO-OPENING (check: this opening comes from old module " + intros[0]["old"] + "; outline question: " + mq + ")", ""] + body + [""]
            for extra in intros[1:]:
                out += [f"TODO-OPENING (merge: a second old opening, from old module {extra['old']})", ""] + process(extra["lines"][1:], mod, f"intro {extra['old']}") + [""]
        elif written:
            out += [f"TODO-OPENING (write: outline question: {mq})", ""]
        else:
            out += [mq, ""] if mq else []
        for t in mtops:
            us = topic_units.get(t, [])
            out += [f"### {t} {tops[t]}", ""]
            if not us:
                out += [f"> NOTE: Not in the notes yet. Core {mod} and the outline cover this topic (overview.html).", ""]
                stats["stub"] += 1; continue
            for k, u in enumerate(us):
                body = process(u["lines"][1:], mod, f"topic {u['old']}")
                if k: out += [f"TODO-MERGE (second old topic {u['old']}: {u['lines'][0][4:]})", ""]
                out += body + [""]
                stats["moved"] += 1
        if written:
            ws = wtr_for.get(mod, [])
            if ws:
                for k, w in enumerate(ws):
                    out += ([f"TODO-WTR (check: from old module {w['old']}; keep only bullets about this module's topics)"] if k == 0 else
                            [f"TODO-WTR (merge: also from old module {w['old']})"]) + [""] + process(w["lines"], mod, f"wtr {w['old']}") + [""]
            else:
                out += ["#### What to remember", "", "TODO-WTR (write: 4 to 8 bullets for this module)", ""]
    # split into files of about 900 lines at module boundaries
    text = "\n".join(out)
    chunks, cur = [], []
    for block in re.split(r"(?m)^(?=## )", text):
        if cur and sum(len(c.split("\n")) for c in cur) + len(block.split("\n")) > 1000:
            chunks.append("".join(cur)); cur = []
        cur.append(block)
    chunks.append("".join(cur))
    for k, c in enumerate(chunks):
        name = f"{code}{'abcdefgh'[k] if len(chunks) > 1 else ''}-{SLUG[code]}.md"
        (OUT / name).write_text(c.rstrip("\n") + "\n")
    report.append(f"- {code}: {len(chunks)} file(s), {sum(1 for t in tops if t.startswith(code + '.') and topic_units.get(t))} written topics, "
                  f"{sum(1 for t in tops if t.startswith(code + '.') and not topic_units.get(t))} stubs")

# leftovers: old page heads (for the ledes), and unplaced units
placed_intro = {id(u) for v in intro_for.values() for u in v}
lost = [u for u in units if u["kind"] in ("modintro", "wtr") and oldmod_new.get(u["old"]) is None]
(OUT / "old-page-heads.md").write_text("\n\n".join("\n".join(u["lines"]) for u in units if u["kind"] == "pagehead") + "\n")
report += ["", f"topics moved: {stats['moved']}, stubs: {stats['stub']}, ambiguous refs: {len(amb)}, units not placed: {len(lost)}", "",
           "## Ambiguous references", ""] + [f"- {w} | {n} -> {r} | {l}" for w, n, r, l in amb]
(OUT / "report.md").write_text("\n".join(report) + "\n")
json.dump(figmap, open(OUT / "figmap.json", "w"), indent=1)

# no-loss: every non-heading line of the old notes appears in the new files (refs and fig ids normalized)
def norm(l): l = re.sub(r"\[\[REF\? core [^\]]*\]\]", "core #", l); return re.sub(r"\[\[REF\? [^\]]*\]\]|[AB]\d+(\.\d+){0,2}|\d+(\.\d+){0,2}|viz-[A-Za-z0-9-]+", "#", l)
before = collections.Counter(norm(l) for u in units if u["kind"] != "pagehead" for l in u["lines"][1:] if l.strip())
after = collections.Counter()
for p in OUT.glob("[AB]*.md"):
    for l in p.read_text().split("\n"):
        if l.strip() and not l.startswith(("### ", "## ", "# ", "TODO-", "> NOTE: Not in the notes yet")): after[norm(l)] += 1
missing = before - after
print("\n".join(report[:14]))
print("content lines:", sum(before.values()), " missing after move:", sum(missing.values()))
for k in list(missing)[:8]: print("  MISSING", repr(k[:100]))
