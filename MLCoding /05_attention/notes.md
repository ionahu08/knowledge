# Attention and multi-head attention

Attention computes each position's output as a weighted average of the other positions.
The weights depend on how well the positions match.

## Example

A user watched three videos. Each video is a vector.
To build the output for video 3, video 3 asks a question: its query vector q₃.
Every video offers a label for matching: its key vector kⱼ.
The match score of video j is q₃·kⱼ.
Softmax turns the three scores into three weights that sum to 1.
The output is the weighted sum of the videos' value vectors vⱼ.

## Formula

Attention(Q, K, V) = softmax(QKᵀ / √d) V

- Q is (Lq, d), K is (Lk, d), V is (Lk, dv).
- QKᵀ is the (Lq, Lk) matrix of scores. Row i holds query i's scores against every key.
- Softmax runs over the last axis, the keys.
- The output is (Lq, dv).

Why divide by √d: the dot product of two random d-dimensional vectors with unit-variance entries has variance d.
Large scores make the softmax put almost all the weight on one key, and its gradients vanish.
Dividing by √d brings the scores back to unit scale.

## Masks

A padding mask blocks keys that are padding. Its shape is (B, Lk). It broadcasts as (B, 1, 1, Lk).
A causal mask lets position i see only positions 0..i. It is the lower triangle of an (L, L) matrix.
Set blocked scores to -inf before the softmax. Their weight then becomes exactly 0.
If every key in a row is blocked, the whole row is -inf and softmax returns NaN.

PyTorch uses opposite conventions in different places.
F.scaled_dot_product_attention treats True as "may attend".
nn.MultiheadAttention's key_padding_mask treats True as "padding, ignore".
Always check which one an API uses.

## Multi-head attention

With d_model = 16 and 4 heads, each head works on 4 dimensions.

1. Project x with W_q, W_k and W_v. Each is a Linear(d_model, d_model).
2. Split: (B, L, 16) → view as (B, L, 4, 4) → transpose to (B, 4, L, 4). The head axis must sit before L.
3. Run attention in every head at once.
4. Merge: transpose back to (B, L, 4, 4), then reshape to (B, L, 16).
5. Project with W_o.

Different heads can learn different kinds of match, such as same creator or same topic.

## Cost

The score matrix has Lq × Lk entries. Self-attention is O(L²·d) in time and O(L²) in memory.

## Pitfalls

- Reshaping (B, L, 16) straight to (B, 4, L, 4) without the transpose mixes up positions and heads. There is no error.
- After a transpose, the tensor is not contiguous. Use reshape, or call .contiguous() before view.
- Softmax over the wrong axis gives weights that sum to 1 over queries instead of keys.
