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
