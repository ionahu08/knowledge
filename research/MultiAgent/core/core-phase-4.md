# Phase 4: Communication and Coordination

> **DRAFT - not yet reviewed.** Sections 16-20 consolidated 2026-08-17 (Modules 4.1-4.5). Reshape freely until structure matches your mental model.

The hard middle of multi-agent systems is not patterns or design axes. It's **what actually flows through them**: messages.

This phase tackles the real-system problems that Phase 1-3 theory doesn't address: interfaces, information loss, task decomposition, dependencies, and disagreement.

### 16. The Interface Between Agents

The hard middle of multi-agent systems is not patterns or design axes. It's **what actually flows through them**: messages.

**The core insight:** Interface design is the primary lever on system quality.

**The problem:** Agent A sends a message to Agent B. Agent B has zero prior context. What must the message include?

Example: Metabolic sends "Glucose is elevated." Sleep Specialist has no context. What's missing?
- Why does this matter to sleep?
- What's the baseline for this user? (Is 140 high or normal?)
- What should Sleep Specialist do with this information?
- When does the peak happen relative to sleep?

**Self-containment rule:** Every message must be understandable when the receiver shares no context with the sender.

**Self-contained message:** `{glucose_peak: 140, baseline_for_user: 110, status: "elevated_but_normal_for_this_user", peak_timing: "1 hour post-meal", sleep_window: "2 hours post-meal", impact: "normalized by sleep time"}`

**Two communication styles and their tradeoffs:**

**Natural Language (Flexible but Lossy)**

Metabolic to Orchestrator: "Blood glucose spikes to 140 about 1 hour after eating. The spike is within normal range for this person, but elevated. Glucose returns to baseline by 3 hours."

*Pros:* Rich context (receiver understands reasoning, not just data). Flexible (can express unexpected findings). Adaptive (words can mean different things in different contexts).

*Cons:* Lossy (receiver misses the source data and nuance). Ambiguous ("normal range" means different things to different people). Unverifiable (receiver cannot check the claim without seeing raw data). Not parseable by systems (hard to log, aggregate, or pass to automated decision-making).

*When to use:* When communication is one-time, exploratory, or when you need maximum flexibility.

**Structured Schema (Rigid but Verifiable)**

```json
{
  "glucose_peak": 140,
  "baseline_for_user": 110,
  "assessment": "elevated_but_normal",
  "peak_timing": "1 hour post-meal",
  "sleep_impact": "none (normalized by sleep window)",
  "recommendation": "normal"
}
```

*Pros:* Verifiable (receiver can trust the structure). Parseable (easy to log, aggregate, pass to systems). No ambiguity (140 means one thing). Composable (easy to pass to next system in chain).

*Cons:* Rigid (cannot express things outside schema). Limited expressiveness (nuance gets flattened). Brittleness (every new discovery requires schema change). Cannot communicate the unexpected.

*When to use:* When communication is repeated, critical, or when you need verification and composition.

**Best practice: Structured schema with escape hatches.** Use required fields for essential data, optional fields for nuance, and a "notes" field for unexpected findings.

**The five message types:**

Most multi-agent systems implement only two: Task (work assignment) and Result (work completion). They fail because agents cannot communicate what went wrong, ask questions, or report progress.

**1. Task** (Orchestrator → Specialist)
Must be self-contained. Specialist receives no other context.
```json
{
  "type": "task",
  "task_id": "investigation_001",
  "specialist": "Metabolic",
  "instruction": "Analyze glucose response to lunch",
  "context": {
    "user_id": "user_123",
    "meal_time": "2026-08-16T12:30:00Z",
    "meal": {carbs: 65, protein: 15},
    "baseline_glucose": 95,
    "available_data": "glucose readings from past 7 days"
  }
}
```

