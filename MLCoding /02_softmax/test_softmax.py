import warnings

import numpy as np
import pytest

from softmax import cross_entropy, cross_entropy_grad, info_nce, log_softmax, softmax


def test_softmax_values():
    logits = np.array([[1.0, 2.0, 3.0], [0.0, 0.0, 0.0]])
    e = np.exp([1.0, 2.0, 3.0])
    np.testing.assert_allclose(softmax(logits), [e / e.sum(), [1 / 3] * 3])


def test_softmax_is_stable():
    with warnings.catch_warnings():
        warnings.simplefilter("error")
        with np.errstate(over="raise", invalid="raise", divide="raise"):
            out = softmax(np.array([[1000.0, 1000.0], [-1000.0, 0.0]]))
    np.testing.assert_allclose(out, [[0.5, 0.5], [0.0, 1.0]], atol=1e-12)


def test_softmax_is_row_wise_and_shift_invariant():
    logits = np.random.default_rng(0).normal(size=(4, 5))
    out = softmax(logits)
    np.testing.assert_allclose(out.sum(axis=1), np.ones(4))
    np.testing.assert_allclose(softmax(logits + np.array([[1.0], [2.0], [-3.0], [50.0]])), out)


def test_log_softmax_stays_finite():
    out = log_softmax(np.array([[0.0, -1000.0]]))
    assert np.isfinite(out).all()
    np.testing.assert_allclose(out, [[0.0, -1000.0]], atol=1e-9)


def test_log_softmax_matches_log_of_softmax():
    logits = np.random.default_rng(1).normal(size=(3, 4))
    np.testing.assert_allclose(log_softmax(logits), np.log(softmax(logits)))


def test_cross_entropy_value():
    logits = np.array([[2.0, 1.0, 0.1], [0.5, 2.5, 0.0]])
    labels = np.array([0, 2])
    p = np.exp(logits) / np.exp(logits).sum(axis=1, keepdims=True)
    expected = -(np.log(p[0, 0]) + np.log(p[1, 2])) / 2
    assert cross_entropy(logits, labels) == pytest.approx(expected)


def test_cross_entropy_grad_matches_finite_differences():
    rng = np.random.default_rng(2)
    logits = rng.normal(size=(3, 4))
    labels = np.array([1, 0, 3])
    grad = cross_entropy_grad(logits, labels)
    assert grad.shape == (3, 4)
    h = 1e-6
    for i in range(3):
        for j in range(4):
            lp, lm = logits.copy(), logits.copy()
            lp[i, j] += h
            lm[i, j] -= h
            numeric = (cross_entropy(lp, labels) - cross_entropy(lm, labels)) / (2 * h)
            assert grad[i, j] == pytest.approx(numeric, rel=1e-4, abs=1e-7)


def test_cross_entropy_grad_rows_sum_to_zero():
    logits = np.random.default_rng(3).normal(size=(5, 6))
    grad = cross_entropy_grad(logits, np.array([0, 1, 2, 3, 4]))
    np.testing.assert_allclose(grad.sum(axis=1), np.zeros(5), atol=1e-12)


def diagonal_ce(logits):
    """Mean cross-entropy where the target of row i is column i."""
    m = logits.max(axis=1, keepdims=True)
    lse = m[:, 0] + np.log(np.exp(logits - m).sum(axis=1))
    return float(np.mean(lse - np.diag(logits)))


def test_info_nce_value():
    q = np.array([[1.0, 0.0], [0.0, 1.0]])
    assert info_nce(q, q, temperature=1.0) == pytest.approx(np.log(1 + np.exp(-1)))
    assert info_nce(q, q, temperature=0.5) == pytest.approx(np.log(1 + np.exp(-2)))


def test_info_nce_matches_reference():
    rng = np.random.default_rng(4)
    q, k = rng.normal(size=(6, 3)), rng.normal(size=(6, 3))
    qn = q / np.linalg.norm(q, axis=1, keepdims=True)
    kn = k / np.linalg.norm(k, axis=1, keepdims=True)
    assert info_nce(q, k, temperature=0.2) == pytest.approx(diagonal_ce(qn @ kn.T / 0.2))


def test_info_nce_normalizes_rows():
    rng = np.random.default_rng(5)
    q, k = rng.normal(size=(4, 3)), rng.normal(size=(4, 3))
    scale = np.array([[0.1], [2.0], [7.0], [30.0]])
    assert info_nce(q * scale, k * scale[::-1]) == pytest.approx(info_nce(q, k))


def test_info_nce_symmetric():
    rng = np.random.default_rng(6)
    q, k = rng.normal(size=(5, 4)), rng.normal(size=(5, 4))
    expected = 0.5 * (info_nce(q, k, temperature=0.3) + info_nce(k, q, temperature=0.3))
    assert info_nce(q, k, temperature=0.3, symmetric=True) == pytest.approx(expected)
    assert info_nce(q, k, temperature=0.3) != pytest.approx(expected)


def test_info_nce_small_temperature():
    rng = np.random.default_rng(7)
    q = rng.normal(size=(4, 3))
    with warnings.catch_warnings():
        warnings.simplefilter("error")
        with np.errstate(over="raise", invalid="raise", divide="raise"):
            aligned = info_nce(q, q, temperature=1e-3)
            shuffled = info_nce(q, q[::-1], temperature=1e-3)
    assert np.isfinite(aligned) and np.isfinite(shuffled)
    assert aligned < shuffled
