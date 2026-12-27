#!/usr/bin/env python3
"""Check the learning notes. Run build.py first.

  python3 learn/check.py                     static checks on learn/md + link check on learn/html
  python3 learn/check.py --render            also load every page in headless Chrome: JavaScript
                                             errors, and figures whose <svg> stayed empty
  python3 learn/check.py --shots DIR         also save one PNG per figure into DIR, to look at
  options:  --page 04     only pages whose file name starts with 04
            --dark        screenshots in dark mode

Static checks: plain ASCII, figure ids unique and prefixed "viz-", figure scripts parse
(node --check), and a style lint. Lint lines are warnings: they point at sentences to reread
(LaTeX, cleft sentences, idioms the user has banned, interview framing), not at certain errors.
Interview framing is allowed on the Section C pages (C1-C3), which are interview designs by the user's
request (2026-12-11), so that lint rule skips them.

Pages kept as HTML with no md source (B1 since 2026-12-11, the other tree pages as they are converted)
get the same checks on the HTML. A page that holds a tree (<script type="application/json"
id="tree-data">) also gets the tree checks: its headings follow the tree, each topic's "Builds on" line
names its parent, and no text points forward. Forward means a later topic of the same page, or a page
after this one in the site order (ORDER: A1, A2, B1, ..., B9, C1, C2, C3): the page may not mention a later page
or link to it, outside its Source lines. So B4 may cite B2.3.1 and must not name B5. See
learn/authoring/LEARNING-DESIGN.md.
"""
import argparse, html, json, pathlib, re, shutil, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent
MDDIR, OUT = ROOT / "md", ROOT / "html"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
LINT = [
    (r"\$[A-Za-z\\]|\\(frac|sum|cdot|alpha|beta|tau|sigma|mathbf|left|right)\b", "LaTeX: write formulas in plain ASCII"),
    (r"\b[Ii]t is (the |this |that )?\w+( \w+)? that\b", "cleft sentence ('It is X that Y'): say it directly"),
    (r"\bWhat matters (is|here)\b", "cleft sentence ('What matters is'): say it directly"),
    (r"\b[Nn]ot [^.;]{1,40}, but\b", "contrast construction ('Not X, but Y'): two flat sentences"),
    (r"\b(load-bearing|bites|gamed|closes the loop|smuggl\w+|calcif\w+|amputat\w+|adjudicat\w+|foreclos\w+|"
     r"lands?|landed|surfaced?|fires?|fired|the metric moves|sweet spot|silver bullet|under the hood|"
     r"the punchline|the catch|magic)\b", "idiom or word with two meanings: use the literal word"),
    (r"\b[Ii]nterview", "interview framing is not used in these notes"),
]


def static_pages():
    """Pages in html/ with no md source: they are edited as HTML, so they are checked as HTML."""
    md = {f.name[:2] for f in MDDIR.glob("[ABC][0-9]*.md")}
    return [f for f in sorted(OUT.glob("[ABC][0-9]-*.html")) if f.name[:2] not in md]


def doc_text(t):
    """The teaching text of an HTML page, one block per line: no figures, code, tables or scripts."""
    m = re.search(r'<main class="doc">(.*)</main>', t, flags=re.S)
    t = m.group(1) if m else t
    t = re.sub(r"<(figure|pre|script|style|svg|table|nav)\b.*?</\1>", "\n", t, flags=re.S)
    t = re.sub(r"</(p|li|h[1-4]|div|summary|aside)>|<br\s*/?>", "\n", t)
    return [html.unescape(x).strip() for x in re.sub(r"<[^>]+>", "", t).split("\n") if x.strip()]


def js_check(name, k, js):
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as tmp:
        tmp.write(js)
    r = subprocess.run(["node", "--check", tmp.name], capture_output=True, text=True)
    if r.returncode:
        msg = [x for x in r.stderr.splitlines() if "Error" in x]
        print(f"JS SYNTAX   {name} script #{k + 1}: {msg[0] if msg else r.stderr.strip()[:200]}")
        return False
    return True


