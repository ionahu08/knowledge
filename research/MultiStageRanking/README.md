# MultiStageRanking

A personal learning repository on multi-stage ranking systems (retrieval -> ranking -> re-ranking). Video recommendation is the running example.

**To read it:** open `learn/html/index.html` in a browser. It teaches all of core in order, one page per section, with worked examples and figures.

**Agents:** read `CLAUDE.md` first. It holds the workflow and the rules for every folder.

## Structure

| Path | Holds |
|---|---|
| `core/` | The knowledge, by section and module. It is the authority. Start at `core/00-INDEX.md` |
| `qa/` | Questions as asked in learning sessions, with their settled answers. Append-only |
| `review/` | Review discussions, one file each |
| `weakness/` | Concepts that needed re-teaching |
| `trajectory.md` | How to teach this learner |
| `learn/` | Learning notes derived from core: `md/` (source), `html/` (built site), `build.py`, `check.py`, `authoring/` (writing guide and outlines) |
| `papers/` | Reference papers (PDF) and paper notes |
| `check-constants.py` | Guard for numbers that appear in more than one file |

## Common commands

```
python3 learn/build.py                                  # build learn/html from learn/md
python3 learn/check.py --page 04 --render --shots DIR   # check one page and save figure screenshots
python3 check-constants.py                              # must print OK
```
