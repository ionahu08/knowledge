# MultiStageRanking Project - Claude Instructions

A learning repository on multi-stage ranking systems (retrieval -> ranking -> re-ranking), using video recommendation as the concrete example.

## The Layers

| Folder | Holds | Role |
|---|---|---|
| `core/` | Knowledge content, organized hierarchically | Curriculum + reference. **Teach from this.** |
| `qa/` | Questions as asked, answers as settled | Provenance. Append-only, never edited |
| `weakness/` | Concepts that needed re-teaching | What is thin. **Read before teaching** |
| `review/` | One file per review discussion; one entry per question the user asked | Re-learning material. **Check existing entries before answering a review question** |
| `trajectory.md` | How to teach this user | Pattern, not content. **Read before teaching** |
| `learn/` | The site, RecSys Lab: all of core taught in order, one HTML tree page for each of A1, A2 and B1-B9, with figures | Derived from core, for reading. **Fix core first, then the notes** |
| `mock/` | Mock system design interviews: questions, interviewer personas, the interview room on claude.ai (`mock/app/`), and the logs of finished interviews (`mock/logs/`) | Practice for the collaborator; Section D of the index links to it. **Read `mock/CLAUDE.md` before changing it** |

**They are not interchangeable.** `core/` holds what is true. `trajectory.md` holds how to teach it, and must never duplicate core content - it did once and went stale immediately. `weakness/` holds what was hard. `qa/` holds what was asked in the learning loop, verbatim. `review/` holds what the user was unsure of in a review pass, explained so each point can be re-learned on its own. `learn/` holds core rewritten as worked lessons; it adds examples and figures, never facts that core does not hold.

```
MultiStageRanking/
  README.md            short map of the repository, for people and other tools
  CLAUDE.md            these instructions
  check-constants.py   cross-file constant guard (scans core/, qa/, review/, the outline and the learn/html/ pages)
  trajectory.md        how to teach this user
  core/                00-INDEX.md + <An>-*/<An.m>-*.md, one file per module (A1-A2, B1-B9)
  MAPPING.md           old core section -> new module, for reading qa/, review/, weakness/ (old numbers)
  qa/                  NN-part.md, append-only
  weakness/            00-INDEX.md + NN-part.md
  review/              RNN-review-YYYY-MM-DD.md, one file per review discussion
  papers/              reference papers (PDF) and PaperNotes/
  learn/               RecSys Lab, the site: lesson pages derived from core (see the next section)
    html/              the pages, edited directly: one tree page for each of A1, A2, B1-B9 and C1-C3 (C1-C3 are the interview designs); open html/index.html; overview.html is an outline of all core
    build.py           refreshes each page's navigation bars and writes index.html (no page has an md source)
    check.py           ASCII, figure ids, tree checks, JS errors in headless Chrome, links, style lint, screenshots
    authoring/         LEARNING-DESIGN.md (tree pages), tree-moves.md (old -> new numbers), partc-not-in-core.md (Section C claims core lacks), partc-preferences.md (the reader's own frame for the Section C designs, one logged preference at a time), audit-2026-12-12.md (the audit of every page, and the decisions it left open), GUIDE.md (topic, sentence, figure and grounding rules), example.md, new-outline/ (the outline, index script, maps)
  mock/                mock interviews (see mock/CLAUDE.md): questions/, interviewers/, what-to-look-for.md, app/ (the interview room on claude.ai; Section D of the index links to it), logs/ (the finished interviews)
```

## RecSys Lab, the Site (`learn/`)

The site was called "Multi-stage ranking: learning notes" until 2026-12-27. These instructions often call its pages "the notes".

A browsable site that teaches all of core in order, built for this user to read and re-read. Each page has worked examples, figures (many interactive), "Check yourself" questions with answers, and a "What to remember" list per module. Open `learn/html/index.html` in a browser; no server is needed.

**Pages and their core sources.** Since 2026-12-11 the notes follow the reorganized structure (see `REORG-PLAN.md`): one page for each of A1, A2 and B1-B9. Since 2026-12-27 Section A is the ML fundamentals (A1, A2) and Section B is the recommender system wiki (B1-B9), in the pages and in core. Before that date the two letters were the other way round, and dated records keep the old letters (`MAPPING.md`). Every page is a tree page kept as HTML, with no md source (see `learn/authoring/LEARNING-DESIGN.md`). Its numbers follow the learning order, not core's: topic B4.5.6 of the notes (Tuning the temperature) is taught from `core/B4-retrieval/B4.4-*.md`. Each topic's Source line names its core module, and `learn/authoring/tree-moves.md` maps the old numbers of the notes to the new ones. The outline in `learn/authoring/new-outline/` lists core's topics by core's numbers.

