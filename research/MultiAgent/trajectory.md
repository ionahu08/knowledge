# Learning Trajectory - MultiAgent

**Purpose:** Document your learning progression, prerequisites, and learning style. Helps Claude understand how you learn best and what order makes sense for future topics.

**The study plan lives in [`study_plan/`](study_plan/)** - 7 phases, 28 modules, with progress tracked per phase. This file holds the learning *pattern*; that folder holds the *roadmap*.

---

## Your Learning Pattern

Carried over from [`../InfoNCE/trajectory.md`](../InfoNCE/trajectory.md), to be confirmed or revised as this topic develops, since the subject matter is systems and engineering rather than math.

### How you learn best

1. **Intuition-first always.** Concrete examples and mental pictures before mechanics. The formal statement arrives as the compressed version of something you already hold.
2. **Concrete tables over abstract statements.** Comparisons laid out in rows and columns beat paragraphs.
3. **Proactive clarification.** You test understanding frequently and catch apparent contradictions across modules yourself.
4. **Alternative framings help.** Finding a second interpretation of something you already understand deepens mastery.
5. **No LaTeX and no special characters in teaching.** Plain ASCII text is clearer on this interface.

### Teaching directives given for this topic

- **Vary the examples.** Do not anchor every explanation to one example. Rotate across domains, including non-LLM ones, so the concepts stay general rather than becoming facts about one program.
- **The goal is general multi-agent architecture**, not a study of any single implementation. Specific systems are illustrations, never the subject.

### Observed on this topic so far

- **You compress into formulas and check them.** You proposed "Agent = LLM + tool + memory + loop" unprompted and asked for verification, which is the fastest way to surface what a compression hides.
- **You reason from mechanism outward.** Code and concrete traces are how you get traction, but they are the entry point rather than the destination.
- **You track what is absent, not just what is present.** Negative space (what a context does *not* contain) reads as informative to you.
- **You learn well through analogy, and you bring analogies in from elsewhere.** You are being taught this topic from more than one source and cross-check between them. Treat an incoming analogy as material to evaluate: state where it maps, where it breaks, and integrate it explicitly rather than accepting or dismissing it. The company-reporting-structure analogy is now a running frame, with its failure modes recorded in `weakness.md`.
- **Watch for label-without-mechanism answers.** On checkpoints you reliably produce the correct classification and sometimes stop there. When a question asks *why* or *which mechanism*, the label is the setup rather than the answer. Keep pushing past it.
- **You correct scope early.** When teaching over-anchored to your own example, you named it directly rather than letting it drift.

---

## Starting point

You arrived holding a self-authored execution trace of a small orchestrator-worker system (`references/subagent-execution-trace.html`): a coordinator that fans out to two isolated workers, each with its own tools and context, whose compressed reports the coordinator then joins into an answer.

**Role of that artifact going forward:** a worked example and a useful entry point, one illustration among many. It is not the organizing frame of this topic and not the source of the curriculum.

**What it already establishes as prior understanding** (to be tested and generalized, not assumed settled):

- An agent is a loop around a stateless model, and the loop supplies memory, action, and persistence.
- Delegation creates isolation by default: a fresh agent starts with a fresh context.
- Isolation enables compression: a worker absorbs bulk data and returns a small summary.
- Coordination happens through a narrow channel: a task description in, a result out.
- Concurrency is available when subtasks are independent.
- What an agent may do is bounded by the capabilities its configuration grants it.

---

## Progression

### Arc 1: Foundations (COMPLETE)

**Phase 1 - Modules 1.1 to 1.4:** What an agent is, what breaks in a single agent, why multiple agents exist, what makes a system multi-agent.

**Settled Q&As:** 10 entries across 4 modules covering agent basics, harness architecture, decision ownership, system composition.

**Checkpoint performance:** 20 questions asked, 13 clean on first pass, 7 needed re-teaching, all 7 resolved on re-test.

**Consolidation:** `core.md` sections 1-6, reorganized from chronological Q&A order to thematic sections.

---

### Arc 2: The Design Space (COMPLETE)

**Phase 2 - Modules 2.1 to 2.4:** The four orthogonal axes for describing any multi-agent system (control, planning, communication, agent properties).

