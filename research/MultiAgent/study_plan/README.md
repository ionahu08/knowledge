# Study Plan - general multi-agent architecture

The roadmap for this topic. Learning *content* lives in [`../qa.md`](../qa.md) and [`../core.md`](../core.md); this folder holds only the plan and its progress.

---

## Framing

**Multi-agent systems predate LLMs by decades.** Robot fleets, distributed sensor networks, air traffic management, market simulations, and distributed problem solving all faced the same questions: how to split work, how to communicate, how to resolve disagreement, how to avoid deadlock, how to know the whole thing worked. What changed with LLMs is the *internals of an individual agent*, not the coordination problems between them.

This plan is therefore organized around **the coordination problems**, which are stable, rather than around any current framework or implementation, which are not.

## Method

1. **Axes before patterns.** Learn the dimensions of the design space first. Named patterns (orchestrator-worker, blackboard, debate) are then points in that space, and unnamed hybrids stop being confusing.
2. **Every pattern gets a cost, not just a benefit.** A pattern you can only praise is a pattern you do not understand yet.
3. **Rotate examples across domains.** Each concept gets illustrated from a different field, with at least one non-LLM example per phase, so the ideas do not fuse to a single implementation.
4. **Branches before leaves.** A branch changes the shape of a system. A leaf is a settled detail hanging off one.
5. **Ground every module in a real project.** Abstract concepts are hard to remember. Each module includes an "Application" section showing how the concept applies to the user's health/nutrition agent project. This makes design choices tangible and memorable.

## Example rotation

Deliberately varied, drawn from as each module calls for illustration:

| Domain | Example systems |
|---|---|
| Knowledge work | research assistants, editorial pipelines (writer, fact checker, editor) |
| Software | planner plus implementer plus reviewer; large-scale code migration sweeps |
| Operations | customer support triage and routing; incident response |
| Simulation | social simulations of populated worlds; organizational role-play |
| Classical, non-LLM | warehouse robot fleets, drone swarms, distributed sensor networks |
| Economic | auction and bidding systems, trading desks, contract net |
| Human organizations | teams, editorial boards, surgical teams, military command structures |

Human organizations are especially useful: every coordination problem below has a centuries-old organizational analogue, and the analogue usually carries the intuition faster than the code does.

---

## The organizational analogy (running frame)

A multi-agent system resembles a company reporting structure: director, managers, individual contributors, each with a distinct responsibility. This is a strong analogy and is used deliberately throughout the plan.

### Where it maps

| Organization | Multi-agent | Module |
|---|---|---|
| "It would be faster to do it myself" | the split-or-not decision rule | 1.3 |
| IC detail -> manager summary -> director slide | lossy communication up the chain | 4.2 |
| Why hierarchies exist instead of everyone talking to everyone | communication paths as n(n-1)/2, cut to n-1 by a tree | 1.3, 2.3 |
| Job description versus the people holding the job | configuration versus running instance | 1.1, 1.4 |
| Segregation of duties, independent audit | demonstrability and privilege separation | 1.2, 6.5 |
| A brief clear to the manager, ambiguous to the IC | specification decay down the chain | 4.1, 6.1 |
| Span of control, org depth | delegation depth and its costs | 2.1, 3.1 |
| Staffing seniors versus juniors | model tiering by role | 6.4 |

### Where it breaks

Each break points at a module, which is what makes them worth carrying.

| The analogy implies | Reality | Module that deals with it |
|---|---|---|
| Seniority equals capability - the director has better judgment | the orchestrator is usually **the same model** as the workers, not smarter; any advantage comes from what it can see, not what it is | 2.1, 3.2, 6.4 |
| Staff accumulate experience and relationships | agents are typically amnesiac; no history of which worker is reliable | 5.1 |
| Redundant duplicated effort is waste | agents are cheap, so N independent attempts plus a vote is often correct | 3.2 |
| Hierarchy is how coordination works | ant colonies, markets, and swarms coordinate with no manager at all | 2.1, 3.3, 3.4, 5.3 |
| An IC can walk over and ask what the brief meant | most agent delegation is one-shot, with no back-channel | 4.1 |

