# NumPy and PyTorch reference, and my mistakes

Part 1 lists the NumPy operations used so far, each with a small example.
Part 2 lists every mistake found in my code reviews, for review before the interview.

Most examples use these arrays:

```python
X = np.array([[0, 0], [0, 1], [5, 0], [5, 1]])   # 4 points, shape (4, 2)
A = np.array([[1, 2], [3, 4]])
```

# Part 1: Operations

## Creating and copying arrays

| Operation | What it does | Example |
|---|---|---|
| `np.array(list)` | Makes an array from a Python list. | `np.array([0, 0, 1])` |
| `np.array(list, dtype=float)` | Makes a float array. | `np.array([[1, 0]], dtype=float)` |
| `x.astype(float)` | Returns a float copy. | `X.astype(float)[1]` is `[0. 1.]` |
| `np.zeros(shape)` | An array of zeros with the given shape. | `np.zeros((2, 3))` is 2 rows of 3 zeros |
| `np.asarray(x)` | Turns a list into an array. Leaves an array unchanged. | `np.asarray([0, 0, 1])` |
| `x.copy()` | An independent copy. | See below |
| `np.arange(n)` | The integers 0 to n-1. | `np.arange(4)` is `[0 1 2 3]` |

Without `.copy()`, two names point to the same array:

```python
p = np.array([1, 2]); q = p;        q[0] = 9   # p is now [9 2]
p = np.array([1, 2]); q = p.copy(); q[0] = 9   # p is still [1 2]
```

## Shapes, new axes and broadcasting

| Operation | What it does | Example |
|---|---|---|
| `x.shape` | The size of each axis. | `X.shape` is `(4, 2)` |
| `a[:, None]` | Adds an axis of size 1 at the end: a column. | `np.array([1, 2, 3])[:, None]` has shape `(3, 1)` |
| `b[None, :]` | Adds an axis of size 1 at the front: a row. | `np.array([10, 20])[None, :]` has shape `(1, 2)` |
| `X[:, None, :]` | Adds an axis in the middle. | shape `(4, 1, 2)` |

Broadcasting: when two arrays meet in an operation, numpy compares their shapes axis by axis.
On each axis the sizes must be equal, or one of them must be 1. A size-1 axis stretches to match.

```python
a = np.array([1, 2, 3])
b = np.array([10, 20])
a[:, None] - b[None, :]      # (3, 1) - (1, 2) -> (3, 2): every a[i] - b[j]
# [[ -9 -19]
#  [ -8 -18]
#  [ -7 -17]]
```

`X[:, None, :] - C[None, :, :]` uses the same rule: (n, 1, d) - (1, k, d) -> (n, k, d), every point minus every centroid.

## Indexing

| Operation | What it does | Example |
|---|---|---|
| `X[[1, 2]]` | Picks rows by an array of integer indices. | `[[0, 1], [5, 0]]` |
| `y[order]` | Reorders y by an array of positions. | with `order = [3 1 0 2]`, `y = [0 1 0 1]` gives `[1 1 0 0]` |
| `D[:, 0]` | All rows, column 0. | one value per row |
| `s[2]` | One element. | `np.array([30, 10, 20])[2]` is `20` |
| `s[:2]` | The first 2 elements. | `np.array([30, 10, 20])[:2]` is `[30 10]` |
| `labels == 0` | A True/False array, one entry per element. | `[True True False False]` for labels `[0 0 1 1]` |
| `X[labels == 0]` | Keeps the rows where the mask is True. | `[[0, 0], [0, 1]]` |

Index arrays must hold integers or booleans. A float index array raises IndexError.
A Python list cannot be indexed by an array. Convert it with `np.asarray` first.

## Element-wise math

These work entry by entry and keep the shape.

| Operation | Example |
|---|---|
| `X - c` | subtracts c from every row |
| `x ** 2` | squares every entry |
| `np.sqrt(x)` | `np.sqrt(np.array([9.0, 16.0]))` is `[3. 4.]` |
| `np.log2(x)` | `np.log2(np.array([1.0, 2.0, 4.0]))` is `[0. 1. 2.]` |

## Reductions along an axis

