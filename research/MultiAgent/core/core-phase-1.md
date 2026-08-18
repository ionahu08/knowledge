# Phase 1: Foundations

> **DRAFT - not yet reviewed.** Sections 1 to 6 consolidated 2026-08-13 (Phase 1). Reshape freely until the structure matches your mental model; the banner comes off at your direction.

---

## 1. What an agent is

### 1.1 The model is a function. The agent is a loop.

Picture a brain in a jar. It can think. It cannot remember, and it cannot touch anything.

That is the model. You give it text, it gives you text back. That is all it does.

Three facts about it surprise people:

**It has no memory.** Not a short memory. None. Every call starts from nothing. If a run is on turn 5, the model has no record of turns 1 to 4. It reads the whole transcript from the top, and as far as it is concerned this is the first time.

**It cannot act.** It cannot search the web or read a file. When it "calls a tool", what it really does is write out a description of the action it wants, as data, and then stop. Something else reads that and does the work. So "tool call" is a bad name. The model asks. The harness does.

**It runs once per call.** One context in, one output out. It does not loop and it does not wait for results.

The agent adds the three things the model is missing:

| The model lacks | The agent supplies |
|---|---|
| memory | a list that grows as the run goes on |
| hands | code that really performs the actions |
| persistence | a loop that survives many calls |

**One test shows where the memory lives.** Take the line of code that appends the model's output to the list, and delete it. Now the model asks for the same search over and over, forever. It never sees that it already asked. The model did not break. Its memory was removed, and that memory was never inside the model. It was in a list in your code.

**Counting matters here.** One agent is many model calls. If three agents each take two turns, that is six calls to the same function. What made them three separate actors was three separate lists.

An agent is a context plus a loop.

*Consolidates: [[LLM versus agent - the stateless function and the loop around it]]*

### 1.2 The ingredients

A short way to write it:

```
Agent = loop( model, tools, memory ) + identity + stopping rule
```

The loop is not a fourth ingredient. It is what combines the others. Memory is what the loop does between calls. Tools are what the loop runs between calls. Take the loop away and neither has anywhere to live.

**The subtraction test** shows what each part actually does. Remove one thing and name what is left:

| Remove | What you get | Why |
|---|---|---|
| tools | a plain model call | with no tools it can never ask for one, so the loop stops after turn 1 |
| memory | an infinite loop | it repeats the same request forever, never seeing it already asked |
| the loop | a workflow with a human in it | a person has to paste results back |
| the stopping rule | a process that never ends | nothing tells it to return |
| the model | a script | no judgment, no adapting |

Two results are worth keeping.

**Tools are what make it a loop at all.** This is stronger than saying tools add abilities. With no tools there is never a second turn.

**Remove the loop and you get a person.** Someone using a chat window, running searches by hand and pasting the results back, is doing the loop's job. So "agentic" means automating the loop. It does not mean a better model.

**Two parts the short formula leaves out.**

*Identity* is the system prompt plus the task. Without it, two agents with the same machinery are the same thing. Identity is what makes one a researcher and another a reviewer.

*The stopping rule* is what turns an endless loop into an agent. And note who holds it: the model does, by choosing whether to ask for another tool. That one bit, repeated, is the whole of the agent's autonomy.

*Consolidates: [[Is "Agent = LLM + tool + memory + loop" correct?]]*

### 1.3 The harness

**The harness is the code you write around the model.** Everything in the system that is not the model itself.

The name comes from horses. The horse supplies the power. The harness connects that power to a cart and steers where it goes. A horse with no harness is still strong and still will not pull anything. Both halves of that carry over: the harness turns raw ability into useful work, and it limits where that ability can go.

What is in it: the loop; memory handling (what gets added, kept, dropped, summarized); running the tools; permission checks; limits such as turn caps, budgets, timeouts, and retries; starting and coordinating other agents; formatting results on the way back in.

**The comparison worth keeping is an operating system and a CPU.** A program cannot open a file by itself. It makes a system call, which is a request. The kernel decides whether to allow it, does the work, and returns a result.

| | Who asks | Who decides |
|---|---|---|
| Operating system | the program, by system call | the kernel |
| Agent | the model, by tool call | the harness |

Same shape, same reason. A compromised program cannot erase your disk unless the kernel lets it.

