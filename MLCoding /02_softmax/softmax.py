"""Drill 02 - Softmax, cross-entropy and InfoNCE in numpy.

Time box: 20 minutes.
Run: .venv/bin/python -m pytest 02_softmax -q
"""
import numpy as np


def softmax(logits):
    """Row-wise softmax. logits: (n, C). Every row sums to 1.

    Must stay finite for large logits such as [1000, 1000].
    """
    raise NotImplementedError


def log_softmax(logits):
    """Row-wise log(softmax(logits)), shape (n, C).

    Do not compute np.log(softmax(logits)): a probability that underflows
    to 0 gives -inf. Use the log-sum-exp trick.
    """
    raise NotImplementedError


def cross_entropy(logits, labels):
    """Mean cross-entropy loss.

    logits: (n, C). labels: (n,) integer class ids in [0, C).
    Returns a float.
    """
    raise NotImplementedError


def cross_entropy_grad(logits, labels):
    """Gradient of cross_entropy (the mean over n) with respect to logits.

    Shape (n, C).
    """
    raise NotImplementedError


def info_nce(q, k, temperature=0.1, symmetric=False):
    """InfoNCE loss with in-batch negatives.

    q, k: (n, d). Row i of q and row i of k are a positive pair. For query i,
    every other row of k is a negative.

    1. Normalize every row of q and of k to unit length.
    2. logits[i, j] = q[i] . k[j] / temperature
    3. loss = mean cross-entropy where the target of row i is column i.

    symmetric=True (the CLIP version): average the q -> k loss and the k -> q loss.
    Must stay finite for small temperatures such as 1e-3.
    Returns a float.
    """
    raise NotImplementedError
