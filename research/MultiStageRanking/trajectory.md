# Learning Trajectory: MultiStageRanking

**What this file is:** a record of *how you learn* - sequence, prerequisites, thinking style, and where understanding is still thin.

**What this file is not:** a summary of what you know. That lives in `core/` (see `core/00-INDEX.md`). This file previously duplicated core content, which is exactly why it went stale - every core edit silently invalidated it. Content claims belong in core; only learning-pattern observations belong here.

---

## Thinking Style

**Architecture-first.** You reach for the system shape before the details - embeddings, then vector search, then ranking. New concepts land fastest when introduced by their place in the pipeline rather than in isolation.

**Verification over assertion.** The strongest recurring instinct in this project. You have repeatedly rejected summaries in favor of checking the source: *"you should not simply trust, you need to read the file and verify"*, *"don't find short cut"*, one-by-one over batch processing. This is why the audit found ~100 real defects - a bulk pass would have confirmed the status labels and missed all of them.

**Structural precision.** During the restructure you caught module-to-Part mismatches, inconsistent filenames, and content that was summarized rather than migrated word-for-word. You notice when a structure claims something the contents do not deliver.

**Terminology sensitivity.** You caught CF vs TTNN as a conflation before it was taught. Distinctions between *principle* and *implementation* are a natural handhold for you.

**Core and chat have opposite jobs.** Chat builds up from a small worked example; core states
the result. The derivations are preserved in `qa/` verbatim, so core does not need them and gets
unusable when it carries them - 6.1 reached 1,121 lines before this was said out loud. The test
for a core passage is whether a reader who already understands the topic would want the lines.

**Concepts and scenarios, not derivations.** Stated 2026-09-03 during 6.2. Lead with the
situation and what goes wrong in it. A number earns its place only when the number itself is the
surprise; the formula that produced it does not. This coexists with the standing finding that
worked numbers close gaps faster than explanation - that finding is about the user *doing*
arithmetic in a checkpoint answer, not about me showing a derivation while teaching.

**No word that has to be decoded.** Sharper than the flat-sentence rule and stated separately on
2026-09-03: spatial metaphors for abstract relationships ("sits one level above"), idioms ("cannot
be gamed", "where this bites"), and verbs with two meanings in context ("log loss falls" - reduces
or fails?). Each one costs the reader a translation step before they reach the content. Technical
terms are not the problem and stay; the ban is on ordinary words used non-literally. Substitution
table in `CLAUDE.md`.

**Flat sentences.** State one fact per sentence and stop. Rhetorical arrangement - a dash for
a pause, a trailing clause for emphasis, a contrast set up and then revealed - makes the sentence
harder to read for this user, not more memorable. Named directly on 2026-09-02 with a rewrite
supplied: "Model 3 is perfect, but with only existing offline data Model 1 and Model 3 show the
same metrics." Applies in core too; professional does not mean dramatic. Examples in `CLAUDE.md`.

**Build up, do not summarize down.** The single most important thing about explaining to this
user. A compressed statement of a correct idea does not teach it, however accurate it is - it
only reads as correct to someone who already knows it. What works: a concrete example small
enough to hold in your head, worked all the way through, with the general rule stated only after
the example has already made it obvious. Established on 2026-09-02 when a subsection opened with
its own conclusion and got "I don't understand this, explain with simple examples"; rebuilding
the same point as a six-video worked case landed immediately.

This applies to chat only. `core/` is a reference and should be as dense and professional as it
needs to be - the user has said so explicitly. Do not let the two converge.

**Light math background.** Stated 2026-09-16: "I am not having heavy math background so please use easy way to explain to me." Linear-algebra words (rank, factorization, U V^T, projection) are not known terms. Define each one with a small table of numbers before using it, and keep matrix notation out of chat explanations. A 3 x 3 table with repeated row patterns made "rank" clear where a factorized-matrix example did not.

**Defensibility as the test of understanding.** You consistently ask what an explanation would sound like said out loud, and treat content that cannot be defended that way as not yet learned. Do not turn this into interview framing - stated directly on 2026-09-02, after core 6.1 was given tiers ranked by how often a topic gets asked: rank by how much of the system's behaviour a concept explains, never by how often it comes up. The instinct being described here is about whether an explanation holds together, not about who is listening.

---

