# Weakness — Section 2: The Bigram Baseline

Concepts from modules **2.1-2.4** that needed **re-teaching** — anything that took a second pass, plus any
pattern that has now appeared twice. This is the highest-signal output of the learning loop.

Entry format is defined once in [`../CLAUDE.md`](../CLAUDE.md) § Step 4. Status is `open`/`closed`, and the
**user** makes that call.

Core for this section: [`../core/section-2-bigram-baseline/`](../core/section-2-bigram-baseline/)

---

## Observed weaknesses

*From the 2.1 checkpoint, 2026-09-06. Module 2.1 is **open** - Q3 was re-taught but its re-asks were skipped,
and the first half of drill D2 was deferred.*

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

## Predicted traps — **not observations**

Derived from the material on 2026-09-02, before any teaching. These are guesses about where this section is
likely to be misread, recorded so Step 1 knows where to slow down. **They are not evidence about this
learner.** After the section is taught, confirm the ones that materialized as real entries above and **delete
the rest** — a stale prediction sitting next to real observations is worse than no prediction.

- Why `view(B*T, C)` is legitimate - it is a framework convention, not a modelling claim (2.2.2) · **untested**, 2.2 not taught
- 4.1744 as *derived* rather than measured, and why the observed 4.87 is higher (2.2.3) · **untested**, 2.2 not taught

**Not predicted, and observed:** [[W1]] above - a value seen in one instance taken as a definition. Section 2's
predictions all concern *misreading a mechanism*; the actual error was *over-generalising a coincidence*.
- Reading `nn.Embedding` as a matrix multiply rather than a row lookup (2.1.2) ·
  **did not materialize.** Checkpoint Q1 substituted into the toy table correctly and named the right two
  rows. The trap was flagged in advance during teaching, which may or may not be why.
