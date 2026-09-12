# MLP for multi-class classification

A multi-layer perceptron stacks Linear layers with a non-linearity between them.
Without the non-linearity, stacked Linear layers collapse into one Linear layer.

This is the first topic here with three things that logistic regression did not have: more than two classes, BatchNorm, and Dropout.

## From two classes to k classes

| | binary | k classes |
|---|---|---|
| output shape | (B,) one logit | (B, k) one logit per class |
| loss | `binary_cross_entropy_with_logits` | `cross_entropy` |
| label dtype | float | long (int64) |
| prediction | `logit > 0` | `logits.argmax(dim=1)` |
| probabilities | `sigmoid(z)` | `softmax(z, dim=1)` |

Both losses take **raw logits**. Both apply their own sigmoid or log_softmax internally, for numerical stability.

## The layer order

```
Linear -> BatchNorm -> ReLU -> Dropout
```

BatchNorm normalizes before the non-linearity squashes. Dropout goes last, so it drops activations rather than pre-activations.

## train() and eval() finally matter

With logistic regression, forgetting `model.train()` or `model.eval()` changed nothing, because a bare Linear layer behaves identically in both modes. Here it changes the numbers:

- Dropout zeroes activations in train mode, and does nothing in eval mode.
- BatchNorm uses the batch's own statistics in train mode, and its running averages in eval mode.

A consequence worth recognizing: **training loss often sits above validation loss** in a model like this. Dropout and batch statistics make the training pass harder than the evaluation pass. It looks alarming and it is normal.

## The split trap, measured

The data is built by concatenating one block per class. Slicing it without shuffling splits by class, not at random.

With 600 samples, 200 per class, and `val_ratio=0.2`:

```python
n_train = int(len(X) * (1 - val_ratio))     # 480, correct arithmetic
X_train, y_train = X[:n_train], y[:n_train] # but the data is still ordered
```

| | class 0 | class 1 | class 2 |
|---|---|---|---|
| training slice | 200 | 200 | 80 |
| validation slice | 0 | 0 | 120 |

The validation set is entirely class 2. Validation accuracy then answers only "does it recognize class 2", and it read 0.95 to 1.00 while meaning almost nothing. The curve looked healthy the whole way.

Two ways to fix it.

**A: shuffle the indices, then slice.** At the top of `train`, before computing `n_train`:

```python
perm = torch.randperm(len(X))      # 0..n-1 in random order
X, y = X[perm], y[perm]            # same permutation for both, so labels stay with their rows
```

**B: let `random_split` choose the indices.** This removes the slicing arithmetic entirely:

```python
dataset = MyDataset(X, y)
n_val = int(len(dataset) * val_ratio)
n_train = len(dataset) - n_val
train_set, val_set = random_split(dataset, [n_train, n_val],
                                  generator=torch.Generator().manual_seed(0))
```

Pass the `generator`. Without it the split comes from the global RNG and moves whenever a line above it draws a random number.

Measured class counts, as training / validation:

| | class 0 | class 1 | class 2 |
|---|---|---|---|
| no shuffle | 200 / **0** | 200 / **0** | 80 / 120 |
| fix A | 162 / 38 | 152 / 48 | 166 / 34 |
| fix B | 149 / 51 | 163 / 37 | 168 / 32 |

Neither split lands on exactly 160/40 per class, because random sampling does not divide evenly. That is fine. What matters is that no cell is zero.

The check to run once before training:

```python
print({c: int((y[:n_train] == c).sum()) for c in range(k)})
```

A zero in that line is the bug, and it is faster to read than a validation curve that looks healthy for the wrong reason. Prefer fix B: it is what the library is for.

## Code

Their version, with the shuffle added. Four things differ from the pasted draft: the `randperm` shuffle, `shuffle=False` on the validation loader, `drop_last=True` on the training loader, and validation accuracy actually reported.

