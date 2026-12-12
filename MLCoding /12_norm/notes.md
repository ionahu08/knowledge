# Normalization: LayerNorm, RMSNorm, BatchNorm

All three rescale activations to a fixed distribution, then let the network undo that with learned parameters. They differ in **which axis they compute the statistics over**, and that single difference explains everything else.

## The one picture

For an input of shape (B, d), B samples of d features:

- **BatchNorm** computes one mean and variance **per feature**, down the batch. Vertical.
- **LayerNorm** computes one mean and variance **per sample**, across the features. Horizontal.

Measured on `arange(12).reshape(4, 3)`:

| | result |
|---|---|
| BN output, column means | `[0.0, -0.0, 0.0]` |
| LN output, row means | `[0.0, 0.0, 0.0, 0.0]` |

BN zeroes the columns. LN zeroes the rows. Answer this first in an interview; every later question depends on it.

## LayerNorm from scratch

```python
class MyLayerNorm(nn.Module):
    def __init__(self, d_model, eps=1e-5):
        super().__init__()
        self.gamma = nn.Parameter(torch.ones(d_model))    # (d,)
        self.beta = nn.Parameter(torch.zeros(d_model))    # (d,)
        self.eps = eps

    def forward(self, x):                                  # (B, n, d) or (n, d)
        mean = torch.mean(x, dim=-1, keepdim=True)
        var = torch.var(x, dim=-1, keepdim=True, unbiased=False)
        new_x = (x - mean) / torch.sqrt(var + self.eps)
        return self.gamma * new_x + self.beta
```

Checked against `nn.LayerNorm(32)` on a (2, 10, 32) input: maximum absolute difference **4.77e-07**.

```python
x = torch.randn(2, 10, 32)
mine, ref = MyLayerNorm(32), nn.LayerNorm(32)
assert torch.allclose(mine(x), ref(x), atol=1e-5)
```

**`unbiased=False` is the trap.** The default is `True`, which divides by n-1. Leaving it out gives a maximum difference of **0.0476** against `nn.LayerNorm` and fails `allclose` outright. `unbiased=False` and `correction=0` are identical and neither is deprecated.

Normalization statistics divide by n, not n-1. There is no sample-estimate argument here: these are the actual moments of the vector in front of you.

## Train and inference

| | train | eval | why |
|---|---|---|---|
| BatchNorm | batch statistics | running averages | the batch is unavailable, or meaningless, at inference |
| LayerNorm | same | same | each sample normalizes itself, so nothing is carried between them |

Measured: `BatchNorm1d` train and eval outputs differ, and it carries three buffers, `running_mean`, `running_var`, `num_batches_tracked`. `LayerNorm` gives identical output in both modes and carries **no buffers at all**.

This is why forgetting `model.eval()` silently corrupts a BatchNorm model's predictions and does nothing to a LayerNorm one.

## Where BatchNorm fails

- **Batch of 1 in training mode**: `ValueError: Expected more than 1 value per channel when training, got input size torch.Size([1, 3])`.
- **Small batches**: the statistics are noisy, and that noise goes straight into every activation.
- **Variable-length sequences**: padding positions enter the per-feature statistics and pollute them.
- **Autoregressive inference**: tokens arrive one at a time, so there is no batch to compute statistics over.

The last two are why Transformers use LayerNorm. The choice is not aesthetic.

| Architecture | Norm | Reason |
|---|---|---|
| CNN | BatchNorm | fixed-size inputs, large batches, no sequence dimension |
| Transformer | LayerNorm | variable length, padding, single-token inference |

## gamma and beta

Normalization forces every vector to mean 0 and variance 1, which throws away whatever scale the layer had learned. `gamma` and `beta` let the network put back as much of it as it wants.

The strong version of the claim is true, with a limit worth knowing. Setting `gamma = sqrt(var + eps)` and `beta = mean` **for a given input** reproduces that input exactly:

```
input     : [11.623, 6.120, 0.464, 8.705, 3.746, 2.804]
LN output : [11.623, 6.120, 0.464, 8.705, 3.746, 2.804]      recovers exactly: True
```

The same gamma and beta on a *different* input do not recover it:

```
input     : [-1.798, -1.581, -2.360, -2.202, -2.298, -1.909]
LN output : [ 8.568, 11.440,  1.150,  3.238,  1.960,  7.106]  recovers: False
```

So the affine transform can undo normalization for one distribution, not universally. "It can learn the identity" is a statement about the distribution the layer settles into, not about every input.

**Can they be removed?** Yes: `elementwise_affine=False` leaves `LayerNorm` with no parameters at all. It usually costs accuracy.

### "If you just normalized it, why scale it back?"

They are two different jobs, and the second only becomes possible because of the first.

**What normalization buys:** the next layer's input scale stops depending on the weights below it. Same input, same norm, three weight scales:

| weights | pre-norm std | post-norm std |
|---|---|---|
| x0.1 | 0.455 | 1.000 |
| x1 | 4.548 | 1.000 |
| x10 | 45.484 | 1.000 |

