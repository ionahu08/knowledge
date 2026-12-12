# B2 Statistics for experiments

An A/B test compares two groups of users, and the difference between them always contains noise. This section explains how a test tells a real effect from that noise, how many users it needs, and which ways of reading the result produce false wins.

**How this section fits.** A7 designed, checked and read the A/B tests of this system (See A7.8, A7.9, A7.10). It used the statistics there without teaching them in general form. This section collects that statistics in one place. It answers one question: when does a measured difference between two arms show a real effect? Module B2.1 defines p-values and confidence intervals, the two errors a test can make, power, and which test statistic fits which metric. Module B2.2 computes the sample size per arm and the minimum detectable effect (MDE). It also shows why, at 10M daily active users (DAU), the sample size does not set how long a test runs. Module B2.3 uses data from before the experiment to cut the variance, a method called CUPED, because novelty and seasonality fix the duration. Module B2.4 shows how checking the result every day, and reading many metrics, each raise the false positive rate, and how each is corrected. This section does not depend on B1. It is the last section, so no later section depends on it.

## B2.1 Hypothesis test basics

What does a significant result say, and which two errors can a test make?

### B2.1.1 p-values and confidence intervals

> NOTE: Not in the notes yet. Core B2.1 and the outline cover this topic (overview.html).

### B2.1.2 Type I and Type II errors, and power

> NOTE: Not in the notes yet. Core B2.1 and the outline cover this topic (overview.html).

### B2.1.3 Choosing the test statistic

> NOTE: Not in the notes yet. Core B2.1 and the outline cover this topic (overview.html).

## B2.2 Sample size, power and MDE

How many users are needed, and why at 10M DAU the answer does not set the duration.

### B2.2.1 Sample size per arm

> NOTE: Not in the notes yet. Core B2.2 and the outline cover this topic (overview.html).

### B2.2.2 MDE and the cost of more power

> NOTE: Not in the notes yet. Core B2.2 and the outline cover this topic (overview.html).

### B2.2.3 When sample size binds

> NOTE: Not in the notes yet. Core B2.2 and the outline cover this topic (overview.html).

## B2.3 Variance reduction with CUPED

Duration is fixed by novelty and seasonality, so how can pre-experiment data shrink the detectable effect?

### B2.3.1 Reducing variance with CUPED

> NOTE: Not in the notes yet. Core B2.3 and the outline cover this topic (overview.html).

## B2.4 Pitfalls: peeking and multiple comparisons

A test can be run correctly and still give a false positive: how do daily checks and many metrics cause one, and how is each fixed?

### B2.4.1 Peeking

> NOTE: Not in the notes yet. Core B2.4 and the outline cover this topic (overview.html).

### B2.4.2 Multiple comparisons

> NOTE: Not in the notes yet. Core B2.4 and the outline cover this topic (overview.html).