## The Central Pattern: Concept vs Mechanism

The clearest signal across every checkpoint. **Conceptual understanding arrives fast; mechanism-level articulation lags behind it.**

Every open item in `weakness/04-ranking-stage.md` has the same shape - some version of *"understand conceptually, need to articulate the mechanism."* Same for the resolved ones:

| Topic | Concept (fast) | Mechanism (slow) |
|---|---|---|
| Cross-network layering | "stacking builds higher-order interactions" | *why* each layer adds exactly one order: the element-wise multiply by x_0 (the earlier "three things multiplied" version was wrong, see core 4.5) |
| Dead neurons | "dead neurons are bad" | gradient is 0 across the whole *batch*, not per-example |
| pos_weight | "it up-weights rare positives" | loss share vs gradient share are different quantities |
| Embedding dim formula | "64 caps it, //2 balances" | the constants are *measured*, not derived |

**What this means for teaching:** stop at "do you get it?" and you will get a yes that does not survive a follow-up. The productive next question is always *"walk me through the mechanism"* or *"show me the arithmetic."* Worked numeric examples close these gaps faster than explanation does - the pos_weight confusion resolved only once the gradient units were counted out.

### A third case: setup right, evaluation skipped

Section 5 turned up a variant that does not fit the concept-vs-mechanism split, and that would be mishandled by the standard response.

Asked three separate times for arithmetic, the setup came back correct every time and the number never did. The formula was written, then left unevaluated. Re-teaching would have been wrong - nothing was misunderstood.

**Diagnostic:** before re-explaining, check whether what is missing is understanding or just the last step. If the expression on the page is correct, the gap is not conceptual.

**The response that worked** was naming it as a habit and asking for the number, not another pass over the concept.

**Confirmed in Module 5.2.** The habit was named before the checkpoint rather than re-taught, and it did not recur on numbers - a question asking for arithmetic came back fully computed and explained. But it reappeared one level up: a question asking for a worked *case* got the principle instead. So the general form is **stopping short of the demonstration**, and the number-skipping is its narrow version.

### A fourth case: right knowledge, wrong doorway

Distinct from all of the above, and the one most likely to be mishandled.

Three times now - 5.1, 5.2 and 5.3 - a fact was stated correctly in one checkpoint answer and missed in another testing the same fact, minutes apart in the same session. The knowledge was present and articulable. Retrieval under a different surface form is what failed.

The 5.3 instance was a deliberate test: two questions on the same fact, placed four apart. The first got a complete, well-argued answer; the second got "I don't know the answer."

**Note the escalation.** 5.1's missed question got a wrong answer; 5.2's got an answer to a different question; 5.3's was not attempted. **The sense of not knowing is strongest exactly where the knowledge is most firmly held elsewhere.** That is worth saying to the user directly, because the subjective signal is actively misleading here.

**Diagnostic, and the reason this matters:** re-teaching is actively wasteful here, because the explanation has already landed and been repeated back correctly.

> When an answer is wrong, check whether the same fact was answered correctly elsewhere in the same checkpoint **before** re-teaching. If it was, connect the two answers rather than re-explaining either.

Taken with the case above, the standing instruction for this project is: **establish that the gap is in understanding at all before treating it as one.** In Section 5 it twice was not.

### A fifth case: the summary that is not an explanation

Section 6 produced the clearest instance yet, and it is the one that changes how to open a
subsection.

6.1.1 opened with "you are measuring a new model using a log that was written by the model you
want to replace." The sentence is accurate and it is the whole idea. It taught nothing. The reply
was "I don't fucking understand this, please explain this with simple examples."

The same point rebuilt as a six-item worked case landed immediately, and it also produced the
best checkpoint answers of the session. What changed was not the content but the direction:
**start at a concrete case small enough to hold in your head, work it fully, and state the
general rule only after the case has already shown it.**

The diagnostic is easy to apply before sending: **would this sentence make sense to someone who
does not already know the answer?** A correct summary reads as obviously true to the person who
wrote it and as noise to everyone else.

Two more style requirements came out of the same exchange and are recorded in `CLAUDE.md` with
before/after pairs. Sentences must be flat - one fact, no clause stacked on the end for emphasis,
no contrast set up and revealed. And no metaphor for a mechanism, no personification, no
sentence opening with a subordinate clause. The first version of the flat-sentence rule was not
specific enough and was violated within minutes of being written; the three explicit bans came
from that failure.

