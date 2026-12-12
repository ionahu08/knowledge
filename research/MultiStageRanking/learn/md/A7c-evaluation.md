## A7.9 Validity checks

A7.8 designed the test: a hypothesis, two arms, metric tiers and two weeks of traffic. This module asks which checks must pass before any number from that test is read. A test is valid when its two arms differ only in the model they serve. A result can be significant and still measure nothing. Significant means p < 0.05. Then a difference this large would appear less than 5% of the time if the change had no effect (See B2.1.1). Three things break validity. The arms can differ in who is in them. The analysis can count one user many times. One arm can leak into the other. Topic A7.9.1 sorts the four checks by when they act and by whether a failure is visible. Topics A7.9.2 to A7.9.4 teach each check: the randomization unit, sample ratio mismatch with the A/A test, and interference between arms.

### A7.9.1 Four validity checks, and which ones stay silent

**The question.** Four checks must pass before any A/B result is read. Which of them runs during the test, and which must be settled before it starts? What happens when one of the silent ones is wrong?

Only one of the four runs during the test: the sample ratio mismatch (SRM) monitor. The A/A test runs on a schedule. The other two, the randomization unit and interference, are design decisions. Nothing turns red when either of them is wrong.

> EXAMPLE: The DCNv2 test of A7.8 serves 10M daily users, split 50/50 for two weeks, with watch time as the primary metric. Four defects can each spoil it. Each check guards against one of them.
>
> | Check | What it is | When it acts | If it is wrong, how do you find out? |
> |---|---|---|---|
> | Sample ratio mismatch (SRM) | an automated monitor of arm sizes | during the run | it alerts |
> | A/A test | platform validation: control against control | on a schedule | it fails visibly |
> | Randomization unit | a design decision: who gets which model, and what the analysis counts | before the test | you do not |
> | Interference | a design decision: whether one arm can change the other arm's outcome | before the test | you do not |

**Follow each defect through the test.**

1. **An assignment bug.** The assignment service sends too few users to treatment, so the arms hold 4.98M and 5.02M users. The SRM monitor compares each count with 5M every day. A gap of 20,000 users is far beyond what chance produces at this scale. So the monitor alerts, and the team stops the test (See A7.9.3).
2. **A wrong analysis unit.** Users were assigned as whole users, but the analysis job treats each session as an independent row. So its standard error comes out too small. The standard error is how much the measured difference would vary if the test were run again. Every z-score (difference divided by standard error) is then too large, and every p-value too small. Each experiment still looks normal (See A7.9.2).
3. **Interference.** Treatment users watch more of creator X. X's popularity counts rise, and the control ranker reads the same counts. So control users also see more X. Control is partly treated, and the measured effect is smaller than the true one. The team reads this as a weak idea (See A7.9.4).
4. **A broken platform.** The platform team runs control against control on a schedule. At alpha 0.05, the accepted false-positive rate, about 5% of those comparisons should come back significant. Far more than 5% means the assignment, the logging or the variance estimate is broken (See A7.9.3).

<figure class="viz" id="viz-A7-9-1-when">
<svg viewBox="0 0 720 212" role="img" aria-label="The four validity checks placed by when they act: randomization unit and interference before the test, the SRM monitor during the test, the A/A test on a schedule. The two decided before the test are silent when wrong.">
<g font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle"><text x="120" y="20">before the test</text><text x="360" y="20">during the test</text><text x="600" y="20">on a schedule</text></g>
<g fill="var(--soft)" stroke="var(--line)"><rect x="4" y="30" width="232" height="128" rx="8"/><rect x="244" y="30" width="232" height="128" rx="8"/><rect x="484" y="30" width="232" height="128" rx="8"/></g>
<g fill="var(--panel)" stroke="var(--c3)" stroke-width="2" stroke-dasharray="6 4"><rect x="20" y="42" width="200" height="48" rx="6"/><rect x="20" y="100" width="200" height="48" rx="6"/></g>
<g fill="var(--panel)" stroke="var(--c4)" stroke-width="2"><rect x="260" y="70" width="200" height="48" rx="6"/><rect x="500" y="70" width="200" height="48" rx="6"/></g>
<g font-size="14" fill="var(--ink)" text-anchor="middle"><text x="120" y="62">Randomization unit</text><text x="120" y="120">Interference</text><text x="360" y="90">SRM monitor</text><text x="600" y="90">A/A test</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="120" y="80">design decision</text><text x="120" y="138">design decision</text><text x="360" y="108">counts users per arm</text><text x="600" y="108">control against control</text></g>
<g font-size="13" text-anchor="middle"><text x="120" y="182" fill="var(--c3)">if wrong: nothing turns red</text><text x="360" y="182" fill="var(--c4)">if wrong: it alerts</text><text x="600" y="182" fill="var(--c4)">if wrong: it fails visibly</text>
<text x="120" y="202" fill="var(--mute)">results look fine or weak</text><text x="360" y="202" fill="var(--mute)">arm sizes look wrong</text><text x="600" y="202" fill="var(--mute)">too many A/A wins</text></g>
</svg>
<figcaption>When each check acts. The two dashed boxes are decided before the test starts, and no number turns red when either is wrong. The two solid boxes make a failure visible.</figcaption>
</figure>

**Three kinds of defect.** Sorted by how the result looks, the defects fall into three kinds:

```
a defect that makes results look WRONG   gets found
a defect that makes results look WEAK    gets attributed to the idea
a defect that makes results look FINE    never gets found
```

- SRM is the first kind. Unequal arms are a visible error, so an automated check finds it.
- Interference is the second kind. A smaller effect looks like a change that did not work. Nothing points at the test.
- A wrong analysis unit is the third kind. Its p-values are too small, so results look clean and significant.

**The rule.** Automate SRM, because it is cheap and it alerts. Run an A/A test before trusting a new platform, and again after any change to assignment or logging. Settle the randomization unit and interference in the design, before the test starts. No monitor added later can find them.

**What goes wrong.** A team that relies on monitors alone misses both silent defects. With the wrong analysis unit, about 19% of tests on changes with no effect come back significant, instead of 5%. That figure assumes 5 sessions per user (See A7.9.2). With interference, good changes measure smaller than they are, and some are rejected. The idea takes the blame, and nobody questions the test.

> WEAK: These two are easy to confuse: a running monitor and a design decision. The four checks sound like four production monitors, and only SRM is one. One question separates them: "if this is wrong, what turns red?" For SRM, an alert does. For the A/A test, a scheduled report does. For the randomization unit and interference, nothing does. So those two are checked in the design review, before the test.

**Same pattern elsewhere.** Monitoring a live system has the same blind spot. Many serious failures make the dashboard look better, or leave it unchanged. Cutting retrieval quality to save time improves latency. Downsampling negatives raises PR-AUC. Interference makes an effect look small, not broken. So an alert on "a number got worse" finds none of them (See A8.7.6). In general, a check that watches for worse numbers cannot find a defect that makes numbers look fine or weak.

#### Check yourself

1. Take the four defects in the DCNv2 test. For each one, say what the result looks like and what finds it.
2. A news app team wants one dashboard alert per validity check for its feed experiments. Which alerts can work? What must happen instead for the others?
3. A team's last ten experiments all came back significant, and each looked normal. Which silent defect fits this pattern, and how would you test for it?

<details><summary>Answers</summary>

1. The assignment bug makes the arm sizes look wrong, 4.98M against 5.02M, and the SRM monitor alerts. The wrong analysis unit makes results look fine and significant, and nothing in the test finds it. The interference makes the effect look weak, and nothing finds it either: the idea gets the blame. The broken platform fails the scheduled A/A test, with far more than 5% of comparisons significant.
2. An SRM alert works. It counts users per arm during the run and alerts when a count is too far from the designed split. The A/A test is a scheduled job for the platform, not an alert on each experiment. The randomization unit and interference cannot be alerted on, because a wrong choice changes no number in a visible way. They must be decided in the design review, before each test starts.
3. A wrong analysis unit fits. Its p-values are too small, so results look significant and clean. Run A/A tests with the same analysis job. If far more than 5% of the A/A comparisons come back significant, the variance estimate is wrong. At 5 sessions per user and rho 0.3, about 19% would (See A7.9.2).

</details>

*Source: core A7.9 (Validity: Four Checks Before Any Result Is Readable; Randomization unit, and matching the analysis unit to it; Sample ratio mismatch (SRM); A/A test; Interference between arms); core A8.7 (The Lesson That Runs Through All of A7 and A8); qa Q130.*

### A7.9.2 Randomization unit and analysis unit

**The question.** Which unit decides who gets which model? Why must the analysis count that same unit?

Randomize by user, and analyze by user. An analysis that counts sessions instead gets a standard error that is too small. Tests of changes with no effect then come back significant several times as often as stated.

> EXAMPLE: Two users in the treatment arm each open the app 5 times during the test.
>
> | User | Watch time per session (s) | Mean per user (s) |
> |---|---|---|
> | Ana | 600, 650, 580, 620, 610 | 612 |
> | Ben | 60, 80, 50, 70, 65 | 65 |
>
> Ana's sessions are all long, and Ben's are all short. After one of Ana's sessions, her next four add little new information. So the 10 sessions carry much less information than 10 independent users would.

**Two decisions about units.**

1. **The randomization unit: who gets assigned.** User-level randomization is the standard. The assignment service hashes the user ID, so one user sees one variant for the whole test. Session-level randomization lets one user see different variants on different days. It is valid only when the treatment cannot carry over from one session to the next. For a recommender that is almost never true, because the model learns from behaviour it caused. Say treatment shows Ana cooking videos on Monday, and she watches three. On Tuesday she is in control. The control model reads her watch history, which now holds those three cooking videos, so it shows her more cooking. Tuesday's control session is partly treated.
2. **The analysis unit: what the analysis counts as one independent observation.** It must match the randomization unit.

**What goes wrong when the two differ.** Users are randomized, and the analysis job counts sessions.

1. The logging pipeline writes one row per session. At 5 sessions per user, 5M users give 25M rows per arm per day.
2. The analysis job treats the 25M rows as 25M independent observations, and computes the standard error from them.
3. Sessions of one user are alike, so the rows hold less information than the job assumes. The true standard error is larger than the job's.
4. The job divides the observed difference by its too-small standard error. So every z-score is too large, and every p-value is too small.

**How much too small.** Two numbers set it. k is the number of sessions per user. rho, the intra-user correlation, says how alike two sessions of one user are. At rho = 0 they are no more alike than sessions of two different users. At rho = 1 they are identical copies.

```
DE = 1 + (k - 1) x rho              design effect: how much the variance is understated
true SE = naive SE x sqrt(DE)       naive SE: the one the session-level job reports
```

| Sessions per user k | rho | Design effect | True SE / naive SE | No-effect tests called significant |
|---|---|---|---|---|
| 5 | 0 | 1.0 | 1.00 | 5% |
| 5 | 0.3 | 2.2 | 1.48 | 19% |
| 5 | 0.5 | 3.0 | 1.73 | 26% |
| 10 | 0.3 | 3.7 | 1.92 | 31% |

The last column is computed. The test calls a result significant when its z-score passes 1.96, which is alpha 0.05. With the SE 1.48 times too small, a true z of 1.32 is reported as 1.96. So every no-effect result past a true z of 1.32 is called significant, and that is about 19% of them. At the extreme, rho = 1 makes Ana's 5 sessions 5 copies of one number, and DE = 1 + 4 x 1 = 5.

