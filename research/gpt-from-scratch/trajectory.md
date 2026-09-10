# Trajectory — How to Teach This Material to This User

**A pattern document, not a content document.** It records *what worked when teaching*, never what is true
about Transformers. Test before adding a line: **if it would need updating when `core/` changes, it does not
belong here.** No numbers copied from core, no summaries of what was learned.

Updated in Step 5 of the learning loop, after each module.

---

## Status

**Twenty-five modules checkpointed, and only one closed. Sections 1 to 5 are complete.** 1.1 was delivered as Tier C framing and not checkpointed.

| | Modules | State |
|---|---|---|
| **closed** | 1.3 | every item resolved, no drill |
| **can close** | 3.1, 3.3, 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 5.3, 5.4 | every item resolved, no drill; awaiting the user's call |
| **open** | 1.2, 1.4, 2.1, 2.2, 2.3, 2.4, 3.2, 3.4, 4.4, 4.8, 5.1, 5.2, 5.5, 5.6 | unwritten drill, unverified re-teaching, or both |

**4.4 is the sharpest case.** It was answered 6 of 6 on everything gradeable - including the shape walk, a
predicted trap - and still cannot close, because **D6 is unwritten**. Twenty-five modules checkpointed, zero
drills written, and D6 is the one `CLAUDE.md` names as the drill to write cold. **5.1 then did the same thing** - 6 of
6, D7 unwritten, open.

**Zero drills written.** D1 through D5 are all outstanding. Reading fluency is the only thing this repo has
measured.

**Evidence quality differs by module and it matters which is which.** 1.2 was stopped before its third
checkpoint round, so nothing below about explanation form comes from it. 1.3, 1.4, 3.1 and 3.3 each ran a full
round plus re-asks that came back correct; those are the entries to trust.

> **Process note, 2026-09-07.** This block was stale from the 1.4 session until now - it read "Three modules
> taught" while eleven had been. Every update in between used a plain string replace with no assertion, so
> each silently did nothing once the anchor text drifted. **Assert on every edit to this file**, and re-read
> the block rather than trusting that a write landed.

---

## What order worked

*Prerequisites discovered the hard way are the most valuable entries in this file - a dependency that only
became visible when its absence broke an explanation.*

- **Shapes must be pinned before they are reasoned about, even one module early.** 1.2 discusses the
  vocabulary dimension without ever writing the token embedding table's shape; that table is 2.1's material.
  The learner reasoned about the table correctly and described it as `1 x vocab_size`. Teaching 1.2 again,
  state `vocab_size x n_embd` at the point the vocabulary dimension first comes up, and do not wait for 2.1.
- **The same applies to the loss direction, and it is worse.** 1.3 reasons with "train loss falling, val loss
  rising" while 2.2 is where `-ln(p)` is derived. The learner had the overfitting concept fully and the
  direction of the number not at all. **State that loss is surprise and lower is better before any module
  argues from a loss comparison** - which is 1.3, five modules before core derives it.
- **Generalizing from the two:** this material repeatedly *uses* a quantity one or more modules before it
  *defines* it. Each such gap has now produced an error. When teaching module N, check what N reasons with
  that N has not defined.

---

## What form of explanation landed

*Worked numbers · analogy · diagram · code · counterexample · shape walk. Be specific about which, and for
which kind of concept.*

- **A small table of worked values, ending in a two-column before/after.** The `-ln(p)` ladder from
  `p = 1.0` to `p = 0.01`, then a memorizer run through it on both splits, fixed an inverted direction in one
  pass. **Verified** - both re-asks came back correct and one reproduced the mechanism unprompted. This is the
  strongest single piece of evidence in the file.
- **Anchoring a new table on a number already met.** The `-ln(p)` ladder included the `1/65 -> 4.174` row from
  1.1. Reusing a known value as one row of an unfamiliar table appears to do a lot of the work.
- **Walking the actual code path instead of stating the correction.** For an invented `padding` step, computing
  `100 - 256 = -156` and showing the call cannot run landed where "there is no padding" would not have.
