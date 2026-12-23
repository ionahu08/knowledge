// A fake window.claude for testing the interview room outside claude.ai.
// Date.now is shifted by window.__skew so a test can jump the clock forward.
(() => {
  const params = new URLSearchParams(location.search);
  if (params.get('theme')) document.documentElement.dataset.theme = params.get('theme');
  const realNow = Date.now.bind(Date);
  window.__skew = 0;
  Date.now = () => realNow() + window.__skew;
  window.__calls = []; window.__json = []; window.__replies = []; window.__errs = [];
  window.addEventListener('error', e => window.__errs.push(String(e.message)));
  window.addEventListener('unhandledrejection', e => window.__errs.push('unhandled: ' + JSON.stringify(e.reason && (e.reason.message || e.reason.code || e.reason))));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const lastThem = () => { const a = [...document.querySelectorAll('#log .msg.them')]; return a.length ? a[a.length - 1].textContent : undefined; };
  async function sample(input, opts = {}) {
    if (!Array.isArray(input) || input[0].role !== 'user' || input[input.length - 1].role !== 'user') throw {code: 'invalid_request', message: 'turns must start and end on user'};
    window.__calls.push({input, opts: {cache: opts.cache, modelTier: opts.modelTier, images: opts.images ? opts.images.length : 0}});
    const r = window.__replies.shift() || 'Okay. Go on.\n@@STATE\n{"phase":"Open and clarify","end":false,"diagram":"","note":"default"}';
    if (typeof r === 'object' && r.error) { await sleep(50); throw r.error; }
    await sleep(100);
    if (opts.signal && opts.signal.aborted) throw {code: 'cancelled', message: 'aborted'};
    const i = r.indexOf('@@STATE');
    const cuts = i > 0 ? [i + 4, r.length] : [Math.floor(r.length / 2), r.length];   // the first cut falls inside the marker
    let prev = 0, text = '';
    for (const c of cuts) {
      const delta = r.slice(prev, c); prev = c; text += delta;
      if (opts.onText) opts.onText({text, delta});
      await sleep(30);
      if (c === cuts[0]) window.__mid = lastThem();
    }
    return {text: r, truncated: false, modelTierApplied: opts.modelTier || 'default'};
  }
  sample.json = async (input, opts = {}) => {
    window.__json.push({input, opts: {modelTier: opts.modelTier, cache: opts.cache}});
    await sleep(100);
    return {signal: 'hire', summary: 'Solid design. Thin on evaluation.',
      areas: [{name: 'Problem navigation', level: 'Strong', why: 'Factored the bid.'}, {name: 'Evaluation', level: 'Weak', why: 'No calibration check.'}, {name: 'Communication', level: 'Mixed', why: 'Clear but long.'}],
      strengths: [{point: 'Factored the bid', moment: 'At 03:00'}], gaps: [{point: 'Calibration', strong_answer: 'Check predicted against actual spend by decile.', read: 'C1.7.2'}], practice: 'Evaluation drills.'};
  };
  sample.limits = async () => ({maxPromptBytes: 262144, images: {maxCount: 4, maxInputBytes: 20000000, mediaTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif']}});
  window.claude = {use: async name => { await sleep(20); return name === 'sample' ? sample : null; }};
})();
