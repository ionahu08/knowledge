# Authoring guide: the lesson pages of RecSys Lab (learn/)

Every lesson page is a tree page kept as HTML in `learn/html/`, with no md source (since 2026-12-11). A
tree page has one root, one parent per topic, no reference to material not yet taught, a map at the top
and a graph of the links at the end. `learn/authoring/LEARNING-DESIGN.md` sets this page design and the
workflow for writing and editing a page. Read it first. Where it disagrees with this guide, it wins.

This guide keeps the rules for what goes inside a page: the topic format (section 3, "The topic" and
"Architectures"), the sentence rules (section 4), math (section 5), the figure rules (section 6), the
grounding rules (section 7) and the known confusions (section 8). In section 3, rule R6 replaces the
page opening and the module opening paragraph, and rule R9 moves "The question." into a box under the
heading. Section 2 lists the files as they are now. Section 10 is the md process that ended on
2026-12-11: LEARNING-DESIGN.md section 3 and its checklist in section 5 replace it, and its checks
(steps 4 to 8) still apply. Section 9 still holds for content: every point of the outline is taught,
but under the page's own numbers.

Read all of this guide before writing. Then read `learn/authoring/example.md`, which is one finished
topic (2.2.6 Temperature, now B4.5.6) written to this guide in the old md format. Then read a finished
page, such as B1 (`learn/html/B1-problem.html`). On 2026-12-07 the reader read the first full page and
asked for the same depth and format on every page: "keep this depth", "follow the current formats". B1
keeps that depth. It is the reference for topic structure, depth, sentence style, callouts, Check
yourself questions and figures. Match it.

**Numbering.** A page numbers its modules and topics in learning order, so its numbers differ from
core's. Core is `core/<An>-*/<An.m>-*.md`, the outline `learn/authoring/new-outline/<An>.md` lists
core's topics by core's numbers, and each topic's Source line names its core module.
`learn/authoring/tree-moves.md` maps the old numbers of the notes to the new ones. Where this guide
writes `N`, `N.M` or `N.M.K`, read a code such as `B4`, `B4.3` or `B4.3.2`. A link to a topic
is written "(see B4.3.2)", and a new figure id is `viz-B4-3-2-short-name`.

## 1. What the notes are, and who reads them

The notes are detailed learning material for one reader: the owner of this repository. They teach
the whole knowledge base in `core/`, in order, from the problem to production. The reader studies
them in a browser to build a structured mental model of a multi-stage recommender system.

- The reader is technical and learns fast at the level of concepts. The reader is slower at the level
  of mechanism: the exact steps by which a thing works. So every topic teaches the mechanism.
- The reader has a light math background. Words like rank, factorization, projection and matrix need
  a definition with a tiny table of numbers before use.
- The reader rejected a one-page outline of these topics as "too coarse and abstracted and dense".
  A topic is therefore not a list of bullets. It is a worked explanation.
- `core/` is the dense reference. These notes are the opposite kind of text: they build each idea up
  from a small example, the way a good teacher does at a whiteboard.

## 2. Files and build

| Path | What it is |
|---|---|
| `learn/html/An-name.html` | a page, and its own source: edit it directly. There is no md file |
| `learn/build.py` | `python3 learn/build.py` refreshes each page's navigation bars and writes `index.html` |
| `learn/check.py` | `python3 learn/check.py --page B4 --render --shots DIR` checks a page |
| `learn/authoring/new-outline/An.md` | the topic list for every page, with the points each topic must cover |
| `learn/authoring/tree-moves.md` | the old numbers of the notes mapped to the new ones |

A page keeps its `tree-data` block in step with its headings, Builds-on lines and question boxes
(LEARNING-DESIGN.md section 3). Until 2026-12-11 the pages were built from md files in `learn/md/`,
in a markdown subset; that folder no longer exists.

## 3. Structure

### The page (`# N Title`)

1. The `# N Title` line, exactly as in the outline file.
2. One lede paragraph of one or two sentences. It names what the section explains. The index page
   shows this paragraph.
3. One paragraph headed `**How this section fits.**`. What the previous sections established, what
   question this section answers, and what later sections need from it. Use "See 3" style references.
   A tree page drops this paragraph (LEARNING-DESIGN.md, R6): it starts with the map instead.

