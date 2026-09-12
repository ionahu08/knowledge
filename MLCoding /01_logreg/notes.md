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

## Code: PyTorch, three versions

Version A keeps the parameters by hand. It shows the mechanics, and it is the one that lines up with the numpy pass.

```python
def logistic_regression(X, y, n_epochs, lr):
    # X.shape: (n, dim),  y.shape: (n,)
    w = torch.zeros(X.shape[-1], requires_grad=True)
    b = torch.zeros(1, requires_grad=True)

    for epoch in range(n_epochs):
        z = X @ w + b                                          # (n,)
        loss = F.binary_cross_entropy_with_logits(z, y)        # logits in, no sigmoid first

        loss.backward()                                        # fills w.grad and b.grad
        with torch.no_grad():                                  # the update must not be recorded
            w -= lr * w.grad
            b -= lr * b.grad
        w.grad.zero_()                                         # backward accumulates, so clear
        b.grad.zero_()

    return w, b                                                # hand back what was trained
```

On 200 points with labels `(x0 + x1) > 0`, 1000 epochs at lr 0.01: loss 0.2893, accuracy 0.975, w = [1.347, 1.296], b = -0.127.

Version B is the idiomatic one: Dataset, DataLoader, nn.Module, and an optimizer.

```python
class MyDataset(Dataset):
    def __init__(self, X, y):
        self.X = X.float()
        self.y = y.float()
    def __len__(self):
        return len(self.X)
    def __getitem__(self, idx):
        return self.X[idx], self.y[idx]

class MyLogisticRegression(nn.Module):
    def __init__(self, dim):
        super().__init__()
        self.linear = nn.Linear(dim, 1)
    def forward(self, x):
        return self.linear(x).squeeze(-1)      # (B, 1) -> (B,), matching the labels

def train(X, y, lr, n_epochs):
    dataset = MyDataset(X, y)
    loader = DataLoader(dataset, batch_size=32, shuffle=True)

    model = MyLogisticRegression(X.shape[-1])
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)

    model.train()                              # training mode: affects dropout and batchnorm
    for epoch in range(n_epochs):
        total_loss = 0.0                       # reset every epoch
        for xb, yb in loader:
            z = model(xb)
            loss = F.binary_cross_entropy_with_logits(z, yb)

            optimizer.zero_grad()              # zero, then compute, then step
            loss.backward()
            optimizer.step()

            total_loss += loss.item() * len(xb)   # weight by batch size, the last batch is smaller

        if epoch % 10 == 0:
            print(f"epoch: {epoch}, loss: {total_loss / len(dataset)}")

    return model
```

Evaluation is a separate mode, and needs both switches:

```python
model.eval()
with torch.no_grad():
    prob = torch.sigmoid(model(X))             # (n,)
    acc = ((prob > 0.5).float() == y).float().mean()
```

On two Gaussian blobs centred at (2, 2) and (-2, -2), 100 epochs at lr 1e-3: loss falls 0.4371 to 0.1770, accuracy 1.0, weight = [0.306, 0.681], bias = -0.386.

The two accuracies are not comparable. The datasets differ, and blobs that far apart are close to linearly separable, so 1.0 says the wiring works rather than that the model is good.

Order of the three optimizer lines, which is where this went wrong once: zero, compute, step. Calling `zero_grad()` after `backward()` erases the gradients before `step()` ever sees them, and the model does not move at all.

Version C adds a validation split to version B. Six changes, and one of them is easy to miss.

```python
from torch.utils.data import Dataset, DataLoader, random_split

def train(X, y, lr, n_epochs, val_ratio=0.2):
    dataset = MyDataset(X, y)

    n_val = int(len(dataset) * val_ratio)
    n_train = len(dataset) - n_val
    train_set, val_set = random_split(dataset, [n_train, n_val])

    train_loader = DataLoader(train_set, batch_size=32, shuffle=True)
    val_loader = DataLoader(val_set, batch_size=64, shuffle=False)   # no shuffle, larger batch

    model = MyLogisticRegression(X.shape[-1])
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)

    for epoch in range(n_epochs):
        # ---- train ----
        model.train()                       # inside the loop now: eval() ran at the end of the last epoch
        total_loss = 0.0
        for xb, yb in train_loader:
            z = model(xb)
            loss = F.binary_cross_entropy_with_logits(z, yb)
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            total_loss += loss.item() * len(xb)
        train_loss = total_loss / n_train   # divide by the training count, not the whole dataset

        # ---- validate ----
        model.eval()
        val_total = 0.0
        with torch.no_grad():               # both switches: eval mode and no grad
            for xb, yb in val_loader:
                z = model(xb)
                val_total += F.binary_cross_entropy_with_logits(z, yb).item() * len(xb)
        val_loss = val_total / n_val

        if epoch % 10 == 0:
            print(f"epoch {epoch}, train {train_loss:.4f}, val {val_loss:.4f}")

    return model
```

**Why `model.train()` has to move inside the loop.** The validation pass ends with the model in eval mode. Without `model.train()` at the top of the next epoch, the model trains in eval mode for the rest of the run. It matters the moment the model contains dropout or batchnorm, and a linear model hides the bug.

