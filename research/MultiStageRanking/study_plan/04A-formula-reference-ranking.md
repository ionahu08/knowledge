# Module 4.2: Complete Formula Reference for Ranking Interviews

---

## **Pipeline 1: Binary Classification (CTR Prediction)**

#### **The Full Pipeline**

```
Raw model output (logit)
         ↓
    Sigmoid function
         ↓
   Probability p ∈ [0,1]
         ↓
Binary Cross-Entropy Loss
         ↓
    Gradient (backprop)
```

#### **Three Representations (Same Pipeline)**

**LaTeX (Full Pipeline):**
```latex
z = \text{model}(x)  \quad \text{(logit, unbounded)}

p = \sigma(z) = \frac{1}{1 + e^{-z}}  \quad \text{(probability, 0-1)}

L_{BCE} = -[y \log(p) + (1-y) \log(1-p)]  \quad \text{(loss)}
```

**Plain Text (Full Pipeline):**
```
z = model(features)  # raw output, can be any real number

p = sigmoid(z) = 1 / (1 + exp(-z))  # convert to probability [0,1]

Loss = -[y*log(p) + (1-y)*log(1-p)]  # binary cross-entropy
```

**Inline (Compact):**
```
Loss_BCE = -[y*log(sigmoid(z)) + (1-y)*log(1-sigmoid(z))]
```

#### **Complete Intuition & Derivation**

**The Problem:**
- Model outputs unbounded score z (can be -1000 to +5000)
- We need probability p ∈ [0,1] (interpretable as P(click))
- We need a loss that penalizes wrong predictions

**The Solution (3 steps):**

**Step 1: Convert logit to probability (Sigmoid)**
```
Why sigmoid?
  - Takes any z ∈ (-∞, +∞) and maps to p ∈ (0, 1)
  - S-shaped curve: negative z → p≈0, positive z → p≈1, z=0 → p=0.5
  
Derivation from first principles:
  Goal: Function that outputs probability
  Constraint: Must be differentiable (for backprop)
  
  Solution: Logistic function
    p = 1 / (1 + e^(-z))
    
  Why? Proof it's bounded:
    - When z → +∞: e^(-z) → 0, so p → 1 ✓
    - When z → -∞: e^(-z) → ∞, so p → 0 ✓
    - When z = 0: p = 1/2 (balanced)
    
  Derivative (useful for optimization):
    d(p)/dz = p(1-p)
    Maximum slope at z=0: d(p)/dz = 0.25
    Flat at extremes: vanishing gradient problem
```

**Step 2: Define loss (Binary Cross-Entropy)**
```
Why BCE?
  - Measures how wrong your probability prediction is
  - Heavy penalty for confident wrong predictions
  - Light penalty for close-to-correct predictions
  
Derivation from likelihood:
  Likelihood of observing (y, p):
    P(y|p) = p^y * (1-p)^(1-y)
    
  Take negative log (convert product to sum):
    -log P(y|p) = -y*log(p) - (1-y)*log(1-p)
    
  Average over batch:
    L_BCE = (1/n) * sum[-y*log(p) - (1-y)*log(1-p)]
    
  Two cases:
    - If y=1: L = -log(p)
      → If p=0.9, L = -log(0.9) = 0.105 (small penalty) ✓
      → If p=0.1, L = -log(0.1) = 2.303 (large penalty) ✗
      
    - If y=0: L = -log(1-p)
      → If p=0.1, L = -log(0.9) = 0.105 (small penalty) ✓
      → If p=0.9, L = -log(0.1) = 2.303 (large penalty) ✗
```

**Step 3: Backpropagation**
```
Gradient (how to update model):
  dL/dp = -y/p + (1-y)/(1-p)
  
  dL/dz = dL/dp * dp/dz
        = [-y/p + (1-y)/(1-p)] * p(1-p)
        = -y(1-p) + (1-y)p
        = p - y
        
Interpretation:
  Gradient = predicted_prob - true_label
  - If p=0.9, y=1: gradient = 0.9-1 = -0.1 (adjust down slightly)
  - If p=0.1, y=1: gradient = 0.1-1 = -0.9 (adjust down a lot)
  - If p=0.9, y=0: gradient = 0.9-0 = 0.9 (adjust down a lot)
```

#### **When Asked in Interview**

**Q: "You're predicting CTR (binary click/no-click). Walk me through your model output to loss."**

**Answer:**
> "Model outputs raw logit z (unbounded). I pass through sigmoid: p = 1/(1+e^(-z)) to convert to probability in [0,1]. Then binary cross-entropy loss: -[y*log(p) + (1-y)*log(1-p)]. 
>
> Why this pipeline? Sigmoid is differentiable and naturally converts scores to probabilities. BCE comes from negative log-likelihood of Bernoulli distribution—it penalizes confident wrong predictions heavily. For backprop, the gradient simplifies to p-y (predicted minus true), which tells the model how much to adjust.
>
> Example: If true label is 1 (clicked) but I predict p=0.1, loss=-log(0.1)=2.3 (high penalty). Gradient is 0.1-1=-0.9 (push logit up significantly)."

---

## **Pipeline 2: Multi-Class Classification (Engagement Prediction)**

#### **The Full Pipeline**

```
Raw model outputs (logits z_1, z_2, ..., z_C)
         ↓
   Softmax function
         ↓
Probability distribution (p_1, p_2, ..., p_C)
         ↓
 Cross-Entropy Loss
         ↓
    Gradient (backprop)
```

#### **Three Representations (Same Pipeline)**

**LaTeX (Full Pipeline):**
```latex
\mathbf{z} = \text{model}(x)  \quad \text{(logits for C classes)}

p_i = \text{softmax}(z_i) = \frac{e^{z_i}}{\sum_{j=1}^{C} e^{z_j}}  \quad \text{(probabilities)}

L_{CE} = -\sum_{c=1}^{C} y_c \log(p_c)  \quad \text{(cross-entropy loss)}
```