### The module (`## N.M Title`)

1. The heading, with the number and title from the outline. Do not add the `[core x.y]` tag.
2. An opening paragraph of 60 to 150 words. It states the question the module answers and why it
   comes after the previous module. The outline's `>` line under the `##` heading is the seed.
3. The topics, in outline order.
4. A last subsection `#### What to remember`, with 4 to 8 bullets. Each bullet is one fact the reader
   must keep, stated flat, with its key number if it has one. This is the reader's summary layer.

### The topic (`### N.M.K Title`)

Each topic is a complete explanation that can be read on its own. The approved section 1 page has
about 500 to 900 words of prose per topic, and about 900 to 1,600 counting its tables, Check
yourself and answers. The reader asked to keep that depth. A topic that needs more is fine. A topic
padded to reach a length is not. Use this order, and drop a part only when it truly does not apply:

1. **`**The question.**`** One to three sentences. Say exactly what this topic answers.
2. **The example.** A concrete case small enough to hold in your head: three videos, two users, one
   batch of four. Use an `> EXAMPLE:` callout or a short table. Prefer the examples and numbers that
   `core/`, `qa/` or `review/` already use.
3. **The mechanism, step by step.** Numbered steps. Each step names the component that performs it:
   "the ranking model scores 100 candidates", "a lookup table after the model maps 0.30 to 0.10".
   Never write a step with no actor, like "change the guess".
4. **A figure**, where a picture or a dial shows the mechanism better than words (section 6).
5. **The general rule**, stated only now, after the example has made it visible.
6. **What goes wrong.** Every rule comes with its failure and, where core has one, the number. The
   reader asks "why do we care about this?" whenever a rule arrives without its failure.
7. **Callouts** where they apply: `> KEY:` for the one idea to keep, `> PITFALL:` for a common wrong
   move, `> WEAK:` and `> FIXED:` as described in section 8.
8. **Same pattern elsewhere**, when core or review gives one: the same mechanism in search,
   e-commerce, ads, jobs or RAG. State the generic principle in one sentence after it.
9. **`#### Check yourself`**: two or three open questions, then the answers in a details block (see
   the example). Question 1 asks the reader to walk through the mechanism. Question 2 asks for the
   same fact in a different setting or domain, because facts that only surface under their original
   wording are a recorded weakness of this reader. An optional question 3 probes a boundary case.
   Answers are written out in full sentences, with the arithmetic done.
10. **The source line**, last: `*Source: core 3.3 (Index Sizing); qa Q51; review R02 #11.*`

### Architectures

Any topic that presents a model or a layer includes a **shape table**: one row per step, with columns
for the step, its input and its output, in counted numbers ("300 numbers", "64 numbers per video",
"a 100 x 64 table"). The reader asked for shape tables again and again. Anchor every new architecture
to one the reader already knows (two-tower, DCNv2, DLRM), and say what is the same and what differs.

## 4. Sentence rules

These come from the reader's own corrections. Each was stated after a real sentence failed.

**Build up, do not summarize down.** A correct summary does not teach. It only reads as correct to
someone who already knows the answer. Start with the small case, work it fully, then state the rule.

| Do not write | Write |
|---|---|
| "You are measuring a new model using a log written by the model you want to replace." (as an opening) | Start with six videos the old model showed, which ones got clicks, and what happens when the new model ranks a video the old one never showed. State the general point after. |

**Logic first. Every link visible.** One step per sentence, under about 20 words. Connect sentences
with "because", "so", "then", "first", "finally". The conclusion of an argument comes first; a new
idea still starts from its example.

| Do not write | Write |
|---|---|
| "It is the denominator, not the false positives themselves, that makes FPR look small when negatives dominate." | "FPR looks small at low prevalence. Because FPR divides by all negatives, and negatives are 98% of the data, 147,000 false positives become only 0.15." |
| "Were we to cut K to 50, which saves little since the scan dominates, recall would fall in a way no later stage could recover." | "Cutting K to 50 saves almost no time. Because the scan dominates search cost, K changes only about 1.6%. It also costs recall, and no later stage can recover a missing item. So K stays at 100." |

