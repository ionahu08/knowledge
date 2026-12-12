# Q&A: Part 08 - special topics

**Purpose:** Append-only record of questions from this part's modules.

---

## Q&A Entries (Chronological)

*2026-10-04. Paper reading: Zhang et al., "Wukong: Towards a Scaling Law for Large-Scale Recommendation", ICML 2024 (`papers/`). The user read the paper and asked questions as they came up. Consolidated in core 8.3.*

### 145. What a scaling law is

> **Q:** Cool first of all, I don't undersatnd waht is scaling law, please explain.

A scaling law is a predictable rule that links how much you spend on a model to how good the model gets. "Spend" means compute, parameters or training data. "Predictable" means you can draw the line before you pay for the next step.

Two model families, each starting at 10% error, each given 4x more compute at a time:

| Compute | Model A error | Model B error |
|---|---|---|
| 1x | 10.0% | 10.0% |
| 4x | 9.0% | 9.0% |
| 16x | 8.1% | 8.9% |
| 64x | 7.3% | 8.9% |

Model A follows a scaling law. Each 4x cuts the error by the same 10% of what is left, so 256x can be predicted at about 6.6%. Model B improves once and then stays flat, so further spending is wasted.

> **SUPERSEDED in part (2026-12-07):** the next paragraph says each multiple buys "a fixed amount" of quality, which would be a straight line against log(compute). Model A loses a fixed fraction instead, 10% of what is left, so its steps shrink (1.0, 0.9, 0.8 points) and its points lie close to, not exactly on, a straight line. Core 8.3 now states the rule as a fixed proportion.

The usual form: every time resources are multiplied by a fixed factor, quality improves by a fixed amount. So quality against resources on a log scale is a straight line.

It matters for three reasons:
1. You can predict before you spend. Train small models cheaply, fit the line, then estimate the large one.
2. You can justify investment. If the line keeps going, more compute is a safe bet. If it has flattened, the money should go elsewhere.
3. You can compare architectures. The better architecture at scale is the one whose line stays straight longest.

Kaplan et al. (2020) showed this for language models. It is an empirical observation, not a proof.

In Wukong's Table 5 (relative LogLoss, more negative is better), Wukong goes from -0.35 at 0.53 GFLOP to -0.76 at 108 GFLOP, about 0.1% per 4x compute. DLRM reaches -0.37 at 31 GFLOP and is -0.36 at 71 GFLOP, so it has flattened. The paper's title claims Wukong is a recommendation architecture that behaves like Model A.

*Source: Kaplan et al. 2020; Wukong Sec. 7.2, Fig. 1, Table 5*

### 146. "Two orders of magnitude" and GFLOP

> **Q:** What does it mean by "two orders of magnitutes" and "GFLOP" in the below sentence
>
> "The results show that Wukong retains its superiority in quality over state-of-the-art models, while holding the scaling law across two orders of magnitude in model complexity, extending beyond 100 GFLOP/example, where prior arts fall short."

One order of magnitude is a factor of 10, so two orders is a factor of 100. Here it means Wukong keeps improving from about 1 to over 100 GFLOP/example. Table 5 actually spans 0.53 to 108, about 200x.

GFLOP is one billion floating-point operations. One FLOP is one multiply or one add. GFLOP/example is the compute needed to process one training example.

To make the unit concrete: a dot product of two 64-dim embeddings is 64 multiplies plus 63 adds, about 128 FLOP. One DCNv2 cross layer (core 4.5) is a 300 x 300 matrix times a 300-dim vector, 90,000 multiply-adds, about 180,000 FLOP. At 100 GFLOP/example, Wukong spends about 500,000 times that per example.

> **SUPERSEDED in part (2026-12-07):** the 300 x 300 layer is the full-rank form. The cross layer that ships is rank 32 (core 4.5): 2 x 300 x 32 = 19,200 weights, about 38,400 FLOP.

The paper measures size in GFLOP/example for three reasons:
1. It measures compute, not parameters. Most parameters are embedding tables, and lookups use almost no compute. Wukong's tables are fixed at 627B parameters in every run, so parameters barely change while compute changes 200x.
2. It does not depend on hardware or batch size.
3. It matches the LLM scaling-law work, which also plots quality against compute.

