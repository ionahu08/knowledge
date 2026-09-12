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
