"""Drill 03 - Classification and ranking metrics.

Time box: 20 minutes.
Run: .venv/bin/python -m pytest 03_metrics -q
"""
import numpy as np


def precision(y_true, y_pred):
    """Of the samples predicted positive, the fraction that are actually positive.

    y_true, y_pred: (n,) arrays of 0/1 labels.
    Returns TP / (TP + FP), or 0.0 if nothing is predicted positive.
    """
    raise NotImplementedError


def recall(y_true, y_pred):
    """Of the samples that are actually positive, the fraction predicted positive.

    y_true, y_pred: (n,) arrays of 0/1 labels.
    Returns TP / (TP + FN), or 0.0 if there are no actual positives.
    """
    raise NotImplementedError


def roc_auc(y_true, y_score):
    """ROC AUC.

    AUC = P(score of a random positive > score of a random negative).
    A tied (positive, negative) pair counts as 1/2.
    y_true: (n,) labels in {0, 1}. y_score: (n,) scores.
    Must be O(n log n): the pairwise O(n^2) loop is too slow for the test.
    Raise ValueError if y_true contains only one class.
    """
    raise NotImplementedError


def recall_at_k(ranked, relevant, k):
    """ranked: list of item ids, best first. relevant: set of item ids.

    Returns |top-k of ranked ∩ relevant| / |relevant|, or 0.0 if relevant is empty.
    """
    raise NotImplementedError


def ndcg_at_k(ranked, relevance, k):
    """ranked: list of item ids, best first.
    relevance: dict item id -> graded relevance. Items not in the dict have relevance 0.

    DCG@k  = sum over positions i = 1..k of rel(ranked[i]) / log2(i + 1)
    IDCG@k = the DCG@k of the ideal ordering of all items in `relevance`
             (relevances sorted descending), whether or not they appear in `ranked`.
    Returns DCG@k / IDCG@k, or 0.0 when IDCG@k is 0.
    """
    raise NotImplementedError
