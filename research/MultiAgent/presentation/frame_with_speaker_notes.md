# **NomNom Development: LLM Harnessing Techniques & Multi-Agent Systems**
# **Full Presentation with Speaker Notes**

**Usage:** This file contains both slide content (marked with `[SLIDE]`) and speaker notes (marked with `[SPEAKER NOTES]`). When importing to Claude AI for slide generation, Claude will extract `[SLIDE]` blocks for the visual presentation and use `[SPEAKER NOTES]` for delivery guidance.

---

## **Section I: Opening (2 min)**

### **[SLIDE 1] Title Slide**

```
NomNom Development:
LLM Harnessing Techniques & Multi-Agent Systems

A case study in building reliable AI systems
```

---

**[SPEAKER NOTES]**

Welcome everyone. My name is [your name]. I'm a Biostat student, and I've spent the last few months building an AI system called NomNom that investigates "Why do I feel sleepy after lunch?" using multi-agent architecture.

Today I want to share three things:
1. What NomNom does and why multi-agent architecture made sense
2. The key design and engineering decisions behind it
3. Why these skills matter for research and industry

By the end, you'll understand not just what agents are, but how to design systems that work reliably at scale.

---

## **Section II: The Problem & Solution (6-7 min)**

### **[SLIDE 2] The Challenge: Complex Health Decisions**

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

[PLACEHOLDER: Fill in your personal story here. Why did this question matter to you? Was it personal experience? Research curiosity? A lab discussion? 1-2 sentences max.]

The key insight: this isn't a simple cause-and-effect problem. You can't just ask "are my glucose levels normal?" because sleepiness isn't caused by glucose alone. It's an interaction of multiple factors. A single AI model would have to hold all of this in mind simultaneously and reason across domains. That's hard.

---

### **[SLIDE 3] NomNom: The Solution**

```
Architecture:

User uploads photo of meal + describes symptoms
    ↓
Orchestrator (coordinator)
    ├─ Metabolic Specialist (glucose patterns)
    ├─ Sleep Specialist (sleep quality)
    ├─ Nutrition Specialist (meal composition)
    └─ Activity Specialist (exercise patterns)
    ↓
Synthesizer (integrates findings)
    ↓
Recommendation: "You're sleepy because X. Try Y."

Key: Specialists work in parallel. Each is an expert in one domain.
```

---

**[SPEAKER NOTES]**

NomNom splits the problem into independent specialties. One agent analyzes glucose patterns. Another analyzes sleep. Another analyzes what you ate. Another looks at your exercise.

Each specialist becomes really good at one thing. The Orchestrator coordinates them and asks the same question to each: "Given your data, does this explain the sleepiness?"

Then a Synthesizer reads all four answers and integrates them into a final recommendation.

The beauty: instead of one model struggling with four domains, you have four focused models, each expert in its domain.

---

### **[SLIDE 4] High-Level Architecture**

```
┌─────────────┐
│   User      │
│  (asks Q)   │
└──────┬──────┘
       │
┌──────▼──────────────────────────┐
│      Orchestrator                │
│  (coordinates + synthesizes)     │
└┬─────────┬────────────┬─────────┬┘
 │         │            │         │
 │         │            │         │
▼         ▼             ▼         ▼
Metabolic  Sleep    Nutrition  Activity
(glucose)  (sleep)  (macros)   (exercise)

All four run in parallel (30s) vs. sequential (60s)
```

---

**[SPEAKER NOTES]**

This is the topology I chose: one Orchestrator in the middle, four specialists radiating out. All communication flows through the Orchestrator. Specialists never talk to each other directly.

Why centralized? Simple to reason about. Easy to debug. When you have 4-5 agents, this is clean. (If you had 50 agents, you'd switch to a hierarchical structure—team leads under the Orchestrator—but that's future work.)

Key advantage: all four specialists run in parallel. Wall-clock time is ~30 seconds (the slowest specialist) instead of 60 seconds (if running sequentially). Users tolerate 30s. They don't tolerate 60s.

---

### **[SLIDE 5] Today's Main Topic: LLM Harnessing**

```
This is NOT just "using Claude"

This IS architecting a system that:
├─ Delegates work reliably
├─ Detects failures early
├─ Debugs when things break
├─ Proves it works before shipping
└─ Scales without breaking

Core pattern: multi-agent systems
```

---

**[SPEAKER NOTES]**

I want to be clear about the scope. I'm not here to say "Claude is great, use it for everything." I'm here to show you how to use Claude (or any LLM) as a building block in a larger system that's reliable enough to ship.

The key question we'll explore: **How do you go from "a model that generates text" to "a system I can trust with health decisions"?**

---

## **Section III: Why This Matters (10-11 min)**

### **[SLIDE 6] For PhD Research**

