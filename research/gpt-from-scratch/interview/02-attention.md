# Group 2 - Attention

**[Contents](00-TOC.md)** - prev: [Group 1 - Input representation & position](01-input-and-position.md) - next: [Group 3 - The block](03-the-block.md)

*21 questions. Legend and scope: [`00-TOC.md`](00-TOC.md). Working rules: [`../CLAUDE.md`](../CLAUDE.md) section "The Interview Question Bank".*

---

## 2.1 `[Y]` Explain the core attention mechanism

**Status:** unanswered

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