**A word to watch: orchestrator.** Sometimes it means the harness. In multi-agent work it usually means a coordinating *agent*. This file uses "harness" for the code and "orchestrator" for the agent.

**Why this word matters so much here.** Look at what the rest of this topic is about: control structure, who plans, how agents talk, what memory they share, what limits apply, how you debug it. None of that is in the model. The same model sits inside a single agent, an orchestrator with workers, a debate, or a swarm. What changes is the code around it.

**So for this topic, the architecture is the harness.** The model is close to a constant.

*Consolidates: [[What does harness mean?]]*

### 1.4 Who decides what

The useful question is not "is this thing autonomous". It is **who owns which decision**.

| Decision | Owner |
|---|---|
| What action to take next | model |
| Whether to keep going or stop | model |
| Whether that action is allowed | harness |
| Whether the action really happens | harness |
| What the result looks like coming back | harness |
| What goes into memory, and in what form | harness |
| When to give up no matter what the model wants | harness |

**The model asks. The harness decides.** Every agent works this way, whether or not anyone designed it to.

Two everyday versions. A junior employee has a company card with a spending limit: they choose what to buy, the card decides if it goes through. A self-driving car has a planner that proposes a path and a separate safety monitor that can refuse it. In both cases the part with less judgment can overrule the part with more. That pattern comes back later as a way to limit damage.

**The stopping decision needs care**, because it looks simpler than it is. Suppose the harness stops the run after 20 turns, and the model stops asking for tools at turn 7.

| | Can end the run | Can stop the other from continuing |
|---|---|---|
| Model | yes, by not asking for a tool | no |
| Harness | yes, by hitting its limit | yes |

The model can stop. The harness can stop the model. Those are different powers. The model never held the stopping decision outright. It held it inside a range the harness allowed. Turn 7 was inside the range, so its choice stood. Turn 25 would not have been.

Short version: **the model decides when it is done. The harness decides when it is over.** Usually the first happens first, so the harness's power stays invisible until something goes wrong.

**And the harness has no power it was not given.** Remove the 20-turn limit and the model can run for 900 turns. The harness does not become a lenient boss. It becomes no boss at all, because a loop has no opinion. Every limit exists because someone wrote it. The default is unlimited delegation, and each constraint is something you build.

*Consolidates: [[What an agent is, precisely - decision rights, autonomy levels, and what is not an agent]], [[Where the stopping decision lives: model authority versus harness authority]]*

### 1.5 How much autonomy: the ladder

Autonomy is not on or off. It comes in levels, by how much the model gets to decide.

| Level | The model decides | Example |
|---|---|---|
| 0 | nothing | a fixed script |
| 1 | the content of one step | it writes a query, a person runs it |
| 2 | which action, from a fixed menu | classify and route |
| 3 | which action, run automatically | a tool-using assistant |
| 4 | which action, with approval for risky ones | a coding agent that asks before deleting |
| 5 | which action, **and when to stop** | the full agent loop |
| 6 | **and who else to bring in** | multi-agent |
| 7 | and its own tools or goals | mostly research |

Two things to notice. Level 5 is where "agent" in the current sense starts, and the new power is the stopping decision. **Level 6 is where this whole topic lives.** Multi-agent is the step where the model gets a say over who is on the team, not just over what to do next.

*Consolidates: [[What an agent is, precisely - decision rights, autonomy levels, and what is not an agent]]*

---

## 2. What counts as an agent, and what counts as a system

### 2.1 Two definitions, and why you want both

The word is used in two ways, and they do not line up.

**The classical meaning**, from AI and multi-agent systems research: an agent is anything that senses its environment and acts on it to pursue goals. A thermostat counts. So does an ant, a warehouse robot, and a market maker.

The classical version lists four properties:

| Property | Meaning |
|---|---|
| autonomy | acts without step-by-step control |
| reactivity | senses and responds to its environment |
| pro-activeness | takes initiative toward a goal, not only reacting |
| social ability | interacts with other agents |

Three of those describe a lone agent. The fourth, social ability, is why there is a field at all.

**The current meaning in LLM engineering:** a model in a loop with tools, choosing its own actions and its own stopping point.

The second is a narrow case of the first.

**Keep the broad one for architecture.** If you only hold the narrow one, ant colonies, robot fleets, bidding systems, and swarms all look off-topic. They are not. They are where most of the coordination knowledge came from. Task allocation with incomplete information was worked out decades ago. It does not need reinventing because the agents now speak English.

