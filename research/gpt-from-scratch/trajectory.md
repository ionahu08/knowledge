# Trajectory — How to Teach This Material to This User

**A pattern document, not a content document.** It records *what worked when teaching*, never what is true
about Transformers. Test before adding a line: **if it would need updating when `core/` changes, it does not
belong here.** No numbers copied from core, no summaries of what was learned.

Updated in Step 5 of the learning loop, after each module.

---

## Status

**Two modules taught: 1.2 (2026-09-05) and 1.3 (2026-09-06).** 1.1 was delivered as Tier C framing and not
checkpointed. 1.4 is untouched.

**The two modules give evidence of different quality, and it matters which is which.**

- **1.2** ran two checkpoint rounds and was stopped before the third, so its re-teaching was never re-tested.
  Nothing below about explanation form comes from 1.2.
- **1.3** ran a full round, a re-ask round that came back correct, and one follow-up left unanswered at close.
  The entries about what worked come from here.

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
- **Pointing at the learner's own earlier answer, instead of re-explaining.** When a fact came out correctly
  under one question and not another, quoting their correct answer back settled it in one line. `CLAUDE.md`
  Step 3's retrieval-vs-understanding rule; correct call the one time it came up.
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
- **Asking for a number gets a description of what the expression is for.** Asked what
  `len(data) - block_size` evaluates to at `len(data) = 100`, the answer explained what the expression means
  rather than giving `-156`. Ask "what does this evaluate to" and then, separately, "what is it for".

---

## Recurring shapes

*Promoted from `weakness/` once a pattern appears across several unrelated topics. A single occurrence is a
weakness entry; a pattern across sections belongs here.*

*Nothing promoted yet - one module is not a pattern across sections. Two candidates being watched:*

- **Correct conclusion, wrong mechanism** (`weakness/` W2, W4). **Now twice**, in 1.2 and 1.3, on unrelated
  content. One more and it is a recurring shape rather than a candidate. The practical form: a correct answer
  is not evidence the mechanism is there, so ask for the shape or the arithmetic, never the consequence.
- **A gap filled with an invented mechanism** (`weakness/` W5). Twice - "augments the data" in 1.2, "extra
  padding" in 1.3. Highest-risk habit on this material specifically, because `gpt.py` has no padding, no data
  loader and no masking utilities; general ML experience will supply machinery that is not there.
- **A stated cost stored as a benefit** (`weakness/` W1). The material says "X is affordable here" repeatedly -
  in 1.3 about the split, in 1.4 about chunking, in 5.6 about dropout. 1.3's instance was flagged in advance
  and did not recur. Keep flagging them in advance; it appears to work.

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