Measured on 100 points split 80/20, 100 epochs at lr 1e-3, with `torch.manual_seed(0)` before the call: train falls from 0.6168 at epoch 0 to 0.3188 at epoch 90, and val falls from 0.5327 to 0.2542.
Val sitting below train is not a red flag here. There are only 20 validation points, drawn from two well-separated blobs.

Two gotchas in this version:

- **`random_split` without a generator draws from the global RNG.** It is reproducible only as long as nothing else in the program consumes randomness first. Calling it three times in a row gave val indices starting [5, 9, 14, ...], then [13, 21, 26, ...], then [1, 3, 6, ...], because each call advanced the global state. Pass `generator=torch.Generator().manual_seed(0)` and the split stops depending on anything around it. Two runs with that generator gave identical indices.
- **`val_ratio=0` raises `ZeroDivisionError`** at `val_total / n_val`. Guard it, or require a non-zero ratio.

Two things this version sets up but does not yet do:

- The val loss is computed and then discarded. Its purpose is to be acted on: stop early when it stops improving, or keep the weights from the epoch where it was lowest.
- The final accuracy is measured on all of X, validation points included, so it is not a clean held-out number. Evaluate on `val_loader`, or hold out a third split for the final test.

## PyTorch follow-up questions

Three questions that chain together. Every message quoted here came from running the code.

**1. Why must `w -= lr * w.grad` sit inside `torch.no_grad()`?**

Without it the update raises immediately:
`RuntimeError: a leaf Variable that requires grad is being used in an in-place operation.`
It is not a silent corruption that surfaces on the next backward. autograd blocks the write, because the stored value of w is needed to compute gradients.
Inside `no_grad` the update is not recorded. w stays a leaf, keeps `requires_grad=True`, and keeps its `.grad`.

The out-of-place form fails in two other ways, and knowing them is what makes the answer solid:

| Written as | What happens |
|---|---|
| `w = w - lr * w.grad` outside no_grad | w becomes a non-leaf with `grad_fn=SubBackward0`. Its `.grad` is None, so the next `w.grad.zero_()` raises AttributeError. The graph also grows every epoch. |
| `w = w - lr * w.grad` inside no_grad | w is a leaf again, but `requires_grad` is False. The next backward raises `RuntimeError: element 0 of tensors does not require grad and does not have a grad_fn`. |

So the update must be in-place, and inside `no_grad`.

**2. Why zero the gradients?**

backward adds into `.grad` rather than replacing it. Two backward calls without zeroing gave exactly twice the gradient: `[0.1641, 0.2598]` then `[0.3283, 0.5195]`.
Skip the zeroing and every epoch adds another copy, so the effective learning rate climbs.
The accumulation is deliberate: it lets several small batches add up to one large batch before stepping.

**3. Why can `.zero_()` sit outside `no_grad`?**

`w.grad` is an ordinary tensor: `w.grad.requires_grad` is False and `w.grad.is_leaf` is True.
Writing to it is not part of w's graph, so there is nothing for autograd to track.
`w.grad = None` is the other common form, and it is what `optimizer.zero_grad(set_to_none=True)` does.

## Saying it in English

Short spoken answers. Two or three sentences each is enough.

**"Why does the update have to be inside `torch.no_grad()`?"**

> `w` is a leaf tensor with `requires_grad=True`. Autograd needs its current value for the backward pass, so it won't let me modify it in place while it's recording. It raises "a leaf Variable that requires grad is being used in an in-place operation". `no_grad` turns the recording off for those two lines, so the update goes through, and `w` stays a leaf that keeps its `.grad`.

**"What if you wrote `w = w - lr * w.grad` instead?"**

> Then `w` isn't a leaf any more, it's the output of a subtraction. Its `.grad` stops being filled in, and the graph from every epoch stays alive. If I do that inside `no_grad`, `w` comes back as a leaf but with `requires_grad=False`, so the next backward call fails.

**"Why do you zero the gradients?"**

> Backward accumulates into `.grad`, it doesn't overwrite it. If I don't zero them, the second epoch steps with the sum of two gradients, so my effective learning rate keeps growing. The accumulation is deliberate, though. It's how you split one large batch into several small ones.

**"Why is `zero_()` outside the `no_grad` block?"**

> Because `.grad` is just a plain tensor. It has `requires_grad=False`, so writing to it isn't tracked in the first place. There's nothing to protect. In real code I'd call `optimizer.zero_grad()`, or set `w.grad = None`.

Vocabulary worth having ready:

| English | 中文 |
|---|---|
| leaf tensor | 叶子张量 |
| in-place update | 原地更新 |
| autograd records / tracks the operation | autograd 记录这个操作 |
| the computation graph stays alive | 计算图没有被释放 |
| gradients accumulate into `.grad` | 梯度累加到 `.grad` 上 |
| it overwrites / it adds into | 覆盖 / 累加 |
| the effective learning rate grows | 等效学习率变大 |
| it raises a RuntimeError | 会抛 RuntimeError |
