// Tells Bing and other IndexNow search engines which pages changed. Google does
// not take part.
// Usage: node scripts/indexnow.js <commit to compare with> | --all  [--dry-run]
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const ORIGIN = 'https://themortgagebuyer.com/';
// Public by design: the file <KEY>.txt on the site proves we own the address.
const KEY = '776aefd6cb9c4ff7113ac78b2a928bea';
const ENDPOINT = 'https://api.indexnow.org/indexnow';

// The addresses of those files that belong in search results: indexable root
// pages that are their own canonical address (the sitemap rule).
function addresses(files) {
  return files
    .filter((file) => /^[^/]+\.html$/.test(file) && fs.existsSync(path.join(ROOT, file)))
    .flatMap((file) => {
      const html = fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
      const url = ORIGIN + (file === 'index.html' ? '' : file);
      const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i);
      const noindex = /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html);
      return !noindex && canonical && canonical[1] === url ? [url] : [];
    });
}

function payload(urlList) {
  return { host: new URL(ORIGIN).host, key: KEY, keyLocation: `${ORIGIN}${KEY}.txt`, urlList };
}

async function main(args) {
  const dryRun = args.includes('--dry-run');
  const since = args.find((arg) => !arg.startsWith('--'));
  if (!since && !args.includes('--all')) throw new Error('Give a commit to compare with, or --all');
  const files = since
    ? execFileSync('git', ['diff', '--name-only', since, 'HEAD'], { cwd: ROOT }).toString().split('\n')
    : fs.readdirSync(ROOT);
  const urls = addresses(files);
  if (!urls.length) return console.log('IndexNow: no pages changed, nothing sent');
  console.log(`IndexNow: ${urls.length} addresses\n${urls.join('\n')}`);
  if (dryRun) return;
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload(urls)),
    signal: AbortSignal.timeout(30000),
  });
  if (![200, 202].includes(response.status)) throw new Error(`IndexNow answered ${response.status}`);
  console.log(`IndexNow accepted them (${response.status})`);
}

module.exports = { KEY, addresses, payload };

if (require.main === module) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
