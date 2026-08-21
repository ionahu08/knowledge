# **NomNom Development: Full Presentation Script**
## **For Practice & Rehearsal**

---

## **Section I: Opening**

==================================================
SLIDE 1: TITLE SLIDE - Personal Background & Career Journey
==================================================

Hi everyone. First, I want to specifically thank Dr. Zhou for the invitation. I feel honored and happy to be here with all of you today to share and discuss knowledge together.

I'm Yiyao Hu. I got my Master's degree in Biostatistics from UCLA, class of 2020 to 2022. Since then, I've worked as a Senior Statistical Programmer at Arrowhead Pharmaceuticals from June 2022 to March 2026.

Around 2023, I started feeling that I wanted to take on something more challenging—something more directly related to machine learning and technology. So I began exploring: sales prediction, fraud detection, recommendation systems, and system design.

Then, at the start of 2026, LLMs exploded onto the scene. And that's when I realized: LLM harnessing is becoming a critical, unmistakable skill in industry. I will explain why this is important for your career, research, and daily life tools in a later section.

Starting in February 2026, I dove into formal learning: core LLM harnessing knowledge, Claude Code, and I earned the Anthropic Certified Claude Architect certification. The certificate itself isn't the important part—what matters is learning the whole knowledge systematically with a complete framework. After that, I wanted to apply what I'd learned and see if it could actually work in practice.

Plus, I care about helping people manage their diets better. These factors drove me to build NomNom: an LLM-powered food tracking, nutrition analysis, and food recommendation app. I built the initial version in June 2026. Right now, it's still for my personal use only.

In March 2026, I left Arrowhead. Two reasons: family circumstances, and I wanted to intentionally spend the next half year to a year transitioning into the MLE and AI engineering field. I don't know exactly how long the transition will take, and I know 2026 makes it harder than before, but that's my plan for the next two years.

==================================================
SLIDE 2: TODAY'S FOCUS & ROADMAP
==================================================

Two things today:

First: Why LLM harnessing matters. It's the critical skill in 2026 for research, industry, and practice.

Second: How to build apps with it—multi-agent systems. Orchestrate specialized agents instead of one big model. NomNom is our example.

Here's the roadmap. Seven sections, 30-35 minutes:

Section I: Opening (2 minutes). My background, how I got here.

Section II: Why This Matters (10-11 minutes). LLM harnessing matters because it enables solutions across research, industry, and practice. I'll show you why this skill is critical for your career and the job market.

Section III: Case Study—NomNom Big Picture (6-7 minutes). Then I'll show you a concrete example: the vision behind NomNom, its key features, and how the system architecture works at a high level.

Section IV: Technical Implementation (13-16 minutes). Now we dive deeper: the design decisions, patterns, implementation details, and how to build reliable multi-agent systems. This is where you learn how to actually build it.

Section V: Production Reality (4-5 minutes). Key challenges, limitations, and the next steps needed to scale and deploy.

Section VI: Key Takeaways (1 minute). Three key insights you should remember.

Section VII: Q&A (2-3 minutes). Your questions. I want to hear what you're thinking.

Let's start with Section II: why this matters.

---

## **Section II: Why This Matters: LLM Harnessing (10-11 min)**

==================================================
SLIDE 3: DIVIDER - Roadmap (Section II highlighted)
==================================================

[5-10 seconds] "We are here: Section II, why this matters."

(Research | Industry | Practice)

==================================================
SLIDE 4: Why LLM Harnessing Matters - The Gap & Where It Applies
==================================================

Think about your last coding session or research task. Did you use AI? If so,
what did you actually use it for?

[PAUSE: Listen to 2-3 responses]

So you're using these as tools. Smart tools, yes—but tools. Ask a question,
get an answer, done. That works for homework and debugging.

But look at what industry is building. Not tools. Systems.

Companies are building multiple specialized agents working in parallel. Each
expert at one thing. Why? Complex problems need multiple expertise areas.
A literature review needs someone to find papers, someone to extract methods,
someone to spot contradictions. One model can't do all three well simultaneously.
But agents can, in parallel.

Here's the gap: You think "AI as a tool for me." Industry thinks "AI as a
system for users."

And the job market is paying for it. On Indeed, the share of US job postings
mentioning AI nearly doubled in the last twelve months, from about 3.2 percent
to 6.3 percent, while overall hiring stayed flat. When companies do hire, they
are hiring for AI skills. Agent engineering is where hiring happens.

Three concrete examples:

