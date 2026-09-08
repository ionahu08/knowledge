# The Build Ladder — Code You Must Be Able to Write

**Reading code and writing code are different skills, and this knowledge base tested only the first.**
Every checkpoint question in `core/` can be answered out loud. None of them makes you type a line. This
file is the fix: twelve drills that together reconstruct `gpt.py` from a blank file.

**No solutions live here.** Each drill names the `core/` part that holds the reference implementation —
write first, diff after. Duplicating the code into this file would make it a second copy to keep in sync,
which is exactly what the four-layer split exists to prevent.

**Order is the lecture's build order.** A drill becomes available as soon as its module is taught, and
`D11` is only attemptable once `D1`–`D10` are.

---

## How to run a drill

1. **Blank file. Reference closed.** Write the whole unit from the contract below.
2. **Diff against the cited core part.** Naming may differ; shapes and semantics may not.
3. **Trace one shape by hand** through what you wrote — the traps are mostly shape and ordering bugs, and
   they are silent.
4. **A drill that needed a second attempt is a `weakness/` entry**, same as any re-taught concept. The
   status call is the user's.

> **Verification is by diff, not by execution.** There is no `torch` in this environment and no local copy
> of `gpt.py`. That is a real limitation: shape bugs that a single forward pass would catch instantly have
> to be caught by hand here. Installing `torch` and pulling `karpathy/ng-video-lecture` would make every
> drill runnable and is worth doing before serious practice.

---

## The ladder

### D1 — `get_batch`
**Produce:** `x`, `y`, both `(B, T)` integer tensors, from a 1-D `data` tensor.
**Traps:** `y` is offset by one (`i+1 : i+block_size+1`), not the same window · the `randint` high bound is
`len(data) - block_size`, and it is exclusive, which is exactly what keeps `y`'s last index in range ·
`torch.stack` over a list comprehension, not `torch.tensor` · `.to(device)` on both.
*Reference: [1.4.4](../core/section-1-text-to-tensors/1.4-blocks-and-batches.md)*

### D2 — the bigram model and its loss
**Produce:** a `nn.Module` with `nn.Embedding(vocab_size, vocab_size)`, and `forward(idx, targets=None)`
returning `(logits, loss)`.
**Traps:** `targets=None` is **required**, because `generate` calls `self(idx_cond)` with one argument ·
`cross_entropy` wants the class dimension second, so `logits.view(B*T, C)` and `targets.view(B*T)` ·
read `B, T, C` off `logits.shape` after the lookup, not before.
*Reference: [2.1.1](../core/section-2-bigram-baseline/2.1-embedding-table-as-logits.md), [2.2.2](../core/section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md)*

### D3 — `generate`
**Produce:** the sampling loop, `(B, T) -> (B, T + max_new_tokens)`.
**Traps:** crop to `idx[:, -block_size:]` *before* the forward pass · slice `logits[:, -1, :]` *before*
softmax, not after · `softmax(dim=-1)` · `multinomial`, not `argmax` · `torch.cat(..., dim=1)`, and `idx`
grows each iteration.
*Reference: [2.3.1](../core/section-2-bigram-baseline/2.3-autoregressive-generation.md)*

### D4 — the training loop and `estimate_loss`
**Produce:** the five-line step, plus the averaged evaluator.
**Traps:** `zero_grad(set_to_none=True)` comes **before** `backward()` · `@torch.no_grad()` on
`estimate_loss` · `model.eval()` at the top and `model.train()` at the bottom — forgetting the second
leaves the model in eval mode for the rest of training, silently.
*Reference: [2.4.2](../core/section-2-bigram-baseline/2.4-training-loop-and-script.md), [2.4.3](../core/section-2-bigram-baseline/2.4-training-loop-and-script.md)*

### D5 — the masked softmax average (v3)
**Produce:** five lines taking `x (B,T,C)` to its causal running mean, with no `q`/`k`/`v` anywhere.
**Traps:** `masked_fill(tril == 0, float('-inf'))` — `0` would leave the weight *uniform*, not absent ·
`softmax(dim=-1)` · this must reproduce the v1 loop's numbers exactly, which is the point of the drill.
*Reference: [3.4.1](../core/section-3-weighted-aggregation/3.4-v3-softmax-formulation.md)*

### D6 — `Head` ★
**Produce:** the complete single head, `__init__` and `forward`.
**Traps:** `transpose(-2, -1)`, never `.T` — `.T` reverses *every* axis, putting `hs` where the batch should
be; the shapes then fail to broadcast and the call raises (it can only compute silently in the degenerate case
`B = T = hs`, which this build never uses) · scale by `k.shape[-1]**-0.5`, read off the tensor · `self.tril[:T, :T]`, or every generation step
before the context fills will fail · `register_buffer` for `tril`, or it stays on the CPU when the model
moves · aggregate `v`, not `x` · `bias=False` on all three projections · output is `(B, T, head_size)`,
**not** `(B, T, C)`.
*Reference: [4.4.1](../core/section-4-self-attention/4.4-the-complete-head.md)*
**This is the one drill to be able to write cold, under time pressure, without hesitation.**

