import torch
import torch.nn.functional as F
from torch import nn

from attention import MultiHeadAttention, causal_mask, scaled_dot_product_attention


def test_sdpa_matches_torch():
    torch.manual_seed(0)
    q, k, v = torch.randn(2, 3, 4, 8), torch.randn(2, 3, 6, 8), torch.randn(2, 3, 6, 5)
    out, weights = scaled_dot_product_attention(q, k, v)
    assert out.shape == (2, 3, 4, 5) and weights.shape == (2, 3, 4, 6)
    torch.testing.assert_close(out, F.scaled_dot_product_attention(q, k, v))
    torch.testing.assert_close(weights.sum(-1), torch.ones(2, 3, 4))


def test_sdpa_with_mask():
    torch.manual_seed(1)
    q, k, v = torch.randn(2, 4, 8), torch.randn(2, 6, 8), torch.randn(2, 6, 8)
    mask = torch.rand(2, 4, 6) > 0.5
    mask[..., 0] = True  # every query can see at least one key
    out, weights = scaled_dot_product_attention(q, k, v, mask)
    torch.testing.assert_close(out, F.scaled_dot_product_attention(q, k, v, attn_mask=mask))
    assert (weights[~mask] == 0).all()
    torch.testing.assert_close(weights.sum(-1), torch.ones(2, 4))


def test_causal_mask():
    assert causal_mask(4).dtype == torch.bool
    assert torch.equal(causal_mask(4), torch.tril(torch.ones(4, 4)).bool())


def reference_mha(mine, d_model, n_heads):
    ref = nn.MultiheadAttention(d_model, n_heads, batch_first=True)
    with torch.no_grad():
        ref.in_proj_weight.copy_(torch.cat([mine.w_q.weight, mine.w_k.weight, mine.w_v.weight]))
        ref.in_proj_bias.copy_(torch.cat([mine.w_q.bias, mine.w_k.bias, mine.w_v.bias]))
        ref.out_proj.weight.copy_(mine.w_o.weight)
        ref.out_proj.bias.copy_(mine.w_o.bias)
    return ref


def test_mha_self_attention_with_padding():
    torch.manual_seed(0)
    mine = MultiHeadAttention(16, 4)
    ref = reference_mha(mine, 16, 4)
    x = torch.randn(2, 5, 16)
    mask = torch.tensor([[1, 1, 1, 1, 1], [1, 1, 1, 0, 0]], dtype=torch.bool)
    out = mine(x, x, mask=mask)
    expected, _ = ref(x, x, x, key_padding_mask=~mask)
    assert out.shape == (2, 5, 16)
    torch.testing.assert_close(out, expected)


def test_mha_cross_attention():
    torch.manual_seed(1)
    mine = MultiHeadAttention(8, 2)
    ref = reference_mha(mine, 8, 2)
    x_q, x_kv = torch.randn(3, 2, 8), torch.randn(3, 6, 8)
    mask = torch.ones(3, 6, dtype=torch.bool)
    mask[1, 3:] = False
    out = mine(x_q, x_kv, mask=mask)
    expected, _ = ref(x_q, x_kv, x_kv, key_padding_mask=~mask)
    assert out.shape == (3, 2, 8)
    torch.testing.assert_close(out, expected)


def test_mha_causal():
    torch.manual_seed(2)
    mine = MultiHeadAttention(12, 3)
    ref = reference_mha(mine, 12, 3)
    x = torch.randn(2, 5, 12)
    mask = torch.tensor([[1, 1, 1, 1, 1], [1, 1, 1, 1, 0]], dtype=torch.bool)
    out = mine(x, x, mask=mask, causal=True)
    expected, _ = ref(x, x, x, key_padding_mask=~mask, attn_mask=~causal_mask(5))
    torch.testing.assert_close(out, expected)