| Page | Title | Core |
|---|---|---|
| A1 | Training | A1 |
| A2 | Experiment statistics | A2 |
| B1 | The problem | B1 |
| B2 | Data and labels | B2 |
| B3 | Features | B3 |
| B4 | Retrieval | B4 |
| B5 | Ranking | B5 |
| B6 | Re-ranking | B6 |
| B7 | Evaluation | B7 |
| B8 | Deployment | B8 |
| B9 | The system as a whole | B9 |
| C1 | Interview design: ads recommendation | several, named in each Source line |
| C2 | Interview design: short-video recommendation | several, named in each Source line |
| C3 | Interview design: nearby places | several, named in each Source line |

**Section C (2026-12-11).** C1 to C3 are interview design pages, added at a collaborator's request. A fourth
page, C4 (ranking for value), was merged into C1 on 2026-12-13 at that collaborator's request, because the
two answered the same problem; C1's root also states C4's narrower prompt. Each one
works one design problem as one full design, in the order an interview answer runs: clarifying questions,
the objective and the stages, then the data, the features, the models and the launch, each topic with the
follow-up questions an interviewer is likely to ask. Since 2026-12-12 there is no separate Baseline branch:
the answer walks the topics marked "In every answer" once, end to end, and the other topics are the deep
dives for the time that remains. They are tree pages like the rest, with two differences, both confirmed by that collaborator. First, interview
framing is wanted there (see the standing obligation "Do not frame anything around interviews"). Second, a
Section C page may state general practice that core does not hold yet: each such claim is marked "general
practice, not yet in core" in its Source line and listed in `learn/authoring/partc-not-in-core.md`. The
model defaults on these pages are a two-tower model for retrieval and DCNv2 for ranking, and no popularity,
rule or logistic regression step before them; Wide & Deep is left out of Section C on purpose. The upgrade
of the ranker is "The InterFormer ranker" on every page (C1.6.4, and since 2026-12-27 C2.6.4 and C3.7.4). It
splits the ranker into two towers: an InterFormer-style user tower that gives one user embedding per request,
and a mixed tower that crosses that embedding with each item's own and interaction features in DCNv2. The
DCNv2 ranker is a baseline that reads no sequence feature, and the InterFormer ranker is the upgrade that adds
the sequence features. Since 2026-12-27 C2 and C3 share C1's frame and design decisions, except those about ads
(partc-preferences.md, P39): a decision about C1 reaches them only when the reader asks. A Section C topic gives the chosen
design and at most a few simple methods to compare it with, never a review of papers (partc-preferences.md, P25 and P26). LEARNING-DESIGN.md section 7 sets their format.

**Status.** The old page 1 was approved by the user on 2026-12-07 ("keep this depth", "follow the current formats"). Its depth and format stay the reference; its topics are now taught in B1, B5 and B7. Phase 4 (2026-12-11) moved every written topic to its new place, joined the topics that the reorganization merged, rewrote openings, transitions and "What to remember" lists, and fixed the stale claims listed in REORG-PLAN.md. On 2026-12-11 every remaining stub (`> NOTE: Not in the notes yet.`) and every "Taught for now in ..." pointer was replaced by a full topic, so all 302 topics are taught and the notes are self-contained: no prose sends the reader to core, the outline or overview.html, and only each topic's final Source line cites core. The new topics are not yet reviewed by the user. Later the same day every page became a tree page: B1 first, then B2 to A2, whose md sources were deleted. The tree pages of Sections A and B hold 310 topics. The converted pages B2 to A2 are not yet reviewed by the user either. On 2026-12-12 all fifteen pages were audited against core: facts and numbers, Source lines, links, question boxes, sentences and figures, and coverage of the outline and of the core sections added on 2026-12-11. The fixes, the core corrections and the decisions left open are in `learn/authoring/audit-2026-12-12.md`.

**Core moved (Phase 3, 2026-12-11).** Core is now one file per module of the new outline: `core/B4-retrieval/B4.6-*.md` holds what outline B4.6 teaches. Cross-references inside core use the new numbers ("B5.4", "A1.6"). qa/, review/, weakness/ and trajectory.md keep the old numbers ("core 4.7", "Part 2.4"); `MAPPING.md` translates them. A Source line on a learn page that cites "qa Module 4.6 checkpoint" uses the old number on purpose, because it names a qa entry.

**How to work on it.**
- Read `learn/authoring/LEARNING-DESIGN.md` (the tree-page design) and `learn/authoring/GUIDE.md` (the topic format, sentence, figure and grounding rules) before writing.
- Edit a page in `learn/html/` directly: it is the source, and the build changes only its navigation bars. Keep its `tree-data` block in step with its headings, Builds-on lines and question boxes (LEARNING-DESIGN.md section 3). Then run `python3 learn/build.py`, which refreshes the navigation bars and writes `index.html` by running `learn/authoring/new-outline/make_index.py`.
- Check with `python3 learn/check.py --page B4 --render --shots DIR` (add `--dark` for dark mode), and look at the PNGs. Then run `python3 check-constants.py`.
- A link to a topic of an earlier page reads "(see B2.3.4)" and is written as `<a class="ref" href="B2-data-and-labels.html#sB2-3-4">B2.3.4</a>`; a link within the page has the href `#sB2-3-4` alone. A page never names a later page outside its Source lines (LEARNING-DESIGN.md section 6). A new figure id is `viz-B4-3-2-name`; the figures of B2 to A2 kept their old ids.
- After an outline change, rerun the outline pipeline (`learn/authoring/new-outline/restructure/`), which rebuilds `overview.html`.
- **The notes are derived.** A defect found while writing is fixed in core first (dated note), with a SUPERSEDED note in qa where a settled answer changed. A core change makes the notes stale: grep the pages in `learn/html/` for the old claim or number, fix them there too, and run the checks.