**Biostat research—literature review of 100 papers:**
Traditional: Weeks of manual reading.
Agent system: Four agents in parallel—search papers, extract methods, extract
results, flag limits. Synthesizer combines findings. Total: hours instead of
weeks. Higher quality because each agent specializes.

**Code review in industry:**
Today: One reviewer checks logic AND implementation AND style. Three expertise
areas in one review.
Split it: Logic agent (spec compliance), Implementation agent (correctness),
Style agent (conventions). Run in parallel. 30 seconds instead of 90. Each
agent is expert in one lens.

**Job search—I tested this myself:**
Six agents in parallel. Fetcher retrieves the posting. Evaluator checks fit.
Drafter writes CV. Researcher finds company intel. Reviewer critiques the drafts.
Compiler makes PDFs and verifies they're ATS-readable. Six independent tasks,
all running together. I used this workflow for 69 applications, 20 first
interviews, 1 job offer. Hired as AI engineer in 5.5 months (June 2026).

That's LLM harnessing. Not tools. Systems. The skill gap is real. Market is
hiring. This workshop teaches you how to build it.

==================================================
SLIDE 5: Key AI-Engineer Skills for Your Resume & Where to Learn Them
==================================================

I want to show you what skills appear on AI-engineer job postings—not teach
all of them today, but show you the landscape. Here are the keywords you'll
see on hiring rubrics right now:

Prompt engineering. LLM engineering. Agentic workflows. Multi-agent systems.
Tool use and skills. Subagent orchestration. RAG (Retrieval-Augmented
Generation). MCP (Model Context Protocol). Production reliability. Failure
detection and handling. Evaluation and testing. System design and architecture.

One caveat: these are ATS-screening keywords, the terms applicant tracking
systems and recruiters filter for. It's a representative list, not a complete
one.

And this isn't abstract. Here's a real posting from our own industry: Pfizer,
"AI Data Engineer: LLMs and Agentic Systems," in Cambridge. The requirements
read like this exact list: RAG systems, agentic LLM architectures, prompt
engineering, Claude, vector databases, production deployment on AWS. Pharma is
hiring for these skills right now.

These are the clusters that matter. Some you'll use constantly (prompt
engineering, LLM engineering). Some are specialized (RAG, MCP). Some are
essential for shipping (production reliability, failure handling).

**Learning sources:**

Everything I used is free at anthropic.skilljar.com. Two things on this slide:
the Anthropic course catalog, from Claude Code 101 through Building with the
Claude API and MCP, and the Claude Certified Architect path.

One thing I want to be clear about: the certificate is not the purpose.
Systematic learning of LLM harnessing is. What made the difference for me was
learning the whole framework in a structured way, hands-on, instead of piecing
it together from scattered tutorials. If a certificate falls out of that,
fine. But the knowledge system is the point.

As you learn, use these keywords as your map for what matters in 2026.

---

## **Section III: Case Study - NomNom (6-7 min)**

==================================================
SLIDE 6: DIVIDER - Roadmap (Section III highlighted)
==================================================

[5-10 seconds] "Now the case study: NomNom, big picture first."


==================================================
SLIDE 7: NomNom: Three Key Features
==================================================

So why NomNom? A year ago I was trying to understand something personal: why do I feel
sleepy after lunch?

It seems like a simple question, but it's not. Glucose levels matter. Sleep quality the
night before matters. What I ate—carbs vs. protein—matters. Exercise patterns matter.
Even circadian timing matters. Five interconnected factors. One big question.

I tried asking a single AI model to reason across all of them at once. It failed. Not because
the model was bad, but because no single expert is good at everything. A metabolic specialist
knows glucose. A sleep scientist knows sleep. A nutritionist knows meals. You need all three.

That's when I built NomNom. And it taught me something: the architecture matters more
than the model.

Here's how users actually interact with it. Three key features.

**Feature 1: Log Food**

You photograph a meal. Snap a picture. NomNom's food recognition agent identifies what
you ate and how much. Then it searches nutrition databases to get the breakdown: calories,
carbs, protein, fat. Done. Logged. Takes seconds. On the slide you can see both screens:
the camera asking to be fed a photo, and the recognition result with the nutrition
breakdown and a little personality on top.

**Feature 2: Weekly, Monthly & 6-Month Recap**

Every week, every month, NomNom shows you the trends. On the left screen: the narrative
insights, what you're doing well and areas to improve. On the right: line plots of
calories, protein, and carbs over time against your targets. You see: am I eating
healthier? Am I trending toward my goals? The data is yours.

**Feature 3: Health Chatbot**

But sometimes a number isn't enough. You want to ask a question.

