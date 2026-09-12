"""Drill 06 - K-means with k-means++ initialization in numpy.

Time box: 20 minutes.
Run: .venv/bin/python -m pytest 06_kmeans -q
"""
import numpy as np


def pairwise_sq_dists(X, C):
    """X: (n, d), C: (k, d) -> (n, k) squared Euclidean distances.

    No Python loop: use broadcasting.
    """
    raise NotImplementedError


def kmeans_pp_init(X, k, rng):
    """k-means++: pick the first centroid uniformly from the rows of X. Pick each
    next centroid from the rows of X with probability proportional to its squared
    distance to the nearest centroid chosen so far. Returns (k, d).
    """
    raise NotImplementedError


def update_centroids(X, labels, old_centroids):
    """Each centroid becomes the mean of the points assigned to it.

    A cluster with no points keeps its old centroid. Returns (k, d).
    """
    raise NotImplementedError


def kmeans(X, k, n_iters=100, tol=1e-6, seed=0):
    """Lloyd's algorithm starting from kmeans_pp_init(X, k, np.random.default_rng(seed)).

    Repeat: assign each point to its nearest centroid, then update the centroids.
    Stop when no centroid coordinate moves more than tol, or after n_iters.
    Returns (centroids (k, d), labels (n,), inertia), where inertia is the sum of
    squared distances from each point to its assigned centroid.
    """
    raise NotImplementedError
