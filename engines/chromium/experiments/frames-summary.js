// Summary of a recording of frames.js: for each movement, how evenly the
// window's own frames reached the screen. Start: node frames-summary.js <frames.json>
const fs = require('fs');

module.exports = (file) => {
  const { pace, times, events } = JSON.parse(fs.readFileSync(file, 'utf8'));
  const marks = events.filter((e) => e.name.startsWith('orb '));
  const pid = marks[0].pid; // The window's own page.
  const step = (name) =>
    events.filter((e) => e.args?.chrome_graphics_pipeline?.step === name).sort((x, y) => x.ts - y.ts);
  const data = (e) => e.args.chrome_graphics_pipeline;
  // A picture on the screen is put together from the latest frames of the
  // window and of the page. Only pictures with a new frame of the window count.
  const sinkOf = new Map(
    step('STEP_RECEIVE_COMPOSITOR_FRAME').map((e) => [
      data(e).surface_frame_trace_id,
      JSON.stringify(data(e).frame_sink_id),
    ]),
  );
  const votes = {};
  for (const e of step('STEP_RECEIVE_BEGIN_FRAME').filter((e) => e.pid === pid)) {
    const sink = sinkOf.get(data(e).surface_frame_trace_id);
    if (sink) votes[sink] = (votes[sink] || 0) + 1;
  }
  const own = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0];
  const swapped = new Map(step('STEP_FINISH_BUFFER_SWAP').map((e) => [data(e).display_trace_id, e.ts]));
  const shown = [];
  let last;
  for (const e of step('STEP_SURFACE_AGGREGATION')) {
    const id = data(e).aggregated_surface_frame_trace_ids?.find((x) => sinkOf.get(x) === own);
    const at = swapped.get(data(e).display_trace_id);
    if (id && id !== last && at) {
      shown.push(at);
      last = id;
    }
  }
  const slot = 1000 / 120;
  const rows = {};
  for (const m of marks.filter((e) => e.name.startsWith('orb begin '))) {
    const name = m.name.slice(10);
    const done = marks.find((e) => e.name === 'orb end ' + name && e.ts > m.ts);
    const end = times[name] === 'drag' ? done.ts : m.ts + times[name] * 1000;
    const row = (rows[name] ??= { first: [], gaps: [], frames: 0, time: 0 });
    const first = shown.find((t) => t > m.ts);
    row.first.push((first - m.ts) / 1000);
    const inside = shown.filter((t) => t >= first && t <= end);
    inside.slice(1).forEach((t, i) => row.gaps.push((t - inside[i]) / 1000));
    row.frames += inside.length;
    row.time += Math.max(0, (end - first) / 1000);
  }
  console.log(
    `The screen shows a frame every ${pace.toFixed(2)} ms (${Math.round(1000 / pace)} Hz). Missed: missed frames at 120 Hz.`,
  );
  const table = Object.entries(rows).map(([name, r]) => {
    const missed = r.gaps.reduce((n, g) => n + Math.max(0, Math.round(g / slot) - 1), 0);
    const sorted = [...r.gaps].sort((a, b) => a - b);
    return {
      movement: name,
      'first frame (ms)': +Math.max(...r.first).toFixed(0),
      'frames per second': r.time ? Math.round((r.frames / r.time) * 1000) : '',
      'longest gap (ms)': r.gaps.length ? +sorted.at(-1).toFixed(1) : '',
      '99% below (ms)': r.gaps.length ? +sorted[Math.floor(sorted.length * 0.99)].toFixed(1) : '',
      missed: r.gaps.length ? `${missed} of ${Math.round(r.time / slot)}` : '',
    };
  });
  console.table(table);
  return table;
};
if (require.main === module) module.exports(process.argv[2]);
