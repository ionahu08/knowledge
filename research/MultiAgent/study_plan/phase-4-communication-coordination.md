# Phase 4 - Communication and coordination

**Goal:** the hard middle of the field, and where most real systems actually fail.

**Prerequisites:** Phases 2 and 3. You need the shapes before you can study what flows through them.

**Status:** 5/5 modules complete (100%) — PHASE 4 COMPLETE

---

## [x] Module 4.1 - The interface between agents (COMPLETE 2026-08-16)

**Covers:**
- Natural language versus structured schema: what each buys and costs
- Message types: task, result, question, status, error, and why systems that only have the first two get stuck
- Interface design as the primary lever on system quality
- Self-containment: what a receiver needs when it shares no context with the sender

**Candidate questions:**
- What must a task specification contain when the receiver knows nothing else?
- What does a schema prevent, and what does it prevent you from expressing?
- What happens to a system whose agents cannot ask questions back?

**Examples to use:** a work order versus a conversation; API contracts versus email; a surgical checklist.

---

## [x] Module 4.2 - Information loss (COMPLETE 2026-08-16)

**Covers:**
- Compression as the point and as the risk
- Error amplification: small distortions compounding along a chain of summaries
- Grounding: citations, quotes, and identifiers as verifiable handoff
- Why a receiver usually cannot detect a bad summary

**Candidate questions:**
- Where does the trust in a summary get paid for, if the receiver never sees the source?
- How does distortion compound across a chain of three agents versus one?
- What makes a handoff format verifiable rather than merely readable?

**Examples to use:** the telephone game; an engineer's report reaching an executive through three layers; journalism and sourcing; intelligence analysis.

---

## [x] Module 4.3 - Task decomposition and allocation (COMPLETE 2026-08-16)

**Covers:**
- What makes a task splittable, and what makes a split good
- Who decomposes: planner, router, or the workers themselves
- Assignment: static roles, dynamic routing, bidding, load balancing
- Granularity: too coarse wastes parallelism, too fine drowns in coordination

**Candidate questions:**
- What is the signature of a bad split, observed from the final output?
- Is there an optimal granularity, and what determines it?
- Which tasks are irreducibly serial?

**Examples to use:** dividing a construction project; parallel algorithm design and Amdahl's law; splitting a manuscript among translators.

---

## [x] Module 4.4 - Dependencies and synchronization (COMPLETE 2026-08-17)

**Covers:**
- Independent versus dependent subtasks; the dependency graph
- Barriers versus streaming, and what a barrier costs in wall clock
- Deadlock, livelock, and circular waiting between agents
- Termination: how a distributed system decides it is finished

**Candidate questions:**
- When is a barrier genuinely required rather than merely convenient?
- What does deadlock look like when the participants are agents rather than threads?
- How does a system with no central coordinator know it is done?

**Examples to use:** critical path method in project scheduling; dining philosophers; two departments each awaiting the other's sign-off; distributed termination detection.

---

## [x] Module 4.5 - Disagreement (COMPLETE 2026-08-17)

**Covers:**
- What happens when two agents produce contradictory results
- Resolution strategies: authority, voting, arbitration, re-litigation
- When disagreement is signal rather than noise

**Candidate questions:**
- Should a coordinator resolve a conflict itself or send it back?
- What does persistent disagreement between agents tell you about the task?
- How do you avoid resolution rules that systematically favor the confident over the correct?

**Examples to use:** appellate courts; medical second opinions; conflicting sensor readings in avionics; merge conflicts.

---

## Notes and observations

*(filled in as the phase runs)*
