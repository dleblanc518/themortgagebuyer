// Builds the folder that gets published (_site): the pages and assets, plus
// redirect pages and sitemap.xml.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_site');
const ORIGIN = 'https://themortgagebuyer.com/';

// Only these are published, along with every .html file in the root folder.
const FOLDERS = ['css', 'fonts', 'img', 'js'];
// The Google Search Console verification file is published exactly as it is: it
// is not a page, so it gets no sitemap entry. Removing it ends the verification.
// best-price-policy.html is a hand-written redirect stub; it is not a page.
// The .txt key file proves ownership to IndexNow (see scripts/indexnow.js).
const FILES = ['CNAME', 'robots.txt', '776aefd6cb9c4ff7113ac78b2a928bea.txt', 'googlef2e36e3bf67bf222.html', 'best-price-policy.html'];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);

const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && !FILES.includes(f)).sort();
for (const file of [...pages, ...FILES]) fs.copyFileSync(path.join(ROOT, file), path.join(OUT, file));
// Stamp the current year into the published pages.
const year = String(new Date().getFullYear());
for (const page of pages) {
  const file = path.join(OUT, page);
  const html = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, html.replace(/(<span class="copyright-year">)\d{4}(<\/span>)/g, `$1${year}$2`));
}
for (const folder of FOLDERS) {
  fs.cpSync(path.join(ROOT, folder), path.join(OUT, folder), {
    recursive: true,
    filter: (source) => !path.basename(source).startsWith('.'),
  });
}

// GitHub Pages cannot send custom 301s, so each old address gets a page that
// forwards immediately. A ".php" address becomes a folder holding index.html,
// because a file with that extension would not be served as a web page.
const redirects = JSON.parse(fs.readFileSync(path.join(ROOT, 'redirects.json'), 'utf8'));
for (const [from, to] of Object.entries(redirects)) {
  if (to && !pages.includes(to)) throw new Error(`Redirect ${from} points to a missing page: ${to}`);
  const file = path.join(OUT, /\.html?$/.test(from) ? from : `${from}/index.html`);
  if (fs.existsSync(file)) throw new Error(`Redirect ${from} would overwrite a real page`);
  const url = ORIGIN + to;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Page moved</title>
<link rel="canonical" href="${url}">
<meta http-equiv="refresh" content="0; url=/${to}">
<meta name="robots" content="noindex">
</head>
<body>
<p>This page has moved to <a href="/${to}">${url}</a>.</p>
</body>
</html>
`,
  );
}

// A page belongs in the sitemap if it is indexable and is its own canonical
// address. lastmod is the date of the last commit that changed the page.
const entries = [];
for (const page of pages) {
  const html = fs.readFileSync(path.join(ROOT, page), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const url = ORIGIN + (page === 'index.html' ? '' : page);
  if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) continue;
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i);
  if (!canonical) throw new Error(`${page} needs a canonical link or a noindex tag`);
  if (canonical[1] !== url) continue;
  const lastmod = execFileSync('git', ['log', '-1', '--format=%cs', '--', page], { cwd: ROOT }).toString().trim();
  entries.push(`  <url>\n    <loc>${url}</loc>\n${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}  </url>`);
}
fs.writeFileSync(
  path.join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`,
);

console.log(`Built _site: ${pages.length} pages, ${Object.keys(redirects).length} redirects, ${entries.length} sitemap URLs`);
