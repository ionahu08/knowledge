"""Build mock/app/data.js, the interview room's data, from the md files:
  mock/questions/NN-*.md      one question each: title, prompt, the answers to what it leaves open, areas and their Ask lines,
                              the area where the candidate draws the model,
                              the signals the feedback reports (optional), its own time plan (optional), the deep dives that every round
                              of it has (optional), the full text
  mock/interviewers/NN-*.md   one persona each: name, style, time plan, where they go deep and for how long, settings, lines, the full text
  mock/what-to-look-for.md    what holds for every question: a good round, the success indicators, the red flags
Each also gets a "brief": the text sent with every reply during the session, without the parts
only the feedback needs. Every brief leaves out the file's Status paragraph, its history. A question's
brief also leaves out every "#### Reference for a deep dive" block, so the interviewer sees each area's
core, the Ask lines and the interviewer notes, but no reference answer. The feedback call sends the
full text.
Run after changing one of them:
  python3 mock/app/build.py
Then republish the room (see mock/CLAUDE.md)."""
import json, pathlib, re, sys

HERE = pathlib.Path(__file__).parent
MOCK = HERE.parent
# sections left out of the brief
Q_FEEDBACK_ONLY = ("Points to check", "References", "Topics cited")
# blocks left out of a question's brief, each up to the next heading of level 1 to 4
Q_FEEDBACK_ONLY_BLOCKS = ("Reference for a deep dive",)
IV_FEEDBACK_ONLY = ("Settings for the app", "Lines for time and steering", "Feedback after the session")
LOOK_FEEDBACK_ONLY = ("In the feedback",)


def drop(md, headings):
    """md without the '## heading' sections named, each up to the next heading of level 1 or 2."""
    for h in headings:
        m = re.search(rf"^## {re.escape(h)}\s*$", md, re.M)
        if m:
            end = re.compile(r"^#{1,2} ", re.M).search(md, m.end())
            md = md[:m.start()] + (md[end.start():] if end else "")
    return md.strip() + "\n"


def drop_blocks(md, headings, level=4):
    """md without any '#### heading' block named, each up to the next heading of this level or higher."""
    for h in headings:
        start = re.compile(rf"^{'#' * level} {re.escape(h)}\s*$", re.M)
        end = re.compile(rf"^#{{1,{level}}} ", re.M)
        while (m := start.search(md)):
            e = end.search(md, m.end())
            md = md[:m.start()] + (md[e.start():] if e else "")
    return md


def no_status(md):
    """md without its '**Status.**' paragraph."""
    return re.sub(r"^\*\*Status\.\*\* .*\n+", "", md, flags=re.M)


def brief_of_question(md):
    """The text sent with every reply: no Status paragraph, no reference answers, no feedback-only section."""
    return drop(drop_blocks(no_status(md), Q_FEEDBACK_ONLY_BLOCKS), Q_FEEDBACK_ONLY)


def block(md, heading, level=2):
    """The text under a heading of this level, up to the next heading of the same or a higher level."""
    hashes = "#" * level
    m = re.search(rf"^{hashes} {re.escape(heading)}\s*$", md, re.M)
    if not m:
        return ""
    end = re.compile(rf"^#{{1,{level}}} ", re.M).search(md, m.end())
    return md[m.end():end.start() if end else len(md)].strip()


def table(text):
    """The rows of the first markdown table in text, without its header row."""
    rows = []
    for line in text.splitlines():
        line = line.strip()
        if not line.startswith("|"):
            if rows:
                break
            continue
        if re.fullmatch(r"\|[\s:|-]+\|", line):
            continue
        rows.append([c.strip() for c in line.strip("|").split("|")])
    return rows[1:]


def rows_of_all(text):
    """The rows of every markdown table in text, without the header rows."""
    return [row for part in re.split(r"\n\s*\n", text) for row in table(part)]


