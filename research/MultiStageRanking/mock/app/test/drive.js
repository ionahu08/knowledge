// Drives one whole session of the interview room against stub.js and writes PASS/FAIL lines into <pre id="__out">.
// ?stop=N ends after step N, so a screenshot can show that state.
(async () => {
  const R = [];
  const ok = (name, cond, extra) => R.push((cond ? 'PASS ' : 'FAIL ') + name + (cond || extra === undefined ? '' : ' :: ' + String(extra).slice(0, 300)));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const $ = id => document.getElementById(id);
  const q = s => document.querySelector(s);
  const qa = s => [...document.querySelectorAll(s)];
  const vis = e => !!e && getComputedStyle(e).display !== 'none' && !e.closest('[hidden]');
  const lastText = sel => { const a = qa(sel); return a.length ? a[a.length - 1].textContent : ''; };
  const STOP = Number(new URLSearchParams(location.search).get('stop') || 99);
  const type = t => { const a = $('answer'); a.value = t; a.dispatchEvent(new Event('input', {bubbles: true})); };
  const sendText = async (t, wait = 600) => { type(t); $('send').click(); await sleep(wait); };
  const nowPhase = () => (q('#phases .now .row span') || {}).textContent;
  const out = () => { if (STOP < 99) return; const pre = document.createElement('pre'); pre.id = '__out'; pre.textContent = R.join('\n') + '\nERRORS: ' + JSON.stringify(window.__errs);
    const saves = document.createElement('pre'); saves.id = '__files'; saves.textContent = JSON.stringify(window.__down.files); document.body.append(pre, saves); };
  // Two short runs of their own, because each one is about a choice that holds for the whole view: the viewer turns reading aloud off,
  // before a reading (?off=1) or during one (?off=2), and this view cannot save files, which the room learns late (?off=1) or at once (?off=2&nodown).
  const OFF = new URLSearchParams(location.search).get('off');
  if (OFF) {
    try {
      await sleep(400);
      const V = window.__tts, O = window.__own, press = (box, re) => qa(box + ' button').find(b => re.test(b.textContent)).click();
      const seen = () => [vis($('voice')) ? 'voice button' : 'no voice button', 'reading ' + O.waiting, V.lines.length + ' lines', $('keys').textContent].join(' | ');
      O.hold = true; $('voice').click();
      if (OFF === '1') V.off = true;
      press('#log', /Start the interview/); await sleep(300);
      if (OFF === '1') ok('off 1 when the viewer has turned reading aloud off, the computer\'s voice stays silent too', /^Interviewer: Sam/.test($('who').textContent) && V.lines.length === 0 && !vis($('voice')) && /voice is off for this page/.test($('keys').textContent), seen());
      else {
        const before = seen(); V.turnOff(); await sleep(100);
        ok('off 2 turning it off ends a reading of the computer\'s voice', /^voice button \| reading 1 \| 1 lines/.test(before) && O.waiting === 0 && !vis($('voice')) && !vis($('hush')), before + ' || ' + seen());
      }
      window.__replies.push('Go on.\n@@STATE\n{"phase":"Problem navigation","end":false,"diagram":"","note":""}');
      const n = V.lines.length; await sendText('What is the goal?');
      ok('off ' + OFF + ' later replies are not read either', V.lines.length === n && /Go on\./.test(lastText('#log .msg.them')), seen());
      await sendText('end');
      const save = () => q('#fb .bar .toLog'), last = () => qa('#fb .bar button').pop();
      if (OFF === '1') {
        const shown = vis(save()) && vis($('toLog')); window.__down.fail = 'unavailable'; save().click(); await sleep(60);
        ok('off 1 a view that cannot save files says so and hides the button', shown && !vis(save()) && !vis($('toLog')) && /^This view cannot save files\. Use Copy feedback/.test(lastText('#fb > p[role=status]')), lastText('#fb > p[role=status]'));
      } else ok('off 2 without the file saver no button shows', !vis(save()) && !vis($('toLog')) && window.__down.fromClick.length === 0);
      last().click(); await sleep(100);
      ok('off ' + OFF + ' and then a new session starts at once', /Start the interview/.test($('log').textContent) && vis($('log')), $('log').textContent.slice(0, 80));
    } catch (e) { R.push('EXCEPTION ' + (e && e.stack || e)); }
    return out();
  }
  try {
    await sleep(400);
    ok('1 start card shows', /Start the interview/.test($('log').textContent));
    ok('1 composer hidden before start', !vis($('composer')));
    ok('1 status connected', /Connected/.test($('status').textContent), $('status').textContent);
    const IVS = window.MOCK.interviewers, QS = window.MOCK.questions, VOICES = ['buttery', 'airy', 'glassy', 'rounded'];
    const bad = [];
    IVS.forEach(iv => {
      const st = iv.settings, L = iv.lines, phases = iv.plan.map(x => x.phase), sum = iv.plan.reduce((a, x) => a + x.minutes, 0);
      if (!['rare', 'sometimes', 'often'].includes(st.interrupt)) bad.push(iv.name + ' interrupt');
      if (!['candidate', 'balanced', 'interviewer'].includes(st.drive)) bad.push(iv.name + ' drive');
      if (!/^\d+$/.test(st.hints_per_area)) bad.push(iv.name + ' hints_per_area');
      if (!(Number(st.long_answer_words) > 0 && Number(st.idle_minutes) > 0)) bad.push(iv.name + ' limits');
      if (Math.abs(sum - Number(st.length_minutes)) > 0.01) bad.push(iv.name + ' plan sums to ' + sum);
      QS.forEach(x => x.areas.forEach(a => { if (!phases.includes(a.name)) bad.push(iv.name + ' has no phase ' + a.name + ' for ' + x.id); }));
      if ((iv.plan.find(x => x.phase === 'Deep dives') || {}).minutes !== 10) bad.push(iv.name + ' does not have 10 minutes of deep dives');
      if (phases[0] !== QS[0].areas[0].name) bad.push(iv.name + ' does not start with ' + QS[0].areas[0].name);
      if (!L.open.startsWith("Hi, I'm " + iv.name) || !L.open.includes('{prompt}') || /\{(?!prompt\})/.test(L.open)) bad.push(iv.name + ' open line');
      const vs = st.voice.split(', ');       // a voice of the computer has a capital letter; mellow is a Claude voice that pages do not get yet
      if (!vs.every(v => VOICES.includes(v) || v === 'mellow' || /^[A-Z]/.test(v)) || vs.join() === 'mellow' || !(Number(st.voice_rate) >= 0.7 && Number(st.voice_rate) <= 1.5)) bad.push(iv.name + ' voice');
    });
    const sounds = IVS.map(iv => iv.settings.voice + ' ' + Number(iv.settings.voice_rate));
    ok('1 every interviewer complete', IVS.length > 1 && !bad.length, IVS.length + ' | ' + bad.join('; '));
    ok('1 names differ, and no two sound alike', new Set(IVS.map(iv => iv.name)).size === IVS.length && new Set(sounds).size === IVS.length, sounds.join(', '));
    // what a text gives away: every three words in a row that it shares with an answer, and not with the prompt
    const grams = s => { const w = s.toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim().split(' '); return new Set(w.slice(2).map((_, i) => w.slice(i, i + 3).join(' '))); };
    const leaks = (x, text) => { const seen = grams(text), own = grams(x.prompt); return x.answers.flatMap(a => [...grams(a)]).filter(g => seen.has(g) && !own.has(g)); };
    ok('1 every question has answers to what its prompt leaves open', QS.every(x => x.answers.length >= 10 && x.answers.every(Boolean) && x.answers.every(a => x.brief.includes(a))), QS.map(x => x.answers.length).join(' '));
    ok('1 start card shows the prompt and gives nothing away', $('log').textContent.includes(QS[0].prompt) && !leaks(QS[0], $('log').textContent).length, leaks(QS[0], $('log').textContent).join(' | '));
    ok('1 start card counts the interviewers', $('log').textContent.includes('one of the ' + IVS.length + ' interviewers'));
    if (STOP <= 1) return out();

    qa('#log button').find(b => /Start the interview/.test(b.textContent)).click();
    await sleep(200);
    ok('2 open line shown', /Hi, I'm Morgan/.test(lastText('#log .msg.them')), lastText('#log .msg.them'));
    ok('2 composer visible', vis($('composer')));
    ok('2 the first phase is problem navigation', nowPhase() === 'Problem navigation', nowPhase());
    ok('2 who line', /Interviewer: Morgan\. A staff ML engineer/.test($('who').textContent), $('who').textContent);
    ok('2 nothing to log yet', vis($('toLog')) && $('toLog').disabled && $('toLog').textContent === 'Save to the log', $('toLog').textContent);
    ok('2 voice button shown, off', vis($('voice')) && $('voice').getAttribute('aria-pressed') === 'false' && !vis($('hush')));
    if (STOP <= 2) return out();

    window.__replies.push('Morgan: Per impression. What else do you need?\n@@STATE\n{"phase":"Problem navigation","end":false,"diagram":"","note":"asked about bid unit"}');
    await sendText('Is the bid per impression or per click?');
    const c1 = window.__calls[0];
    ok('3 one call made', window.__calls.length === 1, window.__calls.length);
    ok('3 rules turn first', c1 && c1.input[0].role === 'user' && c1.input[0].content.includes('=== THE PERSONA ==='));
    ok('3 brief used, not full md', c1 && !c1.input[0].content.includes('## Topics cited') && !c1.input[0].content.includes('## Feedback after the session') && c1.input[0].content.includes('### 5.4'));
    ok('3 brief has the cores, no reference and no status', c1 && c1.input[0].content.includes('**The core.**') && !c1.input[0].content.includes('#### Reference for a deep dive') && !c1.input[0].content.includes('**Status.**'));
    ok('3 the interviewer gets the answers, and is told to volunteer none', c1 && c1.input[0].content.includes('**What the prompt leaves open.**') && c1.input[0].content.includes('Never volunteer a fact') && QS[0].answers.every(a => c1.input[0].content.includes(a)));
    ok('3 ends on user with clock', c1 && c1.input[c1.input.length - 1].content.includes('[Room clock]'));
    ok('3 open line passed as room note', c1 && c1.input.some(t => t.content.includes('the room said, in your voice: "Hi, I\'m Morgan')));
    ok('3 cache false, default tier', c1 && c1.opts.cache === false && c1.opts.modelTier === 'default', JSON.stringify(c1 && c1.opts));
    ok('3 reply shown without state or label', /^Morgan at \d\d:\d\dPer impression/.test(lastText('#log .msg.them')) && !/@@|phase|Morgan:/.test(lastText('#log .msg.them')), lastText('#log .msg.them'));
    ok('3 mid-stream hides partial marker', window.__mid !== undefined && !/@/.test(window.__mid), window.__mid);
    if (STOP <= 3) return out();

    // the bar above the typing box sets its height; the browser remembers it; the conversation stays in view
    const box = $('answer'), grip = $('grip'), tall = () => box.offsetHeight, kept = () => localStorage.getItem('mock-room-box'), normal = tall();
    const pull = async dy => {
      const r = grip.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const ev = (type, cy) => grip.dispatchEvent(new PointerEvent(type, {pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: cy, bubbles: true, cancelable: true}));
      ev('pointerdown', y); ev('pointermove', y + dy / 2); ev('pointermove', y + dy); ev('pointerup', y + dy); await sleep(60);
    };
    const inView = () => { const l = $('log'), c = $('composer').getBoundingClientRect(); return l.clientHeight >= 119 && l.scrollHeight - l.scrollTop - l.clientHeight < 2 && c.bottom <= innerHeight + 1; };
    const look35 = () => normal + ' -> ' + tall() + ', kept ' + kept() + ', log ' + $('log').clientHeight + ', composer ends at ' + Math.round($('composer').getBoundingClientRect().bottom) + ' of ' + innerHeight;
    await pull(-150);
    ok('3.5 dragging the bar up makes the typing box taller', vis(grip) && tall() === normal + 150 && kept() === String(tall()) && inView(), look35());
    await pull(-3000); const most = tall();
    ok('3.5 it stops where the conversation still shows', most > normal + 150 && inView(), look35());
    await pull(3000);
    ok('3.5 dragging down stops at the smallest height', tall() === 88 && inView(), look35());
    const press = async key => { grip.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true})); await sleep(40); };
    await press('ArrowUp'); const one = tall(); await press('End'); const end = tall(); await press('ArrowDown');
    ok('3.5 the arrow keys and End work on the bar', one === 88 + 24 && end === most && tall() === most - 24 && Number(grip.getAttribute('aria-valuenow')) === tall(), [one, end, tall(), most, grip.getAttribute('aria-valuenow')].join(' '));
    $('boardBtn').click(); await sleep(150); const beside = tall(), fits = $('log').clientHeight >= 119; $('boardBtn').click(); await sleep(150);
    ok('3.5 it fits beside the board, and keeps its height after', fits && tall() === most - 24, beside + ', ' + look35());
    grip.dispatchEvent(new MouseEvent('dblclick', {bubbles: true})); await sleep(40);
    ok('3.5 a double-click gives the normal height back', tall() === normal && kept() === null, look35());
    if (STOP <= 3.5) {
      await pull(-190);
      type(Array.from({length: 11}, (_, i) => 'Line ' + (i + 1) + '. I would factor the bid into the click rate, the conversion rate and the order value.').join('\n'));
      return out();
    }

    window.__replies.push('Okay. Why factor it that way?\n@@STATE\n{"phase":"Problem navigation","end":false,"diagram":"","note":"factored bid"}');
    await sendText('I would factor the bid into pCTR x pCVR x order value over the ROAS target.');
    ok('4 clarifying and the first answer share one phase', nowPhase() === 'Problem navigation' && !qa('#phases li.done').length, nowPhase());
    const c2 = window.__calls[1];
    ok('4 assistant turn carries raw state', c2 && c2.input.some(t => t.role === 'assistant' && t.content.includes('@@STATE')));

    window.__skew += 9.2 * 60000;
    await sleep(2500);
    ok('5 area_over line', /For the sake of time, let's move on to training data\./.test(lastText('#log .msg.clock')), lastText('#log .msg.clock'));
    ok('5 phase advanced', nowPhase() === 'Training data', nowPhase());
    ok('5 done phase marked', qa('#phases li.done').length === 1, qa('#phases li.done').length);
    if (STOP <= 5) return out();

    const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
    const dt = new DataTransfer(); dt.items.add(new File([png], 'd.png', {type: 'image/png'}));
    $('answer').dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true}));
    await sleep(100);
    ok('6 image chip shown', qa('#chips .chip').length === 1, qa('#chips .chip').length);
    window.__replies.push('I see the pipeline. Where do the labels come from?\n@@STATE\n{"phase":"Training data","end":false,"diagram":"Boxes: request -> retrieval -> ranker -> value head","note":"drew pipeline"}');
    await sendText('Here is my diagram of the pipeline.');
    const c3 = window.__calls[2];
    ok('6 image attached to call', c3 && c3.opts.images === 1, c3 && c3.opts.images);
    ok('6 attached note in input', c3 && c3.input.some(t => t.content.includes('They are attached.')));
    ok('6 image shown in bubble', qa('#log .msg.you img').length === 1);
    ok('6 chips cleared', qa('#chips .chip').length === 0);
    if (STOP <= 6) return out();

    // talking: Talk turns on dictation; a pause sends nothing; Enter ends the turn with the last words, then listens again
    const lastCall = () => window.__calls[window.__calls.length - 1];
    const youTurn = c => c.input[c.input.length - 2].content;      // the last turn is the clock line
    ok('6.2 talk button shown', vis($('talk')));
    $('talk').click(); await sleep(150);
    ok('6.2 listening', window.__dict.state === 'listening' && $('talk').getAttribute('aria-pressed') === 'true' && /Press Enter when you finish/.test($('keys').textContent), window.__dict.state + ' | ' + $('keys').textContent);
    window.__dict.partial('I would start'); await sleep(20);
    ok('6.2 live words shown', /Hearing: I would start/.test($('heard').textContent), $('heard').textContent);
    window.__dict.say('I would start with a two-tower model for retrieval.');
    const nTalk = window.__calls.length;
    await sleep(1500);
    ok('6.2 a pause sends nothing', window.__calls.length === nTalk && $('answer').value === 'I would start with a two-tower model for retrieval.', $('answer').value);
    window.__dict.say(' Then a ranker.');
    window.__dict.tail(' And then the auction.');
    window.__replies.push('Why two towers for retrieval?\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":"spoke the stages"}');
    $('answer').dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
    await sleep(700);
    const ct = lastCall();
    ok('6.2 Enter sends the turn with its last words', window.__calls.length === nTalk + 1 && /Candidate \(spoken\), at \d\d:\d\d: I would start with a two-tower model for retrieval\. Then a ranker\. And then the auction\./.test(youTurn(ct)), youTurn(ct));
    ok('6.2 rules explain transcripts', ct.input[0].content.includes('speech-to-text transcript'));
    ok('6.2 bubble marked spoken', /^You \(spoken\) at/.test(lastText('#log .msg.you .by')), lastText('#log .msg.you .by'));
    ok('6.2 box cleared, listening again', $('answer').value === '' && window.__dict.state === 'listening' && window.__dict.starts === 2, $('answer').value + ' | ' + window.__dict.state + ' | ' + window.__dict.starts);
    if (STOP <= 6.2) return out();

    // the board: two labeled boxes and an arrow; Enter on the board ends the spoken turn and sends the board with it
    $('boardBtn').click(); await sleep(300);
    const cvs = $('cv');
    ok('6.3 an empty board says how to move it', vis($('boardHint')) && /Scroll to move the board/.test($('boardHint').textContent) && $('zoomFit').disabled && !vis($('back')));
    if (STOP <= 6.3) return out();
    ok('6.4 board beside the chat', vis($('board')) && $('app').classList.contains('boardOn') && cvs.getBoundingClientRect().right <= $('log').getBoundingClientRect().left + 1 && cvs.clientWidth > 300, cvs.clientWidth);
    const at = (fx, fy) => { const r = cvs.getBoundingClientRect(); return {clientX: r.left + fx * r.width, clientY: r.top + fy * r.height}; };
    const ptr = (type, fx, fy) => cvs.dispatchEvent(new PointerEvent(type, Object.assign({pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true}, at(fx, fy))));
    const stroke = async pts => { ptr('pointerdown', ...pts[0]); for (const p of pts.slice(1)) ptr('pointermove', ...p); ptr('pointerup', ...pts[pts.length - 1]); await sleep(50); };
    const label = async t => { const l = $('label'); l.value = t; l.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true})); await sleep(50); };
    $('tBox').click();
    await stroke([[0.10, 0.30], [0.20, 0.40], [0.30, 0.50]]);
    ok('6.4 a new box asks for its label', vis($('label')));
    await label('Retrieval');
    ok('6.4 after a box the board goes back to Select', $('tSelect').getAttribute('aria-pressed') === 'true' && $('tBox').getAttribute('aria-pressed') === 'false');
    $('tBox').click();
    await stroke([[0.60, 0.30], [0.70, 0.40], [0.80, 0.50]]);
    await label('Ranker');
    $('tArrow').click();
    await stroke([[0.31, 0.40], [0.45, 0.40], [0.59, 0.40]]);
    $('tPen').click();
    await stroke([[0.40, 0.70], [0.45, 0.75], [0.50, 0.70]]);
    $('undo').click(); await sleep(30);
    $('redo').click(); await sleep(30);
    $('undo').click(); await sleep(30);                       // the pen stroke stays undone
    $('tSelect').click();
    await stroke([[0.20, 0.45], [0.20, 0.55], [0.20, 0.60]]);   // drag the Retrieval box down by 0.15 of the board; its label goes with it
    await sleep(900);                                          // the room saves within a second
    const saved = () => JSON.parse(localStorage.getItem('mock-room-v1-q01') || '{}');
    const sh = (saved().board || {}).shapes || [];
    const rb = sh.find(s => s.t === 'box'), rl = sh.find(s => s.t === 'text' && s.s === 'Retrieval'), tall64 = cvs.clientHeight * 26 / 20;      // the pane in board units, at 100%
    ok('6.4 board holds 2 boxes, 2 labels, 1 arrow', sh.filter(s => s.t === 'box').length === 2 && sh.filter(s => s.t === 'text').map(s => s.s).join() === 'Retrieval,Ranker' && sh.filter(s => s.t === 'arrow').length === 1 && !sh.some(s => s.t === 'pen'), JSON.stringify(sh).slice(0, 300));
    ok('6.4 move takes the label with its box', rb && rl && Math.abs(rb.y - 0.45 * tall64) < 3 && Math.abs(rl.y - 0.55 * tall64) < 3, JSON.stringify([rb, rl, tall64]));
    $('undo').click(); await sleep(30);                       // put the box back, so the arrow joins the two boxes again
    window.__dict.say('Here is the flow.');
    window.__replies.push('What does the ranker see?\n@@STATE\n{"phase":"Training data","end":false,"diagram":"Two boxes, Retrieval and Ranker, an arrow between them","note":"drew the flow"}');
    await stroke([[0.15, 0.35], [0.15, 0.35]]);               // a click selects the Retrieval box: while the candidate talks, Enter still ends the turn
    cvs.focus();
    cvs.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
    const noLabel = !vis($('label')); await sleep(700);
    const cb = lastCall();
    ok('6.4 with a box selected, Enter ends the spoken turn and opens no text', noLabel && /Here is the flow\./.test(youTurn(cb)), youTurn(cb));
    ok('6.4 board picture attached', cb.opts.images === 1, cb.opts.images);
    ok('6.4 board text sent', /Its typed text: "Retrieval", "Ranker"\./.test(youTurn(cb)) && /Arrows between labeled boxes: Retrieval -> Ranker\./.test(youTurn(cb)) && /a picture of the whole board with this message\. They are attached\./.test(youTurn(cb)), youTurn(cb));
    ok('6.4 board thumbnail in the chat', qa('#log .msg.you img.board').length === 1);
    window.__dict.say('The ranker sees the user and the ad.');
    window.__replies.push('Okay. And the labels?\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":""}');
    $('send').click(); await sleep(700);
    const cn = lastCall();
    ok('6.4 unchanged board not sent again', cn.opts.images === 0 && cn.input.some(t => t.content.includes('as you described them then: Two boxes')), cn.opts.images);
    if (STOP <= 6.4) return out();

    // the view moves and zooms as in Excalidraw, and the drawing stays as it is
    const drawn = () => JSON.stringify((saved().board || {}).shapes);
    const viewNow = async () => { await sleep(900); const v = saved().view, r = cvs.getBoundingClientRect(); return {x: v.x, y: v.y, z: v.z, k: v.z * 20 / 26, left: r.left, top: r.top, w: r.width, h: r.height}; };
    const under = (v, x, y) => [v.x + (x - v.left) / v.k, v.y + (y - v.top) / v.k];                      // the board point under a screen point
    const over = (v, x, y) => [v.left + (x - v.x) * v.k, v.top + (y - v.y) * v.k];                        // the screen point over a board point
    const same = (a, b, e = 0.5) => a.length === b.length && a.every((n, i) => Math.abs(n - b[i]) < e);
    const wheel = (x, y, o) => { const e = new WheelEvent('wheel', Object.assign({clientX: x, clientY: y, bubbles: true, cancelable: true}, o)); cvs.dispatchEvent(e); return e.defaultPrevented; };
    const pe = (type, x, y, o = {}) => cvs.dispatchEvent(new PointerEvent(type, Object.assign({pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y, bubbles: true, cancelable: true}, o)));
    const dragBy = (x, y, dx, dy, o) => { pe('pointerdown', x, y, o); pe('pointermove', x + dx / 2, y + dy / 2, o); pe('pointermove', x + dx, y + dy, o); pe('pointerup', x + dx, y + dy, o); };
    const keyOn = (key, o = {}, target = cvs) => { const e = new KeyboardEvent(o.up ? 'keyup' : 'keydown', Object.assign({key, bubbles: true, cancelable: true}, o)); target.dispatchEvent(e); return e.defaultPrevented; };
    const allIn = v => JSON.parse(drawn()).filter(s => s.t === 'box').every(s => { const [a, b] = over(v, s.x, s.y), [c, d] = over(v, s.x + s.w, s.y + s.h); return a >= v.left && b >= v.top && c <= v.left + v.w && d <= v.top + v.h; });
    const was = drawn(), v0 = await viewNow(), X = v0.left + 200, Y = v0.top + 150;
    ok('6.45 a new board starts at 100%', v0.z === 1 && $('zoomNow').textContent === '100%' && cvs.clientWidth === $('wrap').clientWidth && cvs.clientHeight === $('wrap').clientHeight, JSON.stringify(v0));
    const held = wheel(X, Y, {deltaX: 30, deltaY: 50}), v1 = await viewNow();
    ok('6.45 the wheel moves the board', held && v1.z === 1 && same([v1.x - v0.x, v1.y - v0.y], [30 / v0.k, 50 / v0.k]), JSON.stringify([v0, v1]));
    wheel(X, Y, {deltaY: 40, shiftKey: true}); const v2 = await viewNow();
    ok('6.45 Shift and the wheel move it sideways', same([v2.x - v1.x, v2.y - v1.y], [40 / v1.k, 0]), JSON.stringify([v1, v2]));
    wheel(X, Y, {deltaY: -100, ctrlKey: true}); const v3 = await viewNow();
    ok('6.45 Ctrl and the wheel zoom in at the pointer', Math.abs(v3.z - Math.exp(0.1)) < 0.001 && same(under(v3, X, Y), under(v2, X, Y)), JSON.stringify([v2, v3]));
    wheel(X, Y, {deltaY: 4, metaKey: true}); const v4 = await viewNow();
    ok('6.45 Cmd and the wheel too, and a small pinch zooms a little', Math.abs(v4.z / v3.z - Math.exp(-0.04)) < 0.001, JSON.stringify([v3, v4]));
    $('zoomNow').click(); const z1 = $('zoomNow').textContent; $('zoomIn').click(); const z2 = $('zoomNow').textContent;
    $('zoomOut').click(); $('zoomOut').click(); const z3 = $('zoomNow').textContent, k1 = keyOn('+', {ctrlKey: true}), k2 = keyOn('=', {metaKey: true}), z4 = $('zoomNow').textContent, k3 = keyOn('0', {ctrlKey: true}), z5 = $('zoomNow').textContent;
    ok('6.45 the zoom buttons and keys', [z1, z2, z3, z4, z5].join() === '100%,110%,90%,110%,100%' && k1 && k2 && k3, [z1, z2, z3, z4, z5].join());
    $('tPen').click(); const v5 = await viewNow();
    keyOn(' ', {code: 'Space'}); const grab = cvs.style.cursor;
    dragBy(X, Y, 60, -40); keyOn(' ', {code: 'Space', up: true}); const v6 = await viewNow();
    ok('6.45 Space and a drag move the board with any tool', grab === 'grab' && cvs.style.cursor === 'crosshair' && same([v6.x - v5.x, v6.y - v5.y], [-60 / v5.k, 40 / v5.k]), grab + ' ' + JSON.stringify([v5, v6]));
    dragBy(X, Y, -60, 40, {button: 1, buttons: 4}); const v7 = await viewNow();
    ok('6.45 the middle button moves it too', same([v7.x, v7.y], [v5.x, v5.y]), JSON.stringify([v5, v7]));
    keyOn('h'); const hand = $('tHand').getAttribute('aria-pressed'); dragBy(X, Y, 25, 25); const v8 = await viewNow();
    ok('6.45 the Hand tool moves it', hand === 'true' && same([v8.x - v7.x, v8.y - v7.y], [-25 / v7.k, -25 / v7.k]), hand + ' ' + JSON.stringify([v7, v8]));
    $('tPen').click();
    const f1 = {pointerId: 11, pointerType: 'touch'}, f2 = {pointerId: 12, pointerType: 'touch', isPrimary: false};
    pe('pointerdown', X, Y, f1); pe('pointermove', X + 5, Y + 5, f1); pe('pointerdown', X + 105, Y + 5, f2);
    pe('pointermove', X - 45, Y + 25, f1); pe('pointermove', X + 155, Y + 25, f2); pe('pointerup', X + 155, Y + 25, f2); pe('pointermove', X, Y, f1); pe('pointerup', X, Y, f1); const v9 = await viewNow();
    ok('6.45 two fingers zoom and move it', Math.abs(v9.z / v8.z - 2) < 0.001 && same(under(v9, X + 55, Y + 25), under(v8, X + 55, Y + 5)), JSON.stringify([v8, v9]));
    ok('6.45 none of this draws anything', drawn() === was, drawn());
    wheel(X, Y, {deltaX: 9000}); await sleep(50); const away = vis($('back'));
    $('back').click(); await sleep(50); const v10 = await viewNow();
    ok('6.45 a way back when the drawing is out of view', away && !vis($('back')) && allIn(v10) && v10.z <= 1, away + ' ' + JSON.stringify(v10));
    wheel(X, Y, {deltaX: 9000}); const fitKey = keyOn('!', {code: 'Digit1', shiftKey: true}), v11 = await viewNow();
    ok('6.45 Shift+1 shows the whole drawing', fitKey && same([v11.x, v11.y, v11.z], [v10.x, v10.y, v10.z], 0.01), JSON.stringify([v10, v11]));

    // text of several lines: Shift+Enter starts a new line, Enter and Escape finish; a box grows for its label
    const L = $('label'), put = t => { L.value = t; L.dispatchEvent(new Event('input', {bubbles: true})); };
    const boxAt = async (x, y, w, h) => { $('tBox').click(); dragBy(x, y, w, h); await sleep(50); };
    const [bx, by] = over(v11, 500, 560);
    await boxAt(bx, by, 110, 50);
    put('Top 500'); const oneLine = L.offsetHeight, freeShift = !keyOn('Enter', {shiftKey: true}, L) && vis(L);
    put('Top 500\nper request\nfrom 4 sources'); const threeLines = L.offsetHeight;
    ok('6.45 Shift+Enter keeps typing, and the box for typing grows', L.tagName === 'TEXTAREA' && freeShift && threeLines > oneLine * 2, L.tagName + ' ' + freeShift + ' ' + oneLine + ' ' + threeLines);
    if (STOP <= 6.43) return out();
    keyOn('Enter', {}, L); await sleep(900);
    const shp = () => JSON.parse(drawn()), tx = shp().find(s => s.t === 'text' && s.s.startsWith('Top 500')), tb = shp().filter(s => s.t === 'box').pop();
    ok('6.45 Enter finishes a label of three lines', !vis(L) && tx && tx.s === 'Top 500\nper request\nfrom 4 sources', JSON.stringify(tx));
    ok('6.45 the box grows to hold them, with the label in its middle', tb && tb.h === 112 && tb.w > 180 && Math.abs(tb.x + tb.w / 2 - tx.x) < 1 && Math.abs(tb.y + tb.h / 2 - tx.y) < 1, JSON.stringify([tb, tx]));
    $('tSelect').click(); const [mx, my] = over(v11, tx.x, tx.y), pair = () => shp().filter(s => s.s === tx.s || (s.t === 'box' && s.w === tb.w && s.h === tb.h));
    dragBy(mx, my, 20, 10); $('cRed').click(); await sleep(900); const g1 = pair(), dd = [20 / v11.k, 10 / v11.k];
    ok('6.45 a drag on a label moves its box too, and a color goes to both', g1.length === 2 && g1.every(s => s.c === 'red' && same([s.x, s.y], s.t === 'box' ? [tb.x + dd[0], tb.y + dd[1]] : [tx.x + dd[0], tx.y + dd[1]], 2)), JSON.stringify([tb, tx, g1]));
    keyOn('Delete'); await sleep(900); const g2 = pair().length; $('undo').click(); $('undo').click(); $('undo').click(); $('cInk').click(); await sleep(900);
    ok('6.45 Delete takes both, and Undo brings them back', g2 === 0 && JSON.stringify(pair()) === JSON.stringify([tb, tx]), g2 + ' ' + JSON.stringify(pair()));
    const [fx, fy] = over(v11, tb.x + tb.w / 2, tb.y + tb.h / 2), n0 = drawn();
    await boxAt(fx - 150, fy - 130, 300, 240); put('Stage 1'); keyOn('Enter', {}, L); await sleep(900);
    const title = () => shp().find(s => s.s === 'Stage 1'), t0 = title(), rest = () => JSON.stringify(shp().filter(s => s.s !== 'Stage 1')), r0 = rest(), [tx0, ty0] = over(await viewNow(), t0.x, t0.y);
    $('tSelect').click(); dragBy(tx0, ty0, 0, -90); await sleep(900);
    ok('6.45 the title of a frame drawn around a box stands above that box', bbox(t0).y + bbox(t0).h <= tb.y && shp().some(b => b.t === 'box' && holds(b, tb) && holds(b, bbox(t0))), JSON.stringify([t0, tb]));
    ok('6.45 the title of a frame moves alone', rest() === r0 && same([title().x - t0.x, title().y - t0.y], [0, -90 / v11.k], 2), JSON.stringify([t0, title(), shp()]));
    $('undo').click(); $('undo').click(); $('undo').click(); await sleep(900);
    ok('6.45 the drawing is back as it was', drawn() === n0, drawn());
    const opened = () => (vis(L) ? L.value : null), dbl = (x, y) => { pe('pointerdown', x, y); pe('pointerup', x, y); pe('pointerdown', x, y); pe('pointerup', x, y); cvs.dispatchEvent(new MouseEvent('dblclick', {clientX: x, clientY: y, bubbles: true, cancelable: true})); };
    const vs = await viewNow(), [ex, ey] = over(vs, tb.x + 2, tb.y + 2), [ix, iy] = over(vs, tb.x - 40, tb.y - 40), [ox, oy] = over(vs, tb.x + tb.w + 40, tb.y + tb.h + 40);
    $('tBox').click(); dbl(ex, ey); const byBox = opened(); keyOn('Escape', {}, L);
    ok('6.45 the Box tool does not keep a box from being opened', byBox === tx.s && $('tSelect').getAttribute('aria-pressed') === 'true', byBox);
    $('tText').click(); pe('pointerdown', ex, ey); pe('pointerup', ex, ey); const byText = opened(); keyOn('Escape', {}, L);
    ok('6.45 the Text tool opens the text of a box', byText === tx.s, byText);
    await boxAt(ix - 60, iy - 60, ox - ix + 120, oy - iy + 120); keyOn('Escape', {}, L); dbl(ex, ey); const inFrame = opened(); keyOn('Escape', {}, L);
    ok('6.45 a frame drawn later does not hide the box in it', inFrame === tx.s, inFrame);
    $('undo').click();
    // a frame with no room for a title grows up, and grows again when the title gets a second line
    const [qx, qy] = over(vs, tb.x, tb.y), frameOf = () => shapes().find(b => b.t === 'box' && b.w > tb.w && holds(b, tb)), stage2 = () => shapes().find(s => /^Stage 2/.test(s.s));
    await boxAt(qx - 14, qy - 14, tb.w * vs.k + 28, tb.h * vs.k + 28); const frameA = {...frameOf()}, inOrder = () => holds(frameOf(), bbox(stage2())) && bbox(stage2()).y + bbox(stage2()).h <= tb.y && Math.abs(frameOf().y + frameOf().h - frameA.y - frameA.h) < 1;
    put('Stage 2'); keyOn('Enter', {}, L); const frameB = {...frameOf()}, roomy = inOrder(); dbl(...over(vs, stage2().x, stage2().y)); put('Stage 2\nonline'); keyOn('Enter', {}, L);
    ok('6.45 a frame with no room for its title grows up', roomy && inOrder() && frameB.h > frameA.h && frameOf().h > frameB.h, JSON.stringify([frameA, frameB, frameOf(), stage2(), tb]));
    $('undo').click(); $('undo').click(); $('undo').click();
    const beforeFrames = B().shapes, mkText = (s, x, y) => ({t: 'text', c: 'ink', x, y, s, a: 'c'}), mkBox = (x, y, w, h) => ({t: 'box', c: 'ink', x, y, w, h}), mkArrow = (x1, x2) => ({t: 'arrow', c: 'ink', x1, y1: 240, x2, y2: 240});
    B().shapes = [mkBox(100, 200, 200, 80), mkText('Retrieval', 200, 240), mkBox(420, 200, 200, 80), mkText('Ranker', 520, 240), mkArrow(308, 412), mkBox(60, 130, 600, 200), mkText('Online', 360, 155), mkBox(760, 200, 160, 80), mkText('Auction', 840, 240), mkArrow(662, 755)];
    const toldArrows = boardText(); B().shapes = beforeFrames;
    ok('6.45 Claude reads the arrows between the boxes of a frame, and the arrow from the frame', /Arrows between labeled boxes: Retrieval -> Ranker; Online -> Auction\./.test(toldArrows), toldArrows);
    pe('pointerdown', ix, iy); pe('pointermove', ox, oy); pe('pointerup', ox, oy); $('cGreen').click(); const green = shapes().filter(s => s.c === 'green').map(s => s.t).join();
    ok('6.45 a drag from an empty place selects what it goes around', green === 'box,text', green);
    $('undo').click(); $('cInk').click(); await sleep(900);
    ok('6.45 and all of it can be undone', drawn() === n0, drawn());
    cvs.dispatchEvent(new MouseEvent('dblclick', Object.assign({bubbles: true, cancelable: true}, (([x, y]) => ({clientX: x, clientY: y}))(over(await viewNow(), tb.x + 8, tb.y + 8)))));
    ok('6.45 a double-click on a box opens its own label', vis(L) && L.value === tx.s, L.value);
    keyOn('Escape', {}, L); await sleep(50);
    $('tText').click(); pe('pointerdown', X, Y + 200); pe('pointerup', X, Y + 200); put('p99 under 100 ms\nfor 100 ads'); keyOn('Escape', {}, L); await sleep(900);
    ok('6.45 Escape finishes and keeps the text', shp().some(s => s.s === 'p99 under 100 ms\nfor 100 ads' && s.a === 'l'), drawn());

    // the cursor stays in view while a text grows past the edge, and the frame of the board does not scroll
    const w0 = await viewNow(), n1 = drawn(), W = $('wrap'), gap = () => { const a = L.getBoundingClientRect(), b = W.getBoundingClientRect(); return [b.right - a.right, b.bottom - a.bottom]; };
    $('tText').click(); pe('pointerdown', w0.left + w0.w - 60, w0.top + w0.h - 80); pe('pointerup', w0.left + w0.w - 60, w0.top + w0.h - 80);
    put('a line that is longer than the room\nand one more\nand one more\nand one more'); L.setSelectionRange(35, 35); L.dispatchEvent(new Event('input', {bubbles: true})); const g3 = gap();
    L.setSelectionRange(L.value.length, L.value.length); L.dispatchEvent(new Event('input', {bubbles: true})); const g4 = gap();
    ok('6.45 the board moves with a text that grows past the edge', g3[0] >= 0 && g4[1] >= 0 && W.scrollLeft === 0 && W.scrollTop === 0, JSON.stringify([g3, g4, W.scrollLeft, W.scrollTop]));
    put(''); keyOn('Enter', {}, L); await sleep(900);
    ok('6.45 an empty text leaves nothing', drawn() === n1, drawn());

    // the picture for Claude holds the whole drawing, also what is out of view
    $('zoomNow').click(); wheel(X, Y, {deltaX: 2000, deltaY: 100}); await boxAt(X, Y, 150, 60); put('Auction'); keyOn('Enter', {}, L); await sleep(50);
    window.__dict.say('The auction comes last.');
    window.__replies.push('And the price?\n@@STATE\n{"phase":"Training data","end":false,"diagram":"Four boxes","note":"added the auction"}');
    $('send').click(); await sleep(700);
    const cw = lastCall();
    ok('6.45 the lines of a label go to Claude with a slash', cw.opts.images === 1 && youTurn(cw).includes('Its typed text (a slash marks a new line): "Retrieval", "Ranker", "Top 500 / per request / from 4 sources", "p99 under 100 ms / for 100 ads", "Auction".'), youTurn(cw));
    // drawn again here: to decode the picture in the message would use 10 to 30 seconds of the page's time
    const pc = document.createElement('canvas'), pic = window.boardCanvas(); pc.width = pic.width; pc.height = pic.height; const pg = pc.getContext('2d', {willReadFrequently: true}); pg.drawImage(pic, 0, 0);
    const inkIn = (x0, x1) => { const d = pg.getImageData(x0, 0, x1 - x0, pc.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) n++; return n; };
    ok('6.45 the picture holds the whole drawing in about a megapixel', pc.width > 1000 && pc.width <= 1568 && pc.width * pc.height <= 1.24e6 && inkIn(0, 0.1 * pc.width | 0) > 20 && inkIn(0.9 * pc.width | 0, pc.width) > 20, pc.width + 'x' + pc.height + ' ' + inkIn(0, 0.1 * pc.width | 0) + ' ' + inkIn(0.9 * pc.width | 0, pc.width));
    keyOn('!', {code: 'Digit1', shiftKey: true}); await sleep(50);
    if (STOP <= 6.45) return out();

    // the interviewer's voice: each reply is read aloud in the persona's voice; while it speaks, the microphone waits
    const enter = (target = $('answer')) => target.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
    const lastLine = () => window.__tts.lines[window.__tts.lines.length - 1] || {};
    const MV = IVS[0].settings;
    ok('6.5 nothing spoken with the voice off', window.__tts.lines.length === 0, window.__tts.lines.length);
    $('voice').click(); await sleep(50);
    ok('6.5 voice on and saved, silent while the microphone is on', $('voice').getAttribute('aria-pressed') === 'true' && localStorage.getItem('mock-room-voice') === '1' && window.__tts.lines.length === 0 && window.__dict.state === 'listening', window.__tts.lines.length + ' ' + window.__dict.state);
    window.__tts.hold = true;
    window.__dict.say('Labels come from conversions in the attribution window.');
    window.__replies.push('Which window, and why?\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":"window"}');
    const starts0 = window.__dict.starts;
    enter(); await sleep(700);
    ok('6.5 reply read in the persona voice', lastLine().text === 'Which window, and why?' && lastLine().voice === MV.voice && lastLine().rate === Number(MV.voice_rate) && lastLine().language === 'en', JSON.stringify(lastLine()));
    ok('6.5 microphone waits while the interviewer speaks', window.__dict.state === 'idle' && window.__dict.starts === starts0 && $('talk').getAttribute('aria-pressed') === 'true' && /Paused/.test($('talk').textContent) && /Morgan is speaking\. Wait, or press Enter to answer now\./.test($('keys').textContent), window.__dict.state + ' | ' + $('talk').textContent + ' | ' + $('keys').textContent);
    ok('6.5 Stop voice shown while speaking', window.__tts.state === 'speaking' && vis($('hush')), window.__tts.state);
    if (STOP <= 6.5) return out();
    enter(); await sleep(150);
    ok('6.6 Enter stops the voice and listens', window.__tts.state === 'idle' && window.__tts.stops >= 1 && window.__dict.state === 'listening' && !vis($('hush')), window.__tts.state + ' ' + window.__dict.state);
    window.__dict.say('Seven days, then a day-one split.');
    window.__replies.push('Why split at day one?\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":"split"}');
    enter(); await sleep(700);
    $('hush').click(); await sleep(50);
    ok('6.6 Stop voice ends the reading, the voice stays on', window.__tts.state === 'idle' && !vis($('hush')) && $('voice').getAttribute('aria-pressed') === 'true', window.__tts.state);
    enter(); await sleep(150);
    window.__dict.say('Because most conversions arrive on day one.');
    window.__replies.push('Okay. What about the rest?\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":"day one"}');
    enter(); await sleep(700);
    window.__tts.viewerStop(); await sleep(50);
    ok('6.6 the platform Stop turns the voice off for this view', $('voice').getAttribute('aria-pressed') === 'false' && localStorage.getItem('mock-room-voice') === '1' && /Press Voice to hear Morgan again/.test($('keys').textContent), $('keys').textContent);
    const nl = window.__tts.lines.length;
    $('voice').click(); await sleep(50);
    ok('6.6 Voice again reads the latest words', window.__tts.lines.length === nl + 1 && lastLine().text === 'Okay. What about the rest?' && window.__tts.state === 'speaking', JSON.stringify(lastLine()));
    window.__tts.hold = false;
    enter(); await sleep(150);
    ok('6.6 Enter listens again', window.__dict.state === 'listening' && window.__tts.state === 'idle', window.__dict.state);

    // the interviewer has finished: the room listens again by itself. Where the platform wants a press, any key or click will do
    const D = window.__dict, V = window.__tts, micNow = () => [D.state, $('talkTxt').textContent, $('keys').textContent, 'starts ' + D.starts, 'refused ' + D.refused].join(' | ');
    const round = async (said, reply) => { D.say(said); window.__replies.push(reply.error ? reply : reply + '\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":""}'); await sleep(1600); enter(); await sleep(700); };
    V.hold = true; D.strict = false;
    await round('Day one holds most of them.', 'And the late ones?');
    const wait67 = D.state === 'idle' && V.state === 'speaking'; V.finish(); await sleep(60);
    ok('6.7 when the interviewer has finished, the room listens again', wait67 && D.state === 'listening' && $('talkTxt').textContent === 'Listening', micNow());
    const n67 = window.__calls.length; enter(); await sleep(150);
    ok('6.7 an Enter out of habit just then ends no turn', window.__calls.length === n67 && D.state === 'listening' && /Listening\. Speak, then press Enter\./.test($('keys').textContent), micNow());
    await sleep(1600); D.strict = true; enter(); await sleep(200);
    ok('6.7 an Enter with nothing said keeps listening', window.__calls.length === n67 && D.state === 'listening' && /Nothing to send yet/.test($('keys').textContent), micNow());
    D.strict = true; await sleep(5000);                        // the flash clears
    await round('The late ones get a correction.', 'Which one?'); const r67 = D.refused; V.finish(); await sleep(60);
    ok('6.7 where the platform wants a press, the room asks for it', D.state === 'idle' && D.refused === r67 + 1 && $('talkTxt').textContent === 'Your turn' && $('keys').classList.contains('turn') && /Press any key or click, then speak/.test($('keys').textContent), micNow());
    if (STOP <= 6.7) return out();
    keyOn('Shift'); await sleep(40); const still = D.state; keyOn('b'); await sleep(60);
    ok('6.7 any key starts it, and keeps its own meaning', still === 'idle' && D.state === 'listening' && $('tBox').getAttribute('aria-pressed') === 'true' && !$('keys').classList.contains('turn'), still + ' ' + micNow());
    await round('A model of the delay.', 'How is it trained?'); V.finish(); await sleep(60);
    pe('pointerdown', X, Y); pe('pointerup', X, Y); await sleep(60);
    ok('6.7 a click on the board starts it too', D.state === 'listening', micNow());
    await round('On the delays we saw.', 'Okay. How long do you wait?'); $('hush').click(); await sleep(60);
    ok('6.7 after Stop voice it is the candidate\'s turn at once', V.state === 'idle' && D.state === 'listening', micNow());
    // no reply came, so there is nothing to answer yet; a retry is read aloud again, and then the room listens
    await round('Seven days.', {error: {code: 'rate_limited', message: 'limit', reason: 'usage_limit'}}); const s67 = D.starts; await sleep(200);
    ok('6.7 after an error the microphone waits', D.state === 'idle' && D.starts === s67 && /usage limit/.test(lastText('#log .err')), micNow());
    $('talk').click(); await sleep(60); D.strict = false; const heard67 = D.state, l67 = V.lines.length;
    window.__replies.push('And after seven days?\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":""}'); qa('#log .err button').pop().click(); await sleep(700);
    ok('6.7 the reply to a retry is read aloud, with the microphone off', heard67 === 'listening' && V.lines.length === l67 + 1 && lastLine().text === 'And after seven days?' && D.state === 'idle', heard67 + ' ' + micNow());
    $('pause').click(); V.finish(); await sleep(60); const paused67 = D.state; $('pause').click(); await sleep(60);
    ok('6.7 a paused clock keeps the microphone off, and the clock going on turns it on', paused67 === 'idle' && D.state === 'listening', paused67 + ' ' + micNow());
    // the platform can end the listening too. Talk stays on, except after the platform's own Stop
    D.strict = true; D.end('upstream_error'); await sleep(60); const fail67 = micNow(); keyOn('x'); await sleep(60);
    ok('6.7 after a failure in the middle of a turn, any key goes on', /^idle \| Your turn \| The microphone stopped\. Press any key or click, then go on\./.test(fail67) && D.state === 'listening', fail67 + ' || ' + micNow());
    D.late = true; D.end('hidden'); await sleep(60); const gone67 = micNow(); document.dispatchEvent(new Event('visibilitychange')); await sleep(100); const back67 = micNow();
    pe('pointerdown', X, Y); pe('pointerup', X, Y); await sleep(60);
    ok('6.7 a page that is back from being hidden asks for a press too', /^idle \| Paused/.test(gone67) && /^idle \| Your turn \| Your turn\. Press any key/.test(back67) && D.state === 'listening', [gone67, back67, micNow()].join(' || '));
    D.end('viewer_stopped'); await sleep(60); const off67 = micNow(); document.dispatchEvent(new Event('visibilitychange')); await sleep(60);
    ok('6.7 the platform\'s own Stop turns Talk off', /^idle \| Talk/.test(off67) && micNow() === off67, off67 + ' || ' + micNow());
    // "pause" turns Talk off, also while the room asks for a press, and then a key starts nothing
    $('talk').click(); await sleep(60); D.end('upstream_error'); await sleep(60); const ask67 = micNow(); type('pause'); $('send').click(); await sleep(100); keyOn('x'); await sleep(60);
    ok('6.7 after "pause" no press starts the microphone', /^idle \| Your turn/.test(ask67) && /^idle \| Talk/.test(micNow()), ask67 + ' || ' + micNow());
    $('pause').click(); $('talk').click(); await sleep(60);
    V.hold = false; $('tSelect').click();
    await sleep(5000);                                         // the flash above clears

    $('talk').click(); await sleep(150);
    ok('7 talk off', window.__dict.state === 'idle' && $('talk').getAttribute('aria-pressed') === 'false' && /Ctrl\+Enter/.test($('keys').textContent), window.__dict.state);
    window.__replies.push('Okay. How do you handle late conversions?\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":"labels from purchases"}');
    await sendText('Labels come from purchase events joined to impressions.', 1200);
    const c4 = lastCall();
    ok('7 with Talk off the reply is read, and the microphone stays off', /How do you handle late conversions/.test(lastLine().text) && window.__tts.state === 'idle' && window.__dict.state === 'idle', lastLine().text + ' ' + window.__dict.state);
    ok('7 diagram description replayed', c4 && c4.input.some(t => t.content.includes('as you described them then: Boxes: request')));
    ok('7 no images re-sent', c4 && c4.opts.images === 0);

    window.__replies.push('Think about when the label is final.\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":"needed a hint on delay"}');
    $('hint').click(); await sleep(600);
    const c5 = lastCall();
    ok('8 hint call counts', c5 && c5.input[c5.input.length - 1].content.includes('counting this one: 1 of 1'), c5 && c5.input[c5.input.length - 1].content.slice(-200));
    ok('8 hint button disabled', $('hint').disabled, $('hint').textContent);

    const n = window.__calls.length;
    type('time?'); $('send').click(); await sleep(100);
    ok('9 time? answered locally', window.__calls.length === n && /Time used: /.test(lastText('#log .msg.note')), lastText('#log .msg.note'));
    type('pause'); $('send').click(); await sleep(100);
    ok('9 pause pauses', /Resume the clock/.test($('pause').textContent) && /paused/.test($('clockOf').textContent), $('clockOf').textContent);
    $('pause').click(); await sleep(100);
    ok('9 resume works', /Pause the clock/.test($('pause').textContent));

    window.__skew += 4.5 * 60000; await sleep(2500);
    ok('10 idle nudge', /Take your time/.test(lastText('#log .msg.clock')), lastText('#log .msg.clock'));
    ok('10 the room\'s own line is read too', /Take your time/.test(lastLine().text) && lastLine().voice === MV.voice, JSON.stringify(lastLine()));

    window.__skew += 28 * 60000; await sleep(3500);
    const clocks = qa('#log .msg.clock').map(e => e.textContent).join(' | ');
    ok('11 area over to features', /move on to features/.test(clocks), clocks);
    ok('11 five left line', /five minutes left\. Let's use them on features, modeling, evaluation and deep dives\./.test(clocks), clocks);
    ok('11 clock marked late', $('clock').classList.contains('late'));

    window.__skew += 5 * 60000; await sleep(2500);
    ok('12 time up line', /We are at time/.test(lastText('#log .msg.clock')), lastText('#log .msg.clock'));
    ok('12 phase is questions', nowPhase() === 'Questions for Morgan', nowPhase());
    window.__replies.push({error: {code: 'rate_limited', message: 'limit', reason: 'usage_limit'}});
    await sendText('What does your team work on?');
    ok('12 usage limit message', /usage limit/.test(lastText('#log .err')), lastText('#log .err'));
    const retry = qa('#log .err button').pop();
    ok('12 retry offered', !!retry && retry.textContent === 'Retry');
    window.__replies.push('We build the ranking models for ads. Thanks, that is time.\n@@STATE\n{"phase":"Evaluation","end":true,"diagram":"","note":""}');
    window.__tts.hold = true;
    retry.click(); await sleep(700);
    ok('12 Stop voice still shown after the end', window.__tts.state === 'speaking' && vis($('hush')) && /Thanks, that is time/.test(lastLine().text), window.__tts.state);
    $('hush').click(); await sleep(50);
    window.__tts.hold = false;
    ok('12 phase stays last after time up', nowPhase() === 'Questions for Morgan', nowPhase());
    ok('12 ended by state', /The interview is over/.test($('log').textContent));
    ok('12 composer hidden after end', !vis($('composer')));
    ok('12 last turns valid', window.__calls.every(c => c.input[0].role === 'user' && c.input[c.input.length - 1].role === 'user'));
    if (STOP <= 12) return out();

    // the log: one file per finished session, from a button in the side panel and one below the feedback. This session has no feedback yet
    const F = window.__down.files, dataOf = f => JSON.parse(/\n<!-- mock-log (\{[^<>]*\}) -->\n$/.exec(f.data)[1]), t0Log = new Date(saved().t0);
    const localLog = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0'), String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0')].join('-');
    const sideNow = () => [$('toLog').disabled, $('toLog').textContent, vis($('logNote')) ? $('logNote').textContent : ''].join(' | ');
    ok('12 the log can be saved as soon as the interview is over', vis($('toLog')) && sideNow() === 'false | Save to the log | ', sideNow());
    window.__down.fail = 'declined'; $('toLog').click(); await sleep(60);
    ok('12 a save that is declined says so, and the button waits for a press', F.length === 0 && window.__down.fromClick.join() === 'true' && sideNow() === 'false | Save to the log | Not saved. Press the button again to save it.', sideNow());
    $('toLog').click(); const midLog = $('toLog').disabled; await sleep(60);
    const f12 = F[0] || {filename: '', data: ''}, d12 = f12.data ? dataOf(f12) : {};
    ok('12 the file is saved straight from the click, and named after the session', F.length === 1 && midLog && window.__down.fromClick.join() === 'true,true' && f12.filename === 'mock-' + localLog(t0Log) + '-q01-morgan.md' && sideNow() === 'false | Save to the log again | Saved as ' + f12.filename + ' in your downloads. To add it to mock/logs, tell Claude Code: "collect the mock logs".', f12.filename + ' ' + sideNow());
    ok('12 a log without feedback says so', f12.data.startsWith('# Mock interview: Q01 ' + QS[0].title + '\n') && f12.data.includes('- Interviewer: Morgan, the depth prober\n- Signal: no feedback\n') && f12.data.includes('## Feedback\n\nNo feedback was written for this session.\n') && d12.signal === '', f12.data.slice(0, 400));
    const said12 = saved().log.filter(m => !m.hint && m.text).map(m => m.text), miss12 = said12.filter(t => !f12.data.includes(t));
    ok('12 the log holds every word that was said, with its time', said12.length > 20 && !miss12.length && /\n\[00:00\] Morgan: Hi, I'm Morgan/.test(f12.data) && /\n\[\d\d:\d\d\] Candidate \(spoken\): Seven days, then a day-one split\./.test(f12.data) && /Morgan \(on the clock\): /.test(f12.data), said12.length + ' | ' + miss12.join(' / '));
    ok('12 the log holds the notes of the interviewer and the time per part', saved().notes.filter(n => n.note).every(n => f12.data.includes(', ' + n.phase + '] ' + n.note)) && /## Time per part\n\n- Problem navigation \d\d:\d\d of 8 min\n/.test(f12.data), f12.data.slice(-600, -300));
    ok('12 the log holds the board, as words and as a picture', f12.data.includes('## Board\n\nIts typed text') && f12.data.includes('"Retrieval"') && d12.board === window.boardCanvas().toDataURL('image/png'), String(d12.board).slice(0, 60));

    window.__jsonFail = {code: 'rate_limited', message: 'limit', reason: 'usage_limit'};
    qa('#log button').find(b => /Get feedback/.test(b.textContent)).click();
    await sleep(600);
    const fail13 = qa('#fb .bar button').map(b => b.textContent + (b.disabled || !vis(b) ? ' (off)' : '')).join(' | '); qa('#fb .bar .toLog')[0].click(); await sleep(60);
    ok('13 when the feedback fails, the log can still be saved there', /usage limit/.test(lastText('#fb .err')) && fail13 === 'Try again | Save to the log again | Back to the transcript' && F.length === 2 && F[1].data === f12.data && /^Saved as /.test(lastText('#fb > p[role=status]')), fail13 + ' ' + F.length);
    F.pop(); window.__json.length = 0;
    qa('#fb .bar button').find(b => b.textContent === 'Try again').click(); await sleep(600);
    ok('13 feedback json call', window.__json.length === 1 && window.__json[0].opts.modelTier === 'complex', JSON.stringify(window.__json[0] && window.__json[0].opts));
    ok('13 feedback uses full md', window.__json[0] && window.__json[0].input.includes('## Topics cited') && window.__json[0].input.includes('#### Reference for a deep dive') && window.__json[0].input.includes('=== THE TRANSCRIPT ===') && window.__json[0].input.includes('drew pipeline'));
    // two areas, then one row per success indicator
    const inds = window.MOCK.look.indicators.length, want13 = ['Deep', 'Thin', ...Array.from({length: inds}, (_, i) => ['Solid', 'Thin', 'Missing'][i % 3])];
    ok('13 feedback rendered', vis($('fb')) && qa('#fb .lv').length === 2 + inds && /Gaps/.test($('fb').textContent), $('fb').textContent.slice(0, 200));
    ok('13 level pills', qa('#fb .lv .pill').map(e => e.className).join(' ') === want13.map(c => 'pill ' + c).join(' ') && /What to say: Check predicted/.test($('fb').textContent), qa('#fb .lv .pill').map(e => e.className).join(' '));
    ok('13 final board goes with the feedback call', window.__json[0] && window.__json[0].opts.images === 1 && window.__json[0].input.includes('drawing board at the end of the session is attached') && window.__json[0].input.includes('Candidate (spoken)'), JSON.stringify(window.__json[0] && window.__json[0].opts));
    ok('13 feedback shows the board, the board pane is hidden', qa('#fb img.fbboard').length === 1 && !vis($('board')));
    if (STOP <= 13) return out();

    // the feedback page has the button too, first in its bar, and the log then holds the feedback
    const barOf = () => qa('#fb .bar button'), told = () => lastText('#fb > p[role=status]');
    ok('13 the button is first below the feedback, and new feedback needs a new save', barOf()[0].textContent === 'Save to the log' && !barOf()[0].disabled && sideNow() === 'false | Save to the log | ', barOf().map(b => b.textContent).join(' | ') + ' || ' + sideNow());
    window.__down.fail = 'rate_limited'; barOf()[0].click(); await sleep(60); const busy13 = told();
    barOf()[0].click(); await sleep(60);
    const f13 = F[1] || {filename: '', data: ''}, d13 = f13.data ? dataOf(f13) : {};
    ok('13 the message stands below the bar', /^Not saved: too many saves just now\./.test(busy13) && told() === 'Saved as ' + f12.filename + ' in your downloads. To add it to mock/logs, tell Claude Code: "collect the mock logs".' && barOf()[0].textContent === 'Save to the log again' && !vis($('logNote')), busy13 + ' || ' + told());
    ok('13 the log holds the feedback', f13.filename === f12.filename && f13.data.includes('- Signal: hire\n') && f13.data.includes('### Areas\n- Problem navigation: Deep. Factored the bid.') && f13.data.includes('### Red flags\n- ') && f13.data.includes('What to say: Check predicted against actual spend by decile.') && f13.data.includes('### Practice next\nEvaluation drills --> then A/B tests.') && !/undefined|\[object/.test(f13.data) && d13.signal === 'hire' && d13.practice === 'Evaluation drills --> then A/B tests.', f13.data.slice(0, 500));
    ok('13 the saved mark is kept with the session', !!saved().logged, saved().logged);
    if (STOP <= 13.5) { barOf()[0].scrollIntoView({block: 'center'}); return out(); }

    location.hash = 'questions'; await sleep(300);
    ok('14 pick view', /Live mock interviews/.test($('log').textContent));
    const s14 = saved(); delete s14.view; localStorage.setItem('mock-room-v1-q01', JSON.stringify(s14));      // a session from before the board had a view
    location.hash = 'q01'; await sleep(300);
    ok('14 restored ended session', /The interview is over/.test($('log').textContent) && /Show the feedback/.test($('log').textContent), $('log').textContent.slice(-200));
    ok('14 board restored', vis($('board')) && !$('clear').disabled && $('undo').disabled, $('clear').disabled + ' ' + $('undo').disabled);
    const v14 = await viewNow();
    ok('14 an older board opens with the whole drawing in view', allIn(v14) && !vis($('back')), JSON.stringify(v14));
    qa('#log button').find(b => /Show the feedback/.test(b.textContent)).click(); await sleep(200);
    ok('14 saved feedback shows', vis($('fb')) && /Calibration/.test($('fb').textContent));
    if (STOP <= 14) return out();

    // each question with each interviewer: a new session shows their name, open line, hints and voice, and a time plan that fits the question
    const startBtn = () => qa('#log button').find(b => /Start the interview/.test(b.textContent));
    const start = async (x, k) => {
      if (location.hash !== '#' + x.id) { location.hash = x.id; await sleep(200); }
      if (!startBtn()) { $('fresh').click(); $('fresh').click(); await sleep(150); }
      window.__ivPick = k;
      startBtn().click(); await sleep(150);
    };
    for (const x of QS) {
      for (let k = 0; k < IVS.length; k++) {
        const iv = IVS[k], st = iv.settings, miss = [];
        await start(x, k);
        const open = iv.lines.open.replace('{prompt}', x.prompt), max = Number(st.hints_per_area);
        if (!$('who').textContent.startsWith('Interviewer: ' + iv.name + '.')) miss.push('who: ' + $('who').textContent);
        if (!lastText('#log .msg.them').includes(open)) miss.push('open line');
        if (leaks(x, open).length) miss.push('the opening gives away: ' + leaks(x, open).join(' | '));
        const names = qa('#phases .row span:first-child').map(e => e.textContent), mins = qa('#phases .row span:last-child').map(e => Number((e.textContent.match(/([\d.]+) min$/) || [])[1]));
        const own = x.plan.length ? [...x.plan, iv.plan[iv.plan.length - 1]] : null;      // the question's own time plan, if it sets one
        const want = own ? own.map(p => p.phase) : [...x.areas.map(a => a.name), 'Deep dives', 'Questions for ' + iv.name];
        if (names.join() !== want.join()) miss.push('phases: ' + names.join());
        if (mins.reduce((a, b) => a + b, 0) !== Number(st.length_minutes)) miss.push('minutes: ' + mins.join());
        // the minutes of an area that this question lacks go to its areas after the first one; every other phase keeps its own
        const set = n => iv.plan.find(p => p.phase === n).minutes, later = x.areas.slice(1).map(a => a.name);
        if (own ? own.some((p, i) => mins[i] !== p.minutes) : names.some((n, i) => (later.includes(n) ? mins[i] < set(n) : mins[i] !== set(n)))) miss.push('the wrong phase changed: ' + mins.join());
        if (max ? $('hint').textContent !== 'Ask for a hint (' + max + ' left here)' : !($('hint').disabled && $('hint').textContent === iv.name + ' gives no hints')) miss.push('hint: ' + $('hint').textContent);
        const mine = st.voice.split(', ').find(v => VOICES.includes(v) || window.__own.list.some(o => o.name === v));
        if (lastLine().text !== open || lastLine().voice !== mine || lastLine().rate !== Number(st.voice_rate) || !!lastLine().own !== !VOICES.includes(mine)) miss.push('voice: ' + JSON.stringify(lastLine()).slice(0, 120));
        ok('15 ' + x.id + ' ' + iv.name + ' (' + st.voice + ', ' + st.voice_rate + '; ' + mins.join(' ') + ')', !miss.length, miss.join('; '));
      }
    }

    // the second question: the interviewer reads its text and its plan, and feedback names its areas
    const x2 = QS[1], extra = x2.areas.map(a => a.name).filter(n => !QS[0].areas.some(a => a.name === n));
    await start(x2, 8);
    window.__replies.push('Go ahead.\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":""}');
    await sendText('Do users go there now, or later?');
    const cq = lastCall();
    ok('16 the call holds this question and its plan', cq.input[0].content.includes(x2.brief) && !cq.input[0].content.includes('#### Reference for a deep dive') && extra.every(n => cq.input[0].content.includes(' | ' + n + ' | ') && cq.input[cq.input.length - 1].content.includes(n + ' ')), cq.input[cq.input.length - 1].content);
    ok('16 phase moved by state', nowPhase() === 'Training data' && qa('#phases li.done').length === 1, nowPhase());
    await sendText('end');
    const fq = window.__json[window.__json.length - 1].input;
    ok('16 no signals in the feedback of a question without them', !x2.signals.length && !fq.includes('"signals"') && !/Signals for this question/.test($('fb').textContent), fq.slice(-300));
    // what every question reports: the use of time, the success indicators, and the red flags that showed
    const look = window.MOCK.look, rows16 = qa('#fb .lv'), fb16 = $('fb').textContent;
    ok('16 each reply reads what every interviewer looks for, without its feedback part', cq.input[0].content.includes(look.brief) && look.md.includes('## In the feedback') && !look.brief.includes('## In the feedback') && !cq.input[0].content.includes('## In the feedback'), look.brief.slice(-200));
    ok('16 the feedback asks for the use of time, the ' + look.indicators.length + ' indicators and the ' + look.flags.length + ' red flags', fq.includes(look.md) && fq.includes('"time": ') && fq.includes('(' + look.indicators.join('; ') + '), in this order') && fq.includes('(' + look.flags.join('; ') + ') that the transcript shows') && /Problem navigation \d+:\d\d of \d+ min/.test(fq) && /Deep dives not reached of 10 min/.test(fq), fq.slice(-1500));
    ok('16 the feedback shows them', fb16.includes('Use of time: The full design stood') && rows16.length === 2 + look.indicators.length && look.indicators.every((n, i) => rows16[2 + i].textContent.startsWith(n)) && fb16.includes(look.flags[3]) && fb16.includes('Instead: Check the calibration too.'), rows16.length + ' ' + fb16.slice(0, 500));
    ok('16 the feedback reads this question and names its areas', window.__json.length === 2 && fq.includes(x2.md) && !fq.includes(QS[0].title) && fq.includes("(" + x2.areas.map(a => a.name).join(', ') + '). "indicators" has'), window.__json.length + ' ' + fq.slice(-300));

    // the copied text holds them too; a round without a red flag says so; feedback saved before they existed still opens
    const copied = async () => {
      let text = '';
      Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: async s => { text = s; }}});
      qa('#fb button').find(b => b.textContent === 'Copy feedback').click(); await sleep(100);
      return text;
    };
    const cp16 = await copied();
    ok('16 the copied feedback holds them', cp16.includes('Use of time: The full design stood') && cp16.includes('## Success indicators\n- ' + look.indicators[0] + ': Shown.') && cp16.includes('## Red flags\n- ' + look.flags[3] + ' (when: At 31:00) Instead: Check the calibration too.') && !cp16.includes('undefined'), cp16.slice(0, 600));
    window.__noflags = true;
    qa('#fb button').find(b => b.textContent === 'Write it again').click(); await sleep(600);
    const none = $('fb').textContent, cpNone = await copied();
    window.__noflags = false;
    ok('16 a round without a red flag says so', /Red flagsNone\./.test(none) && !look.flags.some(n => none.includes(n)) && cpNone.includes('## Red flags\nNone.\n'), none.slice(0, 600));
    const freshOf = () => qa('#fb .bar button').pop();
    freshOf().click(); $('fresh').click(); await sleep(50); const ask16 = freshOf().textContent + ' / ' + $('fresh').textContent, on16 = vis($('fb')); await sleep(4200);
    ok('16 a new session asks first when the log is not saved', ask16 === 'Not in the log yet. Press again to discard it / Not in the log yet. Press again to discard it' && on16 && freshOf().textContent + $('fresh').textContent === 'New sessionNew session', ask16 + ' | ' + freshOf().textContent);
    qa('#fb .bar .toLog')[0].click(); await sleep(60); const f16 = F[F.length - 1], logs16 = F.length;
    ok('16 the log of a question without its own signals and of a round without a red flag', logs16 === 3 && /-q02-[a-z]+\.md$/.test(f16.filename) && f16.data.includes('### Red flags\nNone.\n') && !f16.data.includes('Signals for this question') && f16.data.includes('## Board\n\nNothing was drawn.') && dataOf(f16).board === '', f16.filename + ' ' + logs16);
    location.hash = 'questions'; await sleep(200);
    const key16 = 'mock-room-v1-' + x2.id, was16 = JSON.parse(localStorage.getItem(key16));
    ['time', 'indicators', 'red_flags'].forEach(k => delete was16.fb[k]);
    localStorage.setItem(key16, JSON.stringify(was16));
    location.hash = x2.id; await sleep(300);
    if (!vis($('fb'))) { $('end').click(); await sleep(300); }
    const older = $('fb').textContent, cpOld = await copied();
    ok('16 feedback saved before they existed still opens', vis($('fb')) && qa('#fb .lv').length === 2 && older.includes('Solid design.') && !/Use of time|Success indicators|Red flags|undefined/.test(older + cpOld) && cpOld.includes('## Strengths'), older.slice(0, 400));

    location.hash = 'questions'; await sleep(200);
    const odd16 = JSON.parse(localStorage.getItem(key16)); Object.assign(odd16.fb, {areas: {a: 1}, strengths: 'many', gaps: [null, {point: 'Labels'}]}); odd16.logged = null;
    localStorage.setItem(key16, JSON.stringify(odd16)); location.hash = x2.id; await sleep(300);
    const n16 = F.length; $('toLog').click(); await sleep(60);
    ok('16 feedback in an odd shape can still be saved', F.length === n16 + 1 && F[n16].data.includes('- Labels') && /^Saved as /.test($('logNote').textContent), sideNow());
    F.pop();

    // a question with its own signals: the feedback asks for one entry per signal, shows each one, and copies them
    const row1 = 2 + look.indicators.length;      // the signals come after the areas and the indicators
    for (const x of QS.filter(x => x.signals.length)) {
      await start(x, 0);
      window.__replies.push('Go ahead.\n@@STATE\n{"phase":"Problem navigation","end":false,"diagram":"","note":""}');
      await sendText('Let me start with the goal.');
      await sendText('end');
      const f = window.__json[window.__json.length - 1].input, rows = qa('#fb .lv');
      ok('17 ' + x.id + ' the feedback asks for its ' + x.signals.length + ' signals', f.includes(x.md) && f.includes('"signals": [{"name": "' + x.signals[0] + '"') && f.includes('(' + x.signals.join('; ') + '), in this order'), f.slice(-400));
      ok('17 ' + x.id + ' each signal is shown', rows.length === row1 + x.signals.length && x.signals.every((n, i) => rows[row1 + i].textContent.startsWith(n)) && rows[row1].querySelector('.pill').className === 'pill Solid' && qa('#fb h3').some(h => h.textContent === 'Signals for this question'), rows.length + ' ' + $('fb').textContent.slice(0, 300));
    }
    if (STOP <= 17) return out();
    qa('#fb .bar .toLog')[0].click(); await sleep(60); const f17 = F[F.length - 1]; freshOf().click(); await sleep(150);
    ok('17 the log holds the signals, and once it is saved a new session starts at once', f17.data.includes('### Signals for this question\n- ') && !!startBtn(), f17.data.slice(0, 300));

    // a question with its own time plan: the clock line gives the general part its minutes, then says to push to the focus
    const clock = () => { const c = lastCall().input; return c[c.length - 1].content; };
    for (const x of QS.filter(x => x.plan.length)) {
      await start(x, 0);
      const p = x.plan.find(p => p.general);
      const reply = () => window.__replies.push('Go on.\n@@STATE\n{"phase":"' + p.phase + '","end":false,"diagram":"","note":""}');
      reply(); await sendText('Let me start with the goal.');
      reply(); await sendText('First the general system.');
      ok('18 ' + x.id + ' the general part gets its minutes', nowPhase() === p.phase && clock().includes('gets at most ' + p.general + ' min'), clock());
      window.__skew += (p.general + 0.5) * 60000;
      reply(); await sendText('And one more detail.');
      ok('18 ' + x.id + ' then the clock says to push to the focus', clock().includes('push to the focus of the question now') && !clock().includes('OVER BUDGET'), clock());
    }

    // a session saved when the opening was a phase of its own: it opens again, and each phase keeps its time and its hints
    for (const [what, phase, spent, want] of [['in its features', 3, {0: 240000, 1: 180000, 2: 300000}, 'Features'], ['at its end', 8, {0: 240000, 1: 180000, 2: 300000, 3: 60000}, 'Questions for Morgan']]) {
      await start(QS[1], 0);
      location.hash = 'questions'; await sleep(200);
      const key = 'mock-room-v1-' + QS[1].id, old = JSON.parse(localStorage.getItem(key));
      delete old.phases;
      const phaseAt = []; phaseAt[phase] = 720000;
      Object.assign(old, {phase, spent, phaseAt, hints: {0: 1, 2: 1}, fired: {over2: 1}, t0: Date.now() - 780000, paused: 0, pauseAt: Date.now()});
      localStorage.setItem(key, JSON.stringify(old));
      location.hash = QS[1].id; await sleep(300);
      const rows = qa('#phases .row').map(e => e.textContent), s = JSON.parse(localStorage.getItem(key));
      ok('19 an older session opens ' + what, nowPhase() === want && rows.length === 8 && /^Problem navigation07:00 of 8 min$/.test(rows[0]) && /^Training data05:00 of /.test(rows[1]) && $('clock').textContent.startsWith('13:0'), nowPhase() + ' | ' + rows.join(' | ') + ' | ' + $('clock').textContent + ' | ' + JSON.stringify(s).slice(0, 80));
    }

    // An interviewer with a man's voice. Claude offers a page none, so a voice of the computer reads the words, with the same turns
    const O = window.__own, sam = IVS.findIndex(iv => /Daniel/.test(iv.settings.voice)), SV = IVS[sam].settings, samSays = t => t + '\n@@STATE\n{"phase":"Problem navigation","end":false,"diagram":"","note":""}';
    const nowOwn = () => [D.state, 'reading ' + O.waiting, vis($('hush')) ? 'Stop voice shown' : 'no Stop voice', $('keys').textContent, JSON.stringify(lastLine())].join(' | ');
    const ownRound = async (t, reply) => { if (D.state === 'idle') { $('talk').click(); await sleep(60); } D.say(t); window.__replies.push(samSays(reply)); await sleep(1600); enter(); await sleep(700); };
    $('fresh').click(); $('fresh').click(); await sleep(100);
    O.hold = true; O.late = true; D.strict = false; D.late = false; const asked20 = V.asked;
    await start(QS[0], sam); await sleep(200);
    ok('20 a man\'s voice of the computer reads the opening, also when the browser fills its list late', lastLine().own && lastLine().voice === 'Daniel' && lastLine().language === 'en-GB' && lastLine().rate === Number(SV.voice_rate) && /^Hi, I'm Sam/.test(lastLine().text) && V.state === 'idle' && V.asked > asked20, nowOwn());
    ok('20 Stop voice shows while it reads', O.waiting === 1 && vis($('hush')), nowOwn());
    O.finish(); await sleep(60);
    ok('20 and goes when it has finished', O.waiting === 0 && !vis($('hush')), nowOwn());
    await ownRound('What is the goal?', 'Use `eCVR` and **POST_CLICK_CVR**.'); const wait20 = nowOwn(); O.finish(); await sleep(60);
    ok('20 the microphone waits while it reads, and then the room listens again', /^idle \| reading 1 \| Stop voice shown \| Sam is speaking\. Wait, or press Enter/.test(wait20) && D.state === 'listening', wait20 + ' || ' + nowOwn());
    ok('20 marks and underscores are not read aloud', lastLine().text === 'Use eCVR and POST CLICK CVR.', lastLine().text);
    await ownRound('More conversions.', 'Which ones?'); enter(); await sleep(60);
    ok('20 Enter takes the turn from it', O.waiting === 0 && D.state === 'listening' && !vis($('hush')), nowOwn());
    await ownRound('All of them.', 'Why all?'); $('hush').click(); await sleep(60); const stop20 = O.waiting === 0 && D.state === 'listening' ? '' : nowOwn();
    await ownRound('They cost the same.', 'Do they?'); keyOn('Escape', {}, document.body); await sleep(60); const esc20 = O.waiting === 0 && D.state === 'listening' ? '' : nowOwn();
    ok('20 Stop voice and Escape take the turn too', !stop20 && !esc20, stop20 + ' || ' + esc20);
    O.late = true; const floor20 = V.lines.length; await ownRound('Not quite.', 'What differs?'); const reads20 = V.lines.length;
    O.finish(); await sleep(60); D.say('Their value.'); O.late = true; window.__replies.push(samSays('In what?')); await sleep(1600); enter(); await sleep(300); const looks20 = V.lines.length + ' ' + D.state; enter(); await sleep(400);
    ok('20 taking the turn while the room still looks for the voice keeps it silent', reads20 === floor20 + 1 && looks20 === reads20 + ' idle' && V.lines.length === reads20 && D.state === 'listening', [floor20, reads20, looks20, nowOwn()].join(' | '));
    // the clock speaks after the reply, never over it
    await ownRound('No.', 'Then weigh them.'); const l20 = V.lines.length; window.__skew += 9.5 * 60000; await sleep(1300); const two20 = O.waiting; O.finish(); await sleep(60); const one20 = O.waiting; O.finish(); await sleep(60);
    ok('20 a line on the clock waits for the reply before it', V.lines.length === l20 + 1 && lastLine().own && two20 === 2 && one20 === 1 && O.waiting === 0 && D.state === 'listening', [two20, one20, nowOwn()].join(' | '));
    // a page that is hidden falls silent, and listens again when it is back
    const hide = on => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => on}); document.dispatchEvent(new Event('visibilitychange')); };
    await ownRound('By their value.', 'Whose value?'); hide(true); await sleep(60); const hid20 = O.waiting + D.state; hide(false); await sleep(60); const back20 = D.state;
    D.say('The advertiser\'s value.'); window.__replies.push(samSays('In dollars?')); await sleep(1600); const quiet20 = V.lines.length; enter(); await sleep(100); hide(true); await sleep(600); const late20 = V.lines.length - quiet20 + D.state; hide(false); await sleep(60); delete document.hidden;
    ok('20 a hidden page falls silent, reads no reply that comes meanwhile, and listens again when it is back', hid20 === '0idle' && back20 === 'listening' && late20 === '0idle' && lastText('#log .msg.them').includes('In dollars?') && D.state === 'listening', [hid20, back20, late20, nowOwn()].join(' '));
    O.lost = true; await ownRound('The advertiser\'s.', 'Fine.'); O.finish(); await sleep(60); const lost20 = D.state; await sleep(1200); O.lost = false;
    ok('20 a reading whose end the browser never reports ends too', lost20 === 'idle' && D.state === 'listening' && !vis($('hush')), lost20 + ' ' + nowOwn());
    O.list.push(O.voice('Daniel (Enhanced)', 'en-GB')); await ownRound('Next, the data.', 'Go on.'); O.finish(); await sleep(60);
    ok('20 a better version of the voice is taken when it is there', lastLine().voice === 'Daniel (Enhanced)', nowOwn());
    // no such voice on the computer itself: the others send the words elsewhere, so Claude reads them
    O.list = [O.voice('Daniel', 'en-GB', false), O.voice('Samantha', 'en-US')]; await ownRound('One row per impression.', 'And the label?'); await sleep(400);
    ok('20 without a voice on the computer itself, Claude reads the words', !lastLine().own && lastLine().text === 'And the label?' && lastLine().voice === undefined && D.state === 'listening', nowOwn());
    O.list = [O.voice('Daniel', 'en-GB')]; V.voices.push('mellow'); await ownRound('A purchase.', 'Within how long?'); await sleep(400);
    ok('20 as soon as Claude offers mellow to pages, it reads the words', !lastLine().own && lastLine().voice === 'mellow' && lastLine().rate === Number(SV.voice_rate) && D.state === 'listening', nowOwn());
  } catch (e) { R.push('EXCEPTION ' + (e && e.stack || e)); }
  out();
})();
