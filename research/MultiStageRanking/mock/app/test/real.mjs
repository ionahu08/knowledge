// Test the drawing board with real input: Chrome's own mouse, wheel, keyboard and touch events, against the fake Claude.
//   node mock/app/test/real.mjs         # prints one PASS or FAIL line per check, then "real input: OK"
//   node mock/app/test/real.mjs DIR     # also saves screenshots
// drive.js sends events made by script. They show what the page does, and not what the browser does on its own: zoom the page,
// scroll a frame to the cursor, or move the focus. This script covers that part. It needs node 22 or later, for WebSocket.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const TEST = path.dirname(fileURLToPath(import.meta.url)), APP = path.dirname(TEST), SHOTS = process.argv[2];
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CTRL = 2, CMD = 4, SHIFT = 8;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// the page in a temporary folder, with the fake Claude and without the web fonts, as in run.py
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'room-real-')), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'room-prof-'));
fs.writeFileSync(path.join(work, 'index.html'), fs.readFileSync(path.join(APP, 'index.html'), 'utf8')
  .replace(/<link[^>]+fonts\.(googleapis|gstatic)[^>]*>\n?/g, '')
  .replace('<script src="data.js"></script>', '<script src="stub.js"></script>\n<script src="data.js"></script>'));
fs.copyFileSync(path.join(APP, 'data.js'), path.join(work, 'data.js'));
fs.copyFileSync(path.join(TEST, 'stub.js'), path.join(work, 'stub.js'));
if (SHOTS) fs.mkdirSync(SHOTS, {recursive: true});
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + prof,
  '--window-size=1280,800', pathToFileURL(path.join(work, 'index.html')).href + '?iv=0&theme=light#q03'], {stdio: 'ignore'});
let failed = 0;

async function connect() {
  let port, page;
  for (let i = 0; i < 100 && !port; i++) { await sleep(100); try { port = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { /* not yet */ } }
  for (let i = 0; i < 50 && !page; i++) { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(p => p.type === 'page' && p.url.includes('index.html')); await sleep(100); }
  const ws = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map();
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', m => { const d = JSON.parse(m.data); if (waiting.has(d.id)) { waiting.get(d.id)(d.result || d.error); waiting.delete(d.id); } });
  let id = 0;
  return (method, params = {}) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({id, method, params})); });
}

