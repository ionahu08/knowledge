# Personal Projects - Learning & Implementation Record

## Overview

This folder contains personal projects where you learn through building. Each project lives in its own subfolder (e.g., `kuailive_multistage/`, `NomNom/`) and follows a four-file pattern: `qa.md` (learning record), `core.md` (consolidated knowledge), `trajectory.md` (learning progression), and `weakness.md` (gaps and misconceptions).

**Key principle:** Learning is inseparable from building. As you implement, you discover what you don't understand. This knowledge base captures that journey.

## Important Constraints

**Do NOT use deep-research skill** - It consumes tokens very quickly (entire budget in short time). Use regular Agent with targeted searches instead.

---

## Q&A ↔ Core Knowledge Rule

### The Relationship

**qa/:** Raw questions as asked, answers as discovered (chronological, unstructured)
- Captures thinking process, uncertainties, iterative refinement
- Questions may be narrowly scoped or specific to one implementation detail
- Answers contain context about when/why the question arose

**core/:** Comprehensive knowledge system, organized hierarchically (structured, pedagogical)
- Synthesizes Q&A insights into coherent mental models
- Groups related questions under unified topics
- Rewritten for clarity, reference, and completeness

### The Rule

**Core must include all Q&A topics, but reorganized and expanded:**

1. **Every Q&A topic must map to core content**
   - If a Q asks about task weighting strategy, core must have a section on weighting
   - If a Q asks about cold-start, core must explain cold-start handling
   - If a Q reveals a misconception, core must clarify the correct concept

2. **Core extends Q&A with structure**
   - Q&A: "How do I handle class imbalance?" → scattered context
   - Core: "Class Imbalance" section with: definition → why it matters → quantification → solutions (inverse frequency, loss-weighted, focal loss) → when to use each → examples
   - Core adds missing prerequisites, diagrams, worked examples

3. **Q&A provides grounding; Core provides system**
   - Core should cite Q&A topics that informed each section
   - Use footnotes like `*Consolidates: [[Q-topic-title]]*` to trace back to Q&A

4. **When to update Core from Q&A:**
   - After ~5-10 related Q&As on a topic, batch consolidate into core
   - Don't wait for all Q&As; consolidate incrementally as arcs complete
   - When Q&A reveals a gap in core, fill it immediately

**Example workflow:**
```
Q1: "How to detect task conflicts?" → Core section: Detecting Negative Transfer
Q2: "What causes gradient imbalance?" → Core: Gradient Flow in Multi-Task Learning
Q3: "How to fix imbalance?" → Core: Task Weighting Strategies
Q4: "Which weighting method to use?" → Core: Decision Framework (equal vs inverse vs loss-weighted)

Result: Q&A questions → Core section "Multi-Task Learning: Task Conflicts & Weighting"
```

## The Four-File Pattern

### `qa.md` - Append-only learning record
- **Purpose:** Preserve what you learned while building, chronologically
- **Rule:** Never rewrite or delete entries, even when superseded
- **Why:** Shows your actual learning journey; old entries provide context for newer understanding

**Entry format:**
```markdown
### <short title>

> **Q:** <the question, as you asked it>

<answer - intuition first, then technical details>

*Context: <what you were building when this question arose>*
*Source: <code exploration / debugging / design decision / external reference>*
```

### `core.md` - Consolidated project knowledge
- **Purpose:** Textbook-shaped synthesis of what you've learned, organized for reference
- **Rule:** Freely rewritable and restructurable (provenance stays in qa.md)
- **When to consolidate:** Batch when an arc completes (~5+ coherent qa.md entries forming one story)

**Requirements:**
1. **Closed over qa.md** - Nothing enters core.md that isn't grounded in a Q&A entry
2. **Intuition-first** - Lead with mental models and *why* before technical details
3. **Project-specific** - Concrete to your implementation, not abstract
4. **Consolidates footnotes** - Each section ends with `*Consolidates: [[qa-name]]*` listing sources
5. **Draft marker** - Include banner until reviewed: `> **DRAFT - not yet reviewed.** All sections consolidated YYYY-MM-DD. Reshape freely until structure matches your understanding; the banner comes off at your direction.`

### `trajectory.md` - Your learning progression
- **Purpose:** Map what you've learned, what's still unclear, and how concepts connect
- **Rule:** Minimal and focused on *your* learning pattern (sequence, prerequisites, your thinking style)
- **When to update:** After each qa.md entry or consolidation