axis=0 goes down the columns. axis=1 goes across each row. The axis you name disappears from the shape.

| Operation | Result for A = [[1, 2], [3, 4]] |
|---|---|
| `A.sum(axis=0)` | `[4 6]` |
| `A.sum(axis=1)` | `[3 7]` |
| `A.mean(axis=0)` | `[2. 3.]` |
| `A.mean(axis=1)` | `[1.5 3.5]` |

For a (n, k, d) array, `.sum(axis=2)` adds over the last axis and leaves (n, k).

## Positions of values

These return positions (indices), not the values themselves.

| Operation | Result for v = [3.0, 1.0, 2.0] |
|---|---|
| `v.argmin()` | `1`, the position of the smallest value |
| `v.argmax()` | `0`, the position of the largest value |
| `v.argsort()` | `[1 2 0]`, positions from smallest to largest |
| `v.argsort()[:2]` | `[1 2]`, positions of the 2 smallest |

With a 2-D array, `D.argmin(axis=1)` gives one position per row.
For the k-means distance table, `D.argmin(axis=1)` is `[0 0 1 1]`: the nearest centroid of each point.
argmax returns the first position when there is a tie.

Sorting the values themselves:

| Operation | Result for y = [0, 1, 0, 1] |
|---|---|
| `np.sort(y)` | `[0 0 1 1]`, ascending |
| `np.sort(y)[::-1]` | `[1 1 0 0]`, descending |

`[::-1]` reverses an array. Applied to `argsort()`, it also reverses the order of tied entries.
For `t = [5.0, 5.0, 5.0]`, `t.argsort()[::-1]` is `[2 1 0]`, while `(-t).argsort(kind="stable")` is `[0 1 2]` and keeps ties in their original order.

`np.argpartition(-s, k)[:k]` finds the k largest values without sorting the rest. It is O(n) instead of O(n log n).
The k positions come back unordered, so sort those k if the order matters.
For `s = [0.2, 0.9, 0.5, 0.7, 0.1]` and k = 2 it gives `[1 3]`.

## Counting and checks

| Operation | What it does | Example |
|---|---|---|
| `np.unique(x, return_counts=True)` | The distinct values, sorted, and how often each appears. | `np.unique([1, 0, 1], return_counts=True)` is `([0, 1], [1, 2])` |
| `vals[counts.argmax()]` | The most common value. | `1` for the example above |
| `mask.any()` | True if at least one entry is True. | `(labels == 2).any()` is `False` |
| `mask.sum()` | Counts the True entries. | `((y == 2) & (pred == 2)).sum()` is `1` |
| `np.allclose(a, b)` | True if all entries are equal up to a tiny tolerance. | `np.allclose([1.0, 2.0], [1.0, 2.0000001])` is `True` |

## Random

| Operation | What it does |
|---|---|
| `np.random.choice(n, size=k, replace=False)` | k different integers from 0 to n-1. `replace=False` means no repeats. |

## PyTorch

The same code works on torch tensors. `None`, `**`, boolean masks, `argmin`, `argmax` and `argsort` all behave the same way.

**`dim` or `axis`.** Torch's own word is `dim`, and numpy's is `axis`. Tensor *methods* accept either, as a numpy convenience:

```python
t = torch.tensor([[1.0, 5.0], [7.0, 2.0]])
t.argmax(dim=1)     # [1, 0]
t.argmax(axis=1)    # [1, 0]   same result
t.sum(axis=0)       # [8.0, 7.0]
```

Functions in `torch.nn.functional` do not:

```python
F.softmax(t, axis=1)    # TypeError: softmax() got an unexpected keyword argument 'axis'
F.softmax(t, dim=1)     # correct
```

So `axis` works until it suddenly doesn't. Write `dim` everywhere in torch and the question never arises.

**dtype conversions.** All seven checked:

| Method | Result dtype | Note |
|---|---|---|
| `.float()` | torch.float32 | not float64, unlike Python's float |
| `.double()` | torch.float64 | |
| `.half()` | torch.float16 | |
| `.int()` | torch.int32 | |
| `.long()` | torch.int64 | class indices and labels for cross_entropy |
| `.short()` | torch.int16 | |
| `.bool()` | torch.bool | |

