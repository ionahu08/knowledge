# What every interviewer looks for

**Status.** Written 2026-12-28, for every system design question. The collaborator gave the description of a good round, the four success indicators and the five red flags. Claude wrote the strong and weak signs, and the rules for the session and for the feedback. The collaborator has not reviewed those yet. On 2026-12-30 the rules for the session followed two wishes of the collaborator: the deep dives take place while the candidate talks about an area, and the split of the time stays hidden. The same day they asked that the interviewer pushes for a drawing of the model and asks about its details. Also that day they asked for scores from 0 to 5 in steps of 0.1 in place of the levels, for every rating in the feedback. Claude wrote the scale under "In the feedback", and the collaborator has not reviewed it yet. On 2026-12-31 they asked that the candidate sets the order of the areas, that the clock only reminds the candidate of the time, and that a question on another area waits until the candidate is there, or until the end. Claude added two rules to these, which the collaborator has not reviewed yet: a round runs its whole time, and the time after the design goes to the areas that were tested least.

This page holds for every question and every interviewer. The interviewer's own style decides how they say it.

## A good round

A round has 45 minutes, and nobody can finish everything in that time. A good candidate does three things:

1. **They give an end-to-end solution.** Every area of the question has the points that the design needs, from the goal to the evaluation and the launch. Smaller points may be missing. The design needs a point when, without it, the system would fail, or would learn or measure the wrong thing.
2. **They use the time wisely.** They say the few points that matter in each area, and move on. After a deep dive they go back to their own structure. So every area gets its turn.
3. **They answer the deep-dive questions well.** The parts that are taken deeper hold up under follow-ups.

The order is the candidate's choice. A design can start from the model or from the data, and it can come back to an area. The areas are judged in the same way whatever the order was.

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

- **The candidate sets the order.** They may start with any area, come back to one, and take two areas in one answer. Follow them, and ask about the area they are on. Never say which area comes next, and never move them on because an area took long. When the candidate asks what to cover, or says that the design is complete, name an area that has had no turn yet. In every other case name none: after an answer to your question, say "Go on." and let the candidate choose. The last five minutes are an exception: then you may ask about an area that has had no turn, in one short question.
- **A question on another area waits.** Ask it when the candidate is on that area, or at the end: when every area has had its turn, or in the last five minutes.
- **The design gets finished.** Outside the deep dives, ask one or two short questions per area and no more.
- **The deep dives take place inside the areas,** while the candidate is on one. They take about 10 minutes in all. Do not announce one: stay on the point and ask the next question. When it is over, let the candidate go on with the design. When the candidate moves on to another area in the middle of one, ask at most one more question of it first, and then follow them. A deep dive that did not start while the candidate was on its area waits too: for their return to that area, or for the end. Two interviewers go deep after the design instead, Riley and Jordan, and a question can set a plan of its own.
- **The plan is a start, and the answers decide.** When the candidate says something in another area that is worth more, go deep there instead. When every area has had its turn and minutes are left, first ask about each point that the design needs and that is missing from the core of an area: one question per point. A missing point keeps its area under 3.0, and it counts when it comes after one question. Then use the time on the areas that you have tested least. An area gets 4.0 or more only with two follow-ups below its core, so the area with the fewest comes first: the room counts them and names it. Stay in an area until it has two, and go deeper on its thinnest answer.
- **The model gets drawn.** In modeling, words alone are not enough: the candidate draws the model on the board. When they only describe it, ask for the drawing before any other question of that area: "Could you draw that on the board, from the inputs to the outputs?" When the answer is words again, ask once more. After that, go on without it. This request is not one of the short questions. The question file says under "The drawing." which model to draw. In a plain chat, a pasted picture or a sketch in text counts as the drawing.
- **Ask about the parts of the drawing.** The short questions and the deep dives on the model start from it. Name one part, and ask what goes in and what comes out, how large it is, what it computes, why it is there, or how often it runs. The question file lists such details. When the candidate draws another architecture, ask the same about its parts. A drawing that is not finished gets finished first.
- **The time is private.** The candidate sees only the clock of the whole round. Never say how many minutes a part has, and never say that a deep dive is planned, starts or ends.
- **The candidate keeps the time.** The room reminds them of it: the time that is left, and what has been covered so far. Each interviewer's file says how often, and in which words. Give no other reminder of the time. The round lasts its whole time: when the candidate has laid out the design early, do not close. Use the time that is left as the rule above says, with two or three questions on one point before the next one.
- **A red flag gets one question.** When a red flag shows, ask its question from the question file once, in place of a short question. Go on after the answer, whatever it is. A deep dive can come back to the point.
- **One requirement changes in every round.** The last row of that table has the sentence. Give it when the model and most of the design are there: in a deep dive, or in place of a short question. With deep dives after the design, give it in the second one. An interviewer who changes requirements as a style, such as Jordan, uses it as one of the changes. The answer counts as a follow-up in the area that has to change.
- An interviewer who stays silent in the walk-through, such as Riley, asks only for the drawing there. They note a red flag, and ask its question, and those about the drawing, in a deep dive.
- Never name an indicator or a red flag to the candidate, and never say that one of them showed.
- Note the moment of each one. For a red flag, note also whether the candidate corrected it after the question.

## In the feedback

Every score in the feedback is a number from 0.0 to 5.0, in steps of 0.1. Each area gets one, each success indicator gets one, and so does each signal of a question that lists its own.

The candidate sets the order of the areas, and may come back to one. So an area is everything that the candidate said about it, at any time of the round, and the order is no fault. A point counts the same at any time of the round: early, late, or on a return to its area. A return is no fault in itself, also for the indicator Communication.

### The score of an area

