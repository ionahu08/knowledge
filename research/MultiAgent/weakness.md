# Weaknesses & Learning Gaps

**Purpose:** Track concepts, distinctions, and skills that are hard to grasp, require repeated explanation, or feel fragile. This helps both you (for focused review) and Claude (for better teaching tailored to your struggles).

**Rules:**
- Append-only; never delete entries (even when you overcome them, mark as overcome instead)
- Record the specific confusion, not just "this is hard"
- Include what explanation worked or didn't work
- Link to qa.md entries that address this weakness

---

## Current Weaknesses

### Where the stopping decision lives: model authority versus harness authority

**What's hard:** Treating the model's control over stopping as absolute. Given a harness with a 20-turn cap where the model stopped at turn 7, the run was correctly attributed to the model, but the cap was judged to make no difference "in general".

**Why it's hard:** In the common case the model stops first, so the harness's authority never fires and is therefore invisible. Nothing in the observed behavior distinguishes "the model owns this decision" from "the model owns this decision within limits".

**What fixed it:** A two-row table separating two different powers - who *can end* the run versus who *can prevent the other from ending it*. The model can stop; the harness can stop the model; only the second is a veto. Formulated as: the model decides when it is *done*, the harness decides when it is *over*.

**The follow-on insight (initially missed, then supplied):** with no cap at all, the model owns stopping outright, which shows the harness's authority is **constructed, never inherited**. Default is unlimited delegation; every bound is a line someone wrote.

**Status:** resolved - re-tested with the no-cap case and answered correctly.

**Related:** [[What does harness mean]], connects forward to Phase 6.2 (bounds and control)

---

### Workflow versus agent: using "steps known in advance" as the test

**What's hard:** Reaching the right classification through a criterion that does not generalize. Plan-then-execute (model writes a plan at runtime, then the plan is walked mechanically) was correctly called a workflow, but justified as "the sequence and number of steps are known" - which is false for that system, since the model generates the plan at runtime.

**Why it's hard:** Static workflows really do have known step counts, so the criterion works on the easy cases and fails silently on the interesting one. A right answer from a wrong test gives no signal that the test is broken.

**What fixed it:** Replacing the criterion with the feedback edge: **can results change the path?** Plan-then-execute has no path from step results back into the choice of next action, which makes it a *dynamic workflow* - runtime-generated, then fixed. Demonstrated by the minimal flip: keep the plan, let the model revise the remainder after each step, change nothing else.

**Refinement added after re-test:** adaptive control flow is necessary but not sufficient. `while attempts < 3` also changes path based on results. The full test is two parts: results change the path, **and** a model makes that choice.

**Status:** resolved - re-tested with a retrieval-verify-retry loop and classified correctly.

**Related:** [[Workflow versus agent]], connects forward to Phase 2.2 (who plans)

---

### Splitting for reasons independent of capability

**What's hard:** Asked which forcing function justifies splitting a job a single agent *already performs perfectly*, both privilege separation and single identity were named, but the reasoning given was "another agent can evaluate the output to ensure quality" - which the premise rules out. If the output is already perfect, an evaluator catches nothing.

**Why it's hard:** Every driver for splitting feels like it is ultimately about better output, so a premise that removes the quality gap seems to remove all the reasons.

**What fixed it:** Separating what happens when things go right from what happens when they go wrong. Performance and blast radius are orthogonal: a perfect agent that is compromised still holds every permission granted to it, and its track record reduces the damage by nothing. Then the residual case for identity was supplied as **demonstrability** rather than quality - a correct output cannot be *shown* correct from inside.

**New term that needed defining:** demonstrability - being able to show a result is true, as distinct from it being true. Its structural requirement is that the checker be incapable of being influenced by the thing checked, which is the whole content of "independent".

**Status:** resolved - re-tested with "name a case where you split purely for demonstrability" and answered correctly (code review as an audit record rather than as a quality gate).

**Related:** [[What breaks in a single agent]], connects forward to Phase 6.5 (security) and Phase 3.2 (confidence patterns)

---

### Diagnosing tool-selection failures: ambiguity versus volume

**What's hard:** Given an agent with eighty tools picking wrong ones, the answer restated the scenario ("works with few tools, fails with many") rather than diagnosing the mechanism.

**Why it's hard:** "Picks the wrong tool" is one observation covering two unrelated causes, so it invites a single explanation.

**What fixed it:** Splitting the observation by its pattern.

| Failure mode | Observed as | Descriptions help? |
|---|---|---|
| Ambiguity | the same pair confused repeatedly | yes |
| Volume | wrong picks scattered, no pattern, worse on long runs | no |

Plus the trap: clearer descriptions are usually *longer* descriptions, so the fix actively worsens the volume case. Volume is fixed by shrinking the menu (routing, grouping, splitting agents), not by improving it.

**Status:** resolved - re-tested with a same-pair-every-time case and diagnosed correctly.

**Related:** [[What breaks in a single agent]], connects forward to Module 3.1 (router)

---

### Why a critic agent beats self-critique: the mechanism

**What's hard:** Asked for the mechanism explicitly rather than the analogy, the answer restated the analogy (someone else validating an author's work).

**Why it's hard:** The analogy is intuitive and correct, and it hides the fact that the critic is *the same model* - not smarter, not better informed, no different blind spots.

**What fixed it:** Naming the two structural sources of the advantage.

1. **Context separation.** Self-critique evaluates a conclusion while looking at the argument that already convinced it. The critic sees the output cold.
2. **Objective inversion.** The generator was rewarded for producing something defensible; the critic is instructed to find fault. Different instructions, same weights, genuinely different behavior.

