# Brief: Phase 3, pass 2 - resolve cross-references to the new core modules

Repository: /Users/ionahu/knowledge/research/MultiStageRanking (M). Scratch: the folder holding this brief (C).

## Background

Old core (M/core/section-*/N.M-*.md) is being moved into new modules: one file per module of the new outline (M/learn/authoring/new-outline/A1.md ... B2.md). Pass 1 assigned every old block to a new module. A test assembly is in C/T1/ (for example C/T1/A5-ranking/A5.4-....md), and C/refs/candidates.txt lists, for every old module, where each of its line ranges went: `old lines -> new module | new heading (old heading)`.

Old core cross-references read "Part 4.7", "Parts 2.4 and 4.1", "core 3.3", "Section 6", or a bare "(2.5)". After the move they must name the new module that holds the content meant, for example "A5.4" or "B1.5". A script will rewrite them from your answers.

**Ambiguity to watch.** Old files in sections 1 and 2 number their own subsections: file 1.2 is "Part 2" with subsections 2.1-2.12, file 2.4 is "Part 4" with 4.1-4.7, file 2.6 is "Part 6" with 6.1-6.x. So "Part 2.5" inside file 1.2 may mean file 1.2's subsection 2.5 (learning-rate scheduling) or old module 2.5 (data quality). Decide from the sentence. A subsection reference points to the new module of the block that holds that subsection (find its line in the old file, then its range in candidates.txt).

## Your input

C/refs/flagged-G<n>.txt. Each reference is one entry:
```
1.1:32:255 | "Part 2.1" | in new A1.2 | 2.1 split: A2.1 (140 lines), A2.3 (115 lines)
    <the line of text, cut at 260 characters>
```
The id is old module : line : column. "in new A1.2" is the new module the referring line itself moves to. Read the full line in the old file when the cut text is not enough, and read the target in the old file or in C/T1 to see which part is meant.

## Your output

C/refs/resolved/G<n>.txt, one line per id:
```
1.1:32:255 => A2.3
1.1:33:157 => A2.2 and A5.2
1.2:273:86 => B1.6
4.7:300:12 => A5.4 (Training settings)
2.6:5:40 => KEEP
EDITLINE 2.6:41 => <the whole new line, all references on it already rewritten>
```

- **Replacement text** replaces exactly the quoted match. For "Parts 2.4 and 4.1" give the whole replacement ("A2.2 and A5.2"). For a bare "(2.5)" include the parentheses: "(B1.6)". For "see 2.5" include the "see": "see B1.6".
- Use a module number, not a topic number. Add a heading in parentheses only when the module is long and the sentence points at one specific part, as in "A5.4 (Training settings)"; use the new heading from candidates.txt.
- If the target is the module the line itself moves to, still give the module number.
- **KEEP** leaves the text as it is: use it when the match is not a cross-reference (a quoted old title, a version string), or for a reference inside a quoted historical note (`(Corrected 2026-12-07: ...)`, `SUPERSEDED`) whose meaning is the old numbering. For a historical note, prefer "core 6.1 (now A7.3)" over KEEP when the reader would need the new place.
- **EDITLINE** replaces the whole line, for a line where a reference cannot be fixed by replacing the match alone ("Part 6.1 of Section 6" becomes "A2.6"). Copy the old line exactly, change only the references and the words that depend on them, and keep leading spaces. An EDITLINE covers every reference on that line, so do not also list its ids.
- Every id in your input must appear once, as an id line or inside an EDITLINE.

## Rules

- Do not edit files in M or C/T1. Write only C/refs/resolved/G<n>.txt.
- Plain ASCII. No other text changes.

## Report

The count of ids resolved, the count of KEEP and EDITLINE, and any reference whose target content you could not find in the new core (it may have been lost or never existed).
