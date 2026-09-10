# Group 2 - Attention

**[Contents](00-TOC.md)** - prev: [Group 1 - Input representation & position](01-input-and-position.md) - next: [Group 3 - The block](03-the-block.md)

*21 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 2.1 `[Y]` Explain the core attention mechanism

**Status:** **settled** - 2026-09-09, two rounds

### Answer

Attention lets each position gather information from other positions, and how much it takes from each one is
decided by the content itself rather than fixed in advance. That last part is what makes it attention rather
than an ordinary weighted average.

Specifically, the input `(B, N, d_model)` is projected by three learned matrices into Q, K and V, each
`(B, N, d_k)`. Intuitively, Q is what I am looking for, K is the label I carry so others can find me, and V is
the actual content I hand over once I have been found.

`Q @ K^T` gives a `(B, N, N)` matrix of raw scores, where row `i` is token `i`'s affinity against every
position's key. We scale it by `1/sqrt(d_k)` to keep the score variance at 1 so softmax does not saturate,
apply the causal mask by setting the future to `-inf`, then softmax each row. At that point the scores have
become weights: non-negative, and summing to 1 across the row.

Finally we multiply those weights by V, so each position's output is a weighted sum of the values it chose to
read. The output is `(B, N, d_k)` - a contextualized representation for the token at each position.

The thing worth stating explicitly is that this `(N, N)` weight matrix holds **zero parameters**. The
parameters live only in the three projections; the matrix itself is computed fresh on every forward pass and
thrown away. That is exactly the difference from a fixed weighted average, and it is why the mechanism is
called attention.

*(If it helps, close with: in practice this runs as `h` parallel heads with `d_k = d_model / h`, but the
mechanism per head is the above.)*

### Why it is ordered this way

```
what it DOES        one sentence, before any letters appear
the projections     Q, K, V and what each means
the scores          Q @ K^T -> scale -> mask -> softmax
the aggregation     weights @ V, and the output shape
the point           zero parameters. Data-dependent weights.
```

Most answers start at the formula and stop at the aggregation. The first line and the last line are what
separate an explanation from a recitation.

### Feedback record

**Round 1 - Sharpen.** The mechanism was correct end to end. Two parts were better than most: the Q/K/V
intuition was crisp, and the answer actually **landed** - *"the output is the contextualized representation for
the token at each position"* - which most answers never reach.

**One hard error.** The formula was written `softmax((Q @ K^T) / d_k) @ V`. It is `sqrt(d_k)`, and the
distinction is not cosmetic - dividing by `d_k` over-corrects:

```
Var(q . k) = d_k

divide by sqrt(d_k)    Var -> d_k / d_k    = 1        correct
divide by d_k          Var -> d_k / d_k^2  = 1/d_k    scores 8x too small at d_k = 64
```

Too-small scores make softmax nearly **uniform**, so attention can never sharpen - the mirror image of the
saturation the scaling exists to prevent. Noted because the answer's own first sentence said *scaled*
dot-product attention and then wrote the wrong scale.

**Three gaps.** The answer opened with the formula and said what attention accomplishes only in its last
sentence - inverted. It described *unmasked* attention, with no `-inf` step, in a decoder build. And it never
said what makes the operation different from any other weighted average: **`wei` holds zero parameters and is
recomputed every pass.** Section 3 builds this same operation three times with fixed weights; Section 4 changes
exactly one thing. Describing how the weights are computed without saying why computing them is the idea is
the most common way this answer fails.

**One terminology slip:** the post-softmax matrix was called the "attention score matrix." Scores are the raw
affinities before softmax; after softmax they are weights.

*Core: [4.1.1](../core/section-4-self-attention/4.1-why-uniform-fails.md), [4.2](../core/section-4-self-attention/4.2-query-key-value.md), [4.3.2](../core/section-4-self-attention/4.3-affinities.md), [4.3.3](../core/section-4-self-attention/4.3-affinities.md), [4.4](../core/section-4-self-attention/4.4-the-complete-head.md), [4.5.2](../core/section-4-self-attention/4.5-scaled-attention.md)*

## 2.2 `[Y] [EDIT]` Q/K/V dimension walk-through

> *EDIT: absorbs the full shape walk and the position-3/position-1 probe.*

**Status:** unanswered

## 2.3 `[Y] [EDIT]` Must `d_k = d_v`?

> *EDIT: layered answer - `d_q = d_k` forced by the dot product; `d_v` free; `d_v = d/h` conventional.*

**Status:** unanswered

## 2.4 `[+2]` What forces `head_size = d_model / n_head`? What if you kept `head_size = d_model` and ran 6 heads?

**Status:** unanswered

## 2.5 `[Y]` Why do Q, K, V use different weight matrices? What if they used the same one?

**Status:** unanswered

## 2.6 `[Y] [!]` Why dot-product instead of additive attention?

> *No material in core or qa.*

**Status:** unanswered

## 2.7 `[Y] [EDIT]` Why divide by `sqrt(d_k)`?

> *EDIT: plus the follow-up - does it still matter after training?*

**Status:** unanswered

## 2.8 `[Y]` What does softmax do in attention?

**Status:** unanswered

## 2.9 `[Y]` The three types of attention: self, masked, cross

**Status:** unanswered

## 2.10 `[Y]` Why multi-head, and how are the heads combined?

**Status:** unanswered

## 2.11 `[Y] [EDIT]` What is the parameter count of MHA in terms of `d_model`?

> *EDIT: pinned to `4d^2 + d = 590,208` so it cannot contradict the `W_O` question.*

**Status:** unanswered

## 2.12 `[Y]` What is the time complexity of attention? Does multi-head increase compute?

**Status:** unanswered

## 2.13 `[Y]` Why do we need `W_O`? What is its shape, and how does it differ from the FFN?

**Status:** unanswered

## 2.14 `[+1] [EDIT]` "We made the weights learnable, so now they are data-dependent." What is wrong with that?

> *EDIT: absorbs the parameter-count-of-`wei` question.*

**Status:** unanswered

## 2.15 `[+1] [CUT?]` How many parameters does the attention matrix itself hold?

> *Reviewer: the answer is one word. Fold into the previous question.*

**Status:** unanswered

## 2.16 `[+1] [CUT?]` Is the attention matrix symmetric? What does that say about the relation?

> *Reviewer: sub-part of the dimension walk, not a peer question.*

**Status:** unanswered

## 2.17 `[+1]` Why does the head aggregate `v` and not `x`? What breaks if it aggregates `x`?

**Status:** unanswered

## 2.18 `[+1]` Do heads slice the embedding into chunks, or project it?

**Status:** unanswered

## 2.19 `[+1] [EDIT]` Walk the shapes through one attention head, start to finish

> *EDIT: moved here from the old shapes/debugging group.*

**Status:** unanswered

## 2.20 `[+1] [CUT?]` After `q`, `k`, `v` are computed, does position 3 know anything about position 1?

> *Reviewer: this is a teaching probe, verbatim from `qa/04`. Not an interview question.*

**Status:** unanswered

## 2.21 `[+1] [EDIT]` Do batch elements ever exchange information? Name every place they could

> *EDIT: moved here from the old shapes/debugging group.*

**Status:** unanswered
