# Softmax, cross-entropy and InfoNCE

Softmax turns a vector of scores into probabilities that sum to 1.
Cross-entropy is the loss for picking one correct class out of C.
InfoNCE is cross-entropy where the "classes" are the other samples in the batch.

## Softmax example

Logits [1, 2, 3].
Exponentiate: [2.72, 7.39, 20.09]. The sum is 30.19.
Divide by the sum: [0.09, 0.24, 0.67].

## Stability

Softmax does not change if you subtract the same constant from every logit in a row.
Subtract the row max. The largest exponent becomes e^0 = 1, so nothing overflows.
Logits [1000, 1000] become [0, 0], and softmax gives [0.5, 0.5].

log_softmax(z) = z - m - log Σ e^(z - m), where m is the row max. This is the log-sum-exp trick.
Do not compute log(softmax(z)). A probability that underflows to 0 gives log(0) = -inf.

## Cross-entropy

For one sample with correct class y: loss = -log p[y] = logsumexp(z) - z[y].
The batch loss is the mean over samples.
The gradient of the mean loss with respect to the logits is (softmax(z) - onehot(y)) / n.
Each row of that gradient sums to 0.

## InfoNCE example

Two users and the two videos they watched. User i and video i are a positive pair.
Each user and each video is a vector q[i] and k[i].
Build the 2 × 2 matrix of similarities q[i]·k[j]. The diagonal holds the positive pairs.
Each row is a 2-way classification: "which of these videos is mine?"
The loss is cross-entropy on each row with the target on the diagonal.

With q = k = [[1, 0], [0, 1]] and temperature 1, each row has logits [1, 0] and the loss is log(1 + e^-1) = 0.31.
With temperature 0.5, the logits become [2, 0] and the loss drops to log(1 + e^-2) = 0.13.

## InfoNCE formulas

- Normalize every row of q and k to length 1. The dot product is then cosine similarity, between -1 and 1.
- logits[i, j] = q[i]·k[j] / τ. τ is the temperature.
- loss = mean cross-entropy with target column i for row i.
- Symmetric version (CLIP): also compute the loss down the columns (k → q) and average the two.

## Temperature

A small τ makes the softmax sharper. The loss then concentrates on the hardest negatives.
A very small τ makes the logits huge, such as 1000 at τ = 0.001. The stable cross-entropy above handles that.

## Where it is used

InfoNCE trains contrastive models such as SimCLR and CLIP.
It also trains two-tower retrieval models, where the other items in the batch act as negatives.