**Plain Text (Full Pipeline):**
```
z = model(features)  # C raw outputs for C classes

softmax_i = exp(z_i) / sum(exp(z_j) for all j)  # convert to probabilities

Loss = -sum(y_c * log(p_c) for all classes c)  # cross-entropy
```

**Inline (Compact, Engagement Example):**
```
For engagement (4 classes: none/like/share/rewatch):
z = [z_none, z_like, z_share, z_rewatch]
p_i = exp(z_i) / (exp(z_none) + exp(z_like) + exp(z_share) + exp(z_rewatch))
Loss = -(y_none*log(p_none) + y_like*log(p_like) + y_share*log(p_share) + y_rewatch*log(p_rewatch))
```

#### **Complete Intuition & Derivation**

**The Problem:**
- Multi-class outcome: engagement is none/like/share/rewatch (4 classes)
- Model outputs C unbounded scores (logits)
- Need probability distribution that sums to 1
- Need loss that penalizes wrong class predictions

**The Solution (3 steps):**

**Step 1: Convert logits to probabilities (Softmax)**
```
Why softmax?
  - Takes C unbounded logits and converts to C probabilities
  - All probabilities sum to 1
  - Higher logit → higher probability (exponentially)
  
Derivation from first principles:
  Goal: Convert logits z_i to probabilities p_i such that sum(p_i)=1
  
  Naive approach: p_i = z_i / sum(z_j)
    Problem: Works if z_i > 0, but fails for negative z
  
  Better approach: Exponentiate first!
    p_i = exp(z_i) / sum(exp(z_j))
    
  Why exp?
    1. exp(x) > 0 for all x (always positive probabilities)
    2. Differentiable (good for backprop)
    3. Amplifies differences (exp(5) >> exp(0))
    
  Proof sum(p_i) = 1:
    sum(p_i) = sum(exp(z_i)) / sum(exp(z_j))
             = sum(exp(z_i)) / sum(exp(z_i))
             = 1 ✓
```

**Step 2: Define loss (Cross-Entropy)**
```
Why cross-entropy?
  - Measures distance between predicted and true probability distributions
  - Penalizes confident wrong predictions
  - Theoretically justified (max likelihood estimation)
  
Derivation from likelihood:
  Categorical likelihood (multi-class Bernoulli):
    P(y|p) = product(p_c^(y_c) for all c)
    
  Take negative log:
    -log P(y|p) = -sum(y_c * log(p_c) for all c)
    
  This is cross-entropy loss!
    L_CE = -sum(y_c * log(p_c))
    
  One-hot encoded example (engagement = "like", so y=[0,1,0,0]):
    L_CE = -(0*log(p_none) + 1*log(p_like) + 0*log(p_share) + 0*log(p_rewatch))
         = -log(p_like)
         
    If p_like = 0.8, L = -log(0.8) = 0.223 (low loss, good)
    If p_like = 0.1, L = -log(0.1) = 2.303 (high loss, bad)
```

**Step 3: Backpropagation**
```
Gradient (how to update model):
  dL/dz_i = p_i - y_i
    
Interpretation (same as BCE!):
  Gradient = predicted_prob - true_label
  - If true class is i but p_i is low, gradient is large (adjust up)
  - If true class is i and p_i is high, gradient is small (nearly correct)
```

#### **When Asked in Interview**

**Q: "Engagement has 4 classes. How do you train this?"**

**Answer:**
> "Model outputs 4 logits. I apply softmax to convert to probability distribution: p_i = exp(z_i) / sum(exp(z_j)). Then cross-entropy loss: -sum(y_c * log(p_c)).
>
> Why this pipeline? Softmax naturally constrains unbounded logits to valid probabilities that sum to 1. Cross-entropy comes from negative log-likelihood of the categorical distribution—it heavily penalizes confident wrong predictions.
>
> For backprop, the gradient simplifies to p-y. If true class is 'like' (y=[0,1,0,0]) but I predict p=[0.2, 0.3, 0.3, 0.2], gradient is [-0.2, -0.7, 0.3, 0.2], telling the model to boost the 'like' logit and reduce others."

---

## **Pipeline 3: Continuous Regression (Watch Time Prediction)**

#### **The Full Pipeline**

```
Raw model output (prediction ŷ)
         ↓
   No transformation (unbounded)
         ↓
  Mean Squared Error Loss
         ↓
    Gradient (backprop)
```

#### **Three Representations**

**LaTeX:**
```latex
\hat{y} = \text{model}(x)  \quad \text{(prediction, unbounded seconds)}

L_{MSE} = \frac{1}{n}\sum_{i=1}^{n} (y_i - \hat{y}_i)^2  \quad \text{(loss)}

\text{RMSE} = \sqrt{L_{MSE}}  \quad \text{(interpretable units)}
```

**Plain Text:**
```
pred = model(features)  # prediction, can be any real number (seconds)

Loss_MSE = (1/n) * sum((y_i - pred_i)^2)  # mean squared error

RMSE = sqrt(Loss_MSE)  # back to original units (seconds)
```

**Inline:**
```
MSE_loss = average((true_seconds - predicted_seconds)^2)
RMSE = sqrt(MSE)
```

#### **Intuition & Derivation**

**The Problem:**
- Continuous output: watch time is 0-600 seconds
- No class/probability conversion needed
- Need loss that penalizes prediction errors

**The Solution:**