*Consolidates: [[What an agent is, precisely - decision rights, autonomy levels, and what is not an agent]]*

### 2.2 Workflow versus agent

This is the distinction that matters most in practice.

| | Workflow | Agent |
|---|---|---|
| Order of steps | fixed before the run | chosen during the run |
| Number of steps | known ahead of time | unknown |
| Who decides it is done | the program | the model |
| Reproducible | yes | not exactly |
| Debuggable | straightforward | painful |

**The test is not "are the steps known to the author".** That test fails on the interesting case. Consider a system that asks a model for a plan, then walks the plan and calls the model once per step. Nobody knew the steps before the run, since the model wrote them. It is still a workflow.

**The real test has two parts:**

1. Can results change the path? Is there a feedback edge from what an action returned back into the choice of the next action?
2. Does a model make that choice?

Both must be yes. `while attempts < 3` also changes path based on results, and nobody calls a retry loop an agent.

By this test, the plan-then-execute system is a **dynamic workflow**. The path is made at run time, then fixed. If step 3 returns something that invalidates steps 4 to 7, they run anyway.

The smallest change that flips it: keep the plan, but let the model revise what remains after each step. Change nothing else. That one feedback edge was the whole difference.

**Practical consequence: the right default is a workflow.** Workflows are cheaper, reproducible, and far easier to debug. An agent is what you move to when the sequence of steps genuinely cannot be known ahead of time. Many systems called agents are workflows, and most of them would be better as workflows.

*Consolidates: [[What an agent is, precisely - decision rights, autonomy levels, and what is not an agent]], [[Workflow versus agent: using "steps known in advance" as the test]]*

### 2.3 Configuration versus running instance

Two different things share the word "agent".

A **configuration** is a role: an identity, a set of tools, a policy. It is a recipe. It is not running. "Code reviewer" is a configuration.

An **instance** is one live run with its own memory and its own history.

One configuration, many instances. Start three reviewers on three files and you have one agent by recipe and three by instance. It is the same as a job description versus the people holding that job.

Four things follow.

**Roles are not required.** Start three copies of the same researcher configuration on three files and you have three agents. They are identical, and it is still a multi-agent system. An ant colony is thousands of near-identical ants with no roles and no manager, and nobody disputes that it counts. If identical agents were disqualifying, the whole swarm literature would be excluded.

**Counting depends on which you mean.** Three researchers is one agent by configuration and three by instance. Say which.

**Debugging needs instances.** A log line saying "the researcher agent failed" is useless when six were running. Logs need instance identifiers, not role names.

**Memory attaches to instances, and instances die.** A configuration cannot remember anything, it is a recipe. An instance can, but it ends when the run ends. So neither gives an agent knowledge that carries between tasks, and that gap is a separate problem (Phase 5).

*Consolidates: [[What an agent is, precisely - decision rights, autonomy levels, and what is not an agent]], [[What makes a system multi-agent]]*

### 2.4 The three requirements for a multi-agent system

All three are needed:

1. **Two or more agents.** Each a loop with its own context, choosing its own actions and its own stopping point.
2. **A channel between them.** Either direct messages, or a shared environment both can read and write.
3. **A coordination mechanism.** Something that settles who does what and how results come together.

Remove one and see what is left:

| Remove | What you get |
|---|---|
| the second agent | a single agent |
| the channel | two separate systems that happen to run at the same time |
| coordination | agents that could talk but have no basis for dividing work, so they duplicate or drop things |

The third does not have to be written down. An ant colony has no manager and no assignment rule stated anywhere. Each ant follows local rules and coordination comes out of that. Still coordination, just not explicit.

Two people in separate rooms working on the same report are two systems. Give them a phone line and a way to divide the sections and they become one.

*Consolidates: [[What makes a system multi-agent]]*

### 2.5 The test that does the work: tool or subagent

Most confusion here comes from one question. Both a tool and a subagent are things your agent calls. What is the difference?

| | Tool | Subagent |
|---|---|---|
| Decides anything | no | yes |
| Has its own context | no | yes |
| Number of steps | one | unknown, it chooses |
| Cost | predictable | not predictable |
| Fails how | throws an error | returns something plausible and wrong |

A tool is a function: same input, same behavior, one step, no judgment. A subagent is a loop that decides what to do, how many steps to take, and when to stop.