**Sections to include:**
- **Learning sequence** - What you understood first, what built on it
- **Prerequisites** - What you had to grasp before moving forward
- **Your thinking style** - How you learn best (examples before formulas? visual diagrams? code first?)
- **Open questions** - What you still don't fully understand
- **Connections** - How concepts relate across the project

### `weakness.md` - Learning gaps and misconceptions
- **Purpose:** Track concepts, distinctions, or skills that are hard to grasp or require repeated explanation
- **Rule:** Auto-detected by Claude during teaching; also manual entries when you notice something fragile
- **When to update:** After each module checkpoint or when you struggle with a concept

**Entry format:**
```markdown
### <concept name>

**The confusion:** <what was hard or counterintuitive>

**What helped:** <explanation, analogy, code example, or approach that clicked>

**Status:** [in-progress | resolved]
```

---

## Discipline Rules

### The closure principle
- Nothing enters the knowledge base that isn't grounded in your actual learning
- Consolidation reorganizes what you've learned; it never introduces new material
- Empty slots (like "how to optimize the retriever") stay empty until you actually learn them

### Terminology kept distinct
- Use consistent technical terms throughout all files
- Define each term the first time it appears in core.md
- qa.md uses terms naturally as you encountered them; core.md standardizes

### Notation & Formatting Rules
- **No LaTeX** - Use plain text: write "log(1/p)" not "$\log(1/p)$"
- **Plain ASCII only** - No special characters, em-dashes, arrows as glyphs. Use `-`, `->`, `<-` instead
- **Plain language** - Write to be understood fast, not to sound expert

### Plain Language Guidelines

**Rule:** Write to be understood fast. Keep technical terms. Cut literary ones.

- A technical term carries real meaning (idempotent, orchestrator, retrieval). Keep it; define first use.
- A literary term only carries tone (amputate, calcify, smuggle). Cut it.

**How to write:**
- One idea per sentence. Short sentences.
- Common word over rare word (use, not utilize; show, not demonstrate)
- Active voice. Say who does what.
- Concrete first, then general rule.
- No stacked clauses. If a sentence has three commas, split it.
- Skip clever constructions.

---

## Workflow

### During Building & Learning (Live phase)

1. **Live clarification** - As you build, questions arise
   - You encounter a problem, design decision, or confusion
   - Ask me a question; I explain and we iterate
   - You explore code, test ideas, push back
   - Only when you're satisfied, move to step 2

2. **Logging to qa.md** - Once you understand
   - I write the entry with your original question (verbatim)
   - The settled explanation captures your understanding
   - This locks in the learning moment

### Module Checkpoints (Interview-Style Verification)

**Rule:** At the end of every significant learning arc, I ask **open-ended checkpoint questions** (no fixed count) that mirror MLE interview topics before moving forward.

**Question categories I use:**
1. **Conceptual** - "Why does X work? What's the mental model?"
2. **Trade-offs** - "If you changed parameter A, what happens to B and C?"
3. **Design decisions** - "Would you use architecture X or Y? Why this one?"
4. **Debugging** - "You measured metric drop. What could cause it? How to diagnose?"
5. **Teach-back** - "Explain this to a junior engineer (no context assumed)"
6. **Cross-domain** - "How does this concept relate to [other concept]?"
7. **Production** - "How would you deploy this under constraint X?"
8. **Edge cases** - "When would this approach fail? What breaks?"

**Question format:**
- Open-ended (not yes/no or multiple choice)
- Reveal gaps (can you explain it, not just recall it?)
- Test depth (do you understand implications and tradeoffs?)
- Encourage articulation (can you teach it clearly?)

**How questions are used:**
- As many questions as needed to cover important topics (not fixed count)
- Each question tests understanding via multiple angles
- Wrong/shaky answer → re-teach that section, re-ask
- Anything that needed re-teaching → goes to `weakness.md` (e.g., "Class imbalance: confused about pos_weight formula, fixed by working through gradient flow")

**Key difference from fixed "5 questions":**
- Interview questions naturally reveal what you understand vs what you've memorized
- Open-ended allows follow-ups: "Tell me more" or "Give an example"
- Depth-first: one concept deeply understood beats five concepts shallowly tested

