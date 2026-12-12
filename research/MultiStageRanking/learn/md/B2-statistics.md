# B2 Statistics for experiments

An A/B test compares two groups of users, and the difference between them always contains noise. This section explains how a test tells a real effect from that noise, how many users it needs, and which ways of reading the result produce false wins.

**How this section fits.** A7 designed, checked and read the A/B tests of this system (See A7.8, A7.9, A7.10). It used the statistics there without teaching them in general form. This section collects that statistics in one place. It answers one question: when does a measured difference between two arms show a real effect? Module B2.1 defines p-values and confidence intervals, the two errors a test can make, power, and which test statistic fits which metric. Module B2.2 computes the sample size per arm and the minimum detectable effect (MDE). It also shows why, at 10M daily active users (DAU), the sample size does not set how long a test runs. Module B2.3 uses data from before the experiment to cut the variance, a method called CUPED, because novelty and seasonality fix the duration. Module B2.4 shows how checking the result every day, and reading many metrics, each raise the false positive rate, and how each is corrected. This section does not depend on B1. It is the last section, so no later section depends on it.

## B2.1 Hypothesis test basics

What does a significant result say, and which two errors can a test make? An A/B test splits users at random into arms and compares one metric between the arms. The two arm averages differ a little even when the change does nothing, because each arm holds different users. This module gives the tools that tell a real effect from that noise. B2.1.1 defines the p-value and the confidence interval. B2.1.2 names the two errors a test can make, and defines power: the chance that a test detects a real effect. B2.1.3 shows how the noise is measured for each kind of metric, and so which test to use. The module comes first, because the sample-size rules in B2.2 are built from these three ideas.

**Used by:** the ship rule "p < 0.05" in the blend test and in the A/B decision (See A5.5.4, A7.10.1), and the sample ratio check (See A7.9.3).

### B2.1.1 p-values and confidence intervals

**The question.** A test reports "watch time +0.5%, p = 0.002, 95% CI [0.18%, 0.82%]". What does each number say, and what does it not say? This topic builds both numbers from one experiment in which the change does nothing.

> EXAMPLE: An A/A test. 10M users are split at random into two arms of 5M, and both arms get the same model. Watch time per user averages 195 s. Single users differ a lot: the standard deviation (SD), the usual distance of one user from the average, is 500 s.
>
> The two arm averages still differ a little, because the arms hold different users. Repeat the random split many times, and the difference between the two averages scatters around 0.
>
> | Quantity | Value |
> |---|---|
> | Spread of that difference over many splits, its standard error (SE) | 0.316 s, which is 0.16% of 195 s |
> | Range that holds 95% of no-effect differences: 1.96 SE either side of 0 | -0.32% to +0.32% |
>
> B2.1.3 shows where 0.316 s comes from. For now, one fact is enough: noise alone seldom moves the difference past 0.32%.

Now take two real tests with the same arm sizes. One measures +0.25% watch time, and the other measures +0.5%. The analysis reads each one in five steps.

1. **The analysis assumes that the change does nothing.** This assumption is called the null hypothesis, H0. Under H0, the measured difference comes only from which users ended up in which arm.
2. **The analysis divides the measured difference by its SE,** which is 0.1622% before rounding. 0.5 / 0.1622 = 3.08 SE, and 0.25 / 0.1622 = 1.54 SE. This ratio is called z.
3. **The analysis computes the p-value.** It is the share of no-effect splits that give a difference at least this far from 0, in either direction. 3.08 SE gives p = 0.002. 1.54 SE gives p = 0.12.
4. **The team compares p with alpha = 0.05,** a threshold chosen before the test. 0.002 is below 0.05, so +0.5% is called significant. 0.12 is above 0.05, so +0.25% could be noise.
5. **The analysis builds the 95% confidence interval (CI):** the measured difference plus and minus 1.96 SE, which is 0.32% here. +0.5% gives 0.18% to 0.82%. +0.25% gives -0.07% to 0.57%.

Move the slider. The p-value and the interval change together.

<figure class="viz" id="viz-B2-1-1-pvalue">
<div class="ctl"><label for="B211d">Measured difference</label><input type="range" id="B211d" min="0" max="20" step="1" value="10"><output id="B211o"></output></div>
<svg viewBox="0 0 680 290" role="img" aria-label="The spread of differences that noise alone gives at 5M users per arm, the measured difference, the p-value as a shaded area, and the 95% confidence interval"></svg>
<figcaption>Blue curve: the differences that noise alone gives, at 5M users per arm (SE 0.16%). The magenta area is the p-value. The bar below is the 95% CI around the measured difference; the dashed line marks 0.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B2-1-1-pvalue'),svg=f.querySelector('svg'),r=f.querySelector('#B211d'),o=f.querySelector('#B211o');
const Phi=z=>{const t=1/(1+0.2316419*Math.abs(z)),d=0.3989423*Math.exp(-z*z/2),q=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-q:q};
const se=500*Math.sqrt(2/5e6)/195*100,hw=1.96*se,B=170,H=110;
const X=v=>60+(v+0.8)*290,Y=v=>B-Math.exp(-v*v/(2*se*se))*H;
const fp=p=>p>=0.1?'= '+p.toFixed(2):p>=0.001?'= '+p.toFixed(3):'< 0.001';
const pc=v=>(v<0?'-':'+')+Math.abs(v).toFixed(2)+'%';
const area=(a,b)=>{if(b<=a)return '';let s=`${X(a).toFixed(1)},${B} `;for(let v=a;v<b;v+=0.004)s+=`${X(v).toFixed(1)},${Y(v).toFixed(1)} `;s+=`${X(b).toFixed(1)},${Y(b).toFixed(1)} ${X(b).toFixed(1)},${B}`;return `<polygon points="${s}" fill="var(--c2)" fill-opacity="0.55"/>`};
const draw=()=>{const d=r.value*0.05,z=d/se,p=Math.min(1,2*(1-Phi(z))),lo=d-hw,hi=d+hw,ex=lo>0;o.textContent=pc(d);
let c='';for(let v=-0.8;v<=1.2001;v+=0.01)c+=`${X(v).toFixed(1)},${Y(v).toFixed(1)} `;
const tk=[-0.8,-0.4,0,0.4,0.8,1.2].map(v=>`<line x1="${X(v)}" y1="${B}" x2="${X(v)}" y2="${B+5}" stroke="var(--mute)"/><text x="${X(v)}" y="${B+20}" text-anchor="middle" font-size="13" fill="var(--mute)">${v===0?'0%':pc(v).replace('.00','').replace('0%','%')}</text>`).join('');
svg.innerHTML=`<text x="8" y="22" font-size="15" fill="var(--ink)">Measured ${pc(d)} is ${z.toFixed(2)} SE from 0, so p ${fp(p)}.</text>
${area(-0.8,-d)}${area(d,1.2)}
<polyline points="${c}" fill="none" stroke="var(--c1)" stroke-width="2"/>
<text x="66" y="112" font-size="13" fill="var(--mute)">differences from</text><text x="66" y="128" font-size="13" fill="var(--mute)">noise alone</text>
<line x1="60" y1="${B}" x2="640" y2="${B}" stroke="var(--mute)"/>${tk}
<line x1="${X(0)}" y1="56" x2="${X(0)}" y2="${B}" stroke="var(--ink)" stroke-dasharray="4 4"/><line x1="${X(0)}" y1="200" x2="${X(0)}" y2="232" stroke="var(--ink)" stroke-dasharray="4 4"/>
<circle cx="${X(d)}" cy="${B}" r="6" fill="var(--c2)"/>
<text x="8" y="221" font-size="13" fill="var(--ink)">95% CI</text>
<line x1="${X(lo)}" y1="216" x2="${X(hi)}" y2="216" stroke="var(--c2)" stroke-width="4"/><line x1="${X(lo)}" y1="208" x2="${X(lo)}" y2="224" stroke="var(--c2)" stroke-width="2"/><line x1="${X(hi)}" y1="208" x2="${X(hi)}" y2="224" stroke="var(--c2)" stroke-width="2"/><circle cx="${X(d)}" cy="216" r="5" fill="var(--c2)"/>
<text x="8" y="258" font-size="15" fill="var(--ink)">95% CI: ${pc(lo)} to ${pc(hi)}. It ${ex?'excludes':'includes'} 0, so the result is ${ex?'':'not '}significant at 0.05.</text>
<text x="8" y="281" font-size="13" fill="var(--mute)">Magenta area = p: the share of no-effect tests at least this far from 0, in either direction.</text>`};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The p-value in plain words.** If the change did nothing, how often would noise alone give a difference at least this large? p < 0.05 means less than 5% of the time, 1 time in 20.

**The confidence interval in plain words.** It is a range around the measured difference. It is built by a rule that contains the true effect in 95% of experiments. People read it as "we are 95% confident that the true effect is between 0.18% and 0.82%".

**The two always agree.** Both use the same 1.96 SE. The interval excludes 0 exactly when the measured difference is more than 1.96 SE from 0. That is also the condition for p < 0.05. So "the interval does not include 0" and "significant at 0.05" are one statement.

**The interval says more than p.** "p = 0.002" says only that the effect is probably not 0. The interval also gives its size: between 0.18% and 0.82%, so a small gain. A second example reads "+3.2% watch time, 95% CI [1.8%, 4.6%]". It excludes 0%, so it is significant. Its half-width is 1.4%, much wider than the 0.32% above. The width depends on the users per arm. At SD 500 s, a half-width of 1.4% matches about 258,000 users per arm.

**What goes wrong.** Two misreadings of p are common, and each one leads to a wrong decision.

- **"p = 0.002 means a 0.2% chance that the result is due to chance."** The p-value was computed by assuming that the change does nothing. So it cannot also be the probability that the change does nothing. The A/A test shows the difference. There the change does nothing by construction, and still about 5% of A/A comparisons give p < 0.05 (See A7.9.3).
- **"p = 0.12 means there is no effect."** It means that this test cannot tell the effect from noise. The +0.25% interval, -0.07% to 0.57%, still allows effects up to 0.57%.

> WEAK: These two are easy to confuse: a significant result and a correct result. A p-value measures only random noise. Offline, at 100,000 users, almost any real difference is significant, because the noise there is tiny. The offline risk is the bias from missing labels. It moves both models in the same direction by an unknown amount, and no confidence interval measures bias (See A7.7.2). Online that bias is gone, so the p-value answers the question that remains.

