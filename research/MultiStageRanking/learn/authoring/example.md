# 2 Learning foundations

The training ideas that every later stage reuses: how a network learns, how a contrastive loss trains retrieval, and how one model learns several signals at once.

## 2.2 Contrastive learning for retrieval

Section 1 showed that retrieval must pick about 100 videos out of 3 billion in about 50ms. This module explains the loss that trains the retrieval model to do that from clicks alone.

### 2.2.6 Temperature

**The question.** InfoNCE turns similarity scores into probabilities with a softmax. Temperature, written T, decides how strongly the softmax separates a high score from a low one. This topic shows what T does to the numbers, why the default is small, and what goes wrong at each end.

> EXAMPLE: One user and three videos. The user clicked video A, so A is the positive. B and C are negatives. The model gives these similarity scores:
>
> | Video | Role | Score |
> |---|---|---|
> | A | positive | 0.10 |
> | B | negative | 0.05 |
> | C | negative | 0.03 |

The loss turns these three scores into one number in four steps:

1. Divide every score by T.
2. Take exp of each result.
3. Divide each exp by the sum of all three. The share that goes to A is P(A).
4. The loss is -log P(A). It is small when P(A) is close to 1.

<figure class="viz" id="viz-2-2-6-steps">
<svg viewBox="0 0 720 120" role="img" aria-label="The four steps from similarity scores to the InfoNCE loss">
<g font-size="14" fill="var(--ink)">
<rect x="4" y="30" width="120" height="56" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="64" y="54" text-anchor="middle">scores</text><text x="64" y="74" text-anchor="middle" fill="var(--mute)">0.10 0.05 0.03</text>
<rect x="152" y="30" width="110" height="56" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="207" y="54" text-anchor="middle">1. divide</text><text x="207" y="74" text-anchor="middle" fill="var(--mute)">by T</text>
<rect x="290" y="30" width="110" height="56" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="345" y="54" text-anchor="middle">2. exp</text><text x="345" y="74" text-anchor="middle" fill="var(--mute)">each one</text>
<rect x="428" y="30" width="120" height="56" rx="8" fill="var(--soft)" stroke="var(--line)"/>
<text x="488" y="54" text-anchor="middle">3. divide</text><text x="488" y="74" text-anchor="middle" fill="var(--mute)">by the sum</text>
<rect x="576" y="30" width="140" height="56" rx="8" fill="var(--c2)" fill-opacity="0.15" stroke="var(--c2)"/>
<text x="646" y="54" text-anchor="middle">4. loss</text><text x="646" y="74" text-anchor="middle" fill="var(--mute)">-log P(A)</text>
</g>
<defs><marker id="arr-2-2-6" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#arr-2-2-6)"><path d="M126 58 H148"/><path d="M264 58 H286"/><path d="M402 58 H424"/><path d="M550 58 H572"/></g>
</svg>
<figcaption>The loss computation, left to right. Temperature acts only in step 1, but step 2 turns its effect into large differences.</figcaption>
</figure>

Now compare two temperatures on the same three scores.

- **T = 1.0.** The scores stay 0.10, 0.05 and 0.03. Their exps are 1.105, 1.051 and 1.030. These are almost equal, so the shares are almost equal: P(A) = 0.347, and B and C get 0.330 and 0.323. The positive barely stands out from the two negatives.
- **T = 0.07.** Dividing by 0.07 multiplies every score by about 14. The scores become 1.43, 0.71 and 0.43. Their exps are 4.17, 2.04 and 1.54, so the shares are 0.538, 0.264 and 0.198. The positive now takes 54% instead of 35%.

The scores did not change. Only T changed. Try the other values with the slider.

