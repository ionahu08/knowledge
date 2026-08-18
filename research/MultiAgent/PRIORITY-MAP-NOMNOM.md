# NomNom Priority Map: Multi-Agent Learning

This map shows which concepts from the Multi-Agent study are **essential for your health/nutrition agent NOW** vs. what you'll need **LATER** or can treat as **REFERENCE ONLY**.

**Related files:**
- **Core knowledge:** See `core/` folder for detailed sections by phase (or `core.md` for quick index)
- **Learning record:** See `qa.md` for all Q&A entries grounded this knowledge
- **Learning roadmap:** See `study_plan/README.md` for overall structure (28 modules, 7 phases)
- **Your learning style:** See `trajectory.md` for how you learn best and your progression

**How to use this map:** Read it *first*. It tells you which modules in `core/` and `study_plan/` are worth deep focus (ESSENTIAL NOW) vs. nice-to-know (IMPORTANT LATER) for NomNom V1. This keeps you from spending weeks on concepts that don't matter yet.

---

## Phase 1: Foundations

### ESSENTIAL NOW (Build Your Understanding First)

These are the conceptual foundations your agent depends on:

- **LLM versus agent** - The stateless function vs. the loop. Understanding this is critical for why you need a harness.
- **Agent = LLM + tool + memory + loop** - Your agent architecture. You'll reference this constantly.
- **What does harness mean?** - Your orchestrator is a harness. Essential to understand what it does.
- **What an agent is, precisely** - Decision rights, autonomy levels. Defines your agent's behavior boundaries.
- **What breaks in a single agent** - The five forcing functions (bounded memory, attention dilution, latency, single identity, privilege). This justifies why you have multiple specialists.

### IMPORTANT LATER (Production & Scaling)

You'll need these as you move beyond V1:

- **Demonstrability and proving correctness** - How to show that your recommendation is trustworthy, not just a guess. Critical for production health recommendations.
- **How do you evaluate a subagent's output when it fails quietly?** - Your Metabolic agent gives you data you can't verify. You need strategies for this in V2.

### REFERENCE ONLY (Background, Not Critical Path)

Nice to understand, but not needed now:

- **Is multi-agent like a company reporting structure?** - The organizational analogy. Useful mental model but not required for your architecture.
- **What makes a system multi-agent** - The formal definition. Good to know, but you understand it intuitively already.

---

## Phase 2: The Design Space

### ESSENTIAL NOW (Your Architecture Axes)

These are the four axes that define your NomNom system:

- **Control Topology - Centralized** - You have one Orchestrator that decides what specialists run. Essential.
- **Planning - Code-driven or Hybrid** - Your Orchestrator decides upfront what specialists to spawn (for "why sleepy?", always Metabolic + Sleep + Nutrition + Activity). Hybrid adds: discover user context first.
- **Communication - Star (Hub-and-Spoke)** - All specialists report to Orchestrator. All messages flow through it.
- **Agent Properties - Ephemeral, Specialized, Parent-child** - Each specialist runs once per question, each has one domain, Orchestrator manages them.

### IMPORTANT LATER (For Scaling to 20+ Agents)

- **Control Topology - Hierarchical** - When you have 50+ specialists, group them (Digestive team, Sleep team, etc.) with team leads. Each lead reports to Orchestrator.
- **Planning - Model-driven** - As complexity grows, the Orchestrator might decide dynamically (based on initial findings) which specialists to run.
- **Agent Specialization** - You might want sub-specializations (Insulin Specialist under Metabolic Lead) instead of one Metabolic agent.

### REFERENCE ONLY