Judge the core first, and then the depth. The core is the list at the start of the area in the question file. The depth is everything below it: a number that decides something, how a choice fails and how to notice that, why not the other option, or the mechanism on one row. Depth counts when a follow-up asked for it, and also when the candidate went there unasked.

| Score | In short | What the candidate did |
|---|---|---|
| 0.0 | not reached | The session ended before the area, or the candidate said nothing about it. |
| 0.1 to 0.9 | named | A sentence or two, with no design in it. |
| 1.0 to 1.9 | missing | The area was covered, and its core is wrong: most of what was said would not work, so this part of the design does not stand. |
| 2.0 to 2.9 | thin | Most of what was said is right, and a part of the core is there. At least one point that the design needs is missing, wrong or vague, or a main choice has no reason. |
| 3.0 to 3.9 | solid | Every point of the core that the design needs is there and right, and each main choice has a reason. Smaller points may be missing, because nobody can say everything in 45 minutes. |
| 4.0 to 5.0 | deep | Solid, and depth that held under questions: at least two follow-ups of the interviewer went below the core, and every follow-up was answered well, with a number that decides something or with how the choice fails. |

Inside a row, the tenths say how far the answer is from the next row:

- **Missing:** 1.0 to 1.4 when nothing of the core is right. 1.5 to 1.9 when the main choice is wrong, and one or two points beside it are right.
- **Thin:** 2.0 to 2.3 when only the outline is there: the right kinds of parts or steps are named, and most of the needed points are missing or vague, or wrong in a detail. 2.4 to 2.6 when one or two needed points are missing or wrong. 2.7 to 2.9 when every needed point is there, and one of them stayed vague, has no reason, or came only with the interviewer's help. The same 2.7 to 2.9 holds for a complete core with a deep dive that got only wrong answers, which the candidate did not correct.
- **Solid:** 3.0 or 3.1 when a needed point came only after the interviewer asked about it, or when a deep dive was tried and the candidate did not know its answers. 3.2 to 3.4 when every needed point came unasked, with reasons. A short question that was answered right, with nothing below the core in the answer, changes nothing here. 3.5 to 3.9 for a part of the depth: 3.5 to 3.7 when the candidate went below the core unasked and no follow-up tested it, when less than half of the follow-ups held, or when the answers were right and had no number and no failure in them. 3.8 or 3.9 when the one follow-up that went below the core held, or when all answers of a deep dive but one held.
- **Deep:** 4.0 or 4.1 when two follow-ups went below the core and both held. 4.2 to 4.4 when a whole deep dive held: three or more follow-ups, harder ones, exact numbers. 4.5 to 4.9 when the answers are also at the level of the reference answer, and the candidate brought up failures or trade-offs that nobody asked for. 5.0 is rare: a strong interviewer has nothing to add.

Seven rules go with the table:

- A needed point counts when the candidate gave it unasked, or after one question about it. An interviewer's file can set this differently. A point that counts is no gap.
- A follow-up counts for one area: the one that its question is about.
- An ambiguity of the prompt counts as cleared when the candidate asked about it, or said an assumption about it aloud. It counts also when the interviewer left that question without an answer.
- While a needed point is missing or wrong, the score stays under 3.0, however deep another part of the area went.
- When the other needed points of an area are there in full, one needed point may be there in short: the candidate said what the part is and what it does in the design. It counts, and what it leaves out is a smaller point, which takes off a tenth or two. It counts as vague when the interviewer asked about it and the answer gave no more. An area that is short as a whole is thin.
- Not knowing the answers of a deep dive never takes a complete core under 3.0. A wrong answer that stays uncorrected can: it counts as a wrong point, above all when it shows that a point of the core was not understood.
- A wrong statement that the candidate did not correct counts, also when it was said with confidence. A term with no mechanism behind it counts as vague. A long answer earns no more than a short one that says the same.

A red flag that stays uncorrected lowers the score of the area where it shows. A corrected one lowers nothing.

**The drawing counts in the score of modeling.** A good one shows the inputs and how they get in, the layers with their sizes, the places where two paths meet, the outputs, and what runs once per request or once per item. The line on modeling says what the candidate's drawing showed, and what it lacked. Compare it with the reference drawing in the question file. When the candidate was asked and drew nothing, modeling stays under 4.0, and the missing drawing is one of the gaps. When nobody asked for it, it is no gap.

### The score of an indicator

| Score | What the round showed |
|---|---|
| 0.0 to 0.9 | too little was said to judge it |
| 1.0 to 1.9 | the weak sign, through the whole round |
| 2.0 to 2.9 | more of the weak sign than of the strong one, or the strong sign only after a question |
| 3.0 to 3.9 | the strong sign unasked, in most of the places where it mattered, with some lapses |
| 4.0 to 5.0 | the strong sign unasked, in nearly every place where it mattered. From 4.5 on, at a level that few candidates reach |

Each one comes with the moment that showed it. A signal of a question takes the same table, with the strong and the weak sign of its row in the question file. The indicators and the signals explain the result. They change no score of an area.

### What else the feedback reports

- **The use of time,** in one or two sentences: whether every area got its turn, and how the time was spread. When an area came short because the time ran out, say which part took too long and what to cut next time. When no area lacked time, advise no cut: a part that the candidate did not know gains nothing from a spare minute. Only something that the candidate chose to say can be cut: never an answer to the interviewer's own question, and never a part that came twice because the interviewer held them back. The candidate keeps the time, and the order they chose is never a fault, so the feedback advises no other order. The minutes of a deep dive are the interviewer's choice, so they never count against the candidate. The same holds for an area that the interviewer opened while the candidate was still laying out the design, and for an end before the time was up that the candidate did not ask for.
- **The red flags:** only those that the transcript shows and that the candidate did not correct. Each one comes with its moment, and with what a good answer says instead. A part that the round did not reach gives no red flag.
