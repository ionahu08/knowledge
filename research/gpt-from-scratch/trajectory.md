# Trajectory — How to Teach This Material to This User

**A pattern document, not a content document.** It records *what worked when teaching*, never what is true
about Transformers. Test before adding a line: **if it would need updating when `core/` changes, it does not
belong here.** No numbers copied from core, no summaries of what was learned.

Updated in Step 5 of the learning loop, after each module.

---

## Status

**One module taught: 1.2, on 2026-09-05.** 1.1 was delivered as Tier C framing and not checkpointed. 1.3 and
1.4 are untouched.

**Read the caveat before trusting anything below.** The 1.2 checkpoint ran two rounds and was then stopped by
request, with the third round (R5-R7) unanswered. So this file records **what the learner produced**, which is
observed, and **not what the re-teaching achieved**, which was never tested. Entries about explanation form
are correspondingly thin, and that is the honest state, not an omission to fill in later from memory.

---

## What order worked

*Prerequisites discovered the hard way are the most valuable entries in this file - a dependency that only
became visible when its absence broke an explanation.*

- **Shapes must be pinned before they are reasoned about, even one module early.** 1.2 discusses the
  vocabulary dimension without ever writing the token embedding table's shape; that table is 2.1's material.
  The learner reasoned about the table correctly and described it as `1 x vocab_size`. Teaching 1.2 again,
  state `vocab_size x n_embd` at the point the vocabulary dimension first comes up, and do not wait for 2.1.

---

## What form of explanation landed

*Worked numbers · analogy · diagram · code · counterexample · shape walk. Be specific about which, and for
which kind of concept.*

- **Pointing at the learner's own earlier answer, instead of re-explaining.** When a fact came out correctly
  under one question and not under another, quoting their correct answer back at them settled it in one line.
  This is `CLAUDE.md` Step 3's retrieval-vs-understanding rule, and on this material it was the right call
  the one time it came up.
- *Everything else is unknown.* The worked arithmetic and the side-by-side cost table were delivered but
  never tested, because the checkpoint was stopped. Do not record them as landing.

---

## What did not land

*Just as useful. Record the approach and why it failed, not just that it did.*

- **Open "where did X go" phrasing draws description instead of mechanism.** Asked "where did the information
  go, in terms of the two axes," the answer described what the two tokenizers do. Asked "which gets cheaper,
  which more expensive, and by what factor," the answer was correct and quantitative. **Name the two things
  to compare and ask for a direction and a factor.** This held across four questions and is the single most
  actionable line in this file.
- **Multi-part questions get their first part answered and the rest dropped.** Three questions had a trailing
  clause ("...and what goes wrong if", "...what would have to be different") that went unanswered while the
  first half was answered well. Ask one thing per question.

---

## Recurring shapes

*Promoted from `weakness/` once a pattern appears across several unrelated topics. A single occurrence is a
weakness entry; a pattern across sections belongs here.*

*Nothing promoted yet - one module is not a pattern across sections. Two candidates being watched:*

- **Correct conclusion, wrong mechanism** (`weakness/` W2). Watch whether this recurs in 1.4 and Section 3.
- **A stated cost stored as a benefit** (`weakness/` W1). The material says "X is affordable here" repeatedly -
  in 1.3 about the split, in 1.4 about chunking, in 5.6 about dropout. Watch each one.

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
