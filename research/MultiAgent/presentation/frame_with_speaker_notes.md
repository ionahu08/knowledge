# **NomNom Development: LLM Harnessing Techniques & Multi-Agent Systems**
# **Full Presentation with Speaker Notes**

**Usage:** This file contains slide content (marked with `[SLIDE]`) and speaker notes (marked with `[SPEAKER NOTES]`). When importing to Claude AI for slide generation, Claude will extract `[SLIDE]` blocks for the visual presentation and use `[SPEAKER NOTES]` for delivery guidance.

**Full Script:** See `full_script.md` for the complete practice/rehearsal script organized by slide markers.

---

## **Section I: Opening (2 min)**

### **[SLIDE 1] Title Slide** — CONFIRMED 2026-08-18

```
[UCLA Biostat theme: dark UCLA blue background, gold accents,
 Fielding School of Public Health / Dept of Biostatistics branding top-left]

NomNom Development
LLM Harnessing Techniques & Multi-Agent Systems
An LLM-powered food tracking, nutrition analysis & food recommendation app

[White presenter card]
Yiyao Hu
- Biostat MPH, UCLA (2020-2022)
- Senior Statistical Programmer, Arrowhead Pharmaceuticals (2022-2026)
- Anthropic Certified Claude Architect (2026)
- MLE / AI Engineer (in transition, 2026-)

[Right panel: NomNom app icon + gold wordmark]
[Footer: August 2026]
[TODO: swap text branding for official FSPH logo image when available]
```

---

**[SPEAKER NOTES]**

A: TITLE SLIDE - Personal Background & Career Journey
- Thank Dr. Zhou, express honor to be here
- Introduce: Yiyao Hu, Biostat MPH UCLA (2020-2022)
- Arrowhead Pharma: Senior Statistical Programmer (2022-2026)
- 2023: Wanted more challenge → exploring ML projects (sales prediction, fraud detection, recommendation systems)
- Jan/Feb 2026: LLM learning + formal training (CCAF, Claude Architect cert)
- June 2026: Built NomNom (LLM-powered app)
- March 2026: Left Arrowhead (family + intentional transition to MLE/AI field)
- 2-year transition plan ahead

---

### **[SLIDE 2] Today's Focus & Roadmap** — CONFIRMED 2026-08-18

```
MAIN FOCUS (left column, two numbered cards):
1. Why LLM harnessing matters
   The critical 2026 skill across research, industry, and daily practice
2. How to build with it
   Multi-agent systems: orchestrate specialized agents instead of one
   big model. NomNom is the running example
[NomNom icon bottom-left: "NomNom = our worked example throughout"]

ROADMAP · 30-35 MIN (right column, one row per section w/ time):
I.   Opening ....................................... 2 min
II.  Why This Matters: LLM Harnessing .............. 10-11 min
III. Case Study: NomNom (Big Picture) .............. 6-7 min
IV.  Technical Implementation: Reliable
     Multi-Agent Systems  [HIGHLIGHTED dark+gold] ... 13-16 min
V.   Production Reality: Challenges & Next Steps ... 4-5 min
VI.  Key Takeaways ................................. 1 min
VII. Q&A ........................................... 2-3 min
```

---

**[SPEAKER NOTES]**

- Emphasize why it matters + applications (why LLM harnessing is critical in 2026)
- Walk through each section: Why → Example → How → Reality → Takeaways → Q&A
- Bridge: "Let's start with Section II: why this matters."

---

## **Section II: Why This Matters: LLM Harnessing Across Research, Industry & Practice (10-11 min)**

### **[SLIDE 3] DIVIDER: Roadmap (II highlighted)** — CONFIRMED 2026-08-18

```
Replay of Slide 2 (Today's Focus & Roadmap), identical layout.
Section II row highlighted (dark blue + gold): Why This Matters: LLM Harnessing
Banner title: "Where We Are"
```

**[SPEAKER NOTES]**

- Signpost only, 5-10 seconds: "We are here: Section II." Then advance.

---


### **[SLIDE 4] Why LLM Harnessing Matters - The Gap & Where It Applies** — CONFIRMED 2026-08-18

```
INTERACTIVE OPENING (gold strip across top, pause for 2-3 responses):
ASK THE ROOM: "Think about your last coding session or research task.
Did you use AI? ChatGPT, Copilot, Cursor, Claude: what for?"

================================================================================

LEFT COLUMN: THE GAP

WHERE YOU ARE NOW:
- Single model as a tool: ChatGPT, Copilot, Cursor
- Ask a question, get an answer, done
- Works for personal, small-scale use

WHERE INDUSTRY IS:
- Multi-agent systems
- Specialized agents running in parallel, orchestrated workflows
- Why: reliability, scale, real users

THE GAP (dark callout):
"AI as a tool for me" vs. "AI as a system for users"

================================================================================

CENTER COLUMN: JOB MARKET

[STATIC IMAGE: ai-jobs-chart.png — replaced the native chart 2026-08-19
because native pptxgenjs charts failed to render in some PowerPoint viewers]
US job postings mentioning AI (%), Aug 2025 - Jul 2026
3.23% (Aug 2025) -> 6.28% (Jul 31, 2026)
Source caption baked into the image: Indeed Hiring Lab AI Tracker (CC BY 4.0)
Data: github.com/hiring-lab/ai-tracker

GOLD CALLOUT:
3.2% -> 6.3%
AI mentions in US postings nearly doubled in 12 months
Skill gap = market opportunity

(Salary-premium chart: REMOVED per 2026-08-18 review)

================================================================================

RIGHT COLUMN: THREE CONCRETE EXAMPLES (vertical agent lists)

1. BIOSTAT RESEARCH: literature review
   Agent 1     Search & retrieve papers
   Agent 2     Extract methods & statistical tests
   Agent 3     Extract results & contradictions
   Agent 4     Flag limitations
   Synthesizer Integrate all findings into summary
   Hours (parallel) vs. weeks (manual reading)

2. CODE REVIEW: industry pipeline
   Agent 1     Logic agent: is it correct?
   Agent 2     Implementation agent: will it crash?
   Agent 3     Style agent: conventions & readability
   30s (parallel) vs. 90s (sequential)

3. JOB SEARCH: workflow automation
   Agent 1     Fetch & parse job posting
   Agent 2     Evaluate fit against profile
   Agent 3     Draft tailored CV
   Agent 4     Research company (LinkedIn, web)
   Agent 5     Reviewer: critique drafts, find gaps
   Agent 6     Compile PDFs & ATS-verify
   Real case: 69 apps, 20 first interviews, 1 offer (5.5 months)
```

