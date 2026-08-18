# Phase 1 - Foundations: from one agent to many

**Goal:** understand precisely what an agent is, what breaks when there is only one, and what minimally constitutes a *system* of them.

**Prerequisites:** none. This is the root.

**Status:** COMPLETE - all four modules taught, checkpointed, logged, and consolidated (2026-08-14)

---

## [x] Module 1.1 - The agent, precisely

**Covers:**
- Model versus agent: a stateless function versus a loop that remembers and acts
- The ingredients: model, tools, working memory, identity, stopping rule
- Autonomy located precisely: which decision belongs to the model, which to the harness
- What is *not* an agent: a script, a single call, a human-in-the-loop workflow
- Agent as configuration versus agent as running instance

**Candidate questions:**
- What is the difference between an LLM and an agent, and how do they relate? *(discussed live)*
- Is "agent = LLM + tools + memory + loop" correct? *(discussed live)*
- Where exactly does autonomy live in an agent?
- If a human pastes tool results back by hand, what is missing?

**Examples to use:** a person with a notebook and a phone; a thermostat versus a household member; any tool-using assistant.

---

## [x] Module 1.2 - What breaks in a single agent

The forcing functions that create multi-agent systems in the first place.

**Covers:**
- Bounded working memory: context fills, and quality degrades before it overflows
- Attention dilution: more instructions and more tools make each one weaker
- Serial latency: independent subtasks executed one after another
- Single identity: one persona cannot hold conflicting stances, such as author and critic
- Undifferentiated privilege: one agent needs the union of all capabilities

**Candidate questions:**
- Which of these five is the *primary* driver in practice, and does it differ by domain?
- Why can one agent not simply be told to critique its own work?
- Is attention dilution a real effect or a folk belief? What would evidence look like?

**Examples to use:** a solo founder doing sales, engineering, and support; a single-threaded server; a generalist doctor versus a specialist referral.

---

## [x] Module 1.3 - The four drivers, and the counterweights

**Covers:**
- Drivers: context economy, parallelism, specialization, isolation
- Counterweights: coordination overhead, lossy communication, multiplied cost, nondeterminism, debugging difficulty
- The honest question: when is multi-agent a net loss?
- The single-agent baseline as the comparison that is rarely run

**Candidate questions:**
- What is the strongest argument *against* multi-agent architecture?
- Which driver justifies the cost most often, and which is usually a rationalization?
- What class of task is made strictly worse by splitting it?

**Examples to use:** Brooks's law and adding people to a late project; a two-person team versus a twenty-person team on the same deliverable.

---

## [x] Module 1.4 - What makes a system multi-agent

**Covers:**
- The minimum: two or more agents, a communication channel, a coordination rule
- Distinguishing multi-agent from mere multi-step, and from parallel tool calls
- Why parallel tool calls inside one agent are not a multi-agent system
- Agent as configuration versus agent as running instance, revisited with stakes

**Candidate questions:**
- Is a pipeline of prompt templates a multi-agent system?
- If two agents never communicate, is that a system or two systems?
- What is the smallest change that turns a single agent into a genuine multi-agent system?

**Examples to use:** an assembly line versus a machine with many parts; two people in separate rooms with and without a phone line.

---

## Notes and observations

*(filled in as the phase runs)*