> **You have a multi-agent system when at least one thing your agent calls also decides.**

This is why parallel tool calls are not multi-agent. Six tools at once is still one decider. Nothing on the other end is choosing anything.

**The distinction is operational, not academic.** Classifying something as a subagent rather than a tool changes what you must build:

| | For a tool | For a subagent |
|---|---|---|
| Limits | a timeout | a token budget, a step cap, a depth cap |
| Error handling | catch the exception | check for a plausible wrong answer |
| Cost planning | multiply by call count | cannot be known in advance |
| Debugging | look at the call and its result | trace an entire nested run |
| Testing | fixed inputs, fixed outputs | may behave differently every run |

**A thing that decides needs a budget, a bound, and a way to be traced. A thing that does not decide needs none of that.** Get the classification wrong and you ship a system with no limits on the parts that most need them.

*Consolidates: [[What makes a system multi-agent]]*

### 2.6 What does not count, and the pipeline trap

| System | Many model calls | Many contexts | Many deciders | Multi-agent? |
|---|---|---|---|---|
| One agent, 20 turns | yes | no, one that grows | no | no |
| One agent, 6 parallel tool calls | no, one turn | no | no | no |
| Prompt chain, fixed steps | yes | yes | no, the path is fixed | no |
| Agent that calls subagents | yes | yes | yes | yes |
| Two agents, no channel | yes | yes | yes | no, two systems |

The column that decides is **many deciders**, plus a channel. Many model calls proves nothing. Many contexts proves nothing.

**The pipeline trap.** "Is a pipeline multi-agent?" has no answer, because pipeline names the shape, not what sits at each point.

| Pipeline of | What it is |
|---|---|
| prompt templates | a workflow, not even an agent |
| agents, each looping and deciding | a multi-agent system |

Same diagram, same arrows, different systems, different costs, different failure modes. Diagrams of multi-agent systems all look alike. Boxes and arrows tell you the topology, not whether anything in the boxes decides. **Always ask what is in the box.**

An assembly line and a restaurant kitchen have the same shape. On the line each station performs a fixed operation, so it is a workflow. In the kitchen each station decides how to handle its own tickets, so it is a multi-agent system.

**The smallest change.** What is the least you can do to turn a single agent into a multi-agent system? Give it one tool that is itself an agent. Nothing else changes: same loop, same harness. Multi-agent is not a separate kind of architecture. It is a property of what sits on the other end of a call.

*Consolidates: [[What makes a system multi-agent]]*

---

## 3. Why more than one agent

Multi-agent has to be justified by something breaking. Otherwise the extra agents are decoration. Five things break.

### 3.1 The five forcing functions

**1. Working memory is bounded.**

Think of a desk, not a filing cabinet. Storage is unlimited. The desk is what you can have in front of you at once.

The part people miss: **quality drops well before the desk is full.** It is a slope, not a cliff at the context limit. Material in the middle of a long context is recalled less reliably than material at either end. Reasoning done on top of a pile of raw text is worse than reasoning done on a summary.

There is a cost effect too. Every turn re-sends the whole context, so cost grows with the square of the conversation length.

One person reviewing 500 papers has to summarize as they go, and once summarized the detail is gone. A team of ten does not get a bigger desk. It gets ten desks.

**The limit is attention, not storage.**

**2. Attention gets diluted.**

Two separate effects. *Instructions* compete: 50 rules are each followed less reliably than 5. *Tools* compete: the model reconsiders every available tool on every turn, so a long list costs both tokens and accuracy.

When an agent picks the wrong tool, there are two different causes hiding under one symptom:

| Cause | What you see | Do better descriptions help? |
|---|---|---|
| Ambiguity | the same pair of tools confused, over and over | yes, this is the fix |
| Volume | wrong picks scattered around, no pattern, worse on long runs | no |

There is a trap in the volume case. Clearer descriptions are usually longer descriptions, which makes the volume problem worse. Volume is fixed by shrinking the menu: routing, grouping, or splitting into agents that each hold a few tools.

Calibration: the tool-count effect is real and measurable. The instruction-count effect is real but weaker, and some of what gets blamed on it is just bad prompt writing.

**3. Work runs one thing at a time.**

Five independent lookups at two seconds each take ten seconds in a row and two in parallel.

**This is the most over-used reason for multi-agent**, so be careful. A single agent can already ask for several tool calls in one turn and have the harness run them at the same time. Parallel input and output does not need multiple agents.