- **All other control topologies** (Hierarchical is the only one you'll use; decentralized is not applicable for NomNom)
- **Communication topology details** (Tree, Mesh, Blackboard come later if at all)

---

## Phase 3: The Pattern Catalog

### ESSENTIAL NOW (Your First Implementation Patterns)

- **Orchestrator-Workers (Decomposition)** - This IS your system. One Orchestrator spawns 5 specialist agents in parallel. Lock this in deeply.
- **Generator-Critic (Confidence)** - When you're uncertain about a recommendation ("should the user change sleep schedule?"), iterate: generate recommendation, critic finds flaws, generator revises. 2-3 rounds.
- **Blackboard (Shared-Workspace) - DEFER BUT UNDERSTAND** - All specialists post findings to a shared doc. You'll want this when you scale to 10+ agents (loose coupling, easy to add agents). For now, understand it. Implement later.

### IMPORTANT LATER (V2+ Scaling & High-Stakes Decisions)

- **Ensemble-Plus-Judge (Confidence)** - High-stakes recommendation (sleep schedule change). Run 4 independent analyses (different prompts/approaches), pick the best. Adds confidence but costs 4x compute.
- **Contract Net (Market)** - Many incoming user questions. Agents bid on which questions to answer based on their expertise and current load. Automatic load balancing. Only needed when you have many concurrent tasks from many users.
- **Recursive Delegation (Decomposition)** - Organize specialists into teams with team leads when you have 50+ agents. Not for your V1.

### REFERENCE ONLY (Interesting But Not Needed)

- **Pipeline (Decomposition)** - Sequential stages (extract → clean → analyze). Use only if you build an ETL pipeline for data processing.
- **Router/Dispatcher (Decomposition)** - Classify user question, route to specialist. Useful at scale (50+ agents). Too complex for your V1 (5-10 agents).
- **Group Discussion (Shared-Workspace)** - Agents take turns responding to each other. Interesting but adds latency. Skip for now.
- **Debate (Confidence)** - Multiple agents argue different positions. Nice for complex decisions but expensive. Defer.
- **Voting (Confidence)** - Majority vote. Only useful for binary questions at scale. Skip.
- **Handoff (Shared-Workspace)** - Control transfers between agents. Relevant only if you build sequential pipelines.
- **Auctions/Pricing (Market)** - Advanced market mechanisms. Way too early for your use case.

---

## Summary: What to Build Now

### NomNom V1 Architecture

```
User Question: "Why do I feel sleepy after lunch?"
  |
  v
Orchestrator (harness, decision-maker)
  |
  +---> Metabolic Specialist (analyzes glucose)
  |
  +---> Sleep Specialist (checks circadian timing)
  |
  +---> Nutritionist (analyzes meal composition)
  |
  +---> Activity Specialist (checks pre-lunch activity)
  |
  [All four run in parallel]
  |
  [Orchestrator gathers results]
  |
  [If uncertain: Generator-Critic loop (2-3 iterations)]
  |
  [Synthesize into recommendation]
  |
Output: "You're sleepy because meal digestion overlaps with sleep window. Recommend: eat 30 min earlier or have coffee with lunch."
```

**Patterns used:** Orchestrator-Workers (decomposition), Generator-Critic (confidence).

**Architecture axes:** Centralized control, Code-driven planning (fixed 4 specialists), Star communication, Ephemeral specialists.

---

## Phase 4: Communication and Coordination

### ESSENTIAL NOW (Your System's Message Interfaces)

- **4.1: The Interface Between Agents** - Five message types, schema enforcement with tool use. Done.
- **4.2: Information Loss** - Error amplification, grounding by citation, spotchecking. Done.
- **4.3: Task Decomposition and Allocation** - Splittability, coupling costs, static allocation. Done.
- **4.4: Dependencies and Synchronization** - Barriers, termination detection. Your system has Orchestrator→Specialists→Synthesizer. Understanding termination control is essential.

### IMPORTANT LATER (V2+ Scaling)

- **4.5: Disagreement** - What to do when agents conflict. Defer until you have multiple agents analyzing the same domain (V2+).

---

## Phase 5: State and Memory

### IMPORTANT LATER (V2+ With Persistent Learning)

- **5.1: Memory Taxonomy** - Working memory, episodic memory, compaction. NomNom V1 uses ephemeral agents. Revisit when you add persistent state (e.g., learning user baselines across days).
- **5.2: Shared State and Concurrency** - Races, conflicts, isolation strategies. Revisit if you move from message-passing to shared state (unlikely for NomNom).

### REFERENCE ONLY

- **5.3: The Environment as a Channel** - Stigmergy, swarm coordination. Interesting for other systems, not applicable to NomNom's fixed architecture.

---

## Phase 6: Production Reality

### ESSENTIAL NOW (Before Shipping V1)

- **6.1: Failure Modes** - Cascading failures, partial results, specification decay. Critical for production reliability.
- **6.2: Bounds and Control** - Token budgets, timeouts, retries, resumability. LLM cost control is non-negotiable.
- **6.3: Observability** - Tracing, attribution, debugging multi-agent runs. You need this to ship.
- **6.6: Evaluation** - End-to-end measurement, ablation study (single-agent baseline). Proves multi-agent is worth the complexity.

### IMPORTANT LATER (V2+ With Scale/Security Requirements)

- **6.4: Economics** - Cost tiering, when parallelism stops paying. Optimize after V1 is live.
- **6.5: Security and Trust** - Injection propagation, capability scoping. Critical if handling sensitive health data; can defer if demo-only.

---

## Phase 7: Frontier and Synthesis

### ESSENTIAL AFTER Phase 6 (Final Synthesis)

- **7.2: Synthesis** - Design checklist, anti-patterns, deriving architecture from requirements. Do this after Phase 6 to solidify understanding.

### REFERENCE ONLY

- **7.1: Emergence and Open Systems** - Dynamic team formation, open systems interop. Relevant for research systems, not NomNom's fixed design.

---

## Recommended Learning Path for NomNom V1

**This week (Phase 4 complete):**
- 4.4 Dependencies and Synchronization (40 min)

**Before shipping (Phase 6 core):**
- 6.1 Failure Modes (60 min)
- 6.2 Bounds and Control (60 min)
- 6.3 Observability (60 min)
- 6.6 Evaluation (60 min)

**Final polish (Phase 7 synthesis):**
- 7.2 Synthesis - Design checklist (120 min)

**Total: ~7 hours** to "ready to build and ship V1 with confidence"

**After V1 ships:**
- 4.5 Disagreement
- 5.1-5.2 (if adding persistent memory)
- 6.4-6.5 (optimization and hardening)

---

## Learning Priorities Going Forward

1. **Lock Phase 1 & 2 deeply** - These are your foundations. You'll reference them constantly.
2. **Master Orchestrator-Workers** - This is your system. Know the failure modes (orchestrator bottleneck at 50+ agents), know the tradeoffs.
3. **Understand Generator-Critic** - For verifying uncertain recommendations. Practice the iteration pattern.
4. **Know Blackboard conceptually** - Don't implement yet, but understand when you'll need it (scaling).
5. **Everything else is "nice to know"** - Memorize what each pattern solves and when to use it. Defer implementation until you hit its constraints.

---

## When to Revisit This Map

- **After building V1 (5-10 agents):** You'll understand the practical limits of Orchestrator-Workers. Time to review Blackboard and Hierarchical Delegation for V2.
- **After shipping to users:** Demonstrability (proving correctness) and evaluation strategies become critical.
- **If you add 20+ agents:** Move Hierarchical Delegation and Contract Net to ESSENTIAL NOW.
- **If you support high-stakes recommendations:** Move Ensemble-Plus-Judge to ESSENTIAL NOW.

---

**Last updated:** 2026-08-17 (Phase 4 complete: all 5 modules consolidated. Ready for Phase 6.)