```
Why MSE (not MAE)?
  
Option 1: Mean Absolute Error (MAE)
  L = (1/n) * sum(|y - pred|)
  Pro: Interpretable (average error in seconds)
  Con: Not differentiable at 0 (gradient undefined at error=0)

Option 2: Mean Squared Error (MSE)
  L = (1/n) * sum((y - pred)^2)
  Pro: Differentiable everywhere, heavier penalty on large errors
  Con: Squared units (seconds²), need to convert back

Choice: MSE for training (better gradients), report RMSE (interpretable)

Derivation:
  Goal: Minimize sum of prediction errors
  
  Linear penalty? L = sum(|y - pred|)
    Problem: Not differentiable
    
  Quadratic penalty? L = sum((y - pred)^2)
    Solution: Smooth, differentiable, incentivizes large errors
    
  Gradient:
    dL/dpred = -2(y - pred)
    
  Interpretation:
    If pred=100 but y=200: gradient = -2(200-100) = -200 (adjust up)
    If pred=200 but y=200: gradient = 0 (correct, no adjustment)
    If pred=300 but y=200: gradient = -2(200-300) = 200 (adjust down)
```

#### **When Asked in Interview**

**Q: "Loss function for predicting watch time (continuous, 0-600 seconds)?"**

**Answer:**
> "Mean Squared Error: (1/n)*sum((y - pred)^2). I use MSE instead of MAE because it's differentiable everywhere and heavier penalty on large mistakes. If prediction is 50s off when true is 200s, MSE = 2500 (larger penalty than MAE=50). For interpretable error reporting, I take RMSE = sqrt(MSE) to convert back to seconds."

---

## **Pipeline 4: Contrastive Learning (Retrieval Embeddings)**

#### **The Full Pipeline**

```
User embedding (u) + Positive item (v^+) + In-batch negatives (v_i)
         ↓
   Compute dot products (similarities)
         ↓
     Apply softmax over similarities
         ↓
   Contrastive (InfoNCE) Loss
         ↓
    Gradient (backprop)
```

#### **Three Representations**

**LaTeX (Full Pipeline):**
```latex
u, v^+ \quad \text{(embeddings: positive pair)}

v_i \quad \text{(in-batch negatives)}

\text{sim}_i = u \cdot v_i / T  \quad \text{(normalized similarities)}

L_{InfoNCE} = -\log \frac{e^{\text{sim}^+}}{\sum_{i=0}^{N} e^{\text{sim}_i}}
```

**Plain Text:**
```
u = user_embedding
v_pos = positive_item_embedding
v_neg_i = negative_item_embeddings

T = temperature (0.07 typical)

Loss = -log(exp(u·v_pos/T) / sum(exp(u·v_i/T) for all i)))
```

**Inline:**
```
InfoNCE_loss = -log(e^(u·v_pos/T) / sum(e^(u·v_i/T)))
```

#### **Complete Intuition**

**The Problem:**
- Training embeddings: u·v^+ should be high, u·v_neg should be low
- Need loss that enforces: positive similarity > all negatives

**Why InfoNCE:**
- Softmax over similarities: P(positive) = e^(sim_pos) / sum(e^(sim_i))
- Loss = -log(P(positive)) forces P(positive) high
- Gradient naturally pushes positive similarity up, negatives down

#### **When Asked in Interview**

**Q: "How do you train retrieval embeddings?"**

**Answer:**
> "InfoNCE loss. For user u and positive item v_pos, I compute similarity u·v_pos. For in-batch negatives, I compute u·v_neg. Loss = -log(e^(sim_pos/T) / sum(e^(sim_i/T))). 
>
> Why? It's contrastive: teach the model 'positive pair similar, negatives dissimilar' using softmax over similarities. Temperature T=0.07 controls gradient sharpness. In-batch negatives (256 per batch) provide 256×255=65k training pairs for free."

---

## **Pipeline 5: nDCG@k (Ranking Quality Evaluation)**

#### **The Full Pipeline**

```
Model predictions (scores s_1, s_2, ..., s_N)
         ↓
    Sort by score (rank)
         ↓
  Compute gains and discounts
         ↓
   Compute DCG@k
         ↓
Normalize by IDCG@k
         ↓
   nDCG@k metric
```

#### **Representations**

**LaTeX:**
```latex
\text{DCG@k} = \sum_{i=1}^{k} \frac{2^{\text{rel}_i} - 1}{\log_2(i + 1)}

\text{nDCG@k} = \frac{\text{DCG@k}}{\text{IDCG@k}}
```

**Plain Text:**
```
DCG@k = sum[(2^rel_i - 1) / log2(i+1) for i=1..k]
nDCG@k = DCG@k / IDCG@k  (0 to 1)
```

#### **Intuition**

**Why nDCG:**
- Rewards relevant items at top, penalizes them lower
- log2(i+1) discount: position 1 full credit, position 10 only 30% credit
- Normalized to 0-1 for easy interpretation

**When Asked:**
> "nDCG@10 measures ranking quality. Formula: sum[(2^rel_i-1)/log2(i+1)] divided by ideal DCG. It rewards relevant items at top positions using log discount to match user behavior. nDCG ranges 0-1; higher better."

---

## **Pipeline 6: Precision@k & Recall@k (Classification Metrics)**

#### **The Full Pipeline (Pair of Metrics)**

```
Model predictions (scores for each item)
         ↓
    Rank by score
         ↓
Select top-k predictions
         ↓
Count how many are relevant
         ↓
Compute Precision@k (of top-k, how many relevant?)
Compute Recall@k (of all relevant, how many in top-k?)
```

#### **Representations**

**LaTeX:**
```latex
\text{Precision@k} = \frac{\# \text{ relevant in top-k}}{k}

\text{Recall@k} = \frac{\# \text{ relevant in top-k}}{\# \text{ total relevant}}

\text{F1@k} = 2 \cdot \frac{\text{Precision@k} \cdot \text{Recall@k}}{\text{Precision@k} + \text{Recall@k}}
```

**Plain Text:**
```
Precision@k = (# relevant in top-k) / k

Recall@k = (# relevant in top-k) / (# total relevant)

F1@k = 2 * (Precision@k * Recall@k) / (Precision@k + Recall@k)
```

**Inline Examples:**
```
Predicted top-5 items: [rel, rel, irrel, rel, irrel]  (3 relevant in top-5)

Total relevant items in dataset: 7

Precision@5 = 3/5 = 0.60  (60% of what we showed is relevant)
Recall@5 = 3/7 ≈ 0.43    (43% of all relevant items shown)
F1@5 = 2*(0.60*0.43)/(0.60+0.43) = 0.50
```