The layer below can drift by 100x during training and the next layer never sees it.

**Why a scale is then needed:** "always exactly mean 0, variance 1" is itself a constraint. It pins where every unit sits on its nonlinearity.

`beta` chooses how much of a ReLU stays alive:

| beta | fraction of units kept |
|---|---|
| -1.0 | 0.160 |
| 0.0 | 0.501 |
| 1.0 | 0.839 |
| 2.0 | 0.977 |

Without `beta` every ReLU in the network is frozen at "half my units are dead", in every layer, for the whole of training.

`gamma` chooses how hard the nonlinearity is driven:

| gamma | tanh saturated (abs > 0.99) | output std |
|---|---|---|
| 0.2 | 0.000 | 0.193 |
| 1.0 | 0.007 | 0.630 |
| 10.0 | 0.793 | 0.960 |

At gamma 0.2 a tanh is effectively linear. At 10 it is nearly a step function. That is a modelling choice, and without gamma the network cannot make it.

**The point.** Before normalization, one set of weights controlled both *which* features a layer computes and *how large* its outputs are. A bigger output meant bigger weights, which rotated the features as a side effect. Normalization separates the two: the weights below control direction, gamma and beta control scale and offset, set directly rather than emerging from the product of every weight matrix beneath.

So the sequence is not "normalize, then undo it". It is **cancel whatever drift the layers below produced, then apply the scale I chose**. The drift changes every step. Gamma and beta do not.

In practice gamma does not learn values that undo the normalization. It is an escape hatch that stays mostly unused, which is why `elementwise_affine=False` costs a little accuracy rather than breaking the model.

### Saying it in English

**"What are gamma and beta for?"**

> Normalizing forces every vector to mean zero and unit variance. That's a strong constraint, and the layer loses whatever scale and offset it had learned. Gamma and beta are a learned scale and shift, one pair per feature, so the network can put back as much of that as it wants.

**"Could you drop them?"**

> Yes. `elementwise_affine=False` on LayerNorm, or `affine=False` on BatchNorm, and the layer has no parameters at all. It normally costs a little accuracy, so most implementations keep them. RMSNorm is the middle ground: it keeps the scale and drops the shift.

**If they push on "so it can learn the identity":**

> For one distribution, yes. Set gamma to the input's standard deviation and beta to its mean, and the layer returns that input unchanged. The same gamma and beta won't invert a different input, so it's an identity for the distribution the layer settles into, not for every input.

Two wording notes. Say "mean zero and unit variance", not "(0, 1)" — in English that reads as an interval. And "scale and shift" is the standard pair; "scale and offset" or "gain and bias" also work, but stay with one.

## eps

`sqrt(var + eps)` guards the division when the variance is zero. Without it, a constant input produces `nan`:

```
LayerNorm(zeros)                 -> [0., 0., 0., 0.]
LayerNorm(zeros, eps=0.0)        -> [nan, nan, nan, nan]
```

Defaults are not uniform, and this is worth knowing precisely:

| Module | `.eps` |
|---|---|
| `nn.LayerNorm` | 1e-5 |
| `nn.BatchNorm1d` | 1e-5 |
| `nn.RMSNorm` | **`None`** |

`None` does not mean zero. On an input whose `mean(x**2)` underflows to 0, `nn.RMSNorm` returned `2.896e-27`, matching a manual computation with the dtype epsilon (1.19e-07 for float32) exactly, while both a manual no-eps version and an explicit `eps=0.0` returned `inf` and `nan`.

## RMSNorm

Divides by the root mean square and **does not subtract the mean**. It has `gamma` and no `beta`.

Measured on `[10, 10, 10, 14]`:

| | output | output mean |
|---|---|---|
| LayerNorm | `[-0.577, -0.577, -0.577, 1.732]` | 0.0 |
| RMSNorm | `[0.898, 0.898, 0.898, 1.257]` | 0.988 |

LayerNorm recentres, RMSNorm only rescales. Parameter lists confirm it: `nn.LayerNorm(3)` has `['weight', 'bias']`, `nn.RMSNorm(3)` has `['weight']`.

It is cheaper, drops nothing measurable in practice, and is standard in the LLaMA family.

## Why normalization helps

Give both layers of the answer. The original BatchNorm paper argued it reduces *internal covariate shift*, the drift in each layer's input distribution as the layers below it update. Later work, notably Santurkar et al. (2018), found that effect is not the main mechanism, and attributes the benefit to a smoother loss landscape that tolerates larger learning rates.

Saying "the textbook answer is X, the current consensus is Y" is the senior signal here. Claiming internal covariate shift as settled fact is not.

## Pre-norm and post-norm

- **Post-norm** (original paper): `x = LN(x + sublayer(x))`
- **Pre-norm** (GPT-2 onward, and what `11_transformer` uses): `x = x + sublayer(LN(x))`

Pre-norm leaves an unnormalized path from input to output, so gradients reach early layers directly. It trains deep stacks without a warmup schedule. Post-norm needs one.
