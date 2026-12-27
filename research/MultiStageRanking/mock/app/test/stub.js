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
    window.__json.push({input, opts: {modelTier: opts.modelTier, cache: opts.cache, images: opts.images ? opts.images.length : 0}});
    await sleep(100);
    return {signal: 'hire', summary: 'Solid design. Thin on evaluation.',
      areas: [{name: 'Problem navigation', level: 'Deep', why: 'Factored the bid.'}, {name: 'Evaluation', level: 'Thin', why: 'No calibration check.'}, {name: 'Communication', level: 'Solid', why: 'Clear but long.'}],
      strengths: [{point: 'Factored the bid', moment: 'At 03:00'}], gaps: [{point: 'Calibration', what_to_say: 'Check predicted against actual spend by decile.', read: 'C1.7.2'}], practice: 'Evaluation drills.'};
  };
  sample.limits = async () => ({maxPromptBytes: 262144, images: {maxCount: 4, maxInputBytes: 20000000, mediaTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif']}});

  // A fake dictation namespace. The driver speaks with __dict.say(text) (a settled phrase) and __dict.partial(text)
  // (a live guess); __dict.tail(text) holds words still in flight, which arrive only when stop() is called.
  const dict = (() => {
    const h = {partial: [], final: [], state: []};
    let state = 'idle', tail = '', finishing = null;
    const emit = (k, v) => h[k].forEach(f => f(v));
    const set = (s, reason) => { state = s; emit('state', reason ? {state: s, reason} : {state: s}); };
    window.__dict = {starts: 0, stops: 0, get state() { return state; },
      say(text) { if (state !== 'listening') return false; emit('partial', {text: text.trim()}); emit('partial', {text: ''}); emit('final', {text}); return true; },
      partial(text) { emit('partial', {text}); },
      tail(text) { tail = text; },
      end(reason) { set('idle', reason); }};
    return {
      start() { window.__dict.starts++; return (async () => { if (finishing) await finishing; if (state === 'listening') return; set('starting'); await sleep(10); set('listening'); })(); },
      stop() {
        window.__dict.stops++;
        if (state === 'idle') return Promise.resolve();
        set('finishing');
        finishing = (async () => { await sleep(40); if (tail) { emit('final', {text: tail}); tail = ''; } set('idle', 'stopped'); finishing = null; })();
        return finishing;
      },
      active: () => state !== 'idle',
      onPartial(f) { h.partial.push(f); return () => {}; },
      onFinal(f) { h.final.push(f); return () => {}; },
      onState(f) { h.state.push(f); if (state !== 'idle') setTimeout(() => f({state}), 0); return () => {}; }
    };
  })();
  window.claude = {use: async name => { await sleep(20); return name === 'sample' ? sample : name === 'dictation' && !params.has('nodict') ? dict : null; }};
})();
