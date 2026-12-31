"""Move the interview logs that the room saved into mock/logs/.
  python3 mock/logs/collect.py              # from ~/Downloads
  python3 mock/logs/collect.py --from DIR   # from another folder; --to DIR writes to another folder than mock/logs
The room's button "Save to the log" saves one Markdown file per session, mock-DATE-TIME-qNN-NAME.md: the feedback, the
transcript, the interviewer's notes and the board. For each such file this script
  - writes the log as DATE-TIME-qNN-NAME.md, with the board as a PNG beside it,
  - then removes the file from the folder it came from,
  - and writes README.md, a table of all logs.
It reads only files with that name that hold the room's own data line. It never overwrites a log: another version of the
same session gets the ending -2. A file whose log is already here stays where it is, and the script says so."""
import argparse, base64, json, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
DATA = re.compile(r"^<!-- mock-log (\{.*\}) -->\s*\Z", re.M)
NAME = re.compile(r"\d{4}-\d\d-\d\d-\d{4}-q\d+-[a-z]+")
KEYS = ("name", "date", "question", "interviewer", "signal", "used", "length", "practice")
PNG = "data:image/png;base64,"
# the repository is plain ASCII, and typed text often holds these
PLAIN = str.maketrans({"\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "-", "\u2026": "...",
                       "\u2192": "->", "\u2190": "<-", "\u00d7": "x", "\u00a0": " ", "\u2022": "-", "\u2265": ">=", "\u2264": "<="})


def data_of(text):
    """The room's data line at the end of a log, or None when this is not a log. The name becomes a file name, so it is checked."""
    m = DATA.search(text)
    try:
        d = json.loads(m.group(1)) if m else {}
        if d.get("v") != 1 or not all(isinstance(d.get(k), str) for k in KEYS) or not NAME.fullmatch(d["name"]):
            return None
        d["png"] = base64.b64decode(d.pop("board", "")[len(PNG):], validate=True)
    except ValueError:                                     # broken JSON, or a broken picture
        return None
    return d if not d["png"] or d["png"].startswith(b"\x89PNG") else None


def build(text, data, name):
    """The log's text under this name, and its picture: the board moves out of the data line into a file."""
    png = data["png"] or None
    if png:
        said, heading, words = text.rpartition("\n## Board\n\n")          # the last one is the room's own heading
        text = f"{said}{heading}![The board at the end of the session]({name}.png)\n\n{words}"
    kept = json.dumps({k: v for k, v in data.items() if k != "png"}).replace("<", "\\u003c").replace(">", "\\u003e")
    return DATA.sub(lambda m: f"<!-- mock-log {kept} -->\n", text).translate(PLAIN), png


def same(folder, name, text, png):
    pic = folder / (name + ".png")
    return (folder / (name + ".md")).read_text(encoding="utf-8") == text and (pic.read_bytes() if pic.exists() else None) == png


def collect(source, target):
    moved = 0
    for path in sorted(source.glob("mock-*.md")):
        try:
            text = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as e:
            print(f"cannot read {path.name}: {e}")
            continue
        data = data_of(text)
        if not data:
            print(f"left alone, not a log of the room: {path.name}")
            continue
        n = 1
        while True:
            name = data["name"] + (f"-{n}" if n > 1 else "")
            new, png = build(text, data, name)
            if not (target / (name + ".md")).exists():
                break
            if same(target, name, new, png):
                print(f"already in the log as {name}.md, so left where it is: {path.name}")
                name = None
                break
            n += 1
        if not name:
            continue
        if png:
            (target / (name + ".png")).write_bytes(png)
        (target / (name + ".md")).write_text(new, encoding="utf-8")
        if not same(target, name, new, png):
            sys.exit(f"{name}.md was not written as expected, so {path.name} stays where it is")
        path.unlink()
        moved += 1
        print(f"added {name}.md" + (f" and {name}.png" if png else ""))
        odd = sorted({c for c in new if ord(c) > 126})
        if odd:
            print(f"  it holds characters that are not plain ASCII: {' '.join(odd[:20])}")
    return moved


def cell(s):
    return " ".join(str(s).translate(PLAIN).split()).replace("|", "/")


def index(target):
    rows = []
    for path in sorted(target.glob("[0-9]*.md"), reverse=True):
        d = data_of(path.read_text(encoding="utf-8"))
        if d:
            # "score" is the overall score from 0.0 to 5.0. A log saved before 2026-12-30 has none, and neither has one without feedback.
            score = d.get("score") if isinstance(d.get("score"), str) else ""
            rows.append(f"| [{cell(d['date'])}]({path.name}) | {cell(d['question'])} | {cell(d['interviewer'])} | {cell(d['signal']) or 'no feedback'} | {cell(score) or '-'} | {cell(d['used'])} | {cell(d['practice'])} |")
    head = ["# Mock interview logs", "",
            "One file per finished session of the interview room: the feedback, the transcript, the interviewer's notes and the board. The room's button \"Save to the log\" makes the file, and `python3 mock/logs/collect.py` moves it here and writes this table (see `mock/CLAUDE.md`).", ""]
    body = ["| Date | Question | Interviewer | Signal | Score | Time used | Practice next |", "|---|---|---|---|---|---|---|", *rows] if rows else ["No session yet."]
    (target / "README.md").write_text("\n".join(head + body) + "\n", encoding="utf-8")
    return len(rows)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="source", type=pathlib.Path, default=pathlib.Path.home() / "Downloads")
    ap.add_argument("--to", dest="target", type=pathlib.Path, default=HERE)
    a = ap.parse_args()
    if not a.source.is_dir():
        sys.exit(f"no such folder: {a.source}")
    moved = collect(a.source, a.target)
    print(f"{moved} new, {index(a.target)} in the log")


if __name__ == "__main__":
    main()
