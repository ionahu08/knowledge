# Learning design: tree pages

This document records the general changes the reader asked for on 2026-12-11. They apply to every
lesson page. Use it with `GUIDE.md`: GUIDE.md still sets the sentence rules, the topic format, the
figure code rules and the grounding rules. Where the two disagree, this document wins.

Status, 2026-12-11: every page of Sections A and B is a converted tree page. B1 was converted first. Later
the same day its titles became names with a question box under each heading (R9), and the archives were
removed (R10). Then B2, B3, B4, B5, B6, B7, B8, B9, A1 and A2 were converted by the same rules, and
their md sources were deleted. The reader has not reviewed these ten pages yet. The Section C pages (C1 to
C3) are tree pages too, with the additions in section 7.

## 1. What the reader asked for

The reader named two problems with the pages.

1. **References to material not yet taught.** A sentence that points to a later section makes the reader
   stop and ask what to assume about it. The old B1 lede named B2, B3, B4, B5 and B6 in its first
   paragraph. The reader: "this drastically increase the mind working load".
2. **Reference-dense "How this section fits" paragraphs.** The B2 one named about ten other sections.
   The reader: "Something like this is very anooying, a lot of reference, hard for me to actually build the
   relation we need visualization for dependencies".

The reader's design, in their words: "start from a seed a root, and then expand knowledge as a tree, and the
progression only requires what's shown before this ... after we have the tree for the knowledge points,
then we build additional edges at the end to show additional link, so it finally becomes a full graph".
Also: choose the root with care, give a big picture without big blocks of text, and visualize both the
tree and the final links.

Two later requests, after the reader saw B1:

- On titles: "The title right now is all questions, feels like this is not good. Can you still use generic
  name, but add a question to answer for each subsection? so the learner has a goal a question to figure
  out." This became R9.
- On the old pages: "remove all of the archives and don't reference and mention anything about this".
  This became R10.

A third request: the md source of a page duplicates core. "just reference the core, the core is the raw
material, and learn html is trying to make it easy for human to learn the core knowledge". So a converted
page has no md source. It is kept as HTML, and its only references to core are its Source lines.

## 2. The rules

**R1. One root per page.** The root is one concrete scene that every topic on the page explains. Choose it
with four tests:

- The reader can picture it with no prior knowledge.
- It carries the page's key numbers.
- Every module can be phrased as a question about it.
- No topic needs something that the root does not lead to.

B1's root is one request: a user opens the app, and the system has about 300ms to choose 10 of 3 billion
videos. The four modules answer four questions about that request: can the system score every video, what
makes a pick good, which product facts decide the design, and what to build first. Their titles are names
(R9): Scale and latency, Objectives and metrics, Requirements, Baselines.
A root that failed the tests: "the clarifying questions", the old first module. Its answers name the
funnel, the labels and the stages before any of them is taught.

**R2. Branch order follows need.** A branch comes after every branch it needs. In B1 the speed branch
comes before the quality branch, because the quality topics use the ranker's heads, the slate and the A/B
test. The speed topics need none of the quality topics.

**R3. One parent per topic.** Each topic builds on exactly one topic above it: its parent in the tree. The
parent comes first. The page order is the tree in depth-first order: a topic, then all of its subtree,
then its next sibling. The line under each topic heading names the parent and nothing else:
`<div class="dep">Builds on <a class="ref" href="#sB1-2-2">B1.2.2</a> The three-stage funnel</div>`.

**R4. No forward references.** Teaching text may link only to topics above it. It never names a later
page. A term that belongs to a later page is defined in place in one sentence, or left
out. The failure this prevents: the reader stops to guess what a later section will say.

**R5. Uses across branches become links.** A topic may use a topic on another branch, if that topic is
above it. The text says "(see B1.2.3)", and the pair goes into the page's link list with a one-line reason.
Example: the auction topic (B1.3.7) uses "the reserved ad slot" from B1.2.4, so the link list holds
B1.2.4 -> B1.3.7, "The winning ad fills the slot that re-ranking reserves."

