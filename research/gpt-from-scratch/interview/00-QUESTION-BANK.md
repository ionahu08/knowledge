# Interview Question Bank - Transformer, Sections 1-5

**Scope:** the Transformer as built in Sections 1-5 of this repo. Sections 6 and 7 (scaling up, pre-training,
fine-tuning) are deliberately excluded. Questions built on the bigram toy model are excluded too - assume the
interview is about the Transformer proper.

**Built:** 2026-09-08, from 39 questions the learner drafted, expanded by Claude, then critiqued by an
independent reviewing agent. Every marker below records where a question came from and what happened to it.

**How this file is used:** see `../CLAUDE.md` Section *The Interview Question Bank*. In short - the learner
answers one question at a time, Claude rates and gives feedback, the learner re-answers until correct, and the
settled answer plus the feedback is written into the body below. **The table of contents stays stable.**

---

## Legend

| | |
|---|---|
| `[Y]` | the learner's own question, from the original 39 |
| `[+1]` | added by Claude, first pass |
| `[+2]` | added by the independent reviewing agent |
| `[CUT?]` | **the reviewer recommended deleting this. Kept at the learner's instruction.** |
| `[EDIT]` | reframed or sharpened; the change is noted under the question |
| `[!]` | **no grounding in Sections 1-5** - the answer comes from the paper or from general knowledge, not from material the learner has checkpointed |
| `[REVIEW]` | the learner flagged this for repeat review |

**Status markers**, added as the loop runs: `unanswered` / `in progress` / **`settled`**.

---

## Table of Contents

*Stable. Indices renumber only when a question is dropped.*

### Group 1 - Input representation & position (11)

- **1.1** `[Y]` Why positional encoding? What happens without it?
- **1.2** `[+2]` The causal mask already makes position 3 and position 7 behave differently. So why do you still need position embeddings?
- **1.3** `[Y] [EDIT]` What positional encoding techniques do you know? Pros and cons?
- **1.4** `[Y]` What does token embedding do?
- **1.5** `[+2]` Weight tying - what is `lm_head.weight = tok_emb.weight`, and why do it?
- **1.6** `[Y] [!]` Why multiply the input embedding by `sqrt(d_model)` after the lookup?
- **1.7** `[Y] [!]` WordPiece vs BPE, and why it matters in production
- **1.8** `[+1]` Codebook size vs sequence length - why is this a conservation law, and what does a bigger vocabulary cost?
- **1.9** `[+1]` What is `block_size`, and why is it a hard ceiling rather than a default?
- **1.10** `[+1] [CUT?]` A chunk of `T+1` tokens contains how many training examples? Why does that matter?
- **1.11** `[+1] [CUT?]` Why is the model trained at every context length from 1 to `block_size`?

### Group 2 - Attention (21)

- **2.1** `[Y]` Explain the core attention mechanism
- **2.2** `[Y] [EDIT]` Q/K/V dimension walk-through
- **2.3** `[Y] [EDIT]` Must `d_k = d_v`?
- **2.4** `[+2]` What forces `head_size = d_model / n_head`? What if you kept `head_size = d_model` and ran 6 heads?
- **2.5** `[Y]` Why do Q, K, V use different weight matrices? What if they used the same one?
- **2.6** `[Y] [!]` Why dot-product instead of additive attention?
- **2.7** `[Y] [EDIT]` Why divide by `sqrt(d_k)`?
- **2.8** `[Y]` What does softmax do in attention?
- **2.9** `[Y]` The three types of attention: self, masked, cross
- **2.10** `[Y]` Why multi-head, and how are the heads combined?
- **2.11** `[Y] [EDIT]` What is the parameter count of MHA in terms of `d_model`?
- **2.12** `[Y]` What is the time complexity of attention? Does multi-head increase compute?
- **2.13** `[Y]` Why do we need `W_O`? What is its shape, and how does it differ from the FFN?
- **2.14** `[+1] [EDIT]` "We made the weights learnable, so now they are data-dependent." What is wrong with that?
- **2.15** `[+1] [CUT?]` How many parameters does the attention matrix itself hold?
- **2.16** `[+1] [CUT?]` Is the attention matrix symmetric? What does that say about the relation?
- **2.17** `[+1]` Why does the head aggregate `v` and not `x`? What breaks if it aggregates `x`?
- **2.18** `[+1]` Do heads slice the embedding into chunks, or project it?
- **2.19** `[+1] [EDIT]` Walk the shapes through one attention head, start to finish
- **2.20** `[+1] [CUT?]` After `q`, `k`, `v` are computed, does position 3 know anything about position 1?
- **2.21** `[+1] [EDIT]` Do batch elements ever exchange information? Name every place they could

### Group 3 - The block (14)

- **3.1** `[Y]` What does the FFN do? What activation does it use? Pros and cons
- **3.2** `[Y]` Why residual connections?
- **3.3** `[Y]` What is BatchNorm? What are its pros and cons?
- **3.4** `[Y] [EDIT]` Why LayerNorm not BatchNorm? Concrete difference? How has LayerNorm evolved?
- **3.5** `[Y]` What does "context-aware representation" mean?
- **3.6** `[+1] [EDIT]` Softmax is already nonlinear - so why is the FFN needed at all?
- **3.7** `[+1]` What fraction of a block's parameters are FFN versus attention?
- **3.8** `[+1]` Are residuals and LayerNorm expressiveness gains or optimization fixes?
- **3.9** `[+1] [EDIT]` What does depth buy? At layer 1 and at layer 6, position 255 reads how many positions?
- **3.10** `[+1]` Why does LayerNorm have learned `gamma` and `beta`? What are their shapes?
- **3.11** `[+1] [EDIT]` Pre-norm vs post-norm - what does each do to the gradient path?
- **3.12** `[+1] [REVIEW]` Where exactly do LayerNorm and Dropout sit in a block?
- **3.13** `[+1]` Inverted dropout - what is scaled, by how much, and why "inverted"?
- **3.14** `[+1]` Which sublayer moves information between positions, and which does not?

### Group 4 - Architecture families (11)

