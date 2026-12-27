// Medians of the starts recorded by start.ps1. Start: node start-summary.js <runs.jsonl>
const fs = require('fs');
const runs = fs
  .readFileSync(process.argv[2], 'utf8')
  .trim()
  .split('\n')
  .map((l) => JSON.parse(l))
  .filter((r) => r.round > 0);
const median = (list) => {
  const s = list.filter((x) => typeof x === 'number').sort((a, b) => a - b);
  return s.length
    ? Math.round(s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2)
    : undefined;
};
// Chromium records several hundred numbers. These follow the start step by step.
const KNOWN = [
  'LoadTime.ProcessCreateToApplicationStart',
  'LoadTime.ApplicationStartToChromeMain',
  'BrowserMessageLoopStartTime',
  'BrowserWindowDisplay',
  'BrowserWindow.FirstPaint',
  'BrowserMessageLoopFirstIdle',
  'FirstWebContents.NonEmptyPaint3',
  'ebUI.Startup.ReloadButton.FirstContentfulPaint',
];
const rows = {};
const put = (row, set, value) => value !== undefined && ((rows[row] ??= {})[set] = value);
for (const set of [...new Set(runs.map((r) => r.name))]) {
  const own = runs.filter((r) => r.name === set);
  put('starts', set, own.length);
  put('window appears', set, median(own.map((r) => r.window)));
  put(
    'first digit that arrived was typed',
    set,
    median(own.map((r) => (r.typed ? r.first + (r.sent - r.typed) * 10 : undefined))),
  );
  put('starts without any digit', set, own.filter((r) => !r.typed).length);
  for (const group of ['startup', 'page'])
    for (const key of [...new Set(own.flatMap((r) => Object.keys(r[group] || {})))])
      if (group === 'page' || KNOWN.includes(key))
        put(`${group} ${key}`, set, median(own.map((r) => r[group]?.[key])));
}
console.table(rows);
for (const r of runs.filter((r) => r.error)) console.log(r.name, r.round, r.error);