> KEY: The p-value is the share of no-effect tests that would give a difference at least this large. The 95% confidence interval is the measured difference plus and minus 1.96 SE. It excludes 0 exactly when p < 0.05, and it also shows how large the effect is.

**Same pattern elsewhere.** Offline evaluation reads its results with the same kind of interval. A7.7.2 builds it by the bootstrap: the analysis resamples the users with replacement 1,000 times, recomputes the mean each time, and takes the 2.5th and 97.5th percentiles. The arithmetic differs, and the meaning is the same: the range of values that the noise allows. The same reading applies to any comparison of two averages, over people, items or queries.

#### Check yourself

1. A test with 5M users per arm measures +0.4% watch time. Walk through the five steps: z, p, the interval, and the decision.
2. An online store tests a new checkout page. Conversion is up 1.0%, with 95% CI [-0.3%, 2.3%] and p = 0.13. A manager says "so there is a 13% chance that the new page is no better". What does the result show, and what is wrong in the sentence?
3. A new A/A test on the platform gives p = 0.03 for watch time. Is the platform broken?

<details><summary>Answers</summary>

1. The SE of the difference is 0.1622%, so +0.4% is 0.4 / 0.1622 = 2.47 SE. Noise alone gives a difference that far from 0 in about 1.4% of no-effect splits, so p = 0.014. The interval is 0.4% plus and minus 0.32%, which is 0.08% to 0.72%. It excludes 0, and p is below 0.05, so the result is significant. The effect is probably small: between 0.08% and 0.72%.
2. The result is not significant: the interval includes 0, and p = 0.13 is above 0.05. The test cannot tell the new page from the old one, because effects from -0.3% to 2.3% all fit the data. The sentence misreads p. p = 0.13 means: if the page did nothing, noise alone would give a gain this large 13% of the time. It does not give the probability that the page is no better.
3. Not from one comparison. The change does nothing in an A/A test, and still about 5% of comparisons come out below 0.05. The platform check uses many A/A comparisons, and about 95% of them must be non-significant (See A7.9.3).

</details>

*Source: core B2.1 (Statistical Concepts; Choosing the Test Statistic); core A7.7 (Is an Offline Difference Real?); core A7.9 (A/A test); review R02 #21, R02 #23; review R01 #21.*

### B2.1.2 Type I and Type II errors, and power

**The question.** A test ends in one of two decisions: ship or do not ship. Which two mistakes can it make, how often does each one happen, and why are the rates set at 5% and 20%?

> EXAMPLE: Two batches of 100 experiments. Each experiment has 114,500 users per arm and uses alpha = 0.05.
>
> | | Batch 1: the change does nothing | Batch 2: the change truly adds 3% watch time |
> |---|---|---|
> | Significant, so the team ships | about 5 tests: a false win | about 80 tests: a correct ship |
> | Not significant, so the team does not ship | about 95 tests: correct | about 20 tests: a missed win |

The two wrong cells have names.

- **Type I error (false positive):** shipping a change that does not work. Its rate is alpha, set by the significance threshold: 0.05, so 5%.
- **Type II error (false negative):** missing a change that does work. Its rate is beta: 0.20, so 20%.
- **Power = 1 - beta:** the chance that the test detects a real effect of a stated size. Here it is 80%, for a 3% effect.

**How a test produces these rates.** Watch time has SD 500 s. The true effect is 3% of 195 s, which is 5.85 s. Each arm has 114,500 users.

1. **The random split gives each arm its own users,** so the measured difference carries noise. Its SE is 2.09 s at this size (B2.1.3 gives the formula).
2. **The analysis fixes the threshold before the test.** A difference beyond 1.96 SE counts as significant: 1.96 x 2.09 = 4.10 s.
3. **Under no effect, the difference scatters around 0** with spread 2.09 s. It ends up beyond 4.10 s, in either direction, in 5% of tests. That 5% is alpha.
4. **Under the real effect, the difference scatters around 5.85 s** with the same spread. 5.85 s is 2.8 SE from 0, and 0.84 SE above the threshold. So the difference ends up beyond 4.10 s in 80% of tests. That 80% is the power.
5. **The other 20% of real-effect tests end up below 4.10 s.** Those are the missed wins, beta.

The slider changes the users per arm. The blue no-effect area stays at 5%, while the power changes.

<figure class="viz" id="viz-B2-1-2-power">
<div class="ctl"><label for="B212n">Users per arm</label><input type="range" id="B212n" min="0" max="7" step="1" value="4"><output id="B212o"></output></div>
<svg viewBox="0 0 680 300" role="img" aria-label="The spread of the measured difference under no effect and under a true 3 percent effect, with the 1.96 SE threshold, alpha and power, at the chosen users per arm"></svg>
<figcaption>Blue: the measured difference when the change does nothing. Orange: when the change truly adds 3% (5.85 s). Dark blue tails are alpha; dark orange is power; pale orange is the missed wins. Watch alpha stay at 5% while power changes.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B2-1-2-power'),svg=f.querySelector('svg'),r=f.querySelector('#B212n'),o=f.querySelector('#B212o');
const Phi=z=>{const t=1/(1+0.2316419*Math.abs(z)),d=0.3989423*Math.exp(-z*z/2),q=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-q:q};
const ns=[20000,40000,60000,80000,114500,160000,230000,330000],E=0.03*195,B=200,K=430;
const X=s=>50+(s+12)*20,dens=(s,m,se)=>Math.exp(-(s-m)*(s-m)/(2*se*se))/(se*Math.sqrt(2*Math.PI));
const curve=(m,se)=>{let c='';for(let s=-12;s<=18.001;s+=0.05)c+=`${X(s).toFixed(1)},${(B-dens(s,m,se)*K).toFixed(1)} `;return c};
const area=(a,b,m,se,col,op)=>{a=Math.max(a,-12);b=Math.min(b,18);if(b<=a)return '';let c=`${X(a).toFixed(1)},${B} `;for(let s=a;s<b;s+=0.02)c+=`${X(s).toFixed(1)},${(B-dens(s,m,se)*K).toFixed(1)} `;c+=`${X(b).toFixed(1)},${(B-dens(b,m,se)*K).toFixed(1)} ${X(b).toFixed(1)},${B}`;return `<polygon points="${c}" fill="${col}" fill-opacity="${op}"/>`};
const draw=()=>{const n=ns[+r.value],se=500*Math.sqrt(2/n),th=1.96*se,pw=1-Phi(1.96-E/se);o.textContent=n.toLocaleString('en-US');
const tk=[-10,-5,0,5,10,15].map(s=>`<line x1="${X(s)}" y1="${B}" x2="${X(s)}" y2="${B+5}" stroke="var(--mute)"/><text x="${X(s)}" y="${B+20}" text-anchor="middle" font-size="13" fill="var(--mute)">${s} s</text>`).join('');
svg.innerHTML=`<text x="8" y="22" font-size="15" fill="var(--ink)">SE of the difference: ${se.toFixed(2)} s. Threshold, 1.96 SE: ${th.toFixed(2)} s.</text>
${area(-12,th,E,se,'var(--c3)',0.15)}${area(th,18,E,se,'var(--c3)',0.5)}${area(-12,-th,0,se,'var(--c1)',0.6)}${area(th,18,0,se,'var(--c1)',0.6)}
<polyline points="${curve(0,se)}" fill="none" stroke="var(--c1)" stroke-width="2"/><polyline points="${curve(E,se)}" fill="none" stroke="var(--c3)" stroke-width="2"/>
<line x1="${X(th)}" y1="44" x2="${X(th)}" y2="${B}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 4"/><line x1="${X(-th)}" y1="44" x2="${X(-th)}" y2="${B}" stroke="var(--mute)" stroke-dasharray="5 4"/>
<line x1="50" y1="${B}" x2="650" y2="${B}" stroke="var(--mute)"/>${tk}
<text x="8" y="246" font-size="15" fill="var(--ink)">Power: ${pw>=0.995?'above 99%':Math.round(pw*100)+'%'}. Tests of a real 3% gain that pass the threshold.</text>
<text x="8" y="268" font-size="15" fill="var(--ink)">Alpha: 5%. Tests of a change that does nothing that pass it, at any size.</text>
<rect x="8" y="281" width="14" height="12" fill="var(--c1)" fill-opacity="0.6"/><text x="28" y="292" font-size="13" fill="var(--ink)">no effect</text>
<rect x="120" y="281" width="14" height="12" fill="var(--c3)" fill-opacity="0.5"/><text x="140" y="292" font-size="13" fill="var(--ink)">true effect +3% (5.85 s)</text>
<line x1="330" y1="287" x2="356" y2="287" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 4"/><text x="362" y="292" font-size="13" fill="var(--ink)">threshold</text>`};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**More users raise power, and alpha stays 5%.** More users shrink the SE, so both curves become narrower. The threshold stays at 1.96 SE, so 5% of no-effect tests still pass it. The real-effect curve moves further past the threshold, so more of it passes. At 330,000 users per arm, power for a 3% effect is above 99%. At 20,000 users per arm, it is 21%.

**Power always belongs to an effect size.** The same 114,500 users per arm have 80% power for a 3% effect. For a 1.5% effect they have only 29%, because 1.5% is only 1.4 SE from 0.

**Why 5% and 20%.** Power is bought with users, and B2.2.2 counts the price. 80% power accepts a 20% chance of missing a real win. In exchange, the sample stays affordable, and the false positive risk stays at 5%. So a missed win is allowed 4 times as often as a false win (20% / 5% = 4). Shipping a bad change is treated as about 4 times worse than missing a good one. The good one can be tested again next quarter. At 10M DAU users are never the constraint (See B2.2.3). There, 80% is a convention carried over from products where users are scarce.

**What goes wrong.**

- **Too little power.** A real gain is missed, and the idea is dropped as "did not work". At 20,000 users per arm, a real 3% gain is detected only 21% of the time.
- **Reading "not significant" as "no effect" in a test with little power.** At 20,000 users per arm, that test misses a real 3% gain 79% of the time.

> PITFALL: "More power means more false positives." Alpha alone sets the false positive rate. At any power, 5% of no-effect tests pass the 1.96 SE threshold. Power is raised by adding users, which narrows both curves. In the figure, the blue tails stay at 5% at every size.

> KEY: A test can make two errors. A Type I error ships a change that does nothing; its rate, alpha = 5%, is set by the threshold. A Type II error misses a real effect; its rate, beta = 20%, is set by the users per arm against the effect size. Power = 1 - beta = 80%.

