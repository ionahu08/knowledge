# **NomNom Development: LLM Harnessing Techniques & Multi-Agent Systems**
# **Full Presentation with Speaker Notes**

**Usage:** This file contains slide content (marked with `[SLIDE]`) and speaker notes (marked with `[SPEAKER NOTES]`). When importing to Claude AI for slide generation, Claude will extract `[SLIDE]` blocks for the visual presentation and use `[SPEAKER NOTES]` for delivery guidance.

**Full Script:** See `full_script.md` for the complete practice/rehearsal script organized by slide markers.

---

## **Section I: Opening (2 min)**

### **[SLIDE 1] Title Slide**

```
NomNom Development:
LLM Harnessing Techniques & Multi-Agent Systems
LLM-Powered Food Tracking, Nutrition Analysis & Food Recommendation App

Yiyao Hu
- Biostat MPH, UCLA (2019)
- Senior Statistical Programmer, Arrowhead Pharmaceuticals (2022-2026)
- Anthropic Certified Claude Architect (2026)
- MLE/AI Engineer (in transition, 2026-)
```

---

**[SPEAKER NOTES]**

A: TITLE SLIDE - Personal Background & Career Journey
- Thank Dr. Zhou, express honor to be here
- Introduce: Yiyao Hu, Biostat MPH UCLA (2019)
- Arrowhead Pharma: Senior Statistical Programmer (2022-2026)
- 2023: Wanted more challenge → exploring ML projects (sales prediction, fraud detection, recommendation systems)
- Jan/Feb 2026: LLM learning + formal training (CCAF, Claude Architect cert)
- June 2026: Built NomNom (LLM-powered app)
- March 2026: Left Arrowhead (family + intentional transition to MLE/AI field)
- 2-year transition plan ahead

---

### **[SLIDE 2] Today's Focus & Roadmap**

```
Main Focus:
- Why LLM harnessing matters & Application 
- How to build Apps with LLM harnessing & Multi-Agent Systems

How We'll Cover This:
I. Opening
II. Why This Matters: LLM Harnessing 
   (Research | Industry | Daily Life Usage)
III. Case Study: NomNom (Big Picture Overview)
   (Vision & motivation | Key features | System architecture)
IV. Technical Implementation: Building Reliable Multi-Agent Systems
   (Design decisions | Patterns | Code-level details)
V. Production Reality: Key Challenges & Next Steps
VI. Key Takeaways
VII. Q&A
```

---

**[SPEAKER NOTES]**

- Emphasize why it matters + applications (why LLM harnessing is critical in 2026)
- Walk through each section: Why → Example → How → Reality → Takeaways → Q&A
- Bridge: "Let's start with Section II: why this matters."

---

## **Section II: Why This Matters: LLM Harnessing Across Research, Industry & Practice (10-11 min)**

### **[SLIDE 3] Why LLM Harnessing Matters - The Gap & Where It Applies**

```
INTERACTIVE OPENING (pause for 2-3 responses):
"Think about your last coding session or research task. Did you use AI?
If so—ChatGPT, Copilot, Cursor, Claude—what did you use it for?"

================================================================================

LEFT COLUMN: THE GAP

WHERE YOU ARE NOW:
- ChatGPT/Gemini/Cursor/Copilot
- "Smarter autocomplete" or "Q&A bot"
- Ask a question, get an answer, done
- Works for: small scale, personal use

WHERE INDUSTRY IS:
- Multi-agent systems
- Specialized agents running in parallel
- Orchestrated workflows
- Why: reliability, scale, real users

THE GAP:
"AI as a tool for me" vs. "AI as a system for users"

================================================================================

CENTER: JOB MARKET EVIDENCE

[CHART PLACEHOLDER]
Job postings: AI Engineer roles up
SWE/MLE roles flat

[CHART PLACEHOLDER]
Salary premium: Agent engineering (rare skill)

Insight: Skill gap = Market opportunity

================================================================================

RIGHT COLUMN: THREE CONCRETE EXAMPLES

1. BIOSTAT RESEARCH - Literature Review

   Agent 1: Search and retrieve papers
   Agent 2: Extract methods and statistical tests
   Agent 3: Extract results and identify contradictions
   Agent 4: Flag limitations
   Synthesizer: Integrate all findings into summary

   Timeline: Hours (parallel) vs. weeks (manual reading)

---

2. CODE REVIEW - Industry Pipeline

   Logic Agent: Is it correct?
   Implementation Agent: Will it crash?
   Style Agent: Conventions and readability?

   Execution: Run in parallel (30s) vs. sequential (90s)
   Quality: Faster feedback, higher accuracy

---

3. JOB SEARCH - Workflow Automation

   Agent 1: Fetch & parse job posting
   Agent 2: Evaluate fit against profile
   Agent 3: Draft tailored CV
   Agent 4: Research company (LinkedIn, web search)
   Agent 5: Reviewer—critique drafts, find gaps
   Agent 6: Compile PDFs & ATS-verify

   Real result: 69 applications, 20 first interviews, 1 job offer
   Timeline: 5.5 months from start to hired (June 2026)
```

---

**[SPEAKER NOTES]**