| What you want | What you need |
|---|---|
| several tool calls at once | one agent, parallel tool calls |
| several separate lines of investigation at once | multiple agents |

What multi-agent really buys is **parallel reasoning**: several agents each running many turns of their own work at the same time, each adapting to what it finds. One agent has one context and one train of thought.

**4. One agent has one identity.**

An agent cannot credibly check its own work. The same weights that made the mistake are judging it, and the reasoning that led there is sitting in the context arguing for itself. An author proofreading their own manuscript reads what they meant to write.

**Why a separate critic does better is worth stating exactly**, because it is not what people assume. The critic is *the same model*. Not smarter, not better informed, no different blind spots. The advantage comes from two structural things:

- **Different context.** The critic sees the output cold. It does not have the argument that already convinced the writer.
- **Opposite instruction.** The writer was asked to produce something defensible. The critic is asked to find fault. Same weights, different instructions, genuinely different behavior.

This predicts a common mistake: giving the critic the writer's full reasoning "for context" removes most of its value.

The stronger version of this forcing function is conflicting roles. A court separates prosecution, defense, and judge. Not because one person could not know all the law, but because the separation is what makes the result trustworthy.

**5. One agent needs every permission.**

An agent doing the whole job needs the union of every permission the job touches: read the database, write files, send mail, charge a card. One bad step or one injected instruction, and all of it is available at once.

Split the job and each part carries only what it needs. The agent reading untrusted web pages cannot send mail. The agent that sends mail never reads untrusted pages.

**This reason is different from the other four: it has nothing to do with ability.** Even an agent that does the job perfectly might be split, because a perfect agent that gets compromised still holds every permission you gave it. Performance describes what happens when things go right. Blast radius describes what happens when they go wrong. They are independent.

*Consolidates: [[What breaks in a single agent - the five forcing functions]], [[Diagnosing tool-selection failures: ambiguity versus volume]], [[Why a critic agent beats self-critique: the mechanism]]*

### 3.2 Three kinds of reason, not one

| # | Forcing function | Kind of problem | Fixed by |
|---|---|---|---|
| 1 | bounded working memory | capacity | more desks |
| 2 | attention dilution | capacity | narrower roles |
| 3 | one thing at a time | performance | parallel reasoning |
| 4 | one identity | trustworthiness | structural separation |
| 5 | one set of permissions | safety | least privilege |

The split that matters:

**Capacity and performance say the single agent *cannot* do the job. Trustworthiness and safety say it *should not*, even if it can.**

Mixing these up produces designs that answer an objection nobody made.

*Consolidates: [[What breaks in a single agent - the five forcing functions]]*

### 3.3 Demonstrability

**Demonstrable** means able to be shown or proved. Demonstrability is being able to *show* something is true, which is not the same as it being true.

| | Correct | Demonstrably correct |
|---|---|---|
| The output is right | yes | yes |
| Someone who does not trust you can confirm it | not necessarily | yes |

An outside auditor does not make a company's books more accurate. It makes their accuracy believable to outsiders. An audit you run on your own books proves nothing, even when the numbers were already right. One well-informed person could hear a case and reach the correct verdict, and no legal system accepts that, because the separation is the evidence.

**What creates it:** the checker has to be unable to be influenced by the thing it is checking. That is all "independent" means. It is why "I checked my own work" carries no evidentiary weight, however carefully you checked.

**Why it belongs here:** it is a reason to split that has nothing to do with quality. One agent saying "I verified this" is worth nothing as evidence. A separate agent with no access to the writer's reasoning saying it is worth something.

**Quality is about the output. Demonstrability is about what you can tell someone who was not there.**

*Consolidates: [[What does demonstrability mean?]], [[Splitting for reasons independent of capability]]*

---

## 4. Deciding whether to split

Section 3 gave five reasons splitting might help. None of them is a reason to split until you have counted what it costs.

### 4.1 The four drivers

The five forcing functions collapse into four things you are buying:

| Driver | Answers forcing function | What you get |
|---|---|---|
| Context economy | 1, bounded memory | many desks instead of one |
| Specialization | 2, attention dilution | each agent holds few instructions and few tools |
| Parallelism | 3, one thing at a time | concurrent reasoning, not concurrent input and output |
| Isolation | 4 and 5, identity and permissions | independence for trust, containment for safety |