**2. Result** (Specialist → Orchestrator)
Include findings, assessment, and reasoning so orchestrator can trust and act on it.
```json
{
  "type": "result",
  "task_id": "investigation_001",
  "specialist": "Metabolic",
  "status": "complete",
  "findings": {
    "glucose_peak": 140,
    "time_to_peak": 60,
    "baseline_for_user": 95,
    "assessment": "elevated_but_normal_for_this_user",
    "concern_level": "low"
  }
}
```

**3. Question** (Specialist ↔ Specialist)
Enable agents to ask clarifying questions without orchestrator as intermediary.
```json
{
  "type": "question",
  "from": "Sleep",
  "to": "Metabolic",
  "question": "Is the glucose peak concerning for sleep timing?",
  "context": "sleep window opens 2 hours after peak"
}
```

**4. Status** (Specialist → Orchestrator)
Prevent orchestrator from thinking agent crashed or is stuck.
```json
{
  "type": "status",
  "task_id": "investigation_001",
  "specialist": "Metabolic",
  "status": "in_progress",
  "percent_complete": 50,
  "estimated_seconds_remaining": 30
}
```

**5. Error** (Specialist → Orchestrator)
Tell orchestrator what went wrong and what to do next.
```json
{
  "type": "error",
  "task_id": "investigation_001",
  "specialist": "Metabolic",
  "error_type": "missing_data",
  "error_detail": "No glucose readings for date 2026-08-16",
  "recovery_suggestion": "User may need to sync health device"
}
```

**Failure mode (only Task and Result):**
- Agent crashes → Orchestrator waits forever, unaware
- Agent produces confusing result → Orchestrator guesses or asks human
- One specialist needs clarification from another → Must escalate to orchestrator (adds latency and loss)

**Implementation: Use tool use to enforce schema.** Define tools for each message type. LLM calls tools instead of outputting free-form JSON. Harness validates parameters against schema. This is far more reliable than prompting for JSON output.

*Consolidates: [[The interface between agents - self-containment and schema]]*

---

### 17. Information Loss and Compression

You have defined messages and five types. Now the harder problem: **what gets lost when Agent A sends a summary to Agent B, and why the receiver usually can't tell.**

**The core problem:** Agent A reads 3,000 tokens of detailed data. Agent B has never seen it. Agent A writes: "The user's glucose pattern is normal."

Three things happened:
1. Agent A chose what mattered (compression)
2. Agent A dropped everything else (loss)
3. Agent B cannot verify any of it (no access to source)

**This is not a problem with Agent A's honesty. It's a structural problem.** Even a careful, well-intentioned summary loses detail. The receiver cannot see what was dropped.

**Error amplification across chains:**

One layer loses detail. Multiple layers lose it compounded.

Example: Health investigation (why sleepy after lunch)

**Layer 1 - Metabolic agent reads raw data:**
"User has 7 days of glucose data. Peaks at 140 after lunch on days 1, 3, 5, 7. Baseline 95. Morning peaks are 105. Evening peaks are 120. Most peaks return to baseline in 2-3 hours. Two days (2, 6) show no peak (light lunches)."

**Layer 2 - Metabolic writes to Orchestrator (summary):**
"Glucose spikes to 140 after lunch. Within normal range for this user. Returns to baseline in 2-3 hours."

**Layer 3 - Orchestrator writes to Sleep Specialist:**
"User's glucose is elevated after lunch."

**Layer 4 - Sleep Specialist's conclusion:**
"Glucose spike might disrupt sleep."

Watch what got dropped at each boundary:
- Layer 1→2: Individual day patterns, variance, baseline morning/evening context
- Layer 2→3: "Normal range," "returns to baseline" — only the spike remains
- Layer 3→4: "Elevated" — no baseline reference, no recovery time

By Layer 4, the original context is gone. "Elevated" might mean "concerning" instead of "normal-but-high."

**The sharp version:** Compression at each step is lossy. Lossy→lossy→lossy compounds into distortion. The final layer acts on a caricature.

**The trust problem:**

The receiver has three options when reading a summary:

1. **Trust it.** Assume Agent A did good work. (Risk: Agent A made a mistake, or dropped something critical.)
2. **Verify it.** Check claims against source data. (Cost: re-read the source, defeating delegation.)
3. **Ask for more detail.** Request specific claims with citations. (Cost: delay, and Agent A may not have saved the raw data.)

There's no free option. Trust is a risk. Verification undoes the savings. Asking costs time.

**The deeper problem:** The receiver doesn't know what was dropped. Agent A might have decided "glucose patterns vary by day of week" was not relevant to sleep. Agent A was wrong. Sleep Specialist needed exactly that information. But Sleep Specialist never knew to ask for it.

This is why **a verifier agent that only sees the summary is theater.** A second agent cannot verify what both of them are blind to.

**Grounding: making it checkable:**

The highest-leverage move is **grounding**: every claim includes a reference.

Instead of: "Most lunches were carb-heavy"

Write: "24 of 30 days carb-heavy; example: 06-20 (white rice 2 cups, 980 kcal)"

**What changed:**
- Claim now has a pointer (date 06-20)
- Reader can spot-check one example
- Reader can see the ratio (24/30) and judge if it's representative
- Reader can verify without reading all 30 days

**The cost:** Output gets longer. Summary is no longer terse. You trade back some context savings for verifiability.

**Why it works:** Spot-checking is cheap. Auditors don't verify every transaction; they sample. Finding two or three claims with citations lets the reader verify a claim by looking up one entry. That's fast.

**Why receivers can't detect bad summaries:**

A summary can be:
- **Correct** (true and well-selected)
- **Incompletely selected** (true but missing critical patterns)
- **Confidently wrong** (plausible but false, from selective attention)

Receivers can only catch the third if they have source access. All three sound the same from the outside: "I checked the data and found X."

Example: Metabolic agent says "Glucose is normal." Three scenarios:

1. **True and complete:** Glucose is indeed normal, all relevant patterns are captured.
2. **True but incomplete:** Glucose is normal on average, but there's a 2-hour daily lag after lunch that doesn't hit the "abnormal" threshold, and Sleep Specialist needed exactly that timing.
3. **Wrong:** Agent A misread a peak as baseline, or averaged out a pattern.

From Orchestrator's view: all three look identical. Agent A returns "Glucose is normal." Orchestrator has no way to know which is true without checking the source itself.

**The consequence:** You must design for the assumption that some summaries are subtly wrong in ways you won't detect.

**Key design rules:**

1. **Delegate extraction, keep judgment.** Have agents return the *data* (e.g., "glucose readings: [day1: 95→140→95, day2: 92→136→94, ...]") and let the orchestrator judge. You trade context for verifiability. Narrow, mechanical tasks are checkable. Broad judgment tasks are not.

2. **Return references instead of conclusions.** "Here are the 5 relevant meal records (IDs: meal_001, meal_003, meal_005, meal_007, meal_009)" is checkable. "Meals are balanced" is not.

3. **Ground every claim with a citation, ID, or example.** "Normal range for user" should include: "baseline 95, 24-day average 96, this reading 140."

4. **Ask for coverage and gaps.** Require the summary to state: "I found X of Y things you asked for. I could not find [list]. I'm uncertain about [list]." Silence about failure is the failure you cannot see.

5. **Design for spot-checking.** Make it cheap to verify one claim (not all claims). This is what financial auditors do.

*Consolidates: [[Information loss and compression]]*

---

### 18. Task Decomposition and Allocation

You've decided to split work across agents. Now: **which tasks should you split, and where?**

Not every task benefits from splitting. Some tasks are tightly coupled (cutting one in half doubles communication). Some are so small that coordination overhead swallows the work. The question is: how do you know which is which?

**The splittability spectrum:**

**Tasks that split cleanly:**
- Analyze user's glucose data → Extract → Clean → Analyze → Recommend. Each stage takes raw input, produces output, hands off. Later stages don't need to ask earlier ones questions. Coupling is zero.
- Investigate five independent factors (glucose, sleep timing, digestion, activity, medications). Each investigation is parallel, independent, no back-and-forth. Perfect split.

