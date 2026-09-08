# Core Index

Curriculum for Karpathy's *"Let's build GPT: from scratch, in code, spelled out."*
Numbering is **`section.module.part`** — `4.5.2` is Section 4, module `4.5-scaled-attention.md`, its part `4.5.2`.

Read in order. Every section depends on the one before it; the lecture builds strictly bottom-up.

> **Status: written from the lecture on 2026-09-02.** Module 1.2 has been through one checkpoint
> (2026-09-05) and is **not yet complete** - the third round was stopped by request. Module 1.3 was taught,
> checkpointed and **closed** (2026-09-06), with one closing follow-up left unanswered. Module 1.4 was taught
> and checkpointed (2026-09-06) but is **open**: drill D1 is unwritten, and a ✎ module does not close on
> discussion. Module 2.1 taught and checkpointed (2026-09-06), also **open** - re-asks skipped and the first
> half of D2 deferred. Module 2.2 taught and checkpointed (2026-09-06), **open** - three wrong re-asks whose
> re-teaching is unverified, and drill D2 unwritten. Module 2.3 taught and checkpointed (2026-09-06),
> **open** - 5 of 7 correct and both planted re-tests passed, but one item is unresolved and drill D3 is
> unwritten. Module 2.4 taught and checkpointed (2026-09-06), **open** - drill D4 unwritten and the re-asks
> answered rather than tested. **Module 3.1 taught and checkpointed (2026-09-07), all items resolved, and it
> carries no drill - the first module since 1.3 that can close.** Module 3.2 taught and checkpointed
> (2026-09-07), **open** on an index-bound slip. **Module 3.3 taught and checkpointed (2026-09-07), answered
> 8 of 8 - the first clean checkpoint in the repo - and it carries no drill, so it can close.** That
> checkpoint also exposed a contradiction between 3.3.6, 3.4.4 and 4.4 on the Section 3-to-4 seam, now fixed.
> Module 3.4 taught and checkpointed (2026-09-07), **open** - drill D5 unwritten and two items unverified.
> **Sections 2 and 3 are now taught end to end.** Module 4.1 taught and checkpointed (2026-09-07), every item
> resolved, no drill - **it can close.** Module 4.2 taught and checkpointed (2026-09-07), every item resolved
> after three passes on the 4.2/4.3 boundary, no drill - **it can close too.** Module 4.3 taught and
> checkpointed (2026-09-07), 6 of 8 with both misses resolved, no drill - **it can close.** Module 4.4 taught
> and checkpointed (2026-09-07), **6 of 6 on everything gradeable and still open** - drill D6 is unwritten.
> **Fifteen modules taught, zero drills written.** Module 4.5 taught and checkpointed (2026-09-07), one
> vocabulary slip resolved, no drill - **it can close.** Module 4.6 taught and checkpointed (2026-09-07),
> **two core defects found in it before teaching** and both fixed, no drill - **it can close.** Module 4.7
> taught and checkpointed (2026-09-07), two misses resolved, no drill - **it can close.** Module 4.8 taught and
> checkpointed (2026-09-08), **open** - drill D10 unwritten and two items unverified. **Sections 1 to 4 are
> now taught end to end; nineteen modules, zero drills written.** Every other module is untaught and unverified. See `CLAUDE.md` § Current State.
>
> **The first checkpoint found two numeric defects in core**, both in the GPT-2 token counts of
> [1.2](section-1-text-to-tensors/1.2-tokenization.md) and [7.5](section-7-beyond-the-build/7.5-the-scale-gap.md),
> and both now fixed and verified with `tiktoken`. That is the loop working, and it is evidence the
> remaining 33 modules should be assumed to carry defects of the same kind.

---

## Depth tiers

**This knowledge base is interview-scoped** (`../CLAUDE.md` § Standing Obligations). Every module carries a
tier, and the tier sets how deep to go — not whether the module is correct. All 158 parts remain accurate;
the tiers govern *teaching and checkpointing*, nothing else.