```
Multi-agent systems:
✓ Emerging research frontier
✓ Directly applicable to thesis projects
✓ Novel evaluation methods (ablation, failure taxonomy)
✓ Publications: "We built an agentic system for X"

Skills you learn here:
├─ How to evaluate complex AI systems
├─ Design tradeoffs and bottlenecks
└─ Production-grade architecture thinking
```

---

**[SPEAKER NOTES]**

If you're doing research, multi-agent systems are becoming a first-class topic. Papers on "AI agent swarms," "multi-agent reinforcement learning," "decentralized coordination"—these are all hot.

And the skills transfer directly. When you're designing your research system, you'll ask:
- Should I use one big model or split into specialists?
- How do I measure if the system actually works? (This is harder with agents than single models.)
- What failure modes should I protect against?

These are the questions we're answering today.

---

### **[SLIDE 7] For Industry & Job Search**

```
Job market signal:

"Prompt engineering" = table-stakes (everyone can do it)

"Agent engineering" = premium skill (rare, valuable)

What companies want:
├─ AI product engineering (how do you ship AI?)
├─ Agent research (how do you design systems?)
├─ LLM systems architecture (how do you scale?)

Signal: "I've shipped a multi-agent system" beats "I've used ChatGPT"
```

---

**[SPEAKER NOTES]**

Let me be direct about job market trends. A year ago, companies wanted "prompt engineers." Now everyone can write prompts. It's commodity skill.

What companies actually struggle with: building systems that work reliably. How do you delegate work to AI? How do you detect when AI fails? How do you integrate AI into larger workflows?

Those skills are rare. And they're what we're learning today.

By the time you finish this workshop, you'll understand multi-agent architecture. You'll understand bounds, observability, evaluation. You'll have a GitHub repo with a working system. That's a portfolio piece. That's what gets interviews.

---

### **[SLIDE 8] Current vs. Industrial Practice: The Agent Gap**

```
Where you are now:
ChatGPT/Gemini → "smarter autocomplete"
├─ Debug error messages
├─ Research questions
├─ Homework help (when allowed)
└─ Why? Paywall, small scale, course restrictions

Where industry is:
AI systems → "agents that accomplish goals"
├─ Multi-step workflows
├─ Delegate independent tasks
├─ Detect and handle failures
└─ Why? That's how you ship

THE GAP:
"AI as a tool for me" → "AI as a system for users"
```

---

**[SPEAKER NOTES]**

I surveyed your class. Most of you use ChatGPT or Gemini as a smarter search engine or autocomplete. That's fine for homework. But it's fundamentally different from how companies use AI.

Companies ask: "Can I build a system that does X for my users?" That's not a chat interface. That's an agentic system—one that breaks the problem into steps, tries different approaches, detects failures, and reports progress.

[PLACEHOLDER: Show job descriptions here. Paste 2-3 job descriptions for "AI Engineer" or "AI Solutions Engineer" roles. Highlight the parts about "multi-agent," "system design," "reliability."]

This workshop closes that gap. By the end, you'll understand how industry builds AI systems.

---

### **[SLIDE 9] Everyday Applications**

```
Where multi-agent systems are useful:

1. CODE REVIEW PIPELINE
   Writer Agent → Implementation Checker → Style Reviewer
   Why: Each agent is an expert in one lens

2. RESEARCH PAPER ANALYSIS
   Extract Methods → Extract Results → Extract Limits → Synthesize
   Why: Different expertise for each step

3. JOB SEARCH ASSISTANT
   Parse Job → Extract Requirements → Match Resume → Rank Fit
   Why: Each step is independent; results are transparent
```

---

**[SPEAKER NOTES]**

These are not hypothetical. Companies are building exactly this, right now.

Code review: A PR comes in. Writer agent checks "is the logic clear?" Implementation agent checks "does it actually work?" Style agent checks "follows conventions." All three run in parallel. Results are merged.

Benefits: faster feedback, multiple perspectives, each agent specializes.

Paper analysis: Researchers get 200 papers per week. AI agent reads each one. One agent extracts methods. Another extracts results. Another extracts limitations. Why separate agents? Because "extracting results" requires different reasoning than "extracting methods." Specialists beat generalists.

Job search: You're looking for jobs. Agent parses each job posting. Another agent maps your skills to requirements. Another ranks fit. Why agents? Because at 100 job postings, you want to parallelize. And you want transparency: "this job needs X, you have Y, score is Z." That's easier with independent agents than one black-box model.

---

### **[SLIDE 10] How to Build This Skillset**

