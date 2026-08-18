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

Let me ask you something to start. Think about your last coding session or
research task. Did you use AI? If so—ChatGPT, Copilot, Cursor, Claude—what
did you actually use it for?

[PAUSE: Listen to 2-3 responses from audience]

So I'm hearing: you're using these as tools. Smart tools, absolutely—but
tools. You ask them a question. You get an answer. Done.

That pattern works for homework, debugging, a one-off analysis. Great for
that use case. And it's where almost all of you are right now.

But here's where it breaks down. Look at what industry is building. Not
tools. Systems.

Right now, you may tend to use one big model for everything. All the thinking
in one place. But companies are building something different: multiple
specialized agents working together. In parallel. Each one expert at one thing.

Why? Because complex problems don't have one expert who knows everything.
A literature review needs someone to find papers AND someone to extract
methods AND someone to spot contradictions. Three different skills. One
person can't do all three well at the same time.

But agents can. Parallel agents.

So here's the gap:

You're thinking "AI as a tool for me."

Industry is thinking "AI as a system for users."

And the job market is paying for it. Right now, AI Engineer roles are
exploding. Even though lots of SWE and MLE roles are plateauing, agent
engineering and LLM systems architecture are where companies are hiring.

Look at three concrete places where multi-agent systems are already working:

First: biostat research. Literature review. You have 100 papers to analyze.

Traditional: you read them yourself. Weeks of work.

Agent system: Four agents run in parallel.
- Agent 1 searches and retrieves papers.
- Agent 2 extracts the methodology and statistical tests.
- Agent 3 extracts the results and identifies contradictions across papers.
- Agent 4 flags limitations.
- Then a synthesizer reads all four and writes your research summary.

All four run in parallel. Not sequentially. Parallel means 30 seconds of
wall-clock time per question instead of 60. And the quality is higher
because each agent is specialized.

Second: code review in industry. Right now, code review is: one person
reads your code and checks for logic AND implementation correctness AND
style violations. That's three different expertise areas lumped into one
review.

What if you split them?

Logic Agent: Is the code doing what the spec says?
Implementation Agent: Is it correct? Will it crash? Does it handle edge cases?
Style Agent: Does it follow conventions? Is it readable?

Three agents. Run them in parallel. They finish in 30 seconds total, not
90. Quality goes up because each agent is an expert in one lens.

And third: job search. This is real—I actually tested this framework.

You have a job posting. What do you do?

Parse it. Understand what they're asking for. Evaluate whether you're a fit.
Draft a CV tailored to that posting. Draft a cover letter that speaks to
their needs. Revise both. Compile them. Check that they're formatted
correctly.

All of that is independent work. Different expertise areas. So you can
parallelize it.

One agent parses the posting and evaluates your fit. Another drafts your
CV and cover letter in LaTeX. Meanwhile, a third agent researches the
company and looks for what might be missing. Then the drafter revises
based on that feedback. PDFs compile. ATS-check runs to verify what a
parser will actually see.

I used this exact workflow for my own job search. Sixty-nine tailored
applications. Twenty first interviews. One signed job offer. Five and a
half months after I started—June 2026, I'm an AI engineer.

That's what LLM harnessing looks like. Not tools. Systems.

The skill gap is real. The market is hiring. And this workshop teaches
you how to build it.

==================================================
SLIDE 4: How to Build This Skillset: From Basics to Production-Ready
==================================================

So now you know why it matters. How do you start?

Two paths, depending on your goals.

If you're in grad school and thinking PhD:

Multi-agent systems are an emerging research frontier. This is where research
is moving. And the skills you build here—evaluation methods like ablation
testing, failure taxonomy, production design patterns—these directly apply
to thesis projects.

More importantly: publications are increasingly featuring agentic systems.
"We built an AI agent for X problem" is becoming a core research contribution.

Learning this now locks in three skills: system design thinking, reliability
patterns, and production-grade architecture. Those are rare in academia.

If you're thinking industry or job search:

Prompt engineering is now table-stakes. Everyone can do it. You ask ChatGPT
a question and get an answer. That's commodity.

But agent engineering? That's the premium skill. Rare. Valuable.

Companies are actively hiring for three things: AI product engineering—
how do you ship AI to real users? Agent research—how do you design systems
that are reliable? LLM systems architecture—how do you scale this?

When you go to interview, the difference is stark. "I've used ChatGPT a lot"
is expected. "I built and deployed a multi-agent system" is rare and valuable.
This workshop gives you exactly that portfolio piece.

How do you get started? Two resources:

First: Claude Code from Anthropic. This is what I used to build NomNom.
It's a development environment for AI agents. You can iterate fast, test
ideas quickly, and actually deploy them.

Second: If you want a structured curriculum, take the Build Reliable AI
Systems course from Anthropic (often abbreviated CCAF). It covers the exact
same ground as this workshop but at much greater depth. Multi-agent
architecture, production patterns, evaluation methods. Six weeks, very
thorough.

Why now? LLM capabilities have started to plateau. Five years ago, the race
was "who has the best model?" But now Claude, ChatGPT, Gemini—they're all
pretty good. The differentiation is moving to architecture. How do you
orchestrate multiple models? How do you handle failures? How do you evaluate
reliability?

This skillset is rare. The market is hiring for it. And 2026 is exactly when
this transition is happening.

That's the "why" and "how" in one package.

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
