# Mock Interviews - Claude Instructions

Mock system design interviews, held with Claude's help: Claude plays an interviewer from `interviewers/` and asks a question from `questions/`. The interview room in `app/` runs such a session in the browser.

Set up on 2026-12-22 at the collaborator's request: the person who asked for the Section C pages. The other CLAUDE.md files call the repository's owner "the user". Interview framing is the purpose of this folder, so the parent rule "Do not frame anything around interviews" does not apply here, as on the Section C pages.

## Layout

| Folder | Holds |
|---|---|
| `questions/` | System design questions, one md file each |
| `interviewers/` | Interviewers with different styles, one md file each |
| `app/` | The interview room: a claude.ai page where Claude plays the interviewer |

```
mock/
  CLAUDE.md        these instructions
  questions/       NN-short-name.md, one file per question
  interviewers/    NN-name-style.md, one file per interviewer
  app/
    index.html     the room: chat, clock, phases, feedback (the page itself)
    data.js        built by build.py from questions/ and interviewers/; never edit it by hand
    build.py       reads the md files and writes data.js
    artifact.json  where the room lives on claude.ai: slug and url
    test/          run.py, stub.js, drive.js: one whole session in headless Chrome against a fake Claude
```

## Questions (`questions/`)

The questions come first. The collaborator writes the details of each question, one question at a time, and Claude turns them into one md file. Files are numbered in the order given: `01-short-name.md`, `02-short-name.md`.

Not decided yet: the sections inside a question file. Q01 is Claude's first draft of them: for each question, the Ask, a strong answer with the repo topics that teach it, and the points not in the repo yet.

The room reads these lines from a question file, so keep them: the title `# QNN: ...`, the `**The prompt.**` line, the `**Context the interviewer gives.**` line, the area headings `## N. Name`, and the `**Ask:**` lines. Each area name must match a phase in the interviewer's time plan: `build.py` warns when one does not. A new question file gets a Section D card on the next `python3 learn/build.py`.

## Interviewers (`interviewers/`)

Each file is one fictional persona: who they are, their characteristics, how a session runs, how they probe, what they reward, the rules for Claude when playing them, and the feedback after the session. Claude wrote the first one, Morgan, from a common standard. The collaborator will tune it.

The room reads these parts of a persona file: the title `# Interviewer NN: Name, style`, the bullets under `## Who Name is`, the `### Time` table (its phases and minutes), and two tables only the room uses. `## Settings for the app` sets the length, who drives, how often the interviewer interrupts, the hints per area, the long-answer limit and the idle time. `## Lines for time and steering` holds the lines the room says itself on the clock. When there are several personas, each Start in the room picks one at random.

## The interview room (`app/`)

**Where.** A claude.ai artifact owned by the collaborator's account; `artifact.json` has its url. It opens only for that account and for people it is shared with on claude.ai. Section D of `learn/html/index.html` links each question to `url#qNN`.

**Cost.** It calls Claude through the artifact `sample` capability, declared with images. Each reply runs on the viewer's own Claude plan, like a chat message: no API key and no API billing. The first reply in a view asks the viewer's permission.

**One session.**

1. Start picks an interviewer, starts the clock, and the room says the persona's `open` line.
2. Each answer is one call at the default tier. The call holds the persona and the question (without the sections only the feedback needs), the whole transcript, and a `[Room clock]` line: the time used, the phase and its budget, and the hints used.
3. Claude replies with what the interviewer says, then `@@STATE` and a JSON object: the phase, whether the interview is over, a description of any pasted diagram, and a private note for the feedback.
4. The room says the time lines itself, because a page may not call Claude from a timer. It moves on when a phase is 1 minute over its budget, gives the five-minute warning, says time is up, and nudges after the idle time. The next call tells Claude what the room said.
5. Typed "pause", "time?", "hint" and "end" are handled by the room. Images go with their message only; Claude's description of them is kept for later turns.
6. The feedback is one call at the complex tier with the full md files. It returns JSON: a level per area, the signal, 3 strengths, 3 gaps with the repo topics to read, and one thing to practice.

A session is kept in the viewer's browser (localStorage, one per question) and comes back paused. Pasted images are not kept after a reload.

**To change it.**

1. Edit the md files or `app/index.html`.
2. Run `python3 mock/app/build.py`, then `python3 mock/app/test/run.py`. It must print `room test: OK`. Add `--shots DIR` to save screenshots, then look at them.
3. Republish with `publish_files`: slug from `artifact.json`, base version from `get_artifact`, files `index.html` and `data.js`.
4. A new capability is declared before the code that uses it is published.

## Status

`questions/` holds Q01 (value optimization). `interviewers/` holds 01 (Morgan, the depth prober). Both are Claude's drafts. The collaborator's research and tuning come next; record each decision here once the collaborator makes it.

The room was built on 2026-12-22 with Q01 and Morgan, and passes its test against the fake Claude. It has not yet run a session against real Claude. It was last updated on claude.ai on 2026-12-23, with Q01 as revised for C1's value optimization and its loss masks. Later that day Q01 changed twice more in this folder: for the quality value and the subsidy (preference P20), and for C1's budget-only campaigns (preference P21), which also changed Morgan's debugging probe. Q01 changed twice more after that: on 2026-12-23 for C1's calibration chain (preference P22), and on 2026-12-24 for eCVR, with three kinds of heads on the conversion path, conversions with no click and value calibration (preference P23). Later on 2026-12-24 the three kinds of heads got the names CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR (preference P24): Q01 uses them, and Morgan's example probe now names eCVR. Before that, Q01 called them pCTR, pCVR and pConv. `app/data.js` was rebuilt and the room's test passes. The room on claude.ai does not have these five changes yet: it needs step 3 of "To change it". More interviewers come later; the random pick needs no change for them.