| Tier | Modules | Treatment |
|:-:|:-:|---|
| **A** | 15 | Derive it. Reproduce the shapes and the mechanism cold, without the file open. |
| **B** | 16 | One sentence plus its reason. Know the fact and why it is true; skip the arithmetic behind it. |
| **C** | 3 | Read once. Framing and context — do not retain, never checkpointed. |

### The ✎ marker — code you must be able to write

**Depth and writability are independent axes.** A Tier B module can still carry code you must produce from
a blank file: `2.4` is one sentence conceptually and a training loop you have to be able to type.

`✎` marks the twelve modules whose code is a drill in
[`../drills/00-BUILD-LADDER.md`](../drills/00-BUILD-LADDER.md); `✎*` is the stretch drill. Reading fluency
is not evidence here — **a module marked ✎ is not done until its drill has been written unaided**
(`../CLAUDE.md` § Step 3).

| Drill | Unit | Module |
|:-:|---|:-:|
| D1 | `get_batch` | 1.4 |
| D2 | bigram model + loss | 2.1, 2.2 |
| D3 | `generate` | 2.3 |
| D4 | training loop + `estimate_loss` | 2.4 |
| D5 | masked softmax average | 3.4 |
| **D6** | **`Head`** ★ | **4.4** |
| D7 | `MultiHeadAttention` | 5.1 |
| D8 | `FeedFoward` | 5.2 |
| D9 | `Block` (pre-norm) | 5.5 |
| D10 | model wiring | 4.8 |
| D11 | full assembly | — |
| D12 | batched MHA *(stretch)* | 7.2 |

### The arithmetic rule

> **Keep arithmetic you can do in your head in about ten seconds. Drop arithmetic that needs a table or a
> calculator.**

This is the whole calibration. The nine expressions below are the ones that survive it — they are worth
being able to produce unaided, and they are also nearly the complete set of numbers this repo needs:

| Arithmetic | Where |
|---|---|
| `-ln(1/V) = ln V`; `ln 65 = 4.1744` | [2.2.3](section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md) |
| a masked row: `[0,0,0,-inf,...]` -> `[1/3,1/3,1/3,0,...]` | [3.4.2](section-3-weighted-aggregation/3.4-v3-softmax-formulation.md) |
| `Var(q·k) = head_size`, so scale by `1/sqrt(head_size)` | [4.5.2](section-4-self-attention/4.5-scaled-attention.md) |
| `head_size = n_embd // n_head = 384 / 6 = 64` | [6.1.2](section-6-scaling-up/6.1-final-hyperparameters.md) |
| feedforward `384 -> 1536 -> 384` (the 4x) | [5.2.4](section-5-transformer-block/5.2-feedforward.md) |
| attention matrix `T x T`: `256^2 = 65,536` per head per batch element | [4.3.5](section-4-self-attention/4.3-affinities.md) |
| params `~ 12 x n_embd^2` per layer; `6 x 12 x 384^2 ~ 10.6M` of 10.8M | [6.3.6](section-6-scaling-up/6.3-parameter-accounting.md) |
| a block is **2/3 feedforward, 1/3 attention** | [6.3.4](section-6-scaling-up/6.3-parameter-accounting.md) |
| perplexity: `e^4.17 = 65` at init, `e^1.48 ~ 4.4` at the end | [2.2.4](section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md) |

### Trims inside Tier A and B modules

**The essential/skippable line runs inside modules, not only between them** — usually between a worked
computation and the conclusion it supports. Where a trim below disagrees with the module's tier, **the trim
wins**.

