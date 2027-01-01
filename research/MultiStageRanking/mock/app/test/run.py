"""Test the interview room without claude.ai: run one whole session in headless Chrome against a fake Claude.
  python3 mock/app/test/run.py               # prints one PASS or FAIL line per check, then any console errors
  python3 mock/app/test/run.py --shots DIR   # also saves screenshots: wide in both themes, and phone width
stub.js is the fake window.claude: it records each call and answers with the replies drive.js queues, and
fakes the dictation, tts and downloads capabilities and the computer's own voices. drive.js plays the candidate: it answers, pastes an image, talks and
ends a turn with Enter, draws on the board, moves and zooms it, types labels of several lines, turns on the
interviewer's voice, asks for a hint, types commands, jumps the clock forward to fire the room's time lines,
ends the session and opens the feedback. Then it starts
each question with each interviewer in turn, and runs a short session of the second question, and of each
question with its own signals, up to the feedback. For a question with its own time plan it checks the clock line.
It checks where the deep dives fall and that the candidate sees none of it, and it plays whole rounds in an order of the
candidate's own, with returns, in which the interviewer only does what the clock line says: the room has to move nobody
between the areas, and to say only the persona's own reminders of the time.
It also saves the log of a few sessions. The files go through mock/logs/collect.py here, from a temporary folder to
another one. Two short runs of their own cover a viewer who turned reading aloud off and a view that cannot save files.
?iv=N makes the first Start pick interviewer N (0 is the first).
The test page is built in a temporary folder, so nothing here changes. Uses the Chrome that learn/check.py uses."""
import json, pathlib, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = pathlib.Path(__file__).parent
APP = HERE.parent
COLLECT = APP.parent / "logs" / "collect.py"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def chrome(args, url, budget):
    prof = tempfile.mkdtemp(prefix="room-")
    try:
        return subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                               f"--user-data-dir={prof}", "--hide-scrollbars", f"--virtual-time-budget={budget}", *args, url],
                              capture_output=True, text=True, timeout=240)
    finally:
        shutil.rmtree(prof, ignore_errors=True)