def static_html_checks(prefix, ids):
    ok = True
    for f in static_pages():
        if not f.name.startswith(prefix):
            for fid in re.findall(r'<figure class="viz" id="([^"]+)"', f.read_text()):
                ids.setdefault(fid, f.name)
            continue
        t = f.read_text()
        for n, line in enumerate(t.split("\n"), 1):
            if any(ord(c) > 127 for c in line):
                print(f"NON-ASCII   {f.name}:{n}: {line.strip()[:90]}")
                ok = False
        for line in doc_text(t):
            for pat, why in LINT:
                if why.startswith("interview framing") and f.name.startswith("C"):
                    continue   # Section C is interview design, by the user's request
                if re.search(pat, line):
                    print(f"lint        {f.name}: {why}\n            {line[:110]}")
        for m in re.finditer(r"<figure\b([^>]*)>", t):
            attrs = m.group(1)
            fid = re.search(r'\bid="([^"]+)"', attrs)
            if 'class="viz"' not in attrs or not fid or not fid.group(1).startswith("viz-"):
                print(f"FIGURE      {f.name}: every <figure> needs class=\"viz\" and an id starting viz-: <figure{attrs}>")
                ok = False
                continue
            if fid.group(1) in ids:
                print(f"DUPLICATE   figure id {fid.group(1)} in {f.name} and {ids[fid.group(1)]}")
                ok = False
            ids[fid.group(1)] = f.name
        dup = sorted({x for x in re.findall(r'\bid="([^"]+)"', t) if re.findall(rf'\bid="{re.escape(x)}"', t)[1:]})
        for x in dup:
            print(f"DUPLICATE   id {x} appears twice in {f.name}")
            ok = False
        for k, (attrs, js) in enumerate(re.findall(r"<script\b([^>]*)>(.*?)</script>", t, flags=re.S)):
            if "application/json" in attrs:
                try:
                    json.loads(js)
                except ValueError as e:
                    print(f"JSON        {f.name} script #{k + 1}: {e}")
                    ok = False
            elif "src=" not in attrs:
                ok = js_check(f.name, k, js) and ok
        if 'id="tree-data"' in t:
            ok = tree_checks(f.name, t) and ok
    return ok


ORDER = ["A1", "A2", "B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8", "B9", "C1", "C2", "C3"]   # the site's reading order


def later_pages(name):
    """The codes of the pages after page `name` (a file name, such as B4-retrieval.html) in ORDER.
    B4 -> B5 ... C3. C3 -> none."""
    code = name[:2]
    return ORDER[ORDER.index(code) + 1:] if code in ORDER else []


def page_lines(main):
    """The text a reader sees in a page's main column, one block per line, for the later-page check:
    no scripts or styles, only the <text> and <title> of an SVG, and the aria-label of a figure.
    The Source lines (<p class="src">) are dropped, because they cite core by core's numbers, and so
    is the navigation bar at the bottom, because it links the next page by design."""
    def svg_text(m):
        label = re.match(r'<svg\b[^>]*?\baria-label="([^"]*)"', m.group(0))
        parts = [label.group(1)] if label else []
        parts += [x for _, x in re.findall(r"<(text|title)\b[^>]*>(.*?)</\1>", m.group(0), flags=re.S)]
        return "\n" + "\n".join(parts) + "\n"
    t = main.split('<nav class="pn bottom">')[0]
    t = re.sub(r"<(script|style)\b.*?</\1>", "\n", t, flags=re.S)
    t = re.sub(r'<p class="src">.*?</p>', "\n", t, flags=re.S)
    t = re.sub(r"<svg\b.*?</svg>", svg_text, t, flags=re.S)
    t = re.sub(r'<[^>]*\baria-label="([^"]*)"[^>]*>', lambda m: "\n" + m.group(1) + "\n", t)
    t = re.sub(r"</(p|li|h[1-4]|div|summary|aside|figcaption|td|th|tr|pre|text|title|button)>|<br\s*/?>", "\n", t)
    return [html.unescape(x).strip() for x in re.sub(r"<[^>]+>", "", t).split("\n") if x.strip()]


