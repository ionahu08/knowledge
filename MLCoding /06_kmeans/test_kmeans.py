import numpy as np
import pytest

from kmeans import kmeans, kmeans_pp_init, pairwise_sq_dists, update_centroids

CENTERS = np.array([[0.0, 0.0], [100.0, 0.0], [0.0, 100.0]])


def blobs(seed=0):
    rng = np.random.default_rng(seed)
    X = np.vstack([c + rng.normal(size=(100, 2)) for c in CENTERS])
    return X, np.repeat([0, 1, 2], 100)


def test_pairwise_matches_loop():
    rng = np.random.default_rng(0)
    X, C = rng.normal(size=(50, 4)), rng.normal(size=(6, 4))
    expected = np.array([[np.sum((x - c) ** 2) for c in C] for x in X])
    np.testing.assert_allclose(pairwise_sq_dists(X, C), expected, rtol=1e-9, atol=1e-9)


def test_kmeans_pp_init_picks_one_point_per_blob():
    X, _ = blobs()
    C = kmeans_pp_init(X, 3, np.random.default_rng(0))
    assert C.shape == (3, 2)
    assert all(any(np.array_equal(c, x) for x in X) for c in C)
    nearest_center = np.argmin(pairwise_sq_dists(C, CENTERS), axis=1)
    assert set(nearest_center.tolist()) == {0, 1, 2}


def test_update_centroids_keeps_empty_cluster():
    X = np.array([[0.0, 0.0], [2.0, 0.0], [10.0, 10.0]])
    old = np.array([[1.0, 1.0], [9.0, 9.0], [-5.0, -5.0]])
    new = update_centroids(X, np.array([0, 0, 1]), old)
    np.testing.assert_allclose(new, [[1.0, 0.0], [10.0, 10.0], [-5.0, -5.0]])


def test_kmeans_recovers_blobs():
    X, true_labels = blobs()
    centroids, labels, inertia = kmeans(X, 3, seed=0)
    assert centroids.shape == (3, 2) and labels.shape == (300,)
    for j in range(3):
        assert len(set(labels[true_labels == j].tolist())) == 1
    assert len(set(labels.tolist())) == 3
    assert np.sqrt(pairwise_sq_dists(CENTERS, centroids).min(axis=1)).max() < 0.5
    assert inertia == pytest.approx(np.sum((X - centroids[labels]) ** 2))