```python
class MyDataset(Dataset):
    def __init__(self, X, y):
        self.X = X.float()      # features: float32
        self.y = y.long()       # class indices: int64, required by cross_entropy
    def __len__(self):
        return len(self.X)
    def __getitem__(self, idx):
        return self.X[idx], self.y[idx]


class MyMLP(nn.Module):
    def __init__(self, dim, hidden_dim1, hidden_dim2, dim_k, p):
        super().__init__()                            # first line, before any layer
        self.linear1 = nn.Linear(dim, hidden_dim1)
        self.batchnorm1 = nn.BatchNorm1d(hidden_dim1)
        self.linear2 = nn.Linear(hidden_dim1, hidden_dim2)
        self.batchnorm2 = nn.BatchNorm1d(hidden_dim2)
        self.linear3 = nn.Linear(hidden_dim2, dim_k)
        self.dropout = nn.Dropout(p)

    def forward(self, x):
        x = self.dropout(F.relu(self.batchnorm1(self.linear1(x))))
        x = self.dropout(F.relu(self.batchnorm2(self.linear2(x))))
        return self.linear3(x)                        # logits, not probabilities


def train(X, y, n_epochs, lr, val_ratio=0.2):
    perm = torch.randperm(len(X))                     # shuffle before slicing
    X, y = X[perm], y[perm]

    n_train = int(len(X) * (1 - val_ratio))
    n_val = len(X) - n_train
    train_loader = DataLoader(MyDataset(X[:n_train], y[:n_train]),
                              batch_size=32, shuffle=True, drop_last=True)
    val_loader = DataLoader(MyDataset(X[n_train:], y[n_train:]),
                            batch_size=32, shuffle=False)

    model = MyMLP(X.shape[-1], hidden_dim1=128, hidden_dim2=64, dim_k=3, p=0.2)
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)

    for epoch in range(n_epochs):
        # ---- train ----
        model.train()
        train_loss, n_seen = 0.0, 0
        for xb, yb in train_loader:
            loss = F.cross_entropy(model(xb), yb)     # logits in, long labels in
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            train_loss += loss.item() * len(xb)
            n_seen += len(xb)

        # ---- validate ----
        model.eval()
        val_loss, n_right = 0.0, 0
        with torch.no_grad():
            for xb, yb in val_loader:
                logits = model(xb)
                val_loss += F.cross_entropy(logits, yb).item() * len(xb)
                n_right += (logits.argmax(dim=1) == yb).sum().item()

        if epoch % 10 == 0:
            print(f"epoch {epoch}: train {train_loss / n_seen:.4f}, "
                  f"val {val_loss / n_val:.4f}, val acc {n_right / n_val:.3f}")

    return model
```

Measured on three Gaussian blobs in 3-D, 200 points each, 100 epochs at lr 1e-2:

```
epoch  0: train 0.3295, val 0.2878, val acc 0.892
epoch 50: train 0.1806, val 0.0966, val acc 0.967
epoch 90: train 0.1404, val 0.0896, val acc 0.967
```

Train loss sits above val loss at every printed epoch, as described earlier.
Final accuracy on all 600 points was 0.95, and per class it was 0.960, 0.905 and 0.985. Class 1 is the blob in the middle, so it is the one that loses points. Checking per class is what surfaces that; a single number hides it.

## Pitfalls

- **Returning `softmax(z)` from `forward`.** `cross_entropy` softmaxes again. On one example the loss reads 0.0949 from logits and 0.6113 from probabilities, and a second softmax flattens [0.9, 0.05, 0.05] to [0.543, 0.229, 0.229]. Return logits.
- **`F.softmax(x)` without `dim`** warns; `torch.softmax(x)` raises `TypeError`. Pass `dim=1` for (batch, classes).
- **`.int()` labels** raise `RuntimeError: expected target dtype to be Long or Byte, but got Int`. Use `.long()`.
- **Splitting class-ordered data by slicing**, as measured above.
- **`nn.BatchNorm1d` with a batch of one** raises `ValueError: Expected more than 1 value per channel when training`. Use `drop_last=True` on the training loader.
- **`nn.Module` boilerplate:** the base class, `super().__init__()` as the first line, and capitalised layer names (`nn.Linear`, not `nn.linear`). See `numpy-reference.md` Part 2.
- **`axis=` works on tensor methods** (`t.argmax(axis=1)`) but not in `torch.nn.functional` (`F.softmax(t, axis=1)` raises TypeError). Use `dim=` everywhere in torch.