**R6. What is removed.** The "How this section fits" paragraph. "Used later by" lines. Every pointer to a
later page. Module intros shrink to two to four sentences that look back only. Source lines stay, and
they cite core by core's own numbers.

**R7. A big picture at both ends.** After the lede, a map figure draws the tree: the root at the top, one
column per module, each topic indented under its parent, each box a link to its heading. The last module
draws the graph: the same tree plus every link as a dashed curve. Pointing at a topic, or tapping it,
shows what it builds on, what comes next, what it uses and what uses it, with the reasons. A table of
all links sits under the graph. The page ends with "the section in five sentences".

**R8. Figures come after the terms they show.** A figure that labels Recall@100 or MMR goes after the
paragraph that defines them, not before. In B1.2.2 the funnel figure moved below the metric table.

**R9. Titles are names, and each heading opens with its question.** A module or topic title is the
generic name of its subject, the term the reader will meet elsewhere: "Latency budget", "Eligibility
filters", "Ad auctions". It is never a question ("Why not score every video?") and never a claim ("Scoring
every video takes days"). The question goes in a box directly under the heading, after the Builds-on line
of a topic:

```
<aside class="co co-goal"><div class="co-k">Question to answer</div><p>The user sees only 10 videos. Why
does ranking hand 50 to re-ranking?</p>
</aside>
```

Every module and topic has one, the last module included. The question uses only words the reader already
has; the new term is in the title and is defined in the text. The topic's text answers the question. The
node in `tree-data` repeats it as `q`: the map shows it when the reader points at a box, and the graph
shows it in its panel. The failures this prevents: a page of question titles reads as a quiz and leaves no
names to remember, and a topic with no stated question gives the reader no goal.

**R10. No archive and no change notice.** A converted page replaces the old one. The old version is not
kept as a copy in the repository or linked from the index, and no lesson page and not the index mentions
the change. Git history holds the old version. This document is where the changes are recorded. The
failure this prevents: the reader meets two versions of the same material, and a notice adds text that
teaches nothing.

## 3. Files and workflow for a converted page

**The HTML is the source.** No page has an md source: the md files were deleted, and `learn/md/` with
them. Each page in `learn/html/`, such as `B1-problem.html`, is edited directly. A page holds all of its
old md content, restructured; the md files are in git history.

**The tree data.** One block in the page holds the tree and the links. The map and the graph are drawn
from it when the page loads, so an edit to the block redraws both.

```
<script type="application/json" id="tree-data">
{"nodes":[{"id":"B1.1","t":"short label for the map","p":null,"q":"the question in its box"},
          {"id":"B1.2","t":"...","p":"B1.1","q":"..."}, ...],
 "links":[{"a":"B1.2.3","b":"B1.2.6","why":"one sentence: why the later topic uses the earlier one"}, ...],
 "summary":"B1.6"}
</script>
```

- `nodes` are in page order, which must be depth-first order. `p` is the parent; the root has `null`.
  `q` repeats the question in the node's box, word for word.
- `links` go from an earlier topic `a` to a later topic `b`. A link never repeats a parent edge.
- `summary` is the last module (the graph). It is not a node.

**To add a topic:** add its heading, its Builds-on line and its question box in the HTML, and its node
(with `q`) in `tree-data`, in the same position. **To add a link:** add "(see B1.x.y)" in the later topic's text, and the link with its
reason in `tree-data`.

**The tools.**

| Tool | What it does for a converted page |
|---|---|
| `learn/build.py` | A page with no md source is static, and no page has one now. So the build rewrites no page: it only updates each page's two navigation bars, and it writes `index.html` |
| `learn/check.py` | ASCII, the style lint on the page text, unique figure ids, `node --check` on every script, and a parse of `tree-data`. The tree checks: headings in tree order, every Builds-on line names the parent, no title that is a question, a question box under every module and topic heading whose text matches `q`, no link to a later topic, no mention of a later page outside Source lines. A link to an earlier topic on another branch that `tree-data` does not list is a warning |
| `check-constants.py` | Scans the page text with the rules it applies to core. The FIXED, PITFALL and WEAK callouts are skipped, because they quote an old claim on purpose |
| `make_index.py` | The index card lists the page's own modules, read from its `<h2>` headings |
| `check.py --shots` | Copies `tree-data` into each figure's test page, so the map and the graph draw there too |