FLOP is a count. FLOPS (with S) is operations per second, a speed, used to rate hardware.

"Prior arts fall short" means the other models stop improving before reaching that range.

*Source: Wukong abstract, Sec. 7.1.2, Table 5*

### 147. "Multiple complex input sources"

> **Q:** "Furthermore, foundational models (Bommasani et al., 2021) need to operate at scale to handle larger and multiple complex input sources at the same time." what does the "multiple complex input scores" refer to, could you give me an example ?

The paper says "sources". It means one model receives many different types of data at once, often from many products. The paper does not list them; the examples below are an interpretation.

A foundation model is one large model trained once and reused for many tasks. In recommendation, it is one large ranking model shared by many products. Possible inputs at once:

| Input source | Form | Why complex |
|---|---|---|
| Watch history on a short-video product | sequence of video IDs | variable length, order matters |
| Ad clicks on another product | sequence of ad IDs | different product and behavior |
| Post text | text embedding | dense, different modality |
| Thumbnail | image embedding | another modality |
| Follow graph | IDs of followed accounts | relational |
| Context | time, device, location | small dense features |

Why this needs scale:
1. More sources means more features. The paper's internal dataset has 720 features; Criteo has 39.
2. More features means far more combinations. 39 features give 741 pairs; 720 features give 258,840 pairs, about 350x more.
3. So the interaction part of the model must grow. Bigger embedding tables do not help, because a table stores each feature better but does not combine features.

Example of a pattern only visible across sources: the user watches cooking videos in the evening and clicked a kitchenware ad yesterday, so a cooking video with a product tag fits now.

Section 8 of the paper proposes training one large multi-task foundation model and distilling it into small models for serving.

*Source: Wukong Sec. 1, Table 1, Sec. 8*

### 148. Why a model must also downscale

> **Q:** "a DLRS that can both upscale and downscale effectively" whey also need downscale?

A company runs many models at many sizes, not one model at one size. So the paper wants one architecture that is good when small, not only when huge.

Four reasons small versions are needed:
1. Different products have different data sizes. A huge model on a million examples overfits.
2. Serving has a latency budget. Ranking gets 100ms for 100 candidates (core 6.3), so the served model must be small.
3. A scaling law is fitted on small models. If small versions are poor or unstable, the line is not straight and the prediction fails.
4. Distillation needs a small student, and the same architecture makes the transfer simpler.

Some architectures work at only one end. At large scale in Table 5, DCNv2's loss exploded and MaskNet ran out of memory. So the paper tests both ends: six public datasets in Section 6 (Frappe has 0.29M examples; models use about 1-100 MFLOP), and the internal 146B dataset in Section 7 (up to 108 GFLOP). The conclusion states the goal: "a backbone from small vertical models to large foundational models".

*Source: Wukong Sec. 1, Sec. 6, Sec. 7, Sec. 8, Sec. 9*

> **SUPERSEDED in part, 2026-12-12.** "Models use about 1-100 MFLOP" does not match the paper. Table 3
> gives Wukong 9.08 MFLOP (MicroVideo) to 173.73 MFLOP (Criteo) on the six public datasets. Corrected
> in core A5.7.

### 149. Sparse scaling is not the only way to scale

> **Q:** "To date, the primary trend of DLRS up-scaling is through sparse scaling, i.e., expanding the sizes of embedding tables (more rows and/or higher dimensions) for less collision and better expressiveness. Consequently, DLRS have reached trillions of parameters (Kang et al., 2020; Mudigere et al., 2021; Lian et al., 2021) with embedding tables dominating the parameter count."
>
> Not ly sparse scaling right? I think also can make the model deeper but not only wider?

Correct, and the paper agrees. Scaling the dense part is called dense scaling, and it is what Wukong does. The sentence says sparse scaling was the main trend, not the only option.

| | Sparse scaling | Dense scaling |
|---|---|---|
| What grows | embedding tables | interaction layers and MLPs |
| "More rows" | more IDs get their own row | - |
| "Wider" | longer vector per ID | more neurons per layer |
| "Deeper" | - | more layers |
| Compute per example | almost unchanged | grows with size |

