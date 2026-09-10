# Interview Question Bank - Transformer, Sections 1-5

**Scope:** the Transformer as built in Sections 1-5 of this repo. Sections 6 and 7 (scaling up, pre-training,
fine-tuning) are deliberately excluded. Questions built on the bigram toy model are excluded too - assume the
interview is about the Transformer proper.

**Built:** 2026-09-08, from 39 questions the learner drafted, expanded by Claude, then critiqued by an
independent reviewing agent. Every marker below records where a question came from and what happened to it.

**How this bank is used:** see `../CLAUDE.md` Section *The Interview Question Bank*. In short - the learner
answers one question at a time, Claude rates and gives feedback, the learner re-answers until correct, and the
settled answer plus the feedback is written into that question's group file.

**For review: read the `### The logic chain` blocks.** Every settled question carries one - the numbered steps
and the *because* that links each to the next, ending in a question to answer from the chain rather than from
memory.

**There are deliberately no scripts here.** A polished paragraph gets memorized, and a memorized paragraph is
retrievable under one phrasing only - the failure documented in `weakness/` W3. If a step in a chain is not
obvious, that link is what to break down.

**This file is the table of contents and nothing else.** The questions and their settled answers live in one
file per group, listed under *Files* below. **This file stays stable** - it changes only when a question is
dropped and the group re-indexed.

---

## Legend

| | |
|---|---|
| `[Y]` | the learner's own question, from the original 39 |
| `[+1]` | added by Claude, first pass |
| `[+2]` | added by the independent reviewing agent |
| `[EDIT]` | reframed or sharpened; the change is noted under the question |
| `[!]` | **no grounding in Sections 1-5** - the answer comes from the paper or from general knowledge, not from material the learner has checkpointed |
| `[REVIEW]` | the learner flagged this for repeat review |

**Status markers**, added as the loop runs: `unanswered` / `in progress` / **`settled`**.

---

## Table of Contents

*Stable. Indices renumber only when a question is dropped.*

### [Group 1 - Input representation & position](01-input-and-position.md) (8)

- **1.1** `[Y]` Why positional encoding? What happens without it?
- **1.2** `[+2]` The causal mask already makes position 3 and position 7 behave differently. So why do you still need position embeddings?
- **1.3** `[Y] [EDIT]` What positional encoding techniques do you know? Pros and cons?
- **1.4** `[Y]` What does token embedding do?
- **1.5** `[+2]` Weight tying - what is `lm_head.weight = tok_emb.weight`, and why do it?
- **1.6** `[Y] [!]` Why multiply the input embedding by `sqrt(d_model)` after the lookup?
- **1.7** `[Y] [!]` WordPiece vs BPE, and why it matters in production
- **1.8** `[+1]` Codebook size vs sequence length - why is this a conservation law, and what does a bigger vocabulary cost?

### [Group 2 - Attention](02-attention.md) (12)

- **2.1** `[Y]` Explain the core attention mechanism
- **2.2** `[Y] [EDIT]` Q/K/V dimension walk-through
- **2.3** `[Y] [EDIT]` Must `d_k = d_v`?
- **2.4** `[+2]` What forces `head_size = d_model / n_head`? What if you kept `head_size = d_model` and ran 6 heads?
- **2.5** `[Y]` Why do Q, K, V use different weight matrices? What if they used the same one?
- **2.6** `[Y] [EDIT]` Why divide by `sqrt(d_k)`?
- **2.7** `[Y]` What does softmax do in attention?
- **2.8** `[Y]` The three types of attention: self, masked, cross
- **2.9** `[Y]` Why multi-head, and how are the heads combined?
- **2.10** `[Y]` What is the time complexity of attention? Does multi-head increase compute?
- **2.11** `[Y]` Why do we need `W_O`? What is its shape, and how does it differ from the FFN?
- **2.12** `[+1]` Do heads slice the embedding into chunks, or project it?

### [Group 3 - The block](03-the-block.md) (8)

- **3.1** `[Y]` What does the FFN do? What activation does it use? Pros and cons
- **3.2** `[Y]` Why residual connections?
- **3.3** `[Y]` What is BatchNorm? What are its pros and cons?
- **3.4** `[Y] [EDIT]` Why LayerNorm not BatchNorm? Concrete difference? How has LayerNorm evolved?
- **3.5** `[Y]` What does "context-aware representation" mean?
- **3.6** `[+1] [EDIT]` Softmax is already nonlinear - so why is the FFN needed at all?
- **3.7** `[+1] [REVIEW]` Where exactly do LayerNorm and Dropout sit in a block?
- **3.8** `[+1]` Inverted dropout - what is scaled, by how much, and why "inverted"?