def dives(rows, path):
    """The deep dives a table names: where each one may fall, and its minutes. The columns are a topic or a number, the areas and the
    minutes. No area means any area, and 0 minutes means the rest: what the rows before it leave of the round."""
    out = []
    for topic, where, minutes in rows:
        m = need(re.fullmatch(r"(\d+)(?:-(\d+))?|the rest", minutes), f"the minutes of a deep dive in '{minutes}': 5, 3-5 or the rest", path)
        low = int(m.group(1) or 0)
        out.append({"where": [] if where == "any area" else [a.strip() for a in where.split(",")], "min": low, "max": int(m.group(2) or low),
                    **({} if topic.isdigit() else {"what": topic})})
    return out


def need(m, what, path):
    if not m:
        sys.exit(f"{path.name}: cannot find {what}")
    return m


def question(path):
    md = path.read_text()
    num = re.match(r"(\d+)-", path.name).group(1)
    title = need(re.search(r"^# Q\d+: (.+)$", md, re.M), "the '# QNN: title' line", path).group(1).strip()
    prompt = need(re.search(r"^\*\*The prompt\.\*\* (.+)$", md, re.M), "the prompt line", path).group(1).strip().strip('"')
    # the prompt is ambiguous on purpose: every other fact is an answer that the interviewer gives only when asked
    opens = need(re.search(r"^\*\*What the prompt leaves open\.\*\*(.*?)(?=^\*\*|^## )", md, re.M | re.S), "the '**What the prompt leaves open.**' tables", path).group(1)
    answers = [c[1].strip().strip('"') for c in rows_of_all(opens)]
    if len(prompt.split()) > 30 or re.search(r"\d", prompt):
        print(f"WARNING {path.name}: the prompt is long or holds a number. Move the detail to the table of what it leaves open")
    # optional: what the feedback reports beside the areas, one name per row of the table under "The signals."
    sig = re.search(r"^\*\*The signals\.\*\*(.*?)(?=^\*\*|^## )", md, re.M | re.S)
    signals = [r[0] for r in table(sig.group(1))] if sig else []
    # optional: the question's own time plan, in place of the interviewer's: part, minutes, and how many of them the general part may take
    own = re.search(r"^\*\*The time\.\*\*(.*?)(?=^\*\*|^## )", md, re.M | re.S)
    plan = [{"phase": r[0], "minutes": float(r[1]), "general": float(r[2]) if r[2] else None} for r in table(own.group(1))] if own else []
    # optional: deep dives that every round of this question has, before those of the interviewer
    must = re.search(r"^\*\*The deep dives\.\*\*(.*?)(?=^\*\*|^## )", md, re.M | re.S)
    deep = dives(table(must.group(1)), path) if must else []
    red = re.search(r"^\*\*The red flags\.\*\*(.*?)(?=^\*\*|^## )", md, re.M | re.S)
    flags = table(red.group(1)) if red else []
    areas = []
    for m in re.finditer(r"^## \d+\. (.+)$", md, re.M):
        end = re.compile(r"^## ", re.M).search(md, m.end())
        body = md[m.end():end.start() if end else len(md)]
        # the candidate draws the model in the area with a paragraph "The drawing."
        areas.append({"name": m.group(1).strip(), "asks": re.findall(r"^\*\*Ask:\*\* (.+)$", body, re.M), **({"drawing": True} if re.search(r"^\*\*The drawing\.\*\* ", body, re.M) else {})})
    return {"id": "q" + num, "num": num, "title": title, "prompt": prompt, "answers": answers,
            "areas": areas, "signals": signals, "flags": flags, "plan": plan, "deep": deep, "md": md, "brief": brief_of_question(md)}