Collision: 1 billion user IDs hashed into 100 million rows puts about 10 users in each row. They share one embedding, so the model cannot tell them apart. More rows means less sharing.

Industry chose sparse scaling for two reasons:
1. A lookup is cheap in compute, so parameters grow without slowing the model.
2. Dense scaling of existing models stopped paying off. Table 5: DLRM improves to -0.37 at 31 GFLOP and is -0.36 at 71. DCNv2 improves to -0.43, then its loss explodes at MLP 4x51200. Scaling DCNv2's cross network gave no gain. AutoInt+ also exploded at its largest size.

A deeper plain MLP does not fix this, because MLPs learn multiplicative interactions poorly (Q151). So the paper's argument is: sparse scaling adds memory but not feature combination; dense scaling is the right direction; existing architectures flatten or become unstable; Wukong is proposed as one whose dense part keeps improving. All Wukong runs keep the sparse part fixed at 627B parameters, so its scaling line comes from dense scaling alone.

*Source: Wukong Sec. 1, Sec. 3.9, Sec. 7.1.2, Sec. 7.2, Table 5*

### 150. Why DLRM lacks higher-order interactions

> **Q:** "DLRM lacks the ability to capture <higher-order> interactions;" why say that?

DLRM explicitly computes only pairs of features (order 2), once, in a single layer. It never multiplies those results again. So interactions of three or more features must be learned by an ordinary MLP, which does this poorly.

DLRM in four steps:
1. Sparse features become embeddings by table lookup.
2. Dense features become one more embedding through a bottom MLP.
3. The interaction layer takes the dot product of every pair of embeddings (the FM idea). Each dot product is one order-2 interaction.
4. The pair scores and the dense vector go into a top MLP, which outputs the prediction.

Example with user-likes-sports (u), video-is-sports (v), time-is-evening (t). DLRM computes u.v, u.t and v.t. It never computes u x v x t. If that triple matters, the top MLP must rebuild it from the three pair scores, and an MLP can only approximate a product.

| Model | How interaction order grows | Max explicit order with L layers |
|---|---|---|
| DLRM / DeepFM | one FM layer, not stacked | 2 |
| DCNv2 cross network | multiplies by x_0 once per layer, +1 order (core 4.5) | L + 1 |
| Wukong | multiplies pairs of the previous layer's outputs, order doubles | 2^L |

Wukong is DLRM's FM, stacked: the FM's results become new embeddings, and the next FM dots those.

*Source: Wukong Sec. 1, Sec. 2, Sec. 3.3, Sec. 3.9, Table 5; core 4.4, 4.5*

### 151. Why the top MLP cannot just learn the interactions

> **Q:** thy cannot the Top MLPlearn the complext interaction?

It can in theory, but it learns them very inefficiently. An MLP is built from adding and bending. An interaction is a multiplication. So the MLP must imitate each multiplication with many pieces, which costs many neurons and much data.

1. One neuron computes ReLU(w1 x a + w2 x b + c). Its output surface is made of flat pieces.
2. A product a x b is a curved surface. Flat pieces only approach it.
3. Imitating a x a on [0, 1] with straight pieces: 1 piece gives max error 0.25, 4 pieces 0.016, 10 pieces 0.0025. That is one product of one input. A 64-dim dot product holds 64 products, and order 3 multiplies again.
4. The pieces must be found by gradient descent for each combination. Most combinations are rare, so they give few examples. An FM reuses each feature's embedding in every pair, so a rare pair still gets a sensible score.

Exception: with 0/1 features, "a AND b" = ReLU(a + b - 1) needs one neuron. The difficulty comes with continuous values, and embeddings are continuous.

Measured evidence: Beutel et al. 2018 ("Latent Cross", cited in Wukong 3.9) showed MLPs need far more capacity for multiplicative relations. Rendle et al. 2020 ("Neural Collaborative Filtering vs. Matrix Factorization Revisited") showed an MLP struggles to learn even a plain dot product.

