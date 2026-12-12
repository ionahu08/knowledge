"""Build learn/html/index.html for the reorganized structure (Part A, Part B) from the new outline.
learn/build.py runs this at the end of every build; it can also be run alone:
  python3 learn/authoring/new-outline/make_index.py
Each section links to its lesson page (A4-retrieval.html), each module to its heading there, and each
card also links to the section in overview.html. The old notes pages are in the dated archive."""
import pathlib, re, html
HERE = pathlib.Path(__file__).parent
OUT = HERE.parent.parent / "html"
ARCHIVE = "archive-2026-12-11"
PARTS = [("Part A: the recommender system", "The framework, in the order you build a system: the problem, the data, the features, the three modeling stages, evaluation and deployment, then the system as a whole.",
          ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9"]),
         ("Part B: ML fundamentals", "The machine learning behind the framework. Read it when a Part A topic needs the mechanism.",
          ["B1", "B2"])]
esc = html.escape
def nid(num): return "n" + num.replace(".", "-")

def section(code):
    text = (HERE / f"{code}.md").read_text()
    head = re.search(r"^# (\S+) (.*)$", text, re.M)
    why = re.search(r"^# .*\n> (.*)$", text, re.M)
    mods = re.findall(r"^## (\S+) (.*?)(?:\s*\[[^\]]*\])?\s*$", text, re.M)
    ntop = len(re.findall(r"^### ", text, re.M))
    page = next(iter(sorted(OUT.glob(f"{code}-*.html"))), None)
    href = page.name if page else f"overview.html#{nid(head.group(1))}"
    def mlink(n): return f"{page.name}#s{n.replace('.', '-')}" if page else f"overview.html#{nid(n)}"
    items = "".join(f'<li><a href="{mlink(n)}">{esc(n)} {esc(t)}</a></li>' for n, t in mods)
    return (f'<section class="card"><h2><a href="{href}">{esc(head.group(1))} {esc(head.group(2))}</a></h2>'
            f'<p>{esc(why.group(1)) if why else ""}</p><p class="meta">{len(mods)} modules, {ntop} topics. '
            f'<a href="overview.html#{nid(head.group(1))}">In the outline</a></p><ul>{items}</ul></section>')

old_pages = sorted((OUT / ARCHIVE).glob("[0-9][0-9]-*.html"))
old_links = "".join(f'<li><a href="{ARCHIVE}/{p.name}">{esc(re.sub(r"^(\d+)-", lambda m: str(int(m.group(1))) + " ", p.stem).replace("-", " ").capitalize())}</a></li>' for p in old_pages)

body = []
for title, lede, codes in PARTS:
    body.append(f"<h2 class=\"part\">{esc(title)}</h2><p>{esc(lede)}</p><div class=\"cards\">" + "".join(section(c) for c in codes) + "</div>")

page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Multi-stage recommendation: learning notes</title>
<link rel="stylesheet" href="assets/style.css">
<style>
.card ul{{margin:.4em 0 0;padding-left:1.1em;font-size:.92em}}
.card li{{margin:.15em 0}}
.card .meta{{font-size:.85em;opacity:.75;margin:.2em 0}}
h2.part{{margin-top:1.6em}}
.notice{{border-left:4px solid var(--c2, #c33);padding:.6em .9em;margin:1em 0;background:rgba(127,127,127,.08)}}
</style>
</head>
<body>
<header class="top"><a class="home" href="index.html">Multi-stage recommendation: learning notes</a>
<nav class="pn"><span></span><span></span></nav></header>
<div class="layout wide">
<main class="doc">
<h1>Multi-stage recommendation: learning notes</h1>
<p class="lede">The knowledge base in two parts. Part A is the framework of a recommender system, from the problem to deployment. Part B holds the ML fundamentals behind it. Each section below is one lesson page with worked examples, figures and questions; read them in order the first time. The <a href="overview.html">one-page outline</a> lists every point, for review after reading.</p>
<div class="notice"><p><b>Reorganized 2026-12-11.</b> The lesson pages follow the new order. Topics marked "Not in the notes yet" are covered by core and the outline only; most of A7 (evaluation) and A8 (deployment) is in that state. The old pages, in the old order, are still readable in the <a href="{ARCHIVE}/index.html">archive</a>.</p></div>
{"".join(body)}
<h2 class="part">Archive: the old pages</h2>
<p>The lesson pages in the old order (sections 1-10), as they were before the reorganization. They are not deleted.</p>
<ul>{old_links}<li><a href="{ARCHIVE}/overview.html">Old one-page outline</a></li></ul>
<nav class="pn bottom"><span></span><span></span></nav>
</main>
</div>
<script src="assets/site.js"></script>
</body>
</html>
"""
(OUT / "index.html").write_text(page)
print("index.html written:", sum(len(c) for _, _, c in PARTS), "sections,", len(old_pages), "archived pages")