Isolation covers two forcing functions because both are the same mechanism aimed at different problems. **Both work by blocking something from crossing a boundary.**

| Use | What must not cross |
|---|---|
| independence, for trust | the writer's reasoning must not reach the critic |
| containment, for safety | a compromised agent's access must not reach other resources |

One blocks information coming in. The other blocks capability going out. In both cases the value is in what is stopped, not in what is added.

### 4.2 The five counterweights

**1. Coordination costs work that did not exist before.** Writing the task description, the worker reading it, the worker writing a report, the parent reading and reconciling. None of that is the job. It is the price of having split the job.

It grows badly. With n agents there are n(n-1)/2 possible pairs who might need to talk:

| Agents | Possible pairs |
|---|---|
| 2 | 1 |
| 5 | 10 |
| 10 | 45 |

Work capacity grows in a straight line with n. Talking grows much faster. This is why organizations have hierarchies at all: a tree cuts 45 pairs down to 9.

There is also a floor on how fast a split job can finish. A fan-out costs one parent turn to send out, plus the worker turns, plus one parent turn to combine. Even with perfect parallelism you pay two extra coordinating turns. **For short jobs, coordination is most of the time, and the "parallel" version is slower.**

**2. Communication loses information.** Everything crossing a boundary is compressed. The summary is not the data.

The awkward part: **the benefit and the cost are the same mechanism.** You cannot keep the context savings and avoid the loss. The worker chose what mattered, using its own judgment about a question it only partly understood. What it dropped may be what the parent needed, and the parent cannot tell, because it never saw the source.

Split a novel among five translators and you get five competent translations and one inconsistent book. The loss is not in anyone's work. It is in what none of them could see.

**3. Cost usually goes up.** Each agent pays for its own prompt, its own turns, its own context resent each turn.

**But not always, and the exception is worth knowing.** Remember that every turn resends the whole context. So a single agent that pulls in a lot of material pays for that material again on every remaining turn.

| | Setup | Total cost |
|---|---|---|
| One agent | reads 100,000 tokens of documents, runs 30 turns | about 1,500,000 tokens |
| Five agents | each reads 20,000 tokens, runs 6 turns, sends a short summary up | about 360,000 tokens |

Illustrative numbers, real shape. **The single agent pays for the same documents again and again, once per remaining turn. Each worker pays for its own few documents a few times, then throws them away.** Only short summaries reach the parent, so the bulk is never resent.

This inversion needs both conditions: a large context *and* many turns after it got large. With a small context or a short run, more agents cost more.

**4. Randomness compounds.** One agent is already not repeatable. With several, the variation multiplies and combines: a small change in a worker's report changes what the parent does next, which changes what it asks for after that.

The sharp version: **you may not even be running the same design twice.** If the parent decides at run time how to split the work, two runs of the same input can produce different splits and different numbers of workers. Reproducing a bug means reproducing a structure that was itself generated.

**5. Debugging gets much harder.** The final answer is wrong. Which agent caused it?

There is no stack trace, and every agent's output looks fine on its own, because each one did reasonable work on the input it was handed. **"Every part looks correct, the whole is wrong" is the signature of a boundary fault.** The mistake is in what did not survive a handoff, and a gap cannot be inspected.

The method is to trace backwards. Take the thing that is wrong in the final answer. At the last stage, ask whether it was present in the input. If yes, that stage dropped it. If no, step back and ask again. The first boundary where it was in the input but missing from the output is the fault.

This is the cost people underestimate most, because it is invisible while designing and dominates the life of the system afterwards.

### 4.3 When splitting is a net loss

| Situation | Why |
|---|---|
| The job fits comfortably in one context | you pay coordination for nothing |
| The subtasks depend on each other | constant back and forth across a lossy boundary |
| The job is short | coordination turns are most of the runtime |
| Repeatability matters more than adapting | you multiplied randomness to buy flexibility you did not need |
| The handoff would drop the detail that matters | compression removes the answer |

A surgical team divides labor heavily and does not put two surgeons on the same incision at once. A kitchen splits cleanly because a finished dish is a good handoff, and nobody splits one sauce between two cooks mid-way.

### 4.4 The decision rule

Splitting has two parts: **the work**, and **the talking** (explaining the task, then reading back the result).

> **Split when the work is much bigger than the talking.**