So growing the MLP gives shrinking gains, which fits DLRM stopping at about 31 GFLOP. Wukong makes multiplication a built-in operation and stacks it. It still uses MLPs, but only to turn interaction results into new embeddings.

*Source: Wukong Sec. 3.9; Beutel et al. 2018; Rendle et al. 2020*

### 152. Binary exponentiation, and why Wukong's order doubles per layer

> **Q:** I don't understand this sentence?
>
> "The Interaction Stack draws inspiration from the concept of binary exponentiation, allowing each successive layer to capture exponentially higher-order interactions."
>
> what is binary exponentiation?

Binary exponentiation computes a large power by squaring the result you already have, so each step doubles the power.

```
slow:  x^2 = x * x, x^3 = x^2 * x, ..., x^8 = x^7 * x     7 multiplications
fast:  x^2 = x * x, x^4 = x^2 * x^2, x^8 = x^4 * x^4      3 multiplications
```

x^64 takes 63 multiplications the slow way and 6 the fast way. "Binary" refers to non-power-of-2 exponents: 13 = 8 + 4 + 1 (binary 1101), so x^13 = x^8 x x^4 x x.

In Wukong, "power" becomes "interaction order":

| Layer | Input order | After FM | Range kept |
|---|---|---|---|
| 1 | 1 | 2 | 1 to 2 |
| 2 | 1 to 2 | 4 | 1 to 4 |
| 3 | 1 to 4 | 8 | 1 to 8 |
| L | 1 to 2^(L-1) | 2^L | 1 to 2^L |

The FM block is the squaring step: it multiplies pairs of the layer's own inputs. The LCB and the residual pass lower orders forward without multiplying, so the in-between orders stay available, like combining squares for x^13. Section 3.3 proves by induction that layer i holds orders 1 to 2^i.

DCNv2 is the slow way: it multiplies by the raw x_0 each layer, so the order rises by 1.

| Order wanted | DCNv2 layers | Wukong layers |
|---|---|---|
| 8 | 7 | 3 |
| 64 | 63 | 6 |

Caution: "can reach order 8" means order-8 terms are possible. Each layer keeps only nF + nL embeddings, so the model learns which combinations to keep.

*Source: Wukong Sec. 3.1, Sec. 3.3; core 4.5*

### 153. What the Linear Compression Block is, and whether it is a DNN

> **Q:** what is Linear Compression Block (LCB, Sec. 3.5)??? can I think of it as a DNN?

The LCB is one linear layer with no activation. It turns the layer's n input embeddings into nL new embeddings, each a weighted sum of the inputs. It is not a DNN, because a DNN has several layers with nonlinear activations.

LCB(X_i) = W_L X_i, where X_i is n_i x d, W_L is nL x n_i, and the output is nL x d.

```
e1 = [1, 0]   e2 = [0, 1]   e3 = [2, 2]
new1 = 0.5 e1 + 0.5 e2 = [0.5, 0.5]
new2 = 1.0 e3 - 1.0 e1 = [1.0, 2.0]
```

Each embedding is mixed as a whole unit: one weight multiplies all d numbers of one embedding.

Three jobs:
1. It keeps the interaction order unchanged, because a weighted sum of order-2 terms is still order 2. So lower orders survive, and layer i holds orders 1 to 2^i.
2. It compresses. Hundreds of input embeddings can become 32. Because the next FM's cost grows with the number of embeddings squared, every later layer is cheaper. This is the pyramid shape of Appendix F.
3. It gives the next FM low-order material, so the next FM can produce in-between orders (2, 3, 4, not only 4).

| | FMB | LCB |
|---|---|---|
| Operation | pair dot products, then an MLP | one weighted sum |
| Activation | yes, in the MLP | none |
| Order | doubles | unchanged |

Ablation (Fig. 4, relative LogLoss, higher is worse): removing LCB alone costs 0.03%, the residual alone 0.08%, both 1.84%, FMB alone 0.8%. LCB and the residual do the same job, carrying lower orders forward, so one covers for the other.

*Source: Wukong Sec. 3.2, Sec. 3.3, Sec. 3.5, Sec. 7.3, App. F*