**Same pattern elsewhere.** The A/A test measures alpha on the real platform. Both arms get the same model, so every significant result in it is a Type I error. About 95% of A/A comparisons should come back non-significant at alpha 0.05. A lower share means that the assignment, the logging or the variance estimate is broken (See A7.9.3).

#### Check yourself

1. Walk through why 114,500 users per arm detect a real 3% watch-time gain in 80% of tests. Use the SE of 2.09 s and the threshold of 4.10 s.
2. An e-commerce team runs 50 tests a year, all at alpha 0.05 and 80% power for the effect each one targets. In 40 tests the change does nothing. In 10 tests the change truly has the targeted effect. How many false wins and missed wins should the team expect, and how many of its wins are false?
3. A teammate wants 95% power "to detect more wins". Another teammate objects that this raises the false positive rate. Who is right, and what does it cost at a 2.5% MDE?

<details><summary>Answers</summary>

1. With 114,500 users per arm the difference has SE 2.09 s. The threshold is 1.96 SE = 4.10 s. A real 3% effect is 5.85 s, so the measured difference scatters around 5.85 s with spread 2.09 s. 5.85 s is 2.8 SE from 0, so it sits 0.84 SE above the threshold. A normal spread puts 80% of its values above a point 0.84 SE below its center. So 80% of tests pass the threshold.
2. False wins: 40 x 5% = 2. Missed wins: 10 x 20% = 2. The team sees about 2 + 8 = 10 significant results, and 2 of those 10 wins are false.
3. The first teammate is right about detection: 95% power misses 5% of real effects, against 20% at 80% power. The second is wrong: alpha stays 5% at any power. The cost is users. At a 2.5% MDE, 95% power needs about 273k per arm against 165k, 1.66 times as many. At 10M DAU and 50/50, that is about 79 minutes of traffic instead of 48 (See B2.2.2).

</details>

*Source: core B2.1 (Statistical Concepts; The two risks being balanced: Type I and Type II); core B2.2 (Why 80% and not 90% or 95% power); core A7.9 (A/A test); qa Q79.*

### B2.1.3 Choosing the test statistic

**The question.** B2.1.1 divided a difference by its standard error. How is that SE computed for watch time, for a yes/no metric, for the arm sizes, and for CTR? And what goes wrong when the wrong SE is used?

Every z or t test has one form:

```
z = (observed difference - hypothesized difference) / SE      # under H0 the hypothesized difference is 0
```

So choosing a test means choosing how to compute the SE. That depends on the metric's type and on the unit that was randomized.

> EXAMPLE: SD and SE are different numbers. Watch time has SD 500 s, so one user is often hundreds of seconds away from the 195 s average. An average over many users moves much less.
>
> | Users averaged, n | Spread of their average: SE = 500 / sqrt(n) |
> |---|---|
> | 1 | 500 s |
> | 100 | 50 s |
> | 10,000 | 5 s |
> | 5,000,000 | 0.224 s |

The analysis computes the SE of a watch-time test in four steps.

1. **The metric pipeline computes each user's watch time.** Their spread is the SD, 500 s. It does not shrink with more users.
2. **The analysis averages each arm.** An average of n users has SE = SD / sqrt(n). At 5M users per arm: 500 / sqrt(5,000,000) = 0.224 s.
3. **The analysis subtracts the two averages.** Each average carries its own noise, so the difference has the larger SE = 500 x sqrt(2 / 5,000,000) = 0.316 s.
4. **The analysis divides.** A 3% effect is 5.85 s, so z = 5.85 / 0.316 = 18.5. That is far beyond 1.96.

Using the SD where the SE belongs gives 5.85 / 500 = 0.012. Then every effect would look like noise.

**Which test for which metric.** The metrics of this system come in four types, and each type needs its own SE.

| Metric | Example | Test | Why |
|---|---|---|---|
| Continuous, per user | watch time, revenue | two-sample t-test, Welch's version by default | each arm's variance is estimated from its own data; Welch does not assume equal variances, and a treatment can change the spread |
| Binary, per user | retained on D7, clicked at least once | two-proportion z-test with pooled p | under H0 the variance p(1 - p) is set by the rate p, so there is no separate sigma to estimate |
| Counts against expected shares | SRM | chi-square goodness of fit, 1 degree of freedom for two arms | tests the observed arm sizes against the designed split |
| Ratio, unit below the randomization unit | CTR = clicks / impressions, randomized by user | delta method, or a per-user metric | impressions of one user are correlated, so a per-impression variance is too small |

The rows in plain words:

- **Continuous metrics: Welch's t-test.** A t-test is the z above, with each arm's variance estimated from its own data. At A/B sizes its threshold is about 1.96, the same as for z. So the choice between t and z does not change the decision. It matters at small n. For skewed data at small n, the Mann-Whitney U test compares the ranks of the values instead of their means.
- **Binary metrics: the two-proportion z-test.** Each user is 1 or 0, for example retained on day 7 (D7) or not. A 0/1 metric with rate p has variance p(1 - p). At D7 retention 65%, the SD per user is sqrt(0.65 x 0.35) = 0.48. Under H0 both arms share one rate, so the test estimates that rate from both arms together. That shared estimate is the "pooled p".
- **Sample ratio mismatch (SRM): chi-square.** SRM means that the arms did not get the traffic split they were designed to get (See A7.9.3). The statistic is chi-square = sum of (observed - expected)^2 / expected. At 10M users and 50/50, each arm expects 5,000,000. An observed 50.05 / 49.95 split puts each arm 5,000 users off. 5,000^2 / 5,000,000 = 5 per arm, so chi-square = 10 and p is about 0.0016. With two arms, chi-square equals z^2. So this is the "3.2 SD" reading of A7.9.3, because 3.16^2 = 10.
- **Ratio metrics: the delta method.** The example below shows why CTR needs it.

> EXAMPLE: CTR in one arm with three users (an illustration).
>
> | User | Impressions | Clicks | User's own CTR | Clicks - 0.075 x impressions |
> |---|---|---|---|---|
> | U1 | 100 | 5 | 5% | -2.50 |
> | U2 | 10 | 3 | 30% | 2.25 |
> | U3 | 10 | 1 | 10% | 0.25 |
> | Total | 120 | 9 | | |

Two different quantities can be called "CTR" here.

- **Pooled CTR** = all clicks / all impressions = 9 / 120 = 7.5%. U1 counts most, because U1 has most of the impressions.
- **Per-user CTR** = the average of the users' own CTRs = (5% + 30% + 10%) / 3 = 15%. Every user counts the same.

Both are valid. They measure different quantities, so the analysis states which one is the metric.

Pooled CTR needs care with its SE. A naive SE treats the 120 impressions as 120 independent trials. But U1's 100 impressions all come from one user, who clicks more or less on all of them together. The test randomized users, so the user is the unit that varies independently. A per-impression SE is too small for the same reason as the design effect, when a user-randomized test is analyzed by session (See A7.9.2). The delta method gives the variance of the ratio R = mean(X) / mean(Y), with X = clicks per user and Y = impressions per user:

```
Var(R) ~= (1 / n) x Var(X - R x Y) / mean(Y)^2        # n = users in the arm
```

The last column of the table is X - R x Y for each user: the user's clicks minus what the pooled CTR predicts from the user's impressions. So the delta method measures how much users scatter around the pooled rate, with one number per user. Its unit is the user, as randomized. A per-user CTR also gives one number per user, so it is tested like the continuous metrics in the first row.

**Three or more arms, and direction.** With three or more arms, the analysis compares each arm with control and corrects for multiple comparisons (See B2.4.2). Or it first runs ANOVA, one test of whether any arm differs at all. Tests are two-sided by default: a difference in either direction counts, because a change can also hurt.

**What goes wrong.**

- **The SD in place of the SE:** 5.85 / 500 = 0.012, so every effect looks like noise.
- **A per-impression variance for a per-user randomization:** the SE comes out too small. At 5 sessions per user and correlation 0.3 between them, the true SE is 1.48 times the naive one (See A7.9.2). Every p-value is then too small, so false positives occur at several times the stated 5%.
- **Mixing pooled and per-user CTR:** in the example they differ by a factor of 2, 7.5% against 15%. A report that switches between them compares different quantities.

> KEY: Every z or t test divides the difference by an SE, and the test is chosen by how that SE is computed. The SD is the spread of single users (500 s); SE = SD / sqrt(n) is the spread of an average. Use Welch's t-test for continuous metrics, the pooled two-proportion z-test for 0/1 metrics, chi-square for SRM, and the delta method or a per-user metric for CTR.

#### Check yourself

1. Walk through why a 3% watch-time effect is 18.5 SE at 5M users per arm. What does the same effect measure in SDs, and why is that the wrong number?
2. A news app randomizes by user and reports article CTR as clicks / impressions. An analyst computes its SE as sqrt(p(1 - p) / impressions). What is wrong, and what are the two valid choices?
3. At 10M users and a 50/50 design, the arms come in at 50.10% and 49.90%. Compute chi-square, and say what the team does next.

<details><summary>Answers</summary>

1. Single users have SD 500 s. One arm's average over 5M users has SE 500 / sqrt(5,000,000) = 0.224 s. The difference of two averages has SE 500 x sqrt(2 / 5,000,000) = 0.316 s, and 5.85 / 0.316 = 18.5 SE. In SDs it is 5.85 / 500 = 0.012. The SD describes how one user differs from another, so it says nothing about how much an average of 5M users moves.
2. The formula treats every impression as an independent trial. The test randomized users, and one user's impressions are correlated, so the SE and the p-values come out too small. The valid choices are the delta method on pooled CTR, which measures the variance across users, or a per-user CTR averaged over users. The second counts every user equally, so the report must say which CTR it uses.
3. Each arm is 10,000 users away from its expected 5,000,000. 10,000^2 / 5,000,000 = 20 per arm, so chi-square = 40. That is z = sqrt(40) = 6.3 SD, far beyond noise. The experiment has an SRM. The team stops reading metrics and looks for the cause, such as an assignment bug or a crashing variant (See A7.9.3).

</details>

*Source: core B2.1 (Choosing the Test Statistic); core A7.9 (Randomization unit, and matching the analysis unit to it; Sample ratio mismatch); core A7.10 (Measuring Long-Term Effects); review R02 #47.*

#### What to remember

