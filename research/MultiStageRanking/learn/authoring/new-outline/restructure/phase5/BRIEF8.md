# Brief: Phase 5 - classify lines that have no close match after the reorganization

Repository: /Users/ionahu/knowledge/research/MultiStageRanking (M). Scratch: the folder of this brief (C).

## Background

The knowledge base was reorganized on 2026-12-11 into Part A (A1-A9) and Part B (B1, B2). Commit
6172e76 is the state before; the working tree (commit df18865) is after. Read `M/REORG-PLAN.md`
sections 0, 2a and 9 for what was decided. Three kinds of change were intended:
1. **Moves and renumbering.** Every topic moved to a new place; references were renumbered.
2. **Corrections.** On 2026-12-11 core fixed many wrong claims. Grep `M/core` for "Fixed 2026-12-11",
   "Clarified 2026-12-11" and "Aligned 2026-12-11"; each note quotes the old claim. The notes carry
   `> FIXED:` callouts for the same corrections.
3. **Editorial rewriting** (notes only). Module openings, "How this section fits", "Builds on" and
   "Used later by" lines, transitions, and "What to remember" lists were rewritten for the new order.
   A "What to remember" bullet about a topic that moved to another module was dropped from the old
   module's list; the receiving module was asked to write its own.

A script compared every content line of the old files with the new files. Lines that appear (after
numbers and references are normalized away) or that have a new line with similarity >= 0.6 are fine.
The lines in your input file have NO close match. Each one is either an intended change or a loss.

## Your task

Your input: `C/OUT/<name>-missing.json` (a list of {file, ratio, old, nearest}). `old` is the line as it
was at 6172e76 (`git -C M show 6172e76:./<file>` gives its context). `nearest` is the most similar new
line, often unrelated. Search the new files yourself (grep for distinctive words and numbers), because
a line split into two or rewritten in new words will not be found by the script.

Classify every line:
- **FIXED**: the line states a claim that a 2026-12-11 correction replaced. Name the correction.
- **KEPT**: the same fact, number, example or question is in the new files in other words. Give the
  new file and line.
- **REWRITTEN-BY-DESIGN**: an opening, transition, "Builds on"/"Used later by" line, page lede, or a
  "What to remember" bullet, whose content is taught in a topic body that still exists. Give where.
- **LOST**: a fact, number, example, question, answer or figure detail that is in none of the new files.
  For each, give the old file and line, the sentence, and where it belongs now (new file, topic).

Group trivial lines (fragments of a wrapped sentence, table headers) in one bullet each.

## Rules

- Do not edit any file in M. Write only `C/<name>-classified.md`.
- Plain ASCII.
- Be exact. A LOST item that is really KEPT costs a little; a KEPT item that is really LOST is the
  failure this check exists to catch. When unsure, mark it LOST and say why.

## Report (final message)

Counts per class, then every LOST item in full (old file:line, the text, where it belongs). Keep the
other classes in the file, not in the message.
