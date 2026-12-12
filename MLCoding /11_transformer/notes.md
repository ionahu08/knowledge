# GPT-style decoder: the map

The skeleton to know cold. The full curriculum is in `research/gpt-from-scratch/core/`; this file is the one-screen version plus verified shapes.

```
tokens (B, T)                    B = batch, T = seq_len
  -> Embedding + PosEmbedding    (B, T, C)        C = d_model
  -> N x TransformerBlock:
        x = x + MHA(LN(x))       pre-norm + residual
        x = x + FFN(LN(x))
  -> LayerNorm
  -> Linear(C, vocab)            (B, T, vocab)    logits
```

**The anchor:** attention moves information *between* tokens, the feedforward network processes each token *on its own*. Communicate, then compute.

## Verified shapes

Measured with vocab=100, C=32, n_heads=4, n_layers=2, max_len=16, on a batch of B=2, T=10.

| Stage | Shape |
|---|---|
| `idx`, the token ids | (2, 10), dtype int64 |
| `tok_emb = Embedding(vocab, C)(idx)` | (2, 10, 32) |
| `pos_emb = Embedding(max_len, C)(arange(T))` | (10, 32), broadcast over the batch |
| `x = tok_emb + pos_emb` | (2, 10, 32) |
| `LN(x)` | (2, 10, 32) |
| `MHA(LN(x))` | (2, 10, 32) |
| block output, `x + ...` | (2, 10, 32) |
| after all N blocks | (2, 10, 32) |
| `ln_f(x)` | (2, 10, 32) |
| `logits = Linear(C, vocab)` | (2, 10, 100) |

The residual stream is (B, T, C) from the first embedding to the final norm. Nothing in the stack changes its width. Only `lm_head` does, at the very end.

Inside one head, with `d_head = C // n_heads = 8`:

| | Shape |
|---|---|
| Q, K, V | (2, 10, 8) |
| `Q @ K.transpose(-2, -1)` | (2, 10, 10), one row per query |
| `attn @ V` | (2, 10, 8) |

The score matrix is T x T, not C x C. Its memory cost grows with context length squared, which is why long context is expensive.

## Build order

Inside out, one test per step. Each maps to a drill in `../../research/gpt-from-scratch/drills/00-BUILD-LADDER.md`, which holds the contract and the trap list.

| Step | Produces | Drill |
|---|---|---|
| 1 | `Head`, one causal head | D6 ★ |
| 2 | `MHA`, heads in a ModuleList, concat, output projection | D7 |
| 3 | `FFN`, `Linear(C, 4C)` then activation then `Linear(4C, C)` | D8 |
| 4 | `Block`, pre-norm and residuals | D9 |
| 5 | `GPT`, embeddings, block stack, `ln_f`, `lm_head` | D10, D11 |
| 6 | the shape and causality check below | — |
| stretch | batched MHA, heads as a tensor axis | D12 |

Step 1 takes about half the total time. Once attention is right, the rest is assembly.

## The three details that get probed

- **Scale by `1/sqrt(d_head)`.** `Var(q·k) = d_head`, so without the scale the scores grow with head width, softmax saturates, and gradients vanish. Verified as a trap: removing the scale fails `test_matches_the_attention_formula`.
- **Mask with `-inf` before the softmax, not by multiplying by 0.** `exp(0) = 1`, so multiplying by zero before the softmax leaves the weight present, not absent. Removing the mask entirely fails two tests.
- **`softmax(dim=-1)`**, normalizing across keys for each query. The wrong `dim` raises no error and is silently wrong. Verified: `dim=0` fails three tests without an exception.

## The check to write

Shape and causality, no training needed:

```python
model = GPT(vocab=100, d_model=32, n_heads=4, n_layers=2, max_len=16)
idx = torch.randint(0, 100, (2, 10))
logits = model(idx)                 # (2, 10, 100)

a = model(idx)
idx2 = idx.clone(); idx2[:, 5:] = torch.randint(0, 100, (2, 5))
b = model(idx2)
assert torch.allclose(a[:, :5], b[:, :5])       # the past cannot see the future
```

Measured on a working model: `logits[:, :5]` was unchanged and positions 5 onward changed. This catches mask bugs that a falling loss curve hides, and writing it unprompted is worth saying out loud in an interview.

## One choice to settle before Step 3

The feedforward activation. Karpathy's lecture build, and drill D8, use **ReLU**. GPT-2 itself uses **GELU**. Either is defensible. Pick one now so the decision is not being made mid-answer.

The 4x width is convention, not derivation: the block ends up roughly two-thirds feedforward parameters and one-third attention.
