// A fake window.claude for testing the interview room outside claude.ai: sample, dictation, tts and downloads.
// It also replaces the browser's own voices, so a test makes no sound.
// Date.now is shifted by window.__skew so a test can jump the clock forward.
(() => {
  const params = new URLSearchParams(location.search);
  if (params.get('theme')) document.documentElement.dataset.theme = params.get('theme');
  const realNow = Date.now.bind(Date);
  window.__skew = 0;
  Date.now = () => realNow() + window.__skew;
  // The room picks an interviewer with Math.random. The next call after __ivPick is set picks interviewer
  // number __ivPick (0 is the first file); ?iv=N sets it for the first Start. The calls after it take the numbers in __rolls,
  // while there are any, so a test can fix the deep dives that the room draws at Start. Every other call is random.
  const realRandom = Math.random.bind(Math);
  window.__ivPick = params.has('iv') ? Number(params.get('iv')) : 0;
  window.__rolls = [];
  Math.random = () => {
    if (window.__ivPick == null) return window.__rolls.length ? window.__rolls.shift() : realRandom();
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
    window.__calls.push({input, opts: {cache: opts.cache, modelTier: opts.modelTier, images: opts.images ? opts.images.length : 0, pics: opts.images || []}});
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
    if (window.__jsonFail) { const e = window.__jsonFail; window.__jsonFail = null; throw e; }
    // the feedback of a question with its own signals holds one entry per signal, named as in the request
    const sig = /one entry for each of the question's signals \((.*?)\), in this order/.exec(input);
    const signals = sig ? {signals: sig[1].split('; ').map((name, i) => ({name, why: 'At 0' + (i + 1) + ':00.', score: [3.5, 2.5, 1.5][i % 3]}))} : {};
    // every question reports the success indicators, one entry each, and only the red flags that showed: one here, or none when the test says so
    const names = re => { const m = re.exec(input); return m ? m[1].split('; ') : []; };
    const indicators = names(/one entry for each success indicator \((.*?)\), in this order/).map((name, i) => ({name, why: 'At 1' + i + ':00.', score: [3.5, '2.5', 1.5][i % 3]}));       // a score can come as text
    const red_flags = window.__noflags ? [] : names(/an entry only for a red flag \((.*?)\) that the transcript shows/).slice(3, 4).map(name => ({name, moment: 'At 31:00', instead: 'Check the calibration too.'}));
    // one score per area of the question, named as in the request. The test can set other scores, or leave an area out.
    const asked = /one entry for each of the question's areas \((.*?)\)\. "indicators" has/.exec(input);
    const scores = window.__scores || [4.2, 3.4, 3.1, 3.6, 2.6, 3.0], why = ['Factored the bid.', 'Rows and labels were right.', 'The groups were there.', 'The heads were named.', 'No calibration check.', 'A canary and a rollback.'];
    const areas = (asked ? asked[1].split(', ') : []).map((name, i) => ({name, why: why[i % why.length], score: scores[i % scores.length]})).filter(a => a.score !== null);
    // 'strong hire' is the fake model's own signal, which the room must not show: the room computes the signal
    return {...signals, indicators, red_flags, time: 'The full design stood at 33:00.', signal: 'strong hire', summary: 'Solid design. Thin on evaluation.', areas,
      strengths: [{point: 'Factored the bid', moment: 'At 03:00'}], gaps: [{point: 'Calibration', what_to_say: 'Check predicted against actual spend by decile.', read: 'C1.7.2'}], practice: 'Evaluation drills --> then A/B tests.'};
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
    window.__tts = {lines: [], stops: 0, hold: false, off: false, asked: 0, voices: ['buttery', 'airy', 'glassy', 'rounded'], get state() { return state; },
      finish() { end('completed'); }, viewerStop() { end('viewer_stopped'); }, turnOff() { window.__tts.off = true; set('idle', 'not_granted'); }};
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
      voices: async () => { window.__tts.asked++; if (window.__tts.off) throw {code: 'not_granted', message: 'the viewer turned reading aloud off'}; return window.__tts.voices.slice(); },
      active: () => state !== 'idle',
      onState(f) { h.push(f); if (state !== 'idle') setTimeout(() => f({state}), 0); return () => {}; },
      onLine() { return () => {}; }, onPosition() { return () => {}; }
    };
  })();
  // The computer's own voices, in place of the browser's. Each reading lasts 300 ms, or until __own.finish() while __own.hold is true.
  // __tts.lines records its lines too, marked own. With __own.late the list is empty at first, as in Chrome. With __own.lost a reading
  // ends without telling the page. The last voice in the first list is not on the computer itself.
  (() => {
    const voice = (name, lang, localService = true) => ({name, lang, localService}), h = [];
    let queue = [], timer = null, started = false;
    const next = () => {
      started = false; if (!queue.length) return;
      setTimeout(() => { if (!queue.length || started) return; started = true; queue[0].onstart(); if (!window.__own.hold) timer = setTimeout(done, 300); }, 10);
    };
    const done = () => { clearTimeout(timer); const u = queue.shift(); if (u && !window.__own.lost) u.onend(); next(); };
    window.__own = {voice, list: [voice('Samantha', 'en-US'), voice('Daniel', 'fr-FR'), voice('Daniel', 'en-GB'), voice('Rishi', 'en-IN'), voice('Google UK English Male', 'en-GB', false)],
      hold: false, late: false, lost: false, cancels: 0, finish: done, get waiting() { return queue.length; }};
    const own = {
      getVoices() {
        if (!window.__own.late) return window.__own.list.slice();
        setTimeout(() => { window.__own.late = false; h.splice(0).forEach(f => f()); }, 200); return [];
      },
      addEventListener(type, f) { if (type === 'voiceschanged') h.push(f); },
      speak(u) {
        if (window.__dict && window.__dict.state !== 'idle') window.__errs.push('the computer speaks while the microphone is on');
        window.__tts.lines.push({text: u.text, voice: u.voice.name, rate: u.rate, language: u.lang, own: true});
        queue.push(u); if (queue.length === 1) next();
      },
      cancel() { window.__own.cancels++; clearTimeout(timer); const q = queue; queue = []; setTimeout(() => q.forEach((u, i) => u.onerror({error: i ? 'canceled' : 'interrupted'})), 5); },
      get speaking() { return started && queue.length > 0; }, get pending() { return queue.length > (started ? 1 : 0); }
    };
    Object.defineProperty(window, 'speechSynthesis', {configurable: true, value: own});
    window.SpeechSynthesisUtterance = function (text) { this.text = text; };
  })();
  // A fake downloads namespace. __down.files holds each file the viewer accepted; __down.fail = code makes the next save reject with it.
  const downloads = {save({filename, data}) {
    const d = window.__down;
    d.fromClick.push(!!window.event && window.event.type === 'click');
    if (d.fail) { const code = d.fail; d.fail = ''; return sleep(20).then(() => { throw {code, message: code}; }); }
    return sleep(20).then(() => { d.files.push({filename, data}); return {status: 'saved'}; });
  }};
  window.__down = {files: [], fromClick: [], fail: ''};
  window.claude = {use: async name => {
    await sleep(20);
    if (name === 'sample') return sample;
    if (name === 'dictation') return params.has('nodict') ? null : dict;
    if (name === 'tts') return params.has('notts') ? null : tts;
    if (name === 'downloads') return params.has('nodown') ? null : downloads;
    return null;
  }};
})();
