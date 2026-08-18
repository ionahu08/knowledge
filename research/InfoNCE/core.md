# Core — recommendation math (entropy · cross-entropy · softmax · InfoNCE)

The **consolidated knowledge**: a textbook-shaped synthesis of what has actually been learned, rewritten for clean reading rather than chronological order.

**Rules this file follows:**

- **Closed over [`qa.md`](qa.md).** Nothing enters here that isn't already grounded in a Q&A entry. Consolidation *reorganizes* what was learned by asking; it never introduces new material.
- **Rewritable.** Unlike `qa.md` (append-only), sections here may be freely restructured — provenance is preserved in `qa.md`, so nothing is lost by rewriting.
- **Consolidated per-arc, not per-question.** Q&A accumulates in `qa.md` untouched; when an arc completes (~5+ entries forming one coherent story), it is consolidated here in one batched pass, triggered explicitly — never interleaved with Q&A.
- **Intuition-first.** Each section leads with the mental picture and *why the object exists*; the formula appears as the compressed form of that picture, not as the starting point.
- Each section ends with a `*Consolidates: ...*` footnote naming its `qa.md` sources.

> ⚠️ **draft — not yet reviewed.** All sections consolidated through 2026-08-09 (Phase 3 Module 3 Gotcha 1). Reshape freely until the structure matches your mental model; the banner comes off at your direction.

---

## The running example

Everything below uses one scenario. A **friend picks one of 4 movies** — A, B, C, D — each night. Their *habits* are how often they pick each. You want to know how unpredictable they are, and later, what it costs you to be wrong about them.

The habits used throughout:

| | A | B | C | D |
|---|---|---|---|---|
| **habits** | 1/2 | 1/4 | 1/8 | 1/8 |

