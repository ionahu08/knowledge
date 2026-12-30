# What every interviewer looks for

**Status.** Written 2026-12-28, for every system design question. The collaborator gave the description of a good round, the four success indicators and the five red flags. Claude wrote the strong and weak signs, and the rules for the session and for the feedback. The collaborator has not reviewed those yet. On 2026-12-30 the rules for the session followed two wishes of the collaborator: the deep dives take place while the candidate talks about an area, and the split of the time stays hidden.

This page holds for every question and every interviewer. The interviewer's own style decides how they say it.

## A good round

A round has 45 minutes, and nobody can finish everything in that time. A good candidate does three things:

1. **They give an end-to-end solution.** Every area of the question has the points that the design needs, from the goal to the evaluation and the launch. Smaller points may be missing. The design needs a point when, without it, the system would fail, or would learn or measure the wrong thing.
2. **They use the time wisely.** They say the few points that matter in each area, and move on. After a deep dive they go back to their own structure. So every area gets its turn.
3. **They answer the deep-dive questions well.** The parts that are taken deeper hold up under follow-ups.

Only the cores say what a candidate should bring up without being asked. So a question of the file that nobody asked is never a gap. Neither is a point that only a reference holds.

## Success indicators

| Indicator | The question behind it | Strong | Weak |
|---|---|---|---|
| System thinking | Can they see the big picture beyond individual components? | starts from the goal, and says how one choice changes another part: the label decides the loss, and the loss decides the metric | explains single parts well, and never connects them |
| Trade-off analysis | Do they understand the implications of their design choices? | names two options, what each one costs in this problem, and the reason for the choice | names one method as if it had no cost, or lists several and chooses none |
| Practical considerations | Are they thinking about real-world constraints? | brings up time, scale, cost and imperfect data without being asked, with a number where it decides something | designs as if the data were clean and the compute were free |
| Communication | Can they explain complex concepts clearly? | gives the structure first, then explains a hard idea in plain words, with a small example or a drawing | uses terms without saying what they mean, or talks for long before the point comes |

## Red flags

| Red flag | In full | What it looks like |
|---|---|---|
| Over-engineering | over-engineering without considering business constraints | adds a complex part before a simple version works, and cannot say what the business gains from it |
| Ignores data quality and bias | ignoring data quality and bias issues | treats the logs as the truth, with no word on wrong, late or missing labels, or on what the old system chose to show |
| Ignores latency and scale | not considering latency and scale requirements | gives no number for the traffic, the candidates per stage or the time, even when asked |
| Weak grasp of evaluation | lack of understanding of evaluation challenges | trusts one offline number, or reads an A/B test without asking what can make it wrong |
| Cannot adapt the design | inability to adapt solutions to different scenarios | starts again, or defends the old design, when a requirement changes |

Each question file has a table under "The red flags". It says what each one looks like in that question, and what the interviewer asks once.

## During the session

- **The design gets finished.** Outside the deep dives, ask one or two short questions per area and no more.
- **The deep dives take place inside the areas,** while the candidate is on one. They take about 10 minutes in all. Do not announce one: stay on the point and ask the next question. When it is over, let the candidate go on with the design. Two interviewers go deep after the design instead, Riley and Jordan, and a question can set a plan of its own.
- **The plan is a start, and the answers decide.** When the candidate says something in another area that is worth more, go deep there instead. When every area has had its turn and minutes are left, go back to the weakest area and go deeper there.
- **The time is private.** The candidate sees only the clock of the whole round. Never say how many minutes a part has, and never say that a deep dive is planned, starts or ends.
- **A red flag gets one question.** When a red flag shows, ask its question from the question file once, in place of a short question. Go on after the answer, whatever it is. A deep dive can come back to the point.
- **One requirement changes in every round.** The last row of that table has the sentence. Give it in modeling or later, when most of the design is there: in a deep dive, or in place of a short question. With deep dives after the design, give it in the second one. An interviewer who changes requirements as a style, such as Jordan, uses it as one of the changes. The answer counts as a follow-up in the area that has to change.
- An interviewer who stays silent in the walk-through, such as Riley, only notes a red flag there, and asks its question in a deep dive.
- Never name an indicator or a red flag to the candidate, and never say that one of them showed.
- Note the moment of each one. For a red flag, note also whether the candidate corrected it after the question.

## In the feedback

The feedback reports three things beside the levels of the areas. They explain the result, and they change neither a level nor the signal. A red flag that stays uncorrected already lowers the level of the area where it shows. A corrected one lowers nothing.

- **The use of time,** in one or two sentences: whether every area got its turn, which part the candidate spent too long on, and what to cut next time. The minutes of a deep dive are the interviewer's choice, so they never count against the candidate.
- **The success indicators:** Shown, Partly or Not shown, each with the moment that showed it.
- **The red flags:** only those that the transcript shows and that the candidate did not correct. Each one comes with its moment, and with what a good answer says instead. A part that the round did not reach gives no red flag.