### 154. What "hot" means in multi-hot

> **Q:** "Given a multi-hot categorical input" --> what does hot mean?

"Hot" is a position set to 1. A categorical feature is a vector with one slot per possible value. One-hot has exactly one slot at 1 (a single value). Multi-hot has several (a set of values).

```
vocabulary: [comedy, sports, news, music, cooking]
one-hot    video category = sports          [0, 1, 0, 0, 0]
multi-hot  liked categories = {sports,      [0, 1, 0, 1, 0]
           music}
```

The embedding layer:
1. Each slot owns one row of an embedding table.
2. Look up the row of every hot slot.
3. Pool the rows into one vector, usually by sum.

```
row(sports) = [0.2, 0.1, 0.0, 0.5]
row(music)  = [0.0, 0.3, 0.4, 0.1]
sum         = [0.2, 0.4, 0.4, 0.6]
```

The system stores only the hot indices, for example [1, 3], because the full vector can have billions of slots. That is why these are called sparse features. Core 3.2's mean of the last 5 watched videos is a multi-hot feature with mean pooling.

*Source: Wukong Sec. 3.2; core 3.2*

### 155. Why X_0 is n x d, a matrix and not a long vector

> **Q:** "This yields an output tensor of size X0 in R^(n x d)," nxd ?? so it's a rectangle rather than a long vector?

Yes. X_0 has n rows (one embedding each, usually one per feature) and d columns (the numbers inside each embedding). This is deliberate: DCN flattens the same numbers into one vector of length n x d.

```
                  dim1  dim2
user embedding  [ 0.2,  0.5 ]
video embedding [ 0.4,  0.1 ]
time embedding  [ 0.3,  0.3 ]
Wukong: 3 x 2.  DCN: [0.2, 0.5, 0.4, 0.1, 0.3, 0.3].
```

The shape decides what counts as one unit. Wukong's FM computes X X^T, a dot product of every pair of rows, so one interaction is one pair of features (embedding-wise). DCN's cross layer works element by element, so interactions are between single numbers (element-wise, or bit-wise).

Cost at n = 100, d = 160: DCN-style flattened, 16,000 numbers through a 16,000 x 16,000 matrix, about 256 million multiplies per layer. Wukong FM, 100 x 100 x 160, about 1.6 million. About 160x less, which is the Section 3.9 claim. The trade-off: Wukong gives up direct crosses between individual numbers, and gets interactions cheap enough to stack many layers.

*Source: Wukong Sec. 3.2, Sec. 3.9; core 4.5*

### 156. The output shape of the FMB

> **Q:** "A FMB contains a FM followed by a MLP. ... FMB(Xi) = reshape(MLP(LN(flatten(FM(Xi)))))" So what's the output shape of the FMB?

nF x d: nF new embeddings of d numbers each, the same rectangle form as the input.

| Step | Operation | Shape |
|---|---|---|
| Input | X_i | n x d |
| 1 | FM: X X^T | n x n |
| 2 | flatten | n x n numbers |
| 3 | LN | unchanged |
| 4 | MLP | nF x d numbers |
| 5 | reshape | nF x d |

Example n = 3, d = 2, nF = 2: 3 x 2 -> 3 x 3 pair scores -> 9 numbers -> MLP to 4 numbers -> 2 x 2.

The FM creates the interactions (order doubles). The MLP turns pair scores into new embeddings, each able to draw on all pair scores. The reshape restores the rectangle so the next FM can dot rows again, which is why stacking works. With the optimized FM (Sec. 3.6), step 1 gives n x k instead of n x n; the output is still nF x d.

The layer output joins FMB and LCB: nF x d plus nL x d gives (nF + nL) x d, the next layer's input after the residual and LN.

*Source: Wukong Sec. 3.3, Sec. 3.4, Sec. 3.6*

### 157. What nF is

> **Q:** what is nF?

nF is the number of embeddings the FMB outputs. It is a hyperparameter. "F" is for the FM block; nL ("L" for the LCB) is its partner. Each of the nF embeddings is one learned summary of interaction results, so nF decides how many interaction summaries pass to the next layer. Larger nF keeps more interactions and costs more compute.