| Module | Trim | Keep |
|---|---|---|
| [1.3](section-1-text-to-tensors/1.3-train-val-split.md) | 1.3.3, the limits of the split | the 90/10 cut; what val loss detects that train loss cannot |
| [2.2](section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md) | the four-row perplexity table | `ln 65` as *derived*, and the two anchor perplexities |
| [3.3](section-3-weighted-aggregation/3.3-v2-matrix-multiply.md) | the full three-matrix walkthrough of `B` | the reading — *row `i` of `A` says how much of each row of `B` flows into output row `i`* — and one worked row |
| [4.5](section-4-self-attention/4.5-scaled-attention.md) | the 400-trial measured variance table (4.5.2) | the one-line variance argument and the saturation consequence |
| [6.1](section-6-scaling-up/6.1-final-hyperparameters.md) | 6.1.4, 6.1.5 | the config block and `head_size = 64` |
| [6.2](section-6-scaling-up/6.2-the-result.md) | the per-row deltas; 6.2.4 | the ladder's **shape**: residuals are the largest architectural step, and scale alone beats every architectural change combined |
| [6.3](section-6-scaling-up/6.3-parameter-accounting.md) | the per-line tables in 6.3.2 and 6.3.3 | `12 x n_embd^2`, the 2/3 split, and *context costs activation memory, not parameters* |
| [7.4](section-7-beyond-the-build/7.4-finetuning-and-alignment.md) | PPO mechanics | the three stages in order: SFT -> reward model -> PPO |

### What is out of scope by design

Not gaps in this repo — boundary, per `../CLAUDE.md` § Repo-Specific Rules 4 and 5. The lecture is fixed at
2023; this repo is the mechanism floor.

| Topic | Lives in |
|---|---|
| KV cache, GQA, MLA, sliding-window and sparse attention | [`../../frontier-llm/core/efficient-attention.md`](../../frontier-llm/core/efficient-attention.md) |
| RoPE and relative position (this build uses **learned absolute**, [4.8.2](section-4-self-attention/4.8-first-attention-model.md)) | `../../frontier-llm/` |
| RMSNorm, SwiGLU, weight tying, LR schedules | `../../frontier-llm/` |
| the contrastive objective, dual encoders, zero-shot transfer | `../../clip-from-scratch/` |

---

## [Section 1 — From Text to Tensors](section-1-text-to-tensors/) · 4 modules
*Turning a text file into the `(B, T)` integer tensors the model consumes.*

| Module | Depth | Covers |
|---|:-:|---|
| [1.1 What We Are Building](section-1-text-to-tensors/1.1-what-we-are-building.md) | **C** | next-token prediction · where the Transformer came from · scope · the finished artifact |
| [1.2 Tokenization](section-1-text-to-tensors/1.2-tokenization.md) | **B** | character-level encode/decode · **codebook size vs sequence length** · why a discrete lookup cannot be learned · **what swapping the tokenizer costs** · the tokenizer must ship with the model |
| [1.3 Train/Validation Split](section-1-text-to-tensors/1.3-train-val-split.md) | **B** | the 90/10 cut · **why contiguous, not random** · what overfitting means generatively · **loss is surprise, lower is better** · the `block_size + 1` floor · what the split does not do |
| [1.4 Blocks and Batches](section-1-text-to-tensors/1.4-blocks-and-batches.md) | **A** ✎ | `block_size` · **`T` examples in one chunk** · **the index rule, `y[t] = x[t+1]`** · why all context lengths · **independent offsets, not a partition** · **why the `randint` bound is `len(data) - block_size`** · `B` vs `T`, **and why `B` never mixes** |

## [Section 2 — The Bigram Baseline](section-2-bigram-baseline/) · 4 modules
*The simplest working language model, and the scaffolding that never changes again.*

