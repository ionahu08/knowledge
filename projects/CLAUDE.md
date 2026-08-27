# Personal Projects - Learning & Implementation Record

## Overview

This folder contains personal projects where you learn through building. Each project lives in its own subfolder (e.g., `kuailive_multistage/`, `NomNom/`) and follows a four-file pattern: `qa.md` (learning record), `core.md` (consolidated knowledge), `trajectory.md` (learning progression), and `weakness.md` (gaps and misconceptions).

**Key principle:** Learning is inseparable from building. As you implement, you discover what you don't understand. This knowledge base captures that journey.

## Important Constraints

**Do NOT use deep-research skill** - It consumes tokens very quickly (entire budget in short time). Use regular Agent with targeted searches instead.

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

### Module Checkpoints (always)

**Rule:** At the end of every significant learning arc, I ask exactly **5 verification questions** before moving forward.

- Cover the whole arc, one question per distinct idea
- Test *understanding*, not recall: scenarios, boundary cases, "which and why"
- Grade honestly. Name what's wrong plainly.
- A wrong answer means the arc isn't done. Re-teach, re-test.
- Anything that needed re-teaching goes to `weakness.md`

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

## Folder structure per project

Each project subfolder follows this pattern:
```
projects/{PROJECT}/
  |-- qa.md                (learning record: questions & settled answers)
  |-- core.md              (consolidated + reorganized knowledge)
  |-- trajectory.md        (learning progression & patterns)
  |-- weakness.md          (learning gaps, misconceptions, fixes)
  |-- references/          (optional: links to code, papers, external docs)
  |   |-- README.md
  |   `-- ...
  `-- notes/               (optional: scratch work, design explorations)
      |-- design-*.md
      `-- ...
```

**File purposes:**

- **`qa.md`** - Temporal record of all questions and settled answers (append-only).
  - Raw learning in chronological order, exactly as asked.
  - Each entry: original question (verbatim) + settled answer + context.
  - Purpose: *Provenance layer*. Grounds all knowledge in your actual learning.

- **`trajectory.md`** - Your learning *pattern* and *progression* (minimal, focused on sequence).
  - What order you understood concepts (basic → complex).
  - What prerequisites you needed.
  - Your thinking style: how you learn best, what confuses you.
  - **Minimal and focused** on learning order/pattern, NOT comprehensive knowledge.
  - Purpose: *Help Claude learn your learning style*. As we work, I learn patterns like: "User needs examples before formulas," "User confuses X and Y," "User learns via code-first."

- **`core.md`** - Consolidated textbook-style knowledge (detailed, comprehensive, rewritable).
  - **Contains more detail** than trajectory.md (formulas, complete explanations, all connections).
  - Reorganized for *efficiency and understanding*, NOT for learning order.
  - Shows complete mental model, how concepts relate, all nuances.
  - **Project-specific**: grounded in your implementation, not abstract.
  - Purpose: *Reference + comprehensive context*. Helps Claude understand the full scope of what you've learned.

- **`weakness.md`** - Concepts, distinctions, and skills that are hard to grasp or require repeated explanation.
  - Tracks what didn't work, what helped, and status (in-progress or resolved).
  - Auto-detected by Claude during teaching; also manual entries you add.
  - Purpose: *Targeted review and better teaching*. Highlights where to slow down and reinforce.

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