### When You Request Consolidation

3. **Update trajectory.md** - Document your learning progression
   - Where does this knowledge sit in basic → complex chain?
   - What prerequisites did it build on?
   - What future learning does it enable?
   - Reflect your actual learning pattern

4. **Consolidate to core.md** - Batch when an arc (~5+ Q&As) completes
   - Reorganize pedagogically (not chronologically)
   - Group related concepts thematically
   - Each section ends with `*Consolidates: [[qa-name]]*`
   - Structure for reference, not for learning order

5. **Polish core.md** - Rewrite freely until structure fits
   - Reorganize sections
   - Rewrite explanations
   - Add connections between concepts
   - Remove draft banner when satisfied

---

## Study Plans (For Project Learning)

### When writing study plan modules:

**Structure:** Each module follows a consistent pattern
```
# Module X: Topic Name
- Learning Objectives (what will you understand by the end?)
- Part 1, 2, N... (teach the concept)
  - Examples, diagrams, walkthrough
  - Connect to user's specific system where possible
- Checkpoint Questions (interview-style, see "Module Checkpoints" above)
  - Open-ended, no fixed count
  - Cover conceptual, trade-offs, design, debugging, teach-back, cross-domain, production, edge cases
```

**Depth over breadth:**
- One concept understood deeply > five concepts memorized
- Each module should enable answering related questions beyond just that module
- If a question makes the user think hard, it's a good question

**Recovery after context window compaction:**
- Study plan structure lives in `study_plan/` folder (persistent across contexts)
- TOC (`00-TOC.md`) is canonical reference for module organization and status
- New modules (05-17) follow interview-question format from day 1 (not 5-question constraint)
- When context resets, load TOC to understand: what's complete (01-04 with old format), what's in-progress, what's pending

### Organization of study_plan/ folder:
```
study_plan/
├── 00-TOC.md           (CANONICAL: lists all modules, status, organization)
├── 01-04-*.md         (Phase 1: complete, old 5-question format)
├── 05-17-*.md         (Phases 2-7: to be written, interview-question format)
└── README.md          (optional: workflow notes)
```