---

**[SPEAKER NOTES]**

- **Interactive opening:** Ask how they use AI now. Listen to 2-3 responses. Establishes current pattern (tools as Q&A, small scale).
- **The Gap:** You use single models for personal tasks. Industry builds agent systems. This workshop shows why and how.
- **Job Market:** Share of US postings mentioning AI nearly doubled in 12 months: 3.2% -> 6.3% (Indeed Hiring Lab AI Tracker, Aug 2025 - Jul 2026). Overall hiring flat; growth concentrates in AI skills.
- **Caution if challenged:** Indeed (Jul 2026) shows SWE postings rebounding, driven by senior + AI-titled roles. Safer framing: "even within SWE, growth concentrates in AI-skilled senior roles" rather than "SWE is flat."
- **Three Examples:** Biostat (4 agents, parallel, hours vs weeks). Code review (3 lenses, parallel, 30s vs 90s). Job search (real-world case: 69 applications, 1 hire, 5.5 months).
- **Takeaway:** Independent work parallelizes. Specialist agents outperform generalists. Systems think beats tool thinking.

---

### **[SLIDE 5] Key AI-Engineer Skills for Your Resume & Learning Sources** — CONFIRMED 2026-08-18

```
LEFT COLUMN: KEY SKILLS ON HIRING RUBRICS
(caveat, italic: "ATS-screening keywords. Representative, not a complete list.")

Vertical bullet list:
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

JD REFERENCE PANEL (bottom-left, pale blue, cited excerpt):
Real pharma JD: Pfizer "AI Data Engineer: LLMs / Agentic Systems" (Cambridge, MA)
Asks for: RAG systems, agentic LLM architectures, prompt engineering, Claude,
vector databases, AWS production deployment
Source: Pfizer careers, job #4952924
[Optional: replace panel with a real screenshot from a live mirror
 (BuiltIn Boston / ZipRecruiter) — original posting being delisted]

================================================================================

RIGHT COLUMN: LEARNING SOURCES

[SCREENSHOT 1: Anthropic courses list — anthropic-courses.png]
Caption: Anthropic courses

[SCREENSHOT 2: Claude Certified Architect - Foundations card — claude-architect-cert.png]
Caption: Claude Certified Architect: Foundations

GOLD EMPHASIS CARD:
The certificate is not the purpose.
Systematic learning of LLM harnessing is.
Structured curriculum > scattered tutorials: one complete framework, hands-on.

LINK CARD: All free at anthropic.skilljar.com (live hyperlink in deck)

REMOVED per 2026-08-18 review: chip grid, yellow "learning roadmap" banner,
dark-blue "why these / prompt engineering is commodity" box
```

---

**[SPEAKER NOTES]**

- **Landscape view:** These 12 are ATS-screening keywords from AI-engineer postings. Representative, NOT exhaustive.
- **Pharma anchor:** Pfizer "AI Data Engineer: LLMs/Agentic Systems" JD asks for RAG, agentic architectures, prompt engineering, Claude, vector DBs — same keywords, in this audience's industry.
- **Learning sources:** Anthropic courses + Claude Certified Architect path, all free at anthropic.skilljar.com.
- **Key message:** The certificate is a by-product. The value is learning LLM harnessing systematically, in one complete framework, hands-on.
- **Bridge:** "Enough landscape. Let me show you what these skills look like in a real build: NomNom."

---

## **Section III: Case Study: NomNom - Big Picture Overview (6-7 min)**

### **[SLIDE 6] DIVIDER: Roadmap (III highlighted)** — CONFIRMED 2026-08-18

```
Replay of Slide 2 (Today's Focus & Roadmap), identical layout.
Section III row highlighted (dark blue + gold): Case Study: NomNom (Big Picture)
Banner title: "Where We Are"
```

**[SPEAKER NOTES]**

- Signpost only, 5-10 seconds: "We are here: Section III." Then advance.

---


### **[SLIDE 7] NomNom: Three Key Features** — CONFIRMED 2026-08-18

```
One horizontal row, three feature groups (title + one-line description on top,
upright phone screenshots below). Colors: light blue / dark blue / light blue.

1. LOG FOOD (light card, 2 screens: NomNom02 + NomNom03)
   Photo, then recognition, then nutrition breakdown, auto-logged

2. WEEKLY / MONTHLY / 6M RECAP (dark card, 2 screens: NomNom06 + NomNom07)
   Trends over time: what went well + areas to improve
   (Insight tab: W/M/6M toggle, narrative insights, per-macro trend lines vs targets)

3. HEALTH CHATBOT (light card, 1 screen: NomNom08)
   Ask anything: multi-specialist investigation, one answer

NOTE: "Rating & Recommendation" removed as a standalone feature (2026-08-18);
personalization now covered on SLIDE 8, caching/parallel techniques on SLIDE 10.
```

---

**[SPEAKER NOTES]**

- **Personal hook (opening):** a year ago: "why do I feel sleepy after lunch?" Five interacting factors; one model reasoning across all of them failed; architecture matters more than the model.
- **F1 Log Food:** walk both screens: camera ("feed me a photo"), then recognition + nutrition + the cat's commentary.
- **F2 Recap:** Insight tab: narrative wins/improvements + calories/protein/carbs trend lines against targets.
- **F3 Chatbot:** the investigation feature; where the sleepy-after-lunch question gets answered.
- **Bridge:** "Two more screens, then the patterns behind all of this."

---

### **[SLIDE 8] Inside the App: Diary & Personalization** — CONFIRMED 2026-08-18