Two examples make the ratio concrete.

*Good split.* Two people write a report. One researches the market, one researches competitors. Three hours of work each, ten minutes of talking total.

*Bad split.* Two cooks make one sauce and must check with each other every few seconds. Thirty seconds of work, six exchanges of talking. One cook alone is faster.

**What coupling does is the key insight.** Coupling does not make the work bigger. The sauce still takes thirty seconds. Coupling makes the *talking* bigger, and the rule compares work to talking. So dependence between subtasks ruins the ratio from the bottom.

Three things follow:

- **Big, independent, easily described subtasks are ideal.** Lots of work, little talking.
- **Coupled subtasks are the worst case,** because every round trip is paid in full and none of it is work.
- **The ratio improves with scale.** A split that is silly for three documents is obvious for three thousand.

Every manager knows this rule as "it would be faster to do it myself", and that instinct is right exactly when the ratio is bad.

### 4.5 The comparison almost nobody runs

Teams build the multi-agent version, see that it works, and ship it. They rarely test whether **one agent with the same tools and the same prompt would have done as well.**

That test is called an **ablation**: remove one part of the design and see if the result gets worse. Without it, you know the system works. You do not know that having many agents is why.

Two things worth admitting. Many systems called multi-agent are workflows by the test in section 2.2, and would be cheaper and easier to debug if built and named that way. And of the real value people report from multi-agent, much of it comes from context economy alone, which is the cheapest of the four drivers to get.

*Consolidates: [[The four drivers and the counterweights]], [[Assuming hierarchy: reading the topology before answering]], [[Cost can go down when you add agents]]*

### 4.6 Checking what a subagent returns

*(Preview of Modules 4.2 and 6.6. Recorded here because it follows directly from the lossy handoff in 4.2 above and the silent-failure row in 2.5.)*

A tool fails loudly. It throws, and you catch it. A subagent fails quietly: it returns a well-formed, confident, plausible answer that is wrong. Nothing breaks and no error is raised. So how do you check it?

**Start with why it is hard.** The parent has less information than the child, on purpose. The child read 3,000 tokens and sent back 60. The parent cannot compare the summary to the records, because it never had them.

One trap follows immediately. **A verifier agent that only sees the summary is theater.** It has the same missing information as the parent. It can check that the summary is internally consistent and sounds reasonable. It cannot check whether it is true.

**Make the output checkable.**

- **Grounding, the highest-leverage move.** Require a pointer on every claim: a document ID, a line number, a record key, a quote. A summary is not checkable. A quote plus a source is checkable in one lookup. "Most lunches were carb-heavy" versus "24 of 30 days; example 06-20, white rice 2 cups, 980 kcal". The cost is a longer output, so you trade back some of the context savings for the ability to check anything at all.
- **Ask for coverage and gaps.** What could it not find, what was ambiguous, how many records did it examine, what did it exclude. "I found 3 of the 5 things you asked for" beats a confident report about 3. Silence about the other 2 is the failure you cannot see.
- **Check internal consistency.** Counts that must add up. Cheap, catches sloppiness.
- **Validate structure.** Catches broken output, not wrong output. Nearly free, and weak.

**Check by redoing a little of the work.**

- **Spot-check a sample.** A verifier picks two or three claims and checks them against the actual source. This is what financial auditors do: they sample rather than examine every transaction. It does not prove the whole thing, but it reliably catches fabrication, because fabrication is rarely isolated. Bounded cost, which is what makes it practical.
- **Run it twice and compare.** Disagreement is a flag. The two runs must differ in something (prompt, decomposition, model) or their mistakes will match.
- **Use a critic with source access.** Real verification, unlike the summary-only critic, but you pay for the source data twice.

**Design so there is less to verify.** This group matters more than the other two.

- **Delegate extraction, keep judgment.** "Summarize the meal patterns" leaves enormous room to be subtly wrong. "Return the count of days above 800 calories" leaves almost none. **Narrow tasks are verifiable, broad tasks are not.**
- **Return references instead of conclusions.** Have the child return the 5 relevant record IDs and let the parent read those 5. You stop trusting judgment and start trusting retrieval, which is much easier to check. The cost is parent context. This is a dial you set per task, not a rule.
- **Keep results small enough to inspect.**

**The ceiling that shapes all of it:**

> **Fully verifying a subagent costs about as much as doing the work yourself.**