**Flat sentences. No rhetoric.** No cleft sentences ("It is X that Y", "What matters is X"). No
"Not X, but Y". No dash used for a pause. No clause stacked on the end for emphasis. No contrast set
up and then revealed. Subject first: do not open a sentence with a subordinate clause.

| Do not write | Write |
|---|---|
| "Model 3 is perfect - three out of three - and it measured exactly the same as Model 1, which is the worst of the four." | "Model 3 is perfect. But with the offline data we have, Model 1 and Model 3 get the same score." |
| "One model, four different answers, because the denominator moved every time." | "Precision changes at each cutoff because the denominator changes." |

**No metaphor for a mechanism. Say the numbers.**

| Do not write | Write |
|---|---|
| "FPR hides the false positives" | "FPR divides 147,000 by 980,000, so it reads 0.15" |
| "the weights get wild" | "the weights become very large, up to 100" |

**No personification.** A model, metric or number does not want, reward, punish, notice or suffer.

| Do not write | Write |
|---|---|
| "the model is punished where it differs" | "picks that differ from the old model have no label, so they are counted as misses" |

**No word that has to be decoded.** No spatial metaphor for an abstract relation, no idiom, no verb
with two meanings in context. `check.py` flags many of these as lint warnings; reread every flagged line.

| Do not write | Write |
|---|---|
| "log loss sits one level above the order" | "log loss uses the score values; the other metrics use only the order" |
| "why log loss cannot be gamed" | "why you cannot improve log loss by reporting a probability other than the true one" |
| "where this bites" / "this closes the loop" | "where this causes a problem" / "this connects to Step 8" |
| "log loss falls" / "the metric moves" / "the explanation landed" | "log loss decreases" / "the metric changes" / "the explanation was understood" |

Technical terms stay (proper scoring rule, prevalence, propensity, monotonic). Define each one the
first time it appears on the page.

**One word for one thing.** Stated by the reader on 2026-12-13: two words for the same thing read as
two different things, and the reader has to work out that they are the same. Pick one word and keep
it on the whole page. A named variant is defined once as that word plus its qualifier, and is never
paired with the word as an alternative. The same word is not reused for a different meaning.

| Do not write | Write |
|---|---|
| "The bid or the target says what one click is worth." | "The bid says what one click is worth." The industry names (CPC, target CPA, CPM) appear once, in a names note, and the page says "bid per conversion" everywhere else, formulas included. |
| "the target is the share of exposure that comes only from past exposure" (target already means target CPA on the page) | "the aim is to remove only the share of exposure that comes from past exposure" |

Both rows date from 2026-12-13, and the rule is unchanged. Since 2026-12-23 no advertiser sets a bid
on C1 (preference P21 in `partc-preferences.md`). The page's words are now bid strategy, max bid,
pacing multiplier and paced bid, and its names note holds bid cap, target CPA and target ROAS.
Since 2026-12-24 (preferences P22, P23 and P24) C1 also keeps one word for each level of a prediction:
CTR, POST_CLICK_CVR and POST_IMPRESSION_CVR are head outputs, eCVR is the model output, and the final
eCVR is the number that the auction reads. The three kinds of heads and their losses have the same
names: the CTR head, the POST_CLICK_CVR head and the POST_IMPRESSION_CVR head. C1 no longer writes
pCTR, pCVR or pConv, nor "click head", "CVR head" or "conv head". The old names stay in five places
on purpose. The Terms of C1.2.1 say that Section B writes pCTR and pCVR (B1.3.6). The Source line of
C1.2.3 says that core writes them. Three Source lines cite a core section whose title holds pCTR. C2 and
C3 use none of these names: C2 writes p_click, p_watch and P(none), and C3 writes pClick, pSave, pIntent
and pVisit. CTR and CVR also stay the names of the observed rates,
so a sentence that could mean either one says "the predicted CTR". A conversion with no click is a
view-through conversion. The value per impression is the paced bid x eCVR, never
"CTR x POST_CLICK_CVR", which names only the conversions after a click.

**Answer the question asked.** When a topic answers a question, its first sentence answers it. If
the honest answer is "nothing computes X; you choose X", say that first.

