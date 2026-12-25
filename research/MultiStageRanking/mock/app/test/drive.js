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
  const out = () => { if (STOP < 99) return; const pre = document.createElement('pre'); pre.id = '__out'; pre.textContent = R.join('\n') + '\nERRORS: ' + JSON.stringify(window.__errs); document.body.append(pre); };
  try {
    await sleep(400);
    ok('1 start card shows', /Start the interview/.test($('log').textContent));
    ok('1 composer hidden before start', !vis($('composer')));
    ok('1 status connected', /Connected/.test($('status').textContent), $('status').textContent);
    if (STOP <= 1) return out();

    qa('#log button').find(b => /Start the interview/.test(b.textContent)).click();
    await sleep(200);
    ok('2 open line shown', /Hi, I'm Morgan/.test(lastText('#log .msg.them')), lastText('#log .msg.them'));
    ok('2 composer visible', vis($('composer')));
    ok('2 phase is open', nowPhase() === 'Open and clarify', nowPhase());
    ok('2 who line', /Interviewer: Morgan\. A staff ML engineer/.test($('who').textContent), $('who').textContent);
    if (STOP <= 2) return out();

    window.__replies.push('Morgan: Per impression. What else do you need?\n@@STATE\n{"phase":"Open and clarify","end":false,"diagram":"","note":"asked about bid unit"}');
    await sendText('Is the bid per impression or per click?');
    const c1 = window.__calls[0];
    ok('3 one call made', window.__calls.length === 1, window.__calls.length);
    ok('3 rules turn first', c1 && c1.input[0].role === 'user' && c1.input[0].content.includes('=== THE PERSONA ==='));
    ok('3 brief used, not full md', c1 && !c1.input[0].content.includes('## Topics cited') && !c1.input[0].content.includes('## Feedback after the session') && c1.input[0].content.includes('### 5.4'));
    ok('3 brief has the cores, no reference and no status', c1 && c1.input[0].content.includes('**The core.**') && !c1.input[0].content.includes('#### Reference for a deep dive') && !c1.input[0].content.includes('**Status.**'));
    ok('3 ends on user with clock', c1 && c1.input[c1.input.length - 1].content.includes('[Room clock]'));
    ok('3 open line passed as room note', c1 && c1.input.some(t => t.content.includes('the room said, in your voice: "Hi, I\'m Morgan')));
    ok('3 cache false, default tier', c1 && c1.opts.cache === false && c1.opts.modelTier === 'default', JSON.stringify(c1 && c1.opts));
    ok('3 reply shown without state or label', /^Morgan at \d\d:\d\dPer impression/.test(lastText('#log .msg.them')) && !/@@|phase|Morgan:/.test(lastText('#log .msg.them')), lastText('#log .msg.them'));
    ok('3 mid-stream hides partial marker', window.__mid !== undefined && !/@/.test(window.__mid), window.__mid);
    if (STOP <= 3) return out();

    window.__replies.push('Okay. Why factor it that way?\n@@STATE\n{"phase":"Problem navigation","end":false,"diagram":"","note":"factored bid"}');
    await sendText('I would factor the bid into pCTR x pCVR x order value over the ROAS target.');
    ok('4 phase moved by state', nowPhase() === 'Problem navigation', nowPhase());
    const c2 = window.__calls[1];
    ok('4 assistant turn carries raw state', c2 && c2.input.some(t => t.role === 'assistant' && t.content.includes('@@STATE')));

    window.__skew += 8.2 * 60000;
    await sleep(2500);
    ok('5 area_over line', /For the sake of time, let's move on to training data\./.test(lastText('#log .msg.clock')), lastText('#log .msg.clock'));
    ok('5 phase advanced', nowPhase() === 'Training data', nowPhase());
    ok('5 done phase marked', qa('#phases li.done').length === 2, qa('#phases li.done').length);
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

    window.__replies.push('Okay. How do you handle late conversions?\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":"labels from purchases"}');
    await sendText('Labels come from purchase events joined to impressions.');
    const c4 = window.__calls[3];
    ok('7 diagram description replayed', c4 && c4.input.some(t => t.content.includes('as you described them then: Boxes: request')));
    ok('7 no images re-sent', c4 && c4.opts.images === 0);

    window.__replies.push('Think about when the label is final.\n@@STATE\n{"phase":"Training data","end":false,"diagram":"","note":"needed a hint on delay"}');
    $('hint').click(); await sleep(600);
    const c5 = window.__calls[4];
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
    retry.click(); await sleep(700);
    ok('12 phase stays last after time up', nowPhase() === 'Questions for Morgan', nowPhase());
    ok('12 ended by state', /The interview is over/.test($('log').textContent));
    ok('12 composer hidden after end', !vis($('composer')));
    ok('12 last turns valid', window.__calls.every(c => c.input[0].role === 'user' && c.input[c.input.length - 1].role === 'user'));
    if (STOP <= 12) return out();

    qa('#log button').find(b => /Get feedback/.test(b.textContent)).click();
    await sleep(600);
    ok('13 feedback json call', window.__json.length === 1 && window.__json[0].opts.modelTier === 'complex', JSON.stringify(window.__json[0] && window.__json[0].opts));
    ok('13 feedback uses full md', window.__json[0] && window.__json[0].input.includes('## Topics cited') && window.__json[0].input.includes('#### Reference for a deep dive') && window.__json[0].input.includes('=== THE TRANSCRIPT ===') && window.__json[0].input.includes('drew pipeline'));
    ok('13 feedback rendered', vis($('fb')) && qa('#fb .lv').length === 3 && /Gaps/.test($('fb').textContent), $('fb').textContent.slice(0, 200));
    ok('13 level pills', qa('#fb .lv .pill').map(e => e.className).join(' ') === 'pill Deep pill Thin pill Solid' && /What to say: Check predicted/.test($('fb').textContent), qa('#fb .lv .pill').map(e => e.className).join(' '));
    if (STOP <= 13) return out();

    location.hash = 'questions'; await sleep(300);
    ok('14 pick view', /Live mock interviews/.test($('log').textContent));
    location.hash = 'q01'; await sleep(300);
    ok('14 restored ended session', /The interview is over/.test($('log').textContent) && /Show the feedback/.test($('log').textContent), $('log').textContent.slice(-200));
    qa('#log button').find(b => /Show the feedback/.test(b.textContent)).click(); await sleep(200);
    ok('14 saved feedback shows', vis($('fb')) && /Calibration/.test($('fb').textContent));
  } catch (e) { R.push('EXCEPTION ' + (e && e.stack || e)); }
  out();
})();
