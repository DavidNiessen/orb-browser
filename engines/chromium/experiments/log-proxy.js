// A small forward proxy that writes down every connection a browser asks for.
// It runs outside the browser and does not look into encrypted traffic.
// Usage: node log-proxy.js <port> <logfile>
const http = require('http'),
  net = require('net'),
  fs = require('fs');
const [port, file] = process.argv.slice(2);
const log = (kind, host, extra = '') =>
  fs.appendFileSync(file, JSON.stringify({ time: new Date().toISOString(), kind, host, extra }) + '\n');
const server = http.createServer((req, res) => {
  let u;
  try {
    u = new URL(req.url);
  } catch {
    res.writeHead(400).end();
    return;
  }
  log('http', u.host, `${req.method} ${u.origin}${u.pathname}`);
  const out = http.request(u, { method: req.method, headers: req.headers }, (r) => {
    res.writeHead(r.statusCode, r.headers);
    r.pipe(res);
  });
  out.on('error', () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  req.pipe(out);
});
server.on('connect', (req, socket, head) => {
  const i = req.url.lastIndexOf(':');
  const host = req.url.slice(0, i).replace(/^\[|\]$/g, ''),
    p = +req.url.slice(i + 1);
  log('connect', req.url);
  const up = net.connect(p, host, () => {
    socket.write('HTTP/1.1 200 Connection established\r\n\r\n');
    up.write(head);
    up.pipe(socket);
    socket.pipe(up);
  });
  const end = () => {
    up.destroy();
    socket.destroy();
  };
  up.on('error', end);
  socket.on('error', end);
  up.on('close', end);
  socket.on('close', end);
});
server.on('clientError', (e, s) => s.destroy());
server.listen(+port, '127.0.0.1', () => log('start', `127.0.0.1:${port}`));