**Tasks that don't split:**
- Two agents writing one essay together. Agent A writes section 1, Agent B writes section 2. But section 2 depends on claims in section 1. If B discovers A was wrong, both must re-work. Constant back-and-forth. Coupling ruins the ratio.
- Debugging a system where the root cause could be in any of three layers. Agent A checks layer 1 and reports "looks fine." Agent B checks layer 2 based on "A said layer 1 is fine." If A was wrong, B's entire investigation was misdirected. High coupling, bad split.

**The test:** Can Agent B do its work *without asking Agent A questions*? If yes, low coupling. If B needs to clarify A's output mid-work, high coupling.

**Granularity: task size:**

There's an optimal task size. Too small and coordination overhead is larger than the work. Too large and you lose parallelism.

**The rule:** As tasks get larger, the coordination ratio improves. Small tasks split worse. The break-even point depends on how much context needs to be sent between agents.

**Coupling ruins the ratio:**

Remember from Phase 1, Section 4.4: "Split when the work is much bigger than the talking."

Coupling *increases the talking*.

Example: Two agents analyze a user's sleep.

**Low coupling:** Agent A: "Extract all sleep records." Agent B: "Classify records by quality." No questions between them. A extracts, B classifies what A produced.

**High coupling:** Agent A: "Analyze sleep timing relative to meals." Agent B: "Analyze sleep quality relative to exercise." But B needs to know: "What time range counts as 'sleep' in your analysis?" Because if A used 10pm-7am and B used 9pm-8am, the comparison is nonsensical. Constant clarification.

With high coupling, the talking grows. The ratio gets worse. At some point, one agent doing it all is faster.

**High coupling costs three things:**
1. **Blocking:** Agent B must stop and ask Agent A for clarification.
2. **Idling:** Agent B waits for A's answer, producing nothing.
3. **Rework:** When A's answer contradicts B's assumptions, B tears down and rebuilds.

Example: Agent A defines "post-meal = 0-3 hours." Agent B was already analyzing assuming 1-2 hours. Now B's work is invalid. B has to stop, wait for A's spec, then re-do the analysis. The time cost (stop + idle + redo) is the "talking overhead" that kills the split ratio.

**How to test if a task is worth splitting:**

**Three questions:**

1. **Is it independent?** Can Agent B do its work without asking Agent A? If no, coupling is high. Mark as "questionable split."

2. **How much context does it need?** Does Agent A need 2,000 tokens of source data? If yes, the context economy helps. If Agent A only needs 100 tokens, splitting saves little.

3. **How many turns will each agent take?** One turn? Splitting costs more than it saves. Three turns? The math improves (context is re-sent three times instead of many).

If answers are: (1) yes, independent, (2) yes, large context, (3) yes, multiple turns → split. Otherwise, question it.

**Allocation: which agent gets which task?**

Once you've split, you need to assign subtasks to agents.

**Three strategies:**

**Static allocation:** Pre-decide which agent handles which task type. Metabolic agent always analyzes glucose. Sleep Specialist always analyzes sleep. Good for specialization and reproducibility, bad for load balancing.

**Dynamic allocation:** Orchestrator looks at incoming tasks and assigns based on current load or capability. "Sleep Specialist is busy, route this one to Activity Agent." Good for load balancing, bad for predictability and reproducibility.

**Skill-based allocation:** Assign to the agent with highest confidence for this specific task. "This meal is complex (mixed cuisines), route to Expert Nutritionist. Simple meal, route to Basic Nutritionist." Good for quality, requires tracking agent capabilities.

For NomNom V1, use static allocation. You know your five specialists and which does what. Load balancing is a Phase 5 problem.

**For NomNom:**

Your "why sleepy after lunch?" splits into five independent investigations:

