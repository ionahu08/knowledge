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
      // the reminders of the time: none, or minutes before the end with a line of the persona's own. A part after the design has a line that starts it
      const tc = st.time_checks === 'none' ? [] : st.time_checks.split(', ').map(Number);
      if (!tc.every(m => m > 5 && m < Number(st.length_minutes)) || !!tc.length !== !!L.time_check || (tc.length && (!L.time_check.includes('{left}') || /\{(?!left\}|covered\})/.test(L.time_check)))
          || (L.time_open && (!tc.length || !L.time_open.includes('{remaining}') || /\{(?!remaining\})/.test(L.time_open)))) bad.push(iv.name + ' time_checks');
      if (!!L.own_part !== phases.includes('Deep dives') || 'area_over' in L || Object.values(L).some(l => l.includes('{next}'))) bad.push(iv.name + ' lines');
      if (!/^\d+$/.test(st.hints_per_area)) bad.push(iv.name + ' hints_per_area');
      if (!(Number(st.long_answer_words) > 0 && Number(st.idle_minutes) > 0)) bad.push(iv.name + ' limits');
      // 10 minutes of deep dives: drawn inside the areas, or a part of the plan after the design
      const apart = (iv.plan.find(x => x.phase === 'Deep dives') || {}).minutes || 0;
      if (Number(st.length_minutes) - sum !== (iv.deep.length ? 10 : 0) || apart !== (iv.deep.length ? 0 : 10)) bad.push(iv.name + ' plan sums to ' + sum + ', with ' + apart + ' for deep dives after the design');
      QS.forEach(x => x.areas.forEach(a => { if (!phases.includes(a.name)) bad.push(iv.name + ' has no phase ' + a.name + ' for ' + x.id); }));
      if (phases[0] !== QS[0].areas[0].name) bad.push(iv.name + ' does not start with ' + QS[0].areas[0].name);
      if (!L.open.startsWith("Hi, I'm " + iv.name) || !L.open.includes('{prompt}') || /\{(?!prompt\})/.test(L.open)) bad.push(iv.name + ' open line');
      const vs = st.voice.split(', ');       // a voice of the computer has a capital letter; mellow is a Claude voice that pages do not get yet
      if (!vs.every(v => VOICES.includes(v) || v === 'mellow' || /^[A-Z]/.test(v)) || vs.join() === 'mellow' || !(Number(st.voice_rate) >= 0.7 && Number(st.voice_rate) <= 1.5)) bad.push(iv.name + ' voice');
    });
    const sounds = IVS.map(iv => iv.settings.voice + ' ' + Number(iv.settings.voice_rate));
    ok('1 every interviewer complete', IVS.length > 1 && !bad.length, IVS.length + ' | ' + bad.join('; '));
    ok('1 names differ, and no two sound alike', new Set(IVS.map(iv => iv.name)).size === IVS.length && new Set(sounds).size === IVS.length, sounds.join(', '));
    const minds = IVS.map(iv => iv.settings.time_checks + ' | ' + (iv.lines.time_check || '') + ' ' + (iv.lines.time_open || ''));
    ok('1 each interviewer reminds of the time in a way of their own', new Set(minds).size === IVS.length && new Set(IVS.map(iv => iv.settings.time_checks)).size > 3, minds.join(' || '));
    // what a text gives away: every three words in a row that it shares with an answer, and not with the prompt
    const grams = s => { const w = s.toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim().split(' '); return new Set(w.slice(2).map((_, i) => w.slice(i, i + 3).join(' '))); };
    const leaks = (x, text) => { const seen = grams(text), own = grams(x.prompt); return x.answers.flatMap(a => [...grams(a)]).filter(g => seen.has(g) && !own.has(g)); };
    ok('1 every question has answers to what its prompt leaves open', QS.every(x => x.answers.length >= 10 && x.answers.every(Boolean) && x.answers.every(a => x.brief.includes(a))), QS.map(x => x.answers.length).join(' '));
    ok('1 start card shows the prompt and gives nothing away', $('log').textContent.includes(QS[0].prompt) && !leaks(QS[0], $('log').textContent).length, leaks(QS[0], $('log').textContent).join(' | '));
    ok('1 start card counts the interviewers', $('log').textContent.includes('one of the ' + IVS.length + ' interviewers'));
    ok('1 the start card says that the order is free, and who keeps the time', /Lay out your design in the order you like, and come back to a part when you want to\./.test($('log').textContent) && /You keep the time\./.test($('log').textContent), $('log').textContent.slice(0, 1200));
    if (STOP <= 1) return out();

    window.__rolls = [0.1, 0.5, 0.5, 0, 0.9];      // Morgan's deep dives: training data 4, modeling 3, evaluation 3
    qa('#log button').find(b => /Start the interview/.test(b.textContent)).click();
    await sleep(200);
    ok('2 open line shown', /Hi, I'm Morgan/.test(lastText('#log .msg.them')), lastText('#log .msg.them'));
    ok('2 composer visible', vis($('composer')));
    ok('2 the first phase is problem navigation', nowPhase() === 'Problem navigation', nowPhase());
    ok('2 the candidate sees the clock of the whole round and the names of the parts, and no other time', $('sideBtn').textContent === 'Parts' && $('phasesTitle').textContent === 'Parts, in any order' && $('clockOf').textContent.includes('45:00') && $('clockPhase').textContent === 'Problem navigation' && qa('#phases li').map(e => e.textContent).join() === [...QS[0].areas.map(a => a.name), 'Questions for Morgan'].join(), $('clockPhase').textContent + ' | ' + $('phases').textContent);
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
    ok('5 the room moves nobody on: after a long first part it only asks the silent candidate to go on, and the phase stays', nowPhase() === 'Problem navigation' && qa('#log .msg.clock').length === 1 && /Take your time/.test(lastText('#log .msg.clock')) && !qa('#phases li.done').length, nowPhase() + ' ' + qa('#log .msg.clock').map(e => e.textContent).join(' | '));
    ok('5 the clock line then names no next part', / THE ROUND IS LATE: the parts with no turn yet need the time that is left\./.test(window.clockText()) && / No turn yet, before this message: Training data, about \d+ min; /.test(window.clockText()) && !/After it|OVER TIME|move on/.test(window.clockText()), window.clockText());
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
    ok('6.4 the unchanged board stays in view', cn.opts.images === 1 && cn.opts.pics[0] === cb.opts.pics[0] && /^\[The drawing board is attached, as the candidate sent it last\.\]\n\[Room clock\]/.test(cn.input[cn.input.length - 1].content) && cn.input.some(t => t.content.includes('as you described them then: Two boxes')), cn.opts.images + ' ' + cn.input[cn.input.length - 1].content);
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
    const [fx, fy] = over(v11, tb.x + tb.w / 2, tb.y + tb.h / 2), n0 = drawn(), free2 = () => [cvs.getBoundingClientRect().left + 12, cvs.getBoundingClientRect().top + 12];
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
    put('Stage 2'); keyOn('Enter', {}, L); const frameB = {...frameOf()}, roomy = inOrder(), midL = () => { const r = L.getBoundingClientRect(); return (r.top + r.bottom) / 2; }; dbl(...over(vs, stage2().x, stage2().y)); const midA = midL(); put('Stage 2\nonline'); const midB = midL(); keyOn('Enter', {}, L);
    ok('6.45 a frame with no room for its title grows up', roomy && inOrder() && frameB.h > frameA.h && frameOf().h > frameB.h && Math.abs(midA - midB) < 1, JSON.stringify([midA, midB, frameA, frameB, frameOf(), stage2(), tb]));
    $('undo').click(); $('undo').click(); $('undo').click();
    const beforeFrames = B().shapes, mkText = (s, x, y) => ({t: 'text', c: 'ink', x, y, s, a: 'c'}), mkBox = (x, y, w, h) => ({t: 'box', c: 'ink', x, y, w, h}), mkArrow = (x1, x2) => ({t: 'arrow', c: 'ink', x1, y1: 240, x2, y2: 240});
    B().shapes = [mkBox(100, 200, 200, 80), mkText('Retrieval', 200, 240), mkBox(420, 200, 200, 80), mkText('Ranker', 520, 240), mkArrow(308, 412), mkBox(60, 130, 600, 200), mkText('Online', 360, 155), mkBox(760, 200, 160, 80), mkText('Auction', 840, 240), mkArrow(662, 755)];
    const toldArrows = boardText(); B().shapes = beforeFrames;
    ok('6.45 Claude reads the arrows between the boxes of a frame, and the arrow from the frame', /Arrows between labeled boxes: Retrieval -> Ranker; Online -> Auction\./.test(toldArrows), toldArrows);
    pe('pointerdown', ix, iy); pe('pointermove', ox, oy); pe('pointerup', ox, oy); $('cGreen').click(); const green = shapes().filter(s => s.c === 'green').map(s => s.t).join();
    ok('6.45 a drag from an empty place selects what it goes around', green === 'box,text', green);
    $('undo').click(); $('cInk').click(); await sleep(900);
    ok('6.45 and all of it can be undone', drawn() === n0, drawn());
    // Only with the board beside the chat: in the narrow frames of the phone screenshots the clicks above miss their shapes, and these lines then stop the
    // driver, so every later phone screenshot showed the room at this step. A checked run is wide: '6.4 board beside the chat' fails when it is not.
    if (innerWidth >= 1000) {   // copy, cut and paste. A script has no real clipboard, so each event carries one of its own
    const clip = (type, d = new DataTransfer(), to = cvs) => { const e = new ClipboardEvent(type, {clipboardData: d, bubbles: true, cancelable: true}); to.dispatchEvent(e); return [d, e.defaultPrevented]; };
    const press2 = (x, y) => { pe('pointermove', x, y, {buttons: 0}); pe('pointerdown', x, y); pe('pointerup', x, y); cvs.focus(); }, vc = await viewNow(), count = () => shapes().length, n2 = count(), CLIP = 'application/x-mock-board';
    const likeIt = () => shapes().filter(s => s.t === 'box' && s.w === tb.w && s.h === tb.h), mid = b => over(vc, b.x + b.w / 2, b.y + b.h / 2), last2 = () => mid(likeIt().pop()), partOfIt = over(vc, tb.x + 8, tb.y + 8);
    press2(...partOfIt); const [d1, took1] = clip('copy'); pe('pointermove', X + 60, Y + 30); clip('paste', d1); const c1 = last2(); clip('paste', d1); const c2 = last2();
    $('cGreen').click(); const copied = (likeIt().pop().c === 'green') + shapes().filter(s => s.c === 'green').map(s => s.t + (s.s === tx.s)).join(); $('undo').click(); $('undo').click(); $('undo').click(); $('cInk').click(); await sleep(900);
    ok('6.45 a box is copied with its text, and pasted under the mouse, a second time beside the first', took1 && same(c1, [X + 60, Y + 30], 1) && same(c2, [X + 80, Y + 50], 1) && copied === 'trueboxfalse,texttrue' && drawn() === n0, JSON.stringify([took1, c1, c2, copied, drawn() === n0]));
    ok('6.45 outside the board a copy pastes as its text', d1.getData('text/plain') === tx.s, d1.getData('text/plain'));
    press2(...mid(tb)); clip('paste', clip('copy')[0]); const c3 = last2(); $('undo').click(); cvs.dispatchEvent(new PointerEvent('pointerleave')); clip('paste', d1); const c4 = last2(); $('undo').click();
    ok('6.45 a copy never lies exactly on the original, and without the mouse it goes to the middle of the view', same(c3, mid(tb).map(v => v + 20), 1) && same(c4, [vc.left + vc.w / 2, vc.top + vc.h / 2], 1), JSON.stringify([mid(tb), c3, c4]));
    await boxAt(ix - 60, iy - 60, ox - ix + 120, oy - iy + 120); keyOn('Escape', {}, L); cvs.focus(); const [d2] = clip('copy'), all2 = JSON.stringify(shapes()); pe('pointermove', X, Y); clip('paste', d2); const more2 = count() - n2; $('undo').click();
    press2(ix - 50, iy - 50); const [d3] = clip('cut'), cut2 = count() - n2; clip('paste', d3); const back2 = count() - n2; $('undo').click(); $('undo').click();
    ok('6.45 a frame is copied and cut with what lies in it, and a cut can be undone', more2 === 4 && cut2 === -2 && back2 === 1 && JSON.stringify(shapes()) === all2, [more2, cut2, back2, JSON.stringify(shapes()) === all2].join()); $('undo').click();
    const text2 = new DataTransfer(), bad2 = new DataTransfer(); text2.setData('text/plain', 'Ranker'); bad2.setData(CLIP, '[{"t":"text"}]'); press2(...free2()); const none2 = clip('copy')[1], other2 = clip('paste', text2)[1] || clip('paste', bad2)[1];
    press2(...partOfIt); dbl(...partOfIt); const inText = clip('copy', undefined, L)[1] || clip('paste', d1, L)[1]; keyOn('Escape', {}, L); $('answer').focus(); const inBox2 = clip('copy', undefined, $('answer'))[1] || clip('paste', d1, $('answer'))[1]; await sleep(900);
    ok('6.45 while text is typed, copy and paste are the browser\'s own, and other text changes nothing on the board', !none2 && !other2 && !inText && !inBox2 && drawn() === n0, [none2, other2, inText, inBox2, drawn() === n0].join());
    // a long text
    const long2 = Array.from({length: 120}, (_, i) => 'feature ' + i + ' of the user, of the item and of the request').join('\n');
    press2(...free2()); dbl(...free2()); put(long2); const seen2 = L.offsetHeight; keyOn('Enter', {}, L); const kept2 = shapes()[count() - 1].s === long2; $('undo').click(); keyOn('!', {code: 'Digit1', shiftKey: true}); await sleep(900);
    await boxAt(X, Y, 200, 60); const b3 = shapes()[count() - 1]; put('User'); const mid3 = L.getBoundingClientRect(); put(long2.split('\n').slice(0, 12).join('\n')); const top3 = L.getBoundingClientRect().top - Y; keyOn('Enter', {}, L);
    ok('6.45 a long text in a box grows down, as the box does, so its first lines stay in view', Math.abs((mid3.top + mid3.bottom) / 2 - Y - 30) < 2 && Math.abs(top3) < 2 && b3.h === 400 && Math.abs(bbox(shapes()[count() - 1]).y - b3.y) < 10, [mid3.top - Y, top3, b3.h].join()); $('undo').click(); $('undo').click(); await sleep(900);
    ok('6.45 a text can be thousands of characters long', long2.length > 6000 && L.maxLength === 10000 && seen2 > 2000 && kept2 && drawn() === n0, [long2.length, L.maxLength, seen2, kept2, drawn() === n0].join());
    }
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
    ok('7 the pasted image is not sent again, and the board is', c4 && c4.opts.images === 1 && c4.opts.pics[0] !== c3.opts.pics[0] && youTurn(c4).startsWith('Candidate, at'), c4 && c4.opts.images);

    window.__replies.push('Think about when the label is final.\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":"needed a hint on delay"}');
    $('hint').click(); await sleep(600);
    const c5 = lastCall();
    ok('8 hint call counts', c5 && c5.input[c5.input.length - 1].content.includes('counting this one: 1 of 1'), c5 && c5.input[c5.input.length - 1].content.slice(-200));
    ok('8 hint button disabled', $('hint').disabled, $('hint').textContent);

    const n = window.__calls.length;
    type('time?'); $('send').click(); await sleep(100);
    ok('9 time? answered locally, with the time of the whole round only', window.__calls.length === n && /Time used: \d\d:\d\d of 45:00\.$/.test(lastText('#log .msg.note')), lastText('#log .msg.note'));
    type('pause'); $('send').click(); await sleep(100);
    ok('9 pause pauses', /Resume the clock/.test($('pause').textContent) && /paused/.test($('clockOf').textContent), $('clockOf').textContent);
    $('pause').click(); await sleep(100);
    ok('9 resume works', /Pause the clock/.test($('pause').textContent));

    window.__skew += 4.5 * 60000; await sleep(2500);
    ok('10 idle nudge', /Take your time/.test(lastText('#log .msg.clock')), lastText('#log .msg.clock'));
    ok('10 the room\'s own line is read too', /Take your time/.test(lastLine().text) && lastLine().voice === MV.voice, JSON.stringify(lastLine()));

    // the room reminds the candidate of the time, in Morgan's words: twice, each time with what has been covered so far. It moves nobody
    const clocks = () => qa('#log .msg.clock').map(e => e.textContent).join(' | '), n11 = qa('#log .msg.clock').length;
    const skipTo = async min => { const [m, sec] = $('clock').firstChild.nodeValue.split(':').map(Number); window.__skew += (min - m - sec / 60) * 60000; await sleep(1500); };
    await skipTo(25.2); const check20 = lastText('#log .msg.clock');
    ok('11 a reminder of the time when about 20 minutes are left, read aloud too', /A time check: we have about 20 minutes left\. So far we have covered problem navigation and training data\. Please mind the time\.$/.test(check20) && /about 20 minutes left/.test(lastLine().text) && lastLine().voice === MV.voice, check20);
    await skipTo(35.2); const check10 = lastText('#log .msg.clock');
    ok('11 and one more when about 10 are left', /about 10 minutes left\. So far we have covered problem navigation and training data\./.test(check10) && nowPhase() === 'Training data', check10);
    await skipTo(41.8); await sleep(1500);
    ok('11 the room never moves the candidate to another area', nowPhase() === 'Training data' && !/move on|Next,/.test(clocks()) && qa('#log .msg.clock').length === n11 + 3, clocks());
    ok('11 the five-minute line says the time and sends the candidate nowhere', /at \d\d:\d\dWe have about five minutes left\.$/.test(lastText('#log .msg.clock')), clocks());
    ok('11 clock marked late', $('clock').classList.contains('late'));
    if (STOP <= 11) return out();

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
    ok('12 phase stays last after time up', saved().phase === saved().phases.length - 1 && saved().notes.every(n => n.phase !== 'Evaluation'), saved().phase);
    // once the interview is over, the panel says where the time went
    const went12 = qa('#phases li').map(e => e.textContent).join(' | ');
    ok('12 the panel then shows where the time went', $('phasesTitle').textContent === 'Where the time went' && $('sideBtn').textContent === 'Time' && /^Problem navigation09:\d\d \| Training data3\d:\d\d \| Featuresnot reached \| Modelingnot reached \| Evaluationnot reached \| Questions for Morgan\d\d:\d\d$/.test(went12) && !qa('#phases .now, #phases .done').length, went12);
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
    ok('12 a log without feedback says so', f12.data.startsWith('# Mock interview: Q01 ' + QS[0].title + '\n') && f12.data.includes('- Interviewer: Morgan, the all-rounder\n- Signal: no feedback\n') && f12.data.includes('## Feedback\n\nNo feedback was written for this session.\n') && d12.signal === '' && d12.score === '' && !f12.data.includes('Overall score'), f12.data.slice(0, 400));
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
    // one row per area, then one per success indicator: each with its score, colored by its band
    const inds = window.MOCK.look.indicators.length, n13 = QS[0].areas.length, want13 = ['Deep', 'Solid', 'Solid', 'Solid', 'Thin', ...Array.from({length: inds}, (_, i) => ['Solid', 'Thin', 'Missing'][i % 3])];
    const pills13 = qa('#fb .lv .pill'), head13 = qa('#fb .verdict')[0];
    ok('13 feedback rendered', vis($('fb')) && n13 === 5 && qa('#fb .lv.num').length === n13 + inds && /Gaps/.test($('fb').textContent), $('fb').textContent.slice(0, 200));
    ok('13 score pills', pills13.map(e => e.className).join(' ') === want13.map(c => 'pill ' + c).join(' ') && pills13.map(e => e.textContent).join(' ') === ['4.2', '3.4', '3.1', '3.6', '2.6', ...Array.from({length: inds}, (_, i) => ['3.5', '2.5', '1.5'][i % 3])].join(' ') && /What to say: Check predicted/.test($('fb').textContent), pills13.map(e => e.className + '=' + e.textContent).join(' '));
    // the room computes both: one area at 4.0 or more and one under 3.0 give "hire", and the mean of 4.2, 3.4, 3.1, 3.6 and 2.6 is 3.38
    ok('13 the room gives the overall score and the signal, never the model', !!head13 && head13.querySelector('.pill').className === 'pill Mixed' && head13.textContent === 'hireOverall 3.4 of 5' && saved().fb.signal === 'hire' && saved().fb.overall === '3.4' && !/strong hire/.test(head13.textContent) && /Overall is the mean of the areas\..*Strong hire: every area at 3\.0 or more, and 2 at 4\.0 or more\. Hire: no area under 2\.0, at most one under 3\.0, and 1 at 4\.0 or more\./.test($('fb').textContent) && !qa('#fb .err').length, head13 && head13.textContent);
    const f13q = window.__json[0] ? window.__json[0].input : '';
    ok('13 the feedback call asks for scores, and for no signal', f13q.includes('Score by the scale under "In the feedback"') && f13q.includes('"areas": [{"name": "Problem navigation", "why": ') && f13q.split('"score": "a number from 0.0 to 5.0"').length === 3 && f13q.includes('Give no overall score and no hire signal') && !/"level"|"signal"|Not reached|Shown \| Partly|strong hire \| hire/.test(f13q.slice(f13q.lastIndexOf('Reply with only one JSON object'))) && f13q.includes('| 4.0 to 5.0 | deep |') && f13q.includes('The room computes the overall score and the signal from the scores of the areas.'), f13q.slice(-900));
    // the rule of the signal, and scores that are none
    const v13 = a => { const v = verdict({areas: QS[0].areas.map((x, i) => ({name: x.name, score: a[i]}))}); return v ? v.signal + ' ' + v.overall : 'none'; };
    ok('13 the signal by the scores of the areas', [v13([4, 4, 3, 3, 3]), v13([4, 4, 3, 3, 2.9]), v13([4, 3.9, 3, 3, 3]), v13([3.9, 3.9, 3.9, 3.9, 3.9]), v13([4, 2.9, 2.9, 3, 3]), v13([4.5, 4.5, 4.5, 4.5, 1.9]), v13([1.9, 1.9, 5, 5, 5]), v13([0, 2, 2, 2, 2]), v13(['3.0', '4.0', 3, 3, '4']), v13([0, 0, 0, 0, 0])].join(' | ')
      === 'strong hire 3.4 | hire 3.4 | hire 3.4 | lean no hire 3.9 | lean no hire 3.2 | lean no hire 4.0 | no hire 3.8 | lean no hire 1.6 | strong hire 3.4 | no hire 0.0', v13([4, 4, 3, 3, 3]) + ' ' + v13([4, 4, 3, 3, 2.9]) + ' ' + v13([4.5, 4.5, 4.5, 4.5, 1.9]));
    ok('13 what is no score', [5.1, -0.1, 'x', '', null, undefined, NaN, true, [3], '3,4'].every(s => tenths(s) === null) && v13([4, 4, 3, 3, 'high']) === 'none' && v13([4, 4, 3, 3]) === 'none' && tenths(0) === 0 && tenths(5) === 50 && tenths('2.50') === 25 && tenths(3.44) === 34 && tenths(0.7) === 7
      && verdict({areas: QS[0].areas.map((x, i) => ({name: ' ' + x.name.toUpperCase() + ' ', score: 3}))}).signal === 'lean no hire' && verdict({areas: QS[0].areas.map((x, i) => ({name: 'Area ' + i, score: 3}))}).overall === '3.0' && verdict({areas: 'none'}) === null && verdict(null) === null, v13([4, 4, 3, 3, 'high']) + ' ' + v13([4, 4, 3, 3]));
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
    ok('13 the log holds the feedback', f13.filename === f12.filename && f13.data.includes('- Signal: hire\n- Overall score: 3.4 of 5\n- Time used: ') && f13.data.includes('### Areas\n- Problem navigation: 4.2. Factored the bid.\n- Training data: 3.4. ') && f13.data.includes('- Evaluation: 2.6. No calibration check.\n\n### Success indicators\n- ' + window.MOCK.look.indicators[0] + ': 3.5. ') && d13.score === '3.4' && f13.data.includes('### Red flags\n- ') && f13.data.includes('What to say: Check predicted against actual spend by decile.') && f13.data.includes('### Practice next\nEvaluation drills --> then A/B tests.') && !/undefined|\[object/.test(f13.data) && d13.signal === 'hire' && d13.practice === 'Evaluation drills --> then A/B tests.', f13.data.slice(0, 500));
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
    const start = async (x, k, rolls) => {      // rolls fixes the deep dives that the room draws
      if (location.hash !== '#' + x.id) { location.hash = x.id; await sleep(200); }
      if (!startBtn()) { $('fresh').click(); $('fresh').click(); await sleep(150); }
      window.__ivPick = k; window.__rolls = rolls || [];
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
        const names = qa('#phases li').map(e => e.textContent), dives = JSON.parse(localStorage.getItem('mock-room-v1-' + x.id)).deep, line = window.clockText();
        const own = x.plan.length ? [...x.plan, iv.plan[iv.plan.length - 1]] : null;      // the question's own time plan, if it sets one
        const want = own ? own.map(p => p.phase) : [...x.areas.map(a => a.name), ...(iv.deep.length ? [] : ['Deep dives']), 'Questions for ' + iv.name];
        if (names.join() !== want.join()) miss.push('phases: ' + names.join());
        // the minutes of each part are only in the clock line that Claude reads
        const after = (/ No turn yet, before this message: ([^.]*)\./.exec(line) || ['', ''])[1].split('; ').map(s => /^(.*), about (\d+) min$/.exec(s) || []), mins = [Number((/It can take about (\d+) min more before /.exec(line) || [])[1]), ...after.map(m => Number(m[2]))];
        if (names.slice(1).join() !== after.map(m => m[1]).join() || mins.reduce((a, b) => a + b, 0) !== Number(st.length_minutes)) miss.push('minutes: ' + line);
        // without the deep dives: the minutes of an area that this question lacks go to its areas after the first one; every other part keeps its own
        const set = n => iv.plan.find(p => p.phase === n).minutes, later = x.areas.slice(1).map(a => a.name), plain = names.map((n, i) => mins[i] - dives.filter(d => d.phase === n).reduce((a, d) => a + d.minutes, 0));
        if (own ? own.some((p, i) => plain[i] !== p.minutes) : names.some((n, i) => (later.includes(n) ? plain[i] < set(n) : plain[i] !== set(n)))) miss.push('the wrong phase changed: ' + plain.join());
        // the deep dives: those of the question first, then where the persona's file allows them, never two in one area
        const from = own ? 4 : iv.deep.length ? 10 : 0, rows = [...x.deep, ...iv.deep, {where: []}], sum = dives.reduce((a, d) => a + d.minutes, 0), at = d => rows.findIndex(r => r.where.join() === d.where.join() && r.what === d.what);
        if (sum !== from || dives.some(d => d.minutes < 3 || !later.includes(d.phase) || at(d) < 0 || (d.where.length && !d.where.includes(d.phase))) || new Set(dives.map(d => d.phase)).size !== dives.length
            || (!own && iv.deep.length && x.deep.some((d, i) => dives[i].what !== d.what || dives[i].phase !== d.where[0] || dives[i].minutes !== d.min))) miss.push('deep dives: ' + JSON.stringify(dives));
        if (dives.filter(d => !own).some(d => !line.includes(d.phase + ', about ' + d.minutes + ' min' + (d.what ? ' (' + d.what + ')' : '')))) miss.push('the clock line lacks a deep dive: ' + line);
        if (max ? $('hint').textContent !== 'Ask for a hint (' + max + ' left here)' : !($('hint').disabled && $('hint').textContent === iv.name + ' gives no hints')) miss.push('hint: ' + $('hint').textContent);
        const mine = st.voice.split(', ').find(v => VOICES.includes(v) || window.__own.list.some(o => o.name === v));
        if (lastLine().text !== open || lastLine().voice !== mine || lastLine().rate !== Number(st.voice_rate) || !!lastLine().own !== !VOICES.includes(mine)) miss.push('voice: ' + JSON.stringify(lastLine()).slice(0, 120));
        ok('15 ' + x.id + ' ' + iv.name + ' (' + st.voice + ', ' + st.voice_rate + '; ' + mins.join(' ') + ')', !miss.length, miss.join('; '));
      }
    }
    // the split of the time is drawn at each start, and a specialist's own area is in every draw
    const splits = async (k, n) => { const a = []; for (let i = 0; i < n; i++) { await start(QS[1], k); a.push(JSON.parse(localStorage.getItem('mock-room-v1-' + QS[1].id)).deep.map(d => d.phase + ' ' + d.minutes).join(' + ')); } return a; };
    const morgan15 = await splits(0, 12), quinn15 = await splits(4, 6), taylor15 = await splits(5, 6);
    ok('15 the split of the time changes from round to round', new Set(morgan15).size > 3, morgan15.join(' | '));
    ok('15 Quinn always goes deep on training data, and Taylor on modeling, for at least 5 minutes', quinn15.every(s => /^Training data [567]\b/.test(s)) && taylor15.every(s => /^Modeling [567]\b/.test(s)), quinn15.join(' | ') + ' || ' + taylor15.join(' | '));

    // the second question: the interviewer reads its text and its plan, and feedback names its areas
    const x2 = QS[1], extra = x2.areas.map(a => a.name).filter(n => !QS[0].areas.some(a => a.name === n));
    await start(x2, 8);
    window.__replies.push('Go ahead.\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":""}');
    await sendText('Do users go there now, or later?');
    const cq = lastCall();
    ok('16 the call holds this question and its plan', cq.input[0].content.includes(x2.brief) && !cq.input[0].content.includes('#### Reference for a deep dive') && extra.every(n => cq.input[0].content.includes(' | ' + n + ' | ') && cq.input[cq.input.length - 1].content.includes('; ' + n + ', about ')), cq.input[cq.input.length - 1].content);
    ok('16 phase moved by state', nowPhase() === 'Training data' && qa('#phases li.done').length === 1, nowPhase());
    await sendText('end');
    const fq = window.__json[window.__json.length - 1].input;
    ok('16 no signals in the feedback of a question without them', !x2.signals.length && !fq.includes('"signals"') && !/Signals for this question/.test($('fb').textContent), fq.slice(-300));
    // what every question reports: the use of time, the success indicators, and the red flags that showed
    const look = window.MOCK.look, rows16 = qa('#fb .lv'), fb16 = $('fb').textContent;
    ok('16 each reply reads what every interviewer looks for, without its feedback part', cq.input[0].content.includes(look.brief) && look.md.includes('## In the feedback') && !look.brief.includes('## In the feedback') && !cq.input[0].content.includes('## In the feedback'), look.brief.slice(-200));
    ok('16 the feedback asks for the use of time, the ' + look.indicators.length + ' indicators and the ' + look.flags.length + ' red flags', fq.includes(look.md) && fq.includes('"time": ') && fq.includes('(' + look.indicators.join('; ') + '), in this order') && fq.includes('(' + look.flags.join('; ') + ') that the transcript shows') && /Problem navigation \d+:\d\d of 8 min;/.test(fq) && /not reached of \d+ min, and its deep dive of \d+ min did not start/.test(fq) && fq.includes('The candidate saw only the clock of the whole round. The deep dives were your choice'), fq.slice(-1500));
    ok('16 the feedback shows them', fb16.includes('Use of time: The full design stood') && rows16.length === x2.areas.length + look.indicators.length && x2.areas.every((a, i) => rows16[i].textContent.startsWith(a.name)) && look.indicators.every((n, i) => rows16[x2.areas.length + i].textContent.startsWith(n)) && qa('#fb .verdict')[0].textContent === 'hireOverall 3.3 of 5' && fb16.includes(look.flags[3]) && fb16.includes('Instead: Check the calibration too.'), rows16.length + ' ' + fb16.slice(0, 500));
    ok('16 the feedback reads this question and names its areas', window.__json.length === 2 && fq.includes(x2.md) && !fq.includes(QS[0].title) && fq.includes("(" + x2.areas.map(a => a.name).join(', ') + '). "indicators" has'), window.__json.length + ' ' + fq.slice(-300));

    // the copied text holds them too; a round without a red flag says so; feedback saved before they existed still opens
    const copied = async () => {
      let text = '';
      Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: async s => { text = s; }}});
      qa('#fb button').find(b => b.textContent === 'Copy feedback').click(); await sleep(100);
      return text;
    };
    const cp16 = await copied();
    ok('16 the copied feedback holds them', cp16.includes('Use of time: The full design stood') && cp16.includes('\nSignal: hire\nOverall score: 3.3 of 5\n') && cp16.includes('## Areas\n- ' + x2.areas[0].name + ': 4.2. ') && cp16.includes('## Success indicators\n- ' + look.indicators[0] + ': 3.5. At 10:00.\n- ' + look.indicators[1] + ': 2.5. ') && cp16.includes('## Red flags\n- ' + look.flags[3] + ' (when: At 31:00) Instead: Check the calibration too.') && !cp16.includes('undefined'), cp16.slice(0, 600));
    window.__scores = [4.2, null, 'n/a', 3.6, 2.6, 3.0];        // the model leaves one area out, and gives another one no number
    qa('#fb button').find(b => b.textContent === 'Write it again').click(); await sleep(600);
    const gap16 = qa('#fb .lv .pill').slice(0, x2.areas.length - 1).map(e => e.className + '=' + e.textContent).join(' | '), cpGap = await copied();
    ok('16 an area without a score gives no overall score and no signal, and the page says so', qa('#fb .verdict')[0].textContent === 'no signal' && qa('#fb .verdict .pill')[0].className === 'pill none' && /An area came back without a score/.test(lastText('#fb .err')) && gap16 === 'pill Deep=4.2 | pill none=n/a | pill Solid=3.6 | pill Thin=2.6 | pill Solid=3.0' && cpGap.includes('\nSignal: \n\n') && !cpGap.includes('Overall score') && cpGap.includes(': n/a. ') && !cpGap.includes('undefined'), qa('#fb .verdict')[0].textContent + ' ' + gap16);
    window.__scores = null;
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
    ok('16 feedback saved before they existed still opens', vis($('fb')) && qa('#fb .lv').length === x2.areas.length && older.includes('Solid design.') && !/Use of time|Success indicators|Red flags|undefined/.test(older + cpOld) && cpOld.includes('## Strengths'), older.slice(0, 400));

    // feedback saved before the scores: levels as words, and the model's own signal. It opens as it was.
    location.hash = 'questions'; await sleep(200);
    const lv16 = JSON.parse(localStorage.getItem(key16));
    lv16.fb = {signal: 'lean no hire', summary: 'Solid design.', areas: [{name: 'Problem navigation', level: 'Deep', why: 'Factored the bid.'}, {name: 'Evaluation', level: 'Thin', why: 'No calibration check.'}, {name: 'Deployment', level: 'Not reached', why: ''}],
      indicators: [{name: look.indicators[0], level: 'Shown', why: 'At 10:00.'}, {name: look.indicators[1], level: 'Not shown', why: 'At 11:00.'}], strengths: [], gaps: [], practice: 'Drills.'};
    localStorage.setItem(key16, JSON.stringify(lv16)); location.hash = x2.id; await sleep(300);
    if (!vis($('fb'))) { $('end').click(); await sleep(300); }
    const old16 = qa('#fb .lv .pill').map(e => e.className + '=' + e.textContent).join(' | '), cpLv = await copied();
    ok('16 feedback saved before the scores still opens', old16 === 'pill Deep=Deep | pill Thin=Thin | pill none=Not reached | pill Solid=Shown | pill Missing=Not shown' && !qa('#fb .lv.num').length && qa('#fb .verdict')[0].textContent === 'lean no hire' && qa('#fb .verdict .pill')[0].className === 'pill Weak' && !/Overall|Each score runs/.test($('fb').textContent) && !qa('#fb .err').length
      && cpLv.includes('\nSignal: lean no hire\n\n') && cpLv.includes('- Problem navigation: Deep. Factored the bid.') && cpLv.includes('- ' + look.indicators[1] + ': Not shown. At 11:00.') && !/undefined|Overall/.test(cpLv), old16 + ' ' + qa('#fb .verdict')[0].textContent);

    location.hash = 'questions'; await sleep(200);
    const odd16 = JSON.parse(localStorage.getItem(key16)); Object.assign(odd16.fb, {areas: {a: 1}, strengths: 'many', gaps: [null, {point: 'Labels'}]}); odd16.logged = null;
    localStorage.setItem(key16, JSON.stringify(odd16)); location.hash = x2.id; await sleep(300);
    const n16 = F.length; $('toLog').click(); await sleep(60);
    ok('16 feedback in an odd shape can still be saved', F.length === n16 + 1 && F[n16].data.includes('- Labels') && /^Saved as /.test($('logNote').textContent), sideNow());
    F.pop();

    // a question with its own signals: the feedback asks for one entry per signal, shows each one, and copies them
    for (const x of QS.filter(x => x.signals.length)) {
      const row1 = x.areas.length + look.indicators.length;      // the signals come after the areas and the indicators
      await start(x, 0);
      window.__replies.push('Go ahead.\n@@STATE\n{"phase":"Problem navigation","end":false,"diagram":"","note":""}');
      await sendText('Let me start with the goal.');
      await sendText('end');
      const f = window.__json[window.__json.length - 1].input, rows = qa('#fb .lv');
      ok('17 ' + x.id + ' the feedback asks for its ' + x.signals.length + ' signals', f.includes(x.md) && f.includes('"signals": [{"name": "' + x.signals[0] + '"') && f.includes('(' + x.signals.join('; ') + '), in this order'), f.slice(-400));
      ok('17 ' + x.id + ' each signal is shown', rows.length === row1 + x.signals.length && x.signals.every((n, i) => rows[row1 + i].textContent.startsWith(n)) && rows[row1].querySelector('.pill').className === 'pill Solid' && rows[row1].querySelector('.pill').textContent === '3.5' && qa('#fb h3').some(h => h.textContent === 'Signals for this question'), rows.length + ' ' + $('fb').textContent.slice(0, 300));
      // the same scores, with one area at 4.0 or more: a hire, but not in a question that goes deep in every area, which needs two
      const want17 = x.plan.length ? 'lean no hire' : 'hire', said17 = qa('#fb .verdict')[0].textContent, need17 = x.plan.length ? 'and 3 at 4.0 or more. Hire: no area under 2.0, at most one under 3.0, and 2 at 4.0 or more.' : 'and 2 at 4.0 or more. Hire: no area under 2.0, at most one under 3.0, and 1 at 4.0 or more.';
      ok('17 ' + x.id + ' the signal is ' + want17, said17 === want17 + 'Overall 3.3 of 5' && $('fb').textContent.includes(need17) && f.includes('"signals": [{"name": "' + x.signals[0] + '", "why": "one sentence, with the moment", "score": "a number from 0.0 to 5.0"}]') && f.includes('Score each one by its row in the question file. The signals change no score of an area.'), said17);
    }
    if (STOP <= 17) return out();
    qa('#fb .bar .toLog')[0].click(); await sleep(60); const f17 = F[F.length - 1]; freshOf().click(); await sleep(150);
    ok('17 the log holds the signals, and once it is saved a new session starts at once', f17.data.includes('### Signals for this question\n- ') && !!startBtn(), f17.data.slice(0, 300));

    // a question with its own time plan: the clock line gives the general part its minutes, then says to push to the focus
    const clock = () => { const c = lastCall().input; return c[c.length - 1].content; };
    // "is due in about N min": N is the time of the round that is left, less the 2 minutes of the last part
    window.__dueOk = l => { const m = /\[Room clock\] (\d+):(\d\d) used of 45:00\..*is due in about (\d+) min/.exec(l); return !!m && Math.abs(Number(m[3]) - Math.max(1, 43 - Number(m[1]) - Number(m[2]) / 60)) <= 0.51; };
    for (const x of QS.filter(x => x.plan.length)) {
      await start(x, 0);
      const p = x.plan.find(p => p.general);
      const reply = () => window.__replies.push('Go on.\n@@STATE\n{"phase":"' + p.phase + '","end":false,"diagram":"","note":""}');
      reply(); await sendText('Let me start with the goal.');
      reply(); await sendText('First the general system.');
      ok('18 ' + x.id + ' the general part gets its minutes', nowPhase() === p.phase && clock().includes('gets at most ' + p.general + ' min'), clock());
      window.__skew += (p.general + 0.5) * 60000;
      reply(); await sendText('And one more detail.');
      ok('18 ' + x.id + ' then the clock says to push to the focus', clock().includes('push to the focus of the question now') && !/THE ROUND IS LATE|deep dive/i.test(clock()), clock());
      // the minutes that the round drew for one area belong to that area: once it has had its turn, they are kept for nothing
      const go18 = async n => { window.__replies.push('Go on.\n@@STATE\n' + JSON.stringify({phase: n, end: false, diagram: '', note: ''})); await sendText('Now ' + n + '.'); };
      const drawn18 = JSON.parse(localStorage.getItem('mock-room-v1-' + x.id)).deep.map(d => d.phase), rest18 = x.areas.map(a => a.name).filter(n => n !== p.phase && !drawn18.includes(n)), open18 = rest18[rest18.length - 1];
      for (const n of [...drawn18, ...rest18.slice(0, -1)]) await go18(n);
      const l18 = window.clockText(), m18 = /\[Room clock\] (\d+):(\d\d) used.*It can take about (\d+) min more.*No turn yet, before this message: ([^,]+), about (\d+) min; Questions for \w+, about 2 min\./.exec(l18);
      ok('18 ' + x.id + ' the minutes drawn for an area are kept for nothing once it has had its turn', drawn18.length === 1 && !!m18 && m18[4] === open18 && Math.abs(Number(m18[3]) + Number(m18[5]) + 2 - (45 - Number(m18[1]) - Number(m18[2]) / 60)) <= 1.1, drawn18 + ' | ' + open18 + ' | ' + l18);
      await go18(open18); const f18 = window.clockText();
      ok('18 ' + x.id + ' when every area has had its turn, the last part is due by the clock alone', window.__dueOk(f18) && !/It can take|No turn yet/.test(f18), f18);
    }

    {
    // sessions saved under an older plan open again: each part keeps its time and its hints, and a finished session keeps the parts it had
    const x19 = QS[1], key19 = 'mock-room-v1-' + x19.id, M19 = 60000, parts19 = [...x19.areas.map(a => a.name), 'Deep dives', 'Questions for Morgan'], went = () => qa('#phases .row').map(e => e.textContent);
    const older19 = async set => {
      await start(x19, 0); location.hash = 'questions'; await sleep(200);
      const old = JSON.parse(localStorage.getItem(key19)); delete old.phases; delete old.deep;
      const min = Object.values(set.spent).reduce((a, b) => a + b, 0), phaseAt = []; phaseAt[set.phase] = min * M19;
      Object.assign(old, {hints: {0: 1, 2: 1}, fired: {over2: 1}, phaseAt, t0: Date.now() - (min + 1) * M19, paused: 0, pauseAt: Date.now()}, set, {spent: Object.fromEntries(Object.entries(set.spent).map(([i, m]) => [i, m * M19]))});
      localStorage.setItem(key19, JSON.stringify(old)); location.hash = x19.id; await sleep(300);
      const at = nowPhase(); if (!set.ended) { type('end'); $('send').click(); await sleep(600); }
      return [at, $('phasesTitle').textContent, ...went()].join(' | ');
    };
    // the opening was a phase of its own once, before problem navigation
    const a19 = await older19({phase: 3, spent: {0: 4, 1: 3, 2: 5}}), b19 = await older19({phase: 8, spent: {0: 4, 1: 3, 2: 5, 3: 1}});
    ok('19 an older session opens in its features', /^Features \| Where the time went \| Problem navigation07:00 \| Training data05:00 \| Features01:0\d \| Modelingnot reached \|/.test(a19), a19);
    ok('19 an older session opens at its end', /^Questions for Morgan \| Where the time went \| Problem navigation07:00 \| Training data05:00 \| Features01:00 \| .*Questions for Morgan01:0\d$/.test(b19), b19);
    // the deep dives were a phase of their own with every interviewer until 2026-12-30: their time goes to the last area
    const spent19 = {0: 8, 1: 5, 2: 5, 3: 7, 4: 5, 5: 3}, c19 = await older19({phases: parts19, phase: 6, spent: spent19}), saved19 = JSON.parse(localStorage.getItem(key19));
    ok('19 an older session opens in its deep dives', /^Deployment \| Where the time went \| Problem navigation08:00 \| .*Evaluation05:00 \| Deployment04:0\d \| Questions for Morgannot reached$/.test(c19) && saved19.deep.length > 1 && saved19.deep.reduce((a, d) => a + d.minutes, 0) === 10, c19 + ' ' + JSON.stringify(saved19.deep));
    const d19 = await older19({phases: parts19, phase: 7, ended: true, spent: {...spent19, 6: 10}}), n19 = F.length; $('toLog').click(); await sleep(60); const log19 = (F[n19] || {data: ''}).data; F.length = n19;
    ok('19 a finished older session keeps its parts, also in its log', /^ \| Where the time went \| Problem navigation08:00 \| .*Deployment03:00 \| Deep dives10:00 \| Questions for Morgan01:0\d$/.test(d19) && log19.includes('\n- Deployment 03:00\n- Deep dives 10:00\n- Questions for Morgan 01:0'), d19 + ' ' + log19.slice(log19.indexOf('## Time per part'), log19.indexOf('## Transcript')));

    // the deep dives take place inside the areas, and only the interviewer knows about them. Taylor's draw here: modeling 6, evaluation 4
    const by = name => IVS.findIndex(iv => iv.name === name), min5 = m => { window.__skew += m * 60000; }, line5 = () => window.clockText(), deep5 = x => JSON.parse(localStorage.getItem('mock-room-v1-' + x.id)).deep;
    // on: the area that the reply says the answer was about. Without it the answer counts for the part that the round was on
    const turn = async (t, phase, deep, on) => { window.__replies.push('Go on.\n@@STATE\n' + JSON.stringify({...(on == null ? {} : {on}), phase, deep: !!deep, end: false, diagram: '', note: ''})); await sendText(t, 450); };
    const hidden = () => !/deep dive|\d+ min\b/i.test(document.body.innerText), leak5 = () => (/.{0,60}(deep dive|\d+ min\b).{0,60}/i.exec(document.body.innerText) || [''])[0];
    await start(QS[1], by('Taylor'), [0, 0.5, 0.5]);
    await turn('What is the goal?', 'Problem navigation'); const c5a = lastCall().input, rules5 = c5a[0].content;
    ok('21 the clock line names the deep dives of the round', /Deep dives that wait: Modeling, about 6 min; Evaluation, about 4 min\. Start each one when the candidate is on its area, or ask it at the end, when every area has had its turn\./.test(c5a[c5a.length - 1].content), c5a[c5a.length - 1].content);
    ok('21 the rules keep the time private, and say how to go deep inside an area', /Never say how many minutes a phase has, and never say that a deep dive is planned, starts or ends/.test(rules5) && /- You go deep inside an area, while the candidate is on it/.test(rules5) && /"deep": false, "below": false, "end": false/.test(rules5) && /\n- deep: true when your message asks a question of a deep dive/.test(rules5), rules5.slice(-3000, -2000));
    ok('21 the rules ask for one question per message, and say which area an answer during a deep dive is on', /\n- Ask one question at a time, then stop: one question mark per message, and one thing to answer\. When a second question comes to mind, keep it for your next message\./.test(rules5)
      && /An answer to a question of your deep dive is on the area of that deep dive, also when it touches another area\. A message that answers it in a few words and then lays out another area is on that other area\./.test(rules5)
      && /"deep": false, "below": false, "end": false/.test(rules5) && /\n- below: true when your message asks a follow-up that goes below the core of an area: .* Every question of a deep dive is one\. false for a question about a point of the core, also when that point is still missing or when you ask about it a second time, for "go on", and for an answer to the candidate\. The room counts them for each area\./.test(rules5)
      && /When the candidate moves on to another area in the middle of a deep dive, you may ask one more question of it first, once\. Then follow them\./.test(rules5), rules5.slice(0, 3000));
    ok('21 the rules say that the candidate sets the order, and that a question on another area waits', /\n- The candidate sets the order of the design\. .* Never tell them which area comes next, and never move them on because an area took long\./.test(rules5) && /\n- A question of yours about another area waits\. Ask it when the candidate is on that area, or at the end of the round/.test(rules5) && /\n- A deep dive waits for the candidate too\./.test(rules5) && /\n- The candidate keeps the time, and the room reminds them of it in your voice/.test(rules5) && !/OVER TIME|After it/.test(rules5), rules5.slice(-6000, -4500));
    min5(7.8); await turn('Now the data.', 'Training data'); const none5 = line5();
    ok('21 an area without a deep dive gets short questions', / No deep dive falls in this area: ask one or two short questions at most\./.test(none5), none5);
    min5(4.8); await turn('The features.', 'Features'); min5(3.8); await turn('The model.', 'Modeling'); min5(3); const falls5 = line5();
    ok('21 the area of a deep dive says when to start it', / A deep dive falls in this area: about 6 min\. Start it when the candidate has given the main points of the area\./.test(falls5), falls5);
    min5(5); const now5 = line5(); min5(-5);
    ok('21 and after the minutes of the area itself, to start it now', / A deep dive falls in this area: about [56] min\. Start it in this message\./.test(now5), now5);
    await turn('Two towers, then a ranker.', 'Modeling', true); min5(4); await turn('Cross entropy.', 'Modeling', true); const run5 = line5();
    ok('21 the clock line counts the running deep dive', / The deep dive of this area has taken 04:0\d of about 6 min\./.test(run5) && !/End it/.test(run5), run5);
    min5(2.5); await sleep(1300); const over5 = line5();
    ok('21 the room does not cut a deep dive short, and the clock line says when it is over', nowPhase() === 'Modeling' && / has taken 06:3\d of about 6 min\. End it in this message: let the candidate go on with the design\./.test(over5) && !/THE ROUND IS LATE/.test(over5), nowPhase() + ' ' + over5);
    await turn('Because the label is rare.', 'Modeling'); const done5 = line5();
    ok('21 after it, short questions again', / The deep dive of this area is over: ask one or two short questions at most\./.test(done5) && /Deep dives that wait: Evaluation, about 4 min\./.test(done5), done5);
    ok('21 the candidate sees none of it', hidden(), leak5());
    min5(1); await turn('Next, the evaluation.', 'Evaluation'); min5(4); await turn('An A/B test.', 'Evaluation', true); min5(3.5); await turn('For two weeks.', 'Evaluation'); await turn('The launch.', 'Deployment'); const last5 = line5();
    ok('21 when every area had its turn, the time up to the last part goes to a missing point and then to the areas that were tested least', / Every part has had its turn\. "Questions for Taylor" is due in about \d+ min, and until then the round goes on: do not close\. When the candidate asks you a question of their own before that, answer it in a sentence and go on\. When the candidate has nothing to add, ask about each point that the design needs and that is missing from the core of an area, whichever area it is: one question per point\. Only when each of them has had its question, use the time on the areas that you have tested least\. Your follow-ups below the core so far: Problem navigation 0, Training data 0, Features 0, Deployment 0, Evaluation 1, Modeling 2\. Stay on Deployment until it has two\. Then go to Problem navigation, also when the candidate is on another area\. In an area, go deeper on its thinnest answer: two or three questions on that one point, one at a time\./.test(last5)
      && window.__dueOk(last5) && !/that wait|No turn yet|No deep dive falls|It can take|ask one or two short questions|name no area/.test(last5), last5);
    ok('21 and still the candidate sees none of it', hidden(), leak5());
    // a short follow-up below the core counts too, for the area that it is about, and the list puts the least tested area first
    window.__replies.push('Go on.\n@@STATE\n' + JSON.stringify({phase: 'Problem navigation', deep: false, below: true, end: false, diagram: '', note: ''})); await sendText('I would split the 160 ms.', 450); const count5 = line5();
    ok('21 the room counts each follow-up below the core for the area that it is about', / Your follow-ups below the core so far: Training data 0, Features 0, Deployment 0, Problem navigation 1, Evaluation 1, Modeling 2\. Stay on Problem navigation until it has two\. Then go to Training data, also when the candidate is on another area\. In an area, /.test(count5) && hidden(), count5);
    window.__replies.push('Go on.\n@@STATE\n' + JSON.stringify({phase: 'Problem navigation', deep: false, below: true, end: false, diagram: '', note: ''})); await sendText('Sixty of them for ranking.', 450); const two5 = line5();
    ok('21 an area stays until it has two follow-ups, and then the least tested area comes', / Your follow-ups below the core so far: Training data 0, Features 0, Deployment 0, Evaluation 1, Problem navigation 2, Modeling 2\. Go to Training data, also when the candidate is on another area, and stay there until it has two\. In an area, go deeper on its thinnest answer/.test(two5) && hidden(), two5);
    // the last part starts when it is due, and not before: a reply that goes there earlier leaves the round in its area
    window.__replies.push('The ranker first.\n@@STATE\n' + JSON.stringify({on: '', phase: 'Questions for Taylor', deep: false, below: false, end: false, diagram: '', note: ''})); await sendText('A question for you: what would the team build first?', 450); const lp5a = line5();
    ok('21 a reply that goes to the last part before it is due leaves the round in its area', nowPhase() === 'Problem navigation' && / "Questions for Taylor" is due in about \d+ min, and until then the round goes on: do not close\./.test(lp5a) && /"Questions for Taylor" starts only when the clock line says that it is due\./.test(lastCall().input[0].content), nowPhase() + ' ' + lp5a);
    const lp5m = /\[Room clock\] (\d+):(\d\d) used of 45:00/.exec(lp5a); min5(45 - Number(lp5m[1]) - Number(lp5m[2]) / 60 - 2.5);        // 30 seconds before the last part is due: it may start now
    window.__replies.push('Any questions for me?\n@@STATE\n' + JSON.stringify({on: '', phase: 'Questions for Taylor', deep: false, below: false, end: false, diagram: '', note: ''})); await sendText('That is all from me.', 450); const lp5b = nowPhase();
    ok('21 and it starts when it is due', lp5b === 'Questions for Taylor', lp5b);
    await sendText('end'); const f5 = window.__json[window.__json.length - 1].input, rows5 = qa('#phases li').map(e => e.textContent).join(' | '), time5 = f5.slice(f5.indexOf('=== TIME ==='), f5.indexOf('Reply with only one JSON'));
    ok('21 the panel shows them after the end', /Modeling1\d:\d\dwith a deep dive of 06:3\d \| Evaluation07:3\dwith a deep dive of 03:3\d \| Deployment00:0\d/.test(rows5), rows5);
    ok('21 the feedback knows how long they took', /; Modeling 1\d:\d\d of 14 min, with a deep dive of 06:3\d \(planned: 6 min\); Evaluation 07:3\d of 9 min, with a deep dive of 03:3\d \(planned: 4 min\); Deployment 00:0\d of 3 min; /.test(time5), time5);
    if (STOP <= 21) return out();

    // the interviewer decides: a deep dive in another area takes the minutes of the next one that may be there. Morgan's draw here: deployment 4, evaluation 3, modeling 3
    const items = () => deep5(QS[1]).map(d => d.phase + ' ' + d.minutes + (d.gone ? ' gone' : '')).join(', ');
    await start(QS[1], by('Morgan'), [0.9, 0.5, 0.9, 0, 0.9]); const drawn5 = items();
    await turn('The data first.', 'Training data', true); const moved5 = items(), at5 = line5();
    ok('21 a deep dive in another area takes the minutes of one to come', drawn5 === 'Deployment 4, Evaluation 3, Modeling 3' && moved5 === 'Training data 4, Evaluation 3, Modeling 3' && / has taken 00:0\d of about 4 min\./.test(at5) && /; Deployment, about 3 min; /.test(at5), drawn5 + ' -> ' + moved5 + ' ' + at5);
    // one that did not start waits in its area, and moves nowhere. The clock line lists it, its time comes when the candidate is back there, and the record says when it never started
    await turn('The model.', 'Modeling'); min5(1); await turn('Before that, the features.', 'Features'); const left5 = items(), waits5 = line5();
    ok('21 one that did not start waits in its area', left5 === moved5 && /Deep dives that wait: Evaluation, about 3 min; Modeling, about 3 min\. Start each one when the candidate is on its area, or ask it at the end, when every area has had its turn\./.test(waits5), left5 + ' ' + waits5);
    min5(2); await turn('Back to the model.', 'Modeling'); const again5 = line5();
    ok('21 when the candidate comes back its time has come, and the time of the area goes on counting', / A deep dive falls in this area: about 3 min\. Start it (in this message|when the candidate has given the main points of the area)\./.test(again5) && /Phase now: Modeling, 01:0\d in\./.test(again5), again5);
    min5(7.5); await turn('And the evaluation.', 'Evaluation'); const stay5 = items(), l5 = line5(); await sendText('end'); const g5 = window.__json[window.__json.length - 1].input;
    ok('21 one that never started is in the record, and the feedback knows that the order is no fault', stay5 === moved5 && /Deep dives that wait: Modeling, about 3 min\./.test(l5) && /; Modeling 08:3\d of 10 min, and its deep dive of 3 min did not start; /.test(g5)
      && g5.includes('The candidate chose the order of the areas, and could come back to one: the order is no fault, and the time of a part is the sum of its visits. Judge each area by everything that the candidate said about it, at any time of the round.'), stay5 + ' ' + l5 + ' ' + g5.slice(g5.indexOf('=== TIME ==='), g5.indexOf('=== TIME ===') + 900));
    // a specialist's own area keeps its minutes when they go deep elsewhere. Quinn's draw here: training data 6, evaluation 4
    await start(QS[1], by('Quinn'), [0, 0.5, 0.9]); await turn('The model.', 'Modeling', true); min5(2); await turn('A ranker.', 'Modeling'); const extra5 = items(); await sendText('end'); const e5 = window.__json[window.__json.length - 1].input;
    ok('21 a deep dive outside the areas of a specialist takes no minutes from them', extra5 === 'Training data 6, Evaluation 4, Modeling 0' && /; Modeling 02:0\d of 6 min, with a deep dive of 02:0\d; /.test(e5), extra5 + ' ' + e5.slice(e5.indexOf('=== TIME ==='), e5.indexOf('=== TIME ===') + 500));
    // the deep dive of a question stays in its area until it has taken place
    const x5 = QS.find(x => x.deep.length), what5 = x5.deep[0].what;
    await start(x5, by('Taylor')); await turn('The data.', 'Training data'); const own5 = line5(); min5(2); await turn('The features.', 'Features'); const back5 = line5();
    ok('21 the deep dive of ' + x5.id + ' comes first, and waits in its area', own5.includes(' A deep dive falls in this area: about ' + x5.deep[0].min + ' min (' + what5 + ').') && back5.includes(' Deep dives that wait: Training data, about ' + x5.deep[0].min + ' min (' + what5 + ')') && back5.includes('or ask it at the end, when every area has had its turn.'), own5 + ' || ' + back5);
    await start(x5, by('Taylor')); await turn('The data.', 'Training data'); min5(11.5); await turn('The features.', 'Features'); const kept5 = line5();
    ok('21 also when the area has used all of its minutes', kept5.includes(' Deep dives that wait: Training data, about ' + x5.deep[0].min + ' min (' + what5 + ')'), kept5);
    for (const n of ['Modeling', 'Evaluation', 'Deployment']) { min5(3); await turn('Next.', n, n === 'Modeling'); } const wait5 = line5();
    ok('21 when every area had its turn, the clock line sends the interviewer back to the one that waits, and not to the weakest area', wait5.includes('(' + what5 + ')') && /Every area has had its turn\. Ask (them when the candidate is done with this area|the first one in this message), and say that you would like to go back to that part\./.test(wait5) && !/weakest area/.test(wait5), wait5);
    await turn('My questions.', 'Questions for Taylor'); min5(3); await turn('One more point.', 'Training data', true); const end5 = line5();
    ok('21 with nothing left to wait, the clock line lists nothing, and the deep dive that runs is finished first', !/No turn yet|that wait|End it in this message/.test(end5) && / The deep dive of this area has taken 00:0\d of about \d+ min: finish it first\. Then ask about each point that the design needs and that is missing from the core of an area, whichever area it is: one question per point\. Only when each of them has had its question, use the time on the areas that you have tested least\. Your follow-ups below the core so far: /.test(end5), end5);
    // who goes deep after the design, and a question with a plan of its own
    await start(QS[1], by('Riley')); await turn('What is the goal?', 'Problem navigation'); const r5 = lastCall().input;
    ok('21 Riley goes deep after the design', /- You go deep in the phase "Deep dives", after the design/.test(r5[0].content) && !/inside an area, while/.test(r5[0].content) && /; Deep dives, about 10 min; /.test(line5()) && / Your phase "Deep dives" comes after the design: start it when every area has had its turn, or when this line says that its time has come\./.test(line5()) && !/deep dive (falls|of this area)|that wait/.test(line5()), line5());
    await start(QS.find(x => x.plan.length), by('Taylor')); await turn('What is the goal?', 'Problem navigation'); const p5 = lastCall().input[0].content;
    ok('21 a question with its own plan says how deep to go', /- This question says how deep to go in each area/.test(p5) && !/- You go deep /.test(p5), p5.slice(-5000, -4000));

    // a deep dive that is running ends when the candidate goes on to another area, and when the interview ends. The room ends none. Taylor's draw here: modeling 6, evaluation 4
    const until = async (name, max) => { for (let t = 0; t < max && nowPhase() !== name; t += 0.1) { min5(0.1); window.onTick(); } return nowPhase() === name; };
    const said5 = () => qa('#log .msg.clock').map(e => e.textContent.replace(/^.*? at \d\d:\d\d/, '')).join(' | ');
    await start(QS[1], by('Taylor'), [0, 0.5, 0.5]); min5(8); await turn('The data.', 'Training data'); min5(5); await turn('The features.', 'Features'); min5(4); await turn('The model.', 'Modeling'); min5(8);
    await turn('A ranker.', 'Modeling', true); const cut5 = await until('Evaluation', 12); min5(1); await turn('The metrics.', 'Evaluation', true); min5(2); await sendText('end'); const cutRows = qa('#phases li').map(e => e.textContent).join(' | ');
    ok('21 the room ends no deep dive: it runs until the candidate goes on, and until the interview ends', !cut5 && /Modeling2\d:\d\dwith a deep dive of 1[34]:\d\d \| Evaluation02:\d\dwith a deep dive of 02:0\d/.test(cutRows), cut5 + ' ' + cutRows);

    // an order of the candidate's own: the model first, then back and forth. The room follows, and the time of an area adds up over its visits. Morgan's draw: deployment 4, evaluation 3, modeling 3
    await start(QS[1], by('Morgan'), [0.9, 0.5, 0.9, 0, 0.9]); min5(5); await turn('The model first.', 'Modeling'); const first5 = line5(); min5(4); await turn('Now the data.', 'Training data'); min5(3);
    await turn('Back to the model.', 'Modeling'); min5(2); const return5 = line5(), marks5 = qa('#phases li').map(e => e.className || '-').join(' ');
    ok('21 the candidate can start with the model: the clock line lists the parts with no turn, and names no next one', /Phase now: Modeling, 00:0\d in\./.test(first5) && / No turn yet, before this message: Training data, about \d+ min; Features, about \d+ min; Evaluation, about \d+ min; Deployment, about \d+ min; Questions for Morgan, about 2 min\./.test(first5) && !/After it|OVER TIME|Next/.test(first5), first5);
    await turn('The features.', 'Features'); min5(1); await turn('Once more the model.', 'Modeling'); const third5 = line5();
    ok('21 on a return the time of the area goes on, also the second time, and the panel marks the parts that had a turn', /Phase now: Modeling, 06:0\d in\./.test(return5) && / No turn yet, before this message: Features, about \d+ min; Evaluation, about \d+ min; Deployment, about \d+ min; Questions/.test(return5) && marks5 === 'done done - now - - -'
      && /Phase now: Modeling, 06:0\d in\./.test(third5), return5 + ' ' + marks5 + ' ' + third5);

    // an answer counts for the area that it was about, and the reply says which one that was: the room learns of a new area only from the reply
    const parts5 = () => /Time per part, used of planned: (.*?)\. Where/.exec(window.feedbackPrompt('', false))[1];
    await start(QS[1], by('Morgan'), [0.9, 0.5, 0.9, 0, 0.9]); await turn('What is the goal?', 'Problem navigation');
    min5(4); await turn('The goal is visits. Next, the data.', 'Training data', false, 'Problem navigation'); const said5a = parts5();
    min5(3); await turn('Two towers, then a ranker.', 'Modeling', false, 'Modeling'); const went5 = parts5();
    min5(2); await turn('One thing on the features: distance.', 'Modeling', false, 'Features'); const third5b = parts5(), on5 = line5();
    ok('21 an answer counts for the area that it was about: the part before when the candidate only says where they go next', /^Problem navigation 04:0\d of /.test(said5a) && /; Training data 00:0\d of /.test(said5a), said5a);
    ok('21 the new area when they went there without a word', /; Training data 00:0\d of /.test(went5) && /; Modeling 03:0\d of /.test(went5), went5);
    ok('21 and a third one, which then has had its turn', /; Features 02:0\d of /.test(third5b) && /; Modeling 03:0\d of /.test(third5b) && !/No turn yet, before this message: [^.]*Features/.test(on5) && /Phase now: Modeling, 03:0\d in\./.test(on5), third5b + ' || ' + on5);
    // an answer that went on to another area while a deep dive ran counts for that area, which then has had its turn, and the deep dive does not count it.
    // A reply that names no area changes nothing
    min5(1); await turn('The loss.', 'Modeling', true); min5(2); await turn('A sum of two terms. Now the evaluation: an A/B test for two weeks.', 'Modeling', true, 'Evaluation'); const deepOn5 = parts5(), deepLine5 = line5();
    min5(1); await turn('Done with the loss.', 'Modeling', false, ''); const noArea5 = parts5();
    ok('21 an answer that went on to another area during a deep dive counts for that area, and not for the deep dive', /; Modeling 04:0\d of /.test(deepOn5) && /; Evaluation 02:0\d of /.test(deepOn5) && !/No turn yet, before this message: [^.]*Evaluation/.test(deepLine5)
      && / The deep dive of this area has taken 00:0\d/.test(deepLine5) && /; Modeling 05:0\d of \d+ min, with a deep dive of 01:0\d/.test(noArea5), deepOn5 + ' || ' + noArea5 + ' || ' + deepLine5);
    // the time in a part of the interviewer's own stays there
    await start(QS[1], by('Jordan')); for (const n of ['Modeling', 'Training data', 'Features', 'Deployment', 'Evaluation']) { min5(2); await turn('Next.', n); } await turn('That is my design.', 'Deep dives');
    min5(3); await turn('Then the model changes like this.', 'Deep dives', true, 'Modeling'); const ownOn5 = parts5();
    ok('21 and the time in a part of the interviewer stays there', /; Modeling 02:0\d of /.test(ownOn5) && /; Deep dives 03:0\d of /.test(ownOn5), ownOn5);

    // a late round: the candidate stays 30 minutes in one area. The room says only its reminders, and the clock line tells the interviewer to keep short
    await start(QS[1], by('Morgan'), [0.9, 0.5, 0.9, 0, 0.9]); await turn('The data.', 'Training data'); const stays5 = await until('Features', 30), lateLine5 = line5();
    ok('21 in a late round the room still moves nobody, and the clock line keeps the interviewer short', !stays5 && nowPhase() === 'Training data' && / THE ROUND IS LATE: the parts with no turn yet need the time that is left\. Ask at most one short question here, and start no deep dive\. The candidate still chooses where to go\. No turn yet, before this message: Features, about \d+ min; /.test(lateLine5) && !/A deep dive falls|Start it/.test(lateLine5) && !/move on|Next,/.test(said5()), nowPhase() + ' ' + lateLine5 + ' ' + said5());

    // deep dives that did not start wait until every area has had its turn: then the clock line sends the interviewer back for them. Taylor's draw: modeling 6, evaluation 4
    await start(QS[1], by('Taylor'), [0, 0.5, 0.5]); for (const n of ['Modeling', 'Evaluation', 'Training data', 'Features']) { min5(3); await turn('Next.', n); } const mid5 = line5(); min5(3); await turn('And the launch.', 'Deployment'); const all5 = line5();
    await turn('That is the design.', 'Modeling', true); min5(2); const goes5 = line5();
    ok('21 deep dives that did not start wait for the end', /Deep dives that wait: Modeling, about 6 min; Evaluation, about 4 min\. Start each one when the candidate is on its area, or ask it at the end, when every area has had its turn\./.test(mid5) && /Deep dives that wait: Modeling, about 6 min; Evaluation, about 4 min\. Every area has had its turn\. Ask them when the candidate is done with this area, and say that you would like to go back to that part\./.test(all5), mid5 + ' || ' + all5);
    ok('21 and the interviewer goes back for them', / The deep dive of this area has taken 02:0\d of about 6 min\./.test(goes5) && /Deep dives that wait: Evaluation, about 4 min\. Every area has had its turn\./.test(goes5), goes5);
    await start(QS[1], by('Taylor'), [0, 0.5, 0.5]); for (const n of ['Modeling', 'Evaluation', 'Training data', 'Features', 'Deployment']) { min5(6.7); await turn('Next.', n); } const short5 = line5();
    ok('21 when only their minutes are left, it goes back at once', /Every area has had its turn\. Ask the first one in this message, and say that you would like to go back to that part\./.test(short5), short5);

    // Riley goes deep after the design. The room starts that part by the clock, when its minutes are what is left of the round. It moves the candidate to no area
    await start(QS[1], by('Riley')); await turn('The data.', 'Training data'); min5(5); await turn('The evaluation.', 'Evaluation'); min5(5); await turn('Back to the features.', 'Features');
    const early5 = await until('Deep dives', 23.2), was5 = nowPhase(), soon5 = line5(), due5 = await until('Deep dives', 1.5);
    ok('21 the room moves the candidate to no area, and starts Riley\'s deep dives when only their minutes are left', !early5 && was5 === 'Features' && due5 && /Let's stop the design there\. Pick the part you want to go deeper on\.$/.test(said5()) && !/move on|Next/.test(said5()), was5 + ' ' + due5 + ' ' + said5());
    ok('21 the clock line says so first', / No turn yet, before this message: Modeling, about \d+ min; Deployment, about \d+ min; Deep dives, about 10 min; Questions for Riley, about 2 min\. The time that is left is what your phase "Deep dives" needs: start it in this message\./.test(soon5), soon5);
    // a persona that rarely interrupts lets the candidate finish what they are typing, for up to 3 minutes
    const typing5 = async (name, max) => { for (let t = 0; t < max && nowPhase() !== name; t += 0.1) { min5(0.1); type('and then'); window.onTick(); } return nowPhase() === name; };
    await start(QS[1], by('Riley')); await turn('The data.', 'Training data'); min5(33.9); const held5 = await typing5('Deep dives', 1.9), let5 = await typing5('Deep dives', 0.6); type('');
    await start(QS[1], by('Jordan')); await turn('The data.', 'Training data'); min5(33.5); const cuts5 = await typing5('Deep dives', 0.8), jordan5 = said5(); type('');
    ok('21 Riley lets the candidate finish typing for up to 3 minutes, and Jordan does not wait', !held5 && let5 && cuts5 && /I have some new information for you\. Ready\?$/.test(jordan5), [held5, let5, cuts5, jordan5].join(' '));
    // when the design is laid out early, the clock line tells Riley to start the deep dives, and the room adds no line about it
    await start(QS[1], by('Riley')); for (const n of ['Modeling', 'Training data', 'Features', 'Deployment', 'Evaluation']) { min5(3); await turn('Next.', n); } const done5r = line5();
    await turn('That is my design.', 'Deep dives'); const ends5 = await until('Questions for Riley', 22);
    const clock5 = l => { const m = /\[Room clock\] (\d+):(\d\d) used/.exec(l); return Number(m[1]) + Number(m[2]) / 60; };
    const goesOn5 = line5(); min5(42.5 - clock5(goesOn5)); const near5 = line5(); min5(1.5); const lastDue5 = line5();       // at about 37 minutes, then at 42:30, and then at 44
    ok('21 the last part is due one question before its own minutes, because a question and its answer take about a minute', /The time that is left is what "Questions for Riley" needs: go to it in this message\./.test(near5) && Math.abs(clock5(near5) - 42.5) < 0.1 && clock5(goesOn5) < 41, near5);
    ok('21 when every part has had its turn, the round goes on to its end, and the clock line says when the last part is due', / Every part has had its turn\. "Questions for Riley" is due in about \d+ min, and until then the round goes on: do not close\. When the candidate asks you a question of their own before that, answer it in a sentence and go on\. First come the deep dives of this phase, as the persona says\. Then ask about each point that the design needs and that is missing from the core of an area, whichever area it is: one question per point\. Only when each of them has had its question, use the time on the areas that you have tested least\. Take an area where fewer than two of your questions went below the core, and stay there until it has two\. In an area, go deeper on its thinnest answer: two or three questions on that one point, one at a time\./.test(goesOn5) && window.__dueOk(goesOn5) && !/go to it in this message/.test(goesOn5)
      && / Every part has had its turn\. The time that is left is what "Questions for Riley" needs: go to it in this message\. The round still has about \d+ min: do not say that the time is up\. Hints/.test(lastDue5) && !/do not close|ask what you need most|It can take/.test(lastDue5) && !/Every part has had its turn/.test(done5r), goesOn5 + ' || ' + lastDue5);
    ok('21 when the design is complete early, Riley starts the deep dives, and the room adds no line of its own', / No turn yet, before this message: Deep dives, about 10 min; Questions for Riley, about 2 min\. Every area has had its turn: start your phase "Deep dives" when the candidate is done with this one\./.test(done5r) && !ends5 && nowPhase() === 'Deep dives' && !/stop the design/.test(said5()), done5r + ' ' + said5());
    // the last part belongs to the candidate: the clock line tells the interviewer to ask nothing there
    await turn('I have a question.', 'Questions for Riley'); const lastPart5 = line5();
    ok('21 in the last part the clock line says how much of the round is left, and asks for no more questions of the interviewer', /Phase now: Questions for Riley/.test(lastPart5)
      && / This is the last part\. The round has about \d+ min left: answer the candidate's question, and ask whether they have another one\. Close when they have none, and do not say that the time is up\./.test(lastPart5) && !/ask what you need most|do not close|No turn yet/.test(lastPart5), lastPart5);

    // the reminders of the time: each persona has its own points and words, and the lists follow what the candidate has covered
    const fill5 = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => v[k]), names5 = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]), low5 = n => n.charAt(0).toLowerCase() + n.slice(1);
    const checks5 = iv => (iv.settings.time_checks === 'none' ? [] : iv.settings.time_checks.split(', ').map(Number)), wrong5 = [];
    for (let k = 0; k < IVS.length; k++) {
      const iv = IVS[k], L = iv.lines, got = [];
      await start(QS[1], k); await turn('The model first.', 'Modeling'); min5(6); await turn('Then the data.', 'Training data');
      for (let t = 6, n = 0; t < 39.5 && !/^(Deep|Questions)/.test(nowPhase()); t += 0.25) { min5(0.25); window.onTick(); const all = qa('#log .msg.clock'); for (; n < all.length; n++) got.push(all[n].textContent.replace(/^.*? at \d\d:\d\d/, '')); }
      const want = checks5(iv).map(m => fill5(L.time_check, {left: m, covered: 'problem navigation, training data and modeling'}) + (L.time_open ? ' ' + fill5(L.time_open, {remaining: 'features, evaluation and deployment'}) : ''));
      if (got.filter(g => g !== L.idle && g !== L.own_part).join(' | ') !== want.join(' | ') || nowPhase() !== (L.own_part ? 'Deep dives' : 'Training data')) wrong5.push(iv.name + ': ' + got.join(' | ') + ' (' + nowPhase() + ')');
    }
    ok('21 each interviewer reminds of the time at their own points and in their own words, and moves nobody', !wrong5.length, wrong5.join(' || '));
    // reminders that are due together say one thing, and the five-minute line takes the place of a reminder
    await start(QS[1], by('Morgan')); await turn('The data.', 'Training data'); min5(36); window.onTick(); window.onTick(); const both5 = said5();
    await start(QS[1], by('Morgan')); await turn('The data.', 'Training data'); min5(41); window.onTick(); window.onTick(); const five5 = said5();
    ok('21 reminders that are due together say one thing', /^A time check: we have about 9 minutes left\. So far we have covered problem navigation and training data\. Please mind the time\.$/.test(both5) && /^We have about five minutes left\.$/.test(five5), both5 + ' || ' + five5);
    // an area that the candidate has only just begun is not yet in the list of what was covered. After 2 minutes it is
    await start(QS[1], by('Morgan')); min5(24); await turn('Now the model.', 'Modeling'); min5(1.2); window.onTick(); window.onTick(); const begun5 = said5();
    await start(QS[1], by('Morgan')); min5(22); await turn('Now the model.', 'Modeling'); min5(3.2); window.onTick(); window.onTick(); const stayed5 = said5();
    ok('21 a reminder does not call an area covered that the candidate has only just begun', /So far we have covered problem navigation\. Please mind the time\./.test(begun5) && /So far we have covered problem navigation and modeling\. Please mind the time\./.test(stayed5), begun5 + ' || ' + stayed5);
    // while areas are open, the clock line tells the interviewer to name none of them. In the last five minutes it may ask about one
    await start(QS[1], by('Quinn')); await turn('The model.', 'Modeling'); const open5a = line5(); min5(41); const open5b = line5();
    ok('21 while areas are open, the clock line tells the interviewer to name none of them', / No turn yet, before this message: [^.]*\. The candidate chooses when each area comes: name no area that has had no turn, unless they ask what to cover or say that the design is complete\./.test(open5a)
      && !/name no area/.test(open5b) && /Less than 5 minutes remain: ask what you need most, also about an area that has had no turn\./.test(open5b), open5a + ' || ' + open5b);
    const fb5 = window.feedbackPrompt('', false);
    ok('21 the feedback counts a point whenever it came, an ambiguity that was asked about or assumed aloud, and the candidate\'s own words', /A point counts the same at any time of the round: early, late, or on a return to its area\. A return is no fault in itself, also for the indicator Communication\./.test(fb5)
      && /\n- An ambiguity of the prompt counts as cleared when the candidate asked about it, or said an assumption about it aloud\. It counts also when the interviewer left that question without an answer\./.test(fb5)
      && /trust the transcript\. Take what the candidate said from their own lines, and not from what you said about them in yours\. Before you write that a point was missing, look for it in the candidate's lines of the whole transcript: it may stand in the part on another area, or in a later answer\./.test(fb5)
      && /Seven rules go with the table:/.test(fb5) && /\n- When the other needed points of an area are there in full, one needed point may be there in short: the candidate said what the part is and what it does in the design\. It counts, and what it leaves out is a smaller point, which takes off a tenth or two\. It counts as vague when the interviewer asked about it and the answer gave no more\. An area that is short as a whole is thin\./.test(fb5), fb5.slice(0, 1200));
    ok('21 the feedback counts no move of the interviewer against the candidate', /Give no advice to take the areas in another order\. When you opened an area yourself while the candidate was still laying out the design, that was your choice and no fault of theirs: it is one only when they had said that the design was complete\. An end of the round before the time was up was your choice too, unless the candidate asked for it\. Advise a cut only when an area came short because the time ran out: a part that the candidate did not know gains nothing from a spare minute\. What to cut can only be something that the candidate chose to say: never an answer to your own question, and never a part that they said twice because you held them back\./.test(fb5)
      && /\n- A follow-up counts for one area: the one that its question is about\./.test(fb5) && / A point that counts is no gap\.\n/.test(fb5) && /When no area lacked time, advise no cut/.test(fb5), fb5.slice(fb5.indexOf('=== TIME'), fb5.indexOf('=== TIME') + 900));
    // the five-minute line says the time. A persona that names what it has not heard does so here too, and only while the candidate lays out the design
    await start(QS[1], by('Sam')); await turn('The data.', 'Training data'); min5(41); window.onTick(); window.onTick(); const sam5 = said5();
    await start(QS[1], by('Sam')); for (const n of ['Modeling', 'Training data', 'Features', 'Deployment', 'Evaluation']) { min5(3); await turn('Next.', n); } min5(25.5); window.onTick(); window.onTick(); const samAll5 = said5();
    ok('21 the five-minute line names what has had no turn only with a persona that says such things, and sends nobody there', sam5 === "About five minutes left. I have heard nothing on features, modeling, evaluation and deployment yet." && samAll5 === 'About five minutes left.' && !/use them|spend them|Quick ones/.test(sam5 + samAll5), sam5 + ' || ' + samAll5);
    // once the interviewer's own part has begun, the room gives no reminder of the time before the last five minutes
    await start(QS[1], by('Jordan')); for (const n of ['Modeling', 'Training data', 'Features', 'Deployment', 'Evaluation']) { min5(2); await turn('Next.', n); } await turn('That is my design.', 'Deep dives');
    min5(11); window.onTick(); window.onTick(); const inOwn5 = said5(); min5(19.5); window.onTick(); window.onTick(); const ownFive5 = said5();       // at 21:00, past Jordan's point, and at 40:30
    ok('21 no reminder of the time once the part of the interviewer has begun, and then the five-minute line alone', !/time check|minutes left/.test(inOwn5) && /(^|\| )About five minutes left\.$/.test(ownFive5) && !/time check/.test(ownFive5) && nowPhase() === 'Deep dives', inOwn5 + ' || ' + ownFive5);
    // a session that was saved before 2026-12-31 can hold a deep dive that is marked as gone: it opens, and that one waits no more
    await start(QS[1], by('Taylor'), [0, 0.5, 0.5]); await turn('The model.', 'Modeling'); await turn('The data.', 'Training data'); location.hash = 'questions'; await sleep(200);
    const key5 = 'mock-room-v1-' + QS[1].id, old5 = JSON.parse(localStorage.getItem(key5)); old5.deep[0].gone = true; old5.fired = {over2: 1}; localStorage.setItem(key5, JSON.stringify(old5)); location.hash = QS[1].id; await sleep(300);
    const open5 = line5();
    ok('21 a session saved with a deep dive that was gone opens, and only the other one waits', /Deep dives that wait: Evaluation, about 4 min\. Start each one/.test(open5) && !/NaN|undefined/.test(open5), open5.slice(open5.indexOf(' No turn yet')));

    // whole rounds in an order of the candidate's own, with returns: the room moves nobody between the areas, the time of each part adds up over its visits,
    // and every line that the room says is one of the persona's, with the right lists. The interviewer does what the clock line says
    const phase5 = () => /Phase now: (.*?), \d+:\d\d in\./.exec(line5())[1], mix5 = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
    const fits5 = (tpl, text) => { const keys = [], m = new RegExp('^' + tpl.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, (all, key) => { keys.push(key); return '(.+?)'; }) + '$').exec(text); return m && Object.fromEntries(keys.map((key, i) => [key, m[i + 1]])); };
    const missed5 = [];
    for (const x of QS) for (let k = 0; k < IVS.length; k++) {
      await start(x, k);
      const iv = IVS[k], L = iv.lines, tc = checks5(iv), names = qa('#phases li').map(e => e.textContent), areas = x.areas.map(a => a.name), own = names.find(n => n === 'Deep dives'), end = names[names.length - 1];
      // the candidate's order: the areas after the first one in any order, with two returns, one of them to the first area
      const order = mix5(areas.slice(1)); order.splice(1 + Math.floor(Math.random() * order.length), 0, areas[0]); order.splice(2 + Math.floor(Math.random() * (order.length - 1)), 0, order[0]);
      const stay = order.map(() => 1 + Math.random() * 6), spent = {}, had = new Set([areas[0]]); let step = 0, here = 0, bad5 = '', n = 0, reminded = 0;
      for (let t = 0.5; t <= 46; t += 0.5) {
        min5(0.5); const was = phase5(); window.onTick(); const now = phase5(), l = line5();
        spent[was] = (spent[was] || 0) + 0.5;
        if (/NaN|undefined|Infinity|After it|OVER TIME/.test(l)) bad5 = l;
        // only a part of the interviewer's own starts by the clock, and the last part at time up
        if (now !== was && !(now === own && 45 - t < 11.01) && !(now === end && t >= 45)) bad5 = 'the room moved from ' + was + ' to ' + now + ' at ' + t;
        for (const all = qa('#log .msg.clock'); n < all.length; n++) {
          const text = all[n].textContent.replace(/^.*? at \d\d:\d\d/, ''), open = areas.filter(a => !had.has(a)), f = L.time_check && fits5(L.time_check + (L.time_open && open.length ? ' ' + L.time_open : ''), text);
          if (f) {
            // an area that the candidate has only just begun, with less than 2 minutes, is not covered yet. Near 2 minutes both lists are right
            const all5 = areas.filter(a => had.has(a)), less5 = all5.filter(a => a !== now), short5 = less5.length ? less5 : all5, in5 = spent[now] || 0;
            const fine5 = [in5 >= 2 ? all5 : short5].concat(Math.abs(in5 - 2) <= 0.51 ? [all5, short5] : []).some(a => f.covered === names5(a.map(low5)));
            reminded++; if (!tc.some(m => Math.abs(m - Number(f.left)) <= 1) || !fine5 || (f.remaining && f.remaining !== names5(open.map(low5)))) bad5 = 'a wrong reminder at ' + t + ': ' + text + ' (in ' + now + ' for ' + in5 + ' min)';
          }
          else if (![L.idle, L.own_part, L.time_up].includes(text)) {
            // the five-minute line: the persona's words, and what has had no turn only while the candidate is in the design and the persona says such things
            const inDesign = areas.includes(now), five = L.five_left + (L.time_open && open.length && inDesign ? ' ' + L.time_open.replace('{remaining}', names5(open.map(low5))) : '');
            if (text !== five) bad5 = 'a line that the persona does not have, at ' + t + ': ' + text + ' (for: ' + five + ')';
          }
        }
        if (now === end) break;
        const inIt = /Phase now: .*?, (\d+):(\d\d) in\./.exec(l), sum = Number(inIt[1]) + Number(inIt[2]) / 60;
        if (now === was && Math.abs(sum - spent[now]) > 0.3) bad5 = 'the time of ' + now + ' is ' + sum.toFixed(2) + ' at ' + t + ', and its visits add up to ' + spent[now];
        if (now === own) continue;                           // the deep dives after the design: the candidate stays there
        here += 0.5;
        if (step >= order.length && own && /needs: start it in this message|Every area has had its turn: start your phase/.test(l)) { window.applyState({phase: own}); continue; }
        if (step < order.length && here >= stay[step]) { here = 0; had.add(order[step]); window.applyState({phase: order[step++]}); continue; }
        // the design is laid out: the interviewer goes back for a deep dive that waited
        const back = step >= order.length && here >= 1 && /Every area has had its turn\. Ask (the first one in this message|them when the candidate is done with this area)/.test(l) && (/ Deep dives that wait: ([^,]+),/.exec(l) || [])[1];
        if (back) { here = 0; window.applyState({phase: back, deep: true}); continue; }
        window.applyState({phase: now, deep: /has taken/.test(l) ? !/End it/.test(l) : /falls in this area/.test(l) && (/in this message/.test(l) || here >= 1.5)});
      }
      if (reminded > tc.length) bad5 = reminded + ' reminders, and the persona has ' + tc.length;
      // the record that the feedback gets: the time of each part is the sum of its visits
      for (const part of /Time per part, used of planned: (.*?)\. Where these parts/.exec(window.feedbackPrompt('', false))[1].split('; ')) {
        const m = /^(.*?) (\d+):(\d\d)\b/.exec(part), name = m ? m[1] : part.split(' not reached')[0], min = m ? Number(m[2]) + Number(m[3]) / 60 : 0;
        if (Math.abs(min - (spent[name] || 0)) > 0.3) bad5 = 'the record says ' + part + ', and the visits add up to ' + (spent[name] || 0);
      }
      if (bad5) missed5.push(x.id + ' ' + iv.name + ' in the order ' + order.join(', ') + ': ' + bad5);
    }
    ok('21 in ' + QS.length * IVS.length + ' whole rounds in an order of the candidate\'s own, the room moves nobody and says only the persona\'s lines', !missed5.length, missed5.join(' || '));

    // the model gets drawn: in the area with "The drawing.", the clock line says whether a drawing came, and how often it was asked for
    const says = async (t, words, phase) => { window.__replies.push(words + '\n@@STATE\n' + JSON.stringify({phase, deep: false, end: false, diagram: '', note: ''})); type(t); $('send').click(); await sleep(450); };
    const draws = async () => { if (!vis($('board'))) { $('boardBtn').click(); await sleep(150); } $('tPen').click(); await stroke([[0.3, 0.3], [0.5, 0.5], [0.6, 0.4]]); };
    const NONE = / No drawing came in this area yet\. Unless the board already shows the model, ask for one in this message, before any other question\./, ONCE = / You asked for a drawing in this area, and none came\. Unless the board already shows the model, ask once more, in one sentence\./;
    const TWICE = / You asked twice for a drawing in this area, and none came: do not ask again\./, CAME = / A drawing came in this area\. Your questions about the model start from it\. If it does not show the model yet, ask for the model first\./;
    const some = QS.filter(x => x.areas.filter(a => a.drawing).map(a => a.name).join() !== 'Modeling' || !x.brief.includes('**The drawing.**') || x.brief.includes('x_0') || !x.md.includes('x_0'));
    ok('22 every question names the model to draw, and keeps its own drawing out of the interviewer\'s text', !some.length && window.MOCK.look.brief.includes('- **The model gets drawn.**'), some.map(x => x.id).join());
    await start(QS[1], by('Morgan'), [0.9, 0.5, 0.9, 0, 0.9]); await turn('The data.', 'Training data'); const data6 = line5();
    await says('Now the model. DCNv2 scores each place.', 'Go on.', 'Modeling'); const none6 = line5(); let wait6 = 0; while (wait6 < 40 && !/It can take about 1 min more/.test(line5())) { min5(0.25); wait6 += 0.25; } const late6 = line5(); min5(-wait6);
    ok('22 the clock line asks for a drawing of the model, and only there', NONE.test(none6) && !/drawing/.test(data6), data6 + ' || ' + none6);
    ok('22 but not when too little time is left for one', !/drawing/.test(late6) && /It can take about 1 min more/.test(late6), late6);
    ok('22 the rules say how to ask for it', /- The model gets drawn: see "What every interviewer looks for"/.test(lastCall().input[0].content) && lastCall().opts.images === 0, lastCall().opts.images);
    await says('Two networks read the features.', 'Could you draw that on the board?', 'Modeling'); const once6 = line5();
    await says('A cross network and a deep one.', 'Please sketch it for me.', 'Modeling'); const twice6 = line5();
    ok('22 it asks once more, and then goes on without it', ONCE.test(once6) && TWICE.test(twice6), once6 + ' || ' + twice6);
    await draws(); await says('', 'What goes into this part?', 'Modeling'); const came6 = line5(), first6 = lastCall();
    ok('22 when the drawing comes, the questions are about its parts', CAME.test(came6) && first6.opts.images === 1 && /They are attached\./.test(youTurn(first6)), came6);
    await says('The features of the user and the place.', 'And then?', 'Modeling'); const next6 = lastCall(); window.__replies.push('Think of the inputs.\n@@STATE\n{"phase":"Modeling"}'); $('hint').click(); await sleep(450); const hint6 = lastCall();
    ok('22 the interviewer keeps seeing the drawing, also with a hint', next6.opts.pics[0] === first6.opts.pics[0] && hint6.opts.pics[0] === first6.opts.pics[0] && hint6 !== next6, next6.opts.images + ' ' + hint6.opts.images);
    // a picture that Claude cannot take: from then on, only a changed board brings one
    await draws(); window.__replies.push({error: {code: 'image_rejected', message: 'no'}}); await says('With one more line.', 'Fine.', 'Modeling'); const no6 = lastCall().opts.images;
    qa('#log button').find(b => b.textContent === 'Retry').click(); await sleep(450); const retry6 = lastCall().opts.images; await says('Two layers.', 'Why two?', 'Modeling'); const quiet6 = lastCall().opts.images; await draws(); await says('Like this.', 'Okay.', 'Modeling'); const new6 = lastCall().opts.images; await says('And then the heads.', 'How many?', 'Modeling');
    ok('22 a picture that Claude cannot take is not sent again and again, and a new one that it takes stays in view', [no6, retry6, quiet6, new6, lastCall().opts.images].join() === '1,0,0,1,1', [no6, retry6, quiet6, new6, lastCall().opts.images].join());
    // pasted images come first: with no room left, the unchanged board stays out
    const paste6 = n => { const files = new DataTransfer(); for (let i = 0; i < n; i++) files.items.add(new File([png], i + '.png', {type: 'image/png'})); $('answer').dispatchEvent(new ClipboardEvent('paste', {clipboardData: files, bubbles: true, cancelable: true})); };
    const board6 = () => lastCall().opts.images + (/The drawing board is attached/.test(lastCall().input[lastCall().input.length - 1].content) ? ' with the board' : '');
    paste6(1); await sleep(100); await says('One more picture.', 'Okay.', 'Modeling'); const one6 = board6(); paste6(4); await sleep(100); await says('Four more.', 'Okay.', 'Modeling');
    ok('22 the board goes along with pasted images while there is room', one6 === '2 with the board' && board6() === '4', one6 + ' | ' + board6());
    // the reply that leads into the area can ask already, and the message before it can bring the drawing; one from the area before does not count
    await start(QS[1], by('Morgan')); await says('Now the model.', 'Can you draw it?', 'Modeling'); const lead6 = line5();
    // a board of an earlier area can show the model already. A question about its parts is no request
    await start(QS[1], by('Morgan')); await draws(); await turn('The whole design, drawn.', 'Training data'); await says('Now the model.', 'You drew two networks. In your drawing, what goes into the first one?', 'Modeling'); const early6 = line5();
    ok('22 a question about the drawing is no request for one', NONE.test(early6), early6);
    await start(QS[1], by('Morgan')); await draws(); await says('Now the model, as drawn here.', 'What is in this box?', 'Modeling'); const with6 = line5();
    ok('22 the message that leads into the area counts, and so does the reply to it', ONCE.test(lead6) && CAME.test(with6), lead6 + ' || ' + with6);
    await start(QS[1], by('Quinn')); await turn('The data.', 'Training data'); await draws(); await turn('The features, drawn.', 'Features'); await turn('Now the model.', 'Modeling'); const moved6 = nowPhase() === 'Modeling', room6 = line5();
    ok('22 a drawing of the area before does not count', moved6 && NONE.test(room6), moved6 + ' ' + room6);
    // after a reload the pictures are gone, so the board is drawn again from its shapes; a cleared board brings none
    location.hash = 'questions'; await sleep(200); const key6 = 'mock-room-v1-' + QS[1].id, was6 = JSON.parse(localStorage.getItem(key6)); let gone6 = 0;
    was6.log.forEach(m => (m.imgs || []).forEach(i => { i.id = 'gone' + gone6++; })); localStorage.setItem(key6, JSON.stringify(was6)); location.hash = QS[1].id; await sleep(300);
    await says('Where were we?', 'At the model.', 'Modeling'); const back6 = lastCall(); $('clear').click(); await sleep(60); await says('I start again.', 'Okay.', 'Modeling'); const clear6 = lastCall().opts.images; await says('One moment.', 'Sure.', 'Modeling');
    ok('22 after a reload the board is still in view, and a cleared one is not', gone6 === 1 && back6.opts.images === 1 && back6.opts.pics[0].type === 'image/png' && clear6 === 0 && lastCall().opts.images === 0, [gone6, back6.opts.images, clear6, lastCall().opts.images].join());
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
    await ownRound('No.', 'Then weigh them.'); const l20 = V.lines.length; window.__skew += 30.5 * 60000; await sleep(1300); const two20 = O.waiting; O.finish(); await sleep(60); const one20 = O.waiting; O.finish(); await sleep(60);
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