<figure class="viz" id="viz-2-2-6-slider">
<div class="ctl"><label for="t226">T</label><input type="range" id="t226" min="0" max="9" step="1" value="3"><output id="o226"></output><span id="r226"></span></div>
<svg viewBox="0 0 640 170" role="img" aria-label="Softmax shares of the three videos at the chosen temperature"></svg>
<figcaption>Softmax shares of the three videos in the example. The scores are fixed at 0.10, 0.05 and 0.03. Only T changes.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-2-2-6-slider'),svg=f.querySelector('svg'),r=f.querySelector('#t226'),o=f.querySelector('#o226'),reg=f.querySelector('#r226');
const Ts=[0.02,0.03,0.05,0.07,0.1,0.2,0.3,0.5,0.7,1.0],s=[0.10,0.05,0.03],n=['A positive','B negative','C negative'];
const draw=()=>{const T=Ts[+r.value];o.textContent=T.toFixed(2);
reg.textContent=T<0.05?'sharper than the usual range (at T = 0.02 the loss plateaus at epoch 3)':T<=0.1?'usual range 0.05 to 0.10 (default 0.07)':'softer than the usual range (T = 0.5 needs 100+ epochs)';
const e=s.map(x=>Math.exp(x/T)),z=e.reduce((a,b)=>a+b),p=e.map(x=>x/z);
svg.innerHTML=p.map((v,i)=>{const y=12+i*52,w=Math.max(2,v*400);return `<text x="0" y="${y+24}" fill="var(--ink)" font-size="15">${n[i]}</text><rect x="110" y="${y}" width="${w}" height="34" rx="4" fill="${i?'var(--c1)':'var(--c2)'}" fill-opacity="${i?0.5:0.85}"/><text x="${118+w}" y="${y+24}" fill="var(--ink)" font-size="15">${(v*100).toFixed(1)}%</text>`}).join('')};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Why the default is small.** Similarity scores between embeddings are small numbers in a narrow band. So at T = 1.0 the softmax is close to uniform, as in the example. Dividing by a small T stretches the band, so the softmax can tell the positive apart from the negatives.

**What goes wrong at each end.** Three recorded settings show what happens:

| T | What happens | Problem |
|---|---|---|
| 0.02 | the softmax is very sharp, and the model is overconfident early | loss plateaus at epoch 3, and learning stops |
| 0.07 | sharp, but still learnable | none: smooth convergence (the default) |
| 0.5 | the softmax is soft, so the gradients are gentle | slow convergence, 100+ epochs |

The usual working range is T = 0.05 to 0.10. This range was found by experiment, not derived.

> PITFALL: A common misreading is "a higher T lets the model learn from more negatives." It does not. The batch holds the same negatives at every T. T only changes how unequal their shares are. At a high T every negative gets nearly the same share, so they are all treated the same, and training stalls.

**How to tune it.** Read the loss curve first.

1. The loss decreases smoothly: T is fine.
2. The loss plateaus early: T is too low, so raise it.
3. The loss converges slowly: T is too high, so lower it.

Temperature also interacts with hard negatives. A hard negative scores close to the positive. At a low T, most of the softmax share can then go to a single negative per row, so the updates become spiky. So re-tune T after adding mined hard negatives (See 4.4.3).

> KEY: Temperature divides every score before the softmax. A small T makes small score differences count, which the narrow band of similarity scores requires. Too small, and training plateaus early. Too large, and the softmax treats all negatives alike.

#### Check yourself

1. Use the three scores 0.10, 0.05 and 0.03. Walk through why P(A) is only about 35% at T = 1.0, and what dividing by 0.07 changes.
2. A model that matches images to captions is trained with the same InfoNCE loss. Its loss decreases smoothly and then goes flat early, and recall stops improving before the loss does. Which setting do you change first, and in which direction?
3. A teammate wants to raise T "so the model learns from more negatives". What happens to the number of negatives, and what happens to training?

<details><summary>Answers</summary>

1. The three scores differ by only 0.05 and 0.07. The exp of a number near 0 is close to 1, so the exps are 1.105, 1.051 and 1.030, and the shares are nearly equal: 0.347 for A. Dividing by 0.07 multiplies every score by about 14. The exps become 4.17, 2.04 and 1.54, so A's share rises to 0.538.
2. Temperature, and raise it. A smooth curve that goes flat early, with recall flat before the loss, is the sign of a T that is too low. Tune temperature before the learning rate, because its range of useful values is smaller.
3. The number of negatives does not change, because the batch is the same. Each negative's share becomes more equal, so hard and easy negatives get the same push. Training slows, as with T = 0.5 needing 100+ epochs.

</details>

*Source: core 1.3, Temperature Parameter and Adding Mined Hard Negatives.*

#### What to remember

- T divides every score before the softmax. It does not change which negatives are in the batch.
- Similarity scores are small, so T must be small (default 0.07, working range 0.05 to 0.10).
- T too low: the loss plateaus early, so raise T. T too high: convergence is slow, so lower T.
- Re-tune T after adding hard negatives, because at a low T one negative per row can take most of the share.