| Setting | nF | nL |
|---|---|---|
| Criteo grid search (App. A) | 8 or 16 | same as nF |
| Smallest internal Wukong (Table 5) | 8 | 8 |
| Largest internal Wukong (Table 5) | 192 | 192 |

Each layer outputs nF + nL embeddings, which become the next layer's n. Because the next FM's cost grows with n squared (or n x k), nF is a main size knob, one of the five in Section 3.8. Figure 5: doubling nF alone helps; doubling nF, nL and k together helps more.

*Source: Wukong Sec. 3.4, Sec. 3.8, Sec. 7.3, App. A, Table 5*

### 158. The optimized FM and the "attentive" projection Y

> **Q:** I don't understand this "Furthermore, to enhance the model quality, the projection matrix Y can be made attentive to the input by processing linearly compressed input through a MLP. We use the optimized FM in our following experiments by default, unless mentioned otherwise."
>
> **Follow-up:** what's the 3 steps, give them to me again
>
> **Follow-up:** give me the output shape of each of the 3 steps

The optimized FM (Sec. 3.6) computes X X^T Y instead of X X^T. Read it as X (X^T Y):
1. X^T Y builds k summary embeddings. Each summary is a weighted mix of all n embeddings; column j of Y holds the weights of summary j.
2. X times the summaries dots every feature with every summary, giving n x k instead of n x n.

```
features u, v, t; k = 1; Y = [0.5, 0.5, 0.0]
summary s = 0.5u + 0.5v
output = [u.s, v.s, t.s]       t.s = 0.5 (t.u) + 0.5 (t.v), two pairs in one number
```

Normally Y is one fixed learned matrix, the same for every example. "Attentive" means Y is computed from the current example, so the way pair scores are combined adapts per example. The name comes from Transformer attention, where mixing weights are computed from the input. MaskNet's "instance-guided mask" is the same idea.

The three steps to compute an attentive Y (the paper gives two sentences; this is the most direct reading, not a confirmed specification):

| Step | Operation | Output shape | Example (n=100, d=160, m=32, k=24) |
|---|---|---|---|
| Input | X | n x d | 100 x 160 = 16,000 |
| 1. Compress | learned m x n matrix times X | m x d | 32 x 160 = 5,120 |
| 2. MLP | flatten, then MLP | vector of n x k | 2,400 |
| 3. Reshape | arrange as matrix | n x k (this is Y) | 100 x 24 |

Step 1 exists for cost: the MLP reads 5,120 numbers instead of 16,000. Then X^T Y is 160 x 24 (24 summaries), and X (X^T Y) is 100 x 24, the FM output. m is not named in the paper. k = 24 is the Criteo setting.

Trade-off: better quality (claimed, not separately measured) for an extra MLP per layer. The experiments use the optimized FM by default.

*Source: Wukong Sec. 3.6, App. A*

### 159. What "FC" means

> **Q:** "M LP : number of layers and FC size in the MLP of FMB" what does "FC" stand for

FC is "fully connected". A fully connected layer connects every input to every output through its own weight, computing W x + b, usually followed by an activation. It is also called a dense layer (Keras `Dense`) or a linear layer (PyTorch `nn.Linear`). "FC size" is the layer's width, its number of output neurons.

```
inputs a, b, c; FC size 2
out1 = w11 a + w12 b + w13 c + b1
out2 = w21 a + w22 b + w23 c + b2       3 x 2 = 6 weights
```

Table 5's "MLP=3x2048" means 3 FC layers, each 2048 wide. So the hyperparameter has two knobs: number of layers and FC size.

Cost grows with width times width: 2048 inputs to 2048 outputs is about 4.2 million multiplies per example. Section 3.7 calls the largest FC size h, and it appears in the complexity as h^2. The DCNv2 deep network in core 4.6 (300 -> 1024 -> 512 -> 256 -> 128) is a stack of FC layers.

*Source: Wukong Sec. 3.7, Sec. 3.8, Table 5; core 4.6*

### 160. Section 3.9, the intuition for why Wukong works

