#!/usr/bin/env python3
"""Build the local learning site:  learn/md/*.md  ->  learn/html/*.html

No dependencies. Run from anywhere:   python3 learn/build.py
The index page comes from learn/authoring/new-outline/make_index.py, which this build runs at the end.
Then open learn/html/index.html in a browser. Styles and scripts live in learn/html/assets/.

PAGES. Files sharing a page prefix (A1, A2, B1-B9) form one page, in name order: B4a-retrieval.md and
B4b-retrieval.md become B4-retrieval.html. Only the first file of a page has the "# " title.

MARKDOWN SUBSET the sources may use
  # / ## / ### / ####    headings. A leading number ("B4.2.1 Title") becomes the anchor id sB4-2-1.
  paragraphs, **bold**, *italic*, `code`, [text](url). No inline HTML inside a paragraph.
  - bullets / 1. numbered, nested by indenting 2+ spaces. Continuation lines indented.
  | tables | with a |---| separator row. No "|" inside a cell.
  ``` fenced code ```   for ASCII diagrams, formulas and pseudo-code.
  > blockquote. A first line "> KEY:", "> EXAMPLE:", "> WHY:", "> NOTE:", "> PITFALL:", "> WEAK:" or
    "> FIXED:" makes a labelled callout. Callouts may hold paragraphs, lists and tables.
  Raw HTML blocks: a line starting at column 0 with <figure, <details, <div, <table, <svg, <script
    or <style is copied verbatim up to its matching closing tag. Inside <details><summary>..</summary>
    the body IS converted as markdown (used for "Check yourself" answers).
  "See B4.4.3" (also "See B4.6 and B4.8", "See B7") is turned into a link to that heading,
    on whichever page holds it.

STATIC PAGES. A page in html/ with no md source is kept as HTML (B1-problem.html since 2026-12-11; see
authoring/LEARNING-DESIGN.md). The build never rewrites it. It only updates the page's two navigation bars,
and the page's headings still count as targets for "See B1.2.3" on the other pages.
"""
import html, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
MD = ROOT / "md"
OUT = ROOT / "html"
SITE = "RecSys Lab"      # the one place that sets the site's name; the build writes it into every page
RAW_TAGS = ("figure", "details", "div", "table", "svg", "script", "style")
CALLOUTS = {"KEY": "Key idea", "EXAMPLE": "Example", "WHY": "Why it matters", "NOTE": "Note",
            "PITFALL": "Pitfall", "WEAK": "Known confusion", "FIXED": "Corrected"}
LIST_RE = re.compile(r"^(\s*)([-*]|\d+\.)\s+(.*)$")
BLOCK_START = re.compile(r"^(#{1,4}\s|```|>|\||<(" + "|".join(RAW_TAGS) + r")\b)")


def inline(s):
    s = html.escape(s, quote=False)
    out = []
    for p in re.split(r"(`[^`]+`)", s):
        if len(p) > 1 and p.startswith("`") and p.endswith("`"):
            out.append("<code>" + p[1:-1] + "</code>")
            continue
        p = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", r'<a href="\2">\1</a>', p)
        p = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", p)
        p = re.sub(r"(?<![*\w])\*([^*\s][^*]*?)\*(?![*\w])", r"<em>\1</em>", p)
        out.append(p)
    return "".join(out)


def indent_of(line):
    return len(line) - len(line.lstrip(" "))


class Page:
    def __init__(self):
        self.toc = []
        self.used = {}

    def hid(self, title):
        m = re.match(r"([ABC]?\d+(?:\.\d+)*)\s", title + " ")
        base = "s" + m.group(1).replace(".", "-") if m else \
            "h-" + (re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:48] or "x")
        n = self.used.get(base, 0)
        self.used[base] = n + 1
        return base if n == 0 else f"{base}-{n + 1}"