---

## The Learning Loop (primary workflow)

Every module goes through the same five steps. Most sessions are somewhere in this cycle.

```
  [1] PREPARE material from core
        |
  [2] FOLLOW-UP QUESTIONS while learning   -> uncovered topics + weakness signals
        |
  [3] CHECKPOINT: 10 questions, iterate to all-correct
        |
  [4] CONSOLIDATE: core + qa + weakness
        |
  [5] TRAJECTORY: record the path that worked
        |
        +--> next module
```

**"Run the learning loop on X"** is the standing invocation - X is a section, a module, or a topic. It means: execute all five steps in order on that material, teaching from `core/` and updating every layer at the end. Nothing else needs to be specified.

A section-sized X runs the learning loop once per module inside it, in order, and only then closes out Step 5 for the section as a whole. Do not batch several modules into one checkpoint - the checkpoint is per module, because a batched pass is exactly what lets a weak answer hide behind a strong one.

---

### Step 1: Prepare the material

Core is the curriculum. Teach from it; do not improvise material that already exists.

- **Read the relevant `core/` module first.** If core is wrong, fix core rather than teaching around it. Use `core/00-INDEX.md` to locate material by topic.
- **Read `weakness/` for that section.** Known-thin areas need mechanism and worked numbers, not another conceptual pass.
- **Read `trajectory.md`** for what sequence and what style of explanation have worked. Standing fact: conceptual understanding arrives fast, mechanism-level articulation lags. Teach to the mechanism.
- Present in a **teachable** order, not necessarily core's reference order. Core is organized for lookup; teaching may need a different path - and that path is what Step 5 records.

---

### Step 2: Follow-up questions while learning

The user asks questions as they read. **These questions are the primary instrument for finding what core is missing** - that is their function, not a side effect.

Classify each one:

| The question reveals | What it means | Action |
|---|---|---|
| Core covers it, but unclearly | Presentation gap | Rewrite that core passage |
| Core omits it entirely | Coverage gap | Add a section to core |
| Core states it *wrongly* | Defect | Fix core, and check whether the same error repeats elsewhere |
| A distinction being conflated | Conceptual gap | Fix core AND log to `weakness/` |

Answer first, log later. Do not interrupt the learning flow to file paperwork - capture the questions and consolidate in Step 4.

#### Read questions for weakness patterns, not just content gaps

**A single question is a data point. A pattern across questions is a weakness.** Watch for the pattern actively - the user will not name it, and it is usually more valuable than the individual answer.

| Signal in the questions | Likely weakness |
|---|---|
| Same distinction re-asked in a new costume | Two concepts still fused (e.g. task weight vs learning rate - both surface as "it oscillated") |
| "But why *that* number?" | Empirical-vs-derived confusion - unclear which constants are measured and which are proven |
| Accepts the conclusion, questions the derivation | Concept landed, mechanism did not - the dominant pattern in this project |
| Asks how to *say* it, not how it works | Understanding is there, articulation is not. Rehearse, do not re-teach |
| Implies a level confusion | Per-example vs batch, within-task vs between-task, model-time vs end-to-end |
| Pushes back with a plausible counter-argument | **Not a weakness.** Usually means core is imprecise - check core before assuming the user is wrong |

---

### Step 3: Checkpoint - 6 to 8 questions, iterate to all correct

When the module's material is covered, run a checkpoint before moving on.

**Format:**
- **6 to 8 questions**, open-ended. Never yes/no or multiple choice.
  Ten was tried and rejected by the user as too long to sit through in one pass; the cost
  was real, because the last questions went unanswered rather than answered badly, which
  is a worse diagnostic.
- Draw across categories: conceptual, trade-offs, design decisions, debugging, teach-back, cross-domain, production, edge cases.
- At least two must demand a **mechanism** ("walk me through why", "show the arithmetic") - that is where this user's gaps concentrate.
- At least one must be a **teach-back** ("explain this to a junior engineer").

**Iterate until all of them are correct:**
```
Ask 6-8 -> user answers
  Correct        -> move on
  Shaky/partial  -> follow up ("tell me more", "what happens if...") before judging
  Wrong          -> RE-TEACH that specific point, then RE-ASK a fresh question on it
Repeat until all of them are answered correctly.
```

Do not paper over a weak answer, and do not accept a restatement of the question as an answer. The checkpoint exists to find what is missing, so finding something is a success.

**Record what needed re-teaching.** Anything that took a second pass becomes a `weakness/` entry in Step 4 - the highest-signal output the whole learning loop produces.