"Why does my energy dip at 3pm?"
"Should I eat more protein?"
"What happened last Tuesday when my glucose spiked?"

The chatbot answers conversationally. It knows your history. It's personalized to you.

Three user-facing features. Behind them? Three different multi-agent orchestration
patterns. Same agents, different choreography. Two more screens first, then the patterns.

==================================================
SLIDE 8: Inside the App: Diary & Personalization
==================================================

Two more parts of the app worth seeing before the engineering.

The Food Diary. The calendar view shows a photo on every logged day, so consistency is
visible at a glance. Tap a day and you get the daily view: a calorie ring against your
target, macro bars for protein, carbs, and fat, and the timestamped entry history.

And the health profile. This is the personalization layer. You set your goal, birth date,
height and weight, allergies, and medical conditions. Every rating, every recommendation,
every coach answer runs through this profile. Peanut allergy? Recommendations exclude it.
Hypertension? Sodium-heavy patterns get flagged.

Same question, different user: different answer. That's what makes this an assistant
rather than a lookup table.

==================================================
SLIDE 9: One Toolkit, Three Orchestration Patterns
==================================================

NomNom is a multi-agent system. Main orchestrator coordinates. Shared subagents are
specialists that get reused depending on what the user needs.

The key insight: the same toolkit (food recognition, web search, history lookup, profile
analysis) gets orchestrated differently for each task. Different patterns for different jobs.

**Feature 1: Log Food — Sequential Pipeline**

User uploads photo. Orchestrator says: "Food recognition, go. Identify the food."

Food Recognition Agent looks at the photo using Claude Vision. Returns: "rice, 1 cup."

Orchestrator says: "Is this familiar?" Checks cache. Rice? Everyone knows rice. No web
search needed. Move on.

Orchestrator says: "Nutrition Analysis, go. Calculate macros for rice, 1 cup."

Nutrition Analysis Agent returns: "258 calories, 45g carbs, 5g protein, 0.3g fat."

Done. Logged. Sequential. Each step depends on the previous.

**Feature 2: Weekly Recap — Aggregation Pipeline**

Scheduled trigger fires: "It's Monday morning. Generate the weekly recap."

Orchestrator says: "History Search, give me everything from the past 7 days."

History Search Subagent returns: all meals, all logged nutrition, all ratings.

Orchestrator routes to Aggregation Agent: "Sum these up. Total calories? Total carbs?
Averages per meal?"

Then Trend Analysis Agent: "What changed week-over-week? Any patterns?"

Then Visualization Agent: "Make line plots. Format the summary."

Sequential pipeline. Each step transforms the data and passes it downstream.

**Feature 3: Chatbot — Routing with Specialists**

User asks: "Why is my glucose spiking?"

Orchestrator receives the query. Query Classification Agent: "What type of question is this?"

Answer: "This is a trend + analysis question."

Orchestrator routes: "History Search Subagent, get their glucose data. Trend Analysis Agent,
find the spikes. Profile Agent, check their eating patterns."

Specialists work independently. Then Synthesizer Agent integrates: "Looking at your data,
glucose spikes correlate with high-carb meals. Here's why..."

Routing pattern. Route to the right specialists. Then synthesize.

**The shared toolkit:**

Food Recognition: Feature 1 and chatbot queries about past meals
Web Search: Feature 1 (optional) and chatbot general knowledge
History Search: Features 2 and 3 (whenever you need personal data)
Profile Agent: Feature 3 (whenever personalization matters)
Synthesizer: Feature 3 (converting specialist outputs into conversation)

Same agents. Different patterns. That's the power of multi-agent architecture.

==================================================
SLIDE 10: The Three Patterns, Visualized
==================================================

Words are abstract, so here are all three patterns drawn out.

Pattern one, sequential: recognition, then web search, then nutrition. Each step needs
the previous step's output, so order is forced.

Pattern two, aggregation: history in, then aggregate, then trend, then visualize. Many
records in, one summary out.

Pattern three, routing: classify the question, fan out to the specialists in parallel
(metabolic, sleep, nutrition, activity), and a synthesizer merges their findings into one
answer. This is the flagship: it is exactly the sleepy-after-lunch investigation. The
specialist fan-out IS the multi-factor problem.

And two techniques cut across all of these.

Caching: recognition and nutrition results are computed once at log time and reused
everywhere afterward. A photo of rice is rice for everyone; no need to recompute. When
you rate a meal or the recap runs, those results are already there.

Parallelization: whenever agents can work independently, run them together instead of
one after another. Latency drops without any quality loss.