#### **Intuition**

**Precision vs Recall:**
- **Precision:** Of top-k, how many relevant? (quality of recommendations)
- **Recall:** Of all relevant, how many in top-k? (coverage)

**Tradeoff:**
- Maximize precision: show only items you're very confident about (miss some relevant)
- Maximize recall: show everything that might be relevant (many false positives)

**When to use:**
- **Precision matters:** Ad ranking, email filtering (false positives costly)
- **Recall matters:** Search/discovery (miss nothing)
- **Both equal:** Use F1

#### **When Asked in Interview**

**Q: "How do you measure ranking quality for binary relevance?"**

**Answer:**
> "Precision@k and Recall@k. Precision@k = (# relevant in top-k) / k measures quality: of what I recommend, how many are relevant? Recall@k = (# relevant in top-k) / (# total relevant) measures coverage: of all relevant items, how many did I rank high?
>
> Example: If I rank top-10 items and 6 are relevant, but there are 20 relevant items total, Precision@10=0.6, Recall@10=0.3. High precision means 'what I ranked is good'; high recall means 'I found most of them'.
>
> Use F1 when both matter equally. In production, I optimize whichever aligns with business: ad ranking optimizes precision (no bad ads), discovery optimizes recall (find all relevant)."

---

## **Pipeline 7: ROC-AUC & PR-AUC (Threshold-Independent Evaluation)**

#### **The Full Pipeline (ROC-AUC)**

```
Model predictions (scores 0-1 for each item)
         ↓
Sweep threshold from 0 to 1
         ↓
For each threshold:
  - Classify items as positive (score > threshold) or negative
  - Compute TPR = TP / (TP + FN)  [sensitivity]
  - Compute FPR = FP / (FP + TN)  [1 - specificity]
         ↓
Plot TPR vs FPR curve
         ↓
Compute area under curve (AUC)
```

#### **Representations**

**LaTeX (Key Definitions):**
```latex
\text{TPR (True Positive Rate)} = \frac{\text{TP}}{\text{TP} + \text{FN}}  \quad \text{(sensitivity)}

\text{FPR (False Positive Rate)} = \frac{\text{FP}}{\text{FP} + \text{TN}}  \quad \text{(1 - specificity)}

\text{ROC-AUC} = \int_0^1 \text{TPR}(\text{FPR}) \, d(\text{FPR})  \quad \text{(area under curve)}

\text{Precision} = \frac{\text{TP}}{\text{TP} + \text{FP}}

\text{Recall} = \frac{\text{TP}}{\text{TP} + \text{FN}} = \text{TPR}

\text{PR-AUC} = \int_0^1 \text{Precision}(\text{Recall}) \, d(\text{Recall})
```

**Plain Text:**
```
Confusion Matrix for each threshold:
  TP = # predicted positive, actually positive
  FP = # predicted positive, actually negative
  TN = # predicted negative, actually negative
  FN = # predicted negative, actually positive

TPR = TP / (TP + FN)   [Of true positives, how many did we catch?]
FPR = FP / (FP + TN)   [Of true negatives, how many did we incorrectly flag?]

ROC-AUC = area under the ROC curve (TPR vs FPR)
PR-AUC = area under the Precision-Recall curve

Interpretation:
  ROC-AUC = 0.5: Random classifier
  ROC-AUC = 1.0: Perfect classifier
  ROC-AUC > 0.9: Excellent
```

#### **Complete Intuition**

**Why ROC-AUC?**
- Threshold-independent: doesn't depend on choice of decision boundary
- Handles class imbalance reasonably well (but PR-AUC better for severe imbalance)
- Single number (0-1) summarizes classification quality across all thresholds

**ROC-AUC vs PR-AUC:**

```
ROC-AUC (Receiver Operating Characteristic):
  - Plots TPR (sensitivity) vs FPR (1 - specificity)
  - Good for balanced datasets
  - Insensitive to class imbalance
  - Example: CTR (50% positive) → ROC-AUC is stable

PR-AUC (Precision-Recall):
  - Plots Precision vs Recall
  - Better for imbalanced datasets
  - Severely affected by class imbalance (good—forces you to optimize rare class)
  - Example: Engagement (2% positive) → PR-AUC drops, forces you to improve rare signal

Key difference:
  ROC-AUC: Uses TN (true negatives from abundant class)
  PR-AUC: Ignores TN, focuses on TP/FP/FN (directly relevant to rare class)
```

**Concrete Example (CTR with 50% positives vs Engagement with 2% positives):**

```
Classifier predicts for 100 items:
  TP=40, FP=5, FN=10, TN=45

For 50% positive dataset (CTR):
  TPR = 40/50 = 0.80
  FPR = 5/50 = 0.10
  Precision = 40/45 = 0.89
  Recall = 40/50 = 0.80
  
For 2% positive dataset (Engagement):
  Same TP/FP/FN/TN, but different class distribution:
  Suppose originally 100 items, 2 positive, 98 negative
  TPR = 1/2 = 0.50  (only 50% recall on rare class!)
  FPR = 5/98 = 0.05 (very few false positives)
  Precision = 1/6 ≈ 0.17 (1 true positive, 5 false positives)
  Recall = 1/2 = 0.50
  
  ROC-AUC: Still reasonable (because FPR is low)
  PR-AUC: Terrible (Precision=0.17 is very low—too many false alarms)
```

#### **When Asked in Interview**

**Q: "What's the difference between ROC-AUC and PR-AUC? Which do you use?"**