The two that matter in practice: `.float()` for features and for BCE targets, `.long()` for class labels and index tensors.

# Part 2: My mistakes

## Control flow

**`return` inside the loop.** (k-means, first version)
The `return` was indented under `for _ in range(max_iters)`.
The function returned after the first update.
When the first iteration converged, it hit `break` and returned None.
Fix: put `return` after the loop.

**The function never returns its result.** (logistic regression, PyTorch)
`logistic_regression` trained w and b, printed the loss every 100 epochs, and ended without a `return`.
The caller gets None, and the trained weights are thrown away.
Printing progress is not the same as returning the model. This is the second time a trained result failed to leave the function.
It came up again in the DataLoader version: `train` has to end with `return model`, or the caller has nothing to evaluate.
Check for it the moment a function is called `train`: the last line should hand back what was trained.

**zero_grad between backward and step.** (logistic regression, DataLoader version)
Written: `loss.backward()`, then `optimizer.zero_grad()`, then `optimizer.step()`.
The gradients are erased in the moment between computing them and using them, so the model never trains.
`zero_grad()` defaults to `set_to_none=True`, which sets `.grad` to None rather than to zeros, and `step()` skips any parameter whose grad is None. The weights came out bit-for-bit identical to their initial values.
Measured on the same data and seed: this order gives 0.09 accuracy, which is exactly what the untrained model scores. The correct order gives 0.95.
Fix: `optimizer.zero_grad()`, then `loss.backward()`, then `optimizer.step()`. Zero first, compute, step.

**Accumulator never reset per epoch.** (logistic regression, DataLoader version)
`total_loss = 0.0` sat outside the epoch loop, so it summed every epoch's loss, while `avg_loss` divided by one epoch's sample count.
The printed loss then climbs instead of falling: 1.14, 12.54, 23.93, 35.33 at epochs 0, 10, 20, 30.
Fix: reset `total_loss = 0.0` at the top of each epoch.

The two variables have different jobs, and mixing them up is what caused it:

| Variable | What it is | Lives for |
|---|---|---|
| `loss` | the mean loss of one batch, a tensor with a graph attached | one batch |
| `loss.item()` | that same number as a plain float, no graph | one batch |
| `total_loss` | the running sum over an epoch, weighted by batch size | one epoch, reset at its top |

`total_loss += loss.item() * len(xb)` then `total_loss / len(dataset)` gives the true per-sample average.
Adding `loss` itself instead of `loss.item()` would keep every batch's graph alive for the whole epoch.

## Indexing

**`.astype(float)` on the index array.** (k-means)
`idx = np.random.choice(...).astype(float)` then `X[idx]`.
Result: "IndexError: arrays used as indices must be of integer (or boolean) type".
Fix: convert the centroids, not the indices. `C = X[idx].astype(float)`.

**`[k]` instead of `[:k]`.** (KNN)
`D.argsort()[k]` is one element, the (k+1)-th nearest point.
With k = 2, the vote used only the third-nearest point and predicted 0 instead of 1.
Fix: `D.argsort()[:k]`.

**Indexing a Python list with an array.** (KNN)
`y` was a list. `y[top_k_idx]` raised "TypeError: only integer scalar arrays can be converted to a scalar index".
Fix: `y = np.asarray(y)` at the top of the function.

## Data types

**Integer labels as int32.** (MLP)
Written: `self.y = y.int()` in the Dataset, then `F.cross_entropy(logits, yb)`.
Raises "RuntimeError: expected target dtype to be Long or Byte, but got Int".
`.int()` is int32. Class indices must be int64.
Fix: `self.y = y.long()`. Note the contrast with binary classification, where `BCEWithLogitsLoss` wants float targets. Cross-entropy wants long, BCE wants float.

**Integer centroids.** (k-means)
When X holds integers, `C = X[idx]` is an integer array, and so is `new_C = C.copy()`.
Assigning the mean [0, 0.5] stored [0, 0].
Fix: `C = X[idx].astype(float)`.

## Data splitting and labels