- **Writing the formula and reading its indices.** Three for three on the hardest structural facts, each of
  which had resisted a plain assertion:

  | Module | Fact | The argument that landed |
  |---|---|---|
  | 1.4.5 | batch rows never mix | `logits[b,t,:] = table[idx[b,t]]` reads `idx[3,t]`, never `idx[0,t]` |
  | 3.2.2 | which outputs a change reaches | output row `t` is a mean over rows `0..t`, so input 0 is in every one |
  | 4.2.2 | no communication after the projections | `k[b,3,:] = x[b,3,:] @ W_k` mentions position 3 and nothing else |

  The generalisation now in core: **does the operation's formula contain more than one position index?** Pair
  it with two-by-two worked numbers - in 4.2 the index argument alone failed and the numbers settled it.
- **Substituting into the running example rather than restating the rule.** For an off-by-one in a slice
  boundary, showing that the wrong rule predicts 57 where the example gives 56 fixed it in one pass;
  restating "the boundary is inclusive" would not have. **Verified** - both re-asks correct, one unprompted.
  This is the same shape as the two entries above: *run their version and show where it breaks*, rather than
  assert the correct version. Three for three so far.
- **Pointing at the learner's own contradicting answer, in the same round. Five for five, and the strongest
  move in this file. Look for the contradiction BEFORE writing any explanation** - it has appeared in five
  of the last eight checkpoints.

  | Module | Right under | Wrong under | Resolved by |
  |---|---|---|---|
  | 1.2 | "why is 1.1M vs 300B misleading" (Q5) | "where did the information go" (Q2) | quoting Q5 back |
  | 3.1 | "what does the split detect" (R3) | "give both losses" (R1) | naming the contradiction |
  | 4.3 | "which vectors are dotted" (Q4) | "compute `wei[1][2]`", "which index attends" (Q2, Q5) | applying Q4 to both |
  | 4.5 | "only the head size decides that" (Q2) | "scales with the embedding size" (Q1) | quoting Q2 back |
  | 4.7 | "q from itself, k v from external" (Q2) | "which comes from the reader" (Q3) | quoting Q2 back |

  In every case a fresh explanation had already failed or would have been wasted. **Look for the contradiction
  before writing another explanation.** And the follow-up that sticks is a *verbal habit* rather than a
  restatement - "row `i` supplies `q`, column `j` supplies `k`", said before evaluating anything.
  In 3.1 two explanations of "the unmasked model's validation loss stays low" both failed. What worked was
  naming a contradiction inside the learner's own answers: R3 had said the split *cannot detect* an unmasked
  model, which requires both losses to look **good**, since a high validation loss is the only alarm the split
  has. That settled it, and a third phrasing (R4) then came back fully correct. **Look for the contradiction
  before writing another explanation** - it worked in 1.2 across questions, and in 3.1 within one round.
- *Not evidence:* everything delivered in 1.2 after the checkpoint stopped. Do not record it as landing.

---

## What did not land

*Just as useful. Record the approach and why it failed, not just that it did.*

- **Open "where did X go" phrasing draws description instead of mechanism.** Asked "where did the information
  go, in terms of the two axes," the answer described what the two tokenizers do. Asked "which gets cheaper,
  which more expensive, and by what factor," the answer was correct and quantitative. **Name the two things
  to compare and ask for a direction and a factor.** This held across four questions and is the single most
  actionable line in this file.
- **Multi-part questions get their first part answered and the rest dropped.** Three questions in 1.2 had a
  trailing clause ("...and what goes wrong if", "...what would have to be different") that went unanswered
  while the first half was answered well. **Fixed in 1.3** by asking one thing per question, and the answer
  quality rose immediately: four of six correct on the first round, against one of six in 1.2. Keep doing it.
- **Asking for a number gets an expression or a description, not a value.** Three occurrences now: asked what
  `len(data) - block_size` evaluates to, got an explanation of the expression's purpose; asked for the example
  count at `B=64, T=256` with "give the number", got `256 * 64`. Saying "give the number" is not sufficient.
  **Ask for the value and the meaning as two separate questions.**
- **Stating a fact in advance does not prevent the error; only running their version does.** This is the
  sharpest negative result so far. The `C` collision was flagged during teaching, under its own heading, with
  the 65-vs-384 split spelled out - and the very next question came back "vocabulary size." Compare the three
  successes, all of which *substituted into the learner's own version and showed it breaking*. **A warning is
  not a test, and being told is not the same as being caught.** Where a trap is known in advance, prefer
  making them apply the rule to a case where it fails over telling them the rule.