- **4.1** `[Y] [EDIT]` What is the purpose of the causal mask? How is it implemented?
- **4.2** `[Y]` How does cross-attention work?
- **4.3** `[+2]` Cross-attention shapes: with source length `S` and target length `T`, what is the score matrix, and is it square?
- **4.4** `[+1] [EDIT]` Remove the causal mask and train. What function does the model learn, and would validation loss catch it?
- **4.5** `[+2]` How would you know your causal mask was broken?
- **4.6** `[+1]` Encoder/decoder and self/cross are two independent axes. Place four cases in the grid
- **4.7** `[+1] [EDIT]` Is BERT an encoder? Is CLIP's text tower an encoder?
- **4.8** `[Y]` How is decoder-only derived from the original Transformer?
- **4.9** `[Y] [!]` What advantages does the Transformer have over LSTM/RNN?
- **4.10** `[Y] [!]` Where can a Transformer be parallelized?
- **4.11** `[+2] [!]` The RNN/LSTM contrast - how they differ mechanically

### Group 5 - Training, loss & generation (12)

- **5.1** `[Y]` What do the final linear + softmax do?
- **5.2** `[Y]` What loss is used? Why cross-entropy with softmax?
- **5.3** `[+1]` Logits vs probabilities - what is the difference, and where does it bite?
- **5.4** `[+1] [EDIT]` What loss should an untrained model print, and why is that the best debugging check you have?
- **5.5** `[+1]` What does perplexity mean, and why is a perplexity number meaningless on its own?
- **5.6** `[+2]` Softmax numerical stability - and why does `cross_entropy` take logits rather than probabilities?
- **5.7** `[Y] [!]` What are the standard training hyperparameters and tricks for a Transformer?
- **5.8** `[Y] [EDIT]` What is the core difference between training and inference for a decoder? What are the output shapes, and why is inference slower?
- **5.9** `[Y] [EDIT]` What is teacher forcing? What is autoregressive training, and how is it done efficiently?
- **5.10** `[Y] [EDIT]` How does the KV cache work? Why cache K and V but not Q?
- **5.11** `[Y] [EDIT]` What sampling strategies do you use in production?
- **5.12** `[+2]` Padding masks - why mask padding rather than zero it, and what does softmax return when an entire row is `-inf`?

### Group 6 - Cost, systems & what changed (5)

- **6.1** `[+2]` You double `block_size` from 256 to 512. How many more parameters?
- **6.2** `[+2]` At what sequence length does the attention matrix start dominating the feedforward in FLOPs?
- **6.3** `[Y]` What are the main trade-offs of the Transformer?
- **6.4** `[Y] [!] [EDIT]` How does the original Transformer compare to modern LLMs, and how have the internals evolved since 2017?
- **6.5** `[Y] [!]` When you deploy LLMs in production, how do you reduce model size, latency, or inference cost?

### Group 7 - Code traps, attached to the drills (5)

- **7.1** `[+1] [CUT?]` Why `k.transpose(-2,-1)` and not `k.T`?
- **7.2** `[+1] [CUT?]` Why `softmax(dim=-1)` and not `dim=1`?
- **7.3** `[+1] [EDIT]` Why is `tril` a buffer rather than a parameter?
- **7.4** `[+1]` Why mask with `-inf` rather than `0`?
- **7.5** `[+1] [CUT?]` What is the difference between a parameter and an activation, and which does dropout zero?

### Drills - not questions (5)

The reviewer's strongest single finding: a question bank with **no coding tasks**, in a repo whose own standing
obligation says code is the competency being tested, and where twelve drills stand unwritten.

- **D6** - `Head` - *NON-NEGOTIABLE. `CLAUDE.md` names this the one drill to write cold.*
- **D8** - `FeedFoward` - *Four lines. Smallest drill on the ladder after D5.*
- **D9** - `Block`, pre-norm form - *The code form of the LayerNorm/Dropout placement question.*
- **D7** - `MultiHeadAttention`
- **D10** - model wiring - *Both embedding tables, the block stack, `ln_f`, `lm_head`.*

---
**79 questions in 7 groups, plus 5 drills.**

Marked `[CUT?]`: kept but flagged. Marked `[!]`: answer will not be grounded in checkpointed material.

---

# Questions and answers

*Everything below this line grows as the loop runs. Above this line does not.*

---

## Group 1 - Input representation & position

### 1.1 `[Y]` Why positional encoding? What happens without it?

**Status:** **settled** - 2026-09-09, three rounds

### Answer

Attention cannot capture word order on its own, because of what its weights depend on.

```
wei[i,j] = q_i . k_j
```

`q_i` is built from `x[i]` and `k_j` from `x[j]` - **both from token content alone.** No term in that
expression references `i` or `j` as numbers, so the operation has no way to know that one position is three
away from another. It only knows what those positions contain.

**The consequence, concretely:** in "cat chase dog" and "dog chase cat", `q_dog . k_cat` is **exactly the same
score** - which is wrong, because the two sentences mean different things.

**The fix:** add a position vector to the token embedding before anything else runs.

```python
x = tok_emb + pos_emb
```

**Added, not concatenated.** Position becomes part of the content that `q` and `k` are computed from - the only
way to reach an operation whose weights depend on content alone.

### If pushed: "why doesn't a CNN have this problem?"

Keep this in reserve rather than saying it up front:

```
convolution   weights depend on OFFSET     adjacency is structural to the operation
attention     weights depend on CONTENT    no positional term exists at all
```

A 3x3 filter knows exactly which pixel is adjacent. That is why "it is a matrix multiplication" cannot explain
attention's order-blindness - convolution is a matrix multiplication too.

### Feedback record

**Round 1 - Sharpen.** Three gaps. The claim was asserted rather than shown (no mechanism). The answer said
*"it essentially is matrix multiplication"*, which does not discriminate - a convolution is also a matrix
multiplication and is not order-blind, so an interviewer gets a free follow-up. And it never said what
positional encoding actually *does*.

**Round 2 - Sharpen.** Mechanism and consequence both landed. The matmul sentence survived despite being
flagged, and it is a liability rather than filler: it invites a push the answer cannot meet.

**Round 3 - Solid.** Matmul sentence cut. The mechanism is stated positively, which does the discriminating
work without needing the convolution contrast in the main answer.

**Watch:** the "cat chase dog" example is the standard one and has a wrinkle in a **causal decoder**
specifically - see the next question. Do not treat this answer as covering that case.

*Core: [4.6.3](../core/section-4-self-attention/4.6-attention-as-communication.md), [4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md)*

### 1.2 `[+2]` The causal mask already makes position 3 and position 7 behave differently. So why do you still need position embeddings?

**Status:** **settled** - 2026-09-09, three rounds

