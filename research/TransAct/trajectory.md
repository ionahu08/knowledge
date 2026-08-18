# Learning Trajectory — TransAct

Track learning progress: settled Q&As, open areas, consolidation status.

---

## Arc 1: Sequential Modeling Foundations

**Goal:** Understand what sequential recommendation is and why it matters. Establish that TransAct solves a **ranking** problem, not a pure **prediction** problem.

**Learning pattern observed:**
- User thinks in concrete examples (pins, users, actions)
- Prefers textbook-style → production-style comparison
- Needs to distinguish between similar-sounding concepts (retrieval vs ranking, generation vs ranking)
- Learns well with scenario-based explanations

### Settled Q&As
1. ✅ [[What does "next action prediction" mean in TransAct?]] 
   - Clarifies: ranking vs generation, textbook formulation vs production formulation
   - Foundation: User understands TransAct operates on pre-filtered candidates (~1000)

2. ✅ [[What open datasets can I use to replicate TransAct?]]
   - Identified 5 datasets; Tmall Multi-Behavior v3 recommended for minimal processing
   - Access investigation: Tmall accessible via Tianchi/Figshare/RecBole
   - Learning: Reproducibility is part of understanding (not just concepts, but practice)

### Open Questions (next topics)
- How does the retrieval stage work? (What filters 1M pins → 1K candidates?)
- How does TransAct score candidates? (What goes into that scoring?)
- Why use transformer encoder specifically over RNN/CNN?
- What are the exact architecture components? (feature encoding, early fusion, etc.)
- How to set up Tmall data for TransAct training?

### Prerequisites Established
- ✅ User understands "next action prediction" means ranking, not search
- ✅ User knows retrieval stage pre-filters candidates
- ✅ User knows reproducibility/datasets are part of learning
- ⏳ User needs to learn: scoring mechanism, transformer architecture details, data preprocessing

### Consolidation Status
- [ ] Arc complete (~5+ Q&As)
- [ ] Ready for batch consolidation to core.md

---

## Open Areas (Future Arcs)

- **Transformer architecture** — Why transformer over RNN/CNN? Attention mechanism for sequences
- **Architecture details** — Feature encoding, early fusion, output compression
- **Production challenges** — GPU serving, retraining frequency, diversity tradeoff
- **Hybrid approach** — How TransAct combines with PinnerFormer (batch embeddings)
- **Multi-task learning** — Why predict click/repin/hide together?
- **Offline vs online** — Why metrics diverge, feedback loops

---

**Last updated:** 2026-08-06
