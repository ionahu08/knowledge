# Q&A — Section 5: The Transformer Block

Questions asked while learning modules **5.1-5.6**, with answers as settled.

**Append-only.** Never edit or delete an existing entry, even when a later answer supersedes it — old entries
are the rungs that make newer ones intelligible. If an answer turns out to be wrong, fix `core/` and add a
*new* entry recording the correction.

Question numbers are **global across all seven files** and are never reused. Entry format is defined once in
[`../CLAUDE.md`](../CLAUDE.md) § Step 4 — follow it there rather than copying a variant here.

Core for this section: [`../core/section-5-transformer-block/`](../core/section-5-transformer-block/)

---

> **Note on provenance.** Entries marked *(learner question)* were raised while reading; the rest came from
> checkpoints. Numbering is global across all seven files.

---

### Q54. Compare the `q`/`k`/`v` parameters of one head of 384 against six heads of 64. And does multi-head add anything the single-head model lacked?
**Module:** 5.1 · **Asked:** 2026-09-08 · *(checkpoint)*

**Exactly equal** - not approximately:

```
demo    1 head of 32     3 x 32 x 32        =   3,072
        4 heads of 8     4 x 3 x 32 x 8     =   3,072      identical

final   1 head of 384    3 x 384 x 384      = 442,368
        6 heads of 64    6 x 3 x 384 x 64   = 442,368      identical
```

Splitting a width into `n` pieces and running `n` projections costs what one wide projection costs - the same
identity as [[Q37]], which is why the batched implementation can fuse them.

**Multi-head does add `proj`.** The 4.8 single head needed none, because `head_size = n_embd` already:

```
demo    +  32 x 32 + 32   =   1,056        total 3,072   ->   4,128     +34%
final   + 384 x 384 + 384 = 147,840        total 442,368 -> 590,208     +33%
```

**The attention capacity is a re-partition; the projection is new.** Core said the layer costs "essentially the
same", which is true of the first half and false of the second - corrected. Multi-head is not free, it is
cheap: about a third more, and it buys 2.4 -> 2.28, more than attention itself bought over the bigram.

*Core: [5.1.2](../core/section-5-transformer-block/5.1-multi-head-attention.md)*

---

### Q55. You replace `nn.ModuleList` with a plain Python list. What happens during training?
**Module:** 5.1 · **Asked:** 2026-09-08 · *(checkpoint)* · **learner's answer extended core**

The heads **never train** - and that is one of three consequences, not the whole of it. A plain list is
invisible to PyTorch:

| | in `.parameters()` | moves with `.to()` | in `state_dict` |
|---|---|---|---|
| `nn.Parameter` / registered submodule | **yes** | yes | yes |
| `register_buffer` - e.g. `tril` | **no** | yes | yes |
| plain attribute tensor | no | **no** | no |
| **plain Python list of Modules** | **no** | **no** | **no** |

So the optimizer never updates them, `.to(device)` leaves them behind, and they are absent from any checkpoint
you save.

**`nn.ModuleList` and `register_buffer` are the same registration family** - both say *this belongs to me* -
and they differ in exactly one column: whether the optimizer updates it. Rows 3 and 4 are the two failure
modes this build can actually hit: `tril` stranded on the CPU ([4.4.4](../core/section-4-self-attention/4.4-the-complete-head.md)),
and heads that silently never learn.

**Core said only "the heads will silently never train."** The three-consequence version and the link to
`register_buffer` both came from the learner and have been written in.

*Core: [5.1.1](../core/section-5-transformer-block/5.1-multi-head-attention.md)*
