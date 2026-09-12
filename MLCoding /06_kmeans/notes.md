# K-means

K-means groups points into k clusters.
It repeats two steps until nothing changes:

1. Assign: each point joins the cluster of its nearest centroid.
2. Update: each centroid moves to the mean of its points.

## Example

Points 1, 2, 3, 10, 11, 12. k = 2. The centroids start at 1 and 2.

- Assign: {1} and {2, 3, 10, 11, 12}.
- Update: the centroids move to 1 and 7.6.
- Assign: {1, 2, 3} and {10, 11, 12}.
- Update: the centroids move to 2 and 11.
- Assign: nothing changes. Stop.

## Key points

- Inertia is the sum of squared distances from each point to its centroid. K-means minimizes it.
- Neither step can raise inertia, so the algorithm always stops.
- It stops at a local minimum. The result depends on the starting centroids.
- k-means++ spreads the starting centroids out. Pick the first one uniformly from the data points. Pick each next one with probability proportional to D², its squared distance to the nearest centroid chosen so far.
- A centroid can end up with no points. Its mean is 0/0. Keep the old centroid.
- You choose k. K-means assumes round clusters. Scale the features first. Outliers pull the means.
- One iteration costs O(n·k·d).

## Vector operations used

Data for the examples:

```python
X = np.array([[0, 0], [0, 1], [5, 0], [5, 1]])   # 4 points, (4, 2)
C = np.array([[0, 0.5], [5, 0.5]])               # 2 centroids, (2, 2)
```

**Broadcasting with None.** None adds an axis of size 1. A size-1 axis stretches to match the other array.

```python
a = np.array([1, 2, 3])
b = np.array([10, 20])
a[:, None] - b[None, :]    # (3, 1) - (1, 2) -> (3, 2): every a[i] - b[j]
# [[ -9 -19]
#  [ -8 -18]
#  [ -7 -17]]
```

The same trick on points gives every point minus every centroid:
`X[:, None, :] - C[None, :, :]` has shape (4, 2, 2).

**Sum along an axis.** axis=0 adds down the columns. axis=1 adds across each row.

```python
A = np.array([[1, 2], [3, 4]])
np.sum(A, axis=0)    # [4 6]
np.sum(A, axis=1)    # [3 7]
```

Summing the squared differences over the last axis (axis=2) gives the (n, k) distance table:

```python
# [[ 0.25 25.25]
#  [ 0.25 25.25]
#  [25.25  0.25]
#  [25.25  0.25]]
```

**argmin along an axis.** It returns the position of the smallest value, one per row.
`D.argmin(axis=1)` gives `[0 0 1 1]`. Those are the labels.

**Boolean mask.** `labels == 0` gives `[True True False False]`.
`X[labels == 0]` keeps only the rows where the mask is True: `[[0, 0], [0, 1]]`.
`.mean(axis=0)` averages down the columns: `[0, 0.5]`. That is the new centroid.

## Code

```python
def kmeans(X, k, max_iters):
    # X.shape: (n, dim)

    # step 1: pick k random points as the starting centroids
    idx = np.random.choice(X.shape[0], size=k, replace=False)   # (k,)
    C = X[idx].astype(float)                                     # (k, dim)

    for _ in range(max_iters):
        # step 2: distance from every point to every centroid, then assign
        D = np.sum((X[:, None, :] - C[None, :, :]) ** 2, axis=2)  # (n, k)
        labels = D.argmin(axis=1)                                 # (n,)

        # step 3: each centroid moves to the mean of its cluster; an empty cluster keeps its old centroid
        new_C = C.copy()
        for j in range(k):
            if (labels == j).any():
                new_C[j] = X[labels == j].mean(axis=0)

        # step 4: stop when the centroids stop moving
        if np.allclose(new_C, C):
            break
        C = new_C

    return C, labels
```

The same code works in PyTorch. Change `axis=` to `dim=`.

The drill stub `kmeans.py` asks for the same logic in a different shape.
It splits the code into `pairwise_sq_dists`, `kmeans_pp_init`, `update_centroids` and `kmeans`.
Its `kmeans(X, k, n_iters, tol, seed)` starts from k-means++ instead of a random choice.
It returns `(centroids, labels, inertia)` instead of `(C, labels)`.

## Pitfalls

- Index arrays must be integers. `X[idx]` with a float idx raises IndexError. Put `.astype(float)` on the centroids, not on idx.
- If X holds integers, C and new_C are integer arrays too. Assigning a mean of [0, 0.5] stores [0, 0]. That is why C is converted to float.
- `labels == j` is a True/False array with one entry per point. `len(labels == j)` is always n, so it never detects an empty cluster. Use `(labels == j).any()`.
- The mean of zero rows is `[nan nan]`, with a "Mean of empty slice" warning. One NaN centroid breaks every later step.
- A random start can get stuck. On the 4 points above, starting both centroids on the same side (both at x = 0 or both at x = 5) ends with the clusters {(0,0), (5,0)} and {(0,1), (5,1)}. k-means++ avoids this.
- The `return` must sit after the loop, not inside it. Inside the loop, the function stops after the first update.
