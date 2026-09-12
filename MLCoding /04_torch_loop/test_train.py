import math

import pytest
import torch
from torch import nn

from train import MLP, evaluate, make_loader, train


def circle_data(n=2000, seed=0):
    g = torch.Generator().manual_seed(seed)
    X = torch.rand(n, 2, generator=g) * 4 - 2
    y = ((X**2).sum(dim=1) < 2.0).float()
    return X, y


def record_forward_calls(model):
    seen = []
    model.register_forward_hook(lambda m, i, o: seen.append((m.training, torch.is_grad_enabled())))
    return seen


def test_mlp_output_shape():
    model = MLP(2, 16)
    assert model(torch.randn(7, 2)).shape == (7,)


def test_make_loader():
    X, y = circle_data(n=1000)
    loader = make_loader(X, y, batch_size=300, shuffle=False)
    assert len(loader) == math.ceil(1000 / 300)
    xb, yb = next(iter(loader))
    assert xb.shape == (300, 2) and yb.shape == (300,)


def test_train_learns():
    torch.manual_seed(0)
    X, y = circle_data()
    model = MLP(2, 32, dropout=0.0)
    losses = train(model, make_loader(X, y, 64, shuffle=True), epochs=30, lr=1e-2)
    assert len(losses) == 30
    assert losses[-1] < 0.5 * losses[0]
    _, acc = evaluate(model, make_loader(X, y, 256, shuffle=False))
    assert acc > 0.93


def test_train_uses_train_mode_and_grad():
    torch.manual_seed(0)
    X, y = circle_data(n=200)
    model = MLP(2, 16)
    model.eval()  # train() must switch it back itself
    seen = record_forward_calls(model)
    train(model, make_loader(X, y, 50, shuffle=True), epochs=1, lr=1e-3)
    assert seen and all(training and grad for training, grad in seen)


def test_evaluate_is_eval_mode_no_grad_and_read_only():
    torch.manual_seed(0)
    X, y = circle_data(n=1000)
    model = MLP(2, 16, dropout=0.5)
    seen = record_forward_calls(model)
    before = [p.detach().clone() for p in model.parameters()]
    loader = make_loader(X, y, 300, shuffle=False)
    loss1, acc1 = evaluate(model, loader)
    loss2, acc2 = evaluate(model, loader)
    assert seen and all(not training and not grad for training, grad in seen)
    assert loss1 == pytest.approx(loss2) and acc1 == pytest.approx(acc2)
    for p, b in zip(model.parameters(), before):
        assert torch.equal(p, b)


def test_evaluate_weights_by_samples():
    torch.manual_seed(0)
    X, y = circle_data(n=1000)
    model = MLP(2, 16)
    loss, acc = evaluate(model, make_loader(X, y, 300, shuffle=False))  # last batch has 100
    model.eval()
    with torch.no_grad():
        logits = model(X)
        expected_loss = nn.BCEWithLogitsLoss()(logits, y).item()
        expected_acc = ((logits > 0).float() == y).float().mean().item()
    assert loss == pytest.approx(expected_loss, rel=1e-5)
    assert acc == pytest.approx(expected_acc)