- The p-value is the share of no-effect tests in which noise alone gives a difference at least this large. p < 0.05 means under 1 in 20. It is not the probability that the change did nothing.
- A 95% confidence interval is the measured difference plus and minus 1.96 SE. It excludes 0 exactly when p < 0.05, and it also shows the size: +3.2% with CI [1.8%, 4.6%].
- Type I error, rate alpha = 5%: shipping a change that does nothing, set by the threshold. Type II error, rate beta = 20%: missing a real effect. Power = 1 - beta = 80%.
- Power is bought with users: at 114,500 per arm a real 3% effect is 2.8 SE from 0, so it is detected in 80% of tests. More power does not raise the false positive rate.
- The SD (500 s) is the spread of single users; SE = SD / sqrt(n) is the spread of an average. At 5M per arm the difference has SE 0.316 s, so a 3% effect is 18.5 SE.
- Every test is difference / SE. Use Welch's t-test for watch time, the pooled two-proportion z-test for 0/1 metrics, chi-square for SRM (50.05 / 49.95 at 10M users gives 10), and the delta method for CTR.

## B2.2 Sample size, power and MDE

How many users are needed, and why at 10M DAU the answer does not set the duration. B2.1 showed that a test detects a real effect when the effect is large next to the SE, and that the SE shrinks as users are added. This module turns that into numbers. B2.2.1 computes how many users each arm needs to detect a given effect. B2.2.2 reverses the question: given the users, what is the smallest effect the test can detect, and what does more power cost? B2.2.3 shows at which scale the sample size limits a test, and what a team does then. At 10M DAU the sample needed arrives within hours. So three other constraints set the two-week duration.

**Used by:** the blend test's 0.64% MDE (See A5.5.4), the variant design and the two-week rule (See A7.8.2, A7.8.4), and the precision of a holdback (See A7.10.3).

### B2.2.1 Sample size per arm

**The question.** How many users does each arm need to detect a 3% watch-time gain, with 80% power at alpha 0.05? And at 10M DAU, how long do those users take to arrive?

> EXAMPLE: The numbers that go into the calculation.
>
> | Input | Value | Role |
> |---|---|---|
> | Watch time per user | mean 195 s, sigma 500 s | sigma is the SD; every number below depends on it |
> | Effect to detect | 3% of 195 s = 5.85 s | the effect named in the hypothesis |
> | alpha | 0.05, so the threshold is 1.96 SE | the false positive rate (B2.1.2) |
> | Power | 80% | the detection rate for a real 5.85 s effect |

The calculation runs in four steps. Each one reuses a fact from B2.1.

1. **The threshold sits at 1.96 SE from 0,** because alpha is 0.05.
2. **For 80% power, the true effect must sit 0.84 SE above the threshold.** Then 80% of measured differences pass it. So the effect must be 1.96 + 0.84 = 2.8 SE from 0.
3. **So the SE of the difference must be 5.85 / 2.8 = 2.09 s.**
4. **The SE of a difference of two averages is 500 x sqrt(2 / n)** (See B2.1.3). It equals 2.09 s at n = 2 x (500 / 2.09)^2 = 114,500 users per arm.

The four steps in one formula:

```
n per arm = 2 * (1.96 + 0.84)^2 * sigma^2 / effect^2
          = 2 * 7.84 * 500^2 / 5.85^2
          = 114,500
```

Each piece changes n in a fixed way.

| Piece | Value here | What it does to n |
|---|---|---|
| sigma^2 | 500^2 | a sigma twice as large needs 4 times the users |
| effect^2 | 5.85^2 | an effect half as large needs 4 times the users |
| (1.96 + 0.84)^2 | 7.84 | more power or a stricter alpha makes it larger (See B2.2.2) |
| 2 | 2 | both arms carry noise |

Every sample-size number in these notes depends on sigma = 500 s. A wrong sigma makes every number wrong by the square of its error.

**How long the users take at 10M DAU.** With 2 arms at 50/50, each arm gets 5,000,000 users a day. With 4 arms at 25% each, each arm gets 2,500,000.

| Effect | Users per arm | Arrival at 50/50 | Arrival at 25% per arm | One day gives |
|---|---|---|---|---|
| 3% | 114,500 | about 33 minutes | about 66 minutes | 44x the need at 50/50, 22x at 25% |
| 2.5% | about 165,000 | about 48 minutes | about 95 minutes | 30x the need at 50/50, 15x at 25% |

After one day the test is over-powered: it has many times the users that 80% power needs.

**What sets the duration instead.** Three constraints that more users cannot shorten (See A7.8.4):

- **Novelty.** Users react to the change itself, and the reaction decays over about 5 days.
- **Day of week.** Weekdays and weekends differ, so the test runs whole weeks.
- **Delayed metrics.** D7 retention needs 7 days to exist.

So the test runs two whole weeks.

**What goes wrong.** A team that treats power as the constraint computes 114,500 users per arm. It reaches that number before lunch on day one, and ships. It has measured the novelty response instead of the effect.

> PITFALL: Reading "114,500 users per arm" as "the test can stop at 114,500 users". The sample size says how many users give 80% power. It says nothing about when the effect has stopped changing. At 10M DAU and 50/50 that number arrives in 33 minutes, and the novelty response lasts about 5 days.

> KEY: n per arm = 2 x (1.96 + 0.84)^2 x sigma^2 / effect^2. At sigma 500 s, a 3% watch-time effect needs 114,500 users per arm, and a 2.5% effect about 165,000. At 10M DAU both arrive within about 95 minutes even at 25% per arm, so the sample size does not set the duration.

#### Check yourself

1. Walk through 114,500 from the effect: the threshold, the extra 0.84 SE, the SE needed, and n.
2. An online store measures order value per user, with mean $50 and SD $150 (illustrative numbers). It wants to detect a 4% change ($2) at 80% power and alpha 0.05. How many users per arm does it need, and how many for a 2% change?
3. The blend test runs four arms at 25% each (See A5.5.4). How long until each arm has the users for a 2.5% MDE, and how over-powered is it after one day?

<details><summary>Answers</summary>

1. alpha 0.05 puts the threshold at 1.96 SE. For 80% power, the true effect must sit 0.84 SE above the threshold, so 2.8 SE from 0. The effect is 5.85 s, so the SE must be 5.85 / 2.8 = 2.09 s. The difference of two averages has SE 500 x sqrt(2 / n). That equals 2.09 s at n = 2 x (500 / 2.09)^2 = 114,500 per arm.
2. n = 2 x 7.84 x 150^2 / 2^2 = 88,200 per arm. Halving the effect to $1 multiplies n by 4, so 352,800 per arm.
3. Each arm gets 2,500,000 users a day. 165,000 of them arrive in about 95 minutes. After one day each arm has about 15 times the users it needs. The test still runs two whole weeks, for novelty, the weekday mix and D7 retention.

</details>

*Source: core B2.2 (Sample size and duration; Sample size, and why it is not what sets the duration); core A7.8 (So the reason to run for two weeks is not statistical power); qa Q79, Q127, Q129.*

### B2.2.2 MDE and the cost of more power

**The question.** Each arm has a fixed number of users. What is the smallest effect the test can detect? And what does a smaller detectable effect, or more power, cost?

**The minimum detectable effect (MDE)** is the smallest true effect that the test detects with 80% power at alpha 0.05. It is B2.2.1 read in reverse: the users are fixed, and the calculation solves for the effect.

> EXAMPLE: Three ways to split one day of traffic at 10M DAU, for watch time.
>
> | Design | Users per arm in one day | MDE at 80% power |
> |---|---|---|
> | 2 arms at 50/50 | 5,000,000 | 0.45% |
> | 4 arms at 25% each | 2,500,000 | 0.64% |
> | 10% of traffic per arm | 1,000,000 | 1.02% |

The MDE of the 50/50 design comes out in three steps.

1. **The traffic split sets the users per arm.** One day at 50/50 gives 5,000,000.
2. **The users set the SE of the difference:** 500 x sqrt(2 / 5,000,000) = 0.316 s.
3. **The MDE is 2.8 SE,** 1.96 for alpha and 0.84 for power: 2.8 x 0.316 = 0.885 s, which is 0.45% of 195 s.

```
MDE = (1.96 + 0.84) * sigma * sqrt(2 / n)      # in seconds; divide by 195 s for a percentage
```

**The square-root rule.** The MDE scales as 1 / sqrt(n), so 4 times the users halve it. Going from 2 arms to 4 halves the users per arm. So the MDE grows by sqrt(2), from 0.45% to 0.64%. More arms means less traffic per arm, so a larger MDE (See A7.8.2).

A smaller MDE costs users by the square of the ratio.

| From an MDE of 2.5% to | Users needed | Users per arm |
|---|---|---|
| 1.25% | (2.5 / 1.25)^2 = 4x | about 660,000 |
| 1% | (2.5 / 1)^2 = 6.25x | about 1.03M |
| 0.5% | (2.5 / 0.5)^2 = 25x | about 4.1M |

At 10M DAU even 4.1M per arm is under one day of traffic at 50/50.

**The cost of more power.** Higher power needs the true effect further above the threshold. That distance is 0.52 SE for 70% power, 0.84 for 80%, 1.28 for 90% and 1.64 for 95%. At a 2.5% MDE:

| Power | Users per arm | |
|---|---|---|
| 70% | about 130k | cheap, more misses |
| 80% | about 165k | the standard |
| 90% | about 221k | expensive |
| 95% | about 273k | very expensive |

n scales as (1.96 + that distance)^2, so the cost grows faster than the power. 95% costs 2.1 times what 70% costs.

Move the slider for the users per arm, and press a button to change the power.

