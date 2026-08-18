# Phase 3: The Pattern Catalog

> **DRAFT - not yet reviewed.** Phase 3 sections consolidated 2026-08-16 (Modules 3.1 to 3.4). Reshape freely until the structure matches your mental model; the banner comes off at your direction.

Every multi-agent system can be named by saying "it's a [pattern]": orchestrator-workers, pipeline, debate, ensemble, etc. These named patterns are points in the design space from Phase 2. Once you know the axes, patterns become derivable rather than a list to memorize.

Each pattern solves a different problem, and each has a characteristic cost and failure mode. A pattern you can only praise is a pattern you do not understand yet.

### 12. Decomposition Patterns: Cover More Ground

Decomposition patterns exist to split big work into smaller independent pieces. The goal is parallelism or specialization or both.

**Pattern: Orchestrator-Workers (Fan Out, Gather, Synthesize)**

One orchestrator spawns N workers in parallel, each processing one task. All workers run simultaneously. Orchestrator gathers results and synthesizes.

*Design space: Centralized control, Code/Hybrid planning, Star communication, Ephemeral workers, Specialized.*

*Pros:* Parallelism (N two-second tasks run in 2 seconds, not N×2). Separation of concern. Easy debugging (each worker output is independent).

*Costs:* Orchestrator bottleneck (at high N, setup overhead serializes). Communication overhead (each handoff loses information). Not adaptive (can't pivot if intermediate result invalidates another worker).

*Failure:* At 50 agents, orchestrator setup (0.5s per agent) takes 25s. Workers finish in 2s. Orchestrator is the bottleneck. Solution: move to hierarchical (Recursive Delegation).

*When to use:* Tasks are independent. You have 5-50 agents. Latency is more important than handling hundreds.

**Pattern: Pipeline (Sequential Stages)**

Each agent consumes output of the previous stage. Extract → Clean → Analyze → Format. Stages run serially.

*Design space: Code-driven planning, Chain topology, Specialized roles, Ephemeral.*

*Pros:* Modularity (each agent does one thing). Clarity (order is explicit).

*Costs:* Latency (N stages run serially, not parallel). Storage overhead (each stage produces full output for next stage). Data duplication (every handoff is a full copy).

*Failure:* A downstream agent discovers it needs data Extract should have captured, but Extract already ran. Must re-run pipeline from the start.

*When to use:* Tasks have real sequential dependencies (output of stage N is input to stage N+1). For independent investigations, use Orchestrator-Workers instead.

**Pattern: Router/Dispatcher (Classify, Then Specialize)**

One router classifies the input, then sends it to a specialist. Different requests go to different experts.

*Design space: Centralized control, Code/Model-driven planning, Star communication, Specialized roles.*

*Pros:* Efficiency (simple questions go to simple specialists). Scalability (add new specialists without changing router).

*Costs:* Classification is hard (misrouting is common). Router becomes a bottleneck. No learning (specialist can't re-route if it discovers it's the wrong question).

*Failure:* Question is ambiguous. "Should I eat carbs before bed?" could be nutrition, sleep, or both. Misclassification sends to wrong specialist.

*When to use:* You have 10+ specialist agents and want to avoid wasting expertise.

**Pattern: Recursive Delegation (Workers That Spawn Workers)**

Workers are themselves orchestrators. Delegation has depth: CEO → Managers → Sub-workers. Tree structure.

*Design space: Hierarchical control, Tree communication, Parent-child relationships, Specialized by level.*

*Pros:* Distributed load (CEO doesn't talk to leaf workers). Scales to 100s of agents (tree is O(N), not O(N²)).

*Costs:* Specification decay (CEO tells manager "investigate digestion," manager tells worker "check glucose." Original "why sleepy" is now "glucose".). Latency (info travels up and down tree). Depth cost (optimal depth is 2-3; deeper degrades faster).

*Failure:* Sub-agent realizes parent's delegation was wrong mid-execution and has to escalate (expensive, slow).

*When to use:* You have 50+ agents. Hierarchy is necessary to avoid O(N²) communication.

*Key insight:* Decomposition patterns solve the problem of "cover more ground." They buy you parallelism at the cost of coordination overhead and information loss.

*Consolidates: [[Decomposition patterns - orchestrator-workers]], [[Decomposition patterns - pipeline]], [[Decomposition patterns - router and recursive delegation]]*

### 13. Confidence Patterns: Be More Sure

Confidence patterns exist to reduce the chance of being wrong. They answer the same question N times or verify the answer iteratively.

**Pattern: Generator-Critic (Reflection Loop)**

One agent generates an answer. Another agent critiques it. Generator revises based on feedback. Loop until satisfied (or time runs out).

*Design space: Centralized control, Star communication.*

*Pros:* Correctness (second identity catches errors). Iteration (loop until good).

*Costs:* Latency (generator → critic → generator). Diminishing returns (iteration 1 catches major flaws, iteration 2 catches nuances, iteration 3 catches typos).

*Stopping:* Loop terminates when critic is satisfied, iteration limit hit, or token budget exceeded. Optimal: usually 2-3 iterations.

*Failure:* Generator and critic get stuck arguing. Generator revises to satisfy one critique, violates another, loops forever.

*When to use:* Answer is uncertain and you have time to iterate. 2-3 iterations usually gives 80% of the benefit.

**Pattern: Debate (Multiple Positions Argued)**

N agents each take a position and argue for it. Judge reads arguments and decides.

*Design space: Centralized judge, Peer agents (they argue), Specialized roles (each has a position).*

*Pros:* Diverse perspectives. Error detection (weak arguments are questioned). Reduces bias.

*Costs:* Latency (all N must finish before judge decides). Judge is critical (bad judge → bad decision).

*Failure:* One advocate is more persuasive (has better data or speaks more confidently), so judge always sides with it. Other insights drowned out.

*When to use:* Question is complex and multi-causal. You want synthesis of multiple angles.

**Pattern: Ensemble-Plus-Judge (N Independent Attempts)**

N agents each attempt the task independently (no coordination). Judge picks the best or synthesizes.

*Design space: Centralized judge, Star communication, Homogeneous or Specialized agents.*

*Pros:* Coverage (N attempts explore different paths). Independence (errors in different attempts often cancel out).

*Costs:* Compute (N× as expensive). Requires independence (if all N use same prompt, same mistakes).

*Failure:* All N attempts converge on same wrong answer because they used same reasoning path. Looks confident but is brittle.

*Critical insight:* **Independence is everything.** 4 agents with different prompts → low error correlation → ensemble works. Same prompt → high correlation → all fail together.

*When to use:* Answer is critical. You need 90%+ confidence. You have budget for N attempts.

**Pattern: Voting/Quorum (Majority Rule)**

N agents each vote on a binary or categorical question. Majority decides.

*Design space: Decentralized (majority rule), Peer agents, Homogeneous.*

*Pros:* Error resistant (one bad agent doesn't swing result). Cheap (weaker agents are fine). Fast (parallel voting).

*Costs:* Only categorical questions (not open-ended). Majority can be systematically wrong (same blind spot in all agents). No explanation (answer only, not why).

*Failure:* Question is ambiguous. Agents vote on different interpretations. Majority answer is nonsense.

*When to use:* Binary or categorical questions only. Many agents available. Speed and cost matter more than nuance.

*Key insight:* Confidence patterns solve "be more sure." They buy you certainty at the cost of latency and compute.

**Critical Distinction: Don't Mix Decomposition and Confidence Patterns**

| | Decomposition | Confidence |
|---|---|---|
| Goal | Cover more ground (do more work) | Be more sure (reduce error chance) |
| Cost | Communication overhead | Latency (waiting for iterations/attempts) |
| Failure | Orchestrator bottleneck, decay | Loop never converges, judge is bad |

Spawning 50 agents just to vote on one question is wasteful (high latency, high cost, low insight). Using Generator-Critic to investigate five different topics is wrong (you want breadth, not depth on one answer).

*Consolidates: [[Confidence patterns - generator and critic]], [[Confidence patterns - debate and ensemble]], [[Voting patterns - majority rule with low-confidence agents]]*

### 14. Synthesis: Patterns as Points in the Design Space

Every named pattern is a specific combination of choices from the Phase 2 axes. Once you know the axes, you can predict a pattern's properties without memorizing the name.

**Orchestrator-Workers:**
- Control: Centralized
- Planning: Code-driven
- Communication: Star
- Properties: Ephemeral, Parent-child, Specialized

**Recursive Delegation:**
- Control: Hierarchical
- Planning: Code-driven
- Communication: Tree
- Properties: Ephemeral, Parent-child, Specialized

**Debate:**
- Control: Centralized (judge decides)
- Planning: Model-driven (orchestrator picks which positions to argue)
- Communication: Star (all advocates report to judge)
- Properties: Ephemeral, Peer (advocates are equal), Specialized (each has a position)

**Generator-Critic:**
- Control: Centralized
- Planning: Model-driven (generator decides if good enough)
- Communication: Star (or internal loop)
- Properties: Ephemeral, Parent-child (critic is authority), Specialized

**Every new pattern you encounter:** map it to the axes. What control topology? What planning? What communication? Once you map it, you know what it costs and what it is good for.

*Consolidates: All patterns from Modules 3.1 and 3.2*

### 15. Shared-Workspace Patterns: Avoiding Message Passing Overhead

Shared-workspace patterns solve a different problem: **avoiding the coordination overhead of explicit messaging.**

In message-passing systems (orchestrator-workers, hierarchies), Agent A must know Agent B's address and send explicit messages. At scale, routing becomes complex. Shared-workspace patterns flip this: all agents read/write one shared space. No explicit messages. No routing tables.

**Pattern: Blackboard (Shared Workspace)**

All agents read from and write to one shared space (a document, database, or data structure). No point-to-point messaging.

*Design space: Decentralized or Centralized (if synthesizer reads all), Model-driven planning, Blackboard communication, often Peer.*

*Pros:* No routing (all agents just post). Loose coupling (add agents without updating others). Parallelism (all post simultaneously). Visibility (all findings in one place).

*Costs:* Race conditions (two agents update same field, one overwrites the other). Eventual consistency (no single source of truth). Contention (all agents compete for locks). Incomplete posts (Agent B reads Agent A's partial post and makes wrong decision).

*Failure:* Race condition. Agent A and Agent B both update "recommendation" field. One post is lost. Or, Agent B reads Agent A's incomplete "Blood glucose spikes to..." before A finishes "...140 mg/dL (normal)," makes a decision based on incomplete data.

*Solutions:* Atomic writes (database transactions), versioning (keep both, timestamped), separate fields per agent (no collision), or turn-taking (serialize writes).

*When to use:* Small agent count (~10). Loose coupling is important. You can tolerate eventual consistency.

**Pattern: Group Discussion (Shared Transcript, Turn-Taking)**

Many agents, one shared transcript. A turn-taking rule governs who speaks when. Agents read prior statements and respond.

Round 1 (all agents make initial claims). Round 2 (agents respond to each other). Round 3 (agents respond to synthesis). Synthesis emerges from dialogue.

*Design space: Decentralized or Semi-Centralized (moderator enforces turns), Blackboard (transcript), Peer.*

*Pros:* Coherence (everyone sees same context). Synthesis emerges (reading triggers insights). Natural flow (respond to actual statements, not summaries).

*Costs:* Latency (turn-taking is serial). Token cost explodes (transcript grows; each new speaker reads more context). Turn-taking rule is critical (wrong rule means important agents unheard).

*Failure:* Turn-taking rule is unfair ("Metabolic always speaks first"). By the time Sleep Specialist speaks in round 2, the context is stale. Or, transcript grows so large by round 3 that new speakers are reading 10× more tokens than early speakers.

*Optimal rounds:* Round 1 (broad coverage) → Round 2 (synthesis emerges) → Round 3 (refinement) → diminishing returns. Optimal is 2-3 rounds.

*When to use:* 3-8 agents. Problem is complex and multi-causal. Synthesis must emerge from dialogue (not orchestrator decision). You have time for multiple rounds.

**Pattern: Handoff (Control Transfer)**

Agent A does phase 1, then transfers ownership (not reporting) to Agent B. Agent B completes phase 2. No going back to Agent A. Like a relay race.

Example: Extract (A) → Clean (B) → Analyze (C) → Recommend (D). Each agent owns its phase.

*Design space: Code-driven planning, Chain topology, Specialized (each handles one phase), Ephemeral.*

*Difference from delegation:* Delegation keeps authority with the delegator (orchestrator waits, maintains ownership). Handoff transfers authority (Agent B now owns the task).

*Pros:* Clear ownership (Agent B can make independent decisions). Flexibility (Agent B can deviate from Agent A's plan). Accountability (each agent responsible for its phase).

*Costs:* Context loss (Agent B doesn't know WHY Agent A made decisions). No going back (if B discovers A was wrong, can't easily re-do A's work). Late discovery of errors (Agent D discovers A's extraction was bad, but A is gone).

*Failure:* Agent B discovers Agent A's output is bad mid-execution. Agent A is no longer available. B must escalate or make a guess.

*Handoff vs. Pipeline:* Pipeline keeps stages independent (each is self-contained). Handoff transfers responsibility (B now owns the rest). If something goes wrong, pipeline is easier to fix.

*When to use:* Task is sequential. Each phase is complex enough to warrant its own agent. Phases are relatively independent (phase N doesn't invalidate phase N-1's assumptions).

*Key insight:* Shared-workspace patterns buy loose coupling at the cost of consistency management and contention. They work well for small agent counts and situations where you can tolerate eventual consistency.

*Consolidates: [[Blackboard pattern - shared workspace coordination]], [[Group discussion pattern - shared transcript with turn-taking]], [[Handoff pattern - control transfer, not delegation]]*

