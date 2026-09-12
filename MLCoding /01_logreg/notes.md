# Logistic regression

Logistic regression predicts the probability that a sample is positive, such as P(click).

## Example

One feature, x = 1. Weight w = 2, bias b = -1.
The score is z = w·x + b = 1.
The probability is p = σ(1) = 0.73.
If the true label is y = 1, the loss is -log(0.73) = 0.31.
The gradient with respect to z is p - y = -0.27.
It is negative, so gradient descent increases w and b, which pushes p toward 1.

## Formulas

- Sigmoid: σ(z) = 1 / (1 + e^(-z)).
- Prediction: p = σ(Xw + b). X is (n, d), w is (d,), p is (n,).
- Binary cross-entropy (BCE): L = -mean[ y·log(p) + (1 - y)·log(1 - p) ].
- Gradient with respect to z for one sample: p - y. The sigmoid and the log cancel into this simple form.
- Gradients of the mean loss: dw = Xᵀ(p - y) / n and db = mean(p - y).
- L2 regularization adds 0.5·λ·‖w‖² to the loss and λ·w to dw. The bias is not regularized.
- Gradient descent step: w ← w - lr·dw and b ← b - lr·db.

## Gradient derivation

Write z = w·x + b, p = σ(z), and L = -(y·log(p) + (1-y)·log(1-p)) for one sample.

1. dL/dp = -(y/p - (1-y)/(1-p)). Put it over one denominator: (p - y) / (p(1-p)).
2. dp/dz = p(1-p). That is the sigmoid's derivative.
3. dL/dz = (p - y)/(p(1-p)) · p(1-p) = p - y. The p(1-p) cancels.
4. dz/dw = x, so dL/dw = (p - y)·x for one sample. dz/db = 1, so dL/db = p - y.
5. The mean loss over n samples gives dw = Xᵀ(p - y)/n and db = mean(p - y).
6. L2 adds 0.5·λ·‖w‖² to the loss, so dw gains λ·w. The bias is left out.

Checked at z = 0.7 with y = 1: the finite difference gives -0.33181223, and p - y gives -0.33181223.

The cancellation in step 3 is the point worth saying out loud. It is why the code never computes the sigmoid's derivative separately.

## Numerical stability

For z = -1000, e^(-z) = e^1000 overflows.
The fix is to only ever exponentiate a non-positive number.
Let e = e^(-|z|), which is always between 0 and 1.
For z ≥ 0, σ(z) = 1 / (1 + e).
For z < 0, σ(z) = e / (1 + e).
If p is exactly 0 or 1, log(p) is -inf. Clip p to [eps, 1 - eps] before the log.

## Checking a gradient

Finite differences give the gradient without calculus: (L(w + h) - L(w - h)) / 2h with a small h such as 1e-6.
If your analytic gradient disagrees with it, the gradient code has a bug.

## Pitfalls

- If y has shape (n, 1) and p has shape (n,), then p - y broadcasts to an (n, n) matrix. There is no error. Keep both 1-D.
- Forgetting the division by n makes the step size depend on the dataset size.
- Regularizing the bias shrinks the base rate for no benefit.

## Practice plan

Two passes, PyTorch first, then numpy with the gradient derived by hand.

**Pass 1, PyTorch (about 15 minutes).** `nn.Linear(d, 1)`, `BCEWithLogitsLoss`, an optimizer, and the training loop from drill 04. autograd supplies the gradient. This pass drills the API, not the calculus.

**Pass 2, numpy (about 20 minutes).** Derive dL/dw by hand using the section above, then fill in `logreg.py` and run `.venv/bin/python -m pytest 01_logreg -q`. The finite-difference test is what checks the derivation.

**Cross-check (about 5 minutes).** Use the same X, y, and the same starting w and b for both. Compare numpy's `(dw, db)` against torch's `.grad` after `loss.backward()`.

```python
loss = F.binary_cross_entropy_with_logits(Xt @ wt + bt, yt) + 0.5 * l2 * (wt ** 2).sum()
loss.backward()          # compare wt.grad with  X.T @ (p - y) / n + l2 * w
```

The two agree. Measured maximum absolute difference with l2 = 0.1: 8e-10.