<figure class="viz" id="viz-B2-2-2-mde">
<div class="ctl"><label for="B222n">Users per arm</label><input type="range" id="B222n" min="0" max="7" step="1" value="2"><output id="B222o"></output></div>
<div class="ctl"><button type="button" data-p="0">70% power</button><button type="button" data-p="1">80% power</button><button type="button" data-p="2">90% power</button><button type="button" data-p="3">95% power</button></div>
<svg viewBox="0 0 680 300" role="img" aria-label="The minimum detectable effect against users per arm on a log scale, at the chosen power, with the time the users take to arrive at 10M and at 80k daily active users"></svg>
<figcaption>Watch-time MDE against users per arm, on a scale where each step is ten times the one before. Every value is computed from sigma 500 s, alpha 0.05 and the chosen power. The two lines below give the arrival time of those users at two product sizes.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B2-2-2-mde'),svg=f.querySelector('svg'),r=f.querySelector('#B222n'),o=f.querySelector('#B222o'),bs=f.querySelectorAll('button');
const ns=[50000,114500,165000,250000,500000,1000000,2500000,5000000],zp=[0.5244,0.8416,1.2816,1.6449],pw=['70%','80%','90%','95%'];
const note={114500:'The 3% effect of B2.2.1.',165000:'The 2.5% MDE of the power table.',1000000:'One day with 10% of traffic per arm.',2500000:'One day with 4 arms at 25% each.',5000000:'One day with 2 arms at 50/50.'};
let P=1;const L0=Math.log10(5e4),X=n=>70+(Math.log10(n)-L0)/2*560,Y=m=>200-m/6*150;
const mde=(n,z)=>(1.96+z)*500*Math.sqrt(2/n)/195*100;
const t10=n=>{const t=n/5e6*1440;return t<90?'about '+Math.round(t)+' minutes':t<1430?'about '+(t/60).toFixed(1)+' hours':'one full day'};
const d80=n=>{const d=n/40000;return (d<20?d.toFixed(1):Math.round(d))+' days'};
const draw=()=>{const n=ns[+r.value],z=zp[P],m=mde(n,z),x=X(n),y=Y(m);o.textContent=n.toLocaleString('en-US');
let c='';for(let i=0;i<=100;i++){const nn=Math.pow(10,L0+2*i/100);c+=`${X(nn).toFixed(1)},${Y(mde(nn,z)).toFixed(1)} `}
let g='';for(let k=1;k<=6;k++)g+=`<line x1="70" y1="${Y(k)}" x2="630" y2="${Y(k)}" stroke="var(--line)"/><text x="62" y="${Y(k)+5}" text-anchor="end" font-size="13" fill="var(--mute)">${k}%</text>`;
g+=`<text x="62" y="205" text-anchor="end" font-size="13" fill="var(--mute)">0%</text>`;
const tk=[[5e4,'50k'],[1e5,'100k'],[5e5,'500k'],[1e6,'1M'],[5e6,'5M']].map(([v,s])=>`<line x1="${X(v)}" y1="200" x2="${X(v)}" y2="205" stroke="var(--mute)"/><text x="${X(v)}" y="220" text-anchor="middle" font-size="13" fill="var(--mute)">${s}</text>`).join('');
const lab=x>560?`<text x="${x-12}" y="${y-14}" text-anchor="end" font-size="14" font-weight="700" fill="var(--c2)">${m.toFixed(2)}%</text>`:`<text x="${x+12}" y="${y-12}" font-size="14" font-weight="700" fill="var(--c2)">${m.toFixed(2)}%</text>`;
svg.innerHTML=`<text x="8" y="22" font-size="15" fill="var(--ink)">MDE at ${pw[P]} power: ${m.toFixed(2)}% of 195 s (${(m*1.95).toFixed(2)} s).</text>
${g}<line x1="70" y1="200" x2="630" y2="200" stroke="var(--mute)"/>${tk}
<polyline points="${c}" fill="none" stroke="var(--c2)" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="6" fill="var(--c2)"/>${lab}
<text x="8" y="248" font-size="14" fill="var(--ink)">At 10M DAU, 50/50 (5,000,000 per arm a day): ${t10(n)} of traffic.</text>
<text x="8" y="270" font-size="14" fill="var(--ink)">At 80k DAU, 50/50 (40,000 per arm a day): ${d80(n)}, if every day brought new users.</text>
<text x="8" y="292" font-size="13" fill="var(--mute)">${note[n]||''}</text>`;
bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.p===P)))};
bs.forEach(b=>b.addEventListener('click',()=>{P=+b.dataset.p;draw()}));r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The MDE depends on users, and on days only through users.** Two tests with the same users per arm have the same MDE, whether the users arrived in an hour or in a week.

**What goes wrong.**

- **Planning a 4-arm test with the 50/50 MDE.** Each arm has half the users, so the one-day MDE is 0.64%, against 0.45%.
- **Asking for 95% power without counting the cost.** It needs 1.66 times the users of 80% power. At 10M DAU that is still under 80 minutes of traffic at 50/50. In a product where sample size binds, it means 1.66 times the test length, if every day brings new users (See B2.2.3).

> PITFALL: Using the MDE as a ship threshold. The MDE is an input for planning the sample size. The significance threshold is 1.96 SE, which is smaller. At 5M users per arm the MDE is 0.45%, and the threshold is 0.32%. A measured +0.40% is below the MDE and still significant: 2.47 SE, p = 0.014. And a true effect exactly at the MDE is missed in 20% of tests.

> KEY: MDE = 2.8 x sigma x sqrt(2 / n): the smallest true effect that the test detects 80% of the time. After one day at 10M DAU it is 0.45% at 50/50, 0.64% at 25% per arm and 1.02% at 10% per arm. Halving the MDE costs 4 times the users. Power costs users faster than it adds power: about 130k, 165k, 221k and 273k per arm for 70%, 80%, 90% and 95%.

#### Check yourself

1. Walk through why 4 arms at 25% give an MDE of 0.64% after one day. Start from the users per arm.
2. In the blend test, with four arms at 25%, one arm shows +0.5% watch time after one day. An analyst says it cannot be significant, because it is below the 0.64% MDE. Is that right?
3. A product can get 165,000 users per arm and wants to detect a 1% effect instead of 2.5%. What does it need?

<details><summary>Answers</summary>

1. 25% of 10M is 2,500,000 users per arm in a day. The SE of the difference is 500 x sqrt(2 / 2,500,000) = 0.447 s. The MDE is 2.8 x 0.447 = 1.25 s, which is 0.64% of 195 s. It is sqrt(2) times the 50/50 MDE of 0.45%, because each arm has half the users.
2. No. The MDE is the effect detected in 80% of tests, and the threshold is lower. At 2,500,000 per arm the SE is 0.229%, so the threshold is 1.96 x 0.229% = 0.45%. +0.5% is 2.18 SE, p = 0.029, so it is significant. It still has to hold until day 14, past the novelty response (See B2.4.1).
3. 1% is 2.5 times smaller than 2.5%, so it needs 2.5^2 = 6.25 times the users: about 1.03M per arm. A product with 165,000 per arm cannot detect 1%. It has to change the experiment (See B2.2.3).

</details>

*Source: core B2.2 (Minimum Detectable Effect; What this costs you in detection range; Why 80% and not 90% or 95% power; Sample size and duration); core A7.8 (Variant Design); qa Q79; review R02 #47.*

### B2.2.3 When sample size binds

**The question.** At what scale does the sample size limit an experiment? And what does a team do when it needs more users than it can get? Sample size "binds" when the users needed take longer to arrive than the test can run.

> EXAMPLE: The same formula at two product sizes, for watch time (sigma 500 s) with 2 arms at 50/50.
>
> | Effect to detect | Users per arm | At 10M DAU: 5,000,000 per arm a day | At 80k DAU: 40,000 per arm a day |
> |---|---|---|---|
> | 3% | 114,500 | about 33 minutes | 2.9 days |
> | 2.5% | about 165,000 | about 48 minutes | 4.1 days |
> | 1% | about 1.03M | about 5 hours | 26 days |
> | 0.5% | about 4.1M | about 20 hours | 103 days |
>
> The 80k column assumes that every day brings users the test has not seen before.

A team plans the test in four steps.

1. **The team computes n per arm** for the effect it expects, with the formula of B2.2.1.
2. **The team compares n with the users each arm gets** in the time the test can run.
3. **If n is smaller, the sample size does not bind.** Novelty, the weekday mix and D7 retention set the duration, which is two whole weeks (See A7.8.4).
4. **If n is larger, the sample size binds.** A longer test may need months. So the team changes the experiment instead of extending it: a bigger change, a more sensitive metric, variance reduction with CUPED (See B2.3.1), or a decision made another way.

**The general rule.** The same formula gives opposite conclusions at 80k and at 10M DAU. Which one applies depends only on whether the sample needed is larger or smaller than the sample available.

**At 10M DAU the power table is a cost curve for smaller products.** 80% power is a convention there, carried over from products where users are scarce. The table of about 130k to 273k users per arm (See B2.2.2) is the cost that a smaller product faces. It is no reason to extend a test at 10M DAU. Even a 0.5% MDE needs only 4.1M users per arm, under one day.

**Sample size binds inside a large product too.** A long-running holdback keeps a small share of users on the old system for months, to measure slow effects (See A7.10.3). The numbers are illustrative. A 1% holdback at 10M DAU holds about 100k daily users. The launched group is 99 times larger, so the holdback alone sets the SE. 100k users detect about 2.3% watch time, against 0.45% for a 50/50 test. A smaller long-term effect needs a larger holdback, a per-user average over more days, or an outcome with a smaller spread relative to its mean. D7 retention at 65% has SD 0.48, which is 0.73 of its mean. Watch time has SD 500 s on a 195 s mean, 2.56 of it.

**Metrics with no stated variance.** All the MDEs on this page are for watch time, because its sigma is stated. CTR and engagement MDEs depend on their per-user variance, which this project has not stated. So no MDE is given for them.

**What goes wrong.**

- **At 80k DAU: reading "not significant" after two weeks as "no effect".** Even if each of the 14 days brought new users, each arm would hold 560,000 users. The MDE would then be 1.36%, and a real 1% gain would be missed in about 46% of tests.
- **At 10M DAU: treating power as the constraint,** and shipping on day one with the novelty response (See B2.2.1).

> KEY: Sample size binds when the users needed take longer to arrive than the test can run. At 10M DAU it never binds for watch time: even a 0.5% MDE needs 4.1M users per arm, under one day. At 80k DAU a small effect can need months, so the team changes the experiment instead of extending it.

#### Check yourself

1. Walk through why the same formula says "under a day" at 10M DAU and "months" at 80k DAU for a 0.5% watch-time effect.
2. A business-software product has 5,000 daily users. It wants to detect a 2% change in a metric with the same relative spread as watch time: SD 500 / 195 = 2.56 times the mean. How many users per arm does it need, and what should the team do?
3. A 1% holdback at 10M DAU shows watch time -1.5% after three months, and the result is not significant. Does that show that the launches did no harm?

<details><summary>Answers</summary>

1. A 0.5% effect needs about 4.1M users per arm. At 10M DAU and 50/50, each arm gets 5M users a day, so the sample arrives in about 20 hours. At 80k DAU each arm gets 40,000 a day, so the same sample needs at least 103 days. The formula is the same; only the users available differ.
2. n = 2 x 7.84 x 2.56^2 / 0.02^2, about 258,000 per arm. With 2,500 users per arm a day, that is 103 days even if every user were new. The sample size binds, so the team changes the experiment: a bigger change, a more sensitive metric, CUPED, or a decision made without a test.
3. No. The holdback has about 100k users, so its MDE is about 2.3%. A real -1.5% effect is smaller than that MDE. A test of this size misses an effect that small in more than half of its runs. The result says only that the harm, if any, is too small for this sample to detect.

