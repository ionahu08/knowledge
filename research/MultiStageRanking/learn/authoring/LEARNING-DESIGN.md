# Learning design: tree pages

This document records the general changes the reader asked for on 2026-12-11. They apply to A1 now.
They will apply to the other pages one at a time, after the reader reviews A1. Use it with `GUIDE.md`:
GUIDE.md still sets the sentence rules, the topic format and the figure code rules. Where the two
disagree, this document wins for a page that has been converted.

Status, 2026-12-11: A1 is converted and waiting for the reader's review. A2 to B2 are not converted.

## 1. What the reader asked for

The reader named two problems with the pages.

1. **References to material not yet taught.** A sentence that points to a later section makes the reader
   stop and ask what to assume about it. The old A1 lede named A2, A3, A4, A5 and A6 in its first
   paragraph. The reader: "this drastically increase the mind working load".
2. **Reference-dense "How this section fits" paragraphs.** The A2 one named about ten other sections.
   The reader: "Something like this is very anooying, a lot of reference, hard for me to actually build the
   relation we need visualization for dependencies".

The reader's design, in their words: "start from a seed a root, and then expand knowledge as a tree, and the
progression only requires what's shown before this ... after we have the tree for the knowledge points,
then we build additional edges at the end to show additional link, so it finally becomes a full graph".
Also: choose the root with care, give a big picture without big blocks of text, and visualize both the
tree and the final links.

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

A1's root is one request: a user opens the app, and the system has about 300ms to choose 10 of 3 billion
videos. The four modules are four questions about that request: can the system score every video (speed),
what makes a pick good (quality), which product facts decide the design (facts), and what to build first.
A root that failed the tests: "the clarifying questions", the old first module. Its answers name the
funnel, the labels and the stages before any of them is taught.

**R2. Branch order follows need.** A branch comes after every branch it needs. In A1 the speed branch
comes before the quality branch, because the quality topics use the ranker's heads, the slate and the A/B
test. The speed topics need none of the quality topics.

**R3. One parent per topic.** Each topic builds on exactly one topic above it: its parent in the tree. The
parent comes first. The page order is the tree in depth-first order: a topic, then all of its subtree,
then its next sibling. The line under each topic heading names the parent and nothing else:
`<div class="dep">Builds on <a class="ref" href="#sA1-2-2">A1.2.2</a> The funnel: three stages</div>`.

**R4. No forward references.** Teaching text may link only to topics above it. It never names a later
page (A2 to A9, B1, B2). A term that belongs to a later page is defined in place in one sentence, or left
out. The failure this prevents: the reader stops to guess what a later section will say.

**R5. Uses across branches become links.** A topic may use a topic on another branch, if that topic is
above it. The text says "(see A1.2.3)", and the pair goes into the page's link list with a one-line reason.
Example: the auction topic (A1.3.7) uses "the reserved ad slot" from A1.2.4, so the link list holds
A1.2.4 -> A1.3.7, "The winning ad fills the slot that re-ranking reserves."

**R6. What is removed.** The "How this section fits" paragraph. "Used later by" lines. Every pointer to a
later page. Module intros shrink to two to four sentences that look back only. Source lines stay, and
they cite core by core's own numbers.

**R7. A big picture at both ends.** After the lede, a map figure draws the tree: the root at the top, one
column per module, each topic indented under its parent, each box a link to its heading. The last module
draws the graph: the same tree plus every link as a dashed curve. Pointing at a topic, or tapping it,
shows what it builds on, what comes next, what it uses and what uses it, with the reasons. A table of
all links sits under the graph. The page ends with "the section in five sentences".

**R8. Figures come after the terms they show.** A figure that labels Recall@100 or MMR goes after the
paragraph that defines them, not before. In A1.2.2 the funnel figure moved below the metric table.

## 3. Files and workflow for a converted page

**The HTML is the source.** `learn/md/A1-problem.md` is deleted. `learn/html/A1-problem.html` is edited
directly. The page holds all of the md's content, restructured; the md itself is in git history.

**The tree data.** One block in the page holds the tree and the links. The map and the graph are drawn
from it when the page loads, so an edit to the block redraws both.

```
<script type="application/json" id="tree-data">
{"nodes":[{"id":"A1.1","t":"short label for the map","p":null}, {"id":"A1.2","t":"...","p":"A1.1"}, ...],
 "links":[{"a":"A1.2.3","b":"A1.2.6","why":"one sentence: why the later topic uses the earlier one"}, ...],
 "summary":"A1.6"}
</script>
```

- `nodes` are in page order, which must be depth-first order. `p` is the parent; the root has `null`.
- `links` go from an earlier topic `a` to a later topic `b`. A link never repeats a parent edge.
- `summary` is the last module (the graph). It is not a node.

**To add a topic:** add its heading and its Builds-on line in the HTML, and its node in `tree-data`, in
the same position. **To add a link:** add "(see A1.x.y)" in the later topic's text, and the link with its
reason in `tree-data`.

**The tools.**

