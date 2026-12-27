// Sums up Siso's per-step records: node metrics.js <file>...
const fs = require('fs');
const by = {};
const links = [];
let n = 0;
for (const f of process.argv.slice(2)) {
  const seen = [];
  for (const l of fs.readFileSync(f, 'utf8').split('\n')) {
    if (!l) continue;
    let j;
    try {
      j = JSON.parse(l);
    } catch {
      continue;
    }
    if (!j.is_local || !j.exec_nanos) continue;
    n++;
    const a = j.action || '?';
    const b = (by[a] ??= { n: 0, wall: 0, cpu: 0, rss: 0 });
    b.n++;
    b.wall += j.exec_nanos / 1e9;
    b.cpu += ((j.utime_nanos || 0) + (j.stime_nanos || 0)) / 1e9;
    b.rss = Math.max(b.rss, j.max_rss || 0);
    if (/link|alink|solink/.test(a))
      links.push({
        a,
        o: (j.outputs || [])[0],
        s: j.exec_nanos / 1e9,
        gb: (j.max_rss || 0) / 2 ** 30,
        cpu: ((j.utime_nanos || 0) + (j.stime_nanos || 0)) / 1e9,
      });
  }
}
let cpu = 0;
for (const b of Object.values(by)) cpu += b.cpu;
console.log('local steps', n, 'cpu hours', (cpu / 3600).toFixed(1));
console.table(
  Object.entries(by)
    .sort((x, y) => y[1].cpu - x[1].cpu)
    .slice(0, 14)
    .map(([a, b]) => ({
      action: a,
      n: b.n,
      wall_h: +(b.wall / 3600).toFixed(2),
      cpu_h: +(b.cpu / 3600).toFixed(2),
      max_gb: +(b.rss / 2 ** 30).toFixed(2),
    })),
);
const p = (k) =>
  console.table(
    links
      .sort((x, y) => y[k] - x[k])
      .slice(0, 6)
      .map((x) => ({ a: x.a, o: x.o, s: +x.s.toFixed(1), cpu: +x.cpu.toFixed(1), gb: +x.gb.toFixed(2) })),
  );
p('s');
p('gb');