```
Two resources:

1. ANTHROPIC CLAUDE CODE + DOCUMENTATION
   ├─ Your development environment
   ├─ Reasoning tools built in
   └─ Good for iterative development

2. COURSE: BUILD RELIABLE AI SYSTEMS (CCAF)
   ├─ Structured curriculum
   ├─ Multi-agent architecture
   └─ Evaluation and production patterns

Why learn now?
├─ LLM capabilities plateau (architecture = differentiation)
├─ This skillset is rare
└─ Job market is hiring for it
```

---

**[SPEAKER NOTES]**

If you want to go deeper after this workshop, these are the resources I recommend.

Claude Code is what I used to build NomNom. It's an IDE for AI development. You write prompts, iterate quickly, get reasoning traces. Way better than chatting in a browser.

CCAF (Build Reliable AI Systems) is a structured course. It covers the same ground we're covering today, but with more depth, homework, and production patterns.

And practically speaking: LLM capabilities are hitting diminishing returns. The next wave of competition isn't "who has the best model" (they're all pretty good). It's "who can build systems with LLMs that actually work reliably?"

That's where you get an edge.

---

## **Section IV: The Technical Build (13-16 min)**

### **[SLIDE 11] What is an Agent?**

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

### **[SLIDE 12] Why Single Agent Hits Limits**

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

### **[SLIDE 13] The Decision Rule**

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

### **[SLIDE 14] Why Multi-Agent?**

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

### **[SLIDE 15] The Design Space: Three Axes**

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

### **[SLIDE 16] Axis 1: Control Topology - Why Centralized?**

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

Walk through each option:

**Centralized (your choice):** "One coordinator. It decides what each specialist does. All decisions go through this one point."
- **Why:** Simple to reason about. Auditable (everything in one place). No circular waits (no deadlock). For 4-5 agents, this is clean.
- **Trade-off:** Orchestrator is a bottleneck. If you had 50 agents all reporting to one Orchestrator, it would struggle.

**Hierarchical (future):** "If we scale to 50 agents, we'd create team leads. A Metabolic Lead manages 5 glucose specialists. Each lead reports to Orchestrator. Spreads the load."
- Diagram: Orchestrator → Team Leads → Specialists
- When? When bottleneck becomes real (50+ agents).

**Decentralized (why NOT):** "Every agent talks to every agent. n² message pairs. How do you know when you're done? Who aggregates? Overkill for your use case."

**Conclusion:** "For NomNom, Centralized is the clear win. Simple. Debuggable."

---

### **[SLIDE 17] Axis 2: Communication - Why Star?**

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

This is quick because it follows naturally from Centralized control.

"When you have Centralized control (one coordinator), communication is automatically Star. Here's why:"

**Why Star:**
- **Linear scaling:** 4 specialists need 4 paths (Orch ↔ Spec1, Orch ↔ Spec2, etc.). If they also talked to each other, you'd need 6 paths (n(n-1)/2). More paths = more complexity.
- **Easy to log:** All messages through one point. Log everything. Replay anything.
- **Natural fit:** "If Orchestrator decides everything, specialists shouldn't talk to each other. Report to Orchestrator, Orchestrator decides next."

**Trade-off:** Orchestrator sees all messages, so full picture. But also a bottleneck—latency = specialist time + sending result to Orch.

---

### **[SLIDE 18] Axis 3: Agent Properties**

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

Short explanation:

**Ephemeral:** "Each user question gets fresh agents. They investigate, return results, disappear. No persistent memory."
- Why: Simplicity. If agents remember previous investigations, you need memory management. Defer to V2.

**Specialized:** "Metabolic only knows glucose. Sleep only knows sleep. Expert, not mediocre generalist."
- Why: Quality. Specialist beats generalist.

**Stateless:** "No state carried between investigations. Next investigation, same starting point."
- Why: Reproducibility. Makes debugging and evaluation cleaner.

---

### **[SLIDE 19] Named Patterns: Your System in Design Space**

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

### **[SLIDE 20] Orchestrator-Workers: Your System**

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

### **[SLIDE 21] The Communication Contract: 5 Message Types**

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

### **[SLIDE 22] What Can Go Wrong? (Failure Modes)**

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

### **[SLIDE 23] Safety Brakes: Bounds & Control**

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

### **[SLIDE 24] How to Debug: Observability**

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

### **[SLIDE 25] Proof It Works: Evaluation**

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

### **[SLIDE 26] Food Image Processing Pipeline**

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

### **[SLIDE 27] Why Vision API vs. Custom Model?**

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

## **Section V: Limitations & Real-World Constraints (4-5 min)**

### **[SLIDE 28] Scalability**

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

### **[SLIDE 29] Quality & Reliability**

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

### **[SLIDE 30] Food Image Recognition Challenges**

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

### **[SLIDE 31] Cost & Economics**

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

### **[SLIDE 32] Other Production Constraints**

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

### **[SLIDE 33] Summary**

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

### **[SLIDE 34] Q&A**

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
