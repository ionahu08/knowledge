"""Build learn/html/index.html (Sections A to D) from the outline and the pages.
learn/build.py runs this at the end of every build; it can also be run alone:
  python3 learn/authoring/new-outline/make_index.py
Each card links to its lesson page (B4-retrieval.html), and each module to its heading there.
The index does not link to the outline: the lesson pages are self-contained. Section C pages (interview
designs) have no outline file: their cards are read from the page itself, and a page not written yet
is left out. Section D has one card per question in mock/questions/; each card links to the interview
room on claude.ai (mock/app/artifact.json), and is left out while the room has no url."""
import json, pathlib, re, html
HERE = pathlib.Path(__file__).parent
OUT = HERE.parent.parent / "html"
MOCK = HERE.parents[2] / "mock"
PARTS = [("Section A: ML fundamentals", "The machine learning that the later sections use: how a neural network is trained, and how to read an A/B test. If you know both, start with Section B.",
          ["A1", "A2"]),
         ("Section B: the recommender system wiki", "The framework, in the order you build a system: the problem, the data, the features, the three modeling stages, evaluation and deployment, then the system as a whole.",
          ["B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8", "B9"]),
         ("Section C: interview designs", "Three design problems, each worked as one full design in the order of an interview answer: clarify, walk the design once end to end, then go deeper where the interviewer asks.",
          ["C1", "C2", "C3"]),
         ("Section D: live mock interviews", "One card per design question. A card opens the interview room on claude.ai. Claude plays an interviewer picked at random: it asks follow-up questions, keeps time, moves you on when an area runs long, and gives feedback at the end. Each reply uses the viewer's own Claude plan.",
          ["D"])]
esc = html.escape
def nid(num): return "n" + num.replace(".", "-")

def page_card(code):
    """A card read from the page alone (Section C): title from the h1, the line from the lede's first sentence."""
    page = next(iter(sorted(OUT.glob(f"{code}-*.html"))), None)
    if not page:
        return ""
    h = page.read_text()
    plain = lambda s: html.unescape(re.sub(r"<[^>]+>", "", s)).strip()
    title = plain(re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S).group(1))
    lede = re.search(r'<p class="lede">(.*?)</p>', h, re.S)
    line = re.split(r"(?<=\.)\s", plain(lede.group(1)))[0] if lede else ""
    mods = [(n.replace("-", "."), plain(t).split(" ", 1)[1]) for n, t in re.findall(r'<h2 id="s([ABC]\d+-\d+)">(.*?)</h2>', h)]
    ntop = len(re.findall(r'<h3 id="s[ABC]\d+-\d+-\d+">', h))
    items = "".join(f'<li><a href="{page.name}#s{n.replace(".", "-")}">{esc(n)} {esc(t)}</a></li>' for n, t in mods)
    return (f'<section class="card"><h2><a href="{page.name}">{esc(title)}</a></h2>'
            f'<p>{esc(line)}</p><p class="meta">{len(mods)} modules, {ntop} topics.</p><ul>{items}</ul></section>')

def mock_cards():
    """Section D: one card per mock/questions/NN-*.md, linking to the interview room at url#qNN."""
    room = MOCK / "app" / "artifact.json"
    url = json.loads(room.read_text()).get("url", "") if room.exists() else ""
    if not url.startswith("https://"):
        return ""
    cards = []
    for q in sorted((MOCK / "questions").glob("[0-9][0-9]-*.md")):
        title = re.search(r"^# Q\d+: (.+)$", q.read_text(), re.M)
        if title:
            num = q.name[:2]
            cards.append(f'<section class="card"><h2><a href="{esc(url)}#q{num}">Q{num} {esc(title.group(1).strip())}</a></h2></section>')
    return "".join(cards)

def section(code):
    if code == "D":
        return mock_cards()
    if not (HERE / f"{code}.md").exists():
        return page_card(code)
    text = (HERE / f"{code}.md").read_text()
    head = re.search(r"^# (\S+) (.*)$", text, re.M)
    why = re.search(r"^# .*\n> (.*)$", text, re.M)
    mods = re.findall(r"^## (\S+) (.*?)(?:\s*\[[^\]]*\])?\s*$", text, re.M)
    ntop = len(re.findall(r"^### ", text, re.M))
    page = next(iter(sorted(OUT.glob(f"{code}-*.html"))), None)
    if page and not list((OUT.parent / "md").glob(f"{code}*.md")):
        # a page kept as HTML (B1 since 2026-12-11) has its own modules, in learning order, so the
        # card lists the page's headings and not the outline's
        h = page.read_text()
        mods = [(n.replace("-", "."), html.unescape(re.sub(r"<[^>]+>", "", t)).split(" ", 1)[1])
                for n, t in re.findall(r'<h2 id="s([AB]\d+-\d+)">(.*?)</h2>', h)]
        ntop = len(re.findall(r'<h3 id="s[AB]\d+-\d+-\d+">', h))
    def link(target, text): return f'<a href="{target}">{text}</a>' if page else text
    items = "".join(f'<li>{link(page.name + "#s" + n.replace(".", "-") if page else "", esc(n) + " " + esc(t))}</li>'
                    for n, t in mods)
    title = link(page.name if page else "", f"{esc(head.group(1))} {esc(head.group(2))}")
    return (f'<section class="card"><h2>{title}</h2>'
            f'<p>{esc(why.group(1)) if why else ""}</p><p class="meta">{len(mods)} modules, {ntop} topics.</p>'
            f'<ul>{items}</ul></section>')

body = []
cards = 0
for title, lede, codes in PARTS:
    secs = [s for s in (section(c) for c in codes) if s]
    cards += len(secs)
    if not secs:
        continue
    body.append(f"<h2 class=\"part\">{esc(title)}</h2><p>{esc(lede)}</p><div class=\"cards\">" + "".join(secs) + "</div>")

page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>RecSys Lab</title>
<link rel="stylesheet" href="assets/style.css">
<style>
.card ul{{margin:.4em 0 0;padding-left:1.1em;font-size:.92em}}
.card li{{margin:.15em 0}}
.card .meta{{font-size:.85em;opacity:.75;margin:.2em 0}}
h2.part{{margin-top:1.6em}}
</style>
</head>
<body>
<header class="top"><a class="home" href="index.html">RecSys Lab</a>
<nav class="pn"><span></span><span></span></nav></header>
<div class="layout wide">
<main class="doc">
<h1>RecSys Lab</h1>
<p class="lede">Learn, design and practice multi-stage recommendation.</p>
<p>The site has four sections. Section A teaches the ML fundamentals: how a neural network is trained, and how to read an A/B test. Section B is the recommender system wiki, from the problem to deployment. Section C works three design problems the way an interview runs them. Section D runs live mock interviews on design questions, with Claude as the interviewer. Each card in Sections A to C is one lesson page with worked examples, figures and questions; read them in order the first time.</p>
{"".join(body)}
<nav class="pn bottom"><span></span><span></span></nav>
</main>
</div>
<script src="assets/site.js"></script>
</body>
</html>
"""
(OUT / "index.html").write_text(page)
print("index.html written:", cards, "pages")