These are not a fourth pattern. They apply inside every pattern. Section IV goes deeper
into both.

---

## **Section IV: Technical Implementation: Building Reliable Multi-Agent Systems (13-16 min)**

==================================================
SLIDE 11: DIVIDER - Roadmap (Section IV highlighted)
==================================================

[5-10 seconds] "Now we go deeper: how to actually build this reliably."


[Section IV scripts: Part A drafted 2026-08-18 from confirmed slides 12-15;
Parts B-E to be added as slides are confirmed]

==================================================
SLIDE 12: Section IV Roadmap
==================================================

Now we dive into how to actually build multi-agent systems. Here's the roadmap:
five parts.

Part A, Foundation: what an agent actually is, why single agents hit limits, and
a one-line rule for when splitting makes sense.

Part B, Design Space: three independent design dimensions, and the specific
choices behind NomNom. This is the biggest part.

Part C, Building Blocks: the communication contract. Five message types with
schemas, so failures are never silent.

Part D, Making It Reliable: what goes wrong, the safety bounds that contain it,
and the observability that lets you debug it.

Part E, Real Implementation: the actual system architecture and the development
workflow that kept a months-long AI-assisted build coherent.

Watch the time chips: B and D are the meat. Seventeen slides, roughly fifteen
minutes. Let's start with Part A: what exactly is an agent?


==================================================
SLIDE 13: What is an Agent?
==================================================

Two pictures on this slide, and the whole section rests on the difference
between them.

On the left: the LLM by itself. It is a stateless function. Text in, text out.
No memory between calls: by call two, it has forgotten call one. One API call
is one function evaluation, nothing more.

On the right: an agent. An agent is that same LLM wrapped in a harness: a loop,
a memory, and tools. The loop calls the LLM; the LLM asks for a tool; the
harness executes it; the result gets appended to memory; and we call the LLM
again with the grown context. Repeat until the model stops asking for tools:
that response is the final answer.

Here is the part I want you to hold onto: the harness is ordinary code. The
LLM is the only intelligent part. Everything else is engineering.

One consequence, on the gold strip: a metabolic specialist running ten turns is
ONE agent making ten LLM calls: one context, one loop. Not ten agents. Keep
that definition; we'll count agents later and it matters.

So if one agent works, why not just make it bigger? Five reasons.

==================================================
SLIDE 14: Why Not One Big Agent? Five Limits
==================================================

Limit one: bounded memory. The context window has a size limit. Try to load six
months of glucose, sleep, and meal logs and it will not fit. You either
truncate and lose information, or split into many expensive calls and lose
money and time.

Limit two: attention dilution. One model doing glucose plus sleep plus
nutrition plus activity analysis is mediocre at all four. A specialist doing
one thing is excellent at that one thing.

Limits three and four go together. Latency: sequential work is slow: glucose
twenty seconds, then sleep fifteen, then nutrition twenty: fifty-five seconds
of waiting. Parallel, you wait only for the slowest, about twenty. But: single
identity. One model instance, one context, cannot analyze glucose AND sleep at
the same time. Wanting parallelism is exactly wanting multiple agents.

Limit five: privilege coupling. If one agent holds health data, payment data,
and history, one compromise loses everything. Better: each agent gets only the
access it needs.

Every limit points the same direction: split the work. But splitting is not
free. So when is it worth it?

==================================================
SLIDE 15: The Decision Rule: When to Split
==================================================

One line: split when the benefit of parallelism far exceeds the communication
cost.

Two worked cases. NomNom: four specialists on one investigation. Sequential,
sixty seconds; parallel, thirty. A 2x speedup on every single question, for
light orchestration overhead. Clear win: split.

A small task: two agents on a homework problem. Thirty-two seconds sequential,
thirty parallel. You save two seconds and pay for it with real coordination
complexity. Look at the bars: they are nearly the same length. Don't split.

Don't split just because you can. Split when the math says so. Multi-agent is
not automatically better; this rule cuts both ways, and it will save you from
building complexity you don't need.

You've decided to split. Now: how? Three design dimensions.

==================================================
SLIDE 16: The Design Space: Three Orthogonal Dimensions
==================================================

You've decided to split. Now: how? It turns out every multi-agent system is a
point in a three-dimensional design space, and the dimensions are independent:
you mix and match.

Dimension one: control. Who decides what work happens? One coordinator
(centralized), team leads under a coordinator (hierarchical), or peers
negotiating among themselves (decentralized).

