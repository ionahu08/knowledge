# **NomNom Development: LLM Harnessing Techniques & Multi-Agent Systems**

## **Presentation Frame (25-35 min) - FINAL**

---

### **I. Opening (2 min)**
- **Who I am & what we're building today**
  - Background: Biostat student × LLM engineering
  - Today's focus: **LLM harnessing techniques**, with multi-agent systems as the core architecture
  - Audience takeaway: How to build reliable, production-ready systems using LLMs

---

### **II. The Problem & Solution (6-7 min)**

**A. NomNom: Why Build It?**
- [PLACEHOLDER: Your story here - what triggered the idea? Personal experience? Research inspiration?]
- Context: Health/nutrition decision-making is complex, multi-faceted

**B. What NomNom Does (Features)**
- User takes photo of meal → Nutrition specialist identifies food items, estimates portions, extracts macros
- Connects to your lab's research: Image timestamps + CGM data → correlation analysis for glucose-food relationships
- 4 specialists analyze independently: Metabolic, Sleep, Nutrition, Activity
- Synthesizer integrates findings → actionable recommendation
- User-facing: Structured input (image or manual), explainable output

**C. High-Level Architecture**
- *[Simple diagram: User → Orchestrator → {Metabolic, Sleep, Nutrition, Activity} → Synthesizer → User]*
- Centralized topology (one coordinator, stateless specialists)
- Why this design: simplicity, debuggability, scalability for V1

**D. Today's Main Topic: LLM Harnessing**
- NomNom is a **case study in LLM harnessing techniques**
- Not just "using Claude," but architecting reliable systems with it
- Multi-agent systems = the architecture pattern we use to demonstrate these techniques

---

### **III. Why This Matters: LLM Harnessing in Research, Industry & Applications (10-11 min)**

**A. For PhD Research (2 min)**
- Multi-agent systems = emerging research frontier
- Skills you build here directly applicable to thesis projects
- Example: How do you evaluate multi-agent systems reliably? (Ablation testing, failure taxonomy, offline vs. online)
- Research publications: "We built an agentic system for X problem" is increasingly common

**B. For Industry & Job Search (2 min)**
- "Prompt engineering" is table-stakes; **agent engineering is the premium skill**
- Companies hiring for: AI product engineering, agent research, LLM systems architecture
- This project demonstrates: systems thinking + reliability + production-readiness
- Job market signal: "I've shipped a multi-agent system" > "I've used ChatGPT"

**B2. Current vs. Industrial Practice: The Agent Gap (3 min)**

*Where you are now (probably):*
- Most of you use ChatGPT/Gemini as **"smarter autocomplete" or "Q&A bot"**
  - Debug error messages, research questions, homework help (when allowed)
- Why? Three reasons:
  1. **Paywall:** Claude Code requires subscription
  2. **Scale doesn't demand it:** School assignments are small
  3. **Policy restrictions:** Many courses limit AI usage

*Where industry is:*
- Companies need **agents, not chatbots**
- Job postings for "AI Engineer" / "AI Solution Engineer" require:
  - [PLACEHOLDER: Job description screenshots showing agent/system architecture skills needed]

*The gap:*
- You're thinking "AI as a tool for homework"
- Industry is thinking "AI as a system to ship to users"
- This workshop closes that gap

**C. Everyday Applications: Where Multi-Agents Solve Real Problems (2-3 min)**

*Three concrete examples:*

1. **Application Development:** Code review pipeline (writer agent → implementation checker → style reviewer)
2. **Research Tool:** Paper analysis (extract methods → extract results → extract limitations → synthesis)
3. **Job Search Assistant:** Parse job → extract requirements → match resume → rank fit → suggest cover letter

*Why agents work here:* Independent subtasks, transparent scoring, explainable recommendations

**D. How to Build This Skillset (1-2 min)**

*Two resources to close the gap:*

1. **Anthropic Claude Code + Documentation** — Your development platform for building with LLMs
2. **Course: Build Reliable AI Systems (CCAF)** — Structured curriculum on multi-agent architecture + evaluation

*Why learn now:* LLM capabilities plateau; differentiation = architecture + reliability. This skillset is rare and valuable.

---

### **IV. The Technical Build: LLM Harnessing in Practice (13-16 min)**

