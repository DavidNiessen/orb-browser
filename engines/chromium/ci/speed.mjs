// Compares the speed of browsers: node speed.mjs <folder with the benchmarks> <folder for the results> <name>=<program> ...
// The browsers take turns. Every measurement starts with a new, empty profile.
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { appendFileSync, createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { tmpdir } from "node:os";
import { setTimeout as sleep } from "node:timers/promises";

const [folder, results, ...programs] = process.argv.slice(2);
const windows = process.platform === "win32";
const mac = process.platform === "darwin";
const browsers = programs.map((p) => ({ name: p.split("=")[0], path: p.split("=")[1] }));
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png" };

const server = createServer((request, response) => {
  let file = join(folder, normalize(decodeURIComponent(new URL(request.url, "http://x").pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, {
    "Content-Type": types[extname(file)] ?? "application/octet-stream",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "require-corp",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
  createReadStream(file).pipe(response);
});
await new Promise((ready) => server.listen(8010, "127.0.0.1", ready));

const benchmarks = {
  speedometer: {
    page: "speedometer/index.html",
    rounds: 24,
    ready: "!!globalThis.benchmarkClient && document.readyState === 'complete'",
    start: "benchmarkClient.start()",
    done: "benchmarkClient._hasResults",
    score: "Number(document.getElementById('result-number').textContent)",
  },
  jetstream: {
    page: "jetstream/index.html",
    rounds: 8,
    ready: "!!globalThis.JetStream?.isReady",
    start: "void JetStream.start()",
    done: "!!JetStream.isDone",
    score: "Math.exp(JetStream.benchmarks.reduce((sum, b) => sum + Math.log(b.score), 0) / JetStream.benchmarks.length)",
  },
};

function takePicture(file) {
  if (mac) return execFileSync("screencapture", ["-x", file]);
  if (!windows) return execFileSync("import", ["-window", "root", file]);
  execFileSync("powershell", ["-NoProfile", "-Command", `
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing
    $size = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds.Size
    $picture = New-Object System.Drawing.Bitmap $size.Width, $size.Height
    [System.Drawing.Graphics]::FromImage($picture).CopyFromScreen(0, 0, 0, 0, $size)
    $picture.Save('${file}')`]);
}

function stop(id) {
  if (windows) execFileSync("taskkill", ["/pid", String(id), "/t", "/f"], { stdio: "ignore" });
  else process.kill(-id, "SIGKILL");
}

async function measure(browser, name, benchmark, round) {
  const profile = mkdtempSync(join(tmpdir(), "speed-"));
  const process_ = spawn(browser.path, [
    `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check",
    "--disable-field-trial-config", "--disable-component-update", "--disable-background-networking", "--mute-audio",
    // GitHub's Windows machines work as administrator, and the browser would start itself again without these rights.
    ...(windows ? ["--do-not-de-elevate"] : []),
    // Without this, macOS asks for a password before the browser may keep its own ones.
    ...(mac ? ["--use-mock-keychain"] : []),
    "--window-position=0,0", "--window-size=1280,960", `http://127.0.0.1:8010/${benchmark.page}`,
  ], { stdio: "ignore", detached: !windows });
  try {
    const portFile = join(profile, "DevToolsActivePort");
    for (let i = 0; !existsSync(portFile); i++) {
      if (i > 300) throw new Error(`${browser.name} did not start`);
      await sleep(100);
    }
    await sleep(3000);
    const port = readFileSync(portFile, "utf8").split("\n")[0];
    const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    const socket = new WebSocket(pages.find((p) => p.type === "page").webSocketDebuggerUrl);
    await new Promise((open, fail) => { socket.onopen = open; socket.onerror = fail; });
    let id = 0;
    const evaluate = async (expression) => {
      const wanted = ++id;
      const answer = await new Promise((resolve) => {
        const listen = ({ data }) => {
          const message = JSON.parse(data);
          if (message.id !== wanted) return;
          socket.removeEventListener("message", listen);
          resolve(message);
        };
        socket.addEventListener("message", listen);
        socket.send(JSON.stringify({ id: wanted, method: "Runtime.evaluate", params: { expression, returnByValue: true } }));
      });
      if (answer.result?.exceptionDetails) throw new Error(JSON.stringify(answer.result.exceptionDetails).slice(0, 500));
      return answer.result.result.value;
    };
    const until = async (expression, seconds) => {
      for (const end = Date.now() + seconds * 1000; !(await evaluate(expression)); await sleep(1000)) {
        if (Date.now() > end) throw new Error(`${browser.name}: ${expression} took too long`);
      }
    };
    await until(benchmark.ready, 180);
    await sleep(5000);
    await evaluate(benchmark.start);
    await until(benchmark.done, 1500);
    const score = await evaluate(benchmark.score);
    if (!(score > 0)) throw new Error(`${browser.name}: no score`);
    if (round === 1) {
      await sleep(1000);
      takePicture(join(results, `${name}-${browser.name}.png`));
    }
    return score;
  } finally {
    stop(process_.pid);
    await sleep(2000);
    rmSync(profile, { recursive: true, force: true, maxRetries: 20 });
  }
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2;
};

for (const [name, benchmark] of Object.entries(benchmarks)) {
  const scores = Object.fromEntries(browsers.map((b) => [b.name, []]));
  // Round 0 only warms up the machine and does not count.
  for (let round = 0; round <= benchmark.rounds; round++) {
    // Every second round goes the other way, so that no browser is always first.
    for (const browser of round % 2 ? browsers : [...browsers].reverse()) {
      const score = await measure(browser, name, benchmark, round);
      if (round > 0) scores[browser.name].push(score);
      console.log(`${name} round ${round}: ${browser.name} ${score.toFixed(2)}`);
      appendFileSync(join(results, "scores.csv"), `${name},${round},${browser.name},${score}\n`);
    }
  }
  const middle = browsers.map((b) => median(scores[b.name]));
  browsers.forEach((b, i) => console.log(`${name}: ${b.name} ${middle[i].toFixed(2)} (${Math.min(...scores[b.name]).toFixed(2)} to ${Math.max(...scores[b.name]).toFixed(2)}), ${((middle[i] / middle[0] - 1) * 100).toFixed(1)} % against ${browsers[0].name}`));
  // The browsers ran right after each other in every round. Comparing within a round
  // leaves out most of what other work on the same hardware does to the numbers.
  for (const b of browsers.slice(1)) {
    const pairs = scores[b.name].map((score, i) => Math.log(score / scores[browsers[0].name][i]) * 100);
    const mean = pairs.reduce((sum, p) => sum + p, 0) / pairs.length;
    const error = Math.sqrt(pairs.reduce((sum, p) => sum + (p - mean) ** 2, 0) / (pairs.length - 1) / pairs.length);
    console.log(`${name}: ${b.name} in pairs: mean ${mean.toFixed(1)} % (+-${(2 * error).toFixed(1)}), median ${median(pairs).toFixed(1)} %, faster in ${pairs.filter((p) => p > 0).length} of ${pairs.length}`);
  }
}
server.close();