Dimension two: communication. Who talks to whom? Everything through a hub
(star), through layers (tree), or everyone to everyone (mesh). The little
diagrams on the cards show the shapes.

Dimension three: agent properties. What is each agent? Ephemeral or persistent.
Specialized or generalist. Stateless or stateful.

Every option is a tradeoff, not a wrong answer. The gold borders show where
NomNom sits: centralized, star, ephemeral, specialized, stateless. For the next
three slides I'll justify each choice.

==================================================
SLIDE 17: Axis 1 (Control): Why Centralized?
==================================================

Axis one, control, compared on the three things that actually differ: scaling
limit, debuggability, and failure behavior.

Centralized: one coordinator. The bottleneck is real, but it arrives around
fifty agents. NomNom has four or five. Meanwhile every decision flows through
one auditable point, and deadlock is structurally impossible: one place to
fail, one place to fix.

Hierarchical scales past fifty by adding layers, and pays for it: decisions
split across levels, and coordination failures appear between layers.

Decentralized: n-squared links, no single vantage point for debugging, and
deadlock becomes possible.

So NomNom's choice is centralized. One Orchestrator decides everything. With
four or five specialists we are nowhere near the bottleneck, and the V1
priorities are simplicity, auditability, and no hidden failures.

When would you switch? Around fifty-plus agents, move to hierarchical.
Architecture is a decision you revisit, not a tattoo.

==================================================
SLIDE 18: Axis 2 (Communication): Why Star?
==================================================

Axis two: who talks to whom?

Star: hub and spoke. The scaling is linear: n minus one paths. Five agents,
four links. Every message passes the hub, so you get one complete audit log
for free. The cost: workers run in parallel, but the hub serializes
coordination, and its load grows with n.

Tree: same link count arranged in layers; logs split across levels, and
cross-branch messages hop.

Mesh: n times n minus one over two links. Ten agents is forty-five links.
Maximum parallelism, direct peer talk, and no central log: you reconstruct
events from n vantage points. Chaos.

NomNom's choice: star. Four links to reason about, one audit log. And notice:
this is the natural consequence of centralized control. The decider is also
the switchboard. The axes are independent in principle, but in good designs
they line up: if I later move control to hierarchical, communication naturally
becomes a tree.

==================================================
SLIDE 19: Axis 3 (Agent Properties)
==================================================

Axis three: what is each agent? Three pairs, and NomNom takes the left side of
each.

Ephemeral, not persistent. Each investigation gets fresh specialists; they
return results and disappear. No memory management to build, debug, or
invalidate. Persistence: learning across runs: is a V2 feature, not a V1
requirement.

Specialized, not generalist. Metabolic only knows glucose. Sleep only knows
sleep. Deep prompts, focused tools. Choosing a generalist is choosing
attention dilution: limit number two: on purpose.

Stateless, not stateful. No internal state between investigations: same
inputs, same behavior. For this room: it's the same instinct as fixing your
random seed. Reproducibility. With a stateful agent, every run depends on
hidden history, and bugs stop being reproducible.

Put together: ephemeral plus specialized plus stateless gives you agents you
can reason about: fresh, expert, reproducible. Now put all three axes
together, and you get patterns with names.

==================================================
SLIDE 20: Named Patterns: Where the Axes Lead
==================================================

Here is the payoff of thinking in axes. Take NomNom's three choices:
centralized, star, ephemeral-specialized-stateless: and follow the arrow. You
land on a pattern with a name: Orchestrator-Workers. One coordinator fans out
independent tasks, workers run in parallel, the coordinator gathers results.

I want to be precise about what just happened: you didn't memorize that
pattern. You derived it. The axis choices ARE the pattern.

And the other named patterns you'll meet in the wild are the same kind of
object: points in this design space. Generator-Critic: generate, critique,
revise, repeat: useful when you're uncertain. Pipeline: sequential stages:
you've already seen it, it runs NomNom's Log Food. Router: classify first,
then dispatch: that's the chatbot's front door. A simple question like "what
did I eat Tuesday" gets routed to one specialist and answered. A deep
question: "why am I sleepy": escalates to the full Orchestrator-Workers
fan-out on the left. One chatbot, two patterns, chosen by question depth.
Debate: multiple perspectives and a judge: useful at scale.

Patterns are not vocabulary to memorize. They are points in a space you now
know how to navigate.

==================================================
SLIDE 21: Orchestrator-Workers: One Real Investigation
==================================================

Let me run our pattern end to end on the question that started this whole
project.

Step one: the user asks, "Why am I sleepy after lunch?"

