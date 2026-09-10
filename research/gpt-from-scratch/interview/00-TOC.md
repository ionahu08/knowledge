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
memory. Questions marked `[CUT]` do not have one and are not for review.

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
| `[CUT?]` | **the reviewer recommended deleting this. Kept at the learner's instruction.** |
| `[CUT]` | **cut by the learner - skip it when rehearsing.** The entry and its answer stay in the file so nothing is lost and nothing is re-indexed; it is simply not for review. Replaces `[CUT?]` once the learner confirms the cut |
| `[EDIT]` | reframed or sharpened; the change is noted under the question |
| `[!]` | **no grounding in Sections 1-5** - the answer comes from the paper or from general knowledge, not from material the learner has checkpointed |
| `[REVIEW]` | the learner flagged this for repeat review |

**Status markers**, added as the loop runs: `unanswered` / `in progress` / **`settled`**.

---

## Table of Contents

*Stable. Indices renumber only when a question is dropped.*

### [Group 1 - Input representation & position](01-input-and-position.md) (10)

- **1.1** `[Y]` Why positional encoding? What happens without it?
- **1.2** `[+2]` The causal mask already makes position 3 and position 7 behave differently. So why do you still need position embeddings?
- **1.3** `[Y] [EDIT]` What positional encoding techniques do you know? Pros and cons?
- **1.4** `[Y]` What does token embedding do?
- **1.5** `[+2]` Weight tying - what is `lm_head.weight = tok_emb.weight`, and why do it?
- **1.6** `[Y] [!]` Why multiply the input embedding by `sqrt(d_model)` after the lookup?
- **1.7** `[Y] [!]` WordPiece vs BPE, and why it matters in production
- **1.8** `[+1]` Codebook size vs sequence length - why is this a conservation law, and what does a bigger vocabulary cost?
- **1.9** `[+1] [CUT]` A chunk of `T+1` tokens contains how many training examples? Why does that matter?
- **1.10** `[+1] [CUT]` Why is the model trained at every context length from 1 to `block_size`?

### [Group 2 - Attention](02-attention.md) (21)

- **2.1** `[Y]` Explain the core attention mechanism
- **2.2** `[Y] [EDIT]` Q/K/V dimension walk-through
- **2.3** `[Y] [EDIT]` Must `d_k = d_v`?
- **2.4** `[+2]` What forces `head_size = d_model / n_head`? What if you kept `head_size = d_model` and ran 6 heads?
- **2.5** `[Y]` Why do Q, K, V use different weight matrices? What if they used the same one?
- **2.6** `[Y] [!] [CUT]` Why dot-product instead of additive attention?
- **2.7** `[Y] [EDIT]` Why divide by `sqrt(d_k)`?
- **2.8** `[Y]` What does softmax do in attention?
- **2.9** `[Y]` The three types of attention: self, masked, cross
- **2.10** `[Y]` Why multi-head, and how are the heads combined?
- **2.11** `[Y] [EDIT] [CUT]` What is the parameter count of MHA in terms of `d_model`?
- **2.12** `[Y]` What is the time complexity of attention? Does multi-head increase compute?
- **2.13** `[Y]` Why do we need `W_O`? What is its shape, and how does it differ from the FFN?
- **2.14** `[+1] [EDIT] [CUT]` "We made the weights learnable, so now they are data-dependent." What is wrong with that?
- **2.15** `[+1] [CUT]` How many parameters does the attention matrix itself hold?
- **2.16** `[+1] [CUT]` Is the attention matrix symmetric? What does that say about the relation?
- **2.17** `[+1] [CUT]` Why does the head aggregate `v` and not `x`? What breaks if it aggregates `x`?
- **2.18** `[+1]` Do heads slice the embedding into chunks, or project it?
- **2.19** `[+1] [EDIT] [CUT]` Walk the shapes through one attention head, start to finish
- **2.20** `[+1] [CUT]` After `q`, `k`, `v` are computed, does position 3 know anything about position 1?
- **2.21** `[+1] [EDIT] [CUT]` Do batch elements ever exchange information? Name every place they could

### [Group 3 - The block](03-the-block.md) (14)

