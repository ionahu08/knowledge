"""Drill 01 - Logistic regression in numpy.

Time box: 20 minutes.
Run: .venv/bin/python -m pytest 01_logreg -q
"""
import numpy as np


def sigmoid(z):
    """Elementwise 1 / (1 + exp(-z)).

    Must be numerically stable: z = -1000 and z = 1000 must not overflow
    or raise a warning.
    """
    raise NotImplementedError


def bce_loss(y, p, eps=1e-12):
    """Mean binary cross-entropy.

    y: (n,) labels in {0, 1}. p: (n,) predicted probabilities.
    Clip p to [eps, 1 - eps] before taking the log.
    Returns a float.
    """
    raise NotImplementedError


def loss_and_grad(w, b, X, y, l2=0.0):
    """Loss and gradients of L2-regularized logistic regression.

    X: (n, d), y: (n,), w: (d,), b: float.
    loss = mean BCE + 0.5 * l2 * sum(w ** 2)    (the bias is not regularized)
    Returns (loss, dw, db): loss is a float, dw has shape (d,), db is a float.
    """
    raise NotImplementedError


class LogisticRegression:
    def __init__(self, lr=0.1, epochs=1000, l2=0.0):
        self.lr = lr
        self.epochs = epochs
        self.l2 = l2
        self.w = None
        self.b = 0.0
        self.losses = []  # append the training loss once per epoch

    def fit(self, X, y):
        """Full-batch gradient descent starting from w = 0, b = 0. Returns self."""
        raise NotImplementedError

    def predict_proba(self, X):
        """P(y = 1 | x) for each row. Shape (n,)."""
        raise NotImplementedError

    def predict(self, X, threshold=0.5):
        """1 where predict_proba >= threshold, else 0. Shape (n,)."""
        raise NotImplementedError
