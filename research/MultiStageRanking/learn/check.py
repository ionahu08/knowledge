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
"""
import argparse, pathlib, re, shutil, subprocess, sys, tempfile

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
            with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as tmp:
                tmp.write(js)
            r = subprocess.run(["node", "--check", tmp.name], capture_output=True, text=True)
            if r.returncode:
                msg = [x for x in r.stderr.splitlines() if "Error" in x]
                print(f"JS SYNTAX   {f.name} script #{k + 1}: {msg[0] if msg else r.stderr.strip()[:200]}")
                ok = False
    return ok


def link_checks(pages):
    ok = True
    # pages in subfolders (the dated archive) count too, under their path relative to html/
    anchors = {p.relative_to(OUT).as_posix(): set(re.findall(r'\bid="([^"]+)"', p.read_text())) for p in OUT.rglob("*.html")}
    # overview.html builds its section, module and topic anchors in its script ("n" + number, dots as
    # dashes), so they are computed here from the outline it is built from
    if "overview.html" in anchors:
        for f in (ROOT / "authoring/new-outline").glob("[AB][0-9].md"):
            for num in re.findall(r"^#{1,3} ([AB]\d+(?:\.\d+)*) ", f.read_text(), flags=re.M):
                anchors["overview.html"].add("n" + num.replace(".", "-"))
    for p in pages:
        for page, frag in re.findall(r'href="([^"#:]*\.html)?#([^"]+)"', p.read_text()):
            target = page or p.name
            if target not in anchors:
                print(f"LINK        {p.name}: page {target} does not exist (yet)")
            elif frag not in anchors[target]:
                print(f"BROKEN LINK {p.name}: {target}#{frag}")
                ok = False
        for page in re.findall(r'href="([^"#:]+\.html)"', p.read_text()):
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
        for m in re.finditer(r'<figure class="viz" id="([^"]+)".*?</figure>', p.read_text(), flags=re.S):
            fid = m.group(1)
            page = (f'<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{css}">'
                    f'{"<style>:root{color-scheme:dark}</style>" if dark else "<style>:root{color-scheme:light}</style>"}</head>'
                    f'<body><main class="doc" style="padding:12px 16px;max-width:812px">{m.group(0)}</main></body></html>')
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
