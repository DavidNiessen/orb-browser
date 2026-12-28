// Reads the results of one start from the running browser. Called by start.ps1.
const fs = require('fs');
const [name, round, keysText, results, tabs] = process.argv.slice(2);
const keys = JSON.parse(keysText);
const sockets = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((r) => (ws.onopen = r));
  sockets.push(ws);
  let last = 0;
  const waiting = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    const done = waiting.get(m.id);
    if (typeof done === 'function') done(m.result);
  };
  return (method, params = {}) =>
    new Promise((r) => {
      waiting.set(++last, r);
      ws.send(JSON.stringify({ id: last, method, params }));
      setTimeout(r, 5000).unref();
    });
}

(async () => {
  const get = async (path) => (await fetch(`http://127.0.0.1:9334/json/${path}`)).json();
  const result = { name, round: Number(round), ...keys };
  // The digits end up in the address of the search that Enter started. Tabs that
  // were brought back still show the digits of earlier starts.
  const earlier = (tabs > 0 && fs.existsSync(results) ? fs.readFileSync(results, 'utf8').split('\n') : [])
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter((r) => r.name === name)
    .map((r) => r.text);
  let targets;
  for (let i = 0; i < 20 && result.typed === undefined; i++) {
    targets = await get('list').catch(() => []);
    const typed = targets
      .map((t) => decodeURIComponent(t.url).match(/\d*23456789\d*/)?.[0])
      .find((text) => text && !earlier.includes(text));
    if (typed) {
      result.text = typed;
      result.typed = typed.length;
      // The digits count up. Where one does not follow the other, some are missing.
      result.lost = [...typed].flatMap((d, i) => {
        const missing = (Number(d) - (i ? Number(typed[i - 1]) + 1 : result.round) + 10) % 10;
        return missing ? [`${missing} before digit ${i + 1}`] : [];
      });
    } else await sleep(150);
  }
  const browser = await connect((await get('version')).webSocketDebuggerUrl);
  const { histograms } = await browser('Browser.getHistograms', { query: 'Startup.' });
  result.startup = Object.fromEntries(
    histograms.filter((h) => h.count === 1).map((h) => [h.name.slice(8), h.sum]),
  );
  const own = targets.find((t) => t.url.startsWith('chrome://webui-browser'));
  if (own) {
    const page = await connect(own.webSocketDebuggerUrl);
    const r = await page('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => { const at = (t) => Math.round((performance.timeOrigin + t - ${keys.born}) * 10) / 10; const nav = performance.getEntriesByType('navigation')[0]; return { origin: at(0), response: at(nav.responseEnd), dom: at(nav.domInteractive), loaded: at(nav.domContentLoadedEventEnd), ...Object.fromEntries(performance.getEntriesByType('paint').concat(performance.getEntriesByType('mark')).map((e) => [e.name, at(e.startTime)])) }; })()`,
    });
    result.page = r?.result?.value;
    if (!result.typed) {
      const bar = await page('Runtime.evaluate', {
        returnByValue: true,
        expression: `(() => { const app = document.querySelector('orb-app'); return { command: app.command, query: app.query, focus: app.shadowRoot.activeElement?.tagName, page: document.hasFocus() }; })()`,
      });
      result.bar = bar?.result?.value;
    }
  }
  console.log(JSON.stringify(result));
})()
  .catch((e) => console.log(JSON.stringify({ name, round: Number(round), ...keys, error: String(e) })))
  .finally(() => sockets.forEach((s) => s.close()));
