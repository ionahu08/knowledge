# NumPy reference and my mistakes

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

The same code works on torch tensors. Rename `axis=` to `dim=`.
`None`, `**`, boolean masks, `argmin`, `argmax` and `argsort` work the same way.

# Part 2: My mistakes

## Control flow

**`return` inside the loop.** (k-means, first version)
The `return` was indented under `for _ in range(max_iters)`.
The function returned after the first update.
When the first iteration converged, it hit `break` and returned None.
Fix: put `return` after the loop.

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

**Integer centroids.** (k-means)
When X holds integers, `C = X[idx]` is an integer array, and so is `new_C = C.copy()`.
Assigning the mean [0, 0.5] stored [0, 0].
Fix: `C = X[idx].astype(float)`.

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

## Parentheses

**Square root before the sum.** (KNN)
`np.sqrt((X - s) ** 2).sum(axis=1)` takes the square root of each squared entry, then sums.
That is Manhattan distance: [6, 5, 4, 3] instead of the Euclidean [4.24, 3.61, 3.16, 2.24].
Fix: `np.sqrt(((X - s) ** 2).sum(axis=1))`.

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

**Overwriting a parameter.** (NDCG)
`y = np.sort(y)[::-1]` reused the parameter name for the ideal ordering.
np.sort returns a copy, so the caller's array is safe. But the original y is no longer reachable inside the function.

**Name that says labels but holds indices.** (KNN)
`top_k_labels = D.argsort()[:k]` holds positions. `top_k_idx` says what it is.

**Copy-paste left the wrong variable.** (NDCG rewrite)
`ideal_rel = rel[:k]` truncated the model's ordering instead of the ideal one.
iDCG would then equal DCG, so the function would return 1.0 for every input whenever k was given.

**Called a function by its old name.** (NDCG rewrite)
The function was renamed to `nDCG_at_k`, but the last line still called `NDCG(X, y)`, which raises NameError.