> The parent `CLAUDE.md` asks for exactly 5 questions per module. The 6-8 here was set for this project by the user, after ten proved too long (above). Follow-ups beyond them are expected.

**Never checkpoint material that has not been taught this session without saying so, question by question.** Module 6.1 was checkpointed after one of five subsections; the caveat given named three untaught questions when five were untaught. A checkpoint on untaught material is a legitimate diagnostic, but only when it is labelled accurately - otherwise a blank answer cannot be told apart from a gap.

---

### Step 4: Consolidate - all three layers

After the checkpoint, update every layer. Not just core.

**`core/`** - add or rewrite the sections the questions exposed. Cite with `*Consolidates: [[QN]]*`. Each section must read standalone, without the Q&A context.

**`qa/`** - append the questions and their settled answers, verbatim as asked, in the standard entry format. Append-only; never edit or delete an existing entry, even when superseded.

**`weakness/`** - log anything that needed re-teaching, plus any pattern that has now appeared twice. Standard entry format: the confusion, what helped, status. When something closes, add a pointer to where core now covers it - but leave the status call to the user, since whether it landed is a fact about their understanding, not about the files.

**Verify before declaring done:**
```bash
# every qa/ entry must have a matching citation in core/, and vice versa
{ grep -rho "^### [0-9]\+\." qa/*.md | grep -o "[0-9]\+"
  grep -rho "^### [0-9]\+-[0-9]\+\." qa/*.md | sed 's/### //;s/\.//' \
    | awk -F- '{for(i=$1;i<=$2;i++) print i}'
  grep -rho "^\*\*Q[0-9]\+:" qa/*.md | grep -o "[0-9]\+"; } | sort -un > /tmp/q.txt
grep -rho "\[\[Q[0-9]\+" --include="*.md" core | grep -o "[0-9]\+" | sort -un > /tmp/c.txt
comm -23 /tmp/q.txt /tmp/c.txt   # uncovered questions - must be empty
comm -13 /tmp/q.txt /tmp/c.txt   # dangling citations - must be empty

# every [[Rnn]] cited in core/ must have a file in review/
grep -rho "\[\[R[0-9]\+" --include="*.md" core | grep -o "[0-9]\+" | sort -u > /tmp/rc.txt
ls review | grep -o "^R[0-9]\+" | grep -o "[0-9]\+" | sort -u > /tmp/rf.txt
comm -23 /tmp/rc.txt /tmp/rf.txt # dangling review citations - must be empty
```

**The citation script is necessary and not sufficient.** It proves every question has a home in core. It cannot tell you whether the arithmetic in that home is right, and it cannot tell you that two files describe the world differently. Both have shipped real defects. So also run:

```bash
python3 check-constants.py       # cross-file constants - must print OK
```

and recompute every number you touched. `check-constants.py` holds one rule per constant that is load-bearing in more than one file; **add a rule whenever a number becomes load-bearing in a second place.**

---

### Step 5: Update trajectory - the path that worked

`trajectory.md` records **the easiest path through this material for this user** - effectively the instructions for teaching them well next time.

After each module, add what is durable:
- **What order actually worked**, and what had to come first. Prerequisites discovered the hard way are the most valuable entries.
- **What form of explanation landed** - worked numbers, analogy, diagram, code, counterexample.
- **What form did not land.** Just as useful.
- **Recurring shapes**, promoted from `weakness/` once a pattern appears across several unrelated topics.

**Keep it a pattern document.** No content claims, no numbers copied from core, no summaries of what was learned. Test: if a line would need updating when core changes, it does not belong here.

---

## The Review Workflow (`review/`)

Started 2026-09-16, after the user reviewed the whole knowledge base. The user brings questions on points they are unsure of or confused about.

**File layout, set by the user on 2026-09-16:** one file holds one whole review discussion, not one file per point. Every question in the discussion becomes a numbered entry in that file, in the order asked. Start a new file only when the user asks for one.

**For each review question:**

1. **Find the current discussion file:** the highest-numbered `review/RNN-review-*.md`. Read its Contents table. If an earlier entry already covers the same point, link to it from the new entry rather than repeating it.
2. **Prepare** as in Step 1 of the learning loop: read the core section, the matching `weakness/` file and `trajectory.md`.
3. **Answer in chat** using the chat teaching rules: a small concrete example first, every term defined, flat sentences. Follow-ups on the same point go into the same entry.
4. **Classify the question** with the Step 2 table:
   - core unclear, missing or wrong -> fix core in the same pass, and cite the review file as `[[R01]]` in that section's footnote, naming the entry number in the text
   - a settled qa conclusion revised -> add a SUPERSEDED note to that qa entry
   - a conflated distinction, or a pattern already in `weakness/` -> add or update the weakness entry and point it to the review entry
5. **Append the entry when the user says "log"**, using the entry template below. Update the file's Contents table.
6. **Verify.** Plain ASCII always. If core changed, run both Step 4 scripts and `check-constants.py`.

**Rules for review entries:**