<figure class="viz" id="viz-A7-9-2-design">
<div class="ctl"><span><label for="a792k">Sessions per user k</label> <input type="range" id="a792k" min="1" max="10" step="1" value="5"> <output id="a792ko"></output></span><span><label for="a792r">rho</label> <input type="range" id="a792r" min="0" max="10" step="1" value="3"> <output id="a792ro"></output></span></div>
<svg viewBox="0 0 680 282" role="img" aria-label="The spread of the z-score when the change has no effect, as the session-level analysis assumes it and as it really is, with the share beyond plus or minus 1.96 shaded"></svg>
<figcaption>The change has no effect. Dashed: the spread of z that the session-level analysis assumes. Magenta: the real spread. The shaded tails beyond 1.96 are the tests wrongly called significant. Raise k or rho and watch the tails grow.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-9-2-design'),svg=f.querySelector('svg'),rk=f.querySelector('#a792k'),rr=f.querySelector('#a792r'),ok=f.querySelector('#a792ko'),or=f.querySelector('#a792ro');
const erf=x=>{const s=x<0?-1:1;x=Math.abs(x);const t=1/(1+0.3275911*x);return s*(1-((((1.061405429*t-1.453152027)*t+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x))};
const Phi=z=>0.5*(1+erf(z/Math.SQRT2));
const X=z=>340+z*60,B=250,H=140,pk=0.3989423;
const dens=(z,s)=>Math.exp(-0.5*(z/s)*(z/s))/(s*2.5066283);
const path=(s,a,b)=>{let p='';for(let i=0;i<=Math.round((b-a)/0.05);i++){const z=a+i*0.05;p+=(p?'L':'M')+X(z).toFixed(1)+' '+(B-dens(z,s)/pk*H).toFixed(1)}return p};
const draw=()=>{const k=+rk.value,r=+rr.value/10,de=1+(k-1)*r,s=Math.sqrt(de),fpr=2*(1-Phi(1.96/s));
ok.textContent=k;or.textContent=r.toFixed(1);
let g=`<text x="8" y="20" font-size="14" fill="var(--ink)">Design effect = 1 + (${k} - 1) x ${r.toFixed(1)} = ${de.toFixed(2)}. True SE = ${s.toFixed(2)} x the session-level SE.</text>`;
g+=`<text x="8" y="42" font-size="14" fill="var(--ink)">No-effect tests called significant: ${(fpr*100).toFixed(1)}%, against the stated 5%.</text>`;
const tail=(a,b)=>`<path d="${path(s,a,b)} L${X(b).toFixed(1)} ${B} L${X(a).toFixed(1)} ${B} Z" fill="var(--c2)" fill-opacity="0.3"/>`;
g+=tail(1.96,5)+tail(-5,-1.96);
g+=`<path d="${path(1,-5,5)}" fill="none" stroke="var(--mute)" stroke-width="2" stroke-dasharray="6 4"/><path d="${path(s,-5,5)}" fill="none" stroke="var(--c2)" stroke-width="2.5"/>`;
g+=`<line x1="${X(-5)}" y1="${B}" x2="${X(5)}" y2="${B}" stroke="var(--mute)"/>`;
[-1.96,1.96].forEach(z=>{g+=`<line x1="${X(z)}" y1="${B-150}" x2="${X(z)}" y2="${B+6}" stroke="var(--ink)" stroke-dasharray="3 3"/>`});
g+=`<text x="${X(-1.96)}" y="${B+22}" text-anchor="middle" font-size="13" fill="var(--ink)">z = -1.96</text><text x="${X(1.96)}" y="${B+22}" text-anchor="middle" font-size="13" fill="var(--ink)">z = +1.96</text><text x="${X(0)}" y="${B+22}" text-anchor="middle" font-size="13" fill="var(--mute)">0</text>`;
g+=`<text x="8" y="66" font-size="13" fill="var(--mute)">Dashed: the spread the session-level analysis assumes.</text><text x="8" y="84" font-size="13" fill="var(--c2)">Magenta: the real spread of z when the change does nothing.</text>`;
svg.innerHTML=g};
rk.addEventListener('input',draw);rr.addEventListener('input',draw);draw()})();
</script>
</figure>

**The rule.** Randomize by user. Analyze at the unit you randomized. So average each user's sessions into one value, 612 s for Ana and 65 s for Ben, and count users. The other option is a clustered standard error. It treats each user's sessions as one group when it computes the spread.

**What goes wrong.** False positives arrive at several times the stated rate, and nothing turns red (See A7.9.1). Each experiment looks normal. Say a team runs 20 tests in a quarter on changes that do nothing. At 5% it expects 1 false win. At 5 sessions per user and rho 0.3 it gets about 4, because 20 x 0.19 = 3.7.

> PITFALL: Switching to session-level randomization "to get more units". More units do not help a ranker here. Its sessions are linked through the watch history it learns from, so treatment in one session changes what control shows in the next.

**Same pattern elsewhere.** CTR is clicks divided by impressions, and users are randomized as whole users. One user's impressions are alike, for the same reason as Ana's sessions. So a CTR standard error computed per impression is too small. The fix is the delta method, or a per-user CTR averaged over users (See B2.1.3). In general, an analysis that counts a unit smaller than the randomized unit overstates how much information the test holds.

#### Check yourself

1. Users are randomized, and the analysis counts sessions: 10 per user, with rho 0.3. The analysis reports z = 2.5. Walk through the design effect, the true z, and whether the result is significant.
2. A store randomizes shoppers and analyzes conversion per page view. Each shopper views 8 pages, and rho is 0.5. How far off is the standard error? What share of no-effect tests come back significant? What should the store do?
3. Why is assignment per user valid for a recommender, while assignment per session is not?

<details><summary>Answers</summary>

1. DE = 1 + 9 x 0.3 = 3.7, so the true SE is sqrt(3.7) = 1.92 times the reported one. The true z is 2.5 / 1.92 = 1.30, which gives p of about 0.19. The result is not significant, although the session-level report says it is.
2. DE = 1 + 7 x 0.5 = 4.5, so the true SE is sqrt(4.5) = 2.12 times the reported one. A true z of 1.96 / 2.12 = 0.92 is reported as 1.96, so about 36% of no-effect tests come back significant. The store should compute conversion per shopper. The other option is a clustered standard error with one group per shopper.
3. Per user, one person sees only one variant. Anything the model learns from that person's behaviour stays in the same arm. Per session, Monday's treatment changes the history that Tuesday's control model reads. Control is then partly treated, and the comparison mixes the two arms.

</details>

*Source: core A7.9 (Randomization unit, and matching the analysis unit to it; Validity: Four Checks Before Any Result Is Readable); core B2.1 (Choosing the Test Statistic: ratio metrics and the delta method); qa Q130.*

### A7.9.3 Sample ratio mismatch and the A/A test

**The question.** Did each arm receive the traffic it was assigned? And can the experiment platform itself be trusted?

Check the arm sizes before any metric. At 10M users, a split of 50.05 / 49.95 is already 3.2 standard deviations away from 50/50. So it is a defect, not noise. An experiment with a sample ratio mismatch (SRM) cannot be read at all.

> EXAMPLE: The DCNv2 test assigns 10M users at 50/50, so each arm should hold 5M. The counts come back as 5,005,000 in treatment and 4,995,000 in control, a split of 50.05 / 49.95. The difference looks tiny. Is it chance?

**How the SRM monitor decides.**

1. The assignment service puts each user in treatment with chance 0.5, like a coin flip. So the treatment count varies a little by chance.
2. For 10M flips, the count has a standard deviation (SD) of sqrt(10M x 0.5 x 0.5) = 1,581 users. The SD says how far from 5M the count usually is, by chance alone.
3. The SRM monitor divides the observed deviation by that SD: 5,000 / 1,581 = 3.2 SD.
4. Chance alone almost never goes that far. As a chi-square test, the same split gives p of about 0.0016 (See B2.1.3).
5. So the monitor alerts, and the team stops reading the test until it finds the cause.

| Observed split | Deviation per arm | In SD | Verdict |
|---|---|---|---|
| 50.05 / 49.95 | 5,000 | 3.2 | defect |
| 50.10 / 49.90 | 10,000 | 6.3 | defect |
| 50.40 / 49.60 | 40,000 | 25.3 | defect |

A 3-SD band is 3 x 1,581 = 4,743 users. That is +/-0.095% of the expected 5M per arm. So an arm count more than about 0.1% away from its expected size is a defect, not noise. The percentage looks small only because the base is 10M users.