1. **Metabolic:** Extract glucose readings, find peaks post-lunch, compare to baseline.
2. **Sleep:** Extract sleep records, find when user actually sleeps post-lunch, check for naps.
3. **Nutrition:** Extract meal composition, categorize macros, find patterns.
4. **Activity:** Extract pre-lunch activity, check for energy crashes.
5. **Medications:** Check for post-meal side effects, timing issues.

**Coupling analysis:** Each investigation draws from different data sources. Sleep Specialist doesn't need Metabolic's glucose patterns; Nutrition Specialist doesn't need Sleep Specialist's data. Coupling is zero.

**Granularity:** Each investigation takes 2-3 turns (search, analyze, summarize). Coordination overhead per agent: 30 seconds. Work per agent: 2 minutes. Ratio is good.

**Worth splitting?** Yes. Independent (no back-and-forth), good context economy (each reads their own data domain), multiple turns (parallelism helps).

*Consolidates: [[Task decomposition and allocation - splittability, granularity, coupling]]*

---

### 19. Dependencies and Synchronization

Not all work is independent. Some tasks must wait for others to finish. **The question:** How do you coordinate when dependencies exist? What does that waiting cost?

**The two coordination patterns:**

**Barrier (synchronization point):**

All agents run in parallel. Downstream agent waits until all upstream agents finish, then proceeds with complete data.

Example: Your Synthesizer waits for Metabolic (2s), Sleep (3s), Nutrition (4s), Activity (1s) to finish. Barrier releases at 4 seconds. Synthesizer starts synthesis at t=4.

Pros: Complete information. No partial-data handling.

Cons: **Latency = max(all times).** Fastest agents (Activity: 1s) are done but idle, waiting for slowest (Nutrition: 4s). Wasted time = (4-1) + (4-2) + (4-3) = 6 seconds of idle.

**Streaming (no barrier):**

Downstream agent processes results as they arrive. Starts as soon as first result is available.

Example: Synthesizer reads Activity result at t=1, starts preliminary analysis. Reads Sleep at t=3, refines. Reads Nutrition at t=4, completes.

Pros: Low latency (start at 1 second, not 4). No wasted idle time.

Cons: Partial data. Must handle incomplete picture. Risk: Make a recommendation before Nutrition data arrives, then discover you were missing something critical.

**When barriers are required:**

1. **Aggregation:** Downstream decision needs all inputs. "Should user change sleep schedule?" requires all four specialists' data.
2. **Voting:** All voters must cast before tallying.
3. **Consensus:** Agreement requires hearing from everyone.

**When streaming works:**

1. **Pipeline:** Each stage processes incrementally. Output of stage N feeds into stage N+1, which doesn't need to wait for stage N to finish completely.
2. **Early termination:** Once you have enough data (e.g., "first 3 of 4 specialists agree"), proceed without waiting for the fourth.

**Deadlock: Circular Waiting**

Deadlock occurs when Agent A depends on Agent B AND Agent B depends on Agent A. Neither can proceed.

**Example (high-coupling mistake in NomNom):**

- Metabolic agent needs to know sleep window (from Sleep Specialist) to contextualize glucose peaks
- Sleep agent needs to know glucose peak times (from Metabolic) to judge sleep impact
- A → B and B → A creates a circle
- Both wait. Neither starts. System hangs.

**Why this matters:** Deadlock is not an error you can catch; it's a silent hang. The system stops making progress with no error message.

**How to avoid deadlock:**

1. **Make dependencies acyclic (DAG).** Design so A depends on B, but B doesn't depend on A. No circles allowed.

2. **Set timeouts.** If A is waiting for B and B doesn't respond in T seconds, A proceeds without B or escalates. Breaks the infinite wait.

3. **Use message-passing, not shared locks.** Shared memory (two agents competing for locks) can create deadlock. Message-passing (explicit send/receive) is safer because agents never hold locks.

