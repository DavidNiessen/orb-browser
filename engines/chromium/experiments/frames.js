// Measures how smoothly the window moves. Runs every movement with a heavy page
// open, records when the browser's frames reached the screen and compares that
// with the screen's own pace.
// Start: step.ps1 -App <browser> -Name frames -Script frames.js, with
// $env:ORB_VISIBLE = 1 and $env:ORB_EXTRA = '--enable-features=Webium,SurfaceEmbed'.
// serve.js must run on ./pages.
const fs = require('fs');
const dir = process.argv[2];
const site = 'http://127.0.0.1:8123/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((r) => (ws.onopen = r));
  let last = 0;
  const waiting = new Map();
  const on = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    const handler = m.id ? waiting.get(m.id) : on.get(m.method);
    if (typeof handler !== 'function') return;
    handler(m.id ? (m.result ?? { error: m.error }) : m.params);
  };
  return {
    on,
    send: (method, params = {}) =>
      new Promise((r) => {
        waiting.set(++last, r);
        ws.send(JSON.stringify({ id: last, method, params }));
        setTimeout(
          () => r({ error: 'No answer to ' + method + ' ' + JSON.stringify(params).slice(0, 200) }),
          60000,
        ).unref();
      }).then((x) => {
        if (x.error) throw new Error(JSON.stringify(x.error));
        return x;
      }),
  };
}

