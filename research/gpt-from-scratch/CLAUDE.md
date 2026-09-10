# gpt-from-scratch — Claude Instructions

A learning repository on **the Transformer, built from scratch**, using Karpathy's *"Let's build GPT: from
scratch, in code, spelled out."* (2023-01-17, 1h56m) as the single source. The concrete example is a
character-level decoder-only Transformer trained on tiny Shakespeare — 10.8M parameters, ~200 lines of code.

*Rules adapted 2026-09-02 from the `MultiStageRanking` repo's `CLAUDE.md`. The learning loop, the four-layer
split, and the standing obligations transfer unchanged; what differs is recorded under
[Repo-Specific Rules](#repo-specific-rules).*

## The Four Layers

| Folder | Holds | Role |
|---|---|---|
| `core/` | Knowledge content, organized `section.module.part` | Curriculum + reference. **Teach from this.** |
| `qa/` | Questions as asked, answers as settled | Provenance. Append-only, never edited |
| `weakness/` | Concepts that needed re-teaching | What is thin. **Read before teaching** |
| `trajectory.md` | How to teach this user | Pattern, not content. **Read before teaching** |

Plus two layers that are **not** knowledge layers:

- **Practice** - [`drills/`](drills/) holds the build ladder, the twelve units of code that must be writable
  from a blank file. It holds **prompts and traps, never solutions**; the reference implementations already
  live in `core/`, and duplicating them would create a second copy to keep in sync.
- **Rehearsal** - [`interview/`](interview/), added 2026-09-08 for a dated September 2026 interview. Derived
  from `core/`, scoped to Sections 1-5, worked one question at a time. One file per group, indexed by
  [`interview/00-TOC.md`](interview/00-TOC.md). Rules in § *The Interview Question Bank* below.

The **source** is the lecture itself, hosted externally:
[Let's build GPT](https://www.youtube.com/watch?v=kCc8FmEb1nY). There is no local copy — core cites it by
timestamp (Rule 1 below). When a claim needs re-checking against the source, go to the video at the cited
timestamp, or to the reference code (Rule 2). **Do not re-derive a claim from memory.**

**They are not interchangeable.** `core/` holds what is true. `trajectory.md` holds how to teach it, and must
never duplicate core content. `weakness/` holds what was hard. `qa/` holds what was asked, verbatim.

---

## The Learning Loop (primary workflow)

Every module goes through the same five steps. Most sessions are somewhere in this cycle.

```
  [1] PREPARE material from core
        |
  [2] FOLLOW-UP QUESTIONS while learning   -> uncovered topics + weakness signals
        |
  [3] CHECKPOINT: 6-8 questions, iterate to all-correct
        |
  [4] CONSOLIDATE: core + qa + weakness
        |
  [5] TRAJECTORY: record the path that worked
        |
        +--> next module
```

**"Run the learning loop on X"** is the standing invocation — X is a section, a module, or a topic. It means:
execute all five steps in order on that material, teaching from `core/` and updating every layer at the end.
Nothing else needs to be specified.

A section-sized X runs the learning loop once per module inside it, in order, and only then closes out Step 5
for the section as a whole. Do not batch several modules into one checkpoint — the checkpoint is per module,
because a batched pass is exactly what lets a weak answer hide behind a strong one.

---

### Step 1: Prepare the material

Core is the curriculum. Teach from it; do not improvise material that already exists.

- **Read the relevant `core/` module first.** If core is wrong, fix core rather than teaching around it. Use
  [`core/00-INDEX.md`](core/00-INDEX.md) to locate material by topic.
- **Read `weakness/` for that section.** Known-thin areas need mechanism and worked numbers, not another
  conceptual pass.
- **Read [`trajectory.md`](trajectory.md)** for what sequence and what style of explanation have worked.
- Present in a **teachable** order, not necessarily core's reference order. Core is organized for lookup;
  teaching may need a different path — and that path is what Step 5 records.

**This material has one built-in teaching order and one trap.** The lecture builds strictly bottom-up, and
each numbered version is a rewrite of the previous one, not a new idea — `3.2 -> 3.3 -> 3.4` are three
spellings of *the same* averaging operation, and 4.x is that same operation with the weights made data
dependent. The trap is treating them as four separate mechanisms. Teach the equivalence explicitly.

---

### Step 2: Follow-up questions while learning

The user asks questions as they read. **These questions are the primary instrument for finding what core is
missing** — that is their function, not a side effect.

Classify each one:

| The question reveals | What it means | Action |
|---|---|---|
| Core covers it, but unclearly | Presentation gap | Rewrite that core passage |
| Core omits it entirely | Coverage gap | Add a part to the module |
| Core states it *wrongly* | Defect | Fix core, and check whether the same error repeats elsewhere |
| A distinction being conflated | Conceptual gap | Fix core AND log to `weakness/` |

Answer first, log later. Do not interrupt the learning flow to file paperwork — capture the questions and
consolidate in Step 4.

#### Read questions for weakness patterns, not just content gaps

**A single question is a data point. A pattern across questions is a weakness.** Watch for the pattern
actively — the user will not name it, and it is usually more valuable than the individual answer.

| Signal in the questions | Likely weakness |
|---|---|
| Same distinction re-asked in a new costume | Two concepts still fused |
| "But why *that* number?" | Empirical-vs-derived confusion — unclear which constants are measured and which are proven |
| Accepts the conclusion, questions the derivation | Concept landed, mechanism did not |
| Asks how to *say* it, not how it works | Understanding is there, articulation is not. Rehearse, do not re-teach |
| Implies a level confusion | Per-token vs per-sequence, per-head vs per-layer, batch vs time |
| Pushes back with a plausible counter-argument | **Not a weakness.** Usually means core is imprecise — check core before assuming the user is wrong |

**Four level-confusions are specific to this material.** Watch for them by name; each has burned readers of
this lecture before:

| Confusion | The distinction |
|---|---|
| `B` vs `T` | Batch elements never communicate; time steps do. Both are "rows" in different senses |
| `C` (= `n_embd`) vs `head_size` | The residual stream is 384-wide; one head reads and writes a 64-wide slice |
| Token embedding vs the residual stream | `x` starts as tok+pos and is *rewritten* by every block; it is not "the embedding" after layer 1 |
| Communication vs computation | Attention moves information *between* positions; the feedforward transforms each position *alone* |

---

### Step 3: Checkpoint — 6 to 8 questions, iterate to all correct

When the module's material is covered, run a checkpoint before moving on.

**Format:**
- **6 to 8 questions**, open-ended. Never yes/no or multiple choice.
- Draw across categories: conceptual, trade-offs, design decisions, debugging, teach-back, cross-domain,
  production, edge cases.
- At least two must demand a **mechanism** ("walk me through the shapes", "show the arithmetic") — that is
  where gaps concentrate.
- At least one must be a **teach-back** ("explain this to a junior engineer").
- **At least one per section must be a shape question.** This material is largely a shape argument; someone
  who cannot say what `(B,T,C)` becomes after each line does not yet have it.

**Every checkpoint on a module marked ✎ must include its drill** ([`drills/00-BUILD-LADDER.md`](drills/00-BUILD-LADDER.md)).
The drill is written from a blank file with the reference closed, and it counts as one of the 6-8 questions.
**Explaining the code is not writing the code** — a module whose drill has not been written unaided is not
done, however well it was discussed.

**Scope: draw only from Tier A and Tier B** (`core/00-INDEX.md` § Depth tiers). A Tier C gap is out of
scope by design — do not ask about it, and do not log it to `weakness/` if it surfaces.

**Iterate until all are correct:**
```
Ask 6-8 -> user answers
  Correct        -> move on
  Shaky/partial  -> follow up ("tell me more", "what happens if...") before judging
  Wrong          -> RE-TEACH that specific point, then RE-ASK a fresh question on it
Repeat until all of them are answered correctly.
```

Do not paper over a weak answer, and do not accept a restatement of the question as an answer. The checkpoint
exists to find what is missing, so finding something is a success.

**Before re-teaching, check whether the same fact was answered correctly elsewhere in the same checkpoint.**
If it was, the explanation has already landed and the problem is retrieval, not understanding — connect the
two answers instead of re-explaining. A fact that only surfaces under its original phrasing is not yet usable.

**Record what needed re-teaching.** Anything that took a second pass becomes a `weakness/` entry in Step 4 —
the highest-signal output the whole learning loop produces.

**Never checkpoint material that has not been taught this session without saying so, question by question.**
A checkpoint on untaught material is a legitimate diagnostic, but only when it is labelled accurately —
otherwise a blank answer cannot be told apart from a gap.

---

### Step 4: Consolidate — all three layers

After the checkpoint, update every layer. Not just core.

**`core/`** — add or rewrite the parts the questions exposed. Cite with `*Consolidates: [[Q7]]*`. Each part
must read standalone, without the Q&A context.

**`qa/`** — append the questions and their settled answers, verbatim as asked, in the entry format below.
Append-only; never edit or delete an existing entry, even when superseded.

**`weakness/`** — log anything that needed re-teaching, plus any pattern that has now appeared twice. When
something closes, add a pointer to where core now covers it — but leave the status call to the user, since
whether it landed is a fact about their understanding, not about the files.

**Q&A entry format** (one file per section, questions numbered globally and never reused):

```markdown
### Q7. Why does the mask use -inf rather than 0?
**Module:** 4.4 · **Asked:** 2026-09-14

[Answer as settled, standalone]

*Core: [4.4.2](../core/section-4-self-attention/4.4-the-complete-head.md)*
```

**Weakness entry format** (one file per section):

```markdown
### W3. `head_size` conflated with `n_embd`
**Module:** 4.2 · **Logged:** 2026-09-14 · **Status:** open

**The confusion:** [what was actually said or missed, in the user's terms]
**What helped:** [the explanation or example that landed]
**Trigger:** [how it surfaced — checkpoint Q4, a follow-up question, a wrong shape]

*Core: [4.2.3](../core/section-4-self-attention/4.2-query-key-value.md)*
```

Status is `open` / `closed`, and **the user makes the call** — whether it landed is a fact about their
understanding, not about the files.

**Verify before declaring done:**
```bash
# every qa/ entry must have a matching citation in core/, and vice versa
grep -rho '^### Q[0-9]\+' qa/*.md | grep -o '[0-9]\+' | sort -un > /tmp/q.txt
grep -rho '\[\[Q[0-9]\+' core/ | grep -o '[0-9]\+' | sort -un > /tmp/c.txt
comm -23 /tmp/q.txt /tmp/c.txt   # uncovered questions  - must be empty
comm -13 /tmp/q.txt /tmp/c.txt   # dangling citations   - must be empty
```

**The citation script is necessary and not sufficient.** It proves every question has a home in core. It
cannot tell you whether the arithmetic in that home is right, and it cannot tell you that two files describe
the world differently. Both have shipped real defects in the repo these rules come from.

So **recompute every number you touch**, and when a number is load-bearing in more than one file, diff what
those files claim about it, line by line. The load-bearing set is listed under *Reference values* in
[`core/00-INDEX.md`](core/00-INDEX.md) — treat that table as the canonical value for each, and grep before
editing:

```bash
grep -rn "10,788,929\|1,773,312\|4.1744" core/     # a constant must agree everywhere it appears
grep -rn "2\.5\b\|2\.4\b\|2\.28\|2\.24\|2\.08\|2\.06\|1\.48" core/   # the loss ladder
```

**Add a row to *Reference values* whenever a number becomes load-bearing in a second place.**

---

### Step 5: Update trajectory — the path that worked

[`trajectory.md`](trajectory.md) records **the easiest path through this material for this user** — effectively
the instructions for teaching them well next time.

After each module, add what is durable:
- **What order actually worked**, and what had to come first. Prerequisites discovered the hard way are the
  most valuable entries.
- **What form of explanation landed** — worked numbers, analogy, diagram, code, counterexample.
- **What form did not land.** Just as useful.
- **Recurring shapes**, promoted from `weakness/` once a pattern appears across several unrelated topics.

**Keep it a pattern document.** No content claims, no numbers copied from core, no summaries of what was
learned. Test: if a line would need updating when core changes, it does not belong here.

---

## The Rule Behind Step 4: Core Must Cover Every Q&A Topic

Core is not a transcript of the Q&A — it is the Q&A reorganized and expanded into something that reads
standalone.

| If Q&A asks... | Core must have... | Shaped as |
|---|---|---|
| "Why divide by sqrt(head_size)?" | A scaled-attention part | what breaks without it -> the variance argument -> the softmax consequence -> worked numbers |
| "What is a residual connection?" | A residual part | the depth problem -> the mechanism -> the gradient argument -> where it is placed in this code |
| "Why pre-norm?" | A LayerNorm part | batchnorm contrast -> what LN normalizes -> post- vs pre-norm -> which this repo uses |

**Core extends Q&A with structure:**
```
Q&A:  "Why is wei (B,T,T)?"        -> one question, scattered context

Core: 4.3 Affinities part          -> shape derivation + what each entry means
                                      + why it is square + what it costs at long context
                                      -> reads standalone, no Q&A context needed
```

**Batch sensibly.** Consolidate when an arc completes (~5-10 related Q&As), or immediately when a question
exposes an outright error.

---

## Repo-Specific Rules

These are the adaptations. Everything above transfers from the source repo unchanged.

### 1. Cite by timestamp — the lecture is this repo's paper

There is one source, so **the timestamp is the section number**. Every core part carries one:

```markdown
*Source: video @ [01:02:00](https://www.youtube.com/watch?v=kCc8FmEb1nY&t=3720s) — "version 4: self-attention"*
```

Deep-link form is `https://www.youtube.com/watch?v=kCc8FmEb1nY&t=<seconds>s`, where `<seconds>` is the
timestamp in seconds.

**Every core module already carries its source timestamps** in the header line and the footer. Those are the
index into the lecture — to check a claim, open the cited range rather than searching the video. If a new
timestamp is needed, YouTube's own transcript panel is the place to find it; there is no local transcript.

### 2. The captions are machine-generated — verify every identifier

Core was written from machine-generated captions. Their prose is reliable; **identifiers, shapes, and
spoken math are not.** Observed garble
includes `unit gsh` (unit Gaussian), `neuron nut` (neural net), `chpt` (ChatGPT), `Byram`/`byr` (bigram),
`Trill` (`tril`), `nmed`/`n ined` (`n_embd`), `bashor` (batchnorm), `pree` / `prorm` (pre-norm), and
`B by T by C` for `(B,T,C)`.

**Before writing any variable name, shape, hyperparameter, or line count into core, check it against the
reference implementation**, not the caption text:
- `karpathy/ng-video-lecture` — `gpt.py` (225 lines, the finished model), `bigram.py` (122 lines, the baseline)
- `karpathy/nanoGPT` — `model.py`, `train.py`

Core was written from the auto-captions, so **quoted phrases in core may carry silently-fixed garble**,
marked in brackets: `"the [neural net]"`. The garble list above is kept so those fixes stay legible, and so a
future check against the video knows what to expect.

### 3. The source itself has three known errors — do not propagate them

Karpathy is speaking live; a few things are misremembered. Core states the corrected value and says so.

| Transcript says | Correct | Where |
|---|---|---|
| GPT-2 is "from 2017 if I recall correctly" | GPT-2 was released **February 2019**; 2017 is the *Transformer paper* | `00:06:14` |
| "2.07" for the pre-LayerNorm loss | The measured value stated minutes earlier was **2.08**, and post-LayerNorm **2.06** | `01:40:38` vs `01:32:15`, `01:37:05` |
| feedforward inner dim "248" | **2048** — a caption error for the paper's `4 x 512` | `01:31:40` |

**If a fourth is found, add a row here and fix every core file that repeats it.**

### 4. One fixed source ⇒ no field-state layer

The sibling [`../frontier-llm/`](../frontier-llm/) knowledge base tracks a moving field and needs dated
claims, lineage spines, and freshness passes. **This repo has one fixed 2023 lecture, so it cannot rot.**
Core holds mechanisms only. No dated claims, no watchlist, no freshness pass.

The exception is Section 7, which reaches past the lecture into how frontier models are actually trained.
**Keep it at the level the lecture states it** (there are two stages; alignment uses SFT then a reward model
then PPO). Anything more current belongs in `frontier-llm/`, not here.

### 5. The boundary with the sibling knowledge bases

This repo is the **mechanism floor**: what a Transformer block *is*, built by hand.

| Repo | Owns |
|---|---|
| **this repo** | the Transformer block itself, built by hand |
| [`../clip-from-scratch/`](../clip-from-scratch/) | the contrastive objective, dual encoders, zero-shot transfer via language |
| [`../frontier-llm/`](../frontier-llm/) | how 2026 frontier models are trained (MoE, RL post-training, agentic) |

When an answer here touches something covered there, **link across rather than restate**. If the user asks
"how does this compare to what modern models do," that is a `frontier-llm/` question grounded in *that*
repo's papers. CLIP reuses this repo's Transformer as its text encoder and its ViT — questions about *what
CLIP does with it* belong in `clip-from-scratch/`, and that repo links back here for the block itself.

### 6. Math formatting — LaTeX in the notes, plain arithmetic in the terminal

The `.md` files are read in a markdown/LaTeX renderer, so use `$...$` / `$$...$$` freely **when writing into
them**. Terminal replies do **not** render LaTeX — in chat, write math as plain ASCII arithmetic, one step per
line (`384 / 6 = 64`), using `x`, `->`, `~`.

### 7. Answer on-policy

Three cases, in priority order:
1. **The user stated their understanding** (right or wrong) -> follow *their* reasoning and correct at the
   exact divergence point. Highest signal.
2. **No hypothesis, but the question rhymes with existing `qa/`** -> infer their likely framing from those
   entries and answer against it.
3. **Genuinely new, no anchor** -> a from-scratch lecture is correct. On-policy needs a policy to follow.

---

## The Interview Question Bank

[`interview/`](interview/) is a **sixth artifact**, added 2026-09-08 and separate from the four layers and the
drills. It exists for one dated purpose: a September 2026 MLE interview where Transformer architecture
questions are expected.

It was a single file until 2026-09-09 and is now **one file per group**, split at 1,190 lines because a file
that grows by a settled answer per question was going to become unreadable long before the bank was worked
through. Nothing changed but the packaging.

**It is derived from `core/`, not a replacement for it.** Every answer must be traceable to a core part or
marked `[!]` as ungrounded. If an answer and core disagree, **core is fixed first**, then the answer follows -
never the reverse.

### Scope

| | |
|---|---|
| **In** | Sections 1-5: the Transformer as this repo builds it |
| **Out** | Sections 6 and 7 - scaling, pre-training, fine-tuning. Deliberate, at the learner's direction |
| **Out** | Anything resting on the bigram toy model. Assume the interview is about the Transformer proper |

**Nine questions are marked `[!]`** - RoPE, WordPiece, additive attention, the RNN/LSTM contrast, deployment,
and others. Their answers come from the paper or from general knowledge, **not** from anything the learner has
checkpointed. That is a different kind of confidence and the marker must survive into the written answer.

### The working loop

Question by question, group by group, in order:

```
  [1] The learner answers ONE question
        |
  [2] Claude rates it and gives feedback
        |
  [3] The learner re-answers until it is correct
        |
  [4] Claude writes the settled answer + the feedback into the body
        |
        +--> next question
```

**Do not write an answer before the learner has attempted it.** The file is a record of what they can produce,
not a reference someone else wrote. Pre-filling defeats it.

### Rating

*Calibration set by the learner 2026-09-09. The interview is close and the bank is 70+ questions. **Grade for
interview-readiness, not for completeness.** The old bar - anything below Solid goes round again - was costing
rounds on detail that would never decide an interview.*

**The pass bar: right overall, with no key point missing.** Wrong details are corrected in a line and the
question closes. Only a missing key point or a wrong mechanism sends it round the loop again.

| Grade | Means | Action |
|---|---|---|
| **Solid** | would land as-is | close |
| **Pass** | right overall, key points present, some details wrong | correct in a line, close |
| **Partial** | a key point is missing | one more round |
| **Wrong** | the mechanism is wrong | re-teach, then re-ask |

Grade honestly **within** that bar. A missing key point recorded as a pass is still the failure mode this repo
exists to prevent - what moved is the threshold, not the honesty. Entries settled before 2026-09-09 use an
older grade, `Sharpen`, which sits between Solid and Partial.

### Delivery - be brief

**Chat feedback is triage, not the record.** Give the grade, then only what would change the answer in an
interview. Do not enumerate every minor point, and do not restate what the learner got right at length.

- **Corrections: one line each.** A wrong shape or number gets the right value and nothing else.
- **No teaching passes on things already correct.**
- The written entry in the group file is where completeness belongs; chat stays short enough to read in one
  screen.

### File structure - one index, one file per group

| File | Holds | Rule |
|---|---|---|
| [`interview/00-TOC.md`](interview/00-TOC.md) | title, scope, legend, table of contents, file list | **STABLE** |
| `interview/01-input-and-position.md` | Group 1, 10 questions | grows |
| `interview/02-attention.md` | Group 2, 21 questions | grows |
| `interview/03-the-block.md` | Group 3, 14 questions | grows |
| `interview/04-architecture-families.md` | Group 4, 11 questions | grows |
| `interview/05-training-loss-and-generation.md` | Group 5, 12 questions | grows |
| `interview/06-cost-and-systems.md` | Group 6, 5 questions | grows |
| `interview/07-code-traps.md` | Group 7, 5 questions | grows |
| `interview/08-drills.md` | the 5 drills - not questions | grows |

**`00-TOC.md` is stable.** The learner uses it to scan what is in the bank at a glance. **Do not add answers,
notes or status text to it** - it changes only when a question is dropped (below).

**The group files grow.** Each entry carries its index, its legend markers, the question at `##`, any `[EDIT]`
note, then the settled answer and the feedback at `###` beneath it.

**A settled answer is written into its group file only.** Do not mirror it into `00-TOC.md`, and do not create
a new file for a question - the group file is where it belongs however long the answer runs.

### When a question is cut - mark it, do not remove it

*Policy set by the learner 2026-09-09, replacing the removal procedure below.*

The learner drops questions while working through them. **The default is to mark, not delete:**

1. In the **group file**, change the marker in the heading to `[CUT]`, and add a blockquote line under it
   giving the date, the reason, and where the surviving beat is rehearsed instead.
2. In **`00-TOC.md`**, change the marker in that question's bullet to `[CUT]`.
3. Update the *for review* count on the totals line.

**Do not renumber, do not delete, do not touch any other count.** `[CUT]` replaces `[CUT?]` when the cut was
the reviewer's proposal; it is added alongside the origin marker otherwise.

**Why marking beats deleting.** The learner scans the TOC to decide what to spend time on, so a cut question
must stay visible to be skipped deliberately rather than forgotten. Deleting also forces a re-index of the
whole group, which is slow, and which breaks any cross-reference by number.

**Removal is now the exception**, for a question that should never have been written. It still requires the
full procedure:

1. Remove it from **both files** - the entry in the group file, and its bullet in `00-TOC.md`.
2. **Re-index the whole group** in the group file, so numbering stays contiguous.
3. Update the group's count in three places in `00-TOC.md`: its TOC heading, its row in the *Files* table, and
   the totals line. Update the count in the group file's own header line too.
4. Add a row to the *Dropped* table in `00-TOC.md`, with the commit where the answer survives.

**Because indices shift, never cross-reference a question by its number.** Refer to it by its text, or by the
`core/` part that grounds it. This holds under both procedures - marking does not shift indices, but removal
still can.

### Every settled answer carries a spoken form

*Added 2026-09-09 for review.* Each settled entry gets a **`### Say it like this`** block: the answer as it
would actually be said out loud - flowing prose, no tables, no code walls, no feedback. It is what the learner
re-reads before the interview.

It lives **inside the entry**, never in a separate revision sheet. A second copy would drift, and rehearsing a
stale answer before an interview is worse than having no sheet at all. Questions marked `[CUT]` do not get one.

**Where the settled answer is already prose, that section simply *is* the block** - retitle it, do not write a
near-identical second copy underneath. Two sections only when the answer proper is tables, shapes or code that
nobody would say aloud.

**Write it in plain spoken English.** *Set by the learner 2026-09-09.* The test is whether it sounds right said
out loud. Keep the terms that name the thing - softmax, variance, gradient, `d_k` - and replace the ones that
only sound technical:

| Do not write | Say |
|---|---|
| the non-selected positions | the positions it ignored |
| softmax is not scale-invariant | softmax reacts to the size of its inputs, not just their order |
| saturation regions where gradients vanish | softmax puts nearly all its weight on one position, and the rest get almost no gradient |
| normalizes the variance | brings the variance back to 1 |
| regardless of head dimension | no matter how wide the head is |
| removing it post hoc | if you removed it afterwards |
| a condition for trainability | it is there to let training get started |

This is stricter than the repo's general Plain Language rule, which keeps technical terms freely. A spoken
answer is stricter because a phrase that reads fine on a page can sound stilted in a room.

**Build it from the learner's own words.** *Set by the learner 2026-09-09.* Start from what they actually said
in their attempt, keep their phrasing and their vocabulary, and write only the gaps. If they said "saturation
area" and "gradient vanishing", use those - the substitution table above bans terms **Claude** would introduce,
not terms the learner already owns. The bank records what this learner can produce, so the spoken answer has to
sound like them or it cannot be rehearsed.

**Keep it short - 100 to 150 words, sayable in under a minute.** *Set by the learner 2026-09-09.* An interview
answer is two or three short paragraphs, not five. Everything that is real but secondary goes below the answer
as a marked one-liner - `*Only if asked, ...:*` - so the main answer stays the length it would actually be
spoken at, and the follow-ups are there when the interviewer digs.

### What goes into an answer

- **Clean and logically ordered.** The claim, then the mechanism, then the number or shape that proves it.
- **Numbers must compute**, and Standing Obligation 3 applies - `grep` before writing any number into it.
- **Feedback is part of the record**, not a scratchpad. What was wrong, what fixed it, and what to watch.
- When an answer exposes a gap in `core/`, **fix core and cite it** - the question bank is a second audit path
  on the material, the same way learner questions are.

---

## Standing Obligations

- **Teach in chat like the reader is new to it; write core like a professional reference.** The two have
  different rules and must not be collapsed.

  | In chat, teaching new material | In `core/` |
  |---|---|
  | Small concrete example FIRST, general rule after it | Dense, precise, organized for lookup |
  | Numbered steps, one idea each | Parts and tables |
  | Define every term before using it | Terms of art used freely |
  | State the conclusion only once the example has made it obvious | Conclusion can lead |
  | Tiny numbers you can hold in your head | Full worked arithmetic |

  The test for a chat explanation: **could someone who has never seen this follow it end to end?**

- **Carry one concrete example through a whole arc.** Section 3 uses a single 3x3 `tril` and a fixed
  `B = [[2,7],[6,4],[6,5]]` from the lecture; Section 4 reuses `(B,T,C) = (4,8,32)` with `head_size=16`.
  Substituting into an example the user already trusts beats introducing a fresh one.

- **This repo is interview-scoped.** *Set 2026-09-04, superseding the inherited "do not frame anything
  around interviews" rule carried over from the source repo.* Teach mechanism and shapes in full, keep the
  arithmetic that can be done in your head, and drop the rest. Importance is **still** ranked by *how much of
  the system's behaviour it explains* — that criterion has not changed; it is what the depth tiers encode.

  **The tiers are defined in [`core/00-INDEX.md`](core/00-INDEX.md) § Depth tiers and are binding on Steps 1
  and 3.** Tier A is taught to full mechanism, Tier B to one sentence and its reason, Tier C is read once and
  not retained. The tiers cut *inside* modules as well as between them; where a per-part trim and a module
  tier disagree, **the trim wins**.

- **Writing the code is a required competency, not an optional extra.** This material is judged by whether
  a Transformer block can be produced from a blank file, so reading fluency is not sufficient evidence.
  Twelve units carry that requirement; they are listed in [`drills/`](drills/) and marked ✎ in
  [`core/00-INDEX.md`](core/00-INDEX.md). `Head` (D6) is the one to be able to write cold.

- **Never trade correctness for brevity.** Interview-scoped bounds *how much* is taught, never how accurately.
  A trimmed explanation must still be true, and every surviving number must still compute.

- **Verify; do not trust status labels.** Read the file.

- **Never fabricate a number.** Every worked example must compute. Recompute rather than recall — this is the
  single most common defect class in the repo these rules come from, where three of fourteen shipped defects
  were plausible-looking numbers that did not compute.

- **Never invent an empirical claim.** The loss ladder in this repo comes from one person's single training
  run reported live in a lecture. It is evidence of *direction*, not a benchmark. Do not add claims about what
  other labs do, what is standard practice today, or what a number "usually" is, unless the lecture says it or
  you have checked a source.

- **Correctness outranks fidelity to a past answer.** If a settled Q&A conclusion turns out to be wrong, fix
  core and say plainly that it revises the earlier conclusion.

- **A module is done** when it can be taught straight from core with no improvisation, every checkpoint
  question is answered from the mechanism rather than from memory, and new questions stop revealing gaps.

---

## Current State

*Snapshot, 2026-09-06. Re-derive rather than trust: `ls core/section-*/[0-9]*.md | wc -l` for module count,
and the Step 4 scripts for citation coverage and constants.*

**Teaching started 2026-09-05.** Module 1.1 delivered as Tier C framing. Module 1.2 taught and checkpointed
twice, then stopped before the third round - **1.2 is not complete**, its re-teaching on three points was
never re-tested. Module 1.3 taught 2026-09-06, checkpointed, re-asked, and **closed**; one closing follow-up
went unanswered, so the `randint` bound is taught but unverified. Module 1.4 taught 2026-09-06, checkpointed,
all re-asks correct, but **open** - drill D1 was deferred, and a ✎ module does not close on discussion.

Modules 2.1 to 2.4 taught 2026-09-06, all checkpointed, all **open**. Section 2 is therefore taught end to
end with nothing closed. Module 3.1 taught 2026-09-07, checkpointed, every item resolved, **and it carries no
drill** - the first module since 1.3 that can close. Module 3.2 taught 2026-09-07, checkpointed, **open** on
an index-bound slip. Module 3.3 taught 2026-09-07, **answered 8 of 8** - the first clean checkpoint in the
repo - and it carries no drill, so it can close. Module 3.4 taught 2026-09-07,
checkpointed, **open** - drill D5 unwritten, two items unverified. **Sections 2 and 3 are taught end to
end.** Module 4.1 taught 2026-09-07, checkpointed, every item resolved, no drill - **it can close.** Module 4.2 taught 2026-09-07, checkpointed,
every item resolved, no drill - **it can close too.** Module 4.3 taught
2026-09-07, checkpointed, both misses resolved, no drill - **it can close.** Module 4.4 taught
2026-09-07, answered **6 of 6 on everything gradeable and still open** - drill D6 is unwritten. Module 4.5 taught
2026-09-07, checkpointed, one vocabulary slip resolved, no drill - **it can close.** Module 4.6 taught
2026-09-07, two core defects found in it before teaching and fixed, no drill - **it can close.** Module 4.7
taught 2026-09-07, two misses resolved, no drill - **it can close.** Module 4.8 taught 2026-09-08,
**open** - drill D10 unwritten, two items unverified. **Sections 1 to 4 are taught end to end.** Module 5.1 taught 2026-09-08, answered **6 of 6 and still open** - drill D7 unwritten. Module 5.2 taught 2026-09-08, **open** - drill D8 unwritten. Module 5.3 taught 2026-09-08, both items resolved, no drill - **it can close.** Module 5.4 taught 2026-09-08, both misses resolved, no drill - **it can close.** Module 5.5 taught 2026-09-08, **open** - drill D9 unwritten. Module 5.6 taught 2026-09-08, **open** - two items unverified. **Sections 1 to 5 are taught end to end.**

**Only 1.3 has closed.** Seven modules are through checkpoints and **zero drills are done**; the rest are open
for the same reason, that the session moved on before the re-asks or the drill. Reading fluency is all that
has been measured in this repo so far.

**Two standing corrections to how this repo is taught**, both earned the hard way and both in
`trajectory.md`:
1. **Never write a checkpoint question whose answer is a sentence in the material just delivered.** Five
   answers across three modules came back as verbatim quotes. Require a value, a shape, a substitution into
   the running example, or a prediction about a case never shown.
2. **Invite learner questions explicitly at the start of every module, and treat a question about wording as
   seriously as one about mechanism.** Twelve have been asked and all twelve found a real gap. One of them
   ("what do you mean by lower triangle?") uncovered **three defects in a single module**: a term used two
   modules before it is drawn, a self-contradicting phrase, and an enumeration that omitted an element. **A
   checkpoint cannot find these, because it tests the learner and not the text.** Learner questions are the
   only instrument in this loop that audits core's prose.
3. **Before writing any number into core, `grep` for it elsewhere in core first.** The softer rule -
   *derive it against core's constraints* - has failed three times (2.3, 2.4, 5.3), most recently by writing
   "residuals alone move 2.24 -> 2.08" into 5.3.4 while 5.4.4 and 6.2.1 both say that rung bundles three
   changes. `grep -rn "2.08" core/` catches it in one second, and would also have caught the GPT-2 token
   counts and the Section 3-to-4 seam contradiction.
4. **Recompute any ratio the prose asserts.** `grep` cannot catch a derived claim - "roughly 100x larger"
   (5.6.3) appears nowhere else in core, so there is no second copy to disagree with. It is **255x**. Use a
   formula validated against a number core already states; here the parameter formula reproduced 6.3's exact
   10,788,929, which is what made the corrected figure trustworthy.
5. **Grade answers against the reference implementation, not against core.** In 3.3 a checkpoint was answered
   8 of 8, and the *correct* answer to one question was wrong about the code - because 3.3.6 and 3.4.4 both
   said "nothing else changes" at the Section 3-to-4 seam while 4.4 said two things change plus the output
   width. **This repo's own highest-risk list predicted exactly that failure**, and neither the citation
   script nor a checkpoint can catch it. A correct answer is not evidence core is right.
6. **Never improvise a consequence that core does not state.** Twice a plausible claim was supplied from
   general intuition and was wrong for *this* code - once about how many predictions the crop discards, once
   about what `zero_grad` prevents under AdamW rather than SGD. Derive it against core's constraints, or
   write it into core first.

**Twenty-five modules checkpointed and zero drills written**, every one offered and deferred. Modules 1.4, 2.1-2.4, 3.4, 4.4,
4.8 and 5.1 are open solely or partly for that reason - 4.4 was answered 6 of 6 and still cannot close. See
[`drills/00-BUILD-LADDER.md`](drills/00-BUILD-LADDER.md) § Log of attempts. This material is judged on whether
a Transformer block can be produced from a blank file, and that has never been tested.

**Read Section 2 `weakness/` W4 before teaching Section 3.** `B` vs `T` - the first of the four named
level-confusions - was answered *correctly* in the 1.4 checkpoint and *incorrectly* in the 2.2 checkpoint one
module later. The causal inclusive boundary did the same thing: re-taught and verified in Section 1, wrong
again in Section 2 under attention wording rather than slice wording. **A verified re-teach is verified only
against the phrasing that tested it.** Every shape argument in Sections 3 to 5 rests on both of these.

**The remedy works, so keep using it.** Both were re-tested in 2.3's checkpoint in generation wording and both
came back correct. **Plant one re-test of a regressed fact in every subsequent checkpoint**, worded from the
new module's material - it cost two questions of eight and recovered the two highest-severity items in the
repo.

**The first checkpoint found two numeric defects in core, exactly as this section predicted.** Both were
GPT-2 token counts, both written from the lecture without measurement, and one of them had propagated into
three places across two sections. Fixed and verified by running `tiktoken` against the source `input.txt`:
`"hi there"` is 2 GPT-2 tokens, not 3; tiny Shakespeare is 338,025 GPT-2 tokens, not "roughly 300,000" (that
figure matches `cl100k_base`, a different tokenizer). **`tiktoken` and `input.txt` are not in the repo** - a
throwaway venv was used. Any future numeric claim about BPE needs the same treatment.

- **`core/`: 7 sections, 34 modules, 158 parts — written, never taught.** Built in one pass on 2026-09-02
  from the lecture's auto-captions, with every hyperparameter, shape, and line count checked against
  `ng-video-lecture/gpt.py`, and every number recomputed rather than copied. At the time of writing, a
  constants script verified that the parameter arithmetic and the loss ladder agreed across all files; that
  script has since been removed, so **cross-file numeric consistency is now a manual check** (Step 4).
- **`qa/`: 7 files, 70 entries** (Q1-Q4 module 1.2, Q5-Q7 module 1.3, Q8-Q9 module 1.4, Q10-Q11 module 2.1,
  Q12-Q14 module 2.2, Q15-Q16 module 2.3, Q17-Q20 module 2.4, Q21-Q33 modules 3.1-3.4, Q34-Q53 modules 4.1-4.8, Q54-Q69 modules 5.1-5.6, Q70 module 4.8). **Q68 is flagged for review** at the learner's request - where LayerNorm and Dropout sit.
  **Seven are learner-originated and every one exposed a real gap** - see obligation 2 below; the rest came
  from checkpoints and are marked as such.
- **`weakness/`: 7 files, 43 entries** (Section 1 W1-W7, Section 2 W1-W10, Section 3 W1-W8, Section 4 W1-W10, Section 5 W1-W8). **Section 4 W10 is the first entry closed** - re-tested at 5.4 and passed. **Section 3's
  three pre-written predictions scored 1 of 3** - the two that missed were both about the spine, the
  equivalence of v1/v2/v3, which held up; what broke were smaller mechanical things no prediction named. **W6 completes the pattern worth reading**:
  correct conclusion reached from a wrong mechanism, now three times across three consecutive modules, and
  promoted to `trajectory.md` § Recurring shapes. W5 (a gap filled with an invented mechanism) is at two and
  still a candidate.
- **`trajectory.md`: entries from 1.2, 1.3 and 1.4**, with one shape promoted. Two findings that changed
  results measurably: **ask one thing per question** (first-round accuracy 1/6 in 1.2 -> 4/6 in 1.3), and
  **run the learner's own version and show where it breaks**, rather than asserting the correct version -
  three for three on re-teaching. And one sharp negative result: **stating a fact in advance does not prevent
  the error.** The `C` collision was flagged under its own heading during teaching and missed on the next
  question anyway.

**The one thing to carry in: written is not tested.** The repo these rules come from produced *fourteen*
defects in a single session on content that was marked complete and proofread — and the sharpest finding was
that **consolidation is not verification**: a module that had passed the citation script still carried two
fabricated numbers. This core has been through arithmetic checks and source-grounding, and through **zero**
questioning. Treat every module as unverified until it has survived a checkpoint, and expect the first pass
through each section to find defects. Finding them is the loop working.

**Highest-risk content, in order:**
1. **4.5 (scaled attention)** and **6.3 (parameter accounting)** — the two most arithmetic-dense modules.
2. **Section 3 -> 4 seam** — the claim that v1/v2/v3 and attention are the same operation is the spine of the
   whole lecture; if it is stated loosely anywhere, everything downstream inherits the looseness.
3. **The loss ladder** (2.4 -> 2.28 -> 2.24 -> 2.08 -> 2.06 -> 1.48) — quoted across at least six modules, and
   exactly the cross-file constant the source repo learned to check by script.