**train and val sizes swapped.** (MLP)
Written: `n_train = int(len(X) * val_ratio)` then `n_val = len(X) - n_train`.
`val_ratio` is the fraction for validation, so that line names the validation size `n_train`.
With 600 samples and val_ratio 0.2 it trains on 120 and validates on 480.
Fix: `n_val = int(len(X) * val_ratio)` and `n_train = len(X) - n_val`.

**Slicing a dataset that is ordered by class.** (MLP)
Written: `X_train = X[:n_train]`, with X built by concatenating one block per class.
The first slice then holds one class only. Measured: `y[:120]` contains label 0 and nothing else, so the model never sees classes 1 or 2 during training.
Fix: shuffle before slicing, with `torch.randperm(len(X))`, or use `random_split`, which samples indices at random.

It survived the next revision, which is the instructive part. The split arithmetic got fixed to `int(len(X) * (1 - val_ratio))`, giving a correct 480/120, and the shuffle was still missing:

| | class 0 | class 1 | class 2 |
|---|---|---|---|
| training slice | 200 | 200 | 80 |
| validation slice | 0 | 0 | 120 |

Validation was 100% class 2, so validation accuracy only answered "does it recognise class 2". It read 0.95 to 1.00 and the curve looked healthy the whole way.
Fixing the split sizes and fixing the split *composition* are two separate repairs. Print the class counts of both sides before training.

**Labels that do not cover the classes.** (MLP)
Written: the third block of labels as `torch.zeros(200) + torch.tensor(1)`, which is 200 ones.
The three blobs are then labelled 0, 1, 1. Measured: the distinct labels are [0, 1], while the model is built with `dim_k=3`.
The third output never has a correct answer to learn, and accuracy is capped.
Fix: `torch.full((200,), 2)`, and check `sorted(set(y.tolist()))` before training.

## Checks

**`len(mask)` to test for an empty cluster.** (k-means)
`labels == j` has one entry per point, so `len(labels == j)` is always n. It never detected an empty cluster.
The mean of zero rows is [nan nan], and a NaN centroid breaks every later step.
Fix: `if (labels == j).any():`.

**Summing values instead of counting them.** (precision/recall)
Written: `TP = np.sum(y[y == i & pred == i])`.
`np.sum(y[mask])` adds up the label values of the selected entries. Every selected label equals i, so the result is i times the count.
With y = [2, 2, 0], pred = [2, 0, 0] and i = 2: the count is 1 but the value-sum is 2. For class 0 the value-sum is always 0.
Fix: count the mask itself. `mask.sum()`, or `np.sum((y == i) & (pred == i))`.

**No guard when the denominator can be 0.** (NDCG)
`return DCG / iDCG` returns `nan` when every relevance is 0, with "invalid value encountered in scalar divide".
Fix: return 0.0 when iDCG is 0. The same guard applies to precision and recall.

It came up a third time in the validation split: `val_loss = val_total / n_val` raises `ZeroDivisionError: float division by zero` when `val_ratio=0`.
Three different denominators now: TP + FP in precision, iDCG in NDCG, n_val in the validation loop.
The habit to build: whenever a denominator is computed from the data rather than fixed, decide what the answer is when it is zero, before writing the division.

## Parentheses

**Square root before the sum.** (KNN)
`np.sqrt((X - s) ** 2).sum(axis=1)` takes the square root of each squared entry, then sums.
That is Manhattan distance: [6, 5, 4, 3] instead of the Euclidean [4.24, 3.61, 3.16, 2.24].
Fix: `np.sqrt(((X - s) ** 2).sum(axis=1))`.

It happened again in linear regression, this time in the metric line:
`rmse = torch.sqrt((pred - y) ** 2).mean()` takes the root of each squared error first, so it is the mean of absolute errors.
For pred = [1, 2, 3] and y = [1.5, 1, 5] it gives 1.1667, which is exactly the MAE. The true RMSE is 1.3229.
Fix: `torch.sqrt(((pred - y) ** 2).mean())`. The aggregation goes inside the root.
The rule for both cases: sqrt is the last operation, never the first.