**Settled Q&As:** 8 entries across 4 modules:
1. [x] [[Control topology - the three shapes and their bottleneck tradeoff]] (centralized, hierarchical, decentralized)
2. [x] [[Model-driven vs. code-driven planning - adaptability versus reproducibility]] (plus hybrid)
3. [x] [[Communication topology - why most systems use star or tree]] (message volume scaling)
4. [x] [[Message passing vs. shared memory - latency versus debuggability]]
5. [x] [[Agent lifetime - ephemeral versus persistent, and when pattern-finding requires memory]]
6. [x] [[Agent specialization - deep expertise versus generic flexibility]]
7. [x] Control topology applied to health/nutrition agent (Metabolic, Sleep Specialist, Nutritionist...)
8. [x] Planning applied to health investigation (model-driven adaptation vs. fixed checklist)

**Checkpoint performance across Phase 2:**
- Module 2.1: 4 of 5 mostly clean (80%+). Pattern: identifies phenomenon, skips mechanism explanation.
- Module 2.2: 3 of 5 clean (60-80%). Gaps: incomplete tradeoff analysis, mixing dimensions.
- Module 2.3: 2 of 5 clean (65-85%). Understanding solid, needs sharpening on technical terms.
- Module 2.4: 2 of 5 clean (65-100%). Pattern confirmed: core grasp, incomplete full analysis.

**Pattern across phase 2:** Student identifies correct concepts and outcomes but sometimes skips HOW/WHY explanations and doesn't complete both sides of tradeoffs when asked. Consistent with Phase 1 pattern. Core understanding is solid.

**Consolidation:** `core.md` sections 7-11. Reorganized from module Q&A into a coherent design-space narrative. Added applications to health/nutrition agent throughout.

**Key learning:** User learns best when abstract concepts are immediately grounded in their real project (health/nutrition agent investigating "why sleepy after lunch?"). Without concrete grounding, abstract patterns are hard to retain.

**Teaching notes:**
- Abstract systems concepts MUST include application section showing how they apply to user's project
- User confuses some orthogonal dimensions (homogeneity vs coupling, e.g.)
- User sometimes answers a related question instead of the specific one asked
- User reliably re-learns and re-tests well once gaps are named

---

## What worked in teaching Arc 2

- **Grounding in real application:** Adding application sections to modules 2.1-2.4 (health agent with specialist agents) made abstract concepts stick and memorable.
- **Consolidation by axis:** Reorganizing module Q&As into a "four orthogonal axes" framework was clearer than module-by-module.
- **Checkpoint patterns:** Phase 2 confirmed Phase 1 patterns. Re-teaching was targeted and effective.

---

## Consolidation Status

- [x] **Arc 1 / Phase 1 complete** - Consolidated 2026-08-13. 4 modules, 10 Q&A entries, sections 1-6 in core.md
- [x] **Arc 2 / Phase 2 complete** - Consolidated 2026-08-16. 4 modules, 8 Q&A entries, sections 7-11 in core.md

### Arc 3: Pattern Catalog (IN PROGRESS)

**Phase 3 - Modules 3.1 to 3.4:** Named patterns as points in the design space. Each pattern solves a problem; each has costs and failure modes.

**Q&As logged so far:**
1. [x] [[Decomposition patterns - orchestrator-workers]] (fan out, gather, synthesize)
2. [x] [[Decomposition patterns - pipeline]] (sequential stages)
3. [x] [[Decomposition patterns - router and recursive delegation]] (classify, then hierarchy)
4. [x] [[Confidence patterns - generator and critic]] (iterate to verify)
5. [x] [[Confidence patterns - debate and ensemble]] (multi-angle vs. multi-path)
6. [x] [[Voting patterns - majority rule with low-confidence agents]] (categorical questions)

**Module 3.1 (Decomposition) checkpoint:** 83% clean on first pass. Pattern: correctly identifies phenomena and tradeoffs, sometimes skips mechanism explanation. All gaps resolved on re-tests.

**Module 3.2 (Confidence) checkpoint:** 82% clean on first pass. Excellent on ensemble independence (100% clean). Strong synthesis, but some examples lacked clarity.

**Key insight from Phase 3 so far:** Patterns are derivable from Phase 2 axes. Once you know control topology, planning strategy, communication structure, and agent properties, you can predict what any pattern costs and when to use it. This is the leverage point—memorization is replaced by reasoning.

**Consolidation:** Sections 12-14 in core.md. Added 6 Q&A entries to qa.md for Modules 3.1 and 3.2.