(async () => {
  const get = async (path) => (await fetch(`http://127.0.0.1:9334/json/${path}`)).json();
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    target = (await get('list').catch(() => [])).find((t) => t.url.startsWith('chrome://webui-browser'));
    if (!target) await sleep(500);
  }
  const ui = await connect(target.webSocketDebuggerUrl);
  const browser = await connect((await get('version')).webSocketDebuggerUrl);
  const run = async (expression) => {
    const r = await ui.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result?.value;
  };
  const mouse = (type, x, y, buttons = 0) =>
    ui.send('Input.dispatchMouseEvent', {
      type,
      x,
      y,
      buttons,
      button: buttons || type === 'mouseReleased' ? 'left' : 'none',
      clickCount: 1,
    });
  const place = async (selector) =>
    JSON.parse(
      await run(
        `(r => JSON.stringify([r.x + r.width / 2, r.y + r.height / 2]))(app.shadowRoot.querySelector('${selector}').getBoundingClientRect())`,
      ),
    );

  await run(`window.app = document.querySelector('orb-app'); 1`);
  const { gpu } = await browser.send('SystemInfo.getInfo');
  console.log('Drawn by', gpu.auxAttributes.glRenderer || gpu.devices[0].deviceString);
  const tabs = Number(process.env.ORB_TABS || 20);
  for (let i = 0; i < tabs; i++) await run(`app.newTab('${site}${i % 2 ? 'page.html?' : 'ads.html?'}${i}')`);
  await run(`app.newTab('${site}busy.html')`);
  await run(`app.newTab('${site}busy.html?2')`);
  await sleep(4000);
  const pace = JSON.parse(
    await run(
      `new Promise(done => { const t = []; const f = x => { t.push(x); t.length < 240 ? requestAnimationFrame(f) : done(JSON.stringify(t)); }; requestAnimationFrame(f); })`,
    ),
  );
  const gaps = pace
    .slice(1)
    .map((x, i) => x - pace[i])
    .sort((a, b) => a - b);

  const drag = async (selector, dx, dy, steps = 60) => {
    const [x, y] = await place(selector);
    await mouse('mouseMoved', x, y);
    await mouse('mousePressed', x, y, 1);
    // 125 steps per second, like an ordinary mouse. Timers are too coarse for that on Windows.
    const start = performance.now();
    for (let i = 1; i <= steps; i++) {
      // There and back at an even pace. Slowing down would leave steps without a change.
      const part = 1 - Math.abs((2 * i) / steps - 1);
      mouse('mouseMoved', x + dx * part, y + dy * part, 1);
      while (performance.now() < start + i * 8) await new Promise(setImmediate);
    }
    await mouse('mouseReleased', x, y);
  };
  // Name, what to do, how long the movement takes. A drag lasts until it returns.
  const steps = [
    ['Hide the sidebar', () => run('app.toggleSidebar(), 1'), 260],
    ['Card at the edge, in', () => run('app.peek(true), 1'), 220],
    ['Card at the edge, out', () => run('app.peek(false), 1'), 220],
    ['Show the sidebar', () => run('app.toggleSidebar(), 1'), 260],
    [
      'Hide and turn back halfway',
      () => run('app.toggleSidebar(), setTimeout(() => app.toggleSidebar(), 110), 1'),
      370,
    ],
    ['Open split view', () => run('app.toggleSplit(), 1'), 220],
    ['Close split view', () => run('app.toggleSplit(), 1'), 220],
    ['Open the command bar', () => run(`app.openCommand('new'), 1`), 160],
    ['Close the command bar', () => run('app.closeCommand(), 1'), 120],
    ['Change the tab', () => run('app.step(-1), 1'), 0],
    ['Change the tab back', () => run('app.step(1), 1'), 0],
    ['Change the space', () => run('app.enter(1), 1'), 260],
    ['Change the space back', () => run('app.enter(0), 1'), 260],
    ['Resize the sidebar', () => drag('.size', 90, 0), 'drag'],
    ['Drag a tab', () => drag('.tw', 0, 160), 'drag'],
  ];

  const complete = new Promise((r) => browser.on.set('Tracing.tracingComplete', r));
  await browser.send('Tracing.start', {
    transferMode: 'ReturnAsStream',
    traceConfig: {
      recordMode: 'recordUntilFull',
      traceBufferSizeInKb: 800000,
      includedCategories: ['graphics.pipeline', 'blink.user_timing'],
      excludedCategories: ['*'],
    },
  });
  for (let round = 0; round < Number(process.env.ORB_ROUNDS || 3); round++) {
    for (const [name, act] of steps) {
      await run(`performance.mark('orb begin ${name}'), 1`);
      await act();
      await run(`performance.mark('orb end ${name}'), 1`);
      await sleep(650);
    }
  }
  await browser.send('Tracing.end');
  const { stream } = await complete;
  // One event per line. The recording is large, so it is read in parts and only
  // the needed lines are kept. Frame numbers are too long for JavaScript's
  // numbers, so they stay text.
  const events = [];
  const wanted =
    /"name":"orb |STEP_(SURFACE_AGGREGATION|FINISH_BUFFER_SWAP|RECEIVE_BEGIN_FRAME|RECEIVE_COMPOSITOR_FRAME)"/;
  let rest = '';
  for (let part = {}; !part.eof;) {
    part = await browser.send('IO.read', { handle: stream, size: 500000 });
    const lines = (
      rest + (part.base64Encoded ? Buffer.from(part.data, 'base64').toString() : part.data)
    ).split('\n');
    rest = part.eof ? '' : lines.pop();
    for (const line of lines.filter((l) => wanted.test(l))) {
      const one = line.slice(line.indexOf('{"args"'), line.lastIndexOf('}') + 1);
      events.push(JSON.parse(one.replace(/(?<=[:,[]\s?)(-?\d{16,})(?=[,\]}])/g, '"$1"')));
    }
  }
  const file = `${dir}/frames.json`;
  fs.writeFileSync(
    file,
    JSON.stringify({
      pace: gaps[gaps.length >> 1],
      times: Object.fromEntries(steps.map(([name, , ms]) => [name, ms])),
      events,
    }),
  );
  require('./frames-summary.js')(file);
  setTimeout(() => process.exit(), 300);
})().catch((e) => {
  console.log('ERR', e.stack);
  setTimeout(() => process.exit(), 300);
});