### Answer

**Concede the premise first - it is true.** The mask does differentiate positions:

```
position 0   window = 1 token
position 3   window = 4 tokens
position 7   window = 8 tokens
```

But that is a difference in **how many** tokens are visible, not in **where** they sit. The two-word split:

```
the causal mask        says WHICH positions may be read
position embeddings    say WHERE those positions are
```

**Within a window, order is invisible.** Take a token late in the sequence - position 5, whose window holds the
five before it. Feed it `a b c d e` or `e d c b a` and the output is identical:

```
past in order    a b c d e   ->  [0.9969076962, 0.1649273469]
past reversed    e d c b a   ->  [0.9969076962, 0.1649273469]
past shuffled    c a e b d   ->  [0.9969076962, 0.1649273469]
```

Identical to ten decimal places. **The reason is one line:** attention aggregates by a weighted **sum**, and a
sum does not care about the order of its terms. Permuting the past permutes both the weights and the values
together, so they cancel.

> **The mask bounds the window. It does not order the contents.**

**And the fix works because the position vector belongs to the slot, not the token.** Permute the tokens and
each one gets paired with a different position vector, so the inputs are genuinely different vectors rather
than the same ones reordered. The sum still ignores order; the terms are no longer the same terms.

### The spoken version

> "The mask does differentiate - position 3 sees four tokens, position 7 sees eight. But that is *how many*,
> not *where*. The mask says which positions may be read; position embeddings say where they are.
>
> Take a token late in the sequence - position 5, whose window holds the five before it. Feed it `a b c d e` or
> `e d c b a` and its output is identical, because attention aggregates by a weighted sum, and a sum does not
> care about the order of its terms. The weights and the values get permuted together, so they cancel.
>
> Position embeddings break that because the position vector belongs to the slot, not the token. Permute the
> tokens and each one gets paired with a different position vector - so the inputs are genuinely different
> vectors, not the same ones reordered. The sum still ignores order; the terms are no longer the same terms."

Three beats: **how many, not where** -> **permute and nothing moves** -> **the vector belongs to the slot.**

### If pushed further: the arithmetic behind the third beat

```
WITHOUT pos_emb
  tokens a b     inputs  [1.0, 0.0]  and  [0.0, 1.0]
  tokens b a     inputs  [0.0, 1.0]  and  [1.0, 0.0]      the SAME two vectors
  outputs        [0.598688, 0.401312] both times

WITH pos_emb            a = [1,0], b = [0,1], p0 = [0.5,0], p1 = [0,0.5]
  tokens a b     x_0 = a + p0 = [1.5, 0.0]     x_1 = b + p1 = [0.0, 1.5]
  tokens b a     x_0 = b + p0 = [0.5, 1.0]     x_1 = a + p1 = [1.0, 0.5]
  outputs        [0.968484, 0.531516]   vs    [0.774917, 0.725083]
```

Four different vectors, not two vectors in two orders.

### Why this question separates people

The standard answer to "why positional encoding" is *"attention treats the input as a bag of words"* - correct
for an unmasked encoder, and **incomplete for the decoder you actually built.** An interviewer asking this is
checking whether you have thought about your own architecture or are reciting the encoder story.

### Side note, for a different question

"Why does the mask exist?" has a sharper answer than *"to mimic inference."* Examples are **packed**: with
`y[t] = x[t+1]`, position 6 holds the answer to position 5's question. Without the mask the model reaches near-
zero loss by copying the token to its right, and learns a function that does not exist at generation time.
"Matches inference" is the consequence; the leak is the mechanism.

### Feedback record

**Round 1 - Sharpen.** Found the right distinction immediately - *"for previous tokens it can attend, it
doesn't know the positions of those tokens"* - which most candidates never reach. Missing: the compressed
which/where form, and a concrete case, since the obvious follow-up is "prove it".

**Round 2 - Sharpen.** Mechanism complete, but the example was attached to **position 0**, whose window is a
single token - there is nothing there to permute. An interviewer catches that instantly, and it undercuts an
otherwise correct answer because the whole point being made is about which positions see what.

**Round 3 - Solid.** Anchor moved to position 5. Concession, claim and proof all present.

**After settling, the learner asked the sharpest follow-up available: "why does adding the position encoding
make the weighted sum different?"** A genuine gap - core 4.8.2 said position embeddings are *added, not
concatenated* and never showed why adding defeats an operation that ignores order. Worked, verified, and
written into core as [[Q70]]. The third beat of the spoken version above is the result.

**Watch:** the position-0 slip is the **fifth index-bound error** in this material and the **third at the
lower end**. Before using a position as an example, ask what its window size is.

*Core: [3.1.3](../core/section-3-weighted-aggregation/3.1-the-causal-constraint.md), [4.6.3](../core/section-4-self-attention/4.6-attention-as-communication.md), [4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md)*

### 1.3 `[Y] [EDIT]` What positional encoding techniques do you know? Pros and cons?

> *EDIT: now explicitly covers RoPE.*

**Status:** **settled** - 2026-09-09, two rounds

> **Grounding:** only **learned absolute** is in core ([4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md)).
> Sinusoidal appears there once, as the thing this build is *not*. RoPE and ALiBi appear nowhere.
> **State that boundary in the interview** - "I have implemented learned absolute, I know sinusoidal from the
> paper, and I understand RoPE conceptually" is stronger than a fluent blur, which interviewers probe.

### Answer

**Lead with the axis.** Three main types, and they split on one thing: whether position is encoded
**absolutely or relatively.** The first two are absolute, RoPE is relative, and that is the direction the field
moved.

**Sinusoidal** *(original Transformer)* - position vectors from fixed sine and cosine functions.
*Pros:* no learned parameters; can **in theory** extrapolate to any length.
*Cons:* empirically does not extrapolate well much past training length - the values are ones the model never
saw.

**Learned** *(BERT, GPT-2, this build)* - a trainable lookup table, one vector per position.
*Pros:* simple; the model learns whatever suits the task.
*Cons:* **cannot extrapolate at all** - a hard cap at the table size.

**RoPE** *(LLaMA, most modern LLMs)* - rotates each token's **Q and K** by an angle that depends on its
position; earlier tokens rotate less, later tokens more. The clever part: when attention computes `Q.K`, the
result depends on the **angle difference** between two tokens, which is exactly their relative distance. So
RoPE encodes relative position by rotating, without adding anything.
*Pros:* best long-context behaviour of the three; dominant today.
*Cons:* more complex, and not a drop-in input embedding.

