const fs = require('fs');
const path = require('path');
const { test, expect } = require('./fixtures');
const { SITE } = require('./files');
const data = require('./site-data');
const redirects = require('../redirects.json');

const EXPECTED_SITEMAP = data.PAGES
  .filter((page) => !data.NOINDEX_PAGES.includes(page) && !data.CANONICAL_ELSEWHERE[page])
  .map((page) => data.ORIGIN + (page === 'index.html' ? '' : page))
  .sort();

// These checks do not depend on screen size.
test.beforeEach(({ isMobile }, testInfo) => {
  testInfo.skip(isMobile, 'Covered by the desktop run');
});

test('sitemap.xml is well formed and lists exactly the indexable pages', async ({ page, request }) => {
  const response = await request.get('/sitemap.xml');
  expect(response.status()).toBe(200);
  await page.goto('/index.html');
  const sitemap = await page.evaluate((xml) => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    return {
      errors: doc.getElementsByTagName('parsererror').length,
      root: doc.documentElement.nodeName,
      namespace: doc.documentElement.namespaceURI,
      urls: [...doc.getElementsByTagName('url')].map((url) => ({
        loc: url.getElementsByTagName('loc')[0].textContent,
        lastmod: url.getElementsByTagName('lastmod')[0]?.textContent,
      })),
    };
  }, await response.text());

  expect(sitemap.errors).toBe(0);
  expect(sitemap.root).toBe('urlset');
  expect(sitemap.namespace).toBe('http://www.sitemaps.org/schemas/sitemap/0.9');
  expect(sitemap.urls.map((u) => u.loc).sort()).toEqual(EXPECTED_SITEMAP);
  for (const { lastmod } of sitemap.urls) {
    if (lastmod) expect(lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  }
});

for (const url of EXPECTED_SITEMAP) {
  test(`sitemap address returns 200 without redirecting: ${url}`, async ({ request }) => {
    const response = await request.get(url.replace(data.ORIGIN, '/'), { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(await response.text()).not.toContain('http-equiv="refresh"');
  });
}

test('robots.txt points to the sitemap and blocks nothing', async ({ request }) => {
  const response = await request.get('/robots.txt');
  expect(response.status()).toBe(200);
  const text = await response.text();
  expect(text).toContain(`Sitemap: ${data.ORIGIN}sitemap.xml`);
  expect(text).not.toMatch(/^Disallow:\s*\S/m);
});

// Listed here too, so deleting an entry from redirects.json fails the tests.
test('every old address that needs a redirect still has one', () => {
  const quotes = [
    'commercial-mortgage', 'commercial-note', 'contract-for-deed', 'deed-of-trust', 'land-contract',
    'mortgage-deed', 'mortgage-note', 'private-mortgage', 'private-note', 'promissory-note',
    'real-estate-contract', 'real-estate-note', 'trust-deed',
  ].map((name) => [`${name}-quote.php`, 'mortgage-note-offer.html']);
  expect(redirects).toEqual({
    ...Object.fromEntries(quotes),
    'mortgage-note-offer.php': 'mortgage-note-offer.html',
    'mortgage_note_offer.php': 'mortgage-note-offer.html',
    'about_the_mortgage_buyer.html': 'about-the-mortgage-buyer.html',
    'mortgage_buyer_testimonials.html': 'mortgage-buyer-testimonials.html',
    'owner_mortgage_financing.html': 'owner-mortgage-financing.html',
    'protect_mortgage_investment.html': 'protect-mortgage-investment.html',
    'home.html': '',
  });
});

for (const [from, to] of Object.entries(redirects)) {
  test(`/${from} forwards to /${to}`, async ({ page, baseURL }) => {
    await page.goto(`/${from}`);
    await expect(page).toHaveURL(`${baseURL}/${to}`);
    await expect(page.locator('h1')).toBeVisible();
  });
}

for (const gone of [
  'sell-alaska-mortgage-buyer.html',
  'archived/sell-alaska-mortgage-buyer.html',
  'README.md',
  'package.json',
  'tests/site-data.js',
]) {
  test(`/${gone} is not published`, async ({ request }) => {
    expect((await request.get(`/${gone}`)).status()).toBe(404);
  });
}

test('the published folder keeps the custom domain file', () => {
  expect(fs.readFileSync(path.join(SITE, 'CNAME'), 'utf8').trim()).toBe('themortgagebuyer.com');
});
