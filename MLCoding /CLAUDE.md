# MLCoding

This folder is the user's prep for the ML coding round of an MLE (Recommendation) interview in September 2026.
It holds timed coding drills, concept notes, and a log of the user's own coding mistakes.
The user's gap is typing working code under time pressure. It is not the concepts.

The folder name ends in a space: `MLCoding `. Quote the path in shell commands.
The folder sits inside the `knowledge` git repo. It is untracked so far. Commit only when the user asks.

## Structure

```
MLCoding /
├── README.md             user-facing: drill table, schedule, how to do a drill
├── CLAUDE.md             this file
├── numpy-reference.md    Part 1: NumPy and PyTorch operations used so far. Part 2: the user's mistakes log
├── .gitignore            ignores .venv/, __pycache__/, .pytest_cache/
├── .venv/                Python 3.12 with numpy, torch, pytest (not committed)
├── 01_logreg/            notes.md, logreg.py, test_logreg.py
├── 02_softmax/           notes.md, softmax.py, test_softmax.py
├── 03_metrics/           notes.md, metrics.py, test_metrics.py
├── 04_torch_loop/        notes.md, train.py, test_train.py
├── 05_attention/         notes.md, attention.py, test_attention.py
├── 06_kmeans/            notes.md, kmeans.py, test_kmeans.py
├── 07_knn/               notes.md only
├── 08_sparse/            notes.md only
├── 09_linreg/            notes.md only
├── 10_mlp/               notes.md only
├── 11_transformer/       notes.md, head.py, test_head.py. Drill D6 of the build ladder
                          in research/gpt-from-scratch/drills/00-BUILD-LADDER.md, which
                          holds the contract and traps. notes.md is only the architecture
                          map and verified shapes; the curriculum stays in
                          research/gpt-from-scratch/core/ and is not duplicated here.
└── 12_norm/              notes.md only. LayerNorm, RMSNorm and BatchNorm, with the
                          measured differences between them.
```

| Folder | Stub functions | Tests |
|---|---|---|
| 01_logreg | sigmoid, bce_loss, loss_and_grad, LogisticRegression | 9 |
| 02_softmax | softmax, log_softmax, cross_entropy, cross_entropy_grad, info_nce | 13 |
| 03_metrics | precision, recall, roc_auc, recall_at_k, ndcg_at_k | 14 |
| 04_torch_loop | MLP, make_loader, train, evaluate | 6 |
| 05_attention | scaled_dot_product_attention, causal_mask, MultiHeadAttention | 6 |
| 06_kmeans | pairwise_sq_dists, kmeans_pp_init, update_centroids, kmeans | 4 |

## The three files in a drill folder

- **Stub** (e.g. `kmeans.py`): the docstrings are the contract. They give inputs, outputs, shapes and edge cases. Every body is `raise NotImplementedError`. The user fills in the bodies. Do not fill in a stub unless the user asks.
- **Test** (e.g. `test_kmeans.py`): pytest. It contains reference math, so the user opens it only after passing or after the time box ends.
- **notes.md**: the concept. It has a one-line definition, a small worked example, key points, and pitfalls. Consolidated notes also have the vector operations used and the user's fixed code.

## Commands

Always use the venv. The system Python 3.14 has no numpy or torch.

```
.venv/bin/python -m pytest 06_kmeans -q              # one drill
.venv/bin/python -m pytest 06_kmeans -q -k pairwise  # one function
.venv/bin/python -m pytest -q                        # everything
```

Until the user fills in a stub, all of its tests fail with NotImplementedError. That is the expected state.

## How the user works here

1. Read `notes.md`, then close it and start a timer.
2. Write the stub, run the tests, and ask Claude for a review.
3. Separately, the user often writes an algorithm from scratch in chat (k-means and KNN so far) and pastes it for review.

## Rules for Claude

**Reviewing code**
- Run the user's code before claiming a bug. Quote the exact error or the wrong output.
- After each review, add new mistakes to Part 2 of `numpy-reference.md`. It is grouped by type: control flow, indexing, data types, checks, parentheses, dictionary lookups and loop shape, shapes and reductions, API and spelling, numerical stability, PyTorch API and setup, Python basics, leftovers and names. Put each mistake in the group that fits, and add a new group when none does.
- Each entry says what was written, what happened, and the fix. Quote the real error message, and run the code to get it rather than recalling it. When a mistake repeats, note the repeat on the existing entry instead of adding a second one.
- Add any new NumPy operation to Part 1 with a small example. Run the example first.

**Teaching**
- Start with a small concrete example. State the general rule after it. Write one fact per sentence.
- A concept intro is a one-line definition plus about 5 bullets. Offer more depth instead of including it.
- When the user asks to be taught a technique, teach it directly, up to working code. Do not turn it into an exercise.
- Interview code must be the simplest readable vectorized form: plain broadcasting (`X[:, None, :] - C[None, :, :]`), boolean masks, and a loop over a small dimension such as k. Leave out optimization tricks unless asked.
- Write formulas in plain text or Unicode (‖x‖², σ, Σ). Do not use LaTeX.

**"Consolidate X"**
- Write or refresh `NN_x/notes.md` with these sections: definition, small example, key points, vector operations used, the user's fixed code, pitfalls.
- Create the folder `NN_x/` with the next number if it does not exist. Make it notes only unless the user asks for a stub.
- Add the folder to the README table. Add the user's mistakes to `numpy-reference.md`.

**Adding or changing a drill**
- Stub docstrings state inputs, outputs, shapes and edge cases. Bodies raise NotImplementedError.
- Test file names must be unique across folders. There are no `__init__.py` files, so pytest imports each test module by its bare name.
- Write a reference solution in the session scratchpad, never in this folder. The tests must all pass against it and all fail against the blank stub. For tests involving randomness or training, check that the threshold holds across several seeds.
- Update the README drill table and schedule.
- The user removed the two-tower, matrix factorization, FM/DeepFM, DIN and MMoE drills. Do not re-add recommendation-model drills unless asked.
