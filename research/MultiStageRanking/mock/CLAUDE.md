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

**How a candidate is scored** (the collaborator, 2026-12-24): "candidates are not expected to get everything out there, it's more important that the candidate could provide a complete solution with a few deep dive". So the score rests on a complete end-to-end solution plus 2 or 3 deep dives that hold up, never on full coverage.

**The sections of a question file** (set with Q01 on 2026-12-24, from that rule):

- each area opens with `**The core.**`: what a complete answer says in that area, in a few sentences;
- each question has its `**Ask:**` line, any `**Interviewer note.**`, and then a `#### Reference for a deep dive`: a full answer, with the C1 topic that teaches each point, and a `**Not in C1:**` line;
- `## References` (the collaborator's research) and `## Topics cited` (every topic cited, with its title on the page) close the file.

Q01's references are the collaborator's tentative answers of 2026-12-24, improved with what C1 teaches. Claude's earlier drafted answers were removed at the collaborator's request the same day. A question on a method that production does not use keeps its place with a lower priority: Q01 4.4 has an interviewer note and a short reference.

The room reads these lines from a question file, so keep them: the title `# QNN: ...`, the `**The prompt.**` line, the `**Context the interviewer gives.**` line, the area headings `## N. Name`, the `**Ask:**` lines, and the `#### Reference for a deep dive` headings. `build.py` leaves each reference out of the text sent with every reply, up to the next heading of level 1 to 4, so a reference holds no such heading inside it. Each area name must match a phase in the interviewer's time plan: `build.py` warns when one does not. A new question file gets a Section D card on the next `python3 learn/build.py`.

## Interviewers (`interviewers/`)

Each file is one fictional persona: who they are, their characteristics, how a session runs, how they probe, what they reward, the rules for Claude when playing them, and the feedback after the session. Claude wrote the first one, Morgan, from a common standard. The collaborator will tune it.

Since 2026-12-24 Morgan follows the scoring rule above: a walk-through of about 21 minutes for completeness, with at most one short question per area, then 2 or 3 deep dives in 17 minutes, the first one chosen by the candidate. Each area gets Deep, Solid, Thin or Missing, and a table turns the levels into the signal. These are Claude's choices from the collaborator's rule, not yet confirmed by the collaborator.

The room reads these parts of a persona file: the title `# Interviewer NN: Name, style`, the bullets under `## Who Name is`, the `### Time` table (its phases and minutes; a phase such as "Deep dives" needs no matching area), and two tables only the room uses. `## Settings for the app` sets the length, who drives, how often the interviewer interrupts, the hints per area, the long-answer limit and the idle time. `## Lines for time and steering` holds the lines the room says itself on the clock. When there are several personas, each Start in the room picks one at random.

## The interview room (`app/`)

**Where.** A claude.ai artifact owned by the collaborator's account; `artifact.json` has its url. It opens only for that account and for people it is shared with on claude.ai. Section D of `learn/html/index.html` links each question to `url#qNN`.

**Cost.** It calls Claude through the artifact `sample` capability, declared with images. Each reply runs on the viewer's own Claude plan, like a chat message: no API key and no API billing. The first reply in a view asks the viewer's permission.

**One session.**

1. Start picks an interviewer, starts the clock, and the room says the persona's `open` line.
2. Each answer is one call at the default tier. The call holds the persona and the question without their Status paragraphs, without the reference answers and without the sections only the feedback needs, the whole transcript, and a `[Room clock]` line: the time used, the phase and its budget, and the hints used.
3. Claude replies with what the interviewer says, then `@@STATE` and a JSON object: the phase, whether the interview is over, a description of any pasted diagram, and a private note for the feedback.
4. The room says the time lines itself, because a page may not call Claude from a timer. It moves on when a phase is 1 minute over its budget, gives the five-minute warning, says time is up, and nudges after the idle time. The next call tells Claude what the room said.
5. Typed "pause", "time?", "hint" and "end" are handled by the room. Images go with their message only; Claude's description of them is kept for later turns.
6. The feedback is one call at the complex tier with the full md files. It returns JSON: a level per area (Deep, Solid, Thin, Missing or Not reached), the signal by the persona's rule, 3 strengths, 3 gaps each with what to say and the repo topics to read, and one thing to practice.

A session is kept in the viewer's browser (localStorage, one per question) and comes back paused. Pasted images are not kept after a reload.

**To change it.**

1. Edit the md files or `app/index.html`.
2. Run `python3 mock/app/build.py`, then `python3 mock/app/test/run.py`. It must print `room test: OK`. Add `--shots DIR` to save screenshots, then look at them.
3. Republish with `publish_files`: slug from `artifact.json`, base version from `get_artifact`, files `index.html` and `data.js`.
4. A new capability is declared before the code that uses it is published.

## Status

`questions/` holds Q01 (value optimization). `interviewers/` holds 01 (Morgan, the depth prober). Q01's references are the collaborator's answers of 2026-12-24, improved with C1; its cores and Morgan are Claude's drafts under the scoring rule above. Record each further decision here once the collaborator makes it.

The room was built on 2026-12-22 with Q01 and Morgan, and passes its test against the fake Claude. It has not yet run a session against real Claude. It was last updated on claude.ai on 2026-12-23, with Q01 as revised for C1's value optimization and its loss masks. Later that day Q01 changed twice more in this folder: for the quality value and the subsidy (preference P20), and for C1's budget-only campaigns (preference P21), which also changed Morgan's debugging probe. Q01 changed twice more after that: on 2026-12-23 for C1's calibration chain (preference P22), and on 2026-12-24 for eCVR, with three kinds of heads on the conversion path, conversions with no click and value calibration (preference P23). Later on 2026-12-24 the three kinds of heads got the names CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR (preference P24): Q01 uses them, and Morgan's example probe now names eCVR. Before that, Q01 called them pCTR, pCVR and pConv. On 2026-12-24, at the collaborator's request, Claude's drafted answers were removed from Q01. The same day the collaborator's answers, improved with C1, became each question's reference for a deep dive, each area got its core, and the scoring rule above was set. Morgan was rewritten for that rule, and the room's build now leaves the references out of the interviewer's call; the feedback still reads them. An audit of Q01 against C1, also on 2026-12-24, found points to fix in the references and cores; they are not applied yet. On 2026-12-25 Q01 followed C1's corrected conversion path (preference P36): eCVR is alpha x CTR x POST_CLICK_CVR + (1 - alpha) x POST_IMPRESSION_CVR, every conversion it counts follows a click, and C1's rates are back to 500,000 conversions a day. `app/data.js` was rebuilt and the room's test passes. The room on claude.ai has none of the changes made since its update of 2026-12-23: it needs step 3 of "To change it". More interviewers come later; the random pick needs no change for them.