def through_collect(files, work):
    """The files the room saved, through mock/logs/collect.py: PASS and FAIL lines."""
    down, logs, out = work / "down", work / "logs", []
    down.mkdir(), logs.mkdir()

    def ok(name, cond, extra=""):
        out.append(("PASS " if cond else "FAIL ") + name + ("" if cond else f" :: {extra}"[:600]))

    def put(f):
        p, n = down / f["filename"], 0
        while p.exists():                                   # as a browser names a second file with the same name
            n += 1
            p = down / f["filename"].replace(".md", f" ({n}).md")
        p.write_text(f["data"], encoding="utf-8")
        return p

    def run():
        r = subprocess.run([sys.executable, str(COLLECT), "--from", str(down), "--to", str(logs)], capture_output=True, text=True)
        return r.stdout + r.stderr

    for f in files:
        put(f)
    # files that only look like a log: the user's own notes, a name that leads out of the folder, and a picture that is none
    line = files[0]["data"].rsplit("<!-- mock-log ", 1)[1]
    others = {"mock-notes.md": "# My notes\n\n<!-- mock-log {} -->\n", "mock-out.md": "<!-- mock-log " + line.replace(f'"name":"{files[0]["filename"][5:-3]}"', '"name":"../out"'),
              "mock-picture.md": "<!-- mock-log " + re.sub(r'"board":"[^"]*"', '"board":"data:image/png;base64,AAAA"', line)}
    assert all('"name":"../out"' in t or k != "mock-out.md" for k, t in others.items())
    for name, t in others.items():
        (down / name).write_text(t)
    said = run()
    names = sorted(p.name for p in logs.glob("2*.md"))
    stem = files[0]["filename"][len("mock-"):-len(".md")]
    ok("collect: each log is moved, and a second version of a session keeps both", [n for n in names if stem in n] == [f"{stem}-2.md", f"{stem}.md"] and len(names) == len(files), f"{names} {said}")
    ok("collect: only the logs leave the folder", sorted(p.name for p in down.iterdir()) == sorted(others) and all(f"not a log of the room: {n}" in said for n in others) and not (work / "out.md").exists(), f"{[p.name for p in down.iterdir()]} {said}")
    one = (logs / f"{stem}-2.md").read_text()
    png = (logs / f"{stem}-2.png").read_bytes()
    ok("collect: the board becomes a picture beside the log", png.startswith(b"\x89PNG") and int.from_bytes(png[16:20], "big") > 700 and f"![The board at the end of the session]({stem}-2.png)\n\nIts typed text" in one and "base64" not in one, one[-700:])
    ok("collect: nothing else in the log changes", one.count("\n") == files[1]["data"].count("\n") + 2 or one.count("\n") == files[0]["data"].count("\n") + 2, f"{one.count(chr(10))} {[f['data'].count(chr(10)) for f in files[:2]]}")
    table = (logs / "README.md").read_text()
    ok("collect: the table has a row for each log, the newest first", table.count("\n| [") == len(files) and f"]({stem}.md) | Q01 " in table and "| Morgan, the all-rounder | hire | 3.4 |" in table and "| no feedback | - |" in table and "| Evaluation drills --> then A/B tests. |" in table and "| Signal | Score | Time used |" in table, table)
    before = {p.name: p.read_bytes() for p in logs.iterdir()}
    again = put(files[0])
    said = run()
    ok("collect: a log that is here already stays in the folder, and nothing is overwritten", again.exists() and "already in the log" in said and {p.name: p.read_bytes() for p in logs.iterdir()} == before, said)
    again.write_text(files[0]["data"].replace("Nothing", "nothing").replace("## Transcript\n", "## Transcript\n\nIt\u2019s \u201cfine\u201d \u2014 5 \u2192 6\n"), encoding="utf-8")
    said = run()
    ok("collect: typed quotes and dashes become plain ASCII", 'It\'s "fine" - 5 -> 6\n' in (logs / f"{stem}-3.md").read_text(encoding="utf-8") and not again.exists(), said)
    # a log saved before the scores: its data line has no "score", and its feedback has levels in words
    scored = next(f for f in files if '"score":"3.4"' in f["data"])
    older = scored["filename"][5:-3][:11] + "0001" + scored["filename"][5:-3][15:]
    (down / f"mock-{older}.md").write_text(scored["data"].replace('"score":"3.4",', "").replace(scored["filename"][5:-3], older).replace("- Overall score: 3.4 of 5\n", ""), encoding="utf-8")
    said = run()
    table = (logs / "README.md").read_text()
    ok("collect: a log saved before the scores is still a log, with no score in the table", (logs / f"{older}.md").exists() and re.search(r"\]\(" + re.escape(older) + r"\.md\) \| Q01 [^\n]*\| hire \| - \| ", table) is not None and "| hire | 3.4 |" in table, said + table)
    return out