### "Why do we care about this?" means core stated a rule without its failure

Two questions in the 6.1.2 checkpoint had the same shape - "I don't even understand why we care
about this question" and "I don't understand why we need to discuss this?". Both pointed at a
place where core gave an instruction with no consequence attached to ignoring it.

This is worth reading as a defect report on core rather than as a gap in understanding. A rule
with no failure attached cannot be checked and cannot be remembered. The response that worked
both times was to supply the failure: what number you get if you do it the other way, and what
happens next.

### What worked teaching module 6.1

**The order that worked** was limitation first, metrics second. 6.1.1 taught what offline
evaluation cannot do before any metric was defined, and the checkpoint answers on it were the
strongest of the module. Teaching the metrics first would have made the limitation read as a
footnote.

**Every "why do we care about this?" was a defect in core, not a gap in understanding.** It
occurred twice, both times where core stated a rule with no consequence attached. Now a named
defect class in `CLAUDE.md`.

**The user's own questions produced more core material than the checkpoints did.** Six of the
questions asked during the lesson found content core did not have at all, including two things
that were simply wrong. The checkpoints found weaknesses in understanding; the questions found
weaknesses in the material. Both are needed and they are not substitutes.

**Style rules accumulated faster here than anywhere else**, in four rounds: plain declarative
sentences; then three explicit bans (metaphor, personification, fronted clauses) after the first
version was violated within minutes; then core-states-knowledge-chat-carries-examples; then no
word that has to be decoded. Each round came from the user naming a specific sentence. The pattern
worth noting: **a style rule stated as a principle does not hold. A rule stated with a
before-and-after pair does.**

**Second recurring confusion:** distinguishing *levels* of a system. Task weight vs learning rate. Within-task temperature vs between-task weighting. Per-example gradient vs batch-level gradient. When something oscillates or vanishes, the useful diagnostic question is "at which level?" - and that framing has been worth teaching explicitly each time.

---

## Learning Sequence

The order concepts actually landed, and what each depended on:

```
Scale constraint (3B items, 300ms)
  -> forces multi-stage architecture           [prerequisite for everything else]
  -> recall vs precision as distinct objectives

Neural network fundamentals
  -> activations, normalization, regularization, optimizers
  -> prerequisite for both contrastive learning and the ranking architecture

Contrastive learning (InfoNCE)
  -> requires: softmax, gradient flow
  -> unlocks: two-tower retrieval, and later CLIP (same objective, different towers)

Multi-task learning
  -> requires: class imbalance, gradient magnitude
  -> the hardest arc; several checkpoints needed re-teaching

Data pipeline
  -> temporal splits, feedback delay, label design
  -> prerequisite for understanding why offline != online

Retrieval stage
  -> requires: contrastive learning + ANN search
  -> CF taxonomy landed only after the stability insight (what goes stale how fast)

Ranking stage
  -> requires: MTL + neural fundamentals
  -> DCNv2 was the densest single module

Re-ranking stage
  -> requires: ranking understood as POINTWISE - the whole argument rests on it,
     and the modules that landed fastest were the ones that led with it
  -> requires: entropy, before any diversity metric can be read
  -> unlocks: the set-level framing, the most transferable idea in the project

Evaluation, production, reflection
  -> requires: everything above
```

**Prerequisite that was underestimated:** gradient magnitude reasoning. It is load-bearing in contrastive learning (where the gradient mass on negatives goes), multi-task learning (imbalance), ranking (pos_weight), and debugging (vanishing/exploding). Weakness in it surfaced in four separate places before being addressed directly.

---

## Where Understanding Is Still Thin

Tracked in `weakness/`; summarized here for sequencing.

