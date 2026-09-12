# Linear regression

Linear regression predicts a continuous number: pred = w·x + b.
Logistic regression takes the same score and squashes it into a probability. That sigmoid is the only structural difference.

## Example

One feature, x = 2. Weight w = 3, bias b = 1.
The prediction is 3·2 + 1 = 7.
If the true value is y = 5, the error is 7 - 5 = 2, and the squared error is 4.
The gradient with respect to the prediction is 2·(pred - y) = 4. It is positive, so gradient descent lowers w and b.

## Formulas

- Prediction: pred = Xw + b. X is (n, d), pred is (n,).
- Mean squared error: MSE = mean((pred - y)²).
- Root mean squared error: RMSE = sqrt(MSE). It is in the same units as y, which is why it is the number people report.
- Mean absolute error: MAE = mean(|pred - y|). Less sensitive to outliers than MSE.
- R²: 1 - SS_res / SS_tot. It says how much better the model is than predicting the mean of y.

## Gradient derivation

L = mean((pred - y)²), with pred = Xw + b. Write r = pred - y.

1. dL/dpred = 2r/n for the mean over n samples.
2. dpred/dw = X, so dL/dw = 2·Xᵀr/n.
3. dpred/db = 1, so dL/db = 2·mean(r).

Some write the loss with a ½ in front so the 2 cancels. Either is fine, as long as the code matches what was written.

Checked against autograd: the analytic dw agrees to 2.1e-9 and db to 3.1e-8.
Checked by finite differences on one weight: -2.42059247 numerically, -2.42059247 analytically.

Compare with logistic regression: there dL/dz is p - y, here dL/dpred is 2(pred - y)/n. Both are "error times input", which is why the two training loops look almost identical.

## The closed form

Linear regression has an exact solution, which logistic regression does not. This is a standard follow-up.

Add a column of ones to X to absorb the bias, then solve the normal equation:

θ = (XᵀX)⁻¹ Xᵀy

```python
Xb = np.hstack([X, np.ones((len(X), 1))])
theta = np.linalg.solve(Xb.T @ Xb, Xb.T @ y)     # not inv(), solve() is stabler
```

On a 3-feature problem with true weights [2, -1, 0.5] and intercept 0, it recovers [2.0263, -0.9963, 0.5131, -0.004]. `np.linalg.lstsq` gives the same answer.

Points to make about it:
- It costs O(nd² + d³). With many features, gradient descent is cheaper.
- XᵀX is singular when features are collinear. Ridge (adding λI) fixes that, and `lstsq` handles it too.
- Gradient descent is what you use when d is large, when data streams in, or when the model is not linear.

## MSE or RMSE as the training loss

Train on MSE, report RMSE. The reasons, all measured:

- `sqrt(mse)` has a `nan` gradient at exactly zero error, because d(sqrt(u))/du is 1/(2·sqrt(u)). Errors of 1.0, 0.01 and 1e-4 all give gradient 1.0, and error 0.0 gives nan. It is a cliff at one point, not a gradual blow-up.
- A weighted average of per-batch RMSE is not the dataset RMSE, because the root is not linear. Errors [1, 1, 1, 5] in two batches give batch RMSEs of 1.0 and 3.6056, averaging to 2.3028, where the true RMSE is 2.6458. So accumulating `sqrt(mse)` per batch prints a number that is not the epoch RMSE.
- `sqrt(mse)` does still converge, and here it converged faster: both losses reach RMSE 0.1067 with the same weights, but sqrt(mse) needed 300 epochs where mse needed 2000 at the same learning rate. MSE's gradient norm shrinks with the error (4.60, 0.4477, 0.0350) while sqrt(mse) stays near 1 (1.0053, 0.9055, 0.1618), so it acts like a normalized gradient.

If asked, say that last point rather than calling sqrt(mse) wrong. The reasons to avoid it are the nan at zero and the per-batch averaging, not convergence.

## Practice plan

Two versions, the same shape as the logistic regression drill.

**Version 1, simplified.** `w` and `b` as tensors with `requires_grad=True`, full-batch forward, `F.mse_loss`, `loss.backward()`, manual update inside `torch.no_grad()`, then `w.grad.zero_()`. Return `w, b`. This is the version that lines up with the hand-derived gradient above.

**Version 2, industry convention.** Dataset, DataLoader, `nn.Module`, an optimizer, `model.train()`, and a separate eval pass under `model.eval()` with `torch.no_grad()`. Train on MSE, report RMSE.

Then check version 1's `dw` against autograd at the same weights, exactly as in `01_logreg/notes.md`.

## Code: version 2, industry convention

```python
class MyDataset(Dataset):
    def __init__(self, X, y):
        self.X = X.float()
        self.y = y.float()
    def __len__(self):
        return len(self.X)
    def __getitem__(self, idx):
        return self.X[idx], self.y[idx]

class MyLinearRegression(nn.Module):
    def __init__(self, dim):
        super().__init__()
        self.linear = nn.Linear(dim, 1)
    def forward(self, x):
        return self.linear(x).squeeze(-1)      # (B, 1) -> (B,), matching the targets

def train(X, y, lr, n_epochs):
    dataset = MyDataset(X, y)
    loader = DataLoader(dataset, batch_size=32, shuffle=True)

    model = MyLinearRegression(X.shape[-1])
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)

    model.train()                              # training mode: affects dropout and batchnorm
    for epoch in range(n_epochs):
        total_loss = 0.0
        for xb, yb in loader:
            pred = model(xb)
            loss = F.mse_loss(pred, yb)        # train on MSE

            optimizer.zero_grad()              # zero, compute, step
            loss.backward()
            optimizer.step()

            total_loss += loss.item() * len(xb)

        if epoch % 10 == 0:
            print(f"epoch: {epoch}, mse: {total_loss / len(dataset)}")

    return model
```

Evaluation, with the root taken last:

```python
model.eval()
with torch.no_grad():
    pred = model(X)
    rmse = torch.sqrt(((pred - y) ** 2).mean())
    mae = (pred - y).abs().mean()
```

Because total_loss accumulates MSE, `sqrt(total_loss / len(dataset))` is the epoch RMSE. That is the other reason to accumulate MSE rather than RMSE.

## Pitfalls

- **`torch.sqrt((pred - y) ** 2).mean()` is MAE, not RMSE.** The root of a square is the absolute value. For pred [1, 2, 3] and y [1.5, 1, 5] it gives 1.1667, which is exactly the MAE, where RMSE is 1.3229. Write `torch.sqrt(((pred - y) ** 2).mean())`: aggregate first, root last.
- **Do not train on `sqrt(mse)`.** See the section above.
- **Use a regression target for a regression demo.** Two blobs labelled 0 and 1 are classification data. Fitting a line to them gives a number, but it measures nothing meaningful. Use `y = X @ w_true + noise`, then check the learned weights against `w_true`.
- **`model.train()` does not "turn on batchnorm".** It sets training mode, which is what dropout and batchnorm read. This comment has now been copied into four files.
- **Standardize the features** when their scales differ. Gradient descent on raw features with wildly different ranges converges slowly, and weight decay then penalizes them unevenly.
