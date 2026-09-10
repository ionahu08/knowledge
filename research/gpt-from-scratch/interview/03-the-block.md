# Group 3 - The block

**[Contents](00-TOC.md)** - prev: [Group 2 - Attention](02-attention.md) - next: [Group 4 - Architecture families](04-architecture-families.md)

*7 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 3.1 `[Y]` What does the FFN do? What activation does it use? Pros and cons

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. A two-layer MLP applied to each token independently, same weights everywhere, hidden dim `4 x d_model`.
   **->** it never mixes across tokens. Attention communicates; the FFN computes.
2. `FFN(x) = W2 · act(W1·x + b1) + b2`. Each linear layer alone is linear.
   **->** without the activation the two collapse: `W2 W1 x = W_combined x`. The activation is the only source
   of nonlinearity, and the only reason two layers beat one.
3. **Why that nonlinearity is needed when softmax already exists** - the argument to have ready:
   **->** softmax is applied to the **scores**, so it only decides the mixing weights. The output is still a
   weighted average of the value vectors, so it is a **convex combination** - trapped inside their convex hull.
   Attention can interpolate between vectors it already has; it can never produce one outside them. `ReLU` is
   applied to the **values**, and can. **What matters is which quantity the nonlinearity is a function of.**
4. This build uses **ReLU**. The lineage: ReLU (original) -> GELU (BERT, GPT-2) -> SwiGLU (LLaMA, modern).
   **->** SwiGLU uses three weight matrices rather than two, so about 50% more FFN parameters at the same
   hidden dim.
5. Where the pieces sit: **LayerNorm outside** the sublayer (pre-norm), **dropout inside**, as the last line.

```python
nn.Sequential(nn.Linear(n_embd, 4*n_embd), nn.ReLU(),
              nn.Linear(4*n_embd, n_embd), nn.Dropout(dropout))   # dropout INSIDE
out = self.dropout(self.proj(out))                                # same pattern in MHA
```

6. Cost: FFN is `1,181,568` parameters against attention's `590,208` - **about two thirds of the block's
   `1,773,312`**.
   **->** so at decode time it dominates the weight loading per token, which is why single-stream decoding is
   memory-bandwidth bound rather than compute bound.

**If it arrives as an objection** - *"softmax is already nonlinear, so why is the FFN needed at all?"* - the
question that owned that form was cut 2026-09-10 as a duplicate of step 3. Answer it the same way, but
**concede the premise first**: yes, softmax is nonlinear; the point is what it is a function of.

**Reserve, if pushed:** *"isn't LayerNorm nonlinear too?"* Yes. LayerNorm **rescales** what is already there;
`ReLU` **creates** new feature combinations. Being nonlinear is not the same as adding representational power -
which is step 3 again, one level up.

### Feedback record

**Round 1 - Pass**, with strong structure: the division of labour, the two-linears-collapse argument, the
activation lineage with SwiGLU's parameter cost, and the 2/3 figure all correct.

**Two errors, both checkable in the code.**

*"No Dropout inside the FFN itself; those live outside the sublayer"* - dropout **is** the last line of the
`Sequential`. `gpt.py` applies it in three places and two of them are a sublayer's last line. LayerNorm is
outside, dropout is inside; the sentence merged them.

*"Without FFN, stacked attention layers would collapse into a single linear transformation"* - **attention is
already nonlinear**, through softmax, and does not collapse. Core names this exactly: *"that is why 'softmax is
nonlinear, isn't that enough?' is the wrong question."* The real argument is the convex hull.

**Round 2 - Solid.** Both fixed, and step 3 is now stated cleanly enough that it pre-answers question 3.6.

**Three small notes.** *"Softmax only routes"* - the learner rejected "routing" as too abstract early in this
project, and the plain version was already two lines above it: *it only decides the mixing weights.* The
question asks which activation **this build** uses, and ReLU appears only inside the lineage list, never
claimed as ours. And *"the only nonlinear transformation of content"* invites the LayerNorm objection, now in
Reserve above.

*Core: [5.2](../core/section-5-transformer-block/5.2-feedforward.md), [5.6.2](../core/section-5-transformer-block/5.6-dropout.md), [6.3.2](../core/section-6-scaling-up/6.3-parameter-accounting.md)*

## 3.2 `[Y]` Why residual connections?

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. The block computes `y = x + f(x)` instead of `y = f(x)`.
   **->** differentiate: `dy/dx = 1 + df/dx`.
2. That `1` is **additive, never multiplied away.**
   **->** a sublayer can contribute little gradient; it can never **block** it. Stack any depth and the
   identity path still carries gradient to the early layers.
3. Each block now learns a **change** on top of its input rather than the whole mapping from scratch.
   **->** an easier target.
4. If a sublayer learns nothing, `f ~ 0` and the block passes `x` through unchanged.
   **->** the identity is the worst case, so adding depth cannot make things worse in principle. And at
   initialization `f(x)` is small, so **the network starts near the identity** - a trivially easy starting
   point, with blocks coming online gradually.