| Module | Depth | Covers |
|---|:-:|---|
| [2.1 Embedding Table as Logits](section-2-bigram-baseline/2.1-embedding-table-as-logits.md) | **B** ✎ | `nn.Embedding` as lookup · `(B,T)` -> `(B,T,C)` · **`C` is the last dimension, not `vocab_size`** · **logits are not probabilities** · what it structurally cannot do |
| [2.2 Cross-Entropy and Shapes](section-2-bigram-baseline/2.2-cross-entropy-and-shapes.md) | **A** ✎ | the loss · **its floor at zero** · the `view(B*T, C)` contract · **loss-independent vs model-independent** · **the 4.1744 sanity check** · perplexity **is relative to vocabulary size** |
| [2.3 Autoregressive Generation](section-2-bigram-baseline/2.3-autoregressive-generation.md) | **A** ✎ | the sampling loop · last time step only · **computed vs used vs discarded** · multinomial vs argmax · the crop, **and why removing it errors rather than slows** |
| [2.4 Training Loop and Script](section-2-bigram-baseline/2.4-training-loop-and-script.md) | **B** ✎ | AdamW · **no LR schedule, no epoch** · the five-line step · **what `zero_grad` really prevents under Adam** · **`estimate_loss`** · `eval()`/`train()`, **`Dropout` the only mode-dependent module** · **result: 2.5** |

## [Section 3 — Weighted Aggregation](section-3-weighted-aggregation/) · 4 modules
*One operation, written three ways. The spine of the whole lecture.*

| Module | Depth | Covers |
|---|:-:|---|
| [3.1 The Causal Constraint](section-3-weighted-aggregation/3.1-the-causal-constraint.md) | **A** | information flows backwards only · why the future would leak · **the unmasked model is not overfitting, and the split misses it** · **what lower-triangular looks like** · decoder vs encoder, **and the test for a new task** |
| [3.2 v1 — For-Loop Average](section-3-weighted-aggregation/3.2-v1-for-loop-average.md) | **B** | `xbow` · **the worked 3x2 example 3.3 reproduces** · **row 0 as a free check** · **which outputs a change reaches** · what averaging throws away, **and the three separate repairs** |
| [3.3 v2 — Matrix Multiply](section-3-weighted-aggregation/3.3-v2-matrix-multiply.md) | **A** | **the mathematical trick** · `tril` · row-normalize · batched matmul · **what varies at the 3-to-4 seam, and what does not** |
| [3.4 v3 — Softmax Formulation](section-3-weighted-aggregation/3.4-v3-softmax-formulation.md) | **A** ✎ | `-inf` masking · **`tril` vs `wei`** · **softmax is shift-invariant** · **`-1e9` vs `-inf`** · **why `dim=-1` not `dim=1`** · why softmax · **the slot where scores will go** |

## [Section 4 — Self-Attention](section-4-self-attention/) · 8 modules · **the crux**
*Making the weights data dependent. Everything else in the build is scaffolding around this.*

| Module | Depth | Covers |
|---|:-:|---|
| [4.1 Why Uniform Fails](section-4-self-attention/4.1-why-uniform-fails.md) | **B** | the defect · **learned is not data dependent** · the specification · the vowel/consonant example · **who supplies `q` vs `k` and `v`** · **scores vs weights** |
| [4.2 Query, Key, Value](section-4-self-attention/4.2-query-key-value.md) | **A** | three projections · **`nn.Linear` maps the last dim only** · **no communication yet** · **`n_embd` vs `head_size`** · **heads project, they do not slice** · `x` private, `v` public |
| [4.3 Affinities](section-4-self-attention/4.3-affinities.md) | **A** | `q @ k.transpose(-2,-1)` · **why not `.T`** · `(B,T,T)` · **row supplies `q`, column supplies `k`** · asymmetry · **the quadratic cost** |
| [4.4 The Complete Head](section-4-self-attention/4.4-the-complete-head.md) | **A** ✎ | the full module · why `v` not `x`, **and what aggregating `x` would cost** · **two substitutions, three differences** · `register_buffer` · **why `[:T,:T]`** · **the shape walk** |
| [4.5 Scaled Attention](section-4-self-attention/4.5-scaled-attention.md) | **A** | **the variance argument** · **why `head_size`, not `T` or `C`** · softmax saturation, **shift- vs scale-invariance** · **two kinds of one-hot** · what the claim does not assert |
| [4.6 Attention as Communication](section-4-self-attention/4.6-attention-as-communication.md) | **B** | directed graphs · **`t-1` edges plus a self-loop** · **no notion of space, and what is actually equivariant** · **vs convolution: reach per layer** · no cross-batch communication |
| [4.7 Encoder/Decoder, Self/Cross](section-4-self-attention/4.7-encoder-decoder-cross-attention.md) | **B** | **two independent axes** · **the line that decides it** · **three senses of "encoder"** · why the paper has both |
| [4.8 First Attention Model](section-4-self-attention/4.8-first-attention-model.md) | **A** ✎ | the indirection, **and why it costs rank** · position embeddings · **table shape vs lookup output** · **the residual stream begins** · 2.5 -> 2.4 |

