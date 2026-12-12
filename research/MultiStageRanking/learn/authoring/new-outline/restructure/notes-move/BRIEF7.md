# Brief: Phase 4b - editorial pass on the moved learning notes

Repository: /Users/ionahu/knowledge/research/MultiStageRanking (M). Scratch: the folder holding this brief (C).

## Background

The learning notes (M/learn/md, one HTML page per section) teach all of core with worked examples, figures and "Check yourself" questions. The knowledge base was reorganized into Part A (A1 problem ... A9 the system as a whole) and Part B (B1 training, B2 statistics). Core is already moved (M/core/A*-*/An.m-*.md). A script has moved every note topic, unchanged, into its new place, one page per section: C/OUT/A1-problem.md, C/OUT/A4a-retrieval.md ... (files sharing a prefix form one page). Headings, figure ids and certain links are renumbered. Nothing else is rewritten yet. Your job is the editing that the script could not do.

Read first: M/learn/authoring/GUIDE.md (the writing contract: page, module and topic structure, sentence rules, figures), and M/learn/md/01-problem-and-system-shape.md is the old approved page for tone and depth. M/CLAUDE.md "Standing Obligations" and the parent M/../CLAUDE.md "Plain Language" and "Logic-First Style" rules apply to every sentence you write.

## What to do, on your pages only

1. **TODO-LEDE, TODO-FITS.** Write the page lede (one or two sentences naming what the section explains) and the `**How this section fits.**` paragraph (what earlier sections established, what this one answers, what later sections need; use "See A3" style references). C/OUT/old-page-heads.md holds the old page heads; reuse their sentences where they still fit.
2. **TODO-OPENING.** Each module needs an opening of 60 to 150 words: the question the module answers (the outline's `>` question is given in the marker) and why the module comes after the previous one. When the marker says the opening came from an old module, check it still fits the new module (it may describe topics that moved away, or name the old neighbours), rewrite what does not, and delete the marker line. A `**Builds on:**` line under a module must name things that come before it in the new order.
3. **TODO-MERGE.** Two old topics now form one topic. Join them into one coherent topic in the GUIDE's topic order: one question, the examples, the mechanism, the rule. Keep every fact, number, figure and Check yourself question (two Check yourself blocks may become one with all questions). Delete the marker.
4. **TODO-WTR.** Each module ends with `#### What to remember`, 4 to 8 bullets about this module's written topics (not the stub topics). The old bullets given there may cover topics that moved to other modules: keep the ones about this module, write new ones where a written topic has none, and drop the rest (the module that now holds that topic writes its own). Delete the markers.
5. **[[REF? old -> a|b]] markers.** A link whose target is ambiguous: "See [[REF? 4.6 -> A4.7|A4.8]]" means the old module 4.6 now lives in A4.7 and A4.8. Read the sentence, choose the one meant, and write a normal link ("See A4.8"). For `[[REF? core 6.1 -> core A7.4|A7.3|...]]` in a source line, write the core module that holds the cited section (the heading in parentheses after it names the section; grep M/core for it).
6. **Transitions and leftover numbers.** Topics now sit next to different neighbours. Fix sentences that point at a neighbour that is no longer there ("the previous topic", "as the last module showed", "next, ..."), and any link still in the old numbering ("See 3.2.4", "See 5", "section 7"): map old notes numbers with M/learn/authoring/new-outline/MAP-old-to-new.json then MAP-restructure.json, and old core numbers with M/MAPPING.md. A topic that is now taught before something it uses needs a short pointer forward ("See A7.5 for how it is computed").
7. **Stale claims.** Core was corrected on 2026-12-11; the notes still state some old claims. Grep M/core for "Fixed 2026-12-11" and "Clarified 2026-12-11": each note quotes the old claim and says what is true now. Fix every place on your pages that still states an old claim, with a `> FIXED:` callout where the GUIDE says to use one. Known cases include: position click rates 50/30/10% (now relative 1.0 / 0.6 / 0.2), "the ranking stage filters out low-quality clicks", "30% of impressions", "every 6 hours" for the retrieval retrain (6-12 hours), the K saving of 1.6%, ANN latency of 40ms as index compute, loss 544.874 and 94.5%, the 100-epoch schedule, the 0.01-0.1 gradient-norm band as a rule, the 63% latency cut, Treatment A shipped, DAU 10M -> 10.05M shipped without significance, the train/test split with no gap, 48h staleness for every model, AdamW for the whole ranker, L2 inside the loss with AdamW, and the release order (rollout before the A/B test). Change only what the correction requires.
8. **Stub topics** (`> NOTE: Not in the notes yet.`) stay as they are. Do not write new topics. Nothing new enters the notes that core does not hold.

## Rules

- Edit only your own files in C/OUT. Plain ASCII. No markers may remain (`grep -n "TODO-\|\[\[REF?" <your files>` must print nothing).
- Do not change figures except where a stale claim is inside one; then recompute every number the figure draws.
- Keep the first line of a page file `# An Title` exactly; the second and later files of a page start with a `## ` module.
- Build and check in your own copy, so that other agents' half-done pages do not matter:
  ```
  W=C/work-<your agent number>; rm -rf $W; mkdir -p $W/md $W/html
  cp M/learn/build.py M/learn/check.py $W/; cp -r M/learn/html/assets $W/html/; cp C/OUT/[AB]*.md $W/md/
  cd $W && python3 build.py --force && python3 check.py --page A4 --render --shots $W/shots
  ```
  (use your page prefix). check.py must print no FIGURE, NON-ASCII, LINK or JavaScript errors for your pages; read the lint lines and fix real problems in sentences you wrote. Look at a few screenshots of figures on your pages (PNG files; read them).

## Report (final message)

Per page: openings written or changed, merges done, What to remember lists written, ambiguous links resolved, stale claims fixed (where, and the old and new claim), transitions fixed, and anything you could not resolve.