Step two: the Orchestrator parses and plans. It decides it needs four kinds of
analysis: glucose, sleep, nutrition, activity.

Step three: it spawns four specialists simultaneously. They run in parallel,
each in its own context, each with its own tools. And they come back with real
findings. Metabolic: glucose spikes to 140 on high-carb days. Sleep: quality
dips about two hours after lunch. Nutrition: recent meals are carb-heavy.
Activity: only light exercise before lunch.

Notice: four findings, four domains, all independent. That independence is
exactly why parallel works.

Step four: the Orchestrator gathers everything. If the synthesis feels
uncertain, there's an optional Generator-Critic loop: draft, critique, revise.

Step five: the answer. "You're sleepy because meal digestion overlaps your
natural circadian dip. Try eating thirty minutes earlier, or have your coffee
with lunch instead of after." No single specialist could have written that
answer. The synthesis across domains is the product.

Total wall-clock: thirty seconds parallel instead of sixty sequential. That's
the decision-rule math from earlier, realized in production.

For all of this to work, agents have to talk to each other in a contract. Part
C: the message types.

==================================================
SLIDE 22: The Communication Contract: 5 Message Types
==================================================

For orchestration to work, agents can't talk in free prose. They talk in a
contract: five message types, each with a JSON schema.

Task, from orchestrator to specialist: "Analyze glucose for the last seven
days, post-lunch patterns, budget eight thousand tokens." Result, coming back:
"Glucose peaks at 140, thirty to sixty minutes after high-carb lunches."
Question: "Can I access meal logs, filtered to lunch only?" Status: "Turn
three of five, four and a half thousand tokens, five seconds to go." And
Error: "Failed: glucose data covers only three of seven days."

On the right is how enforcement actually works, in about fifteen lines. Step
one: the Result message type is literally defined as a tool, with a JSON
schema: finding and confidence required, tokens-used and data-coverage
optional. Step two is the key move, the gold line: tool_choice names that
specific tool: the model is forced to call it. It has no other option. And
step three: the tool call's input is already valid JSON, guaranteed to match
the schema. No parsing, no regex, no prayer.

That's what "enforced via tool use" means. The model cannot return "here are
my findings" five different ways. It must emit the Result schema. And keep your eye on Type five, Error: the specialist telling you it
failed. That one matters, because most multi-agent failures are silent unless
you force explicit status. Which brings us to what goes wrong.

==================================================
SLIDE 23: What Can Go Wrong? Three Failure Modes
==================================================

Three failure modes that are unique to multi-agent systems.

One: cascading failure. Metabolic queries glucose, the network times out, and
it returns status complete, glucose unavailable. Sleep reads that as "checked,
no data" and reports no correlation with glucose. The synthesizer trusts Sleep
and concludes glucose isn't a factor. The real situation? The network failed.
The data exists. We just never got it. Here's the thing: in ordinary code, a
failure throws an exception and you catch it. In agents, failures are silent:
a failed query reads exactly like "we checked, there's no data." Prevention:
an explicit status field, and downstream agents check status before trusting
content.

Two: error amplification. Every summary layer is lossy, and losses compound.
Raw readings: 95, 110, 140, 135, 108, 140, 98. Layer one: "average 110, range
95 to 140." Layer two: "glucose normal." Layer three: "not a concern." But the
140 peaks were the whole story: they're what disrupt the afternoon. Prevention:
citations. Numbers, dates, and patterns travel with every claim.

Three: specification decay. The question degrades as it passes down: "why am I
sleepy after lunch" becomes "glucose versus afternoon sleep," becomes "check
glucose levels," becomes "extract readings": and the leaf agent pulls every
reading including nights, because nobody told it lunch mattered. Prevention:
pass the original question down with every delegation.

Common theme: information loss plus silence equals disaster. Failures you can
name, you can contain. Next: the brakes.

==================================================
SLIDE 24: Safety Brakes: Four Hard Bounds
==================================================

Four hard bounds, and one rule about all of them: when a bound trips, the
agent halts and emits an explicit Error message. Loud, never silent.

Token budget: one hundred thousand per investigation, roughly twenty thousand
per specialist. Usage is unpredictable: the same specialist might spend five
thousand or twenty-five thousand: so you cap it.

Call count: ten turns per specialist. NomNom needs five to eight; ten gives
margin and caps any loop.

Wall-clock timeout: sixty seconds. Whatever the token and turn counters say,
past sixty seconds we interrupt. That's user tolerance, and it's plenty for
this complexity.

