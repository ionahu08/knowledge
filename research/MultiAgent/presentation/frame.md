# **NomNom Development: LLM Harnessing Techniques & Multi-Agent Systems**

## **Presentation Frame (30-35 min) - FINAL**

---

## **Main Focus**

- Why LLM harnessing matters & Applications
- How to build Apps with LLM harnessing & Multi-Agent Systems

---

## **Navigation (added 2026-08-18)**

- Slide 2 = Today's Focus & Roadmap, no section highlighted.
- The same roadmap replays as a divider before each section with that section's row highlighted: slides 3 (II), 6 (III), 11 (IV), 28 (V), 31 (VI), 33 (VII). Each divider is a 5-10 second signpost.
- Deck total: 34 slides (28 content + 6 dividers; axis-1 merged, Section-V condensed, photo-pipeline dropped). Renumbered sequentially on 2026-08-18 (original had duplicate SLIDE 10 and SLIDE 24 numbers; Section III restructured to 4 slides; Three Core Challenges moved to slide 31).

---

### **I. Opening (2 min)**
- **Who I am & what we're building today**
  - Background: Biostat student × LLM engineering
  - Today's focus
  - Audience takeaway: How to build reliable, production-ready systems using LLMs

---

### **II. Why This Matters: LLM Harnessing (10-11 min)**
(Research | Industry | Practice)

**SLIDE 4: The Gap & Where It Applies (5-6 min)**

- **Interactive Opening:** Ask audience how they use AI now (ChatGPT, Copilot, Cursor, Claude). Listen to 2-3 responses.
- **The Gap:** You use single models as tools. Industry builds multi-agent systems that work in parallel.
- **Job Market Evidence:** Native chart from Indeed Hiring Lab AI Tracker (CC BY 4.0): share of US postings mentioning AI nearly doubled Aug 2025 - Jul 2026 (3.2% -> 6.3%). Salary-premium chart removed.
- **Three Concrete Examples:**
  1. **Biostat Research:** 4 agents in parallel (search + extract methods + extract results + flag limits + synthesize) = hours vs. weeks
  2. **Code Review:** 3 parallel agents (Agent 1 logic, Agent 2 implementation, Agent 3 style) = 30s vs. 90s
  3. **Job Search:** Real case (69 applications, 20 first interviews, 1 job offer via agent workflow, 5.5 months timeline)

**SLIDE 5: Key AI-Engineer Skills for Your Resume & Learning Sources (4-5 min)** — CONFIRMED

Job market keywords (ATS-screening keywords; representative, not complete):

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