**No interview framing.** Never "an interviewer would ask", never rank material by how often it is
asked. When something matters more, say how much of the system's behaviour it explains. The Section C
pages (C1 to C3) are the exception: they are interview designs, and LEARNING-DESIGN.md section 7 sets
their format.

**No unsourced authority.** Never claim what a named company runs internally. Cite a method's origin
(for example Carbonell and Goldstein, SIGIR 1998, for MMR) and say the practice is standard.

**Plain ASCII only**, everywhere, including inside figures: `->` not an arrow glyph, `x` for times,
straight quotes, `tau` or `T` (as core uses) not a Greek letter, `-` not a long dash, `<=` not a glyph.

## 5. Math and formulas

- Write formulas like on paper, in plain ASCII, inside backticks or a fenced block:
  `P(A) = exp(s_A/T) / sum_j exp(s_j/T)`, `L = -sum_i y_i log p_i`, `a_h^g`.
- Never put words inside a formula. Put a short reason to the right as a comment, in a fenced block:
  `x_1 = x_0 * (W x_0 + b) + x_0     # one cross layer`.
- No LaTeX (`$...$`, `\frac`, `\sum`).
- No matrix or vector notation in explanations. Count numbers instead: "each video is a list of 64
  numbers"; "the table has 3 rows and 3 columns".
- Define rank, factorization, projection, dot product, softmax and similar terms with a tiny numeric
  table before using them. Example that worked for this reader: rank is "the number of truly different
  patterns in a table", shown with a table whose rows are multiples of one row.
