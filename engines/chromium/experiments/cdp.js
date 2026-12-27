// Small helper for Chromium's DevTools protocol.
module.exports = async function connect(port, match, type = 'page') {
  let t;
  for (let i = 0; i < 40 && !t; i++) {
    try {
      t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(
        (x) => x.type === type && (!match || x.url.includes(match)),
      );
    } catch {}
    if (!t) await new Promise((r) => setTimeout(r, 500));
  }
  if (!t) throw new Error('no page');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let n = 0;
  const open = new Map(),
    events = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (open.has(m.id)) {
      open.get(m.id)(m);
      open.delete(m.id);
    } else events.push(m);
  };
  const send = (method, params = {}) =>
    new Promise((r) => {
      open.set(++n, r);
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  return {
    events,
    send,
    close: () => ws.close(),
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    eval: async (expression) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      return r.result?.result?.value ?? r.result?.exceptionDetails?.text;
    },
    click: async (x, y) => {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
        await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    },
    shot: async (file) => {
      const r = await send('Page.captureScreenshot');
      require('fs').writeFileSync(file, Buffer.from(r.result.data, 'base64'));
    },
  };
};