- **3.1** `[Y]` What does the FFN do? What activation does it use? Pros and cons
- **3.2** `[Y]` Why residual connections?
- **3.3** `[Y]` What is BatchNorm? What are its pros and cons?
- **3.4** `[Y] [EDIT]` Why LayerNorm not BatchNorm? Concrete difference? How has LayerNorm evolved?
- **3.5** `[Y]` What does "context-aware representation" mean?
- **3.6** `[+1] [EDIT]` Softmax is already nonlinear - so why is the FFN needed at all?
- **3.7** `[+1] [CUT]` What fraction of a block's parameters are FFN versus attention?
- **3.8** `[+1] [CUT]` Are residuals and LayerNorm expressiveness gains or optimization fixes?
- **3.9** `[+1] [EDIT] [CUT]` What does depth buy? At layer 1 and at layer 6, position 255 reads how many positions?
- **3.10** `[+1] [CUT]` Why does LayerNorm have learned `gamma` and `beta`? What are their shapes?
- **3.11** `[+1] [EDIT] [CUT]` Pre-norm vs post-norm - what does each do to the gradient path?
- **3.12** `[+1] [REVIEW]` Where exactly do LayerNorm and Dropout sit in a block?
- **3.13** `[+1]` Inverted dropout - what is scaled, by how much, and why "inverted"?
- **3.14** `[+1] [CUT]` Which sublayer moves information between positions, and which does not?

### [Group 4 - Architecture families](04-architecture-families.md) (11)

- **4.1** `[Y] [EDIT]` What is the purpose of the causal mask? How is it implemented?
- **4.2** `[Y]` How does cross-attention work?
- **4.3** `[+2]` Cross-attention shapes: with source length `S` and target length `T`, what is the score matrix, and is it square?
- **4.4** `[+1] [EDIT] [CUT]` Remove the causal mask and train. What function does the model learn, and would validation loss catch it?
- **4.5** `[+2] [CUT]` How would you know your causal mask was broken?
- **4.6** `[+1] [CUT]` Encoder/decoder and self/cross are two independent axes. Place four cases in the grid
- **4.7** `[+1] [EDIT]` Is BERT an encoder? Is CLIP's text tower an encoder?
- **4.8** `[Y]` How is decoder-only derived from the original Transformer?
- **4.9** `[Y] [!]` What advantages does the Transformer have over LSTM/RNN?
- **4.10** `[Y] [!]` Where can a Transformer be parallelized?
- **4.11** `[+2] [!] [CUT]` The RNN/LSTM contrast - how they differ mechanically

### [Group 5 - Training, loss & generation](05-training-loss-and-generation.md) (12)

- **5.1** `[Y]` What do the final linear + softmax do?
- **5.2** `[Y]` What loss is used? Why cross-entropy with softmax?
- **5.3** `[+1]` Logits vs probabilities - what is the difference, and where does it bite?
- **5.4** `[+1] [EDIT] [CUT]` What loss should an untrained model print, and why is that the best debugging check you have?
- **5.5** `[+1] [CUT]` What does perplexity mean, and why is a perplexity number meaningless on its own?
- **5.6** `[+2]` Softmax numerical stability - and why does `cross_entropy` take logits rather than probabilities?
- **5.7** `[Y] [!]` What are the standard training hyperparameters and tricks for a Transformer?
- **5.8** `[Y] [EDIT]` What is the core difference between training and inference for a decoder? What are the output shapes, and why is inference slower?
- **5.9** `[Y] [EDIT]` What is teacher forcing? What is autoregressive training, and how is it done efficiently?
- **5.10** `[Y] [EDIT]` How does the KV cache work? Why cache K and V but not Q?
- **5.11** `[Y] [EDIT]` What sampling strategies do you use in production?
- **5.12** `[+2] [CUT]` Padding masks - why mask padding rather than zero it, and what does softmax return when an entire row is `-inf`?

### [Group 6 - Cost, systems & what changed](06-cost-and-systems.md) (5)