async function main() {
  const cdp = await connect();
  const js = async code => {
    const r = await cdp('Runtime.evaluate', {expression: code, returnByValue: true, awaitPromise: true});
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500));
    return r.result.value;
  };
  // what the room saved and what it shows; the room saves 800 ms after a change
  const state = async (ms = 950) => {
    await sleep(ms);
    return js(`(() => {
      const $ = id => document.getElementById(id), s = JSON.parse(localStorage.getItem('mock-room-v1-q03') || '{}'), r = $('cv').getBoundingClientRect(), l = $('label'), t = l.getBoundingClientRect(), w = $('wrap');
      return {v: s.view, k: s.view && s.view.z * 20 / 26, shapes: (s.board || {}).shapes || [], left: r.left, top: r.top, w: r.width, h: r.height, zoom: $('zoomNow').textContent,
        focus: document.activeElement.id, cursor: getComputedStyle($('cv')).cursor, answer: $('answer').value, label: l.hidden ? null : l.value, hidden: l.scrollHeight - l.clientHeight, picked: l.selectionStart + ' ' + l.selectionEnd,
        room: [r.right - t.right, r.bottom - t.bottom], page: visualViewport.scale + ' ' + devicePixelRatio, scrolled: [w.scrollLeft, w.scrollTop, scrollX, scrollY].join(' ')};
    })()`);
  };
  const mouse = (type, x, y, o = {}) => cdp('Input.dispatchMouseEvent', {type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...o});
  const click = async (x, y, n = 1) => { for (let i = 1; i <= n; i++) { await mouse('mousePressed', x, y, {clickCount: i}); await mouse('mouseReleased', x, y, {clickCount: i}); } };
  const drag = async (x, y, dx, dy, o = {}) => {
    await mouse('mousePressed', x, y, o);
    for (let i = 1; i <= 6; i++) await mouse('mouseMoved', x + dx * i / 6, y + dy * i / 6, o);
    await mouse('mouseReleased', x + dx, y + dy, {...o, buttons: 0});
  };
  const press = async sel => { const [x, y] = await js(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); await click(x, y); };
  const wheel = (x, y, deltaX, deltaY, modifiers = 0) => cdp('Input.dispatchMouseEvent', {type: 'mouseWheel', x, y, deltaX, deltaY, modifiers});
  const down = (key, code, vk, modifiers = 0, text) => cdp('Input.dispatchKeyEvent', {type: text ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, modifiers, ...(text ? {text} : {})});
  const release = (key, code, vk) => cdp('Input.dispatchKeyEvent', {type: 'keyUp', key, code, windowsVirtualKeyCode: vk});
  const tap = async (key, code, vk, modifiers, text) => { await down(key, code, vk, modifiers, text); await release(key, code, vk); };
  const enter = modifiers => tap('Enter', 'Enter', 13, modifiers, '\r');
  const type = text => cdp('Input.insertText', {text});
  const touch = (kind, points) => cdp('Input.dispatchTouchEvent', {type: kind, touchPoints: points.map(([x, y], i) => ({x, y, id: i + 1}))});
  const shot = async name => { if (SHOTS) fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from((await cdp('Page.captureScreenshot', {format: 'png'})).data, 'base64')); };
  const ok = (name, cond, info) => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : ' :: ' + JSON.stringify(info).slice(0, 700))); };
  const near = (a, b, e = 0.6) => a.every((n, i) => Math.abs(n - b[i]) < e);
  const under = (s, x, y) => [s.v.x + (x - s.left) / s.k, s.v.y + (y - s.top) / s.k];            // the board point under a screen point
  const over = (s, x, y) => [s.left + (x - s.v.x) * s.k, s.top + (y - s.v.y) * s.k];              // the screen point over a board point
  const moved = (a, b) => [(a.v.x - b.v.x) * b.k, (a.v.y - b.v.y) * b.k];                          // how far the drawing went on the screen from a to b
  let a, b;

  await sleep(600);
  await js(`[...document.querySelectorAll('#log button')].find(b => /Start the interview/.test(b.textContent)).click()`); await sleep(400);
  await press('#boardBtn'); a = await state();
  const X = a.left + 260, Y = a.top + 200;
  ok('the board opens at 100% and fills its pane', a.zoom === '100%' && a.w > 700 && a.h > 500, a); await shot('empty');

  // several lines in a label
  await press('#tBox'); a = await state(100); ok('after a click on a tool the board has the focus', a.focus === 'cv', a.focus);
  await drag(X, Y, 170, 60); a = await state(200); ok('a new box asks for its label', a.label === '' && a.focus === 'label', a);
  await type('Two-tower retrieval'); await enter(SHIFT); await type('100 million ads'); await enter(SHIFT); await type('to 500'); a = await state(100);
  ok('Shift+Enter starts a new line, and all lines show', a.label === 'Two-tower retrieval\n100 million ads\nto 500' && a.hidden <= 1, a); await shot('three-lines');
  await enter(); a = await state(); const [box, text] = a.shapes;
  ok('Enter finishes, and the box holds three lines', a.label === null && a.focus === 'cv' && text.s.split('\n').length === 3 && box.h === 112, a.shapes);
  await press('#tSelect'); await click(...over(a, text.x, text.y), 2); a = await state(100);
  ok('a double-click opens the label with all its text selected', a.label === text.s && a.focus === 'label' && a.picked === '0 ' + text.s.length, a);
  await js(`document.getElementById('label').setSelectionRange(9, 9)`); await enter(SHIFT); await tap('Escape', 'Escape', 27); a = await state();
  ok('a new line in the middle of a text; Escape keeps the text', a.shapes[1].s === 'Two-tower\n retrieval\n100 million ads\nto 500' && a.shapes[0].h === 144, a.shapes);
  await tap('z', 'KeyZ', 90, CMD); a = await state(); ok('Cmd+Z takes it back', JSON.stringify(a.shapes) === JSON.stringify([box, text]), a.shapes);

  // the wheel, and two fingers on a trackpad
  b = a; await wheel(X, Y, 40, 120); a = await state(); ok('the wheel moves the board, and not the page', near(moved(a, b), [40, 120]) && a.page === b.page && a.scrolled === '0 0 0 0', [b.v, a.v, a.scrolled]);
  b = a; await wheel(X, Y, 0, -100, CTRL); a = await state(); ok('Ctrl and the wheel zoom at the pointer, and not the page', a.zoom === '111%' && near(under(a, X, Y), under(b, X, Y)) && a.page === b.page, [b.v, a.v, a.page]);
  b = a; for (let i = 0; i < 12; i++) await wheel(X, Y, 0, 100, CMD); a = await state(); ok('Cmd and the wheel zoom out', a.v.z < 0.36 && near(under(a, X, Y), under(b, X, Y), 3), [b.v, a.v]); await shot('zoomed-out');
  await press('#zoomNow'); a = await state(100); ok('the percentage goes back to 100%', a.zoom === '100%' && a.focus === 'cv', [a.zoom, a.focus]);
  await tap('+', 'Equal', 187, CTRL); await tap('+', 'Equal', 187, CTRL); const z1 = (await state(100)).zoom; await tap('-', 'Minus', 189, CMD); const z2 = (await state(100)).zoom; await tap('0', 'Digit0', 48, CMD); a = await state();
  ok('Ctrl or Cmd with +, - and 0 zoom the board, and not the page', [z1, z2, a.zoom].join() === '120%,110%,100%' && a.page === b.page, [z1, z2, a.zoom, a.page]);

  // dragging the board
  await press('#tPen'); b = await state(); await down(' ', 'Space', 32, 0, ' '); const grab = (await state(100)).cursor; await drag(X, Y, 90, 50); await release(' ', 'Space', 32); a = await state();
  ok('Space and a drag move the board and draw nothing', grab === 'grab' && a.cursor === 'crosshair' && a.shapes.length === 2 && near(moved(b, a), [90, 50]), [grab, a.cursor, b.v, a.v]);
  b = a; await drag(X, Y, -90, -50, {button: 'middle', buttons: 4}); a = await state(); ok('the middle button does it too', a.shapes.length === 2 && near(moved(b, a), [-90, -50]), [b.v, a.v]);
  b = a; await press('#tHand'); await drag(X, Y, 30, 80); a = await state(); ok('the Hand tool does it too', a.cursor === 'grab' && a.shapes.length === 2 && near(moved(b, a), [30, 80]), [a.cursor, b.v, a.v]);
  b = a; await press('#tSelect'); await drag(a.left + a.w - 80, a.top + 60, 25, 25); a = await state(); ok('a drag with Select leaves the board where it is', near(moved(b, a), [0, 0]) && JSON.stringify(a.shapes) === JSON.stringify(b.shapes), [b.v, a.v]);
  b = a; await drag(...over(a, text.x, text.y), 0, 60); a = await state(); ok('a drag on a label moves its box', a.v.x === b.v.x && a.shapes.every((s, i) => Math.abs(s.y - b.shapes[i].y - 60 / a.k) < 2), a.shapes);
  for (let i = 0; i < 5; i++) await press('#zoomOut'); await press('#tArrow'); await drag(X, Y + 150, 120, 30); a = await state(); const arrow = a.shapes[2];
  ok('at 50% an arrow lands under the pointer', a.zoom === '50%' && arrow && near([...over(a, arrow.x1, arrow.y1), ...over(a, arrow.x2, arrow.y2)], [X, Y + 150, X + 120, Y + 180], 1), [a.zoom, arrow]);

  // the chat keeps its own keys and its own wheel, and a reload keeps the view
  await js(`document.getElementById('answer').focus()`); await type('a'); await tap(' ', 'Space', 32, 0, ' '); await type('b'); await enter(SHIFT); await type('c'); b = a; a = await state();
  ok('the typing box keeps its spaces, and Shift+Enter starts a new line there too', a.answer === 'a b\nc' && a.cursor !== 'grab', [a.answer, a.cursor]);
  await wheel(a.left + a.w + 90, a.top + 40, 0, 200); a = await state(); ok('the wheel over the conversation leaves the board alone', a.v.y === b.v.y, [b.v, a.v]);
  b = a; await cdp('Page.reload'); await sleep(1300); a = await state(); ok('a reload keeps the view and the drawing', JSON.stringify([a.v, a.shapes, a.zoom]) === JSON.stringify([b.v, b.shapes, b.zoom]), [b.v, a.v, a.zoom]);

  // text that grows past the edges of the pane
  await press('#zoomNow'); await press('#tText'); await click(a.left + a.w - 120, a.top + a.h - 90); await sleep(80);
  for (const w of 'the user tower reads the history of the last thirty days'.split(' ')) { await type(w + ' '); await sleep(30); }
  a = await state(100); ok('a long line stays in view while it is typed, and the frame does not scroll', a.scrolled === '0 0 0 0' && a.room[0] >= 0, [a.scrolled, a.room]);
  for (let i = 0; i < 5; i++) { await enter(SHIFT); await type('line ' + i); await sleep(30); }
  a = await state(100); ok('new lines at the bottom stay in view too', a.scrolled === '0 0 0 0' && a.room[1] >= 0, [a.scrolled, a.room]); await shot('past-the-edge');
  await enter(); a = await state(); ok('the text has its six lines', a.shapes.length === 4 && a.shapes[3].s.split('\n').length === 6, a.shapes);

  // a touch screen: one finger draws, two fingers move and zoom
  await press('#zoomNow'); await press('#tPen'); await cdp('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 5}); b = await state();
  await touch('touchStart', [[X, Y]]); await touch('touchMove', [[X + 6, Y + 6]]); await touch('touchStart', [[X + 6, Y + 6], [X + 106, Y + 6]]);
  for (let i = 1; i <= 5; i++) await touch('touchMove', [[X + 6 - i * 10, Y + 6 + i * 4], [X + 106 + i * 10, Y + 6 + i * 4]]);
  await touch('touchEnd', []); a = await state();
  ok('two fingers zoom and move the board, and leave no stroke', Math.abs(a.v.z / b.v.z - 2) < 0.02 && a.shapes.length === 4 && a.page === b.page && near(under(a, X + 56, Y + 26), under(b, X + 56, Y + 6), 2), [b.v, a.v, a.shapes.length]);
  await touch('touchStart', [[X, Y]]); for (let i = 1; i <= 5; i++) await touch('touchMove', [[X + i * 12, Y + i * 5]]); await touch('touchEnd', []); b = a; a = await state();
  ok('one finger draws', a.shapes.length === 5 && a.shapes[4].t === 'pen' && a.v.x === b.v.x, a.shapes.slice(-1));
  await press('#clear'); await press('#zoomNow'); b = await state(200);
  const live = () => js('JSON.parse(JSON.stringify(shapes()))'), chosen = () => js(`document.querySelector('#tools [data-tool][aria-pressed=true]').id`), editor = async () => (await state(60)).label;
  const newBox = async (x, y, w, h, t) => { await press('#tBox'); await drag(x, y, w, h); await sleep(60); await type(t); await enter(); await sleep(60); };
  await newBox(X, Y, 250, 120, 'Retrieval');
  await touch('touchStart', [[X + 30, Y + 20]]); await touch('touchEnd', []); await sleep(60); await touch('touchStart', [[X + 30, Y + 20]]); await touch('touchEnd', []);
  ok('two taps on a box open its text', await editor() === 'Retrieval', await editor()); await tap('Escape', 'Escape', 27);
  await cdp('Emulation.setTouchEmulationEnabled', {enabled: false});

  // Select: the board goes back to it after a shape; a click selects, a double-click or Enter opens the text
  const free = [a.left + a.w - 60, a.top + 40], boxPart = [X + 30, Y + 20], wide = await live();
  ok('after a box the board goes back to Select', await chosen() === 'tSelect', await chosen());
  await click(...free); await click(...boxPart, 2); a = await state(60);
  ok('a double-click in a box opens its text, all selected', a.label === 'Retrieval' && a.focus === 'label' && a.picked === '0 9', [a.label, a.focus, a.picked]); await shot('edit-again');
  await tap('End', 'End', 35); await type(' model'); await enter(); let l = await live();
  ok('the text in the box is changed, and nothing is added', l.length === 2 && l[1].s === 'Retrieval model' && JSON.stringify(l[0]) === JSON.stringify(wide[0]), l);
  await enter(); const twice = await editor(); await sleep(450); await enter();
  ok('Enter opens the text of the selected box, and a quick second Enter does not', twice === null && await editor() === 'Retrieval model', [twice, await editor()]); await tap('Escape', 'Escape', 27);
  await click(...free); await sleep(450); await enter(); ok('a click beside the box lets go of it', await editor() === null, await editor());
  await press('#tBox'); await click(...boxPart); const back = await chosen(); await click(...boxPart, 2);
  ok('with the Box tool a click selects a box too, and a double-click opens its text', back === 'tSelect' && await editor() === 'Retrieval model', [back, await editor()]); await tap('Escape', 'Escape', 27);
  await press('#tText'); await click(...boxPart); ok('the Text tool in a box opens the text of the box', await editor() === 'Retrieval model', await editor()); await tap('Escape', 'Escape', 27);
  await mouse('mousePressed', ...boxPart); await mouse('mouseMoved', X + 32, Y + 21); await mouse('mouseReleased', X + 32, Y + 21); let n = await live();
  ok('a click with a small shake moves nothing', JSON.stringify(n) === JSON.stringify(l), n);
  await drag(X + 125, Y + 60, 26, 20); n = await live(); const d = [26 * 26 / 20, 20 * 26 / 20];
  ok('a drag on the text moves the whole box', n.every((s, i) => near([s.x - l[i].x, s.y - l[i].y], d, 1.5)), [l, n]); await tap('z', 'KeyZ', 90, CMD);

  // several shapes: a drag from an empty place, or Shift and a click
  await newBox(a.left + 40, Y - 130, 130, 50, 'User'); await newBox(a.left + 40, Y - 60, 130, 50, 'Item'); l = await live();
  const colors = async () => (await live()).filter(s => s.t === 'text').map(s => s.s + ' ' + s.c).join();
  await click(...free); await mouse('mousePressed', a.left + 20, Y - 145); await mouse('mouseMoved', a.left + 100, Y - 60); await mouse('mouseMoved', a.left + 190, Y + 5); await shot('select-several');
  await mouse('mouseReleased', a.left + 190, Y + 5); await press('#cRed');
  ok('a drag from an empty place selects what it goes around', await colors() === 'Retrieval model ink,User red,Item red', await colors());
  l = await live(); await drag(a.left + 105, Y - 105, 39, 0); n = await live();
  ok('a drag on one of them moves them all', n.every((s, i) => near([s.x - l[i].x, s.y - l[i].y], i < 2 ? [0, 0] : [39 * 26 / 20, 0], 1.5)), [l, n]);
  await tap('Delete', 'Delete', 46); const left = (await live()).length; await tap('z', 'KeyZ', 90, CMD); n = await live();
  ok('Delete takes them all, and Cmd+Z brings them back', left === 2 && n.length === 6, [left, n.length]);
  await click(a.left + 144, Y - 105); await mouse('mousePressed', X + 30, Y + 20, {modifiers: SHIFT}); await mouse('mouseReleased', X + 30, Y + 20, {modifiers: SHIFT}); await press('#cGreen');
  ok('Shift and a click add a box to the selection', await colors() === 'Retrieval model green,User green,Item red', await colors());

  // a frame drawn after the boxes, and around them
  await newBox(a.left + 20, Y - 150, 560, 300, 'Online'); await click(...free); await click(...boxPart, 2);
  ok('a double-click reaches a box inside a frame', await editor() === 'Retrieval model', await editor()); await tap('Escape', 'Escape', 27); await shot('frame');
  await click(a.left + 420, Y - 90, 2); const fresh = await editor(); await type('cache'); await enter(); n = await live();
  ok('a double-click between the boxes of a frame starts a new text there', fresh === '' && n[n.length - 1].s === 'cache' && n[n.length - 1].a === 'l', [fresh, n.slice(-2)]);
  await click(...free, 2); const alone = await editor(); await type('p99'); await enter(); n = await live();
  ok('a double-click on an empty place starts a text too', alone === '' && n[n.length - 1].s === 'p99', [alone, n.slice(-1)]);
  // copy, cut and paste with the keys. Headless Chrome has a clipboard of its own, so this one leaves the computer's alone
  const clip = async (key, vk, command) => { await cdp('Input.dispatchKeyEvent', {type: 'rawKeyDown', key, code: 'Key' + key.toUpperCase(), windowsVirtualKeyCode: vk, modifiers: CMD, commands: [command]}); await release(key, 'Key' + key.toUpperCase(), vk); await sleep(60); };
  await click(...boxPart); await clip('c', 67, 'copy'); await mouse('mouseMoved', X + 120, Y + 230, {button: 'none', buttons: 0}); await clip('v', 86, 'paste'); n = await live(); b = await state(100);
  const twin = n.slice(-2), spotOf = over(b, twin[0].x + twin[0].w / 2, twin[0].y + twin[0].h / 2);
  ok('Cmd+C and Cmd+V copy a box to where the mouse is', twin[0].t === 'box' && twin[1].s === 'Retrieval model' && near(spotOf, [X + 120, Y + 230], 1.5) && b.focus === 'cv', [twin, spotOf]); await shot('copied');
  await clip('x', 88, 'cut'); const cut = (await live()).length; await js(`document.getElementById('answer').value = ''`); await press('#answer'); await clip('v', 86, 'paste'); const typed = await js(`document.getElementById('answer').value`);
  await click(...free); await clip('v', 86, 'paste');
  ok('Cmd+X takes it away, and it pastes as text in the typing box, and as a box on the board', cut === n.length - 2 && typed === 'Retrieval model' && (await live()).length === n.length, [cut, typed, (await live()).length, n.length]);
  // listening again after the interviewer has finished. The fake platform asks Chrome itself whether a press was made in the last seconds
  const mic = () => js(`[window.__dict.state, document.getElementById('talkTxt').textContent, window.__chimes].join()`);
  await js(`window.__chimes = 0; window.AudioContext = class extends AudioContext { constructor() { super(); window.__chimes++; } }; window.__tts.hold = true`);
  const say = async (text, reply) => { await js(`window.__dict.say(${JSON.stringify(text)}); window.__replies.push(${JSON.stringify(reply)})`); await sleep(1600); await enter(); await sleep(700); };
  await press('#voice'); await press('#talk'); await sleep(200); await press('#cv'); const on = await mic();
  await say('Two towers.', 'Why two?'); const waits = await mic(); await js('window.__tts.finish()'); await sleep(150);
  ok('the interviewer finishes soon after a press: the room listens by itself', on === 'listening,Listening,0' && waits === 'idle,Paused,0' && await mic() === 'listening,Listening,0', [on, waits, await mic()]);
  await say('One for the user, one for the video.', 'And how do you train them?'); await sleep(5200); await js('window.__tts.finish()'); await sleep(150); const asks = await mic(); await shot('your-turn');
  await tap('Shift', 'ShiftLeft', 16); await sleep(100); const shift = await mic(); await tap('v', 'KeyV', 86, 0, 'v'); await sleep(150);
  ok('later the platform wants a press: a sound, and any key starts it', asks === 'idle,Your turn,1' && shift === asks && await mic() === 'listening,Listening,1', [asks, shift, await mic()]);
  await say('With in-batch negatives.', 'Okay.'); await sleep(5200); await js('window.__tts.finish()'); await sleep(150); const asks2 = await mic(); await click(...free); await sleep(150);
  ok('a click on the board starts it too', asks2 === 'idle,Your turn,2' && await mic() === 'listening,Listening,2', [asks2, await mic()]);
  await press('#talk'); await sleep(1200); await press('#talk'); await sleep(150);
  const bar = [];
  for (const width of [1280, 1160, 1110, 1010, 720]) {
    await cdp('Emulation.setDeviceMetricsOverride', {width, height: 800, deviceScaleFactor: 1, mobile: false}); await sleep(200);
    bar.push(await js(`(() => { const t = document.getElementById('tools'); return [t.scrollWidth, t.clientWidth]; })()`)); await shot('width-' + width);
  }
  ok('every tool is in view, also on a narrow board', bar.every(([need, have]) => need <= have), bar);
  const errors = await js('JSON.stringify(window.__errs)'); ok('no script errors', errors === '[]', errors);
}

try { await main(); } catch (e) { failed++; console.log('EXCEPTION ' + (e.stack || e)); }
finally {
  chrome.kill(); await sleep(300);
  for (const d of [work, prof]) fs.rmSync(d, {recursive: true, force: true, maxRetries: 5});
}
console.log('real input:', failed ? 'FAILED' : 'OK');
process.exit(failed ? 1 : 0);