```
Three phone screenshots + right rail:

[NomNom04] Food Diary: calendar view, one photo per logged day
[NomNom05] Daily view: calorie ring, macro targets, entry history
[NomNom09] Health profile: goal, biometrics, allergies, medical conditions

RIGHT RAIL:
- Personalization layer card: goal, age, height & weight, allergies, and medical
  conditions feed every rating, recommendation, and coach answer.
  "Same question, different user: different answer."
- Gold card: "Every screen you just saw is powered by a different
  orchestration pattern."
```

---

**[SPEAKER NOTES]**

- Diary calendar: streaks at a glance; daily view: ring + macro bars vs targets.
- Profile: goal, biometrics, allergies (peanuts, milk tea), medical conditions: what makes ratings and coaching personal.
- Bridge: "Now the engineering: what patterns power these features?"

---

### **[SLIDE 9] One Toolkit, Three Orchestration Patterns** — CONFIRMED 2026-08-18

```
TABLE (feature | pattern | subagents):
1. Log Food                    Sequential Pipeline     Recognition > Web Search > Nutrition
2. Recap (weekly/monthly/6M)   Aggregation Pipeline    History > Aggregation > Trend > Visualization
3. Health Chatbot              Routing w/ Specialists  Classification > [Specialists in parallel] > Synthesizer

SHARED SUBAGENTS matrix (dot = used):
                    F1  F2  F3
Food Recognition    o       o
Web Search          o       o
History Search          o   o
Profile                     o
Synthesizer                 o

GOLD CARD: Same toolkit, different orchestration.
5 reusable subagents, 3 patterns: the pattern choice, not the agents,
is the design decision.
```

---

**[SPEAKER NOTES]**

- Walk the table top-down: each feature maps to a different orchestration pattern.
- Matrix: the SAME 5 subagents are reused; Recognition & Web Search serve both Log Food and Chatbot.
- Key insight: the design decision is the orchestration pattern, not the agents.
- Bridge: "Words are abstract. Let me draw all three patterns."

---

### **[SLIDE 10] The Three Patterns, Visualized** — CONFIRMED 2026-08-18

```
QUADRANTS (flow diagrams with arrows):

1. Sequential Pipeline (Log Food):
   [Recognition] -> [Web Search] -> [Nutrition]
   Caption: each step needs the previous step's output

2. Aggregation Pipeline (Recap):
   [History] -> [Aggregation] -> [Trend] -> [Viz]
   Caption: many records in, one summary out

3. Routing with Specialists (Health Chatbot):
   [Classification] -> fan-out to [Metabolic][Sleep][Nutrition][Activity]
   in parallel -> [Synthesizer]

4. CROSS-CUTTING TECHNIQUES (dark card, replaces removed Cached+Parallel pattern):
   - Caching: recognition & nutrition computed once at log time, reused everywhere
   - Parallelism: independent work runs concurrently; latency drops, quality holds
   - These apply inside every pattern, not just one
```

---

**[SPEAKER NOTES]**

- Walk 1-3: sequential, aggregation, routing. Pattern 3 is the flagship: the sleepy-after-lunch investigation; the specialist fan-out IS the multi-factor problem.
- Cross-cutting card: caching and parallelism are techniques used INSIDE the patterns; details in Section IV.
- Bridge: "That's WHAT NomNom does. Section IV: HOW to build it reliably."

---

## **Section IV: Technical Implementation: Building Reliable Multi-Agent Systems (13-17.5 min)**

### **[SLIDE 11] DIVIDER: Roadmap (IV highlighted)** — CONFIRMED 2026-08-18 — CONFIRMED 2026-08-18

```
Replay of Slide 2 (Today's Focus & Roadmap), identical layout.
Section IV row highlighted (dark blue + gold): Technical Implementation: Reliable Multi-Agent Systems
Banner title: "Where We Are"
```

**[SPEAKER NOTES]**

- Signpost only, 5-10 seconds: "We are here: Section IV." Then advance.

---


### **[SLIDE 12] Section IV Roadmap: Building Reliable Multi-Agent Systems** — CONFIRMED 2026-08-18

```
A -> B -> C -> D -> E path (lettered circles + arrows on top, part cards below;
B and D tinted deeper = the heavyweight parts). Time chip on each card.

PART A: FOUNDATION (2 min)
- What is an agent?
- Five limits of a single agent
- When to split: the decision rule

PART B: DESIGN SPACE (4-5 min)
- Three orthogonal dimensions
- NomNom's architecture choices
- Orchestrator-Workers pattern

PART C: BUILDING BLOCKS (2 min)
- 5 message types: the communication contract
- Schema enforcement: why it matters

PART D: MAKING IT RELIABLE (3-4 min)
- Failure modes: cascading, amplification, decay
- Safety bounds: tokens, calls, timeout, depth
- Observability: trace, attribution, replay

PART E: REAL IMPLEMENTATION (2-2.5 min)
- System architecture: iOS > Backend > DB
- Dev workflow: CLAUDE.md, iterations, BUGLOG

Bottom line: 17 slides ahead | 13.5-17.5 min | then production reality,
takeaways & Q&A   (corrected from stale "16 slides")
```

---

**[SPEAKER NOTES]**

- Five parts A-E; point at the time chips: B (design space) and D (reliability) are the meat, A/C/E are fast.
- Set expectations: this is the how-to core; every concept lands on NomNom.
- Bridge: "Part A. First: what exactly is an agent?"

---

### **[SLIDE 13] What is an Agent?** — CONFIRMED 2026-08-18

```
TWO PANELS:

LEFT: LLM: a stateless function
[text in] -> [LLM] -> [text out]
- No memory between calls
- Each invocation starts completely fresh
- By call 2, it has forgotten call 1
Code chip: claude.messages.create(...)
Caption: one call = one function evaluation, nothing more

RIGHT: AGENT: LLM + harness (loop + memory + tools)
Loop diagram: [Call LLM] -> [Execute tool call] -> [Append to memory] -> back
Exit arrow: [Call LLM] -> [final answer] (gold) when model stops asking for tools
MEMORY: the growing context list (every turn appends)
TOOLS: executable actions (search, database, code)
Caption: the harness is ordinary code; the LLM is the only intelligent part

GOLD STRIP: A metabolic specialist running 10 turns = ONE agent (one context,
one loop) making 10 LLM calls. Not 10 agents.
```