5. **Do residuals make the model more capable? No.**
   **->** the MLP inside a plain block is a universal approximator, so it could learn `x + f(x)` by itself.
   There is no function the residual version reaches that the plain one cannot. **Same theoretical ceiling,
   completely different practical reachability.**

**If they ask for evidence:** the lecture demonstrates the failure - stacking three blocks without residuals
does not train. **No loss number is reported** for that configuration; it was bad enough that the lecture moves
straight to the fix. The correct claim is *"it did not train well,"* not a number.

**And the honesty note:** the loss ladder shows `2.24 -> 2.08`, the largest architectural step in the build -
but that bundles **three** changes (residuals, the two projections, the 4x feedforward widening). What is
attributable to residuals alone is that the configuration trains at all.

### Feedback record

**Round 1 - Partial.** All three functions correct - gradient flow, the easier learning target, and the
identity as worst case. But *"gradient flows back without being weakened"* was asserted with no mechanism,
after the mechanism had been asked for directly. And the capability question was untouched, which matters more
than usual here: **the question that used to own it was cut**, so this entry is its only home.

**Round 2 - Solid.** Both supplied, and both sharply. *"An additive term, never multiplied away"* and
*"same theoretical ceiling, completely different practical reachability"* are interview-grade as written.

*Core: [5.3.3](../core/section-5-transformer-block/5.3-the-block-and-depth.md), [5.3.4](../core/section-5-transformer-block/5.3-the-block-and-depth.md), [5.4](../core/section-5-transformer-block/5.4-residual-connections.md)*

## 3.3 `[Y]` What is BatchNorm? What are its pros and cons?

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. BatchNorm normalizes **per feature, across a batch.** On `(B, T, C)`, each of the `C` features takes its
   mean and std from all batch elements and all positions - **per channel, pooling over `B` and `T`.**
   **->** naming the axes here sets up the LayerNorm contrast for free.
2. Pros:
   **->** features are held at comparable magnitude, so a large-scale feature cannot dominate training;
   training is stabler, allowing a larger learning rate and faster convergence; and because the statistics
   differ batch to batch, it injects noise and acts as a **mild regularizer**.
3. Cons, in the order they matter:
   **->** *train/eval mismatch* - training uses the current batch's statistics, inference uses a stored running
   average. Mechanically batch-1 inference is fine, because it reads the running averages rather than the
   current batch; what is awkward is that the two regimes compute different functions.
   **->** *batch-size sensitivity* - small **training** batches give noisy statistics.
   **->** *variable-length sequences* - padded positions pollute the statistics.
4. **The deepest one:** it makes one example's output depend on the **other examples in the same batch.**
   **->** the same input gives a different answer depending on who it was batched with. And it breaks a rule
   this architecture keeps everywhere - **batch elements never affect each other.** BatchNorm would be the only
   layer that crosses that line.

**Reserve, `[!]` - outside this repo:** *"why does BatchNorm work?"* The original paper attributed it to
reducing **internal covariate shift**. Later work challenged that and argued the real effect is **smoothing the
loss landscape**. Say the mechanism is debated; the empirical benefit is not.

### Feedback record

**Round 1 - Pass.** Good coverage, and the third pro - that batch-to-batch variation in the statistics acts as
a mild regularizer - is one most answers miss.

**One con was wrong:** *"cannot handle autoregressive generation when inference has only one sequence."* At
inference BatchNorm reads the **stored running averages**, so batch-1 works fine mechanically. That con was two
correct ones - train/eval mismatch and small-training-batch noise - conflated into a third that is not true.

**And the deepest con was missing:** cross-example coupling. It matters more here than elsewhere because it is
the `B`-versus-`T` line this whole build holds, and core flags LayerNorm as *"the place where a reader most
expects otherwise - it does not."*

**Round 2 - Solid.** Both fixed, the axes named, and the closing paragraph on cross-example coupling is the
strongest thing in the answer.

*Core: [4.6.4](../core/section-4-self-attention/4.6-attention-as-communication.md), [5.5](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md), [1.4.5](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md)*

## 3.4 `[Y] [EDIT]` Why LayerNorm not BatchNorm? Concrete difference? How has LayerNorm evolved?

> *EDIT: "evolution" now explicitly means RMSNorm.*
>
> **Also carries the cut question on `gamma` and `beta`** - what they are, their shapes, and why they exist.

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. LayerNorm normalizes across all features **within each token**. It never looks at another token or another
   batch row.
   **->** everything else follows from that one sentence.
2. **The concrete difference**, on `(B, T, C) = (64, 256, 384)`:

```
BatchNorm      384 mean/std pairs (one per feature)   each over 64 x 256 = 16,384 values
LayerNorm   16,384 mean/std pairs (one per token)     each over          384 values
```

   **->** exact mirrors. The axis you pool over and the axis you keep separate swap places. Once you have seen
   `384 / 16,384` trade sides, the two stop being confusable.
