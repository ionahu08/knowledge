# Q&A - recommendation math (entropy, cross-entropy, softmax, InfoNCE)

The **learning record**: every question asked during the learning trajectory, with its answer, in the order asked within each topic. **Append-only** - entries are never rewritten or deleted, even when a later entry supersedes them. Old rungs are what make the later ones intelligible.

Consolidated, cleaned-up explanations live in [`core.md`](core.md) - this file is the provenance layer.

**Entry format:**

```markdown
### <short title of the aspect>

> **Q:** <the question, preserved verbatim as the trigger>

<answer - intuition first, formula second>

*Source: <paper / book / derivation / reasoning>*
```

**Goal of this base:** understand each concept from *intuition*, not memorized formulas - and understand how the four connect (they are, in the end, one object seen from four angles).

---

## Entropy

### What entropy actually measures

> **Q:** I would start simple, let's have a good understanding of entropy first, which lays my foundation for understanding. please explain entropy

**One line:** entropy is the **average surprise** of a distribution - equivalently, the average number of yes/no questions (bits) you need to pin down one sample, using the best possible questioning strategy.

*(Ignore the thermodynamics "disorder" framing. In information theory entropy is a property of a **probability distribution**, and it answers a concrete question: how uncertain am I, measured in bits?)*

**1. Surprise of a single outcome - the log is forced, not chosen.**

How surprised should you be when an outcome of probability $p$ occurs? Demand three things:

| Requirement | Meaning |
|---|---|
| $S(1) = 0$ | a certainty is not surprising |
| $S$ decreasing in $p$ | rarer = more surprising |
| $S(p_1 p_2) = S(p_1) + S(p_2)$ | surprise from **independent** events **adds** |

The third is the binding one: independent probabilities *multiply*, but surprise should *accumulate*. The only function converting multiplication into addition is the logarithm, so

$$S(p) = \log \frac{1}{p} = -\log p$$

This is why logs appear everywhere downstream - they are the unique bridge from multiplicative probability to additive information.

**2. Entropy = surprise, averaged over how often you actually feel it.**

$$H(p) = \mathbb{E}_{x \sim p}\left[\log \frac{1}{p(x)}\right] = \sum_x p(x) \log \frac{1}{p(x)}$$

The weights and the surprises come from the *same* $p$: outcome $x$ contributes its surprise $\log(1/p(x))$ exactly as often as it happens, $p(x)$ of the time.

**3. The code-length reading (the version that makes it concrete).**

$\log_2(1/p)$ is the **ideal codeword length in bits** for a symbol of probability $p$. Give common symbols short codes and rare symbols long ones; entropy is the average bits/symbol of the best possible code - Shannon's source-coding theorem says no lossless code beats it.

Worked example, $p = (\tfrac12, \tfrac14, \tfrac18, \tfrac18)$:

| symbol | $p$ | $\log_2(1/p)$ | code |
|---|---|---|---|
| A | 1/2 | 1 bit | `0` |
| B | 1/4 | 2 bits | `10` |
| C | 1/8 | 3 bits | `110` |
| D | 1/8 | 3 bits | `111` |

$H = \tfrac12(1) + \tfrac14(2) + \tfrac18(3) + \tfrac18(3) = 1.75$ bits - and the code's average length is 1.75 bits. The formula *is* the average code length.

**4. The extremes say what entropy is sensitive to.**

- **Maximum, $H = \log N$: uniform.** No structure to exploit, every symbol needs a full-length code. Uniform over 4 -> 2 bits; over 1M items -> $\log_2 10^6 \approx 20$ bits.
- **Minimum, $H = 0$: deterministic.** One outcome has $p=1$, surprise 0, and you never observe the others. Nothing to transmit.
- **Skew lowers it.** A coin with $p = 0.9$: $H = 0.9\log_2(1/0.9) + 0.1\log_2(10) \approx 0.469$ bits - less than half of the fair coin's 1 bit, because you can bet on heads and rarely be wrong.
- Entropy depends **only on the probabilities**, never on the outcome labels or their values. Permuting the outcomes leaves $H$ unchanged. (Contrast variance, which depends on the numeric values.)

**5. The structural detail that sets up cross-entropy.**

In $H(p) = \sum_x p(x)\log\frac{1}{p(x)}$ the distribution $p$ appears **twice**, in two different roles:

- **outer $p(x)$** = how often the world produces $x$ - the *reality* / sampling weights
- **inner $p(x)$** = the code you built, i.e. your *beliefs*

Entropy is the special case where those two coincide: you believe exactly what is true, so you pay the theoretical minimum. Decouple them - reality $p$, beliefs $q$ - and you get cross-entropy $H(p,q) = \sum_x p(x)\log\frac{1}{q(x)}$, the bits you actually pay when your code was built for the wrong distribution. That gap is the loss function. See [[cross-entropy]].

**Units:** $\log_2$ -> bits; $\ln$ -> nats. ML uses nats by default (`ln`, because its derivative is clean). Only a constant factor $\ln 2 \approx 0.693$ separates them; the intuition is identical.

*Source: Shannon 1948 (source-coding theorem); standard derivation of $-\log p$ from the additivity axiom.*

### How to read the notation $H(p) = \mathbb{E}_{x \sim p}[\log \frac{1}{p(x)}]$

> **Q:** ok let's do it slowly since I'm not very good at math, now tell me `H(p) = E_{x~p}[ log(1/p(x)) ]` how to read this equation

**Out loud:** *"H of p equals the expected value of log one-over-p-of-x, where x is drawn from p."*
**In English:** *"The entropy of a distribution is the average surprise, where the averaging weights come from that same distribution."*

**Symbol by symbol:**

| Piece | Read as | What it is |
|---|---|---|
| $p$ | "the distribution p" | the **whole table** of probabilities, not one number |
| $p(x)$ | "p of x" | **one entry** of that table - the probability of outcome $x$ |
| $H(p)$ | "the entropy of p" | a function eating the whole table, returning **one number** |
| $\mathbb{E}[\cdot]$ | "the expected value of" | a **weighted average** of whatever is in the brackets |
| $x \sim p$ | "x drawn from / distributed as p" | subscript naming **which variable is random** and **where the weights come from** |
| $\log\frac{1}{p(x)}$ | "log one over p of x" | the thing being averaged: the **surprise** of outcome $x$ |

**Two rules that unlock most ML notation:**

1. **$\mathbb{E}$ is just a weighted average.** Its definition unfolds to a sum: $\mathbb{E}_{x\sim p}[f(x)] = \sum_x p(x)\,f(x)$ - "for each outcome, multiply *how likely it is* by *the value of the thing*, then add up." Every $\mathbb{E}$ is secretly this.
2. **The subscript supplies the weights.** $\mathbb{E}_{x\sim p}$ and $\mathbb{E}_{x\sim q}$ average the *same* quantity with *different* weights. Whenever two distributions appear in one formula, the subscript is what tells them apart - this is exactly what will distinguish cross-entropy from entropy.

So $H(p)$ unfolds mechanically:

$$H(p) = \mathbb{E}_{x\sim p}\left[\log\tfrac{1}{p(x)}\right] = \sum_x \underbrace{p(x)}_{\text{weight}} \cdot \underbrace{\log\tfrac{1}{p(x)}}_{\text{value}}$$

**Worked, slowly** ($p = (\tfrac12,\tfrac14,\tfrac18,\tfrac18)$, base-2):

| $x$ | weight $p(x)$ | value $\log_2\frac{1}{p(x)}$ | product |
|---|---|---|---|
| A | 0.5 | $\log_2 2 = 1$ | 0.5 |
| B | 0.25 | $\log_2 4 = 2$ | 0.5 |
| C | 0.125 | $\log_2 8 = 3$ | 0.375 |
| D | 0.125 | $\log_2 8 = 3$ | 0.375 |
| | | **sum** | **1.75 bits** |

**Why "weighted" is the whole point:** the *plain* average of the four surprises is $(1+2+3+3)/4 = 2.25$ bits - wrong. The true answer is 1.75 because A's tiny surprise is felt **half the time** while C and D's big surprises are felt rarely. Expectation = "average as actually experienced."

**Why write $\mathbb{E}$ instead of the sum at all?** Because in ML you usually *cannot* enumerate every $x$ (a catalog has millions of items). $\mathbb{E}$ says "average over the distribution" without committing to writing out the sum - and it hints at the practical method: **estimate it by sampling** and averaging over a batch.

**Sanity check baked into the form:** $p(x)\le 1$, so $\frac{1}{p(x)}\ge 1$, so $\log\frac{1}{p(x)}\ge 0$. An average of non-negative things is non-negative - entropy can never be negative.

*Source: standard notation; expectation-as-weighted-sum definition.*

### Entropy with no formulas - the guessing game

> **Q:** This is too mathematical intense, you know I'm not good at math, so please always educate me first with examples, and then move to equation understanding

*(Re-teaching of the two entries above, example-first. **This is the version to read.** The earlier entries are kept as the record, but this one is the intuition; the notation ones are reference for later.)*

**The setup.** A friend picked one of 4 movies - **A, B, C, D**. You must figure out which, asking only yes/no questions. **The number of questions you need is the entropy.** That's the whole concept.

**Round 1 - all four equally likely.**

Best play is to halve the field: *"Is it A or B?"* -> then *"Is it A?"* Always **2 questions**, no matter the answer.

Growing the catalog:

| movies | questions needed |
|---|---|
| 2 | 1 |
| 4 | 2 |
| 8 | 3 |
| 16 | 4 |
| 1,000,000 | ~20 |

**Every time the number of options doubles, you need exactly one more question.** That "how many doublings?" relationship *is* the logarithm - nothing more mysterious than that. A million movies is only 20 questions because 20 doublings gets you past a million.

**Round 2 - the friend has habits.** They watch **A half the time**, **B a quarter**, **C and D rarely (1/8 each)**.

Halving still costs 2 questions every time. But now ask about the *likely* one first:

| ask | outcome | how often | questions used |
|---|---|---|---|
| *"Is it A?"* | yes | 1/2 | 1 |
| *"Is it B?"* | yes | 1/4 | 2 |
| *"Is it C?"* | yes | 1/8 | 3 |
| | else -> D | 1/8 | 3 |

$$\text{average} = \tfrac12(1) + \tfrac14(2) + \tfrac18(3) + \tfrac18(3) = 1.75 \text{ questions}$$

**1.75 beats 2.** Predictability is worth 0.25 questions per guess. **Entropy = 1.75** - the cost under the *best possible* strategy.

Note it is an *average*: sometimes 1 question, sometimes 3. Nobody ever asks 1.75 questions. It is the long-run cost per guess.

**Round 3 - the two extremes as stories.**

- **Friend always watches A.** Zero questions - you already know. **Entropy = 0.** Perfectly predictable.
- **All four equally likely.** No habit to exploit, 2 questions. **Entropy = 2** - the worst case for 4 options.

So entropy measures **how much habit there is to exploit**. More predictable -> fewer questions -> lower entropy.

**Round 4 - where the formula comes from.** Two observations from the table above, both already visible:

