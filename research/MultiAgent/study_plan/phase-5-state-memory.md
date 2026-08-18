# Phase 5 - State and memory

**Goal:** what agents know, what they share, and what happens when they write.

**Prerequisites:** Phase 4. Shared state is a communication channel, so the interface questions come first.

**Status:** not started

---

## [ ] Module 5.1 - Memory taxonomy

**Covers:**
- Working memory within a run; episodic memory across runs; semantic or long-term stores
- Private versus shared; what should never be shared
- Context handoff and compaction when a run outlives its window

**Candidate questions:**
- Which kind of memory does a given system actually need, and which is aspiration?
- What is lost at a compaction boundary, and how would you notice?
- When does one agent's memory belong to another agent?

**Examples to use:** an individual's recall versus an organization's filing system; institutional knowledge surviving staff turnover; a doctor's notes versus a patient's chart.

---

## [ ] Module 5.2 - Shared state and concurrency

**Covers:**
- Read-only fan-out versus agents that mutate a common resource
- Races, conflicts, and lost updates
- Isolation strategies: copies, sandboxes, transactions, checkouts
- Ordering guarantees, and which ones agents actually need

**Candidate questions:**
- What is the agent equivalent of a lost update, and what does it look like in output?
- When is optimistic concurrency (act, then reconcile) right for agents?
- Which isolation strategy fits which pattern from Phase 3?

**Examples to use:** version control branching and merging; two editors on one manuscript; database transaction isolation levels; library book checkouts.

---

## [ ] Module 5.3 - The environment as a channel

**Covers:**
- Coordinating through artifacts rather than messages
- Stigmergy: indirect coordination through traces left in a shared medium, the mechanism behind swarms
- When environment-mediated coordination beats explicit messaging

**Candidate questions:**
- How can agents coordinate with no messages at all?
- What properties must the environment have for this to work?
- Why does stigmergy scale where messaging does not?

**Examples to use:** ant pheromone trails; termite mound construction; a kanban board; a codebase as the medium through which developers coordinate.

---

## Notes and observations

*(filled in as the phase runs)*