Recursion depth: one. Only the Orchestrator spawns agents. No orchestrator to
metabolic to sub-agent to sub-sub-agent chains. Ever.

Bounded failure is recoverable. Unbounded failure is a bill.

==================================================
SLIDE 25: How to Debug: Observability
==================================================

Bounds prevent disasters. Observability is how you debug the ones that still
get through. Three tools.

Trace ID. Every investigation gets an ID, and every log line carries it. When
inv_001 goes wrong, one query gives you the complete timeline: orchestrator
starts, Metabolic turn one, Metabolic FAILED, timeout, orchestrator detected
partial. "Ah: Metabolic timed out." Found in seconds, not hours.

Attribution. Sometimes the failure isn't obvious, so you walk the trust chain
backwards: wrong recommendation, because the synthesizer trusted Sleep, because
Sleep trusted Metabolic, because Metabolic's data was partial. Root cause: the
input, not the specialist. So the fix is upstream: improve the data, don't
retune the agent.

Reproducibility. Save the inputs, outputs, and decisions; replay the whole
investigation locally; debug offline; verify with the same replay. And notice:
this only works because our agents are stateless: that design choice from the
properties axis is what makes replay possible at all.

Trace it, blame it, replay it. That's the debugging loop for a system whose
components are non-deterministic. And that's the reliability toolkit. Part E:
what the real system looks like.

==================================================
SLIDE 26: System Architecture: Three Layers
==================================================

Let me show you where all of this lives. Three layers.

The iOS app, SwiftUI. Camera, diary, recap, chatbot. It's good at user
experience, and it does zero reasoning.

The backend, FastAPI. This is the hero box: the Main Orchestrator that
coordinates every agent, plus three semantic tools: Claude for reasoning, a
semantic cache so we never recompute what we've already answered, and MiniLM
embeddings for similarity search. Everything I told you in the last fifteen
minutes: the agents, the contract, the bounds, the observability: lives inside
this one box.

The database: PostgreSQL with pgvector. Health profile, food history, chat
history, and the vector embeddings live right in the database: no separate
vector store to operate.

Why this shape? Separation of concerns: each layer has exactly one job.
Independent optimization: tune UX, reasoning, and queries separately. And one
security note worth stealing: the iOS app never calls Claude directly. No API
keys ship in the app. All model access sits behind the backend.

==================================================
SLIDE 27: Development Workflow: Keeping Context Alive
==================================================

How do you actually build something like this over months, with an AI pair,
without losing your mind? The answer is boring and it works: files.

CLAUDE.md is the single source of truth: project status, architecture, current
phase. It loads at every session start, so the AI never has to ask "what were
we working on?" A rules folder holds the conventions, so every feature comes
out consistent. And each feature gets an iteration folder with four files: a
plan, the phases, a summary: and the one that matters most: BUGLOG.md.

BUGLOG is the lifeline. It's the daily working notebook: problems found,
decisions made, blockers hit. Here's a real entry: June 14. Food logging:
dates broke during daylight savings. A Pacific user logs a meal at 1:30 AM and
it stores as 12:30. Fix: UTC normalization plus a regression test. Another:
June 21. Vision misidentifies backlit photos about fifteen percent of the
time. Fallback: below seventy percent confidence, ask the user to confirm.

Why does this matter so much with AI? Conversations get long and context dies.
BUGLOG preserves the decisions and stops you re-discovering the same bug. Stop
for a week, read the last three entries, resume in minutes.

This is not project management. It is context preservation: for the AI and
for you.

That's the machine, end to end: the architecture, and the workflow that built
it. Section V: what it took to actually run it: and what's still hard.

==================================================
SLIDE 28: DIVIDER - Roadmap (Section V highlighted)
==================================================

[5-10 seconds] "From building to shipping: production reality."

==================================================
SLIDE 29: Three Core Challenges & Solutions (What We Achieved)
==================================================

[MOVED here from Section III, 2026-08-18]

Before the open challenges, what building this already taught me: three hard lessons. Three pillars of any production system.

**First: Reliability**

Early on, NomNom was crashing about a third of the time. My first instinct: model is
hallucinating. Bad reasoning.

I logged the failures. Almost none were reasoning errors. Parsing failures. Timeouts.
Malformed JSON. Transient network errors.

So I built a proper LLM harness. Not just "call the model," but:
- Prompt templating (consistent inputs)
- Output validation (does the response match the schema?)
- Retry-and-fallback (if it fails, try again or gracefully degrade)

Across 10,000+ test calls, crashes went to near zero.

Lesson: Reliability is architecture, not model quality. Build the harness right.

