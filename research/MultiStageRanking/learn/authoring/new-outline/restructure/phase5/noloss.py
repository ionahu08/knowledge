"""Phase 5: no-loss check. Compares the commit before the reorganization (BASE) with the working tree.
  python3 noloss.py OUTDIR
For core, notes and outline: every content line of BASE must appear in the new files. A line that does
not appear exactly is matched to its most similar new line (difflib). Report classes:
  exact      the normalized line is present (numbers and references normalized away)
  edited     a new line with similarity >= 0.6 exists: an intended edit; listed for review
  missing    no new line is similar: possible loss; every one must be explained
"""
import subprocess, re, sys, pathlib, collections, difflib, json
M = pathlib.Path.home() / "knowledge/research/MultiStageRanking"
BASE = "6172e76"
OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)

def git_files(prefix, pat):
    names = subprocess.run(["git", "ls-tree", "-r", "--name-only", BASE, "--", prefix], cwd=M, capture_output=True, text=True).stdout.split()
    out = {}
    for n in names:
        rel = n.split("MultiStageRanking/", 1)[1] if "MultiStageRanking/" in n else n
        if re.search(pat, rel):
            out[rel] = subprocess.run(["git", "show", f"{BASE}:./{rel}"], cwd=M, capture_output=True, text=True).stdout
    return out
def now_files(glob):
    return {str(p.relative_to(M)): p.read_text() for p in sorted(M.glob(glob))}

REF = re.compile(r"\[\[REF\?[^\]]*\]\]|\b[AB]\d+(\.\d+){0,2}\b|\b\d+(\.\d+){1,2}\b|viz-[A-Za-z0-9-]+|\b(core|Part|Parts|Section|section|Module|module|Topic|topic|Sections|Modules|Topics)\b")
def norm(l):
    l = REF.sub("#", l)
    l = re.sub(r"[*_`>|]", " ", l)
    l = re.sub(r"^\s*([-+]|\d+\.)\s+", "", l)
    return re.sub(r"\s+", " ", l).strip().lower()
def content_lines(text, kind):
    out, fence = [], False
    for l in text.split("\n"):
        s = l.strip()
        if not s: continue
        if kind != "outline" and re.match(r"^#{1,6} ", s): continue
        if re.match(r"^\*?(Consolidates|Moved 2026-12-11|Source:)", s): continue
        if re.match(r"^\|?[\s:|-]+\|?$", s): continue          # table separators
        if len(norm(s)) < 4: continue
        out.append(s)
    return out

def compare(name, old, new, kind):
    oldl = [(f, l) for f, t in old.items() for l in content_lines(t, kind)]
    newl = [l for t in new.values() for l in content_lines(t, kind)]
    have = collections.Counter(norm(l) for l in newl)
    newnorm = list(set(have))
    # index new lines by word for fast candidate lookup
    idx = collections.defaultdict(set)
    for k, n in enumerate(newnorm):
        for w in set(n.split()):
            if len(w) > 4: idx[w].add(k)
    exact = edited = 0; miss, edits = [], []
    used = collections.Counter()
    for f, l in oldl:
        n = norm(l)
        if have[n] - used[n] > 0 or have[n] > 0:
            used[n] += 1; exact += 1; continue
        cand = collections.Counter()
        for w in set(n.split()):
            if len(w) > 4:
                for k in idx.get(w, ()): cand[k] += 1
        best, br = None, 0.0
        for k, _ in cand.most_common(40):
            r = difflib.SequenceMatcher(None, n, newnorm[k], autojunk=False).ratio()
            if r > br: best, br = newnorm[k], r
        if br >= 0.6:
            edited += 1; edits.append((f, round(br, 2), l, best))
        else:
            miss.append((f, round(br, 2), l, best))
    words_old = sum(len(t.split()) for t in old.values()); words_new = sum(len(t.split()) for t in new.values())
    rep = [f"# {name}", "", f"old content lines {len(oldl)}, new {len(newl)}; exact {exact}, edited {edited}, missing {len(miss)}",
           f"words: old {words_old}, new {words_new}", "", "## Missing (no new line with similarity >= 0.6)", ""]
    for f, r, l, b in miss: rep += [f"- [{f}] ({r}) {l[:300]}", f"    nearest: {(b or '')[:200]}"]
    rep += ["", "## Edited", ""]
    for f, r, l, b in edits: rep += [f"- [{f}] ({r}) {l[:300]}", f"    new: {b[:300]}"]
    (OUT / f"{name}.md").write_text("\n".join(rep) + "\n")
    json.dump([{"file": f, "ratio": r, "old": l, "nearest": b} for f, r, l, b in miss], open(OUT / f"{name}-missing.json", "w"), indent=1)
    print(f"{name:8s} old {len(oldl):6d} new {len(newl):6d}  exact {exact:6d}  edited {edited:5d}  missing {len(miss):5d}  words {words_old} -> {words_new}")

old_core = git_files("core", r"^core/section-.*\.md$")
new_core = now_files("core/[AB]*/*.md")
compare("core", old_core, new_core, "core")
old_notes = git_files("learn/md", r"^learn/md/.*\.md$")
new_notes = now_files("learn/md/[AB]*.md")
compare("notes", old_notes, new_notes, "notes")
old_ol = git_files("learn/authoring", r"outline-[A-F]\.md$")
new_ol = now_files("learn/authoring/new-outline/[AB][0-9].md")
compare("outline", old_ol, new_ol, "outline")

# figures and check questions
fm = json.load(open(M / "learn/authoring/new-outline/restructure/notes-move/figmap.json"))
oldfig = [i for t in old_notes.values() for i in re.findall(r'<figure class="viz" id="([^"]+)"', t)]
newfig = collections.Counter(i for t in new_notes.values() for i in re.findall(r'<figure class="viz" id="([^"]+)"', t))
lost = [i for i in oldfig if newfig[fm.get(i, i)] != 1]
print(f"figures  old {len(oldfig)} new {sum(newfig.values())}  not present exactly once after mapping: {lost}")
def checkq(texts):
    n = 0
    for t in texts:
        for blk in re.findall(r"#### Check yourself\n(.*?)(?=\n<details|\n#{2,4} )", t, re.S):
            n += len(re.findall(r"(?m)^\d+\. ", blk))
    return n
def answers(texts):
    n = 0
    for t in texts:
        for blk in re.findall(r"<details>(.*?)</details>", t, re.S):
            n += len(re.findall(r"(?m)^\d+\. ", blk))
    return n
print(f"check questions: old {checkq(old_notes.values())} new {checkq(new_notes.values())}; answers: old {answers(old_notes.values())} new {answers(new_notes.values())}")
