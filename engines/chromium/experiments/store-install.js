// Installs uBlock Origin Lite from the Chrome Web Store in the browser started by step.ps1 and times it.
const fs = require('fs'),
  connect = require('./cdp.js'),
  dir = process.argv[2],
  id = 'ddkjiahejlhfcafbddmgiahcphecmpfh';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function cmd(text) {
  fs.rmSync(`${dir}/out.txt`, { force: true });
  fs.writeFileSync(`${dir}/cmd.tmp`, text);
  fs.renameSync(`${dir}/cmd.tmp`, `${dir}/cmd.ps1`);
  for (let i = 0; i < 60; i++) {
    await sleep(250);
    if (fs.existsSync(`${dir}/out.txt`)) {
      await sleep(100);
      return fs.readFileSync(`${dir}/out.txt`, 'utf8');
    }
  }
  return '';
}
const find = (t) =>
  `(b=>{if(!b)return "";const r=b.getBoundingClientRect();return (r.x+r.width/2)+","+(r.y+r.height/2)})([...document.querySelectorAll("button")].find(b=>b.innerText.trim()=="${t}"&&b.offsetWidth))`;
(async () => {
  const c = await connect(9334);
  let p,
    q,
    n = 0;
  for (let i = 0; i < 40; i++) {
    await sleep(1000);
    await c.eval(
      'location.host=="consent.google.com"&&[...document.querySelectorAll("button")].find(b=>b.innerText.trim()=="Reject all"&&b.offsetWidth)?.click()',
    );
    q = p;
    p = await c.eval(find('Add to Chrome'));
    n = p && String(p).includes(',') && p === q ? n + 1 : 0;
    if (n >= 3) break;
  }
  if (n < 3) throw new Error('no stable button: ' + (await c.eval('location.href')));
  await c.click(...p.split(',').map(Number));
  let w = '';
  for (let i = 0; i < 20 && !w; i++) {
    await sleep(500);
    w =
      (await cmd('[Win]::List([int](Get-Content "$dir\\pid.txt"))'))
        .split('\n')
        .find((l) => l.includes('||462x212')) || '';
  }
  if (!w) throw new Error('no question');
  await cmd(`[Win]::Click([long]${w.split('|')[0]}, 297, 164)`);
  const t = Date.now();
  let crx = 0,
    done = 0;
  while (Date.now() - t < 120000 && !done) {
    await sleep(250);
    if (
      !crx &&
      fs.existsSync(`${dir}/profile/Webstore Downloads`) &&
      fs.readdirSync(`${dir}/profile/Webstore Downloads`).some((f) => f.endsWith('.crx'))
    )
      crx = Date.now() - t;
    if (fs.existsSync(`${dir}/profile/Default/Extensions/${id}`)) done = Date.now() - t;
  }
  await sleep(3000);
  const l = await (await fetch('http://127.0.0.1:9334/json/list')).json();
  console.log(
    JSON.stringify({
      downloadedAfterMs: crx,
      installedAfterMs: done,
      running: l.some((x) => x.url.includes(id) && x.type === 'service_worker'),
    }),
  );
  c.close();
  setTimeout(() => process.exit(), 300);
})().catch((e) => {
  console.log('ERR', e.message);
  setTimeout(() => process.exit(1), 300);
});
