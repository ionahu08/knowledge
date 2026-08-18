# Phase 2 - The design space

**Goal:** the backbone of this topic. Learn the axes so any system, current or future, can be *placed* rather than memorized.

**Prerequisites:** Phase 1. You cannot characterize a system of agents before you can characterize one.

**Status:** in progress (2.1 underway)

**Why this phase is load-bearing:** every named pattern in Phase 3 is a point in the space defined here. Learned in the other order, patterns are a list; learned in this order, they are derivable, and hybrids stop being confusing.

---

## [~] Module 2.1 - Control topology

**Covers:**
- Centralized: one coordinator holds the plan
- Hierarchical: coordinators of coordinators, delegation with depth
- Decentralized: peers coordinate without a boss
- Which failure modes each buys and each avoids
- The bottleneck-versus-coherence tradeoff

**Candidate questions:**
- What does a central coordinator know that peers cannot, and what does it become a bottleneck for?
- Why does depth in a hierarchy degrade the task specification?
- What makes decentralized coordination possible without a shared plan?

**Examples to use:** military command structure versus a jazz ensemble; warehouse robots (decentralized, no global planner); an orchestra with and without a conductor.

**Application to health/nutrition agent:** Grounding in investigation of "why do I feel sleepy after lunch?" with specialist agents (Nutritionist, Metabolic, Sleep Specialist, Digestive, Energy-Extraction). Shows how each topology choice (centralized coordinator, hierarchical leads, decentralized specialists) plays out in their real project.

---

## [ ] Module 2.2 - Who plans

**Covers:**
- Model-driven: an agent decides at runtime what to spawn and when
- Code-driven: a fixed program calls agents in a predetermined shape
- Hybrid: discover the work list dynamically, then process it deterministically
- The tradeoff: adaptability versus reproducibility, cost control, and debuggability

**Candidate questions:**
- What kind of task genuinely requires runtime planning?
- What does a fixed program buy that a planning agent cannot?
- Where is the natural seam between the dynamic and static parts of a job?

**Examples to use:** a build system's dependency graph (static) versus a general contractor (dynamic); an ETL pipeline versus an investigation.

**Application to health/nutrition agent:** Grounding in design choice for health investigation. Shows how model-driven (agent adapts based on findings), code-driven (fixed checklist), and hybrid (discover user context, then execute fixed investigation) each play out in their project.

---

## [ ] Module 2.3 - Communication structure

**Covers:**
- Direct messaging versus indirect coordination through a shared environment
- Shapes: star, chain, tree, mesh, bus, blackboard
- Broadcast versus point-to-point; push versus pull
- Why mesh topologies rarely survive contact with production
- Message volume as a function of topology and agent count

**Candidate questions:**
- How does message volume scale with agent count under each shape?
- When is a shared workspace better than passing messages?
- Why do most real systems collapse to a star or a tree?

**Examples to use:** email versus a shared document; a trading floor's open outcry; ant colonies leaving pheromone trails.

**Application to health/nutrition agent:** Grounding in how 10+ specialist agents communicate results back to the orchestrator and each other. Shows cost/latency tradeoffs of each topology (star coordinator, tree hierarchy, blackboard shared findings) in their specific system.

---

## [ ] Module 2.4 - Agent properties

**Covers:**
- Lifetime: ephemeral (spawned per task) versus persistent (long-lived, stateful)
- Symmetry: peers versus parent and child
- Homogeneity: identical agents differing only by input, versus specialized roles
- Coupling: shared memory versus message passing

**Candidate questions:**
- What does a persistent agent make possible that an ephemeral one cannot?
- When is specialization real, and when is it just different wording in a prompt?
- What does shared memory buy over message passing, and what does it cost?

**Examples to use:** temp workers versus permanent staff; identical warehouse robots versus a surgical team; shared-memory versus message-passing parallel computing.

---

## Deliverable

A checklist of axes, sufficient to characterize any multi-agent system in a paragraph. Test it by describing three unfamiliar systems using only the axes.

---

## Notes and observations

*(filled in as the phase runs)*