**Open:**
- **Element-wise multiply as a memory mechanism** (`weakness/004`) - the benefit is clear, the mechanism is not fully internalized
- **Production debugging under time pressure** - **three occasions, never answered correctly** (Module 4.7, 5.2 Q6, 5.3 Q9), the last one not attempted. Core 3.3, core 5.2 and core 5.3 all carry the material now. Two specific missing pieces, identifiable from three samples: (1) the difficulty is never naming a plausible cause, it is the **discrimination step** - what measurement separates cause 1 from cause 3 when all of them produce the same symptom; the framing that helps is *measure the inputs, not the output*. (2) "nobody changed the config" is read as evidence the model is fine, when it is the reason to suspect a tuned constant - **a tuned constant is a measurement with an expiry date**
- **Segment analysis and tradeoff reasoning** in A/B results - flagged in the Module 4.7 checkpoint, not yet revisited
- **Stage attribution inside the pipeline** (`weakness/05`) - which stage selects and which orders. Surfaced twice in one module, the second time *after* the distinction had been taught, attached to the wrong pair of stages. Level confusion again, in its structural form rather than its numerical one
- **Correct knowledge not surfacing under a different framing** (`weakness/05`) - **the most consequential open item, and the one most easily mishandled.** Twice, in two modules, a fact was stated correctly in one checkpoint answer and missed in another testing the same fact minutes later. Re-teaching is the wrong response, because the explanation has already landed
- **Stopping short of the demonstration** (`weakness/05`) - improved on numbers after being named directly, then reappeared one level up when a question asked for a worked case and got the principle
- **Cross-domain transfer** (`weakness/05`) - **the gap most at odds with the purpose of this repository.** Two occurrences: the job-recommendations question was not attempted, and the e-commerce question dropped creator diversity as inapplicable rather than seeing it renamed to brand. The failure shape is holding a domain-specific instance as though it were the concept. The question that helps is "what is the axis along which redundancy hurts this user?", not "does this metric transfer?"
- **Reading a metric without its scale** (`weakness/05`) - a bounded metric was judged without its bound. The habit to build generalizes past entropy, to recall@K, nDCG, and any normalized score
- **Module 5.2 re-asks R1-R4, and Module 5.3 Q7/Q9** (`weakness/05`) - **open by the user's decision**, priority calls rather than demonstrations of understanding. All are written into core if revisited

- **Layer-by-layer interaction mechanism** (`weakness/04`) - listed as closed until 2026-09-16. The explanation that closed it counted the weight as an interacting factor, which is wrong. Core 4.5 has the corrected mechanism, and it has not been taught

**Recently closed:**
- Strategic sparsity vs dead neurons (core 4.6, batch-level framing)
- CLIP vs BERT vs ResNet (core 8.2, reviewed)
- pos_weight loss-vs-gradient (core 4.7)
- Temperature vs task weighting (core 1.4 Part 4.6)

---

## Concept Connections

Cross-links that took time to see, and are worth reinforcing because they compress a lot:

**One constraint explains the whole architecture.** Scale + latency forces staging; staging forces recall-vs-precision specialization; specialization is why retrieval and ranking need *different negatives* (Part 3.7) and *different labels* (Part 2.4).

**"Does it go stale faster than you can refresh it?"** decides every caching and CF question. User preferences move hourly, so they are computed at serving time. Video co-occurrence moves daily, so it is precomputed nightly. The two CF types that failed both tried to precompute something that decays faster than the cycle.

**Contrastive learning appears twice.** InfoNCE trains the two-tower retrieval model, and the *same* objective trained CLIP - just with text/image towers instead of user/item. Understanding one gives you the other for free.

**Cold-start is not "low recall" - it is "most sources return nothing."** Reframing it that way (Part 3.6) explains why blending weights must shift by segment rather than staying fixed.

**Offline != online** connects data quality (position and selection bias), evaluation (why A/B testing is mandatory), and production (feedback loops). It is the thread linking Sections 2, 6, and 7.

---

## Method Notes

What has worked, worth repeating:

- **One-by-one verification with a written checklist.** Used for the 84-question Q&A audit and again for the core proofread. Both found defects that batch review had previously labeled clean.
- **Adversarial review by a second pass.** The core proofread caught errors in content written earlier the same day, including fabricated softmax outputs and a live scoring bug replicated across three files. Self-review at write time did not catch them.
- **Citations as an integrity check.** `*Consolidates: [[Qxx]]*` makes coverage mechanically verifiable - every question cited, no dangling references. Broken provenance is detectable by script rather than by reading.
- **Checkpoint questions about production trade-offs are generative, not just diagnostic.** In Section 5 a checkpoint answer contained a correct technical objection to something core asserted, and the objection held up when the arithmetic was checked. This is the first core defect found by the user rather than by review. The `Step 2` table already predicts it - "pushes back with a plausible counter-argument" means check core first - but this was the first time it fired on a checkpoint answer rather than on a question. Consequence: grade a checkpoint objection by verifying the claim, not by comparing it to the expected answer.