</details>

*Source: core B2.2 (This table describes a product where sample size binds; Minimum Detectable Effect); core A7.8 (So the reason to run for two weeks is not statistical power); core A7.10 (Measuring Long-Term Effects); qa Q127; review R01 #21.*

#### What to remember

- n per arm = 2 x (1.96 + 0.84)^2 x sigma^2 / effect^2. Watch time has sigma 500 s on a 195 s mean, and every number depends on that sigma.
- A 3% effect (5.85 s) needs 114,500 users per arm: 33 minutes at 10M DAU and 50/50. A 2.5% MDE needs about 165k: 48 minutes at 50/50, 95 minutes at 25% per arm.
- MDE after one day: 0.45% at 50/50, 0.64% at 25% per arm, 1.02% at 10% per arm. The MDE scales as 1 / sqrt(n), so 4 times the users halve it.
- Power costs users non-linearly: at a 2.5% MDE, 70% needs about 130k, 80% about 165k, 90% about 221k and 95% about 273k per arm.
- The MDE is a planning input. A measured effect below it can still be significant, because the threshold is 1.96 SE and the MDE is 2.8 SE.
- At 10M DAU the sample size never sets the duration; novelty, the weekday mix and D7 retention set two weeks. At 80k DAU a small effect can need months, so the team changes the experiment.
- No CTR or engagement MDE is given, because their per-user variance is not stated.

## B2.3 Variance reduction with CUPED

Duration is fixed by novelty and seasonality, so how can pre-experiment data shrink the detectable effect? B2.2 showed that the MDE depends on two things: the users per arm and the spread sigma of the metric. At 10M DAU, novelty, the weekday mix and D7 retention fix the test at two whole weeks. The traffic split fixes the users per arm. That leaves sigma. This module shows CUPED (Controlled-experiment Using Pre-Experiment Data). It uses each user's own history from before the test to remove part of the spread before the arms are compared. The same users then detect a smaller effect. CUPED is also one of the options when the sample size binds (See B2.2.3).

**Used by:** online evaluation, where variance is the limit (See A7.8.1).

### B2.3.1 Reducing variance with CUPED

**The question.** The test cannot run longer, and each arm cannot get more users. How can data from before the test make the same users detect a smaller effect, and by how much?

> EXAMPLE: Four users, with their watch time per day in the week before the test and in the test week. The average is 195 s in both weeks.
>
> | User | Last week (pre-period) | This week (in the test) | Last week minus 195 s | Adjusted: this week minus that |
> |---|---|---|---|---|
> | A | 75 | 120 | -120 | 240 |
> | B | 135 | 45 | -60 | 105 |
> | C | 255 | 345 | +60 | 285 |
> | D | 315 | 270 | +120 | 150 |

The method runs in four steps.

1. **The logging pipeline keeps each user's value of the metric for a pre-period,** here the week before the test. The team must decide to keep it before the experiment starts.
2. **The analysis fits a straight line that predicts this week's value from last week's,** across all users in both arms. In the table the line has slope 1: a user 120 s above the average last week is predicted 120 s above it this week.
3. **The analysis subtracts the predicted part from each user's value:** adjusted = this week - slope x (last week - 195 s). For user A: 120 - (-120) = 240.
4. **The analysis compares the arms' averages of the adjusted values,** with the same test as before (See B2.1.3).

The values this week run from 45 s to 345 s, with SD 118.6 s. The adjusted values run from 105 s to 285 s, with SD 71.2 s. So the variance, the SD squared, falls to 0.36 of its size.

<figure class="viz" id="viz-B2-3-1-users">
<svg viewBox="0 0 680 170" role="img" aria-label="The four users' watch time this week and their adjusted values on one axis, showing the adjusted values closer together">
<g font-size="14" fill="var(--ink)"><text x="8" y="56">This week</text><text x="8" y="111">Adjusted</text></g>
<g font-size="13" fill="var(--mute)"><text x="8" y="74">SD 118.6 s</text><text x="8" y="129">SD 71.2 s</text></g>
<line x1="383.75" y1="34" x2="383.75" y2="135" stroke="var(--mute)" stroke-dasharray="4 4"/>
<text x="383.75" y="24" text-anchor="middle" font-size="13" fill="var(--mute)">average 195 s</text>
<g fill="var(--c1)"><circle cx="290" cy="50" r="7"/><circle cx="196.25" cy="50" r="7"/><circle cx="571.25" cy="50" r="7"/><circle cx="477.5" cy="50" r="7"/></g>
<g fill="var(--c2)"><circle cx="440" cy="105" r="7"/><circle cx="271.25" cy="105" r="7"/><circle cx="496.25" cy="105" r="7"/><circle cx="327.5" cy="105" r="7"/></g>
<g font-size="13" fill="var(--ink)" text-anchor="middle"><text x="290" y="37">A</text><text x="196.25" y="37">B</text><text x="571.25" y="37">C</text><text x="477.5" y="37">D</text><text x="440" y="92">A</text><text x="271.25" y="92">B</text><text x="496.25" y="92">C</text><text x="327.5" y="92">D</text></g>
<line x1="140" y1="140" x2="640" y2="140" stroke="var(--mute)"/>
<g stroke="var(--mute)"><line x1="140" y1="140" x2="140" y2="145"/><line x1="265" y1="140" x2="265" y2="145"/><line x1="390" y1="140" x2="390" y2="145"/><line x1="515" y1="140" x2="515" y2="145"/><line x1="640" y1="140" x2="640" y2="145"/></g>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="140" y="161">0 s</text><text x="265" y="161">100 s</text><text x="390" y="161">200 s</text><text x="515" y="161">300 s</text><text x="640" y="161">400 s</text></g>
</svg>
<figcaption>The four users of the table on one axis. Blue: watch time in the test week. Magenta: the adjusted values. The adjusted values sit closer together, so their average moves less from noise.</figcaption>
</figure>

**Why the spread falls.** Much of the difference between users comes from who they are: heavy watchers and light watchers. Last week already shows that part. The subtraction removes it. What remains is how each user's week differed from what the user's history predicted. The treatment acts on the test week, so its effect stays in what remains.

**Why the estimate stays unbiased.** Last week's values were recorded before any user saw a treatment, so the treatment cannot change them. Random assignment gives both arms the same average last-week value, apart from noise. So the subtraction moves both arms' averages by the same amount on average, and the difference between the arms still measures the effect. Only its variance falls.

**The general rule.** The correlation rho is a number from -1 to 1. It says how well one value predicts the other along a straight line: 0 means no prediction, and 1 means an exact one. In the table, rho between the two weeks is 0.8. CUPED multiplies the variance by 1 - rho^2. In the table, 1 - 0.8^2 = 0.36, which is the fall from 118.6^2 to 71.2^2.

| rho | Variance multiplied by | MDE | Users for the same power |
|---|---|---|---|
| 0.5 | 0.75 | 13% smaller | 0.75x |
| 0.7 | 0.51 | 29% smaller | 0.51x |
| 0.8 | 0.36 | 40% smaller | 0.36x |

The MDE is multiplied by sqrt(1 - rho^2), because the MDE follows the SE, which is the square root of the variance. For engagement metrics, rho is typically high, because a user's behaviour last week predicts this week well.

Move the slider to change rho.

<figure class="viz" id="viz-B2-3-1-rho">
<div class="ctl"><label for="B231r">rho</label><input type="range" id="B231r" min="0" max="8" step="1" value="7"><output id="B231o"></output></div>
<svg viewBox="0 0 680 230" role="img" aria-label="The variance, the MDE and the one-day MDE of a 25 percent arm left after CUPED, at the chosen correlation rho"></svg>
<figcaption>What CUPED leaves at the chosen rho, the correlation between a user's pre-period and test-period values. The bottom bar is the one-day watch-time MDE of a 25% arm (0.64% without CUPED); the dashed line is the 0.45% of a 50/50 test without CUPED.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B2-3-1-rho'),svg=f.querySelector('svg'),r=f.querySelector('#B231r'),o=f.querySelector('#B231o');
const m0=2.8*500*Math.sqrt(2/2.5e6)/195*100,m50=2.8*500*Math.sqrt(2/5e6)/195*100,X0=250,W=360;
const bar=(y,lab,w,txt,col)=>`<text x="8" y="${y+17}" font-size="14" fill="var(--ink)">${lab}</text><rect x="${X0}" y="${y}" width="${Math.max(2,w).toFixed(1)}" height="24" rx="3" fill="${col}" fill-opacity="0.7"/><text x="${X0+Math.max(2,w)+8}" y="${y+17}" font-size="14" fill="var(--ink)">${txt}</text>`;
const draw=()=>{const rho=r.value/10,v=1-rho*rho,s=Math.sqrt(v),m=m0*s;o.textContent=rho.toFixed(1);
svg.innerHTML=bar(14,'Variance left',W*v,v.toFixed(2)+'x','var(--c1)')+bar(58,'MDE left',W*s,s.toFixed(2)+'x','var(--c1)')+bar(102,'MDE, 25% arm, one day',W*m/0.7,m.toFixed(2)+'%','var(--c2)')
+`<line x1="${X0+W*m50/0.7}" y1="96" x2="${X0+W*m50/0.7}" y2="134" stroke="var(--ink)" stroke-dasharray="4 3"/><text x="${X0+W*m50/0.7}" y="152" text-anchor="middle" font-size="13" fill="var(--mute)">0.45%: 50/50 without CUPED</text>
<text x="8" y="190" font-size="15" fill="var(--ink)">rho ${rho.toFixed(1)}: variance x ${v.toFixed(2)}, MDE ${Math.round((1-s)*100)}% smaller.</text>
<text x="8" y="214" font-size="15" fill="var(--ink)">The same power needs ${v.toFixed(2)}x the users per arm.</text>`};
r.addEventListener('input',draw);draw()})();
</script>
</figure>

**What it buys at 10M DAU.** Four arms at 25% give a one-day MDE of 0.64%. With rho 0.7 it becomes 0.46%, about what a 50/50 test reaches without CUPED (0.45%). With rho 0.8 it becomes 0.39%.

**What goes wrong.**

