"""Reorder the assembled outline (new/*.md) by STRUCT.txt, renumber, and rewrite every cross-reference.
Run after assemble.py, finalize.py, applyappend.py, applyfix.py.

STRUCT.txt:
  # A1 Title            new section header (a '> ' line may follow); "# =A1" copies the current section header
  ## =A1.3              module: copy the current module's title, source tag and question
  ## Title [core 1.1]   module: new header; a '> question' line must follow
  A1.2.1 | New title     optional: rename the topic
  A1.2.1                topic, by its current number (or SLOT-NAME of a topic added from out/H*.md)
  + A2.3.1              merge: append this topic's bullets into the topic above (exact duplicates dropped)
Writes new/*.md in the new order, MAP-restructure.json, and prints a check report."""
import pathlib, re, json, collections, sys
R = pathlib.Path(__file__).parent
NEW = R / "new"

# ---------- read current outline ----------
secs, mods, tops, order = {}, {}, {}, []
cur_mod = cur_top = None
for p in sorted(NEW.glob("*.md")):
    for line in p.read_text().split("\n"):
        m1 = re.match(r"^# (\S+) (.*)$", line); m2 = re.match(r"^## (\S+) (.*)$", line); m3 = re.match(r"^### (\S+) (.*)$", line)
        if m1: secs[m1.group(1)] = {"title": m1.group(2), "why": None}; cur = ("sec", m1.group(1)); cur_mod = cur_top = None; continue
        if m2: mods[m2.group(1)] = {"title": m2.group(2), "why": None}; cur = ("mod", m2.group(1)); cur_top = None; continue
        if m3: tops[m3.group(1)] = {"title": m3.group(2), "body": []}; order.append(m3.group(1)); cur = ("top", m3.group(1)); continue
        if cur[0] == "sec" and line.startswith("> ") and secs[cur[1]]["why"] is None: secs[cur[1]]["why"] = line
        elif cur[0] == "mod" and line.startswith("> ") and mods[cur[1]]["why"] is None: mods[cur[1]]["why"] = line
        elif cur[0] == "top": tops[cur[1]]["body"].append(line)
for t in tops.values():
    while t["body"] and not t["body"][-1].strip(): t["body"].pop()

# slot name -> current number, via titles in out/*.md
slot_title = {}
for f in (R / "out").glob("*.md"):
    for line in open(f):
        m = re.match(r"^### (SLOT-[A-Z0-9]+) (.+)$", line.rstrip())
        if m: slot_title[m.group(1)] = m.group(2).strip()
title_num = {v["title"].strip(): k for k, v in tops.items()}
def resolve(tok):
    if tok.startswith("SLOT-"):
        t = slot_title.get(tok)
        if t is None or t not in title_num: sys.exit(f"cannot resolve {tok}")
        return title_num[t]
    if tok not in tops: sys.exit(f"unknown topic {tok}")
    return tok

# ---------- read STRUCT ----------
plan = []   # [ [secnum, title, why, [ [modtitle, modwhy, [[topic, [merged...]] ...]] ] ] ]
for raw in open(R / "STRUCT.txt").read().split("\n"):
    line = raw.rstrip()
    if not line or line.startswith("//"): continue
    if line.startswith("# "):
        rest = line[2:].strip()
        if rest.startswith("="):
            k = rest[1:]; plan.append([k, secs[k]["title"], secs[k]["why"], []])
        else:
            k, t = rest.split(" ", 1); plan.append([k, t, None, []])
        continue
    if line.startswith("## "):
        rest = line[3:].strip()
        if rest.startswith("="):
            k = rest[1:]; plan[-1][3].append([mods[k]["title"], mods[k]["why"], []])
        else:
            plan[-1][3].append([rest, None, []])
        continue
    if line.startswith("> "):
        if plan[-1][3] and plan[-1][3][-1][1] is None: plan[-1][3][-1][1] = line
        elif not plan[-1][3]: plan[-1][2] = line
        continue
    if line.startswith("+ "):
        plan[-1][3][-1][2][-1][1].append(resolve(line[2:].strip())); continue
    tok, _, newtitle = line.partition(" | ")
    t = resolve(tok.strip())
    if newtitle: tops[t]["title"] = newtitle.strip()
    plan[-1][3][-1][2].append([t, []])

