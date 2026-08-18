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
Parse job posting, evaluate fit, draft CV and cover letter, research company,
get feedback, revise, compile PDFs, ATS-verify. One drafter agent + one reviewer
agent working in parallel. I used this workflow for 69 tailored applications,
20 first interviews, 1 job offer. Hired as AI engineer in 5.5 months (June 2026).

That's LLM harnessing. Not tools. Systems. The skill gap is real. Market is
hiring. This workshop teaches you how to build it.

==================================================
SLIDE 4: Key AI-Engineer Skills for Your Resume & Where to Learn Them
==================================================

I want to show you what skills matter for an AI-engineer resume—not teach
all of them today (that would take weeks), but show you what to focus on and
where to learn them. Four skill clusters:

**Core Architecture:** Multi-agent design. Centralized vs. hierarchical topology?
Star communication vs. tree vs. mesh? These choices lock in reliability.

**Reliability & Production:** Failure prevention. Bounds and safety controls
(token budgets, timeouts, recursion limits). Observability—tracing, logging,
reproducibility. How to debug when something breaks.

**Evaluation & Verification:** Ablation testing (prove multi-agent wins).
Failure taxonomy (categorize errors, prioritize fixes). Offline and online
evaluation. This separates shipped systems from demos.

**Real-World Implementation:** Schema design and communication contracts. Cost
optimization. Handling LLM quirks—hallucinations, context limits. Pragmatic
stuff that matters when you deploy.

Why these matter: Prompt engineering is commodity. Agent engineering is the
rare skill. For research: agentic systems are the emerging frontier. For industry:
companies actively hire for this.

Market timing: Five years ago it was "who has the best model?" Claude, ChatGPT,
Gemini are all good now. Differentiation moved to architecture. This skillset
is rare. 2026 is when this shift is happening.

**Getting started—two resources:**

Claude Code (Anthropic): Development environment. I used it for NomNom. Fast
iteration, test quickly, actually deploy.

Build Reliable AI Systems (CCAF): Structured curriculum. Same material but
deeper. Production patterns, evaluation frameworks, architecture. Six weeks,
comprehensive.

Pick one or both depending on your style. Either path gets you these skills.

---

## **Section III: Case Study - NomNom (6-7 min)**

[PLACEHOLDER: Full script for Section III to be added]

==================================================
SLIDE 8: The Challenge: Complex Health Decisions
==================================================

[To be added when you provide details]

==================================================
SLIDE 9: NomNom: The Solution
==================================================

[To be added when you provide details]

==================================================
SLIDE 10: High-Level Architecture
==================================================

[To be added when you provide details]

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