- **No pre-period was kept.** CUPED needs a pre-experiment window of the same metric for the same users. It cannot be added after the test starts, so the decision to keep the window comes before the experiment.
- **A low rho.** At rho 0.5 the MDE is only 13% smaller. The gain comes from a metric whose past predicts its present well.
- **Two numbers called rho.** The design effect uses rho for the correlation between one user's sessions (See A7.9.2). CUPED uses rho for the correlation between one user's pre-period and test-period values. They are different quantities.
- **CUPED offline.** CUPED reduces variance. Offline the variance is already negligible, and the risk is bias from missing labels, which CUPED does not touch. So CUPED belongs online, where variance is the limit (See A7.8.1).

> KEY: CUPED subtracts from each user's test-period value the part that the user's pre-period value predicts. The variance is multiplied by 1 - rho^2: 0.75 at rho 0.5, 0.51 at 0.7 and 0.36 at 0.8. The estimate stays unbiased, because the pre-period values were fixed before assignment. The prerequisite is a kept pre-period of the same metric for the same users.

**Same pattern elsewhere.** The paired offline comparison uses the same idea (See A7.7.2). Both models score the same users, and the interval is put on each user's difference, so each user's own level cancels. At 100,000 users and per-user nDCG@10 SD 0.3, a 0.002 difference becomes significant once the correlation between the two models' per-user scores exceeds about 0.42. In both cases, the analysis removes each unit's own level before it compares.

#### Check yourself

1. Walk through the four-user table. Where does the spread go, and why does the difference between the arms keep its meaning?
2. An online store tests a new search ranking on revenue per user. It kept each user's revenue for the 4 weeks before the test, and rho is 0.7. What happens to the users needed for the same power, and to the MDE? What if the store had not kept the 4 weeks?
3. Someone proposes CUPED for the offline evaluation of a new ranker on 100,000 users. What does it gain?

<details><summary>Answers</summary>

1. This week's values run from 45 s to 345 s, mostly because the users differ. A and B watched less last week, and C and D watched more. The fitted line predicts that part from last week, and the subtraction removes it. The adjusted values run from 105 s to 285 s, and the variance falls to 0.36 of its size. Last week was recorded before the treatment, and random assignment balances it across arms. So the subtraction moves both arms' averages by the same amount on average, and the arm difference still measures the effect.
2. The variance is multiplied by 1 - 0.7^2 = 0.51. So the same power needs 0.51 times the users, and the MDE is 29% smaller. Without the 4 weeks of history the store cannot apply CUPED to this test. It needs a pre-experiment window of the same metric for the same users, decided before the test starts.
3. Almost nothing. Offline, at 100,000 users, the variance is already negligible. The offline risk is the bias from missing labels, and CUPED only reduces variance. CUPED belongs online, where variance is the limit.

</details>

*Source: core B2.3 (Reducing Variance Instead of Waiting); core A7.7 (Is an Offline Difference Real?); core A7.9 (Randomization unit, and matching the analysis unit to it); review R02 #23; review R01 #21.*

#### What to remember

- CUPED subtracts from each user's test-period value the part that the user's pre-period value predicts. Then the same test runs on the adjusted values.
- The variance is multiplied by 1 - rho^2: rho 0.5 gives 0.75 (MDE 13% smaller), 0.7 gives 0.51 (29% smaller), 0.8 gives 0.36 (40% smaller).
- The same power needs 1 - rho^2 times the users. At 25% per arm, rho 0.7 brings the one-day MDE from 0.64% to 0.46%.
- The estimate stays unbiased, because the pre-period values were fixed before assignment.
- The prerequisite is a kept pre-period window of the same metric for the same users, decided before the test starts.
- CUPED reduces variance, so it belongs online; offline the variance is already negligible and the problem is bias.

## B2.4 Pitfalls: peeking and multiple comparisons

A test can be run correctly and still give a false positive: how do daily checks and many metrics cause one, and how is each fixed? B2.1 set the false positive rate at 5%. That 5% holds for one metric, read once, at the planned end. Reading the same test every day gives noise many chances to cross the threshold. Reading many metrics, or many segments, does the same across comparisons. B2.4.1 covers peeking and its two fixes. B2.4.2 counts the false wins from many metrics, and shows the corrections. The module comes last, because both pitfalls use only the p-value from B2.1, read in a wrong way.

**Used by:** the decision rules and the segment analysis (See A7.10.1, A7.10.2), and the pre-registered guardrails of the blend test (See A5.5.4).

### B2.4.1 Peeking

**The question.** Why does checking the p-value every day, and shipping on the first day it is below 0.05, raise the false positive rate? And what replaces it?

> EXAMPLE: A test whose change does nothing. The plan is two weeks, read once on day 14 at alpha 0.05. An analyst instead recomputes the p-value every evening on the data so far.
>
> | Reading | What the analyst sees | Decision |
> |---|---|---|
> | Day 4 evening | the difference is 2.1 SE from 0, p = 0.036 | the daily reader stops and ships |
> | Day 14, the planned read | the difference is 0.7 SE from 0, p = 0.48 | not significant: do not ship |
>
> These daily values are an illustration of one possible run.

The false positive rate rises in four steps.

1. **The team plans one read on day 14.** One read of a no-effect test crosses 0.05 in 5% of tests.
2. **The analyst reads the p-value every evening instead.** The data change every day, so the p-value changes every day.
3. **Each evening is one more chance for noise to cross 0.05.** The analyst stops at the first crossing.
4. **The test ships if any of the 14 reads crosses.** So the false positive rate is the chance that at least one of 14 reads crosses. That is far more than 5%.

<figure class="viz" id="viz-B2-4-1-peek">
<svg viewBox="0 0 680 250" role="img" aria-label="An illustration of the daily z value of one test with no real effect: it crosses the 1.96 threshold on day 4 and is back inside by day 14">
<text x="8" y="18" font-size="14" fill="var(--ink)">Daily z = measured difference / SE, for one test whose change does nothing (illustration)</text>
<line x1="70" y1="54.4" x2="630" y2="54.4" stroke="var(--c2)" stroke-dasharray="6 4"/><line x1="70" y1="195.6" x2="630" y2="195.6" stroke="var(--c2)" stroke-dasharray="6 4"/>
<g font-size="13" fill="var(--mute)" text-anchor="end"><text x="62" y="59">+1.96</text><text x="62" y="130">0</text><text x="62" y="200">-1.96</text></g>
<polyline points="70,110.6 113.1,85.4 156.2,67.4 199.2,49.4 242.3,63.8 285.4,81.8 328.5,92.6 371.5,78.2 414.6,89 457.7,99.8 500.8,92.6 543.8,103.4 586.9,96.2 630,99.8" fill="none" stroke="var(--c1)" stroke-width="2"/>
<g fill="var(--c1)"><circle cx="70" cy="110.6" r="4"/><circle cx="113.1" cy="85.4" r="4"/><circle cx="156.2" cy="67.4" r="4"/><circle cx="242.3" cy="63.8" r="4"/><circle cx="285.4" cy="81.8" r="4"/><circle cx="328.5" cy="92.6" r="4"/><circle cx="371.5" cy="78.2" r="4"/><circle cx="414.6" cy="89" r="4"/><circle cx="457.7" cy="99.8" r="4"/><circle cx="500.8" cy="92.6" r="4"/><circle cx="543.8" cy="103.4" r="4"/><circle cx="586.9" cy="96.2" r="4"/></g>
<circle cx="199.2" cy="49.4" r="7" fill="var(--c2)"/><circle cx="630" cy="99.8" r="7" fill="var(--c4)"/>
<text x="214" y="40" font-size="13" fill="var(--ink)">day 4: p = 0.036. The daily reader stops and ships.</text>
<text x="640" y="124" text-anchor="end" font-size="13" fill="var(--ink)">day 14, the planned read: p = 0.48</text>
<text x="350" y="186" text-anchor="middle" font-size="13" fill="var(--mute)">between the dashed lines: p above 0.05</text>
<g font-size="13" fill="var(--mute)" text-anchor="middle"><text x="70" y="222">1</text><text x="113.1" y="222">2</text><text x="156.2" y="222">3</text><text x="199.2" y="222">4</text><text x="242.3" y="222">5</text><text x="285.4" y="222">6</text><text x="328.5" y="222">7</text><text x="371.5" y="222">8</text><text x="414.6" y="222">9</text><text x="457.7" y="222">10</text><text x="500.8" y="222">11</text><text x="543.8" y="222">12</text><text x="586.9" y="222">13</text><text x="630" y="222">14</text></g>
<text x="350" y="243" text-anchor="middle" font-size="13" fill="var(--mute)">day of the test</text>
</svg>
<figcaption>An illustration, not measured data. The change does nothing, so every crossing of a dashed line is noise. A team that reads every day ships on day 4. The planned read on day 14 finds nothing.</figcaption>
</figure>

**The risk is the number of reads, and the sample is fine.** At 10M DAU the sample is large from day one: after one day at 50/50 the MDE is already 0.45%. So a daily read does not suffer from too few users. It suffers from too many chances.

**Early days also differ for a real reason.** Users react to the change itself. This novelty response peaks on days 2 and 3 and decays by day 5 (See A7.8.4). So an early positive can be real and temporary. Take a team that checks daily and ships on day 7, the first day +4% watch time shows p < 0.05. Its +4% may be mostly the novelty response.

**The fixes.**

1. **The team commits to the duration before the test:** two whole weeks, with the analysis on day 14.
2. **Or the team uses a method built for repeated reads:** a group sequential design, or always-valid p-values. These methods are designed to keep the false positive rate at the stated level across many reads. Their details are outside these notes.
3. **The team does not read a fixed-horizon p-value every day.** A fixed-horizon p-value is one computed for a single read at a planned end. Its 5% holds only for that one read.

Watching a test during the run is still needed. The experiment phases watch crashes, latency and the arm sizes, and a sample ratio mismatch stops the test (See A7.8.5, A7.9.3). That watching looks for a broken test. The ship decision still waits for day 14.

> PITFALL: "Peeking is a problem of a small early sample." At 10M DAU the sample is large from the first day. The problem is that every read is another chance for noise to cross 0.05, and that the first days carry the novelty response.

> KEY: One planned read of a test has a 5% false positive rate. Reading it every day and stopping at the first p < 0.05 makes 14 chances for noise to cross 0.05. So false wins occur far more often than 5% of the time. Commit to two weeks and analyze on day 14, or use a method built for repeated reads.

#### Check yourself