---

**[SPEAKER NOTES]**

- Left: LLM is a stateless function; forgets call 1 by call 2.
- Right: walk the loop: call LLM, execute requested tool, append result to memory, repeat; no more tool requests = final answer.
- Emphasize: harness is ordinary code; the LLM is the only intelligent part.
- Gold strip: 10 turns = one agent x 10 calls, not 10 agents (this definition matters for counting agents later).
- Bridge: "So why not just one big agent? Five reasons."

---

### **[SLIDE 14] Why Not One Big Agent? Five Limits** — CONFIRMED 2026-08-18

```
Five numbered rows (limit + one-line problem left, NomNom example right):

1. Bounded memory: the context window fills up
   6 months of glucose + sleep + meal logs won't fit: truncate (lose data)
   or split calls (lose money & time)

2. Attention dilution: jack of all trades, master of none
   One model doing glucose + sleep + nutrition + activity is mediocre at
   all four; a specialist is excellent at one

3. Latency: sequential work is slow
   Glucose 20s + sleep 15s + nutrition 20s = 55s in a row; parallel = wait
   only for the slowest (~20s)

4. Single identity: one instance can't parallelize
   One context can't analyze glucose AND sleep at the same time; parallel
   work needs separate agents

5. Privilege coupling: all-or-nothing access
   One agent holding health + payment + history data: one compromise loses
   everything; give each agent only what it needs

GOLD STRIP: Every limit points the same direction: split the work.
But splitting has a cost. When is it worth it?
```

---

**[SPEAKER NOTES]**

- Walk rows 1-5 with the NomNom examples.
- Rows 3+4 are a linked pair: latency is WHY you want parallel; single identity is WHY parallel needs multiple agents. Say them in one breath.
- Gold strip sets up the decision rule.
- Bridge: "So when do you split? There's a one-line decision rule."

---

### **[SLIDE 15] The Decision Rule: When to Split** — CONFIRMED 2026-08-18

```
FORMULA BANNER (dark, gold ">>"):
Split when  ( benefit of parallelism )  >>  ( communication cost )

TWO VERDICT CARDS with duration bars drawn to a COMMON SCALE:

NomNom: 4 specialists on one investigation
  Sequential ██████████████ 60s
  Parallel   ███████ 30s
  Benefit: 2x speedup (save 30s on every question)
  Cost: light orchestration overhead
  VERDICT (gold): SPLIT. Clear win.

Small task: 2 agents on a homework problem
  Sequential ████████ 32s
  Parallel   ███████▌ 30s        (bars nearly equal = the point)
  Benefit: 1.07x speedup (save 2 seconds)
  Cost: real coordination complexity
  VERDICT (gray): DON'T SPLIT. Not worth it.

BOTTOM LINE: Don't split just because you can. Split when the math says so.
```

---

**[SPEAKER NOTES]**

- One-line rule: split when benefit far exceeds communication cost.
- The bars carry the argument: halved bar = split; near-equal bars = don't.
- Anti-hype note: multi-agent is not automatically better; the rule cuts both ways.
- Bridge: "You've decided to split. Now: HOW? Three design dimensions."

---

### **[SLIDE 16] The Design Space: Three Orthogonal Dimensions** — CONFIRMED 2026-08-18

```
Framing line: "Three independent axes. Every multi-agent system is a point in
this space: you mix and match, and every choice is a tradeoff."

THREE COLUMNS (option cards; D1 & D2 cards carry MINI TOPOLOGY GLYPHS:
node-graphs with gold-ringed hub for the decider; D3 = property pairs, text):

DIMENSION 1: CONTROL (how work gets decided)
- Centralized [glyph: hub + 3 kids] one coordinator: simple, auditable;
  bottleneck at scale  << NomNom's pick (gold border + chip)
- Hierarchical [glyph: 3-level tree] team leads: scales further, more complex
- Decentralized [glyph: triangle mesh] peers negotiate: flexible, hard to debug

DIMENSION 2: COMMUNICATION (how agents talk)
- Star [glyph: hub + 4 spokes] n links, linear scaling; all traffic through
  hub  << NomNom's pick
- Tree [glyph: layered] messages flow through levels
- Mesh [glyph: complete graph] max parallelism, n2 links to manage

DIMENSION 3: AGENT PROPERTIES (what each agent is)
- Ephemeral vs. Persistent: fresh start vs. cross-run memory  << NomNom: Ephemeral
- Specialized vs. Generalist: expert vs. jack-of-all-trades   << NomNom: Specialized
- Stateless vs. Stateful: no internal state vs. accumulating  << NomNom: Stateless

DARK STRIP: NomNom = Centralized + Star + Ephemeral / Specialized / Stateless.
The next slides justify each choice.
```

---

**[SPEAKER NOTES]**

- Three INDEPENDENT dimensions; mix and match. Every option is a tradeoff, not a wrong answer.
- The glyphs carry the shapes: centralized vs. mesh visible from the back row.
- Gold borders/chips = NomNom's position. Don't justify yet: next slides.
- Bridge: "Axis 1 first: why centralized?"

---

### **[SLIDE 17] Axis 1 (Control): Why Centralized?** — CONFIRMED 2026-08-18 (merged from old 17+18)

```
TRADEOFF TABLE (rows anchored by topology glyphs; Centralized row gold-bordered):

              SCALING LIMIT              DEBUGGABILITY              FAILURE BEHAVIOR
Centralized   Bottlenecks ~50 agents;    Every decision flows       No deadlock possible;
(1 coord.)    fine beyond NomNom's 4-5   through one auditable pt   one place to fail & fix
Hierarchical  Scales past 50+ via        Harder: decisions split    Coordination failures
(team leads)  layers                     across levels              between layers
Decentralized n2 links; coordination     Hardest: no single         Deadlock & circular
(peer-2-peer) cost explodes              vantage point              waiting become possible

VERDICT PANEL (dark): NomNom's choice: Centralized. One Orchestrator decides
everything; all decisions flow through one point. With 4-5 specialists we are
nowhere near the bottleneck; V1 priorities are simplicity, auditability, no
hidden failures.

GOLD CARD: When to switch? At ~50+ agents, move to Hierarchical.
"Architecture is a decision you revisit, not a tattoo."
```

