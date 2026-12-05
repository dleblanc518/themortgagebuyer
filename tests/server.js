// Minimal static server. File names are matched case-sensitively, like the live
// host, so a link that only works on Windows or macOS still fails here.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { existsExactCase, SITE } = require('./files');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
  '.woff2': 'font/woff2',
};

http
  .createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let relative = urlPath.replace(/^\/+/, '') || 'index.html';
    // Like GitHub Pages: a folder address without a slash redirects to add it.
    if (!urlPath.endsWith('/') && existsExactCase(`${relative}/index.html`)) {
      res.writeHead(301, { Location: `${urlPath}/` }).end();
      return;
    }
    if (urlPath.endsWith('/') && relative !== 'index.html') relative += 'index.html';
    if (!existsExactCase(relative)) {
      res.writeHead(404, { 'Content-Type': TYPES['.html'] });
      fs.createReadStream(path.join(SITE, '404.html')).pipe(res);
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(relative)] || 'application/octet-stream' });
    fs.createReadStream(path.join(SITE, relative)).pipe(res);
  })
  .listen(Number(process.env.PORT) || 4173, '127.0.0.1');
