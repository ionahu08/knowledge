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
    index.html     the room: chat, talking, drawing board, clock, phases, feedback (the page itself)
    data.js        built by build.py from questions/ and interviewers/; never edit it by hand
    build.py       reads the md files and writes data.js
    artifact.json  where the room lives on claude.ai: slug and url
    test/          run.py, stub.js, drive.js: one whole session in headless Chrome against a fake Claude, a fake dictation and a fake voice, then a start of each question with each interviewer
```

## Questions (`questions/`)

The questions come first. The collaborator chooses each question and writes its problem setting, its questions, and the points or sub-problems to pay attention to, one question at a time. Claude turns them into one md file and writes the answers, as Q01 has them: each area's core, and each question's reference for a deep dive (the collaborator, 2026-12-28). Files are numbered in the order given: `01-short-name.md`, `02-short-name.md`.

**How a candidate is scored** (the collaborator, 2026-12-24): "candidates are not expected to get everything out there, it's more important that the candidate could provide a complete solution with a few deep dive". So the score rests on a complete end-to-end solution plus 2 or 3 deep dives that hold up, never on full coverage.

**The prompt is ambiguous on purpose** (the collaborator, 2026-12-28, after a Q02 session opened with every fact): "it should be intrinsically ambiguous, and the candidate should be able to clear those ambiguities, please update with this rule in mind". So the interviewer says one open sentence, with no number in it, and nothing else about the problem. The candidate clears the ambiguities, by questions or by assumptions said aloud, and the interviewer gives only the fact that was asked for. C1.1 and C3.1 teach the same rule. The facts that a collaborator's note gives about a problem become answers. An Ask line gives no such fact away either: when an answer rests on one, an interviewer note says how to bring it up.

**The sections of a question file** (set with Q01 on 2026-12-24, from the scoring rule):

- the file opens with `**The prompt.**` and `**What the prompt leaves open.**`: two tables with each ambiguity and the answer the interviewer gives only when asked. The first table holds the ambiguities that decide the design, and what each one decides. The second holds details that a candidate can also assume;
- each area opens with `**The core.**`: what a complete answer says in that area, in a few sentences;
- each question has its `**Ask:**` line, any `**Interviewer note.**`, and then a `#### Reference for a deep dive`: a full answer, with the Section C topic that teaches each point, and a line on what that page does not hold (`**Not in C1:**` in Q01, `**Not in C3:**` in Q02, `**Not in C2:**` in Q03);
- `## References` (the collaborator's research) and `## Topics cited` (every topic cited, with its title on the page) close the file.

Q02 also has `**The dimensions.**` before its first area, and a later question can have it too. It maps the collaborator's points to the questions, for the interviewer's eyes only.

Three more paragraphs can stand there, since Q03 (2026-12-28), when the collaborator's note asks for them. All are for the interviewer's eyes only:

- `**The deep dives.**`: the parts the collaborator wants taken deeper. The candidate still chooses the first one, and an interviewer who chooses takes one of these.
- `**The signals.**`: a table with one row per signal the collaborator looks for, with a strong and a weak sign. The feedback reports each one as Shown, Partly or Not shown, below the areas. The signals change neither the levels nor the overall signal.
- `**The new requirements.**`: a table with a sentence that changes one requirement, what a good answer changes, and what stays. The interviewer gives one of them in the deep dives, and Jordan takes both curveballs from it.

**The areas.** Problem navigation, training data, features, modeling and evaluation, as in Q01, and since Q02 also deployment. For Q02 the collaborator asked for "a good structure, like problem navigation, feature, data, modeling, evaluation, deployment etc.", with their list of points placed inside it (2026-12-28).

Q01's references are the collaborator's tentative answers of 2026-12-24, improved with what C1 teaches. Claude's earlier drafted answers were removed at the collaborator's request the same day. A question on a method that production does not use keeps its place with a lower priority: Q01 4.4 has an interviewer note and a short reference.

The room reads these lines from a question file, so keep them: the title `# QNN: ...`, the `**The prompt.**` line, the `**What the prompt leaves open.**` paragraph with its tables, up to the next bold paragraph, the first column of the table under `**The signals.**` when the file has one, the area headings `## N. Name`, the `**Ask:**` lines, and the `#### Reference for a deep dive` headings. `build.py` warns when a prompt is longer than 30 words or holds a number, and the room's test fails when the start card or an opening shares three words in a row with an answer. `build.py` leaves each reference out of the text sent with every reply, up to the next heading of level 1 to 4, so a reference holds no such heading inside it. Each area name must match a phase in the interviewer's time plan: `build.py` warns when one does not. The room fits the plan to the question (`cast()` in `index.html`): it leaves out a phase whose area only other questions have, and gives its minutes to the deep dives. So Q01 runs without the Deployment phase, on the same minutes as before. A new question file gets a Section D card on the next `python3 learn/build.py`.

## Interviewers (`interviewers/`)

Each file is one fictional persona: who they are, their characteristics, how a session runs, how they probe, what they reward, the rules for Claude when playing them, and the feedback after the session. Claude wrote the first one, Morgan, from a common standard, and the other eight on 2026-12-27 at the collaborator's request, from public guides on interviewer styles. The collaborator will tune them.

| File | Interviewer | Style | Voice, pace |
|---|---|---|---|
| 01 | Morgan, the depth prober | takes two or three parts of the design deeper, to the edge of what the candidate knows | rounded, 1.0 |
| 02 | Riley, the silent one | says almost nothing and gives no hints: the candidate keeps the structure, the time and the deep dives | glassy, 0.85 |
| 03 | Sam, the skeptic | challenges most choices, sometimes by arguing for a weaker option on purpose | buttery, 1.1 |
| 04 | Jordan, the curveball | changes one requirement at a time and watches the design adapt | airy, 1.0 |
| 05 | Quinn, the data and labels specialist | spends the deep dives on the rows, the labels and the metrics that would show a bad label | glassy, 1.1 |
| 06 | Taylor, the modeling specialist | takes the model apart: architecture, heads, loss and calibration | rounded, 1.15 |
| 07 | Alex, the production engineer | takes the model into production: daily training, serving-time features, monitoring and launches | buttery, 0.9 |
| 08 | Avery, the checklist driver | leads area by area with direct questions and cuts long answers short | airy, 1.2 |
| 09 | Jamie, the collaborator | thinks aloud and offers ideas, some of them flawed on purpose | rounded, 0.85 |

**ML design only** (the collaborator, 2026-12-27): "remember this is ML focused interview, not product focused." Every interviewer runs an ML system design round, so a product lead was left out. The production engineer stays at the collaborator's request ("let's keep production engineer"), and the round stays an ML design round ("it's an ML design, this will not be changed"): Alex asks about the model's life in production, never about databases, queues, caches or sharding.

Every interviewer gives the prompt alone, answers one fact per question, and never says what is still open. When a candidate builds on a wrong assumption without saying it, the interviewer asks once what they are assuming; Riley only notes it. The feedback names the ambiguities that decide the design and that the candidate missed (2026-12-28).

Every interviewer keeps the scoring rule above, the levels Deep, Solid, Thin and Missing, and the same table from levels to the signal. Each file's feedback section adds one sentence on its style to the summary.

**The random pick.** Each Start in the room picks one interviewer at random, so the candidate cannot choose one. In a mock held in a plain chat session, Claude picks with a real random source, such as `python3 -c "import random; print(random.randint(1, 9))"`, never by its own choice.

Since 2026-12-24 Morgan follows the scoring rule above: a walk-through for completeness, with at most one short question per area, then 2 or 3 deep dives, the first one chosen by the candidate. The walk-through takes about 24 minutes and the deep dives 14, and for a question with no deployment area 21 and 17. Each area gets Deep, Solid, Thin or Missing, and a table turns the levels into the signal. These are Claude's choices from the collaborator's rule, not yet confirmed by the collaborator.

**Another question than Q01.** The examples in the interviewers' tables come from Q01. Each file says that for another question the interviewer keeps the probe and takes its content from that question's file. The other lines fit any question (2026-12-28).

The room reads these parts of a persona file: the title `# Interviewer NN: Name, style`, the bullets under `## Who Name is`, the `### Time` table (its phases and minutes; a phase such as "Deep dives" needs no matching area), and two tables only the room uses. `## Settings for the app` sets the length, who drives, how often the interviewer interrupts, the hints per area (0 means none), the long-answer limit, the idle time, and the voice: `voice` is one of the four Claude voices (buttery, airy, glassy or rounded) and `voice_rate` its pace, from 0.7 to 1.5. Claude offers only four voices, so the nine interviewers share them, and the pace tells apart those that share one. `build.py` warns when a voice is not one of the four, or when two interviewers have the same voice at the same pace. `## Lines for time and steering` holds the lines the room says itself on the clock.

## The interview room (`app/`)

**Where.** A claude.ai artifact owned by the collaborator's account; `artifact.json` has its url. It opens only for that account and for people it is shared with on claude.ai. Section D of `learn/html/index.html` links each question to `url#qNN`.

**Cost.** It calls Claude through the artifact `sample` capability, declared with images. Each reply runs on the viewer's own Claude plan, like a chat message: no API key and no API billing. The first reply in a view asks the viewer's permission.

**Talking.** Talk uses the `dictation` capability: the platform turns speech into text with Anthropic's speech-to-text, the same service as claude.ai's dictation, and the page gets the words, never the sound. So the interviewer reads a transcript; it does not hear tone or pace. Dictation works in Chromium browsers and in the Claude desktop app's main window. Elsewhere the Talk button is hidden and the candidate types. The first Talk in a view asks the viewer's permission.

**The voice.** Voice uses the `tts` capability: the platform reads the interviewer's words aloud, in the persona's voice and pace, and the page never gets the sound. It reads each reply and each line the room says on the clock; the text stays on screen. It is off until the viewer presses Voice, and the browser remembers the choice. It works in about the same places as dictation; elsewhere the button is hidden. The platform cannot listen and speak at once, so with the voice on, Enter ends a spoken turn and the microphone waits ("Paused") while the interviewer thinks and speaks. The candidate's next Enter, or Talk, stops the voice and listens. Stop voice, in the band at the top, ends a reading, also after the interview ends. The platform's own Stop, or Escape outside a text box, also ends it; the platform then speaks again only after a fresh press, so the room turns the voice off for that view and asks for a press of Voice.

**One session.**

1. Start picks an interviewer, starts the clock, and the room says the persona's `open` line.
2. The candidate types or talks. A typed answer goes with Ctrl+Enter, Cmd+Enter or Send. Talk turns on dictation: the words fill the answer box as the candidate speaks, a pause sends nothing, and Enter ends the turn (Shift+Enter adds a line). The room then waits for the last words, sends the turn marked "(spoken)", and listens again, in the same key press, for the next turn. With the voice on, it waits for the next Enter instead, as described under "The voice". Each answer is one call at the default tier. The call holds the persona and the question without their Status paragraphs, without the reference answers and without the sections only the feedback needs, the whole transcript, and a `[Room clock]` line: the time used, the phase and its budget, and the hints used.
3. Claude replies with what the interviewer says, then `@@STATE` and a JSON object: the phase, whether the interview is over, a description of any pasted diagram, and a private note for the feedback.
4. The room says the time lines itself, because a page may not call Claude from a timer. It moves on when a phase is 1 minute over its budget, gives the five-minute warning, says time is up, and nudges after the idle time. The next call tells Claude what the room said.
5. Typed or spoken "pause", "time?", "hint" and "end" are handled by the room; a spoken "pause" or "end" also turns the microphone off. Images go with their message only; Claude's description of them is kept for later turns.
6. Board opens a drawing board beside the chat, or above it on a screen under 1000 px wide: pen, box (its label is typed right after it is drawn), arrow, text, move (a box takes what lies inside it), erase, three inks, undo and redo. When the board has changed since the last send, the next message carries a PNG of the whole board (1400 x 875, dark on white in both themes) and a line with the board's typed text and the arrows between labeled boxes. The board is kept with the session.
7. The feedback is one call at the complex tier with the full md files and the final board as an image. It returns JSON: a level per area (Deep, Solid, Thin, Missing or Not reached), the signal by the persona's rule, one entry per signal when the question lists its own (Shown, Partly or Not shown), 3 strengths, 3 gaps each with what to say and the repo topics to read, and one thing to practice.

A session is kept in the viewer's browser (localStorage, one per question) and comes back paused. A session saved before an update keeps its interviewer, so a new random pick needs New session. Pasted images are not kept after a reload.

**To change it.**

1. Edit the md files or `app/index.html`.
2. Run `python3 mock/app/build.py`, then `python3 mock/app/test/run.py`. It must print `room test: OK`. Add `--shots DIR` to save screenshots, then look at them.
3. Republish with `publish_files`: slug from `artifact.json`, base version from `get_artifact`, files `index.html` and `data.js`.
4. A new capability is declared before the code that uses it is published. The room uses `sample` with images, `dictation` and `tts`.

## Status

`questions/` holds Q01 (value optimization), Q02 (nearby places) and Q03 (short videos), the last two since 2026-12-28. `interviewers/` holds 01 to 09: Morgan, the depth prober, since 2026-12-22, and eight more since 2026-12-27. Q01's references are the collaborator's answers of 2026-12-24, improved with C1; its cores and all nine interviewers are Claude's drafts under the scoring rule above. Record each further decision here once the collaborator makes it.

The room was built on 2026-12-22 with Q01 and Morgan, and passes its test against the fake Claude. It has not yet run a session against real Claude. It was last updated on claude.ai on 2026-12-23, with Q01 as revised for C1's value optimization and its loss masks. Later that day Q01 changed twice more in this folder: for the quality value and the subsidy (preference P20), and for C1's budget-only campaigns (preference P21), which also changed Morgan's debugging probe. Q01 changed twice more after that: on 2026-12-23 for C1's calibration chain (preference P22), and on 2026-12-24 for eCVR, with three kinds of heads on the conversion path, conversions with no click and value calibration (preference P23). Later on 2026-12-24 the three kinds of heads got the names CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR (preference P24): Q01 uses them, and Morgan's example probe now names eCVR. Before that, Q01 called them pCTR, pCVR and pConv. On 2026-12-24, at the collaborator's request, Claude's drafted answers were removed from Q01. The same day the collaborator's answers, improved with C1, became each question's reference for a deep dive, each area got its core, and the scoring rule above was set. Morgan was rewritten for that rule, and the room's build now leaves the references out of the interviewer's call; the feedback still reads them. An audit of Q01 against C1, also on 2026-12-24, found points to fix in the references and cores; they are not applied yet. On 2026-12-25 Q01 followed C1's corrected conversion path (preference P36): eCVR is alpha x CTR x POST_CLICK_CVR + (1 - alpha) x POST_IMPRESSION_CVR, every conversion it counts follows a click, and C1's rates are back to 500,000 conversions a day. `app/data.js` was rebuilt and the room's test passes. The room on claude.ai was updated again on 2026-12-25 (version 1798241675-9879, at the collaborator's request), with every change above: Q01 through preference P36, Morgan's scoring rule, the feedback levels Deep, Solid, Thin and Missing, and the build that leaves the references out of the interviewer's call. Its files match `app/index.html` and `app/data.js` of that day. On 2026-12-27, at the collaborator's request, the room gained talking (Talk, then Enter ends the turn) and the drawing board, and its test covers both. The same day Q01 took C1's new topic numbers (C1.2.2 Ad auction and C1.2.3 Model objective swapped places, in commit 88e29bf) and `app/data.js` was rebuilt. The room on claude.ai was updated the same day with both changes (version 1798401291-4d1d, at the collaborator's request), after `dictation` was declared on it. Its files match `app/index.html` and `app/data.js` of that day. Talking has been tested only against the fake dictation, not yet with a real microphone. Later on 2026-12-27 Q01 followed two changes to C1 (preferences P37 and P38): 4.3 now gives production's three focused models (C1.6.5), a CTR model, a CVR model and a value model, each multi-task with auxiliary heads and MetaBalance toward its main head; and the quality value is computed from the ad's real hides and reports, while the long-dwell and hide heads are auxiliary heads that are never served. `app/data.js` was rebuilt and the room's test passes.

On 2026-12-27, also at the collaborator's request, `interviewers/` gained eight more interviewers (02 to 09, above), all ML design rounds, and every interviewer got a voice and a pace. The room reads each interviewer's words aloud when Voice is on, and a persona with no hints says so on its hint button. The room's test checks every interviewer's file, starts a session with each one, and checks the voice: each reply and clock line read in the persona's voice and pace, the microphone waiting while the interviewer speaks, Enter taking the turn back, Stop voice, and the platform's own Stop. The voice has been tested only against the fake tts, not yet in a real browser. The room on claude.ai was updated the same day (version 1798407988-d402, at the collaborator's request, after they saw that every start still picked Morgan), after `tts` was declared on it: the nine interviewers, their voices, and Q01 through preferences P37 and P38. Its files match `app/index.html` and `app/data.js` of that day.

On 2026-12-28 the collaborator gave Q02, the nearby places recommender: the problem setting (two modes, 100 million places, one month of logs from an app that showed the closest places, 1 billion queries a day) and 13 dimensions that can come up, to be placed in "a good structure" and answered mainly from Section C. Claude wrote the file from C3: 18 questions in six areas, 14 of them from the 13 dimensions and four added for the structure (1.2, 2.1, 2.3 and 6.3). Two readings are not confirmed yet: the candidate, not the interviewer, should come up with the dimensions on their own, and "present the place database" means represent it. Q02 is a draft that the collaborator has not reviewed. For its sixth area every interviewer got a Deployment phase of 3 minutes, taken from the deep dives, and the lines that fitted only the ads question became neutral. The room fits each plan to the question, and its test now starts every question with every interviewer. The test also runs a short session of Q02 up to its feedback. The room on claude.ai was updated the same day (version 1798496106-3b2f, at the collaborator's request), with Q02 and the interviewers as they are now. Its files match `app/index.html` and `app/data.js` of that day. Q02 has been tested only against the fake Claude.

Later on 2026-12-28 the collaborator set the rule that a prompt is ambiguous on purpose (see "Questions"). Q02's prompt is now the first sentence of their note, and Q01's is unchanged. The rest of both openings became answers, in "What the prompt leaves open": Q02's from the collaborator's problem statement and C3, Q01's from the collaborator's notes and C1. The nine interviewers, the room's start card and its rules for Claude follow the rule, and Q02's Ask lines no longer hold a fact. Clearing up an open prompt takes more exchanges, so Avery's opening went from 3 to 5 minutes, with 1 minute less for problem navigation and 1 less for the deep dives. The room's test now checks every opening and the start card for phrases of the answers. The old openings, replayed once by hand, fail that check. One trial with a real Claude model, as Taylor on Q02 outside the room, kept to the rule: it gave each fact only when asked, corrected a wrong assumption, and did not list what was open. The room on claude.ai was updated the same day (version 1798496856-fa18). Its files match `app/index.html` and `app/data.js` of that day.

Later on 2026-12-28 the collaborator gave Q03, a short video recommendation system: the scope (the retrieval and the ranking model, without the value model), the scale in words (billions of users, multi billion examples per day, millions of videos), the points to cover, four deep dives and five signals. Claude wrote the file mainly from C2: 18 questions in six areas, 17 of them from the collaborator's points, and 6.3 (launch, monitoring and updates) added for the structure. Q03 is a draft that the collaborator has not reviewed. Not confirmed yet: "TTNN" as the two-tower network, "cover" as a screen of covers that users tap, "tab" as a tab that plays the videos full screen, the "value model" as the step that turns the predictions into one score, the video tab as the place to design for first, and the exact numbers. The room's feedback now reports the signals of a question that lists them, and its test covers that. Q01 and Q02 list none, so nothing changes for them. The room on claude.ai was updated the same day (version 1798499387-83a0). Its files match `app/index.html` and `app/data.js` of that day. Q03 has been tested only against the fake Claude.