<figure class="viz" id="viz-A7-9-3-srm">
<div class="ctl"><label for="a793s">Observed split</label><input type="range" id="a793s" min="0" max="6" step="1" value="4"><output id="a793o"></output></div>
<svg viewBox="0 0 680 246" role="img" aria-label="How the treatment count varies by chance at a correct 50/50 split of 10 million users, the 3 standard deviation band, and the observed count"></svg>
<figcaption>Blue: how the treatment count varies by chance when the split really is 50/50. Green: the 3-SD band of +/-4,743 users. Magenta: the observed count. Splits that look close to 50/50 already fall outside the band.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-9-3-srm'),svg=f.querySelector('svg'),r=f.querySelector('#a793s'),o=f.querySelector('#a793o');
const S=[50.00,50.01,50.02,50.03,50.05,50.10,50.40],N=1e7,E=5e6,SD=Math.sqrt(N*0.25),R=11000,X=d=>340+d/R*300,B=190,H=110;
const fmt=v=>Math.round(v).toLocaleString('en-US');
const draw=()=>{const sh=S[+r.value],c=N*sh/100,d=c-E,z=d/SD,b=3*SD;o.textContent=sh.toFixed(2)+' / '+(100-sh).toFixed(2);
let g=`<defs><marker id="a793m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>`;
g+=`<text x="8" y="20" font-size="14" fill="var(--ink)">Treatment count ${fmt(c)}: ${fmt(d)} above 5,000,000, which is ${z.toFixed(1)} SD (SD = ${fmt(SD)}).</text>`;
g+=`<text x="8" y="42" font-size="14" fill="${z>3?'var(--c2)':'var(--c4)'}">${z>3?'Beyond 3 SD: a defect, not noise. Stop the test and find the cause.':'Within 3 SD: consistent with chance. The metrics can be read.'}</text>`;
g+=`<rect x="${X(-b).toFixed(1)}" y="${B-H-6}" width="${(X(b)-X(-b)).toFixed(1)}" height="${H+6}" fill="var(--c4)" fill-opacity="0.12"/>`;
let p='';for(let dd=-R;dd<=R;dd+=100){const zz=dd/SD;p+=(p?'L':'M')+X(dd).toFixed(1)+' '+(B-Math.exp(-0.5*zz*zz)*H).toFixed(1)}
g+=`<path d="${p}" fill="none" stroke="var(--c1)" stroke-width="2.5"/><line x1="${X(-R)}" y1="${B}" x2="${X(R)}" y2="${B}" stroke="var(--mute)"/>`;
[-10000,-5000,0,5000,10000].forEach(t=>{g+=`<line x1="${X(t)}" y1="${B}" x2="${X(t)}" y2="${B+6}" stroke="var(--mute)"/><text x="${X(t)}" y="${B+22}" text-anchor="middle" font-size="13" fill="var(--mute)">${t===0?'5,000,000':(t>0?'+':'-')+fmt(Math.abs(t))}</text>`});
g+=`<text x="${(X(-b)-6).toFixed(1)}" y="${B-80}" text-anchor="end" font-size="13" fill="var(--c4)">3-SD band:</text><text x="${(X(-b)-6).toFixed(1)}" y="${B-62}" text-anchor="end" font-size="13" fill="var(--c4)">+/-${fmt(b)}</text>`;
if(d<=R){g+=`<line x1="${X(d).toFixed(1)}" y1="${B-H-10}" x2="${X(d).toFixed(1)}" y2="${B}" stroke="var(--c2)" stroke-width="3"/><text x="${(X(d)+6).toFixed(1)}" y="${B-H-12}" font-size="13" fill="var(--c2)">observed</text>`}
else{g+=`<path d="M560 ${B-40} H636" stroke="var(--c2)" stroke-width="3" fill="none" marker-end="url(#a793m)"/><text x="636" y="${B-70}" text-anchor="end" font-size="13" fill="var(--c2)">observed: +${fmt(d)},</text><text x="636" y="${B-54}" text-anchor="end" font-size="13" fill="var(--c2)">off the chart</text>`}
g+=`<text x="8" y="${B+46}" font-size="13" fill="var(--mute)">Axis: treatment count, in users above or below the expected 5,000,000.</text>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Why an SRM makes every metric unreadable.** An arm that lost users differs in who is in it. Say the treatment app crashes for users on one kind of phone, and those users drop out of the treatment logs. Treatment now holds fewer of those users than control. A difference in watch time can then come from the model, or from the different mix of users. No later analysis can separate the two. So check SRM first, and stop if it fails.

**What causes an SRM.** Four causes are common:

- a bug in the assignment code;
- a variant that crashes and loses users;
- a redirect that drops traffic in one arm;
- bot filtering applied to one arm only.

**The A/A test.** SRM checks one experiment. The A/A test checks the platform that runs every experiment.

1. The platform team splits users into two arms that both get the control model.
2. The analysis job compares them exactly as it compares a real test.
3. The team repeats this many times. The arms do not differ, so about 95% of comparisons should come back non-significant at alpha 0.05.
4. About 5 significant results out of 100 means the platform is sound. 20 out of 100 means the assignment, the logging or the variance estimate is broken. Then no A/B result from that system can be trusted.

Run an A/A test before trusting a new experiment platform. Run one again after any change to assignment or logging.

**The A/A test also catches a wrong analysis unit.** Say users are randomized, and the analysis job counts sessions. Each user has 5 sessions, and rho is 0.3. Then about 19% of A/A comparisons come back significant (See A7.9.2). No single A/B test shows this error. A set of A/A tests does.

**The rule.** Read the arm counts before any metric. At this scale, an arm more than about 0.1% from its expected size stops the test. Validate the platform with A/A tests on a schedule.

**What goes wrong.** A team reads a test with a 50.40 / 49.60 split, because the split "looks close to 50/50". It is 25.3 SD from 50/50. Every metric difference in that test mixes the model's effect with the difference in who is in each arm.

> PITFALL: Judging a split by its percentage. 50.05 / 49.95 is a defect at 10M users. The same split at 200,000 users is a deviation of 100 users against an SD of 224, so only 0.45 SD, which is ordinary noise. The SD grows only with the square root of the count. So always convert the deviation into SD units.

**Same pattern elsewhere.** A search ranker, an ads test or a feed test all run the same count check. Its arithmetic uses only the number of units and the designed split, so it does not depend on the product.

#### Check yourself

1. Walk through the check for 10M users split 50.10 / 49.90. Give the deviation, the SD and the decision.
2. A small app with 200,000 daily users sees arms of 100,300 and 99,700. A large app with 10M users sees the same split, 50.15 / 49.85. Which one has an SRM?
3. A platform team runs 200 A/A comparisons, and 31 come back significant at alpha 0.05. What do you conclude? Name one possible cause.

<details><summary>Answers</summary>

1. Each arm should hold 5M. 50.10% of 10M is 5,010,000, a deviation of 10,000. The SD is sqrt(10M x 0.5 x 0.5) = 1,581, so the deviation is 10,000 / 1,581 = 6.3 SD. Chance almost never goes that far, so it is a defect. Stop the test, and find the cause before reading any metric.
2. Small app: the SD is sqrt(200,000 x 0.25) = 224, and the deviation is 300, so 1.3 SD. That is within chance. Large app: the deviation is 15,000 against an SD of 1,581, so 9.5 SD. That is an SRM. The same percentage means different things at different scales.
3. About 5% of 200 comparisons, so 10, should be significant. 31 is 15.5%, about three times too many. So the assignment, the logging or the variance estimate is broken, and no A/B result from the platform can be trusted yet. One cause is an analysis that counts sessions while users were randomized. At 5 sessions per user and rho 0.3, about 19% of A/A comparisons come back significant.

</details>

*Source: core A7.9 (Sample ratio mismatch (SRM); A/A test; Validity: Four Checks Before Any Result Is Readable); core B2.1 (Choosing the Test Statistic: SRM as chi-square); qa Q130; review R01 #21.*

### A7.9.4 Interference between arms

**The question.** An A/B test assumes that one user's treatment does not change another user's outcome. How does a recommender break that assumption? Which way is the error, and how is it fixed?

The two arms share one pool of videos and creators. So treatment users can change what control users are shown. Control is then partly treated, and the test measures a smaller effect than the true one.

> EXAMPLE: The new ranker in treatment scores creator X's videos higher than the old ranker does. Treatment users watch much more of X. Control users still get the old ranker.

**How treatment leaks into control.**

1. The treatment ranker puts X's videos near the top for treatment users, so they watch more of X.
2. The feature pipeline counts views and engagement per creator across all users. So X's popularity and engagement counts rise.
3. The control ranker reads the same counts as features. It sees a more popular X, and shows X more to control users.
4. Control users now get part of what the treatment changed. The control arm has been partly treated.
5. The analysis compares treatment with this partly treated control. So the measured difference is smaller than the true effect.

<figure class="viz" id="viz-A7-9-4-leak">
<svg viewBox="0 0 720 206" role="img" aria-label="Four steps by which the treatment arm leaks into the control arm through creator X's shared popularity counts, and an illustrative true effect of 4 percent measured as 3 percent">
<defs><marker id="a794a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--c2)"/></marker></defs>
<g stroke-width="2"><rect x="4" y="12" width="160" height="66" rx="8" fill="var(--soft)" stroke="var(--c1)"/><rect x="188" y="12" width="160" height="66" rx="8" fill="var(--soft)" stroke="var(--line)"/><rect x="372" y="12" width="160" height="66" rx="8" fill="var(--soft)" stroke="var(--line)"/><rect x="556" y="12" width="160" height="66" rx="8" fill="var(--soft)" stroke="var(--c3)"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle">
<text x="84" y="34">1. treatment users</text><text x="84" y="52">watch more of</text><text x="84" y="70">creator X</text>
<text x="268" y="34">2. X's popularity</text><text x="268" y="52">counts rise, and both</text><text x="268" y="70">arms read them</text>
<text x="452" y="34">3. the control</text><text x="452" y="52">ranker reads them</text><text x="452" y="70">and shows X more</text>
<text x="636" y="34">4. control users</text><text x="636" y="52">watch more X:</text><text x="636" y="70">partly treated</text>
</g>
<g stroke="var(--c2)" stroke-width="2" fill="none" marker-end="url(#a794a)"><path d="M166 45 H184"/><path d="M350 45 H368"/><path d="M534 45 H552"/></g>
<text x="8" y="112" font-size="13" font-weight="700" fill="var(--ink)">Illustration</text>
<text x="8" y="140" font-size="13" fill="var(--ink)">true effect, control untouched</text>
<rect x="250" y="127" width="280" height="18" fill="var(--c1)" fill-opacity="0.5"/><text x="538" y="140" font-size="13" fill="var(--ink)">+4.0%</text>
<text x="8" y="176" font-size="13" fill="var(--ink)">measured, control partly treated</text>
<rect x="250" y="163" width="207.9" height="18" fill="var(--c2)" fill-opacity="0.6"/><text x="465.9" y="176" font-size="13" fill="var(--ink)">+3.0% = 1.04 / 1.01 - 1</text>
<text x="250" y="200" font-size="13" fill="var(--mute)">the leak lifts control by 1%, so the difference shrinks</text>
</svg>
<figcaption>Top: the path by which treatment users change what control users see. Bottom, illustrative numbers: a true +4% effect with a 1% leak into control is measured as +3.0%.</figcaption>
</figure>

**How big the error can be (illustrative).** Say the new ranker truly raises watch time by 4%. The leak through X raises control's watch time by 1%. The test then measures 1.04 / 1.01 - 1 = 3.0%. About a quarter of the true effect is missing, and nothing in the test shows it.

**Why this direction is the dangerous one.** A smaller effect looks like a change that did not work. Nobody checks the test, so good ideas get rejected, and the idea takes the blame (See A7.9.1). More users do not help either. The leak is the same on every rerun, so it is a bias, and more users shrink only the random wobble (See A7.8.1).

**Any shared, finite resource.** The same leak can pass through anything both arms draw from: ad inventory, promoted slots, a creator's attention. When one arm changes the shared resource, the other arm meets the changed resource.

**Two fixes.**

1. **Randomize by cluster instead of by user.** A cluster is a group of users who mostly interact with the same items. Examples are a geography, a language market, or a cluster of the social graph. All users in one cluster get the same arm. Most of X's audience then sits in one arm, so most interactions stay inside it. The analysis must then count clusters, because clusters are the randomized unit (See A7.9.2). There are far fewer clusters than users, so the confidence interval is wider.
2. **Switchback tests.** The whole system alternates between the variants over time, for example by the hour. At any moment every user gets the same variant. So no control group runs at the same time for the treatment to leak into.

**The rule.** Before the test, ask whether treatment users can change anything that control's model reads: item popularity, creator counts, ad inventory. If they can, randomize by cluster or run a switchback. A long-running holdback has the same problem (See A7.10.3).

**What goes wrong.** The test reads a smaller effect than the truth. A change with a real +4% gain measures +3%. A smaller real gain can fall below what the test can detect, so it reads flat. The team concludes that the idea was weak, and no monitor shows the cause.

> PITFALL: Reading a narrow confidence interval as proof that the estimate is right. The interval measures random wobble from the sample. Interference shifts the whole estimate, so a narrow interval can sit around the wrong value. No confidence interval measures a bias.

**Same pattern elsewhere.** In ads, both arms draw from the same ad inventory. So a change in one arm changes what is left for the other. In general, an A/B test splits the users, and any pool the users share stays unsplit.

#### Check yourself

1. Walk through the creator X case step by step. Who changes what, and why does the measured effect come out smaller?
2. A job site tests a new ranker. Treatment users apply much more to job posting P, and P's application count is a feature in both arms' rankers. What happens to the control arm? Which way is the measured effect wrong, and which fix fits?
3. The test reads +3.0% with a very narrow 95% interval. Does that rule out interference?

<details><summary>Answers</summary>

1. The treatment ranker shows X more, so treatment users watch more of X. The feature pipeline updates X's popularity counts from all users. The control ranker reads those counts and shows X more to control users. So control gets part of the treatment's effect. The analysis compares treatment with a partly treated control, and the difference shrinks. With illustrative numbers, a true +4% with a 1% leak reads 1.04 / 1.01 - 1 = 3.0%.
2. P's application count rises, and the control ranker reads it. So it shows P more to control users, and control is partly treated. The measured effect is smaller than the truth. Randomize by cluster, such as by region or job market, so that most of P's applicants sit in one arm.
3. No. The interval measures random wobble from the sample. Interference shifts the estimate by the same amount however many users there are. So a narrow interval can sit around a biased value. Interference must be ruled out in the design, before the test.

</details>

*Source: core A7.9 (Interference between arms; Validity: Four Checks Before Any Result Is Readable); core A7.8 (Why Online Testing is Required: the two terms); core A8.7 (The Lesson That Runs Through All of A7 and A8); qa Q130; review R02 #23.*

#### What to remember

- Four checks come before any A/B metric. Only SRM runs during the test and alerts. The A/A test runs on a schedule. The randomization unit and interference are design decisions, and nothing turns red when they are wrong.
- A defect that makes results look wrong gets found. One that makes them look weak gets blamed on the idea. One that makes them look fine never gets found.
- Randomize by user and analyze by user. Counting sessions understates the SE by sqrt(1 + (k - 1) x rho): 1.48x at 5 sessions and rho 0.3. Then about 19% of no-effect tests read significant, not 5%.
- At 10M users split 50/50, an arm's count has an SD of 1,581. 50.05 / 49.95 is already 3.2 SD. An arm more than about 0.1% from its expected size is a defect: stop the test.
- An A/A test runs control against control. About 95% of its comparisons should be non-significant at alpha 0.05. If not, the assignment, the logging or the variance estimate is broken.
- The arms share an item pool, so treatment can partly treat control, as with creator X. The measured effect is then smaller than the truth. Randomize by cluster, or use a switchback test.

## A7.10 Analysis and decision

A7.9 checked that the test is valid. This module reads the result and decides what ships. It comes after A7.9, because a result from an invalid test is not worth reading. Topic A7.10.1 reads one outcome table, the DCNv2 test, metric by metric, and applies the ship rule. Topic A7.10.2 covers three ways a valid test can still lead to a wrong conclusion: confounding, a harmed segment hidden in the average, and bad training data. Topic A7.10.3 covers effects that build over months, which a two-week test cannot see, and four ways to measure them. Each one has its own cost. The statistics behind every p-value and interval here are taught in B2 (See B2.1).

### A7.10.1 Reading a result and deciding

**The question.** The DCNv2 test has run its two weeks, and every validity check passed. How is the outcome table read, and does the model ship?

Read the primary metric first, then the guardrails, then the business metrics, then the segments. This test ships. Its primary metric rose, no guardrail broke its pre-set rule, and no business metric or critical segment dropped past its limit.

The three tiers come from the test design (See A7.8.3). The primary metric is what the change targets: here, watch time. A guardrail is a metric the change does not target and must not damage, so it is checked for harm only. The business tier holds revenue and creator satisfaction, which must not drop significantly.

> EXAMPLE: The outcome of the DCNv2 test after 14 days. The hypothesis set the rules before the test: watch time up 3-5%, CTR drop under 3%, DAU stable.
>
> | Metric | Tier and rule | Control | DCNv2 | Change | p-value |
> |---|---|---|---|---|---|
> | Watch time | primary | 195.2 s | 200.1 s | +2.5% | < 0.01 |
> | CTR | guardrail: drop under 3% | 8.51% | 8.31% | -2.4% | < 0.05 |
> | Engagement | not in the hypothesis | 3.21% | 3.18% | -0.9% | > 0.05 (ns) |
> | DAU | guardrail: stable | 10.0M | 10.0M | +0.1% | > 0.05 (ns) |
> | D7 retention | guardrail: stable | 65.2% | 65.3% | +0.1 pp | > 0.05 (ns) |
> | Revenue | business | $2.1M | $2.15M | +2.4% | < 0.05 |
> | Watch time, new users only | segment | | | -1.5% | small population |
>
> ns means not significant. pp means percentage points.

**Read it in order.** The analyst reads the table one tier at a time.

1. **Validity.** The analyst confirms that every check of A7.9 passed, such as both arms within 0.1% of 5M. Otherwise nothing below is read.
2. **Primary.** Watch time rose 2.5% at p < 0.01. The p-value is the chance of a difference at least this large if the model had no effect (See B2.1.1). Under 0.05 counts as a real change.
3. **Guardrails.** CTR fell 2.4%, and p < 0.05 says the drop is real. The hypothesis allowed a CTR drop under 3%, set before the test, so this drop passes. DAU and D7 retention moved by +0.1, which is not significant. Their rule is "stable", meaning no significant drop, so both pass.
4. **Business.** Revenue rose 2.4% at p < 0.05. It did not drop, so it passes.
5. **Segments.** New users lost 1.5% of watch time. The rule blocks a ship when a critical segment is harmed by more than 2%. So 1.5% does not block. The population is small, and the drop is noted and watched after launch.
6. **Time.** The analyst checks that week 2 shows the same effect as week 1. A gain that fades in week 2 is a novelty response.
7. **Decision.** Every condition holds, so the model ships. The analyst writes down why.

<figure class="viz" id="viz-A7-10-1-decide">
<svg viewBox="0 0 720 362" role="img" aria-label="The ship decision as six questions in order, with the DCNv2 result for each and the outcome when the answer is no">
<defs><marker id="a7101a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--mute)"/></marker></defs>
<g font-size="13" font-weight="700" fill="var(--mute)"><text x="8" y="16">question, in order</text><text x="282" y="16">DCNv2 result</text><text x="548" y="16">if the answer is no</text></g>
<g fill="var(--soft)" stroke="var(--line)"><rect x="8" y="26" width="256" height="36" rx="6"/><rect x="8" y="74" width="256" height="36" rx="6"/><rect x="8" y="122" width="256" height="36" rx="6"/><rect x="8" y="170" width="256" height="36" rx="6"/><rect x="8" y="218" width="256" height="36" rx="6"/><rect x="8" y="266" width="256" height="36" rx="6"/></g>
<g font-size="13" fill="var(--ink)"><text x="18" y="49">1. Validity checks pass? (A7.9)</text><text x="18" y="97">2. Primary up, p &lt; 0.05?</text><text x="18" y="145">3. Each guardrail within its rule?</text><text x="18" y="193">4. No significant business drop?</text><text x="18" y="241">5. No critical segment down &gt; 2%?</text><text x="18" y="289">6. Week 2 matches week 1?</text></g>
<g font-size="13" fill="var(--c2)"><text x="282" y="49">yes: arms within 0.1% of 5M</text><text x="282" y="97">yes: watch time +2.5%, p &lt; 0.01</text><text x="282" y="138">yes: CTR -2.4%, limit 3%;</text><text x="282" y="154">DAU and D7 not significant</text><text x="282" y="193">yes: revenue +2.4%</text><text x="282" y="241">yes: new users -1.5%</text><text x="282" y="289">check: no fade in week 2</text></g>
<g font-size="13" fill="var(--c3)"><text x="548" y="49">stop: do not read</text><text x="548" y="97">do not ship</text><text x="548" y="145">do not ship yet</text><text x="548" y="193">do not ship</text><text x="548" y="241">do not ship</text><text x="548" y="289">investigate</text></g>
<g stroke="var(--mute)" stroke-width="2" fill="none" marker-end="url(#a7101a)"><path d="M136 62 V72"/><path d="M136 110 V120"/><path d="M136 158 V168"/><path d="M136 206 V216"/><path d="M136 254 V264"/><path d="M136 302 V318"/></g>
<rect x="8" y="320" width="256" height="36" rx="6" fill="var(--c4)" fill-opacity="0.2" stroke="var(--c4)" stroke-width="2"/>
<text x="136" y="343" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">ship, and write down why</text>
</svg>
<figcaption>The ship decision as six questions in order. The magenta column is the DCNv2 result, which answers yes to each. A no at any question stops the path with the outcome on the right.</figcaption>
</figure>

**The rule.** The decision rule has three outcomes.

- **Ship** when four conditions hold. The primary metric improves at p < 0.05. No guardrail drops past its pre-set rule. No business metric drops significantly. No critical segment is harmed by more than 2%.
- **Do not ship** if the primary improves while a guardrail such as DAU or retention degrades. Also do not ship if a business metric such as revenue or creator satisfaction drops significantly. A critical segment harmed by more than 2% also blocks the ship.
- **Investigate** mixed results, with some metrics up and some down. Also investigate an effect that is present in week 1 and shrinks or disappears in week 2. That is a novelty response, not a power problem. At 10M DAU a 1-2% watch-time effect is detectable within the first day (See A7.8.4).

**A guardrail breach blocks the ship, whatever else rose.** Take a different result: watch time +3% (significant), revenue +2%, DAU -0.4% (significant). DAU's rule is "stable", and a significant drop breaks it. So this is not a ship yet. Fewer users come back, even though the users who stay watch and spend more. Revenue does not override a guardrail by default. The next steps are to break DAU down by segment, to find who is leaving, and to run the test longer.

**Primary up, business metric down.** Check three things in order.

1. Is the drop significant at p < 0.05? A small move without significance is noise.
2. Did the test run its full two weeks, past the novelty response?
3. Which segment drops: new or returning users, large or small creators?

If the drop is real, do not ship. The primary metric is a proxy, and the business metric is closer to what the company wants. So the team changes the model, for example its blend weights, and tests again.

> FIXED: An earlier version of the rule required the business metrics to be "positive". A business metric such as revenue seldom moves significantly in a two-week ranking test. So that rule, read literally, would block almost every ship. The rule now treats the business tier like a guardrail: it must not drop significantly.

**After every experiment.** Four steps follow the decision.

1. A segment analysis: new users, geography, devices.
2. A cohort analysis: users in their first day, fifth day and fourteenth day of exposure, read separately (See A7.10.3).
3. A sensitivity check: is the result still significant with 20% less sample? For example, take a result at z = 2.1, so p = 0.036. With 20% less sample and the same measured difference, z becomes 2.1 x sqrt(0.8) = 1.88, so p = 0.060. That result sat close to the line.
4. A written record of why the model shipped or did not.

**What goes wrong.** Two statistical traps sit in a table like this one. The first is peeking: checking every day and shipping on the first day p < 0.05 appears. Each check is another chance to cross 0.05 by luck, so the result is read once, at day 14 (See B2.4.1). The second is multiple comparisons. Each metric has its own 5% chance of a false "significant". At 10 metrics, the chance of at least one false win is 40%. So the primary metric is fixed before the test, and the rest are read for harm only (See B2.4.2).

> WEAK: These two are easy to confuse: the primary metric improving and the goal improving. The primary metric is a proxy for the goal. In the blend test, Treatment C raised engagement by 18.8% while DAU fell by 0.5%, and it did not ship (See A5.5.4). To separate them, name the tier of each number first. "DAU rarely moves" is the reason DAU is a guardrail. It is not a reason to ignore a DAU drop.

**Same pattern elsewhere.** An e-commerce search ranker raises conversion, and seller satisfaction falls significantly. Seller satisfaction sits in the business tier, as creator satisfaction does here. So the ranker does not ship as tested. The team confirms the drop, the duration and the segment, then changes the model and tests again. In general, a metric's tier decides how it is read: the primary for a win, guardrails and business metrics for harm.

#### Check yourself

1. Read the DCNv2 table row by row and give the decision. Why does CTR -2.4% at p < 0.05 not block the ship, while DAU -0.4% at p < 0.05 would?
2. A food-delivery app tests a new restaurant ranker. Orders per user rise 2% (p < 0.01). Restaurant partner satisfaction falls 3% (p < 0.05). Revenue is flat. What is the decision, and what do you check first?
3. At 10M DAU, watch time is +4% in week 1 and +0.5% (not significant) in week 2. A teammate wants two more weeks for power. What is going on, and what is the decision?

<details><summary>Answers</summary>

1. Validity passed. Watch time, the primary, rose 2.5% at p < 0.01. CTR fell 2.4%, a real drop, but the hypothesis allowed a CTR drop under 3%, so it passes. DAU and D7 retention did not change significantly, so they are stable. Revenue rose, so the business tier passes. New users lost 1.5%, under the 2% limit, so the drop is noted. The model ships. DAU's rule is "stable", with no tolerance, so a significant -0.4% breaks it.
2. Do not ship as tested. Partner satisfaction is a business-tier metric, like creator satisfaction, and it dropped significantly. First check three things. Is the drop significant at p < 0.05? Did the test run its full two weeks? Which partners lose: large or small? If the drop is real, change the model and test again.
3. This is a novelty response. At 10M DAU a 1-2% effect is detectable within the first day, so week 2 does not lack power. Users reacted to the change being new, and the reaction faded. The rule says investigate, and the week-1 number is not a reason to ship.

</details>

*Source: core A7.10 (Analyzing Results; Decision Framework; Post-Experiment Analysis); core A7.8 (Experiment Design; Metrics Strategy); core A5.5 (Why DAU and retention are guardrails, not primary; Treatment C); core B2.1 (Statistical Concepts); core B2.4 (Common Pitfalls); review R01 #20, R02 #35; weakness 01 (a label improving is not the goal improving).*

### A7.10.2 Pitfalls: confounding, segments, bad data

**The question.** The test was valid and was read by the rule. Which three ways can it still lead to a wrong conclusion?

Three remain. Something other than the model can differ between the arms, which is confounding. An overall number can hide a harmed segment. The model can have learned from broken labels.

**1. Confounding.**

> EXAMPLE: Week 1 serves the old model to everyone. Week 2 serves the new model to everyone. Week 2 contains a holiday, and the holiday raises watch time by 5% for every user. The new model itself changes nothing.

1. The team compares week 2 with week 1, and watch time is 5% higher.
2. Both the holiday and the model changed between the weeks. The comparison cannot tell which one caused the 5%.
3. So the holiday reads as a +5% model win.

Now run the same two weeks as a user-randomized test.

1. The assignment service splits users at random into two arms, and both arms run during the same two weeks.
2. The holiday raises watch time by 5% in both arms.
3. The difference between the arms is 0, which is the model's true effect. The holiday cancels in the difference.

Confounding means something other than the change differs between the arms, so you cannot tell which one caused the result. It appears when the split is not by user at the same time:

- **Split by time.** The old model runs last week, and the new model this week. A holiday in week 2 reads as a model win.
- **Split by place.** The US gets the new model, and Canada keeps the old one. US Thanksgiving reads as a model effect.

**The fix.** Randomize by user ID, and run both arms at the same time. Then any outside event reaches both arms equally. One problem survives: two experiments running on the same users at once. The effect of one can depend on the other. So overlapping experiments need coordination, or a factorial design. In a factorial design, each user is assigned independently in both experiments, so every combination of the two changes has its own group.

> FIXED: An earlier version gave a marketing campaign that runs during the test as an example of confounding. In a user-randomized test it is not one. Both arms live through the same campaign, so its effect appears in both and cancels in the difference. A campaign can still change who is in the test partway through, or interact with the treatment. Those are different problems.

**2. Ignoring segments.**

> EXAMPLE: Overall watch time rises 3%. Broken down, new users fall 5% and returning users rise 4%.

Each segment's change counts in proportion to its share of total watch time. Say new users hold one ninth of it, about 11%. Then (1/9) x (-5%) + (8/9) x (+4%) = +3.0%. The harm to new users is real, and the overall number hides it. The overall number would read zero only when new users held 4/9 of the watch time, about 44%.

<figure class="viz" id="viz-A7-10-2-segments">
<div class="ctl"><label for="a7102s">New users' share of watch time</label><input type="range" id="a7102s" min="0" max="60" step="1" value="11"><output id="a7102o"></output></div>
<svg viewBox="0 0 680 222" role="img" aria-label="The change in watch time for new users, returning users and overall, where the overall change is the share-weighted average of the two segments"></svg>
<figcaption>New users lose 5% and returning users gain 4% at every setting. The overall bar is their average, weighted by each segment's share of watch time. At 11% the overall reads +3.0%, and the harm stays hidden until new users hold about 44%.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-10-2-segments'),svg=f.querySelector('svg'),r=f.querySelector('#a7102s'),o=f.querySelector('#a7102o');
const Z=420,SC=30,rows=[['new users',-5],['returning users',4]];
const draw=()=>{const w=+r.value/100,ov=w*-5+(1-w)*4;o.textContent=Math.round(w*100)+'%';
let g=`<text x="8" y="20" font-size="14" fill="var(--ink)">Overall = ${w.toFixed(2)} x (-5%) + ${(1-w).toFixed(2)} x (+4%) = ${ov>=0?'+':''}${ov.toFixed(1)}%</text>`;
g+=`<text x="8" y="42" font-size="14" fill="${ov>0?'var(--c3)':'var(--c2)'}">${ov>0?'The overall number shows a gain and hides the harm to new users.':'The harm now shows in the overall number.'}</text>`;
g+=`<line x1="${Z-5*SC}" y1="186" x2="${Z+5*SC}" y2="186" stroke="var(--mute)"/>`;
[-5,-4,-3,-2,-1,0,1,2,3,4,5].forEach(t=>{const x=Z+t*SC;g+=`<line x1="${x}" y1="186" x2="${x}" y2="192" stroke="var(--mute)"/>`+(t%2===0?`<text x="${x}" y="208" text-anchor="middle" font-size="13" fill="var(--mute)">${t>0?'+':''}${t}%</text>`:'')});
const bar=(y,v,lab,col,op)=>{const x=v<0?Z+v*SC:Z,wd=Math.max(1,Math.abs(v)*SC);return `<text x="8" y="${y+15}" font-size="13" fill="var(--ink)">${lab}</text><rect x="${x.toFixed(1)}" y="${y}" width="${wd.toFixed(1)}" height="22" fill="${col}" fill-opacity="${op}"/><text x="${(v<0?Z+v*SC-6:Z+Math.abs(v)*SC+6).toFixed(1)}" y="${y+15}" font-size="13" fill="var(--ink)" text-anchor="${v<0?'end':'start'}">${v>=0?'+':''}${v.toFixed(1)}%</text>`};
g+=bar(66,-5,'new users, '+Math.round(w*100)+'% of watch time','var(--c1)',0.45);
g+=bar(106,4,'returning users, '+Math.round((1-w)*100)+'%','var(--c1)',0.45);
g+=bar(152,ov,'overall','var(--c2)',0.7);
g+=`<line x1="${Z}" y1="58" x2="${Z}" y2="186" stroke="var(--mute)" stroke-width="2"/>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The fix.** Pre-specify the segment analysis: new and returning users, geography, device. Investigate when a critical segment is harmed. Do not ship when the harm outweighs the gain, and a harm above 2% in a critical segment blocks the ship (See A7.10.1). Segments are chosen before the test, because each one adds comparisons. 10 metrics across 5 segments is 50 comparisons, and some of them will look significant by luck (See B2.4.2).

**3. Bad training data.**

> EXAMPLE: A bug writes some click labels wrongly, or records watch time 10% off.

1. The trainer fits the model on the broken labels, so the model learns the bug.
2. The offline test scores the model against labels from the same broken log. The model and the test agree, so the offline numbers look good.
3. Online, the model meets real users, whose behaviour does not follow the bug. The online result drops.

**The fix.** Validate the data before training. Spot-check labels by hand. Online, check that the old model still works as before.

**The general rule.** The checks of A7.9 ask whether the arms are comparable. These three ask whether the comparison answers the right question. Was the model the only difference between the arms? Did every segment gain? Was the model trained on true labels?

**What goes wrong.** Each pitfall ships a wrong decision. A split by time can ship a model whose whole gain was a holiday. An overall +3% can ship a change that drives new users away. Bad labels give a model that looks good offline and fails online.

#### Check yourself

1. Walk through why a holiday in week 2 confounds a comparison of the old model in week 1 with the new model in week 2. Why does it cancel in a user-randomized test?
2. An online store runs its new search ranker in Germany and keeps the old one in France for two weeks. German sales rise 6% more than French sales. What else could explain the 6%, and how should the test be run?
3. Overall +3%: new users -5%, returning users +4%. Next year new users hold 30% of watch time. With the same segment effects, what would the overall change be?

<details><summary>Answers</summary>

1. Between the two weeks, both the model and the calendar changed. Week 2 includes the holiday's +5%, so a model with no effect reads +5%. In a user-randomized test both arms run in the same weeks, so both get the holiday's +5%. The difference between the arms holds the model's effect alone.
2. Anything that differed between Germany and France in those weeks: a German holiday, a local sale, a product in demand in one country. The split is by place, so each of these is a confounder. Randomize shoppers by user ID across both countries, and run both arms at the same time.
3. 0.3 x (-5%) + 0.7 x (+4%) = -1.5% + 2.8% = +1.3%. The same segment effects now give a smaller overall gain, because the harmed segment is larger. At about 44% of watch time the overall change would be zero.

</details>

*Source: core A7.10 (Pitfalls 3-5: confounding, data quality, ignoring segments; Pitfall 2: Ignoring Segments; Decision Framework); core B2.4 (Pitfall 2: Multiple comparisons); review R02 #21.*

### A7.10.3 Long-term effects: holdbacks, surrogates, novelty and cohorts

**The question.** A two-week test measures two weeks. Some effects build over months. How are they measured, and what does each method cost?

Four methods exist: a long-running holdback, a surrogate metric, a novelty decay curve and cohort analysis. Only the holdback measures a long-term effect directly, and it costs the most. A test without a long-term read can report "no harm within two weeks", and only that.

> EXAMPLE: Three effects that build over months:
>
> - Feed narrowing. Each retrain learns from the model's own picks, so the feed narrows across retrains while offline AUC rises (See A2.4.2).
> - A repetitive feed lowers retention, and retention moves over weeks, not days.
> - Users learn a new behaviour slowly.
>
> So a launch can pass its A/B test and still lower retention six months later. Novelty decay is the same problem at a short horizon (See A7.8.4).

**The four methods.**

| Method | What it measures | What it costs | How it fails |
|---|---|---|---|
| Long-running holdback: a small share of users (illustrative: 1-5%) stays on the old system for months after launch | the cumulative effect of one launch, or of all launches in a quarter, on retention and watch time | those users get the older system for months; the old model, features and index must keep running and stay compatible; the small arm gives wide intervals | the holdback shares creators and the item pool with launched users, so it is partly treated and the difference understates the effect (See A7.9.4) |
| Surrogate metric: a short-term metric used in place of a long-term outcome, such as 2-week watch time or D7 retention in place of 6-month retention | the long-term effect, predicted from a metric the test can read | past experiments or holdbacks where both metrics were measured, to check that a change in the surrogate predicts the change in the outcome | a surrogate validated on one kind of change can fail on another: CTR tracks retention for relevance changes and moves the other way for clickbait (See A1.3.2) |
| Novelty decay curve: the effect by day since each user's first exposure | whether the effect is still changing when the test ends | the test must run until the curve is flat; here novelty decays by about day 5 | a test read before the curve is flat reports the novelty response |
| Cohort analysis: the effect per entry cohort, and for new users separately | new users never saw the old system, so they have no novelty response and show the steady effect early | new users are a small segment and behave differently, so their effect may not transfer | pooling cohorts averages users at different exposure ages, so a decaying effect looks stable |

**The holdback, step by step.**

1. At launch, the assignment service keeps 1% of users on the old system: the old model, its features and its index.
2. The other 99% get the launch, and every later launch in the quarter.
3. The serving team keeps the old model, features and index running for months, compatible with today's system.
4. Each month, the analyst compares the holdback with everyone else. The difference is the cumulative effect of the launches.

**How precise a holdback is (illustrative).** A 1% holdback at 10M DAU holds about 100,000 daily users. The launched group is 99 times larger, so the holdback alone sets the standard error: about sigma / sqrt(n_holdback). Watch time has sigma 500 s on a mean of 195 s. So 100,000 users detect about a 2.3% change, at 80% power and alpha 0.05. A 50/50 test detects 0.45% (See B2.2.2).

<figure class="viz" id="viz-A7-10-3-holdback">
<div class="ctl"><label for="a7103s">Holdback share</label><input type="range" id="a7103s" min="0" max="4" step="1" value="0"><output id="a7103o"></output></div>
<svg viewBox="0 0 680 204" role="img" aria-label="The smallest watch-time change a holdback of the chosen size detects in one day of users, next to a 50/50 test"></svg>
<figcaption>The smallest change a holdback detects in one day of 10M users, at 80% power and alpha 0.05. Computed with watch-time sigma 500 s on a 195 s mean, and D7 retention at 65%. A larger holdback narrows the gap to the 50/50 test, and costs more users on the old system.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-10-3-holdback'),svg=f.querySelector('svg'),r=f.querySelector('#a7103s'),o=f.querySelector('#a7103o');
const P=[0.01,0.02,0.05,0.10,0.50],N=1e7,K=2.8,sw=500,mw=195,sr=Math.sqrt(0.65*0.35),X0=170,SC=190;
const fmt=v=>Math.round(v).toLocaleString('en-US');
const draw=()=>{const p=P[+r.value],nh=p*N,nl=(1-p)*N,q=Math.sqrt(1/nh+1/nl),mde=K*sw*q/mw*100,ret=K*sr*q*100,ref=K*sw*Math.sqrt(2/(N/2))/mw*100;
o.textContent=Math.round(p*100)+'%';
let g=`<text x="8" y="20" font-size="14" fill="var(--ink)">Holdback ${Math.round(p*100)}%: ${fmt(nh)} daily users on the old system, ${fmt(nl)} launched.</text>`;
g+=`<text x="8" y="42" font-size="14" fill="var(--ink)">Detectable change: watch time ${mde.toFixed(2)}%, D7 retention ${ret.toFixed(2)} pp (${(ret/65*100).toFixed(2)}% of 65%).</text>`;
g+=`<text x="8" y="80" font-size="13" fill="var(--ink)">users</text><rect x="${X0}" y="66" width="${(p*480).toFixed(1)}" height="20" fill="var(--c2)" fill-opacity="0.7"/><rect x="${(X0+p*480).toFixed(1)}" y="66" width="${((1-p)*480).toFixed(1)}" height="20" fill="var(--c1)" fill-opacity="0.3"/><text x="${X0+480}" y="60" font-size="13" fill="var(--ink)" text-anchor="end">launched ${Math.round((1-p)*100)}%</text><text x="${X0}" y="60" font-size="13" fill="var(--c2)">holdback ${Math.round(p*100)}%</text>`;
const bar=(y,v,lab,col)=>`<text x="8" y="${y+14}" font-size="13" fill="var(--ink)">${lab}</text><rect x="${X0}" y="${y}" width="${(v*SC).toFixed(1)}" height="20" fill="${col}" fill-opacity="0.6"/><text x="${(X0+v*SC+8).toFixed(1)}" y="${y+14}" font-size="13" fill="var(--ink)">${v.toFixed(2)}%</text>`;
g+=bar(110,mde,'holdback vs launched','var(--c2)');
g+=bar(146,ref,'50/50 test','var(--mute)');
g+=`<text x="8" y="196" font-size="13" fill="var(--mute)">Bars: the smallest watch-time change detectable in one day of users.</text>`;
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

A smaller long-term effect needs one of three things. The holdback can be larger. The analysis can average each user over more days. Or the outcome can have a smaller relative spread. D7 retention at 65% has a standard deviation of 0.48, which is 0.73 of its mean. Watch time's 500 s is 2.56 times its 195 s mean. So the same holdback detects a relative change about 3.5 times smaller in retention than in watch time.

**A holdback does not measure the feedback loop by default.** The holdback's old model is retrained too. Say it retrains on logs from all users. Then its training data comes mostly from the launched system's choices, and the launched system's feedback loop reaches the holdback too. To measure feed narrowing, the holdback's model must train only on the holdback's own logs. That is a second training pipeline.

**Cohorts, worked (illustrative).** Existing users first meet the change on different days, because they open the app on different days. Say each user's effect is +6% on the first day of exposure, +4% on the second, and +2% from the third day on. So +2% is the steady effect. Say the users in the test on any day are one third on their first day, one third on their second, and one third later. The pooled effect is then (6 + 4 + 2) / 3 = +4% every day. It looks stable, and it is double the steady effect. Read per cohort, each cohort falls from +6% to +2%. New users read on their own show no novelty response, because they never saw the old system.

**The rule.** Run a holdback for launches whose effect builds over time: diversity, exploration, feed composition. For other launches, read surrogates that past holdbacks have validated. A test with no long-term read can report "no harm within two weeks", and only that.

**What goes wrong.** The largest error is reading a two-week test as a verdict on the long term. Feed narrowing can pass a two-week test and lower retention months later. Each method also has its own failure, in the table above. A holdback is partly treated through the shared item pool. A surrogate fails on a new kind of change. A curve read too early reports novelty. Pooled cohorts make a decaying effect look stable.

> PITFALL: Using a surrogate outside the kind of change it was validated on. CTR tracks retention for relevance changes, and it moves the other way for clickbait. A change that raises clicks with more striking thumbnails is the clickbait kind. So its CTR gain says nothing about retention.

#### Check yourself

1. Walk through why a 1% holdback at 10M DAU detects about 2.3% in watch time, against 0.45% for a 50/50 test. Name three ways to see a smaller long-term effect.
2. A news app launches a change that adds more topics to each feed. The team wants to know whether 6-month retention improves. Which method fits? What must the holdback's model train on, to capture the feedback loop?
3. Each user's effect is +6%, then +4%, then +2%. A dashboard pools all users with a steady mix of exposure ages, and shows +4% every day for two weeks. Is the effect stable? Which view shows the truth?

<details><summary>Answers</summary>

1. 1% of 10M is 100,000 users a day. The launched group is 99 times larger, so the holdback sets the standard error: about 500 / sqrt(100,000) = 1.58 s. At 80% power and alpha 0.05 the detectable change is 2.8 x 1.58 = 4.4 s, about 2.3% of 195 s. A 50/50 test has 5M users per arm, so it detects 0.45%. Three things help to see a smaller effect. Use a larger holdback, or average each user over more days. Or pick an outcome with a smaller relative spread, such as D7 retention.
2. A long-running holdback, because a change in feed composition builds its effect over time. Keep a small share of users, such as 1-5%, on the old feed for months. The holdback's model must train only on the holdback's own logs. If it trains on all users' logs, its data comes mostly from the launched feed, so the holdback does not show the feedback loop.
3. No. The pooled view averages users at different exposure ages: (6 + 4 + 2) / 3 = 4%. Each user's effect falls to +2%. The per-cohort view, the effect by day since first exposure, shows the fall. New users read on their own show the steady effect early.

</details>

*Source: core A7.10 (Measuring Long-Term Effects; Post-Experiment Analysis); core A7.8 (Experiment Phases); core B2.2 (Sample size and duration); core A2.4 (The Feedback Loop Trap); core A1.2 (Business Objectives and Metrics); review R02 #48.*

#### What to remember

- Read in order: validity, primary, guardrails, business, segments, then week 1 against week 2.
- Ship when the primary improves at p < 0.05 and nothing else breaks its rule. Guardrails keep their pre-set rules, business metrics do not drop significantly, and no critical segment loses more than 2%.
- The DCNv2 test ships. Watch time rose 2.5% (p < 0.01), and CTR fell 2.4%, inside its 3% limit. DAU and D7 did not change significantly, revenue rose 2.4%, and new users lost 1.5%.
- A significant guardrail drop blocks the ship even with revenue up: watch time +3% with DAU -0.4% is not a ship yet.
- An effect in week 1 that fades in week 2 is novelty, not low power. At 10M DAU a 1-2% effect is detectable on day 1.
- Confounding comes from splitting by time or by place. Randomize by user and run both arms together; a campaign during the test then cancels. An overall +3% can hide new users at -5%.
- A two-week test measures two weeks. A 1% holdback at 10M DAU detects about 2.3% in watch time, against 0.45% for a 50/50 test. A surrogate validated on one kind of change can fail on another.

## A7.11 Offline up, online flat: the full checklist

Modules A7.1 to A7.10 built the pieces of evaluation one at a time. This module puts them together for a common failure: a model wins offline, and the A/B test shows no gain. It comes last, because the checklist needs every earlier piece. These are the gaps of A7.1, the missing labels of A7.2, the metrics of A7.3 to A7.7, and the A/B test of A7.8 to A7.10. Topic A7.11.1 explains why a better offline number can come from a worse model. Topic A7.11.2 lists every reason with its detector and its fix. It also works one case in which a watch-time model hits five reasons at once. Topic A7.11.3 covers two more groups of reasons, outside the model, that can erase a real gain or hide it from the A/B test.

### A7.11.1 Offline-online correlation

**The question.** Why can a better offline number come from a worse model? And how should that error be stated, so that it points at the right fix?

The offline metric rewards agreement with the old model, because the old model chose which videos got labels. The A/B test does not compare against a log, so agreement with the old model gives no advantage online. So offline gains predict online gains only weakly. This is the weak offline-online correlation.

> EXAMPLE: A catalog of six videos, V1 to V6, and one user. The old model showed this user V1, V2 and V3, and the user clicked V1. V4, V5 and V6 were never shown. The user would also have enjoyed V4, V5 and V6, so the truly good videos are V1, V4, V5 and V6. Three new models each pick a top 3.
>
> | Model | Top 3 | Truly good in the top 3 | Offline Precision@3 | Online Precision@3 |
> |---|---|---|---|---|
> | X | V1, V4, V5 | 3 | 1/3 | 3/3 |
> | Y, a copy of the old model | V1, V2, V3 | 1 | 1/3 | 1/3 |
> | Z | V4, V5, V6 | 3 | 0/3 | 3/3 |
>
> Precision@3 is the share of the top 3 that the user engages with. Offline, only a click recorded in the log counts. Online, the user is shown each model's picks and clicks the good ones.

**How the offline score is computed.**

1. The old model chose V1, V2 and V3, so the log has rows only for them: V1 clicked, V2 and V3 not.
2. The offline evaluator scores each model's top 3 against the log. A video with no row counts as a miss, because no click was recorded for it.
3. So X gets credit only for V1, and its V4 and V5 count as misses. Y gets credit for V1. Z gets no credit at all.
4. Offline, X and Y tie at 1/3, and Z is last at 0.
5. In the A/B test, each model's picks are shown to the user, who clicks the good ones. X and Z score 3/3, and Y scores 1/3.

The offline order puts X and Y first. The online order puts X and Z first. Y matches X offline only because it copies the old model.

<figure class="viz" id="viz-A7-11-1-copy">
<svg viewBox="0 0 680 214" role="img" aria-label="Offline and online Precision at 3 for three models: X scores one third offline and three thirds online, Y one third and one third, Z zero and three thirds">
<rect x="380" y="8" width="14" height="12" fill="var(--c1)" fill-opacity="0.5"/><text x="400" y="19" font-size="13" fill="var(--ink)">offline, against the log</text>
<rect x="380" y="28" width="14" height="12" fill="var(--c2)" fill-opacity="0.7"/><text x="400" y="39" font-size="13" fill="var(--ink)">online, in the A/B test</text>
<g stroke="var(--line)"><line x1="80" y1="170" x2="660" y2="170"/><line x1="80" y1="130" x2="660" y2="130"/><line x1="80" y1="90" x2="660" y2="90"/><line x1="80" y1="50" x2="660" y2="50"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="end"><text x="72" y="174">0</text><text x="72" y="134">1/3</text><text x="72" y="94">2/3</text><text x="72" y="54">3/3</text></g>
<g fill="var(--c1)" fill-opacity="0.5"><rect x="125" y="130" width="50" height="40"/><rect x="315" y="130" width="50" height="40"/><rect x="505" y="168" width="50" height="2"/></g>
<g fill="var(--c2)" fill-opacity="0.7"><rect x="185" y="50" width="50" height="120"/><rect x="375" y="130" width="50" height="40"/><rect x="565" y="50" width="50" height="120"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="150" y="124">1/3</text><text x="210" y="44">3/3</text><text x="340" y="124">1/3</text><text x="400" y="124">1/3</text><text x="530" y="162">0</text><text x="590" y="44">3/3</text></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="180" y="190">X: V1, V4, V5</text><text x="370" y="190">Y: V1, V2, V3</text><text x="560" y="190">Z: V4, V5, V6</text></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="180" y="207">two new good picks</text><text x="370" y="207">copies the old model</text><text x="560" y="207">three new good picks</text></g>
</svg>
<figcaption>Precision@3 for the three models of the example. Offline, X ties with Y, the copy of the old model, and Z scores zero. Online, X and Z score 3/3 and Y scores 1/3.</figcaption>
</figure>

**State the bias with its direction.** Two sentences describe the same gap, and they point at different fixes.

- "Offline metrics are noisy." Noise shrinks with more data, so this sentence suggests more data. But a billion more rows from the same old model still hold no row for V4, V5 or V6.
- "Offline metrics are biased toward the model that produced the log, because the labels come from what that model chose to show." This sentence names which model gains: the one that agrees with the log. It also says why more data will not help.

**The same gap at full scale.** Illustratively, Model A scores nDCG 0.75 offline and loses 2% CTR online. Model B scores 0.68 and gains 3% (See A7.2.2). nDCG@10 scores a ranked list, with more credit for hits near the top. In another case, a model reaches a test AUC of 0.82, and its online metrics stay flat or fall. AUC is the chance that the model scores a random clicked video above a random unclicked one. Four reasons are common for such a gap:

- The data distribution changed, because user behaviour drifted (See A2.5).
- The ranking change altered user behaviour, through the feedback loop (See A2.4.2).
- The offline metric misses some effects altogether.
- A canary release checks for bugs only. It sends 1% of traffic to the new model for an hour and watches crashes, errors and latency (See A8.4.3). It does not measure whether the model is better.

So the A/B test decides. Offline evaluation answers "is this model obviously broken?". Only the A/B test answers "is this model better?".

**What goes wrong.** A team that ships the best offline number can ship Y, the model that copies the old one. In the illustrative case of A7.2.2, that kind of model lost 2% CTR online. The same team can reject Z, the model with the most new good picks, because it scored 0 offline.

> WEAK: These two are easy to confuse: a significant offline difference and a real gain. Say two models are scored on 100,000 users, and Model B's mean nDCG@10 is 0.004 higher. With a per-user spread of 0.3, the 95% half-width of the difference is 1.96 x 0.3 x sqrt(2 / 100,000) = 0.0026. So 0.004 is significant. But significance rules out only random noise, and noise was never the offline risk. The risk is the bias toward the old model, and no confidence interval measures a bias. So the significant 0.004 is no argument to ship B. Only the A/B test answers that.

**Same pattern elsewhere.** A spam filter has run for three years. Messages above a threshold go to a spam folder, which users almost never open. So blocked messages have no user labels. A new filter that lets some of them through has no evidence for them, and the offline test scores it as wrong. The offline score is biased toward the old filter. In general, when an earlier decision chose what got labels, an offline score measures agreement with that decision.

#### Check yourself

1. Walk through the six-video case. Why do X and Y tie offline, and why does Z score 0?
2. A company tests a new resume screener on five years of hiring records. Job performance is recorded only for the people the old process hired. Which way is the offline score biased? Do ten more years of records fix it?
3. A colleague writes in a review: "offline metrics are noisy, so let's double the eval set." Rewrite the sentence so that it names the direction of the error. What follows from the new sentence?

<details><summary>Answers</summary>

1. The log holds rows only for V1, V2 and V3, with a click on V1. X picks V1, V4 and V5. V4 and V5 have no row, so they count as misses, and X scores 1/3. Y picks V1, V2 and V3, which are all in the log, and only V1 was clicked, so Y also scores 1/3. Z picks V4, V5 and V6, none of which has a row, so Z scores 0. Online, X and Z score 3/3, and Y scores 1/3.
2. The score is biased toward the old hiring process. People it rejected have no performance record. So a screener that picks some of them gets no credit for those picks, however good they are. Ten more years of records come from the same process, so they still hold nothing on the rejected people. The bias stays.
3. "Offline metrics are biased toward the model that wrote the log, because the labels come from what that model chose to show." It follows that doubling the eval set does not help, because the new rows come from the same old model. An A/B test settles the question. IPW and exploration traffic narrow the bias offline (See A7.2.3).

</details>

*Source: core A7.11 (Offline-Online Correlation); core A7.2 (Why Offline Numbers Do Not Transfer: The Missing-Label Problem); core A7.1 (Why A/B Testing (Offline != Online); Why Offline Evaluation Exists, and Its Limit); core A8.4 (Model Deployment: the canary); qa Q104, Q105, Q125; review R02 #22, R02 #23; weakness 06 (offline significance is cheap, and it addresses the wrong risk).*

### A7.11.2 Putting it together: the checklist and a worked case


**The question.** A model improves offline, and the A/B test shows no gain or a loss. What are all the possible reasons, and how do you find and fix each one?

**Core idea:** the reasons fall into three groups, by where the gap starts.

| Reason | Group | Detect | Fix |
|---|---|---|---|
| Missing labels | A | popularity baseline, catalog coverage | offline as a filter; IPW; exploration |
| Position ignored | A | (no separate detector) | IPW, or position as a training feature |
| Label is not the goal | A | A/B guardrails | ship only if guardrails hold |
| Feedback loop | B | coverage falling across retrains | exploration, coverage, retention guardrail |
| Concept drift | B | recent accuracy drops, inputs stable | retrain more often |
| Feature drift | B | feature histograms (PSI) | retrain on recent data |
| Base-rate drift | B | actual rate vs mean predicted rate | recalibrate |
| Label delay | B | (delay known in advance) | wait for complete labels; clicks online |
| Feature leakage | C | offline far above production | temporal split, point-in-time features |
| Sample vs population | C | metrics by segment | report and fix by segment |
| Training-serving skew | C | compare logged serving features with training | fix the pipeline, not retrain |

**Which reasons are training-serving consistency problems**

- **Why sort them:** the fix depends on it. A consistency problem is a bug: you find it by comparing logged serving values with training values, and you fix the pipeline. The other reasons happen even with a perfect pipeline.
- **The common mistake:** calling every offline/online gap "training-serving skew". Only skew and leakage really are consistency problems.

| Reason | Consistency problem? | Why |
|---|---|---|
| Training-serving skew | yes | this is the definition: the same feature, two pipelines. The offline test uses the training pipeline, so it can't see the mismatch (See A2.6.3) |
| Feature leakage | yes, closely related | training rows hold values that serving can never have, because they come from the future. Skew is two pipelines; leakage is one pipeline reading the wrong time. Both are fixed the same way: build each feature only from data that existed at the row's time |
| Sample vs population | partly | the features are computed correctly and the same way. But training covers different users than serving. The mismatch is in which rows, not in how values are computed, so a pipeline fix doesn't help. Report and fix by segment |
| Missing labels, position ignored, label is not the goal | no | training and serving data match. The problem is in what the offline test counts (See A7.2.2) |
| Feedback loop, concept drift, feature drift, base-rate drift, label delay | no | training and serving matched on the day the model shipped. Then the world moved. Fix it by monitoring and retraining (See A2.4.2) |

Skew is a bug you find by comparing logged feature values. The other reasons need an A/B test, exploration traffic, drift monitoring or retraining.

**Worked case: one watch-time model hits five reasons at once.** Watch time is a proxy for satisfaction, which shows up later as retention and repeat views. Each gap below widens the distance between the proxy and real satisfaction.

> EXAMPLE: A watch-time model is trained on August logs and tested on a held-out part of August. Its offline numbers are excellent. In September it is deployed.
>
> | Gap | In the offline data | In production | Why it hurts |
> |---|---|---|---|
> | 1. Label delay | every watch time is already in the log | watch time is known 5-30 minutes later | the user has left before the label exists, so the model optimizes a 30-second proxy, not retention and repeat views |
> | 2. User behaviour drift | August preferences | September users | tastes shift with the seasons, such as short videos in summer and long binges in winter |
> | 3. Feature drift | the old mix of creators | new creators with different features | creator age, verification rates and upload cadence change, so the learned value ranges no longer fit |
> | 4. Feature leakage | a "trending score" computed from future clicks | the feature does not exist yet | offline the feature contains the answer; online it is missing, and accuracy collapses |
> | 5. Sample vs population | mostly urban users aged 20-30 | also rural users aged 50+ | the score describes the users who dominate the logs, not everyone served |

**What goes wrong.** Every gap gives the same symptom: good offline, worse online. Leakage can be large: in the random-split example of A2.6, AUC is 0.92 offline and 0.65 in production (See A2.6.3). Drift is slower: online metrics fall over weeks, and the fall is often blamed on seasonality (See A2.5).

#### Check yourself

1. A new model gains offline and loses online. Feature histograms match the training window, and logged serving features match the training values. Which group of reasons is left, and what do you check next?
2. A team sees online accuracy fall after launch and plans to retrain. For which two reasons in the list does retraining not help?

<details><summary>Answers</summary>

1. Group C's skew is ruled out, and so is feature drift. Group A is left, plus concept drift, the feedback loop and label delay. Next, check the A/B guardrails for "label is not the goal", compare against a popularity baseline and catalog coverage for missing labels, and check accuracy on recent labeled data for concept drift.
2. Training-serving skew: the new model learns from the same mismatched values, so fix the pipeline. Feature leakage: the leaked feature is still in the training data, so recompute it point-in-time.

</details>

*Source: core A7.11 (Why Offline Gains Fail Online: The Full List; Why Watch-Time Models Fail Online Specifically); core A2.1 (Feedback Delay); core A2.4 (Position Bias); core A2.5 (Concept Drift); core A2.6 (Random Split); core A7.11 (Missing-Label Problem; Compare Against a Popularity Baseline; Temporal Evaluation; Core Metrics: report recall by segment); core A5.5 (Treatment C; Why DAU and retention are guardrails); core A4.8 (New Videos); core A2.5 (Drift: Kinds and Detection; Continuous Improvement Cycle); qa Q9; review R01 #1, R01 #11, R02 #30.*

### A7.11.3 Two more reasons offline gains vanish online

**The question.** The new model really is better. What outside the model can still erase its gain, or hide the gain from the A/B test?

Two more groups of reasons start outside the model. In group D, the rest of the system removes the gain before users see it. In group E, the A/B test cannot see a gain that users do get. In both groups the model is better, and the launch shows no lift. A team that judges the change only by the final A/B number rejects a real gain, and the cause stays in place.

The three groups of A7.11.2 start in the offline test, in the world after shipping, or in the training data. Groups D and E come after the model: in the serving path, and in the measurement.

> EXAMPLE: An illustrative case of dilution. A change improves recommendations for one segment that makes up 5% of traffic. It lifts that segment's watch time by 4%, and the segment's watch time is about average. The test runs 50/50 at 10M DAU.

**How the test misses the gain, and how to find it.**

1. The A/B analysis averages watch time over all users. The 95% of users that the change does not touch add nothing to the difference.
2. So the overall lift is 0.05 x 4% = 0.2%.
3. The minimum detectable effect (MDE) is the smallest true change the test detects with 80% power. After one day at 50/50, the watch-time MDE is 0.45% (See B2.2.2). 0.2% is below it, so the overall test reads flat.
4. Triggered analysis keeps, in each arm, only the users in the segment the change touches. That is 5% of 5M: 250,000 users per arm per day.
5. The MDE grows as the sample shrinks, as 1 / sqrt(n). With 1/20 of the users it becomes 0.45% x sqrt(20), about 2.0%. This assumes the segment has the same spread, sigma 500 s.
6. 4% is above 2.0%, so the triggered analysis detects the gain.

Triggered analysis detects the effect. It does not enlarge it. The overall business impact is still 0.2%.

<figure class="viz" id="viz-A7-11-3-dilution">
<div class="ctl"><label for="a7113s">Share of traffic the change touches</label><input type="range" id="a7113s" min="0" max="6" step="1" value="2"><output id="a7113o"></output></div>
<svg viewBox="0 0 680 232" role="img" aria-label="The overall lift against the whole-test MDE, and the segment lift against the triggered MDE, for the chosen share of traffic touched"></svg>
<figcaption>The touched segment always gains 4%. Top: the whole test sees that gain spread over all users, against an MDE of 0.45%. Bottom: triggered analysis keeps only the touched users, so the lift stays 4% and the MDE grows as 1 / sqrt(share). One day at 50/50, sigma 500 s.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-A7-11-3-dilution'),svg=f.querySelector('svg'),r=f.querySelector('#a7113s'),o=f.querySelector('#a7113o');
const S=[0.01,0.02,0.05,0.10,0.20,0.50,1.00],L=4,M=2.8*500*Math.sqrt(2/5e6)/195*100,X0=170,SC=100;
const fmt=v=>Math.round(v).toLocaleString('en-US');
const draw=()=>{const s=S[+r.value],ov=s*L,mt=M/Math.sqrt(s);o.textContent=Math.round(s*100)+'%';
let g=`<text x="8" y="20" font-size="14" fill="var(--ink)">Overall lift = ${Math.round(s*100)}% of traffic x 4% = ${ov.toFixed(2)}%.</text><text x="8" y="40" font-size="14" fill="var(--ink)">Triggered sample: ${fmt(s*5e6)} users per arm per day.</text>`;
g+=`<line x1="${X0}" y1="200" x2="${X0+5*SC}" y2="200" stroke="var(--mute)"/>`;
[0,1,2,3,4,5].forEach(t=>{const x=X0+t*SC;g+=`<line x1="${x}" y1="200" x2="${x}" y2="206" stroke="var(--mute)"/><text x="${x}" y="222" text-anchor="middle" font-size="13" fill="var(--mute)">${t}%</text>`});
const row=(y,lift,mde,lab1,lab2)=>{const ok=lift>=mde,xm=X0+Math.min(mde,5)*SC;
return `<text x="8" y="${y+14}" font-size="13" fill="var(--ink)">${lab1}</text><text x="8" y="${y+30}" font-size="13" fill="var(--mute)">${lab2}</text><rect x="${X0}" y="${y}" width="${Math.max(1,lift*SC).toFixed(1)}" height="20" fill="var(--c2)" fill-opacity="0.65"/><line x1="${xm.toFixed(1)}" y1="${y-8}" x2="${xm.toFixed(1)}" y2="${y+28}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 3"/><text x="${(xm>560?xm-6:xm+6).toFixed(1)}" y="${y-2}" font-size="13" fill="var(--ink)" text-anchor="${xm>560?'end':'start'}">MDE ${mde.toFixed(2)}%</text><text x="${X0}" y="${y+44}" font-size="13" fill="${ok?'var(--c4)':'var(--c3)'}">${lift.toFixed(2)}% ${ok?'is above':'is below'} the MDE: ${ok?'detected':'reads flat'}</text>`};
g+=row(76,ov,M,'whole test','all users');
g+=row(144,L,mt,'triggered','touched users only');
svg.innerHTML=g};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**Group D: the rest of the system absorbs the gain.** A later stage, or the serving path, removes the improvement before the user sees it.

| Reason | What happens | How to detect it |
|---|---|---|
| A downstream stage trained on old inputs | a new retrieval source adds candidates unlike the ranker's training data; the ranker scores them low, so few reach the top 10 | per source, the share of its candidates that reach the served slate, before and after; then retrain the ranker on logs that include the new candidates |
| Business rules and re-ranking | a filter (moderation, already watched, creator caps) or MMR removes the items the new model added (See A6.6.2) | per arm, count the new model's items that each filter and the re-ranking drop |
| Added latency | the new model is slower, so more requests pass the timeout and get the fallback list, from a cache or popularity (See A8.2.4) | the fallback rate and p99 latency per arm; the metric on requests that did not time out |

MMR is the re-ranking step that trades relevance against diversity (See A6.3.1). p99 latency is the time that 99% of requests stay under.

**Group E: the A/B test cannot see the gain.**

| Reason | What happens | How to detect it |
|---|---|---|
| Underpowered | the effect is below the test's MDE | compute the MDE before the test; a flat result whose confidence interval still contains the expected effect means "not measured"; it does not mean "no effect" |
| Dilution | the change touches one segment, and the metric averages over all users | the exposure share per arm; triggered analysis |
| Novelty or primacy | users react to the change being new: novelty inflates the effect, and primacy, habit with the old behaviour, depresses it; a short test measures the reaction (See A7.8.4) | the effect by day since first exposure; week 1 against week 2 |
| The metric misses the changed page | the change is on a related-items page, and the primary metric is home-feed CTR | map each change to the page it touches before choosing the primary metric |

**Underpowered, worked (illustrative).** One day at 50/50 has a watch-time MDE of 0.45%. So the standard error of the difference is 0.45% / 2.8 = 0.16%. The 95% confidence interval is then the result +/- 0.32% (See B2.1.1). Say a change is expected to add 0.3%, and one day reads +0.1%. The interval runs from -0.22% to +0.42%. It contains 0, and it also contains +0.3%. So the test did not measure the effect. It did not show that the effect is absent.

**The rule.** Before rejecting a better model that shows no lift, check groups D and E. For group D, follow the new model's items down the funnel: through the ranker, the filters, re-ranking and the timeout. For group E, check the MDE, the exposure share, the effect by day since exposure, and the page the change touches.

**What goes wrong.** A real gain is rejected, and its cause stays in place. The next model then meets the same ranker, filter, timeout or diluted metric, and it also shows no lift.

> WEAK: These two are easy to confuse: "the test shows no effect" and "the test could not see the effect". The step that separates them is arithmetic: 5% of traffic x 4% = 0.2% overall, below the 0.45% MDE. A conclusion that stops before that number is not yet supported. The same arithmetic hid a 20-point recall gain for new users inside the overall recall number (See A7.3.2).

**Same pattern elsewhere.** Offline recall shows the same dilution. New users are 10% of traffic, and a cold-start fix lifts their recall from 45% to 65%. The overall recall changes by 0.10 x 20 = 2 points, inside the usual week-to-week variation (See A7.3.2). In general, any average over a mixed population scales a segment's change by that segment's share.

#### Check yourself

1. Walk through the dilution case: the overall lift, why the one-day test reads flat, the triggered MDE, and the business impact.
2. A music app changes its "radio" screen, which 10% of listeners use. Their listening time rises 2%. Assume the same traffic and spread as in this system. Does the overall test see the gain in one day? Does a triggered analysis?
3. A team adds a new retrieval source. Its candidates look good offline, and the A/B test shows no lift. What do you measure first? What is the fix, if that turns out to be the cause?

<details><summary>Answers</summary>

1. The overall lift is 0.05 x 4% = 0.2%. The one-day MDE at 50/50 is 0.45%, so 0.2% is below it, and the test reads flat. Triggered analysis keeps the 5% segment in each arm: 250,000 users per arm per day. The MDE scales as 1 / sqrt(n), so it becomes 0.45% x sqrt(20), about 2.0%. 4% is above that, so the gain is detected. The business impact is still 0.2%.
2. Overall: 0.10 x 2% = 0.2%, below the 0.45% MDE, so the overall test reads flat. Triggered: keeping 10% of users gives an MDE of 0.45% x sqrt(10), about 1.4%. 2% is above 1.4%, so a triggered analysis detects the gain.
3. Measure, for each source, the share of its candidates that reach the served slate, before and after the launch. Suppose few of the new source's candidates reach the top 10. Then the ranker scores them low, because it was trained on the old candidates. Retrain the ranker on logs that include the new candidates, and test again.

</details>

*Source: core A7.11 (Two More Reasons Offline Gains Vanish Online); core B2.2 (Sample size and duration; Minimum Detectable Effect (MDE)); core B2.1 (Statistical Concepts: Confidence Interval); core A7.8 (So the reason to run for two weeks is not statistical power); core A8.2; core A7.3 (Core Metrics: Recall@K); qa Q112; review R02 #46; weakness 06 (reasoning stops one step before the deciding number).*

#### What to remember

- Eleven reasons explain an offline gain that fails online, in three groups. A: the offline test measures the wrong thing. B: the world changes after the model ships. C: the training data was not like serving.
- Each reason has its own detector. Examples: a popularity baseline and catalog coverage, A/B guardrails, and coverage across retrains. Others are feature histograms (PSI), the actual rate against the mean predicted rate, and metrics by segment.
- Only training-serving skew and feature leakage are consistency problems. Find them by comparing logged serving features with training values, and fix the pipeline. Retraining does not help.
- The other reasons happen even with a perfect pipeline. They need an A/B test, exploration traffic, drift monitoring or retraining.
- One watch-time model, trained on August logs and deployed in September, can hit five reasons at once. They are label delay, behaviour drift, feature drift, feature leakage and sample vs population.
- Every gap gives the same symptom. Leakage can be large: with a random split, AUC is 0.92 offline and 0.65 in production.
- Offline metrics are biased toward the model that wrote the log, because the labels come from what it chose to show. In the six-video case, a copy of the old model ties the best model offline. More data does not remove a bias.
- Two more groups start outside the model. D: the ranker, filters or timeouts remove the gain. E: the test cannot see it (MDE, dilution, novelty, wrong page). 5% of traffic x 4% = 0.2% overall, below the 0.45% MDE; triggered analysis has an MDE of about 2.0%.