**Q&As logged (continued):**
7. [x] [[Blackboard pattern - shared workspace coordination]] (loose coupling, race conditions)
8. [x] [[Group discussion pattern - shared transcript with turn-taking]] (synthesis from dialogue)
9. [x] [[Handoff pattern - control transfer, not delegation]] (ownership transfer)

**Module 3.3 (Shared-Workspace) checkpoint:** 85% clean (excluding one honest knowledge gap on race condition solutions). Solid understanding of tradeoffs. Pattern: good reasoning but sometimes vague on implementation details (e.g., "completion mark" instead of "atomic writes with completion marker").

**Consolidation:** Section 15 in core.md. Added 3 Q&A entries to qa.md for Module 3.3.

**Status:** Modules 3.1, 3.2, and 3.3 complete and consolidated. Module 3.4 (Market patterns) ready to start.

**Arc 3 Progress:** 10 Q&A entries, 4 modules complete (3.1-3.4). Phase 3 complete.

**Module 3.4 (Market/Contract Net) status:** Q&A entry added for completeness. Marked [IMPORTANT LATER] in PRIORITY-MAP-NOMNOM. Defer implementation until you have many concurrent tasks/agents.

**Phase 3 Consolidation Strategy:** All modules 3.1-3.4 fully consolidated. But learning prioritized via PRIORITY-MAP-NOMNOM:
- ESSENTIAL NOW: Orchestrator-Workers, Generator-Critic, Blackboard (concept)
- IMPORTANT LATER: Ensemble, Recursive Delegation, Contract Net, Auctions
- REFERENCE ONLY: All others (Router, Debate, Voting, Handoff, etc.)

This allows focused study on what matters to NomNom V1, without skipping important intellectual frameworks you'll need later.

---

### Arc 4: Communication and Coordination (IN PROGRESS)

**Phase 4 - Modules 4.1-4.5:** The hard problems in real systems: interfaces, information loss, task decomposition, dependencies, disagreement.

**Q&As logged:**
1. [x] [[The interface between agents - self-containment and schema]] (5 message types, schema vs. natural language)
2. [x] [[Information loss and compression]] (error amplification, grounding, spotchecking)
3. [x] [[Task decomposition and allocation - splittability, granularity, coupling]] (when to split, high coupling costs)

**Module 4.1 checkpoint:** 75% clean on first pass. Pattern: correct concepts, sometimes vague on specifics. Student demonstrated good practical thinking (asked about tool use for schema enforcement—exactly right approach).

**Module 4.2 checkpoint:** 82% after re-test. User identified core mechanisms (layers drop different information types) and understood spotchecking strategy. Skipped Q3-Q4 re-tests due to time; marked as learning gap (label-without-application pattern).

**Module 4.3 checkpoint:** 90% after re-test. User demonstrated strong understanding with concrete analogy (kitchen remodel) showing high coupling costs. Correctly applied math to parallelism benefit. Pattern improving: moved from labels to mechanism explanation.

**Module 4.4 checkpoint:** 78% on first pass. Strong on math (Q1: 90%) and structural reasoning (Q5: 90%). Weaker on pragmatic application (Q2: 65%, Q3: 75%) - identified concepts but didn't complete "when would each be better" reasoning. Q4: 80% (mechanism right, terminology could be sharper). Pattern: strong on mechanism, sometimes skips the "which one when" decision rule. All passing; ready to move forward.

**Module 4.5 checkpoint:** 82% on first pass. Strong on principles (Q2: 95%, Q4: 95%, Q5: 90%). Weaker on costs/trade-offs (Q1: 70%, Q3: 60%). Pattern: identifies concepts but sometimes skips full cost analysis (names one cost, misses others). Key learning: disagreement often signals input problem, not agent failure. Separation of facts from inference prevents disagreement.

**Key insights locked in:**
- 4.1: Interface design is primary lever. Use tool use for schema enforcement.
- 4.2: Compression at each layer is lossy. Error amplification compounds. Design for spot-checking, not full verification.
- 4.3: Only split when work >> talking. High coupling (blocking + idling + rework) kills split ratio. Use static allocation for NomNom V1.
- 4.4: Barriers have latency cost (idle time). Deadlock requires circular dependencies (avoid via acyclic design). Orchestrator owns termination decision in centralized systems.
- 4.5: Disagreement often isn't real—different questions. When real, fix the input, not the debate. Design: specialists report facts, Orchestrator infers.