### D7 — `MultiHeadAttention`
**Produce:** parallel heads, concatenated, projected.
**Traps:** `nn.ModuleList`, not a Python list — a plain list does not register its parameters, and the
heads will silently never train · `cat(dim=-1)` · `proj` maps `head_size * num_heads -> n_embd` · dropout
after the projection.
*Reference: [5.1.1](../core/section-5-transformer-block/5.1-multi-head-attention.md)*

### D8 — `FeedFoward`
**Produce:** the position-wise MLP.
**Traps:** the 4x appears **twice** — `n_embd -> 4*n_embd` and `4*n_embd -> n_embd` · `ReLU` between them ·
dropout is the last element of the `Sequential`, after the down-projection.
*Reference: [5.2.2](../core/section-5-transformer-block/5.2-feedforward.md)*

### D9 — `Block`, final pre-norm form
**Produce:** communication then computation, with residuals and pre-norm.
**Traps:** `x = x + self.sa(self.ln1(x))` — the norm wraps the *sublayer input*, not the sum; post-norm
would be `self.ln1(x + self.sa(x))` and is **not** what this build uses · two distinct `LayerNorm` modules,
not one reused · `head_size = n_embd // n_head` computed inside `__init__`.
*Reference: [5.5.4](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md), [5.3.1](../core/section-5-transformer-block/5.3-the-block-and-depth.md)*

### D10 — the model wiring
**Produce:** token and position embeddings, the block stack, `ln_f`, `lm_head`.
**Traps:** `torch.arange(T, device=device)` — omitting `device` is the single most common runtime failure
here · the position table is `nn.Embedding(block_size, n_embd)`, indexed by position, not by token ·
`(B,T,C) + (T,C)` relies on broadcasting · `ln_f` sits before `lm_head`, and is easy to forget.
*Reference: [4.8.1](../core/section-4-self-attention/4.8-first-attention-model.md), [4.8.2](../core/section-4-self-attention/4.8-first-attention-model.md), [5.5.5](../core/section-5-transformer-block/5.5-layernorm-and-prenorm.md)*

### D11 — full assembly
**Produce:** `D1`–`D10` in one file, from a blank editor, hyperparameters included, ending in a training
run and a sample.
**Traps:** none new — this drill tests recall of the *whole* and the order of assembly, which is a different
skill from writing any single piece.
*Reference: the final configuration is [6.1.1](../core/section-6-scaling-up/6.1-final-hyperparameters.md)*

### D12 — batched multi-head attention *(stretch)*
**Produce:** all heads in one pass, heads as a fourth tensor dimension `(B, n_head, T, head_size)`.
**Traps:** one `nn.Linear` emits K, Q and V for every head at once and is then split · the reshape must put
`n_head` next to `B` so it acts as a batch axis · the result must be **mathematically identical** to `D7`.
*Reference: [7.2.3](../core/section-7-beyond-the-build/7.2-nanogpt.md) — this is the lecture's EX1.*

---

## Status

| Drill | Unit | Written unaided? |
|:-:|---|:-:|
| D1 | `get_batch` | — |
| D2 | bigram model + loss | — |
| D3 | `generate` | — |
| D4 | training loop + `estimate_loss` | — |
| D5 | masked softmax average | — |
| **D6** | **`Head`** ★ | — |
| D7 | `MultiHeadAttention` | — |
| D8 | `FeedFoward` | — |
| D9 | `Block` (pre-norm) | — |
| D10 | model wiring | — |
| D11 | full assembly | — |
| D12 | batched MHA *(stretch)* | — |

**The user makes the call**, as with `weakness/` status. "Wrote it after peeking" is not a pass.

*Log of attempts, kept separate from the pass/fail column above:*

| Date | Drill | What happened |
|---|:-:|---|
| 2026-09-06 | D1 | Offered at the module 1.4 checkpoint, **deferred** by request. Not attempted, so the column stays `—`. Module 1.4 remains open until it is written. |
| 2026-09-06 | D2, D3, D4 | Offered at the 2.2, 2.3 and 2.4 checkpoints, **deferred** each time. |
| 2026-09-07 | D5 | Offered at the 3.4 checkpoint, **deferred**. |
| 2026-09-07 | **D6 ★** | Offered at the 4.4 checkpoint, **deferred**. This is the drill `CLAUDE.md` names as the one to write cold. |
| 2026-09-08 | D10 | Offered at the 4.8 checkpoint, **deferred**. |
| 2026-09-08 | D7 | Offered at the 5.1 checkpoint, **deferred**. 6 of 6 correct and the module still cannot close. |
| 2026-09-08 | D8 | Offered at the 5.2 checkpoint, **deferred**. |
| 2026-09-08 | D9 | Offered at the 5.5 checkpoint, **deferred**. |

> **Standing count, 2026-09-08: twenty-five modules checkpointed, zero drills written.** Sections 1 to 5 are complete. Every drill offered so far has
> been deferred. Reading fluency is the only thing this repo has measured, and the material is judged on
> whether a Transformer block can be produced from a blank file. Modules 1.4, 2.1-2.4, 3.4, 4.4, 4.8 and 5.1
> are all **open solely or partly because of this**. 4.4 and 5.1 were each answered 6 of 6 and still cannot
> close.
