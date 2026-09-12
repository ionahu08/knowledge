"""Drill D6 - `Head`, one head of causal self-attention.

This is drill D6 from the build ladder at
    research/gpt-from-scratch/drills/00-BUILD-LADDER.md
That file holds the contract and the trap list. Read it, close it, then write
this from blank. The reference implementation is core part 4.4.1.

Time box: 15 minutes.
Run: .venv/bin/python -m pytest 11_transformer -q
"""
import torch
import torch.nn as nn
import torch.nn.functional as F


class Head(nn.Module):
    def __init__(self, n_embd, head_size, block_size, dropout=0.0):
        """One head of self-attention.

        n_embd: width of the model's residual stream, the C in (B, T, C).
        head_size: width of this head's key, query and value, often smaller than n_embd.
        block_size: the largest T this head will ever see. The causal mask is built once at this size.
        dropout: applied to the attention weights.
        """
        super().__init__()
        raise NotImplementedError

    def forward(self, x):
        """x: (B, T, C) -> (B, T, head_size).

        T may be smaller than block_size, and must work when it is.
        Position t may attend to positions 0..t only.
        """
        raise NotImplementedError