**Why the field shifted:** long context. As windows grew 2k -> 32k -> 128k+, sinusoidal and learned broke
down. RoPE handles it best.

### The distinction worth owning - hard ceiling vs soft degradation

Both absolute schemes "fail to extrapolate", and **they fail differently**. This is a code-level fact, derived
in [2.3.4](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md):

```
learned      nn.Embedding(256, 384)      row 256 does not exist       IndexError - HARD stop
sinusoidal   PE(pos,2i) = sin(...)       a formula, evaluable anywhere - SOFT degradation
```

Evaluated at positions 5, 255, 256 and 10,000, the sinusoidal formula returns a value every time. There is no
table to run off the end of. Learned crashes; sinusoidal returns something the model has never learned to use.

### Why RoPE's property holds - the identity, verified

```
m=  2  n=  5   offset 3    q.k = -0.7037569571
m=  7  n= 10   offset 3    q.k = -0.7037569571
m=100  n=103   offset 3    q.k = -0.7037569571
m=  2  n=  9   offset 7    q.k = -0.5742339125
m= 50  n= 57   offset 7    q.k = -0.5742339125
```

Same offset, same score, at any absolute position. **The property lives entirely in `q.k`** - which is why
RoPE touches `q` and `k` and never `v`. `v` never meets `q`, so rotating it would corrupt the value for
nothing.

### Reserve answers

**"So RoPE handles 128k out of the box?"** No. Vanilla RoPE degrades too - hence **position interpolation,
NTK scaling, YaRN**. Have the names.

**"What else is out there?"** ALiBi - a linear distance penalty added directly to the attention **scores**, no
embedding at all. Used by BLOOM and MPT around 2021-2022; **it did not become the default and RoPE won.** One
sentence is the right amount of preparation for it.

**Where each is injected**, if the conversation goes there: sinusoidal and learned are added to the input once;
RoPE is applied to `q` and `k` inside every layer; ALiBi is added to the scores.

### Feedback record

**Round 1 - Sharpen.** Two factual errors. (a) The same con was given for sinusoidal and learned, which erases
the hard-vs-soft distinction the learner had already derived in 2.3. (b) **RoPE was described as rotating `k`
and `v`** - it rotates `q` and `k`, and this contradicted the learner's own next sentence, since the
relative-distance property lives in `q.k`. Also missing: the absolute/relative axis as an organizing line.

**Learner pushback, and they were right on one of two.**

- *"Does ALiBi really matter?"* - **Conceded.** RoPE won; ALiBi is a 2021-2022 footnote. For a time-boxed
  prep, a fourth half-known scheme is worse than three owned ones. Demoted to a one-sentence reserve.
- *"Isn't the axis already covered implicitly?"* - **Half conceded.** The content was there - "relative
  distance instead of absolute" was in the original answer. I withdrew calling it "a Wikipedia answer", which
  was unfair given the mechanism it contained. Held the line only on stating the axis *once, up front*: it
  costs five seconds and turns three facts into one story.

**Round 2 - Solid.** Both errors fixed, axis leading, and a closing that explains why the field moved rather
than just listing what happened.

**Polish, not worth a third round:** "best long-context extrapolation" slightly overstates vanilla RoPE;
"slightly more complex to implement" is a weak con next to "not a drop-in input embedding"; and the learned
cap is architectural (the table size) rather than empirical (the longest sequence seen).

*Core: [4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md), [2.3.4](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md). Sinusoidal, RoPE and ALiBi are `[!]` - not grounded in this repo.*

### 1.4 `[Y]` What does token embedding do?

**Status:** **settled** - 2026-09-09, two rounds

### Answer

It maps token IDs to vectors. A lookup table of shape `vocab_size x embedding_size` - given a token ID you
find the corresponding row and retrieve it to represent that token. The weights start random and are **learned
during training** alongside everything else.

**The shapes, kept apart:**

```
token_embedding_table    nn.Embedding(65, 384)     a (65, 384) TABLE
tok_emb = table(idx)     idx is (B, T)             OUTPUT is (B, T, C)
```

The lookup **keeps the input's axes and appends a channel axis**. `(B,T)` integers in, `(B,T,C)` floats out.

### It is a lookup, not a matrix multiply

Worth naming, because most candidates say matmul:

> Multiplying a one-hot vector by the table gives the same answer - `[0,0,1,0] @ W = W[2]` - but the lookup
> skips 65 multiplications to select one row. **Same result, different operation.**

That line does two jobs: it shows you know why people call it a matmul, and why it is not one.

### Precision: `T`, not `block_size`

```
(batch_size, block_size, embedding_size)     right during TRAINING only
(B, T, C)                                    right always
```

`block_size` is the **ceiling**; `T` is the **actual** sequence length. During generation the context starts at
1 and grows, which is why [4.4.5](../core/section-4-self-attention/4.4-the-complete-head.md) needs
`tril[:T,:T]`. At generation step 3 the output is `(1, 3, 384)`, not `(1, 256, 384)`.

### Feedback record

**Round 1 - Sharpen.** Three things landed, including the one most candidates miss: *"find the corresponding
row and retrieve it"* is a **lookup**, not a multiply. Missing: the **output** shape. The answer gave the shape
of the table and never said what comes out - and "what comes out when you feed it a batch" is the likeliest
follow-up, because it is how an interviewer checks the tensors have been handled rather than read about.

Notable: this is the exact thing that went wrong in the 4.8 checkpoint, where `tok_emb` was given as `(32, 65)`
- neither the table nor the output.

**Round 2 - Solid.** Output shape added.

**Note, not worth a third round:** the output was given as `(batch_size, block_size, embedding_size)`, which is
right during training and wrong during generation. `block_size` is the ceiling, `T` is the actual. Same
ceiling-versus-actual family as the `tril[:T,:T]` slice.

*Core: [2.1.2](../core/section-2-bigram-baseline/2.1-embedding-table-as-logits.md), [4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md)*

### 1.5 `[+2]` Weight tying - what is `lm_head.weight = tok_emb.weight`, and why do it?

**Status:** **settled** - 2026-09-09, two rounds

> **Grounding:** `gpt.py` does **not** tie. nanoGPT does, and so did GPT-2. Everything needed to reason about
> it is in core, but the technique itself is not.