def interviewer(path):
    md = path.read_text()
    num, name, style = need(re.search(r"^# Interviewer (\d+): (\w+), (.+)$", md, re.M),
                            "the '# Interviewer NN: Name, style' line", path).groups()
    plan = [{"phase": r[0], "minutes": float(r[1])} for r in table(block(md, "Time", 3))]
    settings = {r[0]: r[1] for r in table(block(md, "Settings for the app"))}
    lines = {r[0]: r[1] for r in table(block(md, "Lines for time and steering"))}
    who = re.findall(r"^- (.+)$", block(md, f"Who {name} is"), re.M)
    for key in ("length_minutes", "drive", "interrupt", "time_checks", "hints_per_area", "long_answer_words", "idle_minutes"):
        need(key in settings, f"setting {key}", path)
    for key in ("open", "five_left", "time_up", "idle", "interrupt"):
        need(key in lines, f"line {key}", path)
    need(plan, "the time plan table under '### Time'", path)
    # The room reminds the candidate of the time at these minutes before the end, in the persona's words: "none", or numbers such as "20, 10"
    points = [] if settings["time_checks"] == "none" else settings["time_checks"].split(",")
    need(all(re.fullmatch(r" ?\d+", m) and 5 < int(m) < float(settings["length_minutes"]) for m in points),
         "the setting time_checks as 'none', or as minutes before the end, each more than 5, such as '20, 10'", path)
    if points:
        need("{left}" in lines.get("time_check", "") and not re.search(r"\{(?!left\}|covered\})", lines["time_check"]), "the line time_check, with {left} and, if wanted, {covered}", path)
    need(not re.search(r"\{(?!remaining\})", lines.get("time_open", "")), "the line time_open with no other blank than {remaining}", path)
    # the five-minute line says the time and sends the candidate nowhere: the room adds time_open to it while an area has had no turn
    need("{" not in lines["five_left"], "the line five_left with no blank", path)
    # a part of the interviewer's own after the design starts by the clock, with a line of its own
    need("own_part" in lines or all(p["phase"] != "Deep dives" for p in plan), "the line own_part, for the part 'Deep dives' of the time plan", path)
    return {"id": path.stem.split("-", 1)[1], "num": num, "name": name, "style": style,
            "role": who[0] if who else "", "oneLine": block(md, "The style in one line"),
            "plan": plan, "deep": dives(table(block(md, "Deep dives", 3)), path), "settings": settings, "lines": lines, "md": md, "brief": drop(no_status(md), IV_FEEDBACK_ONLY)}


def look(path):
    """What every interviewer looks for, in every question: the names the feedback reports, and the text."""
    md = path.read_text()
    indicators = [r[0] for r in table(block(md, "Success indicators"))]
    flags = [r[0] for r in table(block(md, "Red flags"))]
    need(indicators and flags, "the tables under '## Success indicators' and '## Red flags'", path)
    return {"id": path.stem, "indicators": indicators, "flags": flags, "md": md, "brief": drop(no_status(md), LOOK_FEEDBACK_ONLY)}


both = look(MOCK / "what-to-look-for.md")
qs = [question(p) for p in sorted((MOCK / "questions").glob("[0-9][0-9]-*.md"))]
ivs = [interviewer(p) for p in sorted((MOCK / "interviewers").glob("[0-9][0-9]-*.md"))]
for q in qs:
    # each question says what every red flag looks like there, and what the interviewer asks once
    if [r[0] for r in q["flags"]] != both["flags"] or not all(len(r) == 3 and r[1] and r[2] for r in q["flags"]):
        print(f"WARNING {q['id']}: the table under 'The red flags.' does not hold {', '.join(both['flags'])}, in this order, with three columns each")
    if len([a for a in q["areas"] if a.get("drawing")]) != 1:
        print(f"WARNING {q['id']}: one area needs a paragraph '**The drawing.**': the model that the candidate draws, and the parts to ask about")
