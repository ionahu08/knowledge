"""Drill 04 - A PyTorch training loop.

A binary classifier trained with BCEWithLogitsLoss. A CTR model is the same
shape of problem: features in, click / no click out.

Time box: 20 minutes.
Run: .venv/bin/python -m pytest 04_torch_loop -q
"""
import torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset


class MLP(nn.Module):
    def __init__(self, in_dim, hidden_dim, dropout=0.1):
        """Linear(in_dim, hidden) -> ReLU -> Dropout
        -> Linear(hidden, hidden) -> ReLU -> Dropout
        -> Linear(hidden, 1)
        """
        super().__init__()
        raise NotImplementedError

    def forward(self, x):
        """x: (B, in_dim) -> logits of shape (B,). The output is 1-D, not (B, 1)."""
        raise NotImplementedError


def make_loader(X, y, batch_size, shuffle):
    """Wrap tensors X (n, d) and y (n,) in a DataLoader."""
    raise NotImplementedError


def train(model, loader, epochs, lr):
    """Train with Adam and BCEWithLogitsLoss.

    Returns a list of length `epochs`: the mean training loss of each epoch.
    """
    raise NotImplementedError


def evaluate(model, loader):
    """Returns (loss, accuracy) over every sample in the loader.

    loss is the mean over samples, not the mean of per-batch means
    (the last batch can be smaller). A prediction is 1 when its logit > 0.
    Dropout must be off, no autograd graph may be built, and the
    parameters must not change.
    """
    raise NotImplementedError