- **Interactive opening:** Ask how they use AI now. Listen to 2-3 responses. Establishes current pattern (tools as Q&A, small scale).
- **The Gap:** You use single models for personal tasks. Industry builds agent systems. This workshop shows why and how.
- **Job Market:** AI Engineer roles exploding. SWE/MLE roles plateau. Salary premium for agent architecture skills.
- **Three Examples:** Biostat (4 agents, parallel, hours vs weeks). Code review (3 lenses, parallel, 30s vs 90s). Job search (real-world case: 69 applications, 1 hire, 5.5 months).
- **Takeaway:** Independent work parallelizes. Specialist agents outperform generalists. Systems think beats tool thinking.

---

### **[SLIDE 4] Key AI-Engineer Skills for Your Resume & Where to Learn Them**

```
AI-ENGINEER JOB MARKET KEYWORDS:

What's on hiring rubrics right now:

- Prompt engineering
- LLM engineering
- Agentic workflows
- Multi-agent systems
- Tool use / Skills
- Subagent orchestration
- RAG (Retrieval-Augmented Generation)
- MCP (Model Context Protocol)
- Production reliability
- Failure detection & handling
- Evaluation & testing
- System design & architecture

RESOURCES TO GET STARTED:

1. Claude Code (Anthropic)
   - Development environment
   - What I used for NomNom

2. Build Reliable AI Systems (CCAF)
   - Structured curriculum
   - Deep dive on production systems

Pick one or both. Focus on these keywords as you learn.
```

---

**[SPEAKER NOTES]**

- **Landscape view:** Show job market keywords from hiring rubrics. Not teaching depth today—just the map.
- **Keywords:** These 12 skills appear on AI-engineer job postings. Prompt engineering is commodity; these are differentiators.
- **Why:** LLM capabilities plateau. System architecture and reliability matter more than model choice.
- **Resources:** Claude Code (hands-on) or CCAF (structured). Use these keywords to guide your learning path.

---

## **Section III: Case Study: NomNom - Big Picture Overview (6-7 min)**

### **[SLIDE 5] The Challenge: Complex Health Decisions**

```
Why do I feel sleepy after lunch?

Multiple factors involved:
• Blood glucose levels (glucose spikes → energy dips)
• Sleep quality (was last night good?)
• Meal composition (carbs vs. protein affects digestion)
• Physical activity (exercise pre-lunch affects energy)
• Circadian timing (natural afternoon dip?)

All interconnected. Single-agent analysis = incomplete.
```

---

**[SPEAKER NOTES]**

- **Personal story:** "Why sleepy after lunch?" → Five interconnected factors (glucose, sleep, nutrition, activity, timing)
- **Gap:** Single-agent model can't reason across all domains simultaneously
- **Insight:** Need specialists (metabolic, sleep, nutrition expert) working together
- **Bridge:** Four user-facing features, but behind them: four different orchestration patterns

---

### **[SLIDE 6] Architecture - Subagents & Patterns**

```
4 ORCHESTRATION PATTERNS:

Feature          Pattern                  Subagents Involved
─────────────────────────────────────────────────────────────────
Log Food         Sequential Pipeline      Recognition → Web Search → Nutrition

Rating &         Cached + Parallel        Recognition (cached) → Nutrition (cached) 
Recommendation                            → [Profile + Web Search || parallel]

Weekly Recap     Aggregation Pipeline     History → Aggregation → Trend → Viz

Chatbot          Routing with Specialists Classification → [Specialists] → Synthesizer


SHARED SUBAGENTS (reused across features):
─────────────────────────────────────────
Food Recognition        Features 1-2, 4
Web Search Subagent     Features 1-2, 4
History Search Subagent Features 3-4
Profile Agent           Features 2, 4
Synthesizer Agent       Feature 4

KEY: Same toolkit, different orchestration patterns
```

---

**[SPEAKER NOTES]**

- **Multi-agent system:** Main orchestrator coordinates shared subagents
- **4 Patterns:** Sequential, Cached+Parallel, Aggregation, Routing
- **Shared toolkit:** Food Recognition, Web Search, History Search, Profile, Synthesizer
- **Key insight:** Same agents, different orchestration → different patterns solve different problems

---

### **[SLIDE 7] Three Core Challenges & Solutions**

```
RELIABILITY                    QUALITY                      COST & LATENCY
─────────────────────────────────────────────────────────────────────────
Problem:                       Problem:                      Problem:
33% failure rate              Valid JSON ≠ correct          Sonnet-only too expensive
(transient errors,            ("grapes" vs "cherries")      60s latency
parsing failures)

Solution:                      Solution:                     Solution:
• LLM harness                 • Eval rubrics                • Task routing (Haiku/Sonnet)
• Structured outputs          • Independent eval agent      • Prompt caching
• Output validation           • 150 test meals              • Semantic cache + RAG
• Retry-and-fallback          • Quality judge (Opus)        • Parallelization

Result:                        Result:                       Result:
Crashes → near zero           81% success rate              4x cheaper
(10,000+ calls)               (high-quality recs)           60s → 18s (3.3x faster)
```

---

**[SPEAKER NOTES]**

- **Reliability:** Harness + validation → system stability (no crashes)
- **Quality:** Data collection + eval rubrics + independent judge → correct outputs
- **Cost & Latency:** Task routing + caching + parallelization → feasible daily use
- **Key insight:** Each challenge solved by different architecture lever


---

## **Section IV: Technical Implementation: Building Reliable Multi-Agent Systems (13-16 min)**