1. **Cost of one movie.** A (happens 1/2 the time) took 1 question; C (1/8) took 3. Pattern: an item happening *1 in 8* times needs you to cut the field 8-fold -> 3 doublings -> 3 questions. So one item's cost is *"how many doublings to get down to a 1-in-p event"* - written $\log\frac{1}{p}$.
2. **Combining them = weight by how often.** The 1.75 came from multiplying each cost by how often it is paid, then adding. Not the plain average $(1+2+3+3)/4 = 2.25$ - that would wrongly charge full price for C and D, which barely ever occur.

Do those two in symbols and the formula appears:

$$H(p) = \underbrace{\sum_x}_{\text{add up}} \underbrace{p(x)}_{\text{how often}} \times \underbrace{\log\tfrac{1}{p(x)}}_{\text{cost}}$$

It is the 4-row table, written compactly. Nothing new is being claimed.

**Naming the pieces (only now that the picture exists):**

- **bit** = one yes/no question. "1.75 bits" = "1.75 questions on average."
- **surprise** = another name for the cost of one item. Rare movie -> many questions -> *surprising*. Common -> 1 question -> barely surprising.
- so **entropy = average surprise = average questions**; same idea, three vocabularies.

*Source: the guessing-game / 20-questions formulation of Shannon entropy.*

### Why "number of questions" and "surprise" are the same thing

> **Q:** Now I understand your example of asking questions to figure out which movie my friend finally chose to watch, the average question I need to ask is entropy, but how this is related with surprise?

**Same number, two moments in time.** *Before* the answer: "how many questions will this cost me?" *After* the answer: "wow, didn't see that coming." Cost looking forward, surprise looking back.

**Seen in the movie game:**

| movie | how likely | questions | reaction on hearing it |
|---|---|---|---|
| A | 1/2 | 1 | *"yeah, figured"* |
| B | 1/4 | 2 | *"oh, ok"* |
| C | 1/8 | 3 | *"huh, really?"* |
| D | 1/8 | 3 | *"huh, really?"* |

The movies costing more questions are exactly the ones that surprise more. Not a coincidence - one fact stated twice.

**Why they line up: a question halves your *expectation*, not your *list*.** *"Is it A?"* is a strong opening question because A is 1 movie out of 4 but carries **half the probability** - so the answer splits the world 50/50. Questions cut uncertainty, not inventory. (This is why the formula is built from probabilities rather than counts.)

So:
- **Answer = A.** You were half-expecting it; one halving of uncertainty; **small update** to your picture of the world.
- **Answer = D.** You had mostly written it off; three halvings; **big update.**

**Surprise = the size of the update.** How much did hearing this change your picture? Little -> cheap, few questions, unsurprising. A lot -> expensive, many questions, surprising.

**Extremes:**
- Friend *only* ever watches A, and watches A -> 0 questions, 0 surprise. The message carried nothing.
- Friend has *never* watched D, and watches D -> you'd never think to ask; you'd be stunned. Both blow up together. **File this away: something believed near-impossible, actually happening, costs enormously** - that is the shape of the loss functions to come. See [[cross-entropy]].

**Why "surprise" is the word that lasts.** The guessing game is scaffolding - it needs someone playing a game. **Surprise applies to any event.** A recommender predicts item 47; the user clicks item 8,000. No questions were asked, but the model was surprised, and the amount is measurable. That is the version that becomes a training signal.

**Settled vocabulary:**
- one outcome -> its **surprise** = how unexpected *that* thing was
- whole distribution -> **entropy** = **average surprise**, weighted by how often each outcome happens

**In symbols (last, as usual):** for an outcome of probability $p$, $\;\text{questions} = \log\frac1p = \text{surprise}$. Check against the table: $p=\tfrac12\to1$, $p=\tfrac18\to3$.

*Source: continuation of the guessing-game framing; standard information-content reading of $-\log p$.*

### Entropy as expected surprise - and the equation read off it

> **Q:** So let's focus on using "surprise" to explain entropy, then tell me how to understand the entropy equation

**Keep two scopes apart** - this is what makes the equation readable:
- **Surprise** = about **one night** / one outcome.
- **Entropy** = about **the friend** / the whole distribution. *"How surprised should I expect to be by this friend on a typical night?"* A score attached to the friend, not to any evening.

**Two friends, no numbers.** The predictable friend watches A nearly every night - you feel nothing, night after night, with rare genuine shocks; averaged over a month, **hardly ever surprised** -> low entropy. The chaotic friend picks at random - every night tells you something unguessable -> **surprised every night** -> high entropy.

**The careful part - what "average" means.** Surprises for habits $(\tfrac12,\tfrac14,\tfrac18,\tfrac18)$ are A:1, B:2, C:3, D:3. Averaging *those four numbers* gives $(1+2+3+3)/4 = 2.25$ - **wrong**, because it treats the four movies as equally frequent. **Count nights instead:**

| nights | movie | surprise each | total |
|---|---|---|---|
| 4 | A | 1 | 4 |
| 2 | B | 2 | 4 |
| 1 | C | 3 | 3 |
| 1 | D | 3 | 3 |
| **8** | | | **14** |

$$\text{average surprise per night} = 14/8 = 1.75$$

The 2.25 error was **averaging over the menu instead of over your nights.** You don't live on the menu; you live through nights, and most are A.

**The equation, read straight off that table.** Push the division into each row:

$$\frac{14}{8} = \frac{4{\cdot}1 + 2{\cdot}2 + 1{\cdot}3 + 1{\cdot}3}{8} = \underbrace{\tfrac48}_{p(A)}(1) + \underbrace{\tfrac28}_{p(B)}(2) + \underbrace{\tfrac18}_{p(C)}(3) + \underbrace{\tfrac18}_{p(D)}(3)$$

Those fractions **are** the probabilities - "fraction of nights it happens" and "probability" are one thing. So the computation was:

$$\text{average surprise} = \sum_{\text{movies}} (\text{how often it happens}) \times (\text{surprise when it does})$$

$$\boxed{H(p) = \sum_x p(x) \log\tfrac{1}{p(x)}}$$

Nothing new was introduced - it is the 8-nights arithmetic with names attached.

| symbol | in the movie story |
|---|---|
| $p$ | the friend's habits, all of them |
| $p(x)$ | how often they watch movie $x$ |
| $x$ | a slot taking turns as A, B, C, D |
| $\sum$ | "go down the menu, add the rows" |
| $\log\frac{1}{p(x)}$ | how surprised movie $x$ makes you |
| $H(p)$ | one number: how surprising this friend is overall |

**The shorthand.** $H(p) = \mathbb{E}_{x\sim p}[\log\frac{1}{p(x)}]$ - $\mathbb{E}[\cdot]$ is "the average of the stuff in brackets," and $x\sim p$ says **whose nights** you average over. Same table, fewer keystrokes.

**The cosmetic trap.** Textbooks write $H(p) = -\sum_x p(x)\log p(x)$. Same formula: flipping the fraction inside a log flips the sign, $\log\frac1p = -\log p$. The minus exists only because $\log p$ is negative for probabilities. **On sight, mentally rewrite $-\sum p\log p$ as $\sum p\log\frac1p$ = "how often x how surprising."**

**Why the formula is worth having.** Night-counting only works for friendly fractions. The predictable friend (A 97%, B/C/D 1% each) doesn't fit in 8 nights, but the formula does:

$$H = 0.97\log_2\tfrac{1}{0.97} + 3\left(0.01\log_2\tfrac{1}{0.01}\right) \approx 0.97(0.04) + 3(0.01)(6.64) \approx 0.04 + 0.20 = 0.24 \text{ bits}$$

**0.24 vs. 2.0** for the chaotic friend - ~8x less surprising in the long run. Note *where* the total comes from: almost all of it is the 0.20 from **rare shocks**; the 97% of boring nights contribute ~0.04. **Entropy is driven by the rare events, not the common ones.**

*Source: expected-surprise formulation; derivation by frequency-counting.*

### Surprise and questions are the same thing, viewed at two moments

> **Q:** You calculate the weighted average of the number of questions but shouldn't entropy be the average of surprise? So you mean surprise is equivalent to number of questions here?

**Yes - surprise and number of questions are the same number, viewed at two different moments in time.**

Before you learn which movie happened: "How many questions will this cost me?"
After they tell you: "Wow, didn't see that coming" or "Yeah, figured."

Same information, same cost - just one moment is looking forward, one looking back.

The movies that cost more questions are exactly the ones that surprise you more. Why? Because a good question cuts uncertainty in half. If A happens, you only needed 1 question because A was already half the probability - the answer splits your world 50/50. If D happens (probability 1/8), you needed 3 questions because you were deeply uncertain - three halvings to narrow down "1 in 8" to certainty.

So: surprise = the size of the update to your knowledge. Hearing A barely moves your picture (you half-expected it). Hearing D forces you to throw out 7/8 of your expectation (three times more surprising).

An outcome with probability p requires log(1/p) questions to identify, and that exact formula - log(1/p) - is also how much surprise that outcome carries. They are not analogous; they are identical.

*Source: information-theoretic foundation; guessing-game framing of entropy.*

### Entropy is the sum, not just one multiplication

> **Q:** So entropy = how often x how surprised. Is this understanding correct?

**Almost - but there's a crucial detail: the SUM.**

Entropy is not one multiplication. It's the sum of products, one for each possible outcome.

For the friend with habits (1/2, 1/4, 1/8, 1/8):

| Movie | How often | How surprised | Product |
|---|---|---|---|
| A | 1/2 | 1 | 0.5 |
| B | 1/4 | 2 | 0.5 |
| C | 1/8 | 3 | 0.375 |
| D | 1/8 | 3 | 0.375 |
| | | **SUM** | **1.75** |

You calculate (how often x how surprised) for each movie, then add them all together.

Why the sum matters: entropy answers "On a typical night, averaged over all the movies your friend might pick, what's the average surprise I'll feel?" The sum captures this whole picture, weighted by how often each movie actually occurs.

*Source: entropy definition as expectation over the distribution; weighted-sum interpretation.*

### Review checkpoint: Section 1 (entropy) and its derivations

> **Q:** Give me a quick review of all the knowledge here, and ask me 10 questions each section to make sure I still understand. [...] Please teach me how to write necessary formula derivation within  scope of this repo.

