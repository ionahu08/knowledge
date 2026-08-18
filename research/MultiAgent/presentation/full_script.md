# **NomNom Development: Full Presentation Script**
## **For Practice & Rehearsal**

---

## **Section I: Opening**

==================================================
SLIDE I.A: TITLE SLIDE - Personal Background & Career Journey
==================================================

Hi everyone. First, I want to specifically thank Dr. Zhou for the invitation. I feel honored and happy to be here with all of you today to share and discuss knowledge together.

I'm Yiyao Hu. I got my Master's degree in Biostatistics from UCLA in 2019. Since then, I've worked as a Senior Statistical Programmer at Arrowhead Pharmaceuticals from June 2022 to March 2026.

Around 2023, I started feeling that I wanted to take on something more challenging—something more directly related to machine learning and technology. So I began exploring: sales prediction, fraud detection, recommendation systems, and system design.

Then, at the start of 2026, LLMs exploded onto the scene. And that's when I realized: LLM harnessing is becoming a critical, unmistakable skill in industry. I will explain why this is important for your career, research, and daily life tools in a later section.

Starting in February 2026, I dove into formal learning: core LLM harnessing knowledge, Claude Code, and I earned the Anthropic Certified Claude Architect certification. The certificate itself isn't the important part—what matters is learning the whole knowledge systematically with a complete framework. After that, I wanted to apply what I'd learned and see if it could actually work in practice.

Plus, I care about helping people manage their diets better. These factors drove me to build NomNom: an LLM-powered food tracking, nutrition analysis, and food recommendation app. I built the initial version in June 2026. Right now, it's still for my personal use only.

In March 2026, I left Arrowhead. Two reasons: family circumstances, and I wanted to intentionally spend the next half year to a year transitioning into the MLE and AI engineering field. I don't know exactly how long the transition will take, and I know 2026 makes it harder than before, but that's my plan for the next two years.

==================================================
SLIDE II: TODAY'S FOCUS & ROADMAP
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
(Research | Industry | Practice)

==================================================
SLIDE 3: Why LLM Harnessing Matters - The Gap & Where It Applies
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

And the job market is paying for it. AI Engineer roles are exploding. SWE
and MLE roles plateau. Agent engineering is where hiring happens.

Three concrete examples:

**Biostat research—literature review of 100 papers:**
Traditional: Weeks of manual reading.
Agent system: Four agents in parallel—search papers, extract methods, extract
results, flag limits. Synthesizer combines findings. Total: 30 seconds instead
of 60. Higher quality because each agent specializes.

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
SLIDE 4: Key AI-Engineer Skills for Your Resume & Where to Learn Them
==================================================

I want to show you what skills appear on AI-engineer job postings—not teach
all of them today, but show you the landscape. Here are the keywords you'll
see on hiring rubrics right now:

Prompt engineering. LLM engineering. Agentic workflows. Multi-agent systems.
Tool use and skills. Subagent orchestration. RAG (Retrieval-Augmented
Generation). MCP (Model Context Protocol). Production reliability. Failure
detection and handling. Evaluation and testing. System design and architecture.

These are the clusters that matter. Some you'll use constantly (prompt
engineering, LLM engineering). Some are specialized (RAG, MCP). Some are
essential for shipping (production reliability, failure handling).

Why these? Prompt engineering is commodity—everyone can do it. But orchestrating
multiple agents, building systems that don't break, handling LLM limitations at
scale? That's what differentiates.

**Where to learn:**

Claude Code (Anthropic): Development environment. I used it for NomNom. Fast
iteration, test quickly, deploy.

Build Reliable AI Systems (CCAF): Structured curriculum. Covers the same ground
deeper. Production patterns, architecture, evaluation. Six weeks.

Pick one or both depending on your style. As you learn, focus on these keywords.
They're the roadmap for what matters in 2026.

---

## **Section III: Case Study - NomNom (6-7 min)**

==================================================
SLIDE 5: The Food Journey (4 Features)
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

Here's the food journey—how users actually interact with it.

**Feature 1: Log Food Daily**

You photograph a meal. Snap a picture. NomNom's food recognition agent identifies what
you ate and how much. Then it searches nutrition databases to get the breakdown: calories,
carbs, protein, fat. Done. Logged. Takes seconds.

**Feature 2: Food Rating + Recommendation**