The four new figures of B1 were written as HTML: `viz-B1-map` and `viz-B1-6-graph` (drawn from
`tree-data`), `viz-B1-1-request` (static) and `viz-B1-3-7-auction` (two buttons). The graph opens with a
topic selected when the page address ends in `#graph-B1.4.3`; the screenshots use this.

**How B1 was produced.** The topics were drafted in markdown in a scratch folder. A one-time script
converted the draft with `build.py`'s own `convert()` and `link_refs()`, inserted the Builds-on lines,
reused the old figures under their new ids, and wrote the page. The script and the draft are not kept in
the repository, because the HTML is now the source. A second one-time script renamed the titles and moved
each topic's "The question." paragraph into its box (R9). B2 to A2 were produced the same way, each in
its own scratch copy of the site: a markdown draft and a list of links per page, turned into the page by
a one-time generator that checks the tree. The generator and the drafts are not kept either. To write a
new page the same way, rewrite those scripts or ask for them to be added under `learn/authoring/`.

## 4. What moved where

A converted page numbers its topics in learning order, so its numbers no longer match core's module
numbers. Each topic's Source line names its core module. `learn/authoring/tree-moves.md` holds one table
per page, from the old notes number to the new one, with a note on the modules and topics that were
split or merged.

The outline files in `learn/authoring/new-outline/` still list core's modules by core's numbers. They
were left as they are, because they describe core, and the outline pipeline and `overview.html` read
them.

## 5. Checklist for the next page

1. Read the page's core files, `weakness/` for the page, and `trajectory.md`.
2. Choose the root with the four tests in R1. Write it as one scene with its numbers.
3. List the topics. Give each one parent. Order the branches by need (R2). Check that the order is
   depth-first.
4. Write each topic in GUIDE.md's topic format, with the Builds-on line. Delete every forward reference
   and every mention of a later page. Define borrowed terms in place.
5. Give every module and topic a generic name as its title, and put its question in the box under the
   heading and in `q` (R9). Check that each topic's text answers its question.
6. List the cross-branch uses as links, each with a one-sentence reason. Keep the ones a reader needs;
   B1 has 30.
7. Put the map after the lede and the graph module last, with the five sentences.
8. Produce the HTML page, delete the md source, and renumber the references from other pages (section
   6). Keep no copy of the old page and add no notice about the change (R10).
9. Run `python3 learn/build.py`, `python3 learn/check.py --page An --render`, the screenshots in light and
   dark mode, and `python3 check-constants.py`. Look at every PNG, including the graph with a topic
   selected.
10. Add the page's move table to `tree-moves.md`.

## 6. Cross-page references

**A page cites only earlier pages.** The reading order is A1, A2, B1 to B9, then C1 to C3. A topic may
use a topic of an earlier page, as a link written "(see B2.3.4)". It never names a later page outside
its Source lines, and `check.py` reports such a mention as an error. The failure this prevents is the
one in R4: the reader stops to guess what a later page will say.

**A1 and A2 define recommender terms in place.** The ML fundamentals come first (since 2026-12-27), and
their examples come from the recommender. So a term that Section B teaches in full, such as ranker, head or
InfoNCE, is defined in one sentence where A1 or A2 first uses it. A page of Section B may link back to
A1 or A2, for example "(see A1.4.3)". It still says in a few words what the mechanism does, because a
reader who knows the fundamentals may start with Section B.

**How the references were renumbered (2026-12-11).** This record uses the letters of that date, when
A1 to A9 were the recommender pages, and B1 and B2 the ML fundamentals. The ten pages A2 to B2 were converted at the same
time, so each one kept its references to the other nine in their old numbers. A1's numbers were already
final. After the pages were installed, one script pass rewrote every link to another converted page, its
text and its `#s...` anchor, through that page's table in `tree-moves.md`. The pass read only the
original text, so no number was mapped twice: A3.1 -> A3.2 and A3.2 -> A3.3 did not chain. It left
alone the links within a page, the links to A1 and the Source lines, which cite core. Of the 372 links
to another converted page, 302 changed number and 70 kept it. A search of the teaching text then found
16 plain mentions without a link. 14 were renumbered by hand, such as "the clickbait pattern of A2.3.6"
in A5, and 2 kept their numbers. No md file was left to renumber.

