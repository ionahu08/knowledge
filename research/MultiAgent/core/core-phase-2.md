# Phase 2: The Design Space

> **DRAFT - not yet reviewed.** Phase 2 sections consolidated 2026-08-16 (Modules 2.1 to 2.4). Reshape freely until the structure matches your mental model; the banner comes off at your direction.

Once you have decided that multi-agent is necessary, you must design the system. Every system can be described by four independent axes. These axes are orthogonal - you pick one option on each axis, and the combination is your system. Named patterns (orchestrator-worker, blackboard, debate) are just points in this space, convenient because they solve common problems well. But the axes are the load-bearing concepts, because they let you build hybrids that are not named, and you can reason about them without memorizing a pattern list.

### 7. Control Topology: Where Does Authority Live?

Three ways exist to distribute decision-making authority in a system:

**Centralized.** One agent (the coordinator) holds the whole plan and every decision. All other agents report to the coordinator; the coordinator decides what to do next, including what new agents to spawn. The structure is a star: hub and spokes, with no paths except through the hub.

**Hierarchical.** Authority is delegated downward in layers. A top-level coordinator decides on the high-level strategy. It delegates subtasks to managers, who each own their subtree and can spawn sub-agents or make local decisions. Information flows up (summaries) and decisions flow down (directives). The structure is a tree.

**Decentralized.** No single authority. Agents are peers. They coordinate either through shared rules (each agent follows the same priority logic), through shared state (all agents read and vote on a blackboard), or through markets and contracts (agents bid on work). No central bottleneck, but no central arbiter either.

**The tradeoff - Bottleneck versus Coherence:**

| Topology | Bottleneck | Coherence | When to use |
|---|---|---|---|
| Centralized | High risk (coordinator sees every message) | High (one mind owns everything) | ~10 agents, simple systems |
| Hierarchical | Medium risk (load split by level) | Medium (information decays up chain) | ~100 agents, structured domains |
| Decentralized | Low risk (no single point) | Low (no arbiter, must resolve disputes) | ~1000+ agents, or when centralization is impossible |

**What "bottleneck" means:** When the coordinator is busy processing Agent 1's result, Agent 2 is idle waiting for its next assignment. The serialization at one point (the coordinator) limits throughput.

**What "coherence" means:** How sure you can be that all agents are working toward the same goal and not contradicting each other. A centralized system is coherent because one mind sees everything and can notice contradictions. Decentralized systems need explicit coordination rules to stay coherent, and still may disagree.

**Why hierarchies exist:** n(n-1)/2 paths explode with agent count. At 10 agents that is 45 possible pairs. At 100 it is 4,950. A hierarchy cut it to n-1 = 99 (each agent talks only to parent and children). Same problem solved for both people and software: the tree topology is what makes it feasible.

**Specification decay in hierarchies:** Information moving up the chain is compressed at each level. "The novel is 600 pages" becomes "I read a long book" becomes "reading is going fine." By the time it reaches the director, the specific insight is gone. Decisions made from summaries cannot be as good as decisions made from data. This is not a flaw of hierarchies; it is the cost of avoiding n² communication.

*Consolidates: [[Control topology - the three shapes and their bottleneck tradeoff]]*

### 8. Who Plans: Runtime Decisions versus Fixed Programs

Once you have decided on control topology, the next question is: when does the system decide what agents to spawn and in what order?

**Model-driven planning.** An orchestrator agent reads the goal at runtime and decides what to do, what to spawn, and what to do next based on intermediate results. The plan adapts to discoveries.

Concrete: "Investigate why the user feels sleepy after lunch." Orchestrator thinks: "I should check blood sugar first." Spawns Metabolic agent. Gets result: "Blood sugar is normal." Re-evaluates: "It's not metabolic. Let me check digestion." Spawns Digestive agent. The sequence of agents was not decided in advance.

**Pros:** Adapts to surprises. Does not waste effort on irrelevant factors. Learns what to investigate next.

