"""Test the interview room without claude.ai: run one whole session in headless Chrome against a fake Claude.
  python3 mock/app/test/run.py               # prints one PASS or FAIL line per check, then any console errors
  python3 mock/app/test/run.py --shots DIR   # also saves screenshots: wide in both themes, and phone width
stub.js is the fake window.claude: it records each call and answers with the replies drive.js queues, and
fakes the dictation and tts capabilities. drive.js plays the candidate: it answers, pastes an image, talks and
ends a turn with Enter, draws on the board, moves and zooms it, types labels of several lines, turns on the
interviewer's voice, asks for a hint, types commands, jumps the clock forward to fire the room's time lines,
ends the session and opens the feedback. Then it starts
each question with each interviewer in turn, and runs a short session of the second question, and of each
question with its own signals, up to the feedback. For a question with its own time plan it checks the clock line.
?iv=N makes the first Start pick interviewer N (0 is the first).
The test page is built in a temporary folder, so nothing here changes. Uses the Chrome that learn/check.py uses."""
import pathlib, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = pathlib.Path(__file__).parent
APP = HERE.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def chrome(args, url, budget):
    prof = tempfile.mkdtemp(prefix="room-")
    try:
        return subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                               f"--user-data-dir={prof}", "--hide-scrollbars", f"--virtual-time-budget={budget}", *args, url],
                              capture_output=True, text=True, timeout=240)
    finally:
        shutil.rmtree(prof, ignore_errors=True)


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

        # the whole session uses about 80 of these 180 seconds of the page's own time
        r = chrome(["--enable-logging=stderr", "--v=0", "--dump-dom", "--window-size=1280,800"], url + "#q01", 180000)
        m = re.search(r'<pre id="__out">(.*?)</pre>', r.stdout, re.S)
        out = html_text(m.group(1)) if m else "NO OUTPUT: the driver did not finish"
        print(out)
        console = [l.split("] ", 1)[-1][:300] for l in r.stderr.splitlines() if "CONSOLE" in l]
        for c in console:
            print("CONSOLE", c)
        ok = m is not None and "FAIL" not in out and "EXCEPTION" not in out and "ERRORS: []" in out and not console

        if "--shots" in sys.argv:
            shots = pathlib.Path(sys.argv[sys.argv.index("--shots") + 1]).resolve()
            shots.mkdir(parents=True, exist_ok=True)
            jobs = []
            # stop=N ends the driver after step N; theme sets data-theme the way the viewer does
            for name, query in [("start", "?stop=1&theme=light"), ("box", "?stop=3.5&theme=light"), ("room", "?stop=6&theme=light"), ("room-dark", "?stop=6&theme=dark"),
                                ("talk", "?stop=6.2&theme=light"), ("board-empty", "?stop=6.3&theme=light"), ("board", "?stop=6.4&theme=light"), ("board-dark", "?stop=6.4&theme=dark"),
                                ("board-label", "?stop=6.43&theme=light"), ("board-zoom", "?stop=6.45&theme=light"), ("board-zoom-dark", "?stop=6.45&theme=dark"),
                                ("voice", "?stop=6.5&theme=light"), ("voice-dark", "?stop=6.5&theme=dark"), ("your-turn", "?stop=6.7&theme=light"), ("your-turn-dark", "?stop=6.7&theme=dark"), ("riley", "?stop=2&iv=1&theme=light"),
                                ("end", "?stop=12&theme=light"), ("feedback", "?stop=13&theme=light"),
                                ("start-q02", "?stop=1&theme=light"), ("open-q02", "?stop=2&theme=light"),
                                ("signals", "?stop=17&theme=light"), ("signals-dark", "?stop=17&theme=dark")]:
                # the signals shot is tall, so that it shows the whole feedback, down to the red flags
                jobs.append(([f"--window-size=1280,{2000 if name.startswith('signals') else 800}", f"--screenshot={shots / (name + '.png')}", "--force-prefers-reduced-motion"],
                             url + query + ("#q02" if name.endswith("-q02") else "#q01"), 120000))
            # headless Chrome lays a narrow window out at 500px, so a phone is a 390px iframe, and a pane beside a chat is 720px
            for name, query, w, h in [("phone-room", "?stop=6&theme=light", 390, 844), ("phone-box", "?stop=3.5&theme=dark", 390, 844), ("phone-feedback", "?stop=13&theme=dark", 390, 844),
                                      ("phone-board", "?stop=6.4&theme=light", 390, 844), ("phone-board-zoom", "?stop=6.45&theme=light", 390, 844), ("pane-board", "?stop=6.4&theme=dark", 720, 800),
                                      ("phone-voice", "?stop=6.5&theme=light", 390, 844), ("phone-your-turn", "?stop=6.7&theme=light", 390, 844)]:
                wrap = work / f"wrap-{name}.html"
                wrap.write_text(f'<!DOCTYPE html><html><body style="margin:0;background:#888"><iframe src="index.html{query}#q01" '
                                f'style="width:{w}px;height:{h}px;border:0;display:block"></iframe></body></html>')
                jobs.append(([f"--window-size={max(500, w + 20)},{h}", f"--screenshot={shots / (name + '.png')}", "--force-prefers-reduced-motion"],
                             wrap.as_uri(), 120000))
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
