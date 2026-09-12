import time

import numpy as np
import pytest

from metrics import ndcg_at_k, precision, recall, recall_at_k, roc_auc


def brute_force_auc(y, s):
    pos, neg = s[y == 1], s[y == 0]
    wins = (pos[:, None] > neg[None, :]).sum() + 0.5 * (pos[:, None] == neg[None, :]).sum()
    return wins / (len(pos) * len(neg))


def test_precision_and_recall():
    y_true = np.array([1, 1, 0, 0, 1])
    y_pred = np.array([1, 0, 1, 1, 1])  # TP = 2, FP = 2, FN = 1
    assert precision(y_true, y_pred) == pytest.approx(2 / 4)
    assert recall(y_true, y_pred) == pytest.approx(2 / 3)


def test_precision_and_recall_edge_cases():
    assert precision(np.array([1, 0, 1]), np.array([0, 0, 0])) == 0.0  # nothing predicted positive
    assert recall(np.array([0, 0, 0]), np.array([1, 0, 1])) == 0.0  # no actual positives
    assert precision(np.array([1, 1]), np.array([1, 1])) == pytest.approx(1.0)
    assert recall(np.array([1, 1]), np.array([1, 1])) == pytest.approx(1.0)


def test_precision_and_recall_match_counts():
    rng = np.random.default_rng(0)
    y_true, y_pred = rng.integers(0, 2, size=1000), rng.integers(0, 2, size=1000)
    tp = int(sum(t == 1 and p == 1 for t, p in zip(y_true, y_pred)))
    assert precision(y_true, y_pred) == pytest.approx(tp / int(sum(y_pred)))
    assert recall(y_true, y_pred) == pytest.approx(tp / int(sum(y_true)))


def test_auc_simple_cases():
    y = np.array([0, 0, 1, 1])
    assert roc_auc(y, np.array([0.1, 0.2, 0.8, 0.9])) == pytest.approx(1.0)
    assert roc_auc(y, np.array([0.9, 0.8, 0.2, 0.1])) == pytest.approx(0.0)
    assert roc_auc(y, np.array([0.5, 0.5, 0.5, 0.5])) == pytest.approx(0.5)
    assert roc_auc(np.array([1, 0, 1, 0]), np.array([0.9, 0.8, 0.3, 0.1])) == pytest.approx(0.75)


@pytest.mark.parametrize("seed", range(5))
def test_auc_matches_brute_force_with_ties(seed):
    rng = np.random.default_rng(seed)
    y = rng.integers(0, 2, size=300)
    s = np.round(rng.random(300) + 0.3 * y, 1)  # rounding creates many ties
    assert roc_auc(y, s) == pytest.approx(brute_force_auc(y, s))


def test_auc_one_class_raises():
    with pytest.raises(ValueError):
        roc_auc(np.array([1, 1, 1]), np.array([0.1, 0.2, 0.3]))


def test_auc_is_fast():
    rng = np.random.default_rng(0)
    y = rng.integers(0, 2, size=200_000)
    s = rng.random(200_000)
    start = time.perf_counter()
    roc_auc(y, s)
    assert time.perf_counter() - start < 5.0


def test_recall_at_k():
    ranked = ["a", "b", "c", "d"]
    relevant = {"b", "d", "z"}
    assert recall_at_k(ranked, relevant, 1) == pytest.approx(0.0)
    assert recall_at_k(ranked, relevant, 2) == pytest.approx(1 / 3)
    assert recall_at_k(ranked, relevant, 4) == pytest.approx(2 / 3)
    assert recall_at_k(ranked, relevant, 10) == pytest.approx(2 / 3)
    assert recall_at_k(ranked, set(), 2) == 0.0


def test_ndcg_at_k():
    ranked = ["a", "b", "c", "d"]
    relevance = {"b": 3, "c": 1, "e": 2}
    dcg = 3 / np.log2(3) + 1 / np.log2(4)
    idcg = 3 / np.log2(2) + 2 / np.log2(3) + 1 / np.log2(4)
    assert ndcg_at_k(ranked, relevance, 3) == pytest.approx(dcg / idcg)


def test_ndcg_edge_cases():
    assert ndcg_at_k(["x", "y"], {"x": 2, "y": 1}, 5) == pytest.approx(1.0)
    assert ndcg_at_k(["y", "x"], {"x": 1}, 1) == pytest.approx(0.0)
    assert ndcg_at_k(["a", "b"], {}, 2) == 0.0