**Cons:** Unpredictable cost (you don't know how many agents spawn). Unpredictable time. Different runs may spawn different agents. Debugging is hard (the plan is different every time).

**Code-driven planning.** A fixed program (not an agent, but regular code) defines the sequence in advance. Same agents run in the same order, regardless of what they find.

Concrete: Investigation checklist: (1) Metabolic analysis, (2) Sleep timing, (3) Digestion load, (4) Activity level, (5) Medications. Always these five. Even if Metabolic says "blood sugar is perfect," you still run Energy-Extraction and all the rest.

**Pros:** Predictable cost. Repeatable. Debuggable (failure is localized).

**Cons:** Inflexible. Wastes effort on irrelevant factors. Cannot respond to surprises.

**Hybrid planning.** Discover the relevant factors dynamically, then lock in a checklist for consistent execution.

Concrete: Orchestrator asks "When do you sleep relative to lunch?" "How active are you?" Based on answers, it locks in: "For you, check blood sugar, energy crash, and sleep timing." Then that checklist is deterministic and repeatable.

**The choice:** Model-driven for one-off investigations. Code-driven for repeated, standardized checks. Hybrid for personalized-but-repeatable workflows.

*Consolidates: [[Model-driven vs. code-driven planning - adaptability versus reproducibility]]*

### 9. Communication Structure: How Do Agents Share Data?

You have decided on control topology and planning strategy. Now: how do agents send results to each other?

**Topologies and message volume:**

| Shape | How it works | Message volume | Scaling |
|---|---|---|---|
| Star | All messages through hub | O(N) | to 100 agents |
| Tree | Hub, then distributed | O(N) | to 1000+ agents |
| Mesh | Everyone talks to everyone | O(N²) | to ~10 agents |
| Chain | Pipeline (A->B->C->D) | O(N) | to ??? (latency problem) |
| Blackboard | All write to shared space | O(1) routing, O(N) contention | to 100 agents |

**Why star and tree dominate:** Mesh and blackboard look great at small scale (low latency, simple code) but hit a wall. Mesh requires n-choose-2 routing table entries per agent (infeasible). Blackboard suffers write contention (many agents fighting for locks). Star and tree scale to thousands because message volume is O(N), which is linear.

**Star versus tree tradeoff:** Star is simple (one hub, everyone knows the address). Tree is scaled (load split by level). At 10 agents, star is simpler. At 100 agents, tree is necessary.

**Push versus pull (orthogonal to shape):** Push: Agent A sends data to B without being asked (reactive, low latency). Pull: B asks A for data when it needs it (explicit, debuggable). Most LLM systems use pull (agent calls subagent and waits for result).

*Consolidates: [[Communication topology - why most systems use star or tree]], [[Message passing vs. shared memory - latency versus debuggability]]*

### 10. Agent Properties: Lifetime, Symmetry, Specialization, Coupling

Four more independent properties characterize the agents themselves:

**Lifetime: Ephemeral versus Persistent.**

Ephemeral: Spawned for one task, runs, produces results, terminates. No state across tasks. Each run starts from zero.

Persistent: Lives for hours/days/months. Accumulates knowledge and relationships. "I learned your baseline glucose is 95" carries to the next investigation.

Tradeoff: Ephemeral is simple and safe (no state to corrupt). Persistent enables learning and personalization (needs ongoing memory management, risky if it crashes).

**Symmetry: Peers versus Parent-Child.**

Peer agents: All equivalent. No hierarchy. Agent A is not superior to Agent B.

Parent-child agents: Explicit relationships. A manager is responsible for supervising workers. Manager decides what workers do, synthesizes their results.

Tradeoff: Peers avoid bottlenecks but need coordination mechanisms to decide anything. Parent-child is clear but centralizes authority.

**Specialization: Homogeneous versus Specialized.**

Homogeneous: All agents run the same code. They differ only by input. "100 identical analyzers, each handling one user."

Specialized: Agents have different code and roles. Nutritionist, Sleep Specialist, Metabolic are different programs.

Tradeoff: Homogeneous scales by cloning. Specialized gives domain expertise and clear ownership. Health needs expertise; generic data analysis might not.

**Coupling: Shared Memory versus Message Passing.**

Shared memory: Agents read and write the same database or shared state. Changes are immediately visible.

Message passing: Agents send explicit messages to each other. Data is private until sent.

Tradeoff: Shared memory is fastest (no send/receive overhead) but creates race conditions and makes debugging hard. Message passing is slower but clear (you see exactly what data moved and when).

*Consolidates: [[Agent lifetime - ephemeral versus persistent, and when pattern-finding requires memory]], [[Agent specialization - deep expertise versus generic flexibility]]*

### 11. Putting It Together: Design Decisions are Independent

The four axes (control, planning, communication, properties) are orthogonal. You pick one option on each axis, and the combination is your system.

| Axis | Options |
|---|---|
| Control | Centralized, Hierarchical, Decentralized |
| Planning | Model-driven, Code-driven, Hybrid |
| Communication | Star, Tree, Mesh, Blackboard, Chain |
| Agent properties | Ephemeral/Persistent, Peer/Parent-child, Homogeneous/Specialized, Shared/Message-passing |

**Common points in this space are named patterns:**

- Orchestrator-worker: Centralized + Code-driven + Star + Parent-child + Ephemeral + Specialized
- Blackboard: Decentralized + Model-driven + Blackboard + Peer + Persistent (often) + Homogeneous
- Hierarchical delegation: Hierarchical + Code-driven (usually) + Tree + Parent-child + Specialized
- Debate: Centralized + Model-driven + Mesh/Star + Peer (within the debaters) + Ephemeral + Specialized

**But the axes matter more than the names.** Understand what each axis buys and costs, and you can design hybrids that are not named, and reason about unfamiliar systems you have never seen before.

*Consolidates: [[Control topology - the three shapes and their bottleneck tradeoff]], [[Model-driven vs. code-driven planning - adaptability versus reproducibility]], [[Communication topology - why most systems use star or tree]], [[Agent lifetime - ephemeral versus persistent, and when pattern-finding requires memory]], [[Agent specialization - deep expertise versus generic flexibility]]*