def main():
    work = pathlib.Path(tempfile.mkdtemp(prefix="room-test-"))
    try:
        page = (APP / "index.html").read_text()
        page = re.sub(r'<link[^>]+fonts\.(googleapis|gstatic)[^>]*>\n?', '', page)   # no network in the test
        page = page.replace('<script src="data.js"></script>', '<script src="stub.js"></script>\n<script src="data.js"></script>')
        page = page.replace('</body>', '<script src="drive.js"></script>\n</body>')
        (work / "index.html").write_text(page)
        for f in ("stub.js", "drive.js"):
            shutil.copy(HERE / f, work / f)
        shutil.copy(APP / "data.js", work / "data.js")
        url = (work / "index.html").as_uri()

        # the whole session uses about 170 of these 300 seconds of the page's own time
        with ThreadPoolExecutor(3) as pool:
            runs = list(pool.map(lambda a: chrome(["--enable-logging=stderr", "--v=0", "--dump-dom", "--window-size=1280,800"], url + a[0] + "#q01", a[1]),
                                 [("", 300000), ("?off=1&iv=2", 20000), ("?off=2&iv=2&nodown", 20000)]))
        ok = True
        for r in runs:
            m = re.search(r'<pre id="__out">(.*?)</pre>', r.stdout, re.S)
            out = html_text(m.group(1)) if m else "NO OUTPUT: the driver did not finish"
            print(out)
            console = [l.split("] ", 1)[-1][:300] for l in r.stderr.splitlines() if "CONSOLE" in l]
            for c in console:
                print("CONSOLE", c)
            ok = ok and m is not None and "FAIL" not in out and "EXCEPTION" not in out and "ERRORS: []" in out and not console
        files = re.search(r'<pre id="__files">(.*?)</pre>', runs[0].stdout, re.S)
        files = json.loads(html_text(files.group(1))) if files else []
        logs = through_collect(files, work) if len(files) > 2 else ["FAIL collect: the page saved no files"]
        print("\n".join(logs))
        ok = ok and not any(l.startswith("FAIL") for l in logs)

        if "--shots" in sys.argv:
            shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]).resolve()
            shots.mkdir(parents=True, exist_ok=True)
            jobs = []
            # stop=N ends the driver after step N; theme sets data-theme the way the viewer does
            for name, query in [("start", "?stop=1&theme=light"), ("box", "?stop=3.5&theme=light"), ("room", "?stop=6&theme=light"), ("room-dark", "?stop=6&theme=dark"),
                                ("talk", "?stop=6.2&theme=light"), ("board-empty", "?stop=6.3&theme=light"), ("board", "?stop=6.4&theme=light"), ("board-dark", "?stop=6.4&theme=dark"),
                                ("board-label", "?stop=6.43&theme=light"), ("board-zoom", "?stop=6.45&theme=light"), ("board-zoom-dark", "?stop=6.45&theme=dark"),
                                ("voice", "?stop=6.5&theme=light"), ("voice-dark", "?stop=6.5&theme=dark"), ("your-turn", "?stop=6.7&theme=light"), ("your-turn-dark", "?stop=6.7&theme=dark"), ("riley", "?stop=2&iv=1&theme=light"), ("remind", "?stop=11&theme=light"), ("remind-dark", "?stop=11&theme=dark"),
                                ("end", "?stop=12&theme=light"), ("feedback", "?stop=13&theme=light"), ("saved", "?stop=13.5&theme=light"), ("saved-dark", "?stop=13.5&theme=dark"),
                                ("start-q02", "?stop=1&theme=light"), ("open-q02", "?stop=2&theme=light"),
                                ("signals", "?stop=17&theme=light"), ("signals-dark", "?stop=17&theme=dark"), ("time", "?stop=21&theme=light"), ("time-dark", "?stop=21&theme=dark")]:
                # the signals shot is tall, so that it shows the whole feedback, down to the red flags
                jobs.append(([f"--window-size=1280,{2000 if name.startswith('signals') else 800}", f"--screenshot={shots / (name + '.png')}", "--force-prefers-reduced-motion"],
                             url + query + ("#q02" if name.endswith("-q02") else "#q01"), 200000))
            # headless Chrome lays a narrow window out at 500px, so a phone is a 390px iframe, and a pane beside a chat is 720px
            for name, query, w, h in [("phone-room", "?stop=6&theme=light", 390, 844), ("phone-box", "?stop=3.5&theme=dark", 390, 844), ("phone-feedback", "?stop=13&theme=dark", 390, 844), ("phone-saved", "?stop=13.5&theme=light", 390, 844),
                                      ("phone-board", "?stop=6.4&theme=light", 390, 844), ("phone-board-zoom", "?stop=6.45&theme=light", 390, 844), ("pane-board", "?stop=6.4&theme=dark", 720, 800),
                                      ("phone-voice", "?stop=6.5&theme=light", 390, 844), ("phone-your-turn", "?stop=6.7&theme=light", 390, 844), ("phone-remind", "?stop=11&theme=light", 390, 844)]:
                wrap = work / f"wrap-{name}.html"
                wrap.write_text(f'<!DOCTYPE html><html><body style="margin:0;background:#888"><iframe src="index.html{query}#q01" '
                                f'style="width:{w}px;height:{h}px;border:0;display:block"></iframe></body></html>')
                jobs.append(([f"--window-size={max(500, w + 20)},{h}", f"--screenshot={shots / (name + '.png')}", "--force-prefers-reduced-motion"],
                             wrap.as_uri(), 200000))
            with ThreadPoolExecutor(6) as pool:        # each one is a Chrome of its own
                list(pool.map(lambda job: chrome(*job), jobs))
            print("screenshots in", shots)
        print("room test:", "OK" if ok else "FAILED")
        return 0 if ok else 1
    finally:
        shutil.rmtree(work, ignore_errors=True)


def html_text(s):
    return s.replace("&gt;", ">").replace("&lt;", "<").replace("&quot;", '"').replace("&#39;", "'").replace("&amp;", "&")


if __name__ == "__main__":
    sys.exit(main())
