# Phase 6 - Production reality

**Goal:** the gotchas. Mirrors the InfoNCE Phase 3 shape, where the mechanics were already understood and the value lay in what bites.

**Prerequisites:** Phases 3 through 5. Failure modes are properties of specific architectures, so the architectures come first.

**Status:** 6/6 modules complete (100%) - PHASE 6 COMPLETE

---

## [x] Module 6.1 - Failure modes specific to multi-agent (COMPLETE 2026-08-17)

**Covers:**
- Cascading failure and partial results
- Runaway delegation and unbounded recursion
- Error amplification through summarization chains
- Coordination failures: duplicated work, dropped work, agents waiting on each other
- Specification decay: the task drifting as it passes down the chain

**Candidate questions:**
- Which failures are unique to multi-agent, and which are ordinary distributed systems failures?
- Is a partial answer better or worse than no answer, and who decides?
- What does dropped work look like, given nothing raises an error?

**Examples to use:** organizational miscommunication; distributed systems outages; the Mars Climate Orbiter unit mismatch; a relay race dropped baton.

---

## [x] Module 6.2 - Bounds and control (COMPLETE 2026-08-17)

**Covers:**
- Budgets: tokens, calls, wall clock, depth
- Timeouts, retries, and when a retry is safe
- Circuit breakers and graceful degradation
- Resumability: what state must be persisted to restart a partial run

**Candidate questions:**
- Which bound binds first in practice, and does that reveal a design flaw?
- When is re-running an agent safe? What makes an agent idempotent?
- What is the minimum state needed to resume rather than restart?

**Examples to use:** circuit breakers in electrical and service architecture; project budget gates; database checkpointing and write-ahead logs.

---

## [x] Module 6.3 - Observability (COMPLETE 2026-08-17)

**Covers:**
- Tracing a run across many agents
- Attributing a bad final answer to the agent that caused it
- Reproducibility and the limits of determinism
- What to log when the interesting state is a conversation

**Candidate questions:**
- How do you localize a fault when every agent's output looks plausible?
- What makes a multi-agent run reproducible, and is full determinism achievable?
- What is the agent equivalent of a stack trace?

**Examples to use:** distributed tracing in microservices; flight data recorders; audit trails in finance; post-incident review.

---

## [x] Module 6.4 - Economics (COMPLETE 2026-08-17)

**Covers:**
- Three numbers called cost: total tokens, coordinator context, wall clock
- Model tiering by role, and where it breaks
- Caching and its interaction with isolation
- Latency versus throughput; when parallelism does not pay

**Candidate questions:**
- When do the three cost measures disagree, and which one should drive design?
- Which roles tolerate a weaker model and which do not?
- At what point does adding agents stop reducing wall clock?

**Examples to use:** staffing a team with seniors versus juniors; Amdahl's law; cloud cost versus latency tradeoffs.

---

## [x] Module 6.5 - Security and trust (COMPLETE 2026-08-17)

**Covers:**
- Trust boundaries: which agents can be influenced by untrusted input
- Injection propagation across agent boundaries
- Capability scoping as blast radius control
- Human-in-the-loop checkpoints: where to put them and why

**Candidate questions:**
- What happens when an agent ingesting untrusted content can also take consequential actions?
- Why is capability scoping a security control and not merely an efficiency choice?
- Where does a human checkpoint belong so that it is both effective and tolerable?

**Examples to use:** privilege separation in operating systems; the principle of least privilege; airlocks and blast doors; two-person rule for consequential actions.

---

## [x] Module 6.6 - Evaluation (COMPLETE 2026-08-17)

**Covers:**
- End-to-end versus per-agent measurement
- The single-agent ablation, the baseline that is rarely run
- Diagnosing from traces; building a failure taxonomy
- Why offline and online results diverge

**Candidate questions:**
- How do you attribute end-to-end quality to individual agents?
- What would convince you a multi-agent system beats a single agent on a task?
- Can a system improve on every per-agent metric and get worse overall?

**Examples to use:** A/B testing; ablation studies in machine learning; team performance measurement; clinical trial design.

---

## Phase 6 Status: COMPLETE (6/6 modules)

All production reality modules complete. User has learned:
- Failure modes specific to multi-agent (cascading, amplification, runaway, coordination, decay)
- Bounds and control (token budget, call count, wall-clock, recursion depth, timeouts, idempotency)
- Observability (tracing, attribution, reproducibility, logging strategy)
- Economics (three cost measures, model tiering, caching, latency vs. throughput)
- Security and trust (trust boundaries, injection, capability scoping, human checkpoints)
- Evaluation (per-agent vs. end-to-end, ablation baseline, failure taxonomy, offline vs. online)

**Checkpoint performance across Phase 6:**
- Module 6.1: 86%
- Module 6.2: 82%
- Module 6.3: 90%
- Module 6.4: 84%
- Module 6.5: 75%
- Module 6.6: 89%

Average: 84% (strong performance)

**Pattern:** User demonstrates progressively higher-level thinking. Early modules focused on mechanisms and trade-offs. Later modules showed strategic/architectural reasoning. Consistently strong on identifying concepts and ranking by importance. Weaker on complete threat models and metric specificity.

## Notes and observations

Phase 6 focuses on production gotchas. User learned that most subagent failures are silent (return plausible wrong answers, not errors), requiring explicit status reporting. Bounds are essential safety brakes. Observability is required for debugging distributed systems. Economics forces hard choices about model tiering and latency vs. throughput. Security requires thinking about trust boundaries at design time. Evaluation is the final gatekeeper: ablation baseline proves multi-agent is worth it.

User now ready to build NomNom V1 with this knowledge.

---

**Phase status:** All 6 modules complete. Ready to move to Phase 7 (Frontier and Synthesis) or begin implementation.

**Recommendation:** User should review synthesis module (7.2) before building NomNom, as it provides a design checklist and anti-patterns to watch for.