**`&` binds tighter than `==`.** (precision/recall)
Written: `TP = np.sum(y[y == i & pred == i])`.
Python parses `y == i & pred == i` as `y == (i & pred) == i`, which is a chained comparison.
With i = 2 and pred = [2, 0, 0], `i & pred` is [2 0 0], and the chain raises "ValueError: The truth value of an array with more than one element is ambiguous."
Fix: parenthesize each comparison. `(y == i) & (pred == i)`.
Always wrap each comparison in its own parentheses before combining masks with `&` or `|`.

## Dictionary lookups and loop shape

**Indexing a dict without checking the inner key.** (sparse matmul)
`if ya in d_b_row2col:` was followed by `d_b_row2col[ya][yb]`.
The outer key exists, but the inner one may not. `A = [(0,0,1), (0,1,1)]` with `B = [(0,0,1), (1,1,1)]` raised "KeyError: 0".
Fix: drive the loop from A's non-zeros, so the inner key always exists.

**Looping over output cells instead of over non-zeros.** (sparse matmul)
The loop ran over every (row of A, column of B) pair. That is dense work over the occupied rows and columns, which gives the sparsity advantage back.
At n = 1000 with 2500 non-zeros per matrix: 0.256 s and 847,320 stored entries, of which 6,171 were non-zero. Driving the loop from A's non-zeros: 0.0019 s and 6,171 entries.
847,320 is exactly rows(A) × cols(B) = 921 × 920.

**Storing explicit zeros.** (sparse matmul)
`d_c[(xa, yb)] = 0` created an entry for every pair before knowing whether anything would land there. A sparse result holds only non-zeros.

**Building an index dict that indexing already gives you.** (NDCG)
One Python loop built `idx2pos`, mapping item index to rank position. A second loop then looked up every item in it.
`y[order]`, with `order = X.argsort()[::-1]`, is already the relevance in ranked order. The dict and both loops disappear.

## Shapes and reductions

**argmax where argsort was needed.** (NDCG rewrite)
`order = X.argmax()` returns one index, the position of the single largest score. `y[order]` is then one number, not the relevance list in ranked order.
For X = [0.1, 2.5, -2.1, 4]: `X.argmax()` is `3`, while `X.argsort()[::-1]` is `[3 1 0 2]`.

**Forgot the reduction.** (NDCG rewrite)
`DCG = rel * discount` is an array with one term per position. DCG is the sum of those terms.
Fix: `(rel * discount).sum()`.

**Comparing a batch against the whole dataset.** (MLP)
Written inside the validation loop: `predict_right += (pred == y).sum().item()`, where `y` is the full label tensor and `pred` covers one batch.
Raises "RuntimeError: The size of tensor a (32) must match the size of tensor b (600) at non-singleton dimension 0".
Inside a loader loop the labels for the current batch are `yb`, not `y`. The outer name is still in scope, which is why this is easy to write and easy to miss.

**Put the +2 inside arange.** (NDCG rewrite)
`np.arange(len(rel) + 2)` gives `[0 1 2 3 4 5]` for 4 items: wrong length, and it starts at 0.
`np.arange(len(rel)) + 2` gives `[2 3 4 5]`, which is what the log2 discount needs.

## API and spelling

**np.arrange.** (NDCG rewrite)
"AttributeError: module 'numpy' has no attribute 'arrange'". The name is `np.arange`, with one r.

**Calling a math function as a method.** (NDCG rewrite)
`np.arange(3).log2()` raises "AttributeError: 'numpy.ndarray' object has no attribute 'log2'".
`np.log2(x)`, `np.sqrt(x)` and `np.exp(x)` are functions that take the array.
`.sum()`, `.mean()`, `.argsort()`, `.copy()` and `.argmax()` are methods on the array.

**Misspelled keyword argument.** (MLP)
`prob.argmax(aixs=1)` raises "TypeError: argmax() got an unexpected keyword argument 'aixs'".
A misspelled keyword is not silently ignored, which is the good news. Read the word in the error, not the line number.

**Class name spelled two ways.** (MLP)
Defined as `MyDataset`, called as `Mydataset(X_train, y_train)`. Python raises NameError for the version that was never defined.
Capitalisation inside a name is part of the name.

## Numerical stability