**Rule for using it:** reach for the organizational analogy on decomposition, delegation economics, and information flow. Distrust it on capability, memory, cost, and on whether hierarchy is required at all.

---

## Phases

| Phase | Subject | Modules | Status |
|---|---|---|---|
| [1](phase-1-foundations.md) | Foundations: from one agent to many | 4 | complete |
| [2](phase-2-design-space.md) | The design space | 4 | complete |
| [3](phase-3-pattern-catalog.md) | The pattern catalog | 4 | complete |
| [4](phase-4-communication-coordination.md) | Communication and coordination | 5 | complete |
| [5](phase-5-state-memory.md) | State and memory | 3 | deferred (not ESSENTIAL NOW) |
| [6](phase-6-production-reality.md) | Production reality | 6 | **complete** |
| [7](phase-7-frontier-synthesis.md) | Frontier and synthesis | 2 | optional (7.2 synthesis before build) |

**Phase 2 is the load-bearing phase.** Patterns learned before the axes become a list to memorize; learned after, they become derivable. **Phases 1-3 COMPLETE (12/28 modules).** Phase 4 in progress. See PRIORITY-MAP-NOMNOM for what to focus on vs. defer.

---

## Prerequisite Map

```
what an agent is (loop, memory, tools, identity, stopping)
    |
    v
what breaks in a single agent -> why multiple agents exist
    |
    v
the design space: control, planning, communication, agent properties [COMPLETE]
    |
    v
patterns as points in that space (decomposition, confidence, workspace, market)
    |
    v
communication and coordination: interface, loss, allocation, dependencies, disagreement
    |
    v
state and memory: private, shared, concurrent
    |
    v
production reality: failure, bounds, observability, economics, security, evaluation
    |
    v
frontier and synthesis
```

---

## Progress

| Metric | Count |
|---|---|
| Modules total | 28 |
| Modules complete | **23 (Phase 1: 4, Phase 2: 4, Phase 3: 4, Phase 4: 5, Phase 6: 6)** |
| Q&A entries logged | **41 (Phase 1: 10, Phase 2: 8, Phase 3: 12, Phase 4: 5, Phase 6: 6)** |
| Consolidated to core/ | **Phase 1-4 + Phase 6 COMPLETE (core-phase-6.md Sections 21-26 all added)** |
| Priority map created | **PRIORITY-MAP-NOMNOM.md (Phase 4-7 now included)** |

**Module status legend:** `[ ]` not started, `[~]` discussed live but not logged, `[x]` logged to qa.md.

**Checkpoint quality:** 
- Phase 1: 80% clean avg.
- Phase 2: 78% clean avg.
- Phase 3: 75-85% clean avg.
- Phase 4: 82-90% avg. (strong upward trend).

**Key learning pattern evolution:**
- Phase 1-3: Identified concepts, sometimes skipped mechanism. Pattern: "label without mechanism."
- Phase 4: Mechanism explanations improving. Module 4.3 showed strong concrete application (kitchen analogy). Pattern weakening as user demonstrates deeper understanding.
- User consistently learns best when abstract concepts are grounded in real project (health/nutrition agent).
- User demonstrates strong synthesis of tradeoffs and design decisions.

**Progress:** **23/28 modules complete (82% of roadmap).** Phases 1-4 and 6 complete (23 modules). Phase 5 deferred (not ESSENTIAL NOW per PRIORITY-MAP). Next: Phase 7.2 (Synthesis) optional before NomNom V1 implementation, or begin building NomNom now.

---

## Learning Map for NomNom

A **PRIORITY-MAP-NOMNOM.md** file marks every concept as:
- **ESSENTIAL NOW** - Critical for your health/nutrition agent V1
- **IMPORTANT LATER** - You'll need this for V2+ (scaling, high-stakes decisions, production)
- **REFERENCE ONLY** - Interesting to understand, not needed for your current roadmap

Use this map to focus deep learning on what matters to NomNom first, defer the rest.

---

**Last updated:** 2026-08-17 (Phase 6 COMPLETE - all 6 modules done; 23/28 total modules; ready for NomNom V1 implementation)