| Tool | What it does for a converted page |
|---|---|
| `learn/build.py` | An `html/` page with no md source is static. The build never rewrites it; it only updates its two navigation bars. Its headings still count as targets for "See A1.2.3" on other pages |
| `learn/check.py` | ASCII, the style lint on the page text, unique figure ids, `node --check` on every script, and a parse of `tree-data`. The tree checks: headings in tree order, every Builds-on line names the parent, no link to a later topic, no mention of a later page outside Source lines. A link to an earlier topic on another branch that `tree-data` does not list is a warning |
| `check-constants.py` | Scans the page text as it scans learn/md. The FIXED, PITFALL and WEAK callouts are skipped, as in md |
| `make_index.py` | The index card lists the page's own modules, read from its `<h2>` headings |
| `check.py --shots` | Copies `tree-data` into each figure's test page, so the map and the graph draw there too |

The four new figures of A1 were written as HTML: `viz-A1-map` and `viz-A1-6-graph` (drawn from
`tree-data`), `viz-A1-1-request` (static) and `viz-A1-3-7-auction` (two buttons). The graph opens with a
topic selected when the page address ends in `#graph-A1.4.3`; the screenshots use this.

**How A1 was produced.** The topics were drafted in markdown in a scratch folder. A one-time script
converted the draft with `build.py`'s own `convert()` and `link_refs()`, inserted the Builds-on lines,
reused the old figures under their new ids, and wrote the page. The script and the draft are not kept in
the repository, because the HTML is now the source. To convert the next page the same way, rewrite that
script or ask for it to be added under `learn/authoring/`.

## 4. A1: what moved where

A1's numbers now follow the learning order, so they no longer match core's module numbers. Each topic's
Source line names its core module.

| New | Title | Old notes number | Core |
|---|---|---|---|
| A1.1 | One request (the root) | new | A1.1, A1.3 |
| A1.2 | Why not score every video? | A1.3 | A1.3 |
| A1.2.1 | Scoring every video takes days | A1.3.1 | A1.3 |
| A1.2.2 | The funnel: three stages | A1.3.2 (first half) | A1.3 |
| A1.2.3 | The 300ms budget | A1.3.2 (second half) | A1.3, A8.1 |
| A1.2.4 | Why ranking passes on 50 videos | A1.3.3 | A1.3, A6 |
| A1.2.5 | Rules that remove videos before scoring | A1.3.4 | A1.3 |
| A1.2.6 | When each part runs: online, nearline, offline | A1.3.5 | A1.3 |
| A1.2.7 | How big the system is | A1.3.6 | A1.3 |
| A1.3 | What makes a pick good? | A1.2 | A1.2 |
| A1.3.1 | What the feed can observe: three signals | A1.2.1 (first half) | A1.2 |
| A1.3.2 | Why one signal is not enough | A1.2.1 (second half) | A1.2 |
| A1.3.3 | Labels and goals | A1.2.2 (first half) | A1.2 |
| A1.3.4 | Offline evaluation and the A/B test | A1.2.2 (second half) | A1.2, A5.5 |
| A1.3.5 | Creators: how concentrated exposure is | A1.2.4 | A1.2 |
| A1.3.6 | The value of one impression | A1.2.3 | A1.2 |
| A1.3.7 | Ads: one slot, sold by auction | new (core had no topic in the notes) | A1.2 |
| A1.4 | Which facts decide the design? | A1.1 | A1.1 |
| A1.4.1 | Eight facts that shape the funnel | A1.1.1 (questions 1-8) | A1.1 |
| A1.4.2 | Users: consent, markets and surfaces | A1.1.2 | A1.1 |
| A1.4.3 | Six facts that add rules | A1.1.1 (questions 9-14) | A1.1 |
| A1.4.4 | Items that expire | A1.1.3 | A1.1 |
| A1.5 | What to build first? | A1.4 | A1.4 |
| A1.5.1 | A working baseline first | A1.4.1 | A1.4 |
| A1.6 | How the pieces connect (graph, five sentences) | new | none |

Figure ids moved with their topics, for example `viz-A1-3-2-funnel` became `viz-A1-2-2-funnel`.
Two wording fixes inside figures: the consent figure says "the user" in place of a gendered pronoun, and
the ladder figure ends at DCNv2 alone.

The other pages' references to A1 were renumbered by this table: 74 references in 20 files under
`learn/md/`. Their Source lines cite core, so they did not change.

The outline file `learn/authoring/new-outline/A1.md` still lists core's four modules. It was left as it
is, because it describes core A1 and the outline pipeline and `overview.html` read it.

## 5. Checklist for the next page

1. Read the section's core files, `weakness/` for the section, and `trajectory.md`.
2. Choose the root with the four tests in R1. Write it as one scene with its numbers.
3. List the topics. Give each one parent. Order the branches by need (R2). Check that the order is
   depth-first.
4. Write each topic in GUIDE.md's topic format, with the Builds-on line. Delete every forward reference
   and every mention of a later page. Define borrowed terms in place.
5. List the cross-branch uses as links, each with a one-sentence reason. Keep the ones a reader needs;
   A1 has 30.
6. Put the map after the lede and the graph module last, with the five sentences.
7. Produce the HTML page, delete the md source, and renumber the references from other pages.
8. Run `python3 learn/build.py`, `python3 learn/check.py --page An --render`, the screenshots in light and
   dark mode, and `python3 check-constants.py`. Look at every PNG, including the graph with a topic
   selected.
9. Add the page's move table to section 4.