**Pharma anchor:** Pfizer "AI Data Engineer: LLMs / Agentic Systems" JD (job #4952924) asks for these exact keywords (cited panel on slide; optional screenshot from live mirror).

**Learning Sources:** Anthropic courses + Claude Certified Architect path, free at anthropic.skilljar.com (screenshots on slide).
**Key message:** The certificate is not the purpose; systematic learning of LLM harnessing is.

---

### **III. Case Study: NomNom - Big Picture Overview (6-7 min)** — SLIDES 7-10 CONFIRMED

**SLIDE 7: Three Key Features** (screens: NomNom02/03, 06/07, 08; light/dark/light cards)
1. Log Food: photo -> recognition -> nutrition breakdown, auto-logged
2. Weekly / Monthly / 6M Recap: narrative wins & improvements + macro trend lines vs targets
3. Health Chatbot: multi-specialist investigation ("Why do I feel sleepy after lunch?")
- Opening hook: the sleepy-after-lunch question; one model failed; architecture > model
- (Rating & Recommendation removed as standalone feature 2026-08-18)

**SLIDE 8: Inside the App** (screens: NomNom04/05/09)
- Food Diary calendar + daily view (calorie ring, macro targets, entries)
- Health profile: goal, biometrics, allergies, medical conditions = the personalization layer
- "Same question, different user: different answer"

**SLIDE 9: One Toolkit, Three Orchestration Patterns**
- Table: Log Food = Sequential | Recap = Aggregation | Chatbot = Routing w/ Specialists
- Shared-subagent matrix: 5 reusable subagents across 3 features
- Key: the pattern choice, not the agents, is the design decision

**SLIDE 10: The Three Patterns, Visualized**
- Flow diagrams for all three patterns (routing fan-out = the multi-factor investigation)
- Cross-cutting techniques card: caching (compute once at log time) + parallelism
- (Absorbs the removed Cached+Parallel pattern as techniques, not a feature)

**NOTE:** "Three Core Challenges & Solutions" (reliability / quality / cost results) moved to open Section V as SLIDE 31.

---

### **IV. Technical Implementation: Building Reliable Multi-Agent Systems (13-17.5 min)**

**Section Overview (1 min)** — SLIDE 12 CONFIRMED
- A-E path with time chips; B (Design Space) and D (Reliability) flagged as the meat
- 17 slides, 13.5-17.5 min

**A. Foundation - LLM to Agent to Multi-Agent (2 min)** — SLIDES 13-15 CONFIRMED
- SLIDE 13: LLM = stateless function vs. Agent = LLM + harness (loop diagram); "10 turns = 1 agent x 10 calls, not 10 agents"
- SLIDE 14: 5 limits as rows with NomNom examples (bounded memory, attention dilution, latency, single identity, privilege coupling)
- SLIDE 15: Decision rule as formula banner + two verdict cards with common-scale duration bars (NomNom: SPLIT; homework: DON'T)
- Bridge: Now apply this rule to the design space

**B. Design Space - Choosing Your Architecture (4-5 min)**
- **SLIDE 16 (CONFIRMED):** Design space overview: 3 orthogonal axes with mini topology glyphs; NomNom's position gold-marked
- **SLIDE 17 (CONFIRMED, merged):** Axis 1 Control: tradeoff table (scaling ~50-agent bottleneck / debuggability / failure behavior) + verdict; switch to Hierarchical at ~50+
- **SLIDE 18 (CONFIRMED):** Axis 2 Communication: same table shape (links n-1 vs n(n-1)/2 / logging / hub load); "communication follows control"
- **SLIDE 19 (CONFIRMED):** Axis 3 Properties: 3 versus-rows (Ephemeral/Specialized/Stateless picks vs fair alternatives); "fixing your random seed" analogy for stateless
- **For NomNom:** Why Centralized + Star + Ephemeral/Specialized/Stateless? Applied to specific features (logging, recommendations, chatbot)
- **SLIDE 20 (CONFIRMED):** Named patterns derived from the axes (derivation strip -> Orchestrator-Workers); mini-cards for Generator-Critic / Pipeline / Router / Debate with NomNom callback tags
- **SLIDE 21 (CONFIRMED):** One real investigation, steps 1-5 with actual specialist findings and the synthesized answer; 30s vs 60s timing chip

**C. Building Blocks - Communication & Schema (2 min)** — SLIDE 22 CONFIRMED
- 5 message types with real examples; ERROR row highlighted as the Part-D segue
- Anthropic tool-use wire diagram embedded (source-attributed)
- Schema enforcement via tool use: no deviation, no silent failures, automatic routing

**D. Making It Reliable - Failures, Bounds & Observability (3-4 min)** — SLIDES 23-25 CONFIRMED
- SLIDE 23: 3 failure-mode story columns (cascading / amplification / decay), each with a PREVENT footer; "in code failures throw; in agents they're silent"
- SLIDE 24: 4 bound cards (100k tokens / 10 turns / 60s / depth 1); "bounded failure is recoverable; unbounded failure is a bill"
- SLIDE 25: trace-ID terminal excerpt, attribution blame-stack, replay steps; stateless-agents callback
- (Evaluation/ablation content: covered in Section V results, not a separate Part-D slide)

**E. Real Implementation (2-2.5 min)** — SLIDES 26-28 CONFIRMED
- SLIDE 26: 3-layer stack (iOS / Backend gold-bordered w/ semantic tool chips / PostgreSQL+pgvector); "everything from Parts A-D is one box"; security-by-structure card
- SLIDE 27: repo tree (CLAUDE.md + rules/ + iterations/ w/ PLAN, PHASES, BUGLOG, SUMMARY); two real BUGLOG entries; "context preservation, not project management"
- (SLIDE 28 DROPPED 2026-08-19: pipeline redundant with slides 9-10 + slide-7 screens; portions/CGM points parked in slide 30 speaker notes for Q&A)
- **E.1 (original): System Architecture** - Three layers (iOS → Backend → Database) + semantic tools (Claude, Cache, Embeddings)
- **E.2: Development Workflow** - CLAUDE.md (context), iterations/ (features), BUGLOG.md (continuity lifeline)

---

### **V. Production Reality: Key Challenges & Next Steps (4-5 min)**

**SLIDE 29 (opens the section): Three Core Challenges & Solutions (What We Achieved)** — CONFIRMED; moved from Section III
- Reliability: LLM harness -> crashes near zero across 10,000+ calls
- Quality: 150-meal eval set + rubrics + independent judge -> 81% success
- Cost & latency: routing + caching + parallelization -> 4x cheaper, 60s -> 18s

**SLIDE 30: Still Hard: Future Considerations** — CONFIRMED; single ~20s slide (condensed from 5 planned slides 2026-08-18)
- Six compact cards: scalability (400 agents @ 100 users) / quality at stakes (human-in-the-loop) / vision robustness / cost (~$0.60 per investigation) / privacy & HIPAA / hallucination + explainability upside
- "Engineering problems with known levers, not research mysteries"

---

### **VI. Key Takeaways (1 min)** — SLIDES 31-32 CONFIRMED
- SLIDE 31: divider (VI highlighted)
- SLIDE 32: "The Talk in Ten Points": section-structured takeaways (II: 1-3 why it matters / III-IV: 4-8 the how, incl. silent-failures + decision rule / V: 9-10 results & responsibility) + closing line: "the harness is the skill, and it's learnable" (restructured 2026-08-19)

### **VII. Q&A (2-3 min)** — SLIDES 33-34 CONFIRMED
- SLIDE 33: divider (VII highlighted)
- SLIDE 34: Questions? + 4 prompt cards (architecture / harnessing / food images & CGM / career gold-bordered) + thank-you footer

---

## **Time Breakdown**

| Section | Time |
|---|---|
| I. Opening | 2 min |
| II. Why This Matters | 10-11 min |
| III. Case Study (NomNom) | 6-7 min |
| IV. Technical Build | 13-17.5 min |
| V. Production Reality | 4-5 min |
| VI. Takeaways | 1 min |
| VII. Q&A | 2-3 min |
| **TOTAL** | **37-43 min** |

**To compress to 30-32 min:**
- Cut IV.B patterns detail: -1 min
- Cut IV.D evaluation example: -0.5 min
- Skip IV.E.2 (BUGLOG details, mention briefly): -1 min
- Compress III.C applications: -1.5 min
- **Result: 32-34 min** ✅

---

**Last updated:** 2026-08-18 (ALL 34 SLIDES CONFIRMED; photo-pipeline dropped 2026-08-19; deck complete; 34-slide scheme; deck: NomNom_UCLA_Biostat.pptx via build_deck.js)