**Answer:**
> "ROC-AUC plots TPR vs FPR across all thresholds. PR-AUC plots Precision vs Recall. 
>
> For balanced data (CTR at 50%): ROC-AUC works fine.
>
> For imbalanced data (engagement at 2%): PR-AUC is better. Why? ROC-AUC uses true negatives (abundant), which masks poor performance on the rare positive class. PR-AUC ignores TN and focuses on TP/FP/FN—the things you actually care about for a rare signal.
>
> Example: With engagement at 2%, I could get ROC-AUC=0.9 but PR-AUC=0.3 (mostly false alarms). PR-AUC forces me to optimize the rare class properly.
>
> In production, I use PR-AUC for all imbalanced tasks (engagement at 2%, watch>30s at 20%). For CTR (50%), either works, but PR-AUC is safer."

---

## **Pipeline 8: L1 & L2 Regularization (Preventing Overfitting)**

#### **The Full Pipeline (With Regularization)**

```
Unregularized loss (BCE, MSE, CE)
         ↓
Add regularization penalty
         ↓
Regularized loss = original_loss + λ * regularization_term
         ↓
Gradient includes regularization
         ↓
Smaller weights, less overfitting
```

#### **Representations**

**LaTeX (Full Formula):**
```latex
\text{L1 Regularization:} \quad L_{\text{total}} = L_{\text{original}} + \lambda \sum_{i} |w_i|

\text{L2 Regularization:} \quad L_{\text{total}} = L_{\text{original}} + \lambda \sum_{i} w_i^2

\text{L1+L2 (ElasticNet):} \quad L_{\text{total}} = L_{\text{original}} + \lambda_1 \sum_{i} |w_i| + \lambda_2 \sum_{i} w_i^2
```

**Plain Text:**
```
L1 Regularization (Lasso):
  Loss_total = Loss_original + λ * sum(|w_i| for all weights)
  Gradient includes: dL/dw_i = -sign(w_i)  [punishes magnitude]

L2 Regularization (Ridge):
  Loss_total = Loss_original + λ * sum(w_i^2 for all weights)
  Gradient includes: dL/dw_i = 2λ*w_i  [punishes magnitude more for large w]

ElasticNet (L1+L2):
  Loss_total = Loss_original + λ_1*sum(|w_i|) + λ_2*sum(w_i^2)
```

**Inline:**
```
Example loss with L2:
  BCE_loss = -[y*log(p) + (1-y)*log(1-p)]
  Total_loss = BCE_loss + 0.001 * sum(w^2)
```

#### **Complete Intuition & Why**

**The Problem:**
- Model learns to memorize training data (overfitting)
- Large weights = overfitting (model overly confident)
- Test performance drops

**The Solution: Add Penalty for Large Weights**

```
L1 Regularization (Lasso):
  Penalty: λ * sum(|w_i|)
  
  Why |w_i| not w_i?
    - Magnitude matters, sign doesn't (weight of -0.5 just as bad as 0.5)
    - Absolute value makes penalty uniform
    
  Effect:
    - Pushes small weights to exactly 0 (feature selection)
    - Sparse weights (many zeros)
    - Useful when you have many features; eliminates unimportant ones
    
  Gradient: dL/dw = -λ*sign(w)
    - Constant penalty regardless of weight magnitude
    - Always pushes toward 0

L2 Regularization (Ridge):
  Penalty: λ * sum(w_i^2)
  
  Why w_i^2?
    - Quadratic penalty: small weights barely penalized, large weights heavily penalized
    - Smooth gradient (differentiable everywhere)
    
  Effect:
    - Shrinks all weights proportionally (none exactly 0)
    - Smooth, dense weights
    - Reduces magnitude of every weight
    
  Gradient: dL/dw = 2λ*w
    - Penalty proportional to weight size
    - Larger weight → larger penalty

ElasticNet (L1+L2):
  Best of both worlds:
    - L1 selects important features (sparsity)
    - L2 shrinks magnitude (stability)
    
  Use when:
    - Many features, some unimportant (L1)
    - But also want smooth predictions (L2)
```

**Hyperparameter λ (lambda):**
```
λ = 0: No regularization (overfit risk)
λ = 0.001: Weak regularization (usually safe for large models)
λ = 0.01: Medium regularization (starts to hurt training)
λ = 0.1: Strong regularization (severe weight shrinkage)

Typical production settings:
  - CTR ranking model: λ = 0.001-0.01 (L2)
  - Very large feature set: λ = 0.01-0.1 (L1 or ElasticNet)
  - Deep learning: Often L2 only (0.0001-0.001), rarely L1
```

#### **Concrete Example (Binary Classification)**

```
Without regularization:
  Loss = -[y*log(p) + (1-y)*log(1-p)]
  
  Example: weights = [5.0, -3.2, 0.8, -4.1]
  Loss = 0.1 (very low! But probably overfitted)

With L2 regularization (λ=0.001):
  Loss = -[y*log(p) + (1-y)*log(1-p)] + 0.001 * (5.0^2 + 3.2^2 + 0.8^2 + 4.1^2)
  Loss = 0.1 + 0.001 * (25 + 10.24 + 0.64 + 16.81)
  Loss = 0.1 + 0.053 = 0.153
  
  Gradient includes: dL/dw_i += 2*0.001*w_i
  
  Update: w_i := w_i - learning_rate * (dL/dw_i + penalty)
  
  Result: Weights shrink. New weights: [4.0, -2.5, 0.8, -3.1] (smaller magnitude)

With L1 regularization (λ=0.001):
  Loss = 0.1 + 0.001 * (|5.0| + |3.2| + |0.8| + |4.1|)
  Loss = 0.1 + 0.001 * 13.1 = 0.113
  
  Gradient includes: dL/dw_i += 0.001 * sign(w_i)
  
  Update: w_i := w_i - learning_rate * (dL/dw_i + λ*sign(w_i))
  
  Result: Weights shrink toward 0. If small enough, hit exactly 0 (feature eliminated)
  New weights: [4.9, -3.1, 0.0, -4.0] (smallest one eliminated)
```

#### **When Asked in Interview**

**Q: "Do you use L1 or L2 regularization? Why?"**