### Answer

The final linear projection and the initial embedding **share the same weight matrix**. They are essentially
doing the same job - mapping between token IDs and token vectors - and they are **transposes of each other**,
which is the shape fact that makes tying possible at all.

```
tok_emb    (vocab, d)        ID -> vector
lm_head    (d, vocab)        vector -> scores over the vocabulary
```

Three reasons, and the first is the least interesting:

**(1) Parameters and memory - though not computation.**

```
lm_head    still Linear(d, vocab)     same matmul, same FLOPs
tok_emb    still a row lookup         same op
```

Nothing in the forward pass changes. Tying shares *storage*, not work. The memory saving is larger than the
parameter count suggests - AdamW keeps two moment tensors per parameter, so roughly **3x** the raw number.

**(2) Consistent representations.** Untied, the model learns **two independent** representations of every
token: what it means when read, and what it looks like when predicted. Tying asserts those should be the same
vector - an inductive bias, not a memory trick.

**(3) It doubles the gradient signal for rare tokens.** Untied, a rare token's input row only updates when it
appears as *input*, and its output row only when it appears as a *target*. Tied, **both paths update the same
row.**

> That is why tying often **improves perplexity** rather than merely shrinking the checkpoint.

### The numbers - memorize these, do not derive them

They answer a question the qualitative version cannot: *why does `gpt.py` not tie while GPT-2 does?*

```
this build       65 x 384      =     24,960     0.23% of the model
GPT-2 small   50,257 x 768     = 38,597,376     31% of the model
```

**At a real vocabulary the embedding table is about a third of the model.** The same technique is a rounding
error at vocab 65 and enormous at vocab 50,257 - which is the whole reason its adoption looks inconsistent
across codebases.

### Feedback record

**Round 1 - Sharpen.** Definition correct, and *"they are transposed to each other"* is the part people fumble.
Three problems: it claimed tying **saves computation** (it does not - same matmuls, same lookup, only storage
is shared); it said "lots of parameters" with no number; and it gave only the memory reason, missing the
modelling half entirely.

**Round 2 - Solid.** "Though not computation" added as a parenthetical, which pre-empts the correction rather
than inviting it. Both modelling reasons present, and the closing line - *improves perplexity rather than
merely shrinking the checkpoint* - is what separates a memory answer from a modelling one.

**Not worth a third round:** the numbers were requested twice and answered "a lot" both times. The answer holds
without them; they only cost something if the interviewer asks "how much?". Recorded above to be memorized
rather than derived under pressure.

*Core: [4.8.1](../core/section-4-self-attention/4.8-first-attention-model.md), [6.3.2](../core/section-6-scaling-up/6.3-parameter-accounting.md). Weight tying itself is `[!]` - not implemented in this build.*

### 1.6 `[Y] [!]` Why multiply the input embedding by `sqrt(d_model)` after the lookup?

> *NOT in this build. `gpt.py` has no such multiply; answer comes from the paper.*

**Status:** **settled** - 2026-09-09, one round

### Answer

**Magnitude matching between the token embedding and the sinusoidal positional encoding.**

Token embeddings are initialized with small variance - std around `1/sqrt(d_model)`. Sinusoidal PE is sin and
cos, so its values sit in `[-1,1]` with std around 0.7. Added directly, **PE would dominate**. Multiplying the
embedding by `sqrt(d_model)` lifts it to std ~1, so neither overwhelms the other.

Measured at `d = 512` over 200 positions:

```
sinusoidal PE                     std 0.63
embedding at 1/sqrt(d)            std 0.044      PE dominates by ~16x
embedding x sqrt(512) = 22.6      std 1.00       comparable
```

The init assumption is not a guess: the original `tensor2tensor` implementation initializes embeddings at
`hidden_size ** -0.5`.

**The matching argument dissolves with learned PE or RoPE** - a learned table adapts its own scale, and RoPE
adds nothing to the input at all. Some current models still scale embeddings for other reasons.

### The connection to weight tying

The paper puts both in **one sentence**:

> *"we share the same weight matrix between the two embedding layers and the pre-softmax linear
> transformation. In the embedding layers, we multiply those weights by `sqrt(d_model)`."*

One reading - **an interpretation, not established fact** - is that the scaling exists *because* the matrix is
shared. It is initialized at a scale suited to its role as a **linear projection** (`1/sqrt(d)` being the
standard fan-in init), and that scale is too small for its other role as an **embedding lookup**. The multiply
reconciles the two jobs.

Worth having ready, because an interviewer asking this often asks tying next.

### Assume you are being probed on the two `sqrt`s

```
sqrt(d_model)    MULTIPLY UP    once, at the input        magnitude matching
sqrt(d_k)        DIVIDE DOWN    every layer, inside q.k   softmax saturation
```

**Different direction, different place, different purpose.** Plenty of candidates conflate them. One sentence
naming the contrast closes that door before it opens.

### Feedback record

**Round 1 - Solid**, and the strongest first answer so far - on the question with the least support in the
material. The magnitude argument was correct, quantified, and the `1/sqrt(d_model)` init assumption matches the
original implementation rather than being invented.

**Two additions, neither an error.** The weight-tying connection was hinted at and not taken - the paper covers
both in one sentence, and the shared-matrix reading is the deeper account. And the `sqrt(d_k)` contrast was not
addressed, though it is very likely what the question is probing.

**One hedge softened.** *"Modern models with learned PE or RoPE don't need this scaling"* is mostly right and
slightly too clean - the *matching* argument dissolves, but some models still scale embeddings for other
reasons. Gemma is the example that may apply; **unverifiable from this repo, so do not assert it under
pressure.**

*Core: none - this is `[!]`. Related: [4.5](../core/section-4-self-attention/4.5-scaled-attention.md) for the other `sqrt`, and Q1.5 for tying.*

### 1.7 `[Y] [!]` WordPiece vs BPE, and why it matters in production

> *`WordPiece` appears nowhere in core or qa.*

**Status:** **settled** - 2026-09-09, two rounds · **Tier B** · *final beat supplied, not produced*

> **Triage, agreed 2026-09-09.** The **taxonomy half is low-frequency** - a name-recognition question most
> Transformer interviews never reach. Do not study it further than the paragraph below. The **production half
> is medium-high frequency**, but it rarely arrives with these words on it; it arrives as *"why does the same
> prompt cost different amounts"* or *"what would you check before deploying"*.