**Terminology — two axes, kept apart.** A **class** is one of the possible answers (which movie; which catalog entry); it is what a distribution spreads probability *over*, and what the softmax denominator sums over. A **sample** is one training example (one night; one user's click); it is what a batch loops over. **Never write "item $i$" for the index** — that reads as *data sample $i$*. In recommendation the classes genuinely *are* items, which is exactly why "item" stays reserved for the object being recommended and "class" is used for the index.

---

## 1. Entropy

### 1.1 What it measures: how many questions

Your friend picked a movie; you must find out which using only yes/no questions. **The average number of questions you need is the entropy.**

If all 4 movies are equally likely, halve the field each time — *"Is it A or B?"*, then *"Is it A?"* — always **2 questions**. Scaling up:

| movies | questions |
|---|---|
| 2 | 1 |
| 4 | 2 |
| 8 | 3 |
| 1,000,000 | ~20 |

**Every doubling of the options costs exactly one more question.** That "how many doublings?" relationship *is* the logarithm — that is all the log means here. A million movies is only 20 questions because 20 doublings clears a million.

With **habits**, you do better by asking about likely movies first: *"Is it A?"* (done half the time in 1 question), then *"Is it B?"*, and so on — averaging **1.75** questions instead of 2. **Predictability is worth 0.25 questions per night.** Entropy is the cost under the *best possible* strategy.

*Consolidates: [[Entropy with no formulas — the guessing game]], [[What entropy actually measures]]*

### 1.2 Surprise: the same number, seen from the other side

The question-count and "surprise" are one quantity at two moments in time:

- **Before** the answer — *"how many questions will this cost me?"*
- **After** the answer — *"wow, didn't see that coming."*

| movie | how likely | questions | reaction |
|---|---|---|---|
| A | 1/2 | 1 | *"yeah, figured"* |
| B | 1/4 | 2 | *"oh, ok"* |
| C | 1/8 | 3 | *"huh, really?"* |
| D | 1/8 | 3 | *"huh, really?"* |

The movies costing more questions are exactly the ones that surprise more. **Why they line up: a good question halves your *expectation*, not your *list*.** *"Is it A?"* is strong because A is 1 movie of 4 but carries **half the probability** — the answer splits your world 50/50. Questions cut uncertainty, not inventory. *(This is why the formulas are built from probabilities rather than counts.)*

So **surprise = the size of the update to your picture of the world.** Hearing "A" barely moves you — you half-expected it, one halving. Hearing "D" forces you to discard the 7-in-8 of expectation you held — three halvings.

**Cost of one outcome:** an event happening *1 in 8* times needs the field cut 8-fold — 3 doublings — so **3 questions**. In general, an outcome of probability $p$ costs $\log\frac{1}{p}$.

**Why "surprise" is the word that lasts:** the guessing game needs someone playing a game with you. Surprise applies to *any* event — a recommender predicts item 47, the user clicks item 8,000; nobody asked a question, but the model was surprised, and the amount is measurable. That is the version that becomes a training signal.

*Consolidates: [[Why "number of questions" and "surprise" are the same thing]]*

### 1.3 Entropy = expected surprise (and why "expected" is the hard word)

Two scopes, kept apart:

- **Surprise** is about **one night** / one outcome.
- **Entropy** is about **the friend** / the whole distribution — *"how surprised should I expect to be on a typical night?"* A score attached to the friend, not to any evening.

A predictable friend (watches A nearly always) leaves you **hardly ever surprised** → low entropy. A chaotic friend (uniform) surprises you **every night** → high entropy.

**The subtlety is what "average" means.** The four surprises are A:1, B:2, C:3, D:3. Averaging *those four numbers* gives $(1+2+3+3)/4 = 2.25$ — **wrong**, because it treats the movies as equally frequent. **Count nights instead:**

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

*Consolidates: [[Entropy as expected surprise — and the equation read off it]]*

### 1.4 The equation, read off the table

Push the division into each row of the 8-nights count:

$$\frac{14}{8} = \frac{4{\cdot}1 + 2{\cdot}2 + 1{\cdot}3 + 1{\cdot}3}{8} = \underbrace{\tfrac48}_{p(A)}(1) + \underbrace{\tfrac28}_{p(B)}(2) + \underbrace{\tfrac18}_{p(C)}(3) + \underbrace{\tfrac18}_{p(D)}(3)$$

Those fractions **are** the probabilities — "fraction of nights it happens" and "probability" are the same thing. So the computation was:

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

**The formula is the 4-row table** — multiply the two columns, add the results. Nothing is claimed beyond the arithmetic already done by hand.

**Shorthand.** $H(p) = \mathbb{E}_{x\sim p}\!\left[\log\frac{1}{p(x)}\right]$. Here $\mathbb{E}[\cdot]$ is "the average of the stuff in brackets," and $x\sim p$ names **whose nights** you average over. Identical to the sum. It earns its keep when the sum can't be enumerated (a catalog of millions) — and it hints at the practical method: **sample a batch and average.**

**The cosmetic trap.** Textbooks write $H(p) = -\sum_x p(x)\log p(x)$. Same formula: $\log\frac1p = -\log p$. The minus exists only because $\log p$ is negative for probabilities. **On sight, rewrite $-\sum p\log p$ as $\sum p \log\frac1p$ = "how often × how surprising."**

*Consolidates: [[Entropy as expected surprise — and the equation read off it]], [[How to read the notation H(p) = E_{x~p}[log 1/p(x)]]]*

### 1.5 What the extremes say

- **Minimum, $H=0$: perfectly predictable.** The friend only ever watches A. Zero questions, zero surprise — the message carries nothing.
- **Maximum, $H = \log N$: uniform.** No habit to exploit, every movie needs a full-length interrogation. 4 movies → 2 bits; 1M items → $\log_2 10^6 \approx 20$ bits.
- **Entropy measures how much habit there is to exploit.** More predictable → fewer questions → lower entropy.
- **Only the probabilities matter**, never the labels. Permuting which movie is which leaves $H$ unchanged. *(Contrast variance, which depends on the numeric values.)*

**Rare events drive the total.** The predictable friend — A 97%, B/C/D 1% each:

$$H \approx 0.97(0.04) + 3\big(0.01 \times 6.64\big) \approx 0.04 + 0.20 = 0.24 \text{ bits}$$

**0.24 vs. 2.0** for the chaotic friend. But note *where* it comes from: the 97% of boring nights contribute ~0.04; almost all of the total is the **rare shocks**. This is also why the formula is worth having at all — night-counting only works for friendly fractions like halves and eighths; the formula handles 0.97.

**Units:** $\log_2$ → **bits**; $\ln$ → **nats**. ML uses nats (clean derivative). Only the constant $\ln 2 \approx 0.693$ separates them; the intuition is identical.

*Consolidates: [[What entropy actually measures]], [[Entropy as expected surprise — and the equation read off it]]*

---

## 2. Cross-entropy

### 2.1 The story: you've been away a year

You still hold the **old beliefs** about your friend — A 1/2, B 1/4, C 1/8, D 1/8. But they changed while you were gone. **Reality** is now roughly flipped:

| | A | B | C | D |
|---|---|---|---|---|
| your beliefs *(stale)* | 1/2 | 1/4 | 1/8 | 1/8 |
| reality *(new)* | 1/8 | 1/8 | 1/4 | **1/2** |

You don't know this yet. **How surprised are you now, on a typical night?**

### 2.2 The key move: two different things decide your surprise

- **How surprised you feel** at a movie ← **your beliefs.** See A → *"of course"* → 1. See D → *"they never watch D!"* → 3.
- **How often each movie appears** ← **reality.** Reality does not care what you believe.

**You feel surprise by your old beliefs while living through their new nights.** That split is the entire concept.

Count 8 nights — reality sets the counts, stale beliefs set the sting:

| nights (reality) | movie | your surprise (beliefs) | total |
|---|---|---|---|
| 1 | A | 1 | 1 |
| 1 | B | 2 | 2 |
| 2 | C | 3 | 6 |
| **4** | **D** | **3** | **12** |
| **8** | | | **21** |

$$\text{cross-entropy} = 21/8 = \mathbf{2.625}\text{ per night}$$

**D alone contributes 12 of the 21** — the movie you thought rare is now the most frequent, so you get maximally stung, over and over.

### 2.3 The floor, and the gap

The new habits have the same *shape* as the old (a half, a quarter, two eighths), so their entropy is still **1.75**:

$$\underbrace{2.625}_{\text{what you feel}} \;-\; \underbrace{1.750}_{\text{unavoidable}} \;=\; \underbrace{0.875}_{\text{wasted on being wrong}}$$

**You can never get below 1.75.** The friend is genuinely unpredictable; no amount of learning removes that — it is their entropy. But everything *above* 1.75 is your fault, and is fixable by updating beliefs.

$$\textbf{cross-entropy} \ \ge\ \textbf{entropy},\quad \text{equality exactly when beliefs match reality.}$$

### 2.4 The catastrophe of "impossible"

Had you believed *"they would never watch D — zero chance,"* your surprise the night they watch D is **infinite**: you believed it couldn't happen, and it did. And they now do it half the time → **infinite average surprise.**

Practical consequence: **models must never output exactly zero probability**, or the loss becomes `inf`/`nan` and training dies.

### 2.5 Why this *is* training

Rename the parts:

| story | machine learning |
|---|---|
| your beliefs | what the model predicts |
| reality | what users actually do |
| your average surprise | **the loss** |

**Training = updating beliefs until you stop being surprised so much.** You cannot reach zero — users are genuinely random, that's their entropy — but you can grind 2.625 down toward 1.75. **Minimizing cross-entropy = making beliefs match reality.**

For a recommender: the model outputs beliefs over the catalog, the user clicks item 8,000, and **the model's surprise at the actual click is the loss.** Averaged over the dataset — cross-entropy.

### 2.6 The one-outcome collapse (what code actually does)

On any *single* night only one movie happened. So for one training example, reality is not a spread — it is *"item 8,000 happened, nothing else did."* The table collapses to **one row**:

$$\text{loss for one example} = \text{your surprise at the thing that actually happened}$$

Everything else drops out — **you cannot be surprised by what did not occur.**

### 2.7 The equation

$$\boxed{\;H(p,q) = \sum_x \underbrace{p(x)}_{\substack{\text{how often}\\ \text{— REALITY}}} \times \underbrace{\log\frac{1}{q(x)}}_{\substack{\text{how surprised}\\ \text{— BELIEFS}}}\;}$$

| | how often | how surprised |
|---|---|---|
| **entropy** $H(p)$ | reality $p$ | reality $p$ |
| **cross-entropy** $H(p,q)$ | reality $p$ | beliefs $q$ |

**They differ in exactly one slot.** Entropy is the special case where beliefs happen to be correct, so you pay the theoretical minimum. The name *cross* is literal: it **crosses two distributions** — frequencies from one, surprises from the other.

*Consolidates: [[Cross-entropy as the surprise you pay for wrong beliefs]], [[Entropy to cross-entropy: the one-letter change]], [[Understanding checkpoint: entropy and cross-entropy together]]*

### 2.8 The two formulas, side by side

The formulas are **not a second topic** — they are the tables already filled in. The 8-nights count $(4{\cdot}1 + 2{\cdot}2 + 1{\cdot}3 + 1{\cdot}3)/8 = 1.75$, written in symbols, *is* the entropy formula.

$$\begin{aligned}
\text{entropy}\quad H(p) &= \sum_x p(x) \times \log\tfrac{1}{p(x)}\\[4pt]
\text{cross-entropy}\quad H(p,q) &= \sum_x \underbrace{p(x)}_{\text{how often it really happens}} \times \underbrace{\log\tfrac{1}{q(x)}}_{\text{how surprised you'd be}}
\end{aligned}$$

**Said out loud:** $H(p)$ — *"Go down the list of classes. For each, multiply how often they watch it by how surprised it makes me. Add up."* $H(p,q)$ — *"Same walk — but* how often *comes from what they actually do, and* how surprised *from what I believe."* So $\sum$ = "go down the list", $p(x)$ = "how often", $\log\frac{1}{\cdot}$ = "how surprised."

**Three facts, stated not proved:**
1. Entropy is never negative, and is exactly 0 only for a totally predictable friend.
2. Entropy is largest when all classes are equally likely; that largest value is $\log N$ — 4 movies → 2, a million classes → ~20.
3. **Cross-entropy is never smaller than entropy.** Being wrong can only cost extra surprise, never save any. *This is what makes it a loss function: there is a floor you cannot go below, and the job is to reach it.*

**The form met in code.** On a real example only one class actually occurred, so the sum collapses to one row:

$$\text{loss} = \log\frac{1}{q(\text{class that actually occurred})}$$

One lookup, one log — what `CrossEntropyLoss` computes.

**Cosmetic warning:** $-\log q(x)$ is the same as $\log\frac{1}{q(x)}$ — flipping the fraction inside a log flips the sign. On seeing a leading minus, mentally flip it back to $1/q$ and read **"how surprised."**

*Consolidates: [[The formulas, lightly — entropy and cross-entropy side by side]]*

---

## 3. Softmax

### 3.1 The gap it fills

Sections 1–2 assumed you *have* beliefs. A model does not — it looks at a class and emits a **score**:

| class | score |
|---|---|
| A | 3.2 |
| B | 1.0 |
| C | 0.5 |
| D | −1.2 |

Higher = the model likes it more; that is all a score means. But cross-entropy needs **beliefs** — numbers in $[0,1]$ summing to 1 across the classes. **Softmax is the converter: scores in, beliefs out.**

### 3.2 Why you can't just divide by the total

$3.2 + 1.0 + 0.5 - 1.2 = 3.5$, giving $A = 3.2/3.5 = 0.91$ but $D = -1.2/3.5 = -0.34$ — **a negative probability.** Broken.

**The problem is the minus signs**, so kill those first.

### 3.3 The fix: make everything positive, then divide

$e^x$ turns any number positive without scrambling the order:

| class | score | $e^{\text{score}}$ | ÷ total | belief |
|---|---|---|---|---|
| A | 3.2 | 24.53 | 24.53 / 29.20 | **0.84** |
| B | 1.0 | 2.72 | 2.72 / 29.20 | **0.09** |
| C | 0.5 | 1.65 | 1.65 / 29.20 | **0.06** |
| D | −1.2 | 0.30 | 0.30 / 29.20 | **0.01** |
| | | **29.20** | | **1.00** ✓ |

Two steps — **exponentiate, then divide by the total.** The model now says *"84% chance they watch A tonight."*

### 3.4 The property that makes $e^x$ the right choice: only gaps matter

**The core insight: gaps matter, absolute values don't.** 

Add 10 to every score (13.2, 11.0, 10.5, 8.8) and the beliefs come out **identical** — because $e^{3.2+10} = e^{3.2}e^{10}$, and the shared factor $e^{10}$ cancels top and bottom.

Proof with concrete gaps: 
- Gap 1→2 = 1; ratio is $e^2 / e^1 = e^1 = e$
- Gap 11→12 = 1; ratio is $e^{12} / e^{11} = e^1 = e$

Same gap always produces the same ratio, no matter the absolute values. **You never care that a class scored 3.2, only that it scored 2.2 more than another.**

And the gaps translate cleanly — A beats B by 2.2, so A is $e^{2.2} \approx 9\times$ more likely. Check: $0.84 / 0.09 \approx 9$. ✓

**A 1-point lead always means "$e$ times more likely," anywhere on the scale** — a lead from 0→1 buys exactly what 100→101 buys. That consistency is why $e^x$ and not some other positive-making trick:

| alternative | why it fails |
|---|---|
| square everything | destroys the order — $-5 \to 25$ beats $3 \to 9$ |
| shift everything above zero | every belief then depends on the *worst* class present; add one terrible new class and all probabilities move |

### 3.5 Why it's called *soft*

A **hard** max crowns the winner outright — A = 1, everything else 0. Two problems: it discards all information about the runners-up, and it is a **cliff** — nudging B's score does nothing at all, until it overtakes A and everything flips at once. No slope means **no gradient**, so it cannot be trained on.

Softmax is the smooth version: the winner takes most of the mass, everyone keeps a slice, and small score changes produce small belief changes. **Smooth means trainable.**

### 3.6 Temperature: one knob

Divide every score by $T$ before exponentiating. This controls how much the model's preference is expressed in the final beliefs.

| $T$ | effect on gaps | A's belief | ratio to B |
|---|---|---|---|
| 0.5 | magnified 2× | 0.98 | e^4 ≈ 54.6× more likely |
| 1 | as-is | 0.84 | e^2 ≈ 7.4× more likely |
| 2 | squashed 2× | 0.48 | e^1 ≈ 2.7× more likely |

**Alternative framing — temperature as confidence dial:** As $T$ increases, the ratio between classes *decreases*. High $T$ → ratios shrink toward 1 → beliefs become more uniform → less confident, softer. Low $T$ → ratios magnify → beliefs spread apart → more confident, sharper.

Low $T$ → sharp and decisive. High $T$ → soft and exploratory. Same scores, different degree of commitment. Temperature controls the amplitude of the model's confidence.

### 3.6a Softmax as a safety guarantee

Softmax structurally prevents the catastrophe from §2.4: believing something is impossible and then watching it happen. If you output q=0 for any class, cross-entropy computes log(1/0) = infinite loss and training breaks.

**Softmax can never output exactly zero** — even a score of −1000 becomes $e^{-1000} > 0$, which after normalization is a small but positive probability. **The model always leaves a crack open for every class.** This is not a nice property; it is a structural guarantee that makes cross-entropy safe to train on.

### 3.7 The equation

With $i$ and $j$ both indexing **classes**:

$$\boxed{\;\text{softmax}(\text{class } i) = \frac{e^{s_i}}{\sum_j e^{s_j}}\;}$$

**Top:** make this class's score positive. **Bottom:** what all the classes add up to, so the result is a share of 1. It is the two-step table of §3.3.

*Consolidates: [[Softmax — turning model scores into beliefs]], [[Softmax understanding checkpoint: gaps, temperature, and confidence]]*

### 3.8 Training dynamics: why softmax is trainable

**The hard max problem — no feedback on the plateau.**

A simpler converter, hard max, outputs exactly 1 for the highest score and 0 for all others. But nudging a non-winning score does nothing — the output stays 0 until that score overtakes the winner. Before the flip, there is no change in loss. **The optimizer has no signal. It cannot tell which direction helps.**

Hard max's output is a staircase: flat on plateaus, then a cliff. On the plateau, the optimizer is blind. **Zero feedback = cannot train.**

**Softmax's smooth curve — continuous feedback.**

Every tiny score change produces a tiny belief change. Bump B's score up slightly, and B's belief nudges up slightly. The optimizer sees: "I pushed here, belief moved there." **There is always a direction to follow.** The function is smooth from start to finish — no cliffs, no blind plateaus.

**The critical insight: confidence suppresses learning.**

The model learns fastest when uncertain. When beliefs are 50/50, score nudges create large belief changes — strong feedback. When beliefs are 99/1, the same nudge barely moves anything — weak feedback. Confidence kills the learning signal.

| Model state | Belief split | Feedback strength |
|---|---|---|
| Confident | 0.99, 0.01 | Weak — small changes barely move beliefs |
| Moderate | 0.75, 0.25 | Medium — changes have moderate effect |
| Uncertain | 0.50, 0.50 | Strong — small changes swing beliefs significantly |

**Why this matters: the speed-precision tradeoff.** Improving from 50% to 75% accuracy is fast (model is uncertain). Improving from 95% to 98% is slow (model is confident). This is structural, not fixable. Once a model is confident, it must trade feedback strength for precision.

**Temperature: the learning dial.**

Temperature controls this tradeoff:
- High T → soft beliefs (e.g., 0.40, 0.35, 0.25) → model stays uncertain → strong feedback → fast learning
- Low T → sharp beliefs (e.g., 0.98, 0.01, 0.01) → model is confident → weak feedback → slow learning

**The training strategy** that leverages this:
1. Start with high T → model is uncertain → learns fast from scratch
2. Gradually lower T as you train → model sharpens and specializes → learns slower but more precisely
3. Lower further near the end → fine-tune without overshooting

Temperature is not just a confidence dial; it is a **learning-speed dial**. By controlling how confident the model is, you control how sensitive it is to training signals.

**Why this works:** Hard max cannot make this tradeoff — it is either learning nothing (plateau) or catastrophically (cliff). Softmax gives you a smooth curve you can ride from start to finish, using temperature to trade early speed for late precision.

*Consolidates: [[Softmax mechanics: why smoothness matters for training]]*

## 4. InfoNCE

### 4.1 The problem: a million classes

Sections 1–3 worked because there were 4 movies. Make it real — a catalog of 1,000,000. Softmax needs its denominator, so every training example costs:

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

**Why this works:** A model good at picking the real item from 7 random ones has learned to discriminate real from noise. That knowledge generalizes to picking from a million — it has implicitly learned what makes an item "real."

This is the core claim of Noise Contrastive Estimation (NCE): **Don't learn the full distribution. Learn to tell real from fake.** A model excellent at distinguishing real data from noise has implicitly learned the real distribution's structure.

### 4.3 Score, softmax, and cross-entropy

**Score the 8** (raw scores as in §3.1 — the model rates "how well does this fit this person?"):

| candidate | score | e^score | softmax |
|---|---|---|---|
| **Inception (positive)** | **3.2** | 24.53 | **0.67** |
| Shrek 2 | 1.0 | 2.72 | 0.07 |
| documentary | 0.5 | 1.65 | 0.05 |
| rom-com | −1.2 | 0.30 | 0.01 |
| action film | 0.3 | 1.35 | 0.04 |
| foreign drama | −0.5 | 0.61 | 0.02 |
| thriller | 1.5 | 4.48 | 0.12 |
| kids' movie | 0.0 | 1.00 | 0.03 |
| | | **sum: 36.64** | **1.00** ✓ |

**The magic is in that denominator: 36.64 sums over 8 candidates, not 1,000,000.** Same softmax, same pipeline, vastly cheaper.

**Grade it.** Truth is one-hot on the positive, so cross-entropy computes:

loss = log(1 / 0.67) ≈ 0.58 bits

**This is where InfoNCE lives:** The standard softmax + cross-entropy pipeline (§6.1a), applied to a shortlist instead of the full catalog. Temperature, gradients, and all mechanics work identically. **Only the denominator scope changed.**

**Is 0.58 good?** Only against the scale:

| belief on the positive | loss | meaning |
|---|---|---|
| 1.00 | 0 bits | perfect, nothing left to learn |
| 0.67 | 0.58 bits | our model — doing well |
| 0.125 (= 1/8) | **3 bits** | **pure guessing** |
| 0.01 | 6.6 bits | confidently wrong |

**Ignorance costs exactly $\log_2(\text{number of candidates})$** — the max-entropy fact from §1.5 reappearing. With 8 candidates that is 3 bits, so 0.58 against a 3-bit baseline means real learning.

### 4.4 Why the model cannot cheat

**Cheat 1 — "always pick slot 1."** The positive is always the right answer, so why not learn the position? **Because the model never sees the slots.** It is handed one *(person, movie)* pair at a time and scores it in isolation; the lineup is assembled only afterward, when the 8 scores are collected. There is no position to exploit.

**Cheat 2 — "score everything enormously high."** Adding 10 to all 8 scores gives **identical** beliefs and an identical loss (§3.4 — only gaps matter; the shared $e^{10}$ cancels). Inflation is invisible to the loss.

**So exactly one lever exists:** raise the positive's score *relative to* the negatives. The model cannot succeed by being generous or harsh — only by being **discriminating.** That is what *contrastive* means mechanically: not "learn what this person likes" in the abstract, but "learn what separates a real choice from random junk."

**The consequence worth remembering.** Because only gaps matter, the model never learns an absolute answer — it learns a **comparison**. The 0.67 does *not* mean "67% chance they watch Inception tonight"; it means "among these 8 candidates, Inception is the most likely real one." Swap the fakes and the number changes. **So an InfoNCE model's softmax output is not a calibrated click probability — it is a ranking signal, calibrated against whatever noise was sampled.** Usually fine, since recommendation needs order more than honest probabilities, but it is why the choice of negatives matters so much.

### 4.5 What "NCE" means — and why it is not trivial

**N**oise **C**ontrastive **E**stimation:

- **Noise** — the random fakes. In the original paper they are literally *noise samples*. A negative is noise you are asking the model to reject.
- **Contrastive** — you learn by **telling things apart**, not by modeling directly. *To catch counterfeit money you never memorize every genuine bill; you just practice real-or-fake — and someone excellent at catching fakes has, without intending to, learned what makes a bill genuine.*
- **Estimation** — estimating the model's parameters is still the goal. The contrast task is a *means*.

**The mechanics are simple; the claim is not.** Notice the quiet swap:

| | |
|---|---|
| what you **want** | *"which of 1,000,000?"* |
| what you **train on** | *"which of these 8?"* |

**Different tasks**, with no obvious reason the easy one answers the hard one. NCE (Gutmann & Hyvärinen, 2010) was built for a worse case — models whose denominator is not merely expensive but **uncomputable** — and its insight sidesteps it:

> **Don't learn the distribution. Learn to distinguish real data from noise.**

**Classification needs no normalizer**, so the impossible denominator is never computed. The non-obvious payoff is that **a model good at spotting fakes has implicitly learned the real distribution.** That claim needed proving — which is why this is a named technique rather than folklore. More negatives make the shortlist a better stand-in for the full catalog.

*(**NCE vs. InfoNCE:** original NCE asks a **binary** question — "is this one real or noise?" — one candidate at a time. **InfoNCE** asks a **multi-way** question — "which of these 8?" — hence softmax. The **Info** prefix refers to a mutual-information connection, not needed to use the method.)*

### 4.6 The equation and the two dials

$$\boxed{\;\text{loss} = -\log \frac{e^{s(\text{positive})/\tau}}{e^{s(\text{positive})/\tau} + \sum_{\text{fakes}} e^{s(\text{fake})/\tau}}\;}$$

In words: *"how surprised was the model by the truth, in a multiple-choice quiz among the sampled candidates?"*

**The gotcha:** the positive is **in the denominator too** — it is a softmax over the whole lineup, not over the fakes only.

| dial | effect |
|---|---|
| **number of negatives** | 1 → coin flip, little signal. 1,000 → hard exam, close to the true million-way problem. More = better signal, more compute |
| **temperature $\tau$** | divides the scores before softmax (§3.6). Low → gaps magnified → decisive. High → squashed → forgiving. Typically ~0.05–0.1 in retrieval |

*Consolidates: [[InfoNCE step by step — softmax + cross-entropy on a shortlist]], [[What "NCE" means — and why the method is less trivial than it looks]], [[InfoNCE emergence: why sampling negatives approximates the full problem]]*

---

## 5. Two-tower retrieval — InfoNCE in production

### 5.1 Two towers that never talk

$$\text{user features} \to [\text{USER TOWER}] \to \mathbf{u} \qquad\qquad \text{item features} \to [\text{ITEM TOWER}] \to \mathbf{v}$$

$$\text{score} = \mathbf{u}\cdot\mathbf{v}$$

They meet only at the final dot product. **That separation is the whole reason the architecture exists:** since the item tower never sees the user, every item embedding is precomputed offline into an index; at serving time you compute $\mathbf{u}$ once and do fast nearest-neighbour lookup over millions of items.

*(The price: no user×item feature interactions. Hence two-tower is used for **retrieval** — grab ~1000 candidates fast — with a heavier model reranking after.)*

### 5.2 The similarity **is** the logit

A logit is just *the raw score fed to softmax*, so mechanically the answer is yes. But the deeper reason:

$$\text{ordinary classifier: } \text{logit}_i = W_i \cdot h \qquad\qquad \text{two-tower: } \text{logit}_i = \mathbf{v}_i \cdot \mathbf{u}$$

**Same equation.** The item embedding $\mathbf{v}_i$ sits exactly where a classifier's weight vector $W_i$ sits — so **the item tower *is* the output layer of a classifier**, except each "weight row" is *computed by a network from item features* rather than being a free parameter.

That swap is why two-tower handles **cold start**: a normal classifier cannot predict a class it has no weight row for, but a new item just passes through the item tower and comes out with an embedding — **no new parameters, no retraining.**

### 5.3 In-batch negatives — the $B \times B$ matrix

Take a batch of 4 real observed pairs, embed all users and all items, then compute *every* dot product:

| | Inception | Shrek 2 | doc | thriller |
|---|---|---|---|---|
| **Alice** | **3.2** | 1.0 | 0.5 | 1.5 |
| **Bob** | 0.8 | **2.9** | 0.2 | 1.1 |
| **Carol** | 0.4 | 0.1 | **3.5** | 0.7 |
| **Dave** | 1.6 | 0.9 | 0.6 | **3.1** |

**Diagonal = the real pairs (positives). Everything off-diagonal = negatives.**

**Read one row at a time.** Alice's row is a 4-way quiz — *"which item did Alice actually interact with?"* — exactly the lineup of §4.2. Softmax it: total $=33.38$, belief in Inception $= 24.53/33.38 = 0.735$, loss $= \log\frac{1}{0.735} \approx 0.44$ bits. Average over all rows.

**The negatives were free.** Bob's, Carol's and Dave's items were already embedded for their own positives, so each user gets $B-1$ negatives with **no extra sampling and no extra forward passes** — just one matrix multiply.

### 5.4 In code

```python
u = user_tower(user_features)     # B x d
v = item_tower(item_features)     # B x d
logits = u @ v.T / temperature    # B x B   ← the similarity matrix
labels = arange(B)                # "the right answer for row i is column i"
loss = cross_entropy(logits, labels)
```

`labels = arange(B)` is literally *"the answer is the diagonal."*

### 5.5 Four things that bite

1. **Normalize → then a small $\tau$ is mandatory, not a nicety.** L2-normalized embeddings make the dot product a **cosine** in $[-1,1]$, so the largest possible logit gap is 2 and the positive can beat a negative by at most $e^2 \approx 7\times$. With hundreds of negatives the softmax comes out nearly flat and gradients are weak. Dividing by $\tau \approx 0.05$ multiplies every gap by 20 and restores separation. **Without it the loss barely trains.**
2. **Popularity bias — the big one in recommendation.** In-batch negatives come from the **interaction distribution**, not uniform sampling, so popular items appear as negatives constantly and get suppressed — precisely the items most likely to be good recommendations. Standard fix: **logQ correction**, subtracting $\log(\text{sampling probability})$ from each logit. Essentially mandatory in production.
3. **False negatives.** If Bob's item is something Alice would also love, the model is trained to say she doesn't want it. Tolerable with a large catalog, but real noise in the signal.
4. **Batch size is a model hyperparameter.** More rows = more negatives per user = harder quiz = better model (the §4.6 dial). This is why two-tower retrieval trains with batches in the thousands — batch size stops being a memory knob and becomes a **quality** knob.

### 5.6 The mapping

| movie lineup | two-tower |
|---|---|
| the 8 candidates | the $B$ items in the batch |
| the positive | the diagonal entry |
| the 7 random fakes | the other users' items |
| the model's score | $\mathbf{u}\cdot\mathbf{v}$ similarity = **the logit** |
| softmax over 8 | softmax over one row |
| one-hot on the real one | `label = row index` |

*Consolidates: [[Two-tower + in-batch negatives — is the similarity score the logit?]]*

### 5.7 Temperature: a learning dial vs. a recovery lever

Temperature $\tau$ appears everywhere — dividing scores before softmax. But it plays two fundamentally different roles depending on whether the score space is bounded or unbounded. Confusing these leads to misapplying the hyperparameter.

#### 5.7.1 Two types of flatness

**Type 1 — Learnable uncertainty (unbounded scores, Phase 2)**

Suppose a model outputs unbounded scores: positive = 1.0, negatives = 0.5, 0.0, −0.5. Gaps are small (natural). Softmax over these produces a soft distribution: [0.55, 0.30, 0.10, 0.05]. The model is uncertain.

**But:** the gaps are **real** — they just haven't grown yet. As the model learns, gaps naturally widen (positive → 5.0, negatives → 1.0, 0.0, −2.0) and softmax sharpens. Uncertainty is temporary; the model can escape it by learning.

**Softness here comes with signal.** Even though beliefs are 55/45, the underlying gap (0.5) is meaningful. Temperature here is a **learning dial**: use high $\tau$ early to keep exploration broad, lower $\tau$ late to crystallize learned distinctions.

**Type 2 — Structural flatness (bounded embeddings, Gotcha 1)**

Normalized embeddings force all dot products into [−1, 1]. Suppose positive = 0.95, negatives = 0.85, 0.75, 0.65. With $\tau = 1$, softmax outputs [0.55, 0.30, 0.10, 0.05] — soft, like before. But now **the gaps are capped at 0.30 max** and cannot grow. The model is structurally trapped into this range.

**Softness here comes without signal.** The model cannot escape this ceiling without external help. No amount of learning widens the gaps. Temperature here is a **recovery lever**: use small $\tau$ (e.g., 0.05) to artificially magnify the bounded differences and recover the signal that normalization stripped away.

#### 5.7.2 Side by side: when they look identical but differ

| Aspect | Learnable (unbounded) | Structural (normalized) |
|---|---|---|
| Softmax output | Nearly uniform (0.55, 0.30, ...) | Nearly uniform (0.55, 0.30, ...) |
| Underlying gap | Real (1.0 vs 0.5) | Capped (0.95 vs 0.85) |
| Can model escape? | Yes, by learning — gaps widen | No — bounds constrain the space |
| Cause of softness | Temporary (learning state) | Permanent (space constraint) |
| Gradient strength | Strong (signal present) | Weak (no meaningful signal) |
| **Fix** | None — learning resolves it | Temperature mandatory — scale the bounds |

#### 5.7.3 Temperature scheduling for unbounded classification

In typical deep learning with unbounded scores, temperature is a **learning-speed dial**:

| Stage | Tau | Action | Why |
|---|---|---|---|
| Early training | Large (e.g., 2) | Keep model uncertain | Soft softmax with real gaps → strong gradients → fast learning from scratch |
| Mid training | Moderate (e.g., 1) | Balanced learning | Model hardens naturally; gradients follow |
| Late training | Small (e.g., 0.1) | Sharp final predictions | Model commits to learned distinctions; prevents overfitting via hedging |

**The strategy** is to keep $\tau$ high while the model is uncertain (strong learning signal from small but real gaps), then lower it as the model learns (small $\tau$ crystallizes the growing gaps into sharp predictions). This trades early speed for late precision.

#### 5.7.4 Temperature as a mandatory lever for normalized embeddings

When embeddings are L2-normalized (unit length, dot product in [−1, 1]), the situation reverses:

**With $\tau = 1$ (no temperature scaling):**
- Max possible gap between any two scores: 2 (from +1 to −1)
- Max possible ratio: $e^2 \approx 7\times$ (positive beats negative by at most 7×)
- With hundreds of negatives, softmax is nearly uniform — gradient is weak
- **The model barely trains**

**With $\tau = 0.05$ (small temperature):**
- Scores divided by 0.05: maximum gap becomes 2 / 0.05 = 40
- Max ratio: $e^{40}$ (enormous) — softmax now sharp
- Gradients recover — **the model can learn**

Here temperature is not optional; it is a **structural fix** for a numerical constraint. Without it, normalized embeddings fail to train.

#### 5.7.5 The resolution of an apparent contradiction

Phase 2 (§3.8) teaches: *"When the model is uncertain, small gaps produce soft softmax with strong gradients, so learning is fast."*

Gotcha 1 (§5.5–5.7): *"Normalized embeddings force small gaps, softmax is flat, gradients are weak, learning is slow."*

These seem contradictory — same observation (small gaps, soft softmax), opposite conclusions (strong vs. weak learning). The distinction is:

- **Phase 2 small gaps:** Real gaps in an unbounded space, temporarily small because the model hasn't learned yet. **Learnable.** Uncertainty is a temporary state the model can resolve by widening gaps. Strong gradients come from the real signals present.
- **Gotcha 1 small gaps:** Gaps capped by embedding bounds, permanently limited. **Non-learnable.** Uncertainty is enforced by the representation space. Weak gradients come from the absence of signal to work with.

Both produce soft softmax, but the softness in Phase 2 co-occurs with signal and strong gradients, while in Gotcha 1 it co-occurs with noise and weak gradients. **They are orthogonal problems with different roots and different solutions.**

*Consolidates: [[Apparent contradiction: Phase 2 vs. Gotcha 1]], [[Two types of "flat softmax"]], [[Temperature schedule for normal classification]]*

### 5.8 Gotcha 2: Popularity bias and logQ correction

**The problem: popular items get suppressed**

In-batch negatives are drawn from the **interaction distribution**, not uniform sampling. Items you interact with are items that appear in your training data. Popular items (high interaction count) appear constantly.

In the B×B matrix, a popular item will be a negative for most users because many users interact with it:

| | trending | good | niche |
|---|---|---|---|
| user1 | **click** | 0 | 0 |
| user2 | **click** | 0 | 0 |
| user3 | 0 | **click** | 0 |
| user4 | 0 | 0 | **click** |

Trending appears as a negative for users 3 and 4, even though it's a perfectly good recommendation. The model trains on: "trending is not for you" repeatedly.

Result: **The model learns to suppress trending items**, even though they're actually diverse and relevant.

**Why it matters**: A recommender that avoids popular items sounds good (discovery!), but it's actually a bug. Popular items are popular because many people like them — they're legitimately good recommendations for new users. Suppressing them makes your recommendations worse.

**The fix: logQ correction**

Before softmax, subtract log(sampling probability) from each logit:

$$\text{logit}_i' = \text{logit}_i - \log(p_i)$$

where $p_i$ is how often item $i$ appears in interactions.

**Intuition**: "You see trending a lot in the negatives, not because it's bad, but because it's popular. Correct for that."

**Example**:
- Trending appears in 40% of interactions → subtract log(0.40) ≈ 0.916 nats
- Niche appears in 2% → subtract log(0.02) ≈ 3.912 nats

After correction, the model rates items fairly. Popularity no longer biases the learned scores.

**Production reality**: LogQ correction is essentially **mandatory** in retrieval systems. Without it, your recommendations become systematically biased toward niche items and away from genuinely good broad appeals. User experience suffers.

*Consolidates: [[In-batch negatives: getting free negatives from the training batch]] (briefly mentioned)*

### 5.9 Gotcha 3: False negatives as tolerable noise

**The problem: some negatives should be positives**

In the B×B matrix, some off-diagonal items are items the user would have loved if they'd seen them — but they're mislabeled as negatives.

**Example**:
| | Inception | Shrek 2 | Documentary |
|---|---|---|---|
| **Alice** | **click** | 0 (but would love) | 0 |
| **Bob** | 0 | **click** | 0 (but would love) |

Alice clicked Inception, so Shrek 2 is marked negative. But if Alice had discovered Shrek 2, she'd have loved it. The model trains: "Shrek 2 is not for Alice" — which is wrong.

This is **noise in the training signal**. True negatives (items the user genuinely wouldn't want) are mixed with false negatives (items they would want but didn't see).

**Why it's tolerable**

At scale with millions of items and thousands per batch, false negatives become diluted:

| Scenario | False negative rate | Signal strength |
|---|---|---|
| B = 32 | ~3% of negatives | Weak baseline |
| B = 256 | ~0.5% of negatives | Moderate — noise diluted |
| B = 2000 | ~0.1% of negatives | Strong — noise is tiny |

**With B = 2000**: You have 1999 negatives, of which ~2 are mislabeled. The other 1997 are true negatives — real signal. The model's discriminative power is strong enough to learn the true pattern despite the noise.

**The tradeoff**: You accept 0.1% mislabeling in exchange for massive efficiency (sampling 2000 negatives for free vs. going to the full catalog). The signal dominates the noise at scale.

**Practical consequence**: False negatives explain why batch size matters (Gotcha 4) — larger batches dilute the noise further and increase true signal.

*Consolidates: [[In-batch negatives: getting free negatives from the training batch]] (briefly mentioned)*

### 5.10 Gotcha 4: Batch size is a quality hyperparameter

**The insight: batch size controls learning signal strength, not just memory**

In typical deep learning, batch size is a memory knob: more items fit in GPU memory, compute is slightly faster, but model quality doesn't change much (if you adjust learning rate appropriately).

In two-tower retrieval, **batch size directly controls the number of negatives**, which directly controls how hard the discrimination task is.

| B | Negatives per user | Task difficulty | Approximation to true problem | Model quality |
|---|---|---|---|---|
| 32 | 31 | Very easy | Poor — like picking from 32 items | Weak |
| 256 | 255 | Medium | Moderate — picking from 256 | Moderate |
| 2048 | 2047 | Hard | Good — close to real 10M problem | Strong |
| 65536 | 65535 | Very hard | Excellent — nearly true problem | Very strong |

**Why it works this way**

From §4.2 and §4.6: InfoNCE approximates the full problem (all 10M items) by sampling negatives. More negatives = better approximation = better learning signal.

With B = 32, the model only needs to distinguish the positive from 31 random items. That's not hard; a weak model succeeds. Limited learning.

With B = 2048, the model must distinguish from 2047 items. That's a real exam. The model must learn genuine user-item patterns to succeed.

**Production consequence**

Retrieval systems train with batches in the thousands (often 4K–16K) not for memory reasons, but **because batch size is a quality knob**. Doubling batch size from 2K to 4K roughly doubles the learning signal difficulty, which leads to a significantly better model.

| Parameter | Role in two-tower |
|---|---|
| Learning rate | How fast to update parameters |
| **Batch size** | **How hard the discrimination task is** ← quality knob |
| Temperature | How confident during training |
| logQ | How to correct for popularity bias |

Batch size stopped being a memory parameter and became a **model quality parameter**.

*Consolidates: [[In-batch negatives: getting free negatives from the training batch]] (batch size dial mentioned)*

### 5.11 Summary: The four production gotchas

| Gotcha | The root problem | The fix | Why it matters |
|---|---|---|---|
| **Normalized + temperature** | Embedding bounds cap score gaps; softmax is flat | Use small tau (e.g., 0.05) | Mandatory — without it, nothing trains |
| **Popularity bias** | Popular items overappear as negatives, get suppressed | LogQ correction (subtract log-probability) | Fairness and coverage — otherwise recs are niche-biased |
| **False negatives** | Some negatives should be positives | Accept as noise; diluted at scale | Efficiency gain (free negatives) outweighs cost |
| **Batch size** | Small batches = weak learning signal | Use large batches (thousands) | Quality knob — larger batches = stronger model |

*Consolidates: all four gotchas taught in Phase 3, Module 3*

---

## 6. How they connect

### 6.1 The whole pipeline

$$\underbrace{\text{model scores}}_{3.2,\ 1.0,\ 0.5,\ -1.2} \;\xrightarrow{\ \textbf{softmax}\ }\; \underbrace{\text{beliefs } q}_{0.84,\ 0.09,\ 0.06,\ 0.01} \;\longrightarrow\; \underbrace{\text{a class actually occurs}}_{\text{the user clicks}} \;\xrightarrow{\ \textbf{cross-entropy}\ }\; \underbrace{\text{loss}}_{\text{how surprised were you?}}$$

**Softmax manufactures the $q$ that cross-entropy consumes.** That is the entire relationship between §2 and §3 — they are not two techniques, they are two stages of one path from raw scores to a trainable number.

### 6.1a The pipeline in detail: end-to-end coherence

**Stage 1: Raw scores.** The model looks at a user-item pair and outputs a real number (any value). Example: A gets 3.2, B gets 1.0, C gets 0.5, D gets −1.2.

**Stage 2: Softmax converts to valid beliefs.** These scores are not probabilities yet. Softmax transforms them:

$$q_i = \frac{e^{s_i}}{\sum_j e^{s_j}}$$

Output: valid probabilities in [0,1] summing to 1. Example: A→0.84, B→0.09, C→0.06, D→0.01.

**Why this is perfect:** Cross-entropy requires valid probabilities. Softmax outputs exactly this form. No conversion needed. No gaps. **The pipeline is seamless.**

**Stage 3: Ground truth and cross-entropy.** The user actually clicked A. Cross-entropy computes:

$$\text{loss} = \log\frac{1}{q(\text{A})} = \log\frac{1}{0.84} \approx 0.18 \text{ bits}$$

**One number.** The loss. Ready for the optimizer.

**Why softmax prevents catastrophe:** If the model could output q=0 (say, claiming "impossible A"), then log(1/0) = ∞ and training breaks. But softmax never outputs exactly 0 — even $e^{-1000} > 0$. After normalization, A gets a tiny but positive probability. If the user clicks A, loss is large but finite. Training can continue. **Softmax is a structural safety guarantee.**

**Temperature's role across the pipeline:**

Divide all scores by $T$ before softmax. This controls how much the model's preferences are amplified in the final beliefs:

| $T$ | Effect | q values | Loss (if user clicked A) | Learning sensitivity |
|---|---|---|---|---|
| 0.5 | magnified | 0.96, 0.03, 0.01, 0.00 | 0.04 bits | weak — overconfident |
| 1 | as-is | 0.84, 0.09, 0.06, 0.01 | 0.18 bits | balanced |
| 2 | squashed | 0.51, 0.21, 0.16, 0.12 | 0.68 bits | strong — uncertain |

**High T → soft beliefs → larger loss → stronger learning signal → fast training.** The model stays uncertain and absorbs lessons quickly.

**Low T → sharp beliefs → smaller loss → weaker learning signal → slow training.** The model is confident and learns slowly.

**The training strategy:** Start with high $T$ (fast learning from scratch), gradually lower $T$ (sharpen and specialize as you approach the optimum), lower further at the end (fine-tune without overshooting). **Temperature is a learning-rate dial disguised as a confidence dial.**

**End-to-end smoothness:** Each stage produces exactly what the next stage needs, and the flow is continuous (no cliffs, no gaps). This makes the entire pipeline differentiable and trainable.

*Consolidates: [[Softmax + cross-entropy pipeline: end-to-end coherence]]*

### 6.2 Entropy → cross-entropy is one substitution

In $H(p) = \sum_x p(x)\log\frac{1}{p(x)}$ the distribution $p$ appears **twice**, in two different roles: the outer $p(x)$ is *how often the world produces $x$* (reality, the sampling weights), and the inner one is *the code you built* (your beliefs). Entropy is the coincidence case — you believe exactly what is true, so you pay the minimum. **Decouple the two roles — reality stays $p$, beliefs become $q$ — and cross-entropy appears.** Everything downstream hangs off that one swap.

### 6.3 Softmax is what makes cross-entropy safe

From §2.4: believing something is impossible and then watching it happen costs **infinite** surprise, and in code that means `inf`/`nan`.

**Softmax can never output exactly zero** — $e^x > 0$ even for a score of $-1000$. So the model always leaves a crack open for every class, and the loss can never blow up.

The two objects are therefore more than merely compatible: **softmax structurally guarantees the precondition cross-entropy needs.** It is not a coincidence that they are always seen together.

### 6.4 InfoNCE is the same loss, over a shortlist

$$\begin{aligned}
\text{softmax over \textbf{all} } 10^6 \text{ classes} + \text{cross-entropy} &= \text{what you wanted — impossible}\\
\text{softmax over } 8 \text{ \textbf{sampled} classes} + \text{cross-entropy} &= \textbf{InfoNCE}
\end{aligned}$$

**InfoNCE introduces no new machinery.** Softmax, cross-entropy and one-hot labels are all §2–§3. The single new idea is **sample a small set of classes instead of using all of them** — and what earns it a name is not the mechanics but the claim (§4.5) that the cheap question recovers the expensive question's answer.

### 6.5 The whole chain — four names, two ideas

$$\begin{array}{lll}
\textbf{surprise} & \log\tfrac{1}{p} & \text{the cost of one outcome}\\
\textbf{entropy} & \mathbb{E}_p[\text{surprise under } p] & \text{average surprise when beliefs are \textbf{right} — the floor}\\
\textbf{cross-entropy} & \mathbb{E}_p[\text{surprise under } q] & \text{average surprise when beliefs are \textbf{wrong} — the loss}\\
\textbf{softmax} & e^{s_i} / \textstyle\sum_j e^{s_j} & \text{how raw scores \textbf{become} the beliefs } q\\
\textbf{InfoNCE} & \text{same loss, sampled classes} & \text{the \textbf{affordable} version at catalog scale}
\end{array}$$

Read top to bottom, it is one path: *a cost per outcome → averaged → averaged with the wrong beliefs → where those beliefs come from → how to afford it.*

**And underneath, only two genuinely distinct ideas:**

1. **Surprise is $\log\frac{1}{p}$** — forced, because surprises from independent events must *add* while their probabilities *multiply*, and the logarithm is the only bridge between the two.
2. **Averages weight by what actually happens** — over your nights, not over the menu. This is the $p(x)$ standing outside every formula, and the reason $(1{+}2{+}3{+}3)/4 = 2.25$ was wrong and $1.75$ was right.

Everything else in these six sections is those two ideas plus bookkeeping: swapping which distribution sits inside the log (cross-entropy), manufacturing a valid $q$ from scores (softmax), and shrinking the class list to something you can afford (InfoNCE).

*Consolidates: [[What entropy actually measures]], [[Cross-entropy as the surprise you pay for wrong beliefs]], [[Softmax — turning model scores into beliefs]], [[InfoNCE step by step — softmax + cross-entropy on a shortlist]]*