## [Section 5 — The Transformer Block](section-5-transformer-block/) · 6 modules
*Communication, computation, and the two ideas that make depth trainable.*

| Module | Depth | Covers |
|---|:-:|---|
| [5.1 Multi-Head Attention](section-5-transformer-block/5.1-multi-head-attention.md) | **A** ✎ | parallel heads · `n_embd // n_head` · why narrow channels · **2.4 -> 2.28** |
| [5.2 Feedforward](section-5-transformer-block/5.2-feedforward.md) | **A** ✎ | **communication vs computation** · per position · the 4x · **2.28 -> 2.24** |
| [5.3 The Block and Depth](section-5-transformer-block/5.3-the-block-and-depth.md) | **B** | the repeatable unit · **stacking fails** · the two fixes |
| [5.4 Residual Connections](section-5-transformer-block/5.4-residual-connections.md) | **A** | **the residual stream** · the gradient superhighway · **-> 2.08** |
| [5.5 LayerNorm and Pre-Norm](section-5-transformer-block/5.5-layernorm-and-prenorm.md) | **A** ✎ | vs BatchNorm · what it normalizes · **the pre-norm deviation** · **-> 2.06** |
| [5.6 Dropout](section-5-transformer-block/5.6-dropout.md) | **B** | the three placements · why added now · the mode dependency |

## [Section 6 — Scaling Up](section-6-scaling-up/) · 3 modules
*Same architecture, more of it.*

| Module | Depth | Covers |
|---|:-:|---|
| [6.1 Final Hyperparameters](section-6-scaling-up/6.1-final-hyperparameters.md) | **B** | the block · what each change buys · **what is in the code but not the lecture** |
| [6.2 The Result](section-6-scaling-up/6.2-the-result.md) | **B** | **the full loss ladder** · loss vs quality · the limits of this evidence |
| [6.3 Parameter Accounting](section-6-scaling-up/6.3-parameter-accounting.md) | **B** | **10,788,929** · **two thirds is feedforward** · context costs memory, not parameters |

## [Section 7 — Beyond the Build](section-7-beyond-the-build/) · 5 modules
*What sits above the artifact.*

| Module | Depth | Covers |
|---|:-:|---|
| [7.1 Encoder/Decoder Families](section-7-beyond-the-build/7.1-encoder-decoder-families.md) | **B** | the three families · why translation needs an encoder · why GPT does not |
| [7.2 nanoGPT](section-7-beyond-the-build/7.2-nanogpt.md) | **C** ✎* | model vs train · **batched multi-head attention** · GELU |
| [7.3 Pre-training](section-7-beyond-the-build/7.3-pretraining.md) | **B** | the two stages · **what a base model does** · capability vs behaviour |
| [7.4 Fine-tuning and Alignment](section-7-beyond-the-build/7.4-finetuning-and-alignment.md) | **B** | SFT · reward model · PPO · **the boundary with `frontier-llm/`** |
| [7.5 The Scale Gap](section-7-beyond-the-build/7.5-the-scale-gap.md) | **C** | 10.8M vs 175B · counting tokens comparably · **what scale does not change** |

