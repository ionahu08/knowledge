# **NomNom Development: LLM Harnessing Techniques & Multi-Agent Systems**

## **Presentation Frame (30-35 min) - FINAL**

---

## **Main Focus**

- Why LLM harnessing matters & Applications
- How to build Apps with LLM harnessing & Multi-Agent Systems

---

### **I. Opening (2 min)**
- **Who I am & what we're building today**
  - Background: Biostat student × LLM engineering
  - Today's focus
  - Audience takeaway: How to build reliable, production-ready systems using LLMs

---

### **II. Why This Matters: LLM Harnessing (10-11 min)**
(Research | Industry | Practice)

**SLIDE 3: The Gap & Where It Applies (5-6 min)**

- **Interactive Opening:** Ask audience how they use AI now (ChatGPT, Copilot, Cursor, Claude). Listen to 2-3 responses.
- **The Gap:** You use single models as tools. Industry builds multi-agent systems that work in parallel.
- **Job Market Evidence:** AI Engineer roles exploding. SWE/MLE roles plateau. Salary premium for agent architecture.
- **Three Concrete Examples:**
  1. **Biostat Research:** 4 agents in parallel (search + extract methods + extract results + flag limits + synthesize) = hours vs. weeks
  2. **Code Review:** 3 parallel agents (logic, implementation, style) = 30s vs. 90s
  3. **Job Search:** Real case (69 applications, 20 first interviews, 1 job offer via agent workflow, 5.5 months timeline)

**SLIDE 4: Key AI-Engineer Skills for Your Resume & Where to Learn Them (4-5 min)**

Job market keywords (what appears on hiring rubrics):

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

**Why:** Prompt engineering is commodity. These are the differentiators.

**Where to Learn:**
- Claude Code (hands-on, practical)
- Build Reliable AI Systems (CCAF) - structured curriculum

Pick one or both. Focus on these keywords as your learning roadmap.

---

### **III. Case Study: NomNom - Big Picture Overview (6-7 min)**

**A. Vision & Motivation**
- Investigation question: "Why do I feel sleepy after lunch?"
- [PLACEHOLDER: Personal story - what triggered this research question?]
- Multiple interconnected factors: glucose, sleep, nutrition, activity, timing
- Why multi-agent: Single model can't reason across all domains simultaneously

**B. Key Features**
- User takes photo of meal → Orchestrator coordinates 4 parallel specialists
- Metabolic, Sleep, Nutrition, Activity specialists analyze independently
- Synthesizer integrates findings → actionable recommendation
- Connects to your lab's CGM research: Food image timestamps + glucose data = correlation insights
- Result: 50% latency reduction (30s vs 60s), higher quality through specialization

**C. System Architecture Overview**
- High-level design: Orchestrator-Workers topology (centralized control)
- Communication: Star pattern (all through Orchestrator)
- Agent properties: Ephemeral, Specialized, Stateless
- Why this design: simplicity, debuggability, reliability for V1
- (Implementation details covered in Section IV)

---

### **IV. Technical Implementation: Building Reliable Multi-Agent Systems (13-16 min)**

**A. Foundation - LLM to Agent to Multi-Agent (2 min)**
- Define: LLM = stateless function; Agent = LLM + loop + memory + tools
- Problem: Single agent hits 5 limits (bounded memory, attention dilution, latency, single identity, privilege coupling)
- Decision rule: Split work when (benefit of parallelism) >> (communication cost)
- Bridge: Now apply this rule to the design space

**B. Design Space - Choosing Your Architecture (4-5 min)**
- **Control Topology:** Centralized (simple, auditable, bottleneck) vs. Hierarchical (scales, complex) vs. Decentralized (flexible, hard to debug)
- **Communication Topology:** Star (linear scaling, all through orchestrator) vs. Tree (hierarchical layers) vs. Mesh (n² complexity, parallelism)
- **Agent Properties:** Ephemeral vs. Persistent | Specialized vs. Generalist | Stateless vs. Stateful
- **For NomNom:** Why Centralized + Star + Ephemeral/Specialized/Stateless? Applied to specific features (logging, recommendations, chatbot)
- **Named Patterns:** How these dimensions combine: Orchestrator-Workers (your system), Generator-Critic, Pipeline, Router, Debate

**C. Building Blocks - Communication & Schema (2 min)**
- 5 Message Types: Task, Result, Question, Status, Error
- JSON schema enforcement via tool use (prevents model deviation)
- Why it matters: Explicit status prevents silent failures

**D. Making It Reliable - Failures, Bounds & Observability (3-4 min)**
- Failure Modes: cascading, amplification, specification decay—and how to prevent each
- Bounds & Control: token budget, call count, wall-clock timeout, recursion depth limits
- Observability: trace ID, attribution, reproducibility for debugging
- Evaluation: ablation testing, failure taxonomy to prove your system works

**E. Real Implementation - Food Image Processing Pipeline (2-3 min)**
- End-to-end: Photo → Claude Vision API → nutrition DB → macros + timestamp → specialist
- API vs. Custom Model: Why Vision API for V1 (speed to market), custom model for V2 (fine-tuning)
- Data quality impact: Better food logging → better glucose correlation → better research

---

### **V. Production Reality: Key Challenges & Next Steps (4-5 min)**

**A. Scalability Challenges**
- Current: 1 investigation per user at a time
- At scale: 100 users → 400 concurrent agents
- Next steps: Message queuing, rate limiting, or server infrastructure upgrade

**B. Quality & Reliability**
- Current performance: Specialist accuracy ~85-90%, end-to-end ~75-80%
- Challenge: Medical domain is high-stakes
- Next steps: Human-in-the-loop review, confidence thresholds, ablation testing, failure taxonomy

**C. Food Image Recognition**
- [PLACEHOLDER: Specific challenges with Vision API, portion accuracy, lighting, mixed dishes, etc.]
- Next steps: Test with beta users, iterate on edge cases

**D. Cost Economics**
- Current: ~60-70k tokens per investigation (~$0.60)
- At scale: 1000 investigations/day → $600/day API costs
- Next steps: Model optimization, caching, batch processing

**E. Regulatory & Technical Constraints**
- Latency: 30-60s (acceptable for health context)
- Privacy: HIPAA compliance needed for deployment
- Explainability: Must trace decisions through agents
- Model behavior: LLMs hallucinate; need human review layer
- Next steps: Full compliance audit, user testing, deployment plan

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
| II. Why This Matters | 10-11 min |
| III. Case Study (NomNom) | 6-7 min |
| IV. Technical Build | 13-16 min |
| V. Production Reality | 4-5 min |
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