- **Claims I improvise while teaching are the least-verified content in the session. Twice now they have been
  wrong, and both times core was silent on the point.**

  | Module | What I said | Why it is wrong | Core had |
  |---|---|---|---|
  | 2.3 | "at step 100 the model recomputes 99 predictions" | false whenever `block_size < 100`; the crop that falsifies it was three lines above in the same block | no quantification at all |
  | 2.4 | "the optimizer takes a step a hundred times too big" | that is the SGD answer; this code uses **AdamW**, which is nearly invariant to a uniform gradient rescaling | "the sum of all gradients", no consequence |

  The pattern is exact: **core states a mechanism without its consequence, and I supply the consequence from
  general intuition rather than from this code.** Rule: if a claim is not in core, derive it against core's own
  constraints before saying it, or write it into core first. Four of Section 2's errors trace to my material
  rather than to recall.
- **My own examples caused two of the errors in 2.2, and that is a question-design fault, not a learner one.**
  A "which is it closer to" question used `p = 0.17`, whose loss of 1.77 sits almost exactly midway between
  the two options, so it discriminated nothing. And a weather model with **4** outcomes was introduced in the
  same breath as the character model's perplexity of **4.4**, which invited precisely the comparison that was
  then made - concluding the finished model is worse than random. **Never place a second model's numbers
  beside the anchor being taught.** Introduce the contrast only after the anchor has been tested.
- **I am not reading this file before writing checkpoints, and it shows.** Two findings recorded here were
  broken by me within a few modules of writing them down:

  | Recorded finding | Broken in |
  |---|---|
  | "never ask a question whose answer is a sentence in the material just delivered" (after 2.4) | 4.1 Q3, whose answer was my own sentence verbatim |
  | "asking for a value has failed five times; ask for a comparison instead" (after 2.2) | 3.3 Q1, 4.1 Q1, 4.1 R1 - now seven occurrences |
  | "never improvise a claim core does not state" (after 2.4) | 2.3, 2.4, and **5.3** - three occurrences |

  **The third instance is the one that should change the rule.** Teaching 5.3 I wrote "residuals alone move
  2.24 -> 2.08" into core. It contradicted 5.4.4 *and* 6.2.1, both of which say the rung bundles three
  changes. The rule as written - *derive it against core's constraints* - has now failed three times, because
  it relies on me remembering to.

  **Replace it with something mechanical: before writing any number into core, `grep` for it elsewhere in
  core first.** `grep -rn "2.08" core/` would have caught this in one second. The same check would have
  caught the GPT-2 token counts and the Section 3-to-4 seam contradiction.

  **A second check is needed for derived claims.** 5.6.3 said the enlarged model is "roughly 100x larger"; it
  is **255x**. `grep` finds nothing, because "100x" appears nowhere else - there is no second copy to
  disagree with. **Recompute any ratio the prose asserts**, using a formula validated against a number core
  already states. Here the parameter formula reproduced 6.3's exact 10,788,929, which is what made the 255x
  trustworthy.

  **It worked on its first outing.** Before teaching 5.5 I ran `grep -rn "2.06" core/`, got seven files, and
  confirmed they agreed. The defect that module *did* have - a miscount of the LayerNorms - was prose rather
  than a number, and needed a different check: **count the things the prose claims against the code.**

  The expressions have been correct every time, so the value habit is a **reporting preference and not a
  gap** - stop counting it as an error and stop asking.

  **A third and fourth question-design fault, both in the 4.2 checkpoint.** Q5 asked "what breaks if
  `head_size = 20`" - nothing breaks, because `MultiHeadAttention`'s projection is
  `nn.Linear(head_size * num_heads, n_embd)` and adapts. Q7's phrasing was opaque enough that the learner
  said so rather than guessing, which was the right response. **Check a question's premise against the
  reference code before asking it**, which is the same obligation as grading against the source. **Re-read this file's "what did not land" section
  before writing any checkpoint.** A lesson recorded and not applied is worth nothing.
