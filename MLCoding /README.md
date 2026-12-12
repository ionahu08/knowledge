# ML coding drills

Folders 01 to 06 have notes, a stub file and a test file.
Folders 07 to 10 have notes only.
`11_transformer` has notes, a stub and tests, but its notes are only the architecture map and verified shapes. Its contract and trap list live in the build ladder at `../research/gpt-from-scratch/drills/00-BUILD-LADDER.md`, and the full curriculum in `../research/gpt-from-scratch/core/`.
`notes.md` explains the concept: a small example, the formulas and the pitfalls.
The docstrings in the stub are the contract: what each function takes, what it returns, and the edge cases it must handle.
`numpy-reference.md` lists every NumPy and PyTorch operation used so far, and every mistake found in code reviews.

## How to do a drill

1. Read `notes.md` in the drill's folder.
2. Start a timer for the drill's time box. Close the notes.
3. Open only the stub file. Don't read the test file until your code passes or the timer ends: the tests contain reference math.
4. Write the code without looking anything up.
5. Run the tests: `.venv/bin/python -m pytest 01_logreg -q`
6. When the tests pass, ask Claude to review your code. Passing tests don't mean the code is clean.

If you are stuck for more than 5 minutes, ask for a hint, not the solution.

## Drills

| # | Drill | Library | Time box | What it covers |
|---|---|---|---|---|
| 01 | Logistic regression | numpy | 20 min | stable sigmoid, BCE, the gradient, gradient descent, L2 |
| 02 | Softmax + cross-entropy + InfoNCE | numpy | 20 min | log-sum-exp, the cross-entropy gradient, InfoNCE with in-batch negatives |
| 03 | Classification and ranking metrics | numpy | 20 min | precision, recall, AUC with ties in O(n log n), Recall@k, NDCG@k |
| 04 | PyTorch training loop | torch | 20 min | Module, DataLoader, train vs eval mode, no_grad, sample-weighted loss |
| 05 | Attention | torch | 25 min | scaled dot-product, masks, splitting and merging heads, causal masking |
| 06 | K-means | numpy | 20 min | vectorized distances, k-means++, empty clusters |
| 07 | K-nearest neighbors | numpy | notes only | distance to every point, argsort, majority vote with np.unique |
| 08 | Sparse matmul and dot product | plain python | notes only | triplet representation, indexing B by row, two-pointer follow-up |
| 09 | Linear regression | torch | notes only | MSE vs RMSE, the gradient, the closed form, simplified and conventional PyTorch versions |
| 10 | MLP, multi-class | torch | notes only | cross_entropy on logits, long labels, BatchNorm and Dropout, train vs eval, the class-ordered split trap |
| 11 | Transformer D6: `Head` | torch | 15 min | one head of causal self-attention. Contract and traps live in the gpt-from-scratch build ladder |
| 12 | Normalization | torch | notes only | LayerNorm from scratch, which axis each norm reduces, train vs eval, gamma/beta, eps, RMSNorm |

## Schedule

- Day 1: drills 01-03.
- Day 2: drills 04-06.
- Day 3: redo, from a blank stub and under the time box, every drill that went over time.

Next practice: drill 01 logistic regression, in two passes. PyTorch first, then numpy with the gradient derived by hand, then a cross-check of the two gradients. The steps are in `01_logreg/notes.md`.

Run every test at once: `.venv/bin/python -m pytest -q`
