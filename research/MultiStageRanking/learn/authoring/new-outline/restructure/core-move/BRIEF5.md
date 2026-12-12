# Brief: Phase 3, pass 1 - assign every old core block to a new module

Repository: /Users/ionahu/knowledge/research/MultiStageRanking (call it M). Scratch: the folder holding this brief (call it C).

## Background

The knowledge base is being reorganized into Part A (A1 problem, A2 data and labels, A3 features, A4 retrieval, A5 ranking, A6 re-ranking, A7 evaluation, A8 deployment, A9 the system as a whole) and Part B (B1 training a neural network, B2 statistics for experiments). The new outline is already done: M/learn/authoring/new-outline/A1.md ... B2.md. Each `## An.m` is a module and each `### An.m.k` is a topic; topic bullets often name their core source, as "(core 3.3)". M/REORG-PLAN.md sections 0 and 2a give the decisions (for example D1: the ranker's own training settings stay in A5.4; the generic mechanics go to B1).

Core (M/core/section-*/N.M-*.md) is still in the old order. Phase 3 moves core into the new structure: one new core file per new module, so that core An.m holds what outline An.m teaches. A script will cut and assemble the files. Your job is the judgment: where each old block goes.

## Your input

C/skel/<old module>.txt lists the blocks of one old core file, one per line: `<start line> <length> <heading>`. A block runs from its start line to the line before the next block. Read the old core file itself to judge each block; the skeleton only gives the cut points.

## Your output

For each old file you own, write C/assign/<old module>.txt: a copy of the skeleton with ` => <target>` appended to every block line. Keep the first line (the file path) as it is.

```
# section-3-retrieval-stage/3.3-vector-search-faiss.md  (block level h3)
1 2 (preamble) => DROP
3 61 Choosing a Similarity Metric => A4.6.1
64 6 How It Works => A4.6.2
70 65 Algorithm Selection => A4.6.4
121 CUT Memory per index type => A4.6.5
```

**Targets:**
- `An.m.k` (a topic number in the new outline): the block goes into new core file An.m. The blocks of one new file are ordered by topic number, and blocks with the same topic keep their old order (old module order, then line order).
- `An.m` alone: the block is an introduction for the module and goes first in that file.
- `DROP`: only for a block with no content besides headings, blank lines or a file title. A script checks that a DROP block has no other text. Anything else must go somewhere: nothing is deleted.

**Cutting a block.** Add a line `<line> CUT <heading> => <target>` to start a new block at that line, when the parts of one block belong in different modules (common in core 1.2, 4.6, 4.7, 7.1 and 7.2, whose comparisons and lessons go to the module each one compares). The heading becomes the new block's heading. Cut at a sub-heading, a bold lead-in paragraph or a list start. Never cut inside a code fence or a table. Do not cut just to follow the topic order inside one module; cut only when the parts go to different modules or when a long block holds clearly separate ideas that the outline puts under different topics. The line numbers in your file must stay in increasing order.

**How to choose the target.** Find the outline topic whose bullets this block grounds: grep the outline for distinctive phrases or numbers from the block, and use the "(core x.y)" hints. A block that grounds bullets in several topics goes to the topic where most of its content is taught. If no topic fits, use the nearest module and say so in your report.

## Rules

- Do not edit any file in M. You only write C/assign/*.txt and your report.
- Plain ASCII.
- Do not rewrite cross-references; that is pass 2.

## Report (your final message)

1. The files you assigned, with the number of blocks, cuts and DROPs per file.
2. Blocks with no good topic, and where you put them.
3. New modules that seem to get no core block from your files (only if obvious).