4. **Establish lock ordering.** If an agent needs multiple locks, always acquire them in the same order (Lock X first, then Lock Y). Prevents circular waiting: A waiting on X while holding Y, B waiting on Y while holding X.

**For NomNom:** Your dependency graph is acyclic:
```
Orchestrator → [4 Specialists] → [BARRIER] → Synthesizer → Orchestrator
```
No circular dependencies. Deadlock is impossible.

**Termination Detection: How Does a System Know It's Done?**

**Simple (centralized authority):**

Orchestrator spawns N specialists with a task_id. Waits for all N to report results with matching task_id. When all N have reported, orchestrator knows the run is complete and returns the final recommendation.

This is straightforward because orchestrator is the single point of authority. It can count: "Expected 4 specialists, received 4 results. Done."

**Hard (distributed, no central authority):**

No orchestrator. Five peer agents, messaging each other. How do they know when the whole system is done working?

The problem: An agent cannot distinguish "system is done" from "I haven't received a message yet because it's still in transit."

One approach: **Quiescence detection.** System is done when:
1. No messages are currently in flight
2. All agents report "idle" (not working on anything)
3. No messages arrive for T seconds

Problems: Choosing T is hard (too short = false positive "we're done" when a slow message is still coming; too long = inefficient waiting). Network delays make this unreliable.

**For NomNom:** Use centralized termination. Orchestrator is the authority. It knows when the system is done because it's waiting for all N specialists to report. Once all N have reported, it returns.

**NomNom's Dependency Graph:**

```
Orchestrator (start)
    |
    +---> Metabolic (glucose) --\
    +---> Sleep (timing)        |
    +---> Nutrition (meal)       +---> [BARRIER: wait for all 4]
    +---> Activity (energy)     |
                                |
                    Synthesizer (combine results)
                                |
                           Orchestrator (return)
```

**Dependencies:**
- Specialists depend on Orchestrator (wait for task assignment)
- Synthesizer depends on all four Specialists (barrier)
- Orchestrator depends on Synthesizer (wait for final result)

**Deadlock analysis:** A → B → C → A would be deadlock. Your graph is: Orch → Spec → Orch. Upstream tells downstream, downstream reports back. No circular dependency. **Acyclic. No deadlock possible.**

**Barrier analysis:** Synthesizer must wait for slowest specialist. If tasks take [1, 2, 3, 4] seconds, Synthesizer starts at t=4. Idle waste = 6 seconds. Acceptable for health recommendations (correctness > latency).

*Consolidates: [[Dependencies and synchronization - barriers, deadlock, termination]]*

---

### 20. Disagreement

What happens when two agents produce contradictory results? The straightforward answer is wrong: **disagreement doesn't always mean someone is wrong.** Often it means the agents answered different questions, or the input was underspecified.

**Example: NomNom investigating sleepiness**

- Metabolic agent: "Glucose peaks are within normal range (140 mg/dL, baseline 110). Not the cause."
- Sleep agent: "Glucose peaks correlate with disrupted sleep (3 disruptions on peak days, 0 on low days). Contributing factor."

**Are they contradictory?** No. Metabolic answered "is glucose abnormal?" Sleep answered "does glucose affect this user's sleep?" Same data. Different questions. Both true.

**Four resolution strategies:**

**1. Authority (Appeal to Role)**

One agent's decision overrides. "Metabolic is the glucose expert. Its answer stands."

Pros: Fast, clear, decisive.

Cons: **Authority only works for facts.** "Glucose peaks to 140" — Metabolic is authoritative. "Is glucose causing sleepiness" — crosses into Sleep Specialist's domain. Authority breaks down. Better to separate facts (both agents report) from inference (Orchestrator decides).

**2. Voting (Majority Rule)**

N agents vote. Majority decides.