- Keep a number when the number is the insight ("114,675 users arrive in 33 minutes, so power was
  never the constraint"). Drop the substitution that produced it. No derivation walls.
- Every number must compute. Recompute every number you write, with a script if it has more than one
  step. Numbers in the text and in a figure must come from the same unrounded computation. The example
  page once showed 0.539 in the text (from rounded logits) and 53.8% in its figure.

## 6. Figures

A figure earns its place when a picture or a control shows a mechanism faster than prose:
architectures with their shapes, data and request flows, timelines, curves and distributions,
step-by-step algorithms, before-and-after comparisons, and any parameter whose effect is the lesson.
Aim for at least one figure per module, and more where the mechanism is visual. No decorative figures.

Make a figure interactive when a parameter is the lesson: temperature, the MMR alpha, nprobe, a
classification threshold, prevalence, pos_weight, blend weights, sample size against the minimum
detectable effect, the number of cross layers, K. A slider or a step button lets the reader see the
mechanism change. Static SVG is right for architectures and flows.

### Code rules (the build and the checker depend on them)

1. A figure is a raw HTML block that starts at column 0 with
   `<figure class="viz" id="viz-N-M-K-short-name">` and ends with `</figure>` at column 0. The id is
   unique across the whole site: use the topic number plus a short name.
2. Inside: optional controls in `<div class="ctl">`, one `<svg viewBox="0 0 W H" role="img"
   aria-label="...">`, a `<figcaption>`, and an optional `<script>`.
3. The viewBox is about 640 to 720 units wide. Text inside the SVG is 13 to 15 units. Leave margins
   for labels. No label may overlap a shape, a line or another label.
4. Colours only through the CSS variables: `var(--ink)` text and lines, `var(--mute)` secondary text,
   `var(--line)` grid, `var(--panel)` and `var(--soft)` box fills, `var(--c1)` blue, `var(--c2)`
   magenta for the item being taught, `var(--c3)` orange, `var(--c4)` green, `var(--hi)` highlight.
   These switch automatically in dark mode. Never hard-code a colour.
5. A script is wrapped as `(()=>{ ... })();`. It finds its figure with
   `document.getElementById('viz-...')` and finds everything else inside that figure. Input ids and
   SVG ids (markers, gradients) are unique on the page: prefix them with the topic number.
6. A script never contains the text `</script>`. No external libraries. No network access.
7. The figure must show its starting state when the page loads, before any input.
8. The caption says what to look at, in one or two sentences.
9. Every value a figure draws is computed in the script from stated inputs, or is a number from
   core. Do not draw an invented curve shape and present it as data. When a curve only illustrates a
   qualitative claim, label it "illustration" in the caption.

The example page has one static diagram (`viz-2-2-6-steps`) and one slider figure
(`viz-2-2-6-slider`). Copy their patterns.

## 7. Grounding: nothing new enters

- Every claim must be supported by `core/` (the primary source), `qa/` or `review/`. Read the core
  modules for your topics in full, not in excerpts.
- `qa/` holds the worked derivations and examples behind core, and `review/` holds explanations the
  reader asked for and understood. Reuse their examples. They were calibrated to this reader.
- You may invent a small illustrative case (three videos, four users) only to illustrate a claim that
  core already makes, and its arithmetic must compute. You may not add a new claim, method, number or
  result that the sources do not contain.
- Use load-bearing constants exactly as core states them. `check-constants.py` lists the ones that
  appear in several files. Read it.
- The page numbering differs from the core numbering. Page section 4 is core section 3. In prose,
  refer to pages with "See 4.5.2". The build turns that into a link. Refer to core files only in the
  source line, as "core 3.3".
- If core is unclear, wrong, or two files disagree: do not edit `core/`. Do not teach the wrong
  version. If the correct version is certain, write it, and report the defect. If it is not certain,
  write only what is certain and report the question. Every report names file and line.

## 8. Known confusions and corrections

- `weakness/NN-*.md` records what this reader found hard. Read the files for your pages. Each
  recorded confusion gets a `> WEAK:` callout in the right topic. State the two things that get
  confused, then the test or the example that separates them. Aim one Check-yourself question at it.
  Write it neutrally: "These two are easy to confuse: ...".
- `trajectory.md` records how this reader learns and which explanations worked. Read it.
- Where review R02 corrected core (the `FIXED(R02 #n)` tags in the outline files; n is the R02
  entry number, as in core's citations), add a `> FIXED:`
  callout. Say what the old version claimed and why it was wrong, in two or three sentences, because
  the reader may remember the old version.

## 9. Coverage

The outline file for your page lists every topic, and under each topic the points it must cover.
Every `###` number in your range must appear, with the same number. Every bullet under it must be
explained in the topic. The outline is the floor, not the ceiling: core usually holds more, and the
detailed text should use it.

## 10. Process

This is the md process that ended on 2026-12-11, kept because steps 4 to 8 still apply. To edit a
page now, follow LEARNING-DESIGN.md section 5.

1. Read this guide, `authoring/example.md`, `CLAUDE.md` (repository and parent `research/CLAUDE.md`),
   `trajectory.md`, your outline range, and then every source for your range: core modules in full,
   the qa entries they cite, the review entries whose `Core:` line names them, and the weakness files.
2. Write your file or files in `learn/md/`.
3. Build and check: `python3 learn/build.py && python3 learn/check.py --page NN --render --shots /tmp/shots-NN`
   (use your own scratch directory). Fix every NON-ASCII, FIGURE, DUPLICATE, JS SYNTAX, JS RUNTIME,
   EMPTY SVG and BROKEN LINK line that concerns your files. Lines about pages that other writers have
   not finished yet are expected; ignore them. Other writers build at the same time as you, so a page
   you share with them (04a, 04b and 04c are one page) can show their half-finished figures. If an
   error names a figure id or a line that is not yours, ignore it. If an error looks wrong, rebuild
   and check once more before acting on it.
4. Run `python3 check-constants.py` from the repository root. It must print OK. It checks the
   pages in `learn/html/` too, except callouts that quote an old claim on purpose (FIXED, PITFALL,
   WEAK).
5. Open every screenshot of your figures (they are PNG files; read them), in light mode and again
   with `--dark`. Check that nothing overlaps, that every label is readable, and that the numbers
   match your text. For an interactive figure, also check its end states (the slider at both ends,
   each button pressed). Fix and re-check.
6. Reread every lint line, and reread your text once against section 4. Keep sentences under about
   20 words; the section 1 page has none over 26.
7. Check that every "See N.M.K" target exists in the outline files and points at the topic you mean.
8. Recompute every number once more.

## 11. Report

End with a report of: the topics written, with an approximate word count each; the figures, and
which are interactive; every defect or unclear passage found in `core/`, `qa/` or `review/`, with
file, line and the correct version if certain; and anything you could not ground.
