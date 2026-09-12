import torch
import torch.nn.functional as F

from head import Head

N_EMBD, HEAD_SIZE, BLOCK_SIZE = 32, 8, 16


def make_head(dropout=0.0):
    torch.manual_seed(0)
    return Head(N_EMBD, HEAD_SIZE, BLOCK_SIZE, dropout)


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
    linears = [m for m in head.modules() if isinstance(m, torch.nn.Linear)]
    assert len(linears) == 3
    assert all(m.bias is None for m in linears)
    assert all(m.in_features == N_EMBD and m.out_features == HEAD_SIZE for m in linears)


def test_tril_is_a_buffer_not_a_parameter():
    head = make_head()
    buffers = dict(head.named_buffers())
    assert any(name.endswith("tril") for name in buffers), "the mask must be registered with register_buffer"
    tril = next(v for k, v in buffers.items() if k.endswith("tril"))
    assert tril.shape == (BLOCK_SIZE, BLOCK_SIZE)
    assert torch.equal(tril.bool(), torch.tril(torch.ones(BLOCK_SIZE, BLOCK_SIZE)).bool())
    assert not any(name.endswith("tril") for name, _ in head.named_parameters())


def test_is_causal():
    head = make_head().eval()
    x = torch.randn(1, BLOCK_SIZE, N_EMBD)
    out = head(x)
    changed = x.clone()
    changed[0, 10] += 5.0                      # disturb position 10
    out2 = head(changed)
    torch.testing.assert_close(out[0, :10], out2[0, :10])     # earlier positions unaffected
    assert not torch.allclose(out[0, 10], out2[0, 10])        # position 10 itself changes


def test_matches_the_attention_formula():
    head = make_head().eval()
    x = torch.randn(2, 7, N_EMBD)
    B, T, _ = x.shape
    with torch.no_grad():
        k = head.key(x)
        q = head.query(x)
        v = head.value(x)
        wei = q @ k.transpose(-2, -1) * k.shape[-1] ** -0.5     # the 1/sqrt(head_size) scale
        mask = torch.tril(torch.ones(T, T)) == 0
        wei = wei.masked_fill(mask, float("-inf"))
        expected = F.softmax(wei, dim=-1) @ v                   # aggregates v, not x
        torch.testing.assert_close(head(x), expected)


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
    assert not torch.allclose(a, b), "dropout must be applied to the attention weights"