---

**[SPEAKER NOTES]**

- Walk the table row by row: scaling, debuggability, failure behavior.
- Centralized bottleneck is real but at ~50 agents; NomNom has 4-5. Auditability + no deadlock win V1.
- Hierarchical = the future option; Decentralized = n-squared overkill here.
- Gold card: revisit at scale; architecture is a decision you revisit, not a tattoo.
- Bridge: "Axis 2: who talks to whom? Why star?"

---

### **[SLIDE 18] Axis 2 (Communication): Why Star?** — CONFIRMED 2026-08-18 (same merged table shape as slide 17)

```
TRADEOFF TABLE (rows anchored by glyphs; Star row gold-bordered):

         LINKS & SCALING            LOGGING & AUDIT            PARALLELISM & HUB LOAD
Star     n-1 paths: linear          Every message passes the   Workers run in parallel;
(hub-    (5 agents = 4 links)       hub: one complete audit    hub serializes coordination
spoke)                              log                        (load grows with n)
Tree     n-1 links in levels        Logs split across levels:  Parallel within a branch;
(layer)                             multi-hop tracing          cross-branch hops layers
Mesh     n(n-1)/2 links: quadratic  No central log:            Max parallelism & direct
(full)   (10 agents = 45 links)     reconstruct from n views   peer talk, at cost of chaos

VERDICT (dark): NomNom's choice: Star. All messages through the Orchestrator:
4 links to reason about; every exchange in one audit log. Natural consequence
of Centralized control: the decider is also the switchboard.

GOLD CARD: Communication follows control. Move to Hierarchical control later
and Star naturally becomes Tree. Mesh only when peers must talk directly.
```

---

**[SPEAKER NOTES]**

- Give the numbers out loud: 5 agents = 4 links; 10 agents in mesh = 45.
- Verdict: the decider is also the switchboard.
- Gold card = the honest footnote to "orthogonal": axes are independent in principle, correlated in good designs.
- Bridge: "Axis 3: what is each agent? Ephemeral, specialized, stateless: why."

---

### **[SLIDE 19] Axis 3 (Agent Properties): Ephemeral, Specialized, Stateless** — CONFIRMED 2026-08-18

```
THREE VERSUS-ROWS (left = NomNom's pick, gold border; "vs" badge; right =
alternative with fair merit + cost):

Ephemeral (why: V1 simplicity)
- Fresh specialists spun up per investigation; return results and disappear
- No memory management to build, debug, or invalidate
  vs. Persistent: learning & personal adaptation; requires memory management
  and staleness handling: a V2 feature, not a V1 requirement

Specialized (why: quality)
- Each agent owns one domain: Metabolic only knows glucose, Sleep only sleep
- Deep prompts and focused tools instead of broad mediocrity
  vs. Generalist: one prompt covers everything: flexible, but mediocre at
  each domain. Attention dilution (limit #2) by choice.

Stateless (why: predictability + reproducibility)
- No internal state between investigations: every run starts from same point
- Same inputs, same behavior: debugging and evaluation stay clean
  vs. Stateful: accumulated internal state: powerful, but every run depends
  on hidden history; bugs stop being reproducible

DARK STRIP: Ephemeral + Specialized + Stateless = agents you can reason
about: fresh, expert, reproducible. Persistence and learning are V2
features, not V1 requirements.
```

---

**[SPEAKER NOTES]**