### **[SLIDE 8] What is an Agent?**

```
LLM (Large Language Model)
├─ Stateless function (text in, text out)
├─ No memory between calls
├─ Runs exactly once per invocation
└─ Example: Claude.api.messages.create()

AGENT (LLM + Harness)
├─ LLM = the intelligence
├─ Harness = the machinery (memory + tools + loop)
├─ Loop = keeps calling LLM until it says "stop"
├─ Memory = context list that grows each turn
└─ Tools = what the harness actually executes
```

---

**[SPEAKER NOTES]**

Let me start with fundamentals. This distinction is critical.

An LLM is a function. You pass it text. It outputs text. That's it. It has no memory of previous calls. If you call Claude twice, the second call starts from scratch. Claude doesn't remember what happened in call 1.

An agent is different. It's an LLM wrapped in a loop. The loop:
1. Calls the LLM
2. Reads what the LLM asked for (a tool call)
3. Actually executes that tool
4. Appends the result to the context
5. Calls the LLM again
6. Repeats until LLM says "stop"

The harness is the code you write to do steps 2-5. It's not the LLM. The harness is what makes an LLM into an agent.

Example: Metabolic specialist makes 10 turns in one investigation. That's one agent (one context list, one loop) calling the LLM 10 times. Not 10 agents.

---

### **[SLIDE 9] Why Single Agent Hits Limits**

```
┌─────────────────────┬──────────────────────────────────────┐
│ Limit               │ Problem                              │
├─────────────────────┼──────────────────────────────────────┤
│ Bounded Memory      │ Context window fills up              │
│                     │ (can't analyze 6 months of data)     │
│ Attention Dilution  │ Jack-of-all-trades, master of none  │
│                     │ (one model doing 4 things = weak)    │
│ Latency             │ Sequential work is slow              │
│                     │ (glucose 20s + sleep 15s + nutrition│
│                     │  20s = 55s total)                   │
│ Single Identity     │ Can't parallelize                    │
│                     │ (one model instance can't work on    │
│                     │  multiple things at once)            │
│ Privilege Coupling  │ All or nothing access                │
│                     │ (if compromised, all access lost)    │
└─────────────────────┴──────────────────────────────────────┘
```

---

**[SPEAKER NOTES]**

Walk through each limit:

**Bounded Memory:** Your context window has a size limit (e.g., 200k tokens). If you try to analyze 6 months of glucose data + sleep logs + meal logs, you fill the window. You either truncate data (lose information) or use many expensive calls (lose money/time).

**Attention Dilution:** One model doing glucose + sleep + nutrition + activity analysis is mediocre at all four. A specialist (glucose only) is excellent at one.

**Latency:** If you process sequentially, you wait for glucose analysis to finish, then sleep, then nutrition. Total 55 seconds. Users don't tolerate that. But if you parallelize (run all four at once), you wait only for the slowest one (say 20s). Much better.

**Single Identity:** One model instance can't split work. Imagine asking Claude to analyze glucose while also analyzing sleep in parallel using the same context—that's incoherent. You need separate instances (agents).

**Privilege Coupling:** If one agent needs glucose data + sleep data + nutrition data + payment data, and that agent gets compromised, attacker gets everything. Better to give each agent only what it needs.

---

### **[SLIDE 10] The Decision Rule**

```
WHEN TO SPLIT WORK:

Split when: (benefit of parallelism) >> (communication cost)

For NomNom:
└─ Benefit: ~30s (parallel) vs. ~55s (sequential) = 2x speedup
└─ Cost: Task handoff overhead (minimal, simple protocol)
└─ Verdict: Worth it

For homework assignment with 2 agents:
└─ Benefit: 30s (parallel) vs. 32s (sequential) = 1.07x
└─ Cost: Complex coordination
└─ Verdict: Not worth it
```

---

**[SPEAKER NOTES]**

This is the key decision rule. Don't split work just because you can. Split when the parallelism benefit exceeds the coordination cost.

For NomNom: We save 25 seconds by parallelizing. The coordination cost is tiny (just passing results through a simple protocol). Clear win.

For tiny homework problems: Maybe 30s vs. 32s difference. Not worth the complexity.

---

### **[SLIDE 11] Why Multi-Agent?**

```
Multi-agent solves all five limits:
✓ Parallelize independent work (latency)
✓ Compartmentalize expertise (quality)
✓ Reduce wall-clock time by 50%+ (latency)
✓ Isolate access (security)
✓ Expand memory through specialization

Trade-off: Coordination overhead
└─ For NomNom: minimal (centralized, 5 agents)
└─ Acceptable cost

ANALOGY (intuition):
Like a company: one director (Orchestrator) + specialists
├─ Director decides what each specialist does
├─ Specialists report back
└─ Director synthesizes recommendations
```

---

**[SPEAKER NOTES]**

Here's the payoff: multi-agent solves all five limits simultaneously.

You get parallelism. You get specialization. You get lower latency. You get compartmentalized access.

The trade-off: coordination is complex. But for 5 agents under a centralized coordinator, it's manageable.

Optional analogy (use if helpful): Think of a company. CEO (Orchestrator) decides what departments do. Sales team (specialist) analyzes market. Engineering (specialist) builds product. Finance (specialist) manages budget. CEO gathers reports and decides strategy.

That's what NomNom does. CEO = Orchestrator. Departments = specialists.