**A. Foundation - Agent to Multi-Agent (2-3 min)**
- LLM = stateless function; Agent = LLM + tool + memory + loop
- Single agent hits 5 limits: bounded memory, attention dilution, latency, single identity, privilege coupling
- Decision rule: Split work when (benefit of parallelism) >> (communication cost)
- Why multi-agent: Parallelize independent work, compartmentalize expertise, reduce latency

**B. Design - How to Structure Multi-Agent Systems (4-5 min)**
- Control Topology: Why Centralized? (vs. Hierarchical/Decentralized)
- Communication: Why Star? (natural consequence of centralized)
- Agent Properties: Ephemeral, Specialized, Stateless
- Named Patterns: Orchestrator-Workers (your system), Generator-Critic, Pipeline, Router, Debate

**C. Interface & Communication Contract (2 min)**
- 5 Message Types: Task, Result, Question, Status, Error
- Schema enforcement via tool use
- Why it matters: Prevents silent failures via explicit status reporting

**D. Reliability - Preventing & Detecting Failures (3-4 min)**
- Failure Modes: cascading, amplification, decay
- Bounds & Control: token budget, call count, wall-clock timeout, recursion depth
- Observability: trace ID, attribution, reproducibility
- Evaluation: ablation baseline, failure taxonomy

**E. Deep Dive - Food Image Processing (2-3 min)**
- User photo → Claude Vision API → nutrition database → macros + timestamp → Metabolic specialist
- Why: Vision API vs. custom model (speed to market)
- Why it matters for CGM research: Better data quality

---

### **V. Limitations & Real-World Constraints (4-5 min)**

**A. Scalability**
- Current: 1 investigation per user
- Challenge: 100 users → 400 concurrent agents
- Solution: Message queuing, rate limiting, or higher server costs

**B. Quality & Reliability**
- Specialist accuracy: ~85-90%. End-to-end: ~75-80%
- Challenge: Medical domain is high-stakes
- Mitigation: Human-in-the-loop, confidence thresholds, ablation testing

**C. Food Image Recognition Challenges**
- [PLACEHOLDER: Add specific challenges with food image processing, Vision API limitations, portion estimation accuracy, etc. Will fill in details later]

**D. Cost & Economics**
- Token-per-investigation: ~60-70k tokens (~$0.60 at current API pricing)
- At scale: 1000 investigations/day → $600/day in API costs

**E. Other Production Constraints**
- Latency: 30-60s (appropriate for health decisions)
- Data privacy: HIPAA compliance required
- Explainability: Regulatory requirement if positioning as medical advice
- Model reliability: LLMs hallucinate—need extensive testing + human review layers

---

### **VI. Key Takeaways (1 min)**

1. **LLM harnessing is architecture, not just prompting** — Design decisions determine reliability
2. **Multi-agent systems solve real problems** — But only if designed with production gotchas in mind
3. **Evaluation is non-negotiable** — Ablation, failure taxonomy, offline/online testing separate research from shipping
4. **For biostat + health data** — Regulation, liability, user trust, and human oversight matter from day 1

---

### **VII. Q&A (2-3 min)**

- Architecture questions ("How would you scale this?" "Could you use a single model?")
- LLM harnessing questions ("What if a specialist fails?" "How do you handle hallucinations?")
- Food image & CGM integration ("How correlate timestamps with CGM?" "What about image quality?")
- Career/learning questions ("Where do these skills apply?" "What should I learn next?")

---

## **Time Breakdown**

| Section | Time |
|---|---|
| I. Opening | 2 min |
| II. Problem & Solution | 6-7 min |
| III. Why This Matters | 10-11 min |
| IV. Technical Build | 13-16 min |
| V. Limitations | 4-5 min |
| VI. Takeaways | 1 min |
| VII. Q&A | 2-3 min |
| **TOTAL** | **36-42 min** |

**To compress to 30-32 min:**
- Cut IV.B patterns detail: -1 min
- Cut IV.D evaluation example: -0.5 min
- Cut IV.E food image deep dive (move to Q&A): -2 min
- Compress III.C applications: -1.5 min
- **Result: 31-33 min** ✅

---

**Last updated:** 2026-08-18
