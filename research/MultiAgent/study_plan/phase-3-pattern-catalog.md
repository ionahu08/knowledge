# Phase 3 - The pattern catalog

**Goal:** the named patterns, each located in the Phase 2 design space, each with its cost and its characteristic failure.

**Prerequisites:** Phase 2. Patterns are points in the design space; without the axes they are a list to memorize.

**Status:** not started

**Discipline for this phase:** no pattern is recorded without its cost and its characteristic failure mode. A pattern you can only praise is a pattern you do not understand yet.

---

## [ ] Module 3.1 - Decomposition patterns (cover more)

**Covers:**
- Orchestrator and workers: fan out, gather, synthesize
- Pipeline: sequential stages, each consuming the last
- Router and dispatcher: classify, then hand to a specialist
- Recursive delegation: workers that spawn workers, and what depth costs

**Candidate questions:**
- What distinguishes a pipeline from a chain of tool calls?
- What does a router buy over giving one agent every capability?
- Why does recursive delegation degrade faster than its structure suggests?

**Examples to use:** newspaper assignment desk; an ETL pipeline; hospital triage; a general contractor subcontracting.

---

## [ ] Module 3.2 - Confidence patterns (be more sure)

**Covers:**
- Generator and critic: reflection loops, and when they stop improving
- Debate: independent positions argued to a resolution
- Ensemble plus judge: N attempts, one scorer
- Voting and quorum: when three cheap opinions beat one expensive one

**Candidate questions:**
- Why must the attempts be independent for an ensemble to help?
- At what point does a critic loop stop adding value, and why?
- When is a debate better than a vote?

**Examples to use:** peer review; a jury; second surgical opinions; ensemble methods in machine learning.

---

**The distinction to name explicitly:** decomposition patterns exist to *cover more ground*; confidence patterns exist to *reduce the chance of being wrong*. Conflating them produces systems that are expensive at both and good at neither.

---

## [ ] Module 3.3 - Shared-workspace patterns

**Covers:**
- Blackboard: agents read and write a common structure rather than messaging each other
- Group discussion: many agents, one shared transcript, a turn-taking rule
- Handoff: control transfers between agents rather than returning to a parent

**Candidate questions:**
- What problem does a blackboard solve that message passing does not?
- What governs turn-taking, and what happens when it is wrong?
- How does handoff differ from delegation in terms of who owns the task?

**Examples to use:** a war room whiteboard; a hospital shift handover; air traffic control handing an aircraft between sectors; a wiki.

---

## [ ] Module 3.4 - Market patterns

**Covers:**
- Contract net: announce a task, collect bids, award it
- Auctions and pricing for allocation under scarcity
- Why economic mechanisms appear whenever no central planner has enough information

**Candidate questions:**
- What information does a bidder have that a central assigner does not?
- What does a market cost in latency and overhead?
- When does allocation by price beat allocation by rule?

**Examples to use:** freight and haulage exchanges; cloud spot instance markets; ride-hailing dispatch; classical contract net protocol.

---

## Notes and observations

*(filled in as the phase runs)*