- **Independent.** Each entry reads on its own, without the conversation or any other entry. Define every term it uses.
- **One point per entry.** A question that exposes two separate confusions becomes two entries.
- **Direct answer first.** The first sentence answers the question exactly as asked. Supporting material comes after, and only if it serves that answer. Every step names the component that performs it: "a lookup step after the model changes 0.30 to 0.10", not "change the guess". Stated with strong frustration twice on 2026-09-16.
- **Medium length.** Calibrated by the user in two steps on 2026-09-16: a ~60-line answer was "too long", and the ~12-line rewrite was "too short, please a few more details to explain and help me understand". Target about 30-45 lines: a one-line definition, each case explained in 2-4 lines with a concrete example and why it happens, a small table where it compares, then the rule. No derivations, no extended tables. The entry uses the same answer as its Explanation.
- **Written like chat, not like core.** Example first, rule after. Concepts, scenarios and logic, not derivations; keep a number only when the number is the point.
- **The question stays verbatim**, in a `>` blockquote. Any wrong belief quoted from the user also goes in a blockquote, which `check-constants.py` skips.
- **Check-yourself questions test the mechanism and a reframing.** At least one asks the user to walk through the mechanism. At least one asks for the same fact in a different setting, because facts in this project have repeatedly failed to surface under new wording (`weakness/05`). Answers go in the Answers section, not inline.
- **Status belongs to the user.** An entry stays `open` until the user says the point is understood.
- **Review questions are not copied into `qa/`.** `qa/` stays the record of the learning loop. A core change caused by a review is cited with `[[Rnn]]`, and the review file is its grounding.

**Entry template** (the user deleted `review/00-INDEX.md` on 2026-09-16; the template lives here):

```markdown
## N. <short title naming the point>

**Core:** <module and section, named as in core> | **Status:** open

### Your question

> <the question, verbatim as asked; follow-ups on the same point also verbatim>

### What the question is about

<the specific confusion, or "a check of an understanding that was correct">

### Explanation

<the direct answer first, then a small concrete example, then the rule>

### Takeaway

<the settled point in one or two flat sentences>

### Check yourself

1. <mechanism: walk through why>
2. <the same fact in a different setting or domain>
3. <a boundary case: what goes wrong if ...>

### Answers

1. ...
2. ...
3. ...

### Links

- core: <module and section>
- review: <related entries, as R01 #3, if any>
- weakness: <file and entry, only if one was logged>
```

A new discussion file starts with a `# RNN: Review Discussion, YYYY-MM-DD` title, an Opened line, and a Contents table with columns `# | Point | Core | Status`.

---

## The Rule Behind Step 4: Core Must Cover Every Q&A Topic

Core is not a transcript of the Q&A - it is the Q&A reorganized and expanded into something that reads standalone.

| If Q&A asks... | Core must have... | Shaped as |
|---|---|---|
| "How to handle cold-start?" | A cold-start section | definition -> why it matters -> solutions -> decision framework |
| "What's task weighting?" | Task weighting strategies | examples -> tradeoffs -> when to use each |
| "Why does gradient vanish?" | Gradient flow explanation | math -> intuition -> practical implications |

**Core extends Q&A with structure:**
```
Q&A:  "How do I tune temperature?"     -> one question, scattered context

Core: "Temperature Parameter" section  -> formula + intuition + tuning diagnostics
                                          + what too high/low looks like + examples
                                          -> reads standalone, no Q&A context needed
```

**Several Q&As collapse into one coherent section:**
```
Q1 "How to detect task conflicts?"   -> Detecting Negative Transfer
Q2 "What causes gradient imbalance?" -> Gradient Flow in Multi-Task Learning
Q3 "How to fix imbalance?"           -> Task Weighting Strategies
Q4 "Which weighting method?"         -> Decision Framework (equal vs inverse vs loss-weighted)

Result: one comprehensive section, citing all four Q&As
```

**Batch sensibly.** Consolidate when an arc completes (~5-10 related Q&As), or immediately when a question exposes an outright error.

---

## Standing Obligations

- **Teach in chat like the reader is new to it; write core like a professional reference.** The
  two have different rules and must not be collapsed. Stated directly by the user on 2026-09-02,
  after a subsection opened with "you are measuring a new model using a log written by the model
  you want to replace" - a correct summary of something never built up, and unreadable to anyone
  who did not already know it.

  | In chat, teaching new material | In `core/` |
  |---|---|
  | Small concrete example FIRST, general rule after it | Dense, precise, organized for lookup |
  | Numbered steps, one idea each | Sections and tables |
  | Define every term before using it | Terms of art used freely |
  | State the conclusion only once the example has made it obvious | Conclusion can lead |
  | Tiny numbers you can hold in your head | Full worked arithmetic |

  The test for a chat explanation: **could someone who has never seen this follow it end to
  end?** If a sentence would only make sense to someone who already knows the answer, it belongs
  in core, not in the explanation.