> **Q:** I don't understand this paragraph well [screenshot of Section 3.9, "Intuition Behind Wukong's Enhanced Effectiveness"]

Section 3.9 makes three claims, one per paragraph.

**1. Stacking FMs reaches high orders cheaply.** A plain FM gives order 2; stacking doubles the order per layer (Q150, Q152). Compared with older high-order methods:
- HOFM (Higher-Order FM, Blondel et al. 2016) computes each order directly, so its cost grows linearly with the highest order. Order 8 costs about 8 units; Wukong needs 3 layers. Order 64: about 64 versus 6.
- An outer product keeps every element-wise product of every pair instead of one dot product per pair. At n = 100, d = 160: Wukong's FM keeps 100 x 100 = 10,000 numbers; an outer product keeps 100 x 100 x 160 = 1.6 million, 160x more per layer per example. The paper names xDeepInt here. Its experiments used xDeepFM, whose outer product ran out of memory on the internal dataset "even in minimal setups". The paper does not describe xDeepInt further.

**2. The MLP has an easier job.** MLPs learn multiplication poorly (Beutel et al. 2018, Q151).

| Job | DLRM | Wukong |
|---|---|---|
| Create interactions | FM once, then the MLP must do the rest | the FM, every layer |
| Turn results into new embeddings | not done | the MLP |

"Heterogeneous features" are features of different kinds (IDs, counts, text and image embeddings) whose embeddings mean different things. Appendix F hypothesizes that because the MLP reads the flattened embeddings, each feature effectively gets its own transformation. This is a hypothesis, not a proven result.

**3. Embedding-wise interaction saves compute.** One number per pair of whole embeddings, instead of interactions between single numbers: about 1.6 million versus 256 million multiplies per layer at n = 100, d = 160 (Q155).

The section is called "Intuition" because it argues these points rather than proving them.

*Source: Wukong Sec. 3.9, Sec. 7.1.3, App. F; Blondel et al. 2016*

### 161. Shape changes through one Wukong layer

> **Q:** can you tell me the shape changes from the input to the output of a single Wukong layer in the interation stack

A layer takes n x d and returns (nF + nL) x d. Embedding length d never changes; only the embedding count changes.

Example: n = 100, d = 160, k = 24, nF = nL = 32, FMB MLP 3 x 2048.

**Branch A, FMB:**

| Step | Operation | Shape | Example |
|---|---|---|---|
| Input | X_i | n x d | 100 x 160 |
| A1 | attentive Y: compress, MLP, reshape (Q158) | n x k | 100 x 24 |
| A2 | X^T Y | d x k | 160 x 24 |
| A3 | X (X^T Y) | n x k | 100 x 24 |
| A4 | flatten | n * k | 2,400 |
| A5 | LN | n * k | 2,400 |
| A6 | MLP | nF * d | 2,400 -> 2048 -> 2048 -> 2048 -> 5,120 |
| A7 | reshape | nF x d | 32 x 160 |

**Branch B, LCB:** W_L (nL x n) times X_i gives nL x d, 32 x 160.

**Merge:**

| Step | Operation | Shape | Example |
|---|---|---|---|
| M1 | concat | (nF + nL) x d | 64 x 160 |
| M2 | residual: compress X_i to nF + nL rows, then add | (nF + nL) x d | 64 x 160 |
| M3 | LN | (nF + nL) x d | 64 x 160 |

The residual needs compression only when n differs from nF + nL, usually at layer 1. After that, every layer is 64 x 160 in and out, and the final MLP reads the last 64 x 160.

Two details the paper does not specify: whether "3 x 2048" includes the output layer (read here as hidden layers plus a final layer to nF * d), and which axis LN normalizes. Neither changes the layer's input or output shape.

*Source: Wukong Sec. 3.3-3.6, Table 5*

---

*2026-10-04. Paper reading: Zeng et al., "InterFormer: Effective Heterogeneous Interaction Learning for Click-Through Rate Prediction" (Meta, arXiv 2411.09852 v4). The user reads the paper and asks questions as they come up. Will be consolidated in core 8.4.*

---

*Last updated: 2026-10-04*
