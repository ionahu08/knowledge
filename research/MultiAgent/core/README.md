# Core Knowledge - Multi-Agent Systems

Consolidated knowledge organized by phase. This is the detailed, comprehensive reference material — more extensive and more detailed than `study_plan/`.

Each phase file contains complete explanations, mental models, formulas, and all interconnections. All content is closed over `qa.md` (every concept is grounded in a Q&A entry).

**Rules across all files:**
- **Closed over `qa.md`** — nothing here that isn't grounded in a Q&A entry
- **Intuition-first** — mental pictures before formulas
- **Plain language** — technical terms kept and defined; literary terms cut
- **Structured for reference** — reorganized thematically (not chronologically) for efficiency and completeness
- Each section ends with `*Consolidates: [[qa-entry-name]]*` to show provenance

---

## Files by Phase

### Phase 1: Foundations
**File:** `core-phase-1.md`

What an agent is, the harness, autonomy, why multi-agent exists, what demonstrability means, and how to evaluate subagent output.

- **Section 1:** What an agent is (1.1-1.5)
  - The model is a function. The agent is a loop.
  - The ingredients (Agent = loop(model, tools, memory) + identity + stopping rule)
  - The harness (everything around the model)
  - Who decides what (autonomy and decision rights)
  - How much autonomy: the ladder

- **Section 2:** What counts as an agent, and what counts as a system (2.1-2.6)
  - Two definitions, and why you want both
  - Workflow versus agent
  - Configuration versus running instance
  - The three requirements for a multi-agent system
  - Tool or subagent (the distinction that does the work)
  - What does not count, and the pipeline trap

- **Section 3:** Why more than one agent (3.1-3.3)
  - The five forcing functions
  - Three kinds of reason, not one
  - Demonstrability

- **Section 4:** Deciding whether to split (4.1-4.6)
  - The four drivers
  - The five counterweights
  - When splitting is a net loss
  - The decision rule
  - The comparison almost nobody runs (ablation)
  - Checking what a subagent returns

- **Section 5:** The organizational analogy (5.1-5.2)
  - Where it maps
  - Where it breaks

- **Section 6:** How it all connects

**Status:** Complete and reviewed. 4 modules, 10 Q&A entries consolidated.

---

### Phase 2: The Design Space
**File:** `core-phase-2.md`

The four orthogonal axes that characterize any multi-agent system. Once you know these axes, patterns become derivable rather than a list to memorize.

- **Section 7:** Control Topology: Where Does Authority Live?
  - Centralized, Hierarchical, Decentralized
  - Bottleneck versus Coherence tradeoff
  - Specification decay in hierarchies

- **Section 8:** Who Plans: Runtime Decisions versus Fixed Programs
  - Model-driven planning (adaptive)
  - Code-driven planning (predictable)
  - Hybrid planning (discover, then lock)

- **Section 9:** Communication Structure: How Do Agents Share Data?
  - Topologies and message volume (Star, Tree, Mesh, Chain, Blackboard)
  - Why star and tree dominate
  - Push versus pull

- **Section 10:** Agent Properties: Lifetime, Symmetry, Specialization, Coupling
  - Lifetime: Ephemeral versus Persistent
  - Symmetry: Peers versus Parent-Child
  - Specialization: Homogeneous versus Specialized
  - Coupling: Shared Memory versus Message Passing

- **Section 11:** Putting It Together: Design Decisions are Independent
  - How the axes combine
  - Named patterns as points in the design space
  - Why axes matter more than names

**Status:** Complete and reviewed. 4 modules, 8 Q&A entries consolidated.

---

### Phase 3: The Pattern Catalog
**File:** `core-phase-3.md`

Named patterns as points in the design space, organized by what they solve. Each pattern has a cost and failure mode; a pattern you can only praise is a pattern you do not understand yet.

- **Section 12:** Decomposition Patterns: Cover More Ground
  - Orchestrator-Workers (Fan Out, Gather, Synthesize)
  - Pipeline (Sequential Stages)
  - Router/Dispatcher (Classify, Then Specialize)
  - Recursive Delegation (Workers That Spawn Workers)

- **Section 13:** Confidence Patterns: Be More Sure
  - Generator-Critic (Reflection Loop)
  - Debate (Multiple Positions Argued)
  - Ensemble-Plus-Judge (N Independent Attempts)
  - Voting/Quorum (Majority Rule)
  - Critical Distinction: Don't Mix Decomposition and Confidence

- **Section 14:** Synthesis: Patterns as Points in the Design Space
  - Map each named pattern to axes
  - Predict properties from axes without memorizing names

- **Section 15:** Shared-Workspace Patterns: Avoiding Message Passing Overhead
  - Blackboard (Shared Workspace)
  - Group Discussion (Shared Transcript, Turn-Taking)
  - Handoff (Control Transfer)

**Status:** Complete and reviewed. 4 modules, 12 Q&A entries consolidated.

---

### Phase 4: Communication and Coordination
**File:** `core-phase-4.md`

The hard problems in real systems: interfaces, information loss, task decomposition, dependencies, disagreement. This is where Phase 1-3 theory meets production reality.

- **Section 16:** The Interface Between Agents
  - The core insight (interface design is the primary lever)
  - The self-containment rule
  - Two communication styles: Natural Language vs. Structured Schema
  - The five message types (Task, Result, Question, Status, Error)
  - Implementation: Use tool use to enforce schema

**Status:** In progress. Section 16 (Module 4.1) complete. Sections 17-20 (Modules 4.2-4.5) ready to be consolidated once learned.

---

## How to Use

1. **For learning:** Read phase files in order (1 → 2 → 3 → 4 → ...).
2. **For reference:** Jump to the phase file that covers your question.
3. **For implementation:** Phases 1-2 are foundations; Phase 3 catalogs patterns; Phase 4 tackles real-system problems.
4. **For your project:** See `PRIORITY-MAP-NOMNOM.md` for which concepts are essential for your NomNom V1 vs. later.

---

## Connection to Other Files

- **`qa.md`** — Learning record (append-only). Every entry grounded here.
- **`study_plan/`** — Roadmap and learning sequence. Less detailed than these files, focused on *which order to learn*.
- **`trajectory.md`** — Your learning pattern and progression. References the chapters by name.
- **`PRIORITY-MAP-NOMNOM.md`** — Marks each concept as ESSENTIAL NOW, IMPORTANT LATER, or REFERENCE ONLY for your health/nutrition agent.

---

**Last updated:** 2026-08-16 (Restructured from single core.md)