# ---------- checks: every topic used exactly once ----------
used = collections.Counter()
for s in plan:
    for m in s[3]:
        for t, merged in m[2]:
            used[t] += 1
            for x in merged: used[x] += 1
missing = [t for t in order if used[t] == 0]
twice = [t for t, c in used.items() if c > 1]
if missing or twice:
    print("MISSING:", missing); print("TWICE:", twice); sys.exit(1)

# ---------- new numbers ----------
tmap, mvotes = {}, collections.defaultdict(collections.Counter)
for s in plan:
    for mi, m in enumerate(s[3], 1):
        newmod = f"{s[0]}.{mi}"
        for ti, (t, merged) in enumerate(m[2], 1):
            n = f"{newmod}.{ti}"
            for x in [t] + merged:
                tmap[x] = n; mvotes[".".join(x.split(".")[:2])][newmod] += 1
mmap = {k: v.most_common(1)[0][0] for k, v in mvotes.items()}

split = {k for k, v in mvotes.items() if len(v) > 1}
splitlog = []
REF = re.compile(r"(?<![\w.])([AB]\d{1,2}\.\d+)(?:\.(\d+))?(?![\w])")
def remap(text):
    def f(m):
        full = m.group(0)
        if m.group(2) is not None: return tmap.get(full, full)
        if full in split: splitlog.append((full, mmap[full], dict(mvotes[full]), m.string.strip()[:160]))
        return mmap.get(full, full)
    return REF.sub(f, text)

# ---------- write ----------
def bullets(body): return [l for l in body if l.strip()]
dropped = 0
outfiles = {}
for s in plan:
    out = [f"# {s[0]} {s[1]}"] + ([remap(s[2])] if s[2] else []) + [""]
    for mi, m in enumerate(s[3], 1):
        title = re.sub(r"^\S+\s", "", m[0]) if re.match(r"^[AB]\d", m[0]) else m[0]
        out += [f"## {s[0]}.{mi} {title}"] + ([remap(m[1])] if m[1] else []) + [""]
        for ti, (t, merged) in enumerate(m[2], 1):
            body = list(tops[t]["body"])
            seen = set(l.strip() for l in body)
            for x in merged:
                for l in tops[x]["body"]:
                    if l.startswith("> "): continue          # the merged topic's question line
                    if l.strip() and l.strip() in seen: dropped += 1; continue
                    body.append(l); seen.add(l.strip())
            while body and not body[-1].strip(): body.pop()
            out += [f"### {s[0]}.{mi}.{ti} {remap(tops[t]['title'])}"] + [remap(l) for l in body] + [""]
    outfiles[s[0]] = "\n".join(out)

for p in NEW.glob("*.md"): p.unlink()
for k, txt in outfiles.items(): (NEW / f"{k}.md").write_text(txt)
json.dump({"topics": tmap, "modules": mmap}, open(R / "new" / "MAP-restructure.json", "w"), indent=1)

# ---------- report ----------
before = sum(len([l for l in t["body"] if re.match(r"^\s*[-*0-9]", l)]) for t in tops.values())
after = sum(len([l for l in txt.split("\n") if re.match(r"^\s*[-*0-9]", l)]) for txt in outfiles.values())
print("topics:", len(order), "->", sum(len(m[2]) for s in plan for m in s[3]), " modules:", sum(len(s[3]) for s in plan))
print("bullet lines:", before, "->", after, " exact duplicates dropped in merges:", dropped)

with open(R / "split-refs.txt", "w") as f:
    for x in splitlog: f.write(f"{x[0]} -> {x[1]} {x[2]} | {x[3]}\n")
print("module refs to split modules:", len(splitlog), "(split-refs.txt)")