LEAST = 3                      # minutes of the shortest deep dive, as in index.html
every_area = {a["name"] for q in qs for a in q["areas"][1:]}
for iv in ivs:
    phases = {p["phase"] for p in iv["plan"]}
    length = float(iv["settings"]["length_minutes"])
    free = length - sum(p["minutes"] for p in iv["plan"])
    # an interviewer goes deep inside the areas, in the minutes that the plan leaves free, or after the design, in a part of the plan
    inside, after = iv["deep"], "Deep dives" in phases
    if bool(inside) == after or (after and free != 0):
        print(f"WARNING {iv['name']}: either the time plan has a part 'Deep dives' and fills the round, or there is a table under '### Deep dives'")
    if inside and (inside[-1]["min"] or not all(d["min"] >= LEAST for d in inside[:-1]) or sum(d["min"] for d in inside) + LEAST > free or not set(sum((d["where"] for d in inside), [])) <= every_area):
        print(f"WARNING {iv['name']}: the deep dives need areas that a question has and at least {LEAST} minutes each, the last one the rest, within the {free:g} minutes that the time plan leaves")
    for q in qs:
        missing = [a["name"] for a in q["areas"] if a["name"] not in phases]
        if missing:
            print(f"WARNING {iv['name']}'s time plan has no phase for {q['id']} areas: {', '.join(missing)}")
        # a question's own plan holds each area in order, and with the interviewer's last part it fills the round
        own = [p["phase"] for p in q["plan"]]
        if own and own != [a["name"] for a in q["areas"]]:
            print(f"WARNING {q['id']}: its time plan does not hold each area in order")
        spare = length - sum(p["minutes"] for p in q["plan"]) - iv["plan"][-1]["minutes"]
        if own and spare and not LEAST <= spare <= 10:
            print(f"WARNING {q['id']}: its time plan and {iv['name']}'s last part leave {spare:g} minutes. They go to one area, so leave none, or {LEAST} to 10")
        fixed = sum(d["min"] for d in q["deep"])
        if inside and fixed and not (free == fixed or free - fixed >= LEAST) or not all(d["min"] == d["max"] and len(d["where"]) == 1 and set(d["where"]) <= {a["name"] for a in q["areas"][1:]} for d in q["deep"]):
            print(f"WARNING {q['id']}: each deep dive of its own needs one area of the question and a number of minutes, and has to leave {iv['name']} none or at least {LEAST}")
VOICES = ("buttery", "airy", "glassy", "rounded")      # the voices the tts capability offers a page
LATER = ("mellow",)                                    # a Claude voice that a page does not get yet
heard = {}
for iv in ivs:
    # one voice, or several in order: the room takes the first one that is there. A name with a capital letter is a voice of the computer
    voice, rate = iv["settings"].get("voice", ""), iv["settings"].get("voice_rate", "1")
    names = [n.strip() for n in voice.split(",")]
    if not all(n in VOICES + LATER or n[:1].isupper() for n in names) or all(n in LATER for n in names):
        print(f"WARNING {iv['name']}: the setting voice needs one of {', '.join(VOICES)}, or a voice of the computer such as Daniel")
    if not re.fullmatch(r"\d+(\.\d+)?", rate) or not 0.7 <= float(rate) <= 1.5:
        print(f"WARNING {iv['name']}: the setting voice_rate is not a number from 0.7 to 1.5")
    elif (voice, float(rate)) in heard:
        print(f"WARNING {iv['name']} sounds like {heard[(voice, float(rate))]}: the same voice at the same pace")
    else:
        heard[(voice, float(rate))] = iv["name"]
for x in qs + ivs + [both]:
    if not x["md"].isascii():
        print(f"WARNING {x['id']}: the md file has non-ASCII characters")
data = {"look": both, "questions": qs, "interviewers": ivs}
out = HERE / "data.js"
out.write_text("// Generated by mock/app/build.py from mock/questions, mock/interviewers and mock/what-to-look-for.md. Do not edit.\n"
               "window.MOCK = " + json.dumps(data, indent=1).replace("<", "\\u003c") + ";\n")
print(f"data.js written: {len(qs)} questions, {len(ivs)} interviewers, {out.stat().st_size // 1024} KB")