- **Two files can each be correct and jointly wrong, and no per-file review finds it.** Two defects this project shipped were invisible to every check in place: a claim corrected in four core files survived in `qa/`, and core 5.1 and 5.2 used the same worked example while disagreeing about its data. Reading either file alone shows nothing wrong. **When two files share an example or a constant, diff the shared data explicitly** - that is the only thing that surfaces it. Now partly automated in `check-constants.py`, which is worth extending whenever a number becomes load-bearing in a second file.

- **Two defect classes to check for by name, not by reading.** Fabricated arithmetic is the known one. Section 5 added a second: **unsourced claims of authority** - core asserted that MMR "works across Netflix, YouTube, TikTok," a statement about what named companies run internally that nothing could support. It is more dangerous than a wrong number because it sounds like domain fluency and collapses under one follow-up. The defensible version cites the method's origin (Carbonell and Goldstein, SIGIR 1998) and says the practice is standard, without naming who does it.

- **Answer the question that was asked, in the first sentence.** Stated with strong frustration twice on 2026-09-16. Asked how serving weights are computed after calibration, the answer explained calibration methods instead. Asked for an elementary explanation, the answer said "change the guess 0.30 into 0.10" without naming what does the changing. What worked both times: the direct answer first ("nothing computes the weights; you choose them from business value, then A/B test"; "a separate lookup step after the model"), then the smallest example.

- **A right conclusion does not certify the explanation that reached it.** Found twice in the 2026-09-16 audit. The cross-network order count reached "7-way after 6 layers" through two errors that cancel, and it was recorded as the explanation that helped. A 5.3 checkpoint answer was graded correct because it matched core, and core was wrong. Grade the mechanism step by step, and grade an answer against what is true, not against what core says.

- **Show the metric before and after rather than explaining invariance.** Computing a diversity metric on a slate, permuting the slate, and computing it again closed the point in one pass, where an argument about symmetric set functions would have needed several. Same shape as the pos_weight fix: count the units out.

---

## Paper Reading Mode (started 2026-10-04, Wukong)

A different loop from the module learning loop. The user reads the paper alone and asks a question each time a sentence blocks them. Claude reads the paper first, but does not consolidate anything until the user asks. Stated directly: if Claude consolidates alone, "I still didn't understand anything".

**What the questions look like.** Almost every question quotes one sentence and asks about one term: scaling law, GFLOP, multi-hot, binary exponentiation, LCB, nF. So the paper's vocabulary is the first barrier, before its argument. Answer the term, then connect it back to the quoted sentence.

**Shapes are a strong handhold.** Five of the seventeen questions were about tensor shapes (n x d, FMB output, the attentive Y steps, a full layer end to end). A table with one row per step and one column for the shape was asked for again and again ("give me the output shape of each of the 3 steps"). So for any architecture, give a shape table by default.

**Anchor new architectures to known ones.** Comparisons to DCNv2 (Part 4.5), DLRM/DeepFM and the two-tower model gave each new block a place in the pipeline. The order-growth table (DLRM 2, DCNv2 L+1, Wukong 2^L) placed binary exponentiation without a derivation. This is the architecture-first style recorded above.

**A pushback was correct.** "Not only sparse scaling, also deeper?" was right, and the paper agrees. Per the Step 2 table, a plausible counter-argument means checking the text, not assuming the user is wrong.

**Communication style changed the same day.** The logic-first rule (parent `CLAUDE.md`) was set at the start of this session: conclusion first, visible because/so links, one step per sentence. All answers in this session used it. Whether it works is still on trial.

---

*Last updated: 2026-10-04*
*Status: 2026-09-16 audit fixed core defects across Sections 1-8 without teaching; see CLAUDE.md Current State. Sections 5 and 7 done, Module 6.1 complete, Modules 6.2-6.5 taught and checkpointed. Deferred by the user: 6.2.3-6.2.4, Module 6.6, the 7.1 checkpoint. Section 8 deferred. The learning loop has no open target - the next session starts from whichever deferred item the user picks.*