- **6.1** `[+2] [CUT]` You double `block_size` from 256 to 512. How many more parameters?
- **6.2** `[+2] [CUT]` At what sequence length does the attention matrix start dominating the feedforward in FLOPs?
- **6.3** `[Y] [CUT]` What are the main trade-offs of the Transformer?
- **6.4** `[Y] [!] [EDIT] [CUT]` How does the original Transformer compare to modern LLMs, and how have the internals evolved since 2017?
- **6.5** `[Y] [!] [CUT]` When you deploy LLMs in production, how do you reduce model size, latency, or inference cost?

### [Group 7 - Code traps, attached to the drills](07-code-traps.md) (5)

- **7.1** `[+1] [CUT]` Why `k.transpose(-2,-1)` and not `k.T`?
- **7.2** `[+1] [CUT]` Why `softmax(dim=-1)` and not `dim=1`?
- **7.3** `[+1] [EDIT] [CUT]` Why is `tril` a buffer rather than a parameter?
- **7.4** `[+1] [CUT]` Why mask with `-inf` rather than `0`?
- **7.5** `[+1] [CUT]` What is the difference between a parameter and an activation, and which does dropout zero?

### [Drills - not questions](08-drills.md) (5)

The reviewer's strongest single finding: a question bank with **no coding tasks**, in a repo whose own standing
obligation says code is the competency being tested, and where twelve drills stand unwritten.

- **D6** - `Head` - *NON-NEGOTIABLE. `CLAUDE.md` names this the one drill to write cold.*
- **D8** - `FeedFoward` - *Four lines. Smallest drill on the ladder after D5.*
- **D9** - `Block`, pre-norm form - *The code form of the LayerNorm/Dropout placement question.*
- **D7** - `MultiHeadAttention`
- **D10** - model wiring - *Both embedding tables, the block stack, `ln_f`, `lm_head`.*

---
**78 questions in 7 groups, plus 5 drills. Thirty-four are marked `[CUT]`, so 44 are for review.**

Groups 6 and 7 are entirely `[CUT]`. Group 7's traps were answered inside Groups 2 and 3; Group 6 was cut as a
block on interview frequency.

Marked `[CUT?]`: the reviewer proposed cutting it; still live. Marked `[CUT]`: **cut - present in the file,
skipped on review.** Marked `[!]`: answer will not be grounded in checkpointed material.

---

## Files

One file per group. The index prefix is the group number.

| File | Holds | |
|---|---|---|
| [`00-TOC.md`](00-TOC.md) | this file - scope, legend, contents | stable |
| [`01-input-and-position.md`](01-input-and-position.md) | Group 1 - input representation & position | 10 |
| [`02-attention.md`](02-attention.md) | Group 2 - attention | 21 |
| [`03-the-block.md`](03-the-block.md) | Group 3 - the block | 14 |
| [`04-architecture-families.md`](04-architecture-families.md) | Group 4 - architecture families | 11 |
| [`05-training-loss-and-generation.md`](05-training-loss-and-generation.md) | Group 5 - training, loss & generation | 12 |
| [`06-cost-and-systems.md`](06-cost-and-systems.md) | Group 6 - cost, systems & what changed | 5 |
| [`07-code-traps.md`](07-code-traps.md) | Group 7 - code traps, attached to the drills | 5 |
| [`08-drills.md`](08-drills.md) | the five drills - not questions | 5 |

**Split from a single 1,190-line file on 2026-09-09.** Nothing was added, removed or reworded in the split; the
only changes were heading levels (each question was promoted from `###` to `##` so that its own `### Answer`
and `### Feedback record` sit beneath it) and a navigation line at the top of each file.

---

## Dropped

Kept so a dropped question is not re-proposed later, and so the reviewer's cuts are not re-litigated.

| Question | Dropped | Why |
|---|---|---|
| `[+1]` What is `block_size`, and why is it a hard ceiling rather than a default? | 2026-09-09, after settling | Near-zero as phrased - `block_size` is the lecture's variable name, not industry vocabulary. Its one distinctive beat, *why the limit is a wall and not a slope*, belongs to the positional-encoding question, which is asked far more often. Its settled answer is in git at `ef838c2` if it is ever wanted back. |

**A drop is not a mistake being erased.** This one earned its place diagnostically - it is what caught the
hard-vs-soft distinction failing to transfer out of the positional-encoding question. That finding is recorded
in that question's feedback, which is where it stays useful.