def parse_list(lines, i):
    m = LIST_RE.match(lines[i])
    base = len(m.group(1))
    ordered = m.group(2)[0].isdigit()
    start = int(m.group(2)[:-1]) if ordered else 1
    items = []
    while i < len(lines):
        line = lines[i]
        m = LIST_RE.match(line)
        if m and len(m.group(1)) == base and m.group(2)[0].isdigit() == ordered:
            items.append([m.group(3), ""])
            i += 1
            continue
        if not line.strip():
            j = i + 1
            while j < len(lines) and not lines[j].strip():
                j += 1
            nxt = LIST_RE.match(lines[j]) if j < len(lines) else None
            if j < len(lines) and items and (indent_of(lines[j]) > base or
                                             (nxt and len(nxt.group(1)) == base and nxt.group(2)[0].isdigit() == ordered)):
                i = j
                continue
            break
        if indent_of(line) > base and items:
            if LIST_RE.match(line):
                sub, i = parse_list(lines, i)
                items[-1][1] += sub
            else:
                items[-1][0] += " " + line.strip()
                i += 1
            continue
        break
    tag = "ol" if ordered else "ul"
    attr = f' start="{start}"' if ordered and start != 1 else ""
    return f"<{tag}{attr}>" + "".join(f"<li>{inline(t)}{sub}</li>" for t, sub in items) + f"</{tag}>\n", i


def parse_table(rows):
    def cells(r):
        r = r.strip()
        r = r[1:] if r.startswith("|") else r
        r = r[:-1] if r.endswith("|") else r
        return [c.strip() for c in r.split("|")]
    head = cells(rows[0])
    has_sep = len(rows) > 1 and re.match(r"^\s*\|?\s*:?-{2,}", rows[1])
    body = [cells(r) for r in rows[(2 if has_sep else 1):]]
    h = '<div class="tbl"><table><thead><tr>' + "".join(f"<th>{inline(c)}</th>" for c in head) + "</tr></thead><tbody>"
    for r in body:
        h += "<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>"
    return h + "</tbody></table></div>\n"


def convert(text, page, top=True):
    lines = text.split("\n")
    out = []
    i = 0
    while i < len(lines):
        line = lines[i]
        s = line.strip()
        if not s:
            i += 1
            continue
        m = re.match(r"^<(" + "|".join(RAW_TAGS) + r")\b", line)
        if m:
            tag = m.group(1)
            block, depth = [], 0
            while True:
                if i >= len(lines):
                    sys.exit(f"ERROR: unclosed <{tag}> block starting: {block[0][:60] if block else line[:60]}")
                cur = lines[i]
                block.append(cur)
                depth += len(re.findall(r"<" + tag + r"\b", cur)) - len(re.findall(r"</" + tag + r">", cur))
                i += 1
                if depth <= 0:
                    break
            if tag == "details" and len(block) > 2 and "</summary>" in block[0]:
                out.append(block[0] + "\n" + convert("\n".join(block[1:-1]), page, False) + block[-1] + "\n")
            else:
                out.append("\n".join(block) + "\n")
            continue
        if s.startswith("```"):
            i += 1
            code = []
            while i < len(lines) and not lines[i].strip().startswith("```"):
                code.append(lines[i])
                i += 1
            i += 1
            out.append("<pre><code>" + html.escape("\n".join(code), quote=False) + "</code></pre>\n")
            continue
        m = re.match(r"^(#{1,4})\s+(.*)$", s)
        if m:
            lv, title = len(m.group(1)), m.group(2).strip()
            hid = page.hid(title)
            if top and lv in (2, 3):
                page.toc.append((lv, hid, title))
            num = re.match(r"(\d+(?:\.\d+)*)\s+(.*)", title)
            shown = f'<span class="num">{num.group(1)}</span> {inline(num.group(2))}' if num else inline(title)
            out.append(f'<h{lv} id="{hid}">{shown}</h{lv}>\n')
            i += 1
            continue
        if s.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append(lines[i])
                i += 1
            out.append(parse_table(rows))
            continue
        if LIST_RE.match(line):
            h, i = parse_list(lines, i)
            out.append(h)
            continue
        if s.startswith(">"):
            q = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                q.append(re.sub(r"^\s*>\s?", "", lines[i]))
                i += 1
            m = re.match(r"^\*{0,2}(" + "|".join(CALLOUTS) + r")\*{0,2}:\*{0,2}\s*(.*)$", q[0])
            if m:
                q[0] = m.group(2)
                inner = convert("\n".join(q), page, False)
                out.append(f'<aside class="co co-{m.group(1).lower()}"><div class="co-k">{CALLOUTS[m.group(1)]}</div>{inner}</aside>\n')
            else:
                out.append("<blockquote>" + convert("\n".join(q), page, False) + "</blockquote>\n")
            continue
        para = []
        while i < len(lines) and lines[i].strip() and not BLOCK_START.match(lines[i].strip()) \
                and not LIST_RE.match(lines[i]) and not re.match(r"^<(" + "|".join(RAW_TAGS) + r")\b", lines[i]):
            para.append(lines[i].strip())
            i += 1
        out.append(f"<p>{inline(' '.join(para))}</p>\n")
    return "".join(out)