**When resuming a project:**
1. Check `00-TOC.md` for status (which modules complete, which pending)
2. Use interview-question format for new modules (05+)
3. Keep old format for existing 01-04 (don't retroactively change)

---

## Folder structure per project

Each project subfolder follows this pattern (organized by topic, same as study plan):

```
projects/{PROJECT}/
├── trajectory.md                    (learning progression - stays single file, minimal)
├── study_plan/                      (learning roadmap)
│   ├── 00-TOC.md
│   ├── 01-XX.md
│   └── ...
├── qa/                              (learning record - Q&As split by topic)
│   ├── 00-INDEX.md                 (list of all Q&A entries + topics)
│   ├── 01-foundation-theory.md     (Q&As from modules 1.1-1.4)
│   ├── 02-data-pipeline.md         (Q&As from module 2.x)
│   ├── 03-retrieval-stage.md       (Q&As from modules 3.1-3.9)
│   ├── 04-ranking-stage.md         (Q&As from modules 4.1-4.11)
│   ├── 05-re-ranking.md            (Q&As from module 5.x)
│   ├── 06-evaluation-production.md (Q&As from modules 6.x)
│   └── 07-reflection.md            (Q&As from modules 7.x)
├── core/                            (consolidated knowledge - split by topic)
│   ├── 00-INDEX.md                 (canonical reference index + structure)
│   ├── 01-foundation-theory.md     (textbook for part 1)
│   ├── 02-data-pipeline.md         (textbook for part 2)
│   ├── 03-retrieval-stage.md       (textbook for part 3)
│   ├── 04-ranking-stage.md         (textbook for part 4)
│   ├── 05-re-ranking.md            (textbook for part 5)
│   ├── 06-evaluation-production.md (textbook for part 6)
│   └── 07-reflection.md            (textbook for part 7)
├── weakness/                        (learning gaps - split by topic)
│   ├── 00-INDEX.md                 (tracked gaps index + status)
│   ├── 01-foundation-theory.md     (gaps in part 1 concepts)
│   ├── 02-data-pipeline.md         (gaps in part 2 concepts)
│   ├── 03-retrieval-stage.md       (gaps in part 3 concepts)
│   ├── 04-ranking-stage.md         (gaps in part 4 concepts)
│   ├── 05-re-ranking.md            (gaps in part 5 concepts)
│   ├── 06-evaluation-production.md (gaps in part 6 concepts)
│   └── 07-reflection.md            (gaps in part 7 concepts)
├── references/                      (optional: links to code, papers)
│   |-- README.md
│   `-- ...
└── notes/                           (optional: scratch work, design explorations)
    |-- design-*.md
    `-- ...
```

**Why this structure:**
- **Mirrors study plan:** Same topic organization across all files
- **Scalable:** No monolithic files (easy to navigate, search, update)
- **Cross-referenced:** Easy to find related Q&A, core knowledge, and gaps for any topic
- **INDEX files:** Each directory has 00-INDEX.md that lists all entries (helps with navigation and search)

**File purposes:**

**`qa/` folder** - Temporal record of all questions and settled answers (append-only, split by topic)
  - Each file (01-07) corresponds to study plan parts
  - **00-INDEX.md:** Lists all Q&A entries (title, topic, date) for quick lookup
  - Raw learning in chronological order, exactly as asked
  - Each entry: original question (verbatim) + settled answer + context
  - Purpose: *Provenance layer*. Grounds all knowledge in your actual learning journey
  - **Append-only rule:** Never delete or rewrite entries (old entries provide context for new understanding)

**`trajectory.md`** - Your learning *pattern* and *progression* (single file, minimal)
  - What order you understood concepts (basic → complex)
  - What prerequisites you needed
  - Your thinking style: how you learn best, what confuses you
  - **Minimal and focused** on learning order/pattern, NOT comprehensive knowledge
  - Purpose: *Help Claude learn your learning style*. As we work, I learn patterns like: "needs examples before formulas," "confuses X and Y," "learns via code-first"

**`core/` folder** - Consolidated textbook-style knowledge (split by topic, rewritable)
  - Each file (01-07) corresponds to study plan parts (same topics as qa/)
  - **00-INDEX.md:** Canonical reference index (shows structure, which parts have drafts)
  - **Contains more detail** than trajectory.md (formulas, complete explanations, all connections)
  - Reorganized for *efficiency and understanding*, NOT for learning order
  - Shows complete mental model, how concepts relate, all nuances
  - **Project-specific:** grounded in your implementation, not abstract
  - **Draft marker** on each file until reviewed: `> **DRAFT - not yet reviewed.** Structure may change; banner comes off when satisfied.`
  - Purpose: *Reference + comprehensive context*. Helps Claude understand the full scope of what you've learned

**`weakness/` folder** - Concepts that are hard to grasp or need repeated explanation (split by topic)
  - Each file (01-07) corresponds to study plan parts
  - **00-INDEX.md:** Index of all tracked gaps with status (in-progress | resolved)
  - Tracks what didn't work, what helped, current status
  - Auto-detected by Claude during teaching; also manual entries you add
  - Entry format:
    ```markdown
    ### <concept name>
    **The confusion:** <what was hard or counterintuitive>
    **What helped:** <explanation, analogy, code example, or approach that clicked>
    **Status:** [in-progress | resolved]
    ```
  - Purpose: *Targeted review and better teaching*. Highlights where to slow down and reinforce

**Navigation across files:**
- INDEX files (qa/00-INDEX.md, core/00-INDEX.md, weakness/00-INDEX.md) let you find any topic
- Same topic number (01-07) across all three folders means related Q&As, core knowledge, and gaps cluster together
- When consolidating qa → core, you know which core file to update (same number)

---

## Key Distinctions

**Trajectory vs Core vs Weakness:**
- **Trajectory** = *Your learning pattern* (sequence, prerequisites, style - minimal, focused on how you learn)
- **Core** = *Knowledge content* (comprehensive, detailed, complete - more extensive than trajectory)
- **Weakness** = *Learning gaps* (confusions, misconceptions, what explanations helped - used for targeted review)

**Learning order vs Reference order:**
- trajectory.md documents the order *you* learned concepts (with prerequisites and your confusion points)
- core.md organizes concepts for *reference efficiency* (thematic, logical, not your learning order)
- They diverge: what you learn first (concrete example) isn't where it belongs in the textbook (after the foundation)

---

**Last updated:** 2026-08-27  
**GitHub contribution email verified:** ionahu08@gmail.com (test retry 2)