*(Review pass, 2026-09-13. Ten questions on Module 1.1 Surprise and Module 1.2 Entropy as average surprise. The re-test was skipped at the user's direction.)*

**Derivations to be able to write.** Start from something undisputed, make one move per line, and end with a number check.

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

**Points that needed re-teaching.**

- **Counting halvings.** log2(64) = 6: 64, 32, 16, 8, 4, 2, 1 is 6 steps. Doubling a probability removes exactly 1 bit: log2(1/(2p)) = log2(1/p) - 1.
- **Bits vs. nats in code.** ln(x) = log2(x) x ln 2, so nats = bits x 0.693. Code uses ln. The (1/2, 1/4, 1/8, 1/8) friend prints 1.213 nats, which is 1.75 bits. Neither number is wrong.
- **Why rare events dominate a skewed distribution: both halves.** Each row contributes p x surprise. The common outcome has a large p but a surprise near 0 (0.97 x 0.04 = 0.04). Each rare outcome has a small p but a large surprise (0.01 x 6.64 = 0.07).
- **Relabeling.** Two friends with the same set of probabilities on different movies have the same entropy, because H reads only the probabilities.

*Source: review of the entropy entries above; unit conversion from ln(x) = log2(x) x ln 2.*

---

## Cross-entropy

### Cross-entropy: the cost of wrong beliefs

> **Q:** I understand entropy now. But you've been away a year and your beliefs are stale. Reality has changed. Walk me through what happens and how this relates to a loss function.

**Setup: You've been away a year. Your beliefs about your friend are:**
- A -> 1/2, B -> 1/4, C -> 1/8, D -> 1/8

**But reality has shifted:**
- A -> 1/8, B -> 1/8, C -> 1/4, D -> 1/2

You don't know this. You come back and spend 8 nights with them.

**The key move: Two different distributions decide your surprise.**

When you see each movie, your surprise comes from your old beliefs (what you think is likely). But which movies actually appear comes from reality (what they actually watch). You feel surprise by your stale beliefs while living through their new nights.

**Count the 8 nights - reality sets the counts, your beliefs set the sting:**

| Nights (reality) | Movie | Your surprise (belief) | Total |
|---|---|---|---|
| 1 | A | log(1 / 1/2) = 1 | 1 |
| 1 | B | log(1 / 1/4) = 2 | 2 |
| 2 | C | log(1 / 1/8) = 3 | 6 |
| **4** | **D** | log(1 / 1/8) = **3** | **12** |
| **8** | | | **21** |

Average surprise per night = 21 / 8 = **2.625 questions**

D alone contributes 12 of the 21 - the movie you thought rare is now the most frequent, so you get maximally stung repeatedly.

**The floor and the gap:**

The new reality has the same shape as your old beliefs (a half, a quarter, two eighths), so its entropy is still 1.75 questions. But you feel 2.625.

2.625 (what you feel) - 1.75 (unavoidable) = **0.875 (wasted on being wrong)**

You can never get below 1.75 - the friend is genuinely unpredictable. Everything above 1.75 is your fault and fixable by learning.

**Three truths about this gap:**

1. You can never get below entropy. The friend's genuine unpredictability is baked in.
2. Everything above entropy is fixable. That gap is entirely caused by wrong beliefs and goes away when you learn the truth.
3. This gap is your loss function. In ML: model predictions are your "beliefs," what users actually click is "reality," and the gap is what training minimizes.

**The formula for this:**

cross-entropy = sum of (how often it really happens) x (how surprised your beliefs make you)

For each movie: take the frequency from reality, multiply by the surprise from your belief (based on what you believe is likely), add them all up.

**Key distinction:**
- A single event's surprise = determined ONLY by your belief = log(1/p) where p is your predicted probability
- Average surprise / cross-entropy = determined by BOTH: (how often from reality) x (surprise from belief)

**What this means for training:**

Before learning: cross-entropy = 2.625 (your stale beliefs hurt you constantly)
After learning their new habits: cross-entropy = 1.75 (beliefs match reality)
You saved 0.875 questions per night by updating.

Training in one sentence: minimize cross-entropy by making your beliefs match reality.

*Source: information-theoretic definition of cross-entropy; loss function in machine learning.*

### Cross-entropy as the surprise you pay for wrong beliefs

> **Q:** Now I understand the intuitive definition of entropy for a certain distribution, now let's move to understand cross entropy. Don't throw to me a lot of equations and formula, I'm sure I will not understand it. Please explain this using similar manner with example, using "surprise" to help me understand it intuitively.

**Setup - you've been away a year.** You still hold the old beliefs about your friend: A $\tfrac12$, B $\tfrac14$, C $\tfrac18$, D $\tfrac18$. But they changed while you were gone. Reality now: **D $\tfrac12$**, C $\tfrac14$, B $\tfrac18$, A $\tfrac18$ - roughly flipped. You don't know this.

**The key move: two different things decide your surprise.**
- **How surprised you feel** at a movie <- **your beliefs.** See A -> *"of course"* -> 1. See D -> *"they never watch D!"* -> 3.
- **How often each movie appears** <- **reality.** Reality doesn't care what you believe.

You feel surprise by your **old beliefs** while living through their **new nights**.

**Count 8 nights** - reality sets the counts, stale beliefs set the sting:

| nights (reality) | movie | your surprise (beliefs) | total |
|---|---|---|---|
| 1 | A | 1 | 1 |
| 1 | B | 2 | 2 |
| 2 | C | 3 | 6 |
| **4** | **D** | **3** | **12** |
| **8** | | | **21** |

$$\text{cross-entropy} = 21/8 = 2.625 \text{ per night}$$

**D alone contributes 12 of the 21** - the movie you thought rare is now the most frequent, so you get maximally stung repeatedly.

**Compare against knowing the truth.** The new habits have the same *shape* as the old (a half, a quarter, two eighths), so their entropy is still **1.75**:

$$\underbrace{2.625}_{\text{what you feel}} - \underbrace{1.750}_{\text{unavoidable}} = \underbrace{0.875}_{\text{wasted on being wrong}}$$

**You can never get below 1.75** - the friend is genuinely unpredictable and no learning removes that. Everything *above* 1.75 is your fault and is fixable by updating beliefs. Hence: **cross-entropy $\ge$ entropy always, with equality exactly when beliefs match reality.**

**The disaster case.** Had you believed *"they would never watch D - zero chance,"* your surprise the night they watch D is **infinite**. And they now do it half the time -> infinite average surprise. This is the earlier seed paying off ([[why-questions-and-surprise-are-the-same]]): believing something impossible and seeing it happen costs everything. Practically: models must never output exactly zero probability, or the loss becomes `inf`/`nan` and training dies.

**Why this *is* training.** Rename the parts: beliefs = **model predictions**; reality = **what users actually do**; average surprise = **the loss**. Training = updating beliefs until you stop being surprised. You can't reach zero (users are genuinely random - that's their entropy), but you can grind 2.625 down toward 1.75. **Minimizing cross-entropy = making beliefs match reality.**

**What it looks like in code (simpler, not harder).** On any *single* night only one movie actually happened, so for one training example reality is not a spread - it is *"item 8,000 happened, nothing else did."* The table collapses to **one row**:

$$\text{loss for one example} = \text{your surprise at the thing that actually happened}$$

Every other item drops out - you cannot be surprised by what did not occur.

**The formula, last:**

$$H(p,q) = \sum_x \underbrace{p(x)}_{\text{how often - REALITY}} \times \underbrace{\log\tfrac{1}{q(x)}}_{\text{how surprised - BELIEFS}}$$

| | how often | how surprised |
|---|---|---|
| **entropy** $H(p)$ | reality $p$ | reality $p$ |
| **cross-entropy** $H(p,q)$ | reality $p$ | beliefs $q$ |

**They differ in exactly one slot.** Entropy is the special case where beliefs happen to be correct, so you pay the minimum. The name *cross* is literal: it **crosses two distributions** - frequencies from one, surprises from the other.

*Source: continuation of the movie-friend example; standard $H(p,q) \ge H(p)$ with equality iff $p=q$.*

---

## Both together

### Entropy to cross-entropy: the one-letter change

> **Q:** How does entropy transition to cross-entropy? What's the relationship between them?

**The relationship in one sentence: In entropy, both "how often" and "how surprised" come from the same distribution. In cross-entropy, "how often" comes from reality and "how surprised" comes from your beliefs. One letter changes (p -> q), and everything shifts from "ideal" to "the cost of being wrong."**

**Entropy - you know the truth:**

average surprise = sum of (how often) x (how surprised)