After you eat, you rate the meal. Was it satisfying? Healthy? Then NomNom uses your
profile—your health goals, your dietary preferences, your eating history—to recommend
what to do next.

"You're getting too many carbs this week. Next meal, try protein-heavy."

Or: "Your glucose patterns suggest eating earlier helps your energy. Try lunch at 11:30."

Personalized, because it knows you.

**Feature 3: Weekly & Monthly Recap with Analytics**

Every week, every month, NomNom shows you the trends. Total calories. Macro breakdown.
Line plots over time showing your actual eating patterns. You see: am I eating healthier?
Am I trending toward my goals? The data is yours.

**Feature 4: Interactive Chatbot**

But sometimes a number isn't enough. You want to ask a question.

"Why does my energy dip at 3pm?"
"Should I eat more protein?"
"What happened last Tuesday when my glucose spiked?"

The chatbot answers conversationally. It knows your history. It's personalized to you.

Four user-facing features. But behind them? Four different multi-agent orchestration patterns.
Same agents, different choreography. That's what the next slide shows.

==================================================
SLIDE 6: Architecture - Subagents & Patterns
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

**Feature 2: Rating & Recommendation — Cached + Parallel**

User rates the meal. Orchestrator says: "I already know the food (cached). I already know
the nutrition (cached). What I need now is profile analysis and maybe web context."

Orchestrator runs Profile Agent and Web Search Subagent in parallel. While one analyzes
the user's goals and history, the other looks up nutrition research.

Both finish. Orchestrator routes to Recommendation Engine: "Given their goals, history,
and what we just found, recommend something."

Cached + Parallel. Faster because less sequential waiting.

**Feature 3: Weekly Recap — Aggregation Pipeline**

Scheduled trigger fires: "It's Monday morning. Generate the weekly recap."

Orchestrator says: "History Search, give me everything from the past 7 days."

History Search Subagent returns: all meals, all logged nutrition, all ratings.

Orchestrator routes to Aggregation Agent: "Sum these up. Total calories? Total carbs?
Averages per meal?"

Then Trend Analysis Agent: "What changed week-over-week? Any patterns?"

Then Visualization Agent: "Make line plots. Format the summary."

Sequential pipeline. Each step transforms the data and passes it downstream.

**Feature 4: Chatbot — Routing with Specialists**

User asks: "Why is my glucose spiking?"

Orchestrator receives the query. Query Classification Agent: "What type of question is this?"

Answer: "This is a trend + analysis question."

Orchestrator routes: "History Search Subagent, get their glucose data. Trend Analysis Agent,
find the spikes. Profile Agent, check their eating patterns."

Specialists work independently. Then Synthesizer Agent integrates: "Looking at your data,
glucose spikes correlate with high-carb meals. Here's why..."

Routing pattern. Route to the right specialists. Then synthesize.

**The shared toolkit:**

Food Recognition: Features 1, 2, and chatbot queries about past meals
Web Search: Features 1 (optional), 2, and chatbot general knowledge
History Search: Features 3 and 4 (whenever you need personal data)
Profile Agent: Features 2 and 4 (whenever personalization matters)
Synthesizer: Feature 4 (converting specialist outputs into conversation)

Same agents. Different patterns. That's the power of multi-agent architecture.

==================================================
SLIDE 7: Three Core Challenges & Solutions
==================================================

Building this taught me three hard lessons. Three pillars of any production system.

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

---

## **Section IV: Technical Implementation: Building Reliable Multi-Agent Systems (13-16 min)**

[PLACEHOLDER: Full script for Section IV to be added]

==================================================
SLIDE 11: What is an Agent?
==================================================

[To be added when you provide details]

[Continue with SLIDE 12-26...]

---

## **Section V: Production Reality (4-5 min)**

[PLACEHOLDER: Full script for Section V to be added]

==================================================
SLIDE 27-32: Key Challenges & Next Steps
==================================================

[To be added when you provide details]

---

## **Section VI: Key Takeaways (1 min)**

[PLACEHOLDER: Full script for Section VI to be added]

==================================================
SLIDE 33: Summary
==================================================

[To be added when you provide details]

---

## **Section VII: Q&A (2-3 min)**

[PLACEHOLDER: Full script for Section VII to be added]

==================================================
SLIDE 34: Questions & Discussion
==================================================

[To be added when you provide details]

---

**Last updated:** 2026-08-18