**Second: Quality**

Reliability doesn't mean correctness. A response can be perfectly valid JSON and still be
wrong. "Grapes" when the photo is cherries. Doesn't crash. Gives the user bad data.

So I built an eval module. Collected 150 real meals over a month—mine, family, variety.
Designed rubrics: what counts as good food recognition? What's an acceptable calorie
estimate?

Ran Claude Opus 4.8 as an independent judge against those rubrics. Graded the output.

Against those rubrics, NomNom reached 81% success rate.

Lesson: Quality requires data + eval + independent judgment. You can't guess.

**Third: Cost & Latency**

Running Sonnet for everything was too expensive. 60-second latency wasn't acceptable
for daily use.

Three moves:

Task-based routing. Simple food recognition? Use Haiku, fast and cheap. Complex
personalized recommendation? Use Sonnet, better at reasoning. Route by complexity.

Prompt caching. Reuse expensive shared context across requests.

Semantic cache at recognition layer. Photo of rice = rice for everyone. Cache that result.
Personalized recommendation based on history? Not cacheable. Use RAG—retrieve
personalized data on-demand.

Parallelization. When agents can work independently, run them together instead of
sequentially.

Result: 4x cheaper. 60 seconds down to 18 seconds.

Lesson: Latency and cost come from orchestration choices (routing, caching,
parallelization), not model choice.

**Three pillars. Three different levers:**
- Reliability → the harness
- Quality → data + eval + independent judgment
- Cost & Latency → orchestration patterns

That's production reality. And it's where multi-agent architecture shines.



[PLACEHOLDER: Full script for Section V to be added]

==================================================
SLIDE 29: Three Core Challenges & Solutions (What We Achieved)
==================================================

(script for this slide lives above, moved from Section III: reliability /
quality / cost & latency with the results read out with weight)

==================================================
SLIDE 30: Still Hard: Future Considerations (~20 seconds)
==================================================

I'll be honest about what production at scale would still demand, and I'll be
quick about it: scale (a hundred users means four hundred concurrent agents),
quality at medical stakes (seventy-five to eighty percent end-to-end needs a
human in the loop), vision robustness, cost at scale, privacy and HIPAA, and
hallucination: which is why the human review layer stays.

One upside worth naming: with agents, the WHY is traceable: orchestrator asked
Metabolic, Metabolic cited the glucose data. That's more explainable than a
black box.

V1 proves the architecture. Each of these is an engineering problem with known
levers, not a research mystery. Let me leave you with the takeaways.

==================================================
SLIDE 31: DIVIDER - Roadmap (Section VI highlighted)
==================================================

[5-10 seconds] "Let me recap."


[PLACEHOLDER: Full script for Section VI to be added]

==================================================
SLIDE 32: Key Takeaways: The Talk in Ten Points
==================================================

Let me compress the whole talk into ten points, one section at a time.

From Section Two, why harnessing matters: the gap between AI as a personal
tool and AI as a system for users is the opportunity. The market agrees:
AI-skill demand nearly doubled in twelve months. And learn it systematically:
the certificate is a by-product, the knowledge system is the point.

From Sections Three and Four, the how: an agent is an LLM plus a harness, and
the harness is ordinary code. Split only when the benefit of parallelism far
exceeds the communication cost. The design decision is the orchestration
pattern, not the agents. Agent failures are silent, so force them to be loud:
explicit status, hard bounds, observability. And stateless agents give you
reproducibility: the same instinct as fixing your random seed.

From Section Five, production reality: near-zero crashes across ten thousand
calls, eighty-one percent on an independent eval, four times cheaper and three
times faster. None of which I could claim without evaluation: and in health,
responsibility is day-one work.

The whole talk in one sentence: one stateless function, wrapped in the right
architecture, became a health assistant. That wrapping: the harness: is the
skill. And it's learnable.

==================================================
SLIDE 33: DIVIDER - Roadmap (Section VII highlighted)
==================================================

[5-10 seconds] "Now I want to hear from you."


[PLACEHOLDER: Full script for Section VII to be added]

==================================================
SLIDE 34: Questions & Discussion
==================================================

Now I want to hear from you.

Thank you. My email and LinkedIn are on the screen: reach out anytime about
the slides, the learning resources, or the NomNom architecture. Slides, the learning resources, and the NomNom architecture:
happy to share after the talk.

---

**Last updated:** 2026-08-19 (34-slide scheme; photo-pipeline slide dropped; ALL 34 slides synced to confirmed deck; full talk scripts drafted Sections I-VII)