def tree_checks(name, t):
    """A tree page: the reader meets topics in tree order and is never sent forward.
    Errors: headings out of tree order, a "Builds on" line that is not the parent, a title that is
    a question, a module or topic with no "Question to answer" box under its heading (and its
    Builds-on line), a tree-data question (q) that differs from its box, a link to a later topic, and,
    outside the Source lines, a mention of a later page or a link to one. Later pages are the pages
    after this one in ORDER, so the check is relative to the page: A1 may not name A2 to B9, B5 may
    name A1 to B4 and not B6 to B9, and B9 may name every page of Sections A and B. Warning: a link to an earlier
    topic on another branch that tree-data does not list as a link (the graph at the end would miss
    it)."""
    ok = True
    D = json.loads(re.search(r'<script type="application/json" id="tree-data">(.*?)</script>', t, flags=re.S).group(1))
    nodes = [n["id"] for n in D["nodes"]]
    par = {n["id"]: n["p"] for n in D["nodes"]}
    pos = {x: i for i, x in enumerate(nodes)}

    def err(msg):
        nonlocal ok
        print(f"TREE        {name}: {msg}")
        ok = False
    roots = [x for x in nodes if par[x] is None]
    if len(roots) != 1 or len(set(nodes)) != len(nodes):
        err(f"tree-data needs unique ids and exactly one root, found roots {roots}")
        return False
    kids = {x: [y for y in nodes if par[y] == x] for x in nodes}
    dfs, stack = [], [roots[0]]
    while stack:
        x = stack.pop()
        dfs.append(x)
        stack.extend(reversed(kids[x]))
    if dfs != nodes:
        err("tree-data nodes must be in reading order: each parent, then its subtrees in order (depth first)")
    for x in nodes:
        if par[x] is not None and (par[x] not in pos or pos[par[x]] > pos[x]):
            err(f"{x}: its parent {par[x]} must come before it")
    edges = {(par[x], x) for x in nodes if par[x]}
    seen = set()
    for l in D["links"]:
        a, b = l["a"], l["b"]
        if a not in pos or b not in pos or pos[a] >= pos[b]:
            err(f"link {a} -> {b}: both must be topics, and {a} must come before {b}")
        if (a, b) in edges or (a, b) in seen or not l.get("why"):
            err(f"link {a} -> {b}: repeats a tree edge or another link, or has no reason")
        seen.add((a, b))
    links = seen
    main = re.search(r'<main class="doc">(.*)</main>', t, flags=re.S).group(1)
    heads = [(m.start(), m.group(2).replace("-", ".")[1:]) for m in re.finditer(r'<h([23]) id="(s[A-Z0-9-]+)"', main)]
    order = [h for _, h in heads]
    if order != nodes + [D["summary"]]:
        err(f"numbered headings {order} must be the tree-data nodes in order, then {D['summary']}")
    for m in re.finditer(r'<h3 id="(s[A-Z0-9-]+)">.*?</h3>\s*(<div class="dep">.*?</div>)?', main, flags=re.S):
        x = m.group(1).replace("-", ".")[1:]
        if x not in par:
            continue
        dep = re.search(r'href="#(s[A-Z0-9-]+)"', m.group(2) or "")
        if not dep or dep.group(1).replace("-", ".")[1:] != par[x]:
            err(f'{x}: the line after its heading must be <div class="dep">Builds on ... {par[x]}</div>')
    # titles are names; the question each module and topic answers sits in a box under the title
    qof = {n["id"]: " ".join(n.get("q", "").split()) for n in D["nodes"]}
    for m in re.finditer(r'<h([23]) id="(s[A-Z0-9-]+)">(.*?)</h\1>\s*(?:<div class="dep">.*?</div>\s*)?'
                         r'(<aside class="co co-goal"><div class="co-k">Question to answer</div>(.*?)</aside>)?',
                         main, flags=re.S):
        x = m.group(2).replace("-", ".")[1:]
        if x not in pos and x != D["summary"]:
            continue
        title = html.unescape(re.sub(r"<[^>]+>", "", m.group(3))).strip()
        if title.endswith("?"):
            err(f"{x}: a title is a name, not a question ({title}); put the question in the box under it")
        if not m.group(4):
            err(f'{x}: the heading (and its Builds-on line) must be followed by <aside class="co co-goal">, '
                f'the question to answer')
        elif x in qof and qof[x] != " ".join(html.unescape(re.sub(r"<[^>]+>", "", m.group(5))).split()):
            err(f"{x}: tree-data q must repeat the question in its box")
    ends = [p for p, h in heads if h == D["summary"]]
    teach = main[:ends[0]] if ends else main
    blank = lambda m: " " * len(m.group(0))   # keep offsets, so positions still match the headings
    scan = re.sub(r'<figure class="viz" id="viz-[^"]*-(map|graph)".*?</figure>', blank, teach, flags=re.S)
    scan = re.sub(r'<div class="dep">.*?</div>', blank, scan)
    for m in re.finditer(r'href="#(s[A-Z0-9-]+)"', scan):
        cur = [h for p, h in heads if p < m.start()]
        if not cur:
            continue
        here, target = cur[-1], m.group(1).replace("-", ".")[1:]
        if target not in pos:
            continue
        if pos[target] >= pos.get(here, len(nodes)):
            err(f"{here} links forward to {target}: a topic may use only what came before it")
            continue
        up, a = set(), here
        while a:
            up.add(a)
            a = par.get(a)
        if target not in up and (target, here) not in links:
            print(f"tree        {name}: {here} uses {target}, which is not its ancestor; add the link to tree-data")
    later = later_pages(name)
    if later:
        mention = re.compile(r"\b(" + "|".join(later) + r")(\.\d+)*\b")
        for line in page_lines(main):
            m = mention.search(line)
            if m:
                err(f"mentions a later page ({m.group(0)}): {line[:90]}")
        body = re.sub(r"<(script|style)\b.*?</\1>", " ", main.split('<nav class="pn bottom">')[0], flags=re.S)
        for m in re.finditer(r'href="([ABC]\d)-[^"]*"', re.sub(r'<p class="src">.*?</p>', " ", body, flags=re.S)):
            if m.group(1) in later:
                err(f"links to a later page: {m.group(0)}")
    return ok