### Answer

They are both tokenizers that split text into **subwords** - units smaller than a word and larger than a
character. The reason to use subword rather than word-level is that **word-level cannot handle new or rare
words**; subword splits an unseen piece into known pieces.

BPE and WordPiece differ in **how they merge**:

```
BPE          merges the most FREQUENT pair in the training data
WordPiece    merges the pair that most increases the LIKELIHOOD score
             freq(AB) / (freq(A) x freq(B))
```

**SentencePiece is a wrapper around either**, handling whitespace directly - not a peer algorithm. Listing all
three as parallel schemes is a category error.

For production, the consequence people miss:

> **The tokenizer is not part of the model, but it must ship with it.**
>
> The integers are **arbitrary labels**. Rebuild the tokenizer from different text and they get reassigned -
> row 39 of the embedding table holds everything the model learned about one token, and now a *different*
> token maps to 39. **No crash, no error, garbage output.** A checkpoint with only weights in it is not a
> usable model.

### Two more production facts - but they belong to other questions

Cross-referenced rather than repeated, so they are not learned twice:

- **The measurement.** Tiny Shakespeare is 1,115,394 characters, **338,025** GPT-2 tokens and **301,829**
  cl100k tokens - the same text 12% apart between two OpenAI tokenizers. *(See the codebook-vs-sequence-length
  question in this group.)*
- **The cost is quadratic.** Attention is `O(T^2)`, so 3.30x longer sequences cost about **11x** in attention,
  not 3.3x. Most people say "longer costs more" and stop at linear. *(See the time-complexity question in
  Group 2.)*

### Attribution, over-learn these

```
tiktoken        OpenAI       NOT TikTok
Hugging Face    its own company, NOT Google
SentencePiece   Google
```

`tiktoken` sounding like TikTok is a real trap, and saying it aloud in an interview is memorable in the wrong
way.

### Feedback record

**Round 1 - Sharpen.** Two wrong attributions (`tiktoken` credited to TikTok, Hugging Face to Google). The
taxonomy half said the schemes *"differ in how they split and merge"*, which restates the question rather than
answering it. The production half gave only the generic cost/latency point.

**Round 2 - Sharpen.** Taxonomy fixed, with the merge criteria and the formula. **The learner added the OOV
motivation** - word-level cannot handle unseen words, subword splits them into known pieces - which is the
actual reason subword tokenization exists and which Claude had omitted.

Noted at the time: *the low-value half was improved and the high-value half left generic.* Two of the three
production specifics belong to other questions in this bank; the third - the shipping hazard - has no other
home and is the one that sounds like deployment experience rather than reading.

**Final beat supplied.** At the learner's request, the shipping hazard was written in rather than re-answered.
**It has not been produced unaided** - unlike every other settled answer in this file. Re-test it before
relying on it.

*Core: [1.2.5](../core/section-1-text-to-tensors/1.2-tokenization.md), [1.2.2](../core/section-1-text-to-tensors/1.2-tokenization.md). WordPiece itself is `[!]`.*

### 1.8 `[+1]` Codebook size vs sequence length - why is this a conservation law, and what does a bigger vocabulary cost?

**Status:** **settled** - 2026-09-09, one round · **answer supplied, not produced**

### Answer

**It is a conservation law rather than a trade-off**, because you are moving the same information between two
axes, not removing it. Nobody has found a tokenizer that is both small *and* produces short sequences - those
are the same quantity measured from opposite ends.

**Going small costs sequence length.** Tiny Shakespeare is 1,115,394 characters but **338,025** GPT-2 tokens -
3.30 characters per token. Attention is quadratic, so:

```
3.30^2 = 10.9          about 11x more work IN THE SCORE MATRIX
T falls 256 -> 78      attention matrix 65,536 -> 6,084 entries
```

**Which cost, precisely** - "attention is quadratic" is true of one term, not the block:

```
score matrix                                 T^2      x 10.8
q,k,v, output projection, feedforward        T        x  3.3
TOTAL FLOPs                                  mixed    x  3.5
```

At `T = 256` the score matrix is only **10%** of the FLOPs. **Memory is the unmixed case** - `wei` is
`(B,T,T)`, no linear term: 0.30 GB at `T=256`, 4.83 GB at 1024, 77.31 GB at 4096 in bf16. Sixteen times the
length, 256 times the memory - and **memory breaks first**. Wall-clock is a third thing, usually bounded by
memory bandwidth, which is why FlashAttention changes time without changing FLOPs.

**Going big costs parameters.** The two layers with `vocab_size` in their shape:

```
                                   vocab 65      vocab 50,257
token embedding  vocab x n_embd      24,960      19,298,688
lm_head          n_embd x vocab      25,025      19,348,945
                                     ------      ----------
pair total                           49,985      38,647,633
```

On a 10,788,929-parameter model, that swap alone takes you to roughly **49.4M** - at which point most of the
model is vocabulary tables.

```
small codebook  ->  long sequences   ->  quadratic ATTENTION cost
big codebook    ->  short sequences  ->  huge EMBEDDING TABLES
```

**The same law shows up twice - once in tokens, once in parameters.** That is the thing to notice.

**One cost has no compensating side:** a character-level model must spend capacity **learning to spell**. A
subword model gets spelling free, because `"the"` arrives as one indivisible token rather than three
characters whose order must be learned.

### Feedback record

**Round 1 - Partial.** The answer gave one direction only - smaller codebook, longer sequences, quadratic
attention - which is correct and implies *"so use a bigger vocabulary and everything gets cheaper"*. That is
precisely what the question tests.

Missing: the opposite direction (vocabulary tables), which is what makes it a **law** rather than a trade-off;
the framing itself, which was flagged in advance; and the numbers, though the learner had measured them
personally with `tiktoken`.

**Supplied, not produced.** The learner asked for the answer directly rather than re-answering. **Second
consecutive supplied answer.** Noted at the time: the bank exists to record what can be produced unaided, and
supplied answers that look identical to produced ones quietly destroy that distinction. Both are flagged.
**Re-test this one.**

**Follow-up the learner raised:** *"what cost - computation, GPU, or time?"* A real imprecision, in core as
well as in the answer. Corrected above and in 1.2.3. See also question 6.2, on where the crossover actually is.