Useful for intuition. But don't over-rely on it—it breaks in places (agents are amnesiac, no learning across runs, etc.). Use as a mental model, not as law.

---

### **[SLIDE 12] The Design Space: Three Axes**

```
CONTROL TOPOLOGY         COMMUNICATION         AGENT PROPERTIES
(How is work decided?)    (How do they talk?)   (What are they?)

Centralized           Star                 Ephemeral
Hierarchical          Tree                 Specialized
Decentralized         Mesh                 Stateless

YOUR CHOICES:
Centralized           Star                 Ephemeral + Specialized
```

---

**[SPEAKER NOTES]**

Every multi-agent system makes choices on three independent axes.

Think of them as three separate dimensions. You can mix and match: Centralized + Star + Ephemeral. Or Hierarchical + Tree + Persistent. Each combination has different tradeoffs.

For NomNom, we chose specific combinations. Let's walk through why.

---

### **[SLIDE 13] Axis 1: Control Topology - Why Centralized?**

```
CENTRALIZED                HIERARCHICAL              DECENTRALIZED
    Orch                       Orch                   Agent A ←→ Agent B
    ↙ ↓ ↖ ↗                    ↓                      ↕
Specialists            Team Leads              (every agent talks
  (4-5)                ↙ ↓ ↖                   to every agent)
                   Specialists                n² complexity
                      (50+)

YOUR CHOICE: Centralized
├─ One Orchestrator decides everything
├─ All decisions flow through one point
├─ Simple, auditable, no deadlock
└─ Trade-off: Orchestrator is bottleneck

When to switch?
└─ At 50+ agents, move to Hierarchical
```

---

**[SPEAKER NOTES]**

- Centralized: one coordinator, simple, no deadlock, auditable (bottleneck at scale)
- Hierarchical: team leads for 50+ agents (future)
- Decentralized: n² complexity, overkill
- Choice: Centralized is clear win for 4-5 agents

---

### **[SLIDE 14] Axis 2: Communication - Why Star?**

```
STAR                     TREE                    MESH
(Hub-and-spoke)          (Hierarchical)          (Every connection)

    Orch                    Orch                    (O(n²) links)
    ↙ ↓ ↖ ↗                 ↙ ↓ ↖
Specialists          Leads → Specialists

YOUR CHOICE: Star
├─ All messages through Orchestrator
├─ Linear scaling: n-1 message paths (not n²)
├─ Easy to log and audit
└─ Natural consequence of Centralized control
```

---

**[SPEAKER NOTES]**

- Follows naturally from Centralized control
- Linear scaling: n-1 paths vs. n² (mesh)
- Easy to log: all messages through one point
- Trade-off: bottleneck at Orchestrator

---

### **[SLIDE 15] Axis 3: Agent Properties**

```
YOUR CHOICES:

Ephemeral
├─ Fresh specialist for each investigation
├─ No learning across runs
└─ Why: V1 simplicity

Specialized
├─ Each agent owns one domain
├─ Deep expertise instead of broad mediocrity
└─ Why: Quality

Stateless
├─ No internal state between investigations
├─ Clean start each time
└─ Why: Predictability + reproducibility
```

---

**[SPEAKER NOTES]**

-

**Ephemeral:** "Each user question gets fresh agents. They investigate, return results, disappear. No persistent memory."
- Why: Simplicity. If agents remember previous investigations, you need memory management. Defer to V2.

**Specialized:** "Metabolic only knows glucose. Sleep only knows sleep. Expert, not mediocre generalist."
- Why: Quality. Specialist beats generalist.

**Stateless:** "No state carried between investigations. Next investigation, same starting point."
- Why: Reproducibility. Makes debugging and evaluation cleaner.

---

### **[SLIDE 16] Named Patterns: Your System in Design Space**

```
YOUR DESIGN CHOICES PLACE YOU HERE:

Orchestrator-Workers Pattern
├─ One Orchestrator fans out tasks
├─ Workers run in parallel
├─ Orchestrator gathers results
└─ Perfect for your use case

Other patterns (useful at scale):
├─ Generator-Critic (iterate if uncertain)
├─ Pipeline (sequential stages)
├─ Router (classify, then specialize)
└─ Debate (multiple perspectives)
```

---

**[SPEAKER NOTES]**

"The design choices you made place you in a pattern called Orchestrator-Workers."

**What is it?** "One coordinator fans out independent tasks. Workers run in parallel. Coordinator gathers results."

**Why it matters?** "Once you understand the axes (control, communication, properties), you can derive patterns. You don't memorize 'Orchestrator-Workers.' You understand why your choices led there."

**Optional: Generator-Critic** (if time): "One pattern you might use: when uncertain about a recommendation, iterate. Generate answer → Critic checks → Generator revises → repeat until confident."

**Other patterns** (quick mention): Pipeline (sequential), Router (classify first), Debate (multiple takes). Useful at scale. Not needed for V1.

---

### **[SLIDE 17] Orchestrator-Workers: Your System**

```
FLOW:

User: "Why am I sleepy after lunch?"
    ↓
Orchestrator:
  ├─ Parse question
  ├─ Spawn 4 agents in parallel:
  │  ├─ Metabolic (glucose)
  │  ├─ Sleep (sleep quality)
  │  ├─ Nutrition (meals)
  │  └─ Activity (exercise)
  ├─ All run independently
  ├─ Orchestrator gathers results
  ├─ [Optional: Generator-Critic loop if uncertain]
  └─ Synthesize into recommendation
    ↓
Output: "Sleepy because X. Try Y."

Wall-clock: 30s (parallel) vs. 60s (sequential)
```

