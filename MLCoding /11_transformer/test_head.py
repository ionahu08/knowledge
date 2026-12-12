"""Tests for drill D6, `Head`.

These check behaviour, not naming. Call the projections `key`/`query`/`value`,
or `W_k`/`W_q`/`W_v`, or anything else. `dropout` as a fourth constructor
parameter is optional: leave it out and that one test skips.
"""
import inspect
from itertools import permutations

import pytest
import torch
import torch.nn.functional as F

from head import Head

N_EMBD, HEAD_SIZE, BLOCK_SIZE = 32, 8, 16


def takes_dropout():
    """True when __init__ accepts a 4th argument after self."""
    return len(inspect.signature(Head.__init__).parameters) >= 5


def make_head(dropout=0.0):
    torch.manual_seed(0)
    if takes_dropout():
        return Head(N_EMBD, HEAD_SIZE, BLOCK_SIZE, dropout)
    return Head(N_EMBD, HEAD_SIZE, BLOCK_SIZE)


def linears(head):
    return [m for m in head.modules() if isinstance(m, torch.nn.Linear)]


def test_output_shape_is_head_size_not_n_embd():
    head = make_head().eval()
    out = head(torch.randn(4, BLOCK_SIZE, N_EMBD))
    assert out.shape == (4, BLOCK_SIZE, HEAD_SIZE)


def test_works_when_T_is_shorter_than_block_size():
    # generation feeds a growing context, so every T from 1 to block_size must work
    head = make_head().eval()
    for T in (1, 5, BLOCK_SIZE):
        assert head(torch.randn(2, T, N_EMBD)).shape == (2, T, HEAD_SIZE)


def test_projections_have_no_bias():
    head = make_head()
    ls = linears(head)
    assert len(ls) == 3, f"expected 3 Linear layers for Q, K and V, found {len(ls)}"
    assert all(m.bias is None for m in ls), "use bias=False on all three projections"
    assert all(m.in_features == N_EMBD and m.out_features == HEAD_SIZE for m in ls)


def test_tril_is_a_buffer_not_a_parameter():
    head = make_head()
    buffers = dict(head.named_buffers())
    assert buffers, "register the causal mask with register_buffer, so it follows the model to a device"
    mask = next(iter(buffers.values()))
    assert mask.shape == (BLOCK_SIZE, BLOCK_SIZE)
    assert torch.equal(mask.bool(), torch.tril(torch.ones(BLOCK_SIZE, BLOCK_SIZE)).bool())
    assert not any(n.endswith("tril") for n, _ in head.named_parameters())


def test_is_causal():
    head = make_head().eval()
    x = torch.randn(1, BLOCK_SIZE, N_EMBD)
    out = head(x)
    changed = x.clone()
    changed[0, 10] += 5.0                                      # disturb position 10
    out2 = head(changed)
    torch.testing.assert_close(out[0, :10], out2[0, :10])       # earlier positions unaffected
    assert not torch.allclose(out[0, 10], out2[0, 10])          # position 10 itself changes


def test_matches_the_attention_formula():
    """softmax(mask(Q Kt / sqrt(d_head))) @ V, whatever the three Linears are called.

    Tries all six assignments of the three projections to (Q, K, V) and requires
    that one reproduces the output. A missing 1/sqrt(d_head) scale, a softmax over
    the wrong dim, or aggregating x instead of V all fail every assignment.
    """
    head = make_head().eval()
    x = torch.randn(2, 7, N_EMBD)
    T = x.shape[1]
    out = head(x)

    with torch.no_grad():
        for q_proj, k_proj, v_proj in permutations(linears(head)):
            q, k, v = q_proj(x), k_proj(x), v_proj(x)
            wei = q @ k.transpose(-2, -1) * k.shape[-1] ** -0.5
            wei = wei.masked_fill(torch.tril(torch.ones(T, T)) == 0, float("-inf"))
            expected = F.softmax(wei, dim=-1) @ v
            if torch.allclose(out, expected, atol=1e-6):
                return
    pytest.fail(
        "output does not match softmax(mask(Q @ K.transpose(-2,-1) / sqrt(d_head))) @ V "
        "under any assignment of your three Linear layers to Q, K and V"
    )


@pytest.mark.skipif(not takes_dropout(), reason="Head takes no dropout argument, which is fine")
def test_dropout_applies_in_train_mode_only():
    head = make_head(dropout=0.5)
    x = torch.randn(2, BLOCK_SIZE, N_EMBD)
    head.eval()
    torch.testing.assert_close(head(x), head(x))      # deterministic with dropout off
    head.train()
    torch.manual_seed(1)
    a = head(x)
    torch.manual_seed(2)
    b = head(x)
    assert not torch.allclose(a, b), "dropout belongs on the attention weights"