def static_checks(prefix):
    ok, ids = True, {}
    for f in sorted(MDDIR.glob("*.md")):
        t = f.read_text()
        mine = f.name.startswith(prefix)
        in_raw = False
        for n, line in enumerate(t.split("\n"), 1):
            if not mine:
                continue
            if any(ord(c) > 127 for c in line):
                print(f"NON-ASCII   {f.name}:{n}: {line.strip()[:90]}")
                ok = False
            if re.match(r"^<(figure|script|svg|style)\b", line):
                in_raw = True
            if not in_raw and not line.lstrip().startswith(("```", "|")):
                for pat, why in LINT:
                    if re.search(pat, line):
                        print(f"lint        {f.name}:{n}: {why}\n            {line.strip()[:110]}")
            if re.match(r"^</(figure|script|svg|style)>", line):
                in_raw = False
        for m in re.finditer(r"<figure\b([^>]*)>", t):
            attrs = m.group(1)
            fid = re.search(r'\bid="([^"]+)"', attrs)
            if not mine and (not fid or 'class="viz"' not in attrs):
                continue
            if 'class="viz"' not in attrs or not fid or not fid.group(1).startswith("viz-"):
                print(f"FIGURE      {f.name}: every <figure> needs class=\"viz\" and an id starting viz-: <figure{attrs}>")
                ok = False
                continue
            if fid.group(1) in ids and (mine or ids[fid.group(1)].startswith(prefix)):
                print(f"DUPLICATE   figure id {fid.group(1)} in {f.name} and {ids[fid.group(1)]}")
                ok = False
            ids[fid.group(1)] = f.name
        for k, js in enumerate(re.findall(r"<script>(.*?)</script>", t, flags=re.S) if mine else []):
            ok = js_check(f.name, k, js) and ok
    return static_html_checks(prefix, ids) and ok