---

**[SPEAKER NOTES]**

Walk through the flow:

"User asks a question. Orchestrator parses it. It decides: 'I need glucose data, sleep data, nutrition data, activity data.'

It spawns 4 agents simultaneously. They all run in parallel.

Metabolic returns: 'Glucose spikes 140 mg/dL on high-carb days.'
Sleep returns: 'Sleep quality dips 2 hours post-lunch.'
Nutrition returns: 'Meals are carb-heavy.'
Activity returns: 'Light exercise pre-lunch.'

Orchestrator collects all four.

[Optional] If uncertain: Generator-Critic loop. 'These findings suggest meal timing. Should user change sleep schedule? Let me verify.'

Synthesizer integrates: 'Sleepy because meal digestion overlaps with natural sleep dip. Recommendation: eat 30 min earlier or have coffee with lunch.'

This whole process takes 30 seconds (parallel) vs. 60 seconds (sequential). That's your win."

---

### **[SLIDE 18] The Communication Contract: 5 Message Types**

```
TYPE 1: TASK (Orch → Specialist)
└─ What to do?

TYPE 2: RESULT (Specialist → Orch)
└─ What did you find?

TYPE 3: QUESTION (Specialist → Orch)
└─ Can I access X?

TYPE 4: STATUS (Specialist → Orch)
└─ How's it going?

TYPE 5: ERROR (Specialist → Orch)
└─ I failed. Reason: ...

CRITICAL: Every type has a JSON schema
├─ Model cannot deviate
├─ Prevents silent failures
└─ Enables automatic routing
```

---

**[SPEAKER NOTES]**

"These 5 message types form your communication contract. Each has a schema."

Walk through briefly:

1. **Task:** "Analyze glucose for 7 days, post-lunch patterns. Max 8k tokens."

2. **Result:** "Glucose peaks 140 mg/dL 30-60min after high-carb lunch."

3. **Question:** "Can I access meal logs? Filter for lunch only?"

4. **Status:** "Turn 3 of 5. Tokens: 4,521. ETA 5s."

5. **Error:** "Failed. Glucose data 3 of 7 days (gap 06-18 to 06-20)."

**Why this matters:** "Every message must match the schema. Model can't say 'here's findings' five different ways. Must return the Result schema. Consistency is what enables coordination."

**Segue:** "Notice Type 5 (Error). The specialist tells you it failed. This matters because—as we'll see—most multi-agent failures are silent unless you force explicit status."

---

### **[SLIDE 19] What Can Go Wrong? (Failure Modes)**

```
1. CASCADING FAILURE
   Metabolic fails silently → Sleep trusts bad data → Wrong output

2. ERROR AMPLIFICATION
   Each layer summarizes → Errors compound
   "Normal avg 110" → "Glucose OK" → "Not a concern"
   (Lost: variance 95-140, peaks matter)

3. SPECIFICATION DECAY
   Task drifts: "Why sleepy?" → "Check glucose" → "Get readings"
   (Lost: original context by the leaf agent)

COMMON THEME: Information loss + silence = disaster
SOLUTION: Explicit status + citations + context passing
```

---

**[SPEAKER NOTES]**

"Three failure modes unique to multi-agent systems. Walk through each, then show prevention."

**1. Cascading Failure (90 sec):**

"Scenario: Metabolic queries glucose. Network times out. Returns: `{status: 'complete', glucose: 'unavailable'}`"

"Sleep sees this: 'Complete successfully. No glucose data available.' Concludes: 'Can't correlate sleep with glucose.'"

"Synthesizer trusts: 'Sleep says no correlation. Glucose isn't a factor.'"

"Real situation: Network failed. Data exists. We just didn't get it."

"In code, a failure throws. You catch it. In agents, failures are silent. Failed query looks like 'we checked, no data.'"

**Prevention:** "Require explicit `status` field. If Metabolic times out, MUST return `status: 'failed', reason: 'timeout'`. Downstream checks status first."

**2. Error Amplification (60 sec):**

"Each layer compresses. Each compression is lossy.

Raw: [95, 110, 140, 135, 108, 140, 98]
Layer 1: 'Average 110. Range 95-140.'
Layer 2: 'Glucose normal.'
Layer 3: 'Glucose not a concern.'

What's lost? Range (95-140 is variable). If problem is 'peaks at 140 disrupt sleep,' all three layers missed it."

**Prevention:** "Require citations. Not 'Glucose normal.' But 'Average 110, peaks to 140 on 06-15 and 06-20 (high-carb days), valleys to 95 on fasting. Pattern: carbs → spike.'"

**3. Specification Decay (45 sec):**

"Original: 'Why sleepy after lunch?'

Passes down:
- Orch to Metabolic: 'Glucose patterns related to afternoon sleep.'
- Metabolic to sub-agent: 'Check glucose levels.'
- Sub-agent to leaf: 'Extract readings.'

Leaf extracts all readings, including night. Doesn't know lunch readings matter most."

**Prevention:** "Pass original question down. Metabolic tells sub-agent: 'We're investigating sleepiness after lunch. Get glucose readings specifically 2 hours post-lunch.'"

