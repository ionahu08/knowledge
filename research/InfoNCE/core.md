# Core - recommendation math (entropy, cross-entropy, softmax, InfoNCE)

The **consolidated knowledge**: a textbook-shaped synthesis of what has actually been learned, rewritten for clean reading rather than chronological order.

**Rules this file follows:**

- **Closed over [`qa.md`](qa.md).** Nothing enters here that isn't already grounded in a Q&A entry. Consolidation *reorganizes* what was learned by asking; it never introduces new material.
- **Rewritable.** Unlike `qa.md` (append-only), sections here may be freely restructured - provenance is preserved in `qa.md`, so nothing is lost by rewriting.
- **Consolidated per-arc, not per-question.** Q&A accumulates in `qa.md` untouched; when an arc completes (~5+ entries forming one coherent story), it is consolidated here in one batched pass, triggered explicitly - never interleaved with Q&A.
- **Intuition-first.** Each section leads with the mental picture and *why the object exists*; the formula appears as the compressed form of that picture, not as the starting point.
- Each section ends with a `*Consolidates: ...*` footnote naming its `qa.md` sources.

> **DRAFT - not yet reviewed.** All sections consolidated 2026-09-13 (corrections applied to sections 3.6, 3.8, 5 and 6.1a; see the Corrections section of qa.md). Reshape freely until the structure matches your mental model; the banner comes off at your direction.

---

## The running example

Everything below uses one scenario. A **friend picks one of 4 movies** - A, B, C, D - each night. Their *habits* are how often they pick each. You want to know how unpredictable they are, and later, what it costs you to be wrong about them.

The habits used throughout:

| | A | B | C | D |
|---|---|---|---|---|
| **habits** | 1/2 | 1/4 | 1/8 | 1/8 |

