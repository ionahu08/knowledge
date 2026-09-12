# PyTorch training loop

Almost every PyTorch model is trained by the same loop. Only the model and the loss change.

## One training step

For each batch:

1. Forward: logits = model(x).
2. Loss: loss = loss_fn(logits, y).
3. optimizer.zero_grad().
4. loss.backward() computes the gradients.
5. optimizer.step() updates the parameters.

PyTorch adds new gradients onto the old ones on every backward call.
Without zero_grad, each step would use the sum of all past gradients.

## Train mode and eval mode

model.train() and model.eval() switch how some layers behave.
Dropout randomly zeroes activations in train mode. It does nothing in eval mode.
BatchNorm uses batch statistics in train mode and its running averages in eval mode.
eval() does not turn off gradients.

torch.no_grad() stops PyTorch from recording the computation graph. That saves memory and time.
no_grad() does not turn off dropout.
Evaluation needs both: model.eval() and torch.no_grad().
If evaluate() calls model.eval(), the next training epoch must call model.train() again.

## Loss for binary labels

nn.BCEWithLogitsLoss takes raw logits, not probabilities. It applies the sigmoid inside, in a numerically stable way.
Do not apply a sigmoid before it.
A logit > 0 means p > 0.5.

## Averaging over an epoch

1000 samples in batches of 300, 300, 300 and 100.
Say the batch losses are 0.5, 0.5, 0.5 and 0.9.
The mean of the batch means is (0.5 + 0.5 + 0.5 + 0.9) / 4 = 0.60.
The true per-sample mean is (0.5·900 + 0.9·100) / 1000 = 0.54.
To get the true mean, multiply each batch loss by its batch size, sum, and divide by the sample count.

## Pitfalls

- A final Linear(hidden, 1) outputs shape (B, 1). The labels are (B,). Squeeze the last dimension.
- Use loss.item() to accumulate a Python float. Adding up the loss tensors keeps every graph alive.
- Shuffle the training loader. Do not shuffle the evaluation loader.
- Labels for BCE must be floats, not ints.