**Answer:**
> "I use L2 (ridge) regularization for ranking models. Formula: Loss_total = Loss_original + λ*sum(w^2), with λ=0.001-0.01 typically.
>
> Why L2? It shrinks all weights proportionally (no weights hit zero), which prevents any single feature from dominating. The gradient is smooth (dL/dw = 2λ*w), making training stable.
>
> When would I use L1? If I have very high-dimensional features (1000+) and suspect many are irrelevant. L1 penalizes |w_i|, which forces small weights to exactly 0—automatic feature selection.
>
> Why not both? ElasticNet combines L1+L2, but it's overkill for well-engineered features. I trust feature engineering more than automatic selection.
>
> Example: Without regularization, weights might be [5.0, -4.1, 0.1]. With L2, they shrink to [4.0, -3.1, 0.1]. With L1, the tiny 0.1 disappears entirely: [4.9, -3.0, 0.0]."

---

## **Critical Section: Why Loss Mismatches Fail**

### **The Fundamental Principle**

**Loss function MUST match your task type:**

| Task | Output Type | Loss Function | Why Others Fail |
|------|-------------|---------------|-----------------|
| Binary Classification (CTR) | Probability p ∈ [0,1] | BCE: -[y*log(p)+(1-y)*log(1-p)] | MSE ignores probability structure; CE needs >2 classes |
| Multi-Class (Engagement) | Probability distribution | CE: -sum(y*log(p)) | BCE requires binary; MSE doesn't enforce probabilities sum to 1 |
| Regression (Watch Time) | Unbounded value | MSE: (y-pred)² or RMSE | Cross-entropy requires probabilities; BCE only handles binary |
| Contrastive Learning | Similarity scores | InfoNCE: -log(softmax(similarities)) | MSE doesn't enforce ranking; CE conflates with classification |

---

### **Why NOT RMSE for Classification?**

**The Problem:**

RMSE (root mean squared error) treats class labels as continuous values:
- y=0 means target is 0.0
- y=1 means target is 1.0
- y=1 but pred=0.9 gives error 0.1 (small penalty)
- y=1 but pred=0.0 gives error 1.0 (large penalty)

```
RMSE formula:
  RMSE = sqrt(mean((y - pred)^2))
  
Example (CTR prediction):
  True: y=1 (clicked)
  Pred: 0.1 (model says 10% chance)
  Error: (1 - 0.1)^2 = 0.81
  RMSE: sqrt(0.81) = 0.9
```

**Why this is wrong:**
```
Scenario 1 (Confident wrong):
  True: y=1
  Pred: p=0.01  (model very confident user won't click)
  MSE loss: (1 - 0.01)^2 = 0.98

Scenario 2 (Uncertain wrong):
  True: y=1
  Pred: p=0.5   (model uncertain)
  MSE loss: (1 - 0.5)^2 = 0.25

Problem: Uncertain wrong (scenario 2) has LOWER loss!
  But confident wrong (scenario 1) is more confidently WRONG and should be penalized more!

With Cross-Entropy:
Scenario 1: -log(0.01) = 4.6 (huge penalty!)
Scenario 2: -log(0.5) = 0.69 (moderate penalty)

Cross-entropy correctly penalizes confidence on wrong predictions!
```

**Why RMSE fails for classification:**
1. **Treats class labels as continuous** - Y is categorical (0 or 1), not a regression target
2. **Doesn't penalize confident wrong predictions enough** - RMSE penalizes linearly; confidence in wrong class should be penalized exponentially
3. **Ignores probability semantics** - P(class) ∈ [0,1] is a probability, not a regression value
4. **No calibration incentive** - Model isn't encouraged to output valid probabilities (pred could exceed 1.0 with RMSE!)

**Mathematical breakdown:**

RMSE loss surface:
```
Gradient: dL/dpred = -2(y - pred)

If y=1, pred=0.1: gradient = -2(1-0.1) = -1.8 (push pred up)
If y=1, pred=0.01: gradient = -2(1-0.01) = -1.98 (push pred up, but only slightly more!)
If y=1, pred=0.99: gradient = -2(1-0.99) = -0.02 (barely adjust down!)

Problem: Gradient bounded by 2.0, regardless of how wrong!
         Model at pred=0.99 gets tiny signal to correct
```

Cross-entropy loss surface:
```
Gradient: dL/dpred ≈ pred - y

If y=1, pred=0.1: gradient = 0.1 - 1 = -0.9 (strong signal to increase)
If y=1, pred=0.01: gradient = 0.01 - 1 = -0.99 (even stronger signal!)
If y=1, pred=0.99: gradient = 0.99 - 1 = -0.01 (small signal, almost correct)

Result: Gradient scales with confidence—more confident wrong = stronger correction!
```

---

### **Why NOT Cross-Entropy for Regression?**

**The Problem:**

Cross-entropy assumes:
1. Output is a **probability** p ∈ [0,1]
2. Label is one-hot encoded (binary or multi-class)
3. You're measuring divergence between two probability distributions

Regression has:
1. Output is an **unbounded value** (can be any real number)
2. Label is a **continuous value** (not one-hot)
3. You're measuring distance between two numbers

**Mathematical failure:**

```
Watch time regression example:
True: y = 200 seconds
Pred: 150 seconds

WRONG approach (Cross-Entropy):
  CE = -[y*log(pred) + (1-y)*log(1-pred)]
  CE = -[200*log(150) + (1-200)*log(1-150)]
  
  Problem 1: y=200 > 1, can't be a probability!
             log(200) is positive; -200*log(150) is large negative
             
  Problem 2: 1-y = 1-200 = -199 (negative!)
             Can't take log of negative number: log(-199) = undefined
             
  Problem 3: pred=150 > 1, can't be a probability!
             log(150) is reasonable, but pred should be in [0,1]
             
  Result: NaN, -inf, or completely meaningless values!
```

**Why it fails conceptually:**