**How the letters were swapped (2026-12-27).** A1-A9 became B1-B9, and B1 and B2 became A1 and A2, in the
pages, the tools, the outline and core, with the file and folder names. Only the letter changed, never a
number after it. The pointers from the fundamentals to recommender topics were then reworded or removed,
because those topics now come later.

**If a page is renumbered again,** apply its table the same way: to every link into it from a later page
(`grep -o 'href="B5-ranking.html#s[^"]*"' learn/html/*.html`) and to every plain mention outside the
Source lines.

## 7. Section C: interview design pages

C1 to C4 were asked for on 2026-12-11 by a collaborator on this repository: one page per design
problem (ads recommendation, short-video recommendation, nearby places, ranking for value). On 2026-12-13
the collaborator had C4 merged into C1, because the two pages answered the same problem: C4's own topics
and every fact C1 lacked moved into C1, and C1's root states C4's prompt as a narrower wording of its own.
So Section C has three pages, C1 to C3. Sections A and
B teach every topic of the system once; a Section C page lays out one interview answer from start to end.
Rules R1 to R10 apply, with these additions.

**The order of the branches is the order of the answer.** The root (C?.1 The prompt) states the
question, the words used on every branch, the job in one sentence and a 45-minute time plan; the numbers
are asked for in Problem navigation. Then come Problem navigation (six topics: Business objectives, Model
objective, the step that turns the predictions into the final score, Scale, Latency budget and stages, and
Other constraints; each question with the answer to assume if the interviewer leaves it open; on C1, since
2026-12-26, the scoring step, Ad auction, comes before Model objective), Training data and labels, Features,
Data challenges and their fixes, Rules and models, the branch that only this problem needs (Auction and
pacing in C1; Blend, re-ranking and exploration in C2), Evaluation, and Deployment. A branch that a later
branch uses comes first (R3): C3's own branch, Geographic retrieval, is C3.3, before the data branch. The
order follows the path of a request, and then the launch (P9, P11, P15 and P16 in `partc-preferences.md`).
C1 has it since 2026-12-22, and C2 and C3 since 2026-12-27 (P39). The last module is Connections and
summary, as on every page.

**The assumed facts are grouped, and they sit in Problem navigation.** The groups come in this order
(set by the reader on 2026-12-12): Items (active count, new per day), Users (total or monthly active, daily
active), Requests (requests per user per day, items per request, and the ad load or the page's
counterpart), Interactions (the rates of the events the page predicts), the goal (what the customer pays
for, or what the platform maximizes), and Latency budget. A group with no fact on the page is left out,
not filled with a guess. No page has a facts table in its root (P2 in `partc-preferences.md`; C1 since
2026-12-13 at the reader's request, C2 to C4 the same day at the collaborator's): the counts sit in the
Scale topic, one question per fact in the groups above, the goal in Business objectives, and the latency
budget in the latency topic.

**The reader's own frame.** The reader prepares these answers with a frame of their own, and each
preference is logged, with its reasons and the pages it is applied to, in `partc-preferences.md`. A
preference is applied to C1 first; C2 and C3 follow only when the reader asks. On 2026-12-12 C1's Problem
navigation took the reader's frame (P3 there): Business objectives, Model objective, Ad auction, Scale,
Latency budget and stages, and Other constraints. On 2026-12-13 C1's training-data and features branches
became one branch, Data, labels and features, in the reader's six-part order (P4 there): data collection,
feature groups, feature engineering, labels, the split, and the problems in the data. Later the same day the
collaborator split it in two again: C1.3 Training data and labels holds what the system collects and learns
from (collection, labels, the split and the problems in the data), and C1.4 Features holds what the models
read (groups, encoding, cold start, training-serving consistency). The six parts stay, in their order within
each branch, so C1 has the same branches as C2 to C4 again. Later on 2026-12-13 the collaborator asked for
C1's whole frame on C2 to C4 ("just make the rest similar with C1"), so P2 to P6 now hold on every
page; P5 applies to C1, the one page with advertisers since C4 was merged into it. On 2026-12-27 the reader
asked for the same again, for everything decided on C1 since then, so the three pages share one frame and one
set of design decisions. P39 says what C2 and C3 took over, and what stays C1's own because it is about ads.