where BOTH come from the same distribution (your friend's actual habits).

| Movie | How often (reality p) | How surprised (belief p) | Product |
|---|---|---|---|
| A | 1/2 | 1 | 0.5 |
| B | 1/4 | 2 | 0.5 |
| C | 1/8 | 3 | 0.375 |
| D | 1/8 | 3 | 0.375 |
| | | **SUM** | **1.75** |

You believe exactly what is true. You pay the minimum: 1.75 questions.

**Cross-entropy - you don't know the truth:**

average surprise = sum of (how often) x (how surprised)

where "how often" comes from reality, but "how surprised" comes from your stale beliefs (a different distribution).

| Movie | How often (reality p) | How surprised (belief q) | Product |
|---|---|---|---|
| A | 1/8 | 1 | 0.125 |
| B | 1/8 | 2 | 0.25 |
| C | 1/4 | 3 | 0.75 |
| D | 1/2 | 3 | 1.5 |
| | | **SUM** | **2.625** |

Your beliefs don't match reality. You pay extra: 2.625 questions.

**The three key relationships:**

1. **Cross-entropy >= entropy always.** You can never do better than knowing the truth. When q = p (your beliefs match reality), cross-entropy collapses to entropy.

2. **The gap = the cost of being wrong.** 
   - 2.625 - 1.75 = 0.875 questions wasted on stale beliefs
   - This gap goes to zero when you learn the true distribution

3. **Entropy is the floor - and it's immovable.** The friend's genuine unpredictability (1.75) can't be removed. But everything above it is entirely fixable by updating beliefs.

**Why this matters for training:**

- Entropy = what you pay if you know the truth (theoretical minimum, cannot go below)
- Cross-entropy = what you actually pay with wrong beliefs (your loss function, what training minimizes)
- Training = repeatedly updating q until it matches p, grinding cross-entropy down toward entropy

*Source: information-theoretic definitions of entropy and cross-entropy; fundamental relationship in machine learning loss functions.*

### Understanding checkpoint: entropy and cross-entropy together

> **Q:** Test understanding of entropy, cross-entropy, and their relationship through three scenarios.

**Scenario 1 - Why is entropy unchangeable?**

You perfectly align your beliefs with your friend's actual behavior. Cross-entropy becomes equal to entropy. Can you ever get cross-entropy below entropy by learning more? Why?

**Answer:** No. Entropy represents the friend's genuine, irreducible randomness. Once beliefs match reality perfectly, you're paying the theoretical minimum. You cannot do better unless the friend becomes 100% predictable (deterministic behavior). The entropy floor cannot be breached - it can only be matched, never beaten.

**Scenario 2 - The extra cost of being wrong**

You believe A (1/2), B (1/4), C (1/4), D (0). Reality is A (1/4), B (1/4), C (1/4), D (1/4). Without calculating, is your cross-entropy higher or lower than entropy? Where does the extra cost come from?

**Answer:** Cross-entropy is higher. You will be wrong about D - you believe it's impossible, but it happens 1/4 of the time. Every time D occurs, you're maximally surprised (infinite surprise for a believed-impossible event, clamped by the softmax). The extra cost comes entirely from your mistakes: the places where your beliefs diverge from reality.

**Scenario 3 - What happens when q equals p?**

In the cross-entropy formula, when q = p (beliefs perfectly match reality), what happens to the gap between cross-entropy and entropy? What is the value of cross-entropy?

**Answer:** The gap disappears entirely (becomes zero). Cross-entropy equals entropy. When your beliefs perfectly match reality, the two formulas collapse into one - you're paying the theoretical minimum, with no wasted surprise.

**Key insight verified:** Entropy is the floor set by reality's randomness. Cross-entropy is what you actually pay. The gap between them is entirely caused by mismatches between your beliefs (q) and reality (p). Training is the process of shrinking that gap by updating q to match p.

*Source: synthesis of entropy, cross-entropy, and their relationship; verified through scenario testing.*

### The formulas, lightly - entropy and cross-entropy side by side

> **Q:** consolidate core knowledge to core.md, then explain it again mathematically / *(follow-up)* This is too math intensive, please reduce the intensity, and explain in your original way, starting way.

*(A heavier formal pass - axioms, named inequalities, maximum-likelihood equivalence - was tried and rejected as too intense. This is the light version, and the one to keep.)*

**The formulas are not a second topic - they are the tables already filled in.** The 8-nights count $(4{\cdot}1 + 2{\cdot}2 + 1{\cdot}3 + 1{\cdot}3)/8 = 1.75$, written in symbols, *is* the entropy formula.

$$\begin{aligned}
\text{entropy}\quad H(p) &= \sum_x p(x) \times \log\tfrac{1}{p(x)}\\[4pt]
\text{cross-entropy}\quad H(p,q) &= \sum_x \underbrace{p(x)}_{\text{how often it really happens}} \times \underbrace{\log\tfrac{1}{q(x)}}_{\text{how surprised you'd be}}
\end{aligned}$$

**One letter apart** - the second slot. That swap is the whole story: $p$ in both slots means *you believe the truth* (entropy, the minimum); $q$ in the second means *you believe something else* (cross-entropy, and you pay extra).

**Said out loud:**
- $H(p)$ - *"Go down the movie list. For each, multiply how often they watch it by how surprised it makes me. Add up."*
- $H(p,q)$ - *"Same walk - but* how often *comes from what they actually do, and* how surprised *from what I believe."*

$\sum$ = "go down the list"; $p(x)$ = "how often"; $\log\frac{1}{\cdot}$ = "how surprised."

**Three facts, stated not proved:**
1. Entropy is never negative, and is exactly 0 only for a totally predictable friend.
2. Entropy is largest when everything is equally likely; that largest value is $\log N$ - 4 movies -> 2, a million items -> ~20.
3. **Cross-entropy is never smaller than entropy.** Being wrong can only cost extra surprise, never save any. *This is what makes it a loss function: there is a floor you cannot go below, and the job is to reach it.*

**The form met in code.** On a real example only one thing happened, so the sum collapses to one row:

$$\text{loss} = \log\frac{1}{q(\text{item that actually happened})}$$

One lookup, one log - what `CrossEntropyLoss` computes.

**Cosmetic warning:** $-\log q(x)$ is the same as $\log\frac{1}{q(x)}$; flipping the fraction inside a log flips the sign. On seeing a leading minus, mentally flip it back to $1/q$ and read **"how surprised."**

*Source: the movie-friend example, restated in notation.*

### Why the one-hot label appears as an exponent - $\log(p_i^{y_i}) = y_i\log p_i$

> **Q:** `log(p_i^y_i) = y_i log(p_i)`? I feel something is missing

**The identity is correct** - plain power rule. What is missing is **what wraps around it**; that line is one term pulled out of a sum, and alone it looks pointless.

$$\text{loss} = -\log\Big(\underbrace{\textstyle\prod_i p_i^{\,y_i}}_{\text{product over classes}}\Big) = -\underbrace{\textstyle\sum_i y_i \log p_i}_{\text{sum over classes}}$$

**The $\sum$ and the minus sign are the missing pieces.**

**Why an exponent at all - it is a selector.** Friend watched **C** tonight:

$$y = (0,0,1,0) \quad\text{(truth)}\qquad p = (0.84, 0.09, 0.06, 0.01)\quad\text{(model's beliefs)}$$

The loss should be *"how surprised was the model by C"*, so **0.06** must be picked out and the rest ignored. In code that is an `if`; in math it must happen with no branching:

$$0.84^0 \times 0.09^0 \times 0.06^1 \times 0.01^0 = 1 \times 1 \times 0.06 \times 1 = 0.06$$

**Anything to the power 0 is 1**, and multiplying by 1 changes nothing - so every wrong class silently vanishes from the product and only the true class survives.

**Where the identity earns its keep.** Products are awkward; take the log and the rule converts it to a sum:

$$\log(0.06) = 0\log(0.84) + 0\log(0.09) + 1\log(0.06) + 0\log(0.01)$$

Same selector, different mechanism - the zeros now **multiply** things away instead of exponentiating them away. **So $\log(p_i^{y_i}) = y_i\log p_i$ is the step converting "select by exponent" into "select by multiply-by-zero."** Then negate: $-\log(0.06) = \log\frac{1}{0.06} \approx 4$ bits - the model was ~4 bits surprised, having given C only 6%.

**This is already-known material.** $y_i$ is 1 for what happened and 0 otherwise - **it is the "how often" column** for a night where one thing occurred:

$$\text{cross-entropy: } \sum_i (\text{how often}) \times (\text{how surprised}) \qquad\Longleftrightarrow\qquad \text{one-hot: } \sum_i y_i \times \log\tfrac{1}{p_i}$$

Identical - the one-outcome collapse (`core.md` section 2.6), with the `if` folded into the algebra instead of stated in words.

**NOTE: Notation clash - likely the real source of unease.** In that formula $p_i$ is the **model's prediction**; in these notes $p$ has always been **reality**.

| | truth | model's beliefs |
|---|---|---|
| these notes | $p$ | $q$ |
| that formula | $y$ | $p$ |

Both conventions are common in the wild. **Read by role, not by letter:** whatever sits **inside the log** is always the beliefs; whatever **multiplies from outside** is always reality.

*Source: standard one-hot / categorical-likelihood derivation; reconciled with the notes' $p,q$ convention.*

---

## Softmax

> **Terminology (user's standing correction):** the index in softmax runs over **classes**, never "items" - *"item $i$"* reads as *data sample $i$*. Keep the two axes distinct: a **class** is one of the possible answers (which movie; which catalog entry), and is what the softmax denominator sums over; a **sample** is one training example (one night; one user's click), and is what a batch loops over. In recommendation the classes genuinely *are* items, which is exactly why the word must be reserved.

### Softmax - turning model scores into beliefs

> **Q:** next, let's move to softmax, please explain it to me. I think I understand it, but please help explain it to me first to see whether I'm good.

**The gap it fills.** Everything up to here assumed you *have* beliefs. A model does not - it looks at a class and emits a **score**:

| class | score |
|---|---|
| A | 3.2 |
| B | 1.0 |
| C | 0.5 |
| D | -1.2 |

Higher = the model likes it more; that is all a score means. Cross-entropy needs **beliefs** - numbers in $[0,1]$ summing to 1 across the classes. **Softmax is the converter: scores in, beliefs out.**

**First attempt - divide by the total.** $3.2 + 1.0 + 0.5 - 1.2 = 3.5$, so $A = 3.2/3.5 = 0.91$ but $D = -1.2/3.5 = -0.34$ - **a negative probability.** Broken. The problem is the minus signs, so kill those first.

**The fix - make everything positive, *then* divide.** $e^x$ turns any number positive without scrambling the order:

| class | score | $e^{\text{score}}$ | / total | belief |
|---|---|---|---|---|
| A | 3.2 | 24.53 | 24.53/29.20 | **0.84** |
| B | 1.0 | 2.72 | 2.72/29.20 | **0.09** |
| C | 0.5 | 1.65 | 1.65/29.20 | **0.06** |
| D | -1.2 | 0.30 | 0.30/29.20 | **0.01** |
| | | **29.20** | | **1.00** |

Two steps: exponentiate, then divide by the total. The model now says *"84% chance they watch A tonight."*

**The property that makes $e^x$ the right choice - only gaps matter.** Add 10 to every score (13.2, 11.0, 10.5, 8.8) and the beliefs come out **identical**, because $e^{3.2+10} = e^{3.2}e^{10}$ and the shared $e^{10}$ cancels top and bottom. **Absolute score values mean nothing; only the differences do** - exactly right for ranking, where you never care that a class scored 3.2, only that it scored 2.2 more than another.

And gaps translate cleanly: A beats B by 2.2 -> A is $e^{2.2} \approx 9\times$ more likely. Check: $0.84/0.09 \approx 9$. **A 1-point lead always means "$e$ times more likely," anywhere on the scale** - a lead from 0->1 buys the same as 100->101.

Why not other positive-making tricks? **Squaring** destroys order (-5 -> 25 beats 3 -> 9). **Shifting everything above zero** makes all beliefs depend on the worst class present - add one terrible new class and every probability changes.

**Why "soft".** A **hard** max crowns the winner: A=1, everything else 0. That discards all information about runners-up, and it is a cliff - nudging B's score does nothing, then suddenly flips everything. No slope means **no gradient**, so it cannot be trained on. Softmax is the smooth version: winner takes most of the mass, everyone keeps a slice, small score changes -> small belief changes. **Smooth means trainable.**

**Temperature - one knob.** Divide every score by $T$ before exponentiating:

| $T$ | effect on gaps | A's belief |
|---|---|---|
| 0.5 | magnified | 0.98 - nearly winner-take-all |
| 1 | as-is | 0.84 |
| 2 | squashed | 0.59 - hedging |

Low $T$ -> sharp and decisive; high $T$ -> soft and exploratory. Same scores, different commitment.

**How it snaps onto what came before:**

$$\text{model scores} \;\xrightarrow{\text{ softmax }}\; \text{beliefs } q \;\longrightarrow\; \text{user picks a class} \;\xrightarrow{\text{ cross-entropy }}\; \text{loss}$$

**Softmax manufactures the $q$ that cross-entropy consumes.** That is the whole relationship.

**It also fixes the catastrophe.** From [[Cross-entropy as the surprise you pay for wrong beliefs]]: believing something impossible and then seeing it happen costs *infinite* surprise. **Softmax can never output exactly zero** - $e^x > 0$ even for a score of -1000 - so the model always leaves a crack open for every class and the loss can never blow up. **Softmax is what makes cross-entropy safe.**

**The formula, briefly** ($i$ and $j$ both index **classes**):

$$\text{softmax}(\text{class } i) = \frac{e^{s_i}}{\sum_j e^{s_j}}$$

Top: make this class's score positive. Bottom: what all the classes add up to, so the result is a share of 1. It is the two-step table above.

*Source: the movie-friend example extended to model scores.*

### Softmax understanding checkpoint: gaps, temperature, and confidence

> **Q:** Why do we need e^x instead of dividing directly? Why do only gaps matter? How does temperature control confidence?

**Why e^x, not direct division?**

Direct division fails with negatives: D = -1.2 / 3.5 = -0.34 (invalid probability). e^x solves this fundamentally by making all values positive - $e^x > 0$ for any x, no exceptions.

**Why only gaps matter (absolute scores are meaningless):**

Add 10 to every score and beliefs stay identical because:
e^(x+10) = e^x x e^10, and the shared e^10 cancels top and bottom.

**Proof with concrete gaps:**
- Gap 1->2 = 1; ratio is e^2 / e^1 = e^1 = e
- Gap 11->12 = 1; ratio is e^12 / e^11 = e^1 = e

Same gap always produces the same ratio, no matter the absolute values. For ranking, this is perfect - you never care that A scored 3.2, only that it scored 2.2 more than B.

**How temperature controls confidence:**

Divide scores by T before exponentiating. When T increases, the ratio between classes decreases.

| T | Scores effect | Example ratio | A's belief | Interpretation |
|---|---|---|---|---|
| 0.5 | magnified 2x | A is e^4 ~ 54.6x more likely than B | 0.98 | sharp, decisive |
| 1 | as-is | A is e^2 ~ 7.4x more likely than B | 0.67 | balanced |
| 2 | squashed 2x | A is e^1 ~ 2.7x more likely than B | 0.48 | soft, exploratory |

**Mechanical insight:** High T -> smaller effective gaps -> ratios between classes shrink -> beliefs become more uniform -> less confident, softer. Low T -> larger effective gaps -> beliefs spread apart -> more confident, sharper.

**Why "soft"?** Hard max gives A=1, rest=0 (cliff, no gradient, can't train). Softmax keeps everyone with a slice - smooth and trainable.

**Connection to cross-entropy:** Scores -> (softmax) -> beliefs -> (cross-entropy) -> loss. Softmax is the bridge that converts what a model outputs to what cross-entropy needs.

*Source: exponential properties and variable scope in softmax; temperature mechanics in neural networks.*

### Softmax mechanics: why smoothness matters for training

> **Q:** Why is softmax trainable when hard max isn't? What role does confidence play in learning? How does temperature affect the learning curve?

**The hard max problem - the learning cliff:**

Hard max outputs exactly 1 or 0 for each class. Before the prediction flips from one winner to another, the output doesn't change at all. When you nudge a score, the loss stays flat until the flip happens. The optimizer sees no signal - it doesn't know whether nudging helps or hurts. **On the plateau, feedback disappears and the optimizer is blind.**

**Softmax fixes this - the smooth curve:**

Every tiny score change produces a tiny belief change. Nudge B's score up slightly, and B's belief nudges up slightly. The optimizer sees: "I pushed here, belief moved there." **There's a direction to follow.**

**The critical insight: confidence and learning sensitivity**

The model learns fastest when uncertain. When it's 50/50 between A and B, tiny score nudges create visible belief changes. When it's 99/1, the same nudge barely moves anything.

| Model state | Belief split | Sensitivity |
|---|---|---|
| Confident | 0.99, 0.01 | Low - small changes barely move beliefs |
| Moderate | 0.75, 0.25 | Medium - changes have moderate effect |
| Uncertain | 0.50, 0.50 | High - small changes swing beliefs significantly |

**This is why confident models learn slowly and uncertain models learn fast.** Confidence suppresses the learning signal.

**Temperature: the learning-rate dial**

Temperature controls the confidence-learning tradeoff:

- Low T (e.g., 0.05) -> sharp beliefs (0.98, 0.01, 0.01) -> confident -> weak learning
- High T (e.g., 2) -> soft beliefs (0.40, 0.35, 0.25) -> uncertain -> strong learning

**The training strategy:**
1. Start with high T -> model stays uncertain -> learns fast from scratch
2. Gradually lower T -> model sharpens and specializes
3. Lower near the end -> fine-tune without overshooting

Temperature is a **learning-speed dial**. By controlling confidence, you control sensitivity to training signals.

**Why this matters:**

Improving 50%->75% is easy (model is uncertain). Improving 95%->98% is hard (model is confident). This is structural. Hard max can't make this tradeoff - it's either nothing (plateau) or cliff (flip). Softmax gives you a smooth curve from start to finish.

*Source: softmax smoothness properties; temperature effects on learning dynamics; training strategy patterns.*

### Softmax + cross-entropy pipeline: end-to-end coherence

> **Q:** How do softmax and cross-entropy work together? Why are they designed for each other? How does temperature affect the whole pipeline?

**The pipeline in stages:**

Raw scores -> softmax (valid probabilities) -> cross-entropy (surprise) -> loss (number to minimize)

**Stage 1: The model outputs raw scores**

No probabilities yet. Just: A gets 3.2, B gets 1.0, C gets 0.5, D gets -1.2.

**Stage 2: Softmax converts to beliefs**

| item | score | softmax output |
|---|---|---|
| A | 3.2 | 0.84 |
| B | 1.0 | 0.09 |
| C | 0.5 | 0.06 |
| D | -1.2 | 0.01 |
| | sum | 1.00 |

Softmax outputs: valid probabilities in [0,1] that sum to 1.

**Why softmax is perfect for cross-entropy:** Cross-entropy needs exactly this form. No conversion required. No gaps. The pipeline is seamless.

**Stage 3: Ground truth and cross-entropy**

The user actually clicked A. Ground truth is (1,0,0,0) one-hot.

Loss = log(1 / 0.84) ~ 0.18 bits

**Softmax prevented q=0 catastrophe:**

Even if A's score were -1000, softmax would output e^(-1000) > 0 (tiny, but positive). Cross-entropy would compute log(1/tiny) = large number, not infinity. The pipeline never breaks.

**Temperature's role in the pipeline:**

Temperature divides all scores before softmax. High T (e.g., 2) keeps beliefs soft and model uncertain -> larger losses -> stronger learning signals -> faster training. Low T (e.g., 0.5) sharpens beliefs and makes model confident -> smaller losses -> weaker signals -> slower training.

**Why the pipeline is end-to-end coherent:**

Each stage creates exactly what the next stage needs. Scores -> softmax needs any real number. Softmax outputs valid probabilities -> cross-entropy needs valid probabilities. Cross-entropy outputs a number -> optimizer needs a number. No mismatches, no gaps. Seamless flow.

**Why this pipeline dominates recommendation:**

1. Softmax is smooth -> no learning cliffs
2. Cross-entropy measures surprise -> loss reflects accuracy
3. Together they're safe -> no infinities
4. Temperature tunes learning -> trade speed for precision
5. Whole pipeline is smooth -> optimization works continuously

*Source: softmax-cross-entropy pipeline design; temperature effects on loss magnitudes and learning signals.*

---

## InfoNCE

### InfoNCE step by step - softmax + cross-entropy on a shortlist

> **Q:** now let's move to infoNCE, please break it down to step by step explanation for me. Assume I know nothing else, except what is discussed above.

**The problem it exists to solve.** With a **1,000,000-movie catalog**, softmax needs its denominator - *"what do all the classes add up to"* - so **every training night** would cost 1,000,000 scores + 1,000,000 exponentials. Across millions of nights: impossible.

But the loss only ever uses **one number**: the belief placed on the class that actually occurred. The other 999,999 exist purely to fill the denominator. **InfoNCE's idea: don't use all of them - use a handful.**

**Step 1 - change the question.** Instead of the impossible *"out of all 1,000,000, which one?"*, ask an easy-to-grade one: *"Here are 8 movies. One is what they actually watched; the other 7 I grabbed at random. **Which is real?**"* A **police lineup** - one real suspect, seven strangers. Same job, 8 faces instead of a million.

- **positive** = what actually happened
- **negatives** = the random fakes thrown in

**Step 2 - score the 8 candidates.** The model scores *"how well does this movie fit this person tonight?"* - raw scores as in [[Softmax - turning model scores into beliefs]]:

| candidate | score |
|---|---|
| **Inception (the real one)** | **3.2** |
| Shrek 2 | 1.0 |
| a documentary | 0.5 |
| some rom-com | -1.2 |
| an action film | 0.3 |
| a foreign drama | -0.5 |
| a thriller | 1.5 |
| a kids' movie | 0.0 |

**Step 3 - softmax over just these 8.**

| candidate | $e^{\text{score}}$ | belief |
|---|---|---|
| **Inception** | 24.53 | **0.67** |
| Shrek 2 | 2.72 | 0.07 |
| documentary | 1.65 | 0.05 |
| rom-com | 0.30 | 0.01 |
| action | 1.35 | 0.04 |
| foreign drama | 0.61 | 0.02 |
| thriller | 4.48 | 0.12 |
| kids' movie | 1.00 | 0.03 |
| | **36.64** | **1.00** |

The critical difference: **the denominator sums over 8 candidates, not a million.** That is the entire trick.

**Step 4 - cross-entropy with the positive as the answer.** Truth is one-hot over the 8: $(1,0,0,0,0,0,0,0)$. The sum collapses to one row (`core.md` section 2.6):

$$\text{loss} = \log\frac{1}{0.67} \approx 0.58 \text{ bits}$$

**That is InfoNCE** - softmax then cross-entropy, run over a shortlist.

**Step 5 - why the model can't cheat.** Could it just score everything high? **No** - softmax only cares about **gaps** (section 3.4); adding 10 to all scores changes nothing. The single way to lower the loss is to **score the real one higher than the fakes.** That is what **contrastive** means: not *"what does my friend like"* in the abstract, but *"what separates a real choice from a random one."*

**Step 6 - how many fakes?** The negative count sets exam difficulty:

| negatives | effect |
|---|---|
| 1 | coin flip - almost no signal |
| 7 | a real quiz |
| 1,000 | hard, much closer to the true million-way problem |

**More negatives -> stronger signal, more compute.** Typical systems use hundreds to thousands. Refinement: **random negatives are too easy** - a random movie is obviously wrong, so the model learns only the obvious. **Hard negatives** (plausible but wrong) teach far more.

**Step 7 - temperature.** Scores are divided by $\tau$ before the softmax, the same knob as section 3.6: low $\tau$ -> magnified gaps -> decisive; high $\tau$ -> squashed gaps -> forgiving. Typically tuned, often ~0.05-0.1 in retrieval.

**Step 8 - the formula.**

$$\text{loss} = -\log \frac{e^{s(\text{positive})/\tau}}{e^{s(\text{positive})/\tau} + \sum_{\text{fakes}} e^{s(\text{fake})/\tau}}$$

In words: *"how surprised was the model by the truth, in a multiple-choice quiz among the sampled candidates?"* **Detail people get wrong: the positive is in the denominator too** - it is a softmax over the whole lineup, and the positive is part of the lineup.

**The punchline - InfoNCE contains nothing new:**

| | |
|---|---|
| softmax over **all** classes + cross-entropy | the standard loss - impossible at scale |
| softmax over a **shortlist** + cross-entropy | **InfoNCE** |

The only new idea in the whole method is **sampling a small set of classes instead of using all of them.**

*(Name: **NCE** = Noise Contrastive Estimation - "noise" = the random fakes, "contrastive" = learning by contrast. The **Info** prefix refers to a link with mutual information, not covered here and not needed to use this.)*

*Source: van den Oord et al. 2018 (CPC) formulation, taught through the movie-lineup example.*

### What "NCE" means - and why the method is less trivial than it looks

> **Q:** This sounds more trivial than I initially thought, please explain what does NCE mean

**NCE = Noise Contrastive Estimation.** Three words, each load-bearing:

- **Noise** - the random fakes. In the original paper they are literally *noise samples*, junk drawn from an easy-to-sample distribution purely as a foil. **A negative is noise you are asking the model to reject.**
- **Contrastive** - you learn by **telling things apart**, not by modeling directly. *Counterfeit-money analogy:* to catch fakes you never memorize every genuine bill ever printed; you just practice *real or fake?* - and someone excellent at catching counterfeits has, without intending to, learned what makes a bill genuine. **You never model "what my friend watches"; you only practice "real choice or random junk?", and the knowledge falls out as a side effect.**
- **Estimation** - the actual goal is estimating the model's parameters. The contrast task is a *means*, not the end.

**Why it is not as trivial as the mechanics suggest.** Notice the quiet swap:

| | |
|---|---|
| what you **want** | *"which of 1,000,000 movies did they watch?"* |
| what you **train on** | *"which of these 8 did they watch?"* |

**Different tasks.** There is no obvious reason the easy one should answer the hard one - and that is exactly the question NCE was invented to settle.

**The problem NCE was built for** (Gutmann & Hyvarinen, 2010) was worse: probability models whose denominator is not merely expensive but **genuinely uncomputable**. The insight sidesteps it:

> **Don't learn the distribution. Learn to distinguish real data from noise.**

**Classification needs no normalizer** - telling real from fake only requires comparing candidates, so the impossible denominator is never computed at all. The payoff is the non-obvious part: **a model good at spotting fakes has implicitly learned the real distribution.** That claim needed proving; it is why this is a named technique with a paper rather than folklore.

**So, splitting the "trivial" feeling:**
- **The mechanics** - sample fakes, softmax, cross-entropy - genuinely simple, and that is a *feature*.
- **The claim** - that "spot the real one among 8" recovers the impossible million-way answer - not obvious. More negatives make the shortlist a better stand-in for the full catalog, which is why the negative count matters so much in practice.

**NCE vs. InfoNCE:** original NCE asks a **binary** question (*"is this one real, or noise?"*, one candidate at a time); **InfoNCE** asks a **multi-way** question (*"which of these 8 is real?"*), which is why it uses softmax. The **Info** prefix refers to a mutual-information connection, not needed to use the method.

*Source: Gutmann & Hyvarinen 2010 (NCE); van den Oord et al. 2018 (InfoNCE/CPC).*

### InfoNCE emergence: why sampling negatives approximates the full problem

> **Q:** Why is sampling a shortlist of negatives enough instead of computing softmax over a million items? How does discriminating real from fake teach the model what's genuine?

**The wasteful problem - computing the denominator:**

For each training example, cross-entropy loss needs: negative log of (positive's softmax output)

where softmax = e^(positive score) / (e^(positive) + e^(negative1) + e^(negative2) + ... + e^(negative 999,999))

To compute this one number, you must exponentiate a million scores and sum them. Across millions of training examples: impossible. The denominator is wasted - only the positive's softmax matters, yet you compute a million exponentials per example.

**The solution - sample a shortlist:**

For each positive (movie actually watched), randomly grab 7 other movies. Compute the same loss formula over just these 8. Same pipeline, same learning objective, but 8 classes instead of 1,000,000.

**Why this works: the NCE claim**

A model good at discriminating real from 7 random negatives is implicitly good at the million-way problem. Why? Because it's learned what makes something "real" in a general sense - knowledge that transfers to any catalog size.

The model's single lever is: raise the positive's score relative to negatives. It learns discrimination, not absolute scores. A model excellent at this has implicitly learned patterns that distinguish real from random.

**The tradeoff: approximation quality**

More negatives = better approximation to true problem = stronger learning signal. But more negatives = more compute. Practical sweet spot: hundreds to thousands of negatives.

**Why the model can't cheat:**

Only gaps matter in softmax (from Phase 2, Module 1). Adding 10 to all scores changes nothing. The model has exactly one lever: raise positive relative to negatives. **It learns discrimination, not absolute scores.** This is what "contrastive" means mechanically.

**The consequence: ranked signal, not calibrated probabilities**

The softmax output (e.g., 0.67) means "among these 8 candidates, this is most likely real" - not "67% chance they watch this tonight." Change the negatives, change the output. **The softmax is a ranking signal calibrated against whatever negatives were sampled.**

Fine for recommendation (needs order, not honest probabilities). But negative sampling strategy matters enormously.

**How InfoNCE fits the pipeline:**

InfoNCE is the standard softmax + cross-entropy pipeline applied to a shortlist. Temperature tau works identically. The formulas are the same. **Only the denominator scope changed: from 1,000,000 to 8.**

*Source: Noise Contrastive Estimation (Gutmann & Hyvarinen 2010); InfoNCE (van den Oord et al. 2018); contrastive learning principles.*

---

## Two-tower retrieval

### Two-tower + in-batch negatives - is the similarity score the logit?

> **Q:** infoNCE loss is just doing softmax to get the "probability" among the small sampled data with one true and all else negative. The probability is not real probability, it's just within this small sampled data, the constrained probability for the real one. We use this to let the model learn to separate what we really want from randomly sampled noise. [...] please connect this with two tower model using infoNCE loss [...] we are also using similarity score, is this logits?

*(User's summary above is correct on all three points, including the subtle one - the probability is meaningful only **within the sampled set**, which is what makes it a ranking signal rather than a calibrated probability.)*

**Short answer: yes, the similarity score is the logit.** Not by analogy - by construction.

**The architecture.** Two networks that never talk to each other:

$$\text{user features} \to [\text{USER TOWER}] \to \mathbf{u} \qquad \text{item features} \to [\text{ITEM TOWER}] \to \mathbf{v} \qquad \text{score} = \mathbf{u}\cdot\mathbf{v}$$

They meet only at the final dot product. **That separation is the reason the architecture exists:** because the item tower never sees the user, every item embedding can be precomputed offline into an index, and at serving time you compute $\mathbf{u}$ once and do fast nearest-neighbour lookup over millions of items. *(Cost of the separation: no user x item feature interactions - which is why two-tower is used for **retrieval** (~1000 candidates fast) with a heavier reranker after.)*

**Why the similarity *is* the logit.** A logit is just *the raw score fed to softmax*, so mechanically yes. But the deeper reason:

$$\text{ordinary classifier: } \text{logit}_i = W_i \cdot h \qquad\qquad \text{two-tower: } \text{logit}_i = \mathbf{v}_i \cdot \mathbf{u}$$

**Same equation.** The item embedding $\mathbf{v}_i$ sits exactly where a classifier's weight vector $W_i$ sits - so **the item tower *is* the output layer of a classifier**, except each "weight row" is *computed by a network from item features* instead of being a free parameter.

That swap is why two-tower handles **cold start**: a normal classifier cannot predict a class it has no weight row for, but a new item simply passes through the item tower and comes out with an embedding - **no new parameters, no retraining.**

**In-batch negatives - the $B \times B$ matrix.** Batch of 4 observed pairs (Alice->Inception, Bob->Shrek 2, Carol->documentary, Dave->thriller). Embed all users and all items, then take *every* dot product:

| | Inception | Shrek 2 | doc | thriller |
|---|---|---|---|---|
| **Alice** | **3.2** | 1.0 | 0.5 | 1.5 |
| **Bob** | 0.8 | **2.9** | 0.2 | 1.1 |
| **Carol** | 0.4 | 0.1 | **3.5** | 0.7 |
| **Dave** | 1.6 | 0.9 | 0.6 | **3.1** |

**Diagonal = the real pairs (positives); everything off-diagonal = negatives.**

**Read one row at a time.** Alice's row is a 4-way quiz - *"which item did Alice actually interact with?"* - i.e. exactly the movie lineup. Softmax it: $e^{3.2}{=}24.53$, total $=33.38$, so Alice's belief in Inception $= 0.735$ and her loss $= \log\frac{1}{0.735} \approx 0.44$ bits. Average over rows.

**The negatives were free.** Bob's, Carol's and Dave's items were already embedded for their own positives - so each user gets $B-1$ negatives with **no extra sampling and no extra forward passes**, just one matrix multiply.

**In code:**

```python
u = user_tower(user_features)     # B x d
v = item_tower(item_features)     # B x d
logits = u @ v.T / temperature    # B x B  <- the similarity matrix
labels = arange(B)                # "the right answer for row i is column i"
loss = cross_entropy(logits, labels)
```

**Four things that bite in practice:**

1. **Normalize -> then a small $\tau$ is mandatory, not a nicety.** L2-normalized embeddings make the dot product a **cosine** in $[-1,1]$, so the largest possible logit gap is 2 and the positive can beat a negative by at most $e^2 \approx 7\times$. With hundreds of negatives the softmax is nearly flat and gradients are weak. Dividing by $\tau \approx 0.05$ multiplies every gap by 20 and restores separation. **Without it the loss barely trains.**
2. **Popularity bias - the big one in recommendation.** In-batch negatives are drawn from the **interaction distribution**, not uniformly, so popular items appear as negatives constantly and get suppressed - exactly the items most likely to be good recommendations. Standard fix: **logQ correction**, subtracting $\log(\text{sampling probability})$ from each logit. Essentially mandatory in production.
3. **False negatives.** If Bob's item is something Alice would also love, the model is trained to say she doesn't want it. Tolerable with a large catalog, but real noise.
4. **Batch size is a model hyperparameter.** More rows = more negatives per user = harder quiz = better model - the "more negatives, stronger signal" dial. This is why two-tower retrieval trains with batches in the thousands; batch size stops being a memory knob and becomes a **quality** knob.

**The mapping:**

| movie lineup | two-tower |
|---|---|
| the 8 candidates | the $B$ items in the batch |
| the positive | the diagonal entry |
| the 7 random fakes | the other users' items |
| the model's score | $\mathbf{u}\cdot\mathbf{v}$ similarity = **the logit** |
| softmax over 8 | softmax over one row |
| one-hot on the real one | `label = row index` |

*Source: standard two-tower retrieval formulation; logQ correction per Yi et al. 2019 (sampled-softmax correction for two-tower recommenders).*

### Two-tower cold start: new items vs. new feature values

> **Q:** If a new item arrives and we need to embed it, how do we handle categorical features the model has never seen? For example, if the training data had "travel" and "auto" categories, but now a "cooking" category appears, how does the item tower embed it?

**The clarification: Two types of cold start**

**Type 1 - New item with known feature values (what two-tower solves):**

A new travel article arrives. Features: category=travel, region=europe, rating=4.2. All these feature values appeared in training. The item tower has learned representations for "travel", "europe", etc. It can embed this new item without retraining. Zero engagement signals, but the features are enough.

**Type 2 - New feature value never seen in training (what two-tower doesn't handle simply):**

A "cooking" category appears that wasn't in training. The embedding layer has no learned representation for "cooking". The lookup breaks.

**The key distinction:** "New item" = completely new item in the catalog with zero engagement signals but with known feature values. NOT an existing item with updated features (which is just re-inference).

**What "new item cold start" actually solves:**

The tower learned to represent features (category=travel, region=europe), not memorize interactions. So when a new item with those known features arrives, it can be embedded immediately. No retraining because the tower generalizes from features to embeddings.

**What it doesn't solve:**

Truly novel feature values (categories, brands, regions never in training) require additional strategies: feature hashing, pre-trained embeddings, or retraining.

**In practice:** Two-tower's cold-start benefit applies when new items have feature combinations seen before, just not that exact combination.

*Source: cold start problem in retrieval systems; two-tower architecture limitations and design.*

### Two-tower architecture: splitting for scale

> **Q:** Why do retrieval systems split into two towers? How does this enable serving at scale? What's the difference between training and serving?

**The problem: scale requires precomputation**

With 10 million items, scoring every (user, item) pair online is computationally impossible. You can't do a million forward passes per user query.

**The solution: separate the towers**

Split the model so towers don't interact during serving. User tower computes once (fast). Item tower precomputed offline (stored in index). Score is dot product.

**Training: both towers work together**

Both optimize on InfoNCE loss:
- User tower embeds user
- Item tower embeds item
- Dot product scores the pair
- InfoNCE loss trains both to discriminate real from noise

**Serving: towers work separately**

Offline: run all items through item tower, store embeddings in fast index.
Online: embed user (1 forward pass), KNN lookup retrieves top 100 items (milliseconds).

**Why this works:** Item tower doesn't need the user, so item embeddings precompute once and reuse forever.

**Cold start with known features**

New item with known features (category=travel, region=europe) -> item tower can embed it without retraining. The tower learned to represent these features.

New item with unknown features (category=cooking never in training) -> embedding layer breaks. Would need additional strategies.

**What embeddings represent**

Dot product measures similarity in learned embedding space. InfoNCE loss shaped this space: relevant pairs close, irrelevant ones far. Larger dot product = more relevant.

**Scale transformation**

| Phase | Operation | Time |
|---|---|---|
| Training | Score pairs, optimize both towers | Hours |
| Serving (offline) | Embed all items once | Hours |
| Serving (online) | Embed user + KNN lookup | Milliseconds |

*Source: two-tower retrieval architecture; precomputation strategy; cold start handling.*

### In-batch negatives: getting free negatives from the training batch

> **Q:** How do in-batch negatives work? Why are they "free"? How does this connect to InfoNCE? What are the gotchas?

**The insight: negatives are already in your batch**

With B (user, item) pairs: embed all B users, embed all B items, compute all B x B dot products. Diagonal = positives, off-diagonal = negatives (free).

**Why it's free:**

Already computed all 2B embeddings. Computing B x B dot products costs nothing extra - just matrix multiply. Each user gets B-1 free negatives.

**Connection to InfoNCE:**

Exactly InfoNCE (softmax over a shortlist), except shortlist = items in this batch instead of randomly sampled.

**Batch size as quality knob:**

Larger batch = more negatives = harder discrimination = better approximation to true problem = stronger learning.

Retrieval systems train with huge batches (thousands) because batch size directly controls model quality.

**Gotcha 1 - Popularity bias:**

Popular items appear as negatives constantly (from interaction distribution) and get suppressed when they should be recommended.

**Mitigation:** logQ correction - subtract log(item popularity) from each logit.

**Gotcha 2 - False negatives:**

Some negatives should actually be positives (e.g., Bob and Alice both like Shrek 2, but it's treated as negative for Alice).

**Why tolerable:** With millions of items, one false negative is noise; true signal dominates. Retrieval cares about top-k. Efficiency gain outweighs cost.

**Mitigation:** Large batches dilute false negatives; accept them as survivable noise.

**Production strategy:** Use in-batch (efficient) + logQ correction (popularity) + large batches (dilute false negatives).

*Source: in-batch negative sampling in retrieval; two-tower training efficiency; production recommendation systems.*

### Apparent contradiction: Phase 2 (small gaps, fast learning) vs. Gotcha 1 (small gaps, weak learning)

> **Q:** In Phase 2 you said small gaps lead to soft softmax, and uncertainty helps fast learning. But in Gotcha 1 you said small gaps from normalized embeddings produce flat softmax with weak gradients. These seem contradictory - aren't both small gaps?

**They are both small gaps, but from different causes - and that difference changes everything.**

**Type 1: Temporary uncertainty (Phase 2, learnable)**

Model starts with small gaps (unbounded scores, say 1.0 vs 0.5).
- This reflects the model's genuine uncertainty - it hasn't learned yet
- Small gaps are *temporary* - the model will widen them as it learns
- **Soft softmax is intentional** (model is honestly uncertain)
- Gradients are strong (real gaps exist, just softened by exploration)
- Model learns *fast* because it's uncertain but has signal

**Type 2: Structural flatness (Gotcha 1, non-learnable)**

Normalized embeddings (bounded [-1,1]) with tau=1 force small gaps (say 0.95 vs 0.85).
- This reflects embedding space constraint, not learning state
- Small gaps are *permanent* - the model cannot escape them without temperature
- **Soft softmax is accidental** (model is trapped by bounds, not honestly uncertain)
- Gradients are weak (gaps are genuinely tiny, no meaningful signal)
- Model learns *slowly* because the uncertainty is structural, not learnable

**The key difference:**

| | Phase 2 | Gotcha 1 |
|---|---|---|
| Gap size | Small (natural) | Small (bounded space) |
| Can model escape? | Yes (by learning) | No (without temperature) |
| Cause of softness | Model's learning state | Embedding space constraint |
| What gradients measure | Progress toward learned confidence | Noise from bounded representation |
| Fix | None needed (learning widens gaps) | Temperature required (magnify bounded gaps) |

**Why the confusion:** Both produce soft softmax, so they look identical. But in Phase 2, softness is a *symptom of learning potential* (uncertainty you can resolve). In Gotcha 1, softness is a *symptom of a ceiling* (uncertainty you can't escape without scaling).

**The resolution:**

- Phase 2: "Model is uncertain initially, learns fast toward certainty" (gaps widen naturally)
- Gotcha 1: "Model is structurally forced into uncertainty, needs temperature to recover signal" (gaps are capped by bounds)

Not contradictory - orthogonal problems solved by different mechanisms.

*Source: synthesis of Phase 2 (softmax mechanics) and Phase 3 (normalized embeddings constraint).*

### Temperature schedule for normal (unbounded) classification

> **Q:** For a normal classification problem without embedding constraints, should I use large or small tau early vs. late in training?

**Large tau early, small tau late.** Temperature is a learning-rate dial when scores are unbounded.

**Early training (model uncertain, naturally small gaps):**
- Use large tau (e.g., tau=2 or tau=5)
- Intentionally soften the softmax
- Model explores broadly across all classes
- Gradients remain strong (real gaps exist, just softened)
- **Learns fast** from uncertainty (Phase 2 principle: softness + signal = strong learning)

**Late training (model confident, naturally large gaps):**
- Use small tau (e.g., tau=0.1 or tau=0.5)
- Sharpen the softmax to match learned confidence
- Model fine-tunes its top predictions
- Gradients stay strong (gaps are now large)
- **Reduces overfitting** by preventing hedging on uncertain decisions

**The mechanism:**

Early, with unbounded scores, small natural gaps (1.0 vs 0.5):
- High tau (divide by 2): 0.5 vs 0.25 -> soft, exploratory -> strong gradients
- Encourages learning from uncertainty

Late, scores diverge naturally (5.0 vs 1.0):
- Low tau (divide by 0.1): 50 vs 10 -> sharp, committed -> fine-tuning
- Crystallizes learned distinctions; prevents over-hedging

**Why this differs from Gotcha 1:**

| Scenario | Why use small tau? | When? |
|---|---|---|
| Normal unbounded classification | Learning strategy (match learned confidence) | Late training only |
| Bounded embeddings (Gotcha 1) | Numerical recovery (escape structural constraint) | Always mandatory |

In normal classification, tau is a **learning-speed knob**. In Gotcha 1, tau is a **recovery lever**.

*Source: temperature scheduling in neural network training; comparison with normalized-embedding constraints.*

### Two types of "flat softmax" - and how to fix each

> **Q:** You explained that structural flatness (Gotcha 1) is different from learnable uncertainty (Phase 2). Can you lay out both types side by side so I can see the difference clearly?

**Two types of flat softmax:**

| | Structural Flatness (Gotcha 1) | Learnable Uncertainty (Phase 2) |
|---|---|---|
| **Cause** | Embedding bounds (normalized to [-1,1]) | Model's current knowledge state |
| **Score range** | Tiny (max gap ~2 between any two scores) | Unbounded (gaps grow as model learns) |
| **Softmax output** | Nearly uniform (no meaningful signal) | Soft but learnable (signal present) |
| **Gradient strength** | Weak (no real gaps to work with) | Strong (real gaps, just softened) |
| **Is it learnable?** | No - model can't escape without temperature | Yes - model widens gaps as it learns |
| **What causes it?** | Numerical constraint (embedding space limitation) | Model's lack of knowledge (temporary) |
| **The fix** | Use small temperature to magnify bounded gaps | Nothing - learning naturally resolves it |
| **When to apply fix** | Always (mandatory for normalized embeddings) | Never (breaks learning if you force sharpening early) |

**Concrete example:**

Both setups produce softmax ~ [0.55, 0.30, 0.10, 0.05] (soft distribution):

**Phase 2 version:** Unbounded scores (1.0, 0.5, 0.0, -0.5) -> soft softmax -> but gaps are REAL -> model learns -> tomorrow's scores (5.0, 2.0, 0.0, -2.0) -> sharp softmax [0.95, 0.04, 0.0001, ...]. Uncertainty resolved.

**Gotcha 1 version:** Normalized scores (0.95, 0.85, 0.75, 0.65) -> soft softmax -> but gaps are CAPPED at 0.30 max -> model can't escape this ceiling -> always soft, regardless of learning -> use tau=0.05: (19, 17, 15, 13) -> sharp softmax. Relief provided by temperature, not learning.

**The insight:** Softness isn't bad. **Softness from inability to signal is bad.** Phase 2 softness comes with signal; Gotcha 1 softness comes without.

*Source: synthesis of [[Apparent contradiction: Phase 2 vs. Gotcha 1]] and [[Temperature schedule for normal classification]].*

### Gotcha 2: Why do popular items get suppressed in recommendations?

> **Q:** In in-batch negatives, popular items appear as negatives constantly. How does this suppress them? And what's logQ correction?

**The mechanism of suppression:**

In-batch negatives are sampled from the interaction distribution, not uniformly. Popular items (high interaction count) appear in many negatives.

**In the B x B matrix:**

| | trending | good | niche |
|---|---|---|---|
| user1 | **click** | 0 | 0 |
| user2 | **click** | 0 | 0 |
| user3 | 0 | **click** | 0 |
| user4 | 0 | 0 | **click** |

Trending appears in 2 out of 4 rows as a negative. The model trains on: "trending is not for these users" repeatedly.

Result: The model learns to rate trending *lower* than it should, because it associates trending with "not being clicked" in the training data. Even though trending is actually popular and relevant for many users, the model learned to suppress it.

**Why logQ correction works:**

The sampling bias is known: trending appears 40% of the time, niche appears 2%.

Before softmax, subtract log(sampling probability):

$$\text{corrected logit}_i = \text{original logit}_i - \log(p_i)$$

- Trending: subtract log(0.40) ~ 0.916
- Niche: subtract log(0.02) ~ 3.912

**Intuition:** "You see trending a lot as a negative, but that's because it's popular in interactions, not because it's bad. Un-penalize it."

After correction, the model learns fair scores that aren't distorted by the interaction distribution.

**Production consequence:** LogQ is essentially mandatory. Without it, recommendations become systematically biased away from popular good items and toward niche items, degrading user experience.

*Source: retrieval systems with in-batch negatives; Yi et al. 2019 (sampled-softmax correction for two-tower recommenders).*

### Gotcha 3: Why are false negatives acceptable?

> **Q:** In the B x B matrix, some items marked as negative should actually be positive (items the user would love but didn't see). Isn't this a training problem?

**The noise structure:**

With millions of items and batches in the thousands, the B x B matrix will have false negatives - off-diagonal items that should be on the diagonal.

**Example:** Alice clicked Inception but would love Shrek 2 (never saw it). Shrek 2 sits in her row as a negative. The model trains: "Shrek 2 is not for Alice" - incorrect.

This mislabels part of the training signal.

**Why it's tolerable at scale:**

The false negative rate depends on batch size:

| B | Negatives per user | Estimated false negative rate | True signal |
|---|---|---|---|
| 32 | 31 | ~3% (1 per 33) | 30 true negatives |
| 256 | 255 | ~0.5% (1 per 200) | 254 true negatives |
| 2000 | 1999 | ~0.1% (1 per 1000) | 1998 true negatives |

With B=2000, you have ~2 mislabeled negatives but ~1998 true negatives in each user's quiz. **The true signal dominates.**

**The tradeoff:**

| Method | Negatives quality | Compute cost | Model quality |
|---|---|---|---|
| Random sampling (10K items) | High (all true negatives) | Expensive | Good |
| In-batch (B=2000) | 99.9% true | Cheap (free!) | Excellent |

In-batch gives you better quality (more negatives = harder quiz = stronger learning) while being vastly cheaper. The cost is 0.1% mislabeling, which is worth it.

**Why this gets better with batch size:** Larger batches dilute false negatives further. This is why batch size is a quality knob.

*Source: efficiency-quality tradeoff in contrastive learning; practical recommendation systems.*

### Gotcha 4: Batch size controls model quality in two-tower

> **Q:** Why is batch size different in two-tower retrieval? It seems like just a memory parameter.

**In typical deep learning:** Batch size affects memory and compute but not model quality (if you adjust learning rate). It's a memory knob.

**In two-tower retrieval:** Batch size B means each user sees B-1 negatives. Larger batch = more negatives = harder discrimination quiz = better learning.

**The relationship:**

| B | Negatives | Task difficulty | Approximation quality to true problem | Model quality |
|---|---|---|---|---|
| 32 | 31 | Easy - pick from 32 | Poor | Weak |
| 256 | 255 | Medium - pick from 256 | Moderate | Moderate |
| 2048 | 2047 | Hard - pick from 2048 | Good | Strong |
| 16384 | 16383 | Very hard - pick from 16K | Excellent | Very strong |

With B=32, the positive only needs to beat 31 random negatives - not hard. The model doesn't learn much.

With B=2048, the positive must beat 2047 negatives. That's a real quiz. The model learns genuine user preferences to succeed.

**Why this matters:**

From section 4 (InfoNCE): The loss approximates the full problem (rank among all 10M items) by sampling. More negatives = better approximation.

In two-tower, in-batch negatives let you choose this dynamically: **batch size = how many negatives to use = quality knob.**

**Production behavior:**

Top retrieval systems train with B in {4K, 8K, 16K} not for memory (GPUs can handle it), but **because larger batch directly improves model quality.** Doubling batch size typically improves model performance noticeably.

**The parameter roles:**

| Parameter | Role |
|---|---|
| Learning rate | How fast to update |
| Temperature | How confident during training |
| logQ correction | How to fairness-correct for popularity |
| **Batch size** | **How hard the discrimination task is** |

Batch size is in the same category as learning rate for two-tower - it's a quality knob, not a memory knob.

*Source: in-batch negatives efficiency; contrastive learning scaling; production recommendation systems.*

---

## Relations between them

*(no entries yet)*

---

## Corrections

*(Logged 2026-09-13 at the user's request, before re-teaching. Earlier entries stay as they were; these entries say what in them was wrong. Each item is re-tested in the review.)*

### Correction: the push from softmax + cross-entropy is q - y

> **Q:** First correct errors above and then prepare materials for me

*(Corrects [[Softmax mechanics: why smoothness matters for training]] and [[Softmax + cross-entropy pipeline: end-to-end coherence]]. Re-tested in review Section 3.)*

**What was wrong.** Earlier entries said "confidence suppresses learning": a 0.99 / 0.01 split gives weak feedback and a 0.50 / 0.50 split gives strong feedback. That table describes softmax alone. It ignores the log in cross-entropy.

**The derivation.** One example, true class y, and Z = the sum over all classes j of e^(s_j):

```
loss = log(1/q_y) = -log(e^(s_y) / Z) = -s_y + log Z
d(-s_y)  / d s_k = -1 if k = y, else 0
d(log Z) / d s_k = e^(s_k) / Z = q_k
d loss   / d s_k = q_k - y_k
```

**What it means.** The push on each score is belief minus truth.

| situation | belief on the true class | push on the true score |
|---|---|---|
| confident and right | 0.99 | -0.01 |
| unsure | 0.50 | -0.50 |
| confident and wrong | 0.01 | -0.99 |

"Confident means slow learning" holds only when the model is confident and right. A confident wrong model gets the largest push. Each wrong class k is pushed down by q_k, so a wrong class holding more belief is pushed harder.

*Source: standard derivative of softmax cross-entropy.*

### Correction: temperature only matters when scores are capped

> **Q:** First correct errors above and then prepare materials for me

*(Corrects [[Softmax mechanics: why smoothness matters for training]], [[Apparent contradiction: Phase 2 (small gaps, fast learning) vs. Gotcha 1 (small gaps, weak learning)]], [[Temperature schedule for normal (unbounded) classification]] and [[Two types of "flat softmax" - and how to fix each]]. Re-tested in review Sections 3 and 5.)*

**What was wrong.**

1. Temperature was called a learning-speed dial, with a schedule: high T early for fast learning, low T late to prevent overfitting. No source supported it. "Low T prevents overfitting" points the wrong way, because sharper beliefs are more overconfident.
2. The flat-softmax comparison said unbounded scores give "strong gradients" and cosine scores give "weak gradients." For the same softmax output, the push is the same q - y in both.
3. The example claimed both score sets give softmax (0.55, 0.30, 0.10, 0.05). The real outputs are (0.46, 0.28, 0.17, 0.10) for scores (1.0, 0.5, 0.0, -0.5), and (0.29, 0.26, 0.24, 0.21) for cosines (0.95, 0.85, 0.75, 0.65).

The distinction itself was right: unbounded scores can keep growing, cosine scores cannot.

**The corrected rule: temperature matters only when the model cannot rescale its own scores.**

- **Unbounded scores.** The last layer is s = W h. Dividing by T gives s / T = (W / T) h, which is the same as using smaller weights. The model can learn bigger weights and undo any T. Standard classifiers keep T = 1.
- **Cosine scores (normalized embeddings).** Every score is in [-1, 1], so the gaps cannot grow past 2. Take a perfect model: positive cosine 1.0, and 999 negatives at cosine 0.
  - tau = 1: belief on the positive = e / (e + 999) = 0.003, loss ~8.5 bits. Guessing among 1,000 costs ~10 bits. The perfect model barely beats guessing.
  - tau = 0.05: the scores become 20 and 0, the belief is ~1.0, and the loss is ~0.
  - With tau = 1 the push on the positive is large (q - 1 ~ -1), but its score is already at the ceiling. Only a small tau widens the range.

*Source: rescaling argument (s / T = (W / T) h); numbers computed directly.*

### Correction: false negatives, logQ sign, and batch size

> **Q:** First correct errors above and then prepare materials for me

*(Corrects [[In-batch negatives: getting free negatives from the training batch]], [[Gotcha 2: Why do popular items get suppressed in recommendations?]], [[Gotcha 3: Why are false negatives acceptable?]] and [[Gotcha 4: Batch size controls model quality in two-tower]]. Re-tested in review Section 5.)*

**1. Larger batches do not dilute false negatives.** The earlier table (3% at B = 32, 0.5% at B = 256, 0.1% at B = 2,000) assumed exactly one false negative per batch at every size. All in-batch negatives come from the same interaction distribution. So the share of false negatives stays about the same as B grows; only the count grows. They are tolerable because, in a large catalog with varied tastes, most other users' items are true negatives for this user. The worst case is the same item appearing twice in one batch: a user's own positive then shows up as a negative in their row. Implementations often mask those entries.

**2. The logQ sign.** corrected logit = logit - log(p_i). log(0.40) = -0.92 and log(0.02) = -3.91. So the correction adds +0.92 to trending and +3.91 to niche. The earlier "subtract 0.916" had the sign backwards. Why it works:

```
times item j appears as a negative     grows with p_j
push each time (q_j)                   grows with e^(logit_j - log p_j) = e^(logit_j) / p_j
total push                             grows with e^(logit_j)      p_j cancels
```

Popular items appear more often but get pushed less each time. The correction is for training only; serving uses the raw score.

**3. Batch size claims.** "B = 2,048 is close to a 10M-item problem" and "doubling the batch roughly doubles quality" had no source. The safe statement: more negatives make the quiz harder and usually improve the model.

*Source: Yi et al. 2019 (sampling-bias-corrected two-tower retrieval) for logQ; the false-negative share follows from how in-batch negatives are drawn.*

### Correction: wrong numbers in the temperature tables

> **Q:** First correct errors above and then prepare materials for me

*(Corrects [[Softmax understanding checkpoint: gaps, temperature, and confidence]] and [[Softmax + cross-entropy pipeline: end-to-end coherence]].)*

Scores: A 3.2, B 1.0, C 0.5, D -1.2. The A-B gap is 2.2, so the A/B ratio is e^(2.2 / T), not e^(2 / T).

| T | beliefs (A, B, C, D) | A/B ratio | loss if A was clicked |
|---|---|---|---|
| 0.5 | 0.983, 0.012, 0.004, 0.000 | e^4.4 ~ 81x | 0.02 bits |
| 1 | 0.840, 0.093, 0.056, 0.010 | e^2.2 ~ 9x | 0.25 bits (0.17 nats) |
| 2 | 0.587, 0.195, 0.152, 0.065 | e^1.1 ~ 3x | 0.77 bits |

What was wrong: the checkpoint gave A's belief as 0.67 at T = 1 (0.67 belongs to the InfoNCE example) and 0.48 at T = 2. It gave the ratios as 54.6x, 7.4x and 2.7x. The pipeline table labeled a nats value (0.18) as bits and had wrong beliefs for T = 0.5 and T = 2. The first softmax entry had T = 2 right (0.59).

*Source: recomputed directly.*

---

## Open questions

Things noticed but not yet asked - the queue.

*(empty)*