**log(sigmoid(z)) saturates.** (logistic regression, PyTorch)
Written: `loss = -(y * torch.log(p) + (1-y) * torch.log(1-p)).mean()` with `p = torch.sigmoid(z)`.
Once a probability reaches 0 or 1 in float, its log is -inf and the loss becomes nan.
`torch.log(torch.sigmoid(-100.0))` is `-inf`, while `binary_cross_entropy_with_logits(-100.0, 1.0)` is `100.0`.

This was measured, not assumed. Same data, same init, same learning rate, only the loss differs:

| lr | manual log loss | logits loss |
|---|---|---|
| 0.5 | nan at epoch 208, ‖w‖ = 5.5 | never nan, reaches ‖w‖ = 27.3, loss 0.017 |
| 0.1 | nan at epoch 1044, ‖w‖ = 5.5 | never nan, reaches ‖w‖ = 16.0, loss 0.035 |
| 0.05 | nan at epoch 2089, ‖w‖ = 5.5 | never nan, reaches ‖w‖ = 17.2, loss 0.032 |

The break happens at the same ‖w‖ = 5.5 for every learning rate. That is saturation, not a learning rate that is too large.
Fix: `F.binary_cross_entropy_with_logits(z, y)`, and do not apply the sigmoid first.

**Training on sqrt(mse) instead of mse.** (linear regression)
Written: `loss = torch.sqrt(F.mse_loss(pred, yb))`.
Two problems, and one thing that is not a problem:

- At exactly zero error the gradient is `nan`, because d(sqrt(u))/du is 1/(2 sqrt(u)). Measured: errors of 1.0, 0.01 and 1e-4 all give a gradient of 1.0, and error 0.0 gives nan. It is a cliff at one point, not a gradual blow-up.
- A weighted average of per-batch RMSE is not the dataset RMSE, because the root is not linear. For errors [1, 1, 1, 5] split into two batches: the batch RMSEs are 1.0 and 3.6056, averaging to 2.3028, while the true RMSE is 2.6458. So `total_loss / len(dataset)` reports a number that is not the epoch RMSE.
- It does still converge. Measured on a 3-feature target with noise std 0.1, both losses reach RMSE 0.1067 with the same weights. sqrt(mse) got there faster at a fixed learning rate: 0.1067 at 300 epochs where mse needed 2000. The reason is the gradient scale. MSE's gradient norm shrinks with the error (4.60, then 0.4477, then 0.0350), while sqrt(mse) holds it near 1 (1.0053, 0.9055, 0.1618), so it behaves like a normalized gradient. Weight decay was not the cause: with weight_decay=0 the mse result barely moves.

Convention: train on MSE, report RMSE. Say the convergence-speed point out loud if asked, rather than claiming sqrt(mse) is wrong.

## nn.Module boilerplate

Three slips that all live in the first two lines of a class. They are worth drilling together, because in an interview they cost minutes of confused debugging.

**Leaving out the base class.** (MLP)
`class MyMLP:` instead of `class MyMLP(nn.Module)`, or `class MyDataset:` instead of `class MyDataset(Dataset)`.
Nothing complains at definition time. The failures arrive later and look unrelated:

| What you do | What you get |
|---|---|
| `model(x)` | `TypeError: 'MyMLP' object is not callable` (no `__call__`, so `forward` is never reached) |
| `AdamW(model.parameters(), ...)` | `AttributeError: 'MyMLP' object has no attribute 'parameters'` |
| `model.train()` / `model.eval()` / `model.state_dict()` | all missing |

Everything a Module gives you comes from that base class: parameter registration, the call hook that runs `forward`, mode switching, and saving.

**Leaving out `super().__init__()`.** (MLP)
Raises "AttributeError: cannot assign module before Module.__init__() call" on the first `self.linear = nn.Linear(...)`.
Module keeps its submodules and parameters in internal dicts that `Module.__init__` creates. Assigning before that has nowhere to go.
It is the first line of every `__init__`, before any layer is assigned.