### [Group 4 - Architecture families](04-architecture-families.md) (7)

- **4.1** `[Y] [EDIT]` What is the purpose of the causal mask? How is it implemented?
- **4.2** `[Y]` How does cross-attention work?
- **4.3** `[+2]` Cross-attention shapes: with source length `S` and target length `T`, what is the score matrix, and is it square?
- **4.4** `[+1] [EDIT]` Is BERT an encoder? Is CLIP's text tower an encoder?
- **4.5** `[Y]` How is decoder-only derived from the original Transformer?
- **4.6** `[Y] [!]` What advantages does the Transformer have over LSTM/RNN?
- **4.7** `[Y] [!]` Where can a Transformer be parallelized?

### [Group 5 - Training, loss & generation](05-training-loss-and-generation.md) (9)

- **5.1** `[Y]` What do the final linear + softmax do?
- **5.2** `[Y]` What loss is used? Why cross-entropy with softmax?
- **5.3** `[+1]` Logits vs probabilities - what is the difference, and where does it bite?
- **5.4** `[+2]` Softmax numerical stability - and why does `cross_entropy` take logits rather than probabilities?
- **5.5** `[Y] [!]` What are the standard training hyperparameters and tricks for a Transformer?
- **5.6** `[Y] [EDIT]` What is the core difference between training and inference for a decoder? What are the output shapes, and why is inference slower?
- **5.7** `[Y] [EDIT]` What is teacher forcing? What is autoregressive training, and how is it done efficiently?
- **5.8** `[Y] [EDIT]` How does the KV cache work? Why cache K and V but not Q?
- **5.9** `[Y] [EDIT]` What sampling strategies do you use in production?

### [Drills - not questions](06-drills.md) (5)

The reviewer's strongest single finding: a question bank with **no coding tasks**, in a repo whose own standing
obligation says code is the competency being tested, and where twelve drills stand unwritten.

- **D6** - `Head` - *NON-NEGOTIABLE. `CLAUDE.md` names this the one drill to write cold.*
- **D8** - `FeedFoward` - *Four lines. Smallest drill on the ladder after D5.*
- **D9** - `Block`, pre-norm form - *The code form of the LayerNorm/Dropout placement question.*
- **D7** - `MultiHeadAttention`
- **D10** - model wiring - *Both embedding tables, the block stack, `ln_f`, `lm_head`.*

---
**44 questions in 5 groups, plus 5 drills.**

Marked `[!]`: the answer will not be grounded in checkpointed material.

---

## Files

One file per group. The index prefix is the group number.

| File | Holds | |
|---|---|---|
| [`00-TOC.md`](00-TOC.md) | this file - scope, legend, contents | stable |
| [`01-input-and-position.md`](01-input-and-position.md) | Group 1 - input representation & position | 8 |
| [`02-attention.md`](02-attention.md) | Group 2 - attention | 12 |
| [`03-the-block.md`](03-the-block.md) | Group 3 - the block | 8 |
| [`04-architecture-families.md`](04-architecture-families.md) | Group 4 - architecture families | 7 |
| [`05-training-loss-and-generation.md`](05-training-loss-and-generation.md) | Group 5 - training, loss & generation | 9 |
| [`06-drills.md`](06-drills.md) | the five drills - not questions | 5 |

**Split from a single 1,190-line file on 2026-09-09.** Nothing was added, removed or reworded in the split; the
only changes were heading levels (each question was promoted from `###` to `##` so that its own `### Answer`
and `### Feedback record` sit beneath it) and a navigation line at the top of each file.

---

## What was removed

**2026-09-08 -> 2026-09-10, from 79 questions to 44.** Cut at the learner's direction with a dated interview
close, then deleted outright and re-indexed on 2026-09-10 rather than left marked, so the file holds only what
is actually being worked.

| Removed | Why |
|---|---|
| Groups 6 and 7 entirely | Group 7's traps were all answered inside Groups 2 and 3; Group 6 went as a block on frequency |
| 9 redundant questions | already answered inside a settled question - two of them by their own `[EDIT]` notes |
| the rest | interview frequency |

**Nothing that was answered was lost.** Every deleted question that had been settled kept its answer in git;
where a deleted question owned a fact worth keeping, the fact was moved into a surviving question first - the
FLOPs crossover into the codebook question, the additive-attention contrast into `sqrt(d_k)`, the
parameter-versus-activation distinction into inverted dropout.