---

### **[SLIDE 20] Safety Brakes: Bounds & Control**

```
TOKEN BUDGET
  └─ 100k total per investigation
     Stop if you run out

CALL COUNT LIMIT
  └─ Max 10 turns per specialist
     Iteration cap

WALL-CLOCK TIMEOUT
  └─ 60 seconds total
     Interrupt if still running

RECURSION DEPTH
  └─ Depth = 1 (only Orchestrator spawns)
     Prevent runaway delegation

WHY: Prevent runaway costs + cascading failures
```

---

**[SPEAKER NOTES]**

"Bounds are your safety brakes. Once you know what can go wrong, set limits to stop it."

**Token Budget (45 sec):** "Can't predict token usage. Metabolic might spend 5k or 25k. Set budget: 'Max 20k.' Prevents runaway costs and cascading failures."

**Call Count (30 sec):** "Some specialists might loop. Set max: 'Max 10 turns.' Why 10? NomNom estimates 5-8. Gives margin but caps loops."

**Wall-Clock Timeout (30 sec):** "Regardless of tokens/turns, if running 60s+, interrupt. Why 60s? User tolerance. And it's plenty for NomNom's complexity."

**Recursion Depth (30 sec):** "If specialists could spawn further agents: Orch → Metabolic → Sub-agent → Sub-sub-agent → infinite. Rule: Only Orchestrator spawns. Depth=1."

---

### **[SLIDE 21] How to Debug: Observability**

```
WHEN SOMETHING BREAKS, YOU NEED A TRACE:

TRACE ID
  └─ Log everything under one investigation_id
     [inv_001] Orch: start
     [inv_001] Metabolic: turn 1, tokens 1203
     [inv_001] Metabolic: failed, timeout
     Query: logs[inv_001] → full timeline

ATTRIBUTION
  └─ Trace back: which specialist caused it?
     Final wrong ← Synthesizer trusted Sleep ← Sleep trusted Metabolic ← Metabolic data partial
     Root: INPUT, not specialist

REPRODUCIBILITY
  └─ Save full state, replay locally
     If something broke, reproduce offline, debug, fix
```

---

**[SPEAKER NOTES]**

"Bounds prevent disasters. Observability helps debug when something still goes wrong."

**Trace ID (60 sec):** "Single most useful tool: trace ID.

Each investigation gets an ID. Every log line includes it. Query for that ID, get complete timeline.

Example: inv_001 goes wrong.

Query: logs[inv_001]

See:
- 10:23:45 Orchestrator: start
- 10:23:45 Metabolic: turn 1, tokens 1203
- 10:23:47 Metabolic: failed, reason timeout
- 10:23:47 Orchestrator: detected Metabolic partial

Ah! Metabolic timed out. Now you can fix it."

**Attribution (45 sec):** "But sometimes failure isn't obvious. Trace back:

'Wrong recommendation' ← Synthesizer decided that ← trusts Sleep ← Sleep got data from Metabolic ← Metabolic data incomplete

Root cause: INPUT was incomplete. Not specialist's fault.

Now fix upstream: improve data, not specialist."

**Reproducibility (30 sec):** "Save inputs, outputs, decisions. Replay investigation locally. Debug offline. Fix. Verify."

---

### **[SLIDE 22] Proof It Works: Evaluation**

```
ABLATION STUDY (Baseline):

Single-agent (powerful model, all data): 64% accuracy
Multi-agent (NomNom): 78% accuracy

Conclusion: Multi-agent wins. Justified.

If baseline > multi-agent: Go back to single.

---

FAILURE TAXONOMY:

20 errors analyzed:
├─ 8 specialist errors (40%) ← Fix specialists first
├─ 7 input errors (35%) ← Improve data
└─ 5 synthesis errors (25%) ← Adjust Orchestrator

Prioritize by impact.
```

---

**[SPEAKER NOTES]**

"How do you prove your system works? Two methods."

**Ablation (60 sec):** "Most important test, most people skip.

You build multi-agent. Works locally. But is it *better* than single agent?

Test: Give single powerful model all data. Same 100 test cases.

Result: 64%.

NomNom on same 100: 78%.

Conclusion: Multi-agent wins. 14-point improvement justifies complexity.

If single won: 'Go back to single.'

Honest evaluation."

**Taxonomy (45 sec):** "Of 20 wrong answers:
- 8 specialist errors (Metabolic missed pattern)
- 7 input errors (data incomplete)
- 5 synthesis errors (Orchestrator integrated wrong)

Prioritize: 40% specialist → fix specialists first. 35% input → improve data. 25% synthesis → tweak logic.

Without taxonomy: you flail. With it: you know exactly where to invest."

---

### **[SLIDE 23] Food Image Processing Pipeline**

```
USER UPLOADS PHOTO OF MEAL
    ↓
CLAUDE VISION API
  ├─ Identifies food items
  ├─ Estimates portions
  └─ Output: "1 cup broccoli (50g), 150g chicken, 1 tbsp olive oil"
    ↓
NUTRITION DATABASE LOOKUP
  ├─ Broccoli 50g: 34 cal, 3g carbs, 3g protein
  ├─ Chicken 150g: 279 cal, 0g carbs, 50g protein
  └─ Olive oil 1 tbsp: 120 cal, 0g carbs, 14g fat
    ↓
MACROS EXTRACTED
  ├─ Total: 433 cal, 3g carbs, 64g protein, 14g fat
  └─ Timestamp sent to Metabolic specialist
    ↓
METABOLIC PREDICTS GLUCOSE IMPACT
```