- **Teach concepts, scenarios and logic. Do not derive.** Stated by the user on 2026-09-03:
  "don't do a lot of mathematical calculation or formula derivation. For fast concept learning
  and iteration please focus on concepts and scenarios and logics."

  | Keep | Cut |
  |---|---|
  | the scenario, and what goes wrong in it | the formula it came from |
  | a number when the number IS the insight ("114,675 arrives in 33 minutes, so power was never the constraint") | the substitution that produced it |
  | a comparison that surprises | the intermediate arithmetic |

  **This does not contradict "show the arithmetic".** That rule is about the *user's* answers -
  a conclusion reached without evaluating the expression is not yet an answer, and
  `weakness/06` records three occurrences. This rule is about *my* explanations. Teach the logic;
  let them do the arithmetic at the checkpoint.

  The derivations still belong somewhere: `qa/` keeps them, and core keeps the results.

- **Core states knowledge. Chat carries the examples.** Stated by the user on 2026-09-03 after
  core 6.1 reached 1,121 lines. The worked derivations belong in the conversation and are
  preserved verbatim in `qa/`, so cutting them from `core/` loses nothing.

  | Keep in core | Move out of core |
  |---|---|
  | the claim, the formula, the mechanism | the step-by-step derivation of it |
  | the **result** of a worked example, when the number is itself the knowledge | the table showing how the number was reached |
  | one compact table where it IS the content (a decision matrix, a diagnostic key) | a second table making the same point |
  | the failure attached to each rule | a narrated scenario illustrating that failure |

  Test: **would a reader who already understands this want the lines?** A reference is read by
  someone who needs to check something, not by someone learning it for the first time. If a
  passage only helps a first-time reader, it belongs in chat and in `qa/`.

  Numbers that ARE the finding stay - "ROC-AUC 0.891 and PR-AUC 0.261 for one model" is the
  knowledge. The four-row trapezoid table that produced 0.891 is not.

- **Plain declarative sentences. No rhetorical construction.** Stated directly by the user on
  2026-09-02. State the fact, then stop. Do not stack a clause on the end for emphasis, do not
  set up a contrast and then reveal it, do not use dashes to create a pause.

  | Do not write | Write |
  |---|---|
  | "Model 3 is perfect - three out of three - and it measured exactly the same as Model 1, which is the worst of the four." | "Model 3 is perfect. But with the offline data we have, Model 1 and Model 3 get the same score." |
  | "The measurement is close to backwards." | "The measured ranking does not match the true ranking." |
  | "If you report the first number, everyone nods. If you report the second, someone asks what went wrong." | "ROC-AUC 0.891 looks good. PR-AUC 0.261 looks bad. They describe the same model." |
  | "That sentence is the whole idea." | "This is the main point." |
  | "One model, four different answers, because the denominator moved every time." | "Precision changes at each cutoff because the denominator changes." |

  Three specific bans, added after the first version of this rule was not enough to stop it:

  **No metaphor for a mechanism.** Say the numbers.
  - Not "FPR hides the false positives" -> "FPR divides 147,000 by 980,000, so it reads 0.15"
  - Not "the weights get wild" -> "the weights become very large, up to 100"
  - Not "one row is shouting" -> "one row contributes 100 times as much as an average row"

  **No personification.** A model, a metric or a number does not want, reward, punish, notice,
  suffer, or have anything left.
  - Not "online, with no log to agree with, it had nothing left" -> "the A/B test does not compare
    against a log, so the similarity gave Model A no advantage. Its click rate went down 2%."
  - Not "the model is punished where it differs" -> "picks that differ from the old model have no
    label, so they are counted as misses"

  **Subject first.** Do not open a sentence with a subordinate clause.

  **No word that has to be decoded.** Added 2026-09-03 after three in one subsection. Three kinds:

  *Spatial metaphors for abstract relationships.* They force the reader to build a picture and
  then translate it back.
  - Not "log loss sits one level above the order" -> "log loss uses the score values; the
    other metrics use only the order"
  - Not "this reaches backwards into Section 5" -> "this also explains something in Section 5"

  *Idioms.* State the literal meaning.
  - Not "why log loss cannot be gamed" -> "why you cannot improve log loss by reporting a
    probability other than the true one"
  - Not "where this bites" -> "where this causes a problem"
  - Not "this closes the loop with Step 8" -> "this connects to Step 8"

  *Verbs with two meanings in context.* Pick the unambiguous one.
  - Not "log loss falls for two reasons" (falls = decreases, or fails?) -> "log loss decreases
    for two reasons"
  - Not "the metric moves" -> "the metric changes"
  - Not "the pattern fired again" -> "the pattern occurred again"
  - Not "the explanation landed" -> "the explanation was understood"
  - Not "the audit surfaced a defect" -> "the audit found a defect"

  Technical terms stay: proper scoring rule, prevalence, propensity, monotonic. They have one
  meaning and are worth learning. The ban is on ordinary words used non-literally.
  - Not "Online, with no log to agree with, it lost." -> "In the A/B test, Model A's click rate
    went down 2%."

  The test: if a sentence is arranged to land rather than to inform, rewrite it flat. This
  applies to `core/` as well as chat - being professional is not the same as being dramatic.

