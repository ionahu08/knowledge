// A fake window.claude for testing the interview room outside claude.ai: sample, dictation and tts.
// Date.now is shifted by window.__skew so a test can jump the clock forward.
(() => {
  const params = new URLSearchParams(location.search);
  if (params.get('theme')) document.documentElement.dataset.theme = params.get('theme');
  const realNow = Date.now.bind(Date);
  window.__skew = 0;
  Date.now = () => realNow() + window.__skew;
  // The room picks an interviewer with Math.random. The next call after __ivPick is set picks interviewer
  // number __ivPick (0 is the first file); ?iv=N sets it for the first Start. Every other call is random.
  const realRandom = Math.random.bind(Math);
  window.__ivPick = params.has('iv') ? Number(params.get('iv')) : 0;
  Math.random = () => {
    if (window.__ivPick == null) return realRandom();
    const n = (window.MOCK && window.MOCK.interviewers.length) || 1, k = window.__ivPick;
    window.__ivPick = null;
    return (k + 0.5) / n;
  };
  window.__calls = []; window.__json = []; window.__replies = []; window.__errs = [];
  window.addEventListener('error', e => window.__errs.push(String(e.message)));
  window.addEventListener('unhandledrejection', e => window.__errs.push('unhandled: ' + JSON.stringify(e.reason && (e.reason.message || e.reason.code || e.reason))));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const lastThem = () => { const a = [...document.querySelectorAll('#log .msg.them')]; return a.length ? a[a.length - 1].textContent : undefined; };
  async function sample(input, opts = {}) {
    if (!Array.isArray(input) || input[0].role !== 'user' || input[input.length - 1].role !== 'user') throw {code: 'invalid_request', message: 'turns must start and end on user'};
    window.__calls.push({input, opts: {cache: opts.cache, modelTier: opts.modelTier, images: opts.images ? opts.images.length : 0}});
    const r = window.__replies.shift() || 'Okay. Go on.\n@@STATE\n{"phase":"Problem navigation","end":false,"diagram":"","note":"default"}';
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
    // the feedback of a question with its own signals holds one entry per signal, named as in the request
    const sig = /one entry for each of the question's signals \((.*?)\), in this order/.exec(input);
    const signals = sig ? {signals: sig[1].split('; ').map((name, i) => ({name, level: ['Shown', 'Partly', 'Not shown'][i % 3], why: 'At 0' + (i + 1) + ':00.'}))} : {};
    // every question reports the success indicators, one entry each, and only the red flags that showed: one here, or none when the test says so
    const names = re => { const m = re.exec(input); return m ? m[1].split('; ') : []; };
    const indicators = names(/one entry for each success indicator \((.*?)\), in this order/).map((name, i) => ({name, level: ['Shown', 'Partly', 'Not shown'][i % 3], why: 'At 1' + i + ':00.'}));
    const red_flags = window.__noflags ? [] : names(/an entry only for a red flag \((.*?)\) that the transcript shows/).slice(3, 4).map(name => ({name, moment: 'At 31:00', instead: 'Check the calibration too.'}));
    return {...signals, indicators, red_flags, time: 'The full design stood at 33:00.', signal: 'hire', summary: 'Solid design. Thin on evaluation.',
      areas: [{name: 'Problem navigation', level: 'Deep', why: 'Factored the bid.'}, {name: 'Evaluation', level: 'Thin', why: 'No calibration check.'}],
      strengths: [{point: 'Factored the bid', moment: 'At 03:00'}], gaps: [{point: 'Calibration', what_to_say: 'Check predicted against actual spend by decile.', read: 'C1.7.2'}], practice: 'Evaluation drills.'};
  };
  sample.limits = async () => ({maxPromptBytes: 262144, images: {maxCount: 4, maxInputBytes: 20000000, mediaTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif']}});

  // A fake dictation namespace. The driver speaks with __dict.say(text) (a settled phrase) and __dict.partial(text)
  // (a live guess); __dict.tail(text) holds words still in flight, which arrive only when stop() is called.
  // As the platform documents it, start() needs a click or key press: one that is being handled, or a real one in the last
  // seconds. With __dict.strict = false it also starts without one. With __dict.late = true a refusal comes before the
  // state is idle again. __dict.end(reason) ends the listening as the platform does.
  const dict = (() => {
    const h = {partial: [], final: [], state: []};
    let state = 'idle', tail = '', finishing = null;
    const emit = (k, v) => h[k].forEach(f => f(v));
    const set = (s, reason) => { state = s; emit('state', reason ? {state: s, reason} : {state: s}); };
    const pressed = () => navigator.userActivation.isActive || (window.event && /^(keydown|click|mousedown|pointerdown|pointerup)$/.test(window.event.type));
    window.__dict = {starts: 0, stops: 0, refused: 0, strict: true, get state() { return state; },
      say(text) { if (state !== 'listening') return false; emit('partial', {text: text.trim()}); emit('partial', {text: ''}); emit('final', {text}); return true; },
      partial(text) { emit('partial', {text}); },
      tail(text) { tail = text; },
      end(reason) { set('idle', reason); }};
    return {
      start() {
        window.__dict.starts++;
        if (window.__dict.strict && !pressed()) {
          window.__dict.refused++;
          if (window.__dict.late) { set('starting'); setTimeout(() => set('idle', 'no_gesture'), 30); }
          return Promise.reject({code: 'no_gesture', message: 'start() needs a click or key press'});
        }
        return (async () => { if (finishing) await finishing; if (state === 'listening') return; set('starting'); await sleep(10); set('listening'); })();
      },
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
  // A fake tts namespace. Each reading lasts 300 ms, or until __tts.finish() while __tts.hold is true.
  // __tts.lines records every line handed over; __tts.viewerStop() is the platform's own Stop.
  const tts = (() => {
    const h = [];
    let state = 'idle', pend = [], timer = null;
    const set = (s, reason) => { state = s; h.forEach(f => f(reason ? {state: s, reason} : {state: s})); };
    const end = reason => {
      clearTimeout(timer); timer = null;
      const p = pend; pend = [];
      if (state !== 'idle') set('idle', reason);
      p.forEach(x => (reason === 'completed' ? x.res({playedMs: 300}) : x.rej({code: 'stopped', message: reason, reason})));
    };
    const play = () => { clearTimeout(timer); if (!window.__tts.hold) timer = setTimeout(() => end('completed'), 300); };
    window.__tts = {lines: [], stops: 0, hold: false, get state() { return state; },
      finish() { end('completed'); }, viewerStop() { end('viewer_stopped'); }};
    function take(what, opts = {}, replace) {
      if (window.__dict && window.__dict.state !== 'idle') return Promise.reject({code: 'busy', message: 'the microphone is on'});
      const lines = (typeof what === 'string' ? [{text: what}] : what).map(l => ({text: l.text, voice: l.voice || opts.voice, rate: l.rate != null ? l.rate : opts.rate, language: l.language || opts.language}));
      if (!lines.length || lines.some(l => !l.text || l.text.length > 2000)) return Promise.reject({code: 'invalid_argument', message: 'no text, or more than 2,000 characters'});
      if (replace) end('replaced');
      window.__tts.lines.push(...lines);
      return new Promise((res, rej) => {
        pend.push({res, rej});
        if (state === 'idle') { set('starting'); setTimeout(() => { if (state === 'starting') { set('speaking'); play(); } }, 10); }
        else if (state === 'speaking') play();          // added lines make the reading longer
      });
    }
    return {
      speak: (what, opts) => take(what, opts, true),
      add: (what, opts) => take(what, opts, false),
      stop() { window.__tts.stops++; end('stopped'); return Promise.resolve(); },
      pause: async () => {}, resume: async () => {}, setRate: async () => {},
      voices: async () => ['buttery', 'airy', 'glassy', 'rounded'],
      active: () => state !== 'idle',
      onState(f) { h.push(f); if (state !== 'idle') setTimeout(() => f({state}), 0); return () => {}; },
      onLine() { return () => {}; }, onPosition() { return () => {}; }
    };
  })();
  window.claude = {use: async name => {
    await sleep(20);
    if (name === 'sample') return sample;
    if (name === 'dictation') return params.has('nodict') ? null : dict;
    if (name === 'tts') return params.has('notts') ? null : tts;
    return null;
  }};
})();