**Lower-case layer names.** (MLP)
`nn.linear`, `nn.dropout` and `nn.batchnorm1d` do not exist. The classes are `nn.Linear`, `nn.Dropout` and `nn.BatchNorm1d`.
Layer classes are capitalised because they are classes. The functional forms in `torch.nn.functional` are lower case because they are functions: `F.relu`, `F.softmax`, `F.cross_entropy`.
That split is the rule to remember: `nn.Something` is a class you construct in `__init__`, `F.something` is a function you call in `forward`.

## PyTorch API and setup

**Forgetting to switch modes.** (recurring)
Three different switches, easy to blur together:

| Call | What it changes | What it does not do |
|---|---|---|
| `model.train()` | dropout drops, batchnorm uses batch statistics | does not enable gradients, they are always on |
| `model.eval()` | dropout off, batchnorm uses running averages | does not turn gradients off |
| `torch.no_grad()` | autograd stops recording, no graph is built | does not turn dropout off |

Evaluation needs both `model.eval()` and `torch.no_grad()`.
After evaluating inside a training loop, call `model.train()` again before the next epoch, or dropout stays off for the rest of training.

**Optimizer name, and weight_decay passed positionally.**
`torch.optim.ADAMw(...)` raises "AttributeError: module 'torch.optim' has no attribute 'ADAMw'". The class is `AdamW`, capital A and capital W.
The third positional parameter is `betas`, not `weight_decay`. So `torch.optim.AdamW(m.parameters(), 1e-3, 0.01)` raises "TypeError: 'float' object is not subscriptable", because 0.01 is being read as the betas pair.
Always pass it by keyword: `torch.optim.AdamW(m.parameters(), lr=1e-3, weight_decay=0.01)` gives lr 0.001, weight_decay 0.01, betas (0.9, 0.999).

**Softmax before cross_entropy.** (MLP)
Written: `forward` ended with `F.softmax(self.linear3(x))`, and the loop called `F.cross_entropy(prob, yb)`.
`cross_entropy` applies log_softmax itself, so this softmaxes twice. The second pass flattens the distribution toward uniform: probabilities [0.9, 0.05, 0.05] become [0.543, 0.229, 0.229].
Measured on the same example: the loss is 0.0949 from logits and 0.6113 from probabilities. The model still trains, just against a blunted signal.
Fix: return the raw logits from `forward`. Apply softmax only when you want probabilities to look at.

**Softmax without `dim`.** (MLP)
`F.softmax(x)` warns "Implicit dimension choice for softmax has been deprecated. Change the call to include dim=".
`torch.softmax(x)` is stricter and raises "TypeError: softmax() missing 1 required positional arguments: 'dim'".
Fix: always pass `dim=1` for a (batch, classes) tensor, or `dim=-1`.

**Shuffling the validation loader.** (MLP)
`DataLoader(val_set, batch_size=32, shuffle=True)` does not change the mean loss, but it makes per-batch output non-reproducible and buys nothing.
Fix: `shuffle=False` for validation and test loaders. Shuffle only the training loader.

**BatchNorm1d with a batch of one.** (MLP)
In training mode a batch of one row raises "ValueError: Expected more than 1 value per channel when training, got input size torch.Size([1, 4])".
It bites when the dataset size leaves a remainder of 1 in the last batch.
Fix: `DataLoader(..., drop_last=True)` for training, or pick a batch size that avoids a remainder of 1.

**random_split without a generator.** (logistic regression with validation)
`random_split(dataset, [n_train, n_val])` draws from the global RNG rather than from its own generator.
So it reproduces only while nothing else in the program consumes randomness first. Calling it three times in a row gave validation indices starting [5, 9, 14, ...], then [13, 21, 26, ...], then [1, 3, 6, ...], because each call advanced the global state. Under a fixed `torch.manual_seed(0)` at the top, the same run does reproduce.
That is the trap: it looks reproducible until you add a line above it that draws a random number, and then last week's validation score is no longer comparable.
Fix: `random_split(dataset, [n_train, n_val], generator=torch.Generator().manual_seed(0))`. Two runs with that generator gave identical indices.