3. The consequences, all from step 1:
   **->** not batch-size sensitive; **no train/eval inconsistency**, because there are no running statistics
   and both modes compute the same thing, so batch-1 autoregressive generation is fine; variable-length
   sequences are fine; and one token's output never depends on another example in the batch, which keeps the
   `B`-never-mixes invariant this build holds everywhere.
4. `gamma` and `beta` are learned, each of shape `(C,)`:

```
gamma, beta    (384,) each   ->  768 params per LayerNorm   ->  1,536 per block (two of them)
```

   **->** forcing every token to mean 0 and std 1 is a constraint the model may not want. `gamma` scales and
   `beta` shifts back out of it: the normalization stabilises the magnitude, the learned pair restores the
   freedom it took away.
5. **Evolution: Post-LN -> Pre-LN -> Pre-LN + RMSNorm.**
   **->** the scaling turned out to be what matters and re-centering much less so. RMSNorm drops **two** things
   - the mean subtraction and the bias `beta` - keeping only divide-by-RMS and the scale `gamma`. That is also
   **cheaper**, not merely neutral: one statistic per token instead of two, and one fewer parameter vector, in
   every layer.

### Feedback record

**Round 1 - Partial.** The advantages were right and well reasoned from a single premise. Three problems: the
opening sentence said LayerNorm normalizes *"across all the features within each batch"*, contradicting the
answer's own next line (*"within a token"*); the advantages were labelled *cons*; and the **concrete
difference** - the middle third of the question - was absent after being asked for directly.

**Round 2 - Solid.** The mirror table is the payoff and is worth carrying as-is.

**One addition:** `gamma` and `beta` were named without shapes or purpose. The question that owned them was cut
2026-09-10, so this entry is now their only home.

*Core: [5.5](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md), [4.6.4](../core/section-4-self-attention/4.6-attention-as-communication.md), [6.3.2](../core/section-6-scaling-up/6.3-parameter-accounting.md)*

## 3.5 `[Y]` What does "context-aware representation" mean?

**Status:** **settled** - 2026-09-10, two rounds - **Solid**

### The logic chain

Each arrow is a *because*. If one is not obvious, break that link down - do not memorize past it.

1. Before any block, a token's vector is `tok_emb + pos_emb` - its own identity and its slot, nothing else.
   **->** *"bank"* in *"river bank"* and *"money bank"* has the **identical** vector going in.
2. Attention makes each position's output a weighted average of the values it is allowed to read - in a
   decoder, the **previous** positions.
   **->** *"river"* and *"money"* contribute differently, so the two *"bank"* vectors diverge coming out.
3. **The line that does it is `wei @ v`, not `q @ k^T`.**
   **->** the score matrix only compares positions and decides how much; no content has moved. `wei @ v` is
   where position 5's vector comes to contain position 1's value.
4. After six blocks, `x[0,5]` is **not the embedding of token 5**. It is the **residual stream** at position 5.
   **->** and the reason is accumulation, not overwriting:

```python
x = x + self.sa(x)      # attention computes, adds back
x = x + self.ffwd(x)    # FFN computes, adds back

x = tok_emb + pos_emb + (block1 attn) + (block1 ffwd) + ... + (block6 ffwd)
```

   The original embedding was never removed - it is still additively present underneath everything the blocks
   wrote on top.
5. Depth compounds it: at layer 2, position 5 reads its neighbours **as layer 1 left them** - already mixtures.
   **->** depth does not extend reach (one layer already sees everything the mask allows). It stacks context on
   context.

### Feedback record

**Round 1 - Pass.** The definition and the *"BOA Bank"* / *"Chase Bank"* example were both good - same token,
same position, identical vector in, different vector out.

Two sharpenings, both from things already derived in this bank. *"Attention matrix calculation"* was named as
the operation; the learner had settled in the shape walk that `q @ k^T` **compares** and `wei @ v`
**aggregates**, and only the second moves content. And *"contextualized representation"* is right but softer
than the truth: because of residuals, `x` is a **running sum**, so the embedding is not replaced but buried
under additions.

**Round 2 - Solid on content**, with the code making the accumulation concrete.

**Two notes on delivery.** It ran about twice the needed length - two examples doing the same job, and the
accumulation point stated three times. And *"a weighted average of all values"* should be all **previous**
values in a decoder.

*Core: [4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md), [5.3.2](../core/section-5-transformer-block/5.3-the-block-and-depth.md), [5.4](../core/section-5-transformer-block/5.4-residual-connections.md)*

## 3.6 `[+1] [REVIEW]` Where exactly do LayerNorm and Dropout sit in a block?

> *Flagged by the learner for repeat review. Reviewer wanted this demoted to drill D9; kept as a question, and it is also D9.*

**Status:** unanswered

## 3.7 `[+1]` Inverted dropout - what is scaled, by how much, and why "inverted"?

> **Absorbs a cut question from Group 7:** the difference between a parameter and an activation, and which of
> the two dropout zeros. Cover it here.

**Status:** unanswered