---

**[SPEAKER NOTES]**

"Here's how food image processing works in NomNom."

**Step 1 (30 sec):** User uploads photo. Maybe poor lighting, awkward angle. Realistic.

**Step 2 (45 sec):** Claude Vision identifies foods and estimates portions.

"Hard part: portion size. Vision is good at 'that's a carrot.' Hard at '50g portion.' Might be ±20-30% off.

Acceptable for research (note uncertainty). More problematic for medical advice (would want precise portions)."

**Step 3 (30 sec):** Look up macros in nutrition database.

**Step 4 (30 sec):** Sum macros. Send with timestamp.

"Timestamp critical. Metabolic needs: 'User ate this at 12:15.' Then correlates: 'At 12:15 user ate high-carb meal. At 1:00 glucose spiked. Correlation confirmed.'"

**Why it matters for CGM research (45 sec):**

"You have CGM data (glucose every 5 min). You have meal logs. You want to correlate.

If meal log is wrong → correlation is wrong → research is wrong.

If image recognition mistakes pasta for rice, or portion wrong (1 cup vs. 2 cups), carb count is off. Glucose correlates to carbs. Wrong carbs → wrong correlation → research bias.

Using image recognition makes logging easier (just photograph) and more accurate (Vision is good at identifying foods). You're improving data quality."

---

### **[SLIDE 24] Why Vision API vs. Custom Model?**

```
VISION API (Claude Vision)
Pros:
  ├─ Fast (1-2 seconds)
  ├─ Accurate (trained on billions)
  └─ No training data needed

Cons:
  ├─ Can't fine-tune
  └─ API calls (external)

CUSTOM MODEL (Your own)
Pros:
  ├─ Fine-tune on your data
  └─ Offline

Cons:
  ├─ Need training data (500+ labeled images)
  ├─ Training time (2-4 weeks)
  └─ Slower inference

FOR NOMNOM V1: Vision API
├─ Speed to market (no training)
├─ Accuracy sufficient
└─ Can switch later if needed
```

---

**[SPEAKER NOTES]**

"Why Vision API instead of training custom model?"

**Vision API (60 sec):** "Claude has seen billions of food images. Knows 'tomato' across all lighting, angles, sizes. We don't train it.

Trade-off: Can't customize. If we discover it systematically underestimates portions for Asian dishes, we can't fine-tune. We work around it or switch models.

But for V1: fine. Speed to market matters."

**Custom (60 sec):** "Would need 500+ labeled images (you label each: '150g chicken, 1 cup broccoli'). 2-4 weeks training. Ongoing labeling as model drifts.

Plus: slower inference locally (5-10s vs. 1-2s with API).

But: you own it. Improve over time."

**Decision (30 sec):** "For V1: Vision API. Speed to market. If portion accuracy becomes bottleneck, invest in custom model in V2."

---

## **Section V: Production Reality: Key Challenges & Next Steps (4-5 min)**

### **[SLIDE 25] Scalability**

```
Current Architecture:
└─ 1 investigation per user at a time

Challenge:
└─ 100 concurrent users → 400 concurrent agents
└─ Message passing overhead
└─ Orchestrator context grows

Solutions:
├─ Message queuing (buffer requests)
├─ Rate limiting (queue up to N investigations)
└─ Cost trade-off: server costs balloon
```

---

**[SPEAKER NOTES]**

"NomNom works for a few users. What about 100?"

"100 users, 4 agents each = 400 concurrent agents. All trying to call Claude. All passing messages through Orchestrator. System slows down."

"Solutions: Message queue (hold requests, process in batches). Rate limiting (queue up to N, reject after). Both cost money or latency."

"For production at scale, you'd architect differently. But for V1 (proof of concept), it's fine."

---

### **[SLIDE 26] Quality & Reliability**

```
Current Performance:
├─ Specialist accuracy: ~85-90%
├─ End-to-end accuracy: ~75-80%
└─ Some false positives/negatives

Challenge:
└─ Medical domain is high-stakes
└─ Wrong recommendation = liability

Mitigations:
├─ Human-in-the-loop (human reviews high-stakes recommendations)
├─ Confidence thresholds (flag uncertain recommendations)
└─ Ablation testing (prove system beats baseline)
```

---

**[SPEAKER NOTES]**

"NomNom gets most answers right, but not all. 75-80% end-to-end accuracy. That's actually good for multi-agent systems, but it's not perfect."

"In health domain: perfect doesn't exist, but we need to be responsible. Wrong sleep recommendation might seem harmless, but wrong dietary advice could have consequences."

"Mitigations: Human reviews high-stakes outputs (medical advice, major lifestyle changes). System flags uncertain recommendations (confidence < 70%). Prove system beats single-agent baseline (otherwise, complexity isn't justified)."

---

### **[SLIDE 27] Food Image Recognition Challenges**

```
[PLACEHOLDER: Add specific challenges]

Anticipated challenges:
├─ Image quality (blurry photos, bad lighting)
├─ Portion estimation accuracy (±30% error common)
├─ Mixed dishes (what's in that casserole?)
├─ User behavior (rushed photos at mealtime)
└─ Systematic biases (underestimate Asian portions, etc.)

Status: Will test and iterate in V1 beta
```