### Arc 5: Production Reality (IN PROGRESS)

**Phase 6 - Modules 6.1-6.6:** The gotchas. What bites you when multi-agent systems go live.

**Q&As logged so far:**
1. [x] [[Failure modes specific to multi-agent - cascading, amplification, runaway, coordination, decay]]
2. [x] [[Bounds and control - budgets, timeouts, retries, depth limits]]
3. [x] [[Observability - tracing, attribution, reproducibility, logging for conversation state]]

**Module 6.1 checkpoint:** 86% on first pass. Strong on identification of failure modes and prevention strategies. Weaker on identifying the most *direct* control. Pattern: proposes valid solutions, sometimes misses the most elegant/direct one. All passing.

**Module 6.2 checkpoint:** 82% on first pass. Strong on fundamentals (token budgets unpredictable; idempotency determines retry safety). Weaker on implementation (Q2-Q5). Pattern: correct direction but incomplete algorithms. All passing; understanding is solid.

**Module 6.3 checkpoint:** 90% on first pass. Strong on identifying what you need to debug (Q1: 90%, signal vs. noise). Correctly identified barrier latency in parallel execution (Q4: 95%). Excellent on reproducibility requirements (Q3: 85%). Pattern: thinking operationally—what does the next person downstream need to know? This is the right mindset for observability.

**Module 6.4 checkpoint:** 84% on first pass. Perfect on distinguishing total tokens vs. coordinator context (Q1: 100%, caught the key insight). Strong on quality-over-cost trade-off for reasoning roles (Q2: 85%). Correctly identified bottleneck logic (Q3: 80%, answer right, reasoning could sharpen). Good on caching principles (Q4: 75%, right idea, terminology could tighten). Solid on quality/latency trade-off (Q5: 80%). Pattern: operational thinking about constraints. Explanations sometimes terse—identify the concept but skip a reasoning step.

**Module 6.5 checkpoint:** 75% on first pass (at threshold). Perfect on blast radius ranking (Q4: 100%, correctly compared read-only vs. write-access damage). Strong on risk categories (Q5: 80%, identified high-stakes, unusual, dissent). Weaker on complete threat models (Q1: 70%, identified one boundary but missed multiple; Q3: 60%, named principle but not mistake). Weaker on injection mechanism (Q2: 65%, didn't fully explain how injection succeeds). Pattern: good at risk ranking and categories, but sometimes incomplete on full threat model or mechanism details. Security thinking requires thoroughness—account for every boundary.

**Module 6.6 checkpoint:** 89% on first pass (strong pass). Perfect on diagnosis method (Q1: 100%, immediately identified Synthesizer bottleneck and diagnostic approach). Strong on ablation principle (Q2: 85%, understood comparison but could specify decision criteria). Correct on failure prioritization (Q3: 85%, ranked by impact correctly). Excellent on offline/online divergence (Q4: 95%, comprehensive understanding of all four causes). Good on evaluation structure but lacking metric specificity (Q5: 80%, outlined phases but didn't specify targets). Pattern: thinking systemically now. Strategic/architectural reasoning. Missing granularity on thresholds. User demonstrates confidence in end-to-end reasoning.

**Phase 6 Complete (6/6 modules: 6.1-6.6 all done).**

**Key insights locked in (Phase 6 complete):**
- Most subagent failures are silent (return plausible wrong answers, not errors)
- Cascading failure: require explicit status reporting from all agents
- Error amplification: require citations at every layer, not summaries
- Runaway: structural control (only Orchestrator spawns), not just limits
- Coordinate: explicit task assignment and result collection
- Specification decay: pass original question all the way down
- Bounds (token, call count, time, depth) are your safety brakes
- Token costs unpredictable; use dynamic monitoring
- Idempotency determines retry safety; read-only specialists are safe to retry
- Real-time budget checks trigger partial results when needed

**Status:** Modules 6.1-6.2 complete and consolidated. Module 6.3 starting. Focus: 6.1-6.3, 6.6 per PRIORITY-MAP (6.4, 6.5 defer).

---

**Last updated:** 2026-08-17 (Phases 1-4 and 6 complete; 23/28 modules. Phase 5 deferred. Ready for NomNom V1 implementation.)
