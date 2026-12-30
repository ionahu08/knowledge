# MultiStageRanking

A personal learning repository on multi-stage ranking systems (retrieval -> ranking -> re-ranking). Video recommendation is the running example.

**To read it:** open `learn/html/index.html` in a browser. The site is called RecSys Lab. It teaches all of core in order, one page for each of A1, A2 and B1-B9, with worked examples and figures.

**Agents:** read `CLAUDE.md` first. It holds the workflow and the rules for every folder.

## Structure

| Path | Holds |
|---|---|
| `core/` | The knowledge, one file per module: Section A (A1-A2, ML fundamentals) and Section B (B1-B9, the recommender system wiki). It is the authority. Start at `core/00-INDEX.md` |
| `MAPPING.md` | Where each section of the old core layout went |
| `qa/` | Questions as asked in learning sessions, with their settled answers. Append-only |
| `review/` | Review discussions, one file each |
| `weakness/` | Concepts that needed re-teaching |
| `trajectory.md` | How to teach this learner |
| `learn/` | The site, RecSys Lab: lesson pages derived from core, one tree page for each of A1, A2, B1-B9 and C1-C3 (C1-C3 are interview designs): `html/` (the pages, kept as HTML with no md source and edited directly, plus the index), `build.py`, `check.py`, `authoring/` (tree-page design, old -> new numbers, Section C claims that core lacks, the 2026-12-12 audit, writing guide, outline, index script) |
| `mock/` | Mock system design interviews: `questions/` (one question each), `interviewers/` (one persona each), `what-to-look-for.md` (what holds for all of them), `app/`, the interview room on claude.ai where Claude plays the interviewer, and `logs/`, the finished interviews with their feedback. Section D of the index links to it. Read `mock/CLAUDE.md` |
| `papers/` | Reference papers (PDF) and paper notes |
| `check-constants.py` | Guard for numbers that appear in more than one file |

## Common commands

```
python3 learn/build.py                                  # refresh the pages' navigation bars and learn/html/index.html
python3 learn/check.py --page B4 --render --shots DIR   # check one page and save figure screenshots
python3 check-constants.py                              # must print OK
python3 mock/app/build.py                               # rebuild the interview room's data after a change in mock/
python3 mock/logs/collect.py                            # move the interview logs that the room saved from ~/Downloads into mock/logs/
```