*Core: [1.2.2](../core/section-1-text-to-tensors/1.2-tokenization.md), [1.2.3](../core/section-1-text-to-tensors/1.2-tokenization.md), [1.2.4](../core/section-1-text-to-tensors/1.2-tokenization.md)*

### 1.9 `[+1]` What is `block_size`, and why is it a hard ceiling rather than a default?

**Status:** unanswered

### 1.10 `[+1] [CUT?]` A chunk of `T+1` tokens contains how many training examples? Why does that matter?

> *Reviewer: fold into the causal-mask question.*

**Status:** unanswered

### 1.11 `[+1] [CUT?]` Why is the model trained at every context length from 1 to `block_size`?

> *Reviewer: cut - lecture scaffolding, low interview probability.*

**Status:** unanswered


---

## Group 2 - Attention

### 2.1 `[Y]` Explain the core attention mechanism

**Status:** unanswered

### 2.2 `[Y] [EDIT]` Q/K/V dimension walk-through

> *EDIT: absorbs the full shape walk and the position-3/position-1 probe.*

**Status:** unanswered

### 2.3 `[Y] [EDIT]` Must `d_k = d_v`?

> *EDIT: layered answer - `d_q = d_k` forced by the dot product; `d_v` free; `d_v = d/h` conventional.*

**Status:** unanswered

### 2.4 `[+2]` What forces `head_size = d_model / n_head`? What if you kept `head_size = d_model` and ran 6 heads?

**Status:** unanswered

### 2.5 `[Y]` Why do Q, K, V use different weight matrices? What if they used the same one?

**Status:** unanswered

### 2.6 `[Y] [!]` Why dot-product instead of additive attention?

> *No material in core or qa.*

**Status:** unanswered

### 2.7 `[Y] [EDIT]` Why divide by `sqrt(d_k)`?

> *EDIT: plus the follow-up - does it still matter after training?*

**Status:** unanswered

### 2.8 `[Y]` What does softmax do in attention?

**Status:** unanswered

### 2.9 `[Y]` The three types of attention: self, masked, cross

**Status:** unanswered

### 2.10 `[Y]` Why multi-head, and how are the heads combined?

**Status:** unanswered

### 2.11 `[Y] [EDIT]` What is the parameter count of MHA in terms of `d_model`?

> *EDIT: pinned to `4d^2 + d = 590,208` so it cannot contradict the `W_O` question.*

**Status:** unanswered

### 2.12 `[Y]` What is the time complexity of attention? Does multi-head increase compute?

**Status:** unanswered

### 2.13 `[Y]` Why do we need `W_O`? What is its shape, and how does it differ from the FFN?

**Status:** unanswered

### 2.14 `[+1] [EDIT]` "We made the weights learnable, so now they are data-dependent." What is wrong with that?

> *EDIT: absorbs the parameter-count-of-`wei` question.*

**Status:** unanswered

### 2.15 `[+1] [CUT?]` How many parameters does the attention matrix itself hold?

> *Reviewer: the answer is one word. Fold into the previous question.*

**Status:** unanswered

### 2.16 `[+1] [CUT?]` Is the attention matrix symmetric? What does that say about the relation?

> *Reviewer: sub-part of the dimension walk, not a peer question.*

**Status:** unanswered

### 2.17 `[+1]` Why does the head aggregate `v` and not `x`? What breaks if it aggregates `x`?

**Status:** unanswered

### 2.18 `[+1]` Do heads slice the embedding into chunks, or project it?

**Status:** unanswered

### 2.19 `[+1] [EDIT]` Walk the shapes through one attention head, start to finish

> *EDIT: moved here from the old shapes/debugging group.*

**Status:** unanswered

### 2.20 `[+1] [CUT?]` After `q`, `k`, `v` are computed, does position 3 know anything about position 1?

> *Reviewer: this is a teaching probe, verbatim from `qa/04`. Not an interview question.*

**Status:** unanswered

### 2.21 `[+1] [EDIT]` Do batch elements ever exchange information? Name every place they could

> *EDIT: moved here from the old shapes/debugging group.*

**Status:** unanswered


---

## Group 3 - The block

### 3.1 `[Y]` What does the FFN do? What activation does it use? Pros and cons

**Status:** unanswered

### 3.2 `[Y]` Why residual connections?

**Status:** unanswered

### 3.3 `[Y]` What is BatchNorm? What are its pros and cons?

**Status:** unanswered

### 3.4 `[Y] [EDIT]` Why LayerNorm not BatchNorm? Concrete difference? How has LayerNorm evolved?

> *EDIT: "evolution" now explicitly means RMSNorm.*

**Status:** unanswered

### 3.5 `[Y]` What does "context-aware representation" mean?

**Status:** unanswered

### 3.6 `[+1] [EDIT]` Softmax is already nonlinear - so why is the FFN needed at all?

> *EDIT: target answer named - the convex-hull argument.*

**Status:** unanswered

### 3.7 `[+1]` What fraction of a block's parameters are FFN versus attention?

**Status:** unanswered

### 3.8 `[+1]` Are residuals and LayerNorm expressiveness gains or optimization fixes?

**Status:** unanswered

### 3.9 `[+1] [EDIT]` What does depth buy? At layer 1 and at layer 6, position 255 reads how many positions?

> *EDIT: reframed from a prose question into a shape question.*

**Status:** unanswered

### 3.10 `[+1]` Why does LayerNorm have learned `gamma` and `beta`? What are their shapes?

**Status:** unanswered

### 3.11 `[+1] [EDIT]` Pre-norm vs post-norm - what does each do to the gradient path?

> *EDIT: target answer is the arithmetic, not the conclusion.*

**Status:** unanswered

### 3.12 `[+1] [REVIEW]` Where exactly do LayerNorm and Dropout sit in a block?

> *Flagged by the learner for repeat review. Reviewer wanted this demoted to drill D9; kept as a question, and it is also D9.*

**Status:** unanswered

### 3.13 `[+1]` Inverted dropout - what is scaled, by how much, and why "inverted"?

**Status:** unanswered

### 3.14 `[+1]` Which sublayer moves information between positions, and which does not?

**Status:** unanswered


---

## Group 4 - Architecture families

### 4.1 `[Y] [EDIT]` What is the purpose of the causal mask? How is it implemented?

> *EDIT: absorbs the packing motivation - why `T+1` tokens give `T` examples, and why that forces the mask.*

**Status:** unanswered

### 4.2 `[Y]` How does cross-attention work?

**Status:** unanswered

