# Classification and ranking metrics

Precision, recall and AUC judge a classifier's outputs.
Recall@k and NDCG@k judge a top-k list of recommendations.

## Precision and recall

Five samples. True labels [1, 1, 0, 0, 1]. Predictions [1, 0, 1, 1, 1].

- TP (true positive): predicted 1, actually 1. There are 2.
- FP (false positive): predicted 1, actually 0. There are 2.
- FN (false negative): predicted 0, actually 1. There is 1.

Precision = TP / (TP + FP) = 2/4 = 0.5. Of what we flagged, half was right.
Recall = TP / (TP + FN) = 2/3 = 0.67. Of the real positives, we found two thirds.
When a denominator is 0, return 0.

Predictions usually come from thresholding a score.
Raising the threshold usually raises precision and lowers recall.

## AUC (Area Under the ROC Curve)

Labels [1, 0, 1, 0], scores [0.9, 0.8, 0.3, 0.1].
List every (positive, negative) pair and check if the positive scores higher:

- 0.9 vs 0.8: win.
- 0.9 vs 0.1: win.
- 0.3 vs 0.8: loss.
- 0.3 vs 0.1: win.

AUC = 3/4 = 0.75.
In general, AUC is the probability that a random positive scores above a random negative. A tie counts as 1/2.
1.0 is a perfect ordering. 0.5 is random.
AUC only looks at the order of the scores. It ignores the threshold and whether the probabilities are calibrated.

Checking every pair is O(n²). The rank formula is O(n log n):

1. Sort all scores ascending and give them ranks 1..n. Tied scores all get the average of their ranks.
2. A positive at rank r has r - 1 samples below it. Some of those are other positives.
3. AUC = (sum of positive ranks - n₊(n₊ + 1)/2) / (n₊ · n₋). n₊ and n₋ are the numbers of positives and negatives.

For the example, the ascending ranks are 0.1→1, 0.3→2, 0.8→3, 0.9→4.
The positives have ranks 4 and 2, so the sum is 6.
(6 - 3) / (2 · 2) = 0.75.

With only one class, n₊ · n₋ = 0 and AUC is undefined.

## Recall@k

Ranked list [a, b, c, d]. Relevant items {b, d, z}.
The top 2 are a and b. One relevant item is found.
Recall@2 = 1/3.
Recall@k = |top-k ∩ relevant| / |relevant|.

## NDCG@k (Normalized Discounted Cumulative Gain)

NDCG rewards putting highly relevant items near the top.

Relevance {b: 3, c: 1, e: 2}. Ranked list [a, b, c, d]. k = 3.

- DCG adds rel / log2(position + 1) over the top k positions.
- DCG = 0/log2(2) + 3/log2(3) + 1/log2(4) = 0 + 1.89 + 0.5 = 2.39.
- IDCG is the DCG of the best possible order, relevances 3, 2, 1: 3/1 + 2/1.58 + 1/2 = 4.76.
- NDCG = 2.39 / 4.76 = 0.50.

IDCG uses every item in the relevance dict, including e, which the model never retrieved.
If IDCG is 0, return 0.

## Code

Macro precision and recall, from a matrix of class scores:

```python
def precision_recall(X, y):
    # X.shape: (n, k) scores.  y.shape: (n,) true class ids
    k = X.shape[1]
    pred = X.argmax(axis=1)
    precision_total = recall_total = 0
    for i in range(k):
        TP = np.sum((y == i) & (pred == i))
        FP = np.sum((y != i) & (pred == i))
        FN = np.sum((y == i) & (pred != i))
        precision_total += TP / (TP + FP) if TP + FP else 0
        recall_total += TP / (TP + FN) if TP + FN else 0
    return precision_total / k, recall_total / k
```

This is the macro average: compute precision and recall per class, then average over the k classes.
It costs O(n·k), because every class scans all n samples.

One pass over the data costs O(n + k²), which matters when there are many classes:

```python
def precision_recall_cm(X, y):
    k = X.shape[1]
    pred = X.argmax(axis=1)
    cm = np.zeros((k, k), dtype=np.int64)
    np.add.at(cm, (y, pred), 1)          # rows are true classes, columns are predicted

    TP = np.diag(cm)
    FP = cm.sum(axis=0) - TP
    FN = cm.sum(axis=1) - TP
    precision = np.divide(TP, TP + FP, out=np.zeros(k), where=(TP + FP) != 0)
    recall = np.divide(TP, TP + FN, out=np.zeros(k), where=(TP + FN) != 0)
    return precision.mean(), recall.mean()
```

Both give the same answer. Measured with n = 100,000: at k = 10 both take 0.003 s, at k = 100 it is 0.025 s against 0.007 s, at k = 1000 it is 0.319 s against 0.064 s.

NDCG@k:

```python
def nDCG_at_k(X, y, k=None):
    # X.shape: (n,) predicted scores.  y.shape: (n,) relevance
    order = X.argsort()[::-1]            # positions, best score first
    rel = y[order]                       # relevance in ranked order
    ideal_rel = np.sort(y)[::-1]         # the best possible ordering
    if k is not None:
        rel, ideal_rel = rel[:k], ideal_rel[:k]

    discount = 1 / np.log2(np.arange(len(rel)) + 2)
    DCG = (rel * discount).sum()
    iDCG = (ideal_rel * discount).sum()
    return DCG / iDCG if iDCG > 0 else 0.0
```

One discount array serves both sums, because rel and ideal_rel always have the same length.
With X = [0.1, 2.5, -2.1, 4] and y = [0, 1, 0, 1] it returns 1.0: both relevant items take the top two positions. Reversing the score order gives 0.6509.

## Pitfalls

- **Precision is 0/0 when a class is never predicted.** Score it 0, which is sklearn's default. Scoring it 1 turns macro precision from 0.25 into 0.75 on the two-sample example above. Scoring it 1 for precision while scoring 0 for recall treats the same undefined case two different ways.
- **For a binary problem, report the positive class alone.** The macro average over both classes is not what an interviewer expects.
- **iDCG = 0 gives nan**, with "invalid value encountered in scalar divide". Return 0.0 instead.
- **`argsort()[::-1]` reverses the order of tied scores.** `(-X).argsort(kind="stable")` keeps ties in their original order.
- **`&` binds tighter than `==`.** Write `(y == i) & (pred == i)`, with each comparison in its own parentheses.
- **Count a mask with `mask.sum()`.** `np.sum(y[mask])` adds up the label values instead, which is i times the count.