Cross-entropy measures **divergence between two probability distributions**:
- P(click) = Bernoulli with p=0.8 (user likely clicks)
- Q(click) = model prediction at p=0.6

Cross-entropy: "How surprised am I by the true distribution, using the model's belief?"

For regression:
- Y (watch time) = 200 seconds (not a probability!)
- Pred = 150 seconds (not a probability!)
- Cross-entropy has no meaning

---

### **Correct Loss Per Task: Quick Reference**

**Binary Classification (CTR Prediction):**
```
✅ Use: Binary Cross-Entropy
   Loss = -[y*log(p) + (1-y)*log(1-p)]
   Output: p = sigmoid(z) ∈ [0,1]
   
❌ Don't use: RMSE (wrong gradient for classification)
❌ Don't use: Cross-Entropy (needs multi-class)
❌ Don't use: MSE (unbounded, ignores probability constraint)
```

**Multi-Class Classification (Engagement: none/like/share/rewatch):**
```
✅ Use: Cross-Entropy
   Loss = -sum(y_c * log(p_c))
   Output: p = softmax(z), sum(p)=1
   
❌ Don't use: BCE (needs binary output)
❌ Don't use: RMSE (ignores class structure)
```

**Continuous Regression (Watch Time, View Count):**
```
✅ Use: MSE or RMSE
   Loss = mean((y - pred)^2)
   Output: pred ∈ (-∞, +∞)
   
❌ Don't use: Cross-Entropy (output isn't probability; log breaks)
❌ Don't use: BCE (needs binary class)
```

**Contrastive Learning (Embeddings):**
```
✅ Use: InfoNCE
   Loss = -log(softmax(similarities))
   Output: similarity scores (not probabilities!)
   
❌ Don't use: Cross-Entropy (conflates embeddings with classes)
❌ Don't use: MSE (doesn't enforce ranking structure)
```

---

### **When Asked in Interview**

**Q: "Can you use cross-entropy for regression? What happens?"**

**Answer:**
> "No, cross-entropy mathematically breaks down for regression. Cross-entropy assumes you have probabilities (output p ∈ [0,1]) and one-hot labels (y ∈ {0,1}). 
>
> With regression (watch time ∈ [0, 600], y=200), taking the log of non-probabilities gives undefined behavior: log(200) is positive, log of negative values (-199) is NaN. The model can't train.
>
> For regression, use MSE: (1/n)*sum((y-pred)²). Why? It directly measures distance between continuous values. No probability structure needed.
>
> Similarly, RMSE is wrong for classification. RMSE treats class labels as continuous, so it penalizes confident wrong predictions too lightly (bounded by 2x gradient). Cross-entropy penalizes exponentially—confident wrong gets huge penalty. That's why we use cross-entropy for classification."

**Q: "I have a ranking model with regression targets. Should I use MSE or cross-entropy?"**

**Answer:**
> "MSE, always. If targets are continuous (watch time, view count, revenue), use MSE. 
>
> Cross-entropy is ONLY for classification: binary (BCE) or multi-class (CE). The output must be a probability, the label must be one-hot, and you're measuring divergence between distributions.
>
> If your target isn't a probability, don't use cross-entropy. You'll get NaN or meaningless losses."

---

## **Quick Cheat Sheet (All 8 Pipelines)**

```
1. SIGMOID + BCE (CTR):
   z → sigmoid(z) → p → -[y*log(p) + (1-y)*log(1-p)]
   Gradient: p - y

2. SOFTMAX + CE (Engagement):
   z → softmax(z) → p → -sum(y*log(p))
   Gradient: p - y

3. MSE (Watch Time):
   pred → (y - pred)^2
   Gradient: -2(y - pred)

4. INFONCE (Retrieval):
   u, v_pos, v_neg → similarities → -log(softmax(similarities))
   
5. nDCG@k (Ranking Evaluation):
   sum[(2^rel_i - 1)/log2(i+1)] / IDCG@k
   (0 to 1; higher better)

6. PRECISION@k & RECALL@k (Binary Classification Evaluation):
   Precision@k = (# rel in top-k) / k
   Recall@k = (# rel in top-k) / (# total rel)
   F1@k = 2*(P*R)/(P+R)

7. ROC-AUC & PR-AUC (Threshold-Independent):
   ROC-AUC = area under TPR vs FPR curve
   PR-AUC = area under Precision vs Recall curve
   Use PR-AUC for imbalanced data

8. L1/L2 REGULARIZATION (Preventing Overfitting):
   L2: Loss = original + λ*sum(w^2)  [shrink all weights]
   L1: Loss = original + λ*sum(|w|)  [force small weights to 0]
   Choose λ = 0.001-0.01 typically

CRITICAL MISMATCHES:
- ❌ Cross-Entropy for regression → NaN (log of unbounded value)
- ❌ RMSE for classification → weak gradient on confident wrong
- ✅ Use BCE for binary, CE for multi-class, MSE for regression
```

---

## **Bonus: Weighted Loss for Class Imbalance (Critical for Ranking)**

#### **The Problem**

Many ranking tasks are severely imbalanced:
- CTR: 90-95% negatives (not clicked)
- Engagement: 98% negatives (no like/share)
- Watch>30s: 80% negatives

If you use unweighted BCE, the model learns mostly from the abundant negatives and ignores the rare signal:

```
Gradient from 100 examples (90 negative, 10 positive):
  Negative loss gradient: 90 * (small value) = small effect
  Positive loss gradient: 10 * (large value) = small effect
  
  Result: Model biased toward predicting "negative" (easiest majority)
          Rare positive signal drowned out
```

#### **Solution: Weighted Cross-Entropy**

**LaTeX:**
```latex
L_{BCE\_weighted} = -\text{pos\_weight} \cdot [y \log(p) + (1-y) \log(1-p)]

\text{where} \quad \text{pos\_weight} = \frac{\# \text{ negatives}}{\# \text{ positives}}
```