### 4.3 `[+2]` Cross-attention shapes: with source length `S` and target length `T`, what is the score matrix, and is it square?

**Status:** unanswered

### 4.4 `[+1] [EDIT]` Remove the causal mask and train. What function does the model learn, and would validation loss catch it?

**Status:** unanswered

### 4.5 `[+2]` How would you know your causal mask was broken?

> *Symptom-first version of the previous question.*

**Status:** unanswered

### 4.6 `[+1]` Encoder/decoder and self/cross are two independent axes. Place four cases in the grid

**Status:** unanswered

### 4.7 `[+1] [EDIT]` Is BERT an encoder? Is CLIP's text tower an encoder?

> *EDIT: reframed from a terminology essay into two concrete cases.*

**Status:** unanswered

### 4.8 `[Y]` How is decoder-only derived from the original Transformer?

**Status:** unanswered

### 4.9 `[Y] [!]` What advantages does the Transformer have over LSTM/RNN?

> *Zero coverage of RNN/LSTM anywhere in core or qa.*

**Status:** unanswered

### 4.10 `[Y] [!]` Where can a Transformer be parallelized?

> *Meaningless without the RNN contrast, which has no material.*

**Status:** unanswered

### 4.11 `[+2] [!]` The RNN/LSTM contrast - how they differ mechanically

> *The material the previous two questions both need and neither has.*

**Status:** unanswered


---

## Group 5 - Training, loss & generation

### 5.1 `[Y]` What do the final linear + softmax do?

**Status:** unanswered

### 5.2 `[Y]` What loss is used? Why cross-entropy with softmax?

**Status:** unanswered

### 5.3 `[+1]` Logits vs probabilities - what is the difference, and where does it bite?

**Status:** unanswered

### 5.4 `[+1] [EDIT]` What loss should an untrained model print, and why is that the best debugging check you have?

> *EDIT: anchored on `ln(V)` as a derivation, not on 4.1744 as a fact. At V = 50,257 it is 10.83.*

**Status:** unanswered

### 5.5 `[+1]` What does perplexity mean, and why is a perplexity number meaningless on its own?

**Status:** unanswered

### 5.6 `[+2]` Softmax numerical stability - and why does `cross_entropy` take logits rather than probabilities?

**Status:** unanswered

### 5.7 `[Y] [!]` What are the standard training hyperparameters and tricks for a Transformer?

**Status:** unanswered

### 5.8 `[Y] [EDIT]` What is the core difference between training and inference for a decoder? What are the output shapes, and why is inference slower?

> *EDIT: the learner's questions 29 and 31 merged.*

**Status:** unanswered

### 5.9 `[Y] [EDIT]` What is teacher forcing? What is autoregressive training, and how is it done efficiently?

> *EDIT: framed as a vocabulary bridge - the mechanism is already known; only the name is new.*

**Status:** unanswered

### 5.10 `[Y] [EDIT]` How does the KV cache work? Why cache K and V but not Q?

> *EDIT: MOVED IN SCOPE. Derivable from "256 computed, 1 used, 255 discarded".*

**Status:** unanswered

### 5.11 `[Y] [EDIT]` What sampling strategies do you use in production?

> *EDIT: MOVED IN SCOPE. Temperature is one line in `generate`; top-k two; top-p three.*

**Status:** unanswered

### 5.12 `[+2]` Padding masks - why mask padding rather than zero it, and what does softmax return when an entire row is `-inf`?

**Status:** unanswered


---

## Group 6 - Cost, systems & what changed

### 6.1 `[+2]` You double `block_size` from 256 to 512. How many more parameters?

**Status:** unanswered

### 6.2 `[+2]` At what sequence length does the attention matrix start dominating the feedforward in FLOPs?

**Status:** unanswered

### 6.3 `[Y]` What are the main trade-offs of the Transformer?

**Status:** unanswered

### 6.4 `[Y] [!] [EDIT]` How does the original Transformer compare to modern LLMs, and how have the internals evolved since 2017?

> *EDIT: the learner's questions 35 and 36 merged - they produce the same answer.*

**Status:** unanswered

### 6.5 `[Y] [!]` When you deploy LLMs in production, how do you reduce model size, latency, or inference cost?

**Status:** unanswered


---

## Group 7 - Code traps, attached to the drills

### 7.1 `[+1] [CUT?]` Why `k.transpose(-2,-1)` and not `k.T`?

> *Reviewer: API trivia. Kept because core carries a dated correction - `.T` RAISES, it does not silently miscompute - and it is D6's first trap.*

**Status:** unanswered

### 7.2 `[+1] [CUT?]` Why `softmax(dim=-1)` and not `dim=1`?

> *Reviewer: API trivia, 30 seconds while writing D6.*

**Status:** unanswered

### 7.3 `[+1] [EDIT]` Why is `tril` a buffer rather than a parameter?

> *EDIT: sits next to the drills, where it is a real PyTorch question.*

**Status:** unanswered

### 7.4 `[+1]` Why mask with `-inf` rather than `0`?

**Status:** unanswered

### 7.5 `[+1] [CUT?]` What is the difference between a parameter and an activation, and which does dropout zero?

> *Reviewer: duplicates the inverted-dropout question.*

**Status:** unanswered


---

## Drills

### D6 - `Head`

> *NON-NEGOTIABLE. `CLAUDE.md` names this the one drill to write cold.*

**Status:** not written. Contract and traps: [`../drills/00-BUILD-LADDER.md`](../drills/00-BUILD-LADDER.md)

### D8 - `FeedFoward`

> *Four lines. Smallest drill on the ladder after D5.*

**Status:** not written. Contract and traps: [`../drills/00-BUILD-LADDER.md`](../drills/00-BUILD-LADDER.md)

### D9 - `Block`, pre-norm form

> *The code form of the LayerNorm/Dropout placement question.*

**Status:** not written. Contract and traps: [`../drills/00-BUILD-LADDER.md`](../drills/00-BUILD-LADDER.md)

### D7 - `MultiHeadAttention`

**Status:** not written. Contract and traps: [`../drills/00-BUILD-LADDER.md`](../drills/00-BUILD-LADDER.md)

### D10 - model wiring

> *Both embedding tables, the block stack, `ln_f`, `lm_head`.*

**Status:** not written. Contract and traps: [`../drills/00-BUILD-LADDER.md`](../drills/00-BUILD-LADDER.md)

