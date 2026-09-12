# Sparse matrix multiplication and sparse dot product

Sparse means almost every entry is zero. Store only the non-zeros and touch only the non-zeros.

## Triplet representation

A matrix becomes a list of `(row, col, value)`, one per non-zero. This is also called COO format.
A vector becomes a list of `(index, value)`.

A 10,000 × 10,000 dense float64 matrix takes 800 MB. The same matrix with 25,000 non-zeros takes a few hundred KB as triplets.

## Sparse dot product

Only an index that is non-zero in **both** vectors contributes.

Example: A = [(1, 3), (8, 2)] and B = [(0, 3), (1, 3)].
Index 1 is the only one in both. The answer is 3 × 3 = 9.

```python
def sparse_dot(A, B):
    # A, B: lists of (index, value) for the non-zeros
    if len(A) > len(B):        # build the dict from the shorter vector
        A, B = B, A
    d_a = dict(A)
    return sum(d_a[i] * val for i, val in B if i in d_a)
```

Complexity: O(len(A) + len(B)).

**Follow-up: what if the indices are sorted?**

- Both sorted: walk them with two pointers and advance whichever index is smaller. O(len(A) + len(B)) time, no extra memory.
- One vector much shorter: binary search each of its indices in the longer one. O(s·log L), which wins when s is tiny.

## Sparse matrix multiplication

C[i][j] = Σₖ A[i][k]·B[k][j]. A term is non-zero only when A[i][k] and B[k][j] are both non-zero.
So pair each non-zero of A with the non-zeros in the matching **row** of B.

Example: A = [[1,0,0],[0,0,1],[1,1,0]], B = [[1,0,0],[0,0,1],[0,1,0]].

A as triplets: (0,0,1), (1,2,1), (2,0,1), (2,1,1).
B indexed by row: row 0 → {0: 1}, row 1 → {2: 1}, row 2 → {1: 1}.

- (0,0,1) meets B row 0 → column 0: C[0][0] += 1
- (1,2,1) meets B row 2 → column 1: C[1][1] += 1
- (2,0,1) meets B row 0 → column 0: C[2][0] += 1
- (2,1,1) meets B row 1 → column 2: C[2][2] += 1

C = [[1,0,0],[0,1,0],[1,0,1]].

```python
import collections

def sparse_matmul(A, B):
    # A, B: lists of (row, col, value) for the non-zeros
    b_rows = collections.defaultdict(dict)      # row k of B -> {col: value}
    for xb, yb, vb in B:
        b_rows[xb][yb] = vb

    d_c = collections.defaultdict(float)
    for xa, ya, va in A:                        # walk A's non-zeros
        for yb, vb in b_rows[ya].items():       # only B's non-zeros in row ya
            d_c[(xa, yb)] += va * vb

    return [(x, y, v) for (x, y), v in d_c.items() if v != 0]
```

The final filter drops entries where the terms cancelled to zero.

## Complexity

For A (m, d) and B (d, m):

- Dense multiplication is m²·d multiply-adds. The result has m² entries and each is a dot product of length d. With m = d = 10,000 that is 10¹².
- With density p, a term survives only when both factors are non-zero, which is p² of the terms. The useful work is p²·m²·d. With p = 0.025%: (2.5e-4)² × 10¹² = 62,500 multiply-adds.
- This algorithm does exactly that useful work: one step per (non-zero of A, non-zero in the matching row of B) pair. Building the index is O(nnz of B). Memory is O(nnz of A + nnz of B + nnz of C).

Measured: 10,000 × 10,000 with 25,000 non-zeros each ran in 0.024 s in pure Python and produced 62,289 non-zeros.

## Follow-ups

- **What real libraries use:** CSR (compressed sparse row) instead of triplets, with the same algorithm, known as Gustavson's algorithm. It replaces the hash map with a reusable dense accumulator array of length n, filled one row of C at a time. That is friendlier to the cache.
- **Output size:** C can have far more non-zeros than A and B. One dense row in A and one dense column in B already give a dense result.
- **Parallelism:** rows of A are independent, so the outer loop splits across threads.
- **Dense input:** if the input arrives as lists of lists, converting to triplets is O(n²), which then dominates the cost. Say so out loud.

## Pitfalls

- **Checking only the outer dict key.** `if ya in b_rows:` followed by `b_rows[ya][yb]` still raises KeyError, because row ya may have no entry in column yb. Driving the loop from A's non-zeros removes the problem: every lookup is over entries that exist.
- **Looping over output cells.** Looping over every (row of A, column of B) pair is dense work over the occupied rows and columns, and it gives the sparsity advantage back. At n = 1000 with 2500 non-zeros per matrix: 0.256 s and 847,320 stored entries, of which only 6,171 were non-zero. Driving the loop from A's non-zeros: 0.0019 s and 6,171 entries.
- **Storing explicit zeros.** Writing `d_c[(i, j)] = 0` before knowing whether anything lands there fills the result with zeros. A sparse result holds non-zeros only.