**Plain Text:**
```
Weighted_BCE = -[pos_weight * y*log(p) + (1-y)*log(1-p)]

pos_weight = count(negatives) / count(positives)

Example:
  1000 examples: 900 negatives, 100 positives
  pos_weight = 900 / 100 = 9
  
  Loss for positive example (y=1):
    -9 * log(p)  [penalized 9× more]
    
  Loss for negative example (y=0):
    -log(1-p)    [normal penalty]
```

#### **Intuition**

```
Without weighting:
  Positive (y=1, p=0.1): loss = -log(0.1) = 2.3
  Negative (y=0, p=0.1): loss = -log(0.9) = 0.1
  Ratio: 23:1 (positive 23× more penalized)
  
  But in 900:100 imbalance, we need even more weighting!

With weighting (pos_weight=9):
  Positive (y=1, p=0.1): loss = -9*log(0.1) = 20.7
  Negative (y=0, p=0.1): loss = -log(0.9) = 0.1
  Ratio: 207:1 (now 207× more penalized!)
  
  Result: Positive signals heard clearly, not drowned out
```

#### **Why pos_weight = negatives / positives?**

```
Intuition:
  If dataset is 90% negative, 10% positive
  And both contribute equally to total loss,
  Then each positive must be weighted 9× more
  
  pos_weight = 900 / 100 = 9
  
  Total loss stays balanced:
    Contribution from positives: 100 * (-9*log(p)) = -900*log(p)
    Contribution from negatives: 900 * (-log(1-p)) = -900*log(1-p)
    
    Both 900, so neither dominates!
```

#### **Concrete Example (CTR Model)**

```
Dataset: 10M examples
  - 9M clicks (y=1)
  - 1M non-clicks (y=0)
  
Wait, I got that backwards. Let me redo:

Dataset: 10M examples
  - 1M clicks (y=1)
  - 9M non-clicks (y=0)
  
pos_weight = 9M / 1M = 9

Batch of 100 examples (90 clicks, 10 non-clicks):
  
Without weighting:
  Total loss = sum over 100
  Average loss = small (model easy time predicting majority)
  Gradient on "click" underrepresented
  
With pos_weight=9:
  Click examples (y=1): -9*log(p)  [9× penalty]
  Non-click examples (y=0): -log(1-p)  [normal]
  
  Total loss = 90*(-9*log(p)) + 10*(-log(1-p))
  
  Gradient feels both signals equally!
```

#### **When Asked in Interview**

**Q: "Your CTR model is 95% accurate but terrible at catching clicks (low recall). Why? How to fix?"**

**Answer:**
> "Classic class imbalance problem. With 95% non-clicks, model learns to always predict 'no click' and gets 95% accuracy. Recall on clicks is terrible.
>
> Fix: Use weighted cross-entropy. Formula: -[pos_weight * y*log(p) + (1-y)*log(1-p)], where pos_weight = (# non-clicks) / (# clicks).
>
> Example: If 95% are non-clicks (pos_weight ≈ 20), each click example is penalized 20× more than a non-click. This forces the model to learn from clicks, not just memorize negatives.
>
> Result: Accuracy drops (no longer 95%—some false alarms now), but recall on clicks jumps from 10% to 60%+. This is the right tradeoff for a recommendation system."

**Q: "Should you use pos_weight or downsampling?"**

**Answer:**
> "Two strategies:
>
> **Strategy 1: Weighted Loss (Recommended)**
> - Keep all 10M examples, upweight positives (pos_weight=9)
> - Pro: Use full data, stable gradient
> - Con: More examples = more compute
>
> **Strategy 2: Downsampling**
> - Downsample negatives to 1M, keep 1M positives → 2M total
> - Pro: 5× faster training
> - Con: Lose information, need careful calibration
>
> In production, I use weighted loss. Why? Full data stabilizes gradient. If computational budget tight, downsample but adjust pos_weight to reflect true distribution at inference time."

---

## **Formula Completeness Checklist**

All critical formulas for ranking interviews:

| Category | Formula | Coverage |
|----------|---------|----------|
| **Loss Functions** | Sigmoid, BCE, Softmax, CE, MSE, InfoNCE | ✅ Complete |
| **Evaluation Metrics** | nDCG, Precision@k, Recall@k, F1, ROC-AUC, PR-AUC | ✅ Complete |
| **Regularization** | L1, L2, ElasticNet | ✅ Complete |
| **Class Imbalance** | Weighted BCE, pos_weight formula | ✅ Complete |
| **Optimization** | Gradient descent (brief mention in regularization) | ⚠️ Covered lightly |
| **Learning Rate Scheduling** | Cosine annealing, warmup | ⚠️ Not covered (not loss-focused) |
| **Architecture Normalization** | Layer norm, batch norm, L2 norm | ⚠️ Not covered (architectural) |
| **Embedding Dimensions** | min(64, max(4, card/2)) | ⚠️ Not covered (data pipeline) |

**Why some formulas excluded:**
- Learning rate scheduling, batch norm, layer norm are **optimization/architecture details**, not ranking loss/evaluation formulas
- Embedding dimension formula is **data pipeline** knowledge (covered in study_plan/02-data-pipeline.md)
- Gradient descent update rule is **basic optimization**, universally assumed in interviews

**Formulas that SHOULD be asked about in ranking interviews:**
1. ✅ Sigmoid + BCE (binary classification)
2. ✅ Softmax + CE (multi-class)
3. ✅ MSE (regression)
4. ✅ InfoNCE (contrastive learning)
5. ✅ nDCG (ranking evaluation)
6. ✅ Precision/Recall (classification evaluation)
7. ✅ ROC-AUC/PR-AUC (threshold-independent)
8. ✅ L1/L2 (regularization)
9. ✅ Weighted BCE (class imbalance)
10. ✅ Loss function mismatches (conceptual, not formula-based)

---

**Last updated:** 2026-08-31  
**Status:** Complete - Ready for ranking interview prep