**Import paths.**
`from torch.utils import Dataset` raises "ImportError: cannot import name 'Dataset' from 'torch.utils'". The correct line is `from torch.utils.data import Dataset, DataLoader`.
`import torch.functional as F` does **not** fail, because that module really exists. It simply has no loss functions, so the error surfaces later and somewhere else: "AttributeError: module 'torch.functional' has no attribute 'binary_cross_entropy_with_logits'". The correct line is `import torch.nn.functional as F`.
The second one is the more dangerous of the two, because the import line itself looks fine.

## Python basics

**`self` in a function that is not a method.**
`def train(self, X, y):` at module level still runs. Python does not treat the name `self` as special. It is just the first parameter.
Calling `train(X, y)` then binds X to `self` and y to `X`, leaving the third parameter with no value, which raises a missing-argument TypeError.
If the argument counts happen to line up, it runs instead with every argument shifted by one, which is worse.
`self` belongs only to functions defined inside a class.

## Leftovers and names

**Debug line left in.** (k-means, then precision_recall)
`idx = [1, 2]` stayed after the random choice and overrode it.
It happened again in `precision_recall`: a `print(i, TP, FN)` inside the class loop.
Delete debug lines before showing the code. This one has come up twice.

**Dead variable.** (precision_recall)
`TN` was computed in every loop pass and never used.

**Comment that disagreed with the code.** (k-means, first version)
The comment said an empty cluster is re-initialized from a random point. The code kept the old centroid.
It happened again in NDCG: the comment said `DCG@k`, but the function has no k parameter and never truncates to the top k.
And a third time in the DataLoader version of logistic regression: `model.train()  # turn on batchnorm` on a model with no batchnorm, and `prob = torch.sigmoid(z)  # shape: (n, 1)` where the shape is `(n,)` because forward already squeezed it.
`model.train()` switches the module into training mode, which is what dropout and batchnorm read. It does not enable anything on a model that has neither.
A fourth time in linear regression: the same `# turn on batchnorm` comment was carried over into the new file. Comments get copied with the code, so they need re-reading whenever the code is reused.

**Overwriting a parameter.** (NDCG)
`y = np.sort(y)[::-1]` reused the parameter name for the ideal ordering.
np.sort returns a copy, so the caller's array is safe. But the original y is no longer reachable inside the function.

**Counter used before it exists.** (MLP)
`predict_right += (pred == yb).sum().item()` with no `predict_right = 0` beforehand raises "NameError: name 'predict_right' is not defined".
Every accumulator needs a starting value, and it belongs at the top of the loop whose results it collects. Same family as the `total_loss` reset.
The next version initialised it correctly and then never printed it. A counter that is summed and discarded is dead code; either report `predict_right / n_val` as validation accuracy, or delete it.

**`.float()` on a Python float.** (MLP)
`(train_loss / n_train).float()` raises "AttributeError: 'float' object has no attribute 'float'".
`train_loss` became a plain Python number the moment `.item()` was added to it. Tensor methods are gone at that point, and none are needed.

**Printing the raw sum instead of the average.** (MLP)
`avg_train_loss` was computed and then the f-string printed `train_loss`, the running total.
The printed training loss then looks huge next to the validation loss, which was printed correctly as an average.

**Name that says labels but holds indices.** (KNN)
`top_k_labels = D.argsort()[:k]` holds positions. `top_k_idx` says what it is.

**Copy-paste left the wrong variable.** (NDCG rewrite)
`ideal_rel = rel[:k]` truncated the model's ordering instead of the ideal one.
iDCG would then equal DCG, so the function would return 1.0 for every input whenever k was given.

**Called a function by its old name.** (NDCG rewrite)
The function was renamed to `nDCG_at_k`, but the last line still called `NDCG(X, y)`, which raises NameError.

**Assigning a seed call to a variable.** (logistic regression, PyTorch)
`X = torch.manual_seed(52)` puts a Generator object in X, which the next line overwrites.
It does no harm, but `torch.manual_seed(52)` belongs on its own line.

**A class that shadows the name it inherits from.** (logistic regression, DataLoader version)
`class Dataset(Dataset)` inherits from torch's `Dataset` and then takes over the name.
It runs, because the base class is resolved before the name is rebound. But every later mention of `Dataset` means the new class, and a reader cannot tell which one is meant.
Fix: give it its own name, such as `PointsDataset`.