---

**[SPEAKER NOTES]**

[PLACEHOLDER: Fill in specific challenges you anticipate based on your food image testing. Examples: "In my initial testing, backlit photos were misidentified 20% of the time. Indoor restaurant lighting is particularly problematic. Portion estimation for baked goods underestimated size by average 15%."]

"We haven't deployed to real users yet, so exact failure modes TBD. But we anticipate these based on Vision API characteristics and real-world meal logging."

---

### **[SLIDE 28] Cost & Economics**

```
Cost per Investigation:
├─ Tokens spent: ~60-70k per investigation
├─ Claude API pricing: ~$10 / 1M tokens
└─ Cost per investigation: ~$0.60

At Scale:
├─ 1,000 investigations/day → $600/day
├─ 30,000/month (5 users × 200 questions/month average)
└─ ~$18,000/month in API costs

Optimization:
├─ Cheaper models for simple tasks (Haiku vs. Sonnet)
├─ Caching (reuse findings for similar questions)
└─ Batch processing (off-peak times)
```

---

**[SPEAKER NOTES]**

"Cost is real. At 1,000 investigations/day, you're spending $600/day on API calls. Over a month, that's real money."

"Optimizations exist: use cheaper models where appropriate (Haiku for simple data collection, Sonnet for complex reasoning). Cache findings (same question asked twice doesn't need re-analysis). Batch off-peak (run non-urgent investigations when API cheaper)."

"For V1 (demo), cost is negligible. For production scale, it matters."

---

### **[SLIDE 29] Other Production Constraints**

```
Latency:
├─ Current: 30-60 seconds per investigation
├─ Acceptable for health decisions
└─ But limits real-time applications

Data Privacy:
├─ Handling glucose readings (sensitive health data)
├─ HIPAA compliance required for US healthcare
└─ Data retention, encryption, audit trails needed

Explainability:
├─ Why did the system recommend X?
├─ Required for medical advice
├─ Current: can trace through agents (good)

Model Reliability:
├─ LLMs hallucinate sometimes
└─ Human review layer mandatory
```

---

**[SPEAKER NOTES]**

"Beyond scalability, quality, cost, there are regulatory and technical constraints."

**Latency:** "30-60 seconds is fine for health recommendations. But blocks real-time applications. If you wanted to integrate with a meal-logging app that gives feedback *while* the user is eating, you'd need faster response times."

**Privacy:** "You're handling health data. In US, that's HIPAA-regulated. Requires encryption, audit trails, data retention policies, user consent, etc. Non-trivial to implement."

**Explainability:** "Regulators want to know: why did the system recommend this? With agents, you can trace: 'Orchestrator asked Metabolic, Metabolic said X, Metabolic based that on Y.' That's more transparent than a black-box model."

**Reliability:** "LLMs hallucinate. Sometimes confidently. You can't ship a system that gives medical advice without human review. That's the reality of deploying LLMs in high-stakes domains."

---

## **Section VI: Key Takeaways (1 min)**

### **[SLIDE 30] Summary**

```
1. LLM HARNESSING IS ARCHITECTURE, NOT JUST PROMPTING
   └─ Design decisions (topology, communication, bounds) determine reliability

2. MULTI-AGENT SYSTEMS SOLVE REAL PROBLEMS
   └─ But only if designed with production gotchas in mind

3. EVALUATION IS NON-NEGOTIABLE
   └─ Ablation, failure taxonomy, offline/online testing

4. FOR BIOSTAT + HEALTH DATA
   └─ Regulation, liability, human oversight matter from day 1
```

---

**[SPEAKER NOTES]**

"Let me recap the story."

"You've got an LLM. It's stateless. Wrap it in a harness. Design choices (how work gets decided, how agents communicate, what safeguards you set) lock in reliability."

"Multi-agent solves real problems—parallelism, specialization, fault isolation. But only if you design for production. Set bounds. Log everything. Evaluate honestly."

"For health domain: regulation is real. You need human oversight. You need to prove your system beats the baseline. You need to explain decisions."

"That's LLM harnessing."

---

## **Section VII: Q&A (2-3 min)**

### **[SLIDE 31] Q&A**

```
Questions?

Architecture questions:
├─ How would you scale this to 1000 users?
├─ What if you added more domains (fitness, stress)?
└─ Could you use a single model instead?

LLM harnessing questions:
├─ What if a specialist fails?
├─ How do you handle hallucinations?
└─ How do you recover from cascading failures?

Food image & CGM questions:
├─ How correlate image timestamp with CGM reading?
├─ What about image quality issues?
└─ Can you distinguish different foods in one photo?

Career & learning questions:
├─ Where do these skills apply outside health?
├─ What should I learn next?
└─ How do you get a job doing this?
```

---

**[SPEAKER NOTES]**

"Open the floor. I've anticipated some questions above, but take whatever comes."

---

## **End of Section IV Speaker Notes**

---

**Document Info:**
- **Total slides estimated:** ~34 slides
- **Presentation time:** 36-42 minutes (compress with techniques listed in frame.md to hit 30-32 min)
- **Last updated:** 2026-08-18
- **For use with:** Claude AI slide generation, internal UCLA Biostat group talk
