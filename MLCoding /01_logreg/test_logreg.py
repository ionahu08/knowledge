import warnings

import numpy as np
import pytest

from logreg import LogisticRegression, bce_loss, loss_and_grad, sigmoid


def make_data(n=500, d=5, seed=0):
    rng = np.random.default_rng(seed)
    X = rng.normal(size=(n, d))
    true_w = 2 * rng.normal(size=d)
    p = 1 / (1 + np.exp(-(X @ true_w + 0.5)))
    y = (rng.random(n) < p).astype(float)
    return X, y


def test_sigmoid_values():
    z = np.array([-2.0, 0.0, 3.0])
    np.testing.assert_allclose(sigmoid(z), 1 / (1 + np.exp(-z)))


def test_sigmoid_is_stable():
    with warnings.catch_warnings():
        warnings.simplefilter("error")
        with np.errstate(over="raise", invalid="raise", divide="raise"):
            out = sigmoid(np.array([-1000.0, 1000.0]))
    np.testing.assert_allclose(out, [0.0, 1.0], atol=1e-12)


def test_bce_loss_value():
    y = np.array([1.0, 0.0])
    p = np.array([0.9, 0.2])
    assert bce_loss(y, p) == pytest.approx(-(np.log(0.9) + np.log(0.8)) / 2)


def test_bce_loss_clips():
    assert np.isfinite(bce_loss(np.array([1.0, 0.0]), np.array([0.0, 1.0])))


def test_loss_value():
    X, y = make_data(n=50, d=4)
    w = np.array([0.5, -1.0, 0.2, 0.0])
    b = 0.3
    p = 1 / (1 + np.exp(-(X @ w + b)))
    expected = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)) + 0.5 * 0.1 * np.sum(w**2)
    loss, _, _ = loss_and_grad(w, b, X, y, l2=0.1)
    assert loss == pytest.approx(expected)


def test_gradient_matches_finite_differences():
    X, y = make_data(n=50, d=4)
    w = np.random.default_rng(1).normal(size=4)
    b, l2, h = 0.3, 0.1, 1e-6
    _, dw, db = loss_and_grad(w, b, X, y, l2)
    assert np.shape(dw) == (4,)
    for j in range(4):
        wp, wm = w.copy(), w.copy()
        wp[j] += h
        wm[j] -= h
        numeric = (loss_and_grad(wp, b, X, y, l2)[0] - loss_and_grad(wm, b, X, y, l2)[0]) / (2 * h)
        assert dw[j] == pytest.approx(numeric, rel=1e-4, abs=1e-6)
    numeric_b = (loss_and_grad(w, b + h, X, y, l2)[0] - loss_and_grad(w, b - h, X, y, l2)[0]) / (2 * h)
    assert db == pytest.approx(numeric_b, rel=1e-4, abs=1e-6)


def test_fit_converges():
    X, y = make_data()
    model = LogisticRegression(lr=0.5, epochs=2000).fit(X, y)
    assert model.w.shape == (5,)
    assert len(model.losses) == 2000
    assert model.losses[-1] < model.losses[0]
    _, dw, db = loss_and_grad(model.w, model.b, X, y)
    assert np.linalg.norm(dw) < 1e-3 and abs(db) < 1e-3
    assert (model.predict(X) == y).mean() > 0.8


def test_predict_matches_threshold():
    X, y = make_data()
    model = LogisticRegression(lr=0.5, epochs=200).fit(X, y)
    p = model.predict_proba(X)
    assert p.shape == (len(X),)
    np.testing.assert_array_equal(model.predict(X), (p >= 0.5).astype(int))
    np.testing.assert_array_equal(model.predict(X, threshold=0.9), (p >= 0.9).astype(int))


def test_l2_shrinks_weights():
    X, y = make_data()
    w_plain = LogisticRegression(lr=0.5, epochs=500).fit(X, y).w
    w_l2 = LogisticRegression(lr=0.5, epochs=500, l2=1.0).fit(X, y).w
    assert np.linalg.norm(w_l2) < np.linalg.norm(w_plain)