- **Do not frame anything around interviews.** No "the interview version", no ranking material by how often it gets asked, no "an interviewer would probe here". Stated directly by the user on 2026-09-02: learning the material properly is the goal, and interview readiness follows from it rather than being steered toward. When something genuinely is more or less important, rank it by **how much of the system's behaviour it explains**, and say that. The distinction is real - one ranking survives if nobody ever asks a question about it, the other does not. **Exception, 2026-12-11:** the Section C pages (`learn/html/C1-*.html` to `C3-*.html`) are interview designs. The collaborator who asked for them confirmed that this rule does not apply to those pages. It still holds for core/, qa/, review/, weakness/, trajectory.md and the pages of Sections A and B. The same exception covers `mock/` and Section D of the index, set up on 2026-12-22 at the same collaborator's request.
- **Verify; do not trust status labels.** Status markers in this repo have been wrong before - modules marked "placeholder" held 1,600 lines of finished content. Read the file.
- **Never fabricate a number.** Every worked example must compute. Check the arithmetic before writing it - fabricated softmax outputs and backwards parameter counts have both shipped here.
- **Correctness outranks fidelity to a past answer.** If a settled Q&A conclusion turns out to be wrong or too absolute, fix core and say plainly that it revises the earlier conclusion. Never preserve an indefensible claim for consistency.
- **A module is done** when it can be taught straight from core with no improvisation, every checkpoint question is answered from the mechanism rather than from memory, and new questions stop revealing gaps.

---

## Current State

*Snapshot, 2026-09-16. Re-derive rather than trust: `ls core/*/[AB]*.md | wc -l` for module count (the old numbers below map to new modules through MAPPING.md), and the Step 4 script for citation coverage.*

- **Sections 1-5 (28 modules):** complete, and questioned against
- **Module 6.1:** complete. All five subsections taught, checkpointed and consolidated, Q101-Q126
- **Modules 6.2-6.5:** taught and checkpointed. 6.2 covered through 6.2.2 (validity checks); 6.2.3 and 6.2.4 set aside by the user as detail. 6.3, 6.4 and 6.5 taught conceptually and checkpointed
- **Module 6.6:** deferred by the user. Audited before teaching - one cost-arithmetic defect fixed, six further findings recorded in `weakness/06` so the deferred pass does not rediscover them
- **Section 7:** both modules taught and defect-fixed. Checkpoints skipped by the user's choice, so understanding is untested while the material is not
- **Section 8 (2 modules):** deferred by the user, 2026-09-03. 8.2 reviewed but never questioned against; 8.1 a locked draft (transformer design settled, implementation deferred). Read once for defects on 2026-09-16 (two design defects fixed), never taught or checkpointed
- **All 144 Q&A entries consolidated and cited**, no dangling references. The whole repository is plain ASCII
- **`review/`:** created 2026-09-16 after the user's full review. R01 is the current discussion file

**2026-12-07: overview page and R02 fixes.** `learn/html/overview.html` (first saved at the repository root) is a numbered outline of all of core (10 sections, about 2,000 points), ordered problem -> data -> retrieval -> ranking -> re-ranking -> evaluation -> production. It is a derived copy, so a core change makes it stale: rebuild it, or note the drift. Building it found six cross-file number conflicts (warm recall, p99 alert, cache alert, quantization, FAISS in-memory saving, engagement head type). Those and all 13 R02 core changes were applied the same day, and core 3.8 (retrieval beyond two-tower) was added. `check-constants.py` gained `CORE_RULES`, which scan core/ and learn/md only, because qa/ and review/ quote the old values as history. In learn/md the callouts are checked too, except `> FIXED:`, `> PITFALL:` and `> WEAK:`, which quote old claims on purpose. Each new rule was replayed against the pre-fix files from git.

**2026-12-07: the learning notes (`learn/`).** Started and described in the section "RecSys Lab, the Site" near the top of this file. Treat a number in a `learn/html/` page like a number in a second core file.

**The 2026-09-16 full read.** Every file was read and cross-checked, with no teaching. It found more than 30 defects in content marked complete, in every section, and all were fixed in core. qa entries whose claims changed carry SUPERSEDED notes. Three findings change how to work here:

- **One set of numbers used for two jobs hid a contradiction.** 0.5 / 0.3 / 0.2 served as both the loss weights and the serving blend weights. As loss weights they gave the rare engagement head the smallest weight, the opposite of Part 1.4. Nothing looked wrong, because each file was internally consistent. Loss weights are now 2.0 / 3.3 / 50.0. **When the same constant appears in two roles, check that it is correct in each role separately.**
- **A right conclusion hid a wrong mechanism.** The cross-network explanation reached "7-way after 6 layers" through two cancelling errors, and `weakness/04` recorded it as the explanation that helped. **Check the steps, not only the result.**
- **A checkpoint was graded against core, and core was wrong.** 5.3 Q1 was marked correct for repeating a false claim. **Grade against what is true.** `weakness/05` records it so the next session re-teaches it.

The guards also missed claims they were written for: "100 candidates -> 10" passed a rule for "100 -> 10", and "50% click" passed a rule for "CTR: 50% positive". Rules were added and widened on 2026-09-16 and replayed against a scratch copy.

