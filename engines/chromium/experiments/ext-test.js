// Installs one extension from the Chrome Web Store in the browser started by browser.ps1 and tests its main job.
const fs = require('fs'),
  dir = process.argv[2],
  [id, test] = process.argv[3].split(':'),
  base = 'http://127.0.0.1:9334',
  L = 'http://127.0.0.1:8123';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  log = (...a) => console.log('   ', ...a);
async function attach(url) {
  const ws = new WebSocket(url);
  await new Promise((r, j) => {
    ws.onopen = r;
    ws.onerror = j;
  });
  let n = 0;
  const o = new Map(),
    ev = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (o.has(m.id)) {
      o.get(m.id)(m);
      o.delete(m.id);
    } else ev.push(m);
  };
  const send = (method, params = {}) =>
    new Promise((r) => {
      const i = ++n;
      o.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
      setTimeout(() => r({ timeout: method }), 20000);
    });
  return {
    ev,
    send,
    close: () => ws.close(),
    eval: async (x) => {
      const r = await send('Runtime.evaluate', {
        expression: x,
        awaitPromise: true,
        returnByValue: true,
        userGesture: true,
      });
      return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description ?? r.timeout;
    },
    go: async (u, ms = 3000) => {
      await send('Page.navigate', { url: u });
      await sleep(ms);
    },
    click: async (x, y) => {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
        await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    },
    key: async (k) => {
      for (const type of ['keyDown', 'keyUp'])
        await send('Input.dispatchKeyEvent', {
          type,
          key: k,
          code: 'Key' + k.toUpperCase(),
          text: type === 'keyDown' ? k : undefined,
          windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0),
        });
    },
    shot: async (f) => {
      const r = await send('Page.captureScreenshot');
      fs.writeFileSync(`${dir}/${f}`, Buffer.from(r.result.data, 'base64'));
    },
  };
}
const list = async () => (await fetch(base + '/json/list')).json();
const open = async (f) => {
  for (let i = 0; i < 40; i++) {
    const t = (await list()).find(f);
    if (t) return attach(t.webSocketDebuggerUrl);
    await sleep(300);
  }
  throw new Error('target not found: ' + f);
};
const newTab = async (u, ms = 3000) => {
  const t = await (await fetch(base + '/json/new?' + u, { method: 'PUT' })).json();
  await sleep(ms);
  return Object.assign(await attach(t.webSocketDebuggerUrl), { id: t.id });
};
async function cmd(text) {
  fs.rmSync(`${dir}/out.txt`, { force: true });
  fs.writeFileSync(`${dir}/cmd.tmp`, text);
  fs.renameSync(`${dir}/cmd.tmp`, `${dir}/cmd.ps1`);
  for (let i = 0; i < 80; i++) {
    await sleep(250);
    if (fs.existsSync(`${dir}/out.txt`)) {
      await sleep(100);
      return fs.readFileSync(`${dir}/out.txt`, 'utf8');
    }
  }
  return '';
}
const windows = async () =>
  (await cmd('[Win]::List([int](Get-Content "$dir\\pid.txt"))'))
    .split(/\r?\n/)
    .filter((l) => l.includes('Chrome_WidgetWin_1'));
const button = (t) =>
  `(b=>{if(!b)return "";const r=b.getBoundingClientRect();return (r.x+r.width/2)+","+(r.y+r.height/2)})([...document.querySelectorAll("button")].find(b=>b.innerText.trim()=="${t}"&&b.offsetWidth))`;
const installed = () => fs.existsSync(`${dir}/profile/Default/Extensions/${id}`);
async function install() {
  const c = await open((t) => t.type === 'page');
  await c.go('https://chromewebstore.google.com/detail/x/' + id, 1000);
  let p,
    q,
    n = 0;
  for (let i = 0; i < 40 && n < 3; i++) {
    await sleep(1000);
    await c.eval(
      'location.host=="consent.google.com"&&[...document.querySelectorAll("button")].find(b=>b.innerText.trim()=="Reject all"&&b.offsetWidth)?.click()',
    );
    q = p;
    p = await c.eval(button('Add to Chrome'));
    n = p && String(p).includes(',') && p === q ? n + 1 : 0;
  }
  if (n < 3) throw new Error('no install button: ' + (await c.eval('location.href')));
  await c.click(...p.split(',').map(Number));
  let w;
  for (let i = 0; i < 15 && !w; i++) {
    await sleep(500);
    w = (await windows()).map((l) => l.split('|')).find((x) => !x[2] && /^4\d\dx/.test(x[3]));
  }
  if (!w) throw new Error('no question from the browser');
  const h = Number(w[3].split('x')[1]);
  await cmd(`[Win]::Click([long]${w[0]}, 297, ${h - 48})`);
  for (let i = 0; i < 480 && !installed(); i++) await sleep(250);
  if (!installed()) throw new Error('not installed; question was ' + w[3]);
  await sleep(4000);
  const v = fs.readdirSync(`${dir}/profile/Default/Extensions/${id}`)[0];
  const m = JSON.parse(
    fs
      .readFileSync(`${dir}/profile/Default/Extensions/${id}/${v}/manifest.json`, 'utf8')
      .replace(/^\uFEFF/, ''),
  );
  log('installed', m.version, 'manifest', m.manifest_version);
  c.close();
}
async function trigger(page) {
  const v = await (await fetch(base + '/json/version')).json();
  const b = await attach(v.webSocketDebuggerUrl);
  const t = (await b.send('Target.getTargets', { filter: [{ type: 'tab' }] })).result.targetInfos.find((x) =>
    x.url.startsWith(page),
  );
  await b.send('Target.activateTarget', { targetId: t.targetId });
  await sleep(500);
  const r = await b.send('Extensions.triggerAction', { id, targetId: t.targetId });
  log('toolbar button:', JSON.stringify(r.error || 'pressed'));
  b.close();
  await sleep(2500);
}
module.exports = { fs, dir, id, L, sleep, log, attach, list, open, newTab, cmd, windows, trigger, button };
// Never wait forever for a browser that stopped answering.
setTimeout(() => (log('ERR no result after 4 minutes'), process.exit(1)), 240000);
(async () => {
  try {
    if (!installed()) await install();
    if (test) await require('./ext-cases.js')[test](module.exports);
  } catch (e) {
    log('ERR', e.stack.split('\n').slice(0, 3).join(' '));
  }
  setTimeout(() => process.exit(), 300);
})();
