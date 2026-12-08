// Checks the published site. Usage: node scripts/check-live.js [base address]
const fs = require('fs');
const path = require('path');
const data = require('../tests/site-data');
const redirects = require('../redirects.json');

const BASE = (process.argv[2] || data.ORIGIN).replace(/\/?$/, '/');
const problems = [];
const check = (ok, message) => ok || problems.push(message);

async function get(address) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(new URL(address, BASE), { cache: 'no-store', signal: AbortSignal.timeout(20000) });
      if (response.status < 500 || attempt === 3) return { status: response.status, text: await response.text() };
    } catch (error) {
      if (attempt === 3) return { status: 0, text: String(error) };
    }
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
}

(async () => {
  const year = new Date().getFullYear();
  for (const page of data.PAGES) {
    const { status, text } = await get(page);
    check(status === 200, `${page}: status ${status}`);
    check(text.includes(data.ADDRESS), `${page}: business address missing`);
    check(text.includes(`<span class="copyright-year">${year}</span>`), `${page}: copyright year is not ${year}`);
  }

  const sitemap = await get('sitemap.xml');
  const urls = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  check(sitemap.status === 200 && urls.length > 0, `sitemap.xml: status ${sitemap.status}, ${urls.length} addresses`);
  for (const url of urls) {
    const { status } = await get(url.replace(data.ORIGIN, ''));
    check(status === 200, `sitemap address ${url}: status ${status}`);
  }

  const robots = await get('robots.txt');
  check(robots.text.includes(`Sitemap: ${data.ORIGIN}sitemap.xml`), 'robots.txt: sitemap line missing');

  for (const [from, to] of Object.entries(redirects)) {
    const { status, text } = await get(from);
    check(status === 200 && text.includes(`url=/${to}"`), `/${from}: does not forward to /${to} (status ${status})`);
  }

  const verification = await get(data.GOOGLE_VERIFICATION_FILE);
  check(
    verification.status === 200 && verification.text.trim() === `google-site-verification: ${data.GOOGLE_VERIFICATION_FILE}`,
    `Google verification file: status ${verification.status}`,
  );

  const stub = await get(data.REDIRECT_STUB_PAGE);
  check(
    stub.status === 200 && stub.text.includes('url=/mortgage-sale-guarantee.html"') && /noindex/.test(stub.text),
    `/${data.REDIRECT_STUB_PAGE}: redirect stub missing or wrong (status ${stub.status})`,
  );

  const { KEY } = require('./indexnow');
  const key = await get(`${KEY}.txt`);
  check(key.status === 200 && key.text.trim() === KEY, `IndexNow key file missing (status ${key.status})`);

  const missing = await get('this-page-does-not-exist.html');
  check(missing.status === 404 && missing.text.includes('Page Not Found'), `page-not-found page: status ${missing.status}`);

  if (problems.length) {
    console.error(`${problems.length} problem(s) on ${BASE}\n` + problems.join('\n'));
    process.exit(1);
  }
  console.log(`${BASE} OK: ${data.PAGES.length} pages, ${urls.length} sitemap addresses, ${Object.keys(redirects).length} redirects`);
})();