**The design error it predicts:** handing the critic the generator's full reasoning transcript "for context" destroys both the quality benefit (it becomes anchored) and the evidentiary benefit (it is no longer independent).

**Status:** resolved - re-tested with the full-transcript case and answered correctly.

**Related:** [[What breaks in a single agent]], connects forward to Module 3.2 (generator and critic)

---

### Assuming hierarchy: reading the topology before answering

**What's hard:** Given a question that clearly said *pipeline* (a chain of four agents), the answer described a main orchestrator aggregating results from subagents. The wrong shape was answered.

**Why it's hard:** Two sources push the same way. The starting example was an orchestrator with workers, and the company-reporting-structure analogy makes hierarchy feel like what multi-agent *means*. So "multi-agent" retrieves "boss plus workers" before the actual shape is read.

**What fixed it:** Naming the substitution directly, and separating the two shapes. A pipeline has no coordinator; each stage feeds the next. Also corrected in the same pass: the counterweight cited was compounded nondeterminism, which explains why bugs are hard to *reproduce* across runs, not why a fault is invisible *within* one run.

**The diagnostic that came out of it:** "every part looks correct, the whole is wrong" is the signature of a **boundary fault**. In a single agent all the reasoning is in one context and the bad step can be read. Across agents the fault lives in what did not survive a handoff, and a gap cannot be inspected. Method: take the wrong element of the final answer and trace backwards, asking at each boundary whether it was present in the input. The first boundary where it was in the input but missing from the output is the fault.

**Status:** resolved - re-tested and answered correctly (lossy handoff).

**Related:** [[The four drivers and the counterweights]], the analogy traps in `study_plan/README.md`, connects forward to Modules 3.1 and 4.2

---

### Giving the label instead of the mechanism

**What's hard:** When a checkpoint asks *why*, *which mechanism*, or *what do these have in common*, the answer is reliably the correct name of the thing, and stops there.

**Why it's hard:** Classification is a genuine strength here, and a correct label feels like a complete answer because it *is* correct. Nothing about it feels incomplete from the inside.

**Occurrences:** Module 1.2 Q4 (named attention dilution, did not diagnose which of its two mechanisms was firing), Module 1.2 Q5 (named single identity, gave the analogy rather than context separation plus objective inversion), Module 1.3 Q4 (named identity and privilege, did not say what they share at the mechanism level).

**What helps:** Being told explicitly that the label is the first word of the answer, not the whole answer. Follow-up questions that make the label unusable, such as "what do these two have in common" or "what specifically breaks", since neither can be answered by naming.

**Status:** resolved, pending confirmation. Module 1.4 had two questions that could not be answered by naming ("what single question separates them" and "what now has to be built"), and both were answered with machinery. No occurrence in that module. Keep asking mechanism questions in Phase 2 before closing this out.

**Related:** Modules 1.1 through 1.4

---

### Cost can go down when you add agents

**What's hard:** The question "can five agents cost less than one" was not answered. The counterweight "multiplied cost" had been learned, and it makes the result look impossible.

**Why it's hard:** It requires holding a mechanism that had been stated but not made concrete: the whole context is resent on every turn, so a long single-agent run pays for its early material once per remaining turn.

**What fixed it:** Worked numbers. A single agent reading 100,000 tokens of documents over 30 turns pays roughly 1,500,000 tokens, because the pile is resent about 15 times on average. Five subagents each reading 20,000 tokens over 6 turns pay roughly 360,000 in total, and only short summaries cross into the orchestrator. One line version: **the single agent pays for the same documents again and again; the subagents pay for their own few documents a few times, then throw them away.**

**The condition:** this only holds when the single agent had a large context *and* many turns after it got large. With a small context or a short run, five agents cost more.

**Status:** resolved by direct teaching, not yet re-tested.

**Related:** [[The four drivers and the counterweights]], connects forward to Module 6.4 (economics)

---

## Overcome Weaknesses

*(once you solidify understanding, move entries here with a note on what helped)*

---

## Watch List

Not weaknesses, but distinctions that are easy to conflate on this topic, flagged in advance so they get named explicitly rather than blurred.

- **Agent vs loop vs context.** Three different objects. "Agent" usually names a *configuration* (system prompt plus tool set); the loop is the machinery; the context is the state that accumulates inside one run.
- **Parallel vs independent.** Two calls can run concurrently only if neither needs the other's output. The trace's lanes are both, so it is worth keeping the two properties separate.
- **Isolation as feature vs isolation as cost.** The same fact (a subagent sees only its task description) is what buys context compression *and* what makes bad task descriptions fatal.
- **Delegation vs tool use.** Spawning an agent appears in code as just another tool call, but its cost profile (a whole nested loop, N extra model calls) is nothing like a search.
- **The organizational analogy's three imports.** The company-reporting-structure analogy is being used as a running frame and is strong on decomposition, delegation economics, and information flow. Three things it smuggles in are false and should be caught on sight: (1) **seniority equals capability** - the orchestrator is usually the same model as its workers, so it cannot adjudicate them by virtue of position; (2) **agents accumulate experience** - they are typically amnesiac, with no history of which worker is reliable; (3) **hierarchy is the default** - markets, swarms, and blackboards coordinate with no manager. See the analogy tables in `study_plan/README.md`.

---

## Template

### [Concept Name]

**What's hard:** [Specific confusion or misconception]

**Why it's hard:** [Root cause - is it notation? Intuition gap? Too abstract? Something else?]

**What didn't work:** [Explanations or approaches that fell flat]

**What might help:** [Clues about your learning style that could unlock this]

**Status:** in-progress / resolved

**Related:** [[qa-entry-name]] or [[core-section]]
