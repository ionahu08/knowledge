"""Drill 05 - Scaled dot-product attention and multi-head attention in PyTorch.

Mask convention in this whole file: a bool tensor where True = may attend,
False = blocked.

Time box: 25 minutes.
Run: .venv/bin/python -m pytest 05_attention -q
"""
import math

import torch
from torch import nn


def scaled_dot_product_attention(q, k, v, mask=None):
    """q: (..., Lq, d), k: (..., Lk, d), v: (..., Lk, dv).
    mask: optional bool tensor broadcastable to (..., Lq, Lk).

    Returns (out, weights): out (..., Lq, dv), weights (..., Lq, Lk).
    Blocked positions must get weight exactly 0.
    """
    raise NotImplementedError


def causal_mask(L):
    """(L, L) bool mask: position i may attend to positions 0..i only."""
    raise NotImplementedError


class MultiHeadAttention(nn.Module):
    def __init__(self, d_model, n_heads):
        """Use exactly these four layers, each nn.Linear(d_model, d_model) with bias
        (the test copies their weights into torch's reference implementation):
            self.w_q, self.w_k, self.w_v, self.w_o
        d_model must be divisible by n_heads.
        """
        super().__init__()
        raise NotImplementedError

    def forward(self, x_q, x_kv, mask=None, causal=False):
        """x_q: (B, Lq, d_model) queries. x_kv: (B, Lk, d_model) keys and values.
        mask: optional (B, Lk) bool key padding mask, True = real item, False = padding.
        causal: if True, query position i may only attend to key positions <= i.

        Returns (B, Lq, d_model).
        """
        raise NotImplementedError