**Problem navigation says what, not how.** Set by the collaborator on 2026-12-13 (the change under P3 in
`partc-preferences.md`). Problem navigation finds out what the problem is and what the model predicts:
the goals and their metrics, the predicted events and the number of tasks, the auction or the page's
scoring step, the scale, the latency budget with the stages it forces, and the other constraints. How to
build the system is technical detail for the later branches: the loss, the heads, the model of each
stage, the index and the serving. A definition that Problem navigation held moves to the first later
topic that needs it; nothing is deleted. C2 and C3 took the rule the same day. With the numbers of
2026-12-27, the definitions sit here. On C1: two-tower and the ANN index in C1.4.1, the head in C1.2.3, log
loss and AUC in C1.5.3.1, DCNv2 at the opening of C1.6. On C2: two-tower and ANN in C2.4.1, the head in
C2.3.2, log loss in C2.5.3.1, AUC in C2.5.1.1, DCNv2 at the opening of C2.6. On C3: two-tower and ANN in
C3.3.1, the head in C3.4.2, log loss in C3.6.3.1, AUC in C3.6.1.1, DCNv2 at the opening of C3.7.

**Every topic has two layers.** Set by the collaborator on 2026-12-13 (P6 in `partc-preferences.md`), so
that what to say is kept apart from what explains it: the reader keeps the big picture, and skips what
they already know. First applied to C1's Problem navigation, then the same day to every topic of C1
(C1.2 to C1.7), and then to every topic of C2 and C3 (C?.2 to C?.7). The prompt (C?.1) and the summary
module keep their form. After the question box and
"When to raise it.", each topic has:

1. One framed box, "What to lay out" (`<aside class="co co-say">`, label `<div class="co-k">What to lay
   out</div>`): what the answer says about the topic in the first pass, such as the questions to ask, the
   answers to assume, the choices and what they decide, as short tables or a numbered list, with a
   closing "So:" line where one helps. It replaces the Key idea box. Read alone, the boxes are the whole
   design. A figure comes right after the box and stays visible: a figure inside a closed block would
   draw at zero size.
2. The explanations, under the caption "Explanations" (`<div class="ex-group">`): closed `<details
   class="ex ...">` blocks, each with a tag and a one-line summary (`<summary><span
   class="ex-tag">Why</span><span class="ex-sum">...</span></summary>`). Why (`ex-why`) holds the example,
   the reasons, what changes if an answer differs, and what goes wrong. Terms (`ex-terms`) defines every
   term that the box uses, and its summary lists them. Follow-ups (`ex-fu`) holds the interviewer's next
   questions with their answers, as `<ol class="fu">` items whose question is `<p class="fu-q">`.
   When the box is lettered (a, b, c ...), a long Why block follows the same letters: one section
   heading per letter, `<p class="ex-sec">a. Rows and positives</p>`, named as in the box, and the bold
   labels under it carry no letter. What goes wrong gets its own `ex-sec` heading, with no letter.
   Added 2026-12-16, after C1.5.1.3's Why block had 22 labels with repeated letters.
3. The Source line, last.

A note after the page's map, "How to read this page" (`<p class="ex-legend">`), says how to read the boxes
and the blocks. One script follows it. Each branch opening ends with a button (`<p class="ex-ctl"><button
type="button" class="ex-toggle">`) that opens or closes the blocks of that branch only, up to the next
h2. The styles are in `assets/style.css`, under the comment "Section C Problem navigation".