- Three pairs; left side = the pick each time.
- Stateless, for this audience: same instinct as fixing your random seed: reproducibility.
- Generalist framed as attention dilution BY CHOICE (callback to limit #2).
- Dark strip: ship simple first; persistence is V2.
- Bridge: "Put the three axes together and you get named patterns you'll see in the wild."

---

### **[SLIDE 20] Named Patterns: Where the Axes Lead** — CONFIRMED 2026-08-18

```
DERIVATION STRIP (top):
[Centralized] [+ Star] [+ Ephemeral/Specialized/Stateless]  ->  [ORCHESTRATOR-WORKERS] (gold pill)

LEFT (gold-bordered): Orchestrator-Workers (NomNom's investigation engine)
Diagram: Orchestrator -> fan-out arrows -> [Metabolic][Sleep][Nutrition][Activity]
-> converge -> Gather & synthesize
Steps: 1 fan out independent tasks  2 workers run in parallel  3 gather results
Caption: "The chatbot's deep investigations run THIS pattern; the router
(right) is only its front door." (Router = triage for simple queries;
investigations escalate to Orchestrator-Workers.)

RIGHT (2x2 mini pattern cards, each with micro-diagram):
- Generator-Critic: generate <-> critique loop; iterate when uncertain
  [tag: useful for recommendations]
- Pipeline: A -> B -> C sequential stages  [gold tag: NomNom: Log Food]
- Router: Classify -> dispatch to one spec  [gold tag: NomNom: chatbot triage]
- Debate: View A + View B -> Judge          [tag: useful at scale]

DARK STRIP: Patterns are not vocabulary to memorize. They are points in the
design space you now know how to navigate.
```

---

**[SPEAKER NOTES]**

- Derivation strip: the three axis choices ARE Orchestrator-Workers: derived, not memorized.
- Right cards: Pipeline ran Log Food. Router = the chatbot's FRONT DOOR (simple query -> one specialist); deep investigations escalate to Orchestrator-Workers (left). If asked: Section III's "routing with specialists" = router triage + O-W fan-out, described at feature level.
- Generator-Critic: iterate when uncertain. Debate: at scale.
- Bridge: "Let's zoom into OUR pattern: the full flow for one real investigation."

---

### **[SLIDE 21] Orchestrator-Workers: One Real Investigation** — CONFIRMED 2026-08-18

```
NUMBERED FLOW (gold step dots 1-5):

1 USER ASKS (dark card): "Why am I sleepy after lunch?"
      -> 2 ORCHESTRATOR PARSES & PLANS: "I need glucose, sleep, nutrition,
           and activity analysis"
      -> 3 FOUR SPECIALIST CARDS in parallel (blue headers, findings quoted):
           Metabolic:  "Glucose spikes to 140 mg/dL on high-carb days"
           Sleep:      "Sleep quality dips ~2 hours post-lunch"
           Nutrition:  "Recent meals are carb-heavy"
           Activity:   "Only light exercise pre-lunch"
      -> 4 GATHER & SYNTHESIZE  [dashed gold chip: optional Generator-Critic
           loop if uncertain]
      -> 5 ANSWER: "You're sleepy because meal digestion overlaps your natural
           circadian dip. Try eating 30 minutes earlier, or have your coffee
           with lunch instead of after."

GOLD TIMING CHIP: 30s parallel (vs. 60s sequential)
```

---

**[SPEAKER NOTES]**

- Walk steps 1-5 slowly; READ the four findings aloud: the concreteness sells the pattern.
- Findings are per-domain and independent: that is why parallel works.
- The answer combines all four domains: no single specialist could have written it.
- Timing chip = the slide-15 decision-rule math, realized.
- Bridge: "For this to work, agents must talk in a contract. Part C: the message types."

---

### **[SLIDE 22] The Communication Contract: 5 Message Types** — CONFIRMED 2026-08-18

```
LEFT: five type rows (colored chip + direction in monospace + REAL example):
TASK     Orch > Spec  "Analyze glucose for the last 7 days, post-lunch
                       patterns. Budget: 8k tokens."
RESULT   Spec > Orch  "Glucose peaks at 140 mg/dL, 30-60 min after
                       high-carb lunches."
QUESTION Spec > Orch  "Can I access meal logs, filtered to lunch only?"
STATUS   Spec > Orch  "Turn 3 of 5. Tokens used: 4,521. ETA ~5s."
ERROR    Spec > Orch  "Failed: glucose data covers only 3 of 7 days
                       (gap 06-18 to 06-20)."   << gold-bordered row

GOLD SEGUE CARD: Type 5 is the one that saves you. Most multi-agent
failures are silent unless you force explicit status.

RIGHT: SCHEMA ENFORCEMENT, IN CODE (dark code card; replaced Anthropic
wire diagram 2026-08-19):
# 1. Define the Result message type as a "tool"
tools = [{ "name": "submit_result",
  "description": "Submit your final analysis result",
  "input_schema": { "type": "object", "properties": {
    "finding": string, "confidence": number 0-1,
    "tokens_used": integer, "data_coverage": string },
    "required": ["finding", "confidence"] } }]
# 2. Force the model to call it (the key move)     << gold line
response = client.messages.create(model="claude-sonnet-4-6",
  tools=tools,
  tool_choice={"type": "tool", "name": "submit_result"},  # <- forced
  messages=[...])
# 3. Extract structured data from the tool call
result = response.content[0].input  # valid JSON, schema-guaranteed

CALLOUT CARD: The model has no other option. tool_choice forces the
Result schema: no "here are my findings" five ways, no silent failures,
harness routes on the type field.
```

---

**[SPEAKER NOTES]**

- Walk the 5 types with the real examples; only TASK flows down.
- ERROR row gold on purpose: the segue into Part D.
- Code, three beats: Result type defined AS a tool; tool_choice forces the call (gold line: no other option); .input is already schema-valid JSON. Note required vs optional: finding+confidence required; data_coverage optional (the ERROR example's field).
- Bridge: "So what actually goes wrong? Part D: failure modes."

---

### **[SLIDE 23] What Can Go Wrong? Three Failure Modes** — CONFIRMED 2026-08-18

```
THREE STORY-COLUMNS (numbered, step chains + PREVENT footers):

1 CASCADING FAILURE: a silent failure propagates as fact
  Metabolic times out, returns {status:"complete", glucose:"unavailable"}
  -> Sleep trusts it -> Synthesizer: "glucose isn't a factor"
  -> Reality: the network failed; the data exists
  PREVENT: explicit status field; downstream checks status BEFORE content

2 ERROR AMPLIFICATION: each summary layer is lossy; losses compound
  Raw [95,110,140,135,108,140,98] -> "Average 110. Range 95-140."
  -> "Glucose normal." -> "Not a concern."  Lost: the 140 peaks (the story)
  PREVENT: citations: numbers, dates, patterns travel with every claim

3 SPECIFICATION DECAY: the task drifts as it passes down
  "Why sleepy after lunch?" -> "glucose vs. afternoon sleep" ->
  "check glucose levels" -> "extract readings" (nights included)
  PREVENT: pass the ORIGINAL question down with every delegation

DARK STRIP: information loss + silence = disaster. In code, a failure
throws. In agents, a failed query reads exactly like "we checked,
there's no data."
```

---

**[SPEAKER NOTES]**

- Cascading 90s / Amplification 60s / Decay 45s: walk each chain, then its PREVENT.
- Punchlines: "in code failures throw; in agents they're silent"; "the 140 peaks WERE the story".
- Connects back to ERROR type (22), forward to bounds (24).
- Bridge: "Failures you can name, you can contain. Next: the safety brakes."

---

### **[SLIDE 24] Safety Brakes: Four Hard Bounds** — CONFIRMED 2026-08-18

```
FRAMING: every bound violation halts the agent and emits an explicit
ERROR (Type 5): loud, never silent.

FOUR LIMIT CARDS (big gold number band + "Stops:" chip + rationale):
100k tokens   TOKEN BUDGET       Stops: runaway cost
              (5k-25k unpredictable; ~20k/specialist, 100k/investigation)
10 turns      CALL COUNT LIMIT   Stops: infinite loops
              (NomNom needs 5-8; 10 = margin + cap)
60 seconds    WALL-CLOCK TIMEOUT Stops: hung investigations
              (user tolerance; interrupt regardless of other counters)
1 level deep  RECURSION DEPTH    Stops: delegation explosions
              (only the Orchestrator spawns; no sub-sub-agent chains)

DARK STRIP: Bounds turn slide-23 disasters into clean failures.
Bounded failure is recoverable; unbounded failure is a bill.
```

---

**[SPEAKER NOTES]**

- Token 45s / calls 30s / timeout 30s / depth 30s, with the rationales above.
- Contract callback: violations emit Type-5 ERRORs.
- Closing line: bounded failure is recoverable; unbounded failure is a bill.
- Bridge: "Brakes stop the crash. To FIX the bug you need to see inside: observability."

---

### **[SLIDE 25] How to Debug: Observability** — CONFIRMED 2026-08-18

```
THREE CARDS:

1 TRACE ID: one investigation_id on every log line
  [terminal excerpt] > logs[inv_001]
  10:23:45 Orch: start / Metabolic: turn 1, tokens 1203 /
  10:23:47 Metabolic: FAILED (timeout) / Orch: detected partial
  "Ah: Metabolic timed out." Found in seconds, not hours.

2 ATTRIBUTION: walk the trust chain backwards (vertical blame stack)
  Wrong recommendation -> Synthesizer trusted Sleep -> Sleep trusted
  Metabolic -> [GOLD] Metabolic data was partial
  Root cause: the INPUT, not the specialist: fix upstream data.

3 REPRODUCIBILITY: save state, replay offline
  1 save inputs/outputs/decisions  2 replay locally  3 debug offline,
  fix  4 verify with the same replay
  Note: stateless agents (slide 19) are what make replay possible.

DARK STRIP: Trace it, blame it, replay it: the whole debugging loop for
a system whose components are non-deterministic.
```

---

**[SPEAKER NOTES]**

- Trace 60s (read the terminal lines) / attribution 45s (gold box = root cause; fix upstream) / replay 30s (stateless callback).
- Bottom strip: trace it, blame it, replay it.
- Bridge: "That's the reliability toolkit. Part E: what the real system looks like."

---

### **[SLIDE 26] System Architecture: Three Layers** — CONFIRMED 2026-08-18

```
VERTICAL STACK (main, w/ labeled arrows):

iOS APP (SwiftUI): camera, diary, recap, chatbot. Good at UX; zero reasoning.
   | HTTP
BACKEND (FastAPI)  << gold-bordered hero layer
   Main Orchestrator: coordinates all agents ("everything in Section IV
   lives in this box")
   Semantic tools chips: Claude LLM (reasoning) | Semantic Cache (reuse
   past results) | MiniLM Embeddings (similarity search)
   | read/write
DATABASE (PostgreSQL + pgvector): Health profile | Food history | Chat
   history | Vector embeddings (pgvector, for RAG)

RIGHT RAIL:
WHY THIS DESIGN: separation of concerns / independent optimization /
scales horizontally
GOLD CARD: Security by structure: the iOS app never calls Claude directly;
no API keys ship in the app; all model access behind the backend.

DARK STRIP: Everything from Parts A-D (agents, contract, bounds,
observability) is one box on this diagram: the Backend.
```

---

**[SPEAKER NOTES]**

- Top-down walk; gold border on Backend on purpose: 15 minutes of agent machinery = the middle tier of a normal 3-tier app.
- Security note: no keys in the app. pgvector: embeddings live IN the database.
- Bridge: "How was this actually built? The workflow that kept a months-long AI-assisted build coherent."

---

### **[SLIDE 27] Development Workflow: Keeping Context Alive** — CONFIRMED 2026-08-18

```
LEFT: repo tree (terminal-style dark card; CLAUDE.md + BUGLOG.md in gold):
CLAUDE.md            <- single source of truth
rules/               <- dev standards, conventions
iterations/          <- one folder per feature
  iteration-1/         Log Food
  iteration-2/         Recap
  ...
  iteration-20/
    PLAN.md            what + done criteria
    PHASES.md          detailed steps + code
    BUGLOG.md          THE LIFELINE
    SUMMARY.md         retrospective
CHIP: CLAUDE.md loads at every session start: the AI never has to ask
"what were we working on?"

RIGHT: BUGLOG spotlight: two notebook-style entries:
06-14 Food logging: dates broke during daylight savings; Pacific user logs
  1:30 AM, stored 12:30 AM. Fix: UTC normalization + regression test.
06-21 Image recognition: backlit photos misidentified ~15%. Fallback:
  confidence < 70% -> ask user to confirm.
DARK CARD: why it's the lifeline: conversations get long, context dies;
BUGLOG preserves decisions; stop a week, resume in minutes.

GOLD STRIP: This is not project management. It is context preservation:
for the AI and for you.
```

---

**[SPEAKER NOTES]**

- Read the daylight-savings entry aloud: it lands.
- Doubles as the practical "how to work with Claude Code" answer: ties back to Learning Sources.
- Bridge (closes Section IV): "That's the machine, end to end. Section V: what it took to actually run it: and what's still hard."

---

### [DROPPED 2026-08-19] Food Image Processing Pipeline
(Pipeline was redundant with slides 9-10 and the slide-7 screens; the two
audience-specific points survive as Q&A backup in slide 30's speaker notes:
portions +/- 20-30%, CGM exposure-variable / join-key framing.)

---

## **Section V: Production Reality: Key Challenges & Next Steps (4-5 min)**

### **[SLIDE 28] DIVIDER: Roadmap (V highlighted)** — CONFIRMED 2026-08-18 (built)

```
Replay of Slide 2 (Today's Focus & Roadmap), identical layout.
Section V row highlighted (dark blue + gold): Production Reality: Challenges & Next Steps
Banner title: "Where We Are"
```

**[SPEAKER NOTES]**

- Signpost only, 5-10 seconds: "We are here: Section V." Then advance.

---


### **[SLIDE 29] Three Core Challenges: What We Achieved** — CONFIRMED 2026-08-18 (moved from Section III; opens Section V)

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

---

### **[SLIDE 30] Still Hard: Future Considerations** — CONFIRMED 2026-08-18 (condensed from former slides 31-35; ~20 seconds)

```
FRAMING: "Not today's focus: a 20-second honesty list of what production
at scale would still demand."

SIX COMPACT CARDS (2x3 grid, blue accent bars):
- Scalability: 100 users = 400 concurrent agents; queuing + rate limiting;
  server costs balloon
- Quality at stakes: ~75-80% end-to-end accuracy: good for multi-agent,
  not perfect; health domain needs human-in-the-loop + confidence thresholds
- Vision robustness: blurry photos, mixed dishes, portion bias (+/- 30%);
  test & iterate in beta
- Cost at scale: ~$0.60/investigation; 1,000/day = $600/day; routing,
  caching, off-peak batching
- Privacy & compliance: glucose data = HIPAA: encryption, audit trails,
  retention, consent
- Hallucination & explainability: LLMs confidently wrong sometimes: human
  review stays; upside: agent traces make WHY explainable (beats black box)

DARK STRIP: V1 proves the architecture. Each of these is an engineering
problem with known levers, not a research mystery.

[ARCHIVE NOTE: the detailed five-slide versions (Scalability / Quality /
Food Image Challenges / Cost / Other Constraints) were removed 2026-08-18;
their full content survives in this repo's git history and in the speaker
notes above for Q&A backup.]
```

---

**[SPEAKER NOTES]**

- ~20 seconds, deliberately fast: one sweeping gesture over the grid.
- Optionally land on one item: privacy (HIPAA) or the explainability upside.
- Q&A backup numbers (from the removed slides): 400 concurrent agents at 100 users; ~85-90% specialist / 75-80% end-to-end accuracy; ~60-70k tokens and ~$0.60 per investigation; 30-60s latency acceptable for health, blocks real-time.
- Also parked here (from dropped photo-pipeline slide): portion estimates +/- 20-30% (research-OK with uncertainty carried forward; not dosing-grade); CGM framing: meal log = exposure variable; misidentification biases the correlation; timestamp = the join key ("ate 12:15, spiked 1:00").
- Bridge: "Let me leave you with the takeaways."

---

## **Section VI: Key Takeaways (1 min)**

### **[SLIDE 31] DIVIDER: Roadmap (VI highlighted)** — CONFIRMED 2026-08-18 (built)

```
Replay of Slide 2 (Today's Focus & Roadmap), identical layout.
Section VI row highlighted (dark blue + gold): Key Takeaways
Banner title: "Where We Are"
```

**[SPEAKER NOTES]**

- Signpost only, 5-10 seconds: "We are here: Section VI." Then advance.

---


### **[SLIDE 32] Key Takeaways: The Talk in Ten Points** — CONFIRMED 2026-08-19 (restructured by section)

```
THREE SECTION COLUMNS (numbered 1-10 across; center column tinted = the core):

SECTION II · Why harnessing matters
1. "AI as a tool for me" vs. "AI as a system for users": that gap is the
   opportunity
2. AI-skill demand nearly doubled in 12 months (3.2% -> 6.3% of postings)
3. The certificate is not the purpose; systematic learning is

SECTIONS III-IV · Building NomNom: the how
4. Agent = LLM + harness (the harness is ordinary code)
5. Split when (parallel benefit) >> (communication cost)
6. The pattern choice, not the agents, is the design decision
7. Agent failures are silent: force them to be loud (status, bounds,
   observability)
8. Stateless agents = reproducibility ("fixing your random seed")

SECTION V · Production reality
9. The results: near-zero crashes / 10,000+ calls; 81% independent eval;
   4x cheaper, 60s -> 18s
10. Evaluation is non-negotiable; health responsibility is day-1 work
    (and agent traces make decisions explainable)

DARK STRIP: One stateless function, wrapped in the right architecture,
became a health assistant. That wrapping: the harness: is the skill.
And it's learnable.
```

---

**[SPEAKER NOTES]**

- Walk the columns in talk order; center column is the core.
- Point 7 (silent failures) is the engineering lesson to land hardest.
- Read point 9's numbers with weight.
- Close on the dark strip: full-circle to Learning Sources.
- Bridge: "Now I want to hear from you."

---

## **Section VII: Q&A (2-3 min)**

### **[SLIDE 33] DIVIDER: Roadmap (VII highlighted)** — CONFIRMED 2026-08-18 (built)

```
Replay of Slide 2 (Today's Focus & Roadmap), identical layout.
Section VII row highlighted (dark blue + gold): Q&A
Banner title: "Where We Are"
```

**[SPEAKER NOTES]**

- Signpost only, 5-10 seconds: "We are here: Section VII." Then advance.

---


### **[SLIDE 34] Questions & Discussion** — CONFIRMED 2026-08-19 (prompt cards removed; clean Q&A)

```
CENTERED: NomNom icon (large) + big "Questions?"
FOOTER: Thank you. Slides, learning resources, and the NomNom architecture:
happy to share after the talk.
CONTACT CARD (pale blue, live hyperlinks): Yiyao Hu
  Email: ionahu08@gmail.com | LinkedIn: linkedin.com/in/yiyao-hu
(Four prompt cards removed 2026-08-19; categories kept as VERBAL prompts
in speaker notes.)
```

---

**[SPEAKER NOTES]**

- Open the floor. If the room is quiet, verbal prompts: architecture (scaling? more domains? why not one big model?), harnessing (specialist fails? hallucinations? cascades?), food images & CGM (photo-to-CGM join? image quality?), career (skills outside health? what to learn next?).
- Q&A backup numbers live in slide 30's notes (accuracy, cost, latency, portions/CGM).
- Close with thanks; contact card on screen (email + LinkedIn, live links). Leave this slide up during Q&A.

---

## **End of Section IV Speaker Notes**

---

**Document Info:**
- **Total slides:** 34 (28 content + 6 roadmap dividers at slides 3, 6, 11, 28, 31, 33)
- **2026-08-18 restructure:** Section III rebuilt (features / demo / patterns / visualized, slides 7-10); "Three Core Challenges & Solutions" moved to open Section V as slide 30; axis-1 slides merged (17); Section V open-challenges condensed to one slide; photo-pipeline slide dropped 2026-08-19
- **Note:** source originally had duplicate numbers (two SLIDE 10s, two SLIDE 24s); renumbered sequentially 2026-08-18
- **Presentation time:** 36-42 minutes (compress with techniques listed in frame.md to hit 30-32 min)
- **Last updated:** 2026-08-19
- **For use with:** Claude AI slide generation, internal UCLA Biostat group talk
