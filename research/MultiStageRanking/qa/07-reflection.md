# Q&A: Part 07 - reflection

**Purpose:** Append-only record of questions from this part's modules.

---

## Q&A Entries (Chronological)

### 142. What the five design choices have in common

> **Q:** (7.1, taught) The section lists five design decisions across the stages. Is there anything they share?

Two things hold across all of them.

**The architecture is arithmetic, not a preference.** 3 billion items and 300 milliseconds forces
the shape:

```
retrieval    3B items    a dot product and nothing else - the only operation an
                         index can search, so the two-tower shape is forced
ranking      100 items   any model that fits the latency budget
re-ranking   50 items    anything
```

Complexity is inverted from intuition: retrieval has the simplest model and the most complicated
infrastructure, ranking the reverse. The item count causes it.

**Every one of the five decisions went to the option requiring less information that does not
exist:**

```
TTNN over matrix factorization   MF needs interaction history a new item lacks
DCNv2 over Wide and Deep         Wide and Deep needs feature crosses a human
                                 must specify in advance
MMR over learned re-ranking      learned re-ranking needs diversity labels, and
                                 nobody can define one
fixed loss weights over dynamic  loss-weighting needs loss values, and at step 0
                                 there are none
log scaling over min-max         min-max needs bounds you may not know
```

Not the more powerful option and not the more principled one - the one whose prerequisites exist.
The reusable question is "what does each require, and do I have it?", which is the retrieval-source
table from Part 6.4 applied to architecture instead of candidates.

*Source: core 7.1, What Is True Across All of Them*

---

---

### 143. The three integration ideas, and the lesson under all of Section 6

> **Q:** (7.2, taught) What is actually true once the stages run as one system?

**Retrieval sets a ceiling nothing downstream can raise.** Ranking cannot score an item that is not
in the candidate set and re-ranking cannot select one, so 60% retrieval recall caps the whole
pipeline at 60%. Quality flows one direction only: every stage can lose information and none can
add it back, so the earlier a stage sits the more expensive its errors are. Invest in recall first,
precision second.

**The stages are coupled through data, not only through requests.** Each model trains on data its
predecessor produced, so it is trained to agree with its predecessor, and over many retraining
cycles the system narrows toward what it already does - the Part 6.1 missing-label problem
operating on training rather than evaluation, with exploration traffic as the same countermeasure.
Separately, retraining the retrieval model puts every item embedding in a new vector space, so
stages sharing a representation must be updated together.

**No single metric shows system health**, because each stage fails in a way the others hide. The
diagnostic is the disagreement between views:

```
system down, pipeline fine     not the model - UI, crash, network, client release
pipeline up, system flat       real improvement that did not reach the user,
                               usually below the visible window
everything better than usual   check whether something got EASIER rather than
                               better - eval set, user filter, candidate count
```

**And the lesson running through all of Section 6:** every serious failure makes the dashboard look
better, or leaves it unchanged - retrieval quality cut for latency, the final feed cached,
an uncalibrated blend, downsampled negatives, interference between arms. A monitoring strategy
built on "alert when numbers get worse" catches none of them. The defence is placing the metric
that would show the damage beside the one that improves: recall next to latency, coverage next to
nDCG, calibration next to AUC, per-segment next to aggregate.

*Source: core 7.2*

> **SUPERSEDED in part, 2026-12-12.** Not every serious failure hides. A p99 latency spike or an
> error-rate spike is serious, and it shows on the dashboard and pages on-call. The lesson holds for
> the silent failures listed above. Also, interference between arms can make an effect look too large
> as well as too small. Corrected in core A8.7 (old 7.2) and core A7.9 (old 6.2).

---

*Last updated: 2026-09-03*