Check every claim against the source and you have read the source, so the delegation saved nothing. Every practical approach is therefore partial. Structural checks catch broken output, sampling catches fabrication, redundancy catches instability. **None of them catch a single careful, plausible, subtle error**, and you should not design as if they do.

**So the useful question is not "how do I verify this" but "how do I arrange things so that what I cannot verify does not matter much".** Delegate work where a mistake is recoverable rather than final. Keep high-stakes decisions in the parent with the raw data. Verify unevenly, spending effort where errors are cheap to catch and expensive to have. And if a human reviews anything, have them review **the handoff where information was compressed**, not the final answer, because by the end you are inspecting a conclusion rather than the step where it broke.

Courts have an old version of this rule. They largely refuse secondhand accounts of what someone said and require the person to testify, because a summary of testimony cannot be cross-examined.

**The point to carry: the lossy handoff is not just a cost, it is a cost you cannot fully buy back.** That is what makes interface design, in Phase 4, the highest-leverage thing in the subject.

*Consolidates: [[How do you evaluate a subagent's output when it fails quietly?]]*

---

## 5. The organizational analogy

A multi-agent system resembles a company: director, managers, individual contributors, each with a different job. This is a good analogy and worth using. It is also the analogy most likely to teach you three wrong things, so both halves are recorded here.

### 5.1 Where it maps

| Organization | Multi-agent |
|---|---|
| "It would be faster to do it myself" | the decision rule in 4.4 |
| IC detail becomes a manager summary becomes a director slide | information lost going up the chain |
| Why orgs have hierarchy instead of everyone talking to everyone | n(n-1)/2 pairs, cut to n-1 by a tree |
| A job description versus the people holding that job | configuration versus running instance |
| Segregation of duties, outside audit | demonstrability and permission separation |
| A brief that was clear to the manager and vague to the IC | the task drifting as it is passed down |

### 5.2 Where it breaks

| The analogy suggests | What is actually true |
|---|---|
| Seniority means better judgment | the coordinator is usually **the same model** as its workers. It is not smarter. Any advantage comes from what it can see, not what it is |
| Staff build up experience and know each other | agents usually have no memory across tasks, and no record of which worker is reliable |
| Duplicated effort is waste | agents are cheap, so having five do the same task and vote is often correct |
| Hierarchy is how coordination works | ant colonies, markets, and swarms coordinate with no manager at all |
| An IC can walk over and ask what the brief meant | most agent delegation is one-shot, with no way to ask back |

**How to use it:** trust the analogy on splitting work, on delegation economics, and on how information moves. Distrust it on capability, on memory, on cost, and on whether hierarchy is required at all.

*Consolidates: [[Is multi-agent like a company reporting structure?]]*

---

## 6. How it all connects

The chain so far, in one line each:

| | |
|---|---|
| **the model** | a function from text to text, with no memory and no hands |
| **the agent** | a loop that supplies the memory and the hands |
| **the harness** | the code that is that loop, and everything around it |
| **autonomy** | which decisions the loop hands to the model, and how many |
| **multi-agent** | the level where the model also decides who else is involved |

**Underneath, two ideas do most of the work.**

**1. The model only asks. Everything else is built.** It has no memory, no hands, and no power to continue. Each of those is supplied by code someone wrote, which means each is a design choice. This is why the architecture is the harness, and why removing a limit does not make the system permissive, it makes it unlimited.

**2. One agent has one context and one identity.** Every reason to split traces back to one of those two:

| Forcing function | Traces back to |
|---|---|
| bounded memory | one context |
| attention dilution | one context |
| one thing at a time | one context, so one train of thought |
| cannot check its own work | one identity |
| needs every permission | one identity |

So multi-agent is not a new mechanism. It is what you get when one context or one identity is the thing standing in your way, and you make another one.

**3. Whether to do it is one ratio.** Work inside the subtask, against the talking it takes to hand it over and get it back. Everything in section 4 is either something that raises the work side (scale, independence, bulk data) or something that raises the talking side (coupling, short jobs, lossy summaries, more agents).

Put together, the whole of Phase 1 is three questions:

| Question | Answer |
|---|---|
| What is an agent? | a loop that gives a model memory and hands |
| When is it multi-agent? | when something it calls also decides |
| Why would you want more than one? | one context or one identity is in the way |
| Should you? | only when the work is much bigger than the talking |