**Terminology - two axes, kept apart.** A **class** is one of the possible answers (which movie; which catalog entry); it is what a distribution spreads probability *over*, and what the softmax denominator sums over. A **sample** is one training example (one night; one user's click); it is what a batch loops over. **Never write "item $i$" for the index** - that reads as *data sample $i$*. In recommendation the classes genuinely *are* items, which is exactly why "item" stays reserved for the object being recommended and "class" is used for the index.

---

## 1. Entropy

### 1.1 What it measures: how many questions

Your friend picked a movie; you must find out which using only yes/no questions. **The average number of questions you need is the entropy.**

If all 4 movies are equally likely, halve the field each time - *"Is it A or B?"*, then *"Is it A?"* - always **2 questions**. Scaling up:

| movies | questions |
|---|---|
| 2 | 1 |
| 4 | 2 |
| 8 | 3 |
| 1,000,000 | ~20 |

**Every doubling of the options costs exactly one more question.** That "how many doublings?" relationship *is* the logarithm - that is all the log means here. A million movies is only 20 questions because 20 doublings clears a million.

With **habits**, you do better by asking about likely movies first: *"Is it A?"* (done half the time in 1 question), then *"Is it B?"*, and so on - averaging **1.75** questions instead of 2. **Predictability is worth 0.25 questions per night.** Entropy is the cost under the *best possible* strategy.

*Consolidates: [[Entropy with no formulas - the guessing game]], [[What entropy actually measures]]*

### 1.2 Surprise: the same number, seen from the other side

The question-count and "surprise" are one quantity at two moments in time:

- **Before** the answer - *"how many questions will this cost me?"*
- **After** the answer - *"wow, didn't see that coming."*

| movie | how likely | questions | reaction |
|---|---|---|---|
| A | 1/2 | 1 | *"yeah, figured"* |
| B | 1/4 | 2 | *"oh, ok"* |
| C | 1/8 | 3 | *"huh, really?"* |
| D | 1/8 | 3 | *"huh, really?"* |

The movies costing more questions are exactly the ones that surprise more. **Why they line up: a good question halves your *expectation*, not your *list*.** *"Is it A?"* is strong because A is 1 movie of 4 but carries **half the probability** - the answer splits your world 50/50. Questions cut uncertainty, not inventory. *(This is why the formulas are built from probabilities rather than counts.)*

So **surprise = the size of the update to your picture of the world.** Hearing "A" barely moves you - you half-expected it, one halving. Hearing "D" forces you to discard the 7-in-8 of expectation you held - three halvings.

**Cost of one outcome:** an event happening *1 in 8* times needs the field cut 8-fold - 3 doublings - so **3 questions**. In general, an outcome of probability $p$ costs $\log\frac{1}{p}$.

**Why "surprise" is the word that lasts:** the guessing game needs someone playing a game with you. Surprise applies to *any* event - a recommender predicts item 47, the user clicks item 8,000; nobody asked a question, but the model was surprised, and the amount is measurable. That is the version that becomes a training signal.

*Consolidates: [[Why "number of questions" and "surprise" are the same thing]], [[Surprise and questions are the same thing, viewed at two moments]]*

### 1.3 Entropy = expected surprise (and why "expected" is the hard word)

Two scopes, kept apart:

- **Surprise** is about **one night** / one outcome.
- **Entropy** is about **the friend** / the whole distribution - *"how surprised should I expect to be on a typical night?"* A score attached to the friend, not to any evening.

A predictable friend (watches A nearly always) leaves you **hardly ever surprised** -> low entropy. A chaotic friend (uniform) surprises you **every night** -> high entropy.

**The subtlety is what "average" means.** The four surprises are A:1, B:2, C:3, D:3. Averaging *those four numbers* gives $(1+2+3+3)/4 = 2.25$ - **wrong**, because it treats the movies as equally frequent. **Count nights instead:**

| nights | movie | surprise each | total |
|---|---|---|---|
| 4 | A | 1 | 4 |
| 2 | B | 2 | 4 |
| 1 | C | 3 | 3 |
| 1 | D | 3 | 3 |
| **8** | | | **14** |

$$\text{average surprise per night} = 14/8 = \mathbf{1.75}$$

The 2.25 error was **averaging over the menu instead of over your nights.** You don't live on the menu; you live through nights, and most of them are A.

Note it is an *average*: nobody ever asks 1.75 questions or feels 1.75 surprise. It is the long-run cost per night, like "1.8 children per family."

*Consolidates: [[Entropy as expected surprise - and the equation read off it]]*

### 1.4 The equation, read off the table

Push the division into each row of the 8-nights count:

$$\frac{14}{8} = \frac{4{\cdot}1 + 2{\cdot}2 + 1{\cdot}3 + 1{\cdot}3}{8} = \underbrace{\tfrac48}_{p(A)}(1) + \underbrace{\tfrac28}_{p(B)}(2) + \underbrace{\tfrac18}_{p(C)}(3) + \underbrace{\tfrac18}_{p(D)}(3)$$

Those fractions **are** the probabilities - "fraction of nights it happens" and "probability" are the same thing. So the computation was:

$$\text{average surprise} = \sum_{\text{movies}} (\text{how often it happens}) \times (\text{surprise when it does})$$

$$\boxed{\;H(p) = \sum_x p(x)\,\log\frac{1}{p(x)}\;}$$

| symbol | in the movie story |
|---|---|
| $p$ | the friend's habits, all of them |
| $p(x)$ | how often they watch movie $x$ |
| $x$ | a slot taking turns as A, B, C, D |
| $\sum$ | "go down the menu, add the rows" |
| $\log\frac{1}{p(x)}$ | how surprised movie $x$ makes you |
| $H(p)$ | one number: how surprising this friend is overall |

**The formula is the 4-row table** - multiply the two columns, add the results. Nothing is claimed beyond the arithmetic already done by hand.

**Shorthand.** $H(p) = \mathbb{E}_{x\sim p}\!\left[\log\frac{1}{p(x)}\right]$. Here $\mathbb{E}[\cdot]$ is "the average of the stuff in brackets," and $x\sim p$ names **whose nights** you average over. Identical to the sum. It earns its keep when the sum can't be enumerated (a catalog of millions) - and it hints at the practical method: **sample a batch and average.**

**The cosmetic trap.** Textbooks write $H(p) = -\sum_x p(x)\log p(x)$. Same formula: $\log\frac1p = -\log p$. The minus exists only because $\log p$ is negative for probabilities. **On sight, rewrite $-\sum p\log p$ as $\sum p \log\frac1p$ = "how often x how surprising."**

*Consolidates: [[Entropy as expected surprise - and the equation read off it]], [[How to read the notation H(p)]], [[Entropy is the sum, not just one multiplication]]*

### 1.5 What the extremes say

- **Minimum, $H=0$: perfectly predictable.** The friend only ever watches A. Zero questions, zero surprise - the message carries nothing.
- **Maximum, $H = \log N$: uniform.** No habit to exploit, every movie needs a full-length interrogation. 4 movies -> 2 bits; 1M items -> $\log_2 10^6 \approx 20$ bits.
- **Entropy measures how much habit there is to exploit.** More predictable -> fewer questions -> lower entropy.
- **Only the probabilities matter**, never the labels. Permuting which movie is which leaves $H$ unchanged. *(Contrast variance, which depends on the numeric values.)*

**Rare events drive the total.** The predictable friend - A 97%, B/C/D 1% each:

$$H \approx 0.97(0.04) + 3\big(0.01 \times 6.64\big) \approx 0.04 + 0.20 = 0.24 \text{ bits}$$

**0.24 vs. 2.0** for the chaotic friend. But note *where* it comes from: the 97% of boring nights contribute ~0.04; almost all of the total is the **rare shocks**. This is also why the formula is worth having at all - night-counting only works for friendly fractions like halves and eighths; the formula handles 0.97.

**Units:** $\log_2$ -> **bits**; $\ln$ -> **nats**. ML uses nats (clean derivative). Only the constant $\ln 2 \approx 0.693$ separates them; the intuition is identical.

*Consolidates: [[What entropy actually measures]], [[Entropy as expected surprise - and the equation read off it]]*

### 1.6 Derivations you should be able to write

Each derivation starts from something undisputed, makes one move per line, and ends with a number check.

```
D1.1 Surprise must be log(1/p)
  Want: S(1) = 0;  smaller p -> bigger S;  S(p1*p2) = S(p1) + S(p2)
  log(1/(p1*p2)) = log(1/p1) + log(1/p2)      product -> sum
  log(1/1) = 0;  p down -> 1/p up -> log up
  So S(p) = log(1/p).                          Check: p = 1/8 -> 3 bits

D1.2 Entropy from counting nights
  (4*1 + 2*2 + 1*3 + 1*3) / 8
  = (4/8)*1 + (2/8)*2 + (1/8)*3 + (1/8)*3      push /8 into each term
  = sum over x of p(x) * log(1/p(x))            Check: 1.75

D1.3 Uniform over N
  sum over N classes of (1/N) * log N = N * (1/N) * log N = log N     Check: N = 4 -> 2 bits

D1.4 Never negative
  p <= 1 -> 1/p >= 1 -> log(1/p) >= 0; an average of numbers >= 0 is >= 0
```

**Bits vs. nats when reading code.** ln(x) = log2(x) x ln 2, so nats = bits x 0.693. Code uses ln. The (1/2, 1/4, 1/8, 1/8) friend prints 1.213 nats, which is 1.75 bits.

**Why rare events dominate a skewed distribution.** Each row contributes p x surprise. The common outcome has a large p but a surprise near 0 (A at 97%: 0.97 x 0.04 = 0.04). Each rare outcome has a small p but a large surprise (0.01 x 6.64 = 0.07).

*Consolidates: [[Review checkpoint: Section 1 (entropy) and its derivations]]*

---

## 2. Cross-entropy

### 2.1 The story: you've been away a year

You still hold the **old beliefs** about your friend - A 1/2, B 1/4, C 1/8, D 1/8. But they changed while you were gone. **Reality** is now roughly flipped:

| | A | B | C | D |
|---|---|---|---|---|
| your beliefs *(stale)* | 1/2 | 1/4 | 1/8 | 1/8 |
| reality *(new)* | 1/8 | 1/8 | 1/4 | **1/2** |

You don't know this yet. **How surprised are you now, on a typical night?**

### 2.2 The key move: two different things decide your surprise

- **How surprised you feel** at a movie <- **your beliefs.** See A -> *"of course"* -> 1. See D -> *"they never watch D!"* -> 3.
- **How often each movie appears** <- **reality.** Reality does not care what you believe.

**You feel surprise by your old beliefs while living through their new nights.** That split is the entire concept.

Count 8 nights - reality sets the counts, stale beliefs set the sting:

| nights (reality) | movie | your surprise (beliefs) | total |
|---|---|---|---|
| 1 | A | 1 | 1 |
| 1 | B | 2 | 2 |
| 2 | C | 3 | 6 |
| **4** | **D** | **3** | **12** |
| **8** | | | **21** |

$$\text{cross-entropy} = 21/8 = \mathbf{2.625}\text{ per night}$$

**D alone contributes 12 of the 21** - the movie you thought rare is now the most frequent, so you get maximally stung, over and over.

### 2.3 The floor, and the gap

The new habits have the same *shape* as the old (a half, a quarter, two eighths), so their entropy is still **1.75**:

$$\underbrace{2.625}_{\text{what you feel}} \;-\; \underbrace{1.750}_{\text{unavoidable}} \;=\; \underbrace{0.875}_{\text{wasted on being wrong}}$$

**You can never get below 1.75.** The friend is genuinely unpredictable; no amount of learning removes that - it is their entropy. But everything *above* 1.75 is your fault, and is fixable by updating beliefs.

$$\textbf{cross-entropy} \ \ge\ \textbf{entropy},\quad \text{equality exactly when beliefs match reality.}$$

### 2.4 The catastrophe of "impossible"

Had you believed *"they would never watch D - zero chance,"* your surprise the night they watch D is **infinite**: you believed it couldn't happen, and it did. And they now do it half the time -> **infinite average surprise.**

Practical consequence: **models must never output exactly zero probability**, or the loss becomes `inf`/`nan` and training dies.

### 2.5 Why this *is* training

Rename the parts:

| story | machine learning |
|---|---|
| your beliefs | what the model predicts |
| reality | what users actually do |
| your average surprise | **the loss** |

**Training = updating beliefs until you stop being surprised so much.** You cannot reach zero - users are genuinely random, that's their entropy - but you can grind 2.625 down toward 1.75. **Minimizing cross-entropy = making beliefs match reality.**

For a recommender: the model outputs beliefs over the catalog, the user clicks item 8,000, and **the model's surprise at the actual click is the loss.** Averaged over the dataset - cross-entropy.

### 2.6 The one-outcome collapse (what code actually does)

On any *single* night only one movie happened. So for one training example, reality is not a spread - it is *"item 8,000 happened, nothing else did."* The table collapses to **one row**:

$$\text{loss for one example} = \text{your surprise at the thing that actually happened}$$

Everything else drops out - **you cannot be surprised by what did not occur.**

### 2.7 The equation

$$\boxed{\;H(p,q) = \sum_x \underbrace{p(x)}_{\substack{\text{how often}\\ \text{ -  REALITY}}} \times \underbrace{\log\frac{1}{q(x)}}_{\substack{\text{how surprised}\\ \text{ -  BELIEFS}}}\;}$$

| | how often | how surprised |
|---|---|---|
| **entropy** $H(p)$ | reality $p$ | reality $p$ |
| **cross-entropy** $H(p,q)$ | reality $p$ | beliefs $q$ |

**They differ in exactly one slot.** Entropy is the special case where beliefs happen to be correct, so you pay the theoretical minimum. The name *cross* is literal: it **crosses two distributions** - frequencies from one, surprises from the other.

*Consolidates: [[Cross-entropy: the cost of wrong beliefs]], [[Cross-entropy as the surprise you pay for wrong beliefs]], [[Entropy to cross-entropy: the one-letter change]], [[Understanding checkpoint: entropy and cross-entropy together]]*

### 2.8 The two formulas, side by side

The formulas are **not a second topic** - they are the tables already filled in. The 8-nights count $(4{\cdot}1 + 2{\cdot}2 + 1{\cdot}3 + 1{\cdot}3)/8 = 1.75$, written in symbols, *is* the entropy formula.

$$\begin{aligned}
\text{entropy}\quad H(p) &= \sum_x p(x) \times \log\tfrac{1}{p(x)}\\[4pt]
\text{cross-entropy}\quad H(p,q) &= \sum_x \underbrace{p(x)}_{\text{how often it really happens}} \times \underbrace{\log\tfrac{1}{q(x)}}_{\text{how surprised you'd be}}
\end{aligned}$$

**Said out loud:** $H(p)$ - *"Go down the list of classes. For each, multiply how often they watch it by how surprised it makes me. Add up."* $H(p,q)$ - *"Same walk - but* how often *comes from what they actually do, and* how surprised *from what I believe."* So $\sum$ = "go down the list", $p(x)$ = "how often", $\log\frac{1}{\cdot}$ = "how surprised."

**Three facts, stated not proved:**
1. Entropy is never negative, and is exactly 0 only for a totally predictable friend.
2. Entropy is largest when all classes are equally likely; that largest value is $\log N$ - 4 movies -> 2, a million classes -> ~20.
3. **Cross-entropy is never smaller than entropy.** Being wrong can only cost extra surprise, never save any. *This is what makes it a loss function: there is a floor you cannot go below, and the job is to reach it.*

**The form met in code.** On a real example only one class actually occurred, so the sum collapses to one row:

$$\text{loss} = \log\frac{1}{q(\text{class that actually occurred})}$$

One lookup, one log - what `CrossEntropyLoss` computes.

**The same collapse, written with a one-hot label.** Many sources write loss = -(sum over i of y_i * log q_i), where y is one-hot. Friend watched C, so y = (0, 0, 1, 0), and the beliefs are q = (0.84, 0.09, 0.06, 0.01):

```
-(0*log 0.84 + 0*log 0.09 + 1*log 0.06 + 0*log 0.01) = -log 0.06 = log(1/0.06) ~ 4 bits
```

The zeros delete every wrong class. So y is just the "how often" column for a night where one thing happened. Some sources write it as a product first: -log(product over i of q_i^(y_i)). Anything to the power 0 is 1, so again only the true class survives. The power rule log(q^y) = y * log q turns that product into the sum above.

**Notation clash.** Those sources often call the model's beliefs p and the truth y. These notes call the truth p and the beliefs q. Read by role: whatever sits inside the log is the beliefs.

**Cosmetic warning:** $-\log q(x)$ is the same as $\log\frac{1}{q(x)}$ - flipping the fraction inside a log flips the sign. On seeing a leading minus, mentally flip it back to $1/q$ and read **"how surprised."**

*Consolidates: [[The formulas, lightly - entropy and cross-entropy side by side]], [[Why the one-hot label appears as an exponent]]*

---

## 3. Softmax

### 3.1 The gap it fills

Sections 1-2 assumed you *have* beliefs. A model does not - it looks at a class and emits a **score**:

| class | score |
|---|---|
| A | 3.2 |
| B | 1.0 |
| C | 0.5 |
| D | -1.2 |

Higher = the model likes it more; that is all a score means. But cross-entropy needs **beliefs** - numbers in $[0,1]$ summing to 1 across the classes. **Softmax is the converter: scores in, beliefs out.**

### 3.2 Why you can't just divide by the total

$3.2 + 1.0 + 0.5 - 1.2 = 3.5$, giving $A = 3.2/3.5 = 0.91$ but $D = -1.2/3.5 = -0.34$ - **a negative probability.** Broken.

**The problem is the minus signs**, so kill those first.

### 3.3 The fix: make everything positive, then divide

$e^x$ turns any number positive without scrambling the order:

| class | score | $e^{\text{score}}$ | / total | belief |
|---|---|---|---|---|
| A | 3.2 | 24.53 | 24.53 / 29.20 | **0.84** |
| B | 1.0 | 2.72 | 2.72 / 29.20 | **0.09** |
| C | 0.5 | 1.65 | 1.65 / 29.20 | **0.06** |
| D | -1.2 | 0.30 | 0.30 / 29.20 | **0.01** |
| | | **29.20** | | **1.00** |

Two steps - **exponentiate, then divide by the total.** The model now says *"84% chance they watch A tonight."*

### 3.4 The property that makes $e^x$ the right choice: only gaps matter

**The core insight: gaps matter, absolute values don't.** 

Add 10 to every score (13.2, 11.0, 10.5, 8.8) and the beliefs come out **identical** - because $e^{3.2+10} = e^{3.2}e^{10}$, and the shared factor $e^{10}$ cancels top and bottom.

Proof with concrete gaps: 
- Gap 1->2 = 1; ratio is $e^2 / e^1 = e^1 = e$
- Gap 11->12 = 1; ratio is $e^{12} / e^{11} = e^1 = e$

Same gap always produces the same ratio, no matter the absolute values. **You never care that a class scored 3.2, only that it scored 2.2 more than another.**

And the gaps translate cleanly - A beats B by 2.2, so A is $e^{2.2} \approx 9\times$ more likely. Check: $0.84 / 0.09 \approx 9$.

**A 1-point lead always means "$e$ times more likely," anywhere on the scale** - a lead from 0->1 buys exactly what 100->101 buys. That consistency is why $e^x$ and not some other positive-making trick:

| alternative | why it fails |
|---|---|
| square everything | destroys the order - $-5 \to 25$ beats $3 \to 9$ |
| shift everything above zero | every belief then depends on the *worst* class present; add one terrible new class and all probabilities move |

### 3.5 Why it's called *soft*

A **hard** max crowns the winner outright - A = 1, everything else 0. Two problems: it discards all information about the runners-up, and it is a **cliff** - nudging B's score does nothing at all, until it overtakes A and everything flips at once. No slope means **no gradient**, so it cannot be trained on.

Softmax is the smooth version: the winner takes most of the mass, everyone keeps a slice, and small score changes produce small belief changes. **Smooth means trainable.**

### 3.6 Temperature: one knob

Divide every score by T before exponentiating. For fixed scores, T sets how sharp the beliefs are.

A beats B by 2.2 points. Dividing by T turns that gap into 2.2 / T.

| T | A-B gap after dividing | A's belief | A vs. B |
|---|---|---|---|
| 0.5 | 4.4 (doubled) | 0.98 | e^4.4 ~ 81x more likely |
| 1 | 2.2 (as-is) | 0.84 | e^2.2 ~ 9x more likely |
| 2 | 1.1 (halved) | 0.59 | e^1.1 ~ 3x more likely |

**Temperature as a ratio dial:** as T goes up, the ratio between classes shrinks toward 1. Beliefs get more uniform, so the model looks less confident. As T goes down, the ratios grow and beliefs get sharper.

In one line: q_i / q_j = e^((s_i - s_j) / T). Only the gap and T appear.

**Whether T matters for training** is a separate question (section 3.8). Short version: if the model can make its scores as large as it likes, it can undo any T. T only has real force when scores are capped (section 5.6).

### 3.6a Softmax as a safety guarantee

Section 2.4 showed the catastrophe: believe something is impossible (q = 0), watch it happen, and the loss is log(1/0) = infinite. Training breaks.

**Softmax can never output exactly zero.** Even a score of -1000 gives e^(-1000) > 0, which after dividing by the total is tiny but positive. **The model always leaves a crack open for every class.** So cross-entropy on softmax output is always finite.

### 3.7 The equation

With i and j both indexing **classes**:

```
softmax(class i) = e^(s_i) / (sum over classes j of e^(s_j))
```

**Top:** make this class's score positive. **Bottom:** the total over all classes, so the result is a share of 1. It is the two-step table of section 3.3.

*Consolidates: [[Softmax - turning model scores into beliefs]], [[Softmax understanding checkpoint: gaps, temperature, and confidence]], [[Correction: wrong numbers in the temperature tables]]*

### 3.8 Training signal: why softmax trains, and how big the push is

**Hard max has no slope.** Hard max gives 1 to the top score and 0 to the rest. Nudge a losing score and nothing changes, until it overtakes the winner and everything flips. On the flat parts the optimizer gets no signal, so it cannot train.

**Softmax is smooth.** A small score change gives a small belief change. There is always a direction to follow.

**How big is the push? Derive it.** One example, true class y, and Z = the sum over all classes j of e^(s_j):

```
loss = log(1 / q_y)
     = -log( e^(s_y) / Z )          definition of q_y
     = -s_y + log Z                  log of a fraction = log top - log bottom

d(-s_y)  / d s_k = -1 if k = y, else 0
d(log Z) / d s_k = (1/Z) * e^(s_k)   chain rule, since dZ / d s_k = e^(s_k)
                 = q_k

d loss / d s_k   = q_k - y_k         y_k = 1 for the true class, 0 otherwise
```

**The push on each score is belief minus truth.**

| situation | belief on the true class | push on the true score (q - 1) |
|---|---|---|
| confident and right | 0.99 | -0.01 (tiny) |
| unsure | 0.50 | -0.50 |
| confident and wrong | 0.01 | -0.99 (largest) |

Each wrong class k gets a push of +q_k. The more belief it took, the harder it is pushed down.

**Correction to earlier notes.** Earlier notes said "confidence kills learning." That holds only when the model is confident **and right**. A confident wrong model gets the largest push. The earlier table (0.99 split = weak, 0.50 split = strong) described softmax alone. The log in cross-entropy cancels that flattening.

**Temperature and training.** With temperature the scores become s / T, and the push on s_k becomes (q_k - y_k) / T. But when scores are unbounded, the last layer is s = W h, so s / T = (W / T) h. Dividing by T is the same as using smaller weights. The model can learn bigger weights and undo any T. So in ordinary classification T is not a learning dial, and standard training keeps T = 1.

**Correction to earlier notes.** Earlier notes gave a schedule: high T early for fast learning, low T late to prevent overfitting. That schedule had no source. "Low T prevents overfitting" also points the wrong way, since sharper beliefs are more overconfident. Temperature matters when scores are capped, as with normalized embeddings (section 5.6).

*Consolidates: [[Softmax mechanics: why smoothness matters for training]], [[Correction: the push from softmax + cross-entropy is q - y]], [[Correction: temperature only matters when scores are capped]], [[Temperature schedule for normal (unbounded) classification]]*

## 4. InfoNCE

### 4.1 The problem: a million classes

Sections 1-3 worked because there were 4 movies. Make it real - a catalog of 1,000,000. Softmax needs its denominator, so every training example costs:

- Score 1,000,000 items
- Exponentiate 1,000,000 values
- Sum them all
- Compute one log

A million exponentials per example, across millions of examples. **Computationally impossible.**

**The wasteful insight:** What the loss actually uses is just one number: log(1/q(clicked item)). The other 999,999 probabilities in the denominator exist purely to normalize. You compute a million exponentials for one useful number. **The denominator is wasted computation.**

### 4.2 The solution: sample a shortlist

Instead of scoring all 1,000,000 items, for each training example:
1. Keep the positive (item the user clicked)
2. Randomly sample a few negatives (e.g., 7 other items from the catalog)
3. Score only these 8 items
4. Compute softmax + cross-entropy over the 8

**The question stays the same: "Which item did the user click?"** But instead of picking from a million, pick from 8. **The question kept its shape and lost its cost.**

| | Full problem | Shortlist |
|---|---|---|
| Classes | 1,000,000 | 8 |
| Exponentials per example | 1,000,000 | 8 |
| Compute | impossible | cheap |
| Learning objective | still: discriminate real from others | still: discriminate real from others |

**Why this works:** A model good at picking the real item from 7 random ones has learned to discriminate real from noise. That knowledge generalizes to picking from a million - it has implicitly learned what makes an item "real."

This is the core claim of Noise Contrastive Estimation (NCE): **Don't learn the full distribution. Learn to tell real from fake.** A model excellent at distinguishing real data from noise has implicitly learned the real distribution's structure.

### 4.3 Score, softmax, and cross-entropy

**Score the 8** (raw scores as in section 3.1 - the model rates "how well does this fit this person?"):

| candidate | score | e^score | softmax |
|---|---|---|---|
| **Inception (positive)** | **3.2** | 24.53 | **0.67** |
| Shrek 2 | 1.0 | 2.72 | 0.07 |
| documentary | 0.5 | 1.65 | 0.05 |
| rom-com | -1.2 | 0.30 | 0.01 |
| action film | 0.3 | 1.35 | 0.04 |
| foreign drama | -0.5 | 0.61 | 0.02 |
| thriller | 1.5 | 4.48 | 0.12 |
| kids' movie | 0.0 | 1.00 | 0.03 |
| | | **sum: 36.64** | **1.00** |

**The magic is in that denominator: 36.64 sums over 8 candidates, not 1,000,000.** Same softmax, same pipeline, vastly cheaper.

**Grade it.** Truth is one-hot on the positive, so cross-entropy computes:

loss = log(1 / 0.67) ~ 0.58 bits

**This is where InfoNCE lives:** The standard softmax + cross-entropy pipeline (section 6.1a), applied to a shortlist instead of the full catalog. Temperature, gradients, and all mechanics work identically. **Only the denominator scope changed.**

**Is 0.58 good?** Only against the scale:

| belief on the positive | loss | meaning |
|---|---|---|
| 1.00 | 0 bits | perfect, nothing left to learn |
| 0.67 | 0.58 bits | our model - doing well |
| 0.125 (= 1/8) | **3 bits** | **pure guessing** |
| 0.01 | 6.6 bits | confidently wrong |

**Ignorance costs exactly $\log_2(\text{number of candidates})$** - the max-entropy fact from section 1.5 reappearing. With 8 candidates that is 3 bits, so 0.58 against a 3-bit baseline means real learning.

### 4.4 Why the model cannot cheat

**Cheat 1 - "always pick slot 1."** The positive is always the right answer, so why not learn the position? **Because the model never sees the slots.** It is handed one *(person, movie)* pair at a time and scores it in isolation; the lineup is assembled only afterward, when the 8 scores are collected. There is no position to exploit.

**Cheat 2 - "score everything enormously high."** Adding 10 to all 8 scores gives **identical** beliefs and an identical loss (section 3.4 - only gaps matter; the shared $e^{10}$ cancels). Inflation is invisible to the loss.

**So exactly one lever exists:** raise the positive's score *relative to* the negatives. The model cannot succeed by being generous or harsh - only by being **discriminating.** That is what *contrastive* means mechanically: not "learn what this person likes" in the abstract, but "learn what separates a real choice from random junk."

**The consequence worth remembering.** Because only gaps matter, the model never learns an absolute answer - it learns a **comparison**. The 0.67 does *not* mean "67% chance they watch Inception tonight"; it means "among these 8 candidates, Inception is the most likely real one." Swap the fakes and the number changes. **So an InfoNCE model's softmax output is not a calibrated click probability - it is a ranking signal, calibrated against whatever noise was sampled.** Usually fine, since recommendation needs order more than honest probabilities, but it is why the choice of negatives matters so much.

### 4.5 What "NCE" means - and why it is not trivial

**N**oise **C**ontrastive **E**stimation:

- **Noise** - the random fakes. In the original paper they are literally *noise samples*. A negative is noise you are asking the model to reject.
- **Contrastive** - you learn by **telling things apart**, not by modeling directly. *To catch counterfeit money you never memorize every genuine bill; you just practice real-or-fake - and someone excellent at catching fakes has, without intending to, learned what makes a bill genuine.*
- **Estimation** - estimating the model's parameters is still the goal. The contrast task is a *means*.

**The mechanics are simple; the claim is not.** Notice the quiet swap:

| | |
|---|---|
| what you **want** | *"which of 1,000,000?"* |
| what you **train on** | *"which of these 8?"* |

**Different tasks**, with no obvious reason the easy one answers the hard one. NCE (Gutmann & Hyvarinen, 2010) was built for a worse case - models whose denominator is not merely expensive but **uncomputable** - and its insight sidesteps it:

> **Don't learn the distribution. Learn to distinguish real data from noise.**

**Classification needs no normalizer**, so the impossible denominator is never computed. The non-obvious payoff is that **a model good at spotting fakes has implicitly learned the real distribution.** That claim needed proving - which is why this is a named technique rather than folklore. More negatives make the shortlist a better stand-in for the full catalog.

*(**NCE vs. InfoNCE:** original NCE asks a **binary** question - "is this one real or noise?" - one candidate at a time. **InfoNCE** asks a **multi-way** question - "which of these 8?" - hence softmax. The **Info** prefix refers to a mutual-information connection, not needed to use the method.)*

### 4.6 The equation and the three dials

$$\boxed{\;\text{loss} = -\log \frac{e^{s(\text{positive})/\tau}}{e^{s(\text{positive})/\tau} + \sum_{\text{fakes}} e^{s(\text{fake})/\tau}}\;}$$

In words: *"how surprised was the model by the truth, in a multiple-choice quiz among the sampled candidates?"*

**The gotcha:** the positive is **in the denominator too** - it is a softmax over the whole lineup, not over the fakes only.

| dial | effect |
|---|---|
| **number of negatives** | 1 -> coin flip, little signal. 1,000 -> hard exam, much closer to the true million-way problem. More = better signal, more compute |
| **temperature $\tau$** | divides the scores before softmax (section 3.6). Low -> gaps magnified -> decisive. High -> squashed -> forgiving. Typically ~0.05-0.1 in retrieval, where it must be small (section 5.6) |
| **which negatives** | random negatives are easy, since a random movie is obviously wrong. **Hard negatives** (plausible but wrong) teach more. Each negative is pushed down by its belief q (section 3.8), so a negative the model scores high gets the biggest push |

*Consolidates: [[InfoNCE step by step - softmax + cross-entropy on a shortlist]], [[What "NCE" means - and why the method is less trivial than it looks]], [[InfoNCE emergence: why sampling negatives approximates the full problem]]*

---

## 5. Two-tower retrieval - InfoNCE in production

### 5.1 Two towers that never talk

```
user features -> [USER TOWER] -> u
item features -> [ITEM TOWER] -> v
score = u . v        (dot product)
```

The towers meet only at the final dot product. **That separation is why the architecture exists.** With 10 million items, you cannot run a model on every (user, item) pair for every request.

| phase | what happens | time |
|---|---|---|
| training | both towers train together on InfoNCE loss | hours |
| serving, offline | run every item through the item tower once; store the v's in an index | hours |
| serving, online | run the user tower once; nearest-neighbor lookup in the index | milliseconds |

The item tower never sees the user. So item embeddings are computed once and reused.

**The price:** no user x item feature interactions. So two-tower is used for **retrieval** (grab ~1,000 candidates fast), and a heavier model reranks them after.

*Consolidates: [[Two-tower + in-batch negatives - is the similarity score the logit?]], [[Two-tower architecture: splitting for scale]]*

### 5.2 The similarity is the logit

A logit is the raw score fed to softmax. So mechanically, the dot product is the logit. The deeper reason:

```
ordinary classifier:  logit_i = W_i . h
two-tower:            logit_i = v_i . u
```

**Same equation.** The item embedding v_i sits where a classifier's weight row W_i sits. So the item tower is the output layer of a classifier. The difference: each "weight row" is computed from item features, not stored as a free parameter.

**Cold start follows from this.** A normal classifier cannot predict a class it has no weight row for. A new item just passes through the item tower and gets an embedding. No new parameters, no retraining.

**The boundary.** This works for a new item with **zero engagement but known feature values** (category = travel, region = europe, all seen in training). It does not work for a **feature value never seen in training**, such as a brand-new category "cooking". The embedding lookup has no learned row for it. That case needs other tools: feature hashing, pre-trained embeddings, or retraining.

*Consolidates: [[Two-tower + in-batch negatives - is the similarity score the logit?]], [[Two-tower cold start: new items vs. new feature values]]*

### 5.3 In-batch negatives - the B x B matrix

Take a batch of 4 real pairs: Alice -> Inception, Bob -> Shrek 2, Carol -> documentary, Dave -> thriller. Embed all users and all items, then compute every dot product:

| | Inception | Shrek 2 | doc | thriller |
|---|---|---|---|---|
| **Alice** | **3.2** | 1.0 | 0.5 | 1.5 |
| **Bob** | 0.8 | **2.9** | 0.2 | 1.1 |
| **Carol** | 0.4 | 0.1 | **3.5** | 0.7 |
| **Dave** | 1.6 | 0.9 | 0.6 | **3.1** |

**Diagonal = the real pairs (positives). Off-diagonal = negatives.**

**Read one row at a time.** Alice's row is a 4-way quiz: "which item did Alice actually interact with?" It is the lineup of section 4.2. Softmax it: total = 33.38, belief in Inception = 24.53 / 33.38 = 0.735, loss = log2(1 / 0.735) ~ 0.44 bits. Average over all rows.

**The negatives are free.** Bob's, Carol's and Dave's items were already embedded for their own positives. So each user gets B - 1 negatives with no extra sampling and no extra forward passes. It costs one matrix multiply.

### 5.4 In code

```python
u = user_tower(user_features)     # B x d
v = item_tower(item_features)     # B x d
logits = u @ v.T / temperature    # B x B, the similarity matrix
labels = arange(B)                # the right answer for row i is column i
loss = cross_entropy(logits, labels)
```

`labels = arange(B)` means "the answer is the diagonal."

### 5.5 The mapping

| movie lineup | two-tower |
|---|---|
| the 8 candidates | the B items in the batch |
| the positive | the diagonal entry |
| the 7 random fakes | the other users' items |
| the model's score | u . v similarity = **the logit** |
| softmax over 8 | softmax over one row |
| one-hot on the real one | `label = row index` |

*Consolidates: [[Two-tower + in-batch negatives - is the similarity score the logit?]], [[In-batch negatives: getting free negatives from the training batch]]*

### 5.6 Gotcha 1: normalized embeddings need a small tau

**The cap.** L2-normalized embeddings make the dot product a cosine. Every score is in [-1, 1], so the largest possible gap between two scores is 2. With tau = 1, the positive can beat a negative by at most e^2 ~ 7x.

**What the cap does.** Take a perfect model: the positive has cosine 1.0, and 999 negatives have cosine 0.

| tau | positive's score after dividing | belief on the positive | loss |
|---|---|---|---|
| 1 | 1 | e^1 / (e^1 + 999) = 0.003 | ~8.5 bits |
| 0.05 | 20 | e^20 / (e^20 + 999) ~ 1.0 | ~0 bits |

Pure guessing among 1,000 candidates costs log2(1000) ~ 10 bits. **With tau = 1, even a perfect model barely beats guessing.** The loss keeps pushing the positive up (q - 1 ~ -1), but its score is already at the ceiling. Dividing by tau = 0.05 stretches the range from [-1, 1] to [-20, 20], so real separation becomes possible. **Without a small tau, the model barely trains.** Typical values are 0.05 to 0.1.

**How this differs from unbounded scores (section 3.8).** Both can give a flat softmax, and the push formula is the same in both: q - y. The difference is what the model can do about it.

| | unbounded scores | cosine scores |
|---|---|---|
| example scores | 1.0, 0.5, 0.0, -0.5 | 0.95, 0.85, 0.75, 0.65 |
| softmax with T = 1 | 0.46, 0.28, 0.17, 0.10 | 0.29, 0.26, 0.24, 0.21 |
| can the gaps keep growing? | yes, the model widens them as it learns | no, capped at 2 |
| is a temperature needed? | no, the model can undo any T | yes, a small tau is required |

With tau = 0.05, the cosine example becomes scores 19, 17, 15, 13, and softmax 0.87, 0.12, 0.02, 0.00.

**The rule: temperature matters only when the model cannot rescale its own scores.**

**Correction to earlier notes.** An earlier table said a flat softmax gives "strong gradients" with unbounded scores and "weak gradients" with cosine scores. That row was wrong: the same softmax output gives the same push, q - y. The same table claimed both examples give softmax (0.55, 0.30, 0.10, 0.05). The real outputs are in the table above. The learnable-vs-capped distinction itself was right.

*Consolidates: [[Apparent contradiction: Phase 2 (small gaps, fast learning) vs. Gotcha 1 (small gaps, weak learning)]], [[Two types of "flat softmax" - and how to fix each]], [[Correction: temperature only matters when scores are capped]]*

### 5.7 Gotcha 2: popularity bias and logQ correction

**The problem.** In-batch negatives are other users' positives, so they follow the **interaction distribution**. Popular items show up as negatives in many rows.

| | trending | good | niche |
|---|---|---|---|
| user1 | **click** | 0 | 0 |
| user2 | **click** | 0 | 0 |
| user3 | 0 | **click** | 0 |
| user4 | 0 | 0 | **click** |

Trending is a negative for user3 and user4. Across many batches, it gets pushed down far more often than niche items. **The model learns to under-score popular items**, even though they are often good recommendations.

**The fix: logQ correction.** During training, before softmax, adjust each logit using p_i, how often item i appears in interactions:

```
corrected logit_i = logit_i - log(p_i)
```

**Watch the sign.** log(p_i) is negative, so this **adds** to every logit. It adds more to rare items:

| item | p_i | log(p_i) | change to the logit |
|---|---|---|---|
| trending | 0.40 | -0.92 | +0.92 |
| niche | 0.02 | -3.91 | +3.91 |

**Why this cancels popularity.** From section 3.8, a negative j is pushed down by its belief q_j. That belief grows with e^(corrected logit) = e^(logit_j) / p_j.

```
times item j appears as a negative     grows with p_j
push each time it appears               grows with e^(logit_j) / p_j
total push                              grows with e^(logit_j)      p_j cancels
```

Popular items appear more often, but each appearance pushes them less. The total push no longer depends on popularity. The correction is for training only; serving uses the raw score u . v.

**Correction to earlier notes.** Earlier notes wrote "subtract log(0.40) ~ 0.916." Since log(0.40) = -0.916, subtracting it adds 0.916. Niche items get the bigger boost.

**In production,** logQ correction is standard for in-batch training. Without it, retrieval drifts away from popular items that many users would like.

*Consolidates: [[Gotcha 2: Why do popular items get suppressed in recommendations?]], [[Correction: false negatives, logQ sign, and batch size]]*

### 5.8 Gotcha 3: false negatives

**The problem.** Some off-diagonal items are items the user would like but never saw. Alice clicked Inception. Shrek 2 sits in her row as a negative, but she would have loved it. The model is trained to say "Shrek 2 is not for Alice," which is wrong. This is noise in the training signal.

**The worst case: the same item twice in one batch.** In the table in section 5.7, user1 and user2 both clicked trending. In a real B x B batch, trending is a column twice. So user1's own positive also appears as a negative in user1's row. Implementations often mask these duplicate entries.

**Why it is tolerable.** In a large catalog with varied tastes, most other users' items are true negatives for this user. The mislabeled ones are a small share of each row.

**Correction to earlier notes.** Earlier notes said larger batches dilute false negatives (3% at B = 32, 0.1% at B = 2,000). That table assumed exactly one false negative per batch at every size. All in-batch negatives come from the same interaction distribution. So the **share** of false negatives stays about the same as B grows; only the **count** grows. Larger batches help for a different reason: more negatives (section 5.9).

*Consolidates: [[Gotcha 3: Why are false negatives acceptable?]], [[In-batch negatives: getting free negatives from the training batch]], [[Correction: false negatives, logQ sign, and batch size]]*

### 5.9 Gotcha 4: batch size is a quality knob

In most deep learning, batch size is mainly a memory and speed setting. In two-tower training with in-batch negatives, **batch size sets the number of negatives**: each user gets B - 1.

| B | negatives per user | the quiz |
|---|---|---|
| 32 | 31 | pick 1 of 32, easy |
| 256 | 255 | pick 1 of 256 |
| 4,096 | 4,095 | pick 1 of 4,096, hard |

More negatives make the quiz harder, and the shortlist becomes a better stand-in for the full catalog (section 4.6). That usually gives a better model. This is why two-tower retrieval trains with batches in the thousands.

**Correction to earlier notes.** Earlier notes claimed B = 2,048 is "close to" a 10M-item problem, and that doubling the batch "roughly doubles" quality. Neither claim had a source; 4,096 is still tiny next to 10M. The safe statement is the direction only: more negatives usually help.

| setting | role in two-tower |
|---|---|
| learning rate | how big each update is |
| **batch size** | **how many negatives, so how hard the quiz is** |
| temperature | how much the capped cosine gaps get stretched |
| logQ | cancels popularity out of the negatives' push |

*Consolidates: [[Gotcha 4: Batch size controls model quality in two-tower]], [[Correction: false negatives, logQ sign, and batch size]]*

### 5.10 Summary: the four gotchas

| gotcha | root problem | fix |
|---|---|---|
| normalized embeddings | cosine caps score gaps at 2, so even a perfect model stays near guessing | small tau (0.05 to 0.1) |
| popularity bias | popular items appear as negatives more often and get under-scored | logQ: logit - log(p_i), in training only |
| false negatives | some negatives are items the user would like | accept as noise in a large catalog; mask duplicate items in a batch |
| batch size | few negatives make an easy quiz | large batches (thousands) |

*Consolidates: the entries listed under sections 5.6 to 5.9*

---

## 6. How they connect

### 6.1 The whole pipeline

$$\underbrace{\text{model scores}}_{3.2,\ 1.0,\ 0.5,\ -1.2} \;\xrightarrow{\ \textbf{softmax}\ }\; \underbrace{\text{beliefs } q}_{0.84,\ 0.09,\ 0.06,\ 0.01} \;\longrightarrow\; \underbrace{\text{a class actually occurs}}_{\text{the user clicks}} \;\xrightarrow{\ \textbf{cross-entropy}\ }\; \underbrace{\text{loss}}_{\text{how surprised were you?}}$$

**Softmax manufactures the $q$ that cross-entropy consumes.** That is the entire relationship between section 2 and section 3 - they are not two techniques, they are two stages of one path from raw scores to a trainable number.

### 6.1a The pipeline in detail

**Stage 1: raw scores.** The model outputs any real number per class: A 3.2, B 1.0, C 0.5, D -1.2.

**Stage 2: softmax makes valid beliefs.** q_i = e^(s_i) / (sum over j of e^(s_j)). Output: A 0.84, B 0.09, C 0.06, D 0.01. Each is in [0, 1] and they sum to 1. That is exactly the form cross-entropy needs.

**Stage 3: cross-entropy grades it.** The user clicked A:

```
loss = log2(1 / 0.84) ~ 0.25 bits      (0.17 nats, the unit ML code reports)
```

**Stage 4: the push goes back.** From section 3.8, the push on each score is q - y. A gets 0.84 - 1 = -0.16, so A's score goes up. B gets +0.09, C +0.06, D +0.01, so those go down.

**Softmax keeps it safe.** Softmax never outputs exactly 0, so the loss is never infinite.

**Temperature on the same scores.** Dividing by T before softmax changes the beliefs and the loss for these fixed scores:

| T | beliefs (A, B, C, D) | loss if the user clicked A |
|---|---|---|
| 0.5 | 0.983, 0.012, 0.004, 0.000 | 0.02 bits |
| 1 | 0.840, 0.093, 0.056, 0.010 | 0.25 bits |
| 2 | 0.587, 0.195, 0.152, 0.065 | 0.77 bits |

A bigger loss here does not mean faster training. A model with unbounded scores can rescale them and undo T (section 3.8).

**Correction to earlier notes.** This table earlier had wrong beliefs for T = 0.5 and T = 2. It gave the T = 1 loss in nats but labeled it bits. It also called temperature "a learning-rate dial disguised as a confidence dial." See section 3.8.

**End-to-end smoothness:** each stage produces exactly what the next stage needs, and every step is smooth. So the whole pipeline is differentiable and trainable.

*Consolidates: [[Softmax + cross-entropy pipeline: end-to-end coherence]], [[Correction: wrong numbers in the temperature tables]], [[Correction: the push from softmax + cross-entropy is q - y]]*

### 6.2 Entropy -> cross-entropy is one substitution

In $H(p) = \sum_x p(x)\log\frac{1}{p(x)}$ the distribution $p$ appears **twice**, in two different roles: the outer $p(x)$ is *how often the world produces $x$* (reality, the sampling weights), and the inner one is *the code you built* (your beliefs). Entropy is the coincidence case - you believe exactly what is true, so you pay the minimum. **Decouple the two roles - reality stays $p$, beliefs become $q$ - and cross-entropy appears.** Everything downstream hangs off that one swap.

### 6.3 Softmax is what makes cross-entropy safe

From section 2.4: believing something is impossible and then watching it happen costs **infinite** surprise, and in code that means `inf`/`nan`.

**Softmax can never output exactly zero** - $e^x > 0$ even for a score of $-1000$. So the model always leaves a crack open for every class, and the loss can never blow up.

The two objects are therefore more than merely compatible: **softmax structurally guarantees the precondition cross-entropy needs.** It is not a coincidence that they are always seen together.

### 6.4 InfoNCE is the same loss, over a shortlist

$$\begin{aligned}
\text{softmax over \textbf{all} } 10^6 \text{ classes} + \text{cross-entropy} &= \text{what you wanted - impossible}\\
\text{softmax over } 8 \text{ \textbf{sampled} classes} + \text{cross-entropy} &= \textbf{InfoNCE}
\end{aligned}$$

**InfoNCE introduces no new machinery.** Softmax, cross-entropy and one-hot labels are all sections 2-3. The single new idea is **sample a small set of classes instead of using all of them** - and what earns it a name is not the mechanics but the claim (section 4.5) that the cheap question recovers the expensive question's answer.

### 6.5 The whole chain - four names, two ideas

$$\begin{array}{lll}
\textbf{surprise} & \log\tfrac{1}{p} & \text{the cost of one outcome}\\
\textbf{entropy} & \mathbb{E}_p[\text{surprise under } p] & \text{average surprise when beliefs are \textbf{right} - the floor}\\
\textbf{cross-entropy} & \mathbb{E}_p[\text{surprise under } q] & \text{average surprise when beliefs are \textbf{wrong} - the loss}\\
\textbf{softmax} & e^{s_i} / \textstyle\sum_j e^{s_j} & \text{how raw scores \textbf{become} the beliefs } q\\
\textbf{InfoNCE} & \text{same loss, sampled classes} & \text{the \textbf{affordable} version at catalog scale}
\end{array}$$

Read top to bottom, it is one path: *a cost per outcome -> averaged -> averaged with the wrong beliefs -> where those beliefs come from -> how to afford it.*

**And underneath, only two genuinely distinct ideas:**

1. **Surprise is $\log\frac{1}{p}$** - forced, because surprises from independent events must *add* while their probabilities *multiply*, and the logarithm is the only bridge between the two.
2. **Averages weight by what actually happens** - over your nights, not over the menu. This is the $p(x)$ standing outside every formula, and the reason $(1{+}2{+}3{+}3)/4 = 2.25$ was wrong and $1.75$ was right.

Everything else in these six sections is those two ideas plus bookkeeping: swapping which distribution sits inside the log (cross-entropy), manufacturing a valid $q$ from scores (softmax), and shrinking the class list to something you can afford (InfoNCE).

*Consolidates: [[What entropy actually measures]], [[Cross-entropy as the surprise you pay for wrong beliefs]], [[Softmax - turning model scores into beliefs]], [[InfoNCE step by step - softmax + cross-entropy on a shortlist]]*
