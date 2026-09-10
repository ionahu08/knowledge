# Group 3 - The block

**[Contents](00-TOC.md)** - prev: [Group 2 - Attention](02-attention.md) - next: [Group 4 - Architecture families](04-architecture-families.md)

*8 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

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

**Status:** unanswered

## 3.3 `[Y]` What is BatchNorm? What are its pros and cons?

**Status:** unanswered

## 3.4 `[Y] [EDIT]` Why LayerNorm not BatchNorm? Concrete difference? How has LayerNorm evolved?

> *EDIT: "evolution" now explicitly means RMSNorm.*

**Status:** unanswered

## 3.5 `[Y]` What does "context-aware representation" mean?

**Status:** unanswered

## 3.6 `[+1] [EDIT]` Softmax is already nonlinear - so why is the FFN needed at all?

> *EDIT: target answer named - the convex-hull argument.*

**Status:** unanswered

## 3.7 `[+1] [REVIEW]` Where exactly do LayerNorm and Dropout sit in a block?

> *Flagged by the learner for repeat review. Reviewer wanted this demoted to drill D9; kept as a question, and it is also D9.*

**Status:** unanswered

## 3.8 `[+1]` Inverted dropout - what is scaled, by how much, and why "inverted"?

> **Absorbs a cut question from Group 7:** the difference between a parameter and an activation, and which of
> the two dropout zeros. Cover it here.

**Status:** unanswered