1. Walk through why 14 daily reads of a no-effect test produce more than 5% false wins, although each read uses alpha 0.05.
2. A mobile game tests a new offer during a 3-day sale. The team checks conversion every hour and stops when p < 0.05. What is wrong, and what should it do?
3. On day 3 of a test at 10M DAU, watch time is +4% with p < 0.001. Does the large sample make it safe to ship?

<details><summary>Answers</summary>

1. One read of a no-effect test crosses 0.05 in 5% of tests. The daily reader reads 14 times and stops at the first crossing. So the test ships if any of the 14 reads crosses, and that chance is far above 5%. Each read alone is correct; the stopping rule is wrong.
2. The team reads up to 72 times, once an hour for 3 days, and stops at the first crossing. So false wins occur far more often than 5% of the time. The team should fix the end of the test and the single analysis in advance, or use a group sequential design or always-valid p-values.
3. No. The sample is not the problem: at 10M DAU it is large from day one. Novelty peaks on days 2 and 3 and decays by day 5, so a day-3 gain can be real and temporary. The team waits for day 14 and checks whether the effect still holds in week 2 (See A7.10.1).

</details>

*Source: core B2.4 (Common Pitfalls & Solutions; Common Pitfalls); core A7.8 (Experiment Phases); core A7.9 (Sample ratio mismatch); core A7.10 (Decision Framework); review R02 #21; qa Q79.*

### B2.4.2 Multiple comparisons

**The question.** A test reads 10 metrics, each at alpha 0.05. How likely is at least one false win, even when the change does nothing? And how is this corrected?

> EXAMPLE: A change that does nothing, read on 10 metrics. Each metric has its own 5% chance of a false win.
>
> | Quantity | Value |
> |---|---|
> | Expected number of false wins | 10 x 0.05 = 0.5 |
> | Chance that one metric stays clean | 0.95 |
> | Chance that all 10 stay clean | 0.95^10 = 0.60 |
> | Chance of at least one false win | 1 - 0.60 = 40% |

The chance of a false win grows in four steps.

1. **The dashboard tests each of the 10 metrics against 0.05.**
2. **Each metric stays clean with probability 0.95.**
3. **All 10 stay clean with probability 0.95^10 = 0.60.** This treats the 10 tests as independent.
4. **So at least one metric shows a false win with probability 40%.** One metric is enough for someone to declare a win.

The expected count understates the problem. "0.5 false wins" sounds harmless. But declaring a win needs only one significant metric, and at 10 metrics that chance is 40%.

| Metrics read | Expected false wins | Chance of at least one |
|---|---|---|
| 5 | 0.25 | 23% |
| 10 | 0.50 | 40% |
| 20 | 1.00 | 64% |

**Slicing counts too.** Reading 10 metrics across 5 user segments is 50 comparisons.

Move the slider to change the number of comparisons, and press a button to apply the Bonferroni correction.

<figure class="viz" id="viz-B2-4-2-compare">
<div class="ctl"><button type="button" data-b="0">Each at 0.05</button><button type="button" data-b="1">Bonferroni: each at 0.05 / k</button><label for="B242k">Comparisons k</label><input type="range" id="B242k" min="0" max="8" step="1" value="4"><output id="B242o"></output></div>
<svg viewBox="0 0 680 270" role="img" aria-label="The chance of at least one false win against the number of comparisons, without correction and with the Bonferroni correction"></svg>
<figcaption>The chance of at least one false win when the change does nothing, computed as 1 - (1 - alpha per comparison)^k with independent comparisons. Magenta: each comparison at 0.05. Green: Bonferroni, each at 0.05 / k.</figcaption>
<script>
(()=>{const f=document.getElementById('viz-B2-4-2-compare'),svg=f.querySelector('svg'),r=f.querySelector('#B242k'),o=f.querySelector('#B242o'),bs=f.querySelectorAll('button');
const ks=[1,2,3,5,10,15,20,30,50],note={10:'10 metrics.',20:'20 metrics.',50:'10 metrics x 5 segments.'};let BF=0;
const X=k=>70+(k-1)/49*560,Y=p=>200-p*150,P=(k,b)=>1-Math.pow(1-(b?0.05/k:0.05),k);
const draw=()=>{const k=ks[+r.value],p=P(k,BF),a=BF?0.05/k:0.05;o.textContent=k;
const line=b=>{let s='';for(let i=1;i<=50;i++)s+=`${X(i).toFixed(1)},${Y(P(i,b)).toFixed(1)} `;return s};
let g='';[0,0.25,0.5,0.75,1].forEach(v=>{g+=`<line x1="70" y1="${Y(v)}" x2="630" y2="${Y(v)}" stroke="var(--line)"/><text x="62" y="${Y(v)+5}" text-anchor="end" font-size="13" fill="var(--mute)">${v*100}%</text>`});
[1,10,20,30,40,50].forEach(v=>{g+=`<text x="${X(v)}" y="220" text-anchor="middle" font-size="13" fill="var(--mute)">${v}</text>`});
const at=a>=0.01?a.toFixed(3).replace(/0+$/,''):a.toFixed(4).replace(/0+$/,'');
const pp=p>=0.1?Math.round(p*100)+'%':(p*100).toFixed(1)+'%';
const x=X(k),y=Y(p);
svg.innerHTML=`<text x="8" y="22" font-size="15" fill="var(--ink)">${k} comparison${k>1?'s, each':''} at ${at}: expected false wins ${(k*a).toFixed(2)}, chance of at least one ${pp}.</text>
${g}<polyline points="${line(0)}" fill="none" stroke="var(--c2)" stroke-width="${BF?1.5:3}" stroke-opacity="${BF?0.5:1}"/><polyline points="${line(1)}" fill="none" stroke="var(--c4)" stroke-width="${BF?3:1.5}" stroke-opacity="${BF?1:0.5}"/>
<circle cx="${x}" cy="${y}" r="6" fill="${BF?'var(--c4)':'var(--c2)'}"/>
<text x="350" y="240" text-anchor="middle" font-size="13" fill="var(--mute)">number of comparisons k</text>
<text x="8" y="262" font-size="13" fill="var(--mute)">${note[k]||''}</text>`;
bs.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.b===BF)))};
bs.forEach(b=>b.addEventListener('click',()=>{BF=+b.dataset.b;draw()}));r.addEventListener('input',draw);draw()})();
</script>
</figure>

**The fixes.**

1. **The team chooses 1 or 2 primary metrics before the experiment starts.** A primary metric is what the change targets. Only a primary metric can produce a win.
2. **The other metrics are guardrails.** A guardrail is a metric that the change does not target but must not damage. Guardrails are checked for harm, and they are not searched for wins (See A7.8.3).
3. **The team writes down each guardrail's threshold before the test.** In the blend test, an arm that does not target CTR is blocked by a CTR drop of more than 3%. Widening a threshold after the results are in turns the guardrail into a search for a win (See A5.5.4).
4. **The team corrects explicitly if several metrics truly are primary.** The Bonferroni correction tests each of k metrics at 0.05 / k: 0.005 for 10 metrics. Then the chance of at least one false win across the 10 is 1 - 0.995^10 = 4.9%. Benjamini-Hochberg is a second, named correction for the same case.
5. **With three or more arms, the analysis compares each arm with control and corrects** (See B2.1.3).

Bonferroni has a cost. At 0.005 a metric must be 2.81 SE from 0 instead of 1.96 SE. So each metric has less power for the same users.

**What goes wrong.**

- **Reading the dashboard for any significant metric.** At 20 metrics there is a 64% chance of a false win from a change that does nothing.
- **Slicing after the fact.** 10 metrics in 5 segments are 50 comparisons, and the chance of at least one false win is 92%. Segment analysis is still needed to find a harmed group (See A7.10.2). So the segments are chosen before the test.

> KEY: Each metric read at alpha 0.05 is one more chance for a false win. At 10 metrics the expected count is 0.5, and the chance of at least one is 40%. Choose 1 or 2 primary metrics before the test, check the rest as guardrails for harm, and correct with Bonferroni (0.05 / 10 = 0.005) or Benjamini-Hochberg when several are truly primary.

#### Check yourself

1. Walk through why 10 metrics give a 40% chance of a false win, although the expected number of false wins is only 0.5.
2. A job site tests a new matching model and reads 15 metrics. One of them, applications per user, shows p = 0.03, and nothing else is significant. Should the team ship?
3. The blend test compares three treatment arms with one control (See A5.5.4). How many comparisons does the primary-metric reading make, and what threshold does Bonferroni give each one?

<details><summary>Answers</summary>

1. Each metric stays clean with probability 0.95. All 10 stay clean with probability 0.95^10 = 0.60, treating them as independent. So at least one shows a false win with probability 40%. The expected count, 10 x 0.05 = 0.5, averages over outcomes. A win needs only one significant metric, so the 40% is the number that decides whether someone declares a win.
2. Not on this evidence. With 15 metrics at 0.05, the chance of at least one false win is 1 - 0.95^15 = 54%. The question is whether applications per user was chosen as the primary metric before the test. Without that choice, this result is one of 15 chances. With several primary metrics, Bonferroni puts each at 0.05 / 15 = 0.0033, and 0.03 does not pass.
3. Three comparisons, one per treatment arm against control. Bonferroni tests each at 0.05 / 3 = 0.017.

</details>

*Source: core B2.4 (Pitfall 2: Multiple comparisons; Pitfall 3: Multiple Comparisons); core B2.1 (Choosing the Test Statistic); core A5.5 (Step 4: Measure metrics); core A7.10 (Pitfalls 3-5: confounding, data quality, ignoring segments); review R02 #21; qa Q79.*

#### What to remember

- One metric read once at the planned end has a 5% false positive rate. Every extra read and every extra metric is one more chance to cross 0.05.
- Peeking: reading the p-value daily and stopping at the first p < 0.05 gives 14 chances, so false wins occur far more often than 5%. The risk is the number of reads; at 10M DAU the sample is large from day one.
- Fix peeking: commit to two weeks and analyze on day 14, or use a group sequential design or always-valid p-values.
- An early positive can be the novelty response, which peaks on days 2 and 3 and decays by day 5.
- 10 metrics at alpha 0.05: 0.5 expected false wins, but a 40% chance of at least one (5 metrics: 23%, 20 metrics: 64%). 10 metrics x 5 segments are 50 comparisons.
- Fix: 1 or 2 primary metrics chosen before the test, the rest as guardrails checked for harm; Bonferroni (0.05 / 10 = 0.005) or Benjamini-Hochberg when several are truly primary.
