# Brief: does the knowledge base cover every point of the user's reference material?

Repository: /Users/ionahu/knowledge/research/MultiStageRanking (M). Scratch: the folder of this brief (C).

## Background

The user gave reference material to check the knowledge base against: a reference framework, a
system-design framework, a project deep-dive template, and their own ML system design study notes
(a .docx) with a checklist. On 2026-12-11 each was compared with core and the gaps were added to core.
The record of that work is in M/review/R02-review-2026-09-21.md entries 44-47 and M/REORG-PLAN.md
section 7. The user now asks: is every point of that material covered?

Do not trust the earlier record. Check again, item by item, against the files as they are now.

## What to do

1. Read your source in full and list every knowledge point it names. A point is one thing a reader
   should know or be able to do (a metric, a technique, a design choice, a failure, a step of the
   process). Headings that only organize count as nothing; a point under them counts once.
2. For each point, search core (M/core/) and the notes (M/learn/md/). Record:
   - **core:** covered (module and section) / partly (what is missing) / missing
   - **notes:** taught (topic number) / stub only (topic number) / absent
   Use grep with several wordings, then read the section to confirm it really says the point.
   A word match is not coverage.
3. Skip points that are not knowledge: interview logistics, presentation advice, personal or
   company-specific facts about the user's own project. List them in one line as "out of scope".

## Rules

- Do not edit any file in M. Write your report to C/coverage-<your agent number>.md, plain ASCII.
- The report: a table point | core | notes, then a short list of every point that is "partly" or
  "missing" in core, with what exactly is missing. Then a count: points, covered, partly, missing in
  core; taught, stub, absent in notes.

## Final message

The counts, then every point that is partly covered or missing in core, one line each, with what is
missing. Then one line on how many covered points are still only stubs in the notes.
