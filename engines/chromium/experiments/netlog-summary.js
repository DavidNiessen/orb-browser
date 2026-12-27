// Sums up a Chromium network log: node netlog-summary.js <netlog.json> <annotations.xml>
const fs = require('fs');
const [file, xml] = process.argv.slice(2);
const names = {};
const hash = (id) => [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 138003713, 0);
for (const m of fs.readFileSync(xml, 'utf8').matchAll(/<item id="([^"]+)"/g)) names[hash(m[1])] = m[1];
const lines = fs.readFileSync(file, 'utf8').split('\n');
const c = JSON.parse(lines[0].replace(/^\{"constants":\s*/, '').replace(/,\s*$/, ''));
const T = Object.fromEntries(Object.entries(c.logEventTypes).map(([k, v]) => [v, k]));
const t0 = +c.timeTickOffset;
let first = null;
const urls = new Map(),
  dns = new Map(),
  peers = new Map(),
  udp = new Map();
const source = new Map(); // request id -> traffic annotation
const add = (m, k, t) => {
  const e = m.get(k) || { n: 0, first: t };
  e.n++;
  m.set(k, e);
};
for (const l of lines.slice(1)) {
  let e;
  try {
    e = JSON.parse(l.replace(/,\s*$/, '').replace(/\]\s*\}?$/, ''));
  } catch {
    continue;
  }
  if (!e || e.type === undefined) continue;
  const t = +e.time;
  first ??= t;
  const s = Math.round((t - first) / 1000),
    p = e.params || {},
    n = T[e.type];
  if (p.traffic_annotation !== undefined) source.set(e.source.id, p.traffic_annotation);
  if (n === 'URL_REQUEST_START_JOB' && p.url) {
    const a = source.get(e.source.id) ?? '';
    let u = p.url.replace(/\?.*/, '');
    if (/^(chrome|devtools|data|blob|file|chrome-extension|chrome-untrusted)/.test(u)) continue;
    add(urls, `${p.method || 'GET'} ${u.slice(0, 110)}  [${names[a] || a}]`, s);
  } else if (/^HOST_RESOLVER_MANAGER_REQUEST$/.test(n) && p.host)
    add(dns, String(p.host).replace(/^https?:\/\//, ''), s);
  else if (n === 'TCP_CONNECT_ATTEMPT' && p.address) add(peers, p.address, s);
  else if (n === 'UDP_CONNECT' && p.address) add(udp, p.address, s);
}
const show = (title, m) => {
  console.log(`\n${title} (${m.size})`);
  for (const [k, v] of [...m].sort((a, b) => a[1].first - b[1].first))
    console.log(`  ${String(v.first).padStart(5)}s x${v.n}  ${k}`);
};
show('Requests', urls);
show('Names looked up', dns);
show('TCP connections', peers);
show('UDP connections', udp);