---

## Cross-cutting threads

Follow these across sections rather than reading a single module.

| Thread | Path |
|---|---|
| **The one operation, four spellings** | [3.2](section-3-weighted-aggregation/3.2-v1-for-loop-average.md) -> [3.3](section-3-weighted-aggregation/3.3-v2-matrix-multiply.md) -> [3.4](section-3-weighted-aggregation/3.4-v3-softmax-formulation.md) -> [4.4](section-4-self-attention/4.4-the-complete-head.md) |
| **The loss ladder** | [2.4.5](section-2-bigram-baseline/2.4-training-loop-and-script.md) · [4.8.4](section-4-self-attention/4.8-first-attention-model.md) · [5.1.5](section-5-transformer-block/5.1-multi-head-attention.md) · [5.2.5](section-5-transformer-block/5.2-feedforward.md) · [5.4.4](section-5-transformer-block/5.4-residual-connections.md) · [5.5.6](section-5-transformer-block/5.5-layernorm-and-prenorm.md) · [6.2.1](section-6-scaling-up/6.2-the-result.md) |
| **Shapes end to end** | [1.4.4](section-1-text-to-tensors/1.4-blocks-and-batches.md) · [2.1.2](section-2-bigram-baseline/2.1-embedding-table-as-logits.md) · [3.3.5](section-3-weighted-aggregation/3.3-v2-matrix-multiply.md) · [4.4.6](section-4-self-attention/4.4-the-complete-head.md) · [5.1.2](section-5-transformer-block/5.1-multi-head-attention.md) |
| **Why the causal mask** | [1.4.2](section-1-text-to-tensors/1.4-blocks-and-batches.md) · [3.1](section-3-weighted-aggregation/3.1-the-causal-constraint.md) · [3.4.3](section-3-weighted-aggregation/3.4-v3-softmax-formulation.md) · [4.7.1](section-4-self-attention/4.7-encoder-decoder-cross-attention.md) · [7.1](section-7-beyond-the-build/7.1-encoder-decoder-families.md) |
| **Tokenizer consequences** | [1.2.2](section-1-text-to-tensors/1.2-tokenization.md) · [4.3.5](section-4-self-attention/4.3-affinities.md) · [6.3.5](section-6-scaling-up/6.3-parameter-accounting.md) · [7.5.2](section-7-beyond-the-build/7.5-the-scale-gap.md) |
| **The four level-confusions** | `B`/`T` [1.4.5](section-1-text-to-tensors/1.4-blocks-and-batches.md) · `C`/`head_size` [4.2.3](section-4-self-attention/4.2-query-key-value.md) · embedding/residual stream [4.8.2](section-4-self-attention/4.8-first-attention-model.md) · communication/computation [5.2.3](section-5-transformer-block/5.2-feedforward.md) |

## Reference values

Load-bearing constants, all recomputed from the reference implementation on 2026-09-02. **This table is
canonical** — where a value here and a value in a module disagree, the module is wrong. Grep before
editing any of them (`CLAUDE.md` § Step 4).

| Quantity | Value |
|---|---|
| dataset | 1,115,394 characters (train 1,003,854 / val 111,540) |
| `vocab_size` | 65 |
| final config | `n_embd` 384 · `n_head` 6 · `head_size` 64 · `n_layer` 6 · `block_size` 256 · `dropout` 0.2 · lr 3e-4 |
| parameters | 10,788,929 |
| untrained loss | 4.1744 = ln 65 |
| loss ladder | 2.5 -> 2.4 -> 2.28 -> 2.24 -> 2.08 -> 2.06 -> 1.48 |
| reference code | `gpt.py` 225 lines · `bigram.py` 122 lines |
| tiny Shakespeare in GPT-2 BPE | 338,025 tokens · 3.30 chars/token |
| token embedding at GPT-2 vocab | `50,257 x 384` = 19,298,688 |
