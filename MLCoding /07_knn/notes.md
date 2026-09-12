# K-nearest neighbors (KNN)

KNN classifies a new point by looking at the k training points closest to it.
The most common label among those k points is the prediction.

## Example

Training points [1, 0] and [1, 1] have label 0. Training points [5, 0] and [5, 1] have label 1.
The new point is [4, 3]. k = 3.

- The distances from [4, 3] to the four points are 4.24, 3.61, 3.16 and 2.24.
- Sorted from nearest to farthest, the point indices are 3, 2, 1, 0.
- The 3 nearest are points 3, 2 and 1. Their labels are 1, 1 and 0.
- Label 1 has 2 votes and label 0 has 1. The prediction is 1.

## Key points

- There is no training step. The model is the stored training data.
- Each prediction computes the distance to all n training points. That costs O(n·d) per query.
- Scale the features first. A feature with a large range decides every distance.
- A small k follows noise. A large k blurs the boundary between classes.
- The square root does not change which points are nearest. You can skip it.

## Vector operations used

- `X - sample[None, :]` subtracts the new point from every row of X at once.
- `(... ** 2).sum(axis=1)` gives one number per training point. `np.sqrt` of that is the Euclidean distance.
- `D.argsort()` gives the point indices from nearest to farthest.
- `[:k]` keeps the first k of those indices.
- `y[top_k_idx]` gives the labels of the k nearest points. y must be a numpy array.
- `np.unique(labels, return_counts=True)` gives each distinct label and how many times it appears. `vals[counts.argmax()]` is the majority label.

## Code

```python
def KNN(X, y, k, sample):
    # X.shape: (n, dim)   y.shape: (n,)   sample.shape: (dim,)
    y = np.asarray(y)

    # step 1: Euclidean distance from the sample to every training point
    D = np.sqrt(((X - sample[None, :]) ** 2).sum(axis=1))    # (n,)

    # step 2: indices of the k nearest points
    top_k_idx = D.argsort()[:k]                               # (k,)

    # step 3: majority vote over their labels
    vals, counts = np.unique(y[top_k_idx], return_counts=True)
    return vals[counts.argmax()]
```

## Ties

With labels [1, 0], np.unique returns vals [0, 1] and counts [1, 1].
counts.argmax() returns the first maximum, position 0. The prediction is 0.
np.unique sorts the values, so the smallest label wins a tie.

## Pitfalls

- `np.sqrt((X - s) ** 2).sum(axis=1)` takes the square root before the sum. The square root of a square is the absolute value, so this is Manhattan distance. For the example it gives [6, 5, 4, 3] instead of [4.24, 3.61, 3.16, 2.24]. The sum belongs inside the sqrt.
- `D.argsort()[k]` is one element, the (k+1)-th nearest point. `D.argsort()[:k]` is the first k. With k = 2, the `[k]` version votes with only the third-nearest point and predicts 0 instead of 1.
- A Python list cannot be indexed by an array. `y[top_k_idx]` with a list y raises "TypeError: only integer scalar arrays can be converted to a scalar index".
- The indices from argsort are positions, not labels. Name the variable `top_k_idx`, not `top_k_labels`.