**A long topic may have numbered parts.** Set by the reader on 2026-12-15 (P8 in `partc-preferences.md`),
first for C1.5.1, then for C1.5.2, which absorbed the topics on the ranker's heads and losses. A modeling topic runs in the order the model is built and used: Overview,
Architecture, Training, Inference. Since 2026-12-22 its evaluation is a part of the topic Evaluating each
model, in the Evaluation branch (P16). C2 and C3 have parts in the same places as C1 since 2026-12-27 (P39).
The parts are not tree nodes, because a tree page has one
level of topics under a branch: each part is an `<h4>` inside the topic, numbered like C1.5.1.1, with
the id `pC1-5-1-1`. The topic keeps its title, question and tree-data entry (C1.5.2's question was widened when the two
topics were folded into it), and opens with a numbered
list of its parts, linked to their headings. Each part has the two layers above (its own box, its own
Why, Terms and Follow-ups blocks) and its own Source line.

**No Baseline branch.** The page is one full design from the prompt to the summary, so it has no
separate branch for a simple end-to-end system (removed 2026-12-12 at the collaborator's request,
because the page as a whole is already the full solution). The end-to-end pass is the second row of the
time plan: state the objective and the stages, then walk the topics marked "In every answer" once, a
minute or two each, and go deep after that. What a Baseline branch held goes to the first topic that
needs it: the objective and the stages to Problem navigation, the training row and its labels to the
first data topic, the models to the opening of Rules and models, the metric definitions to the first topic
that scores a model, and the upgrade path to the topic on the InterFormer ranker. Every page follows
this rule. The stages topic names the stages without the models, and the metrics are defined in the data
challenges (the part Data leakage: C1.5.3.1, C2.5.3.1, C3.6.3.1).

**Two lines in every topic.** After the question box, "When to raise it." says In every answer, If time
allows, or If the interviewer asks. "In every answer" marks the topics of the first pass, nine to thirteen
per page. Before the Source line, "Interviewer follow-ups" asks two or three questions, with the answers in
a closed details block. On every page the follow-ups are the Follow-ups block of the two layers
(above), with each question next to its answer.

**Model defaults.** Retrieval starts with a two-tower model, ranking with DCNv2, and the InterFormer ranker
is the upgrade of the ranker on every page: C1.6.4 since 2026-12-19, C2.6.4 and C3.7.4 since 2026-12-27.
Wukong, the upgrade before it, is one row of the table that compares the ranking models. No popularity, rule
or logistic regression step comes before the defaults (set by the reader on 2026-12-12). The branch Rules and
models names the models and the upgrade. The ranker then changes alone, with retrieval, the features and the
labels kept fixed, and the new ranker ships only if it wins an A/B test. It has two towers. A user tower, after InterFormer, reads the user's
sequence features (four event lists), steered by the user's other features, and gives one user embedding per
request. A mixed tower joins that embedding with each item's own and interaction features and crosses them in
DCNv2 (partc-preferences.md, P1 and P8). The DCNv2 ranker is the baseline and reads no sequence feature. The
InterFormer ranker adds the sequence features, and the mean of a list's tokens (C1.4.3.4, C2.4.3.4, C3.5.3.4)
is the one simple method it is compared with (P26). Any definition
that an old ladder topic held, such as the smoothed CTR, moves to the first topic that uses it. Wide &
Deep is left out of Section C on purpose; the B5 page teaches it.

**Each page stands alone.** A Section C page links to no other page, so a renumbering of Sections A and B never
breaks it. Its Source lines cite core.

**General practice is marked.** A claim that core does not hold yet is written as general practice,
with no invented number and no claim about what a named company runs. Its Source line says "general
practice, not yet in core", and `partc-not-in-core.md` lists it. When core gains the claim, cite core
and delete the row.

**No review of papers.** A Section C topic gives the chosen design and, where a comparison helps, one
or a few simple methods. It does not survey the methods of other papers: an interview answer has no
time for a survey (set by the reader on 2026-12-24, P25 and P26). Material that leaves a page for this
reason goes to Section B only where core backs it. The details that core lacks are listed in the
preference's entry in `partc-preferences.md`, so they can enter core later.

**Interview framing is allowed here only.** `check.py` skips the interview-framing lint on C pages, and
the standing rule in CLAUDE.md still holds for everything else.