def link_checks(pages):
    ok = True
    # pages in subfolders count too, under their path relative to html/
    anchors = {p.relative_to(OUT).as_posix(): set(re.findall(r'\bid="([^"]+)"', p.read_text())) for p in OUT.rglob("*.html")}
    # overview.html builds its section, module and topic anchors in its script ("n" + number, dots as
    # dashes), so they are computed here from the outline it is built from
    if "overview.html" in anchors:
        for f in (ROOT / "authoring/new-outline").glob("[ABC][0-9].md"):
            for num in re.findall(r"^#{1,3} ([ABC]\d+(?:\.\d+)*) ", f.read_text(), flags=re.M):
                anchors["overview.html"].add("n" + num.replace(".", "-"))
    for p in pages:
        # links that a script builds at load time are checked by --render, not here
        text = re.sub(r"<script\b.*?</script>", "", p.read_text(), flags=re.S)
        for page, frag in re.findall(r'href="([^"#:]*\.html)?#([^"]+)"', text):
            target = page or p.name
            if target not in anchors:
                print(f"LINK        {p.name}: page {target} does not exist (yet)")
            elif frag not in anchors[target]:
                print(f"BROKEN LINK {p.name}: {target}#{frag}")
                ok = False
        for page in re.findall(r'href="([^"#:]+\.html)"', text):
            if page not in anchors:
                print(f"LINK        {p.name}: page {page} does not exist (yet)")
    return ok


def chrome(args, url):
    prof = tempfile.mkdtemp(prefix="chk-")
    try:
        return subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                               f"--user-data-dir={prof}", "--hide-scrollbars", "--virtual-time-budget=4000", *args, url],
                              capture_output=True, text=True, timeout=120)
    finally:
        shutil.rmtree(prof, ignore_errors=True)


def render_checks(pages):
    ok = True
    for p in pages:
        r = chrome(["--enable-logging=stderr", "--v=0", "--dump-dom"], p.resolve().as_uri())
        errs = [l for l in r.stderr.splitlines() if "CONSOLE" in l and ("Uncaught" in l or "Error" in l)]
        for e in errs:
            print(f"JS RUNTIME  {p.name}: {e.split('] ', 1)[-1][:220]}")
            ok = False
        dom = r.stdout
        figs = re.findall(r'<figure class="viz" id="([^"]+)"(.*?)</figure>', dom, flags=re.S)
        empty = [fid for fid, inner in figs if re.search(r"<svg\b[^>]*>\s*</svg>", inner)]
        for fid in empty:
            print(f"EMPTY SVG   {p.name}: figure {fid} has an <svg> with nothing drawn in it")
            ok = False
        print(f"rendered    {p.name}: {len(figs)} figures, {len(errs)} JS errors, {len(empty)} empty")
    return ok


def shots(pages, outdir, dark):
    outdir.mkdir(parents=True, exist_ok=True)
    css = (OUT / "assets" / "style.css").resolve().as_uri()
    tmpdir = pathlib.Path(tempfile.mkdtemp(prefix="figs-"))
    n = 0
    for p in pages:
        text = p.read_text()
        # a figure may read a data block that sits outside it (the tree page's tree-data)
        data = "".join(re.findall(r'<script type="application/json".*?</script>', text, flags=re.S))
        for m in re.finditer(r'<figure class="viz" id="([^"]+)".*?\n</figure>', text, flags=re.S):
            fid = m.group(1)
            page = (f'<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{css}">'
                    f'{"<style>:root{color-scheme:dark}</style>" if dark else "<style>:root{color-scheme:light}</style>"}</head>'
                    f'<body><main class="doc" style="padding:12px 16px;max-width:812px">{data}{m.group(0)}</main></body></html>')
            f = tmpdir / f"{fid}.html"
            f.write_text(page)
            png = outdir / f"{fid}{'-dark' if dark else ''}.png"
            chrome([f"--screenshot={png}", "--window-size=840,820"], f.resolve().as_uri())
            n += 1
    shutil.rmtree(tmpdir, ignore_errors=True)
    print(f"screenshots: {n} figures -> {outdir}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--render", action="store_true")
    ap.add_argument("--shots", type=pathlib.Path)
    ap.add_argument("--page", default="")
    ap.add_argument("--dark", action="store_true")
    a = ap.parse_args()
    ok = static_checks(a.page)
    pages = sorted(p for p in OUT.glob("*.html") if p.name.startswith(a.page) and p.name != "overview.html")
    ok = link_checks(pages) and ok
    if a.render or a.shots:
        if not pathlib.Path(CHROME).exists():
            sys.exit("Chrome not found; --render and --shots need Google Chrome")
    if a.render:
        ok = render_checks(pages) and ok
    if a.shots:
        shots(pages, a.shots, a.dark)
    print("check:", "OK" if ok else "FAIL", "(lint lines are warnings)")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
