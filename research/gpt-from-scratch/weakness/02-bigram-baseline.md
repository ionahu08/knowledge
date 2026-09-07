# Weakness — Section 2: The Bigram Baseline

Concepts from modules **2.1-2.4** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-2-bigram-baseline/`](../core/section-2-bigram-baseline/)

---

## Observed weaknesses

*From the 2.1 to 2.4 checkpoints, 2026-09-06. **All four modules are open.** Drills D2, D3 and D4 are
unwritten.*

**Read this first: 2.3 contains the only good news in this section.** Two facts that regressed in 2.2 -
`B` vs `T` ([[W4]]) and the causal inclusive boundary ([[W6]]) - were deliberately re-tested in 2.3's
checkpoint using generation wording rather than slice wording, and **both were answered correctly**, one of
them with an unprompted distinction between the general Transformer case and the bigram case. Re-testing a
regressed fact in a different costume one module later works. See `trajectory.md`.

### W1. `C` read as "vocabulary size" rather than "the last dimension"
**Module:** 2.1 · **Logged:** 2026-09-06 · **Status:** open · **NOT verified**

**The confusion:** Asked what `C` denotes given it is 65 in 2.1 and 384 in 4.4, the answer was "vocabulary
size, number of all the possible tokens in the vocabulary." That is the value `C` takes in this one module,
offered as the definition.

**What helped:** *Unknown.* The re-teach put the two `B, T, C = ...shape` lines side by side and showed the
coincidence is an artifact of the baseline table being square. Re-asks R1-R3 were skipped, so nothing here is
verified.

**Trigger:** Checkpoint Q3.

**This one was flagged in advance and missed anyway.** The teaching block that preceded the question was
titled "A warning about `C`" and stated the 65-vs-384 split explicitly. See `trajectory.md` - stating a fact
in advance does not prevent the error; running the learner's own version and showing where it breaks does.

**The error shape:** a value observed in one instance taken as the definition. Worth watching for elsewhere,
because this material is full of quantities that coincide in the baseline and separate later - `C` and
`vocab_size` here, and `head_size` and `n_embd` in Section 4.

*Core: [2.1.2](../core/section-2-bigram-baseline/2.1-embedding-table-as-logits.md), "`C` is not `vocab_size`", added in response to this.*

---

### W2. "Probability" used where "logits" was meant
**Module:** 2.1 · **Logged:** 2026-09-06 · **Status:** open · *low severity - self-corrected in the same checkpoint*

**The confusion:** Q2 described the table twice as holding "the probability across all the possible
vocabulary." Two questions later, Q4 correctly identified the same numbers as raw logits, not a distribution,
citing both the negative entry and the failure to sum to 1.

So the fact is present and the word slipped. Logged anyway, because in 2.2 the distinction stops being
terminology: **`cross_entropy` expects logits**, and passing it softmaxed values is a silent bug.

**What helped:** Pointing at the learner's own Q4 answer rather than re-teaching - the same move that worked
for [[W3]] in Section 1.

**Trigger:** Checkpoint Q2 against Q4.

*Core: [2.1.3](../core/section-2-bigram-baseline/2.1-embedding-table-as-logits.md)*

---

### W3. Thin account of what the baseline is for
**Module:** 2.1 · **Logged:** 2026-09-06 · **Status:** open · **NOT verified**

**The confusion:** Teach-back answer was "everything else like attention, FFN, is built based on this baseline
idea." Attention is not built on the bigram idea - it **removes** the bigram model's defining limitation.

**What helped:** *Unknown, re-ask skipped.* The correction named what the baseline actually supplies: a loss
function, a generation loop, a training loop, and a number to beat, so later sections change only the middle
and rerun the same harness. That is what makes the loss ladder comparable across changes.

**Trigger:** Checkpoint Q7.

**Note:** core already states this clearly in its opening paragraph and in 2.1.3, so this is **not** a core
coverage gap. No core edit was made. It is a retrieval or articulation problem, and the right response next
time is rehearsal rather than re-teaching.

---

### W4. `B` vs `T`: batch rows believed to interact
**Module:** 2.2 · **Logged:** 2026-09-06 · **Status:** open · **NOT verified** · **highest severity so far**

**The confusion:** Asked directly whether row 0 of a batch changes the logits computed for row 3, the answer
was "yes." Batch rows never interact, anywhere, in any version of this model.

**This is a regression, not a gap.** The same fact was answered *correctly* in the 1.4 checkpoint - asked to
name the mechanism by which two batch rows exchange information, the answer was "they never interact with each
other." It did not survive being asked a different way one module later.

It first surfaced as a loose clause inside an otherwise-correct answer ("all the tokens from one sequence will
impact another sequence"), which was probed rather than assumed, and the probe confirmed it was real.

**What helped:** *Unknown - the re-asks were skipped.* The re-teach used an index argument rather than a
restatement: `logits[b,t,:] = table[idx[b,t]]` reads `idx[3,t]` and never `idx[0,t]`, so no line puts one
value of `b` beside another. Plus the consequence - if rows influenced each other, a passage's prediction
would depend on which unrelated windows were drawn beside it.

**Trigger:** Checkpoint Q3 (loose clause) -> re-ask R2 (confirmed).

**Why highest severity:** `B` vs `T` is the first of the four named level-confusions and it underpins all of
Sections 3 to 5. Every shape argument from here on assumes it.

**Possible contributing cause in the material:** 2.2 is where `B` and `T` are *deliberately collapsed*, by
`view(B*T, C)`. Flattening them for the loss sits one paragraph from the claim that they never mix, and core
did not distinguish the two until this session.

*Core: [1.4.5](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md) "Why `B` never mixes", and [2.2.2](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md), both added in response to this.*

---

### W5. Perplexity compared against the wrong baseline
**Module:** 2.2 · **Logged:** 2026-09-06 · **Status:** open · **NOT verified**

**The confusion:** Asked what the final model's perplexity of 4.4 means, the answer compared it to 4 - a
number that came from a *weather* example with four outcomes used earlier in the same teaching block - and
concluded the model is "worse than random guessing."

The character model's untrained baseline is **65**, not 4. Going 65 -> 4.4 is a roughly fifteen-fold
reduction, and it is the headline result of the entire lecture. The answer had it as a failure.

**What helped:** *Unknown, re-ask skipped.* The re-teach put the two models in one table so the baselines sat
side by side, and stated the rule directly: perplexity is only meaningful against the number of options there
were.

**Trigger:** Checkpoint Q6 -> re-ask R4.

**My example caused this.** The weather model with 4 outcomes was introduced in the same breath as the
character model's 4.4, inviting exactly the comparison that was made. Recorded in `trajectory.md` as a
question-design fault, not only a learner error.

*Core: [2.2.4](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md), the perplexity-is-relative note, added in response to this.*

---

### W6. The causal boundary, in attention costume
**Module:** 2.2 · **Logged:** 2026-09-06 · **Status:** open · **NOT verified** · **recurrence of Section 1 [[W6]]**

**The confusion:** Asked which positions position 5 cannot see, the answer was "any location equal and after
position 5" - excluding position 5 itself. Causal masking is **inclusive**: position `t` sees `0` through `t`,
and `tril` has ones on the diagonal.

**This is the second occurrence of the same boundary.** Section 1 W6 logged it as `x[:t]` versus `x[:t+1]`,
where it was re-taught and *verified correct*. It came back wrong one section later, phrased in terms of
attention rather than slices.

So the fact transfers across phrasings poorly. **A rule confirmed in one costume is not confirmed in another**
- which is the same finding as [[W4]] above, on a different fact, in the same checkpoint.

**What helped:** *Unknown, re-ask skipped.* The re-teach connected it back to the 1.4 example the learner had
already accepted: context `[18,47,56]` predicts 57, and 56 sits *at* the position making the prediction. A
token must be able to use its own identity - "what follows `q`" requires knowing it is a `q`.

**Trigger:** Re-ask R3.

*Core: [1.4.2](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md), which now names the attention form of the same rule. Full treatment is [3.1](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md), not yet taught.*

---

### W7. "Computed" conflated with "used" in the generation loop
**Module:** 2.3 · **Logged:** 2026-09-06 · **Status:** open · **NOT verified**

**The confusion:** Asked how many position-predictions are computed versus discarded at step 100 with
`block_size = 8`, the answer was "8 used, 92 discarded" - assuming the whole 100-token sequence is forwarded.
Re-asked at step 400 with `block_size = 256`, the answer was "only 1, at the last position" - the *used*
count. **The two answers miss in opposite directions**, so the quantity itself is not held; only a vague sense
that something is wasted.

**What helped:** *Unknown, not re-verified.* The re-teach abandoned the count and gave the shape instead:
the middle number of `logits.shape` **is** the number computed. Shapes have been the reliable form for this
learner throughout Section 1.

**Trigger:** Checkpoint Q2 -> re-ask R1, wrong both times in opposite directions.

**Contributing cause was mine.** The teaching text claimed "at step 100 the model recomputes 99 predictions it
will discard," which is false whenever `block_size < 100` - and the crop that makes it false was in the code
block three lines above. Core did not quantify the waste at all, which is what let an improvised number in.
See `trajectory.md`.

*Core: [2.3.2](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md), "Computed, used, discarded", added in response to this.*

---

### W8. A hard constraint read as a performance concern
**Module:** 2.3 · **Logged:** 2026-09-06 · **Status:** open · **NOT verified** · **second in its family**

**The confusion:** Asked what happens if the crop is removed, the answer was that attention cost "would become
extremely expensive since the cost grows with the squared length." It does not get expensive - it **raises an
error**, because `position_embedding_table` has exactly 256 rows and a sequence of 257 asks for row 256.
Execution never reaches the expensive part.

**What helped:** *Partly verified.* Re-ask R2 named the right object but called it "the positional encoding
layer" and omitted the row count. The name matters: these positions are **learned** `nn.Embedding` rows, not
the fixed sinusoidal encoding of the original paper - a sinusoidal scheme computes a value for any position
and would not have a last row to fall off, so it would not error.

**Trigger:** Checkpoint Q7 -> re-ask R2.

**The family.** This is the second instance of misreading *what kind of claim* a sentence is making:

| Module | The claim | Read as |
|---|---|---|
| 1.2 | "long sequences are affordable here" - a tolerated cost | a benefit ([[W1]] Section 1) |
| 2.3 | "the crop is a hard constraint, not an optimization" | a performance issue |

Both times the surrounding mechanism was understood. What failed was classifying the statement. Candidate for
promotion to `trajectory.md` on a third occurrence.

*Core: [2.3.4](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md), now carrying the row count and the learned-vs-sinusoidal distinction.*

---

### W9. Eval mode believed to turn dropout on
**Module:** 2.4 · **Logged:** 2026-09-06 · **Status:** open · **NOT verified**

**The confusion:** Asked what happens if `model.train()` is forgotten at the end of `estimate_loss`, the answer
was "results may not be accurate since drop out and batch norm are all on." Eval mode turns dropout **off**,
and this model contains no batch norm at all.

**The classification was correct**, and that was the point of the question - it was a planted re-test of
[[W8]]'s family, "is this a crash, a slowdown, or something else." The answer put it in the right category:
not a crash, output looks normal, results quietly wrong. **The plant passed; the mechanism underneath did
not.** That is the promoted `trajectory.md` shape - correct conclusion, wrong mechanism - for the fifth time.

**What helped:** *Unknown, not re-verified.* The correction gave the direction (`eval -> dropout off`), the
precise module list (`nn.Dropout` alone; `nn.LayerNorm` is *not* mode-dependent), and separated the two
opposite failures, which core had conflated - core described forgetting `eval()` while drill D4 describes
forgetting `train()`.

**Trigger:** Checkpoint Q6.

**Contributing cause in the material.** Core 2.4.4 stated only one of the two failures ("evaluating with
dropout active reports a loss that is too high" = forgetting `eval()`), while D4's listed trap is the other
one. Both are now in core, in one table. My teaching also said "no dropout and no batch norm", which implies a
batch norm arrives later. None ever does.

*Core: [2.4.4](../core/section-2-bigram-baseline/2.4-training-loop-and-script.md), rewritten in response to this.*

---

### W10. Answers returned as verbatim quotes of the teaching text
**Module:** 2.1, 2.2, 2.4 · **Logged:** 2026-09-06 · **Status:** open · **about testing method** · **promoted to `trajectory.md`**

**The confusion:** Not a knowledge gap. In the 2.4 checkpoint, **four of seven answers** were the teaching text
pasted back, including fragments addressed to the reader rather than parts of any answer - "The first is the
one to internalize", "the failure mode is nasty:", "2.5 is the reference point."

Those answers were correct and carried **no information**. A checkpoint that cannot distinguish understanding
from scrolling up has failed at its only job.

**Occurrences:** Section 1 [[W7]] (1.4, `torch.stack`), 2.2 (the perplexity teach-back), and three in 2.4.
Five across three modules, rising in frequency.

**What helped:** Re-asking in a form that cannot be copied. The two questions in the same checkpoint that
required a *computed value* and a *classification of an unseen case* - "how many forward passes does one
`estimate_loss` call run" and "is this a crash or something else" - were both answered in the learner's own
words, and both were correct.

**Trigger:** 2.4 checkpoint Q2, Q5, Q7.

**The fix is mine, not the learner's.** Stop writing questions whose answers sit in the text above them.
Require a value, a shape, a substitution into an example, or a prediction about a case never shown.

*Core: n/a - this is a property of the checkpoints, not of the material.*

---

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- Why `view(B*T, C)` is legitimate - it is a framework convention, not a modelling claim (2.2.2) ·
  **did not materialize as predicted, but see [[W4]].** The convention itself was understood; what broke was
  the neighbouring fact that `B` and `T` never mix *inside the model*. The prediction was aimed one step to
  the side of the real trap.
- 4.1744 as *derived* rather than measured, and why the observed 4.87 is higher (2.2.3) ·
  **did not materialize.** Checkpoint Q5 applied the diagnostic correctly to an unseen value (2.9 on a
  65-vocabulary -> "labels leaking, or the loss is not measuring what I think"), which is the transfer this
  prediction was worried about.

**Not predicted, and observed:** [[W1]] above - a value seen in one instance taken as a definition. Section 2's
predictions all concern *misreading a mechanism*; the actual error was *over-generalising a coincidence*.
- Reading `nn.Embedding` as a matrix multiply rather than a row lookup (2.1.2) ·
  **did not materialize.** Checkpoint Q1 substituted into the toy table correctly and named the right two
  rows. The trap was flagged in advance during teaching, which may or may not be why.
