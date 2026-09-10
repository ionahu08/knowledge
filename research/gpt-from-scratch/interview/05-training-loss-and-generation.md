# Group 5 - Training, loss & generation

**[Contents](00-TOC.md)** - prev: [Group 4 - Architecture families](04-architecture-families.md) - next: [Drills](06-drills.md)

*9 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 5.1 `[Y]` What do the final linear + softmax do?

**Status:** **settled** - 2026-09-10, two rounds - **Pass**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. `lm_head` is `Linear(d_model, vocab_size)`. In: the last block's output `(B, T, C)` - the residual stream's
   final state. Out: `(B, T, vocab_size)`, raw scores over the vocabulary at every position.
2. Softmax turns each row of logits into a probability distribution over the vocabulary.
   **->** which frames next-token prediction as **classification** over `vocab_size` classes.
3. **Three softmaxes in this model**, and only two are visible:

```
1. attention     F.softmax(wei, dim=-1)         scores -> weights over POSITIONS
2. generation    F.softmax(logits, dim=-1)      logits -> distribution over VOCABULARY
3. training      hidden inside F.cross_entropy  never written in the code
```

4. **Is softmax applied during training? No** - `cross_entropy` takes raw logits and does it internally, fused
   with the log for numerical stability.
   **->** softmax is only ever called explicitly at generation.
5. The shape trap: `cross_entropy` will not take `(B, T, vocab)`. Flatten first.

```python
B, T, C = logits.shape
logits  = logits.view(B*T, C)
targets = targets.view(B*T)
loss = F.cross_entropy(logits, targets)
```

6. At generation only one row survives:

```python
logits = logits[:, -1, :]     # (B, T, vocab) -> (B, vocab)
```

   **->** `T` rows computed, 1 used. The same observation as the causal-mask entry, and the reason the KV cache
   exists.

### Feedback record

**Round 1 - Pass.** Shapes correct, the classification framing correct, and the training answer correct -
`cross_entropy` takes logits.

**Notable:** asked to name the three softmaxes, the answer gave two and said *"the 3rd -> I don't know"* - then
named it two lines later, in the next paragraph: *"cross entropy loss can take raw scores directly since it
internally does softmax."* The same retrieval pattern as elsewhere today, at lower stakes: the fact was
available under one framing (*"what does cross_entropy do"*) and not under another (*"list the softmaxes"*).

Two additions: the `view(B*T, C)` reshape, which is a classic bug source and shows the thing has been run
rather than read about; and `logits[:, -1, :]` at generation.

**Round 2 - Pass**, everything asked now correct.

**One weak spot, and weak in a specific way.** A weight-tying bonus was added claiming it *"saves 10-20% of
parameters, slightly improves quality."* The learner's own settled entry on weight tying has the measured
numbers - `24,960` and **0.23%** here, `38,597,376` and **31%** for GPT-2 small - and the mechanism, that
tying **doubles the gradient signal for rare tokens**. A remembered range replaced numbers already owned. That
is worse than omitting it, because the vaguer version is what surfaces under pressure.

*Core: [2.2](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md), [4.8.1](../core/section-4-self-attention/4.8-first-attention-model.md), [2.3.2](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md)*

## 5.2 `[Y]` What loss is used? Why cross-entropy with softmax?

**Status:** unanswered

## 5.3 `[+1]` Logits vs probabilities - what is the difference, and where does it bite?

**Status:** unanswered

## 5.4 `[+2]` Softmax numerical stability - and why does `cross_entropy` take logits rather than probabilities?

**Status:** unanswered

## 5.5 `[Y] [!]` What are the standard training hyperparameters and tricks for a Transformer?

**Status:** unanswered

## 5.6 `[Y] [EDIT]` What is the core difference between training and inference for a decoder? What are the output shapes, and why is inference slower?

> *EDIT: the learner's questions 29 and 31 merged.*

**Status:** unanswered

## 5.7 `[Y] [EDIT]` What is teacher forcing? What is autoregressive training, and how is it done efficiently?

> *EDIT: framed as a vocabulary bridge - the mechanism is already known; only the name is new.*

**Status:** unanswered

## 5.8 `[Y] [EDIT]` How does the KV cache work? Why cache K and V but not Q?

> *EDIT: MOVED IN SCOPE. Derivable from "256 computed, 1 used, 255 discarded".*

**Status:** unanswered

## 5.9 `[Y] [EDIT]` What sampling strategies do you use in production?

> *EDIT: MOVED IN SCOPE. Temperature is one line in `generate`; top-k two; top-p three.*

**Status:** unanswered