Pros: Reduces bias (one wrong agent doesn't swing it). Works at scale.

Cons: Majority can be systematically wrong (all share a blind spot). No explanation (just a count). Assumes all voters equally reliable (they may not be).

**3. Arbitration (Third-Party Judge)**

Bring in a judge to hear both sides and decide.

Pros: Independent perspective. Creates explanation. "Both are right. Glucose is normal range but affects *this user's* sleep."

Cons: **Judge needs raw data.** Metabolic already compressed 3,000 tokens into "normal range." Judge re-reads all 3,000 tokens to verify. This defeats the whole point of compression. Also: judge is another agent (same blind spots).

**4. Re-litigation (Send Back)**

Don't resolve at this level. Send agents back to clarify: "You two disagree. Investigate together. Tell me where the disagreement comes from."

Pros: Forces examining assumptions. Often reveals the real issue.

Cons: Expensive (more turns). May loop forever if agents are fundamentally misaligned.

---

## When Disagreement Is Signal, Not Noise

**The key insight:** Persistent disagreement after clarification is not "who's right?" It's "what's wrong with the question?"

**Three possible root causes:**

1. **Bad data in one agent.** Metabolic has incomplete glucose history (missing 2 days). Based on incomplete data, it concludes "normal." Sleep sees the full picture. Send Metabolic back to get complete data.

2. **Fundamental misconception in one agent.** Metabolic uses baseline 120 (old threshold). Sleep uses baseline 100 (current medical standard). Same data, different interpretations. Align the definition.

3. **Underspecified question.** "Is glucose the cause of sleepiness?" could mean:
   - Does glucose *affect* this user's sleep? (yes, but weak)
   - Is it the *primary* cause? (no, sleep timing stronger)
   - Should we address glucose first? (maybe, depends on user priorities)

   Agents answered different versions. Clarify which version you're asking.

**When persistent disagreement appears:**

Stop debating. Fix the input:
- Get better data
- Align definitions
- Restate the question clearly
- Or escalate to a human (this is what humans are good at)

**Disagreement is information.** Use it to improve how you ask the question, not to pick a winner in a debate neither should have had.

---

## Design to Prevent Disagreement: Separate Facts from Inference

**Mistake:** Ask each specialist for conclusions. "Metabolic: is glucose the cause? Sleep: is glucose the cause?" Guaranteed disagreement zone.

**Fix:** Ask specialists for facts. Let Orchestrator infer.

**For each specialist:**

- **Facts tier:** "Glucose peaks to 140. Baseline for this user is 110. 7-day average 112. Peaks occur 60 minutes post-meal. Return to baseline within 2-3 hours."
- **Inference tier:** (Don't ask. Specialist reports facts only.)

**For Orchestrator:**

- **Aggregation:** Read facts from all four specialists.
- **Inference:** "Glucose is elevated but within normal population range. However, peaks coincide with user's documented sleep disruptions 3 days per week. Likely contributing factor. Not primary, but worth addressing."

This design prevents disagreement because specialists aren't asked to judge. They're asked to observe. Orchestrator is the sole judge.

**For NomNom V1:**

- Metabolic: "Report glucose observations. Don't judge cause."
- Sleep: "Report sleep observations. Don't judge cause."
- Activity: "Report activity observations. Don't judge cause."
- Nutrition: "Report meal composition. Don't judge impact."
- Orchestrator: "Read all observations. Infer the pattern."

No specialist is asked to cross domains. No disagreement. Clear division of labor.

---

## When Disagreement Is the Goal

There is one case where you *want* disagreement: high-stakes recommendations where you need confidence.

Example: "Should user stop eating carbs at lunch?"

Response: Ask Metabolic to analyze pros/cons. Ask Nutrition to analyze pros/cons. Ask Sleep to analyze pros/cons. If they all agree, confidence is high. If they disagree, you have a complex tradeoff worth exploring.

But this is *intentional* disagreement (debate), not accidental disagreement (miscommunication).

For NomNom V1, you're not at this complexity. Separate facts from inference. Let Orchestrator decide.

*Consolidates: [[Disagreement - resolution strategies, when conflict signals a problem]]*

