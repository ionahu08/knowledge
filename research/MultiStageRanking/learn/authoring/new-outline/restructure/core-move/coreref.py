"""Rewrite outline references to old core modules ("core 3.3", "[core 3.3, 6.3]") to the new core modules.
Runs in runall.sh after restructure.py and the fixpost step. Needs coremap.json (the blockmap from Phase 3).
Rule per reference in outline module X: if old module N sent a block to X, write X; else if all of N went to one
module, write that; else write the module that got most of N's lines and log it to coreref-log.txt for review.
Overrides in coreref-overrides.txt: '<outline module> <old N> => <new module>'."""
import pathlib, re, json, collections
R = pathlib.Path(__file__).parent
bm = json.load(open(R / "coremap.json"))
dest = collections.defaultdict(collections.Counter)
for b in bm:
    if b["new_module"]: dest[b["old"]][b["new_module"]] += b["end"] - b["start"] + 1
over = {}
p = R / "coreref-overrides.txt"
if p.exists():
    for l in open(p):
        if "=>" in l and not l.startswith("#"):
            k, v = l.split("=>"); frag = ""
            if "|" in k: k, frag = k.split("|", 1)
            a, n = k.split(); over[(a, n, frag.strip())] = v.strip()
log, n_auto, n_log = [], 0, 0
def find_over(mod, n, line):
    for (a, m, frag), v in over.items():
        if a == mod and m == n and frag and frag in line: return v
    return over.get((mod, n, ""))
def pick(mod, n, line):
    global n_auto, n_log
    o = find_over(mod, n, line)
    if o: n_auto += 1; return o
    d = dest.get(n)
    if not d: return None
    if mod in d: n_auto += 1; return mod
    if len(d) == 1: n_auto += 1; return next(iter(d))
    n_log += 1; return d.most_common(1)[0][0]
for f in sorted((R / "new").glob("[AB]*.md")):
    lines = f.read_text().split("\n"); mod = None
    for i, l in enumerate(lines):
        m = re.match(r"^## (\S+) ", l)
        if m:
            mod = m.group(1)
            lines[i] = re.sub(r"\s*\[core [^\]]*\]\s*$", f" [core {mod}]", l)
            continue
        if mod is None: continue
        def rep(m):
            nums = re.findall(r"\d\.\d+", m.group(0))
            new = []
            for n in nums:
                t = pick(mod, n, l)
                if t is None: return m.group(0)
                if t not in new: new.append(t)
                if len(dest[n]) > 1 and mod not in dest[n] and not find_over(mod, n, l):
                    log.append(f"{mod} {n} => {t}   | other: {dict(dest[n])} | {l.strip()[:160]}")
            return "core " + ", ".join(new)
        lines[i] = re.sub(r"\bcore \d\.\d+(?:(?:, | and |, and )\d\.\d+)*", rep, l)
    f.write_text("\n".join(lines))
(R / "coreref-log.txt").write_text("\n".join(log) + "\n")
print("outline core refs: own or single destination", n_auto, "| majority guess, logged:", n_log)