- **Asking for a value has now failed seven times; it is a reporting habit, not a gap. Stop asking.** "Give the number", "to two decimal places" -
  the answer comes back as the expression each time. The expressions have been correct, so this is a reporting
  habit rather than an inability to compute. **Ask for a comparison instead** ("larger or smaller than the
  65-character case"), which was answered correctly and tests the same understanding.
- **A chained pair of questions only chains if the second is sensitive to the first's error.** In 3.4 I asked
  for a row of `wei` and then for its softmax, expecting the second to catch a mistake in the first. It could
  not: **softmax is shift-invariant**, so the wrong row `[1,1,-inf]` and the right row `[0,0,-inf]` both give
  `[1/2,1/2,0]`. The error passed straight through. Before chaining questions, check that the second step is
  not invariant to the thing the first tests.
- **The learner now asks for a specific *form* of explanation, not for the content.** Two instances, one
  module apart, and they want opposite things:

  | Module | Asked for | Right response |
  |---|---|---|
  | 5.2 | *"so if someone asks me why I still need FNN..."* | the **sayable** version - compress, layer it by how hard the push is |
  | 5.3 | *"could you give me the mathmatic explaination"* | the **rigorous** version - write the chain rule out |

  Three contributed framings now, all from teach-back or form questions: two-kinds-of-one-hot (4.5), the
  three consequences of a plain list (5.1), and "learning the change on top of `x` is easier than learning
  everything from scratch" (5.4) - which is the ResNet paper's own motivating argument and the origin of the
  word *residual*. **Core lacked all three.**

  Both requests came *after* a correct answer on the mechanism, so neither was a gap. **Read a request about
  form as a signal the content has landed**, and give the form asked for rather than re-explaining. Both
  produced improvements to core - the convex-hull argument and the `I + J` expansion.
- **Articulation requests are a distinct mode, and 5.2 produced the first explicit one.** After answering the
  mechanism correctly, the learner asked *"so if someone asks me why I still need FNN if I already have
  softmax which is non-linear"* - how to **say** it, not how it works.

  The right response is rehearsal, not re-teaching: a 15-second version, a one-push version, and a strongest
  version, plus two numbers to have ready. Producing the strongest version (attention cannot leave the convex
  hull of its values) turned out to improve **core**, which had no such argument.

  **Watch for the shape:** "how do I answer if someone asks" means the content has landed. Do not re-explain
  the mechanism - compress it, layer it by how hard the push is, and name the trap in the question.
- **Metaphors I did not define, called out by the learner at 5.2.** *"don't use words like 'routing'
  'payload' ... too abstract for me to understand"* - and they were right. Neither word was ever defined, and
  core carried them **13 times** across 3.1, 3.3, 4.1 and 4.4. All replaced with plain phrasing.

  **The test before using one: does a plain phrase of the same length exist?** If it does, the metaphor is
  decoration. "Payload" replaces "what gets aggregated" - same length, less clear. "Routing" replaces "the
  weighted sum" - same length, less clear. Compare the repo's own Plain Language rule: a technical term earns
  its place by replacing a *sentence*.

  This is the first time the learner has corrected my **language** rather than my content. Worth inviting -
  the same instinct that produced the two-kinds-of-one-hot framing.
- **A question whose answer is a sentence in the material just delivered is not a test.** Checkpoint Q6 on
  1.4 came back as the teaching text verbatim, trailing note included. **Second occurrence in 2.2**, where the
  perplexity teach-back returned the closing line of the teaching block. Correct, and worth nothing as
  evidence.
  **Prefer questions whose answer is a value, a shape, or a substitution into the running example** - none of
  those appear ready-made in the text. The re-ask ("4 tensors of length 8 into `torch.stack`, what shape")
  could not be copied, and was answered correctly.

---

## Standing instruction: refuse to supply scripts

*Named by the learner 2026-09-09 as **"one of my extreme weaknesses - always push me hard on this."***

**The learner reaches for a finished answer to memorize, and it does not present as a request to memorize.** It
arrives as a request for a clean final version. Eight times in one session:

```
"give me the final clean answer directly"        1.7, 1.8, 2.3, 2.5
"give me the final clean answer to X"            2.1, 2.4, 2.7
"write it and close the group"                   1.10
```

**Refuse all of these forms, not just the literal "how would I say this".** Give the chain of claims with the
*because* between each step. When the learner says they do not understand, that is a request to **decompose the
step**, never to rephrase it.

**Why it matters more here than it would elsewhere:** this repo has already measured the failure mode. Twice in
Group 1, a fact the learner had settled *in their own words* did not surface when the question arrived in
different vocabulary (`weakness/` W3). A memorized paragraph is the limiting case of that - zero phrasings
other than the one rehearsed. And the whole finding above about plants confirming retention but not transfer
says an interview asks in *its* words, not the material's.

**The tell to watch for:** a request for the answer arriving immediately after a Partial or an unfinished
attempt. That is the moment the loop is being short-circuited, and it is the moment to hold the line.

**Refusing works, tested once on 2.7.** The request came in as *"give me the final clean answer to 2.7's (1)
and (2)"*, immediately after the logic had been worked through in conversation. Instead of writing it, the four
pieces were listed back with an attribution to where the learner had produced each one, and they were asked to
assemble it. They did, unaided, and part 1 came out clean. **The pieces were already there; what was missing
was the belief that they were.** Listing them back with attribution is the move - it is not a refusal so much
as showing the work is done.

## Recurring shapes

*Promoted from `weakness/` once a pattern appears across several unrelated topics. A single occurrence is a
weakness entry; a pattern across sections belongs here.*

### Correct conclusion, wrong mechanism - **PROMOTED**

Three occurrences across three consecutive modules on unrelated content, so this is now a shape rather than a
candidate (`weakness/` W2, W4, W6):

| Module | Conclusion, correct | Mechanism under it, wrong |
|---|---|---|
| 1.2 | the token embedding table does not change | its shape given as `1 x vocab_size` |
| 1.3 | a memorizer is overfitting | loss direction inverted both ways |
| 1.4 | nine characters hold eight examples | slice boundary off by one |

Each time the conclusion was reached *from* the wrong mechanism and came out right anyway. **A correct answer
is not evidence.** The practical rule: ask for the shape, the value, or a substitution into the example -
never for the consequence, because the consequence is what survives a broken mechanism.

### A fact confirmed in one costume is not confirmed in another - **NEW, and the most consequential**

Two instances in a single checkpoint (2.2), on unrelated facts, both previously **answered correctly**:

| Fact | Right when phrased as | Wrong when phrased as |
|---|---|---|
| batch rows never interact | "name the mechanism that lets two batch rows exchange information" (1.4) | "does row 0 change the logits for row 3" (2.2) |
| the causal boundary is inclusive | "which slice of `x` is the context for `y[5]`" (1.4) | "which positions can position 5 not see" (2.2) |

The second had been re-taught **and verified correct** in Section 1, then came back wrong one section later in
attention wording rather than slice wording.

**So a verified re-teach is verified only against the phrasing used to test it.** This is the strongest
argument yet for the drills: writing `Head` from a blank file cannot be passed by a fact that only surfaces
under one description. Practical form: **re-test a closed fact in a different costume one module later**, and
treat a first-attempt failure there as a real weakness rather than a slip.

**The remedy was tried in 2.3 and 2.4, and it worked both times.**

| Module | Fact re-tested | Wording used | Result |
|---|---|---|---|
| 2.3 | `B` vs `T` ([[W4]]) | "does row 0 change what row 2 samples" | correct |
| 2.3 | causal boundary ([[W6]]) | "which positions does the final prediction depend on" | correct, with an unprompted general-vs-bigram split |
| 2.4 | computed vs used ([[W7]]) | "how many forward passes does one `estimate_loss` call run" | correct |
| 2.4 | claim-type ([[W8]]) | "is this a crash, a slowdown, or something else" | **classification** correct, mechanism under it wrong |
| 3.4 | the v3-to-v4 seam ([[W6]], a core defect) | "name the three things that change" | all three correct |
| 4.1 | the two zeros ([[W8]]) | "scores are all zero - what weights, and what does a zero score mean" | substance correct |
| 4.2 | index bounds / shapes | "give the shape of `k`", "give the last dimension of `q`" | correct |
| 5.2 | per-position projections ([[W3]] Sec 4) | "change `x[b,1]`; does `ffwd(x)[b,3]` move?" | correct |
| 5.4 | residual stream vs embedding ([[W10]] Sec 4) | "point at the line that makes the name wrong" | correct |
| 5.5 | `B` vs `T` at LayerNorm | "does batch row 0 affect row 3's LayerNorm output?" | correct |
| 5.6 | mode-dependent modules ([[W9]] Sec 2) | "name every module that differs between train and eval" | correct, and noted BatchNorm is absent |

Eleven plants, eleven correct at the level being tested. The 3.4 result is the strongest: that fact was **wrong in
core** one module earlier, in two files, and the corrected version survived a differently-worded question
immediately after. **Plant one re-test of a regressed fact in every
subsequent checkpoint, worded from the new module's material.** It costs one or two questions of eight.

Note the 2.4 result carefully: the *classification* landed and the *mechanism* did not, which is the same
split as the promoted shape below. A passed plant confirms the layer it asked about and nothing beneath it.

**Eleven-for-eleven proves less than it looks, and the interview question bank is what showed it.**

Every plant above is worded from **core's own material** - the new module's vocabulary, chosen by the person
who wrote the explanation. The question bank words questions from the **interview's** side instead, and the
same class of fact failed twice inside one group on 2026-09-09:

| Question | The fact needed | Where the learner had already written it |
|---|---|---|
| why `block_size` is a hard ceiling *(since dropped)* | learned position tables hard-stop; formulas degrade | three questions earlier, same group |
| how many examples a `T+1` chunk holds | packing forces the mask - the answer sits one step right | two entries earlier, same group |

Both facts were **settled, in writing, by the learner, in the same file**, and neither surfaced when the
question arrived in outside vocabulary.

**So the plants confirm retention against in-house phrasing. They do not confirm transfer.** Those are
different claims, and only the second is what an interview measures. This does not weaken the plant practice -
keep it - but it bounds what a passed plant licenses you to conclude, and it means **the question bank is the
first instrument in this repo that tests transfer at all.** Expect its early groups to find facts that every
checkpoint already passed.

### Index bounds, at both ends - **PROMOTED**

Three occurrences across three sections, each at a different boundary, each in an otherwise-correct answer:

| Section | Slip | Correct |
|---|---|---|
| 1.4 | `x[:t]` given as the context for `y[t]` | `x[:t+1]` - inclusive |
| 2.2 | "equal and after position 5" cannot be seen | position 5 sees **itself** |
| 3.2 | "rows 5 -- 8" in a length-8 tensor | rows 5, 6, 7 |

Two anchors cover all three: **the last index is `T-1`, never `T`**, and **the causal window includes the
current position**. Both were individually re-taught and verified, and the third occurrence still happened -
consistent with the costume finding above.

**Practical form:** whenever an answer names a range, **check both ends.**

*Corrected 2026-09-08.* This line previously said "the lower end has been right every time; the upper end is
where it goes." A fifth occurrence at 5.3 landed on the **lower** end - "positions between 1 and 7" where the
causal window is 0 to 7. The generalisation was drawn from four samples and did not hold at five. Neither end
is safe.

**Fourth occurrence, 2026-09-07, and it is in `core` rather than in an answer.** 4.6.2 read "node `t` has `t`
incoming edges plus a self-loop" - `t+1` sources - while the table one line above it said node 8 reads from
1-7 and itself, which is 8. **So this is a property of the material, not only of the reader.** Edge counts and
ranges in this repo need checking at both ends wherever they appear, including in prose I wrote.

### Answers returned as verbatim quotes of the teaching text - **PROMOTED**

**Ten occurrences across eight modules**, and it has not slowed: 1.4 (`torch.stack`), 2.2 (perplexity
teach-back), **three of seven answers in 2.4**, a numerical variant in 3.2, then 4.1, 4.4, 4.5 and 4.7 - one
in each. Several included fragments addressed to the reader rather than parts of any answer.

**Every one of these is a question I wrote badly**, after recording the rule against them. The count is a
measure of my compliance, not the learner's.

Such answers are correct and carry no information. **This is a defect in the questions, not the learner.** A
checkpoint that can be passed by scrolling up has failed at its only job.

**The rule:** never write a question whose answer is a sentence in the material just delivered. Require one of
- a **computed value** ("how many forward passes"),
- a **shape** ("what comes out of `logits[:, -1, :]`"),
- a **substitution** into the running example ("feed it `[3, 1]`"),
- a **prediction about a case never shown** ("is this a crash or something else").

Every question of those four kinds in 2.4 was answered in the learner's own words. Every question that could
be quoted, was.

**The rule then produced the first clean checkpoint in the repo.** 3.3 was written with seven of eight
questions in those four forms and came back **8 of 8** - against 1/6, 4/6, 5/7 and 5/7 in earlier modules.
Some of that is 3.3 being mechanical arithmetic rather than a distinction, so do not over-credit the question
design alone. But the earlier checkpoints were not failing on their content either; they were failing on
questions that could be answered without computing anything.

### Still candidates

- **A gap filled with an invented mechanism** (`weakness/` W5). Twice - "augments the data" in 1.2, "extra
  padding" in 1.3. Did not recur in 1.4. Highest-risk habit on this material specifically, because `gpt.py`
  has no padding, no data loader and no masking utilities; general ML experience will supply machinery that
  is not there.
- **A stated cost stored as a benefit** (Section 1 `weakness/` W1). The material says "X is affordable here"
  repeatedly - in 1.3 about the split, in 1.4 about chunking, in 5.6 about dropout. Flagged in advance in both
  1.3 and 1.4 and did not recur in either.
- **A coincidence in the baseline taken as a definition** (Section 2 `weakness/` W1). `C` equals `vocab_size`
  in 2.1 only because the table is square; it was reported as the meaning of `C`. First occurrence. **Watch
  it in Section 4**, where `head_size` and `n_embd` coincide in the single-head worked example and separate
  once there are six heads - the same trap with different letters.

### The pre-written predictions have almost no hit rate

`weakness/` files each carry traps written on 2026-09-02, before any teaching. Twelve have now been tested:

| Section | Materialized |
|---|---|
| 1 | 0 of 3 - though `B` vs `T` did regress later, in Section 2 |
| 2 | 0 of 3 |
| 3 | 1 of 3 - the two zeros |
| 4 | **1 of 5, final** - `head_size` vs `C` in the scale factor |

**Two in fourteen**, and Section 4 - the section this repo calls the crux - finished 1 of 5. Meanwhile every real weakness logged was something no prediction named. The two that came
closest were aimed one level to the side of the actual gap: Section 2 predicted confusion about `view(B*T,C)`
and got confusion about whether `B` and `T` mix *inside the model*; Section 4 predicted confusion about the
`n_embd`/`head_size` *sizes* and got a question about the *mechanism* connecting them.

**Do not use them to steer teaching.** They are cheap to check off and worth resolving honestly, but the three
audit paths below have found everything that mattered.

### The learner connects modules unprompted, and sometimes beats core

Second signal of the same kind as the framing contribution below, and worth watching. In the 4.8 checkpoint,
asked what breaks if `device=device` is omitted from `torch.arange(T)`, the answer connected it to **4.4.4's
`tril` and `register_buffer`** - "the failure mode is identical" - a link that was not taught in 4.8 and is
correct: same root cause, a tensor left on the CPU while the model moved.

**Third occurrence, 5.1.** Asked what breaks when `nn.ModuleList` is replaced by a plain list, the answer
named `register_buffer` as the same family - correct, both are PyTorch's *this belongs to me* registration -
and gave **three** consequences where core and I had given one. That table is now core's.

| Module | Link made | Taught here? |
|---|---|---|
| 4.8 | missing `device=device` is 4.4.4's `tril` failure | no |
| 5.1 | `nn.ModuleList` is `register_buffer`'s family | no |
| 5.1 | a plain list loses `.parameters()`, `.to()` **and** `state_dict` | no - core said only the first |

**Cross-module links now come from the learner as often as from me, and twice the answer has been more
complete than core.** Checkpoint questions that name one module invite this; questions that quote a definition
do not.

### The learner has started improving the material

New as of 4.5, and worth watching rather than assuming. Checkpoint Q7 asked what is wrong with "scaling keeps
attention diffuse, so the model never learns to focus." The answer given was **better than core's**:

> There are **two kinds of one-hot**. At initialization it is random noise frozen in place; after training it
> is learned knowledge. Scaling opposes the first and enables the second.

Core had said scaling "keeps attention diffuse at initialization" and "lets the sharpening be learned" -
which invites exactly the misreading the question was probing. The learner's version makes the target
explicit, and it has been written into 4.5.4 and cited to them.

**What this changes about teaching.** Up to Section 3 the useful signal was errors. From here, an answer that
*differs* from core is worth reading as a possible improvement before it is read as a mistake. The teach-back
questions are the ones that produce these, so keep at least one per checkpoint even though they are the
easiest to answer by quoting.

### Three audit paths, and they find different things

Not a learner pattern - a property of the loop. Each has now found defects the others structurally cannot:

| Path | Finds | Cannot find |
|---|---|---|
| **checkpoint questions** | what the learner has not grasped | anything wrong with the text |
| **learner questions** | unclear, missing or self-contradicting *prose* | errors the learner has no reason to doubt |
| **grading against the source, not against core** | places where core is confidently wrong | nothing about the learner |

The third path is new and it produced the sharpest finding so far. In 3.3 the checkpoint was answered 8 of 8,
and the *correct* answer to Q7 was wrong about the code - because core said so, in two files, contradicting a
third. **Grade against the reference implementation, not against core.** A correct answer is not evidence core
is right.

### What the learner's own questions do

**Twelve unprompted questions so far, and every one found a real gap.** They are the highest-yield instrument
in this loop by a wide margin, and 3.1 made it decisive.

| Module | Question | What it exposed |
|---|---|---|
| 1.4 | do the random chunks overlap, or is the corpus partitioned? | core said "random chunks" twice and never said which |
| 2.4 | why no warmup or cosine decay? | core's LR table read like a schedule; it is three separate constant-rate runs |
| 2.4 | no epoch is mentioned in the code | correct - and 2.4 never said so, though 1.4.1 did |
| 3.1 | is `y` `x` shifted right by one? | "shifted" is ambiguous - right for the window, left for the elements |
| 3.1 | lower triangle - the top-left half? | core never drew it, and the guess was wrong. Exposed two more defects while fixing it |
| 3.1 | encoder or decoder for a recommendation sequence model? | core gave no decision rule for a new task |
| 3.1 | is CLIP's encoder an encoder or a decoder? | core never said the word names two different things |
| 5.3 | can you give the mathematical explanation? | core had the gradient story qualitatively, never the `I + J` expansion |
| 5.5 | why does LayerNorm have trainable parameters, and how are they calculated? | core mentioned `gamma`/`beta` and never said they are **learned**, why they exist, their shapes, or their initialization |
| 5.6 | does "zeroes activations" mean zeroing weights? | core never distinguished activations from weights |
| 5.6 | scaled by 1/(1-p) - scaled what, and why *inverted*? | core said "outputs scaled to compensate" and nothing else |
| 5.6 | where do LayerNorm and Dropout go? how do I remember it? | core listed placements and never gave the pattern or the invariant |

**The decisive finding, from 3.1.** One question ("what do you mean by lower triangle?") uncovered **three
defects in a single module**: a term used two modules before it is drawn, a self-contradicting phrase
("strictly lower-triangular plus the diagonal"), and an enumeration that omitted position 0.

**A checkpoint cannot find any of those, because a checkpoint tests the learner and not the text.** Learner
questions are the only instrument in this loop that audits core's prose. **Invite them explicitly at the start
of every module**, and treat a question about wording as seriously as one about mechanism.

The shape of the productive ones is consistent: they ask **what concretely happens to the data or the code**,
or **what a word actually means**. None have been about motivation or theory.

---

## Carried in from elsewhere

Two priors from the sibling knowledge bases, carried in on 2026-09-02 and held loosely.

- **Conceptual understanding tends to arrive faster than mechanism-level articulation.** **Confirmed on this
  material, 2026-09-05.** The clean case is checkpoint R2: the conclusion "the token embedding table does not
  change" was correct and was reached from the shape `1 x vocab_size`, which does not exist. A correct
  conclusion is not evidence the mechanism is there. Promoted from prior to observation; ask for the shape,
  not the consequence.
- **Answer on-policy** - follow the learner's stated reasoning and correct at the divergence point, rather
  than delivering a clean lecture over the top of it. **Still untested.** No hypothesis was volunteered in
  this session; every answer came as a response to a checkpoint question rather than as a stated belief about
  how something works. Leave the prior in place.
