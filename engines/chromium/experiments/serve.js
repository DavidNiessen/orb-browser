// Serves a folder to this computer only: node serve.js <folder>
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  root = path.resolve(process.argv[2]);
http
  .createServer((q, r) => {
    const f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0])));
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      r.writeHead(404);
      return r.end();
    }
    r.writeHead(200, {
      'content-type': f.endsWith('.html')
        ? 'text/html; charset=utf-8'
        : f.endsWith('.css')
          ? 'text/css'
          : 'text/plain',
    });
    r.end(fs.readFileSync(f));
  })
  .listen(8123, '127.0.0.1');
