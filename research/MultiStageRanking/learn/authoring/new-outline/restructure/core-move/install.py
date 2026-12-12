"""Phase 3 final step. Run after refs/resolved/*.txt are complete.
  python3 install.py build      -> W/core (refs rewritten copy of old core), NEW/ (assembled), NEW/00-INDEX.md, NEW/MAPPING.md
  python3 install.py install    -> archive old core to M/archive/core-2026-12-11/, put NEW in M/core, MAPPING.md at M root"""
import pathlib, subprocess, sys, json, re, shutil, collections, os
C = pathlib.Path(__file__).parent
M = pathlib.Path.home() / "knowledge/research/MultiStageRanking"
W, NEW = C / "W", C / "NEW"
ORDER = ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "B1", "B2"]
OL = M / "learn/authoring/new-outline"

def run(cmd, env=None):
    r = subprocess.run(cmd, cwd=C, capture_output=True, text=True, env={**os.environ, **(env or {})})
    print(r.stdout.strip()); print(r.stderr.strip()) if r.returncode else None
    if r.returncode: sys.exit(r.returncode)

if sys.argv[1] == "build":
    for d in (W, NEW, C / "T1"): shutil.rmtree(d, ignore_errors=True)
    run(["python3", "assemble_core.py", "T1"])                     # blockmap for the resolver
    run(["python3", "refs.py", "T1", "apply", str(W)])
    run(["python3", "assemble_core.py", str(NEW)], {"CORESRC": str(W / "core")})
    run(["python3", "postfix.py"])
    bm = json.load(open(NEW / "blockmap.json"))
    old_rel = {p.name.split("-")[0]: str(p.relative_to(M / "core")) for p in (M / "core").glob("section-*/*.md")}

    # MAPPING.md
    out = ["# MAPPING: old core -> new core", "",
           "Core moved on 2026-12-11 (REORG-PLAN.md, Phase 3) from `core/section-N-*/N.M-*.md` to one file per module of the new structure, `core/<Section>-*/<An.m>-*.md`.",
           "qa/, review/, weakness/ and trajectory.md keep the old numbers. Use this file to find where an old section now lives.",
           "Old files are archived in `archive/core-2026-12-11/`. Cross-references inside core were rewritten to the new numbers.", "",
           "## Old module -> new modules", "", "| Old | File | Now in |", "|---|---|---|"]
    by = collections.defaultdict(list)
    for b in bm: by[b["old"]].append(b)
    key = lambda x: [int(i) for i in x.split(".")]
    for old in sorted(by, key=key):
        mods = []
        for b in sorted(by[old], key=lambda b: b["start"]):
            if b["new_module"] and b["new_module"] not in mods: mods.append(b["new_module"])
        out.append(f"| {old} | `{old_rel[old]}` | {', '.join(mods)} |")
    out += ["", "## Every old section", "", "One line per block that moved. A block cut out of a longer section is listed with its new heading.", ""]
    for old in sorted(by, key=key):
        out += [f"### Old {old}", "", "| Old lines | Old heading | New module | New heading |", "|---|---|---|---|"]
        for b in sorted(by[old], key=lambda b: b["start"]):
            nm = b["new_module"] or "(title only, dropped)"
            out.append(f"| {b['start']}-{b['end']} | {b['old_heading']} | {nm} | {b['new_heading'] or ''} |")
        out.append("")
    (NEW / "MAPPING.md").write_text("\n".join(out).replace("—", "-") + "\n")

    # 00-INDEX.md
    idx = ["# Core Knowledge Index", "",
           "Core is organized in two parts, in the order a system is built. Part A is the recommender framework, Part B the ML fundamentals it uses. Each module is one file, `<Section>-*/<An.m>-*.md`, and matches module An.m of the outline (`learn/authoring/new-outline/`) and of the overview (`learn/html/overview.html`).", "",
           "Moved 2026-12-11 from the old 8-section layout (REORG-PLAN.md, Phase 3). `MAPPING.md` at the repository root maps every old section to its new place. qa/, review/ and weakness/ keep the old numbers.", "",
           "**Teaching status** is still recorded by old module (CLAUDE.md, Current State). The line \"Moved ... from old core\" at the top of each file names its old modules.", ""]
    for code in ORDER:
        text = (OL / f"{code}.md").read_text()
        title = re.search(r"^# \S+ (.*)$", text, re.M).group(1)
        why = re.search(r"^# .*\n> (.*)$", text, re.M)
        idx += [f"## {code} {title}", ""] + ([f"{why.group(1)}", ""] if why else []) + ["| Module | File | From old core | Lines |", "|---|---|---|---|"]
        for p in sorted((NEW).glob(f"{code}-*/{code}.*.md"), key=lambda p: int(p.name.split("-")[0].split(".")[1])):
            t = p.read_text(); first = t.split("\n")[0][2:]
            src = re.search(r"from old core ([0-9., ]+) \(", t)
            idx.append(f"| {first} | `{p.parent.name}/{p.name}` | {src.group(1) if src else ''} | {t.count(chr(10))} |")
        idx.append("")
    (NEW / "00-INDEX.md").write_text("\n".join(idx) + "\n")
    print("MAPPING.md and 00-INDEX.md written")

if sys.argv[1] == "install":
    arch = M / "archive/core-2026-12-11"
    if arch.exists(): sys.exit("archive exists already")
    arch.mkdir(parents=True)
    for p in list((M / "core").iterdir()): shutil.move(str(p), arch / p.name)
    for p in NEW.iterdir():
        if p.name in ("blockmap.json", "MAPPING.md"): continue
        shutil.copytree(p, M / "core" / p.name) if p.is_dir() else shutil.copy(p, M / "core" / p.name)
    shutil.copy(NEW / "MAPPING.md", M / "MAPPING.md")
    shutil.copy(NEW / "blockmap.json", arch / "blockmap.json")
    print("installed; old core archived in", arch)