**Where the loop stopped (2026-09-03, later).** Section 5, Module 6.1 and Section 7 are done. Modules 6.2-6.5 taught and checkpointed. Open by the user's decision, not to be re-asked unless requested: 5.2 R1-R4, 5.3 Q7/Q9, IPW, 6.1.4 Steps 6-8, 6.2.3 and 6.2.4, Module 6.6, and the 7.1 checkpoint. Recorded in `weakness/06` and `weakness/07`.

**The finding from Section 7, and the reason to distrust the guards.** The `10 -> 10 reorder` claim was found in four files earlier and corrected. It was still in 7.2, written as prose across two lines, and `check-constants.py` had a rule for exactly that claim which did not fire. **A regex guards the sentences you have seen, not the claim.** Two attempts to widen it also failed - one required both halves on a single line, the other matched inside `top-100`. The checker now supports `CONTEXT_RULES`, which fire when an anchor and a claim appear within a window in either direction. **Treat every existing rule as covering one phrasing until a replay proves otherwise**, and replay a regression into a scratch copy whenever a rule is added or changed.

**What 6.1 cost, and why it matters for 6.2 onward.** 6.1 had already been corrected once, cited three Q&A entries, and passed the citation script. Teaching it produced **seven more outright defects and fourteen gaps**, and four further gaps came from the user's own questions during the lesson - including two that were straightforwardly wrong in core (AUC listed as retrieval's primary metric; no treatment of calibration or log loss at all). **A module that has been corrected is not a module that has been tested.** Assume 6.2 through 6.6 carry the same density of problems.

**The finding to carry into Section 6.** `weakness/05` records three occurrences, across three modules, of a fact being stated correctly in one checkpoint answer and missed in another testing the same fact minutes later - escalating from a wrong answer, to an answer to a different question, to a non-attempt. **Re-teaching is the wrong response**, since the explanation has already landed. Before re-teaching anything, check whether the same fact was answered correctly elsewhere in the same checkpoint; if so, connect the two answers instead. A fact that only surfaces under its original phrasing is not yet usable - real problems never arrive worded the way the explanation was.

**Evidence for the "written is not tested" distinction.** One session on 2026-09-02 produced **fourteen defects** in content marked complete and proofread:

| Round | Count | Examples |
|---|---|---|
| Section 5 / module 5.1 | 3 | core claimed re-ranking was `10 -> 10 (reorder)` across four files, which is incompatible with its own diversity metrics since those are permutation-invariant; a wrong ANN latency claim in 6.3 |
| Module 6.1 prep | 5 | two fabricated numbers (PR-AUC 0.92 where AP is 0.8333; an nDCG of 0.44 no arrangement produces), a false claim about what separates PR-AUC from nDCG, a mis-framed diagnostic table, a recall figure that three files disagreed on |
| Module 5.2 prep | 6 | the worked example never exercised the `max` it is built on; no max-vs-mean justification; greedy's approximation cost unstated; an unsourced claim about named companies |

**The sharper finding: consolidation is not verification.** Module 6.1 had already been through Step 4 - it cited `[[Q81]]`, `[[Q83]]` and `[[Q84]]` - and still carried two fabricated numbers. Passing the citation script means every question has a home in core. It says nothing about whether the arithmetic in that home is correct.

**And a second blind spot, which cost two more defects: the citation script cannot see across files.**

| Defect | How it survived |
|---|---|
| "re-ranking reorders the top 10" | four core files were corrected and the script passed, while a summary file in `qa/` still contradicted all four. The same claim then survived a second time in core 7.2, written as prose, past a `check-constants.py` rule written specifically for it |
| core 5.1 vs 5.2 | the same five example videos, disagreeing on a creator, on the selected slate, and on a similarity value |

Each file was internally coherent. Neither defect is visible from reading either file alone, and no per-file review would find them.

**The detection method that worked, and the one now automated:** when two files share an example or a constant, **diff the shared data explicitly**. `check-constants.py` does this for load-bearing constants; the manual version is to list what both files claim about the same object and compare line by line.

**Three defect classes worth checking for by name:**
- **Fabricated arithmetic.** Recompute every number rather than reading it. Three of the fourteen were numbers that look plausible and do not compute.
- **Unsourced authority.** Core asserted MMR "works across Netflix, YouTube, TikTok." Nothing supports a claim about what named companies run internally, and it is more dangerous than a wrong number because it sounds like fluency and collapses under one follow-up.
- **A rule stated with no failure attached.** Added 2026-09-02 after it fired twice in one checkpoint. Both times the user asked "why do we care about this?" and both times core had given an instruction with the consequence of ignoring it left out - "use the real ANN index" without the 65%-vs-61% gap, and "say which segment" without the 90/66/10 case that also reads 65% overall. A rule with no failure attached cannot be checked and does not survive. **Before teaching a rule, state what number you get if you break it.**

Sections 6-7 carry the same risk until checkpointed, and being consolidated does not lower it.