SEE_RE = re.compile(r"\b([Ss]ee (?:also )?(?:section )?)([ABC]?\d+(?:\.\d+){0,3})(?![\w%])"
                    r"((?:(?:,\s*|\s+and\s+|\s+or\s+)[ABC]?\d+(?:\.\d+){0,3}(?![\w%]))*)")
SKIP_TAGS = ("script", "svg", "code", "pre", "a", "h1", "h2", "h3", "h4", "style", "summary")


def link_refs(body, here, where):
    """Turn 'See 4.4.3' into links, only in plain text outside tags that must not change."""
    def num_link(num):
        hid = "s" + num.replace(".", "-")
        page = where.get(hid)
        if not page:
            return num
        href = f"#{hid}" if page == here else f"{page}#{hid}"
        return f'<a class="ref" href="{href}">{num}</a>'

    def sub(m):
        rest = re.sub(r"[ABC]?\d+(?:\.\d+){0,3}", lambda k: num_link(k.group(0)), m.group(3))
        return m.group(1) + num_link(m.group(2)) + rest

    # scripts, svg, pre and style are set aside whole first: their text can contain "<" or
    # "See 4.4.3", and a link inserted there would break a figure
    kept = []

    def stash(m):
        kept.append(m.group(0))
        return f"\x00{len(kept) - 1}\x00"
    body = re.sub(r"<(script|svg|pre|style)\b.*?</\1>", stash, body, flags=re.S)
    parts = re.split(r"(<[^>]+>)", body)
    skip = 0
    for k, p in enumerate(parts):
        if p.startswith("<"):
            t = re.match(r"</?\s*([a-zA-Z0-9]+)", p)
            if t and t.group(1).lower() in SKIP_TAGS and not p.endswith("/>"):
                skip = max(skip + (-1 if p.startswith("</") else 1), 0)
        elif skip == 0 and p:
            parts[k] = SEE_RE.sub(sub, p)
    return re.sub(r"\x00(\d+)\x00", lambda m: kept[int(m.group(1))], "".join(parts))


TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<link rel="stylesheet" href="assets/style.css">
</head>
<body>
<header class="top"><a class="home" href="index.html">{site}</a>
<nav class="pn">{prev}{next}</nav></header>
<div class="layout{wide}">
{toc}<main class="doc">
{body}
<nav class="pn bottom">{prev}{next}</nav>
</main>
</div>
<script src="assets/site.js"></script>
</body>
</html>
"""


def static_pages(md_keys):
    """Pages kept as HTML with no md source: their title, and their heading ids as link targets."""
    out = []
    for f in sorted(OUT.glob("[ABC][0-9]-*.html")):
        if f.name[:2] in md_keys:
            continue
        text = f.read_text()
        m = re.search(r"<h1[^>]*>(.*?)</h1>", text, flags=re.S)
        title = html.unescape(re.sub(r"<[^>]+>", "", m.group(1))).strip() if m else f.stem
        out.append({"key": f.name[:2], "name": f.name, "title": title, "text": "", "static": True,
                    "ids": re.findall(r'<h[1-4] id="(s[^"]+)"', text)})
    return out


def page_name(first_md):
    return re.sub(r"^([ABC]\d)[a-z]?-", r"\1-", first_md.stem) + ".html"


def build():
    groups = {}
    for f in sorted(MD.glob("*.md")):
        m = re.match(r"^([ABC]\d)[a-z]?-", f.name)
        if not m:
            continue
        groups.setdefault(m.group(1), []).append(f)
    pages = []
    for key in sorted(groups):
        text = "\n\n".join(f.read_text() for f in groups[key])
        bad = sorted({c for c in text if ord(c) > 127})
        if bad:
            print(f"WARNING: non-ASCII characters in page {key}: {bad}")
        m = re.search(r"^#\s+(.*)$", text, flags=re.M)
        title = m.group(1).strip() if m else groups[key][0].stem
        pg = Page()
        body = convert(text, pg)
        pages.append({"key": key, "name": page_name(groups[key][0]), "title": title, "text": text, "body": body, "page": pg})
    pages = sorted(pages + static_pages(set(groups)), key=lambda p: p["key"])
    where = {}
    for p in pages:
        for hid in (p["ids"] if p.get("static") else p["page"].used):
            if hid.startswith("s"):
                where.setdefault(hid, p["name"])
    OUT.mkdir(exist_ok=True)
    for n, p in enumerate(pages):
        prev = f'<a href="{pages[n-1]["name"]}">&larr; {html.escape(pages[n-1]["title"])}</a>' if n else "<span></span>"
        nxt = f'<a href="{pages[n+1]["name"]}">{html.escape(pages[n+1]["title"])} &rarr;</a>' if n + 1 < len(pages) else "<span></span>"
        if p.get("static"):
            f = OUT / p["name"]
            old = f.read_text()
            new = re.sub(r'(<nav class="pn(?: bottom)?">).*?(</nav>)', lambda m: m.group(1) + prev + nxt + m.group(2), old, flags=re.S)
            new = re.sub(r'(<a class="home" href="index.html">)[^<]*(</a>)', lambda m: m.group(1) + SITE + m.group(2), new)
            new = re.sub(r'(<title>[^<]* - )[^<]*(</title>)', lambda m: m.group(1) + SITE + m.group(2), new, count=1)
            if new != old:
                f.write_text(new)
            print(f"{p['name']:42s} static HTML: modules {len(re.findall(r'<h2 id=.s', old)):2d}  topics "
                  f"{len(re.findall(r'<h3 id=.s', old)):3d}  figures {old.count('<figure'):3d}  (only its navigation and the site name are rebuilt)")
            continue
        body = link_refs(p["body"], p["name"], where)
        toc = "".join(f'<a class="l{lv}" href="#{hid}">{inline(t)}</a>' for lv, hid, t in p["page"].toc)
        (OUT / p["name"]).write_text(TEMPLATE.format(
            title=html.escape(f"{p['title']} - {SITE}"), site=SITE, prev=prev, next=nxt, wide="",
            toc=f'<aside class="toc"><div class="toc-h">On this page</div>{toc}</aside>\n', body=body))
        t = p["page"].toc
        print(f"{p['name']:42s} modules {sum(1 for x in t if x[0] == 2):2d}  topics {sum(1 for x in t if x[0] == 3):3d}"
              f"  figures {body.count('<figure'):3d}  words {len(p['text'].split()):6d}")
    mk = ROOT / "authoring/new-outline/make_index.py"
    if mk.exists():
        # the index of the reorganized notes (Sections A and B) comes from the outline, not from this build
        import runpy
        runpy.run_path(str(mk), run_name="__main__")
        return
    cards = ""
    for p in pages:
        mods = re.findall(r"^##\s+([ABC]?\d+\.\d+)\s+(.*)$", p["text"], flags=re.M)
        m = re.search(r"^#\s+.*\n+([^#<>\n|`-].*)$", p["text"], flags=re.M)
        lede = inline(m.group(1).strip()) if m else ""
        items = "".join(f'<li><a href="{p["name"]}#s{num.replace(".", "-")}"><span class="num">{num}</span> {inline(t)}</a></li>'
                        for num, t in mods)
        cards += f'<section class="card"><h2><a href="{p["name"]}">{html.escape(p["title"])}</a></h2><p>{lede}</p><ol>{items}</ol></section>\n'
    body = (f"<h1>{SITE}</h1>\n<p class=\"lede\">Section A (A1, A2) is the ML fundamentals; Section B (B1-B9) is the recommender system wiki, from the problem to production. A1 to B9 are one page each. "
            "Each page teaches its topics in order, with worked examples and figures. Read the pages in order the first "
            f"time, because each one builds on the one before.</p>\n<div class=\"cards\">{cards}</div>")
    (OUT / "index.html").write_text(TEMPLATE.format(title=SITE, site=SITE, prev="<span></span>",
                                                    next="<span></span>", wide=" wide", toc="", body=body))
    print(f"index.html: {len(pages)} pages")


if __name__ == "__main__":
    build()
